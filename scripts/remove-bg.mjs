#!/usr/bin/env node
/**
 * Removes a solid background from an image by flood-filling from the image edges.
 *
 * Pixels that touch the border and are close to the background colour become transparent.
 * Light pixels inside the object (for example a lantern flame) are not connected to the
 * border through background-coloured pixels, so they are never touched.
 * Faint haze or glow that fades into the background (reach zone) keeps only as much opacity as it
 * needs, like "colour to alpha": a grey haze over white becomes a faint dark smoke, a warm glow
 * becomes a faint orange glow. The edge of the object gets a soft fade of `--feather` pixels.
 *
 * Usage:
 *   node scripts/remove-bg.mjs <input> [--out <file.png>] [--preview <file.png>]
 *        [--tolerance 24] [--reach 120] [--feather 2] [--holes <min pixels>] [--bg r,g,b]
 *
 * Without --out the result is written next to the input as a .png (the input is replaced
 * when it already is a .png). --holes also clears enclosed pockets of pure background colour that
 * are at least that many pixels (for example the gap inside a handle). It is off by default. --preview writes a copy on the night colour for checking.
 */
import path from 'node:path';
import sharp from 'sharp';

function parseArgs(argv) {
  const opts = { tolerance: 24, reach: 120, feather: 2, holes: 0, bg: null, out: null, preview: null, input: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--tolerance') opts.tolerance = Number(argv[++i]);
    else if (arg === '--reach') opts.reach = Number(argv[++i]);
    else if (arg === '--holes') opts.holes = Number(argv[++i]);
    else if (arg === '--feather') opts.feather = Number(argv[++i]);
    else if (arg === '--bg') opts.bg = argv[++i].split(',').map(Number);
    else if (arg === '--out') opts.out = argv[++i];
    else if (arg === '--preview') opts.preview = argv[++i];
    else if (!opts.input) opts.input = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (!opts.input) throw new Error('Missing input file.');
  if (!(opts.tolerance >= 0) || !(opts.feather >= 0) || !(opts.reach >= opts.tolerance)) {
    throw new Error('Bad --tolerance, --reach or --feather (reach must be at least tolerance).');
  }
  if (opts.bg && (opts.bg.length !== 3 || opts.bg.some((n) => !(n >= 0 && n <= 255)))) {
    throw new Error('--bg must look like 255,255,255');
  }
  return opts;
}

const median = (values) => {
  const sorted = Int32Array.from(values).sort();
  return sorted[sorted.length >> 1];
};

/** The background colour is the most typical colour along the border. */
function borderColor(data, width, height) {
  const r = [];
  const g = [];
  const b = [];
  const add = (x, y) => {
    const i = (y * width + x) * 4;
    r.push(data[i]);
    g.push(data[i + 1]);
    b.push(data[i + 2]);
  };
  for (let x = 0; x < width; x++) {
    add(x, 0);
    add(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    add(0, y);
    add(width - 1, y);
  }
  return [median(r), median(g), median(b)];
}

/** Marks background pixels: connected to the border and within `tolerance` of the background colour. */
function floodBackground(data, width, height, bg, tolerance) {
  const total = width * height;
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const limit = tolerance * tolerance;

  const close = (p) => {
    const i = p * 4;
    const dr = data[i] - bg[0];
    const dg = data[i + 1] - bg[1];
    const db = data[i + 2] - bg[2];
    return dr * dr + dg * dg + db * db <= limit;
  };
  const push = (p) => {
    if (isBg[p] || !close(p)) return;
    isBg[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < width; x++) {
    push(x);
    push((height - 1) * width + x);
  }
  for (let y = 0; y < height; y++) {
    push(y * width);
    push(y * width + width - 1);
  }

  while (head < tail) {
    const p = queue[head++];
    const x = p % width;
    if (x > 0) push(p - 1);
    if (x < width - 1) push(p + 1);
    if (p >= width) push(p - width);
    if (p < total - width) push(p + width);
  }
  return isBg;
}

/**
 * Clears enclosed pockets that are not connected to the border but are pure background colour
 * (within `tolerance`) and at least `minArea` pixels, such as the gap inside a handle.
 * Small light areas, like a flame core, stay because they are smaller or not that close to the background colour.
 */
function clearPockets(data, width, height, isBg, bg, tolerance, minArea) {
  const total = width * height;
  const limit = tolerance * tolerance;
  const seen = new Uint8Array(total);
  const queue = new Int32Array(total);
  let cleared = 0;

  const matches = (p) => {
    const i = p * 4;
    const dr = data[i] - bg[0];
    const dg = data[i + 1] - bg[1];
    const db = data[i + 2] - bg[2];
    return dr * dr + dg * dg + db * db <= limit;
  };

  for (let start = 0; start < total; start++) {
    if (seen[start] || isBg[start] || !matches(start)) continue;
    let head = 0;
    let tail = 0;
    seen[start] = 1;
    queue[tail++] = start;
    while (head < tail) {
      const p = queue[head++];
      const x = p % width;
      const next = [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p >= width ? p - width : -1, p < total - width ? p + width : -1];
      for (const q of next) {
        if (q >= 0 && !seen[q] && !isBg[q] && matches(q)) {
          seen[q] = 1;
          queue[tail++] = q;
        }
      }
    }
    if (tail >= minArea) {
      for (let k = 0; k < tail; k++) isBg[queue[k]] = 1;
      cleared += tail;
    }
  }
  return cleared;
}

/** Steps (8-neighbour) from each object pixel to the nearest background pixel, capped at `max`. */
function distanceToBackground(isBg, width, height, max) {
  const total = width * height;
  const dist = new Uint8Array(total).fill(255);
  let frontier = [];
  for (let p = 0; p < total; p++) {
    if (isBg[p]) {
      dist[p] = 0;
      frontier.push(p);
    }
  }
  for (let step = 1; step <= max && frontier.length; step++) {
    const next = [];
    for (const p of frontier) {
      const x = p % width;
      const y = (p - x) / width;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const q = ny * width + nx;
          if (dist[q] === 255) {
            dist[q] = step;
            next.push(q);
          }
        }
      }
    }
    frontier = next;
  }
  return dist;
}

/** How opaque one channel must be to look like `value` over a background channel `bgValue`. */
function colorToAlpha(value, bgValue) {
  if (value < bgValue) return (bgValue - value) / bgValue;
  if (value > bgValue) return (value - bgValue) / (255 - bgValue);
  return 0;
}

/** Sets the pixel to `alpha` and removes the background colour mixed into it. */
function unmix(data, i, bg, alpha) {
  for (let c = 0; c < 3; c++) {
    const clean = bg[c] + (data[i + c] - bg[c]) / alpha;
    data[i + c] = Math.max(0, Math.min(255, Math.round(clean)));
  }
  data[i + 3] = Math.round(alpha * 255);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { data, info } = await sharp(opts.input)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;

  const bg = opts.bg ?? borderColor(data, width, height);
  const isBg = floodBackground(data, width, height, bg, opts.reach);
  const pockets = opts.holes > 0 ? clearPockets(data, width, height, isBg, bg, opts.tolerance, opts.holes) : 0;
  const dist = distanceToBackground(isBg, width, height, opts.feather);
  const tolSq = opts.tolerance * opts.tolerance;

  let removed = 0;
  let faded = 0;
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;

    if (isBg[p]) {
      const dr = data[i] - bg[0];
      const dg = data[i + 1] - bg[1];
      const db = data[i + 2] - bg[2];
      if (dr * dr + dg * dg + db * db <= tolSq) {
        data[i + 3] = 0;
        removed++;
        continue;
      }
      // Haze or glow: keep only as much opacity as the colour needs.
      const alpha = Math.max(colorToAlpha(data[i], bg[0]), colorToAlpha(data[i + 1], bg[1]), colorToAlpha(data[i + 2], bg[2]));
      if (alpha <= 0) {
        data[i + 3] = 0;
        removed++;
        continue;
      }
      unmix(data, i, bg, alpha);
      faded++;
      continue;
    }

    const d = dist[p];
    if (d > opts.feather) continue; // inside the object: untouched

    // Soft edge: the closer to the background, the more transparent.
    unmix(data, i, bg, d / (opts.feather + 1));
    faded++;
  }
  const parsed = path.parse(opts.input);
  const out = opts.out ?? path.join(parsed.dir, `${parsed.name}.png`);
  const raw = { raw: { width, height, channels: 4 } };
  await sharp(data, raw).png({ compressionLevel: 9 }).toFile(out);

  if (opts.preview) {
    await sharp(data, raw)
      .flatten({ background: '#0E1220' })
      .resize({ width: 1376 })
      .png()
      .toFile(opts.preview);
  }

  const pct = ((removed / (width * height)) * 100).toFixed(1);
  console.log(
    `${path.basename(opts.input)} -> ${out}\n` +
      `  background colour rgb(${bg.join(', ')}), tolerance ${opts.tolerance}, reach ${opts.reach}, feather ${opts.feather}px\n` +
      `  made transparent: ${pct}% of pixels, soft edge pixels: ${faded}` +
      (opts.holes > 0 ? `\n  enclosed pockets cleared: ${pockets} pixels` : ''),
  );
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
