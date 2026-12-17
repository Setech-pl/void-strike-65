import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {runBossEntry,bossGateMemory,label,call,word,buildPath,cpuOver,Drive,runUntil,readLabels,manifest,root} from './boss-harness.mjs';
import {Nmos6502} from '../scripts/nmos6502.mjs';
import {writeOwnershipImages} from '../scripts/l2-observer-images.mjs';
const images=await writeOwnershipImages(buildPath(''));
const main=n=>label('main',n);
function installed(m,pc,mask,image){
 if(!mask[pc]||m[pc]!==image[pc])return false;
 const abs=[0x20,0x4c,0x6c,0x0d,0x1d,0x19,0x2d,0x3d,0x39,0x4d,0x5d,0x59,0x6d,0x7d,0x79,0x8d,0x9d,0x99,0xad,0xbd,0xb9,0xcd,0xdd,0xd9,0xed,0xfd,0xf9,0xae,0xbe,0xac,0xbc,0x2c,0xcc,0xec,0xce,0xde,0xee,0xfe,0x0e,0x1e,0x2e,0x3e,0x4e,0x5e,0x6e,0x7e,0x8c,0x8e];
 const ind=[0x01,0x11,0x21,0x31,0x41,0x51,0x61,0x71,0x81,0x91,0xa1,0xb1,0xc1,0xd1,0xe1,0xf1];
 if(abs.includes(m[pc]))return m[(pc+1)&65535]===image[(pc+1)&65535]&&m[(pc+2)&65535]===image[(pc+2)&65535];
 return !ind.includes(m[pc])||m[(pc+1)&65535]===image[(pc+1)&65535];
}
function observer(m,{verified=true}={}){
 let pc=0,previous=0,initializing=false,fetches=0,reads=0;
 const owned=p=>installed(m,p,images.bossMask,images.boss)||installed(m,p,images.deathMask,images.death);
 return {
  instruction(at){
   pc=at;
   if(pc===0x1900&&!m[0x86b3]){assert.deepEqual(m.slice(0x1900,0x2000),Uint8Array.from(images.l2),'partial L2 execution');initializing=true;verified=true;}
   if(m[0x86b3])initializing=false;
   if(pc>=0x1900&&pc<0x2000){fetches++;
    assert.ok((m[0x86b3]&&verified)||initializing||(owned(pc)&&owned(previous)),`stale fetch $${pc.toString(16)} from $${previous.toString(16)}`);
   }
   previous=pc;
  },
  read(address){if(address<0x1900||address>=0x2000)return;
   reads++;assert.ok((m[0x86b3]&&verified)||(initializing&&pc>=0x1900&&pc<0x2000)||owned(pc),`stale read $${address.toString(16)} from $${pc.toString(16)}`);
  },
  get counts(){return {fetches,reads};},
 };
}
function watched(cpu,watch){const inner=cpu.hooks.read;cpu.hooks.read=a=>{watch.read(a);return inner?.(a);};return()=>{watch.instruction(cpu.pc);cpu.step();};}
function fullFrames(m,n,watch){
 m[0xd01f]=7;m[0xd300]=15;m[0xd010]=1;
 const cpu=cpuOver(new Drive(),m);let line=0;const read=cpu.hooks.read;
 cpu.hooks.read=a=>a===0xd40b?(Math.floor(line++/3)%156):read(a);
 const step=watched(cpu,watch);cpu.sp=255;cpu.pc=main('main_loop');
 const seen=new Set();
 for(let frame=0;frame<n;frame++){
  m[main('PHYSICAL_PAL_FRAME_ID')]++;
  step();let steps=0;
  while(cpu.pc!==main('main_loop')){seen.add(cpu.pc);assert.ok(steps++<1000000,`main loop stuck $${cpu.pc.toString(16)} X=${cpu.x} line=${line}`);step();}
 }
 return seen;
}
test('L2 lifetime: complete boss main-loop bodies use installed images until real START GAME checked reload',()=>{
 const image=bossGateMemory();
 const blankCpu=call(Uint8Array.from(image),0xa03d).cycles;
 const disarmCpu=call(Uint8Array.from(image),0x8656).cycles;
 assert.equal(disarmCpu-blankCpu,48,'cold disarm including validity clear and the slot F vector check');
 const checked=Uint8Array.from(image);checked[0x86b3]=0;
 const init=cpuOver(new Drive(),checked);init.push(0x7f);init.push(0xfe);init.pc=0x1900;
 runUntil(init,{returned:0x7fff});
 // Level 1 adds the three fighter and four dock sectors before L2 can arm.
 // VS65-123: was 460206; the summary's per-sector bar step writes 20 cells, not 40.
 assert.equal(init.cycles,446217,'checked content, fighter and dock reads plus INIT/SPACE publication CPU');
 let commands=0;
 const entered=runBossEntry({onCommand:(_sector,cpu)=>{commands++;
  assert.equal(word(cpu.memory,main('profile_after_player')+1),main('integration_update_enemy'));
  assert.equal(cpu.memory[0x86b4],0);assert.equal(cpu.memory[0x86b3],0);assert.equal(cpu.memory[0xd40e],0);
 }});
 assert.equal(entered.end,'main_loop');assert.ok(commands>0);
 const m=entered.memory,watch=observer(m,{verified:false});
 const seen=fullFrames(m,20,watch);
 for(const n of ['profile_after_player','update_starfield','profile_after_hull_contact','profile_after_entity_update'])assert.ok(seen.has(main(n)),n);
 assert.ok(watch.counts.fetches>0,'legitimate installed slot D fetched');assert.ok(watch.counts.reads>0);
 assert.equal(m[0x86b3],0);assert.equal(m[0x86b4],0);
 const reload=cpuOver(new Drive({trig:f=>Math.floor(f/4)%8<4}),m),step=watched(reload,watch);
 reload.sp=255;reload.pc=0xa000;m[main('game_state')]=1;
 for(let n=0;reload.pc!==main('start_gameplay');n++){assert.ok(n<200000000);step();}
 assert.equal(m[0x86b3],1);assert.equal(word(m,main('profile_after_player')+1),main('integration_update_enemy'));
 assert.equal(m[0x86b4],16+2*m[main('DIFFICULTY_SETTING')]);
 console.log(JSON.stringify({measurement:'complete main-loop lifetime',...watch.counts,frames:20,disarmDelta:disarmCpu-blankCpu,initCpu:init.cycles}));
});
test('L2 lifetime: every resident caller and every addressing family rejects foreign slot-D reads/fetches',()=>{
 const callers=[['brake',main('profile_after_player')],['contact',main('player_inside_universal_hull_corridor')],
 ['draw',main('draw_hull_row')],['commit',main('commit_prepared_hull_row')],['warning',main('schedule_broadside')],
 ['phase',label('director','_sector_c_update_capital_phase')],['enter',label('director','_sector_c_update_first_capital')],
 ['SPACE exit',label('director','_sector_c_complete_scroll_tick')],['checked INIT',label('summary','summary_load_l2')]];
 const allSources=[...callers.map(x=>x[1]),0x0600,0x0e00,0x18fe,0x2200,0x3b10,0x4100,0x53e0,0x5500,0x75f0,0x7800,0x8800,0x9fe0,0xa300,0xb900];
 const cases=[[0x20,0x71,0x1e],[0x4c,0x51,0x19],[0x6c,0x90,0],[0xad,0x51,0x19],[0xbd,0xff,0x18],
  [0xb9,0xff,0x1f],[0xb1,0x90],[0xa1,0x90],[0x6d,0x51,0x19],[0x2d,0x51,0x19],[0xae,0x51,0x19],
  [0xbc,0xff,0x18],[0xce,0x51,0x19]];
 for(const source of allSources)for(const bytes of cases){
  const m=Uint8Array.from(images.boss);m[0x86b3]=0;m.set(bytes,source);m[0x90]=0x51;m[0x91]=0x19;
  const cpu=new Nmos6502(m),watch=observer(m,{verified:false}),step=watched(cpu,watch);cpu.pc=source;cpu.x=1;cpu.y=0;
  if(bytes[0]===0xa1)cpu.x=0;if(bytes[0]===0xbc)cpu.x=1;
  assert.throws(()=>{step();step();},/stale (read|fetch)/,`$${source.toString(16)} ${bytes[0].toString(16)}`);
 }
 assert.equal(callers.length,9,'all resident callers, including cold SPACE and INIT');
});
test('L2 lifetime: capital death and actual respawn keep the image valid and brake usable',()=>{
 const m=bossGateMemory();call(m,main('init_state'));m[0x86b3]=1;m[main('CAPITAL_SECTOR_STATE')]=0;call(m,0x1912);m[main('CAPITAL_SECTOR_STATE')]=2;
 m[main('PLAYER_LIFECYCLE')]=1;m[main('PLAYER_LIFECYCLE')+1]=2;
 m[main('BROAD_DAMAGE_COOLDOWN')-1]=0;m[main('BROAD_DAMAGE_COOLDOWN')+1]=2;
 call(m,main('update_player_death'));call(m,main('update_player_death'));
 assert.equal(m[main('PLAYER_LIFECYCLE')],2,'real respawn lifecycle');assert.equal(m[0x86b3],1);
 assert.equal(word(m,main('profile_after_player')+1),0x1909);
 m[main('player_y')]=225;m[main('stick_value')]=13;
 call(m,main('profile_after_player'),{stopAt:[main('profile_after_enemy')]});
 assert.ok(m[0x86b4]<16+2*m[main('DIFFICULTY_SETTING')]);
});

