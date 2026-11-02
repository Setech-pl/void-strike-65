import test from "node:test";
import assert from "node:assert/strict";
import {bossDefeat} from "../scripts/boss-trace-completion.mjs";

const fight = [{frame: 10, boss_state: 1, active_gameplay_frame: 7}];
const defeated = {kind: "boss-transition", stage: "defeat", phase: 2,
  trace_frame: 11, active_gameplay_frame: 8, host_frame: 30};

test("a summary alone cannot certify boss defeat", () => {
  assert.equal(bossDefeat(fight, [{kind: "end", stats: [2000]}]), undefined);
  assert.equal(bossDefeat(fight), undefined);
});
test("the defeated-phase PC observation supplies the missing frame boundary", () => {
  assert.deepEqual(bossDefeat(fight, [defeated]), {frame: 11, active_gameplay_frame: 8,
    host_frame: 30, source: "checked-death-handoff"});
  assert.equal(fight.length, 1, "no fabricated timed row is appended");
});
test("a death handoff with a still-fighting phase fails closed", () => {
  assert.throws(() => bossDefeat(fight, [{...defeated, phase: 0}]), /defeated boss phase/);
});
test("the frozen summary clock cannot replace an independently timed fight", () => {
  assert.throws(() => bossDefeat(fight, [{...defeated, fight_clock: 100}]), /independently sampled/);
});
test("historical inline-chain observations retain their original boundary", () => {
  const chain = {frame: 11, boss_state: 3, active_gameplay_frame: 8};
  assert.equal(bossDefeat([...fight, chain]), chain);
});
