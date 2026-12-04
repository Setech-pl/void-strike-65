// M5b-S4a-i (docs/plans/m5-loading-boss.md §5.13.4, owner answers Q-B1-Q-B3,
// Q-B5, Q-B8): a boss region's data, converted from its PNG drafts and
// modules.json (formatVersion 2) in assets/graphics/boss-regions/region-N/
// into the four runs the boss entry reads for it:
//
//   theme    2 sectors at $7990  the boss theme laid out like the level's
//                                track; read FIRST, through the region's
//                                directory entry, so the theme starts under
//                                the WARNING screen (decision 32)
//   band A   3 sectors at $A880  band rows 0-5, 64 screen codes each
//   band B   3 sectors at $AC80  band rows 6-7, then the region's 256 B of
//                                tables at $AD00 (header, armour columns,
//                                open-look offsets, 16 module records)
//   charset  <= 8 sectors at $0C00, sized to its contents: the region's own
//                                ANTIC 4 charset (CHBASE $0C under the band)
//
// and the look tail (open looks, nozzle phases, the hull-stop table), which
// M5b-S4b.4 (owner decision E4, option (b), 2026-10-07) moved out of the
// charset area: the build links it at the start of slot D ($1900), read with
// slot D's run at every boss entry, so the charset has all 128 codes.
//
// The charset's codes 0-6 are the divider row's (a starfield row shown under
// the band's CHBASE): the install copies them from the gameplay charset, so
// the region's glyphs start at code 7. Every module cell is a STAGED glyph: the
// staged block holds K intact glyphs, then their K cracked and K broken
// versions, so a damage stage is one add of K per cell (§5.13.2 item 4). The
// other glyphs (hull, closed looks, bays, the spark, blasts, the two nozzle
// codes) follow as the plain block.
//
// The creative inputs (the PNG drafts, the palette, the layout) are
// CC BY-NC-SA (LICENSE-ASSETS); this converter is MIT.
import fs from "node:fs";
import path from "node:path";

import { decodeRgbaReferencePng } from "./preview.mjs";
import { compileEnemyRoster, loadEnemyRosterDefinition } from "./enemy-roster.mjs";
import { compileFighterWeapons, loadFighterWeaponsDefinition } from "./fighter-weapons.mjs";

export const BOSS_FORMAT_VERSION = 2;
export const BOSS_BAND_ROWS = 8;
export const BOSS_BAND_COLUMNS = 64;
export const BOSS_BAND_A_ROWS = 6;
export const BOSS_MAX_MODULES = 16;
export const BOSS_MAX_CODES = 128;
// Codes 0-6: the divider row's starfield codes, copied from the gameplay
// charset by the install (they are left zero in the charset run).
export const BOSS_DIVIDER_CODES = 7;
export const BOSS_FIRST_CODE = BOSS_DIVIDER_CODES;
export const BOSS_CHARSET_ADDRESS = 0x0c00;
export const BOSS_CHARSET_BYTES = 1024;
export const BOSS_CHARSET_MAX_SECTORS = BOSS_CHARSET_BYTES / 128;
export const BOSS_SLOT_C_ADDRESS = 0x1000;
export const BOSS_SLOT_C_BYTES = 0x0800;
export const BOSS_SCRATCH_ADDRESS = 0x1800;
export const BOSS_SCRATCH_BYTES = 0x0100;
// S5-1 (owner decision Q8, plan s5-boss-regions §4.1): the HUD's ten booster
// cells (columns 30-39: the BOOST label, a space, four energy cells), backed
// up by the boss entry's resident half before the WARNING screen and put back
// by the install after its HUD rewrite - the scratch page's last ten bytes.
// M6 stage 1b (journal §BL 2): the HUD's booster field is "B" + 4 cells at 9-13
// (it was "BOOST " + 4 at 30-39).
export const BOSS_HUD_BOOSTER_SCREEN = 0x4000 + 9;
export const BOSS_HUD_BOOSTER_CELLS = 5;
export const BOSS_HUD_BOOSTER_BACKUP = BOSS_SCRATCH_ADDRESS + BOSS_SCRATCH_BYTES - BOSS_HUD_BOOSTER_CELLS;
// M5b-S4b (owner decision Q7, 2026-10-06): slot D, the lasers and the boss
// shots inside the band, read at every boss entry, sized to use.
export const BOSS_SLOT_D_ADDRESS = 0x1900;
export const BOSS_SLOT_D_BYTES = 0x0700;
// M5b-S4b.5 (owner decision of 2026-10-07, option 1): slot E, the boss's code
// in the expanded hull maps' RAM ($4C00-$4E3F, 576 B), which the capital
// sector alone reads and every gameplay start rebuilds; read as one more run
// at the boss entry, live in the boss sector only.
export const BOSS_SLOT_E_ADDRESS = 0x4c00;
export const BOSS_SLOT_E_BYTES = 0x0240;
// S5-1 (owner decision Q9, plan s5-boss-regions §2.7, §4.1): slot F, the HUD
// charset's unused upper half - codes 64-127 of the charset at $5000, which no
// HUD cell shows (the HUD draws codes 0-58) - the home of the region's block,
// read by slot A's head as the region's fourth run at every boss entry. No
// restore: nothing reads it outside the boss sector.
export const BOSS_SLOT_F_ADDRESS = 0x5200;
export const BOSS_SLOT_F_BYTES = 0x0200;
// The region block's disk reservation: 4 sectors a region from 696.
export const BOSS_BLOCK_BASE_SECTOR = 696;
export const BOSS_BLOCK_SECTORS = 4;
// M5b-S4b.4 (owner decision E4, option (b)): the region's look tail, at most
// 110 B. S5-1: it is the region block - at the start of slot F, no longer the
// head of slot D, which every region shared (one region's tail only).
export const BOSS_LOOK_TAIL_ADDRESS = BOSS_SLOT_F_ADDRESS;
export const BOSS_LOOK_TAIL_MAX_BYTES = 110;
// The boss's claim in low RAM (owner answers Q-B5 and Q7): the charset, slot
// C, the scratch page and slot D - the boss sector's only (phase `overlay`).
export const BOSS_CLAIM = Object.freeze({ start: 0x0c00, endExclusive: 0x2000 });
export const BOSS_STAGING_ADDRESS = 0x7990;
export const BOSS_THEME_SECTORS = 2;
export const BOSS_THEME_CAPACITY = BOSS_THEME_SECTORS * 128;
export const BOSS_BAND_A_ADDRESS = 0xa880;
export const BOSS_BAND_B_ADDRESS = 0xac80;
export const BOSS_BAND_A_SECTORS = 3;
export const BOSS_BAND_B_SECTORS = 3;
export const BOSS_TABLES_ADDRESS = BOSS_BAND_B_ADDRESS + 2 * BOSS_BAND_COLUMNS;
export const BOSS_TABLES_BYTES = 256;
// Each region's disk reservation (§5.13.4: from sector 632, 16 a region):
// theme 2, band A 3, band B 3, charset <= 8.
export const BOSS_REGION_SECTORS = 16;
export const BOSS_REGION_RUN_OFFSETS = Object.freeze({ theme: 0, bandA: 2, bandB: 5, charset: 8 });
export const BOSS_KIND = Object.freeze({ armour: 0, pulse: 1, emitter: 2, salvo: 3, core: 4 });
export const BOSS_KIND_NAMES = Object.freeze(Object.keys(BOSS_KIND));
// The column map's two non-module values: a column the band leaves open (a
// shot flies on, hidden) and hull that absorbs a shot without damage.
export const BOSS_COLUMN_OPEN = 0xff;
export const BOSS_COLUMN_ARMOUR = 0xfe;
export const BOSS_NO_LOOK = 0xff;
export const BOSS_MAX_HP = 100;          // x 1.5 at the hardest scale stays a byte
export const BOSS_MAX_RELOAD = 170;      // x 1.5 on EASY stays a byte

// The tables at $AD00, read by the slot-A code and the slot-C controller
// through build/boss-layout.inc and build/boss-layout.h.
export const BOSS_TABLE = Object.freeze({
  palette: 0,            // 4 B: COLPF0-3 under the band
  finaleCooldown: 4,     // S5-2: the finale's countdown floor; 0 = no finale (S4b.5 freed the byte)
  framesPerStep: 5,      // frames per colour clock of drift
  travel: 6,             // the last colour clock of travel (0..travel)
  start: 7,              // the colour clock the band starts on
  shakeFrames: 8,
  shakeAmplitude: 9,
  chainBlasts: 10,
  chainFrames: 11,
  moduleCount: 12,
  stageStep: 13,         // K: cracked = intact + K, broken = intact + 2K
  cavity: 14,            // a destroyed module's rows inside the hull (decision L); 0 = the blank code
  shotCode: 15,          // the first of the four in-band shot codes (decision M, plan §5.16)
  hullStop: 16,          // the hull-stop table's offset into the look tail (decision M)
  // feat/boss-escort-flow (owner smoke 2026-10-10): the escort's cadence, read
  // by the boss controller (src/c/boss.c). 0 / 0 / 0 = no escort.
  escortAfter: 17,       // weapon kills (guns or emitters) before the first escort
  escortBase: 18,        // frames from one escort's arming to the next
  escortJitter: 19,      // a mask on the Director's RNG added to escortBase (2^k - 1)
  cappedCode: 20,        // the capped emitter plate (intact, staged)
  cappedHp: 21,
  cappedCracked: 22,
  cappedBroken: 23,
  fireCooldown: 24,      // the least frames between two firings
  nozzleFrames: 25,      // frames per nozzle phase (S4a-ii)
  nozzleLeftCode: 26,
  nozzleRightCode: 27,
  blastA: 28,
  blastB: 29,
  lookTail: 30,          // 2 B: the look tail's address in the charset run
  armour: 32,            // 8 B: bit c = column c has hull (ARMOUR, not OPEN)
  open: 40,              // 16 B: each module's open look, an offset into the tail
  modules: 56,           // 16 x 12 B
  nozzlePhases: 248,     // the nozzle phase images' offset into the tail
  spark: 249,            // a damaging hit's spark
  deflect: 250,          // the spark of a hit that does no damage (hull, a covered module)
  muzzle: 251,           // a firing cannon's muzzle flash
  // 252 was S4b's laser warning, retired by S4b.1 (owner decision D3).
  // M5b-S4b.4 (owner decision E2, 2026-10-07): the warning heats the lens with
  // the emitter's own two glyphs (A on the first 4 frames of 8, B on the
  // others), never the spark / muzzle a player's hit shows. A region without
  // emitter art keeps S4b's look: A the spark, B the muzzle flash.
  laserHeatA: 252,
  laserBeam: 253,        // S4b: a laser's beam, frames (Q11: 50)
  laserHeatB: 254,
  // M5b-S4b.4 (owner decision 1, 2026-10-07): the first plain code. A damage
  // stage adds K to a module's staged cells only; a plain cell (a lens-only
  // emitter's tower) and a blank one keep their codes.
  plainBase: 255,
});
export const BOSS_MODULE_BYTES = 12;
export const BOSS_MODULE = Object.freeze({
  x: 0, row: 1, width: 2,
  height: 3,             // the height in bits 0-3; the gone draw's cavity rows (wreckRows: cavityRows unless a bay's cannon shortens it) in bits 4-7
  hp: 4, hpCracked: 5, hpBroken: 6,
  kind: 7,               // kind in bits 0-3, an emitter's slot (1-4) in bits 4-7
  score: 8,              // packed BCD, added once when the module is destroyed
  coverLo: 9, coverHi: 10,
  reload: 11,            // frames between this module's firings; 0 = never
});

// The five fixed draft colours (owner answer Q-B2). A pixel is one ANTIC 4
// pixel (two colour clocks wide: view the drafts at 2:1). "pf2 bank" and
// "pf3 bank" are the same pixel value 3: a cell's screen code takes bit 7 from
// which of the two it uses, so a cell may not mix them.
export const BOSS_DRAFT_COLOURS = Object.freeze([
  { name: "background", rgb: [0, 0, 0], pixel: 0, bank: null },
  { name: "COLPF0", rgb: [255, 255, 255], pixel: 1, bank: null },
  { name: "COLPF1", rgb: [136, 136, 136], pixel: 2, bank: null },
  { name: "colour 3 in the pf2 bank (COLPF2)", rgb: [255, 160, 0], pixel: 3, bank: 0 },
  { name: "colour 3 in the pf3 bank (COLPF3)", rgb: [176, 0, 64], pixel: 3, bank: 1 },
]);

export const BOSS_DRAFT_FILES = Object.freeze(["band", "cracked", "broken", "open", "extras"]);
export const BOSS_BAND_IMAGE = Object.freeze({ width: BOSS_BAND_COLUMNS * 4, height: BOSS_BAND_ROWS * 8 });
// extras.png: one strip of cells, in this order.
export const BOSS_EXTRAS = Object.freeze({
  spark: 0,              // a damaging hit
  deflect: 1,            // a hit that does no damage
  muzzle: 2,             // a firing cannon
  cavity: 3,             // a destroyed module's rows inside the hull (decision L); blank = the background code
  capped: 4,             // 3 cells: intact, cracked, broken
  nozzleLeft: 7,         // 3 phases
  nozzleRight: 10,       // 3 phases
  blast: 13,             // 2 cells: A, B
  cells: 15,
});
// A module is up to 6 x 4 cells and at most 24 (owner answer to the fortress
// design, option A, plan §5.15.6): plates are the hull's face, and every
// module's draw is one entry of the one-module-a-frame queue.
export const BOSS_MODULE_MAX_WIDTH = 6;
export const BOSS_MODULE_MAX_HEIGHT = 4;
export const BOSS_MODULE_MAX_CELLS = 24;
export const BOSS_EXTRAS_IMAGE = Object.freeze({ width: BOSS_EXTRAS.cells * 4, height: 8 });
// S5-3 (feat/boss-region-3, plan s5-boss-regions §4.4): the force field. A
// region's modules.json may carry a `field` block - a row, one or two halves
// of columns, each powered by its generators (armour modules) - and its
// field.png, the field glyph's two phases (8 x 8: phase A, phase B). The
// converter draws phase A in every field cell; the region block's code (slot
// F, src/hybrid/boss.s BOSS_FIELD) stops the player's shots in a powered half
// and swaps the phases (owner answers of 2026-10-13: look (b), no glow).
export const BOSS_FIELD_ART_FILE = "field.png";
export const BOSS_FIELD_IMAGE = Object.freeze({ width: 8, height: 8 });
export const BOSS_NOZZLE_PHASES = 3;
// Decision M (plan §5.16): the player's shots are drawn inside the band with
// four codes of the region's charset - horizontal phase 0 / 2 colour clocks x
// vertical phase 0 / 4 lines - whose bytes the install copies from the
// gameplay charset's shot glyphs (in COLPF0, the band colour closest to the
// playfield shot's, §5.16.5 answer 2).
export const BOSS_SHOT_CODES = 4;
// QA1 (owner, 2026-10-06): the boss's pulse shots are drawn inside the band
// from the gun's muzzle to the band's edge, with two codes right after the
// player shot's four: the pool's PULSE glyph, left and right phase.
export const BOSS_HOSTILE_SHOT_CODES = 2;
// fix/boss-polish (owner decision AL 1): the boss loading screen's title -
// WARNING (the resident record, src/hybrid/light-kernel.s), the boss's name and
// INCOMING. feat/interceptor-armour (owner answer of 2026-10-12, placement C):
// the boss entry's once-per-entry tail is not resident: it is the boss link's
// BOSS_ENTRY_COLD (src/hybrid/boss.s boss_entry_cold), copied by
// scripts/build.mjs into every region's theme run at BOSS_ENTRY_COLD_OFFSET,
// where the theme's limit was (the theme uses 177 B of its 184).
// feat/boss-banners (owner decisions AL 2 and AY): the name and INCOMING are
// the banner's (scripts/boss-banner.mjs), drawn with WARNING under the
// boss's picture; the cold tail takes the 40 B their records had and reads the
// region's banner run, named by the spec in the theme run's last 5 bytes
// (the run's first sector, its count, its expected fold), which the build
// writes per region.
export const BOSS_ENTRY_COLD_OFFSET = 0xb8;
export const BOSS_ENTRY_COLD_BYTES = 0x43;
export const BOSS_ENTRY_COLD_ADDRESS = BOSS_STAGING_ADDRESS + BOSS_ENTRY_COLD_OFFSET;
export const BOSS_BANNER_SPEC_OFFSET = BOSS_ENTRY_COLD_OFFSET + BOSS_ENTRY_COLD_BYTES;
export const BOSS_BANNER_SPEC_ADDRESS = BOSS_STAGING_ADDRESS + BOSS_BANNER_SPEC_OFFSET;
export const BOSS_BANNER_SPEC_BYTES = 5;

