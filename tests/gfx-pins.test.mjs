// fix/gfx-regression (owner request 2026-10-16, docs/diagnostics/
// gfx-regression-2026-10-16.md): the graphics outside the boss band, pinned.
// The owner asked whether agent sessions had changed how the Interceptor, the
// capital ships and the rest look since main 343d55e (2026-10-09). The audit
// found every byte of their art and palette unchanged, and every visible
// change a recorded decision. These pins make the next change a deliberate
// one: a session that changes any of this re-pins here, citing the owner
// decision that asked for it.
//
//   1. the generated art and palette data: the converters' outputs for the
//      roster, the capital hulls and their four region styles, the effects,
//      the weapons and HUD, the starfield, the frontend font, the loader
//      screen, the menu stars, the level look payload and summary art;
//   2. the Light glyphs (Wingman and Interceptor) as the main link carries
//      them, and the Light hit flash: bit 7 of the slot's codes only, 3 frames
//      (decision AN 1);
//   3. the gameplay DLI's palette and charsets, by value and by its source;
//   4. the HUD's spent HULL quarter is the blank (fix/boss-polish, the owner's
//      request 2026-10-12);
//   5. the boss band's colour writes stay in the band: the only colour,
//      charset and DLI-vector stores in the boss link are the ones listed,
//      and on every region's route the band's end puts back the gameplay
//      DLI's charset and all four playfield colours and hands VDSLST back to
//      boss_dli (decision AV's row palettes never reach the ring).
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { label, manifest, nmi, readBuild, root, runBossEntry, word } from "./boss-harness.mjs";

const sha256 = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
const source = (file) => fs.readFileSync(path.join(root, "src", ...file.split("/")), "utf8");
const REPIN = "re-pin only with the owner decision that changes this art (docs/diagnostics/gfx-regression-2026-10-16.md)";

// --- 1. the generated art and palette data -------------------------------------

