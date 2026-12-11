// VS65-202 (campaign enemies v2 T4, docs/plans/campaign-enemies-v2.md §3.3,
// §5; owner decisions of 2026-12-03: Shutter, Sever and Gatekeeper get a hit
// hook; a shot blocked by a shield counts as a miss for accuracy): the
// hit-disposition hook - one more install-only site in the Light hit path
// (light_shot's JSR WEAPON_ROLES_LIGHT_HIT operand), the resident
// region_hit_hook in BROADSIDE's C1 hole, and the kit's disposition
// (src/c/region-kit.c region_c_hit, src/hybrid/region-kit.s region_hit),
// proved on the 6502 harness with the test-only hit probe
// (assets/regions/hit-probe.json, build/region-run-hit-probe.bin):
//
//   * only the Shutter's run (VS65-212: L5) installs the hit site:
//     light_shot keeps its stock bytes on every other level, and the
//     Lockbolt's, the Scuttle's and the Spire's runs compile no hit code;
//   * the probe installs eleven site bytes; the undo list puts each back;
//   * a PairShot through the real light_shot on a shield phase is absorbed:
//     spent, no damage, no hit stat (a miss for accuracy), the survived-hit
//     flash; outside the shield it is the stock hit; a capped type's first
//     Spread hit at full HP deals one point, the next the stock Spread
//     damage; every case as the reference model (kitHitDisposition) says;
//   * with the hook installed, a stock Light's hit is the stock hit, byte for
//     byte, at the measured extra cost; a refused call (the run gone) is a
//     plain stock hit;
//   * the generator's validation of the two new fields.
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
import { compileRegionContent, kitHitDisposition, loadRegionContent } from "../scripts/region-content.mjs";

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
const probeSummary = JSON.parse(fs.readFileSync(build("region-run-hit-probe.json"), "utf8"));
const probeRun = fs.readFileSync(build("region-run-hit-probe.bin"));
const probeLabels = readLabels("region-run-hit-probe.lbl");

const WINDOW = 0x0c00;
const ARM = 0x0c04;
const ARMED = 0xa5;
const L2_VALID = 0x86b3;
const LEVEL_ID = 0xa603;
const WAVE_CURSOR = 0x80f7;
const FN_INSTALL = 1;
const WEAPON_ROLES_LIGHT_HIT = 0x5aa0;      // src/hybrid/weapon-roles-abi.inc
const STATS_HITS = 0xae;                    // src/hybrid/level-summary-abi.inc
const FLASH_PATTERN = 0x70;                 // light-kernel.s LIGHT_FLASH_PATTERN
const SHOT = 0;                             // the PairShot slot the tests fire from
const BASIC = 0x01;                         // FIGHTER_PROJECTILE_PLAYER_FIGHTER
const SPREAD_CENTER = 0x11;                 // ... | FIGHTER_PROJECTILE_SPREAD_CENTER
const SPREAD_LEFT = 0x41;

function call(memory, address, { a = 0, x = 0, y = 0 } = {}) {
  const cpu = new Nmos6502(memory);
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  Object.assign(cpu, { pc: address, a, x, y });
  for (let steps = 0; steps < 2_000_000 && cpu.pc !== stop; steps += 1) cpu.step();
  assert.equal(cpu.pc, stop, `$${address.toString(16)} did not return`);
  return { a: cpu.a, x: cpu.x, carry: (cpu.p & nmos6502Flags.carry) !== 0, cycles: cpu.cycles };
}

// One swarm sector of `index + 1` waves, the last a four-member Light wave of
// `archetype` (the probe's binding claims it whatever it is; a stock run
// leaves it stock); the earlier ones sit at row 32 and are never armed.
function level(id, index, archetype = "interceptor") {
  const payload = JSON.parse(fs.readFileSync(path.join(root, "assets/levels/campaign-02.json"), "utf8")).payload;
  const waves = [];
  for (let i = 0; i < index; i += 1) waves.push({ row: 32, archetype: "wingman", count: 1, spacing: 24, entry: 124 });
  waves.push(archetype === "interceptor"
    ? { row: 64, archetype, count: 4, spacing: 24, entry: 124, appearance: "hunter", path: "swoop-return", mirror: true }
    : { row: 64, archetype, count: 4, spacing: 24, entry: 124 });
  return {
    level: id, hull: { length: 1, turrets: 3 }, payload,
    sectors: [{ kind: "space", subtype: "swarm", rows: 512, lights: 3, archetypes: ["wingman", "interceptor"], waves }],
  };
}

