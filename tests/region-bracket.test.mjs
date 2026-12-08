// VS65-221 (campaign enemies v2 T8, docs/plans/new-enemy-mockups.md variant A
// "Split jaws"): the fifth region enemy, phase-kit data
// (assets/regions/types/bracket.json) plus one kit verb, the player-relative
// stop (KIT_HAS_STOP, src/c/region-kit.c): revealed on L6 beside the
// recurring Scuttle (owner decision 2026-12-08 ~09:05, option A of VS65-218:
// the Shutter no longer recurs on L6) and recurring on L8, driven on the 6502
// harness through the real Light kernel and Director with the shipped
// build/region-run-l<level>.bin.
//
//   * the runs: L6 carries it as look $C1 after the Scuttle's $C0, L8 alone as
//     $C0; every binding resolved against the compiled campaign level, the
//     level images untouched; only the Bracket's runs compile the stop verb;
//     no allied-steel pixel, and on a white-highlight level no highlight
//     pixel either;
//   * the look: a clamp open at the top at rest; the jaws close, the lamps
//     light and the muzzle drops while armed - a change of silhouette, told
//     from every same-level Light by its shape;
//   * admission: the bound wave is claimed on arm, the first tick sets the HP
//     and the 20-point score, the members start at the binding's edges;
//   * the flight: the player's column P is sampled once, at admission; the
//     member slides along the top rail to P - left (the left member) or
//     P + right (the right one; VS65-224: the type's `stop`, 16 / 16 before),
//     blinks its warning, one PULSE straight down, crosses
//     over P to the other stop, warns again, a second PULSE, climbs out;
//     never a shot into P itself; one Bracket at a time;
//   * near a wall the outward stop is skipped with its warning and its shot:
//     the inward one still fires; every column stays on the playfield;
//   * the 6502 flight equals the reference model (simulateKitFlight) frame
//     for frame for every binding, side, difficulty, sampled column and
//     token pattern;
//   * kill: the basic gun's hits, the last lethal; 20 points;
//   * a survived hit while armed shows the hit frame for one frame, never the
//     streak;
//   * the generator refuses a stop chain the kit cannot skip safely;
//   * run absent (or disarmed) -> the wave flies as the level authors it;
//   * the tick's measured cost on the harness.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";
import {
  compileLevel, defaultHullAsset, LEVEL_CORE_ADDRESS, LEVEL_GEOMETRY_ADDRESS, LEVEL_PAYLOAD_ADDRESS,
} from "../scripts/level-compiler.mjs";
import { measure, model } from "../scripts/friend-foe-colours.mjs";
import { compileRegionContent, simulateKitFlight, STOP } from "../scripts/region-content.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const build = (name) => path.join(root, "build", name);
function readLabels(file) {
  const labels = new Map();
  for (const line of fs.readFileSync(build(file), "utf8").split(/\r?\n/)) {
    const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
    if (match && !labels.has(match[2])) labels.set(match[2], Number.parseInt(match[1], 16));
  }
  return labels;
}
const labels = new Map();
for (const file of ["void-strike-65.lbl", "encounter-director.lbl", "integration-glue.lbl",
  "light-kernel.lbl", "weapon-roles.lbl", "l2.lbl"]) {
  for (const [name, address] of readLabels(file)) if (!labels.has(name)) labels.set(name, address);
}
const L = (name) => {
  const address = labels.get(name);
  assert.ok(Number.isInteger(address), `missing label ${name}`);
  return address;
};
const manifest = JSON.parse(fs.readFileSync(build("manifest.json"), "utf8"));
const asset = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/bracket.json"), "utf8"));
const runOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
const runImage = (level) => fs.readFileSync(build(`region-run-l${level}.bin`));
// [level, sector, wave, level-wide WaveDef index, archetype, path, look key,
// the run's types] as the build compiles each level.
const BOUND = {
  6: { at: [6, 5, 1, 11], replaces: ["wingman", "rampart-sweep"], key: 0xc1, types: ["scuttle", "bracket"], lanes: [48, 200] },
  8: { at: [8, 2, 2, 4], replaces: ["interceptor", "fan-climb"], key: 0xc0, types: ["bracket"], lanes: [64, 184] },
};
const BRACKET_LEVELS = Object.keys(BOUND).map(Number);
const typeOf = (level, name = "bracket") => runOf(level).content.types.find((type) => type.name === name);
const bindingOf = (level, name = "bracket") => runOf(level).content.bindings.find((binding) => binding.type === name);
const bindingIndexOf = (level) => runOf(level).content.bindings.findIndex((binding) => binding.type === "bracket");
const phaseArg = (name) => asset.phases.find((phase) => phase.name === name).arg;

