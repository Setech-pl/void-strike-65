// VS65-195 (campaign enemies v2 T5, docs/plans/region-enemies-v1.md
// "Scuttle"): the second region enemy, pure phase-kit data
// (assets/regions/types/scuttle.json), revealed on L3 and recurring on L4 and
// L6, driven on the 6502 harness through the real Light kernel and Director
// with the shipped build/region-run-l<level>.bin.
//
//   * the runs: L3 carries it as look $C1 after the Lockbolt's $C0, L4 and L6
//     as their only look $C0; every binding resolved against the compiled
//     campaign level (L3 s1 w2, L4 s2 w1, L6 s5 w2), the level images
//     untouched; L4's copy (a white highlight) draws no highlight pixel;
//   * admission: the bound wave is claimed on arm (region record, the look,
//     two members, the spacing, M3 path dropped), the first tick sets HP 2
//     and the 20-point score;
//   * telegraph -> fire: a diagonal dip to the hover row, the pod blinks while
//     it sidles into its lane, holds steady, one PULSE leaves as the
//     difficulty's warning ends, the pod goes in with the shot;
//   * withdrawal: backs off diagonally toward its flank and climbs out of the
//     top; one Scuttle at a time over the whole wave; the wave lock lifts;
//   * kill: two basic hits, the first survived; 20 points;
//   * the warning stays readable through a hit: a survived hit's streak is one
//     frame while the pod shows (VS65-194's kit rule), three otherwise;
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
const asset = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/scuttle.json"), "utf8"));
const runOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
const runImage = (level) => fs.readFileSync(build(`region-run-l${level}.bin`));
const SCUTTLE_LEVELS = [3, 4, 6];
const scuttleOf = (level) => runOf(level).content.types.find((type) => type.name === "scuttle");
const bindingOf = (level) => runOf(level).content.bindings.find((binding) => binding.type === "scuttle");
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
const HOVER_Y = phaseArg("enter");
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
// the cursor put on the Scuttle's bound wave.
function machine({ id = 3, run = true, armed = true, difficulty = 1, image = runImage(id), playerX = 60 } = {}) {
  const index = bindingOf(id).index;
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(id, index), { hullAsset: defaultHullAsset(), file: "region-scuttle.json" }).pages;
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
// The telegraph's cell (both glyphs, all eight rows) of the slot's pair:
// armed, plain, or neither (asserted).
const tipOn = (memory, index, armed) => {
  const k = (memory[L("_light_code") + index] & 7) >> 1;
  const at = PAIR0 + 16 * k + armed.fromRow;
  const bytes = [...memory.subarray(at, at + armed.rows), ...memory.subarray(at + 8, at + 8 + armed.rows)];
  if (bytes.every((byte, i) => byte === armed.base[i])) return false;
  assert.deepEqual(bytes, armed.armed, "the telegraph is the type's armed cell");
  return true;
};

// Fly one member from its admission to its retirement, frame by frame.
function flyMember(memory, armed, index = 0) {
  const log = [];
  for (let n = 0; n < 400; n += 1) {
    const before = pool(memory);
    frame(memory);
    const fired = pool(memory).filter((value, i) => before[i] === 0 && value !== 0);
    log.push({ n, state: slot(memory, "light_state", index), phase: slot(memory, "_light_burst_left", index),
      x: slot(memory, "light_x", index), y: slot(memory, "light_y", index), tip: tipOn(memory, index, armed), fired });
    if (log.at(-1).state === 0) break;
  }
  return log;
}

// The look's 2-bit pixels (. 0, W 1, S 2, R 3 as the level compiler packs them).
const pixels = (look) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((row) => [look[row], look[8 + row]]
  .flatMap((byte) => [6, 4, 2, 0].map((shift) => (byte >> shift) & 3)));