// The fighter phase on the harness, L2 valid, `run` in the window (armed and
// installed as the loader does it) or none; the Director arms wave `index`.
function machine({ run = probeRun, index = probeSummary.bindings[0].index, archetype = "interceptor" } = {}) {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(fs.readFileSync(build("content-module.bin")), 0x1180);
  memory.set(fs.readFileSync(build("l2.bin")), 0x1900);
  memory.set(fs.readFileSync(build("sector-reader.bin")), 0xa000);
  memory[L2_VALID] = 1;
  memory[L("game_state")] = 6;
  memory[L("DIFFICULTY_SETTING")] = 1;
  const pages = compileLevel(level(2, index, archetype), { hullAsset: defaultHullAsset(), file: "region-hit-hook.json" }).pages;
  memory.set(pages.core, LEVEL_CORE_ADDRESS);
  memory.set(pages.payload, LEVEL_PAYLOAD_ADDRESS);
  memory.set(pages.geometry, LEVEL_GEOMETRY_ADDRESS);
  memory[LEVEL_ID] = 2;
  for (let row = 0; row < 27; row += 1) {
    const address = 0x8140 + row * 40;
    memory[L("PLAYFIELD_ROW_LO") + row] = address & 0xff;
    memory[L("PLAYFIELD_ROW_HI") + row] = address >> 8;
  }
  memory[L("player_x")] = 124;
  memory[L("player_y")] = 200;
  let installed = null;
  if (run !== null) {
    memory.set(run, WINDOW);
    memory[ARM] = ARMED;
    installed = call(memory, L("region_run_call"), { x: FN_INSTALL });
  }
  call(memory, L("director_init"));
  memory[WAVE_CURSOR] = index;
  call(memory, L("_director_c_try_event"));
  return { memory, installed };
}

function frame(memory) {
  memory[L("frame_counter")] = (memory[L("frame_counter")] + 1) & 0xff;
  call(memory, L("light_update"));
}

// Fly until `until(slot)` holds for a live slot; the slot, or a failure.
function flyUntil(memory, until, limit = 400) {
  for (let n = 0; n < limit; n += 1) {
    frame(memory);
    for (let s = 0; s < 4; s += 1) {
      const state = memory[L("light_state") + s];
      if (state !== 0 && state < 3 && until(s)) return s;
    }
  }
  assert.fail("the wanted slot state never came");
}
const phaseOf = (memory, s) => memory[L("_light_burst_left") + s] - 1;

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

const sitePointsTo = (memory) => memory[L("region_site_hit")] | (memory[L("region_site_hit") + 1] << 8);
const kit = {
  types: probeSummary.types, phases: probeSummary.phases, bindings: probeSummary.bindings, diffArgs: probeSummary.diffArgs,
};
const shutter = probeSummary.types[0];

test("the hit hook sits at the head of BROADSIDE's C1 hole; light_shot's site holds its stock JSR", () => {
  assert.equal(L("region_hit_hook"), 0x5e10, "the head of c1_free_handle_options_input_resident");
  const { hitHook, undoListBytes } = manifest.regionHooks;
  assert.equal(hitHook.bytes, L("region_hit_hook_end") - L("region_hit_hook"));
  assert.ok(hitHook.bytes <= 30, `the plan's 20-30 B (${hitHook.bytes})`);
  // VS65-216: and the shot site's two (a blocking run's, region_shot_hook).
  assert.equal(undoListBytes, 13, "nine P2 bytes, the hit site's two and the shot site's two");
  const reclaimed = manifest.menuFrontend.reclaimed.find((span) => span.name === "c1_free_handle_options_input_resident");
  // VS65-216: the shot hook follows the hit hook in the hole.
  assert.equal(L("region_shot_hook"), L("region_hit_hook_end"), "the shot hook follows the hit hook");
  assert.equal(reclaimed.address, L("region_shot_hook_end"), "the rest of the hole stays reserved");
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  assert.equal(memory[L("region_site_hit") - 1], 0x20, "a JSR");
  assert.equal(sitePointsTo(memory), WEAPON_ROLES_LIGHT_HIT, "light_shot calls the stock Light hit");
  assert.equal(L("region_site_hit"), L("light_shot") + 76, "the site's offset (light-kernel.s asserts it)");
});

