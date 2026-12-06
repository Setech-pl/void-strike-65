// M6 stage 1b after the owner's smoke (journal §BL 5; the owner's answer: the
// hull and the exhaust in P1 (VS65-192: was P2), homing, friendly cyan;
// docs/plans/m6-gauges.md §7.3): the VOID LANCE fires a TORPEDO, not a beam.
// On the 6502 harness through the real boss entry from the built disk:
//   - the fire frame locks the module under the ship and draws nothing;
//   - in flight the hull (P1) and the exhaust (P1 too, right below it) climb from
//     above the ship - never on its rows - and both HPOS follow the locked
//     module's current centre on a drifting band (a miss: the ship's centre);
//   - arrival: the module killed through the shot's path, the lance spent;
//     the explosion in P1 at the impact for its frames - never on the kill
//     frame - then P1 and HPOSP1 cleared; P2 untouched;
//   - a miss, or the locked module destroyed on the way: the torpedo flies on
//     to the band's foot and nothing is hit; the lance is kept and the
//     reticle's rows come back in P1.
import assert from "node:assert/strict";
import test from "node:test";

import { bossLevel, call, label, manifest, placeBand, regionOf, runBossEntry } from "./boss-harness.mjs";

const lbl = (name) => label("boss", name);
const main = (name) => label("main", name);
const TRIG0 = 0xd010, STICK0 = 0xd300, UP = 0x01;
const HPOSP1 = 0xd001, HPOSP2 = 0xd002;
// VS65-16: a plane's byte for logical line y is main's PLAYERn + y, one
// below the page (PMG_Y_SHIFT): S moved the playfield up and PMG with it.
const P0 = main("PLAYER0"), P1 = main("PLAYER1"), P2 = main("PLAYER2");
const SHIP_Y = 200;
const lance = manifest.boss.lance;
const torpedo = lance.torpedo;
const KIND_CORE = 4;
const CROSSHAIR = [0x18, 0x18, 0x00, 0xc3, 0xc3, 0x00, 0x18, 0x18];
const HOLLOW = [0x00, 0x18, 0x00, 0x42, 0x42, 0x00, 0x18, 0x00];

function hold(memory, held) {
  memory[TRIG0] = held ? 0 : 1;
  memory[STICK0] = held ? 0x0f & ~UP : 0x0f;
}
function fight(directory = 1) {
  const { memory, end } = runBossEntry({ prepare: (m) => { m[0xa603] = bossLevel(directory); } });
  assert.equal(end, "main_loop");
  const region = manifest.boss.regions[regionOf(directory) - 1];
  placeBand(memory, region.stillAt ?? 32);
  memory[main("PLAYER_LIFECYCLE")] = 0;
  memory[main("PLAYER_LIFECYCLE") + 1] = 3;
  memory[main("player_y")] = SHIP_Y;
  hold(memory, false);
  call(memory, lbl("lance_tick"));                        // the fight's first frame
  const full = lance.meterFrames[memory[main("DIFFICULTY_SETTING")]];
  memory[lbl("_lance_meter_lo")] = (full - 1) & 0xff;
  memory[lbl("_lance_meter_hi")] = (full - 1) >> 8;
  for (let f = 0; f < 3; f += 1) call(memory, lbl("lance_tick"));
  assert.equal(memory[lbl("lance_ready")], 0xff, "a lance ready");
  return { memory, region };
}
const tick = (memory) => call(memory, lbl("lance_tick"));
const shipX = (memory, c) => c * 4 + 32 - memory[lbl("boss_shown_pos")] - 7;
const reach = (memory) => Array.from({ length: 64 }, (_, c) => c).filter((c) => shipX(memory, c) >= 48 && shipX(memory, c) <= 191);
const front = (memory, c) => memory[lbl("boss_column_map") + c];
function shotHurts(memory, c) {
  const module = front(memory, c);
  if (module >= 16) return false;
  const copy = Uint8Array.from(memory);
  copy[lbl("_boss_hit_module")] = module;
  return call(copy, lbl("_boss_c_hit")).a === 1;
}
const targetColumn = (memory) => reach(memory).find((c) => shotHurts(memory, c) && memory[lbl("_boss_kind") + front(memory, c)] !== KIND_CORE);
const emptyColumn = (memory) => reach(memory).find((c) => !(shotHurts(memory, c) && memory[lbl("_boss_kind") + front(memory, c)] !== KIND_CORE));
const centreOf = (memory, module) => ((memory[lbl("boss_mx") + module] + memory[lbl("boss_mxe") + module]) * 2 + 28 -
  memory[lbl("boss_shown_pos")]) & 0xff;