const WINDOW = 0x0c00;
const WINDOW_END = 0x1180;
const WINDOW_PAYLOAD = 0x117d - WINDOW;
const ARM = 0x0c04;
const ARMED_BYTE = 0xa5;
const LOOKS = 0x0c08;
const L2_VALID = 0x86b3;
const LEVEL_ID = 0xa603;
const WAVE_CURSOR = 0x80f7;
const PAIR0 = 0x4400 + 120 * 8;
const FN_INSTALL = 1;
const PULSE = 1;
const INTERCEPTOR_RECORD = 24;
const LIGHT_POOL = [5, 6, 7, 8].map((slot) => 0x5400 + slot);
const X_FIRST = 48;
const X_LAST = 200;
const RAIL = phaseArg("enter");
const WARN = [asset.args.warn.easy, asset.args.warn.medium, asset.args.warn.hard];
// The column a stock path aims at (lifecycle.c m3_target): the sample.
// VS65-224: the type's stop data (the summary's; the stock aim and 16 / 16
// when it has none) and the column it samples.
const stopOf = (type) => ({ sample: 6, left: STOP.offset, right: STOP.offset, ...(type.stop ?? {}) });
const sample = (playerX, type) => (playerX + stopOf(type).sample) & 0xfc;

function call(memory, address, { a = 0, x = 0, y = 0 } = {}) {
  const cpu = new Nmos6502(memory);
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  Object.assign(cpu, { pc: address, a, x, y });
  let window = 0;
  for (let steps = 0; steps < 2_000_000 && cpu.pc !== stop; steps += 1) {
    if (cpu.pc >= WINDOW && cpu.pc < WINDOW_END) window += 1;
    cpu.step();
  }
  assert.equal(cpu.pc, stop, `$${address.toString(16)} did not return`);
  return { a: cpu.a, cycles: cpu.cycles, window };
}

// A one-sector level whose WaveDef `index` is a four-member Interceptor wave
// (the claim replaces record, look, count and path); the waves before it sit
// at row 32 and are never armed (the cursor is put on `index`).
function level(id, index) {
  const payload = JSON.parse(fs.readFileSync(path.join(root, "assets/levels/campaign-02.json"), "utf8")).payload;
  const waves = [];
  for (let i = 0; i < index; i += 1) waves.push({ row: 32, archetype: "wingman", count: 1, spacing: 24, entry: 124 });
  waves.push({ row: 64, archetype: "interceptor", count: 4, spacing: 24, entry: 124, appearance: "hunter",
    path: "swoop-return", mirror: true });
  return {
    level: id, hull: { length: 1, turrets: 3 }, payload,
    sectors: [{ kind: "space", subtype: "swarm", rows: 512, lights: 3, archetypes: ["wingman", "interceptor"], waves }],
  };
}

// The fighter phase with L2 valid, the level's run read and armed (or not),
// INSTALL asked as the loader asks it, the Director opened on the sector and
// the cursor put on the Bracket's bound wave.
function machine({ id = 6, run = true, armed = true, difficulty = 1, image = runImage(id), playerX = 118 } = {}) {
  const index = bindingOf(id).index;
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(id, index), { hullAsset: defaultHullAsset(), file: "region-bracket.json" }).pages;
  memory.set(pages.core, LEVEL_CORE_ADDRESS);
  memory.set(pages.payload, LEVEL_PAYLOAD_ADDRESS);
  memory.set(pages.geometry, LEVEL_GEOMETRY_ADDRESS);
  memory[LEVEL_ID] = id;
  for (let row = 0; row < 27; row += 1) {
    const address = 0x8140 + row * 40;
    memory[L("PLAYFIELD_ROW_LO") + row] = address & 0xff;
    memory[L("PLAYFIELD_ROW_HI") + row] = address >> 8;
  }
  memory[L("player_x")] = playerX;
  memory[L("player_y")] = 200;
  if (run) {
    memory.set(image, WINDOW);
    if (armed) memory[ARM] = ARMED_BYTE;
  }
  const installed = call(memory, L("region_run_call"), { x: FN_INSTALL });
  call(memory, L("director_init"));
  memory[WAVE_CURSOR] = index;
  call(memory, L("_director_c_try_event"));
  return { memory, installed };
}

// One frame; `deny` spends the frame's token before the Lights tick.
function frame(memory, { deny = false } = {}) {
  memory[L("frame_counter")] = (memory[L("frame_counter")] + 1) & 0xff;
  if (deny) {
    memory[L("_light_token_frame")] = memory[L("frame_counter")];
    memory[L("_light_token")] = 0;
  }
  return call(memory, L("light_update"));
}
const slot = (memory, name, index = 0) => memory[L(name) + index];
const live = (memory) => [0, 1, 2, 3].filter((index) => memory[L("light_state") + index] !== 0);
const pool = (memory) => LIGHT_POOL.map((address) => memory[address]);
// The telegraph's cell (both glyphs, the armed rows) of the slot's pair: its
// tip state - 0 plain, 1 armed, 2 the pulse frame, 3 the hit frame.
const tipState = (memory, index, armed) => {
  const k = (memory[L("_light_code") + index] & 7) >> 1;
  const at = PAIR0 + 16 * k + armed.fromRow;
  const bytes = [...memory.subarray(at, at + armed.rows), ...memory.subarray(at + 8, at + 8 + armed.rows)];
  const same = (cell) => Array.isArray(cell) && bytes.every((byte, i) => byte === cell[i]);
  if (same(armed.base)) return 0;
  if (same(armed.pulse)) return 2;
  if (same(armed.hit)) return 3;
  assert.deepEqual(bytes, armed.armed, "the telegraph is one of the type's cells");
  return 1;
};

