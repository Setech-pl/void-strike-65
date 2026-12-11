// VS65-169 (campaign enemies v2 T1, docs/plans/campaign-enemies-v2.md §5): the
// region phase kit (src/c/region-kit.c, src/hybrid/region-kit.s,
// scripts/region-content.mjs).
//
//   * the Lockbolt as kit data flies VS65-167's hand-written flight: the
//     script, run through the kit's reference model, matches a port of
//     VS65-167's src/c/region-lockbolt.c on every binding, flank and
//     difficulty under any token pattern;
//   * the 6502 run matches the reference model frame for frame (column, row,
//     liveness, telegraph, shot) for both members of the bound wave of each of
//     levels 1-3's runs (VS65-174: one run per level) on all difficulties,
//     with the token free and starved;
//   * the test-only kit probe run (assets/regions/kit-probe.json, two types,
//     every verb including the optional player target and bottom exit)
//     matches the model the same way;
//   * a run compiles the optional verbs only when a script uses them;
//   * the generator refuses scripts the kit cannot fly safely, and a level's
//     run takes only that level's bindings and the types they name (VS65-174).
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
import { compileRegionContent, loadLevelContent, simulateKitFlight, tuneType } from "../scripts/region-content.mjs";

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
// VS65-174: levels 1-3's runs, the Lockbolt's - one binding each.
// VS65-185 (owner decision 2026-12-04): no Lockbolt on L1; levels 2-3's.
// VS65-195 (T5): the Scuttle joins L3's run (its reveal) and is L4's and L6's
// only type; the Lockbolt keeps L3's first binding (look $C0). VS65-204 (T6):
// the Spire joins L4's run (its reveal, after the Scuttle) and leads L5's and
// L7's, where the Lockbolt recurs (look $C1). VS65-212 (T7): the Shutter
// joins L5's run (its reveal, after the Spire); its L6 and L9 recurrences are
// not bound (the gauntlet's P7 step, VS65-212 report).
const LOCKBOLT_LEVELS = [2, 3];
// VS65-221 (T8): the Bracket's reveal on L6 (after the Scuttle; the
// Shutter's L6 recurrence dropped, owner decision 2026-12-08 ~09:05) and its
// recurrence on L8 (alone). VS65-227 (owner decision 2026-12-08 ~23:00, 1):
// the Bracket on L6 only; L8's run is empty again. VS65-230 (owner decision
// 2026-12-09 ~07:50): the Barb Mine on L7 (after the Spire and the Lockbolt)
// and L10 (alone).
const KIT_LEVELS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; // VS65-236: the Sever on L8 and L11; VS65-250: the Sledge on L12
const SHUTTER_LEVELS = [5]; // VS65-213: the L6 and L9 recurrences; VS65-221: not L6; VS65-250: not L9
// VS65-250 (owner decision 2026-12-10): the Harpoon on L9 (the player's
// column and the lock), the Sledge on L12 (the entry row).
const HARPOON_LEVELS = [9];
const SLEDGE_LEVELS = [12];
const BRACKET_LEVELS = [6]; // VS65-221: the player-relative stop; VS65-227: L6 only
const SEVER_LEVELS = [8, 11]; // VS65-236: the hit disposition's cap and the deflect, no shield
const runOf = (level) => manifest.regionRuns.runs.find((run) => run.level === level);
const kitRuns = LOCKBOLT_LEVELS.map(runOf);
const allKitRuns = KIT_LEVELS.map(runOf);
const probeSummary = JSON.parse(fs.readFileSync(build("region-run-kit-probe.json"), "utf8"));

const WINDOW = 0x0c00;
const WINDOW_END = 0x1180;
const WINDOW_BYTES = 0x117d - WINDOW;
const ARM = 0x0c04;
const ARMED_BYTE = 0xa5;
const L2_VALID = 0x86b3;
const LEVEL_ID = 0xa603;
const WAVE_CURSOR = 0x80f7;
const PAIR0 = 0x4400 + 120 * 8;
const FN_INSTALL = 1;
const LIGHT_POOL = [5, 6, 7, 8].map((slot) => 0x5400 + slot);