const rowsOf = (memory, plane) => Array.from({ length: 256 }, (_, y) => y).filter((y) => memory[plane + y] !== 0);
// Charge and fire over column c (or none): returns the fire frame's state.
function fire(memory, c) {
  memory[main("player_x")] = shipX(memory, c);
  hold(memory, true);
  for (let f = 0; f < lance.chargeFrames + 2 && memory[lbl("lance_beam")] === 0; f += 1) {
    memory[main("player_x")] = shipX(memory, c);         // the half advance moves the ship up only
    tick(memory);
  }
  hold(memory, false);
  assert.equal(memory[lbl("lance_beam")], 1, "the torpedo fired");
}

for (const directory of [1, 2, 3, 4]) {
  test(`§BL 5: boss directory ${directory} - the torpedo homes on the locked module over a drifting band, kills it, explodes, and P1 / P2 come back empty`, () => {
    const { memory, region } = fight(directory);
    const c = targetColumn(memory);
    assert.ok(c !== undefined, "a target column");
    const module = front(memory, c);
    const hp = memory[lbl("_boss_hp") + module];
    assert.ok(hp > 0);
    const ship = memory[main("player_y")];
    const p0 = [...memory.subarray(P0, P0 + ship)];         // the ship's plane above its rows (the entry's drawing)
    fire(memory, c);
    assert.equal(memory[lbl("_lance_module")], module, "the module under the ship is locked on the fire frame");
    assert.deepEqual(rowsOf(memory, P2), [], "the fire frame draws no exhaust");
    assert.equal(memory[HPOSP1], 0, "the fire frame: the reticle off, nothing in P1's place");
    assert.deepEqual(rowsOf(memory, P1), [], "the fire frame: the reticle's rows cleared (off for the whole flight)");
    let frames = 0;
    let p = memory[lbl("boss_shown_pos")];
    while (memory[lbl("lance_beam")] === 1) {
      // The band drifts a colour clock every other frame (as far as it can).
      if (frames % 2 === 1 && (region.travel ?? 0) > 0) { p = (p + 1) % Math.max(region.travel, 1); placeBand(memory, p); }
      tick(memory);
      frames += 1;
      assert.ok(frames < 400, "the torpedo never arrived");
      if (memory[lbl("lance_beam")] !== 1) break;
      const head = memory[lbl("lance_head")];
      const hull = rowsOf(memory, P1);
      for (let y = head; y < head + torpedo.hullRows; y += 1) assert.notEqual(memory[P1 + y], 0, `frame ${frames}: the hull's row ${y}`);
      const exhaust = hull.filter((y) => y >= head + torpedo.hullRows); // VS65-192: one plane
      assert.ok(hull.every((y) => y >= head && y < head + torpedo.hullRows + torpedo.exhaustRows), `frame ${frames}: P1's rows ${hull} at ${head} (the hull's and the exhaust's only)`);
      assert.ok(exhaust.length > 0 && exhaust.every((y) => y >= head + torpedo.hullRows && y < head + torpedo.hullRows + torpedo.exhaustRows),
        `frame ${frames}: the exhaust right below the hull (${exhaust})`);
      assert.ok(Math.max(...hull, ...exhaust) < ship, `frame ${frames}: the torpedo above the ship's rows`);
      const centre = centreOf(memory, module);
      assert.equal(memory[HPOSP1], centre, `frame ${frames}: P1 at the locked module's centre`);
      assert.deepEqual(rowsOf(memory, P2), [], `frame ${frames}: P2 empty (VS65-192: no plane a lone laser's M2 colours)`);
    }
    // The kill frame: the module destroyed, the torpedo gone, no explosion yet.
    assert.equal(memory[lbl("_boss_hp") + module], 0, "the locked module destroyed");
    assert.equal(memory[lbl("lance_ready")], 0, "the lance spent");
    assert.deepEqual(rowsOf(memory, P1), [], "the kill frame: P1 empty");
    assert.deepEqual(rowsOf(memory, P2), [], "the kill frame: no explosion yet");
    let blast = 0;
    while (memory[lbl("lance_beam")] !== 0) {
      tick(memory);
      if (memory[lbl("lance_beam")] === 0) break;
      blast += 1;
      const rows = rowsOf(memory, P1); // VS65-192: the explosion in P1
      const top = memory[lbl("lance_top")];
      // At the impact: its first two rows the module's last lines, the rest under it.
      assert.ok(rows.length > 0 && rows.every((y) => y >= top - 1 && y <= top + torpedo.blastRows - 2), `explosion frame ${blast}: at the impact (${rows})`);
      assert.ok(blast <= torpedo.blastFrames);
    }
    assert.equal(blast, torpedo.blastFrames, "the explosion's frames");
    assert.deepEqual(rowsOf(memory, P2), [], "P2 never used");
    assert.equal(memory[HPOSP1], 0, "HPOSP1 0 (VS65-192: the explosion's plane)");
    assert.deepEqual(rowsOf(memory, P1), [], "P1 empty: the lance spent, no reticle");
    assert.deepEqual([...memory.subarray(P0, P0 + ship)], p0, "P0 above the ship untouched");
  });
}

