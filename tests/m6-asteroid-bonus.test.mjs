import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { compileLevel, defaultHullAsset, LEVEL_CORE_ADDRESS, SECTOR_ARRAY_OFFSET } from "../scripts/level-compiler.mjs";
import { atrRun, bossGateMemory, call, label, mainAddress, manifest, readLabels } from "./boss-harness.mjs";

const source = JSON.parse(readFileSync(new URL("../assets/levels/level-02.json", import.meta.url)));
const bonus = {
  kind: "space", subtype: "asteroid", rows: 200,
  hazards: { debris: 1 },
  bonusPickups: [
    { row: 8, hpos: 124, type: "score" },
    { row: 72, hpos: 92, type: "score" },
    { row: 136, hpos: 160, type: "score" },
  ],
};
const compile = (sectors) => compileLevel({ ...source, sectors }, { hullAsset: defaultHullAsset() });
const ordinary = { kind: "space", rows: 128 };

test("asteroid pickup records occupy only their 12 reserved island-page bytes", () => {
  const level = compile([bonus, ordinary]);
  assert.equal(level.core[SECTOR_ARRAY_OFFSET.kind], 0x20);
  assert.equal(level.core[SECTOR_ARRAY_OFFSET.kind + 1], 0xc0);
  assert.equal(level.core[SECTOR_ARRAY_OFFSET.waveCount], 0);
  assert.deepEqual([...level.pages.islands.subarray(0x46, 0x52)],
    [1, 124, 0x84, 9, 92, 0x84, 17, 160, 0x84, 0, 0, 0]);
  assert.ok(compile([ordinary]).pages.islands.subarray(0x46, 0x52).every((value) => value === 0));
});

test("asteroid compiler accepts one late run between the last ordinary SPACE and the boss", () => {
  const level = compile([ordinary, bonus, { kind: "boss" }]);
  assert.deepEqual([...level.core.subarray(SECTOR_ARRAY_OFFSET.kind, SECTOR_ARRAY_OFFSET.kind + 3)],
    [0x40, 0x20, 0x82]);
  assert.throws(() => compile([bonus, ordinary, bonus, { kind: "boss" }]), /one asteroid/);
  assert.throws(() => compile([ordinary, bonus]), /following sector/);
  assert.throws(() => compileLevel({ ...source, level: 1, sectors: [bonus, ordinary] },
    { hullAsset: defaultHullAsset() }), /later level/);
});

test("asteroid compiler rejects unsafe pickup records", () => {
  assert.throws(() => compile([{ ...bonus, hazards: { debris: 1, pickups: true } }, ordinary]), /ordinary hazards/);
  for (const rows of [[72, 8], [8, 64], [0], [200], [9]]) {
    const bonusPickups = rows.map((row) => ({ row, hpos: 124, type: "score" }));
    assert.throws(() => compile([{ ...bonus, bonusPickups }, ordinary]), /pickup/);
  }
  for (const hpos of [0, 255]) {
    assert.throws(() => compile([{ ...bonus, bonusPickups: [{ row: 8, hpos, type: "score" }] }, ordinary]), /hpos/);
  }
  assert.throws(() => compile([{ ...bonus, bonusPickups: [] }, ordinary]), /1–4/);
  assert.throws(() => compile([{ ...bonus, bonusPickups: [{ row: 8, hpos: 124, type: "life" }] }, ordinary]), /type/);
  assert.throws(() => compile([{ ...ordinary, bonusPickups: bonus.bonusPickups }]), /asteroid/);
});

