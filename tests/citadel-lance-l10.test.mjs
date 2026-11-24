import assert from "node:assert/strict";
import test from "node:test";

import { measureCitadelLance } from "../scripts/measure-citadel-lance.mjs";
import { LANCE_MODES } from "./lance-states.mjs";

for (const mode of LANCE_MODES) {
  test(`M6: L10 Citadel Lance ${mode} stays within 8,500 cycles and obeys rule (B)`, () => {
    const { [mode]: { worst, clashes } } = measureCitadelLance({ modes: [mode] });
    console.log(`# L10 Lance ${mode}: ${worst.cycles} cycles`);
    assert.equal(clashes, 0, `Lance ${mode}: rule (B)`);
    assert.ok(worst.cycles <= 8500,
      `Lance ${mode}: ${worst.cycles} (lasers ${worst.laserMode}, ${worst.k} ${worst.mode})`);
  });
}