test("the Scuttle's runs: L3 after the Lockbolt, L4 and L6 alone; bindings resolved on the compiled levels", () => {
  // [level, sector, wave, level-wide WaveDef index] as the build compiles each level.
  const expected = { 3: [3, 1, 2, 1], 4: [4, 2, 1, 3], 6: [6, 5, 2, 12] };
  for (const id of SCUTTLE_LEVELS) {
    const image = runImage(id);
    const run = runOf(id);
    const type = scuttleOf(id);
    const looks = id === 3 ? 2 : 1;
    assert.deepEqual([...image.subarray(0, 8)], [0x52, 0x47, 3, id, 0, looks, 1, 0], `format 3, level ${id}, ${looks} look(s), hooks`);
    assert.equal(type.lookKey, id === 3 ? 0xc1 : 0xc0, `level ${id}: the look key`);
    const at = LOOKS - WINDOW + 16 * (type.lookKey & 0x0f);
    assert.deepEqual([...image.subarray(at, at + 16)], type.look, `level ${id}: the run's look table holds the type's look`);
    const bound = bindingOf(id);
    assert.deepEqual([bound.level, bound.sector, bound.wave, bound.index], expected[id]);
    assert.equal(bound.replaces.archetype, "interceptor");
    assert.ok(bound.replaces.count >= type.count, `level ${id}: enough members`);
    assert.ok(run.payloadBytes <= WINDOW_PAYLOAD, `level ${id}: ${run.payloadBytes} B in the window`);
    assert.ok(type.longestLifeFrames < type.spacing, "spacing outlasts a life: one live at a time");
    assert.deepEqual([type.hp, type.score, type.count], [2, 20, 2]);
    // The telegraph writes the whole cell; its plain group is the look.
    assert.deepEqual(type.armed.base, type.look);
    assert.ok(type.armed.armed.some((byte, i) => byte !== type.armed.base[i]), "armed differs");
    // The friend/foe rule: never COLPF1 (S); on L4 (white highlight) no W either.
    const lit = pixels(type.look);
    assert.ok(!lit.includes(2), `level ${id}: no allied-steel pixel`);
    assert.equal(lit.includes(1), id !== 4, `level ${id}: highlight pixels ${id === 4 ? "absent" : "present"}`);
    assert.equal(type.highlightAsHostile, id === 4);
    const armedLit = pixels([...type.armed.armed.slice(0, 8), ...type.armed.armed.slice(8)]);
    assert.ok(!armedLit.includes(2) && (id !== 4 || !armedLit.includes(1)), `level ${id}: the armed cell keeps the rule`);
  }
  // The warning is a change of silhouette, not of colour alone: the armed
  // cell fills the hollow centre (at least 8 more lit pixels).
  const type = scuttleOf(4);
  const litCount = (bytes) => pixels(bytes).filter(Boolean).length;
  assert.ok(litCount(type.armed.armed) - litCount(type.look) >= 8, "the pod fills the centre");
  // L3's Lockbolt stays look $C0 with its binding first (tests/region-lockbolt.test.mjs).
  assert.equal(runOf(3).content.bindings[0].type, "lockbolt");
});

test("admission: the bound wave is claimed on arm and the stock admission takes a Scuttle", () => {
  for (const id of SCUTTLE_LEVELS) {
    const type = scuttleOf(id);
    const { memory } = machine({ id });
    assert.equal(memory[L("region_hook_count")], 9, "INSTALL patched the nine site bytes");
    assert.equal(memory[L("_light_wave_archetype")], 0, "the region record");
    assert.equal(memory[L("_light_wave_look")], type.lookKey);
    assert.equal(memory[L("_light_wave_spacing_frames")], type.spacing);
    assert.equal(memory[L("_light_wave_remaining")], type.count, "two members, not the WaveDef's four");
    assert.equal(memory[L("_m3_armed_path")], 0xff, "the path is dropped");
    frame(memory);
    assert.deepEqual(live(memory), [0], "one admitted");
    assert.equal(slot(memory, "_light_archetype"), 0);
    assert.equal(slot(memory, "_light_hp"), type.hp, "HP 2 on the first tick");
    assert.equal(memory[L("region_light_score")], 0x20, "20 points, BCD");
    assert.equal(slot(memory, "light_x"), bindingOf(id).lanes[0] - type.entryOffset, "outside its left lane");
    let installedLook = false;
    for (let n = 0; n < 6 && !installedLook; n += 1) {
      frame(memory);
      installedLook = memory[L("_light_appearance_installed")] === type.lookKey;
    }
    assert.ok(installedLook, `level ${id}: the pair installed the region look`);
    assert.deepEqual([...memory.subarray(PAIR0, PAIR0 + 16)], type.look, "from the run's table");
  }
});

