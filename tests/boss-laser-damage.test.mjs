// VS65-150 (owner smoke on the 65XE, 2026-11-29: "on the first boss the laser
// does not damage the player"). A live beam over the ship must cost the hull
// the level's laserDamage for the difficulty - on every campaign level (every
// boss and tier), every laser the level arms and every difficulty - and the
// warning must cost nothing.
//
// The defect: laser_collide spent the firing's one hit (boss_laser_fired) on
// a call that apply_player_damage refused because the player's post-hit
// cooldown (25 frames) was still running - a boss pulse just before the beam
// met the ship left the whole 50-frame beam harmless (MEASURED on the
// emulator: 8 of 226 crossing beams on the twelve boss routes). RED on
// 866a2a2: the "cooldown" case below never loses hull. GREEN after.
//
// The real routines on each level's own boss entry: the beam's HPOS comes
// from the band DLI's publish (laser_publish), the frames from boss_update's
// order - the cooldown counted down, then laser_collide.
import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";

import { BOSS_LASER_DAMAGE_DEFAULTS, loadCampaign, loadLevelSource } from "../scripts/level-compiler.mjs";
import { call, installLevelImage, label, mainAddress, placeBand, root, runBossEntry } from "./boss-harness.mjs";

const lbl = (name) => label("boss", name);
const main = (name) => label("main", name);
const campaign = loadCampaign();
const DIFFICULTIES = ["easy", "medium", "hard"];
const LASER_BEAM = 2;
const LASER_WARN = 1;
const BEAM_FRAMES = 50;
const COOLDOWN = 25;           // the shared post-hit gate (BROADSIDE_DAMAGE_COOLDOWN)
const HULL = 10;
const BOOSTER_SLOT = 2;        // WEAPON_BOOSTER_SLOT (scripts/entity-effects.mjs)
const SHIELD_STATE = 5;        // WEAPON_PICKUP_STATE_SHIELD

const damageOf = (level) => ({
  ...BOSS_LASER_DAMAGE_DEFAULTS,
  ...(loadLevelSource(path.join(root, "assets", "levels", level.source)).bossDef?.laserDamage ?? {}),
});

const entries = new Map();
function entered(id) {
  if (!entries.has(id)) {
    const run = runBossEntry({ prepare: (memory) => installLevelImage(memory, id) });
    assert.equal(run.end, "main_loop", `level ${id}'s boss entry`);
    entries.set(id, run.memory);
  }
  return Uint8Array.from(entries.get(id));
}

// One laser of the level in `state` over a centred ship, the player ALIVE with
// a whole hull and `cooldown` frames of the post-hit gate left; then `frames`
// frames of boss_update's order. The hull after each frame.
function fly(id, laser, difficulty, { state = LASER_BEAM, cooldown = 0, frames = BEAM_FRAMES } = {}) {
  const memory = entered(id);
  memory[main("DIFFICULTY_SETTING")] = difficulty;
  const centre = memory[lbl("boss_laser_centre") + laser];
  // The band placed so the beam is mid-screen (HPOS ~128), then published.
  placeBand(memory, Math.max(0, centre - 2 + 32 - 128));
  for (let other = 0; other < 4; other += 1) {
    memory[lbl("boss_laser_state") + other] = other === laser ? state : 0;
    memory[lbl("boss_laser_edge") + other] = other === laser ? centre - 2 : 0;
    memory[lbl("boss_laser_fired") + other] = 0;
  }
  call(memory, lbl("laser_publish"));
  const hpos = memory[lbl("boss_laser_hpos") + laser];
  assert.ok(hpos >= 48 && hpos <= 204, `level ${id} laser ${laser}: the beam is on screen (HPOS ${hpos})`);
  memory[main("player_x")] = hpos - 6;           // the beam over the drawn ship's middle
  memory[main("PLAYER_LIFECYCLE")] = 0;          // ALIVE
  memory[main("PLAYER_LIFECYCLE") + 1] = 3;      // lives
  memory[mainAddress("BROAD_PLAYER_HEALTH")] = HULL;
  memory[mainAddress("BROAD_DAMAGE_COOLDOWN")] = cooldown;
  memory[mainAddress("BROAD_DAMAGE_APPLIED")] = 0;
  memory[main("ENTITY_STATE") + BOOSTER_SLOT] = 0;   // no Shield running
  const hull = [];
  for (let frame = 0; frame < frames; frame += 1) {
    const gate = mainAddress("BROAD_DAMAGE_COOLDOWN");
    if (memory[gate] !== 0) memory[gate] -= 1;   // boss_update, before laser_frame
    memory[mainAddress("BROAD_DAMAGE_APPLIED")] = 0;   // the main loop, every frame
    if (memory[main("PLAYER_LIFECYCLE")] !== 0) break;   // laser_frame holds the lasers
    call(memory, lbl("laser_collide"));
    hull.push(memory[mainAddress("BROAD_PLAYER_HEALTH")]);
  }
  return hull;
}

