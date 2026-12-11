// VS65-242 (campaign enemies v2 T14, docs/plans/new-enemy-mockups.md "L12
// Sledge", branch docs/vs65-171-new-enemy-mockups): the tenth region enemy, a
// row rake - phase-kit data (assets/regions/types/sledge.json) and one small
// kit verb, KIT_HAS_ENTRY_ROW: the member is admitted on its row. VS65-250
// (owner decision 2026-12-10 #3): BOUND on L12 s1 w1 (the recall Wingmen),
// lanes 200/48, at HP 1 (the binding's 0-B tune); docs/diagnostics/
// vs65-242-bytes.md has the bytes and the flown placements. This file flies
// L12's shipped run on the 6502 harness through the real Light kernel,
// light_shot and the Director:
//
//   * bound: L12 alone carries the Sledge and the entry row; no candidate;
//   * the run: the Sledge alone with the entry row; the bytes;
//   * the look: a flat ram block, hostile hue only on L12; the warning
//     raises the rams (a change of silhouette); told from every L12 Light;
//   * admission on row 184 at its edge, HP 1 (tuned), 20 points; the flight: the
//     warning still at the edge, the rake across the whole row at a cell a
//     frame, one frame at the far edge, retired; no shot; one at a time;
//   * the 6502 flight equals the reference model;
//   * a survived hit while it warns (HP raised by a poke: at HP 1 every hit
//     kills) shows the hit frame once and the warning stays; in the rake the
//     stock streak; kill: one basic hit at the shipped HP 1;
//   * the generator: the entry row is a whole ring row, compiled only into a
//     run that has one; run absent: the stock wave; the tick's cycles.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

import { compileLevel, defaultHullAsset } from "../scripts/level-compiler.mjs";
import { compileRegionContent, simulateKitFlight } from "../scripts/region-content.mjs";
import {
  BASIC, INTERCEPTOR_RECORD, L, LOOKS, WINDOW, WINDOW_PAYLOAD, X_FIRST, X_LAST,
  bindingIndexOf, bindingOf, call, candidates, flyUntil, flyWave, frame, kitOf, level, live, lit, machine, manifest,
  phaseOf, pixelDiff, pixels, reactions, runImage, runOf, shapeDistances, shippedBindings, shoot, slot,
  tickCosts, tipState, typeAsset, typeOf,
} from "./region-candidate-harness.mjs";

const NAME = "sledge";
const asset = typeAsset(NAME);
const ID = 12;
const BOUND = { at: [12, 1, 1, 0], replaces: ["wingman", "recall"], lanes: [200, 48], key: 0xc0, types: [NAME],
  bytes: 1157 };
const WARN = [asset.args.warn.easy, asset.args.warn.medium, asset.args.warn.hard];
const ROW = asset.entryRow;
const M = (options = {}) => machine({ id: ID, name: NAME, ...options });

test("bound (VS65-250): L12 alone carries the Sledge and the entry row, at HP 1; no candidate is left", () => {
  assert.deepEqual(shippedBindings.filter((binding) => binding.type === NAME).map((b) => [b.level, b.tune]), [[ID, { hp: 1 }]]);
  for (const run of manifest.regionRuns.runs) {
    const here = run.level === ID;
    assert.equal((run.content?.types ?? []).some((type) => type.name === NAME), here, `level ${run.level}`);
    assert.equal(run.content?.kit.verbs.entryRow, here ? true : undefined, `level ${run.level}: the entry row`);
  }
  assert.equal(candidates.filter((c) => c.type === NAME).length, 0, "no Sledge candidate is left");
});

