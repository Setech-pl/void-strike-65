import assert from "node:assert/strict";
import test from "node:test";
import {bossLevel, call, label, nmi, runBossEntry} from "./boss-harness.mjs";

const boss = name => label("boss", name);
const main = name => label("main", name);

// VS65-185 (critic round 3 M1: the idle column was the brightest object on the
// field, so the warning and the beam read darker): the guide is a two-clock
// violet COLPF3 dash on glyph rows 0 and 4 ($3C), the other rows black. It was a
// white COLPF0 core with violet edges ($D7) on all eight rows.
const GUIDE = [0x3c, 0, 0, 0, 0x3c, 0, 0, 0];
test("Citadel gravity draws a dotted violet guide with unblended ship occlusion", () => {
  const entry = runBossEntry({prepare(memory) { memory[0xa603] = bossLevel(4); }});
  assert.equal(entry.end, "main_loop");
  const memory = entry.memory;
  const glyph = main("CHARSET") + 9 * 8;
  const firstRow = 5;
  const rowLo = main("PLAYFIELD_ROW_LO"), rowHi = main("PLAYFIELD_ROW_HI");
  const column = 19;
  const cells = Array.from({length: 27 - firstRow}, (_, index) => {
    const row = firstRow + index;
    return (memory[rowLo + row] | memory[rowHi + row] << 8) + column;
  });
  assert.deepEqual(cells.map(address => memory[address]), cells.map(() => 0x89));
  assert.deepEqual([...memory.slice(glyph, glyph + 8)], Array(8).fill(0));
  assert.equal(memory[boss("boss_m0_publish")], 0x4c);

  // On this L2 route the overworld uses $3A. Only this boss sees $6A.
  const ringColours = [];
  memory[main("loader_dli_phase")] = 1;
  nmi(memory, boss("boss_dli"), {hooks: {write(address, value) {
    if (address === 0xd019) ringColours.push(value);
  }}});
  assert.deepEqual(ringColours, [0x6a]);

  const missiles = main("MISSILES");
  for (let line = 1; line <= 256; line++) {
    assert.equal(memory[missiles + line] & 0xc3, 0, `the beam uses no missile bits at line ${line}`);
  }

  const registers = [];
  const hooks = {write(address, value) {
    if (address >= 0xd000) registers.push([address, value]);
  }};
  for (const shipColour of [0x0e, 0xca, 0x8c, 0x42]) {
    memory[0xd012] = shipColour;
    memory[boss("boss_m0_hpos")] = 124;
    call(memory, boss("boss_m0_publish"), {hooks});
    assert.deepEqual([...memory.slice(glyph, glyph + 8)], GUIDE);
  }
  assert.deepEqual(registers, [[0xd01b, 1]], "foreground PMG only while the beam is lit");
  registers.length = 0;
  memory[boss("boss_m0_hpos")] = 0;
  call(memory, boss("boss_m0_publish"), {hooks});
  assert.deepEqual([...memory.slice(glyph, glyph + 8)], Array(8).fill(0));
  assert.deepEqual(registers, [[0xd01b, 0]]);
  assert.equal(memory[cells[0]], 0x89, "the backing code survives a warning blink");
});
