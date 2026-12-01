import assert from "node:assert/strict";
import test from "node:test";

import { regionFourStress } from "../scripts/measure-boss-stress-r4.mjs";
import { bossLevel } from "./boss-harness.mjs";

test("M6: the tier-4 Citadel's reachable lost-Lance stress stays within 8,500 cycles", () => {
  // The Citadel repeats every four campaign levels. Exercise its third appearance.
  const { cases, describe, worstOf } = regionFourStress({
    level: bossLevel(4) + 8, maxMeetings: 2, lance: "lost",
  });
  const worst = worstOf(cases.filter((entry) => entry.reach === "reachable"));
  console.log(`# ${describe(worst)}`);
  assert.ok(worst.cycles <= 8500, describe(worst));
  assert.equal(cases.reduce((total, entry) => total + entry.clashes, 0), 0, "rule (B)");
});
