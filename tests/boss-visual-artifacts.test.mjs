// VS65-160 (v0.5.1; the owner's hardware smoke of v0.5.0, 2026-12-01): the
// boss fight's visual artifacts, each pinned at the routine that caused it.
//
// 1. The warning was the beam: its last third was 4 colour clocks - the beam's
//    width - in the warning's white / gold, so the beam seemed to start gold.
//    Only the beam is 4 clocks; the warning is 1, then 2 (laser_place).
// 2. The VOID LANCE's reticle (P1) changed colour with the laser: P1 shares
//    COLPM1 with M1, and a lone laser took M1. The first missile slot - the one
//    a lone laser takes - is M2 now (the slot order, and the Y laser_admit's
//    loop counts with, as v0.5.0), and a warning cut short gives its missile
//    the beam's $46 back (laser_cool).
// 3. A bright dot over the hull's top beam: the install's copy of the
//    starfield's codes for the divider row froze the near star's point (its
//    glyph moves in CHARSET only). The region charset's copy is blank now.
// 4. A grey bar left under the hull: the b3 hit flash toggles bit 7 of every
//    non-blank cell of the struck module, a player shot drawn in a blank cell
//    there too; the late restore no longer knew the toggled code, dropped its
//    record and the shot glyph stayed. The restores read the code without
//    bit 7 (boss_shots_late, laser_hostile_shots).
//
// Runs on the 6502 harness over the default build's images.
import assert from "node:assert/strict";
import test from "node:test";

import { bossBandRowAddress } from "../scripts/boss-assets.mjs";
import { call, label, includeConstants, mainAddress, placeBand, readBuild, runBossEntry } from "./boss-harness.mjs";

const layout = includeConstants("boss-layout.inc");
const BOSS_CHARSET = layout.get("BOSS_CHARSET");
// BOSS_T_SHOT_CODE = BOSS_TABLES+15 (an expression, so not in includeConstants' map).
const shotCodeAddress = (() => {
  const match = /^BOSS_T_SHOT_CODE\s*=\s*BOSS_TABLES\+(\d+)/m.exec(readBuild("boss-layout.inc").toString("utf8"));
  assert.ok(match, "boss-layout.inc has BOSS_T_SHOT_CODE");
  return layout.get("BOSS_TABLES") + Number(match[1]);
})();
const STAR_NEAR_POINT = Number(/^STAR_NEAR_POINT\s*=\s*(\d+)/m.exec(readBuild("starfield.inc").toString("utf8"))?.[1]);

const lbl = (name) => label("boss", name);
const main = (name) => mainAddress(name);
const LASERS = 4, WARN = 1, BEAM = 2, IDLE_COLOUR = 0x9e;
// VS65-181 (critic G2): the live beam is $4A; $46 stays the missiles' idle colour.
// VS65-185 (critic round 3 M1/m2: the beam the brightest state): $4C.
const LIVE_IDLE_COLOUR = 0x4c;
const COLPM1 = 0xd013, COLPM2 = 0xd014, HPOSM1 = 0xd005, HPOSM2 = 0xd006;

let entry = null;
function fortress() {
  if (entry === null) entry = runBossEntry();
  const memory = Uint8Array.from(entry.memory);
  placeBand(memory, 32);
  return memory;
}
test("1: every warning frame is 1 or 2 colour clocks wide at every difficulty; only the beam is 4", () => {
  for (const difficulty of [0, 1, 2]) {
    const memory = fortress();
    memory[main("DIFFICULTY_SETTING")] = difficulty;
    const laser = [...Array(LASERS).keys()].find((i) => memory[lbl("boss_laser_module") + i] !== 0xff);
    assert.notEqual(laser, undefined, "the fortress has an emitter");
    call(memory, lbl("laser_begin"), { x: laser });
    const warning = memory[lbl("boss_laser_timer") + laser];
    assert.ok(warning >= 3, `a ${warning}-frame warning`);
    const missile = memory[lbl("b2_missile") + laser];
    assert.ok(missile === 1 || missile === 2, "the warning took a missile");
    const widths = [];
    for (let t = warning; t >= 1; t -= 1) {
      memory[lbl("boss_laser_timer") + laser] = t;
      memory[lbl("boss_laser_sizem")] = 0;
      call(memory, lbl("laser_place"), { x: laser });
      widths.push((memory[lbl("boss_laser_sizem")] >> (2 * (3 - missile))) & 3);   // slot 1 is M2
      const edge = memory[lbl("boss_laser_edge") + laser];
      const centre = memory[lbl("boss_laser_centre") + laser];
      assert.equal(centre - edge, widths.at(-1) === 0 ? 0 : 1, "the warning line centred on the emitter");
    }
    assert.ok(widths.every((w) => w === 0 || w === 1), `difficulty ${difficulty}: warning widths ${widths.join("")}`);
    assert.equal(widths[0], 0, "the warning starts one clock wide");
    assert.equal(widths.at(-1), 1, "and ends two clocks wide, never the beam's four");
    const thin = widths.filter((w) => w === 0).length;
    assert.equal(thin, warning - Math.ceil(2 * warning / 3) + 1, `the thin line is the first third: ${thin} of ${warning}`);
    memory[lbl("boss_laser_state") + laser] = BEAM;
    memory[lbl("boss_laser_sizem")] = 0;
    call(memory, lbl("laser_place"), { x: laser });
    assert.equal((memory[lbl("boss_laser_sizem")] >> (2 * (3 - missile))) & 3, 3, "the beam: four clocks");
    assert.equal(memory[lbl("b2_colour") + missile - 1], LIVE_IDLE_COLOUR, "the beam: $4A from its first frame");
  }
});