// The four shot glyphs from the gameplay's PlayerFighter phase glyphs
// (scripts/fighter-weapons.mjs: phaseStride glyphs a horizontal phase, the
// pair's period is 4 lines): horizontal phase 0 and 2, vertical phase 0 and 2,
// in the order the overlay picks them - (x & 2) + (y >> 1 & 1).
export function bossShotGlyphsFrom(playerFighterGlyphs, phaseStride = 9) {
  return [0, 2, 2 * phaseStride, 2 * phaseStride + 2].map((index) => playerFighterGlyphs[index]);
}

export class BossDraftError extends Error {
  constructor(message) {
    super(`boss region: ${message}`);
    this.name = "BossDraftError";
  }
}

function fail(message) {
  throw new BossDraftError(message);
}

// ---------------------------------------------------------------------------
// The drafts
// ---------------------------------------------------------------------------

// A draft PNG -> { width, height, indices } with one colour index (0-4 of
// BOSS_DRAFT_COLOURS) a pixel. The repository's own reader (scripts/preview.mjs)
// decodes it: non-interlaced, 8 bits a channel, RGBA.
export function decodeBossDraftPng(buffer, file, expected = null) {
  let image;
  try {
    image = decodeRgbaReferencePng(buffer);
  } catch (error) {
    fail(`${file} is not a non-interlaced 8-bit RGBA PNG (save it as 32-bit RGBA): ${error.message}`);
  }
  if (expected !== null && (image.width !== expected.width || image.height !== expected.height)) {
    fail(`${file} is ${image.width} x ${image.height} px; it must be ` +
      `${expected.width} x ${expected.height}`);
  }
  const indices = new Uint8Array(image.width * image.height);
  for (let pixel = 0; pixel < indices.length; pixel += 1) {
    const [r, g, b, a] = image.rgba.subarray(pixel * 4, pixel * 4 + 4);
    const x = pixel % image.width;
    const y = Math.floor(pixel / image.width);
    if (a !== 255) fail(`${file} pixel (${x}, ${y}) is not opaque (alpha ${a})`);
    const index = BOSS_DRAFT_COLOURS.findIndex(({ rgb }) => rgb[0] === r && rgb[1] === g && rgb[2] === b);
    if (index < 0) {
      fail(`${file} pixel (${x}, ${y}) is #${[r, g, b].map((c) => c.toString(16).padStart(2, "0")).join("")}, ` +
        "not one of the five draft colours");
    }
    indices[pixel] = index;
  }
  return { width: image.width, height: image.height, indices, file };
}

// feat/boss-escort-flow: the escort is two halves - the region's cadence
// (tables 17-19, read by src/c/director.c) and the level's boss-sector wave
// (its archetype and look, published once the region's kill count is reached).
// One without the other is a level that silently never meets its escort, or
// a region that arms the wave after the sector's last (the cursor would read
// the next level data as a wave). `compiledLevel` is scripts/level-compiler.mjs
// compileLevel's result; null when the pair is consistent.
export function bossEscortPairingProblem(compiledLevel, region) {
  const boss = compiledLevel.sectors.find((sector) => sector.kindName === "boss");
  if (boss === undefined) return null;
  const waves = compiledLevel.waves.filter((wave) => wave.sector === boss.index + 1);
  const regionEscort = region.tables[BOSS_TABLE.escortAfter] !== 0;
  if (regionEscort && waves.length !== 1) {
    return `the boss region has an escort (escort.afterWeapons ${region.tables[BOSS_TABLE.escortAfter]}) ` +
      `but level ${compiledLevel.level}'s boss sector authors ${waves.length} waves; it must author one`;
  }
  if (!regionEscort && waves.length !== 0) {
    return `level ${compiledLevel.level}'s boss sector authors an escort wave but its boss region has no ` +
      "escort block, so the wave would never arm";
  }
  if (regionEscort && waves[0].count !== 1) {
    return `level ${compiledLevel.level}'s boss escort wave has count ${waves[0].count}; the Director ` +
      "admits one Interceptor per arming, so the count is 1";
  }
  return null;
}

// S5-2 (plan s5-boss-regions §4.2, §6): regions 2-4 are copies of region 1
// on the disk until their own sessions replace them (S5-1, owner answer Q10);
// assets/graphics/boss-regions/placeholders.json holds what each copy changes
// - its `fire` block only (the finale's floor; region 1 keeps no finale,
// owner answer Q6). A region that has its own directory drops its entry.
export const BOSS_PLACEHOLDERS_FILE = "placeholders.json";
export function loadBossPlaceholders(rootDirectory) {
  const file = path.join(rootDirectory, "assets", "graphics", "boss-regions", BOSS_PLACEHOLDERS_FILE);
  const data = JSON.parse(fs.readFileSync(file, "utf8"));
  const regions = data.regions ?? {};
  for (const [region, entry] of Object.entries(regions)) {
    if (!["2", "3", "4"].includes(region)) fail(`${BOSS_PLACEHOLDERS_FILE}: region ${region} is not a placeholder (2-4)`);
    const keys = Object.keys(entry).filter((key) => key !== "_");
    if (keys.some((key) => key !== "fire" && key !== "name")) {
      fail(`${BOSS_PLACEHOLDERS_FILE}: region ${region} changes ${keys.join(", ")}; a placeholder changes its ` +
        "fire block and its name only");
    }
  }
  return regions;
}
// Region 1's draft (or the laser fixture's) as region N's placeholder: its
// fire block with the placeholder's fields over it.
export function bossPlaceholderDraft(draft, entry = {}) {
  const { _: note, ...fire } = entry.fire ?? {};
  // fix/boss-polish (decision AL 1): the region's own boss name, for its title.
  return { ...draft, layout: { ...draft.layout, ...(entry.name === undefined ? {} : { name: entry.name }),
    fire: { ...draft.layout.fire, ...fire } } };
}

export function bossRegionDirectory(rootDirectory, region) {
  return path.join(rootDirectory, "assets", "graphics", "boss-regions", `region-${region}`);
}

// Reads a region's draft: modules.json and the five PNGs.
export function loadBossRegionDraft(directory) {
  const layout = JSON.parse(fs.readFileSync(path.join(directory, "modules.json"), "utf8"));
  const images = {};
  for (const name of BOSS_DRAFT_FILES) {
    const file = `${name}.png`;
    images[name] = decodeBossDraftPng(fs.readFileSync(path.join(directory, file)), file,
      name === "extras" ? BOSS_EXTRAS_IMAGE : BOSS_BAND_IMAGE);
  }
  const rootDirectory = path.resolve(directory, "..", "..", "..", "..");
  const draft = { layout, images, directory, shotGlyphs: loadBossShotGlyphs(rootDirectory),
    hostileShotGlyphs: loadBossHostileShotGlyphs(rootDirectory) };
  // M5b-S4b.4 (owner decisions E1-E3 and 1): the emitter's own art -
  // emitter.png, when the region has one, drawn at the footprint
  // modules.json gives the emitter.
  // S5-3 (plan s5-boss-regions §4.4): the force field's glyph, when the
  // region has one - field.png, its two phases side by side.
  const fieldArt = path.join(directory, BOSS_FIELD_ART_FILE);
  if (fs.existsSync(fieldArt)) {
    draft.fieldImage = decodeBossDraftPng(fs.readFileSync(fieldArt), BOSS_FIELD_ART_FILE, BOSS_FIELD_IMAGE);
  }
  const art = path.join(directory, BOSS_EMITTER_ART_FILE);
  return fs.existsSync(art) ? applyBossEmitterArt(draft, fs.readFileSync(art), BOSS_EMITTER_ART_FILE, null)
    : draft;
}

// M5b-S4b.4 (owner decisions E1-E3, 2026-10-07): the emitter's own art, one
// PNG of five panels side by side, each the emitter's footprint (width x 4 by
// height x 8 draft pixels): at rest, heat A, heat B, cracked, broken. The
// heat panels differ from the rest panel in the lens cell only - the bottom
// row's centre cell, where the beam leaves and the warning heats (E2); a
// module without damage stages ("stages": false, E3) draws its rest look in
// the cracked and broken panels. The art replaces the emitter's cells in
// band, open, cracked and broken; cells of its old footprint outside the new
// one become band background. A footprint (meta) may move it - the tests'
// refusal cases use one; a region's emitter.png takes modules.json's.
// The emitter's lens row inside its footprint: the bottom row, or a bay's
// cannon's last row (the armour row under it).
export const bossLensRow = (module) => (module.bay === true ? module.cavityRows : module.height) - 1;
export const BOSS_EMITTER_ART_FILE = "emitter.png";
export const BOSS_EMITTER_PANELS = Object.freeze(["rest", "heatA", "heatB", "cracked", "broken"]);
export function applyBossEmitterArt(draft, png, file, meta) {
  const modules = draft.layout.modules.map((module) => ({ ...module }));
  // feat/boss-order-scale: modules.json's emitterArt names the emitter the
  // art is drawn for (the Citadel's cannon-l, since its lens took laser slot 1
  // - level 4's one slot); without it, the slot-1 emitter.
  const named = draft.layout.emitterArt;
  const emitter = named === undefined
    ? modules.find((module) => module.kind === "emitter" && (module.slot ?? 1) === 1)
    : modules.find((module) => module.kind === "emitter" && module.name === named);
  if (emitter === undefined) fail(`${file}: the region has no emitter ${named ?? "(slot 1)"}`);
  // feat/boss-r1-twin-lasers: the twin cannons - a second emitter of the
  // art's slot - wear the same art at their own footprint (its size the first's).
  const twins = modules.filter((module) => module !== emitter && module.kind === "emitter" &&
    (module.slot ?? 1) === (emitter.slot ?? 1));
  for (const twin of twins) {
    if (twin.width !== emitter.width || twin.height !== emitter.height) {
      fail(`${file}: twin cannon ${twin.name} is ${twin.width} x ${twin.height}; ${emitter.name} is ` +
        `${emitter.width} x ${emitter.height} - the twins wear one art`);
    }
  }
  const old = { x: emitter.x, row: emitter.row, width: emitter.width, height: emitter.height };
  if (meta !== null) {
    for (const key of ["x", "row", "width", "height"]) emitter[key] = meta[key];
    emitter.cavityRows = meta.cavityRows ?? meta.height;
    if (meta.stages !== undefined) emitter.stages = meta.stages;
    emitter._ = meta._ ?? emitter._;
  }
  const panelWidth = emitter.width * 4;
  const panelHeight = emitter.height * 8;
  const art = decodeBossDraftPng(png, file,
    { width: BOSS_EMITTER_PANELS.length * panelWidth, height: panelHeight });
  const at = (panel, x, y) => art.indices[y * art.width + panel * panelWidth + x];
  const lens = { x: Math.floor(emitter.width / 2) * 4, y: bossLensRow(emitter) * 8 };
  const inLens = (x, y) => x >= lens.x && x < lens.x + 4 && y >= lens.y && y < lens.y + 8;
  for (const panel of [1, 2]) {
    for (let y = 0; y < panelHeight; y += 1) {
      for (let x = 0; x < panelWidth; x += 1) {
        if (!inLens(x, y) && at(panel, x, y) !== at(0, x, y)) {
          fail(`${file}: the ${BOSS_EMITTER_PANELS[panel]} panel differs from the rest panel at (${x}, ${y}), ` +
            "outside the lens cell (the bottom row's centre cell, which the warning heats)");
        }
      }
    }
  }
  // S5-5 ("B - the window", the owner's choice of 2026-10-15): an emitter in
  // an armoured bay ("bay": true, a cover of its own) keeps band.png's cells -
  // the locked bay, its closed look - and wears the art in open, cracked and
  // broken only: its open look.
  const bay = (module) => module.bay === true;
  const images = {};
  for (const [name, image] of Object.entries(draft.images)) {
    if (name === "extras") { images[name] = image; continue; }
    const indices = Uint8Array.from(image.indices);
    const closedLook = name === "band";
    if (!(closedLook && meta === null && bay(emitter))) {
      for (let y = old.row * 8; y < (old.row + old.height) * 8; y += 1) {
        indices.fill(0, y * image.width + old.x * 4, y * image.width + (old.x + old.width) * 4);
      }
    }
    const panel = name === "cracked" ? 3 : name === "broken" ? 4 : 0;
    for (const target of [emitter, ...twins]) {
      if (closedLook && bay(target)) continue;
      for (let y = 0; y < panelHeight; y += 1) {
        for (let x = 0; x < panelWidth; x += 1) {
          indices[(target.row * 8 + y) * image.width + target.x * 4 + x] = at(panel, x, y);
        }
      }
    }
    images[name] = { ...image, indices };
  }
  const heat = [1, 2].map((panel) => {
    const indices = new Uint8Array(4 * 8);
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 4; x += 1) indices[y * 4 + x] = at(panel, lens.x + x, lens.y + y);
    }
    return { width: 4, height: 8, indices, file };
  });
  return { ...draft, images, layout: { ...draft.layout, modules }, emitterHeat: heat };
}

// The in-band shot glyphs from the repository's own weapons asset (decision M):
// the build, the preview and every test compile the same bytes.
export function loadBossShotGlyphs(rootDirectory) {
  const graphics = path.join(rootDirectory, "assets", "graphics");
  const roster = compileEnemyRoster(loadEnemyRosterDefinition(path.join(graphics, "enemy-roster.json")), rootDirectory);
  const weapons = compileFighterWeapons(loadFighterWeaponsDefinition(path.join(graphics, "fighter-weapons.json")), roster);
  return bossShotGlyphsFrom(weapons.glyphs.player_fighter);
}

