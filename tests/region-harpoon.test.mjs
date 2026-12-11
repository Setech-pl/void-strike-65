// VS65-242 (campaign enemies v2 T11, docs/plans/new-enemy-mockups.md "L9
// Harpoon", branch docs/vs65-171-new-enemy-mockups): the eighth region enemy,
// a committed dive - phase-kit data (assets/regions/types/harpoon.json) on the
// kit's player-column target (KIT_HAS_PLAYER, first compiled into a level's
// run here, its dead lower clamp trimmed). NOT BOUND: its proposed L9 binding
// is a candidate (assets/regions/candidates.json), linked beside the Shutter
// as a test-only run; docs/diagnostics/vs65-242-bytes.md has the bytes and
// the flown placements. This file flies that run on the 6502 harness through
// the real Light kernel, light_shot and the Director:
//
//   * unbound: no shipped run carries the Harpoon or compiles the player's
//     column; the candidate is L9's;
//   * the run: the Shutter and the Harpoon, the player target, 4 B free;
//   * the look: a barbed spike, hostile hue plus the point; never the allied
//     steel, the point hostile on L9's grey; the warning a cocked head (a
//     change of silhouette); told from every L9 and L10 Light by its shape;
//   * admission, HP 2, 15 points; the flight: down to the top rail, tracking
//     the ship's column while it warns, the dive down the column it reached
//     (the rest spike), no shot, retired at the bottom; one at a time;
//   * the 6502 flight equals the reference model, the ship still or running;
//   * a survived hit while it warns shows the hit frame once, the warning
//     stays; in the dive it is the stock streak; kill: two basic hits;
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

const NAME = "harpoon";
const asset = typeAsset(NAME);
const ID = 9;
const CANDIDATE = { at: [9, 5, 2, 13], replaces: ["interceptor", "talon"], lanes: [96, 152], key: 0xc1,
  types: ["shutter", NAME], bytes: 1401 };
const WARN = [asset.args.warn.easy, asset.args.warn.medium, asset.args.warn.hard];
const RAIL = 24;
const DIVE_END = asset.phases.find((phase) => phase.name === "dive").arg;
const aim = (playerX) => Math.min(X_LAST, (playerX + 6) & 0xfc);
const M = (options = {}) => machine({ id: ID, name: NAME, ...options });

test("unbound: no shipped run carries the Harpoon or the player's column; its candidate is L9's, beside the Shutter", () => {
  assert.ok(!shippedBindings.some((binding) => binding.type === NAME), "bindings.json names no Harpoon");
  for (const run of manifest.regionRuns.runs) {
    assert.ok(!(run.content?.types ?? []).some((type) => type.name === NAME), `level ${run.level}: no Harpoon shipped`);
    assert.ok(!(run.content?.kit.verbs.player ?? false), `level ${run.level}: no player-column target shipped`);
  }
  assert.deepEqual(candidates.filter((c) => c.type === NAME).map((c) => c.level), [ID]);
  assert.deepEqual(manifest.regionRuns.runs.find((run) => run.level === ID).content.types.map((t) => t.name), ["shutter"]);
});

test("the candidate run: the Shutter and the Harpoon, the player-column target, 1,401 of 1,405 B", () => {
  const image = runImage(ID);
  const run = runOf(ID);
  const type = typeOf(ID, NAME);
  assert.deepEqual([...image.subarray(0, 4)], [0x52, 0x47, 3, ID], "format 3, level 9");
  assert.equal(image[5], CANDIDATE.types.length);
  assert.deepEqual(run.content.types.map((t) => t.name), CANDIDATE.types, "the Shutter keeps its look key");
  assert.equal(type.lookKey, CANDIDATE.key);
  const at = LOOKS - WINDOW + 16 * (type.lookKey & 0x0f);
  assert.deepEqual([...image.subarray(at, at + 16)], type.look, "the run's look table holds the Harpoon's look");
  const bound = bindingOf(ID, NAME);
  assert.deepEqual([bound.level, bound.sector, bound.wave, bound.index], CANDIDATE.at);
  assert.deepEqual([bound.replaces.archetype, bound.replaces.path], CANDIDATE.replaces);
  assert.ok(bound.replaces.count >= type.count);
  assert.deepEqual(bound.lanes, CANDIDATE.lanes);
  assert.equal(run.payloadBytes, CANDIDATE.bytes, "measured: docs/diagnostics/vs65-242-bytes.md");
  assert.ok(run.payloadBytes <= WINDOW_PAYLOAD);
  assert.equal(run.freeBytes, WINDOW_PAYLOAD - run.payloadBytes);
  assert.deepEqual([type.hp, type.score, type.count, type.spacing, type.entryOffset], [2, 15, 2, 136, 0]);
  assert.ok(type.longestLifeFrames < type.spacing, `life ${type.longestLifeFrames}: one live at a time`);
  assert.deepEqual(run.content.kit.verbs, { player: true, stop: false, bottom: false, frames: true, hit: true,
    shield: true, cap: false, block: true }, "the Shutter's verbs plus the player's column - no new verb");
  assert.equal(run.content.kit.constantFrames, true, "every type of the run has its pulse and hit frames");
  assert.ok(runLabels(ID).has("_region_c_tick"));
});

test("the look: a barbed spike; the warning a cocked head; never the allied steel; the point hostile on L9 and L10; told from every L9 and L10 Light", () => {
  const rows = [asset.look.rows, asset.look.armed.rows, asset.look.armed.pulse.rows, asset.look.armed.hit.rows].flat();
  assert.ok(rows.every((row) => /^[.WR]{8}$/.test(row)), "no S pixel (the allied steel)");
  assert.equal(asset.look.onWhiteHighlight, "R");
  const type = typeOf(ID, NAME);
  assert.equal(type.highlightAsHostile, true, "L9's grey $0C highlight: the point in the hostile hue");
  for (const frameName of ["base", "armed", "pulse", "hit"]) {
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
  // The friend/foe shape measure, at least half against every Light of the
  // reveal level and the planned recurrence (L10): 67 % / 58 % at the closest.
  for (const { id, count, values } of shapeDistances(type.look, [9, 10])) {
    assert.ok(count >= 5, `level ${id}: ${count} Lights`);
    for (const { name, value } of values) assert.ok(value >= 55, `level ${id}: ${name} ${value} %`);
  }
});

test("admission: the candidate wave is claimed on arm; HP 2, 15 points; the member on its lane, above the playfield", () => {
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

test("the flight: down to the top rail tracking the ship, the warning there, the dive down the column it reached, no shot, retired at the bottom", () => {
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
        // The transition frame still takes the track's step, then the column is fixed.
        const locked = dive[0].x;
        assert.ok(Math.abs(locked - track.at(-1).x) <= 4, `${label}: the dive starts where the tracking ended`);
        assert.ok(dive.length > 0 && dive.every((entry) => entry.x === locked), `${label}: the dive keeps the column it reached`);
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

test("hits: a survived hit while it warns shows the hit frame once and the warning stays; in the dive the stock streak; two basic hits kill, 15 points", () => {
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
    const { memory } = M();
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.dive &&
      memory[L("light_y") + index] >= 60);
    shoot(memory, s, BASIC);
    const seen = reactions(memory, s, type, 4);
    assert.equal(seen.filter((f) => f.streak).length, 3, "the common three-frame streak in the dive");
    assert.ok(seen.every((f) => f.tip === 0));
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
  for (const phase of ["enter", "track", "dive"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
  }
});
