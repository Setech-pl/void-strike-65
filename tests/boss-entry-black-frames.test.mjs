import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { label, readBuild } from "./boss-harness.mjs";

const generator = new URL("../scripts/runtime-wall-trace.mjs", import.meta.url);
const entry = { start_host_frame: 775, next_start_host_frame: 1070 };
const armed = { event: "armed", armed: true };
const displayOn = {
  event: "display_on", from_host: 775, to_host: 791, host_frames: 16,
  // VS65-246 (G1): the banner adds single-line player DMA for the ship, $21 -> $39.
  // VS65-251 (critic VS65-248 G1): the black before it keeps the ship - player
  // DMA alone ($18), no list.
  a: 0x39, dmactl_before: 0x18, dmactl: 0x39, dlist: 0x7990, colbk: 0,
};
const jsonl = (...records) => records.map((record) => JSON.stringify(record)).join("\n");

async function evaluate(raw) {
  // Fail at the missing clause on main before importing its CLI entry point.
  assert.ok(/export function bossEntryBlackFrames\(/.test(fs.readFileSync(generator, "utf8")),
    "the native boss-entry black-frames clause is missing");
  const { bossEntryBlackFrames } = await import(generator);
  return bossEntryBlackFrames(raw, entry);
}

test("the linked banner display-on label marks STA DMACTL", () => {
  const pc = label("boss", "banner_display_on");
  const offset = label("boss", "__BOSS_BANNER_RAM_FILEOFFS__") +
    pc - label("boss", "__BOSS_BANNER_RUN__");
  assert.deepEqual([...readBuild("boss.bin").subarray(offset, offset + 3)], [0x8d, 0x00, 0xd4]);
});

test("boss-entry black frames reports the observed interval without pinning it to 16", async () => {
  const observation = { ...displayOn, to_host: 792, host_frames: 17 };
  assert.deepEqual(await evaluate(jsonl(armed, observation)), {
    armed: true, observation, violation: null,
  });
});

test("boss-entry black frames fails when DMA is still off after the store", async () => {
  const observation = { ...displayOn, dmactl: 0 };
  const result = await evaluate(jsonl(armed, observation));
  assert.equal(result.armed, true);
  assert.deepEqual(result.observation, observation);
  assert.match(result.violation, /DMACTL.*after.*store/);
});

test("boss-entry black frames fails when the black has no ship (DMA off) or shows the list (VS65-251)", async () => {
  for (const before of [0, 0x39, 0x3e]) {
    const result = await evaluate(jsonl(armed, { ...displayOn, dmactl_before: before }));
    assert.match(result.violation, /DMACTL.*before.*store/, `DMACTL ${before} before the banner`);
  }
});

test("boss-entry black frames reports a missing or unarmed observation", async () => {
  assert.match((await evaluate(undefined)).violation, /missing DFTITLE/);
  assert.match((await evaluate("")).violation, /missing DFTITLE/);
  assert.match((await evaluate(jsonl(armed))).violation, /missing.*display-on/);
  const result = await evaluate(jsonl({ ...armed, armed: false }, displayOn));
  assert.equal(result.armed, false);
  assert.match(result.violation, /not armed/);
});

test("boss-entry black frames rejects a malformed or mismatched observation", async () => {
  assert.match((await evaluate("{")).violation, /malformed DFTITLE/);
  assert.match((await evaluate(jsonl(armed, { ...displayOn, from_host: 774, host_frames: 17 })))
    .violation, /outside the boss-entry transition/);
  assert.match((await evaluate(jsonl(armed, { ...displayOn, dlist: 0x4000 })))
    .violation, /display list/);
});
