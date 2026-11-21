// M6 stage 1 (docs/plans/m6-void-lance.md §7): the VOID LANCE in each of its
// states (tests/lance-states.mjs) on the Spine's compositions, levels 7 and 11
// (the Spine's laser tiers 2 and 4). Not a test file itself.
//
// VS65-39: one test of both levels and all eighteen states ran about 20
// minutes (MEASURED 1,184-1,959 s in full runs), longer than one 595-s
// foreground batch. Each (level, state) pair is an independent composition
// (scripts/measure-boss-stress-field.mjs, about 22 s on a quiet machine), so
// the pairs are split over six files - a third of a level's states each (six,
// about 2.5 minutes alone on a quiet machine) - with the same clauses on every
// pair; node --test runs the files in parallel. Four files of nine states
// passed in 294 s at a load average of 20 but ran out of a 595-s batch at 50.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { bossRegionDirectory } from "../scripts/boss-assets.mjs";
import { bossLevel, root } from "./boss-harness.mjs";
import { LANCE_MODES } from "./lance-states.mjs";

const hasDraft = fs.existsSync(path.join(bossRegionDirectory(root, 3), "modules.json"));
// RE-POINTED feat/m7-boss-rotation (owner 2026-11-19): the Spine ends levels
// 3 / 7 / 11; its laser tier 2 and tier 4 levels are 7 and 11.
const SPINE_LEVELS = { 2: bossLevel(3), 4: bossLevel(3, 2) };
export const SPINE_LANCE_PARTS = 3;
const PART = Math.ceil(LANCE_MODES.length / SPINE_LANCE_PARTS);

// tier: 2 or 4; part: 0, 1 or 2 (a third of LANCE_MODES, in order).
export function spineLanceTest(tier, part) {
  const level = SPINE_LEVELS[tier];
  const modes = LANCE_MODES.slice(part * PART, (part + 1) * PART);
  test(`M6: the Spine with the VOID LANCE - level ${level} (tier ${tier}), states ${modes[0]}-${modes.at(-1)} ` +
    "under 8,500 reachable, rule (B)", { timeout: 590_000 }, async () => {
    assert.ok(hasDraft);
    const { fieldStress } = await import("../scripts/measure-boss-stress-field.mjs");
    const { lanceStress } = await import("./lance-states.mjs");
    const table = lanceStress((lance) => fieldStress({ level, lance }), modes);
    assert.deepEqual(Object.keys(table), modes);
    console.log(`# region 3, level ${level}, the lance: ${Object.entries(table).map(([mode, { worst }]) => `${mode} ${worst.cycles}`).join(", ")}`);
    for (const [mode, { worst, clashes }] of Object.entries(table)) {
      assert.ok(worst.cycles <= 8500, `level ${level}, lance ${mode}: ${worst.cycles}`);
      assert.equal(clashes, 0, `lance ${mode}: rule (B)`);
    }
  });
}
