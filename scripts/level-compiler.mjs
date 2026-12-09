// Roadmap 4.6 step 1 (docs/plans/director-4.6.md §2, §5, §6): the level
// compiler. It reads one authored JSON level from assets/levels/, validates it
// against the caps the runtime can honour, and emits the three pages the
// level image carries behind the hull block:
//
//   LevelDef core     256 B at $AA00 (image offset $400) - plan §2.2
//   LevelDef payload  256 B at $AB00 (image offset $500) - plan §2.3
//   HullGeometry      128 B at $AC00 (image offset $600) - plan §2.4
//
// Step 1 emits the bytes and nothing reads them: the Director still runs on
// LEVEL1_DATA (step 2), the payload consumers arrive at step 5 and the hull
// geometry consumers at step 4. The format is frozen here so that no later
// step changes it.
//
// The rule the validator enforces (plan §5): a level file may make the game
// easier than the runtime allows, never harder. Anything a level asks for
// beyond the runtime's own ceiling is either a hard rejection here or a
// warning plus a runtime clamp; nothing in a level file can name code.

import fs from "node:fs";
import {compileIslandExtension, writeCapitalFeatures} from "./l2-islands.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { compileCapitalHulls, loadCapitalHullsDefinition, HULL_MAX_ROWS } from "./capital-hulls.mjs";
import { hostileWeaponGlyphRows } from "./fighter-weapons.mjs";
import {compileHeavyDamage} from "./heavy-damage.mjs";
import { compileHeavyLook, defaultArmouredRaiderLook } from "./enemy-roster.mjs";
import {packWavePaths} from "./wave-paths.mjs";
import {expandWaveChains,waveTimeline} from "./wave-chains.mjs";
import { bossEscortPairingProblem, bossRegionDirectory, compileBossRegion, loadBossRegionDraft } from "./boss-assets.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const rootDirectory = path.resolve(scriptDirectory, "..");

// ---------------------------------------------------------------------------
// Layout - plan §2.1. Offsets are inside the level image, whose byte 0 lands
// at LEVEL_BUFFER = $A600.
// ---------------------------------------------------------------------------

export const LEVEL_BUFFER_ADDRESS = 0xa600;
export const LEVEL_IMAGE_SECTORS = 16;
export const LEVEL_CORE_OFFSET = 0x400;
export const LEVEL_PAYLOAD_OFFSET = 0x500;
export const LEVEL_GEOMETRY_OFFSET = 0x600;
export const LEVEL_CORE_BYTES = 256;
export const LEVEL_PAYLOAD_BYTES = 256;
export const LEVEL_GEOMETRY_BYTES = 256;
export const LEVEL_CORE_ADDRESS = LEVEL_BUFFER_ADDRESS + LEVEL_CORE_OFFSET;
export const LEVEL_PAYLOAD_ADDRESS = LEVEL_BUFFER_ADDRESS + LEVEL_PAYLOAD_OFFSET;
export const LEVEL_GEOMETRY_ADDRESS = LEVEL_BUFFER_ADDRESS + LEVEL_GEOMETRY_OFFSET;

// The core page's magic byte. Plan §2.2 writes it `$56 | format nibble`; a
// bitwise OR cannot carry a nibble into a byte whose low nibble is already 6,
// so the magic takes the HIGH nibble of $56 ('V') and the format the low one:
// $51 for format 1. director_c_init refuses a mismatch and completes the level
// immediately - fail closed, never a jump (step 2).
export const LEVEL_CORE_FORMAT = 2;
export const LEVEL_CORE_MAGIC = (0x56 & 0xf0) | LEVEL_CORE_FORMAT;

// Core header offsets the build stamps directly (plan §7's debug route).
export const CORE_DEBUG_START_SECTOR_OFFSET = 12;

export const MAX_SECTORS = 10;
export const MAX_WAVES = 20;
export const MAX_LEVEL_NUMBER = 12;
export const BONUS_PICKUP_OFFSET = 0x46;
export const BONUS_PICKUP_BYTES = 12;
export const BONUS_PICKUP_TOP = 96;
export const BONUS_PICKUP_MIN_HPOS = 84;
export const BONUS_PICKUP_MAX_HPOS = 164;
const BONUS_PICKUP_TYPE = Object.freeze({ score: 0x84 });
// One world row scrolls four capsule scanlines. The scripted 96..239
// exposure fits in 36 rows, with room for phase rounding within this gap.
const BONUS_PICKUP_GAP_ROWS = 64;

// SectorDef SoA - eight arrays of MAX_SECTORS, plan §2.2.
export const CORE_HEADER_BYTES = 16;
const SECTOR_ARRAYS = ["kind", "len", "caps", "archetypes", "hazards",
  "waveFirst", "waveCount", "look"];
const WAVE_ARRAYS = ["row", "flags", "archetype", "path", "count", "spacing",
  "entry", "memberOffset"];
export const SECTOR_ARRAY_OFFSET = Object.freeze(Object.fromEntries(
  SECTOR_ARRAYS.map((name, index) => [name, CORE_HEADER_BYTES + index * MAX_SECTORS])));
export const WAVE_ARRAY_OFFSET = Object.freeze(Object.fromEntries(
  WAVE_ARRAYS.map((name, index) =>
    [name, CORE_HEADER_BYTES + SECTOR_ARRAYS.length * MAX_SECTORS + index * MAX_WAVES])));

// Payload page - plan §2.3. Step 1 zeroed every block; step 5 fills the
// appearances and the weapon looks (plan §8.3). Paths are step 6, hull_params
// 4.8a and boss_def 4.7, so those three stay zero.
// M5a-S2 (docs/plans/m5-loading-boss.md §4.8.3, decision 28): the level-summary
// grade block takes the last ten bytes of the hull_params reserve (still unread;
// 4.8a keeps 22). The plan counted 26 spare bytes on this page; the repo had
// none outside the reserved blocks, so the block was carved from the one whose
// consumer is furthest off.
export const PAYLOAD_OFFSET = Object.freeze({
  appearance: 0, path: 48, weaponGlyph: 144, hullParams: 162, summary: 184, bossDef: 194, look: 213,
});
export const PAYLOAD_BLOCK_BYTES = Object.freeze({
  appearance: 48, path: 96, weaponGlyph: 18, hullParams: 22, summary: 10, bossDef: 19, look: 43,
});
export const LEVEL_LOOK_STAR_STEP_OFFSET = PAYLOAD_OFFSET.look + 1;
export const LEVEL_LOOK_DEFAULT_HIGHLIGHT = 0x0e;
// VS65-185 (owner smoke 2026-12-04: "the green Bomber fits nothing"): the
// Bomber's HP ramp is level data, look bytes 2-7, indexed by HP 0-5 as the
// table src/c/lifecycle.c read before: [hue, critical, damaged, full, full,
// full]. The level's region (campaign.json regions[].bomber) names the full-HP
// colour; HP 2 is two luminance steps darker and HP 1 the shared critical
// orange-red. bomber_colour() adds the +4 flash/charge, so the full colour's
// luminance stays at or below 8 (12 at most, never spilling its hue).
export const LEVEL_LOOK_BOMBER_RAMP_OFFSET = PAYLOAD_OFFSET.look + 2;
export const BOMBER_RAMP_BYTES = 6;
export const BOMBER_CRITICAL_COLOUR = 0x28;
export const BOMBER_FLASH_LUMA = 4;
// Friend/foe rule (VS65-185, owner 2026-12-04): every enemy colour lies in the
// hostile hue family - Atari hues 2-6 (orange-red, red, magenta, purple,
// violet) - and never in the ally's (hues 7-B: the steel blue, the mint shots),
// the green/olive hues C-E, or hue 1, the pickup capsule's gold (owner
// decision 2026-09-28: a pickup must never read as an enemy).
export const HOSTILE_HUES = Object.freeze([2, 3, 4, 5, 6]);
export function bomberRamp(full) {
  return [full & 0xf0, BOMBER_CRITICAL_COLOUR, full - 2, full, full, full];
}
export const HEAVY_LOOK_BYTES = 17;
export const HEAVY_LOOK_OFFSET = PAYLOAD_OFFSET.hullParams;
export const LIGHT_HP_OFFSET = HEAVY_LOOK_OFFSET + HEAVY_LOOK_BYTES;
// The grade's thresholds (decision 28; M8 tunes them): two accuracy tiers in
// per cent, two time limits in whole seconds (16-bit), two lives-lost bounds,
// and the bonus per tier point as one packed-BCD byte in score units.
export const SUMMARY_DEFAULTS = Object.freeze({
  accuracyPercent: [50, 75], timeSeconds: [600, 300], livesLost: [1, 0], bonusPerTier: 0,
});

// Roadmap 4.6 step 5 (plan §8.3). Three Light looks of 16 B - left cell rows
// 0-7, then right cell rows 0-7, the layout of light_glyph - for appearance
// slots 1-3 (slot 0 is the archetype's own art). A wave names its slot in
// wave_flags bits 0-1; a Heavy wave's slot re-skins its Light escort.
export const LIGHT_LOOK_SLOTS = 3;
export const LIGHT_LOOK_BYTES = 16;
export const WAVE_FLAG_APPEARANCE_MASK = 0x03;
// One row is eight ANTIC 4 pixels, four per cell. A Light's screen code
// carries the hostile bit, so %11 is the hostile red COLPF3.
// VS65-185 (owner smoke 2026-12-04, the friend/foe rule): an enemy never wears
// the ally's colour, and COLPF1 is the allied steel (the allied capital hull,
// the stars). Every look compiled here is enemy art - a level's Light
// appearances and the region types (scripts/region-content.mjs) - so S, the
// structure pixel that drew steel blue until VS65-185, now draws the hostile
// register (COLPF3, the region's hue), like R. W stays COLPF0, the level's
// highlight. Authored files keep their S/R detail; the hostile family is the
// compiler's, so no level (L7's included, VS65-186's branch) can bring the
// ally's blue back (tests/friend-foe-colours.test.mjs).
export const LIGHT_LOOK_PIXEL = Object.freeze({ ".": 0, W: 1, S: 3, R: 3 });
// VS65-230 (owner decision 2026-12-09, VS65-228 G1: "player white is reserved
// for the player"): on a level whose highlight has hue 0 - white $0E on L1 /
// L4 / L7 / L10, grey $0C on L9 / L12 - COLPF0 is the player's own white, so
// a look's W draws the hostile hue there (pixel 3), as the region types'
// look.onWhiteHighlight "R" and the capital's hostileHullTrim do. Coloured-
// highlight levels keep their W trim.
export const highlightIsNeutral = (highlight) => (highlight >> 4) === 0;
export const lightLookPixel = (pixel, neutralHighlight) =>
  (neutralHighlight && pixel === "W" ? LIGHT_LOOK_PIXEL.R : LIGHT_LOOK_PIXEL[pixel]);
// Two weapon looks of 9 B: eight glyph rows, then the weapon_class they
// replace. The ninth byte is the TARGET CLASS, not design-4.6 §1.1's step
// period - a level look is not a speed (plan §8.3 item 5, a §10 departure).
// BOMBER is refused: it carries a second animation phase a 9-B record cannot.
export const WEAPON_LOOKS = 2;
export const WEAPON_LOOK_BYTES = 9;
export const WEAPON_LOOK_CLASS = Object.freeze({ pulse: 1, laser: 2 });

// The sky (budget-1.0 M2 variant S2, owner 2026-10-01): the near-star pixel
// value. The star code carries no hostile bit, so 1 is white COLPF0, 2 the
// allied steel COLPF1, 3 the yellow COLPF2. The compiler resolves every
// sector's sky, so the runtime never reads 0.
export const SKY_PIXEL = Object.freeze({ white: 1, steel: 2, yellow: 3 });

