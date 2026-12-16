import {m3TempoSource} from './m3-tempo.mjs';
import {compileHeavyDamage,renderHeavyDamageInclude} from "./heavy-damage.mjs";
import crypto from "node:crypto";
import {islandRecipeBytes, ISLAND_RECORD_BYTES, ISLAND_DESCRIPTORS_OFFSET,
  ISLAND_SPANS_OFFSET, ISLAND_LOOKUP_OFFSET, DOCK_OFFSET, DOCK_BYTES,
  ISLAND_REPLACEMENT_OFFSET, ISLAND_RECIPE_BYTES} from "./l2-islands.mjs";
import {loadCheckedL2Image} from "./sio-fixture.mjs";
import { buildBossDeath } from "./boss-death-build.mjs";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { fileURLToPath } from "node:url";
import { shareDir, toolchain } from "romdev-toolchain-cc65";
import { installEscortVariant, parseEscortVariant } from "./boss-escort-variants.mjs";
import { makeAtr, validateBuildDirectory } from "./formats.mjs";
import {
  guardFold, identityBlock, identitySector as renderIdentitySector, layoutId, levelReadOrder,
  renderGuardInclude, renderSumTable,
} from "./disk-guard.mjs";
import {
  buildDfmcV1Transport,
  chunkLoaderConstants,
  deterministicCapacityBytes,
  parseChunkManifest,
} from "./chunk-loader.mjs";
import {
  compileLoaderBitmap,
  loadLoaderBitmapDefinition,
  renderLoaderCa65Include,
  renderLoaderDisplayListCa65Include,
} from "./loader-assets.mjs";
import {
  loadBootSplashDefinition,
  renderBootSplashCa65Include,
} from "./boot-splash-assets.mjs";
import {
  applyHullGreebles,
  hostileHullTrim,
  compileCapitalHulls,
  loadCapitalHullsDefinition,
  renderCapitalHullsCa65Include,
  HULL_STYLE_BLOCK_BYTES,
  HULL_STYLE_BLOCK_OFFSETS,
} from "./capital-hulls.mjs";
import {
  compileLevel,
  loadLevelSource,
  levelLookSteel,
  compileLevelFile,
  levelSourcePath,
  loadCampaign,
  loadCampaignBossOrder,
  applyCampaignLevel,
  campaignBossOf,
  lateAsteroidStart,
  requireCampaignBoss,
  sectorTransitionProblem,
  LEVEL_BUFFER_ADDRESS,
  LEVEL_CORE_OFFSET,
  LEVEL_PAYLOAD_OFFSET,
  LEVEL_GEOMETRY_OFFSET,
  LEVEL_CORE_BYTES,
  LEVEL_PAYLOAD_BYTES,
  LEVEL_GEOMETRY_BYTES,
  LEVEL_IMAGE_SECTORS,
  LEVEL_CORE_ADDRESS,
  LEVEL_PAYLOAD_ADDRESS,
  LEVEL_LOOK_STAR_STEP_OFFSET,
  LEVEL_GEOMETRY_ADDRESS,
  GEOMETRY_OFFSET,
  LEVEL_CORE_MAGIC,
  BONUS_PICKUP_OFFSET,
  BONUS_PICKUP_BYTES,
  BONUS_PICKUP_TOP,
  BONUS_PICKUP_MIN_HPOS,
  BONUS_PICKUP_MAX_HPOS,
  SECTOR_SUBTYPE,
  CORE_HEADER_BYTES,
  SECTOR_ARRAY_OFFSET,
  WAVE_ARRAY_OFFSET,
  MAX_SECTORS,
  MAX_WAVES,
  renderLevelDefCa65Include,
  renderLevelDefCHeader,
  CORE_DEBUG_START_SECTOR_OFFSET,
} from "./level-compiler.mjs";
import {heavySmokeLevelSource} from './heavy-smoke-level.mjs';
import { compileRegionContent, levelHighlight, loadLevelContent, loadRegionCandidates, loadRegionContent } from "./region-content.mjs";
import {
  compileEnemyRoster,
  loadEnemyRosterDefinition,
  renderEnemyRosterCa65Include,
} from "./enemy-roster.mjs";
import {
  compileFighterWeapons,
  loadFighterWeaponsDefinition,
  renderFighterWeaponsCa65Include,
} from "./fighter-weapons.mjs";
import {
  compileStarfield,
  loadStarfieldDefinition,
  renderStarfieldCa65Include,
} from "./starfield.mjs";
import {
  compileGameplayMusic,
  compileMusic,
  layoutGameplayMusicLike,
  loadMusicDefinition,
  renderGameplayMusicCa65Include,
  renderMusicCa65Include,
} from "./music.mjs";
import { peakVolumeSum, renderOracleStream } from "./music-oracle.mjs";

import {
  compileEntityEffects,
  loadEntityEffectsDefinition,
  renderEntityEffectsCa65Include,
} from "./entity-effects.mjs";
import {
  compileFrontendH31,
  compileMenuStars,
  loadFrontendH31Definition,
  renderFrontendH31Ca65Include,
  renderMenuStarsCa65Include,
} from "./frontend-h31-assets.mjs";
import { packBroadsideLzss, unpackBroadsideLzss } from "./broadside-lzss.mjs";
import {
  buildSummaryArtRuns,
  loadSummaryArtDefinition,
  renderSummaryLayoutInclude,
  SUMMARY_ART_SECTORS,
  SUMMARY_LAYOUT,
} from "./level-summary-assets.mjs";
import { measureRuntimeCycles } from "./runtime-cycles.mjs";
import {
  BOSS_BAND_A_SECTORS,
  BOSS_BAND_B_SECTORS,
  BOSS_BLOCK_BASE_SECTOR,
  BOSS_BLOCK_SECTORS,
  BOSS_CHARSET_MAX_SECTORS,
  BOSS_CLAIM,
  BOSS_REGION_RUN_OFFSETS,
  BOSS_REGION_SECTORS,
  BOSS_SCRATCH_ADDRESS,
  BOSS_SCRATCH_BYTES,
  BOSS_SLOT_C_ADDRESS,
  BOSS_SLOT_C_BYTES,
  BOSS_SLOT_D_ADDRESS,
  BOSS_SLOT_D_BYTES,
  BOSS_SLOT_E_ADDRESS,
  BOSS_SLOT_E_BYTES,
  BOSS_TABLE,
  BOSS_ENTRY_COLD_ADDRESS,
  BOSS_ENTRY_COLD_BYTES,
  BOSS_ENTRY_COLD_OFFSET,
  BOSS_BANNER_SPEC_OFFSET,
  BOSS_BANNER_SPEC_BYTES,
  BOSS_SLOT_F_ADDRESS,
  BOSS_SLOT_F_BYTES,
  BOSS_LOOK_TAIL_MAX_BYTES,
  BOSS_BAND_B_ADDRESS,
  BOSS_BAND_A_ROWS,
  BOSS_BAND_COLUMNS,
  BOSS_STAGING_ADDRESS,
  BOSS_THEME_SECTORS,
  bossRegionDirectory,
  compileBossRegion,
  bossShotGlyphsFrom,
  bossHostileShotGlyphsFrom,
  bossLaserFixtureDraft,
  loadBossRegionDraft,
  loadBossPlaceholders,
  bossPlaceholderDraft,
  bossEscortPairingProblem,
  renderBossLayoutHeader,
  renderBossLayoutInclude,
} from "./boss-assets.mjs";
import { checkLanceLayout, LANCE_CHARGE_FRAMES, LANCE_CHARGE_UP_DIVISOR, LANCE_RAM_END, lanceMeterFrames } from "./lance-layout.mjs";
import {
  BANNER_BASE_SECTOR,
  BANNER_BUFFER,
  BANNER_DL,
  BANNER_HEIGHT,
  BANNER_PAYLOAD_BYTES,
  BANNER_SHIP_PAGE,
  BANNER_REGION_SECTORS,
  BANNER_RUN_ADDRESS,
  BANNER_RUN_MAX_SECTORS,
  BANNER_SCREEN_END,
  BANNER_SCREEN_SECTORS,
  BANNER_HEAD_BYTES,
  BANNER_WARNING_ROW,
  bannerPictureRanges,
  compileBossBanner,
  layoutBossBannerRun,
  renderBossBannerInclude,
} from "./boss-banner.mjs";
import {
  loadRecordedGateFailures,
  resolveRuntimeEvidence,
  runtimeArtifactSet,
  runtimeEvidenceCommit,
  runtimeEvidencePhase,
} from "./runtime-evidence.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const rootDirectory = path.resolve(scriptDirectory, "..");
const defaultBuildDirectory = path.join(rootDirectory, "build");
const distDirectory = path.join(rootDirectory, "dist");
const packageDefinition = JSON.parse(fs.readFileSync(path.join(rootDirectory, "package.json"), "utf8"));
const gameVersion = packageDefinition.version;
const quiet = process.argv.includes("--quiet");
const evidencePhase = runtimeEvidencePhase(process.argv);
const candidateBuild = evidencePhase === "candidate";
const releaseBuild = evidencePhase === "release";
const asmDirectorBaseline = process.argv.includes("--asm-director");
const skipRuntimeMeasurement = process.argv.includes("--skip-runtime-measurement");
const twoPmgRaiderPrototype = process.argv.includes("--two-pmg-raiders");
// M4-B owner smoke: --god-mode assembles main with VS65_GOD_MODE (no HULL loss,
// no life lost; collisions, explosions and enemies unchanged). Review variant:
// build/god-mode/, never dist/, refused by --release.
const godMode = process.argv.includes("--god-mode");
// Light multiplicity (plan §2.4 [C4], owner decision 2026-09-21). The
// provisional standalone Interceptor wave is MEASUREMENT SCAFFOLDING, not
// behaviour the game has today: real waves arrive with 4.6's Director and
// WaveDef records. The default build therefore runs one Light exactly as
// before and every replay and coverage clause passes unchanged; this variant
// arms the wave so the §4.3 native three-Light measurement has multi-Light
// frames to measure. It is not a shipping artifact.
const forceLightPopulation = process.argv.includes("--force-light-population");
const enemyReviewHarness = process.argv.includes("--enemy-review");
const heavyDamageReview = process.argv.includes("--heavy-damage-review");
const enemyCombatReviewHarness = process.argv.includes("--enemy-combat-review");
const enemyPaletteArgument = process.argv.find((argument) => argument.startsWith("--enemy-palette="));
const enemyPaletteSlug = enemyPaletteArgument?.slice("--enemy-palette=".length);
const enemyPaletteIds = new Map([
  ["hostile-oxblood", "HOSTILE_OXBLOOD"],
  ["hostile-burgundy", "HOSTILE_BURGUNDY"],
  ["hostile-scarlet", "HOSTILE_SCARLET"],
]);
if (enemyPaletteSlug && !enemyPaletteIds.has(enemyPaletteSlug)) {
  throw new Error(`Unknown enemy palette build ${enemyPaletteSlug}`);
}
// Owner decision 1 of 2026-09-22, superseded in part by decision 2 of
// 2026-09-23 (docs/plans/hull-set-v1.md §13): the allied steel is level data
// now, so this flag no longer overrides a constant the player ever sees — it
// overrides the LEVEL's colour byte (and, for coherence, the assembled
// pre-publication constant). It stays a review variant: its artifacts never
// reach dist/, runtime measurement is skipped and no gate consults it.
const alliedSteelArgument = process.argv.find((argument) =>
  argument.startsWith("--allied-steel="));
const alliedSteelSlug = alliedSteelArgument?.slice("--allied-steel=".length);
const alliedSteelValues = new Map([["88", 0x88], ["8A", 0x8a]]);
if (alliedSteelSlug && !alliedSteelValues.has(alliedSteelSlug.toUpperCase())) {
  throw new Error(`Unknown allied steel build ${alliedSteelSlug}`);
}
const alliedSteelValue = alliedSteelSlug
  ? alliedSteelValues.get(alliedSteelSlug.toUpperCase())
  : null;
// Owner smoke feedback of 2026-09-23, question two: today only white menu stars
// twinkle, because the twinkle dims to steel and steel has nothing to dim to.
// This review variant gives the steel stars the same share of twinklers using
// the cycle's existing OFF step (steel -> off -> steel), so the owner can
// compare life against noise. The runtime code is identical; only the build-time
// twinkle subset grows. Like every review variant its artifacts never reach
// dist/, runtime measurement is skipped and no gate consults it.
const menuSteelTwinkle = process.argv.includes("--menu-steel-twinkle");
// Owner smoke of 2026-09-23: the Bomber read as blue because its hull byte was
// $88, the allied steel's own byte. Green (hue C) is the accepted hue; RED was
// the stated fallback and was not taken, because the enemy capital hull is
// burgundy and a red Bomber blends into the hull it flies over. This variant
// builds that fallback so the owner can check that claim on hardware instead
// of taking it on trust. Review variant: never dist/, no runtime measurement,
// no gate.
const bomberHullArgument = process.argv.find((argument) =>
  argument.startsWith("--bomber-hull="));
const bomberHullSlug = bomberHullArgument?.slice("--bomber-hull=".length);
const bomberHullValues = new Map([["green", 0xc0], ["red", 0x40]]);
if (bomberHullSlug && !bomberHullValues.has(bomberHullSlug.toLowerCase())) {
  throw new Error(`Unknown Bomber hull build ${bomberHullSlug}`);
}
// green is the default the source already states, so only red is a variant.
const bomberHullFallbackValue = bomberHullSlug
  && bomberHullSlug.toLowerCase() !== "green"
  ? bomberHullValues.get(bomberHullSlug.toLowerCase())
  : null;
// Plasma FX B1.3 (docs/plans/plasma-fx.md §13): the Bomber's hue as a review
// parameter beside the player-side colour, named by its full-HP byte. Only the
// hue changes; the HP luminance ramp (8/6/4/2), the charge +4 and the flash +6
// are the source's. C8 is today's green, built explicitly for the comparison.
// Review variant: never dist/, no gate; the default build takes no flag.
const bomberColourArgument = process.argv.find((argument) =>
  argument.startsWith("--bomber-colour="));
const bomberColourSlug = bomberColourArgument?.slice("--bomber-colour=".length).toUpperCase();
const bomberColourHues = new Map([["C8", 0xc0], ["08", 0x00], ["68", 0x60], ["E8", 0xe0], ["28", 0x20]]);
if (bomberColourSlug && !bomberColourHues.has(bomberColourSlug)) {
  throw new Error(`Unknown Bomber colour build ${bomberColourSlug}; ` +
    `expected one of ${[...bomberColourHues.keys()].join(", ")}`);
}
if (bomberColourSlug && bomberHullFallbackValue !== null) {
  throw new Error("--bomber-colour and --bomber-hull cannot be combined");
}
const bomberColourValue = bomberColourSlug ? bomberColourHues.get(bomberColourSlug) : null;
const bomberHullValue = bomberColourValue ?? bomberHullFallbackValue;
const bomberColourSuffix = bomberColourValue === null ? "" : `-bomber-${bomberColourSlug}`;
// Capital hull set v1 step 2, §7 and decision 1: the campaign does not exist
// yet, so the only way to smoke a region is to bake it into level 1. The flag
// carries the whole REGION — the style's hull block and that region's allied
// steel — so one build shows the owner one quarter of the campaign. Review
// variant: build/hull-style-Rn/, never dist/, no runtime measurement, no gate.
const hullStyleArgument = process.argv.find((argument) =>
  argument.startsWith("--hull-style="));
const hullStyleSlug = hullStyleArgument?.slice("--hull-style=".length);
const hullStyleIds = new Map([["R1", 1], ["R2", 2], ["R3", 3], ["R4", 4]]);
if (hullStyleSlug && !hullStyleIds.has(hullStyleSlug.toUpperCase())) {
  throw new Error(`Unknown hull style build ${hullStyleSlug}`);
}
const hullStyleValue = hullStyleSlug ? hullStyleIds.get(hullStyleSlug.toUpperCase()) : null;
// Roadmap 4.6 step 2, the debug route (docs/plans/director-4.6.md §7):
// --level=N[:sector=M] builds the campaign's level N, entered at its sector M,
// so the owner can reach a level or a sector the campaign does not offer yet.
// A review variant in the exact shape of --hull-style: its artifacts go to
// build/level-N-sM/, never to dist/, runtime measurement is skipped and no
// gate consults it. The default build has no such code path at all - the
// sector reader's `.ifndef` keeps its byte identical and the Director's
// #ifdef leaves the debug_start_sector byte unread.
const levelDebugArgument = process.argv.find((argument) =>
  argument.startsWith("--level="));
const levelDebugMatch = levelDebugArgument === undefined
  ? null
  : /^--level=(\d+)(?::sector=(\d+))?$/.exec(levelDebugArgument);
if (levelDebugArgument !== undefined && levelDebugMatch === null) {
  throw new Error(`Unknown debug level build ${levelDebugArgument}; ` +
    "the form is --level=N or --level=N:sector=M");
}
// Owner decision, 2026-09-28 (docs/plans/pickup-colour.md §7 item 1): the
// pickup capsule owns COLPM3 in OPEN, and which byte it wears is the owner's
// hardware call between gold $1C, cyan $AC and orange $2C. The default build
// carries $1C until that smoke; each candidate builds as a review variant into
// build/pickup-colour-<hex>/, never dist/, with runtime measurement skipped and
// no gate consulting it. $1C is accepted as a flag value so the owner can build
// the placeholder explicitly beside the other two; it is then the same bytes as
// the default build and is still a variant directory.
const pickupColourArgument = process.argv.find((argument) =>
  argument.startsWith("--pickup-colour="));
const pickupColourSlug = pickupColourArgument?.slice("--pickup-colour=".length);
const pickupColourValues = new Map([["1C", 0x1c], ["AC", 0xac], ["2C", 0x2c]]);
if (pickupColourSlug && !pickupColourValues.has(pickupColourSlug.toUpperCase())) {
  throw new Error(`Unknown pickup colour build ${pickupColourSlug}; ` +
    "the candidates are 1C (gold), AC (cyan) and 2C (orange)");
}
const pickupColourValue = pickupColourSlug
  ? pickupColourValues.get(pickupColourSlug.toUpperCase())
  : null;
// Plasma FX (docs/plans/plasma-fx.md, owner answers of 2026-10-05, decision
// 1): the playfield COLPF2 the player's shots and explosions wear is chosen at
// a hardware smoke between $1E (the shipped yellow, decision U), $9E and $AE.
// Each candidate builds as a review variant into build/player-colour-<hex>/,
// never dist/, and composes with the debug route (build/player-colour-<hex>-
// level-N-sM/) so the owner can enter the yellow-sky sector in every colour.
const playerColourArgument = process.argv.find((argument) =>
  argument.startsWith("--player-colour="));
const playerColourSlug = playerColourArgument?.slice("--player-colour=".length);
const playerColourValues = new Map([["1E", 0x1e], ["9E", 0x9e], ["AE", 0xae]]);
if (playerColourSlug && !playerColourValues.has(playerColourSlug.toUpperCase())) {
  throw new Error(`Unknown player colour build ${playerColourSlug}; ` +
    "the candidates are 1E (yellow), 9E (cyan) and AE (mint)");
}
const playerColourValue = playerColourSlug
  ? playerColourValues.get(playerColourSlug.toUpperCase())
  : null;
// M5b-S4b (owner decision Q10, 2026-10-06): the laser fixture - region 1 with
// four uncovered emitter slots (scripts/boss-assets.mjs bossLaserFixtureDraft)
// and the laser tier fixed at 2 or 4 (an assembler define in slot D's
// laser_tier). Debug and review only: build/laser-fixture-<n>[-level-N-sM]/,
// never dist/, runtime measurement skipped, no gate consults it.
const laserFixtureArgument = process.argv.find((argument) => argument.startsWith("--laser-fixture="));
const laserFixtureSlug = laserFixtureArgument?.slice("--laser-fixture=".length);
if (laserFixtureSlug !== undefined && !["2", "4"].includes(laserFixtureSlug)) {
  throw new Error(`Unknown laser fixture ${laserFixtureSlug}; the tiers are 2 and 4`);
}
const laserFixtureTier = laserFixtureSlug === undefined ? null : Number(laserFixtureSlug);
// feat/boss-order-scale (Phase A, docs/plans/boss-order-scale.md): --laser-tier=T
// (1, 2, 4) fixes the laser tier as --laser-fixture does, with every region's
// own boss data, so the four bosses can be measured on equal terms (a route's
// tier otherwise follows its level id: 1 / 2 / 4 for regions 2 / 3 / 4).
// Composes with --level=1:sector=M [--boss-region=N]. Debug only:
// build/laser-tier-T-[boss-region-N-]level-1-sM/, never dist/.
const laserTierArgument = process.argv.find((argument) => argument.startsWith("--laser-tier="));
const laserTierSlug = laserTierArgument?.slice("--laser-tier=".length);
if (laserTierSlug !== undefined && !["1", "2", "4"].includes(laserTierSlug)) {
  throw new Error(`Unknown laser tier ${laserTierSlug}; the tiers are 1, 2 and 4`);
}
const laserTierValue = laserTierSlug === undefined ? null : Number(laserTierSlug);
// M6 (journal §BG, §BI 3): the VOID LANCE charges with time
// (scripts/lance-layout.mjs's meter) in every boss fight, and the ship turns
// green when it is ready - indicator C, the only one since the owner's choice
// (the torpedo, T, and its --lance-indicator build are gone).
// M6 stage 1b (journal §BL, the owner's pick after the smoke of e8d9488): one
// torpedo - the spindle with the pulsing flame, the ring's explosion - and the
// 50-frame charge (scripts/lance-layout.mjs): the --torpedo and --lance-charge
// comparisons are gone.
const lanceChargeFrames = LANCE_CHARGE_FRAMES;
if (laserTierValue !== null && laserFixtureTier !== null) {
  throw new Error("--laser-tier and --laser-fixture both fix the tier: pass one");
}
// feat/boss-order-scale (the owner's decision AX 1): which boss is region k's
// is data - assets/graphics/boss-regions/order.json, {"order": [A, B, C, D]}:
// boss run k shows the boss drawn in boss-regions/region-<order[k-1]>/
// (absent: 1, 2, 3, 4); the build puts the boss's data, and its block code
// (the rails, the field, the well), in that run. Owner decision 2026-11-19:
// level N meets run (N - 1) % 4 - a different boss every level, cycling the
// regions' bosses - at tier (N - 1) / 4 + 1 (assets/levels/campaign.json).
const bossOrder = loadCampaignBossOrder();
// S5-1 (plan docs/plans/s5-boss-regions.md §5): --boss-region=N (2-4) enters
// region N's boss on level 1's route. Regions 2-4 have no level data yet, so
// the debug route's level run becomes the region's first level (4 / 7 / 10)
// with level 1's authored content: its id - which names the region, its
// theme, the summary's region art, the hull style and the laser tier (1 / 2 /
// 4) - is that level's throughout (the image header, the directory, the START
// GAME request). Composes with --level=1:sector=M and --laser-fixture=T
// (--laser-fixture=4 --boss-region=3 is region 3's level-9 case, tier 4).
// Debug only: build/[laser-fixture-T-]boss-region-N-level-1-sM/, never dist/.
const bossRegionArgument = process.argv.find((argument) => argument.startsWith("--boss-region="));
const bossRegionSlug = bossRegionArgument?.slice("--boss-region=".length);
if (bossRegionSlug !== undefined && !["2", "3", "4"].includes(bossRegionSlug)) {
  throw new Error(`Unknown boss region ${bossRegionSlug}; the routes are 2, 3 and 4`);
}
const bossRegionValue = bossRegionSlug === undefined ? null : Number(bossRegionSlug);
const levelDebugId = levelDebugMatch === null ? null : Number(levelDebugMatch[1]);
if (bossRegionValue !== null && levelDebugId !== 1) {
  throw new Error("--boss-region=N rides level 1's debug route: pass --level=1:sector=M with it");
}
// The level run's id: the debug level's, or the boss region's first level.
const campaignStartArg = process.argv.find(arg => arg.startsWith("--campaign-start="));
const campaignStartMatch = campaignStartArg?.match(/^--campaign-start=(\d+)(?::sector=(\d+))?$/);
if (campaignStartArg && (!campaignStartMatch || levelDebugId !== null)) {
  throw new Error("Use --campaign-start=N[:sector=M] without --level");
}
const campaignStartId = campaignStartMatch ? Number(campaignStartMatch[1]) : null;
const startSectorIndex = campaignStartMatch ? Number(campaignStartMatch[2] ?? 0) : null;
const lateAsteroid = process.argv.includes("--m7-late-asteroid");
if (lateAsteroid && (campaignStartId !== lateAsteroidStart.level ||
    startSectorIndex !== lateAsteroidStart.sector)) {
  throw new Error(`--m7-late-asteroid requires --campaign-start=${lateAsteroidStart.level}:sector=${lateAsteroidStart.sector}`);
}
// feat/boss-r1-tuning (owner smoke 2026-10-09): --boss-variant=NAME builds the
// game with region 1's boss draft from build/boss-variants/NAME/region-1/ and,
// when that directory has one, level 1's source from
// build/boss-variants/NAME/level-01.json (scripts/boss-r1-variants.mjs writes
// both), so the owner can compare boss layouts before one is committed to
// assets/. Composes with --level=N[:sector=M]. Review variant:
// build/boss-variant-NAME[-level-N-sM]/, never dist/, no runtime measurement.
// feat/boss-order-scale (the owner's Bastion palette variants): any
// build/boss-variants/NAME/region-K/ with a draft replaces boss directory K
// (region-1 no longer required); composes with --boss-region=N.
const bossVariantArgument = process.argv.find((argument) => argument.startsWith("--boss-variant="));
const bossVariantSlug = bossVariantArgument?.slice("--boss-variant=".length);
if (bossVariantSlug !== undefined && !/^[a-z0-9]+$/.test(bossVariantSlug)) {
  throw new Error(`Unknown boss variant ${bossVariantSlug}; the name is lower-case letters and digits`);
}
const bossVariantDirectory = bossVariantSlug === undefined
  ? null : path.join(defaultBuildDirectory, "boss-variants", bossVariantSlug);
// The draft directory of boss directory K: the variant's, when it has one.
const bossDraftDirectory = (k) => (bossVariantDirectory !== null &&
  fs.existsSync(path.join(bossVariantDirectory, `region-${k}`, "modules.json"))
  ? path.join(bossVariantDirectory, `region-${k}`) : bossRegionDirectory(rootDirectory, k));
if (bossVariantDirectory !== null && ![1, 2, 3, 4].some((k) =>
  fs.existsSync(path.join(bossVariantDirectory, `region-${k}`, "modules.json")))) {
  throw new Error(`--boss-variant=${bossVariantSlug}: build/boss-variants/${bossVariantSlug}/ has no region-K/ ` +
    "draft (node scripts/boss-r1-variants.mjs writes region 1's)");
}
const levelDebugSector = levelDebugMatch === null
  ? 0 : Number(levelDebugMatch[2] ?? 0);
// 16 is LEVEL_MAX_ID, declared below with the rest of the layout; this check
// runs while the arguments are parsed, before that binding exists.
if (levelDebugId !== null && (levelDebugId < 1 || levelDebugId > 16)) {
  throw new Error(`--level=${levelDebugId} is outside 1..16`);
}
// feat/boss-escort-flow (docs/plans/boss-escort-flow.md): --escort-variant=n2
// builds the left-edge guard's negative control - the default build with an
// in-memory data edit (scripts/boss-escort-variants.mjs). Composes with
// --level=N[:sector=M]. Review variant: build/escort-variant-<id>[-level-N-sM]/,
// never dist/.
const escortVariantId = parseEscortVariant(process.argv);
const escortVariant = escortVariantId === null ? null : installEscortVariant(rootDirectory, escortVariantId);
const isReviewVariant = campaignStartId !== null || escortVariantId !== null || enemyReviewHarness || enemyCombatReviewHarness ||
  Boolean(enemyPaletteSlug) || alliedSteelValue !== null || menuSteelTwinkle ||
  hullStyleValue !== null || bomberHullValue !== null || levelDebugId !== null ||
  pickupColourValue !== null || playerColourValue !== null || laserFixtureTier !== null ||
  laserTierValue !== null || bossVariantSlug !== undefined || godMode;
if (releaseBuild && godMode) throw new Error("--release refuses --god-mode");
if (releaseBuild && (isReviewVariant || twoPmgRaiderPrototype)) {
  throw new Error("--release requires the campaign build with all computed gates");
}

// A REVIEW VARIANT OWNS ITS WHOLE BUILD DIRECTORY (owner decision, 2026-09-28).
// Until now a variant wrote its *artifacts* into build/<variant>/ but every
// intermediate it generated - the level images, the .inc files, the maps, the
// labels, build/manifest.json - still went to build/, on top of the default
// build's. So a variant left bytes behind that the default build and other
// tests then read. MEASURED instance: tests/build-variants.test.mjs builds
// --level=1:sector=2, whose level-1.bin carries debug_start_sector = 2, and
// tests/level-compiler.test.mjs T2 ("the image carries the compiled core")
// then failed against it whenever the suite happened to run them in that
// order. The variant's directory is now the build directory itself, so nothing
// it produces can be read by anything that did not ask for the variant.
const levelDebugSuffix = levelDebugId === null
  ? "" : `${bossRegionValue === null ? "" : `-boss-region-${bossRegionValue}`}` +
    `-level-${levelDebugId}-s${levelDebugSector}`;
const variantDirectoryNameInner = (escortVariantId !== null
  ? `escort-variant-${escortVariantId}${levelDebugSuffix}`
  : bossVariantSlug !== undefined
  ? `boss-variant-${bossVariantSlug}${levelDebugSuffix}`
  : laserFixtureTier !== null
  ? `laser-fixture-${laserFixtureTier}${levelDebugSuffix}`
  : laserTierValue !== null
  ? `laser-tier-${laserTierValue}${levelDebugSuffix}`
  : playerColourValue !== null
  ? `player-colour-${playerColourSlug.toUpperCase()}${bomberColourSuffix}${levelDebugSuffix}`
  : bomberColourValue !== null
  ? `bomber-colour-${bomberColourSlug}${levelDebugSuffix}`
  : enemyReviewHarness
  ? "enemy-review"
  : enemyCombatReviewHarness
    ? "enemy-combat-review"
    : enemyPaletteSlug
      ? `enemy-palette-${enemyPaletteSlug}`
      : alliedSteelValue !== null
        ? `allied-steel-${alliedSteelSlug.toUpperCase()}`
        : menuSteelTwinkle
          ? "menu-steel-twinkle"
          : hullStyleValue !== null
            ? `hull-style-${hullStyleSlug.toUpperCase()}`
            : bomberHullValue !== null
              ? `bomber-hull-${bomberHullSlug.toLowerCase()}`
              : levelDebugId !== null
                ? levelDebugSuffix.slice(1)
                : pickupColourValue !== null
                  ? `pickup-colour-${pickupColourSlug.toUpperCase()}`
                  : null);
const m3Tempo=process.argv.find(a=>a.startsWith('--m3-tempo='))?.split('=')[1]??null;
if(m3Tempo!==null && (!['easy','normal','hard'].includes(m3Tempo)||levelDebugId!==2))
  throw Error('--m3-tempo=easy|normal|hard requires --level=2[:sector=N]');
const longCapital=process.argv.includes("--l2-long-capital");
const m3VolleyReview=process.argv.includes("--m3-volley-review");
const m3PathReview=process.argv.includes("--m3-path-review") || m3VolleyReview;
if(m3PathReview && (levelDebugId!==2 || levelDebugSector!==0))
  throw Error("--m3-path-review requires --level=2:sector=0");
if(longCapital && (levelDebugId!==1 || levelDebugSector!==1 || bossRegionValue!==null)) throw new Error("--l2-long-capital requires --level=1:sector=1");
const routeDirectoryName = campaignStartId !== null ?
  `campaign-start-${campaignStartId}-s${startSectorIndex}${lateAsteroid ? "-late-asteroid" : ""}` : heavyDamageReview?`heavy-damage-review${levelDebugSuffix}`:longCapital?"l2-capital-960":m3Tempo!==null?`m3-tempo-${m3Tempo}-${variantDirectoryNameInner}`:variantDirectoryNameInner;
const variantDirectoryName = godMode
  ? ["god-mode", routeDirectoryName].filter(Boolean).join("-")
  : routeDirectoryName;
const buildDirectory = variantDirectoryName === null
  ? defaultBuildDirectory
  : path.join(defaultBuildDirectory, variantDirectoryName);
const acceptedMenuMusicPayloadBytes = 14314;
// Gameplay music plus its in-game pause controls remain a bounded post-menu feature.
const runtimeHeadroomPayloadLimit = 1536;
const acceptedRuntimeHeadroomPayloadBytes = 15759;
const entityEffectsFoundationPayloadBudget = 1024;
const entityEffectsFoundationPayloadLimit =
  acceptedRuntimeHeadroomPayloadBytes + entityEffectsFoundationPayloadBudget;
const debrisVisualPolishPayloadLimitBytes = 16384;
const bootPayloadTrailer = Buffer.from([0x44, 0x46, 0x42, 0x31]); // "DFB1"
const minimumRuntimeCompactionReserveBytes = 1024;
const acceptedRuntimeCompactionReserveBytes = 1097;
const minimumWeaponPickupReserveBytes = 512;
const residentRuntimeSuffixAddressExpected = 0x21c1;
const packedResidentStagingAddress = 0x8100;
const entityPackedStagingAddress = 0x5318;
// The pickup/collision stream now starts with the LIGHT_RESIDENT kernel.
const weaponPickupRuntimeAddress = 0x8776;
const weaponPickupPackedStagingAddress = 0x8c80;
const weaponPickupPackedStagingEndAddress = 0x917d;
const weaponPickupPackedCapacityBytes =
  weaponPickupPackedStagingEndAddress - weaponPickupPackedStagingAddress;
// Reusable resident capacity (step 4.3): the former boot-only GLUE hold, after
// the near-star records ending at $8601 and before the C scratch BSS at $86FA.
const residentWindowAddress = 0x8602;
const residentWindowBytes = 0x86fa - residentWindowAddress;
// Roadmap 4.5M-M1: the boot-only GLUE hold moved from $8300 to the start of the
// consumed resident staging interval so that starfield stream B can use the
// contiguous idle range behind it ($81FA-$8601).
const glueHoldingAddress = 0x8100;
// Owner decision B (2026-09-20): the RAM under the BASIC ROM. PORTB bit 1 is
// forced at every stage-2 entry, so $A000-$BFFF is unconditionally RAM; with
// BASIC off at coldstart the OS screen sits at $BC20-$BFFF, so the usable
// window is $A000-$BC1F = 7,200 B. The top six bytes ($BC1A-$BC1F) are the
// reserved guard, in the same shape as the $9FFA Director guard.
const basicWindowGuardAddress = 0xbc1a;
// Roadmap 4.3 window layout, as owner decision X (2026-09-21) divides it: the
// reader owns $A000-$A5FF, the level buffer $A600-$ADFF (16 sectors of 128 B)
// and the reader BSS $BC00-$BC19; the Director link owns $AE00-$BBFF as
// HYBRID_C_WINDOW; the six-byte window guard at $BC1A stays untouched.
// cfg/sector-reader.cfg and cfg/encounter-director.cfg are the other halves of
// this contract.
const sectorReaderAddress = 0xa000;
const levelBufferAddress = 0xa600;
const sectorReaderCapacityBytes = levelBufferAddress - sectorReaderAddress;
// Q-1, owner decision 2026-09-23 (docs/plans/director-4.6.md §3.1, §11 item 2):
// 16 sectors, 2,048 B. A level image is 13 sectors at its worst - header and
// gameplay music 5, hull block 3, LevelDef core 2, payload 2, HullGeometry 1 -
// so 3 sectors stay spare and the 2,048 B the buffer gave back go to the
// Director link's window, which is where roadmap 4.6's code has to live.
// Owner decision X (2026-09-21) had made it 32, from 44.
const levelBufferSectors = 16;
const levelBufferCapacityBytes = levelBufferSectors * 128;
const hybridWindowAddress = levelBufferAddress + levelBufferCapacityBytes;
const hybridWindowEndExclusive = 0xbc00;
const hybridWindowCapacityBytes = hybridWindowEndExclusive - hybridWindowAddress;
const LEVEL_FORMAT_VERSION = 1;
const LEVEL_MAX_ID = 16;
const campaign = loadCampaign();
const { levelsPerRegion, regions: campaignRegions, levels: campaignLevels } = campaign;
if (campaignStartId !== null && (campaignStartId < 1 || campaignStartId > campaignLevels.length)) {
  throw new Error("--campaign-start requires a campaign ID in 1..12");
}
const campaignAbiInclude = fs.readFileSync(path.join(rootDirectory, "src/hybrid/campaign-abi.inc"));
// M4-B: the Top Scores letter columns end the overlay's home; main and the
// overlay both take their address from the ABI pin.
const campaignNamesAddress = Number.parseInt(
  /^CAMPAIGN_NAMES = \$([0-9A-F]{4})$/m.exec(campaignAbiInclude.toString())[1], 16);
const campaignNamesBytes = 30;
const campaignLayoutInclude = Buffer.from(`LEVELS_PER_REGION = ${levelsPerRegion}\n`);
// Owner decision 2026-11-19: level N meets boss run (N - 1) % 4 at tier
// (N - 1) / 4 + 1 (src/main.s boss_enter_head). --boss-region=N rides the
// level that meets boss N with the laser tier its region's first level had
// before the rotation (levels 2 / 7 / 12: tiers 1 / 2 / 4).
const laserTierOfLevel = level => (level <= 4 ? 1 : level <= 8 ? 2 : 4);
const levelRunId = bossRegionValue !== null
  ? [0, 4, 8].map(step => bossRegionValue + step)
    .find(level => laserTierOfLevel(level) === laserTierOfLevel(1 + levelsPerRegion * (bossRegionValue - 1)))
  : levelDebugId;
const bossRunIndexForLevel = level => campaignBossOf(level, campaignRegions.length).boss;
const regionIndexForLevel = level => Math.min(campaignRegions.length - 1,
  Math.floor((level - 1) / levelsPerRegion));
const hullStyleIdForLevel = level => campaignRegions[regionIndexForLevel(level)].hullStyle;
// VS65-132: a level's look.steel (its campaign-NN.json) overrides the region's
// steel; the level compiler validates the value when the level compiles.
const alliedColpf1ForLevel = level => levelLookSteel(loadLevelSource(
  path.join(rootDirectory, "assets/levels", campaignLevels[level - 1].source))) ??
  campaignRegions[regionIndexForLevel(level)].steel;

// The fixed base sector every level run is placed from. It is deliberately a
// constant and not a function of the transport: the reader's directory holds
// absolute sector numbers, so letting them follow the transport size would
// make the reader's data depend on its own record's length.
const levelBaseSector = 320;
// M5a-S1 (docs/plans/m5-loading-boss.md §6.3): overlay runs are placed from a
// second fixed base, above the 12 x 16 sectors reserved for levels from 320.
// Constant for the same reason as levelBaseSector: the reader's directory
// holds absolute sector numbers.
const overlayBaseSector = 512;
// The directory's fixed format (§4.2): {sector_lo, sector_hi, count, dest_lo,
// dest_hi} x 8. Index 0 is the capital slot A restore run; the rest are named
// for the sessions that fill them and read as "not on this disk" until then.
const OVERLAY_DIRECTORY = Object.freeze([
  "capital slot A restore (M5a-S1)",
  "boss code (M5b)",
  "boss region 1 (M5b)",
  "boss region 2 (M5b)",
  "boss region 3 (M5b)",
  "boss region 4 (M5b)",
  "hangar / summary art (M5a-S2)",
  "scores / save record (M5a-S2)",
  "level summary code (M5a-S2)",
  "disk identity (audit-hardening)",
  "menu data (L1)",
  "fighter/capital L2 (§BW)",
  "checked content module",
  "checked campaign module (M4)",
]);
// M5a-S2 (§4.8, §6.3): the summary's runs. The code reads once per session at
// $0500; the art, one run per region at a fixed stride, is read first at every
// transition; the save record is ONE sector the reader alone may write
// (SAVE_RECORD_SECTOR in src/hybrid/sector-reader.s), shipped empty. Sectors
// 528-583 stay M5b's (boss code 16 + four regions of 10).
const OVERLAY_SUMMARY_ART = 6;
const OVERLAY_SAVE_RECORD = 7;
const OVERLAY_SUMMARY_CODE = 8;
// audit-hardening (AUD-01, docs/plans/audit-hardening.md §2): the disk's
// identity sector, the one before the record, which nothing else uses (the
// summary code may take 584-597). The build writes it; the game only reads
// it, through the directory, before every PUT.
const OVERLAY_IDENTITY = 9;
const OVERLAY_MENU = 10;
const OVERLAY_L2 = 11;
const OVERLAY_CONTENT = 12;
const OVERLAY_CAMPAIGN = 13;
const weaponRolesAbiInclude = fs.readFileSync(path.join(rootDirectory, "src/hybrid/weapon-roles-abi.inc"));
const attractAbiInclude = fs.readFileSync(path.join(rootDirectory, "src/hybrid/attract-abi.inc"));
const attractAbi = new Map([...attractAbiInclude.toString().matchAll(
  /^(ATTRACT_\w+)\s*=\s*(\$[0-9a-f]+|\d+)$/gmi)].map(([, name, number]) =>
  [name, Number(number.replace("$", "0x"))]));
const attractAddress = attractAbi.get("ATTRACT_RUN");
const attractSector = attractAbi.get("ATTRACT_SECTOR");
const attractSectors = attractAbi.get("ATTRACT_SECTORS");
const attractMenuAddress = attractAbi.get("ATTRACT_MENU_RETURN");
const asteroidBonusAbiInclude = fs.readFileSync(path.join(rootDirectory, "src/hybrid/asteroid-bonus-abi.inc"));
const dockAbiInclude = fs.readFileSync(path.join(rootDirectory, "src/hybrid/repair-dock-abi.inc"));
const dockAbi = new Map([...dockAbiInclude.toString().matchAll(
  /^(DOCK_\w+)\s*=\s*(\$[0-9a-f]+|\d+)$/gmi)].map(([, name, number]) =>
  [name, Number(number.replace("$", "0x"))]));
const dockAddress = dockAbi.get("DOCK_INSTALL");
const dockSector = dockAbi.get("DOCK_SECTOR");
const dockSectors = dockAbi.get("DOCK_SECTORS");
const dockData = LEVEL_BUFFER_ADDRESS + 0x700 + DOCK_OFFSET;
const dockRecipe = LEVEL_BUFFER_ADDRESS + 0x700 + ISLAND_REPLACEMENT_OFFSET;
const weaponRolesAbi = new Map([...weaponRolesAbiInclude.toString().matchAll(
  /^(WEAPON_ROLES_\w+)\s*=\s*(\$[0-9a-f]+|\d+)$/gmi)].map(([, name, number]) =>
  [name, Number(number.replace("$", "0x"))]));
const weaponRolesAddress = weaponRolesAbi.get("WEAPON_ROLES_FIRE");
const weaponRolesSector = weaponRolesAbi.get("WEAPON_ROLES_SECTOR");
const weaponRolesSectors = weaponRolesAbi.get("WEAPON_ROLES_SECTORS");
const weaponRolesCapacity = weaponRolesAbi.get("WEAPON_ROLES_CAPACITY");
// Reserve the full M6 range, with only the checked fighter run installed here.
const m6BaseSector = 224;
const m6ReservedSectors = 14;
const campaignAddress = 0x5c00;
const campaignCapacityBytes = 512;
const campaignSector = 628;
const campaignReservedSectors = 4;
const campaignLoadSectors = 4;
const identitySectorNumber = 598;
const summaryCodeSector = 584;
// Owner decision 2026-10-03: the module's home is $0500-$0BFF (1,792 B), so its
// run may take up to 14 sectors, 584-597, below the save record at 599.
const summaryModuleCapacityBytes = 0x0c00 - 0x0500;
const summaryCodeMaxSectors = summaryModuleCapacityBytes / 128;
const saveRecordSector = 599;
const summaryArtBaseSector = 600;
// VS65-157 (overlays v2 P1, docs/plans/overlays-v2.md §6.1): the per-region
// behaviour runs, one per region, in the free tail after the boss death's
// 32-sector reservation (720-751). Each is the whole window $0C00-$117F, 11
// sectors. The loader in the region's art run names its run's sectors itself:
// four entries in the reader's level directory (ids 13-16, the design's
// fix (a)) cost 9 packed bytes in a reader record with 3 B of slack - one boot
// sector more (MEASURED, VS65-157) - so the reader stays byte-identical.
const behaviourRunBaseSector = 752;
// VS65-174 (campaign enemies v2 T2, owner decision 2026-12-03): one run per
// level. Levels 1-4 take the four slots 752-795 the per-region runs had;
// levels 5-12 follow the menu code's reservation (796-835) in the free tail,
// 836-923. Every run is read whole (11 sectors), as before.
const behaviourRunCount = 12;
const behaviourRunLowCount = 4;
const behaviourRunHighBaseSector = 836;
const behaviourRunLevelsPerRegion = 3;
const behaviourRunAddress = 0x0c00;
const behaviourRunBytes = 0x0580;
const REGION_RUN_SECTORS = behaviourRunBytes / 128;
const behaviourRunStartSector = (level) => (level <= behaviourRunLowCount
  ? behaviourRunBaseSector + (level - 1) * REGION_RUN_SECTORS
  : behaviourRunHighBaseSector + (level - 1 - behaviourRunLowCount) * REGION_RUN_SECTORS);
const regionRunAbiSource = fs.readFileSync(path.join(rootDirectory, "src", "hybrid", "region-run-abi.inc"));
{
  const abi = regionRunAbiSource.toString("utf8");
  const constant = (name) => {
    const match = new RegExp(`^${name}\\s*=\\s*(\\$[0-9A-Fa-f]+|\\d+)`, "m").exec(abi);
    return match === null ? null : match[1].startsWith("$") ? Number.parseInt(match[1].slice(1), 16) : Number(match[1]);
  };
  if (constant("REGION_RUN_ADDRESS") !== behaviourRunAddress || constant("REGION_RUN_BYTES") !== behaviourRunBytes ||
    constant("REGION_RUN_COUNT") !== behaviourRunCount ||
    constant("REGION_RUN_LEVELS_PER_REGION") !== behaviourRunLevelsPerRegion) {
    throw new Error("VS65-157: src/hybrid/region-run-abi.inc and scripts/build.mjs disagree on the region run");
  }
}
const summaryStagingAddress = 0x7810;
const summaryModuleAddress = 0x0500;
// M5b-S3 / S4a-i (docs/plans/m5-loading-boss.md §5.11, §5.13.4; owner answers
// Q-S1, Q-S6, Q-B5, Q-B8): the boss's disk. Inside the 528-583 reservation:
// the boss code (slot A, up to 16 sectors from 528, sized to use), the ONE
// shared three-sector install run at 544 (read to the staging RAM at $7810 and
// run in place) and slot C (the C controller at $1000, up to 16 sectors from
// 547, sized to use) - 35 of 56. Each region's runs in its own 16 sectors from
// 632: the theme (2, to $7990, read FIRST through the region's directory
// entry), band A (3, rows 0-5 to $A880), band B (3, rows 6-7 + tables to
// $AC80) and the charset (<= 8, sized to use, to $0C00), the last three read
// by slot A's head.
const OVERLAY_BOSS_CODE = 1;
const OVERLAY_BOSS_REGION = 2;
const bossReservationSector = 528;
const bossReservationSectors = 56;
const bossCodeSector = 528;
const bossCodeMaxSectors = 16;
const bossInstallSector = bossCodeSector + bossCodeMaxSectors;
const bossInstallSectors = 3;
const bossInstallAddress = 0x7810;
const bossSlotCSector = bossInstallSector + bossInstallSectors;
const bossSlotCMaxSectors = BOSS_SLOT_C_BYTES / 128;
// M5b-S4b (owner decision Q7): slot D, the lasers and the boss's shots in the
// band, at $1900, up to 14 sectors after slot C's 16 (563-576), sized to use.
const bossSlotDSector = bossSlotCSector + bossSlotCMaxSectors;
const bossSlotDMaxSectors = BOSS_SLOT_D_BYTES / 128;
// M5b-S4b.5 (owner decision of 2026-10-07): slot E at $4C00, up to 5 sectors
// after slot D's 14 (577-581), inside the boss code reservation, sized to use.
const bossSlotESector = bossSlotDSector + bossSlotDMaxSectors;
// M6: whole sectors only - a fifth sector of slot E's 576 B could never be
// read (the overrun check below), so 581 is not slot E's.
const bossSlotEMaxSectors = Math.floor(BOSS_SLOT_E_BYTES / 128);
// M6 (docs/plans/m6-void-lance.md §3, §6; owner decision BD 6): the lance run
// - the VOID LANCE (src/hybrid/lance.s, src/c/lance.c), read at every boss
// entry after slot E - landing in the window's unclaimed tail from $BBFF
// down: its RAM is the top LANCE_SECTORS x 128 B, below which the window's
// record may grow (the build fails when it reaches them). Its BSS is inside
// the run, read as zeros. Journal §BG's meter and readiness indicator took it
// past the boss code reservation's three free sectors (581-583, 384 B: plan
// §6.3), so it has its own reservation at the disk's free tail (712 on; the
// Phase A probe's place, plan §3), and 581-583 are free again: five sectors
// (712-716) since journal §BH's hollow mark and dry shot (C had 7 B left in
// four), with journal §BI's charge ramp and discharge; six (712-717) since
// journal §BL's torpedo and HUD meter (the owner's limit; the PMG gauges'
// seventh is gone).
const BOSS_LANCE_BASE_SECTOR = 712;
const bossLanceSector = BOSS_LANCE_BASE_SECTOR;
const BOSS_LANCE_SECTORS = 6;
const BOSS_LANCE_BYTES = BOSS_LANCE_SECTORS * 128;
const BOSS_LANCE_ADDRESS = LANCE_RAM_END - BOSS_LANCE_BYTES;
// Journal §BL (the owner's answer of 2026-10-21): the lance's second run,
// slot H - page 4 ($0400-$04FF, the OS's cassette buffer), two sectors right
// after the lance run's (718-719): the HUD meter, the explosion and the
// torpedo's shapes.
const BOSS_LANCE_PAGE_SECTOR = BOSS_LANCE_BASE_SECTOR + BOSS_LANCE_SECTORS;
const BOSS_LANCE_PAGE_SECTORS = 2;
const BOSS_LANCE_PAGE_BYTES = BOSS_LANCE_PAGE_SECTORS * 128;
const BOSS_LANCE_PAGE_ADDRESS = 0x0400;
const BOSS_LANCE_RUNS_SECTORS = BOSS_LANCE_SECTORS + BOSS_LANCE_PAGE_SECTORS;
// The lance's state in the zero page (not on the disk): $B6-$C5 at most.
const BOSS_LANCE_ZP_ADDRESS = 0xb6;
const BOSS_LANCE_ZP_BYTES = 16;
const bossRegionBaseSector = 632;
const bossRegionCount = 4;
// audit-hardening (AUD-01): what the disk's identity names - the layout's
// reservations, never a run's size or bytes - so every build of this layout,
// and every copy of its ATR, carries the same identity (scripts/disk-guard.mjs).
const diskLayout = Object.freeze({
  levelBaseSector, levelBufferSectors, overlayBaseSector, identitySector: identitySectorNumber,
  saveRecordSector, summaryCodeSector, summaryCodeMaxSectors, summaryArtBaseSector,
  summaryArtSectors: SUMMARY_ART_SECTORS, bossReservationSector, bossReservationSectors,
  campaignSector, campaignReservedSectors,
  m6BaseSector, m6ReservedSectors,
  bossRegionBaseSector, bossRegionSectors: BOSS_REGION_SECTORS, bossRegionCount,
  // S5-1: the region blocks' reservation (slot F's runs).
  bossBlockBaseSector: BOSS_BLOCK_BASE_SECTOR, bossBlockSectors: BOSS_BLOCK_SECTORS,
  // feat/boss-banners: the regions' banner runs' reservation.
  bossBannerBaseSector: BANNER_BASE_SECTOR, bossBannerSectors: BANNER_REGION_SECTORS,
  // M6 (journal §BG): the lance run's reservation.
  bossLanceBaseSector: BOSS_LANCE_BASE_SECTOR, bossLanceSectors: BOSS_LANCE_RUNS_SECTORS,
  bossDeathBaseSector: 720, bossDeathSectors: 32, atrSectors: 1040,
  // VS65-157: the region behaviour runs' reservation; VS65-174: one run per
  // level, the first four from the base, the rest from the high base.
  regionRunBaseSector: behaviourRunBaseSector, regionRunSectors: REGION_RUN_SECTORS,
  regionRunCount: behaviourRunCount, regionRunLowCount: behaviourRunLowCount,
  regionRunHighBaseSector: behaviourRunHighBaseSector,
  menuCodeBaseSector: 796, menuCodeReservedSectors: 40,
});
const diskIdentity = identityBlock(diskLayout);
// The window copies this many bytes of the region's staging run over the
// level's track (src/hybrid/c-asm-abi.s `@theme`, an 8-bit loop that wraps).
const bossThemeCopyBytes = 256;
// Music v2 §1.4 placement G1 (owner answer Q-P1 ACCEPTED, 2026-09-22). The
// gameplay music player is code inside the per-level image: it sits directly
// behind the eight-byte header and executes from $A608 once the image is in
// LEVEL_BUFFER. The reservation is sized for the v2 player (534 B) so this
// transport change is paid exactly once, in the placement commit; the v1
// player that moves here first uses 355 B of it.
const levelHeaderBytes = 8;
const gameplayMusicSectors = 5;
const gameplayMusicAddress = levelBufferAddress + levelHeaderBytes;
const gameplayMusicCapacityBytes = gameplayMusicSectors * 128 - levelHeaderBytes;
// Capital hull set v1 step 2 (plan §3.1): the region's enemy hull style — its
// packed map, codebook, seven surface glyphs and per-row collision boundaries,
// 280 B — rides in the three sectors behind the music, and the level's allied
// steel is one byte inside it (decision 2). The runtime reads it at fixed
// addresses, so the block's home in the image is a build constant.
const hullBlockBytes = HULL_STYLE_BLOCK_BYTES;
const hullBlockOffsets = HULL_STYLE_BLOCK_OFFSETS;
const hullBlockAlliedColpf1Offset = HULL_STYLE_BLOCK_OFFSETS.alliedColpf1;
const hullBlockSectors = 3;
const hullBlockImageOffset = gameplayMusicSectors * 128;
const hullBlockAddress = levelBufferAddress + hullBlockImageOffset;
// One-based sector within the image where roadmap 4.6's LevelDef starts.
// Recorded in header byte 7, which was reserved and zero until now.
const levelDefFirstSector = gameplayMusicSectors + hullBlockSectors + 1;
// Roadmap 4.6 step 1 (docs/plans/director-4.6.md §2.1, §8): the image grows
// from 8 to 13 sectors to carry the three LevelDef pages the compiler emits -
// core $AA00, payload $AB00, HullGeometry $AC00. Sectors 1-8 are untouched:
// the header keeps byte 7 = 9, the music block and the hull block keep their
// frozen addresses and their bytes. Nothing resident reads the new pages yet;
// the Director arrives at step 2, the payload at step 5, the geometry at
// step 4. No boot sector is bought - the block is outside the boot transport,
// exactly as the music and hull moves were - and the ATR START GAME read grows
// by five sectors behind the loader screen.
const levelOneSectors = LEVEL_IMAGE_SECTORS;
// Decision 2: the first half of the campaign flies in the brighter steel the
// owner chose at the step-1 smoke; the second half is colder. $84 is
// provisional — the owner picks the final darker step ($84 or $86) at this
// step's smoke.
const alliedSteelFirstHalf = 0x88;
const alliedSteelSecondHalf = 0x84;
const basicWindowEndExclusive = 0xbc20;
// Roadmap 4.5M-M2 cold-record relocation. The ABI cold record lands directly
// after A2 staging inside the entity-state page ($8018-$808C; consumed by
// publish_director_abi before init_entity_effects clears $8000-$80FF). The
// low-C image (full $F8 reservation) and the GLUE image (the Heavy window tail
// is retired by 4.5M-M3) travel as ONE LZ record that lands at coldLowGlueRecordAddress, above the
// packed resident staging (checked against the measured packed size) and below
// the direct-landing DIRECTOR_C_PRE record at $9D5E; ENTITY_CODE expands over it
// afterwards, so every consumer runs before unpack_entity_runtime.
const bootA2StagingAddress = 0x7f2b;
const abiColdRecordAddress = 0x8018;
const entityStatePageEndExclusive = 0x8100;
const coldLowGlueRecordAddress = 0x9b40;
const directorPreRunAddress = 0x9d5e;
const lowCodeReservationBytes = 0xf8;
// Roadmap 4.5M-M3: HYBRID_C_ARENA, one contiguous reusable runtime arena for
// cc65 code, cc65 read-only data and assigned ca65 helpers. It replaces the
// temporary 243-B HYBRID_C_HEAVY window ($7E12-$7F04) and its 44-B transport
// tail in the merged cold record. Its linked image (used bytes, at least the
// ca65 anchor) is its own DFMC record whose final destination is the arena
// itself: no hold, no publish copy. It ends before the A2 display lists (M6
// stage 1b: their shared header at $7F10, docs/plans/m6-gauges.md §2.2).
const hybridArenaAddress = 0x7bd0;
const hybridArenaEndExclusive = 0x7f10;
const hybridArenaCapacityBytes = hybridArenaEndExclusive - hybridArenaAddress;
const a2DisplayListAddress = 0x7f10;
const debrisVisualPolishEntityCodeBaselineBytes = 564;
const debrisVisualPolishEntityCodeBudgetBytes = 512;
const runtimeHeadroomHistoricalWallGate = 31568;
const entityEffectsBaselineWallCycles = 31440;
const entityEffectsBaselinePhysicalHeadroom = 4128;
const entityEffectsApprovedWallDelta = 600;
const entityEffectsFeatureWallLimit = 32040;
const entityEffectsFeatureMinimumHeadroom = 3528;
const debrisVisualPolishBaselineWallCycles = 32025;
const debrisVisualPolishBaselineHeadroomCycles = 3543;
const debrisVisualPolishApprovedWallDelta = 256;
const debrisVisualPolishWallLimit = 32281;
const debrisVisualPolishMinimumHeadroom = 3287;
const explosionFlashBaselineWallCycles = 32081;
const explosionFlashBaselineHeadroomCycles = 3487;
const explosionFlashApprovedWallDelta = 64;
const explosionFlashWallLimit = 32145;
const explosionFlashAbsoluteMinimumHeadroom = 3200;
const destructibleDebrisBaselineWallCycles = 32122;
const destructibleDebrisBaselineHeadroomCycles = 3446;
const destructibleDebrisTargetDeltaCycles = 640;
const destructibleDebrisHardDeltaCycles = 768;
const destructibleDebrisMinimumHeadroomCycles = 2800;
const destructibleDebrisEntityCodeBaselineBytes = 714;
const destructibleDebrisEntityCodeBudgetBytes = 768;
const destructibleDebrisRuntimeCodeBaselineBytes = 13697;
const destructibleDebrisRuntimeCodeBudgetBytes = 768;
const enemyBreakupBaselineWallCycles = 32719;
const enemyBreakupBaselineHeadroomCycles = 2849;
const enemyBreakupTargetDeltaCycles = 128;
const enemyBreakupHardDeltaCycles = 224;
const enemyBreakupMinimumHeadroomCycles = 2600;
const enemyBreakupRuntimeCodeBaselineBytes = 14184;
const enemyBreakupRuntimeCodeBudgetBytes = 512;
const runtimePayloadCompactionBaselineLinkedBytes = 14192;
const runtimePayloadCompactionBaselineEntityCodeBytes = 725;
const runtimePayloadCompactionBaselinePackedEntityBytes = 651;
const weaponPickupRapidFireBaselineRuntimeCodeBytes = 14316;
const weaponPickupRapidFireBaselineWallCycles = 32869;
const weaponPickupRapidFireTargetDeltaCycles = 128;
const weaponPickupRapidFireHardDeltaCycles = 256;
const weaponPickupRapidFireMinimumHeadroomCycles = 2400;
const spreadShotBaselineRuntimeCodeBytes = 14948;
const spreadShotBaselineEntityFeatureBytes = 1444;
const spreadShotTargetRuntimeDeltaBytes = 320;
const spreadShotHardRuntimeDeltaBytes = 448;
const spreadShotBaselineWallCycles = 32040;
const spreadShotTargetDeltaCycles = 200;
const spreadShotHardDeltaCycles = 500;
const spreadShotMinimumHeadroomCycles = 3028;
const shieldBoosterBaselineRuntimeCodeBytes = 15346;
const shieldBoosterBaselineEntityFeatureBytes = 1869;
const shieldBoosterHardRuntimeDeltaBytes = 512;
const shieldBoosterBaselineWallCycles = 32072;
const shieldBoosterTargetDeltaCycles = 350;
const shieldBoosterHardDeltaCycles = 496;
const shieldBoosterMinimumHeadroomCycles = 3000;
const frontendH31BaselineRuntimeCodeBytes = shieldBoosterBaselineRuntimeCodeBytes;
const frontendH31BaselineEntityFeatureBytes = shieldBoosterBaselineEntityFeatureBytes;
const frontendH31HardRuntimeDeltaBytes = 1280;
const broadsideRuntimeReservedBytes = 0x1a00;
// Roadmap 4.5M-M1: the packed STARFIELD travels as two independent LZ-10/5
// streams. Stream A is staged in the consumed extension cold source below the
// GLUE cold record ($7810-$7BCF); stream B in idle boot RAM behind the GLUE
// hold ($81FA-$85B9, inside the idle range to $8601). Each stream is moved by
// one exact 960-B resident pause-screen copy (the table-driven boot copier is
// stage-2 overlay code and is gone by then), so each must pack to <= 960 B; the
// total is gated separately (below) so the larger windows grant no content.
const starfieldStagingStreams = Object.freeze([
  Object.freeze({ id: "A", address: 0x7810, capacityBytes: 0x3c0, idleWindowEndExclusive: 0x7bd0 }),
  Object.freeze({ id: "B", address: 0x81fa, capacityBytes: 0x3c0, idleWindowEndExclusive: 0x8602 }),
]);
const starfieldStagingAddress = starfieldStagingStreams[0].address;
const starfieldStagingBytes = starfieldStagingStreams.reduce(
  (sum, { capacityBytes }) => sum + capacityBytes, 0);
// Superseded single-stream gates (kept for the record): reviewed correction
// gate 1,798 B (open owner decision, 1,805 B measured) and hard staging limit
// 1,819 B ($7810-$7F2A). The two-stream representation adds split overhead, so
// the reviewed total gates carry the identical content headroom on top of the
// measured 4.5M-M1 total rather than the sum of the staging windows.
const starfieldSingleStreamCorrectionGateBytes = 0x706;
const starfieldSingleStreamHardStagingBytes = 0x71b;
const starfieldSingleStreamPackedBytesAtSwap = 1805;
const starfieldPackedTotalBaselineBytes = 1811;
const starfieldPackedTotalCorrectionGateBytes = starfieldPackedTotalBaselineBytes -
  (starfieldSingleStreamPackedBytesAtSwap - starfieldSingleStreamCorrectionGateBytes);
const starfieldPackedTotalHardGateBytes = starfieldPackedTotalBaselineBytes +
  (starfieldSingleStreamHardStagingBytes - starfieldSingleStreamPackedBytesAtSwap);
const encounterDirectorEnabled = true;
const glueStagingAddress = coldLowGlueRecordAddress + lowCodeReservationBytes;
const glueFinalAddress = 0x4efe;
const directorRunAddress = 0x9d75;
const directorGuardAddress = 0x9ffa;
// White-only stars and one-cell PairShots retain the same loader implementation.
// The two-Heavy raster repair adds one 40-byte departing-row helper to A2.
// --asm-director only. Not re-measured for the 512-byte ADR-003 splash blob
// that now rides at the tail of the initial block: that mode has no build
// script, no test and no evidence in this tree, so the figure would be a guess.
// Re-measure it in the same change that revives the mode.
const expectedInitialContentBytes = 13165;
const expectedLinkedRuntimeBytes = 17549;
const expectedDirectorRawBytes = 644;
const expectedDirectorPackedBytes = 587;
const expectedGlueRawBytes = 250;
const expectedGluePackedBytes = 245;
const capitalPlayerCollisionAddress = 0x8b67;

function ensureDirectory(fsApi, directory) {
  const parts = directory.split("/").filter(Boolean);
  let current = "";
  for (const part of parts) {
    current += `/${part}`;
    try {
      fsApi.mkdir(current);
    } catch (error) {
      if (error?.errno !== 20) {
        throw error;
      }
    }
  }
}

async function runWasmTool(name, inputFiles, args, outputFiles) {
  const definition = toolchain[name];
  if (!definition) {
    throw new Error(`Unknown cc65 tool: ${name}`);
  }

  const factory = (await import(pathToFileURL(definition.gluePath).href)).default;
  const logLines = [];
  const module = await factory({
    noInitialRun: true,
    print: (line) => logLines.push(String(line)),
    printErr: (line) => logLines.push(String(line)),
  });

  for (const [virtualPath, bytes] of Object.entries(inputFiles)) {
    ensureDirectory(module.FS, path.posix.dirname(virtualPath));
    module.FS.writeFile(virtualPath, bytes);
  }

  for (const virtualPath of outputFiles) {
    ensureDirectory(module.FS, path.posix.dirname(virtualPath));
  }

  const status = module.callMain(args);
  if (status !== 0) {
    throw new Error(`${name} failed with status ${status}\n${logLines.join("\n")}`);
  }

  const outputs = {};
  for (const virtualPath of outputFiles) {
    try {
      outputs[virtualPath] = Buffer.from(module.FS.readFile(virtualPath));
    } catch (error) {
      throw new Error(`${name} did not create ${virtualPath}\n${logLines.join("\n")}`, { cause: error });
    }
  }

  return { outputs, log: logLines.join("\n") };
}

function parseViceLabels(labelText) {
  const labels = new Map();
  for (const line of labelText.split(/\r?\n/)) {
    const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
    if (match) {
      labels.set(match[2], Number.parseInt(match[1], 16));
    }
  }
  return labels;
}

function sha256(buffer) {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

function parseLinkSegmentSize(mapText, name) {
  const match = new RegExp(
    `^${name}\\s+[0-9A-F]+\\s+[0-9A-F]+\\s+([0-9A-F]+)`,
    "mi",
  ).exec(mapText);
  return match ? Number.parseInt(match[1], 16) : undefined;
}

function writeFile(targetPath, bytes) {
  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  fs.writeFileSync(targetPath, bytes);
}

// Roadmap 4.3 plan §4 [C5]: the reader links on its own, so the main-link
// entry points it calls reach it as generated equates - the direction
// director-abi.inc and integration-abi.inc already run. Generated after main
// links and assembled into the reader, so a moved routine is a build error
// rather than a jump into whatever now lives at the old address.
const SECTOR_READER_MAIN_SYMBOLS = Object.freeze([
  ["render_frontend_data", "draws a frontend record list through frontend_data_ptr"],
  ["wait_frame_start", "returns just after VCOUNT leaves zero"],
  ["pause_silence_audio", "zeroes AUDCTL and the audio channels"],
  ["clear_pmg_graphics_latches", "clears the PMG latches and stores NMIEN = 0"],
  ["clear_pmg", "clears player/missile memory"],
  ["clear_screen", "clears SCREEN"],
  ["frontend_text_display_list", "ANTIC 2, 24 rows, LMS SCREEN, no DLI"],
  ["start_gameplay", "the boundary the reader hands control to on success"],
  ["quit_gameplay_to_menu", "teardown to the main menu, used by the failure screen"],
  ["frontend_data_ptr", "zero-page source pointer read by render_frontend_data"],
  // M5a-S2 (docs/plans/m5-loading-boss.md §4.8): the transitions and the stat hooks.
  ["music_stop", "START GAME: the menu theme off, every channel silent"],
  ["music_stop_gameplay", "the level read: the music block is about to be overwritten"],
  ["hit_timer", "the hit SFX timer; zero gives channel 2 back to the music"],
  ["MUSIC_ACTIVE", "the music player's live flag (menu and gameplay share it)"],
  ["update_score_display", "the kill hook's continuation"],
  ["add_debris_score", "the debris hooks' continuation"],
  ["entity_debris_publish", "the capital-frame hook's continuation"],
  ["FIGHTER_PROJECTILE_LIFETIME", "the shot scan: $FF on a slot's allocation frame"],
  ["FIGHTER_PROJECTILE_ACTIVE", "the shot scan: a slot still holding its shot"],
  ["ENEMY_PENDING_DAMAGE", "this frame's damage per Heavy member"],
  ["ENEMY_PENDING_SOURCE", "this frame's best damage source per Heavy member"],
  ["CAPITAL_SECTOR_STATE", "the terminal COMPLETE the level's end waits for"],
  ["PLAYER_LIFECYCLE", "the level's end waits while the player is dying"],
]);

// M5a-S2: what the $0500 summary module calls in main.
const SUMMARY_MAIN_SYMBOLS = Object.freeze([
  ["render_frontend_data", "jsr clear_screen, then the record loop (the summary enters at +3)"],
  ["clear_screen", "clears SCREEN"],
  ["wait_frame_start", "returns just after VCOUNT leaves zero"],
  ["draw_summary_bcd_score", "five BCD digits in the summary score field"],
  ["dst_ptr", "zero-page destination pointer"],
  ["frontend_data_ptr", "zero-page source pointer read by render_frontend_data"],
  ["score_bcd_lo", "the score, packed BCD"],
  ["score_bcd_hi", "the score, packed BCD"],
  ["score_bcd_top", "the fifth score digit"],
  ["score_add_bcd", "add a two-byte BCD bonus to the live score"],
  ["MUSIC_ACTIVE", "the music player's live flag"],
  ["PLAYER_LIFECYCLE", "PLAYER_LIVES is the byte after it"],
  ["ACTIVE_GAMEPLAY_FRAME_LO", "the active gameplay clock, 16-bit"],
]);
// M5a-S2: what the $0500 summary module calls in the reader (its own link).
const SUMMARY_READER_SYMBOLS = Object.freeze([
  "sector_reader_read_run", "sector_reader_read_sectors", "sector_reader_load",
  "sector_reader_resident_hit", "sector_reader_restore_if_overlaid",
  "sector_reader_failure_screen", "sector_reader_frame_tick",
  "sector_reader_pokey_setup", "sector_reader_send_command", "sector_reader_begin_receive",
  "sector_reader_receive_byte", "sector_reader_tx_byte", "sector_reader_tx_done",
  "sector_reader_quiesce", "SAVE_RECORD_ENTRY",
  "sr_requested_id", "sr_sector_lo", "sr_sector_hi", "sr_sectors_left", "sr_dst",
  "overlay_directory", "SAVE_RECORD_SECTOR",
  // Owner review (2026-10-03): START GAME's top line, one record in the
  // reader; and the VCOUNT the reader's waits compare with, re-synced when
  // the summary's count starts.
  "sr_engaging_record", "sr_vcount_last",
  // M5b-S3 (Q-S4): START GAME restores what the boss patched, gated by the
  // same flag as the reader's slot-A restore.
  "sr_slot_a_overlaid",
]);

// Light multiplicity step 1b (plan §3.1 [C1]): the Light ASM kernel is its own
// link after main, in the shape roadmap 4.3 proved for the sector reader. These
// are every main-link symbol it touches - 13 call targets and 12 data symbols -
// and they are generated from the linked main image, so a moved routine is a
// build error rather than a jump into whatever now lives at the old address.
const LIGHT_KERNEL_MAIN_SYMBOLS = Object.freeze([
  ...["ENTITY_TYPE", "ENTITY_X", "ENTITY_Y", "FIGHTER_EXPLOSION_TIMER",
    "FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT", "EFFECT_ACTIVE_MASK", "EFFECT_RENDER_ID",
    "EFFECT_GROWTH_GLYPH_BASE", "PICKUP_BOOST_COLOUR", "weapon_pickup_spawn_capsule_at",
    "weapon_pickup_release", "weapon_pickup_release_active_mask", "weapon_pickup_collect_booster",
    "integration_pickup_reveal_body", "update_hud_status"].map(name => [name, "M6 LIFE capsule hardware veneer"]),
  ["entity_effects_update", "the effects tick the Light update runs first"],
  ["entity_debris_publish", "debris, published below the Light in the late window"],
  ["erase_fighter_projectile_overlays", "PairShot erase; the Light erase follows it"],
  ["entity_player_fighter_projectile_target", "the debris/Raider target the shot scan defers to"],
  ["resolve_effect_backing_below_player_pairshot", "render capture chain"],
  ["resolve_effect_backing_below_interactive_debris", "render capture chain"],
  ["resolve_effect_backing_below_transient_effect", "render capture chain"],
  ["ENTITY_SCREEN_HI", "debris on screen: a space capture skips the chain only without it"],
  ["clear_transient_effects", "breakup precondition"],
  ["spawn_breakup_effects_at", "breakup feedback at the Light's cell"],
  ["apply_light_contact_damage", "VS65-134: Light contact, 3/5/7 HULL units through the shared player damage gate"],
  ["apply_broadside_player_damage", "VS65-134: the hole-B capital damage pin, asserted"],
  ["apply_scaled_player_damage", "VS65-134: the shared adc #3 in front of the player damage gate"],
  ["DIFFICULTY_SETTING", "VS65-134: capital damage by difficulty"],
  ["light_add_score", "BROADSIDE pad, absolute,X by archetype offset"],
  ["update_score_display", "score publication"],
  ["play_hit_sound", "kill feedback"],
  ["light_glyph", "Wingman then Interceptor art, ENTITY_CODE tail"],
  ["dst_ptr", "zero-page destination pointer the publish loop uses"],
  ["PLAYFIELD_ROW_LO", "ring row address table, low bytes"],
  ["PLAYFIELD_ROW_HI", "ring row address table, high bytes"],
  ["player_x", "player position, contact test"],
  ["player_y", "player position, contact test"],
  ["FIGHTER_PROJECTILE_ACTIVE", "shared PairShot pool"],
  ["FIGHTER_PROJECTILE_LIFETIME", "shared PairShot pool"],
  ["FIGHTER_PROJECTILE_X", "shared PairShot pool"],
  ["FIGHTER_PROJECTILE_Y", "shared PairShot pool"],
  ["FIGHTER_PROJECTILE_PREV_Y", "shared PairShot pool"],
  ["hud_booster_backing", "the STARFIELD neighbour the old resolver was bounded against"],
  ["frontend_data_ptr", "fix/boss-polish: the boss title's records, read by the renderer"],
  ["render_frontend_records", "fix/boss-polish: the boss title drawn under WARNING, no clear"],
  // Pure main.s constants. ca65 emits an `=` constant into the label file only
  // when it is exported, so main.s exports these nine for the kernel; that also
  // makes a renamed or deleted constant a build error here.
  ["CHARSET", "glyph bank base"],
  ["CH_SPACE", "blank cell"],
  ["PLAYER_LIFECYCLE", "DYING / GAME OVER are odd"],
  ["PLAYER_HEALTH_UNITS", "full player damage on contact"],
  ["PLAYER_COLLISION_LAST_ROW", "contact test, vertical wrap bound"],
  ["PLAYER_VISIBLE_WIDTH_HPOS", "contact test, horizontal wrap bound"],
  ["WEAPON_PICKUP_GLYPH_BASE", "the retired pickup bank the Light codes reuse"],
  ["FIGHTER_PROJECTILE_FREE", "empty PairShot slot"],
  ["FIGHTER_PROJECTILE_INTERCEPTOR", "hostile owner bits"],
  ["FIGHTER_PROJECTILE_INTERCEPTOR_EMITTER_MASK", "leader-slot attribution mask"],
  ["FIGHTER_PROJECTILE_WEAPON_CLASS_SHIFT", "weapon_class shift above the owner bits"],
  // VS65-106/125: the gameplay DLI's COLPF0 and COLPF3 loads, whose operands
  // level_look_hook (hole B) patches at every gameplay start.
  ["gameplay_dli_colpf0_load", "level look hook: COLPF0 immediate at +1"],
  ["gameplay_dli_colpf3_load", "level look hook: COLPF3 immediate at +1"],
  ["near_star_step_load", "level look hook: near-star phase step at +1"],
  ["near_star_clear_step_load", "level look hook: matching erase step at +1"],
  // VS65-254: the pre-fence PairShot map (PAIRSHOT_MAP segment).
  ["FIGHTER_PROJECTILE_PREPARED", "VS65-254 map: bit 7, mapped before the fence"],
  ["FIGHTER_PROJECTILE_NEXT_CODE", "VS65-254 map: the slot's screen code"],
  ["FIGHTER_PROJECTILE_NEXT_LO", "VS65-254 map: the slot's cell, low"],
  ["FIGHTER_PROJECTILE_NEXT_HI", "VS65-254 map: the slot's cell, high"],
  ["GAMEPLAY_DIVIDER_SCREEN", "VS65-254 map: the divider row's cell base"],
  ["hostile_projectile_screen_code", "VS65-254 map: a hostile slot's code"],
  ["PAIRSHOT_MAP_BASE", "VS65-254 map: main's constant for map_fighter_projectile_slot"],
]);

// The kernel's five entry points, in the frozen order of its vector table. Each
// is three bytes; main.s reaches them by constant, exactly as it reaches the
// sector reader at $A000.
const LIGHT_KERNEL_VECTORS = Object.freeze([
  ["LIGHT_KERNEL_PUBLISH", "light_publish: PairShot erase, Light erase, debris, Light render"],
  ["LIGHT_KERNEL_UPDATE", "light_update: effects tick, C tick, emission, install, contact"],
  ["LIGHT_KERNEL_SHOT", "light_shot: player PairShot scan, X = projectile slot"],
  ["LIGHT_KERNEL_BACKING", "light_backing: debris resolver then the Light resolver"],
  ["LIGHT_KERNEL_CELL_RESOLVE", "light_cell_resolve_sanitized: near-star sanitise then resolve"],
]);

// M5a-S1 (docs/plans/m5-loading-boss.md §4.1): every resident call into the
// capital group goes through this table, appended to the Light kernel's frozen
// vector block in the code window. The capital overlay's entries are jumps to
// the real routines; a later overlay (the boss) installs its own image with
// the same meanings. Entries are only ever APPENDED: main.s binds to
// CAPITAL_VECTOR_* by index through director-abi.inc, and the sector reader
// carries the same image to put the table back after a capital restore.
// These are the group's entry points from outside it, found by call graph
// (§4.1 estimated "~20"; the other plan names are calls inside the group).
const CAPITAL_VECTORS = Object.freeze([
  ["CAPITAL_VECTOR_INIT", "init_broadside", "start_gameplay: capital state, flash and explosion slots"],
  ["CAPITAL_VECTOR_UPDATE", "update_broadside", "handle_collisions: the per-frame shell tick"],
  ["CAPITAL_VECTOR_TICK_EXPLOSIONS", "tick_capital_explosions", "main_loop, frame visuals"],
  ["CAPITAL_VECTOR_TICK_FLASHES", "tick_launch_flashes", "main_loop, frame visuals"],
  ["CAPITAL_VECTOR_ENGINE", "update_engine_animation", "main_loop, frame visuals"],
  ["CAPITAL_VECTOR_HULL_CONTACT", "handle_player_hull_contact", "main_loop, player against the hull"],
  ["CAPITAL_VECTOR_RENDER_FLASHES", "render_launch_flashes", "render_launch_flashes_with_capital_debris"],
  ["CAPITAL_VECTOR_RENDER_EXPLOSIONS", "render_capital_explosions", "main_loop, effect visuals"],
  ["CAPITAL_VECTOR_SECTOR_COMPLETION", "update_sector_completion", "integration_update_sector_completion"],
  ["CAPITAL_VECTOR_RESTORE_MUZZLES", "restore_active_muzzles", "scroll_world_columns, before the ring copy"],
  ["CAPITAL_VECTOR_PREPARE_ROW", "prepare_next_hull_row", "update_starfield, frames without a hull step"],
  ["CAPITAL_VECTOR_SCROLL_HULL", "scroll_hull_columns", "update_starfield, the hull step"],
]);

function renderCapitalVectorsInclude(labels) {
  const lines = [
    "; Generated by scripts/build.mjs for M5a-S1 - do not edit.",
    "; The capital vector table: one JMP per entry, in CAPITAL_VECTORS order.",
    "",
  ];
  for (const [constant, target, note] of CAPITAL_VECTORS) {
    const address = labels.get(target);
    if (!Number.isInteger(address)) {
      throw new Error(`M5a-S1: main.s no longer has ${target}, capital vector ${constant}`);
    }
    lines.push(`    jmp $${address.toString(16).toUpperCase().padStart(4, "0")}` +
      `   ; ${constant}: ${target} - ${note}`);
  }
  return `${lines.join("\n")}\n`;
}

function renderLightKernelMainAbiInclude(labels) {
  const lines = [
    "; Generated by scripts/build.mjs for Light multiplicity step 1b - do not edit.",
    "; Main-link symbols the Light ASM kernel touches. The kernel is its own link",
    "; (plan §3.1 [C1]); these are its only dependencies on main.s.",
    "",
  ];
  for (const [name, note] of LIGHT_KERNEL_MAIN_SYMBOLS) {
    const address = labels.get(name);
    if (!Number.isInteger(address)) {
      throw new Error(`4.6: main.s no longer exports ${name}, which the Light kernel uses`);
    }
    lines.push(`${name.padEnd(46)} = $${address.toString(16).toUpperCase().padStart(4, "0")}` +
      `   ; ${note}`);
  }
  return `${lines.join("\n")}\n`;
}

// Music v2 §1.4: the gameplay music player links on its own, after main, so
// the main-link symbols it touches reach it as generated equates - the shape
// the sector reader and the Light kernel already use. A moved or renamed
// symbol is a build error here rather than a jump into whatever now lives at
// the old address.
const GAMEPLAY_MUSIC_MAIN_SYMBOLS = Object.freeze([
  ["sound_enabled", "the SOUND option; no music starts while it is off"],
  ["fire_timer", "shot SFX on channel 1; suppresses the music write there"],
  ["hit_timer", "hit SFX on channel 2; suppresses the music write there"],
  ["MUSIC_ACTIVE", "transport flag main tests before calling the tick"],
  ["MUSIC_ROW_TIMER", "frames to the next row"],
  ["MUSIC_SEQUENCE_INDEX", "position in the pattern sequence"],
  ["MUSIC_PATTERN_ROW", "row inside the current pattern"],
  ["GAME_MUSIC_COLUMN", "2 B: the column offset each voice is reading"],
  ["GAME_MUSIC_DIVIDER", "2 B: the note each voice holds"],
  ["GAME_MUSIC_AGE", "2 B: envelope cursor per voice, $FF while resting"],
  ["GAME_MUSIC_ENABLED", "the persistent GAME MUSIC option"],
  ["PLAYER_LIFECYCLE", "the death mute test"],
  ["PLAYER_DYING", "the lifecycle value that mutes both voices"],
]);

// The player's three entry points, in the frozen order of its vector table.
// Each is three bytes; main.s reaches them by constant, exactly as it reaches
// the sector reader at $A000 and the Light kernel in the code window.
const GAMEPLAY_MUSIC_VECTORS = Object.freeze([
  ["GAMEPLAY_MUSIC_START", "music_start_gameplay: arm the transport at row zero"],
  ["GAMEPLAY_MUSIC_TICK", "music_tick_gameplay: one PAL frame of score and publication"],
  ["GAMEPLAY_MUSIC_RESTORE", "music_restore_gameplay_channels: republish the cached voices"],
]);

function renderGameplayMusicAbiInclude() {
  const hex = (value) => `$${value.toString(16).toUpperCase().padStart(4, "0")}`;
  const lines = [
    "; Generated by scripts/build.mjs for music v2 §1.4 - do not edit.",
    "; The gameplay music player's frozen entry vectors inside the per-level",
    "; image. main.s calls these three addresses and nothing else in that link.",
    "",
    `GAMEPLAY_MUSIC_BLOCK                   = ${hex(gameplayMusicAddress)}`,
    `GAMEPLAY_MUSIC_BLOCK_END               = ${hex(gameplayMusicAddress + gameplayMusicCapacityBytes)}`,
  ];
  GAMEPLAY_MUSIC_VECTORS.forEach(([name, note], index) => {
    lines.push(`${name.padEnd(38)} = ${hex(gameplayMusicAddress + index * 3)}   ; ${note}`);
  });
  return `${lines.join("\n")}\n`;
}

// The level hull block's frozen addresses inside the level buffer. main.s
// reads the block only through these, exactly as it reaches the gameplay music
// player only through its three vectors.
function renderLevelHullBlockInclude() {
  const hex = (value) => `$${value.toString(16).toUpperCase().padStart(4, "0")}`;
  return [
    "; Generated by scripts/build.mjs for hull set v1 step 2 - do not edit.",
    "; The per-level enemy hull style, inside the level image at sector " +
      `${gameplayMusicSectors + 1}.`,
    "",
    `LEVEL_HULL_BLOCK                       = ${hex(hullBlockAddress)}`,
    `LEVEL_HULL_BLOCK_STYLE_ID              = ${hex(hullBlockAddress + 0)}`,
    `LEVEL_HULL_BLOCK_ALLIED_COLPF1         = ${hex(hullBlockAddress + hullBlockAlliedColpf1Offset)}`,
    `LEVEL_HULL_BLOCK_PACKED_MAP            = ${hex(hullBlockAddress + hullBlockOffsets.packedMap)}`,
    `LEVEL_HULL_BLOCK_CODEBOOK              = ${hex(hullBlockAddress + hullBlockOffsets.codebook)}`,
    `LEVEL_HULL_BLOCK_GLYPHS                = ${hex(hullBlockAddress + hullBlockOffsets.glyphs)}`,
    `LEVEL_HULL_BLOCK_BOUNDARIES            = ${hex(hullBlockAddress + hullBlockOffsets.collisionBoundaries)}`,
    `LEVEL_HULL_BLOCK_END                   = ${hex(hullBlockAddress + hullBlockBytes)}`,
    "",
  ].join("\n") + "\n";
}

function renderGameplayMusicMainAbiInclude(labels) {
  const lines = [
    "; Generated by scripts/build.mjs for music v2 §1.4 - do not edit.",
    "; Main-link symbols the gameplay music player touches. The player is its",
    "; own link (plan §1.4 placement G1); these are its only dependencies on",
    "; main.s.",
    "",
  ];
  for (const [name, note] of GAMEPLAY_MUSIC_MAIN_SYMBOLS) {
    const address = labels.get(name);
    if (!Number.isInteger(address)) {
      throw new Error(`music v2: main.s no longer exports ${name}, which the gameplay ` +
        "music player uses");
    }
    lines.push(`${name.padEnd(30)} = $${address.toString(16).toUpperCase().padStart(4, "0")}` +
      `   ; ${note}`);
  }
  return `${lines.join("\n")}\n`;
}

function renderSectorReaderMainAbiInclude(labels) {
  const lines = [
    "; Generated by scripts/build.mjs for roadmap 4.3 - do not edit.",
    "; Main-link entry points the sector reader calls. The reader is its own",
    "; link (plan 4 [C5]); these are its only dependencies on main.s.",
    "",
  ];
  for (const [name, note] of SECTOR_READER_MAIN_SYMBOLS) {
    const address = labels.get(name);
    if (!Number.isInteger(address)) {
      throw new Error(`4.3: main.s no longer exports ${name}, which the sector reader calls`);
    }
    lines.push(`${name.padEnd(30)} = $${address.toString(16).toUpperCase().padStart(4, "0")}` +
      `   ; ${note}`);
  }
  return `${lines.join("\n")}\n`;
}

// Roadmap 4.3 level image (plan §1.4). v1 carries an inert pattern the gates
// read back byte-exact; 4.6 replaces the payload with LevelDef and hull data.
// The eight-byte header is exactly what sector_reader_validate checks.
function buildLevelImage({ id, sectors, musicBytes, hullBlock, alliedColpf1, levelPages, levelTails }) {
  const bytes = Buffer.alloc(sectors * 128);
  bytes[0] = "V".charCodeAt(0);
  bytes[1] = "S".charCodeAt(0);
  bytes[2] = LEVEL_FORMAT_VERSION;
  bytes[3] = id;
  bytes[4] = sectors;
  bytes.writeUInt16LE(bytes.length - levelHeaderBytes, 5);
  // Header byte 7 was reserved and zero. Music v2 §1.4 gives it a meaning:
  // the one-based sector inside the image where LevelDef starts, because
  // sectors 1..gameplayMusicSectors now carry the gameplay music player.
  bytes[7] = levelDefFirstSector;
  for (let index = levelHeaderBytes; index < bytes.length; index += 1) {
    bytes[index] = ((index * 7) + (id * 0x1d) + 0x5a) & 0xff;
  }
  if (musicBytes.length > gameplayMusicCapacityBytes) {
    throw new Error(`music v2: the gameplay music block is ${musicBytes.length} B of ` +
      `${gameplayMusicCapacityBytes} B reserved at $${gameplayMusicAddress.toString(16)}`);
  }
  musicBytes.copy(bytes, levelHeaderBytes);
  // Step 2: the region's hull block, with the level's allied steel stamped
  // into it. The generator emits the block per STYLE and leaves byte 2 zero;
  // the colour is per LEVEL, so it is written here (plan §13 decision 2).
  if (hullBlock.length !== hullBlockBytes) {
    throw new Error(`the hull block is ${hullBlock.length} B; the level image reserves ` +
      `${hullBlockBytes} B at sector ${gameplayMusicSectors + 1}`);
  }
  hullBlock.copy(bytes, hullBlockImageOffset);
  bytes[hullBlockImageOffset + hullBlockAlliedColpf1Offset] = alliedColpf1;
  // VS65-33: LIFE and the Light kill routines, the Light kernel link's
  // LIFE_LEVEL_A/B, in the two holes the image leaves (src/hybrid/life-capsule.s).
  for (const { address, data } of levelTails) {
    data.copy(bytes, address - levelBufferAddress);
  }
  // Roadmap 4.6 step 1: the three compiled LevelDef pages. They are written
  // last and over the inert pattern, so sectors 1-8 stay byte-identical to the
  // image that shipped before this step.
  if (levelPages) {
    for (const [page, offset, size] of [
      [levelPages.core, LEVEL_CORE_OFFSET, LEVEL_CORE_BYTES],
      [levelPages.payload, LEVEL_PAYLOAD_OFFSET, LEVEL_PAYLOAD_BYTES],
      [levelPages.geometry, LEVEL_GEOMETRY_OFFSET, LEVEL_GEOMETRY_BYTES],
      [levelPages.islands, 0x700, 256],
    ]) {
      if (page.length !== size) {
        throw new Error(`4.6 level ${id}: a LevelDef page is ${page.length} B, not ${size}`);
      }
      if (offset + size > bytes.length) {
        throw new Error(`4.6 level ${id}: the LevelDef pages need ` +
          `${offset + size} B; the image is ${bytes.length} B`);
      }
      page.copy(bytes, offset);
    }
    // VS65-149: each successive level in a trio scrolls the stars faster.
    bytes[LEVEL_PAYLOAD_OFFSET + LEVEL_LOOK_STAR_STEP_OFFSET] = [1, 2, 3][(id - 1) % 3];
  }
  return bytes;
}

// The resident directory the reader indexes by level id. Generated so the
// sector numbers can never drift from where the build actually put the runs.
function renderOverlayDirectoryInclude({ runs, slotAddress, slotBytes, vectorImage, entries = [] }) {
  const byte = (value) => `$${(value & 0xff).toString(16).padStart(2, "0")}`;
  const lines = [
    "; Generated by scripts/build.mjs for M5a-S1 - do not edit.",
    `; Overlay directory: ${OVERLAY_DIRECTORY.length} entries of {sector_lo, sector_hi, count, dest_lo, dest_hi}.`,
    "; A zero count means the build placed no run there; sector_reader_read_run",
    "; rejects it without touching SIO.",
    `OVERLAY_DIRECTORY_ENTRIES = ${OVERLAY_DIRECTORY.length}`,
    "OVERLAY_CAPITAL_SLOT_A = 0",
    `OVERLAY_SUMMARY_ART = ${OVERLAY_SUMMARY_ART}`,
    `OVERLAY_SAVE_RECORD = ${OVERLAY_SAVE_RECORD}`,
    `OVERLAY_SUMMARY_CODE = ${OVERLAY_SUMMARY_CODE}`,
    `OVERLAY_IDENTITY = ${OVERLAY_IDENTITY}`,
    `OVERLAY_MENU = ${OVERLAY_MENU}`,
    `OVERLAY_L2 = ${OVERLAY_L2}`,
    `OVERLAY_CAMPAIGN = ${OVERLAY_CAMPAIGN}`,
    `CAPITAL_SLOT_A = $${slotAddress.toString(16).toUpperCase()}`,
    `CAPITAL_SLOT_A_BYTES = ${slotBytes}`,
    "overlay_directory:",
  ];
  OVERLAY_DIRECTORY.forEach((name, index) => {
    const run = runs.find((entry) => entry.index === index) ??
      entries.find((entry) => entry.index === index);
    lines.push(run
      ? `        .byte ${byte(run.startSector)}, ${byte(run.startSector >> 8)}, ${run.sectors}, ` +
        `${byte(run.destination)}, ${byte(run.destination >> 8)}\t; ${index}: ${name}, ` +
        `sector ${run.startSector}`
      : `        .byte $00, $00, $00, $00, $00\t; ${index}: ${name}: not on this disk`);
  });
  // audit-hardening: the capital vector table's image moved to the Light
  // kernel's link (src/hybrid/light-kernel.s); `vectorImage` is still checked
  // against it by the caller.
  void vectorImage;
  lines.push("overlay_directory_end:");
  return `${lines.join("\n")}\n`;
}

function renderLevelDirectoryInclude(levels) {
  const byte = (value) => `$${(value & 0xff).toString(16).padStart(2, "0")}`;
  const lines = [
    "; Generated by scripts/build.mjs for roadmap 4.3 - do not edit.",
    "; Level directory: 16 entries of {sector_lo, sector_hi, sector_count}.",
    "; A zero count means the build placed no run for that level, which",
    "; sector_reader_lookup rejects without touching SIO.",
    "sector_reader_directory:",
  ];
  for (let id = 1; id <= LEVEL_MAX_ID; id += 1) {
    const level = levels.find((entry) => entry.id === id);
    lines.push(level
      ? `        .byte ${byte(level.startSector)}, ${byte(level.startSector >> 8)}, ` +
        `${level.sectors}\t; level ${id} at sector ${level.startSector}`
      : `        .byte $00, $00, $00\t; level ${id}: not on this disk`);
  }
  lines.push("sector_reader_directory_end:");
  return `${lines.join("\n")}\n`;
}

async function buildResidentModule({ sourcePath, configPath, stem, extraInputs = {},
  configText = null, defines = [], includeDirectories = [], extraOutputs = [] }) {
  const source = fs.readFileSync(sourcePath);
  const config = configText === null ? fs.readFileSync(configPath) : Buffer.from(configText);
  const base = `/project/build/${stem}`;
  const assembled = await runWasmTool(
    "ca65",
    { [`${base}.s`]: source, ...extraInputs },
    ["--cpu", "6502", "-g", ...includeDirectories.flatMap(dir=>["-I",dir]), ...defines.flatMap((define) => ["-D", define]),
      "-l", `${base}.lst`, "-o", `${base}.o`, `${base}.s`],
    [`${base}.o`, `${base}.lst`],
  );
  const linked = await runWasmTool(
    "ld65",
    { [`${base}.o`]: assembled.outputs[`${base}.o`], [`${base}.cfg`]: config },
    ["-C", `${base}.cfg`, "-o", `${base}.bin`, "-m", `${base}.map`,
      "-Ln", `${base}.lbl`, `${base}.o`],
    [`${base}.bin`, `${base}.map`, `${base}.lbl`, ...extraOutputs],
  );
  const raw = Buffer.from(linked.outputs[`${base}.bin`]);
  const packed = packBroadsideLzss(raw);
  if (!unpackBroadsideLzss(packed).equals(raw)) {
    throw new Error(`${stem} LZSS round trip failed`);
  }
  return {
    raw,
    packed,
    object: assembled.outputs[`${base}.o`],
    listing: assembled.outputs[`${base}.lst`],
    map: linked.outputs[`${base}.map`],
    labels: linked.outputs[`${base}.lbl`],
    // Memory areas the cfg writes to a file of their own, by that file's path.
    extra: Object.fromEntries(extraOutputs.map((name) => [name, Buffer.from(linked.outputs[name])])),
  };
}

async function buildHybridDirectorModule(fighterWeaponsInclude, levelDefInclude,
  levelDefHeader, levelDebugStartSector, bossLayoutInclude, heavyDamageInclude, lifeShapesInclude) {
  const base = "/project/build/encounter-director";
  const cSource = fs.readFileSync(path.join(rootDirectory, "src", "c", "director.c"));
  const cHeader = fs.readFileSync(path.join(rootDirectory, "src", "c", "director.h"));
  const lifecycleSource = fs.readFileSync(path.join(rootDirectory, "src", "c", "lifecycle.c"));
  const lifecycleHeader = fs.readFileSync(path.join(rootDirectory, "src", "c", "lifecycle.h"));
  const archetypeHeader = fs.readFileSync(
    path.join(rootDirectory, "src", "c", "enemy-archetype.h"),
  );
  const stdintHeader = fs.readFileSync(path.join(shareDir, "include", "stdint.h"));
  const longBranchMacros = fs.readFileSync(path.join(shareDir, "asminc", "longbranch.mac"));
  const abiSource = Buffer.from(`HEAVY_DAMAGE_REVIEW = ${heavyDamageReview?1:0}
` + fs.readFileSync(path.join(rootDirectory, "src", "hybrid", "c-asm-abi.s"),"utf8"));
  const config = fs.readFileSync(path.join(rootDirectory, "cfg", "encounter-director.cfg"));
  const lifeCompiled = await runWasmTool("cc65", {
    "/project/life-capsule.c": fs.readFileSync(path.join(rootDirectory, "src/c/life-capsule.c")),
    "/cc65/include/stdint.h": fs.readFileSync(path.join(shareDir, "include/stdint.h")),
  }, ["--cpu", "6502", "-Oirs", "-I", "/cc65/include", "-o", "/project/life-capsule-generated.s",
    "/project/life-capsule.c"], ["/project/life-capsule-generated.s"]);
  const lifeAssembly = lifeCompiled.outputs["/project/life-capsule-generated.s"];
  writeFile(path.join(buildDirectory, "life-capsule-generated.s"), lifeAssembly);
  const lifeExecutable = lifeAssembly.toString("utf8").replace(/^\s*\.importzp.*$/gmi, "");
  if (/\(sp\)|\b(?:sreg|regsave|regbank|tmp[1-4]|ptr[1-4])\b|\b(?:jsr|jmp)\s+(?:push|pop|incsp|decsp|tos|addysp|subysp)/mi.test(lifeExecutable)) {
    throw new Error("M6 LIFE policy needs cc65 software-stack/helper state");
  }
  const lifeAssembled = await runWasmTool("ca65", {
    "/project/life-capsule-generated.s": lifeAssembly,
    "/cc65/asminc/longbranch.mac": fs.readFileSync(path.join(shareDir, "asminc/longbranch.mac")),
  }, ["--cpu", "6502", "-g", "-I", "/cc65/asminc", "-l", "/project/life-capsule-c.lst",
    "-o", "/project/life-capsule-c.o", "/project/life-capsule-generated.s"],
  ["/project/life-capsule-c.o", "/project/life-capsule-c.lst"]);
  writeFile(path.join(buildDirectory, "life-capsule-c.lst"), lifeAssembled.outputs["/project/life-capsule-c.lst"]);
  writeFile(path.join(buildDirectory, "life-capsule-c.o"), lifeAssembled.outputs["/project/life-capsule-c.o"]);
  const compiled = await runWasmTool(
    "cc65",
    {
      "/project/src/c/director.c": cSource,
      "/project/src/c/director.h": cHeader,
      "/project/src/c/lifecycle.h": lifecycleHeader,
      // feat/sector-flow: the Director reads light_state for the field test.
      "/project/src/c/enemy-archetype.h": archetypeHeader,
      "/project/src/c/level-def.h": levelDefHeader,
      "/cc65/include/stdint.h": stdintHeader,
    },
    ["--cpu", "6502", "-Oirs", "-I", "/project/src/c", "-I", "/cc65/include",
      ...(levelDebugStartSector ? ["-D", "LEVEL_DEBUG_START=1"] : []),
      "-o", `${base}-generated.s`, "/project/src/c/director.c"],
    [`${base}-generated.s`],
  );
  let generatedAssembly = compiled.outputs[`${base}-generated.s`];
  // H4 preserves all following Light C entry addresses, not merely total size.
  {
    let text = generatedAssembly.toString();
    const start = text.indexOf(".proc\t_director_c_try_event:");
    if (start < 0) throw new Error("M3-H wave-arm entry pin missing");
    const line = text.indexOf("\n", start) + 1;
    text = text.slice(0, line) + "m3h_wave_arm_pin:\n" + text.slice(line);
    const end = text.indexOf(".endproc", line);
    text = text.slice(0, end) + ".res 180-(*-m3h_wave_arm_pin), $00\n" + text.slice(end);
    generatedAssembly = Buffer.from(text);
  }
  const lifecycleCompiled = await runWasmTool(
    "cc65",
    {
      "/project/src/c/lifecycle.c": lifecycleSource,
      "/project/src/c/lifecycle.h": lifecycleHeader,
      "/project/src/c/director.h": cHeader,
      "/project/src/c/enemy-archetype.h": archetypeHeader,
      "/project/src/c/level-def.h": levelDefHeader,
      "/cc65/include/stdint.h": stdintHeader,
    },
    ["--cpu", "6502", "-Oirs", "-I", "/project/src/c", "-I", "/cc65/include",
      ...(forceLightPopulation ? ["-D", "LIGHT_FORCE_POPULATION=1"] : []),
      ...(bomberHullValue !== null
        ? ["-D", `BOMBER_HULL_HUE_OVERRIDE=0x${bomberHullValue.toString(16)}u`] : []),
      "-o", `${base}-lifecycle-generated.s`, "/project/src/c/lifecycle.c"],
    [`${base}-lifecycle-generated.s`],
  );
  // Preserve all following C-sector labels when moving its phase body to L2.
  let lifecycleGeneratedAssembly = lifecycleCompiled.outputs[`${base}-lifecycle-generated.s`];
  let lifecycleText = lifecycleGeneratedAssembly.toString();
  // VS65-166 (overlays v2 P2): a region run's fire claims the frame's token
  // through the static light_take_token. Its label is exported here, from the
  // generated assembly, because a non-static definition is emitted 33 B
  // earlier in the code window and moves the per-frame Light C.
  if (!/^\.proc\t_light_take_token: near$/m.test(lifecycleText) || /\.export\s+_light_take_token\b/.test(lifecycleText)) {
    throw new Error("VS65-166: light_take_token is no longer the static function the region runs call");
  }
  lifecycleText += "\n.export\t_light_take_token\n";
  for(const [name,bytes] of [["sector_c_update_first_capital",81],["sector_c_update_capital_phase",98]]) {
    const start=lifecycleText.indexOf(`.proc\t_${name}:`);
    if(start<0) throw new Error(`L2 C sector pin missing ${name}`);
    const lineEnd=lifecycleText.indexOf("\n",start)+1;
    lifecycleText=lifecycleText.slice(0,lineEnd)+"l2_pin_start:\n"+lifecycleText.slice(lineEnd);
    const end=lifecycleText.indexOf(".endproc",start);
    lifecycleText=lifecycleText.slice(0,end)+(name==="sector_c_update_capital_phase" ? fs.readFileSync(path.join(rootDirectory,"src/hybrid/l2-lifetime.s"),"utf8")+"\n" : "")+`.res ${bytes}-(*-l2_pin_start), $00\n`+lifecycleText.slice(end);
  }
  // H14 moves the masked death policy after hot window code, retaining the
  // original 33-byte arena entry and every later address.
  {
    const start=lifecycleText.indexOf(".proc\t_enemy_c_heavy_breakup_claim:");
    if(start<0)throw new Error("Heavy breakup fixed entry missing");
    const end=lifecycleText.indexOf(".endproc",start);
    const head=lifecycleText.indexOf("\n",start)+1;
    lifecycleText=lifecycleText.slice(0,end)+".res 33-(*-heavy_claim_pin), $00\n"+lifecycleText.slice(end);
    lifecycleText=lifecycleText.slice(0,head)+"heavy_claim_pin:\n"+lifecycleText.slice(head);
  }
  // Recovery A: retain the 105-byte damage entry and every following hot
  // extension/ASM address when its nonlethal returns become resident tail calls.
  {
    const start=lifecycleText.indexOf(".proc\t_enemy_c_apply_pending_damage:");
    if(start<0)throw new Error("Heavy damage fixed entry missing");
    const end=lifecycleText.indexOf(".endproc",start);
    const head=lifecycleText.indexOf("\n",start)+1;
    lifecycleText=lifecycleText.slice(0,end)+".res 105-(*-heavy_damage_pin), $00\n"+lifecycleText.slice(end);
    lifecycleText=lifecycleText.slice(0,head)+"heavy_damage_pin:\n"+lifecycleText.slice(head);
  }
  lifecycleGeneratedAssembly=Buffer.from(lifecycleText);
  if (process.env.VS65_DUMP_GENERATED === "1") {
    writeFile(path.join(buildDirectory, "director-generated.s"), generatedAssembly);
    writeFile(path.join(buildDirectory, "lifecycle-generated.s"), lifecycleGeneratedAssembly);
  }
  for (const [moduleName, assembly] of [
    ["Director", generatedAssembly],
    ["lifecycle/archetype", lifecycleGeneratedAssembly],
  ]) {
    const generatedText = assembly.toString("utf8");
    const executableText = generatedText.replace(/^\s*\.importzp.*$/gmi, "");
    if (/^\s*(?:jsr|jmp)\s+(?:push|pop|incsp|decsp|tos|addysp|subysp)/mi.test(generatedText) ||
        /\(sp\)/.test(generatedText) ||
        /\b(?:c_sp|sreg|regsave|regbank|tmp[1-4]|ptr[1-4])\b/.test(executableText)) {
      const helperLines = generatedText.split(/\r?\n/).filter((line) =>
        /^\s*(?:jsr|jmp)\s+(?:push|pop|incsp|decsp|tos|addysp|subysp)/i.test(line) ||
        /\(sp\)/.test(line) ||
        (!/^\s*\.importzp/i.test(line) &&
          /\b(?:c_sp|sreg|regsave|regbank|tmp[1-4]|ptr[1-4])\b/.test(line)));
      throw new Error(`C ${moduleName} unexpectedly requires cc65 software-stack/zero-page state: ` +
        helperLines.slice(0, 8).join(" | "));
    }
  }
  const cAssembled = await runWasmTool(
    "ca65",
    {
      [`${base}-generated.s`]: generatedAssembly,
      "/cc65/asminc/longbranch.mac": longBranchMacros,
    },
    ["--cpu", "6502", "-g", "-I", "/cc65/asminc", "-l", `${base}-c.lst`,
      "-o", `${base}-c.o`, `${base}-generated.s`],
    [`${base}-c.o`, `${base}-c.lst`],
  );
  const abiAssembled = await runWasmTool(
    "ca65",
    { [`${base}-abi.s`]: abiSource,
      "/project/build/life-capsule-shapes.inc": lifeShapesInclude,
      "/project/build/heavy-damage.s": fs.readFileSync(path.join(rootDirectory,"src/hybrid/heavy-damage.s")),
      "/project/build/heavy-damage.inc": heavyDamageInclude,
      "/project/build/content-module.s": fs.readFileSync(path.join(rootDirectory,"src/hybrid/content-module.s")),
      "/project/build/life-capsule-layout.inc": fs.readFileSync(path.join(rootDirectory, "src/hybrid/life-capsule-layout.inc")),
      "/project/build/fighter-weapons.inc": fighterWeaponsInclude,
      "/project/build/level-def.inc": levelDefInclude,
      // M5b-S3: the boss entry's resident half and the addresses it pins.
      "/project/build/boss-layout.inc": bossLayoutInclude,
      "/project/build/boss-entry-pins.inc": fs.readFileSync(
        path.join(rootDirectory, "src", "hybrid", "boss-entry-pins.inc")),
      // VS65-157: the region run's window ABI, for the guarded veneer.
      "/project/build/region-run-abi.inc": fs.readFileSync(
        path.join(rootDirectory, "src", "hybrid", "region-run-abi.inc")) },
    ["--cpu", "6502", "-g", "-l", `${base}-abi.lst`, "-o", `${base}-abi.o`,
      `${base}-abi.s`],
    [`${base}-abi.o`, `${base}-abi.lst`],
  );
  const lifecycleAssembled = await runWasmTool(
    "ca65",
    {
      [`${base}-lifecycle-generated.s`]: lifecycleGeneratedAssembly,
      "/cc65/asminc/longbranch.mac": longBranchMacros,
    },
    ["--cpu", "6502", "-g", "-I", "/cc65/asminc", "-l", `${base}-lifecycle.lst`,
      "-o", `${base}-lifecycle.o`, `${base}-lifecycle-generated.s`],
    [`${base}-lifecycle.o`, `${base}-lifecycle.lst`],
  );
  const linked = await runWasmTool(
    "ld65",
    {
      "/project/life-capsule-c.o": lifeAssembled.outputs["/project/life-capsule-c.o"],
      [`${base}-c.o`]: cAssembled.outputs[`${base}-c.o`],
      [`${base}-lifecycle.o`]: lifecycleAssembled.outputs[`${base}-lifecycle.o`],
      [`${base}-abi.o`]: abiAssembled.outputs[`${base}-abi.o`],
      [`${base}.cfg`]: config,
    },
    ["-C", `${base}.cfg`, "-o", `${base}-combined.bin`, "-m", `${base}.map`,
      "-Ln", `${base}.lbl`, `${base}-abi.o`, `${base}-c.o`, `${base}-lifecycle.o`, "/project/life-capsule-c.o"],
    [`${base}-combined.bin`, `${base}-combined.bin.content`, `${base}-combined.bin.m3l2`, `${base}.map`, `${base}.lbl`],
  );
  const combinedRaw = Buffer.from(linked.outputs[`${base}-combined.bin`]);
  const map = linked.outputs[`${base}.map`];
  const labels = linked.outputs[`${base}.lbl`];
  const parsedLabels = parseViceLabels(labels.toString("utf8"));
  const abiBytes = parsedLabels.get("__DIRECTOR_ABI_SIZE__");
  // VS65-157: the region run's guarded veneer is the low record's last segment
  // (REGION_VENEER, same memory area, contiguous in the link's output).
  const regionVeneerBytes = parsedLabels.get("__REGION_VENEER_SIZE__") ?? 0;
  const lowCodeBytes = parsedLabels.get("__DIRECTOR_C_LOW_SIZE__") + regionVeneerBytes;
  const extensionCodeBytes = parsedLabels.get("__HYBRID_C_EXT_SIZE__");
  const archetypeBytes = parsedLabels.get("__ENEMY_ARCHETYPE_DATA_SIZE__");
  const extensionBytes = extensionCodeBytes + archetypeBytes;
  const preCodeBytes = parsedLabels.get("__DIRECTOR_C_PRE_SIZE__");
  const cCodeBytes = parsedLabels.get("__DIRECTOR_C_CODE_SIZE__");
  // Roadmap 4.6 step 2: LEVEL1_DATA retired; what rides in DIRECTOR_RAM
  // beside the code is the Director's own policy rodata (the subtype
  // ceilings, the class spacing floors, the hazard costs).
  const rodataBytes = parsedLabels.get("__DIRECTOR_C_RODATA_SIZE__");
  const bssBytes = parsedLabels.get("__DIRECTOR_C_BSS_SIZE__");
  const lifecycleBssBytes = parsedLabels.get("__HYBRID_C_STATE_SIZE__");
  const sectorWindowBytes = parsedLabels.get("__HYBRID_C_SECTOR_SIZE__");
  const arenaAsmBytes = parsedLabels.get("__HYBRID_ASM_ARENA_SIZE__");
  const arenaCodeBytes = parsedLabels.get("__HYBRID_C_ARENA_SIZE__");
  const arenaRodataBytes = parsedLabels.get("__HYBRID_C_ARENA_RODATA_SIZE__");
  const windowAsmBytes = parsedLabels.get("__HYBRID_ASM_WINDOW_SIZE__");
  const windowCodeBytes = parsedLabels.get("__HYBRID_C_WINDOW_SIZE__");
  const windowRodataBytes = parsedLabels.get("__HYBRID_C_WINDOW_RODATA_SIZE__");
  // feat/sector-flow: the Director's sector-flow verdicts, placed last.
  const windowFlowBytes = parsedLabels.get("__HYBRID_C_WINDOW_FLOW_SIZE__");
  const heavyWindowBytes = (parsedLabels.get("__HYBRID_C_WINDOW_HEAVY_SIZE__") ?? 0) +
    (parsedLabels.get("__HYBRID_C_WINDOW_HEAVY_RODATA_SIZE__") ?? 0) +
    (parsedLabels.get("__HYBRID_ASM_HEAVY_WINDOW_SIZE__") ?? 0) +
    (parsedLabels.get("__HYBRID_C_WINDOW_LOOK_SIZE__") ?? 0);
  const basicWindowBytes = [windowAsmBytes, windowCodeBytes, windowRodataBytes, windowFlowBytes]
    .every(Number.isInteger)
    ? windowAsmBytes + windowCodeBytes + windowRodataBytes + windowFlowBytes + heavyWindowBytes : undefined;
  if (![abiBytes, lowCodeBytes, extensionCodeBytes, archetypeBytes, preCodeBytes,
    cCodeBytes, rodataBytes, bssBytes, lifecycleBssBytes, sectorWindowBytes, arenaAsmBytes,
    arenaCodeBytes, arenaRodataBytes, basicWindowBytes].every(Number.isInteger)) {
    throw new Error("Hybrid Director link is missing segment size labels");
  }
  const highBytes = parsedLabels.get("__DIRECTOR_RAM_LAST__") - parsedLabels.get("__DIRECTOR_RAM_START__");
  const arenaBytes = arenaAsmBytes + arenaCodeBytes + arenaRodataBytes;
  if (combinedRaw.length !==
    abiBytes + lowCodeBytes + extensionBytes + preCodeBytes + highBytes + sectorWindowBytes +
      arenaBytes + basicWindowBytes) {
    throw new Error("Hybrid Director output does not match its linked CODE/RODATA segments");
  }
  if (parsedLabels.get("__HYBRID_C_SECTOR_RUN__") !== residentWindowAddress ||
    sectorWindowBytes === 0 || sectorWindowBytes > residentWindowBytes) {
    throw new Error(`HYBRID_C_SECTOR is ${sectorWindowBytes} B; the resident window is ` +
      `${residentWindowBytes} B at $${residentWindowAddress.toString(16).toUpperCase()}`);
  }
  if (lowCodeBytes > lowCodeReservationBytes) {
    throw new Error(`Low C is ${lowCodeBytes} B; its reservation is 248 B`);
  }
  // 4.5M-M3 arena contract (also asserted by ld65 through src/hybrid/c-asm-abi.s).
  const arenaMemoryStart = parsedLabels.get("__HYBRID_C_ARENA_RAM_START__");
  const arenaMemorySize = parsedLabels.get("__HYBRID_C_ARENA_RAM_SIZE__");
  const arenaSegmentStart = arenaAsmBytes > 0 ? parsedLabels.get("__HYBRID_ASM_ARENA_RUN__")
    : arenaCodeBytes > 0 ? parsedLabels.get("__HYBRID_C_ARENA_RUN__")
      : parsedLabels.get("__HYBRID_C_ARENA_RODATA_RUN__");
  if (arenaMemoryStart !== hybridArenaAddress || arenaMemorySize !== hybridArenaCapacityBytes ||
    hybridArenaCapacityBytes !== 832 || hybridArenaEndExclusive > a2DisplayListAddress ||
    arenaSegmentStart !== hybridArenaAddress || arenaAsmBytes < 1 ||
    arenaBytes > hybridArenaCapacityBytes) {
    throw new Error(`HYBRID_C_ARENA is ${arenaBytes} B (ASM ${arenaAsmBytes}, C ${arenaCodeBytes}, ` +
      `RODATA ${arenaRodataBytes}) at $${(arenaMemoryStart ?? 0).toString(16)}; the arena is ` +
      `${hybridArenaCapacityBytes} B at $7BD0-$7F0F with a non-empty ca65 anchor first`);
  }
  // Owner decision B: the window region and its six-byte guard are fixed.
  // Owner decision X, re-sized by Q-1 (2026-09-23): the Director link's share
  // of decision B's window is exactly $AE00-$BBFF. Its upper neighbour is the
  // reader BSS at $BC00
  // (cfg/sector-reader.cfg), not the $BC1A guard; the guard is still checked
  // because it is what keeps the OS screen at $BC20 out of reach.
  const basicWindowMemoryStart = parsedLabels.get("__HYBRID_C_WINDOW_RAM_START__");
  const basicWindowMemorySize = parsedLabels.get("__HYBRID_C_WINDOW_RAM_SIZE__");
  const basicWindowGuardStart = parsedLabels.get("__HYBRID_C_WINDOW_GUARD_START__");
  const basicWindowGuardSize = parsedLabels.get("__HYBRID_C_WINDOW_GUARD_SIZE__");
  if (basicWindowMemoryStart !== hybridWindowAddress ||
    basicWindowMemorySize !== hybridWindowCapacityBytes ||
    basicWindowMemoryStart + basicWindowMemorySize !== hybridWindowEndExclusive ||
    basicWindowGuardStart !== basicWindowGuardAddress || basicWindowGuardSize !== 6 ||
    basicWindowGuardStart + basicWindowGuardSize !== basicWindowEndExclusive ||
    basicWindowBytes > basicWindowMemorySize) {
    throw new Error(`HYBRID_C_WINDOW is ${basicWindowBytes} B at ` +
      `$${(basicWindowMemoryStart ?? 0).toString(16)}; the window is ` +
      `${hybridWindowCapacityBytes} B at $${hybridWindowAddress.toString(16)}-` +
      `$${(hybridWindowEndExclusive - 1).toString(16)}, below the sector reader BSS at ` +
      `$BC00, with a 6-B guard at $BC1A-$BC1F`);
  }
  const abiStagingMatch = /^DIRECTOR_LOW_STAGING = \$([0-9A-Fa-f]{4})$/m.exec(abiSource.toString("utf8"));
  if (abiStagingMatch === null ||
    Number.parseInt(abiStagingMatch[1], 16) !== coldLowGlueRecordAddress) {
    throw new Error("src/hybrid/c-asm-abi.s DIRECTOR_LOW_STAGING must equal coldLowGlueRecordAddress");
  }
  let offset = 0;
  const makeSegment = (name, runAddress, bytes) => {
    const data = combinedRaw.subarray(offset, offset + bytes);
    offset += bytes;
    return { name, runAddress, data, packed: packBroadsideLzss(data) };
  };
  const codeSegments = [
    { ...makeSegment("abi", 0x8701, abiBytes), transportAddress: abiColdRecordAddress },
    { ...makeSegment("low", 0x8b88, lowCodeBytes), transportAddress: coldLowGlueRecordAddress },
    { ...makeSegment("extension", 0x8c7d, extensionBytes), transportAddress: 0x7810,
      lateCompressed: true },
    makeSegment("pre", 0x9d5e, preCodeBytes),
  ];
  const lifecycleExtension = codeSegments.find(({ name }) => name === "extension");
  if (lifecycleExtension.packed.length > 0x3c0) {
    throw new Error(`Hybrid lifecycle extension is ${lifecycleExtension.data.length} B raw / ` +
      `${lifecycleExtension.packed.length} B packed; cold staging limit is 960 B`);
  }
  const raw = combinedRaw.subarray(offset, offset + highBytes);
  const packed = packBroadsideLzss(raw);
  offset += highBytes;
  // The window segment is not a transport record: its independent stream rides
  // after the pickup/collision stream, so the DFMC topology stays 8 records.
  const windowSegment = makeSegment("window", residentWindowAddress, sectorWindowBytes);
  // 4.5M-M3: the arena image is a direct-landing DFMC record of its own. Only
  // the used bytes travel -- there is no reason to carry padding across the
  // transport; bytes past the image are unspecified. (The original rationale
  // here was the zero-margin ATR boot-smoke menu deadline; owner decision 22
  // re-based that deadline onto the 60-second budget, so it no longer applies.)
  const arenaSegment = {
    ...makeSegment("arena", hybridArenaAddress, arenaBytes),
    arena: { capacityBytes: hybridArenaCapacityBytes, asmBytes: arenaAsmBytes,
      codeBytes: arenaCodeBytes, rodataBytes: arenaRodataBytes },
  };
  codeSegments.push(arenaSegment);
  // Owner decision B (2026-09-20), placed by owner decision X (2026-09-21):
  // the window's own direct-landing record. It is the last MEMORY area in the
  // config, so its bytes close combinedRaw.
  if (basicWindowBytes > 0) {
    codeSegments.push({
      ...makeSegment("hybrid-window", hybridWindowAddress, basicWindowBytes),
      basicWindow: { capacityBytes: hybridWindowCapacityBytes, asmBytes: windowAsmBytes,
        codeBytes: windowCodeBytes, rodataBytes: windowRodataBytes,
        guardAddress: basicWindowGuardAddress, endExclusive: hybridWindowEndExclusive },
    });
  }
  if (!codeSegments.every(({ data, packed: segmentPacked }) =>
    unpackBroadsideLzss(segmentPacked).equals(data)) ||
      !unpackBroadsideLzss(packed).equals(raw) ||
      !unpackBroadsideLzss(windowSegment.packed).equals(windowSegment.data)) {
    throw new Error("Hybrid Director LZSS round trip failed");
  }
  const codeRaw = Buffer.concat(codeSegments.map(({ data }) => data));
  const codePacked = Buffer.concat(codeSegments.map(({ packed: segmentPacked }) => segmentPacked));
  return {
    contentRaw: Buffer.from(linked.outputs[`${base}-combined.bin.content`]),
    m3L2Raw: Buffer.from(linked.outputs[`${base}-combined.bin.m3l2`]),
    implementation: "cc65-c",
    raw,
    packed,
    basicWindowBytes,
    basicWindowCapacityBytes: hybridWindowCapacityBytes,
    codeRaw,
    codePacked,
    codeSegments,
    windowSegment,
    arenaSegment,
    combinedRaw,
    object: cAssembled.outputs[`${base}-c.o`],
    lifecycleObject: lifecycleAssembled.outputs[`${base}-lifecycle.o`],
    abiObject: abiAssembled.outputs[`${base}-abi.o`],
    listing: cAssembled.outputs[`${base}-c.lst`],
    lifecycleListing: lifecycleAssembled.outputs[`${base}-lifecycle.lst`],
    abiListing: abiAssembled.outputs[`${base}-abi.lst`],
    generatedAssembly,
    lifecycleGeneratedAssembly,
    map,
    labels,
    footprint: {
      abiBytes,
      codeBytes: lowCodeBytes + extensionCodeBytes + preCodeBytes + cCodeBytes,
      rodataBytes: highBytes - cCodeBytes + archetypeBytes,
      dataBytes: 0,
      bssBytes: bssBytes + lifecycleBssBytes,
      cStackBytes: 0,
      zeroPageBytes: 0,
    },
  };
}

// Roadmap 4.5M-M2: one LZ transport record carries the low-C image padded to
// its full $F8 reservation and the 250-B GLUE image, landing at
// coldLowGlueRecordAddress (4.5M-M3 retired its Heavy window tail). The fixed
// offsets let main.s and the ABI veneer address each part with constants.
function attachGlueToLowRecord(directorModule, glueRaw) {
  const lowSegment = directorModule.codeSegments.find(({ name }) => name === "low");
  if (lowSegment === undefined) return null;
  if (glueRaw.length !== expectedGlueRawBytes) {
    throw new Error(`GLUE image is ${glueRaw.length} B; the merged cold record assumes ` +
      `${expectedGlueRawBytes} B`);
  }
  lowSegment.transportData = Buffer.concat([
    lowSegment.data, Buffer.alloc(lowCodeReservationBytes - lowSegment.data.length), glueRaw,
  ]);
  lowSegment.transportPacked = packBroadsideLzss(lowSegment.transportData);
  if (!unpackBroadsideLzss(lowSegment.transportPacked).equals(lowSegment.transportData)) {
    throw new Error("Merged low-C/GLUE record LZSS round trip failed");
  }
  const endExclusive = coldLowGlueRecordAddress + lowSegment.transportData.length;
  if (endExclusive > directorPreRunAddress) {
    throw new Error(`Merged cold record $${coldLowGlueRecordAddress.toString(16)}-$${
      (endExclusive - 1).toString(16)} reaches the DIRECTOR_C_PRE record at $9D5E`);
  }
  return lowSegment;
}

function renderDirectorAbiInclude(labelBytes, lightKernelAddress, pauseFrontendMarkersAddress,
  lightKernelEndExclusive) {
  const labels = parseViceLabels(labelBytes.toString("utf8"));
  const symbols = [
    ["FIGHTER_PICKUP_PMG_SHAPE", "fighter_pickup_pmg_shape"],
    ["LIFE_C_PICK", "_life_c_pick"],
    ["LIFE_C_COLLECT", "_life_c_collect"],
    ["LIFE_C_ENTER", "_life_c_enter"],
    ["DIRECTOR_STAR_PIXEL", "_asm_publish_star_pixel"],
    ["DIRECTOR_INIT", "director_init"],
    ["DIRECTOR_WORLD_ROW_TICK", "director_world_row_tick"],
    ["DIRECTOR_REQUEST", "director_request"],
    ["DIRECTOR_RELEASE", "director_release"],
    ["DIRECTOR_RNG_ADVANCE", "director_rng_advance"],
    ["DIRECTOR_PUBLISH_LOW", "director_publish_low"],
    // Roadmap 4.3 step 5: exposed by name so roadmap 4.9's level boundary
    // reuses the capital entry's drain test instead of writing a second one.
    ["HYBRID_SECTOR_DRAIN_CLEAR", "sector_drain_clear"],
    ["HYBRID_SECTOR_UPDATE_FIRST_CAPITAL", "sector_update_first_capital"],
    ["HYBRID_SECTOR_UPDATE_CAPITAL_PHASE", "sector_update_capital_phase"],
    ["HYBRID_SECTOR_BEGIN_COMPLETE", "sector_begin_complete"],
    ["HYBRID_SECTOR_COMPLETE_SCROLL_TICK", "sector_complete_scroll_tick"],
    ["HYBRID_SECTOR_FORCE_FINAL_DRAIN", "sector_force_final_drain"],
    ["HYBRID_ENEMY_SPAWN_RAIDERS", "enemy_spawn_raiders"],
    ["HYBRID_ENEMY_RETIRE_MEMBER", "enemy_retire_member"],
    ["HYBRID_ENEMY_APPLY_PENDING_DAMAGE", "enemy_apply_pending_damage"],
    ["HYBRID_ENEMY_RECYCLE", "enemy_recycle"],
    ["ENEMY_ARCHETYPE_TABLE", "enemy_archetype_table"],
    ["ENEMY_PROFILE_MOVEMENT_ID", "enemy_profile_movement_id"],
    ["ENEMY_PROFILE_FIRE_POLICY_ID", "enemy_profile_fire_policy_id"],
    ["ENEMY_PROFILE_BURST_COUNT", "enemy_profile_burst_count"],
    ["ENEMY_PROFILE_BURST_INTERVAL", "enemy_profile_burst_interval"],
    ["ENEMY_PROFILE_POST_BURST_FRAMES", "enemy_profile_post_burst_frames"],
    ["ENEMY_PROFILE_RENDERER_CLASS", "enemy_profile_renderer_class"],
    ["ENEMY_PROFILE_WEAPON_CLASS", "enemy_profile_weapon_class"],
    ["ENEMY_PROFILE_SCORE_BCD", "enemy_profile_score_bcd"],
    ["ENEMY_PROFILE_DIRECTOR_VALUE", "enemy_profile_director_value"],
    ["ENEMY_HEAVY_TICK", "enemy_heavy_tick"],
    ["HEAVY_ARMOURED_TICK", "heavy_armoured_tick"],
    ["HEAVY_ARMOURED", "_heavy_armoured"],
    ["HEAVY_DESCENT_MASK", "_heavy_descent_mask"],
    ["HEAVY_ABI_HP", "heavy_abi_hp"],
    ["HEAVY_ABI_X", "heavy_abi_x"],
    ["HEAVY_ABI_Y", "heavy_abi_y"],
    ["HEAVY_ABI_PLAYER_X", "heavy_abi_player_x"],
    ["HEAVY_BODY_INDEX", "heavy_body_index"],
    ["HEAVY_DAMAGE_MEMBER_STATE", "heavy_damage_member_state"],
    ["HEAVY_DAMAGE_TARGET_SLOT", "heavy_damage_target_slot"],
    ["HEAVY_DAMAGE_DRAW", "heavy_damage_draw"],
    ["HEAVY_DEPARTURE_ERASE", "heavy_departure_erase"],
    ["HEAVY_VISUAL_RETRY", "heavy_visual_retry"],
    ["HEAVY_BREAKUP_SPAWN", "heavy_breakup_spawn"],
    ["HEAVY_BODY_FLAGS", "heavy_body_flags"],
    ["HEAVY_BODY_HEIGHT_OPERAND", "heavy_body_height_operand"],
    ["HEAVY_BODY_BASE_OPERAND", "heavy_body_base_operand"],
    ["HEAVY_ABI_SHAPE", "heavy_abi_shape"],
    ["HEAVY_ABI_BODY_DATA", "heavy_abi_body_data"],
    ["HEAVY_ABI_FRAME_HEIGHTS", "heavy_abi_frame_heights"],
    // Heavy break-up (plan-4.6-placement.md §7.4 variant 2): the kill frame's
    // DEFERRABLE token claim, and the deferred-once bit its forcing rule needs.
    ["HYBRID_ENEMY_HEAVY_BREAKUP_CLAIM", "enemy_heavy_breakup_claim"],
    ["HEAVY_BREAKUP_PENDING", "heavy_breakup_pending"],
    ["HEAVY_MEMBER_X", "heavy_member_x"],
    ["HEAVY_HULL_COLOUR", "heavy_hull_colour"],
    ["HEAVY_MEMBER_COLOUR", "heavy_member_colour"],
    ["HYBRID_BUILD_HOSTILE_GLYPHS", "build_hostile_weapon_glyphs"],
    ["HEAVY_ARCHETYPE_OFFSET", "heavy_archetype_offset"],
    ["ENEMY_LIGHT_TICK", "enemy_light_tick"],
    ["ENEMY_LIGHT_HIT", "enemy_light_hit"],
    ["ENEMY_LIGHT_WAVE", "enemy_light_wave"],
    // VS65-166 (overlays v2 P2): the region hooks in main's C1 holes chain to
    // the stock M3 entries and enter the run only through the guarded veneer.
    ["M3_WAVE_ARM", "_m3_wave_arm"],
    ["M3_PATH_TICK", "_m3_path_tick"],
    ["REGION_RUN_CALL", "region_run_call"],
    ["LIGHT_STATE", "light_state"],
    ["LIGHT_X", "light_x"],
    ["LIGHT_Y", "light_y"],
    ["LIGHT_SCREEN_LO", "light_screen_lo"],
    ["LIGHT_SCREEN_HI", "light_screen_hi"],
    ["LIGHT_BACKING0", "light_backing0"],
    ["LIGHT_DRAWN", "light_drawn"],
    ["LIGHT_COLUMN", "light_column"],
    ["LIGHT_RESOLVE_SAVE", "light_resolve_save"],
    ["LIGHT_CELL_END", "light_cell_end"],
    ["LIGHT_SCRATCH", "light_scratch"],
    ["LIGHT_SLOT_SAVE", "light_slot_save"],
    ["LIGHT_SLOT", "light_slot"],
    ["LIGHT_SLOT_LIMIT", "light_slot_limit"],
    ["LIGHT_SCREEN_SLOT_LIMIT", "light_screen_slot_limit"],
    ["LIGHT_ROTATE_FRAME", "light_rotate_frame"],
    ["LIGHT_ARCHETYPE_OFFSET", "light_archetype_offset"],
    ["LIGHT_CODE", "light_code"],
    // Roadmap 4.6 step 5 (docs/plans/director-4.6.md §8.3): the look each
    // appearance pair was admitted for, which the kernel's install reads; and
    // the near-star operand the sky veneer patches, which src/main.s asserts
    // is its own label.
    ["LIGHT_PAIR_KEY", "light_pair_key"],
    ["NEAR_STAR_PIXEL_OPERAND", "near_star_pixel_operand_abi"],
    // Level look startup ABI (VS65-106/125): the hook's C target, and the
    // hook's pinned entry, which the Light kernel asserts. The DLI operands
    // it patches reach the kernel from main (LIGHT_KERNEL_MAIN_SYMBOLS).
    ["DIRECTOR_C_INIT", "_director_c_init"],
    ["LEVEL_LOOK_HOOK", "level_look_hook_abi"],
    ["GAMEPLAY_DLI_COLPF3_OPERAND", "gameplay_dli_colpf3_operand_abi"],
    // The rotate gate for Heavy break-ups (docs/plans/m3-waves-heavy.md §9):
    // the routine the claim calls, which src/main.s asserts is its own label.
    ["WORLD_ROTATE_DUE", "world_rotate_due_abi"],
    // feat/interceptor-armour: per slot, the survived hit's flash pattern
    // (src/c/lifecycle.c light_flash).
    ["LIGHT_FLASH", "light_flash"],
  ];
  for (const [, name] of symbols) {
    if (!Number.isInteger(labels.get(name))) throw new Error(`Hybrid ABI symbol ${name} is missing`);
  }
  const abiBytes = labels.get("__DIRECTOR_ABI_SIZE__") ?? 0;
  const extensionBytes = (labels.get("__ENEMY_ARCHETYPE_DATA_SIZE__") ?? 0) +
    (labels.get("__HYBRID_C_EXT_SIZE__") ?? 0);
  return Buffer.from(symbols.map(([constant, name]) =>
    `${constant} = $${labels.get(name).toString(16).toUpperCase()}\n`).join("") +
    `DIRECTOR_ABI_STAGING = $${abiColdRecordAddress.toString(16).toUpperCase()}\n` +
    `DIRECTOR_ABI_RUNTIME = $8701\n` +
    `DIRECTOR_ABI_BYTES = ${abiBytes}\n` +
    `HYBRID_C_EXT_STAGING = $7810\nHYBRID_C_EXT_RUNTIME = $8C7D\n` +
    `HYBRID_C_EXT_BYTES = ${extensionBytes}\n` +
    `HYBRID_C_ARENA_RUNTIME = $${hybridArenaAddress.toString(16).toUpperCase()}\n` +
    `HYBRID_C_ARENA_END = $${hybridArenaEndExclusive.toString(16).toUpperCase()}\n` +
    `HYBRID_C_ARENA_CAPACITY = ${hybridArenaCapacityBytes}\n` +
    `HYBRID_C_ARENA_BYTES = ${(labels.get("__HYBRID_ASM_ARENA_SIZE__") ?? 0) +
      (labels.get("__HYBRID_C_ARENA_SIZE__") ?? 0) +
      (labels.get("__HYBRID_C_ARENA_RODATA_SIZE__") ?? 0)}\n` +
    // Light multiplicity step 1b: two links share the code window, so the
    // boundary between them is not a chosen constant - it is wherever the
    // Director link's C half happens to end. Every later stage (the kernel's
    // own link, main.s's five hook constants, the transport record and the
    // write-watch) takes it from this one line.
    `HYBRID_ASM_WINDOW_BASE = $${lightKernelAddress.toString(16).toUpperCase()}\n` +
    `PAUSE_FRONTEND_MARKERS = $${pauseFrontendMarkersAddress.toString(16).toUpperCase()}\n` +
    // VS65-33: where the composite's unpack must end; publish_light_record
    // (main) checks it, the kernel link is checked against it.
    `LIGHT_KERNEL_END = $${lightKernelEndExclusive.toString(16).toUpperCase()}\n` +
    `HYBRID_C_WINDOW_LIMIT = $${hybridWindowEndExclusive.toString(16).toUpperCase()}\n` +
    LIGHT_KERNEL_VECTORS.map(([name], index) =>
      `${name} = HYBRID_ASM_WINDOW_BASE+${index * 3}\n`).join("") +
    // M5a-S1: the capital vector table follows the Light kernel's five.
    `CAPITAL_VECTOR_TABLE = HYBRID_ASM_WINDOW_BASE+${LIGHT_KERNEL_VECTORS.length * 3}\n` +
    `CAPITAL_VECTOR_COUNT = ${CAPITAL_VECTORS.length}\n` +
    CAPITAL_VECTORS.map(([name], index) =>
      `${name} = CAPITAL_VECTOR_TABLE+${index * 3}\n`).join(""));
}

// Roadmap 4.5M-M1: cut the STARFIELD runtime into two independently packed
// LZ streams. The largest raw prefix that packs into stream A's window is found
// first; the cut is then moved down in four-byte raw steps (up to 192 B) and the
// candidate with the smallest packed total that fits both windows wins, so the
// split overhead stays small and deterministic for a given runtime image.
function splitStarfieldStreams(raw, stagingStreams) {
  const [first, second] = stagingStreams;
  const fitsFirst = (length) =>
    packBroadsideLzss(raw.subarray(0, length)).length <= first.capacityBytes;
  let low = 0;
  let high = raw.length;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (fitsFirst(middle)) low = middle; else high = middle - 1;
  }
  let best = null;
  for (let cut = low; cut >= Math.max(1, low - 192); cut -= 4) {
    const packedA = packBroadsideLzss(raw.subarray(0, cut));
    const packedB = packBroadsideLzss(raw.subarray(cut));
    if (packedA.length > first.capacityBytes || packedB.length > second.capacityBytes) continue;
    const total = packedA.length + packedB.length;
    if (best === null || total < best.total) best = { cut, packedA, packedB, total };
  }
  if (best === null) {
    throw new Error(`Packed starfield does not fit two streams of ${first.capacityBytes} and ` +
      `${second.capacityBytes} B (largest fitting stream A prefix ${low} raw B)`);
  }
  return {
    rawSplitOffset: best.cut,
    singleStreamPackedBytes: packBroadsideLzss(raw).length,
    streams: [
      { ...first, rawOffset: 0, rawBytes: best.cut, packed: best.packedA },
      { ...second, rawOffset: best.cut, rawBytes: raw.length - best.cut, packed: best.packedB },
    ],
  };
}

async function build() {
  fs.mkdirSync(buildDirectory, { recursive: true });
  fs.mkdirSync(distDirectory, { recursive: true });

  const source = fs.readFileSync(path.join(rootDirectory, "src", "main.s"));
  const config = fs.readFileSync(path.join(rootDirectory, "cfg", "atari-boot.cfg"));
  const loaderDefinitionPath = path.join(
    rootDirectory,
    "assets",
    "graphics",
    "loader-bitmap.json",
  );
  const loaderDefinition = loadLoaderBitmapDefinition(loaderDefinitionPath);
  const loaderAsset = compileLoaderBitmap(loaderDefinition);
  const loaderInclude = Buffer.from(renderLoaderCa65Include(loaderAsset));
  const loaderDisplayListInclude = Buffer.from(
    renderLoaderDisplayListCa65Include(loaderAsset),
  );
  writeFile(path.join(buildDirectory, "loader-screen.inc"), loaderInclude);
  writeFile(path.join(buildDirectory, "loader-display-list.inc"), loaderDisplayListInclude);
  // The boot splash's cassette script is data, not code: the segment table, the
  // tone constants and the fade come from JSON the owner retunes by ear.
  const bootSplashDefinitionPath = path.join(
    rootDirectory,
    "assets",
    "audio",
    "boot-splash.json",
  );
  const bootSplashAsset = loadBootSplashDefinition(bootSplashDefinitionPath);
  const bootSplashInclude = Buffer.from(renderBootSplashCa65Include(bootSplashAsset));
  writeFile(path.join(buildDirectory, "boot-splash.inc"), bootSplashInclude);
  const capitalHullsDefinitionPath = path.join(
    rootDirectory,
    "assets",
    "graphics",
    "capital-hulls.json",
  );
  const capitalHullsDefinition = loadCapitalHullsDefinition(capitalHullsDefinitionPath);
  const capitalHullsAsset = compileCapitalHulls(capitalHullsDefinition);
  const capitalHullsInclude = Buffer.from(renderCapitalHullsCa65Include(capitalHullsAsset));
  writeFile(path.join(buildDirectory, "capital-hulls.inc"), capitalHullsInclude);
  // One 280-byte block per enemy style. Step 2 puts the region's block into
  // the level image (docs/plans/hull-set-v1.md §3.1); these files stay as the
  // per-style evidence the tests and the review builds read.
  for (const levelSet of capitalHullsAsset.levelHullSets) {
    writeFile(
      path.join(buildDirectory, `hull-style-${levelSet.styleName}.bin`),
      Buffer.from(capitalHullsAsset.hullStyleBlocks[levelSet.styleId - 1]),
    );
  }
  const enemyRosterDefinitionPath = path.join(
    rootDirectory,
    "assets",
    "graphics",
    "enemy-roster.json",
  );
  const enemyRosterDefinition = loadEnemyRosterDefinition(enemyRosterDefinitionPath);
  const enemyRosterAsset = compileEnemyRoster(enemyRosterDefinition, rootDirectory);
  const paletteCandidateId = enemyPaletteIds.get(enemyPaletteSlug);
  const paletteCandidate = paletteCandidateId
    ? enemyRosterAsset.runtime.colourPolicy.candidates.find(({ id }) => id === paletteCandidateId)
    : null;
  const heavyDamageInclude = Buffer.from(renderHeavyDamageInclude(compileHeavyDamage(enemyRosterDefinition)));
  writeFile(path.join(buildDirectory,"heavy-damage.inc"),heavyDamageInclude);
  const enemyRosterInclude = Buffer.from(renderEnemyRosterCa65Include(enemyRosterAsset));
  writeFile(path.join(buildDirectory, "enemy-roster.inc"), enemyRosterInclude);
  const fighterWeaponsDefinitionPath = path.join(
    rootDirectory, "assets", "graphics", "fighter-weapons.json",
  );
  const fighterWeaponsAsset = compileFighterWeapons(
    loadFighterWeaponsDefinition(fighterWeaponsDefinitionPath),
    enemyRosterAsset,
  );
  // Roadmap 4.6 step 2: the LevelDef core page's address, magic and offsets,
  // generated from scripts/level-compiler.mjs - the one place the layout is
  // decided - so the ca65 ABI and the C reader cannot drift from the writer.
  const levelDefInclude = Buffer.from(renderLevelDefCa65Include());
  const levelDefHeader = Buffer.from(renderLevelDefCHeader());
  writeFile(path.join(buildDirectory, "level-def.inc"), levelDefInclude);
  writeFile(path.join(buildDirectory, "level-def.h"), levelDefHeader);
  const fighterWeaponsInclude = Buffer.from(
    renderFighterWeaponsCa65Include(fighterWeaponsAsset),
  );
  writeFile(path.join(buildDirectory, "fighter-weapons.inc"), fighterWeaponsInclude);
  const starfieldDefinitionPath = path.join(
    rootDirectory, "assets", "graphics", "starfield.json",
  );
  const starfieldAsset = compileStarfield(loadStarfieldDefinition(starfieldDefinitionPath));
  const starfieldInclude = Buffer.from(renderStarfieldCa65Include(starfieldAsset));
  writeFile(path.join(buildDirectory, "starfield.inc"), starfieldInclude);
  const menuMusicDefinitionPath = path.join(
    rootDirectory, "assets", "music", "menu-theme.json",
  );
  const menuMusicAsset = compileMusic(loadMusicDefinition(menuMusicDefinitionPath));
  const menuMusicInclude = Buffer.from(renderMusicCa65Include(menuMusicAsset));
  writeFile(path.join(buildDirectory, "menu-music.inc"), menuMusicInclude);
  const gameplayMusicDefinitionPath = path.join(
    rootDirectory, "assets", "music", "gameplay-theme.json",
  );
  // The gameplay theme shares the menu's pitch table; only the dividers it
  // actually uses are compiled into its own block (plan §1.1).
  const gameplayMusicAsset = compileGameplayMusic(
    loadMusicDefinition(gameplayMusicDefinitionPath),
    { pitches: menuMusicAsset.pitches },
  );
  const gameplayMusicInclude = Buffer.from(
    renderGameplayMusicCa65Include(gameplayMusicAsset),
  );
  writeFile(path.join(buildDirectory, "gameplay-music.inc"), gameplayMusicInclude);
  // M5b-S3: the boss theme, laid out like the level's track so that the boss
  // entry can copy it over that track inside the level's music block (§2.6,
  // decision 32), and region 1's boss (M5b-S4a-i: from its PNG drafts, Q-B2)
  // with the theme in its first run. Regions 2-4 are S5's: their directory
  // entries and runs stay empty.
  const bossThemeAsset = compileGameplayMusic(
    loadMusicDefinition(path.join(rootDirectory, "assets", "music", "boss-theme.json")),
    { pitches: menuMusicAsset.pitches },
  );
  const bossThemeImage = layoutGameplayMusicLike(bossThemeAsset, gameplayMusicAsset,
    { capacity: bossThemeCopyBytes });
  // M5b-S4b (owner decision Q10): --laser-fixture=2|4 is a debug-only review
  // variant that installs the laser fixture (region 1 with four uncovered
  // emitter slots) as region 1 and fixes the tier; the default build never
  // takes this path.
  const regionOneDraft = loadBossRegionDraft(bossDraftDirectory(1));
  const regionOneSource = laserFixtureTier === null
    ? regionOneDraft : bossLaserFixtureDraft(regionOneDraft, laserFixtureTier);
  const compileRegion = (draft) => compileBossRegion(draft,
    { themeImage: bossThemeImage,
      shotColour: playerColourValue ?? fighterWeaponsAsset.player_fighter.colourValue,
      shotGlyphs: bossShotGlyphsFrom(fighterWeaponsAsset.glyphs.player_fighter),
      hostileShotGlyphs: bossHostileShotGlyphsFrom(fighterWeaponsAsset.hostileWeaponVisuals[0]) });
  const regionOne = compileRegion(regionOneSource);
  // (loadBossRegionDraft carries the same glyphs; the build passes its own
  // weapons asset so a variant that changed it converts the boss with it.)
  // S5-1 (owner decision Q10, plan s5-boss-regions §6): four regions on the
  // disk - regions 2-4 are copies of region 1 (the laser fixture's, on a
  // fixture build) until their own sessions replace them. Each region's look
  // tail is its block in slot F now, so the regions no longer share a home.
  // S5-2 (plan §4.2): each copy takes its placeholder entry
  // (assets/graphics/boss-regions/placeholders.json: the finale on, region 1
  // keeping it off, owner answer Q6).
  const bossPlaceholders = loadBossPlaceholders(rootDirectory);
  // S5-3 (feat/boss-region-3, owner answers of 2026-10-13): region 3 is Siege
  // Spine from its own draft (assets/graphics/boss-regions/region-3/), its
  // force field's code in its block (slot F) - in every build, the laser
  // fixture's included (the fixture replaces region 1's draft and the copies
  // made of it).
  // S5-4 (feat/boss-region-4, the owner's answers of 2026-10-13 / 2026-10-14):
  // region 4 is the Void Citadel from its own draft
  // (assets/graphics/boss-regions/region-4/), its gravity well's code in its
  // block (slot F) - in every build.
  // S5-5 (feat/boss-region-2): region 2 is the Bastion from its own draft
  // (assets/graphics/boss-regions/region-2/), its sliding rails' and hangar's
  // code in its block (slot F) - in every build. No region is region 1's copy
  // any more; placeholders.json stays the format for a region without a
  // directory (none today).
  // feat/boss-order-scale: region k shows the boss drawn in
  // boss-regions/region-<bossOrder[k-1]>/ (order.json); the block code goes
  // with its boss - the slots below are wherever the order put it.
  const bossRegions = bossOrder.map((source) => (source === 1
    ? regionOne
    : fs.existsSync(path.join(bossDraftDirectory(source), "modules.json"))
      ? compileRegion(loadBossRegionDraft(bossDraftDirectory(source)))
      : compileRegion(bossPlaceholderDraft(regionOneSource, bossPlaceholders[String(source)]))));
  const slotOf = (feature) => {
    const slots = bossRegions.flatMap((region, slot) => (region[feature] ? [slot] : []));
    if (slots.length > 1) throw new Error(`boss order: ${slots.length} regions carry ${feature}; slot F holds one`);
    return slots[0] ?? null;
  };
  const bossGravitySlot = slotOf("gravity");
  const bossRailSlot = slotOf("rails");
  const bossFieldSlot = slotOf("field");
  const bossGravity = bossGravitySlot === null ? null : bossRegions[bossGravitySlot].gravity;
  const bossRail = bossRailSlot === null ? null : bossRegions[bossRailSlot].rails;
  const bossField = bossFieldSlot === null ? null : bossRegions[bossFieldSlot].field;
  // feat/boss-r1-twin-lasers (owner decision, variant A): slot D carries the
  // twin cannons' turn-taking when a region on the disk has them (region 1;
  // S5-5: region 2's cannons, independent from tier 2 - BOSS_RAIL).
  const bossTwin = bossRegions.some((region) => region.twin !== null);
  const bossLayoutInclude = Buffer.from(renderBossLayoutInclude() + renderBossBannerInclude());
  const bossLayoutHeader = Buffer.from(renderBossLayoutHeader());
  writeFile(path.join(buildDirectory, "boss-layout.inc"), bossLayoutInclude);
  writeFile(path.join(buildDirectory, "boss-layout.h"), bossLayoutHeader);
  const entityEffectsDefinitionPath = path.join(
    rootDirectory, "assets", "graphics", "entity-effects.json",
  );
  const entityEffectsAsset = compileEntityEffects(
    loadEntityEffectsDefinition(entityEffectsDefinitionPath),
  );
  const entityEffectsInclude = Buffer.from(
    renderEntityEffectsCa65Include(entityEffectsAsset),
  );
  writeFile(path.join(buildDirectory, "entity-effects.inc"), entityEffectsInclude);
  const weaponPickupPhaseBank = Buffer.from(entityEffectsAsset.pickupPhaseBank);
  writeFile(path.join(buildDirectory, "weapon-pickup-phases.bin"), weaponPickupPhaseBank);
  const frontendH31Definition = loadFrontendH31Definition(
    path.join(rootDirectory, "assets", "graphics", "frontend-h31.json"),
  );
  const frontendH31Asset = compileFrontendH31(frontendH31Definition);
  const frontendH31Include = Buffer.from(renderFrontendH31Ca65Include(frontendH31Asset));
  writeFile(path.join(buildDirectory, "frontend-h31.inc"), frontendH31Include);
  // Main-menu background stars: positions are chosen once here from the asset
  // seed, so the sky is deterministic and reproducible from Git (owner A).
  const menuStarsAsset = compileMenuStars(frontendH31Definition,
    { steelTwinkle: menuSteelTwinkle });
  const menuStarsInclude = Buffer.from(renderMenuStarsCa65Include(menuStarsAsset));
  writeFile(path.join(buildDirectory, "menu-stars.inc"), menuStarsInclude);

  const lifeShapes = JSON.parse(fs.readFileSync(path.join(rootDirectory, "assets/graphics/life-capsule.json")));
  if (lifeShapes.masks.length !== 5 || lifeShapes.masks.some(mask => mask.length !== 16 ||
      mask.some(byte => !Number.isInteger(byte) || byte < 0 || byte > 255))) {
    throw new Error("M6 pick-up art needs five 16-byte PMG masks");
  }
  const lifeShapesInclude = Buffer.from(lifeShapes.masks.map(mask =>
    `    .byte ${mask.map(byte => `$${byte.toString(16).padStart(2, "0")}`).join(",")}`).join("\n") + "\n");

  const directorModule = asmDirectorBaseline
    ? {
        ...(await buildResidentModule({
          sourcePath: path.join(rootDirectory, "src", "encounter-director.s"),
          configPath: path.join(rootDirectory, "cfg", "encounter-director-asm.cfg"),
          stem: "encounter-director",
        })),
        implementation: "ca65-asm",
        codeRaw: Buffer.alloc(0),
        codePacked: Buffer.alloc(0),
        codeSegments: [],
        footprint: {
          abiBytes: 0,
          codeBytes: expectedDirectorRawBytes - 158,
          rodataBytes: 158,
          dataBytes: 0,
          bssBytes: 12,
          cStackBytes: 0,
          zeroPageBytes: 0,
        },
      }
    : await buildHybridDirectorModule(fighterWeaponsInclude, levelDefInclude,
      levelDefHeader, levelDebugId !== null || campaignStartId !== null, bossLayoutInclude, heavyDamageInclude, lifeShapesInclude);
  if (process.argv.includes("--director-only")) {
    writeFile(path.join(buildDirectory, "encounter-director.map"), directorModule.map);
    writeFile(path.join(buildDirectory, "encounter-director.lbl"), directorModule.labels);
    writeFile(path.join(buildDirectory, "encounter-director-generated.s"),
      directorModule.generatedAssembly ?? Buffer.alloc(0));
    writeFile(path.join(buildDirectory, "encounter-director.bin"), directorModule.raw);
    for (const segment of directorModule.codeSegments) {
      writeFile(path.join(buildDirectory, `encounter-director-code-${segment.name}.bin`),
        segment.data);
    }
    return;
  }
  // Light multiplicity step 1b (plan §3.1 [C1]). The Light kernel's link starts
  // exactly where the Director link's window content ends:
  // __HYBRID_C_WINDOW_RAM_LAST__ is the address after the last byte the C half
  // uses. Nothing rounds it, so no byte of the window is lost to a boundary,
  // and it moves on its own whenever the Light C changes size - which is the
  // whole point of owner option B over a fixed split between two ESTIMATEs.
  const directorLabels = parseViceLabels(directorModule.labels.toString("utf8"));
  const windowCEnd = directorLabels.get("__HYBRID_C_WINDOW_RAM_LAST__");
  if (!Number.isInteger(windowCEnd) || windowCEnd < hybridWindowAddress ||
    windowCEnd > hybridWindowEndExclusive) {
    throw new Error(`the Director link's window half ends at ` +
      `$${(windowCEnd ?? 0).toString(16)}, outside $${hybridWindowAddress.toString(16)}-` +
      `$${(hybridWindowEndExclusive - 1).toString(16)}`);
  }
  const lightKernelAddress = 0x3643;
  // VS65-33: right behind the capital vector image (the region read and LIFE
  // left for the level image).
  const pauseFrontendMarkersAddress = 0x39fe;
  // VS65-33: the composite's end, pinned for main's boot check; it moves only
  // with the kernel link's last segment, and the build names the new value.
  // VS65-38: +6 B, light_update_end (the quad shifter after the ticks) less
  // the sanitising resolver's two.
  // VS65-254: +82 B, the pre-fence PairShot map (owner decision 2026-12-11
  // 17:33, option 1) in the kernel's last segment.
  const lightKernelEndExclusive = 0x3ae3;
  const directorAbiInclude = renderDirectorAbiInclude(directorModule.labels, lightKernelAddress,
    pauseFrontendMarkersAddress, lightKernelEndExclusive);
  // Parallel fixture readers must see a complete ABI, including SCORE_BCD.
  // Publishing over a truncated file caused intermittent full-suite setup fails.
  const directorAbiPath = path.join(buildDirectory, "director-abi.inc");
  const directorAbiStagedPath = `${directorAbiPath}.${process.pid}.pending`;
  try {
    writeFile(directorAbiStagedPath, directorAbiInclude);
    fs.renameSync(directorAbiStagedPath, directorAbiPath);
  } finally {
    fs.rmSync(directorAbiStagedPath, { force: true });
  }
  writeFile(path.join(buildDirectory, "campaign-layout.inc"), campaignLayoutInclude);
  // Music v2 §1.4: main.s reaches the gameplay music player only through the
  // three frozen vectors at the head of the level image's music block. They
  // are fixed constants of the image layout, so this include is generated
  // before main assembles; the player's own ABI include, which needs main's
  // labels, is generated after it links.
  const gameplayMusicAbiInclude = renderGameplayMusicAbiInclude();
  writeFile(path.join(buildDirectory, "gameplay-music-abi.inc"), gameplayMusicAbiInclude);
  const summaryLayoutInclude = renderSummaryLayoutInclude();
  writeFile(path.join(buildDirectory, "level-summary-layout.inc"), summaryLayoutInclude);
  const levelHullBlockInclude = renderLevelHullBlockInclude();
  writeFile(path.join(buildDirectory, "level-hull-block.inc"), levelHullBlockInclude);

  const assembled = await runWasmTool(
    "ca65",
    {
      "/project/src/main.s": source,
      "/project/build/level-summary-layout.inc": Buffer.from(summaryLayoutInclude),
      "/project/build/campaign-layout.inc": campaignLayoutInclude,
      "/project/build/campaign-abi.inc": campaignAbiInclude,
      "/project/build/l2-abi.inc": fs.readFileSync(path.join(rootDirectory,"src/hybrid/l2-abi.inc")),
      // VS65-166 (overlays v2 P2): the region hooks in the C1 holes.
      "/project/build/region-run-abi.inc": regionRunAbiSource,
      "/project/build/life-capsule-layout.inc": fs.readFileSync(path.join(rootDirectory, "src/hybrid/life-capsule-layout.inc")),
      "/project/build/loader-screen.inc": loaderInclude,
      "/project/build/loader-display-list.inc": loaderDisplayListInclude,
      "/project/build/capital-hulls.inc": capitalHullsInclude,
      "/project/build/level-def.inc": levelDefInclude,
      "/project/build/enemy-roster.inc": enemyRosterInclude,
      "/project/build/fighter-weapons.inc": fighterWeaponsInclude,
      "/project/build/weapon-roles-abi.inc": weaponRolesAbiInclude,
      "/project/build/asteroid-bonus-abi.inc": asteroidBonusAbiInclude,
      "/project/build/starfield.inc": starfieldInclude,
      "/project/build/menu-music.inc": menuMusicInclude,
      "/project/build/attract-abi.inc": attractAbiInclude,
      "/project/build/gameplay-music-abi.inc": gameplayMusicAbiInclude,
      "/project/build/level-hull-block.inc": Buffer.from(levelHullBlockInclude),
      "/project/build/entity-effects.inc": entityEffectsInclude,
      "/project/build/frontend-h31.inc": frontendH31Include,
      "/project/build/menu-stars.inc": menuStarsInclude,
      "/project/build/director-abi.inc": directorAbiInclude,
      "/project/build/boot-splash.inc": bootSplashInclude,
      "/project/build/boot-splash.s": fs.readFileSync(
        path.join(rootDirectory, "src", "boot-splash.s")),
      "/project/build/heavy-member.s": fs.readFileSync(
        path.join(rootDirectory, "src", "hybrid", "heavy-member.s")),
      // feat/interceptor-standoff: the boss entry's head, and the pins it calls by.
      "/project/build/boss-entry-pins.inc": fs.readFileSync(
        path.join(rootDirectory, "src", "hybrid", "boss-entry-pins.inc")),
      // feat/interceptor-armour: the head's inlined HUD booster backup
      // (BOSS_HUD_BOOSTER_*).
      "/project/build/boss-layout.inc": bossLayoutInclude,
    },
    [
      "--cpu",
      "6502",
      "-g",
      ...(enemyReviewHarness ? ["-D", "ENEMY_REVIEW_HARNESS=1"] : []),
      ...(godMode ? ["-D", "VS65_GOD_MODE=1"] : []),
      ...(enemyCombatReviewHarness || paletteCandidate
        ? ["-D", "ENEMY_COMBAT_REVIEW_HARNESS=1"] : []),
      ...(paletteCandidate
        ? ["-D", `ENEMY_BODY_COLOR_OVERRIDE=${paletteCandidate.value}`] : []),
      ...(alliedSteelValue !== null
        ? ["-D", `GAMEPLAY_COLPF1_OVERRIDE=${alliedSteelValue}`] : []),
      ...(pickupColourValue !== null
        ? ["-D", `PICKUP_BOOST_COLOUR_OVERRIDE=${pickupColourValue}`] : []),
      ...(playerColourValue !== null
        ? ["-D", `PLAYER_SIDE_COLOUR_OVERRIDE=${playerColourValue}`] : []),
      "-I",
      "/project/build",
      "-l",
      "/project/build/main.lst",
      "-o",
      "/project/build/main.o",
      "/project/src/main.s",
    ],
    ["/project/build/main.o", "/project/build/main.lst"],
  );

  const objectFile = assembled.outputs["/project/build/main.o"];
  writeFile(path.join(buildDirectory, "main.o"), objectFile);
  writeFile(path.join(buildDirectory, "main.lst"), assembled.outputs["/project/build/main.lst"]);

  // LIGHT_CODE is linked with the main image but runs directly after the C
  // extension composite, whose stream later carries it. Its start therefore
  // follows the measured C extension size; ld65 rejects any overflow of $8FFF.
  const cExtensionSegment = directorModule.codeSegments.find(({ name }) => name === "extension");
  const lightCodeRunAddress = cExtensionSegment
    ? cExtensionSegment.runAddress + cExtensionSegment.data.length : null;
  const bootConfig = lightCodeRunAddress === null ? config : Buffer.from(
    config.toString("utf8").replace(
      /LIGHTFILE:(\s*)start = \$[0-9A-Fa-f]+, size = \$[0-9A-Fa-f]+/,
      // A replacer function: a replacement string would read "$01.." in a size
      // such as $0186 as a capture-group reference.
      (_, spacing) => `LIGHTFILE:${spacing}start = $${
        lightCodeRunAddress.toString(16).toUpperCase()}, size = $${
        (0x9000 - lightCodeRunAddress).toString(16).toUpperCase().padStart(4, "0")}`,
    ));
  const linked = await runWasmTool(
    "ld65",
    {
      "/project/build/main.o": objectFile,
      "/project/cfg/atari-boot.cfg": bootConfig,
    },
    [
      "--large-alignment",
      "-C",
      "/project/cfg/atari-boot.cfg",
      "-o",
      "/project/build/void-strike-65.bin",
      "-m",
      "/project/build/void-strike-65.map",
      "-Ln",
      "/project/build/void-strike-65.lbl",
      "/project/build/main.o",
    ],
    [
      "/project/build/void-strike-65.bin",
      "/project/build/void-strike-65.map",
      "/project/build/void-strike-65.lbl",
    ],
  );

  const linkedPayload = Buffer.from(linked.outputs["/project/build/void-strike-65.bin"]);
  const mapFile = linked.outputs["/project/build/void-strike-65.map"];
  const labelFile = linked.outputs["/project/build/void-strike-65.lbl"];
  const labels = parseViceLabels(labelFile.toString("utf8"));
  const menuOverlayAddress = labels.get("__MENU_OVERLAY_RUN__");
  const menuOverlayBytes = labels.get("__MENU_OVERLAY_SIZE__");
  const menuOverlayFileOffset = labels.get("__MENU_OVERLAY_RAM_FILEOFFS__");
  if (menuOverlayAddress !== 0x0c00 || menuOverlayBytes !== 1304 ||
      !Number.isInteger(menuOverlayFileOffset) ||
      menuOverlayFileOffset + menuOverlayBytes > linkedPayload.length) {
    throw new Error("L1 menu data must link as 1304 bytes at $0C00");
  }
  const menuCodeBytes = labels.get("__MENU_CODE_SIZE__");
  const menuCodeOffset = labels.get("__MENU_CODE_RAM_FILEOFFS__");
  if (labels.get("__MENU_CODE_RUN__") !== 0x1180 || !Number.isInteger(menuCodeBytes) ||
      menuCodeBytes <= 0 || menuCodeBytes > 0x0e80 || !Number.isInteger(menuCodeOffset) ||
      menuCodeOffset + menuCodeBytes > linkedPayload.length) {
    throw new Error("C1 executable menu image must fit $1180-$1FFF");
  }
  const menuOverlayRuntime = Buffer.alloc(0x580 + menuCodeBytes);
  linkedPayload.copy(menuOverlayRuntime, 0, menuOverlayFileOffset, menuOverlayFileOffset + menuOverlayBytes);
  linkedPayload.copy(menuOverlayRuntime, 0x580, menuCodeOffset, menuCodeOffset + menuCodeBytes);
  const menuSectors = Math.ceil(menuOverlayRuntime.length / 128);
  if (menuSectors > diskLayout.menuCodeReservedSectors || menuOverlayRuntime[4] === 0xa5) {
    throw new Error("C1 menu exceeds its disk reservation or arms the region veneer");
  }
  if (labels.get("publish_level_hull_style") !== 0x3615 ||
      labels.get("missile_masks") !== 0x3634 ||
      labels.get("debris_contact_damage_by_difficulty") !== 0x3640 ||
      labels.get("loader_bitmap_lzss") !== 0x3643) {
    throw new Error("L1 MAIN landing moved: " +
      ["publish_level_hull_style", "missile_masks", "debris_contact_damage_by_difficulty", "loader_bitmap_lzss"]
        .map((name) => `${name}=$${labels.get(name)?.toString(16)}`).join(", "));
  }
  const startAddress = labels.get("start");
  const bootInitAddress = labels.get("boot_return");
  const broadsideLoadAddress = labels.get("__BROADSIDE_LOAD__");
  const broadsideRunAddress = labels.get("__BROADSIDE_RUN__");
  const broadsideRuntimeBytes = labels.get("__BROADSIDE_SIZE__");
  const starfieldLoadAddress = labels.get("__STARFIELD_LOAD__");
  const starfieldRunAddress = labels.get("__STARFIELD_RUN__");
  const starfieldRuntimeBytes = labels.get("__STARFIELD_SIZE__");
  const a2KernelLoadAddress = labels.get("__A2_KERNEL_LOAD__");
  const a2KernelRunAddress = labels.get("__A2_KERNEL_RUN__");
  const a2KernelBytes = labels.get("__A2_KERNEL_SIZE__");
  const entityCodeLoadAddress = labels.get("__ENTITY_CODE_LOAD__");
  const entityCodeRunAddress = labels.get("__ENTITY_CODE_RUN__");
  const entityCodeBytes = labels.get("__ENTITY_CODE_SIZE__");
  const pickupCodeRunAddress = labels.get("__PICKUP_CODE_RUN__");
  const pickupCodeBytes = labels.get("__PICKUP_CODE_SIZE__");
  const pickupCodeFileOffset = labels.get("__PICKUPFILE_FILEOFFS__");
  const bootStage2LoadAddress = labels.get("__BOOT_STAGE2_LOAD__");
  const bootStage2RunAddress = labels.get("__BOOT_STAGE2_RUN__");
  const bootStage2Bytes = labels.get("__BOOT_STAGE2_SIZE__");
  const bootStage2FileOffset = labels.get("__BOOT2FILE_FILEOFFS__");
  const bootSplashSourceOperand = labels.get("boot_splash_source");
  const bootSplashSourceHighOperand = labels.get("boot_splash_source_high");
  const bootSplashLoadAddress = labels.get("__BOOT_SPLASH_LOAD__");
  const bootSplashRunAddress = labels.get("__BOOT_SPLASH_RUN__");
  const bootSplashBytes = labels.get("__BOOT_SPLASH_SIZE__");
  const bootSplashCodeBytes = labels.get("splash_blob_code_end") - labels.get("splash_blob_start");
  const bootSplashImmutableAddress = labels.get("splash_immutable");
  const bootChunkManifestAddress = labels.get("boot_chunk_manifest");
  const bootChunkManifestEndAddress = labels.get("boot_chunk_manifest_end");
  const relocatedHullStart = labels.get("scroll_hull_columns");
  const relocatedHullEnd = labels.get("scroll_hull_columns_end");
  const entityStateRunAddress = labels.get("__ENTITY_STATE_RUN__");
  const entityStateBytes = labels.get("__ENTITY_STATE_SIZE__");
  const codeBytes = parseLinkSegmentSize(mapFile.toString("utf8"), "CODE");
  const rodataBytes = parseLinkSegmentSize(mapFile.toString("utf8"), "RODATA");
  const projectileStateBytes = labels.get("__PROJECTILES_SIZE__");
  const residentRuntimeSuffixAddress = labels.get("resident_runtime_suffix");
  const residentPackedSourceOperand = labels.get("resident_packed_source");
  const residentPackedSizeOperand = labels.get("resident_packed_size");
  const pickupPackedSizeOperand = labels.get("pickup_packed_size");
  const weaponPickupColdStagingAddress = labels.get("WEAPON_PICKUP_COLD_STAGING");
  const starfieldPackedSourceOperand = labels.get("starfield_packed_source");
  const starfieldPackedSizeOperand = labels.get("starfield_packed_size");
  const starfieldPackedSourceBOperand = labels.get("starfield_packed_source_b");
  const starfieldPackedSizeBOperand = labels.get("starfield_packed_size_b");
  const a2KernelSourceOperand = labels.get("a2_kernel_source");
  const entityPackedSourceOperand = labels.get("entity_packed_source");
  const entityStagedSourceOperand = labels.get("entity_staged_source");
  const entityPackedSizeOperand = labels.get("entity_packed_size");
  const loaderPackedAddress = labels.get("loader_bitmap_lzss");
  const musicPlayerStart = labels.get("music_player_start");
  const musicPlayerEnd = labels.get("music_player_end");
  const musicDataStart = labels.get("music_data_start");
  const musicDataEnd = labels.get("music_data_end");
  const loadAddress = 0x2000;

  if (!Number.isInteger(startAddress) || !Number.isInteger(bootInitAddress) ||
    !Number.isInteger(broadsideLoadAddress) || !Number.isInteger(broadsideRunAddress) ||
    !Number.isInteger(broadsideRuntimeBytes) || !Number.isInteger(starfieldLoadAddress) ||
    !Number.isInteger(starfieldRunAddress) || !Number.isInteger(starfieldRuntimeBytes) ||
    !Number.isInteger(a2KernelLoadAddress) || !Number.isInteger(a2KernelRunAddress) ||
    !Number.isInteger(a2KernelBytes) ||
    !Number.isInteger(entityCodeLoadAddress) || !Number.isInteger(entityCodeRunAddress) ||
    !Number.isInteger(entityCodeBytes) || !Number.isInteger(pickupCodeRunAddress) ||
    !Number.isInteger(pickupCodeBytes) || !Number.isInteger(pickupCodeFileOffset) ||
    !Number.isInteger(bootStage2LoadAddress) ||
    !Number.isInteger(bootStage2RunAddress) || !Number.isInteger(bootStage2Bytes) ||
    !Number.isInteger(bootStage2FileOffset) ||
    !Number.isInteger(bootChunkManifestAddress) ||
    !Number.isInteger(bootSplashLoadAddress) || !Number.isInteger(bootSplashRunAddress) ||
    !Number.isInteger(bootSplashBytes) || !Number.isInteger(bootSplashCodeBytes) ||
    !Number.isInteger(bootSplashSourceOperand) ||
    !Number.isInteger(bootSplashImmutableAddress) ||
    !Number.isInteger(bootSplashSourceHighOperand) ||
    !Number.isInteger(bootChunkManifestEndAddress) || !Number.isInteger(entityStateRunAddress) ||
    !Number.isInteger(entityStateBytes) ||
    !Number.isInteger(residentRuntimeSuffixAddress) ||
    !Number.isInteger(residentPackedSourceOperand) ||
    !Number.isInteger(residentPackedSizeOperand) ||
    !Number.isInteger(pickupPackedSizeOperand) ||
    !Number.isInteger(weaponPickupColdStagingAddress) ||
    !Number.isInteger(starfieldPackedSourceOperand) ||
    !Number.isInteger(starfieldPackedSizeOperand) || !Number.isInteger(a2KernelSourceOperand) ||
    !Number.isInteger(starfieldPackedSourceBOperand) ||
    !Number.isInteger(starfieldPackedSizeBOperand) ||
    !Number.isInteger(entityPackedSourceOperand) || !Number.isInteger(entityStagedSourceOperand) ||
    !Number.isInteger(entityPackedSizeOperand) ||
    !Number.isInteger(loaderPackedAddress) ||
    !Number.isInteger(musicPlayerStart) || !Number.isInteger(musicPlayerEnd) ||
    !Number.isInteger(musicDataStart) || !Number.isInteger(musicDataEnd) ||
    !Number.isInteger(codeBytes) || !Number.isInteger(rodataBytes) ||
    !Number.isInteger(relocatedHullStart) || !Number.isInteger(relocatedHullEnd) ||
    !Number.isInteger(projectileStateBytes)) {
    throw new Error("ld65 label file is missing entry or resident relocation labels");
  }
  if (residentRuntimeSuffixAddress !== residentRuntimeSuffixAddressExpected) {
    throw new Error(`Resident runtime suffix moved from its reviewed $${residentRuntimeSuffixAddressExpected.toString(16)} boundary`);
  }
  if (bootStage2LoadAddress !== 0x7a00 || bootStage2RunAddress !== 0x21c1 ||
    bootStage2Bytes < 1 || bootStage2Bytes > 0x0800 ||
    bootChunkManifestEndAddress - bootChunkManifestAddress !==
      12 + chunkLoaderConstants.maxChunks * 16 + 2) {
    throw new Error("BOOT_STAGE2 lies outside its transient reviewed overlay");
  }
  // BOOT_SPLASH links directly behind BOOT_STAGE2 in the shared BOOT2FILE area,
  // but it is transported separately, at the tail of the initial block (see
  // initialContentParts below), and copied to $0500-$06FF by the stage-2
  // entry right after disable_basic_rom.
  if (bootSplashRunAddress !== 0x0500 || bootSplashBytes !== 0x0200 ||
    bootSplashLoadAddress !== bootStage2LoadAddress + bootStage2Bytes ||
    bootStage2Bytes + bootSplashBytes > 0x0800 ||
    bootSplashCodeBytes < 1 || bootSplashCodeBytes > bootSplashBytes) {
    throw new Error("the boot splash blob lies outside its reviewed $0500-$06FF placement");
  }
  if (broadsideLoadAddress !== 0x4000 || broadsideRunAddress !== 0x5e10 ||
    broadsideRuntimeBytes > broadsideRuntimeReservedBytes) {
    throw new Error("Broadside relocation lies outside its reviewed load/run ranges");
  }
  if (starfieldLoadAddress !== 0x5a00 || starfieldRunAddress !== 0x54e4 ||
    starfieldRuntimeBytes > 0x092c) {
    throw new Error("Starfield relocation lies outside its reviewed load/run ranges");
  }
  if (a2KernelLoadAddress !== 0x6a00 || a2KernelRunAddress !== 0x9000 ||
    a2KernelBytes < 1 || a2KernelBytes >= 0x0100) {
    throw new Error("A2 kernel lies outside its reviewed $9000-$90FF runtime range");
  }
  if (entityCodeLoadAddress !== 0x6b00 || entityCodeRunAddress !== 0x9100 ||
    entityCodeBytes < 1 || entityCodeBytes > 0x0f00) {
    throw new Error("ENTITY_CODE lies outside its reviewed $9100-$9FFF runtime range");
  }
  const relocatedHullBytes = relocatedHullEnd - relocatedHullStart;
  const entityFeatureCodeBytes = entityCodeBytes - relocatedHullBytes;
  if (relocatedHullBytes < 1 || relocatedHullStart < entityCodeRunAddress ||
    relocatedHullEnd > entityCodeRunAddress + entityCodeBytes) {
    throw new Error("Relocated pixel-exact hull scroll does not lie wholly in ENTITY_CODE");
  }
  if (!isReviewVariant && !encounterDirectorEnabled && entityFeatureCodeBytes >
    frontendH31BaselineEntityFeatureBytes + frontendH31HardRuntimeDeltaBytes) {
    throw new Error(`H3.1 ENTITY_CODE feature body is ${entityFeatureCodeBytes} B; ` +
      `limit is ${frontendH31BaselineEntityFeatureBytes + frontendH31HardRuntimeDeltaBytes} B`);
  }
  if (entityStateRunAddress !== 0x8000 || entityStateBytes !== 0x0100) {
    throw new Error("Entity/effects BSS must occupy exactly $8000-$80FF");
  }
  const broadsideRuntime = linkedPayload.subarray(
    broadsideLoadAddress - loadAddress,
    broadsideLoadAddress - loadAddress + broadsideRuntimeBytes,
  );
  const packedBroadsideRuntime = packBroadsideLzss(broadsideRuntime);
  if (!unpackBroadsideLzss(packedBroadsideRuntime).equals(broadsideRuntime)) {
    throw new Error("Broadside LZSS round trip failed");
  }
  const starfieldRuntime = linkedPayload.subarray(
    starfieldLoadAddress - loadAddress,
    starfieldLoadAddress - loadAddress + starfieldRuntimeBytes,
  );
  const a2KernelRuntime = linkedPayload.subarray(
    a2KernelLoadAddress - loadAddress,
    a2KernelLoadAddress - loadAddress + a2KernelBytes,
  );
  const entityCodeRuntime = linkedPayload.subarray(
    entityCodeLoadAddress - loadAddress,
    entityCodeLoadAddress - loadAddress + entityCodeBytes,
  );
  // The zero-filled PICKUPFILE is the complete stream image: LIGHT_RESIDENT,
  // then PICKUP_CODE, then zero bytes up to the fixed $8B67 collision module.
  const pickupFileBytes = labels.get("__PICKUPFILE_SIZE__");
  const lightResidentBytes = labels.get("__LIGHT_RESIDENT_SIZE__") ?? 0;
  const pickupCodeRuntime = Buffer.from(linkedPayload.subarray(
    pickupCodeFileOffset,
    pickupCodeFileOffset + pickupFileBytes,
  ));
  if ((labels.get("__LIGHT_RESIDENT_RUN__") ?? weaponPickupRuntimeAddress) !==
      weaponPickupRuntimeAddress ||
    pickupCodeRunAddress !== weaponPickupRuntimeAddress + lightResidentBytes ||
    pickupCodeRuntime.length !== pickupFileBytes ||
    lightResidentBytes + pickupCodeBytes > pickupFileBytes) {
    throw new Error("Light kernel, PMG pickup and lower-cell primitive do not fit $8776-$8B66");
  }
  // HEAVY_CODE (the Heavy member veneer, 4.5c) follows LIGHT_CODE in the same
  // LIGHTFILE area, so the extension stream carries both as one ASM tail.
  const lightCodeBytes = (labels.get("__LIGHT_CODE_SIZE__") ?? 0) +
    (labels.get("__HEAVY_CODE_SIZE__") ?? 0);
  // Step 1b: LIGHT_RESIDENT and the STARFIELD resolver tail are gone from this
  // link - the whole kernel is the fourth link now - so what stays here is the
  // shared debris publication in the extension tail.
  const lightPlacement = {
    residentRunAddress: weaponPickupRuntimeAddress,
    residentBytes: lightResidentBytes,
    extensionTailRunAddress: lightCodeRunAddress,
    extensionTailBytes: lightCodeBytes,
  };
  if (lightCodeBytes > 0) {
    const lightCodeFileOffset = labels.get("__LIGHTFILE_FILEOFFS__");
    if (labels.get("__LIGHT_CODE_RUN__") !== lightCodeRunAddress) {
      throw new Error("LIGHT_CODE does not directly follow the C extension composite");
    }
    const lightCode = linkedPayload.subarray(
      lightCodeFileOffset, lightCodeFileOffset + lightCodeBytes);
    cExtensionSegment.cBytes = cExtensionSegment.data.length;
    cExtensionSegment.lightCodeBytes = lightCodeBytes;
    cExtensionSegment.data = Buffer.concat([cExtensionSegment.data, lightCode]);
    cExtensionSegment.packed = packBroadsideLzss(cExtensionSegment.data);
    if (!unpackBroadsideLzss(cExtensionSegment.packed).equals(cExtensionSegment.data)) {
      throw new Error("Hybrid extension + LIGHT_CODE LZSS round trip failed");
    }
    if (cExtensionSegment.runAddress + cExtensionSegment.data.length > 0x9000 ||
      cExtensionSegment.packed.length > 0x3c0) {
      throw new Error(`Hybrid extension + LIGHT_CODE is ${cExtensionSegment.data.length} B raw / ` +
        `${cExtensionSegment.packed.length} B packed; limits are $8C7D-$8FFF and 960 B`);
    }
    directorModule.codeRaw = Buffer.concat(directorModule.codeSegments.map(({ data }) => data));
    directorModule.codePacked = Buffer.concat(
      directorModule.codeSegments.map(({ packed }) => packed));
  }
  const capitalPlayerCollisionModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "capital-player-collision.s"),
    configPath: path.join(rootDirectory, "cfg", "capital-player-collision.cfg"),
    stem: "capital-player-collision",
  });
  // Roadmap 4.3: the resident direct-SIO sector reader links on its own at
  // $A000, the shape a raw DFMC record consumes. Transport is a separate step;
  // this builds and bounds the module so its harness test has something to run
  // against and so an overflow is a build error rather than a link surprise.
  // Music v2 §1.4 placement G1: the gameplay music player's own link. It runs
  // HERE, after main, because it reaches main through the generated
  // build/gameplay-music-main-abi.inc; its bytes are then spliced into every
  // level image, so every level's ATR sectors carry the same player.
  const gameplayMusicMainAbiInclude = renderGameplayMusicMainAbiInclude(labels);
  writeFile(path.join(buildDirectory, "gameplay-music-main-abi.inc"),
    gameplayMusicMainAbiInclude);
  const gameplayMusicConfig =
    fs.readFileSync(path.join(rootDirectory, "cfg", "gameplay-music.cfg"), "utf8").replace(
      /GAMEPLAY_MUSIC_RAM:(\s*)start = \$[0-9A-Fa-f]+, size = \$[0-9A-Fa-f]+/,
      (_, spacing) => `GAMEPLAY_MUSIC_RAM:${spacing}start = $${
        gameplayMusicAddress.toString(16).toUpperCase()}, size = $${
        gameplayMusicCapacityBytes.toString(16).toUpperCase().padStart(4, "0")}`);
  const gameplayMusicModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "hybrid", "gameplay-music.s"),
    configPath: path.join(rootDirectory, "cfg", "gameplay-music.cfg"),
    configText: gameplayMusicConfig,
    stem: "gameplay-music",
    extraInputs: {
      "/project/build/gameplay-music.inc": gameplayMusicInclude,
      "/project/build/gameplay-music-abi.inc": Buffer.from(gameplayMusicAbiInclude),
      "/project/build/gameplay-music-main-abi.inc": Buffer.from(gameplayMusicMainAbiInclude),
    },
  });
  const gameplayMusicLabels = parseViceLabels(gameplayMusicModule.labels.toString("utf8"));
  const gameMusicPlayerStart = gameplayMusicLabels.get("game_music_player_start");
  const gameMusicPlayerEnd = gameplayMusicLabels.get("game_music_player_end");
  const gameMusicDataStart = gameplayMusicLabels.get("game_music_data_start");
  const gameMusicDataEnd = gameplayMusicLabels.get("game_music_data_end");
  if (![gameMusicPlayerStart, gameMusicPlayerEnd, gameMusicDataStart, gameMusicDataEnd]
    .every(Number.isInteger)) {
    throw new Error("the gameplay music link is missing its player or data bounds");
  }
  if (gameplayMusicLabels.get("gameplay_music_vectors") !== gameplayMusicAddress) {
    throw new Error("the gameplay music vector table does not start at the reserved address");
  }
  writeFile(path.join(buildDirectory, "gameplay-music.bin"), gameplayMusicModule.raw);
  writeFile(path.join(buildDirectory, "gameplay-music.lbl"), gameplayMusicModule.labels);
  writeFile(path.join(buildDirectory, "gameplay-music.map"), gameplayMusicModule.map);
  const levelRuns = levelDebugId === null
    ? campaignLevels.map(({ id }) => ({
      id, startSector: levelBaseSector + (id - 1) * levelBufferSectors, sectors: levelOneSectors,
    }))
    : [{ id: levelRunId, startSector: levelBaseSector, sectors: levelOneSectors }];
  const levelSourceForRun = id => levelDebugId === null
    ? path.join(rootDirectory, "assets/levels", campaignLevels[id - 1].source)
    : levelSourcePath(bossRegionValue !== null ? 1 : id);
  const bossVariantLevel = id => {
    const variantLevel = bossVariantDirectory === null ||
      path.basename(levelSourceForRun(id)) !== "level-01.json"
      ? null : path.join(bossVariantDirectory, "level-01.json");
    return variantLevel !== null && fs.existsSync(variantLevel) ? variantLevel : null;
  };
  const hullStyleIdForRun = id => hullStyleValue ?? hullStyleIdForLevel(id);
  const alliedColpf1ForRun = id => alliedSteelValue ??
    (hullStyleValue === null ? alliedColpf1ForLevel(id) : campaignRegions[hullStyleValue - 1].steel);
  // Roadmap 4.6 step 1: the authored level compiles here, so a level file that
  // asks for something the runtime cannot honour fails the build, not the
  // owner's smoke (plan §5).
  const compiledLevels = new Map(levelRuns.map((run) => {
    const file = m3PathReview
      ? path.join(rootDirectory,m3VolleyReview?"assets/levels/diagnostics/m3-volley-review.json":"assets/levels/diagnostics/m3-path-review.json")
      : bossVariantLevel(run.id) ?? (longCapital
      ? path.join(rootDirectory,"assets/levels/diagnostics/l2-capital-960.json")
      : levelSourceForRun(run.id));
    let source = loadLevelSource(file);
    if (levelDebugId === null) {
      source = applyCampaignLevel(source, campaignLevels[run.id - 1], file, { lateAsteroid, bossRegions });
    }
    return [run.id, levelDebugId === 2 && levelDebugSector === 5
      ? compileLevel(heavySmokeLevelSource(source,levelDebugId,levelDebugSector),
        {file,hullAsset:capitalHullsAsset})
      : compileLevel(m3TempoSource(source,m3Tempo??"normal"),{file,hullAsset:capitalHullsAsset})];
  }));
  // ... and stamps the sector to enter into the core page's own byte, which
  // director_c_init reads only under LEVEL_DEBUG_START.
  if (levelDebugId !== null || campaignStartId !== null) {
    const compiled = compiledLevels.get(campaignStartId ?? levelRunId);
    const sector = startSectorIndex ?? levelDebugSector;
    if (sector >= compiled.sectors.length) {
      throw new Error(`Debug start sector ${sector} is outside the level's ${compiled.sectors.length} sectors`);
    }
    compiled.pages.core[CORE_DEBUG_START_SECTOR_OFFSET] = sector;
  }
  for (const [id,compiled] of compiledLevels) writeFile(path.join(buildDirectory,`level-${id}-timeline.json`),
    Buffer.from(JSON.stringify({chains:compiled.chainExpansions,timeline:compiled.timeline},null,2)+"\n"));
  for (const compiled of compiledLevels.values()) {
    if (!quiet) for (const warning of compiled.warnings) console.warn(`level warning: ${warning}`);
  }
  // feat/boss-escort-flow: a level and its boss agree on the escort (level N
  // meets boss run (N - 1) % 4, as boss_enter_head picks it).
  // Review VS65-34 REV-M7-02: W2 on every retail route as composed.
  for (const [id, compiled] of compiledLevels) {
    if (levelDebugId === null) requireCampaignBoss(compiled, id);
    const problem = bossEscortPairingProblem(compiled, bossRegions[bossRunIndexForLevel(id)]) ??
      (levelDebugId === null ? sectorTransitionProblem(compiled) : null);
    if (problem !== null) throw new Error(`level run ${id}: ${problem}`);
  }
  // Light multiplicity step 1b (plan §3.1 [C1]): the fourth link. It runs HERE,
  // after main, because the kernel reaches 25 main-link symbols through
  // light-kernel-abi.inc - which is why it cannot live in the Director link,
  // built before main. Its start is not a constant: it is the address after
  // the last byte the Director link's C half used in this same build, so the
  // window stays one pool with no boundary to get wrong.
  const lightKernelMainAbiInclude = renderLightKernelMainAbiInclude(labels);
  writeFile(path.join(buildDirectory, "light-kernel-abi.inc"), lightKernelMainAbiInclude);
  const capitalVectorsInclude = renderCapitalVectorsInclude(labels);
  writeFile(path.join(buildDirectory, "capital-vectors.inc"), capitalVectorsInclude);
  const lightKernelCapacityBytes = 0x3b00 - lightKernelAddress;
  const lightKernelConfig =
    fs.readFileSync(path.join(rootDirectory, "cfg", "light-kernel.cfg"), "utf8").replace(
      /LIGHT_KERNEL_RAM:(\s*)start = \$[0-9A-Fa-f]+, size = \$[0-9A-Fa-f]+/,
      (_, spacing) => `LIGHT_KERNEL_RAM:${spacing}start = $${
        lightKernelAddress.toString(16).toUpperCase()}, size = $${
        lightKernelCapacityBytes.toString(16).toUpperCase().padStart(4, "0")}`);
  // audit-hardening: the disk guard links in this record (src/hybrid/disk-guard.s);
  // its expected values are known only once every run has linked, so the
  // kernel links here with zeros and again, with the values, before transport.
  const renderDiskGuardInclude = (sums = null) => renderGuardInclude({
    names: OVERLAY_DIRECTORY.slice(0, OVERLAY_L2), recordEntry: OVERLAY_SAVE_RECORD,
    sums: sums?.slice(0, OVERLAY_L2), identity: diskIdentity,
  });
  // VS65-33: the link's LIFE_LEVEL_RAM area ($A817-$A9FF) goes to a file of
  // its own; only its two holes are the image's, the rest is the hull block's.
  const lightKernelLevelOutput = "/project/build/light-kernel-level.bin";
  const linkLightKernel = (diskGuardInclude) => buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "hybrid", "light-kernel.s"),
    configPath: path.join(rootDirectory, "cfg", "light-kernel.cfg"),
    configText: lightKernelConfig,
    stem: "light-kernel",
    extraOutputs: [lightKernelLevelOutput],
    extraInputs: {
      "/project/build/life-capsule.s": fs.readFileSync(path.join(rootDirectory, "src/hybrid/life-capsule.s")),
      "/project/build/asteroid-bonus-abi.inc": asteroidBonusAbiInclude,
      "/project/build/life-capsule-layout.inc": fs.readFileSync(path.join(rootDirectory, "src/hybrid/life-capsule-layout.inc")),
      "/project/build/disk-guard.s": fs.readFileSync(
        path.join(rootDirectory, "src", "hybrid", "disk-guard.s")),
      "/project/build/disk-guard-sums.inc": Buffer.from(diskGuardInclude),
      "/project/build/light-kernel-abi.inc": Buffer.from(lightKernelMainAbiInclude),
      // M5a-S2: the reader's fixed stat vectors the kernel's re-points name.
      "/project/build/level-summary-abi.inc": fs.readFileSync(
        path.join(rootDirectory, "src", "hybrid", "level-summary-abi.inc")),
      "/project/build/capital-vectors.inc": Buffer.from(capitalVectorsInclude),
      "/project/build/director-abi.inc": directorAbiInclude,
      "/project/build/weapon-roles-abi.inc": weaponRolesAbiInclude,
      "/project/build/fighter-weapons.inc": fighterWeaponsInclude,
      "/project/build/entity-effects.inc": entityEffectsInclude,
      "/project/build/capital-hulls.inc": capitalHullsInclude,
      "/project/build/starfield.inc": starfieldInclude,
      // Roadmap 4.6 step 5: the install reads payload looks from the page.
      "/project/build/level-def.inc": levelDefInclude,
      // S5-1: the HUD booster backup's cells and its home in the boss scratch page.
      "/project/build/boss-layout.inc": bossLayoutInclude,
      // feat/interceptor-standoff: the boss entry's other links, by their pins.
      "/project/build/boss-entry-pins.inc": fs.readFileSync(
        path.join(rootDirectory, "src", "hybrid", "boss-entry-pins.inc")),
    },
  });
  let lightKernelModule = await linkLightKernel(renderDiskGuardInclude());
  if (lightKernelModule.packed.length > 0x500) {
    throw new Error("L1 packed Light record exceeds its $0C00-$10FF checked hold");
  }
  if (parseViceLabels(lightKernelModule.labels.toString("utf8")).get("pause_frontend_marker_positions") !== pauseFrontendMarkersAddress) {
    throw new Error("L1 pause frontend markers no longer start in the MAIN tail");
  }
  if (lightKernelModule.raw.length > lightKernelCapacityBytes) {
    throw new Error(`L1 Light composite exceeds the MAIN hole: ` +
      `${lightKernelModule.raw.length} of ${lightKernelCapacityBytes} B above ` +
      `$${lightKernelAddress.toString(16)}`);
  }
  if (lightKernelAddress + lightKernelModule.raw.length !== lightKernelEndExclusive) {
    throw new Error(`VS65-33: the Light composite ends at $${(lightKernelAddress +
      lightKernelModule.raw.length).toString(16)}, not at the pinned LIGHT_KERNEL_END ` +
      `$${lightKernelEndExclusive.toString(16)}: update lightKernelEndExclusive`);
  }
  const lightKernelLevelTails = (module) => {
    const area = module.extra[lightKernelLevelOutput];
    const tailLabels = parseViceLabels(module.labels.toString("utf8"));
    const areaStart = tailLabels.get("__LIFE_LEVEL_RAM_START__");
    // Hole A: LIFE, then the kernel's light_hit_landed; hole B: LIFE's
    // fighter-only half, then the boss entry's region read and level look hook.
    return [["A", 0xa817, 0xa880, ["LIFE_LEVEL_A", "LIGHT_LEVEL_A"]],
      ["B", 0xa998, 0xaa00, ["LIFE_LEVEL_B", "LIGHT_LEVEL_B"]]].map(([name, address, end, segments]) => {
      const first = tailLabels.get(`__${segments[0]}_RUN__`);
      const last = segments.at(-1);
      const used = tailLabels.get(`__${last}_RUN__`) + tailLabels.get(`__${last}_SIZE__`);
      if (areaStart !== 0xa817 || area.length !== 0xaa00 - areaStart ||
        first !== address || !(used <= end)) {
        throw new Error(`VS65-33: ${segments.join(" + ")} is not inside its level-image hole ` +
          `$${address.toString(16)}-$${(end - 1).toString(16)}`);
      }
      return { name, address, bytes: used - address, capacityBytes: end - address,
        data: Buffer.from(area.subarray(address - areaStart, end - areaStart)) };
    });
  };
  const levelTails = lightKernelLevelTails(lightKernelModule);
  // Hole A starts where the boss theme's copy over the level's music data
  // ends; hole B where the hull block's three sectors leave off.
  if (gameplayMusicLabels.get("game_music_data_start") + bossThemeCopyBytes !== levelTails[0].address ||
    hullBlockImageOffset + hullBlockBytes !== levelTails[1].address - levelBufferAddress ||
    gameplayMusicAddress + gameplayMusicModule.raw.length > levelTails[0].address) {
    throw new Error("VS65-33: a LIFE level-image hole moved under the music, theme or hull block");
  }
  for (const tail of levelTails) {
    writeFile(path.join(buildDirectory, `light-kernel-level-${tail.name.toLowerCase()}.bin`), tail.data);
  }

  // VS65-33: the kernel links BEFORE the level images - LIFE and the Light
  // kill routines are its LIFE_LEVEL_A/B segments, spliced into every image.
  // VS65-107: a level's own enemy surface glyphs over its region's block (the
  // map, codebook and boundaries stay the region's). A --hull-style=Rn review
  // build shows that region's plain art, so it takes no level override.
  // VS65-227: then, on a white- or grey-highlight level, the enemy glyphs'
  // COLPF0 trim in the hostile hue (capital-hulls.mjs hostileHullTrim).
  const hullGreebleChanges = new Map();
  const hullTrimChanges = new Map();
  const hullBlockForRun = (id, compiled) => {
    const styleId = hullStyleIdForRun(id);
    const { block, changes } = applyHullGreebles(capitalHullsDefinition,
      capitalHullsAsset.hullStyleBlocks[styleId - 1], styleId,
      hullStyleValue === null ? compiled.hullGreebles : null);
    if (changes.length > 0) hullGreebleChanges.set(id, changes);
    const trimmed = hostileHullTrim(block, levelHighlight(compiled));
    if (trimmed.changes.length > 0) hullTrimChanges.set(id, trimmed.changes);
    return Buffer.from(trimmed.block);
  };
  const levelImages = new Map(levelRuns.map((run) =>
    [run.id, buildLevelImage({
      id: run.id, sectors: run.sectors, musicBytes: gameplayMusicModule.raw,
      hullBlock: hullBlockForRun(run.id, compiledLevels.get(run.id)),
      alliedColpf1: alliedColpf1ForRun(run.id),
      levelPages: compiledLevels.get(run.id).pages, levelTails,
    })]));
  // The level START GAME loads: level 1, or level N on the debug route. Every
  // read below keys on the run's OWN id - roadmap 4.6 step 3 (owner decision
  // 2026-09-30, docs/plans/director-4.6.md §11 item 17): a hard-coded 1 here
  // made every --level=N build but N = 1 throw, because the map above is keyed
  // by the run's id and holds no level 1 on the debug route.
  const startRun = levelRuns.find(run => run.id === (campaignStartId ?? levelRunId ?? 1));
  const startLevelImage = levelImages.get(startRun.id);
  // The block exactly as that level carries it, colour byte and all: the
  // runtime harnesses install it at $A880 the way they install the music block.
  const startLevelHullBlock = Buffer.from(startLevelImage.subarray(
    hullBlockImageOffset, hullBlockImageOffset + hullBlockBytes));
  writeFile(path.join(buildDirectory, "level-hull-block.bin"), startLevelHullBlock);
  // VS65-157 (overlays v2 P1): the four region behaviour runs, linked to the
  // window $0C00-$117F one per region. P1's payload is the header, the identity
  // query and the window-tail entry; the rest of each 11-sector run is zero.
  // VS65-166 (overlays v2 P2): a run that implements the region hooks names
  // the resident sites it patches, the hooks it points them at, the undo list
  // it records them in and the Light state its handlers own - as linked in
  // the Director, main and Light kernel links (all linked by now).
  const regionKernelLabels = parseViceLabels(lightKernelModule.labels.toString("utf8"));
  const regionRunImports = Buffer.from([
    "; Generated by scripts/build.mjs (VS65-166) - do not edit.",
    ...[
      ["REGION_SITE_WAVE_ARM", "region_site_wave_arm", directorLabels],
      ["REGION_SITE_TICK", "region_site_tick", directorLabels],
      ["REGION_SITE_LOOK", "region_site_look", regionKernelLabels],
      ["REGION_SITE_SCORE", "region_site_score", regionKernelLabels],
      ["REGION_WAVE_ARM_HOOK", "region_wave_arm_hook", labels],
      ["REGION_TICK_HOOK", "region_tick_hook", labels],
      ["REGION_LOOK_HOOK", "region_look_hook", labels],
      ["REGION_ADD_SCORE", "region_add_score", labels],
      ["REGION_HOOK_COUNT", "region_hook_count", labels],
      ["REGION_HOOK_SITES_LO", "region_hook_sites_lo", labels],
      ["REGION_HOOK_SITES_HI", "region_hook_sites_hi", labels],
      ["REGION_HOOK_SAVED", "region_hook_saved", labels],
      ["REGION_LIGHT_SCORE", "region_light_score", labels],
      ["LIGHT_SLOT", "_light_slot", directorLabels],
      ["LIGHT_STATE", "_light_state", directorLabels],
      ["LIGHT_HP", "_light_hp", directorLabels],
      ["LIGHT_X", "_light_x", directorLabels],
      ["LIGHT_Y", "_light_y", directorLabels],
      ["LIGHT_FIRE_TIMER", "_light_fire_timer", directorLabels],
      ["LIGHT_BURST_LEFT", "_light_burst_left", directorLabels],
      ["LIGHT_LOOPS", "_light_loops", directorLabels],
      ["LIGHT_FLASH", "_light_flash", directorLabels],
      // VS65-216: a block frame's column mark (render only).
      ["LIGHT_COLUMN", "light_column", directorLabels],
      ["LIGHT_TARGET_X", "_light_target_x", directorLabels],
      ["LIGHT_WAVE_ARCHETYPE", "_light_wave_archetype", directorLabels],
      ["LIGHT_WAVE_LOOK", "_light_wave_look", directorLabels],
      ["LIGHT_WAVE_SPACING", "_light_wave_spacing_frames", directorLabels],
      ["LIGHT_TAKE_TOKEN", "_light_take_token", directorLabels],
      ["LIGHT_TAKE_DEFERRABLE_TOKEN", "_light_take_deferrable_token", directorLabels],
      ["LIGHT_PAIR_KEY", "_light_pair_key", directorLabels],
      // VS65-167 (P3): the Lockbolt's tip finds its pair, its claim drops
      // the armed M3 path, its warning reads the difficulty.
      ["LIGHT_CODE", "_light_code", directorLabels],
      ["M3_ARMED_PATH", "_m3_armed_path", directorLabels],
      ["REGION_DIFFICULTY", "DIFFICULTY_SETTING", labels],
      // VS65-169 (T1): the kit's player-column target.
      ["PLAYER_X", "player_x", labels],
      // VS65-202 (T4): the hit site, its hook, and what the run's hit
      // disposition reads (the shot) and calls (the stock hit).
      ["REGION_SITE_HIT", "region_site_hit", regionKernelLabels],
      ["REGION_HIT_HOOK", "region_hit_hook", labels],
      ["LIGHT_SLOT_SAVE", "light_slot_save", directorLabels],
      ["FIGHTER_PROJECTILE_ACTIVE", "FIGHTER_PROJECTILE_ACTIVE", labels],
      ["WEAPON_ROLES_LIGHT_HIT", "WEAPON_ROLES_LIGHT_HIT", weaponRolesAbi],
      // VS65-216 (critic VS65-214 G3): a blocking run's shot-render site,
      // its hook and the hook's guarded look.
      ["REGION_SITE_SHOT", "region_site_shot", labels],
      ["REGION_SHOT_HOOK", "region_shot_hook", labels],
      ["REGION_SHOT_GUARD", "region_shot_guard", labels],
    ].map(([constant, name, link]) => {
      const address = link.get(name);
      if (!Number.isInteger(address)) throw new Error(`VS65-166: the region runs' ${name} is not linked`);
      return `${constant.padEnd(28)} = $${address.toString(16).toUpperCase().padStart(4, "0")}`;
    }),
    "",
  ].join("\n"));
  writeFile(path.join(buildDirectory, "region-run-imports.inc"), regionRunImports);
  const regionRunInputs = {
    "/project/build/region-run-abi.inc": regionRunAbiSource,
    "/project/build/region-run-imports.inc": regionRunImports,
    "/project/build/region-probe.s": fs.readFileSync(path.join(rootDirectory, "src", "hybrid", "region-probe.s")),
    "/project/build/region-probe-looks.inc": fs.readFileSync(
      path.join(rootDirectory, "src", "hybrid", "region-probe-looks.inc")),
  };
  // VS65-167 (overlays v2 P3), VS65-169 (T1): a region's authored content -
  // region 1's Lockbolt - compiled into its run as data for the region phase
  // kit. The behaviour is C: cc65 compiles src/c/region-kit.c against the
  // header the asset generates (types, phase scripts, bindings), and the run's
  // ASM half (src/hybrid/region-kit.s) includes the output, with the imports
  // it answers by alias removed. As for every resident C module, any
  // software-stack or zero-page helper use fails the build. Bindings are
  // checked against the levels this build links; a debug build whose level
  // is not the campaign's drops a binding that no longer fits instead.
  {
    const directorSource = fs.readFileSync(path.join(rootDirectory, "src", "c", "director.c"), "utf8");
    for (const [constant, address] of [["STATE_WAVE_CURSOR", 0x80f7], ["STATE_WAVE_REMAINING", 0x80fc]]) {
      if (!new RegExp(`#define ${constant}\\s+U8_AT\\(0x${address.toString(16)}u\\)`, "i").test(directorSource)) {
        throw new Error(`VS65-167: src/c/director.c ${constant} is no longer $${address.toString(16)} (region-run-abi.inc)`);
      }
    }
  }
  const regionContentStrict = levelDebugId === null && !m3PathReview && !longCapital;
  // One run's content through cc65 into the kit's include (tag: build/ names).
  const compileKitContent = async (content, level, tag) => {
    const compiled = compileRegionContent(content, level, compiledLevels, { strict: regionContentStrict });
    const cCompiled = await runWasmTool("cc65", {
      "/project/region-kit.c": fs.readFileSync(path.join(rootDirectory, "src", "c", "region-kit.c")),
      "/project/region-kit.h": compiled.header,
    }, ["--cpu", "6502", "-Oirs", "-I", "/project", "-o", "/project/region-kit-c.s", "/project/region-kit.c"],
    ["/project/region-kit-c.s"]);
    const generated = cCompiled.outputs["/project/region-kit-c.s"].toString("utf8");
    const executable = generated.replace(/^\s*\.importzp.*$/gmi, "");
    if (/^\s*(?:jsr|jmp)\s+(?:push|pop|incsp|decsp|tos|addysp|subysp)/mi.test(generated) || /\(c?_?sp\)/.test(generated) ||
        /\b(?:c_sp|sreg|regsave|regbank|tmp[1-4]|ptr[1-4])\b/.test(executable)) {
      throw new Error(`VS65-167: ${tag}'s C needs cc65 software-stack/zero-page state`);
    }
    const aliased = new Set(fs.readFileSync(path.join(rootDirectory, "src", "hybrid", "region-kit.s"), "utf8")
      .split(/\r?\n/).map((line) => /^(_[a-z0-9_]+)\s*=/i.exec(line)?.[1]).filter(Boolean));
    const imports = [...executable.matchAll(/^\s*\.import\s+(.+)$/gmi)].flatMap((match) =>
      match[1].split(",").map((name) => name.trim()));
    const unanswered = imports.filter((name) => !aliased.has(name) && name !== "_region_kit_tip");
    if (unanswered.length > 0) {
      throw new Error(`VS65-167: ${tag}'s C imports ${unanswered.join(", ")}, which region-kit.s does not alias`);
    }
    const included = executable.replace(/^\s*\.import\s+.*$/gmi, "");
    writeFile(path.join(buildDirectory, `${tag}-kit.h`), compiled.header);
    writeFile(path.join(buildDirectory, `${tag}-kit-c.s`), Buffer.from(generated));
    return { ...compiled, cInclude: Buffer.from(included), cGenerated: Buffer.from(generated) };
  };
  const kitRunInputs = (content) => ({
    ...regionRunInputs,
    "/project/build/region-kit.s": fs.readFileSync(path.join(rootDirectory, "src", "hybrid", "region-kit.s")),
    "/project/build/region-kit-c.inc": content.cInclude,
    "/project/build/region-kit-looks.inc": content.looks,
    "/project/build/region-kit-tips.inc": content.tips,
    "/project/build/region-kit-tip-tables.inc": content.tipTables,
    "/cc65/asminc/longbranch.mac": fs.readFileSync(path.join(shareDir, "asminc/longbranch.mac")),
  });
  // VS65-174 (T2): one run per level - the kit with the types that level
  // binds (assets/regions/types/, assets/regions/bindings.json), or an empty
  // run (identity only) for a level that binds nothing.
  const regionContents = new Map();
  for (let level = 1; level <= behaviourRunCount; level += 1) {
    const content = loadLevelContent(rootDirectory, level);
    if (content === null) continue;
    regionContents.set(level, await compileKitContent(content, level, `region-l${level}`));
  }
  const behaviourRuns = [];
  for (let level = 1; level <= behaviourRunCount; level += 1) {
    const content = regionContents.get(level) ?? null;
    const region = Math.ceil(level / behaviourRunLevelsPerRegion);
    const module = await buildResidentModule({
      sourcePath: path.join(rootDirectory, "src", "hybrid", "region-run.s"),
      configPath: path.join(rootDirectory, "cfg", "region-run.cfg"),
      stem: `region-run-l${level}`,
      defines: [`REGION_RUN_LEVEL=${level}`, ...(content === null ? [] : ["REGION_RUN_KIT=1"]),
        ...(content?.summary.kit.verbs.hit ? ["REGION_RUN_HIT=1"] : []),
        ...(content?.summary.kit.verbs.block ? ["REGION_RUN_BLOCK=1"] : []),
        ...(content?.summary.kit.verbs.block && content.summary.kit.verbs.guard !== false ? ["REGION_RUN_SHOT=1"] : []),
        // VS65-239: a run whose type telegraphs while it sinks refreshes the quad.
        ...(content?.summary.kit.verbs.sink ? ["REGION_RUN_SINK=1"] : [])],
      includeDirectories: content === null ? [] : ["/cc65/asminc"],
      extraInputs: content === null ? regionRunInputs : kitRunInputs(content),
    });
    if (module.raw.length !== behaviourRunBytes) {
      throw new Error(`VS65-157: level ${level}'s run is ${module.raw.length} B; the window is ${behaviourRunBytes}`);
    }
    const runLabels = parseViceLabels(module.labels.toString("utf8"));
    const data = Buffer.from(module.raw);
    behaviourRuns.push({
      level, region, name: `region-run-l${level}`, file: `region-run-l${level}.bin`,
      startSector: behaviourRunStartSector(level),
      sectors: REGION_RUN_SECTORS, destination: behaviourRunAddress, data,
      fold: guardFold(data),
      // What P1 itself uses of the window: everything up to the last non-zero
      // byte before the tail entry. The rest is the region's content room.
      payloadBytes: runLabels.get("__REGION_RUN_SIZE__"),
      tailBytes: runLabels.get("__REGION_RUN_TAIL_SIZE__"),
      // VS65-167, VS65-169: what the content takes of the region's 1,390 B
      // (the window less the 18 B of header, dispatcher and tail every run
      // has): the look table, the hooks' dispatch and INSTALL, the kit's ASM
      // half (aliases, telegraph tables and write) and its C (interpreter,
      // generated type/phase/binding data, state).
      content: content === null ? null : {
        ...content.summary,
        asmBytes: runLabels.get("region_kit_c") - runLabels.get("region_kit_asm"),
        cBytes: runLabels.get("region_kit_end") - runLabels.get("region_kit_c"),
      },
    });
    writeFile(path.join(buildDirectory, `region-run-l${level}.bin`), data);
    writeFile(path.join(buildDirectory, `region-run-l${level}.map`), module.map);
    writeFile(path.join(buildDirectory, `region-run-l${level}.lbl`), module.labels);
    writeFile(path.join(buildDirectory, `region-run-l${level}.lst`), module.listing);
  }
  // The test-only probe (src/hybrid/region-probe.s): region 1's header,
  // the hooks and one minimal region Light. Never on the disk; the harness
  // installs it (tests/region-hooks.test.mjs).
  const regionProbe = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "hybrid", "region-run.s"),
    configPath: path.join(rootDirectory, "cfg", "region-run.cfg"),
    stem: "region-run-probe",
    defines: ["REGION_RUN_LEVEL=1", "REGION_RUN_PROBE=1"],
    extraInputs: regionRunInputs,
  });
  if (regionProbe.raw.length !== behaviourRunBytes) {
    throw new Error(`VS65-166: the probe run is ${regionProbe.raw.length} B; the window is ${behaviourRunBytes}`);
  }
  writeFile(path.join(buildDirectory, "region-run-probe.bin"), regionProbe.raw);
  writeFile(path.join(buildDirectory, "region-run-probe.lbl"), regionProbe.labels);
  writeFile(path.join(buildDirectory, "region-run-probe.lst"), regionProbe.listing);
  // VS65-169 (T1): the test-only kit probe (assets/regions/kit-probe.json):
  // region 1's header and the phase kit with two types whose scripts use
  // every verb, the optional ones included. Never on the disk; the harness
  // flies it against the kit's reference model (tests/region-kit.test.mjs).
  const kitProbeContent = await compileKitContent(loadRegionContent(rootDirectory, "kit-probe.json"), 2, "region-kit-probe");
  const kitProbe = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "hybrid", "region-run.s"),
    configPath: path.join(rootDirectory, "cfg", "region-run.cfg"),
    stem: "region-run-kit-probe",
    defines: ["REGION_RUN_LEVEL=2", "REGION_RUN_KIT=1", ...(kitProbeContent.summary.kit.verbs.hit ? ["REGION_RUN_HIT=1"] : [])],
    includeDirectories: ["/cc65/asminc"],
    extraInputs: kitRunInputs(kitProbeContent),
  });
  if (kitProbe.raw.length !== behaviourRunBytes) {
    throw new Error(`VS65-169: the kit probe run is ${kitProbe.raw.length} B; the window is ${behaviourRunBytes}`);
  }
  writeFile(path.join(buildDirectory, "region-run-kit-probe.bin"), kitProbe.raw);
  writeFile(path.join(buildDirectory, "region-run-kit-probe.lbl"), kitProbe.labels);
  writeFile(path.join(buildDirectory, "region-run-kit-probe.lst"), kitProbe.listing);
  writeFile(path.join(buildDirectory, "region-run-kit-probe.json"), Buffer.from(`${JSON.stringify({
    ...kitProbeContent.summary,
    payloadBytes: parseViceLabels(kitProbe.labels.toString("utf8")).get("__REGION_RUN_SIZE__"),
  }, null, 2)}\n`));
  // VS65-202 (T4): the test-only hit probe (assets/regions/hit-probe.json):
  // level 2's header and the kit with one type that has a shield phase and
  // the Spread cap, so the run installs the hit site. Never on the disk; the
  // harness shoots it through light_shot (tests/region-hit-hook.test.mjs).
  const hitProbeContent = await compileKitContent(loadRegionContent(rootDirectory, "hit-probe.json"), 2, "region-hit-probe");
  if (!hitProbeContent.summary.kit.verbs.hit) throw new Error("VS65-202: the hit probe has no shield phase or capped type");
  const hitProbe = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "hybrid", "region-run.s"),
    configPath: path.join(rootDirectory, "cfg", "region-run.cfg"),
    stem: "region-run-hit-probe",
    defines: ["REGION_RUN_LEVEL=2", "REGION_RUN_KIT=1", "REGION_RUN_HIT=1"],
    includeDirectories: ["/cc65/asminc"],
    extraInputs: kitRunInputs(hitProbeContent),
  });
  if (hitProbe.raw.length !== behaviourRunBytes) {
    throw new Error(`VS65-202: the hit probe run is ${hitProbe.raw.length} B; the window is ${behaviourRunBytes}`);
  }
  const hitProbeLabels = parseViceLabels(hitProbe.labels.toString("utf8"));
  writeFile(path.join(buildDirectory, "region-run-hit-probe.bin"), hitProbe.raw);
  writeFile(path.join(buildDirectory, "region-run-hit-probe.lbl"), hitProbe.labels);
  writeFile(path.join(buildDirectory, "region-run-hit-probe.lst"), hitProbe.listing);
  writeFile(path.join(buildDirectory, "region-run-hit-probe.json"), Buffer.from(`${JSON.stringify({
    ...hitProbeContent.summary,
    payloadBytes: hitProbeLabels.get("__REGION_RUN_SIZE__"),
    asmBytes: hitProbeLabels.get("region_kit_c") - hitProbeLabels.get("region_kit_asm"),
    cBytes: hitProbeLabels.get("region_kit_end") - hitProbeLabels.get("region_kit_c"),
  }, null, 2)}\n`));
  // VS65-229 (T9): the test-only candidate runs (assets/regions/candidates.json,
  // bindings the owner has not decided): each named level's run linked with its
  // shipped bindings plus its candidates, in the real window - a candidate that
  // does not fit fails the build. Never on the disk and never in a shipped run;
  // build/region-run-candidates.json records their bytes, and the harness flies
  // them (tests/region-barb-mine.test.mjs). Campaign builds only (a debug level
  // has no candidate waves).
  const candidateRuns = [];
  const candidates = regionContentStrict ? loadRegionCandidates(rootDirectory) : [];
  for (const level of [...new Set(candidates.map((candidate) => candidate.level))].sort((a, b) => a - b)) {
    const extra = candidates.filter((candidate) => candidate.level === level);
    const content = await compileKitContent(loadLevelContent(rootDirectory, level, { extra }), level,
      `region-candidate-l${level}`);
    if (content.summary.bindings.length !== (regionContents.get(level)?.summary.bindings.length ?? 0) + extra.length) {
      throw new Error(`VS65-229: a level ${level} candidate does not resolve on the compiled level`);
    }
    const module = await buildResidentModule({
      sourcePath: path.join(rootDirectory, "src", "hybrid", "region-run.s"),
      configPath: path.join(rootDirectory, "cfg", "region-run.cfg"),
      stem: `region-run-candidate-l${level}`,
      defines: [`REGION_RUN_LEVEL=${level}`, "REGION_RUN_KIT=1",
        ...(content.summary.kit.verbs.hit ? ["REGION_RUN_HIT=1"] : []),
        ...(content.summary.kit.verbs.block ? ["REGION_RUN_BLOCK=1"] : []),
        // VS65-235: the shot-render hook guards a shield type's block frame
        // only; a run whose block frames are all deflects (the Sever's) has none.
        ...(content.summary.kit.verbs.block && content.summary.kit.verbs.guard !== false ? ["REGION_RUN_SHOT=1"] : []),
        ...(content.summary.kit.verbs.sink ? ["REGION_RUN_SINK=1"] : [])],
      includeDirectories: ["/cc65/asminc"],
      extraInputs: kitRunInputs(content),
    });
    if (module.raw.length !== behaviourRunBytes) {
      throw new Error(`VS65-229: level ${level}'s candidate run is ${module.raw.length} B; the window is ${behaviourRunBytes}`);
    }
    const runLabels = parseViceLabels(module.labels.toString("utf8"));
    const payloadBytes = runLabels.get("__REGION_RUN_SIZE__");
    candidateRuns.push({
      level, file: `region-run-candidate-l${level}.bin`, sha256: sha256(module.raw),
      shippedPayloadBytes: behaviourRuns.find((run) => run.level === level).payloadBytes,
      payloadBytes, freeBytes: behaviourRunBytes - payloadBytes - runLabels.get("__REGION_RUN_TAIL_SIZE__"),
      content: {
        ...content.summary,
        asmBytes: runLabels.get("region_kit_c") - runLabels.get("region_kit_asm"),
        cBytes: runLabels.get("region_kit_end") - runLabels.get("region_kit_c"),
      },
    });
    writeFile(path.join(buildDirectory, `region-run-candidate-l${level}.bin`), module.raw);
    writeFile(path.join(buildDirectory, `region-run-candidate-l${level}.lbl`), module.labels);
    writeFile(path.join(buildDirectory, `region-run-candidate-l${level}.lst`), module.listing);
  }
  writeFile(path.join(buildDirectory, "region-run-candidates.json"), Buffer.from(`${JSON.stringify({
    windowBytes: behaviourRunBytes, runs: candidateRuns,
  }, null, 2)}\n`));
  // VS65-174: levels 1-4 between the boss death's reservation and the menu
  // code's (752-795), levels 5-12 after the menu code's (836 on), on the disk.
  if (behaviourRunBaseSector < 720 + 32 ||
    behaviourRunStartSector(behaviourRunLowCount) + REGION_RUN_SECTORS > 796 ||
    behaviourRunHighBaseSector < 796 + 40 ||
    behaviourRuns.at(-1).startSector + REGION_RUN_SECTORS - 1 > 1040) {
    throw new Error("VS65-174: the level runs leave their reservations (752-795, 836 to the disk's end)");
  }
  const levelDirectoryInclude = renderLevelDirectoryInclude(levelRuns);
  writeFile(path.join(buildDirectory, "level-directory.inc"), levelDirectoryInclude);
  const sectorReaderMainAbiInclude = renderSectorReaderMainAbiInclude(labels);
  writeFile(path.join(buildDirectory, "main-abi.inc"), sectorReaderMainAbiInclude);
  for (const run of levelRuns) {
    writeFile(path.join(buildDirectory, `level-${run.id}.bin`), levelImages.get(run.id));
  }
  // Owner decision 2026-11-19 reordered the campaign's level 1 (two SPACE
  // sectors before the capital). The CPU gate's replay below pokes the
  // Director into the source route's sector 3 at world row 1104
  // (scripts/runtime-cycles.mjs initialiseGameplay), so it keeps replaying
  // level-01.json's own E C S E E E B route, the dock where it was: the same
  // sectors the campaign reuses, measured as before.
  const replayLevelImage = levelDebugId !== null || campaignStartId !== null ? startLevelImage : (() => {
    // M7 region 1 gave campaign level 1 its own source (campaign-01.json);
    // the reference stays level-01.json.
    const file = levelSourcePath(1);
    const reference = { id: 1, region: campaignLevels[0].region, source: path.basename(file),
      repairDock: { sector: 1, row: 144 } };
    const compiled = compileLevel(m3TempoSource(applyCampaignLevel(loadLevelSource(file), reference, file, { bossRegions }),
      m3Tempo ?? "normal"), { file, hullAsset: capitalHullsAsset });
    return buildLevelImage({
      id: 1, sectors: levelOneSectors, musicBytes: gameplayMusicModule.raw,
      hullBlock: hullBlockForRun(1, compiled),
      alliedColpf1: alliedColpf1ForRun(1), levelPages: compiled.pages, levelTails,
    });
  })();
  // VS65-37: both LIFE holes stay the kernel's in every image - nothing written
  // after the tails (the LevelDef pages, a later recipe or capital) may land in them.
  for (const [id, image] of [...levelImages, ["1 (replay)", replayLevelImage]]) {
    for (const tail of levelTails) {
      const offset = tail.address - levelBufferAddress;
      if (!image.subarray(offset, offset + tail.capacityBytes).equals(tail.data)) {
        throw new Error(`VS65-37: level ${id}'s image overwrites LIFE hole ${tail.name} ` +
          `$${tail.address.toString(16)}-$${(tail.address + tail.capacityBytes - 1).toString(16)}`);
      }
    }
  }
  // The same route for the host tests of level-01.json's authored waves
  // (tests/level-one-*.test.mjs): the image from its core page on.
  if (replayLevelImage !== startLevelImage) {
    writeFile(path.join(buildDirectory, "level-1-reference.bin"), replayLevelImage);
  }
  const replayLevelCorePage = Buffer.from(replayLevelImage.subarray(
    LEVEL_CORE_OFFSET, LEVEL_CORE_OFFSET + LEVEL_CORE_BYTES));
  const replayLevelPayloadPage = Buffer.from(replayLevelImage.subarray(
    LEVEL_PAYLOAD_OFFSET, LEVEL_PAYLOAD_OFFSET + LEVEL_PAYLOAD_BYTES));
  // Roadmap 4.6 step 2: the Director reads the core page at LEVEL_CORE_ADDRESS.
  // On both media the sector reader puts it there as part of the level image;
  // the runtime HARNESSES install segments from build/, so the page is written
  // out on its own the way the gameplay music player and the hull block are,
  // and scripts/runtime-image.mjs places it from the manifest. The pages are
  // the replay route's, as the CPU gate's: level-01.json's own route on the
  // default build (the Director and capital harnesses poke its sectors), the
  // start level on a debug or campaign-start route.
  writeFile(path.join(buildDirectory, "level-core.bin"), replayLevelCorePage);
  // Roadmap 4.6 step 4: the capital resolvers and phase machine read the
  // HullGeometry page, so the harnesses place it the same way.
  writeFile(path.join(buildDirectory, "level-geometry.bin"), Buffer.from(
    replayLevelImage.subarray(LEVEL_GEOMETRY_OFFSET, LEVEL_GEOMETRY_OFFSET + LEVEL_GEOMETRY_BYTES)));
  // Roadmap 4.6 step 5: the Light install and the hostile glyph builder read
  // the payload page, so the harnesses place it the same way.
  writeFile(path.join(buildDirectory, "level-payload.bin"), replayLevelPayloadPage);
  // M5a-S1: slot A and its restore run. The run IS the resident image's bytes
  // at the slot, so a restore can only ever put back what boot landed there.
  const slotAddress = labels.get("capital_slot_a");
  const slotEnd = labels.get("capital_slot_a_end");
  if (!Number.isInteger(slotAddress) || !Number.isInteger(slotEnd) ||
    slotAddress < broadsideRunAddress || slotEnd > broadsideRunAddress + broadsideRuntime.length ||
    (slotEnd - slotAddress) % 128 !== 0) {
    throw new Error("M5a-S1: slot A is not whole sectors inside the BROADSIDE runtime");
  }
  const capitalSlotImage = Buffer.from(broadsideRuntime.subarray(
    slotAddress - broadsideRunAddress, slotEnd - broadsideRunAddress));
  const l2CLabels = {PHASE_LO:"corridor_phase",PHASE_HI:"CORRIDOR_PHASE_HI",STATE:"CAPITAL_SECTOR_STATE",
    DIFFICULTY:"DIFFICULTY_SETTING",LIFECYCLE:"PLAYER_LIFECYCLE",PLAYER_Y:"player_y",STICK:"stick_value",
    TIMERS:"BROAD_TIMER",WORK_SLOT:"BROAD_WORK_SLOT",
    MODULES:"CAPITAL_HULL_SECTOR_MODULE_COUNT",ROWS:"CAPITAL_HULL_SECTOR_ROWS",BOTTOM:"PLAYER_Y_MAX",
    DRAIN:"CAPITAL_HULL_STATE_DRAIN",OPEN:"CAPITAL_HULL_STATE_OPEN",DYING:"PLAYER_DYING"};
  const l2Constants = {L2_GEOMETRY:LEVEL_GEOMETRY_ADDRESS,L2_EXTENSION:LEVEL_GEOMETRY_ADDRESS+256,
    L2_SPANS:LEVEL_GEOMETRY_ADDRESS+256+ISLAND_SPANS_OFFSET,
    L2_LOOKUP:LEVEL_GEOMETRY_ADDRESS+256+ISLAND_LOOKUP_OFFSET,
    L2_DESCRIPTORS:LEVEL_GEOMETRY_ADDRESS+256+ISLAND_DESCRIPTORS_OFFSET,L2_RECORD_BYTES:ISLAND_RECORD_BYTES,
    L2_PHASE_START:GEOMETRY_OFFSET.phaseStarts,L2_HULL_ROWS:GEOMETRY_OFFSET.hullRowsLo};
  const sectorAddress=/^#define STATE_SECTOR\s+U8_AT\(0x([0-9a-f]+)u\)/mi.exec(
    fs.readFileSync(path.join(rootDirectory,"src/c/director.c"),"utf8"));
  if(!sectorAddress) throw new Error("L2 C ABI cannot derive Director sector index");
  l2Constants.L2_SECTOR_INDEX=parseInt(sectorAddress[1],16);
  for(const [name,symbol] of Object.entries(l2CLabels)) {
    if(!Number.isInteger(labels.get(symbol))) throw new Error(`L2 C ABI missing ${symbol}`);
    l2Constants[`L2_${name}`]=labels.get(symbol);
  }
  const l2CHeader=Object.entries(l2Constants).map(([name,value])=>`#define ${name} 0x${value.toString(16)}u`).join("\n")+"\n"+
    `#define L2_NORMAL_RATES {${[...capitalHullsAsset.worldScrollRateBytes].map(v=>v*2).join(',')}}\n`+
    `#define L2_HALF_RATES {${[...capitalHullsAsset.worldScrollRateBytes].join(',')}}\n`;
  if(!Buffer.from([...capitalHullsAsset.worldScrollRateBytes].map(v=>v*2)).equals(capitalHullsAsset.hullScrollRateBytes))
    throw new Error("L2 requires the same numerator for world and capital hull clocks");
  writeFile(path.join(buildDirectory,"l2-abi.h"),Buffer.from(l2CHeader));
  const labelInclude = (map, names) => Buffer.from(names.map(name => {
    const address = map.get(name);
    if (!Number.isInteger(address)) throw new Error(`Overlay cross-link has no ${name}`);
    return `${name} = $${address.toString(16)}\n`;
  }).join(""));
  const weaponRolesPolicy = await runWasmTool("cc65", {
    "/project/weapon-roles.c": fs.readFileSync(path.join(rootDirectory, "src/c/weapon-roles.c")),
  }, ["--cpu", "6502", "-o", "/project/weapon-roles-policy.s", "/project/weapon-roles.c"],
  ["/project/weapon-roles-policy.s"]);
  const statsLightHitPin = 0xa3c5;
  const weaponRolesMain = new Map([...labels,
    ...parseViceLabels(directorModule.labels.toString()), ["stats_light_hit", statsLightHitPin]]);
  const weaponRolesModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src/hybrid/weapon-roles.s"),
    configPath: path.join(rootDirectory, "cfg/weapon-roles.cfg"),
    stem: "weapon-roles", includeDirectories: ["/cc65/asminc"],
    extraInputs: {
      "/cc65/asminc/longbranch.mac": fs.readFileSync(path.join(shareDir, "asminc/longbranch.mac")),
      "/project/build/weapon-roles-abi.inc": weaponRolesAbiInclude,
      "/project/build/weapon-roles-policy.inc": Buffer.from(
        weaponRolesPolicy.outputs["/project/weapon-roles-policy.s"].toString().replace(/^\s*\.importzp.*$/gmi, "")),
      "/project/build/weapon-roles-main.inc": labelInclude(weaponRolesMain, [
        "allocate_player_fighter_projectile_one", "queue_enemy_damage", "FIGHTER_PROJECTILE_ACTIVE",
        "ENEMY_ARCHETYPE", "light_hp", "WEAPON_ROLES_TIMER_LO", "WEAPON_ROLES_TIMER_HI",
        "update_shield_booster_hud", "HUD_BOOSTER_THREE_SEGMENT_MIN",
        "HUD_BOOSTER_FOUR_SEGMENT_MIN", "weapon_hud_two_segments", "weapon_hud_three_segments", "stats_light_hit",
        // Light smoothing R1: the quad shifter reads the installed pairs.
        "CHARSET", "dst_ptr", "_light_appearance_installed",
      ]),
      "/project/build/director-abi.inc": directorAbiInclude,
      "/project/build/l2-abi.inc": fs.readFileSync(path.join(rootDirectory, "src/hybrid/l2-abi.inc")),
      "/project/build/level-summary-abi.inc": fs.readFileSync(path.join(rootDirectory, "src/hybrid/level-summary-abi.inc")),
    },
  });
  const weaponRolesLabels = parseViceLabels(weaponRolesModule.labels.toString());
  const weaponRolesBytes = weaponRolesModule.raw.length;
  const bonusAddress = weaponRolesAddress + weaponRolesCapacity;
  const bonusCapacity = 156;
  const bonusPolicy = await runWasmTool("cc65", {
    "/project/asteroid-bonus.c": fs.readFileSync(path.join(rootDirectory, "src/c/asteroid-bonus.c")),
  }, ["--cpu", "6502", "-Oirs", "-o", "/project/asteroid-bonus-policy.s", "/project/asteroid-bonus.c"],
  ["/project/asteroid-bonus-policy.s"]);
  const bonusPolicyAsm = bonusPolicy.outputs["/project/asteroid-bonus-policy.s"].toString()
    .replace(/^\s*\.importzp.*$/gmi, "")
    .replace(/^\s*\.import\s+_bonus_(?:cursor|world_module|records)\s*$/gm, "");
  const bonusLabels = new Map([...weaponRolesMain, ...labels]);
  const bonusModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src/hybrid/asteroid-bonus.s"),
    configPath: path.join(rootDirectory, "cfg/asteroid-bonus.cfg"),
    stem: "asteroid-bonus", includeDirectories: ["/cc65/asminc"],
    extraInputs: {
      "/cc65/asminc/longbranch.mac": fs.readFileSync(path.join(shareDir, "asminc/longbranch.mac")),
      "/project/build/asteroid-bonus-abi.inc": asteroidBonusAbiInclude,
      "/project/build/asteroid-bonus-policy.inc": Buffer.from(bonusPolicyAsm),
      "/project/build/asteroid-bonus-main.inc": labelInclude(bonusLabels, [
        "_life_sector", "_sector_row_lo", "_sector_row_hi", "weapon_pickup_release",
        "integration_pickup_reveal_body", "add_score_bcd_low",
      ]),
      "/project/build/asteroid-bonus-data.inc": Buffer.from(
        `_bonus_records = ${LEVEL_BUFFER_ADDRESS + 0x700 + BONUS_PICKUP_OFFSET}\n` +
        `ASTEROID_BONUS_SUBTYPE = ${SECTOR_SUBTYPE.asteroid << 4}\n` +
        `ASTEROID_PICKUP_TOP = ${BONUS_PICKUP_TOP}\n` +
        ["x", "y", "type", "state"].map(field => `pickup_${field} = ${labels.get(`ENTITY_${field.toUpperCase()}`) + 1}\n`).join("")),
      "/project/build/director-abi.inc": directorAbiInclude,
      "/project/build/level-def.inc": levelDefInclude,
      "/project/build/life-capsule-layout.inc": fs.readFileSync(path.join(rootDirectory, "src/hybrid/life-capsule-layout.inc")),
    },
  });
  if (bonusModule.raw.length > bonusCapacity || bonusAddress + bonusCapacity > weaponRolesAddress + weaponRolesSectors * 128 ||
      labels.get("ENTITY_CORRIDOR_LEFT_HPOS") !== BONUS_PICKUP_MIN_HPOS ||
      labels.get("ENTITY_CORRIDOR_RIGHT_HPOS") - labels.get("WEAPON_PICKUP_WIDTH_HPOS") !== BONUS_PICKUP_MAX_HPOS) {
    throw new Error("M6 asteroid bonus exceeds its phase or corridor allocation");
  }
  for (const [ext, data] of [["bin", bonusModule.raw], ["map", bonusModule.map],
    ["lbl", bonusModule.labels], ["lst", bonusModule.listing], ["o", bonusModule.object]]) {
    writeFile(path.join(buildDirectory, `asteroid-bonus.${ext}`), data);
  }
  if (weaponRolesBytes > weaponRolesCapacity || weaponRolesAddress < starfieldRunAddress + starfieldRuntime.length ||
      weaponRolesAddress + weaponRolesSectors * 128 > campaignAddress ||
      weaponRolesSector !== m6BaseSector || weaponRolesSector + weaponRolesSectors > m6BaseSector + m6ReservedSectors ||
      m6BaseSector + m6ReservedSectors > 240) {
    throw new Error("M6 fighter extension exceeds its phase allocation");
  }
  for (const name of ["FIRE", "HEAVY_HIT", "LIGHT_HIT", "HUD_HIGH", "SHIELD_HUD", "LIGHT_QUAD"]) {
    if (weaponRolesAbi.get(`WEAPON_ROLES_${name}`) !== weaponRolesLabels.get(`weapon_roles_${name.toLowerCase()}`)) {
      throw new Error(`M6 weapon role vector moved: ${name}`);
    }
  }
  const weaponRolesDiskRun = {
    startSector: weaponRolesSector, sectors: weaponRolesSectors, destination: weaponRolesAddress,
    data: Buffer.concat([
      weaponRolesModule.raw, Buffer.alloc(weaponRolesCapacity - weaponRolesBytes),
      bonusModule.raw, Buffer.alloc(weaponRolesSectors * 128 - weaponRolesCapacity - bonusModule.raw.length),
    ]),
    file: "weapon-roles.bin",
  };
  const weaponRolesFold = guardFold(weaponRolesDiskRun.data);
  for (const [extension, bytes] of [["bin", weaponRolesDiskRun.data], ["map", weaponRolesModule.map],
    ["lbl", weaponRolesModule.labels], ["lst", weaponRolesModule.listing], ["o", weaponRolesModule.object]]) {
    writeFile(path.join(buildDirectory, `weapon-roles.${extension}`), bytes);
  }
  const weaponRolesReaderPins = new Map([
    ["sector_reader_read_sectors", 0xa1b1], ["sr_dst", 0xa0], ["sr_sector_lo", 0xbc06],
    ["sr_sector_hi", 0xbc07], ["sr_sectors_left", 0xbc08],
  ]);
  const weaponRolesLoadInclude = Buffer.concat([
    labelInclude(weaponRolesReaderPins, [...weaponRolesReaderPins.keys()]),
    Buffer.from(`WEAPON_ROLES_EXPECTED_FOLD = ${(weaponRolesFold.hi << 8) | weaponRolesFold.lo}\n`),
  ]);
  const l2Compiled = await runWasmTool("cc65", {
    "/project/l2.c": fs.readFileSync(path.join(rootDirectory,"src/c/l2.c")),
    "/project/l2-abi.h": Buffer.from(l2CHeader),
  }, ["--cpu","6502","-Oirs","-o","/project/l2-generated.s","/project/l2.c"], ["/project/l2-generated.s"]);
  let l2Generated=l2Compiled.outputs["/project/l2-generated.s"].toString().replace(/^\s*\.importzp.*$/gmi, "").replace(/^\s*\.import\s+_l2_rate\s*$/gmi, "");
  l2Generated = l2Generated.replace(/(\.proc\s+_l2_warning_set_timer:)/, (_, proc) => `
; Cold fighter extension read in the existing warning alignment pad.
l2_roles_read:
    jsr sector_reader_read_sectors
    bcs @failed
    jmp l2_roles_fold
@failed:
    rts
.align $100
${proc}`);
  const warningBody=/\.proc\s+_l2_warning_set_timer:[\s\S]*?\.endproc/.exec(l2Generated)?.[0];
  const warningJumps=[...(warningBody??'').matchAll(/^\s*jmp[ \t]+([A-Za-z_]\w*)/gmi)].map(m=>m[1]);
  if(!warningBody || /^\s*(?:ldx|tax|tsx|inx|dex|jsr)\b/mi.test(warningBody) ||
    warningJumps.some(target=>!new RegExp(`^${target}:`,'m').test(warningBody)))
    throw new Error("L2 warning codegen must preserve X without callee assumptions");
  writeFile(path.join(buildDirectory,"l2-generated.s"),Buffer.from(l2Generated));
  if (/\(sp\)|\b(?:sreg|regsave|regbank|tmp[1-4]|ptr[1-4])\b|\b(?:jsr|jmp)\s+(?:push|pop|incsp|decsp|tos|addysp|subysp)/mi.test(l2Generated))
    throw new Error("L2 C requires software-stack/helper state");
  writeFile(path.join(buildDirectory,"l2-generated.s"),Buffer.from(l2Generated));
  if(labels.get("game_state")!==0x9a)throw new Error("Content phase guard pin moved");
  const contentModule = {raw:directorModule.contentRaw, labels:directorModule.labels,
    map:directorModule.map, listing:Buffer.concat([directorModule.abiListing,directorModule.listing,directorModule.lifecycleListing])};
  for (const [ext,data] of [["bin",contentModule.raw],["map",contentModule.map],["lbl",contentModule.labels],["lst",contentModule.listing]])
    writeFile(path.join(buildDirectory,`content-module.${ext}`),data);
  const l2MainNames=["game_state","player_island_mask","CHARSET","PLAYER_VISIBLE_WIDTH_HPOS","profile_after_player","corridor_phase","HULL_DRAW_ROW_LO","CORRIDOR_PHASE_HI","draw_hull_row","DIFFICULTY_SETTING","CAPITAL_SECTOR_STATE","player_x","player_y","visible_hull_sector_row","apply_broadside_player_damage","dst_ptr","PREPARED_HULL_ROW","GAMEPLAY_DIVIDER_SCREEN","integration_update_enemy","allied_collision_boundaries",
    "BROADSIDE_SCREEN_TOP","PLAYER_COLLISION_LAST_ROW","PLAYER_COLLISION_WIDTH","CAPITAL_HULL_GLYPH_BASE",
    "CAPITAL_HULL_ENEMY_SURFACE_BASE","CAPITAL_HULL_SECTOR_MODULE_COUNT","CORRIDOR_LEFT_HPOS","CORRIDOR_RIGHT_HPOS"];
  const l2MainInclude=l2MainNames.map(name=>{
    const address=labels.get(name);if(!Number.isInteger(address))throw new Error(`L2 main ABI missing ${name}`);
    return `${name} = $${address.toString(16)}`;
  }).join("\n")+"\n"+`L2_LOOKUP = $${l2Constants.L2_LOOKUP.toString(16)}\n`+
    `CONTENT_EXPECTED_FOLD = ${(guardFold(contentModule.raw).hi<<8)|guardFold(contentModule.raw).lo}\n`+
    `CONTENT_GUARD_COMPARE = ${parseViceLabels(lightKernelModule.labels.toString()).get("guard_compare")}\n`;
  const l2RecipesInclude="    .byte "+[...islandRecipeBytes()].join(",")+"\n";
  writeFile(path.join(buildDirectory,"l2-main.inc"),Buffer.from(l2MainInclude));
  writeFile(path.join(buildDirectory,"l2-recipes.inc"),Buffer.from(l2RecipesInclude));
  const linkL2 = (fold) => buildResidentModule({
    sourcePath: path.join(rootDirectory, "src/hybrid/l2.s"),
    configPath: path.join(rootDirectory, "cfg/l2.cfg"), stem: "l2", includeDirectories:["/cc65/asminc"],
    extraInputs: { "/project/build/l2-abi.inc": fs.readFileSync(path.join(rootDirectory,"src/hybrid/l2-abi.inc")),
      "/project/build/asteroid-bonus-abi.inc": asteroidBonusAbiInclude,
      "/project/build/repair-dock-abi.inc": dockAbiInclude,
      "/project/build/repair-dock-load.inc": Buffer.from(
        `DOCK_DATA = ${dockData}\nDOCK_EXPECTED_FOLD = ${fold}\n`),
      "/project/build/director-abi.inc": directorAbiInclude,
      "/project/build/l2-c.inc": Buffer.from(l2Generated),
      "/project/build/weapon-roles-abi.inc": weaponRolesAbiInclude,
      "/project/build/weapon-roles-load.inc": weaponRolesLoadInclude,
      "/project/build/m3-l2.bin": directorModule.m3L2Raw,
      "/project/build/l2-main.inc": Buffer.from(l2MainInclude),
      "/project/build/l2-recipes.inc": Buffer.from(l2RecipesInclude),
      "/cc65/asminc/longbranch.mac": fs.readFileSync(path.join(shareDir,"asminc/longbranch.mac")) },
  });
  const initialL2 = await linkL2(0);
  const initialL2Labels = parseViceLabels(initialL2.labels.toString());
  const capitalContactVector = lightKernelAddress + LIGHT_KERNEL_VECTORS.length * 3 +
    CAPITAL_VECTORS.findIndex(([name]) => name === "CAPITAL_VECTOR_HULL_CONTACT") * 3;
  if (capitalContactVector + 2 !== 0x3663 || labels.get("handle_player_hull_contact") !== 0x757a ||
      dockAddress !== 0x5200 || dockAddress + dockSectors * 128 !== 0x5400 ||
      dockSector !== weaponRolesSector + weaponRolesSectors ||
      dockSector + dockSectors > m6BaseSector + m6ReservedSectors ||
      BONUS_PICKUP_OFFSET + BONUS_PICKUP_BYTES !== DOCK_OFFSET ||
      ISLAND_REPLACEMENT_OFFSET + ISLAND_RECIPE_BYTES > ISLAND_LOOKUP_OFFSET) {
    throw new Error("M6 repair dock exceeds its phase, level data or disk allocation");
  }
  const dockSymbols = new Map([...labels, ...initialL2Labels, ["DOCK_DATA", dockData],
    ["DOCK_RECIPE", dockRecipe], ["DIRECTOR_SECTOR", l2Constants.L2_SECTOR_INDEX],
    ["L2_SPACE", 0x191c], ["CAPITAL_VECTOR_HULL_CONTACT", capitalContactVector]]);
  const dockCNames = ["DOCK_DATA", "DIRECTOR_SECTOR", "BROAD_PLAYER_HEALTH",
    "PLAYER_HEALTH_UNITS", "PLAYER_LIFECYCLE", "player_x"];
  const dockCompiled = await runWasmTool("cc65", {
    "/project/repair-dock.c": fs.readFileSync(path.join(rootDirectory, "src/c/repair-dock.c")),
    "/project/repair-dock.h": Buffer.from(dockCNames.map(name =>
      `#define ${name} ${dockSymbols.get(name)}u\n`).join("")),
  }, ["--cpu", "6502", "-Oirs", "-o", "/project/repair-dock-c.s", "/project/repair-dock.c"],
  ["/project/repair-dock-c.s"]);
  const dockModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src/hybrid/repair-dock.s"),
    configPath: path.join(rootDirectory, "cfg/repair-dock.cfg"),
    stem: "repair-dock", includeDirectories: ["/cc65/asminc"],
    extraInputs: {
      "/cc65/asminc/longbranch.mac": fs.readFileSync(path.join(shareDir, "asminc/longbranch.mac")),
      "/project/build/repair-dock-c.inc": Buffer.from(
        dockCompiled.outputs["/project/repair-dock-c.s"].toString().replace(/^\s*\.importzp.*$/gmi, "")),
      "/project/build/repair-dock-abi.inc": dockAbiInclude,
      "/project/build/repair-dock-main.inc": labelInclude(dockSymbols, [
        ...dockCNames, "DOCK_RECIPE", "l2_recipes", "l2_enter_call", "L2_SPACE",
        "l2_draw_call", "l2_dock_boundary", "_l2_c_enter", "l2_space",
        "CAPITAL_VECTOR_HULL_CONTACT", "handle_player_hull_contact", "player_y",
        "PLAYER_COLLISION_LAST_ROW", "update_hud_status", "BROADSIDE_SCREEN_TOP",
        "visible_hull_sector_row", "l2_original_row", "corridor_phase", "CORRIDOR_PHASE_HI",
        "dst_ptr", "CH_SPACE", "CAPITAL_HULL_ALLIED_ENGINE_CODE", "CAPITAL_HULL_GLYPH_BASE", "HULL_DRAW_ROW_LO",
        "HULL_DRAW_ROW_HI", "PLAYER_X_MIN", "allied_collision_boundaries",
      ]),
    },
  });
  if (dockModule.raw.length > dockAbi.get("DOCK_BUDGET")) throw new Error("M6 repair dock byte gate failed");
  const dockDiskRun = {
    startSector: dockSector, sectors: dockSectors, destination: dockAddress,
    data: Buffer.concat([dockModule.raw, Buffer.alloc(dockSectors * 128 - dockModule.raw.length)]),
    file: "repair-dock.bin",
  };
  const dockFold = guardFold(dockDiskRun.data);
  for (const [extension, data] of [["bin", dockDiskRun.data], ["map", dockModule.map],
    ["lbl", dockModule.labels], ["lst", dockModule.listing], ["o", dockModule.object]]) {
    writeFile(path.join(buildDirectory, `repair-dock.${extension}`), data);
  }
  const l2Module = await linkL2((dockFold.hi << 8) | dockFold.lo);
  for (const [extension, data] of [["bin",l2Module.raw],["map",l2Module.map],
    ["lbl",l2Module.labels],["lst",l2Module.listing]]) writeFile(path.join(buildDirectory,`l2.${extension}`),data);
  const l2Labels = parseViceLabels(l2Module.labels.toString());
  if (!l2Module.labels.equals(initialL2.labels)) throw new Error("Repair dock fold moved linked L2 labels");
  const l2Used = l2Labels.get("l2_end") - 0x1900;
  // VS65-246 (item 2): main's capital_lookup_prebuild calls l2_c_enter's
  // lookup half and patches its first opcode (LDA #CLEAR_STRIPE, then STA
  // _l2_i) to an RTS: both must be where main's L2_C_ENTER_LOOKUP says.
  {
    const lookupHalf = labels.get("L2_C_ENTER_LOOKUP");
    const at = lookupHalf - 0x1900;
    const raw = l2Module.raw;
    const l2i = l2Labels.get("_l2_i");
    if (lookupHalf !== l2Labels.get("_l2_c_enter") + 27 || raw[at] !== 0xa9 || raw[at + 1] !== 0x1e ||
        raw[at + 2] !== 0x8d || (raw[at + 3] | (raw[at + 4] << 8)) !== l2i) {
      throw new Error("VS65-246: L2_C_ENTER_LOOKUP no longer names l2_c_enter's lookup half " +
        `(LDA #CLEAR_STRIPE; STA _l2_i at _l2_c_enter + 27): set it in src/main.s`);
    }
  }
  for(const [name,pin] of [["profile_after_player",0x5eef],["integration_update_enemy",0x3114],["pin_sector_reader_blank",0xa03d]]) {
    const actual=labels.get(name) ?? (name==="pin_sector_reader_blank"?0xa03d:undefined);
    if(actual!==pin) throw new Error(`L2 lifetime cross-link ${name} moved`);
  }
  const lifetimeLabels=parseViceLabels(directorModule.labels.toString());
  if(lifetimeLabels.get("l2_disarm")!==0x8656 || lifetimeLabels.get("l2_cached_rate")!==0x86b4)
    throw new Error("L2 resident lifetime pins moved");
  if(lifetimeLabels.get("l2_load_guard")!==0x866c || lifetimeLabels.get("l2_valid")!==0x86b3)
    throw new Error("L2 validity/load guard pins moved");
  // Owner decision §BY, 2026-10-26: island contact correctness may use the
  // full L2 contents budget below the untouched 256-byte post-1.0 reserve.
  if (!Number.isInteger(l2Used) || l2Used > 1536) throw new Error(`L2 first contents ${l2Used} B exceed approved 1536 B (reserve boundary) STOP`);
  const overlayRuns = [{
    index: 0,
    name: "capital-slot-a",
    startSector: overlayBaseSector,
    sectors: capitalSlotImage.length / 128,
    destination: slotAddress,
    data: capitalSlotImage,
    file: "overlay-capital-slot-a.bin",
  }, {
    index: OVERLAY_MENU,
    name: "menu-data",
    startSector: 796,
    sectors: menuSectors,
    destination: menuOverlayAddress,
    data: Buffer.concat([menuOverlayRuntime, Buffer.alloc(menuSectors * 128 - menuOverlayRuntime.length)]),
    file: "menu-overlay.bin",
  }, {
    index: OVERLAY_L2, name: "fighter-capital-l2", startSector: 251,
    sectors: 14, destination: 0x1900, data: l2Module.raw, file: "l2.bin",
  }, {index:OVERLAY_CONTENT,name:"content-module",startSector:265,
    sectors:15,destination:0x1180,data:contentModule.raw,file:"content-module.bin"}];
  for (const run of overlayRuns) {
    writeFile(path.join(buildDirectory, run.file), run.data);
    if (run.startSector + run.sectors - 1 > diskLayout.atrSectors) {
      throw new Error(`M5a-S1 overlay run ${run.name} runs past the disk`);
    }
    for (const level of levelRuns) {
      if (run.startSector < level.startSector + levelBufferSectors &&
        level.startSector < run.startSector + run.sectors) {
        throw new Error(`M5a-S1 overlay run ${run.name} overlaps level ${level.id}'s reservation`);
      }
    }
  }
  const capitalVectorImage = CAPITAL_VECTORS.map(([constant, target], index) => ({
    constant, target, address: labels.get(target),
    windowAddress: lightKernelAddress + LIGHT_KERNEL_VECTORS.length * 3 + index * 3,
  }));
  capitalVectorImage.forEach(({ windowAddress, address, constant }) => {
    const offset = windowAddress - lightKernelAddress;
    if (lightKernelModule.raw[offset] !== 0x4c ||
      lightKernelModule.raw.readUInt16LE(offset + 1) !== address) {
      throw new Error(`M5a-S1: the window's ${constant} is not jmp $${address.toString(16)}`);
    }
  });
  {
    // audit-hardening: the restore's image (now in this link) is the table.
    const image = parseViceLabels(lightKernelModule.labels.toString("utf8")).get("capital_vector_image");
    const table = capitalVectorImage[0].windowAddress - lightKernelAddress;
    const bytes = CAPITAL_VECTORS.length * 3;
    if (!Number.isInteger(image) || !lightKernelModule.raw.subarray(image - lightKernelAddress,
      image - lightKernelAddress + bytes).equals(lightKernelModule.raw.subarray(table, table + bytes))) {
      throw new Error("audit-hardening: the capital vector image is not the window's table");
    }
  }
  // M5a-S2: the summary's art runs, one per region, from assets. They are
  // placed before the reader links so the directory can name region 1's run.
  const summaryArtSource = path.join(rootDirectory, "assets", "graphics", "level-summary.json");
  const summaryArtRuns = buildSummaryArtRuns({
    definition: loadSummaryArtDefinition(summaryArtSource),
    hullAsset: JSON.parse(fs.readFileSync(capitalHullsDefinitionPath, "utf8")),
  }).map((run, index) => ({
    ...run,
    startSector: summaryArtBaseSector + index * SUMMARY_ART_SECTORS,
    sectors: SUMMARY_ART_SECTORS,
    file: `level-summary-art-${run.region}.bin`,
  }));
  if (summaryArtRuns.some(run => (run.startSector >> 8) !== (summaryArtBaseSector >> 8))) {
    throw new Error("Summary art starts must share a sector high byte");
  }
  // The summary module links after the reader (it calls the reader), but the
  // reader's directory names the module's sector count: the reader links once
  // with the region's full 14 sectors, the module links, and the reader is
  // relinked with the real count - one data byte, which moves no label (checked).
  // audit-hardening (AUD-01): the identity sector lands in the record's
  // read-back buffer, which the read-back after the PUT reuses.
  const saveVerifyBuffer = (() => {
    const match = /^SAVE_VERIFY_BUFFER\s*=\s*\$([0-9A-Fa-f]+)/m.exec(fs.readFileSync(
      path.join(rootDirectory, "src", "hybrid", "level-summary-abi.inc"), "utf8"));
    if (!match) throw new Error("audit-hardening: level-summary-abi.inc has no SAVE_VERIFY_BUFFER");
    return Number.parseInt(match[1], 16);
  })();
  const campaignPolicy = await runWasmTool("cc65", {
    "/project/campaign.c": fs.readFileSync(path.join(rootDirectory, "src/c/campaign.c")),
    "/cc65/include/stdint.h": fs.readFileSync(path.join(shareDir, "include/stdint.h")),
  }, ["--cpu", "6502", "-Oirs", "-I", "/cc65/include",
    "-D", `CAMPAIGN_LEVEL_COUNT=${campaignLevels.length}`,
    "-D", `CAMPAIGN_DEBUG_TERMINAL=${Number(levelDebugId !== null)}`,
    "-o", "/project/campaign-policy.s", "/project/campaign.c"], ["/project/campaign-policy.s"]);
  for (const [name, address] of Object.entries({
    PLAYER_LIVES: 0x4eab, score_bcd_lo: 0x8d, score_bcd_hi: 0x8e, score_bcd_top: BOSS_LANCE_ZP_ADDRESS + BOSS_LANCE_ZP_BYTES,
    BOOST_STATE: 0x8016, BOOST_TIMER_LO: 0x8032, BOOST_TIMER_HI: 0x802e,
  })) {
    if (labels.get(name) !== address) throw new Error(`Campaign policy ABI moved: ${name}`);
  }
  const campaignMainNames = [
    "PLAYER_LIVES", "init_screen", "backup_weapon_booster_hud", "restore_weapon_booster_hud",
    "update_shield_player_fighter_colors", "BOOST_STATE", "SHIELD_STATE",
    "HUD_BOOSTER_BACKING", "HUD_BOOSTER_CELLS",
    "score_bcd_lo", "score_bcd_hi", "score_bcd_top",
    // M4-B initials: placement, the GAME OVER input and the TOP SCORES editor.
    "stick_value", "handle_top_scores_input", "enter_top_scores", "game_state",
    "draw_top_score_rows", "wait_frame_start", "clear_pmg",
    "insert_top_score", "quit_gameplay_to_menu", "shift_top_score",
    "TOP_SCORE_TABLE_LO", "TOP_SCORE_TABLE_HI", "TOP_SCORE_TABLE_TOP",
    "frontend_loop", "enter_game_over",
  ];
  const campaignModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src/hybrid/campaign.s"),
    configPath: path.join(rootDirectory, "cfg/campaign.cfg"),
    stem: "campaign",
    includeDirectories: ["/cc65/asminc"],
    extraInputs: {
      "/cc65/asminc/longbranch.mac": fs.readFileSync(path.join(shareDir, "asminc/longbranch.mac")),
      "/project/build/campaign-policy.inc": Buffer.from(campaignPolicy.outputs["/project/campaign-policy.s"]
        .toString().replace(/^\s*\.importzp.*$/gmi, "").replace(/^\s*\.include.*$/gmi, "")),
      "/project/build/campaign-main-abi.inc": labelInclude(labels, campaignMainNames),
      "/project/build/campaign-abi.inc": campaignAbiInclude,
      "/project/build/campaign-layout.inc": campaignLayoutInclude,
      "/project/build/level-summary-abi.inc": fs.readFileSync(path.join(rootDirectory, "src/hybrid/level-summary-abi.inc")),
    },
  });
  const campaignLabels = parseViceLabels(campaignModule.labels.toString());
  const campaignModuleBytes = campaignLabels.get("__CAMPAIGN_STATE_RUN__") +
    campaignLabels.get("__CAMPAIGN_STATE_SIZE__") - campaignAddress;
  if (campaignModuleBytes > campaignNamesAddress - campaignAddress ||
      campaignNamesAddress + campaignNamesBytes !== campaignAddress + campaignLoadSectors * 128 ||
      campaignLoadSectors * 128 > campaignCapacityBytes ||
      campaignAddress < starfieldRunAddress + starfieldRuntime.length) {
    throw new Error(`Campaign overlay uses ${campaignModuleBytes} B; cannot land below its letter table in ${campaignLoadSectors} sectors`);
  }
  if (labels.get("TOP_SCORE_TABLE_TOP") < campaignAddress + campaignLoadSectors * 128 ||
      labels.get("TOP_SCORE_TABLE_TOP_END") > labels.get("HUD_BOOSTER_BACKING")) {
    throw new Error("Top Scores fifth-digit column overlaps the campaign overlay or BOOST backing");
  }
  const campaignDiskRun = {
    startSector: campaignSector, sectors: campaignLoadSectors, destination: campaignAddress,
    data: Buffer.concat([campaignModule.raw,
      Buffer.alloc(campaignLoadSectors * 128 - campaignModule.raw.length)]),
  };
  const campaignFold = guardFold(campaignDiskRun.data);
  const campaignLabelsInclude = Buffer.concat([
    labelInclude(campaignLabels, ["campaign_start", "campaign_end", "campaign_final_records",
      "_campaign_next", "_campaign_score_lo", "_campaign_score_hi", "_campaign_score_top", "_campaign_deaths"]),
    Buffer.from(`CAMPAIGN_EXPECTED_FOLD = ${(campaignFold.hi << 8) | campaignFold.lo}
`),
  ]);
  writeFile(path.join(buildDirectory, "campaign.bin"), campaignDiskRun.data);
  writeFile(path.join(buildDirectory, "campaign.map"), campaignModule.map);
  writeFile(path.join(buildDirectory, "campaign.o"), campaignModule.object);
  writeFile(path.join(buildDirectory, "campaign.lst"), campaignModule.listing);
  writeFile(path.join(buildDirectory, "campaign.lbl"), campaignModule.labels);
  const summaryDirectoryEntries = (codeSectors, bossCodeSectors = bossCodeMaxSectors) => [
    { index: OVERLAY_CAMPAIGN, ...campaignDiskRun },
    { index: OVERLAY_IDENTITY, startSector: identitySectorNumber, sectors: 1,
      destination: saveVerifyBuffer },
    { index: OVERLAY_SUMMARY_ART, startSector: summaryArtRuns[0].startSector,
      sectors: SUMMARY_ART_SECTORS, destination: summaryStagingAddress },
    { index: OVERLAY_SAVE_RECORD, startSector: saveRecordSector, sectors: 1,
      destination: summaryStagingAddress },
    { index: OVERLAY_SUMMARY_CODE, startSector: summaryCodeSector,
      sectors: codeSectors, destination: summaryModuleAddress },
    // M5b-S3: the boss code into slot A, and each region's theme run - the
    // two runs the window's boss entry reads by index. M5b-S4a-i (Q-B8): the
    // boss code's count is the linked code's, set once the boss has linked.
    { index: OVERLAY_BOSS_CODE, startSector: bossCodeSector, sectors: bossCodeSectors,
      destination: slotAddress },
    ...bossRegions.map((region, index) => ({
      index: OVERLAY_BOSS_REGION + index,
      startSector: bossRegionBaseSector + index * BOSS_REGION_SECTORS + BOSS_REGION_RUN_OFFSETS.theme,
      sectors: BOSS_THEME_SECTORS, destination: BOSS_STAGING_ADDRESS,
    })),
  ];
  const renderDirectory = (codeSectors, bossCodeSectors) => renderOverlayDirectoryInclude({
    runs: overlayRuns, slotAddress, slotBytes: capitalSlotImage.length,
    vectorImage: capitalVectorImage, entries: summaryDirectoryEntries(codeSectors, bossCodeSectors),
  });
  let overlayDirectoryInclude = renderDirectory(summaryCodeMaxSectors);
  const levelSummaryAbiInclude = fs.readFileSync(
    path.join(rootDirectory, "src", "hybrid", "level-summary-abi.inc"));
  const lightKernelLabels = parseViceLabels(lightKernelModule.labels.toString("utf8"));
  const lightKernelLabelsInclude = [
    "; Generated by scripts/build.mjs for M5a-S2 - do not edit.",
    "; The Light kernel's entries the sector reader's stat hooks continue into,",
    "; and (audit-hardening) the disk guard's that its reads call.",
    ...["light_publish", "guard_begin", "guard_fold", "guard_check", "guard_check_inline", "guard_entry", "guard_compare", "capital_vector_image"].map((name) => {
      const address = lightKernelLabels.get(name);
      if (!Number.isInteger(address)) throw new Error(`M5a-S2: the Light kernel has no ${name}`);
      return `${name} = $${address.toString(16).toUpperCase()}`;
    }),
    `L2_EXPECTED_FOLD = ${(guardFold(l2Module.raw).hi << 8) | guardFold(l2Module.raw).lo}`,
    `L2_CONTENT_FOLD = ${l2Labels.get("l2_content_fold")}`,
    `GUARD_ENTRIES = ${OVERLAY_DIRECTORY.length}`,
    `GUARD_RECORD_ENTRY = ${OVERLAY_SAVE_RECORD}`,
    "",
  ].join("\n");

  const linkSectorReader = () => buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "hybrid", "sector-reader.s"),
    configPath: path.join(rootDirectory, "cfg", "sector-reader.cfg"),
    stem: "sector-reader",
    // Debug route (plan §7): the only difference the reader sees is WHICH
    // level id START GAME asks for.
    defines: levelDebugId === null && campaignStartId === null ? [] :
      [`LEVEL_DEBUG_ID=${campaignStartId ?? levelRunId}`],
    extraInputs: {
      "/project/build/level-directory.inc": Buffer.from(levelDirectoryInclude),
      "/project/build/campaign-abi.inc": campaignAbiInclude,
      "/project/build/campaign-labels.inc": campaignLabelsInclude,
      "/project/build/main-abi.inc": Buffer.from(sectorReaderMainAbiInclude),
      "/project/build/director-abi.inc": directorAbiInclude,
      "/project/build/overlay-directory.inc": Buffer.from(overlayDirectoryInclude),
      "/project/build/level-summary-abi.inc": levelSummaryAbiInclude,
      "/project/build/light-kernel-labels.inc": Buffer.from(lightKernelLabelsInclude),
      "/project/build/life-capsule-layout.inc": fs.readFileSync(path.join(rootDirectory,"src/hybrid/life-capsule-layout.inc")),
      "/project/build/fighter-weapons.inc": fighterWeaponsInclude,
      "/project/build/capital-hulls.inc": capitalHullsInclude,
      "/project/build/gameplay-music-abi.inc": Buffer.from(gameplayMusicAbiInclude),
    },
  });
  let sectorReaderModule = await linkSectorReader();
  let sectorReaderLabels = parseViceLabels(sectorReaderModule.labels.toString("utf8"));
  for (const [name, address] of weaponRolesReaderPins) {
    if (sectorReaderLabels.get(name) !== address) throw new Error(`Weapon roles reader pin moved: ${name}`);
  }
  if (sectorReaderLabels.get("stats_light_hit") !== statsLightHitPin) throw new Error("Weapon roles Light hit stat pin moved");
  if (l2Labels.get("_l2_warning_set_timer") !== 0x1d00 || l2Labels.get("l2_contact") !== 0x19cc) {
    throw new Error("Weapon roles cold loader moved an L2 entry");
  }
  for(const [name,pin] of [["sector_reader_blank",0xa03d], ["sector_reader_read_run_inline",0xa11e],
    ["sector_reader_report_bad_image",0xa218], ["sector_reader_failure_screen",0xa0d0]]) {
    if(sectorReaderLabels.get(name)!==pin) throw new Error(`L2 cold cross-link ${name} moved`);
  }
  if (sectorReaderLabels.get("sector_reader_l2_guard") !== 0xa5e0 ||
      sectorReaderLabels.get("sector_reader_campaign_guard") !== 0xa5e7 ||
      lifetimeLabels.get("campaign_load_guard") !== 0x8696 ||
      lightKernelModule.raw[lightKernelLabels.get("guard_check")-lightKernelAddress] !== 0x4c ||
      lightKernelModule.raw.readUInt16LE(lightKernelLabels.get("guard_check")-lightKernelAddress+1) !== 0x867d ||
      lifetimeLabels.get("l2_checksum_dispatch") !== 0x867d ||
      lightKernelLabels.get("guard_entry") !== 0x39d7 ||
      lightKernelLabels.get("guard_check_inline") !== 0x3996 ||
      parseViceLabels(l2Module.labels.toString()).get("l2_content_fold") !== 0x1e03) {
    throw new Error("L2 cold checksum cross-link does not reach the reader extension");
  }
  if (sectorReaderLabels.get("SAVE_RECORD_SECTOR") !== saveRecordSector) {
    throw new Error("M5a-S2: the reader's SAVE_RECORD_SECTOR is not the directory's record sector");
  }

  // M5a-S2: the $0500 summary module, its own link after the reader.
  if (linkedPayload[labels.get("render_frontend_data") - loadAddress] !== 0x20 ||
    linkedPayload.readUInt16LE(labels.get("render_frontend_data") - loadAddress + 1) !==
      labels.get("clear_screen")) {
    throw new Error("M5a-S2: render_frontend_data no longer starts `jsr clear_screen`; " +
      "the summary's record entry at +3 would draw from the wrong place");
  }
  const summaryMainAbiInclude = SUMMARY_MAIN_SYMBOLS.map(([name, note]) => {
    const address = labels.get(name);
    if (!Number.isInteger(address)) throw new Error(`M5a-S2: main has no ${name}`);
    return `${name.padEnd(28)} = $${address.toString(16).toUpperCase().padStart(4, "0")}   ; ${note}`;
  }).join("\n") + "\n";
  writeFile(path.join(buildDirectory, "summary-main-abi.inc"), summaryMainAbiInclude);
  const summaryReaderAbiInclude = [
    `OVERLAY_L2 = ${OVERLAY_L2}`,
    "L2_INIT = $1900",
    ...SUMMARY_READER_SYMBOLS.map((name) => {
      const address = sectorReaderLabels.get(name);
      if (!Number.isInteger(address)) throw new Error(`M5a-S2: the reader has no ${name}`);
      return `${name.padEnd(36)} = $${address.toString(16).toUpperCase().padStart(4, "0")}`;
    }),
    `OVERLAY_SUMMARY_ART = ${OVERLAY_SUMMARY_ART}`,
    `OVERLAY_SAVE_RECORD = ${OVERLAY_SAVE_RECORD}`,
    // audit-hardening: the disk guard's entries and identity the summary uses.
    `OVERLAY_IDENTITY = ${OVERLAY_IDENTITY}`,
    `GUARD_IDENTITY_BYTES = ${diskIdentity.length}`,
    ...["guard_reset", "guard_compare", "guard_identity"].map((name) => {
      const address = lightKernelLabels.get(name);
      if (!Number.isInteger(address)) throw new Error(`audit-hardening: the Light kernel has no ${name}`);
      return `${name.padEnd(36)} = $${address.toString(16).toUpperCase().padStart(4, "0")}`;
    }),
    "",
  ].join("\n");
  writeFile(path.join(buildDirectory, "summary-reader-abi.inc"), summaryReaderAbiInclude);
  // VS65-157 (overlays v2 P1): the region run's loader, one link per region
  // with that region's number and run fold, into the 152-B tail of the
  // region's art run (src/hybrid/summary-region.s). It names the reader's and
  // the guard's routines as linked; the art run's own fold, below, then
  // covers it, so the summary's art check vouches for the loader.
  const summaryRegionImports = [
    "; Generated by scripts/build.mjs (VS65-157) - do not edit.",
    ...[["sector_reader_read_sectors", sectorReaderLabels], ["sr_sector_lo", sectorReaderLabels],
      ["sr_sector_hi", sectorReaderLabels], ["sr_sectors_left", sectorReaderLabels],
      ["sr_dst", sectorReaderLabels], ["guard_reset", lightKernelLabels],
      ["guard_compare", lightKernelLabels]].map(([name, link]) => {
      const address = link.get(name);
      if (!Number.isInteger(address)) throw new Error(`VS65-157: the region loader's ${name} is not linked`);
      return `${name} = $${address.toString(16).toUpperCase().padStart(address < 0x100 ? 2 : 4, "0")}`;
    }),
    "L2_INIT = $1900",
    // VS65-166 (overlays v2 P2): the undo list's replay and the guarded veneer
    // through which the loader asks the run to install its hooks.
    ...[["region_hooks_restore", labels], ["region_run_call", directorLabels]].map(([name, link]) => {
      const address = link.get(name);
      if (!Number.isInteger(address)) throw new Error(`VS65-166: the region loader's ${name} is not linked`);
      return `${name} = $${address.toString(16).toUpperCase().padStart(4, "0")}`;
    }),
    "",
  ].join("\n");
  if (parseViceLabels(l2Module.labels.toString("utf8")).get("l2_start") !== 0x1900) {
    throw new Error("VS65-157: L2_INIT is not $1900");
  }
  writeFile(path.join(buildDirectory, "summary-region-imports.inc"), summaryRegionImports);
  const summaryArtTailOffset = 744;
  // VS65-174 (T2): each region's loader names its three levels' runs - the
  // first sector and the expected fold of each - and picks one by the level
  // image's id.
  const summaryRegionLoaders = [];
  for (let region = 1; region <= behaviourRunCount / behaviourRunLevelsPerRegion; region += 1) {
    const levelRunsOfRegion = behaviourRuns.filter((run) => run.region === region);
    if (levelRunsOfRegion.length !== behaviourRunLevelsPerRegion ||
      levelRunsOfRegion.some((run, row) => run.level !== (region - 1) * behaviourRunLevelsPerRegion + row + 1) ||
      levelRunsOfRegion.some((run) => run.sectors !== REGION_RUN_SECTORS)) {
      throw new Error(`VS65-174: region ${region}'s loader does not name its three level runs in order`);
    }
    const loader = await buildResidentModule({
      sourcePath: path.join(rootDirectory, "src", "hybrid", "summary-region.s"),
      configPath: path.join(rootDirectory, "cfg", "summary-region.cfg"),
      stem: `summary-region-${region}`,
      defines: [`REGION_RUN_REGION=${region}`, `REGION_RUN_LENGTH=${REGION_RUN_SECTORS}`,
        ...levelRunsOfRegion.flatMap((run, row) => [`REGION_RUN_START_${row}=${run.startSector}`,
          `REGION_RUN_FOLD_${row}=${(run.fold.hi << 8) | run.fold.lo}`])],
      extraInputs: {
        "/project/build/region-run-abi.inc": regionRunAbiSource,
        "/project/build/summary-region-imports.inc": Buffer.from(summaryRegionImports),
      },
    });
    const art = summaryArtRuns[region - 1];
    if (art === undefined || art.region !== region || art.data.length !== SUMMARY_ART_SECTORS * 128 ||
      art.usedBytes > summaryArtTailOffset || summaryStagingAddress + summaryArtTailOffset !== 0x7af8 ||
      art.data.subarray(summaryArtTailOffset).some((byte) => byte !== 0) ||
      loader.raw.length > art.data.length - summaryArtTailOffset) {
      throw new Error(`VS65-157: region ${region}'s loader (${loader.raw.length} B) does not fit ` +
        "its art run's free tail at offset 744");
    }
    loader.raw.copy(art.data, summaryArtTailOffset);
    summaryRegionLoaders.push({ region, bytes: loader.raw.length,
      capacityBytes: art.data.length - summaryArtTailOffset,
      levels: levelRunsOfRegion.map((run) => run.level) });
    writeFile(path.join(buildDirectory, `summary-region-${region}.map`), loader.map);
    writeFile(path.join(buildDirectory, `summary-region-${region}.lbl`), loader.labels);
    writeFile(path.join(buildDirectory, `summary-region-${region}.lst`), loader.listing);
  }
  // audit-hardening (AUD-02, owner Q3): the summary checks the two kinds of
  // run it reads with its own sector loop - each region's art, and each
  // level's image in the reader's tail-first order - against these values.
  // Four regions (the summary's SUMMARY_LAST_REGION + 1, asserted there); the
  // level table is indexed by the id START GAME asks for (a debug route's id).
  const summaryArtSums = Array.from({ length: 4 }, (_, region) => {
    const run = summaryArtRuns[region];
    return { sum: run === undefined ? null : guardFold(run.data), note: `region ${region + 1}'s art` };
  });
  const summaryLevelSums = Array.from({ length: LEVEL_MAX_ID }, (_, index) => {
    const image = levelRuns.some((run) => run.id === index + 1) ? levelImages.get(index + 1) : undefined;
    return { sum: image === undefined ? null : guardFold(levelReadOrder(image)),
      note: `level ${index + 1}${image === undefined ? ", not on this disk" : ""}` };
  });
  const summarySumsInclude = [
    "; Generated by scripts/build.mjs (audit-hardening) - do not edit.",
    "; The expected fold of each region's art run and each level image's read.",
    renderSumTable("summary_art_sums", summaryArtSums),
    `SUMMARY_ART_SECTOR_HI = ${summaryArtBaseSector >> 8}`,
    "summary_art_start_lo:",
    `        .byte ${summaryArtRuns.map(run => run.startSector & 0xff).join(", ")}`,
    renderSumTable("summary_level_sums", summaryLevelSums),
    "summary_sums_end:",
    "",
  ].join("\n");
  writeFile(path.join(buildDirectory, "summary-sums.inc"), summarySumsInclude);
  // M5b-S3 (owner answer Q-S4, plan §5.11.7): every setting the boss install
  // patches outside slot A, with the value the shipped image holds there. The
  // summary's START GAME writes them back whenever slot A was overlaid, so a
  // game that ends inside the boss sector (GAME OVER, pause-quit) leaves
  // nothing of the boss behind. The values are read from the linked images,
  // never written by hand.
  const residentByte = (address) => {
    if (address >= broadsideRunAddress && address < broadsideRunAddress + broadsideRuntime.length) {
      return broadsideRuntime[address - broadsideRunAddress];
    }
    if (address >= loadAddress && address < 0x4000) return linkedPayload[address - loadAddress];
    if (address >= entityCodeRunAddress && address < entityCodeRunAddress + entityCodeRuntime.length) {
      return entityCodeRuntime[address - entityCodeRunAddress];
    }
    throw new Error(`M5b-S3: no resident image holds $${address.toString(16)}`);
  };
  // read_input's `lda player_y / cmp #PLAYER_Y_MIN`: its operand is the boss's
  // Y floor. Found by its bytes (a label inside the routine would split its
  // cheap-local scope), exactly once in the routine, or the build stops.
  const readInputYMinOperand = (() => {
    const start = labels.get("read_input") - loadAddress;
    const pattern = [0xa5, labels.get("player_y"), 0xc9, labels.get("PLAYER_Y_MIN")];
    const hits = [];
    for (let offset = start; offset < start + 160; offset += 1) {
      if (pattern.every((byte, index) => linkedPayload[offset + index] === byte)) hits.push(offset);
    }
    if (hits.length !== 1) {
      throw new Error(`M5b-S3: read_input's Y floor compare found ${hits.length} times`);
    }
    return loadAddress + hits[0] + 3;
  })();
  // M6 (decision BF 2): read_input's first instruction, `lda STICK0`: the
  // VOID LANCE's charge points its operand at a byte with no direction held
  // on the charge's slow frames (src/hybrid/lance.s).
  const readInputStickOperand = (() => {
    const start = labels.get("read_input") - loadAddress;
    if (![0xad, 0x00, 0xd3].every((byte, index) => linkedPayload[start + index] === byte)) {
      throw new Error("M6: read_input does not begin with lda STICK0 ($D300)");
    }
    return labels.get("read_input") + 1;
  })();
  const bossRestoreEntries = [
    ...[0, 1, 2, 3, 4, 5].map((offset) => ["world/hull scroll rates",
      labels.get("world_scroll_rates") + offset]),
    ["resume_gameplay's DLI operand (lo)", labels.get("resume_gameplay_dli_lo_operand")],
    ["resume_gameplay's DLI operand (hi)", labels.get("resume_gameplay_dli_hi_operand")],
    ["read_input's player Y floor", readInputYMinOperand],
    ["read_input's stick operand (lo)", readInputStickOperand],
    ["read_input's stick operand (hi)", readInputStickOperand + 1],
    ["pickup type selector (lo)", labels.get("weapon_pickup_select_operand")],
    ["pickup type selector (hi)", labels.get("weapon_pickup_select_operand") + 1],
  ].map(([what, address]) => {
    if (!Number.isInteger(address)) throw new Error(`M5b-S3: main has no ${what}`);
    return { what, address, value: residentByte(address) };
  });
  if (labels.get("hull_scroll_rates") !== labels.get("world_scroll_rates") + 3 ||
    bossRestoreEntries[6].value !== (labels.get("gameplay_dli") & 0xff) ||
    bossRestoreEntries[7].value !== (labels.get("gameplay_dli") >> 8)) {
    throw new Error("M5b-S3: the boss restore's sources are not what the install patches");
  }
  // GTIA and ANTIC: the boss writes HSCROL; PRIOR, SIZEM and HPOSM0-3 are the
  // lasers' (S4), restored from S3 on so that S4 adds no restore code (Q-S4).
  for (const [what, address] of [["HSCROL", 0xd404], ["PRIOR", 0xd01b], ["SIZEM", 0xd00c],
    ["HPOSM0", 0xd004], ["HPOSM1", 0xd005], ["HPOSM2", 0xd006], ["HPOSM3", 0xd007]]) {
    bossRestoreEntries.push({ what, address, value: 0 });
  }
  // M6 (journal §BG, indicator C): the ship's colour, should a game leave
  // while the lance's ready colour or its charge ramp is on (src/hybrid/lance.s).
  bossRestoreEntries.push({ what: "COLPM0 (the hull's white)", address: 0xd012, value: 0x0e });
  const hexByte = (value) => `$${(value & 0xff).toString(16).toUpperCase().padStart(2, "0")}`;
  const bossRestoreInclude = [
    "; Generated by scripts/build.mjs for M5b-S3 - do not edit.",
    "; Every setting the boss patches, and the value START GAME writes back (Q-S4).",
    `BOSS_RESTORE_COUNT = ${bossRestoreEntries.length}`,
    "boss_restore_lo:",
    ...bossRestoreEntries.map(({ address, what }) => `        .byte ${hexByte(address)}\t; ${what}`),
    "boss_restore_hi:",
    ...bossRestoreEntries.map(({ address }) => `        .byte ${hexByte(address >> 8)}`),
    "boss_restore_value:",
    ...bossRestoreEntries.map(({ value }) => `        .byte ${hexByte(value)}`),
    "",
  ].join("\n");
  writeFile(path.join(buildDirectory, "boss-restore.inc"), bossRestoreInclude);
  const levelSummaryModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "hybrid", "level-summary.s"),
    configPath: path.join(rootDirectory, "cfg", "level-summary.cfg"),
    stem: "level-summary",
    extraInputs: {
      "/project/build/level-summary-abi.inc": levelSummaryAbiInclude,
      "/project/build/level-summary-layout.inc": Buffer.from(summaryLayoutInclude),
      "/project/build/campaign-layout.inc": campaignLayoutInclude,
      "/project/build/campaign-abi.inc": campaignAbiInclude,
      "/project/build/summary-main-abi.inc": Buffer.from(summaryMainAbiInclude),
      "/project/build/summary-reader-abi.inc": Buffer.from(summaryReaderAbiInclude),
      "/project/build/gameplay-music-abi.inc": Buffer.from(gameplayMusicAbiInclude),
      "/project/build/level-def.inc": levelDefInclude,
      "/project/build/capital-hulls.inc": capitalHullsInclude,
      "/project/build/boss-restore.inc": Buffer.from(bossRestoreInclude),
      "/project/build/summary-sums.inc": Buffer.from(summarySumsInclude),
      "/project/build/campaign-labels.inc": campaignLabelsInclude,
      "/project/build/region-run-abi.inc": regionRunAbiSource,
    },
  });
  writeFile(path.join(buildDirectory, "level-summary.lst"), levelSummaryModule.listing);
  writeFile(path.join(buildDirectory, "level-summary.map"), levelSummaryModule.map);
  writeFile(path.join(buildDirectory, "level-summary.lbl"), levelSummaryModule.labels);
  if (levelSummaryModule.raw.length > summaryModuleCapacityBytes) {
    throw new Error(`M5a-S2: the summary module is ${levelSummaryModule.raw.length} B; its ` +
      `claimed home $0500-$0BFF holds ${summaryModuleCapacityBytes}`);
  }
  const summaryCodeSectors = Math.ceil(levelSummaryModule.raw.length / 128);
  overlayDirectoryInclude = renderDirectory(summaryCodeSectors);
  {
    const firstPass = sectorReaderLabels;
    sectorReaderModule = await linkSectorReader();
    sectorReaderLabels = parseViceLabels(sectorReaderModule.labels.toString("utf8"));
    for (const [name, address] of firstPass) {
      if (sectorReaderLabels.get(name) !== address) {
        throw new Error(`M5a-S2: relinking the reader with the summary's sector count moved ${name}`);
      }
    }
  }
  writeFile(path.join(buildDirectory, "overlay-directory.inc"), overlayDirectoryInclude);

  // M5b-S3 (owner answer Q-S3): the window's boss entry linked before main,
  // the music player and the reader, so it names their routines by value
  // (src/hybrid/boss-entry-pins.inc). Every pin must be the address its link
  // really gave the label, or the build stops here and says which.
  const gameplayMusicLabelsForPins = gameplayMusicLabels;
  const pinLinks = { main: labels, reader: sectorReaderLabels, music: gameplayMusicLabelsForPins,
    kernel: lightKernelLabels };
  const bossEntryPins = [];
  for (const line of fs.readFileSync(
    path.join(rootDirectory, "src", "hybrid", "boss-entry-pins.inc"), "utf8").split(/\r?\n/)) {
    const match = /^pin_(\w+)\s*=\s*\$([0-9A-Fa-f]+)\s*;\s*(main|reader|music|kernel)\b/.exec(line);
    if (!match) continue;
    const [, label, value, link] = match;
    const pinned = Number.parseInt(value, 16);
    const actual = pinLinks[link].get(label);
    if (actual !== pinned) {
      throw new Error(`M5b-S3 (Q-S3): the window's boss entry pins ${link}'s ${label} at ` +
        `$${pinned.toString(16).toUpperCase()}, but the ${link} link put it at ` +
        `$${(actual ?? 0).toString(16).toUpperCase()}; update src/hybrid/boss-entry-pins.inc`);
    }
    bossEntryPins.push({ label, link, address: pinned });
  }
  // S5-1: + the HUD booster backup in the Light kernel link.
  // feat/interceptor-standoff (the top-hold loop's window bytes): + the boss
  // entry's region read and its records in the kernel link, its head in main.
  // feat/interceptor-armour (owner answer of 2026-10-12): - the HUD booster
  // backup, inlined into the head (main), whose only caller it was.
  // feat/boss-banners (the owner's smoke of 2026-10-18): - the WARNING
  // records and the reader's show_records, the text screen gone from the entry.
  const expectedBossEntryPins = 9;
  if (bossEntryPins.length !== expectedBossEntryPins) {
    throw new Error(`M5b-S3 / S5-1: expected ${expectedBossEntryPins} boss-entry pins, found ${bossEntryPins.length}`);
  }
  if (labels.get("capital_slot_a") + 0 !== slotAddress ||
    gameplayMusicLabels.get("game_music_data_start") + bossThemeCopyBytes > 0xa880) {
    throw new Error("M5b-S3: the boss theme copy would leave the level's music block");
  }

  // M5b-S3: the boss overlay - slot A's per-frame code and C controller, and
  // the once-only install at $7810 - links LAST, against every link above.
  const bossImportNames = {
    main: ["init_broadside", "PHYSICAL_PAL_FRAME_ID", "GAMEPLAY_PAL_FRAME_CONSUMED", "CHARSET",
      "GAMEPLAY_COLPF0", "GAMEPLAY_COLPF2", "GAMEPLAY_COLPF3", "gameplay_dli_allied_colpf1_load", "gameplay_dli_colpf3_load",
      "gameplay_dli_sync_hud", "gameplay_dli_hud", "PLAYFIELD_DLIST_A", "PLAYFIELD_DLIST_ENTRY", "PLAYFIELD_ROW_LO", "PLAYFIELD_ROW_HI",
      "erase_fighter_projectile_overlays", "entity_effects_erase", "erase_interactive_entity_overlays",
      "PLAYFIELD_ACTIVE_DLIST_LO", "PLAYFIELD_NEXT_DLIST_LO", "PLAYFIELD_PREBUILD_PENDING",
      "frame_counter", "FIGHTER_PROJECTILE_ACTIVE", "FIGHTER_PROJECTILE_X",
      "FIGHTER_PROJECTILE_Y", "FIGHTER_PROJECTILE_FREE", "FIGHTER_EXPLOSION_TIMER",
      "FIGHTER_PROJECTILE_PREV_Y", "FIGHTER_PROJECTILE_LIFETIME", "BROAD_DAMAGE_COOLDOWN",
      "BROAD_DEATH_TIMER", "PLAYER_DEATH_FLASH_FRAMES",
      "FIGHTER_EXPLOSION_ENEMY_SLOT", "CAPITAL_EXPLOSION_SOUND_TIMER",
      "score_add_bcd_low", "play_hit_sound", "dst_ptr", "ACTIVE_GAMEPLAY_FRAME_LO",
      "world_scroll_rates", "hull_scroll_rates", "resume_gameplay_dli_lo_operand",
      "resume_gameplay_dli_hi_operand", "player_y", "hud_ascii",
      "SCREEN", "update_score_display", "update_hud_status", "set_gameplay_row_ptr",
      "generate_starfield_row", "weapon_pickup_clear_sector", "draw_player", "HUD_CHARSET",
      "HUD_COLPF1", "HUD_COLPF2", "STATE_GAMEPLAY", "game_state", "wait_frame_start",
      "main_loop", "sound_enabled", "GAMEPLAY_DIVIDER_SCREEN", "capital_slot_a",
      "DIFFICULTY_SETTING", "PLAYER_LIFECYCLE", "player_x", "apply_player_damage",
      // VS65-192: the laser warning holds its bright amber under the damage flash (lance.s).
      "damage_timer",
      // M6 stage 1b (journal §BL 3): the VOID LANCE's T and meter cells in the HUD.
      "HUD_LANCE_METER_OFFSET", "HUD_LANCE_LABEL_OFFSET", "gameplay_fire_gate",
      // S4b.5 (owner decision F3): a destroyed module counts for the capsule rule.
      "ENTITY_STATE", "ENTITY_TYPE", "ENTITY_HP", "ENTITY_Y", "ENTITY_TIMER", "weapon_pickup_spawn_capsule_at",
      "integration_pickup_reveal_body",
      // feat/interceptor-armour: the entry's cold tail (BOSS_ENTRY_COLD).
      "frontend_data_ptr", "render_frontend_records",
      // feat/boss-banners: the banner's picture through the resident decoder;
      // the hand-over clears the PMG area as the head did; the screen clears
      // the frontend screen as the WARNING screen's render did.
      "broadside_unpack_command", "broadside_read_source", "broadside_destination", "clear_pmg",
      "clear_screen", "charset_data", "entity_next_rng", "ENTITY_RNG_STATE", "wait_frame_at_line", "music_stop", "GAME_MUSIC_ENABLED", "erase_fighter_projectile_overlays_with_light",
      // VS65-16: the PMG row bases (logical Y, one line above each page).
      "PMG_Y_SHIFT", "MISSILES", "PLAYER1", "PLAYER2",
      // VS65-251: the entry keeps the ship (P0) on through the hand-over and the install.
      "boss_ship_on", "erase_player"],
    reader: ["sr_sectors_left", "sr_sector_lo", "sr_sector_hi", "sr_dst",
      "sector_reader_read_sectors", "sector_reader_failure_screen", "sector_reader_level_end",
      // VS65-246: the banner's hand-over blanks as the head did (GRACTL off).
      "sector_reader_blank",
      "sr_slot_a_overlaid",
      // feat/boss-banners: the boss code's run, read under the banner.
      "overlay_directory"],
    // B2 (owner decision 2026-10-06): the boss restores COLPM1 / COLPM2 to
    // the Heavy's hull colour on leaving the boss sector.
    // feat/boss-escort-flow: slot C reports weapon kills and quiet frames.
    director: ["_heavy_hull_colour", "_director_c_boss_weapon_down", "_director_c_boss_escort_frame", "boss_pickup_install"],
    // audit-hardening (AUD-02): the head checks its runs with the disk guard.
    kernel: ["guard_reset", "guard_compare",
      // feat/boss-banners: the boss code's run checked as the reader checks it.
      "guard_begin", "guard_check"],
  };
  const importLinks = { main: labels, reader: sectorReaderLabels, director: directorLabels,
    kernel: lightKernelLabels };
  const directorAbiConstants = new Map(directorAbiInclude.toString("utf8").split(/\r?\n/)
    .map((line) => /^(\w+)\s*=\s*\$?([0-9A-Fa-f]+)\s*$/.exec(line.replace(/;.*$/, "").trim()))
    .filter(Boolean).map((match) => [match[1], Number.parseInt(match[2], 16)]));
  const bossImportLines = [
    "; Generated by scripts/build.mjs for M5b-S3 - do not edit.",
    "; Every symbol of main, the reader and the Director link the boss overlay uses,",
    "; from those links' own label files in this build (Q-S3).",
  ];
  for (const [link, names] of Object.entries(bossImportNames)) {
    for (const name of names) {
      const address = importLinks[link].get(name);
      if (!Number.isInteger(address)) throw new Error(`M5b-S3: the ${link} link has no ${name}`);
      bossImportLines.push(`${name.padEnd(36)} = $${address.toString(16).toUpperCase()}   ; ${link}`);
    }
  }
  bossImportLines.push(`read_input_y_min_operand${" ".repeat(12)} = $${
    readInputYMinOperand.toString(16).toUpperCase()}   ; main (found by its bytes)`);
  bossImportLines.push(`read_input_stick_operand${" ".repeat(12)} = $${
    readInputStickOperand.toString(16).toUpperCase()}   ; main (read_input + 1)`);
  // main.s's gameplay_dli_phase is an alias of the zero-page loader_dli_phase.
  bossImportLines.push(`gameplay_dli_phase${" ".repeat(18)} = $${
    labels.get("loader_dli_phase").toString(16).toUpperCase()}   ; main (loader_dli_phase)`);
  for (const name of ["CAPITAL_VECTOR_TABLE", "CAPITAL_VECTOR_COUNT"]) {
    const value = name === "CAPITAL_VECTOR_COUNT" ? CAPITAL_VECTORS.length
      : capitalVectorImage[0].windowAddress;
    bossImportLines.push(`${name.padEnd(36)} = $${value.toString(16).toUpperCase()}   ; window`);
  }
  const explosionDuration = /^CAPITAL_EXPLOSION_DURATION = (\d+)$/m.exec(
    capitalHullsInclude.toString("utf8"));
  if (!explosionDuration) throw new Error("M5b-S3: capital-hulls.inc has no CAPITAL_EXPLOSION_DURATION");
  bossImportLines.push(`CAPITAL_EXPLOSION_DURATION${" ".repeat(10)} = ${explosionDuration[1]}`);
  // M5b-S4b.5 (owner decision F3): the capsule rule's slot and kill count, as
  // the resident kill path has them (build/entity-effects.inc).
  for (const name of ["WEAPON_PICKUP_SLOT", "WEAPON_PICKUP_QUALIFIED_KILLS", "WEAPON_PICKUP_STATE_ACTIVE"]) {
    const value = new RegExp(`^${name} = (\\d+)$`, "m").exec(entityEffectsInclude.toString("utf8"));
    if (!value) throw new Error(`M5b-S4b.5: entity-effects.inc has no ${name}`);
    bossImportLines.push(`${name.padEnd(36)} = ${value[1]}   ; entity-effects.inc`);
  }
  // ... and the gameplay world's scroll rates, which the boss sector zeroes:
  // a capsule there falls at the rate it falls everywhere else.
  const worldRates = /\.macro EMIT_WORLD_SCROLL_RATES\s+\.byte (\$[0-9A-F]+),(\$[0-9A-F]+),(\$[0-9A-F]+)/.exec(
    capitalHullsInclude.toString("utf8"));
  if (!worldRates) throw new Error("M5b-S4b.5: capital-hulls.inc has no EMIT_WORLD_SCROLL_RATES");
  ["EASY", "MEDIUM", "HARD"].forEach((name, index) =>
    bossImportLines.push(`${`GAMEPLAY_WORLD_RATE_${name}`.padEnd(36)} = ${worldRates[index + 1]}   ; capital-hulls.inc`));
  bossImportLines.push("");
  const bossImportsInclude = bossImportLines.join("\n");
  writeFile(path.join(buildDirectory, "boss-imports.inc"), bossImportsInclude);
  const bossRunEntry = (startSector, sectors, destination) =>
    `        .byte $${(startSector & 0xff).toString(16).padStart(2, "0")}, ` +
    `$${(startSector >> 8).toString(16).padStart(2, "0")}, ${sectors}, ` +
    `$${(destination & 0xff).toString(16).padStart(2, "0")}, $${(destination >> 8).toString(16).padStart(2, "0")}`;
  // S5-1: a region's block has its own reservation, 4 sectors a region from 696.
  const bossRegionRunSector = (index, run) => (run === "block"
    ? BOSS_BLOCK_BASE_SECTOR + index * BOSS_BLOCK_SECTORS
    : bossRegionBaseSector + index * BOSS_REGION_SECTORS + BOSS_REGION_RUN_OFFSETS[run]);
  // M5b-S4a-i (Q-B8): slot C's run is sized to the linked code, so the run
  // table is rendered twice - first with slot C's whole reservation, then
  // with the linked size; the table's bytes do not move a label (checked).
  const renderBossRuns = (slotCSectors, slotDSectors, slotESectors) => [
    "; Generated by scripts/build.mjs for M5b-S4a-i - do not edit.",
    "; {sector lo, sector hi, count, dst lo, dst hi}: the shared install run, slot C,",
    "; slot D (M5b-S4b), then per region band A, band B, the charset and the block",
    "; (S5-1, slot F) (0 = not on this disk).",
    bossRunEntry(bossInstallSector, bossInstallSectors, bossInstallAddress) + "\t; install",
    bossRunEntry(bossSlotCSector, slotCSectors, BOSS_SLOT_C_ADDRESS) + "\t; slot C",
    bossRunEntry(bossSlotDSector, slotDSectors, BOSS_SLOT_D_ADDRESS) + "\t; slot D",
    bossRunEntry(bossSlotESector, slotESectors, BOSS_SLOT_E_ADDRESS) + "\t; slot E (M5b-S4b.5)",
    bossRunEntry(bossLanceSector, BOSS_LANCE_SECTORS, BOSS_LANCE_ADDRESS) + "\t; the lance (M6)",
    bossRunEntry(BOSS_LANCE_PAGE_SECTOR, BOSS_LANCE_PAGE_SECTORS, BOSS_LANCE_PAGE_ADDRESS) + "\t; the lance's page 4 (slot H)",
    ...Array.from({ length: bossRegionCount }, (_, index) => {
      const region = bossRegions[index];
      return region === undefined
        ? ["band A", "band B", "charset", "block"].map((what) =>
          `        .byte 0, 0, 0, 0, 0\t; region ${index + 1}: ${what}, not on this disk`)
        : [bossRunEntry(bossRegionRunSector(index, "bandA"), BOSS_BAND_A_SECTORS,
          region.runs.bandA.address) + `\t; region ${index + 1}: band A`,
        bossRunEntry(bossRegionRunSector(index, "bandB"), BOSS_BAND_B_SECTORS,
          region.runs.bandB.address) + `\t; region ${index + 1}: band B`,
        bossRunEntry(bossRegionRunSector(index, "charset"), region.runs.charset.sectors,
          region.runs.charset.address) + `\t; region ${index + 1}: charset`,
        bossRunEntry(bossRegionRunSector(index, "block"), region.runs.block.sectors,
          region.runs.block.address) + `\t; region ${index + 1}: block (slot F)`];
    }).flat(),
    "",
  ].join("\n");
  const bossConfigBase = fs.readFileSync(path.join(rootDirectory, "cfg", "boss.cfg"), "utf8").replace(
    /BOSS_SLOT_RAM:(\s*)start = \$[0-9A-Fa-f]+, size = \$[0-9A-Fa-f]+/,
    (_, spacing) => `BOSS_SLOT_RAM:${spacing}start = $${slotAddress.toString(16).toUpperCase()}, ` +
      `size = $${capitalSlotImage.length.toString(16).toUpperCase().padStart(4, "0")}`);
  // S5-3: a field build's slot F code - after the look tail's 110 B, to the
  // slot's end - last in the image, so no other home's offset moves.
  const bossFieldOffset = BOSS_LOOK_TAIL_MAX_BYTES;
  const bossConfigField = bossField === null ? bossConfigBase : bossConfigBase
    .replace(/(BOSS_ENTRY_COLD_RAM:[^\n]*\n)/, (line) => `${line}    BOSS_SLOT_F_RAM:  start = ` +
      `$${(BOSS_SLOT_F_ADDRESS + bossFieldOffset).toString(16).toUpperCase()}, ` +
      `size = $${(BOSS_SLOT_F_BYTES - bossFieldOffset).toString(16).toUpperCase().padStart(4, "0")}, type = rw, file = %O, define = yes;\n`)
    .replace(/(BOSS_ENTRY_COLD: load[^\n]*\n)/, (line) => `${line}    BOSS_F_CODE:   load = BOSS_SLOT_F_RAM,  type = rw, define = yes;\n`);
  // S5-4: a gravity build's slot F code (region 4's block) - the same address
  // as the field's (only the current region's block is in memory), its own
  // memory area last in the image, after the field's.
  const bossConfig = bossGravity === null ? bossConfigField : bossConfigField
    .replace(/\n}\s*\nSEGMENTS/, `\n    BOSS_SLOT_G_RAM:  start = ` +
      `$${(BOSS_SLOT_F_ADDRESS + bossFieldOffset).toString(16).toUpperCase()}, ` +
      `size = $${(BOSS_SLOT_F_BYTES - bossFieldOffset).toString(16).toUpperCase().padStart(4, "0")}, type = rw, file = %O, define = yes;\n}\n\nSEGMENTS`)
    .replace(/(BOSS_ENTRY_COLD: load[^\n]*\n)/, (line) => `${line}    BOSS_G_CODE:   load = BOSS_SLOT_G_RAM,  type = rw, define = yes;\n`);
  // S5-5: a rail build's slot F code (region 2's block) - the same address
  // again, its own memory area last in the image, after the well's.
  const bossConfigRail = bossRail === null ? bossConfig : bossConfig
    .replace(/\n}\s*\nSEGMENTS/, `\n    BOSS_SLOT_R_RAM:  start = ` +
      `$${(BOSS_SLOT_F_ADDRESS + bossFieldOffset).toString(16).toUpperCase()}, ` +
      `size = $${(BOSS_SLOT_F_BYTES - bossFieldOffset).toString(16).toUpperCase().padStart(4, "0")}, type = rw, file = %O, define = yes;\n}\n\nSEGMENTS`)
    .replace(/\n}\s*\nSEGMENTS/, `\n    BOSS_SLOT_RD_RAM: start = ` +
      `$${(BOSS_SLOT_F_ADDRESS + bossRegions[bossRailSlot].lookTail.length).toString(16).toUpperCase()}, ` +
      `size = $${(bossFieldOffset - bossRegions[bossRailSlot].lookTail.length).toString(16).toUpperCase().padStart(4, "0")}, type = rw, file = %O, define = yes;\n}\n\nSEGMENTS`)
    .replace(/(BOSS_ENTRY_COLD: load[^\n]*\n)/, (line) => `${line}    BOSS_R_CODE:   load = BOSS_SLOT_R_RAM,  type = rw, define = yes;\n` +
      `    BOSS_R_DATA:   load = BOSS_SLOT_RD_RAM, type = rw, define = yes;\n`);
  // M6: the lance run's area, last in the image (no other home's offset
  // moves): its code, its stock's grant, its BSS - all read from disk.
  const bossConfigLance = bossConfigRail
    .replace(/\n}\s*\nSEGMENTS/, `\n    BOSS_LANCE_RAM:   start = $${BOSS_LANCE_ADDRESS.toString(16).toUpperCase()}, ` +
      `size = $${BOSS_LANCE_BYTES.toString(16).toUpperCase().padStart(4, "0")}, type = rw, file = %O, fill = yes, fillval = $00, define = yes;\n` +
      // M6 stage 1b (the owner's smoke of e76ddee): the lance's state in the
      // zero page's unclaimed tail ($B6 on; MEASURED written only by the OS's
      // RAM clear at boot, the trace's zero_page_b6 watch), cleared by the
      // boss install at every entry.
      `    BOSS_LANCE_ZP: start = $${BOSS_LANCE_ZP_ADDRESS.toString(16).toUpperCase().padStart(4, "0")}, ` +
      `size = $${BOSS_LANCE_ZP_BYTES.toString(16).toUpperCase().padStart(4, "0")}, type = rw, define = yes;\n` +
      `    BOSS_LANCE_PAGE_RAM: start = $${BOSS_LANCE_PAGE_ADDRESS.toString(16).toUpperCase().padStart(4, "0")}, ` +
      `size = $${BOSS_LANCE_PAGE_BYTES.toString(16).toUpperCase().padStart(4, "0")}, type = rw, file = %O, fill = yes, fillval = $00, define = yes;\n}\n\nSEGMENTS`)
    .replace(/(BOSS_ENTRY_COLD: load[^\n]*\n)/, (line) => `${line}    LANCE_CODE:    load = BOSS_LANCE_RAM,   type = ro, define = yes;\n` +
      `    LANCE_DATA:    load = BOSS_LANCE_RAM,   type = rw, define = yes;\n` +
      `    LANCE_BSS:     load = BOSS_LANCE_RAM,   type = bss, define = yes;\n` +
      `    LANCE_PAGE:    load = BOSS_LANCE_PAGE_RAM, type = ro, define = yes;\n` +
      `    LANCE_ZP:      load = BOSS_LANCE_ZP, type = zp, define = yes;\n`);
  // S5-5: the rails' constants for the boss link (region 2's rail block):
  // the cadences, the rows, each side's front and window, the hangar's doors
  // and core, the Director's escort clock (src/c/director.c STATE_SPACING,
  // read here so the address cannot drift), the tables' address.
  const bossRailInclude = bossRail === null ? null : (() => {
    const region = bossRegions[bossRailSlot];
    const hangar = region.hangar;
    if (hangar === null) throw new Error("S5-5: region 2's rails need its hangar block");
    const directorSource = fs.readFileSync(path.join(rootDirectory, "src", "c", "director.c"), "utf8");
    const stateAddress = (name) => Number.parseInt(new RegExp(`#define ${name}\\s+U8_AT\\(0x([0-9A-Fa-f]+)u\\)`)
      .exec(directorSource)[1], 16);
    const [left, right] = bossRail.sides;
    const hex = (value) => `$${value.toString(16).toUpperCase().padStart(2, "0")}`;
    return Buffer.from([
      "; Generated by scripts/build.mjs (S5-5, the sliding rails) - do not edit.",
      `RAIL_FRAMES             = ${bossRail.framesPerStep}`,
      `RAIL_DELAY              = ${bossRail.delayFrames}`,
      `RAIL_PULSE              = ${bossRail.pulseFrames}`,
      `RAIL_PITCH              = ${bossRail.pitch}`,
      `RAIL_POSITIONS          = ${bossRail.positions}`,
      `RAIL_GUNS               = ${left.guns.length}`,
      `RAIL_ROW                = ${bossRail.rowFirst}`,
      `RAIL_WINDOW             = ${(() => {
        if (left.window !== right.window) throw new Error("S5-5: the rails shift one window (the converter's)");
        return left.window;
      })()}`,
      `RAIL_L_FRONT            = ${left.nose}`,
      `RAIL_R_FRONT            = ${right.nose}`,
      `RAIL_DOORS              = ${hangar.doors}`,
      `RAIL_CORE               = ${hangar.core}`,
      `RAIL_CUE                = ${hangar.cueFrames}`,
      `RAIL_UNLOCK             = ${hangar.unlockFrames}`,
      `RAIL_CANNONS_HI         = ${left.cannon >= 8 || right.cannon >= 8 ? 1 : 0}`,
      // "B - the window": the modules whose unlock flashes and sounds - the
      // doors and the cannons in their bays (their cover opens them) - and
      // the core's armoured left flank once the doors fall (the jamb).
      `RAIL_UNLOCKS            = $${[hangar.doors, ...[left, right].filter((side) => region.modules[side.cannon].bay)
        .map((side) => side.cannon)].reduce((mask, i) => mask | (1 << i), 0).toString(16).toUpperCase()}`,
      // The owner's look of 2026-10-15 at 110c274: each cannon over its bay's
      // armour row (its module's last row); the warning heats the lens in the
      // cannon's last row, the beam starts under the cannon - under the armour
      // while the bay is locked (the block writes the missile plane's armour
      // row and moves the lens cell and the stop lines; one row for both).
      ...(() => {
        const cannons = [left, right].map((side) => region.modules[side.cannon]);
        if (cannons.some((cannon) => !cannon.bay || cannon.width !== 2 || cannon.cavityRows !== cannon.height - 1) ||
          cannons[0].row !== cannons[1].row || cannons[0].height !== cannons[1].height) {
          throw new Error("S5-5: region 2's cannons are two cells wide, in bays, on the same rows");
        }
        if (left.cannon !== 0 || right.cannon !== 2) {
          throw new Error("S5-5: region 2's cannons are modules 0 and 2 (the block's side * 2)");
        }
        const lensRow = cannons[0].row + cannons[0].cavityRows - 1;
        return [
          `RAIL_LENS_ROW           = ${lensRow}`,
          `RAIL_ARMOUR_ROW         = ${lensRow + 1}`,
          `RAIL_LENS_L             = ${cannons[0].x + (cannons[0].width >> 1)}`,
          `RAIL_LENS_R             = ${cannons[1].x + (cannons[1].width >> 1)}`,
        ];
      })(),
      `RAIL_JAMBED             = ${hangar.jamb === null ? 0 : 1}`,
      `RAIL_JAMB               = ${hangar.jamb ?? 0}`,
      `RAIL_ESCORT_TIMER       = $${stateAddress("STATE_SPACING").toString(16).toUpperCase()}`,
      `RAIL_GUN_WIDTH          = ${bossRail.gunWidth}`,
      // feat/boss-order-scale (decision AX 5, the L): the foot - its row, its
      // length (the window's front is its tip) and each cannon's covered look
      // (locked steel above the foot) in the look tail.
      ...(() => {
        if (bossRail.footRow === null) throw new Error("decision AX 5: region 2's rails carry the L's foot");
        return [
          `RAIL_FOOT               = ${bossRail.footLength}`,
          `RAIL_FOOT_ROW           = ${bossRail.footRow}`,
          ...(() => {
            if (left.coveredLook !== right.coveredLook) throw new Error("decision AX 5: the cannons share one covered look");
            return [`RAIL_COVER              = ${left.coveredLook}`];
          })(),
        ];
      })(),
      ".macro RAIL_TABLES",
      // Front first; rail_guns + 2 + side is each side's lowest module (the
      // left rail's guns are numbered from its outer end, the right's from
      // its front).
      `rail_guns:      .byte ${(() => {
        const guns = [...left.guns, ...right.guns];
        if (guns[2] !== left.firstModule || guns[3] !== right.firstModule) {
          throw new Error("S5-5: rail_guns + 2 + side is the side's lowest gun module");
        }
        return guns.join(", ");
      })()}`,
      `rail_first:     .byte 0, ${left.guns.length}`,
      "rail_dir:       .byte $01, $FF",
      `rail_not_lo:    .byte ${[left, right].map((side) => hex(~(1 << side.cannon) & 0xff)).join(", ")}`,
      ...(left.cannon >= 8 || right.cannon >= 8
        ? [`rail_not_hi:    .byte ${[left, right].map((side) => hex((~(1 << side.cannon) >> 8) & 0xff)).join(", ")}`] : []),
      ".endmacro",
      "",
    ].join("\n"));
  })();
  if (bossRailInclude !== null) writeFile(path.join(buildDirectory, "boss-rail.inc"), bossRailInclude);
  // S5-4: the well's constants for the boss link (region 4's gravity block):
  // its cadences, the spires', the core's and the axis's module indices, the
  // axis's beam centre in band colour clocks (its lens column's centre) and
  // laser, the pull's target (the x whose collision box the beam's centre
  // meets: the beam's centre - 4, src/hybrid/boss.s laser_collide), the band's
  // shown rows (the column starts under them), the input's limits (src/main.s)
  // for the link's assertions.
  const bossGravityInclude = bossGravity === null ? null : (() => {
    const region = bossRegions[bossGravitySlot];
    const mainSource = fs.readFileSync(path.join(rootDirectory, "src", "main.s"), "utf8");
    const limit = (name) => Number(new RegExp(`^${name} = (\\d+)`, "m").exec(mainSource)[1]);
    const axis = 32 + 4 * bossGravity.axisColumn + 2;
    if (region.tables[BOSS_TABLE.framesPerStep] !== 0) {
      throw new Error("The Citadel gravity glyph requires a stationary boss band");
    }
    return Buffer.from([
      "; Generated by scripts/build.mjs (S5-4, the gravity well) - do not edit.",
      `GRAVITY_FRAMES          = ${bossGravity.framesPerStep}`,
      `GRAVITY_PULSE_FRAMES    = ${bossGravity.pulseFrames}`,
      `GRAVITY_BAND_ROWS       = ${region.bandShownRows}`,
      `GRAVITY_BAND_START      = ${region.tables[BOSS_TABLE.start]}`,
      `GRAVITY_SPIRE_L         = ${bossGravity.spires[0]}`,
      `GRAVITY_SPIRE_R         = ${bossGravity.spires[1]}`,
      `GRAVITY_CORE            = ${bossGravity.core}`,
      `GRAVITY_AXIS            = ${axis}`,
      `GRAVITY_AXIS_LASER      = ${bossGravity.axisSlot - 1}`,
      `GRAVITY_X_BASE          = ${axis - 4}`,
      `PLAYER_X_LIMIT_MIN      = ${limit("PLAYER_X_MIN")}`,
      `PLAYER_X_LIMIT_MAX      = ${limit("PLAYER_X_MAX")}`,
      "",
    ].join("\n"));
  })();
  if (bossGravityInclude !== null) writeFile(path.join(buildDirectory, "boss-gravity.inc"), bossGravityInclude);
  // S5-3: the field's constants and tables for the boss link (a field build
  // only): region 3's field, its halves' generators, both phases' bytes.
  const bossFieldInclude = bossField === null ? null : (() => {
    const region = bossRegions[bossFieldSlot];
    const hex = (value) => `$${value.toString(16).toUpperCase().padStart(2, "0")}`;
    const generator = (index) => region.modules[index];
    const halves = bossField.halves.map((half) => {
      const gen = generator(half.generators[0]);
      const fromLeft = gen.x < half.from;
      return { ...half, start: fromLeft ? half.from : half.to, last: fromLeft ? half.to : half.from,
        dir: fromLeft ? 1 : 0xff };
    });
    if (halves.length !== 2) throw new Error("S5-3: the field code takes two halves");
    const lines = [
      "; Generated by scripts/build.mjs (S5-3, the force field) - do not edit.",
      `FIELD_ROW               = ${bossField.row}`,
      `FIELD_FRAMES            = ${bossField.framesPerPhase}`,
      `FIELD_CODE              = ${hex(bossField.code)}`,
      `FIELD_HALVES            = ${halves.length}`,
      ...(region.generatorLinks.length === 0 ? [] : ["FIELD_GENERATOR_LINK = 1"]),
      ...halves.map((half, i) => `FIELD_H${i}_START          = ${half.start}`),
      ".macro FIELD_TABLES",
      `field_from:     .byte ${halves.map((h) => h.from).join(", ")}`,
      `field_end:      .byte ${halves.map((h) => h.to + 1).join(", ")}`,
      `field_last:     .byte ${halves.map((h) => h.last).join(", ")}`,
      `field_dir:      .byte ${halves.map((h) => hex(h.dir)).join(", ")}`,
      `field_gen_a:    .byte ${halves.map((h) => h.generators[0]).join(", ")}`,
      `field_gen_b:    .byte ${halves.map((h) => (h.generators[1] ?? 0xff)).map(hex).join(", ")}`,
      `field_glyphs:   .byte ${[...bossField.phases[0], ...bossField.phases[1]].map(hex).join(", ")}`,
      ...(region.generatorLinks.length === 0 ? [] : [
        `field_link_start: .byte ${halves.map((h) => h.start).join(", ")}`,
        `field_link_look: .byte ${halves.map((h) => region.generatorLinks.find((l) => l.module === h.generators[0]).lookOffset).join(", ")}`,
      ]),
      ".endmacro",
      "",
    ];
    return Buffer.from(lines.join("\n"));
  })();
  if (bossFieldInclude !== null) writeFile(path.join(buildDirectory, "boss-field.inc"), bossFieldInclude);
  const bossBase = "/project/build/boss";
  const stdintForBoss = fs.readFileSync(path.join(shareDir, "include", "stdint.h"));
  // M6: src/c/lance.c (the lance's policy) compiles as the controller does,
  // under the same rule - no software stack, no helper state.
  const compileBossC = async (name, output, defines = []) => {
    const compiled = await runWasmTool(
      "cc65",
      {
        [`/project/src/c/${name}`]: fs.readFileSync(path.join(rootDirectory, "src", "c", name)),
        "/project/src/c/boss-layout.h": bossLayoutHeader,
        "/project/src/c/level-def.h": levelDefHeader,
        "/cc65/include/stdint.h": stdintForBoss,
      },
      ["--cpu", "6502", "-Oirs", "-I", "/project/src/c", "-I", "/cc65/include",
        ...defines.flatMap((define) => ["-D", define]),
        "-o", `${output}-generated.s`, `/project/src/c/${name}`],
      [`${output}-generated.s`],
    );
    const generated = compiled.outputs[`${output}-generated.s`];
    writeFile(path.join(buildDirectory, `${path.basename(output)}-generated.s`), generated);
    const text = generated.toString("utf8");
    const executable = text.replace(/^\s*\.importzp.*$/gmi, "");
    if (/^\s*(?:jsr|jmp)\s+(?:push|pop|incsp|decsp|tos|addysp|subysp|mul|div|mod|shl|shr|asr)/mi
      .test(text) || /\(sp\)/.test(text) ||
      /\b(?:c_sp|sreg|regsave|regbank|tmp[1-4]|ptr[1-4])\b/.test(executable)) {
      throw new Error(`M5b-S3: ${name} needs cc65 software-stack or helper state`);
    }
    return runWasmTool(
      "ca65",
      { [`${output}-generated.s`]: generated,
        "/cc65/asminc/longbranch.mac": fs.readFileSync(path.join(shareDir, "asminc", "longbranch.mac")) },
      ["--cpu", "6502", "-g", "-I", "/cc65/asminc", "-l", `${output}.lst`,
        "-o", `${output}.o`, `${output}-generated.s`],
      [`${output}.o`, `${output}.lst`],
    );
  };
  const bossCAssembled = await compileBossC("boss.c", `${bossBase}-c`);
  const lanceCAssembled = await compileBossC("lance.c", `${bossBase}-lance-c`,
    [`LANCE_CHARGE_FRAMES=${lanceChargeFrames}u`,
      ...["EASY", "FRAMES", "HARD"].map((name, index) => `LANCE_METER_${name}=${lanceMeterFrames()[index]}u`)]);
  // audit-hardening (AUD-02): slot A's head checks the eight runs it reads
  // (install, slots C-E, the region's band A, band B, charset and - S5-1 -
  // block), folded in that order, against its region's value. Zeros until the
  // boss has linked.
  const renderBossSums = (sums = []) => [
    "; Generated by scripts/build.mjs (audit-hardening) - do not edit.",
    "; The expected fold of the head's eight runs, per region (0 = not on this disk).",
    renderSumTable("boss_head_sums", Array.from({ length: bossRegionCount }, (_, index) => ({
      sum: sums[index] ?? null, note: `region ${index + 1}` }))),
  ].join("\n");
  let deathBootFold = 0;
  const linkBoss = async (runsInclude, sumsInclude = renderBossSums()) => {
    const assembled = await runWasmTool(
      "ca65",
      {
        [`${bossBase}.s`]: fs.readFileSync(path.join(rootDirectory, "src", "hybrid", "boss.s")),
        "/project/build/boss-layout.inc": bossLayoutInclude,
        "/project/build/boss-imports.inc": Buffer.from(bossImportsInclude),
        "/project/build/boss-runs.inc": Buffer.from(runsInclude),
        "/project/build/lance.s": fs.readFileSync(path.join(rootDirectory, "src", "hybrid", "lance.s")),
        "/project/build/boss-sums.inc": Buffer.from(sumsInclude),
        "/project/build/fighter-weapons.inc": fighterWeaponsInclude,
        "/project/build/level-summary-abi.inc": levelSummaryAbiInclude,
        "/project/build/level-def.inc": levelDefInclude,
        ...(bossFieldInclude === null ? {} : { "/project/build/boss-field.inc": bossFieldInclude }),
        ...(bossGravityInclude === null ? {} : { "/project/build/boss-gravity.inc": bossGravityInclude }),
        ...(bossRailInclude === null ? {} : { "/project/build/boss-rail.inc": bossRailInclude }),
      },
      ["--cpu", "6502", "-g", "-D", `DEATH_BOOT_FOLD=${deathBootFold}`,
        ...(laserFixtureTier === null ? [] : ["-D", `BOSS_LASER_TIER_OVERRIDE=${laserFixtureTier}`]),
        ...(laserTierValue === null ? [] : ["-D", `BOSS_LASER_TIER_OVERRIDE=${laserTierValue}`]),
        ...(bossField === null ? [] : ["-D", "BOSS_FIELD=1"]),
        ...(bossGravityInclude === null ? [] : ["-D", "BOSS_GRAVITY=1"]),
        ...(bossRailInclude === null ? [] : ["-D", "BOSS_RAIL=1"]),
        ...(bossTwin ? ["-D", "BOSS_TWIN=1"] : []),
        "-D", `LANCE_CHARGE_UP_DIVISOR=${LANCE_CHARGE_UP_DIVISOR}`,
        "-D", `LANCE_CHARGE_FRAMES=${lanceChargeFrames}`,
        // M6 stage 1b (journal §BL 3, 7): the HUD meter's quarters, the torpedo's look.
        ...["EASY", "FRAMES", "HARD"].flatMap((name, index) => ["-D", `LANCE_METER_${name}=${lanceMeterFrames()[index]}`]),
        "-l", `${bossBase}.lst`, "-o", `${bossBase}.o`, `${bossBase}.s`],
      [`${bossBase}.o`, `${bossBase}.lst`],
    );
    const linked = await runWasmTool(
      "ld65",
      {
        [`${bossBase}.o`]: assembled.outputs[`${bossBase}.o`],
        [`${bossBase}-c.o`]: bossCAssembled.outputs[`${bossBase}-c.o`],
        [`${bossBase}-lance-c.o`]: lanceCAssembled.outputs[`${bossBase}-lance-c.o`],
        [`${bossBase}.cfg`]: Buffer.from(bossConfigLance),
      },
      ["-C", `${bossBase}.cfg`, "-o", `${bossBase}.bin`, "-m", `${bossBase}.map`,
        "-Ln", `${bossBase}.lbl`, `${bossBase}.o`, `${bossBase}-c.o`, `${bossBase}-lance-c.o`],
      [`${bossBase}.bin`, `${bossBase}.map`, `${bossBase}.lbl`],
    );
    return { assembled, linked,
      labels: parseViceLabels(linked.outputs[`${bossBase}.lbl`].toString("utf8")) };
  };
  let bossRunsInclude = renderBossRuns(bossSlotCMaxSectors, bossSlotDMaxSectors, bossSlotEMaxSectors);
  let bossLink = await linkBoss(bossRunsInclude);
  const bossDeath = await buildBossDeath({ root: rootDirectory, build: buildDirectory,
    runTool: runWasmTool, compileC: compileBossC, imports: bossImportsInclude,
    labels: bossLink.labels, regions: bossRegions, lightState: directorAbiConstants.get("LIGHT_STATE") });
  deathBootFold = (bossDeath.bootFold.hi << 8) | bossDeath.bootFold.lo;
  bossLink = await linkBoss(bossRunsInclude);
  // S5-3: the image's fixed homes, then (a field build) the slot F code; the
  // field's code joins region 3's block after its look tail's 110 B.
  // feat/boss-banners: + the banner's area ($1000-$13FF), before the cold tail.
  const bossFixedImageBytes = capitalSlotImage.length + bossInstallSectors * 128 + BOSS_SLOT_C_BYTES +
    BOSS_SLOT_D_BYTES + BOSS_SLOT_E_BYTES + BANNER_RUN_MAX_SECTORS * 128 + BOSS_ENTRY_COLD_BYTES;
  let bossFieldCode = null;
  if (bossField !== null) {
    // S5-4: the field's own bytes (a gravity build's code follows them).
    bossFieldCode = Buffer.from(bossLink.linked.outputs[`${bossBase}.bin`]).subarray(bossFixedImageBytes,
      bossFixedImageBytes + bossLink.labels.get("field_state_end") - bossLink.labels.get("field_hooks"));
    if (bossLink.labels.get("field_hooks") !== BOSS_SLOT_F_ADDRESS + bossFieldOffset) {
      throw new Error("S5-3: the field's hooks are not at BOSS_F_HOOK");
    }
    const region = bossRegions[bossFieldSlot];
    const blockBytes = bossFieldOffset + bossFieldCode.length;
    if (blockBytes > BOSS_SLOT_F_BYTES) throw new Error(`S5-3: region 3's block is ${blockBytes} B; slot F has ${BOSS_SLOT_F_BYTES}`);
    const sectors = Math.ceil(blockBytes / 128);
    const data = new Uint8Array(sectors * 128);
    data.set(region.lookTail, 0);
    data.set(bossFieldCode, bossFieldOffset);
    bossRegions[bossFieldSlot] = { ...region, fieldCodeBytes: bossFieldCode.length,
      runs: { ...region.runs, block: { address: BOSS_SLOT_F_ADDRESS, sectors, data } } };
  }
  // S5-4: a gravity build's code joins region 4's block after its look tail.
  if (bossGravityInclude !== null) {
    const from = bossFixedImageBytes + (bossFieldCode?.length ?? 0);
    const gravityCode = Buffer.from(bossLink.linked.outputs[`${bossBase}.bin`]).subarray(from,
      from + bossLink.labels.get("gravity_state_end") - bossLink.labels.get("gravity_hooks"));
    if (bossLink.labels.get("gravity_hooks") !== BOSS_SLOT_F_ADDRESS + bossFieldOffset) {
      throw new Error("S5-4: the well's hooks are not at BOSS_F_HOOK");
    }
    const region = bossRegions[bossGravitySlot];
    if (region.lookTail.length > bossFieldOffset) throw new Error("S5-4: region 4's look tail overruns BOSS_F_HOOK");
    const blockBytes = bossFieldOffset + gravityCode.length;
    if (blockBytes > BOSS_SLOT_F_BYTES) throw new Error(`S5-4: region 4's block is ${blockBytes} B; slot F has ${BOSS_SLOT_F_BYTES}`);
    const sectors = Math.ceil(blockBytes / 128);
    const data = new Uint8Array(sectors * 128);
    data.set(region.lookTail, 0);
    data.set(gravityCode, bossFieldOffset);
    bossRegions[bossGravitySlot] = { ...region, gravityCodeBytes: gravityCode.length,
      runs: { ...region.runs, block: { address: BOSS_SLOT_F_ADDRESS, sectors, data } } };
  }
  // S5-5: a rail build's code joins region 2's block after its look tail.
  if (bossRailInclude !== null) {
    const from = bossFixedImageBytes + (bossFieldCode?.length ?? 0) +
      (bossGravitySlot === null ? 0 : bossRegions[bossGravitySlot].gravityCodeBytes ?? 0);
    const railCodeBytes = bossLink.labels.get("__BOSS_R_CODE_SIZE__");
    const railDataBytes = bossLink.labels.get("__BOSS_R_DATA_SIZE__");
    const image = Buffer.from(bossLink.linked.outputs[`${bossBase}.bin`]);
    const railCode = image.subarray(from, from + railCodeBytes);
    // The data's memory area follows the code's in the image (no fill).
    const railDataFrom = from + railCodeBytes;
    const railData = image.subarray(railDataFrom, railDataFrom + railDataBytes);
    if (bossLink.labels.get("rail_hooks") !== BOSS_SLOT_F_ADDRESS + bossFieldOffset) {
      throw new Error("S5-5: the rails' hooks are not at BOSS_F_HOOK");
    }
    const region = bossRegions[bossRailSlot];
    if (region.lookTail.length > bossFieldOffset) throw new Error("S5-5: region 2's look tail overruns BOSS_F_HOOK");
    const blockBytes = bossFieldOffset + railCode.length;
    if (blockBytes > BOSS_SLOT_F_BYTES) throw new Error(`S5-5: region 2's block is ${blockBytes} B; slot F has ${BOSS_SLOT_F_BYTES}`);
    const sectors = Math.ceil(blockBytes / 128);
    const data = new Uint8Array(sectors * 128);
    data.set(region.lookTail, 0);
    data.set(railData, region.lookTail.length);
    data.set(railCode, bossFieldOffset);
    bossRegions[bossRailSlot] = { ...region, railCodeBytes: railCode.length, railDataBytes: railData.length,
      runs: { ...region.runs, block: { address: BOSS_SLOT_F_ADDRESS, sectors, data } } };
  }
  const bossSlotCCodeBytes = bossLink.labels.get("__BOSS_C_BSS_RUN__") - BOSS_SLOT_C_ADDRESS;
  const bossSlotCSectors = Math.ceil(bossSlotCCodeBytes / 128);
  const bossSlotDCodeBytes = bossLink.labels.get("__BOSS_D_BSS_RUN__") - BOSS_SLOT_D_ADDRESS;
  const bossSlotDSectors = Math.ceil(bossSlotDCodeBytes / 128);
  const bossSlotECodeBytes = (bossLink.labels.get("__BOSS_E_BSS_RUN__") ??
    bossLink.labels.get("__BOSS_SLOT_E_RAM_LAST__")) - BOSS_SLOT_E_ADDRESS;
  const bossSlotESectors = Math.ceil(bossSlotECodeBytes / 128);
  {
    const firstPass = bossLink.labels;
    bossRunsInclude = renderBossRuns(bossSlotCSectors, bossSlotDSectors, bossSlotESectors);
    bossLink = await linkBoss(bossRunsInclude);
    for (const [name, address] of firstPass) {
      if (bossLink.labels.get(name) !== address) {
        throw new Error(`M5b-S4a-i: relinking the boss with slot C's sector count moved ${name}`);
      }
    }
  }
  writeFile(path.join(buildDirectory, "boss-runs.inc"), bossRunsInclude);
  // audit-hardening: the head's expected folds, from the linked runs as they
  // will be on the disk; the relink may change only boss_head_sums (checked).
  const bossHeadSums = (() => {
    const image = Buffer.from(bossLink.linked.outputs[`${bossBase}.bin`]);
    const slotABytesForSums = capitalSlotImage.length;
    const installAt = slotABytesForSums;
    const slotCAt = installAt + bossInstallSectors * 128;
    const slotDAt = slotCAt + BOSS_SLOT_C_BYTES;
    const slotEAt = slotDAt + BOSS_SLOT_D_BYTES;
    const shared = Buffer.concat([
      image.subarray(installAt, installAt + bossInstallSectors * 128),
      image.subarray(slotCAt, slotCAt + bossSlotCSectors * 128),
      image.subarray(slotDAt, slotDAt + bossSlotDSectors * 128),
      image.subarray(slotEAt, slotEAt + bossSlotESectors * 128),
      image.subarray(image.length - BOSS_LANCE_PAGE_BYTES - BOSS_LANCE_BYTES,
        image.length - BOSS_LANCE_PAGE_BYTES),                  // M6: the lance run, after slot E
      image.subarray(image.length - BOSS_LANCE_PAGE_BYTES),     // §BL: its page 4 (slot H)
    ]);
    return Array.from({ length: bossRegionCount }, (_, index) => {
      const region = bossRegions[index];
      if (region === undefined) return null;
      return guardFold(Buffer.concat([shared, Buffer.from(region.runs.bandA.data),
        Buffer.from(region.runs.bandB.data), Buffer.from(region.runs.charset.data),
        Buffer.from(region.runs.block.data)]));
    });
  })();
  const bossSumsInclude = renderBossSums(bossHeadSums);
  {
    const firstPass = bossLink;
    bossLink = await linkBoss(bossRunsInclude, bossSumsInclude);
    for (const [name, address] of firstPass.labels) {
      if (bossLink.labels.get(name) !== address) {
        throw new Error(`audit-hardening: relinking the boss with its head's sums moved ${name}`);
      }
    }
    const before = firstPass.linked.outputs[`${bossBase}.bin`];
    const after = bossLink.linked.outputs[`${bossBase}.bin`];
    const table = bossLink.labels.get("boss_head_sums_lo") - slotAddress;
    for (let offset = 0; offset < after.length; offset += 1) {
      if (before[offset] !== after[offset] && !(offset >= table && offset < table + bossRegionCount * 2)) {
        throw new Error(`audit-hardening: the boss's sums changed byte $${(slotAddress + offset).toString(16)}`);
      }
    }
  }
  writeFile(path.join(buildDirectory, "boss-sums.inc"), bossSumsInclude);
  const bossAsmAssembled = bossLink.assembled;
  const bossLinked = bossLink.linked;
  const bossImage = Buffer.from(bossLinked.outputs[`${bossBase}.bin`]);
  const bossLabels = bossLink.labels;
  const bossSlotUsed = bossLabels.get("__BOSS_SLOT_RAM_LAST__") - slotAddress;
  const bossInstallUsed = bossLabels.get("__BOSS_INSTALL_RAM_LAST__") - bossInstallAddress;
  const bossSlotCUsed = bossLabels.get("__BOSS_SLOT_C_RAM_LAST__") - BOSS_SLOT_C_ADDRESS;
  // S5-1: the page's last ten bytes are the pinned HUD booster backup, so the
  // area's last byte is the page's; the bytes used are the segments' sum.
  const bossScratchUsed = ["BOSS_SCRATCH", "BOSS_BSS", "BOSS_HUD_BACKUP"]
    .reduce((sum, name) => sum + (bossLabels.get(`__${name}_SIZE__`) ?? 0), 0);
  const bossSlotDUsed = bossLabels.get("__BOSS_SLOT_D_RAM_LAST__") - BOSS_SLOT_D_ADDRESS;
  const bossSlotEUsed = bossLabels.get("__BOSS_SLOT_E_RAM_LAST__") - BOSS_SLOT_E_ADDRESS;
  const bossCodeSectors = Math.ceil(bossSlotUsed / 128);
  const slotABytes = capitalSlotImage.length;
  const installBytes = bossInstallSectors * 128;
  // feat/boss-order-scale (MEASURED, the L's first placement): the reader
  // writes whole sectors, so a slot's run must end inside its RAM area -
  // slot E's 576 B are 4.5 sectors, and a fifth sector wrote $4E40-$4E7F,
  // resident state (BROAD_STATE ... DIFFICULTY_SETTING), and the game broke.
  // The checks below only compared the sector count with ceil(bytes / 128).
  for (const [name, sectors, bytes] of [["C", bossSlotCSectors, BOSS_SLOT_C_BYTES],
    ["D", bossSlotDSectors, BOSS_SLOT_D_BYTES], ["E", bossSlotESectors, BOSS_SLOT_E_BYTES]]) {
    if (sectors * 128 > bytes) {
      throw new Error(`boss slot ${name}: ${sectors} sectors (${sectors * 128} B) overrun its ${bytes}-B area`);
    }
  }
  // M6 (owner decision BD 6): the lance run ends at $BBFF, inside its
  // sectors, and the window's record - the Light kernel link, its last part -
  // ends below it. When the window grows into the lance's RAM the build fails.
  const lanceUsed = bossLabels.get("__LANCE_BSS_RUN__") + bossLabels.get("__LANCE_BSS_SIZE__") - BOSS_LANCE_ADDRESS;
  if (bossLabels.get("__BOSS_LANCE_RAM_START__") !== BOSS_LANCE_ADDRESS) {
    throw new Error("M6: the lance's memory area is not at its address");
  }
  checkLanceLayout({ windowEnd: windowCEnd, address: BOSS_LANCE_ADDRESS,
    bytes: BOSS_LANCE_BYTES, used: lanceUsed, sector: bossLanceSector, sectors: BOSS_LANCE_SECTORS,
    reservationEnd: BOSS_LANCE_BASE_SECTOR + BOSS_LANCE_SECTORS });
  const lancePageUsed = bossLabels.get("__LANCE_PAGE_SIZE__");
  if (bossLabels.get("__BOSS_LANCE_PAGE_RAM_START__") !== BOSS_LANCE_PAGE_ADDRESS ||
    !(lancePageUsed > 0 && lancePageUsed <= BOSS_LANCE_PAGE_BYTES)) {
    throw new Error(`journal §BL: the lance's page 4 run is ${lancePageUsed} B; it lands in ${BOSS_LANCE_PAGE_BYTES}`);
  }
  if (bossImage.length !== bossFixedImageBytes + BOSS_LANCE_BYTES + BOSS_LANCE_PAGE_BYTES + (bossFieldCode?.length ?? 0) +
    (bossGravitySlot === null ? 0 : bossRegions[bossGravitySlot].gravityCodeBytes ?? 0) +
    (bossRailSlot === null ? 0 : (bossRegions[bossRailSlot].railCodeBytes ?? 0) +
      (bossRegions[bossRailSlot].railDataBytes ?? 0)) ||
    bossLabels.get("boss_entry_cold") !== BOSS_ENTRY_COLD_ADDRESS ||
    !(bossSlotEUsed > 0 && bossSlotEUsed <= BOSS_SLOT_E_BYTES) || bossSlotESectors > bossSlotEMaxSectors ||
    bossSlotESector + bossSlotEMaxSectors > bossReservationSector + bossReservationSectors ||
    !(bossSlotDUsed > 0 && bossSlotDUsed <= BOSS_SLOT_D_BYTES) || bossSlotDSectors > bossSlotDMaxSectors ||
    BOSS_SLOT_D_ADDRESS + BOSS_SLOT_D_BYTES !== BOSS_CLAIM.endExclusive ||
    bossSlotDSector + bossSlotDMaxSectors > bossReservationSector + bossReservationSectors ||
    !(bossSlotUsed > 0 && bossSlotUsed <= slotABytes) ||
    !(bossInstallUsed > 0 && bossInstallUsed <= installBytes) ||
    !(bossSlotCUsed > 0 && bossSlotCUsed <= BOSS_SLOT_C_BYTES) ||
    !(bossScratchUsed > 0 && bossScratchUsed <= BOSS_SCRATCH_BYTES) ||
    bossCodeSectors > bossCodeMaxSectors || bossSlotCSectors > bossSlotCMaxSectors ||
    bossLabels.get("boss_slot") !== slotAddress ||
    bossLabels.get("boss_install") !== bossInstallAddress ||
    bossLabels.get("boss_column_map") !== BOSS_SCRATCH_ADDRESS ||
    bossInstallAddress + installBytes > BOSS_STAGING_ADDRESS ||
    BOSS_SCRATCH_ADDRESS + BOSS_SCRATCH_BYTES !== BOSS_SLOT_D_ADDRESS) {
    throw new Error(`M5b-S4a-i: the boss overlay does not fit its homes: slot A ${bossSlotUsed} of ` +
      `${slotABytes} B, install ${bossInstallUsed} of ${installBytes} B, slot C ${bossSlotCUsed} of ` +
      `${BOSS_SLOT_C_BYTES} B, scratch ${bossScratchUsed} of ${BOSS_SCRATCH_BYTES} B, ` +
      `slot D ${bossSlotDUsed} of ${BOSS_SLOT_D_BYTES} B, slot E ${bossSlotEUsed} of ${BOSS_SLOT_E_BYTES} B`);
  }
  // The reader's directory names the boss code's sector count: relinked with
  // the linked count - one data byte, which moves no label (checked), as the
  // summary's count above.
  overlayDirectoryInclude = renderDirectory(summaryCodeSectors, bossCodeSectors);
  {
    const firstPass = sectorReaderLabels;
    sectorReaderModule = await linkSectorReader();
    sectorReaderLabels = parseViceLabels(sectorReaderModule.labels.toString("utf8"));
    for (const [name, address] of firstPass) {
      if (sectorReaderLabels.get(name) !== address) {
        throw new Error(`M5b-S4a-i: relinking the reader with the boss code's sector count moved ${name}`);
      }
    }
  }
  writeFile(path.join(buildDirectory, "overlay-directory.inc"), overlayDirectoryInclude);
  const bossCodeRun = { name: "boss-code", startSector: bossCodeSector, sectors: bossCodeSectors,
    destination: slotAddress, data: bossImage.subarray(0, bossCodeSectors * 128),
    file: "overlay-boss-code.bin" };
  const bossInstallRun = { name: "boss-install", startSector: bossInstallSector,
    sectors: bossInstallSectors, destination: bossInstallAddress,
    data: bossImage.subarray(slotABytes, slotABytes + installBytes), file: "overlay-boss-install.bin" };
  const bossSlotCRun = { name: "boss-slot-c", startSector: bossSlotCSector, sectors: bossSlotCSectors,
    destination: BOSS_SLOT_C_ADDRESS,
    data: bossImage.subarray(slotABytes + installBytes, slotABytes + installBytes + bossSlotCSectors * 128),
    file: "overlay-boss-slot-c.bin" };
  const slotDOffset = slotABytes + installBytes + BOSS_SLOT_C_BYTES;
  const bossSlotDRun = { name: "boss-slot-d", startSector: bossSlotDSector, sectors: bossSlotDSectors,
    destination: BOSS_SLOT_D_ADDRESS,
    data: bossImage.subarray(slotDOffset, slotDOffset + bossSlotDSectors * 128),
    file: "overlay-boss-slot-d.bin" };
  // feat/interceptor-armour (owner answer of 2026-10-12, placement C): the
  // boss entry's cold tail, the last area of the boss image, rides in every
  // region's theme run at BOSS_ENTRY_COLD_OFFSET (zero there until now).
  // (S5-3: a field build's slot F code follows it in the image.)
  const bossEntryCold = bossImage.subarray(bossFixedImageBytes - BOSS_ENTRY_COLD_BYTES, bossFixedImageBytes);
  // feat/boss-banners (owner decisions AL 2 and AY): each region's banner run -
  // the boss link's banner area as linked (the screen, its head, the rest of
  // the set-up, then the reads' load image), the region's head written into it
  // (the title, the bar's step, the run's other sectors and their fold) and its
  // packed picture behind it (scripts/boss-banner.mjs) - 10 sectors a region
  // from 280; the region's theme run names its screen's sectors (its spec: the
  // first sector, BANNER_SCREEN_SECTORS, their fold; the owner's smoke of
  // 2026-10-18), and the bar's step is the region's sectors after it.
  const bannerAreaOffset = bossFixedImageBytes - BOSS_ENTRY_COLD_BYTES - BANNER_RUN_MAX_SECTORS * 128;
  const bannerCodeBytes = bossLabels.get("boss_banner_data") - BANNER_RUN_ADDRESS;
  const bannerHeadOffset = bossLabels.get("boss_banner_head") - BANNER_RUN_ADDRESS;
  if (bossLabels.get("boss_banner") !== BANNER_RUN_ADDRESS || !(bannerCodeBytes > 0) ||
    bossLabels.get("__BOSS_BANNER_RAM_LAST__") > BANNER_RUN_ADDRESS + bannerCodeBytes ||
    !(bannerHeadOffset > 0) || bossLabels.get("__BOSS_BANNER_HEAD_SIZE__") !== BANNER_HEAD_BYTES) {
    throw new Error("boss-banners: the banner's screen must start the banner area, its head follow it and the picture end it");
  }
  const bannerCode = bossImage.subarray(bannerAreaOffset, bannerAreaOffset + bannerCodeBytes);
  const bossDataSectorsOf = (region) => bossCodeSectors + bossInstallSectors + bossSlotCSectors +
    bossSlotDSectors + bossSlotESectors + BOSS_LANCE_RUNS_SECTORS + BOSS_BAND_A_SECTORS + BOSS_BAND_B_SECTORS +
    region.runs.charset.sectors + region.runs.block.sectors;
  const bossBanners = bossRegions.map((region, index) => {
    const banner = compileBossBanner({ rootDirectory, bossDirectory: `region-${bossOrder[index]}`,
      name: region.name, regionIndex: index, bossDataSectors: bossDataSectorsOf(region) });
    const run = layoutBossBannerRun({ code: bannerCode, headOffset: bannerHeadOffset, head: banner.head,
      packed: banner.packed, fold: guardFold });
    if (run.sectors > BANNER_RUN_MAX_SECTORS) {
      throw new Error(`boss-banners: region ${index + 1}'s banner run is ${run.bytes} B; it lands in ` +
        `${BANNER_RUN_MAX_SECTORS * 128} (${BANNER_RUN_MAX_SECTORS} sectors)`);
    }
    return { ...banner, pictureBytes: banner.bytes, blockBytes: banner.packed.length, bytes: run.bytes,
      sectors: run.sectors, data: run.data, screenSectors: BANNER_SCREEN_SECTORS, lateSectors: run.lateSectors,
      screenFold: run.screenFold, bossDataSectors: bossDataSectorsOf(region),
      startSector: BANNER_BASE_SECTOR + index * BANNER_REGION_SECTORS };
  });
  const regionRunData = (region, run, index) => {
    if (run === "banner") return bossBanners[index].data;
    const data = Buffer.from(region.runs[run].data);
    if (run === "theme") {
      if (data.subarray(BOSS_ENTRY_COLD_OFFSET, BOSS_BANNER_SPEC_OFFSET + BOSS_BANNER_SPEC_BYTES).some((byte) => byte !== 0)) {
        throw new Error(`interceptor-armour: region ${region.name}'s theme run is not empty at the entry's cold tail`);
      }
      data.set(bossEntryCold, BOSS_ENTRY_COLD_OFFSET);
      const banner = bossBanners[index];
      data.set([banner.startSector & 0xff, banner.startSector >> 8, banner.screenSectors,
        banner.screenFold.lo, banner.screenFold.hi], BOSS_BANNER_SPEC_OFFSET);
    }
    return data;
  };
  const regionRunSectors = (region, run, index) => (run === "banner" ? bossBanners[index].sectors : region.runs[run].sectors);
  const regionRunStart = (index, run) => (run === "banner" ? bossBanners[index].startSector : bossRegionRunSector(index, run));
  const regionRunAddress = (region, run) => (run === "banner" ? BANNER_RUN_ADDRESS : region.runs[run].address);
  const bossRegionRuns = bossRegions.flatMap((region, index) => ["theme", "banner", "bandA", "bandB", "charset", "block"]
    .map((run) => ({
      name: `boss-region-${index + 1}-${run.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
      startSector: regionRunStart(index, run), sectors: regionRunSectors(region, run, index),
      destination: regionRunAddress(region, run), data: regionRunData(region, run, index),
      file: `boss-region-${index + 1}-${run.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}.bin`,
      region: index + 1,
    })));
  for (const region of bossRegions) {
    if (region.runs.charset.sectors > BOSS_CHARSET_MAX_SECTORS) {
      throw new Error(`M5b-S4a-i: region ${region.name}'s charset is ${region.runs.charset.sectors} sectors`);
    }
  }
  const slotEOffset = slotDOffset + BOSS_SLOT_D_BYTES;
  const bossSlotERun = { name: "boss-slot-e", startSector: bossSlotESector, sectors: bossSlotESectors,
    destination: BOSS_SLOT_E_ADDRESS,
    data: bossImage.subarray(slotEOffset, slotEOffset + bossSlotESectors * 128),
    file: "overlay-boss-slot-e.bin" };
  const bossLanceRun = { name: "boss-lance", startSector: bossLanceSector, sectors: BOSS_LANCE_SECTORS,
    destination: BOSS_LANCE_ADDRESS,
    data: bossImage.subarray(bossImage.length - BOSS_LANCE_PAGE_BYTES - BOSS_LANCE_BYTES,
      bossImage.length - BOSS_LANCE_PAGE_BYTES),
    file: "overlay-boss-lance.bin" };
  const bossLancePageRun = { name: "boss-lance-page", startSector: BOSS_LANCE_PAGE_SECTOR,
    sectors: BOSS_LANCE_PAGE_SECTORS, destination: BOSS_LANCE_PAGE_ADDRESS,
    data: bossImage.subarray(bossImage.length - BOSS_LANCE_PAGE_BYTES), file: "overlay-boss-lance-page.bin" };
  const bossDeathRuns = [
    { name: "boss-death-bootstrap", startSector: 720, sectors: 4, destination: 0x5200,
      data: bossDeath.bootData, file: "boss-death-boot.bin" },
    { name: "boss-death-engine", startSector: 724, sectors: bossDeath.sectors, destination: 0x1000,
      data: bossDeath.data, file: "boss-death-engine.bin" },
  ];
  const bossDiskRuns = [...bossDeathRuns, bossCodeRun, bossInstallRun, bossSlotCRun, bossSlotDRun, bossSlotERun, bossLanceRun,
    bossLancePageRun,
    ...bossRegionRuns];
  const bossRegionAreaEnd = bossRegionBaseSector + bossRegionCount * BOSS_REGION_SECTORS;
  for (const run of bossDiskRuns) {
    const inCode = run.startSector >= bossReservationSector &&
      run.startSector + run.sectors <= bossReservationSector + bossReservationSectors;
    const inRegion = run.region !== undefined && (run.name.endsWith("-block")
      ? run.startSector >= BOSS_BLOCK_BASE_SECTOR + (run.region - 1) * BOSS_BLOCK_SECTORS &&
        run.startSector + run.sectors <= BOSS_BLOCK_BASE_SECTOR + run.region * BOSS_BLOCK_SECTORS
      : run.name.endsWith("-banner")
      ? run.startSector >= BANNER_BASE_SECTOR + (run.region - 1) * BANNER_REGION_SECTORS &&
        run.startSector + run.sectors <= BANNER_BASE_SECTOR + run.region * BANNER_REGION_SECTORS &&
        BANNER_BASE_SECTOR + bossRegionCount * BANNER_REGION_SECTORS <= levelBaseSector
      : run.startSector >= bossRegionBaseSector + (run.region - 1) * BOSS_REGION_SECTORS &&
        run.startSector + run.sectors <= bossRegionBaseSector + run.region * BOSS_REGION_SECTORS);
    // M6 (journal §BG): the lance run has its own reservation.
    const inLance = (run.name === "boss-lance" && run.startSector === BOSS_LANCE_BASE_SECTOR &&
      run.sectors === BOSS_LANCE_SECTORS) || (run.name === "boss-lance-page" &&
      run.startSector === BOSS_LANCE_PAGE_SECTOR && run.sectors === BOSS_LANCE_PAGE_SECTORS);
    const inDeath = run.name.startsWith("boss-death-") && run.startSector >= 720 &&
      run.startSector + run.sectors <= 752;
    if (run.data.length !== run.sectors * 128 || !(run.region === undefined ? inCode || inLance || inDeath : inRegion) ||
      run.startSector + run.sectors - 1 > (inDeath ? 1040 : chunkLoaderConstants.atrSectors)) {
      throw new Error(`M5b-S4a-i: the boss run ${run.name} leaves its reservation`);
    }
    for (const other of [...levelRuns.map((level) => ({ startSector: level.startSector,
      sectors: levelBufferSectors })), ...overlayRuns, ...summaryArtRuns,
      { startSector: summaryCodeSector, sectors: summaryCodeMaxSectors },
      { startSector: campaignSector, sectors: campaignReservedSectors },
      { startSector: saveRecordSector, sectors: 1 }]) {
      if (run.startSector < other.startSector + other.sectors &&
        other.startSector < run.startSector + run.sectors) {
        throw new Error(`M5b-S4a-i: the boss run ${run.name} overlaps sector ${other.startSector}`);
      }
    }
    writeFile(path.join(buildDirectory, run.file), run.data);
  }
  if (bossRegionAreaEnd - 1 > chunkLoaderConstants.atrSectors ||
    BOSS_BLOCK_BASE_SECTOR < bossRegionAreaEnd ||
    BOSS_BLOCK_BASE_SECTOR + bossRegionCount * BOSS_BLOCK_SECTORS - 1 > chunkLoaderConstants.atrSectors) {
    throw new Error("M5b-S4a-i / S5-1: four regions and their blocks do not fit the disk");
  }
  for (const region of bossRegions) {
    if (region.runs.block.sectors > BOSS_BLOCK_SECTORS ||
      region.runs.block.sectors * 128 > BOSS_SLOT_F_BYTES) {
      throw new Error(`S5-1: region ${region.name}'s block is ${region.runs.block.sectors} sectors`);
    }
  }
  writeFile(path.join(buildDirectory, "boss.bin"), bossImage);
  writeFile(path.join(buildDirectory, "boss.lbl"), bossLinked.outputs[`${bossBase}.lbl`]);
  // VS65-37 (VS65-33's placement rule): hole B holds fighter-only code
  // (life_pick, life_enter, boss_enter_read, level_look_hook). Every boss's
  // band A lands over it, so no boss-side link may resolve a symbol into it.
  const holeB = levelTails.find((tail) => tail.name === "B");
  for (const [file, text] of [["boss.lbl", Buffer.from(bossLinked.outputs[`${bossBase}.lbl`])],
    ...["boss-death.lbl", "boss-death-boot.lbl"].map((name) =>
      [name, fs.readFileSync(path.join(buildDirectory, name))])]) {
    for (const [name, address] of parseViceLabels(text.toString("utf8"))) {
      if (address >= holeB.address && address < holeB.address + holeB.capacityBytes) {
        throw new Error(`VS65-37: ${file} resolves ${name} to $${address.toString(16)}, ` +
          "inside LIFE hole B: boss code must never call into it");
      }
    }
  }
  writeFile(path.join(buildDirectory, "boss.map"), bossLinked.outputs[`${bossBase}.map`]);
  writeFile(path.join(buildDirectory, "boss.lst"), bossAsmAssembled.outputs[`${bossBase}.lst`]);
  writeFile(path.join(buildDirectory, "boss-c.lst"), bossCAssembled.outputs[`${bossBase}-c.lst`]);
  writeFile(path.join(buildDirectory, "boss-lance-c.lst"), lanceCAssembled.outputs[`${bossBase}-lance-c.lst`]);
  const summaryCodeRun = {
    startSector: summaryCodeSector,
    sectors: summaryCodeSectors,
    data: Buffer.concat([levelSummaryModule.raw,
      Buffer.alloc(summaryCodeSectors * 128 - levelSummaryModule.raw.length)]),
  };
  const summaryDiskRuns = [summaryCodeRun, campaignDiskRun, ...summaryArtRuns];
  for (const run of summaryDiskRuns) {
    const last = run.startSector + run.sectors - 1;
    if (run.data.length > run.sectors * 128 || last > chunkLoaderConstants.atrSectors) {
      throw new Error(`M5a-S2: a summary run at sector ${run.startSector} does not fit`);
    }
    if (run.startSector <= saveRecordSector && saveRecordSector <= last) {
      throw new Error(`M5a-S2: a summary run at sector ${run.startSector} covers the save record`);
    }
    for (const other of [...levelRuns.map((level) => ({ startSector: level.startSector,
      sectors: levelBufferSectors })), ...overlayRuns, { startSector: 528, sectors: 56 }]) {
      if (run.startSector < other.startSector + other.sectors &&
        other.startSector < last + 1) {
        throw new Error(`M5a-S2: a summary run at sector ${run.startSector} overlaps sector ` +
          `${other.startSector}`);
      }
    }
  }
  writeFile(path.join(buildDirectory, "level-summary.bin"), levelSummaryModule.raw);
  for (const run of summaryArtRuns) writeFile(path.join(buildDirectory, run.file), run.data);

  // The demo returns through the menu tail, whose checked image supplies
  // its expected fold. Both entry addresses are pinned by the assembly.
  const attractCapacity = attractSectors * 128;
  const menuRun = overlayRuns.find(run => run.index === OVERLAY_MENU);
  const menuOffset = attractMenuAddress - menuRun.destination;
  if (attractSector !== dockSector + dockSectors ||
      attractSector + attractSectors !== m6BaseSector + m6ReservedSectors ||
      attractAddress !== labels.get("PAUSE_SCREEN_BACKUP") ||
      attractAddress + attractCapacity > labels.get("PAUSE_SCREEN_BACKUP") + labels.get("PAUSE_SCREEN_BYTES") ||
      menuOffset !== menuOverlayBytes) {
    throw new Error("M6 attract exceeds its pause backing or post-menu allocation");
  }

  const attractMenuNames = [
    "game_state", "STATE_MAIN_MENU", "SKSTAT", "KBCODE", "STICK0",
    "sector_reader_blank", "music_stop", "guard_reset", "sr_sector_hi",
    "sr_sector_lo", "sr_sectors_left", "sr_dst", "sector_reader_read_sectors",
    "guard_compare", "frontend_menu_ready", "frontend_loop", "enter_main_menu",
  ];
  const attractSymbols = new Map([
    ...labels, ...sectorReaderLabels, ...lightKernelLabels, ...lifetimeLabels,
    ...parseViceLabels(levelSummaryModule.labels.toString()), ...directorLabels,
  ]);
  const linkAttractMenu = fold => buildResidentModule({
    sourcePath: path.join(rootDirectory, "src/hybrid/attract-menu.s"),
    configPath: path.join(rootDirectory, "cfg/attract-menu.cfg"),
    stem: "attract-menu",
    extraInputs: {
      "/project/build/attract-abi.inc": attractAbiInclude,
      "/project/build/attract-links.inc": labelInclude(attractSymbols, attractMenuNames),
      "/project/build/attract-fold.inc": Buffer.from(`ATTRACT_FOLD = ${fold}\n`),
    },
  });
  const levelOneFold = summaryLevelSums[0].sum ?? { lo: 0, hi: 0 };
  const attractModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src/hybrid/attract.s"),
    configPath: path.join(rootDirectory, "cfg/attract.cfg"),
    stem: "attract",
    extraInputs: {
      "/project/build/attract-abi.inc": attractAbiInclude,
      "/project/build/attract-links.inc": Buffer.concat([
        labelInclude(attractSymbols, [
          ...attractMenuNames, "TRIG0", "CONSOL",
          "src_ptr", "DIFFICULTY_MEDIUM", "DIFFICULTY_SETTING", "start_gameplay", "L2_DISARM",
          "sr_summary_resident", "campaign_load_guard", "sr_slot_a_overlaid",
          "summary_boss_restore", "sector_reader_restore_if_overlaid", "sector_reader_load",
          "sector_reader_read_run", "sector_reader_frame_tick", "attract_sio_tick_first",
          "attract_sio_tick_poll", "init_screen", "SCREEN", "PLAYER_LIFECYCLE",
          "begin_fighter_projectile_frame", "attract_begin_frame_call", "attract_init_call", "main_loop_option_poll",
          "read_input", "attract_fire_gate_read", "attract_weapon_fire_read", "attract_death_call",
          "attract_advance_jump", "_cc2_advance", "CAMPAIGN_INIT_SCREEN", "CAMPAIGN_DEATH",
          "score_bcd_lo", "score_bcd_hi", "score_bcd_top", "PLAYER_LIVES", "BOOST_STATE", "BOOST_TIMER_LO",
          "BOOST_TIMER_HI", "rng_state", "STAR_RNG_STATE", "ENTITY_RNG_STATE", "BROAD_PLAYER_HEALTH",
        ]),
        Buffer.from(`CAMPAIGN_LOAD_GUARD = ${attractSymbols.get("campaign_load_guard")}\n` +
          `LEVEL_BUFFER = ${levelBufferAddress}\nDOCK_DATA = ${dockData}\nATTRACT_LEVEL_FOLD = ${(levelOneFold.hi << 8) | levelOneFold.lo}\n`),
      ]),
    },
  });
  const attractDiskRun = {
    startSector: attractSector, sectors: attractSectors, destination: attractAddress,
    data: Buffer.concat([attractModule.raw, Buffer.alloc(attractCapacity - attractModule.raw.length)]),
    file: "attract.bin",
  };
  const attractFold = guardFold(attractDiskRun.data);
  const attractMenu = await linkAttractMenu((attractFold.hi << 8) | attractFold.lo);
  if (parseViceLabels(attractMenu.labels.toString()).get("attract_menu_key") !== attractAbi.get("ATTRACT_MENU_KEY")) {
    throw new Error("C1 attract key latch pin moved");
  }
  if (attractMenu.raw.length > attractAbi.get("ATTRACT_MENU_BUDGET") ||
      menuOffset + attractMenu.raw.length > menuRun.data.length ||
      attractModule.raw.length > attractAbi.get("ATTRACT_BUDGET")) {
    throw new Error("M6 attract byte or menu return pin gate failed");
  }
  attractMenu.raw.copy(menuRun.data, menuOffset);
  writeFile(path.join(buildDirectory, menuRun.file), menuRun.data);
  writeFile(path.join(buildDirectory, attractDiskRun.file), attractDiskRun.data);
  for (const [name, module] of [["attract", attractModule], ["attract-menu", attractMenu]]) {
    writeFile(path.join(buildDirectory, `${name}.lbl`), module.labels);
    writeFile(path.join(buildDirectory, `${name}.map`), module.map);
    writeFile(path.join(buildDirectory, `${name}.lst`), module.listing);
    writeFile(path.join(buildDirectory, `${name}.o`), module.object);
  }

  // audit-hardening (AUD-01 / AUD-02, owner Q1-Q2): the identity sector, and
  // the resident guard's expected value of every directory entry's run, from
  // the runs exactly as they go on the disk. The Light kernel relinks with
  // them: no label may move and no byte outside guard_sums may change.
  const identitySectorData = renderIdentitySector(diskLayout);
  for (const other of [...levelRuns.map((level) => ({ startSector: level.startSector,
    sectors: levelBufferSectors })), ...overlayRuns, ...summaryArtRuns, ...bossDiskRuns,
  { startSector: summaryCodeSector, sectors: summaryCodeMaxSectors },
  { startSector: saveRecordSector, sectors: 1 }]) {
    if (identitySectorNumber >= other.startSector && identitySectorNumber < other.startSector + other.sectors) {
      throw new Error(`audit-hardening: the identity sector ${identitySectorNumber} is inside the run at ${other.startSector}`);
    }
  }
  const themeRun = (index) => bossRegionRuns.find((run) => run.region === index + 1 && run.name.endsWith("-theme"));
  const diskGuardRuns = OVERLAY_DIRECTORY.map((_, index) => {
    if (index === 0) return overlayRuns[0].data;
    if (index === OVERLAY_BOSS_CODE) return bossCodeRun.data;
    if (index >= OVERLAY_BOSS_REGION && index < OVERLAY_BOSS_REGION + bossRegionCount) {
      return themeRun(index - OVERLAY_BOSS_REGION)?.data ?? null;
    }
    if (index === OVERLAY_SUMMARY_ART) return summaryArtRuns[0].data;
    if (index === OVERLAY_SAVE_RECORD) return null;
    if (index === OVERLAY_SUMMARY_CODE) return summaryCodeRun.data;
    if (index === OVERLAY_IDENTITY) return identitySectorData;
    if (index === OVERLAY_CAMPAIGN) return campaignDiskRun.data;
    if (index === OVERLAY_MENU || index === OVERLAY_L2 || index === OVERLAY_CONTENT) return overlayRuns.find((run) => run.index === index).data;
    throw new Error(`audit-hardening: no run for directory entry ${index}`);
  });
  const diskGuardSums = diskGuardRuns.map((data) => (data === null ? null : guardFold(data)));
  const diskGuardInclude = renderDiskGuardInclude(diskGuardSums);
  {
    const firstPass = lightKernelModule;
    const firstLabels = parseViceLabels(firstPass.labels.toString("utf8"));
    lightKernelModule = await linkLightKernel(diskGuardInclude);
    const relinkedLabels = parseViceLabels(lightKernelModule.labels.toString("utf8"));
    for (const [name, address] of firstLabels) {
      if (relinkedLabels.get(name) !== address) {
        throw new Error(`audit-hardening: relinking the Light kernel with the guard's sums moved ${name}`);
      }
    }
    const table = relinkedLabels.get("guard_sums") - lightKernelAddress;
    if (lightKernelModule.raw.length !== firstPass.raw.length) {
      throw new Error("audit-hardening: the guard's sums changed the Light kernel's size");
    }
    for (let offset = 0; offset < firstPass.raw.length; offset += 1) {
      if (firstPass.raw[offset] !== lightKernelModule.raw[offset] &&
        !(offset >= table && offset < table + OVERLAY_L2 * 2)) {
        throw new Error(`audit-hardening: the guard's sums changed byte $${(lightKernelAddress + offset).toString(16)}`);
      }
    }
    // VS65-33: the level images already carry the first pass's LIFE bytes.
    if (!lightKernelLevelTails(lightKernelModule).every((tail, index) => tail.data.equals(levelTails[index].data))) {
      throw new Error("VS65-33: relinking the Light kernel changed the LIFE bytes the level images carry");
    }
  }
  writeFile(path.join(buildDirectory, "disk-guard-sums.inc"), diskGuardInclude);
  if (sectorReaderModule.raw.length > sectorReaderCapacityBytes) {
    throw new Error(`4.3 sector reader exceeds $A000-$A5FF: ` +
      `${sectorReaderModule.raw.length} of ${sectorReaderCapacityBytes} B`);
  }
  for (const run of levelRuns) {
    if (run.sectors < 1 || run.sectors > levelBufferSectors) {
      throw new Error(`4.3 level ${run.id} is ${run.sectors} sectors; the buffer holds ` +
        `${levelBufferSectors}`);
    }
    if (run.startSector < 1 ||
      run.startSector + run.sectors - 1 > chunkLoaderConstants.atrSectors) {
      throw new Error(`4.3 level ${run.id} runs outside sectors 1..` +
        `${chunkLoaderConstants.atrSectors}`);
    }
    for (const other of levelRuns) {
      if (other === run) continue;
      if (run.startSector < other.startSector + other.sectors &&
        other.startSector < run.startSector + run.sectors) {
        throw new Error(`4.3 level runs ${run.id} and ${other.id} overlap`);
      }
    }
  }
  if (capitalPlayerCollisionModule.raw.length > 0x21) {
    throw new Error(`Capital/player collision module exceeds $8B67-$8B87: ` +
      `${capitalPlayerCollisionModule.raw.length} B`);
  }
  if (weaponPickupRuntimeAddress + pickupCodeRuntime.length !==
    capitalPlayerCollisionAddress) {
    throw new Error("Capital/player collision does not immediately follow pickup runtime: " +
      `$${(weaponPickupRuntimeAddress + pickupCodeRuntime.length).toString(16)} != ` +
      `$${capitalPlayerCollisionAddress.toString(16)}`);
  }
  const weaponPickupPhaseRuntime = Buffer.concat([
    pickupCodeRuntime, capitalPlayerCollisionModule.raw,
  ]);
  const packedPickupStream = packBroadsideLzss(weaponPickupPhaseRuntime);
  // The resident window's independent stream follows in the same raw record;
  // the boot decoder expands it with a second destination (step 4.3).
  const residentWindowSegment = directorModule.windowSegment ?? null;
  const packedWeaponPickupPhaseBank = residentWindowSegment === null ? packedPickupStream :
    Buffer.concat([packedPickupStream, residentWindowSegment.packed]);
  if (!unpackBroadsideLzss(packedWeaponPickupPhaseBank).equals(weaponPickupPhaseRuntime) ||
    (residentWindowSegment !== null && !unpackBroadsideLzss(
      packedWeaponPickupPhaseBank.subarray(packedPickupStream.length))
      .equals(residentWindowSegment.data))) {
    throw new Error("Weapon-pickup phase runtime LZSS round trip failed");
  }
  if (packedWeaponPickupPhaseBank.length > weaponPickupPackedCapacityBytes) {
    throw new Error(`Packed pickup runtime ${packedWeaponPickupPhaseBank.length} B from ` +
      `${pickupCodeBytes} B code plus ${capitalPlayerCollisionModule.raw.length} B collision ` +
      `exceeds the reviewed ${weaponPickupPackedCapacityBytes} B cold staging range; ` +
      `BROADSIDE=${broadsideRuntimeBytes} B, ENTITY_CODE=${entityCodeBytes} B`);
  }
  const bootStage2Runtime = Buffer.from(linkedPayload.subarray(
    bootStage2FileOffset,
    bootStage2FileOffset + bootStage2Bytes,
  ));
  if (bootStage2Runtime.length !== bootStage2Bytes) {
    throw new Error("Linked BOOT_STAGE2 bytes are truncated");
  }
  const bootSplashRuntime = Buffer.from(linkedPayload.subarray(
    bootStage2FileOffset + (bootSplashLoadAddress - bootStage2LoadAddress),
    bootStage2FileOffset + (bootSplashLoadAddress - bootStage2LoadAddress) + bootSplashBytes,
  ));
  if (bootSplashRuntime.length !== bootSplashBytes) {
    throw new Error("Linked BOOT_SPLASH bytes are truncated");
  }

  const starfieldSplit = splitStarfieldStreams(starfieldRuntime, starfieldStagingStreams);
  const packedStarfieldRuntime = Buffer.concat(starfieldSplit.streams.map(({ packed }) => packed));
  if (!Buffer.concat(starfieldSplit.streams.map(({ packed }) => unpackBroadsideLzss(packed)))
    .equals(starfieldRuntime)) {
    throw new Error("Starfield two-stream LZSS round trip failed");
  }
  const packedEntityCodeRuntime = packBroadsideLzss(entityCodeRuntime);
  if (!unpackBroadsideLzss(packedEntityCodeRuntime).equals(entityCodeRuntime)) {
    throw new Error("ENTITY_CODE LZSS round trip failed");
  }
  const entitySpawnDebrisAddress = labels.get("entity_spawn_debris");
  if (!Number.isInteger(entitySpawnDebrisAddress)) {
    throw new Error("Linked entity_spawn_debris symbol is missing");
  }
  // Integration glue is assembled as a separately linked resident module.
  // Derive its one cross-module debris entry from the authoritative main link
  // instead of copying a relocatable ENTITY_CODE address into its source.
  const integrationAbiInclude = Buffer.from(
    `entity_spawn_debris = $${entitySpawnDebrisAddress.toString(16).toUpperCase()}\n`,
  );
  const glueModule = await buildResidentModule({
    sourcePath: path.join(rootDirectory, "src", "integration-glue.s"),
    configPath: path.join(rootDirectory, "cfg", "integration-glue.cfg"),
    stem: "integration-glue",
    extraInputs: {
      "/project/build/capital-hulls.inc": capitalHullsInclude,
      "/project/build/integration-abi.inc": integrationAbiInclude,
      "/project/build/asteroid-bonus-abi.inc": asteroidBonusAbiInclude,
      "/project/build/director-abi.inc": directorAbiInclude,
    },
  });
  if (asmDirectorBaseline && (directorModule.raw.length !== expectedDirectorRawBytes ||
    directorModule.packed.length !== expectedDirectorPackedBytes)) {
    throw new Error(`Encounter Director size changed: ${directorModule.raw.length} raw / ` +
      `${directorModule.packed.length} packed`);
  }
  if (glueModule.raw.length !== expectedGlueRawBytes ||
    glueModule.packed.length !== expectedGluePackedBytes) {
    throw new Error(`Integration glue size changed: ${glueModule.raw.length} raw / ` +
      `${glueModule.packed.length} packed`);
  }
  const mergedColdRecord = attachGlueToLowRecord(directorModule, glueModule.raw);
  for (const stream of starfieldSplit.streams) {
    if (stream.packed.length > stream.capacityBytes) {
      throw new Error(`Packed starfield stream ${stream.id} is ${stream.packed.length} B; its ` +
        `staging window at $${stream.address.toString(16)} holds ${stream.capacityBytes} B`);
    }
  }
  if (packedStarfieldRuntime.length > starfieldPackedTotalHardGateBytes) {
    throw new Error(`Packed starfield total ${packedStarfieldRuntime.length} B exceeds the reviewed ` +
      `${starfieldPackedTotalHardGateBytes} B two-stream hard gate (baseline ` +
      `${starfieldPackedTotalBaselineBytes} B)`);
  }
  const [starfieldStreamA, starfieldStreamB] = starfieldSplit.streams;
  if (broadsideRunAddress + broadsideRuntimeReservedBytes > starfieldStreamA.address ||
    starfieldStreamA.address + starfieldStreamA.capacityBytes > hybridArenaAddress) {
    throw new Error("Starfield stream A staging overlaps BROADSIDE or HYBRID_C_ARENA");
  }
  if (starfieldStreamB.address < glueHoldingAddress + expectedGlueRawBytes ||
    starfieldStreamB.address < packedResidentStagingAddress ||
    starfieldStreamB.address + starfieldStreamB.capacityBytes > residentWindowAddress ||
    starfieldStreamB.address + starfieldStreamB.capacityBytes >
      starfieldStreamB.idleWindowEndExclusive) {
    throw new Error("Starfield stream B staging overlaps the GLUE hold or the $8602 resident window");
  }
  const loaderPackedEnd = loaderPackedAddress + loaderAsset.packedBitmap.length;
  const loaderBitmapEnd = loaderAsset.bitmapAddress + loaderAsset.bitmapBytes.length;
  for (const stream of starfieldSplit.streams) {
    const stagingEnd = stream.address + stream.capacityBytes;
    if (stream.address < loaderPackedEnd && stagingEnd > loaderPackedAddress ||
      stream.address < loaderBitmapEnd && stagingEnd > loaderAsset.bitmapAddress ||
      stagingEnd > 0xa000) {
      throw new Error(`Starfield stream ${stream.id} staging overlaps loader source, bitmap destination or ROM`);
    }
  }
  const residentMain = Buffer.from(
    linkedPayload.subarray(0, broadsideLoadAddress - loadAddress),
  );
  const residentPrefixBytes = residentRuntimeSuffixAddress - loadAddress;
  const residentRuntimeSuffix = Buffer.from(residentMain.subarray(residentPrefixBytes));
  const packedResidentRuntime = packBroadsideLzss(residentRuntimeSuffix);
  if (!unpackBroadsideLzss(packedResidentRuntime).equals(residentRuntimeSuffix)) {
    throw new Error("Resident runtime suffix LZSS round trip failed");
  }

  const residentPackedSourceAddress = loadAddress + residentPrefixBytes + bootStage2Runtime.length;
  const broadsidePackedSourceAddress = packedResidentStagingAddress;
  // L1 removes frontend data from the initial block. Keep stream A above
  // $3FFF: it is copied only after resident expansion rewrites MAIN.
  const starfieldSourcePad = Buffer.alloc(Math.max(0, 0x4000 -
    (residentPackedSourceAddress + packedResidentRuntime.length)));
  const packedStarfieldAddress = residentPackedSourceAddress +
    packedResidentRuntime.length + starfieldSourcePad.length;
  const a2KernelSourceAddress = packedStarfieldAddress + packedStarfieldRuntime.length;
  const entityPackedSourceAddress = a2KernelSourceAddress + a2KernelRuntime.length;
  const entityStagedSourceAddress = entityPackedStagingAddress;
  const entityStagedEndAddress = entityStagedSourceAddress + packedEntityCodeRuntime.length;
  const initialPackedSourcesEnd = entityPackedSourceAddress + packedEntityCodeRuntime.length;
  // The splash blob's transported address, patched into the two `lda abs,x`
  // operands of copy_boot_splash_blob. The stage-2 entry reads it here, ahead
  // of every other write the boot makes, so no later stage can have touched it.
  const bootSplashSourceAddress = initialPackedSourcesEnd;
  for (const [operand, address] of [
    [bootSplashSourceOperand, bootSplashSourceAddress],
    [bootSplashSourceHighOperand, bootSplashSourceAddress + 0x0100],
  ]) {
    const offset = operand + 1 - bootStage2RunAddress;
    if (offset < 1 || offset + 2 > bootStage2Runtime.length) {
      throw new Error("the boot splash copy operands do not lie inside BOOT_STAGE2");
    }
    bootStage2Runtime.writeUInt16LE(address, offset);
  }
  const initialPackedSourcesLastAddress = initialPackedSourcesEnd - 1;
  const glueStagingEndAddress = glueStagingAddress + glueModule.raw.length;
  const packedStarfieldEndAddress = packedStarfieldAddress + packedStarfieldRuntime.length;
  if (packedStarfieldEndAddress > weaponPickupColdStagingAddress) {
    throw new Error(
      `Packed STARFIELD $${packedStarfieldAddress.toString(16)}-$${
        (packedStarfieldEndAddress - 1).toString(16)} overlaps pickup staging from $${
        weaponPickupColdStagingAddress.toString(16)}`,
    );
  }
  const packedStarfieldToPickupMarginBytes =
    weaponPickupColdStagingAddress - packedStarfieldEndAddress;
  // 4.5M-M2 cold placement (measured against this build, not the plan).
  const packedResidentStagingEndExclusive =
    packedResidentStagingAddress + packedResidentRuntime.length;
  const mergedColdRecordEndExclusive = mergedColdRecord === null ? null :
    coldLowGlueRecordAddress + mergedColdRecord.transportData.length;
  if (mergedColdRecord !== null && (
    packedResidentStagingEndExclusive > coldLowGlueRecordAddress ||
    mergedColdRecordEndExclusive > directorPreRunAddress ||
    glueStagingAddress !== coldLowGlueRecordAddress + lowCodeReservationBytes ||
    glueStagingEndAddress !== mergedColdRecordEndExclusive)) {
    throw new Error(
      `Merged low-C/GLUE cold record $${coldLowGlueRecordAddress.toString(16)}-$${
        (mergedColdRecordEndExclusive - 1).toString(16)} must lie above the packed resident ` +
      `staging (ends $${(packedResidentStagingEndExclusive - 1).toString(16)}) and below $9D5E`,
    );
  }
  const abiSegment = directorModule.codeSegments.find(({ name }) => name === "abi");
  if (abiSegment !== undefined && (
    bootA2StagingAddress + a2KernelRuntime.length > abiColdRecordAddress ||
    abiColdRecordAddress + abiSegment.data.length > entityStatePageEndExclusive)) {
    throw new Error(`ABI cold record $${abiColdRecordAddress.toString(16)}-$${
      (abiColdRecordAddress + abiSegment.data.length - 1).toString(16)} must follow A2 staging ` +
      `and stay inside the entity-state page`);
  }
  const entitySourceOverlapsStaging =
    entityPackedSourceAddress < entityStagedEndAddress &&
    entityStagedSourceAddress < initialPackedSourcesEnd;
  if (entitySourceOverlapsStaging &&
      !(entityStagedSourceAddress >= entityPackedSourceAddress)) {
    throw new Error(
      `Overlapping ENTITY_CODE staging $${entityStagedSourceAddress.toString(16)}-$${
        (entityStagedEndAddress - 1).toString(16)} must begin at or above its source $${
        entityPackedSourceAddress.toString(16)}-$${
        initialPackedSourcesLastAddress.toString(16)} for backward-copy safety`,
    );
  }
  if (!(entityStagedEndAddress <= broadsideRunAddress)) {
    throw new Error(
      `Packed ENTITY_CODE staging ending exclusively at $${entityStagedEndAddress.toString(16)} ` +
      `must not exceed BROADSIDE destination $${broadsideRunAddress.toString(16)}`,
    );
  }
  const starfieldRunEndAddress = starfieldRunAddress + starfieldRuntimeBytes;
  const entityStagingStarfieldOverlapStart = Math.max(
    entityStagedSourceAddress, starfieldRunAddress,
  );
  const entityStagingStarfieldOverlapEnd = Math.min(
    entityStagedEndAddress, starfieldRunEndAddress,
  );
  const entityStagingStarfieldOverlapBytes = Math.max(
    0, entityStagingStarfieldOverlapEnd - entityStagingStarfieldOverlapStart,
  );
  if (!(entityStagingStarfieldOverlapBytes > 0)) {
    throw new Error("ENTITY_CODE cold staging must overlap the later starfield destination");
  }

  residentMain.writeUInt16LE(
    residentPackedSourceAddress,
    residentPackedSourceOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    packedResidentRuntime.length,
    residentPackedSizeOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    packedWeaponPickupPhaseBank.length,
    pickupPackedSizeOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    packedStarfieldAddress,
    starfieldPackedSourceOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    starfieldStreamA.packed.length,
    starfieldPackedSizeOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    packedStarfieldAddress + starfieldStreamA.packed.length,
    starfieldPackedSourceBOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    starfieldStreamB.packed.length,
    starfieldPackedSizeBOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    a2KernelSourceAddress,
    a2KernelSourceOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    entityPackedSourceAddress,
    entityPackedSourceOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    entityStagedSourceAddress,
    entityStagedSourceOperand - loadAddress,
  );
  residentMain.writeUInt16LE(
    packedEntityCodeRuntime.length,
    entityPackedSizeOperand - loadAddress,
  );

  const residentPrefix = Buffer.from(residentMain.subarray(0, residentPrefixBytes));
  const manifestOffsetInStage2 = bootChunkManifestAddress - bootStage2RunAddress;
  if (manifestOffsetInStage2 < 0 || manifestOffsetInStage2 +
    12 + chunkLoaderConstants.maxChunks * 16 + 2 > bootStage2Runtime.length) {
    throw new Error("BOOT_STAGE2 manifest does not lie inside its transient code block");
  }
  // The splash blob rides at the tail of the initial block, behind every packed
  // source. Placing it there keeps the measured addresses of the packed
  // resident, starfield, A2 and ENTITY streams - and therefore the 91-byte
  // packed-starfield margin below the pickup cold staging - exactly as they
  // were; the stage-2 entry copies it from here to $0500 before start.
  const initialContentParts = (stage2Bytes) => [
    residentPrefix, stage2Bytes, packedResidentRuntime, starfieldSourcePad,
    packedStarfieldRuntime,
    a2KernelRuntime, packedEntityCodeRuntime, bootSplashRuntime, bootPayloadTrailer,
  ];
  const placeholderInitial = Buffer.concat(initialContentParts(bootStage2Runtime));
  if (asmDirectorBaseline && placeholderInitial.length !== expectedInitialContentBytes) {
    throw new Error(`Layout D.2 initial content changed: ${placeholderInitial.length} B; ` +
      `expected ${expectedInitialContentBytes} B; packed ENTITY_CODE ` +
      `${packedEntityCodeRuntime.length} B; BROADSIDE ${broadsideRuntimeBytes} B; ` +
      `ENTITY_CODE ${entityCodeBytes} B; PICKUP_CODE ${pickupCodeBytes} B`);
  }
  const buildTag = (bytes) => crypto.createHash("sha256").update(bytes).digest().subarray(0, 5);
  const transportChunks = [{
    packed: packedBroadsideRuntime,
    raw: broadsideRuntime,
    finalDestination: broadsideRunAddress,
    type: chunkLoaderConstants.chunkTypeLz,
    stagingId: chunkLoaderConstants.stagingBroadside,
    destination: packedResidentStagingAddress,
    buildTag: buildTag(packedBroadsideRuntime),
  }, {
    packed: packedWeaponPickupPhaseBank,
    raw: packedWeaponPickupPhaseBank,
    finalDestination: weaponPickupPackedStagingAddress,
    type: chunkLoaderConstants.chunkTypeRaw,
    stagingId: chunkLoaderConstants.stagingExtension,
    destination: packedResidentStagingAddress,
    buildTag: buildTag(packedWeaponPickupPhaseBank),
  }];
  // 4.5M-M2: GLUE has no record of its own; it rides the merged low-C record.
  for (const segment of directorModule.codeSegments) {
    transportChunks.push({
      packed: segment.transportPacked ?? segment.packed,
      raw: segment.lateCompressed ? segment.packed : segment.transportData ?? segment.data,
      finalDestination: segment.transportAddress ?? segment.runAddress,
      type: segment.lateCompressed
        ? chunkLoaderConstants.chunkTypeRaw
        : chunkLoaderConstants.chunkTypeLz,
      stagingId: chunkLoaderConstants.stagingExtension,
      destination: packedResidentStagingAddress,
      buildTag: buildTag(segment.transportPacked ?? segment.packed),
    });
  }
  // The reader uses the existing stage-2 LZ record decoder (v0.4.0 boot
  // packing). Its linked bytes and $A000 destination stay unchanged; packing
  // is performed after its directories are linked, so the build stays
  // single-pass. It is pushed before the
  // Director record so `transport.records.at(-1)` still names the Director and
  // the `2 + index` mapping over codeSegments keeps its meaning.
  // Light multiplicity step 1b: the Light ASM kernel's own record, landing
  // directly above the Director link's window half. LZ, because unlike the
  // reader it is ordinary 6502 code that packs well and its size does not have
  // to stay a pure function of the source.
  transportChunks.push({
    packed: lightKernelModule.packed,
    raw: lightKernelModule.raw,
    finalDestination: lightKernelAddress,
    type: chunkLoaderConstants.chunkTypeLz,
    stagingId: chunkLoaderConstants.stagingExtension,
    destination: packedResidentStagingAddress,
    buildTag: buildTag(lightKernelModule.packed),
  });
  const packedSectorReader = packBroadsideLzss(sectorReaderModule.raw);
  transportChunks.push({
    packed: packedSectorReader,
    raw: sectorReaderModule.raw,
    finalDestination: sectorReaderAddress,
    type: chunkLoaderConstants.chunkTypeLz,
    stagingId: chunkLoaderConstants.stagingExtension,
    destination: packedResidentStagingAddress,
    buildTag: buildTag(packedSectorReader),
  });
  transportChunks.push({
    packed: directorModule.packed,
    raw: directorModule.raw,
    finalDestination: directorRunAddress,
    type: chunkLoaderConstants.chunkTypeLz,
    stagingId: chunkLoaderConstants.stagingExtension,
    destination: packedResidentStagingAddress,
    buildTag: buildTag(directorModule.packed),
  });
  const transport = buildDfmcV1Transport({
    initialContent: placeholderInitial,
    manifestOffset: residentPrefix.length + manifestOffsetInStage2,
    allowExtendedInitialBlock: encounterDirectorEnabled,
    chunks: transportChunks,
    unpackLz: unpackBroadsideLzss,
  });
  const { initialBoot, manifest: chunkManifest, transportPayload,
    totalOccupiedSectors: totalTransportSectors } = transport;
  // feat/boss-banners: the boot transport must end before the banner runs'
  // reservation (sector 280), as before the levels' (320).
  if (totalTransportSectors >= m6BaseSector) {
    throw new Error(`Boot transport reaches the M6 reservation at sector ${m6BaseSector}`);
  }
  if (totalTransportSectors >= BANNER_BASE_SECTOR) {
    throw new Error(`boss-banners: the boot transport's ${totalTransportSectors} sectors reach the banner runs at ${BANNER_BASE_SECTOR}`);
  }
  const [broadsideChunk, pickupPhaseChunk] = transport.chunkImages;
  const [broadsideRecord, pickupPhaseRecord] = transport.records;
  const directorCodeChunks = directorModule.codeSegments.map((segment, index) => ({
    ...segment,
    chunk: transport.chunkImages[2 + index],
    record: transport.records[2 + index],
  }));
  const mergedColdChunk = directorCodeChunks.find(({ name }) => name === "low") ?? null;
  const glueChunk = mergedColdChunk?.chunk ?? null;
  const glueRecord = mergedColdChunk?.record ?? null;
  const directorChunk = transport.chunkImages.at(-1);
  const directorRecord = transport.records.at(-1);
  const extensionSectors = transport.chunkImages.reduce((sum, chunk) => sum + chunk.sectors, 0);
  const extensionStartSector = broadsideRecord.startSector;
  const initialContent = transport.patchedInitialContent;
  const patchedBootStage2 = Buffer.from(initialContent.subarray(
    residentPrefix.length, residentPrefix.length + bootStage2Runtime.length));
  const bootSectors = initialBoot.sectors;
  residentPrefix[1] = bootSectors;
  residentMain[1] = bootSectors;
  if (bootSectors < 1 || bootSectors > 255 || transportPayload.length !==
    totalTransportSectors * chunkLoaderConstants.atrSectorBytes) {
    throw new Error("Dynamic initial/extension sector layout is inconsistent");
  }
  const frozenRecordShape = transport.records.map((record) => [
    record.startSector, record.sectorCount, record.packedLength,
    record.rawLength, record.finalDestination,
  ]);
  const expectedDestinations = [broadsideRunAddress, weaponPickupPackedStagingAddress,
    ...directorModule.codeSegments.map((segment) =>
      segment.transportAddress ?? segment.runAddress),
    // Light multiplicity step 1b: the Light ASM kernel's record sits between
    // the Director code segments and the reader, matching the push order above.
    lightKernelAddress,
    sectorReaderAddress,
    directorRunAddress];
  // 4.5M-M3 proof: the arena's own direct-landing record is the only transport
  // record, staging window, hold or backup that touches $7BD0-$7F0F.
  const basicWindowSegmentIndex =
    directorModule.codeSegments.findIndex(({ name }) => name === "hybrid-window");
  const basicWindowSegment = basicWindowSegmentIndex < 0
    ? null : directorModule.codeSegments[basicWindowSegmentIndex];
  const basicWindowRecord = basicWindowSegmentIndex < 0
    ? null : transport.records[2 + basicWindowSegmentIndex];
  const basicWindowChunk = basicWindowSegmentIndex < 0
    ? null : transport.chunkImages[2 + basicWindowSegmentIndex];
  if (basicWindowRecord !== null && (basicWindowRecord.finalDestination !== hybridWindowAddress ||
    basicWindowRecord.finalDestination + basicWindowRecord.rawLength > hybridWindowEndExclusive)) {
    throw new Error(`Owner decision X: the window record must land inside ` +
      `$${hybridWindowAddress.toString(16)}-$${(hybridWindowEndExclusive - 1).toString(16)}, ` +
      `not $${basicWindowRecord.finalDestination.toString(16)}`);
  }
  // Owner decision X replaces 4.3's "the reader owns the whole window" rule:
  // the two links now own disjoint halves, so the check is that the Director's
  // half really starts above the level buffer the reader fills. Before the
  // decision the Director's declaration was only harmless while it stayed
  // empty; now it is harmless because the ranges cannot meet.
  const levelBufferEndExclusive = levelBufferAddress + levelBufferCapacityBytes;
  if (hybridWindowAddress < levelBufferEndExclusive) {
    throw new Error(`Owner decision X: HYBRID_C_WINDOW at ` +
      `$${hybridWindowAddress.toString(16)} is inside the ${levelBufferSectors}-sector level ` +
      `buffer $${levelBufferAddress.toString(16)}-` +
      `$${(levelBufferEndExclusive - 1).toString(16)}. Two links cannot both own the window.`);
  }
  const arenaRecordIndex = directorModule.codeSegments.findIndex(({ name }) => name === "arena");
  const arenaRecord = arenaRecordIndex < 0 ? null : transport.records[2 + arenaRecordIndex];
  const arenaChunk = arenaRecordIndex < 0 ? null : transport.chunkImages[2 + arenaRecordIndex];
  const coldOwnersInArena = [
    ...transport.records.map((record) => ({
      owner: `record ${record.finalDestination.toString(16)}`,
      start: record.finalDestination, endExclusive: record.finalDestination + record.rawLength,
    })),
    ...starfieldSplit.streams.map((stream) => ({
      owner: `starfield stream ${stream.id} staging`,
      start: stream.address, endExclusive: stream.address + stream.capacityBytes,
    })),
    { owner: "A2 staging", start: bootA2StagingAddress,
      endExclusive: bootA2StagingAddress + a2KernelRuntime.length },
    { owner: "GLUE hold", start: glueHoldingAddress,
      endExclusive: glueHoldingAddress + glueModule.raw.length },
    { owner: "pause-screen backup", start: starfieldStagingAddress,
      endExclusive: starfieldStagingAddress + 0x3c0 },
  ].filter(({ start, endExclusive }) =>
    start < hybridArenaEndExclusive && endExclusive > hybridArenaAddress);
  const foreignOwnersInArena = coldOwnersInArena.filter(({ start, endExclusive }) =>
    !(arenaRecord !== null && start === hybridArenaAddress &&
      endExclusive === hybridArenaAddress + arenaRecord.rawLength));
  if (foreignOwnersInArena.length !== 0 || (directorModule.implementation === "cc65-c" && (
    arenaRecord === null || arenaRecord.finalDestination !== hybridArenaAddress ||
    arenaRecord.finalDestination + arenaRecord.rawLength > hybridArenaEndExclusive ||
    transport.records.length > chunkLoaderConstants.maxChunks))) {
    throw new Error(`4.5M-M3: $7BD0-$7F0F must be owned only by the arena record: ${
      coldOwnersInArena.map(({ owner }) => owner).join(", ")}`);
  }
  if ((asmDirectorBaseline && bootSectors !== 103) ||
    transportPayload.length !== totalTransportSectors * 128 ||
    JSON.stringify(frozenRecordShape.map((record) => record[4])) !==
      JSON.stringify(expectedDestinations)) {
    throw new Error(`Layout D.2 transport topology changed: ${JSON.stringify(frozenRecordShape)}`);
  }
  if (initialBoot.bytes.readUInt16LE(2) !== loadAddress) {
    throw new Error("Assembled boot header has an unexpected load address");
  }
  if (initialBoot.bytes.readUInt16LE(4) !== bootInitAddress) {
    throw new Error("Assembled boot header has an unexpected init address");
  }

  // VS65-157: the region runs own 752..795 and nothing else may reach them;
  // VS65-174: and 836..923 (levels 5-12), after the menu code's reservation.
  for (const run of behaviourRuns) {
    for (const other of [...levelRuns.map((level) => ({ name: `level ${level.id}`, startSector: level.startSector,
      sectors: levelBufferSectors })), ...overlayRuns, ...summaryDiskRuns, ...bossDiskRuns,
    weaponRolesDiskRun, dockDiskRun, attractDiskRun,
    { name: "boss death reservation", startSector: 720, sectors: 32 },
    { name: "menu code reservation", startSector: diskLayout.menuCodeBaseSector,
      sectors: diskLayout.menuCodeReservedSectors },
    { name: "identity", startSector: identitySectorNumber, sectors: 1 },
    { name: "save record", startSector: saveRecordSector, sectors: 1 },
    ...behaviourRuns.filter((otherRun) => otherRun !== run)]) {
      const sectors = other.sectors ?? Math.ceil(other.data.length / 128);
      if (run.startSector < other.startSector + sectors && other.startSector < run.startSector + run.sectors) {
        throw new Error(`VS65-157: ${run.name} overlaps the run at sector ${other.startSector}`);
      }
    }
  }
  const atr = makeAtr(transportPayload, [
    ...levelRuns.map((run) => ({ startSector: run.startSector, data: levelImages.get(run.id) })),
    ...overlayRuns.map((run) => ({ startSector: run.startSector, data: run.data })),
    ...summaryDiskRuns.map((run) => ({ startSector: run.startSector, data: run.data })),
    ...bossDiskRuns.map((run) => ({ startSector: run.startSector, data: run.data })),
    { startSector: identitySectorNumber, data: identitySectorData },
    weaponRolesDiskRun,
    dockDiskRun,
    attractDiskRun,
    ...behaviourRuns.map((run) => ({ startSector: run.startSector, data: run.data })),
  ], { sectorCount: 1040 });
  const runtimeArtifacts = runtimeArtifactSet({ boot: transportPayload, atr });
  const cpuRuntimeTiming = isReviewVariant || twoPmgRaiderPrototype || skipRuntimeMeasurement
    ? null : measureRuntimeCycles({
    loadPhaseModules: memory => {
      loadCheckedL2Image(memory, atr, sectorReaderLabels);
      memory.set(campaignDiskRun.data, campaignAddress);
    },
    residentMain,
    loadAddress,
    broadsideRuntime,
    broadsideRunAddress,
    starfieldRuntime,
    starfieldRunAddress,
    a2KernelRuntime,
    a2KernelRunAddress,
    entityCodeRuntime,
    entityCodeRunAddress,
    weaponPickupPhaseBank: null,
    weaponPickupPhaseBankAddress: weaponPickupRuntimeAddress,
    pickupCodeRuntime: Buffer.concat([
      pickupCodeRuntime, capitalPlayerCollisionModule.raw,
    ]),
    pickupCodeRunAddress: weaponPickupRuntimeAddress,
    integrationGlueRuntime: glueModule.raw,
    integrationGlueRunAddress: glueFinalAddress,
    directorRuntime: directorModule.raw,
    directorRunAddress,
    // The Light ASM kernel is its own link (step 1b), so the CPU harness needs
    // it placed like any other resident image or every Light hook runs into $00.
    directorAdditionalSegments: [
      { runAddress: menuOverlayAddress, data: menuRun.data },
      ...(directorModule.windowSegment === undefined
        ? directorModule.codeSegments
        : [...directorModule.codeSegments, directorModule.windowSegment]),
      { runAddress: lightKernelAddress, data: lightKernelModule.raw },
      // M5a-S2: the stat hooks are the reader's, reached through its fixed
      // vectors from the kernel and from main, so the reader is placed too.
      { runAddress: sectorReaderAddress, data: sectorReaderModule.raw },
      // Music v2 §1.4: the gameplay music player executes from the level
      // buffer, so the CPU harness has to place the level image's music block
      // exactly as the loader does.
      { runAddress: 0xa600, data: replayLevelImage },
      // Roadmap 4.6 step 2: the Director's schedule is the level image's core
      // page, so the CPU harness has to place it exactly as the sector reader
      // does - otherwise director_c_init reads a zeroed page, refuses its
      // magic and completes the level before the first frame.
      { runAddress: LEVEL_CORE_ADDRESS, data: replayLevelCorePage },
      // Roadmap 4.6 step 5: the payload looks the Light install and the
      // hostile glyph builder read.
      { runAddress: LEVEL_PAYLOAD_ADDRESS, data: replayLevelPayloadPage },
    ],
    capitalPlayerCollisionRuntime: capitalPlayerCollisionModule.raw,
    capitalPlayerCollisionRunAddress: capitalPlayerCollisionAddress,
    // The music tick is profiled by name; after the move its label lives in
    // the player's own link, so the harness needs both label files.
    labels: new Map([
      ...labels,
      ...[...gameplayMusicLabels].filter(([name]) => !labels.has(name)),
      // The Heavy break-up's deferred-once bit is C state, so its label lives
      // in the encounter-director link (plan-4.6-placement.md §7.4 variant 2).
      ...[...directorLabels].filter(([name]) => !labels.has(name)),
    ]),
    segmentSizes: {
      code: codeBytes,
      rodata: rodataBytes,
      projectiles: projectileStateBytes,
      starfield: starfieldRuntimeBytes,
      broadside: broadsideRuntimeBytes,
      a2Kernel: a2KernelBytes,
      entityCode: entityCodeBytes,
      pickupCode: pickupCodeBytes,
      entityState: entityStateBytes,
    },
  });
  const wallTracePath = path.join(rootDirectory, "docs", "runtime-wall-trace.json");
  let wallTrace = null;
  let evidence = { status: "pending", report: null, warning: null, staleFiles: [] };
  const evidenceCommit = runtimeEvidenceCommit(rootDirectory);
  if (!isReviewVariant) {
    evidence = resolveRuntimeEvidence({
      phase: evidencePhase, evidenceCommit, artifacts: runtimeArtifacts,
      report: candidateBuild || !fs.existsSync(wallTracePath) ? null
        : JSON.parse(fs.readFileSync(wallTracePath, "utf8")),
      recordedFailures: releaseBuild ? loadRecordedGateFailures(rootDirectory) : [],
    });
    wallTrace = evidence.report;
    if (evidence.warning !== null) console.warn(evidence.warning);
  }
  const runtimeTiming = cpuRuntimeTiming === null ? null : {
    ...cpuRuntimeTiming,
    cpu_cycles_dma_off: cpuRuntimeTiming.cpuDmaOff.heaviestMainLoopCycles,
    cpu_comparison_headroom:
      cpuRuntimeTiming.palFrameCycles - cpuRuntimeTiming.cpuDmaOff.heaviestMainLoopCycles,
    measured_wall_cycles_dma_on: wallTrace?.semantics.measured_wall_cycles_dma_on ?? null,
    measured_physical_headroom: wallTrace?.semantics.measured_physical_headroom ?? null,
    estimated_additive_cycles: cpuRuntimeTiming.estimatedAdditive.cycles,
    wallTrace: wallTrace === null ? null : {
      reportPath: "docs/runtime-wall-trace.json",
      reportSha256: sha256(fs.readFileSync(wallTracePath)),
      artifact: wallTrace.artifact,
      emulator: wallTrace.emulator,
      semantics: wallTrace.semantics,
      gate: wallTrace.gate,
      instrumentation: wallTrace.instrumentation,
      replay: {
        baseline_measured_frames: wallTrace.replay.baseline_measured_frames,
        targeted_measured_frames: wallTrace.replay.targeted_measured_frames,
        parallax_cadence_measured_frames:
          wallTrace.replay.parallax_cadence_measured_frames,
      },
    },
  };
  const destructibleDebrisRuntimeCodeBytes = codeBytes + starfieldRuntimeBytes +
    broadsideRuntimeBytes + a2KernelBytes + entityCodeBytes + pickupCodeBytes;
  if (asmDirectorBaseline && encounterDirectorEnabled &&
    destructibleDebrisRuntimeCodeBytes !== expectedLinkedRuntimeBytes) {
    throw new Error(`Layout D.2 linked runtime changed: ${destructibleDebrisRuntimeCodeBytes} B; ` +
      `expected ${expectedLinkedRuntimeBytes} B`);
  }
  if (!isReviewVariant && !encounterDirectorEnabled && destructibleDebrisRuntimeCodeBytes >
    frontendH31BaselineRuntimeCodeBytes + frontendH31HardRuntimeDeltaBytes) {
    throw new Error(`H3.1 linked runtime is ${destructibleDebrisRuntimeCodeBytes} B; ` +
      `limit is ${frontendH31BaselineRuntimeCodeBytes + frontendH31HardRuntimeDeltaBytes} B`);
  }
  // The historical debris/Interceptor code budgets describe their accepted commits.
  // New weapon code consumes only the explicit post-compaction payload reserve;
  // the live linked total remains reported below instead of being misclassified
  // as growth of either completed feature.
  const directorTotalBytes = directorModule.codeRaw.length + directorModule.raw.length +
    (directorModule.windowSegment?.data.length ?? 0);
  const directorAdditionalStateBytes = directorModule.implementation === "cc65-c"
    ? directorModule.footprint.bssBytes : 0;
  const directorResidencyDelta = directorTotalBytes - expectedDirectorRawBytes +
    directorAdditionalStateBytes;
  const hybridResidencyDelta = directorResidencyDelta +
    (destructibleDebrisRuntimeCodeBytes - expectedLinkedRuntimeBytes);
  const baselineSimultaneousResidencyBytes = 17648 + capitalPlayerCollisionModule.raw.length +
    (expectedLinkedRuntimeBytes - 17203);
  const simultaneousResidencyBytes = baselineSimultaneousResidencyBytes + hybridResidencyDelta;
  const safeResidencyBytes = 4539 - capitalPlayerCollisionModule.raw.length -
    (expectedLinkedRuntimeBytes - 17203) - hybridResidencyDelta;

  const manifest = {
    formatVersion: 1,
    gameVersion,
    target: "Atari 65XE PAL / 64 KB",
    toolchain: "romdev-toolchain-cc65@0.1.3",
    encounterDirector: {
      enabled: encounterDirectorEnabled,
      implementation: directorModule.implementation,
      layout: directorModule.implementation === "cc65-c"
        ? "Hybrid cc65 C Director + stable ca65 ABI veneer"
        : "Layout D.2 ca65 ASM baseline",
      levelWorldRows: 3712,
      phaseCount: 8,
      initialContentBytes: placeholderInitial.length,
      linkedRuntimeBytes: destructibleDebrisRuntimeCodeBytes,
      simultaneousResidencyBytes,
      safeResidencyBytes,
      residencyDeltaBytes: directorResidencyDelta,
      totalMigrationResidencyDeltaBytes: hybridResidencyDelta,
      glue: {
        stagingAddress: glueStagingAddress,
        holdingAddress: glueHoldingAddress,
        finalAddress: glueFinalAddress,
        rawBytes: glueModule.raw.length,
        packedBytes: glueModule.packed.length,
        transport: "4.5M-M2: offset $F8 of the merged low-C/GLUE LZ record",
      },
      coldRecordRelocation: {
        step: "4.5M-M2",
        abiRecord: { address: abiColdRecordAddress,
          endExclusive: abiColdRecordAddress + directorModule.footprint.abiBytes,
          consumedBy: "publish_director_abi, before unpack_entity_runtime and init_entity_effects" },
        mergedRecord: mergedColdRecord === null ? null : {
          address: coldLowGlueRecordAddress,
          endExclusive: mergedColdRecordEndExclusive,
          rawBytes: mergedColdRecord.transportData.length,
          packedBytes: mergedColdRecord.transportPacked.length,
          layout: [
            { part: "low-C", offset: 0, bytes: lowCodeReservationBytes,
              usedBytes: mergedColdRecord.data.length, runtime: 0x8b88 },
            { part: "GLUE", offset: lowCodeReservationBytes, bytes: glueModule.raw.length,
              hold: glueHoldingAddress, runtime: glueFinalAddress },
          ],
          packedResidentStagingEndExclusive,
          marginAbovePackedResidentBytes: coldLowGlueRecordAddress - packedResidentStagingEndExclusive,
          marginBelowDirectorPreBytes: directorPreRunAddress - mergedColdRecordEndExclusive,
          consumedBy: "publish_director_abi -> DIRECTOR_PUBLISH_LOW, stage_glue_holding; " +
            "all before unpack_entity_runtime expands $9100-$9D5D",
        },
      },
      director: {
        address: directorRunAddress,
        endExclusive: directorRunAddress + directorModule.raw.length,
        reservedEndExclusive: directorGuardAddress,
        rawBytes: directorTotalBytes,
        packedBytes: directorModule.codePacked.length + directorModule.packed.length,
        codeAddress: directorModule.codeSegments[0]?.runAddress ?? null,
        codeBytes: directorModule.footprint.abiBytes + directorModule.footprint.codeBytes,
        rodataAddress: directorRunAddress,
        rodataBytes: directorModule.footprint.rodataBytes,
        placements: [
          ...directorModule.codeSegments.map(({ name, runAddress, data }) => ({
            name, runAddress, bytes: data.length,
          })),
          { name: "high", runAddress: directorRunAddress, bytes: directorModule.raw.length },
          ...(directorModule.windowSegment === undefined ? [] : [{
            name: "window",
            runAddress: directorModule.windowSegment.runAddress,
            bytes: directorModule.windowSegment.data.length,
          }]),
        ],
        footprint: directorModule.footprint,
      },
      capitalPlayerCollision: {
        address: capitalPlayerCollisionAddress,
        transportAddress: weaponPickupPackedStagingAddress,
        packedStreamOffset: pickupCodeRuntime.length,
        endExclusive: capitalPlayerCollisionAddress + capitalPlayerCollisionModule.raw.length,
        rawBytes: capitalPlayerCollisionModule.raw.length,
        packedBytes: capitalPlayerCollisionModule.packed.length,
        record: pickupPhaseRecord,
      },
      guard: { address: directorGuardAddress, bytes: 6 },
    },
    lightForcePopulation: forceLightPopulation,
    buildVariant: campaignStartId !== null || longCapital || m3Tempo!==null ? variantDirectoryName : playerColourValue !== null || bomberColourValue !== null || laserFixtureTier !== null ||
      laserTierValue !== null || bossVariantSlug !== undefined || escortVariantId !== null || godMode
      ? variantDirectoryName
      : enemyReviewHarness
      ? "enemy-review"
      : enemyCombatReviewHarness
        ? "enemy-combat-review"
        : paletteCandidate
          ? `enemy-palette-${enemyPaletteSlug}`
          : pickupColourValue !== null
            ? `pickup-colour-${pickupColourSlug.toUpperCase()}`
          : alliedSteelValue !== null
            ? `allied-steel-${alliedSteelSlug.toUpperCase()}`
          : menuSteelTwinkle
            ? "menu-steel-twinkle"
          : hullStyleValue !== null
            ? `hull-style-${hullStyleSlug.toUpperCase()}`
          : bomberHullValue !== null
            ? `bomber-hull-${bomberHullSlug.toLowerCase()}`
          : levelDebugId !== null
            ? levelDebugSuffix.slice(1)
          : candidateBuild
            ? "candidate"
            : "release",
    loadAddress,
    ...(m3Tempo!==null?{m3Tempo}:{}),
    ...(m3PathReview ? { m3PathReview: { source: m3VolleyReview ? "assets/levels/diagnostics/m3-volley-review.json" : "assets/levels/diagnostics/m3-path-review.json", diagnosticOnly: true } } : {}),
    startAddress,
    bootInitAddress,
    bootSectors,
    payloadBytes: transportPayload.length,
    bootPayloadTrailer: {
      address: loadAddress + initialContent.length - bootPayloadTrailer.length,
      bytes: bootPayloadTrailer.length,
      ascii: "DFB1",
      hex: bootPayloadTrailer.toString("hex"),
      sourceOwned: true,
    },
    payloadBudget: {
      historicalRuntimeHeadroom: {
        baselineBytes: acceptedMenuMusicPayloadBytes,
        approvedDeltaBytes: runtimeHeadroomPayloadLimit,
        limitBytes: acceptedMenuMusicPayloadBytes + runtimeHeadroomPayloadLimit,
        finalBytes: acceptedRuntimeHeadroomPayloadBytes,
        preservedForHistory: true,
      },
      entityEffectsFoundation: {
        baselineBytes: acceptedRuntimeHeadroomPayloadBytes,
        approvedDeltaBytes: entityEffectsFoundationPayloadBudget,
        actualDeltaBytes: debrisVisualPolishPayloadLimitBytes - acceptedRuntimeHeadroomPayloadBytes,
        limitBytes: entityEffectsFoundationPayloadLimit,
        remainingBytes: entityEffectsFoundationPayloadLimit - debrisVisualPolishPayloadLimitBytes,
      },
      debrisVisualPolish: {
        limitBytes: debrisVisualPolishPayloadLimitBytes,
        actualBytes: debrisVisualPolishPayloadLimitBytes,
        remainingBytes: 0,
        maximumBootSectors: 128,
      },
      destructibleDebris: {
        limitBytes: debrisVisualPolishPayloadLimitBytes,
        actualBytes: debrisVisualPolishPayloadLimitBytes,
        remainingBytes: 0,
        maximumBootSectors: 128,
      },
      enemyBreakupEffects: {
        limitBytes: debrisVisualPolishPayloadLimitBytes,
        actualBytes: debrisVisualPolishPayloadLimitBytes,
        remainingBytes: 0,
        maximumBootSectors: 128,
      },
      runtimePayloadCompaction: {
        minimumRecoveredReserveBytes: minimumRuntimeCompactionReserveBytes,
        baselineReserveBytes: acceptedRuntimeCompactionReserveBytes,
        reserveBytes: 73,
        recoveredReserveBytes: acceptedRuntimeCompactionReserveBytes,
        residentSuffixGrossSavingsBytes:
          residentRuntimeSuffix.length - packedResidentRuntime.length,
        relocatedColdInitBytes:
          entityCodeBytes - runtimePayloadCompactionBaselineEntityCodeBytes,
        relocatedColdInitPackedCostBytes:
          packedEntityCodeRuntime.length - runtimePayloadCompactionBaselinePackedEntityBytes,
        reserveAddress: 0x5fb3,
        reserveEndAddress: 0x5ffb,
        sourceOwned: true,
        fillByte: 0,
        preservedForHistory: true,
      },
      weaponPickupRapidFire: {
        baselineReserveBytes: acceptedRuntimeCompactionReserveBytes,
        minimumRemainingReserveBytes: minimumWeaponPickupReserveBytes,
        remainingReserveBytes: 73,
        consumedReserveBytes:
          acceptedRuntimeCompactionReserveBytes - 73,
      },
      weaponPickupSpreadShot: {
        baselineReserveBytes: 518,
        minimumRemainingReserveBytes: 64,
        remainingReserveBytes: 73,
        consumedReserveBytes: 518 - 73,
        preservedForHistory: true,
      },
    },
    transportCapacity: {
      format: "DFMC-v1 multi-chunk",
      initialBootBytes: initialBoot.bytes.length,
      initialBootContentBytes: initialContent.length,
      initialBootEnvelopeBytes: initialBoot.envelopeBytes,
      initialBootSectors: bootSectors,
      extensionBytes: transportPayload.length - initialBoot.bytes.length,
      extensionSectors,
      totalTransportBytes: transportPayload.length,
      totalTransportSectors,
      remainingAtrSectors: chunkLoaderConstants.atrSectors - totalTransportSectors,
      remainingAtrTransportBytes:
        (chunkLoaderConstants.atrSectors - totalTransportSectors) * chunkLoaderConstants.atrSectorBytes,
      architecturalAdditionalCapacityBytes:
        Math.min(
          (chunkLoaderConstants.atrSectors - totalTransportSectors) * chunkLoaderConstants.atrSectorBytes,
          (chunkLoaderConstants.maxChunks - transport.records.length) *
            50 * chunkLoaderConstants.atrSectorBytes,
        ),
      maximumExtensionChunkBytes: 50 * chunkLoaderConstants.atrSectorBytes,
      maximumChunkCount: chunkLoaderConstants.maxChunks,
      maximumNewSimultaneousResidencyBytes: 7993,
      remainingSafeResidencyBytes:
        7993 - (destructibleDebrisRuntimeCodeBytes - shieldBoosterBaselineRuntimeCodeBytes) -
          capitalPlayerCollisionModule.raw.length - directorResidencyDelta,
      bootOnlyStaging: { address: packedResidentStagingAddress, bytes: 0x1954 },
      loaderResidentBytes: 0,
      stage2: {
        runAddress: bootStage2RunAddress,
        loadAddress: bootStage2LoadAddress,
        bytes: bootStage2Bytes,
        overwrittenByResidentSuffix: true,
      },
      // The ADR-003 splash blob rides at the tail of the initial block and is
      // copied to $0500-$06FF by both stage-2 entries, right after
      // disable_basic_rom. It is boot-only: no resident byte changes.
      bootSplash: {
        runAddress: bootSplashRunAddress,
        loadAddress: bootSplashLoadAddress,
        transportAddress: bootSplashSourceAddress,
        bytes: bootSplashBytes,
        codeBytes: bootSplashCodeBytes,
        // The tables and code, which never change once the copy has landed.
        // The variables below this address are the hold's own state.
        immutableAddress: bootSplashImmutableAddress,
        immutableBytes: bootSplashRunAddress + bootSplashBytes - bootSplashImmutableAddress,
        sha256: sha256(bootSplashRuntime),
        source: "assets/audio/boot-splash.json",
        sourceSha256: sha256(fs.readFileSync(bootSplashDefinitionPath)),
        holdFrames: bootSplashAsset.holdFrames,
        fadeStartFrame: bootSplashAsset.fadeStartFrame,
        segments: bootSplashAsset.segments.map(({ type, frames }) => ({ type, frames })),
      },
      manifest: {
        address: bootChunkManifestAddress,
        bytes: chunkManifest.length,
        crc16: chunkManifest.readUInt16LE(chunkManifest.length - 2),
        parsed: parseChunkManifest(chunkManifest),
      },
    },
    residentRuntime: {
      loadAddress,
      runAddress: loadAddress,
      rawBytes: residentMain.length,
      prefixBytes: residentPrefix.length,
      prefixEndAddress: residentRuntimeSuffixAddress - 1,
      suffixAddress: residentRuntimeSuffixAddress,
      suffixRawBytes: residentRuntimeSuffix.length,
      suffixPackedBytes: packedResidentRuntime.length,
      packedSourceAddress: residentPackedSourceAddress,
      stagingAddress: packedResidentStagingAddress,
      stagedEndAddress: packedResidentStagingAddress + packedResidentRuntime.length - 1,
      compression: "LZ-10/5",
    },
    broadsideRuntime: {
      loadAddress: broadsideLoadAddress,
      runAddress: broadsideRunAddress,
      bytes: broadsideRuntimeBytes,
      reservedBytes: broadsideRuntimeReservedBytes,
      packedBytes: packedBroadsideRuntime.length,
      packedSourceAddress: broadsidePackedSourceAddress,
      compression: "LZ-10/5",
      externalChunk: {
        startSector: extensionStartSector,
        sectors: broadsideChunk.sectors,
        transportBytes: broadsideChunk.bytes.length,
        packedBytes: packedBroadsideRuntime.length,
        rawBytes: broadsideRuntime.length,
        crc16: broadsideChunk.storageCrc16,
        stagingAddress: packedResidentStagingAddress,
        stagingEndAddress: packedResidentStagingAddress + broadsideChunk.bytes.length - 1,
        finalAddress: broadsideRunAddress,
      },
    },
    integrationGlue: {
      transportAddress: glueStagingAddress,
      transportRecordAddress: coldLowGlueRecordAddress,
      transportRecordOffset: lowCodeReservationBytes,
      holdingAddress: glueHoldingAddress,
      finalAddress: glueFinalAddress,
      bytes: glueModule.raw.length,
      packedBytes: glueModule.packed.length,
      externalChunk: glueRecord === null ? null : {
        sharedWith: "low-C image (4.5M-M2 merged record)",
        startSector: glueRecord.startSector,
        sectors: glueChunk.sectors,
        transportBytes: glueChunk.bytes.length,
        crc16: glueChunk.storageCrc16,
      },
    },
    directorRuntime: {
      implementation: directorModule.implementation,
      runAddress: directorRunAddress,
      endExclusive: directorRunAddress + directorModule.raw.length,
      reservedEndExclusive: directorGuardAddress,
      bytes: directorModule.raw.length,
      packedBytes: directorModule.packed.length,
      externalChunk: {
        startSector: directorRecord.startSector,
        sectors: directorChunk.sectors,
        transportBytes: directorChunk.bytes.length,
        crc16: directorChunk.storageCrc16,
      },
    },
    directorCodeRuntime: null,
    // Roadmap 4.3. The reader and the level buffer are both window residents;
    // the ATR carries each level image as its own sector run and the reader
    // reads it over SIO at START GAME.
    weaponRoles: {
      address: weaponRolesAddress, capacityBytes: weaponRolesCapacity, bytes: weaponRolesBytes,
      startSector: weaponRolesSector, sectors: weaponRolesSectors, file: weaponRolesDiskRun.file,
      fold: weaponRolesFold,
    },
    asteroidBonus: {
      address: bonusAddress, capacityBytes: bonusCapacity, bytes: bonusModule.raw.length,
      recordsAddress: LEVEL_BUFFER_ADDRESS + 0x700 + BONUS_PICKUP_OFFSET,
      recordBytes: BONUS_PICKUP_BYTES,
    },
    repairDock: {
      address: dockAddress, bytes: dockModule.raw.length, capacityBytes: dockSectors * 128,
      startSector: dockSector, sectors: dockSectors, file: dockDiskRun.file, fold: dockFold,
      descriptorAddress: dockData, descriptorBytes: DOCK_BYTES,
      recipeAddress: dockRecipe, recipeBytes: ISLAND_RECIPE_BYTES,
    },
    attract: {
      address: attractAddress, bytes: attractModule.raw.length, capacityBytes: attractCapacity,
      startSector: attractSector, sectors: attractSectors, file: attractDiskRun.file, fold: attractFold,
      menuAddress: attractMenuAddress, menuBytes: attractMenu.raw.length,
    },
    ...(godMode ? { godMode: true } : {}),
    campaign: {
      levelsPerRegion,
      startId: startRun.id,
      debugTerminal: levelDebugId !== null,
      module: {
        address: campaignAddress, capacityBytes: campaignCapacityBytes, bytes: campaignModuleBytes,
        startSector: campaignSector, sectors: campaignLoadSectors, file: "campaign.bin",
        fold: campaignFold, namesAddress: campaignNamesAddress, namesBytes: campaignNamesBytes,
      },
      regions: campaignRegions.map((region, index) => ({ ...region, bossAsset: bossOrder[index] })),
      levels: campaignLevels.map(level => ({
        ...level, bossRun: bossRunIndexForLevel(level.id) + 1, bossAsset: bossOrder[bossRunIndexForLevel(level.id)],
      })),
    },
    sectorReader: {
      address: sectorReaderAddress,
      bytes: sectorReaderModule.raw.length,
      capacityBytes: sectorReaderCapacityBytes,
      freeBytes: sectorReaderCapacityBytes - sectorReaderModule.raw.length,
      transport: "own DFMC LZ record, existing stage-2 decoder, final landing at $A000",
      levelBuffer: {
        address: levelBufferAddress,
        capacityBytes: levelBufferCapacityBytes,
        sectors: levelBufferSectors,
      },
      levels: levelRuns.map((run) => ({
        id: run.id,
        startSector: run.startSector,
        sectors: run.sectors,
        bytes: levelImages.get(run.id).length,
        file: `level-${run.id}.bin`,
        origin: "read over SIO at START GAME",
      })),
      // M5a-S1: the run read at $A006 and its directory.
      overlayDirectory: {
        address: sectorReaderLabels.get("overlay_directory"),
        entries: OVERLAY_DIRECTORY.length,
        bytes: OVERLAY_DIRECTORY.length * 5,
        names: OVERLAY_DIRECTORY,
      },
      slotAOverlaidFlag: sectorReaderLabels.get("sr_slot_a_overlaid"),
      summaryResidentFlag: sectorReaderLabels.get("sr_summary_resident"),
    },
    // M5a-S2 (docs/plans/m5-loading-boss.md §4.8): the level-summary screen.
    // VS65-157 (overlays v2 P1): the per-region behaviour runs; VS65-174
    // (campaign enemies v2 T2): one per level since.
    regionRuns: {
      window: { address: behaviourRunAddress, endExclusive: behaviourRunAddress + behaviourRunBytes,
        bytes: behaviourRunBytes, phase: "level (fighter/capital); menu data + attract menu tail in the menu phase; boss charset + slot C in the boss phase" },
      sectors: REGION_RUN_SECTORS,
      baseSector: behaviourRunBaseSector,
      highBaseSector: behaviourRunHighBaseSector,
      perLevel: true,
      header: { magic: "RG", format: 3, levelAddress: behaviourRunAddress + 3, armAddress: behaviourRunAddress + 4,
        armedValue: 0xa5 },
      dispatchAddress: behaviourRunAddress + behaviourRunBytes - 3,
      // VS65-167: free content room differs per run once a run ships
      // content (levels 1-3's Lockbolt); this is the emptiest run's.
      contentBytesPerRegion: Math.max(...behaviourRuns.map((run) => behaviourRunBytes - run.payloadBytes - run.tailBytes)),
      veneer: { address: directorLabels.get("region_run_call") ?? null,
        bytes: directorLabels.get("__REGION_VENEER_SIZE__") ?? null,
        record: "the merged low-C/GLUE cold record (DIRECTOR_C_LOW_RAM's last segment)" },
      loader: { address: 0x7af8, artTailOffset: 744, runs: summaryRegionLoaders },
      lookTable: { address: behaviourRunAddress + 8, bytesPerLook: 16, maxLooks: 15 },
      runs: behaviourRuns.map(({ level, region, startSector, sectors, data, fold, payloadBytes, tailBytes, file, content }) => ({
        level, region, startSector, sectors, bytes: data.length, payloadBytes, tailBytes,
        freeBytes: behaviourRunBytes - payloadBytes - tailBytes,
        fold: { lo: fold.lo, hi: fold.hi }, file, sha256: sha256(data), content })),
    },
    // VS65-166 (overlays v2 P2): the shared resident core for region enemies.
    regionHooks: (() => {
      const core = labels.get("region_core"), end = labels.get("region_core_end");
      const site = (name, link, bytes, what) => ({ name, address: link.get(name), bytes, what });
      const hooks = labels.get("region_hooks"), hooksEnd = labels.get("region_hooks_end");
      return {
        core: { address: core, endExclusive: end, bytes: end - core, segment: "STARFIELD",
          hole: "c1_free_music_tick (308 B); the rest of the hole stays reserved and empty",
          holds: "region_light_score, the undo list, region_hooks_restore" },
        hooks: { address: hooks, endExclusive: hooksEnd, bytes: hooksEnd - hooks, segment: "PICKUP_CODE",
          hole: "c1_free_menu_star_tick (73 B)", holds: "the look, tick and score hooks and region_disarm" },
        waveArm: { address: labels.get("region_wave_arm_hook"), bytes: 8, segment: "PICKUP_CODE",
          hole: "c1_free_menu_star_cycle (12 B)" },
        // VS65-202 (campaign enemies v2 T4): the hit hook, in BROADSIDE's C1
        // hole (an extension record with sector room: no boot sector).
        hitHook: { address: labels.get("region_hit_hook"), endExclusive: labels.get("region_hit_hook_end"),
          bytes: labels.get("region_hit_hook_end") - labels.get("region_hit_hook"), segment: "BROADSIDE",
          hole: "c1_free_handle_options_input_resident (93 B)",
          installedBy: "a run with a shield phase or a capped type (REGION_RUN_HIT)" },
        residentBytes: (end - core) + (hooksEnd - hooks) + 8 +
          (labels.get("region_hit_hook_end") - labels.get("region_hit_hook")),
        undoListBytes: labels.get("region_hook_sites_hi") - labels.get("region_hook_sites_lo"),
        entries: Object.fromEntries(["region_light_score", "region_hook_count", "region_hook_sites_lo",
          "region_hook_sites_hi", "region_hook_saved", "region_hooks_restore", "region_disarm",
          "region_look_hook", "region_wave_arm_hook", "region_tick_hook", "region_add_score", "region_hit_hook"]
          .map((name) => [name, labels.get(name)])),
        sites: [
          site("region_site_wave_arm", directorLabels, 2, "_asm_m3_wave_arm's JMP _m3_wave_arm operand"),
          site("region_site_tick", directorLabels, 2, "_asm_m3_tick's JMP _m3_path_tick operand"),
          site("region_site_look", regionKernelLabels, 3, "the kernel install's EOR #$8F / TAY -> JSR region_look_hook"),
          site("region_site_score", regionKernelLabels, 2, "light_destroyed_score's JSR light_add_score operand"),
          // VS65-202: only a run with REGION_RUN_HIT patches it.
          site("region_site_hit", regionKernelLabels, 2, "light_shot's JSR WEAPON_ROLES_LIGHT_HIT operand (hit runs only)"),
        ],
        disarmCallers: ["enter_frontend_state", "the boss entry (before its first read)"],
        installedBy: "the run's REGION_RUN_FN_INSTALL, asked by the loader through region_run_call after L2_INIT",
        shippedRunsInstall: false,
        probe: { file: "region-run-probe.bin", bytes: regionProbe.raw.length, onDisk: false,
          payloadBytes: parseViceLabels(regionProbe.labels.toString("utf8")).get("__REGION_RUN_SIZE__") },
        hitProbe: { file: "region-run-hit-probe.bin", bytes: hitProbe.raw.length, onDisk: false,
          payloadBytes: hitProbeLabels.get("__REGION_RUN_SIZE__") },
      };
    })(),
    levelSummary: {
      code: {
        address: summaryModuleAddress,
        bytes: levelSummaryModule.raw.length,
        endExclusive: summaryModuleAddress + summaryModuleCapacityBytes,
        capacityBytes: summaryModuleCapacityBytes,
        freeBytes: summaryModuleCapacityBytes - levelSummaryModule.raw.length,
        maxSectors: summaryCodeMaxSectors,
        startSector: summaryCodeSector,
        sectors: summaryCodeSectors,
        file: "level-summary.bin",
        displayList: levelSummaryModule.labels.toString("utf8").match(
          /^al ([0-9A-F]+) \.summary_display_list$/im)?.[1] ?? null,
      },
      art: {
        source: "assets/graphics/level-summary.json",
        sectorsPerRegion: SUMMARY_ART_SECTORS,
        staging: summaryStagingAddress,
        layout: SUMMARY_LAYOUT,
        runs: summaryArtRuns.map(({ region, hullStyle, startSector, sectors, data, usedBytes, file }) =>
          ({ region, hullStyle, startSector, sectors, bytes: data.length, usedBytes, file,
            sha256: sha256(data) })),
      },
      saveRecord: { sector: saveRecordSector, buffer: summaryStagingAddress, bytes: 128,
        shipped: "empty (all zero): BEST reads -- until the player earns one" },
      statBlock: { address: 0xac, bytes: 10 },
      mboss: { reservedSectors: [528, 583] },
    },
    // audit-hardening (docs/plans/audit-hardening.md §2-§3): the disk's
    // identity and the guard that checks every run a transition uses.
    diskGuard: (() => {
      const guardLabels = parseViceLabels(lightKernelModule.labels.toString("utf8"));
      const start = guardLabels.get("__DISK_GUARD_RUN__") ?? guardLabels.get("guard_begin");
      const end = guardLabels.get("guard_end");
      const hexSum = (sum) => (sum === null ? null :
        `$${((sum.hi << 8) | sum.lo).toString(16).toUpperCase().padStart(4, "0")}`);
      return {
        address: start,
        bytes: end - start,
        record: "the Light kernel's DFMC record (owner Q2: +1 extension sector)",
        identity: {
          sector: identitySectorNumber,
          directoryEntry: OVERLAY_IDENTITY,
          block: [...diskIdentity].map((byte) => byte.toString(16).padStart(2, "0")).join(""),
          magic: diskIdentity.subarray(0, 4).toString("latin1"),
          layoutId: layoutId(diskLayout),
          layout: diskLayout,
        },
        fold: "per accepted sector: a += its SIO carry-wrap sum; b += a + carry (16-bit)",
        directorySums: OVERLAY_DIRECTORY.map((name, index) => ({ index, name,
          expected: index === OVERLAY_SAVE_RECORD ? "never checked" : hexSum(diskGuardSums[index]) })),
        bossHeadSums: bossHeadSums.map(hexSum),
        summaryArtSums: summaryArtSums.map(({ sum }) => hexSum(sum)),
        summaryLevelSums: summaryLevelSums.map(({ sum }) => hexSum(sum)),
      };
    })(),
    // M5a-S1 (docs/plans/m5-loading-boss.md §4.1): overlay slot A and the
    // capital vector table. Restore variant (b): the capital group stays in its
    // boot record; the run below is read only after another overlay used the slot.
    contentModule: {address:0x1180,endExclusive:0x1900,capacityBytes:1920,usedBytes:parseViceLabels(contentModule.labels.toString()).get("content_end")-0x1180,runIndex:OVERLAY_CONTENT,validAddress:0x86b3,phase:"checked fighter/capital content; disarmed before boss"},
    l2: { address: 0x1900, endExclusive: 0x2000, capacityBytes: 1792, usedBytes: l2Used, freeBytes: 1792-l2Used, postOneReserveBytes: 256, runIndex: OVERLAY_L2, phase: "fighter/capital; overwritten by boss" },
    menuFrontend: {
      codeAddress: labels.get("__MENU_CODE_RUN__"), codeBytes: menuCodeBytes,
      dataBytes: menuOverlayBytes, imageBytes: menuRun.data.length,
      reservationSectors: 40,
      reclaimed: [...labels.entries()].filter(([name]) => /^c1_free_.*_end$/.test(name))
        .map(([name, endExclusive]) => {
          const base = name.slice(0, -4), address = labels.get(base);
          const segment = address < 0x4000 ? (address < loadAddress + codeBytes ? "CODE" : "RODATA")
            : address < 0x5e10 ? "STARFIELD" : address < 0x8000 ? "BROADSIDE"
            : address < 0x9000 ? "PICKUP_CODE" : "ENTITY_CODE";
          return { name: base, segment, address, endExclusive, bytes: endExclusive - address };
        }),
      policy: "vacated resident spans held empty to preserve every gameplay and level-image address; no new gameplay calls",
    },
    overlays: {
      baseSector: overlayBaseSector,
      slotA: {
        address: slotAddress,
        endExclusive: slotEnd,
        bytes: capitalSlotImage.length,
        firstRoutine: "update_broadside",
        sha256: sha256(capitalSlotImage),
      },
      capitalVectors: {
        address: capitalVectorImage[0].windowAddress,
        entries: capitalVectorImage.length,
        bytes: capitalVectorImage.length * 3,
        table: capitalVectorImage.map(({ constant, target, address, windowAddress }) =>
          ({ name: constant, target, targetAddress: address, address: windowAddress })),
        // audit-hardening: moved from the reader to the Light kernel's link.
        imageInLightKernel: parseViceLabels(lightKernelModule.labels.toString("utf8"))
          .get("capital_vector_image"),
      },
      runs: overlayRuns.map(({ index, name, startSector, sectors, destination, data, file }) => ({
        index, name, startSector, sectors, destination, bytes: data.length,
        sha256: sha256(data), file,
      })),
      sectorsUsed: overlayRuns.reduce((total, run) => total + run.sectors, 0),
    },
    // M5b-S4a-i (docs/plans/m5-loading-boss.md §5.13.4; owner answers Q-B5,
    // Q-B8): the boss's homes, its runs and the entry they make.
    boss: {
      death: { codeBytes: bossDeath.rawBytes, codeCapacity: 3584,
        codeFree: 3584 - bossDeath.rawBytes, buffer: { address: 0x1e00, bytes: 512 },
        scratch: { address: 0x4c00, bytes: 576 }, diskSectors: bossDeath.sectors + 4,
        bootstrapAddress: 0x5200, runAddress: 0x1000, atrSectors: 1040 },
      claim: { start: BOSS_CLAIM.start, endExclusive: BOSS_CLAIM.endExclusive,
        bytes: BOSS_CLAIM.endExclusive - BOSS_CLAIM.start,
        owner: "owner answers Q-B5 and Q7: the region charset, slot C, the scratch page, slot D; the boss sector only" },
      slotA: { address: slotAddress, bytes: bossSlotUsed, capacityBytes: slotABytes,
        freeBytes: slotABytes - bossSlotUsed, sectors: bossCodeSectors },
      install: { address: bossInstallAddress, bytes: bossInstallUsed, capacityBytes: installBytes,
        freeBytes: installBytes - bossInstallUsed, sectors: bossInstallSectors },
      slotC: { address: BOSS_SLOT_C_ADDRESS, bytes: bossSlotCUsed, codeBytes: bossSlotCCodeBytes,
        capacityBytes: BOSS_SLOT_C_BYTES, freeBytes: BOSS_SLOT_C_BYTES - bossSlotCUsed,
        sectors: bossSlotCSectors },
      scratch: { address: BOSS_SCRATCH_ADDRESS, bytes: bossScratchUsed, capacityBytes: BOSS_SCRATCH_BYTES,
        freeBytes: BOSS_SCRATCH_BYTES - bossScratchUsed,
        columnMap: bossLabels.get("boss_column_map"), ring: bossLabels.get("boss_ring") },
      slotD: { address: BOSS_SLOT_D_ADDRESS, bytes: bossSlotDUsed, codeBytes: bossSlotDCodeBytes,
        capacityBytes: BOSS_SLOT_D_BYTES, freeBytes: BOSS_SLOT_D_BYTES - bossSlotDUsed,
        sectors: bossSlotDSectors },
      // S5-1 (owner decision Q9): slot F, the HUD charset's unused upper half,
      // each region's block (today its look tail) read there at the entry.
      slotF: { address: BOSS_SLOT_F_ADDRESS, capacityBytes: BOSS_SLOT_F_BYTES,
        lookTail: { address: bossRegions[0].lookTailAddress, bytes: bossRegions[0].lookTail.length },
        // S5-3: a block with region code is its look tail's 110 B and the code
        // (S5-4: region 3's field or region 4's gravity well).
        blocks: bossRegions.map((region, index) => {
          const code = region.fieldCodeBytes ?? region.gravityCodeBytes ?? region.railCodeBytes;
          const bytes = code === undefined ? region.lookTail.length : BOSS_LOOK_TAIL_MAX_BYTES + code;
          return { region: index + 1, bytes, lookTailBytes: region.lookTail.length,
            codeBytes: code ?? 0, sectors: region.runs.block.sectors,
            startSector: bossRegionRunSector(index, "block"), freeBytes: BOSS_SLOT_F_BYTES - bytes };
        }) },
      // M5b-S4b.5: slot E over the expanded hull maps, the boss sector only.
      slotE: { address: BOSS_SLOT_E_ADDRESS, bytes: bossSlotEUsed, codeBytes: bossSlotECodeBytes,
        capacityBytes: BOSS_SLOT_E_BYTES, freeBytes: BOSS_SLOT_E_BYTES - bossSlotEUsed,
        sectors: bossSlotESectors },
      // M6: the lance run (the window's tail from $BBFF down), the meter's
      // length per difficulty (journal §BG) and the readiness indicator.
      lance: { address: BOSS_LANCE_ADDRESS, capacityBytes: BOSS_LANCE_BYTES, sectors: BOSS_LANCE_SECTORS,
        startSector: bossLanceSector,
        bytes: lanceUsed,
        codeBytes: bossLabels.get("__LANCE_CODE_SIZE__"), dataBytes: bossLabels.get("__LANCE_DATA_SIZE__") ?? 0,
        bssBytes: bossLabels.get("__LANCE_BSS_SIZE__"),
        // The owner's smoke of e76ddee: the lance's state in the zero page.
        zeroPage: { address: BOSS_LANCE_ZP_ADDRESS, bytes: bossLabels.get("__LANCE_ZP_SIZE__"),
          capacityBytes: BOSS_LANCE_ZP_BYTES },
        windowEnd: windowCEnd, meterFrames: lanceMeterFrames(),
        chargeFrames: lanceChargeFrames, chargeUpDivisor: LANCE_CHARGE_UP_DIVISOR,
        // Journal §BL: the second run, page 4 (slot H).
        page: { address: BOSS_LANCE_PAGE_ADDRESS, capacityBytes: BOSS_LANCE_PAGE_BYTES,
          sectors: BOSS_LANCE_PAGE_SECTORS, startSector: BOSS_LANCE_PAGE_SECTOR, bytes: lancePageUsed },
        // M6 stage 1b (journal §BL 3, 5, 7): the HUD meter and the torpedo's look.
        hudMeter: { label: 15, cells: [16, 17, 18, 19], hollow: bossLabels.get("LANCE_METER_HOLLOW") ?? 59,
          full: bossLabels.get("LANCE_METER_FULL") ?? 60 },
        torpedo: { look: "spindle", step: 1, fireHoldFrames: 50, hullRows: 11, exhaustRows: 13,
          flameShortRows: 9, flameLongRows: 13, blastRows: 8, blastFrames: 5 } },
      laserFixtureTier,
      ...(laserTierValue === null ? {} : { laserTier: laserTierValue }),
      order: bossOrder,
      // feat/boss-banners (decisions AL 2, AY): the banner's RAM at the entry.
      banner: { runAddress: BANNER_RUN_ADDRESS, runMaxSectors: BANNER_RUN_MAX_SECTORS,
        largestRunBytes: Math.max(...bossBanners.map((banner) => banner.bytes)), codeBytes: bannerCodeBytes,
        keepAddress: bossLabels.get("__BOSS_BANNER_KEEP_RUN__"), keepBytes: bossLabels.get("__BOSS_BANNER_KEEP_SIZE__") +
          bossLabels.get("__BOSS_BANNER_KEEP_BSS_SIZE__"),
        buffer: BANNER_BUFFER, bufferBytes: BANNER_PAYLOAD_BYTES,
        // VS65-246: four runs of lines around P0's page, which holds the ship.
        picture: bannerPictureRanges(), shipPage: [BANNER_SHIP_PAGE << 8, (BANNER_SHIP_PAGE << 8) + 0xff],
        rows: [BANNER_WARNING_ROW, BANNER_SCREEN_END - 1],
        displayList: BANNER_DL, displayListBytes: bossLabels.get("banner_dl_tail_end") - bossLabels.get("banner_dl_tail") + 5 + BANNER_HEIGHT * 3,
        baseSector: BANNER_BASE_SECTOR, regionSectors: BANNER_REGION_SECTORS },
      charset: { address: bossRegions[0].runs.charset.address, capacityBytes: 1024 },
      reservedSectors: { code: [bossReservationSector, bossReservationSector + bossReservationSectors - 1],
        regions: [bossRegionBaseSector, bossRegionAreaEnd - 1],
        blocks: [BOSS_BLOCK_BASE_SECTOR, BOSS_BLOCK_BASE_SECTOR + bossRegionCount * BOSS_BLOCK_SECTORS - 1],
        // feat/boss-banners: 10 sectors a region from 280.
        banners: [BANNER_BASE_SECTOR, BANNER_BASE_SECTOR + bossRegionCount * BANNER_REGION_SECTORS - 1],
        // M6 (journal §BG): the lance runs' own sectors (§BL: + page 4's two).
        lance: [BOSS_LANCE_BASE_SECTOR, BOSS_LANCE_BASE_SECTOR + BOSS_LANCE_RUNS_SECTORS - 1] },
      runs: bossDiskRuns.map(({ name, startSector, sectors, destination, data, file }) =>
        ({ name, startSector, sectors, destination, bytes: data.length, sha256: sha256(data), file })),
      regions: bossRegions.map((region, index) => ({
        region: index + 1, name: region.name, style: region.style, codes: region.codeCount,
        stageStep: region.stageStep, charsetBytes: region.charsetBytes,
        charsetSectors: region.runs.charset.sectors, modules: region.modules.length,
        // S5-2: the finale's floor (fire.finaleCooldown; 0 = no finale).
        finaleCooldown: region.fire.finaleCooldown,
        // feat/boss-r1-twin-lasers: the twin cannons' names (one laser, fired
        // from them in turn), or null.
        twin: region.twin,
        // The band rows the display list shows; the ring's rows under them.
        bandShownRows: region.bandShownRows,
        // fix/r4-immobile: a still band's position (motion.framesPerColourClock
        // 0: the band never drifts), or null for a drifting band.
        stillAt: region.tables[BOSS_TABLE.framesPerStep] === 0 ? region.tables[BOSS_TABLE.start] : null,
        // S5-3: the force field (null without one): its row, its halves with
        // their generators, its code's bytes in the block (slot F).
        field: region.field === null ? null : { row: region.field.row, code: region.field.code,
          rowCells: BOSS_BAND_B_ADDRESS + (region.field.row - BOSS_BAND_A_ROWS) * BOSS_BAND_COLUMNS,
          halves: region.field.halves.map(({ from, to, generators }) => ({ from, to,
            generators: generators.map((index) => region.modules[index].name) })),
          codeBytes: region.fieldCodeBytes ?? 0, blockBytes: BOSS_LOOK_TAIL_MAX_BYTES + (region.fieldCodeBytes ?? 0) },
        // S5-4: the gravity well (null without one): its cadences, the spires,
        // the core and the axis (the beam the well pulls the ship into), its
        // code's bytes in the block (slot F).
        gravity: region.gravity === null ? null : { framesPerStep: region.gravity.framesPerStep,
          pulseFrames: region.gravity.pulseFrames, waveStep: region.gravity.waveStep,
          spires: region.gravity.spires.map((index) => region.modules[index].name),
          core: region.modules[region.gravity.core].name, axis: region.modules[region.gravity.axis].name,
          axisSlot: region.gravity.axisSlot, codeBytes: region.gravityCodeBytes ?? 0 },
        // S5-5: the sliding rails and the hangar (null without them): the
        // cadences and geometry, each side's guns and cannon by name, the
        // rails' code's bytes in the block (slot F).
        ...(region.rails === null ? {} : { rails: { framesPerStep: region.rails.framesPerStep,
          delayFrames: region.rails.delayFrames, pulseFrames: region.rails.pulseFrames,
          pitch: region.rails.pitch, positions: region.rails.positions, rowFirst: region.rails.rowFirst,
          // feat/boss-order-scale (the L, decision AX 5): the foot in the
          // armour row - a covered cannon's beam starts under it.
          ...(region.rails.footRow === null ? {} : { foot: { row: region.rails.footRow, length: region.rails.footLength } }),
          sides: region.rails.sides.map((side) => ({ name: side.name, dir: side.dir, nose: side.nose, bumper: side.bumper,
            window: side.window, cannon: region.modules[side.cannon].name, cannonIndex: side.cannon,
            guns: side.guns.map((index) => region.modules[index].name), gunIndices: side.guns,
            // The owner's look at 110c274: the cannon's bay - its columns, the
            // cannon's last (lens) row and the armour row under it (the trace's
            // bay clauses).
            ...(region.modules[side.cannon].bay ? { bay: { x: region.modules[side.cannon].x,
              width: region.modules[side.cannon].width,
              lensRow: region.modules[side.cannon].row + region.modules[side.cannon].cavityRows - 1,
              armourRow: region.modules[side.cannon].row + region.modules[side.cannon].height - 1 } } : {}) })),
          codeBytes: region.railCodeBytes ?? 0 } }),
        ...(region.hangar === null ? {} : { hangar: { doors: region.modules[region.hangar.doors].name,
          core: region.modules[region.hangar.core].name, cueFrames: region.hangar.cueFrames,
          unlockFrames: region.hangar.unlockFrames, doorsIndex: region.hangar.doors,
          coreIndex: region.hangar.core, jamb: region.hangar.jamb ?? null,
          doorsX: region.modules[region.hangar.doors].x, doorsRow: region.modules[region.hangar.doors].row } }),
        // feat/boss-art (the owner's variant B, decision AV): the band rows
        // whose palette switches (a DLI on the row before each; the trace's
        // row-switch clauses).
        rowSwitches: region.rowPalette.switches,
        // feat/boss-banners: + the banner run (read after the theme run).
        entrySectors: BOSS_THEME_SECTORS + bossBanners[index].sectors + bossCodeSectors + bossInstallSectors + bossSlotCSectors +
          bossSlotDSectors + bossSlotESectors + BOSS_LANCE_RUNS_SECTORS +
          BOSS_BAND_A_SECTORS + BOSS_BAND_B_SECTORS + region.runs.charset.sectors +
          region.runs.block.sectors,
        // feat/boss-banners (owner decisions AL 2 and AY): the loading screen's
        // banner - its picture, the stored half's packed bytes, the run, the
        // bar's 8.8 step over the boss data's sectors after the banner shows.
        banner: { picture: bossBanners[index].id, file: bossBanners[index].file,
          packedBytes: bossBanners[index].packed.length, payloadBytes: bossBanners[index].payload.length,
          pictureSha256: sha256(bossBanners[index].pictureBytes), dataBytes: bossBanners[index].blockBytes,
          runBytes: bossBanners[index].bytes, runSectors: bossBanners[index].sectors,
          startSector: bossBanners[index].startSector, bossDataSectors: bossBanners[index].bossDataSectors,
          barStep: bossBanners[index].step, nameScrolled: bossBanners[index].title.nameScrolled,
          codeBytes: bannerCodeBytes,
          // The owner's smoke of 2026-10-18: the screen's sectors (read by the
          // cold tail, the screen up after them) and the rest (read under it).
          screenSectors: bossBanners[index].screenSectors, lateSectors: bossBanners[index].lateSectors,
          headOffset: bannerHeadOffset, headBytes: BANNER_HEAD_BYTES },
      })),
    },
    lightWingman: lightPlacement,
    // Light multiplicity step 1b (plan §3.1 [C1]): the fourth link. Its start
    // is the Director link's window end, so the two halves of the 1,536-B
    // window meet exactly and neither is sized by an estimate.
    lightKernel: {
      address: lightKernelAddress,
      bytes: lightKernelModule.raw.length,
      packedBytes: lightKernelModule.packed.length,
      capacityBytes: lightKernelCapacityBytes,
      freeBytes: lightKernelCapacityBytes - lightKernelModule.raw.length,
      endExclusive: lightKernelAddress + lightKernelModule.raw.length,
      windowLimit: 0x3b00,
      cHalfEndExclusive: windowCEnd,
      vectors: Object.fromEntries(LIGHT_KERNEL_VECTORS.map(([name], index) =>
        [name, lightKernelAddress + index * 3])),
      transport: "own checked DFMC record, LZ, held until loader bitmap unpack",
      // VS65-33: LIFE and the Light kill routines, in every level image.
      levelTails: levelTails.map(({ name, address, bytes, capacityBytes }) => ({
        name, address, bytes, capacityBytes, file: `light-kernel-level-${name.toLowerCase()}.bin`,
        fileBytes: capacityBytes })),
    },
    residentCapacity: residentWindowSegment === null ? null : {
      window: {
        address: residentWindowAddress,
        endExclusive: residentWindowAddress + residentWindowBytes,
        bytes: residentWindowBytes,
        usedBytes: residentWindowSegment.data.length,
        freeBytes: residentWindowBytes - residentWindowSegment.data.length,
        owner: "HYBRID_C_SECTOR",
        packedBytes: residentWindowSegment.packed.length,
        transport: "second LZ stream of the pickup/collision record",
        glueHoldingAddress,
      },
      arena: directorModule.arenaSegment === undefined ? null : (() => {
        const arena = directorModule.arenaSegment;
        // Worst case for sizing the record: the full capacity of pseudo-random bytes.
        const worstPacked = packBroadsideLzss(deterministicCapacityBytes(hybridArenaCapacityBytes));
        const sectorsFor = (packedBytes) =>
          Math.ceil((packedBytes + chunkLoaderConstants.chunkFooterBytes) / 128);
        return {
          step: "4.5M-M3",
          owner: "HYBRID_C_ARENA",
          address: hybridArenaAddress,
          endExclusive: hybridArenaEndExclusive,
          capacityBytes: hybridArenaCapacityBytes,
          usedBytes: arena.data.length,
          freeBytes: hybridArenaCapacityBytes - arena.data.length,
          asmBytes: arena.arena.asmBytes,
          codeBytes: arena.arena.codeBytes,
          rodataBytes: arena.arena.rodataBytes,
          segments: ["HYBRID_ASM_ARENA", "HYBRID_C_ARENA", "HYBRID_C_ARENA_RODATA"],
          anchor: "hybrid_arena_anchor (1-B rts, HYBRID_ASM_ARENA): keeps the record non-empty",
          replaces: "HYBRID_C_HEAVY window $7E12-$7F04 (243 B) and its 44-B transport tail " +
            "in the merged low-C/GLUE record",
          boundedBy: { below: "starfield stream A staging / pause-screen backup end $7BD0",
            above: "A2 display lists $7F10" },
          transport: arenaRecord === null ? null : {
            record: "own DFMC record, LZ, stagingId extension",
            finalDestination: arenaRecord.finalDestination,
            startSector: arenaRecord.startSector,
            sectors: arenaRecord.sectorCount,
            rawBytes: arenaRecord.rawLength,
            packedBytes: arenaRecord.packedLength,
            paddingBytes: arenaChunk.sectors * 128 - arenaRecord.packedLength -
              chunkLoaderConstants.chunkFooterBytes,
            landing: "direct: stage 2 decodes it to $7BD0; no hold, no publish copy",
          },
          ownersInArena: coldOwnersInArena,
          worstCaseFullArenaPackedBytes: worstPacked.length,
          worstCaseFullArenaSectors: sectorsFor(worstPacked.length),
        };
      })(),
      basicWindow: {
        step: "owner decision X",
        owner: "HYBRID_C_WINDOW",
        address: hybridWindowAddress,
        guardAddress: basicWindowGuardAddress,
        endExclusive: hybridWindowEndExclusive,
        capacityBytes: hybridWindowCapacityBytes,
        guardBytes: basicWindowEndExclusive - basicWindowGuardAddress,
        // The window carries BOTH links: the Director's window half at the
        // window base and the Light ASM kernel's own link above it. Counting only
        // the Director half reported the whole Light kernel as free space
        // (735 B against a real 27 B). The free figure below is the window's,
        // and equals lightKernel.freeBytes because the kernel link closes it.
        directorHalfBytes: directorModule.basicWindowBytes,
        lightKernelBytes: 0,
        usedBytes: directorModule.basicWindowBytes,
        freeBytes: hybridWindowCapacityBytes - directorModule.basicWindowBytes,
        beforeLanceFreeBytes: BOSS_LANCE_ADDRESS - windowCEnd,
        availability: "unconditional: disable_basic_rom forces PORTB bit 1 and writes " +
          "BASICF at every stage-2 entry",
        boundedBy: { below: `${levelBufferSectors}-sector level buffer ` +
            `$${levelBufferAddress.toString(16).toUpperCase()}-` +
            `$${(hybridWindowAddress - 1).toString(16).toUpperCase()}`,
          above: "sector reader BSS $BC00-$BC19, then the guard and the OS screen " +
            "$BC20-$BFFF (RAMTOP $C0 when BASIC is disabled at coldstart)" },
        guard: "HYBRID_C_WINDOW_GUARD $BC1A-$BC1F, reserved with no segment, plus the ld65 " +
          "assert \"HYBRID_C_WINDOW reaches the sector reader BSS at $BC00\"",
        contents: basicWindowSegment === null ? null
          : "Director: HYBRID_ASM_WINDOW + HYBRID_C_WINDOW + HYBRID_C_WINDOW_RODATA + HYBRID_C_WINDOW_FLOW + HYBRID_C_WINDOW_HEAVY + HYBRID_C_WINDOW_HEAVY_RODATA + HYBRID_ASM_HEAVY_WINDOW + HYBRID_C_WINDOW_LOOK",
        transport: basicWindowRecord === null ? null : {
          record: "own DFMC record, LZ, stagingId extension",
          finalDestination: basicWindowRecord.finalDestination,
          startSector: basicWindowRecord.startSector,
          sectors: basicWindowRecord.sectorCount,
          rawBytes: basicWindowRecord.rawLength,
          packedBytes: basicWindowRecord.packedLength,
          paddingBytes: basicWindowChunk.sectors * 128 - basicWindowRecord.packedLength -
            chunkLoaderConstants.chunkFooterBytes,
          landing: `direct: stage 2 decodes it to ` +
            `${hybridWindowAddress.toString(16).toUpperCase()} after disable_basic_rom`,
        },
      },
      pickupRecordPackedBytes: {
        pickupStream: packedPickupStream.length,
        windowStream: residentWindowSegment.packed.length,
        combined: packedWeaponPickupPhaseBank.length,
        coldCapacity: weaponPickupPackedCapacityBytes,
        coldMargin: weaponPickupPackedCapacityBytes - packedWeaponPickupPhaseBank.length,
      },
      tails: (() => {
        // Free bytes between the last byte a segment uses and the first byte of
        // its real neighbour. A negative tail means the segment has already run
        // into somebody else's memory, so refuse the build instead of shipping
        // the overrun in the manifest.
        const computed = {
          hybridCExtension: cExtensionSegment === undefined ? null :
            0x9000 - (cExtensionSegment.runAddress + cExtensionSegment.data.length),
          entityCode: directorPreRunAddress - (entityCodeRunAddress + entityCodeBytes),
          pickupStreamFill: pickupFileBytes - lightResidentBytes - pickupCodeBytes,
          a2Kernel: 0x0100 - a2KernelBytes,
        };
        const overrun = Object.entries(computed)
          .filter(([, tail]) => tail !== null && tail < 0)
          .map(([name, tail]) => `${name} ${tail} B`);
        if (overrun.length > 0) {
          throw new Error(`segment free tail is negative: ${overrun.join(", ")}`);
        }
        return computed;
      })(),
    },
    directorCodeRuntimes: directorCodeChunks.map(({ name, runAddress, transportAddress, data,
      packed: segmentPacked, lateCompressed, transportData, transportPacked, record, chunk }) => ({
      name,
      file: `encounter-director-code-${name}.bin`,
      runAddress,
      transportAddress: transportAddress ?? runAddress,
      endExclusive: runAddress + data.length,
      bytes: data.length,
      packedBytes: segmentPacked.length,
      ...(transportData === undefined ? {} : {
        transportRawBytes: transportData.length,
        transportPackedBytes: transportPacked.length,
      }),
      externalChunk: {
        startSector: record.startSector,
        sectors: chunk.sectors,
        transportBytes: chunk.bytes.length,
        crc16: chunk.storageCrc16,
      },
    })),
    capitalPlayerCollisionRuntime: {
      runAddress: capitalPlayerCollisionAddress,
      transportAddress: weaponPickupPackedStagingAddress,
      packedStreamOffset: pickupCodeRuntime.length,
      bytes: capitalPlayerCollisionModule.raw.length,
      packedBytes: capitalPlayerCollisionModule.packed.length,
      externalChunk: {
        startSector: pickupPhaseRecord.startSector,
        sectors: pickupPhaseChunk.sectors,
        transportBytes: pickupPhaseChunk.bytes.length,
        crc16: pickupPhaseChunk.storageCrc16,
      },
    },
    starfieldRuntime: {
      loadAddress: starfieldLoadAddress,
      runAddress: starfieldRunAddress,
      bytes: starfieldRuntimeBytes,
      reservedBytes: 0x092c,
      packedBytes: packedStarfieldRuntime.length,
      packedSourceAddress: packedStarfieldAddress,
      packedSourceEndExclusive: packedStarfieldEndAddress,
      pickupColdStagingAddress: weaponPickupColdStagingAddress,
      packedSourceToPickupMarginBytes: packedStarfieldToPickupMarginBytes,
      stagingAddress: starfieldStagingAddress,
      stagingBytes: starfieldStagingBytes,
      compression: "LZ-10/5, two independent streams expanded into one continuous destination",
      rawSplitOffset: starfieldSplit.rawSplitOffset,
      singleStreamPackedBytes: starfieldSplit.singleStreamPackedBytes,
      splitOverheadBytes: packedStarfieldRuntime.length - starfieldSplit.singleStreamPackedBytes,
      streams: starfieldSplit.streams.map((stream, index) => ({
        id: stream.id,
        rawOffset: stream.rawOffset,
        rawBytes: stream.rawBytes,
        packedBytes: stream.packed.length,
        packedSourceAddress: packedStarfieldAddress + starfieldSplit.streams.slice(0, index)
          .reduce((sum, earlier) => sum + earlier.packed.length, 0),
        stagingAddress: stream.address,
        stagingCapacityBytes: stream.capacityBytes,
        stagingEndExclusive: stream.address + stream.capacityBytes,
        idleWindowEndExclusive: stream.idleWindowEndExclusive,
        copy: "one resident 960-B pause-screen copy (copy_pause_screen), exact window, no spill",
        stagedEndExclusive: stream.address + stream.packed.length,
        marginBytes: stream.capacityBytes - stream.packed.length,
      })),
      packedTotalGate: {
        baselineBytes: starfieldPackedTotalBaselineBytes,
        correctionGateBytes: starfieldPackedTotalCorrectionGateBytes,
        hardGateBytes: starfieldPackedTotalHardGateBytes,
        actualBytes: packedStarfieldRuntime.length,
        hardGateMarginBytes: starfieldPackedTotalHardGateBytes - packedStarfieldRuntime.length,
        supersedes: {
          singleStreamCorrectionGateBytes: starfieldSingleStreamCorrectionGateBytes,
          singleStreamHardStagingBytes: starfieldSingleStreamHardStagingBytes,
          singleStreamPackedBytesAtSwap: starfieldSingleStreamPackedBytesAtSwap,
          note: "4.5M-M1 keeps the single-stream content headroom (+14 B to the hard gate, " +
            "-7 B to the open correction-gate decision) on top of the measured two-stream " +
            "total; the staging windows (960 + 1,032 B) are physical limits, not a budget",
        },
      },
    },
    a2Kernel: {
      loadAddress: a2KernelLoadAddress,
      runAddress: a2KernelRunAddress,
      sourceAddress: a2KernelSourceAddress,
      stagingAddress: bootA2StagingAddress,
      bytes: a2KernelBytes,
      reservedBytes: 0x0100,
      availability: "unconditional 64 KB RAM",
    },
    entityEffects: {
      source: "assets/graphics/entity-effects.json",
      sourceSha256: sha256(fs.readFileSync(entityEffectsDefinitionPath)),
      stateAddress: entityStateRunAddress,
      stateBytes: entityStateBytes,
      initializedBytes: entityStateBytes,
      liveFieldBytes: 212,
      interactiveSlots: entityEffectsAsset.pools.interactiveSlots,
      interactiveActiveLimit: entityEffectsAsset.pools.interactiveActiveLimit,
      effectSlots: entityEffectsAsset.pools.effectSlots,
      effectActiveLimit: entityEffectsAsset.pools.effectActiveLimit,
      codeLoadAddress: entityCodeLoadAddress,
      codeRunAddress: entityCodeRunAddress,
      codeBytes: entityCodeBytes,
      sharedRuntimeBytes: relocatedHullBytes,
      featureCodeBytes: entityFeatureCodeBytes,
      codeReservedBytes: entityEffectsAsset.pools.codeReservedBytes,
      codeBudget: {
        baselineBytes: debrisVisualPolishEntityCodeBaselineBytes,
        approvedDeltaBytes: debrisVisualPolishEntityCodeBudgetBytes,
        actualDeltaBytes: entityFeatureCodeBytes - debrisVisualPolishEntityCodeBaselineBytes,
        limitBytes: debrisVisualPolishEntityCodeBaselineBytes +
          debrisVisualPolishEntityCodeBudgetBytes,
        remainingBytes: debrisVisualPolishEntityCodeBaselineBytes +
          debrisVisualPolishEntityCodeBudgetBytes - entityFeatureCodeBytes,
        destructibleDebris: {
          baselineBytes: destructibleDebrisEntityCodeBaselineBytes,
          approvedDeltaBytes: destructibleDebrisEntityCodeBudgetBytes,
          actualBytes: entityFeatureCodeBytes,
          actualDeltaBytes: entityFeatureCodeBytes - destructibleDebrisEntityCodeBaselineBytes,
          limitBytes: destructibleDebrisEntityCodeBaselineBytes +
            destructibleDebrisEntityCodeBudgetBytes,
        },
        weaponPickupRapidFire: {
          baselineBytes: runtimePayloadCompactionBaselineEntityCodeBytes + 124,
          actualBytes: entityFeatureCodeBytes,
          actualDeltaBytes:
            entityFeatureCodeBytes - (runtimePayloadCompactionBaselineEntityCodeBytes + 124),
        },
        weaponPickupSpreadShot: {
          baselineBytes: spreadShotBaselineEntityFeatureBytes,
          actualBytes: shieldBoosterBaselineEntityFeatureBytes,
          actualDeltaBytes: shieldBoosterBaselineEntityFeatureBytes - spreadShotBaselineEntityFeatureBytes,
          hardDeltaBytes: spreadShotHardRuntimeDeltaBytes,
        },
        weaponPickupShield: {
          baselineBytes: shieldBoosterBaselineEntityFeatureBytes,
          actualBytes: shieldBoosterBaselineEntityFeatureBytes,
          actualDeltaBytes: 0,
          hardDeltaBytes: shieldBoosterHardRuntimeDeltaBytes,
        },
        frontendH31: {
          baselineBytes: frontendH31BaselineEntityFeatureBytes,
          actualBytes: entityFeatureCodeBytes,
          actualDeltaBytes: entityFeatureCodeBytes - frontendH31BaselineEntityFeatureBytes,
          hardDeltaBytes: frontendH31HardRuntimeDeltaBytes,
        },
      },
      packedBytes: packedEntityCodeRuntime.length,
      packedSourceAddress: entityPackedSourceAddress,
      initialPackedSourcesEndExclusive: initialPackedSourcesEnd,
      initialPackedSourcesLastAddress,
      stagedSourceAddress: entityStagedSourceAddress,
      stagedEndAddress: entityStagedEndAddress - 1,
      stagedEndExclusive: entityStagedEndAddress,
      sourceToStagingMarginBytes: entityStagedSourceAddress - initialPackedSourcesEnd,
      sourceStagingOverlapBytes: Math.max(
        0, initialPackedSourcesEnd - entityStagedSourceAddress,
      ),
      stagingCopyDirection: "backward",
      stagingToBroadsideMarginBytes: broadsideRunAddress - entityStagedEndAddress,
      stagingLifecycle: {
        starfieldDestinationAddress: starfieldRunAddress,
        starfieldDestinationEndExclusive: starfieldRunEndAddress,
        starfieldDestinationOverlapStartAddress: entityStagingStarfieldOverlapStart,
        starfieldDestinationOverlapEndExclusive: entityStagingStarfieldOverlapEnd,
        starfieldDestinationOverlapBytes: entityStagingStarfieldOverlapBytes,
        stagingReleasedBeforeStarfieldExpansion: true,
      },
      compression: "LZ-10/5",
      deterministicFillTestByte: 0xa5,
      gameplayTopScanline: entityEffectsAsset.coordinateSystem.gameplayTopScanline,
      gameplayBottomExclusive: entityEffectsAsset.coordinateSystem.gameplayBottomExclusive,
      logicalRows: entityEffectsAsset.coordinateSystem.logicalRows,
      archetypeCount: entityEffectsAsset.archetypes.length,
      descriptorBytes: entityEffectsAsset.descriptor.length,
      glyphBytes: entityEffectsAsset.glyphs.length + entityEffectsAsset.effectGlyphs.length +
        entityEffectsAsset.weaponPickupRapidFire.maximumFootprintRows * 2 * 8,
      debrisGlyphBytes: entityEffectsAsset.glyphs.length,
      effectGlyphBytes: entityEffectsAsset.effectGlyphs.length,
      weaponPickupGlyphBytes: entityEffectsAsset.pickupGlyphs.length,
      spreadPickupGlyphBytes: entityEffectsAsset.spreadPickupGlyphs.length,
      shieldPickupGlyphBytes: entityEffectsAsset.shieldPickupGlyphs.length,
      glyphIndex: labels.get("ENTITY_DEBRIS_GLYPH_BASE"),
      glyphCount: (entityEffectsAsset.glyphs.length + entityEffectsAsset.effectGlyphs.length) / 8 +
        entityEffectsAsset.weaponPickupRapidFire.maximumFootprintRows * 2,
      debrisGlyphCount: entityEffectsAsset.glyphs.length / 8,
      effectGlyphCount: entityEffectsAsset.effectGlyphs.length / 8,
      weaponPickupGlyphCount: entityEffectsAsset.pickupGlyphs.length / 8,
      weaponPickupGlyphIndex: labels.get("WEAPON_PICKUP_GLYPH_BASE"),
      spreadPickupGlyphCount: entityEffectsAsset.spreadPickupGlyphs.length / 8,
      spreadPickupGlyphIndex: labels.get("WEAPON_PICKUP_SPREAD_GLYPH_BASE"),
      shieldPickupGlyphCount: entityEffectsAsset.shieldPickupGlyphs.length / 8,
      shieldPickupGlyphIndex: labels.get("WEAPON_PICKUP_SHIELD_GLYPH_BASE"),
      dynamicPickupGlyphBankShared: false,
      pickupPhaseGlyphCount: entityEffectsAsset.weaponPickupRapidFire.maximumFootprintRows * 2,
      pickupPhaseCount: entityEffectsAsset.weaponPickupRapidFire.verticalPhaseCount,
      pickupPhaseBankAddress: weaponPickupRuntimeAddress,
      pickupPhaseBankBytes: 0,
      pickupPhaseSourceBytes: weaponPickupPhaseBank.length,
      pickupPhaseBankRuntimeReferences: 0,
      pickupCodeAddress: pickupCodeRunAddress,
      pickupCodeBytes,
      pickupPhaseRuntimeBytes: weaponPickupPhaseRuntime.length,
      pickupPhasePackedBytes: packedWeaponPickupPhaseBank.length,
      pickupPhaseExternalChunk: {
        startSector: pickupPhaseRecord.startSector,
        sectors: pickupPhaseChunk.sectors,
        transportBytes: pickupPhaseChunk.bytes.length,
        crc16: pickupPhaseChunk.storageCrc16,
        stagingAddress: weaponPickupPackedStagingAddress,
        finalRuntimeAddress: weaponPickupRuntimeAddress,
        coldCapacityBytes: weaponPickupPackedCapacityBytes,
        coldMarginBytes: weaponPickupPackedCapacityBytes - packedWeaponPickupPhaseBank.length,
      },
      newGlyphsFromFoundation: entityEffectsAsset.glyphs.length / 8 - 1,
      runtimeBudget: {
        historicalGateWallCycles: runtimeHeadroomHistoricalWallGate,
        historicalGatePreserved: true,
        baselineWallCycles: entityEffectsBaselineWallCycles,
        baselinePhysicalHeadroomCycles: entityEffectsBaselinePhysicalHeadroom,
        approvedFeatureDeltaCycles: entityEffectsApprovedWallDelta,
        featureWallLimitCycles: entityEffectsFeatureWallLimit,
        minimumPhysicalHeadroomCycles: entityEffectsFeatureMinimumHeadroom,
        measuredWallCycles:
          wallTrace?.gate.entity_effects_foundation?.measured_wall_cycles ?? null,
        actualDeltaCycles:
          wallTrace?.gate.entity_effects_foundation?.actual_delta_cycles ?? null,
        remainingApprovedCycles:
          wallTrace?.gate.entity_effects_foundation?.remaining_approved_cycles ?? null,
        missedSynchronization: wallTrace?.gate.missed_frames ?? null,
        deadlineOverruns: wallTrace?.gate.deadline_overrun_frames ?? null,
        passed: wallTrace?.gate.entity_effects_foundation?.passed ?? null,
        debrisVisualPolish: {
          baselineWallCycles: debrisVisualPolishBaselineWallCycles,
          baselinePhysicalHeadroomCycles: debrisVisualPolishBaselineHeadroomCycles,
          approvedFeatureDeltaCycles: debrisVisualPolishApprovedWallDelta,
          featureWallLimitCycles: debrisVisualPolishWallLimit,
          minimumPhysicalHeadroomCycles: debrisVisualPolishMinimumHeadroom,
          measuredWallCycles:
            wallTrace?.gate.debris_visual_polish?.measured_wall_cycles ?? null,
          actualDeltaCycles:
            wallTrace?.gate.debris_visual_polish?.actual_delta_cycles ?? null,
          remainingApprovedCycles:
            wallTrace?.gate.debris_visual_polish?.remaining_approved_cycles ?? null,
          missedSynchronization: wallTrace?.gate.missed_frames ?? null,
          deadlineOverruns: wallTrace?.gate.deadline_overrun_frames ?? null,
        },
        enemyBreakupEffects: {
          baselineWallCycles: enemyBreakupBaselineWallCycles,
          baselinePhysicalHeadroomCycles: enemyBreakupBaselineHeadroomCycles,
          targetDeltaCycles: enemyBreakupTargetDeltaCycles,
          hardDeltaCycles: enemyBreakupHardDeltaCycles,
          targetWallLimitCycles: enemyBreakupBaselineWallCycles +
            enemyBreakupTargetDeltaCycles,
          hardWallLimitCycles: enemyBreakupBaselineWallCycles +
            enemyBreakupHardDeltaCycles,
          minimumPhysicalHeadroomCycles: enemyBreakupMinimumHeadroomCycles,
          measuredWallCycles:
            wallTrace?.gate.enemy_breakup_effects?.measured_wall_cycles ?? null,
          actualDeltaCycles:
            wallTrace?.gate.enemy_breakup_effects?.actual_delta_cycles ?? null,
          remainingTargetCycles:
            wallTrace?.gate.enemy_breakup_effects?.remaining_target_cycles ?? null,
          remainingHardCycles:
            wallTrace?.gate.enemy_breakup_effects?.remaining_hard_cycles ?? null,
          missedSynchronization: wallTrace?.gate.missed_frames ?? null,
          deadlineOverruns: wallTrace?.gate.deadline_overrun_frames ?? null,
        },
        explosionColourFlash: {
          baselineWallCycles: explosionFlashBaselineWallCycles,
          baselinePhysicalHeadroomCycles: explosionFlashBaselineHeadroomCycles,
          approvedFeatureDeltaCycles: explosionFlashApprovedWallDelta,
          featureWallLimitCycles: explosionFlashWallLimit,
          deltaLimitedMinimumPhysicalHeadroomCycles:
            explosionFlashBaselineHeadroomCycles - explosionFlashApprovedWallDelta,
          absoluteMinimumPhysicalHeadroomCycles: explosionFlashAbsoluteMinimumHeadroom,
          measuredWallCycles:
            wallTrace?.gate.explosion_colour_flash?.measured_wall_cycles ?? null,
          actualDeltaCycles:
            wallTrace?.gate.explosion_colour_flash?.actual_delta_cycles ?? null,
          remainingApprovedCycles:
            wallTrace?.gate.explosion_colour_flash?.remaining_approved_cycles ?? null,
          missedSynchronization: wallTrace?.gate.missed_frames ?? null,
          deadlineOverruns: wallTrace?.gate.deadline_overrun_frames ?? null,
        },
        destructibleDebris: {
          baselineWallCycles: destructibleDebrisBaselineWallCycles,
          baselinePhysicalHeadroomCycles: destructibleDebrisBaselineHeadroomCycles,
          targetDeltaCycles: destructibleDebrisTargetDeltaCycles,
          hardDeltaCycles: destructibleDebrisHardDeltaCycles,
          targetWallLimitCycles: destructibleDebrisBaselineWallCycles +
            destructibleDebrisTargetDeltaCycles,
          hardWallLimitCycles: destructibleDebrisBaselineWallCycles +
            destructibleDebrisHardDeltaCycles,
          minimumPhysicalHeadroomCycles: destructibleDebrisMinimumHeadroomCycles,
          measuredWallCycles:
            wallTrace?.gate.destructible_debris?.measured_wall_cycles ?? null,
          actualDeltaCycles:
            wallTrace?.gate.destructible_debris?.actual_delta_cycles ?? null,
          remainingTargetCycles:
            wallTrace?.gate.destructible_debris?.remaining_target_cycles ?? null,
          remainingHardCycles:
            wallTrace?.gate.destructible_debris?.remaining_hard_cycles ?? null,
          missedSynchronization: wallTrace?.gate.missed_frames ?? null,
          deadlineOverruns: wallTrace?.gate.deadline_overrun_frames ?? null,
        },
        weaponPickupRapidFire: {
          baselineWallCycles: weaponPickupRapidFireBaselineWallCycles,
          baselinePhysicalHeadroomCycles:
            35568 - weaponPickupRapidFireBaselineWallCycles,
          targetDeltaCycles: weaponPickupRapidFireTargetDeltaCycles,
          hardDeltaCycles: weaponPickupRapidFireHardDeltaCycles,
          targetWallLimitCycles:
            weaponPickupRapidFireBaselineWallCycles + weaponPickupRapidFireTargetDeltaCycles,
          hardWallLimitCycles:
            weaponPickupRapidFireBaselineWallCycles + weaponPickupRapidFireHardDeltaCycles,
          minimumPhysicalHeadroomCycles: weaponPickupRapidFireMinimumHeadroomCycles,
          measuredWallCycles:
            wallTrace?.gate.weapon_pickup_rapid_fire?.measured_wall_cycles ?? null,
          actualDeltaCycles:
            wallTrace?.gate.weapon_pickup_rapid_fire?.actual_delta_cycles ?? null,
          missedSynchronization: wallTrace?.gate.missed_frames ?? null,
          deadlineOverruns: wallTrace?.gate.deadline_overrun_frames ?? null,
        },
        weaponPickupSpreadShot: {
          baselineWallCycles: spreadShotBaselineWallCycles,
          baselinePhysicalHeadroomCycles: 35568 - spreadShotBaselineWallCycles,
          targetDeltaCycles: spreadShotTargetDeltaCycles,
          hardDeltaCycles: spreadShotHardDeltaCycles,
          targetWallLimitCycles: spreadShotBaselineWallCycles + spreadShotTargetDeltaCycles,
          hardWallLimitCycles: spreadShotBaselineWallCycles + spreadShotHardDeltaCycles,
          minimumPhysicalHeadroomCycles: spreadShotMinimumHeadroomCycles,
          measuredWallCycles:
            wallTrace?.gate.weapon_pickup_spread_shot?.measured_wall_cycles ?? null,
          actualDeltaCycles:
            wallTrace?.gate.weapon_pickup_spread_shot?.actual_delta_cycles ?? null,
          missedSynchronization: wallTrace?.gate.missed_frames ?? null,
          deadlineOverruns: wallTrace?.gate.deadline_overrun_frames ?? null,
        },
        weaponPickupShield: {
          baselineWallCycles: shieldBoosterBaselineWallCycles,
          baselinePhysicalHeadroomCycles: 35568 - shieldBoosterBaselineWallCycles,
          targetDeltaCycles: shieldBoosterTargetDeltaCycles,
          hardDeltaCycles: shieldBoosterHardDeltaCycles,
          targetWallLimitCycles: shieldBoosterBaselineWallCycles + shieldBoosterTargetDeltaCycles,
          hardWallLimitCycles: shieldBoosterBaselineWallCycles + shieldBoosterHardDeltaCycles,
          minimumPhysicalHeadroomCycles: shieldBoosterMinimumHeadroomCycles,
          measuredWallCycles:
            wallTrace?.gate.weapon_pickup_shield?.measured_wall_cycles ?? null,
          actualDeltaCycles:
            wallTrace?.gate.weapon_pickup_shield?.actual_delta_cycles ?? null,
          missedSynchronization: wallTrace?.gate.missed_frames ?? null,
          deadlineOverruns: wallTrace?.gate.deadline_overrun_frames ?? null,
          extraVbiBoundaries: wallTrace?.gate.extra_vbi_boundaries ?? null,
        },
      },
    },
    runtimeCodeBudget: {
      measurement: "linked CODE + STARFIELD + BROADSIDE + A2_KERNEL + ENTITY_CODE + PICKUP_CODE bytes",
      baselineBytes: destructibleDebrisRuntimeCodeBaselineBytes,
      actualBytes: destructibleDebrisRuntimeCodeBytes,
      actualDeltaBytes: destructibleDebrisRuntimeCodeBytes -
        destructibleDebrisRuntimeCodeBaselineBytes,
      approvedDeltaBytes: destructibleDebrisRuntimeCodeBudgetBytes,
      remainingBytes: destructibleDebrisRuntimeCodeBaselineBytes +
        destructibleDebrisRuntimeCodeBudgetBytes - destructibleDebrisRuntimeCodeBytes,
      enemyBreakupEffects: {
        baselineBytes: enemyBreakupRuntimeCodeBaselineBytes,
        actualBytes: weaponPickupRapidFireBaselineRuntimeCodeBytes,
        actualDeltaBytes: weaponPickupRapidFireBaselineRuntimeCodeBytes -
          enemyBreakupRuntimeCodeBaselineBytes,
        approvedDeltaBytes: enemyBreakupRuntimeCodeBudgetBytes,
        remainingBytes: enemyBreakupRuntimeCodeBaselineBytes +
          enemyBreakupRuntimeCodeBudgetBytes - weaponPickupRapidFireBaselineRuntimeCodeBytes,
      },
      runtimePayloadCompaction: {
        baselineBytes: runtimePayloadCompactionBaselineLinkedBytes,
        actualBytes: weaponPickupRapidFireBaselineRuntimeCodeBytes,
        relocatedColdInitBytes:
          weaponPickupRapidFireBaselineRuntimeCodeBytes -
            runtimePayloadCompactionBaselineLinkedBytes,
        newGameplayBytes: 0,
      },
      weaponPickupRapidFire: {
        baselineBytes: weaponPickupRapidFireBaselineRuntimeCodeBytes,
        actualBytes: destructibleDebrisRuntimeCodeBytes,
        actualDeltaBytes:
          destructibleDebrisRuntimeCodeBytes - weaponPickupRapidFireBaselineRuntimeCodeBytes,
      },
      weaponPickupSpreadShot: {
        baselineBytes: spreadShotBaselineRuntimeCodeBytes,
        actualBytes: shieldBoosterBaselineRuntimeCodeBytes,
        actualDeltaBytes: shieldBoosterBaselineRuntimeCodeBytes - spreadShotBaselineRuntimeCodeBytes,
        targetDeltaBytes: spreadShotTargetRuntimeDeltaBytes,
        hardDeltaBytes: spreadShotHardRuntimeDeltaBytes,
      },
      weaponPickupShield: {
        baselineBytes: shieldBoosterBaselineRuntimeCodeBytes,
        actualBytes: shieldBoosterBaselineRuntimeCodeBytes,
        actualDeltaBytes: 0,
        hardDeltaBytes: shieldBoosterHardRuntimeDeltaBytes,
      },
      frontendH31: {
        baselineBytes: frontendH31BaselineRuntimeCodeBytes,
        actualBytes: destructibleDebrisRuntimeCodeBytes,
        actualDeltaBytes: destructibleDebrisRuntimeCodeBytes - frontendH31BaselineRuntimeCodeBytes,
        hardDeltaBytes: frontendH31HardRuntimeDeltaBytes,
      },
    },
    // Roadmap 4.6 step 2 (docs/plans/director-4.6.md §2.2, §3.4): the LevelDef
    // core page, and the offsets the Director reads it by. Both halves of the
    // contract are generated from scripts/level-compiler.mjs, so the C offsets
    // in src/c/director.c and the compiler's own layout cannot drift apart
    // without tests/level-compiler.test.mjs noticing.
    levelDef: {
      core: {
        home: "per-level image, behind the hull block",
        file: "level-core.bin",
        imageOffset: LEVEL_CORE_OFFSET,
        blockAddress: LEVEL_CORE_ADDRESS,
        blockBytes: LEVEL_CORE_BYTES,
        magic: LEVEL_CORE_MAGIC,
        headerBytes: CORE_HEADER_BYTES,
        maxSectors: MAX_SECTORS,
        maxWaves: MAX_WAVES,
        sectorArrayOffset: SECTOR_ARRAY_OFFSET,
        waveArrayOffset: WAVE_ARRAY_OFFSET,
      },
      payloadImageOffset: LEVEL_PAYLOAD_OFFSET,
      // Roadmap 4.6 step 5: read from here on - the Light looks by the
      // install, the weapon looks by the hostile glyph builder.
      payload: {
        home: "per-level image, behind the core page",
        file: "level-payload.bin",
        imageOffset: LEVEL_PAYLOAD_OFFSET,
        blockAddress: LEVEL_PAYLOAD_ADDRESS,
        blockBytes: LEVEL_PAYLOAD_BYTES,
      },
      geometryImageOffset: LEVEL_GEOMETRY_OFFSET,
      geometry: {
        home: "per-level image, behind the payload page",
        file: "level-geometry.bin",
        imageOffset: LEVEL_GEOMETRY_OFFSET,
        blockAddress: LEVEL_GEOMETRY_ADDRESS,
        blockBytes: LEVEL_GEOMETRY_BYTES,
      },
      // Keyed by the level START GAME loads: `level1` in the default build,
      // `level2` on --level=2.
      [`level${startRun.id}`]: {
        sectors: compiledLevels.get(startRun.id).sectors.length,
        waves: compiledLevels.get(startRun.id).waves.length,
        hullRows: compiledLevels.get(startRun.id).geometry.hullRows,
      },
    },
    loaderScreen: {
      mode: "mixed ANTIC F/E",
      source: "assets/graphics/loader-bitmap.json",
      sourceSha256: sha256(fs.readFileSync(loaderDefinitionPath)),
      referenceSha256: loaderDefinition.reference.sha256,
      width: loaderAsset.width,
      height: loaderAsset.height,
      bytesPerRow: loaderAsset.bytesPerRow,
      bitmapAddress: loaderAsset.bitmapAddress,
      secondLmsLine: loaderAsset.secondLmsLine,
      secondLmsAddress: loaderAsset.secondLmsAddress,
      packedBitmapBytes: loaderAsset.packedBitmap.length,
      unpackedBitmapBytes: loaderAsset.bitmapBytes.length,
      dliCount: loaderAsset.dliLines.length,
      durationFrames: loaderAsset.durationFrames,
    },
    capitalHulls: {
      source: "assets/graphics/capital-hulls.json",
      sourceSha256: sha256(fs.readFileSync(capitalHullsDefinitionPath)),
      displayMode: capitalHullsDefinition.displayMode,
      segmentRows: capitalHullsAsset.segmentRows,
      // Step 2: the per-level hull style. The mapping is build-time data — the
      // runtime carries no selector — and the block's home in the level image
      // is what main.s reads through build/level-hull-block.inc.
      levelStyles: campaignLevels.map(({ id: level }) => {
        const styleId = hullStyleIdForRun(level);
        return {
          level,
          styleId,
          styleName: `R${styleId}`,
          alliedColpf1: alliedColpf1ForRun(level),
          // VS65-107: the level's own surface glyphs, mirrored bytes as shipped.
          ...(hullGreebleChanges.has(level) ? {
            hullGreebles: hullGreebleChanges.get(level).map(({ name, slot, before, after }) => ({
              name, slot, before: Buffer.from(before).toString("hex"),
              after: Buffer.from(after).toString("hex"),
            })),
          } : {}),
          // VS65-227: the enemy glyphs' COLPF0 trim drawn hostile on a white-
          // or grey-highlight level (after any greebles), as shipped.
          ...(hullTrimChanges.has(level) ? {
            hostileTrim: hullTrimChanges.get(level).map(({ slot, before, after }) => ({
              slot, before: Buffer.from(before).toString("hex"), after: Buffer.from(after).toString("hex"),
            })),
          } : {}),
        };
      }),
      levelBlock: {
        home: "per-level image, behind the gameplay music block",
        file: "level-hull-block.bin",
        imageOffset: hullBlockImageOffset,
        imageSector: gameplayMusicSectors + 1,
        blockAddress: hullBlockAddress,
        blockBytes: hullBlockBytes,
        blockSectors: hullBlockSectors,
        paddingBytes: hullBlockSectors * 128 - hullBlockBytes,
        offsets: hullBlockOffsets,
        styleId: startLevelHullBlock[0],
        alliedColpf1: startLevelHullBlock[hullBlockAlliedColpf1Offset],
        levelDefFirstSector,
      },
      glyphCount: capitalHullsAsset.glyphs.length,
      glyphBytes: capitalHullsAsset.glyphBytes.length,
      packedMapAndMetadataBytes: capitalHullsAsset.packedDataBytes,
      runtimeMapBytes: capitalHullsAsset.runtimeMapBytes,
      turretCount: capitalHullsAsset.turrets.length,
      previewStartPhase: capitalHullsAsset.previewStartPhase,
      contourTransitions: Object.fromEntries(capitalHullsAsset.contourTransitionCounts),
      broadsideScheduleBytes: capitalHullsAsset.scheduleBytes.length,
      broadsideFire: {
        allocatedSlots: 3,
        activeLimit: capitalHullsAsset.broadside.activeLimit,
        delaysAfterFrames: capitalHullsAsset.schedule.map(({ delayAfterFrames }) => delayAfterFrames),
      },
      flagshipSector: {
        totalRows: capitalHullsAsset.sector.totalRows,
        streamRows: capitalHullsAsset.sector.streamRows,
        visibleRows: capitalHullsAsset.sector.visibleRows,
        moduleRows: capitalHullsAsset.sector.moduleRows,
        sidePhaseRows: capitalHullsAsset.sector.sidePhaseRows,
        sectionRows: Object.fromEntries(capitalHullsAsset.sector.sections.map((section) => [
          section.id,
          section.rows,
        ])),
        moduleSourceBytes: [...capitalHullsAsset.sector.moduleSourceRowsBySide.values()]
          .reduce((sum, bytes) => sum + bytes.length, 0),
        moduleSequenceBytes: [...capitalHullsAsset.sector.moduleSequences.values()]
          .reduce((sum, bytes) => sum + bytes.length, 0),
        turretLayoutSeed: capitalHullsAsset.sector.layoutSeed,
        turretRowsByDifficulty: Object.fromEntries(["easy", "medium", "hard"].map(
          (difficulty) => [difficulty, Object.fromEntries(["allied", "enemy"].map(
            (side) => [side,
              capitalHullsAsset.sector.cannonRowsByDifficulty.get(side).get(difficulty)]))],
        )),
        engineOverlayBytes: [...capitalHullsAsset.sector.engineOverlayMasks.values()]
          .reduce((sum, bytes) => sum + bytes.length, 0),
        prowOccupancyBytes: [...capitalHullsAsset.sector.prowOccupancyMasks.values()]
          .reduce((sum, bytes) => sum + bytes.length, 0),
        prowCollisionBytes: [...capitalHullsAsset.sector.prowCollisionBoundaries.values()]
          .reduce((sum, bytes) => sum + bytes.length, 0),
        engineAnimationFrames: capitalHullsAsset.sector.engineAnimationFrames,
        engineAnimationBytes: [...capitalHullsAsset.sector.engineGlyphs.values()]
          .reduce((sum, glyph) => sum + glyph.animationBytes.length * 8, 0),
        launchFlashFrames: capitalHullsAsset.sector.launchFlashFrames,
        capitalExplosion: {
          durationFrames: capitalHullsAsset.broadside.capitalExplosion.durationFrames,
          phaseFrames: capitalHullsAsset.broadside.capitalExplosion.phaseFrames,
          footprint: [
            capitalHullsAsset.broadside.capitalExplosion.width,
            capitalHullsAsset.broadside.capitalExplosion.height,
          ],
          pokeyChannel: capitalHullsAsset.broadside.capitalExplosion.soundChannel,
          soundFrames: capitalHullsAsset.broadside.capitalExplosion.soundFrequencyBytes.length,
        },
      },
    },
    enemyRoster: {
      source: "assets/graphics/enemy-roster.json",
      sourceSha256: sha256(fs.readFileSync(enemyRosterDefinitionPath)),
      inventoryCount: enemyRosterAsset.inventory.length,
      implementedCount: enemyRosterAsset.implemented.length,
      releaseArchetype: enemyRosterAsset.runtime.releaseArchetype,
      runtimeArtBytes: enemyRosterAsset.runtimeArtBytes,
      descriptorBytes: enemyRosterAsset.descriptorBytes,
      palette: {
        selectedId: enemyRosterAsset.runtime.colourPolicy.selected,
        releaseBodyValue: enemyRosterAsset.runtime.colourPolicy.bodyValue,
        artifactBodyValue: paletteCandidate?.value ?? enemyRosterAsset.runtime.colourPolicy.bodyValue,
        scannerValue: enemyRosterAsset.runtime.colourPolicy.accentValue,
      },
      movementPolicy: enemyRosterAsset.runtime.movementPolicy,
      raiderFormation: {
        memberCount: 3,
        guideVisible: false,
        memberVerticalOffsetsScanlines: [0, -24, -48],
        sharedPmgPlayers: ["P1", "P2"],
        independentStateAndHp: true,
        retainDestroyedGaps: true,
        replacementDuringFlight: false,
        leaderTransfer: false,
        maximumOrdinaryMachines: 3,
        lifecycleEndsAfterAllMembersLeaveOrAreDestroyed: true,
        blocksCapitalAdmissionUntilLifecycleEnd: true,
        weaponPoolSlots: 9,
        weaponActiveLimit: enemyRosterAsset.runtime.weaponPolicy.singlePulse.activeLimit,
        weaponOriginSelection: "round-robin living member",
      },
      weaponPolicy: enemyRosterAsset.runtime.weaponPolicy,
      projectileVisuals: capitalHullsAsset.broadside.projectileVisuals,
      damagePolicy: {
        priority: [
          "PLAYER_PROJECTILE",
          "PLAYER_CONTACT",
          "CAPITAL_HOSTILE",
          "CAPITAL_ALLIED",
          "ENEMY_PROJECTILE",
          "CLEANUP",
        ],
        scoreAwarding: ["PLAYER_PROJECTILE", "PLAYER_CONTACT", "CAPITAL_HOSTILE"],
      },
      anchors: enemyRosterAsset.implemented.map((archetype) => ({
        id: archetype.id,
        reference: archetype.reference,
        height: archetype.height,
        hardwareWidth: archetype.hardwareWidth,
        visibleWidth: archetype.visibleWidth,
        logicalBounds: archetype.logicalBounds,
        hposBounds: archetype.hposBounds,
        frames: archetype.frames,
        releaseEnabled: archetype.releaseEnabled,
      })),
    },
    fighterWeapons: {
      source: "assets/graphics/fighter-weapons.json",
      sourceSha256: sha256(fs.readFileSync(fighterWeaponsDefinitionPath)),
      viewport: fighterWeaponsAsset.viewport,
      dynamicGlyphBase: fighterWeaponsAsset.dynamicGlyphBase,
      poolSlots: {
        player_fighter: fighterWeaponsAsset.player_fighter.poolSlots,
        interceptor: fighterWeaponsAsset.interceptor.poolSlots,
        total: fighterWeaponsAsset.totalSlots,
      },
      activeLimits: {
        player_fighter: fighterWeaponsAsset.player_fighter.activeLimit,
        interceptor: fighterWeaponsAsset.interceptor.activeLimit,
        total: fighterWeaponsAsset.player_fighter.activeLimit +
          fighterWeaponsAsset.interceptor.activeLimit,
      },
      runtimeStateBytes: fighterWeaponsAsset.stateBytes,
      sharedFighterExplosion: {
        frameCount: fighterWeaponsAsset.sharedFighterExplosion.frameCount,
        frameDurationFrames: fighterWeaponsAsset.sharedFighterExplosion.frameDurationFrames,
        totalFrames: fighterWeaponsAsset.sharedFighterExplosion.totalFrames,
        dimensions: [fighterWeaponsAsset.sharedFighterExplosion.widthBits,
          fighterWeaponsAsset.sharedFighterExplosion.heightScanlines],
        slots: fighterWeaponsAsset.sharedFighterExplosion.slots,
        artBytes: fighterWeaponsAsset.sharedFighterExplosion.outerBytes.length +
          fighterWeaponsAsset.sharedFighterExplosion.coreMasks.length,
      },
      player_fighter: fighterWeaponsAsset.player_fighter,
      interceptor: fighterWeaponsAsset.interceptor,
    },
    starfield: {
      source: "assets/graphics/starfield.json",
      sourceSha256: sha256(fs.readFileSync(starfieldDefinitionPath)),
      generationSeed: starfieldAsset.generationSeed,
      corridor: starfieldAsset.corridor,
      farLayer: {
        population: starfieldAsset.farLayer.population,
        representation: starfieldAsset.farLayer.representation,
        rateNumerator: starfieldAsset.farLayer.rateNumerator,
        rateDenominator: starfieldAsset.farLayer.rateDenominator,
        patternRows: starfieldAsset.farLayer.pattern.rows,
        patternBytes: starfieldAsset.farLayer.pattern.bytes.length,
        colourRegister: starfieldAsset.farLayer.colourRegister,
        glyphs: starfieldAsset.farLayer.glyphs.map(({ id, screenCode }) => ({ id, screenCode })),
      },
      nearLayer: {
        representation: starfieldAsset.nearLayer.representation,
        population: starfieldAsset.nearLayer.population,
        speedPixelsPerFrame: starfieldAsset.nearLayer.speedPixelsPerFrame,
        expectedVisible: starfieldAsset.expectedNearVisible,
        colourRegister: starfieldAsset.nearLayer.colourRegister,
        glyphs: starfieldAsset.nearLayer.glyphs.map(({ id, screenCode }) => ({ id, screenCode })),
      },
      twinkleEnabled: starfieldAsset.twinkle.enabled,
      twinkleIntervalFrames: starfieldAsset.twinkle.intervalFrames,
      glyphBytes: starfieldAsset.glyphBytes.length,
      runtimeStateBytes: starfieldAsset.stateBytes,
      pmgBytes: 0,
    },
    menuMusic: {
      source: "assets/music/menu-theme.json",
      sourceSha256: sha256(fs.readFileSync(menuMusicDefinitionPath)),
      title: menuMusicAsset.title,
      originalComposition: menuMusicAsset.originalComposition,
      targetFrameHz: menuMusicAsset.targetFrameHz,
      framesPerRow: menuMusicAsset.framesPerRow,
      rowsPerPattern: menuMusicAsset.rowsPerPattern,
      formatVersion: menuMusicAsset.formatVersion,
      patternCount: Object.keys(menuMusicAsset.patterns).length,
      sequencePatterns: menuMusicAsset.sequence.length,
      loopFrames: menuMusicAsset.loopFrames,
      loopSeconds: menuMusicAsset.loopSeconds,
      channelAllocation: menuMusicAsset.channels,
      channelMask: 0x0f,
      pitchCount: menuMusicAsset.pitchBytes.length,
      instrumentCount: menuMusicAsset.instrumentOrder.length,
      macroPageBytes: menuMusicAsset.macroPage.length,
      columnCount: menuMusicAsset.columnBytes.length,
      // Music only, no SFX. The owner declined a rescale (owner decision AB,
      // Q-V1): sketch B keeps its peak and is judged by ear in the emulator.
      peakVolumeSum: peakVolumeSum(renderOracleStream(menuMusicAsset)),
      runtimeCodeBytes: musicPlayerEnd - musicPlayerStart,
      runtimeDataBytes: musicDataEnd - musicDataStart,
      runtimeStateBytes: menuMusicAsset.stateBytes,
      runtimeZeroPageBytes: menuMusicAsset.zeroPageBytes,
    },
    gameplayMusic: {
      source: "assets/music/gameplay-theme.json",
      sourceSha256: sha256(fs.readFileSync(gameplayMusicDefinitionPath)),
      title: gameplayMusicAsset.title,
      originalComposition: gameplayMusicAsset.originalComposition,
      targetFrameHz: gameplayMusicAsset.targetFrameHz,
      framesPerRow: gameplayMusicAsset.framesPerRow,
      rowsPerPattern: gameplayMusicAsset.rowsPerPattern,
      formatVersion: gameplayMusicAsset.formatVersion,
      patternCount: Object.keys(gameplayMusicAsset.patterns).length,
      sequencePatterns: gameplayMusicAsset.sequence.length,
      loopFrames: gameplayMusicAsset.loopFrames,
      loopSeconds: gameplayMusicAsset.loopSeconds,
      channelAllocation: gameplayMusicAsset.channels,
      reservedSfxChannels: gameplayMusicAsset.reservedSfxChannels,
      channelMask: 0x03,
      audctlProfile: gameplayMusicAsset.audctl,
      columnCount: gameplayMusicAsset.columnBytes.length,
      channelPitchCounts: gameplayMusicAsset.channelPitches.map((list) => list.length),
      // Music only, no SFX. The gameplay levels are drafted at ~60 % so the
      // SFX stay on top; the owner tunes the balance in smoke (decision AB.3).
      peakVolumeSum: peakVolumeSum(renderOracleStream(gameplayMusicAsset,
        { pitches: menuMusicAsset.pitches })),
      runtimeCodeBytes: gameMusicPlayerEnd - gameMusicPlayerStart,
      runtimeDataBytes: gameMusicDataEnd - gameMusicDataStart,
      // Music v2 §1.4 placement G1: the player is code inside the per-level
      // image and executes from the level buffer, not from STARFIELD.
      placement: {
        home: "per-level image, behind the eight-byte header",
        file: "gameplay-music.bin",
        source: "src/hybrid/gameplay-music.s",
        config: "cfg/gameplay-music.cfg",
        blockAddress: gameplayMusicAddress,
        blockBytes: gameplayMusicModule.raw.length,
        blockReservedBytes: gameplayMusicCapacityBytes,
        blockFreeBytes: gameplayMusicCapacityBytes - gameplayMusicModule.raw.length,
        blockSectors: gameplayMusicSectors,
        levelDefFirstSector,
        vectors: Object.fromEntries(GAMEPLAY_MUSIC_VECTORS.map(([name], index) =>
          [name, gameplayMusicAddress + index * 3])),
      },
      runtimeStateBytes: gameplayMusicAsset.stateBytes,
      // One column byte read per channel per row: the generalised form of the
      // v1 GAME_MUSIC_EVENTS_PER_TICK_LIMIT assert (plan §2).
      columnReadsPerRow: 1,
      normalFrameCycles: runtimeTiming?.cpuDmaOff.gameplayMusicTickMinimumCycles ?? null,
      worstRowFrameCycles: runtimeTiming?.cpuDmaOff.gameplayMusicTickMaximumCycles ?? null,
      pauseOptionPollCycles: runtimeTiming?.cpuDmaOff.optionPollCycles ?? null,
      cpuWorstFrameCyclesDmaOff: runtimeTiming?.cpu_cycles_dma_off ?? null,
      cpuComparisonHeadroomCycles: runtimeTiming?.cpu_comparison_headroom ?? null,
      measuredWallCyclesDmaOn: runtimeTiming?.measured_wall_cycles_dma_on ?? null,
      measuredPhysicalHeadroomCycles: runtimeTiming?.measured_physical_headroom ?? null,
    },
    runtimeTiming,
    pause: {
      inputRegister: 0xd01f,
      optionMask: 0x04,
      screenBackupAddress: starfieldStagingAddress,
      screenBackupBytes: 0x03c0,
      zeroPageStateBytes: 1,
      activeFramePollCycles: 13,
      simulationTicksWhilePaused: 0,
      menuRows: ["RESUME", "GAME MUSIC: ON/OFF", "QUIT TO MENU"],
      quitConfirmationDefault: "NO",
    },
    runtimeEvidence: isReviewVariant ? null : {
      status: evidence.status === "pending" ? `${evidencePhase}-awaiting-trace`
        : releaseBuild ? "final-bound" : "normal-bound",
      phase: evidencePhase,
      evidenceCommit,
      staleFiles: evidence.staleFiles,
      warning: evidence.warning,
      artifacts: runtimeArtifacts,
      reportPath: wallTrace === null ? null : "docs/runtime-wall-trace.json",
      reportSha256: wallTrace === null ? null : sha256(fs.readFileSync(wallTracePath)),
    },
    artifacts: {
      "void-strike-65-boot.bin": { bytes: transportPayload.length, sha256: sha256(transportPayload) },
      "void-strike-65.atr": { bytes: atr.length, sha256: sha256(atr) },
    },
  };
  const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);

  writeFile(path.join(buildDirectory, "void-strike-65.bin"), transportPayload);
  writeFile(path.join(buildDirectory, "initial-boot.bin"), initialBoot.bytes);
  writeFile(path.join(buildDirectory, "broadside-extension.bin"), broadsideChunk.bytes);
  writeFile(path.join(buildDirectory, "weapon-pickup-extension.bin"), pickupPhaseChunk.bytes);
  writeFile(path.join(buildDirectory, "chunk-manifest.bin"), chunkManifest);
  writeFile(path.join(buildDirectory, "boot-stage2.bin"), patchedBootStage2);
  writeFile(path.join(buildDirectory, "resident-runtime.bin"), residentMain);
  writeFile(path.join(buildDirectory, "resident-runtime-suffix.bin"), residentRuntimeSuffix);
  writeFile(path.join(buildDirectory, "resident-runtime-suffix-packed.bin"), packedResidentRuntime);
  writeFile(path.join(buildDirectory, "boot-splash.bin"), bootSplashRuntime);
  writeFile(path.join(buildDirectory, "broadside-runtime.bin"), broadsideRuntime);
  writeFile(path.join(buildDirectory, "broadside-runtime-packed.bin"), packedBroadsideRuntime);
  writeFile(path.join(buildDirectory, "integration-glue.o"), glueModule.object);
  writeFile(path.join(buildDirectory, "integration-glue.lst"), glueModule.listing);
  writeFile(path.join(buildDirectory, "integration-glue.map"), glueModule.map);
  writeFile(path.join(buildDirectory, "integration-glue.lbl"), glueModule.labels);
  writeFile(path.join(buildDirectory, "integration-glue.bin"), glueModule.raw);
  writeFile(path.join(buildDirectory, "integration-glue-packed.bin"), glueModule.packed);
  writeFile(path.join(buildDirectory, "integration-abi.inc"), integrationAbiInclude);
  writeFile(path.join(buildDirectory, "encounter-director.o"), directorModule.object);
  if (directorModule.abiObject) {
    writeFile(path.join(buildDirectory, "encounter-director-abi.o"), directorModule.abiObject);
    writeFile(path.join(buildDirectory, "encounter-director-abi.lst"), directorModule.abiListing);
    writeFile(path.join(buildDirectory, "encounter-director-generated.s"),
      directorModule.generatedAssembly);
    writeFile(path.join(buildDirectory, "encounter-director-lifecycle.o"),
      directorModule.lifecycleObject);
    writeFile(path.join(buildDirectory, "encounter-director-lifecycle.lst"),
      directorModule.lifecycleListing);
    writeFile(path.join(buildDirectory, "encounter-director-lifecycle-generated.s"),
      directorModule.lifecycleGeneratedAssembly);
  }
  writeFile(path.join(buildDirectory, "encounter-director.lst"), directorModule.listing);
  writeFile(path.join(buildDirectory, "encounter-director.map"), directorModule.map);
  writeFile(path.join(buildDirectory, "encounter-director.lbl"), directorModule.labels);
  writeFile(path.join(buildDirectory, "encounter-director.bin"), directorModule.raw);
  writeFile(path.join(buildDirectory, "encounter-director-packed.bin"), directorModule.packed);
  writeFile(path.join(buildDirectory, "encounter-director-code.bin"), directorModule.codeRaw);
  writeFile(path.join(buildDirectory, "encounter-director-code-packed.bin"),
    directorModule.codePacked);
  for (const segment of directorModule.codeSegments) {
    writeFile(path.join(buildDirectory, `encounter-director-code-${segment.name}.bin`),
      segment.data);
    writeFile(path.join(buildDirectory, `encounter-director-code-${segment.name}-packed.bin`),
      segment.packed);
    if (segment.transportData !== undefined) {
      writeFile(path.join(buildDirectory,
        `encounter-director-code-${segment.name}-transport.bin`), segment.transportData);
    }
  }
  if (directorModule.windowSegment !== undefined) {
    writeFile(path.join(buildDirectory, "resident-window-runtime.bin"),
      directorModule.windowSegment.data);
    writeFile(path.join(buildDirectory, "resident-window-runtime-packed.bin"),
      directorModule.windowSegment.packed);
  }
  writeFile(path.join(buildDirectory, "capital-player-collision.o"),
    capitalPlayerCollisionModule.object);
  writeFile(path.join(buildDirectory, "capital-player-collision.lst"),
    capitalPlayerCollisionModule.listing);
  writeFile(path.join(buildDirectory, "capital-player-collision.map"),
    capitalPlayerCollisionModule.map);
  writeFile(path.join(buildDirectory, "capital-player-collision.lbl"),
    capitalPlayerCollisionModule.labels);
  writeFile(path.join(buildDirectory, "capital-player-collision.bin"),
    capitalPlayerCollisionModule.raw);
  writeFile(path.join(buildDirectory, "capital-player-collision-packed.bin"),
    capitalPlayerCollisionModule.packed);
  writeFile(path.join(buildDirectory, "light-kernel.o"), lightKernelModule.object);
  writeFile(path.join(buildDirectory, "light-kernel.lst"), lightKernelModule.listing);
  writeFile(path.join(buildDirectory, "light-kernel.map"), lightKernelModule.map);
  writeFile(path.join(buildDirectory, "light-kernel.lbl"), lightKernelModule.labels);
  writeFile(path.join(buildDirectory, "light-kernel.bin"), lightKernelModule.raw);
  writeFile(path.join(buildDirectory, "sector-reader.o"), sectorReaderModule.object);
  writeFile(path.join(buildDirectory, "sector-reader.lst"), sectorReaderModule.listing);
  writeFile(path.join(buildDirectory, "sector-reader.map"), sectorReaderModule.map);
  writeFile(path.join(buildDirectory, "sector-reader.lbl"), sectorReaderModule.labels);
  writeFile(path.join(buildDirectory, "sector-reader.bin"), sectorReaderModule.raw);
  writeFile(path.join(buildDirectory, "starfield-runtime.bin"), starfieldRuntime);
  writeFile(path.join(buildDirectory, "starfield-runtime-packed.bin"), packedStarfieldRuntime);
  for (const stream of starfieldSplit.streams) {
    writeFile(path.join(buildDirectory,
      `starfield-runtime-packed-${stream.id.toLowerCase()}.bin`), stream.packed);
  }
  writeFile(path.join(buildDirectory, "a2-kernel-runtime.bin"), a2KernelRuntime);
  writeFile(path.join(buildDirectory, "entity-code-runtime.bin"), entityCodeRuntime);
  writeFile(path.join(buildDirectory, "entity-code-runtime-packed.bin"), packedEntityCodeRuntime);
  // PICKUP_CODE proper (at __PICKUP_CODE_RUN__), excluding the LIGHT_RESIDENT
  // prefix and the zero fill before the collision module.
  writeFile(path.join(buildDirectory, "pickup-code-runtime.bin"), pickupCodeRuntime.subarray(
    lightResidentBytes, lightResidentBytes + pickupCodeBytes));
  writeFile(path.join(buildDirectory, "light-resident-runtime.bin"),
    pickupCodeRuntime.subarray(0, lightResidentBytes));
  writeFile(path.join(buildDirectory, "weapon-pickup-phase-runtime.bin"), weaponPickupPhaseRuntime);
  writeFile(path.join(buildDirectory, "weapon-pickup-phase-runtime-packed.bin"), packedWeaponPickupPhaseBank);
  writeFile(path.join(buildDirectory, "void-strike-65.map"), mapFile);
  writeFile(path.join(buildDirectory, "void-strike-65.lbl"), labelFile);
  writeFile(path.join(buildDirectory, "manifest.json"), manifestBytes);
  // The variant's artifacts land beside the intermediates it generated, in the
  // directory it owns; the default build alone writes dist/.
  const artifactDirectory = variantDirectoryName === null
    ? distDirectory
    : buildDirectory;
  writeFile(path.join(artifactDirectory, "void-strike-65-boot.bin"), transportPayload);
  writeFile(path.join(artifactDirectory, "void-strike-65.atr"), atr);
  writeFile(path.join(artifactDirectory, "void-strike-65-manifest.json"), manifestBytes);

  if (!isReviewVariant && !skipRuntimeMeasurement) validateBuildDirectory(rootDirectory);
  escortVariant?.assertConsumed();

  if (!quiet) {
    console.log(`Void Strike 65 ${gameVersion} ${evidencePhase} build successful` +
      (evidence.status === "pending" ? "; runtime evidence pending" : ""));
    console.log(`  boot    : ${initialBoot.bytes.length} bytes / ${bootSectors} sectors @ $${loadAddress.toString(16)}`);
    console.log(`  chunks  : ${transportPayload.length - initialBoot.bytes.length} bytes / ${extensionSectors} sectors`);
    console.log(`  total   : ${transportPayload.length} bytes / ${totalTransportSectors} occupied sectors`);
    console.log(`  entry   : $${startAddress.toString(16)}`);
    console.log(`  ATR     : ${atr.length} bytes`);
    console.log(`  staging : $${packedResidentStagingAddress.toString(16)} reused after BROADSIDE publish`);
    if (escortVariant !== null) {
      console.log(`  variant : boss escort ${escortVariantId.toUpperCase()} - ${escortVariant.summary}` +
        (levelDebugId === null ? "" : `, debug route level ${levelDebugId} sector ${levelDebugSector}`));
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (enemyReviewHarness) {
      console.log(`  variant : compile-time enemy review harness`);
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (enemyCombatReviewHarness) {
      console.log(`  variant : deterministic Interceptor combat review`);
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (paletteCandidate) {
      console.log(`  variant : enemy palette ${paletteCandidate.id} ($${paletteCandidate.value.toString(16).padStart(2, "0")})`);
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (menuSteelTwinkle) {
      console.log(`  variant : menu stars, steel twinkling too (steel -> off -> steel)`);
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (bomberHullFallbackValue !== null) {
      console.log(`  variant : Bomber hull ${bomberHullSlug.toLowerCase()} ` +
        `(hue $${bomberHullValue.toString(16).padStart(2, "0")}, full HP ` +
        `$${(bomberHullValue | 0x08).toString(16)})`);
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (playerColourValue !== null || bomberColourValue !== null) {
      console.log(`  variant : ` + [
        playerColourValue === null ? null : `player-side COLPF2 $${playerColourSlug.toUpperCase()}`,
        bomberColourValue === null ? null : `Bomber hull $${bomberColourSlug} ramp`,
        levelDebugId === null ? null : `level ${levelDebugId} entered at sector ${levelDebugSector + 1}`,
      ].filter(Boolean).join(", "));
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (campaignStartId !== null) {
      console.log(`  variant : campaign starts at level ${campaignStartId}, sector ${startSectorIndex + 1}`);
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (levelDebugId !== null) {
      console.log(`  variant : debug route - level ${levelDebugId}` +
        `${bossRegionValue === null ? "" : ` as level ${levelRunId} (boss region ${bossRegionValue})`}` +
        `, entered at sector ${levelDebugSector + 1}`);
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    } else if (hullStyleValue !== null) {
      console.log(`  variant : hull region ${hullStyleSlug.toUpperCase()} on every level ` +
        `(allied steel $${(alliedSteelValue ?? alliedColpf1ForLevel(
          1 + (hullStyleValue - 1) * levelsPerRegion)).toString(16)})`);
      console.log(`  output  : ${path.relative(rootDirectory, artifactDirectory)}`);
    }
  }
}

build().catch((error) => {
  console.error(error.stack ?? error.message);
  process.exitCode = 1;
});
