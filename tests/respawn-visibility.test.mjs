// VS65-230 (owner decision 2026-12-09, VS65-228 G2): on L10 the player's ship
// vanished for at least four consecutive frames in combat. Cause (MEASURED on
// the L10 PILOT natural route, host frames 4055-4328): the bot died, respawned
// at host 4080, and the respawn protection's blink erased the ship on every
// other eight-frame phase for five seconds (draw_player_for_lifecycle returned
// without drawing). The blink is now a luminance pulse: the ship is drawn on
// every frame, its colour the hull's white or a dim grey by the phase, and the
// protection ends on white.
//
// This test flies the whole protection on the 6502 harness - respawn_player,
// then read_input and tick_respawn_invulnerability in the main loop's order -
// with the stick held still, moving up, down and sideways, and checks the ship
// on every frame: its PMG rows drawn at player_y, COLPM0 a visible player
// colour, never black and never another object's colour.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const labels = new Map();
for (const line of fs.readFileSync(path.join(root, "build", "void-strike-65.lbl"), "utf8").split(/\r?\n/)) {
  const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
  if (match && !labels.has(match[2])) labels.set(match[2], Number.parseInt(match[1], 16));
}
const L = (name) => {
  const address = labels.get(name);
  assert.ok(Number.isInteger(address), `missing label ${name}`);
  return address;
};
const source = fs.readFileSync(path.join(root, "src", "main.s"), "utf8");
const constant = (name) => {
  const match = new RegExp(`^${name}\\s*=\\s*\\$([0-9A-Fa-f]+)`, "m").exec(source);
  assert.ok(match, `no ${name} in src/main.s`);
  return Number.parseInt(match[1], 16);
};

const STICK0 = 0xd300;
const TRIG0 = 0xd010;
const COLPM0 = 0xd012;
// PLAYER_LIFECYCLE is a label; the next three bytes are PLAYER_LIVES,
// RESPAWN_INVULNERABLE_TIMER and RESPAWN_BLINK_FRAME (src/main.s equates).
const LIFECYCLE = L("PLAYER_LIFECYCLE");
const TIMER = LIFECYCLE + 2;
const ALIVE = 0;
const INVULNERABLE = 2;
const WHITE = constant("PLAYER_NORMAL_HULL_COLOR");
const DIM = constant("PLAYER_RESPAWN_DIM_HULL_COLOR");
const SHIELD = constant("PLAYER_SHIELD_HULL_COLOR");
const PLAYER_H = 16;

function call(memory, address) {
  const cpu = new Nmos6502(memory);
  const stop = 0x7fff;
  cpu.push((stop - 1) >> 8);
  cpu.push((stop - 1) & 0xff);
  cpu.pc = address;
  for (let steps = 0; steps < 200_000 && cpu.pc !== stop; steps += 1) cpu.step();
  assert.equal(cpu.pc, stop, `$${address.toString(16)} did not return`);
}

// The stick patterns: still, up, down, left/right, and a mix that changes
// direction across the blink boundaries.
const PATTERNS = {
  still: () => 0x0f,
  up: () => 0x0e,
  down: (n) => (n < 12 ? 0x0e : 0x0d),
  sideways: (n) => ((n >> 4) & 1 ? 0x0b : 0x07),
  mixed: (n) => [0x0f, 0x0e, 0x0f, 0x0d, 0x07, 0x0f, 0x0a, 0x0f, 0x05][(n * 5 >> 3) % 9],
};

function fly(stick) {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory[L("player_x")] = 124;
  memory[L("player_y")] = 200;
  memory[L("gameplay_fire_gate")] = 1;
  memory[TRIG0] = 1;                         // FIRE released
  memory[COLPM0] = WHITE;
  memory.fill(0, L("PLAYER0"), L("PLAYER0") + 256);  // the gameplay start clears the plane
  call(memory, L("respawn_player"));
  assert.equal(memory[LIFECYCLE], INVULNERABLE, "the respawn starts the protection");
  const shape = memory.subarray(L("player_shape"), L("player_shape") + PLAYER_H);
  const frames = [];
  for (let n = 0; memory[LIFECYCLE] === INVULNERABLE || frames.length < 260; n += 1) {
    assert.ok(n < 400, "the protection ended");
    memory[STICK0] = stick(n);
    call(memory, L("read_input"));
    call(memory, L("tick_respawn_invulnerability"));
    const y = memory[L("player_y")];
    const rows = [...memory.subarray(L("PLAYER0") + y, L("PLAYER0") + y + PLAYER_H)];
    frames.push({ n, y, lifecycle: memory[LIFECYCLE], colour: memory[COLPM0], rows,
      // Rows 0-14 are the hull; row 15 is the thrust pulse (VS65-149).
      drawn: rows.slice(0, PLAYER_H - 1).every((byte, i) => byte === shape[i]),
      // No stale ship row left above or below it.
      clean: memory[L("PLAYER0") + y - 1] === 0 && memory[L("PLAYER0") + y + PLAYER_H] === 0 });
  }
  return { frames, timer: memory[TIMER] };
}

