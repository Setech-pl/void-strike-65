// VS65-212 (campaign enemies v2 T7, docs/plans/region-enemies-v1.md
// "Shutter"): the fourth region enemy, pure phase-kit data
// (assets/regions/types/shutter.json) and the first shipped user of the
// hit-disposition hook (VS65-202, T4): revealed on L5 (its L6 and L9
// recurrences are not bound: the gauntlet's P7 step, VS65-212 report), driven
// on the 6502 harness through the real Light kernel, Director and light_shot
// with the shipped build/region-run-l5.bin.
//
//   * the run: L5 carries it as look $C1 after the Spire's $C0 (whose waves
//     stay RAM-identical to VS65-208's); the binding resolved against the
//     compiled campaign level (L5 s1 w2, an Interceptor wave), the level
//     image untouched; the run compiles the shield (no cap) and patches the
//     hit site; no allied-steel pixel, and on a white-highlight level none of
//     the highlight either;
//   * the look: a shut, barred box at rest; an open box with a bright lens
//     while armed - told from every same-level Light by its shape;
//   * admission: the bound wave is claimed on arm, the first tick sets HP 2
//     and the 25-point score, the member starts across the centre from its
//     lane (the right lane first);
//   * the flight: shut, it steps a cell every fourth frame toward its lane,
//     down to the hold row, then along it; open, the lens blinks with its
//     pulse frame (never the shut box), one PULSE as the warning ends, open
//     through a 48-frame recoil; shut again, it climbs out toward its flank;
//     one Shutter at a time over the whole wave;
//   * the shield, through the real light_shot: shut, every shot is absorbed -
//     spent, no damage, no hit stat (the owner rule of 2026-12-03: a blocked
//     shot is a miss for accuracy), the survived-hit flash; open, the stock
//     hit, shown by the hit frame for one frame; as the reference model
//     (kitHitDisposition) says for every phase;
//   * VS65-216 (critic VS65-214 G1-G3): a blocked shot shows the type's own
//     block frame on the shut box for three frames, never the streak, and
//     ends the frame the lens opens (the lens clean, never the hit frame);
//     the pulse keeps the lens's centre; the run's shot hook keeps both
//     halves of the shut box while a bolt overlaps it before contact;
//   * kill: two basic hits in the open window, the second lethal; 25 points;
//   * run absent (or disarmed) -> the wave flies as the level authors it;
//   * the tick's and the hits' measured cost on the harness.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { Nmos6502, nmos6502Flags } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";
import {
  compileLevel, defaultHullAsset, LEVEL_CORE_ADDRESS, LEVEL_GEOMETRY_ADDRESS, LEVEL_PAYLOAD_ADDRESS,
} from "../scripts/level-compiler.mjs";
import { measure, model } from "../scripts/friend-foe-colours.mjs";
import { kitHitDisposition } from "../scripts/region-content.mjs";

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
const asset = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/shutter.json"), "utf8"));
const runOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
const runImage = (level) => fs.readFileSync(build(`region-run-l${level}.bin`));
// VS65-213: the L6 and L9 recurrences. VS65-221 (owner decision 2026-12-08
// ~09:05, option A of VS65-218): L6's recurrence dropped for the Bracket.
// VS65-250 (owner decision 2026-12-10 #1, option H-2 of VS65-242): L9's
// recurrence dropped for the Harpoon - the Shutter is L5's only.
const SHUTTER_LEVELS = [5];
const typeOf = (level, name = "shutter") => runOf(level).content.types.find((type) => type.name === name);
const shutterOf = (level) => typeOf(level);
const bindingOf = (level, name = "shutter") => runOf(level).content.bindings.find((binding) => binding.type === name);
const phaseArg = (name) => asset.phases.find((phase) => phase.name === name).arg;
const kitOf = (level) => {
  const content = runOf(level).content;
  return { types: content.types, phases: content.phases, bindings: content.bindings, diffArgs: content.diffArgs };
};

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
const STATS_HITS = 0xae;                    // src/hybrid/level-summary-abi.inc
const FLASH_PATTERN = 0x70;                 // light-kernel.s LIGHT_FLASH_PATTERN
const SHOT = 0;                             // the PairShot slot the tests fire from
const BASIC = 0x01;                         // FIGHTER_PROJECTILE_PLAYER_FIGHTER
const SPREAD_CENTER = 0x11;                 // ... | FIGHTER_PROJECTILE_SPREAD_CENTER
const SPREAD_LEFT = 0x41;
const HOLD_Y = phaseArg("enter");
const RECOIL = phaseArg("recoil");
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
  return { a: cpu.a, x: cpu.x, y: cpu.y, carry: (cpu.p & nmos6502Flags.carry) !== 0, cycles: cpu.cycles, window };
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
// the cursor put on the Shutter's bound wave.
function machine({ id = 5, run = true, armed = true, difficulty = 1, image = runImage(id), playerX = 60 } = {}) {
  const index = bindingOf(id).index;
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(id, index), { hullAsset: defaultHullAsset(), file: "region-shutter.json" }).pages;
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