// HullGeometry page - plan §2.4.
export const GEOMETRY_OFFSET = Object.freeze({
  hullRowsLo: 0, hullRowsHi: 1, phaseStarts: 2, turretDensityStep: 6,
  reserved: 7, alliedSequence: 8, enemySequence: 128,
});
export const HULL_SEQUENCE_BYTES = 120;
export const HULL_MODULE_ROWS = 8;
// Owner decision 4 (plan §11 item 4): four hull lengths, 8-row modules, with
// the fixed 224 rows of engines/aft/forward/prow around 8/16/24/32 combat
// modules.
export const HULL_ROW_STEPS = Object.freeze([288, 352, 416, 480]);

// ---------------------------------------------------------------------------
// Vocabulary - plan §6. Names, not numbers.
// ---------------------------------------------------------------------------

export const SECTOR_KIND = Object.freeze({ space: 0, capital: 1, boss: 2 });
export const SECTOR_SUBTYPE = Object.freeze({ swarm: 0, elite: 1, asteroid: 2 });
// The frozen four-record roster (ROSTER FREEZE, decision 21). A level file
// names an archetype; the byte it compiles to is that record's offset into
// enemy_archetypes, which is the only thing a level can say about code.
export const ARCHETYPE_INDEX = Object.freeze({
  raider: 0, wingman: 1, interceptor: 2, bomber: 3,
});
export const ARCHETYPE_RECORD_BYTES = 12;
// Which renderer class each archetype belongs to. Heavy archetypes own a PMG
// player; Light archetypes use the character renderer (AGENTS.md invariant).
export const ARCHETYPE_CLASS = Object.freeze({
  raider: "heavy", wingman: "light", interceptor: "light", bomber: "heavy",
});
export const NO_ESCORT = 0xff;
// Steps 1-5 author no path: $FF means "the archetype's own movement" and the
// path evaluator is step 6 (plan §2.2).
export const PATH_ARCHETYPE_DEFAULT = 0xff;

// Runtime ceilings the validator warns against (plan §5, lifecycle.c policy
// bytes). A file above these is legal - the runtime clamps - but the author is
// told, because the level will not play the way it reads.
export const SUBTYPE_CEILING = Object.freeze({
  "space/swarm": { heavy: 0, light: 4 },
  "space/elite": { heavy: 2, light: 1 },
  "space/asteroid": { heavy: 0, light: 0 },
  capital: { heavy: 0, light: 0 },
  // M5b-S3 (docs/plans/m5-loading-boss.md §5.1, decision 5a): one Light may
  // escort the boss; no Heavy (owner decision, §1.1).
  boss: { heavy: 0, light: 1 },
});
export const MAX_REQUESTED_LIGHT = 4;
export const MAX_REQUESTED_HEAVY = 2;

// Class spacing floors, in frames. Light: the admission floor of
// light_wave_step. Heavy: the fastest interceptor_admission_retry_frames
// (src/main.s, 48/36/24 by difficulty).
export const SPACING_FLOOR = Object.freeze({ light: 16, heavy: 24 });
export const ENTRY_COLUMN_MIN = 48;
export const ENTRY_COLUMN_MAX = 200;

export class LevelValidationError extends Error {
  constructor(message, { file = null, where = null } = {}) {
    const prefix = [file, where].filter(Boolean).join(" ");
    super(prefix ? `${prefix}: ${message}` : message);
    this.name = "LevelValidationError";
    this.file = file;
    this.where = where;
  }
}

// ---------------------------------------------------------------------------
// Source reading
// ---------------------------------------------------------------------------

export function loadLevelSource(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new LevelValidationError(`is not valid JSON - ${error.message}`,
      { file: path.basename(filePath) });
  }
}

export function levelSourcePath(level) {
  return path.join(rootDirectory, "assets", "levels",
    `level-${String(level).padStart(2, "0")}.json`);
}

// level-NN.json are the standalone sources (level 1's reference route, the
// level 2 M3 pilot); campaign-NN.json the M7 retail routes campaign.json names.
export const CAMPAIGN_SOURCE_NAME = /^(?:level|campaign)-(\d{2})\.json$/;

export function listLevelSources() {
  const directory = path.join(rootDirectory, "assets", "levels");
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory)
    .filter((name) => CAMPAIGN_SOURCE_NAME.test(name))
    .sort()
    .map((name) => path.join(directory, name));
}

export function loadCampaign() {
  const campaign = loadLevelSource(path.join(rootDirectory, "assets/levels/campaign.json"));
  const { levelsPerRegion, regions, levels } = campaign;
  if (levelsPerRegion !== 3 || !Array.isArray(regions) || regions.length !== 4 ||
      !Array.isArray(levels) || levels.length !== MAX_LEVEL_NUMBER ||
      new Set(regions.map(region => region.key)).size !== regions.length ||
      regions.some((region, index) => region.hullStyle !== index + 1 ||
        region.summaryArt !== index + 1 || region.steel !== (index < 2 ? 0x88 : 0x84)) ||
      levels.some((level, index) => level.id !== index + 1 ||
        level.region !== regions[Math.floor(index / levelsPerRegion)].key ||
        !CAMPAIGN_SOURCE_NAME.test(level.source))) {
    throw new LevelValidationError("requires twelve dense levels in four ordered three-level regions",
      { file: "campaign.json" });
  }
  // Owner decision 2026-11-19: a different boss every level, cycling the four
  // regional bosses in region order, three tiers of four levels. The runtime
  // derives the same pair from the level id (src/main.s boss_enter_head, the
  // laser tier in src/hybrid/boss.s), so the data must state exactly that.
  for (const level of levels) {
    const { boss, tier } = campaignBossOf(level.id, regions.length);
    if (level.boss !== regions[boss].key || level.tier !== tier) {
      throw new LevelValidationError(`level ${level.id} must name boss "${regions[boss].key}" at tier ${tier} ` +
        "(a different boss every level, cycling the regions' bosses)", { file: "campaign.json" });
    }
  }
  const tiers = campaign.bossTiers;
  if (!Array.isArray(tiers) || tiers.length !== CAMPAIGN_BOSS_TIERS ||
      tiers.some((entry, index) => entry.tier !== index + 1 || !Number.isInteger(entry.hpPercent) ||
        entry.hpPercent < 25 || entry.hpPercent > 200 || typeof entry.disabledGuns !== "object" ||
        entry.disabledGuns === null || Array.isArray(entry.disabledGuns) ||
        Object.entries(entry.disabledGuns).some(([key, names]) => !regions.some(region => region.key === key) ||
          !Array.isArray(names) || names.some(name => typeof name !== "string")))) {
    throw new LevelValidationError("bossTiers requires tiers 1-3, each with hpPercent 25..200 and " +
      "disabledGuns naming a region's boss and its module names", { file: "campaign.json" });
  }
  return campaign;
}

// The boss (0-based run, the region whose boss it is) and tier (1-3) of a
// campaign level: level N meets boss (N - 1) % 4 at tier (N - 1) / 4 + 1.
export const CAMPAIGN_BOSS_TIERS = 3;
export function campaignBossOf(id, bosses = 4) {
  return { boss: (id - 1) % bosses, tier: Math.floor((id - 1) / bosses) + 1 };
}

// A tier's hit-point percentage on a difficulty's scale, in the runtime's
// quarter steps (boss_c_init's boss_scale): the nearest of 0.5..1.5.
export function tierHpScale(scale, hpPercent) {
  const quarters = Math.round(scale * hpPercent / 25);
  return Math.min(1.5, Math.max(0.5, quarters / 4));
}

// Modules in the compiled table order that boss_c_init indexes, alongside
// the modules read by each boss's special mechanics. `region` is a compiled
// boss table: the canonical asset's by default, or the one a build actually
// links (a --boss-variant or --laser-fixture draft can reorder the modules).
const campaignBossCache = new Map();
function campaignBossModules(boss, region = null) {
  if (region !== null) return bossModuleTable(region);
  if (!campaignBossCache.has(boss)) {
    const asset = loadCampaignBossOrder()[boss];
    campaignBossCache.set(boss, bossModuleTable(
      compileBossRegion(loadBossRegionDraft(bossRegionDirectory(rootDirectory, asset)))));
  }
  return campaignBossCache.get(boss);
}

function bossModuleTable(region) {
  const protectedModules = new Map();
  if (region.gravity !== null) {
    const { spires, core, axis } = region.gravity;
    for (const index of [...spires, core, axis]) protectedModules.set(index, "gravity well");
  }
  if (region.field !== null) {
    for (const half of region.field.halves) {
      for (const index of half.generators) protectedModules.set(index, "force field");
    }
  }
  if (region.rails !== null) {
    for (const side of region.rails.sides) {
      // After the last slide, the rear gun can start destroyed without
      // triggering movement (the approved Bastion tier-1 mask).
      for (const index of side.guns.slice(0, region.rails.positions)) protectedModules.set(index, "rail slide");
    }
  }
  if (region.hangar !== null) {
    protectedModules.set(region.hangar.doors, "hangar");
    protectedModules.set(region.hangar.core, "hangar");
  }
  const modules = region.modules.map(({ name, kind }) => ({ name, kind }));
  return { modules, protectedModules };
}

export function campaignBossModuleNames(boss) {
  return campaignBossModules(boss).modules;
}

// The tier's boss_def fields for a campaign level: the per-difficulty hpScale
// times the tier's hpPercent, and the gun mask. Only a gun with a reload can
// start destroyed: an emitter, the core and armour are what the defeat or the
// cover rule needs (owner decision 2026-11-19, "never disable a module the
// boss needs to be defeatable"); at least one weapon must stay.
export function campaignBossTier(campaign, entry, bossDef = {}, region = null) {
  const { boss, tier } = campaignBossOf(entry.id, campaign.regions.length);
  const definition = campaign.bossTiers[tier - 1];
  const key = campaign.regions[boss].key;
  const base = { ...BOSS_HP_SCALE_DEFAULTS, ...(bossDef.hpScale ?? {}) };
  const hpScale = Object.fromEntries(["easy", "medium", "hard"].map(difficulty =>
    [difficulty, tierHpScale(base[difficulty], definition.hpPercent)]));
  const { modules, protectedModules } = campaignBossModules(boss, region);
  const names = definition.disabledGuns[key] ?? [];
  let gunMask = 0;
  for (const name of names) {
    const index = modules.findIndex(module => module.name === name);
    if (index < 0) fail({ file: "campaign.json" }, `bossTiers tier ${tier}`, `the ${key} boss has no module ${name}`);
    const mechanic = protectedModules.get(index);
    if (mechanic !== undefined) {
      fail({ file: "campaign.json" }, `bossTiers tier ${tier}`,
        `${key} ${name} cannot start destroyed: required for the ${mechanic}`);
    }
    if (!["pulse", "salvo"].includes(modules[index].kind)) {
      fail({ file: "campaign.json" }, `bossTiers tier ${tier}`,
        `${key} ${name} is ${modules[index].kind}; only a gun (pulse or salvo) can start destroyed`);
    }
    gunMask |= 1 << index;
  }
  if (modules.every((module, index) => ["armour", "emitter"].includes(module.kind) || (gunMask >> index) & 1)) {
    fail({ file: "campaign.json" }, `bossTiers tier ${tier}`, `the ${key} boss would have no gun left`);
  }
  return { boss, tier, key, hpScale, gunMask, disabledGuns: names };
}

export const lateAsteroidStart = Object.freeze({ level: 3, sector: 3 });

function campaignSequence(source, entry, file, templates) {
  if (entry.sectors === undefined) return source;
  if (!Array.isArray(entry.sectors) || entry.sectors.length === 0) {
    fail({ file }, `campaign level ${entry.id}`, "sectors must list source sector indices or template names");
  }
  const sectors = entry.sectors.map(item => {
    if (Number.isInteger(item) && item >= 0 && item < source.sectors.length) return source.sectors[item];
    if (typeof item === "string" && templates?.[item] !== undefined) return templates[item];
    fail({ file }, `campaign level ${entry.id}`, `sector ${JSON.stringify(item)} names no source sector or template`);
  });
  // The core's level byte becomes the campaign id (no runtime reader; the
  // compiler's asteroid rule keys on it, as for level 2's opening).
  if (entry.capitalRows !== undefined) {
    return { ...source, level: entry.id, sectors, hull: { turrets: source.hull?.turrets ?? 3, rows: entry.capitalRows } };
  }
  return { ...source, level: entry.id, sectors };
}

