// VS65-27, light smoothing R1 (docs/plans/light-smoothing.md §5.1, owner
// decisions of 2026-11-19): a Light whose top is 4 lines into a ring row
// draws its pair's quad over two rows; on a cell boundary it draws its pair.
// Owner D2: the hit box follows the drawn top. D3: the quads take codes
// 52-55, 96-99 and 104-107, which no screen showed before. D4: at most three
// Lights straddle in one frame. Every fact here is read from the linked build
// by the 6502 harness.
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
const QUADS = [96, 104, 52];               // pairs 0, 1, 2 (owner D3)
const TOP = 24;                            // ENTITY_GAMEPLAY_TOP
const HOSTILE = 0x80;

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
// A game with director state, pair 0 holding a recognisable look:
// cell 0 line r = $10+r, cell 1 line r = $20+r (line 7 blank, as every look).
function game() {
  const image = memory();
  image[L("DIFFICULTY_SETTING")] = 2;
  call(image, "director_init");
  for (let line = 0; line < 8; line += 1) {
    image[CHARSET + PAIR * 8 + line] = line === 7 ? 0 : 0x10 + line;
    image[CHARSET + (PAIR + 1) * 8 + line] = line === 7 ? 0 : 0x20 + line;
  }
  image[L("_light_appearance_installed")] = 12;
  return image;
}
function shiftQuads(image, frames = 13) {
  const quad = L("light_quad");
  for (const pair of [0, 1, 2]) image[quad + pair * 2] = 0;
  image[quad + 3] = 0;                                   // idle flag
  for (let n = 0; n < frames; n += 1) call(image, "weapon_roles_light_quad");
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
const cellAddress = (image, row, x) =>
  (image[L("PLAYFIELD_ROW_LO") + row] | image[L("PLAYFIELD_ROW_HI") + row] << 8) + ((x - 48) >> 2);
const cells = (image, row, x) => {
  const at = cellAddress(image, row, x);
  return [image[at], image[at + 1]];
};
const expectedQuad = (pair) => {
  const bytes = [];
  for (const cell of [0, 1, 2, 3]) {
    for (let line = 0; line < 8; line += 1) {
      const source = cell < 2 ? (line >= 4 ? line - 4 : -1) : (line < 4 ? line + 4 : -1);
      bytes.push(source < 0 ? 0 : CHARSET + (PAIR + pair * 2 + (cell & 1)) * 8 + source);
    }
  }
  return bytes;
};

test("R1 shifter: one cell a frame, each quad is its pair shifted down 4 lines", () => {
  const image = game();
  const quad = L("light_quad");
  shiftQuads(image, 3);
  assert.deepEqual([image[quad + 4], image[quad + 2], image[quad]], [3, 0, 0],
    "three frames, three cells: the shifter starts at pair 2");
  shiftQuads(image);
  for (const pair of [0, 1, 2]) {
    assert.equal(image[quad + pair * 2], QUADS[pair] | HOSTILE, `pair ${pair}'s quad is ready`);
    const want = expectedQuad(pair).map((source) => (source === 0 ? 0 : image[source]));
    const have = [...image.subarray(CHARSET + QUADS[pair] * 8, CHARSET + (QUADS[pair] + 4) * 8)];
    assert.deepEqual(have, want, `pair ${pair}'s quad bytes`);
  }
  assert.notEqual(image[quad + 3], 0, "nothing left: the shifter goes idle");
  // An install starts its pair's quad over and wakes the shifter: the frame
  // C asks for it, after that frame's shifter call.
  place(image, [{ x: 100, y: 0 }]);
  image[L("_light_appearance_installed")] = 0xff;
  image[L("light_pair_key")] = 12;
  let installed = false;
  for (let n = 0; n < 6 && !installed; n += 1) {
    image[L("frame_counter")] = (image[L("frame_counter")] + 1) & 0xff;
    call(image, "light_update");
    installed = image[L("_light_appearance_installed")] === 12;
  }
  assert.ok(installed, "C asked for the install");
  assert.equal(image[quad], 0, "the install cleared pair 0's quad");
  assert.equal(image[quad + 3], 0, "and woke the shifter");
});

test("R1 phase: a cell boundary draws the pair in one row, 4 lines in the quad in two", () => {
  const image = game();
  shiftQuads(image);
  for (const [y, upper, lower] of [
    [96, [0xf8, 0xf9], [0, 0]],
    [100, [0xe0, 0xe1], [0xe2, 0xe3]],
  ]) {
    place(image, [{ x: 100, y }]);
    call(image, "light_publish");
    const row = (y - TOP) >> 3;
    assert.deepEqual(cells(image, row, 100), upper, `y ${y}: upper row`);
    assert.deepEqual(cells(image, row + 1, 100), lower, `y ${y}: lower row`);
    assert.equal(image[L("light_screen_hi") + 4] !== 0, y === 100, `y ${y}: the lower row slot is published`);
  }
  // Before its quad is shifted, a straddling Light draws its pair.
  image[L("light_quad")] = 0;
  place(image, [{ x: 100, y: 100 }]);
  call(image, "light_publish");
  assert.deepEqual(cells(image, 9, 100), [0xf8, 0xf9]);
  assert.deepEqual(cells(image, 10, 100), [0, 0]);
});

test("R1 bottom: a straddle never enters the recycled bottom row", () => {
  const image = game();
  shiftQuads(image);
  const bottom = 240 - 8;                                // LIGHT_RENDER_BOTTOM
  place(image, [{ x: 100, y: bottom - 4 }]);
  call(image, "light_publish");
  const row = (bottom - 8 - TOP) >> 3;
  assert.deepEqual(cells(image, row, 100), [0xf8, 0xf9], "drawn on its cell boundary");
  assert.deepEqual(cells(image, row + 1, 100), [0, 0], "nothing in the recycled row");
});

test("R1 erase: a retiring straddling Light restores both rows, stars included", () => {
  const image = game();
  shiftQuads(image);
  const upper = cellAddress(image, 9, 100);
  const lower = cellAddress(image, 10, 100);
  image[upper + 1] = 10;                                 // a bright star under the upper row
  image[lower] = 14;                                     // a dim star under the lower row
  place(image, [{ x: 100, y: 100 }]);
  call(image, "light_publish");
  assert.deepEqual([image[upper], image[upper + 1], image[lower], image[lower + 1]], [0xe0, 0xe1, 0xe2, 0xe3]);
  place(image, []);
  call(image, "light_publish");
  assert.deepEqual([image[upper], image[upper + 1], image[lower], image[lower + 1]], [0, 10, 14, 0]);
  assert.deepEqual([...image.subarray(L("light_screen_hi"), L("light_screen_hi") + 8)], [0, 0, 0, 0, 0, 0, 0, 0]);
});

test("D4 cap: of four straddling Lights three draw quads, the fourth its pair", () => {
  const image = game();
  shiftQuads(image);
  place(image, [0, 1, 2, 3].map((slot) => ({ x: 60 + slot * 32, y: 100 })));
  call(image, "light_publish");
  const drawn = [0, 1, 2, 3].map((slot) => cells(image, 9, 60 + slot * 32)[0]);
  assert.deepEqual(drawn.filter((code) => code === 0xe0).length, 3);
  assert.deepEqual(drawn.filter((code) => code === 0xf8).length, 1);
  assert.equal(drawn[0], 0xf8, "the render walks down from slot 3: slot 0 is the fourth");
  // Three Lights all straddle.
  place(image, [0, 1, 2].map((slot) => ({ x: 60 + slot * 32, y: 100 })));
  call(image, "light_publish");
  assert.deepEqual([0, 1, 2].map((slot) => cells(image, 9, 60 + slot * 32)[0]), [0xe0, 0xe0, 0xe0]);
});

test("D2 hit box: the drawn top, so a shot 4 lines under the cell top meets the quad", () => {
  const image = game();
  shiftQuads(image);
  place(image, [{ x: 100, y: 100 }]);
  image[L("light_slot")] = 0;
  // VS65-33: the hit box is the top the last publication drew (its lower row
  // on screen), so a Light not yet published has its cell top.
  assert.equal(call(image, "light_top").a, 96);
  call(image, "light_publish");
  image[L("light_slot")] = 0;                            // the publish walked the slots down
  assert.equal(call(image, "light_top").a, 100);
  // A player PairShot at line 107 overlaps the drawn hull (100-107) but not
  // the cell-aligned box (96-104, plus the one forgiving line).
  const slot = 0;
  image[L("FIGHTER_PROJECTILE_ACTIVE") + slot] = 1;
  image[L("FIGHTER_PROJECTILE_X") + slot] = 102;
  image[L("FIGHTER_PROJECTILE_Y") + slot] = 107;
  image[L("light_hp")] = 3;
  call(image, "light_shot", { x: slot });
  assert.equal(image[L("light_hp")], 2, "the shot landed");
});

test("R1 resolver: an effect captured over a quad cell gets the Light's backing", () => {
  const image = game();
  shiftQuads(image);
  const lower = cellAddress(image, 10, 100);
  image[lower + 1] = 14;
  place(image, [{ x: 100, y: 100 }]);
  call(image, "light_publish");
  image[L("dst_ptr")] = (lower + 1) & 0xff;
  image[L("dst_ptr") + 1] = (lower + 1) >> 8;
  assert.equal(call(image, "light_cell_resolve", { a: 0xe3 }).a, 14, "the lower row's backing");
  assert.equal(call(image, "light_cell_resolve", { a: 0x63 }).a, 14, "flashed: bit 7 clear");
  assert.equal(call(image, "light_cell_resolve", { a: 0x64 }).a, 0x64, "a hostile shot code stays");
});

test("step 1 fast path: a space cell inside a published debris footprint keeps the debris backing", () => {
  const image = game();
  const at = cellAddress(image, 9, 100);
  image[L("ENTITY_SCREEN_LO")] = at & 0xff;
  image[L("ENTITY_SCREEN_HI")] = at >> 8;
  image[L("ENTITY_BACKING0")] = 10;
  place(image, [{ x: 100, y: 96 }]);
  call(image, "light_publish");
  assert.equal(image[L("light_backing0")], 10, "the debris record's lower backing, not the $00");
  image[L("ENTITY_SCREEN_HI")] = 0;
  image[at] = 0;
  place(image, [{ x: 100, y: 96 }]);
  call(image, "light_publish");
  call(image, "light_publish");
  assert.equal(image[L("light_backing0")], 0);
});

test("D3: quad codes appear only inside published Light rows, from L1 to the boss entry", () => {
  const m = boot({ difficulty: 1 });
  const H = harnessLabel;
  const rows = H("PLAYFIELD_RING_ROWS");
  const ringEnd = H("PLAYFIELD_ROW_LO");
  const ringBase = ringEnd - rows * 40;
  const divider = H("GAMEPLAY_DIVIDER_SCREEN");
  const quadCode = (code) => [52, 53, 54, 55, 96, 97, 98, 99, 104, 105, 106, 107].includes(code);
  const seen = new Set();
  let sector = 0;
  let frames = 0;
  let quadCells = 0;
  for (; frames < 12000; frames += 1) {
    m.io.trigger = (frames & 16) ? 0 : 1;
    m.io.stick = [0x0b, 0x0f, 0x07, 0x0f][(frames >> 6) & 3];
    m.memory[0x4eab] = 3;                               // PLAYER_LIVES held
    try { frame(m); } catch { break; }                  // the boss entry's disk read
    sector = Math.max(sector, m.memory[0x80f6]);
    const owned = new Map();
    for (let row = 0; row < 8; row += 1) {
      const hi = m.memory[H("light_screen_hi") + row];
      if (hi === 0) continue;
      const at = m.memory[H("light_screen_lo") + row] | hi << 8;
      const first = m.memory[H("light_drawn") + row] & 0x7f;
      // Lights may overlap by a cell: the address keeps every code drawn there.
      for (const [cell, code] of [[at, first], [at + 1, first + 1]]) {
        owned.set(cell, (owned.get(cell) ?? new Set()).add(code));
      }
    }
    const scan = (address) => {
      const code = m.memory[address] & 0x7f;
      seen.add(code);
      assert.ok(code < 56 || code > 58, `code ${code} at $${address.toString(16)}, frame ${frames}`);
      assert.ok(code !== 94 && code !== 95, `code ${code} at $${address.toString(16)}, frame ${frames}`);
      if (quadCode(code)) {
        assert.ok(owned.get(address)?.has(code), `quad code ${code} outside a Light row, frame ${frames}`);
        quadCells += 1;
      }
    };
    for (let a = ringBase; a < ringEnd; a += 1) scan(a);
    for (let a = divider; a < divider + 40; a += 1) scan(a);
  }
  assert.ok(sector >= 4, `the drive reached sector ${sector}, not the boss entry`);
  assert.ok(quadCells > 0, "coverage: a straddling Light drew its quad");
  for (const code of [59, 120]) assert.ok(seen.has(code), `coverage: ${code}`);
});