// Identical at main 343d55e (2026-10-09) and e660d0b (2026-10-16), MEASURED by
// building both.
// VS65-190: the material pins include cyan fire and the hostile capital's
// new trim. The level payload includes the ACE warning of 32 frames.
const ART = Object.freeze({
  "enemy-roster.inc": "ab0c01e3b21489e807756ed23b7fe0cd117ec7d8445386031d61aab15d45c3fa", // VS65-113 (owner 2026-11-26, finer Heavy detail): the Bomber body row only (was 98feca26).
  "capital-hulls.inc": "56fe05ff857c7114490bb47a4ad72b426f00b2fe41139f379c638de216007fcc", // VS65-227 (owner decision 2026-12-08 ~23:00, 3; critic VS65-225 G1: no player white on the hostile capital): the enemy engine strip hostile/black, no COLPF0 (was aaed5563). VS65-58: larger warning spans and closer engine phase luminances. VS65-192 (owner friend/foe rule, critic VS65-191 G2/G3): the allied edge and turret trim cyan, both engine pulses out of the other side's colours (was b7bf309b).
  "entity-effects.inc": "a31e7a9c6f5e6b4baaabfd1c4b7ab5927a02597243478d2069be59b420ca9813", // VS65-233 (owner decision 2026-12-09 ~10:30, critic VS65-231 major: kill sparks and break-up fragments of hostile units in the hostile hue): the break-up core (109) and the two fragment glyphs (118-119) emit their authored white centres (selector 1) as the hostile selector 3; shapes unchanged (was d09bd0c5). VS65-230 (owner decision 2026-12-09, VS65-228 G1: the player's white is reserved for the player): the debris bank's emitted glyph bytes draw the authored highlight pixels (selector 1) as the hostile selector 3; the authored phases are unchanged (was 3bae8965). VS65-105: the generated include carries the two redrawn truss-fragment phases. VS65-192 (critic VS65-191 G1): the debris steel selector is the hostile one (was 0866e46c).
  // RE-PINNED M6 stage 1b with the owner's decision §BK 1 (the HUD at the
  // bottom): HUD_TOP / HUD_BOTTOM 8 / 16 -> 240 / 248, no art byte changed.
  "fighter-weapons.inc": "2c123d43e0872b5bb13333bca82d4557a5213ac6499193e103b1cf0a7469254e", // VS65-243 (owner order 2026-12-10, critic VS65-240 G1: the ship white and visible through a beam kill): the six core-mask bytes only - the P0 hull mask a death phase, $FF x4 then $E7 x2 (was 59ecb618). VS65-230 (owner decision 2026-12-09, VS65-228 G1: the player's white is reserved for the player): the hostile shot classes' highlight tips (%01) are the hostile hue (%11) - those rows only (was 727ec706). VS65-83: three redrawn player death phases and a narrower white core. VS65-185 (owner 2026-12-04, the friend/foe rule; critic round 3 M2): the three hostile shot classes' rows only - a hostile-hue %11 body and a one-row highlight tip, no steel %10 (was 23466d6e).
  "starfield.inc": "ff5ab447499777a9f54b37bbf27accc6cd2788dea40ff6fe4e79cf1f65adb4e8",
  "frontend-h31.inc": "302722f628ac7c816d5263580fb7f4847e6e10313bf19d4c88c9b0c3e7cb4ae3", // VS65-121 (owner request, critic round 6): 4x2 menu emblem, four-line rules, thicker hint slash
  "loader-screen.inc": "33d4b84377685b500bf3637fadcc592e20a7f867b21bf51c4bebaeab3f67e2ba", // VS65-122: menu-face logo, plated bow, shaded hull, star, footer glyphs and $DC.
  "loader-display-list.inc": "2255125d0ce2fe716da39b33bedcd188d2cc25bbbbef9e869149acbc6e32dc1a",
  "menu-stars.inc": "1b30e470ad9fd0285b4307a5939d0638d116b5807ffc07eef96132b38824d34c",
  "hull-style-R1.bin": "13db28346136c3d03978f15c190776f51b13ea73420b28927f8ee4aa34d445d3",
  "hull-style-R2.bin": "48fc4a6409a3eee8515084fc623085c59c3be1a4ff257ee4d6c8624fcf69422b",
  "hull-style-R3.bin": "d563df679c4e3e73650dbd0f76924a1563d3921566fe12db819a737e0b91d419",
  "hull-style-R4.bin": "52a051b1fe1a386465659bbe4996c68743e22bfa966f5252935f2e913c7a9519",
  "level-hull-block.bin": "17c4857e4d1651de87a44193dbb2ace9455af5ec8a9550107c225bc4575758ee", // VS65-227 (owner decision 2026-12-08 ~23:00, 3; critic VS65-225 G1: no player white on the hostile capital): level 1 (white highlight) draws the enemy glyphs' COLPF0 trim in the hostile hue, glyph bytes 192-247 only (was bf96a15b). VS65-132 (owner palette table 2026-11-26): level 1's allied steel $88 -> $86, byte 2 only (was e9e39ec1).
  "level-payload.bin": "d1ca79b172f538eff530eda0daac820652a0fe7fe11ee4fc6d8defd4b0203548", // VS65-230 (owner decision 2026-12-09, VS65-228 G1): level 1's white highlight - the flight-lead look's W pixels draw the hostile register; look bytes 0-15 only (was 8ce514c3). VS65-185 (owner 2026-12-04, the friend/foe rule and the Bomber colours): level 1's look bytes 0-15 (the flight-lead's S pixels draw the hostile register) and look-block bytes 215-220 (the Breaker Bomber ramp $50 $28 $56 $58 $58 $58) only (was 0fe2396c). VS65-149: the level's star parameter occupies one former look-reserve byte. Owner 2026-10-31: armoured colour $46 -> $68; sole payload byte 178 changes. Owner 2026-11-19: level 1's boss tier 1 - boss_def bytes 196-198 (hpScale) and 212 (gun mask) only; level-01.json's own payload is still 683c4625. VS65-52 (M8 T3, owner answers 2026-11-21): tier 1 80 % - bytes 197-198 only (MEDIUM x 3/4, HARD x 1; was aa05fce1).
  "level-summary-art-1.bin": "425b09c6216e88a75e1feb54274ca9c48b0604a830d500caf91d1ccbb16064bb", // VS65-192: the allied hull's cyan edge/trim shows as the white rim on this screen; the accent and turret housing dots white, not black (was c0238dd9). VS65-58: brighter text and redesigned percent sign. VS65-123 (owner, critic round 6): GRADE label at wide column 4, enemy barrel in the rim colour, hull marks, the finale record (was b491ef67).
  "boot-splash.bin": "26c9bfb96e61994651b80ffec5d286273fc6beccef7b71f32a4d1b96bd0557be", // VS65-122: fade drops the hue below q $40 (black last frame), studio $DC.
});

