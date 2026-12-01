import assert from 'node:assert/strict';
import test from 'node:test';
import path from 'node:path';
import {machine, L, run} from '../scripts/measure-population-harness.mjs';
import {compileLevelFile, HEAVY_LOOK_OFFSET, LEVEL_PAYLOAD_ADDRESS} from '../scripts/level-compiler.mjs';
import {root, manifest, nmi, runBossEntry, label, mainAddress} from './boss-harness.mjs';

// Critic round 0 row 9 (owner decision 2026-11-22, option (a)): one hue per
// region. The level's heavy-look colour byte is the region's hue; every
// non-Bomber Heavy wears it (plain and armoured Raider, Heavy Interceptor),
// and so does COLPF3 - the Lights, and with them the enemy capital hull and
// its rotor pods. The Bomber keeps its green HP ramp.
const REGION_HUE = {breaker: 0x3a, citadel: 0x6a, spine: 0x9a, bastion: 0xea};
const COLOUR = LEVEL_PAYLOAD_ADDRESS + HEAVY_LOOK_OFFSET + 16;
const COLPF3 = 0xd019, COLPM1 = 0xd013, COLPM2 = 0xd014;

test('every campaign level carries its region hue, one hue per region', () => {
  const levels = manifest.campaign.levels;
  assert.equal(levels.length, 12);
  for (const level of levels) {
    const file = path.join(root, 'assets', 'levels', `campaign-${String(level.id).padStart(2, '0')}.json`);
    const colour = compileLevelFile(file).payload[HEAVY_LOOK_OFFSET + 16];
    assert.equal(colour, REGION_HUE[level.region], `level ${level.id} (${level.region}): $${colour.toString(16)}`);
  }
  assert.equal(new Set(Object.values(REGION_HUE).map((v) => v >> 4)).size, 4, 'four distinct hues');
});

function call(m, name, {x = 0, a = 0} = {}) {
  m.cpu.push(0x7f); m.cpu.push(0xfe); m.cpu.x = x; m.cpu.a = a;
  return run(m.cpu, L(name), [0x7fff], {maxSteps: 2000000});
}
function admitted(offset, colour, {armoured = false} = {}) {
  const m = machine({difficulty: 1});
  m.memory[L('game_state')] = 6;
  m.memory[COLOUR] = colour;
  call(m, 'director_init');
  m.memory.fill(0, 0x3d00, 0x3f00);
  m.memory[L('_heavy_wave_flags')] = armoured ? 0x20 : 0;
  m.memory[L('_heavy_archetype_offset')] = offset;
  m.memory[L('_heavy_escort_offset')] = 255;
  call(m, 'reset_enemy');
  return m;
}

test('every non-Bomber Heavy wears the level colour; the Bomber keeps its green', () => {
  for (const colour of Object.values(REGION_HUE)) {
    for (const [name, offset, armoured] of [['Raider', 0, false], ['armoured Raider', 0, true], ['Heavy Interceptor', 24, false]]) {
      const m = admitted(offset, colour, {armoured});
      assert.equal(m.memory[COLPM1], colour, `${name}: COLPM1`);
      assert.equal(m.memory[COLPM2], colour, `${name}: COLPM2`);
    }
    const bomber = admitted(36, colour);
    assert.equal(bomber.memory[COLPM1] >> 4, 0xc, `the Bomber's hue: $${bomber.memory[COLPM1].toString(16)}`);
  }
});

test('director_init publishes the level colour into the gameplay DLI COLPF3 immediate: 0 cycles a frame', () => {
  for (const colour of Object.values(REGION_HUE)) {
    const m = machine({difficulty: 1});
    m.memory[COLOUR] = colour;
    call(m, 'director_init');
    const operand = L('gameplay_dli_colpf3_load') + 1;
    assert.equal(m.memory[operand - 1], 0xa9, 'the DLI keeps LDA #imm (patched once per gameplay start)');
    assert.equal(m.memory[operand], colour);
    m.memory[mainAddress('gameplay_dli_phase')] = 0;
    const writes = [];
    nmi(m.memory, L('gameplay_dli'), {hooks: {write: (a, v) => { if (a === COLPF3) writes.push(v); return undefined; }}});
    assert.deepEqual(writes, [colour], 'the playfield COLPF3 is the region hue');
  }
});

test('the boss DLI under the band restores the level colour, not the assembled $46', () => {
  const entry = runBossEntry();
  assert.equal(entry.end, 'main_loop');
  const m = entry.memory;
  const operand = label('main', 'gameplay_dli_colpf3_load') + 1;
  for (const colour of Object.values(REGION_HUE)) {
    m[operand] = colour;
    m[mainAddress('gameplay_dli_phase')] = 1;
    const writes = [];
    nmi(m, label('boss', 'boss_dli'), {hooks: {write: (a, v) => { if (a === COLPF3) writes.push(v); return undefined; }}});
    assert.deepEqual(writes, [colour], 'the ring under the band (escort Lights, break-ups) wears the region hue');
  }
});