test('L2 lifetime: unchecked START GAME routes to the checked reader before any gameplay arm',()=>{
 const m=bossGateMemory();call(m,0x8656);
 const result=call(m,main('start_gameplay'),{stopAt:[0xa000]});
 assert.equal(result.pc,0xa000);assert.equal(m[0x86b3],0);
 assert.equal(word(m,main('profile_after_player')+1),main('integration_update_enemy'));
});

test('L2 dock metadata identifies the linked handoff and four veneer operands', () => {
  const { handoff, descriptor, veneers } = images.dock;
  const l2 = readLabels('l2.lbl'), dock = readLabels('repair-dock.lbl');
  assert.equal(descriptor, manifest.repairDock.descriptorAddress);
  assert.deepEqual([...images.l2.subarray(handoff - 0x1900, handoff - 0x1900 + 3)],
    [0x4c, dock.get('dock_install') & 255, dock.get('dock_install') >> 8]);
  assert.deepEqual(veneers, [
    [l2.get('l2_dock_boundary'), dock.get('dock_boundary')],
    [l2.get('l2_enter_call'), dock.get('dock_enter')],
    [l2.get('l2_draw_call'), dock.get('dock_row')],
    [0x191c, dock.get('dock_leave')],
  ]);
  assert.equal(images.l2.readUInt16LE(0x1d), l2.get('l2_space'));
});

