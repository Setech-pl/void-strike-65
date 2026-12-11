// VS65-229 (campaign enemies v2 T9, docs/plans/region-enemies-v1.md "Barb
// Mine"): the sixth region enemy, pure phase-kit data
// (assets/regions/types/barb-mine.json, no kit verb). VS65-230 (owner decision
// 2026-12-09 ~07:50, option A of VS65-229): bound on L7 s5 w2 and L10 s5 w2;
// L8's run stays empty (reserved for the Sever) and no candidate is left
// (assets/regions/candidates.json). This file flies the shipped runs on the
// 6502 harness through the real Light kernel and Director
// (docs/diagnostics/vs65-229-barb-mine-bytes.md).
//
//   * bound: the shipped L7 run is the Spire's, the Lockbolt's and the Barb
//     Mine's, L10's the Barb Mine's alone, L8's empty;
//   * the runs: L7 after the Spire and the Lockbolt (look $C2; their data as
//     VS65-227 shipped it), L10 alone ($C0); the same kit code as VS65-227's
//     L7 run (no verb) - the increment is the type's data;
//   * the look: a spiked ring, hostile hue plus the core; never the allied
//     steel, never the highlight on a white-highlight level; the warning is a
//     change of silhouette (a closed disc with a needle); told from every L7,
//     and L10 Light by its shape;
//   * admission: the bound wave claimed on arm, HP 2 and 20 points, the
//     members ten cells outside their lanes;
//   * the flight: a slow diagonal drift onto its lane, anchored at row 88, the
//     difficulty's warning, exactly one PULSE down the lane, 24 spent frames
//     at the anchor, then it expires where it is (no climb); one at a time;
//   * the 6502 flight equals the reference model (simulateKitFlight) frame for
//     frame for every bound level, side, difficulty and token pattern;
//   * kill: two basic hits, 20 points; a survived hit while armed shows the
//     hit frame;
//   * the generator: a lane the drift cannot reach on the playfield is
//     refused;
//   * run absent: the wave flies as the level authors it;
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
import { model } from "../scripts/friend-foe-colours.mjs";
import { compileRegionContent, simulateKitFlight } from "../scripts/region-content.mjs";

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
const NAME = "barb-mine";
const manifest = JSON.parse(fs.readFileSync(build("manifest.json"), "utf8"));
const asset = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/barb-mine.json"), "utf8"));
const candidates = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/candidates.json"), "utf8")).candidates;
const shippedBindings = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/bindings.json"), "utf8")).bindings;
const shippedRunOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
const runOf = shippedRunOf;
const runImage = (level) => fs.readFileSync(build(`region-run-l${level}.bin`));
// [level, sector, wave, level-wide WaveDef index], what it replaces, its look
// key and the run's types, as the build compiles each level.
const BOUND = {
  7: { at: [7, 5, 2, 12], replaces: ["interceptor", "talon"], key: 0xc2, types: ["spire", "lockbolt", NAME] },
  // VS65-250 (owner decision 2026-12-10 #2): the Rail Jack follows it on L10 ($C1).
  10: { at: [10, 5, 2, 15], replaces: ["interceptor", "recall"], key: 0xc0, types: [NAME, "rail-jack"] },
};
const LEVELS = Object.keys(BOUND).map(Number);
// VS65-227's shipped L7 run (the Spire and the Lockbolt; VS65-229 measured the
// Barb Mine against it): payload, ASM and C halves, kit data, phase count.
const L7_BEFORE = { payloadBytes: 1269, asmBytes: 196, cBytes: 780, dataBytes: 190, phases: 13 };
const typeOf = (level, name = NAME) => runOf(level).content.types.find((type) => type.name === name);
const bindingIndexOf = (level) => runOf(level).content.bindings.findIndex((binding) => binding.type === NAME);
const bindingOf = (level) => runOf(level).content.bindings[bindingIndexOf(level)];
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
const ANCHOR = phaseArg("enter");
const SPENT = phaseArg("spent");
const WARN = [asset.args.warn.easy, asset.args.warn.medium, asset.args.warn.hard];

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
// the cursor put on the Barb Mine's wave.
function machine({ id = 7, run = true, armed = true, difficulty = 1, image = runImage(id), playerX = 118 } = {}) {
  const index = bindingOf(id).index;
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(id, index), { hullAsset: defaultHullAsset(), file: "region-barb-mine.json" }).pages;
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
// The telegraph's cell of the slot's pair: its tip state - 0 plain, 1 armed,
// 2 the pulse frame, 3 the hit frame.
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
function flyWave(memory, type, denyAt = () => false) {
  const members = [];
  const bySlot = new Map();
  let maxLive = 0;
  for (let n = 0; n < 900 && memory[L("_light_wave_lock")] !== 0; n += 1) {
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

test("bound (VS65-230, option A): the Barb Mine ships on L7 and L10 only; L8's run is the Sever's; no Barb Mine candidate is left", () => {
  assert.deepEqual(shippedBindings.filter((binding) => binding.type === NAME).map((binding) => binding.level), LEVELS);
  for (const run of manifest.regionRuns.runs) {
    const ships = (run.content?.types ?? []).some((type) => type.name === NAME);
    assert.equal(ships, LEVELS.includes(run.level), `level ${run.level}: the Barb Mine ${ships ? "shipped" : "absent"}`);
  }
  assert.deepEqual(shippedRunOf(7).content.types.map((type) => type.name), ["spire", "lockbolt", NAME]);
  // VS65-236 (owner decision 2026-12-09 ~18:20): L8's run is the Sever's.
  assert.deepEqual(shippedRunOf(8).content.types.map((type) => type.name), ["sever"], "L8: the Sever alone");
  // VS65-235: candidates.json holds the Sever's undecided bindings now; the
  // Barb Mine's are decided.
  assert.deepEqual(candidates.filter((candidate) => candidate.type === NAME), [], "the Barb Mine's candidates are decided");
});

test("the runs: L7 after the Spire and the Lockbolt, L10 before the Rail Jack; pure data - VS65-227's kit code, the type's bytes", () => {
  for (const id of LEVELS) {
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
    assert.deepEqual(bound.lanes, [96, 156]);
    assert.ok(run.payloadBytes <= WINDOW_PAYLOAD, `level ${id}: ${run.payloadBytes} B in the window`);
    assert.equal(run.freeBytes, WINDOW_PAYLOAD - run.payloadBytes);
    assert.ok(type.longestLifeFrames < type.spacing, "spacing outlasts a life: one live at a time");
    assert.deepEqual([type.hp, type.score, type.count, type.spacing], [2, 20, 2, 144]);
    // No verb: every type has its pulse and hit frames (the constant tip
    // states), nothing else.
    assert.deepEqual(run.content.kit.verbs, { player: false, stop: false, bottom: false, frames: true, hit: false,
      shield: false, cap: false, block: false }, `level ${id}: no optional verb`);
    assert.equal(run.content.kit.constantFrames, true);
  }
  // L7: the Spire and the Lockbolt keep looks $C0 / $C1 and their phases come
  // first; the run grows over VS65-227's by the Barb Mine's data only (look
  // and three telegraph cells 64, type 6, binding 6, five phases 25, its
  // telegraph group 1) - the kit's code is VS65-227's.
  const content = runOf(7).content;
  assert.deepEqual(content.types.slice(0, 2).map((t) => [t.name, t.lookKey]), [["spire", 0xc0], ["lockbolt", 0xc1]]);
  assert.equal(content.phases.length - L7_BEFORE.phases, 5, "the Barb Mine's five phases follow theirs");
  assert.deepEqual(content.diffArgs, [48, 40, 32], "the warning triple is shared: no new byte");
  const grow = 64 + 6 + 6 + 5 * 5 + 1;
  assert.equal(runOf(7).payloadBytes - L7_BEFORE.payloadBytes, grow, `L7 +${grow} B`);
  assert.equal(content.kit.dataBytes - L7_BEFORE.dataBytes, grow - 16, "data (the look table holds the other 16)");
  assert.equal(content.asmBytes - L7_BEFORE.asmBytes, 1, "the ASM half: one telegraph group byte");
  assert.equal(content.cBytes - L7_BEFORE.cBytes, 6 + 6 + 5 * 5, "the C half: its type, binding and phase tables, no code");
});

test("the look: a spiked ring around the core, closing into a disc with a needle on the warning; hostile; told from every L7 and L10 Light", () => {
  // Hostile hue and the level's highlight only: never the allied steel (S).
  const allRows = [asset.look.rows, asset.look.armed.rows, asset.look.armed.pulse.rows, asset.look.armed.hit.rows].flat();
  assert.ok(allRows.every((row) => /^[.WR]{8}$/.test(row)), "no S pixel");
  assert.equal(asset.look.onWhiteHighlight, "R");
  for (const id of LEVELS) {
    const type = typeOf(id);
    assert.equal(type.highlightAsHostile, true, `level ${id}: white highlight`);
    for (const frame of ["base", "armed", "pulse", "hit"]) {
      const lit = pixels(type.armed[frame]);
      assert.ok(!lit.includes(2), `level ${id} ${frame}: no allied-steel pixel`);
      assert.ok(!lit.includes(1), `level ${id} ${frame}: no highlight pixel`);
    }
  }
  // Off a white level the core and the needle would be the highlight (W).
  assert.ok(asset.look.rows.some((row) => row.includes("W")) && asset.look.armed.rows.some((row) => row.includes("W")));
  // The silhouette (lit pixels) is the same on every level.
  const type = typeOf(7);
  const lit = (bytes) => pixels(bytes).map(Boolean);
  const rest = lit(type.look);
  const cells = Object.fromEntries(["armed", "pulse", "hit"].map((frame) => [frame, lit(type.armed[frame])]));
  const diff = (a, b) => a.filter((pixel, i) => pixel !== b[i]).length;
  const row = (cell, r) => cell.slice(r * 8, r * 8 + 8);
  // At rest: the four barbs at the corners of the ring (rows 0 and 6), the
  // ring's widest row through the core (row 3), the hollow beside the core,
  // no needle (row 7 dark).
  for (const r of [0, 6]) assert.deepEqual(row(rest, r).map(Number), [0, 1, 0, 0, 0, 0, 1, 0], `row ${r}: the barbs`);
  assert.ok(row(rest, 3)[0] && row(rest, 3)[7], "the ring at its widest");
  assert.ok(!row(rest, 3)[2] && !row(rest, 3)[5], "the hollow around the core");
  assert.ok(row(rest, 7).every((pixel) => !pixel), "no needle at rest");
  // Armed: the barbs folded in (row 0 dark), the ring closed into a disc
  // (rows 2-4 solid in the centre) and the needle below it (rows 6-7,
  // columns 3-4) - the lane of the shot.
  assert.ok(row(cells.armed, 0).every((pixel) => !pixel), "armed: the barbs folded in");
  for (const r of [2, 3, 4]) assert.ok(row(cells.armed, r).slice(2, 6).every(Boolean), `armed row ${r}: the closed disc`);
  for (const r of [6, 7]) assert.deepEqual(row(cells.armed, r).map(Number), [0, 0, 0, 1, 1, 0, 0, 0], `armed row ${r}: the needle`);
  for (const frame of ["armed", "pulse", "hit"]) {
    assert.ok(diff(cells[frame], rest) >= 8, `${frame}: ${diff(cells[frame], rest)} pixels from the rest silhouette`);
    assert.ok(row(cells[frame], 7)[3] && row(cells[frame], 7)[4], `${frame}: the needle stays`);
  }
  assert.ok(diff(cells.pulse, cells.armed) >= 8, "the pulse frame flares the barbs");
  assert.ok(diff(cells.hit, cells.armed) >= 8, "the hit frame cracks the disc");
  // Told from every Light of its levels by silhouette (the friend/foe model's
  // measure: 1 - shared / lit pixels of the two rest looks): at least half.
  const shape = (a, b) => {
    const union = a.filter((v, k) => v || b[k]).length;
    const inter = a.filter((v, k) => v && b[k]).length;
    return Math.round(100 * (1 - inter / union));
  };
  const state = model();
  for (const id of LEVELS) {
    const others = state.levels.find((entry) => entry.id === id).enemies
      .filter((e) => (e.kind === "light" || e.kind === "region") && !e.name.includes("armed") && !e.name.endsWith("impact")
        && !e.name.startsWith(NAME));
    assert.ok(others.length >= 5, `level ${id}: ${others.length} Lights`);
    for (const other of others) {
      const value = shape(rest, other.pixels.flat().map(Boolean));
      assert.ok(value >= 50, `level ${id}: ${other.name} ${value} %`);
    }
  }
});

test("admission: the bound wave is claimed on arm; HP 2, 20 points; the members start ten cells outside their lanes", () => {
  for (const id of LEVELS) {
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
    assert.equal(slot(memory, "_light_hp"), type.hp, "the HP on the first tick");
    assert.equal(memory[L("region_light_score")], 0x20, "20 points, BCD");
    assert.equal(slot(memory, "light_x"), bindingOf(id).lanes[0] - type.entryOffset, "the left member left of its lane");
    let installedLook = false;
    for (let n = 0; n < 6 && !installedLook; n += 1) {
      frame(memory);
      installedLook = memory[L("_light_appearance_installed")] === type.lookKey;
    }
    assert.ok(installedLook, `level ${id}: the pair installed the region look`);
    assert.deepEqual([...memory.subarray(PAIR0, PAIR0 + 16)], type.look, "from the run's table");
  }
});

test("the flight: a slow diagonal drift onto the lane, anchored at row 88, the warning, one PULSE down the lane, spent, expires in place", () => {
  for (const id of LEVELS) {
    const type = typeOf(id);
    const PHASE = phaseOf(type);
    const lanes = bindingOf(id).lanes;
    for (const difficulty of [0, 1, 2]) {
      for (const playerX of [60, 124, 190]) {
        const label = `L${id} d${difficulty} x${playerX}`;
        const { memory } = machine({ id, difficulty, playerX });
        const { members, maxLive } = flyWave(memory, type);
        assert.equal(maxLive, 1, `${label}: one mine at a time`);
        assert.equal(members.length, 2, `${label}: two members`);
        assert.ok(members[1].start - members[0].start >= type.spacing, `${label}: the spacing`);
        members.forEach((member, side) => {
          const log = member.frames;
          const lane = lanes[side];
          assert.equal(log[0].x, side === 0 ? lane - type.entryOffset : lane + type.entryOffset, `${label} side ${side}: outside its lane`);
          // The drift: 2 lines a frame, a cell toward the lane every fourth frame.
          const hold = log.findIndex((entry) => entry.phase === PHASE.warn);
          assert.ok(hold > 0, `${label}: it anchors`);
          assert.deepEqual([log[hold].x, log[hold].y], [lane, ANCHOR], `${label} side ${side}: anchored over its lane`);
          const drift = log.slice(0, hold + 1);
          assert.ok(drift.slice(1).every((entry, i) => entry.y - drift[i].y <= 2 && Math.abs(entry.x - drift[i].x) <= 4),
            `${label}: 2 lines and at most a cell a frame`);
          assert.ok(drift.every((entry, i) => i < 4 || Math.abs(entry.x - drift[i - 4].x) <= 4), `${label}: a cell every fourth frame`);
          assert.ok(drift.every((entry) => entry.tip === 0), `${label}: no warning on the drift`);
          // One PULSE from the anchor as the warning ends.
          const shots = log.map((entry, n) => ({ ...entry, n })).filter((entry) => entry.shots > 0);
          assert.equal(shots.length, 1, `${label} side ${side}: exactly one shot`);
          assert.equal(shots[0].fire, PULSE, `${label}: a PULSE`);
          assert.deepEqual([shots[0].x, shots[0].y], [lane, ANCHOR], `${label}: down its lane from the anchor`);
          assert.equal(shots[0].n - hold, WARN[difficulty] + 1, `${label}: as the warning ends`);
          // The warning blinks the disc with the flared barbs (never the rest
          // ring) and is steady for its last 8 frames.
          const warn = log.slice(hold + 1, shots[0].n);
          assert.equal(warn.length, WARN[difficulty], `${label}: the warning's length`);
          assert.ok(warn.every((entry) => entry.tip === 1 || entry.tip === 2), `${label}: never the rest look`);
          assert.ok(warn.slice(-8).every((entry) => entry.tip === 1), `${label}: steady before the shot`);
          assert.ok(warn.some((entry) => entry.tip === 2), `${label}: it blinks`);
          // Spent: the rest ring at the anchor for 24 frames, then it expires
          // where it is - no climb, no drift.
          const after = log.slice(shots[0].n + 1);
          assert.ok(after.every((entry) => entry.x === lane && entry.y === ANCHOR && entry.tip === 0),
            `${label}: anchored and plain until it expires`);
          // (the 24th spent frame enters the exit; the next tick retires it)
          assert.equal(after.filter((entry) => entry.state !== 0).length, SPENT, `${label}: ${SPENT} frames after the shot, then the expiry`);
          assert.equal(after.length, SPENT + 1, `${label}: retired on the next tick`);
          assert.equal(log.at(-1).state, 0, `${label}: retired`);
          assert.ok(log.length <= type.longestLifeFrames + 1, `${label}: life ${log.length} frames`);
          assert.ok(log.every((entry) => entry.x >= X_FIRST && entry.x <= X_LAST), `${label}: on the playfield`);
        });
      }
    }
  }
});

test("the 6502 flight is the reference model's, frame for frame, for every bound level, side, difficulty and token pattern", () => {
  let cases = 0;
  for (const id of LEVELS) {
    const summary = runOf(id).content;
    const kit = kitOf(summary);
    const binding = bindingIndexOf(id);
    const typeIndex = summary.bindings[binding].typeIndex;
    const type = kit.types[typeIndex];
    for (const difficulty of [0, 1, 2]) {
      for (const playerX of [44, 124, 204]) {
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
  assert.equal(cases, LEVELS.length * 3 * 3 * 3 * 2);
});

test("kill: two basic hits, the second lethal; 20 points", () => {
  for (const id of LEVELS) {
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

test("a survived hit while armed shows the hit frame for one frame, never the streak; three streak frames on the drift", () => {
  const id = 10;
  const type = typeOf(id);
  const PHASE = phaseOf(type);
  for (const want of [1, 2]) {
    const { memory } = machine({ id, difficulty: 0 });
    let guard = 0;
    while (!(slot(memory, "_light_burst_left") === PHASE.warn && tipState(memory, 0, type.armed) === want)) {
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
    assert.equal(streak, 0, `from ${want}: no streak frame while the warning shows`);
    assert.equal(states[0], 3, `from ${want}: the hit frame on the streak's frame`);
    assert.ok(states.slice(1).every((state) => state === 1 || state === 2), `from ${want}: then the warning`);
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
  assert.equal(streak, 3, "the common three-frame streak on the drift");
});

test("the generator: the expiry is a still top exit; a lane the drift cannot reach on the playfield is refused", () => {
  const exit = asset.phases.find((phase) => phase.name === "exit");
  assert.deepEqual([exit.dy ?? 0, exit.end, exit.arg], [0, "top", 255], "a top exit that never moves: it retires on its next tick");
  const index = 3;
  const compiled = compileLevel(level(7, index), { hullAsset: defaultHullAsset(), file: "region-barb-mine.json" });
  const compile = (lanes) => () => compileRegionContent({ file: "level-7", source: { level: 7, types: [structuredClone(asset)],
    bindings: [{ type: NAME, level: 7, sector: 1, wave: index + 1, replaces: { archetype: "interceptor", path: "swoop-return" }, lanes }] } },
  7, new Map([[7, compiled]]));
  // Ten cells of drift outside each lane: lanes 88-160 keep the start on the
  // playfield (48-200).
  assert.doesNotThrow(compile([88, 160]));
  assert.throws(compile([84, 156]), /leaves the playfield/);
  assert.throws(compile([96, 164]), /leaves the playfield/);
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

test("the Barb Mine tick's measured cost on the harness", () => {
  const costs = {};
  for (const id of LEVELS) {
    const type = typeOf(id);
    const name = Object.fromEntries(Object.entries(type.phaseIndex).map(([phase, index]) => [index + 1, phase]));
    for (const difficulty of [0, 2]) {
      const { memory } = machine({ id, difficulty });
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
  if (process.env.VS65_BARB_MINE_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_BARB_MINE_COST_REPORT, `${JSON.stringify({
      method: "MEASURED _asm_m3_tick entry-through-RTS for a Barb Mine slot, worst per phase over its bound levels, ROOKIE and ACE, no DMA",
      cycles: costs,
    }, null, 2)}\n`);
  }
  // The kit bound of the other types (tests/region-lockbolt.test.mjs): 860.
  for (const phase of ["enter", "warn", "fire", "spent", "exit"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
  }
});