function frame(memory) {
  memory[L("frame_counter")] = (memory[L("frame_counter")] + 1) & 0xff;
  return call(memory, L("light_update"));
}
const slot = (memory, name, index = 0) => memory[L(name) + index];
const live = (memory) => [0, 1, 2, 3].filter((index) => memory[L("light_state") + index] !== 0);
const pool = (memory) => LIGHT_POOL.map((address) => memory[address]);
// The telegraph's cell (both glyphs, all eight rows) of the slot's pair: its
// tip state - 0 plain (the shut box), 1 armed, 2 the pulse frame, 3 the hit
// frame, 4 (VS65-216) the block frame - or none of them (asserted).
const tipState = (memory, index, armed) => {
  const k = (memory[L("_light_code") + index] & 7) >> 1;
  const at = PAIR0 + 16 * k + armed.fromRow;
  const bytes = [...memory.subarray(at, at + armed.rows), ...memory.subarray(at + 8, at + 8 + armed.rows)];
  const same = (cell) => bytes.every((byte, i) => byte === cell[i]);
  if (same(armed.base)) return 0;
  if (same(armed.pulse)) return 2;
  if (same(armed.hit)) return 3;
  if (armed.block && same(armed.block)) return 4;
  assert.deepEqual(bytes, armed.armed, "the telegraph is one of the type's cells");
  return 1;
};

// Fly one member from its admission to its retirement, frame by frame.
function flyMember(memory, armed, index = 0) {
  const log = [];
  for (let n = 0; n < 400; n += 1) {
    const before = pool(memory);
    frame(memory);
    const fired = pool(memory).filter((value, i) => before[i] === 0 && value !== 0);
    log.push({ n, state: slot(memory, "light_state", index), phase: slot(memory, "_light_burst_left", index),
      x: slot(memory, "light_x", index), y: slot(memory, "light_y", index),
      tipState: tipState(memory, index, armed), fired });
    if (log.at(-1).state === 0) break;
  }
  return log;
}

// Fly until `until(slot)` holds for the live region slot.
function flyUntil(memory, until, limit = 400) {
  for (let n = 0; n < limit; n += 1) {
    frame(memory);
    for (let s = 0; s < 4; s += 1) {
      const state = memory[L("light_state") + s];
      if (state !== 0 && state < 3 && memory[L("_light_archetype") + s] === 0 && until(s)) return s;
    }
  }
  assert.fail("the wanted slot state never came");
}

// One player PairShot from slot SHOT, aimed into the Light's cell, through
// the kernel's light_shot (the frame's PairShot scan calls it per shot).
function shoot(memory, s, active) {
  memory[L("FIGHTER_PROJECTILE_ACTIVE") + SHOT] = active;
  memory[L("FIGHTER_PROJECTILE_X") + SHOT] = memory[L("light_x") + s] + 2;
  memory[L("FIGHTER_PROJECTILE_Y") + SHOT] = (memory[L("light_y") + s] & 0xf8) + 2;
  memory[L("_light_flash") + s] = 0;
  const before = { hp: memory[L("_light_hp") + s], hits: memory[STATS_HITS] | (memory[STATS_HITS + 1] << 8) };
  const result = call(memory, L("light_shot"), { x: SHOT });
  return {
    ...result, before,
    hp: memory[L("_light_hp") + s],
    state: memory[L("light_state") + s],
    hits: memory[STATS_HITS] | (memory[STATS_HITS + 1] << 8),
    spent: memory[L("FIGHTER_PROJECTILE_ACTIVE") + SHOT] === 0,
    flash: memory[L("_light_flash") + s],
  };
}

// The look's 2-bit pixels (. 0, W 1, S 2, R 3 as the level compiler packs them).
const pixels = (look) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((row) => [look[row], look[8 + row]]
  .flatMap((byte) => [6, 4, 2, 0].map((shift) => (byte >> shift) & 3)));

const phaseOf = (type) => Object.fromEntries(Object.entries(type.phaseIndex).map(([name, index]) => [name, index + 1]));
const shielded = (level, burstLeft) => (runOf(level).content.phases[burstLeft - 1].end & 0x80) !== 0;