// Fly the claimed wave to its end; per member, one entry per tick from its
// admission: column, row, phase, liveness, telegraph, shot.
function flyWave(memory, type, denyAt = () => false, move = null) {
  const members = [];
  const bySlot = new Map();
  let maxLive = 0;
  for (let n = 0; n < 900 && memory[L("_light_wave_lock")] !== 0; n += 1) {
    // VS65-224: a moving player (the column the tick reads this frame).
    if (move !== null) memory[L("player_x")] = move(n);
    const before = pool(memory);
    const was = live(memory);
    const denied = denyAt(n);
    frame(memory, { deny: denied });
    maxLive = Math.max(maxLive, live(memory).length);
    const fired = pool(memory).filter((value, i) => before[i] === 0 && value !== 0).map((value) => value >> 3);
    for (let s = 0; s < 4; s += 1) {
      const state = memory[L("light_state") + s];
      if (!was.includes(s) && state !== 0 && memory[L("_light_archetype") + s] === 0) {
        const member = { slot: s, start: n, hp: memory[L("_light_hp") + s], score: memory[L("region_light_score") + s],
          frames: [], denied: [] };
        members.push(member);
        bySlot.set(s, member);
      }
      const member = bySlot.get(s);
      if (member === undefined || (!was.includes(s) && member.start !== n)) continue;
      member.denied.push(denied);
      member.frames.push({ x: memory[L("light_x") + s], y: memory[L("light_y") + s], state: state === 0 ? 0 : 1,
        phase: memory[L("_light_burst_left") + s],
        tip: state === 0 ? member.frames.at(-1)?.tip ?? 0 : tipState(memory, s, type.armed),
        fire: fired.length === 0 ? 0 : fired[0], shots: fired.length });
      if (state === 0) bySlot.delete(s);
    }
  }
  assert.equal(memory[L("_light_wave_lock")], 0, "the wave finished");
  return { members, maxLive };
}

// The look's 2-bit pixels (. 0, W 1, S 2, R 3 as the level compiler packs them).
const pixels = (look) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((row) => [look[row], look[8 + row]]
  .flatMap((byte) => [6, 4, 2, 0].map((shift) => (byte >> shift) & 3)));
const phaseOf = (type) => Object.fromEntries(Object.entries(type.phaseIndex).map(([name, index]) => [name, index + 1]));
const kitOf = (summary) => ({
  types: summary.types.map((type) => ({ ...type, scoreBcd: Number.parseInt(String(type.score), 16) })),
  phases: summary.phases, bindings: summary.bindings, diffArgs: summary.diffArgs,
});

test("the Bracket's runs: L6 after the Scuttle, L8 alone; bindings resolved on the compiled levels; only its runs compile the stop", () => {
  for (const id of BRACKET_LEVELS) {
    const expected = BOUND[id];
    const image = runImage(id);
    const run = runOf(id);
    const type = typeOf(id);
    assert.deepEqual([...image.subarray(0, 4)], [0x52, 0x47, 3, id], `format 3, level ${id}`);
    assert.equal(image[5], expected.types.length, `level ${id}: ${expected.types.length} look(s)`);
    assert.deepEqual(run.content.types.map((t) => t.name), expected.types);
    assert.equal(type.lookKey, expected.key, `level ${id}: the look key`);
    const at = LOOKS - WINDOW + 16 * (type.lookKey & 0x0f);
    assert.deepEqual([...image.subarray(at, at + 16)], type.look, `level ${id}: the run's look table holds the type's look`);
    const bound = bindingOf(id);
    assert.deepEqual([bound.level, bound.sector, bound.wave, bound.index], expected.at);
    assert.deepEqual([bound.replaces.archetype, bound.replaces.path], expected.replaces);
    assert.ok(bound.replaces.count >= type.count, `level ${id}: enough members`);
    // The lanes are the columns the members start from, left one left of the
    // right one (VS65-224: L8 starts them a cell group in, 64 / 184).
    assert.deepEqual(bound.lanes, expected.lanes);
    assert.ok(run.payloadBytes <= WINDOW_PAYLOAD, `level ${id}: ${run.payloadBytes} B in the window`);
    assert.ok(type.longestLifeFrames < type.spacing, "spacing outlasts a life: one live at a time");
    assert.deepEqual([type.score, type.count], [20, 2]);
    assert.deepEqual(type.armed.base, type.look);
    // The friend/foe rule: never COLPF1 (S); on a white-highlight level no W.
    const white = type.highlightAsHostile;
    for (const t of run.content.types) {
      for (const frame of ["base", "armed", "pulse", "hit"]) {
        const lit = pixels(t.armed[frame]);
        assert.ok(!lit.includes(2), `level ${id} ${t.name} ${frame}: no allied-steel pixel`);
        if (t.highlightAsHostile) assert.ok(!lit.includes(1), `level ${id} ${t.name} ${frame}: no highlight pixel`);
      }
    }
    assert.equal(pixels(type.armed.armed).includes(1), !white, `level ${id}: the lamps in the highlight unless white`);
    // The verb: a stop phase in this run, never the player's column beside it.
    assert.equal(run.content.kit.verbs.stop, true, `level ${id}: KIT_HAS_STOP`);
    assert.equal(run.content.kit.verbs.player, false, `level ${id}: not the player's column`);
    assert.ok(run.content.phases.some((phase) => phase.stop), `level ${id}: stop phases`);
  }
  // Every other run compiles KIT_HAS_STOP 0 (the Bracket's code is absent).
  for (const run of manifest.regionRuns.runs.filter((r) => r.content && !BRACKET_LEVELS.includes(r.level))) {
    assert.ok(!run.content.phases.some((phase) => phase.stop), `level ${run.level}: no stop phase`);
    assert.equal(run.content.kit.verbs.stop, false, `level ${run.level}: KIT_HAS_STOP 0`);
  }
});