test("telegraph -> fire -> withdrawal: dip, hover with the pod blinking, one PULSE, back off diagonally", () => {
  for (const id of SCUTTLE_LEVELS) {
    const type = scuttleOf(id);
    const PHASE = Object.fromEntries(Object.entries(type.phaseIndex).map(([name, index]) => [name, index + 1]));
    const lane = bindingOf(id).lanes[0];
    for (const difficulty of [0, 1, 2]) {
      const label = `L${id} d${difficulty}`;
      const { memory } = machine({ id, difficulty });
      const log = flyMember(memory, type.armed);
      // The dip: 2 lines a frame, one cell inward every 4th frame.
      const hover = log.findIndex((entry) => entry.phase === PHASE.warn);
      assert.ok(hover > 0, `${label}: it reaches the warning`);
      assert.equal(log[hover].y, HOVER_Y, `${label}: at the hover row`);
      const dip = log.slice(0, hover + 1);
      assert.ok(dip.every((entry, i) => i === 0 || entry.y === dip[i - 1].y + 2), `${label}: 2 lines a frame`);
      assert.ok(dip.every((entry, i) => i === 0 || entry.x - dip[i - 1].x === 0 || entry.x - dip[i - 1].x === 4),
        `${label}: inward, a cell at a time`);
      assert.ok(dip.at(-1).x > dip[0].x && dip.at(-1).x < lane, `${label}: a diagonal that stops short of the lane`);
      assert.ok(log.slice(0, hover + 1).every((entry) => !entry.tip), `${label}: no pod during the dip, nor on its last frame`);
      // The hover: still on the row, sidling into the lane within the first 8 frames.
      const shot = log.findIndex((entry) => entry.fired.length > 0);
      assert.equal(shot - hover, WARN[difficulty] + 1, `${label}: the PULSE leaves as the warning ends`);
      const held = log.slice(hover, shot + 1);
      assert.ok(held.every((entry) => entry.y === HOVER_Y), `${label}: holds its row`);
      assert.equal(log[hover + 8].x, lane, `${label}: in its lane after the sidle`);
      assert.ok(log.slice(hover + 8, shot + 1).every((entry) => entry.x === lane), `${label}: then holds the lane`);
      assert.deepEqual(log[shot].fired.map((value) => value >> 3), [PULSE], `${label}: one PULSE`);
      assert.equal(log.filter((entry) => entry.fired.length > 0).length, 1, `${label}: only one`);
      // The pod: blinks 4 on / 4 off, steady for the last 8 frames, in with the shot.
      const warn = log.slice(hover + 1, shot);
      assert.equal(warn.length, WARN[difficulty]);
      assert.ok(warn.slice(-8).every((entry) => entry.tip), `${label}: steady before the shot`);
      const blink = warn.slice(0, -8).map((entry) => entry.tip);
      assert.ok(blink.includes(true) && blink.includes(false), `${label}: it blinks`);
      for (let i = 4; i < blink.length; i += 1) assert.notEqual(blink[i], blink[i - 4], `${label}: a 4-frame blink`);
      assert.equal(log[shot].tip, false, `${label}: the pod goes in with the shot`);
      // The withdrawal: 1 line a frame up, one cell toward the left edge every
      // other frame until the edge, then straight up; retired off the top.
      const after = log.slice(shot + 1).filter((entry) => entry.state !== 0);
      assert.ok(after.every((entry, i) => entry.y === HOVER_Y - 1 - i), `${label}: backs off 1 line a frame`);
      assert.ok(after.every((entry, i) => entry.x === Math.max(48, lane - 4 * Math.ceil((i + 1) / 2))),
        `${label}: diagonally toward its flank`);
      assert.equal(log.at(-1).state, 0, `${label}: retired`);
      assert.ok(log.length <= type.longestLifeFrames, `${label}: life ${log.length} frames`);
    }
  }
});

