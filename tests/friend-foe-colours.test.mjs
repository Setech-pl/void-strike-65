// VS65-185 (owner smoke 2026-12-04 09:38, the friend/foe rule): "the player
// ship, its wingmen/friendly objects and player shots keep the friendly blue
// family; every enemy ... uses a clearly different hostile hue family, on every
// level palette. Two enemy types may differ in shade, but never fall into the
// friendly blue family." The model (scripts/friend-foe-colours.mjs) reads the
// shipped data the way the build composes it; these assertions keep the rule.
import assert from "node:assert/strict";
import test from "node:test";

import { FRIENDLY_HUES, HOSTILE_HUES, family, measure, model, planRegionTypes, spriteColours } from "../scripts/friend-foe-colours.mjs";
import { atari800PalDistance } from "../scripts/atari800-pal-palette.mjs";
import { compileEntityEffects, loadEntityEffectsDefinition } from "../scripts/entity-effects.mjs";

const state = model();
const measures = measure(state);

test("no enemy Light, region type, Heavy or hostile shot draws a pixel in the ally's hues, on any level", () => {
  for (const level of state.levels) {
    for (const sprite of level.enemies) {
      const colours = spriteColours(sprite, level.palette).flat().filter((v) => v !== null);
      const blue = colours.filter((v) => FRIENDLY_HUES.includes(v >> 4));
      assert.deepEqual(blue, [], `L${level.id} ${sprite.name}: ${blue.map((v) => `$${v.toString(16)}`).join(" ")}`);
      assert.ok(colours.every((v) => family(v) !== "green"), `L${level.id} ${sprite.name}: a green or olive pixel`);
    }
  }
});

test("every enemy is dominated by a hostile hue: the region's COLPF3, the Raider's and the Bomber's hulls", () => {
  for (const m of measures) {
    // The armed Lockbolt is the warning: it flares into the level's highlight
    // (critic round 3 m1: the telegraph is the brightest look) for its 4-frame
    // blinks; it never shows the ally's hues (the test above).
    for (const e of m.enemies.filter((e) => e.kind !== "hull" && !e.name.endsWith("armed"))) {
      // A Bomber at 1 HP shows the critical orange-red $28 (hue 2): hostile too.
      assert.ok(e.hostile >= 0.5, `L${m.level} ${e.name}: ${Math.round(e.hostile * 100)} % hostile (${e.colours.join(" ")})`);
    }
    // The enemy capital's mass uses the region hue, with its own rim highlights.
    const hull = m.enemies.find((e) => e.kind === "hull");
    assert.ok(hull.hostile >= 0.7 && hull.friendly === 0, `L${m.level} enemy capital: ${JSON.stringify(hull)}`);
  }
});

test("the friendly side keeps its colours: the allied steel in hue 8, the player's shots cyan, the ship white", () => {
  for (const level of state.levels) {
    assert.equal(level.palette[2] >> 4, 8, `L${level.id}: the allied steel`);
    assert.equal(level.palette[3], 0x9e, `L${level.id}: the player's cyan`);
    assert.ok(HOSTILE_HUES.includes(level.palette[4] >> 4), `L${level.id}: COLPF3 is the region's hostile hue`);
    // COLPF0 is the level's highlight, which enemies wear as accents: never the ally's hue.
    assert.ok(!FRIENDLY_HUES.includes(level.palette[1] >> 4), `L${level.id}: the highlight $${level.palette[1].toString(16)}`);
  }
});

test("each region's Bomber is its own hostile hue, apart from its region's Lights, Raiders and capital, and from the other regions'", () => {
  const byRegion = new Map(state.levels.map((l) => [l.region, l]));
  const bombers = [...byRegion.values()].map((l) => l.bomber[5]);
  for (const level of byRegion.values()) {
    const full = level.bomber[5];
    assert.ok([3, 4, 5, 6].includes(full >> 4), `${level.region}: $${full.toString(16)}`);
    assert.notEqual(full >> 4, level.palette[4] >> 4, `${level.region}: the region's own hue`);
    assert.ok(atari800PalDistance(full, level.palette[4]) >= 60, `${level.region}: too close to its region's hue`);
    assert.ok(atari800PalDistance(full, 0x28) >= 60, `${level.region}: too close to the critical $28`);
  }
  for (let i = 0; i < bombers.length; i += 1) for (let j = i + 1; j < bombers.length; j += 1) {
    assert.ok(atari800PalDistance(bombers[i], bombers[j]) >= 30, `Bombers $${bombers[i].toString(16)} / $${bombers[j].toString(16)}`);
  }
  // Neighbouring regions' Bombers (the order the campaign meets them) are well apart.
  for (let i = 1; i < bombers.length; i += 1) assert.ok(atari800PalDistance(bombers[i - 1], bombers[i]) >= 55);
});

