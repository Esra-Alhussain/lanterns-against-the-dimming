#!/usr/bin/env node
/**
 * Checks every mission file in src/missions/ against the rules in src/missions/schema.ts.
 * Used by `npm run validate:missions` and by the grimoire-guard hook.
 *
 * Exit code 0 = all missions are fine. Exit code 1 = at least one problem (printed below).
 */
import fs from 'node:fs';
import path from 'node:path';
import { GUARD_MESSAGE, validateMission } from '../src/missions/schema.ts';

const missionsDir = 'src/missions';
const artDir = 'public/art';

const artNames = new Set(
  fs
    .readdirSync(artDir)
    .filter((file) => /\.(png|jpg)$/i.test(file))
    .map((file) => path.parse(file).name),
);
const artExists = (name) => artNames.has(name);

const files = fs.readdirSync(missionsDir).filter((file) => /^mission\d+\.json$/.test(file)).sort();
const problems = [];

for (const file of files) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(path.join(missionsDir, file), 'utf8'));
  } catch (err) {
    problems.push(`${file}: the file is not valid JSON (${err.message}).`);
    continue;
  }
  for (const error of validateMission(data, artExists)) problems.push(`${file}: ${error}`);
}

if (files.length === 0) problems.push(`No mission files found in ${missionsDir}.`);

if (problems.length > 0) {
  console.error(GUARD_MESSAGE);
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`${files.length} missions are valid (${files.join(', ')}).`);