test("kill: the basic gun's two hits, the first survived, the second lethal; 20 points", () => {
  for (const id of SCUTTLE_LEVELS) {
    const { memory } = machine({ id });
    for (let n = 0; n < 40; n += 1) frame(memory);
    memory[L("light_slot")] = 0;
    assert.equal(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 1 survived");
    assert.notEqual(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 2 lethal");
    memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
    memory[L("score_bcd_lo")] = 0;
    memory[L("score_bcd_hi")] = 0;
    call(memory, L("light_destroyed_score"));
    assert.equal(memory[L("score_bcd_lo")], 0x20, `level ${id}: the slot's 20 BCD`);
  }
});

test("a survived hit during the warning streaks for one frame, so the pod stays readable; three frames otherwise", () => {
  const type = scuttleOf(3);
  const PHASE = Object.fromEntries(Object.entries(type.phaseIndex).map(([name, index]) => [name, index + 1]));
  // The kernel's flash pattern (light_hit_landed) on a survived hit; the
  // render draws the streak on frames whose bit 7 is set after the shift.
  const streakFrames = (memory) => {
    memory[L("light_flash")] = 0x70;
    const streak = [];
    for (let n = 0; n < 5; n += 1) {
      frame(memory);
      streak.push((memory[L("light_flash")] & 0x80) !== 0);
    }
    return streak.filter(Boolean).length;
  };
  {
    const { memory } = machine({ id: 3, difficulty: 0 });
    while (!(slot(memory, "_light_burst_left") === PHASE.warn && tipOn(memory, 0, type.armed))) frame(memory);
    assert.equal(streakFrames(memory), 1, "one streak frame while the pod shows");
    assert.equal(slot(memory, "_light_burst_left"), PHASE.warn, "still warning");
  }
  {
    const { memory } = machine({ id: 3, difficulty: 0 });
    for (let n = 0; n < 12; n += 1) frame(memory);
    assert.equal(slot(memory, "_light_burst_left"), PHASE.enter);
    assert.equal(streakFrames(memory), 3, "the common three-frame streak during the dip");
  }
});

test("despawn: two members, alternating flanks, never two live; the wave lock lifts after both", () => {
  for (const id of SCUTTLE_LEVELS) {
    const type = scuttleOf(id);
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
    assert.equal(maxLive, 1, `level ${id}: one Scuttle at a time`);
    const lanes = bindingOf(id).lanes;
    assert.deepEqual(admitted.map((entry) => entry.x), [lanes[0] - type.entryOffset, lanes[1] + type.entryOffset],
      `level ${id}: left flank, then right`);
    assert.ok(admitted[1].n - admitted[0].n >= type.spacing, "the spacing between them");
    assert.deepEqual(live(memory), []);
  }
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
  // Level 2's run (the Lockbolt's, binding wave 1 of level 2) under level 4's
  // bound wave 3: installed, it claims nothing.
  const { memory } = machine({ id: 4, image: runImage(2) });
  assert.equal(memory[L("region_hook_count")], 9);
  assert.equal(memory[L("_light_wave_archetype")], INTERCEPTOR_RECORD);
});

test("the Scuttle tick's measured cost on the harness", () => {
  const costs = {};
  for (const id of SCUTTLE_LEVELS) {
    const type = scuttleOf(id);
    const name = Object.fromEntries(Object.entries(type.phaseIndex).map(([phase, index]) => [index + 1, phase]));
    const { memory } = machine({ id, difficulty: 2 });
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
  if (process.env.VS65_SCUTTLE_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_SCUTTLE_COST_REPORT, `${JSON.stringify({
      method: "MEASURED _asm_m3_tick entry-through-RTS for a Scuttle slot (cc2_valid, the tick hook, the veneer, the dispatcher, the C), worst per phase over L3/L4/L6, no DMA",
      cycles: costs,
    }, null, 2)}\n`);
  }
  // The Lockbolt's kit bound (tests/region-lockbolt.test.mjs): 860.
  for (const phase of ["enter", "warn", "fire", "exit"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
  }
});
