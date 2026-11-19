import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Drive,cpuOver,runUntil,bossGateMemory,atrSector,label,manifest,buildPath} from './boss-harness.mjs';
const space=parseInt(fs.readFileSync(buildPath("l2.lbl"),"utf8").match(/^al ([0-9a-f]+) \.l2_space$/mi)[1],16);
const content=manifest.overlays.runs.find(r=>r.index===manifest.contentModule.runIndex);
for(const corrupt of [false,true])test(`content checked load ${corrupt?'rejects damaged data without arming':'arms only after all sectors pass'}`,()=>{
 const memory=bossGateMemory();memory[0x86b3]=0;
 const drive=new Drive({sectorOf:n=>{const bytes=Buffer.from(atrSector(n));if(corrupt&&n===content.startSector)bytes[0]^=1;return bytes;},
  onCommand:()=>assert.equal(memory[0x86b3],0,'unverified module armed during load')});
 const cpu=cpuOver(drive,memory);cpu.pc=0x1900;cpu.sp=255;
 cpu.push(0x02);cpu.push(0xff); // RTS returns a failed read to the summary caller.
 const end=runUntil(cpu,{armed:space,rejected:0x0300});
 assert.equal(end,corrupt?'rejected':'armed');assert.equal(memory[0x86b3],corrupt?0:1);
 if(corrupt)assert.equal(cpu.p&1,1,'a failed check must return carry set');
 const reads = Array.from({length:content.sectors},(_,i)=>content.startSector+i);
 // The level 1 fixture binds a dock after the content and fighter checks.
 if(!corrupt) for(const { startSector, sectors } of [manifest.weaponRoles, manifest.repairDock]){
  reads.push(...Array.from({length:sectors},(_,i)=>startSector+i));
 }
 assert.deepEqual(drive.readSectors,reads);
});
test('content call requires loaded validity and GAMEPLAY for every byte-valued phase',()=>{
 const initial=bossGateMemory();initial.set(fs.readFileSync(buildPath('content-module.bin')),0x1180);
 const word=a=>initial[a]|initial[a+1]<<8;
 const entry=word(word(0x190a)+1); // capital brake vector -> JSR guarded adapter
 const brake=parseInt(fs.readFileSync(buildPath('l2.lbl'),'utf8').match(/^al ([0-9a-f]+) \._l2_brake_tick$/mi)[1],16);
 let maximum=0;
 for(const valid of [0,1])for(let phase=0;phase<256;phase++){
  const m=Uint8Array.from(initial);m[0x86b3]=valid;m[label('main','game_state')]=phase;
  const cpu=cpuOver(new Drive(),m);cpu.pc=entry;cpu.sp=255;let calls=0;
  runUntil(cpu,{brake},{watch:pc=>{if(pc===0x1180)calls++;},maxSteps:100});
  maximum=Math.max(maximum,cpu.cycles);
  assert.equal(calls,valid&&phase===6?1:0,`phase ${phase}, valid ${valid}`);
 }
 console.log(JSON.stringify({measurement:"NMOS6502 guard plus no-op tick, excluding brake",maximumCpu:maximum,cases:512}));
});
test('inline row veneer requires loaded GAMEPLAY before entering home',()=>{
 const initial=bossGateMemory();
 const entry=label('director','_director_c_world_row_tick');
 const target=label('director','_cc2_world_row_tick');
 for(const valid of [0,1])for(let phase=0;phase<256;phase++){
  const m=Uint8Array.from(initial);m[0x86b3]=valid;m[label('main','game_state')]=phase;
  // RTS sentinel: stop before any home instruction can execute.
  m[0x1fe]=0xff;m[0x1ff]=0x02;
  const cpu=cpuOver(new Drive(),m);cpu.pc=entry;cpu.sp=0xfd;
  const end=runUntil(cpu,{home:target,returned:0x0300},{maxSteps:20});
  assert.equal(end,valid&&phase===6?'home':'returned',`phase ${phase}, valid ${valid}`);
 }
});