test("hostile shots are hostile-hue bodies, never the player's cyan or the allied steel", () => {
  for (const m of measures) {
    for (const shot of m.shots) {
      assert.equal(shot.blue, 0, `L${m.level} ${shot.name}`);
      // VS65-230: no highlight head - the whole shot is the hostile hue.
      assert.equal(shot.hostile, 100, `L${m.level} ${shot.name}: ${shot.hostile} % hostile`);
      assert.ok(shot.toMint >= 60, `L${m.level} ${shot.name}: ${shot.toMint} from the cyan`);
    }
  }
});

// VS65-230 (owner decision 2026-12-09, VS65-228 G1): "player white is reserved
// for the player". COLPF0 is the player's white $0E on L1 / L4 / L7 / L10 and
// grey $0C on L9 / L12, and $0E in every boss fight's ring, so no hostile
// fighter, Light look, region type, shot or capital draws a neutral (hue 0)
// colour on those levels, and the art every level shares - the stock Wingman
// and Interceptor, the shot classes - draws no highlight at all (every boss
// escort is the stock Interceptor), nor the debris bank (shared too: its
// authored highlight field is emitted in the hostile hue, entity-effects.mjs).
test("no hostile fighter, Light look, region type, shot, debris or capital wears the player's white or grey (VS65-228 G1)", () => {
  for (const level of state.levels) {
    const neutralHighlight = (level.palette[1] >> 4) === 0;
    for (const sprite of level.enemies) {
      const colours = spriteColours(sprite, level.palette).flat().filter((v) => v !== null);
      const neutral = colours.filter((v) => (v >> 4) === 0);
      if (neutralHighlight) {
        assert.deepEqual(neutral, [], `L${level.id} ${sprite.name}: ${neutral.map((v) => `$${v.toString(16)}`).join(" ")}`);
      }
      // Shared art (every level, every boss fight): never the highlight.
      if (["wingman", "interceptor"].includes(sprite.name) || ["shot", "debris"].includes(sprite.kind)) {
        assert.ok(!sprite.pixels.flat().includes(1), `L${level.id} ${sprite.name}: a highlight pixel`);
      }
    }
  }
});

// VS65-233 (owner decision 2026-12-09 ~10:30, critic VS65-231 major): the
// kill sparks and break-up fragments of hostile units (the core 109, the
// sparks 108 and the fragments 118-119, published inverse in the enemy bank,
// so selector 3 is the region's COLPF3) never draw the highlight (selector 1,
// COLPF0): that is the player's white on L1/L4/L7/L10 and in every boss fight.
// The authored shapes keep their white centres; the build emits them hostile,
// with the same lit pixels.
test("hostile break-up sparks, core and fragments wear the hostile hue, never the player's white (VS65-231)", () => {
  const definition = loadEntityEffectsDefinition(new URL("../assets/graphics/entity-effects.json", import.meta.url));
  const asset = compileEntityEffects(definition);
  const selectors = (bytes) => [...bytes].flatMap((b) => [6, 4, 2, 0].map((s) => (b >> s) & 3));
  for (const [name, bytes, authored] of [
    ["growth (sparks, core)", asset.growthGlyphs, definition.debrisDestruction.growthPhases.flat()],
    ["fragments", asset.effectGlyphs, definition.debrisDestruction.fragmentPhases.flat()],
  ]) {
    const emitted = selectors(bytes);
    assert.ok(!emitted.includes(1), `${name}: a highlight (player white) pixel`);
    assert.ok(!emitted.includes(2), `${name}: a COLPF2 pixel`);
    assert.deepEqual(emitted.map((v) => v !== 0), selectors(authored).map((v) => v !== 0), `${name}: silhouette changed`);
  }
});

test("the planned region types keep hostile recipes and every same-level pair is told apart", () => {
  const lockbolt = state.levels.find((l) => l.id === 2).enemies.find((e) => e.name === "lockbolt rest").pixels;
  const plan = planRegionTypes(state, lockbolt);
  for (const [type, choice] of Object.entries(plan.choice)) assert.ok(choice.share >= 0.5, type);
  assert.ok(plan.minShape >= 30, `a same-level pair differs in only ${plan.minShape} % of its silhouette`);
});
