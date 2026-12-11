// Owner decisions of 2026-11-19 (docs/plans/m7-content.md, "2026-11-19 owner
// changes"): a different boss every level, cycling Breaker -> Citadel -> Spine
// -> Bastion; three tiers of four levels - a tier's hit-point percentage and
// the guns that start destroyed, applied once at the boss's install; the
// region (hull style, summary art, steel) still per three levels; and the
// sector sequence of every level.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  applyCampaignLevel, BOSS_DEF_GUN_MASK_OFFSET, BOSS_DEF_HP_SCALE_OFFSET, BOSS_HP_SCALES,
  campaignBossModuleNames, campaignBossTier, compileLevel, defaultHullAsset, loadCampaign, loadLevelSource,
} from "../scripts/level-compiler.mjs";
import {
  bossGateMemory, call, includeConstants, installLevelImage, label, manifest, nmi, placeBand, readBuild, root, runBossEntry, shootAt, visibleCells,
} from "./boss-harness.mjs";

const campaign = loadCampaign();
const BOSSES = ["breaker", "citadel", "spine", "bastion"];
const NAMES = ["Blockade Breaker", "Void Citadel", "Siege Spine", "Bastion"];
const sourceOf = (level) => loadLevelSource(path.join(root, "assets", "levels", level.source));
const lbl = (name) => label("boss", name);
const main = (name) => label("main", name);
const bossDefAt = (image) => image.subarray(lbl("_boss_def") - 0xa600);
const bit = (mask, index) => ((mask >> index) & 1) === 1;
const word = (memory, lo, hi) => memory[lbl(lo)] | (memory[lbl(hi)] << 8);

test("campaign: a different boss every level, Breaker -> Citadel -> Spine -> Bastion, tiers by four levels, regions by three", () => {
  assert.deepEqual(campaign.regions.map((region) => region.key), BOSSES, "region order stays Breaker, Citadel, Spine, Bastion");
  for (const [index, level] of campaign.levels.entries()) {
    assert.equal(level.boss, BOSSES[index % 4], `level ${level.id}'s boss`);
    assert.equal(level.tier, Math.floor(index / 4) + 1, `level ${level.id}'s tier`);
    assert.equal(level.region, BOSSES[Math.floor(index / 3)], `level ${level.id}'s region`);
    const built = manifest.campaign.levels[index];
    assert.equal(built.bossRun, (index % 4) + 1, `level ${level.id}: the boss run the disk reads`);
    assert.equal(built.tier, Math.floor(index / 4) + 1, `level ${level.id}: the manifest's tier`);
    assert.equal(built.bossAsset, manifest.boss.order[index % 4], `level ${level.id}: the boss drawing`);
    const modules = JSON.parse(fs.readFileSync(path.join(root, "assets", "graphics", "boss-regions",
      `region-${built.bossAsset}`, "modules.json"), "utf8"));
    assert.equal(modules.name, NAMES[index % 4], `level ${level.id} meets the ${NAMES[index % 4]}`);
  }
});

test("the boss entry's head reads boss run (id - 1) % 4 for every level", () => {
  const head = main("boss_enter_head");
  const read = label("kernel", "boss_enter_read");
  for (let id = 1; id <= 12; id += 1) {
    const memory = installLevelImage(bossGateMemory(), id);
    // VS65-251: the head waits for line 240 (VCOUNT $77) before its blank.
    let reads = 0;
    const hooks = { read: (address) => (address === 0xd40b ? (reads++ & 1 ? 0x78 : 0x77) : undefined) };
    const cpu = call(memory, head, { stopAt: [read], hooks });
    assert.equal(cpu.pc, read, `level ${id}: the head did not reach the region read`);
    assert.equal(cpu.x, 2 + ((id - 1) % 4), `level ${id}: the directory entry of its boss's runs`);
  }
});

