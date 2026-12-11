import test from "node:test";
import assert from "node:assert/strict";
import { readLabels, runBossEntry, Drive, cpuOver, runUntil, label, call, nmi, manifest, atrSector } from "./boss-harness.mjs";
import {makeAtr} from "../scripts/formats.mjs";
const death = readLabels("boss-death.lbl");
const D = n => { assert(death.has(n), n); return death.get(n); };
const B = n => label("boss", n);
const M = n => label("main", n);
const band = r => r < 6 ? 0xA880 + r * 64 : 0xAC80 + (r - 6) * 64;

test("last weapon still freezes the fight clock and awards its summary bonus before takeover", () => {
  const {memory:m,end}=runBossEntry(); assert.equal(end,"main_loop");
  const armed=m[B("_boss_armed_lo")]|m[B("_boss_armed_hi")]<<8;
  const n=Array.from({length:m[B("_boss_count")]},(_,i)=>i).find(i=>
    (armed&(1<<i)) && m[B("_boss_kind")+i]===1);
  assert.notEqual(n,undefined);
  m[B("_boss_hit_module")]=n;m[B("_boss_hp")+n]=1;m[B("_boss_weapons_left")]=1;
  m[M("ACTIVE_GAMEPLAY_FRAME_LO")]=100;m[M("ACTIVE_GAMEPLAY_FRAME_LO")+1]=0;
  call(m,B("_boss_c_hit"));
  assert.equal(m[B("_boss_phase")],2);
  const clock=[m[B("_boss_clock_lo")],m[B("_boss_clock_hi")]];
  assert.deepEqual(clock,[100,0]);
  assert.deepEqual([...m.slice(B("_boss_stats_bonus"),B("_boss_stats_bonus")+2)],[0,0x10]); // RE-PINNED VS65-133: level 1's tier-1 bonus 1,000
  call(m,B("_boss_c_tick"));
  assert.equal(m[B("_boss_handoff")],1);
  assert.deepEqual([m[B("_boss_clock_lo")],m[B("_boss_clock_hi")]],clock);
});

export function deathFixture(region, sectorOf, setup) {
  const entry = runBossEntry({ prepare: m => { m[0xA603] = 3 * region - 2; } });
  assert.equal(entry.end, "main_loop");
  const m = entry.memory;
  m[B("_boss_handoff")] = 1;
  m[B("_boss_phase")] = 2;
  m[B("_boss_n")] = 0;
  m[B("_boss_clock_lo")] = 123;
  m[B("_boss_clock_hi")] = 1;
  // Transition fixture: no pending temporary draw or live shot. Production
  // teardown also restores these; tests below exercise the disk guard.
  m.fill(0, B("boss_ring_timer"), B("boss_ring_timer") + 8);
  m[B("boss_queue_head")] = m[B("boss_queue_tail")];
  setup?.(m);
  const ship = m.slice(0x3C00, 0x3D00), hud = m.slice(0x4000, 0x4028);
  const drive = new Drive(sectorOf ? {sectorOf} : {});
  const cpu = cpuOver(drive, m);
  cpu.pc = B("boss_completion"); cpu.sp = 0xf0;
  const end = runUntil(cpu, { animation: D("death_loop"), failure: label("reader","sector_reader_failure_screen") });
  return {m, cpu, drive, end, ship, hud};
}

