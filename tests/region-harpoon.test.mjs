// VS65-242 (campaign enemies v2 T11, docs/plans/new-enemy-mockups.md "L9
// Harpoon", branch docs/vs65-171-new-enemy-mockups): the eighth region enemy,
// a committed dive - phase-kit data (assets/regions/types/harpoon.json) on the
// kit's player-column target (KIT_HAS_PLAYER, its dead lower clamp trimmed).
// VS65-250 (owner decision 2026-12-10 #1, option H-2): BOUND on L9 s5 w1
// instead of the Shutter, with VS65-171's lock as its own phase and frame
// (KIT_HAS_LOCK, tip state 6). This file flies L9's shipped run on the 6502
// harness through the real Light kernel, light_shot and the Director:
//
//   * bound: L9's run carries the Harpoon alone; no other run carries it or
//     the player's column or the lock; no candidate is left;
//   * the run: the Harpoon, the player target and the lock; the bytes;
//   * the look: a barbed spike, hostile hue plus the point; never the allied
//     steel, the point hostile on L9's grey; the warning a cocked head (a
//     change of silhouette); the lock frame unlike the warning, the hit
//     frame and the rest; told from every L9 and L10 Light by its shape;
//   * admission, HP 2, 15 points; the flight: down to the top rail, tracking
//     the ship's column while it warns, still with the lock frame for
//     16 / 12 / 8 frames, the dive down the locked column (the rest spike),
//     no shot, retired at the bottom; one at a time;
//   * the 6502 flight equals the reference model, the ship still or running;
//   * a survived hit while it warns shows the hit frame once, then the
//     warning again; VS65-251 (critic VS65-248 G3): in the lock the lock's
//     hit frame once, then the lock frame; in the dive the rest spike's hit
//     frame once, never the stock streak; kill: two basic hits;
//   * the generator: the player's column and the Bracket's stop never share
//     a run; run absent: the stock wave; the tick's measured cycles.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

import { compileLevel, defaultHullAsset } from "../scripts/level-compiler.mjs";
import { compileRegionContent, simulateKitFlight } from "../scripts/region-content.mjs";
import {
  BASIC, INTERCEPTOR_RECORD, L, LOOKS, WINDOW, WINDOW_PAYLOAD, X_FIRST, X_LAST,
  bindingIndexOf, bindingOf, call, candidates, flyUntil, flyWave, frame, kitOf, level, live, lit, machine, manifest,
  phaseOf, pixelDiff, pixels, reactions, runImage, runLabels, runOf, shapeDistances, shippedBindings, shoot, slot,
  tickCosts, tipState, typeAsset, typeOf,
} from "./region-candidate-harness.mjs";

const LOCK_TIP = 6;
const REST_HIT_TIP = 7;   // VS65-251
const LOCK_HIT_TIP = 8;

const NAME = "harpoon";
const asset = typeAsset(NAME);
const ID = 9;
// VS65-250: L9 s5 w1, the pincer Wingmen the Shutter held. VS65-251: 1,274 B
// with the rest and lock hit frames (1,212 before).
const BOUND = { at: [9, 5, 1], replaces: ["wingman", "pincer"], lanes: [96, 152], key: 0xc0,
  types: [NAME], bytes: 1274 };
const WARN = [asset.args.warn.easy, asset.args.warn.medium, asset.args.warn.hard];
const LOCK = [asset.args.lock.easy, asset.args.lock.medium, asset.args.lock.hard];
const RAIL = 24;
const DIVE_END = asset.phases.find((phase) => phase.name === "dive").arg;
const aim = (playerX) => Math.min(X_LAST, (playerX + 6) & 0xfc);
const M = (options = {}) => machine({ id: ID, name: NAME, ...options });