test("the Shutter's runs: L5's reveal after the Spire (VS65-250: no longer L9); bindings resolved on the compiled levels", () => {
  // [level, sector, wave, level-wide WaveDef index] as the build compiles the
  // level. VS65-213 (owner decision 2026-12-07 ~16:40): the reveal moves to
  // L5's post-capital swarm (was s1 w2, index 1) and the Shutter recurs in
  // L6's and L9's post-capital swarms; VS65-221: not on L6 any more.
  const expected = { 5: [5, 5, 2, 11], 9: [9, 5, 1, 12] };
  const types = { 5: ["spire", "shutter"], 9: ["shutter"] };
  const archetypes = { 5: "interceptor", 9: "wingman" };
  // The right lane first: each member steps in across the centre (VS65-212
  // gauntlet: lanes under the natural bot's two park columns; VS65-213: L9
  // one cell inside them).
  const lanes = { 5: [148, 100], 9: [144, 104] };
  for (const id of SHUTTER_LEVELS) {
    const image = runImage(id);
    const run = runOf(id);
    const type = shutterOf(id);
    const looks = types[id].length;
    assert.deepEqual([...image.subarray(0, 8)], [0x52, 0x47, 3, id, 0, looks, 1, 0], `format 3, level ${id}, ${looks} look(s), hooks`);
    assert.deepEqual(run.content.types.map((t) => t.name), types[id]);
    assert.equal(type.lookKey, id === 9 ? 0xc0 : 0xc1, `level ${id}: the look key`);
    const at = LOOKS - WINDOW + 16 * (type.lookKey & 0x0f);
    assert.deepEqual([...image.subarray(at, at + 16)], type.look, `level ${id}: the run's look table holds the type's look`);
    const bound = bindingOf(id);
    assert.deepEqual([bound.level, bound.sector, bound.wave, bound.index], expected[id]);
    assert.equal(bound.replaces.archetype, archetypes[id], `level ${id}: the replaced wave`);
    assert.ok(bound.replaces.count >= type.count, `level ${id}: enough members`);
    assert.deepEqual(bound.lanes, lanes[id]);
    // Two region waves of a run in different sectors, or (VS65-213, L6: the
    // Shutter, then the Scuttle) consecutive waves of one swarm, which the
    // Director arms one after the other - never two region Lights live at
    // once (VS65-213 report: 0 shared frames on L6's six gauntlet routes).
    for (const other of run.content.bindings.filter((binding) => binding.type !== "shutter")) {
      assert.ok(other.sector !== bound.sector || Math.abs(other.index - bound.index) === 1,
        `level ${id}: the two region waves in different sectors or consecutive`);
    }
    // The hit disposition (VS65-202): a shield phase, no Spread cap; the
    // run patches the hit site too.
    assert.deepEqual(run.content.kit.verbs,
      { player: false, stop: false, bottom: false, frames: true, hit: true, shield: true, cap: false, block: true });
    assert.equal(type.spreadCap, false);
    assert.ok(run.payloadBytes <= WINDOW_PAYLOAD, `level ${id}: ${run.payloadBytes} B in the window`);
    assert.ok(type.longestLifeFrames < type.spacing, "spacing outlasts a life: one live at a time");
    assert.deepEqual([type.hp, type.score, type.count], [2, 25, 2]);
    assert.deepEqual(type.armed.base, type.look);
    // The friend/foe rule: never COLPF1 (S); L5's highlight is a tint
    // (scripts/friend-foe-colours.mjs), so the open lens keeps it.
    // VS65-213: L9's highlight is white - the lens draws in the hostile hue.
    const white = id === 9;
    assert.equal(type.highlightAsHostile, white, `level ${id}: highlight as hostile`);
    for (const frame of ["base", "armed", "pulse", "hit", "block"]) {
      const lit = pixels(type.armed[frame]);
      assert.ok(!lit.includes(2), `level ${id} ${frame}: no allied-steel pixel`);
      if (white) assert.ok(!lit.includes(1), `level ${id} ${frame}: no highlight pixel`);
    }
    assert.equal(pixels(type.armed.armed).includes(1), !white, `level ${id}: the lens's highlight pixels`);
    assert.ok(!pixels(type.look).includes(1), `level ${id}: the shut box is all hostile hue`);
    // VS65-216: the block frame too - hostile hue only, on every level.
    assert.ok(pixels(type.armed.block).every((p) => p === 0 || p === 3), `level ${id}: the block frame is all hostile hue`);
  }
  // No other level's run carries it.
  for (const run of manifest.regionRuns.runs.filter((entry) => !SHUTTER_LEVELS.includes(entry.level))) {
    assert.ok(!(run.content?.types ?? []).some((t) => t.name === "shutter"), `level ${run.level}`);
  }
});

test("the look: three shut slats at rest; an open casing with a lens - a change of silhouette, told from every same-level Light", () => {
  const type = shutterOf(5);
  const lit = (bytes) => pixels(bytes).map(Boolean);
  const rest = lit(type.look);
  const cells = Object.fromEntries(["armed", "pulse", "hit"].map((frame) => [frame, lit(type.armed[frame])]));
  const diff = (a, b) => a.filter((pixel, i) => pixel !== b[i]).length;
  const row = (cell, r) => cell.slice(r * 8, r * 8 + 8);
  const pattern = (cell, r) => row(cell, r).map((pixel) => (pixel ? "#" : ".")).join("");
  // Shut: three six-pixel slats (rows 1, 3, 5) with dark gaps between them
  // (rows 2, 4), between corner brackets (rows 0, 6).
  assert.ok([1, 3, 5].every((r) => pattern(rest, r) === ".######."), "three slats");
  assert.ok([2, 4].every((r) => pattern(rest, r) === "........"), "dark gaps between them");
  assert.ok([0, 6].every((r) => pattern(rest, r) === "##....##"), "the corner brackets");
  // Open: the slats fold back into the casing's sides (rows 1 and 5 lit at
  // the edges only) and the lens fills the middle rows.
  for (const frame of ["armed", "pulse", "hit"]) {
    assert.ok([1, 5].every((r) => pattern(cells[frame], r) === "#......#"), `${frame}: the slats are open`);
    assert.ok(row(cells[frame], 3).filter(Boolean).length >= 6, `${frame}: the lens across the middle`);
    assert.ok(diff(cells[frame], rest) >= 16, `${frame}: ${diff(cells[frame], rest)} pixels from the shut slats`);
  }
  assert.ok(diff(cells.pulse, cells.armed) >= 8, "the pulse frame moves");
  assert.ok(diff(cells.hit, cells.armed) >= 8, "the hit frame cracks the lens");
  // Told from every other Light of its levels by silhouette (friend/foe
  // model: 1 - shared / lit pixels of the two rest looks): at least half.
  const measures = measure(model());
  for (const id of SHUTTER_LEVELS) {
    const pairs = measures.find((entry) => entry.level === id).pairs
      .filter((pair) => [pair.a, pair.b].includes("shutter rest") && ![pair.a, pair.b].some((name) => name.endsWith("impact")));
    assert.ok(pairs.length >= 5, `level ${id}: ${pairs.length} pairs`);
    for (const pair of pairs) assert.ok(pair.shape >= 50, `level ${id}: ${pair.a} / ${pair.b} ${pair.shape} %`);
  }
});