function dockInstallSnapshots(withDock) {
  const memory = bossGateMemory();
  const { descriptor, handoff } = images.dock;
  assert.ok(memory[descriptor] & 15, 'level 1 requests the dock');
  if (!withDock) memory[descriptor] = 0; // Attract's temporarily cleared descriptor
  memory.set(images.l2, 0x1900); // The checked reload replaces any earlier veneers.
  memory[0x86b3] = memory[0x86b4] = 0;
  const cpu = cpuOver(new Drive(), memory);
  const snapshot = (pc, x = cpu.x) => {
    const registers = Buffer.from([pc & 255, pc >> 8, x, cpu.sp]);
    return Buffer.concat([registers, memory]);
  };
  // The linked fixture starts after boot. Seed the observer at the existing
  // boot-ready and L2 read boundaries before executing the checked INIT.
  memory.set([0x14, 0x31], 0x5ef0);
  const boot = snapshot(images.fields[0]);
  const reload = snapshot(images.fields[5], 11);
  cpu.push(0x7f);
  cpu.push(0xfe);
  cpu.pc = 0x1900;
  const init = snapshot(cpu.pc);
  let install, armed;
  runUntil(cpu, { returned: 0x7fff }, { watch: pc => {
    if (pc === handoff) install = snapshot(pc);
    if (!armed && memory[0x86b3]) armed = snapshot(pc);
  } });
  assert.equal(Boolean(install), withDock, 'linked INIT handoff');
  assert.ok(armed, 'linked INIT publishes validity');
  return { boot, reload, init, install, armed, snapshot };
}