test("late asteroid consumes due records without taking pending or active P3", () => {
  const compiled = compile([ordinary, bonus, { kind: "boss" }]);
  const main = name => label("main", name);
  const director = name => label("director", name);
  const slot = main("ENTITY_STATE") + 1;
  const type = main("ENTITY_TYPE") + 1;
  const x = main("ENTITY_X") + 1;
  const activeCount = main("ENTITY_ACTIVE_COUNT");
  const bonusLabels = readLabels("asteroid-bonus.lbl");
  const active = bonusLabels.get("_bonus_active");
  const cursor = bonusLabels.get("_bonus_cursor");
  const worldRow = readLabels("integration-glue.lbl").get("integration_director_world_row");

  for (const occupied of [1, 2]) {
    const m = bossGateMemory();
    m.set(compiled.core, LEVEL_CORE_ADDRESS);
    m.set(compiled.pages.islands, manifest.asteroidBonus.recordsAddress - 0x46);
    m[0x86b4] = 18;
    m[main("PLAYER_LIVES")] = 2;
    call(m, director("director_init"));
    assert.deepEqual([m[active], m[type], m[slot]], [0, 3, 2], "last ordinary SPACE supplies LIFE");
    if (occupied === 1) {
      call(m, main("weapon_pickup_release"));
      call(m, main("weapon_pickup_spawn_capsule_at"), { a: 96 });
    }
    assert.equal(m[slot], occupied);
    const before = [m[slot], m[type], m[x], m[activeCount]];
    const ticks = count => {
      for (let row = 0; row < count; row++) call(m, worldRow);
    };
    ticks(128);
    assert.deepEqual([m[director("_life_sector")], m[active], m[cursor]], [1, 0x20, 0]);
    ticks(8);
    assert.deepEqual([m[slot], m[type], m[x], m[activeCount]], before);
    assert.equal(m[cursor], 3, "the occupied opportunity does not retry");
    call(m, main("weapon_pickup_release"));
    ticks(64);
    assert.deepEqual([m[slot], m[type], m[x], m[cursor]], [2, 0x84, 92, 6]);
  }
});

test("score and LIFE publish distinct P3 shapes and their gameplay colours", () => {
  const m = bossGateMemory();
  const main = name => label("main", name);
  const levelTwo = manifest.sectorReader.levels.find(({ id }) => id === 2);
  m.set(atrRun(levelTwo.startSector, levelTwo.sectors), 0xa600);
  call(m, label("director", "director_init"));
  const step = readLabels("integration-glue.lbl").get("integration_director_world_row");
  for (let row = 0; row < 8; row++) call(m, step);
  const publish = () => {
    call(m, main("publish_fighter_pickup_pmg"));
    call(m, label("reader", "stats_fighter_frame"));
    const start = mainAddress("PLAYER3") + m[main("ENTITY_SCREEN_LO") + 1];
    return [...m.subarray(start, start + 16)];
  };

  const scoreMask = publish();
  assert.equal(m[0xd015], 0x1c); // VS65-51: the score diamond's pickup gold (was rust $28)
  m[main("ENTITY_TYPE") + 1] = 3;
  const lifeMask = publish();
  assert.equal(m[0xd015], 0x4c); // VS65-145: LIFE magenta (was mint $AC, the player-shot hue)
  assert.deepEqual(lifeMask, [24, 24, 24, 24, 24, 126, 255, 255, 255, 255, 126, 24, 24, 24, 24, 24]);
  assert.notDeepEqual(scoreMask, lifeMask, "the asteroid reward must have its own silhouette");
  assert.deepEqual(scoreMask, [0, 24, 24, 60, 60, 126, 126, 255, 255, 126, 126, 60, 60, 24, 24, 0]);
});