// QA1: the hostile PULSE shot's glyph (weapon class 1's left phase, the glyph
// the pool publishes at code 90) and its right phase two pixels on (code 100).
export function bossHostileShotGlyphsFrom(pulseLeftPhase) {
  return [Array.from(pulseLeftPhase), Array.from(pulseLeftPhase, (row) => row >> 4)];
}
export function loadBossHostileShotGlyphs(rootDirectory) {
  const graphics = path.join(rootDirectory, "assets", "graphics");
  const roster = compileEnemyRoster(loadEnemyRosterDefinition(path.join(graphics, "enemy-roster.json")), rootDirectory);
  const weapons = compileFighterWeapons(loadFighterWeaponsDefinition(path.join(graphics, "fighter-weapons.json")), roster);
  return bossHostileShotGlyphsFrom(weapons.hostileWeaponVisuals[0]);
}

// M5b-S4b (owner decision Q10), rebuilt by S4b.1 (owner decision D1,
// 2026-10-06): the laser fixture - region 1 with dedicated emitter modules,
// never a pulse gun reused. Slot 1 is region 1's emitter; slots 2-4 are new
// emitters in hull cells of the deep rows, each with the emitter's art in
// every look (band, open, cracked, broken). The fixture of tier N carries the
// emitters of slots 1..N only, so no capped emitter art stands in it. The
// plates in front of slots 1 and 2 (plate-d, plate-e) are removed with their
// cells, so the emitters are exposed from the first frame; slot 4's beam
// column (55) clears plate-h, which only touches its first column, so its
// cover is named empty. The four pulse guns stay pulse guns. Debug and test
// only: no shipped region uses it.
export const BOSS_LASER_FIXTURE = Object.freeze({
  emitters: Object.freeze([
    Object.freeze({ name: "emitter-2", slot: 2, x: 34, row: 1 }),
    Object.freeze({ name: "emitter-3", slot: 3, x: 7, row: 1 }),
    Object.freeze({ name: "emitter-4", slot: 4, x: 53, row: 1, cover: Object.freeze([]) }),
  ]),
  // feat/boss-r1-twin-lasers: plate-c too - the slot-1 emitter (region 1's
  // emitter-l) stands behind it, and the fixture's emitters are exposed from
  // the first frame.
  removed: Object.freeze(["plate-c", "plate-d", "plate-e"]),
});
export function bossLaserFixtureDraft(draft, tier = 4) {
  if (![1, 2, 3, 4].includes(tier)) fail(`the laser fixture's tier is ${tier}; 1..4`);
  const removed = draft.layout.modules.filter((module) => BOSS_LASER_FIXTURE.removed.includes(module.name));
  const emitter = draft.layout.modules.find((module) => module.kind === "emitter" && module.slot === 1);
  if (emitter === undefined) fail("the laser fixture needs region 1's emitter (slot 1)");
  // feat/boss-r1-twin-lasers: the fixture's slots are one emitter each - a
  // twin cannon of region 1 stays as its art, not a module (hull); the one
  // kept is the fixture's "emitter", as its slots 2-4 are emitter-2..4.
  const partners = new Set(draft.layout.modules.filter((module) => module !== emitter && module.kind === "emitter" &&
    module.slot === 1).map((module) => module.name));
  const added = BOSS_LASER_FIXTURE.emitters.filter(({ slot }) => slot <= tier).map(({ name, slot, x, row, cover }) => {
    const { _: note, ...rest } = emitter;
    return { ...rest, name, slot, x, row, ...(cover === undefined ? {} : { cover: [...cover] }) };
  });
  const modules = [...draft.layout.modules.filter((module) => !BOSS_LASER_FIXTURE.removed.includes(module.name) &&
    !partners.has(module.name)).map((module) => (module === emitter ? { ...module, name: "emitter" } : module)), ...added];
  const images = {};
  for (const [name, image] of Object.entries(draft.images)) {
    const indices = Uint8Array.from(image.indices);
    if (name !== "extras") {
      const rows = (module, fn) => {
        for (let y = module.row * 8; y < (module.row + module.height) * 8; y += 1) fn(y);
      };
      for (const module of removed) {
        rows(module, (y) => indices.fill(0, y * image.width + module.x * 4, y * image.width + (module.x + module.width) * 4));
      }
      // Decision O: every weapon hangs in its own recess - the hull art below
      // an added emitter is cut (cells another module owns are kept).
      const owned = new Set();
      for (const module of modules) {
        for (let r = module.row; r < module.row + module.height; r += 1) {
          for (let c = module.x; c < module.x + module.width; c += 1) owned.add(r * BOSS_BAND_COLUMNS + c);
        }
      }
      for (const module of added) {
        for (let r = module.row + module.height; r < BOSS_BAND_ROWS; r += 1) {
          for (let c = module.x; c < module.x + module.width; c += 1) {
            if (owned.has(r * BOSS_BAND_COLUMNS + c)) continue;
            for (let y = r * 8; y < r * 8 + 8; y += 1) indices.fill(0, y * image.width + c * 4, y * image.width + c * 4 + 4);
          }
        }
      }
      // The emitter's art in each look, copied to every added emitter.
      for (const module of added) {
        rows(module, (y) => {
          const from = (y - module.row * 8 + emitter.row * 8) * image.width + emitter.x * 4;
          indices.set(image.indices.subarray(from, from + emitter.width * 4), y * image.width + module.x * 4);
        });
      }
    }
    images[name] = { ...image, indices };
  }
  // A weapon exposed from the first frame shows its open look from the first
  // frame: the band draws it, and the open look is then no look (identical).
  // Exposed: no module left in front of it (the covers as the converter
  // resolves them).
  const open = images.open;
  const covers = resolveBossCovers(modules);
  for (const [index, module] of modules.entries()) {
    if (module.kind === "armour" || covers[index] !== 0) continue;
    for (let y = module.row * 8; y < (module.row + module.height) * 8; y += 1) {
      const from = y * open.width + module.x * 4;
      images.band.indices.set(open.indices.subarray(from, from + module.width * 4), from);
    }
  }
  // A see-through girder stub in a cut recess is gone with it.
  const cut = (c, r) => added.some((m) => c >= m.x && c < m.x + m.width && r >= m.row + m.height);
  const seeThrough = (draft.layout.seeThrough ?? []).filter(([c, r]) => !cut(c, r));
  // feat/boss-banners: the name fits the banner's 16-glyph row (was "Laser
  // fixture - tier N", 22, on the old 40-column title row).
  return { ...draft, images, layout: { ...draft.layout, name: `Fixture tier ${tier}`, modules, seeThrough } };
}

// One 4 x 8 cell of a draft image: its eight glyph bytes, its colour bank
// (0 pf2, 1 pf3, null when it uses neither colour 3) and whether it is blank.
function cellOf(image, column, row, what) {
  const bytes = [];
  let bank = null;
  let blank = true;
  for (let line = 0; line < 8; line += 1) {
    let value = 0;
    for (let px = 0; px < 4; px += 1) {
      const index = image.indices[(row * 8 + line) * image.width + column * 4 + px];
      const colour = BOSS_DRAFT_COLOURS[index];
      if (colour.bank !== null) {
        if (bank !== null && bank !== colour.bank) {
          fail(`${what}: ${image.file} cell (${column}, ${row}) mixes the pf2 and the pf3 bank; ` +
            "one colour bank per cell");
        }
        bank = colour.bank;
      }
      if (colour.pixel !== 0) blank = false;
      value = (value << 2) | colour.pixel;
    }
    bytes.push(value);
  }
  return { bytes, bank, blank, key: bytes.join(",") };
}

// ---------------------------------------------------------------------------
// The layout
// ---------------------------------------------------------------------------

const integerIn = (value, low, high, what) => {
  if (!Number.isInteger(value) || value < low || value > high) {
    fail(`${what} is ${JSON.stringify(value)}; it must be an integer ${low}..${high}`);
  }
  return value;
};

// "50" -> $50: a score is authored in decimal and added as one packed-BCD byte.
const bcdByte = (value, what) => {
  integerIn(value, 0, 99, what);
  return Number.parseInt(String(value), 16);
};

// The damage thresholds (§5.13.2 item 4): cracked at 2/3 of the hit points,
// broken at 1/3.
export const bossThresholds = (hp) => [Math.floor((2 * hp) / 3), Math.floor(hp / 3)];

const bitOf = (index) => 1 << index;

// Cover masks (decisions A, F; §5.13.2 item 2). "auto": every module in a
// nearer row whose columns overlap; an explicit list names the group. Returns
// one mask a module, in the given order; refuses a module that covers itself
// through any chain of covers.
export function resolveBossCovers(modules) {
  const index = new Map(modules.map((module, i) => [module.name, i]));
  const masks = modules.map((module, i) => {
    const cover = module.cover ?? "auto";
    if (cover === "auto") {
      let mask = 0;
      modules.forEach((other, j) => {
        if (j === i) return;
        const overlap = other.x < module.x + module.width && module.x < other.x + other.width;
        if (overlap && other.row > module.row + module.height - 1) mask |= bitOf(j);
      });
      return mask;
    }
    if (!Array.isArray(cover)) fail(`module ${module.name}'s cover is "auto" or a list of module names`);
    let mask = 0;
    for (const name of cover) {
      if (!index.has(name)) fail(`module ${module.name}'s cover names unknown module ${JSON.stringify(name)}`);
      if (name === module.name) fail(`module ${module.name} covers itself`);
      mask |= bitOf(index.get(name));
    }
    return mask;
  });
  // A module may not be covered, through any chain, by itself: it could never
  // be exposed.
  modules.forEach((module, start) => {
    const seen = new Set();
    const stack = [start];
    while (stack.length > 0) {
      const at = stack.pop();
      for (let j = 0; j < modules.length; j += 1) {
        if ((masks[at] & bitOf(j)) === 0) continue;
        if (j === start) {
          fail(`the covers are cyclic: module ${module.name} is covered by itself through ` +
            `${modules[at].name}`);
        }
        if (!seen.has(j)) { seen.add(j); stack.push(j); }
      }
    }
  });
  return masks;
}

function resolveModules(layout) {
  const authored = layout.modules;
  if (!Array.isArray(authored) || authored.length < 1 || authored.length > BOSS_MAX_MODULES) {
    fail(`there are ${authored?.length} modules; a boss has 1..${BOSS_MAX_MODULES}`);
  }
  const names = new Set();
  const owner = new Map();
  const slots = new Set();
  const modules = authored.map((source, authoredIndex) => {
    const name = source.name;
    if (typeof name !== "string" || name.length === 0) fail(`module ${authoredIndex} has no name`);
    if (names.has(name)) fail(`module ${name} is defined twice`);
    names.add(name);
    const kind = BOSS_KIND[source.kind];
    if (kind === undefined) fail(`module ${name} has kind ${JSON.stringify(source.kind)}; ${BOSS_KIND_NAMES.join(", ")}`);
    const x = integerIn(source.x, 0, BOSS_BAND_COLUMNS - 1, `module ${name} x`);
    const row = integerIn(source.row, 0, BOSS_BAND_ROWS - 1, `module ${name} row`);
    const width = integerIn(source.width, 1, Math.min(BOSS_MODULE_MAX_WIDTH, BOSS_BAND_COLUMNS - x),
      `module ${name} width`);
    const height = integerIn(source.height, 1, Math.min(BOSS_MODULE_MAX_HEIGHT, BOSS_BAND_ROWS - row),
      `module ${name} height`);
    if (width * height > BOSS_MODULE_MAX_CELLS) {
      fail(`module ${name} is ${width * height} cells; a module has at most ${BOSS_MODULE_MAX_CELLS}`);
    }
    for (let r = row; r < row + height; r += 1) {
      for (let c = x; c < x + width; c += 1) {
        const key = r * BOSS_BAND_COLUMNS + c;
        if (owner.has(key)) fail(`module ${name} overlaps module ${owner.get(key)} at cell (${c}, ${r})`);
        owner.set(key, name);
      }
    }
    const hp = integerIn(source.hp, 1, BOSS_MAX_HP, `module ${name} hp`);
    const score = bcdByte(source.score, `module ${name} score`);
    // S4b.1 (owner decision D1, 2026-10-06): two weapon types, never mixed. An
    // emitter fires only its laser - on the level's cadence, so it carries no
    // pulse gun's reload; a pulse or salvo gun never carries a laser.
    if (kind === BOSS_KIND.emitter && source.reload !== undefined && source.reload !== 0) {
      fail(`emitter ${name} carries a pulse gun's reload; an emitter fires only its laser, ` +
        "on the level's per-difficulty laserReload (owner decisions D1, D3)");
    }
    if (kind !== BOSS_KIND.emitter && source.laser !== undefined) {
      fail(`module ${name} is a ${source.kind} with a laser; only an emitter fires a laser (owner decision D1)`);
    }
    let slot = 0;
    if (kind === BOSS_KIND.emitter) {
      slot = integerIn(source.slot, 1, 4, `emitter ${name} slot`);
      // feat/boss-r1-twin-lasers (owner decision, variant A): slot 1 may hold
      // two emitters - the twin cannons, one laser fired from them in turn,
      // never both at once. The second takes slot 2's laser (slot D's
      // laser_prepare), so a twin region has no slot-2 emitter.
      const twinOfSlotOne = slot === 1 && slots.has(1) && !slots.has("1b");
      if (slots.has(slot) && !twinOfSlotOne) fail(`emitter slot ${slot} is authored twice`);
      if (twinOfSlotOne) slots.add("1b");
      slots.add(slot);
      if (slots.has("1b") && slots.has(2)) {
        fail("slot 1 holds the twin cannons, whose second takes slot 2's laser: the region has no slot-2 emitter");
      }
    } else if (source.slot !== undefined) {
      fail(`module ${name} is a ${source.kind}; only an emitter has a slot`);
    }
    const reload = integerIn(source.reload ?? 0, 0, BOSS_MAX_RELOAD, `module ${name} reload`);
    // Owner decision L: a destroyed module disappears - its top cavityRows
    // rows (inside the hull's silhouette) become the cavity, the rows below
    // the hull band background. Default: armour hangs below the hull, every
    // weapon sits inside it.
    const cavityRows = integerIn(source.cavityRows ?? (kind === BOSS_KIND.armour ? 0 : height), 0, height,
      `module ${name} cavityRows`);
    // M5b-S4b.4 (owner decisions E3 and 1, 2026-10-07): a module may have no
    // damage stages ("stages": false) - it keeps its intact look until it is
    // destroyed (decision L): its cells are plain glyphs (one code each, not a
    // staged triple's three) and its crack and break thresholds 0, so the
    // controller never stages it. An emitter may stage its lens alone
    // ("stages": "lens"): the bottom row's centre cell is staged, every other
    // cell plain and unchanged until the emitter is destroyed.
    // S5-5 (the Bastion's graphics pass): any module may stage its centre cell
    // alone ("stages": "centre" - the core's eye; the runtime adds the stage
    // step to staged codes only), so a round shape costs one staged glyph.
    if (source.stages !== undefined && typeof source.stages !== "boolean" && source.stages !== "lens" &&
      source.stages !== "centre") {
      fail(`module ${name} stages is true, false, "lens" or "centre"`);
    }
    if (source.stages === "lens" && kind !== BOSS_KIND.emitter) {
      fail(`module ${name} is a ${source.kind}; only an emitter stages its lens alone`);
    }
    const stages = source.stages ?? true;
    // S5-5 ("B - the window"): an emitter in an armoured bay - band.png draws
    // the locked bay, emitter.png the cannon it opens on (applyBossEmitterArt).
    // The owner's look of 2026-10-15 at 110c274 ("the armour must be BETWEEN
    // the cannon and the player"): the bay's armour is the module's last row,
    // under the whole cannon (cavityRows: the cannon's rows, height - 1) -
    // band.png bars it, the open look leaves it empty; the lens (the warning's
    // heat, a "lens" stage, the beam) is the cannon's last row.
    if (source.bay !== undefined) {
      if (source.bay !== true || kind !== BOSS_KIND.emitter) fail(`module ${name}: "bay": true is an emitter's`);
      if (!Array.isArray(source.cover) || source.cover.length === 0) {
        fail(`emitter ${name} is in a bay: its cover names what opens the bay`);
      }
      if (cavityRows !== height - 1 || height < 2) {
        fail(`emitter ${name} is in a bay: its last row is the armour under the cannon (cavityRows ${height - 1})`);
      }
    }
    // feat/boss-order-scale (the owner's "less scrap", 2026-10-17): a bay's
    // cannon may fall as fewer rows than it has inside the hull - its wreck
    // the top wreckRows rows (the cavity), the rows under it background. Only
    // the gone draw reads it (the record's height byte, bits 4-7); cavityRows
    // keeps the bay's geometry (the lens, the armour row).
    const wreckRows = integerIn(source.wreckRows ?? cavityRows, 0, cavityRows, `module ${name} wreckRows`);
    if (wreckRows !== cavityRows && (source.bay !== true || wreckRows < 1)) {
      fail(`module ${name}: "wreckRows" is a bay's cannon's (1 to its cavityRows)`);
    }
    return { name, kind, kindName: source.kind, x, row, width, height, hp, score, slot, reload, cavityRows, wreckRows,
      stages, bay: source.bay === true, cover: source.cover ?? "auto", authoredIndex };
  });
  if (!modules.some((module) => module.kind !== BOSS_KIND.armour)) {
    fail("the boss has no weapon module; it would be defeated before the fight");
  }
  // Front first: the module nearest the player (the lowest bottom row on
  // screen) leads, so the first live module of a column is its front.
  modules.sort((a, b) => (b.row + b.height) - (a.row + a.height) || a.x - b.x ||
    a.authoredIndex - b.authoredIndex);
  const masks = resolveBossCovers(modules);
  modules.forEach((module, i) => { module.index = i; module.coverMask = masks[i]; });
  return { modules, owner };
}