// VS65-212 (T7): the Shutter (a shield phase, no cap) is the hook's first
// shipped user - its run, L5's, compiles the disposition and patches the hit
// site (tests/region-shutter.test.mjs); every other run stays as VS65-202
// built it.
const SHUTTER_LEVELS = [5]; // VS65-212: L5; VS65-213: the L6 and L9 recurrences; VS65-221: not L6; VS65-250: not L9
// VS65-236 (owner decision 2026-12-09 ~18:20): the Sever's runs (L8, L11) are
// the second user - the cap and the deflect, no shield, no shot site.
const SEVER_LEVELS = [8, 11];
test("only the Shutter's and the Sever's runs install the hit site and compile the hit disposition", () => {
  for (const run of manifest.regionRuns.runs.filter((entry) => SHUTTER_LEVELS.includes(entry.level))) {
    assert.deepEqual(run.content.kit.verbs,
      { player: false, stop: false, bottom: false, frames: true, hit: true, shield: true, cap: false, block: true },
      `level ${run.level}: shield, no cap; VS65-216: the block frame`);
    const runLabels = readLabels(`region-run-l${run.level}.lbl`);
    assert.ok(runLabels.has("_region_c_hit") && runLabels.has("_rk_spread"), `level ${run.level}: the hit C`);
    const { memory, installed } = machine({ run: fs.readFileSync(build(`region-run-l${run.level}.bin`)), index: 0 });
    assert.equal(installed.carry, false, `level ${run.level}: INSTALL answered`);
    assert.equal(memory[L("region_hook_count")], 13,
      `level ${run.level}: the nine P2 bytes, the hit site's two and (VS65-216) the shot site's two`);
    assert.equal(sitePointsTo(memory), L("region_hit_hook"), `level ${run.level}: light_shot calls the hit hook`);
  }
  for (const run of manifest.regionRuns.runs.filter((entry) => SEVER_LEVELS.includes(entry.level))) {
    assert.deepEqual(run.content.kit.verbs, { player: false, stop: false, bottom: false, frames: true, hit: true,
      shield: false, cap: true, block: true, deflect: true, guard: false, sink: true }, `level ${run.level}: the cap and the deflect (VS65-239: and the sink)`);
    const runLabels = readLabels(`region-run-l${run.level}.lbl`);
    assert.ok(runLabels.has("_region_c_hit") && runLabels.has("_rk_spread"), `level ${run.level}: the hit C`);
    const { memory, installed } = machine({ run: fs.readFileSync(build(`region-run-l${run.level}.bin`)), index: 0 });
    assert.equal(installed.carry, false, `level ${run.level}: INSTALL answered`);
    assert.equal(memory[L("region_hook_count")], 11, `level ${run.level}: the nine P2 bytes and the hit site's two`);
    assert.equal(sitePointsTo(memory), L("region_hit_hook"), `level ${run.level}: light_shot calls the hit hook`);
  }
  for (const run of manifest.regionRuns.runs.filter((entry) => ![...SHUTTER_LEVELS, ...SEVER_LEVELS].includes(entry.level))) {
    assert.equal(run.content?.kit.verbs.hit ?? false, false, `level ${run.level}: no shield, no cap`);
    const runLabels = readLabels(`region-run-l${run.level}.lbl`);
    assert.equal(runLabels.has("_region_c_hit"), false, `level ${run.level}: no hit C`);
    assert.equal(runLabels.has("_rk_spread"), false, `level ${run.level}: no hit state`);
    // The listing shows a false .ifdef's lines without bytes.
    assert.doesNotMatch(fs.readFileSync(build(`region-run-l${run.level}.lst`), "utf8"),
      /^\S+\s+\d\s+region_hit:\s*\n\S+\s+\d\s+[0-9A-F]{2} /m, `level ${run.level}: no hit veneer`);
  }
  for (const level of [2, 3, 4, 7, 9, 10, 12]) { // VS65-213: L6 carries the Shutter too; VS65-250: L9, L10, L12
    const { memory, installed } = machine({ run: fs.readFileSync(build(`region-run-l${level}.bin`)), index: 0 });
    assert.equal(installed.carry, false, `level ${level}: INSTALL answered`);
    assert.equal(memory[L("region_hook_count")], 9, `level ${level}: the nine P2 bytes only`);
    assert.equal(sitePointsTo(memory), WEAPON_ROLES_LIGHT_HIT, `level ${level}: light_shot stock`);
  }
});

