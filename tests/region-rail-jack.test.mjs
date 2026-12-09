// VS65-242 (campaign enemies v2 T12, docs/plans/region-enemies-v1.md "Rail
// Jack - stepped broadside", branch docs/vs65-165-region-enemy-proposals): the
// ninth region enemy - pure phase-kit data (assets/regions/types/rail-jack.json),
// the Spire's two-shot script with a step along its rail between the shots.
// NOT BOUND: its proposed L10 binding is a candidate
// (assets/regions/candidates.json), linked beside the Barb Mine as a
// test-only run; docs/diagnostics/vs65-242-bytes.md has the bytes and the
// flown placements. This file flies that run on the 6502 harness through the
// real Light kernel, light_shot and the Director:
//
//   * unbound: no shipped run carries the Rail Jack; the candidate is L10's;
//   * the run: the Barb Mine and the Rail Jack, no new verb; the bytes;
//   * the look: a turret on two rails, hostile hue plus the core; the warning
//     clamps the rails and runs the gun down through them; told from every
//     L10, L11 and L12 Light by its shape;
//   * admission, HP 2, 20 points; the flight: down its outer column, a
//     warning and a PULSE there, six cells inward along the rail, a warning
//     and a PULSE at its lane, the climb out; one at a time;
//   * the 6502 flight equals the reference model;
//   * a survived hit while it warns shows the hit frame once and the warning
//     stays; on the step the stock streak; kill: two basic hits;
//   * run absent: the stock wave; the tick's measured cycles.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

import { simulateKitFlight } from "../scripts/region-content.mjs";
import {
  BASIC, INTERCEPTOR_RECORD, L, LOOKS, PULSE, WINDOW, WINDOW_PAYLOAD, X_FIRST, X_LAST,
  bindingIndexOf, bindingOf, call, candidates, flyUntil, flyWave, frame, kitOf, live, lit, machine, manifest,
  phaseOf, pixelDiff, pixels, reactions, runImage, runOf, shapeDistances, shippedBindings, shoot, slot,
  tickCosts, tipState, typeAsset, typeOf,
} from "./region-candidate-harness.mjs";

const NAME = "rail-jack";
const asset = typeAsset(NAME);
const ID = 10;
const CANDIDATE = { at: [10, 1, 2, 1], replaces: ["interceptor", "fork"], lanes: [96, 152], key: 0xc1,
  types: ["barb-mine", NAME], bytes: 1264 };
const WARN = [asset.args.warn.easy, asset.args.warn.medium, asset.args.warn.hard];
const STATION = asset.phases.find((phase) => phase.name === "enter").arg;
const M = (options = {}) => machine({ id: ID, name: NAME, ...options });

test("unbound: no shipped run carries the Rail Jack; its candidate is L10's, beside the Barb Mine", () => {
  assert.ok(!shippedBindings.some((binding) => binding.type === NAME), "bindings.json names no Rail Jack");
  for (const run of manifest.regionRuns.runs) {
    assert.ok(!(run.content?.types ?? []).some((type) => type.name === NAME), `level ${run.level}: no Rail Jack shipped`);
  }
  assert.deepEqual(candidates.filter((c) => c.type === NAME).map((c) => c.level), [ID]);
  assert.deepEqual(manifest.regionRuns.runs.find((run) => run.level === ID).content.types.map((t) => t.name), ["barb-mine"]);
});

test("the candidate run: the Barb Mine and the Rail Jack, no new verb; the bytes", () => {
  const image = runImage(ID);
  const run = runOf(ID);
  const type = typeOf(ID, NAME);
  assert.deepEqual([...image.subarray(0, 4)], [0x52, 0x47, 3, ID]);
  assert.deepEqual(run.content.types.map((t) => t.name), CANDIDATE.types, "the Barb Mine keeps its look key");
  assert.equal(type.lookKey, CANDIDATE.key);
  const at = LOOKS - WINDOW + 16 * (type.lookKey & 0x0f);
  assert.deepEqual([...image.subarray(at, at + 16)], type.look);
  const bound = bindingOf(ID, NAME);
  assert.deepEqual([bound.level, bound.sector, bound.wave, bound.index], CANDIDATE.at);
  assert.deepEqual([bound.replaces.archetype, bound.replaces.path], CANDIDATE.replaces);
  assert.ok(bound.replaces.count >= type.count);
  assert.deepEqual(bound.lanes, CANDIDATE.lanes);
  assert.equal(run.payloadBytes, CANDIDATE.bytes, "measured: docs/diagnostics/vs65-242-bytes.md");
  assert.ok(run.payloadBytes <= WINDOW_PAYLOAD);
  assert.deepEqual([type.hp, type.score, type.count, type.spacing, type.entryOffset], [2, 20, 2, 184, 24]);
  assert.ok(type.longestLifeFrames < type.spacing, `life ${type.longestLifeFrames}: one live at a time`);
  assert.deepEqual(run.content.kit.verbs, { player: false, stop: false, bottom: false, frames: true, hit: false,
    shield: false, cap: false, block: false }, "the Barb Mine's verbs: nothing new");
});