// S5-3: the `field` block. Refuses a field without field.png, halves outside
// the band or overlapping, a field cell that is a module's or a nozzle's, a
// generator that is unknown, not armour or inside its own field, and a
// phase that is blank or mixes the colour banks.
export const BOSS_FIELD_MAX_HALVES = 2;
export const BOSS_FIELD_MAX_GENERATORS = 2;
function resolveBossField(source, modules, owner, nozzleCells, image) {
  if (source === undefined || source === null) return null;
  if (image === undefined) fail(`the region has a field but no ${BOSS_FIELD_ART_FILE}`);
  const row = integerIn(source.row, 0, BOSS_BAND_ROWS - 1, "field.row");
  const framesPerPhase = integerIn(source.framesPerPhase, 1, 255, "field.framesPerPhase");
  if (!Array.isArray(source.halves) || source.halves.length < 1 || source.halves.length > BOSS_FIELD_MAX_HALVES) {
    fail(`field.halves has 1..${BOSS_FIELD_MAX_HALVES} halves`);
  }
  const keys = new Set();
  const byName = new Map(modules.map((module) => [module.name, module]));
  const halves = source.halves.map((half, i) => {
    const from = integerIn(half.from, 0, BOSS_BAND_COLUMNS - 1, `field.halves[${i}].from`);
    const to = integerIn(half.to, from, BOSS_BAND_COLUMNS - 1, `field.halves[${i}].to`);
    const generators = half.generators;
    if (!Array.isArray(generators) || generators.length < 1 || generators.length > BOSS_FIELD_MAX_GENERATORS) {
      fail(`field.halves[${i}] names 1..${BOSS_FIELD_MAX_GENERATORS} generators`);
    }
    for (const name of generators) {
      const module = byName.get(name);
      if (module === undefined) fail(`field.halves[${i}] names unknown generator ${JSON.stringify(name)}`);
      if (module.kind !== BOSS_KIND.armour) fail(`field generator ${name} is a ${module.kindName}; a generator is armour`);
      if (module.x <= to && from < module.x + module.width) {
        fail(`field generator ${name} stands in its own field's columns ${from}-${to}: it could never be hit`);
      }
    }
    for (let c = from; c <= to; c += 1) {
      const key = row * BOSS_BAND_COLUMNS + c;
      if (keys.has(key)) fail(`field cell (${c}, ${row}) is in two halves`);
      if (owner.has(key)) fail(`field cell (${c}, ${row}) lies inside module ${owner.get(key)}`);
      if (nozzleCells.has(key)) fail(`field cell (${c}, ${row}) is a nozzle cell`);
      keys.add(key);
    }
    return { from, to, generators };
  });
  const phases = [0, 1].map((phase) => {
    const cell = cellOf(image, phase, 0, `the field's phase ${"AB"[phase]}`);
    if (cell.blank) fail(`${BOSS_FIELD_ART_FILE}: the field's phase ${"AB"[phase]} is blank`);
    return cell;
  });
  if ((phases[0].bank ?? 0) !== (phases[1].bank ?? 0)) fail(`${BOSS_FIELD_ART_FILE}: the two phases use different colour banks`);
  return { row, framesPerPhase, halves, phases, keys };
}

// S5-4 (feat/boss-region-4, the owner's decisions of 2026-10-13 / 2026-10-14):
// the `gravity` block - region 4's gravity well, its code in the region's
// block (src/hybrid/boss.s, BOSS_GRAVITY). While any of its spires stands the
// player's ship steps 2 colour clocks towards the axis every framesPerStep
// frames; the core pulses every pulseFrames; the gravity column (missile M0)
// shows the axis. The axis is an emitter's beam - its lens's column - so the
// well pulls the ship into that beam's danger (owner answer 4: the signature
// mechanic creates danger, not a refuge). Refuses a spire that is unknown or
// not a salvo launcher, an axis that is not an emitter one row tall, and a
// core that is unknown or not the core kind.
export const BOSS_GRAVITY_MAX_SPIRES = 2;
function resolveBossGravity(source, modules) {
  if (source === undefined || source === null) return null;
  const byName = new Map(modules.map((module) => [module.name, module]));
  const named = (name, what) => {
    const module = byName.get(name);
    if (module === undefined) fail(`gravity.${what} names unknown module ${JSON.stringify(name)}`);
    return module;
  };
  const framesPerStep = integerIn(source.framesPerStep, 1, 255, "gravity.framesPerStep");
  const pulseFrames = integerIn(source.pulseFrames, 1, 255, "gravity.pulseFrames");
  const waveStep = integerIn(source.waveStep, 1, 15, "gravity.waveStep");
  if (!Array.isArray(source.spires) || source.spires.length !== BOSS_GRAVITY_MAX_SPIRES) {
    fail(`gravity.spires names ${BOSS_GRAVITY_MAX_SPIRES} spires`);
  }
  const spires = source.spires.map((name) => {
    const module = named(name, "spires");
    if (module.kind !== BOSS_KIND.salvo) fail(`gravity spire ${name} is a ${module.kindName}; a spire is a salvo launcher`);
    return module;
  });
  const core = named(source.core, "core");
  if (core.kind !== BOSS_KIND.core) fail(`gravity core ${core.name} is a ${core.kindName}; it is the core`);
  const axis = named(source.axis, "axis");
  if (axis.kind !== BOSS_KIND.emitter) fail(`gravity axis ${axis.name} is a ${axis.kindName}; the axis is an emitter's beam`);
  return { framesPerStep, pulseFrames, waveStep, spires, core, axis };
}

// S5-5 (feat/boss-region-2, the owner's design of 2026-10-14): the `rails`
// block - region 2's sliding gun rails, their code in the region's block
// (src/hybrid/boss.s, BOSS_RAIL). Each side's rail is hull art in three band
// rows (`rows`: its girder, then its guns) from the band's edge to its front
// column (`nose`), carrying a row of guns. A kill of the rail's front gun
// slides the rail - its cells, its guns' columns and its columns' shot stops -
// one `pitch` inward (one column every framesPerStep frames, delayFrames
// after the kill); after `positions` slides its front covers its cannon (that
// cannon is invulnerable from then on, and still fires) and it stops. The
// converter proves the geometry: the guns are pulse or salvo guns in the
// rail's rows, outside its front, each covered by the one in front of it (the
// kills come in order); every slide but the last leaves the cannon clear, the
// last covers all of its columns, no slide reaches another module; the moving
// window (the cells a slide shifts) holds every gun at every position and
// fills the screen's edge at the last.
export const BOSS_RAIL_ROWS = 3;
export const BOSS_RAIL_SCREEN = Object.freeze({ left: 12, right: 51 });   // the still band at 32
const hangarCore = (rails, byName) => {
  const core = byName.get(rails.core);
  if (core === undefined) fail("rails.core names the hangar's core (the guns behind the front one wait on it)");
  return core;
};
function resolveBossRails(source, modules, owner) {
  if (source === undefined || source === null) return null;
  const byName = new Map(modules.map((module) => [module.name, module]));
  const named = (name, what) => {
    const module = byName.get(name);
    if (module === undefined) fail(`rails.${what} names unknown module ${JSON.stringify(name)}`);
    return module;
  };
  const framesPerStep = integerIn(source.framesPerStep, 1, 255, "rails.framesPerStep");
  const delayFrames = integerIn(source.delayFrames, 1, 255, "rails.delayFrames");
  const pulseFrames = integerIn(source.pulseFrames, 2, 128, "rails.pulseFrames");
  if ((pulseFrames & (pulseFrames - 1)) !== 0) fail("rails.pulseFrames is a power of two");
  const pitch = integerIn(source.pitch, 1, 8, "rails.pitch");
  const positions = integerIn(source.positions, 1, 8, "rails.positions");
  if (!Array.isArray(source.rows) || source.rows.length !== 2) fail("rails.rows is [first, last]");
  const [rowFirst, rowLast] = source.rows.map((r) => integerIn(r, 0, BOSS_BAND_A_ROWS - 1, "rails.rows"));
  if (rowLast - rowFirst + 1 !== BOSS_RAIL_ROWS) fail(`rails.rows spans ${BOSS_RAIL_ROWS} band rows`);
  // feat/boss-order-scale (decision AX 5, the L): the rail's inner end may
  // carry a foot - `length` cells inward of the bumper (the nose) in the row
  // under the rail (the cannons' armour row). The slide moves it with the
  // rail (src/hybrid/boss.s rail_column's fourth row); the window's front is
  // its tip, and the last slide stands it in front of the cannon while the
  // bumper stops short of it (the cannon stays in view: its covered look).
  const foot = source.foot === undefined || source.foot === null ? null : {
    row: integerIn(source.foot.row, 0, BOSS_BAND_A_ROWS - 1, "rails.foot.row"),
    length: integerIn(source.foot.length, 1, 4, "rails.foot.length"),
  };
  if (foot !== null && foot.row !== rowLast + 1) fail("rails.foot.row is the row under the rail's last row");
  const rowsMoved = foot === null ? rowLast : foot.row;
  const sides = ["left", "right"].map((sideName) => {
    const side = source[sideName];
    if (side === undefined) fail(`rails.${sideName} is missing`);
    const dir = sideName === "left" ? 1 : -1;
    const nose = integerIn(side.nose, 0, BOSS_BAND_COLUMNS - 1, `rails.${sideName}.nose`);
    const cannon = named(side.cannon, `${sideName}.cannon`);
    if (cannon.kind !== BOSS_KIND.emitter) fail(`rail cannon ${cannon.name} is a ${cannon.kindName}; it is an emitter`);
    if (!Array.isArray(side.guns) || side.guns.length < 1 || side.guns.length > 8) {
      fail(`rails.${sideName}.guns names 1..8 guns`);
    }
    const guns = side.guns.map((name, i) => {
      const gun = named(name, `${sideName}.guns`);
      if (gun.kind !== BOSS_KIND.pulse && gun.kind !== BOSS_KIND.salvo) {
        fail(`rail gun ${name} is a ${gun.kindName}; a rail carries pulse or salvo guns`);
      }
      if (gun.row < rowFirst || gun.row + gun.height - 1 > rowLast) fail(`rail gun ${name} is outside the rail's rows`);
      if (dir > 0 ? gun.x + gun.width - 1 >= nose : gun.x <= nose) fail(`rail gun ${name} is not behind the rail's front`);
      return gun;
    });
    if (positions >= guns.length) fail(`rails.positions ${positions}: the ${sideName} rail needs a gun more than its slides`);
    return { sideName, dir, nose, cannon, guns };
  }).map(({ sideName, dir, nose: bumper, cannon, guns }) => {
    // The window's front: the foot's tip (the bumper without a foot).
    const nose = bumper + dir * (foot?.length ?? 0);
    // Only the locked-in front gun can be hurt or fire: each gun behind it is
    // covered by the gun in front (authored) and by the core - the lock, which
    // src/hybrid/boss.s rail_lock clears when the gun locks into the front-gun
    // slot, so the converter adds it after the cover graph's cyclic check
    // (compileBossRegion); the guns are consecutive modules of one width (the
    // slide's walk).
    hangarCore(source, byName);
    guns.forEach((gun, i) => {
      const front = i === 0 ? 0 : 1 << guns[i - 1].index;
      if (gun.coverMask !== front) {
        fail(`rail gun ${gun.name}'s cover is ${i === 0 ? "none" : `[${guns[i - 1].name}]`}: ` +
          "a rail's guns lock in front first");
      }
      if (gun.width !== guns[0].width || gun.height !== guns[0].height) fail(`rail gun ${gun.name}'s size differs`);
    });
    const indices = guns.map((gun) => gun.index).sort((a, b) => a - b);
    if (indices.some((index, i) => index !== indices[0] + i) || indices[0] === 0) {
      fail(`the ${sideName} rail's guns are not consecutive modules after the first`);
    }
    const cannonFirst = dir > 0 ? cannon.x : cannon.x + cannon.width - 1;
    const cannonLast = dir > 0 ? cannon.x + cannon.width - 1 : cannon.x;
    const frontAt = (k) => nose + dir * k * pitch;
    if (dir * (frontAt(positions - 1) - cannonFirst) >= 0) {
      fail(`the ${sideName} rail reaches its cannon before its last slide (front ${frontAt(positions - 1)})`);
    }
    if (dir * (frontAt(positions) - cannonLast) < 0) {
      fail(`the ${sideName} rail's last slide leaves part of its cannon uncovered (front ${frontAt(positions)})`);
    }
    if (foot !== null) {
      const bumperLast = bumper + dir * positions * pitch;
      if (dir * (bumperLast - cannonFirst) >= 0) fail(`the ${sideName} rail's bumper reaches its cannon (${bumperLast}): the foot covers it`);
      if (foot.row !== cannon.row + cannon.height - 1) fail(`the ${sideName} rail's foot is not in its cannon's armour row`);
      for (let k = 0; k <= foot.length; k += 1) {
        if (owner.has(foot.row * BOSS_BAND_COLUMNS + bumper + dir * k)) fail(`the ${sideName} rail's foot meets a module`);
      }
    }
    // The cells a slide shifts: every gun at every position, and at the last
    // the screen's edge (the rail runs off the screen).
    const outer = dir > 0 ? Math.min(...guns.map((g) => g.x)) : Math.max(...guns.map((g) => g.x + g.width - 1));
    const edge = dir > 0 ? BOSS_RAIL_SCREEN.left : BOSS_RAIL_SCREEN.right;
    const window = Math.max(dir * (nose - outer) + 1, dir * (frontAt(positions) - edge) + 1);
    for (let r = rowFirst; r <= rowLast; r += 1) {
      if (owner.has(r * BOSS_BAND_COLUMNS + bumper)) fail(`the ${sideName} rail's front (${bumper}, ${r}) is a module's cell`);
    }
    return { name: sideName, dir, nose, bumper, cannon, guns, window, firstModule: indices[0], frontAt };
  });
  if (sides[0].guns.length !== sides[1].guns.length) fail("the two rails carry the same number of guns");
  // One window for both sides (the block's code shifts one count of
  // columns): the wider side's - the narrower side's extra columns are its
  // girder, shifted onto girder.
  const window = Math.max(...sides.map((side) => side.window));
  for (const side of sides) {
    side.window = window;
    const windowOuter = side.nose - side.dir * (window - 1);
    // No slide reaches a module that is not the rail's or its cannon.
    const reach = [Math.min(side.frontAt(positions), windowOuter + side.dir * positions * pitch),
      Math.max(side.frontAt(positions), windowOuter + side.dir * positions * pitch)];
    for (const module of modules) {
      if (side.guns.includes(module) || module === side.cannon) continue;
      const rowsMeet = module.row <= rowsMoved && module.row + module.height - 1 >= rowFirst;
      const columnsMeet = module.x <= reach[1] && module.x + module.width - 1 >= reach[0];
      if (rowsMeet && columnsMeet) fail(`the ${side.name} rail's slides reach module ${module.name}`);
    }
    delete side.frontAt;
  }
  for (const side of sides) {
    const outer = side.nose - side.dir * (side.window - 1);
    if (outer < 0 || outer > BOSS_BAND_COLUMNS - 1) fail(`the ${side.name} rail's window leaves the band`);
  }
  return { framesPerStep, delayFrames, pulseFrames, pitch, positions, rowFirst, foot, sides };
}
// The hangar: its doors (armour) launch the escort - their flash cueFrames
// before each escort is armed - and stop it when they fall; the core.
function resolveBossHangar(source, modules, escortAfter) {
  if (source === undefined || source === null) return null;
  const byName = new Map(modules.map((module) => [module.name, module]));
  const doors = byName.get(source.doors);
  const core = byName.get(source.core);
  if (doors === undefined || doors.kind !== BOSS_KIND.armour) fail("hangar.doors names the armour module of the doors");
  if (core === undefined || core.kind === BOSS_KIND.armour) fail("hangar.core names a weapon module");
  if ((core.coverMask & (1 << doors.index)) === 0) fail("the hangar's doors cover its core");
  if (escortAfter === 0) fail("a hangar launches an escort: the region needs its escort block");
  const cueFrames = integerIn(source.cueFrames, 2, 127, "hangar.cueFrames");
  // S5-5 Phase B (the owner's readability rule of 2026-10-15): the doors look
  // locked until they open - an open look of their own (open.png) - and the
  // moment they open sounds for unlockFrames frames (with their flash).
  const unlockFrames = integerIn(source.unlockFrames, 2, 127, "hangar.unlockFrames");
  // S5-5 ("B - the window": no refuge in reach of the core): a volley's three
  // shots (columns centre - 1 .. centre + 1) meet every player position that
  // shoots columns centre .. centre + 2, and the left one of the two that
  // shoot centre - 1 not (a pulse shot hits x in s - 7 .. s + 1, a player's
  // shot leaves x + 8). A core wider than one cell has columns left of its
  // centre: the block armours the one column a core of up to three has there
  // once the doors fall (the jamb) - wider, its reach would outrun its volley.
  const centre = core.x + (core.width >> 1);
  if (centre - core.x > 1) fail(`the hangar's core ${core.name} is ${core.width} cells: at most three (its volley's reach)`);
  const jamb = centre > core.x ? core.x : null;
  return { doors, core, cueFrames, unlockFrames, jamb };
}

