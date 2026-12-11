// VS65-167 (overlays v2 P3, docs/plans/region-enemies-v1.md "Lockbolt"): the
// first region enemy, on levels 1-3, driven on the 6502 harness through the
// real Light kernel and Director with the shipped build/region-run-l2.bin
// (VS65-174: one run per level; region 1's run before).
//
//   * the runs: format 3, one look (the asset's), hooks; the C compiled in;
//     every binding resolved against the compiled campaign level (L1 s4 w3,
//     L2 s2 w2, L3 s4 w2), the level images untouched;
//   * admission: the bound wave is claimed on arm (region record, look $C0,
//     two members, the long spacing, M3 path dropped), the stock light_admit
//     takes it, the first tick sets HP 3 and the score;
//   * telegraph -> fire: it brakes onto its lane at the hold row, the tip
//     blinks, then holds steady, and one LASER bolt leaves exactly when the
//     difficulty's warning ends; the tip goes out with the shot;
//   * kill: three basic hits, two survived, the third lethal; 20 points;
//   * despawn: the exit climbs out of the top and retires the slot; one
//     Lockbolt at a time over the whole wave; the wave lock lifts after both;
//   * run absent (or disarmed) -> the wave flies as the level authors it;
//   * disarm before the boss: region_disarm restores every hooked byte.
//
// VS65-169 (T1): the Lockbolt is now data for the region phase kit
// (src/c/region-kit.c); these tests are VS65-167's, reading the tuning from
// the type and its phase script, and they hold unchanged. The kit's own tests
// (and the frame-for-frame comparison with the reference model) are in
// tests/region-kit.test.mjs. VS65-174 (T2): the same tests on level 2's own
// run, whose one binding is the hunters' wave; a run's bindings are its own
// level's, so "another level" is another level's run (the loader refuses a
// run under another level's image: tests/region-run.test.mjs).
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
const lockbolt = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/lockbolt.json"), "utf8"));
const runOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
const runImage = (level) => fs.readFileSync(build(`region-run-l${level}.bin`));
const run2 = runImage(2);
const content = runOf(2).content;
const BOUND = 0;                         // level 2's run binds one wave: the hunters
// VS65-169 (T1): the Lockbolt is the phase kit's type 0; its tuning lives in
// the type and its phase script.
const type = content.types[0];
const phaseArg = (name) => lockbolt.phases.find((phase) => phase.name === name).arg;
const PHASE = Object.fromEntries(Object.entries(type.phaseIndex).map(([name, index]) => [name, index + 1]));

const WINDOW = 0x0c00;
const WINDOW_END = 0x1180;
const ARM = 0x0c04;
const ARMED_BYTE = 0xa5;
const LOOKS = 0x0c08;
const L2_VALID = 0x86b3;
const LEVEL_ID = 0xa603;
const WAVE_CURSOR = 0x80f7;
const PAIR0 = 0x4400 + 120 * 8;
const FN_INSTALL = 1;
const REGION_LOOK = 0xc0;
const LASER = 2;
const LIGHT_POOL = [5, 6, 7, 8].map((slot) => 0x5400 + slot);
const HOLD_Y = phaseArg("brake");
const WARN = [lockbolt.args.warn.easy, lockbolt.args.warn.medium, lockbolt.args.warn.hard];
const ARMED = type.armed;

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

// Level 2's bound wave as a one-sector level: a Wingman wave first (row 32,
// so the sector does not arm it), then the hunter Interceptors on their
// swoop-return path - the WaveDef the binding names (index 1). Level 2's own
// looks and paths.
function level() {
  const payload = JSON.parse(fs.readFileSync(path.join(root, "assets/levels/campaign-02.json"), "utf8")).payload;
  return {
    level: 2, hull: { length: 1, turrets: 3 }, payload,
    sectors: [{ kind: "space", subtype: "swarm", rows: 512, lights: 3, archetypes: ["wingman", "interceptor"],
      waves: [
        { row: 32, archetype: "wingman", count: 1, spacing: 24, entry: 124 },
        { row: 64, archetype: "interceptor", count: 4, spacing: 24, entry: 124, appearance: "hunter",
          path: "swoop-return", mirror: true },
      ] }],
  };
}