test("admission: the bound wave is claimed on arm and the stock admission takes a Shutter on its flank", () => {
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const { memory } = machine({ id });
    assert.equal(memory[L("region_hook_count")], 13,
      "INSTALL patched the nine P2 site bytes, the hit site's two and (VS65-216) the shot site's two");
    assert.equal(memory[L("_light_wave_archetype")], 0, "the region record");
    assert.equal(memory[L("_light_wave_look")], type.lookKey);
    assert.equal(memory[L("_light_wave_spacing_frames")], type.spacing);
    assert.equal(memory[L("_light_wave_remaining")], type.count, "two members, not the WaveDef's");
    assert.equal(memory[L("_m3_armed_path")], 0xff, "the path is dropped");
    frame(memory);
    assert.deepEqual(live(memory), [0], "one admitted");
    assert.equal(slot(memory, "_light_archetype"), 0);
    assert.equal(slot(memory, "_light_hp"), type.hp, "HP 2 on the first tick");
    assert.equal(memory[L("region_light_score")], 0x25, "25 points, BCD");
    const lane = bindingOf(id).lanes[0];
    assert.equal(slot(memory, "light_x"), lane - type.entryOffset, "left of its right lane, across the centre");
    let installedLook = false;
    for (let n = 0; n < 6 && !installedLook; n += 1) {
      frame(memory);
      installedLook = memory[L("_light_appearance_installed")] === type.lookKey;
    }
    assert.ok(installedLook, `level ${id}: the pair installed the region look`);
    assert.deepEqual([...memory.subarray(PAIR0, PAIR0 + 16)], type.look, "from the run's table");
  }
});

test("the flight: shut steps to the lane, the lens opens and blinks, one PULSE, open through the recoil, shut and out", () => {
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const PHASE = phaseOf(type);
    const lane = bindingOf(id).lanes[0];
    for (const difficulty of [0, 1, 2]) {
      const label = `L${id} d${difficulty}`;
      const { memory } = machine({ id, difficulty });
      const log = flyMember(memory, type.armed);
      // The step: shut, 2 lines a frame down to the hold row, one cell toward
      // its lane every fourth frame, then along the row until on its lane.
      const hold = log.findIndex((entry) => entry.phase === PHASE.warn);
      assert.ok(hold > 0, `${label}: it reaches the warning`);
      const step = log.slice(0, hold);
      assert.ok(step.every((entry) => entry.phase === PHASE.enter && shielded(id, entry.phase)), `${label}: shielded`);
      assert.ok(step.every((entry, i) => i === 0 || entry.y === Math.min(HOLD_Y, step[i - 1].y + 2)), `${label}: 2 lines a frame, then the row`);
      assert.ok(step.every((entry, i) => i === 0 || [0, 4].includes(entry.x - step[i - 1].x)), `${label}: toward its lane, a cell at a time`);
      assert.ok(step.every((entry, i) => i < 4 || entry.x - step[i - 4].x <= 4), `${label}: at most a cell every fourth frame`);
      assert.ok(step.filter((entry) => entry.y === HOLD_Y).length >= 8, `${label}: steps sideways along the hold row`);
      assert.deepEqual([log[hold].x, log[hold].y], [lane, HOLD_Y], `${label}: on its lane at the hold row`);
      assert.ok(log.slice(0, hold + 1).every((entry) => entry.tipState === 0), `${label}: shut through the step and on its last frame`);
      // One PULSE from the lane, as the warning ends.
      const shots = log.map((entry, n) => (entry.fired.length > 0 ? n : -1)).filter((n) => n >= 0);
      assert.equal(shots.length, 1, `${label}: one pulse`);
      const [shot] = shots;
      assert.deepEqual(log[shot].fired.map((value) => value >> 3), [PULSE], `${label}: a PULSE`);
      assert.deepEqual([log[shot].x, log[shot].y], [lane, HOLD_Y], `${label}: from the lane`);
      assert.equal(shot - hold, WARN[difficulty] + 1, `${label}: the PULSE as the warning ends`);
      // The warning alternates the lens and its pulse frame 4 / 4 - never
      // the shut box - and holds the lens for its last 8 frames.
      const warn = log.slice(hold + 1, shot);
      assert.equal(warn.length, WARN[difficulty]);
      assert.ok(warn.every((entry) => entry.tipState !== 0), `${label}: the warning never shows the shut box`);
      assert.ok(warn.slice(-8).every((entry) => entry.tipState === 1), `${label}: steady before the shot`);
      const blink = warn.slice(0, -8).map((entry) => entry.tipState);
      assert.ok(blink.includes(1) && blink.includes(2) && blink.every((state) => state === 1 || state === 2),
        `${label}: lens and pulse alternate`);
      for (let i = 4; i < blink.length; i += 1) assert.notEqual(blink[i], blink[i - 4], `${label}: a 4-frame pulse`);
      // Open (the lens, steady) on the shot's frame and through the recoil,
      // still on the lane; no phase from the warning to the exit is shielded.
      // (The recoil's 20 frames count from the shot's; the exit takes over on
      // the next, still at the hold row.)
      const recoil = log.slice(shot, shot + RECOIL);
      assert.ok(recoil.every((entry) => entry.tipState === 1 && entry.x === lane && entry.y === HOLD_Y), `${label}: open through the recoil`);
      assert.ok(log.slice(hold, shot + RECOIL).every((entry) => !shielded(id, entry.phase)), `${label}: the open window has no shield`);
      // The exit: shut again, shielded, 2 lines a frame up, a cell toward its
      // flank every other frame; retired off the top.
      const after = log.slice(shot + RECOIL).filter((entry) => entry.state !== 0);
      assert.ok(after.length > 0 && after.every((entry) => entry.phase === PHASE.exit && shielded(id, entry.phase)), `${label}: shielded out`);
      assert.ok(after.every((entry, i) => entry.y === HOLD_Y - 2 * i && entry.tipState === 0), `${label}: climbs out shut`);
      assert.ok(after.every((entry, i) => entry.x <= (i === 0 ? lane : after[i - 1].x)), `${label}: toward its (left) flank`);
      assert.ok(log.length <= type.spacing, `${label}: gone before the next member`);
      assert.equal(log.at(-1).state, 0, `${label}: retired`);
      assert.ok(log.length <= type.longestLifeFrames, `${label}: life ${log.length} frames`);
    }
  }
});