test("pending COPY drains before F is overwritten; an unrelated module flash ends before E reuse", () => {
  let expected,rect;
  const f=deathFixture(1,undefined,m=>{
    const n=Array.from({length:m[B("_boss_count")]},(_,i)=>i).find(i=>m[0xAD00+40+i]!==255);
    const offset=m[0xAD00+40+n], record=0xAD00+56+n*12;
    rect={x:m[record],row:m[record+1],w:m[record+2],h:m[record+3]&15};
    expected=[...m.slice(0x5200+offset,0x5200+offset+rect.w*rect.h)];
    m[B("boss_queue_head")]=0;m[B("boss_queue_tail")]=1;
    m[B("boss_queue_module")]=n;m[B("boss_queue_mode")]=0;m[B("boss_queue_value")]=offset;
    for(let r=rect.row;r<rect.row+rect.h;r++)m.fill(0,band(r)+rect.x,band(r)+rect.x+rect.w);
  });
  assert.equal(f.end,"animation");
  const actual=[];for(let r=rect.row;r<rect.row+rect.h;r++)actual.push(...f.m.slice(band(r)+rect.x,band(r)+rect.x+rect.w));
  assert.deepEqual(actual,expected);
  let plate;
  const g=deathFixture(1,undefined,m=>{
    plate=[...m.slice(band(4)+11,band(4)+16)];
    for(let c=11;c<16;c++) if(m[band(4)+c]&127)m[band(4)+c]^=128;
    m[B("boss_mflash_timer")]=3;m[B("boss_mflash_m")]=0;
  });
  assert.equal(g.end,"animation");
  assert.deepEqual([...g.m.slice(band(4)+11,band(4)+16)],plate);
});

test("death reads only after defeat, preserves HUD/player, and stays inside freed overlays", () => {
  assert.equal(manifest.boss.install.bytes,382); // VS65-251: the clamp's erase (+5 B) less two merged loads (-4 B), +1 B. VS65-246 (G3): the T store moved into lance_hud_meter, -2 B
  assert.equal(manifest.boss.slotC.sectors,15);
  // Owner decision 2026-11-19: slot C's pins moved 41 B up for the tier's code
  // (cfg/boss.cfg); the death overlay reads none of them.
  assert.equal(B("_boss_bit_table"),0x1577);
  assert.equal(B("_boss_next_armed"),0x1581);
  assert.equal(B("_boss_phase"),0x17ab);
  assert(manifest.boss.death.codeBytes <=3584);
  for (const r of [1,2,3,4]) {
    const f=deathFixture(r);
    assert.equal(f.end,"animation");
    assert.deepEqual(f.drive.readSectors, Array.from({length:manifest.boss.death.diskSectors},(_,i)=>720+i));
    assert.deepEqual(f.m.slice(0x3C00,0x3D00),f.ship);
    assert.deepEqual(f.m.slice(0x4000,0x4028),f.hud);
    assert.equal(f.m[M("ACTIVE_GAMEPLAY_FRAME_LO")],123);
    assert.equal(f.m[M("ACTIVE_GAMEPLAY_FRAME_LO")+1],1);
  }
});

test("extended ATR retains complete post-fight sectors; corrupt bootstrap/engine is rejected", () => {
  const tail=Buffer.alloc(128,0xa5);
  const atr=makeAtr(Buffer.alloc(128),[{startSector:1040,data:tail}],{sectorCount:1040});
  assert.equal(atr.length,133136);
  assert.deepEqual(atr.subarray(-128),tail);
  for(const sector of [720,724]) {
    const f=deathFixture(1,n=>{const b=Buffer.from(atrSector(n)); if(n===sector)b[15]^=1; return b;});
    assert.equal(f.end,"failure");
  }
});

test("wings shift exactly one cell into a separate buffer, leaving visible source untouched", () => {
  for (const region of [1,2,3,4]) {
    const {m}=deathFixture(region);
    const split=m[0x4D03], rows=m[0x4D02];
    for (let r=2;r<rows;r++) for(let c=0;c<64;c++) m[band(r)+c]=c+1;
    m[D("_death_left_shift")]=1; m[D("_death_right_shift")]=1;
    const before=Uint8Array.from(m);
    call(m,D("death_copy"));
    for(let r=2;r<rows;r++) {
      assert.deepEqual(m.slice(band(r),band(r)+64), before.slice(band(r),band(r)+64));
      const expected=Array.from({length:64},(_,c)=>c<split-1 ? c+2 : c>split ? c : 0);
      assert.deepEqual([...m.slice(0x1E00+r*64,0x1E00+(r+1)*64)],expected);
    }
    call(m,D("death_copy"));
    for(let r=2;r<rows;r++) assert.deepEqual([...m.slice(band(r),band(r)+64)],
      Array.from({length:64},(_,c)=>c<split-2 ? c+3 : c>split+1 ? c-1 : 0));
  }
});