test("every built level image carries its tier: hpScale x the tier's percentage in quarters, the outermost gun pair on tier 1", () => {
  for (const level of campaign.levels) {
    const def = bossDefAt(readBuild(`level-${level.id}.bin`));
    const expected = campaignBossTier(campaign, level, sourceOf(level).bossDef);   // VS65-52: each level's own bossDef
    ["easy", "medium", "hard"].forEach((difficulty, index) => {
      assert.equal(def[BOSS_DEF_HP_SCALE_OFFSET + index], BOSS_HP_SCALES[expected.hpScale[difficulty]] & 0xff,
        `level ${level.id} ${difficulty}`);
    });
    const mask = def[BOSS_DEF_GUN_MASK_OFFSET] | (def[BOSS_DEF_GUN_MASK_OFFSET + 1] << 8);
    assert.equal(mask, expected.gunMask, `level ${level.id}'s gun mask`);
    if (level.tier !== 1) {
      assert.equal(mask, 0, `level ${level.id}: only tier 1 starts with guns destroyed`);
      continue;
    }
    // The outermost pulse-gun pair: the leftmost and the rightmost gun.
    const modules = campaignBossModuleNames(BOSSES.indexOf(level.boss));
    const asset = manifest.boss.order[BOSSES.indexOf(level.boss)];
    const draft = JSON.parse(fs.readFileSync(path.join(root, "assets", "graphics", "boss-regions",
      `region-${asset}`, "modules.json"), "utf8"));
    const xOf = (name) => draft.modules.find((module) => module.name === name).x;
    const guns = modules.filter((module) => module.kind === "pulse").map((module) => module.name)
      .sort((a, b) => xOf(a) - xOf(b));
    const disabled = modules.flatMap((module, index) => (bit(mask, index) ? [module.name] : []));
    assert.deepEqual(disabled.sort(), [guns[0], guns.at(-1)].sort(), `level ${level.id}: the outermost guns`);
  }
  // Today's boss (level-01.json) through each tier's percentage. VS65-52 (M8
  // T3): tier 3 is 100 % - its toughness is each level's own bossDef, and the
  // measured fights rise tier by tier (tests/boss-order-scale.test.mjs).
  const today = loadLevelSource(path.join(root, "assets", "levels", "level-01.json")).bossDef;
  const [tier1, tier2, tier3] = [1, 5, 9].map((id) => campaignBossTier(campaign, campaign.levels[id - 1], today));
  assert.deepEqual(tier2.hpScale, { easy: 0.75, medium: 1, hard: 1.25 }, "tier 2 is today's boss");
  assert.ok(tier1.hpScale.medium < 1 && tier3.hpScale.medium >= 1, "tier 1 weaker, tier 3 not weaker");
});

test("campaign tiers cannot disable a boss mechanic's switch or trigger", () => {
  for (const [boss, name, mechanic] of [
    ["citadel", "spire-l", "gravity well"],
    ["citadel", "spire-r", "gravity well"],
    ["spine", "gen-l", "force field"],
    ["bastion", "rail-l-1", "rail slide"],
  ]) {
    const invalid = structuredClone(campaign);
    invalid.bossTiers[0].disabledGuns[boss] = [name];
    const level = invalid.levels.find((entry) => entry.boss === boss);
    assert.throws(() => campaignBossTier(invalid, level),
      new RegExp(`campaign\\.json bossTiers tier 1: .*\\b${name}\\b.*${mechanic}`));
  }
});

