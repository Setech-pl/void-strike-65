// VS65-204 (campaign enemies v2 T6, docs/plans/region-enemies-v1.md
// "Spire"): the third region enemy, pure phase-kit data
// (assets/regions/types/spire.json), revealed on L4 and recurring on L5 and
// L7 beside the Lockbolt, driven on the 6502 harness through the real Light
// kernel and Director with the shipped build/region-run-l<level>.bin.
//
//   * the runs: L4 carries it as look $C1 after the Scuttle's $C0, L5 and L7
//     as $C0 before the recurring Lockbolt's $C1; every binding resolved
//     against the compiled campaign level (L4 s5 w3, L5 s2 w1, L7 s2 w2, each
//     a Wingman wave; the Lockbolt L5 s5 w2, L7 s1 w4), the level images
//     untouched; on L4 and L7
//     (a white highlight) neither type draws a highlight pixel;
//   * the look: a tower at rest, a lens on a needle while armed - a change of
//     silhouette, told from every same-level Light by its shape;
//   * admission: the bound wave is claimed on arm, the first tick sets HP 2
//     and the 20-point score, the member starts across the centre from its
//     lane;
//   * the hold: a short diagonal across the centre to its lane, the
//     lens blinks with its pulse frame, one PULSE, the tower for a 4-frame
//     recoil, the lens again, a second PULSE down the same lane, then
//     straight up and out; one Spire at a time over the whole wave;
//   * kill: two basic hits, the first survived; 20 points;
//   * the warning stays readable through a hit (the hit frame keeps the
//     needle), three streak frames during the slide;
//   * no token through a fire wait: that pulse is skipped, the other fires;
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
const asset = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/spire.json"), "utf8"));
const runOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
const runImage = (level) => fs.readFileSync(build(`region-run-l${level}.bin`));
const SPIRE_LEVELS = [4, 5, 7];
const typeOf = (level, name = "spire") => runOf(level).content.types.find((type) => type.name === name);
const spireOf = (level) => typeOf(level);
const bindingOf = (level, name = "spire") => runOf(level).content.bindings.find((binding) => binding.type === name);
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
const HOLD_Y = phaseArg("enter");
const SETTLE = phaseArg("settle");
const WARN = [asset.args.warn.easy, asset.args.warn.medium, asset.args.warn.hard];
// VS65-208 (owner decision 2026-12-07): the re-arm is the warning's
// difficulty triple (was a fixed 24 frames).
const REARM_ARG = phaseArg("rearm");
const REARM = (d) => (typeof REARM_ARG === "string" ? ["easy", "medium", "hard"].map((k) => asset.args[REARM_ARG][k])[d] : REARM_ARG);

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
// the cursor put on the Spire's bound wave.
function machine({ id = 4, run = true, armed = true, difficulty = 1, image = runImage(id), playerX = 60 } = {}) {
  const index = bindingOf(id).index;
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(id, index), { hullAsset: defaultHullAsset(), file: "region-spire.json" }).pages;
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
// tip state - 0 plain, 1 armed, 2 the pulse frame, 3 the hit frame (VS65-198)
// - or none of them (asserted).
const tipState = (memory, index, armed) => {
  const k = (memory[L("_light_code") + index] & 7) >> 1;
  const at = PAIR0 + 16 * k + armed.fromRow;
  const bytes = [...memory.subarray(at, at + armed.rows), ...memory.subarray(at + 8, at + 8 + armed.rows)];
  const same = (cell) => bytes.every((byte, i) => byte === cell[i]);
  if (same(armed.base)) return 0;
  if (same(armed.pulse)) return 2;
  if (same(armed.hit)) return 3;
  assert.deepEqual(bytes, armed.armed, "the telegraph is one of the type's cells");
  return 1;
};
const tipOn = (memory, index, armed) => tipState(memory, index, armed) !== 0;

