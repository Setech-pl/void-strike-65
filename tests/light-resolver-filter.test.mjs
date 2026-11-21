// VS65-38 (owner decision 2026-11-21, option c): the Light resolver's code
// filter. Light smoothing R1 widened it to the quads (codes 52-55, 96-99,
// 104-107, hit flash aside), so every captured code from 52 up took the masked
// compare chain: 38 cycles where the old filter's below-range exit took 10.
// On capital frames that is every hull cell an effect or debris captures
// (VS65-33 finding 4: Spread and capital-960 stayed ~700 cycles above base).
// Every Light code - pair or quad, flashing or not - has bit 5 set; the hull's
// codes ($40-$5F allied, $C0-$DF enemy) and the hostile shots ($DA-$DF) do
// not. A bit-5 test after the below-range exit sends those out early.
//
// The machine is the 6502 harness on the built runtime. RED on 8b86334 (a
// hull code costs 38 cycles), GREEN after. The accept set must be exactly the
// old filter's: the same codes reach the published-row scan, so every result
// is unchanged.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const labels = new Map();
for (const file of ["void-strike-65.lbl", "encounter-director.lbl", "integration-glue.lbl",
  "light-kernel.lbl"]) {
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

// The filter R1 wrote (src/hybrid/light-kernel.s at 8b86334): from 52 up, the
// pairs 120-127 (126/127, the capital's shell, included) and the three quads,
// bit 7 aside.
function oldFilterAccepts(code) {
  if (code < 52) return false;
  const low = code & 0x7f;
  if (low >= 0x78) return true;
  const quad = (low ^ 96) & 0xfc;
  return quad === 0 || quad === (96 ^ 104) || quad === (96 ^ 52);
}

const CELL = 0x8140 + 10 * 40 + 12;          // a ring cell
const BACKING = 0xa5;
function machine() {
  const image = new Uint8Array(0x10000);
  installRuntimeSegments(image, root);
  // One published Light row owning CELL and CELL+1, backing BACKING there.
  image[L("light_screen_lo")] = CELL & 0xff;
  image[L("light_screen_hi")] = CELL >> 8;
  image[L("light_backing0")] = BACKING;
  image[L("light_backing0") + 1] = BACKING;
  image[L("_light_screen_slot_limit")] = 1;
  image[L("dst_ptr")] = CELL & 0xff;
  image[L("dst_ptr") + 1] = CELL >> 8;
  return image;
}
function resolve(image, code) {
  const cpu = new Nmos6502(image);
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  cpu.pc = L("light_cell_resolve");
  cpu.a = code;
  cpu.x = 0x33;
  cpu.y = 0x01;
  const start = cpu.cycles;
  for (let steps = 0; steps < 10_000 && cpu.pc !== stop; steps += 1) cpu.step();
  assert.equal(cpu.pc, stop, `light_cell_resolve did not return for ${code}`);
  assert.equal(cpu.x, 0x33, `X preserved for ${code}`);
  assert.equal(cpu.y, 0x01, `Y preserved for ${code}`);
  return { a: cpu.a, cycles: cpu.cycles - start };   // the final RTS included
}

test("the filter accepts exactly the codes R1's filter accepted", () => {
  const image = machine();
  for (let code = 0; code < 256; code += 1) {
    const { a } = resolve(image, code);
    assert.equal(a, oldFilterAccepts(code) ? BACKING : code,
      `code $${code.toString(16)}: ${oldFilterAccepts(code) ? "a Light code resolves to the backing" : "kept"}`);
  }
});

test("hull and hostile-shot codes leave the filter early", () => {
  const image = machine();
  // Allied hull $40-$45, enemy prow fill $C6, enemy hull $D0-$D6, a hostile
  // shot $DA: bit 5 clear. 38 cycles on 8b86334; the below-range exit is 10.
  for (const code of [0x40, 0x45, 0x53, 0xc6, 0xd0, 0xd4, 0xd6, 0xda]) {
    const { cycles } = resolve(image, code);
    assert.ok(cycles <= 18, `code $${code.toString(16)}: ${cycles} cycles`);
  }
  // The common case keeps its cost.
  for (const code of [0x00, 0x01, 0x14, 0x33]) {
    assert.equal(resolve(image, code).cycles, 10, `code $${code.toString(16)}`);
  }
});