// ---------------------------------------------------------------------------
// The conversion
// ---------------------------------------------------------------------------

// COLPF0 belongs to friendly in-band shots. Convert selector 1 in hostile
// glyphs to the row's trim (COLPF1), preserving their masks and bank bits.
function bossTrimRow(byte) {
  const highlights = byte & ~(byte >> 1) & 0x55;
  return byte ^ (highlights | (highlights << 1));
}

export function compileBossRegion(draft, { themeImage = null, shotGlyphs = draft.shotGlyphs ?? null,
  hostileShotGlyphs = draft.hostileShotGlyphs ?? null, shotColour = draft.shotColour ?? 0x9e } = {}) {
  const { layout, images } = draft;
  if (layout?.formatVersion !== BOSS_FORMAT_VERSION) {
    fail(`unsupported formatVersion ${JSON.stringify(layout?.formatVersion)} (expected ${BOSS_FORMAT_VERSION})`);
  }
  for (const name of BOSS_DRAFT_FILES) {
    const image = images?.[name];
    const expected = name === "extras" ? BOSS_EXTRAS_IMAGE : BOSS_BAND_IMAGE;
    if (!image || image.width !== expected.width || image.height !== expected.height) {
      fail(`${name}.png must be ${expected.width} x ${expected.height} px`);
    }
  }
  const style = integerIn(layout.style, 1, 2, "style");
  const palette = layout.palette ?? {};
  const paletteBytes = ["colpf0", "colpf1", "colpf2", "colpf3"].map((key) =>
    integerIn(palette[key], 0, 255, `palette.${key}`));
  paletteBytes[0] = integerIn(shotColour, 0, 255, "shotColour");
  // S4b.5 (owner decision of 2026-10-07): the band never flashes, so a region
  // carries no flash step; an old palette.flashLuma is refused, not ignored.
  if (palette.flashLuma !== undefined) fail("palette.flashLuma: the band flash was removed (S4b.5)");
  const motion = layout.motion ?? {};
  // fix/r4-immobile (the owner's smoke of the Void Citadel): 0 frames per
  // colour clock is a band that never drifts - the install leaves boss_dir 0
  // (src/hybrid/boss.s); its start must then lie strictly inside the travel,
  // where boss_motion never turns.
  const framesPerStep = integerIn(motion.framesPerColourClock, 0, 255, "motion.framesPerColourClock");
  const travel = integerIn(motion.travelColourClocks, 1, 63, "motion.travelColourClocks");
  const start = framesPerStep === 0
    ? integerIn(motion.startColourClock, 1, travel - 1, "motion.startColourClock (a still band)")
    : integerIn(motion.startColourClock, 0, travel, "motion.startColourClock");
  const shakeFrames = integerIn(motion.shakeFrames, 0, 255, "motion.shakeFrames");
  const shakeAmplitude = integerIn(motion.shakeAmplitude, 0, 3, "motion.shakeAmplitude");
  const chain = layout.chain ?? {};
  const chainFrames = integerIn(chain.framesBetween, 1, 255, "chain.framesBetween");
  const fire = layout.fire ?? {};
  const fireCooldown = integerIn(fire.cooldown, 1, 255, "fire.cooldown");
  // S5-2 (plan s5-boss-regions §4.2, owner answers Q3, Q6): the finale - once
  // the last armour module falls, every surviving weapon fires three-shot
  // volleys at half its reload, the countdown's floor stepped down from
  // fire.cooldown to this. 0 (the default) = no finale.
  const finaleCooldown = integerIn(fire.finaleCooldown ?? 0, 0, fireCooldown, "fire.finaleCooldown");
  // feat/boss-escort-flow (owner smoke 2026-10-10): the level's boss-sector
  // escort wave starts once afterWeapons weapon modules are destroyed, then
  // one escort every baseFrames + (RNG & jitterMask) frames until the boss
  // falls. No block, no escort: a level's escort wave then never arms.
  const escort = layout.escort ?? null;
  const escortAfter = escort === null ? 0 : integerIn(escort.afterWeapons, 1, BOSS_MAX_MODULES, "escort.afterWeapons");
  // Longer than an Interceptor's pass (232 lines at 2 a frame, 116 frames):
  // the last escort has left when the next is armed, unless it re-enters.
  const escortBase = escort === null ? 0 : integerIn(escort.baseFrames, 128, 255, "escort.baseFrames");
  const escortJitter = escort === null ? 0 : integerIn(escort.jitterMask ?? 0, 0, 63, "escort.jitterMask");
  if ((escortJitter & (escortJitter + 1)) !== 0) fail("escort.jitterMask is 0, 1, 3, 7, 15, 31 or 63");
  if (escortBase + escortJitter > 255) fail("escort.baseFrames + escort.jitterMask exceeds 255 frames");
  const capped = layout.capped ?? {};
  const cappedHp = integerIn(capped.hp, 1, BOSS_MAX_HP, "capped.hp");
  // S5-5 (the Bastion's graphics pass): a region whose emitters are all slot
  // 1 - enabled on every tier (decision 8) - never caps one, so it may leave
  // the capped plate's look out of its charset ("look": false; three codes).
  if (capped.look !== undefined && capped.look !== false) fail("capped.look is false or absent");
  const cappedLook = capped.look !== false;
  // S4b (owner decision Q11): a laser's warning and beam, frames; M8 tunes.
  const laser = layout.laser ?? {};
  if (laser.warningFrames !== undefined) {
    fail("laser.warningFrames is the level's now, per difficulty (bossDef laserWarning; owner decision D3)");
  }
  const laserBeam = integerIn(laser.beamFrames ?? 50, 1, 255, "laser.beamFrames");
  // Decision M: the girders' cells that a shot passes (the only see-through
  // hull art, decision O); every other hull cell stops a shot.
  const seeThroughSource = layout.seeThrough ?? [];
  if (!Array.isArray(seeThroughSource)) fail("seeThrough is a list of [column, row] cells");
  const seeThrough = new Set(seeThroughSource.map((cell) => {
    if (!Array.isArray(cell) || cell.length !== 2) fail("seeThrough: a cell is [column, row]");
    return integerIn(cell[1], 0, BOSS_BAND_ROWS - 1, "seeThrough row") * BOSS_BAND_COLUMNS +
      integerIn(cell[0], 0, BOSS_BAND_COLUMNS - 1, "seeThrough column");
  }));
  const nozzles = layout.nozzles ?? {};
  const nozzleFrames = integerIn(nozzles.framesPerPhase, 1, 255, "nozzles.framesPerPhase");
  // S5-5: a region with no nozzle on the band may leave the nozzles' phase
  // images out of its look tail ("phases": false, 48 B): the engine still
  // steps the two nozzle codes - unseen - from the tail's hull-stop table.
  if (nozzles.phases !== undefined && nozzles.phases !== false) fail("nozzles.phases is false or absent");
  const nozzlePhasesInTail = nozzles.phases !== false;

  const { modules, owner } = resolveModules(layout);
  const chainBlasts = integerIn(chain.blasts, modules.length, 32, "chain.blasts");

  const nozzleCells = new Map();
  for (const side of ["left", "right"]) {
    const cells = nozzles[side];
    // fix/r4-immobile: an empty list is a side with no nozzle on the band (a
    // still boss has no drive); the engine still steps the two nozzle codes'
    // glyphs, unseen.
    if (!Array.isArray(cells)) fail(`nozzles.${side} is a list of cells`);
    if (!nozzlePhasesInTail && cells.length > 0) fail(`nozzles.${side} has cells: their phases belong in the look tail`);
    for (const cell of cells) {
      if (!Array.isArray(cell) || cell.length !== 2) fail(`nozzles.${side}: a cell is [column, row]`);
      const [c, r] = [integerIn(cell[0], 0, 63, `nozzles.${side} column`),
        integerIn(cell[1], 0, 7, `nozzles.${side} row`)];
      const key = r * BOSS_BAND_COLUMNS + c;
      if (owner.has(key)) fail(`nozzle cell (${c}, ${r}) lies inside module ${owner.get(key)}`);
      if (nozzleCells.has(key)) fail(`nozzle cell (${c}, ${r}) is named twice`);
      nozzleCells.set(key, side);
    }
  }

  // S5-3: the force field's cells - no module's, no nozzle's, blank in
  // band.png (the converter draws them) - and its halves' generators.
  const field = resolveBossField(layout.field, modules, owner, nozzleCells, draft.fieldImage);
  const gravity = resolveBossGravity(layout.gravity, modules);
  const rails = resolveBossRails(layout.rails, modules, owner);
  const hangar = resolveBossHangar(layout.hangar, modules, escortAfter);
  if (rails !== null) {
    if (hangar === null || hangar.core.name !== layout.rails.core) fail("rails need the hangar, and rails.core is its core");
    // The lock: every gun behind a rail's front gun waits on the core too.
    for (const side of rails.sides) side.guns.slice(1).forEach((gun) => { gun.coverMask |= 1 << hangar.core.index; });
    // A covered cannon leaves the doors' cover (src/hybrid/boss.s rail_lock):
    // no other module's cover may name it.
    for (const side of rails.sides) {
      for (const module of modules) {
        if ((module.coverMask & (1 << side.cannon.index)) !== 0 && module !== hangar.doors) {
          fail(`module ${module.name}'s cover names rail cannon ${side.cannon.name}: only the hangar's doors may`);
        }
      }
    }
  }
  const fieldKeys = field === null ? new Set() : field.keys;

  // The staged block: one entry a distinct (intact, cracked, broken) triple.
  const stagedKeys = new Map();
  const staged = [];
  const stagedIndex = (intact, cracked, broken, what) => {
    const banks = [intact.bank, cracked.bank, broken.bank].filter((bank) => bank !== null);
    if (banks.some((bank) => bank !== banks[0])) {
      fail(`${what}: its intact, cracked and broken looks use different colour banks; ` +
        "one colour bank per cell (a stage is the same cell's code + K)");
    }
    const key = `${intact.key}|${cracked.key}|${broken.key}`;
    if (!stagedKeys.has(key)) {
      stagedKeys.set(key, staged.length);
      staged.push({ glyphs: [intact.bytes, cracked.bytes, broken.bytes] });
    }
    return { index: stagedKeys.get(key), bank: banks[0] ?? 0 };
  };
  // The plain block: one entry a distinct glyph; a blank cell is code 0.
  const plainKeys = new Map();
  const plain = [];
  const plainIndex = (cell) => {
    if (cell.blank) return null;
    if (!plainKeys.has(cell.key)) {
      plainKeys.set(cell.key, plain.length);
      plain.push(cell.bytes);
    }
    return plainKeys.get(cell.key);
  };

  // Every module cell is staged; a module whose open.png cells differ from
  // band.png has an open look (its exposed art) and band.png shows its closed
  // look until it is exposed.
  const cellRefs = new Map();      // band cell key -> { block, index, bank }
  const openLooks = new Map();     // module index -> [{ index, bank }] row-major
  for (const module of modules) {
    const cells = [];
    let differs = false;
    for (let r = module.row; r < module.row + module.height; r += 1) {
      for (let c = module.x; c < module.x + module.width; c += 1) {
        const what = `module ${module.name} cell (${c}, ${r})`;
        const band = cellOf(images.band, c, r, what);
        const open = cellOf(images.open, c, r, what);
        if (band.key !== open.key || band.bank !== open.bank) differs = true;
        cells.push({ c, r, band, open, what });
      }
    }
    if (differs && module.coverMask === 0) {
      fail(`module ${module.name} has an open look but no cover: it would be exposed from the start`);
    }
    const look = [];
    for (const { c, r, band, open, what } of cells) {
      const intact = differs ? open : band;
      const cracked = cellOf(images.cracked, c, r, what);
      const broken = cellOf(images.broken, c, r, what);
      let ref;
      const lens = r === module.row + bossLensRow(module) && c === module.x + (module.width >> 1);
      const centre = r === module.row + (module.height >> 1) && c === module.x + (module.width >> 1);
      // feat/boss-art (the owner's look at 854d4d7: a cannon's damage on the
      // whole cannon): a bay's armour row is never staged - open, it is empty
      // (code 0: the shots and the beam pass), so "stages": true stages the
      // cannon's rows only.
      const armourRow = module.bay === true && r >= module.row + module.cavityRows;
      if ((module.stages === true && !armourRow) || (module.stages === "lens" && lens) ||
        (module.stages === "centre" && centre)) {
        ref = stagedIndex(intact, cracked, broken, what);
      } else {
        // E3: no stages - the cracked and broken drafts show the intact look.
        if (cracked.key !== intact.key || broken.key !== intact.key) {
          fail(`${what}: module ${module.name} has no damage stages on this cell ` +
            `("stages": ${JSON.stringify(module.stages)}); cracked.png and broken.png draw its intact look`);
        }
        ref = intact.blank ? null : { block: "plain", index: plainIndex(intact), bank: intact.bank ?? 0 };
      }
      if (differs) {
        look.push(ref ?? { block: "plain", index: null, bank: 0 });
        const closed = plainIndex(band);
        cellRefs.set(r * BOSS_BAND_COLUMNS + c, closed === null ? null
          : { block: "plain", index: closed, bank: band.bank ?? 0 });
      } else {
        cellRefs.set(r * BOSS_BAND_COLUMNS + c, ref === null || ref.block === "plain" ? ref
          : { block: "staged", ...ref });
      }
    }
    if (differs) openLooks.set(module.index, look);
  }
  // S5-5 Phase B (the owner's readability rule of 2026-10-15): the hangar's
  // doors look different while locked (band.png) and once open (open.png).
  if (hangar !== null && !openLooks.has(hangar.doors.index)) {
    fail(`the hangar's doors ${hangar.doors.name} have no open look: open.png draws them unlocked, band.png locked`);
  }

  // extras.png: the bays, the spark, the capped plate, the nozzles, the blasts.
  const extra = (index, what) => cellOf(images.extras, index, 0, `extras ${what}`);
  if (!cappedLook && modules.some((module) => module.kind === BOSS_KIND.emitter && module.slot !== 1)) {
    fail("capped.look is false, but an emitter of slot 2-4 is capped on the tiers that do not enable it");
  }
  const cappedRef = !cappedLook ? null : stagedIndex(extra(BOSS_EXTRAS.capped, "capped"),
    extra(BOSS_EXTRAS.capped + 1, "capped cracked"), extra(BOSS_EXTRAS.capped + 2, "capped broken"),
    "the capped emitter plate");
  const plainRef = (cell) => ({ index: plainIndex(cell), bank: cell.bank ?? 0 });
  const cavityRef = plainRef(extra(BOSS_EXTRAS.cavity, "cavity"));
  const sparkRef = plainRef(extra(BOSS_EXTRAS.spark, "spark"));
  const deflectRef = plainRef(extra(BOSS_EXTRAS.deflect, "deflection"));
  const muzzleRef = plainRef(extra(BOSS_EXTRAS.muzzle, "muzzle flash"));
  // E2: the warning's heat - the emitter's own two lens glyphs, never a hit's.
  let heatRefs = [sparkRef, muzzleRef];
  if (draft.emitterHeat !== undefined) {
    const hits = ["spark", "deflect", "muzzle"].map((what) => extra(BOSS_EXTRAS[what], what).key);
    heatRefs = draft.emitterHeat.map((image, i) => {
      const cell = cellOf(image, 0, 0, `the emitter's heat ${"AB"[i]}`);
      if (cell.blank) fail(`the emitter's heat ${"AB"[i]} is blank; the warning heats the lens`);
      if (hits.includes(cell.key)) {
        fail(`the emitter's heat ${"AB"[i]} is a hit's glyph (spark, deflection or muzzle flash); ` +
          "the warning heats the lens with the emitter's own glyphs (owner decision E2)");
      }
      return plainRef(cell);
    });
  }
  const blastRefs = [0, 1].map((i) => plainRef(extra(BOSS_EXTRAS.blast + i, "blast")));
  const nozzlePhases = ["nozzleLeft", "nozzleRight"].map((side) =>
    Array.from({ length: BOSS_NOZZLE_PHASES }, (_, phase) =>
      extra(BOSS_EXTRAS[side] + phase, `${side} phase ${phase}`)));
  // The two nozzle codes are their own (S4a-ii rewrites their bytes every
  // phase): never shared with another glyph.
  const nozzleBanks = nozzlePhases.map((phases, side) => {
    const banks = phases.map((cell) => cell.bank).filter((bank) => bank !== null);
    if (banks.some((bank) => bank !== banks[0])) {
      fail(`the ${side === 0 ? "left" : "right"} nozzle's phases use different colour banks`);
    }
    return banks[0] ?? 0;
  });

  // Every other band cell is plain; a nozzle cell shows its side's phase 0.
  for (let r = 0; r < BOSS_BAND_ROWS; r += 1) {
    for (let c = 0; c < BOSS_BAND_COLUMNS; c += 1) {
      const key = r * BOSS_BAND_COLUMNS + c;
      if (cellRefs.has(key)) continue;
      const cell = cellOf(images.band, c, r, `band cell (${c}, ${r})`);
      if (fieldKeys.has(key)) {
        if (!cell.blank) fail(`band cell (${c}, ${r}) is a field cell: leave it blank (the converter draws the field)`);
        cellRefs.set(key, { block: "plain", index: plainIndex(field.phases[0]), bank: field.phases[0].bank ?? 0 });
        continue;
      }
      if (nozzleCells.has(key)) {
        const side = nozzleCells.get(key) === "left" ? 0 : 1;
        if (cell.key !== nozzlePhases[side][0].key) {
          fail(`band cell (${c}, ${r}) is a ${nozzleCells.get(key)} nozzle cell: draw that ` +
            "nozzle's phase 0 (extras.png) there");
        }
        cellRefs.set(key, { block: "nozzle", index: side, bank: nozzleBanks[side] });
        continue;
      }
      const index = plainIndex(cell);
      cellRefs.set(key, index === null ? null : { block: "plain", index, bank: cell.bank ?? 0 });
    }
  }

  // Codes: 0-6 the divider, then the staged block (K x 3), the plain block,
  // the two nozzle codes. S5-5 (the owner's look at 3b5a8ea: the codes for
  // the art): a region whose band draws no nozzle and whose look tail holds
  // no phase images (nozzles.phases false) keeps its two nozzle codes out of
  // the charset's run - the last two codes of the charset area, never drawn,
  // their glyphs only written (unseen) by the engine's nozzle step.
  const K = staged.length;
  const plainBase = BOSS_FIRST_CODE + 3 * K;
  const nozzlesInRun = nozzlePhasesInTail;
  const nozzleBase = nozzlesInRun ? plainBase + plain.length : BOSS_MAX_CODES - 2;
  const shotCode = nozzlesInRun ? nozzleBase + 2 : plainBase + plain.length;
  const hostileShotCode = shotCode + BOSS_SHOT_CODES;
  let codeCount = hostileShotCode + BOSS_HOSTILE_SHOT_CODES;
  if (codeCount > (nozzlesInRun ? BOSS_MAX_CODES : nozzleBase)) {
    fail(`the region needs ${codeCount} codes (${K} staged x 3, ${plain.length} plain, 2 nozzles, ` +
      `${BOSS_SHOT_CODES + BOSS_HOSTILE_SHOT_CODES} shots, ${BOSS_DIVIDER_CODES} divider); ` +
      `ANTIC 4 has ${BOSS_MAX_CODES}`);
  }
  const codeOf = (ref) => {
    if (ref === null) return 0;
    const base = ref.block === "staged" ? BOSS_FIRST_CODE + ref.index
      : ref.block === "plain" ? plainBase + ref.index : nozzleBase + ref.index;
    return base | (ref.bank ? 0x80 : 0);
  };
  const stagedCode = (ref) => (BOSS_FIRST_CODE + ref.index) | (ref.bank ? 0x80 : 0);
  const plainCode = (ref) => ref.index === null ? 0 : (plainBase + ref.index) | (ref.bank ? 0x80 : 0);
  {
    // fix/boss-polish (b3): the hit flash toggles bit 7 of a live module's cells
    // and toggles it back (src/hybrid/boss.s): a shot drawn in one of them
    // would be toggled too and come back wrong after the shot had moved on.
    // A player's shot stops under its column's front module, which the
    // front-first order makes the lowest; a gun's shot falls down its fire
    // column, so every module under the gun there must cover it (it is dead
    // before the gun can fire).
    for (const module of modules) {
      if (module.kind !== BOSS_KIND.pulse && module.kind !== BOSS_KIND.salvo) continue;
      const centre = module.x + (module.width >> 1);
      for (const other of modules) {
        if (other === module || (module.coverMask & (1 << other.index)) !== 0) continue;
        const below = other.row + other.height > module.row + module.height;
        const inColumn = [centre, centre + 1].some((c) => c >= other.x && c < other.x + other.width);
        if (below && inColumn) {
          fail(`module ${other.name} stands under ${module.name}'s fire column without covering it: ` +
            "a shot there would pass through a module the hit flash toggles");
        }
      }
    }
  }
  let glyphs = new Uint8Array(codeCount * 8);
  staged.forEach(({ glyphs: [intact, cracked, broken] }, i) => {
    glyphs.set(intact, (BOSS_FIRST_CODE + i) * 8);
    glyphs.set(cracked, (BOSS_FIRST_CODE + K + i) * 8);
    glyphs.set(broken, (BOSS_FIRST_CODE + 2 * K + i) * 8);
  });
  plain.forEach((bytes, i) => glyphs.set(bytes, (plainBase + i) * 8));
  if (nozzlesInRun) nozzlePhases.forEach((phases, side) => glyphs.set(phases[0].bytes, (nozzleBase + side) * 8));
  // The in-band player shot uses COLPF0, assigned to the friendly shot hue.
  if (shotGlyphs !== null) {
    if (shotGlyphs.length !== BOSS_SHOT_CODES || shotGlyphs.some((rows) => rows?.length !== 8)) {
      fail(`the shot glyphs are ${BOSS_SHOT_CODES} glyphs of 8 rows`);
    }
    shotGlyphs.forEach((rows, i) => glyphs.set(rows.map((row) => row & 0x55), (shotCode + i) * 8));
  }
  // QA1: the boss's pulse shot in the band, as the pool draws it (COLPF0
  // head, COLPF1 tail: the band's own two colours there).
  if (hostileShotGlyphs !== null) {
    if (hostileShotGlyphs.length !== BOSS_HOSTILE_SHOT_CODES || hostileShotGlyphs.some((rows) => rows?.length !== 8)) {
      fail(`the hostile shot glyphs are ${BOSS_HOSTILE_SHOT_CODES} glyphs of 8 rows`);
    }
    hostileShotGlyphs.forEach((rows, i) => glyphs.set(rows, (hostileShotCode + i) * 8));
  }

  // Siege Spine variant B: append immutable glyphs without renumbering any
  // live art, animation or shot code. These looks never enter collision data.
  const generatorLinks = [];
  if (layout.generatorLink !== undefined) {
    const rows = layout.generatorLink.right;
    if (field === null || !Array.isArray(rows) || rows.length !== 24 ||
        rows.some((row) => typeof row !== "string" || !/^[.GPB]{12}$/.test(row))) {
      fail("generatorLink requires a field and 12x24 .GPB pixels");
    }
    const bytes = [...glyphs];
    const values = { ".": 0, G: 1, P: 2, B: 3 };
    const shapes = new Map([["0,0,0,0,0,0,0,0", 0]]);
    for (const name of ["gen-r", "gen-l"]) {
      const moduleIndex = modules.findIndex((m) => m.name === name);
      const module = modules[moduleIndex];
      if (!module || module.width !== 3 || module.height !== 3 ||
          !field.halves.some((h) => h.generators.length === 1 && h.generators[0] === name)) {
        fail(`generatorLink ${name} must be a 3x3 sole field generator`);
      }
      const picture = name === "gen-r" ? rows : rows.map((row) => [...row].reverse().join(""));
      const codes = [];
      const before = bytes.length;
      for (let y = 0; y < 24; y += 8) for (let x = 0; x < 12; x += 4) {
        const shape = picture.slice(y, y + 8).map((row) => [...row.slice(x, x + 4)]
          .reduce((byte, pixel) => (byte << 2) | values[pixel], 0));
        const key = shape.join(",");
        if (!shapes.has(key)) {
          shapes.set(key, bytes.length / 8);
          bytes.push(...shape);
        }
        codes.push(shapes.get(key));
      }
      generatorLinks.push({ name, module: moduleIndex, codes, glyphBytes: bytes.length - before });
    }
    codeCount = bytes.length / 8;
    if (codeCount > BOSS_MAX_CODES) fail(`generatorLink needs ${codeCount} of ${BOSS_MAX_CODES} codes`);
    glyphs = Uint8Array.from(bytes);
  }

  const bandRows = Array.from({ length: BOSS_BAND_ROWS }, (_, r) =>
    Array.from({ length: BOSS_BAND_COLUMNS }, (_, c) => codeOf(cellRefs.get(r * BOSS_BAND_COLUMNS + c))));
  // feat/boss-r1-twin-lasers (owner smoke of 2026-10-13): the display list
  // shows the band down to its last row holding a cell (src/hybrid/boss.s
  // boss_band_measure, at the install); the rows under it are the ring's, in
  // the playfield's charset and colours. Nothing the fight draws may lie
  // there: every module (its looks, stages, flash and blasts stay inside it)
  // and the field must end on a shown row.
  const bandShownRows = bossBandShownRows(bandRows);
  for (const module of modules) {
    if (module.row + module.height > bandShownRows) {
      fail(`module ${module.name} reaches band row ${module.row + module.height - 1}, under the band's ` +
        `last row holding a cell (${bandShownRows - 1}): the list would not show it`);
    }
  }
  if (field !== null && field.row >= bandShownRows) fail(`the field's row ${field.row} is not a shown band row`);

  // The look tail, after the last glyph: the open looks, then the nozzles'
  // six phase images.
  const tail = [];
  const openOffsets = new Array(BOSS_MAX_MODULES).fill(BOSS_NO_LOOK);
  // S5-5: in a region that asks for it ("shareOpenLooks": true), two modules
  // with the same open look (region 2's two cannons) share its bytes.
  if (layout.shareOpenLooks !== undefined && layout.shareOpenLooks !== true) fail("shareOpenLooks is true or absent");
  const lookOffsets = new Map();
  for (const [index, look] of openLooks) {
    const bytes = look.map((ref) => (ref.block === "plain" ? plainCode(ref) : stagedCode(ref)));
    const key = layout.shareOpenLooks === true ? bytes.join(",") : `module ${index}`;
    if (!lookOffsets.has(key)) {
      lookOffsets.set(key, tail.length);
      tail.push(...bytes);
    }
    openOffsets[index] = lookOffsets.get(key);
  }
  // feat/boss-order-scale (decision AX 5): a rail with a foot covers its
  // cannon with the foot alone - the cannon's covered look, drawn when the
  // last slide covers it (boss.s rail_cover): its closed cells above, in its
  // armour row the foot cells the last slide brings there.
  const coveredOffsets = [];
  if (rails !== null && rails.foot !== null) {
    for (const side of rails.sides) {
      const { cannon } = side;
      const shift = side.dir * rails.positions * rails.pitch;
      const bytes = [];
      for (let r = cannon.row; r < cannon.row + cannon.height; r += 1) {
        for (let c = cannon.x; c < cannon.x + cannon.width; c += 1) {
          bytes.push(r === rails.foot.row ? bandRows[r][c - shift] : bandRows[r][c]);
        }
      }
      // One look for both cannons when their bytes agree (region 2's: one
      // symmetric foot glyph) - the block's bytes.
      const same = coveredOffsets.findIndex((offset) => tail.slice(offset, offset + bytes.length).join() === bytes.join());
      if (same >= 0) { coveredOffsets.push(coveredOffsets[same]); continue; }
      coveredOffsets.push(tail.length);
      tail.push(...bytes);
    }
  }
  let nozzleTailOffset = tail.length;
  if (nozzlePhasesInTail) for (const phases of nozzlePhases) for (const phase of phases) tail.push(...phase.bytes);
  // Keep the glyph numbering and all occupied cells fixed. Remap only the
  // published pixels, including looks uploaded after the initial install.
  for (let code = BOSS_FIRST_CODE; code < codeCount; code += 1) {
    if (code >= shotCode && code < shotCode + BOSS_SHOT_CODES) continue;
    const start = code * 8;
    glyphs.set(glyphs.subarray(start, start + 8).map(bossTrimRow), start);
  }
  if (nozzlePhasesInTail) {
    for (let i = nozzleTailOffset; i < tail.length; i += 1) tail[i] = bossTrimRow(tail[i]);
  }
  // Decisions M and O: per column the row a shot stops on when no module
  // stands in it - the lowest non-blank cell that is no module's and not a
  // girder's see-through cell - packed a nibble a column (the row + 1; 0 =
  // none: the column is open sky).
  for (const key of seeThrough) {
    const [c, r] = [key % BOSS_BAND_COLUMNS, Math.floor(key / BOSS_BAND_COLUMNS)];
    if (bandRows[r][c] === 0 || owner.has(key)) fail(`seeThrough cell (${c}, ${r}) is no hull art`);
  }
  // Decision O (supersedes M1): nothing but a module, or nothing, stands
  // between a weapon and the band's bottom - a shot meets a column's front
  // module first, so hull art drawn under a weapon would be see-through.
  for (const module of modules.filter((m) => m.kind !== BOSS_KIND.armour)) {
    for (let c = module.x; c < module.x + module.width; c += 1) {
      for (let r = module.row + module.height; r < BOSS_BAND_ROWS; r += 1) {
        const key = r * BOSS_BAND_COLUMNS + c;
        if (bandRows[r][c] !== 0 && !owner.has(key) && !fieldKeys.has(key)) {
          fail(`hull art at (${c}, ${r}) below module ${module.name}: every weapon hangs in its own ` +
            "recess with nothing drawn under it (decision O)");
        }
      }
    }
  }
  const hullStop = Array.from({ length: BOSS_BAND_COLUMNS }, (_, c) => {
    for (let r = BOSS_BAND_ROWS - 1; r >= 0; r -= 1) {
      const key = r * BOSS_BAND_COLUMNS + c;
      if (bandRows[r][c] !== 0 && !owner.has(key) && !seeThrough.has(key) && !fieldKeys.has(key)) return r;
    }
    return null;
  });
  // S5-5: a rail's front gun always falls in its front-gun slot (the guns
  // behind it lock in there); the controller's rebuild of its columns then
  // reads this stop - under the rail's last row: the dead gun's socket stays
  // solid, as its cavity glyphs show it (src/hybrid/boss.s BOSS_RAIL).
  // feat/boss-order-scale (the owner's look of 2026-10-17): under the wreck's
  // last row - its cavityRows; the rows under it are background, so a shot
  // stops where the wreck is drawn (a full-height cavity: the rail's last row,
  // as before).
  if (rails !== null) {
    for (const side of rails.sides) {
      const gun = side.guns[0];
      for (let c = gun.x; c < gun.x + gun.width; c += 1) {
        if (hullStop[c] === null) fail(`rail gun ${gun.name}'s column ${c} has no hull above it (the girder)`);
        hullStop[c] = rails.rowFirst + BOSS_RAIL_ROWS - 1 - (gun.height - gun.cavityRows);
      }
    }
  }
  // The same for a bay's cannon whose wreck is shorter than the cannon (its
  // wreckRows): once it falls, a shot in its columns stops under the wreck,
  // not on the hull above it.
  for (const module of modules.filter((m) => m.wreckRows < m.cavityRows)) {
    for (let c = module.x; c < module.x + module.width; c += 1) {
      if (hullStop[c] === null || hullStop[c] >= module.row) {
        fail(`module ${module.name}'s column ${c} has no hull above its wreck`);
      }
      hullStop[c] = module.row + module.wreckRows - 1;
    }
  }
  const hullStopTailOffset = tail.length;
  if (!nozzlePhasesInTail) nozzleTailOffset = hullStopTailOffset;
  for (let c = 0; c < BOSS_BAND_COLUMNS; c += 2) {
    const nibble = (row) => (row === null ? 0 : row + 1);
    tail.push(nibble(hullStop[c]) | (nibble(hullStop[c + 1]) << 4));
  }
  for (const link of generatorLinks) {
    link.lookOffset = tail.length;
    tail.push(...link.codes);
  }
  // E4 (b): the charset alone fills the charset area; the look tail is the
  // region block's (slot F, S5-1).
  if (glyphs.length > BOSS_CHARSET_BYTES) {
    fail(`the charset (${glyphs.length} B) exceeds ${BOSS_CHARSET_BYTES} B`);
  }
  if (tail.length > BOSS_LOOK_TAIL_MAX_BYTES) {
    fail(`the look tail is ${tail.length} B; owner decision E4 gives it ${BOSS_LOOK_TAIL_MAX_BYTES} B ` +
      "(the region block)");
  }
  const lookTailAddress = BOSS_LOOK_TAIL_ADDRESS;
  const charsetBytes = glyphs.length;
  const charsetSectors = Math.ceil(charsetBytes / 128);
  const charsetRun = new Uint8Array(charsetSectors * 128);
  charsetRun.set(glyphs, 0);
  // The divider's codes are the install's to copy: zero in the run.
  charsetRun.fill(0, 0, BOSS_DIVIDER_CODES * 8);
  // feat/boss-art (the owner's variant B): the per-row palette rides in the
  // divider's bytes, which the run carried as zeros; boss_rows_prepare reads
  // it before the install copies the divider over it.
  const rowPalette = bossRowPalette(layout, paletteBytes, bandShownRows);
  charsetRun.set(rowPalette.bytes, 0);

  // A column with a hull stop absorbs a shot once no module covers it
  // (decisions M and O: every hull cell but a girder's see-through one).
  const armourBits = new Uint8Array(8);
  for (let c = 0; c < BOSS_BAND_COLUMNS; c += 1) {
    if (hullStop[c] !== null) armourBits[c >> 3] |= 1 << (c & 7);
  }

  const tables = new Uint8Array(BOSS_TABLES_BYTES);
  tables.set(rowPalette.rows[0], BOSS_TABLE.palette);
  tables[BOSS_TABLE.framesPerStep] = framesPerStep;
  tables[BOSS_TABLE.travel] = travel;
  tables[BOSS_TABLE.start] = start;
  tables[BOSS_TABLE.shakeFrames] = shakeFrames;
  tables[BOSS_TABLE.shakeAmplitude] = shakeAmplitude;
  tables[BOSS_TABLE.chainBlasts] = chainBlasts;
  tables[BOSS_TABLE.chainFrames] = chainFrames;
  tables[BOSS_TABLE.moduleCount] = modules.length;
  tables[BOSS_TABLE.stageStep] = K;
  tables[BOSS_TABLE.cavity] = plainCode(cavityRef);
  tables[BOSS_TABLE.shotCode] = shotCode;
  tables[BOSS_TABLE.hullStop] = hullStopTailOffset;
  tables[BOSS_TABLE.cappedCode] = cappedRef === null ? 0 : stagedCode(cappedRef);
  const [cappedCracked, cappedBroken] = bossThresholds(cappedHp);
  tables[BOSS_TABLE.cappedHp] = cappedHp;
  tables[BOSS_TABLE.cappedCracked] = cappedCracked;
  tables[BOSS_TABLE.cappedBroken] = cappedBroken;
  tables[BOSS_TABLE.fireCooldown] = fireCooldown;
  tables[BOSS_TABLE.finaleCooldown] = finaleCooldown;
  tables[BOSS_TABLE.escortAfter] = escortAfter;
  tables[BOSS_TABLE.escortBase] = escortBase;
  tables[BOSS_TABLE.escortJitter] = escortJitter;
  tables[BOSS_TABLE.nozzleFrames] = nozzleFrames;
  tables[BOSS_TABLE.nozzleLeftCode] = nozzleBase | (nozzleBanks[0] ? 0x80 : 0);
  tables[BOSS_TABLE.nozzleRightCode] = (nozzleBase + 1) | (nozzleBanks[1] ? 0x80 : 0);
  tables[BOSS_TABLE.blastA] = plainCode(blastRefs[0]);
  tables[BOSS_TABLE.blastB] = plainCode(blastRefs[1]);
  tables[BOSS_TABLE.lookTail] = lookTailAddress & 0xff;
  tables[BOSS_TABLE.lookTail + 1] = lookTailAddress >> 8;
  tables.set(armourBits, BOSS_TABLE.armour);
  tables.set(openOffsets, BOSS_TABLE.open);
  modules.forEach((module) => {
    const [hpCracked, hpBroken] = module.stages !== false ? bossThresholds(module.hp) : [0, 0];
    const record = new Uint8Array(BOSS_MODULE_BYTES);
    record[BOSS_MODULE.x] = module.x;
    record[BOSS_MODULE.row] = module.row;
    record[BOSS_MODULE.width] = module.width;
    record[BOSS_MODULE.height] = module.height | (module.wreckRows << 4);
    record[BOSS_MODULE.hp] = module.hp;
    record[BOSS_MODULE.hpCracked] = hpCracked;
    record[BOSS_MODULE.hpBroken] = hpBroken;
    record[BOSS_MODULE.kind] = module.kind | (module.slot << 4);
    record[BOSS_MODULE.score] = module.score;
    record[BOSS_MODULE.coverLo] = module.coverMask & 0xff;
    record[BOSS_MODULE.coverHi] = module.coverMask >> 8;
    record[BOSS_MODULE.reload] = module.reload;
    tables.set(record, BOSS_TABLE.modules + module.index * BOSS_MODULE_BYTES);
  });
  tables[BOSS_TABLE.nozzlePhases] = nozzleTailOffset;
  tables[BOSS_TABLE.spark] = plainCode(sparkRef);
  tables[BOSS_TABLE.deflect] = plainCode(deflectRef);
  tables[BOSS_TABLE.muzzle] = plainCode(muzzleRef);
  tables[BOSS_TABLE.laserBeam] = laserBeam;
  tables[BOSS_TABLE.laserHeatA] = plainCode(heatRefs[0]);
  tables[BOSS_TABLE.laserHeatB] = plainCode(heatRefs[1]);
  tables[BOSS_TABLE.plainBase] = plainBase;

  const theme = new Uint8Array(BOSS_THEME_CAPACITY);
  if (themeImage !== null) {
    if (themeImage.length > BOSS_THEME_CAPACITY) {
      fail(`the boss theme is ${themeImage.length} B; its run holds ${BOSS_THEME_CAPACITY}`);
    }
    theme.set(themeImage, 0);
  }
  if ((themeImage?.length ?? 0) > BOSS_ENTRY_COLD_OFFSET) {
    fail(`the boss theme is ${themeImage.length} B; the entry's cold code starts at ${BOSS_ENTRY_COLD_OFFSET}`);
  }
  if (BOSS_BANNER_SPEC_OFFSET + BOSS_BANNER_SPEC_BYTES !== BOSS_THEME_CAPACITY) {
    fail("the banner run's spec must end the theme run");
  }
  const bandA = new Uint8Array(BOSS_BAND_A_SECTORS * 128);
  bandRows.slice(0, BOSS_BAND_A_ROWS).forEach((row, index) => bandA.set(row, index * BOSS_BAND_COLUMNS));
  const bandB = new Uint8Array(BOSS_BAND_B_SECTORS * 128);
  bandRows.slice(BOSS_BAND_A_ROWS).forEach((row, index) => bandB.set(row, index * BOSS_BAND_COLUMNS));
  bandB.set(tables, BOSS_TABLES_ADDRESS - BOSS_BAND_B_ADDRESS);

  return Object.freeze({
    name: layout.name,
    style,
    stageStep: K,
    stagedBase: BOSS_FIRST_CODE,
    plainBase,
    nozzleBase,
    shotCode,
    hostileShotCode,
    codeCount,
    laser: { beamFrames: laserBeam },
    // feat/boss-r1-twin-lasers: the twin cannons' names (slot 1's two
    // emitters, one laser between them), or null.
    twin: (() => {
      const pair = modules.filter((module) => module.kind === BOSS_KIND.emitter && module.slot === 1);
      return pair.length === 2 ? pair.map((module) => module.name) : null;
    })(),
    fire: { cooldown: fireCooldown, finaleCooldown },
    escort: { afterWeapons: escortAfter, baseFrames: escortBase, jitterMask: escortJitter },
    seeThrough: [...seeThrough].map((key) => [key % BOSS_BAND_COLUMNS, Math.floor(key / BOSS_BAND_COLUMNS)]),
    hullStop,
    glyphs,
    generatorLinks,
    lookTail: Uint8Array.from(tail),
    lookTailAddress,
    charsetBytes,
    bandRows,
    bandShownRows,
    // feat/boss-art: per shown row its four colours ([COLPF0..3]), and the
    // rows under which the band's DLI switches (the switch mask).
    // proposed: the rows as modules.json gives them, also while "off".
    rowPalette: { rows: rowPalette.rows, switches: rowPalette.switches, mask: rowPalette.mask,
      on: rowPalette.on, proposed: rowPalette.proposed, onePalette: [...paletteBytes] },
    tables,
    openLooks: new Map([...openLooks].map(([index, look]) => [index,
      look.map((ref) => (ref.block === "plain" ? plainCode(ref) : stagedCode(ref)))])),
    capped: { code: cappedRef === null ? 0 : stagedCode(cappedRef), hp: cappedHp, cracked: cappedCracked, broken: cappedBroken },
    cavity: plainCode(cavityRef),
    spark: plainCode(sparkRef),
    deflect: plainCode(deflectRef),
    muzzle: plainCode(muzzleRef),
    heat: heatRefs.map(plainCode),
    blasts: blastRefs.map(plainCode),
    nozzle: { codes: [nozzleBase, nozzleBase + 1], phases: nozzlePhases.map((phases) => phases.map((p) => p.bytes.map(bossTrimRow))) },
    modules: modules.map((module) => ({ name: module.name, kind: module.kindName, x: module.x,
      row: module.row, width: module.width, height: module.height, hp: module.hp,
      thresholds: bossThresholds(module.hp), slot: module.slot, reload: module.reload,
      cavityRows: module.cavityRows, wreckRows: module.wreckRows, stages: module.stages, bay: module.bay,
      cover: module.coverMask, open: openLooks.has(module.index) })),
    themeBytes: themeImage === null ? 0 : themeImage.length,
    // S5-3: the force field (null without one): its row, the field code, both
    // phases' bytes, the halves with their generators' module indices (the
    // front-first order).
    // S5-4: the gravity well (null without one): its cadences, the spires',
    // the core's and the axis's module indices (the front-first order), the
    // axis's lens column (its centre: the beam's) and its laser slot.
    // S5-5: the sliding rails (null without them): the cadences, the geometry,
    // each side's guns' and cannon's module indices (front first) and its
    // front's three cell codes (the cover warning blinks them); the hangar.
    rails: rails === null ? null : {
      framesPerStep: rails.framesPerStep, delayFrames: rails.delayFrames, pulseFrames: rails.pulseFrames,
      pitch: rails.pitch, positions: rails.positions, rowFirst: rails.rowFirst,
      gunWidth: rails.sides[0].guns[0].width,
      footRow: rails.foot?.row ?? null, footLength: rails.foot?.length ?? 0,
      sides: rails.sides.map((side, i) => ({ name: side.name, dir: side.dir, nose: side.nose, bumper: side.bumper,
        window: side.window, coveredLook: coveredOffsets[i] ?? null,
        cannon: side.cannon.index, guns: side.guns.map((gun) => gun.index), firstModule: side.firstModule,
        frontSlot: [side.guns[0].x, side.guns[0].x + side.guns[0].width - 1] })),
    },
    hangar: hangar === null ? null : { doors: hangar.doors.index, core: hangar.core.index, cueFrames: hangar.cueFrames,
      unlockFrames: hangar.unlockFrames, jamb: hangar.jamb },
    gravity: gravity === null ? null : {
      framesPerStep: gravity.framesPerStep, pulseFrames: gravity.pulseFrames, waveStep: gravity.waveStep,
      spires: gravity.spires.map((module) => module.index), core: gravity.core.index,
      axis: gravity.axis.index, axisColumn: gravity.axis.x + (gravity.axis.width >> 1), axisSlot: gravity.axis.slot,
    },
    field: field === null ? null : {
      row: field.row, framesPerPhase: field.framesPerPhase,
      code: plainCode({ index: plainIndex(field.phases[0]), bank: field.phases[0].bank ?? 0 }),
      phases: field.phases.map((phase) => phase.bytes.map(bossTrimRow)),
      halves: field.halves.map((half) => ({ from: half.from, to: half.to,
        generators: half.generators.map((name) => modules.find((m) => m.name === name).index) })),
    },
    runs: Object.freeze({
      theme: { address: BOSS_STAGING_ADDRESS, sectors: BOSS_THEME_SECTORS, data: theme },
      bandA: { address: BOSS_BAND_A_ADDRESS, sectors: BOSS_BAND_A_SECTORS, data: bandA },
      bandB: { address: BOSS_BAND_B_ADDRESS, sectors: BOSS_BAND_B_SECTORS, data: bandB },
      charset: { address: BOSS_CHARSET_ADDRESS, sectors: charsetSectors, data: charsetRun },
      // S5-1: the region block, read into slot F; today the look tail alone.
      block: { address: BOSS_SLOT_F_ADDRESS, sectors: Math.ceil(tail.length / 128),
        data: Uint8Array.from({ length: Math.ceil(tail.length / 128) * 128 }, (_, i) => tail[i] ?? 0) },
    }),
  });
}