test("checked asteroid pickups score once, expire and clear on death and sector exit", () => {
  const m = bossGateMemory();
  const main = name => label("main", name);
  const director = name => label("director", name);
  const bonusLabels = readLabels("asteroid-bonus.lbl");
  const worldRow = readLabels("integration-glue.lbl").get("integration_director_world_row");
  const slot = main("ENTITY_STATE") + 1;
  const type = main("ENTITY_TYPE") + 1;
  const x = main("ENTITY_X") + 1;
  const y = main("ENTITY_Y") + 1;
  const cursor = bonusLabels.get("_bonus_cursor");
  const sector = director("_life_sector");
  const row = director("_sector_row_lo");
  const lives = main("PLAYER_LIVES");
  const boost = main("BOOST_STATE");
  const score = main("score_bcd_lo");
  const scoreHi = main("score_bcd_hi");
  const updateCapsule = () => call(m, main("update_fighter_pickup_pmg"));
  const ticks = count => {
    for (let index = 0; index < count; index++) call(m, worldRow);
  };

  const levelTwo = manifest.sectorReader.levels.find(({ id }) => id === 2);
  m.set(atrRun(levelTwo.startSector, levelTwo.sectors), 0xa600);
  m[lives] = 2;
  m[boost] = 4;
  m[score] = 0x85;
  m[scoreHi] = 0;
  m[0x86b4] = 18;
  call(m, director("director_init"));
  assert.deepEqual([m[sector], m[slot], m[cursor]], [0, 0, 0]);
  for (let shot = 0; shot < 8; shot++) call(m, main("debris_shot_reward"));
  assert.equal(m[slot], 0, "debris never produces an ordinary pickup in the asteroid run");
  assert.equal(m[scoreHi], 2, "debris keeps its ordinary 25-point reward");
  ticks(7);
  assert.equal(m[slot], 0);
  ticks(1);
  assert.deepEqual([m[slot], m[type], m[x], m[y], m[cursor]], [2, 0x84, 124, 96, 3]);
  let vcount = 0;
  const hooks = {
    read: (address) => {
      if (address === 0xd40b) return vcount++ & 1;
      if (address === 0xd300) return 0x0f;
      if (address === 0xd010) return 1;
      return m[address];
    },
  };
  const pauseLoop = main("pause_loop");
  call(m, main("enter_pause"), { hooks, stopAt: [pauseLoop] });
  for (let poll = 0; poll < 8; poll++) {
    call(m, main("pause_frontend_input_poll"), { hooks, stopAt: [pauseLoop] });
  }
  call(m, main("resume_gameplay"), { hooks, stopAt: [main("main_loop")] });
  assert.deepEqual([m[slot], m[type], m[x], m[y], m[cursor], m[row]], [2, 0x84, 124, 96, 3, 8]);
  call(m, label("kernel", "life_colour_vector"));
  assert.equal(m[0xd015], 0x1c);
  m[main("player_x")] = m[x];
  m[main("player_y")] = m[y] + 5;
  updateCapsule();
  updateCapsule();
  assert.deepEqual([m[slot], m[score], m[scoreHi], m[lives], m[boost]], [0, 0x10, 3, 2, 4]);

  ticks(64);
  assert.deepEqual([m[slot], m[x], m[cursor]], [2, 92, 6]);
  m[main("player_x")] = 220;
  for (let tick = 0; tick < 80; tick++) updateCapsule();
  assert.equal(m[slot], 0, "a missed capsule completes its bounded exposure");
  assert.equal(m[score], 0x10);
  ticks(64);
  assert.deepEqual([m[slot], m[x], m[cursor]], [2, 160, 9]);

  // Death/respawn do not reinitialize the Director's sector state.
  m[main("PLAYER_LIFECYCLE")] = 1;
  call(m, main("weapon_pickup_clear_lifecycle"));
  ticks(8);
  assert.deepEqual([m[slot], m[cursor], m[row]], [0, 9, 136]);
  m[main("PLAYER_LIFECYCLE")] = 2;
  ticks(1);
  assert.deepEqual([m[slot], m[cursor], m[row]], [0, 9, 137]);

  // Move the third threshold close to exit in a second checked-state
  // fixture to exercise exit while the slot is visibly occupied.
  const thirdThreshold = manifest.asteroidBonus.recordsAddress + 6;
  m[thirdThreshold] = 24;
  call(m, director("director_init"));
  ticks(72);
  assert.equal(m[cursor], 6);
  call(m, main("weapon_pickup_release"));
  ticks(120);
  assert.deepEqual([m[slot], m[type], m[row]], [2, 0x84, 192]);
  call(m, main("publish_fighter_pickup_pmg"));
  const plane = mainAddress("PLAYER3");
  assert.ok(m.subarray(plane, plane + 256).some(Boolean));
  ticks(8);
  assert.deepEqual([m[sector], m[slot], m[type]], [1, 0, 0]);
  assert.ok(m.subarray(plane, plane + 256).every(byte => byte === 0));
});

test("four asteroid pickups stay inside the descriptor across world-row page boundaries", () => {
  const rows = [8, 256, 1024, 2032];
  const bonusPickups = rows.map(row => ({ row, hpos: 124, type: "score" }));
  const compiled = compile([{ ...bonus, rows: 2040, bonusPickups }, ordinary]);
  const m = bossGateMemory();
  m.set(compiled.core, LEVEL_CORE_ADDRESS);
  m.set(compiled.pages.islands, manifest.asteroidBonus.recordsAddress - 0x46);
  const main = name => label("main", name);
  const slot = main("ENTITY_STATE") + 1;
  const worldRow = readLabels("integration-glue.lbl").get("integration_director_world_row");
  call(m, label("director", "director_init"));
  const admitted = [];
  for (let row = 1; row < 2040; row++) {
    call(m, worldRow);
    if (m[slot] !== 0) {
      admitted.push(row);
      call(m, main("weapon_pickup_release"));
    }
  }
  assert.deepEqual(admitted, rows);
  assert.equal(m[readLabels("asteroid-bonus.lbl").get("_bonus_cursor")], 12);
});