test("the look: a clamp open at the top, closing on the warning - a change of silhouette, told from every same-level Light", () => {
  const type = typeOf(6);
  const lit = (bytes) => pixels(bytes).map(Boolean);
  const rest = lit(type.look);
  const cells = Object.fromEntries(["armed", "pulse", "hit"].map((frame) => [frame, lit(type.armed[frame])]));
  const diff = (a, b) => a.filter((pixel, i) => pixel !== b[i]).length;
  const row = (cell, r) => cell.slice(r * 8, r * 8 + 8);
  // At rest: two jaws flared at the top (row 1 lit at both edges) with the
  // notch open between them down to the bridge (columns 3-4 dark, rows 1-4),
  // closed below (row 5 bridges them), the bottom row dark.
  assert.ok(row(rest, 1)[0] && row(rest, 1)[7], "the flared jaw tips");
  for (const r of [1, 2, 3, 4]) assert.ok(!row(rest, r)[3] && !row(rest, r)[4], `row ${r}: the open notch`);
  assert.ok(row(rest, 5).slice(1, 7).every(Boolean), "the bridge");
  assert.ok(row(rest, 7).every((pixel) => !pixel), "no muzzle at rest");
  // Armed: the jaws clamp in (three-wide jaws, only the notch left) and the
  // muzzle drops below the bridge (row 7, columns 3-4) - the shot's column.
  for (const r of [2, 3, 4]) assert.ok(row(cells.armed, r).filter(Boolean).length >= 6, `armed row ${r}: the jaws closed`);
  assert.ok(row(cells.armed, 7)[3] && row(cells.armed, 7)[4], "the muzzle");
  for (const frame of ["armed", "pulse", "hit"]) {
    assert.ok(diff(cells[frame], rest) >= 8, `${frame}: ${diff(cells[frame], rest)} pixels from the rest silhouette`);
  }
  assert.ok(diff(cells.pulse, cells.armed) >= 4, "the pulse frame moves");
  assert.ok(diff(cells.hit, cells.armed) >= 8, "the hit frame cracks the jaws");
  // Told from every other Light of its levels by silhouette (friend/foe
  // model: 1 - shared / lit pixels of the two rest looks): at least half.
  const measures = measure(model());
  for (const id of BRACKET_LEVELS) {
    const pairs = measures.find((entry) => entry.level === id).pairs
      .filter((pair) => [pair.a, pair.b].includes("bracket rest") && ![pair.a, pair.b].some((name) => name.endsWith("impact")));
    assert.ok(pairs.length >= 3, `level ${id}: ${pairs.length} pairs`);
    for (const pair of pairs) assert.ok(pair.shape >= 50, `level ${id}: ${pair.a} / ${pair.b} ${pair.shape} %`);
  }
});