test("the respawn protection draws the ship on every frame; its pulse is white and a dim grey, never black (VS65-228 G2)", () => {
  // VS65-236 (critic VS65-234 G3): the phase bit, halved, ORed into the dim
  // grey is the white; the dim phase is the light grey $0A (was $06), silver-
  // white on black. It is the Shield pulse's grey on purpose - both mark a
  // ship that cannot be hurt (VS65-230 kept them apart with the charcoal).
  assert.equal(DIM | 4, WHITE, "the phase bit, halved, ORed into the dim grey is the white");
  assert.equal(DIM & 4, 0);
  assert.ok((DIM & 0x0f) >= 0x0a && DIM >> 4 === 0, "the dim grey is the player's own neutral hue, silver-white on black");
  assert.equal(DIM, SHIELD, "the respawn pulse's grey is the Shield's: protected either way");
  for (const [name, stick] of Object.entries(PATTERNS)) {
    const { frames, timer } = fly(stick);
    const protectedFrames = frames.filter((frame) => frame.lifecycle === INVULNERABLE);
    assert.equal(protectedFrames.length, 249, `${name}: five seconds of protection (the respawn's own frame is the 250th)`);
    for (const frame of frames) {
      assert.ok(frame.drawn, `${name} frame ${frame.n}: the ship's rows are drawn at y ${frame.y}`);
      assert.ok(frame.clean, `${name} frame ${frame.n}: no stale ship row`);
      assert.ok(frame.colour === WHITE || frame.colour === DIM, `${name} frame ${frame.n}: COLPM0 $${frame.colour.toString(16)}`);
    }
    // The pulse: the first phase dim, then white and dim every eight frames;
    // the last phase white, and the ship stays white once alive.
    const dim = protectedFrames.filter((frame) => frame.colour === DIM).length;
    assert.ok(dim >= 120 && dim <= 129, `${name}: ${dim} dim frames - half the protection`);
    let run = 0;
    let longest = 0;
    for (const frame of protectedFrames) {
      run = frame.colour === DIM ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    assert.ok(longest <= 8, `${name}: the dim phase lasts ${longest} frames (eight at most)`);
    const alive = frames.filter((frame) => frame.lifecycle === ALIVE);
    assert.ok(alive.length > 0 && alive.every((frame) => frame.colour === WHITE), `${name}: white once the protection ends`);
    assert.equal(timer, 0);
  }
});

test("the blink is a colour now: draw_player_for_lifecycle never returns without drawing", () => {
  const routine = source.slice(source.indexOf("\ndraw_player_for_lifecycle:"), source.indexOf("\ndraw_player:"));
  assert.match(routine, /ora #PLAYER_RESPAWN_DIM_HULL_COLOR\s+sta COLPM0\s*$/, "the colour, then the fall-through into draw_player");
  assert.doesNotMatch(routine, /\brts\b|@hidden/, "no hidden phase");
  assert.match(source, /sta PLAYER_LIFECYCLE\s+jsr draw_player_for_lifecycle/, "the respawn draws its first phase");
});

// VS65-254 (critic VS65-252 G2): at the top edge the protected ship tore for
// one frame (L1 h1302: the cockpit and the wings as loose bands). A vertical
// stick erased all sixteen rows early in the frame and the redraw came later,
// so a beam already in the ship's rows met the gap. A move now draws over the
// old rows and clears only the row the ship left, like the live ship: no write
// may ever blank a row of the hull's new position.
test("a protected ship moving to the top stop never blanks its own rows (VS65-252 G2)", () => {
  assert.match(source, /^PLAYER_Y_MIN = GAMEPLAY_TOP\+16$/m);
  assert.match(source, /\.assert GAMEPLAY_TOP = 16,/);
  const top = 32;                              // PLAYER_Y_MIN
  for (const [name, stick] of Object.entries({ up: () => 0x0e, bob: (n) => (n & 4 ? 0x0d : 0x0e) })) {
    const memory = new Uint8Array(0x10000);
    installRuntimeSegments(memory, root);
    memory[L("player_x")] = 124;
    memory[L("player_y")] = 200;
    memory[L("gameplay_fire_gate")] = 1;
    memory[TRIG0] = 1;
    memory.fill(0, L("PLAYER0"), L("PLAYER0") + 256);
    call(memory, L("respawn_player"));
    const plane = L("PLAYER0");
    let atStop = 0;
    // The respawn puts the ship back low; the protection outlasts the climb.
    for (let n = 0; n < 246; n += 1) {
      memory[STICK0] = n < 200 ? 0x0e : stick(n);
      const blanked = [];
      const cpu = new Nmos6502(memory, { write: (address, value) => {
        if (value === 0 && address >= plane && address < plane + 256) blanked.push(address - plane);
      } });
      const stop = 0x7fff;
      cpu.push((stop - 1) >> 8);
      cpu.push((stop - 1) & 0xff);
      cpu.pc = L("read_input");
      for (let steps = 0; steps < 200_000 && cpu.pc !== stop; steps += 1) cpu.step();
      assert.equal(cpu.pc, stop);
      const y = memory[L("player_y")];
      if (y === top) atStop += 1;
      assert.equal(memory[LIFECYCLE], INVULNERABLE, `${name} frame ${n}: still protected`);
      const hull = blanked.filter((row) => row >= y && row < y + PLAYER_H - 1);
      assert.deepEqual(hull, [], `${name} frame ${n}: y ${y}, a hull row blanked mid-frame`);
      call(memory, L("tick_respawn_invulnerability"));
    }
    assert.ok(atStop > 8, `${name}: the ship reached and held the top stop (${atStop} frames)`);
  }
});
