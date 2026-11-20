// VS65-33, light smoothing R1 columns (owner decision of 2026-11-20): a Light
// straddles two rows (its 4-line phase) only when no other live Light is
// within |dx| < 8 and |dy| < 16 of it; otherwise it is drawn at its 8-line
// step. VS65-27 found the L1 s2 Wingmen flying a column 8 lines apart: while
// they straddled, each Light's lower row was the next one's upper row, so half
// a hull was lost and every capture took the slow resolver path. D2 stays: the
// hit box is the drawn top, so a column Light's top is its 8-line step. Every
// fact here is read from the linked build by the 6502 harness.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";
import { boot, frame, L as harnessLabel } from "../scripts/measure-population-harness.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const labels = new Map();
for (const file of ["void-strike-65.lbl", "encounter-director.lbl", "integration-glue.lbl",
  "light-kernel.lbl", "weapon-roles.lbl"]) {
  for (const line of fs.readFileSync(path.join(root, "build", file), "utf8").split(/\r?\n/)) {
    const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
    if (match && !labels.has(match[2])) labels.set(match[2], Number.parseInt(match[1], 16));
  }
}
const L = (name) => {
  const address = labels.get(name);
  assert.ok(Number.isInteger(address), `missing label ${name}`);
  return address;
};

const CHARSET = 0x4400;
const PAIR = 120;
const TOP = 24;                            // ENTITY_GAMEPLAY_TOP
const QUAD_CODES = [52, 53, 54, 55, 96, 97, 98, 99, 104, 105, 106, 107];
const isQuad = (code) => QUAD_CODES.includes(code & 0x7f);
const isLightCode = (code) => isQuad(code) || ((code & 0x7f) >= 0x78 && (code & 0x7f) <= 0x7d);

function memory() {
  const image = new Uint8Array(0x10000);
  installRuntimeSegments(image, root);
  for (let row = 0; row < 27; row += 1) {
    const address = 0x8140 + row * 40;
    image[L("PLAYFIELD_ROW_LO") + row] = address & 0xff;
    image[L("PLAYFIELD_ROW_HI") + row] = address >> 8;
  }
  return image;
}
function call(image, target, { a = 0, x = 0, y = 0 } = {}) {
  const cpu = new Nmos6502(image);
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  cpu.pc = typeof target === "string" ? L(target) : target;
  cpu.a = a; cpu.x = x; cpu.y = y;
  for (let steps = 0; steps < 2_000_000 && cpu.pc !== stop; steps += 1) cpu.step();
  assert.equal(cpu.pc, stop, `${target} did not return`);
  return cpu;
}
// A game with director state and all three quads shifted from pair 0's look.
function game() {
  const image = memory();
  image[L("DIFFICULTY_SETTING")] = 2;
  call(image, "director_init");
  for (let line = 0; line < 8; line += 1) {
    image[CHARSET + PAIR * 8 + line] = line === 7 ? 0 : 0x10 + line;
    image[CHARSET + (PAIR + 1) * 8 + line] = line === 7 ? 0 : 0x20 + line;
  }
  image[L("_light_appearance_installed")] = 12;
  const quad = L("light_quad");
  for (const pair of [0, 1, 2]) image[quad + pair * 2] = 0;
  image[quad + 3] = 0;
  for (let n = 0; n < 13; n += 1) call(image, "weapon_roles_light_quad");
  return image;
}
function place(image, lights) {
  for (let slot = 0; slot < 4; slot += 1) {
    const light = lights[slot];
    image[L("light_state") + slot] = light ? 2 : 0;
    image[L("light_x") + slot] = light?.x ?? 0;
    image[L("light_y") + slot] = light?.y ?? 0;
    image[L("light_code") + slot] = 0xf8;
  }
  call(image, "enemy_light_wave");
}
// What light_update does around the ticks - each live slot's column flag
// cleared on its turn, light_columns once every Light has moved - then the
// frame's late publication.
function publish(image) {
  for (let slot = 0; slot < 4; slot += 1) {
    if (image[L("light_state") + slot] !== 0) image[L("light_column") + slot] = 0;
  }
  call(image, "light_columns");
  call(image, "light_publish");
}
const cellAddress = (image, row, x) =>
  (image[L("PLAYFIELD_ROW_LO") + row] | image[L("PLAYFIELD_ROW_HI") + row] << 8) + ((x - 48) >> 2);
const cells = (image, row, x) => {
  const at = cellAddress(image, row, x);
  return [image[at], image[at + 1]];
};
function top(image, slot) {
  image[L("light_slot")] = slot;
  return call(image, "light_top").a;
}

test("columns: a column 8 lines apart draws every Light at its 8-line step", () => {
  const image = game();
  const column = [{ x: 128, y: 140 }, { x: 128, y: 148 }, { x: 128, y: 156 }];
  place(image, column);
  publish(image);
  for (const [slot, { x, y }] of column.entries()) {
    const row = ((y & 0xf8) - TOP) >> 3;
    assert.deepEqual(cells(image, row, x), [0xf8, 0xf9], `slot ${slot}: its pair on its cell boundary`);
    assert.equal(image[L("light_screen_hi") + 4 + slot], 0, `slot ${slot}: no lower row`);
    assert.equal(top(image, slot), y & 0xf8, `slot ${slot}: D2, the hit box is the drawn 8-line top`);
  }
  // The same column one line lower is in its cell phase, as before.
  place(image, column.map(({ x, y }) => ({ x, y: y + 4 })));
  publish(image);
  for (const [slot, { x, y }] of column.entries()) {
    assert.deepEqual(cells(image, ((y + 4 - TOP) >> 3), x), [0xf8, 0xf9], `slot ${slot}, cell phase`);
  }
});

