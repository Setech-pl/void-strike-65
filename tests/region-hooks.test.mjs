// VS65-166 (overlays v2 P2, docs/plans/overlays-v2.md §12): the shared
// resident core for region enemies - the hooks in C1's STARFIELD hole, the
// undo list, the run-side INSTALL - driven on the 6502 harness against the
// built runtime and the test-only probe run (build/region-run-probe.bin).
//
//   * empty runs patch nothing: every shipped empty run (format 3 since
//     VS65-174, no looks; levels 4-12) refuses INSTALL, so all nine site
//     bytes keep their v0.5.1 values;
//   * the probe installs through region_run_call, the undo list puts every
//     byte back (region_disarm, region_hooks_restore), twice is harmless;
//   * a stock wave bound by the probe flies as region Lights through the real
//     kernel: claim on wave arm, stock admission (slot, token, pair), the
//     look from the run through the kernel install, HP, fire, kill score,
//     retirement and the wave lock;
//   * with the hooks installed and no wave claimed, stock Lights - Wingman,
//     Interceptor, a payload look - fly frame-identically;
//   * guards: a disarmed run (arm byte gone) is never entered - a region slot
//     retires, a region look falls back to the Wingman's art, the wave stays
//     stock; with L2 invalid no hook is reached at all;
//   * the measured cost of each hook on the stock path while installed.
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
const probeLabels = readLabels("region-run-probe.lbl");
const P = (name) => {
  const address = probeLabels.get(name);
  assert.ok(Number.isInteger(address), `the probe has no ${name}`);
  return address;
};
const manifest = JSON.parse(fs.readFileSync(build("manifest.json"), "utf8"));

const WINDOW = 0x0c00;
const WINDOW_END = 0x1180;
const ARM = 0x0c04;
const ARMED = 0xa5;
const LOOK_COUNT = 0x0c05;
const LOOKS = 0x0c08;
const L2_VALID = 0x86b3;
const LEVEL_ID = 0xa603;
const CHARSET = 0x4400;
const PAIR0 = CHARSET + 120 * 8;
const FN_INSTALL = 1;
const REGION_LOOK = 0xc0;
const POOL = 0x5400;
const LIGHT_POOL = [5, 6, 7, 8].map((slot) => POOL + slot);
const probe = fs.readFileSync(build("region-run-probe.bin"));
const probeLook = [...probe.subarray(LOOKS - WINDOW, LOOKS - WINDOW + 16)];

// The nine patched site bytes: [address, stock value, hook value].
const sites = () => {
  const word = (address) => [address & 0xff, address >> 8];
  const look = L("region_site_look");
  return [
    [L("region_site_wave_arm"), ...word(L("_m3_wave_arm")).map((v, i) => [v, word(L("region_wave_arm_hook"))[i]])],
    [L("region_site_tick"), ...word(L("_m3_path_tick")).map((v, i) => [v, word(L("region_tick_hook"))[i]])],
    [look, [0x49, 0x20], [0x8f, L("region_look_hook") & 0xff], [0xa8, L("region_look_hook") >> 8]],
    [L("region_site_score"), ...word(L("light_add_score")).map((v, i) => [v, word(L("region_add_score"))[i]])],
  ].flatMap(([address, ...bytes]) => bytes.map(([stock, hook], i) => ({ address: address + i, stock, hook })));
};
const siteBytes = (memory) => sites().map(({ address }) => memory[address]);
const stockBytes = () => sites().map(({ stock }) => stock);
const hookBytes = () => sites().map(({ hook }) => hook);

// A routine to its RTS. `window` counts instruction fetches in $0C00-$117F.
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
  return { a: cpu.a, x: cpu.x, carry: (cpu.p & nmos6502Flags.carry) !== 0, cycles: cpu.cycles, window };
}