test("crown LMS follows its two buffers and colours; all 175 ticks finish with no ship/HUD writes", () => {
  for(const region of [1,2,3,4]) {
    const {m,ship,hud}=deathFixture(region);
    const writes=[];
    for(let t=1;t<=175;t++) {
      call(m,D("_death_tick"));
      if(m[D("_death_shift")]) call(m,D("death_copy"));
      if(m[D("_death_crown_shift")]) call(m,D("death_copy_crown"));
      call(m,D("death_layout"));
      call(m,D("death_publish"), {hooks:{write:(a,v)=>{writes.push(a); return false;}}});
    }
    assert.equal(m[D("_death_done")],1);
    assert.deepEqual(m.slice(0x3C00,0x3D00),ship);
    assert.deepEqual(m.slice(0x4000,0x4028),hud);
    assert(!writes.some(a=>a>=0xB8FB && a<0xB900));
    assert(!writes.some(a=>a>=0x400 && a<0x500));
    assert(!writes.some(a=>a>=0xB900 && a<0xBC00));
    m[D("_death_vanish")]=0; m[D("_death_up")]=1; call(m,D("death_layout"));
    assert.equal(m[0x4C41] | m[0x4C42]<<8, (m[0x4D60]?0x1E00:band(0))+m[0x4D0F]);
    m[D("_death_up")]=2; call(m,D("death_layout"));
    assert.equal(m[0x4C41] | m[0x4C42]<<8, (m[0x4D60]?0x1E40:band(1))+m[0x4D0F]);
  }
});


test("death flash publishes the backdrop before display and clears it at the ring WSYNC", () => {
  const {m} = deathFixture(1);
  const colbk = 0xD01A, wsync = 0xD40A;
  const writes = [];
  const hooks = {write: (address, value) => {
    if (address >= 0xD000 && address < 0xD800) writes.push([address, value]);
  }};
  for (const flash of [1, 0]) {
    m[D("_death_flash")] = flash;
    call(m, D("death_layout"));
    call(m, D("death_publish"), {hooks});
    // Publication covers the blank lines above the band before any DLI runs.
    // VS65-236 (critic VS65-234 G2): the flash fills the band with a warm
    // ember ($24) darker than the wreck, never the player's white $0E.
    assert.deepEqual(writes.splice(0).filter(([address]) => address === colbk),
      [[colbk, flash ? 0x24 : 0]]);

    nmi(m, D("death_dli_top_entry"), {hooks});
    // The top DLI keeps its palette timing and leaves the backdrop alone.
    assert.deepEqual(writes.splice(0).filter(([address]) => address === colbk), []);

    for (let row = 0; row < 8; row++) nmi(m, D("death_dli"), {hooks});
    writes.length = 0;
    nmi(m, D("death_dli"), {hooks});
    // Clearing on the ring's first write after WSYNC avoids a mid-line edge.
    assert.deepEqual(writes.splice(0).slice(0, 2), [[wsync, 9], [colbk, 0]]);
  }
});

// VS65-236 (owner decision 2026-12-09 ~18:20 #3): once the crown rises into
// the divider its first scanline is drawn before the top DLI's stores land.
// The HUD leaves its font and its white COLPF1 there - a full-width player-
// white line over the wreck on every boss. The publish presets the band's
// font and COLPF0-2 after the backdrop (vblank, the HUD done).
test("the publish presets the band's font and palette for the crown's first line, after the backdrop", () => {
  for (const region of [1, 3]) {
    const {m} = deathFixture(region);
    const writes = [];
    const hooks = {write: (address, value) => { if (address >= 0xD000 && address < 0xD800) writes.push([address, value]); }};
    m[D("_death_flash")] = 0;
    call(m, D("death_layout"));
    call(m, D("death_publish"), {hooks});
    const last = (address) => writes.findLastIndex(([a]) => a === address);
    const value = (address) => writes[last(address)][1];
    assert.deepEqual([value(0xD409), value(0xD016), value(0xD017), value(0xD018)],
      [0x0C, m[0x4D0A], m[0x4C00], m[0x4D0B]], `region ${region}: the band's font, COLPF0, COLPF1 (slot 0), COLPF2`);
    assert.ok([0xD409, 0xD016, 0xD017, 0xD018].every((address) => last(address) > last(0xD01A)), "after the backdrop");
    assert.notEqual(value(0xD017), 0x0E, "never the HUD's white");
  }
});