// Fly one member from its admission to its retirement, frame by frame.
function flyMember(memory, armed, index = 0) {
  const log = [];
  for (let n = 0; n < 400; n += 1) {
    const before = pool(memory);
    frame(memory);
    const fired = pool(memory).filter((value, i) => before[i] === 0 && value !== 0);
    log.push({ n, state: slot(memory, "light_state", index), phase: slot(memory, "_light_burst_left", index),
      x: slot(memory, "light_x", index), y: slot(memory, "light_y", index), tip: tipOn(memory, index, armed),
      tipState: tipState(memory, index, armed), fired });
    if (log.at(-1).state === 0) break;
  }
  return log;
}

// The look's 2-bit pixels (. 0, W 1, S 2, R 3 as the level compiler packs them).
const pixels = (look) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((row) => [look[row], look[8 + row]]
  .flatMap((byte) => [6, 4, 2, 0].map((shift) => (byte >> shift) & 3)));

const phaseOf = (type) => Object.fromEntries(Object.entries(type.phaseIndex).map(([name, index]) => [name, index + 1]));

test("the Spire's runs: L4 after the Scuttle, L5 and L7 before the Lockbolt; bindings resolved on the compiled levels", () => {
  // [level, sector, wave, level-wide WaveDef index] as the build compiles each level.
  const expected = { 4: [4, 5, 3, 11], 5: [5, 2, 1, 2], 7: [7, 2, 2, 5] };
  const lockbolt = { 7: [7, 1, 4, 3] }; // VS65-208: no Lockbolt on L5 (owner decision 2026-12-07)
  for (const id of SPIRE_LEVELS) {
    const image = runImage(id);
    const run = runOf(id);
    const type = spireOf(id);
    // VS65-212: L5's run carries the Shutter (its reveal) after the Spire ($C1).
    // VS65-230: L7's carries the Barb Mine after the Lockbolt ($C2).
    const looks = id === 7 ? 3 : 2;
    assert.deepEqual([...image.subarray(0, 8)], [0x52, 0x47, 3, id, 0, looks, 1, 0], `format 3, level ${id}, ${looks} look(s), hooks`);
    assert.equal(type.lookKey, id === 4 ? 0xc1 : 0xc0, `level ${id}: the look key`);
    assert.deepEqual(run.content.types.map((t) => t.name), { 4: ["scuttle", "spire"], 5: ["spire", "shutter"], 7: ["spire", "lockbolt", "barb-mine"] }[id]);
    const at = LOOKS - WINDOW + 16 * (type.lookKey & 0x0f);
    assert.deepEqual([...image.subarray(at, at + 16)], type.look, `level ${id}: the run's look table holds the type's look`);
    const bound = bindingOf(id);
    assert.deepEqual([bound.level, bound.sector, bound.wave, bound.index], expected[id]);
    assert.equal(bound.replaces.archetype, "wingman", `level ${id}: a Wingman wave`);
    assert.ok(bound.replaces.count >= type.count, `level ${id}: enough members`);
    // The right lane first: each member starts on the other side of the
    // centre and slides across it to its lane.
    assert.deepEqual(bound.lanes, [152, 96]);
    if (id === 7) {
      const other = bindingOf(id, "lockbolt");
      assert.deepEqual([other.level, other.sector, other.wave, other.index], lockbolt[id]);
      assert.equal(typeOf(id, "lockbolt").lookKey, 0xc1, `level ${id}: the Lockbolt is look $C1`);
      assert.notEqual(other.sector, bound.sector, `level ${id}: the two region waves in different sectors`);
    }
    assert.ok(run.payloadBytes <= WINDOW_PAYLOAD, `level ${id}: ${run.payloadBytes} B in the window`);
    assert.ok(type.longestLifeFrames < type.spacing, "spacing outlasts a life: one live at a time");
    assert.deepEqual([type.hp, type.score, type.count], [2, 20, 2]);
    assert.deepEqual(type.armed.base, type.look);
    // The friend/foe rule: never COLPF1 (S); on L4 and L7 (white highlight) no
    // W either - for the Spire and for the Lockbolt beside it on L7.
    const white = id !== 5;
    for (const t of run.content.types) {
      assert.equal(t.highlightAsHostile, white, `level ${id} ${t.name}: highlight as hostile`);
      for (const frame of ["base", "armed", "pulse", "hit"]) {
        if (!t.armed[frame]) continue;
        const lit = pixels(t.armed[frame]);
        assert.ok(!lit.includes(2), `level ${id} ${t.name} ${frame}: no allied-steel pixel`);
        if (white) assert.ok(!lit.includes(1), `level ${id} ${t.name} ${frame}: no highlight pixel`);
      }
    }
    assert.equal(pixels(type.look).includes(1), !white, `level ${id}: the Spire's highlight pixels`);
  }
  // The Lockbolt's L2 and L3 copies keep their highlight (not white there).
  for (const id of [2, 3]) assert.equal(typeOf(id, "lockbolt").highlightAsHostile, false);
});