test("bound (VS65-250, H-2): L9 alone carries the Harpoon, instead of the Shutter; no other run has it, the player's column or the lock; no candidate", () => {
  assert.deepEqual(shippedBindings.filter((binding) => binding.type === NAME).map((b) => b.level), [ID]);
  for (const run of manifest.regionRuns.runs) {
    const here = run.level === ID;
    assert.equal((run.content?.types ?? []).some((type) => type.name === NAME), here, `level ${run.level}`);
    assert.equal(run.content?.kit.verbs.player ?? false, here, `level ${run.level}: the player-column target`);
    assert.equal(run.content?.kit.verbs.lock ?? false, here, `level ${run.level}: the lock`);
  }
  assert.equal(candidates.filter((c) => c.type === NAME).length, 0, "no Harpoon candidate is left");
  assert.deepEqual(manifest.regionRuns.runs.find((run) => run.level === ID).content.types.map((t) => t.name), [NAME],
    "the Shutter left L9 (it stays on L5)");
});

test("the run: the Harpoon alone, the player-column target and the lock, 1,274 of 1,405 B", () => {
  const image = runImage(ID);
  const run = runOf(ID);
  const type = typeOf(ID, NAME);
  assert.deepEqual([...image.subarray(0, 4)], [0x52, 0x47, 3, ID], "format 3, level 9");
  assert.equal(image[5], BOUND.types.length);
  assert.deepEqual(run.content.types.map((t) => t.name), BOUND.types, "L9's only region type");
  assert.equal(type.lookKey, BOUND.key);
  const at = LOOKS - WINDOW + 16 * (type.lookKey & 0x0f);
  assert.deepEqual([...image.subarray(at, at + 16)], type.look, "the run's look table holds the Harpoon's look");
  const bound = bindingOf(ID, NAME);
  assert.deepEqual([bound.level, bound.sector, bound.wave], BOUND.at);
  assert.deepEqual([bound.replaces.archetype, bound.replaces.path], BOUND.replaces);
  assert.ok(bound.replaces.count >= type.count);
  assert.deepEqual(bound.lanes, BOUND.lanes);
  assert.equal(run.payloadBytes, BOUND.bytes, "measured (VS65-250; VS65-242's with a steady lock: 1,179)");
  assert.ok(run.payloadBytes <= WINDOW_PAYLOAD);
  assert.equal(run.freeBytes, WINDOW_PAYLOAD - run.payloadBytes);
  assert.deepEqual([type.hp, type.score, type.count, type.spacing, type.entryOffset], [2, 15, 2, 136, 0]);
  assert.deepEqual(Object.keys(type.phaseIndex), ["enter", "track", "lock", "dive", "exit"]);
  assert.ok(type.longestLifeFrames < type.spacing, `life ${type.longestLifeFrames}: one live at a time`);
  assert.deepEqual(run.content.kit.verbs, { player: true, stop: false, bottom: false, frames: true, hit: false,
    shield: false, cap: false, block: false, lock: true, restHit: true },
  "the player's column and the lock (VS65-250), the rest and lock hit frames (VS65-251)");
  assert.equal(run.content.kit.constantFrames, true, "every type of the run has its pulse and hit frames");
  assert.ok(runLabels(ID).has("_region_c_tick"));
});