test("admission: the bound wave is claimed on arm and the members start at the binding's edges", () => {
  for (const id of BRACKET_LEVELS) {
    const type = typeOf(id);
    const { memory } = machine({ id });
    assert.equal(memory[L("region_hook_count")], 9, `level ${id}: INSTALL patched the P2 bytes only (no shield type)`);
    assert.equal(memory[L("_light_wave_archetype")], 0, "the region record");
    assert.equal(memory[L("_light_wave_look")], type.lookKey);
    assert.equal(memory[L("_light_wave_spacing_frames")], type.spacing);
    assert.equal(memory[L("_light_wave_remaining")], type.count, "two members, not the WaveDef's");
    assert.equal(memory[L("_m3_armed_path")], 0xff, "the path is dropped");
    frame(memory);
    assert.deepEqual(live(memory), [0], "one admitted");
    assert.equal(slot(memory, "_light_archetype"), 0);
    assert.equal(slot(memory, "_light_hp"), type.hp, "the HP on the first tick");
    assert.equal(memory[L("region_light_score")], 0x20, "20 points, BCD");
    assert.equal(slot(memory, "light_x"), bindingOf(id).lanes[0], "the left member from its lane");
    let installedLook = false;
    for (let n = 0; n < 6 && !installedLook; n += 1) {
      frame(memory);
      installedLook = memory[L("_light_appearance_installed")] === type.lookKey;
    }
    assert.ok(installedLook, `level ${id}: the pair installed the region look`);
    assert.deepEqual([...memory.subarray(PAIR0, PAIR0 + 16)], type.look, "from the run's table");
  }
});

// Shots (column, frame) and the warnings that precede them, from a member's log.
function shotsOf(log) {
  return log.map((entry, n) => ({ ...entry, n })).filter((entry) => entry.shots > 0);
}

test("the flight: to P - left / P + right on the top rail, warning, PULSE, across P, warning, PULSE, out; never into P", () => {
  for (const id of BRACKET_LEVELS) {
    const type = typeOf(id);
    const PHASE = phaseOf(type);
    for (const difficulty of [0, 1, 2]) {
      for (const playerX of [90, 118, 150]) {
        const P = sample(playerX, type);
        const label = `L${id} d${difficulty} P${P}`;
        const { memory } = machine({ id, difficulty, playerX });
        const { members, maxLive } = flyWave(memory, type);
        assert.equal(maxLive, 1, `${label}: one Bracket at a time`);
        assert.equal(members.length, 2, `${label}: two members`);
        assert.ok(members[1].start - members[0].start >= type.spacing, `${label}: the spacing`);
        members.forEach((member, side) => {
          const log = member.frames;
          const { left, right } = stopOf(type);
          const first = side === 0 ? P - left : P + right;
          const second = side === 0 ? P + right : P - left;
          assert.equal(log[0].x, bindingOf(id).lanes[side], `${label} side ${side}: from its lane`);
          // The slide: along the rail, a cell a frame, toward the first stop.
          const hold = log.findIndex((entry) => entry.phase === PHASE.warn);
          assert.ok(hold > 0, `${label}: it reaches the first warning`);
          assert.deepEqual([log[hold].x, log[hold].y], [first, RAIL], `${label} side ${side}: braked at the first stop`);
          assert.ok(log.slice(1, hold + 1).every((entry, i) => Math.abs(entry.x - log[i].x) <= 4), `${label}: a cell a frame`);
          assert.ok(log.slice(0, hold + 1).every((entry) => entry.tip === 0), `${label}: no warning on the slide`);
          const shots = shotsOf(log);
          assert.equal(shots.length, 2, `${label} side ${side}: two pulses`);
          assert.deepEqual(shots.map((shot) => shot.fire), [PULSE, PULSE], `${label}: PULSEs`);
          assert.deepEqual(shots.map((shot) => [shot.x, shot.y]), [[first, RAIL], [second, RAIL]],
            `${label} side ${side}: from both stops`);
          assert.ok(shots.every((shot) => shot.x !== P), `${label}: never into the sampled column`);
          assert.equal(shots[0].n - hold, WARN[difficulty] + 1, `${label}: the first PULSE as the warning ends`);
          // The warning blinks the armed cell with the pulse frame (never the
          // rest look) and is steady for its last 8 frames.
          const rearm = log.findIndex((entry) => entry.phase === PHASE.rearm);
          for (const [from, to] of [[hold + 1, shots[0].n], [rearm + 1, shots[1].n]]) {
            const warn = log.slice(from, to);
            assert.equal(warn.length, WARN[difficulty], `${label}: the warning's length`);
            assert.ok(warn.every((entry) => entry.tip === 1 || entry.tip === 2), `${label}: never the rest look`);
            assert.ok(warn.slice(-8).every((entry) => entry.tip === 1), `${label}: steady before the shot`);
            assert.ok(warn.some((entry) => entry.tip === 2), `${label}: it blinks`);
          }
          // The cross: over P at the rail, plain, one cell every fourth frame
          // (VS65-221: the slow cross - 32 HPOS in 32 frames).
          const cross = log.slice(shots[0].n, rearm + 1);
          assert.ok(cross.slice(1).every((entry) => entry.y === RAIL && entry.tip === 0), `${label}: crosses on the rail, plain`);
          assert.ok(cross.every((entry, i) => i < 4 || Math.abs(entry.x - cross[i - 4].x) <= 4), `${label}: a cell every fourth frame`);
          assert.ok(cross.some((entry) => entry.x === P), `${label}: over the sampled column`);
          assert.deepEqual([log[rearm].x, log[rearm].y], [second, RAIL], `${label}: braked at the second stop`);
          // Eight steps, on the cross's frames 1, 5, ..., 29 (`on` 1).
          assert.equal(rearm - shots[0].n, 4 * ((left + right) / 4 - 1) + 1, `${label}: a cell every fourth frame across both stops`);
          // The exit: straight up, retired off the top.
          const after = log.slice(shots[1].n + 1).filter((entry) => entry.state !== 0);
          assert.ok(after.every((entry) => entry.x === second && entry.tip === 0), `${label}: climbs straight out`);
          assert.equal(log.at(-1).state, 0, `${label}: retired`);
          assert.ok(log.length <= type.longestLifeFrames + 1, `${label}: life ${log.length} frames`);
        });
      }
    }
  }
});