test("the run: the Sledge alone with the entry row; the bytes", () => {
  const image = runImage(ID);
  const run = runOf(ID);
  const type = typeOf(ID, NAME);
  assert.deepEqual([...image.subarray(0, 4)], [0x52, 0x47, 3, ID]);
  assert.deepEqual(run.content.types.map((t) => t.name), BOUND.types);
  assert.equal(type.lookKey, BOUND.key);
  const at = LOOKS - WINDOW + 16 * (type.lookKey & 0x0f);
  assert.deepEqual([...image.subarray(at, at + 16)], type.look);
  const bound = bindingOf(ID, NAME);
  assert.deepEqual([bound.level, bound.sector, bound.wave, bound.index], BOUND.at);
  assert.deepEqual([bound.replaces.archetype, bound.replaces.path], BOUND.replaces);
  assert.ok(bound.replaces.count >= type.count);
  assert.deepEqual(bound.lanes, BOUND.lanes);
  assert.equal(run.payloadBytes, BOUND.bytes, "measured: docs/diagnostics/vs65-242-bytes.md");
  assert.ok(run.payloadBytes <= WINDOW_PAYLOAD);
  // VS65-250 (owner decision 2026-12-10 #3): HP 1, the binding's tune (the type's own HP is 3).
  assert.equal(asset.hp, 3);
  // VS65-251 (VS65-249 play review, fair warnings): 176 frames between the members (VS65-250: 112).
  assert.deepEqual([type.hp, type.score, type.count, type.spacing, type.entryOffset, type.entryRow], [1, 20, 2, 176, 0, 184]);
  assert.ok(type.longestLifeFrames < type.spacing, `life ${type.longestLifeFrames}: one live at a time`);
  assert.deepEqual(run.content.kit.verbs, { player: false, stop: false, bottom: false, frames: true, hit: false,
    shield: false, cap: false, block: false, entryRow: true }, "the frames and the entry row - no hit disposition");
});

test("the look: a flat ram block; the warning raises the rams; hostile hue only on L12; told from every L12 Light", () => {
  const rows = [asset.look.rows, asset.look.armed.rows, asset.look.armed.pulse.rows, asset.look.armed.hit.rows].flat();
  assert.ok(rows.every((row) => /^[.WR]{8}$/.test(row)), "no S pixel (the allied steel)");
  const type = typeOf(ID, NAME);
  assert.equal(type.highlightAsHostile, true, "L12's grey $0C highlight: the lamps in the hostile hue");
  for (const frameName of ["base", "armed", "pulse", "hit"]) {
    assert.ok(pixels(type.armed[frameName]).every((p) => p === 0 || p === 3), `${frameName}: hostile hue only on L12`);
  }
  const rest = lit(type.look);
  for (const frameName of ["armed", "pulse", "hit"]) {
    const cell = lit(type.armed[frameName]);
    assert.ok(pixelDiff(cell, rest) >= 4, `${frameName}: ${pixelDiff(cell, rest)} pixels from the rest beam`);
    // The rams: lit pixels above and below the beam (rows 0-2, 6-7) at its ends.
    const ends = [0, 1, 2, 6, 7].flatMap((r) => [cell[r * 8], cell[r * 8 + 1], cell[r * 8 + 6], cell[r * 8 + 7]]);
    assert.ok(ends.some(Boolean), `${frameName}: the rams show`);
  }
  assert.ok([0, 1, 2, 6, 7].every((r) => rest.slice(r * 8, r * 8 + 8).every((p) => !p)), "at rest a flat three-row beam");
  assert.ok(pixelDiff(lit(type.armed.pulse), lit(type.armed.armed)) >= 4, "the pulse frame flares the jaws");
  for (const { id, values } of shapeDistances(type.look, [12], NAME)) {
    for (const { name, value } of values) assert.ok(value >= 55, `level ${id}: ${name} ${value} %`);
  }
});

test("admission: claimed on arm; HP 1 (tuned), 20 points; admitted on row 184 at its edge (the first member on the right)", () => {
  const type = typeOf(ID, NAME);
  const { memory } = M();
  assert.equal(memory[L("_light_wave_archetype")], 0);
  assert.equal(memory[L("_light_wave_look")], type.lookKey);
  assert.equal(memory[L("_light_wave_remaining")], type.count);
  frame(memory);
  assert.deepEqual(live(memory), [0], "one admitted");
  assert.equal(slot(memory, "_light_hp"), 1, "the binding's tune");
  assert.equal(memory[L("region_light_score")], 0x20, "20 points, BCD");
  assert.equal(slot(memory, "light_y"), ROW, "on its row from the admission frame");
  assert.equal(slot(memory, "light_x"), X_LAST, "the first member at the right edge");
});