test("seeded motion reproduces a kill frame and varies with different kill timing", () => {
  const {m}=deathFixture(1);
  const profiles=[];
  for (const frame of [100,101,102,103,100]) {
    m[0x8006]=0x5a;
    m[M("ACTIVE_GAMEPLAY_FRAME_LO")]=frame;
    call(m,D("_death_init"));
    const rates=["_death_left_rate","_death_right_rate","_death_crown_rate"].map(n=>m[D(n)]);
    assert.deepEqual([...rates].sort(),[1,2,3]);
    profiles.push([...rates,m[D("_death_crown_dir")]]);
  }
  assert.deepEqual(profiles[0],profiles[4]);
  assert(new Set(profiles.slice(0,4).map(p=>p.join(","))).size>1);
});

test("breakup publishes two fixed 8×10 spark masks from the checked bootstrap", () => {
  const {m} = deathFixture(1);
  const boot = readLabels("boss-death-boot.lbl");
  const sides = [
    {mask: boot.get("death_spark_left"), plane: M("PLAYER1") + 0x20},
    {mask: boot.get("death_spark_right"), plane: M("PLAYER2") + 0x20},
  ];
  assert.notDeepEqual(m.slice(sides[0].mask, sides[0].mask + 10),
    m.slice(sides[1].mask, sides[1].mask + 10));
  m[D("_death_fx")] = 1;
  for (const frame of [80, 112, 148]) {
    m[D("_death_frame")] = frame;
    call(m, D("death_sparks"));
    for (const {mask, plane} of sides) {
      const shape = m.slice(mask, mask + 10);
      assert.ok(shape.every(row => row !== 0));
      assert.deepEqual(m.slice(plane, plane + 10), shape);
      assert.deepEqual(m.slice(plane + 10, plane + 24), new Uint8Array(14));
    }
  }
  m[D("_death_fx")] = 0;
  call(m, D("death_sparks"));
  for (const {plane} of sides) {
    assert.deepEqual(m.slice(plane, plane + 24), new Uint8Array(24));
  }
});

// VS65-236 (owner decision 2026-12-09 ~18:20, critic VS65-234 G1): while the
// death code loads, the strobe steps the band's COLPF3 through the luminance
// of the hull's hue (COLPF1) only. It XORed a free counter into COLPF3, so
// the wreck's insets ran through every hue - the ally's blue on L1, the
// player's white on L7 / L11 (the Spine's COLPF3 is grey). Every counter
// value on every boss: the hull's hue, never grey or white.
test("the death strobe stays in the hull's hue on every boss and counter value (no blue, no white)", () => {
  const strobe = B("boss_death_strobe");
  for (let region = 1; region <= 4; region += 1) {
    const { memory: m, end } = runBossEntry({ prepare: (memory) => { memory[0xA603] = 3 * region - 2; } });
    assert.equal(end, "main_loop");
    const hull = m[B("_boss_tables") + 1];
    assert.notEqual(hull >> 4, 0, `region ${region}: the hull has a hue`);
    const seen = new Set();
    for (let counter = 0; counter < 256; counter += 1) {
      m[strobe + 1] = counter;
      const writes = [];
      call(m, strobe, { hooks: { write: (address, value) => { if (address === 0xD019) writes.push(value); } } });
      assert.equal(writes.length, 1, "one COLPF3 store");
      assert.equal(writes[0] >> 4, hull >> 4, `region ${region} counter ${counter}: $${writes[0].toString(16)} in the hull's hue`);
      seen.add(writes[0] & 0x0e);
    }
    assert.equal(seen.size, 4, `region ${region}: four luminance steps`);
  }
});