// The kit as the model sees it: the summary's tables (= the run's bytes).
const kitOf = (summary) => ({
  types: summary.types.map((type) => ({ ...type, scoreBcd: Number.parseInt(String(type.score), 16) })),
  phases: summary.phases, bindings: summary.bindings, diffArgs: summary.diffArgs,
});

function call(memory, address, { a = 0, x = 0, y = 0 } = {}) {
  const cpu = new Nmos6502(memory);
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  Object.assign(cpu, { pc: address, a, x, y });
  for (let steps = 0; steps < 2_000_000 && cpu.pc !== stop; steps += 1) cpu.step();
  assert.equal(cpu.pc, stop, `$${address.toString(16)} did not return`);
  return { a: cpu.a, cycles: cpu.cycles };
}

// A one-sector level whose WaveDef `index` is a four-member Interceptor wave
// (level 2's hunters on swoop-return); the waves before it sit at row 32 and
// are never armed (the cursor is put on `index`). The claim replaces the
// record, look, count and path, so the stock wave's kind does not matter.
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

function machine({ run, id, index, difficulty = 1, playerX = 60, contact = true }) {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = difficulty;
  const pages = compileLevel(level(id, index), { hullAsset: defaultHullAsset(), file: "region-kit.json" }).pages;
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
  // VS65-250: contact false - the ship is DYING (an odd lifecycle skips the
  // kernel's contact test), so a type that dives through its rows (the
  // Harpoon, which tracks its column) is not killed by the contact.
  if (!contact) memory[L("PLAYER_LIFECYCLE")] = 1;
  memory.set(run, WINDOW);
  memory[ARM] = ARMED_BYTE;
  call(memory, L("region_run_call"), { x: FN_INSTALL });
  call(memory, L("director_init"));
  memory[WAVE_CURSOR] = index;
  call(memory, L("_director_c_try_event"));
  return memory;
}

// One frame; `deny` spends the frame's token before the Lights tick.
function frame(memory, { deny = false } = {}) {
  memory[L("frame_counter")] = (memory[L("frame_counter")] + 1) & 0xff;
  if (deny) {
    memory[L("_light_token_frame")] = memory[L("frame_counter")];
    memory[L("_light_token")] = 0;
  }
  call(memory, L("light_update"));
}

// The telegraph's tip state on the slot's pair: 0 the look, 1 armed, and
// (VS65-198, a type with armed frames) 2 the pulse frame, 3 the hit frame;
// VS65-250: 6 the lock frame.
const tipOn = (memory, slotIndex, armed) => {
  const k = (memory[L("_light_code") + slotIndex] & 7) >> 1;
  const at = PAIR0 + 16 * k + armed.fromRow;
  const bytes = [...memory.subarray(at, at + armed.rows), ...memory.subarray(at + 8, at + 8 + armed.rows)];
  const same = (cell) => Array.isArray(cell) && bytes.every((byte, i) => byte === cell[i]);
  if (same(armed.base)) return 0;
  if (same(armed.pulse)) return 2;
  if (same(armed.hit)) return 3;
  if (same(armed.lock)) return 6;
  assert.deepEqual(bytes, armed.armed, "the telegraph is one of the type's cells");
  return 1;
};

// Fly one claimed wave to its end on the 6502; per member, one entry per tick
// from its admission: column, row, liveness, telegraph, shot.
function flyWave(memory, type, denyAt = () => false) {
  const members = [];
  const bySlot = new Map();
  for (let n = 0; n < 900 && memory[L("_light_wave_lock")] !== 0; n += 1) {
    const before = LIGHT_POOL.map((address) => memory[address]);
    const live = [0, 1, 2, 3].filter((s) => memory[L("light_state") + s] !== 0);
    const denied = denyAt(n);
    frame(memory, { deny: denied });
    const fired = LIGHT_POOL.map((address) => memory[address]).filter((value, i) => before[i] === 0 && value !== 0)
      .map((value) => value >> 3);
    for (let s = 0; s < 4; s += 1) {
      const state = memory[L("light_state") + s];
      const record = memory[L("_light_archetype") + s];
      if (!live.includes(s) && state !== 0 && record === 0) {
        const member = { slot: s, start: n, hp: memory[L("_light_hp") + s], score: memory[L("region_light_score") + s],
          frames: [], denied: [] };
        members.push(member);
        bySlot.set(s, member);
      }
      const member = bySlot.get(s);
      if (member === undefined || (!live.includes(s) && member.start !== n)) continue;
      member.denied.push(denied);
      member.frames.push({ x: memory[L("light_x") + s], y: memory[L("light_y") + s], state: state === 0 ? 0 : 1,
        tip: state === 0 ? member.frames.at(-1)?.tip ?? 0 : tipOn(memory, s, type.armed), fire: fired.length === 0 ? 0 : fired[0],
        shots: fired.length });
      if (state === 0) bySlot.delete(s);
    }
  }
  assert.equal(memory[L("_light_wave_lock")], 0, "the wave finished");
  return members;
}