test("the flight: the warning still at its edge on row 184, the rake across the row at a cell a frame, a frame at the far edge, retired; no shot", () => {
  const type = typeOf(ID, NAME);
  const PHASE = phaseOf(type);
  for (const difficulty of [0, 1, 2]) {
    for (const playerX of [48, 124, 200]) {
      const label = `d${difficulty} x${playerX}`;
      const { memory } = M({ difficulty, playerX, playerY: 120 });
      const { members, maxLive } = flyWave(memory, type);
      assert.equal(maxLive, 1, `${label}: one Sledge at a time`);
      assert.equal(members.length, 2);
      assert.ok(members[1].start - members[0].start >= type.spacing);
      members.forEach((member, side) => {
        const log = member.frames;
        const [from, to] = side === 0 ? [X_LAST, X_FIRST] : [X_FIRST, X_LAST];
        assert.ok(log.every((entry) => entry.shots === 0), `${label}: no shot`);
        assert.ok(log.every((entry) => entry.y === ROW), `${label}: on row ${ROW} from admission to retirement`);
        const appear = log.filter((entry) => entry.phase === PHASE.appear);
        // VS65-251: 36 frames, the entry (VS65-250's 4 covered the deferred look install only).
        assert.equal(appear.length, 36, `${label}: 36 frames as the rest beam at its edge (the entry)`);
        assert.ok(appear.every((entry) => entry.x === from && entry.tip === 0), `${label} side ${side}: at its edge`);
        const warn = log.filter((entry) => entry.phase === PHASE.warn);
        assert.ok(warn.every((entry) => entry.x === from), `${label} side ${side}: still at its edge while it warns`);
        assert.equal(warn.length, WARN[difficulty], `${label}: the warning`);
        // The phase's first frame keeps the look (VS65-198: no glyph write on the transition frame).
        assert.ok(warn.slice(1).every((entry) => entry.tip === 1 || entry.tip === 2), `${label}: never the rest beam in the warning`);
        // Steady for the blink's last KIT_STEADY_FRAMES: its last 7 frames and the transition frame.
        assert.ok(warn.slice(-7).every((entry) => entry.tip === 1), `${label}: steady at the end`);
        const rake = log.filter((entry) => entry.phase === PHASE.rake);
        assert.ok(rake.every((entry) => entry.tip === 0), `${label}: the rest beam rakes`);
        assert.ok(rake.every((entry, i) => i === 0 || Math.abs(entry.x - rake[i - 1].x) === 4), `${label}: a cell a frame`);
        assert.equal(rake.length, (X_LAST - X_FIRST) / 4, `${label}: the whole row (38 frames)`);
        assert.equal(rake[0].x, from, `${label}: from its own edge`);
        const far = log.filter((entry) => entry.phase === PHASE.exit && entry.state !== 0);
        assert.deepEqual(far.map((entry) => entry.x), [to], `${label}: one frame at the far edge`);
        assert.equal(log.at(-1).state, 0, `${label}: retired`);
        assert.ok(log.every((entry) => entry.x >= X_FIRST && entry.x <= X_LAST));
      });
    }
  }
});

