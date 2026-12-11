// VS65-235 (campaign enemies v2 T10, docs/plans/region-enemies-v1.md "Sever",
// branch docs/vs65-165-region-enemy-proposals): the seventh region enemy, a
// plated hook - phase-kit data (assets/regions/types/sever.json), the Spread
// cap of the hit-disposition hook (VS65-202) and one small kit verb,
// KIT_HAS_DEFLECT. VS65-236 (owner decision 2026-12-09 ~18:20, option A of
// VS65-235, with the deflect frame): bound on L8 s2 w2 and L11 s5 w2, the
// shipped runs byte-identical to VS65-235's candidates; no Sever on L9 (option
// L9-1: it does not fit beside the Shutter - docs/diagnostics/vs65-235-sever-
// bytes.md) and no candidate is left (assets/regions/candidates.json). This
// file flies the shipped runs on the 6502 harness through the real Light
// kernel, light_shot and the Director:
//
//   * bound: L8 and L11 ship the Sever alone, L9 the Shutter alone; no other
//     run carries the Sever or the deflect; no Sever candidate is left;
//   * the runs: the kit with the hit disposition, the cap and the
//     deflect, no shield and no shot-render hook; INSTALL patches the hit
//     site (eleven undo bytes);
//   * the look: a sickle, hostile hue plus the ribs; never the allied steel,
//     never the highlight on a white / grey-highlight level; the warning is a
//     claw with a needle (a change of silhouette); the deflect frame is
//     hostile only; told from every L8, L9 and L11 Light by its shape;
//   * admission: the bound wave claimed on arm, HP 2 and 25 points, the
//     members ten cells outside their lanes;
//   * the flight: a fast dive down its flank, the hook onto its lane during
//     the warning (never braking), on the lane for the steady frames, one
//     LASER down the lane, the climb back toward its flank; one at a time;
//   * the 6502 flight equals the reference model (simulateKitFlight) frame
//     for frame;
//   * the plate: the first Spread hit deals one point (a hit stat) and shows
//     the deflect frame for three frames, never the streak; the second Spread
//     hit kills; a basic hit at full HP is the stock hit (the streak); a
//     deflect that meets the warning ends in the hit frame; the model
//     (kitHitDisposition) agrees;
//   * kill: two basic hits, 25 points;
//   * the generator: lanes 88-160; a block frame needs a shield or the cap;
//     one shield block type a run;
//   * run absent or disarmed: the wave flies as the level authors it;
//   * the tick's and the hit's measured cycles on the harness.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { Nmos6502, nmos6502Flags } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";
import {
  compileLevel, defaultHullAsset, LEVEL_CORE_ADDRESS, LEVEL_GEOMETRY_ADDRESS, LEVEL_LOOK_DEFAULT_HIGHLIGHT,
  LEVEL_PAYLOAD_ADDRESS, PAYLOAD_OFFSET,
} from "../scripts/level-compiler.mjs";
import { model } from "../scripts/friend-foe-colours.mjs";
import { compileRegionContent, kitHitDisposition, simulateKitFlight } from "../scripts/region-content.mjs";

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
const NAME = "sever";
const manifest = JSON.parse(fs.readFileSync(build("manifest.json"), "utf8"));
const asset = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/sever.json"), "utf8"));
const candidates = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/candidates.json"), "utf8")).candidates;
const shippedBindings = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/bindings.json"), "utf8")).bindings;
const shippedRunOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
const runOf = shippedRunOf;
const runImage = (level) => fs.readFileSync(build(`region-run-l${level}.bin`));
const runLabels = (level) => readLabels(`region-run-l${level}.lbl`);
// The bindings: [level, sector, wave, level-wide WaveDef index], what each
// replaces, its look key and its run's types, as the build compiles the level.
const CANDIDATE = {
  8: { at: [8, 2, 2, 4], replaces: ["interceptor", "fan-climb"], lanes: [156, 96], key: 0xc0, types: [NAME] },
  11: { at: [11, 5, 2, 15], replaces: ["wingman", "boomerang"], lanes: [100, 148], key: 0xc0, types: [NAME] },
};
const LEVELS = Object.keys(CANDIDATE).map(Number);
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
const LASER = 2;
const INTERCEPTOR_RECORD = 24;
const LIGHT_POOL = [5, 6, 7, 8].map((slot) => 0x5400 + slot);
const STATS_HITS = 0xae;                    // src/hybrid/level-summary-abi.inc
const FLASH_PATTERN = 0x70;                 // light-kernel.s LIGHT_FLASH_PATTERN
const SHOT = 0;                             // the PairShot slot the tests fire from
const BASIC = 0x01;                         // FIGHTER_PROJECTILE_PLAYER_FIGHTER
const SPREAD_CENTER = 0x11;                 // ... | FIGHTER_PROJECTILE_SPREAD_CENTER
const SPREAD_LEFT = 0x41;
const X_FIRST = 48;
const X_LAST = 200;
const DIVE_ROW = phaseArg("dive");
const WARN = [asset.args.warn.easy, asset.args.warn.medium, asset.args.warn.hard];
const DEFLECT_FRAMES = 3;                   // region-kit.c KIT_BLOCK_FRAMES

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
  return { a: cpu.a, carry: (cpu.p & nmos6502Flags.carry) !== 0, cycles: cpu.cycles, window };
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
// the cursor put on the Sever's bound wave.
function machine({ id = 8, run = true, armed = true, difficulty = 1, image = runImage(id), playerX = 118 } = {}) {
  const index = bindingOf(id).index;
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(id, index), { hullAsset: defaultHullAsset(), file: "region-sever.json" }).pages;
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
// The telegraph's cell (both glyphs, all eight rows) of the slot's pair: 0
// the look, 1 armed, 2 the pulse frame, 3 the hit frame, 4 the deflect frame, 5 the armed deflect (VS65-239).
const tipState = (memory, index, armed) => {
  const k = (memory[L("_light_code") + index] & 7) >> 1;
  const at = PAIR0 + 16 * k + armed.fromRow;
  const bytes = [...memory.subarray(at, at + armed.rows), ...memory.subarray(at + 8, at + 8 + armed.rows)];
  const same = (cell) => Array.isArray(cell) && bytes.every((byte, i) => byte === cell[i]);
  if (same(armed.base)) return 0;
  if (same(armed.pulse)) return 2;
  if (same(armed.hit)) return 3;
  if (same(armed.block)) return 4;
  if (same(armed.deflect)) return 5;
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
// The next `count` frames' reactions on slot s: its tip state and whether
// the kernel's streak bit is set after the tick.
function reactions(memory, s, type, count) {
  const seen = [];
  for (let n = 0; n < count; n += 1) {
    frame(memory);
    seen.push({ tip: tipState(memory, s, type.armed), streak: (memory[L("light_flash") + s] & 0x80) !== 0,
      phase: memory[L("_light_burst_left") + s] });
  }
  return seen;
}

// The look's 2-bit pixels (. 0, W 1, S 2, R 3 as the level compiler packs them).
const pixels = (look) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((row) => [look[row], look[8 + row]]
  .flatMap((byte) => [6, 4, 2, 0].map((shift) => (byte >> shift) & 3)));
const phaseOf = (type) => Object.fromEntries(Object.entries(type.phaseIndex).map(([name, index]) => [name, index + 1]));
const kitOf = (summary) => ({
  types: summary.types.map((type) => ({ ...type, scoreBcd: Number.parseInt(String(type.score), 16) })),
  phases: summary.phases, bindings: summary.bindings, diffArgs: summary.diffArgs,
});

test("bound (VS65-236, option A): the Sever ships on L8 and L11 alone; L9 the Harpoon alone (VS65-250); no other run carries the Sever or the deflect; no candidate is left", () => {
  assert.deepEqual(shippedBindings.filter((binding) => binding.type === NAME).map((binding) => binding.level), LEVELS,
    "bindings.json names the Sever on L8 and L11");
  for (const run of manifest.regionRuns.runs) {
    const carries = (run.content?.types ?? []).some((type) => type.name === NAME);
    assert.equal(carries, LEVELS.includes(run.level), `level ${run.level}: the Sever ${carries ? "shipped" : "absent"}`);
    // Only a Sever run compiles the deflect: every other run's verbs are as before.
    if (!LEVELS.includes(run.level)) assert.equal(run.content?.kit.verbs.deflect, undefined, `level ${run.level}: no deflect`);
  }
  assert.deepEqual(shippedRunOf(9).content.types.map((type) => type.name), ["harpoon"], "L9: no Sever (option L9-1); VS65-250: the Harpoon for the Shutter");
  assert.ok(!candidates.some((c) => c.type === "sever"), "no Sever candidate is left (VS65-242: the file holds other types')");
});

test("the runs: the kit with the hit disposition, the cap and the deflect - no shield, no shot hook; the bytes", () => {
  for (const id of LEVELS) {
    const expected = CANDIDATE[id];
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
    assert.deepEqual(bound.lanes, expected.lanes);
    assert.ok(run.payloadBytes <= WINDOW_PAYLOAD, `level ${id}: ${run.payloadBytes} B in the window`);
    assert.equal(run.freeBytes, WINDOW_PAYLOAD - run.payloadBytes);
    assert.ok(type.longestLifeFrames < type.spacing, "spacing outlasts a life: one live at a time");
    assert.deepEqual([type.hp, type.score, type.count, type.spacing, type.spreadCap], [2, 25, 2, 128, true]);
    assert.deepEqual(run.content.kit.verbs, { player: false, stop: false, bottom: false, frames: true, hit: true,
      shield: false, cap: true, block: true, deflect: true, guard: false, sink: true }, `level ${id}: the hit, the cap, the deflect, the sink`);
    assert.equal(run.content.kit.constantFrames, true);
    const own = runLabels(id);
    assert.ok(own.has("_region_c_hit") && own.has("_rk_spread"), `level ${id}: the hit disposition is linked`);
    assert.ok(!own.has("KIT_BLOCK_LOOK"), `level ${id}: no guarded look (no shot-render hook)`);
  }
  // L8 and L11: the same Sever-only run, measured (docs/diagnostics/vs65-235-sever-bytes.md).
  assert.equal(runOf(8).payloadBytes, runOf(11).payloadBytes);
  assert.equal(runOf(8).payloadBytes, 1372, "the Sever alone: 1,372 B (VS65-239: + the armed deflect 17 B and the quad refresh)");
});

test("the look: a sickle with pale ribs; the warning a claw with a needle; the deflect hostile only; told from every L8, L9 and L11 Light", () => {
  const allRows = [asset.look.rows, asset.look.armed.rows, asset.look.armed.pulse.rows, asset.look.armed.hit.rows, asset.look.armed.deflect.rows].flat();
  assert.ok(allRows.every((row) => /^[.WR]{8}$/.test(row)), "no S pixel (the allied steel)");
  assert.ok(asset.look.block.rows.every((row) => /^[.R]{8}$/.test(row)), "the deflect: hostile hue only");
  assert.equal(asset.look.onWhiteHighlight, "R");
  for (const id of LEVELS) {
    const type = typeOf(id);
    assert.equal(type.highlightAsHostile, false, `level ${id}: a hostile-tint highlight (L8 $2E, L11 $3E) keeps the ribs`);
    for (const frame of ["base", "armed", "pulse", "hit", "block", "deflect"]) {
      assert.ok(!pixels(type.armed[frame]).includes(2), `level ${id} ${frame}: no allied-steel pixel`);
    }
    assert.ok(pixels(type.armed.block).every((p) => p === 0 || p === 3), `level ${id}: the deflect frame is all hostile hue`);
  }
  // On L9 (grey highlight $0C) the ribs would draw in the hostile hue.
  const payload = new Uint8Array(PAYLOAD_OFFSET.look + 1);
  payload[PAYLOAD_OFFSET.look] = 0x0c ^ LEVEL_LOOK_DEFAULT_HIGHLIGHT;
  const l9 = compileRegionContent({ file: "level-9", source: { level: 9, types: [structuredClone(asset)], bindings: [] } }, 9,
    new Map([[9, { pages: { payload } }]]));
  assert.equal(l9.summary.types[0].highlightAsHostile, true, "L9: the ribs in the hostile hue");
  assert.ok(!["base", "armed", "pulse", "hit"].some((f) => pixels(l9.summary.types[0].armed[f]).includes(1)), "L9: no highlight pixel");
  const type = typeOf(8);
  const lit = (bytes) => pixels(bytes).map(Boolean);
  const rest = lit(type.look);
  const cells = Object.fromEntries(["armed", "pulse", "hit", "block"].map((frame) => [frame, lit(type.armed[frame])]));
  const diff = (a, b) => a.filter((pixel, i) => pixel !== b[i]).length;
  const row = (cell, r) => cell.slice(r * 8, r * 8 + 8).map(Number).join("");
  // At rest: asymmetric - no row is its own mirror image, unlike every stock
  // Light and every other region type.
  const mirrored = [0, 1, 2, 3, 4, 5, 6, 7].filter((r) => row(rest, r) !== "00000000" &&
    row(rest, r) === [...row(rest, r)].reverse().join(""));
  assert.deepEqual(mirrored, [], "the sickle is asymmetric");
  // Armed: a symmetric claw with the needle (rows 5-7, columns 3-4).
  for (const r of [0, 1, 2, 3, 4, 5, 6, 7]) assert.equal(row(cells.armed, r), [...row(cells.armed, r)].reverse().join(""), `armed row ${r}: symmetric`);
  for (const frame of ["armed", "pulse", "hit"]) {
    assert.ok(diff(cells[frame], rest) >= 8, `${frame}: ${diff(cells[frame], rest)} pixels from the rest silhouette`);
    for (const r of [6, 7]) assert.ok(row(cells[frame], r).slice(3, 5) === "11", `${frame} row ${r}: the needle stays`);
  }
  assert.ok(diff(cells.pulse, cells.armed) >= 8, "the pulse frame closes the claw on the needle");
  assert.ok(diff(cells.hit, cells.armed) >= 6, "the hit frame cracks the claw");
  // VS65-239 (critic VS65-237 G1): the hit keeps the claw's outline (columns 0-1 and 6-7 of rows 2-5: both tips) and the needle.
  const outline = (cell) => [2, 3, 4, 5].map((r) => row(cell, r).slice(0, 2) + row(cell, r).slice(6)).join("|");
  assert.equal(outline(cells.hit), outline(cells.armed), "the hit keeps the claw's outline and both tips");
  // VS65-239 (critic VS65-237 G2): the armed deflect keeps the warning's shape and needle and is unlike every warning frame
  // in brightness (pixel values, not only lit pixels) - the plate flashes, sparks off its corners.
  const values = (bytes) => pixels(bytes);
  const deflect = values(type.armed.deflect);
  for (const r of [6, 7]) assert.ok(row(lit(type.armed.deflect), r).slice(3, 5) === "11", `armed deflect row ${r}: the needle stays`);
  for (const frame of ["armed", "pulse", "hit"]) {
    const changed = deflect.filter((p, i) => p !== values(type.armed[frame])[i]).length;
    assert.ok(changed >= 16, `the armed deflect is unlike the ${frame} frame (${changed} pixels)`);
  }
  assert.ok(diff(lit(type.armed.deflect), cells.armed) >= 4, "the armed deflect's sparks show");
  // The deflect: the sickle stays recognisable (most of its lit pixels kept)
  // with sparks off its back, and is unlike every armed frame.
  const kept = rest.filter((pixel, i) => pixel && cells.block[i]).length;
  assert.ok(kept >= rest.filter(Boolean).length - 6, `the deflect keeps the sickle (${kept} pixels)`);
  assert.ok(diff(cells.block, rest) >= 6, `the deflect's sparks show (${diff(cells.block, rest)} pixels)`);
  for (const frame of ["armed", "pulse", "hit"]) assert.ok(diff(cells.block, cells[frame]) >= 16, `the deflect is unlike the ${frame} frame`);
  // Told from every Light of its levels by silhouette (the friend/foe model's
  // measure: 1 - shared / lit pixels of the two rest looks): at least half.
  const shape = (a, b) => {
    const union = a.filter((v, k) => v || b[k]).length;
    const inter = a.filter((v, k) => v && b[k]).length;
    return Math.round(100 * (1 - inter / union));
  };
  const state = model();
  for (const id of [8, 9, 11]) {
    const others = state.levels.find((entry) => entry.id === id).enemies
      .filter((e) => (e.kind === "light" || e.kind === "region") && !e.name.includes("armed") && !e.name.endsWith("impact") &&
        !e.name.startsWith(`${NAME} `));          // VS65-236: bound, the model lists the Sever's own looks too
    assert.ok(others.length >= 5, `level ${id}: ${others.length} Lights`);
    for (const other of others) {
      const value = shape(rest, other.pixels.flat().map(Boolean));
      assert.ok(value >= 60, `level ${id}: ${other.name} ${value} %`);
    }
  }
});

test("admission: the bound wave is claimed on arm, the hit site installed; HP 2, 25 points; the members ten cells outside their lanes", () => {
  for (const id of LEVELS) {
    const type = typeOf(id);
    const { memory } = machine({ id });
    assert.equal(memory[L("region_hook_count")], 11, `level ${id}: INSTALL patched the P2 bytes and the hit site`);
    const site = memory[L("region_site_hit")] | (memory[L("region_site_hit") + 1] << 8);
    assert.equal(site, L("region_hit_hook"), "light_shot's hit JSR asks the run");
    assert.equal(memory[L("_light_wave_archetype")], 0, "the region record");
    assert.equal(memory[L("_light_wave_look")], type.lookKey);
    assert.equal(memory[L("_light_wave_spacing_frames")], type.spacing);
    assert.equal(memory[L("_light_wave_remaining")], type.count, "two members, not the WaveDef's");
    assert.equal(memory[L("_m3_armed_path")], 0xff, "the path is dropped");
    frame(memory);
    assert.deepEqual(live(memory), [0], "one admitted");
    assert.equal(slot(memory, "_light_hp"), type.hp, "the HP on the first tick");
    assert.equal(memory[L("region_light_score")], 0x25, "25 points, BCD");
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

test("the flight: a fast dive down its flank, the hook onto its lane while warning (never braking), one LASER down the lane, the climb back out", () => {
  for (const id of LEVELS) {
    const type = typeOf(id);
    const PHASE = phaseOf(type);
    const lanes = bindingOf(id).lanes;
    for (const difficulty of [0, 1, 2]) {
      for (const playerX of [60, 124, 190]) {
        const label = `L${id} d${difficulty} x${playerX}`;
        const { memory } = machine({ id, difficulty, playerX });
        const { members, maxLive } = flyWave(memory, type);
        assert.equal(maxLive, 1, `${label}: one Sever at a time`);
        assert.equal(members.length, 2, `${label}: two members`);
        assert.ok(members[1].start - members[0].start >= type.spacing, `${label}: the spacing`);
        members.forEach((member, side) => {
          const log = member.frames;
          const lane = lanes[side];
          const flank = side === 0 ? lane - type.entryOffset : lane + type.entryOffset;
          assert.equal(log[0].x, flank, `${label} side ${side}: its flank column`);
          // The dive: straight down its flank column, 4 lines a frame, no telegraph.
          const turn = log.findIndex((entry) => entry.phase === PHASE.warn);
          assert.ok(turn > 0, `${label}: it turns`);
          const dive = log.slice(0, turn);
          assert.ok(dive.every((entry) => entry.x === flank && entry.tip === 0), `${label}: a straight dive, no warning`);
          assert.ok(dive.slice(1).every((entry, i) => entry.y - dive[i].y === 4), `${label}: 4 lines a frame`);
          assert.ok(log[turn].y >= DIVE_ROW && log[turn].y <= DIVE_ROW + 4, `${label}: the hook starts at row ${DIVE_ROW}`);
          // The hook (the warning): it never brakes - a line down every frame -
          // and swings a cell every second frame onto its lane, where it is
          // for the steady frames and the shot.
          const shots = log.map((entry, n) => ({ ...entry, n })).filter((entry) => entry.shots > 0);
          assert.equal(shots.length, 1, `${label} side ${side}: exactly one shot`);
          assert.equal(shots[0].fire, LASER, `${label}: a LASER bolt`);
          assert.equal(shots[0].x, lane, `${label}: down its lane`);
          const warn = log.slice(turn + 1, shots[0].n);
          assert.equal(warn.length, WARN[difficulty], `${label}: the warning's length`);
          assert.ok([log[turn], ...warn, log[shots[0].n]].every((entry, i, all) => i === 0 || entry.y === all[i - 1].y + 1),
            `${label}: a line down every frame through the warning and the shot`);
          assert.ok(warn.every((entry, i) => i === 0 || Math.abs(entry.x - warn[i - 1].x) <= 4), `${label}: at most a cell a frame`);
          const onLane = warn.findIndex((entry) => entry.x === lane);
          assert.ok(onLane >= 0 && onLane <= 20 && warn.slice(onLane).every((entry) => entry.x === lane),
            `${label}: on its lane after ${onLane} warning frames, and stays`);
          assert.ok(warn.slice(-8).every((entry) => entry.tip === 1 && entry.x === lane), `${label}: steady on the lane before the shot`);
          assert.ok(warn.every((entry) => entry.tip === 1 || entry.tip === 2), `${label}: never the rest sickle in the warning`);
          assert.ok(warn.some((entry) => entry.tip === 2), `${label}: it blinks`);
          // The climb: the sickle again, up 4 lines a frame, toward its flank edge.
          const after = log.slice(shots[0].n + 1).filter((entry) => entry.state !== 0);
          assert.ok(after.length > 0 && after.every((entry) => entry.tip === 0), `${label}: the sickle climbs out`);
          assert.ok(after.slice(1).every((entry, i) => entry.y === after[i].y - 4), `${label}: 4 lines a frame up`);
          assert.ok(after.slice(1).every((entry, i) => (side === 0 ? entry.x <= after[i].x : entry.x >= after[i].x)),
            `${label}: back toward its own side`);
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
            const expected = want.map(pick);
            const at = got.findIndex((entry, i) => entry !== expected[i]);
            assert.ok(at < 0 && got.length === expected.length,
              `${label} side ${side}: frame ${at} (of ${got.length} / ${expected.length}) is ${got[at]}, the model ${expected[at]}`);
            cases += 1;
          });
        }
      }
    }
  }
  assert.equal(cases, LEVELS.length * 3 * 3 * 3 * 2);
});

test("the plate: the first Spread hit deals one point and shows the deflect for three frames, never the streak; the second Spread hit kills", () => {
  for (const id of LEVELS) {
    const type = typeOf(id);
    const PHASE = phaseOf(type);
    const kit = kitOf(runOf(id).content);
    const typeIndex = runOf(id).content.types.findIndex((t) => t.name === NAME);
    // On the dive and on the climb (the sickle on screen, the deflect has its
    // three frames before any telegraph).
    const cases = [
      [PHASE.dive, (y) => y >= 24 && y <= DIVE_ROW - 16],
      [PHASE.exit, (y) => y >= 48],
    ];
    for (const [phase, rowOk] of cases) {
      for (const active of [SPREAD_CENTER, SPREAD_LEFT]) {
        const { memory } = machine({ id });
        const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === phase && rowOk(memory[L("light_y") + index]));
        const bonus = memory[L("_weapon_roles_spread_light_bonus")];
        assert.equal(bonus, 1, "the stock Spread bonus on a Light (weapon-roles.c): one Spread hit kills any other 2-HP Light");
        const first = shoot(memory, s, active);
        assert.deepEqual(kitHitDisposition(kit, { type: typeIndex, phase: phase - 1, hp: type.hp, spread: active & 0x70 }),
          { absorb: false, spread: 0, deflect: true }, `L${id} phase ${phase}: the model caps and deflects`);
        assert.equal(first.carry, false, "light_shot consumed the shot");
        assert.equal(first.spent, true, "the shot is spent");
        assert.equal(first.hp, type.hp - 1, `L${id} phase ${phase}: one point, not 1 + the bonus`);
        assert.equal(first.hits, first.before.hits + 1, "a hit stat (a capped hit is a hit)");
        assert.equal(first.flash, FLASH_PATTERN, "survived");
        const seen = reactions(memory, s, type, DEFLECT_FRAMES + 1);
        assert.deepEqual(seen.map((f) => f.tip), [4, 4, 4, 0], `L${id} phase ${phase}: three deflect frames, then the sickle`);
        assert.ok(seen.every((f) => !f.streak), `L${id} phase ${phase}: never the streak`);
        // The plate is gone: the next Spread hit is the stock Spread damage.
        assert.deepEqual(kitHitDisposition(kit, { type: typeIndex, phase: phase - 1, hp: type.hp - 1, spread: active & 0x70 }),
          { absorb: false, spread: active & 0x70 });
        const second = shoot(memory, s, active);
        assert.equal(second.hp, 0, "1 - (1 + the bonus): the kill");
        assert.equal(second.hits, second.before.hits + 1);
        assert.ok(second.state === 0 || second.state === 3, "dead (or its breakup deferred)");
      }
    }
  }
});

test("the plate: a basic hit at full HP is the stock hit (the streak, no deflect); a deflect meeting the warning shows the armed deflect (VS65-239)", () => {
  const id = 8;
  const type = typeOf(id);
  const PHASE = phaseOf(type);
  const kit = kitOf(runOf(id).content);
  {
    const { memory } = machine({ id });
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.dive && memory[L("light_y") + index] >= 24);
    assert.deepEqual(kitHitDisposition(kit, { type: 0, phase: PHASE.dive - 1, hp: type.hp, spread: 0 }), { absorb: false, spread: 0 });
    const shot = shoot(memory, s, BASIC);
    assert.equal(shot.hp, type.hp - 1, "one point");
    assert.equal(shot.hits, shot.before.hits + 1);
    const seen = reactions(memory, s, type, 4);
    assert.equal(seen.filter((f) => f.streak).length, 3, "the common three-frame streak");
    assert.ok(seen.every((f) => f.tip === 0), "no deflect frame: the plate is stripped by an ordinary hit");
  }
  // A Spread hit during the warning: VS65-239 (critic VS65-237 G2) the armed
  // deflect for the deflect's three frames (the warning's shape stays, the
  // plate flashes), never the deflect's rest pose, never the streak.
  for (const want of [1, 2]) {
    const { memory } = machine({ id, difficulty: 0 });
    const s = flyUntil(memory, (index) => memory[L("_light_burst_left") + index] === PHASE.warn &&
      memory[L("light_fire_timer") + index] >= 2 && tipState(memory, index, type.armed) === want);
    const shot = shoot(memory, s, SPREAD_CENTER);
    assert.equal(shot.hp, type.hp - 1, `from ${want}: capped`);
    const seen = reactions(memory, s, type, 4);
    assert.ok(seen.every((f) => !f.streak), `from ${want}: never the streak`);
    assert.deepEqual(seen.slice(0, 3).map((f) => f.tip), [5, 5, 5], `from ${want}: the armed deflect (${seen.map((f) => f.tip)})`);
    assert.ok(seen.slice(3).every((f) => f.tip === 1 || f.tip === 2), `from ${want}: then the warning (${seen.map((f) => f.tip)})`);
  }
  // A Spread hit on the dive's last frame: the warning starts on the next
  // tick - the deflect shows on its first frame (the sickle, timer 0), then
  // (VS65-239) the armed deflect for its other two, then the warning.
  {
    const { memory } = machine({ id, difficulty: 0 });
    let before = null;
    let s = -1;
    for (let n = 0; n < 200 && before === null; n += 1) {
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
    assert.ok(before !== null, "the hook started");
    assert.equal(before[L("_light_burst_left") + s], PHASE.dive, "diving on the frame before");
    const shot = shoot(before, s, SPREAD_CENTER);
    assert.equal(shot.hp, type.hp - 1, "capped");
    const seen = reactions(before, s, type, 6);
    assert.ok(seen.every((f) => !f.streak), "never the streak");
    assert.deepEqual(seen.slice(0, 3).map((f) => f.tip), [4, 5, 5], `the deflect, then the armed deflect (${seen.map((f) => f.tip)})`);
    assert.ok(seen.slice(3).every((f) => f.tip === 1 || f.tip === 2), "then the warning");
  }
});

test("kill: two basic hits, the second lethal; 25 points", () => {
  for (const id of LEVELS) {
    const type = typeOf(id);
    const { memory } = machine({ id });
    for (let n = 0; n < 30; n += 1) frame(memory);
    memory[L("light_slot")] = 0;
    for (let hit = 1; hit < type.hp; hit += 1) assert.equal(call(memory, L("_enemy_c_light_hit")).a, 0, `hit ${hit} survived`);
    assert.notEqual(call(memory, L("_enemy_c_light_hit")).a, 0, `hit ${type.hp} lethal`);
    memory[L("score_bcd_lo")] = 0;
    memory[L("score_bcd_hi")] = 0;
    call(memory, L("light_destroyed_score"));
    assert.equal(memory[L("score_bcd_lo")], 0x25, `level ${id}: the slot's 25 BCD`);
  }
});

test("the generator: lanes 88-160; a block frame needs a shield or the cap; one shield block type a run; a deflect needs its armed deflect", () => {
  const index = 3;
  const compiled = compileLevel(level(8, index), { hullAsset: defaultHullAsset(), file: "region-sever.json" });
  const binding = (type, lanes) => ({ type, level: 8, sector: 1, wave: index + 1,
    replaces: { archetype: "interceptor", path: "swoop-return" }, lanes });
  const compile = (types, bindings) => () => compileRegionContent({ file: "level-8", source: { level: 8, types, bindings } },
    8, new Map([[8, compiled]]));
  // Ten cells of dive column outside each lane: lanes 88-160 keep it on the
  // playfield (48-200).
  assert.doesNotThrow(compile([structuredClone(asset)], [binding(NAME, [88, 160])]));
  assert.throws(compile([structuredClone(asset)], [binding(NAME, [84, 156])]), /leaves the playfield/);
  assert.throws(compile([structuredClone(asset)], [binding(NAME, [96, 164])]), /leaves the playfield/);
  const uncapped = structuredClone(asset);
  delete uncapped.spreadCap;
  assert.throws(compile([uncapped], [binding(NAME, [96, 156])]), /needs a shield phase or spreadCap/);
  const noHit = structuredClone(asset);
  delete noHit.look.armed.deflect;                // VS65-239: the deflect that meets the warning shows it
  assert.throws(compile([noHit], [binding(NAME, [96, 156])]), /needs its armed deflect frame/);
  // A capped type without a block frame (the hit probe's): the cap, no deflect.
  const capOnly = structuredClone(asset);
  delete capOnly.look.block;
  assert.throws(compile([capOnly], [binding(NAME, [96, 156])]), /armed.deflect needs a deflect frame/);
  delete capOnly.look.armed.deflect;
  const plain = compile([capOnly], [binding(NAME, [96, 156])])();
  assert.equal(plain.summary.kit.verbs.cap, true);
  assert.equal(plain.summary.kit.verbs.block, false);
  assert.equal(plain.summary.kit.verbs.deflect, undefined);
  assert.match(plain.header.toString(), /#define KIT_HAS_DEFLECT 0/);
  // Beside a shield block type (the Shutter's L9): one guarded look, the
  // shield type's; two shield block types are refused.
  const shutter = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/shutter.json"), "utf8"));
  const both = compile([shutter, structuredClone(asset)], [binding("shutter", [148, 100])])();
  assert.deepEqual([both.summary.kit.verbs.deflect, both.summary.kit.verbs.guard], [true, true]);
  assert.match(both.tips.toString(), /KIT_BLOCK_LOOK = \$C0/);
  const second = structuredClone(shutter);
  second.name = "shutter-two";
  assert.throws(compile([shutter, second], [binding("shutter", [148, 100])]), /one shield block type a run/);
});

test("run absent or disarmed: the wave is the level's own (stock record, path, count); the hit site keeps its stock bytes", () => {
  for (const options of [{ run: false }, { armed: false }]) {
    const { memory, installed } = machine(options);
    assert.equal(installed.window, 0, "INSTALL never entered the window");
    assert.equal(memory[L("region_hook_count")], 0);
    assert.equal(memory[L("_light_wave_archetype")], INTERCEPTOR_RECORD, "the Interceptor record");
    assert.notEqual(memory[L("_m3_armed_path")], 0xff, "its path");
    assert.equal(memory[L("_light_wave_remaining")], 4, "its four members");
    frame(memory);
    assert.equal(slot(memory, "_light_archetype"), INTERCEPTOR_RECORD, "a stock Interceptor");
    const site = memory[L("region_site_hit")] | (memory[L("region_site_hit") + 1] << 8);
    assert.equal(site, 0x5aa0, "light_shot's stock JSR WEAPON_ROLES_LIGHT_HIT");
  }
});

test("the Sever's measured cycles on the harness: the tick per phase and the hit (light_shot entry to RTS)", () => {
  const costs = {};
  for (const id of LEVELS) {
    const type = typeOf(id);
    const name = Object.fromEntries(Object.entries(type.phaseIndex).map(([phase, index]) => [index + 1, phase]));
    for (const difficulty of [0, 2]) {
      const { memory } = machine({ id, difficulty });
      for (let n = 0; n < 140; n += 1) {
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
  // The hit: a stock Interceptor's basic hit that it survives (run absent;
  // its Spread hit kills it, the breakup's cost) against the Sever's basic
  // hit and its capped Spread hit, both survived.
  const hit = (run, active) => {
    const { memory } = machine({ run });
    for (let n = 0; n < 200; n += 1) {
      frame(memory);
      if (slot(memory, "light_state") !== 0 && slot(memory, "light_y") >= 32) return shoot(memory, 0, active).cycles;
    }
    return assert.fail("no Light on screen");
  };
  const hits = { stockBasic: hit(false, BASIC), stockSpread: hit(false, SPREAD_CENTER),
    basic: hit(true, BASIC), capped: hit(true, SPREAD_CENTER) };
  hits.basicDelta = hits.basic - hits.stockBasic;
  hits.cappedDelta = hits.capped - hits.stockBasic;
  if (process.env.VS65_SEVER_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_SEVER_COST_REPORT, `${JSON.stringify({
      method: "MEASURED on the 6502 harness, no DMA: _asm_m3_tick entry-through-RTS for a Sever slot, worst per phase over its bound levels, ROOKIE and ACE; light_shot entry-through-RTS for one hit",
      tick: costs, hit: hits,
    }, null, 2)}\n`);
  }
  // The kit bound of the other types (tests/region-lockbolt.test.mjs): 860;
  // VS65-239: a Sever tick that writes a telegraph also refreshes the quad
  // (KIT_HAS_SINK, ~345 MEASURED: warn 838 -> 1,184), so its telegraph phases get 1,220.
  for (const phase of ["dive", "warn", "fire", "exit"]) {
    assert.ok(costs[phase] > 0 && costs[phase] < (phase === "warn" || phase === "fire" ? 1220 : 860), `${phase}: ${costs[phase]} cycles`);
  }
  // The hit hook's bound (tests/region-hit-hook.test.mjs): at most ~200 over the stock hit.
  assert.ok(hits.basicDelta <= 200 && hits.cappedDelta <= 200, JSON.stringify(hits));
});