function compareWave({ summary, runFile, binding, difficulty, playerX = 60, denyAt = () => false, label }) {
  const kit = kitOf(summary);
  const bound = summary.bindings[binding];
  const type = kit.types[bound.typeIndex];
  // VS65-250: a contact-only type (no fire phase: the Harpoon, the Sledge)
  // flies without the kernel's contact test - the model has none.
  const contactOnly = !kit.phases.slice(type.first, type.first + type.phaseCount).some((phase) => (phase.end & 0x07) === 3);
  const memory = machine({ run: fs.readFileSync(build(runFile)), id: bound.level, index: bound.index, difficulty, playerX,
    contact: !contactOnly });
  assert.equal(memory[L("_light_wave_look")], type.lookKey, `${label}: the type's look`);
  assert.equal(memory[L("_light_wave_remaining")], type.count, `${label}: the type's members`);
  assert.equal(memory[L("_light_wave_spacing_frames")], type.spacing, `${label}: the type's spacing`);
  const members = flyWave(memory, type, denyAt);
  assert.equal(members.length, type.count, `${label}: every member flew`);
  let shots = 0;
  members.forEach((member, index) => {
    const side = index & 1;
    assert.equal(member.hp, type.hp, `${label} member ${index}: HP on the admission tick`);
    assert.equal(member.score, type.scoreBcd, `${label} member ${index}: score`);
    const model = simulateKitFlight(kit, { type: bound.typeIndex, binding, side, difficulty,
      token: (n) => !member.denied[n], player: () => playerX });
    const pick = (entry) => `x${entry.x} y${entry.y} live${entry.state} tip${entry.tip} fire${entry.fire}`;
    const got = member.frames.map(pick);
    const want = model.map(pick);
    const at = got.findIndex((entry, i) => entry !== want[i]);
    assert.ok(at < 0 && got.length === want.length,
      `${label} member ${index}: frame ${at} (of ${got.length} / ${want.length}) is ${got[at]}, the model ${want[at]}`);
    assert.ok(member.frames.every((entry) => entry.shots <= 1), `${label}: one shot at most a frame`);
    shots += member.frames.reduce((sum, entry) => sum + entry.shots, 0);
  });
  return { members, shots };
}

// VS65-167's src/c/region-lockbolt.c, ported line for line (its tuning from
// VS65-167's region-1.json): the flight the kit's Lockbolt script must keep.
// VS65-178 (gauntlet round 1, P2): the recoil is 20 frames (was 12), the one
// change to the flight; lanes come from the bindings.
function vs65167Lockbolt({ lanes, side, difficulty, token, recoil = 20, pulse = false }) {
  const WARN = [48, 40, 32];
  const RECOIL = recoil; // VS65-178: 20; VS65-181: L1 tunes it to 12
  let lane = lanes[side];
  let x = side === 0 ? lane - 32 : lane + 32;
  let y = 0;
  let phase = 1;
  let timer = 0;
  let tip = 0;
  const log = [{ x, y, tip, fire: 0, state: 1 }];
  const step = () => { if (x < lane) x += 4; else if (x !== lane) x -= 4; };
  for (let n = 1; n < 255; n += 1) {
    let fire = 0;
    lane = lanes[side];
    timer = (timer + 1) & 0xff;
    if (phase === 1) {
      y += y < 40 ? 3 : 1;
      if (y >= 64) y = 64;
      if ((timer & 3) === 0) step();
      if (y === 64 && x === lane) { phase = 2; timer = WARN[difficulty]; }
    } else if (phase === 2) {
      timer = (timer - 2) & 0xff;
      tip = 1;
      if (timer === 0) phase = 3;
      else if (timer >= 8) tip = (timer >> 2) & 1 || (pulse ? 2 : 0); // VS65-208: the pulse frame
    } else if (phase === 3) {
      if (token(n)) fire = 2;
      if (fire !== 0 || timer >= 16) { tip = 0; phase = 4; timer = 0; }
    } else if (phase === 4) {
      if (timer >= RECOIL) phase = 5;
    } else {
      if (y < 26) { log.push({ x, y, tip, fire, state: 0 }); return log; }
      y -= 2;
      if ((timer & 1) !== 0) { lane = side === 0 ? 48 : 200; step(); }
    }
    log.push({ x, y, tip, fire, state: 1 });
  }
  return log;
}