// feat/boss-r1-twin-lasers: the rows the display list shows - down to the
// last row holding a cell (row 0 always), as boss_band_measure finds them.
export function bossBandShownRows(bandRows) {
  let last = BOSS_BAND_ROWS - 1;
  while (last > 0 && bandRows[last].every((code) => code === 0)) last -= 1;
  return last + 1;
}

// feat/boss-art (the owner's variant B, docs/plans/boss-art.md §3): a palette
// per band row. modules.json's optional rowPalette gives COLPF1 and COLPF3
// for every shown row; row 0's pair replaces palette.colpf1 / colpf3 in the
// band's palette (the band DLI's phase 0 sets it), so palette alone is the
// one-palette look (variant A) and "off": true keeps the rows for a
// comparison without using them. COLPF0 and COLPF2 stay the region's in every row - the
// in-band shots' colours (the hostile pulse COLPF0 / COLPF1 edge, the
// player's shot COLPF2) - and only two stores land on a row's first line in
// time after the WSYNC (the scanline fix's measurement, plan s5-boss-regions
// §6.4.3). A DLI under row r switches to row r + 1's pair only where it
// differs. The bytes, in the charset run's divider area ($0C00): the switch
// mask (bit r: a switch under row r), the switches' count, then COLPF1 of
// each switch, then COLPF3 of each switch, in row order.
export const BOSS_ROW_SWITCHES_MAX = BOSS_BAND_ROWS - 1;
export const BOSS_ROW_PALETTE = Object.freeze({ mask: 0, count: 1, colpf1: 2, colpf3: 2 + BOSS_ROW_SWITCHES_MAX,
  bytes: 2 + 2 * BOSS_ROW_SWITCHES_MAX });