// The tier's gun mask rides on the resolved bossDef under a key no JSON source
// can author: compileBossDef refuses an authored "gunMask", so every mask in an
// image went through campaignBossTier's named-module checks (review VS65-34
// REV-M7-03).
const TIER_GUN_MASK = Symbol("tier gun mask");

// `bossRegions` are the compiled boss tables by boss run, as the build links
// them; without them the tier resolves against the canonical assets.
export function applyCampaignLevel(source, entry, file,
  { lateAsteroid = false, campaign = null, bossRegions = null } = {}) {
  const sourceLevel = Number(CAMPAIGN_SOURCE_NAME.exec(entry.source)[1]);
  if (source.level !== sourceLevel) {
    fail({ file }, null, `campaign level ${entry.id} resolves to ${entry.source}, which must declare level ${sourceLevel}`);
  }
  // A dedicated campaign-NN.json is level NN's route and no other level's;
  // only a shared level-NN.json may be reused through a sectors transform
  // (review VS65-34 REV-M7-01).
  if (entry.source.startsWith("campaign-") && sourceLevel !== entry.id) {
    fail({ file }, `campaign level ${entry.id}`,
      `names ${entry.source}, level ${sourceLevel}'s own route; a campaign-NN.json source serves only level NN`);
  }
  campaign ??= loadCampaign();
  source = campaignSequence(source, entry, file, campaign.sectorTemplates);
  // Every retail level ends on its boss, whose tier, bonus and laser scalars
  // live in the bossDef (review VS65-34 REV-M7-03).
  if (typeof source.bossDef !== "object" || source.bossDef === null || Array.isArray(source.bossDef)) {
    fail({ file }, `campaign level ${entry.id}`, "carries no bossDef; a campaign level ends on its boss");
  }
  const region = bossRegions?.[campaignBossOf(entry.id, campaign.regions.length).boss] ?? null;
  const { hpScale, gunMask } = campaignBossTier(campaign, entry, source.bossDef, region);
  source = { ...source, bossDef: { ...source.bossDef, hpScale, [TIER_GUN_MASK]: gunMask } };
  const { openingSector, repairDock } = entry;
  if (openingSector !== undefined) {
    source = { ...source, level: entry.id, sectors: [openingSector, ...source.sectors] };
  }
  if (repairDock !== undefined) source = { ...source, repairDock };
  // VS65-185 (owner 2026-12-04, the friend/foe rule): the region names its
  // enemies' colours - `hue`, the hostile hue every non-Bomber Heavy wears and
  // director_init publishes as COLPF3 (the Lights, the enemy capital, the
  // hostile shots' body), and `bomber`, the Bomber's full-HP colour. The
  // region's hue replaces the level's own heavyLook colour, so one byte per
  // region keeps all three levels on one palette.
  const campaignRegion = campaign.regions?.find((r) => r.key === entry.region);
  if (campaignRegion?.hue !== undefined && source.payload?.heavyLook !== undefined) {
    source = { ...source, payload: { ...source.payload,
      heavyLook: { ...source.payload.heavyLook, colour: campaignRegion.hue } } };
  }
  if (source.payload?.heavyLook !== undefined) {
    try {
      compileHeavyLook(source.payload.heavyLook, { legacy: false });
    } catch (error) {
      fail({ file }, `campaign level ${entry.id}`, `the composed heavy look: ${error.message}`);
    }
  }
  if (campaignRegion?.bomber !== undefined) {
    source = { ...source, look: { ...source.look, bomber: campaignRegion.bomber } };
  }
  if (lateAsteroid && entry.id === lateAsteroidStart.level) {
    const { sector } = lateAsteroidStart;
    if (source.sectors[sector]?.kind !== "space" || source.sectors[sector + 1]?.kind !== "boss") {
      fail({ file }, null, "the late-asteroid fixture requires SPACE immediately before the terminal boss");
    }
    // Short quiet SPACE keeps its forced LIFE capsule live for the first due
    // record. The rest of the placeholder route remains the production data.
    source = { ...source, level: entry.id, sectors: [
      ...source.sectors.slice(0, sector),
      { kind: "space", rows: 8 },
      { kind: "space", rows: 16 },
      loadLevelSource(path.join(rootDirectory, "assets/levels/diagnostics/m7-late-asteroid.json")),
      ...source.sectors.slice(sector + 1),
    ] };
  }
  return source;
}

export function requireCampaignBoss(compiled, id) {
  if (compiled.sectors.at(-1).kindName !== "boss" ||
      compiled.sectors.filter(sector => sector.kindName === "boss").length !== 1) {
    fail({ file: "campaign.json" }, `level ${id}`, "requires one terminal boss");
  }
}

// W2 (owner addition 1, docs/plans/w2-lights.md §3; kept beside C1 on
// 2026-10-08): no swarm sector directly after an elite sector in an authored
// route. A content rule, not a format rule - the sector-flow tests build that
// seam on purpose to exercise C1 - so levels:check and the build apply it to
// every level source and to every resolved campaign route rather than
// compileLevel (VS65-32 decision 4, review VS65-34 REV-M7-02).
export function sectorTransitionProblem(compiled) {
  for (let s = 1; s < compiled.sectors.length; s += 1) {
    const before = compiled.sectors[s - 1];
    const sector = compiled.sectors[s];
    if (sector.kindName === "space" && sector.subtypeName === "swarm" &&
        before.kindName === "space" && before.subtypeName === "elite") {
      return `swarm sector ${s} directly after elite sector ${s - 1} - a live Heavy would fly into ` +
        "the swarm (W2, docs/plans/w2-lights.md §3)";
    }
  }
  return null;
}

// One resolved campaign level as levels:check and the build accept it: the
// composed route compiles, ends on one boss with that boss's escort, and keeps
// W2. `bosses` are the compiled boss tables by boss run.
export function checkCampaignLevel(source, entry, file,
  { hullAsset, bosses, lateAsteroid = false, campaign = null }) {
  const compiled = compileLevel(applyCampaignLevel(source, entry, file,
    { lateAsteroid, campaign, bossRegions: bosses }), { hullAsset, file });
  requireCampaignBoss(compiled, entry.id);
  const problem = bossEscortPairingProblem(compiled, bosses[campaignBossOf(entry.id, bosses.length).boss]) ??
    sectorTransitionProblem(compiled);
  if (problem) fail({ file }, `campaign level ${entry.id}`, problem);
  return compiled;
}

export function loadCampaignBossOrder() {
  const file = path.join(rootDirectory, "assets/graphics/boss-regions/order.json");
  const order = fs.existsSync(file) ? loadLevelSource(file).order : [1, 2, 3, 4];
  if (!Array.isArray(order) || [...order].sort().join(",") !== "1,2,3,4") {
    fail({ file: path.basename(file) }, null, '"order" must be a permutation of 1,2,3,4');
  }
  return order;
}

// ---------------------------------------------------------------------------
// Validation helpers
// ---------------------------------------------------------------------------

function fail(context, where, message) {
  throw new LevelValidationError(message, { file: context.file, where });
}

function requireInteger(context, where, field, value, low, high) {
  if (!Number.isInteger(value) || value < low || value > high) {
    fail(context, where, `${field} is ${JSON.stringify(value)}; it must be an ` +
      `integer in ${low}..${high}`);
  }
  return value;
}

function requireBoolean(context, where, field, value, fallback) {
  if (value === undefined) return fallback;
  if (typeof value !== "boolean") {
    fail(context, where, `${field} is ${JSON.stringify(value)}; it must be true or false`);
  }
  return value;
}

function requireName(context, where, field, value, table) {
  if (typeof value !== "string" || !Object.hasOwn(table, value)) {
    fail(context, where, `${field} is ${JSON.stringify(value)}; it must be one of ` +
      Object.keys(table).map((name) => `"${name}"`).join(", "));
  }
  return table[value];
}

// ---------------------------------------------------------------------------
// HullGeometry - plan §2.4
// ---------------------------------------------------------------------------

// The phase starts the capital phase machine reads, in modules. They come from
// the hull asset's own section lengths so the data can never disagree with the
// art: engines, then aft, combat, forward, prow.
export function hullPhaseStartsFromSections(sections) {
  const byId = new Map(sections.map((section) => [section.id, section.rows]));
  for (const id of ["engines", "aft", "combat", "forward", "prow"]) {
    if (!byId.has(id)) {
      throw new LevelValidationError(`the capital hull asset has no "${id}" section`);
    }
  }
  const engines = byId.get("engines");
  const aft = byId.get("aft");
  const combat = byId.get("combat");
  const forward = byId.get("forward");
  return [engines, engines + aft, engines + aft + combat,
    engines + aft + combat + forward].map((row) => row / HULL_MODULE_ROWS);
}

// Pinned separately (plan §5 "non-monotonic thresholds"): the four phase
// starts must strictly increase and stay inside the hull, or the phase machine
// would skip or re-enter a phase.
export function validateHullGeometry({ hullRows, phaseStarts }, context = {}) {
  const where = context.where ?? "hull";
  const wrap = (message) => {
    throw new LevelValidationError(message, { file: context.file ?? null, where });
  };
  if (!Number.isInteger(hullRows) || hullRows<288 || hullRows>HULL_MAX_ROWS || hullRows%8!==0) {
    wrap(`hull rows ${hullRows} is outside 288..960 in eight-row modules; legacy aliases ` +
      `${HULL_ROW_STEPS.join(", ")}`);
  }
  if (!Array.isArray(phaseStarts) || phaseStarts.length !== 4) {
    wrap("the hull needs exactly four phase starts (aft, combat, forward, prow)");
  }
  const modules = hullRows / HULL_MODULE_ROWS;
  let previous = 0;
  for (const [index, start] of phaseStarts.entries()) {
    const name = ["aft", "combat", "forward", "prow"][index];
    if (!Number.isInteger(start) || start <= previous) {
      wrap(`the ${name} phase starts at module ${start}, which does not follow ` +
        `${previous}; the four thresholds must strictly increase`);
    }
    if (start >= modules) {
      wrap(`the ${name} phase starts at module ${start}, at or past the hull end ` +
        `(${modules} modules)`);
    }
    previous = start;
  }
  if (modules + 1 > 0xff) wrap(`a ${hullRows}-row hull does not fit a one-byte drain module`);
  return { hullRows, phaseStarts, modules, drainModule: modules + 1 };
}

// The hull asset compiled at a level's length. The full length is the default
// asset itself, so level 1 reproduces today's hull byte for byte (T2).
const hullAssetsByRows = new WeakMap();
function hullAssetForRows(hullAsset, rows) {
  if (hullAsset.sector.totalRows === rows) return hullAsset;
  if (!hullAssetsByRows.has(hullAsset)) hullAssetsByRows.set(hullAsset, new Map());
  const byRows = hullAssetsByRows.get(hullAsset);
  if (!byRows.has(rows)) {
    byRows.set(rows, compileCapitalHulls(hullAsset.definition,
      { combatRows: rows - (HULL_ROW_STEPS.at(-1) - 256) }));
  }
  return byRows.get(rows);
}

