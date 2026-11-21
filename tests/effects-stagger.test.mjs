import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  executeDebrisDestructionTrace,
} from "../scripts/debris-destruction-runtime.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(path.join(root, "src/main.s"), "utf8");

// Plasma FX (docs/plans/plasma-fx.md): the trace runs 48 frames, room for any
// class's break-up (a debris's lives 30 since B1.1, a Heavy's 45).
function finalFrames(artifact) {
  return executeDebrisDestructionTrace({ root, artifact, finalFrames: 48 }).records
    .filter((record) => record.phase === "FINAL");
}

test("character effects use bounded 3/2 slot groups without changing the PMG explosion", () => {
  assert.match(source, /effect_stagger_masks:\s*\n[\s\S]*?\.byte \$07,\$18/);
  assert.match(source,
    /SHARED_FIGHTER_EXPLOSION_FRAME_COUNT = 6[\s\S]*?SHARED_FIGHTER_EXPLOSION_FRAME_DURATION = 4/);
  assert.match(source, /update_transient_effects:[\s\S]*?dec EFFECT_TIMER,x/,
    "logical TTL must continue at 50 Hz");
  assert.match(source,
    /lda effect_stagger_masks,y[\s\S]*?and EFFECT_SCRATCH1[\s\S]*?eor #\$01/,
    "fragment glyph selection must advance only on the slot publication tick");
});

test("spawn reaches every visual slot within one PAL frame and preserves five slots", () => {
  const frames = finalFrames("atr");
  assert.equal(frames[0].effectActiveMask, 0x1f);
  assert.equal(frames[0].effectActiveCount, 5);
  assert.equal(frames[0].effectRenderedMask, 0x18);
  assert.equal(frames[1].effectRenderedMask, 0x1f);
  assert.equal(frames[1].effectActiveCount, 5);
  for (let slot = 1; slot < 5; slot += 1) {
    const ttl = frames.slice(0, 30).map((frame) =>
      frame.effects.find((effect) => effect.slot === slot)?.ttl).filter(Number.isInteger);
    assert.ok(ttl.every((value, index) => index === 0 || value === ttl[index - 1] - 1),
      `slot ${slot} logical TTL stopped advancing at 50 Hz`);
  }
});

// A debris's break-up expires on frame 30: B1 had moved it to 45, B1.1 item d
// (a Light's or a debris's lives 30) puts it back.
test("staggered expiry clears both parity groups without stale backing or ghosts", () => {
  const frames = finalFrames("atr");
  assert.equal(frames[30].effectActiveCount, 0);
  assert.notEqual(frames[30].effectRenderedMask, 0,
    "the opposite parity may remain visible for its one accepted latency frame");
  assert.equal(frames[31].effectRenderedMask, 0);
  assert.equal(frames[31].screen.every((value) => value === 0), true);
});

test("PairShot and generic-effect backing resolvers stay below the local fix ceiling", () => {
  const peak = Math.max(...Array.from({ length: 22 }, (unused, ringHead) =>
    executeDebrisDestructionTrace({ root, artifact: "atr", ringHead, finalFrames: 48 }).records
      .filter((record) => record.phase === "FINAL")
      .reduce((maximum, record) => Math.max(maximum,
        record.effectEraseCycles + record.effectRenderCycles), 0)));
  // RE-PINNED 2026-10-01 (recorded failures review, A10): the measured peak is 1,071 cycles
  // (was 1,032; delta over the 822-cycle baseline 249, was 210). The ceiling
  // below, 300 over the baseline, is the gate and is unchanged.
  // RE-PINNED 2026-10-01, roadmap 4.6 step 5 (docs/plans/director-4.6.md
  // §8.3): 1,071 -> 1,068. light_cell_resolve's below-range exit now returns
  // in place instead of branching to a far rts - one cycle less per captured
  // cell, three captures on the peak frame. Delta over the baseline 246.
  // RE-PINNED 2026-10-05, plasma FX (docs/plans/plasma-fx.md §12): 1,068 ->
  // 992 over the whole life. The renderer decides a cell's look first and
  // skips the three backing resolvers when the cell it covers is blank (code
  // 0, which none of them can resolve to anything else). The delta over the
  // baseline is 170. The gate below is unchanged.
  // RE-PINNED feat/interceptor-armour (owner answer F1 of 2026-10-12): 992 ->
  // 1,009. The Light kernel's erase compares a cell ignoring bit 7 (eor/asl,
  // +2 a cell) and its resolver takes the flashing codes $78-$7D too, so the
  // captures on the peak frame cost 17 more. Delta over the baseline 187; the
  // gate below is unchanged.
  // RE-PINNED VS65-27 (light smoothing R1, owner D3): 1,009 -> 1,020. The
  // resolver's code filter starts at the lowest quad code (52), so effect
  // captures of codes 52-119 take the masked range test too: +11 on the peak
  // frame. Delta over the baseline 198; the gate below is unchanged.
  // RE-PINNED VS65-38 (owner decision c): 1,020 -> 1,026. The filter's bit-5
  // test sends hull codes out early but costs +6 a captured code with bit 5
  // set (the debris and fragment codes 110-119): one such capture on the peak
  // frame. Delta over the baseline 204; the gate below is unchanged.
  assert.equal(peak, 1026);
  assert.equal(peak - 822, 204);
  assert.ok(peak - 822 < 300);
});