export function bossRowPalette(layout, paletteBytes, shownRows) {
  const source = layout.rowPalette;
  const rows = Array.from({ length: shownRows }, () => [...paletteBytes]);
  const bytes = new Uint8Array(BOSS_ROW_PALETTE.bytes);
  if (source === undefined || source === null) return { rows, switches: [], mask: 0, bytes, on: false, proposed: null };
  const proposed = Array.from({ length: shownRows }, () => [...paletteBytes]);
  for (const [key, index] of [["colpf1", 1], ["colpf3", 3]]) {
    const values = source[key];
    if (!Array.isArray(values) || values.length !== shownRows) {
      fail(`rowPalette.${key} lists one colour per shown band row (${shownRows})`);
    }
    values.forEach((value, row) => { proposed[row][index] = integerIn(value, 0, 255, `rowPalette.${key}[${row}]`); });
  }
  if (source.off !== undefined && typeof source.off !== "boolean") fail("rowPalette.off is true or false");
  if (source.off === true) return { rows, switches: [], mask: 0, bytes, on: false, proposed };
  proposed.forEach((colours, row) => { rows[row] = colours; });
  for (const key of Object.keys(source)) {
    if (!["_", "colpf1", "colpf3", "off"].includes(key)) {
      fail(`rowPalette.${key}: a row switches COLPF1 and COLPF3 only (COLPF0 and COLPF2 are the in-band shots')`);
    }
  }
  const switches = [];
  let mask = 0;
  for (let row = 1; row < shownRows; row += 1) {
    if (rows[row][1] === rows[row - 1][1] && rows[row][3] === rows[row - 1][3]) continue;
    mask |= 1 << (row - 1);
    bytes[BOSS_ROW_PALETTE.colpf1 + switches.length] = rows[row][1];
    bytes[BOSS_ROW_PALETTE.colpf3 + switches.length] = rows[row][3];
    switches.push(row);
  }
  bytes[BOSS_ROW_PALETTE.mask] = mask;
  bytes[BOSS_ROW_PALETTE.count] = switches.length;
  return { rows, switches, mask, bytes, on: true, proposed };
}