test("the look: a tower at rest, a lens on a needle armed - a change of silhouette, told from every same-level Light", () => {
  // On L4 (one colour) the warning is shape alone.
  const type = spireOf(4);
  const lit = (bytes) => pixels(bytes).map(Boolean);
  const rest = lit(type.look);
  const cells = Object.fromEntries(["armed", "pulse", "hit"].map((frame) => [frame, lit(type.armed[frame])]));
  const diff = (a, b) => a.filter((pixel, i) => pixel !== b[i]).length;
  // At rest the tower is taller than it is wide at the top: a two-pixel mast
  // (rows 2-3) over a base wider than the mast (rows 5-6).
  const width = (cell, row) => cell.slice(row * 8, row * 8 + 8).filter(Boolean).length;
  assert.ok([2, 3].every((row) => width(rest, row) === 2) && width(rest, 6) === 6, "the tower: mast and base");
  // The needle: columns 3-4 lit down to the bottom row (the lane it fires
  // into) in the armed and hit cells; the rest pose leaves the bottom row dark.
  const needle = (cell) => [5, 6, 7].every((row) => cell[row * 8 + 3] && cell[row * 8 + 4]);
  assert.ok(needle(cells.armed) && needle(cells.hit), "the needle reaches the bottom row");
  // VS65-213 (critic VS65-210 G1): the warning keeps its tip in both blink
  // frames - the pulse frame's needle and tip (rows 5-7) are the open lens's
  // own pixels; the pulse is on the lens outline, inside the same diamond.
  assert.ok(needle(cells.pulse), "the pulse frame keeps the needle down to the bottom row");
  assert.deepEqual(cells.pulse.slice(48), cells.armed.slice(48), "the tip rows are the open lens's in both frames");
  const outside = (cell) => cell.map((pixel, i) => pixel && !cells.armed[i]).some((extra, i) => extra &&
    Math.abs((i % 8) - 3.5) + Math.abs(Math.floor(i / 8) - 3) > 4);
  assert.ok(!outside(cells.pulse), "the pulse stays inside the open lens's diamond");
  assert.ok(rest.slice(56).every((pixel) => !pixel), "the rest pose's bottom row is dark");
  for (const frame of ["armed", "pulse", "hit"]) {
    assert.ok(diff(cells[frame], rest) >= 20, `${frame}: ${diff(cells[frame], rest)} pixels from the rest silhouette`);
  }
  assert.ok(diff(cells.pulse, cells.armed) >= 8, "the pulse frame moves");
  assert.ok(diff(cells.hit, cells.armed) >= 8, "the hit frame shatters the lens");
  // Told from every other Light of its levels by silhouette (friend/foe
  // model: 1 - shared / lit pixels of the two rest looks): at least half.
  const measures = measure(model());
  for (const id of SPIRE_LEVELS) {
    const pairs = measures.find((level) => level.level === id).pairs
      .filter((pair) => [pair.a, pair.b].includes("spire rest") && ![pair.a, pair.b].some((name) => name.endsWith("impact")));
    assert.ok(pairs.length >= 5, `level ${id}: ${pairs.length} pairs`);
    for (const pair of pairs) assert.ok(pair.shape >= 50, `level ${id}: ${pair.a} / ${pair.b} ${pair.shape} %`);
  }
});