// The install owns the laser/shot state, PMG plane, cell-address scratch,
// stack and four GTIA registers. Watch each store, including same-value ones.
function checkedLaserInstall(memory, id, seedMaskedKind = false) {
  const laserPrepare = lbl("laser_prepare");
  const gravityPrepare = lbl("gravity_render_prepare");
  const citadel = manifest.campaign.levels[id - 1].boss === "citadel";
  const hp = lbl("_boss_hp");
  const kind = lbl("_boss_kind");
  const missilePage = main("MISSILES") + main("PMG_Y_SHIFT");
  const dst = main("dst_ptr");
  const slotD = lbl("__BOSS_D_BSS_RUN__");
  const slotDSize = lbl("__BOSS_D_BSS_SIZE__");
  const shotState = lbl("laser_twin");
  const shotStateSize = lbl("boss_hostile_pos") - shotState + 1;
  const registersAndScratch = new Set([lbl("boss_record_x"), lbl("boss_column"), 0xd004, 0xd007, 0xd013, 0xd014]);
  // RE-POINTED VS65-160: the install's reset loop also blanks the near star's
  // glyph (code 1) in the region charset - 8 bytes, the divider row's frozen dot.
  const nearStarGlyph = includeConstants("boss-layout.inc").get("BOSS_CHARSET") + 8;
  const inRange = (address, start, size) => address >= start && address < start + size;
  const allowed = (address) => inRange(address, 0x100, 0x100) ||
    inRange(address, missilePage, 0x100) ||
    inRange(address, slotD, slotDSize) || inRange(address, shotState, shotStateSize) ||
    inRange(address, dst, 2) || inRange(address, nearStarGlyph, 8) || registersAndScratch.has(address) ||
    inRange(address, lbl("b2_colour"), 2);   // VS65-194: slot D's missile colours, in the lance's zero page
  let entryStack = null;
  let calls = 0;
  let writes = 0;
  const outside = new Set();
  const run = runBossEntry({
    memory,
    prepare: (ram) => installLevelImage(ram, id),
    watch: (pc, cpu) => {
      // The Citadel's cold graphics task is a separate routine entered by
      // tail jump once b2_prepare has finished all laser writes.
      if (entryStack !== null && (cpu.sp > entryStack || (citadel && pc === gravityPrepare))) entryStack = null;
      if (pc !== laserPrepare) return;
      calls += 1;
      entryStack = cpu.sp;
      if (seedMaskedKind) {
        const def = lbl("_boss_def");
        const mask = memory[def + BOSS_DEF_GUN_MASK_OFFSET] | (memory[def + BOSS_DEF_GUN_MASK_OFFSET + 1] << 8);
        assert.notEqual(mask, 0, `level ${id}: requires a tier mask`);
        for (let index = 0; index < memory[lbl("_boss_count")]; index += 1) {
          if (bit(mask, index)) {
            assert.equal(memory[hp + index], 0, `level ${id}: seeded module ${index} has no HP`);
            memory[kind + index] = 2;   // stale BOSS_KIND_EMITTER from the banner's RAM
          }
        }
      }
    },
    onWrite: (address) => {
      if (entryStack === null) return;
      writes += 1;
      if (!allowed(address)) outside.add(address);
    },
  });
  assert.equal(run.end, "main_loop", `level ${id}: boss entry completed`);
  assert.equal(calls, 1, `level ${id}: observed laser_prepare once`);
  assert.ok(writes >= 256, `level ${id}: captured the PMG clear`);
  assert.deepEqual([...outside].sort((a, b) => a - b).map((address) => `$${address.toString(16)}`), [],
    `level ${id}: laser_prepare stores outside its owned state`);
  for (const index of run.memory.subarray(lbl("boss_laser_module"), lbl("boss_laser_module") + 4)) {
    if (index !== 0xff) assert.ok(run.memory[hp + index] > 0, `level ${id}: laser assigned to dead module ${index}`);
  }
  return run.memory;
}

test("a masked pulse gun with a stale emitter kind cannot write outside laser_prepare's state", () => {
  checkedLaserInstall(bossGateMemory(), 2, true);
});

test("successive boss installs in the same RAM keep laser_prepare's writes bounded", () => {
  for (let id = 1; id <= 4; id += 1) {
    const memory = bossGateMemory();
    assert.equal(checkedLaserInstall(memory, id), memory);
    assert.equal(checkedLaserInstall(memory, id + 4), memory);
  }
  // Also replace one boss with a different boss that has a tier mask.
  const memory = checkedLaserInstall(bossGateMemory(), 1);
  assert.equal(checkedLaserInstall(memory, 2), memory);
});

// The real entry on a level's own image: its boss and its tier.
function entered(id) {
  const run = runBossEntry({ prepare: (memory) => installLevelImage(memory, id) });
  assert.equal(run.end, "main_loop", `level ${id}'s boss entry`);
  return run.memory;
}

function tableRecord(memory, index) {
  const record = lbl("_boss_module_table") + 12 * index;
  const height = memory[record + 3];
  return { x: memory[record], row: memory[record + 1], width: memory[record + 2], rows: height & 15, cavity: height >> 4 };
}

