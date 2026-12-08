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
  hostileHullTrim,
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
    // VS65-227: then the COLPF0 trim drawn hostile on a white- or grey-highlight level.
    const expected = hostileHullTrim(applyHullGreebles(definition, region, entry.styleId, source).block,
      levelSource(entry.level).look.highlight).block;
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

// VS65-227 (graphics gauntlet VS65-225 G1; owner decision 2026-12-08 ~23:00,
// 3: the player's white is the player's): an enemy surface glyph's pixel 1 is
// COLPF0, the level's highlight - the player's white on L1/L4/L7/L10 and grey
// on L9/L12. There the shipped block draws it in the hostile hue; the six
// coloured-highlight levels keep their hostile trim. The enemy engine strip
// (rewritten every phase by copy_engine_animation_phase) draws no COLPF0 on
// any level, and the hull's collision answers never move.
test("no hostile hull pixel wears the player's white: COLPF0 trim drawn hostile on white/grey-highlight levels", () => {
  const offset = manifest.capitalHulls.levelBlock.imageOffset;
  const pixelOnes = (bytes) => [...bytes].reduce((count, byte) =>
    count + [6, 4, 2, 0].filter((shift) => ((byte >> shift) & 3) === 1).length, 0);
  const white = [];
  for (const entry of manifest.capitalHulls.levelStyles) {
    const reader = manifest.sectorReader.levels.find(({ id }) => id === entry.level);
    const block = fs.readFileSync(path.join(rootDirectory, "build", reader.file)).subarray(offset, offset + 280);
    const highlight = levelSource(entry.level).look.highlight;
    const glyphs = block.subarray(GLYPHS, GLYPH_END);
    if ((highlight >> 4) === 0) {
      white.push(entry.level);
      assert.equal(pixelOnes(glyphs), 0, `level ${entry.level} (highlight $${highlight.toString(16)}): a COLPF0 pixel in the enemy hull`);
      assert.ok(entry.hostileTrim.length > 0, `level ${entry.level}: the manifest records the trim`);
    } else {
      assert.equal(entry.hostileTrim, undefined, `level ${entry.level}: its coloured trim stays`);
      assert.ok(pixelOnes(glyphs) > 0, `level ${entry.level}: keeps its hostile trim`);
    }
  }
  assert.deepEqual(white, [1, 4, 7, 9, 10, 12]);
  // The trim is pixel-wise: 1 -> 3 only, never a 0, so the extent stays.
  const region = asset.hullStyleBlocks[0];
  const { block, changes } = hostileHullTrim(region, 0x0e);
  assert.ok(changes.length > 0);
  for (let i = 0; i < 280; i += 1) {
    for (const shift of [6, 4, 2, 0]) {
      const [was, now] = [(region[i] >> shift) & 3, (block[i] >> shift) & 3];
      assert.equal(now, was === 1 && i >= GLYPHS && i < GLYPH_END ? 3 : was, `byte ${i}`);
    }
  }
  assert.deepEqual(hostileHullTrim(region, 0x1e).changes, [], "a coloured highlight keeps the trim");
  // The engine strip's two phases and the routine's constants.
  const engine = definition.core.effects.find((glyph) => glyph.name === "enemy_engine_energy");
  for (const frame of [engine.pixels, ...engine.animationFrames]) {
    assert.ok(frame.every((row) => !row.includes("1")), `enemy engine frame ${frame[0]} draws COLPF0`);
  }
  const main = fs.readFileSync(path.join(rootDirectory, "src", "main.s"), "utf8");
  const start = main.indexOf("copy_engine_animation_phase:");
  const routine = main.slice(start, main.indexOf("@values:", start));
  assert.match(routine, /ldy #\$C3\b/, "the dark phase: hostile|black|black|hostile");
  assert.doesNotMatch(routine, /#\$D7/);
});