test("the shield on the 6502: shut, every shot is absorbed (a miss); open, the stock hit with the hit frame - as the model says", () => {
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const PHASE = phaseOf(type);
    const kit = kitOf(id);
    const typeIndex = runOf(id).content.types.findIndex((t) => t.name === "shutter");
    // Shut (the step, then the exit): basic and Spread shots are spent with
    // no damage and no hit stat - a miss for accuracy - and the flash shows.
    for (const phase of [PHASE.enter, PHASE.exit]) {
      const { memory } = machine({ id });
      const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === phase && memory[L("light_y") + index] >= 32);
      for (const active of [BASIC, SPREAD_CENTER, SPREAD_LEFT]) {
        const shot = shoot(memory, s, active);
        assert.deepEqual(kitHitDisposition(kit, { type: typeIndex, phase: phase - 1, hp: shot.before.hp, spread: active & 0x70 }),
          { absorb: true, spread: 0 }, `L${id} phase ${phase}: the model absorbs`);
        assert.equal(shot.carry, false, "light_shot consumed the shot");
        assert.equal(shot.spent, true, "the shot is spent");
        assert.equal(shot.hp, type.hp, "no damage");
        assert.equal(shot.hits, shot.before.hits, "no hit stat: a miss for accuracy");
        assert.equal(shot.flash, FLASH_PATTERN, "the survived-hit flash on the shut box");
        assert.notEqual(shot.state, 0, "alive");
      }
      // VS65-216 (critic VS65-214 G1): the shut box shows the type's block
      // frame for the blocked shots, never the common streak, then the box
      // again (tests below: three frames, ended by the lens opening).
      let streak = 0;
      const states = [];
      for (let n = 0; n < 4; n += 1) {
        frame(memory);
        if ((memory[L("light_flash") + s] & 0x80) !== 0) streak += 1;
        states.push(tipState(memory, s, type.armed));
      }
      assert.equal(streak, 0, `L${id} phase ${phase}: no streak frame for a blocked shot`);
      assert.deepEqual(states, [4, 4, 4, 0], `L${id} phase ${phase}: the block frame, then the shut box`);
    }
    // Open (the warning, the fire wait, the recoil): the stock hit - one
    // point and one hit stat for the basic gun, the Spread's bonus for a
    // Spread hit - and the hit frame for one frame, then the warning.
    for (const phase of [PHASE.warn, PHASE.recoil]) {
      for (const [active, damage] of [[BASIC, 1], [SPREAD_CENTER, 2]]) {
        const { memory } = machine({ id });
        const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === phase &&
          memory[L("light_fire_timer") + index] >= 2);
        const shot = shoot(memory, s, active);
        assert.deepEqual(kitHitDisposition(kit, { type: typeIndex, phase: phase - 1, hp: type.hp, spread: active & 0x70 }),
          { absorb: false, spread: active & 0x70 }, `L${id} phase ${phase}: the model's stock hit`);
        assert.equal(shot.hp, Math.max(0, type.hp - damage), `L${id} phase ${phase}: ${damage} point(s)`);
        assert.equal(shot.hits, shot.before.hits + 1, "one hit stat");
        assert.equal(shot.spent, true);
        if (shot.hp === 0) {
          // The Spread hit (1 + its bonus) is lethal on HP 2.
          assert.ok(shot.state === 0 || shot.state === 3, "dead (or its breakup deferred)");
          continue;
        }
        assert.equal(shot.flash, FLASH_PATTERN);
        const states = [];
        let streak = 0;
        for (let n = 0; n < 3; n += 1) {
          frame(memory);
          if ((memory[L("light_flash") + s] & 0x80) !== 0) streak += 1;
          states.push(tipState(memory, s, type.armed));
        }
        assert.equal(streak, 0, "no streak frame while open");
        assert.equal(states[0], 3, `L${id} phase ${phase}: the hit frame`);
        assert.ok(states.slice(1).every((state) => state === 1 || state === 2), `then open (${states})`);
      }
    }
    // Before its first tick (phase 255) a member is no shield's.
    assert.deepEqual(kitHitDisposition(kit, { type: typeIndex, phase: 255, hp: type.hp, spread: 0 }), { absorb: false, spread: 0 });
  }
});

