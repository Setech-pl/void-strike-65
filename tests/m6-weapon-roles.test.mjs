import assert from "node:assert/strict";
import test from "node:test";
import { executeShieldBoosterTrace } from "../scripts/weapon-pickup-runtime.mjs";
import {
  atrRun, bossGateMemory, call, label, manifest, readLabels,
} from "./boss-harness.mjs";

const main = name => label("main", name);
const director = name => label("director", name);
const roleLabels = readLabels("weapon-roles.lbl");
const roles = name => roleLabels.get(name);
const active = main("FIGHTER_PROJECTILE_ACTIVE");
const boost = main("BOOST_STATE");

test("M6 boosters load 600/600/300 active frames", () => {
  const shield = executeShieldBoosterTrace();
  assert.equal(shield.activation.timer, 300);
  assert.deepEqual(shield.replacements.slice(0, 4).map(({ state, timer }) => [state, timer]),
    [[3, 600], [5, 300], [5, 300], [4, 600]]);
});

test("fighter extension publishes the checked wire image using only the roles share", () => {
  const overlay = manifest.weaponRoles;
  const m = bossGateMemory();
  assert.deepEqual([overlay.address, overlay.startSector, overlay.sectors], [0x5a78, 224, 3]);
  assert.ok(overlay.bytes <= 216);
  assert.deepEqual(Buffer.from(m.subarray(overlay.address, overlay.address + 384)), atrRun(224, 3));
  const bonus = manifest.asteroidBonus;
  assert.equal(bonus.address, overlay.address + overlay.capacityBytes);
  const run = atrRun(224, 3);
  assert.ok(run.subarray(overlay.bytes, overlay.capacityBytes).every(byte => byte === 0));
  assert.ok(run.subarray(overlay.capacityBytes + bonus.bytes).every(byte => byte === 0));
  assert.ok(atrRun(251, 14).subarray(1536).every(byte => byte === 0));
});

test("Rapid launch tags travel with the shot through replacement and slot reuse", () => {
  const m = bossGateMemory();
  const fire = () => call(m, main("allocate_player_fighter_projectile"));
  m[boost] = 3;
  fire();
  m[boost] = 5;
  fire();
  m[boost] = 0;
  fire();
  assert.deepEqual([...m.subarray(active, active + 3)], [0x81, 1, 1]);
  call(m, main("clear_player_fighter_projectiles"));
  assert.deepEqual([...m.subarray(active, active + 5)], [0, 0, 0, 0, 0]);
  fire();
  assert.equal(m[active], 1);
});

test("Heavy hit veneer preserves X, uses its projectile tag and sets the canonical credit", () => {
  const m = bossGateMemory();
  const pending = main("ENEMY_PENDING_DAMAGE");
  const source = main("ENEMY_PENDING_SOURCE");
  m[main("ENEMY_MEMBER_STATE")] = 1;
  m[main("ENEMY_TARGET_SLOT")] = 0;
  let largestDelta = 0;
  for (const [shape, armour, expected] of [[0, 0, 1], [1, 0, 1], [0, 32, 2], [2, 0, 2]]) {
    m[main("ENEMY_ARCHETYPE")] = shape;
    m[director("_heavy_armoured")] = armour;
    for (const tag of [1, 0x11, 0x81]) {
      m[active + 4] = tag;
      m[pending] = 0;
      m[source] = 0xff;
      m[boost] = tag === 0x81 ? 4 : 3;
      const hit = call(m, roles("weapon_roles_heavy_hit"), { a: tag, x: 4, watch: (_pc, cpu) => {
        // Set N once as the caller's LDA ACTIVE,X does.
        if (cpu.cycles === 0 && tag & 0x80) cpu.p |= 0x80;
      } });
      assert.equal(hit.x, 4);
      assert.equal(m[pending], tag === 0x81 ? expected : 1);
      assert.equal(m[source], 0);
      m[pending] = 0;
      m[source] = 0xff;
      const base = call(m, main("queue_enemy_damage"), { a: 1, x: 4, y: 0 });
      largestDelta = Math.max(largestDelta, hit.cycles - base.cycles + 2);
    }
  }
  assert.ok(largestDelta * 5 <= 156, `five Heavy hits add ${largestDelta * 5} instruction cycles`);
  console.log(`Heavy linked hit delta: ${largestDelta} cycles, five hits ${largestDelta * 5}`);
});

