// VS65-242: the 6502 harness the region-type tests share for a type that is
// not bound yet - its test-only candidate runs (assets/regions/candidates.json
// -> build/region-run-candidate-l<N>.bin, bytes in
// build/region-run-candidates.json) flown through the real Light kernel,
// light_shot and the Director. VS65-250: or, once bound, its level's shipped
// run (the Harpoon, the Rail Jack and the Sledge). The machinery is the Sever's (VS65-235,
// tests/region-sever.test.mjs at 6cca686), parameterised by type and level.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Nmos6502, nmos6502Flags } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";
import {
  compileLevel, defaultHullAsset, LEVEL_CORE_ADDRESS, LEVEL_GEOMETRY_ADDRESS, LEVEL_PAYLOAD_ADDRESS,
} from "../scripts/level-compiler.mjs";
import { model } from "../scripts/friend-foe-colours.mjs";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const build = (name) => path.join(root, "build", name);
export function readLabels(file) {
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
export const L = (name) => {
  const address = labels.get(name);
  assert.ok(Number.isInteger(address), `missing label ${name}`);
  return address;
};

export const manifest = JSON.parse(fs.readFileSync(build("manifest.json"), "utf8"));
export const candidateRuns = JSON.parse(fs.readFileSync(build("region-run-candidates.json"), "utf8"));
export const candidates = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/candidates.json"), "utf8")).candidates;
export const shippedBindings = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/bindings.json"), "utf8")).bindings;
export const typeAsset = (name) => JSON.parse(fs.readFileSync(path.join(root, `assets/regions/types/${name}.json`), "utf8"));
export const shippedRunOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
// VS65-250 (owner decision 2026-12-10): a bound type flies its level's shipped
// run (build/region-run-l<N>.bin); a level with a candidate still flies the
// test-only candidate run.
const candidateRunOf = (level) => candidateRuns.runs.find((run) => run.level === level);
export const runOf = (level) => candidateRunOf(level) ?? shippedRunOf(level);
export const runImage = (level) => fs.readFileSync(build(candidateRunOf(level)
  ? `region-run-candidate-l${level}.bin` : `region-run-l${level}.bin`));
export const runLabels = (level) => readLabels(candidateRunOf(level)
  ? `region-run-candidate-l${level}.lbl` : `region-run-l${level}.lbl`);
export const typeOf = (level, name) => runOf(level).content.types.find((type) => type.name === name);
export const bindingIndexOf = (level, name) => runOf(level).content.bindings.findIndex((binding) => binding.type === name);
export const bindingOf = (level, name) => runOf(level).content.bindings[bindingIndexOf(level, name)];

export const WINDOW = 0x0c00;
const WINDOW_END = 0x1180;
export const WINDOW_PAYLOAD = 0x117d - WINDOW;
const ARM = 0x0c04;
const ARMED_BYTE = 0xa5;
export const LOOKS = 0x0c08;
const L2_VALID = 0x86b3;
const LEVEL_ID = 0xa603;
const WAVE_CURSOR = 0x80f7;
const PAIR0 = 0x4400 + 120 * 8;
const FN_INSTALL = 1;
export const PULSE = 1;
export const INTERCEPTOR_RECORD = 24;
const LIGHT_POOL = [5, 6, 7, 8].map((slot) => 0x5400 + slot);
export const STATS_HITS = 0xae;             // src/hybrid/level-summary-abi.inc
export const FLASH_PATTERN = 0x70;          // light-kernel.s LIGHT_FLASH_PATTERN
const SHOT = 0;                             // the PairShot slot the tests fire from
export const BASIC = 0x01;                  // FIGHTER_PROJECTILE_PLAYER_FIGHTER
export const SPREAD_CENTER = 0x11;          // ... | FIGHTER_PROJECTILE_SPREAD_CENTER
export const X_FIRST = 48;
export const X_LAST = 200;

export function call(memory, address, { a = 0, x = 0, y = 0 } = {}) {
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
export function level(id, index) {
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

// The fighter phase with L2 valid, the level's candidate run read and armed
// (or not), INSTALL asked as the loader asks it, the Director opened on the
// sector and the cursor put on the type's candidate wave.
export function machine({ id, name, run = true, armed = true, difficulty = 1, image = runImage(id), playerX = 118,
  playerY = 200, contact = true }) {
  const index = bindingOf(id, name).index;
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(id, index), { hullAsset: defaultHullAsset(), file: `region-${name}.json` }).pages;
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
  memory[L("player_y")] = playerY;
  // contact false: the ship is DYING (light-kernel.s: an odd lifecycle skips
  // the contact test), so a dive through its rows does not hit it.
  if (!contact) memory[L("PLAYER_LIFECYCLE")] = 1;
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

// One frame; `deny` spends the frame's token before the Lights tick;
// `player(n)` moves the ship's column first.
export function frame(memory, { deny = false } = {}) {
  memory[L("frame_counter")] = (memory[L("frame_counter")] + 1) & 0xff;
  if (deny) {
    memory[L("_light_token_frame")] = memory[L("frame_counter")];
    memory[L("_light_token")] = 0;
  }
  return call(memory, L("light_update"));
}
export const slot = (memory, name, index = 0) => memory[L(name) + index];
export const live = (memory) => [0, 1, 2, 3].filter((index) => memory[L("light_state") + index] !== 0);
const pool = (memory) => LIGHT_POOL.map((address) => memory[address]);
// The telegraph's cell (both glyphs, all eight rows) of the slot's pair: 0
// the look, 1 armed, 2 the pulse frame, 3 the hit frame; VS65-250: 6 the
// lock frame; VS65-251: 7 the rest look's hit frame, 8 the lock's.
export const tipState = (memory, index, armed) => {
  const k = (memory[L("_light_code") + index] & 7) >> 1;
  const at = PAIR0 + 16 * k + armed.fromRow;
  const bytes = [...memory.subarray(at, at + armed.rows), ...memory.subarray(at + 8, at + 8 + armed.rows)];
  const same = (cell) => Array.isArray(cell) && bytes.every((byte, i) => byte === cell[i]);
  if (same(armed.base)) return 0;
  if (same(armed.pulse)) return 2;
  if (same(armed.hit)) return 3;
  if (same(armed.lock)) return 6;
  if (same(armed.restHit)) return 7;
  if (same(armed.lockHit)) return 8;
  assert.deepEqual(bytes, armed.armed, "the telegraph is one of the type's cells");
  return 1;
};

// Fly the claimed wave to its end; per member, one entry per tick from its
// admission: column, row, phase, liveness, telegraph, shot. `player(n)`, when
// given, sets the ship's column before frame n.
export function flyWave(memory, type, { denyAt = () => false, player = null } = {}) {
  const members = [];
  const bySlot = new Map();
  let maxLive = 0;
  for (let n = 0; n < 900 && memory[L("_light_wave_lock")] !== 0; n += 1) {
    if (player !== null) memory[L("player_x")] = player(n);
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
          frames: [], denied: [], players: [] };
        members.push(member);
        bySlot.set(s, member);
      }
      const member = bySlot.get(s);
      if (member === undefined || (!was.includes(s) && member.start !== n)) continue;
      member.denied.push(denied);
      member.players.push(memory[L("player_x")]);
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
export function flyUntil(memory, until, limit = 400) {
  for (let n = 0; n < limit; n += 1) {
    frame(memory);
    for (let s = 0; s < 4; s += 1) {
      const state = memory[L("light_state") + s];
      if (state !== 0 && state < 3 && memory[L("_light_archetype") + s] === 0 && until(s)) return s;
    }
  }
  return assert.fail("the wanted slot state never came");
}

// One player PairShot from slot SHOT, aimed into the Light's cell, through
// the kernel's light_shot (the frame's PairShot scan calls it per shot).
export function shoot(memory, s, active) {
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
export function reactions(memory, s, type, count) {
  const seen = [];
  for (let n = 0; n < count; n += 1) {
    frame(memory);
    seen.push({ tip: tipState(memory, s, type.armed), streak: (memory[L("light_flash") + s] & 0x80) !== 0,
      phase: memory[L("_light_burst_left") + s] });
  }
  return seen;
}

// The look's 2-bit pixels (. 0, W 1, S 2, R 3 as the level compiler packs them).
export const pixels = (look) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap((row) => [look[row], look[8 + row]]
  .flatMap((byte) => [6, 4, 2, 0].map((shift) => (byte >> shift) & 3)));
export const phaseOf = (type) => Object.fromEntries(Object.entries(type.phaseIndex).map(([name, index]) => [name, index + 1]));
export const kitOf = (summary) => ({
  types: summary.types.map((type) => ({ ...type, scoreBcd: Number.parseInt(String(type.score), 16) })),
  phases: summary.phases, bindings: summary.bindings, diffArgs: summary.diffArgs,
});
export const lit = (bytes) => pixels(bytes).map(Boolean);
export const pixelDiff = (a, b) => a.filter((pixel, i) => pixel !== b[i]).length;
// The friend/foe model's measure (1 - shared / lit pixels of two rest looks)
// against every Light of `levels`: the smallest per level.
// VS65-250: `self` - a bound type's own frames are in its level's model; they
// are left out.
export function shapeDistances(restLook, levels, self = null) {
  const rest = lit(restLook);
  const shape = (a, b) => {
    const union = a.filter((v, k) => v || b[k]).length;
    const inter = a.filter((v, k) => v && b[k]).length;
    return Math.round(100 * (1 - inter / union));
  };
  const state = model();
  return levels.map((id) => {
    const others = state.levels.find((entry) => entry.id === id).enemies
      .filter((e) => (e.kind === "light" || e.kind === "region") && !e.name.includes("armed") && !e.name.endsWith("impact") &&
        (self === null || !e.name.startsWith(`${self} `)));
    return { id, count: others.length,
      values: others.map((other) => ({ name: other.name, value: shape(rest, other.pixels.flat().map(Boolean)) })) };
  });
}

// The candidate's survived hits while armed (the VS65-194/198 rule, VS65-237's
// lesson: a hit must not erase the warning): shot on a warning frame showing
// `want` (1 armed, 2 pulse), the next frames show the hit frame once and then
// the warning again - never the rest look, never the kernel's streak.
export function hitWhileArmed(memory, s, type) {
  const shot = shoot(memory, s, BASIC);
  const seen = reactions(memory, s, type, 4);
  return { shot, seen };
}

// The tick's cost per phase: _asm_m3_tick entry-through-RTS for the region
// slot, worst over the given machines' flights.
export function tickCosts(machines, frames) {
  const costs = {};
  for (const { memory, names } of machines) {
    for (let n = 0; n < frames; n += 1) {
      frame(memory);
      for (let s = 0; s < 4; s += 1) {
        if (slot(memory, "light_state", s) === 0 || slot(memory, "_light_archetype", s) !== 0) continue;
        const phase = names[slot(memory, "_light_burst_left", s)] ?? "admission";
        const copy = memory.slice();
        copy[L("light_slot")] = s;
        const cycles = call(copy, L("_asm_m3_tick")).cycles;
        costs[phase] = Math.max(costs[phase] ?? 0, cycles);
      }
    }
  }
  return costs;
}