test("the Lockbolt script flies VS65-167's hand-written flight under any token pattern", () => {
  let cases = 0;
  for (const run of kitRuns) {
    const kit = kitOf(run.content);
    const lockbolts = kit.bindings.filter((bound) => bound.type === "lockbolt");
    assert.equal(lockbolts.length, 1, `level ${run.level}: one Lockbolt binding`);
    const binding = kit.bindings.indexOf(lockbolts[0]);
    assert.equal(binding, 0, `level ${run.level}: the Lockbolt's binding is the run's first`);
    const typeIndex = lockbolts[0].typeIndex;
    assert.equal(typeIndex, 0, `level ${run.level}: the Lockbolt is type 0 (look $C0)`);
    for (const side of [0, 1]) {
      for (let difficulty = 0; difficulty < 3; difficulty += 1) {
        for (let seed = 0; seed < 24; seed += 1) {
          let state = seed * 7919 + 13;
          const random = () => ((state = (state * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
          const p = seed === 0 ? 1 : seed === 1 ? 0 : random();
          const tokens = Array.from({ length: 256 }, () => random() < p);
          const token = (n) => tokens[n];
          const recoil = run.content.phases[run.content.types[typeIndex].phaseIndex.recoil].arg;
          const pulse = Boolean(run.content.types[typeIndex].armed.pulse);
          const old = vs65167Lockbolt({ lanes: kit.bindings[binding].lanes, side, difficulty, token, recoil, pulse });
          const now = simulateKitFlight(kit, { type: typeIndex, binding, side, difficulty, token });
          const pick = (e) => `${e.x},${e.y},${e.tip},${e.fire},${e.state}`;
          assert.deepEqual(now.map(pick), old.map(pick), `binding ${binding} side ${side} difficulty ${difficulty} seed ${seed}`);
          cases += 1;
        }
      }
    }
  }
  assert.equal(cases, 288); // VS65-185: two runs (L2, L3) x 2 sides x 3 difficulties x 24 seeds
  // VS65-178: recoil +8 (142). VS65-181's L1 tune (recoil 12, 134) left with
  // the L1 binding (VS65-185). VS65-198 (play tester VS65-197 F8): recoil
  // 20 -> 28, +8 (150).
  for (const run of kitRuns) {
    assert.equal(run.content.types[0].longestLifeFrames, 150, `level ${run.level}: the token refused for the whole wait`);
  }
});

// VS65-195: every binding of every shipped run - the Lockbolt's (L2, L3) and
// the Scuttle's (L3, L4, L6). VS65-204: the Spire's (L4, L5, L7) and the
// Lockbolt's recurrences (L5, L7); VS65-208: L7 only.
test("every shipped run: each bound type on the 6502 matches the model, every level and difficulty", () => {
  let waves = 0;
  for (const run of allKitRuns) {
    for (const [binding, bound] of run.content.bindings.entries()) {
      assert.equal(bound.level, run.level);
      // One shot per fire phase per member with the token free (VS65-204:
      // the Spire has two fire phases, the Lockbolt and the Scuttle one).
      const type = run.content.types[bound.typeIndex];
      const fires = run.content.phases.slice(type.first, type.first + type.phaseCount)
        .filter((phase) => (phase.end & 0x07) === 3).length;
      for (let difficulty = 0; difficulty < 3; difficulty += 1) {
        const { shots } = compareWave({ summary: run.content, runFile: `region-run-l${run.level}.bin`, binding,
          difficulty, label: `L${run.level} ${bound.type} d${difficulty}` });
        assert.equal(shots, type.count * fires, "one shot per fire phase per member with the token free");
        waves += 1;
      }
    }
  }
  assert.equal(waves, 54, "eighteen bindings x three difficulties"); // VS65-250: the Harpoon on L9 (for the Shutter), the Rail Jack on L10, the Sledge on L12. VS65-236: the Sever on L8 and L11. VS65-230: the Barb Mine on L7 and L10. VS65-208: no Lockbolt on L5; VS65-212: the Shutter on L5; VS65-213: and on L6, L9; VS65-221: the Bracket on L6 (for the Shutter) and L8; VS65-227: not L8
});

test("levels 1-3's runs: a starved token delays the bolt, a whole wait without one cancels it", () => {
  // Every token through both members' fire waits spent before the Lights
  // tick: no bolt.
  // (Admission takes a token too: the second member is admitted at 160.)
  const { shots } = compareWave({ summary: kitRuns[0].content, runFile: "region-run-l2.bin", binding: 0, difficulty: 2,
    label: "starved", denyAt: (n) => (n >= 30 && n < 150) || (n >= 200 && n < 300) });
  assert.equal(shots, 0, "no token through either fire wait: no shot");
  // L3 ROOKIE (L1's run is empty since VS65-185): two denied frames at the
  // first member's fire opening delay its bolt, and the second member's whole
  // wait is denied. The model names the opening frame (L1's was 85).
  const LATE_FIRE_FRAME = simulateKitFlight(kitOf(kitRuns[1].content),
    { type: 0, binding: 0, side: 0, difficulty: 0, token: () => true }).findIndex((entry) => entry.fire !== 0);
  assert.ok(LATE_FIRE_FRAME > 0 && LATE_FIRE_FRAME < 199, `the first bolt at frame ${LATE_FIRE_FRAME}`);
  const partial = compareWave({ summary: kitRuns[1].content, runFile: "region-run-l3.bin", binding: 0, difficulty: 0,
    label: "late", denyAt: (n) => (n >= LATE_FIRE_FRAME - 1 && n < LATE_FIRE_FRAME + 1) || (n >= 200 && n < 300) });
  assert.equal(partial.shots, 1, "the first member fires late, the second never");
});

test("the kit probe (two types, every verb) matches the model on the 6502", () => {
  assert.deepEqual(probeSummary.kit.verbs,
    { player: true, stop: false, bottom: true, frames: false, hit: false, shield: false, cap: false, block: false });
  for (let binding = 0; binding < probeSummary.bindings.length; binding += 1) {
    for (let difficulty = 0; difficulty < 3; difficulty += 1) {
      for (const playerX of [60, 180]) {
        const { shots } = compareWave({ summary: probeSummary, runFile: "region-run-kit-probe.bin", binding, difficulty,
          playerX, label: `probe ${binding} d${difficulty} p${playerX}` });
        assert.equal(shots, 2);
      }
    }
  }
  // What the verbs do (the 6502 matched these flights above): the dart
  // follows the player's column (player_x 48-200; VS65-242: clamped above), dives out of
  // the bottom; the sweeper holds on its flank's edge and climbs out.
  const kit = kitOf(probeSummary);
  for (const [playerX, column] of [[180, 184], [48, 52]]) {
    const dart = simulateKitFlight(kit, { type: 0, binding: 0, side: 0, difficulty: 1, player: () => playerX });
    assert.equal(dart.find((entry) => entry.fire !== 0).x, column, `the dart fires from the player's column ${column}`);
    assert.ok(dart.at(-2).y >= 200 && dart.at(-1).state === 0, "out of the bottom");
  }
  for (const side of [0, 1]) {
    const sweeper = simulateKitFlight(kit, { type: 1, binding: 1, side, difficulty: 0 });
    assert.equal(sweeper.find((entry) => entry.fire !== 0).x, side === 0 ? 48 : 200, "on its flank's edge");
    assert.equal(sweeper.find((entry) => entry.fire !== 0).y, 48, "at the hold row");
    assert.ok(sweeper.at(-2).y < 26 && sweeper.at(-1).state === 0, "out of the top");
  }
});

test("a run compiles only the verbs its scripts use; the run fits its window", () => {
  for (const run of allKitRuns) {
    // VS65-198: the armed frames (pulse, hit) only where a type has them - the
    // Scuttle's runs (L3, L4, L6); L2's C is the Lockbolt-only kit.
    // VS65-212: the Shutter's run (L5) has a shield phase - the hit
    // disposition (VS65-202) - and no cap.
    const framed = run.content.types.filter((type) => type.armed.pulse).length;
    const shield = SHUTTER_LEVELS.includes(run.level);
    // VS65-216: the Shutter's block frame comes with its shield.
    // VS65-221: the Bracket's runs (L6; VS65-227: not L8) compile the stop, which samples
    // the player's column at admission - the only runs that read player_x.
    const stop = BRACKET_LEVELS.includes(run.level);
    // VS65-236: the Sever's runs (L8, L11) compile the hit disposition with the
    // cap (no shield) and its deflect frame - the only runs with KIT_HAS_DEFLECT.
    const sever = SEVER_LEVELS.includes(run.level);
    // VS65-250: the Harpoon's run (L9) the player's column and the lock; the
    // Sledge's (L12) the entry row.
    const player = HARPOON_LEVELS.includes(run.level);
    const entryRow = SLEDGE_LEVELS.includes(run.level);
    assert.deepEqual(run.content.kit.verbs, sever
      ? { player: false, stop, bottom: false, frames: true, hit: true, shield: false, cap: true, block: true, deflect: true, guard: false, sink: true }
      : { player, stop, bottom: false, frames: framed > 0, hit: shield, shield, cap: false, block: shield,
        ...(player ? { lock: true, restHit: true } : {}), ...(entryRow ? { entryRow: true } : {}) }); // VS65-251: the Harpoon's rest and lock hit frames
    const c = fs.readFileSync(build(`region-l${run.level}-kit-c.s`), "utf8");
    if (stop || player) assert.match(c, /_player_x/, `the stop's sample or the player's column in level ${run.level}'s run`);
    else assert.doesNotMatch(c, /_player_x/, `no player target in level ${run.level}'s run`);
    assert.ok(run.payloadBytes <= WINDOW_BYTES);
    // The generated data: 7 B a type, 5 a phase, 4 a binding (VS65-174: no
    // level byte), the difficulty arguments, 2 x 17 of telegraph a type
    // (VS65-181: the whole cell, 8 rows; VS65-178's 5 rows were 2 x 11 + 1),
    // plus a byte of telegraph group offset a type; 16 of look a type.
    // VS65-198: a type with armed frames carries two groups more (pulse,
    // hit), and a run with one has two tables of a byte a type (their tip
    // states) - VS65-208: unless every type has both frames (the constant
    // tip states), as on every shipped run now that the Lockbolt has them.
    // VS65-212 (kit trim): 6 B a type (no entry offset; its first phase + 1)
    // and 6 a binding (each member's admission column); the telegraph cells
    // are 16 B (no row byte) and the plain one is the look itself, so a type
    // carries its armed cell - 48 B with the pulse and hit frames - and its
    // group offset. VS65-216: a run with a block type carries its block cell
    // (16 B, one type in every shipped run) and its tip state's offset.
    const { types, phases, bindings, diffArgs } = run.content.kit;
    assert.equal(run.content.kit.constantFrames, framed === types);
    assert.equal(run.content.kit.dataBytes, types * 6 + phases * 5 + bindings * 6 + diffArgs + types * 17 +
      (framed > 0 ? types * 2 * 16 : 0) + (framed > 0 && framed < types ? types * 2 : 0) + (shield || sever ? 16 + 1 : 0) +
      (sever ? types + 16 + 1 : 0) + // VS65-236: the cap's byte a type; VS65-239: the armed deflect cell and its tip state
      (player ? 16 + 3 + 2 * 16 + 2 : 0) + (entryRow ? types : 0)); // VS65-250: the lock cell and tip states 4-6; the entry row's byte a type; VS65-251: the rest and lock hit cells and tip states 7-8
  }
  // VS65-195: the Lockbolt is 6 phases, the Scuttle 4; L3 carries both.
  // VS65-204: the Spire is 7; L4 carries it with the Scuttle, L5 and L7 with
  // the Lockbolt. VS65-208: L5 the Spire alone. VS65-212: the Shutter is 5,
  // with the Spire on L5. VS65-213: with the Scuttle on L6, alone on L9.
  // VS65-221: the Bracket is 7, with the Scuttle on L6 (VS65-227: not on L8).
  // VS65-230: the Barb Mine is 5, third on L7 and alone on L10. VS65-236:
  // the Sever is 4, alone on L8 and L11. VS65-250: the Harpoon is 5, alone on
  // L9 (for the Shutter); the Rail Jack 7, after the Barb Mine on L10; the
  // Sledge 4, alone on L12.
  assert.deepEqual(allKitRuns.map((run) => [run.content.kit.types, run.content.kit.phases, run.content.kit.bindings]),
    [[1, 6, 1], [2, 10, 2], [2, 11, 2], [2, 12, 2], [2, 11, 2], [3, 18, 3], [1, 4, 1], [1, 5, 1], [2, 12, 2], [1, 4, 1], [1, 4, 1]]);
  assert.match(fs.readFileSync(build("region-kit-probe-kit-c.s"), "utf8"), /_player_x/);
  assert.ok(probeSummary.payloadBytes <= WINDOW_BYTES);
  // Runs with the same types are one kit: the same bytes but for the level
  // (the header's byte and IDENTIFY's operand) and the bindings' waves and
  // lanes - nothing moves. VS65-195: L4 and L6 (the Scuttle alone) were the
  // pair; VS65-204: L4 carries the Spire too, and L5 and L7 (the Spire, then
  // the Lockbolt) are the pair; L2 and L3 differ in their type lists.
  // VS65-208: L5 carries the Spire alone, so no two runs share a type list;
  // L7's copies draw their highlight pixels in the hostile hue (a white
  // highlight level: look.onWhiteHighlight), L5's Spire keeps its tint.
  const images = KIT_LEVELS.map((level) => fs.readFileSync(build(`region-run-l${level}.bin`)));
  const hostile = (level) => allKitRuns.find((run) => run.level === level).content.types.map((type) => type.highlightAsHostile);
  // VS65-230: L7's third look (the Barb Mine) and L10's only one are white-level copies too.
  // VS65-250: and L10's Rail Jack, L9's Harpoon and L12's Sledge (grey highlights).
  assert.deepEqual([hostile(5), hostile(7), hostile(9), hostile(10), hostile(12)],
    [[false, false], [true, true, true], [true], [true, true], [true]],
    "L7's and L10's looks are the hostile-only copies");
  assert.deepEqual(images.map((image) => image[3]), KIT_LEVELS);
});

// VS65-181 (owner default 1): a binding's tune changes its level's copy of the
// type only. VS65-185: the only tuned binding was L1's, which is gone; L2-L3
// fly the type's HP 2.
test("a binding's tune sets its level's HP and phase arguments; two bindings of a level must agree", () => {
  assert.deepEqual(LOCKBOLT_LEVELS.map((level) => loadLevelContent(root, level).source.types[0].hp), [2, 2]);
  const type = { name: "probe", hp: 2, phases: [{ name: "recoil", arg: 20 }] };
  const tuned = tuneType(type, 1, [{ type: "probe", tune: { hp: 4, phases: { recoil: { arg: 12 } } } }]);
  assert.deepEqual([tuned.hp, tuned.phases[0].arg, type.hp, type.phases[0].arg], [4, 12, 2, 20]);
  assert.equal(tuneType(type, 1, [{ type: "probe" }]), type);
  assert.throws(() => tuneType(type, 1, [{ tune: { hp: 3 } }, { tune: { hp: 4 } }]), /differently/);
  assert.throws(() => tuneType(type, 1, [{ tune: { score: 3 } }]), /hp and phases only/);
  assert.throws(() => tuneType(type, 1, [{ tune: { phases: { warn: { arg: 9 } } } }]), /no phase warn/);
});

test("a level's run takes that level's bindings and the types they name, from the shared library", () => {
  // VS65-195: the Scuttle's reveal on L3 (after the Lockbolt's binding, so in
  // second place) and its recurrences on L4 and L6. VS65-204: the Spire's
  // reveal on L4 (after the Scuttle) and its recurrences on L5 and L7, each
  // before the recurring Lockbolt (VS65-208: L7 only).
  // VS65-212: the Shutter's reveal joins L5 (after the Spire, which keeps its
  // look and phase numbers). VS65-213: its recurrences on L6 (after the
  // Scuttle) and L9 (alone).
  const expected = { 2: ["lockbolt"], 3: ["lockbolt", "scuttle"], 4: ["scuttle", "spire"], 5: ["spire", "shutter"],
    6: ["scuttle", "bracket"], 7: ["spire", "lockbolt", "barb-mine"], 8: ["sever"], 9: ["harpoon"], 10: ["barb-mine", "rail-jack"],
    11: ["sever"], 12: ["sledge"] }; // VS65-230; VS65-236: the Sever; VS65-250: the Harpoon, the Rail Jack, the Sledge
  for (const level of KIT_LEVELS) {
    const content = loadLevelContent(root, level);
    assert.deepEqual(content.source.types.map((type) => type.name), expected[level]);
    assert.deepEqual(content.source.bindings.map((binding) => binding.level), expected[level].map(() => level));
  }
  for (const level of [1]) assert.equal(loadLevelContent(root, level), null, `level ${level} binds nothing`); // VS65-250: L12 binds the Sledge
  const content = loadLevelContent(root, 2);
  const other = structuredClone(content.source);
  other.bindings[0].level = 3;
  assert.throws(() => compileRegionContent({ file: "level-2", source: other }, 2, new Map()), /the run is level 2's/);
  assert.throws(() => compileRegionContent(content, 3, new Map()), /the run is level 3's/);
});

test("the generator refuses scripts the kit cannot fly safely", () => {
  const asset = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/lockbolt.json"), "utf8"));
  const compile = (mutate) => {
    const source = { level: 1, types: [structuredClone(asset)], bindings: [] };
    mutate(source.types[0]);
    return () => compileRegionContent({ file: "level-1", source }, 1, new Map());
  };
  assert.doesNotThrow(compile(() => {}));
  assert.throws(compile((type) => { type.spacing = 120; }), /must exceed the longest life, 150 frames/); // VS65-178: recoil 12 -> 20, +8; VS65-198: 20 -> 28, +8
  assert.throws(compile((type) => { type.phases[1].arg = 60; }), /whole ring row/);
  assert.throws(compile((type) => { type.phases[3].telegraph = "blink"; }), /needs a timed phase/);
  assert.throws(compile((type) => { type.phases[4].next = "nowhere"; }), /is not a phase of this type/);
  assert.throws(compile((type) => { type.phases[5].dy = 2; }), /a top exit climbs/);
  assert.throws(compile((type) => { type.phases[2].arg = "missing"; }), /names no args.missing/);
  assert.throws(compile((type) => { type.phases[3].weapon = "railgun"; }), /weapon must be/);
  assert.throws(compile((type) => { type.phases[5] = { name: "exit", dy: 0, end: "frames", arg: 9, next: "exit" }; }),
    /does not retire/);
  // VS65-198: the armed frames - a hit frame needs a pulse frame, and each
  // must change the armed cell and differ from the look.
  assert.throws(compile((type) => { delete type.look.armed.pulse; type.look.armed.hit = { fromRow: 0, rows: ["RRRRRRRR"] }; }), /needs a pulse frame/);
  assert.throws(compile((type) => { type.look.armed.pulse = { fromRow: 0, rows: [type.look.armed.rows[0]] }; }),
    /must differ from both/);
  assert.throws(compile((type) => { type.look.armed.pulse = { fromRow: 0, rows: [...type.look.rows] }; }),
    /must differ from both/);
  assert.doesNotThrow(compile((type) => { type.look.armed.pulse = { fromRow: 7, rows: ["RRRRRRRR"] }; }));
});
