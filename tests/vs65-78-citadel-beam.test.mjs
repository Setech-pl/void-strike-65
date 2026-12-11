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
        // VS65-251: the list's DMA off; the ship's (player DMA, $18) stays on.
        assert.equal(ram[0xd400] & ~0x18, 0, "installation runs with DMA off");
        ram[cell(ram, 14)] = 1;
        const debris = cell(ram, 18);
        const debrisCode = main("ENTITY_DEBRIS_GLYPH_BASE");
        ram[debris] = debrisCode;
        ram[main("ENTITY_SCREEN_LO")] = debris & 0xff;
        ram[main("ENTITY_SCREEN_HI")] = debris >> 8;
        ram[main("ENTITY_BACKING2")] = debrisCode;
        ram[main("ENTITY_RENDERED_MASK")] = 1;
        const fragment = cell(ram, 19);
        ram[fragment] = 0xf6;
        ram[main("EFFECT_SCREEN_LO")] = fragment & 0xff;
        ram[main("EFFECT_SCREEN_HI")] = fragment >> 8;
        ram[main("EFFECT_BACKING0")] = 1;
        // The other effect parity must also retire and restore its
        // backing outside the beam.
        const offBeam = fragment + 1;
        ram[offBeam] = 0xec;
        ram[main("EFFECT_SCREEN_LO") + 3] = offBeam & 0xff;
        ram[main("EFFECT_SCREEN_HI") + 3] = offBeam >> 8;
        ram[main("EFFECT_BACKING0") + 3] = 2;
        ram[main("EFFECT_RENDERED_MASK")] = 0x09;
        const shot = cell(ram, 20);
        ram[shot] = 0x7b;
        ram[main("FIGHTER_PROJECTILE_SCREEN_LO")] = shot & 0xff;
        ram[main("FIGHTER_PROJECTILE_SCREEN_HI")] = shot >> 8;
        ram[main("FIGHTER_PROJECTILE_BACKUP_TOP")] = 3;
        ram[main("FIGHTER_PROJECTILE_RENDERED")] = 0xff;
        ram[main("FIGHTER_PROJECTILE_OWNED_COUNT")] = 1;
        seeded = true;
      },
    });
    assert.equal(end, "main_loop");
    assert.ok(seeded);
    for (let row = 5; row <= 26; row++) assert.equal(memory[cell(memory, row)], 0x89, `row ${row}`);
    assert.equal(memory[cell(memory, 19) + 1], 2, "expired off-column effect releases its backing");
    for (const owner of ["EFFECT_RENDERED_MASK", "ENTITY_SCREEN_HI", "ENTITY_RENDERED_MASK",
      "FIGHTER_PROJECTILE_RENDERED", "FIGHTER_PROJECTILE_OWNED_COUNT"]) {
      assert.equal(memory[main(owner)], 0, owner);
    }
  });
}