// Roadmap 4.6 step 4 (owner, plan §8.2): a short hull is RIGHT-ALIGNED in the
// 480-row coordinate. It occupies rows 480-L .. 479, capital entry starts the
// row clock at 480-L, and so the prow (448-479), the DRAIN row (488) and the
// prow collision rows are the same for every length - the three runtime sites
// that read them never change. The page therefore carries the phase starts as
// ABSOLUTE modules, and the modules before the hull hold the engine module:
// the enemy side trails by eight rows and resolves module lead-1 on its first
// eight, where there is no blank module to put.
function compileGeometryPage(hull, hullAsset, context) {
  const page = Buffer.alloc(LEVEL_GEOMETRY_BYTES);
  const rows = hull.rows;
  const asset = hullAssetForRows(hullAsset, rows);
  const geometry = validateHullGeometry(
    { hullRows: rows, phaseStarts: hullPhaseStartsFromSections(asset.sector.sections) },
    { file: context.file, where: "hull" });
  const leadModules = HULL_SEQUENCE_BYTES - geometry.modules;
  page.writeUInt16LE(geometry.hullRows, GEOMETRY_OFFSET.hullRowsLo);
  const absolutePhaseStarts = geometry.phaseStarts.map((start) => start + leadModules);
  for (const [index, start] of absolutePhaseStarts.entries()) {
    page[GEOMETRY_OFFSET.phaseStarts + index] = start;
  }
  page[GEOMETRY_OFFSET.turretDensityStep] = hull.turrets;
  for (const [side, offset] of [["allied", GEOMETRY_OFFSET.alliedSequence],
    ["enemy", GEOMETRY_OFFSET.enemySequence]]) {
    const sequence = asset.sector.moduleSequences.get(side);
    if (!sequence || sequence.length !== geometry.modules) {
      fail(context, "hull", `the ${side} module sequence is ` +
        `${sequence ? sequence.length : "missing"}; a ${rows}-row hull has ${geometry.modules}`);
    }
    page.fill(asset.sector.engineModuleIds.get(side), offset, offset + leadModules);
    Buffer.from(sequence).copy(page, offset + leadModules);
  }
  return {
    page,
    geometry: {
      ...geometry,
      firstRow: leadModules * HULL_MODULE_ROWS,
      phaseStarts: absolutePhaseStarts,
      drainModule: HULL_SEQUENCE_BYTES + 1,
      turretCounts: { ...asset.sector.turretCounts },
    },
  };
}

// ---------------------------------------------------------------------------
// The compiler
// ---------------------------------------------------------------------------

function compileHull(source, context) {
  const hull = source.hull ?? {};
  for(const key of Object.keys(hull))if(!["rows","length","turrets"].includes(key)) fail(context,"hull",`unknown field ${key}`);
  if (typeof hull !== "object" || Array.isArray(hull)) {
    fail(context, "hull", "must be an object with \"length\" (0-3) and \"turrets\" (0-3)");
  }
  if (hull.rows !== undefined && hull.length !== undefined) {
    fail(context, "hull", "names both \"rows\" and \"length\"; give one");
  }
  const turrets = requireInteger(context, "hull", "turrets", hull.turrets ?? 3, 0, 3);
  // Density step 3 is today's stations per row (owner, plan §8.2). Steps 0-2
  // keep their format slot but have no table until the owner defines one.
  if (turrets !== 3) {
    fail(context, "hull", `turret density ${turrets} is not defined yet; only 3 ` +
      "(today's stations per row) compiles (docs/plans/director-4.6.md §8.2)");
  }
  if (hull.rows !== undefined) {
    if (!Number.isInteger(hull.rows) || hull.rows<288 || hull.rows>HULL_MAX_ROWS || hull.rows%8!==0) {
      fail(context, "hull", `rows is ${JSON.stringify(hull.rows)}; allowed hull lengths ` +
        `are multiples of eight, 288..960 rows`);
    }
    return { rows: hull.rows, length: Math.max(0,HULL_ROW_STEPS.indexOf(hull.rows)), turrets };
  }
  const length = requireInteger(context, "hull", "length", hull.length ?? 3, 0, 3);
  return { rows: HULL_ROW_STEPS[length], length, turrets };
}

function waveMembers(wave, context, where) {
  if (wave.members !== undefined) {
    if (wave.archetype !== undefined || wave.escort !== undefined) {
      fail(context, where, "names both \"members\" and \"archetype\"/\"escort\"; give one form");
    }
    if (!Array.isArray(wave.members) || wave.members.length === 0) {
      fail(context, where, "\"members\" must be a non-empty array of archetype names");
    }
    const distinct = [...new Set(wave.members)];
    // Rule 10 (plan §5): one dominant archetype and at most one supporting.
    if (distinct.length > 2) {
      fail(context, where, `names ${distinct.length} distinct archetypes ` +
        `(${distinct.join(", ")}); a wave carries one dominant archetype and at most ` +
        "one supporting escort");
    }
    return { archetype: distinct[0], escort: distinct[1] ?? null };
  }
  if (wave.archetype === undefined) fail(context, where, "has no \"archetype\"");
  return { archetype: wave.archetype, escort: wave.escort ?? null };
}

// The sky by name, or 0 for "unset" (the format's old zero): white.
function requireSky(context, where, field, value) {
  if (value === 0) return SKY_PIXEL.white;
  if (typeof value !== "string" || !Object.hasOwn(SKY_PIXEL, value)) {
    fail(context, where, `${field} is ${JSON.stringify(value)}; the sky is one of ` +
      Object.keys(SKY_PIXEL).map((name) => `"${name}"`).join(", ") +
      " (the near-star pixel: white, the allied steel or yellow)");
  }
  return SKY_PIXEL[value];
}

// A wave's appearance: 0 (or absent) for the archetype's art, a look's name,
// or its slot number 1-3. Either way the slot must hold an authored look.
function requireAppearance(context, where, value) {
  if (value === undefined || value === 0) return 0;
  const looks = context.looks;
  let slot;
  if (typeof value === "string") {
    slot = looks.findIndex((name) => name === value) + 1;
    if (slot === 0) {
      fail(context, where, `appearance is "${value}"; the payload authors ` +
        (looks.length === 0 ? "no Light looks" :
          looks.map((name) => `"${name}"`).join(", ")));
    }
    return slot;
  }
  slot = requireInteger(context, where, "appearance", value, 0, LIGHT_LOOK_SLOTS);
  if (slot > looks.length) {
    fail(context, where, `appearance is ${slot}; the payload authors ${looks.length} ` +
      "Light look(s), so that slot is empty");
  }
  return slot;
}

function lightLookBytes(context, where, rows, neutralHighlight = false) {
  if (!Array.isArray(rows) || rows.length !== 8) {
    fail(context, where, "rows must be eight strings of eight pixels (. W S R)");
  }
  const bytes = Buffer.alloc(LIGHT_LOOK_BYTES);
  for (const [row, text] of rows.entries()) {
    if (typeof text !== "string" || !/^[.WSR]{8}$/.test(text)) {
      fail(context, where, `row ${row} is ${JSON.stringify(text)}; a row is eight pixels, ` +
        "each . (black), W (the level's highlight), S (structure) or R (hostile): S and R both " +
        "draw the region's hostile hue (VS65-185)");
    }
    for (const half of [0, 1]) {
      bytes[half * 8 + row] = [...text.slice(half * 4, half * 4 + 4)]
        .reduce((byte, pixel) => (byte << 2) | lightLookPixel(pixel, neutralHighlight), 0);
    }
  }
  if (bytes.every((byte) => byte === 0)) fail(context, where, "draws no pixel");
  return bytes;
}

// The payload page (plan §2.3, §8.3): the Light looks and the weapon looks.
function compilePayload(source, context) {
  const page = Buffer.alloc(LEVEL_PAYLOAD_BYTES);
  const payload = source.payload ?? {};
  if (typeof payload !== "object" || Array.isArray(payload)) {
    fail(context, "payload", "must be an object with \"appearances\" and \"weapons\"");
  }
  const appearances = payload.appearances ?? [];
  if (!Array.isArray(appearances) || appearances.length > LIGHT_LOOK_SLOTS) {
    fail(context, "payload", `appearances must be an array of at most ${LIGHT_LOOK_SLOTS} ` +
      "Light looks (appearance slots 1-3)");
  }
  const names = [];
  const neutralHighlight = highlightIsNeutral(source.look?.highlight ?? LEVEL_LOOK_DEFAULT_HIGHLIGHT);
  for (const [index, look] of appearances.entries()) {
    const where = `payload appearance ${index + 1}`;
    if (typeof look?.name !== "string" || !/^[a-z][a-z0-9-]*$/.test(look.name)) {
      fail(context, where, `name is ${JSON.stringify(look?.name)}; a look is named in ` +
        "lower case, so a wave can say which one it wears");
    }
    if (names.includes(look.name)) fail(context, where, `"${look.name}" is named twice`);
    names.push(look.name);
    lightLookBytes(context, where, look.rows, neutralHighlight)
      .copy(page, PAYLOAD_OFFSET.appearance + index * LIGHT_LOOK_BYTES);
  }
  const weapons = payload.weapons ?? [];
  if (!Array.isArray(weapons) || weapons.length > WEAPON_LOOKS) {
    fail(context, "payload", `weapons must be an array of at most ${WEAPON_LOOKS} looks`);
  }
  const classes = [];
  for (const [index, look] of weapons.entries()) {
    const where = `payload weapon ${index + 1}`;
    const target = requireName(context, where, "class", look?.class, WEAPON_LOOK_CLASS);
    if (classes.includes(target)) fail(context, where, `"${look.class}" has two looks`);
    classes.push(target);
    let rows;
    try {
      // fighter-weapons.json's own rules: eight 8-bit masks, the high nibble
      // only (the right phase is the glyph shifted two pixels) and never %11.
      rows = hostileWeaponGlyphRows(look.rows, "rows");
    } catch (error) {
      fail(context, where, error.message);
    }
    const offset = PAYLOAD_OFFSET.weaponGlyph + index * WEAPON_LOOK_BYTES;
    Buffer.from(rows).copy(page, offset);
    page[offset + 8] = target;
  }
  compileSummary(source, context).copy(page, PAYLOAD_OFFSET.summary);
  try {
    const look=compileHeavyLook(Object.hasOwn(payload, "heavyLook") ? payload.heavyLook : defaultArmouredRaiderLook());
    compileHeavyDamage(undefined,look); // every generated hole must exist in an override too
    look.copy(page, HEAVY_LOOK_OFFSET);
  } catch (error) {
    fail(context, "payload.heavyLook", error.message);
  }
  const hp=payload.appearanceHp??{};
  if(!hp||typeof hp!=="object"||Array.isArray(hp))fail(context,"payload.appearanceHp","must map appearance names to0..4 HP");
  for(const [name,value] of Object.entries(hp)) {
    const slot=names.indexOf(name)+1;
    if(slot===0||!Number.isInteger(value)||value<0||value>4)
      fail(context,"payload.appearanceHp","requires a named authored look and HP0..4 (0 inherits archetype)");
    page[LIGHT_HP_OFFSET+slot]=value;
  }
  return { page, looks: names, weaponClasses: classes };
}