test("the look: a turret on two rails; the warning clamps them and runs the gun through; never the allied steel; told from every L10-L12 Light", () => {
  const rows = [asset.look.rows, asset.look.armed.rows, asset.look.armed.pulse.rows, asset.look.armed.hit.rows].flat();
  assert.ok(rows.every((row) => /^[.WR]{8}$/.test(row)), "no S pixel (the allied steel)");
  const type = typeOf(ID, NAME);
  assert.equal(type.highlightAsHostile, true, "L10's white $0E highlight: the core in the hostile hue");
  for (const frameName of ["base", "armed", "pulse", "hit"]) {
    assert.ok(pixels(type.armed[frameName]).every((p) => p === 0 || p === 3), `${frameName}: hostile hue only on L10`);
  }
  const rest = lit(type.look);
  const row = (cell, r) => cell.slice(r * 8, r * 8 + 8).map(Number).join("");
  assert.equal(row(rest, 0), "11111111", "the upper rail");
  assert.equal(row(rest, 6), "11111111", "the lower rail");
  for (const frameName of ["armed", "pulse", "hit"]) {
    const cell = lit(type.armed[frameName]);
    assert.ok(pixelDiff(cell, rest) >= 8, `${frameName}: ${pixelDiff(cell, rest)} pixels from the rest turret`);
    assert.equal(row(cell, 5).slice(3, 5), "11", `${frameName}: the barrel below the chassis`);
  }
  assert.ok(pixelDiff(lit(type.armed.pulse), lit(type.armed.armed)) >= 4, "the pulse frame closes the clamps and flares the muzzle");
  for (const { id, values } of shapeDistances(type.look, [9, 10, 11, 12])) {
    for (const { name, value } of values) assert.ok(value >= 50, `level ${id}: ${name} ${value} %`);
  }
});

test("admission: claimed on arm; HP 2, 20 points; the left member six cells outside its lane", () => {
  const type = typeOf(ID, NAME);
  const { memory } = M();
  assert.equal(memory[L("_light_wave_archetype")], 0);
  assert.equal(memory[L("_light_wave_look")], type.lookKey);
  assert.equal(memory[L("_light_wave_remaining")], type.count);
  assert.equal(memory[L("_m3_armed_path")], 0xff);
  frame(memory);
  assert.deepEqual(live(memory), [0]);
  assert.equal(slot(memory, "_light_hp"), 2);
  assert.equal(memory[L("region_light_score")], 0x20);
  assert.equal(slot(memory, "light_x"), CANDIDATE.lanes[0] - 24, "the outer station");
});

test("the flight: down the outer column, a warning and a PULSE there, six cells along the rail, a warning and a PULSE at the lane, the climb out", () => {
  const type = typeOf(ID, NAME);
  const PHASE = phaseOf(type);
  for (const difficulty of [0, 1, 2]) {
    for (const playerX of [60, 124, 190]) {
      const label = `d${difficulty} x${playerX}`;
      const { memory } = M({ difficulty, playerX });
      const { members, maxLive } = flyWave(memory, type);
      assert.equal(maxLive, 1, `${label}: one Rail Jack at a time`);
      assert.equal(members.length, 2);
      assert.ok(members[1].start - members[0].start >= type.spacing);
      members.forEach((member, side) => {
        const log = member.frames.map((entry, n) => ({ ...entry, n }));
        const lane = CANDIDATE.lanes[side];
        const outer = side === 0 ? lane - 24 : lane + 24;
        const enter = log.filter((entry) => entry.phase === PHASE.enter);
        assert.ok(enter.every((entry) => entry.x === outer && entry.tip === 0), `${label} side ${side}: straight down the outer column`);
        const shots = log.filter((entry) => entry.shots > 0);
        assert.equal(shots.length, 2, `${label} side ${side}: two shots`);
        assert.ok(shots.every((entry) => entry.fire === PULSE), `${label}: PULSEs`);
        assert.deepEqual(shots.map((entry) => [entry.x, entry.y]), [[outer, STATION], [lane, STATION]], `${label}: one from each station`);
        for (const name of ["warn", "rearm"]) {
          const warn = log.filter((entry) => entry.phase === PHASE[name]);
          assert.equal(warn.length, WARN[difficulty], `${label}: the ${name} warning's length`);
          assert.ok(warn.every((entry) => entry.y === STATION && entry.x === (name === "warn" ? outer : lane)), `${label}: still at its station`);
          // The phase's first frame keeps the look (VS65-198: no glyph write on the transition frame).
          assert.ok(warn.slice(1).every((entry) => entry.tip === 1 || entry.tip === 2), `${label}: never the rest turret in the ${name}`);
          // Steady for the blink's last KIT_STEADY_FRAMES: its last 7 frames and the shot's frame.
          assert.ok(warn.slice(-7).every((entry) => entry.tip === 1), `${label}: steady before the ${name} shot`);
        }
        const step = log.filter((entry) => entry.phase === PHASE.step);
        assert.ok(step.length >= 5 && step.length <= 7, `${label}: six cells along the rail (${step.length} frames)`);
        assert.ok(step.every((entry, i) => entry.y === STATION && (i === 0 || Math.abs(entry.x - step[i - 1].x) === 4)), `${label}: a cell a frame, on the rail`);
        const exit = log.filter((entry) => entry.phase === PHASE.exit && entry.state !== 0);
        assert.ok(exit.length > 0 && exit.every((entry) => entry.x === lane && entry.tip === 0), `${label}: it climbs out from its lane`);
        assert.equal(log.at(-1).state, 0, `${label}: retired`);
        assert.ok(log.every((entry) => entry.x >= X_FIRST && entry.x <= X_LAST));
      });
    }
  }
});