// The fighter phase with L2 valid, level 2's run read and armed (or not),
// INSTALL asked as the loader asks it, the Director opened on the sector; then
// the cursor is put on the bound wave (index 1) and the Director arms it.
function machine({ run = true, armed = true, difficulty = 1, id = 2, image = run2 } = {}) {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(), { hullAsset: defaultHullAsset(), file: "region-lockbolt.json" }).pages;
  memory.set(pages.core, LEVEL_CORE_ADDRESS);
  memory.set(pages.payload, LEVEL_PAYLOAD_ADDRESS);
  memory.set(pages.geometry, LEVEL_GEOMETRY_ADDRESS);
  memory[LEVEL_ID] = id;
  for (let row = 0; row < 27; row += 1) {
    const address = 0x8140 + row * 40;
    memory[L("PLAYFIELD_ROW_LO") + row] = address & 0xff;
    memory[L("PLAYFIELD_ROW_HI") + row] = address >> 8;
  }
  memory[L("player_x")] = 60;
  memory[L("player_y")] = 200;
  if (run) {
    memory.set(image, WINDOW);
    if (armed) memory[ARM] = ARMED_BYTE;
  }
  const installed = call(memory, L("region_run_call"), { x: FN_INSTALL });
  call(memory, L("director_init"));
  memory[WAVE_CURSOR] = 1;
  call(memory, L("_director_c_try_event"));
  return { memory, installed };
}

let frameCounter = 0;
function frame(memory) {
  memory[L("frame_counter")] = (memory[L("frame_counter")] + 1) & 0xff;
  return call(memory, L("light_update"));
}
const slot = (memory, name, index = 0) => memory[L(name) + index];
const live = (memory) => [0, 1, 2, 3].filter((index) => memory[L("light_state") + index] !== 0);
// The telegraph rows (armed.fromRow.., both glyphs) of the slot's pair.
const tipBytes = (memory, index) => {
  const k = (memory[L("_light_code") + index] & 7) >> 1;
  const at = PAIR0 + 16 * k + ARMED.fromRow;
  return [...memory.subarray(at, at + ARMED.rows), ...memory.subarray(at + 8, at + 8 + ARMED.rows)];
};
const tipOn = (memory, index) => {
  const bytes = tipBytes(memory, index);
  if (bytes.every((byte, i) => byte === ARMED.base[i])) return false;
  // VS65-208 (critic VS65-207 G1): the blink's dark half is the pulse frame.
  if (ARMED.pulse && bytes.every((byte, i) => byte === ARMED.pulse[i])) return "pulse";
  assert.deepEqual(bytes, ARMED.armed, "the telegraph is the asset's");
  return true;
};
const pool = (memory) => LIGHT_POOL.map((address) => memory[address]);

// Fly one member from admission to its retirement, frame by frame.
function flyMember(memory, index) {
  const log = [];
  for (let n = 0; n < 400; n += 1) {
    const before = pool(memory);
    frame(memory);
    const fired = pool(memory).filter((value, i) => before[i] === 0 && value !== 0);
    log.push({ n, state: slot(memory, "light_state", index), phase: slot(memory, "_light_burst_left", index),
      x: slot(memory, "light_x", index), y: slot(memory, "light_y", index), tip: tipOn(memory, index), fired });
    if (log.at(-1).state === 0) break;
  }
  return log;
}