const lasersOf = (id) => {
  const memory = entered(id);
  return [0, 1, 2, 3].filter((laser) => memory[lbl("boss_laser_module") + laser] !== 0xff);
};

test("every campaign boss arms at least one laser", () => {
  for (const level of campaign.levels) {
    assert.ok(lasersOf(level.id).length > 0, `level ${level.id} (${level.boss}, tier ${level.tier}) arms no laser`);
  }
});

test("a live beam over the ship costs the level's laserDamage on every boss, tier, laser and difficulty", () => {
  for (const level of campaign.levels) {
    const damage = damageOf(level);
    for (const laser of lasersOf(level.id)) {
      for (const [difficulty, name] of DIFFICULTIES.entries()) {
        const hull = fly(level.id, laser, difficulty);
        const expected = Math.max(0, HULL - damage[name]);
        assert.equal(hull[0], expected,
          `level ${level.id} laser ${laser} ${name}: hull ${HULL} -> ${hull[0]} on the beam's first frame, not ${expected}`);
        assert.equal(Math.min(...hull), expected, `level ${level.id} laser ${laser} ${name}: once a firing`);
      }
    }
  }
});

test("a beam that meets the ship inside the post-hit cooldown still hits once the cooldown ends", () => {
  for (const level of campaign.levels) {
    const damage = damageOf(level);
    for (const laser of lasersOf(level.id)) {
      for (const [difficulty, name] of DIFFICULTIES.entries()) {
        for (const cooldown of [1, 12, COOLDOWN - 1]) {
          const hull = fly(level.id, laser, difficulty, { cooldown });
          const expected = Math.max(0, HULL - damage[name]);
          // The gate counts down before the beam's test, so a cooldown of c
          // frames left holds the hit back c - 1 frames.
          assert.ok(hull.slice(0, cooldown - 1).every((value) => value === HULL),
            `level ${level.id} laser ${laser} ${name}: a hit inside the cooldown (${cooldown})`);
          assert.equal(hull.at(-1), expected,
            `level ${level.id} laser ${laser} ${name}: the beam met the ship with ${cooldown} cooldown frames ` +
            `left and the hull ended at ${hull.at(-1)}, not ${expected} (the firing was spent on the refused call)`);
        }
      }
    }
  }
});

test("the warning line over the ship costs nothing on any boss or difficulty", () => {
  for (const level of campaign.levels) {
    for (const laser of lasersOf(level.id)) {
      for (let difficulty = 0; difficulty < 3; difficulty += 1) {
        const hull = fly(level.id, laser, difficulty, { state: LASER_WARN, frames: 30 });
        assert.ok(hull.every((value) => value === HULL), `level ${level.id} laser ${laser}: the warning hurt`);
      }
    }
  }
});

test("a running Shield still absorbs the firing", () => {
  const id = 1;
  const laser = lasersOf(id)[0];
  const memory = entered(id);
  memory[main("DIFFICULTY_SETTING")] = 1;
  const centre = memory[lbl("boss_laser_centre") + laser];
  placeBand(memory, Math.max(0, centre - 2 + 32 - 128));
  memory[lbl("boss_laser_state") + laser] = LASER_BEAM;
  memory[lbl("boss_laser_edge") + laser] = centre - 2;
  memory[lbl("boss_laser_fired") + laser] = 0;
  call(memory, lbl("laser_publish"));
  memory[main("player_x")] = memory[lbl("boss_laser_hpos") + laser] - 6;
  memory[main("PLAYER_LIFECYCLE")] = 0;
  memory[mainAddress("BROAD_PLAYER_HEALTH")] = HULL;
  memory[mainAddress("BROAD_DAMAGE_COOLDOWN")] = 0;
  memory[mainAddress("BROAD_DAMAGE_APPLIED")] = 0;
  memory[main("ENTITY_STATE") + BOOSTER_SLOT] = SHIELD_STATE;
  call(memory, lbl("laser_collide"));
  assert.equal(memory[mainAddress("BROAD_PLAYER_HEALTH")], HULL, "the Shield took the hit");
  assert.equal(memory[lbl("boss_laser_fired") + laser], 1, "and the firing is spent");
});
