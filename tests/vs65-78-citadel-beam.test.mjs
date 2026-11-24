import assert from "node:assert/strict";
import test from "node:test";
import { bossLevel, label, runBossEntry } from "./boss-harness.mjs";

test("Citadel installs a complete beam over ring cells occupied at entry",
  { todo: "VS65-78: the installer skips nonblank cells" }, () => {
    const main = (name) => label("main", name);
    const lo = main("PLAYFIELD_ROW_LO"), hi = main("PLAYFIELD_ROW_HI");
    const cell = (memory, row) => memory[lo + row] + 256 * memory[hi + row] + 19;
    const installHook = label("boss", "__BOSS_SLOT_F_RAM_START__") + 6;
    let seeded = false;
    const { end, memory } = runBossEntry({
      prepare: (ram) => { ram[0xa603] = bossLevel(4); },
      watch(pc, cpu) {
        if (pc !== installHook || seeded) return;
        const ram = cpu.memory;
        ram[cell(ram, 14)] = 1;
        ram[cell(ram, 18)] = main("ENTITY_DEBRIS_GLYPH_BASE");
        seeded = true;
      },
    });
    assert.equal(end, "main_loop");
    assert.ok(seeded);
    assert.deepEqual([memory[cell(memory, 14)], memory[cell(memory, 18)]], [0x89, 0x89]);
  });
