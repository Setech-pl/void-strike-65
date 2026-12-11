// VS65-246 (owner order 2026-12-10, item 2: the capital-entry fence hot spot,
// VS65-242): main's capital_lookup_prebuild builds the capital's island
// lookup in the sector segment of the frame the Director raised CAPITAL_DUE,
// and patches l2_c_enter's lookup half to an RTS, so the entry - a fence-bound
// fighter frame - only sets the capital's phase. Measured on the 6502 core
// against every campaign level's own image: the prebuilt lookup and the
// entry's phase are the bytes the unpatched l2_c_enter writes.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

import * as h from "./boss-harness.mjs";
import { parseViceLabels } from "../scripts/runtime-cycles.mjs";

const l2 = parseViceLabels(fs.readFileSync(h.buildPath("l2.lbl"), "utf8"));
const main = (name) => h.label("main", name);
const LOOKUP = 0xad80;
const LOOKUP_BYTES = 120;
const SECTOR_INDEX = 0x80f6;
const FLAGS = 0x80fe;
const CAPITAL_DUE = 0x80;
const L2_VALID = 0x86b3;
const PHASE = [0x8c, 0x85ef];
const FIGHTER = 7;
const RTS = 0x60;
const LDA_IMMEDIATE = 0xa9;

function capitalMachine(level, sector) {
  const memory = h.bossGateMemory();
  h.installLevelImage(memory, level);
  memory[SECTOR_INDEX] = sector;
  memory[L2_VALID] = 1;
  memory[FLAGS] |= CAPITAL_DUE;
  memory[h.mainAddress("CAPITAL_SECTOR_STATE")] = FIGHTER;
  memory.fill(0xa5, LOOKUP, LOOKUP + LOOKUP_BYTES);   // a stale lookup
  PHASE.forEach((address) => { memory[address] = 0x5a; });
  return memory;
}

const writesIn = (from, to) => {
  const writes = [];
  return { writes, hooks: { write: (address, value) => { if (address >= from && address < to) writes.push([address, value]); } } };
};

test("VS65-246: the lookup half's opcode is where main patches it", () => {
  const memory = h.bossGateMemory();
  assert.equal(main("L2_C_ENTER_LOOKUP"), l2.get("_l2_c_enter") + 27);
  assert.equal(memory[main("L2_C_ENTER_LOOKUP")], LDA_IMMEDIATE, "l2_c_enter's lookup half does not start with its LDA");
});

test("VS65-246: the prebuild writes the entry's lookup, the entry then only its phase - every level's capital", () => {
  let capitals = 0;
  for (let level = 1; level <= 12; level += 1) {
    for (let sector = 0; sector < 10; sector += 1) {
      // The reference: today's entry, l2_c_enter whole.
      const reference = capitalMachine(level, sector);
      const full = h.call(reference, l2.get("_l2_c_enter"));
      const lookup = [...reference.subarray(LOOKUP, LOOKUP + LOOKUP_BYTES)];
      if (lookup.every((v) => v === 0)) continue;        // no islands: not this level's capital
      capitals += 1;
      const where = `level ${level} sector ${sector}`;
      // The frame CAPITAL_DUE rose: the lookup, the RTS, the phase untouched.
      const memory = capitalMachine(level, sector);
      h.call(memory, main("capital_lookup_prebuild"));
      assert.deepEqual([...memory.subarray(LOOKUP, LOOKUP + LOOKUP_BYTES)], lookup, `${where}: the prebuilt lookup`);
      assert.equal(memory[main("L2_C_ENTER_LOOKUP")], RTS, `${where}: the lookup half is not an RTS`);
      assert.deepEqual(PHASE.map((a) => memory[a]), [0x5a, 0x5a], `${where}: the prebuild set the phase`);
      // The frames until the entry: nothing built again.
      const again = writesIn(LOOKUP, LOOKUP + LOOKUP_BYTES);
      h.call(memory, main("capital_lookup_prebuild"), { hooks: again.hooks });
      assert.deepEqual(again.writes, [], `${where}: the lookup was built twice`);
      // The entry: the phase as the whole l2_c_enter sets it, no lookup write, a few cycles.
      const entry = writesIn(LOOKUP, LOOKUP + LOOKUP_BYTES);
      const cpu = h.call(memory, l2.get("_l2_c_enter"), { hooks: entry.hooks });
      assert.deepEqual(PHASE.map((a) => memory[a]), PHASE.map((a) => reference[a]), `${where}: the entry's phase`);
      assert.deepEqual(entry.writes, [], `${where}: the entry wrote the lookup`);
      assert.ok(cpu.cycles < 80 && full.cycles > 1_000, `${where}: entry ${cpu.cycles} cycles, the whole build ${full.cycles}`);
      // The flag consumed (the entry's DIRECTOR_STATE_FLAGS >>= 1): the LDA back.
      memory[FLAGS] &= ~CAPITAL_DUE;
      h.call(memory, main("capital_lookup_prebuild"));
      assert.equal(memory[main("L2_C_ENTER_LOOKUP")], LDA_IMMEDIATE, `${where}: the lookup half was not restored`);
    }
  }
  assert.equal(capitals, 12, "one capital with islands per campaign level");
});

test("VS65-246: no prebuild without a valid L2, outside the fighter state, or with no capital due", () => {
  const level = 10;
  const sector = 3;
  for (const [what, change] of [
    ["L2 invalid", (m) => { m[L2_VALID] = 0; }],
    ["a capital state", (m) => { m[h.mainAddress("CAPITAL_SECTOR_STATE")] = 0; }],
    ["no capital due", (m) => { m[FLAGS] &= ~CAPITAL_DUE; }],
  ]) {
    const memory = capitalMachine(level, sector);
    change(memory);
    const before = Uint8Array.from(memory);
    const lookup = writesIn(LOOKUP, LOOKUP + LOOKUP_BYTES);
    h.call(memory, main("capital_lookup_prebuild"), { hooks: lookup.hooks });
    assert.deepEqual(lookup.writes, [], `${what}: the lookup was built`);
    assert.equal(memory[main("L2_C_ENTER_LOOKUP")], LDA_IMMEDIATE, `${what}: the lookup half was patched`);
    if (what === "L2 invalid") {
      // A boss slot holds $1C08 once L2 is disarmed: not one byte there written.
      assert.deepEqual([...memory.subarray(0x1900, 0x1f00)], [...before.subarray(0x1900, 0x1f00)], "L2's page written while invalid");
    }
  }
});