test("admission: the bound wave is claimed on arm and the stock admission takes a Spire across the centre from its lane", () => {
  for (const id of SPIRE_LEVELS) {
    const type = spireOf(id);
    const { memory } = machine({ id });
    // VS65-212: L5's run (the Shutter's too) patches the hit site as well;
    // VS65-216: and the shot site.
    assert.equal(memory[L("region_hook_count")], id === 5 ? 13 : 9, "INSTALL patched the site bytes");
    assert.equal(memory[L("_light_wave_archetype")], 0, "the region record");
    assert.equal(memory[L("_light_wave_look")], type.lookKey);
    assert.equal(memory[L("_light_wave_spacing_frames")], type.spacing);
    assert.equal(memory[L("_light_wave_remaining")], type.count, "two members, not the WaveDef's");
    assert.equal(memory[L("_m3_armed_path")], 0xff, "the path is dropped");
    frame(memory);
    assert.deepEqual(live(memory), [0], "one admitted");
    assert.equal(slot(memory, "_light_archetype"), 0);
    assert.equal(slot(memory, "_light_hp"), type.hp, "HP 2 on the first tick");
    assert.equal(memory[L("region_light_score")], 0x20, "20 points, BCD");
    const lane = bindingOf(id).lanes[0];
    assert.equal(slot(memory, "light_x"), lane - type.entryOffset, "left of the centre for its right lane");
    let installedLook = false;
    for (let n = 0; n < 6 && !installedLook; n += 1) {
      frame(memory);
      installedLook = memory[L("_light_appearance_installed")] === type.lookKey;
    }
    assert.ok(installedLook, `level ${id}: the pair installed the region look`);
    assert.deepEqual([...memory.subarray(PAIR0, PAIR0 + 16)], type.look, "from the run's table");
  }
});

