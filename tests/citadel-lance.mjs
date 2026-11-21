// M6 stage 1 (docs/plans/m6-void-lance.md §7): the Citadel's VOID LANCE
// compositions, split as in tests/spine-lance.mjs (VS65-39).
import assert from "node:assert/strict";
import test from "node:test";

import { bossLevel, label } from "./boss-harness.mjs";
import { LANCE_MODES, lanceStress } from "./lance-states.mjs";

const CITADEL_LEVELS = { 1: bossLevel(4), 2: bossLevel(4, 1) };
export const CITADEL_LANCE_PARTS = 3;
const PART = Math.ceil(LANCE_MODES.length / CITADEL_LANCE_PARTS);

export function citadelLanceTest(tier, part) {
  const level = CITADEL_LEVELS[tier];
  const modes = LANCE_MODES.slice(part * PART, (part + 1) * PART);
  test(`M6: the Citadel with the VOID LANCE - level ${level} (tier ${tier}), states ${modes[0]}-${modes.at(-1)} ` +
    "under 8,500 reachable, rule (B)", { timeout: 590_000 }, async () => {
    label("boss", "gravity_on");
    const { regionFourStress } = await import("../scripts/measure-boss-stress-r4.mjs");
    const table = lanceStress((lance) => regionFourStress({ level, maxMeetings: 2, lance }), modes);
    assert.deepEqual(Object.keys(table), modes);
    console.log(`# the Citadel, level ${level}, the lance: ${Object.entries(table).map(([mode, { worst }]) => `${mode} ${worst.cycles}`).join(", ")}`);
    for (const [mode, { worst, clashes }] of Object.entries(table)) {
      assert.ok(worst.cycles <= 8500, `level ${level}, lance ${mode}: ${worst.cycles} (lasers ${worst.laserMode}, ${worst.k} ${worst.mode})`);
      assert.equal(clashes, 0, `level ${level}, lance ${mode}: rule (B)`);
    }
  });
}