// Band row r's first byte: rows 0-5 in place at $A880, rows 6-7 at $AC80.
export function bossBandRowAddress(row) {
  return row < BOSS_BAND_A_ROWS
    ? BOSS_BAND_A_ADDRESS + row * BOSS_BAND_COLUMNS
    : BOSS_BAND_B_ADDRESS + (row - BOSS_BAND_A_ROWS) * BOSS_BAND_COLUMNS;
}

const constantName = (prefix, name) => `${prefix}${name.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase()}`;

// The constants the slot-A code (ca65) and the controller (cc65) share. They
// are the format's, not a region's: every region's data reads through them.
export function renderBossLayoutInclude() {
  const hex = (value) => `$${value.toString(16).toUpperCase()}`;
  const lines = [
    "; Generated by scripts/boss-assets.mjs (M5b-S4a-i, formatVersion 2) - do not edit.",
    `BOSS_BAND_ROWS           = ${BOSS_BAND_ROWS}`,
    `BOSS_BAND_COLUMNS        = ${BOSS_BAND_COLUMNS}`,
    `BOSS_BAND_A_ROWS         = ${BOSS_BAND_A_ROWS}`,
    `BOSS_STAGING             = ${hex(BOSS_STAGING_ADDRESS)}`,
    `BOSS_STAGING_THEME       = ${hex(BOSS_STAGING_ADDRESS)}`,
    `BOSS_ENTRY_COLD          = ${hex(BOSS_ENTRY_COLD_ADDRESS)}`,
    `BOSS_ENTRY_COLD_BYTES    = ${BOSS_ENTRY_COLD_BYTES}`,
    `BOSS_BANNER_SPEC         = ${hex(BOSS_BANNER_SPEC_ADDRESS)}`,
    `BOSS_BAND_A              = ${hex(BOSS_BAND_A_ADDRESS)}`,
    `BOSS_BAND_B              = ${hex(BOSS_BAND_B_ADDRESS)}`,
    `BOSS_TABLES              = ${hex(BOSS_TABLES_ADDRESS)}`,
    `BOSS_CHARSET             = ${hex(BOSS_CHARSET_ADDRESS)}`,
    `BOSS_DIVIDER_CODES       = ${BOSS_DIVIDER_CODES}`,
    `BOSS_ROW_SWITCHES_MAX    = ${BOSS_ROW_SWITCHES_MAX}`,
    `BOSS_ROWS_MASK           = BOSS_CHARSET+${BOSS_ROW_PALETTE.mask}`,
    `BOSS_ROWS_COUNT          = BOSS_CHARSET+${BOSS_ROW_PALETTE.count}`,
    `BOSS_ROWS_COLPF1         = BOSS_CHARSET+${BOSS_ROW_PALETTE.colpf1}`,
    `BOSS_ROWS_COLPF3         = BOSS_CHARSET+${BOSS_ROW_PALETTE.colpf3}`,
    `BOSS_SLOT_C              = ${hex(BOSS_SLOT_C_ADDRESS)}`,
    `BOSS_SCRATCH             = ${hex(BOSS_SCRATCH_ADDRESS)}`,
    `BOSS_HUD_BOOSTER_SCREEN  = ${hex(BOSS_HUD_BOOSTER_SCREEN)}`,
    `BOSS_HUD_BOOSTER_CELLS   = ${BOSS_HUD_BOOSTER_CELLS}`,
    `BOSS_HUD_BOOSTER_BACKUP  = ${hex(BOSS_HUD_BOOSTER_BACKUP)}`,
    `BOSS_MAX_MODULES         = ${BOSS_MAX_MODULES}`,
    `BOSS_MODULE_BYTES        = ${BOSS_MODULE_BYTES}`,
    ...Object.entries(BOSS_KIND).map(([name, value]) =>
      `${`BOSS_KIND_${name.toUpperCase()}`.padEnd(24)} = ${value}`),
    `BOSS_COLUMN_OPEN         = ${hex(BOSS_COLUMN_OPEN)}`,
    `BOSS_COLUMN_ARMOUR       = ${hex(BOSS_COLUMN_ARMOUR)}`,
    `BOSS_NO_LOOK             = ${hex(BOSS_NO_LOOK)}`,
    `BOSS_SHOT_CODES          = ${BOSS_SHOT_CODES}`,
    `BOSS_HOSTILE_SHOT_CODES  = ${BOSS_HOSTILE_SHOT_CODES}`,
    `BOSS_SLOT_D              = ${hex(BOSS_SLOT_D_ADDRESS)}`,
    `BOSS_SLOT_F              = ${hex(BOSS_SLOT_F_ADDRESS)}`,
    `BOSS_LOOK_TAIL           = ${hex(BOSS_LOOK_TAIL_ADDRESS)}`,
    ...Object.entries(BOSS_TABLE).map(([name, offset]) =>
      `${constantName("BOSS_T_", name).padEnd(24)} = BOSS_TABLES+${offset}`),
    ...Object.entries(BOSS_MODULE).map(([name, offset]) =>
      `${constantName("BOSS_M_", name).padEnd(24)} = ${offset}`),
    "",
  ];
  return lines.join("\n");
}

export function renderBossLayoutHeader() {
  const hex = (value) => `0x${value.toString(16).toUpperCase()}u`;
  const lines = [
    "/* Generated by scripts/boss-assets.mjs (M5b-S4a-i, formatVersion 2) - do not edit. */",
    "#ifndef VOID_STRIKE_65_BOSS_LAYOUT_H",
    "#define VOID_STRIKE_65_BOSS_LAYOUT_H",
    `#define BOSS_MAX_MODULES         ${BOSS_MAX_MODULES}u`,
    `#define BOSS_MODULE_BYTES        ${BOSS_MODULE_BYTES}u`,
    ...Object.entries(BOSS_KIND).map(([name, value]) =>
      `#define ${`BOSS_KIND_${name.toUpperCase()}`.padEnd(24)} ${value}u`),
    `#define BOSS_NO_LOOK             ${hex(BOSS_NO_LOOK)}`,
    ...Object.entries(BOSS_TABLE).map(([name, offset]) =>
      `#define ${constantName("BOSS_T_", name).padEnd(24)} ${offset}u`),
    ...Object.entries(BOSS_MODULE).map(([name, offset]) =>
      `#define ${constantName("BOSS_M_", name).padEnd(24)} ${offset}u`),
    "#endif",
    "",
  ];
  return lines.join("\n");
}
