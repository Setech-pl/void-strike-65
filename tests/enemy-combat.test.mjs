import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  beginEnemyDamageFrame,
  createEnemyCombatState,
  createEnemyDamageState,
  ENEMY_DAMAGE_SOURCES,
  enemyFireCooldown,
  enemyPulseSpawnPosition,
  ENEMY_COMBAT_SECTOR_STATES,
  ENEMY_FULLY_VISIBLE_TOP,
  projectileVisualMetrics,
  queueEnemyDamage,
  resolveEnemyDamage,
  createInterceptorPursuitState,
  simulateInterceptorSoftPursuit,
  simulateEnemyCombatFrames,
  simulateNaturalInterceptorFire,
  stepEnemyCombatFrame,
  sweptHorizontalProjectileTargets,
  sweptEnemyPulseHitsPlayer,
} from "../scripts/enemy-combat.mjs";
import {
  compileEnemyRoster,
  ENEMY_WEAPON_PROFILES,
  loadEnemyRosterDefinition,
} from "../scripts/enemy-roster.mjs";
import { readRuntimeBytes as readAssembledRuntimeBytes } from "../scripts/runtime-image.mjs";
import {
  createEnemyCombatSequencePreview,
  createEnemyPaletteCandidatePreview,
  createInterceptorNaturalFireTrace,
  createProjectileCollisionScoringPreview,
  createProjectileVisualLanguagePreview,
  inspectPng,
  readEnemyCombatSequenceRuntimeState,
  readEnemyPaletteCandidateRuntimeState,
  readGameGraphicsSource,
  readProjectileCollisionScoringRuntimeState,
  readProjectileVisualLanguageRuntimeState,
} from "../scripts/preview.mjs";
import { loadCapitalHullsDefinition } from "../scripts/capital-hulls.mjs";

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const rootDirectory = path.resolve(testDirectory, "..");
const definitionPath = path.join(rootDirectory, "assets", "graphics", "enemy-roster.json");
const hulls = loadCapitalHullsDefinition(
  path.join(rootDirectory, "assets", "graphics", "capital-hulls.json"),
);
const asset = compileEnemyRoster(loadEnemyRosterDefinition(definitionPath), rootDirectory);
const [interceptor, talon, bomber] = asset.implemented;
const source = fs.readFileSync(path.join(rootDirectory, "src", "main.s"), "utf8");
const lifecycleSource = fs.readFileSync(
  path.join(rootDirectory, "src", "c", "lifecycle.c"), "utf8");
const glueSource = fs.readFileSync(
  path.join(rootDirectory, "src", "integration-glue.s"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(rootDirectory, "build", "manifest.json"), "utf8"));
const labels = new Map(
  ["build/void-strike-65.lbl", "build/encounter-director.lbl"]
    .flatMap((file) => fs.readFileSync(path.join(rootDirectory, file), "utf8").split(/\r?\n/))
    .map((line) => /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim()))
    .filter(Boolean)
    .map((match) => [match[2], Number.parseInt(match[1], 16)]),
);

function readRuntimeBytes(address, length) {
  return readAssembledRuntimeBytes(rootDirectory, address, length);
}