test("levels 1-3's runs carry the Lockbolt: header, look, C, each its level's binding resolved on the compiled level", () => {
  // The binding names the wave as the build compiles each level.
  // VS65-185 (owner decision 2026-12-04): no Lockbolt on L1; it debuts on L2.
  const expected = { 2: [2, 2, 2, 1], 3: [3, 4, 2, 8] };
  for (const level of [2, 3]) {
    const image = runImage(level);
    const levelContent = runOf(level).content;
    // VS65-195: L3's run carries the Scuttle too (its reveal), as look 1 after
    // the Lockbolt's look 0 (bindings.json lists the Lockbolt's L3 binding first).
    const looks = level === 3 ? 2 : 1;
    assert.deepEqual([...image.subarray(0, 8)], [0x52, 0x47, 3, level, 0, looks, 1, 0], `format 3, level ${level}, ${looks} look(s), hooks`);
    assert.deepEqual([...image.subarray(LOOKS - WINDOW, LOOKS - WINDOW + 16)], type.look, "look 0 is the asset's");
    assert.deepEqual(levelContent.bindings.filter((binding) => binding.type === "lockbolt")
      .map(({ level: at, sector, wave, index }) => [at, sector, wave, index]), [expected[level]]);
    assert.equal(levelContent.bindings[0].type, "lockbolt", `level ${level}: the Lockbolt's binding first`);
    assert.ok(levelContent.bindings[0].replaces.count >= type.count, `level ${level}: enough members`);
    // Inside the window, under the dispatcher's tail.
    const runLabels = readLabels(`region-run-l${level}.lbl`);
    assert.ok(runLabels.get("region_kit_end") <= 0x117d);
    assert.equal(levelContent.cBytes + levelContent.asmBytes,
      runLabels.get("region_kit_end") - runLabels.get("region_kit_asm"));
  }
  // VS65-181: the telegraph writes the whole cell (rows 0-7 of both glyphs).
  assert.deepEqual(ARMED.base, type.look, "the telegraph's plain rows are the look's");
  assert.equal(ARMED.fromRow, 0);
  assert.ok(ARMED.armed.some((byte, i) => byte !== ARMED.base[i]), "armed differs");
  assert.ok(type.longestLifeFrames < type.spacing, "spacing outlasts a life: one live at a time");
  // The levels without a binding stay empty (no looks, no hooks); VS65-195:
  // L4 and L6 carry the Scuttle (tests/region-scuttle.test.mjs); VS65-204: L5
  // and L7 the Spire and the Lockbolt (tests/region-spire.test.mjs); VS65-213:
  // L9 the Shutter (tests/region-shutter.test.mjs); VS65-221: L8 the Bracket
  // (tests/region-bracket.test.mjs) - VS65-227: L8 empty again. VS65-230:
  // L10 the Barb Mine (tests/region-barb-mine.test.mjs). VS65-236: L8 and
  // L11 the Sever (tests/region-sever.test.mjs). VS65-250: L9 the Harpoon,
  // L12 the Sledge (tests/region-harpoon.test.mjs, region-sledge.test.mjs).
  for (const level of [1]) {
    assert.deepEqual([...runImage(level).subarray(0, 8)], [0x52, 0x47, 3, level, 0, 0, 0, 0]);
  }
});

test("admission: the bound wave is claimed on arm and the stock admission takes a Lockbolt", () => {
  const { memory, installed } = machine();
  assert.equal(installed.a === undefined, false);
  assert.equal(memory[L("region_hook_count")], 9, "INSTALL patched the nine site bytes");
  assert.equal(memory[L("_light_wave_archetype")], 0, "the region record");
  assert.equal(memory[L("_light_wave_look")], REGION_LOOK, "look 0");
  assert.equal(memory[L("_light_wave_spacing_frames")], type.spacing);
  assert.equal(memory[L("_light_wave_remaining")], type.count, "two members, not the WaveDef's four");
  assert.equal(memory[L("_m3_armed_path")], 0xff, "the swoop-return path is dropped");
  assert.equal(memory[L("_light_wave_lock")], 1);
  frame(memory);
  assert.deepEqual(live(memory), [0], "one admitted");
  assert.equal(slot(memory, "_light_archetype"), 0);
  assert.equal(slot(memory, "_light_hp"), type.hp, "HP 3 on the first tick");
  assert.equal(memory[L("region_light_score")], 0x20, "20 points, BCD");
  assert.equal(memory[L("_m3_path_segment")], 0xff, "no M3 path segment");
  assert.equal(slot(memory, "light_x"), content.bindings[BOUND].lanes[0] - type.entryOffset, "the left flank");
  let installedLook = false;
  for (let n = 0; n < 6 && !installedLook; n += 1) {
    frame(memory);
    installedLook = memory[L("_light_appearance_installed")] === REGION_LOOK;
  }
  assert.ok(installedLook, "the pair installed the region look");
  assert.deepEqual([...memory.subarray(PAIR0, PAIR0 + 16)], type.look, "from the run's table");
});