test('native L2 observer rejects corrupt and missing dock handoffs and each foreign veneer', t => {
  const cache = path.join(root, '.cache');
  fs.mkdirSync(cache, { recursive: true });
  const scratch = fs.mkdtempSync(path.join(cache, 'l2-dock-observer-'));
  t.after(() => fs.rmSync(scratch, { recursive: true, force: true }));
  const executable = path.join(scratch, process.platform === 'win32' ? 'observer.exe' : 'observer');
  const compile = spawnSync(process.env.CC ?? 'cc',
    ['-std=c99', path.join(root, 'tests/fixtures/l2-dock-observer.c'), '-o', executable],
    { encoding: 'utf8' });
  if (compile.error?.code === 'ENOENT') return t.skip('native C compiler unavailable');
  assert.ifError(compile.error);
  assert.equal(compile.status, 0, compile.stderr);

  const valid = dockInstallSnapshots(true);
  const noDock = dockInstallSnapshots(false);
  const { boot, reload, init, install, armed } = valid;
  const { handoff, veneers } = images.dock;
  const input = path.join(scratch, 'instructions.bin'), output = path.join(scratch, 'trace.jsonl');
  const check = (frames, kind, address) => {
    fs.writeFileSync(input, Buffer.concat(frames));
    const run = spawnSync(executable, [input], {
      encoding: 'utf8',
      env: { ...process.env, DFTRACE_L2_LIFETIME: output, DFTRACE_L2_OWNERSHIP: images.out },
    });
    assert.ifError(run.error);
    const events = fs.readFileSync(output, 'utf8').trim().split('\n').map(JSON.parse);
    const stale = events.filter(({ event }) => event === 'stale_access');
    assert.equal(run.status, kind ? 2 : 0, run.stderr || JSON.stringify(stale));
    assert.deepEqual(stale.map(({ kind, address }) => [kind, address]), kind ? [[kind, address]] : []);
    assert.ok(events.some(({ event }) => event === 'checked_l2_init'));
  };
  const corrupt = (frame, address) => {
    const changed = Buffer.from(frame);
    changed[4 + address] ^= 1; // skip the captured PC, X and SP
    return changed;
  };
  check([boot, reload, init, install, armed], null);
  check([boot, reload, init, install, armed, noDock.reload, noDock.init, noDock.armed], null);
  check([boot, reload, init, corrupt(install, handoff + 1)], 'foreign_dock_handoff', handoff);
  check([boot, reload, init, armed], 'dock_handoff_missing', handoff);
  for (const [site] of veneers) {
    check([boot, reload, init, install, corrupt(armed, site + 1)], 'foreign_dock_veneer', site);
    check([boot, reload, init, install, armed, corrupt(valid.snapshot(site), site)],
      'foreign_dock_veneer', site);
  }
  // VS65-246: the capital prebuild owns one byte, the lookup half's opcode,
  // and only as an RTS; anything else there is still a foreign opcode.
  const site = images.lookupSite;
  assert.ok(site >= 0x1900 && site < 0x2000 && images.l2[site - 0x1900] === 0xa9, 'lookup half LDA #imm');
  const patch = (frame, address, value) => {
    const changed = Buffer.from(frame);
    changed[4 + address] = value; // skip the captured PC, X and SP
    return changed;
  };
  check([boot, reload, init, install, armed, patch(valid.snapshot(site), site, 0x60)], null);
  check([boot, reload, init, install, armed, patch(valid.snapshot(site), site, 0xea)], 'foreign_l2_opcode', site);
});