test("2: a lone laser's line is M2, so the reticle's P1 / COLPM1 keeps its cyan colour; a cut-short warning gives the colour back", () => {
  const memory = fortress();
  const laser = [...Array(LASERS).keys()].find((i) => memory[lbl("boss_laser_module") + i] !== 0xff);
  // What the band DLI's phase 0 publishes: COLPM1 / COLPM2, HPOSM1 / HPOSM2.
  const publish = () => {
    const writes = new Map();
    call(memory, lbl("laser_publish"), { hooks: { write: (at, v) => { writes.set(at, v); return undefined; } } });
    return writes;
  };
  assert.equal(publish().get(COLPM1), IDLE_COLOUR, "COLPM1 at the install");
  call(memory, lbl("laser_begin"), { x: laser });
  assert.equal(memory[lbl("b2_missile") + laser], 1, "the first free slot, as v0.5.0 (laser_admit counts with its Y)");
  const line = new Set();
  for (let t = memory[lbl("boss_laser_timer") + laser]; t >= 1; t -= 1) {
    memory[lbl("boss_laser_timer") + laser] = t;
    call(memory, lbl("laser_place"), { x: laser });
    const writes = publish();
    assert.equal(writes.get(COLPM1), IDLE_COLOUR, `COLPM1 - the reticle's and the torpedo hull's colour - at t=${t}`);
    assert.equal(writes.get(HPOSM1), 0, "M1 is off");
    assert.notEqual(writes.get(HPOSM2), 0, "the line is M2");
    line.add(writes.get(COLPM2));
  }
  // VS65-185: the flicker pair is dark amber $16 / amber $1A (was white / gold).
  assert.deepEqual([...line].sort((a, b) => a - b), [0x16, 0x1a], "the warning itself still flickers in its two ambers, on M2");
  // The emitter destroyed mid-warning (laser_killed -> laser_off): M2 free and cyan again.
  memory[lbl("boss_laser_timer") + laser] = 5;
  call(memory, lbl("laser_place"), { x: laser });
  assert.notEqual(publish().get(COLPM2), IDLE_COLOUR);
  call(memory, lbl("laser_off"), { x: laser });
  assert.ok(memory[lbl("b2_owner")] & 0x80, "M2 free (VS65-194: bit 7, the idle colour)");
  assert.equal(publish().get(COLPM2), IDLE_COLOUR, "a warning cut short leaves no white / gold behind");
  // A second laser while M2 is busy still gets M1 (D3: two at once).
  const second = [...Array(LASERS).keys()].find((i) => i !== laser);
  call(memory, lbl("laser_begin"), { x: laser });
  call(memory, lbl("laser_begin"), { x: second });
  assert.equal(memory[lbl("b2_missile") + second], 2, "the second laser at once: slot 2, M1");
});

test("3: the divider row's copy of the starfield shows no frozen near-star point", () => {
  assert.equal(STAR_NEAR_POINT, 1, "boss.s's BOSS_STAR_NEAR_POINT is starfield.inc's STAR_NEAR_POINT");
  const charset = label("main", "CHARSET");
  const bossCharset = BOSS_CHARSET;
  // The entry as the owner's fight met it (MEASURED on v0.5.0's L1, Atari800):
  // the near star's point on its glyph's first line when the install copied it.
  const { memory } = runBossEntry({ prepare: (m) => { m.fill(0, charset + 8, charset + 16); m[charset + 8] = 0x10; } });
  const glyph = (base, code) => [...memory.subarray(base + code * 8, base + code * 8 + 8)];
  assert.deepEqual(glyph(bossCharset, 1), [0, 0, 0, 0, 0, 0, 0, 0], "the near star's glyph in the region charset");
  for (const code of [0, 2, 3, 4, 5, 6]) {
    assert.deepEqual(glyph(bossCharset, code), glyph(charset, code), `divider code ${code} as the starfield draws it`);
  }
});