test("selected Interceptor palette matches the Hostile hull hue with independent luminance and eye", () => {
  assert.deepEqual(asset.runtime.colourPolicy.candidates, [
    { id: "HOSTILE_OXBLOOD", value: 0x42 },
    { id: "HOSTILE_BURGUNDY", value: 0x44 },
    { id: "HOSTILE_SCARLET", value: 0x48 },
  ]);
  assert.deepEqual(
    [asset.runtime.colourPolicy.bodyValue, asset.runtime.colourPolicy.accentValue],
    [0x44, 0x46],
  );
  const graphics = readGameGraphicsSource(source);
  const body = asset.runtime.colourPolicy.bodyValue;
  const eye = asset.runtime.colourPolicy.accentValue;
  const alliedHull = graphics.hardwareState.get("COLPF1");
  const hostileHull = graphics.hardwareState.get("COLPF3");
  const background = graphics.hardwareState.get("COLBK");
  assert.equal(body & 0xf0, hostileHull & 0xf0,
    "Interceptor body must use the Hostile hull hue family");
  assert.notEqual(body & 0x0f, hostileHull & 0x0f,
    "Interceptor and Hostile hull must not share luminance");
  assert.notEqual(body & 0x0f, background & 0x0f,
    "Interceptor must not share the background luminance");
  assert.notEqual(body & 0xf0, alliedHull & 0xf0,
    "Interceptor must no longer use the Allied hull hue family");
  assert.equal((eye & 0x0f) - (body & 0x0f), 2,
    "the red eye remains one GTIA luminance step brighter than the body");
  assert.deepEqual(
    [graphics.hardwareState.get("COLPM0"), graphics.hardwareState.get("COLPM1"),
      graphics.hardwareState.get("COLPM2"), graphics.hardwareState.get("COLPM3")],
    [0x0e, 0x44, 0x44, 0x28],
  );
  const resolver = source.slice(source.indexOf("resolve_enemy_damage:"),
    source.indexOf("insert_top_score:"));
  assert.doesNotMatch(resolver, /COLPM1|COLPM2|HPOSP1|HPOSP2/);
  // Re-recorded 2026-09-22, owner smoke 2026-09-21: the Heavy break-up
  // (plan-4.6-placement.md §7.4 variant 2) reversed "a Heavy death publishes no
  // character effect". The kill-frame entry is still a three-byte jmp out of
  // the resident segment and it still reaches begin_enemy_fighter_explosion
  // first, so the 24-frame lifecycle hold and the COLBK flash are untouched;
  // what follows it now is the deferrable token claim and, when that is
  // granted, the five-cell break-up.
  assert.match(source,
    /spawn_interceptor_breakup_effects:[\s\S]+jmp heavy_death_feedback/);
  assert.match(source,
    /heavy_death_feedback:\s*\n\s*jsr begin_enemy_fighter_explosion\n/);
  assert.match(source,
    /materialize_interceptor_breakup_effects:\s+rts/);
  assert.match(source,
    /tick_shared_fighter_explosions:[\s\S]+cpx #FIGHTER_EXPLOSION_ENEMY_SLOT[\s\S]+beq @tick/);
  assert.match(source,
    /start_gameplay:[\s\S]+lda #BROADSIDE_WARNING_COLOUR[^\n]*\n\s+sta COLPM1\s+sta COLPM2[\s\S]+GAMEPLAY_MUSIC_START/,
  "VS65-85: a new game publishes the idle warning colour before Heavy admission");
  assert.match(source, /ENEMY_EXPLOSION_CORE_COLOR = \$84/);
});

test("release Interceptor uses bounded soft pursuit rather than a player-independent sinusoid", () => {
  const policy = asset.runtime.movementPolicy.interceptorSoftPursuit;
  assert.deepEqual(policy, {
    targetSamplingIntervalFrames: 8,
    deadZoneHpos: 3,
    horizontalAccelerationHpos: 1,
    maximumHorizontalVelocityHpos: 1,
    player_fighterReferenceSpeedHposPerFrame: 2,
    movementStepHpos: 2,
    maximumSpeedRatioNumerator: 4,
    maximumSpeedRatioDenominator: 5,
    weaveAmplitudeHpos: 4,
    weavePeriodFrames: 32,
    attackActiveTop: 16,
    attackActiveBottomExclusive: 240,
  });
  const start = createInterceptorPursuitState(asset, { x: 128, y: 56 });
  const left = simulateInterceptorSoftPursuit(asset, {
    frameCount: 64,
    initialState: start,
    playerXForFrame: () => 88,
  });
  const right = simulateInterceptorSoftPursuit(asset, {
    frameCount: 64,
    initialState: start,
    playerXForFrame: () => 160,
  });
  assert.ok(left.trace[15].x < start.x, "sustained left target affects the Interceptor within 16 PAL frames");
  assert.ok(right.trace[15].x > start.x, "sustained right target affects the Interceptor within 16 PAL frames");
  assert.notDeepEqual(left.trace.map(({ x }) => x), right.trace.map(({ x }) => x),
    "identical Interceptor spawn state produces player-dependent trajectories");
  for (const trace of [left.trace, right.trace]) {
    assert.equal(trace.every(({ x }) => x >= interceptor.logicalBounds[0] &&
      x <= interceptor.logicalBounds[1]), true);
    assert.equal(trace.every(({ velocityX }) => Math.abs(velocityX) <= 1), true);
  }
});

test("Interceptor maximum lateral speed is exactly 4/5 of the PlayerFighter reference", () => {
  const policy = asset.runtime.movementPolicy.interceptorSoftPursuit;
  const initialX = 112;
  const frames = policy.maximumSpeedRatioDenominator;
  const pursuit = simulateInterceptorSoftPursuit(asset, {
    frameCount: frames,
    initialState: createInterceptorPursuitState(asset, { x: initialX, y: 56 }),
    playerXForFrame: () => 160,
  });
  const interceptorDistance = pursuit.trace.reduce((sum, frame) =>
    sum + Math.abs(frame.movedHpos), 0);
  const player_fighterDistance = frames * policy.player_fighterReferenceSpeedHposPerFrame;
  assert.equal(interceptorDistance, 8);
  assert.equal(player_fighterDistance, 10);
  assert.equal(interceptorDistance * 5, player_fighterDistance * 4);
  assert.deepEqual(pursuit.trace.map(({ moveAccumulator }) => moveAccumulator), [4, 3, 2, 1, 0]);
  assert.deepEqual(pursuit.trace.map(({ movedHpos }) => movedHpos), [0, 2, 2, 2, 2],
    "Interceptor moves two HPOS on exactly four of each five sustained pursuit frames");
  assert.equal(pursuit.trace.at(-1).x, initialX + interceptorDistance);
  assert.deepEqual(manifest.enemyRoster.movementPolicy.interceptorSoftPursuit, policy);
  assert.match(source,
    /update_interceptor_soft_pursuit:[\s\S]+INTERCEPTOR_MOVE_ACCUMULATOR[\s\S]+INTERCEPTOR_SPEED_NUMERATOR[\s\S]+INTERCEPTOR_SPEED_DENOMINATOR/);
});

test("stationary PlayerFighter is intercepted while active manoeuvring opens the lateral gap", () => {
  const stationaryPlayerX = 136;
  const idlePursuit = simulateInterceptorSoftPursuit(asset, {
    frameCount: 32,
    initialState: createInterceptorPursuitState(asset, { x: 88, y: 56 }),
    playerXForFrame: () => stationaryPlayerX,
  });
  assert.equal(idlePursuit.trace.some(({ x }) =>
    x < stationaryPlayerX + 8 && x + interceptor.visibleWidth > stationaryPlayerX), true,
  "a sustained Interceptor pursuit must reach an idle PlayerFighter envelope");

  const player_fighterStartX = 120;
  const interceptorStartX = 100;
  const centreCorrection = (interceptor.visibleWidth - 8) / 2;
  const activePursuit = simulateInterceptorSoftPursuit(asset, {
    frameCount: 5,
    initialState: createInterceptorPursuitState(asset, { x: interceptorStartX, y: 56 }),
    playerXForFrame: (frame) => player_fighterStartX + (frame + 1) * 2,
  });
  const initialGap = player_fighterStartX - interceptorStartX - centreCorrection;
  const finalGap = activePursuit.trace.at(-1).playerX - activePursuit.state.x - centreCorrection;
  assert.equal(finalGap, initialGap + 2,
    "a five-frame maximum-speed PlayerFighter manoeuvre must gain two HPOS on the Interceptor");
});

test("Interceptor fractional phase resets after spawn, player life, and new game", () => {
  const routines = new Map([
    ["new game", source.slice(source.indexOf("init_state:"), source.indexOf("clear_pmg:"))],
    ["spawn", source.slice(source.indexOf("reset_enemy:"),
      source.indexOf("reset_enemy_fire_cooldown:"))],
    ["player life", source.slice(source.indexOf("clear_fighter_projectiles:"),
      source.indexOf("clear_player_fighter_projectiles:"))],
  ]);
  for (const [pathName, routineSource] of routines) {
    assert.match(routineSource, /lda #\$00[\s\S]+sta INTERCEPTOR_MOVE_ACCUMULATOR/,
      `${pathName} must deterministically restart the 4/5 movement phase`);
  }
  assert.match(source.slice(source.indexOf("respawn_player:"),
    source.indexOf("tick_respawn_invulnerability:")), /jsr clear_fighter_projectiles/,
  "player respawn must use the projectile reset path that restarts Interceptor phase");
});

test("Interceptor pursuit reverses gradually and preserves a small deterministic weave", () => {
  const reversal = simulateInterceptorSoftPursuit(asset, {
    frameCount: 64,
    initialState: createInterceptorPursuitState(asset, { x: 128, y: 56 }),
    playerXForFrame: (frame) => frame < 24 ? 88 : 160,
  });
  const sampled = reversal.trace.filter(({ sampled }) => sampled);
  const firstRight = sampled.findIndex(({ velocityX, frame }) => frame >= 24 && velocityX > 0);
  assert.ok(firstRight > 0);
  assert.equal(sampled[firstRight - 1].velocityX, 0,
    "a signed reversal passes through zero for one sample interval");
  const stationary = simulateInterceptorSoftPursuit(asset, {
    frameCount: 64,
    initialState: createInterceptorPursuitState(asset, { x: 120, y: 56 }),
    playerXForFrame: () => 124,
  });
  assert.ok(new Set(stationary.trace.map(({ x }) => x)).size > 1,
    "a stationary PlayerFighter retains the Interceptor's bounded weave");
  assert.match(source,
    /update_interceptor_soft_pursuit:[\s\S]+INTERCEPTOR_TARGET_SAMPLE_INTERVAL[\s\S]+player_x[\s\S]+enemy_velocity_x/);
});

test("assembled archetype descriptors assign only Interceptor PairShot fire", () => {
  assert.deepEqual(asset.implemented.map(({ weaponProfileId }) => weaponProfileId),
    [ENEMY_WEAPON_PROFILES.SINGLE_PULSE, ENEMY_WEAPON_PROFILES.NONE,
      ENEMY_WEAPON_PROFILES.NONE]);
  assert.deepEqual([...readRuntimeBytes(labels.get("_enemy_archetypes"), 12)],
    [1, 0, 1, 5, 15, 60, 50, 40, 1, 1, 0x10, 1]);
  assert.deepEqual(asset.runtime.weaponPolicy.singlePulse, {
    renderer: "ANTIC4_GLYPH_POOL",
    poolSlots: 5,
    activeLimit: 5,
    visiblePulsesPerObject: 2,
    pairGlyphRows: [1, 2, 5, 6],
    burstCount: 5,
    burstIntervalFrames: 15,
    postBurstFrames: [60, 50, 40],
    speed: 2,
    height: 3,
    widthHpos: 2,
    damage: 10,
    lifetimeFrames: 96,
    colourRegister: "COLPF3",
    colourValue: 0x46,
  });
  assert.equal(asset.inventory.slice(3).every(({ implemented }) => implemented === false), true);
});

test("five-shot burst uses the further-reduced interval and existing difficulty pauses", () => {
  assert.deepEqual([0, 1, 2].map((difficulty) => enemyFireCooldown(asset, difficulty)),
    [60, 50, 40]);
  for (const [difficulty, postBurst] of [[0, 60], [1, 50], [2, 40]]) {
    const simulation = simulateNaturalInterceptorFire(asset, {
      difficulty,
      frameCount: 180,
      initialEnemyY: ENEMY_FULLY_VISIBLE_TOP,
    });
    const allocations = simulation.trace.filter(({ allocationResult }) =>
      allocationResult === "ALLOCATED");
    assert.deepEqual(allocations.slice(0, 5).map(({ frame }) => frame),
      [1, 16, 31, 46, 61]);
    assert.equal(allocations[4].cooldown, postBurst);
    assert.equal(allocations[5]?.frame, 61 + postBurst);
  }
});

test("release Interceptor enters progressively and naturally reaches burst allocation", () => {
  for (const difficulty of [0, 1, 2]) {
    const { state, trace } = simulateNaturalInterceptorFire(asset, {
      difficulty,
      frameCount: 100,
      initialEnemyY: ENEMY_FULLY_VISIBLE_TOP - interceptor.height,
    });
    const allocation = trace.find(({ allocationResult }) => allocationResult === "ALLOCATED");
    assert.equal(allocation.frame, interceptor.height);
    assert.equal(allocation.visibility, true);
    assert.equal(allocation.projectileOwner, "INTERCEPTOR");
    assert.equal(allocation.renderSlot, "PF0");
    assert.equal(allocation.hpos, 127);
    assert.equal(allocation.activePlayfieldProjectiles.length, 1);
    assert.ok(state.shotsFired >= 5);
  }
  assert.match(source, /reset_enemy:[\s\S]+jsr HYBRID_ENEMY_SPAWN_RAIDERS/);
  // Roadmap 4.4: enemy_archetypes became a tagged union (record[]/byte[]) so
  // the Light slot can index a selected record by byte offset; Raider HP is
  // still read from record 0. 4.5c: HP comes from the selected Heavy record.
  assert.match(lifecycleSource,
    /void enemy_c_spawn_raiders[\s\S]+ENEMY_HP_0 = heavy_armoured_hp\[DIFFICULTY_SETTING\][\s\S]+ENEMY_HP_0 = heavy_spawn_hp\[heavy_scratch\][\s\S]+ENEMY_LIVE_COUNT = RAIDER_SLOT_COUNT/);
});

test("natural playfield pulse remains visible while moving two scanlines per frame", () => {
  const { trace } = simulateNaturalInterceptorFire(asset, {
    difficulty: 1,
    frameCount: 12,
    initialEnemyY: ENEMY_FULLY_VISIBLE_TOP,
  });
  const allocationIndex = trace.findIndex(({ allocationResult }) => allocationResult === "ALLOCATED");
  const frames = trace.slice(allocationIndex, allocationIndex + 4);
  assert.deepEqual(frames.map(({ activePlayfieldProjectiles }) =>
    activePlayfieldProjectiles.find(({ renderSlot }) => renderSlot === 0)?.y),
  [38, 40, 42, 44]);
  assert.equal(frames.every(({ sizeM }) => sizeM === 0x54), true,
    "fighter playfield rendering leaves every capital SIZEM pair unchanged");
});

test("inactive, exploding, off-screen, and weaponless enemies cannot fire", () => {
  const expired = { ...createEnemyCombatState(asset), fireTimer: 0 };
  for (const context of [
    { enemyActive: false },
    { enemyExploding: true },
    { enemyY: 20 },
    { enemyY: 240 },
    { archetype: talon },
    { archetype: bomber },
  ]) {
    assert.equal(stepEnemyCombatFrame(asset, expired, context).shotsFired, 0);
  }
});

test("pulse origin follows the active frame centre and moves down two scanlines per frame", () => {
  const policy = asset.runtime.weaponPolicy.singlePulse;
  const origin = enemyPulseSpawnPosition(interceptor, 120, 56, policy);
  assert.deepEqual(origin, {
    x: 120 + Math.floor(interceptor.visibleWidth / 2) - 1,
    y: 56 + interceptor.projectileSpawnYOffset,
  });
  let state = { ...createEnemyCombatState(asset), fireTimer: 0 };
  state = stepEnemyCombatFrame(asset, state, { enemyX: 120, enemyY: 56 });
  const spawned = state.pool.find(Boolean);
  assert.deepEqual([spawned.x, spawned.y, spawned.speed, spawned.damage],
    [origin.x, origin.y, 2, 10]);
  state = stepEnemyCombatFrame(asset, state, {
    enemyX: 120,
    enemyY: 56,
    player: { x: 80, y: 200, width: 8, height: 16 },
  });
  assert.equal(state.pool.find(Boolean).y, origin.y + 2);
});

test("swept collision catches between-frame crossings and one pulse causes one ten-point hit", () => {
  const policy = asset.runtime.weaponPolicy.singlePulse;
  assert.equal(sweptEnemyPulseHitsPlayer(
    { x: 127, previousY: 149, y: 154 },
    { x: 124, y: 152, width: 8, height: 16 },
    policy,
  ), true);
  let state = { ...createEnemyCombatState(asset), fireTimer: 0 };
  state = stepEnemyCombatFrame(asset, state, {
    enemyX: 120,
    enemyY: 136,
    player: { x: 124, y: 152, width: 8, height: 16 },
  });
  assert.equal(state.shotsFired, 1);
  state = stepEnemyCombatFrame(asset, state, {
    enemyX: 120,
    enemyY: 136,
    player: { x: 124, y: 152, width: 8, height: 16 },
  });
  assert.deepEqual([state.playerHits, state.playerDamage, state.playerHealth, state.score],
    [1, 10, 90, 0]);
  assert.equal(state.pool[0], null);
  const later = stepEnemyCombatFrame(asset, state, {
    enemyX: 120,
    enemyY: 136,
    player: { x: 124, y: 152, width: 8, height: 16 },
  });
  assert.equal(later.playerDamage, 10, "a consumed pulse cannot hit twice");
});

test("respawn invulnerability consumes intersecting pulses without player damage", () => {
  let state = { ...createEnemyCombatState(asset), fireTimer: 0 };
  state = stepEnemyCombatFrame(asset, state, { enemyX: 120, enemyY: 166 });
  state = stepEnemyCombatFrame(asset, state, {
    enemyX: 120,
    enemyY: 166,
    playerInvulnerable: true,
  });
  assert.deepEqual([state.playerHits, state.playerDamage, state.playerHealth], [0, 0, 100]);
  state = stepEnemyCombatFrame(asset, state, {
    enemyX: 120,
    enemyY: 166,
    playerInvulnerable: true,
  });
  assert.deepEqual([state.playerHits, state.playerDamage, state.playerHealth], [1, 0, 100]);
  assert.equal(state.pool[0], null);
});

test("Interceptor playfield pool cannot overwrite M0 or active capital missiles", () => {
  let state = createEnemyCombatState(asset);
  for (let frame = 0; frame < 70; frame += 1) {
    state = stepEnemyCombatFrame(asset, state, { enemyX: 120, enemyY: 56 });
  }
  assert.equal(state.shotsFired, 5);
  assert.equal(state.pool.length, 5);
  assert.match(source, /MISSILE_M0_MASK = \$03/);
  const fighterRenderer = source.slice(source.indexOf("render_fighter_projectile_overlays:"),
    source.indexOf("; -----------------------------------------------------------------------------\n; Enemy"));
  assert.doesNotMatch(fighterRenderer, /MISSILES|HPOSM|SIZEM|COLPM/);
});

test("Raider active-limit rejection defers one pulse without catch-up", () => {
  let state = createEnemyCombatState(asset);
  state.pool = state.pool.map((_, index) => index < 5 ? {
    active: true, owner: "INTERCEPTOR", x: 80 + index * 4, y: 80,
    previousY: 80, speed: 2, damage: 10, lifetime: 96,
  } : null);
  state = stepEnemyCombatFrame(asset, state, { enemyX: 120, enemyY: 56 });
  assert.deepEqual([state.shotsFired, state.burstRemaining, state.fireTimer], [0, 5, 0]);
  state.pool[0] = null;
  state = stepEnemyCombatFrame(asset, state, { enemyX: 120, enemyY: 56 });
  assert.equal(state.shotsFired, 1);
  state = stepEnemyCombatFrame(asset, state, { enemyX: 120, enemyY: 56 });
  assert.deepEqual([state.shotsFired, state.fireTimer], [1, 14]);
});

test("EXPLODING and inactive Interceptors never fall through to the live PMG renderer", () => {
  const update = source.slice(source.indexOf("update_enemy:"),
    source.indexOf("draw_enemy:"));
  assert.match(update,
    /cmp #ENEMY_EXPLODING_STATE[\s\S]+FIGHTER_EXPLOSION_TIMER\+FIGHTER_EXPLOSION_ENEMY_SLOT[\s\S]+beq @reset\s+rts/);
  assert.match(update,
    /cmp #ENEMY_ACTIVE_STATE[\s\S]+beq @live\s+rts\s+@live:[\s\S]+jsr draw_enemy_member[\s\S]+jsr erase_enemy_departing_row/);
  assert.doesNotMatch(update, /jsr erase_enemy(?:\s|$)/,
    "live movement must not blank both complete PMG bodies before redraw");
  assert.match(source,
    /reset_enemy:[\s\S]+jsr reset_enemy_fire_cooldown\s+jmp draw_enemy/);
});

test("natural broadside firing uses an independent pool and preserves capital registers", () => {
  const broadside = simulateNaturalInterceptorFire(asset, {
    difficulty: 2,
    frameCount: 80,
    initialSizeM: 0x44,
  });
  assert.ok(broadside.state.shotsFired >= 5,
    "capital M1-M3 ownership cannot starve the independent Interceptor pool");
  assert.equal(broadside.trace.every(({ sizeM }) => sizeM === 0x44), true);
  assert.match(source, /jsr CAPITAL_VECTOR_UPDATE[\s\S]+jsr resolve_enemy_damage/);
});

test("natural-fire trace records burst allocation and playfield movement", () => {
  const trace = createInterceptorNaturalFireTrace(source, hulls);
  const lines = trace.trimEnd().split("\n");
  assert.match(lines[0],
    /frame,enemy_slot,archetype,visibility,enemy_y,burst_state,shot_index/);
  const openAllocation = lines.find((line) =>
    line.startsWith("OPEN_MEDIUM,1,") && line.includes(",ALLOCATED,INTERCEPTOR,PF0,"));
  assert.ok(openAllocation);
  const broadsideAllocation = lines.find((line) =>
    line.startsWith("BROADSIDE_HARD,1,") && line.includes(",ALLOCATED,INTERCEPTOR,PF0,"));
  assert.ok(broadsideAllocation);
  assert.match(openAllocation, /PF0:[0-9]+:[0-9]+>[0-9]+:2x3/);
});

test("released pulses survive the capital gate while terminal player lifecycle still clears them", () => {
  let state = { ...createEnemyCombatState(asset), fireTimer: 0 };
  state = stepEnemyCombatFrame(asset, state);
  assert.ok(state.pool[0]);
  state = stepEnemyCombatFrame(asset, state, {
    sectorState: ENEMY_COMBAT_SECTOR_STATES.DRAIN,
  });
  assert.ok(state.pool[0], "DRAIN stops the parent weapon without releasing its projectile");
  assert.equal(state.burstState, "WAITING");
  state = stepEnemyCombatFrame(asset, state, {
    sectorState: ENEMY_COMBAT_SECTOR_STATES.COMPLETE,
  });
  assert.ok(state.pool[0], "the independent projectile also survives COMPLETE");
  state = stepEnemyCombatFrame(asset, state, { playerActive: false });
  assert.equal(state.pool[0], null, "terminal player lifecycle retains full projectile cleanup");
  assert.match(source,
    /update_enemy_weapon_runtime:[\s\S]+jsr ordinary_wave_capital_blocked[\s\S]+bmi @stop/);
  assert.doesNotMatch(source.slice(source.indexOf("update_enemy_weapon_runtime:"),
    source.indexOf("allocate_interceptor_projectile:")), /clear_interceptor_projectiles/);
  assert.match(source, /apply_player_damage:[\s\S]+jsr clear_interceptor_pulses/);
  assert.match(source, /respawn_player:[\s\S]+jsr clear_fighter_projectiles/);
});

test("runtime routes every fighter hit through canonical damage-source arbitration", () => {
  const broadside = source.slice(source.indexOf("update_broadside:"),
    source.indexOf("schedule_broadside:"));
  assert.match(broadside,
    /@flying:[\s\S]+jmp @targets[\s\S]+capital_shell_collision_flags[\s\S]+and #\$02[\s\S]+DAMAGE_CAPITAL_HOSTILE[\s\S]+queue_enemy_damage/);
  assert.doesNotMatch(broadside.slice(broadside.indexOf("@interceptor_pulse:")), /add_ten_points/);
  assert.match(source,
    /update_fighter_projectiles:[\s\S]+DAMAGE_PLAYER_PROJECTILE[\s\S]+jsr queue_enemy_damage/);
  assert.match(source,
    /handle_collisions:[\s\S]+DAMAGE_PLAYER_CONTACT[\s\S]+jsr resolve_enemy_damage/);
  assert.match(source,
    /resolve_enemy_damage:[\s\S]+ENEMY_EXPLODING_STATE[\s\S]+jsr spawn_interceptor_breakup_effects[\s\S]+cmp #\(DAMAGE_CAPITAL_HOSTILE\+1\)[\s\S]+jsr add_archetype_score/);
});

test("canonical destruction policy awards descriptor score exactly once", () => {
  for (const [damageSource, expectedScore] of [
    [ENEMY_DAMAGE_SOURCES.PLAYER_PROJECTILE, interceptor.score],
    [ENEMY_DAMAGE_SOURCES.PLAYER_CONTACT, interceptor.score],
    [ENEMY_DAMAGE_SOURCES.CAPITAL_HOSTILE, interceptor.score],
    [ENEMY_DAMAGE_SOURCES.CAPITAL_ALLIED, 0],
    [ENEMY_DAMAGE_SOURCES.CLEANUP, 0],
  ]) {
    const enemy = createEnemyDamageState(interceptor);
    queueEnemyDamage(enemy, interceptor.hitPoints, damageSource);
    const result = resolveEnemyDamage(enemy);
    assert.deepEqual([result.destroyed, result.score, result.source],
      [true, expectedScore, damageSource]);
    assert.equal(enemy.exploding, true,
      "every accepted lethal source enters the shared fighter explosion lifecycle");
    assert.deepEqual(resolveEnemyDamage(enemy),
      { destroyed: false, score: 0, source: ENEMY_DAMAGE_SOURCES.CLEANUP });
    assert.equal(enemy.destructionCount, 1);
    assert.equal(enemy.scoreAwarded, expectedScore);
  }

  const differentScore = { ...interceptor, score: 70, hitPoints: 1 };
  const enemy = createEnemyDamageState(differentScore);
  queueEnemyDamage(enemy, 1, ENEMY_DAMAGE_SOURCES.PLAYER_PROJECTILE);
  assert.equal(resolveEnemyDamage(enemy).score, 70,
    "score comes from the active descriptor rather than a Interceptor literal");
});

test("Hostile capital friendly fire consumes the first shell hit and starts one scored explosion", () => {
  const enemy = createEnemyDamageState(interceptor);
  queueEnemyDamage(enemy, interceptor.hitPoints, ENEMY_DAMAGE_SOURCES.CAPITAL_HOSTILE);
  const first = resolveEnemyDamage(enemy);
  assert.deepEqual(first, {
    destroyed: true,
    score: interceptor.score,
    source: ENEMY_DAMAGE_SOURCES.CAPITAL_HOSTILE,
  });
  assert.equal(enemy.exploding, true);
  assert.equal(enemy.destructionCount, 1);
  assert.equal(enemy.scoreAwarded, interceptor.score);
  assert.deepEqual(resolveEnemyDamage(enemy), {
    destroyed: false,
    score: 0,
    source: ENEMY_DAMAGE_SOURCES.CLEANUP,
  });
  assert.match(source,
    /capital_shell_hits_enemy:[\s\S]+cmp #ENEMY_ACTIVE_STATE[\s\S]+ENEMY_MEMBER_STATE,x[\s\S]+jsr enemy_member_screen_y[\s\S]+jsr capital_shell_hits_target/);
  assert.match(source,
    /@flying:[\s\S]+DAMAGE_CAPITAL_HOSTILE[\s\S]+jsr queue_enemy_damage/);
});

test("contact scoring is independent of PlayerFighter damage, death, and invulnerability", () => {
  for (const player of [
    { health: 100, invulnerable: false, expectedHealth: 80 },
    { health: 20, invulnerable: false, expectedHealth: 0 },
    { health: 20, invulnerable: true, expectedHealth: 20 },
  ]) {
    const enemy = createEnemyDamageState(interceptor);
    beginEnemyDamageFrame(enemy);
    queueEnemyDamage(enemy, 1, ENEMY_DAMAGE_SOURCES.PLAYER_CONTACT);
    if (!player.invulnerable) player.health = Math.max(0, player.health - 20);
    const result = resolveEnemyDamage(enemy);
    assert.deepEqual([result.score, player.health], [interceptor.score, player.expectedHealth]);
  }
  const tough = createEnemyDamageState({ ...interceptor, hitPoints: 2, score: 90 });
  queueEnemyDamage(tough, 1, ENEMY_DAMAGE_SOURCES.PLAYER_CONTACT);
  assert.deepEqual(resolveEnemyDamage(tough), {
    destroyed: false,
    score: 0,
    source: ENEMY_DAMAGE_SOURCES.PLAYER_CONTACT,
  });
});

test("same-frame lethal credit follows projectile, contact, Hostile, allied, cleanup priority", () => {
  const enemy = createEnemyDamageState({ ...interceptor, hitPoints: 5, score: 30 });
  for (const sourceId of [
    ENEMY_DAMAGE_SOURCES.CLEANUP,
    ENEMY_DAMAGE_SOURCES.CAPITAL_ALLIED,
    ENEMY_DAMAGE_SOURCES.CAPITAL_HOSTILE,
    ENEMY_DAMAGE_SOURCES.PLAYER_CONTACT,
    ENEMY_DAMAGE_SOURCES.PLAYER_PROJECTILE,
  ]) queueEnemyDamage(enemy, 1, sourceId);
  const result = resolveEnemyDamage(enemy);
  assert.deepEqual(result, {
    destroyed: true,
    score: 30,
    source: ENEMY_DAMAGE_SOURCES.PLAYER_PROJECTILE,
  });
  assert.equal(enemy.destructionCount, 1);
});

test("capital-shell sweep chooses the first spatial target and consumes one hit", () => {
  const interceptorTarget = { id: "INTERCEPTOR", x: 122, y: 100, width: 16, height: 16, priority: 0 };
  const player_fighterTarget = { id: "PLAYER_FIGHTER", x: 120, y: 100, width: 8, height: 16, priority: 1 };
  const leftMoving = {
    previousX: 128, x: 126, y: 104,
    width: hulls.broadside.projectileVisuals.capital.widthHpos, height: 6, velocityX: -2,
  };
  assert.equal(sweptHorizontalProjectileTargets(leftMoving, [player_fighterTarget, interceptorTarget]).id,
    "INTERCEPTOR", "rightmost intersected target is first for a Hostile shell");

  const allied = {
    previousX: 118, x: 120, y: 104,
    width: hulls.broadside.projectileVisuals.capital.widthHpos, height: 6, velocityX: 2,
  };
  assert.equal(sweptHorizontalProjectileTargets(allied, [interceptorTarget]).id,
    "INTERCEPTOR");
  assert.equal(sweptHorizontalProjectileTargets({ ...allied, x: 110, previousX: 108 },
    [interceptorTarget]), null);
});

test("projectile definitions preserve PMG colours and make capital fire materially heavier", () => {
  const visuals = projectileVisualMetrics(hulls);
  assert.deepEqual(
    [visuals.player.color, visuals.interceptor.color, visuals.allied.color, visuals.hostile.color],
    [0x1e, 0x46, 0x1e, 0x46],
  );
  assert.deepEqual(
    [visuals.player.renderer, visuals.interceptor.renderer,
      visuals.allied.renderer, visuals.hostile.renderer],
    ["ANTIC4_GLYPH_POOL", "ANTIC4_GLYPH_POOL",
      "ANTIC4_PLAYFIELD_OVERLAY", "ANTIC4_PLAYFIELD_OVERLAY"],
  );
  assert.deepEqual(
    [visuals.player.width, visuals.player.height, visuals.interceptor.width, visuals.interceptor.height,
      visuals.allied.width, visuals.allied.height],
    [1, 2, 2, 3, 8, 6],
  );
  assert.ok(visuals.allied.width >= visuals.interceptor.width * 2,
    "capital travel-axis length is at least twice fighter fire");
  assert.ok(visuals.allied.occupiedPixels > visuals.interceptor.occupiedPixels * 2);
  assert.equal(visuals.allied.occupiedPixels, visuals.hostile.occupiedPixels);
  assert.match(glueSource,
    /render_capital_shell_overlay:[\s\S]+CAPITAL_PROJECTILE_HOSTILE_ATTRIBUTE[\s\S]+sta \(dst_ptr\),y/);
  assert.doesNotMatch(glueSource.slice(glueSource.indexOf("render_capital_shell_overlay:"),
    glueSource.indexOf("integration_broadside_release:")), /COLPM[0-3]|SIZEM/);
  assert.deepEqual(manifest.enemyRoster.projectileVisuals, hulls.broadside.projectileVisuals);
  assert.deepEqual(manifest.enemyRoster.damagePolicy, {
    priority: ["PLAYER_PROJECTILE", "PLAYER_CONTACT", "CAPITAL_HOSTILE",
      "CAPITAL_ALLIED", "ENEMY_PROJECTILE", "CLEANUP"],
    scoreAwarding: ["PLAYER_PROJECTILE", "PLAYER_CONTACT", "CAPITAL_HOSTILE"],
  });
});

test("all three palette review sheets are deterministic source-derived PAL-register evidence", () => {
  for (const [id, value] of [["HOSTILE_OXBLOOD", 0x42], ["HOSTILE_BURGUNDY", 0x44],
    ["HOSTILE_SCARLET", 0x48]]) {
    const state = readEnemyPaletteCandidateRuntimeState(source, id, hulls);
    assert.equal(state.candidate.value, value);
    assert.equal(state.panelDefinitions.length, 4);
    assert.deepEqual(state.panelDefinitions.slice(1).map(({ label }) => label), [
      "LEFT BOUND BESIDE ALLIED HULL",
      "CENTER WITH PLAYER_FIGHTER AND M0",
      "RIGHT BOUND BESIDE ENEMY HULL",
    ]);
    assert.equal(state.panelDefinitions.slice(1).every(({ enemyX }) =>
      enemyX >= interceptor.logicalBounds[0] && enemyX <= interceptor.logicalBounds[1]), true);
    const first = createEnemyPaletteCandidatePreview(source, id, hulls);
    const second = createEnemyPaletteCandidatePreview(source, id, hulls);
    assert.deepEqual(first, second);
    assert.deepEqual([inspectPng(first).width, inspectPng(first).height], [1280, 848]);
  }
});

test("combat review sheet derives burst geometry and playfield ownership from runtime data", () => {
  const state = readEnemyCombatSequenceRuntimeState(source, hulls);
  assert.deepEqual(
    [state.spawnedPulse.x, state.spawnedPulse.y, state.spawnedPulse.renderSlot,
      state.spawnedPulse.damage],
    [state.origin.x, state.origin.y, 0, 10],
  );
  assert.equal(state.panelDefinitions.length, 9);
  assert.deepEqual(state.panelDefinitions.map(({ label }) => label), [
    "INTERCEPTOR READY  RED SCANNER",
    "RED BURST SHOT 1  PLAYFIELD",
    "RED BURST PLUS YELLOW PLAYER_FIGHTER FIRE",
    "PULSE APPROACH  FIVE LINES PER FRAME",
    "PLAYER_FIGHTER HIT  10 DAMAGE  HEALTH 090",
    "INVULNERABLE INTERSECTION  NO DAMAGE",
    "CAPITAL SHELL PLUS INTERCEPTOR BURST",
    "ALLIED CAPITAL SHELL DESTROYS INTERCEPTOR",
    "CLEAN POOL  NO GHOST PIXELS",
  ]);
  const first = createEnemyCombatSequencePreview(source, hulls);
  assert.deepEqual(first, createEnemyCombatSequencePreview(source, hulls));
  assert.deepEqual([inspectPng(first).width, inspectPng(first).height], [1920, 1272]);
});

test("projectile visual-language sheet renders all four runtime classes and monochrome forms", () => {
  const state = readProjectileVisualLanguageRuntimeState(source, hulls);
  assert.deepEqual(state.panelDefinitions.map(({ label }) => label), [
    "PLAYER_FIGHTER PLAYFIELD  BRIGHT YELLOW  1X2",
    "INTERCEPTOR PLAYFIELD  SATURATED RED  2X3",
    "ALLIED CAPITAL  YELLOW GOLD  8X6",
    "HOSTILE CAPITAL  CRIMSON  8X6",
    "ALL FOUR  SAME NATIVE SCALE",
    "MONO FORM  FIGHTER SHORT  CAPITAL HEAVY",
  ]);
  assert.deepEqual(
    [state.metrics.player.occupiedPixels, state.metrics.interceptor.occupiedPixels,
      state.metrics.allied.occupiedPixels, state.metrics.hostile.occupiedPixels],
    [2, 6, 40, 40],
  );
  assert.equal(state.panelDefinitions.filter(({ capitalVisuals }) =>
    capitalVisuals.length > 0).every(({ capitalVisuals }) =>
    capitalVisuals.every(({ renderer }) => renderer === "ANTIC4_PLAYFIELD_OVERLAY")), true);
  assert.equal(state.panelDefinitions.filter(({ capitalVisuals }) =>
    capitalVisuals.length > 0).every(({ capitalVisuals }) =>
    capitalVisuals.every(({ overlay }) => overlay?.cellCount === 2 &&
      overlay.previousCodes.length === 2)), true,
  "runtime-derived preview writes two adjacent ANTIC 4 cells per capital shell");
  const first = createProjectileVisualLanguagePreview(source, hulls);
  assert.deepEqual(first, createProjectileVisualLanguagePreview(source, hulls));
  assert.deepEqual([inspectPng(first).width, inspectPng(first).height], [1280, 1272]);
});

test("collision-scoring sheet uses canonical results and proves first-target consumption", () => {
  const state = readProjectileCollisionScoringRuntimeState(source, hulls);
  assert.equal(state.firstTarget.id, "INTERCEPTOR");
  assert.deepEqual(state.panelDefinitions.map(({ result }) => result.score),
    [10, 10, 10, 0, 10, 10, 0, 10]);
  assert.equal(state.panelDefinitions[5].firstTarget, "INTERCEPTOR");
  assert.deepEqual(state.panelDefinitions[7].secondResult,
    { destroyed: false, score: 0, source: ENEMY_DAMAGE_SOURCES.CLEANUP });
  const first = createProjectileCollisionScoringPreview(source, hulls);
  assert.deepEqual(first, createProjectileCollisionScoringPreview(source, hulls));
  assert.deepEqual([inspectPng(first).width, inspectPng(first).height], [1280, 1696]);
});