test("a tier is applied once at the install: disabled guns start destroyed and drawn gone; nothing reads the tier again", () => {
  const cavityCode = label("boss", "_boss_tables") + 14;   // BOSS_T_CAVITY
  const bandRow = (memory, row) => memory[lbl("boss_band_lo") + row] | (memory[lbl("boss_band_hi") + row] << 8);
  for (let id = 1; id <= 4; id += 1) {
    const tiered = entered(id);
    const neutral = runBossEntry({ prepare: (memory) => { memory[0xa603] = id; } }).memory;
    const def = lbl("_boss_def");
    const mask = tiered[def + BOSS_DEF_GUN_MASK_OFFSET] | (tiered[def + BOSS_DEF_GUN_MASK_OFFSET + 1] << 8);
    assert.notEqual(mask, 0, `level ${id} disables guns`);
    const count = tiered[lbl("_boss_count")];
    const masked = [...Array(count).keys()].filter((index) => bit(mask, index));
    for (const index of masked) {
      assert.equal(tiered[lbl("_boss_hp") + index], 0, `level ${id}: module ${index} starts destroyed`);
      for (const [lo, hi] of [["_boss_alive_lo", "_boss_alive_hi"], ["_boss_armed_lo", "_boss_armed_hi"]]) {
        assert.ok(!bit(word(tiered, lo, hi), index), `level ${id}: module ${index} in ${lo.slice(6, -3)}`);
      }
      const { x, row, width, rows, cavity } = tableRecord(tiered, index);
      for (let r = 0; r < rows; r += 1) {
        const cells = [...tiered.subarray(bandRow(tiered, row + r) + x, bandRow(tiered, row + r) + x + width)];
        assert.deepEqual(cells, Array(width).fill(r < cavity ? tiered[cavityCode] : 0),
          `level ${id}: module ${index} row ${r} is not its gone look`);
      }
      for (let column = x; column < x + width; column += 1) {
        assert.notEqual(tiered[lbl("boss_column_map") + column], index, `level ${id}: a shot still meets module ${index}`);
      }
    }
    assert.equal(tiered[lbl("_boss_weapons_left")], neutral[lbl("_boss_weapons_left")] - masked.length,
      `level ${id}: the defeat waits for every other weapon, not the disabled ones`);
    assert.equal(tiered[lbl("_boss_armour_left")], neutral[lbl("_boss_armour_left")],
      `level ${id}: the disabled guns are not armour either`);
    // The hit points: the composed scale, every live module.
    const tierQuarters = (tiered[def + BOSS_DEF_HP_SCALE_OFFSET + 1] << 24) >> 24;
    const neutralQuarters = (neutral[def + BOSS_DEF_HP_SCALE_OFFSET + 1] << 24) >> 24;
    // VS65-52 (M8 T3): the tier's 80 % composes with the level's own bossDef
    // (level 1's MEDIUM 1.25 x 0.8 = 1, today's scale), so the install carries
    // the composed scale, and the hit points follow it.
    const level = campaign.levels[id - 1];
    const quarters = BOSS_HP_SCALES[campaignBossTier(campaign, level, sourceOf(level).bossDef).hpScale.medium];
    assert.equal(tierQuarters, (quarters << 24) >> 24, `level ${id}: the tier's composed MEDIUM scale`);
    for (let index = 0; index < count; index += 1) {
      if (bit(mask, index) || neutral[lbl("_boss_hp") + index] < 4) continue;
      const [ours, today] = [tiered[lbl("_boss_hp") + index], neutral[lbl("_boss_hp") + index]];
      assert.ok(Math.sign(ours - today) === Math.sign(tierQuarters - neutralQuarters),
        `level ${id}: module ${index} has ${ours} hit points against today's ${today}`);
    }
    // Once: the fight's frames never read the tier's bytes again.
    const reads = [];
    const hooks = { read: (address) => { if (address >= def + BOSS_DEF_HP_SCALE_OFFSET && address < def + 5) reads.push(address);
      if (address === def + BOSS_DEF_GUN_MASK_OFFSET || address === def + BOSS_DEF_GUN_MASK_OFFSET + 1) reads.push(address); } };
    const memory = Uint8Array.from(tiered);
    placeBand(memory, 32);
    const before = [...memory.subarray(lbl("_boss_hp"), lbl("_boss_hp") + count)];
    for (let f = 0; f < 40; f += 1) frame(memory, hooks);
    assert.deepEqual(reads, [], `level ${id}: a fight frame read the tier's bytes`);
    assert.deepEqual([...memory.subarray(lbl("_boss_hp"), lbl("_boss_hp") + count)], before,
      `level ${id}: hit points changed with no shot`);
  }
});

// One fight frame, as tests/boss-region-2.test.mjs runs it.
function frame(memory, hooks = null) {
  memory[main("PLAYER_LIFECYCLE")] = 0;
  memory[main("PLAYER_LIFECYCLE") + 1] = 3;
  memory[main("loader_dli_phase")] = 0;
  memory[main("frame_counter")] = (memory[main("frame_counter")] + 1) & 0xff;
  const h = hooks === null ? {} : { hooks };
  nmi(memory, lbl("boss_dli"), h);
  call(memory, lbl("boss_update"), h);
  memory[0xd40b] = 0x77;
  call(memory, manifest.overlays.capitalVectors.address + 8 * 3, { ...h, stopAt: [lbl("boss_death_read")] });
  call(memory, lbl("boss_motion"), h);
  nmi(memory, lbl("boss_dli"), h);
  nmi(memory, lbl("boss_dli"), h);
}

