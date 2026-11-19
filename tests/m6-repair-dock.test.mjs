import assert from "node:assert/strict";
import test from "node:test";
import { compileLevel, defaultHullAsset, levelSourcePath, loadLevelSource } from "../scripts/level-compiler.mjs";

const source = loadLevelSource(levelSourcePath(1));
const hullAsset = defaultHullAsset();
const compile = overrides => compileLevel({ ...source, ...overrides }, { hullAsset });
const dock = { sector: 1, row: 248 };
const descriptor = level => [...level.pages.islands.subarray(0x52, 0x58)];

test("repair dock encodes one safe allied recess in six level bytes", () => {
  assert.deepEqual(descriptor(compile({ repairDock: dock })), [2, 91, 94, 3, 84, 68]);
  assert.deepEqual(descriptor(compile({})), [0, 0, 0, 0, 0, 0]);
});

test("repair dock rejects unsafe sector, row, and authored turret overlap", () => {
  for (const repairDock of [
    { sector: 0, row: 248 }, { sector: 1, row: 249 }, { sector: 1, row: 0 },
    { sector: 1, row: 232 }, { sector: 1, row: 248, side: "hostile" },
  ]) {
    assert.throws(() => compile({ repairDock }), /repair dock/i);
  }
});

test("recipe replacement uses the remaining 36 bytes and a checked one-based selector", () => {
  const parts = Array.from({ length: 6 }, () => [-3, 3, 0, 1, 2, 3]);
  const level = compile({ repairDock: dock, islandRecipe: { slot: 2, parts } });
  assert.equal(descriptor(level)[0], 0x22);
  assert.deepEqual([...level.pages.islands.subarray(0x58, 0x7c)], parts.flat().map(n => n & 255));
  for (const islandRecipe of [{ slot: 4, parts }, { slot: 1, parts: parts.slice(1) },
    { slot: 1, parts: parts.map(() => [2, 1, 0, 1, 2, 3]) }]) {
    assert.throws(() => compile({ islandRecipe }), /island recipe/i);
  }
});