// M5b-S3 (docs/plans/m5-loading-boss.md §5.6): boss_def. Bytes 0-1: the boss
// bonus in packed BCD, lo then hi, which the win adds to STATS_BONUS and the
// summary adds to the score. M5b-S4a-i (owner answer Q-B3): bytes 2-4, the
// hit-point scale per difficulty (EASY, MEDIUM, HARD) in quarters, -2..+2 as a
// two's-complement byte - x 1/2, 3/4, 1, 5/4, 3/2 - applied by the boss
// controller to every module's hit points and thresholds. M5b-S4b (owner
// decision Q5, 2026-10-06): bytes 5-7, a laser beam's damage in hull units per
// difficulty (EASY, MEDIUM, HARD), at most once per firing. The rest of the
// 62-B block stays zero for S5.
export const BOSS_DEF_HP_SCALE_OFFSET = 2;
export const BOSS_DEF_LASER_DAMAGE_OFFSET = 5;
// M5b-S4b.1 (owner decision D3, 2026-10-06): an emitter's warning (frames, 3
// bytes, EASY / MEDIUM / HARD) and its reload (frames, 16-bit: 3 low bytes,
// then 3 high bytes) per difficulty. M8 tunes the numbers.
export const BOSS_DEF_LASER_WARNING_OFFSET = 8;
export const BOSS_DEF_LASER_RELOAD_OFFSET = 11;
// Owner decision 2026-11-19: bytes 17-18, the tier's gun mask, lo then hi - a
// set bit is a module (in table order) that starts destroyed; boss_c_init reads
// it once at the install. 0 on tiers 2 and 3 and on every debug route.
export const BOSS_DEF_GUN_MASK_OFFSET = 17;
export const BOSS_LASER_WARNING_DEFAULTS = Object.freeze({ easy: 40, medium: 32, hard: 32 });
export const BOSS_LASER_RELOAD_DEFAULTS = Object.freeze({ easy: 300, medium: 225, hard: 150 });
export const BOSS_LASER_DAMAGE_DEFAULTS = Object.freeze({ easy: 5, medium: 10, hard: 10 });
export const BOSS_HP_SCALES = Object.freeze({ 0.5: -2, 0.75: -1, 1: 0, 1.25: 1, 1.5: 2 });
export const BOSS_HP_SCALE_DEFAULTS = Object.freeze({ easy: 0.75, medium: 1, hard: 1.25 });
function compileBossDef(source, context, bossId) {
  const block = Buffer.alloc(PAYLOAD_BLOCK_BYTES.bossDef);
  if (bossId === 0) {
    if (source.bossDef !== undefined) {
      fail(context, "bossDef", "is given but the level names no boss");
    }
    return block;
  }
  const def = source.bossDef;
  if (typeof def !== "object" || def === null || Array.isArray(def)) {
    fail(context, "bossDef", `the level names boss ${bossId} but carries no bossDef ` +
      "{ \"bonus\": score units }");
  }
  const bonus = requireInteger(context, "bossDef", "bonus", def.bonus, 0, 9999);
  const digits = String(bonus).padStart(4, "0");
  block[0] = Number.parseInt(digits.slice(2), 16);
  block[1] = Number.parseInt(digits.slice(0, 2), 16);
  const hpScale = { ...BOSS_HP_SCALE_DEFAULTS, ...(def.hpScale ?? {}) };
  ["easy", "medium", "hard"].forEach((difficulty, index) => {
    const quarters = BOSS_HP_SCALES[hpScale[difficulty]];
    if (quarters === undefined) {
      fail(context, "bossDef", `hpScale.${difficulty} is ${JSON.stringify(hpScale[difficulty])}; ` +
        `it is one of ${Object.keys(BOSS_HP_SCALES).join(", ")}`);
    }
    block[BOSS_DEF_HP_SCALE_OFFSET + index] = quarters & 0xff;
  });
  const laserDamage = { ...BOSS_LASER_DAMAGE_DEFAULTS, ...(def.laserDamage ?? {}) };
  ["easy", "medium", "hard"].forEach((difficulty, index) => {
    block[BOSS_DEF_LASER_DAMAGE_OFFSET + index] = requireInteger(context, "bossDef",
      `laserDamage.${difficulty}`, laserDamage[difficulty], 1, 10);
  });
  const laserWarning = { ...BOSS_LASER_WARNING_DEFAULTS, ...(def.laserWarning ?? {}) };
  const laserReload = { ...BOSS_LASER_RELOAD_DEFAULTS, ...(def.laserReload ?? {}) };
  // At most 85 frames: laser_place (src/hybrid/boss.s) takes the frames left x 3
  // in one byte for the warning line's thirds (VS65-52).
  ["easy", "medium", "hard"].forEach((difficulty, index) => {
    block[BOSS_DEF_LASER_WARNING_OFFSET + index] = requireInteger(context, "bossDef",
      `laserWarning.${difficulty}`, laserWarning[difficulty], 4, 85);
    const reload = requireInteger(context, "bossDef", `laserReload.${difficulty}`, laserReload[difficulty], 1, 0xffff);
    block[BOSS_DEF_LASER_RELOAD_OFFSET + index] = reload & 0xff;
    block[BOSS_DEF_LASER_RELOAD_OFFSET + 3 + index] = reload >> 8;
  });
  // The mask is the campaign tier's, never authored: a raw number could start
  // a mechanic's switch or the last weapon destroyed (review VS65-34 REV-M7-03).
  if (Object.hasOwn(def, "gunMask")) {
    fail(context, "bossDef", "gunMask is set by the campaign tier (campaign.json bossTiers " +
      "disabledGuns, by module name), not authored");
  }
  const gunMask = def[TIER_GUN_MASK] ?? 0;
  block[BOSS_DEF_GUN_MASK_OFFSET] = gunMask & 0xff;
  block[BOSS_DEF_GUN_MASK_OFFSET + 1] = gunMask >> 8;
  return block;
}

// The look block takes the former boss_def tail. Byte zero encodes COLPF0
// relative to the default so pre-existing level images still read as white.
function compileLevelLook(look, context) {
  const block = Buffer.alloc(PAYLOAD_BLOCK_BYTES.look);
  if (look === undefined) return block;
  if (typeof look !== "object" || look === null || Array.isArray(look)) {
    fail(context, null, "look must be an object");
  }
  for (const field of Object.keys(look)) {
    if (field !== "highlight" && field !== "steel" && field !== "bomber") fail(context, null, `unknown look field ${field}`);
  }
  if (look.highlight !== undefined) {
    block[0] = requireInteger(context, null, "look.highlight", look.highlight, 0, 255) ^
      LEVEL_LOOK_DEFAULT_HIGHLIGHT;
  }
  // VS65-132: look.steel is the level's allied steel (COLPF1). It is not part
  // of this block: the build stamps it into the level image's hull block
  // (scripts/build.mjs, alliedColpf1ForLevel), the byte publish_level_hull_style
  // has always read. Hue 8 only: the boss colour rules measure every boss
  // palette against the steel's hue (tests/boss-art.test.mjs).
  if (look.steel !== undefined) {
    const steel = requireInteger(context, null, "look.steel", look.steel, 0, 255);
    if ((steel & 0xf0) !== ALLIED_STEEL_HUE) {
      fail(context, null, `look.steel is $${steel.toString(16)}; the allied steel keeps hue 8 ($80-$8F)`);
    }
  }
  // VS65-185: the region's Bomber (applyCampaignLevel copies regions[].bomber
  // in). A level outside the campaign keeps zeros: test fixtures only.
  if (look.bomber !== undefined) {
    const full = typeof look.bomber === "string" && /^[$][0-9A-Fa-f]{2}$/.test(look.bomber)
      ? Number.parseInt(look.bomber.slice(1), 16)
      : requireInteger(context, null, "look.bomber", look.bomber, 0, 255);
    if (!HOSTILE_HUES.includes(full >> 4)) {
      fail(context, null, `look.bomber is $${full.toString(16)}; an enemy wears a hostile hue (2-6): never the ally's, never the capsule's gold`);
    }
    if ((full & 0x0f) < 4 || (full & 0x0f) > 8 || (full & 1)) {
      fail(context, null, `look.bomber is $${full.toString(16)}; the full-HP luminance is 4-8, so HP 2 and the +${BOMBER_FLASH_LUMA} flash stay in its hue`);
    }
    if ((full >> 4) === (BOMBER_CRITICAL_COLOUR >> 4)) {
      fail(context, null, `look.bomber is $${full.toString(16)}; it shares the critical colour's hue`);
    }
    Buffer.from(bomberRamp(full)).copy(block, LEVEL_LOOK_BOMBER_RAMP_OFFSET - PAYLOAD_OFFSET.look);
  }
  return block;
}

export const ALLIED_STEEL_HUE = 0x80;

// VS65-132: the level's own allied steel, or null for the region's (campaign.json).
export function levelLookSteel(source) {
  return Number.isInteger(source?.look?.steel) ? source.look.steel : null;
}

// M5a-S2: the summary block. Every pair is ordered so each tier is reachable:
// the second accuracy tier at or above the first, the second time limit and
// lives bound at or below the first.
function compileSummary(source, context) {
  const summary = { ...SUMMARY_DEFAULTS, ...(source.summary ?? {}) };
  const where = "summary";
  const pair = (field, low, high) => {
    const value = summary[field];
    if (!Array.isArray(value) || value.length !== 2) {
      fail(context, where, `summary ${field} must be a pair`);
    }
    value.forEach((entry) => requireInteger(context, where, `summary ${field}`, entry, low, high));
    return value;
  };
  const accuracy = pair("accuracyPercent", 0, 100);
  const time = pair("timeSeconds", 0, 0xffff);
  const lives = pair("livesLost", 0, 255);
  if (accuracy[1] < accuracy[0]) fail(context, where, "summary accuracyPercent must rise");
  if (time[1] > time[0]) fail(context, where, "summary timeSeconds must fall");
  if (lives[1] > lives[0]) fail(context, where, "summary livesLost must fall");
  requireInteger(context, where, "summary bonusPerTier", summary.bonusPerTier, 0, 99);
  const bcd = Number.parseInt(String(summary.bonusPerTier), 16);
  return Buffer.from([accuracy[0], accuracy[1], time[0] & 0xff, time[0] >> 8,
    time[1] & 0xff, time[1] >> 8, lives[0], lives[1], bcd, 0]);
}

function compileBonusPickups(raw, context, where) {
  const records = raw.bonusPickups;
  if (!Array.isArray(records) || records.length < 1 || records.length > BONUS_PICKUP_BYTES / 3) {
    fail(context, where, "bonusPickups must contain 1–4 records");
  }
  const bytes = Buffer.alloc(BONUS_PICKUP_BYTES);
  let previousRow = -BONUS_PICKUP_GAP_ROWS;
  for (const [index, record] of records.entries()) {
    const at = `${where} pickup ${index + 1}`;
    if (!record || typeof record !== "object" || Array.isArray(record)) {
      fail(context, at, "must be a row/hpos/type record");
    }
    const row = requireInteger(context, at, "row", record.row, HULL_MODULE_ROWS, raw.rows - HULL_MODULE_ROWS);
    if (row % HULL_MODULE_ROWS || row - previousRow < BONUS_PICKUP_GAP_ROWS) {
      fail(context, at, `rows must be on module boundaries and at least ${BONUS_PICKUP_GAP_ROWS} rows apart in increasing order`);
    }
    const hpos = requireInteger(context, at, "hpos", record.hpos, BONUS_PICKUP_MIN_HPOS, BONUS_PICKUP_MAX_HPOS);
    const type = requireName(context, at, "type", record.type, BONUS_PICKUP_TYPE);
    bytes.set([row / HULL_MODULE_ROWS, hpos, type], index * 3);
    previousRow = row;
  }
  return bytes;
}

