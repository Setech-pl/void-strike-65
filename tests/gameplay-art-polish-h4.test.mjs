import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { compileCapitalHulls, loadCapitalHullsDefinition } from "../scripts/capital-hulls.mjs";
import { compileEnemyRoster, loadEnemyRosterDefinition } from "../scripts/enemy-roster.mjs";
import { compileEntityEffects, loadEntityEffectsDefinition } from "../scripts/entity-effects.mjs";
import { compileFighterWeapons, loadFighterWeaponsDefinition } from "../scripts/fighter-weapons.mjs";
import { readGameGraphicsSource } from "../scripts/preview.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(path.join(root, "src/main.s"), "utf8");
const graphics = readGameGraphicsSource(source);
const capital = compileCapitalHulls(loadCapitalHullsDefinition(
  path.join(root, "assets/graphics/capital-hulls.json"),
));
const enemies = compileEnemyRoster(loadEnemyRosterDefinition(
  path.join(root, "assets/graphics/enemy-roster.json"),
), root);
const entities = compileEntityEffects(loadEntityEffectsDefinition(
  path.join(root, "assets/graphics/entity-effects.json"),
));
const weapons = compileFighterWeapons(loadFighterWeaponsDefinition(
  path.join(root, "assets/graphics/fighter-weapons.json"),
), enemies);
const interceptor = enemies.implemented.find(({ id }) => id === "INTERCEPTOR");

const sha256 = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
const streams = Object.freeze({
  debris: [entities.glyphs, "7acf47e81a0a0df3ea355f5bed3a611cbc36c94a340dbe3cb4926117874aaf71"], // VS65-230 (owner decision 2026-12-09, VS65-228 G1): the emitted bank draws the authored highlight (selector 1) as the hostile selector 3 (was ba6653b8). VS65-192: steel selector -> hostile (was c35c4dc8). VS65-105: both truss-fragment phases use the jagged wreckage silhouette.
  // RE-PINNED VS65-124 (critic round 6 #10): the redrawn ship; the engine plume is
  // empty (the ship publishes PLAYER0 alone, its old bytes are the L2 island mask).
  player_fighterBody: [graphics.playerShape, "df8077495b837e68063091b16bac716abf6bcf68c4d5c0127a039df7dac8f0ac"],
  player_fighterEngine: [graphics.playerEngineShape, "374708fff7719dd5979ec875d56cd2286f6d3cf7ec317a3b25632aab28ec37bb"],
  interceptorBody: [interceptor.bodyRows, "4e279527cc4ced23b1448dfb113f519d104face22c32ceebc02065b13eb027b7"],
  interceptorAccent: [interceptor.accentFrameBytes, "caa106f0badbe2daf954f467bf00ca4c293fb3a31da8a0b52dc80fba7be6d713"],
  // Re-pinned for hull set v1 (owner decision AA): H4.2's single allied/enemy
  // pair is replaced by allied B plus the level's enemy style, R1 resident.
  // The stream is still 248 bytes of data only.
  // Re-pinned again for hull set v2 (owner, 2026-09-22): the step-1 hardware
  // smoke rejected the v1 look, so every hull surface glyph is redrawn as full
  // mass with the texture cut into it. Same 248 bytes, same codes, new pixels.
  capitalGlyphs: [capital.glyphBytes, "4ddaea77c26e10d078459e327b87fd231818ce52327d1c84837395be4edaeb47"], // VS65-227 (owner decision 2026-12-08 ~23:00, 3; critic VS65-225 G1: no player white on the hostile capital): the enemy engine strip hostile/black (was f60ffaaf). VS65-192: allied edge/trim cyan, enemy engine strip hostile (was e9bd4c70). VS65-190: hostile turret and hull accents use enemy registers.
  fighterExplosionOuter: [weapons.sharedFighterExplosion.outerBytes, "c345fe95ffdb45c8f2d2bfc365695e08109a42a3211649ae785a8636c747f52e"], // VS65-83: broader first three P3 masks.
  fighterExplosionCore: [weapons.sharedFighterExplosion.coreMasks, "19bd105e15b498485d88cdaaf3c51645895e3048055dbc862929a15a91a0848d"], // VS65-243: the P0 hull mask a phase - whole, then split (was VS65-83 narrow core).
});

test("production H4/H4.1/H4.2 graphic streams match the owner-approved raw bytes", () => {
  for (const [name, [bytes, expected]] of Object.entries(streams)) {
    assert.equal(sha256(bytes), expected, `${name} raw SHA-256 changed`);
  }
});

test("H4/H4.1/H4.2 remains a 460-byte data-only replacement with fixed ownership", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(streams).map(([name, [bytes]]) =>
    [name, bytes.length])), {
    debris: 64,
    player_fighterBody: 16,
    player_fighterEngine: 16,
    interceptorBody: 14,
    interceptorAccent: 48,
    capitalGlyphs: 248,
    fighterExplosionOuter: 48,
    fighterExplosionCore: 6,
  });
  assert.equal(Object.values(streams).reduce((sum, [bytes]) => sum + bytes.length, 0), 460);
  assert.equal(capital.definition.charsetBaseIndex, 59);
  assert.equal(capital.glyphs.length, 31);
  assert.equal(entities.glyphs.length, 8 * 8);
  assert.equal(weapons.sharedFighterExplosion.frameCount, 6);
  assert.equal(weapons.sharedFighterExplosion.frameDurationFrames, 4);
  assert.equal(interceptor.accentFrames.length, 3);
});