test("the hit probe installs eleven site bytes; the undo list puts each back", () => {
  assert.deepEqual(probeSummary.kit.verbs,
    { player: false, stop: false, bottom: false, frames: false, hit: true, shield: true, cap: true, block: false });
  assert.ok(probeLabels.has("_region_c_hit") && probeLabels.has("_rk_spread"));
  assert.match(fs.readFileSync(build("region-run-hit-probe.lst"), "utf8"), /^\S+\s+\d\s+region_hit:\s*\n\S+\s+\d\s+[0-9A-F]{2} /m);
  const { memory, installed } = machine();
  assert.equal(installed.carry, false);
  assert.equal(memory[L("region_hook_count")], 11);
  assert.equal(sitePointsTo(memory), L("region_hit_hook"), "light_shot calls the hit hook");
  call(memory, L("region_hooks_restore"));
  assert.equal(memory[L("region_hook_count")], 0);
  assert.equal(sitePointsTo(memory), WEAPON_ROLES_LIGHT_HIT, "restored");
  // region_disarm (the boss entry, every frontend entry) restores it too.
  call(memory, L("region_run_call"), { x: FN_INSTALL });
  assert.equal(sitePointsTo(memory), L("region_hit_hook"));
  call(memory, L("region_disarm"));
  assert.equal(sitePointsTo(memory), WEAPON_ROLES_LIGHT_HIT);
  assert.equal(memory[L("region_hook_count")], 0);
});

test("a shot on the shield phase is absorbed - spent, no damage, no hit stat, the flash; outside it the stock hit", () => {
  const shut = shutter.phaseIndex.shut;
  const { memory } = machine();
  const s = flyUntil(memory, (slot) => memory[L("_light_archetype") + slot] === 0 && phaseOf(memory, slot) === shut);
  assert.equal(memory[L("_light_hp") + s], shutter.hp);
  for (const active of [BASIC, SPREAD_CENTER, SPREAD_LEFT]) {
    const shot = shoot(memory, s, active);
    const model = kitHitDisposition(kit, { type: 0, phase: shut, hp: shot.before.hp, spread: active & 0x70 });
    assert.equal(model.absorb, true);
    assert.equal(shot.carry, false, "light_shot consumed the shot");
    assert.equal(shot.spent, true, "the shot is spent");
    assert.equal(shot.hp, shutter.hp, "no damage");
    assert.equal(shot.hits, shot.before.hits, "no hit stat: a miss for accuracy");
    assert.equal(shot.flash, FLASH_PATTERN, "the survived-hit flash");
    assert.notEqual(shot.state, 0, "alive");
  }
  // The same member once the shield opens: a basic shot is the stock hit.
  flyUntil(memory, (slot) => slot === s && phaseOf(memory, slot) !== shut);
  const open = phaseOf(memory, s);
  const shot = shoot(memory, s, BASIC);
  assert.deepEqual(kitHitDisposition(kit, { type: 0, phase: open, hp: shutter.hp, spread: 0 }), { absorb: false, spread: 0 });
  assert.equal(shot.hp, shutter.hp - 1, "one point");
  assert.equal(shot.hits, shot.before.hits + 1, "one hit stat");
  assert.equal(shot.spent, true);
  assert.equal(shot.flash, FLASH_PATTERN);
});

