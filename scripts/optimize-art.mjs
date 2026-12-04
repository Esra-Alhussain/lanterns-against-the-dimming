#!/usr/bin/env node
/**
 * Shrinks the game art in public/art/ so the game loads fast.
 *
 * - PNG sprites (objects, hand, Ember, UI): trimmed to the box around the visible pixels,
 *   then scaled down so the longest side is at most 1200px.
 * - Background JPGs (intro-*, room-*, end-*): scaled down to at most 1920px wide.
 *
 * Files are rewritten in place. Smaller files are left as they are (nothing is scaled up).
 *
 * Usage:
 *   node scripts/optimize-art.mjs [folder]                 all art in the folder
 *   node scripts/optimize-art.mjs --files a.png b.png      only these files
 *   add --no-trim to a --files run to only shrink (for pictures that must keep the same frame,
 *   like the weak and bright lantern, which are cross-faded)
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// On Windows sharp can keep files open in its cache, which blocks rewriting them.
sharp.cache(false);

const args = process.argv.slice(2);
const filesIndex = args.indexOf('--files');
const noTrim = args.includes('--no-trim');
const onlyFiles = filesIndex >= 0 ? args.slice(filesIndex + 1).filter((a) => !a.startsWith('--')) : null;
const dir = onlyFiles ? 'public/art' : (args[0] ?? 'public/art');
const MAX_SPRITE = 1200;
const MAX_BACKGROUND_WIDTH = 1920;
/** Alpha at or below this counts as empty when looking for the visible box. */
const EMPTY_ALPHA = 8;

async function visibleBox(file) {
  const { data, info } = await sharp(await fs.readFile(file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > EMPTY_ALPHA) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) throw new Error(`${file} has no visible pixels`);
  return { left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

async function optimizePng(file) {
  const box = noTrim ? null : await visibleBox(file);
  const source = sharp(await fs.readFile(file));
  const trimmed = box ? await source.extract(box).toBuffer() : await source.toBuffer();
  const out = await sharp(trimmed)
    .resize({ width: MAX_SPRITE, height: MAX_SPRITE, fit: 'inside', withoutEnlargement: true })
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer({ resolveWithObject: true });
  await fs.writeFile(file, out.data);
  return `${box ? `${box.width}x${box.height}` : 'kept'} -> ${out.info.width}x${out.info.height}`;
}

async function optimizeJpg(file) {
  const out = await sharp(await fs.readFile(file))
    .resize({ width: MAX_BACKGROUND_WIDTH, withoutEnlargement: true })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer({ resolveWithObject: true });
  await fs.writeFile(file, out.data);
  return `-> ${out.info.width}x${out.info.height}`;
}

const isBackground = (name) => /^(intro-|room-|end-)/.test(name);

const names = onlyFiles ? onlyFiles.map((p) => path.basename(p)) : (await fs.readdir(dir)).sort();
for (const name of names) {
  const file = path.join(dir, name);
  const ext = path.extname(name).toLowerCase();
  const before = (await fs.stat(file)).size;
  let note;
  if (ext === '.png') note = await optimizePng(file);
  else if (ext === '.jpg' && isBackground(name)) note = await optimizeJpg(file);
  else continue;
  const after = (await fs.stat(file)).size;
  console.log(`${name}: ${note}, ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
}