// VS65-216 (critic VS65-214 G1): a blocked shot's reaction is the type's own
// block frame - the shut louvres with a spark on the struck slat, hostile hue
// only - on the shut box for the three frames the streak took; it never runs
// on into the open lens (the hit frame there read as an open-lens hit on an
// opening, attacking Shutter, L6 h6501-h6502, L9 h8136-h8137).
test("the block frame: a blocked shot shows the type's own frame on the shut box for three frames, never the streak; it ends the frame the lens opens - the lens clean, never the hit frame", () => {
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const PHASE = phaseOf(type);
    // Shut and still descending (the hold row is 4+ frames away), and shut and
    // climbing (4+ frames from the top exit): three block frames, then the box.
    const cases = [
      [PHASE.enter, (y) => y >= 32 && y <= HOLD_Y - 10],
      [PHASE.exit, (y) => y >= 40],
    ];
    for (const [phase, rowOk] of cases) {
      const { memory } = machine({ id });
      const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === phase &&
        rowOk(memory[L("light_y") + index]));
      const shot = shoot(memory, s, BASIC);
      assert.equal(shot.hp, type.hp, `L${id} phase ${phase}: absorbed`);
      const seen = [];
      for (let n = 0; n < 4; n += 1) {
        frame(memory);
        seen.push({ tip: tipState(memory, s, type.armed), streak: (memory[L("light_flash") + s] & 0x80) !== 0,
          column: memory[L("light_column") + s] });
      }
      assert.deepEqual(seen.map((f) => f.tip), [4, 4, 4, 0], `L${id} phase ${phase}: three block frames, then the shut box`);
      assert.ok(seen.every((f) => !f.streak), `L${id} phase ${phase}: never the streak`);
      // A straddling member draws its pair on a cell boundary while the block
      // frame shows (the quad holds the look): the column mark, render only.
      assert.ok(seen.slice(0, 3).every((f) => f.column !== 0), `L${id} phase ${phase}: the block frame's column mark`);
    }
    // A block on the shut box's last frame - the hold ends on the next tick
    // and the warning opens: the warning's first frame (the shut box, timer 0)
    // shows the block frame, and the next the clean lens - never the hit
    // frame, never the streak; the whole warning keeps its two cells.
    {
      const { memory } = machine({ id });
      let before = null;
      let s = -1;
      for (let n = 0; n < 400 && before === null; n += 1) {
        const snapshot = memory.slice();
        frame(memory);
        for (let index = 0; index < 4; index += 1) {
          if (memory[L("light_state") + index] !== 0 && memory[L("_light_archetype") + index] === 0 &&
              memory[L("_light_burst_left") + index] === PHASE.warn) {
            before = snapshot;
            s = index;
          }
        }
      }
      assert.ok(before !== null, `L${id}: the warning opened`);
      assert.equal(before[L("_light_burst_left") + s], PHASE.enter, `L${id}: shut on the frame before`);
      const shot = shoot(before, s, BASIC);
      assert.equal(shot.hp, type.hp, `L${id}: the last shut frame's shot is absorbed`);
      const tips = [];
      for (let n = 0; n < 12; n += 1) {
        frame(before);
        assert.equal(before[L("light_flash") + s] & 0x80, 0, `L${id} frame ${n}: no streak`);
        tips.push(tipState(before, s, type.armed));
      }
      assert.equal(before[L("_light_burst_left") + s], PHASE.warn, `L${id}: still warning`);
      assert.equal(tips[0], 4, `L${id}: the warning's first frame (the shut box) shows the block frame`);
      assert.ok(tips.slice(1).every((t) => t === 1 || t === 2), `L${id}: then the clean lens and its pulse, never the hit frame (${tips})`);
      assert.equal(tips[1], 1, `L${id}: the first open frame is the clean lens`);
    }
  }
});

test("the block frame's art: the shut louvres and brackets stay, a spark on the struck slat; unlike the shut box and every open frame; the pulse keeps the lens's centre lit (critic VS65-214 G2)", () => {
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const lit = (bytes) => pixels(bytes).map(Boolean);
    const row = (cell, r) => cell.slice(r * 8, r * 8 + 8);
    const pattern = (cell, r) => row(cell, r).map((pixel) => (pixel ? "#" : ".")).join("");
    const rest = lit(type.look);
    const block = lit(type.armed.block);
    // Shut: the corner brackets (rows 0, 6) and the top two slats (rows 1, 3)
    // as at rest - never the open casing's full edges.
    for (const r of [0, 1, 3, 6]) assert.equal(pattern(block, r), pattern(rest, r), `L${id} block row ${r}: as shut`);
    assert.ok([0, 6].every((r) => pattern(block, r) !== "########"), `L${id}: no open casing edge`);
    const diff = (a, b) => a.filter((pixel, i) => pixel !== b[i]).length;
    assert.ok(diff(block, rest) >= 6, `L${id}: the spark shows (${diff(block, rest)} pixels from the shut box)`);
    for (const frame of ["armed", "pulse", "hit"]) {
      assert.ok(diff(block, lit(type.armed[frame])) >= 16, `L${id}: the block frame is ${diff(block, lit(type.armed[frame]))} pixels from the ${frame} frame`);
    }
    // The lens's centre (columns 3-4, rows 2-4) is lit in every open frame:
    // on one-colour L9 the pulse never reads as thin bars like the louvres.
    for (const frame of ["armed", "pulse", "hit"]) {
      const cell = lit(type.armed[frame]);
      for (const r of [2, 3, 4]) {
        assert.ok(row(cell, r)[3] && row(cell, r)[4], `L${id} ${frame}: the lens's centre lit on row ${r}`);
      }
    }
    // The pulse swells the lens to a band across the casing - never a single
    // slit between dark rows.
    const pulse = lit(type.armed.pulse);
    assert.ok([2, 3, 4].every((r) => row(pulse, r).filter(Boolean).length >= 6), `L${id}: the pulse's lens fills the casing`);
  }
});