for (const [file, digest] of Object.entries(ART)) {
  test(`the art outside the boss band: build/${file} is the pinned bytes`, () => {
    const bytes = Buffer.from(readBuild(file));
    if (file === "boot-splash.bin") {
      // L1 relocates wait_frame_start; preserve the frozen blob/art hash after
      // verifying its sole JSR relocation against this build's actual ABI.
      assert.equal(bytes[0x2c], 0x20);
      assert.equal(bytes.readUInt16LE(0x2d), label("main", "wait_frame_start"));
      bytes.writeUInt16LE(0x2734, 0x2d); // frozen baseline's call target
    }
    if (file === "level-summary-art-1.bin") {
      // VS65-157 (owner decision 2026-11-30): the region run's loader rides
      // in the run's tail, past the art layout (offset 744 of 896). The art
      // bytes are the pin; the tail must be the loader, then reads as the
      // zeros the pinned run held there.
      const tail = manifest.regionRuns.loader.artTailOffset;
      assert.equal(tail, 744);
      assert.deepEqual([...bytes.subarray(tail, tail + 5)], [0xa9, 0x00, 0x8d, 0x04, 0x0c],
        "the art run's tail is not the region run's loader");
      bytes.fill(0, tail);
    }
    assert.equal(sha256(bytes), digest, `build/${file} changed: ${REPIN}`);
  });
}

// --- 2. the Light glyphs and the hit flash ---------------------------------------

test("the Light glyphs: the Wingman's and the Interceptor's two cells, byte for byte", () => {
  const image = readBuild("entity-code-runtime.bin");
  const base = label("main", "__ENTITY_CODE_RUN__");
  const from = label("main", "light_glyph") - base;
  assert.equal(label("main", "light_glyph_end") - label("main", "light_glyph"), 32);
  assert.equal(label("main", "light_interceptor_glyph") - label("main", "light_glyph"), 16);
  // VS65-185 (owner smoke 2026-12-04: the friend/foe rule): the Interceptor's
  // arms are the hostile hue; no steel. VS65-230 (owner decision 2026-12-09,
  // VS65-228 G1): its rotor tips and hub too - no highlight pixel (was
  // ...70f03c0d3cf070000d0f3c703c0f0d00).
  assert.equal(image.subarray(from, from + 32).toString("hex"),
    "f0fc3f0f0f0303000f3ffcf0f0c0c000" + // Wingman, cells 120 / 121
    "f0f03c0f3cf0f0000f0f3cf03c0f0f00", // Interceptor (VS65-230; was 70f03c0d3cf070000d0f3c703c0f0d00, before that f0e0280928e0f0000f0b2860280b0f00)
    `the Light glyphs changed: ${REPIN}`);
});

test("the Light hit flash draws the hostile impact pair for three frames and touches no colour register", () => {
  const kernel = source("hybrid/light-kernel.s");
  assert.match(kernel, /^LIGHT_FLASH_PATTERN = %01110000$/m);
  // VS65-27 (light smoothing R1): the code drawn is the pair or its quad (X).
  assert.match(kernel, /lda LIGHT_FLASH,y\n\s+asl\n\s+txa\n\s+bcc :\+\n\s+lda #\$FE[^\n]*\n:\n\s+sta LIGHT_SLOT_SAVE/,
    "the renderer draws the hostile impact pair while the flash bit is set");
  assert.match(kernel, /asl LIGHT_FLASH,x\n\s+jsr ENEMY_LIGHT_TICK/, "one shift a frame, before the render");
  // %01110000 shifted once a frame before the render: bit 7 set on three.
  let flash = 0b01110000;
  const lit = [];
  for (let frame = 0; frame < 8; frame += 1) { flash = (flash << 1) & 0xff; lit.push(flash >> 7); }
  assert.deepEqual(lit, [1, 1, 1, 0, 0, 0, 0, 0]);
  assert.doesNotMatch(kernel, /sta\s+(COLPF[0-3]|COLPM[0-3]|COLBK|PRIOR|CHBASE)\b/, "the Light kernel writes no colour register");
});

// --- 3. the gameplay DLI ------------------------------------------------------------