function compileSectors(source, context, warnings) {
  if (!Array.isArray(source.sectors) || source.sectors.length === 0) {
    fail(context, "sectors", "must be a non-empty array");
  }
  if (source.sectors.length > MAX_SECTORS) {
    fail(context, "sectors", `there are ${source.sectors.length}; the core page holds ` +
      `${MAX_SECTORS}`);
  }
  const sectors = [];
  const waves = [];
  let bonusBytes;
  let bossSectorIndex = -1;
  for (const [index, raw] of source.sectors.entries()) {
    const where = `sector ${index + 1}`;
    const kindName = raw.kind ?? "space";
    const kind = requireName(context, where, "kind", kindName, SECTOR_KIND);
    const isSpace = kind === SECTOR_KIND.space;
    const subtypeName = raw.subtype ?? (isSpace ? "swarm" : undefined);
    const subtype = isSpace
      ? requireName(context, where, "subtype", subtypeName, SECTOR_SUBTYPE)
      : 0;
    const asteroid = subtype === SECTOR_SUBTYPE.asteroid;
    if (asteroid && (source.level === 1 || index === source.sectors.length - 1)) {
      fail(context, where, "an asteroid run requires a later level and a following sector");
    }
    if (asteroid && bonusBytes !== undefined) {
      fail(context, where, "only one asteroid run fits the level bonus descriptor");
    }
    if (!asteroid && raw.bonusPickups !== undefined) {
      fail(context, where, "bonusPickups belong to an asteroid sector");
    }
    if (!isSpace && raw.subtype !== undefined) {
      fail(context, where, `is a ${kindName} sector; only a space sector takes a subtype`);
    }
    if (kind === SECTOR_KIND.boss) {
      if (index !== source.sectors.length - 1) {
        fail(context, where, "is a boss sector but not the last one; a boss ends the level");
      }
      bossSectorIndex = index;
    }

    // sector_len: rows/8. CAPITAL and BOSS ignore it - the hull traversal and
    // the boss's death are their clocks (plan §2.2).
    let lenModules = 0;
    if (isSpace) {
      const rows = raw.rows;
      if (!Number.isInteger(rows) || rows < HULL_MODULE_ROWS || rows > 255 * HULL_MODULE_ROWS ||
        rows % HULL_MODULE_ROWS !== 0) {
        fail(context, where, `rows is ${JSON.stringify(rows)}; a space sector runs a ` +
          `multiple of ${HULL_MODULE_ROWS} rows, ${HULL_MODULE_ROWS}..${255 * HULL_MODULE_ROWS}`);
      }
      lenModules = rows / HULL_MODULE_ROWS;
    } else if (raw.rows !== undefined) {
      fail(context, where, `is a ${kindName} sector; its length is the hull traversal, ` +
        "not an authored row count");
    }

    // The archetype mask - R3.
    const names = raw.archetypes ?? [];
    if (!Array.isArray(names)) fail(context, where, "\"archetypes\" must be an array of names");
    let mask = 0;
    for (const name of names) {
      const archetypeIndex = requireName(context, where, "archetypes", name, ARCHETYPE_INDEX);
      // Owner decision 1 (plan §11): per-sector enemy selection is
      // non-capital only. A capital sector's Light and Heavy ceilings are
      // zero, so an archetype there could never be admitted.
      if (kind === SECTOR_KIND.capital) {
        fail(context, where, `is a capital sector and names "${name}"; capital sectors ` +
          "carry no Light and no Heavy in 1.0 (owner decision, plan §11 item 1)");
      }
      // M5b-S3: the boss sector has no Heavy (owner decision, plan §1.1); its
      // PMG players P1/P2 are free and the missiles are the lasers' (S4).
      if (kind === SECTOR_KIND.boss && ARCHETYPE_CLASS[name] === "heavy") {
        fail(context, where, `is a boss sector and names the Heavy archetype "${name}"; ` +
          "the boss sector admits at most one Light and no Heavy");
      }
      // A SWARM sector has no Heavy slot at all (SUBTYPE_CEILING), so a Heavy
      // archetype in its mask is a level that cannot play as it reads.
      if (isSpace && subtype === SECTOR_SUBTYPE.swarm && ARCHETYPE_CLASS[name] === "heavy") {
        fail(context, where, `is a swarm sector and names the Heavy archetype "${name}"; ` +
          "Heavy formations belong to an elite sector");
      }
      mask |= 1 << archetypeIndex;
    }

    // Packed caps - low nibble Light, high nibble Heavy (plan §2.2).
    const lights = requireInteger(context, where, "lights", raw.lights ?? 0,
      0, MAX_REQUESTED_LIGHT);
    const heavies = requireInteger(context, where, "heavies", raw.heavies ?? 0,
      0, MAX_REQUESTED_HEAVY);
    const ceilingKey = isSpace
      ? `space/${Object.keys(SECTOR_SUBTYPE)[subtype]}`
      : kindName;
    const ceiling = SUBTYPE_CEILING[ceilingKey];
    if (lights > ceiling.light) {
      warnings.push(`${context.file} ${where}: asks for ${lights} Lights; a ${ceilingKey} ` +
        `sector admits ${ceiling.light} and the runtime clamps`);
    }
    if (heavies > ceiling.heavy) {
      warnings.push(`${context.file} ${where}: asks for ${heavies} Heavy formations; a ` +
        `${ceilingKey} sector admits ${ceiling.heavy} and the runtime clamps`);
    }

    const hazards = raw.hazards ?? {};
    const debris = requireInteger(context, where, "hazards.debris", hazards.debris ?? 0, 0, 2);
    const debrisStep = requireInteger(context, where, "hazards.debrisStep",
      hazards.debrisStep ?? 0, 0, 15);
    const pickups = requireBoolean(context, where, "hazards.pickups", hazards.pickups, false);
    const broadside = requireBoolean(context, where, "hazards.broadside",
      hazards.broadside, false);

    const look = raw.look ?? {};
    const starColour = look.stars === undefined
      ? context.sky
      : requireSky(context, where, "look.stars", look.stars);
    const nebula = requireBoolean(context, where, "look.nebula", look.nebula, false);
    if (nebula) {
      fail(context, where, "look.nebula is true; the nebula (budget-1.0 M2 variant S3) is " +
        "not built, so a sector cannot ask for one (docs/plans/director-4.6.md §8.3)");
    }
    const variant = requireInteger(context, where, "look.variant", look.variant ?? 0, 0, 7);

    const sectorWaves = raw.waves ?? [];
    if (!Array.isArray(sectorWaves)) fail(context, where, "\"waves\" must be an array");
    if (asteroid) {
      if (debris !== 1 || pickups || broadside) {
        fail(context, where, "an asteroid run uses sparse debris and no ordinary hazards");
      }
      if (lights || heavies || mask || sectorWaves.length) {
        fail(context, where, "an asteroid run cannot admit enemies or waves");
      }
      bonusBytes = compileBonusPickups(raw, context, where);
    }
    const waveFirst = waves.length;
    if (waveFirst + sectorWaves.length > MAX_WAVES) {
      fail(context, where, `takes the level past ${MAX_WAVES} waves; the core page holds ` +
        `${MAX_WAVES}`);
    }
    for (const [waveIndex, wave] of sectorWaves.entries()) {
      const waveWhere = `${where} wave ${waveIndex + 1}`;
      const { archetype, escort } = waveMembers(wave, context, waveWhere);
      for (const [role, name] of [["archetype", archetype], ["escort", escort]]) {
        if (name === null) continue;
        const archetypeIndex = requireName(context, waveWhere, role, name, ARCHETYPE_INDEX);
        if ((mask & (1 << archetypeIndex)) === 0) {
          fail(context, waveWhere, `names "${name}", which is outside the sector's ` +
            "archetype mask; every wave must name an archetype the sector allows");
        }
      }
      const waveClass = ARCHETYPE_CLASS[archetype];
      // Roadmap 4.6 step 2. For a HEAVY wave the second member is read at
      // runtime as the LIGHT ESCORT (plan §2.2: wave_member_offset is the
      // escort archetype offset), and encounter_light_admit puts that record
      // into a Light slot. A Heavy record there would be a Heavy archetype
      // driven by the character renderer with no PMG player, which the
      // AGENTS.md class invariant forbids outright - so the file is rejected
      // here rather than mis-rendered at runtime.
      if (waveClass === "heavy" && escort !== null && ARCHETYPE_CLASS[escort] !== "light") {
        fail(context, waveWhere, `is a Heavy wave escorted by "${escort}", which is a ` +
          "Heavy archetype; a Heavy formation's escort is a Light, because PMG players " +
          "P1/P2 are the formation's own (AGENTS.md enemy-class invariant)");
      }
      // A LIGHT wave has no escort at all: its members are admitted one at a
      // time by the window's stepper, which reads one archetype.
      if (waveClass === "light" && escort !== null) {
        fail(context, waveWhere, `is a Light wave naming a second archetype ("${escort}"); ` +
          "an escort belongs to a Heavy formation");
      }
      const row = wave.row;
      if (!Number.isInteger(row) || row < 0 || row > 255 * HULL_MODULE_ROWS ||
        row % HULL_MODULE_ROWS !== 0) {
        fail(context, waveWhere, `row is ${JSON.stringify(row)}; a wave arms on a ` +
          `multiple of ${HULL_MODULE_ROWS} rows, 0..${255 * HULL_MODULE_ROWS}`);
      }
      // M5b-S3 (Q1): the world scroll stops in the boss sector, so its row
      // clock never advances and only a row-0 wave can ever arm (the install
      // arms it once the boss is in).
      if (kind === SECTOR_KIND.boss && row !== 0) {
        fail(context, waveWhere, `arms at row ${row}; the world stops in a boss sector, ` +
          "so its waves arm on row 0");
      }
      if (isSpace && row >= lenModules * HULL_MODULE_ROWS) {
        fail(context, waveWhere, `arms at row ${row}, at or past the sector's own ` +
          `${lenModules * HULL_MODULE_ROWS} rows`);
      }
      const count = requireInteger(context, waveWhere, "count", wave.count ?? 1, 1, 255);
      const floor = SPACING_FLOOR[waveClass];
      const spacing = wave.spacing ?? floor;
      if (!Number.isInteger(spacing) || spacing > 255) {
        fail(context, waveWhere, `spacing is ${JSON.stringify(spacing)}; it must be an ` +
          "integer in 0..255 frames");
      }
      if (spacing < floor) {
        fail(context, waveWhere, `asks for ${spacing} frames between members; the ` +
          `${waveClass} class floor is ${floor}`);
      }
      const entry = wave.entry ?? Math.trunc((ENTRY_COLUMN_MIN + ENTRY_COLUMN_MAX) / 2);
      if (!Number.isInteger(entry) || entry < ENTRY_COLUMN_MIN || entry > ENTRY_COLUMN_MAX) {
        fail(context, waveWhere, `entry column is ${JSON.stringify(entry)}; the playfield ` +
          `admits ${ENTRY_COLUMN_MIN}..${ENTRY_COLUMN_MAX}`);
      }
      const appearance = requireAppearance(context, waveWhere, wave.appearance);
      // A Heavy formation is PMG art; its appearance re-skins the Light escort
      // (plan §8.3 item 6), so a Heavy wave with no escort has nothing to wear it.
      if (appearance !== 0 && waveClass === "heavy" && escort === null) {
        fail(context, waveWhere, `names appearance ${JSON.stringify(wave.appearance)} but ` +
          "has no Light escort; a Heavy wave's appearance re-skins its escort, and the " +
          "Heavy pair keeps its PMG art");
      }
      const mirror = requireBoolean(context, waveWhere, "mirror", wave.mirror, false);
      const onCleared = requireBoolean(context, waveWhere, "afterCleared",
        wave.afterCleared, false);
      const fireMode = wave.fire ?? "normal";
      const fireBits = new Map([["normal",0],["volley",0x40],["column",0x80],["volley-column",0xc0]]).get(fireMode);
      if (fireBits === undefined) fail(context,waveWhere,"fire must be normal, volley, column or volley-column");
      if (wave.fire !== undefined && wave.path === undefined)
        fail(context,waveWhere,"fire envelopes require a free Light path wave");
      if (wave.path !== undefined) {
        if(waveClass!=="light" || !isSpace)
          fail(context,waveWhere,"a path requires a free Light wave in SPACE");
        if(wave.loops)fail(context,waveWhere,"path and Interceptor loops cannot be combined");
        if(entry%4)fail(context,waveWhere,"path entry must be a four-HPOS cell");
        if(subtype===SECTOR_SUBTYPE.elite)warnings.push(`${context.file} ${waveWhere}: path shares the ELITE budget; measure Heavy/path coincidences`);
      }
      // feat/interceptor-standoff (the owner's smoke of 2026-10-11): how many
      // times an Interceptor of this wave climbs to the top-hold row and dives
      // back to its standoff before it leaves. Only an Interceptor flies it, so
      // the wave's Light - its archetype, or a Heavy wave's escort - must be one.
      // After the last loop it climbs out upward, as one that never loops.
      const loops = requireInteger(context, waveWhere, "loops", wave.loops ?? 0, 0, 3);
      if (loops !== 0 && (waveClass === "heavy" ? escort : archetype) !== "interceptor") {
        fail(context, waveWhere, `asks for ${loops} loop(s); only an Interceptor loops, ` +
          "and this wave's Light is not one");
      }
      // M3-H Option A: bit 5 is a Raider data profile, never an escort bit.
      const heavyKind = wave.kind ?? "assault";
      if (!["assault", "armoured"].includes(heavyKind)) {
        fail(context, waveWhere, `unknown Heavy kind ${JSON.stringify(heavyKind)}`);
      }
      if (wave.kind !== undefined && (waveClass !== "heavy" || archetype !== "raider" || kind === SECTOR_KIND.boss)) {
        fail(context, waveWhere, "kind belongs only to Raider Heavy waves outside boss sectors");
      }
      let motion = waveClass === "heavy" ? 0 : 0xff;
      if (wave.hold !== undefined) {
        const hold = wave.hold;
        if (!hold || typeof hold !== "object" || Array.isArray(hold) ||
            Object.keys(hold).some(k => !["row", "frames"].includes(k))) {
          fail(context, waveWhere, "hold must contain only row and frames");
        }
        if (waveClass !== "heavy" || (archetype === "raider" && heavyKind !== "armoured") || kind === SECTOR_KIND.boss) {
          fail(context, waveWhere, "hold requires a Bomber or armoured Raider Heavy wave outside a boss sector");
        }
        const holdRow = hold.row, frames = hold.frames;
        if (!Number.isInteger(holdRow) || holdRow < 24 || holdRow > 136 || (holdRow - 24) % 16 !== 0 ||
            (archetype === "raider" && ![24, 40].includes(holdRow))) {
          fail(context, waveWhere, "hold row must be 24+16*n (24..136), or 24/40 for a Raider");
        }
        if (!Number.isInteger(frames) || frames < 16 || frames > 240 || frames % 16 !== 0) {
          fail(context, waveWhere, "hold frames must be a multiple of 16 in 16..240");
        }
        motion = ((holdRow - 24) / 16 << 4) | frames / 16;
      }
      // wave_flags: bits 0-1 appearance slot, bit 2 mirror, bit 3 Heavy class,
      // bit 4 after-cleared, bit 5 armoured Raider,
      // bits6-7: path-Light fire modes, otherwise Interceptor loops (Q4A).
      const flags = appearance | (mirror ? 0x04 : 0) |
        (waveClass === "heavy" ? 0x08 : 0) | (onCleared ? 0x10 : 0) |
        (heavyKind === "armoured" ? 0x20 : 0) | (wave.path !== undefined ? fireBits : loops << 6);
      waves.push({
        sector: index + 1, row, flags, count, spacing, entry, appearance, mirror,
        onCleared, loops, archetype, escort, class: waveClass, kind: heavyKind, motion, path:wave.path, hold: wave.hold ?? null,
        rowModules: row / HULL_MODULE_ROWS,
        archetypeOffset: ARCHETYPE_INDEX[archetype] * ARCHETYPE_RECORD_BYTES,
        escortOffset: escort === null
          ? NO_ESCORT
          : ARCHETYPE_INDEX[escort] * ARCHETYPE_RECORD_BYTES,
      });
    }

    sectors.push({
      index, kind, kindName, subtype, subtypeName: isSpace ? subtypeName : null,
      lenModules, rows: lenModules * HULL_MODULE_ROWS, mask, archetypes: [...names],
      lights, heavies, effectiveLights: Math.min(lights, ceiling.light),
      effectiveHeavies: Math.min(heavies, ceiling.heavy),
      debris, debrisStep, pickups, broadside, starColour, nebula, variant,
      waveFirst, waveCount: sectorWaves.length,
    });
  }
  return { sectors, waves, bossSectorIndex, bonusBytes };
}

