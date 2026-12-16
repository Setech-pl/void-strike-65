import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  compileFighterWeapons,
  buildInterceptorProjectileGlyphBank,
  hostileProjectileScreenCode,
  createSharedFighterExplosion,
  createPlayerFighterBurstState,
  loadFighterWeaponsDefinition,
  renderSharedFighterExplosionPmg,
  simulatePlayerFighterBurst,
  stepSharedFighterExplosion,
  stepPlayerFighterBurst,
} from "../scripts/fighter-weapons.mjs";
import {
  compileEnemyRoster,
  loadEnemyRosterDefinition,
} from "../scripts/enemy-roster.mjs";
import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments, readRuntimeBytes } from "../scripts/runtime-image.mjs";
import { loadCapitalHullsDefinition } from "../scripts/capital-hulls.mjs";
import { canonicalPlayfield } from "../scripts/playfield.mjs";

const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, "..");
const source = fs.readFileSync(path.join(root, "src", "main.s"), "utf8");
const integrationSource = fs.readFileSync(path.join(root, "src", "integration-glue.s"), "utf8");
const roster = compileEnemyRoster(loadEnemyRosterDefinition(
  path.join(root, "assets", "graphics", "enemy-roster.json")), root);
const weapons = compileFighterWeapons(loadFighterWeaponsDefinition(
  path.join(root, "assets", "graphics", "fighter-weapons.json")), roster);
const hulls = loadCapitalHullsDefinition(
  path.join(root, "assets", "graphics", "capital-hulls.json"));
const labels = new Map(
  ["void-strike-65.lbl", "encounter-director.lbl"].flatMap((file) =>
    fs.readFileSync(path.join(root, "build", file), "utf8")
      .split(/\r?\n/)
      .map((line) => /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim()))
      .filter(Boolean)
      .map((match) => [match[2], Number.parseInt(match[1], 16)])),
);

function imageBytes(address, length) {
  return readRuntimeBytes(root, address, length);
}