// The shot's own frame, as tests/boss-region-3.test.mjs meets one: the band
// where placeBand put it (no DLI, no drift between the aim and the hit).
function shotFrame(memory) {
  memory[main("PLAYER_LIFECYCLE")] = 0;
  memory[main("PLAYER_LIFECYCLE") + 1] = 3;
  call(memory, lbl("boss_update"));
  memory[0xd40b] = 0x77;
  call(memory, manifest.overlays.capitalVectors.address + 8 * 3, { stopAt: [lbl("boss_death_read")] });
}

test("every tier stays defeatable: each level's boss falls when its last weapon module is destroyed", () => {
  for (let id = 1; id <= 12; id += 1) {
    const memory = entered(id);
    const count = memory[lbl("_boss_count")];
    for (let f = 0; f < 2; f += 1) frame(memory);        // the block's state (Spine's field) on the map
    let kills = 0;
    let shots = 0;
    let idle = 0;
    const mapped = (index) => [...Array(64).keys()].filter((c) => memory[lbl("boss_column_map") + c] === index);
    while (memory[lbl("_boss_phase")] === 0) {
      assert.ok(kills <= count && shots <= 4 * count, `level ${id}: the fight never ends`);
      const exposed = word(memory, "_boss_exposed_lo", "_boss_exposed_hi");
      let shot = null;
      for (let index = 0; index < count && shot === null; index += 1) {
        if (memory[lbl("_boss_hp") + index] === 0 || !bit(exposed, index)) continue;
        for (const column of mapped(index)) {
          placeBand(memory, Math.max(0, Math.min(96, 4 * column - 96)));
          const { left, right } = visibleCells(memory[lbl("boss_shown_pos")]);
          if (column >= left && column <= right && memory[lbl("boss_column_map") + column] === index) {
            shot = { index, column };
            break;
          }
        }
      }
      if (shot === null) {
        // Bastion's rails slide a gun into place over many frames.
        idle += 1;
        assert.ok(idle <= 30, `level ${id}: no module can be hit, ${memory[lbl("_boss_weapons_left")]} weapons left`);
        for (let f = 0; f < 20; f += 1) frame(memory);
        continue;
      }
      idle = 0;
      memory[lbl("_boss_hp") + shot.index] = 1;
      shootAt(memory, shot.column, 0);
      shotFrame(memory);
      shots += 1;
      // A block can hold a column for a few frames (Spine's field clears its
      // half column by column): the shot is absorbed and the next one tries.
      if (memory[lbl("_boss_hp") + shot.index] === 0) kills += 1;
      for (let f = 0; f < 12 && memory[lbl("_boss_phase")] === 0; f += 1) frame(memory);
    }
    assert.ok(kills > 0, `level ${id}`);
  }
});

test("campaign sector sequences keep the opening tutorial, late rearguards and longer capitals", () => {
  const hullAsset = defaultHullAsset();
  const letters = [];
  const rows = [];
  for (const level of campaign.levels) {
    const file = path.join(root, "assets", "levels", level.source);
    const compiled = compileLevel(applyCampaignLevel(loadLevelSource(file), level, file), { hullAsset, file });
    letters.push(compiled.sectors.map((sector) => (sector.kindName === "capital" ? "C" : sector.kindName === "boss" ? "B"
      : sector.subtypeName === "asteroid" ? "A" : "S")).join(""));
    rows.push(compiled.geometry.hullRows);
    const image = readBuild(`level-${level.id}.bin`);
    assert.deepEqual(compiled.core, image.subarray(0x400, 0x500), `level ${level.id}: the built image is this sequence`);
  }
  // Level 2 keeps its opening asteroid tutorial. L7, L9, L10 and L11 fly an
  // elite rearguard between the post-capital swarm and asteroid run.
  assert.deepEqual(letters, [
    "SSCSB", "ASSCSB", "SSCSB",
    "SSSCSAB", "SSSCSAB", "SSSCSAB",
    "SSSCSSAB", "SSSCSAB", "SSSCSSAB",
    "SSSCSSAB", "SSSCSSAB", "SSSCSAB",
  ]);
  assert.deepEqual(rows.slice(0, 6), Array(6).fill(480));
  for (let index = 6; index < 12; index += 1) assert.ok(rows[index] > rows[index - 1], `level ${index + 1}'s capital is longer`);
  assert.equal(rows[11], 960);
  assert.equal(campaign.levels[0].repairDock.sector, letters[0].indexOf("C"), "level 1's dock stays in its capital");
});