test("the Spread cap: the first Spread hit at full HP deals one point, the next the stock Spread damage", () => {
  const shut = shutter.phaseIndex.shut;
  const { memory } = machine();
  const s = flyUntil(memory, (slot) => memory[L("_light_archetype") + slot] === 0 &&
    phaseOf(memory, slot) !== shut && phaseOf(memory, slot) !== 255 && memory[L("_light_y") + slot] >= 24);
  const bonus = memory[L("_weapon_roles_spread_light_bonus")];
  assert.equal(bonus, 1, "the stock Spread bonus on a Light (weapon-roles.c)");
  const first = shoot(memory, s, SPREAD_CENTER);
  assert.deepEqual(kitHitDisposition(kit, { type: 0, phase: phaseOf(memory, s), hp: shutter.hp, spread: 0x10 }),
    { absorb: false, spread: 0 });
  assert.equal(first.hp, shutter.hp - 1, "capped: one point, not 1 + the bonus");
  assert.equal(first.hits, first.before.hits + 1);
  // Not at full HP any more: the stock Spread hit (bonus + one), lethal here.
  assert.deepEqual(kitHitDisposition(kit, { type: 0, phase: phaseOf(memory, s), hp: shutter.hp - 1, spread: 0x10 }),
    { absorb: false, spread: 0x10 });
  const second = shoot(memory, s, SPREAD_CENTER);
  assert.equal(second.hits, second.before.hits + 1);
  assert.equal(second.hp, 0, "2 - 1 bonus - 1: the kill");
  assert.ok(second.state === 0 || second.state === 3, "dead (or its breakup deferred)");
});

test("installed, a stock Light's hit is the stock hit byte for byte (+16 cycles); a refused call is a plain hit", () => {
  // A stock Wingman wave the probe does not bind, with and without the hook.
  const run = (installHook) => {
    const { memory } = machine({ run: installHook ? probeRun : null, index: 0, archetype: "wingman" });
    const s = flyUntil(memory, (slot) => memory[L("_light_archetype") + slot] !== 0 && memory[L("_light_y") + slot] >= 32);
    // Two survived hits (HP reset to 3 before each) and a lethal one.
    const shots = [SPREAD_CENTER, BASIC, BASIC].map((active, i) => {
      memory[L("_light_hp") + s] = i < 2 ? 3 : 1;
      return shoot(memory, s, active);
    });
    const ram = Buffer.from(memory);
    return { shots, ram };
  };
  const stock = run(false);
  const hooked = run(true);
  stock.shots.forEach((shot, i) => {
    const got = hooked.shots[i];
    for (const key of ["a", "carry", "hp", "state", "hits", "spent", "flash"]) {
      assert.equal(got[key], shot[key], `shot ${i}: ${key}`);
    }
    // MEASURED: the hit hook's stock path 16 cycles; a kill adds the P2
    // score hook's 8 (installed by the same run).
    assert.equal(got.cycles - shot.cycles, i < 2 ? 16 : 16 + 8, `shot ${i}: the hook's stock path`);
  });
  assert.equal(stock.shots[0].hp, 1, "a Spread hit on a stock Light: 3 - 1 bonus - 1");
  assert.equal(stock.shots[1].hp, 2, "a basic hit: one point");
  assert.equal(stock.shots[2].hp, 0, "the kill");
  // RAM outside the window, the stack, the hit-site bytes and the undo list
  // is identical after both hits.
  const skip = (address) => (address >= WINDOW && address < 0x1180) || (address >= 0x100 && address < 0x200) ||
    (address >= L("region_hook_count") && address < L("region_hooks_restore")) ||
    [0x0c04, L("region_site_hit"), L("region_site_hit") + 1].includes(address) ||
    sitesOfInstall().includes(address);
  const differ = [];
  for (let address = 0; address < 0x10000; address += 1) {
    if (!skip(address) && stock.ram[address] !== hooked.ram[address]) differ.push(address.toString(16));
  }
  assert.deepEqual(differ, [], "no other byte differs");

  // The run gone (arm byte overwritten) with the hook still installed: a
  // region slot's shot on the shield is a plain one-point hit, Spread or not.
  const { memory } = machine();
  const shut = shutter.phaseIndex.shut;
  const s = flyUntil(memory, (slot) => memory[L("_light_archetype") + slot] === 0 && phaseOf(memory, slot) === shut);
  memory[ARM] = 0;
  const refused = shoot(memory, s, SPREAD_CENTER);
  assert.equal(refused.hp, shutter.hp - 1, "refused: no shield, no Spread bonus");
  assert.equal(refused.hits, refused.before.hits + 1);
  assert.equal(refused.spent, true);
});