test("the look: a barbed spike; the warning a cocked head; never the allied steel; the point hostile on L9 and L10; told from every L9 and L10 Light", () => {
  const rows = [asset.look.rows, asset.look.armed.rows, asset.look.armed.pulse.rows, asset.look.armed.hit.rows,
    asset.look.armed.lock.rows, asset.look.armed.restHit.rows, asset.look.armed.lockHit.rows].flat();
  assert.ok(rows.every((row) => /^[.WR]{8}$/.test(row)), "no S pixel (the allied steel)");
  assert.equal(asset.look.onWhiteHighlight, "R");
  const type = typeOf(ID, NAME);
  assert.equal(type.highlightAsHostile, true, "L9's grey $0C highlight: the point in the hostile hue");
  for (const frameName of ["base", "armed", "pulse", "hit", "lock", "restHit", "lockHit"]) {
    assert.ok(pixels(type.armed[frameName]).every((p) => p === 0 || p === 3), `${frameName}: hostile hue only on L9`);
  }
  const rest = lit(type.look);
  const row = (cell, r) => cell.slice(r * 8, r * 8 + 8).map(Number).join("");
  for (const r of [0, 1, 2, 3, 4, 5, 6, 7]) assert.equal(row(rest, r), [...row(rest, r)].reverse().join(""), `rest row ${r}: symmetric`);
  for (const frameName of ["armed", "pulse", "hit"]) {
    const cell = lit(type.armed[frameName]);
    assert.ok(pixelDiff(cell, rest) >= 8, `${frameName}: ${pixelDiff(cell, rest)} pixels from the rest spike`);
  }
  assert.ok(pixelDiff(lit(type.armed.pulse), lit(type.armed.armed)) >= 8, "the pulse frame moves the barbs and flares the point");
  // VS65-250 (owner rule: a lock frame looks different from the warning): the
  // lock frame is unlike both warning frames, the hit frame and the rest.
  for (const frameName of ["armed", "pulse", "hit", "base"]) {
    const apart = pixelDiff(lit(type.armed.lock), lit(type.armed[frameName]));
    assert.ok(apart >= 8, `the lock frame is ${apart} pixels from the ${frameName} cell`);
  }
  // VS65-251 (critic VS65-248 G3: a hit in the dive showed the streak's solid
  // block): the rest and lock hit frames keep their pose's silhouette - most
  // of its lit pixels, a few toggled (the crack) - and are no warning frame.
  for (const [hitName, poseName] of [["restHit", "base"], ["lockHit", "lock"]]) {
    const own = lit(type.armed[hitName]);
    const pose = lit(type.armed[poseName]);
    const kept = pose.filter((pixel, i) => pixel && own[i]).length;
    const lits = pose.filter(Boolean).length;
    assert.ok(kept >= lits - 6 && pixelDiff(own, pose) >= 3 && pixelDiff(own, pose) <= 8,
      `${hitName}: ${kept} of the ${poseName}'s ${lits} pixels kept, ${pixelDiff(own, pose)} toggled`);
    for (const frameName of ["armed", "pulse", "hit"]) {
      assert.ok(pixelDiff(own, lit(type.armed[frameName])) >= 6, `${hitName} is unlike the ${frameName} frame`);
    }
  }
  // The friend/foe shape measure, at least half against every Light of the
  // reveal level and the planned recurrence (L10): 67 % / 58 % at the closest.
  for (const { id, count, values } of shapeDistances(type.look, [9, 10], NAME)) {
    assert.ok(count >= 5, `level ${id}: ${count} Lights`);
    for (const { name, value } of values) assert.ok(value >= 55, `level ${id}: ${name} ${value} %`);
  }
});

test("admission: the bound wave is claimed on arm; HP 2, 15 points; the member on its lane, above the playfield", () => {
  const type = typeOf(ID, NAME);
  const { memory } = M();
  assert.equal(memory[L("_light_wave_archetype")], 0, "the region record");
  assert.equal(memory[L("_light_wave_look")], type.lookKey);
  assert.equal(memory[L("_light_wave_spacing_frames")], type.spacing);
  assert.equal(memory[L("_light_wave_remaining")], type.count, "two members, not the WaveDef's");
  assert.equal(memory[L("_m3_armed_path")], 0xff, "the path is dropped");
  frame(memory);
  assert.deepEqual(live(memory), [0], "one admitted");
  assert.equal(slot(memory, "_light_hp"), 2);
  assert.equal(memory[L("region_light_score")], 0x15, "15 points, BCD");
  assert.equal(slot(memory, "light_y"), 0, "admitted above the playfield (no entry row)");
});