test("the gameplay DLI's charsets and palette: CHARSET $4400 / HUD $5000, PF0 $0E, PF2 $9E, PF3 $46, HUD $0E / $00", () => {
  assert.equal(label("main", "CHARSET"), 0x4400);
  assert.equal(label("main", "HUD_CHARSET"), 0x5000);
  assert.equal(label("main", "GAMEPLAY_COLPF0"), 0x0e);
  assert.equal(label("main", "GAMEPLAY_COLPF2"), 0x9e);
  assert.equal(label("main", "GAMEPLAY_COLPF3"), 0x46);
  assert.equal(label("main", "HUD_COLPF1"), 0x0e);
  assert.equal(label("main", "HUD_COLPF2"), 0x00);
});

test("the gameplay DLI's instructions are the pinned ones (comments aside)", () => {
  const main = source("main.s");
  const start = main.indexOf("\ngameplay_dli:\n");
  const end = main.indexOf("\n.export profile_gameplay_dli_end", start);
  assert.ok(start > 0 && end > start);
  const body = main.slice(start, end).split("\n").map((line) => line.replace(/;.*$/, "").trim())
    .filter((line) => line !== "");
  assert.deepEqual(body, [
    "gameplay_dli:", "pha", "cld", "lda gameplay_dli_phase", "bne gameplay_dli_sync_hud",
    // RE-PINNED M6 stage 1b with the owner's decision §BK 1: the divider is a
    // list's first byte (the lists' header is shared; it was byte three).
    "inc PHYSICAL_PAL_FRAME_ID", "lda PLAYFIELD_ACTIVE_DLIST_LO", "clc", "adc #$00", "sta DLISTL",
    "gameplay_dli_sync_gameplay = *", "sta WSYNC",
    "lda #>CHARSET", "sta CHBASE", "gameplay_dli_colpf0_load = *", "lda #GAMEPLAY_COLPF0", "sta COLPF0",
    "gameplay_dli_allied_colpf1_load = *", "lda #GAMEPLAY_COLPF1", "sta COLPF1",
    "lda #GAMEPLAY_COLPF2", "sta COLPF2", "gameplay_dli_colpf3_load = *", "lda #GAMEPLAY_COLPF3", "sta COLPF3", // VS65-53: critic row 9 (owner 2026-11-22), the region hue's operand label
    "inc gameplay_dli_phase", "pla", "profile_gameplay_dli_end = *", "rti", ".byte $EA",
    "gameplay_dli_sync_hud = *", "lda #$00", "sta WSYNC",
    "gameplay_dli_hud = *", "lda #>HUD_CHARSET", "sta CHBASE", "lda #HUD_COLPF1", "sta COLPF1",
    "lda #HUD_COLPF2", "sta COLPF2", "lda #$00", "sta gameplay_dli_phase",
    "publish_playfield_display_list = gameplay_dli_hud", "pla", "profile_gameplay_dli_hud_end = *", "rti",
  ], `the gameplay DLI changed: ${REPIN}`);
});

// --- 4. the HUD ------------------------------------------------------------------------