// One swarm sector: a Light wave at row 0 (the Director arms it as the sector
// opens) and another 16 rows on, of the given archetypes and looks.
function level({ first = "interceptor", firstLook = 0, second = "wingman", secondLook = "hunter" } = {}) {
  const looks = JSON.parse(fs.readFileSync(path.join(root, "assets/levels/level-02.json"))).payload.appearances;
  return {
    level: 2, hull: { length: 1, turrets: 3 }, payload: { appearances: looks },
    sectors: [{ kind: "space", subtype: "swarm", rows: 256, lights: 3, archetypes: ["wingman", "interceptor"],
      waves: [
        { row: 0, archetype: first, count: 2, spacing: 24, entry: 124, appearance: firstLook },
        { row: 16, archetype: second, count: 1, spacing: 24, entry: 92, appearance: secondLook },
      ] }],
  };
}

// The fighter phase, L2 valid. `run`: null (no run), "probe" or a region's
// shipped run; armed unless `armed` is false; INSTALL asked as the loader
// asks it, before the Director opens its first sector.
function machine({ run = "probe", armed = true, install = true, source = level(), id = 2 } = {}) {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = 1;
  const pages = compileLevel(source, { hullAsset: defaultHullAsset(), file: "region-hooks.json" }).pages;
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
  if (run !== null) {
    memory.set(run === "probe" ? probe : fs.readFileSync(build(`region-run-l${run}.bin`)), WINDOW);
    if (armed) memory[ARM] = ARMED;
  }
  let installed = null;
  if (install) installed = call(memory, L("region_run_call"), { x: FN_INSTALL });
  call(memory, L("director_init"));
  return { memory, installed };
}

function frame(memory) {
  memory[L("frame_counter")] = (memory[L("frame_counter")] + 1) & 0xff;
  return call(memory, L("light_update"));
}
const slots = (memory, name) => [0, 1, 2, 3].map((slot) => memory[L(name) + slot]);
const lightPool = (memory) => LIGHT_POOL.map((address) => memory[address]);

test("the core lives in three C1 holes; its sites hold their v0.5.1 bytes in the built image", () => {
  const reclaimed = (name) => manifest.menuFrontend.reclaimed.find((span) => span.name === name);
  // STARFIELD's 308-B hole: the state and the undo list's replay at its head.
  assert.equal(L("region_core"), 0x58f4);
  // VS65-251: the boss entry's ship-keeping blank (17 B) behind the core.
  assert.equal(L("boss_entry_blank"), L("region_core_end"));
  assert.equal(reclaimed("c1_free_music_tick").address, L("boss_entry_blank_end"), "the rest stays an empty reservation");
  assert.equal(reclaimed("c1_free_music_tick").endExclusive, 0x5a28);
  // PICKUP_CODE's 12-B hole: the wave-arm hook; its 73-B hole: the rest.
  assert.equal(L("region_wave_arm_hook"), 0x8880);
  assert.equal(reclaimed("c1_free_menu_star_cycle").address, 0x8888);
  assert.equal(L("region_hooks"), 0x888d, "after menu_star_frame, which stays where it was");
  assert.equal(L("menu_star_frame"), 0x888c);
  assert.ok(L("region_hooks_end") <= 0x88d6);
  const { core, hooks, waveArm, hitHook, residentBytes } = manifest.regionHooks;
  assert.equal(core.bytes, L("region_core_end") - L("region_core"));
  assert.equal(hooks.bytes, L("region_hooks_end") - L("region_hooks"));
  assert.equal(residentBytes, core.bytes + hooks.bytes + waveArm.bytes + hitHook.bytes); // VS65-202: + the hit hook
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  assert.deepEqual(siteBytes(memory), stockBytes(), "every site holds its stock byte");
  assert.equal(memory[L("region_hook_count")], 0, "nothing installed");
  for (const span of manifest.menuFrontend.reclaimed) {
    assert.ok(memory.subarray(span.address, span.endExclusive).every((byte) => byte === 0), span.name);
  }
});

