// VS65-107 (study VS65-104 T3): per-level enemy hull greebles. A level JSON's
// hullGreebles redraws some of its region's seven enemy surface glyphs; the
// packed map, codebook and collision boundaries stay the region's, so the
// 280-byte block, the image and every collision answer keep their size and
// values. Only the 56 glyph bytes at block offset 192 may differ per level.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  applyHullGreebles,
  compileCapitalHulls,
  loadCapitalHullsDefinition,
} from "../scripts/capital-hulls.mjs";

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const definition = loadCapitalHullsDefinition(
  path.join(rootDirectory, "assets", "graphics", "capital-hulls.json"));
const asset = compileCapitalHulls(definition);
const manifest = JSON.parse(fs.readFileSync(path.join(rootDirectory, "build", "manifest.json"), "utf8"));
const GLYPHS = 192;
const GLYPH_END = GLYPHS + 56;
const levelSource = (level) => JSON.parse(fs.readFileSync(path.join(rootDirectory, "assets", "levels",
  `campaign-${String(level).padStart(2, "0")}.json`), "utf8"));

test("an override changes only its glyph's eight bytes, mirrored like the region art", () => {
  const { block, changes } = applyHullGreebles(definition, asset.hullStyleBlocks[1], 2,
    { _: "note", enemy_hull_wall: ["3331", "3331", "3321", "3331", "3331", "3331", "3321", "3331"] });
  assert.equal(block.length, 280);
  assert.deepEqual(changes.map(({ name, slot }) => [name, slot]), [["enemy_hull_wall", 1]]);
  const base = asset.hullStyleBlocks[1];
  for (let index = 0; index < 280; index += 1) {
    if (index >= GLYPHS + 8 && index < GLYPHS + 16) continue;
    assert.equal(block[index], base[index], `byte ${index} moved`);
  }
  // "1233" read right to left on the enemy side: 01 10 11 11.
  assert.equal(block[GLYPHS + 8 + 2], 0x6f);
  assert.equal(block[GLYPHS + 8], 0x7f);
});

test("an override may not move the corridor-side extent, name a foreign glyph or repeat the region", () => {
  const block = asset.hullStyleBlocks[0];
  assert.throws(() => applyHullGreebles(definition, block, 1,
    { enemy_hull_wall: ["3330", "3331", "3331", "3331", "3331", "3331", "3331", "3331"] }), /extent/);
  assert.throws(() => applyHullGreebles(definition, block, 1,
    { enemy_hull_chamfer_in: ["3331", "3331", "3331", "3331", "3311", "3310", "3100", "3100"] }), /extent/);
  assert.throws(() => applyHullGreebles(definition, block, 1,
    { allied_hull_mass: ["3333", "3333", "3333", "3333", "3333", "3333", "3333", "3333"] }), /seven surface glyphs/);
  assert.throws(() => applyHullGreebles(definition, block, 1,
    { enemy_hull_mass: ["3333", "3333", "3333", "3333", "3333", "3333", "3333", "3333"] }), /repeats/);
  assert.throws(() => applyHullGreebles(definition, block, 1,
    { enemy_hull_mass: ["3333", "3333", "3333", "3333", "3334", "3333", "3333", "3333"] }), /invalid pixel/);
});

test("every level image carries its region's block, with only its own glyph bytes changed", () => {
  const offset = manifest.capitalHulls.levelBlock.imageOffset;
  const withGreebles = [];
  for (const entry of manifest.capitalHulls.levelStyles) {
    const reader = manifest.sectorReader.levels.find(({ id }) => id === entry.level);
    const image = fs.readFileSync(path.join(rootDirectory, "build", reader.file));
    const block = image.subarray(offset, offset + 280);
    const region = asset.hullStyleBlocks[entry.styleId - 1];
    const source = levelSource(entry.level).hullGreebles ?? null;
    const expected = applyHullGreebles(definition, region, entry.styleId, source).block;
    expected[2] = entry.alliedColpf1;
    assert.deepEqual([...block], [...expected], `level ${entry.level}'s block`);
    assert.deepEqual([...block.subarray(0, GLYPHS)].slice(3), [...region.subarray(3, GLYPHS)],
      `level ${entry.level}: map and codebook are the region's`);
    assert.deepEqual([...block.subarray(GLYPH_END)], [...region.subarray(GLYPH_END)],
      `level ${entry.level}: collision boundaries are the region's`);
    if (source !== null) withGreebles.push(entry.level);
    assert.equal(entry.hullGreebles !== undefined, source !== null);
  }
  assert.deepEqual(withGreebles, [3, 6, 9, 12]);
});

test("the pairs the critic found identical now differ on the enemy hull", () => {
  const offset = manifest.capitalHulls.levelBlock.imageOffset;
  const glyphs = (level) => {
    const reader = manifest.sectorReader.levels.find(({ id }) => id === level);
    return fs.readFileSync(path.join(rootDirectory, "build", reader.file))
      .subarray(offset + GLYPHS, offset + GLYPH_END).toString("hex");
  };
  for (const [a, b] of [[5, 6], [4, 6], [1, 3], [2, 3], [7, 9], [8, 9], [10, 12], [11, 12]]) {
    assert.notEqual(glyphs(a), glyphs(b), `levels ${a} and ${b} share their hull glyphs`);
  }
});

// VS65-224 (graphics gauntlet VS65-222 G1, the faction colour split): an
// enemy hull greeble never draws pixel 2 - COLPF1, the level's allied steel -
// so no hostile hull carries the allied blue (L3 rungs, L6 rivets, L9 seam,
// L12 hazard steps and accent drew it until VS65-224).
test("no level's enemy hull greeble draws the allied steel (pixel 2)", () => {
  let checked = 0;
  for (let level = 1; level <= 12; level += 1) {
    const greebles = levelSource(level).hullGreebles ?? {};
    for (const [glyph, rows] of Object.entries(greebles)) {
      if (glyph === "_") continue;
      assert.ok(glyph.startsWith("enemy_"), `level ${level}: ${glyph} is an enemy glyph`);
      rows.forEach((row, i) => assert.ok(!row.includes("2"), `level ${level}: ${glyph} row ${i} "${row}" draws pixel 2`));
      checked += 1;
    }
  }
  assert.ok(checked >= 5, `${checked} greeble glyphs checked`);
});