test("the hold: slide across to the lane, the lens blinks, PULSE, the tower, the lens, PULSE, straight up and out", () => {
  for (const id of SPIRE_LEVELS) {
    const type = spireOf(id);
    const PHASE = phaseOf(type);
    const lane = bindingOf(id).lanes[0];
    for (const difficulty of [0, 1, 2]) {
      const label = `L${id} d${difficulty}`;
      const { memory } = machine({ id, difficulty });
      const log = flyMember(memory, type.armed);
      // The slide: 2 lines a frame, one cell toward its lane (across the
      // centre, then away from it) every other frame, until it stands on its
      // lane at the hold row.
      const hold = log.findIndex((entry) => entry.phase === PHASE.warn);
      assert.ok(hold > 0, `${label}: it reaches the warning`);
      const slide = log.slice(0, hold);
      assert.ok(slide.every((entry, i) => i === 0 || entry.y === slide[i - 1].y + 2), `${label}: 2 lines a frame`);
      assert.ok(slide.every((entry, i) => i === 0 || [0, 4].includes(entry.x - slide[i - 1].x)), `${label}: toward its lane, a cell at a time`);
      assert.ok(slide.every((entry, i) => i < 2 || entry.x - slide[i - 2].x <= 4), `${label}: at most a cell every other frame`);
      assert.ok(slide[0].x < 124 && lane > 124, `${label}: starts on the other side of the centre from its lane`);
      assert.deepEqual([log[hold].x, log[hold].y], [lane, HOLD_Y], `${label}: on its lane at the hold row`);
      assert.ok(log.slice(0, hold + 1).every((entry) => !entry.tip), `${label}: no warning during the slide, nor on its last frame`);
      // Two PULSEs, both from the lane at the hold row.
      const shots = log.map((entry, n) => (entry.fired.length > 0 ? n : -1)).filter((n) => n >= 0);
      assert.equal(shots.length, 2, `${label}: two pulses`);
      for (const n of shots) {
        assert.deepEqual(log[n].fired.map((value) => value >> 3), [PULSE], `${label}: a PULSE`);
        assert.deepEqual([log[n].x, log[n].y], [lane, HOLD_Y], `${label}: from the lane`);
        assert.equal(log[n].tip, false, `${label}: the tower on the shot's frame`);
      }
      const [first, second] = shots;
      assert.equal(first - hold, WARN[difficulty] + 1, `${label}: the first PULSE as the warning ends`);
      assert.equal(second - first, SETTLE + REARM(difficulty) + 1, `${label}: the second after the recoil and the re-arm`);
      assert.equal(REARM(difficulty), WARN[difficulty], `${label}: the re-arm is as long as the first warning`);
      assert.ok(log.slice(first, first + 1 + SETTLE).every((entry) => !entry.tip), `${label}: the tower through the recoil`);
      assert.ok(log.slice(hold, second + 1).every((entry) => entry.x === lane && entry.y === HOLD_Y), `${label}: holds the lane`);
      // Each warning alternates the lens and its pulse frame 4 / 4 - never the
      // rest pose - and holds the lens for its last 8 frames.
      for (const [from, to, length] of [[hold + 1, first, WARN[difficulty]], [first + 1 + SETTLE, second, REARM(difficulty)]]) {
        const warn = log.slice(from, to);
        assert.equal(warn.length, length);
        assert.ok(warn.every((entry) => entry.tip), `${label}: the warning never shows the rest pose`);
        assert.ok(warn.slice(-8).every((entry) => entry.tipState === 1), `${label}: steady before the shot`);
        const blink = warn.slice(0, -8).map((entry) => entry.tipState);
        assert.ok(blink.includes(1) && blink.includes(2) && blink.every((state) => state === 1 || state === 2),
          `${label}: lens and pulse alternate`);
        for (let i = 4; i < blink.length; i += 1) assert.notEqual(blink[i], blink[i - 4], `${label}: a 4-frame pulse`);
      }
      // The exit: straight up its lane, 2 lines a frame; retired off the top.
      const after = log.slice(second + 1).filter((entry) => entry.state !== 0);
      assert.ok(after.every((entry, i) => entry.y === HOLD_Y - 2 * (i + 1) && entry.x === lane && !entry.tip),
        `${label}: climbs straight out`);
      assert.equal(log.at(-1).state, 0, `${label}: retired`);
      assert.ok(log.length <= type.longestLifeFrames, `${label}: life ${log.length} frames`);
    }
  }
});