test("every shipped run is format 3; levels without a binding have no looks and refuse INSTALL: no site moves", () => {
  // VS65-167 (P3), VS65-174 (one run per level): levels 1-3's runs ship the
  // Lockbolt - one look, hooks - and install (tests/region-lockbolt.test.mjs);
  // wave 0 of this level is no binding of theirs, so the wave stays stock.
  // VS65-185 (owner decision 2026-12-04): level 1's run is empty - the
  // Lockbolt debuts on level 2. VS65-195: the Scuttle's runs (L3's second
  // look, L4's and L6's only one) install the same way. VS65-204: the
  // Spire's (L4's second look; L5's and L7's first, the Lockbolt's second).
  // VS65-208: the Lockbolt no longer recurs on L5 - the Spire is its only look.
  // VS65-212 (T7): the Shutter's run (L5's second look) also patches the
  // hit site - eleven bytes (tests/region-shutter.test.mjs). VS65-213: and
  // its L6 (L6's second look, after the Scuttle) and L9 (its only) runs.
  const hit = L("region_site_hit");
  // VS65-221: L6's second look is the Bracket (no shield). VS65-227: L8's
  // run is empty again (owner decision 2026-12-08 ~23:00, 1). VS65-230 (owner
  // decision 2026-12-09): the Barb Mine is L7's third look and L10's only one.
  // VS65-236 (owner decision 2026-12-09 ~18:20): the Sever is L8's and L11's
  // only look; its runs patch the hit site (the cap and the deflect), not the
  // shot site (11). VS65-250 (owner decision 2026-12-10): the Harpoon is
  // L9's only look (the Shutter left L9), the Rail Jack L10's second, the
  // Sledge L12's only one - none patches the hit site.
  for (const level of [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const image = fs.readFileSync(build(`region-run-l${level}.bin`));
    const looks = { 2: 1, 8: 1, 9: 1, 10: 2, 11: 1, 12: 1, 7: 3 }[level] ?? 2;
    const shutter = [5].includes(level);
    const sever = [8, 11].includes(level);
    assert.deepEqual([...image.subarray(0, 8)], [0x52, 0x47, 3, level, 0, looks, 1, 0], `level ${level}: ${looks} look(s), hooks`);
    const { memory, installed } = machine({ run: level });
    assert.equal(installed.carry, false, `level ${level}: INSTALL answered`);
    // VS65-216: the Shutter's runs patch the shot site as well (13).
    assert.equal(memory[L("region_hook_count")], shutter ? 13 : sever ? 11 : 9);
    assert.deepEqual(siteBytes(memory), hookBytes());
    assert.deepEqual([memory[hit], memory[hit + 1]], shutter || sever
      ? [L("region_hit_hook") & 0xff, L("region_hit_hook") >> 8]
      : [L("weapon_roles_light_hit") & 0xff, L("weapon_roles_light_hit") >> 8], `level ${level}: the hit site`);
    // VS65-250: L12's Sledge binds WaveDef 0 (L12 s1 w1) - the row-0 wave is its.
    assert.equal(memory[L("_light_wave_archetype")], level === 12 ? 0 : 24,
      level === 12 ? "the row-0 wave is the Sledge's (the region record)" : "the row-0 wave stays an Interceptor wave");
  }
  for (const level of [1]) { // VS65-227: L8 empty again; VS65-230: L10 binds the Barb Mine; VS65-236: L8 and L11 the Sever; VS65-250: L12 the Sledge
    const image = fs.readFileSync(build(`region-run-l${level}.bin`));
    assert.deepEqual([...image.subarray(0, 8)], [0x52, 0x47, 3, level, 0, 0, 0, 0], `level ${level}'s header: no looks, no hooks`);
    const { memory, installed } = machine({ run: level });
    assert.equal(installed.carry, true, `level ${level}: INSTALL refused`);
    assert.equal(memory[L("region_hook_count")], 0);
    assert.deepEqual(siteBytes(memory), stockBytes(), `level ${level}: every site stock`);
    assert.equal(memory[L("_light_wave_archetype")], 24, "the row-0 wave stays an Interceptor wave");
  }
  // And with no run at all, or an unarmed probe: refused by the veneer.
  for (const options of [{ run: null }, { run: "probe", armed: false }]) {
    const { memory, installed } = machine(options);
    assert.equal(installed.carry, true);
    assert.equal(installed.window, 0, "the veneer never entered the window");
    assert.deepEqual(siteBytes(memory), stockBytes());
  }
});

test("the probe installs every site through the veneer; the undo list puts each byte back", () => {
  const { memory, installed } = machine();
  assert.equal(installed.carry, false, "INSTALL answered");
  assert.equal(memory[L("region_hook_count")], 9);
  assert.deepEqual(siteBytes(memory), hookBytes(), "the nine bytes point at the hooks");
  call(memory, L("region_hooks_restore"));
  assert.equal(memory[L("region_hook_count")], 0);
  assert.deepEqual(siteBytes(memory), stockBytes(), "restored");
  call(memory, L("region_hooks_restore"));
  assert.deepEqual(siteBytes(memory), stockBytes(), "a second replay is a no-op");
  // region_disarm restores, then disarms L2 (blank, invalid, dock dropped).
  call(memory, L("region_run_call"), { x: FN_INSTALL });
  assert.deepEqual(siteBytes(memory), hookBytes());
  memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  call(memory, L("region_disarm"));
  assert.deepEqual(siteBytes(memory), stockBytes());
  assert.equal(memory[L2_VALID], 0, "L2_DISARM ran");
  assert.equal(memory[L("region_hook_count")], 0);
});

test("a bound stock wave flies as region Lights through the real kernel", () => {
  const { memory } = machine();
  assert.equal(memory[L("_light_wave_archetype")], 0, "claimed: the region record");
  assert.equal(memory[L("_light_wave_look")], REGION_LOOK, "claimed: look 0");
  // Admission frame: slot 0 takes the region record; its first tick sets HP.
  frame(memory);
  assert.equal(memory[L("light_state")], 2, "admitted free");
  assert.equal(memory[L("_light_archetype")], 0);
  assert.equal(memory[L("_light_hp")], 2, "the run's HP, not the Raider's 1");
  assert.equal(memory[L("region_light_score")], 0x25);
  assert.equal(memory[L("_light_y")], 2, "the run moved it");
  // The look installs on a later frame (the admission spent the token):
  // through the kernel's payload branch, from the run's look table.
  let installed = false;
  for (let n = 0; n < 4 && !installed; n += 1) {
    frame(memory);
    installed = memory[L("_light_appearance_installed")] === REGION_LOOK;
  }
  assert.ok(installed, "the pair installed for key $C0");
  assert.deepEqual([...memory.subarray(PAIR0, PAIR0 + 16)], probeLook, "pair 0 holds the run's look");
  assert.equal(memory[L("light_quad")], 0, "its quad starts over, as any install");
  // One LASER bolt past y 64, once.
  const fired = [];
  for (let n = 0; n < 60; n += 1) {
    const before = lightPool(memory);
    frame(memory);
    lightPool(memory).forEach((value, i) => { if (before[i] === 0 && value !== 0) fired.push(value); });
  }
  assert.ok(fired.length >= 1 && fired.every((value) => (value >> 3) === 2), `LASER (class 2) shots: ${fired}`);
  // The kill: two hits, the score is the run's $25 through region_add_score.
  memory[L("light_slot")] = 0;
  assert.equal(call(memory, L("_enemy_c_light_hit")).a, 0, "HP 2: the first hit is survived");
  const lethal = call(memory, L("_enemy_c_light_hit")).a;
  assert.notEqual(lethal, 0);
  memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  memory[L("score_bcd_lo")] = 0;
  memory[L("score_bcd_hi")] = 0;
  call(memory, L("light_destroyed_score"));
  assert.equal(memory[L("score_bcd_lo")], 0x25, "the slot's $25 BCD, not the Raider record's");
});

test("the run copies only looks it has; a region look beyond its table copies nothing", () => {
  const { memory } = machine();
  assert.equal(memory[LOOK_COUNT], 1, "the probe has one look");
  memory[L("light_pair_key") + 1] = REGION_LOOK | 1;   // pair 1, look 1: none
  memory.fill(0x5a, PAIR0 + 16, PAIR0 + 32);
  memory[L("light_cell_end")] = 15;
  const refused = call(memory, L("region_run_call"), { x: 4, y: 31 });
  assert.equal(refused.carry, true);
  assert.ok(memory.subarray(PAIR0 + 16, PAIR0 + 32).every((byte) => byte === 0x5a));
  memory[L("light_pair_key") + 1] = REGION_LOOK;        // look 0, into pair 1
  const copied = call(memory, L("region_run_call"), { x: 4, y: 31 });
  assert.equal(copied.carry, false);
  assert.deepEqual([...memory.subarray(PAIR0 + 16, PAIR0 + 32)], probeLook);
  assert.ok(memory.subarray(PAIR0, PAIR0 + 16).every((byte, i) => byte === memory[PAIR0 + i]), "pair 0 untouched");
});

test("region Lights retire at the bottom and the wave lock lifts", () => {
  const { memory } = machine();
  for (let n = 0; n < 400 && memory[L("_light_wave_lock")] !== 0; n += 1) frame(memory);
  assert.equal(memory[L("_light_wave_lock")], 0, "the wave finished");
  assert.deepEqual(slots(memory, "light_state").slice(0, 2), [0, 0]);
});

test("with the hooks installed and no wave claimed, stock Lights fly frame-identically", () => {
  for (const [first, firstLook] of [["interceptor", 0], ["wingman", "hunter"], ["interceptor", "lancer"]]) {
    const source = level({ first, firstLook });
    const plain = machine({ run: null, source }).memory;
    const hooked = machine({ source, install: false }).memory;
    hooked[P("region_wave_arm")] = 0x60;          // the probe claims nothing
    call(hooked, L("region_run_call"), { x: FN_INSTALL });
    call(hooked, L("director_init"));
    assert.deepEqual(siteBytes(hooked), hookBytes());
    for (let n = 0; n < 160; n += 1) {
      frame(plain);
      frame(hooked);
      for (const name of ["light_state", "light_x", "light_y", "_light_hp", "_light_fire_timer", "_light_archetype"]) {
        assert.deepEqual(slots(hooked, name), slots(plain, name), `${first}/${firstLook} frame ${n} ${name}`);
      }
      assert.deepEqual(lightPool(hooked), lightPool(plain), `${first}/${firstLook} frame ${n} shots`);
      assert.deepEqual([...hooked.subarray(PAIR0, PAIR0 + 48)], [...plain.subarray(PAIR0, PAIR0 + 48)],
        `${first}/${firstLook} frame ${n} looks`);
    }
  }
});

test("guards: a disarmed run is never entered, and with L2 invalid no hook is reached", () => {
  const { memory } = machine();
  frame(memory);
  assert.equal(memory[L("_light_archetype")], 0);
  memory[ARM] = 0;                                   // the window is not this run any more
  const tick = (() => {
    memory[L("light_slot")] = 0;
    return call(memory, L("_asm_m3_tick"));
  })();
  assert.equal(tick.window, 0, "the tick hook did not enter the window");
  assert.equal(tick.a, 0);
  assert.equal(memory[L("light_state")], 0, "the orphaned region slot retired");
  // A region key with the run disarmed: nothing is copied, nothing read from
  // the window, and the install still lands on its jump back.
  memory[L("light_cell_end")] = 0xff;
  const cpuMemory = memory;
  cpuMemory.fill(0x5a, PAIR0, PAIR0 + 16);
  // Enter the hook as the kernel's JSR would, then land on the install's JMP.
  const look = (() => {
    const cpu = new Nmos6502(cpuMemory);
    const sp = cpu.sp;
    const back = L("region_site_look") + 2;       // the JSR's pushed return
    cpu.push(back >> 8);
    cpu.push(back & 0xff);
    Object.assign(cpu, { pc: L("region_look_hook"), a: REGION_LOOK, x: 15 });
    let window = 0;
    for (let steps = 0; steps < 2000 && cpu.pc !== L("region_look_done"); steps += 1) {
      if (cpu.pc >= WINDOW && cpu.pc < WINDOW_END) window += 1;
      cpu.step();
    }
    assert.equal(cpu.sp, sp, "the stack is balanced at the install's jump");
    assert.equal(cpu.pc, L("region_look_done"), "the hook lands on the install's JMP");
    return window;
  })();
  assert.equal(look, 0);
  assert.ok(cpuMemory.subarray(PAIR0, PAIR0 + 16).every((byte) => byte === 0x5a), "the pair kept its bytes");
  // The wave arm stays stock with the run disarmed.
  memory[L("_light_wave_archetype")] = 24;
  const arm = call(memory, L("_asm_m3_wave_arm"));
  assert.equal(arm.window, 0);
  assert.equal(memory[L("_light_wave_archetype")], memory[L("_heavy_archetype_offset")]);
  // L2 invalid: the M3 veneers refuse before any hook.
  memory[ARM] = ARMED;
  memory[L2_VALID] = 0;
  memory[L("light_state")] = 2;
  for (const entry of ["_asm_m3_tick", "_asm_m3_wave_arm"]) {
    assert.equal(call(memory, L(entry)).window, 0, entry);
  }
  assert.equal(memory[L("light_state")], 2, "nothing retired it");
});

test("each hook's measured cost on the stock path while installed", () => {
  const cost = {};
  const pair = (prepare, entry, registers = {}) => {
    const plain = machine({ run: null, install: false }).memory;
    const hooked = machine({ install: false }).memory;
    hooked[P("region_wave_arm")] = 0x60;
    call(hooked, L("region_run_call"), { x: FN_INSTALL });
    prepare(plain);
    prepare(hooked);
    return call(hooked, entry, registers).cycles - call(plain, entry, registers).cycles;
  };
  const stockSlot = (memory) => {
    memory[L("light_slot")] = 0;
    memory[L("light_state")] = 2;
    memory[L("_light_archetype")] = 24;
  };
  cost.tick = pair(stockSlot, L("_asm_m3_tick"));
  {
    // The look hook's payload branch: JSR, CMP, BCS, EOR, TAY, RTS against the
    // EOR / TAY it replaced.
    const { memory } = machine({ run: null, install: false });
    cost.payloadLook = call(memory, L("region_look_hook"), { a: 0x90 }).cycles + 6 - 4;
  }
  cost.waveArm = pair(() => {}, L("_asm_m3_wave_arm"));
  cost.score = pair((memory) => {
    stockSlot(memory);
    memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  }, L("light_destroyed_score"));
  {
    // A region slot's dispatch: the tick hook's region branch, the veneer's
    // guard and the dispatcher, against the probe's handler called directly.
    const { memory } = machine();
    frame(memory);                                     // slot 0 admitted, first tick done
    memory[L("light_slot")] = 0;
    const direct = call(memory.slice(), P("region_tick")).cycles;
    cost.regionDispatch = call(memory.slice(), L("_asm_m3_tick")).cycles - direct;
  }
  if (process.env.VS65_REGION_HOOK_COST_REPORT) {
    fs.writeFileSync(process.env.VS65_REGION_HOOK_COST_REPORT, `${JSON.stringify({
      method: "MEASURED linked NMOS entry-through-RTS on the 6502 harness, installed minus stock, no DMA",
      cycles: cost,
    }, null, 2)}\n`);
  }
  assert.equal(cost.tick, 13, "a free stock Light's tick: LDY, LDA abs,Y, BEQ, JMP");
  assert.equal(cost.score, 8, "a stock Light's kill: TXA, BNE, JMP");
  assert.equal(cost.payloadLook, 16, "a payload look's install: JSR, CMP, BCS, RTS");
  assert.ok(cost.waveArm > 0 && cost.waveArm < 80, `a stock wave arm: ${cost.waveArm}`);
  // From _asm_m3_tick's entry: cc2_valid and its branch (29, which every free
  // Light pays), the hook's region branch, the veneer, the dispatcher.
  assert.equal(cost.regionDispatch, 98, "a region slot's dispatch around its handler");
});