test("the flight: down to the top rail tracking the ship, the warning there, still with the lock frame, the dive down the locked column, no shot, retired at the bottom", () => {
  const type = typeOf(ID, NAME);
  const PHASE = phaseOf(type);
  const runs = [
    ["still left", () => 60], ["still centre", () => 124], ["still right", () => 196],
    ["running right", (n) => Math.min(200, 48 + 2 * n)], ["running left", (n) => Math.max(48, 200 - 2 * n)],
  ];
  for (const difficulty of [0, 1, 2]) {
    for (const [what, player] of runs) {
      const label = `d${difficulty} ${what}`;
      const { memory } = M({ difficulty, playerX: player(0), contact: false });
      const { members, maxLive } = flyWave(memory, type, { player });
      assert.equal(maxLive, 1, `${label}: one Harpoon at a time`);
      assert.equal(members.length, 2, `${label}: two members`);
      members.forEach((member, side) => {
        const log = member.frames;
        assert.ok(log.every((entry) => entry.shots === 0), `${label}: no shot`);
        const track = log.map((entry, n) => ({ ...entry, n })).filter((entry) => entry.phase === PHASE.track);
        const lock = log.map((entry, n) => ({ ...entry, n })).filter((entry) => entry.phase === PHASE.lock);
        const dive = log.map((entry, n) => ({ ...entry, n })).filter((entry) => entry.phase === PHASE.dive);
        assert.equal(track.length, WARN[difficulty], `${label} side ${side}: the warning on the rail`);
        assert.ok(track.every((entry) => entry.y === RAIL), `${label}: on the top rail (row ${RAIL}) while it warns`);
        // Each frame it closes on the ship's cell by at most a cell.
        track.forEach((entry) => {
          const want = aim(member.players[entry.n]);
          const before = log[entry.n - 1].x;
          assert.ok(Math.abs(entry.x - before) <= 4, `${label}: a cell a frame at most`);
          assert.ok(entry.x === want || Math.abs(want - entry.x) < Math.abs(want - before) || before === want,
            `${label} frame ${entry.n}: toward the ship's cell`);
        });
        // The phase's first frame keeps the look (VS65-198: no glyph write on the transition frame).
        assert.ok(track.slice(1).every((entry) => entry.tip === 1 || entry.tip === 2), `${label}: never the rest spike in the warning`);
        assert.ok(track.some((entry) => entry.tip === 2), `${label}: it blinks`);
        // Steady for the blink's last KIT_STEADY_FRAMES: its last 7 frames and the transition frame.
        assert.ok(track.slice(-7).every((entry) => entry.tip === 1), `${label}: steady at the end`);
        // VS65-250: the lock - its transition frame still takes the track's
        // step, then the column is fixed; still, on the rail, the lock frame
        // steady for the difficulty's lock (VS65-171: 16 / 12 / 8 frames).
        assert.equal(lock.length, LOCK[difficulty], `${label}: the lock's frames`);
        const locked = lock[0].x;
        assert.ok(Math.abs(locked - track.at(-1).x) <= 4, `${label}: the lock starts where the tracking ended`);
        assert.ok(lock.every((entry) => entry.x === locked && entry.y === RAIL), `${label}: still on the rail while locked`);
        assert.ok(lock.every((entry) => entry.tip === LOCK_TIP), `${label}: the lock frame, steady (${lock.map((e) => e.tip)})`);
        assert.equal(dive[0].n, lock.at(-1).n + 1, `${label}: the dive follows the lock`);
        assert.ok(dive.length > 0 && dive.every((entry) => entry.x === locked), `${label}: the dive keeps the locked column`);
        assert.ok(dive.every((entry) => entry.tip === 0), `${label}: the dive shows the rest spike (the commitment)`);
        assert.ok(dive.slice(1).every((entry, i) => entry.y === dive[i].y + 4), `${label}: 4 lines a frame`);
        assert.ok(dive.at(-1).y >= DIVE_END - 4 && dive.at(-1).y <= DIVE_END, `${label}: down to row ${DIVE_END}`);
        assert.equal(log.at(-1).state, 0, `${label}: retired`);
        assert.ok(log.every((entry) => entry.x >= X_FIRST && entry.x <= X_LAST && entry.y < 232), `${label}: on the playfield`);
        assert.ok(log.length <= type.longestLifeFrames + 1, `${label}: life ${log.length}`);
        if (what.startsWith("still")) assert.equal(locked, aim(player(0)), `${label}: over the still ship's guns`);
      });
    }
  }
});