test("near a wall the outward stop is skipped with its warning and shot; the inward one fires; every column on the playfield", () => {
  for (const id of BRACKET_LEVELS) {
    const type = typeOf(id);
    const { left, right } = stopOf(type);
    const onField = (x) => x >= X_FIRST && x <= X_LAST;
    let skipped = 0;
    // The player's whole reach (48-200) at both walls: a stop off the
    // playfield (48-200) is skipped; at least the inward one fires.
    for (const playerX of [48, 50, 52, 188, 192, 196, 198, 200]) {
      const P = sample(playerX, type);
      const label = `L${id} P${P}`;
      const { memory } = machine({ id, difficulty: 0, playerX });
      const { members } = flyWave(memory, type);
      assert.equal(members.length, 2);
      for (const [side, member] of members.entries()) {
        const shots = shotsOf(member.frames);
        const stops = side === 0 ? [P - left, P + right] : [P + right, P - left];
        const inward = stops.filter(onField);
        skipped += stops.length - inward.length;
        assert.ok(inward.length >= 1, `${label}: the inward stop is on the playfield`);
        assert.deepEqual(shots.map((shot) => shot.x), inward, `${label} side ${side}: a shot at each stop on the playfield`);
        assert.ok(member.frames.every((entry) => entry.x >= X_FIRST && entry.x <= X_LAST), `${label}: on the playfield`);
        assert.equal(member.frames.at(-1).state, 0, `${label}: retired`);
      }
    }
    assert.ok(skipped > 0, `level ${id}: a wall skips a stop`);
  }
});

test("VS65-224: the approach follows a moving player and brakes beside its gun line; the warning and the cross hold that column (6502 = model)", () => {
  const clamp = (x) => Math.max(X_FIRST, Math.min(X_LAST, x));
  const moves = {
    "runs right": (n) => clamp(60 + 2 * n),
    "runs left": (n) => clamp(190 - 2 * n),
    "weaves": (n) => clamp(124 + (((n >> 4) & 1) === 0 ? 2 * (n & 15) : 32 - 2 * (n & 15)) - 16),
    "swaps 94 / 154 every 72 frames": (n) => (Math.floor(n / 72) % 2 === 0 ? 94 : 154),
  };
  let cases = 0;
  for (const id of BRACKET_LEVELS) {
    const summary = runOf(id).content;
    const kit = kitOf(summary);
    const binding = bindingIndexOf(id);
    const typeIndex = summary.bindings[binding].typeIndex;
    const type = typeOf(id);
    const PHASE = phaseOf(type);
    const { left, right } = stopOf(type);
    for (const difficulty of [0, 2]) {
      for (const [how, move] of Object.entries(moves)) {
        const label = `L${id} d${difficulty} player ${how}`;
        const { memory } = machine({ id, difficulty, playerX: move(0) });
        const { members, maxLive } = flyWave(memory, type, () => false, move);
        assert.equal(maxLive, 1, `${label}: one Bracket at a time`);
        members.forEach((member, side) => {
          const want = simulateKitFlight(kit, { type: typeIndex, binding, side, difficulty,
            player: (k) => move(member.start + k) });
          const pick = (entry) => `x${entry.x} y${entry.y} live${entry.state} tip${entry.tip} fire${entry.fire}`;
          const got = member.frames.map(pick);
          const at = got.findIndex((entry, i) => entry !== pick(want[i] ?? {}));
          assert.ok(at < 0 && got.length === want.length, `${label} side ${side}: frame ${at} is ${got[at]}, the model ${pick(want[at] ?? {})}`);
          // Braked: the stop is beside the gun line of the column the player
          // held on the brake frame, and holds through the warning.
          const log = member.frames;
          const hold = log.findIndex((entry) => entry.phase === PHASE.warn);
          if (hold > 0) {
            const G = sample(move(member.start + hold), type);
            assert.equal(log[hold].x, side === 0 ? G - left : G + right, `${label} side ${side}: braked beside the gun line`);
            const shot = log.findIndex((entry) => entry.shots > 0);
            assert.ok(log.slice(hold, shot + 1).every((entry) => entry.x === log[hold].x), `${label}: the warning holds the column`);
          }
          cases += 1;
        });
      }
    }
  }
  assert.equal(cases, BRACKET_LEVELS.length * 2 * 4 * 2);
});