test("columns: diagonal and 4-line neighbours count; 8 HPOS or 16 lines apart do not", () => {
  const image = game();
  // A diagonal neighbour (|dx| 4, |dy| 12) and an aligned-phase one 4 lines
  // above: both stop the 4-line phase.
  place(image, [{ x: 100, y: 100 }, { x: 104, y: 112 }]);
  publish(image);
  assert.deepEqual(cells(image, (96 - TOP) >> 3, 100), [0xf8, 0xf9], "diagonal: on its cell boundary");
  place(image, [{ x: 100, y: 100 }, { x: 100, y: 96 }]);
  publish(image);
  assert.equal(image[L("light_screen_hi") + 4], 0, "an aligned neighbour 4 lines up: no straddle");
  // Clear of the rule on either axis: all three straddle (cap 3).
  place(image, [{ x: 100, y: 100 }, { x: 108, y: 100 }, { x: 160, y: 116 }]);
  publish(image);
  for (const [slot, x] of [[0, 100], [1, 108]]) {
    assert.deepEqual(cells(image, (96 - TOP) >> 3, x), [0xe0, 0xe1], `slot ${slot} 8 HPOS away: its quad`);
  }
  assert.deepEqual(cells(image, (112 - TOP) >> 3, 160), [0xe0, 0xe1], "slot 2 alone: its quad");
  place(image, [{ x: 100, y: 100 }, { x: 100, y: 116 }]);
  publish(image);
  assert.deepEqual([cells(image, (96 - TOP) >> 3, 100), cells(image, (112 - TOP) >> 3, 100)],
    [[0xe0, 0xe1], [0xe0, 0xe1]], "16 lines apart: both straddle");
  // A dead or empty slot is not a neighbour.
  place(image, [{ x: 100, y: 100 }, { x: 100, y: 108 }]);
  image[L("light_state") + 1] = 0;
  publish(image);
  assert.deepEqual(cells(image, (96 - TOP) >> 3, 100), [0xe0, 0xe1], "an empty slot's stale position");
});

// The natural L1 route (level-01.json's own E C S E E E B, as the CPU gate
// replays it) has a Wingman column in sector 2: on f3528cf+R1 it straddled on
// ~20 frames and lost a cell to the next Light 13-18 times.
for (const difficulty of [0, 1, 2]) {
  test(`columns: natural L1 run to the boss, difficulty ${difficulty}`, () => {
    const m = boot({ difficulty });
    const H = harnessLabel;
    let sector = 0;
    let columnFrames = 0;
    let loneStraddles = 0;
    let loneCellSteps = 0;
    const lastTop = new Map();
    for (let frames = 0; frames < 12000; frames += 1) {
      m.io.trigger = (frames & 16) ? 0 : 1;
      m.io.stick = [0x0b, 0x0f, 0x07, 0x0f][(frames >> 6) & 3];
      m.memory[0x4eab] = 3;                             // PLAYER_LIVES held
      try { frame(m); } catch { break; }                // the boss entry's disk read
      sector = Math.max(sector, m.memory[0x80f6]);
      const live = [];
      for (let slot = 0; slot < 4; slot += 1) {
        const state = m.memory[H("light_state") + slot];
        if (state === 0 || state >= 3) continue;
        live.push({ slot, x: m.memory[H("light_x") + slot], y: m.memory[H("light_y") + slot],
          shown: m.memory[H("light_screen_hi") + slot] !== 0,
          straddle: m.memory[H("light_screen_hi") + 4 + slot] !== 0 });
      }
      const column = new Set();
      for (const a of live) {
        for (const b of live) {
          if (a !== b && Math.abs(a.x - b.x) < 8 && Math.abs(a.y - b.y) < 16) column.add(a.slot);
        }
      }
      if (column.size > 0) columnFrames += 1;
      for (const light of live) {
        assert.ok(!(column.has(light.slot) && light.straddle),
          `frame ${frames}: slot ${light.slot} at (${light.x}, ${light.y}) straddles inside a column`);
        if (!light.shown || column.has(light.slot)) { lastTop.delete(light.slot); continue; }
        if (light.straddle) loneStraddles += 1;
        const drawn = light.straddle ? light.y & 0xfc : light.y & 0xf8;
        const before = lastTop.get(light.slot);
        if (before !== undefined && drawn - before === 4) loneCellSteps += 1;
        lastTop.set(light.slot, drawn);
      }
      // No half hull: no straddling Light shares a cell with another Light. A
      // published row's cell holds its own code, something that is not a
      // Light (a PairShot or an effect on top), or - two Lights flying
      // through each other on their cell boundaries, as on main - another
      // pair's code; never a quad's, and never over a quad.
      for (let row = 0; row < 8; row += 1) {
        const hi = m.memory[H("light_screen_hi") + row];
        if (hi === 0) continue;
        const at = m.memory[H("light_screen_lo") + row] | hi << 8;
        const first = m.memory[H("light_drawn") + row] & 0x7f;
        for (const cell of [0, 1]) {
          const code = m.memory[at + cell];
          if (!isLightCode(code) || (code & 0x7f) === first + cell) continue;
          assert.ok(!isQuad(code) && !isQuad(first),
            `frame ${frames}: row slot ${row} cell ${cell} (${first + cell}) shows another Light's code ${code}`);
        }
      }
    }
    assert.ok(sector >= 4, `the run reached sector ${sector}, not the boss entry`);
    assert.ok(columnFrames > 0, "coverage: a column flew");
    assert.ok(loneStraddles > 100, `coverage: lone Lights straddled on ${loneStraddles} frames`);
    assert.ok(loneCellSteps > 50, `a lone Light still steps 4 lines (${loneCellSteps} steps)`);
  });
}