test("§BO: no target retains full charge until release, without launching or damaging a module", () => {
  const { memory } = fight(1);
  const c = emptyColumn(memory);
  assert.ok(c !== undefined);
  const hp = [...memory.subarray(lbl("_boss_hp"), lbl("_boss_hp") + 16)];
  memory[main("player_x")] = shipX(memory, c);
  hold(memory, true);
  for (let f = 0; f < lance.chargeFrames + 100; f++) tick(memory);
  assert.equal(memory[lbl("lance_beam")], 0);
  assert.equal(memory[lbl("_lance_charge")], lance.chargeFrames);
  assert.equal(memory[lbl("lance_ready")], 0xff);
  assert.deepEqual([...memory.subarray(lbl("_boss_hp"), lbl("_boss_hp") + 16)], hp);
  hold(memory, false); tick(memory);
  assert.equal(memory[lbl("_lance_charge")], 0);
});

test("§BL 5 (§BH): the locked module destroyed on the way - the torpedo flies on to its line and hits nothing; the lance kept", () => {
  const { memory } = fight(1);
  const c = targetColumn(memory);
  const module = front(memory, c);
  fire(memory, c);
  tick(memory);
  tick(memory);
  assert.equal(memory[lbl("lance_beam")], 1, "in flight");
  memory[lbl("_boss_hp") + module] = 0;                    // a player shot took it
  const hp = [...memory.subarray(lbl("_boss_hp"), lbl("_boss_hp") + 16)];
  let frames = 0;
  while (memory[lbl("lance_beam")] !== 0) { tick(memory); frames += 1; assert.ok(frames < 400); }
  assert.deepEqual([...memory.subarray(lbl("_boss_hp"), lbl("_boss_hp") + 16)], hp, "no other module touched");
  tick(memory);
  assert.equal(memory[lbl("lance_ready")], 0xff, "the lance kept");
  assert.deepEqual(rowsOf(memory, P2), [], "no explosion");
});

test("§BL 5: the kill frame is the frame's only meeting (the shots wait a frame); the explosion's first frame AUD-04's two again", () => {
  const { memory } = fight(1);
  fire(memory, targetColumn(memory));
  const admit = lbl("laser_admit_operand");
  let killFrame = null;
  for (let f = 0; f < 400 && memory[lbl("lance_beam")] !== 0; f += 1) {
    const before = memory[lbl("lance_beam")];
    tick(memory);
    if (before === 1 && memory[lbl("lance_beam")] === 2) { killFrame = f; assert.equal(memory[admit], 0, "the kill frame admits none"); }
    else if (killFrame !== null && f === killFrame + 1) assert.equal(memory[admit], 2, "the next frame two");
  }
  assert.notEqual(killFrame, null, "a kill");
});