test("the 6502 flight is the reference model's, frame for frame, for every sampled column, side, difficulty and token pattern", () => {
  let cases = 0;
  for (const id of BRACKET_LEVELS) {
    const summary = runOf(id).content;
    const kit = kitOf(summary);
    const binding = bindingIndexOf(id);
    const typeIndex = summary.bindings[binding].typeIndex;
    const type = kit.types[typeIndex];
    for (const difficulty of [0, 1, 2]) {
      for (const playerX of [36, 44, 60, 100, 118, 124, 160, 196, 204, 212]) {
        for (const seed of [0, 1, 2]) {
          let state = seed * 7919 + playerX;
          const random = () => ((state = (state * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
          const denials = Array.from({ length: 900 }, () => seed !== 0 && random() < 0.6);
          const label = `L${id} d${difficulty} x${playerX} seed ${seed}`;
          const { memory } = machine({ id, difficulty, playerX });
          const { members } = flyWave(memory, type, (n) => denials[n]);
          assert.equal(members.length, type.count, `${label}: every member flew`);
          members.forEach((member, side) => {
            assert.equal(member.hp, type.hp, `${label}: HP`);
            const want = simulateKitFlight(kit, { type: typeIndex, binding, side, difficulty,
              token: (n) => !member.denied[n], player: () => playerX });
            const pick = (entry) => `x${entry.x} y${entry.y} live${entry.state} tip${entry.tip} fire${entry.fire}`;
            const got = member.frames.map(pick);
            const model = want.map(pick);
            const at = got.findIndex((entry, i) => entry !== model[i]);
            assert.ok(at < 0 && got.length === model.length,
              `${label} side ${side}: frame ${at} (of ${got.length} / ${model.length}) is ${got[at]}, the model ${model[at]}`);
            cases += 1;
          });
        }
      }
    }
  }
  assert.equal(cases, BRACKET_LEVELS.length * 3 * 10 * 3 * 2);
});

test("kill: the basic gun's hits, the last lethal; 20 points", () => {
  for (const id of BRACKET_LEVELS) {
    const type = typeOf(id);
    const { memory } = machine({ id });
    for (let n = 0; n < 30; n += 1) frame(memory);
    memory[L("light_slot")] = 0;
    for (let hit = 1; hit < type.hp; hit += 1) assert.equal(call(memory, L("_enemy_c_light_hit")).a, 0, `hit ${hit} survived`);
    assert.notEqual(call(memory, L("_enemy_c_light_hit")).a, 0, `hit ${type.hp} lethal`);
    memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
    memory[L("score_bcd_lo")] = 0;
    memory[L("score_bcd_hi")] = 0;
    call(memory, L("light_destroyed_score"));
    assert.equal(memory[L("score_bcd_lo")], 0x20, `level ${id}: the slot's 20 BCD`);
  }
});

test("a survived hit while armed shows the hit frame for one frame, never the streak; three streak frames on the rail", () => {
  const id = 6;
  const type = typeOf(id);
  const PHASE = phaseOf(type);
  for (const phase of [PHASE.warn, PHASE.rearm]) {
    for (const want of [1, 2]) {
      const { memory } = machine({ id, difficulty: 0 });
      let guard = 0;
      while (!(slot(memory, "_light_burst_left") === phase && tipState(memory, 0, type.armed) === want)) {
        frame(memory);
        assert.ok((guard += 1) < 300, "reached the warning");
      }
      memory[L("light_flash")] = 0x70;
      const states = [];
      let streak = 0;
      for (let n = 0; n < 5; n += 1) {
        frame(memory);
        if ((memory[L("light_flash")] & 0x80) !== 0) streak += 1;
        states.push(tipState(memory, 0, type.armed));
      }
      assert.equal(streak, 0, `phase ${phase} from ${want}: no streak frame while the warning shows`);
      assert.equal(states[0], 3, `phase ${phase} from ${want}: the hit frame on the streak's frame`);
      assert.ok(states.slice(1).every((state) => state === 1 || state === 2), `phase ${phase} from ${want}: then the warning`);
    }
  }
  const { memory } = machine({ id, difficulty: 0 });
  for (let n = 0; n < 4; n += 1) frame(memory);
  assert.equal(slot(memory, "_light_burst_left"), PHASE.enter);
  memory[L("light_flash")] = 0x70;
  let streak = 0;
  for (let n = 0; n < 5; n += 1) {
    frame(memory);
    if ((memory[L("light_flash")] & 0x80) !== 0) streak += 1;
  }
  assert.equal(streak, 3, "the common three-frame streak on the slide");
});

test("the generator: the other side is the cadence match bit, a stop ends by hold and skips three phases to one that does not blink; never beside the player's column", () => {
  const compile = (mutate, extra = []) => {
    const source = { level: 1, types: [structuredClone(asset), ...extra], bindings: [] };
    mutate(source.types[0]);
    return () => compileRegionContent({ file: "level-1", source }, 1, new Map());
  };
  const at = (type, name) => type.phases.find((phase) => phase.name === name);
  assert.doesNotThrow(compile(() => {}));
  // VS65-221: at a 2- or 4-frame cadence the other side is `on`'s low bit.
  assert.throws(compile((type) => { at(type, "enter").lateral = { every: 2, on: 1, to: "stop" }; }), /must be even/);
  assert.throws(compile((type) => { at(type, "cross").lateral = { every: 4, on: 2, to: "stop", opposite: true }; }), /must be odd/);
  assert.doesNotThrow(compile((type) => { at(type, "cross").lateral = { every: 4, on: 3, to: "stop", opposite: true }; }));
  assert.throws(compile((type) => { at(type, "enter").end = "frames"; at(type, "enter").arg = 9; }), /a stop ends by hold/);
  assert.throws(compile((type) => { at(type, "cross").telegraph = "blink"; at(type, "cross").end = "frames"; at(type, "cross").arg = 9; }),
    /a stop ends by hold|must not blink/);
  assert.throws(compile((type) => { at(type, "warn").next = "exit"; }), /three after it/);
  assert.throws(compile((type) => { at(type, "enter").lateral.opposite = 1; }), /must be true or false/);
  assert.throws(compile((type) => { at(type, "warn").lateral = { every: 1, to: "lane", opposite: true }; }), /belongs to a stop/);
  // VS65-224: the stop data - whole cells beside the column, one pair a run,
  // only on a type with a stop phase.
  assert.throws(compile((type) => { type.stop.left = 0; }), /stop\.left/);
  assert.throws(compile((type) => { type.stop.right = 6; }), /whole 4-HPOS cells/);
  const twin = { ...structuredClone(asset), name: "twin" };
  twin.stop.right = 8;
  assert.throws(compile(() => {}, [twin]), /share their stop offsets/);
  const tracker = { ...structuredClone(asset), name: "tracker" };
  at(tracker, "enter").lateral = { every: 1, to: "player" };
  at(tracker, "cross").lateral = { every: 1, to: "player" };
  assert.throws(compile(() => {}, [tracker]), /stop needs a stop phase/);
  delete tracker.stop;
  assert.throws(compile(() => {}, [tracker]), /the player's column or the stop, not both/);
});

test("run absent or disarmed: the wave is the level's own (stock record, path, count)", () => {
  for (const options of [{ run: false }, { armed: false }]) {
    const { memory, installed } = machine(options);
    assert.equal(installed.window, 0, "INSTALL never entered the window");
    assert.equal(memory[L("region_hook_count")], 0);
    assert.equal(memory[L("_light_wave_archetype")], INTERCEPTOR_RECORD, "the Interceptor record");
    assert.notEqual(memory[L("_m3_armed_path")], 0xff, "its path");
    assert.equal(memory[L("_light_wave_remaining")], 4, "its four members");
    frame(memory);
    assert.equal(slot(memory, "_light_archetype"), INTERCEPTOR_RECORD, "a stock Interceptor");
  }
});

test("the Bracket tick's measured cost on the harness", () => {
  const costs = {};
  for (const id of BRACKET_LEVELS) {
    const type = typeOf(id);
    const name = Object.fromEntries(Object.entries(type.phaseIndex).map(([phase, index]) => [index + 1, phase]));
    for (const difficulty of [0, 2]) {
      for (const playerX of [44, 118, 204]) {
        const { memory } = machine({ id, difficulty, playerX });
        for (let n = 0; n < 160; n += 1) {
          frame(memory);
          if (slot(memory, "light_state") === 0 || slot(memory, "_light_archetype") !== 0) continue;
          const phase = name[slot(memory, "_light_burst_left")] ?? "admission";
          const copy = memory.slice();
          copy[L("light_slot")] = 0;
          const cycles = call(copy, L("_asm_m3_tick")).cycles;
          costs[phase] = Math.max(costs[phase] ?? 0, cycles);
        }
      }
    }
  }
  if (process.env.VS65_BRACKET_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_BRACKET_COST_REPORT, `${JSON.stringify({
      method: "MEASURED _asm_m3_tick entry-through-RTS for a Bracket slot, worst per phase over its levels, ROOKIE and ACE, P 48 / 124 / 208, no DMA",
      cycles: costs,
    }, null, 2)}\n`);
  }
  // The kit bound of the other types (tests/region-lockbolt.test.mjs): 860.
  for (const phase of ["enter", "warn", "fire", "cross", "rearm", "fire2", "exit"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
  }
});