test("telegraph -> fire: brake onto the lane, blink, steady, one LASER bolt as the warning ends", () => {
  for (const difficulty of [0, 1, 2]) {
    const { memory } = machine({ difficulty });
    const log = flyMember(memory, 0);
    const lane = content.bindings[BOUND].lanes[0];
    const hold = log.findIndex((entry) => entry.phase === PHASE.warn);
    assert.ok(hold > 0, "it reaches the warning");
    assert.equal(log[hold].y, HOLD_Y, "at the hold row");
    assert.equal(log[hold].x, lane, "on its lane");
    assert.ok(hold <= 40, `the entry takes ${hold} frames`);
    // Braking: 3 lines a frame above the brake row, then 1.
    const steps = log.slice(1, hold).map((entry, i) => entry.y - log[i].y);
    assert.ok(steps.includes(3) && steps.includes(1) && steps.every((step) => step === 3 || step === 1 || step === 0));
    assert.ok(steps.lastIndexOf(3) < steps.indexOf(1), "fast, then slow: the brake");
    // Until the shot the Lockbolt does not move.
    const shot = log.findIndex((entry) => entry.fired.length > 0);
    // The warning shows on the WARN frames hold+1 .. hold+N; the bolt leaves
    // on the next frame (FIRE, with the frame's token free).
    assert.equal(shot - hold, WARN[difficulty] + 1, `difficulty ${difficulty}: the bolt leaves as the warning ends`);
    assert.ok(log.slice(hold, shot + 1).every((entry) => entry.x === lane && entry.y === HOLD_Y), "holds still");
    assert.deepEqual(log[shot].fired.map((value) => value >> 3), [LASER], "one LASER bolt");
    assert.equal(log.filter((entry) => entry.fired.length > 0).length, 1, "only one");
    // The tip: blinks 4 on / 4 off, then steady for the last 8 frames, off with the shot.
    const warn = log.slice(hold + 1, shot);
    assert.equal(warn.length, WARN[difficulty]);
    assert.ok(warn.slice(-8).every((entry) => entry.tip === true), "steady before the shot");
    const blink = warn.slice(0, -8).map((entry) => entry.tip);
    // VS65-208: with the pulse frame - the rest look only on the first frame.
    assert.ok(blink.includes(true) && blink.includes("pulse"), "it blinks");
    assert.ok(blink.slice(1).every((tip) => tip !== false), "never the rest look after the first frame");
    for (let i = 4; i < blink.length; i += 1) assert.notEqual(blink[i], blink[i - 4], "a 4-frame blink");
    assert.equal(log[shot].tip, false, "the tip goes out with the shot");
    assert.ok(log.slice(0, hold).every((entry) => !entry.tip), "no tip before the hold");
    // Then the recoil and the exit: up and toward the left flank, retired off the top.
    const after = log.slice(shot + 1);
    assert.ok(after.slice(0, phaseArg("recoil") - 1).every((entry) => entry.y === HOLD_Y), "the recoil holds");
    const exit = after.filter((entry) => entry.state !== 0 && entry.y < HOLD_Y);
    assert.ok(exit.length > 0 && exit.every((entry, i) => i === 0 || entry.y === exit[i - 1].y - 2), "climbs 2 a frame");
    assert.ok(exit.at(-1).x < lane, "back toward its flank");
    assert.equal(log.at(-1).state, 0, "retired");
    assert.ok(log.length <= type.longestLifeFrames, `life ${log.length} frames`);
  }
});

test("the trace observer counts a region kill at region_add_score + 3: TXA, BNE, then the region branch", () => {
  // scripts/runtime-wall-trace.mjs DFSUMMARY_SCORE_REGION
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  const at = L("region_add_score");
  assert.deepEqual([memory[at], memory[at + 1]], [0x8a, 0xd0], "TXA / BNE @stock");
  assert.deepEqual([memory[at + 3], memory[at + 4], memory[at + 5]],
    [0xae, L("light_slot") & 0xff, L("light_slot") >> 8], "the region branch: LDX LIGHT_SLOT");
});

