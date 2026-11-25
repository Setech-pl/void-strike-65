import assert from "node:assert/strict";
import test from "node:test";
import { bossLevel, label, runBossEntry } from "./boss-harness.mjs";

const main = (name) => label("main", name);
const lo = main("PLAYFIELD_ROW_LO"), hi = main("PLAYFIELD_ROW_HI");
const cell = (memory, row) => memory[lo + row] + 256 * memory[hi + row] + 19;
const installHook = label("boss", "__BOSS_SLOT_F_RAM_START__") + 6;

const firstCitadelLevel = bossLevel(4);
for (const level of [firstCitadelLevel, firstCitadelLevel + 4, firstCitadelLevel + 8]) {
  test(`L${level} Citadel installs a complete beam over occupied ring cells`, () => {
    let seeded = false;
    const { end, memory } = runBossEntry({
      prepare: (ram) => { ram[0xa603] = level; },
      watch(pc, cpu) {
        if (pc !== installHook || seeded) return;
        const ram = cpu.memory;
        assert.equal(ram[0xd400], 0, "installation runs with DMA off");
        ram[cell(ram, 14)] = 1;
        ram[cell(ram, 18)] = main("ENTITY_DEBRIS_GLYPH_BASE");
        const fragment = cell(ram, 19);
        ram[fragment] = 0xf6;
        ram[main("EFFECT_SCREEN_LO")] = fragment & 0xff;
        ram[main("EFFECT_SCREEN_HI")] = fragment >> 8;
        ram[main("EFFECT_BACKING0")] = 1;
        ram[main("EFFECT_RENDERED_MASK")] = 1;
        ram[main("ENTITY_SCREEN_HI")] = cell(ram, 18) >> 8;
        ram[main("ENTITY_RENDERED_MASK")] = 1;
        seeded = true;
      },
    });
    assert.equal(end, "main_loop");
    assert.ok(seeded);
    for (let row = 5; row <= 26; row++) assert.equal(memory[cell(memory, row)], 0x89, `row ${row}`);
    for (const owner of ["EFFECT_RENDERED_MASK", "ENTITY_SCREEN_HI", "ENTITY_RENDERED_MASK"]) {
      assert.equal(memory[main(owner)], 0, owner);
    }
  });
}