export function compileLevel(source, { hullAsset, file = "level.json" } = {}) {
  const context = { file };
  const warnings = [];
  if (typeof source !== "object" || source === null || Array.isArray(source)) {
    fail(context, null, "must be a JSON object");
  }
  let chainExpansions;
  try { const expanded=expandWaveChains(source);source=expanded.source;chainExpansions=expanded.expansions; }
  catch(error) { fail(context,null,error.message); }
  const level = requireInteger(context, null, "level", source.level, 1, MAX_LEVEL_NUMBER);
  const seed = requireInteger(context, null, "seed", source.seed ?? 1, 1, 255);
  const stars = source.stars === undefined
    ? SKY_PIXEL.white
    : requireSky(context, null, "stars", source.stars);
  const nebula = requireInteger(context, null, "nebula", source.nebula ?? 0, 0, 255);
  if (nebula !== 0) {
    fail(context, null, `nebula is ${nebula}; the nebula (budget-1.0 M2 variant S3) is not ` +
      "built (docs/plans/director-4.6.md §8.3)");
  }
  context.sky = stars;
  const payloadPage = compilePayload(source, context);
  context.looks = payloadPage.looks;
  const bossId = requireInteger(context, null, "boss", source.boss ?? 0, 0, 255);
  const pickupPolicy = requireInteger(context, null, "pickupPolicy",
    source.pickupPolicy ?? 3, 0, 255);
  const debrisDensity = requireInteger(context, null, "debrisDensity",
    source.debrisDensity ?? 0, 0, 255);
  const spacingScale = requireInteger(context, null, "spacingScale",
    source.spacingScale ?? 0, 0, 255);
  const debugStartSector = requireInteger(context, null, "debugStartSector",
    source.debugStartSector ?? 0, 0, MAX_SECTORS - 1);

  const hull = compileHull(source, context);
  const { sectors, waves, bossSectorIndex, bonusBytes } = compileSectors(source, context, warnings);
  let paths;
  try { paths=packWavePaths(waves,source.payload?.paths); }
  catch(error) { fail(context,"paths",error.message); }
  if (bossId !== 0 && bossSectorIndex < 0) {
    fail(context, null, `names boss ${bossId} but no sector has kind "boss"`);
  }
  if (debugStartSector >= sectors.length) {
    fail(context, null, `debugStartSector is ${debugStartSector}; the level has ` +
      `${sectors.length} sectors`);
  }

  const { page: geometryPage, geometry } = compileGeometryPage(hull, hullAsset, context);

  const islandPage = compileIslandExtension(source,hull,geometry);
  bonusBytes?.copy(islandPage, BONUS_PICKUP_OFFSET);
  writeCapitalFeatures(islandPage, source, geometry,
    geometryPage.subarray(GEOMETRY_OFFSET.alliedSequence, GEOMETRY_OFFSET.enemySequence));
  const core = Buffer.alloc(LEVEL_CORE_BYTES);
  core[0] = LEVEL_CORE_MAGIC;
  core[1] = level;
  core[2] = sectors.length;
  core[3] = waves.length;
  core[4] = seed;
  core[5] = stars;
  core[6] = nebula;
  core[7] = bossId;
  core[8] = hull.length;
  core[9] = pickupPolicy;
  core[10] = debrisDensity;
  core[11] = spacingScale;
  core[12] = debugStartSector;
  const lastSpaceSector = sectors.findLastIndex((sector) =>
    sector.kind === SECTOR_KIND.space && sector.subtype !== SECTOR_SUBTYPE.asteroid);
  for (const sector of sectors) {
    const last = sector.index === sectors.length - 1 ? 0x80 : 0;
    core[SECTOR_ARRAY_OFFSET.kind + sector.index] =
      sector.kind | (sector.subtype << 4) | last |
      (sector.index === lastSpaceSector ? 0x40 : 0);
    core[SECTOR_ARRAY_OFFSET.len + sector.index] = sector.lenModules;
    core[SECTOR_ARRAY_OFFSET.caps + sector.index] = sector.lights | (sector.heavies << 4);
    core[SECTOR_ARRAY_OFFSET.archetypes + sector.index] = sector.mask;
    core[SECTOR_ARRAY_OFFSET.hazards + sector.index] = sector.debris |
      (sector.pickups ? 0x04 : 0) | (sector.broadside ? 0x08 : 0) | (sector.debrisStep << 4);
    core[SECTOR_ARRAY_OFFSET.waveFirst + sector.index] = sector.waveFirst;
    core[SECTOR_ARRAY_OFFSET.waveCount + sector.index] = sector.waveCount;
    core[SECTOR_ARRAY_OFFSET.look + sector.index] = sector.starColour |
      (sector.nebula ? 0x10 : 0) | (sector.variant << 5);
  }
  for (const [index, wave] of waves.entries()) {
    core[WAVE_ARRAY_OFFSET.row + index] = wave.rowModules;
    core[WAVE_ARRAY_OFFSET.flags + index] = wave.flags;
    core[WAVE_ARRAY_OFFSET.archetype + index] = wave.archetypeOffset;
    core[WAVE_ARRAY_OFFSET.path + index] = wave.motion;
    core[WAVE_ARRAY_OFFSET.count + index] = wave.count;
    core[WAVE_ARRAY_OFFSET.spacing + index] = wave.spacing;
    core[WAVE_ARRAY_OFFSET.entry + index] = wave.entry;
    core[WAVE_ARRAY_OFFSET.memberOffset + index] = wave.escortOffset;
  }

  const payload = payloadPage.page;
  paths.copy(payload,PAYLOAD_OFFSET.path);
  compileBossDef(source, context, bossId).copy(payload, PAYLOAD_OFFSET.bossDef);
  compileLevelLook(source.look, context).copy(payload, PAYLOAD_OFFSET.look);

  const timeline=waveTimeline(sectors,waves,payload.subarray(PAYLOAD_OFFSET.path,PAYLOAD_OFFSET.path+96),hullAsset);
  for(const expansion of chainExpansions) for(const difficulty of timeline[expansion.sector-1].difficulties)
    if(difficulty.rows.some(row=>row.mayCutAtSectorEnd))
      warnings.push(`${file} sector ${expansion.sector} chain ${expansion.name}: ${difficulty.difficulty} no-fire model may cut a wave at the sector end`);
  // VS65-107: per-level enemy surface glyphs, stamped over the region's hull
  // block by the build (scripts/capital-hulls.mjs applyHullGreebles).
  const hullGreebles = source.hullGreebles ?? null;
  if (hullGreebles !== null && (typeof hullGreebles !== "object" || Array.isArray(hullGreebles))) {
    fail(context, null, "hullGreebles must be an object of enemy surface glyph names");
  }
  return {
    level, seed, hull, geometry, sectors, waves, warnings, core, payload,
    chainExpansions, timeline, hullGreebles,
    looks: payloadPage.looks, weaponClasses: payloadPage.weaponClasses,
    pages: { core, payload, geometry: geometryPage, islands: islandPage },
  };
}

let cachedHullAsset = null;
export function defaultHullAsset() {
  if (cachedHullAsset === null) {
    cachedHullAsset = compileCapitalHulls(loadCapitalHullsDefinition(
      path.join(rootDirectory, "assets", "graphics", "capital-hulls.json")));
  }
  return cachedHullAsset;
}

export function compileLevelFile(filePath, { hullAsset = null } = {}) {
  return compileLevel(loadLevelSource(filePath), {
    hullAsset: hullAsset ?? defaultHullAsset(),
    file: path.basename(filePath),
  });
}

// ---------------------------------------------------------------------------
// npm run levels:check
// ---------------------------------------------------------------------------

function main() {
  const files = listLevelSources();
  if (files.length === 0) {
    console.error("no levels in assets/levels/");
    process.exitCode = 1;
    return;
  }
  const hullAsset = defaultHullAsset();
  let failed = 0;
  const campaign = loadCampaign();
  const bosses = loadCampaignBossOrder().map(asset =>
    compileBossRegion(loadBossRegionDraft(bossRegionDirectory(rootDirectory, asset))));
  const runs = [
    ...campaign.levels.map(entry => ({
      entry, file: path.join(rootDirectory, "assets/levels", entry.source),
    })),
    ...files.map(file => ({ file })),
    { entry: campaign.levels[lateAsteroidStart.level - 1], lateAsteroid: true,
      file: path.join(rootDirectory, "assets/levels", campaign.levels[lateAsteroidStart.level - 1].source) },
  ];
  for (const { file, entry, lateAsteroid } of runs) {
    const name = entry ? `campaign ${entry.id} ← ${entry.source}${lateAsteroid ? " (late fixture)" : ""}`
      : path.relative(rootDirectory, file);
    try {
      const source = loadLevelSource(file);
      const compiled = entry
        ? checkCampaignLevel(source, entry, file, { hullAsset, bosses, lateAsteroid, campaign })
        : compileLevel(source, { hullAsset, file });
      const problem = sectorTransitionProblem(compiled);
      if (problem) fail({ file }, null, problem);
      for (const warning of compiled.warnings) console.warn(`warning  ${warning}`);
      console.log(`ok       ${name}: ${compiled.sectors.length} sectors, ` +
        `${compiled.waves.length} waves, ${compiled.geometry.hullRows}-row hull`);
    } catch (error) {
      console.error(`REJECTED ${name}: ${error.message}`);
      failed += 1;
    }
  }
  if (failed !== 0) process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}

