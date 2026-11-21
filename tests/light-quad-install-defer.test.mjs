// VS65-38 (owner decision 2026-11-21, option c): light smoothing R1's quad
// shifter skips a look-install frame. It used to run at the head of
// light_update, before the stepper admitted anything, so the frame that
// admits a Light and installs its look also shifted a cell of any other
// pair's pending quad (308 cycles, harness). It now runs after the tick loop
// and not on a frame whose loop installed a look: the pending cell waits one
// frame, and nothing else changes - the install still starts its own pair
// over, and the shifter still never touches that pair on its install frame.
//
// The machine is the 6502 harness on the built runtime, as
// tests/light-phase-quads.test.mjs drives it. RED on 8b86334 (pair 2's
// pending quad advances on pair 0's install frame), GREEN after.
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
const QUADS = [96, 104, 52];
const HOSTILE = 0x80;

function call(image, target) {
  const cpu = new Nmos6502(image);
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  cpu.pc = L(target);
  for (let steps = 0; steps < 2_000_000 && cpu.pc !== stop; steps += 1) cpu.step();
  assert.equal(cpu.pc, stop, `${target} did not return`);
}
function game() {
  const image = new Uint8Array(0x10000);
  installRuntimeSegments(image, root);
  for (let row = 0; row < 27; row += 1) {
    const address = 0x8140 + row * 40;
    image[L("PLAYFIELD_ROW_LO") + row] = address & 0xff;
    image[L("PLAYFIELD_ROW_HI") + row] = address >> 8;
  }
  image[L("DIFFICULTY_SETTING")] = 2;
  call(image, "director_init");
  for (let line = 0; line < 8; line += 1) {
    image[CHARSET + PAIR * 8 + line] = line === 7 ? 0 : 0x10 + line;
    image[CHARSET + (PAIR + 1) * 8 + line] = line === 7 ? 0 : 0x20 + line;
  }
  return image;
}

test("a look-install frame shifts no quad cell; the pending quad goes on next frame", () => {
  const image = game();
  const quad = L("light_quad");
  // Pairs 0 and 1 ready, pair 2 one cell into its quad, the shifter awake.
  image[quad] = QUADS[0] | HOSTILE;
  image[quad + 2] = QUADS[1] | HOSTILE;
  image[quad + 4] = 1;
  image[quad + 3] = 0;
  // One Light on pair 0 whose look C has not installed yet: its tick asks.
  for (let slot = 0; slot < 4; slot += 1) image[L("light_state") + slot] = 0;
  image[L("light_state")] = 2;
  image[L("light_x")] = 100;
  image[L("light_y")] = 0;
  image[L("light_code")] = 0xf8;
  image[L("_light_appearance_installed")] = 0xff;
  image[L("light_pair_key")] = 12;
  let installFrame = -1;
  const pending = [];
  for (let n = 0; n < 6; n += 1) {
    image[L("frame_counter")] = (image[L("frame_counter")] + 1) & 0xff;
    const before = image[quad + 4];
    call(image, "light_update");
    pending.push([before, image[quad + 4]]);
    if (installFrame < 0 && image[L("_light_appearance_installed")] === 12) {
      installFrame = n;
      break;
    }
  }
  assert.ok(installFrame >= 0, "C asked for the install");
  const [before, after] = pending[installFrame];
  assert.equal(after, before, "the install frame shifted no cell of pair 2's quad");
  assert.equal(image[quad], 0, "the install started pair 0's quad over");
  // The next frame shifts again: pair 2's next cell, as the shifter would have.
  image[L("frame_counter")] = (image[L("frame_counter")] + 1) & 0xff;
  call(image, "light_update");
  assert.equal(image[quad + 4], before + 1, "the deferred cell is shifted on the next frame");
  assert.equal(image[quad], 0, "pair 0 waits its turn behind pair 2, as before");
  // And the quads complete as before: pair 2 then pair 0, one cell a frame.
  for (let n = 0; n < 8; n += 1) {
    image[L("frame_counter")] = (image[L("frame_counter")] + 1) & 0xff;
    call(image, "light_update");
  }
  assert.equal(image[quad + 4], QUADS[2] | HOSTILE, "pair 2's quad is ready");
  assert.equal(image[quad], QUADS[0] | HOSTILE, "pair 0's quad is ready again");
});
