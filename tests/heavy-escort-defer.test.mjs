// VS65-38 (owner decision 2026-11-21, option b): no Light is admitted, and no
// Light look installed, on the frame a Heavy formation is admitted; it waits
// exactly one frame. VS65-37 measured natural NORMAL level 8 missing a frame
// (65,807 cycles at frame 3799) where the elite's Heavy formation and its
// Interceptor escort were admitted together. The escort used to be admitted
// inside enemy_c_spawn_raiders; it is now latched there and admitted by the
// next frame's enemy_c_light_wave. A Light wave armed on the Heavy frame waits
// one frame as well.
//
// The machine is the 6502 harness on the built runtime, as
// tests/interceptor-loops.test.mjs drives it: enemy_spawn_raiders is the
// Heavy admission, enemy_light_wave the stepper at the top of light_update.
// RED on 8b86334 (the escort is live on its formation's frame), GREEN after.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const labels = new Map();
for (const file of ["build/void-strike-65.lbl", "build/encounter-director.lbl",
  "build/integration-glue.lbl", "build/light-kernel.lbl"]) {
  for (const line of fs.readFileSync(path.join(root, file), "utf8").split(/\r?\n/)) {
    const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
    if (match) labels.set(match[2], Number.parseInt(match[1], 16));
  }
}
const L = (name) => {
  const address = labels.get(name);
  assert.ok(Number.isInteger(address), `missing label ${name}`);
  return address;
};

const OFFSET_INTERCEPTOR = 24;
const OFFSET_WINGMAN = 0;
const NO_ESCORT = 0xff;
const LIGHT_ACTIVE_FREE = 2;

function run(image, target, a = 0) {
  const cpu = new Nmos6502(image);
  cpu.a = a;
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  cpu.pc = L(target);
  for (let steps = 0; steps < 200_000 && cpu.pc !== stop; steps += 1) {
    assert.notEqual(image[cpu.pc], 0, `${target} reached BRK at $${cpu.pc.toString(16)}`);
    cpu.step();
  }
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
  image[L("DIFFICULTY_SETTING")] = 1;
  run(image, "director_init", 0x6d);
  return image;
}

const states = (image) => [0, 1, 2, 3].map((slot) => image[L("light_state") + slot]);
const nextFrame = (image) => {
  image[L("frame_counter")] = (image[L("frame_counter")] + 1) & 0xff;
};

// One Heavy admission with `escort`, then the stepper on that frame and on the
// next; the Light states after each step.
function heavyFrame(image, escort) {
  image[L("_heavy_wave_flags")] = 0;
  image[L("_heavy_escort_offset")] = escort;
  nextFrame(image);
  run(image, "enemy_spawn_raiders");
  const afterSpawn = states(image);
  run(image, "enemy_light_wave");
  const afterStep = states(image);
  nextFrame(image);
  run(image, "enemy_light_wave");
  return { afterSpawn, afterStep, nextFrame: states(image) };
}

test("a Heavy formation's escort is admitted one frame after the formation", () => {
  for (const escort of [OFFSET_INTERCEPTOR, OFFSET_WINGMAN]) {
    const image = game();
    const { afterSpawn, afterStep, nextFrame: next } = heavyFrame(image, escort);
    assert.deepEqual(afterSpawn, [0, 0, 0, 0], `escort ${escort}: no Light on the Heavy admission`);
    assert.deepEqual(afterStep, [0, 0, 0, 0], `escort ${escort}: nor in that frame's stepper`);
    assert.notEqual(next[0], 0, `escort ${escort}: admitted on the next frame`);
    assert.deepEqual(next.slice(1), [0, 0, 0], `escort ${escort}: exactly one escort`);
    assert.equal(image[L("light_archetype_offset")], escort, `escort ${escort}: its own record`);
    assert.equal(image[L("_light_escort_next")], 0, `escort ${escort}: nothing left pending`);
    // A third frame admits nothing more.
    nextFrame(image);
    run(image, "enemy_light_wave");
    assert.deepEqual(states(image).slice(1), [0, 0, 0], `escort ${escort}: admitted once`);
  }
});

test("a formation without an escort admits no Light on either frame", () => {
  const image = game();
  const { afterSpawn, afterStep, nextFrame: next } = heavyFrame(image, NO_ESCORT);
  assert.deepEqual(afterSpawn, [0, 0, 0, 0]);
  assert.deepEqual(afterStep, [0, 0, 0, 0]);
  assert.deepEqual(next, [0, 0, 0, 0]);
  assert.equal(image[L("_light_escort_next")], 0);
});

test("a Light wave armed on a Heavy admission frame admits its first member one frame later", () => {
  const image = game();
  image[L("_heavy_wave_flags")] = 0;
  image[L("_heavy_escort_offset")] = NO_ESCORT;
  nextFrame(image);
  run(image, "enemy_spawn_raiders");
  // The row tick arms a swarm after the Heavy request on the same frame: the
  // lock was clear when the Heavy was admitted, the timer is 0.
  image[L("_light_wave_lock")] = 1;
  image[L("_light_wave_remaining")] = 1;
  image[L("_light_wave_timer")] = 0;
  image[L("_light_wave_entry")] = 124;
  image[L("_light_wave_archetype")] = OFFSET_INTERCEPTOR;
  run(image, "enemy_light_wave");
  assert.deepEqual(states(image), [0, 0, 0, 0], "no Light on the Heavy admission frame");
  assert.equal(image[L("_light_wave_remaining")], 1, "the member is still pending");
  nextFrame(image);
  run(image, "enemy_light_wave");
  assert.equal(states(image)[0], LIGHT_ACTIVE_FREE, "admitted on the next frame");
  assert.equal(image[L("_light_wave_remaining")], 0);
});