// ---------------------------------------------------------------------------
// Generated contracts - roadmap 4.6 step 2
//
// The Director reads the core page by absolute offset. Those offsets are
// computed above, from MAX_SECTORS and MAX_WAVES, and they are the ONE place
// the layout is decided: the C reader and the ca65 ABI both take them from
// here through these two generators, so a change to the page layout cannot
// leave a hand-written offset behind in src/.
// ---------------------------------------------------------------------------

const GENERATED_BANNER =
  "; Generated by scripts/level-compiler.mjs - do not edit.\n" +
  "; Roadmap 4.6 step 2: the LevelDef core page contract.\n";

export function renderLevelDefCa65Include() {
  const lines = [GENERATED_BANNER.trimEnd(), ""];
  lines.push(`LEVEL_CORE_ADDRESS = $${LEVEL_CORE_ADDRESS.toString(16).toUpperCase()}`);
  lines.push(`LEVEL_CORE_BYTES = ${LEVEL_CORE_BYTES}`);
  lines.push(`LEVEL_CORE_MAGIC = $${LEVEL_CORE_MAGIC.toString(16).toUpperCase().padStart(2, "0")}`);
  lines.push(`LEVEL_PAYLOAD_ADDRESS = $${LEVEL_PAYLOAD_ADDRESS.toString(16).toUpperCase()}`);
  lines.push(`LEVEL_GEOMETRY_ADDRESS = $${LEVEL_GEOMETRY_ADDRESS.toString(16).toUpperCase()}`);
  // Roadmap 4.6 step 5: the payload blocks the Light install and the hostile
  // glyph builder read (plan §8.3).
  lines.push(`LEVEL_PAYLOAD_APPEARANCE = ` +
    `$${(LEVEL_PAYLOAD_ADDRESS + PAYLOAD_OFFSET.appearance).toString(16).toUpperCase()}`);
  lines.push(`LEVEL_PAYLOAD_SUMMARY = ` +
    `$${(LEVEL_PAYLOAD_ADDRESS + PAYLOAD_OFFSET.summary).toString(16).toUpperCase()}`);
  lines.push(`LEVEL_PAYLOAD_HEAVY_LOOK = $${(LEVEL_PAYLOAD_ADDRESS + HEAVY_LOOK_OFFSET).toString(16).toUpperCase()}`);
  // Critic round 0 row 9: the look's colour byte is the region's hue, which
  // director_init also publishes as the gameplay DLI's COLPF3.
  lines.push(`LEVEL_PAYLOAD_HEAVY_LOOK_COLOUR = $${(LEVEL_PAYLOAD_ADDRESS + HEAVY_LOOK_OFFSET + 16).toString(16).toUpperCase()}`);
  lines.push(`LEVEL_PAYLOAD_BOSS_DEF = ` +
    `$${(LEVEL_PAYLOAD_ADDRESS + PAYLOAD_OFFSET.bossDef).toString(16).toUpperCase()}`);
  lines.push(`LEVEL_PAYLOAD_LOOK_HIGHLIGHT = ` +
    `$${(LEVEL_PAYLOAD_ADDRESS + PAYLOAD_OFFSET.look).toString(16).toUpperCase()}`);
  lines.push(`LEVEL_PAYLOAD_LOOK_STAR_STEP = ` +
    `$${(LEVEL_PAYLOAD_ADDRESS + LEVEL_LOOK_STAR_STEP_OFFSET).toString(16).toUpperCase()}`);
  lines.push(`LEVEL_LOOK_DEFAULT_HIGHLIGHT = $${LEVEL_LOOK_DEFAULT_HIGHLIGHT.toString(16).toUpperCase()}`);
  lines.push(`BOSS_DEF_LASER_DAMAGE = ${BOSS_DEF_LASER_DAMAGE_OFFSET}`);
  lines.push(`BOSS_DEF_LASER_WARNING = ${BOSS_DEF_LASER_WARNING_OFFSET}`);
  lines.push(`BOSS_DEF_LASER_RELOAD = ${BOSS_DEF_LASER_RELOAD_OFFSET}`);
  lines.push(`LEVEL_PAYLOAD_WEAPON = ` +
    `$${(LEVEL_PAYLOAD_ADDRESS + PAYLOAD_OFFSET.weaponGlyph).toString(16).toUpperCase()}`);
  lines.push(`LEVEL_LIGHT_LOOK_BYTES = ${LIGHT_LOOK_BYTES}`);
  lines.push(`LEVEL_WEAPON_LOOKS = ${WEAPON_LOOKS}`);
  lines.push(`LEVEL_WEAPON_LOOK_BYTES = ${WEAPON_LOOK_BYTES}`);
  // Target classes 1..limit may be re-skinned: PULSE and LASER, never BOMBER.
  lines.push(`LEVEL_WEAPON_LOOK_CLASS_LIMIT = ${Object.keys(WEAPON_LOOK_CLASS).length}`);
  // Roadmap 4.6 step 4: the two module sequences the resolvers index.
  for (const [name, offset] of [["ALLIED", GEOMETRY_OFFSET.alliedSequence],
    ["ENEMY", GEOMETRY_OFFSET.enemySequence]]) {
    lines.push(`LEVEL_GEOMETRY_${name}_SEQUENCE = ` +
      `$${(LEVEL_GEOMETRY_ADDRESS + offset).toString(16).toUpperCase()}`);
  }
  lines.push(`LEVEL_GEOMETRY_SEQUENCE_BYTES = ${HULL_SEQUENCE_BYTES}`);
  lines.push("", "; The address of every SoA array the Director declares, so the link can");
  lines.push("; assert that the reader's page and the compiler's page are the same page.");
  lines.push(`LEVEL_CORE_HEADER_ADDRESS = $${LEVEL_CORE_ADDRESS.toString(16).toUpperCase()}`);
  for (const [name, offset] of Object.entries(SECTOR_ARRAY_OFFSET)) {
    lines.push(`LEVEL_CORE_SECTOR_${name.replace(/([A-Z])/g, "_$1").toUpperCase()}_ADDRESS = ` +
      `$${(LEVEL_CORE_ADDRESS + offset).toString(16).toUpperCase()}`);
  }
  for (const [name, offset] of Object.entries(WAVE_ARRAY_OFFSET)) {
    lines.push(`LEVEL_CORE_WAVE_${name.replace(/([A-Z])/g, "_$1").toUpperCase()}_ADDRESS = ` +
      `$${(LEVEL_CORE_ADDRESS + offset).toString(16).toUpperCase()}`);
  }
  return `${lines.join("\n")}\n`;
}

export function renderLevelDefCHeader() {
  const lines = [
    "/* Generated by scripts/level-compiler.mjs - do not edit.",
    " * Roadmap 4.6 step 2 (docs/plans/director-4.6.md §2.2): the LevelDef core",
    " * page's layout, as the compiler lays it out. The Director indexes",
    " * level_core[] by these, so the reader and the writer cannot drift. */",
    "#ifndef VOID_STRIKE_65_LEVEL_DEF_H",
    "#define VOID_STRIKE_65_LEVEL_DEF_H",
    "",
    `#define LEVEL_CORE_MAGIC         0x${LEVEL_CORE_MAGIC.toString(16).padStart(2, "0")}u`,
    `#define LEVEL_CORE_BYTES         ${LEVEL_CORE_BYTES}u`,
    `#define LEVEL_MAX_SECTORS        ${MAX_SECTORS}u`,
    `#define LEVEL_MAX_WAVES          ${MAX_WAVES}u`,
    `#define CORE_HEADER_BYTES        ${CORE_HEADER_BYTES}u`,
    "",
    "/* Header, plan §2.2 */",
    "#define CORE_MAGIC               0u",
    "#define CORE_LEVEL_NUMBER        1u",
    "#define CORE_SECTOR_COUNT        2u",
    "#define CORE_WAVE_COUNT          3u",
    "#define CORE_SEED                4u",
    "#define CORE_STAR_COLOUR         5u",
    "#define CORE_NEBULA              6u",
    "#define CORE_BOSS_ID             7u",
    "#define CORE_HULL_LENGTH_STEP    8u",
    "#define CORE_PICKUP_POLICY       9u",
    "#define CORE_DEBRIS_DENSITY      10u",
    "#define CORE_SPACING_SCALE       11u",
    "#define CORE_DEBUG_START_SECTOR  12u",
    "",
    "/* SectorDef structure of arrays */",
  ];
  for (const [name, offset] of Object.entries(SECTOR_ARRAY_OFFSET)) {
    lines.push(`#define SECTOR_${name.replace(/([A-Z])/g, "_$1").toUpperCase()}_AT`
      .padEnd(33, " ") + `${offset}u`);
  }
  lines.push("", "/* WaveDef structure of arrays */");
  for (const [name, offset] of Object.entries(WAVE_ARRAY_OFFSET)) {
    lines.push(`#define WAVE_${name.replace(/([A-Z])/g, "_$1").toUpperCase()}_AT`
      .padEnd(33, " ") + `${offset}u`);
  }
  // Roadmap 4.6 step 4 (plan §2.4, §8.2): the HullGeometry header the capital
  // phase machine reads. Phase starts are absolute modules on the 480-row
  // coordinate, so DRAIN is module 61 for every length.
  lines.push("", "/* HullGeometry header, plan §2.4 */",
    `#define LEVEL_GEOMETRY_HEADER_BYTES ${GEOMETRY_OFFSET.alliedSequence}u`,
    `#define GEOMETRY_HULL_ROWS_LO    ${GEOMETRY_OFFSET.hullRowsLo}u`,
    ...["AFT", "COMBAT", "FORWARD", "PROW"].map((name, index) =>
      `#define GEOMETRY_PHASE_${name}`.padEnd(33, " ") +
      `${GEOMETRY_OFFSET.phaseStarts + index}u`),
    `#define GEOMETRY_DRAIN_MODULE    ${HULL_SEQUENCE_BYTES + 1}u`);
  // M5b-S3 (plan §5.6): boss_def's bonus, packed BCD lo then hi; M5b-S4a-i
  // (Q-B3): the hit-point scale, one byte a difficulty.
  lines.push("", "/* boss_def, payload page */",
    `#define LEVEL_HEAVY_LOOK_COLOUR_ADDRESS 0x${(LEVEL_PAYLOAD_ADDRESS + HEAVY_LOOK_OFFSET + 16).toString(16).toUpperCase()}u`,
    `#define LEVEL_BOMBER_RAMP_ADDRESS 0x${(LEVEL_PAYLOAD_ADDRESS + LEVEL_LOOK_BOMBER_RAMP_OFFSET).toString(16).toUpperCase()}u`,
    `#define LEVEL_BOSS_DEF_ADDRESS   0x${(LEVEL_PAYLOAD_ADDRESS + PAYLOAD_OFFSET.bossDef)
      .toString(16).toUpperCase()}u`,
    "#define BOSS_DEF_BONUS_LO        0u",
    "#define BOSS_DEF_BONUS_HI        1u",
    `#define BOSS_DEF_HP_SCALE        ${BOSS_DEF_HP_SCALE_OFFSET}u`,
    `#define BOSS_DEF_LASER_DAMAGE    ${BOSS_DEF_LASER_DAMAGE_OFFSET}u`,
    `#define BOSS_DEF_GUN_MASK_LO     ${BOSS_DEF_GUN_MASK_OFFSET}u`,
    `#define BOSS_DEF_GUN_MASK_HI     ${BOSS_DEF_GUN_MASK_OFFSET + 1}u`);
  lines.push("", "#endif", "");
  return lines.join("\n");
}