test("kill: the basic gun's two hits, the first survived, the second lethal; 20 points", () => {
  for (const id of SPIRE_LEVELS) {
    const { memory } = machine({ id });
    for (let n = 0; n < 50; n += 1) frame(memory);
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

test("a survived hit while armed shows the hit frame for one frame, never the streak; three streak frames during the slide", () => {
  const type = spireOf(4);
  const PHASE = phaseOf(type);
  for (const phase of [PHASE.warn, PHASE.rearm]) {
    for (const want of [1, 2]) {
      const { memory } = machine({ id: 4, difficulty: 0 });
      while (!(slot(memory, "_light_burst_left") === phase && tipState(memory, 0, type.armed) === want)) frame(memory);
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
      assert.ok(states.slice(1).every((state) => state === 1 || state === 2), `phase ${phase} from ${want}: then the warning (${states})`);
      assert.equal(slot(memory, "_light_burst_left"), phase, "still warning");
    }
  }
  const { memory } = machine({ id: 4, difficulty: 0 });
  for (let n = 0; n < 14; n += 1) frame(memory);
  assert.equal(slot(memory, "_light_burst_left"), PHASE.enter);
  memory[L("light_flash")] = 0x70;
  let streak = 0;
  for (let n = 0; n < 5; n += 1) {
    frame(memory);
    if ((memory[L("light_flash")] & 0x80) !== 0) streak += 1;
  }
  assert.equal(streak, 3, "the common three-frame streak during the slide");
});

test("no token through a fire wait: that pulse is skipped, the other fires; the life stays under the spacing", () => {
  const type = spireOf(5);
  const PHASE = phaseOf(type);
  for (const skip of [PHASE.fire, PHASE.fire2]) {
    const { memory } = machine({ id: 5, difficulty: 1 });
    const log = [];
    for (let n = 0; n < 400; n += 1) {
      // Spend the frame's token before the Lights tick while the member waits
      // in `skip` (tests/region-kit.test.mjs denies it the same way).
      const before = pool(memory);
      if (slot(memory, "_light_burst_left") === skip) {
        memory[L("frame_counter")] = (memory[L("frame_counter")] + 1) & 0xff;
        memory[L("_light_token_frame")] = memory[L("frame_counter")];
        memory[L("_light_token")] = 0;
        call(memory, L("light_update"));
      } else {
        frame(memory);
      }
      log.push({ state: slot(memory, "light_state"), fired: pool(memory).filter((value, i) => before[i] === 0 && value !== 0).length });
      if (log.at(-1).state === 0) break;
    }
    assert.equal(log.reduce((sum, entry) => sum + entry.fired, 0), 1, `phase ${skip}: one pulse`);
    assert.equal(log.at(-1).state, 0, "retired");
    assert.ok(log.length < type.spacing, `life ${log.length}`);
  }
});

test("despawn: two members, right lane then left, never two live; the wave lock lifts after both", () => {
  for (const id of SPIRE_LEVELS) {
    const type = spireOf(id);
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
    assert.equal(maxLive, 1, `level ${id}: one Spire at a time`);
    const lanes = bindingOf(id).lanes;
    assert.deepEqual(admitted.map((entry) => entry.x), [lanes[0] - type.entryOffset, lanes[1] + type.entryOffset],
      `level ${id}: toward the right lane, then toward the left`);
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
  // Another level's run under level 4's bound wave 11: installed, it claims
  // nothing. VS65-213: L6's run now binds wave 11 too (the Shutter), so L9's
  // (the Shutter's, binding wave 12; the hit site: eleven bytes; VS65-216:
  // the shot site too, thirteen) stands in. VS65-250: L9's run is the
  // Harpoon's (wave 12, no hit site: the nine P2 bytes).
  const { memory } = machine({ id: 4, image: runImage(9) });
  assert.equal(memory[L("region_hook_count")], 9);
  assert.equal(memory[L("_light_wave_archetype")], INTERCEPTOR_RECORD);
});

test("the Spire tick's measured cost on the harness", () => {
  const costs = {};
  const byLevel = {};
  for (const id of SPIRE_LEVELS) {
    const type = spireOf(id);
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
        const key = `L${id}`;
        byLevel[key] ??= {};
        byLevel[key][phase] = Math.max(byLevel[key][phase] ?? 0, cycles);
      }
    }
  }
  if (process.env.VS65_SPIRE_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_SPIRE_COST_REPORT, `${JSON.stringify({
      method: "MEASURED _asm_m3_tick entry-through-RTS for a Spire slot (cc2_valid, the tick hook, the veneer, the dispatcher, the C), worst per phase over L4/L5/L7 ROOKIE and ACE, no DMA",
      cycles: costs, byLevel,
    }, null, 2)}\n`);
  }
  // The kit bound of the Lockbolt and the Scuttle (tests/region-lockbolt.test.mjs): 860.
  // VS65-204: the settle phase keeps the first shot's tick under it (915 when
  // the shot's frame entered the blinking re-arm).
  for (const phase of ["enter", "warn", "fire", "settle", "rearm", "fire2", "exit"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < 860, `${phase}: ${costs[phase]} cycles`);
  }
});