// RE-PINNED M6 stage 1b (journal §BK 1, docs/plans/m6-gauges.md §2.2): the
// lists' shared blank header with the first DLI, then a list: the divider,
// the ring, the HUD's line and a JMP (it waits through vertical blank as line 8).
test("assembled gameplay display keeps HUD, divider and 27 ring rows distinct", () => {
  assert.match(source, /PLAYFIELD_DLIST_RING_OFFSET\s*=\s*3\n/);
  assert.match(source, /PLAYFIELD_DLIST_HUD_OFFSET\s*=\s*PLAYFIELD_DLIST_RING_OFFSET\+PLAYFIELD_RING_ROWS\*3\n/);
  assert.match(source, /PLAYFIELD_DLIST_BYTES\s*=\s*PLAYFIELD_DLIST_HUD_OFFSET\+3\+3/);
  assert.match(source, /lda #\$E0[\s\S]+lda #\$44[\s\S]+lda #\$C4[\s\S]+lda #\$42[\s\S]+lda #\$01/);
  assert.doesNotMatch(source.slice(
    source.indexOf("build_playfield_display_list:"),
    source.indexOf("rotate_playfield_rows:"),
  ), /lda #\$70/);
  assert.deepEqual(weapons.viewport, canonicalPlayfield);
});

test("Interceptor PMG drawing retains the accepted bounded viewport lifecycle", () => {
  const interceptor = roster.implemented[0];
  const visibleCounts = [];
  for (let logicalY = weapons.viewport.gameplayTop - interceptor.height;
    logicalY < weapons.viewport.gameplayTop; logicalY += 1) {
    const p1 = new Uint8Array(256);
    const p2 = new Uint8Array(256);
    for (let row = 0; row < interceptor.height; row += 1) {
      const y = logicalY + row;
      if (y < weapons.viewport.gameplayTop || y >= weapons.viewport.gameplayBottom) continue;
      p1[y] = interceptor.bodyRows[row];
      p2[y] = interceptor.accentFrameBytes[row];
    }
    assert.equal(p1.subarray(0, weapons.viewport.gameplayTop).some(Boolean), false);
    assert.equal(p2.subarray(0, weapons.viewport.gameplayTop).some(Boolean), false);
    visibleCounts.push(p1.subarray(weapons.viewport.gameplayTop).filter(Boolean).length);
  }
  assert.equal(visibleCounts[0], 0);
  assert.ok(visibleCounts.some((count) => count > 0));
  assert.ok(visibleCounts.at(-1) > visibleCounts.find((count) => count > 0),
    "successive occupied body rows enter progressively instead of appearing fully formed");
  const renderer = source.slice(source.indexOf("draw_enemy:"), source.indexOf("reset_enemy:"));
  assert.match(renderer, /cpy #GAMEPLAY_BOTTOM[\s\S]+bcs @body_done/);
  assert.match(renderer,
    /update_enemy_slot_motion:[\s\S]+jsr update_interceptor_soft_pursuit[\s\S]+ENEMY_MANEUVER_STATE,x/);
});

test("held FIRE emits four PairShots / eight visible pulses at nine-frame intervals", () => {
  const simulation = simulatePlayerFighterBurst(weapons, 90);
  const allocations = simulation.trace.filter(({ allocationResult }) =>
    allocationResult === "ALLOCATED");
  assert.deepEqual(allocations.slice(0, 4).map(({ frame }) => frame), [1, 10, 19, 28]);
  assert.equal(allocations[3].burstState, "POST_BURST_COOLDOWN");
  assert.equal(allocations[3].timer, 12);
  assert.equal(allocations[4].frame, 40);
  assert.equal(weapons.player_fighter.visibleBurstPulses, 8);
  assert.ok(Math.max(...simulation.trace.map(({ active }) => active.length)) <= 5);
});

test("Rapid emits five PairShots / ten visible pulses within the five-object limit", () => {
  const simulation = simulatePlayerFighterBurst(weapons, 90, { weaponMode: "RAPID" });
  const allocations = simulation.trace.filter(({ allocationResult }) =>
    allocationResult === "ALLOCATED");
  assert.deepEqual(allocations.slice(0, 5).map(({ frame }) => frame), [1, 7, 13, 19, 25]);
  assert.equal(allocations[4].burstState, "POST_BURST_COOLDOWN");
  assert.equal(allocations[4].timer, 12);
  assert.equal(allocations[5].frame, 37);
  assert.equal(weapons.player_fighter.rapidFireVisiblePulses, 10);
  assert.ok(Math.max(...simulation.trace.map(({ active }) => active.length)) <= 5);
});

test("FIRE release stops new emissions while launched PlayerFighter shots remain independent", () => {
  let state = createPlayerFighterBurstState(weapons);
  state = stepPlayerFighterBurst(weapons, state, { fireHeld: true, playerX: 100 });
  const launchedX = state.pool[0].x;
  state = stepPlayerFighterBurst(weapons, state, { fireHeld: false, playerX: 150 });
  assert.equal(state.shotsEmitted, 1);
  assert.equal(state.pool[0].x, launchedX);
  assert.equal(state.pool[0].y, 176);
  assert.equal(state.burstState, "WAITING");
});

test("PlayerFighter pool rejection neither overwrites shots nor counts a rejected emission", () => {
  let state = createPlayerFighterBurstState(weapons);
  state.pool = state.pool.map((_, index) => index < weapons.player_fighter.activeLimit ?
    { owner: "PLAYER_FIGHTER", x: 80 + index, y: 100,
      previousY: 100, width: 1, height: 2, colour: 0x1e } : null);
  const before = state.pool.map((shot) => shot?.x ?? null);
  state = stepPlayerFighterBurst(weapons, state, { fireHeld: true });
  assert.equal(state.shotsEmitted, 0);
  assert.deepEqual(state.pool.map((shot) => shot?.x ?? null), before);
  assert.equal(state.burstRemaining, 4);
  state.pool[0] = null;
  state = stepPlayerFighterBurst(weapons, state, { fireHeld: true });
  assert.equal(state.shotsEmitted, 1, "one deferred shot uses the newly free slot");
  state = stepPlayerFighterBurst(weapons, state, { fireHeld: true });
  assert.equal(state.shotsEmitted, 1, "rejection does not accumulate a catch-up salvo");
});

test("fighter projectiles use fixed pools and remain independent of DRAIN and M0-M3", () => {
  assert.deepEqual([weapons.player_fighter.poolSlots, weapons.interceptor.poolSlots, weapons.totalSlots],
    [5, 5, 10]);
  assert.deepEqual([weapons.player_fighter.activeLimit, weapons.interceptor.activeLimit], [5, 5]);
  let state = simulatePlayerFighterBurst(weapons, 12).state;
  assert.ok(state.pool.some(Boolean));
  state = stepPlayerFighterBurst(weapons, state, { drain: true });
  assert.equal(state.pool.some(Boolean), true);
  const renderer = source.slice(source.indexOf("render_fighter_projectile_overlays:"),
    source.indexOf("; -----------------------------------------------------------------------------\n; Enemy"));
  assert.doesNotMatch(renderer, /MISSILES|HPOSM|SIZEM|COLPM/);
});

test("PlayerFighter fire remains continuous through DRAIN and COMPLETE", () => {
  let held = simulatePlayerFighterBurst(weapons, 8, { fireHeld: true }).state;
  assert.ok(held.pool.some(Boolean));
  held = stepPlayerFighterBurst(weapons, held, { fireHeld: true, drain: true });
  assert.equal(held.pool.some(Boolean), true);
  assert.notEqual(held.burstState, "WAITING");
  held = stepPlayerFighterBurst(weapons, held, { fireHeld: true, sectorComplete: true });
  assert.equal(held.shotsEmitted, 2,
    "COMPLETE preserves the canonical burst cadence rather than forcing a new shot");
  assert.ok(held.pool.some(Boolean));

  let fresh = createPlayerFighterBurstState(weapons);
  fresh = stepPlayerFighterBurst(weapons, fresh, { fireHeld: false, drain: true });
  fresh = stepPlayerFighterBurst(weapons, fresh, { fireHeld: true, drain: true });
  assert.equal(fresh.shotsEmitted, 1);
  const completion = source.slice(source.indexOf("update_sector_completion:"),
    source.indexOf("apply_broadside_player_damage:"));
  const weapon = source.slice(source.indexOf("update_player_fighter_weapon:"),
    source.indexOf("allocate_player_fighter_projectile:"));
  assert.doesNotMatch(completion, /clear_fighter_projectiles/);
  assert.doesNotMatch(weapon, /CAPITAL_SECTOR_STATE|clear_fighter_projectiles/);
});

test("shared fighter explosion has six distinct expanding and fading native phases", () => {
  const explosion = weapons.sharedFighterExplosion;
  assert.deepEqual([
    explosion.frameCount,
    explosion.frameDurationFrames,
    explosion.totalFrames,
    explosion.widthBits,
    explosion.heightScanlines,
    explosion.slots,
  ], [6, 4, 24, 8, 8, 2]);
  const frames = Array.from({ length: explosion.frameCount }, (_, index) =>
    [...explosion.outerBytes.subarray(index * explosion.heightScanlines,
      (index + 1) * explosion.heightScanlines)]);
  assert.equal(new Set(frames.map((frame) => frame.join(","))).size, 6);
  const occupied = frames.map((frame) => frame.reduce((sum, byte) =>
    sum + byte.toString(2).replaceAll("0", "").length, 0));
  assert.deepEqual(occupied, [24, 36, 28, 22, 14, 7]); // VS65-83: silhouette-scale opening, broad pulse, then a scattering rim.
  assert.ok(occupied[0] < occupied[1] && occupied[1] > occupied[2]);
  assert.ok(occupied[2] > occupied[3]);
  assert.ok(occupied[4] < occupied[3] && occupied[5] < occupied[4]);
});

test("shared explosion remains fixed, holds every phase four frames, and clears at frame 24", () => {
  let state = createSharedFighterExplosion(weapons, { x: 120, y: 88, owner: "INTERCEPTOR" });
  const trace = [];
  for (let visibleFrame = 0; visibleFrame < 24; visibleFrame += 1) {
    trace.push({ ...state });
    state = stepSharedFighterExplosion(weapons, state);
  }
  assert.deepEqual(trace.map(({ frame }) => frame),
    [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2,
      3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5]);
  assert.ok(trace.every(({ x, y }) => x === 120 && y === 88));
  assert.deepEqual([state.active, state.timer, state.frame], [false, 0, 6]);
});

test("explosion adapters keep a stable centre and clear the full eight-row union", () => {
  // VS65-243: the fire is centred on the drawn hull, whose left is player_x.
  const player_fighterOrigin = 124;
  const player_fighterY = 184 + 4;
  let state = createSharedFighterExplosion(weapons,
    { x: player_fighterOrigin, y: player_fighterY, owner: "PLAYER_FIGHTER" });
  let outer = new Uint8Array(256).fill(0xa5);
  let core = new Uint8Array(256).fill(0x5a);
  const beforeGuard = [outer[player_fighterY - 1], core[player_fighterY - 1]];
  const afterGuard = [outer[player_fighterY + 8], core[player_fighterY + 8]];
  const visibleCentres = [];
  for (let frame = 0; frame < 24; frame += 1) {
    ({ outer, core } = renderSharedFighterExplosionPmg(weapons, state, { outer, core }));
    const rows = outer.subarray(player_fighterY, player_fighterY + 8);
    const occupiedColumns = [];
    for (const value of rows) {
      for (let bit = 0; bit < 8; bit += 1) if (value & (0x80 >> bit)) occupiedColumns.push(bit);
    }
    visibleCentres.push((Math.min(...occupiedColumns) + Math.max(...occupiedColumns)) / 2);
    state = stepSharedFighterExplosion(weapons, state);
  }
  ({ outer, core } = renderSharedFighterExplosionPmg(weapons, state, { outer, core }));
  assert.equal(visibleCentres.every((centre) => centre === 3.5), true,
    "every shared radial phase remains centred on the same 8-bit PMG origin");
  assert.deepEqual([...outer.subarray(player_fighterY, player_fighterY + 8)], Array(8).fill(0));
  assert.deepEqual([...core.subarray(player_fighterY, player_fighterY + 8)], Array(8).fill(0));
  assert.deepEqual([outer[player_fighterY - 1], core[player_fighterY - 1]], beforeGuard);
  assert.deepEqual([outer[player_fighterY + 8], core[player_fighterY + 8]], afterGuard);
  // VS65-243 (critic VS65-240 G1): the ship stays drawn - no erase - and the
  // fire's X is player_x (as wide as the hull, asserted in the source).
  const begin = source.slice(source.indexOf("begin_player_fighter_explosion:"),
    source.indexOf("tick_shared_fighter_explosions:"));
  assert.doesNotMatch(begin, /jsr erase_player/);
  assert.match(begin, /lda player_x\n[^\n]*\.assert SHARED_FIGHTER_EXPLOSION_WIDTH_BITS\*2 = PLAYER_VISIBLE_WIDTH_HPOS[^\n]*\n\s+sta FIGHTER_EXPLOSION_X\+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT/);
});

test("assembled explosion bank stays on PlayerFighter PMGs and cannot commandeer either Raider", () => {
  const explosion = weapons.sharedFighterExplosion;
  assert.deepEqual([...imageBytes(labels.get("shared_fighter_explosion_masks"),
    explosion.outerBytes.length)], [...explosion.outerBytes]);
  assert.deepEqual([...imageBytes(labels.get("shared_fighter_explosion_core_masks"),
    explosion.coreMasks.length)], [...explosion.coreMasks]);
  const renderer = source.slice(source.indexOf("erase_shared_fighter_explosion_slot:"),
    source.indexOf("update_enemy:"));
  assert.match(renderer, /GAMEPLAY_TOP[\s\S]+GAMEPLAY_BOTTOM/);
  assert.match(renderer, /PLAYER0,y[\s\S]+PLAYER3,y/);
  assert.doesNotMatch(renderer, /PLAYER1,y|PLAYER2,y|HPOSP1|HPOSP2/);
  // RE-POINTED 2026-10-05, plasma FX decision 3: the player's death wears a fire
  // cycle on COLPM3 by patching the publication's two COLPM3 immediates (the
  // capsule's and the capital $28), so the renderer names that register in
  // prose and writes those operands. It still writes no colour, size or
  // missile register itself, and no Raider's.
  assert.doesNotMatch(renderer, /sta (COLPM|COLPF|SIZEM|SIZEP|HPOSP1|HPOSP2)|MISSILES|COLPM1|COLPM2/);
  assert.deepEqual([...renderer.matchAll(/sta (publish_colpm3_\w+)/g)].map((m) => m[1]).sort(),
    ["publish_colpm3_capital_operand", "publish_colpm3_capital_operand",
      "publish_colpm3_open_operand", "publish_colpm3_open_operand"]);
  assert.match(source,
    /resolve_enemy_damage:[\s\S]+ENEMY_EXPLODING_STATE[\s\S]+spawn_interceptor_breakup_effects/);
  assert.match(source,
    /apply_player_damage:[\s\S]+PLAYER_DYING[\s\S]+begin_player_fighter_explosion/);
  assert.match(source,
    /main_loop:[\s\S]+tick_shared_fighter_explosions[\s\S]+render_shared_fighter_explosions/);
  assert.match(renderer,
    /and #\(SHARED_FIGHTER_EXPLOSION_FRAME_DURATION-1\)[\s\S]+bne @done/);
  assert.match(source,
    /tick_shared_fighter_explosions:[\s\S]+cmp #\$01[\s\S]+erase_shared_fighter_explosion_slot/);
});

test("PlayerFighter glyphs and the assembled Interceptor glyph builder match authoritative runtime masks", () => {
  const memory = new Uint8Array(0x10000);
  const { manifest } = installRuntimeSegments(memory, root);
  const run = (name) => {
    const cpu = new Nmos6502(memory);
    const stop = 0x7fff;
    cpu.push((stop - 1) >> 8);
    cpu.push((stop - 1) & 0xff);
    cpu.pc = labels.get(name);
    for (let steps = 0; steps < 500_000 && cpu.pc !== stop; steps += 1) cpu.step();
    assert.equal(cpu.pc, stop, `${name} did not return`);
  };
  run("copy_charset");
  memory.fill(0xa5, labels.get("FIGHTER_PROJECTILE_ACTIVE"),
    labels.get("FIGHTER_PROJECTILE_STATE_END"));
  run("init_fighter_projectiles");
  assert.equal(memory.subarray(labels.get("FIGHTER_PROJECTILE_ACTIVE"),
    labels.get("FIGHTER_PROJECTILE_STATE_END")).every((byte) => byte === 0), true,
  "the compact reset loop must clear every owned projectile/burst/explosion byte");
  const player_fighterBytes = memory.subarray(0x4400 + weapons.glyphLayout.player_fighterBase * 8,
    0x4400 + (weapons.glyphLayout.player_fighterBase + weapons.glyphs.player_fighter.length) * 8);
  const packed = fs.readFileSync(path.join(root, "build", "broadside-runtime.bin"));
  const runtimeBytes = (label, length) => {
    const offset = labels.get(label) - manifest.broadsideRuntime.runAddress;
    return packed.subarray(offset, offset + length);
  };
  // Hostile weapon visuals: authored class c at glyph 89+c (left phase) and
  // 99+c (right phase, >> 4); the other glyphs of the bank are never written.
  const bank = 0x4400 + weapons.glyphLayout.interceptorBase * 8;
  const bankBytes = weapons.glyphs.interceptor.length * 8;
  memory.fill(0xa5, bank, bank + bankBytes);
  run("build_hostile_weapon_glyphs");
  const interceptorBytes = buildInterceptorProjectileGlyphBank(weapons,
    new Uint8Array(bankBytes).fill(0xa5));
  assert.deepEqual([...memory.subarray(bank, bank + bankBytes)], [...interceptorBytes],
    "assembled builder matches the authored model");
  // VS65-185 (the owner's friend/foe rule; critic round 3 M2): the hostile hue
  // (%11, COLPF3 under the hostile attribute) is the body; no steel (%10, the
  // allied COLPF1). VS65-230 (owner decision 2026-12-09, VS65-228 G1): no
  // highlight tip either (%01 was COLPF0, the player's white on L1 / L4 / L7 /
  // L10 and in every boss fight) - every drawn pixel is the hostile hue.
  assert.deepEqual(weapons.hostileWeaponVisuals.map((rows) => [...rows]), [
    [0xf0, 0xf0, 0xf0, 0x00, 0xf0, 0xf0, 0xf0, 0x00], // each pulse three hostile rows, a dark row between
    [0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x30, 0x00],
    [0x30, 0xc0, 0xf0, 0xf0, 0xf0, 0xf0, 0xf0, 0x00],
    [0xc0, 0x30, 0xf0, 0xf0, 0xf0, 0xf0, 0xf0, 0x00],
  ], "PULSE tracer, LASER thin bolt, BOMBER torpedo and its exhaust phase: hostile only");
  // 4.5d: visual 4 is the BOMBER animation phase, not a weapon_class.
  assert.equal(weapons.hostileWeaponAnimated, true);
  assert.deepEqual(weapons.hostileWeaponStepPeriodFrames, [1, 1, 2, 2]);
  for (let glyph = 0; glyph < 20; glyph += 1) {
    const cls = glyph % 10;
    const rows = [...interceptorBytes.subarray(glyph * 8, glyph * 8 + 8)];
    if (cls < weapons.hostileWeaponVisuals.length) {
      const left = [...weapons.hostileWeaponVisuals[cls]];
      assert.deepEqual(rows, glyph < 10 ? left : left.map((value) => value >> 4));
      assert.equal(rows.some((value) => [0, 2, 4, 6].some((shift) =>
        ((value >> shift) & 3) === 2)), false, "no %10 pixels: never the allied steel (VS65-185)");
    } else {
      assert.deepEqual(rows, Array(8).fill(0xa5), `glyph ${90 + glyph} untouched`);
    }
  }
  assert.deepEqual([...player_fighterBytes], weapons.glyphs.player_fighter.flat());
  // Roadmap 4.5d: the init-only builder and its table live in HYBRID_C_ARENA.
  const abiSource = fs.readFileSync(path.join(root, "src", "hybrid", "c-asm-abi.s"), "utf8");
  assert.match(abiSource,
    /\.segment "HYBRID_ASM_ARENA"[\s\S]+build_hostile_weapon_glyphs:\s+ldx #\(HOSTILE_WEAPON_VISUAL_COUNT\*8-1\)[\s\S]+lda hostile_weapon_visual_glyphs,x[\s\S]+lsr\s+lsr\s+lsr\s+lsr[\s\S]+bpl @row/);
  assert.doesNotMatch(source, /build_interceptor_projectile_glyphs:/);
  assert.match(source, /jsr HYBRID_BUILD_HOSTILE_GLYPHS/);
  for (const label of ["build_hostile_weapon_glyphs", "hostile_weapon_visual_glyphs"]) {
    assert.ok(labels.get(label) > 0x7bd0 && labels.get(label) < 0x7f10, `${label} is in the arena`);
  }
  const arenaImage = fs.readFileSync(path.join(root, "build", "encounter-director-code-arena.bin"));
  const builderOffset = labels.get("build_hostile_weapon_glyphs") - 0x7bd0;
  // RE-POINTED 2026-10-01, roadmap 4.6 step 5 (plan §8.3): the default loop
  // is the same 18 bytes; what followed it was the rts, and is now the tail
  // that lays the level's weapon looks over these defaults - it opens by
  // reading the core page's magic (lda $AA00). tests/level-payload.test.mjs
  // runs that tail.
  const builder = arenaImage.subarray(builderOffset, builderOffset + 21);
  assert.deepEqual([...builder],
    [0xa2, weapons.hostileWeaponVisuals.length * 8 - 1,
      0xbd, labels.get("hostile_weapon_visual_glyphs") & 0xff, labels.get("hostile_weapon_visual_glyphs") >> 8,
      0x9d, 0xd0, 0x46, 0x4a, 0x4a, 0x4a, 0x4a, 0x9d, 0x20, 0x47, 0xca, 0x10, 0xf0, 0xad, 0x00, 0xaa],
  "assembled builder writes glyphs 90+ and 100+ from the authored table");
  assert.equal(weapons.glyphs.player_fighter.some((glyph) => glyph.includes(0xc0)), true);
});

test("Player PairShot publishes all eight logical vertical phases without changing its 36-glyph ABI", () => {
  assert.equal(weapons.player_fighter.verticalPhases, 8);
  assert.equal(weapons.glyphs.player_fighter.length, 36);
  // VS65-58: all published and reserved phases draw the same solid bolt.
  for (let horizontal = 0; horizontal < 4; horizontal += 1) {
    const expected = Array(8).fill(0xc0 >> (horizontal * 2));
    for (let phase = 0; phase < 9; phase += 1) {
      const glyph = weapons.glyphs.player_fighter[horizontal * 9 + phase];
      assert.deepEqual(glyph, expected);
    }
  }
  // VS65-254: the code is mapped by map_fighter_projectile_slot (the Light
  // kernel's PAIRSHOT_MAP; before the fence, or by the renderer for a slot the
  // pre-fence pass did not reach): X bit 1 picks the stride pair, Y & 7 the phase.
  const mapper = fs.readFileSync(path.join(root, "src", "hybrid", "light-kernel.s"), "utf8").slice(
    fs.readFileSync(path.join(root, "src", "hybrid", "light-kernel.s"), "utf8").indexOf("map_fighter_projectile_slot:"),
    fs.readFileSync(path.join(root, "src", "hybrid", "light-kernel.s"), "utf8").indexOf("pairshot_map_end:"));
  assert.match(mapper,
    /lda FIGHTER_PROJECTILE_X,x\s+lsr\s+lsr[^\n]*\n\s+lda FIGHTER_PROJECTILE_Y,x\s+and #\$07[^\n]*\n\s+bcc :\+\s+adc #\(PLAYER_FIGHTER_PROJECTILE_GLYPH_STRIDE\*2-1\)[^\n]*\n:\s+adc #PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE/);
  assert.match(source.slice(source.indexOf("compose_player_fighter_projectile_glyph:"),
    source.indexOf("profile_projectile_compose_end")),
  /@merge_projectile_phase:[\s\S]+lda \(src_ptr\),y[\s\S]+ora \(dst_ptr\),y/);
});

test("hostile screen code follows weapon_class, not the emitter, and keeps the global red bank", () => {
  const CHARSET_BASE_ADDRESS = 0x4400;
  // ACTIVE = owner bits | (weapon_class << 3); X bit 1 selects the right phase.
  for (const [active, x, screenByte] of [
    [0x0a, 96, 0xda], [0x0b, 98, 0xe4],    // Raider P1/P2 PULSE
    [0x0e, 98, 0xe4],                      // Light Wingman PULSE
    [0x16, 98, 0xe5], [0x16, 96, 0xdb],    // Light Interceptor LASER
    [0x1e, 96, 0xdc], [0x1e, 98, 0xe6],    // Bomber (3)
  ]) {
    assert.equal(hostileProjectileScreenCode(active, x), screenByte);
  }
  // 4.5d: a BOMBER shell publishes its exhaust phase (visual 4) while frame & 4.
  for (const [active, x, frame, screenByte] of [
    [0x1e, 96, 3, 0xdc], [0x1e, 96, 4, 0xdd], [0x1f, 98, 7, 0xe7], [0x1f, 98, 8, 0xe6],
    [0x0a, 96, 4, 0xda], [0x16, 98, 4, 0xe5],
  ]) {
    assert.equal(hostileProjectileScreenCode(active, x, frame), screenByte);
  }
  const generated = buildInterceptorProjectileGlyphBank(weapons,
    new Uint8Array(weapons.glyphs.interceptor.length * 8));
  const screenByte = hostileProjectileScreenCode(0x16, 98);
  const effectiveGlyph = screenByte & 0x7f;
  assert.deepEqual({ effectiveGlyph, glyphAddress: CHARSET_BASE_ADDRESS + effectiveGlyph * 8 },
    { effectiveGlyph: 101, glyphAddress: 0x4728 });
  assert.deepEqual([...generated.subarray(11 * 8, 12 * 8)],
    [0x03, 0x03, 0x03, 0x03, 0x03, 0x03, 0x03, 0x00]); // VS65-230: no highlight tip
  assert.equal(screenByte >>> 7, 1,
    "bit 7 keeps the hostile attribute: the glyphs' %11 body shows COLPF3, the region's hue (VS65-185)");
  // Projectile colour is a glyph property: the global COLPF3 is not changed.
  assert.equal(weapons.interceptor.colourRegister, "COLPF3");
  assert.equal(weapons.interceptor.colourValue, 0x46);
  assert.match(source, /GAMEPLAY_COLPF3 = INTERCEPTOR_PROJECTILE_COLOR/);
  // VS65-254: the mapper stores the code per slot (FIGHTER_PROJECTILE_NEXT_CODE).
  assert.match(fs.readFileSync(path.join(root, "src", "hybrid", "light-kernel.s"), "utf8").slice(
    fs.readFileSync(path.join(root, "src", "hybrid", "light-kernel.s"), "utf8").indexOf("map_fighter_projectile_slot:"),
    fs.readFileSync(path.join(root, "src", "hybrid", "light-kernel.s"), "utf8").indexOf("pairshot_map_end:")),
    /@interceptor_code:\s+jsr hostile_projectile_screen_code\s+@code_ready:\s+sta FIGHTER_PROJECTILE_NEXT_CODE,x/);
  const renderer = source.slice(source.indexOf("render_fighter_projectile_overlays:"),
    source.indexOf("; -----------------------------------------------------------------------------\n; Enemy"));
  assert.match(renderer,
    /lda FIGHTER_PROJECTILE_NEXT_CODE,x\s+sta loader_repeat_value/);
  assert.match(source,
    /hostile_projectile_screen_code:\s+lda FIGHTER_PROJECTILE_ACTIVE,x\s+lsr\s+lsr\s+lsr\s+sta loader_repeat_value[\s\S]+adc #\(HOSTILE_WEAPON_GLYPH_BASE\|\$80\)\s+adc loader_repeat_value\s+rts/);
  assert.match(source,
    /resolve_effect_backing_below_enemy_pairshot:[\s\S]+?cmp #\(INTERCEPTOR_PROJECTILE_GLYPH_BASE\|\$80\)\s+bcc resolve_effect_pairshot_unchanged\s+cmp #\(\(INTERCEPTOR_PROJECTILE_GLYPH_BASE\+INTERCEPTOR_PROJECTILE_GLYPH_STRIDE\+HOSTILE_WEAPON_VISUAL_COUNT\)\|\$80\)\s+bcs resolve_effect_pairshot_unchanged/);
});

// RENAMED and RE-PINNED 2026-10-06 ("... is Atari yellow ..."): plasma FX B2 (docs/plans/plasma-fx.md §14, owner decision 2026-10-06): the player side is cyan $AE, reversing decision U's yellow $1E.
test("actual PlayerFighter projectile bank is the player side's cyan without changing PlayerFighter PMG colours", () => {
  assert.deepEqual([weapons.player_fighter.colourRegister, weapons.player_fighter.colourValue], ["COLPF2", 0x9e]);
  // RE-POINTED 2026-10-05, plasma FX decision 1 (docs/plans/plasma-fx.md): COLPF2
  // is the player's side and a build parameter for the colour smoke; the
  // release build takes the asset's byte, asserted above.
  assert.match(source, /\.ifndef PLAYER_SIDE_COLOUR_OVERRIDE\s+PLAYER_SIDE_COLOUR = PLAYER_FIGHTER_PROJECTILE_COLOR/);
  assert.match(source, /GAMEPLAY_COLPF2 = PLAYER_SIDE_COLOUR/);
  assert.match(source, /lda #GAMEPLAY_COLPF2\s+sta COLPF2/);
  assert.match(source, /lda #\$0E[^\n]*\n\s*sta COLPM0/);
  assert.match(source, /lda #\$28[^\n]*\n\s*sta COLPM3/);
  // capital-hulls v2 keeps these two in the core group: they are resident in
  // every level hull set and no enemy style may re-bank them.
  assert.equal(hulls.core.effects.find(({ name }) => name === "enemy_engine_energy").screenBank,
    "pf3", "enemy engine energy remains in the red bank rather than inheriting yellow");
  assert.equal(hulls.core.effects.find(({ name }) => name === "enemy_launch_flash").screenBank,
    "pf3", "enemy launch flash remains in the red bank rather than inheriting yellow");
});

test("capital shells remain materially longer than both fighter projectile classes", () => {
  const { player, interceptor, capital } = hulls.broadside.projectileVisuals;
  assert.deepEqual([player.widthHpos, player.height, interceptor.widthHpos, interceptor.height],
    [1, 2, 2, 3]);
  assert.deepEqual([capital.widthHpos, capital.height], [8, 6]);
  assert.ok(capital.widthHpos >= player.widthHpos * 2);
  assert.ok(capital.widthHpos >= interceptor.widthHpos * 2);
  assert.match(integrationSource,
    /render_capital_shell_overlay:[\s\S]+sta \(dst_ptr\),y[\s\S]+iny[\s\S]+sta \(dst_ptr\),y/);
});

test("assembled burst controllers use accepted counts, intervals, speeds and damage", () => {
  assert.deepEqual({
    player_fighterCount: weapons.player_fighter.burstCount,
    player_fighterActiveLimit: weapons.player_fighter.activeLimit,
    player_fighterRapidCount: weapons.player_fighter.rapidFireBurstCount,
    player_fighterSpreadCount: weapons.player_fighter.spreadShotBurstCount,
    player_fighterSpreadCooldown: weapons.player_fighter.spreadShotCooldownFrames,
    player_fighterInterval: weapons.player_fighter.burstIntervalFrames,
    player_fighterSpeed: weapons.player_fighter.speedScanlines,
    player_fighterPost: weapons.player_fighter.postBurstFrames,
    interceptorCount: weapons.interceptor.burstCount,
    interceptorActiveLimit: weapons.interceptor.activeLimit,
    interceptorInterval: weapons.interceptor.burstIntervalFrames,
    interceptorSpeed: weapons.interceptor.speedScanlines,
    interceptorPost: weapons.interceptor.postBurstFrames,
    interceptorDamage: weapons.interceptor.damage,
  }, {
    player_fighterCount: 4, player_fighterActiveLimit: 5, player_fighterRapidCount: 5,
    // RE-PINNED 2026-10-01 (recorded failures review, A12): the Spread burst count is 2 fire
    // events, the volley and its centre follow-up
    // (assets/graphics/fighter-weapons.json, since db64ca8); it was 4.
    player_fighterSpreadCount: 2, player_fighterSpreadCooldown: 28,
    player_fighterInterval: 9, player_fighterSpeed: 6, player_fighterPost: 12,
    interceptorCount: 5, interceptorActiveLimit: 5, interceptorInterval: 15, interceptorSpeed: 2,
    interceptorPost: [60, 50, 40], interceptorDamage: 10,
  });
  assert.match(source,
    /update_player_fighter_weapon:[\s\S]+player_fighter_pairshot_burst_counts[\s\S]+player_fighter_fire_intervals/);
  // The enemy burst reads its count and interval from the archetype profile
  // the C admission path publishes (same re-pin).
  assert.match(source, /update_enemy_weapon_runtime:[\s\S]+ENEMY_PROFILE_BURST_COUNT[\s\S]+ENEMY_PROFILE_BURST_INTERVAL/);
  assert.match(source, /update_fighter_projectiles:[\s\S]+interceptor_projectile_hits_player[\s\S]+ENEMY_PULSE_DAMAGE_UNITS[\s\S]+apply_player_damage/);
});