test("the 6502 flight is the reference model's, frame for frame, the ship still or running and the token refused at random", () => {
  const summary = runOf(ID).content;
  const kit = kitOf(summary);
  const binding = bindingIndexOf(ID, NAME);
  const typeIndex = summary.bindings[binding].typeIndex;
  const type = kit.types[typeIndex];
  let cases = 0;
  for (const difficulty of [0, 1, 2]) {
    for (const player of [() => 48, () => 124, () => 200, (n) => Math.min(200, 48 + 2 * n), (n) => Math.max(48, 200 - 2 * (n >> 1))]) {
      for (const seed of [0, 1]) {
        let state = seed * 7919 + 17;
        const random = () => ((state = (state * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
        const denials = Array.from({ length: 900 }, () => seed !== 0 && random() < 0.6);
        const { memory } = M({ difficulty, playerX: player(0), contact: false });
        const { members } = flyWave(memory, type, { denyAt: (n) => denials[n], player });
        assert.equal(members.length, type.count);
        members.forEach((member, side) => {
          const want = simulateKitFlight(kit, { type: typeIndex, binding, side, difficulty,
            token: (n) => !member.denied[n], player: (n) => member.players[n] });
          const pick = (entry) => `x${entry.x} y${entry.y} live${entry.state} tip${entry.tip} fire${entry.fire}`;
          const got = member.frames.map(pick);
          const expected = want.map(pick);
          const at = got.findIndex((entry, i) => entry !== expected[i]);
          assert.ok(at < 0 && got.length === expected.length,
            `d${difficulty} seed ${seed} side ${side}: frame ${at} (of ${got.length} / ${expected.length}) is ${got[at]}, the model ${expected[at]}`);
          cases += 1;
        });
      }
    }
  }
  assert.equal(cases, 3 * 5 * 2 * 2);
});

test("hits: a survived hit while it warns shows the hit frame once and the warning stays; in the lock the lock's hit frame (VS65-251); in the dive the rest spike's hit frame, never the streak (VS65-251); two basic hits kill, 15 points", () => {
  const type = typeOf(ID, NAME);
  const PHASE = phaseOf(type);
  for (const want of [1, 2]) {
    const { memory } = M({ difficulty: 0 });
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.track &&
      memory[L("light_fire_timer") + index] >= 2 && memory[L("light_fire_timer") + index] <= WARN[0] - 12 &&
      tipState(memory, index, type.armed) === want);
    const shot = shoot(memory, s, BASIC);
    assert.equal(shot.hp, 1, `from ${want}: one point`);
    const seen = reactions(memory, s, type, 4);
    assert.ok(seen.every((f) => !f.streak), `from ${want}: never the streak over the warning`);
    assert.equal(seen[0].tip, 3, `from ${want}: the hit frame`);
    assert.ok(seen.slice(1).every((f) => f.tip === 1 || f.tip === 2), `from ${want}: then the warning (${seen.map((f) => f.tip)})`);
  }
  {
    // VS65-250: a hit during the lock (ROOKIE: 16 frames) - VS65-251: the
    // lock's hit frame once (VS65-250's hit frame was the cocked head's,
    // the warning's shape), then the lock frame again; never the streak.
    const { memory } = M({ difficulty: 0 });
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.lock &&
      memory[L("light_fire_timer") + index] === 3);
    const shot = shoot(memory, s, BASIC);
    assert.equal(shot.hp, 1, "locked: one point");
    const seen = reactions(memory, s, type, 4);
    assert.ok(seen.every((f) => !f.streak), "locked: never the streak");
    assert.equal(seen[0].tip, LOCK_HIT_TIP, "locked: the lock's hit frame");
    assert.ok(seen.slice(1).every((f) => f.tip === LOCK_TIP && f.phase === PHASE.lock),
      `locked: then the lock frame (${seen.map((f) => f.tip)})`);
  }
  {
    const { memory } = M();
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.dive &&
      memory[L("light_y") + index] >= 60);
    shoot(memory, s, BASIC);
    const seen = reactions(memory, s, type, 4);
    // VS65-251 (critic VS65-248 G3): the cracked spike once, drawn on its
    // cell boundary, then the rest spike; never the streak's block.
    assert.ok(seen.every((f) => !f.streak), `the dive: never the streak (${seen.map((f) => f.streak)})`);
    assert.equal(seen[0].tip, REST_HIT_TIP, "the dive: the rest spike's hit frame");
    assert.ok(seen.slice(1).every((f) => f.tip === 0 && f.phase === PHASE.dive), `the dive: then the rest spike (${seen.map((f) => f.tip)})`);
  }
  {
    const { memory } = M();
    for (let n = 0; n < 20; n += 1) frame(memory);
    memory[L("light_slot")] = 0;
    assert.equal(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 1 survived");
    assert.notEqual(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 2 lethal");
    memory[L("score_bcd_lo")] = 0;
    memory[L("score_bcd_hi")] = 0;
    call(memory, L("light_destroyed_score"));
    assert.equal(memory[L("score_bcd_lo")], 0x15, "15 points");
  }
});

test("contact: the dive through a still ship's rows is the stock Light contact - 3 / 5 / 7 tenths, one damage unit to the Harpoon", () => {
  const type = typeOf(ID, NAME);
  const PHASE = phaseOf(type);
  for (const difficulty of [0, 1, 2]) {
    const { memory } = M({ difficulty, playerX: 124, playerY: 200 });
    memory[L("BROAD_PLAYER_HEALTH")] = 10;      // PLAYER_HEALTH_UNITS: the harness starts at 0
    const health = memory[L("BROAD_PLAYER_HEALTH")];
    let hit = null;
    for (let n = 0; n < 200 && hit === null; n += 1) {
      const before = memory.slice(L("light_state"), L("light_state") + 4);
      const phases = [0, 1, 2, 3].map((s) => memory[L("_light_burst_left") + s]);
      const columns = [0, 1, 2, 3].map((s) => memory[L("light_x") + s]);
      frame(memory);
      if (memory[L("BROAD_PLAYER_HEALTH")] !== health) {
        const s = [0, 1, 2, 3].find((index) => before[index] !== 0 && phases[index] === PHASE.dive);
        hit = { s, x: columns[s], hp: memory[L("_light_hp") + s] };
      }
    }
    assert.ok(hit !== null && hit.s !== undefined, `d${difficulty}: the diving Harpoon reached the ship`);
    assert.equal(health - memory[L("BROAD_PLAYER_HEALTH")], [3, 5, 7][difficulty], `d${difficulty}: the stock Light contact`);
    assert.equal(hit.x, aim(124), "over the still ship's guns when it hit");
    assert.equal(hit.hp, 1, "one damage unit to the Harpoon (a second contact frame kills it)");
  }
});

test("the generator: the player's column and the Bracket's stop never share a run; the Harpoon alone compiles the player target", () => {
  const index = 3;
  const compiled = compileLevel(level(ID, index), { hullAsset: defaultHullAsset(), file: "region-harpoon.json" });
  const binding = (type, wave) => ({ type, level: ID, sector: 1, wave, replaces: { archetype: "interceptor", path: "swoop-return" },
    lanes: [96, 152] });
  const compile = (types, bindings) => compileRegionContent({ file: "level-9", source: { level: ID, types, bindings } },
    ID, new Map([[ID, compiled]]));
  const alone = compile([structuredClone(asset)], [binding(NAME, index + 1)]);
  assert.equal(alone.summary.kit.verbs.player, true);
  assert.match(alone.header.toString(), /#define KIT_HAS_PLAYER 1/);
  assert.match(alone.header.toString(), /#define KIT_HAS_ENTRY_ROW 0/);
  assert.throws(() => compile([structuredClone(asset), typeAsset("bracket")], [binding(NAME, index + 1)]),
    /player's column or the stop, not both/);
  // VS65-250: the lock - only in a run with a lock type; state 6 past the
  // padded block and deflect states; a lock phase needs its frame, the frame
  // a lock phase, and it differs from every armed frame.
  assert.match(alone.header.toString(), /#define KIT_HAS_LOCK 1/);
  assert.match(alone.header.toString(), /#define KIT_TIP_LOCK 6u/);
  assert.equal(alone.summary.kit.verbs.lock, true);
  // VS65-251: then the rest hit (7) and the lock hit (8) behind the lock.
  assert.match(alone.tips.toString(), /kit_tip_state:\n {8}\.byte 0, 16, 32, 48, 0, 0, 64, 80, 96\n/);
  assert.match(alone.header.toString(), /#define KIT_HAS_REST_HIT 1/);
  assert.equal(alone.summary.kit.verbs.restHit, true);
  const lockbolt = compile([typeAsset("lockbolt")], [{ ...binding("lockbolt", index + 1), lanes: [100, 148] }]);
  assert.match(lockbolt.header.toString(), /#define KIT_HAS_LOCK 0/);
  assert.match(lockbolt.header.toString(), /#define KIT_HAS_REST_HIT 0/);
  assert.equal(lockbolt.summary.kit.verbs.restHit, undefined);
  // A rest-hit frame on one type of a run needs one on every type; a lock hit
  // needs the rest hit, and a rest-hit type with a lock needs its lock hit.
  assert.throws(() => compile([structuredClone(asset), typeAsset("lockbolt")], [binding(NAME, index + 1)]),
    /rest-hit frame needs one for every type/);
  const noLockHit = structuredClone(asset);
  delete noLockHit.look.armed.lockHit;
  assert.throws(() => compile([noLockHit], [binding(NAME, index + 1)]), /needs a lockHit frame/);
  assert.equal(lockbolt.summary.kit.verbs.lock, undefined);
  const noFrame = structuredClone(asset);
  delete noFrame.look.armed.lock;
  delete noFrame.look.armed.lockHit; // VS65-251: the lock's hit frame needs the lock
  assert.throws(() => compile([noFrame], [binding(NAME, index + 1)]), /lock phase but no look.armed.lock/);
  const noPhase = structuredClone(asset);
  noPhase.phases.find((phase) => phase.name === "lock").telegraph = "steady";
  assert.throws(() => compile([noPhase], [binding(NAME, index + 1)]), /look.armed.lock needs a lock phase/);
  const likePulse = structuredClone(asset);
  likePulse.look.armed.lock = structuredClone(asset.look.armed.pulse);
  assert.throws(() => compile([likePulse], [binding(NAME, index + 1)]), /lock must differ from the pulse frame/);
  const steel = structuredClone(asset);
  steel.look.armed.lock.rows[0] = ".S....S.";
  assert.throws(() => compile([steel], [binding(NAME, index + 1)]), /never the allied steel/);
});

test("run absent or disarmed: the wave is the level's own (stock record, path, count)", () => {
  for (const options of [{ run: false }, { armed: false }]) {
    const { memory } = M(options);
    assert.equal(memory[L("_light_wave_remaining")], 4, "its four members");
    frame(memory);
    assert.equal(slot(memory, "_light_archetype"), INTERCEPTOR_RECORD, "a stock Interceptor");
  }
});

test("the Harpoon's measured cycles on the harness: the tick per phase, under the kit's 860 bound", () => {
  const type = typeOf(ID, NAME);
  const names = Object.fromEntries(Object.entries(type.phaseIndex).map(([phase, index]) => [index + 1, phase]));
  const costs = tickCosts([0, 2].flatMap((difficulty) => [60, 124].map((playerX) =>
    ({ memory: M({ difficulty, playerX }).memory, names }))), 140);
  if (process.env.VS65_HARPOON_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_HARPOON_COST_REPORT, `${JSON.stringify({
      method: "MEASURED on the 6502 harness, no DMA: _asm_m3_tick entry-through-RTS for a Harpoon slot, worst per phase, ROOKIE and ACE, the ship at 60 and 124",
      tick: costs }, null, 2)}\n`);
  }
  for (const phase of ["enter", "track", "lock", "dive"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
  }
});