test("the HUD's HULL: a whole quarter is the plate, a spent one the blank (fix/boss-polish, owner request 2026-10-12)", () => {
  const main = source("main.s");
  assert.match(main, /lda #CH_HUD_HULL_FULL\n\s+bne @store_hull\n@damaged:\n(\s*;[^\n]*\n)*\s+lda #CH_SPACE\n@store_hull:/);
});

// --- 5. the boss band's colours stay in the band ----------------------------------------

test("the boss link's colour, charset and DLI-vector stores: only the pinned routines", () => {
  const stores = new Map();
  let routine = null;
  for (const line of source("hybrid/boss.s").split("\n")) {
    const named = /^([A-Za-z_]\w*):/.exec(line);
    if (named) routine = named[1];
    const store = /^\s+sta\s+(COLPF[0-3]|COLBK|CHBASE|PRIOR|GPRIOR|COLPM[0-3]|VDSLST)(?=[\s;,]|$)/.exec(line);
    if (store) {
      const key = `${routine} ${store[1]}`;
      stores.set(key, (stores.get(key) ?? 0) + 1);
    }
  }
  assert.deepEqual(Object.fromEntries([...stores].sort()), {
    "b2_prepare COLPM1": 1, "b2_prepare COLPM2": 1, "b2_restore COLPM1": 1, "b2_restore COLPM2": 1,
    // RE-PINNED feat/boss-banners (decision AY): the banner's white (COLPF0
    // for its ANTIC 6 / 7 title, COLPF1 for its mode F lines), on the loading
    // screen only - the install sets COLPF1-3 and COLBK, and the boss DLI's
    // phase 0 sets COLPF0-3 every frame before the divider row (the route
    // test below runs the entry with the banner).
    "boss_banner COLPF0": 1, "boss_banner COLPF1": 1,
    // RE-PINNED VS65-246 (owner order 2026-12-10, critic VS65-244 G1): the
    // ship's white on the banner screen (P0); the install's start_gameplay-
    // style set-up and every gameplay path own COLPM0 from the fight on.
    "boss_banner COLPM0": 1,
    // e163e1b / §BQ: the accepted disk-only death strobe owns these writes.
    "boss_death_dli VDSLST": 1, "boss_death_hud CHBASE": 1, "boss_death_hud COLPF2": 1,
    "boss_death_hud VDSLST": 1, "boss_death_strobe COLPF3": 1, "boss_death_strobe VDSLST": 1,
    // RE-PINNED feat/boss-banners (the owner's smoke of 2026-10-18, §AY 8):
    // the old WARNING screen set the banner's CHBASE (the frontend charset)
    // and COLPF2 (black); without it the cold tail sets them with the display
    // off, on the loading screen only - the install sets CHBASE and COLPF2
    // again and the boss DLI's phase 0 every frame.
    "boss_entry_cold CHBASE": 1, "boss_entry_cold COLPF2": 1,
    "boss_dli CHBASE": 2, "boss_dli COLPF0": 2, "boss_dli COLPF1": 2, "boss_dli COLPF2": 3, "boss_dli COLPF3": 2,
    "boss_install CHBASE": 1, "boss_install COLBK": 1, "boss_install COLPF1": 1, "boss_install COLPF2": 1,
    "boss_install COLPF3": 1, "boss_install VDSLST": 1,
    "boss_pal_dli COLPF1": 1, "boss_pal_dli COLPF3": 1, "boss_pal_frame VDSLST": 1, "boss_pal_landed VDSLST": 1,
    "laser_publish COLPM1": 1, "laser_publish COLPM2": 1,
    "gravity_render PRIOR": 1,
  }, "a new colour, charset or DLI-vector store in the boss link: show it stays in the band, then re-pin");
});

const ROUTE_LEVEL = [1, 4, 7, 10];
const HARDWARE = new Map([[0xd409, "CHBASE"], [0xd016, "COLPF0"], [0xd017, "COLPF1"], [0xd018, "COLPF2"], [0xd019, "COLPF3"]]);
const boss = (name) => label("boss", name);

for (let r = 0; r < 4; r += 1) {
  test(`region ${r + 1}'s route: the band's end puts back the gameplay charset and palette, and hands VDSLST back to boss_dli`, () => {
    const level = ROUTE_LEVEL[r];
    const run = runBossEntry({ prepare: (m) => { m[0xa603] = level; } });
    assert.equal(run.end, "main_loop");
    const m = run.memory;
    const gameplay = {
      CHBASE: label("main", "CHARSET") >> 8,
      COLPF0: label("main", "GAMEPLAY_COLPF0"),
      COLPF1: m[label("main", "gameplay_dli_allied_colpf1_load") + 1], // the level's allied steel
      COLPF2: label("main", "GAMEPLAY_COLPF2"),
      COLPF3: manifest.campaign.levels[level - 1].boss === "citadel"
        ? 0x6a : label("main", "GAMEPLAY_COLPF3"), // VS65-72 ring palette
    };
    for (let frame = 0; frame < 2; frame += 1) {
      m[label("main", "loader_dli_phase")] = 0;
      nmi(m, boss("boss_dli"));                         // phase 0: the band's palette (and the hook)
      let switches = 0;
      while (word(m, 0x0200) === boss("boss_pal_dli")) {   // the row switches, inside the band
        assert.ok(switches < 7);
        nmi(m, boss("boss_pal_dli"));
        switches += 1;
      }
      assert.equal(word(m, 0x0200), boss("boss_dli"), "the band's end is boss_dli's");
      const last = {};
      nmi(m, boss("boss_dli"), { hooks: { write: (address, value) => {
        if (HARDWARE.has(address)) last[HARDWARE.get(address)] = value;
        m[address] = value;
      } } });
      assert.deepEqual(last, gameplay, `frame ${frame}: under the band the ring has the gameplay DLI's charset and colours`);
      assert.equal(word(m, 0x0200), boss("boss_dli"), "no row-switch vector left behind for the next frame");
      nmi(m, boss("boss_dli"));                         // phase 2: the HUD
    }
  });
}