test("4: a shot cell the hit flash toggled is still restored (player and boss shots)", () => {
  const memory = fortress();
  const shotCode = memory[shotCodeAddress];
  const rowAddress = bossBandRowAddress(5);
  let column = 63;
  while (memory[rowAddress + column] !== 0) column -= 1;
  const cell = rowAddress + column;
  // The player's shot: drawn late last frame (slot 0), toggled by a flash since.
  memory[cell] = (shotCode + 2) | 0x80;
  memory[lbl("boss_shot_lo")] = cell & 0xff;
  memory[lbl("boss_shot_hi")] = cell >> 8;
  for (let slot = 0; slot < 5; slot += 1) memory[main("FIGHTER_PROJECTILE_ACTIVE") + slot] = 0;
  call(memory, lbl("boss_shots_late"), { hooks: { read: (at) => (at === 0xd40b ? 60 : undefined) } });
  assert.equal(memory[cell], 0, "the toggled player shot's cell is blank again");
  assert.equal(memory[lbl("boss_shot_hi")], 0, "and its record cleared");
  // The boss's shot in the band, toggled the same way.
  const hostileCode = memory[lbl("boss_hostile_code")];
  memory[cell] = (hostileCode + 1) | 0x80;
  memory[lbl("boss_hostile_lo")] = cell & 0xff;
  memory[lbl("boss_hostile_hi")] = cell >> 8;
  call(memory, lbl("laser_hostile_shots"));
  assert.equal(memory[cell], 0, "the toggled boss shot's cell is blank again");
  // A module's own toggled cell (not a shot code) is left alone.
  memory[cell] = 0x81;
  memory[lbl("boss_hostile_lo")] = cell & 0xff;
  memory[lbl("boss_hostile_hi")] = cell >> 8;
  call(memory, lbl("laser_hostile_shots"));
  assert.equal(memory[cell], 0x81, "a module's flashing cell stays");
});

// VS65-194 (critic VS65-193 G7): a beam that ran its course gave its missile
// no colour back, so after a two-laser spell M1 stayed the beam's $4C - and with
// it COLPM1, the torpedo's and the reticle's register (pink on L8 / L10).
test("VS65-194: every freed missile is the idle cyan again - a beam that ran its course too", () => {
  const memory = fortress();
  const first = [...Array(LASERS).keys()].find((i) => memory[lbl("boss_laser_module") + i] !== 0xff);
  const second = [...Array(LASERS).keys()].find((i) => i !== first);
  call(memory, lbl("laser_begin"), { x: first });
  call(memory, lbl("laser_begin"), { x: second });
  assert.equal(memory[lbl("b2_missile") + second], 2, "the second laser on M1");
  for (const laser of [first, second]) {
    memory[lbl("boss_laser_state") + laser] = BEAM;
    call(memory, lbl("laser_place"), { x: laser });
  }
  assert.equal(memory[lbl("b2_colour") + 1], LIVE_IDLE_COLOUR, "M1 burning");
  call(memory, lbl("laser_off"), { x: second });        // the beam's last frame (laser_frame's @ended)
  assert.ok(memory[lbl("b2_owner") + 1] & 0x80, "M1 free");
  assert.equal(memory[lbl("b2_colour") + 1], IDLE_COLOUR, "M1 cyan again");
  assert.equal(memory[lbl("b2_colour")], LIVE_IDLE_COLOUR, "M2's beam untouched");
  const writes = new Map();
  call(memory, lbl("laser_publish"), { hooks: { write: (at, v) => { writes.set(at, v); return undefined; } } });
  assert.equal(writes.get(COLPM1), IDLE_COLOUR, "COLPM1 published cyan");
  call(memory, lbl("laser_off"), { x: first });
  assert.equal(memory[lbl("b2_colour")], IDLE_COLOUR, "M2 cyan again");
});

// VS65-194 (critic VS65-193 G1, L6 h8686-8694): the death flash freezes the
// lasers as the impact left them; a warning caught in its dark phase stayed
// $16 on the ember flash (1.5:1). The frozen frames lift it to the pale gold
// $1E (bit 3; the gold, the beam and the idle cyan have it already).
test("VS65-194: the death flash's frozen lasers - a dark-phase warning is held bright, beams and idle missiles unchanged", () => {
  const LIFECYCLE = main("PLAYER_LIFECYCLE");
  for (const [m2, m1] of [[0x16, 0x4c], [0x4c, 0x16], [0x16, 0x16], [0x1a, IDLE_COLOUR]]) {
    const memory = fortress();
    memory[lbl("b2_colour")] = m2;
    memory[lbl("b2_colour") + 1] = m1;
    memory[LIFECYCLE] = 1;                                // dying
    memory[LIFECYCLE + 1] = 2;
    memory[main("BROAD_DEATH_TIMER")] = 0xff;             // the first death-flash frames
    const states = () => [...memory.subarray(lbl("boss_laser_state"), lbl("boss_laser_state") + LASERS)];
    const before = states();
    call(memory, lbl("laser_frame"));
    const bright = (c) => (c === 0x16 ? 0x1e : c);
    assert.deepEqual([memory[lbl("b2_colour")], memory[lbl("b2_colour") + 1]], [bright(m2), bright(m1)],
      `M2 $${m2.toString(16)} / M1 $${m1.toString(16)}`);
    assert.deepEqual(states(), before, "frozen");
  }
});