// VS65-216 (critic VS65-214 G3): the Light ticks run after the frame's hit
// scan, so a Shutter that steps sideways into a player bolt's column was
// drawn with the bolt over one of its two cells for the frame before the
// contact registered (L5 h5389). The Shutter's runs install a shot hook
// over the PairShot render's solid test: a bolt over a cell of the pair the
// Shutter wears publishes nothing that frame (it stays live: next frame's
// scan takes it, the block); any other cell takes the stock test.
test("the shot hook: only the Shutter's runs install it; a bolt over the Shutter's pair or quad cells publishes nothing and stays live; other cells take the stock test; restore puts the site back", () => {
  const site = L("region_site_shot");
  const operand = (memory) => memory[site] | (memory[site + 1] << 8);
  const stock = new Uint8Array(0x10000);
  installRuntimeSegments(stock, root);
  assert.equal(stock[site - 1], 0x20, "a JSR");
  assert.equal(operand(stock), L("player_projectile_solid_backing"), "the stock solid test");
  const QUAD = [96, 104, 52];                                // weapon-roles-abi.inc LIGHT_QUAD_CODE_PAIR0-2
  let worst = 0;
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const { memory } = machine({ id });
    assert.equal(operand(memory), L("region_shot_hook"), `L${id}: the render calls the shot hook`);
    assert.equal(memory[L("region_shot_guard")], type.lookKey, `L${id}: the guard is the Shutter's look`);
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === phaseOf(type).enter &&
      memory[L("light_y") + index] >= 32);
    const k = (memory[L("_light_code") + s] & 7) >> 1;
    assert.equal(memory[L("_light_pair_key") + k], type.lookKey, `L${id}: the Shutter wears pair ${k}`);
    const probe = (code) => {
      memory[L("FIGHTER_PROJECTILE_ACTIVE") + SHOT] = BASIC;
      const result = call(memory, L("region_shot_hook"), { a: code, x: SHOT, y: 0 });
      worst = Math.max(worst, result.cycles);
      assert.equal(result.x, SHOT, "X kept");
      assert.equal(result.y, 0, "Y = 0 on return");
      return { hidden: result.carry, live: memory[L("FIGHTER_PROJECTILE_ACTIVE") + SHOT] !== 0 };
    };
    // Its pair's two codes and its quad's four (as drawn: hostile attribute).
    const own = [0x80 | (120 + 2 * k), 0x80 | (121 + 2 * k), ...[0, 1, 2, 3].map((c) => 0x80 | (QUAD[k] + c))];
    for (const code of own) assert.deepEqual(probe(code), { hidden: true, live: true }, `L${id}: $${code.toString(16)} hides the bolt, which stays live`);
    // Another pair's codes (a stock Light, another region type) and the shell
    // streak: the stock test passes them; a capital hull glyph is solid.
    for (const other of [0, 1, 2].filter((p) => p !== k)) {
      for (const code of [0x80 | (120 + 2 * other), 0x80 | (QUAD[other] + 1)]) {
        assert.deepEqual(probe(code), { hidden: false, live: true }, `L${id}: pair ${other}'s $${code.toString(16)} is the stock pass`);
      }
    }
    assert.deepEqual(probe(0x80 | 126), { hidden: false, live: true }, `L${id}: the shell streak passes`);
    assert.deepEqual(probe(60), { hidden: true, live: false }, `L${id}: a hull glyph is still solid (the shot is spent)`);
    // Through the real render: the Light published, a bolt laid over its left
    // cell without contact (the step-into case) - the cell keeps the Light.
    // The bolt's row is the one whose render cell is the Light's left cell.
    call(memory, L("light_publish"));
    const screen = memory[L("light_screen_lo") + s] | (memory[L("light_screen_hi") + s] << 8);
    assert.ok(screen !== 0, `L${id}: the Shutter is published`);
    const code = memory[screen];
    assert.equal(code & 0x7e, 120 + 2 * k, `L${id}: its pair's left glyph on screen`);
    let rendered = null;
    for (let dy = -16; dy <= 16 && rendered === null; dy += 2) {
      const copy = memory.slice();
      for (let other = 0; other < 16; other += 1) copy[L("FIGHTER_PROJECTILE_ACTIVE") + other] = 0;
      copy[L("FIGHTER_PROJECTILE_ACTIVE") + SHOT] = BASIC;
      copy[L("FIGHTER_PROJECTILE_X") + SHOT] = memory[L("light_x") + s];
      copy[L("FIGHTER_PROJECTILE_Y") + SHOT] = (memory[L("light_y") + s] + dy) & 0xff;
      call(copy, L("render_fighter_projectile_overlays"));
      const cell = copy[L("FIGHTER_PROJECTILE_SCREEN_LO") + SHOT] | (copy[L("FIGHTER_PROJECTILE_SCREEN_HI") + SHOT] << 8);
      if (cell === screen) rendered = copy;
    }
    assert.ok(rendered !== null, `L${id}: a bolt row over the Shutter's left cell`);
    assert.equal(rendered[screen], code, `L${id}: the Shutter's left cell keeps its glyph`);
    assert.equal(rendered[L("FIGHTER_PROJECTILE_RENDERED") + SHOT], 0, `L${id}: the bolt published nothing`);
    assert.notEqual(rendered[L("FIGHTER_PROJECTILE_ACTIVE") + SHOT], 0, `L${id}: and stays live`);
    // Restored (boss entry, menu): the stock JSR again.
    call(memory, L("region_hooks_restore"));
    assert.equal(operand(memory), L("player_projectile_solid_backing"), `L${id}: restored`);
  }
  // Every other run leaves the site stock.
  for (const id of [2, 3, 4, 7]) {
    const memory = new Uint8Array(0x10000);
    installRuntimeSegments(memory, root);
    memory[L2_VALID] = 1;
    memory[L("game_state")] = 6;
    memory[LEVEL_ID] = id;
    memory.set(runImage(id), WINDOW);
    memory[ARM] = ARMED_BYTE;
    const installed = call(memory, L("region_run_call"), { x: FN_INSTALL });
    assert.equal(installed.carry, false, `L${id}: INSTALL answered`);
    assert.equal(memory[L("region_hook_count")], 9, `L${id}: the nine P2 bytes only`);
    assert.equal(operand(memory), L("player_projectile_solid_backing"), `L${id}: the render's stock solid test`);
  }
  // MEASURED 108: the hook's worst call (three pairs, then a hull cell's
  // stock test); only a non-space backing cell pays it, while installed.
  assert.ok(worst > 0 && worst <= 120, `the shot hook's worst call ${worst} cycles`);
});

