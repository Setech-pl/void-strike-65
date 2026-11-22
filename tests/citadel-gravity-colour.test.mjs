import assert from 'node:assert/strict';
import test from 'node:test';
import {runBossEntry,label,labelsOf,call,bossLevel} from './boss-harness.mjs';

// Critic round 0 row 7 (owner decision 2026-11-22, option (a)): the gravity
// column is missile M0 again, in COLPM0 - the ship's white, flashing with the
// ship - superseding the owner's 2026-10-14 smoke choice of M3 in the capsule
// gold. The shared slot-E publisher stores to HPOSM0 as the disk has it, and
// the well's hook is gravity_frame: no Citadel entry trampoline.
const boss=n=>label('boss',n);
test('Citadel column is M0: the disk publisher, no trampoline, M0 bits and size only',()=>{
 const entry=runBossEntry({prepare(m){m[0xa603]=bossLevel(4);}});
 assert.equal(entry.end,'main_loop');
 const m=entry.memory;
 const hp=boss('boss_m0_publish'),hook=boss('gravity_hooks');
 assert.equal(m[hp+3],0x8d,'STA absolute');
 assert.equal(m[hp+4]|m[hp+5]<<8,0xd004,'the publisher addresses HPOSM0');
 assert.equal(m[hook],0x4c);
 assert.equal(m[hook+1]|m[hook+2]<<8,boss('gravity_frame'),'the well needs no entry trampoline');
 assert.ok(!labelsOf.boss.has('gravity_init'),'the M3 trampoline is gone');
 call(m,hook);
 assert.equal(m[hp+4]|m[hp+5]<<8,0xd004,'still HPOSM0 after the first frame');
 m[boss('boss_m0_hpos')]=100;
 const writes=[];
 call(m,hp,{hooks:{write:(a,v)=>{if(a>=0xd000)writes.push([a,v]);return undefined;}}});
 assert.deepEqual(writes,[[0xd004,100]],'HPOSM0 only: the column has no colour of its own (COLPM0, the ship)');
 m[boss('gravity_on')]=1;
 m[boss('boss_frame_heavy')]=1;
 m[boss('boss_laser_sizem')]=0x3c;
 call(m,boss('gravity_late'));
 assert.equal(m[boss('boss_laser_sizem')],0x3d,'double M0 (SIZEM bits 0-1) preserves the lasers\' size bits');
 const wave=[...m.slice(boss('gravity_wave'),boss('gravity_wave')+16)];
 assert.deepEqual(wave, Array(16).fill(3), 'both M0 halves are solid in every phase');
});