// Journal §BL (the owner's decision after the smoke of e76ddee): the ordinary
// fire is off for 50 frames from the launch - read_input's gate held shut,
// FIRE held or not - and on again from the 50th, while the torpedo flies.
test("§BL: the ordinary fire held 50 frames after the launch, then back while the torpedo flies", () => {
  const { memory } = fight(1);
  const GATE = main("gameplay_fire_gate");
  fire(memory, targetColumn(memory));
  memory[GATE] = 1;
  for (let f = 1; f < 50; f += 1) {
    memory[TRIG0] = f % 2;                                // held and released alike
    tick(memory);
    assert.equal(memory[GATE], 0, `frame ${f} after the launch: the gate shut`);
  }
  memory[TRIG0] = 0;
  tick(memory);
  assert.equal(memory[GATE], 1, "the 50th frame: the gate open (a held FIRE fires)");
  assert.equal(memory[lbl("lance_beam")], 1, "the torpedo still flying");
  memory[GATE] = 0;
  tick(memory);
  assert.equal(memory[GATE], 0, "after the hold: the gate is read_input's again");
});

// VS65-192 (critic VS65-191, owner friend/foe rule): the torpedo and its
// explosion fly in P1, which shares COLPM1 with M1, so laser_admit counts the
// lance as a laser while either is on screen - its first operand is 1 from the
// launch to the explosion's last frame, 0 otherwise (and on a miss).
test("VS65-192: laser_admit's count starts at 1 while the torpedo or its explosion is on screen", () => {
  const { memory } = fight(1);
  const bias = lbl("laser_admit") + 1;
  assert.equal(memory[lbl("laser_admit")], 0xa0, "laser_admit begins ldy #imm");
  assert.equal(memory[bias], 0, "no torpedo: the count starts at 0");
  fire(memory, targetColumn(memory));
  assert.equal(memory[bias], 1, "the launch");
  let frames = 0;
  while (memory[lbl("lance_beam")] !== 0) {
    tick(memory);
    frames += 1;
    assert.ok(frames < 400);
    if (memory[lbl("lance_beam")] !== 0) assert.equal(memory[bias], 1, `frame ${frames}: torpedo or explosion on screen`);
  }
  assert.equal(memory[bias], 0, "the explosion's end gives the place back");
});

// VS65-194 (critic VS65-193 G7): a laser holding M1 at the launch coloured the
// torpedo (P1 shares COLPM1) until its end. No lock while M1 is taken: the
// charged lance waits with the hollow mark and launches the frame M1 is free.
test("VS65-194: a charged lance waits while a laser holds M1 and launches the frame M1 is free", () => {
  const { memory } = fight(1);
  const owner = lbl("b2_owner") + 1;
  const c = targetColumn(memory);
  memory[owner] = 0;                                      // laser 0 on M1
  memory[main("player_x")] = shipX(memory, c);
  hold(memory, true);
  for (let f = 0; f < lance.chargeFrames + 40; f += 1) {
    memory[main("player_x")] = shipX(memory, c);
    tick(memory);
    assert.equal(memory[lbl("lance_beam")], 0, `frame ${f}: no launch while M1 is taken`);
  }
  assert.equal(memory[lbl("_lance_charge")], lance.chargeFrames, "charged, waiting");
  assert.equal(memory[lbl("_lance_module")], 0xff, "no lock");
  const y = memory[lbl("lance_y")];
  assert.deepEqual([...memory.subarray(P1 + y, P1 + y + 8)], HOLLOW, "the hollow mark");
  memory[owner] = 0x9e;                                   // the laser's end: M1 free (bit 7)
  memory[main("player_x")] = shipX(memory, c);
  tick(memory);
  assert.equal(memory[lbl("lance_beam")], 1, "the launch on M1's first free frame");
  assert.equal(memory[lbl("_lance_module")], front(memory, c), "locked on the module under the ship");
  assert.equal(memory[lbl("laser_admit") + 1], 1, "and laser_admit keeps M1 free from there");
});