test("kill: two basic hits in the open window, the second lethal; 25 points; the window is long", () => {
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const PHASE = phaseOf(type);
    const { memory } = machine({ id, difficulty: 2 });
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.warn);
    const results = [];
    for (let i = 0; i < type.hp; i += 1) {
      for (let n = 0; n < 4; n += 1) frame(memory);
      results.push(shoot(memory, s, BASIC));
    }
    assert.deepEqual(results.map((shot) => shot.hp), [1, 0], `level ${id}: two basic hits`);
    assert.ok(results[1].state === 0 || results[1].state === 3, "dead (or its breakup deferred)");
    memory[L("light_slot")] = s;
    memory[L("score_bcd_lo")] = 0;
    memory[L("score_bcd_hi")] = 0;
    call(memory, L("light_destroyed_score"));
    assert.equal(memory[L("score_bcd_lo")], 0x25, `level ${id}: the slot's 25 BCD`);
  }
  // The open window - the warning, the shot's frame and the recoil - is at
  // least 81 frames on every difficulty (ACE 32 + 1 + 48): the VS65-212
  // gauntlet's natural bot (one shot climbs ~30 frames to the hold row)
  // killed none with a 53-frame window and HP 3.
  for (const [difficulty, warn] of WARN.entries()) assert.ok(warn + 1 + RECOIL >= 81, `d${difficulty}: ${warn + 1 + RECOIL}`);
});

test("despawn: two members, right lane then left, never two live; the wave lock lifts after both", () => {
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const { memory } = machine({ id });
    const admitted = [];
    let maxLive = 0;
    for (let n = 0; n < 600 && memory[L("_light_wave_lock")] !== 0; n += 1) {
      const before = live(memory);
      frame(memory);
      const now = live(memory);
      maxLive = Math.max(maxLive, now.length);
      for (const index of now) {
        if (!before.includes(index) && slot(memory, "_light_archetype", index) === 0) {
          admitted.push({ n, index, x: slot(memory, "light_x", index) });
        }
      }
    }
    assert.equal(memory[L("_light_wave_lock")], 0, `level ${id}: the wave finished`);
    assert.equal(maxLive, 1, `level ${id}: one Shutter at a time`);
    const lanes = bindingOf(id).lanes;
    assert.deepEqual(admitted.map((entry) => entry.x), [lanes[0] - type.entryOffset, lanes[1] + type.entryOffset],
      `level ${id}: toward the right lane, then toward the left`);
    assert.ok(admitted[1].n - admitted[0].n >= type.spacing, "the spacing between them");
    assert.deepEqual(live(memory), []);
  }
});

test("run absent or disarmed: the wave is the level's own (stock record, path, count); stock Lights keep the stock hit", () => {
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

test("the Shutter tick's and hits' measured cost on the harness", () => {
  const costs = {};
  const byLevel = {};
  const hits = {};
  for (const id of SHUTTER_LEVELS) {
    const type = shutterOf(id);
    const name = Object.fromEntries(Object.entries(type.phaseIndex).map(([phase, index]) => [index + 1, phase]));
    for (const difficulty of [0, 2]) {
      const { memory } = machine({ id, difficulty });
      for (let n = 0; n < 200; n += 1) {
        frame(memory);
        if (slot(memory, "light_state") === 0 || slot(memory, "_light_archetype") !== 0) continue;
        const phase = name[slot(memory, "_light_burst_left")] ?? "admission";
        const copy = memory.slice();
        copy[L("light_slot")] = 0;
        const cycles = call(copy, L("_asm_m3_tick")).cycles;
        costs[phase] = Math.max(costs[phase] ?? 0, cycles);
        const key = `L${id}`;
        byLevel[key] ??= {};
        byLevel[key][phase] = Math.max(byLevel[key][phase] ?? 0, cycles);
        // light_shot entry to RTS on a copy: a basic shot on this frame.
        const shotCopy = memory.slice();
        const shot = shoot(shotCopy, 0, BASIC);
        const kind = shot.hits === shot.before.hits ? "absorbed" : "hit";
        hits[kind] = Math.max(hits[kind] ?? 0, shot.cycles);
      }
    }
  }
  if (process.env.VS65_SHUTTER_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_SHUTTER_COST_REPORT, `${JSON.stringify({
      method: "MEASURED _asm_m3_tick entry-through-RTS for a Shutter slot (cc2_valid, the tick hook, the veneer, the dispatcher, the C), worst per phase over L5 ROOKIE and ACE, no DMA; light_shot entry-through-RTS for a basic shot on the same frames",
      cycles: costs, byLevel, lightShot: hits,
    }, null, 2)}\n`);
  }
  // The kit bound of the Lockbolt, the Scuttle and the Spire
  // (tests/region-lockbolt.test.mjs): 860.
  for (const phase of ["enter", "warn", "fire", "recoil", "exit"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
  }
  // VS65-202's bound on a region hit over the stock one (~241 cycles): at
  // most ~200 more, on a hit frame only.
  assert.ok(hits.absorbed > 0 && hits.hit > 0, JSON.stringify(hits));
  assert.ok(hits.absorbed <= 241 + 200 && hits.hit <= 241 + 200, JSON.stringify(hits));
});