// The token is refused at random only once a member has started its warning:
// its admission takes the frame's token and the pair's look install the next
// deferrable one, which the appear phase leaves room for (with a token drought
// longer than the appear phase the warning's first frames show the rest beam
// until the blink's next change - visual only, the kernel's deferral).
test("the 6502 flight is the reference model's, frame for frame, for both sides, every difficulty and token pattern", () => {
  const summary = runOf(ID).content;
  const kit = kitOf(summary);
  const binding = bindingIndexOf(ID, NAME);
  const typeIndex = summary.bindings[binding].typeIndex;
  const type = kit.types[typeIndex];
  let cases = 0;
  for (const difficulty of [0, 1, 2]) {
    for (const seed of [0, 1, 2]) {
      let state = seed * 7919 + 5;
      const random = () => ((state = (state * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const denials = Array.from({ length: 900 }, () => seed !== 0 && random() < 0.6);
      const { memory } = M({ difficulty, playerY: 120 });
      const PHASE = phaseOf(typeOf(ID, NAME));
      const warned = () => [0, 1, 2, 3].some((s) => memory[L("light_state") + s] !== 0 &&
        memory[L("_light_burst_left") + s] >= PHASE.warn);
      const { members } = flyWave(memory, type, { denyAt: (n) => denials[n] && warned() });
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

test("hits: a survived hit while it warns shows the hit frame once and the warning stays; in the rake the stock streak; one basic hit kills at HP 1, 20 points", () => {
  const type = typeOf(ID, NAME);
  const PHASE = phaseOf(type);
  for (const want of [1, 2]) {
    const { memory } = M({ difficulty: 0, playerY: 120 });
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.warn &&
      memory[L("light_fire_timer") + index] >= 2 && memory[L("light_fire_timer") + index] <= WARN[0] - 12 &&
      tipState(memory, index, type.armed) === want);
    // VS65-250: the shipped HP 1 dies to any hit; the type's own HP 3 shows
    // its hit frame (the frame stays in the run for a recurrence's HP).
    memory[L("_light_hp") + s] = 3;
    const shot = shoot(memory, s, BASIC);
    assert.equal(shot.hp, 2, `from ${want}: one point`);
    const seen = reactions(memory, s, type, 4);
    assert.ok(seen.every((f) => !f.streak), `from ${want}: never the streak over the warning`);
    assert.equal(seen[0].tip, 3, `from ${want}: the hit frame`);
    assert.ok(seen.slice(1).every((f) => f.tip === 1 || f.tip === 2), `from ${want}: then the warning (${seen.map((f) => f.tip)})`);
  }
  {
    const { memory } = M({ playerY: 120 });
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.rake &&
      memory[L("light_x") + index] <= 160);
    memory[L("_light_hp") + s] = 3;
    shoot(memory, s, BASIC);
    const seen = reactions(memory, s, type, 4);
    assert.equal(seen.filter((f) => f.streak).length, 3, "the common streak in the rake");
  }
  {
    const { memory } = M({ playerY: 120 });
    frame(memory);
    memory[L("light_slot")] = 0;
    assert.notEqual(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 1 lethal (HP 1)");
    memory[L("score_bcd_lo")] = 0;
    memory[L("score_bcd_hi")] = 0;
    call(memory, L("light_destroyed_score"));
    assert.equal(memory[L("score_bcd_lo")], 0x20, "20 points");
  }
});

test("the generator: the entry row is a whole ring row; KIT_HAS_ENTRY_ROW only in a run that has one; the model admits on it", () => {
  const index = 3;
  const compiled = compileLevel(level(ID, index), { hullAsset: defaultHullAsset(), file: "region-sledge.json" });
  const binding = (type) => ({ type, level: ID, sector: 1, wave: index + 1, replaces: { archetype: "interceptor", path: "swoop-return" },
    lanes: [200, 48] });
  const compile = (types, bindings) => compileRegionContent({ file: "level-12", source: { level: ID, types, bindings } },
    ID, new Map([[ID, compiled]]));
  const sledge = compile([structuredClone(asset)], [binding(NAME)]);
  assert.match(sledge.header.toString(), /#define KIT_HAS_ENTRY_ROW 1/);
  assert.match(sledge.header.toString(), /#define KIT_TYPE_ROW 184u/);
  assert.equal(simulateKitFlight(sledge.kit, { type: 0, binding: 0, side: 0, difficulty: 1 })[0].y, ROW);
  for (const row of [180, 20, 232]) {
    const bad = structuredClone(asset);
    bad.entryRow = row;
    assert.throws(() => compile([bad], [binding(NAME)]), /entryRow/);
  }
  const lockbolt = compile([typeAsset("lockbolt")], [{ ...binding("lockbolt"), lanes: [100, 148] }]);
  assert.match(lockbolt.header.toString(), /#define KIT_HAS_ENTRY_ROW 0/);
  assert.equal(lockbolt.summary.kit.verbs.entryRow, undefined);
  // Beside a type without one, that type's row is 0 (above the playfield).
  const both = compile([structuredClone(asset), typeAsset("lockbolt")], [binding(NAME)]);
  assert.match(both.header.toString(), /#define KIT_TYPE_ROW 184u,0u/);
});

test("run absent or disarmed: the wave is the level's own (stock record, path, count)", () => {
  for (const options of [{ run: false }, { armed: false }]) {
    const { memory } = M(options);
    assert.equal(memory[L("_light_wave_remaining")], 4);
    frame(memory);
    assert.equal(slot(memory, "_light_archetype"), INTERCEPTOR_RECORD);
  }
});

test("the Sledge's measured cycles on the harness: the tick per phase, under the kit's 860 bound", () => {
  const type = typeOf(ID, NAME);
  const names = Object.fromEntries(Object.entries(type.phaseIndex).map(([phase, index]) => [index + 1, phase]));
  const costs = tickCosts([0, 2].map((difficulty) => ({ memory: M({ difficulty, playerY: 120 }).memory, names })), 120);
  if (process.env.VS65_SLEDGE_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_SLEDGE_COST_REPORT, `${JSON.stringify({
      method: "MEASURED on the 6502 harness, no DMA: _asm_m3_tick entry-through-RTS for a Sledge slot, worst per phase, ROOKIE and ACE",
      tick: costs }, null, 2)}\n`);
  }
  for (const phase of ["warn", "rake"]) assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
});