test("the 6502 flight is the reference model's, frame for frame, for both sides, every difficulty and token pattern", () => {
  const summary = runOf(ID).content;
  const kit = kitOf(summary);
  const binding = bindingIndexOf(ID, NAME);
  const typeIndex = summary.bindings[binding].typeIndex;
  const type = kit.types[typeIndex];
  let cases = 0;
  for (const difficulty of [0, 1, 2]) {
    for (const seed of [0, 1, 2]) {
      let state = seed * 7919 + 3;
      const random = () => ((state = (state * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const denials = Array.from({ length: 900 }, () => seed !== 0 && random() < 0.6);
      const { memory } = M({ difficulty });
      const { members } = flyWave(memory, type, { denyAt: (n) => denials[n] });
      assert.equal(members.length, type.count);
      members.forEach((member, side) => {
        const want = simulateKitFlight(kit, { type: typeIndex, binding, side, difficulty, token: (n) => !member.denied[n] });
        const pick = (entry) => `x${entry.x} y${entry.y} live${entry.state} tip${entry.tip} fire${entry.fire}`;
        const got = member.frames.map(pick);
        const expected = want.map(pick);
        const at = got.findIndex((entry, i) => entry !== expected[i]);
        assert.ok(at < 0 && got.length === expected.length,
          `d${difficulty} seed ${seed} side ${side}: frame ${at} is ${got[at]}, the model ${expected[at]}`);
        cases += 1;
      });
    }
  }
  assert.equal(cases, 3 * 3 * 2);
});

test("hits: a survived hit while it warns shows the hit frame once and the warning stays; on the step the stock streak; two basic hits kill, 20 points", () => {
  const type = typeOf(ID, NAME);
  const PHASE = phaseOf(type);
  for (const phase of ["warn", "rearm"]) {
    for (const want of [1, 2]) {
      const { memory } = M({ difficulty: 0 });
      const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE[phase] &&
        memory[L("light_fire_timer") + index] >= 2 && memory[L("light_fire_timer") + index] <= WARN[0] - 12 &&
        tipState(memory, index, type.armed) === want);
      const shot = shoot(memory, s, BASIC);
      assert.equal(shot.hp, 1, `${phase} from ${want}: one point`);
      const seen = reactions(memory, s, type, 4);
      assert.ok(seen.every((f) => !f.streak), `${phase} from ${want}: never the streak over the warning`);
      assert.equal(seen[0].tip, 3, `${phase} from ${want}: the hit frame`);
      assert.ok(seen.slice(1).every((f) => f.tip === 1 || f.tip === 2), `${phase} from ${want}: then the warning (${seen.map((f) => f.tip)})`);
    }
  }
  {
    const { memory } = M();
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.step);
    shoot(memory, s, BASIC);
    const seen = reactions(memory, s, type, 3);
    assert.ok(seen.filter((f) => f.streak).length >= 2, "the common streak on the step");
  }
  {
    const { memory } = M();
    for (let n = 0; n < 30; n += 1) frame(memory);
    memory[L("light_slot")] = 0;
    assert.equal(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 1 survived");
    assert.notEqual(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 2 lethal");
    memory[L("score_bcd_lo")] = 0;
    memory[L("score_bcd_hi")] = 0;
    call(memory, L("light_destroyed_score"));
    assert.equal(memory[L("score_bcd_lo")], 0x20, "20 points");
  }
});

test("run absent or disarmed: the wave is the level's own (stock record, path, count)", () => {
  for (const options of [{ run: false }, { armed: false }]) {
    const { memory } = M(options);
    assert.equal(memory[L("_light_wave_remaining")], 4);
    frame(memory);
    assert.equal(slot(memory, "_light_archetype"), INTERCEPTOR_RECORD);
  }
});

test("the Rail Jack's measured cycles on the harness: the tick per phase, under the kit's 860 bound", () => {
  const type = typeOf(ID, NAME);
  const names = Object.fromEntries(Object.entries(type.phaseIndex).map(([phase, index]) => [index + 1, phase]));
  const costs = tickCosts([0, 2].map((difficulty) => ({ memory: M({ difficulty }).memory, names })), 200);
  if (process.env.VS65_RAIL_JACK_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_RAIL_JACK_COST_REPORT, `${JSON.stringify({
      method: "MEASURED on the 6502 harness, no DMA: _asm_m3_tick entry-through-RTS for a Rail Jack slot, worst per phase, ROOKIE and ACE, the token granted",
      tick: costs }, null, 2)}\n`);
  }
  for (const phase of ["enter", "warn", "fire", "step", "rearm", "fire2", "exit"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
  }
});