// VS65-178 (gauntlet round 1, P2): HP 2 (was 3).
test("kill: the basic gun's two hits, the first survived with the flash, the second lethal; 20 points", () => {
  const { memory } = machine();
  for (let n = 0; n < 50; n += 1) frame(memory);
  memory[L("light_slot")] = 0;
  assert.equal(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 1 survived");
  assert.notEqual(call(memory, L("_enemy_c_light_hit")).a, 0, "hit 2 lethal");
  memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  memory[L("score_bcd_lo")] = 0;
  memory[L("score_bcd_hi")] = 0;
  call(memory, L("light_destroyed_score"));
  assert.equal(memory[L("score_bcd_lo")], 0x20, "the slot's 20 BCD");
});

test("despawn: two members, alternating flanks, never two live; the wave lock lifts after both", () => {
  const { memory } = machine();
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
  assert.equal(memory[L("_light_wave_lock")], 0, "the wave finished");
  assert.equal(maxLive, 1, "one Lockbolt at a time");
  assert.equal(admitted.length, 2);
  const [lanes] = [content.bindings[BOUND].lanes];
  assert.deepEqual(admitted.map((entry) => entry.x), [lanes[0] - type.entryOffset, lanes[1] + type.entryOffset],
    "left flank, then right");
  assert.ok(admitted[1].n - admitted[0].n >= type.spacing, "the spacing between them");
  assert.deepEqual(live(memory), []);
});

test("run absent or disarmed: the wave is the level's own (stock record, path, count)", () => {
  for (const options of [{ run: false }, { armed: false }]) {
    const { memory, installed } = machine(options);
    assert.equal(installed.window, 0, "INSTALL never entered the window");
    assert.equal(memory[L("region_hook_count")], 0);
    assert.equal(memory[L("_light_wave_archetype")], 24, "the Interceptor record");
    assert.notEqual(memory[L("_m3_armed_path")], 0xff, "its path");
    assert.equal(memory[L("_light_wave_remaining")], 4, "its four members");
    frame(memory);
    assert.equal(slot(memory, "_light_archetype"), 24, "a stock hunter");
  }
  // Another level's run (level 6's binds wave 12, not this wave 1; VS65-195:
  // level 3's now binds wave 1 too, the Scuttle's reveal; VS65-204: and
  // level 4's, the Spire's reveal): installed, it claims nothing.
  // VS65-213: L6's run carries the Shutter too, so it patches the hit site
  // as well - eleven bytes; VS65-216: and the shot site - thirteen.
  // VS65-221: L6's second type is the Bracket (no shield): the nine P2 bytes.
  const { memory } = machine({ image: runImage(6), id: 6 });
  assert.equal(memory[L("region_hook_count")], 9);
  assert.equal(memory[L("_light_wave_archetype")], 24);
  assert.equal(memory[L("_light_wave_remaining")], 4);
});

test("disarm before the boss: region_disarm puts every hooked byte back with a Lockbolt in flight", () => {
  const { memory } = machine();
  for (let n = 0; n < 60; n += 1) frame(memory);
  assert.deepEqual(live(memory), [0]);
  memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  const siteBytes = () => {
    const sites = [];
    for (let i = 0; i < memory[L("region_hook_count")]; i += 1) {
      sites.push(memory[L("region_hook_sites_lo") + i] | (memory[L("region_hook_sites_hi") + i] << 8));
    }
    return sites;
  };
  const sites = siteBytes();
  const saved = sites.map((_, i) => memory[L("region_hook_saved") + i]);
  call(memory, L("region_disarm"));
  assert.deepEqual(sites.map((address) => memory[address]), saved, "every site holds its stock byte again");
  assert.equal(memory[L("region_hook_count")], 0);
  assert.equal(memory[L2_VALID], 0, "and L2 is disarmed");
});

// VS65-208 (critic VS65-207 G1, major: on L7 a survived hit while armed
// showed the common streak, then the blink's dark half the rest look - five
// frames without the cue): the Lockbolt's own pulse and hit frames keep the
// two prongs through the blink and the hit.
test("a survived hit during the warning shows the hit frame for one frame, then the warning; never the rest look", () => {
  const cell = (memory) => {
    const k = (memory[L("_light_code")] & 7) >> 1;
    const at = PAIR0 + 16 * k + ARMED.fromRow;
    return [...memory.subarray(at, at + ARMED.rows), ...memory.subarray(at + 8, at + 8 + ARMED.rows)];
  };
  const stateOf = (memory) => {
    const bytes = cell(memory);
    const index = ["base", "armed", "pulse", "hit"].findIndex((key) => bytes.every((byte, i) => byte === ARMED[key][i]));
    assert.ok(index >= 0, "the telegraph is one of the type's cells");
    return index;
  };
  // The prongs (rows 4-7) are the same in the armed, pulse and hit frames.
  const prongs = (bytes) => [...bytes.slice(4, 8), ...bytes.slice(12, 16)];
  assert.deepEqual(prongs(ARMED.pulse), prongs(ARMED.armed));
  assert.deepEqual(prongs(ARMED.hit), prongs(ARMED.armed));
  for (const want of [1, 2]) {
    const { memory } = machine({ difficulty: 0 });
    while (!(slot(memory, "_light_burst_left") === PHASE.warn && stateOf(memory) === want)) frame(memory);
    memory[L("light_flash")] = 0x70;
    const states = [];
    let streak = 0;
    for (let n = 0; n < 6; n += 1) {
      frame(memory);
      if ((memory[L("light_flash")] & 0x80) !== 0) streak += 1;
      states.push(stateOf(memory));
    }
    assert.equal(streak, 0, `from ${want}: no streak frame while the warning shows`);
    assert.equal(states[0], 3, `from ${want}: the hit frame on the streak's frame`);
    assert.ok(states.slice(1).every((state) => state === 1 || state === 2), `from ${want}: then the warning again (${states})`);
    assert.equal(slot(memory, "_light_burst_left"), PHASE.warn, "still warning");
  }
});

test("the Lockbolt tick's measured cost on the harness", () => {
  const { memory } = machine({ difficulty: 2 });
  const costs = { enter: 0, warn: 0, fire: 0, exit: 0 };
  // VS65-169: the kit's phases (enter and brake are VS65-167's one enter).
  const phaseName = { [PHASE.enter]: "enter", [PHASE.brake]: "enter", [PHASE.warn]: "warn", [PHASE.fire]: "fire",
    [PHASE.recoil]: "fire", [PHASE.exit]: "exit" };
  for (let n = 0; n < 200; n += 1) {
    frame(memory);
    if (slot(memory, "light_state") === 0 || slot(memory, "_light_archetype") !== 0) continue;
    const phase = slot(memory, "_light_burst_left");
    const copy = memory.slice();
    copy[L("light_slot")] = 0;
    const cycles = call(copy, L("_asm_m3_tick")).cycles;
    costs[phaseName[phase]] = Math.max(costs[phaseName[phase]] ?? 0, cycles);
  }
  if (process.env.VS65_LOCKBOLT_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_LOCKBOLT_COST_REPORT, `${JSON.stringify({
      method: "MEASURED _asm_m3_tick entry-through-RTS for a Lockbolt slot (cc2_valid, the tick hook, the veneer, the dispatcher, the C), worst per phase, no DMA",
      cycles: costs,
    }, null, 2)}\n`);
  }
  // VS65-169: the phase kit flies the Lockbolt from data. VS65-167's
  // hand-written handler measured enter 415, warn 508, fire 573, exit 410;
  // the kit measures 709 / 631 / 703 / 475 (the brake's last frame loads two
  // phases, the warning's through the difficulty table). The bound is the
  // kit's, with headroom; frames are gated by the native routes.
  // VS65-181 (critic G1): the telegraph writes the whole cell (8 rows, was 5):
  // MEASURED 708 / 712 / 794 / 474 (VS65-178: 709 / 631 / 703 / 475); the
  // bound 760 -> 860 for the two telegraph phases.
  for (const [phase, cycles] of Object.entries(costs)) {
    assert.ok(cycles > 0 && cycles < 860, `${phase}: ${cycles} cycles`);
  }
});