// The P2 sites the probe's INSTALL patches (their bytes differ by design).
function sitesOfInstall() {
  const word = (name) => [L(name), L(name) + 1];
  return [...word("region_site_wave_arm"), ...word("region_site_tick"), L("region_site_look"),
    L("region_site_look") + 1, L("region_site_look") + 2, ...word("region_site_score")];
}

test("the hit disposition's cycles on the harness (light_shot entry to RTS)", () => {
  const shut = shutter.phaseIndex.shut;
  const measure = (installHook, active, wantShut) => {
    const { memory } = machine({ run: installHook ? probeRun : null });
    const s = flyUntil(memory, (slot) => memory[L("_light_archetype") + slot] === (installHook ? 0 : 24) &&
      memory[L("_light_y") + slot] >= 32 && (!installHook || (phaseOf(memory, slot) === shut) === wantShut));
    memory[L("_light_hp") + s] = 3;
    return shoot(memory, s, active).cycles;
  };
  const stockBasic = measure(false, BASIC);
  const stockSpread = measure(false, SPREAD_CENTER);
  const absorb = measure(true, BASIC, true);
  const normal = measure(true, BASIC, false);
  const capped = measure(true, SPREAD_CENTER, false);
  const report = { stockBasic, stockSpread, absorb, normal, capped,
    absorbDelta: absorb - stockBasic, normalDelta: normal - stockBasic, cappedDelta: capped - stockSpread };
  console.log(`# VS65-202 hit cycles ${JSON.stringify(report)}`);
  // Bounds, MEASURED on this build with margin: a region hit costs at most
  // ~200 cycles over the stock one, on a hit frame only.
  assert.ok(report.absorbDelta <= 200 && report.normalDelta <= 200 && report.cappedDelta <= 200, JSON.stringify(report));
});

test("the generator: shield and spreadCap are booleans; only a run that uses one compiles the hit", () => {
  const compiled = new Map([[2, compileLevel(level(2, probeSummary.bindings[0].index, "wingman"),
    { hullAsset: defaultHullAsset(), file: "x.json" })]]);
  const content = loadRegionContent(root, "hit-probe.json");
  const compile = (mutate) => () => {
    const copy = structuredClone(content);
    mutate(copy.source.types[0]);
    copy.source.bindings = [];
    return compileRegionContent(copy, 2, compiled, { strict: false });
  };
  assert.throws(compile((type) => { type.spreadCap = 1; }), /spreadCap must be true or false/);
  assert.throws(compile((type) => { type.phases[1].shield = "yes"; }), /shield must be true or false/);
  const plain = compile((type) => { delete type.spreadCap; type.phases.forEach((phase) => delete phase.shield); })();
  assert.match(plain.header.toString(), /#define KIT_HAS_HIT 0/);
  const shieldOnly = compile((type) => { delete type.spreadCap; })();
  assert.match(shieldOnly.header.toString(), /#define KIT_HAS_HIT 1\n#define KIT_HAS_SHIELD 1\n#define KIT_HAS_CAP 0/);
  const capOnly = compile((type) => { type.phases.forEach((phase) => delete phase.shield); })();
  assert.match(capOnly.header.toString(), /#define KIT_HAS_HIT 1\n#define KIT_HAS_SHIELD 0\n#define KIT_HAS_CAP 1/);
  assert.match(capOnly.header.toString(), new RegExp(`#define KIT_TYPE_CAP ${shutter.hp}u`), "the capped type's full HP");
  const shieldPhase = shieldOnly.kit.phases[shutter.phaseIndex.shut];
  assert.equal(shieldPhase.end & 0x80, 0x80, "the shield bit");
  assert.equal(shieldOnly.kit.phases.filter((phase) => (phase.end & 0x80) !== 0).length, 1);
});