test("five colliding Rapid shots queue ten damage and score one Heavy kill", () => {
  const m = bossGateMemory();
  const pending = main("ENEMY_PENDING_DAMAGE");
  m[main("ENEMY_ARCHETYPE")] = 2;
  m[main("ENEMY_ACTIVE")] = 1;
  m[main("ENEMY_MEMBER_STATE")] = 1;
  m[main("ENEMY_LIVE_COUNT")] = 1;
  m[main("ENEMY_HP")] = 5;
  m[main("ENEMY_X")] = 124;
  m[main("ENEMY_Y")] = 80;
  m[main("ENEMY_PENDING_SOURCE")] = 0xff;
  m[director("enemy_profile_score_bcd")] = 0x50;
  for (let slot = 0; slot < 5; slot++) {
    m[active + slot] = 0x81;
    m[main("FIGHTER_PROJECTILE_X") + slot] = 128;
    m[main("FIGHTER_PROJECTILE_Y") + slot] = 85;
    m[main("FIGHTER_PROJECTILE_LIFETIME") + slot] = 32;
  }
  call(m, main("update_fighter_projectiles"));
  assert.equal(m[pending], 10);
  assert.deepEqual([...m.subarray(active, active + 5)], [0, 0, 0, 0, 0]);
  m[main("score_bcd_lo")] = 0;
  call(m, main("resolve_enemy_damage"));
  const scoreAfter = m[main("score_bcd_lo")];
  assert.equal(scoreAfter, 0x50);
  assert.equal(m[main("ENEMY_HP")], 0);
  assert.equal(m[main("ENEMY_MEMBER_STATE")], 0);
  call(m, main("resolve_enemy_damage"));
  assert.equal(m[main("score_bcd_lo")], scoreAfter);
});

test("each Spread pattern adds up to one Light damage outside the boss and credits one hit", () => {
  for (const [flag, valid, hp, left] of [
    [1, 1, 3, 2], [0x81, 1, 3, 2],
    [0x11, 1, 3, 1], [0x21, 1, 3, 1], [0x41, 1, 3, 1],
    [0x11, 1, 2, 0], [0x11, 1, 1, 0], [0x11, 0, 3, 2],
  ]) {
    const m = bossGateMemory();
    const lightHp = director("light_hp");
    m[0x86b3] = valid;
    m[boost] = 3;
    m[lightHp] = hp;
    m[director("light_slot_limit")] = 1;
    m[director("light_state")] = 1;
    m[director("light_x")] = 124;
    m[director("light_y")] = 80;
    m[active] = flag;
    m[main("FIGHTER_PROJECTILE_X")] = 128;
    m[main("FIGHTER_PROJECTILE_Y")] = 84;
    let visits = 0;
    const hit = call(m, label("kernel", "light_shot"), { watch: pc => {
      if (pc === roles("weapon_roles_light_hit")) visits++;
    } });
    assert.equal(visits, 1);
    assert.equal(hit.x, 0);
    assert.equal(m[active], 0);
    assert.equal(m[lightHp], left);
    assert.equal(m[0xae], 1, "one PairShot accuracy credit irrespective of damage");
    call(m, main("update_fighter_projectiles"));
    assert.equal(m[0xae], 1);
  }
});


test("five matched Light hits fit the padded instruction budget", () => {
  const m = bossGateMemory();
  m[0x86b3] = 1;
  m[director("light_slot")] = 0;
  const hp = director("light_hp");
  const baseline = Uint8Array.from(m);
  baseline[hp] = m[hp] = 3;
  const original = call(baseline, 0xa01b); // frozen stats vector, after the shot clear
  const spread = call(m, roles("weapon_roles_light_hit"), { a: 0x10 });
  // The hook added LDA abs,X and AND #mask (6 cycles). The old caller spent
  // seven cycles clearing the shot before the stats vector.
  const delta = spread.cycles - original.cycles + 6 - 7;
  assert.equal(m[hp], 1);
  assert.equal(baseline[hp], 2);
  assert.ok(delta * 5 <= 156, `five Light hits add ${delta * 5} instruction cycles`);
  console.log(`Light linked hit delta: ${delta} cycles, five hits ${delta * 5}`);
});
