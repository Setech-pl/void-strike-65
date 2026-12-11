import crypto from "node:crypto";
import fs from "node:fs";
import { installedL2Image } from "./runtime-image.mjs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { parseViceLabels } from "./runtime-cycles.mjs";
import { LOADER_DISPLAY_LIST_ADDRESS, loadLoaderBitmapDefinition } from "./loader-assets.mjs";
import { runtimeArtifactSet, runtimeArtifactNames } from "./runtime-evidence.mjs";
import { canonicalPlayfield } from "./playfield.mjs";
import {bossDefeat} from "./boss-trace-completion.mjs";
import { BANNER_DL, BANNER_DMACTL } from "./boss-banner.mjs";
import { readStartMenuRuntimeState } from "./preview.mjs";
import { compileMenuStars, loadFrontendH31Definition } from "./frontend-h31-assets.mjs";
import {
  MENU_SCREENSHOT_GEOMETRY,
  checkMenuStarSky,
  expectedMenuCharset,
  insideStarCell,
  maskedRasterBytes,
  menuStarCellRects,
  menuStarSkyModel,
} from "./menu-raster-stars.mjs";
import { atari800ArtifactLaunches, validateAtari800Launch } from "./artifact-launch.mjs";
import { assertTraceEmulatorFresh } from "./atari800-trace-freshness.mjs";
import { focusedPalAcceptance, focusedReplayAcceptance } from "./focused-pal-acceptance.mjs";
import {HEAVY_LOOK_OFFSET, LEVEL_PAYLOAD_OFFSET, PAYLOAD_OFFSET} from './level-compiler.mjs';
import { assertDiagnosticRun, traceArtifactLayout } from "./trace-artifacts.mjs";
import {capitalEntrySessions,spreadCapitalSessions,validateCapitalEntry,validateCapitalObservers,validateSpreadCapital} from './frame-peak-routes.mjs';
import {
  acceptedShotsStartFireSound,
  capitalContactHitboxes,
  capitalCooldownWindowHeld,
  capitalDamageOutcomeHeld,
  heaviestDirectorFrame,
  lightCoverage,
  LIGHT_LIVE_STATES,
  LIGHT_TRACE_SLOTS,
  firstDliSelectsByteThree,
  pickupCapsuleDrawn,
  pickupReleaseClearedOnce,
  pickupTraversalFrameIntact,
  pickupVisibleRows,
  pickupTraversalReleased,
  pickupGrantRotation,
  raiderKillAccounting,
  slotFWriteClause,
  windowTailWriteClause,
} from "./trace-clause-observers.mjs";
import { executeDebrisDestructionTrace } from "./debris-destruction-runtime.mjs";
import { applyCampaignLevel, compileLevel, defaultHullAsset, loadCampaign, loadLevelSource }
  from "./level-compiler.mjs";
import { BOSS_BAND_A_ADDRESS, BOSS_BAND_COLUMNS, BOSS_TABLE, BOSS_TABLES_ADDRESS, bossRegionDirectory, compileBossRegion,
  loadBossRegionDraft } from "./boss-assets.mjs";
import { analyseDebrisGate } from "./debris-visibility-gate.mjs";
import { auditSamples as palTimingSamples, auditSession as auditPalTiming,
  reportAudits as reportPalTimingAudits, auditsPassed as palTimingAuditsPassed,
  reportAudit as reportPalTimingAudit, TARGET_CYCLES } from "./pal-timing-audit.mjs";
import { COMPATIBILITY_MACHINE, COMPATIBILITY_MACHINE_NAME, PINNED_CONFIG, SIO_MODE_PATCHED, SIO_MODE_REAL,
  TARGET_MACHINE, TARGET_MACHINE_NAME, atari800SioArguments } from "./atari800-machine.mjs";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const rootDirectory = path.resolve(scriptDirectory, "..");
// Reassigned once in main() for a debug-route run (scripts/trace-artifacts.mjs); VS65-133: and the level images' directory.
let buildDirectory = path.join(rootDirectory, "build", "runtime-wall-trace"), traceInputDirectory = path.join(rootDirectory, "build");
const reportPath = path.join(rootDirectory, "docs", "runtime-wall-trace.json");
const headerPath = path.join(scriptDirectory, "atari800-wall-trace.h");
// The boss band's first line (src/hybrid/boss.s BAND_TOP_Y = GAMEPLAY_TOP + 8);
// the lasers' missile rows are main's MISSILES label (LASER_MISSILES): since
// VS65-16 a logical line's byte, one below the $3B00 page (PMG_Y_SHIFT).
const BOSS_BAND_TOP_Y = 24;
const PAL_FRAME_CYCLES = 35_568;
// Roadmap 4.3 plan §10.3: a two-sector load that takes far longer than this
// means the wait primitive is wrong rather than the budget being tight. The
// emulator's wire is lossless and its byte spacing is 8 scanlines, so the
// MEASURED figure is a regression signal for the reader's own overhead only -
// never a hardware number.
const BOOT_LEVEL_LOAD_CEILING_FRAMES = 120;
const RING_SCREEN = canonicalPlayfield.ringBufferAddress;
const RING_END = canonicalPlayfield.ringBufferEnd;
const HISTORICAL_PHYSICAL_GATE_CYCLES = 31_568;
const ENTITY_EFFECTS_BASELINE_WALL_CYCLES = 31_440;
const ENTITY_EFFECTS_BASELINE_HEADROOM_CYCLES = 4_128;
const ENTITY_EFFECTS_APPROVED_DELTA_CYCLES = 600;
const ENTITY_EFFECTS_FEATURE_GATE_CYCLES = 32_040;
const DEBRIS_VISUAL_POLISH_BASELINE_WALL_CYCLES = 32_025;
const DEBRIS_VISUAL_POLISH_BASELINE_HEADROOM_CYCLES = 3_543;
const DEBRIS_VISUAL_POLISH_APPROVED_DELTA_CYCLES = 256;
const DEBRIS_VISUAL_POLISH_FEATURE_GATE_CYCLES = 32_281;
const DEBRIS_VISUAL_POLISH_ACCEPTED_WALL_CYCLES = 32_081;
const DEBRIS_VISUAL_POLISH_ACCEPTED_HEADROOM_CYCLES = 3_487;
const EXPLOSION_FLASH_BASELINE_WALL_CYCLES = 32_081;
const EXPLOSION_FLASH_BASELINE_HEADROOM_CYCLES = 3_487;
const EXPLOSION_FLASH_APPROVED_DELTA_CYCLES = 64;
const EXPLOSION_FLASH_FEATURE_GATE_CYCLES = 32_145;
const EXPLOSION_FLASH_ABSOLUTE_MINIMUM_HEADROOM_CYCLES = 3_200;
const EXPLOSION_FLASH_ACCEPTED_WALL_CYCLES = 32_122;
const EXPLOSION_FLASH_ACCEPTED_HEADROOM_CYCLES = 3_446;
const DESTRUCTIBLE_DEBRIS_BASELINE_WALL_CYCLES = 32_122;
const DESTRUCTIBLE_DEBRIS_BASELINE_HEADROOM_CYCLES = 3_446;
const DESTRUCTIBLE_DEBRIS_TARGET_DELTA_CYCLES = 640;
const DESTRUCTIBLE_DEBRIS_HARD_DELTA_CYCLES = 768;
const DESTRUCTIBLE_DEBRIS_TARGET_GATE_CYCLES = 32_762;
const DESTRUCTIBLE_DEBRIS_HARD_GATE_CYCLES = 32_890;
const DESTRUCTIBLE_DEBRIS_MINIMUM_HEADROOM_CYCLES = 2_800;
const ENEMY_BREAKUP_BASELINE_WALL_CYCLES = 32_719;
const ENEMY_BREAKUP_BASELINE_HEADROOM_CYCLES = 2_849;
const ENEMY_BREAKUP_TARGET_DELTA_CYCLES = 128;
const ENEMY_BREAKUP_HARD_DELTA_CYCLES = 224;
const ENEMY_BREAKUP_TARGET_GATE_CYCLES = 32_847;
const ENEMY_BREAKUP_HARD_GATE_CYCLES = 32_943;
const ENEMY_BREAKUP_MINIMUM_HEADROOM_CYCLES = 2_600;
const WEAPON_PICKUP_BASELINE_WALL_CYCLES = 32_869;
const WEAPON_PICKUP_BASELINE_HEADROOM_CYCLES = 2_699;
const WEAPON_PICKUP_TARGET_DELTA_CYCLES = 128;
const WEAPON_PICKUP_HARD_DELTA_CYCLES = 256;
const WEAPON_PICKUP_TARGET_GATE_CYCLES = 32_997;
const WEAPON_PICKUP_HARD_GATE_CYCLES = 33_125;
const WEAPON_PICKUP_MINIMUM_HEADROOM_CYCLES = 2_400;
const RAPID_ONLY_ACCEPTED_WALL_CYCLES = 32_956;
const RAPID_ONLY_ACCEPTED_HEADROOM_CYCLES = 2_612;
const SPREAD_SHOT_BASELINE_WALL_CYCLES = 32_040;
const SPREAD_SHOT_BASELINE_HEADROOM_CYCLES = 3_528;
const SPREAD_SHOT_TARGET_DELTA_CYCLES = 200;
const SPREAD_SHOT_HARD_DELTA_CYCLES = 500;
const SPREAD_SHOT_TARGET_GATE_CYCLES = 32_240;
const SPREAD_SHOT_HARD_GATE_CYCLES = 32_540;
const SPREAD_SHOT_MINIMUM_HEADROOM_CYCLES = 3_028;
const SHIELD_BASELINE_WALL_CYCLES = 33_020;
const SHIELD_READY_MAXIMUM_WALL_CYCLES = 32_068;
const SHIELD_READY_MINIMUM_HEADROOM_CYCLES = 3_500;
const SHIELD_READY_REQUIRED_RECOVERY_CYCLES = 952;
const SHIELD_BOOSTER_BASELINE_WALL_CYCLES = 32_072;
const SHIELD_BOOSTER_BASELINE_HEADROOM_CYCLES = 3_496;
const SHIELD_BOOSTER_TARGET_DELTA_CYCLES = 350;
const SHIELD_BOOSTER_HARD_DELTA_CYCLES = 496;
const SHIELD_BOOSTER_TARGET_GATE_CYCLES = 32_422;
const SHIELD_BOOSTER_HARD_GATE_CYCLES = 32_568;
// The DMA-on target (scripts/pal-timing-audit.mjs TARGET_CYCLES, 31,500 since
// M6 stage 1b: the HUD's DMA inside the measured window; 31,200 before).
const CAPITAL_HUNTER_ACCEPTED_CEILING_CYCLES = TARGET_CYCLES;
const SHIELD_BOOSTER_MINIMUM_HEADROOM_CYCLES = 3_000;
const EXPECTED_ATARI800_VERSION = "7.1.2";
const OFFICIAL_SOURCE_ARCHIVE_SHA256 =
  "9602badfd7c45551cb5c4cc77f862af377c43a07caaa0bfc77ac87f9179673e3";

const baselineSessions = [
  { difficulty: 2, policy: "neutral", fireDelay: 0, frames: 760 },
  ...Array.from({ length: 8 }, (_, fireDelay) => ({
    difficulty: 2,
    policy: (fireDelay & 1) !== 0 && fireDelay !== 5 ? "evasive" : "sweep",
    fireDelay,
    frames: 920,
  })),
  { difficulty: 1, policy: "evasive", fireDelay: 3, frames: 920 },
].map((session) => ({
  ...session,
  id: `${session.difficulty}-${session.policy}-fire${session.fireDelay}`,
  kind: "baseline-9040",
}));

const targetedSessions = [{
  id: "targeted-2-sweep-fire4",
  difficulty: 2,
  policy: "sweep",
  fireDelay: 4,
  frames: 920,
  kind: "targeted-heavy-coincidence",
}];

const cadenceSessions = [0, 1, 2].map((difficulty) => ({
  id: `cadence-${difficulty}-sweep-nofire`,
  difficulty,
  policy: "sweep",
  fireDelay: 4_000,
  frames: 400,
  kind: "parallax-cadence",
}));

const fighterFlashSessions = [{
  id: "flash-2-neutral-nofire",
  difficulty: 2,
  policy: "neutral",
  // Historical session ID retained. Increment 0 moves the no-fire enemy
  // explosion into player respawn; start FIRE at frame 41 to observe both
  // complete flash profiles while their original eligibility filters apply.
  fireDelay: 40,
  frames: 1_600,
  kind: "fighter-flash-coverage",
}];

const debrisEffectsSessions = [{
  id: "debris-effects-2-sweep-fire4",
  difficulty: 2,
  policy: "sweep",
  fireDelay: 4,
  frames: 5_000,
  kind: "debris-effects-coverage",
}];

const debrisSlot0BaselineSessions = [0, 1, 2].map((difficulty) => ({
  id: `debris-slot0-${difficulty}-sweep-fire4`,
  difficulty,
  policy: "sweep",
  fireDelay: 4,
  frames: 5_000,
  kind: "debris-slot0-baseline",
}));

// Debris visibility gate: natural replays only (no sector-poking policies).
// The two 9,000-frame difficulty-0 replays reach the first capital, return to
// the fighter sector and play out post-capital debris lives; the capital
// muzzle replay covers debris lives inside the capital sector.
const debrisVisibilityGateSessions = [
  { id: "debris-gate-0-evasive-fire3", difficulty: 0, policy: "evasive", fireDelay: 3,
    frames: 9_000 },
  { id: "debris-gate-0-neutral-fire0", difficulty: 0, policy: "neutral", fireDelay: 0,
    frames: 9_000 },
  { id: "debris-gate-capital-muzzle-ring-2-sweep-fire4", difficulty: 2,
    policy: "broadside-proof", fireDelay: 4, frames: 6_000 },
].map((session) => ({ ...session, kind: "debris-visibility-gate" }));

// SCENARIO EXTENDED 2026-09-22, owner-rule class (a) — a SECOND coverage
// session, not a weakened clause. The owner decision that made a debris SHOT
// kill a qualified kill changed the capsule cadence, which is what it was for.
// MEASURED: on a clean main build this replay collected RAPID, SPREAD and
// SHIELD; on this branch a debris kill completes the count ~100 frames
// earlier, that SPREAD capsule spawns at frame 1,956 and the player dies at
// frame 1,963 before reaching it, so the three-step type rotation never lands
// a SPREAD booster on the player and the Spread Shot screenshot clause stopped
// being satisfiable. Running the same replay longer does not help: it reaches
// GAME OVER, MEASURED over 7,000 frames.
//
// The scenario cannot contain the behaviour any more and the assertion is
// right, so the scenario gains a session and the assertion is untouched -
// never the other way round (docs/recorded-gate-failures.json,
// class a-stale-scenario). The added session is the same replay on EASY, where
// the player survives long enough to collect all three capsule types
// (MEASURED: booster states 3, 4 and 5 all appear); the original difficulty-2
// session ends before the earlier increment-0 boss arrival: its +2-scanline
// clauses cover world capsules, while boss capsules already move at +1.
const weaponPickupSessions = [{
  id: "weapon-pickup-2-hunt-fire4",
  difficulty: 2,
  policy: "hunt",
  fireDelay: 4,
  frames: 3_200,
  kind: "weapon-pickup-coverage",
}];

// The added session carries its OWN kind so that it contributes the missing
// Spread Shot screenshot and nothing else: every other weapon-pickup clause -
// the capsule's final draw, the +2 scanline raster motion, the booster release,
// the 16-frame smooth sequence - still reads exactly the rows and exactly the
// captures the difficulty-2 session produced before this change, unchanged.
const weaponPickupSpreadSessions = [{
  id: "weapon-pickup-spread-0-hunt-fire4",
  difficulty: 0,
  policy: "hunt",
  fireDelay: 4,
  frames: 6_000,
  kind: "weapon-pickup-spread-coverage",
}];

// fix/smoke-2026-10-07 P2, owner rule class (a), 2026-10-08: the scenario
// moves, the clause does not. The 16-frame capsule raster sequence needs a
// drawn capsule held for 18 consecutive frames with no effect on screen; the
// difficulty-2 coverage replay found it after level 1's capital (frame 2,339 on
// main, 38 frames) and in the boss sector (3,713). After the owner's decision
// of 2026-10-08 that replay meets one capsule in 4,000 frames - before the
// capital, under break-up effects (7 clean frames; MEASURED, also in 6,000) -
// because the thinner post-capital waves (Lights never count towards a
// capsule) give no third qualified kill. MEASURED replays (the first clean
// run): difficulty 2 hunt at fire delays 3, 5, 7: frame 200 for 36, 759 for 53,
// 204 for 28; difficulty 0 at 4: 495 for 42; difficulty 1 at 5: 493 for 55.
// Difficulty 2 at delay 3 is the smallest change from the coverage replay
// (its difficulty and policy) and its capsule comes before the capital. It
// carries its OWN kind, as the Spread session does: it contributes the
// sequence and nothing else, and every other weapon-pickup clause reads exactly
// the rows and captures the difficulty-2 coverage session produced.
const weaponPickupSequenceSessions = [{
  id: "weapon-pickup-sequence-2-hunt-fire3",
  difficulty: 2,
  policy: "hunt",
  fireDelay: 3,
  frames: 600,
  kind: "weapon-pickup-sequence-coverage",
}];

const pairShotSessions = [
  ["normal", "pairshot-normal"],
  ["rapid", "pairshot-rapid"],
  ["spread", "pairshot-spread"],
].map(([mode, policy]) => ({
  id: `pairshot-${mode}-atr-hard`,
  medium: "ATR",
  difficulty: 2,
  policy,
  fireDelay: 4,
  frames: 480,
  kind: "pairshot-native",
}));

const pairShotStaleSessions = [
  ["normal", "pairshot-normal"],
  ["rapid", "pairshot-rapid"],
  ["spread", "pairshot-spread"],
].map(([mode, policy]) => ({
  id: `pairshot-stale-${mode}-atr-hard`,
  medium: "ATR",
  difficulty: 2,
  policy,
  fireDelay: 4,
  frames: 3_000,
  kind: "pairshot-stale-native",
}));

const raiderRemnantSessions = pairShotStaleSessions.map((session) => ({
  ...session,
  id: session.id.replace("pairshot-stale", "raider-remnant"),
  kind: "raider-remnant-native",
}));

const raiderFirstWriterSessions = [
  ["normal", "pairshot-normal", 0],
  ["rapid", "pairshot-rapid", 2],
  ["spread", "pairshot-spread", 4],
].map(([mode, policy, fireDelay]) => ({
  id: `raider-first-writer-${mode}-atr-hard`,
  medium: "ATR",
  difficulty: 2,
  policy,
  fireDelay,
  frames: 5_400,
  kind: "raider-first-writer-native",
}));

const playerPairShotSpeedSessions = ["normal", "rapid", "spread"].map((mode) => ({
  id: `player-pairshot-speed-${mode}-atr-hard`,
  medium: "ATR",
  difficulty: 2,
  policy: `pairshot-speed-${mode}`,
  fireDelay: 0,
  frames: 4_200,
  kind: "player-pairshot-speed-native",
}));

const playerPairShotReentrySessions = ["normal", "rapid", "spread"].map((mode) => ({
  id: `player-pairshot-reentry-${mode}-atr-hard`,
  medium: "ATR",
  difficulty: 2,
  policy: `pairshot-reentry-${mode}`,
  fireDelay: 0,
  frames: 7_000,
  kind: "player-pairshot-reentry-native",
}));

const boosterAdmissionReentrySessions = Array.from({ length: 5 }, (_, run) => ({
  id: `booster-admission-reentry-${run + 1}-atr-hard`,
  medium: "ATR",
  difficulty: 2,
  policy: "booster-reentry",
  fireDelay: 0,
  // One full capital traversal plus an OPEN re-entry, still with production
  // gameplay/admission/pickup code; only the diagnostic sector cadence is held.
  frames: 3_600,
  kind: "booster-admission-native",
}));

const pmgLabSessions = [
  ["pmg-lab-fifth-player", "pmg-lab-fifth-player"],
  ["pmg-lab-ordinary-missiles", "pmg-lab-ordinary-missiles"],
  ["pmg-lab-single-missile", "pmg-lab-single-missile"],
].map(([id, policy]) => ({
  id,
  medium: "ATR",
  difficulty: 2,
  policy,
  fireDelay: 0,
  frames: 90,
  kind: "pmg-visibility-lab",
}));

// RE-SCRIPTED 2026-09-28, owner class (a) - a stale SCENARIO, the clause
// untouched. The post-loop traversal clause (below, "Native pickup did not
// remain one logical slot and one whole 16-row capsule") asks for 108
// consecutive ACTIVE frames on which `entity_active_mask === 2`: the pickup
// slot set, and NOTHING ELSE. Bit 0 of that mask is the debris slot, so the
// clause also requires the capsule's whole traversal to fall inside a
// debris-clear window.
//
// Roadmap 4.6 step 2 gave the sector's own hazard mask the debris decision and
// retired the per-phase budget tables, which moved the debris cadence; at
// fireDelay 4 the capsule goes ACTIVE on frame 171 and the window it needs
// ends at 252, so the last 26 of its 108 frames have a debris live beside it
// and read mask 3. The capsule's own three conjuncts - 16 plane rows, union
// $FF, one draw call - hold on 108/108 frames at every delay measured, so
// nothing about the capsule changed: only when it arrives relative to debris.
//
// MEASURED over fireDelay 0, 6, 7, 8, 9, 10, 12, 14, 16, 32, 64, 150, 250,
// 300 and 350: **8 is the only one with no violating frame**. It puts the
// capsule ACTIVE on frames 143-250 inside the debris-clear window 125-252 -
// 18 frames of lead and 2 of trail. The window is 128 frames and the capsule
// needs 108, so 20 frames is the whole slack the sector's debris cadence
// leaves anywhere in this replay; 8 spends it as well as it can be spent.
const weaponPickupTraversalSessions = [{
  id: "weapon-pickup-traversal-2-observe-fire8",
  difficulty: 2,
  policy: "pickup-observe",
  fireDelay: 8,
  frames: 1_800,
  kind: "weapon-pickup-traversal",
}];

const weaponPickupContactSessions = [{
  // The shipped campaign's fire-4 route takes a second capsule. Fire-6
  // retains a single collection and the complete nose-contact raster window.
  id: "weapon-pickup-contact-2-hunt-fire6",
  difficulty: 2,
  policy: "pickup-contact",
  fireDelay: 6,
  frames: 1_300,
  kind: "weapon-pickup-contact",
}, {
  // RE-SCRIPTED 2026-09-28, owner class (a) - a stale SCENARIO, the clause
  // untouched. The raster clause below ("final raster contains a cut capsule or
  // stale post-collection footprint") counts COLPF3 pixels in the capsule's own
  // 16-pixel column over the WHOLE captured image, and the observer captures
  // three frames after collection, so the count must fall under 40 on those
  // three. At fireDelay 4 on this build it reads 216 x9, 234, 202, 178, then
  // 46, 46, 0.
  //
  // MEASURED what those 46 pixels are: decoding the captures, frames 08-11
  // carry the capsule at y 176-191 (216 px) and frames 09-11 ALSO carry a
  // second COLPF3 run at y 0-6 (46 px) - a player projectile the capsule's
  // column happens to contain, already at the top of the screen while the
  // capsule is still there. On captures 12 and 13 only the y 0-6 run is left:
  // the capsule is gone from the raster, and the trace agrees - from the
  // collection frame on, `pickup_plane_rows` 0, `pickup_plane_union` 0 and
  // the pickup's own slot bit clear. Nothing is cut and nothing is stale; the
  // capsule is drawn as the GTIA fifth player in COLPF3 and so are the
  // fighter's missiles, so a shot fired up the capsule's column reads as
  // capsule pixels. Step 2 moved the Heavy cadence and with it the kill that
  // earns this capsule, which is how the shot and the capture window came to
  // coincide.
  //
  // MEASURED over fireDelay 0, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 48
  // and 64: only 5 and 48 pass every clause of this session. 0, 2, 3, 10, 12,
  // 16, 20, 24, 32 and 64 collect TWICE inside the 1,300 frames (the
  // "exactly once" clause), and 4, 6 and 8 leave 46-56 px on the last three
  // captures. 5 is taken as the smallest change from the original 4 that works:
  // it keeps the hunt policy firing at the same rate and reads 216 x9, 188,
  // 184, 160, then 28, 28, 28. 48 also passes but has the player firing once
  // per second, which is a different replay.
  id: "weapon-pickup-overlap-2-hunt-fire5",
  difficulty: 2,
  policy: "pickup-overlap",
  fireDelay: 5,
  frames: 1_300,
  kind: "weapon-pickup-overlap",
}];

const capitalMuzzleSessions = [{
  id: "capital-muzzle-ring-2-sweep-fire4",
  difficulty: 2,
  policy: "broadside-proof",
  fireDelay: 4,
  frames: 6_000,
  kind: "capital-muzzle-lifecycle",
}];

const broadsideTransientSessions = [
  ["ATR", 1, "neutral"],
  ["ATR", 1, "broadside-sides"],
  ["ATR", 2, "broadside-proof"],
].map(([medium, difficulty, policy]) => ({
  id: `broadside-transient-${medium.toLowerCase()}-${difficulty}-${policy}`,
  medium,
  difficulty,
  policy,
  fireDelay: 40_000,
  frames: 13_000,
  kind: "broadside-transient-lifecycle",
}));

const provisionalCapitalSessions = ["ATR"].flatMap((medium) =>
  [0, 1, 2].map((difficulty) => ({
    id: `early-enemy-${medium.toLowerCase()}-${difficulty}-cold-hunt-fire4`,
    medium,
    difficulty,
    policy: "early-hunt",
    fireDelay: 4,
    frames: 1_500,
    kind: "early-enemy-cold",
  })));

const raiderFormationSessions = [{
  id: "two-pmg-raiders-atr-hard",
  medium: "ATR",
  difficulty: 2,
  policy: "raider-proof",
  fireDelay: 200,
  frames: 1_000,
  kind: "two-pmg-raiders-native",
}];

// RE-SCRIPTED 2026-10-01 (trace-clause-repairs), class (a) - a stale SCENARIO,
// the clauses untouched. The 1,800-frame budget dates from 10f1be2
// (2026-09-10). MEASURED on this build: the capital sector is entered at frame
// 870 and is still in state 4 at frame 1,799; it returns to post-sector OPEN at
// frame 1,954 (one capital sector lasts about 1,084 frames on HARD), so the
// "did not return to post-sector OPEN" abort was the budget, not the runtime.
// 2,400 frames contain the return with 446 frames of slack for the
// readmission clause after it.
const raiderSectorSessions = [{
  id: "raider-sector-atr-hard",
  medium: "ATR",
  difficulty: 2,
  policy: "early-hunt",
  fireDelay: 4,
  frames: 2_400,
  kind: "raider-sector-lifecycle",
}];

/* Keep the real fighter approach, then observe contact with the capital
 * bolt under the normal damage pipeline. The campaign's longer preamble
 * needs the same 1,200-frame horizon as the exact geometry fixtures. */
const capitalContactSessions = [0, 1].map((owner) => ({
  id: `capital-contact-${owner === 0 ? "allied" : "hostile"}-medium`,
  difficulty: 1,
  policy: owner === 0 ? "capital-contact-allied" : "capital-contact-hostile",
  fireDelay: 4_000,
  // Retain the first contact and its sixteen rasters, before the next bolt.
  frames: 1_200,
  contactPreambleRow: 225,
  kind: "capital-projectile-contact",
  contactOwner: owner,
  /* Mid-body overlap: bolt raster top four scanlines below the player top,
   * the geometry these sessions have always steered to, expressed as the
   * named mode that replaced the legacy contact delta. */
  contactModeId: 1,
}));

const capitalPlayerGeometrySessions = [["ATR", 1], ["ATR", 2]].flatMap(([medium, difficulty]) =>
  [0, 1].flatMap((owner) => [
    ["top", 0, true], ["middle", 1, true], ["bottom", 2, true],
    ["near", 3, false],
  ].map(([contactMode, contactModeId, expectedHit]) => ({
    id: `capital-player-${medium.toLowerCase()}-${difficulty}-${owner === 0 ? "allied" : "hostile"}-${contactMode}`,
    medium,
    difficulty,
    policy: owner === 0 ? "capital-contact-allied" : "capital-contact-hostile",
    fireDelay: 4_000,
    // Accepted slower Heavy departure moves the natural capital past the
    // former 450/600-frame window. Keep the same exact geometry subjects.
    frames: 1200,
    // Reuse the canonical contact preamble: protect the approach only, then
    // release all state holds before testing the real damage pipeline.
    contactPreambleRow: owner === 0 ? 225 : 180,
    kind: "capital-player-geometry",
    contactOwner: owner,
    contactMode,
    contactModeId,
    expectedHit,
  }))));

/* MEASURED 2026-09-21 (owner decision, step 1 — the discriminator). These three
 * replays exist to prove the Director executes BOSS_HANDOFF -> DRAIN ->
 * terminal COMPLETE. At `d72dd6a`, where the evidence was last written, the
 * `sweep` bot was never once hit in 10,500 frames and reached the handoff at
 * frame 9279. At HEAD it loses a life at frame 2690 and reaches GAME OVER at
 * 6337, and GAME OVER runs `director_c_init`, which resets the world row to 0
 * and restarts the level — so the ~9,300 frames the handoff needs can never
 * accumulate, whatever the frame budget. Holding PLAYER_LIVES keeps this a
 * DIRECTOR gate rather than a survival gate: the fighter still takes damage,
 * dies and respawns, but the level is not restarted underneath the clause.
 * The trace-only observer is `DFTRACE_HOLD_PLAYER_LIVES`; no production byte is
 * patched. The survival loss itself is a gameplay-difficulty signal for the
 * owner and is recorded in STATUS, not gated here. */
/* M5a-S2 (class (a), the scenario moves, no clause weakens): the level's end
 * now leaves gameplay for the level-summary screen 50 frames after the terminal
 * COMPLETE, so these replays END there (`endAtSummary`) instead of flying on in
 * COMPLETE to the frame budget; `frames` stays the budget, the clauses below
 * assert the rows reach the summary inside it. */
// M5b-S3 (class (a)): level 1 now ends in its boss, and these replays fight
// it: the budget grows for the fight (MEASURED on MEDIUM: entry at frame 8,787,
// the three guns down by 10,243); the clauses below are unchanged in kind.
const DIRECTOR_COMPLETION_FRAMES = 15_000;
// VS65-39: the natural campaign-win-N replays' own budget. They end at the
// level's summary (levels 1-11) or at the menu after the finale (level 12).
// MEASURED (VS65-37): level 12's summary shows at host frame 14,893, the
// longest route of the twelve and within 1 % of the old 15,000 (a replay's
// rows are fewer than its host frames). A third more is the margin; a route
// that never reaches its summary still fails, only later.
const CAMPAIGN_WIN_FRAMES = 20_000;
// feat/boss-r1-tuning (owner decision 2026-10-10, class (a): the scenario
// moves, no clause weakens): the boss sector is played by the aiming bot
// (policy boss-aim: the sweep, frame for frame, until the boss entry; then
// under the nearest live, exposed weapon or plate that guards one, leading it
// for the drift). The plain sweep meets band columns 17-48 only and can never
// finish a boss with guns at its far ends. The fight's length is read as a
// ratio against main's plain-sweep replay (docs/plans/boss-r1-tuning.md §4.2).
const DIRECTOR_COMPLETION_POLICY = "boss-aim";
const directorCompletionSessions = [0, 1, 2].map((difficulty) => ({
  id: `director-complete-${difficulty}-natural-sweep-fire0`,
  difficulty,
  policy: DIRECTOR_COMPLETION_POLICY,
  fireDelay: 0,
  frames: DIRECTOR_COMPLETION_FRAMES,
  kind: "director-level-complete",
  holdPlayerLives: 3,
  endAtSummary: true,
}));
/* feat/boss-escort-flow (owner answer 6, 2026-10-10): the left-edge guard. The
 * smoke of 2026-10-09 found a fighter could hide at the boss's left edge; the
 * escort is what reaches it there, and only if it starts from the first
 * weapon kill (a fighter parked at HPOS 48 reaches one weapon, gun-5).
 * MEDIUM, the sweep until the boss (the director-complete replay's path,
 * frame for frame), then parked at HPOS 48 and firing (policy park-48), lives
 * held. Clause (bossEdgeGuardClause): in the first 80 s of the fight at least
 * one Interceptor escort and at least one hit on the player. MEASURED in Phase
 * A: the entry at frame 2,900, the engagement at 2,950; the budget is the
 * engagement plus 4,000 frames plus 150 of slack.
 * feat/interceptor-standoff (owner answer Q5, 2026-10-11): 7,100 -> 7,400
 * frames, the clause unchanged. Level 1 runs longer once its Interceptors no
 * longer die on the fighter, and at 7,100 the replay ended 3,894 frames into
 * the fight, before the clause's 4,000-frame window closed (class (a)).
 * feat/interceptor-armour (owner answer of 2026-10-12): 7,400 -> 7,800
 * frames, the clause unchanged. Three-hit Interceptors take the sweep longer
 * to clear (the fight began at f3,542-3,602 against f3,167 in Phase A), so at
 * 7,400 the replay ended before the clause's window closed again. */
const BOSS_EDGE_GUARD_FRAMES = 4_000;
const bossEdgeGuardSessions = [{
  id: "boss-edge-left-1",
  difficulty: 1,
  policy: "park-48",
  fireDelay: 2,
  frames: 7_800,
  /* Its own kind: the baseline-9040 set is a fixed 9,040-frame aggregate. */
  kind: "boss-edge-guard",
  holdPlayerLives: 3,
  edgeGuard: { x: 48, windowFrames: BOSS_EDGE_GUARD_FRAMES },
}];
/* M5a-S2 (§4.8.4, Q16), the save record on a real write path:
 *   - the record director-complete-1 wrote to ITS copy of the disk is read
 *     back by a second boot of that same copy, whose START GAME summary must
 *     show the level's best;
 *   - director-complete-2 again on a WRITE-PROTECTED copy: the write is
 *     refused, the summary completes silently and the copy stays unchanged. */
const summaryRecordSessions = [{
  id: "summary-record-readback-1",
  difficulty: 1,
  policy: "neutral",
  fireDelay: 4_000,
  frames: 8,
  kind: "summary-record-readback",
  media: { id: "director-complete-1-natural-sweep-fire0", reuse: true },
  writtenBy: "director-complete-1-natural-sweep-fire0",
}, {
  id: "director-complete-2-write-protected",
  difficulty: 2,
  policy: DIRECTOR_COMPLETION_POLICY,
  fireDelay: 0,
  frames: DIRECTOR_COMPLETION_FRAMES,
  kind: "summary-write-protected",
  holdPlayerLives: 3,
  endAtSummary: true,
  media: { id: "director-complete-2-write-protected", readOnly: true },
}];

// The `hunt` half's fire delay, re-scripted at roadmap 4.6 step 2's closure
// (owner decision 12, 2026-09-28, class (a)). At the authored 4 the pair
// collects FOUR capsules inside its 4,000-frame window and the fifth is not
// missing but LATE: its third qualifying kill lands on frame 3,943 and the
// capsule goes ACTIVE on 3,974, 25 frames before the window closes, so the
// `>= 10` booster-cycle clause below reads 8/10. Step 2 moved the Heavy
// cadence, which moved the kills, which moved the capsules. The clause, its
// threshold is UNTOUCHED; only the scenario moves, and the id states the delay
// so the replay is self-describing.
const MEMORY_INTEGRITY_HUNT_FIRE_DELAY = 5;

// chore/evidence-integrity (class (a), the scenario moves, no clause does):
// W2 put level 1's boss 408 rows later, so inside 4,000 frames only two of the
// five integrity replays reached it - 524 boss frames under the DLI-phase
// integrity check and not one laser-active frame (MEASURED on the W2 CSVs).
// The budgets grow where that buys boss-sector coverage, MEASURED on focused
// diagnostic runs of this build:
//   hunt 5 (HARD): entry 3,736, first laser 4,576 -> 4,700;
//   hunt 6 (HARD): entry 3,738, laser warning 4,783, beam 4,808, the beam
//     takes the last life at 4,810 -> 4,700 + the 110-frame shortfall + 10%
//     = 4,821;
//   hunt 5 (EASY): entry 4,475 -> 5,100 (624 boss frames). No laser fires in
//     this replay's fight: none in 2,524 boss frames of a 7,000-frame probe,
//     so no budget buys laser frames here.
// evasive 4 and hunt 7 (HARD) stay at 4,000: both lose every life after the
// capital and the level restarts (evasive at 2,067 / 2,981 / 4,053, hunt 7 at
// 2,670), so neither reaches the boss at any budget (probed to 4,700).
//
// feat/sector-flow (class (a) again; docs/plans/sector-flow.md §2.7, the
// evidence-integrity §4 requirement): the sector-flow build re-shapes the road
// to the boss - early sector ends, a third swarm wave, the Bomber afterCleared -
// so every integrity budget is re-derived from focused diagnostic runs of this
// build at 7,000 frames (MEASURED, lives never held):
//   hunt 5 (HARD): boss entry 3,729, first laser-active frame 4,774, the beam
//     takes a life at 4,801 (27 laser frames), the last life goes at 5,368 ->
//     4,700 bought none, 4,900 buys the 27;
//   hunt 6 (HARD): entry 3,723, first laser 4,785; 75 laser frames by 5,000 ->
//     5,000;
//   hunt 5 (EASY): entry 3,873 (4,475 before), first laser 4,453; ~200 laser
//     frames inside the kept 5,100 - this replay now reaches the lasers, so
//     three integrity replays carry laser-active frames with no sixth replay;
//   evasive 4 and hunt 7: still no boss at 7,000 frames (evasive restarts the
//     level five times, hunt 7 twice), so both keep 4,000 and their
//     game-over/restart coverage.
const MEMORY_INTEGRITY_FRAMES_HARD = 4_900;
const MEMORY_INTEGRITY_FRAMES_HUNT6 = 5_000;
const MEMORY_INTEGRITY_FRAMES_EASY = 5_100;

const memoryIntegritySessions = ["ATR"].flatMap((medium) =>
  ["evasive", "hunt"].map((policy) => {
    const fireDelay = policy === "hunt" ? MEMORY_INTEGRITY_HUNT_FIRE_DELAY : 4;
    return {
      id: `memory-integrity-${medium.toLowerCase()}-2-${policy}-fire${fireDelay}`,
      medium,
      difficulty: 2,
      policy,
      fireDelay,
      frames: policy === "hunt" ? MEMORY_INTEGRITY_FRAMES_HARD : 4_000,
      kind: "memory-integrity-160s",
      // WHICH of the pair arms the OPTION pause test. Owner-rule class (a),
      // twice, in opposite directions.
      // 2026-09-22: the clause below asserts that Spread Shot and the engine
      // cadence FREEZE across a pause, and the emulator arms it only while the
      // Spread booster is active (dftrace_pause_test, ENTITY_STATE+2 == 4). The
      // owner decision that made a debris SHOT kill a qualified kill moved the
      // capsule cadence, and the `hunt` pair no longer reached a Spread booster
      // at all while the `evasive` pair held one for 621 frames, so the flag
      // moved to `evasive`.
      // 2026-09-28 (4.6 step 2, owner decision 12): the cadence moved again, the
      // other way. MEASURED on the step-2 candidate, the `evasive` pair collects
      // NOTHING in 4,000 frames — a capsule reaches ACTIVE and is never taken —
      // so its booster state never leaves 0, the arming condition can never be
      // met and `pause_test_completed` is 0 on both media. The `hunt` pair does
      // reach Spread. The flag moves back. Both times: the scenario moves to the
      // replay that still contains the behaviour; the assertion, the arming
      // condition and the coverage it names are all untouched.
      pauseTest: policy === "hunt",
      // feat/interceptor-standoff, class (a), owner answer L5 of 2026-10-12:
      // the HARD hunts step out from under a Light's falling bolt (the
      // emulator's DFTRACE_LIGHT_DODGE). With the top-hold loop an
      // Interceptor flies its standoff three times over a bot that sits in
      // its column, and all three HARD hunts died in the swarm before the
      // boss (MEASURED, plan interceptor-standoff §12.5, §13). Only these
      // three replays dodge; every other replay plays as before.
      lightDodge: policy === "hunt",
    };
  })).concat([{
    // ATR-only restoration, owner rule class (a), 2026-09-30: the scenario
    // moves, the clause does not. The `>= 10` booster-cycle clause below counts
    // collections across every integrity replay. Until the ATR became the only
    // medium, the XEX twin of the `hunt` replay supplied half of them (5 + 5);
    // with it deleted the ATR replays collect 5. MEASURED on this build over
    // difficulty 2 `hunt` at fire delays 3, 4, 6 and 7 and over difficulties 1
    // and 0 at 5: 2, 4, 6, 5, 5 and 5. Delay 6 is the smallest change from the
    // kept replay that restores the count with slack (5 + 6 = 11). It is a
    // distinct replay, not a repeat of the kept one, and it does not arm the
    // pause test, which stays on the fire-5 replay.
    id: "memory-integrity-atr-2-hunt-fire6",
    medium: "ATR",
    difficulty: 2,
    policy: "hunt",
    fireDelay: 6,
    frames: MEMORY_INTEGRITY_FRAMES_HUNT6,
    kind: "memory-integrity-160s",
    pauseTest: false,
    lightDodge: true,
  }, {
    // M5b-S4b.4, owner rule class (a), 2026-10-07: the scenario moves, the
    // clause does not. Owner decision W1 shortened level 1 after its capital,
    // so the HARD hunt replays reach the boss (no capsules there) at ~2,970
    // and the two collect 3 + 4 (MEASURED), under the clause's 10. MEASURED
    // replays to add, collections in 4,000 frames: difficulty 2 at fire delays
    // 3, 4, 7: 2, 3, 4; difficulty 1 at 4, 5, 6: 3, 4, 4; difficulty 0 at 4, 5,
    // 6: 4, 4, 4. Difficulty 2 at delay 7 is the smallest change from the kept
    // replays that restores the count with the slack it had (3 + 4 + 4 = 11).
    // It does not arm the pause test.
    id: "memory-integrity-atr-2-hunt-fire7",
    medium: "ATR",
    difficulty: 2,
    policy: "hunt",
    fireDelay: 7,
    frames: 4_000,
    kind: "memory-integrity-160s",
    pauseTest: false,
    lightDodge: true,
  }, {
    // fix/smoke-2026-10-07 P2, owner rule class (a), 2026-10-08: the scenario
    // moves, the clause does not. The owner's decision of 2026-10-08 leaves
    // one Interceptor, one Wingman, one Raider pair and one Bomber pair after
    // level 1's capital, so the integrity replays kill fewer enemies before
    // the boss and collect 1 + 2 + 2 + 3 = 8 (MEASURED on the level-1-s0
    // route), under the clause's 10. MEASURED replays to add, collections in
    // 4,000 frames: difficulty 1 hunt at fire delays 4, 5, 6: 1, 2, 2;
    // difficulty 0 at 4, 5, 6: 3, 3, 3; difficulty 2 at 3, 4, 8: 2, 1, 3.
    // EASY's hunt at delay 5 is one replay that restores the count with the
    // slack W1's rewrite left (8 + 3 = 11): EASY's slower world still reaches
    // a capsule after the capital (frame 3,051). It does not arm the pause test.
    id: "memory-integrity-atr-0-hunt-fire5",
    medium: "ATR",
    difficulty: 0,
    policy: "hunt",
    fireDelay: 5,
    frames: MEMORY_INTEGRITY_FRAMES_EASY,
    kind: "memory-integrity-160s",
    pauseTest: false,
  }]);

// Levels 1 and 2 have shorter elite waves. Reach level 3 on the release
// ATR through both checked summaries so L5 sees its authored Raider and
// Interceptor formation while the original bounds apply to every sector.
const campaignEscortSession = {
  id: "campaign-escort-level-3",
  difficulty: 1,
  policy: "boss-aim-careful",
  fireDelay: 0,
  frames: 12_000,
  holdPlayerLives: 3,
  kind: "campaign-escort",
};

const pickupFenceSessions = [["ATR", 2], ["ATR", 1]].map(([medium, difficulty]) => ({
  id: `pickup-fence-${medium.toLowerCase()}-${difficulty}-hunt`,
  medium, difficulty, policy: "hunt", fireDelay: 4, frames: 8_000,
  kind: "pickup-fence-cadence", pauseTest: true,
}));

const engineDiagnosticSessions = ["ATR"].flatMap((medium) =>
  [0xa5, 0x5a].flatMap((coldFill) => [0, 1, 2].flatMap((difficulty) =>
    [["immediate", 0], ["delayed", 800]].map(([startMode, frontendDelay]) => ({
      id: `engine-${medium.toLowerCase()}-${coldFill.toString(16)}-${difficulty}-${startMode}`,
      medium,
      coldFill,
      difficulty,
      policy: "neutral",
      fireDelay: 4_000,
      frames: 150,
      kind: "engine-first-150",
      frontendDelay,
    })))));

const engineRestartSessions = ["ATR"].map((medium) => ({
  id: `engine-restart-${medium.toLowerCase()}-a5`,
  medium,
  coldFill: 0xa5,
  difficulty: 2,
  policy: "restart",
  fireDelay: 4_000,
  frames: 3_200,
  kind: "engine-restart-after-game-over",
  engineScreenshotGeneration: 2,
}));

/* S5-1 (plan docs/plans/s5-boss-regions.md §5): the boss-region routes'
 * sessions - build/boss-region-N-level-1-s6 (--level=1:sector=6
 * --boss-region=N), the game entered at region N's boss. The sweep bot firing,
 * lives held, at each difficulty; and the laser-dodge bot on HARD. Clauses:
 * the session's one boss entry under 250 host frames, and on MEDIUM the fight
 * reaching the chain (boss_state >= 3). Debug route only: a default run skips
 * them, so the default evidence is unchanged. */
/* feat/boss-order-scale (decision AX 1): the sessions follow the boss, not
 * the region number - the Bastion's (boss directory region-2) aiming orders
 * and edge guard go with the region order.json gives it (region 4); every
 * other route region plays its boss with the aiming bot. */
const bastionRegion = (() => {
  const file = path.join(rootDirectory, "assets", "graphics", "boss-regions", "order.json");
  return (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).order : [1, 2, 3, 4]).indexOf(2) + 1;
})();
const regionRouteSessions = [2, 3, 4].flatMap((region) => [
  ...[0, 1, 2].map((difficulty) => ({
    id: `region-${region}-diag-${difficulty}`,
    difficulty,
    /* S5-3 (owner answers of 2026-10-13): region 3's generators stand at the
     * band's ends, beyond the plain sweep's reach (HPOS 94-154, band columns
     * about 17-48), so its field never fell and its fight never ended
     * (MEASURED, Phase A); region 3 plays its boss with the aiming bot taught
     * to see the field. Regions 2 and 4 are unchanged. */
    /* S5-4 (the owner's answers of 2026-10-14): region 4's spires stand near
     * the band's ends too, beyond the plain sweep (MEASURED, Phase A-2:
     * region-4-diag-1 never reached the chain in 12,000 frames); region 4
     * plays its boss with the aiming bot as region 3 does. */
    /* S5-5 (feat/boss-region-2, Phase B): region 2's rails run off both
     * screen edges and its hangar stands at the centre - the plain sweep never
     * reaches the rails' outer guns; region 2 plays its boss with the aiming
     * bot that takes the laser cannons first (careful), its finale sessions
     * with the one that takes the rail guns first (careless: the rails cover
     * the cannons), so both orders are on the route. */
    policy: region === bastionRegion ? "boss-aim-careful" : "boss-aim",
    fireDelay: 2,
    /* MEASURED (region-2-diag-1, 2026-10-09): the sweep bot firing every
     * other frame scores 316 of the fight's points in 5,000 frames - it
     * reaches the warnings and beams, not the chain. MEDIUM's session, which
     * the chain clause reads, gets the frames to finish the fight. */
    frames: difficulty === 1 ? 12_000 : 5_000,
    // ... and ends at the level's summary once the boss falls (the route
    // would enter the boss again). S5-2: every difficulty's session - EASY's
    // fight ends at frame 3,819 and the route then entered the boss a second
    // time ("entered the boss 2 times in one game"; MEASURED on main 4021de5
    // too: pre-existing since S5-1, which ran the MEDIUM session).
    endAtSummary: true,
    kind: "baseline-9040",
    holdPlayerLives: 3,
    bossRegion: region,
  })), {
    id: `region-${region}-dodge-2`,
    difficulty: 2,
    policy: "laser-dodge",
    fireDelay: 0,
    frames: 3_000,
    kind: "baseline-9040",
    holdPlayerLives: 3,
    bossRegion: region,
  },
  /* S5-2 (plan s5-boss-regions §4.2, §6): the finale on the emulator. The
   * sweep bot moves between HPOS 94 and 154 and never meets the boss's edge
   * plates, so the last weapon falls before the last armour module (MEASURED,
   * region-2-diag-1: the finale never began; two of eight plates never hit in
   * 4,800 frames). These sessions sweep the whole reach (policy sweep-wide,
   * 58-190): every plate falls, the finale begins and plays to the chain.
   * The trace's finale clause requires it here (subject: the finale frames). */
  ...[0, 1, 2].map((difficulty) => ({
    id: `region-${region}-finale-${difficulty}`,
    difficulty,
    // S5-3: region 3's wide sweep broke the generators but did not finish the
    // fight in 12,000 frames (MEASURED, Phase A): the aiming bot, as above.
    /* feat/boss-order-scale: the finale begins when the last armour falls
     * with a weapon standing; on the Citadel's level 4 its capped cannons are
     * armour that guards nothing, which the aiming bot leaves standing - so
     * every finale session but the Bastion's clears the armour first. */
    policy: region === bastionRegion ? "boss-aim-careless" : "boss-aim-plates",
    fireDelay: 2,
    frames: 12_000,
    endAtSummary: true,
    kind: "baseline-9040",
    holdPlayerLives: 3,
    bossRegion: region,
  })),
  /* S5-5 Phase B (the owner's answer of 2026-10-15): the left-edge stalemate
   * on region 2 - from HPOS 48 a shot meets the left rail's girder and no
   * boss weapon reaches the ship - stays, provided the escort reaches a
   * player who has started it: the aiming bot until a module falls (the
   * escort's start, decision AI), then parked at HPOS 48, firing, MEDIUM. The
   * left-edge guard's clause (bossEdgeGuardClause): in the fight's first
   * 4,000 frames at least one Interceptor escort and one hit on the player. */
  ...(region === bastionRegion ? [{
    id: `region-${region}-edge-left-1`,
    difficulty: 1,
    policy: "boss-aim-park-48",
    fireDelay: 2,
    frames: 5_000,
    kind: "baseline-9040",
    holdPlayerLives: 3,
    bossRegion: region,
    edgeGuard: { x: 48, windowFrames: BOSS_EDGE_GUARD_FRAMES },
  }] : []),
]);

/* M5b-S4b (owner decision Q10): the laser fixture's worst case on the
 * emulator - four beams firing together over a live player that keeps firing
 * (policy laser-dodge). Debug route only (--artifacts=build/laser-fixture-4-
 * level-1-s6 since data/w2-lights; level-1-s4 before it): a default run skips
 * it, so the default evidence is unchanged. */
const laserFixtureSessions = [{
  id: "laser-dodge-2-fire0",
  difficulty: 2,
  policy: "laser-dodge",
  fireDelay: 0,
  frames: 3_000,
  kind: "baseline-9040",
  holdPlayerLives: 3,
}, ...[0, 1, 2].map((difficulty) => ({
  /* S4b.1 (owner smoke findings 2026-10-06, Step 1): the fight on a debug
   * route at each difficulty - the sweep bot firing, lives held - long
   * enough for every emitter's warnings, beams and deaths. */
  id: `s41-diag-${difficulty}`,
  difficulty,
  policy: "sweep",
  fireDelay: 2,
  frames: 4_000,
  kind: "baseline-9040",
  holdPlayerLives: 3,
})), ...[0, 1, 2].map((difficulty) => ({
  /* VS65-150 (owner smoke 2026-11-29: "the L1 laser does not damage"): the
   * laser-contact bot on a debug route at each difficulty - it parks under
   * the first warned beam whenever its hull is whole - lives held.
   * Diagnostic only. */
  id: `laser-hold-${difficulty}`,
  difficulty,
  policy: "lower-contact-laser",
  fireDelay: 2,
  frames: Number(process.env.VS65_LASER_HOLD_FRAMES ?? 3_000),
  kind: "baseline-9040",
  holdPlayerLives: 3,
})), {
  /* AUD-04 (owner addendum 2026-10-06): the stress cases' boss frames on the
   * emulator. No fire (the player's slots are the pokes'); DFTRACE_POKES from
   * the caller's environment places the case. Debug route only. */
  id: "aud04-inject",
  difficulty: 1,
  policy: "laser-dodge",
  fireDelay: 60_000,
  frames: 900,
  kind: "baseline-9040",
  holdPlayerLives: 3,
}];

/* feat/boss-r1-tuning (owner smoke 2026-10-09: the player hid at a screen edge
 * and survived; guns at the boss's far ends are the fix): debug routes only.
 *   boss-fight-N: director-complete-N's replay (the sweep bot, fire from frame
 *     0, lives held, to the summary) with the sweep widened to the whole reach
 *     in the boss sector (policy sweep-boss-wide, HPOS 58-190; the plain sweep
 *     never meets the far ends); the level before the boss frame for frame as
 *     the sweep plays it. On build/[boss-variant-NAME-]level-1-s0.
 *   boss-park-SIDE-N: the edge-hiding player - the sweep until the boss
 *     sector, then parked at HPOS 48 (left) or 200 (right), firing, lives
 *     held. On build/[boss-variant-NAME-]level-1-s6. */
const bossTuningSessions = [
  ...[0, 1, 2].map((difficulty) => ({
    id: `boss-fight-${difficulty}`,
    difficulty,
    policy: "sweep-boss-wide",
    fireDelay: 0,
    frames: DIRECTOR_COMPLETION_FRAMES,
    kind: "baseline-9040",
    holdPlayerLives: 3,
    endAtSummary: true,
  })),
  /* boss-aim-N: the same replay, the boss sector played as a player aims
   * (policy boss-aim: under the nearest live, exposed weapon or plate that
   * guards one, in reach now). The fight-length proxy that does not depend on
   * where the layout puts its modules. */
  ...[0, 1, 2].map((difficulty) => ({
    id: `boss-aim-${difficulty}`,
    difficulty,
    policy: "boss-aim",
    fireDelay: 0,
    frames: DIRECTOR_COMPLETION_FRAMES,
    kind: "baseline-9040",
    holdPlayerLives: 3,
    endAtSummary: true,
  })),
  /* M6 (the owner's briefs of 2026-10-20, §BF-§BG): boss-aim-lance-1 -
   * MEDIUM's aiming replay making the VOID LANCE gesture with every lance the
   * meter gives (FIRE + stick UP under its aim, held until the lance fires,
   * then back down to its line), so the charge, the beam and the kill are in
   * every boss route's native evidence (the lance clause below). On a
   * boss-region route it is that region's, as the other boss-aim sessions. */
  {
    id: "boss-aim-lance-1",
    difficulty: 1,
    policy: "boss-aim-lance",
    fireDelay: 0,
    frames: DIRECTOR_COMPLETION_FRAMES,
    kind: "baseline-9040",
    holdPlayerLives: 3,
    endAtSummary: true,
  },
  /* S5-5 (feat/boss-region-2): the Bastion's order puzzle measured - the
   * same replay with the aiming bot that takes the laser cannons first
   * (careful) or the rail guns first (careless). */
  /* S5-5 Phase B (the owner's answer of 2026-10-15): and the same bots
   * leaving every warned or running beam ("-dodge", the laser-contact bot's
   * escape) - the hits on a bot that dodges the beams. */
  ...["careful", "careless", "careful-dodge", "careless-dodge"].flatMap((order) => [0, 1, 2].map((difficulty) => ({
    id: `boss-aim-${order}-${difficulty}`,
    difficulty,
    policy: `boss-aim-${order}`,
    fireDelay: 0,
    frames: DIRECTOR_COMPLETION_FRAMES,
    kind: "baseline-9040",
    holdPlayerLives: 3,
    endAtSummary: true,
  }))),
  ...[["left", 48], ["right", 200]].flatMap(([side, x]) => [0, 1, 2].map((difficulty) => ({
    id: `boss-park-${side}-${difficulty}`,
    difficulty,
    policy: `park-${x}`,
    fireDelay: 2,
    frames: 4_000,
    kind: "baseline-9040",
    holdPlayerLives: 3,
  }))),
];

/* M5b-S4b.5 (owner decision 4, 2026-10-07): slot E's ways out of the boss
 * sector, on the emulator. The sweep bot plays level 1 on HARD to its boss with
 * its lives held; 300 frames into the fight the boss-path driver pauses and
 * resumes, loses the last life (the restart policy's seed; production code does
 * the GAME OVER and the frontend's next game) or presses RESET (the warm
 * start's reboot, then the next game). slotEPathClauses holds each. */
const slotEPathSessions = ["pause", "game-over", "reset"].map((bossPath) => ({
  id: `slot-e-${bossPath}-2-sweep-fire0`,
  difficulty: 2,
  policy: "sweep",
  fireDelay: 0,
  /* Class (a), data/w2-lights (docs/plans/w2-lights.md): the swarm and elite
   * (a)/(b) put HARD's boss entry at frame 3,574 (was 2,914), so the path is
   * taken at 3,874 (was 3,214) and 3,600 / 4,400 frames no longer contain what
   * the clauses read after it. The budgets keep the windows after the path the
   * scenario had - 386 frames for the pause, 1,186 for the next game's capital
   * after GAME OVER or RESET - rounded up: 4,300 / 5,100. The clauses are
   * unchanged. */
  frames: bossPath === "pause" ? 4_300 : 5_100,
  kind: "slot-e-path",
  holdPlayerLives: 3,
  bossPath,
}));

const lowerPlayfieldSessions = [{
  id: "lower-playfield-atr-hard",
  medium: "ATR",
  difficulty: 2,
  policy: "vertical-boundary",
  fireDelay: 4_000,
  /* MEASURED 2026-09-21 on this build. Two clauses of this session asserted
   * behaviour the 420-frame budget could not contain, the second hidden behind
   * the first:
   *   - the opaque-PlayerFighter clamp clause wants a frame back at the bottom
   *     clamp AFTER the topmost one; the replay reaches y=32 at frame 347 and
   *     lands back on y=225 at frame 540;
   *   - the "capital encounter" clause wants a muzzle and a BROADSIDE; the
   *     capital sector first opens at frame 852, the first tracked muzzle is
   *     frame 917 and the first BROADSIDE frame 919.
   * Neither is a runtime defect and neither assertion is loosened — the
   * scenario is extended to contain them, with slack for ordinary drift. */
  frames: 1_400,
  kind: "lower-playfield-boundary",
}, {
  /* M5b-S4b (decision 13; owner decisions Q4 of 2026-10-03 and Q9 of
   * 2026-10-06; docs/plans/boss-lasers.md §7): the hostile lower-row contact
   * on the boss's laser. It replaces lower-playfield-hostile-contact-atr-hard,
   * retired by name (docs/recorded-gate-failures.json): that session's capital
   * shell could not reach the lower rows on HARD level 1 (class (a)). The
   * sweep bot plays level 1 to the boss with its lives held, and in the boss
   * sector steers under the first laser that warns while it can take damage;
   * the beam's first frame over it is the contact. */
  id: "lower-playfield-laser-contact-atr-hard",
  medium: "ATR",
  difficulty: 2,
  policy: "lower-contact-laser",
  fireDelay: 0,
  /* MEASURED on the S4b candidate: the boss entered at 7,877 (HARD), the
   * first warning 8,241, the contact 8,267; the plan's ~9,500 budget. */
  frames: 9_500,
  contactPreambleRow: 225,
  contactPreambleUntilBoss: true,
  kind: "lower-playfield-laser-contact",
  holdPlayerLives: 3,
  /* M5b-S4b.4 (class (a) after owner decision W1; owner decision 8,
   * 2026-10-07): on W1's path two boss shots got through the dodge before the
   * first laser (MEASURED: health 10 -> 9 -> 8), so the beam met 8 units, not
   * the clause's ten. The policy now parks the fighter under the emitter's lens
   * from the boss's entry, firing up into its shield (plate-d): the emitter
   * warns the frame after the shield falls (decision 4) and its beam meets the
   * fighter there, away from the guns' recesses where the boss's shots fall.
   * The lens's centre colour clock comes from region 1's data.
   * feat/boss-r1-twin-lasers (class (a), layout L2): region 1 has two cannons;
   * the park is under emitter-r's lens (columns 41-43, behind plate-f), whose
   * neighbours gun-3 and gun-4 stay covered by their own plates - under
   * emitter-l's (21-23), five columns from gun-2's open bay, a gun-2 shot
   * met the parked fighter before the first laser (MEASURED: health 10 -> 9
   * at f3,300), so it never sought the beam. */
  contactLensClock: "emitter-r",
  contactOwner: 1,
  contactModeId: 1,
}, {
  // The campaign's Allied salvo reaches the lower rows after the first
  // centre-row pass. Keep the fighter on the bottom approach and budget
  // enough frames for the lower bolt and its complete cooldown.
  id: "lower-playfield-allied-contact-atr-hard",
  medium: "ATR",
  difficulty: 2,
  policy: "lower-contact-allied",
  fireDelay: 4_000,
  frames: 1_200,
  contactPreambleRow: 225,
  kind: "lower-playfield-contact",
  contactOwner: 0,
  contactModeId: 1,
}];

/* Kinds whose runs set DFTRACE_CAPITAL_CONTACT_PREFIX, and therefore also send
 * DFTRACE_CAPITAL_CONTACT_OWNER and DFTRACE_CAPITAL_CONTACT_MODE. */
const capitalContactPrefixKinds = new Set([
  "capital-projectile-contact",
  "lower-playfield-contact",
  "lower-playfield-laser-contact",
  "capital-player-geometry",
]);

function assertCapitalContactEnvironment(session) {
  if (!capitalContactPrefixKinds.has(session.kind)) return;
  invariant(Number.isInteger(session.contactModeId) &&
    session.contactModeId >= 0 && session.contactModeId <= 3,
  `${session.id} (${session.kind}) sets DFTRACE_CAPITAL_CONTACT_PREFIX but carries ` +
  `contactModeId=${session.contactModeId}; the emulator requires an integer 0-3`);
  invariant(session.contactOwner === 0 || session.contactOwner === 1,
    `${session.id} (${session.kind}) carries contactOwner=${session.contactOwner}; ` +
    "the emulator requires 0 (Allied) or 1 (Hostile)");
}

for (const session of [...capitalContactSessions, ...capitalPlayerGeometrySessions,
  ...lowerPlayfieldSessions]) assertCapitalContactEnvironment(session);

const traceLabels = {
  // M5b-S4b.5 (slot E): the hull maps' rebuild and their only reader.
  DFTRACE_PC_HULL_MAPS_BUILT: "hull_maps_built",
  DFTRACE_PC_DRAW_HULL_ROW: "draw_hull_row",
  DFTRACE_PC_SET_ALLIED_HULL_SOURCE: "set_allied_hull_source",
  DFTRACE_PC_SET_ENEMY_HULL_SOURCE: "set_enemy_hull_source",
  DFTRACE_PC_PLAYER_SHOT_SOUND: "play_player_fighter_projectile_sound",
  DFTRACE_PC_UPDATE_SOUND: "update_sound",
  DFTRACE_PC_ACTIVE: "main_loop_option_poll",
  DFTRACE_PC_END: "main_loop",
  DFTRACE_PC_FRONTEND_POLL: "frontend_input_poll",
  DFTRACE_PC_DLI: "gameplay_dli",
  DFTRACE_PC_WORLD: "advance_starfield_layers",
  DFTRACE_PC_NEAR: "scroll_world_columns",
  // Preserve the established CSV schema while rebinding the retired far-star
  // fields to the white-only layer. The names are compatibility-only: these
  // PCs now delimit logical white motion and its shared glyph publication.
  DFTRACE_PC_FAR_ERASE: "update_white_starfield_phase",
  DFTRACE_PC_FAR_STEP: "publish_dynamic_near_star_phase",
  DFTRACE_PC_HULL: "scroll_hull_columns",
  DFTRACE_PC_BROADSIDE: "update_broadside",
  DFTRACE_PC_FIGHTER_EXPLOSION: "render_shared_fighter_explosions",
  DFTRACE_PC_CAPITAL_EXPLOSION: "render_capital_explosions",
  DFTRACE_PC_ENTITY_SPAWN: "entity_spawn_debris",
  DFTRACE_PC_ENTITY_CONTACT: "entity_damage_applied",
  DFTRACE_PC_ENTITY_DESPAWN: "entity_despawn_debris",
  DFTRACE_PC_ENTITY_SHOT: "entity_debris_shot",
  DFTRACE_PC_EFFECT_SPAWN: "spawn_debris_destruction_effects",
  DFTRACE_PC_EFFECT_ERASE: "erase_transient_effect_overlays",
  DFTRACE_PC_EFFECT_UPDATE: "update_transient_effects",
  DFTRACE_PC_EFFECT_RENDER: "render_transient_effect_overlays",
  DFTRACE_PC_INTERCEPTOR_BREAKUP_REQUEST: "spawn_interceptor_breakup_effects",
  DFTRACE_PC_INTERCEPTOR_BREAKUP_SPAWN: "materialize_interceptor_breakup_effects",
  // Emitter-independent hostile PairShots: the kill boundary is the explosion
  // entry; its first instruction touches no projectile, so the end hook proves
  // every emitter-owned shot continues.
  DFTRACE_PC_EMITTER_CLEANUP: "begin_enemy_fighter_explosion_tail",
  DFTRACE_PC_EMITTER_CLEANUP_END: "begin_enemy_fighter_explosion_body",
  DFTRACE_PC_PICKUP_QUALIFIED_KILL: "weapon_pickup_record_qualified_kill",
  DFTRACE_PC_PICKUP_COLLECT: "weapon_pickup_collect",
  DFTRACE_PC_ENTITY_ERASE: "clear_fighter_pickup_pmg",
  DFTRACE_PC_AFTER_ENTITY_ERASE: "release_fighter_pickup_pmg_hardware",
  DFTRACE_PC_ENTITY_DRAW: "update_fighter_pickup_pmg",
  DFTRACE_PC_PLAYER_ERASE: "erase_player",
  DFTRACE_PC_PLAYER_DRAW: "draw_player",
  DFTRACE_PC_ENGINE_UPDATE: "update_engine_animation",
  DFTRACE_PC_ENGINE_COPY: "copy_engine_animation_phase",
  DFTRACE_PC_CAPITAL_COLLISION: "capital_shell_collision_flags",
  DFTRACE_PC_CAPITAL_PLAYER_DAMAGE: "apply_broadside_player_damage",
  DFTRACE_PC_BROAD_ERASE_BEGIN: "broadside_erase_begin",
  DFTRACE_PC_BROAD_ERASE_RESTORED: "broadside_erase_cells_restored",
  DFTRACE_PC_BROAD_ERASE_END: "broadside_erase_end",
  DFTRACE_PC_BROAD_DRAW_BEGIN: "capital_shell_draw_begin",
  DFTRACE_PC_BROAD_BACKING_CAPTURED: "capital_shell_backing_captured",
  DFTRACE_PC_BROAD_DRAW_END: "capital_shell_draw_end",
  DFTRACE_PC_BROAD_IMPACT: "begin_broadside_impact",
  DFTRACE_PC_GAMEPLAY_INIT: "start_gameplay",
  DFTRACE_PC_ROTATE_START: "rotate_playfield_rows",
  DFTRACE_PC_ROTATE_END: "rotate_playfield_table_shift",
  DFTRACE_PC_NEAR_ERASE: "erase_dynamic_near_star_overlays",
  DFTRACE_PC_NEAR_RENDER: "render_dynamic_near_star_overlays",
  DFTRACE_DLI_PHASE: "loader_dli_phase",
  DFTRACE_PLAYER_X: "player_x",
  DFTRACE_PLAYER_Y: "player_y",
  DFTRACE_PROJECTILE_ACTIVE: "FIGHTER_PROJECTILE_ACTIVE",
  DFTRACE_PROJECTILE_X: "FIGHTER_PROJECTILE_X",
  DFTRACE_PROJECTILE_Y: "FIGHTER_PROJECTILE_Y",
  DFTRACE_PROJECTILE_LIFETIME: "FIGHTER_PROJECTILE_LIFETIME",
  DFTRACE_PROJECTILE_RENDERED: "FIGHTER_PROJECTILE_RENDERED",
  DFTRACE_PROJECTILE_SCREEN_LO: "FIGHTER_PROJECTILE_SCREEN_LO",
  DFTRACE_PROJECTILE_SCREEN_HI: "FIGHTER_PROJECTILE_SCREEN_HI",
  DFTRACE_PROJECTILE_BACKING_TOP: "FIGHTER_PROJECTILE_BACKUP_TOP",
  DFTRACE_BROAD_STATE: "BROAD_STATE",
  DFTRACE_FAR_ACTIVE: "STAR_NEAR_FINE_PHASE",
  DFTRACE_ENEMY_ACTIVE: "ENEMY_ACTIVE",
  DFTRACE_ENEMY_X: "ENEMY_X",
  DFTRACE_ENEMY_MEMBER_STATE: "ENEMY_MEMBER_STATE",
  DFTRACE_ENEMY_HP: "ENEMY_HP",
  DFTRACE_ENEMY_LIVE_COUNT: "ENEMY_LIVE_COUNT",
  DFTRACE_ENEMY_ARCHETYPE: "ENEMY_ARCHETYPE",
  DFTRACE_ENEMY_BODY_DATA: "enemy_body_data",
  DFTRACE_ENEMY_FRAME_HEIGHTS: "enemy_frame_heights",
  DFTRACE_FIGHTER_EXPLOSION_TIMER: "FIGHTER_EXPLOSION_TIMER",
  DFTRACE_CAPITAL_EXPLOSION_TIMER: "CAPITAL_EXPLOSION_TIMER",
  DFTRACE_MUSIC_ACTIVE: "MUSIC_ACTIVE",
  DFTRACE_FIRE_TIMER: "fire_timer",
  DFTRACE_PLAYER_BURST_STATE: "PLAYER_FIGHTER_BURST_STATE",
  DFTRACE_HIT_TIMER: "hit_timer",
  DFTRACE_CAPITAL_SOUND_TIMER: "CAPITAL_EXPLOSION_SOUND_TIMER",
  DFTRACE_SOUND_ENABLED: "sound_enabled",
  DFTRACE_PLAYER_LIFECYCLE: "PLAYER_LIFECYCLE",
  // M6: the ordinary fire's gate, which the boss-aim bots open.
  DFTRACE_FIRE_GATE: "gameplay_fire_gate",
  DFTRACE_SECTOR_STATE: "CAPITAL_SECTOR_STATE",
  DFTRACE_GAME_STATE: "game_state",
  DFTRACE_FRONTEND_SELECTION: "frontend_selection",
  DFTRACE_FRONTEND_INPUT_ARMED: "frontend_input_armed",
  DFTRACE_DIFFICULTY_SETTING: "DIFFICULTY_SETTING",
  DFTRACE_GAMEPLAY_FRAME: "frame_counter",
  DFTRACE_MUZZLE_SCREEN_HI: "MUZZLE_SCREEN_HI",
  DFTRACE_MUZZLE_SCREEN_LO: "MUZZLE_SCREEN_LO",
  DFTRACE_MUZZLE_ROW_DOMAIN: "MUZZLE_ROW_DOMAIN",
  DFTRACE_MUZZLE_VISIBLE_ROW: "MUZZLE_VISIBLE_ROW",
  DFTRACE_BROAD_TURRET: "BROAD_TURRET",
  DFTRACE_BROAD_ROW_LO: "BROAD_ROW_LO",
  DFTRACE_BROAD_ROW_HI: "BROAD_ROW_HI",
  DFTRACE_BROAD_FLASH_TIMER: "BROAD_FLASH_TIMER",
  DFTRACE_PLAYFIELD_BROAD_ROW: "PLAYFIELD_BROAD_ROW",
  DFTRACE_BROAD_RASTER_TOP: "BROAD_RASTER_TOP",
  DFTRACE_BROAD_TURRET_FIRED: "BROAD_TURRET_FIRED",
  DFTRACE_CORRIDOR_PHASE: "corridor_phase",
  DFTRACE_ENTITY_ACTIVE_COUNT: "ENTITY_ACTIVE_COUNT",
  DFTRACE_ENTITY_X: "ENTITY_X",
  DFTRACE_ENTITY_Y: "ENTITY_Y",
  DFTRACE_ENTITY_VX: "ENTITY_VX",
  DFTRACE_ENTITY_VY: "ENTITY_VY",
  DFTRACE_ENTITY_MOVE_ACCUMULATOR: "ENTITY_MOVE_ACCUMULATOR",
  DFTRACE_ENTITY_VERTICAL_ACCUMULATOR: "ENTITY_TIMER",
  DFTRACE_ENTITY_RENDER_ID: "ENTITY_RENDER_ID",
  DFTRACE_ENTITY_ACTIVE_MASK: "ENTITY_ACTIVE_MASK",
  DFTRACE_ENTITY_TYPE: "ENTITY_TYPE",
  DFTRACE_ENTITY_STATE: "ENTITY_STATE",
  DFTRACE_ENTITY_HP: "ENTITY_HP",
  DFTRACE_ENTITY_TIMER: "ENTITY_TIMER",
  DFTRACE_ENTITY_OWNER: "ENTITY_OWNER",
  DFTRACE_ENTITY_DRAWN_MASK: "ENTITY_DRAWN_MASK",
  DFTRACE_ENTITY_SCREEN_LO: "ENTITY_SCREEN_LO",
  DFTRACE_ENTITY_SCREEN_HI: "ENTITY_SCREEN_HI",
  DFTRACE_ENTITY_BACKING0: "ENTITY_BACKING0",
  DFTRACE_ENTITY_BACKING1: "ENTITY_BACKING1",
  DFTRACE_ENTITY_BACKING2: "ENTITY_BACKING2",
  DFTRACE_ENTITY_BACKING3: "ENTITY_BACKING3",
  DFTRACE_PLAYFIELD_PREBUILD_PENDING: "PLAYFIELD_PREBUILD_PENDING",
  DFTRACE_PLAYFIELD_ROW_LO: "PLAYFIELD_ROW_LO",
  DFTRACE_PLAYFIELD_ROW_HI: "PLAYFIELD_ROW_HI",
  DFTRACE_SCORE_LO: "score_bcd_lo",
  DFTRACE_SCORE_HI: "score_bcd_hi",
  DFTRACE_SCORE_TOP: "score_bcd_top",
  DFTRACE_EFFECT_ACTIVE_MASK: "EFFECT_ACTIVE_MASK",
  DFTRACE_EFFECT_ACTIVE_COUNT: "EFFECT_ACTIVE_COUNT",
  DFTRACE_EFFECT_RENDERED_MASK: "EFFECT_RENDERED_MASK",
  DFTRACE_EFFECT_Y: "EFFECT_Y",
  DFTRACE_EFFECT_SCREEN_LO: "EFFECT_SCREEN_LO",
  DFTRACE_EFFECT_SCREEN_HI: "EFFECT_SCREEN_HI",
  DFTRACE_ENEMY_TARGET_SLOT: "ENEMY_TARGET_SLOT",
  DFTRACE_CORRIDOR_PHASE: "corridor_phase",
  DFTRACE_RING_FLAGS: "PLAYFIELD_RING_FLAGS",
  DFTRACE_ACTIVE_DLIST_LO: "PLAYFIELD_ACTIVE_DLIST_LO",
  DFTRACE_NEXT_DLIST_LO: "PLAYFIELD_NEXT_DLIST_LO",
  DFTRACE_NEAR_ROW: "STAR_NEAR_ROW",
  DFTRACE_NEAR_COLUMN: "STAR_NEAR_COLUMN",
  DFTRACE_NEAR_SCREEN_LO: "STAR_NEAR_SCREEN_LO",
  DFTRACE_NEAR_SCREEN_HI: "STAR_NEAR_SCREEN_HI",
  DFTRACE_DST_PTR: "dst_ptr",
  DFTRACE_PC_DLI_END: "profile_gameplay_dli_end",
  DFTRACE_PC_DLI_HUD_END: "profile_gameplay_dli_hud_end",
  DFTRACE_PC_COMPOSE_START: "compose_player_fighter_projectile_glyph",
  DFTRACE_PC_COMPOSE_END: "profile_projectile_compose_end",
  DFTRACE_PC_POINTER_START: "initialize_projectile_screen_pointer",
  DFTRACE_PC_POINTER_END: "profile_projectile_pointer_end",
  DFTRACE_PC_PUBLICATION_BEGIN: "fighter_projectile_publication_begin",
  DFTRACE_PC_ERASE_SLOT: "erase_fighter_projectile_slot",
  DFTRACE_PC_PROJECTILE_RESTORE: "erase_fighter_projectile_restore",
  DFTRACE_PC_PROJECTILE_UPDATE_START: "update_fighter_projectiles",
  DFTRACE_PC_INTERCEPTOR_UPDATE_START: "profile_interceptor_projectile_update_begin",
  DFTRACE_PC_RENDER_SLOT: "render_fighter_projectile_slot",
  DFTRACE_PC_RENDER_END: "render_fighter_projectile_overlays_end",
  DFTRACE_PC_CLAIM_PROJECTILE: "claim_fighter_projectile_visual",
  DFTRACE_PC_ENTITY_ERASE_START: "profile_entity_erase_begin",
  DFTRACE_PC_EFFECT_UPDATE_END: "profile_after_transient_effect_update",
  DFTRACE_PC_PICKUP_UPDATE_END: "profile_after_pickup_booster_update",
};

const traceProfileLabels = [
  "profile_after_projectile_erase",
  "profile_after_entity_erase",
  "profile_after_capsule",
  "profile_after_frame_visuals",
  "profile_after_player",
  "profile_after_enemy",
  "profile_after_fighter_projectile_update",
  "profile_after_player_enemy_collision",
  "profile_after_broadside_update",
  "profile_after_enemy_damage_resolution",
  "profile_after_collisions",
  "profile_after_player_fighter_weapon",
  "profile_after_interceptor_weapon",
  "profile_after_world",
  "profile_after_hull_contact",
  "profile_after_entity_update",
  "profile_after_effect_visuals",
  "profile_after_broadside_render",
  "profile_after_entity_render",
  "profile_after_sector",
  "profile_after_projectile_render",
  "profile_after_audio",
];
for (let index = 0; index < traceProfileLabels.length; index += 1) {
  traceLabels[`DFTRACE_PC_PROFILE${index}`] = traceProfileLabels[index];
}

const bootTraceLabels = {
  DFBOOT_PC_START: "start",
  DFBOOT_PC_LOADER: "show_loader",
  DFBOOT_PC_MENU: "enter_main_menu",
  DFBOOT_PC_FRONTEND: "frontend_input_poll",
  DFBOOT_PC_GAMEPLAY: "start_gameplay",
  DFBOOT_PC_MAIN: "main_loop",
  DFBOOT_LOADER_TIMER: "loader_frame_count",
  DFBOOT_GAME_STATE: "game_state",
  DFBOOT_MAIN_MENU_DLIST: "main_menu_display_list",
  DFBOOT_FRONTEND_DLIST_END: "frontend_display_lists_end",
  // fix/hardware-boot: the stage-2 clause (scripts/atari800-wall-trace.h).
  DFBOOT_PC_BOOT_ENTRY: "boot_entry",
  DFBOOT_PC_STAGE2_ENTRY: "boot_stage2_atr_entry",
  DFBOOT_PC_STAGE2_ERROR: "boot_stage2_error",
};

const numericCsvFields = new Set([
  "frame", "start_clock", "end_clock", "next_start_clock", "wall_cycles",
  "start_host_frame", "end_host_frame", "next_start_host_frame", "start_scanline",
  "start_cycle", "end_scanline", "end_cycle", "host_vbi_boundaries",
  "extra_vbi_boundaries", "missed_frames", "dli_nmis", "dma_ctl", "nmi_en",
  "projectiles", "broadside", "far_rendered", "live_heavy_formation", "fighter_explosion",
  "capital_explosion", "music_active", "fire_sfx", "hit_sfx", "capital_sfx",
  "fire_timer_value", "player_burst_state", "player_burst_remaining",
  "player_burst_timer", "audf1", "audc1", "fire_accept_calls", "update_sound_calls",
  "fire_accept_clock", "update_sound_clock", "fire_accept_scanline", "fire_accept_cycle",
  "update_sound_scanline", "update_sound_cycle",
  "sound_enabled", "player_lifecycle", "sector_state", "gameplay_frame",
  "active_gameplay_frame", "enemy_state", "enemy_y", "enemy_member0_state",
  "enemy_member1_state", "enemy_member2_state", "enemy_member0_hp", "enemy_member1_hp",
  "enemy_member2_hp", "enemy_live_count", "enemy_projectiles", "director_phase", "director_rng",
  "enemy_x0", "enemy_x1", "enemy_y0", "enemy_y1", "enemy_hpos1", "enemy_hpos2",
  "enemy_pmg_rows1", "enemy_pmg_rows2",
  "enemy_pmg_mismatch1", "enemy_pmg_mismatch2",
  "enemy_pmg_mismatch_row1", "enemy_pmg_mismatch_row2",
  "enemy_pmg_mismatch_writer1", "enemy_pmg_mismatch_writer2",
  "player_projectile_recycled_checks", "player_projectile_stale_cells",
  "player_projectile_orphan_cells",
  "director_intensity", "director_reaction", "director_recovery",
  "difficulty", "active_muzzles", "entity_active", "entity_x", "entity_y",
  "entity_vx", "entity_move_accumulator", "entity_vertical_accumulator",
  "entity_render_id", "events",
  "colbk", "colpm0", "colpm1", "colpm2", "colpm3", "colpf0", "colpf1",
  "colpf2", "colpf3", "player_fighter_explosion_timer", "enemy_explosion_timer",
  "effect_active_mask", "effect_active_count", "effect_rendered_mask",
  "transient_effect_orphan_cells", "transient_effect_first_address",
  "transient_effect_first_code", "transient_effect_first_writer_pc",
  "transient_effect_first_writer_x", "stale_debris_projectile_restores",
  "transient_effect_coordinate_wraps",
  "interceptor_breakup_request_slot0", "interceptor_breakup_request_slot1",
  "raider_character_writes", "raider_transient_allocations", "raider_slot0_activations",
  "raider_kills_with_emitter_projectile_active", "emitter_owned_projectiles_at_kill",
  "emitter_owned_projectiles_removed", "foreign_projectiles_preserved",
  "foreign_projectiles_incorrectly_removed", "post_kill_emitter_projectile_continuations",
  "emitter_owned_physical_slot0_at_kill", "enemy_projectile_stale_cells",
  "entity_active_mask", "pickup_state", "pickup_booster_state", "pickup_counter", "pickup_x", "pickup_y",
  "pickup_timer_lo", "pickup_timer_hi", "pickup_animation", "pickup_render_id",
  "pickup_drawn_mask", "score_lo", "score_hi", "score_top", "rapid_projectiles",
  "player_fighter_projectiles",
  "player_x", "player_y", "prior", "player_erase_calls", "player_draw_calls",
  "player_erase_scanline", "player_draw_scanline",
  "rapid_projectile_slot", "rapid_projectile_address", "rapid_projectile_screen_code",
  "rapid_projectile_backing", "dli_sequence_violations",
  "maximum_dlis_per_host_frame", "pause_test_completed", "pause_timer_before",
  "pause_timer_after", "pause_engine_timer_before", "pause_engine_timer_after",
  "pause_engine_phase_before", "pause_engine_phase_after", "pause_host_frames",
]);
for (const slot of [0, 1])
  for (const field of ["domain", "row", "pointer", "cell", "writer_pc", "projectile", "effect"])
    numericCsvFields.add(`muzzle${slot}_${field}`);
for (const field of ["muzzle_code_cells", "muzzle_illegal_cells", "muzzle_pointer_errors",
  "muzzle_illegal_address", "muzzle_illegal_code",
  "muzzle_divider_allied", "muzzle_divider_enemy", "broad_pointer_errors",
  "broad_screen_orphan_cells", "broad_screen_first_address", "broad_screen_first_code",
  "broad_screen_missing_cells",
  "broad_pmg_orphan_rows0", "broad_pmg_orphan_rows1", "broad_pmg_orphan_rows2",
  "broad_pmg_missing_rows0", "broad_pmg_missing_rows1", "broad_pmg_missing_rows2",
  "broad_pmg_first_slot", "broad_pmg_first_row", "broad_pmg_first_value",
  "broad_pmg_first_writer_pc", "broad_pre_rotate_screen_transients"])
  numericCsvFields.add(field);
for (const slot of [0, 1, 2]) {
  for (const field of ["state", "flash", "turret", "row", "pointer", "owner", "x", "y",
    "collision", "raster_x", "raster_row", "raster_top"])
    numericCsvFields.add(`broad${slot}_${field}`);
}
// Appended entity-slot CSV columns are numbers too (including LIFE type 3).
for (const slot of [0, 1, 2, 3]) for (const field of ["type", "state"])
  numericCsvFields.add(`slot${slot}_${field}`);
for (const field of ["player_health", "player_lives", "player_invulnerability",
  "player_damage_cooldown", "player_damage_applied", "capital_collision_calls",
  "capital_player_damage_calls", "player_lifecycle_after", "player_x_after",
  "player_y_after", "player_health_after", "player_lives_after",
  "player_invulnerability_after", "player_damage_cooldown_after"])
  numericCsvFields.add(field);
for (const name of [
  "pickup_prev_x", "pickup_prev_y", "pickup_prev_render_row",
  "pickup_prev_render_phase", "pickup_render_row", "pickup_render_phase",
  "pickup_vscroll", "pickup_a2_head", "pickup_erase_calls", "pickup_draw_calls",
  "pickup_erase_scanline", "pickup_erase_cycle", "pickup_draw_scanline",
  "pickup_draw_cycle",
  "pickup_glyph_cells_before", "pickup_glyph_cells_after",
  "pickup_footprints_before", "pickup_footprints_after",
  // The capsule plane's row count. Read by the pickup contact/collection
  // invariants below, which need it as a number, not as CSV text.
  "pickup_pmg_rows",
  // RE-POINTED 2026-09-28 (owner decision, docs/plans/pickup-colour.md §7
  // item 2): the capsule left the GTIA fifth player -- whose only possible
  // colour register was COLPF3, the register the Light Wingman's wing and the
  // Interceptor's pods already wear -- for PLAYER3, with COLPM3 dedicated to
  // it. Every column below measures $3F00 now, and the old `& 0xf0` mask,
  // which could see only two of the four missiles, is gone with the encoding
  // that needed it.
  //
  // The capsule's own rows, the colour clocks its silhouette uses anywhere,
  // and the number of contiguous runs of non-empty rows. Owner decision
  // 2026-09-21: the traversal invariants read these instead of the dead
  // character-renderer fields.
  "pickup_plane_rows", "pickup_plane_union", "pickup_plane_blocks",
  // The missile plane's row count, kept as the BROADSIDE RESIDUE WATCH: the
  // capsule writes no missile byte now, so a non-empty missile row in an OPEN
  // frame is a broadside warning mark that outlived its capital sector.
  "missile_plane_rows",
  // The capsule's column and its size. Read by the pickup contact raster
  // invariant below, which derives its sample window from them.
  "pickup_hposp3", "pickup_sizep3",
  "pickup_first_overwrite_pc", "pickup_first_overwrite_address",
  "pickup_first_overwrite_value", "pickup_first_overwrite_scanline",
  "engine_timer", "engine_phase", "corridor_phase", "ring_flags",
  "engine_vscroll", "engine_a2_head", "engine_allied_cells",
  "engine_enemy_cells", "capital_visible_allied_cells", "capital_visible_enemy_cells",
  "engine_copy_calls", "engine_copy_scanline",
  "engine_copy_cycle", "engine_first_write_pc", "engine_first_write_address",
  "engine_first_write_old", "engine_first_write_new",
  "engine_first_write_scanline", "engine_first_write_cycle",
  "engine_charset_hash",
  "engine_displayed_dlist_lo", "engine_published_dlist_lo",
  "engine_active_dlist_lo", "engine_next_dlist_lo", "engine_row0_address",
  "engine_displayed_row0_address", "engine_active_row0_address",
  "engine_first_dlist_write_pc", "engine_first_dlist_write_address",
  "engine_first_dlist_write_old", "engine_first_dlist_write_new",
  "engine_first_dlist_write_scanline", "engine_first_dlist_write_cycle",
  "engine_first_recycled_write_pc", "engine_first_recycled_write_address",
  "engine_first_recycled_write_old", "engine_first_recycled_write_new",
  "engine_first_recycled_write_scanline", "engine_first_recycled_write_cycle",
  "engine_playfield_select_calls", "engine_playfield_select_scanline",
  "engine_playfield_select_cycle", "engine_playfield_select_dlist",
  "engine_playfield_select_active_lo", "gameplay_generation",
  // Additive 2026-10-01 (trace-clause-repairs): the first-DLI selection seen in
  // the wait after a frame's end hook, and the capsule erases that actually
  // zero the plane.
  "engine_playfield_select_idle_calls", "engine_playfield_select_idle_dlist",
  "engine_playfield_select_idle_active_lo", "pickup_erase_writes",
  // M5b-S3 (correction 10): the boss-entry frame, the boss's state, the most
  // DLIs a host frame saw inside the boss sector. Additive.
  "boss_entry", "boss_entry_level", "boss_entry_generation", "boss_state", "maximum_boss_dlis_per_host_frame",
  // M5b-S4b (docs/plans/boss-lasers.md §7): the lasers' packed states, the
  // HPOS each showed, the laser's damage call entries, POKEY channel 3. Additive.
  "laser_states", "laser_hpos0", "laser_hpos1", "laser_hpos2", "laser_hpos3",
  "laser_damage_calls", "audf3", "audc3",
  // AUD-04: the band position the boss DLI showed (debug sessions place pokes by it).
  "boss_shown_pos",
  // S5-2: the controller's finale floor (0 = none yet) and the boss shots born this frame.
  "boss_finale", "boss_spawns", "boss_armour_left",
  // S5-3: region 3's force field - the halves' states (15 = no field), the
  // deflections on a powered half, hit points lost behind a powered half
  // (cumulative), field cells left in a fallen half.
  "field_state", "field_deflections", "field_violations", "field_cells_down", "gravity_on", "gravity_steps", "gravity_column",
  // S5-5: region 2's rails - the slides done and the guns destroyed (left |
  // right << 4), a slide under way (bit 0 left, bit 1 right).
  "rail_k", "rail_dead", "rail_sliding",
  // S5-5 Phase B: the boss modules alive (the controller's 16-bit mask).
  "boss_alive",
  // S5-5 Phase B (the owner's looks of 2026-10-15): region 2's bays - the
  // exposure mask, the armour-row cells (left | right << 8 | the doors' first
  // cell << 16), the bays' left columns' stop lines (left | right << 8), the
  // column map at the four bay columns (a byte each), each laser's missile
  // (laser 0 | laser 1 << 4), the missile plane's bits (the cannons' rows'
  // lines ORed; the armour row's first | last line << 8; the line under it),
  // the column map at the core's armoured flank.
  "boss_exposed", "bay_cells", "bay_stops", "bay_maps", "laser_missiles", "beam_rows", "beam_armour", "beam_below", "jamb_map",
  // feat/boss-art (variant B): the row palette's switch DLIs, session-long -
  // the host frames whose band DLI ran phase 0, the fewest and the most
  // switches such a frame saw, the landings' 8-line rows (1 << (line >> 3),
  // ORed), their lines inside a row (1 << (line & 7), ORed), the latest
  // landing cycle, the frames cut before the band's end (phase 0 ran, phase 1
  // did not: the pause's entry turns DMA off mid-frame). Additive.
  "row_switch_frames", "row_switch_min", "row_switch_max", "row_switch_rows", "row_switch_line_bits",
  "row_switch_max_cycle", "row_switch_cut_frames",
  // M6 stage 1: the VOID LANCE's reticle on screen (P1's crosshair, a visible HPOS).
  "lance_reticle", "lance_charge", "lance_beam", "lance_ready",
  // S4b.4 (W1): the Director's sector index and the sector's row clock.
  "director_sector", "sector_row",
  // M5b-S4b.5: draw_hull_row entries, and those that found the hull maps
  // changed since the last gameplay start's rebuild (slot E's contract).
  "hull_map_draws", "hull_map_stale_draws",
  // ... readers of the maps between a boss entry and the next rebuild (owner
  // decision 4), the rebuilds that end such a stretch, and the boss-path
  // driver's stage (9: its path taken).
  "hull_map_dirty_reads", "hull_map_rebuilds_after_boss", "boss_path_stage",
  // data/w2-lights: each Light slot's state and archetype offset (the clause
  // lightCoverage, scripts/trace-clause-observers.mjs).
  "light_state0", "light_state1", "light_state2", "light_state3",
  "light_archetype0", "light_archetype1", "light_archetype2", "light_archetype3",
]) numericCsvFields.add(name);
for (const prefix of ["engine_divider", "engine_recycled"]) {
  for (let index = 0; index < 8; ++index) numericCsvFields.add(`${prefix}${index}`);
}
for (let index = 0; index < traceProfileLabels.length; index += 1) {
  numericCsvFields.add(`profile_clock${index}`);
}
for (let index = 0; index < 2; index += 1) {
  numericCsvFields.add(`profile_dli${index}_start`);
  numericCsvFields.add(`profile_dli${index}_end`);
  numericCsvFields.add(`profile_dli${index}_segment`);
}
for (const name of ["profile_compose_calls", "profile_compose_cycles",
  "profile_pointer_calls", "profile_pointer_cycles", "profile_publication_begin",
  "profile_erase_player_fighter_start",
  "profile_interceptor_update_start", "profile_interceptor_render_start",
  "profile_entity_erase_start", "profile_effect_update_end",
  "profile_pickup_update_end", "profile_pickup_render_start",
  "profile_effect_render_start"]) numericCsvFields.add(name);

function nativeCapitalPlayerAabb(row, slot, physicalEvent) {
  invariant(physicalEvent?.player_physical?.valid === 1,
    "Native collision oracle is missing visible P0/P3 bytes");
  const publishedSlot = physicalEvent.slots.find((item) => item.slot === slot);
  const physicalSlot = publishedSlot?.physical;
  invariant(physicalSlot?.valid === 1,
    "Native collision oracle is missing the physical 126/127 screen footprint");
  invariant(physicalSlot.screen_column === publishedSlot.previous_token - 1,
    "Native collision oracle must read this slot's published footprint");
  invariant(physicalSlot.glyph_rows[0] === 1 && physicalSlot.glyph_rows[1] === 6,
    "Native collision oracle found unexpected occupied bolt glyph rows");
  invariant(physicalSlot.cache_top === physicalSlot.raster[2],
    "Production bolt raster cache disagrees with physical LMS/screen/glyph bounds");
  const [playerLeft, playerRight, playerTop, playerBottom] =
    physicalEvent.player_physical.raster;
  const [previous, previousRight, boltTop, boltBottom] = physicalSlot.raster;
  const current = row[`broad${slot}_raster_x`];
  const currentRight = current + 7;
  const player = { left: playerLeft, right: playerRight, top: playerTop, bottom: playerBottom };
  const bolt = {
    previous_left: previous,
    previous_right: previousRight,
    current_left: current,
    current_right: currentRight,
    sweep_left: Math.min(previous, current),
    sweep_right: Math.max(previousRight, currentRight),
    top: boltTop,
    bottom: boltBottom,
  };
  const overlapLeft = Math.max(player.left, bolt.sweep_left);
  const overlapRight = Math.min(player.right, bolt.sweep_right);
  const overlapTop = Math.max(player.top, bolt.top);
  const overlapBottom = Math.min(player.bottom, bolt.bottom);
  const hit = overlapLeft <= overlapRight && overlapTop <= overlapBottom;
  return {
    rule: "inclusive swept-AABB",
    oracle: {
      player: "P0/P3 bytes + HPOSP0/HPOSP3 + SIZEP0/SIZEP3 + capture DMA origin",
      bolt: "cached physical row pointer + displayed LMS + screen codes + glyph rows",
    },
    player,
    bolt,
    overlap: hit ? {
      left: overlapLeft, right: overlapRight, top: overlapTop, bottom: overlapBottom,
    } : null,
    hit,
  };
}
for (const prefix of [
  "pickup_old_address", "pickup_old_backing", "pickup_old_before_erase",
  "pickup_old_after_erase", "pickup_new_address", "pickup_new_backing",
  "pickup_new_after_draw",
]) {
  for (let index = 0; index < 6; ++index) numericCsvFields.add(`${prefix}${index}`);
}
let cpuReferenceByFrame = new Map();

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

function sha256(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

/* The replay fingerprint used to be sha256(JSON.stringify(allRows)). That built
 * one string of the whole run, and once the trace set grew past ~100k rows of
 * ~440 columns it exceeded V8's maximum string length and threw RangeError
 * before the report could be written -- a scaling limit of the harness, not a
 * clause. This feeds the hash the identical byte sequence row by row, so the
 * digest is exactly what the old expression produced for the same rows and the
 * basis line stays true. */
function sha256JsonArray(items) {
  const hash = crypto.createHash("sha256");
  hash.update("[");
  for (let index = 0; index < items.length; index += 1) {
    if (index !== 0) hash.update(",");
    hash.update(JSON.stringify(items[index]));
  }
  hash.update("]");
  return hash.digest("hex");
}

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC32_TABLE = Array.from({ length: 256 }, (_, value) => {
  let crc = value;
  for (let bit = 0; bit < 8; bit += 1) {
    crc = (crc & 1) !== 0 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
  }
  return crc >>> 0;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const value of bytes) crc = CRC32_TABLE[(crc ^ value) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const name = Buffer.from(type, "ascii");
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  name.copy(chunk, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(Buffer.concat([name, data])), data.length + 8);
  return chunk;
}

function decodeAtari800Screenshot(bytes) {
  invariant(bytes.subarray(0, 8).equals(PNG_SIGNATURE), "Atari800 screenshot is not PNG");
  let offset = 8;
  let header;
  let palette;
  const data = [];
  while (offset < bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    const chunk = bytes.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") header = chunk;
    else if (type === "PLTE") palette = chunk;
    else if (type === "IDAT") data.push(chunk);
    offset += length + 12;
    if (type === "IEND") break;
  }
  invariant(header?.[8] === 8 && header?.[9] === 3 && header?.[12] === 0 && palette,
    "Atari800 screenshot must be non-interlaced eight-bit indexed PNG");
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  const raw = zlib.inflateSync(Buffer.concat(data));
  invariant(raw.length === (width + 1) * height, "Atari800 screenshot has invalid rows");
  const indices = Buffer.alloc(width * height);
  const paeth = (left, above, upperLeft) => {
    const prediction = left + above - upperLeft;
    const dl = Math.abs(prediction - left);
    const da = Math.abs(prediction - above);
    const du = Math.abs(prediction - upperLeft);
    return dl <= da && dl <= du ? left : da <= du ? above : upperLeft;
  };
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (width + 1)];
    for (let x = 0; x < width; x += 1) {
      const encoded = raw[y * (width + 1) + x + 1];
      const left = x > 0 ? indices[y * width + x - 1] : 0;
      const above = y > 0 ? indices[(y - 1) * width + x] : 0;
      const upperLeft = x > 0 && y > 0 ? indices[(y - 1) * width + x - 1] : 0;
      const predictor = [0, left, above, Math.floor((left + above) / 2),
        paeth(left, above, upperLeft)][filter];
      invariant(predictor !== undefined, `Unsupported Atari800 PNG filter ${filter}`);
      indices[y * width + x] = (encoded + predictor) & 0xff;
    }
  }
  const rgb = Buffer.alloc(width * height * 3);
  for (let index = 0; index < indices.length; index += 1) {
    const paletteOffset = indices[index] * 3;
    rgb[index * 3] = palette[paletteOffset];
    rgb[index * 3 + 1] = palette[paletteOffset + 1];
    rgb[index * 3 + 2] = palette[paletteOffset + 2];
  }
  // `palette` is returned so callers can resolve an Atari colour register
  // value to RGB through the screenshot's own PLTE instead of hard-coding one.
  return { width, height, rgb, indices, palette };
}

function encodeRgbPng(rgb, width, height) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const stride = width * 3;
  const rows = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    rgb.copy(rows, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    PNG_SIGNATURE,
    pngChunk("IHDR", header),
    pngChunk("IDAT", zlib.deflateSync(rows, { level: 9 })),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function writeScreenshotContact(paths, outputPath, columns) {
  const frames = paths.map((framePath) =>
    decodeAtari800Screenshot(fs.readFileSync(framePath)));
  invariant(frames.length > 0 && frames.every(({ width, height }) =>
    width === frames[0].width && height === frames[0].height),
  "Contact sheet screenshots must share exact dimensions");
  const rows = Math.ceil(frames.length / columns);
  const width = frames[0].width * columns;
  const height = frames[0].height * rows;
  const rgb = Buffer.alloc(width * height * 3);
  frames.forEach((frame, index) => {
    const column = index % columns;
    const row = Math.floor(index / columns);
    for (let y = 0; y < frame.height; y += 1) {
      frame.rgb.copy(rgb,
        ((row * frame.height + y) * width + column * frame.width) * 3,
        y * frame.width * 3, (y + 1) * frame.width * 3);
    }
  });
  const png = encodeRgbPng(rgb, width, height);
  fs.writeFileSync(outputPath, png);
  return {
    path: path.relative(rootDirectory, outputPath),
    frames: frames.length,
    columns,
    width,
    height,
    bytes: png.length,
    sha256: sha256(png),
  };
}

function drawHposAabb(frame, bounds, colour) {
  const left = 8 + (bounds.left - 48) * 2;
  const right = 8 + (bounds.right - 48 + 1) * 2 - 1;
  const top = bounds.top;
  const bottom = bounds.bottom;
  const setPixel = (x, y) => {
    if (x < 0 || x >= frame.width || y < 0 || y >= frame.height) return;
    const offset = (y * frame.width + x) * 3;
    frame.rgb.set(colour, offset);
  };
  for (let x = left; x <= right; x += 1) {
    setPixel(x, top);
    setPixel(x, bottom);
  }
  for (let y = top; y <= bottom; y += 1) {
    setPixel(left, y);
    setPixel(right, y);
  }
}

function writeHitboxContact(paths, geometries, outputPath) {
  invariant(paths.length === geometries.length && paths.length === 3,
    "Hitbox evidence must contain before/contact/after frames");
  const frames = paths.map((framePath) =>
    decodeAtari800Screenshot(fs.readFileSync(framePath)));
  for (let index = 0; index < frames.length; index += 1) {
    if (geometries[index] === null) continue;
    const { player, bolt } = geometries[index];
    drawHposAabb(frames[index], player, [0x00, 0xff, 0xff]);
    drawHposAabb(frames[index], {
      left: bolt.current_left, right: bolt.current_right,
      top: bolt.top, bottom: bolt.bottom,
    }, [0xff, 0xff, 0x00]);
    drawHposAabb(frames[index], {
      left: bolt.sweep_left, right: bolt.sweep_right,
      top: bolt.top, bottom: bolt.bottom,
    }, [0xff, 0x20, 0x20]);
  }
  const width = frames[0].width * frames.length;
  const height = frames[0].height;
  const rgb = Buffer.alloc(width * height * 3);
  frames.forEach((frame, index) => {
    for (let y = 0; y < height; y += 1) frame.rgb.copy(rgb,
      (y * width + index * frame.width) * 3,
      y * frame.width * 3, (y + 1) * frame.width * 3);
  });
  const png = encodeRgbPng(rgb, width, height);
  fs.writeFileSync(outputPath, png);
  return {
    path: path.relative(rootDirectory, outputPath),
    frames: ["before", "contact", "after"],
    legend: { player_16x15: "cyan", bolt_current_8x6: "yellow", bolt_sweep: "red" },
    overlay_asserted_against_physical_oracle: true,
    width, height, bytes: png.length, sha256: sha256(png),
  };
}

function countRgb(image, [red, green, blue], { left, top, right, bottom }) {
  let count = 0;
  for (let y = top; y < bottom; y += 1) for (let x = left; x < right; x += 1) {
    const offset = (y * image.width + x) * 3;
    if (image.rgb[offset] === red && image.rgb[offset + 1] === green &&
      image.rgb[offset + 2] === blue) count += 1;
  }
  return count;
}

// rgbTemplate()/findRgbTemplate() were DELETED 2026-09-29 with the last clause
// that used them (the pickup smooth-sequence gate, re-pointed to COLPM3 above
// its own comment). They compared a 16x16 window byte for byte, which is a
// statement about every object on screen rather than about the capsule, and no
// other clause asks that question.
function argumentValue(name) {
  const prefix = `--${name}=`;
  return process.argv.find((argument) => argument.startsWith(prefix))?.slice(prefix.length);
}

function tracePcSymbols(binary) {
  return new Set(binary.toString("latin1").match(/DFTRACE_PC_[A-Z0-9_]+/g) ?? []);
}

// M5a-S2 (docs/plans/m5-loading-boss.md §4.8.4, owner answer Q16): the game
// writes its save record to the disk it booted from, so no emulator session may
// ever mount dist/. Every session boots its own copy under the output
// directory; a `readOnly` copy is the write-protected disk Atari800 refuses to
// write (src/sio.c answers ERROR), and `reuse` boots a copy an earlier session
// already wrote to. The path is relative to the repository: Atari800 failed to
// mount an image through a long absolute path in this repository's probe runs.
const sessionMediaWritten = new Set();
function sessionMedia(sourcePath, id, { readOnly = false, reuse = false } = {}) {
  const directory = path.join(buildDirectory, "media");
  fs.mkdirSync(directory, { recursive: true });
  const target = path.join(directory, `${id}.atr`);
  if (!reuse) {
    if (fs.existsSync(target)) {
      fs.chmodSync(target, 0o644);
      fs.unlinkSync(target);
    }
    fs.copyFileSync(sourcePath, target);
    if (readOnly) fs.chmodSync(target, 0o444);
  } else {
    invariant(fs.existsSync(target), `the media copy ${id} has not been written yet`);
  }
  sessionMediaWritten.add(target);
  return path.relative(rootDirectory, target);
}

// The summary observer's addresses (scripts/atari800-wall-trace.h, dfsummary).
// The frontend text list the reader's interim screen uses (owner review of
// M5a-S2): set with the observer's environment, read by the START clauses.
let frontendTextDisplayList = null;

function summaryTraceEnvironment(inputDirectory, labels) {
  const readLabels = (file) => parseViceLabels(fs.readFileSync(path.join(inputDirectory, file), "utf8"));
  const summary = readLabels("level-summary.lbl");
  const reader = readLabels("sector-reader.lbl");
  const music = readLabels("gameplay-music.lbl");
  const campaign = readLabels("campaign.lbl");
  const address = (map, name) => {
    const value = map.get(name);
    invariant(Number.isInteger(value), `summary observer label ${name} is missing`);
    return `0x${value.toString(16)}`;
  };
  frontendTextDisplayList = labels.get("frontend_text_display_list");
  invariant(Number.isInteger(frontendTextDisplayList), "frontend_text_display_list is missing");
  return {
    DFSUMMARY_DLIST: address(summary, "summary_display_list"),
    DFSUMMARY_DLIST_END: address(summary, "summary_display_list_end"),
    DFSUMMARY_FIRE_RELEASE: address(summary, "summary_fire_release"),
    DFSUMMARY_FIRE_PRESS: address(summary, "summary_fire_press"),
    DFSUMMARY_START_ENTRY: address(summary, "summary_start_game"),
    DFSUMMARY_END_ENTRY: address(summary, "summary_level_end"),
    DFSUMMARY_LEVEL_LOADED: address(summary, "summary_level_loaded"),
    DFSUMMARY_EXIT_START: address(labels, "start_gameplay"),
    DFSUMMARY_EXIT_END: address(labels, "quit_gameplay_to_menu"),
    DFSUMMARY_FAILURE: address(reader, "sector_reader_failure_screen"),
    DFSUMMARY_RESIDENT_FLAG: address(reader, "sr_summary_resident"),
    DFSUMMARY_CAMPAIGN_NEXT: address(campaign, "_campaign_next"),
    DFSUMMARY_DEATH_COUNTER: address(campaign, "_campaign_deaths"),
    DFSUMMARY_ENTERING_SCORE_LO: address(campaign, "_campaign_score_lo"),
    DFSUMMARY_ENTERING_SCORE_HI: address(campaign, "_campaign_score_hi"),
    DFSUMMARY_ENTERING_SCORE_TOP: address(campaign, "_campaign_score_top"),
    DFSUMMARY_TX_DONE: address(reader, "sector_reader_tx_loop_end"),
    DFSUMMARY_FRAME_BYTES: address(reader, "sr_frame"),
    DFSUMMARY_TICK: `0x${(music.get("gameplay_music_vectors") + 3).toString(16)}`,
    DFSUMMARY_SCORE_HEAVY: address(labels, "add_archetype_score_tail"),
    DFSUMMARY_SCORE_LIGHT: address(labels, "light_add_score"),
    DFSUMMARY_SCORE_DEBRIS: address(labels, "add_debris_score"),
    // VS65-167: region_add_score's region branch (past its TXA / BNE, pinned in
    // tests/region-lockbolt.test.mjs): a region Light's kill, which never
    // enters light_add_score.
    ...(labels.has("region_add_score") ? {
      DFSUMMARY_SCORE_REGION: `0x${(labels.get("region_add_score") + 3).toString(16)}`,
    } : {}),
    DFSUMMARY_PROJECTILE_ACTIVE: address(labels, "FIGHTER_PROJECTILE_ACTIVE"),
    DFSUMMARY_FRAME_COUNTER: address(labels, "frame_counter"),
    DFSUMMARY_STATS_SCAN: address(reader, "stats_scan"),
    // VS65-39: the finale after level 12's summary (the observer acts on them
    // only after the campaign's final result, target $FF).
    DFSUMMARY_FINALE: address(campaign, "campaign_finale"),
    DFSUMMARY_GAME_OVER: address(labels, "enter_game_over"),
    DFSUMMARY_TOP_SCORES: address(labels, "enter_top_scores"),
    DFSUMMARY_MAIN_MENU: address(labels, "enter_main_menu"),
    DFSUMMARY_FRONTEND_LOOP: address(labels, "frontend_loop"),
    DFSUMMARY_GAME_STATE: address(labels, "game_state"),
    DFSUMMARY_CAMPAIGN_CURSOR: address(campaign, "_campaign_cursor"),
    DFSUMMARY_CAMPAIGN_CELL: address(campaign, "_campaign_cell"),
    DFSUMMARY_TOP_SCORE_LO: address(labels, "TOP_SCORE_TABLE_LO"),
    DFSUMMARY_TOP_SCORE_HI: address(labels, "TOP_SCORE_TABLE_HI"),
    DFSUMMARY_TOP_SCORE_TOP: address(labels, "TOP_SCORE_TABLE_TOP"),
    DFSUMMARY_CAMPAIGN_NAMES: address(campaign, "__CAMPAIGN_NAMES_RUN__"),
    DFSUMMARY_SCORE_BCD_LO: address(labels, "score_bcd_lo"),
  };
}

// M5a-S2 clauses on one replay's summaries (§4.8, decisions 26-28, Q13-Q17).
// Every replay passes a START GAME summary; a level played to its end passes
// the level-end summary, whose stats are cross-checked against the observer's
// own counters and whose record write goes to sector 599 alone.
function levelSummaryClauses(session, records, rows, publishedAtrPath) {
  const failed = records.find((record) => record.failed !== 0);
  invariant(failed === undefined, `${session.id} reached the reader's failure screen at ` +
    `frame ${failed?.accept}`);
  const starts = records.filter((record) => record.kind === "start");
  invariant(starts.length >= 1, `${session.id} never passed a START GAME summary`);
  const lastRead = (record) => Math.max(-1, ...record.frames.map(([, , at]) => at));
  // `display` is the first frame the summary's list is on screen (the
  // observer dates it by scanline); PRESS FIRE is polled no earlier than 150
  // frames after it (Q15).
  invariant(interimScreenHolds(starts[0], { first: true }),
    `${session.id} the first START GAME's interim screen: ${interimScreenText(starts[0])}`);
  for (const record of starts) {
    const earliest = record.display + (record.target === 0 ? 150 : 0);
    invariant(record.display >= 0 && record.ready >= earliest &&
      record.accept >= record.ready && record.ready >= lastRead(record) &&
      summaryRowText(record.first_screen, 0) === START_TOP_LINE &&
      interimScreenHolds(record) &&
      record.frames.every(([command]) => command === 0x52),
    `${session.id} START GAME summary: displayed ${record.display}, ready ${record.ready}, ` +
      `last read ${lastRead(record)}, FIRE accepted ${record.accept}, top line ` +
      `"${summaryRowText(record.first_screen, 0).trim()}"`);
  }
  const evidence = {
    start_summaries: starts.map((record) => ({
      level: record.level, target: record.target, entry: record.entry, display: record.display, loaded: record.loaded,
      ready: record.ready, accept: record.accept, reads: record.frames.length,
      shown_frames: record.accept - record.display,
      best: summaryRowText(record.final_screen, 9).trim(),
    })),
  };
  if (session.kind === "summary-record-readback") {
    const written = readSummaryRecords(path.join(buildDirectory,
      `${session.writtenBy}-summary.jsonl`)).find((record) => record.kind === "end");
    invariant(written !== undefined, `${session.id}: ${session.writtenBy} wrote no record`);
    const slot = written.record.slice(64 * 2, 68 * 2);
    const grade = { "01": "C", "02": "B", "03": "A", "04": "S" }[slot.slice(0, 2)];
    const expected = `${grade} 0${slot.slice(4, 8)}`;
    const best = summaryRowText(starts[0].final_screen, 9);
    invariant(grade !== undefined && best.includes(expected),
      `${session.id}: BEST reads "${best.trim()}" on the disk ${session.writtenBy} wrote; ` +
        `expected "${expected}"`);
    evidence.record_read_back = { written_by: session.writtenBy, best: best.trim(), expected };
    return evidence;
  }
  if (!session.endAtSummary) return evidence;
  const end = records.find((record) => record.kind === "end");
  invariant(end !== undefined, `${session.id} did not reach the level-end summary inside ` +
    `${session.frames} frames`);
  const word = (index) => end.stats[index] | (end.stats[index + 1] << 8);
  const shots = word(0);
  const hits = word(2);
  const kills = word(4);
  // A shot is a PairShot still in its slot when its frame publishes: the
  // observer counts every FREE -> ACTIVE write and, apart, the ones freed
  // before that iteration's stats scan. Solid retirement after the scan has
  // already been counted by the unchanged guest, unlike a pre-scan death wipe.
  invariant(shots === end.observer_shots - end.observer_cancelled &&
    kills === end.observer_kills,
  `${session.id} level-end stats: shots ${shots} / kills ${kills}; the observer counted ` +
    `${end.observer_shots} allocations, ${end.observer_cancelled} wiped in their own frame, ` +
    `and ${end.observer_kills} kills (score-routine entries)`);
  const lastRow = rows.at(-1);
  // RE-POINTED M5b-S3 (owner decision 2026-10-03, plan §5.6): once the level
  // ends in a boss, the summary's time is the boss fight's alone - from the
  // engagement (the first boss frame) to the core's destruction (the first
  // frame in the chain) on the trace's own clock. A level without a boss keeps
  // the whole active clock, exactly as before. (M5b-S4a-i: the chain starts at
  // the last weapon's death - region 1's core; state 3 is the chain as before.)
  const engaged = rows.find((row) => row.boss_state >= 1);
  const coreDown = bossDefeat(rows, records);
  invariant(engaged === undefined || coreDown !== undefined,
    `${session.id} reached the summary from a boss whose core never fell`);
  const expectedClock = engaged === undefined ? lastRow.active_gameplay_frame
    : coreDown.active_gameplay_frame - engaged.active_gameplay_frame;
  invariant(Math.abs(end.stats[10] - expectedClock) <= 1,
    `${session.id}: the summary's clock ${end.stats[10]} is not the trace's ` +
      `${expectedClock}${engaged === undefined ? "" : " (the boss fight)"}`);
  const seconds = Math.floor(end.stats[10] / 50);
  const percent = shots === 0 ? 0 : Math.floor(100 * Math.min(hits, shots) / shots);
  // RE-POINTED M5b-S3 (plan §5.6, decision 30): the summary adds the boss
  // bonus (STATS_BONUS, stats 8-9, packed BCD) to the score before its first
  // frame, as summary_bonus always did; VS65-133: plus bonusPerTier per summary_grade tier point (the level image's grade block), grade letter held too. Credit points up to the campaign cap.
  const fromBcd = (value) => Number.parseInt(value.toString(16), 10), grade = fs.readFileSync(path.join(traceInputDirectory, `level-${end.level}.bin`)).subarray(LEVEL_PAYLOAD_OFFSET + PAYLOAD_OFFSET.summary);
  const tierSum = (percent >= grade[0]) + (percent >= grade[1]) + (seconds <= (grade[2] | grade[3] << 8)) + (seconds <= (grade[4] | grade[5] << 8)) + (end.deaths <= grade[6]) + (end.deaths <= grade[7]), gradeLetter = "CCBBAAS"[tierSum];
  const bonusTotal = fromBcd(end.stats[8] | (end.stats[9] << 8)) + tierSum * fromBcd(grade[8]);
  const totalScore = Math.min(99999, fromBcd(end.stats[11]) + bonusTotal);
  const score = String(totalScore - fromBcd(end.entering_score)).padStart(5, "0");
  const row = (index) => summaryRowText(end.first_screen, index);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const lives = end.deaths;
  invariant(row(2).includes(score) && row(3).trim().endsWith(String(kills)) &&
    row(4).includes(`${percent}%`) && row(5).trim().endsWith(time) &&
    row(6).trim().endsWith(String(lives)) && row(8).trim().endsWith(gradeLetter),
  `${session.id} level-end summary's first frame: ${[2, 3, 4, 5, 6, 8].map((index) =>
    `"${row(index).trim()}"`).join(" ")}; expected score ${score}, kills ${kills}, ` +
    `${percent}%, ${time}, ${lives} lost, grade ${gradeLetter} (${tierSum} tier points)`);
  invariant(end.accept - end.display >= 150 && end.ready >= lastRead(end),
    `${session.id} level-end summary: displayed ${end.display}, ready ${end.ready}, ` +
      `FIRE accepted ${end.accept}`);
  const writes = end.frames.filter(([command]) => command !== 0x52);
  invariant(writes.length === 1 && writes.every(([command, sector]) =>
    command === 0x50 && sector === 599),
  `${session.id} level-end writes: ${JSON.stringify(writes)}; expected one 'P' to sector 599`);
  const afterWrite = end.frames.filter(([, , at]) => at >= writes[0][2])
    .filter(([command]) => command === 0x52);
  const media = path.join(buildDirectory, "media", `${session.media?.id ?? session.id}.atr`);
  const mediaSector = fs.readFileSync(media).subarray(16 + 598 * 128, 16 + 599 * 128);
  if (session.kind === "summary-write-protected") {
    invariant(afterWrite.length === 0 && mediaSector.every((byte) => byte === 0) &&
      fs.readFileSync(media).equals(fs.readFileSync(publishedAtrPath)),
    `${session.id}: the refused write changed the protected copy or was read back`);
  } else {
    invariant(afterWrite.length === 1 && afterWrite[0][1] === 599 &&
      Buffer.from(end.record, "hex").equals(mediaSector),
    `${session.id}: the record was not verified by a read-back, or the disk does not hold it`);
  }
  const best = summaryRowText(end.final_screen, 9).trim();
  invariant(/[SABC]\s+\d{5}$/.test(best),
    `${session.id}: BEST reads "${best}" after the level-end summary`);
  let outcome = "menu";
  let firstFrame;
  let finale;
  if (end.target === 255) {
    invariant(end.level === 12 && starts.length === 1 &&
      /VICTORY - PRESS FIRE/.test(summaryRowText(end.final_screen, 11)),
    `${session.id}: no finale after level 12`);
    finale = finaleClauses(session, records, end, lastRead(end));
    outcome = finale === undefined ? "success" : "campaign-complete";
  } else if (end.target !== 0) {
    const next = starts.find(record => record.entry >= end.accept && record.target === end.target);
    invariant(next !== undefined && end.target === end.level + 1 && next.level === end.target &&
      next.loaded >= next.entry && next.ready >= lastRead(next),
    `${session.id}: WIN→SUMMARY→NEXT did not install checked level ${end.level + 1}`);
    firstFrame = records.find(record => record.kind === "first-frame");
    invariant(firstFrame?.level === next.level && firstFrame.pending === 0 &&
      firstFrame.l2_valid === 1 && firstFrame.dma === 0x3e &&
      firstFrame.cycles > 0 && firstFrame.cycles <= 32_568,
    `${session.id}: invalid first DMA-on frame after install ${JSON.stringify(firstFrame)}`);
    outcome = "next";
  } else {
    invariant(starts.length === 1, `${session.id}: terminal debug replay started another level`);
  }
  const shown = end.accept - end.display;
  invariant(end.music_ticks === 0 || end.tick_frames >= shown - 4,
    `${session.id}: the music ticked on ${end.tick_frames} of ${shown} summary frames`);
  evidence.level_end_summary = {
    level: end.level, outcome, target: end.target, first_frame: firstFrame,
    entry: end.entry, display: end.display, ready: end.ready, accept: end.accept,
    shown_frames: shown, reads: end.frames.filter(([command]) => command === 0x52).length,
    writes: writes.length, write_sector: 599, write_protected: session.kind === "summary-write-protected",
    shots, hits, kills, observer_shots: end.observer_shots,
    observer_cancelled: end.observer_cancelled, observer_kills: end.observer_kills,
    active_frames: end.stats[10], score, boss_bonus: bonusTotal, percent, time,
    grade: row(8).trim().slice(-1), best,
    music_ticks: end.music_ticks, music_tick_frames: end.tick_frames,
    first_screen: [2, 3, 4, 5, 6, 7, 8].map((index) => row(index).trim()),
    ...(finale === undefined ? {} : { finale }),
  };
  return evidence;
}

// VS65-39: the campaign's end. Level 12's result is the final one (target
// $FF): FIRE on its VICTORY summary reaches campaign_finale
// (src/hybrid/campaign.s), which ranks the run once. A placed score opens
// GAME OVER (the menu data read), FIRE there opens TOP SCORES with the score's
// first letter on A, FIRE confirms each of the three letters (the bot's FIRE:
// "AAA") and FIRE returns to the main menu (the menu data read again); an
// unranked score goes to the menu through quit_gameplay_to_menu. The observer
// closes the summary's record at campaign_finale and the "finale" record on
// the menu's first frontend frame, where an endAtSummary replay ends. A
// session that brings no menu run (a replay other than campaign-win) keeps
// the old outcome.
function finaleClauses(session, records, end, summaryLastRead) {
  const menuRun = session.menuDataRun;
  if (menuRun === undefined) return undefined;
  const finale = records.find((record) => record.kind === "finale");
  invariant(finale !== undefined && finale.failed === 0 && finale.entry === end.accept,
    `${session.id}: the VICTORY summary did not hand over to the campaign's finale ` +
      `(summary closed ${end.accept}, finale ${JSON.stringify(finale && { entry: finale.entry, failed: finale.failed })})`);
  invariant(end.ready >= summaryLastRead,
    `${session.id} VICTORY summary: ready ${end.ready} before its last read ${summaryLastRead}`);
  const ranked = finale.cursor === 4;
  invariant(finale.cursor === 3 || ranked,
    `${session.id} finale: campaign_rank_entry left the cursor at ${finale.cursor}`);
  const writes = finale.frames.filter(([command]) => command !== 0x52);
  const reads = finale.frames.map(([, sector]) => sector);
  const menuSectors = Array.from({ length: menuRun.sectors }, (_, index) => menuRun.startSector + index);
  const runs = ranked ? 2 : 1;
  invariant(writes.length === 0 &&
    JSON.stringify(reads) === JSON.stringify(Array.from({ length: runs }, () => menuSectors).flat()),
  `${session.id} finale: expected ${runs} menu-data read(s) of sectors ${menuRun.startSector}-` +
    `${menuRun.startSector + menuRun.sectors - 1} and no write; the wire carried ${JSON.stringify(finale.frames)}`);
  invariant(finale.menu > finale.entry && finale.game_state === 1 && finale.close >= finale.menu,
    `${session.id} finale: the main menu was not reached (menu ${finale.menu}, state ${finale.game_state})`);
  const hex = (text, index) => Number.parseInt(text.slice(index * 2, index * 2 + 2), 16);
  const bcd = (value) => value.toString(16).padStart(5, "0");
  const score = bcd(finale.score);
  const evidence = { entry: finale.entry, close: finale.close, ranked, game_over: null, top_scores: null,
    menu: finale.menu, menu_data_runs: runs, writes: writes.length, summary_last_read: summaryLastRead,
    score };
  if (!ranked) {
    invariant(finale.game_over === -1 && finale.top_scores === -1,
      `${session.id} finale: an unranked score opened GAME OVER (${finale.game_over}) or TOP SCORES (${finale.top_scores})`);
    return evidence;
  }
  const cell = finale.cell;
  const tableScore = bcd(hex(finale.table, cell) | (hex(finale.table, 10 + cell) << 8) |
    (hex(finale.table, 20 + cell) << 16));
  const letter = (code) => (code === 0 ? " " : String.fromCharCode(code - 11 + 65));
  const name = [0, 10, 20].map((offset) => letter(hex(finale.names, offset + cell))).join("");
  invariant(cell >= 0 && cell < 10 && finale.entry <= finale.game_over &&
    finale.game_over <= finale.top_scores && finale.top_scores <= finale.menu &&
    tableScore === score && name === "AAA",
  `${session.id} finale: placed at row ${cell + 1}, GAME OVER ${finale.game_over}, TOP SCORES ` +
    `${finale.top_scores}, menu ${finale.menu}; the row holds ${tableScore} "${name}", the run scored ${score}`);
  return { ...evidence, game_over: finale.game_over, top_scores: finale.top_scores,
    rank: cell + 1, name, table_score: tableScore };
}

// Owner review of M5a-S2 (2026-10-03): START GAME keeps the old loader's top
// line, and a session's first START GAME shows it alone - same row, column,
// luminance - on the interim screen while the summary module loads.
const START_TOP_LINE = " ".repeat(9) + "ENGAGING ENEMY SECTOR" + " ".repeat(10);

function interimScreenText(record) {
  return Array.from({ length: 24 }, (_, row) => summaryRowText(record.entry_screen, row).trim())
    .map((text, row) => (text ? `${row}:"${text}"` : "")).filter(Boolean).join(" ") +
    ` dlist $${record.entry_dlist.toString(16)} dma $${record.entry_dma.toString(16)} ` +
    `colpf1 $${record.entry_colpf1.toString(16)}`;
}

function interimScreenHolds(record, { first = false } = {}) {
  if (record.entry_dma === 0) return !first;      // a later START GAME: the display is off
  return record.entry_dlist >= frontendTextDisplayList &&
    record.entry_dlist < frontendTextDisplayList + 32 && (record.entry_dma & 0x20) !== 0 &&
    summaryRowText(record.entry_screen, 0) === START_TOP_LINE &&
    Array.from({ length: 23 }, (_, row) => summaryRowText(record.entry_screen, row + 1))
      .every((text) => text.trim() === "") &&
    (record.entry_colpf1 & 0x0f) === 0x0c && record.entry_colpf2 === 0 &&
    record.entry_colbk === 0 && record.entry_chbase === 0x48;
}

function readSummaryRecords(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split(/\r?\n/).filter(Boolean).map((line) => JSON.parse(line));
}

// Frontend screen codes back to text: 0 space, 1-10 digits, 11-36 letters,
// then the punctuation main.s maps; the art's per-cent sign is code 95.
function summaryRowText(hex, row) {
  let text = "";
  for (let column = 0; column < 40; column += 1) {
    const code = Number.parseInt(hex.slice((row * 40 + column) * 2, (row * 40 + column) * 2 + 2), 16) & 0x7f;
    if (code === 0) text += " ";
    else if (code <= 10) text += String.fromCharCode(47 + code);
    else if (code <= 36) text += String.fromCharCode(54 + code);
    else text += { 37: "-", 38: ".", 39: "/", 40: ":", 41: "?", 95: "%" }[code] ?? "#";
  }
  return text;
}

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: options.cwd ?? rootDirectory,
    env: options.env ?? process.env,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.status !== 0) {
    throw new Error([
      `${command} ${args.join(" ")} failed with status ${result.status}`,
      result.stdout,
      result.stderr,
    ].filter(Boolean).join("\n"));
  }
  return result;
}

function prepareAtari800(sourceDirectory) {
  const configurePath = path.join(sourceDirectory, "configure");
  const cpuPath = path.join(sourceDirectory, "src", "cpu.c");
  const destinationHeader = path.join(sourceDirectory, "src", "voidstrike65_trace.h");
  invariant(fs.existsSync(cpuPath), `Atari800 cpu.c is missing: ${cpuPath}`);
  const configureText = fs.readFileSync(path.join(sourceDirectory, "configure.ac"), "utf8");
  invariant(configureText.includes(`AC_INIT(Atari800, ${EXPECTED_ATARI800_VERSION},`),
    `Expected Atari800 ${EXPECTED_ATARI800_VERSION} source`);

  fs.copyFileSync(headerPath, destinationHeader);
  fs.copyFileSync(path.join(scriptDirectory,"atari800-l2-lifetime.h"),path.join(sourceDirectory,"src/voidstrike65_l2.h"));
  fs.copyFileSync(path.join(scriptDirectory,"atari800-l2-exits.h"),path.join(sourceDirectory,"src/voidstrike65_l2_exits.h"));
  let cpuText = fs.readFileSync(cpuPath, "utf8");
  cpuText = cpuText.replace(/^#include "darkfighter_trace\.h"\r?\n/gm, "");
  if (!cpuText.includes('#include "voidstrike65_trace.h"')) {
    const includeAnchor = "#endif /* ASAP */\n";
    invariant(cpuText.includes(includeAnchor), "Atari800 cpu.c include anchor changed");
    cpuText = cpuText.replace(includeAnchor,
      `${includeAnchor}\n#include "voidstrike65_trace.h"\n`);
  }
  if (!cpuText.includes("/* L2 actual CPU reads */")) {
    cpuText=cpuText.replace('#include "voidstrike65_trace.h"', `#include "voidstrike65_trace.h"
/* L2 actual CPU reads */
#undef MEMORY_dGetByte
#undef MEMORY_GetByte
#undef MEMORY_dGetWord
#undef MEMORY_dGetWordAligned
#define MEMORY_dGetByte(a) dfl2_get_direct(a)
#define MEMORY_GetByte(a) dfl2_get_byte(a)
#define MEMORY_dGetWord(a) dfl2_get_word(a)
#define MEMORY_dGetWordAligned(a) dfl2_get_aligned(a)
`);
  }
  if (cpuText.includes("DFTrace_Observe(GET_PC());"))
    cpuText = cpuText.replace("DFTrace_Observe(GET_PC());",
      "DFTrace_Observe(GET_PC(), A, X, Y, S);");
  if (cpuText.includes("DFTrace_Observe(GET_PC(), X);"))
    cpuText = cpuText.replace("DFTrace_Observe(GET_PC(), X);",
      "DFTrace_Observe(GET_PC(), A, X, Y, S);");
  if (cpuText.includes("DFTrace_Observe(GET_PC(), X, Y);"))
    cpuText = cpuText.replace("DFTrace_Observe(GET_PC(), X, Y);",
      "DFTrace_Observe(GET_PC(), A, X, Y, S);");
  if (!cpuText.includes("DFTrace_Observe(GET_PC(), A, X, Y, S);")) {
    const executeAnchor = "\t\tCPU_delayed_nmi = 0;\n";
    invariant(cpuText.includes(executeAnchor), "Atari800 CPU execution anchor changed");
    cpuText = cpuText.replace(executeAnchor,
      `${executeAnchor}\t\tDFTrace_Observe(GET_PC(), A, X, Y, S);\n`);
  }
  // PC_PTR bypasses MEMORY_dGetByte: cover opcode AND operand fetches too.
  cpuText=cpuText.replace('#define GET_CODE_BYTE()     (*PC++)',
    '#define GET_CODE_BYTE()     dfl2_get_direct((unsigned)(PC++ - MEMORY_mem))');
  cpuText=cpuText.replace('#define PEEK_CODE_BYTE()    (*PC)',
    '#define PEEK_CODE_BYTE()    dfl2_get_direct((unsigned)(PC - MEMORY_mem))');
  cpuText=cpuText.replace('#define PEEK_CODE_WORD()    (*(const UWORD *) PC)',
    '#define PEEK_CODE_WORD()    dfl2_get_word((unsigned)(PC - MEMORY_mem))');
  cpuText=cpuText.replace('#define PEEK_CODE_WORD()    (*PC + (PC[1] << 8))',
    '#define PEEK_CODE_WORD()    dfl2_get_word((unsigned)(PC - MEMORY_mem))');
  fs.writeFileSync(cpuPath, cpuText);
  // The boot smoke's RESET session: the observer raises a flag, and the frame
  // loop turns it into the emulator's own warm-start key before its key switch.
  const atariPath = path.join(sourceDirectory, "src", "atari.c");
  let atariText = fs.readFileSync(atariPath, "utf8");
  if (!atariText.includes("voidstrike65_warmstart_request")) {
    const keyAnchor = "\tswitch (INPUT_key_code) {\n\tcase AKEY_COLDSTART:";
    invariant(atariText.includes(keyAnchor), "Atari800 atari.c key switch anchor changed");
    atariText = atariText.replace(keyAnchor, "\t{ extern int voidstrike65_warmstart_request;\n" +
      "\t\tif (voidstrike65_warmstart_request) { voidstrike65_warmstart_request = 0; " +
      "INPUT_key_code = AKEY_WARMSTART; } }\n" + keyAnchor);
    fs.writeFileSync(atariPath, atariText);
  }

  if (!fs.existsSync(path.join(sourceDirectory, "Makefile"))) {
    invariant(fs.existsSync(configurePath), `Atari800 configure is missing: ${configurePath}`);
    run(configurePath, ["--disable-sdltest", "--disable-riodevice"], { cwd: sourceDirectory });
  }
  run("make", ["-j4"], { cwd: sourceDirectory });
}

// M5b-S4b.4 (decision 8): region 1's emitter's lens, its centre colour clock
// in the band (x * 4 + width * 2), for the laser-contact policy.
// feat/boss-r1-twin-lasers: the session names the emitter (region 1 has two).
function emitterLensClock(name) {
  const region = compileBossRegion(loadBossRegionDraft(bossRegionDirectory(rootDirectory, 1)));
  const emitter = region.modules.find((module) => module.kind === "emitter" && module.name === name);
  invariant(emitter !== undefined, `region 1 has no emitter named ${name}`);
  return emitter.x * 4 + emitter.width * 2;
}

// M5b-S4b.5 (owner decision 4, 2026-10-07): slot E's ways out of the boss
// sector, each taken 300 frames into the fight by the trace's boss-path driver.
// The global clause above holds them to no reader of the maps before the next
// rebuild; here, each path was taken and - leaving the boss sector - the maps
// were rebuilt and the next game drew capital rows from them.
function slotEPathClauses(session, rows) {
  const taken = rows.findIndex((row) => row.boss_path_stage === 9);
  invariant(taken >= 0, `${session.id}: the ${session.bossPath} path was never taken in the boss sector`);
  invariant(rows.slice(0, taken).some((row) => row.boss_state > 0),
    `${session.id}: the ${session.bossPath} path was taken outside the boss sector`);
  const rebuilds = rows.reduce((sum, row) => sum + row.hull_map_rebuilds_after_boss, 0) +
    (session.setAsideHull?.hull_map_rebuilds_after_boss ?? 0);
  if (session.bossPath === "pause") {
    invariant(rebuilds === 0, `${session.id}: the maps were rebuilt during a pause in the boss sector`);
    invariant(rows.slice(taken).some((row) => row.boss_state > 0),
      `${session.id}: the fight did not resume after the pause`);
    return;
  }
  invariant(rebuilds === 1, `${session.id}: ${rebuilds} rebuilds after the boss (expected the next game's one)`);
  const rebuiltAt = rows.findIndex((row) => row.hull_map_rebuilds_after_boss > 0);
  const rebuilt = rebuiltAt >= 0 ? rebuiltAt : rows.findIndex((row) => row.frame > session.resetTransition?.frame);
  invariant(rebuilt >= 0 && rows.slice(rebuilt).reduce((sum, row) => sum + row.hull_map_draws, 0) > 0,
    `${session.id}: the next game drew no capital row (the rebuilt maps were never read)`);
}

// feat/boss-escort-flow (owner answer 6, 2026-10-10): the left-edge guard. The
// window is the first `windowFrames` active-gameplay frames from the boss's
// engagement; the subject is the window's frames with the fighter at the edge
// (x <= session.edgeGuard.x + 6), which must cover it. In it: at least one
// escort admitted - a Light slot going live with the Interceptor's record
// (24) - and at least one hit on the player (a shot or a contact).
const INTERCEPTOR_RECORD = 24;
// feat/boss-art (docs/plans/boss-art.md; the owner's variant B, decision AV):
// the row palette's switch DLIs. In a session that reached the boss, every
// host frame whose band DLI ran its phase 0 and its phase 1 (ANTIC drew the
// band to its end: the pause's entry turns DMA off mid-frame, after phase 0 -
// MEASURED on slot-e-pause-2, one such frame, counted apart as cut) saw
// exactly its region's switches
// (the regions' counts differ - 2, 3, 0, 1 - so the count names the region,
// and a region route must show its own), each landing on the first line of
// its row (line 24 + 8 x row: the band's rows start at line 24) by cycle
// ROW_SWITCH_LANDING_MAX_CYCLE - MEASURED in Phase A on all four routes:
// stores done by then show the row's colours from its first line's leftmost
// pixel. The band's three DLIs at boss_dli are decision 9's (the integrity
// clause); the switch DLIs are the handler's own.
const ROW_SWITCH_LANDING_MAX_CYCLE = 14;
function rowSwitchClause(session, last, manifest, entry) {
  const regions = manifest.boss?.regions ?? [];
  if (regions.length === 0) return;
  invariant(last?.row_switch_frames !== undefined,
    `${session.id}: level ${entry.level} has no boss-band observation`);
  invariant(last.row_switch_frames > 0, `${session.id}: no band frame of the boss ran its DLI's phase 0`);
  invariant(last.row_switch_min === last.row_switch_max,
    `${session.id}: band frames saw ${last.row_switch_min} to ${last.row_switch_max} row switches (one count a region)`);
  const expectedMask = (switches) => switches.reduce((mask, row) => mask | (1 << ((24 + 8 * row) >> 3)), 0);
  const matches = regions.map((region, index) => ({ index, switches: region.rowSwitches ?? [] }))
    .filter(({ switches }) => switches.length === last.row_switch_max);
  invariant(matches.length === 1,
    `${session.id}: ${last.row_switch_max} row switches a frame is no region's (${regions.map((r) => (r.rowSwitches ?? []).length)})`);
  const [{ index, switches }] = matches;
  const expectedRegion = manifest.campaign.levels.find(({ id }) => id === entry.level)?.bossRun;
  invariant(index + 1 === expectedRegion &&
    (session.bossRegion === undefined || index + 1 === session.bossRegion),
    `${session.id}: level ${entry.level} expected boss region ${expectedRegion}, saw ${index + 1}`);
  invariant(last.row_switch_rows === expectedMask(switches),
    `${session.id}: the switches landed on 8-line rows ${last.row_switch_rows.toString(2)}, region ${index + 1}'s are ` +
    `${expectedMask(switches).toString(2)} (rows ${switches.join(", ")})`);
  invariant(last.row_switch_line_bits === (switches.length === 0 ? 0 : 1),
    `${session.id}: a switch landed on a row's line other than its first (lines ${last.row_switch_line_bits.toString(2)})`);
  invariant(last.row_switch_max_cycle <= ROW_SWITCH_LANDING_MAX_CYCLE,
    `${session.id}: a switch's stores were done at cycle ${last.row_switch_max_cycle} (bound <= ${ROW_SWITCH_LANDING_MAX_CYCLE})`);
  return { region: index + 1, level: entry.level, switches, frames: last.row_switch_frames,
    cut_frames: last.row_switch_cut_frames, landing_max_cycle: last.row_switch_max_cycle };
}

function bossEdgeGuardClause(session, rows) {
  const { x, windowFrames } = session.edgeGuard;
  const engaged = rows.find((row) => row.boss_state === 1 && row.boss_entry !== 1);
  invariant(engaged !== undefined, `${session.id}: the boss was never engaged (subject empty)`);
  const window = rows.filter((row) => row.frame >= engaged.frame &&
    row.active_gameplay_frame - engaged.active_gameplay_frame < windowFrames);
  const last = window.at(-1);
  invariant(last.active_gameplay_frame - engaged.active_gameplay_frame === windowFrames - 1,
    `${session.id}: the replay ends ${last.active_gameplay_frame - engaged.active_gameplay_frame + 1} frames into ` +
    `the fight, before the ${windowFrames}-frame window`);
  const parked = window.filter((row) => row.player_x <= x + 6).length;
  invariant(parked >= windowFrames / 2,
    `${session.id}: the fighter was at the edge on ${parked} of ${window.length} frames (subject too small)`);
  const escorts = [];
  for (let i = 1; i < window.length; i += 1) {
    for (let k = 0; k < LIGHT_TRACE_SLOTS; k += 1) {
      const before = window[i - 1][`light_state${k}`];
      const now = window[i][`light_state${k}`];
      if (before === 0 && LIGHT_LIVE_STATES.has(now)) {
        escorts.push({ frame: window[i].frame, archetype: window[i][`light_archetype${k}`] });
      }
    }
  }
  const hits = window.filter((row) => row.player_damage_applied).length;
  session.edgeGuardRecord = {
    clause: `parked at HPOS ${x}, firing, MEDIUM: at least one Interceptor escort and one hit on the player ` +
      `in the first ${windowFrames} frames of the fight`,
    engaged_frame: engaged.frame,
    window_frames: window.length,
    parked_frames: parked,
    escorts: escorts.length,
    first_escort_frame: escorts[0]?.frame ?? null,
    escort_archetypes: [...new Set(escorts.map((escort) => escort.archetype))],
    hits,
    passed: false,
  };
  console.log(`${session.id}: engaged at ${engaged.frame}; ${parked}/${window.length} frames at the edge; ` +
    `${escorts.length} escorts (first ${escorts[0]?.frame ?? "-"}); ${hits} hits`);
  invariant(escorts.every((escort) => escort.archetype === INTERCEPTOR_RECORD),
    `${session.id}: an escort that is not the Interceptor (records ${session.edgeGuardRecord.escort_archetypes})`);
  invariant(escorts.length >= 1, `${session.id}: no escort reached the left edge in ${windowFrames} frames of the fight`);
  invariant(hits >= 1, `${session.id}: the player parked at the left edge took no hit in ${windowFrames} frames`);
  session.edgeGuardRecord.passed = true;
}

// The frames a set of replays measures: every emitted frame but a boss entry,
// which parseCsv sets aside (M5b-S4b.4: W1 brings the boss inside replays that
// never reached it before).
// Class (b), S4b.5: the maximum of a field over every replay's rows. A spread
// (Math.max(...rows)) overflows the call stack once the replays' rows pass
// ~125,000 (the three slot E replays took them there).
function maxOf(rows, pick) {
  return rows.reduce((maximum, row) => Math.max(maximum, pick(row)), -Infinity);
}

function measuredFrames(sessions) {
  return sessions.reduce((sum, session) => sum + session.frames - session.bossEntries.length -
    (session.resetTransition === undefined ? 0 : 1), 0);
}

// S5-1: a PC's routine - the nearest global label at or below it over every
// link (the closest wins; a tie goes to the earlier link); the OS ROM above
// $C000. Slot A's addresses are main's capital code or the boss overlay by
// phase, so a name there is the closer label's, not proof of the phase.
function labelResolver(links) {
  const all = links.flatMap(([link, map]) => [...map]
    .filter(([name]) => !name.startsWith("__") && !name.startsWith("@") && !/^LOCAL_MACRO_SYMBOL/.test(name))
    .map(([name, address]) => [link, name, address]));
  return (pc) => {
    if (pc >= 0xc000 && !(pc >= 0xd000 && pc < 0xd800)) return "OS ROM";
    let best = null;
    for (const [link, name, address] of all) {
      if (address <= pc && (best === null || pc - address < pc - best[2])) best = [link, name, address];
    }
    return best === null || pc - best[2] >= 0x400 ? `$${pc.toString(16)}`
      : `${best[0]}:${best[1]}${pc === best[2] ? "" : `+${pc - best[2]}`}`;
  };
}

// S5-1 (owner decision Q8): the HUD row's writers by routine, over the run.
function hudRowWriterInventory(watches, nameOf) {
  const writers = new Map();
  for (const watch of watches) {
    for (const writer of watch.hud_row?.writers ?? []) {
      const name = nameOf(writer.pc);
      const entry = writers.get(name) ?? { routine: name, pcs: new Set(), sessions: new Set(), count: 0 };
      entry.pcs.add(`$${writer.pc.toString(16)}`);
      entry.sessions.add(watch.session);
      entry.count += writer.count;
      writers.set(name, entry);
    }
  }
  return {
    note: "every writer of $4000-$4027 in every phase (frontend, summary and reader screens share the row's RAM)",
    sessions: watches.length,
    writers: [...writers.values()].map(({ routine, pcs, sessions, count }) =>
      ({ routine, pcs: [...pcs], sessions: sessions.size, count })).sort((a, b) => b.count - a.count),
  };
}

// The HUD cells that differ across the boss entry (S5-1), minus two set-asides:
// the lance meter's T on its blank cell (M6 stage 1b), and - VS65-126, the
// VS65-42 artefact scripts/measure-boss-curve.mjs already sets aside - the
// lives digit (cell HUD_LIFE_DIGIT_OFFSET = 1, src/main.s) of a session that
// holds lives: the host hold writes the count back to RAM without a redraw, so
// after a life capsule the HUD keeps the raised count until the install
// redraws it from RAM. Only that change: cell 1 from the raised count to the
// entry's count, under a hold, with a capsule top-up before the entry.
// VS65-246 (critic VS65-240/244 G3): the install also draws the meter's four
// cells, hollow (`meter` = manifest boss.lance.hudMeter: { cells, hollow });
// blank before, the hollow code after is the install's, not a change.
export function bossEntryHudCells(bossEntry, holdsLives, lanceLabel, meter = null) {
  const { hud_before: before, hud_after: after } = bossEntry;
  const at = (hud, cell) => hud.slice(cell * 2, cell * 2 + 2);
  const digit = (hud) => Number.parseInt(at(hud, 1), 16) - 0x10; // CH_ZERO
  const livesHoldArtifact = holdsLives && bossEntry.lives_raised > 0 &&
    digit(before) === bossEntry.lives_raised && digit(after) === bossEntry.lives &&
    bossEntry.lives < bossEntry.lives_raised; // the hold only ever lowers the count
  return [...Array(40).keys()].filter((cell) => at(before, cell) !== at(after, cell) &&
    !(cell === lanceLabel && at(before, cell) === "00") && !(cell === 1 && livesHoldArtifact) &&
    !(meter?.cells?.includes(cell) && at(before, cell) === "00" &&
      Number.parseInt(at(after, cell), 16) === meter.hollow));
}

const BOSS_ENTRY_SHIP_DMACTL = 0x18; // VS65-251: src/main.s, players (single line), no list
export function bossEntryBlackFrames(raw, entry) {
  let armed = null;
  let observation = null;
  const fail = (violation) => ({ armed, observation, violation });
  if (!raw?.trim()) return fail("missing DFTITLE observation");
  let records;
  try {
    records = raw.trim().split(/\r?\n/).map((line) => JSON.parse(line));
  } catch {
    return fail("malformed DFTITLE JSONL");
  }
  if (records[0]?.event !== "armed" || records[0].armed !== true) {
    armed = false;
    return fail("DFTITLE observer was not armed");
  }
  armed = true;
  if (records.length === 1) return fail("missing DFTITLE display-on observation");
  if (records.length !== 2 || records[1]?.event !== "display_on")
    return fail("expected exactly one DFTITLE display-on observation");
  observation = records[1];
  const { from_host: from, to_host: to, host_frames: interval,
    a, dmactl_before: before, dmactl: after, dlist, colbk } = observation;
  if (![from, to, interval, a, before, after, dlist, colbk].every(Number.isInteger) ||
      from < 0 || to < from || interval !== to - from)
    return fail("malformed DFTITLE display-on observation");
  if (from < entry.start_host_frame || to > entry.next_start_host_frame)
    return fail("DFTITLE observation is outside the boss-entry transition");
  // VS65-251 (critic VS65-248 G1): the black keeps the white ship - player
  // DMA alone, no list, no playfield (src/main.s BOSS_ENTRY_SHIP_DMACTL).
  if (before !== BOSS_ENTRY_SHIP_DMACTL) {
    return fail(`DMACTL was ${before} before the banner store; expected ${BOSS_ENTRY_SHIP_DMACTL} (the ship's DMA alone)`);
  }
  if (after !== BANNER_DMACTL)
    return fail(`DMACTL was ${after} after the banner store; expected ${BANNER_DMACTL}`);
  if (a !== BANNER_DMACTL) return fail(`the banner store's accumulator was ${a}; expected ${BANNER_DMACTL}`);
  if (dlist !== BANNER_DL) return fail(`the display list was ${dlist}; expected the banner's ${BANNER_DL}`);
  if (colbk !== 0) return fail(`the banner background was ${colbk}; expected black`);
  return { armed, observation, violation: null };
}

function parseCsv(csvText, sessionDefinition) {
  const lines = csvText.trim().split(/\r?\n/);
  // A focused handoff capture may end after an exact number of boss frames.
  // Keep exact record-count validation; its endpoint is the recorded entry.
  if(sessionDefinition.endAtBossFrames) {
    const column=lines[0].split(",").indexOf("boss_entry");
    const entry=lines.slice(1).findIndex(line=>line.split(",")[column]==="1");
    invariant(entry>=0,"focused boss endpoint has no entry subject");
    invariant(entry+sessionDefinition.endAtBossFrames<=sessionDefinition.frames,"boss endpoint exceeds capture capacity");
    sessionDefinition.frames=entry+sessionDefinition.endAtBossFrames;
  }
  invariant(sessionDefinition.activeFrames > 0
    ? lines.length > 1 && lines.length <= sessionDefinition.activeFrames + 257 &&
      Number(lines.at(-1).split(",")[lines[0].split(",").indexOf("active_gameplay_frame")]) ===
        sessionDefinition.activeFrames
    : sessionDefinition.endAtSummary
    ? lines.length > 1 && lines.length <= sessionDefinition.frames + 1
    : lines.length === sessionDefinition.frames + 1,
    `${sessionDefinition.id} emitted ${lines.length - 1}/${sessionDefinition.frames} frames`);
  const headers = lines[0].split(",");
  const rows = lines.slice(1).map((line) => {
    const values = line.split(",");
    invariant(values.length === headers.length,
      `${sessionDefinition.id} emitted a malformed CSV row`);
    const row = { trace_kind: sessionDefinition.kind };
    for (let index = 0; index < headers.length; index += 1) {
      const name = headers[index];
      row[name] = numericCsvFields.has(name) ? Number(values[index]) : values[index];
    }
    // Decode PC counters in the image that owns the address. Older raw
    // observers counted the same PC in the other overlay; the routine did not
    // exist there. This matches the live observer's image-qualified hooks.
    if (row.boss_state === 0) row.laser_damage_calls = 0;
    else { row.capital_collision_calls = 0; row.capital_player_damage_calls = 0; }
    return row;
  });
  // Every boss read is a transition with its own HUD and timing evidence.
  // Keep the first entry for scenarios whose subject is the first fight.
  const entries = rows.filter((row) => row.boss_entry === 1);
  sessionDefinition.bossEntries = entries.map((entry, index) => {
    const previous = entries[index - 1];
    invariant(previous === undefined || entry.boss_entry_generation > previous.boss_entry_generation,
      `${sessionDefinition.id} entered a second boss before starting the next level or game`);
    const previousFrame = previous?.frame ?? -1;
    const raised = rows.filter((row) => row.frame > previousFrame && row.frame < entry.frame &&
      row.player_lives_after > row.player_lives);
    return {
      frame: entry.frame,
      level: entry.boss_entry_level,
      generation: entry.boss_entry_generation,
      start_host_frame: entry.start_host_frame,
      next_start_host_frame: entry.next_start_host_frame,
      host_frames: entry.next_start_host_frame - entry.start_host_frame,
      wall_cycles: entry.wall_cycles,
      active_gameplay_frame: entry.active_gameplay_frame,
      entity_active_mask: entry.entity_active_mask,
      entity_x: entry.entity_x,
      entity_y: entry.entity_y,
      hud_before: entry.hud_entry_before ?? "",
      hud_after: entry.hud_entry_after ?? "",
      lives: entry.player_lives,
      lives_raised: Math.max(0, maxOf(raised, (row) => row.player_lives_after)),
    };
  });
  [sessionDefinition.bossEntry] = sessionDefinition.bossEntries;
  // M5b-S4b.5 (slot E's ways out): the frame that spans a RESET's reboot -
  // boot, loader, menu - is, like the boss entry, a transition, not a measured
  // frame: set aside, at most once, recorded. The request lands in the frame
  // the driver first records as taken or in the one before it (whether it came
  // before or after that frame began); the reboot's is the one of the two that
  // missed host frames.
  let resetRow = null;
  if (sessionDefinition.bossPath === "reset") {
    const taken = rows.findIndex((row) => row.boss_path_stage === 9);
    const candidates = [rows[taken - 1], rows[taken]].filter((row) => row !== undefined && row.missed_frames > 0);
    invariant(taken > 0 && candidates.length === 1,
      `${sessionDefinition.id}: the RESET's reboot frame is not one frame next to the request`);
    [resetRow] = candidates;
    sessionDefinition.resetTransition = {
      frame: resetRow.frame,
      host_frames: resetRow.next_start_host_frame - resetRow.start_host_frame,
    };
  }
  // The hull-map counters of the frames set aside still count (slot E's
  // contract): the boss head runs inside the entry's frame, and a reboot's frame
  // can hold the next game's rebuild.
  const setAside = rows.filter((row) => row.boss_entry === 1 || row === resetRow);
  sessionDefinition.setAsideHull = Object.fromEntries(["hull_map_draws", "hull_map_stale_draws",
    "hull_map_dirty_reads", "hull_map_rebuilds_after_boss"].map((field) =>
    [field, setAside.reduce((sum, row) => sum + row[field], 0)]));
  return rows.filter((row) => row.boss_entry !== 1 && row !== resetRow);
}

// ---------------------------------------------------------------------------
// Hull-transient ownership model
//
// FOUR writers own a tracked muzzle's cell, or put a muzzle or launch-flash code
// into the divider row or the playfield ring:
//
//   1. the tracked-muzzle overlay, at MUZZLE_SCREEN_LO/HI[0..1] - claimed by
//      track_top_muzzles, moved by advance_tracked_muzzles, republished by
//      redraw_tracked_muzzles and backed out by restore_active_muzzles;
//   2. a broadside occluding one of those same cells - the broadsideOccludesMuzzle
//      term at the capital-muzzle assertion site;
//   3. the BROADSIDE launch flash, at BROAD_ROW_LO/HI[slot] plus that slot's turret
//      muzzle column - written by render_launch_flashes and backed out by
//      restore_launch_flash_cell (src/main.s), for exactly the frames on which
//      that slot's BROAD_FLASH_TIMER is non-zero;
//   4. a live fighter projectile standing on one of the tracked muzzle cells -
//      render_fighter_projectile_overlays @draw_top ($92D6, src/main.s:4396-4397)
//      is the last writer of any cell its PairShot occupies, the tracked muzzle's
//      included. The slot saves the covered cell into FIGHTER_PROJECTILE_BACKUP_TOP
//      (src/main.s:4376-4381) before it draws and erase_fighter_projectile_restore
//      ($2B48, src/main.s:3798-3799) returns it when the shot leaves, so the muzzle
//      glyph is occluded for those frames, not lost. Exactly the shape of writer 2,
//      which the model already credits for a broadside hull covering the same cell.
//      See 9.6 in the diagnostics note.
//   5. a live break-up cell from the generic collisionless effect pool standing
//      on one of those same cells - render_transient_effect_overlays is the last
//      writer of any cell it occupies, the tracked muzzle's included. The slot
//      saves the covered cell into EFFECT_BACKING0 before it draws and the
//      erase returns it when the cell expires, so the muzzle glyph is occluded
//      for those frames, not lost. Exactly the shape of writers 2 and 4.
//      ADDED 2026-09-22: the model did not need it while the only thing that
//      filled that pool was a debris break-up, which this replay set never put
//      on a tracked muzzle. The Heavy break-up (plan-4.6-placement.md §7.4
//      variant 2) puts a five-cell cluster wherever a Heavy dies, which in a
//      capital sector can be exactly there.
//
// Writer 3 was invisible to the model until now. dftrace_snapshot_muzzles
// (scripts/atari800-wall-trace.h) attributes every hull-transient code it finds to
// MUZZLE_SCREEN_LO/HI alone, but the flash addresses its cell through
// BROAD_ROW_LO/HI - an independent pointer that coincides with the tracked record
// only at broadside admission and diverges afterwards. So a correct, live flash
// counted as an orphan. See BLOCKED_MUZZLE_ORPHAN_TRANSIENT in
// docs/diagnostics/runtime-wall-trace-report-regeneration-blocked.md 8.6.
//
// The term below NARROWS the model. It exonerates ONE cell, at ONE address,
// carrying ONE code, on a frame with exactly one orphan. All of these remain
// errors:
//   - a flash code at any address no slot's live flash owns (no slot matches);
//   - a flash code at an owned address once that slot's timer has expired
//     (broad{N}_flash === 0, so that slot owns nothing at all);
//   - a muzzle code anywhere but the tracked pointers - the emulator only ever
//     reports $45/$D0 there, which never equals the side's flash code. That is the
//     52-frame defect fixed in restore_launch_flash_cell, and this term cannot
//     forgive it.
// The emulator reports only the FIRST orphan cell of a frame, so a frame carrying
// more than one orphan is never exonerated - the model cannot see the others.
const MUZZLE_COLUMN_BY_TURRET = new Map([[0, 8], [1, 31]]);
const LAUNCH_FLASH_CODE_BY_TURRET = new Map([[0, 0x51], [1, 0xd2]]);

function liveLaunchFlashOwnsIllegalCell(row) {
  if (row.muzzle_illegal_cells !== 1) return false;
  return [0, 1, 2].some((slot) => {
    if (row[`broad${slot}_flash`] === 0) return false;
    const turret = row[`broad${slot}_turret`];
    const column = MUZZLE_COLUMN_BY_TURRET.get(turret);
    return column !== undefined &&
      row[`broad${slot}_pointer`] + column === row.muzzle_illegal_address &&
      row.muzzle_illegal_code === LAUNCH_FLASH_CODE_BY_TURRET.get(turret);
  });
}

// Orphan cells that no writer in the model owns.
const unownedHullTransientCells = (row) =>
  liveLaunchFlashOwnsIllegalCell(row) ? 0 : row.muzzle_illegal_cells;

// muzzle_code_cells counts every hull-transient cell on screen, the live flash
// included, so the legality sum has to account for writer 3 as well.
const legalLaunchFlashCells = (row) => liveLaunchFlashOwnsIllegalCell(row) ? 1 : 0;

function decodeEvents(bits) {
  return [
    [1 << 0, "world-copy"],
    [1 << 1, "far-erase"],
    [1 << 2, "hull-copy"],
    [1 << 3, "broadside-update"],
    [1 << 4, "fighter-explosion-render"],
    [1 << 5, "capital-explosion-render"],
    [1 << 6, "music-tick"],
    [1 << 7, "debris-spawn"],
    [1 << 8, "debris-contact"],
    [1 << 9, "debris-despawn"],
    [1 << 10, "near-copy"],
    [1 << 11, "far-step"],
    [1 << 12, "debris-shot"],
    [1 << 13, "debris-destruction-spawn"],
    [1 << 14, "effect-erase"],
    [1 << 15, "effect-update"],
    [1 << 16, "effect-render"],
    [1 << 17, "interceptor-breakup-spawn"],
    [1 << 18, "pickup-qualified-kill"],
    [1 << 19, "pickup-collect"],
    [1 << 20, "director-world-row"],
    [1 << 21, "director-request"],
    [1 << 22, "director-event"],
  ].filter(([mask]) => (bits & mask) !== 0).map(([, name]) => name);
}

function frameState(row, includeCpuReference = false) {
  const cpuSession = row.session.replace(/^targeted-/, "");
  const cpuReference = cpuReferenceByFrame.get(`${cpuSession}:${row.frame}`);
  const raiderSlotCount = row.trace_kind === "two-pmg-raiders-native" ? 2 : 3;
  return {
    trace_kind: row.trace_kind,
    session: row.session,
    frame: row.frame,
    gameplay_frame: row.gameplay_frame,
    difficulty: row.difficulty,
    wall_cycles: row.wall_cycles,
    physical_headroom: PAL_FRAME_CYCLES - row.wall_cycles,
    start: {
      clock: row.start_clock,
      host_frame: row.start_host_frame,
      scanline: row.start_scanline,
      cycle: row.start_cycle,
    },
    end: {
      clock: row.end_clock,
      host_frame: row.end_host_frame,
      scanline: row.end_scanline,
      cycle: row.end_cycle,
    },
    next_start: {
      clock: row.next_start_clock,
      host_frame: row.next_start_host_frame,
    },
    host_vbi_boundaries: row.host_vbi_boundaries,
    extra_vbi_boundaries: row.extra_vbi_boundaries,
    missed_frames: row.missed_frames,
    dli_nmis: row.dli_nmis,
    dma_ctl: row.dma_ctl,
    nmi_en: row.nmi_en,
    state: {
      projectiles: row.projectiles,
      broadside: row.broadside,
      far_rendered: row.far_rendered,
      active_muzzles: row.active_muzzles,
      entity_active: row.entity_active,
      entity_x: row.entity_x,
      entity_y: row.entity_y,
      entity_vx_signed: row.entity_vx < 0x80 ? row.entity_vx : row.entity_vx - 0x100,
      entity_move_accumulator: row.entity_move_accumulator,
      entity_vertical_accumulator: row.entity_vertical_accumulator,
      entity_render_id: row.entity_render_id,
      entity_active_mask: row.entity_active_mask,
      weapon_pickup: {
        state: row.pickup_state,
        booster_state: row.pickup_booster_state,
        qualified_kill_counter: row.pickup_counter,
        x: row.pickup_x,
        y: row.pickup_y,
        timer: row.pickup_timer_lo | row.pickup_timer_hi << 8,
        timer_low: row.pickup_timer_lo,
        timer_high: row.pickup_timer_hi,
        plane_rows: row.pickup_plane_rows,
        plane_union: row.pickup_plane_union,
      },
      player_fighter_projectiles: row.player_fighter_projectiles,
      rapid_player_fighter_projectiles: row.rapid_projectiles,
      score_bcd: [row.score_top, row.score_hi, row.score_lo],
      effect_active_mask: row.effect_active_mask,
      effect_active_count: row.effect_active_count,
      effect_rendered_mask: row.effect_rendered_mask,
      live_heavy_formation: Boolean(row.live_heavy_formation),
      raider_formation: {
        guide_y: row.enemy_y,
        member_state: [row.enemy_member0_state, row.enemy_member1_state,
          row.enemy_member2_state].slice(0, raiderSlotCount),
        member_hp: [row.enemy_member0_hp, row.enemy_member1_hp,
          row.enemy_member2_hp].slice(0, raiderSlotCount),
        live_count: row.enemy_live_count,
        active_projectiles: row.enemy_projectiles,
      },
      fighter_explosion: Boolean(row.fighter_explosion),
      capital_explosion: Boolean(row.capital_explosion),
      music_active: Boolean(row.music_active),
      fire_sfx: Boolean(row.fire_sfx),
      hit_sfx: Boolean(row.hit_sfx),
      capital_sfx: Boolean(row.capital_sfx),
      sound_enabled: Boolean(row.sound_enabled),
      player_lifecycle: row.player_lifecycle,
      sector_state: row.sector_state,
    },
    events: decodeEvents(row.events),
    cpu_dma_off_reference: includeCpuReference && cpuReference ? {
      main_loop_cycles: cpuReference.mainLoopCpuCycles,
      active_cycles: cpuReference.activeCpuCycles,
      inclusive_procedure_cycles: cpuReference.procedureCycles,
      note: "Procedure values are inclusive and may be nested; they must not be summed.",
    } : null,
  };
}

function twoPmgFrameState(row) {
  return {
    ...frameState(row),
    two_pmg_raiders: [0, 1].map((slot) => ({
      slot,
      player: slot + 1,
      x: row[`enemy_x${slot}`],
      y: row[`enemy_y${slot}`],
      hpos: row[`enemy_hpos${slot + 1}`],
      nonzero_pmg_rows: row[`enemy_pmg_rows${slot + 1}`],
    })),
  };
}

function maximumRow(rows, selector) {
  return rows.reduce((maximum, row) =>
    maximum === undefined || selector(row) > selector(maximum) ? row : maximum, undefined);
}

const profileSegmentNames = [
  "entity_effect_erase", "projectile_erase_backing", "capsule_resident_render",
  "frame_visual_ticks", "player_input_lifecycle", "enemy_update",
  "fighter_projectile_update_collision", "player_enemy_collision",
  "broadside_update", "enemy_damage_resolution", "collision_return",
  "player_fighter_weapon_control", "interceptor_weapon_control", "world_ring_playfield",
  "player_hull_contact", "entity_effect_update", "explosion_effect_visuals",
  "broadside_render", "entity_effect_render", "sector_completion",
  "projectile_render_backing", "music_sound", "main_loop_tail",
];

function profileCostBreakdown(row) {
  const boundaries = [row.start_clock,
    ...traceProfileLabels.map((unused, index) => row[`profile_clock${index}`]),
    row.end_clock];
  invariant(boundaries.length === profileSegmentNames.length + 1 &&
    boundaries.every((clock, index) => Number.isInteger(clock) &&
      (index === 0 || clock >= boundaries[index - 1])),
  `Profile boundaries are incomplete for ${row.session}:${row.frame}`);
  const dlis = Array.from({ length: 2 }, (unused, index) => ({
    start: row[`profile_dli${index}_start`],
    end: row[`profile_dli${index}_end`],
    segment: row[`profile_dli${index}_segment`],
  })).filter(({ start, end }) => end > start);
  const overlap = (start, end) => dlis.reduce((sum, dli) =>
    sum + Math.max(0, Math.min(end, dli.end) - Math.max(start, dli.start)), 0);
  const cpu = (start, end) => end > start ? end - start - overlap(start, end) : 0;
  const segments = profileSegmentNames.map((name, index) => {
    const start = boundaries[index];
    const end = boundaries[index + 1];
    return {
      name,
      wall_cycles: end - start,
      dli_cycles: overlap(start, end),
      mainline_cycles: cpu(start, end),
    };
  });
  const segmentCpu = (index) => segments[index].mainline_cycles;
  const nested = (start, end, fallbackStart, fallbackEnd) => {
    const validStart = start >= fallbackStart && start <= fallbackEnd ? start : fallbackStart;
    const validEnd = end >= validStart && end <= fallbackEnd ? end : fallbackEnd;
    return cpu(validStart, validEnd);
  };

  const eraseStart = boundaries[1];
  const eraseEnd = boundaries[2];
  const entityEraseStart = row.profile_entity_erase_start;
  const projectileUpdateStart = boundaries[6];
  const projectileUpdateEnd = boundaries[7];
  const interceptorUpdateStart = row.profile_interceptor_update_start;
  const projectileRenderStart = boundaries[20];
  const projectileRenderEnd = boundaries[21];
  const interceptorRenderStart = row.profile_interceptor_render_start;
  const entityUpdateStart = boundaries[15];
  const entityUpdateEnd = boundaries[16];
  const effectUpdateEnd = row.profile_effect_update_end;
  const pickupUpdateEnd = row.profile_pickup_update_end;
  const entityRenderStart = boundaries[18];
  const entityRenderEnd = boundaries[19];
  const pickupRenderStart = row.profile_pickup_render_start;
  const effectRenderStart = row.profile_effect_render_start;

  const effectErase = nested(eraseStart, entityEraseStart, eraseStart, eraseEnd);
  const entityErase = nested(entityEraseStart, eraseEnd, eraseStart, eraseEnd);
  const interceptorErase = 0;
  const player_fighterErase = 0;
  const player_fighterUpdate = nested(projectileUpdateStart, interceptorUpdateStart,
    projectileUpdateStart, projectileUpdateEnd);
  const interceptorUpdate = nested(interceptorUpdateStart, projectileUpdateEnd,
    projectileUpdateStart, projectileUpdateEnd);
  const player_fighterRender = nested(projectileRenderStart, interceptorRenderStart,
    projectileRenderStart, projectileRenderEnd);
  const interceptorRender = nested(interceptorRenderStart, projectileRenderEnd,
    projectileRenderStart, projectileRenderEnd);
  const effectUpdate = nested(entityUpdateStart, effectUpdateEnd,
    entityUpdateStart, entityUpdateEnd);
  const pickupUpdate = nested(effectUpdateEnd, pickupUpdateEnd,
    entityUpdateStart, entityUpdateEnd);
  const debrisUpdate = nested(pickupUpdateEnd, entityUpdateEnd,
    entityUpdateStart, entityUpdateEnd);
  const debrisRenderEnd = pickupRenderStart || effectRenderStart || entityRenderEnd;
  const pickupRenderEnd = effectRenderStart || entityRenderEnd;
  const debrisRender = nested(entityRenderStart, debrisRenderEnd,
    entityRenderStart, entityRenderEnd);
  const pickupRender = pickupRenderStart === 0 ? 0 :
    nested(pickupRenderStart, pickupRenderEnd, entityRenderStart, entityRenderEnd);
  const effectRender = effectRenderStart === 0 ? 0 :
    nested(effectRenderStart, entityRenderEnd, entityRenderStart, entityRenderEnd);

  const dliCycles = dlis.reduce((sum, { start, end }) => sum + end - start, 0);
  const subsystemCycles = {
    vbi_and_synchronization: dliCycles,
    world_ring_playfield: segmentCpu(13),
    broadside: segmentCpu(8) + segmentCpu(17),
    player_fighter_projectiles: player_fighterErase + player_fighterUpdate + segmentCpu(11) + player_fighterRender,
    interceptor_projectiles: interceptorErase + interceptorUpdate + segmentCpu(12) + interceptorRender,
    enemy_update_collision: segmentCpu(5) + segmentCpu(7) + segmentCpu(9),
    entity_debris: entityErase + debrisUpdate + debrisRender,
    effects: effectErase + effectUpdate + segmentCpu(16) + effectRender,
    capsule_interactive_entity: segmentCpu(2) + pickupUpdate + pickupRender,
    music_sound: segmentCpu(21),
    remaining_runtime: segmentCpu(0) + segmentCpu(3) + segmentCpu(4) + segmentCpu(10) +
      segmentCpu(14) + segmentCpu(19) + segmentCpu(22),
  };
  invariant(Object.values(subsystemCycles).reduce((sum, cycles) => sum + cycles, 0) ===
    row.wall_cycles, `Profile subsystem split does not sum to wall for ${row.session}:${row.frame}`);
  return {
    session: row.session,
    frame: row.frame,
    wall_cycles: row.wall_cycles,
    subsystem_cycles: subsystemCycles,
    synchronization_wait_cycles: 0,
    synchronization_note: "Measurement begins after wait_frame; gameplay DLI service is included in vbi_and_synchronization.",
    cross_cutting_cycles: {
      render_mainline: segmentCpu(16) + segmentCpu(17) + segmentCpu(18) + segmentCpu(20),
      erase_backing_mainline: segmentCpu(1) + segmentCpu(20),
      address_mapping_calls: row.profile_pointer_calls,
      address_mapping_cycles: row.profile_pointer_cycles,
      projectile_composition_calls: row.profile_compose_calls,
      projectile_composition_cycles: row.profile_compose_cycles,
    },
    projectile_detail: {
      player_fighter: { erase: player_fighterErase, update_collision: player_fighterUpdate,
        weapon_control: segmentCpu(11), render_backing: player_fighterRender },
      interceptor: { erase: interceptorErase, update_collision: interceptorUpdate,
        weapon_control: segmentCpu(12), render_backing: interceptorRender },
    },
    entity_effect_detail: {
      effect_erase: effectErase, entity_erase: entityErase,
      effect_update: effectUpdate, pickup_booster_update: pickupUpdate,
      debris_update: debrisUpdate, debris_render: debrisRender,
      pickup_render: pickupRender, effect_render: effectRender,
    },
    sequential_segments: segments,
  };
}

function coverageRecord(rows, predicate) {
  const matching = rows.filter(predicate);
  const maximum = matching.length === 0 ? undefined : maximumRow(matching, (row) => row.wall_cycles);
  return {
    observed: matching.length > 0,
    matching_frames: matching.length,
    heaviest: maximum ? frameState(maximum) : null,
  };
}

function sessionSummary(session, rows) {
  const maximum = maximumRow(rows, (row) => row.wall_cycles);
  return {
    id: session.id,
    kind: session.kind,
    medium: session.medium ?? "ATR",
    difficulty: session.difficulty,
    policy: session.policy,
    fire_delay: session.fireDelay,
    ...(session.forcedBooster===undefined?{}:{registered_host_fixture:{
      forced_booster:session.forcedBooster,timer_bytes:255,held_lives:session.holdPlayerLives,
      hp_or_invulnerability_seed:false,projectile_state_seed:false,
    }}),
    ...(session.spreadCapital===undefined?{}:{spread_capital:session.spreadCapital}),
    ...(session.contactPreambleRow === undefined ? {} : {contact_preamble: {
      row: session.contactPreambleRow,
      until: session.contactPreambleUntilBoss ? "final pre-boss OPEN tail, row 96" : "first capital opens",
      allowance: "native respawn state2/timer2 during approach only; no fight HP or invulnerability hold",
    }}),
    measured_frames: rows.length,
    maximum_wall_cycles: maximum.wall_cycles,
    deadline_overrun_frames: rows.filter((row) => row.missed_frames > 0).length,
    missed_frames: rows.reduce((sum, row) => sum + row.missed_frames, 0),
    ...(session.capitalEntry===undefined?{}:{natural_capital_entry:session.capitalEntry}),
    // M5b-S4b.5: slot E's contract, per replay - the frames set aside included.
    ...Object.fromEntries(["hull_map_draws", "hull_map_stale_draws", "hull_map_dirty_reads",
      "hull_map_rebuilds_after_boss"].map((field) => [field,
      rows.reduce((sum, row) => sum + row[field], 0) + (session.setAsideHull?.[field] ?? 0)])),
    ...(session.bossPath === undefined ? {} : {
      boss_path: session.bossPath,
      boss_path_taken_frame: rows.find((row) => row.boss_path_stage === 9)?.frame ?? null,
      boss_frames_before_path: rows.filter((row) => row.boss_state > 0 && row.boss_path_stage !== 9).length,
      boss_frames_after_path: rows.filter((row) => row.boss_state > 0 && row.boss_path_stage === 9).length,
      capital_rows_after_rebuild: (() => {
        const rebuiltAt = rows.findIndex((row) => row.hull_map_rebuilds_after_boss > 0);
        const rebuilt = rebuiltAt >= 0 ? rebuiltAt : rows.findIndex((row) => row.frame > session.resetTransition?.frame);
        return rebuilt < 0 ? 0 : rows.slice(rebuilt).reduce((sum, row) => sum + row.hull_map_draws, 0);
      })(),
      ...(session.resetTransition === undefined ? {} : { reset_transition: session.resetTransition }),
    }),
    ...(session.levelSummaryEvidence === undefined ? {} :
      { level_summary: session.levelSummaryEvidence }),
    ...(session.bossTransitions?.length ? {boss_transitions: session.bossTransitions} : {}),
  };
}

// Boot-smoke observation horizon, mirrored from scripts/atari800-wall-trace.h
// (DFBOOT_MENU_FRAME / DFBOOT_GAMEPLAY_FRAME). The menu proof snapshot sits
// above the 3,000-frame owner ceiling so that a slow-but-legal boot is
// observable at all; the gameplay proof snapshot keeps the 250-frame handoff
// window the old frame-500/750 pair provided.
// M5a-S2: START GAME now passes the level-summary screen - the session's
// first read of the $0500 module, at least SUMMARY_MINIMUM_FRAMES (150) of
// display and FIRE - so the gameplay proof moved 100 frames later to keep the
// handoff margin (MEASURED at 3300 it would sit ~40 frames into gameplay).
const BOOT_MENU_FRAME = 3050;
const BOOT_GAMEPLAY_FRAME = 3500; // VS65-159: START GAME also reads the region run (P1); forced restore reached the loop after 3400
// Loader-raster observation, mirrored from scripts/atari800-wall-trace.h
// (DFBOOT_LOADER_OBSERVE_OFFSET / DFBOOT_LOADER_OBSERVE_SPAN). The two loader
// snapshots are taken relative to the measured `loader` milestone instead of
// at the old fixed frames 250 and 300, which were a second constant tracking
// the transport's growth. The mirror is not a comment-only claim: every
// session asserts that the emulator captured exactly these frames.
const BOOT_LOADER_OBSERVE_OFFSET = 3;
const BOOT_LOADER_OBSERVE_SPAN = 50;
const LOADER_HOLD_FRAMES = 250;
const bootSnapshotFrames = (loaderFrame) => [
  1,
  loaderFrame + BOOT_LOADER_OBSERVE_OFFSET,
  loaderFrame + BOOT_LOADER_OBSERVE_OFFSET + BOOT_LOADER_OBSERVE_SPAN,
  BOOT_MENU_FRAME,
  BOOT_GAMEPLAY_FRAME,
];
const bootDeadlineRelativePath = "docs/boot-deadline-baseline.json";

function readBootDeadline() {
  const deadline = JSON.parse(fs.readFileSync(
    path.join(rootDirectory, bootDeadlineRelativePath), "utf8"));
  invariant(Number.isInteger(deadline.absolute_ceiling_frames) &&
    Number.isInteger(deadline.delta_fail_frames) &&
    Number.isInteger(deadline.delta_warn_frames) &&
    deadline.delta_warn_frames <= deadline.delta_fail_frames &&
    deadline.baseline && typeof deadline.baseline === "object",
  `${bootDeadlineRelativePath} is not a well-formed boot deadline baseline`);
  invariant(deadline.absolute_ceiling_frames < BOOT_MENU_FRAME,
    `${bootDeadlineRelativePath} ceiling ${deadline.absolute_ceiling_frames} is at or ` +
    `above the boot-smoke menu snapshot frame ${BOOT_MENU_FRAME}; a boot at the ceiling ` +
    "would not be observable, so raise the harness horizon with it");
  // The loader state proof is observed inside the LOADER_DURATION_FRAMES = 250
  // hold. The far observation point is OFFSET + SPAN frames past the milestone,
  // so it can only stay inside the hold while that sum is below it. This keeps
  // the harness from being re-tuned into a window that does not exist.
  invariant(BOOT_LOADER_OBSERVE_OFFSET + BOOT_LOADER_OBSERVE_SPAN < LOADER_HOLD_FRAMES,
    `The loader observation span ${BOOT_LOADER_OBSERVE_OFFSET + BOOT_LOADER_OBSERVE_SPAN} ` +
    `reaches past the ${LOADER_HOLD_FRAMES}-frame loader hold`);
  return deadline;
}

function dockWatchFor(manifest, inputDirectory) {
  const record = manifest.repairDock;
  if (!record) return { environment: {}, owner: null, symbols: new Map() };
  const symbols = parseViceLabels(fs.readFileSync(path.join(inputDirectory, "repair-dock.lbl"), "utf8"));
  return {
    environment: { DFWATCH_DOCK_SECTOR: String(record.startSector), DFWATCH_DOCK_SECTORS: String(record.sectors) },
    owner: { codeStart: record.address, codeEnd: record.address + record.bytes, states: [
      [symbols.get("dock_armed"), symbols.get("dock_armed") + 1],
      [symbols.get("_dock_state"), symbols.get("_dock_recipe")],
    ] },
    symbols,
  };
}

function runBootSmoke({ emulatorPath, labels, atrPath, manifest, inputDirectory, frontendOnly = false }) {
  const bootDeadline = readBootDeadline();
  const outputDirectory = path.join(buildDirectory, "boot-smoke");
  fs.mkdirSync(outputDirectory, { recursive: true });
  const addressEnvironment = {};
  for (const [environmentName, labelName] of Object.entries(bootTraceLabels)) {
    const address = labels.get(labelName);
    invariant(Number.isInteger(address), `Boot-smoke label ${labelName} is missing`);
    addressEnvironment[environmentName] = `0x${address.toString(16)}`;
  }
  const expected = {
    start: labels.get("start"),
    loader_dlist: LOADER_DISPLAY_LIST_ADDRESS,
    main_menu_dlist: labels.get("main_menu_display_list"),
    playfield_dlist_a: labels.get("PLAYFIELD_DLIST_A"),
    playfield_dlist_header: labels.get("PLAYFIELD_DLIST_HEADER"),
    playfield_dlist_b: labels.get("PLAYFIELD_DLIST_B"),
    // M6 stage 1b: a list's 90 B - the DL counter waits at a list's JMP
    // (its last 3) through vertical blank (was 75, below the old lists' JVB).
    playfield_dlist_bytes: 90,
    loader_dli: labels.get("loader_dli"),
    frontend_dli: labels.get("frontend_hint_dli"),
    gameplay_dli: labels.get("gameplay_dli"),
  };
  invariant(Object.values(expected).every(Number.isInteger),
    "Boot-smoke expected-address labels are incomplete");

  // Owner decision B (2026-09-20): the RAM under the BASIC ROM. Every cold
  // session reads the first 16 bytes of the window back and they must match
  // the linked image byte-exact. Under `-basic` a mismatch would mean the ROM
  // is still mapped, which is precisely what decision B stands on.
  //
  // Owner decision X (2026-09-21): the window carries the Light kernel now,
  // not the retired 16-byte inert probe, so the image is hundreds of bytes and
  // the read-back compares its HEAD. The proof is unchanged - those 16 bytes
  // are real code at the window base ($AE00 since Q-1, 2026-09-23; $B600
  // before it), and they are only there if the record landed in RAM - and it
  // now also fails if the record's first bytes are wrong.
  const basicWindow = manifest.residentCapacity?.basicWindow ?? null;
  invariant(basicWindow !== null && Number.isInteger(basicWindow.address),
    "Boot smoke needs the manifest's window accounting");
  const windowImagePath = path.join(inputDirectory,
    "encounter-director-code-hybrid-window.bin");
  const windowProbe = basicWindow.usedBytes === 0 ? null : fs.readFileSync(windowImagePath);
  invariant(windowProbe === null || windowProbe.length >= 16,
    `code window content is ${windowProbe?.length} B; the boot smoke reads back 16`);
  const windowProbeHex =
    windowProbe === null ? null : windowProbe.subarray(0, 16).toString("hex");
  addressEnvironment.DFBOOT_WINDOW_ADDRESS = `0x${basicWindow.address.toString(16)}`;

  // Roadmap 4.3. The reader's own PCs are the SIO counters: a hit at
  // begin_receive is a command frame that reached the wire, a hit at settle is
  // a wire-class retry, and the level load window runs from the reader's entry
  // to the frame gameplay starts. The image at LEVEL_BUFFER is read back and
  // compared against build/level-1.bin byte for byte, which is what turns
  // "the ATR took seven frames longer" into something a gate can hold.
  const sectorReader = manifest.sectorReader ?? null;
  invariant(sectorReader !== null && Number.isInteger(sectorReader.levelBuffer?.address),
    "Boot smoke needs the manifest's sector-reader accounting");
  const startId = manifest.campaign.startId;
  const startLevel = sectorReader.levels.find((level) => level.id === startId);
  invariant(startLevel !== undefined, `the manifest declares no level ${startId} run`);
  const levelImage = fs.readFileSync(path.join(inputDirectory, startLevel.file));
  invariant(levelImage.length === startLevel.bytes, "level image size differs from the manifest");
  const levelImageHex = levelImage.subarray(0, 8).toString("hex");
  // The same djb2-style rolling checksum dfboot_checksum uses, in 32-bit
  // unsigned arithmetic so the two agree bit for bit.
  const levelImageChecksum = levelImage.reduce(
    (value, byte) => ((Math.imul(value, 33) + byte) >>> 0), 0);
  const readerLabels = new Map();
  for (const line of fs.readFileSync(path.join(inputDirectory, "sector-reader.lbl"),
    "utf8").split(/\r?\n/)) {
    const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
    if (match && !readerLabels.has(match[2])) {
      readerLabels.set(match[2], Number.parseInt(match[1], 16));
    }
  }
  const readerPc = (name) => {
    const address = readerLabels.get(name);
    invariant(Number.isInteger(address), `sector reader label ${name} is missing`);
    return `0x${address.toString(16)}`;
  };
  addressEnvironment.DFBOOT_LEVEL_ADDRESS = `0x${sectorReader.levelBuffer.address.toString(16)}`;
  addressEnvironment.DFBOOT_LEVEL_BYTES = `${levelImage.length}`;
  addressEnvironment.DFBOOT_PC_SIO_FRAME = readerPc("sector_reader_begin_receive");
  addressEnvironment.DFBOOT_PC_SIO_RETRY = readerPc("sector_reader_settle");
  addressEnvironment.DFBOOT_PC_LEVEL_LOAD = readerPc("sector_reader_load");
  // M5a-S1 (docs/plans/m5-loading-boss.md §4.7): slot A and the window's
  // capital vector table are checksummed at every snapshot and must equal the
  // capital restore run and the reader's table image after START GAME, so the
  // restore path cannot silently diverge from what boot landed.
  const overlays = manifest.overlays ?? null;
  invariant(overlays !== null && overlays.runs?.some((run) => run.index === 0),
    "Boot smoke needs the manifest's overlay accounting");
  const capitalRun = overlays.runs.find((run) => run.index === 0);
  const menuRun = overlays.runs.find((run) => run.index === 10);
  const l2Run = overlays.runs.find((run) => run.index === 11);
  const l2Sectors=l2Run?.sectors ?? 0;
  const contentSectors=overlays.runs.find(run=>run.index===manifest.contentModule?.runIndex)?.sectors ?? 0;
  const fighterExtensionSectors = manifest.weaponRoles?.sectors ?? 0;
  const dockWatch = dockWatchFor(manifest, inputDirectory);
  const dock = manifest.repairDock;
  const dockFlags = dock ? levelImage[dock.descriptorAddress - sectorReader.levelBuffer.address] : 0;
  const dockSectors = dockFlags ? dock.sectors : 0;
  const l2Image = l2Run ? installedL2Image({
    image: fs.readFileSync(path.join(inputDirectory, l2Run.file)), l2Address: l2Run.destination,
    l2Labels: parseViceLabels(fs.readFileSync(path.join(inputDirectory, "l2.lbl"), "utf8")),
    levelImage, levelAddress: sectorReader.levelBuffer.address, dock, dockLabels: dockWatch.symbols,
  }) : Buffer.alloc(0);
  const l2Checksum = l2Image.reduce((v,b) => (Math.imul(v,33)+b)>>>0, 0);
  // VS65-158 C1: the menu run carries the frontend code too (23 sectors).
  const menuRunSectors = Math.ceil((manifest.menuFrontend?.imageBytes ?? 1408) / 128);
  invariant(menuRun?.sectors === menuRunSectors && menuRun.destination === 0x0c00,
    `L1 boot smoke needs the checked ${menuRunSectors}-sector menu run`);
  // VS65-157 P1: START GAME reads the region's run after L2.
  const regionRunSectors = manifest.regionRuns?.sectors ?? 0;
  const capitalRunImage = fs.readFileSync(path.join(inputDirectory, capitalRun.file));
  invariant(capitalRunImage.length === overlays.slotA.bytes &&
    capitalRun.destination === overlays.slotA.address,
  "the capital restore run does not describe slot A");
  const capitalTableImage = Buffer.concat(overlays.capitalVectors.table.map(({ targetAddress }) =>
    Buffer.from([0x4c, targetAddress & 0xff, targetAddress >> 8])));
  const overlayChecksum = (bytes) =>
    bytes.reduce((value, byte) => ((Math.imul(value, 33) + byte) >>> 0), 0);
  const capitalRunChecksum = overlayChecksum(capitalRunImage);
  const capitalTableChecksum = overlayChecksum(capitalTableImage);
  addressEnvironment.DFBOOT_SLOT_ADDRESS = `0x${overlays.slotA.address.toString(16)}`;
  addressEnvironment.DFBOOT_SLOT_BYTES = `${overlays.slotA.bytes}`;
  addressEnvironment.DFBOOT_TABLE_ADDRESS = `0x${overlays.capitalVectors.address.toString(16)}`;
  addressEnvironment.DFBOOT_TABLE_BYTES = `${overlays.capitalVectors.bytes}`;
  // M5a-S2: the first run read of a START GAME is now the summary module's; the
  // capital restore is its own entry, and the save record's run read (or the
  // level) closes the restore's window. The level read ends where the summary
  // resumes after it, not at gameplay.
  addressEnvironment.DFBOOT_PC_OVERLAY_READ = readerPc("sector_reader_restore_capital");
  addressEnvironment.DFBOOT_PC_RUN_READ = readerPc("sector_reader_read_run");
  {
    const summaryLabels = parseViceLabels(fs.readFileSync(
      path.join(inputDirectory, "level-summary.lbl"), "utf8"));
    addressEnvironment.DFBOOT_PC_LEVEL_LOADED =
      `0x${summaryLabels.get("summary_level_loaded").toString(16)}`;
  }
  Object.assign(addressEnvironment, summaryTraceEnvironment(inputDirectory, labels));
  const forceOverlayRestore = [
    sectorReader.slotAOverlaidFlag, readerLabels.get("sector_reader_start_gameplay"),
    overlays.slotA.address, overlays.slotA.bytes,
    overlays.capitalVectors.address, overlays.capitalVectors.bytes,
  ].map((value) => value.toString(16)).join(":");
  // ADR-003 boot splash: the blob's home, checksummed at `start` and at both
  // loader milestones so the chunk load and the resident unpack between them
  // are proved not to have touched it.
  const bootSplash = manifest.transportCapacity?.bootSplash ?? null;
  invariant(bootSplash !== null && Number.isInteger(bootSplash.runAddress) &&
    Number.isInteger(bootSplash.bytes),
  "the manifest carries no boot splash placement");
  const bootSplashImage = fs.readFileSync(path.join(inputDirectory, "boot-splash.bin"));
  invariant(bootSplashImage.length === bootSplash.bytes,
    `build/boot-splash.bin is ${bootSplashImage.length} B; the manifest says ${bootSplash.bytes}`);
  addressEnvironment.DFBOOT_SPLASH_ADDRESS = `0x${bootSplash.runAddress.toString(16)}`;
  addressEnvironment.DFBOOT_SPLASH_BYTES = `${bootSplash.bytes}`;
  addressEnvironment.DFBOOT_SPLASH_CODE_ADDRESS =
    `0x${bootSplash.immutableAddress.toString(16)}`;
  addressEnvironment.DFBOOT_SPLASH_CODE_BYTES = `${bootSplash.immutableBytes}`;
  const splashFadeStartFrame = bootSplash.fadeStartFrame;
  const splashEndVolume = JSON.parse(fs.readFileSync(
    path.join(rootDirectory, "assets", "audio", "boot-splash.json"), "utf8")).tone.endVolume;
  const loaderShipZone = loadLoaderBitmapDefinition(path.join(
    rootDirectory, "assets", "graphics", "loader-bitmap.json"))
    .paletteZones.find(({ name }) => name === "ship");
  invariant(loaderShipZone != null, "the loader source carries no ship zone");
  const splashShipColpf1 = Number.parseInt(loaderShipZone.registers.COLPF1.slice(1), 16);
  const splashShipColpf2 = Number.parseInt(loaderShipZone.registers.COLPF2.slice(1), 16);
  // The same rolling checksum the guest observer computes over its ranges.
  const djb2Checksum = (bytes) => {
    let value = 0;
    for (const byte of bytes) value = ((Math.imul(value, 33) + byte) >>> 0);
    return value;
  };

  const publicLaunches = atari800ArtifactLaunches(rootDirectory, path.dirname(atrPath));
  invariant(publicLaunches.atr.artifact.path === atrPath,
  "Boot smoke must use the manifest-bound public artifact paths");
  // Owner decision A (2026-09-20): the ATR must boot without the player
  // holding OPTION. Until that fix the boot code ended in `rts` and relied on
  // OS coldstart jumping through DOSVEC, which it only does when no cartridge
  // is enabled; with BASIC enabled the OS started BASIC instead. Every cold
  // session here ran `-nobasic`, so the defect was invisible to this gate.
  // Both BASIC states are covered at both cold RAM fills. The ATR is the only
  // published medium (owner decision, 2026-09-30), so it is the only one booted.
  const definitions = [];
  for (const basic of [false, true]) {
    for (const artifact of [publicLaunches.atr]) {
      validateAtari800Launch(artifact);
      for (const fill of [0xa5, 0x5a]) {
        definitions.push({
          ...artifact,
          path: artifact.artifact.path,
          // fix/hardware-boot (owner answer Q2, 2026-10-09): the boot is the one
          // path that runs the OS disk routine SIOV, and the hardware always runs
          // it without Atari800's SIO patch, so every cold session does too.
          arguments: [
            TARGET_MACHINE, "-pal", ...atari800SioArguments(rootDirectory, { realSio: true }), basic ? "-basic" : "-nobasic",
            "-nosound", "-turbo", "-no-video-accel", "-no-vsync",
            ...artifact.mediaArguments,
          ],
          fill,
          basic,
          id: `${artifact.id}-${fill.toString(16)}${basic ? "-basic" : ""}`,
        });
      }
    }
  }

  if (frontendOnly) {
    // Same register-level SIO path and gates. The full matrix belongs to release.
    definitions.splice(1);
  } else {
    // boot-loading-blank-screen (2026-10-01): RESET during gameplay. The OS
    // turns it into a cold start (COLDST stays $FF: the boot never returns to
    // it) and, OPTION being up, maps BASIC, so this is the reboot the player gets.
    const nobasic = definitions.find(({ basic, fill }) => !basic && fill === 0xa5);
    definitions.push({ ...nobasic, id: `${nobasic.id}-reset`, reset: true });
    // M5a-S1: START GAME after an overlay used slot A. The observer marks the
    // slot overlaid and zeroes it and the table at the reader's entry, exactly
    // what a boss would leave; the session must then reach gameplay with both
    // back to the shipped bytes, one command frame per restored sector.
    definitions.push({ ...nobasic, id: `${nobasic.id}-force-restore`, forceRestore: true });
    // S5-1 (plan s5-boss-regions §4.7): every session above runs on the target,
    // the 64 KB machine; one cold boot on the 130XE stays as its compatibility
    // check, labelled in the evidence and kept out of the BASIC x fill matrix.
    definitions.push({ ...nobasic, id: `${nobasic.id}-130xe`, compatibility: true,
      arguments: nobasic.arguments.map((argument) =>
        (argument === TARGET_MACHINE ? COMPATIBILITY_MACHINE : argument)) });
    invariant(definitions.filter(({ arguments: args }) => args.includes(COMPATIBILITY_MACHINE)).length === 1 &&
      definitions.every(({ arguments: args, compatibility }) =>
        args.includes(compatibility ? COMPATIBILITY_MACHINE : TARGET_MACHINE)),
    "Boot smoke: every session but the one compatibility session must run on the target machine");

  }

  const allSessions = definitions.map((definition) => {
    const outputPath = path.join(outputDirectory, `${definition.id}.json`);
    const summaryPath = path.join(outputDirectory, `${definition.id}-summary.jsonl`);
    const screenshotPrefix = path.join(outputDirectory, definition.id);
    const media = sessionMedia(definition.path, `boot-${definition.id}`);
    const launchArguments = definition.arguments.map((argument) =>
      argument === definition.path ? media : argument);
    invariant(launchArguments.includes(media), `${definition.id} does not boot its media copy`);
    run(emulatorPath, launchArguments, {
      env: {
        DFSUMMARY_OUTPUT: summaryPath,
        ...process.env,
        SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER ?? "dummy",
        ...addressEnvironment,
        ...dockWatch.environment,
        DFBOOT_OUTPUT: outputPath,
        // S5-1 (owner decision Q9): slot F's writers through boot, menu,
        // START GAME, gameplay and (the reset session) RESET's reboot.
        DFWATCH_OUTPUT: path.join(outputDirectory, `${definition.id}-watch.json`),
        DFBOOT_ARTIFACT: definition.id,
        DFBOOT_RAM_FILL: String(definition.fill),
        DFBOOT_SCREENSHOT_PREFIX: screenshotPrefix,
        ...(definition.reset ? { DFBOOT_RESET: "1" } : {}),
        ...(definition.forceRestore
          ? { DFBOOT_FORCE_OVERLAY_RESTORE: forceOverlayRestore } : {}),
      },
    });
    const result = JSON.parse(fs.readFileSync(outputPath, "utf8"));
    invariant(result.artifact === definition.id && result.cold_ram_fill === definition.fill,
      `${definition.id} boot-smoke identity differs from its invocation`);
    // fix/hardware-boot: stage 2 first, by name - a stage-2 halt leaves every
    // later milestone unreached and would otherwise surface as a symptom.
    const stage2 = result.stage2;
    const extensionSectors = manifest.transportCapacity.extensionSectors;
    invariant(stage2 && stage2.error_frame === -1,
      `${definition.id}: stage 2 reached boot_stage2_error (the red halt) at frame ${stage2?.error_frame}`);
    invariant(stage2.runs === (definition.reset ? 2 : 1),
      `${definition.id}: stage 2 ran ${stage2.runs} times`);
    invariant(stage2.siov_reads === stage2.runs * extensionSectors,
      `${definition.id}: stage 2 made ${stage2.siov_reads} SIOV reads, expected ${stage2.runs} x ${extensionSectors}`);
    invariant(stage2.siov_reads_armed === stage2.siov_reads,
      `${definition.id}: ${stage2.siov_reads - stage2.siov_reads_armed} stage-2 SIOV reads were not armed for receive (DSTATS bit 6)`);
    const watchPath = path.join(outputDirectory, `${definition.id}-watch.json`);
    invariant(fs.existsSync(watchPath), `${definition.id} wrote no slot F watch`);
    const slotFWatch = slotFWriteClause([{ session: definition.id, bossEntry: false,
      ...JSON.parse(fs.readFileSync(watchPath, "utf8")) }], {
      labels, readerAddress: manifest.sectorReader.address,
      readerEnd: manifest.sectorReader.address + manifest.sectorReader.bytes, blockBytes: 0, dock: dockWatch.owner,
    });
    invariant(slotFWatch.violations.length === 0,
      `${definition.id}: slot F written after start-up: ${slotFWatch.violations.map(({ message }) => message).join("; ")}`);
    const milestones = result.milestones;
    invariant(Number.isInteger(milestones.loader) && milestones.loader !== 0xffffffff,
      `${definition.id} never reached the loader entry point`);
    // The loader raster is a STATE proof, observed relative to the measured
    // `loader` milestone. The frames it lands on are therefore the harness's
    // own prediction, and the equality below is what keeps the mirrored
    // OFFSET/SPAN in scripts/atari800-wall-trace.h honest.
    const snapshotFrames = bootSnapshotFrames(milestones.loader);
    invariant(result.snapshots.map(({ frame }) => frame).join(",") ===
      snapshotFrames.join(","),
    `${definition.id} did not capture all five required PAL frames ` +
      `(${snapshotFrames.join(", ")}) for loader milestone ${milestones.loader}`);
    const byFrame = new Map(result.snapshots.map((snapshot) => [snapshot.frame, snapshot]));
    const [, loaderNearFrame, loaderFarFrame] = snapshotFrames;
    const loaderNear = byFrame.get(loaderNearFrame);
    const loaderFar = byFrame.get(loaderFarFrame);
    const menu = byFrame.get(BOOT_MENU_FRAME);
    const gameplay = byFrame.get(BOOT_GAMEPLAY_FRAME);
    // Both observation points now sit inside the loader hold by construction,
    // so both must be complete. Under the old fixed pair the earlier snapshot
    // fell before the ATR loader raster and was waved through, which meant the
    // countdown-advance proof quietly did not run on the ATR at all.
    for (const snapshot of [loaderNear, loaderFar]) {
      invariant(snapshot.game_state === 0 && snapshot.dlist === expected.loader_dlist &&
        snapshot.charset_address === 0xe000 && snapshot.dma_ctl === 0x22 &&
        snapshot.nmi_en === 0x80 && snapshot.vdslst === expected.loader_dli,
      `${definition.id} loader display/VBI state is invalid at frame ${snapshot.frame} ` +
        `(loader milestone ${milestones.loader})`);
    }
    // --- ADR-003 boot splash --------------------------------------------
    //
    // Intactness. Both stage-2 entries copy the blob to $0500-$06FF right
    // after disable_basic_rom; between that copy and the end of the hold the
    // ATR runs the whole chunk load and both media run unpack_resident_runtime
    // and every publisher. Checksumming the range at `start` and again at both
    // loader milestones proves none of them wrote there. The checksum is taken
    // over the same bytes build/boot-splash.bin holds, so a wrong or missing
    // copy is caught as well as an overwrite.
    const splashChecksum = djb2Checksum(bootSplashImage);
    const splashCodeChecksum = djb2Checksum(bootSplashImage.subarray(
      bootSplash.immutableAddress - bootSplash.runAddress));
    invariant(result.splash?.address === bootSplash.runAddress &&
      result.splash?.bytes === bootSplash.bytes,
    `${definition.id} observed the splash blob at the wrong placement`);
    invariant(result.splash.checksum_at_start === splashChecksum,
      `${definition.id} splash blob at $${bootSplash.runAddress.toString(16)} is ` +
      `${result.splash.checksum_at_start} at the start milestone, expected ${splashChecksum}: ` +
      "the copy in the stage-2 entries did not land");
    for (const snapshot of [loaderNear, loaderFar]) {
      invariant(snapshot.splash_checksum === splashCodeChecksum,
        `${definition.id} splash blob at $${bootSplash.immutableAddress.toString(16)} changed to ` +
        `${snapshot.splash_checksum} by frame ${snapshot.frame}: something between start and ` +
        "the hold wrote into the boot-only range");
    }
    // The deck stops before the display is blanked. Observed at the teardown
    // rather than on the first frontend frame: music v2 hands the menu theme
    // POKEY channel 1 inside that same frame, so the frontend value says
    // nothing about the splash. It is reported below as an observation.
    invariant(result.splash.teardown_audc1 === 0,
      `${definition.id} AUDC1 is ${result.splash.teardown_audc1} when the splash blanks the ` +
      "display: the teardown did not cut the sound");
    // Per-bit switching and the ship colour, sampled twice per hold frame at
    // the two DLI scanlines. The two samples of one frame sit in different bit
    // cells, so a per-frame tone would show one divisor for the whole frame.
    const dli = result.splash.dli.map(([frame, scanline, audf1, audc1, colpf1, colpf2, colbk]) =>
      ({ frame, scanline, audf1, audc1, colpf1, colpf2, colbk }));
    invariant(dli.length >= 2 * (splashFadeStartFrame - 1),
      `${definition.id} logged only ${dli.length} splash DLI entries`);
    const shipEntries = dli.filter((entry, index) => index % 2 === 1);
    const brightShip = shipEntries.slice(0, splashFadeStartFrame - 2);
    invariant(brightShip.length > 0 && brightShip.every((entry) =>
      entry.colpf1 === splashShipColpf1 && entry.colpf2 === splashShipColpf2),
    `${definition.id} the splash ship zone is not allied blue ` +
      `$${splashShipColpf1.toString(16)}/$${splashShipColpf2.toString(16)} during the hold`);
    const divisors = new Set(dli.slice(0, 2 * (splashFadeStartFrame - 1)).map(({ audf1 }) => audf1));
    invariant(divisors.size >= 2,
      `${definition.id} AUDF1 never changed across the hold: the tone is not per-bit`);
    invariant(dli.every(({ colbk }) => colbk === 0),
      `${definition.id} COLBK is not black somewhere in the splash hold`);
    // Only the tone segments carry a volume; a SILENCE segment writes the
    // distortion with the volume nibble clear and would read as a drop to 0.
    const volumes = dli.filter(({ audc1 }) => (audc1 & 0x0f) !== 0).map(({ audc1 }) => audc1 & 0x0f);
    invariant(volumes.length > 0 && volumes.every((volume, index) =>
      index === 0 || volume <= volumes[index - 1]),
    `${definition.id} the splash volume rose during the hold`);
    invariant(volumes.at(-1) <= splashEndVolume,
      `${definition.id} the splash did not fade to volume ${splashEndVolume}`);

    invariant(loaderFar.loader_timer > 0 &&
      loaderNear.loader_timer - loaderFar.loader_timer === BOOT_LOADER_OBSERVE_SPAN,
    `${definition.id} loader countdown did not advance one frame per PAL frame between ` +
      `frames ${loaderNearFrame} and ${loaderFarFrame}: ` +
      `${loaderNear.loader_timer} -> ${loaderFar.loader_timer}`);
    // Owner decision 22 (2026-09-18) re-bases this deadline. The old
    // `190 + 2 x transport sectors` formula was an identity tracking its own
    // growth: every new sector raised both the cost and the limit, so the
    // margin stayed zero by construction and a load-time budget nobody chose
    // shaped engineering decisions. Two independent numbers replace it:
    //   * an absolute ceiling — the owner's real budget, the main menu within
    //     60 s = 3,000 PAL frames;
    //   * a delta against a committed baseline, which does not move on its
    //     own, so an unexplained loader/decode regression with no sector
    //     change is still caught.
    // The gate is NOT deleted: a build that suddenly boots twice as slowly is
    // still a bug. Growth is visible and deliberate instead of forbidden —
    // when the transport grows on purpose, re-record
    // `docs/boot-deadline-baseline.json` in the same commit and state the
    // reason in the commit message.
    const medium = "atr";
    const baselineMenu = bootDeadline.baseline[`${medium}_menu_frames`];
    invariant(Number.isInteger(baselineMenu),
      `${bootDeadlineRelativePath} has no ${medium}_menu_frames baseline`);
    const ceiling = bootDeadline.absolute_ceiling_frames;
    // The loader milestone gets the same two independent numbers, re-based
    // 2026-09-20 in the shape of decision 22. It used to be gated only by
    // accident, through the hard-coded frame-300 observation point: the loader
    // raster arrives at `start + stage-2 decode`, so each added transport
    // sector pushed it later, and at the measured ATR milestone 297 the
    // checkpoint had 3 frames of slack left. That constant tracked the
    // transport exactly as the old `190 + 2 x sectors` menu formula did, and
    // the first real record landed in the BASIC window would have tripped it —
    // reported as "the loader raster never came up", which is not what would
    // have happened. The observation point now follows the measurement and the
    // budget is stated here instead.
    const baselineLoader = bootDeadline.baseline[`${medium}_loader_frames`];
    invariant(Number.isInteger(baselineLoader),
      `${bootDeadlineRelativePath} has no ${medium}_loader_frames baseline`);
    invariant(milestones.menu <= ceiling && milestones.frontend_poll <= ceiling,
      `${definition.id} did not reach the production main-menu input path within the ` +
      `${ceiling}-frame (${(ceiling / 50).toFixed(0)} s PAL) owner budget: menu ` +
      `${milestones.menu}, frontend_poll ${milestones.frontend_poll}`);
    const menuDelta = milestones.menu - baselineMenu;
    const frontendPollCeiling = bootDeadline.frontend_poll_ceiling_frames;
    invariant(Number.isInteger(frontendPollCeiling),
      `${bootDeadlineRelativePath} has no frontend_poll_ceiling_frames`);
    invariant(menuDelta <= bootDeadline.delta_fail_frames &&
      milestones.frontend_poll <= frontendPollCeiling,
    `${definition.id} reached the main menu at frame ${milestones.menu}, ` +
      `${menuDelta} frames over the committed baseline ${baselineMenu} (fail band ` +
      `+${bootDeadline.delta_fail_frames}). If the transport grew on purpose, ` +
      `re-record ${bootDeadlineRelativePath} in the same commit and say why.`);
    invariant(milestones.loader <= ceiling,
      `${definition.id} did not raise the loader raster within the ${ceiling}-frame ` +
      `(${(ceiling / 50).toFixed(0)} s PAL) owner budget: loader ${milestones.loader}`);
    const loaderDelta = milestones.loader - baselineLoader;
    invariant(loaderDelta <= bootDeadline.delta_fail_frames,
      `${definition.id} raised the loader raster at frame ${milestones.loader}, ` +
      `${loaderDelta} frames over the committed baseline ${baselineLoader} (fail band ` +
      `+${bootDeadline.delta_fail_frames}). If the transport grew on purpose, ` +
      `re-record ${bootDeadlineRelativePath} in the same commit and say why.`);
    const loaderDeadlineWarned = loaderDelta > bootDeadline.delta_warn_frames;
    if (loaderDeadlineWarned) {
      process.stderr.write(`warning: ${definition.id} raised the loader raster at frame ` +
        `${milestones.loader}, ${loaderDelta} frames over the committed baseline ` +
        `${baselineLoader} (warn band +${bootDeadline.delta_warn_frames}, fail band ` +
        `+${bootDeadline.delta_fail_frames})\n`);
    }
    const menuDeadlineWarned = menuDelta > bootDeadline.delta_warn_frames;
    if (menuDeadlineWarned) {
      process.stderr.write(`warning: ${definition.id} reached the main menu at frame ` +
        `${milestones.menu}, ${menuDelta} frames over the committed baseline ` +
        `${baselineMenu} (warn band +${bootDeadline.delta_warn_frames}, fail band ` +
        `+${bootDeadline.delta_fail_frames})\n`);
    }
    // M5a-S1: the slot and the table after START GAME, on every path.
    const overlay = result.overlay;
    invariant(overlay !== undefined, `${definition.id} recorded no overlay observation`);
    invariant(gameplay.slot_checksum === capitalRunChecksum &&
      gameplay.table_checksum === capitalTableChecksum,
    `${definition.id} slot A / the capital table read ${gameplay.slot_checksum} / ` +
      `${gameplay.table_checksum} after START GAME, expected the restore run ` +
      `${capitalRunChecksum} / ${capitalTableChecksum}`);
    const restoreSectors = definition.forceRestore ? capitalRun.sectors : 0;
    invariant(overlay.forced === (definition.forceRestore ? 1 : 0) &&
      overlay.command_frames === restoreSectors &&
      (restoreSectors === 0 ? overlay.read_begin === -1 :
        overlay.read_begin >= 0 && overlay.read_end > overlay.read_begin),
    `${definition.id} overlay read: forced ${overlay.forced}, ${overlay.command_frames} ` +
      `command frames (expected ${restoreSectors}), window ${overlay.read_begin}-${overlay.read_end}`);
    // M5a-S2: the START GAME summary. A fresh copy of the disk: the module
    // read (once per session), the region's art, the restore if forced, the
    // empty save record, then the level tail first.
    const summaryRecords = readSummaryRecords(path.join(outputDirectory,
      `${definition.id}-summary.jsonl`));
    const startSummary = summaryRecords.find((record) => record.kind === "start");
    const levelSummary = manifest.levelSummary;
    const summarySectors = levelSummary.code.sectors + levelSummary.art.sectorsPerRegion + 1 +
      manifest.campaign.module.sectors;
    invariant(startSummary !== undefined && startSummary.failed === 0,
      `${definition.id} did not pass a START GAME summary`);
    const firstTitle = summaryRowText(startSummary.first_screen, 0);
    const emptyPanel = [2, 3, 4, 5, 6, 7, 8].every((row) =>
      summaryRowText(startSummary.first_screen, row).slice(20).trim() === "");
    const lastRead = Math.max(...startSummary.frames.map(([, , at]) => at));
    invariant(firstTitle === START_TOP_LINE && emptyPanel &&
      interimScreenHolds(startSummary, { first: true }) &&
      summaryRowText(startSummary.final_screen, 9).includes("--") &&
      startSummary.display >= 0 &&
      startSummary.accept - startSummary.display >= 150 &&
      startSummary.ready >= startSummary.display + 150 && startSummary.ready >= lastRead &&
      startSummary.frames.every(([command]) => command === 0x52),
    `${definition.id} START GAME summary: title "${firstTitle.trim()}", interim ` +
      `${interimScreenText(startSummary)}, empty panel ` +
      `${emptyPanel}, displayed ${startSummary.display}, ready ${startSummary.ready}, ` +
      `last read ${lastRead}, FIRE accepted ${startSummary.accept}, commands ` +
      `${[...new Set(startSummary.frames.map(([command]) => command))].join(",")}`);
    const sectorReaderResult = {
      medium: medium.toUpperCase(),
      command_frames: result.sio.command_frames,
      expected_command_frames: startLevel.sectors + restoreSectors + summarySectors + menuRun.sectors + l2Sectors + regionRunSectors + contentSectors + fighterExtensionSectors + dockSectors,
      summary: {
        entry_frame: startSummary.entry,
        first_display_frame: startSummary.display,
        level_loaded_frame: startSummary.loaded,
        ready_frame: startSummary.ready,
        fire_accepted_frame: startSummary.accept,
        last_read_frame: lastRead,
        reads: startSummary.frames.length,
        title: firstTitle.trim(),
        best: summaryRowText(startSummary.final_screen, 9).trim(),
      },
      wire_retries: result.sio.wire_retries,
      level_load_frames: result.sio.level_load_end - result.sio.level_load_begin,
      level_image_verified: true,
      slot_a_verified: true,
      capital_restore_sectors: restoreSectors,
      capital_restore_frames: restoreSectors === 0 ? 0 : overlay.read_end - overlay.read_begin,
      path: "direct SIO: one command frame per sector at START GAME (summary module, " +
        "region art, capital restore if forced, save record, level tail then head)",
    };
    const bootDeadlineResult = {
      medium: medium.toUpperCase(),
      menu_frame: milestones.menu,
      frontend_poll_frame: milestones.frontend_poll,
      baseline_frames: baselineMenu,
      delta_frames: menuDelta,
      absolute_ceiling_frames: ceiling,
      warn_at_frames: baselineMenu + bootDeadline.delta_warn_frames,
      fail_at_frames: baselineMenu + bootDeadline.delta_fail_frames,
      warned: menuDeadlineWarned,
      loader_frame: milestones.loader,
      loader_baseline_frames: baselineLoader,
      loader_delta_frames: loaderDelta,
      loader_warn_at_frames: baselineLoader + bootDeadline.delta_warn_frames,
      loader_fail_at_frames: baselineLoader + bootDeadline.delta_fail_frames,
      loader_warned: loaderDeadlineWarned,
      loader_observation_frames: [loaderNearFrame, loaderFarFrame],
    };
    invariant(gameplay.game_state === 6 && gameplay.charset_address === 0x5000 &&
      gameplay.pm_base === 0x3800 && gameplay.dma_ctl === 0x3e &&
      gameplay.nmi_en === 0x80 && gameplay.vdslst === expected.gameplay_dli &&
      // M6 stage 1b: the lists' shared header precedes list A (a list's JMP
      // lands there on line 8; docs/plans/m6-gauges.md §2.2).
      gameplay.dlist >= expected.playfield_dlist_header &&
      gameplay.dlist < expected.playfield_dlist_b + expected.playfield_dlist_bytes,
    `${definition.id} did not reach the legal gameplay display/VBI path by frame ` +
      `${BOOT_GAMEPLAY_FRAME}`);
    invariant(Object.values(milestones).every((frame) => frame !== 0xffffffff) &&
      milestones.start < milestones.loader && milestones.loader < milestones.menu &&
      milestones.menu <= milestones.frontend_poll &&
      milestones.frontend_poll < milestones.gameplay_init &&
      milestones.gameplay_init <= milestones.main_loop &&
      milestones.main_loop < BOOT_GAMEPLAY_FRAME,
    `${definition.id} did not execute the complete loader-to-gameplay handoff`);
    for (const snapshot of [menu, gameplay]) {
      invariant(windowProbeHex === null || snapshot.window === windowProbeHex,
        `${definition.id} code window read-back at $${basicWindow.address.toString(16)} reads ` +
        `${snapshot.window} at frame ${snapshot.frame}, expected ${windowProbeHex}` +
        `${definition.basic ? " (BASIC enabled: the ROM may still be mapped)" : ""}`);
      invariant((snapshot.portb & 0x02) === 0x02,
        `${definition.id} PORTB bit 1 is clear at frame ${snapshot.frame}: the BASIC ROM is ` +
        "mapped over the window");
    }
    invariant(menu.dosvec === expected.start,
      `${definition.id} ATR DOSVEC does not point at the game entry`);

    // --- roadmap 4.3: the level image, and how it got there -----------------
    //
    // The gameplay snapshot is taken after START GAME, so by then the reader
    // has read the level image over the wire. It must end with the build's own
    // bytes in the level buffer.
    invariant(gameplay.level_header === levelImageHex &&
      gameplay.level_checksum === levelImageChecksum,
    `${definition.id} has the wrong level image at ` +
    `$${sectorReader.levelBuffer.address.toString(16)}: header ${gameplay.level_header} ` +
    `checksum ${gameplay.level_checksum}, expected ${levelImageHex} / ${levelImageChecksum}`);
    invariant(!l2Run || gameplay.l2_checksum===l2Checksum, `${definition.id} checked L2 image differs at gameplay entry`);
    const sio = result.sio;
    invariant(sio !== undefined, `${definition.id} recorded no SIO counters`);
    invariant(sio.wire_retries === 0,
      `${definition.id} needed ${sio.wire_retries} wire retries; the emulator's ` +
      "wire is lossless, so any retry is a reader defect");
    invariant(sio.command_frames === sectorReaderResult.expected_command_frames,
      `${definition.id} put ${sio.command_frames} command frames on the wire, ` +
      `expected exactly ${sectorReaderResult.expected_command_frames} - one per ` +
      "sector, no retries");
    invariant(sio.level_load_begin >= 0 && sio.level_load_end >= sio.level_load_begin,
      `${definition.id} did not record a level load window`);
    const loadFrames = sio.level_load_end - sio.level_load_begin;
    invariant(loadFrames <= BOOT_LEVEL_LOAD_CEILING_FRAMES,
      `${definition.id} spent ${loadFrames} frames in the level load, ceiling ` +
      `${BOOT_LEVEL_LOAD_CEILING_FRAMES}; if this is far over, the wait primitive is ` +
      "wrong, not the budget (plan §10.3)");
    const screenshots = snapshotFrames.map((frame) => {
      const screenshotPath = `${screenshotPrefix}-frame${String(frame).padStart(3, "0")}.png`;
      invariant(fs.existsSync(screenshotPath),
        `${definition.id} screenshot is missing for frame ${frame}`);
      const bytes = fs.readFileSync(screenshotPath);
      return {
        frame,
        path: path.relative(rootDirectory, screenshotPath),
        bytes: bytes.length,
        sha256: sha256(bytes),
      };
    });
    return {
      id: definition.id,
      medium: "ATR",
      cold_ram_fill: definition.fill,
      basic_enabled: definition.basic,
      artifact: {
        path: path.relative(rootDirectory, definition.path),
        absolute_path: definition.path,
        bytes: definition.artifact.bytes,
        sha256: definition.artifact.sha256,
      },
      launch: {
        emulator_path: path.resolve(emulatorPath),
        arguments: definition.arguments,
        mode: definition.mode,
      },
      snapshots: result.snapshots,
      milestones,
      boot_deadline: bootDeadlineResult,
      sector_reader: sectorReaderResult,
      screenshots,
      reset: definition.reset === true,
      force_restore: definition.forceRestore === true,
      slot_f_writers: slotFWatch.writers,
      stage2: result.stage2,
      sio_mode: SIO_MODE_REAL,
      machine: definition.compatibility ? COMPATIBILITY_MACHINE_NAME : TARGET_MACHINE_NAME,
      compatibility: definition.compatibility === true,
      reset_frame: result.reset_frame,
      blank_windows: result.blank_windows,
      passed: true,
    };
  });
  // Every window must run from its first frame to the splash, through `start`,
  // with no dirty frame. Checked after every session ran, so one report names
  // every path that shows garbage.
  const blankFailures = allSessions.flatMap(({ id, reset, blank_windows: windows }) =>
    windows.length !== (reset ? 2 : 1) ? [`${id}: ${windows.length} blank windows`] :
      windows.flatMap((window, index) => window.start < 0 || window.frames === 0 ||
        window.dirty_frames !== 0 ? [`${id} window ${index} (from frame ${window.from}, ` +
        `start ${window.start}): ${window.dirty_frames} of ${window.frames} frames show ` +
        `characters, first at frame ${window.first_dirty}, worst ${window.worst_stray_pixels} ` +
        "stray pixels"] : []));
  invariant(blankFailures.length === 0,
    `Boot smoke: frames before the splash are not blank:\n  ${blankFailures.join("\n  ")}`);
  const sessions = allSessions.filter(({ reset, force_restore: forced, compatibility }) =>
    !reset && !forced && !compatibility);
  const compatibilitySessions = allSessions.filter(({ compatibility }) => compatibility);
  const resetSessions = allSessions.filter(({ reset }) => reset);
  const forcedRestoreSessions = allSessions.filter(({ force_restore: forced }) => forced);

  const gameplayScreenshots = sessions.map((session) => ({
    artifact: session.artifact,
    sha256: session.screenshots.find(({ frame }) => frame === BOOT_GAMEPLAY_FRAME).sha256,
  }));

  const evidence = {
    emulator: "Atari800 7.1.2 PAL/XL",
    sio_mode: SIO_MODE_REAL,
    frames_observed: BOOT_GAMEPLAY_FRAME,
    duration_seconds_pal: BOOT_GAMEPLAY_FRAME / 50,
    guest_instrumentation_bytes: 0,
    cold_ram_range: "$8000-$9FFF",
    // Roadmap 4.3: what the reader actually did on each medium, so the read is
    // evidence rather than an inference from a frame delta.
    sector_reader: {
      address: sectorReader.address,
      bytes: sectorReader.bytes,
      free_bytes: sectorReader.freeBytes,
      level_buffer_address: sectorReader.levelBuffer.address,
      level_image_file: startLevel.file,
      level_image_bytes: levelImage.length,
      level_image_checksum: levelImageChecksum,
      level_image_header_hex: levelImageHex,
      verified_at_frames: [BOOT_GAMEPLAY_FRAME],
      per_session: sessions.map((session) => ({
        id: session.id, ...session.sector_reader,
      })),
      note: "Every session puts exactly one command frame per sector on the wire with " +
        "0 retries. The image at LEVEL_BUFFER is compared byte for byte against the " +
        "build's own level image.",
    },
    basic_window: {
      address: basicWindow.address,
      guard_address: basicWindow.guardAddress,
      end_exclusive: basicWindow.endExclusive,
      capacity_bytes: basicWindow.capacityBytes,
      used_bytes: basicWindow.usedBytes,
      free_bytes: basicWindow.freeBytes,
      probe_bytes: windowProbe === null ? 0 : windowProbe.length,
      probe_hex: windowProbeHex,
      window_read_back_at_frames: [BOOT_MENU_FRAME, BOOT_GAMEPLAY_FRAME],
      portb_bit1_asserted_at_frames: [BOOT_MENU_FRAME, BOOT_GAMEPLAY_FRAME],
    },
    basic_states_covered: ["-nobasic", "-basic"],
    input: `production joystick path; FIRE pressed on host frames ` +
      `${BOOT_MENU_FRAME + 1}-${BOOT_MENU_FRAME + 6}`,
    expected_addresses: expected,
    menu_snapshot_frame: BOOT_MENU_FRAME,
    gameplay_snapshot_frame: BOOT_GAMEPLAY_FRAME,
    loader_observation: {
      offset_frames: BOOT_LOADER_OBSERVE_OFFSET,
      span_frames: BOOT_LOADER_OBSERVE_SPAN,
      loader_hold_frames: LOADER_HOLD_FRAMES,
      relative_to: "milestones.loader",
    },
    deadline: {
      absolute_ceiling_frames: bootDeadline.absolute_ceiling_frames,
      delta_fail_frames: bootDeadline.delta_fail_frames,
      delta_warn_frames: bootDeadline.delta_warn_frames,
      baseline: bootDeadline.baseline,
      baseline_path: bootDeadlineRelativePath,
    },
    sessions,
    reset_sessions: resetSessions,
    // S5-1: the 130XE cold boot, a compatibility check beside the target's sessions.
    target_machine: TARGET_MACHINE_NAME,
    compatibility_sessions: compatibilitySessions,
    // M5a-S1: the capital restore run, forced on the default ATR.
    overlay: {
      slot_a: { address: overlays.slotA.address, bytes: overlays.slotA.bytes,
        checksum: capitalRunChecksum, sha256: overlays.slotA.sha256 },
      capital_vectors: { address: overlays.capitalVectors.address,
        bytes: overlays.capitalVectors.bytes, checksum: capitalTableChecksum },
      restore_run: { start_sector: capitalRun.startSector, sectors: capitalRun.sectors },
      verified_at_frames: [BOOT_GAMEPLAY_FRAME],
      forced_restore_sessions: forcedRestoreSessions.map((session) => ({
        id: session.id, ...session.sector_reader,
      })),
      note: "Every session reads slot A and the window's capital vector table back after " +
        "START GAME and compares them with the restore run and the reader's table image. " +
        "The forced session zeroes both at the reader's entry, as a boss overlay would, " +
        "and must reach gameplay with the shipped bytes back. Frames are EMULATOR.",
    },
    blank_window_rule: "every frame from power-on, and from the frame after RESET, " +
      "until the splash display after start: at most 64 visible pixels (one 8x8 cell, " +
      "the OS cursor) outside the frame's two most frequent colours",
    gameplay_frame_sha256: gameplayScreenshots,
    passed: sessions.every(({ passed }) => passed),
  };
  fs.writeFileSync(path.join(outputDirectory, "report.json"),
    `${JSON.stringify(evidence, null, 2)}\n`);
  return evidence;
}

function longestBrightStripe(image) {
  const bright = (offset) => {
    const red = image.rgb[offset];
    const green = image.rgb[offset + 1];
    const blue = image.rgb[offset + 2];
    return Math.min(red, green, blue) >= 160 &&
      Math.max(red, green, blue) - Math.min(red, green, blue) <= 48;
  };
  let horizontal = 0;
  let vertical = 0;
  for (let y = 0; y < image.height; y += 1) {
    let run = 0;
    for (let x = 0; x < image.width; x += 1) {
      run = bright((y * image.width + x) * 3) ? run + 1 : 0;
      horizontal = Math.max(horizontal, run);
    }
  }
  for (let x = 0; x < image.width; x += 1) {
    let run = 0;
    for (let y = 0; y < image.height; y += 1) {
      run = bright((y * image.width + x) * 3) ? run + 1 : 0;
      vertical = Math.max(vertical, run);
    }
  }
  return { horizontal, vertical };
}

function firstByteDifference(actual, expected) {
  const length = Math.max(actual.length, expected.length);
  for (let index = 0; index < length; index += 1) {
    if (actual[index] !== expected[index]) return index;
  }
  return -1;
}

function runMenuRasterAudit({ emulatorPath, labels, manifest, atrPath }) {
  const outputDirectory = path.join(buildDirectory, "menu-raster");
  fs.mkdirSync(outputDirectory, { recursive: true });
  // The disk LED is a host overlay, not Atari video. A checked menu reload
  // leaves it visible in early snapshots; keep the accepted raster pin intact.
  const menuSioArguments = atari800SioArguments(rootDirectory, { realSio: false });
  const menuConfigPath = path.join(outputDirectory, "atari800-menu.cfg");
  const menuConfig = fs.readFileSync(menuSioArguments[1], "utf8")
    .replace(/^SCREEN_SHOW_IO_ACTIVITY=.*\r?\n/gm, "") + "SCREEN_SHOW_IO_ACTIVITY=0\n";
  fs.writeFileSync(menuConfigPath, menuConfig);
  menuSioArguments[1] = menuConfigPath;
  const source = fs.readFileSync(path.join(rootDirectory, "src", "main.s"), "utf8");
  const expected = readStartMenuRuntimeState(source, 0);
  const expectedScreen = Buffer.from(expected.screen);
  const expectedDisplayList = Buffer.from(expected.graphics.mainMenuDisplayList);
  // The main-menu star sky (owner decision A', 2026-09-23) writes sixteen screen
  // cells and glyphs 64-71 at run time, and five stars twinkle on a 48-frame
  // cycle that runs on across menu generations. Owner decision 2026-10-01
  // (trace-clause-repairs, Q4): the audit checks the sky exactly from the asset
  // the build compiles (scripts/menu-raster-stars.mjs) and pins the raster with
  // the star cells masked, because a twinkling sky has no single raster.
  const menuStarModel = menuStarSkyModel(compileMenuStars(loadFrontendH31Definition(
    path.join(rootDirectory, "assets", "graphics", "frontend-h31.json"))));
  const expectedCharset = expectedMenuCharset(expected.graphics.frontendCharset, menuStarModel);
  // M5a-S2: the level-summary screen draws its picture with 24 glyphs in the
  // frontend charset's codes 72-95, which no frontend screen names (the highest
  // named code is 58, the stars hold 64-71) and which the asset leaves blank.
  // They stay after FIRE, so after a game the menu's charset carries the
  // played region's glyphs there - level 1, region 1, read from the ATR's own
  // art sectors. Before the first game they must still be blank.
  const summaryArt = manifest.levelSummary.art;
  const summaryRun = summaryArt.runs.find((run) => run.region === 1);
  const summaryGlyphOffset = summaryArt.layout.firstGlyphCode * 8;
  const summaryGlyphBytes = summaryArt.layout.glyphCount * 8;
  const atrBytes = fs.readFileSync(atrPath);
  const summaryRunBytes = atrBytes.subarray(16 + (summaryRun.startSector - 1) * 128,
    16 + (summaryRun.startSector - 1 + summaryRun.sectors) * 128);
  invariant(sha256(summaryRunBytes) === summaryRun.sha256,
    "the ATR's region-1 summary art does not match the build manifest");
  const expectedCharsetAfterGame = Buffer.from(expectedCharset);
  summaryRunBytes.copy(expectedCharsetAfterGame, summaryGlyphOffset,
    summaryArt.layout.glyphs, summaryArt.layout.glyphs + summaryGlyphBytes);
  invariant(expectedCharset.subarray(summaryGlyphOffset, summaryGlyphOffset + summaryGlyphBytes)
    .every((value) => value === 0), "frontend codes 72-95 are no longer blank in the asset");
  const menuStarRects = menuStarCellRects(expectedDisplayList, menuStarModel);
  // Masked raster from the menu shipped in v0.5.0 (f3f6909). VS65-158
  // measured this value across all four fills and ten checkpoints.
  const canonicalMaskedRasterSha256 =
    "e8e0e778124684e0c6f16cdba3630850edf6c20a865aa961196ba6098cdc293e";
  const residentRuntime = fs.readFileSync(path.join(
    rootDirectory, "build", "resident-runtime.bin"));
  const stageTableOffset = labels.get("boot_stage_streams") -
    manifest.residentRuntime.runAddress;
  // The table's length is the assembled table's own, not a count the gate carries:
  // 4.5M-M1 split the starfield into two streams and a fixed 5 stopped describing it.
  const stageTableBytes =
    labels.get("boot_stage_streams_end") - labels.get("boot_stage_streams");
  invariant(Number.isInteger(stageTableBytes / 6) && stageTableBytes > 0,
    `boot_stage_streams spans ${stageTableBytes} B, not a whole number of six-byte entries`);
  const stageStreamCount = stageTableBytes / 6;
  invariant(stageTableOffset >= 0 &&
    stageTableOffset + stageTableBytes <= residentRuntime.length,
    "boot_stage_streams does not lie inside the resident runtime image");
  const bootStageStreams = Array.from({ length: stageStreamCount }, (_, index) => {
    const offset = stageTableOffset + index * 6;
    return {
      source: residentRuntime.readUInt16LE(offset),
      destination: residentRuntime.readUInt16LE(offset + 2),
      bytes: residentRuntime.readUInt16LE(offset + 4),
    };
  });
  // Every figure below is manifest-owned. $4801 is the one exception: the frontend
  // charset scratch window is a fixed architectural address, not a build-derived one.
  const expectedStagedSources = [
    { name: "A2 initial source", source: manifest.a2Kernel.sourceAddress,
      destination: manifest.a2Kernel.stagingAddress, bytes: manifest.a2Kernel.bytes },
    { name: "packed ENTITY_CODE",
      source: manifest.entityEffects.packedSourceAddress,
      destination: manifest.entityEffects.stagedSourceAddress,
      bytes: manifest.entityEffects.packedBytes },
    { name: "packed pickup",
      source: manifest.entityEffects.pickupPhaseExternalChunk.stagingAddress,
      destination: 0x4801, bytes: manifest.entityEffects.pickupPhasePackedBytes },
    { name: "packed resident suffix",
      source: manifest.residentRuntime.packedSourceAddress,
      destination: manifest.residentRuntime.stagingAddress,
      bytes: manifest.residentRuntime.suffixPackedBytes },
    ...manifest.starfieldRuntime.streams.map((stream) => ({
      name: `packed starfield ${stream.id}`,
      source: stream.packedSourceAddress,
      destination: stream.stagingAddress,
      bytes: stream.packedBytes,
    })),
  ];
  const expectedBootStageStreams = expectedStagedSources.map(
    ({ source, destination, bytes }) => ({ source, destination, bytes }));
  invariant(bootStageStreams.length === expectedBootStageStreams.length,
    `boot_stage_streams assembles ${bootStageStreams.length} streams, but the manifest ` +
    `describes ${expectedBootStageStreams.length}`);
  for (const [index, assembled] of bootStageStreams.entries()) {
    const wanted = expectedBootStageStreams[index];
    invariant(JSON.stringify(assembled) === JSON.stringify(wanted),
      `boot stage stream ${index + 1} (${expectedStagedSources[index].name}) assembles ` +
      `${JSON.stringify(assembled)} but the manifest describes ${JSON.stringify(wanted)}`);
  }
  const stagedSources = bootStageStreams.map((stream, index) => ({
    name: expectedStagedSources[index].name,
    start: stream.source,
    end_exclusive: stream.source + stream.bytes,
    last_read: index + 1,
  }));
  // `copy_boot_stream = copy_boot_stream_backward` (src/main.s:1271-1275): every
  // boot preservation copy runs from the last byte down, so a record whose
  // destination sits at or above its OWN source has memmove semantics and is
  // safe however far the two intervals overlap -- packed ENTITY_CODE relies on
  // exactly that. A destination below its own source, or any intersection with
  // ANOTHER record's still-unread source, destroys bytes either way.
  const liveSourceOverwrites = [];
  for (const [index, write] of bootStageStreams.entries()) {
    const sequence = index + 1;
    const writeEnd = write.destination + write.bytes;
    for (const sourceRange of stagedSources) {
      if (sequence > sourceRange.last_read) continue;
      if (write.destination >= sourceRange.end_exclusive || writeEnd <= sourceRange.start) {
        continue;
      }
      const ownSource = sourceRange.last_read === sequence;
      if (ownSource && write.destination >= sourceRange.start) continue;
      liveSourceOverwrites.push({ sequence, source: sourceRange.name,
        reason: ownSource ? "backward copy cannot move a record down into its own source"
          : "destination covers another record's still-unread source" });
    }
  }
  invariant(liveSourceOverwrites.length === 0,
    `boot staging destroys a packed source before its final read: ${
      liveSourceOverwrites.map(({ sequence, source, reason }) =>
        `stream ${sequence} vs ${source} (${reason})`).join("; ")}`);
  const dfmcRecords = manifest.transportCapacity.manifest.parsed.records.map((record) => ({
    start_sector: record.startSector,
    sectors: record.sectorCount,
    packed_bytes: record.packedLength,
    raw_bytes: record.rawLength,
    destination: record.finalDestination,
    staging_id: record.stagingId,
  }));
  // This audit proves the main menu raster is byte-exact across four generations,
  // two media and four cold RAM fills. What it needs from the DFMC records is not
  // their layout -- which tracks the transport and so changes on every content
  // commit -- but that the transport is self-consistent and that nothing it lands
  // sits in the memory the menu owns and regenerates. Asserting the layout instead
  // made this a snapshot that had to be re-recorded by hand in four unrelated
  // commits (11c48e2, cd0db3e, 2b7f299, 10f1be2) before going stale entirely.
  const menuOwnedRanges = [
    { name: "frontend screen", start: 0x4000, end_exclusive: 0x4400 },
    { name: "frontend charset", start: 0x4800, end_exclusive: 0x4c00 },
    // L1 splits these lists between the checked MENU_OVERLAY and ENTITY_CODE.
    // Their enclosing source-label span is not a live memory range.
    ...["main_menu", "options", "top_scores", "game_over"].map((name) => ({
      name: `${name} display list`, start: labels.get(`${name}_display_list`),
      end_exclusive: labels.get(`${name}_display_list_end`),
    })),
    { name: "frontend text display list", start: labels.get("frontend_text_display_list"),
      end_exclusive: labels.get("frontend_display_lists_end") },
  ];
  const initialBootSectors = manifest.transportCapacity.initialBootSectors;
  let nextFreeSector = initialBootSectors + 1;
  for (const [index, record] of dfmcRecords.entries()) {
    const position = `DFMC record ${index + 1} of ${dfmcRecords.length}`;
    invariant(record.start_sector === nextFreeSector,
      `${position} starts at sector ${record.start_sector}, leaving a hole or an ` +
      `overlap: the previous record and the ${initialBootSectors}-sector boot block ` +
      `end at sector ${nextFreeSector - 1}, and DFMC records must be contiguous ` +
      "and ascending");
    invariant(record.sectors * 128 >= record.packed_bytes,
      `${position} claims ${record.sectors} sectors (${record.sectors * 128} B) for ` +
      `${record.packed_bytes} packed bytes, which does not fit`);
    for (const range of menuOwnedRanges) {
      const landingEnd = record.destination + record.raw_bytes;
      invariant(record.destination >= range.end_exclusive || landingEnd <= range.start,
        `${position} lands at $${record.destination.toString(16)}-` +
        `$${(landingEnd - 1).toString(16)}, inside the ${range.name} ` +
        `($${range.start.toString(16)}-$${(range.end_exclusive - 1).toString(16)}), ` +
        "which the menu owns and regenerates");
    }
    nextFreeSector = record.start_sector + record.sectors;
  }
  const occupiedSectors = manifest.transportCapacity.manifest.parsed.totalOccupiedSectors;
  invariant(nextFreeSector - 1 === occupiedSectors,
    `the DFMC records end at sector ${nextFreeSector - 1}, but the transport manifest ` +
    `declares ${occupiedSectors} occupied sectors`);
  const addressEnvironment = {
    DFMENU_GAME_STATE: `0x${labels.get("game_state").toString(16)}`,
    DFMENU_FRONTEND_SELECTION: `0x${labels.get("frontend_selection").toString(16)}`,
    DFMENU_FRONTEND_INPUT_ARMED:
      `0x${labels.get("frontend_input_armed").toString(16)}`,
    DFMENU_PC_START: `0x${labels.get("start").toString(16)}`,
    DFMENU_PC_FRONTEND_POLL: `0x${labels.get("frontend_input_poll").toString(16)}`,
    DFMENU_PC_PAUSE_LOOP:
      `0x${labels.get("pause_frontend_input_poll").toString(16)}`,
    DFMENU_MAIN_MENU_DLIST: `0x${labels.get("main_menu_display_list").toString(16)}`,
    DFMENU_FRONTEND_DLIST_END:
      `0x${labels.get("main_menu_display_list_end").toString(16)}`,
  };
  invariant(Object.values(addressEnvironment).every((value) => !value.includes("undefined")),
    "Menu-raster labels are incomplete");
  // M5a-S2: START GAME passes the level-summary screen, which waits for FIRE;
  // the summary observer presses it, as in the boot smoke and the replays.
  Object.assign(addressEnvironment, summaryTraceEnvironment(path.join(rootDirectory, "build"), labels));

  const sessions = [];
  for (const artifact of [
    { medium: "ATR", path: atrPath, args: [atrPath] },
  ]) {
    for (const fill of [0x00, 0xa5, 0x5a, 0xff]) {
      const id = `${artifact.medium.toLowerCase()}-${fill.toString(16).padStart(2, "0")}`;
      const rawPath = path.join(outputDirectory, `${id}.json`);
      const screenshotPrefix = path.join(outputDirectory, id);
      run(emulatorPath, [
        TARGET_MACHINE, "-pal", ...menuSioArguments, "-nobasic",
        "-nosound", "-turbo", "-no-video-accel", "-no-vsync", sessionMedia(artifact.path, `menu-${id}`),
      ], {
        env: {
          ...process.env,
          SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER ?? "dummy",
          ...addressEnvironment,
          DFMENU_OUTPUT: rawPath,
          DFSUMMARY_OUTPUT: path.join(outputDirectory, `${id}-summary.jsonl`),
          DFMENU_ARTIFACT: id,
          DFMENU_RAM_FILL: String(fill),
          DFMENU_CYCLES: "3",
          DFMENU_SCREENSHOT_PREFIX: screenshotPrefix,
        },
      });
      const raw = JSON.parse(fs.readFileSync(rawPath, "utf8"));
      invariant(raw.artifact === id && raw.cold_ram_fill === fill &&
        raw.completed_cycles === 3, `${id} did not complete three production transitions`);
      invariant(raw.pause_entries === 3 && raw.pause_latch_failures === 0,
        `${id} did not clear PMG graphics latches on every pause-menu entry`);
      const requiredKeys = [
        "0:3", "0:20", "0:500", "1:3", "1:20", "2:3", "2:20",
        "3:3", "3:20", "3:500",
      ];
      const snapshots = new Map(raw.snapshots.map((snapshot) =>
        [`${snapshot.generation}:${snapshot.menu_age}`, snapshot]));
      invariant(requiredKeys.every((key) => snapshots.has(key)),
        `${id} is missing complete-menu raster checkpoints`);
      const images = new Map();
      const checks = requiredKeys.map((key) => {
        const snapshot = snapshots.get(key);
        const screen = Buffer.from(snapshot.screen_hex, "hex");
        const charset = Buffer.from(snapshot.charset_hex, "hex");
        const displayLists = Buffer.from(snapshot.dlist_hex, "hex");
        const starSky = checkMenuStarSky(screen, expectedScreen, menuStarModel);
        const charsetDifference = firstByteDifference(charset,
          snapshot.generation === 0 ? expectedCharset : expectedCharsetAfterGame);
        const displayListDifference = firstByteDifference(
          displayLists.subarray(0, expectedDisplayList.length), expectedDisplayList);
        const screenshotPath = path.resolve(rootDirectory, snapshot.screenshot);
        invariant(fs.existsSync(screenshotPath), `${id} screenshot ${key} is missing`);
        const screenshotBytes = fs.readFileSync(screenshotPath);
        const screenshotSha256 = sha256(screenshotBytes);
        const image = decodeAtari800Screenshot(screenshotBytes);
        invariant(image.width === MENU_SCREENSHOT_GEOMETRY.width &&
          image.height === MENU_SCREENSHOT_GEOMETRY.height,
        `${id} ${key} screenshot is ${image.width}x${image.height}, not the ` +
          `${MENU_SCREENSHOT_GEOMETRY.width}x${MENU_SCREENSHOT_GEOMETRY.height} the star cells are mapped to`);
        images.set(key, image);
        const maskedRasterSha256 = sha256(maskedRasterBytes(image, menuStarRects));
        const stripe = longestBrightStripe(image);
        invariant(starSky.nonStarDifference === -1 && charsetDifference === -1 &&
          displayListDifference === -1,
        `${id} ${key} differs from the generated frontend asset`);
        invariant(starSky.steadyErrors.length === 0 && starSky.consistentFrames.length > 0,
          `${id} ${key} star sky does not match the generated sky at any twinkle frame ` +
          `(steady errors ${starSky.steadyErrors.map((address) =>
            `$${address.toString(16)}`).join(",") || "none"})`);
        invariant(snapshot.game_state === 1 &&
          snapshot.dlist === labels.get("main_menu_display_list") &&
          snapshot.charset_address === 0x4800 && snapshot.dma_ctl === 0x22 &&
          snapshot.nmi_en === 0x80 &&
          snapshot.vdslst === labels.get("frontend_hint_dli") &&
          snapshot.gractl === 0 && snapshot.prior === 0,
        `${id} ${key} has invalid ANTIC/GTIA frontend state`);
        invariant([snapshot.grafp0, snapshot.grafp1, snapshot.grafp2,
          snapshot.grafp3, snapshot.grafm].every((value) => value === 0),
        `${id} ${key} retained a PMG graphics latch`);
        invariant(snapshot.pmg_nonzero === 0,
          `${id} ${key} retained nonzero frontend PMG backing`);
        invariant(maskedRasterSha256 === canonicalMaskedRasterSha256,
          `${id} ${key} native raster differs from the accepted complete menu ` +
          `(star cells masked: ${maskedRasterSha256})`);
        invariant(stripe.horizontal < 32 && stripe.vertical < 32,
          `${id} ${key} contains a uniform bright stripe`);
        return {
          generation: snapshot.generation,
          menu_age: snapshot.menu_age,
          host_frame: snapshot.frame,
          screen_difference: starSky.nonStarDifference,
          charset_difference: charsetDifference,
          display_list_difference: displayListDifference,
          star_sky: {
            steady_errors: starSky.steadyErrors,
            consistent_twinkle_frames: starSky.consistentFrames,
          },
          registers: {
            sdlst: snapshot.dlist,
            chbase: snapshot.charset_address,
            dmactl: snapshot.dma_ctl,
            gractl: snapshot.gractl,
            prior: snapshot.prior,
            vscroll: snapshot.vscroll,
            hscroll: snapshot.hscroll,
            nmien: snapshot.nmi_en,
            vdslst: snapshot.vdslst,
            colpf: [snapshot.colpf0, snapshot.colpf1,
              snapshot.colpf2, snapshot.colpf3],
            colbk: snapshot.colbk,
            grafp: [snapshot.grafp0, snapshot.grafp1,
              snapshot.grafp2, snapshot.grafp3],
            grafm: snapshot.grafm,
          },
          pmg_nonzero: snapshot.pmg_nonzero,
          brightest_run: stripe,
          screenshot: path.relative(rootDirectory, screenshotPath),
          screenshot_sha256: screenshotSha256,
          masked_raster_sha256: maskedRasterSha256,
        };
      });
      // The sky moves at the designed rate: within one menu generation the tick
      // runs once per menu frame, so the twinkle frames consistent with a later
      // checkpoint include the earlier ones advanced by the age difference.
      for (const [index, check] of checks.entries()) {
        const earlier = checks[index - 1];
        if (earlier === undefined || earlier.generation !== check.generation) continue;
        const step = check.menu_age - earlier.menu_age;
        invariant(earlier.star_sky.consistent_twinkle_frames.some((frame) =>
          check.star_sky.consistent_twinkle_frames.includes(
            (frame + step) % menuStarModel.phaseFrames)),
        `${id} star sky did not advance ${step} twinkle frames between ` +
          `${earlier.generation}:${earlier.menu_age} and ${check.generation}:${check.menu_age}`);
      }
      // Self-check of the screenshot geometry the mask relies on: a pixel that
      // differs between two checkpoints of this session must be a star pixel.
      const reference = images.get(requiredKeys[0]);
      for (const [key, image] of images) {
        for (let offset = 0; offset < image.indices.length; offset += 1) {
          if (image.indices[offset] === reference.indices[offset]) continue;
          const x = offset % image.width;
          const y = Math.floor(offset / image.width);
          invariant(insideStarCell(menuStarRects, x, y),
            `${id} ${key} pixel (${x},${y}) differs from ${requiredKeys[0]} outside every ` +
            "star cell: the screenshot geometry the mask uses is wrong");
        }
      }
      sessions.push({
        id,
        medium: artifact.medium,
        cold_ram_fill: fill,
        artifact: {
          path: path.relative(rootDirectory, artifact.path),
          bytes: fs.statSync(artifact.path).size,
          sha256: sha256(fs.readFileSync(artifact.path)),
        },
        raw_trace: path.relative(rootDirectory, rawPath),
        first_complete_menu_frame: checks[0].host_frame,
        transitions_completed: raw.completed_cycles,
        pause_entries: raw.pause_entries,
        pause_latch_failures: raw.pause_latch_failures,
        checks,
        passed: true,
      });
    }
  }
  const report = {
    emulator: "Atari800 7.1.2 PAL/XL",
    sio_mode: SIO_MODE_PATCHED,
    launch_arguments: [TARGET_MACHINE, "-pal", ...menuSioArguments
      .map((argument) => (path.isAbsolute(argument) ? PINNED_CONFIG : argument)), "-nobasic",
    "-nosound", "-turbo", "-no-video-accel", "-no-vsync"],
    guest_instrumentation_bytes: 0,
    cold_ram_range: "$8000-$9FFF",
    cold_ram_fills: [0x00, 0xa5, 0x5a, 0xff],
    input: "production FIRE and OPTION/joystick pause-quit path",
    menu_generations_per_session: 4,
    gameplay_to_menu_transitions_per_session: 3,
    minimum_stable_menu_frames: 500,
    expected: {
      screen: "$4000-$43FF generated main-menu state; star cells checked against the generated sky",
      charset: "$4800-$4BFF generated frontend charset with the eight star glyphs 64-71",
      star_sky: {
        stars: menuStarModel.stars.length,
        twinkling: menuStarModel.stars.filter((star) => star.twinkles).length,
        phase_frames: menuStarModel.phaseFrames,
        cells_inside_screenshot: menuStarRects.length,
        screenshot_geometry: MENU_SCREENSHOT_GEOMETRY,
      },
      display_list: `$${labels.get("main_menu_display_list").toString(16)}`,
      canonical_masked_raster_sha256: canonicalMaskedRasterSha256,
      raster_mask: "palette index 0 over every star cell inside the screenshot",
      screen_sha256: sha256(expectedScreen),
      charset_sha256: sha256(expectedCharset),
      display_list_sha256: sha256(expectedDisplayList),
    },
    memory_audit: {
      boot_stage_streams: bootStageStreams,
      dfmc_records: dfmcRecords,
      ranges: {
        frontend_screen: { start: 0x4000, end_exclusive: 0x4400 },
        gameplay_charset: { start: 0x4400, end_exclusive: 0x4800 },
        frontend_charset: { start: 0x4800, end_exclusive: 0x4c00 },
        glue_transport: { start: manifest.integrationGlue.transportAddress,
          end_exclusive: manifest.integrationGlue.transportAddress +
            manifest.integrationGlue.bytes },
        glue_final: { start: manifest.integrationGlue.finalAddress,
          end_exclusive: manifest.integrationGlue.finalAddress +
            manifest.integrationGlue.bytes },
        broadside: { start: manifest.broadsideRuntime.runAddress,
          end_exclusive: manifest.broadsideRuntime.runAddress +
            manifest.broadsideRuntime.bytes },
        post_loader_workspace: { start: 0x7810, end_exclusive: 0x8000 },
        glue_holding: { start: manifest.integrationGlue.holdingAddress,
          end_exclusive: manifest.integrationGlue.holdingAddress +
            manifest.integrationGlue.bytes },
        entity_state_bss: { start: manifest.entityEffects.stateAddress,
          end_exclusive: manifest.entityEffects.stateAddress +
            manifest.entityEffects.stateBytes },
        pickup_phase_bank: { start: manifest.entityEffects.pickupPhaseBankAddress,
          end_exclusive: manifest.entityEffects.pickupPhaseBankAddress +
            manifest.entityEffects.pickupPhaseBankBytes },
        pickup_code: { start: manifest.entityEffects.pickupCodeAddress,
          end_exclusive: manifest.entityEffects.pickupCodeAddress +
            manifest.entityEffects.pickupCodeBytes },
        a2_runtime: { start: manifest.a2Kernel.runAddress,
          end_exclusive: manifest.a2Kernel.runAddress + manifest.a2Kernel.bytes },
        entity_code: { start: manifest.entityEffects.codeRunAddress,
          end_exclusive: manifest.entityEffects.codeRunAddress +
            manifest.entityEffects.codeBytes },
        main_menu_display_list: { start: labels.get("main_menu_display_list"),
          end_exclusive: labels.get("main_menu_display_list_end") },
        director: { start: manifest.directorRuntime.runAddress,
          end_exclusive: manifest.directorRuntime.endExclusive },
      },
      menu_owned_ranges: menuOwnedRanges,
      entity_packed_source: {
        start: manifest.entityEffects.packedSourceAddress,
        end_exclusive: manifest.entityEffects.initialPackedSourcesEndExclusive,
        staged_start: manifest.entityEffects.stagedSourceAddress,
        staged_end_exclusive: manifest.entityEffects.stagedEndExclusive,
        source_to_staging_margin_bytes:
          manifest.entityEffects.sourceToStagingMarginBytes,
        staging_to_broadside_margin_bytes:
          manifest.entityEffects.stagingToBroadsideMarginBytes,
        released_before_starfield_expansion:
          manifest.entityEffects.stagingLifecycle.stagingReleasedBeforeStarfieldExpansion,
      },
      staged_source_lifetimes: stagedSources,
      glyph_126_127: {
        gameplay_charset_addresses: [0x47f0, 0x47ff],
        frontend_charset_addresses: [0x4bf0, 0x4bff],
        frontend_max_used_glyph: 63,
        separate_charsets: true,
        frontend_full_charset_restored: true,
      },
      live_source_overwrites: liveSourceOverwrites,
      no_live_source_overwrite: liveSourceOverwrites.length === 0,
      passed: true,
    },
    sessions,
    passed: sessions.every(({ passed }) => passed),
  };
  const buildReportPath = path.join(outputDirectory, "report.json");
  const durableReportPath = path.join(rootDirectory, "docs", "menu-raster-trace.json");
  const reportBytes = `${JSON.stringify(report, null, 2)}\n`;
  fs.writeFileSync(buildReportPath, reportBytes);
  fs.writeFileSync(durableReportPath, reportBytes);
  return { report, buildReportPath, durableReportPath };
}

function main() {
  const capitalEntryOnly=process.argv.includes('--capital-entry-only');
  const sourceDirectory = path.resolve(argumentValue("atari800-source") ??
    process.env.ATARI800_TRACE_SOURCE ?? "/tmp/atari800-7.1.2");
  const shouldPrepare = process.argv.includes("--prepare");
  const bootFrontendOnly = process.argv.includes("--boot-frontend-only");
  const bootSmokeOnly = bootFrontendOnly || process.argv.includes("--boot-smoke-only");
  const menuRasterOnly = process.argv.includes("--menu-raster-only");
  const capitalPlayerCollisionOnly = process.argv.includes("--capital-player-collision-only");
  const broadsideTransientOnly = process.argv.includes("--broadside-transient-only");
  const earlyEnemyOnly = process.argv.includes("--early-enemy-only");
  const raiderFormationOnly = process.argv.includes("--raider-formation-only");
  const raiderSectorOnly = process.argv.includes("--raider-sector-only");
  const pairShotOnly = process.argv.includes("--pairshot-only");
  const pairShotStaleOnly = process.argv.includes("--pairshot-stale-only");
  const raiderRemnantOnly = process.argv.includes("--raider-remnant-only");
  const raiderFirstWriterOnly = process.argv.includes("--raider-first-writer-only");
  const playerPairShotSpeedOnly = process.argv.includes("--player-pairshot-speed-only");
  const playerPairShotReentryOnly = process.argv.includes("--player-pairshot-reentry-only");
  const boosterAdmissionOnly = process.argv.includes("--booster-admission-only");
  const effectsStaggerOnly = process.argv.includes("--effects-stagger-only");
  const debrisSlot0BaselineOnly = process.argv.includes("--debris-slot0-baseline-only");
  const debrisGateOnly = process.argv.includes("--debris-gate-only");
  const skipBootSmoke = process.argv.includes("--skip-boot-smoke");
  const tracePreflightOnly = process.argv.includes("--trace-preflight-only");
  const reuseExistingTraces = process.argv.includes("--reuse-existing-traces");
  // Light multiplicity plan §4.3.
  const lightTrace = process.argv.includes("--light-trace");
  // feat/interceptor-standoff: --hit-trace, a diagnostic run's hit
  // attribution (scripts/measure-interceptor-hits.mjs): the Light slots'
  // CSV as --light-trace writes it (never the ceiling poke) and every hostile
  // shot's rows without the observer's anomaly stop.
  const hitTrace = process.argv.includes("--hit-trace");
  const lightCeiling = argumentValue("light-ceiling");
  const smokeFramesArgument = argumentValue("smoke-frames");
  const smokeFrames = smokeFramesArgument === undefined ? null : Number(smokeFramesArgument);
  const smokeDifficulty = Number(argumentValue("smoke-difficulty") ?? 2);
  const onlySession = argumentValue("only-session");
  const activeFrames = Number(argumentValue("active-frames") ?? 0);
  invariant(Number.isInteger(activeFrames) && activeFrames >= 0 && activeFrames <= 1800,
    "--active-frames must be an integer from 0 to 1800");
  const pickupFenceTrace = process.argv.includes("--pickup-fence-trace");
  invariant(smokeFrames === null || Number.isInteger(smokeFrames) && smokeFrames > 0,
    "--smoke-frames must be a positive integer");
  invariant(Number.isInteger(smokeDifficulty) && smokeDifficulty >= 0 && smokeDifficulty <= 2,
    "--smoke-difficulty must be 0, 1, or 2");
  if (shouldPrepare) prepareAtari800(sourceDirectory);

  const emulatorPath = path.join(sourceDirectory, "src", "atari800");
  invariant(fs.existsSync(emulatorPath),
    `Instrumented Atari800 is missing: ${emulatorPath}; rerun with --prepare`);
  assertTraceEmulatorFresh(sourceDirectory, headerPath);
  // --artifacts=build/level-N-sM: a focused, diagnostic run of a debug-route
  // build, which reads and writes only inside that directory.
  const layout = traceArtifactLayout(rootDirectory, argumentValue("artifacts"));
  const bootArtifacts = argumentValue("boot-artifacts");
  if (bootArtifacts !== undefined) {
    invariant(bootSmokeOnly && argumentValue("artifacts") === undefined,
      "--boot-artifacts requires --boot-smoke-only and no --artifacts");
    const directory = path.resolve(rootDirectory, bootArtifacts);
    invariant(directory.startsWith(path.join(rootDirectory, "build") + path.sep),
      "Boot diagnostic artifacts must be inside build/");
    layout.inputDirectory = layout.distDirectory = directory;
    layout.outputDirectory = path.join(directory, "runtime-wall-trace");
  }
  buildDirectory = layout.outputDirectory;
  traceInputDirectory = layout.inputDirectory;
  const labelPath = path.join(layout.inputDirectory, "void-strike-65.lbl");
  const manifestPath = path.join(layout.distDirectory, "void-strike-65-manifest.json");
  const bootPath = path.join(layout.distDirectory, "void-strike-65-boot.bin");
  const atrPath = path.join(layout.distDirectory, "void-strike-65.atr");
  for (const requiredPath of [labelPath, manifestPath, bootPath, atrPath]) {
    invariant(fs.existsSync(requiredPath), `Build input is missing: ${requiredPath}`);
  }
  const labels = parseViceLabels(fs.readFileSync(labelPath, "utf8"));
  const glueLabelPath = path.join(layout.inputDirectory, "integration-glue.lbl");
  invariant(fs.existsSync(glueLabelPath),
    "Integration-glue labels are missing");
  const glueLabels = parseViceLabels(fs.readFileSync(glueLabelPath, "utf8"));
  const directorLabelPath = path.join(layout.inputDirectory, "encounter-director.lbl");
  invariant(fs.existsSync(directorLabelPath),
    `Director labels are missing: ${directorLabelPath}`);
  const directorLabels = parseViceLabels(fs.readFileSync(directorLabelPath, "utf8"));
  const collisionLabelPath = path.join(layout.inputDirectory, "capital-player-collision.lbl");
  invariant(fs.existsSync(collisionLabelPath), "Capital/player collision labels are missing");
  const collisionLabels = parseViceLabels(fs.readFileSync(collisionLabelPath, "utf8"));
  // Music v2 §1.4: the gameplay music player links on its own into the level image.
  const gameplayMusicLabelPath = path.join(layout.inputDirectory, "gameplay-music.lbl");
  invariant(fs.existsSync(gameplayMusicLabelPath), "Gameplay music labels are missing");
  const gameplayMusicLabels = parseViceLabels(fs.readFileSync(gameplayMusicLabelPath, "utf8"));
  // Light multiplicity step 1b: the Light ASM kernel is its own link.
  const kernelLabelPath = path.join(layout.inputDirectory, "light-kernel.lbl");
  const kernelLabels = fs.existsSync(kernelLabelPath)
    ? parseViceLabels(fs.readFileSync(kernelLabelPath, "utf8")) : new Map();
  const manifestBytes = fs.readFileSync(manifestPath);
  const manifest = JSON.parse(manifestBytes);
  invariant(layout.variant !== null || ["candidate", "release"].includes(manifest.buildVariant) ||
    (bootFrontendOnly && bootArtifacts !== undefined && manifest.godMode === true),
    "Runtime trace requires candidate or final release artifacts");
  assertDiagnosticRun(layout, manifest, process.argv.slice(2));
  const permanentEntryRun=capitalEntryOnly||[...capitalEntrySessions,...spreadCapitalSessions].some(s=>s.id===onlySession)||
    (onlySession===undefined&&smokeFrames===null&&!process.argv.some(a=>a.endsWith('-only')));
  if(permanentEntryRun)run(process.execPath,[path.join(scriptDirectory,'l2-observer-images.mjs'),layout.inputDirectory]);
  const runtimeArtifacts = runtimeArtifactSet({
    boot: fs.readFileSync(bootPath),
    atr: fs.readFileSync(atrPath),
  });
  for (const [name, artifactPath] of [["void-strike-65-boot.bin", bootPath],
    ["void-strike-65.atr", atrPath]]) {
    runtimeArtifacts[name].path = path.relative(rootDirectory, artifactPath);
  }
  runtimeArtifacts["void-strike-65-manifest.json"] = {
    path: path.relative(rootDirectory, manifestPath),
    bytes: manifestBytes.length,
    sha256: sha256(manifestBytes),
  };
  for (const name of runtimeArtifactNames) {
    invariant(manifest.artifacts?.[name]?.bytes === runtimeArtifacts[name].bytes &&
      manifest.artifacts?.[name]?.sha256 === runtimeArtifacts[name].sha256,
    `Candidate manifest does not match ${name}`);
  }
  const addressEnvironment = {};
  // Optional for pre-H11 reference builds. Infer the intended profile source,
  // not the renderer's cached operand: a bad install must still fail the gate.
  if(directorLabels.has('_enemy_c_heavy_look_colour')) {
    addressEnvironment.DFTRACE_HEAVY_LOOK_FLAGS = `0x${labels.get('M3H_BODY_FLAGS').toString(16)}`;
    addressEnvironment.DFTRACE_HEAVY_LOOK_BODY = `0x${(manifest.levelDef.payload.blockAddress+HEAVY_LOOK_OFFSET).toString(16)}`;
  }
  if(directorLabels.has('_enemy_c_heavy_visual_claim')) {
    addressEnvironment.DFTRACE_HEAVY_DAMAGE_STAGES = '0x'+labels.get('M3H_DAMAGE_STAGE').toString(16);
    addressEnvironment.DFTRACE_HEAVY_DAMAGE_HOLES = '0x'+directorLabels.get('heavy_damage_holes').toString(16);
  }
  for (const [environmentName, labelName] of Object.entries(traceLabels)) {
    const address = labels.get(labelName) ?? glueLabels.get(labelName);
    invariant(Number.isInteger(address), `Trace label ${labelName} is missing`);
    addressEnvironment[environmentName] = `0x${address.toString(16)}`;
  }
  for (const [environmentName, labelName] of Object.entries({
    DFTRACE_PC_DIRECTOR_WORLD: "director_world_row_tick",
    DFTRACE_PC_DIRECTOR_REQUEST: "director_request",
    DFTRACE_PC_DIRECTOR_EVENT: "director_try_event",
    DFTRACE_SECTOR_ROW: "_sector_row_lo",
    // data/w2-lights: the Light slots' state and archetype arrays.
    DFTRACE_LIGHT_STATE: "_light_state",
    DFTRACE_LIGHT_ARCHETYPE: "_light_archetype",
  })) {
    const address = directorLabels.get(labelName);
    invariant(Number.isInteger(address), `Director trace label ${labelName} is missing`);
    addressEnvironment[environmentName] = `0x${address.toString(16)}`;
  }
  // S4b.4 (W1): the Director's sector index, STATE_SECTOR at $80F6
  // (src/c/director.c; src/encounter-director.s names it STATE_PHASE).
  addressEnvironment.DFTRACE_DIRECTOR_SECTOR = "0x80f6";
  // Music v2 §1.4: the gameplay music player is its own link inside the
  // per-level image, so its tick PC comes from that link's label file.
  for (const [environmentName, labelName] of Object.entries({
    DFTRACE_PC_MUSIC_TICK: "music_tick_gameplay",
  })) {
    const address = gameplayMusicLabels.get(labelName);
    invariant(Number.isInteger(address), `Gameplay music trace label ${labelName} is missing`);
    addressEnvironment[environmentName] = `0x${address.toString(16)}`;
  }
  for (const [environmentName, labelName] of Object.entries({
    DFTRACE_PC_CAPITAL_PLAYER_AABB_HIT: "capital_player_collision_hit",
    DFTRACE_PC_CAPITAL_PLAYER_AABB_MISS: "capital_player_collision_miss",
  })) {
    const address = collisionLabels.get(labelName);
    invariant(Number.isInteger(address), `Collision trace label ${labelName} is missing`);
    addressEnvironment[environmentName] = `0x${address.toString(16)}`;
  }
  // M5a-S1 (docs/plans/m5-loading-boss.md §4.7), harness only: with
  // --force-overlay-restore every replay starts after a forced capital restore
  // (slot A marked overlaid and zeroed at the reader's entry). The read lands
  // before gameplay, so a replay's PAL figures must not move.
  if (process.argv.includes("--force-overlay-restore")) {
    const readerLabelFile = fs.readFileSync(
      path.join(layout.inputDirectory, "sector-reader.lbl"), "utf8");
    const readerLabel = (name) => {
      const match = new RegExp(`^al\\s+([0-9a-f]+)\\s+\\.${name}$`, "im").exec(readerLabelFile);
      invariant(match, `sector reader label ${name} is missing`);
      return Number.parseInt(match[1], 16);
    };
    const overlays = manifest.overlays;
    invariant(overlays?.slotA && overlays?.capitalVectors, "the manifest has no overlay slot");
    addressEnvironment.DFTRACE_FORCE_OVERLAY_RESTORE = [
      readerLabel("sr_slot_a_overlaid"), readerLabel("sector_reader_start_gameplay"),
      overlays.slotA.address, overlays.slotA.bytes,
      overlays.capitalVectors.address, overlays.capitalVectors.bytes,
    ].map((value) => value.toString(16)).join(":");
  }
  const capitalSoundTimer = labels.get("CAPITAL_EXPLOSION_SOUND_TIMER");
  invariant(Number.isInteger(capitalSoundTimer),
    "Trace label CAPITAL_EXPLOSION_SOUND_TIMER is missing");
  addressEnvironment.DFTRACE_ENGINE_TIMER = `0x${(capitalSoundTimer + 1).toString(16)}`;
  addressEnvironment.DFTRACE_ENGINE_PHASE = `0x${(capitalSoundTimer + 2).toString(16)}`;
  const broadState = labels.get("BROAD_STATE");
  invariant(Number.isInteger(broadState), "Trace label BROAD_STATE is missing");
  addressEnvironment.DFTRACE_BROAD_SCHEDULE_TIMER =
    `0x${(broadState + 27).toString(16)}`;
  addressEnvironment.DFTRACE_BROAD_SCHEDULE_INDEX =
    `0x${(broadState + 28).toString(16)}`;
  addressEnvironment.DFTRACE_BROAD_VISIBLE_SCROLLS =
    `0x${(broadState + 47).toString(16)}`;
  const sectorState = labels.get("CAPITAL_SECTOR_STATE");
  invariant(Number.isInteger(sectorState), "Trace label CAPITAL_SECTOR_STATE is missing");
  addressEnvironment.DFTRACE_CAPITAL_DRAIN_ROWS =
    `0x${(sectorState + 1).toString(16)}`;
  addressEnvironment.DFTRACE_CORRIDOR_PHASE_HI =
    `0x${labels.get("CORRIDOR_PHASE_HI").toString(16)}`;
  addressEnvironment.DFTRACE_LOADER_REPEAT_VALUE =
    `0x${labels.get("loader_repeat_value").toString(16)}`;
  addressEnvironment.DFTRACE_ACTIVE_GAMEPLAY_FRAME_LO = "0x4ff8";
  addressEnvironment.DFTRACE_ENEMY_Y = `0x${labels.get("ENEMY_Y").toString(16)}`;
  addressEnvironment.DFTRACE_DIRECTOR_STATE = "0x80f6";
  // M5b-S3 (correction 10): the boss DLI and the boss state, gated on the
  // reader's slot-A flag (capital code holds those addresses otherwise), and
  // the window's boss entry, whose frame is the exempt transition.
  {
    const bossLabelPath = path.join(layout.inputDirectory, "boss.lbl");
    const readerLabelPath = path.join(layout.inputDirectory, "sector-reader.lbl");
    if (fs.existsSync(bossLabelPath)) {
      const bossLabels = parseViceLabels(fs.readFileSync(bossLabelPath, "utf8"));
      const readerLabels = parseViceLabels(fs.readFileSync(readerLabelPath, "utf8"));
      const hex = (map, name) => {
        const value = map.get(name);
        invariant(Number.isInteger(value), `boss trace label ${name} is missing`);
        return `0x${value.toString(16)}`;
      };
      addressEnvironment.DFTRACE_BOSS_FLAG = hex(readerLabels, "sr_slot_a_overlaid");
      addressEnvironment.DFTRACE_L2_READ_RUN = hex(readerLabels,"sector_reader_read_run");
      addressEnvironment.DFTRACE_L2_OWNERSHIP=path.join(layout.inputDirectory,"l2-ownership.bin");
      addressEnvironment.DFTRACE_BOSS_PHASE = hex(bossLabels, "_boss_phase");
      addressEnvironment.DFTRACE_PC_BOSS_DLI = hex(bossLabels, "boss_dli");
      // feat/boss-art: the row palette's switch handler and its landing.
      addressEnvironment.DFTRACE_PC_BOSS_PAL_DLI = hex(bossLabels, "boss_pal_dli");
      addressEnvironment.DFTRACE_PC_BOSS_PAL_LANDED = hex(bossLabels, "boss_pal_landed");
      addressEnvironment.DFTRACE_PC_BOSS_ENTER = hex(directorLabels, "_asm_boss_enter");
      addressEnvironment.DFTITLE_FROM = hex(labels, "boss_enter_head");
      addressEnvironment.DFTITLE_STORE = hex(bossLabels, "banner_display_on");
      // S5-1: the install's arrival in the main loop (the HUD row's second look).
      addressEnvironment.DFTRACE_PC_MAIN_LOOP = hex(labels, "main_loop");
      addressEnvironment.DFSUMMARY_SCORE_BOSS = hex(bossLabels, "boss_module_scored");
      addressEnvironment.DFSUMMARY_DEFEAT_PC = hex(bossLabels, "boss_death_read");
      addressEnvironment.DFSUMMARY_DEFEAT_PHASE = hex(bossLabels, "_boss_phase");
      const deathLabels = parseViceLabels(fs.readFileSync(path.join(layout.inputDirectory, "boss-death.lbl"), "utf8"));
      addressEnvironment.DFSUMMARY_DEATH_ENGINE = hex(deathLabels, "death_entry");
      addressEnvironment.DFSUMMARY_DEATH_HANDOFF = hex(deathLabels, "death_handoff");
      // M5b-S4b: the lasers' states and shown HPOS, and the laser's damage call.
      addressEnvironment.DFTRACE_LASER_STATE = hex(bossLabels, "boss_laser_state");
      addressEnvironment.DFTRACE_LASER_HPOS = hex(bossLabels, "boss_laser_hpos");
      addressEnvironment.DFTRACE_PC_LASER_DAMAGE = hex(bossLabels, "boss_laser_damage");
      // feat/boss-banners (decision AY): the entry's reads of the boss data
      // start at the banner's (banner_reads, before the boss code and slot E
      // are read); slot A's head is no longer run. The boss-path driver and
      // slot E's hull-map clause open there, where they opened at boss_head.
      addressEnvironment.DFTRACE_PC_BOSS_HEAD = hex(bossLabels, "banner_reads");
      addressEnvironment.DFTRACE_BOSS_SHOWN_POS = hex(bossLabels, "boss_shown_pos");
      // S5-2: the finale's byte (the boss_finale / boss_spawns columns).
      addressEnvironment.DFTRACE_BOSS_FINALE = hex(bossLabels, "_boss_finale");
      addressEnvironment.DFTRACE_BOSS_ARMOUR_LEFT = hex(bossLabels, "_boss_armour_left");
      // M6 stage 1: the VOID LANCE's reticle (the Heavy body model, the
      // lance_reticle column) and the window tail's watch from the window's end.
      if (bossLabels.has("lance_y")) {
        addressEnvironment.DFTRACE_LANCE_Y = hex(bossLabels, "lance_y");
        addressEnvironment.DFTRACE_LANCE_SHAPE = hex(bossLabels, "lance_shape");
        // The owner's brief of 2026-10-20 (§BF): the charge, beam and stock
        // columns, and the "-lance" bots' view of them.
        addressEnvironment.DFTRACE_LANCE_CHARGE = hex(bossLabels, "_lance_charge");
        addressEnvironment.DFTRACE_LANCE_BEAM = hex(bossLabels, "lance_beam");
        addressEnvironment.DFTRACE_LANCE_READY = hex(bossLabels, "lance_ready");
        addressEnvironment.DFTRACE_LANCE_MODULE = hex(bossLabels, "_lance_module");
        // Journal §BH 2: which mark P1 holds (the reticle and enemy-PMG clauses).
        if (bossLabels.has("lance_hollow")) addressEnvironment.DFTRACE_LANCE_HOLLOW = hex(bossLabels, "lance_hollow");
        // The lance-script diagnostic bots' journal (DFTRACE_LANCE_JOURNAL).
        if (bossLabels.has("_lance_meter_lo")) {
          addressEnvironment.DFTRACE_LANCE_METER_LO = hex(bossLabels, "_lance_meter_lo");
          addressEnvironment.DFTRACE_LANCE_METER_HI = hex(bossLabels, "_lance_meter_hi");
          addressEnvironment.DFTRACE_LANCE_TRIG = hex(bossLabels, "_lance_trig");
        }
      }
      if (manifest.boss?.lance !== undefined) {
        addressEnvironment.DFWATCH_TAIL_START = `0x${manifest.boss.lance.windowEnd.toString(16)}`;
      }
      // feat/boss-r1-tuning: the boss-aim policy reads the controller's state.
      addressEnvironment.DFTRACE_BOSS_HP = hex(bossLabels, "_boss_hp");
      addressEnvironment.DFTRACE_BOSS_KIND = hex(bossLabels, "_boss_kind");
      addressEnvironment.DFTRACE_BOSS_ALIVE = hex(bossLabels, "_boss_alive_lo");
      addressEnvironment.DFTRACE_BOSS_EXPOSED = hex(bossLabels, "_boss_exposed_lo");
      addressEnvironment.DFTRACE_BOSS_COUNT = hex(bossLabels, "_boss_count");
      addressEnvironment.DFTRACE_BOSS_MODULE_TABLE = hex(bossLabels, "_boss_module_table");
      // S5-3: the column map, so the boss-aim policy sees a force field.
      addressEnvironment.DFTRACE_BOSS_COLUMN_MAP = hex(bossLabels, "boss_column_map");
      // S5-3: the field's state and tables (region 3's block), its row's cells.
      const fieldRegion = manifest.boss?.regions?.find((region) => region.field !== null && region.field !== undefined);
      if (bossLabels.has("field_half") && fieldRegion !== undefined) {
        addressEnvironment.DFTRACE_FIELD_HALF = hex(bossLabels, "field_half");
        addressEnvironment.DFTRACE_FIELD_FROM = hex(bossLabels, "field_from");
        addressEnvironment.DFTRACE_FIELD_END = hex(bossLabels, "field_end");
        addressEnvironment.DFTRACE_FIELD_ROW_CELLS = `0x${fieldRegion.field.rowCells.toString(16)}`;
        addressEnvironment.DFTRACE_FIELD_CODE = `0x${fieldRegion.field.code.toString(16)}`;
      }
      // S5-4: the level id (which region's code is in slot F) and region 4's
      // gravity well's state, when the disk carries it.
      addressEnvironment.DFTRACE_BOSS_LEVEL_ID = `0x${(bossLabels.get("_boss_level") + 3).toString(16)}`;
      // feat/boss-order-scale: the observers follow the boss order (the
      // manifest's regions), not the level ranges of today's order.
      for (const [name, feature] of [["RAIL", "rails"], ["FIELD", "field"], ["GRAVITY", "gravity"]]) {
        const slot = (manifest.boss?.regions ?? []).findIndex((region) => region[feature]);
        if (slot >= 0) addressEnvironment[`DFTRACE_${name}_REGION`] = `0x${(slot + 1).toString(16)}`;
      }
      // fix/r4-immobile: the region's motion byte, so the boss-aim policy
      // leads its aim only for a drifting band (region 4 is still).
      addressEnvironment.DFTRACE_BOSS_MOTION_STEP = `0x${(BOSS_TABLES_ADDRESS + BOSS_TABLE.framesPerStep).toString(16)}`;
      if (bossLabels.has("gravity_on")) {
        addressEnvironment.DFTRACE_GRAVITY_ON = hex(bossLabels, "gravity_on");
        addressEnvironment.DFTRACE_GRAVITY_COLUMN = hex(bossLabels, "boss_m0_hpos");
      }
      // S5-5: region 2's rails' state, when the disk carries them.
      if (bossLabels.has("rail_state")) {
        addressEnvironment.DFTRACE_RAIL_STATE = hex(bossLabels, "rail_state");
        addressEnvironment.DFTRACE_RAIL_SCRATCH = hex(bossLabels, "rail_scratch");
        // S5-5 Phase B: the bays (the manifest's rails.sides[].bay, hangar).
        const railRegion = manifest.boss?.regions?.find((region) => region.rails !== undefined && region.rails !== null);
        const bays = railRegion?.rails?.sides?.map((side) => side.bay);
        if (bays?.every((bay) => bay !== undefined) && railRegion.hangar !== undefined) {
          const cell = (column, row) => `0x${(BOSS_BAND_A_ADDRESS + row * BOSS_BAND_COLUMNS + column).toString(16)}`;
          const planeLine = (row) => `0x${(labels.get("MISSILES") + BOSS_BAND_TOP_Y + 8 * row).toString(16)}`;
          addressEnvironment.DFTRACE_BAY_L_CELL = cell(bays[0].x, bays[0].armourRow);
          addressEnvironment.DFTRACE_BAY_R_CELL = cell(bays[1].x, bays[1].armourRow);
          addressEnvironment.DFTRACE_BAY_DOORS_CELL = cell(railRegion.hangar.doorsX, railRegion.hangar.doorsRow);
          addressEnvironment.DFTRACE_BAY_L_COLUMN = String(bays[0].x);
          addressEnvironment.DFTRACE_BAY_R_COLUMN = String(bays[1].x);
          addressEnvironment.DFTRACE_BOSS_STOP_Y = hex(bossLabels, "boss_stop_y");
          addressEnvironment.DFTRACE_BAY_PLANE_CANNON = planeLine(railRegion.rails.rowFirst);
          addressEnvironment.DFTRACE_BAY_PLANE_ARMOUR = planeLine(bays[0].armourRow);
          addressEnvironment.DFTRACE_B2_MISSILE = hex(bossLabels, "b2_missile");
          if (railRegion.hangar.jamb !== null) {
            addressEnvironment.DFTRACE_RAIL_JAMB_MAP = `0x${(bossLabels.get("boss_column_map") + railRegion.hangar.jamb).toString(16)}`;
          }
        }
      }
    }
  }

  const summaryEnvironment = summaryTraceEnvironment(layout.inputDirectory, labels);
  // M5a-S2 (Q16): no session may write the published ATR. Its bytes are
  // fixed here and compared after the boot smoke and after the replays.
  const publishedAtrBytes = fs.readFileSync(atrPath);
  const assertPublishedAtrUntouched = (stage) => invariant(
    fs.readFileSync(atrPath).equals(publishedAtrBytes),
    `${path.relative(rootDirectory, atrPath)} changed during the ${stage}: a session wrote to ` +
      "the published disk instead of its copy");

  if (tracePreflightOnly) {
    const observerSymbols = tracePcSymbols(fs.readFileSync(emulatorPath));
    const generatedSymbols = new Set(Object.keys(addressEnvironment)
      .filter((name) => name.startsWith("DFTRACE_PC_")));
    const observerHasDynamicProfiles = observerSymbols.delete("DFTRACE_PC_PROFILE");
    const generatedProfiles = [...generatedSymbols]
      .filter((name) => /^DFTRACE_PC_PROFILE\d+$/.test(name));
    for (const name of generatedProfiles) generatedSymbols.delete(name);
    invariant(observerHasDynamicProfiles &&
      generatedProfiles.length === traceProfileLabels.length,
    "Trace profile binding family is incomplete");
    const missingFromGenerator = [...observerSymbols]
      .filter((name) => !generatedSymbols.has(name)).sort();
    const missingFromObserver = [...generatedSymbols]
      .filter((name) => !observerSymbols.has(name)).sort();
    invariant(missingFromGenerator.length === 0 && missingFromObserver.length === 0,
      `Trace PC binding mismatch: observer-only=${missingFromGenerator.join(",") || "none"}; ` +
      `generator-only=${missingFromObserver.join(",") || "none"}`);
    console.log(`Trace preflight: ${observerSymbols.size} observer PC symbols match generated labels`);
    return;
  }

  fs.mkdirSync(buildDirectory, { recursive: true });
  if (menuRasterOnly) {
    const menuRaster = runMenuRasterAudit({
      emulatorPath, labels, manifest, atrPath,
    });
    console.log(`Menu raster: ${menuRaster.report.sessions.length} ` +
      "ATR cold-start and return sessions passed");
    console.log(`Report: ${path.relative(rootDirectory, menuRaster.durableReportPath)}`);
    console.log(`Raw report: ${path.relative(rootDirectory, menuRaster.buildReportPath)}`);
    return;
  }
  // A debug-route run never boot-smokes: that audit reads the default build/.
  const bootSmoke = skipBootSmoke || layout.variant !== null || capitalEntryOnly ? null :
    runBootSmoke({ emulatorPath, labels, atrPath, manifest,
      inputDirectory: layout.inputDirectory, frontendOnly: bootFrontendOnly });
  assertPublishedAtrUntouched("boot smoke");
  if (bootSmoke !== null)
    console.log(`Boot smoke: ${bootSmoke.sessions.length} ATR cold-start sessions and ` +
      `${bootSmoke.reset_sessions.length} RESET session, ` +
      `${bootSmoke.compatibility_sessions.length} 130XE compatibility session and ` +
      `${bootSmoke.overlay.forced_restore_sessions.length} forced capital restore passed`);
  if (bootSmokeOnly) {
    invariant(bootSmoke !== null, "--boot-smoke-only cannot be combined with --skip-boot-smoke");
    console.log(`Report: ${path.relative(rootDirectory,
      path.join(buildDirectory, "boot-smoke", "report.json"))}`);
    return;
  }
  const allRows = [];
  const summaries = [];
  const sessionWatches = [];
  const dockWatch = dockWatchFor(manifest, layout.inputDirectory);
  // Behavioural-clause failures accumulated across the session loop instead of
  // aborting the run at the first one (owner decision 2026-09-19, stage 1).
  // This list is ANDed into report.gate.passed and published in the report:
  // the file's existence is no longer the pass signal, so a report written on a
  // run that had a clause failure can never authorise a final build.
  const sessionFailures = [];
  /* Stage 2 of the same accumulation (owner decision 2026-09-21, the rule for
   * behavioural blockers). A post-loop clause the owner's rule routes here —
   * a REAL FAILURE (c), or an (a) whose scenario cannot be extended cheaply —
   * records its exact message instead of aborting the run, so
   * `docs/runtime-wall-trace.json` is written and carries a truthful
   * description of the build, this failure included. The assertion itself is
   * NOT weakened: the same condition is evaluated, only its consequence
   * changes. `gate.passed` is already ANDed against this list, so a report
   * written with a recorded failure still cannot authorise a final build, and
   * tests/runtime-evidence-binding.test.mjs pins the list so a NEW failure
   * cannot slip in beside a recorded one. Every other post-loop clause still
   * uses `invariant` and still aborts. */
  const recordClauseFailure = (session, held, message) => {
    if (held) return true;
    sessionFailures.push({ session, message });
    console.error(`CLAUSE FAILURE ${session}: ${message}`);
    process.exitCode = 1;
    return false;
  };
  // Every traced replay is audited against the VCOUNT $77 fence, not only the
  // four PAL replays: the native counters cannot see an overrun at all.
  const palTimingAudits = [];
  const pickupScreenshotPath = path.join(buildDirectory, "weapon-pickup-static-atari800.png");
  const boosterAdmissionScreenshotPath = path.join(buildDirectory,
    "booster-admission-reentry-atari800.png");
  const rapidScreenshotPath = path.join(buildDirectory,
    "weapon-pickup-rapid-projectiles-atari800.png");
  const spreadScreenshotPath = path.join(buildDirectory,
    "weapon-pickup-spread-projectiles-atari800.png");
  const pickupSequencePrefix = path.join(buildDirectory, "weapon-pickup-frame");
  const pickupSequenceContactPath = path.join(buildDirectory,
    "weapon-pickup-smooth-contact.png");
  const pickupTraversalPrefix = path.join(buildDirectory, "weapon-pickup-traversal");
  const pickupTraversalContactPath = path.join(buildDirectory,
    "weapon-pickup-traversal-contact.png");
  if (!reuseExistingTraces && boosterAdmissionOnly &&
    fs.existsSync(boosterAdmissionScreenshotPath))
    fs.unlinkSync(boosterAdmissionScreenshotPath);
  let sessionsToRun = boosterAdmissionOnly
    ? boosterAdmissionReentrySessions
    : debrisGateOnly
    ? debrisVisibilityGateSessions
    : playerPairShotReentryOnly
    ? playerPairShotReentrySessions
    : debrisSlot0BaselineOnly
    ? debrisSlot0BaselineSessions
    : playerPairShotSpeedOnly
    ? playerPairShotSpeedSessions
    : raiderFirstWriterOnly
    ? raiderFirstWriterSessions
    : raiderRemnantOnly
    ? raiderRemnantSessions
    : pairShotStaleOnly
    ? pairShotStaleSessions
    : effectsStaggerOnly
    ? [...pairShotSessions, ...debrisEffectsSessions]
    : pairShotOnly
    ? pairShotSessions
    : raiderFormationOnly
    ? raiderFormationSessions
    : raiderSectorOnly
    ? raiderSectorSessions
    : earlyEnemyOnly
    ? provisionalCapitalSessions
    : broadsideTransientOnly
    ? broadsideTransientSessions
    : capitalPlayerCollisionOnly
    ? capitalPlayerGeometrySessions
    : smokeFrames === null
    ? [...baselineSessions, ...targetedSessions, ...cadenceSessions, ...fighterFlashSessions,
      ...debrisEffectsSessions, ...weaponPickupSessions, ...weaponPickupSpreadSessions,
      ...weaponPickupSequenceSessions,
      ...directorCompletionSessions, ...summaryRecordSessions,
      ...weaponPickupTraversalSessions, ...weaponPickupContactSessions,
      ...capitalMuzzleSessions, ...provisionalCapitalSessions, ...capitalContactSessions,
      ...memoryIntegritySessions, ...lowerPlayfieldSessions, ...slotEPathSessions, ...bossEdgeGuardSessions,
      ...spreadCapitalSessions,...capitalEntrySessions, campaignEscortSession]
      .concat(engineDiagnosticSessions, engineRestartSessions,
        onlySession?.startsWith("pickup-fence-") ? pickupFenceSessions : [],
        layout.variant !== null ? laserFixtureSessions : [],
        // S5-5 Phase B: on a boss-region route the aiming bots' sessions are
        // that region's too (its rails', bays' and hangar's clauses).
        layout.variant !== null ? bossTuningSessions.map((session) => {
          const route = /boss-region-(\d)-/.exec(layout.variant);
          return route !== null && session.id.startsWith("boss-aim-") ? { ...session, bossRegion: Number(route[1]) } : session;
        }) : [],
        layout.variant !== null ? regionRouteSessions.filter(({ bossRegion }) =>
          layout.variant.includes(`boss-region-${bossRegion}-`)) : [])
    : [{ ...baselineSessions[0], difficulty: smokeDifficulty,
      id: process.env.VS65_L2_SESSION ?? "observer-smoke", kind: "observer-smoke", frames: smokeFrames,
      fireDelay: Number(process.env.VS65_SMOKE_FIRE_DELAY ?? baselineSessions[0].fireDelay),
      policy: process.env.VS65_L2_POLICY ?? baselineSessions[0].policy,
      endAtBossFrames: Number(process.env.DFTRACE_L2_BOSS_FRAMES ?? 0),
      bossPath: process.env.VS65_L2_BOSS_PATH }];
  if(capitalEntryOnly)sessionsToRun=[...capitalEntrySessions];
  if (layout.variant?.startsWith("campaign-start-") &&
      onlySession === `campaign-win-${manifest.campaign.startId}`) {
    // Owner decision 2026-11-19: the level's own boss (a different one every
    // level), not its region's.
    const level = manifest.campaign.levels[manifest.campaign.startId - 1];
    // VS65-47 (M8 T1, scripts/measure-campaign-balance.mjs): the balance
    // baseline flies the same route on EASY and HARD too. MEDIUM stays the
    // default; the session's id does not change.
    const difficulty = Number(process.env.VS65_CAMPAIGN_WIN_DIFFICULTY ?? 1);
    invariant([0, 1, 2].includes(difficulty), `VS65_CAMPAIGN_WIN_DIFFICULTY must be 0, 1 or 2`);
    sessionsToRun = [{
      id: onlySession, difficulty, kind: "campaign-win", holdPlayerLives: 3,
      policy: level.bossAsset === 2 ? "boss-aim-careful" : "boss-aim",
      fireDelay: 0, frames: CAMPAIGN_WIN_FRAMES, endAtSummary: true,
      // VS65-39: the finale's clause checks the frontend's reads against it.
      menuDataRun: manifest.overlays.runs.find((run) => run.index === 10),
    }];
  }
  if(capitalEntrySessions.some(s=>s.id===onlySession))sessionsToRun=capitalEntrySessions.filter(s=>s.id===onlySession);
  if(spreadCapitalSessions.some(s=>s.id===onlySession))sessionsToRun=spreadCapitalSessions.filter(s=>s.id===onlySession);
  if (onlySession?.startsWith("pmg-lab-"))
    sessionsToRun = pmgLabSessions;
  // M6 (the owner's smoke of 97e1e6f): lance-script-X-MODE - diagnostic only,
  // never in the evidence: the lance replay's settings with the scripted
  // gesture of scripts/atari800-wall-trace.h (FIRE held, the ship at HPOS X,
  // UP added as MODE says), on the route's region; it ends at its frame cap.
  if (onlySession?.startsWith("lance-script-")) {
    const route = layout.variant === null ? null : /boss-region-(\d)-/.exec(layout.variant);
    sessionsToRun = [{ id: onlySession, difficulty: 1, policy: onlySession, fireDelay: 0,
      frames: Number(process.env.VS65_LANCE_SCRIPT_FRAMES ?? 2400), kind: "lance-script", holdPlayerLives: 3,
      ...(route === null ? {} : { bossRegion: Number(route[1]) }) }];
  }
  if (onlySession !== undefined) {
    sessionsToRun = sessionsToRun.filter(({ id }) => id === onlySession);
    invariant(sessionsToRun.length === 1, `Unknown trace session: ${onlySession}`);
  }
  sessionsToRun=sessionsToRun.map(s=>Object.isFrozen(s)?{...s}:s);
  // A diagnostic subset must not remove another route's capture evidence.
  if (!reuseExistingTraces) {
    const hasKind = (kind) => sessionsToRun.some((session) => session.kind === kind);
    for (const file of [
      ...(hasKind("weapon-pickup-coverage") ? [pickupScreenshotPath, rapidScreenshotPath] : []),
      ...(hasKind("weapon-pickup-spread-coverage") ? [spreadScreenshotPath] : []),
      ...(hasKind("weapon-pickup-sequence-coverage") ? Array.from({length: 16}, (_, index) =>
        `${pickupSequencePrefix}-${index.toString().padStart(2, "0")}.png`) : []),
    ]) fs.rmSync(file, {force: true});
  }
  for (const session of sessionsToRun) {
    session.activeFrames = activeFrames;
    const outputPath = path.join(buildDirectory, `${session.id}.csv`);
    const pmgLabScreenshotPath = session.kind === "pmg-visibility-lab"
      ? path.join(buildDirectory, `${session.id}-atari800.png`) : undefined;
    const firstWriterOutput = session.kind === "raider-first-writer-native"
      ? path.join(buildDirectory, `${session.id}-first-writer.csv`) : undefined;
    const interceptorProjectileOutput = session.kind === "raider-first-writer-native" || hitTrace
      ? path.join(buildDirectory, `${session.id}-enemy-projectiles.csv`) : undefined;
    const playerPairShotOutput = session.kind === "player-pairshot-speed-native" ||
      session.kind === "player-pairshot-reentry-native"
      ? path.join(buildDirectory, `${session.id}-player-pairshots.csv`) : undefined;
    const pickupContactPrefix = session.kind === "weapon-pickup-contact"
      ? path.join(buildDirectory, "weapon-pickup-contact-nose")
      : session.kind === "weapon-pickup-overlap"
        ? path.join(buildDirectory, "weapon-pickup-contact-edge") : undefined;
    const muzzleScreenshotPrefix = session.kind === "capital-muzzle-lifecycle"
      ? path.join(buildDirectory, "capital-muzzle-clean")
      : session.kind === "broadside-transient-lifecycle"
        ? path.join(buildDirectory, `${session.id}-frame`)
      : session.kind === "provisional-capital-cold"
        ? path.join(buildDirectory, `${session.id}-muzzle`) : undefined;
    const provisionalEntryPrefix = session.kind === "provisional-capital-cold"
      ? path.join(buildDirectory, `${session.id}-entry`) : undefined;
    const broadsideCompositorOutput = session.kind === "provisional-capital-cold" ||
      session.kind === "capital-player-geometry" || session.kind === "capital-muzzle-lifecycle" ||
      session.kind === "broadside-transient-lifecycle"
      ? path.join(buildDirectory, `${session.id}-broadside-compositor.jsonl`) : undefined;
    const capitalContactPrefix = session.kind === "capital-projectile-contact" ||
      session.kind === "lower-playfield-contact" || session.kind === "lower-playfield-laser-contact"
      ? path.join(buildDirectory, `${session.id}-frame`) : undefined;
    const capitalGeometryPrefix = session.kind === "capital-player-geometry"
      ? path.join(buildDirectory, `${session.id}-frame`) : undefined;
    const capitalScreenshotPrefix = capitalGeometryPrefix ?? capitalContactPrefix;
    invariant(capitalScreenshotPrefix === undefined ||
      capitalContactPrefixKinds.has(session.kind),
    `${session.id} sets DFTRACE_CAPITAL_CONTACT_PREFIX under kind ${session.kind}, ` +
    "which capitalContactPrefixKinds does not cover");
    assertCapitalContactEnvironment(session);
    const raiderScreenshotPrefix = session.kind === "two-pmg-raiders-native"
      ? path.join(buildDirectory, session.id) : undefined;
    if (pickupContactPrefix !== undefined && !reuseExistingTraces) {
      const basename = path.basename(pickupContactPrefix);
      for (const name of fs.readdirSync(buildDirectory)) {
        if (name.startsWith(`${basename}-`) && name.endsWith(".png"))
          fs.unlinkSync(path.join(buildDirectory, name));
      }
    }
    if (muzzleScreenshotPrefix !== undefined && !reuseExistingTraces) {
      const basename = path.basename(muzzleScreenshotPrefix);
      for (const name of fs.readdirSync(buildDirectory)) {
        if (name.startsWith(`${basename}-`) && name.endsWith(".png"))
          fs.unlinkSync(path.join(buildDirectory, name));
      }
    }
    if (session.kind === "weapon-pickup-traversal" && !reuseExistingTraces) {
      const basename = path.basename(pickupTraversalPrefix);
      for (const name of fs.readdirSync(buildDirectory)) {
        if (name.startsWith(`${basename}-`) && name.endsWith(".png"))
          fs.unlinkSync(path.join(buildDirectory, name));
      }
    }
    if (provisionalEntryPrefix !== undefined && !reuseExistingTraces) {
      const basename = path.basename(provisionalEntryPrefix);
      for (const name of fs.readdirSync(buildDirectory)) {
        if (name.startsWith(`${basename}-`) && name.endsWith(".png"))
          fs.unlinkSync(path.join(buildDirectory, name));
      }
    }
    if (capitalScreenshotPrefix !== undefined && !reuseExistingTraces) {
      const basename = path.basename(capitalScreenshotPrefix);
      for (const name of fs.readdirSync(buildDirectory)) {
        if (name.startsWith(`${basename}-`) && name.endsWith(".png"))
          fs.unlinkSync(path.join(buildDirectory, name));
      }
    }
    if (raiderScreenshotPrefix !== undefined && !reuseExistingTraces) {
      const basename = path.basename(raiderScreenshotPrefix);
      for (const name of fs.readdirSync(buildDirectory)) {
        if (name.startsWith(`${basename}-`) && name.endsWith(".png"))
          fs.unlinkSync(path.join(buildDirectory, name));
      }
    }
    // M5a-S2: the level-summary observer, for every replay; the sessions that
    // play a level to its end stop at that level's summary (class (a): they
    // used to keep flying in the terminal COMPLETE until the frame budget).
    const summaryOutput = path.join(buildDirectory, `${session.id}-summary.jsonl`);
    const titleOutput = path.join(buildDirectory, `${session.id}-title.jsonl`);
    // S5-1: the writers of slot F and the HUD row over the whole replay.
    const watchOutput = path.join(buildDirectory, `${session.id}-watch.json`);
    if (!reuseExistingTraces) {
      fs.rmSync(watchOutput, { force: true });
      fs.rmSync(titleOutput, { force: true });
    }
    const environment = {
      ...process.env,
      ...(session.kind==='natural-capital-entry'?{
        DFTRACE_L2_LIFETIME:path.join(buildDirectory,`${session.id}-lifetime.jsonl`),
        DFTRACE_L2_BOSS_FRAMES:String(session.endAtBossFrames),
        DFTRACE_L2_OUTPUT:path.join(buildDirectory,`${session.id}-clock.csv`),
        DFTRACE_L2_WORLD_ACC:String(labels.get('scroll_accumulator')),
        DFTRACE_L2_HULL_ACC:String(labels.get('HULL_SCROLL_ACCUMULATOR')??0x4e71),
      }:{}),
      DFWATCH_OUTPUT: watchOutput,
      ...dockWatch.environment,
      SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER ?? "dummy",
      ...addressEnvironment,
      ...summaryEnvironment,
      ...(addressEnvironment.DFTITLE_STORE === undefined ? {} : { DFTITLE_OUTPUT: titleOutput }),
      DFSUMMARY_OUTPUT: summaryOutput,
      ...(session.endAtSummary ? { DFSUMMARY_END_SESSION: "1" } : {}),
      DFTRACE_FRAMES: String(activeFrames === 0 ? session.frames : activeFrames + 256),
      DFTRACE_ACTIVE_FRAMES: String(activeFrames),
      DFTRACE_FIRE_DELAY: String(session.fireDelay),
      DFTRACE_DIFFICULTY: String(session.difficulty),
      DFTRACE_POLICY: session.policy,
      DFTRACE_SESSION: session.id,
      DFTRACE_OUTPUT: outputPath,
      ...(firstWriterOutput === undefined ? {} : {
        DFTRACE_FIRST_WRITER_OUTPUT: firstWriterOutput,
      }),
      ...(interceptorProjectileOutput === undefined ? {} : {
        DFTRACE_INTERCEPTOR_PROJECTILE_OUTPUT: interceptorProjectileOutput,
      }),
      ...(hitTrace ? { DFTRACE_INTERCEPTOR_PROJECTILE_QUIET: "1" } : {}),
      ...(playerPairShotOutput === undefined ? {} : {
        DFTRACE_PLAYER_PAIRSHOT_OUTPUT: playerPairShotOutput,
      }),
      ...(pickupFenceTrace ? {
        DFTRACE_FENCE_OUTPUT: path.join(buildDirectory, `${session.id}-fence.jsonl`),
        DFTRACE_FENCE_WAIT: String(labels.get("wait_gameplay_frame")),
        DFTRACE_FENCE_LOOP: String(labels.get("wait_frame_at_line")),
        DFTRACE_FENCE_SCREENSHOTS: "1",
      } : {}),
      // Light multiplicity plan §4.3: one row per tick with all four slot
      // states and the frame's five kernel vector-entry counts, so the
      // analysis can bucket frames by live count and separate the admission
      // and kill frames from the standing ones. Opt-in with --light-trace.
      ...(lightTrace || hitTrace ? {
        DFTRACE_LIGHT_OUTPUT: path.join(buildDirectory, `${session.id}-light.csv`),
        DFTRACE_LIGHT_BASE: String(directorLabels.get("light_state")),
        DFTRACE_LIGHT_VECTOR_BASE: String(kernelLabels.get("light_kernel_vectors")),
        ...(lightCeiling === undefined ? {} : {
          DFTRACE_LIGHT_CEILING: String(directorLabels.get("_light_ceiling_swarm")),
          DFTRACE_LIGHT_CEILING_VALUE: String(lightCeiling),
        }),
      } : {}),
	  ...(session.coldFill === undefined ? {} : { DFTRACE_RAM_FILL: String(session.coldFill) }),
	  ...(session.frontendDelay === undefined ? {} : {
	    DFTRACE_FRONTEND_DELAY: String(session.frontendDelay),
	  }),
      ...(session.pauseTest ? { DFTRACE_PAUSE_TEST: "1" } : {}),
      ...(session.lightDodge ? { DFTRACE_LIGHT_DODGE: "1" } : {}),
      /* Owner decision 2026-09-21: the observer holds PLAYER_LIVES at this
       * value for the whole replay. The fighter still takes damage, dies and
       * respawns; only GAME OVER — and with it `director_c_init`, which resets
       * the Director world row to 0 and restarts the level — cannot happen.
       * Trace-only: no production byte is patched and the default is off. */
      ...(session.bossPath === undefined ? {} : { DFTRACE_BOSS_PATH: session.bossPath }),
      ...(session.contactLensClock === undefined ? {} : {
        DFTRACE_CONTACT_LENS_CLOCK: String(emitterLensClock(session.contactLensClock)),
      }),
      ...(session.holdPlayerLives === undefined ? {} : {
        DFTRACE_HOLD_PLAYER_LIVES: String(session.holdPlayerLives),
      }),
      ...(session.forcedBooster === undefined ? {} : {
        DFTRACE_FORCED_BOOSTER: String(session.forcedBooster),
      }),
      ...(session.contactPreambleRow === undefined ? {} : {
        DFTRACE_CONTACT_PREAMBLE_ROW: String(session.contactPreambleRow),
        ...(session.contactPreambleUntilBoss ? {DFTRACE_CONTACT_PREAMBLE_UNTIL_BOSS: "1"} : {}),
      }),
      ...(session.kind === "debris-visibility-gate" ? {
        DFDEBRIS_GATE_OUTPUT: path.join(buildDirectory, `${session.id}-debris-gate.csv`),
        DFDEBRIS_ROW_OUTPUT: path.join(buildDirectory, `${session.id}-debris-row.json`),
        DFDEBRIS_PC_ERASE: String(labels.get("erase_interactive_entity_overlays")),
        DFDEBRIS_PC_RENDER: String(labels.get("render_interactive_entity_overlays")),
      } : {}),
      ...(session.kind === "weapon-pickup-coverage" && !pairShotOnly ? {
        DFTRACE_PICKUP_SCREENSHOT: pickupScreenshotPath,
        DFTRACE_RAPID_SCREENSHOT: rapidScreenshotPath,
      } : {}),
      // The 16-frame capsule sequence alone, on the session added for it: see
      // weaponPickupSequenceSessions.
      ...(session.kind === "weapon-pickup-sequence-coverage" && !pairShotOnly ? {
        DFTRACE_PICKUP_SEQUENCE_PREFIX: pickupSequencePrefix,
      } : {}),
      // The Spread Shot capture alone, on the session added for it: see
      // weaponPickupSpreadSessions.
      ...(session.kind === "weapon-pickup-spread-coverage" && !pairShotOnly ? {
        DFTRACE_SPREAD_SCREENSHOT: spreadScreenshotPath,
      } : {}),
      ...(session.kind === "booster-admission-native" ? {
        DFTRACE_PICKUP_SCREENSHOT: boosterAdmissionScreenshotPath,
      } : {}),
      ...(pmgLabScreenshotPath === undefined ? {} : {
        DFTRACE_PMG_LAB_SCREENSHOT: pmgLabScreenshotPath,
      }),
      ...(session.kind === "weapon-pickup-traversal" ? {
        DFTRACE_PICKUP_TRAVERSAL_PREFIX: pickupTraversalPrefix,
      } : {}),
	  ...(pickupContactPrefix === undefined ? {} : {
	    DFTRACE_PICKUP_CONTACT_PREFIX: pickupContactPrefix,
	  }),
      ...(muzzleScreenshotPrefix === undefined ? {} : {
        DFTRACE_MUZZLE_SCREENSHOT_PREFIX: muzzleScreenshotPrefix,
      }),
	  ...(session.kind === "engine-first-150" ? {
	    DFTRACE_ENGINE_SCREENSHOT_PREFIX: path.join(buildDirectory, session.id),
	  } : {}),
	  ...(session.kind === "lower-playfield-boundary" ? {
	    DFTRACE_ENGINE_SCREENSHOT_PREFIX: path.join(buildDirectory, session.id),
	    DFTRACE_ENGINE_SCREENSHOT_LIMIT: String(session.frames),
	  } : {}),
	  ...(raiderScreenshotPrefix === undefined ? {} : {
	    DFTRACE_ENGINE_SCREENSHOT_PREFIX: raiderScreenshotPrefix,
	    DFTRACE_ENGINE_SCREENSHOT_LIMIT: String(session.frames),
	  }),
	  ...(provisionalEntryPrefix === undefined ? {} : {
	    DFTRACE_ENGINE_SCREENSHOT_PREFIX: provisionalEntryPrefix,
	  }),
	  ...(broadsideCompositorOutput === undefined ? {} : {
	    DFTRACE_BROAD_COMPOSITOR_OUTPUT: broadsideCompositorOutput,
	  }),
	  ...(capitalScreenshotPrefix === undefined ? {} : {
	    DFTRACE_CAPITAL_CONTACT_PREFIX: capitalScreenshotPrefix,
	    DFTRACE_CAPITAL_CONTACT_OWNER: String(session.contactOwner),
	    DFTRACE_CAPITAL_CONTACT_MODE: String(session.contactModeId),
	    /* The contact clause asserts 16 rasters; only the geometry kind keeps
	     * the 32-frame window it was widened to in 4753399. */
	    ...(capitalContactPrefix === undefined ? {} : { DFTRACE_CAPITAL_CONTACT_LIMIT: "16" }),
	  }),
	  ...(session.kind === "engine-restart-after-game-over" ? {
	    DFTRACE_ENGINE_SCREENSHOT_PREFIX: path.join(buildDirectory, session.id),
	    DFTRACE_ENGINE_SCREENSHOT_GENERATION: String(session.engineScreenshotGeneration),
	  } : {}),
    };
    if (!reuseExistingTraces || !fs.existsSync(outputPath)) {
      // The ATR is the only published medium (owner decision, 2026-09-30), so
      // every replay boots it from D1:.
      // M5a-S2: each replay boots its own copy of the ATR (the game writes
      // its save record at a level's end); `media` names a copy to reuse or a
      // write-protected one.
      const media = sessionMedia(atrPath, session.media?.id ?? session.id, {
        readOnly: session.media?.readOnly === true, reuse: session.media?.reuse === true,
      });
      const launchArguments = [
        TARGET_MACHINE, "-pal", ...atari800SioArguments(rootDirectory, { realSio: false }), "-nobasic",
        "-nosound", "-turbo", "-no-video-accel", "-no-vsync",
        media,
      ];
      // Throwaway frame-overrun spike: export the existing native fixture's
      // exact launch for the fault injector, without running release clauses.
      const launchExport = process.argv.find(a => a.startsWith("--export-launch="));
      if (launchExport) {
        fs.writeFileSync(launchExport.slice(16), JSON.stringify({ emulatorPath,
          args: launchArguments, env: environment }, null, 2) + "\n");
        return;
      }
      run(emulatorPath, launchArguments, { env: environment });
    }
    const summaryRecords = readSummaryRecords(summaryOutput);
    session.levelStarts = summaryRecords.filter((record) => record.kind === "start" &&
      record.failed === 0 && record.accept >= 0);
    const rows = parseCsv(fs.readFileSync(outputPath, "utf8"), session);
    if (session.bossEntries.length > 0) {
      const records = fs.existsSync(titleOutput)
        ? fs.readFileSync(titleOutput, "utf8").trim().split(/\r?\n/) : [];
      recordClauseFailure(session.id, records.length === session.bossEntries.length + 1,
        "boss-entry black frames: expected one display-on observation per boss entry");
      for (const [index, entry] of session.bossEntries.entries()) {
        entry.blackFrames = bossEntryBlackFrames(
          [records[0], records[index + 1]].filter(Boolean).join("\n"), entry);
        const { violation } = entry.blackFrames;
        recordClauseFailure(session.id, violation === null, `boss-entry black frames: ${violation}`);
      }
    }
    session.bossTransitions = summaryRecords.filter((record) => record.kind === "boss-transition");
    session.bossDefeat = bossDefeat(rows, summaryRecords);
    // (after parseCsv, which records the session's boss entry)
    if (fs.existsSync(watchOutput)) {
      const slotFExpectedBytes = session.bossEntries.reduce((bytes, entry) => {
        const region = manifest.campaign.levels.find(({ id }) => id === entry.level)?.bossRun;
        const block = manifest.boss?.slotF?.blocks.find((item) => item.region === region);
        return bytes + (block?.sectors ?? 0) * 128;
      }, 0);
      sessionWatches.push({ session: session.id, bossEntry: session.bossEntry !== undefined,
        slotFExpectedBytes,
        ...JSON.parse(fs.readFileSync(watchOutput, "utf8")) });
    }
    // Stage 1 of the session-failure accumulation (owner decision 2026-09-19).
    // A failing behavioural clause records {session, message} and the loop
    // continues to the next replay, so the sessions that sat behind the first
    // failure are no longer dark. The precedent is the PAL timing audit below,
    // which reports per replay and sets process.exitCode instead of throwing.
    // parseCsv stays OUTSIDE the try: a malformed or short CSV leaves no rows
    // to carry forward and remains fatal. So does run() above. Owner decision
    // 2026-09-19: a session that produces no CSV at all is a HARD failure, not
    // an accumulated clause failure — the same boundary drawn here at parseCsv.
    // Corrupt or absent data stops the run; a failing clause does not. Stage 2
    // must not blur the two.
    // The body is deliberately left at its original indentation — reindenting
    // ~670 lines would bury the change in whitespace.
    try {
    if(session.kind==='spread-capital')session.spreadCapital=validateSpreadCapital(session.id,rows);
    if(session.kind==='natural-capital-entry') {
      session.capitalEntry=validateCapitalEntry(session.id,rows,session.bossEntry);
      const clockLines=fs.readFileSync(environment.DFTRACE_L2_OUTPUT,'utf8').trim().split('\n');
      const clockKeys=clockLines.shift().split(',');
      const clocks=clockLines.map(line=>Object.fromEntries(line.split(',').map((v,i)=>[clockKeys[i],v])));
      const events=fs.readFileSync(environment.DFTRACE_L2_LIFETIME,'utf8').trim().split('\n').map(JSON.parse);
      validateCapitalObservers(session.id,clocks,events);
    }
    // M5b-S4b.5 (owner decision of 2026-10-07): slot E holds the boss's code in
    // the expanded hull maps for the boss sector. Every capital row must be
    // drawn from maps the last gameplay start rebuilt - in every replay, so any
    // path from the boss sector into a capital row without the rebuild fails.
    const dirtyHullReads = rows.reduce((sum, row) => sum + row.hull_map_dirty_reads, 0) +
      (session.setAsideHull?.hull_map_dirty_reads ?? 0);
    invariant(dirtyHullReads === 0,
      `${session.id} read the hull maps ${dirtyHullReads} times between a boss entry and the next rebuild ` +
      "(slot E's contract, owner decision 4)");
    if (session.bossPath !== undefined) slotEPathClauses(session, rows);
    if (session.edgeGuard !== undefined) bossEdgeGuardClause(session, rows);
    session.rowSwitchFights = session.bossEntries.map((entry, index) => {
      const until = session.bossEntries[index + 1]?.frame ?? Infinity;
      const last = rows.findLast((row) => row.frame > entry.frame && row.frame < until && row.boss_state > 0);
      return rowSwitchClause(session, last, manifest, entry);
    });
    // S5-1 (plan s5-boss-regions §5): a region route enters its boss once,
    // in at most 350 host frames (owner decision AY, 2026-10-18, the banner;
    // was 300 by decision AV, 280 by decision AM, < 250 before); on MEDIUM the
    // fight reaches the chain.
    // M6 stage 1 (the owner's brief of 2026-10-20): every boss entry of every
    // replay, not only the region routes', in at most 350 host frames
    // (decision AY) - the lance run is read at every entry.
    for (const entry of session.bossEntries) {
      invariant(entry.host_frames <= 350,
        `${session.id}: the boss entry took ${entry.host_frames} host frames (bound <= 350, decision AY)`);
    }
    // M6 (docs/plans/m6-void-lance.md §7; journal §BG 2): the VOID LANCE's
    // reticle (P1's crosshair at a visible HPOS) is never shown outside the
    // boss fight, and in it only while a lance is ready (the meter full).
    {
      const outside = rows.filter((row) => (row.lance_reticle ?? 0) !== 0 && !(row.boss_state >= 1));
      invariant(outside.length === 0, `${session.id}: the lance's reticle on ${outside.length} frame(s) outside ` +
        `the boss sector (first ${outside[0]?.frame})`);
      session.lanceReticleFrames = rows.filter((row) => (row.lance_reticle ?? 0) !== 0).length;
      if ("lance_ready" in rows[0]) {
        const unready = rows.filter((row) => Number(row.lance_reticle) !== 0 && Number(row.lance_ready) === 0);
        invariant(unready.length === 0, `${session.id}: the lance's reticle on ${unready.length} frame(s) with no ` +
          `lance ready (first ${unready[0]?.frame})`);
        session.lanceReadyFrames = rows.filter((row) => Number(row.lance_ready) !== 0).length;
      }
      // M6 (§BF-§BG): a "-lance" bot given a lance charges, fires, and its
      // beam reaches a module (the frame the beam turns from growing to held:
      // the kill, or a module a shot took on its way) - with every lance.
      if (session.policy.includes("-lance") && "lance_beam" in rows[0] && session.lanceReadyFrames > 0) {
        const charge = (row) => Number(row.lance_charge), beam = (row) => Number(row.lance_beam);
        const chargeStart = rows.findIndex((row) => charge(row) === 1);
        const fires = rows.flatMap((row, i) => (i > 0 && beam(row) === 1 && beam(rows[i - 1]) === 0 ? [i] : []));
        const arrivals = rows.flatMap((row, i) => (i > 0 && beam(row) === 2 && beam(rows[i - 1]) === 1 ? [i] : []));
        const fire = fires[0] ?? -1, arrive = arrivals[0] ?? -1;
        invariant(chargeStart >= 0 && fire > chargeStart && arrive > fire, `${session.id}: the lance bot's charge ` +
          `${chargeStart}, fire ${fire}, arrival ${arrive} (each must follow the one before)`);
        const lastStart = rows.slice(0, fire).map(charge).lastIndexOf(1);
        const health = (i) => rows[i].player_health;
        const readyFrom = rows.findIndex((row) => Number(row.lance_ready) !== 0);
        session.lanceRun = { ready_frame: rows[readyFrom].frame, charge_frame: rows[lastStart].frame,
          fire_frame: rows[fire].frame, arrive_frame: rows[arrive].frame,
          charge_starts: rows.slice(0, fire).filter((row) => charge(row) === 1).length,
          health_at_charge: health(lastStart), health_at_fire: health(fire),
          lances: fires.length, arrivals: arrivals.length, fire_frames: fires.map((i) => rows[i].frame),
          lance_frames: rows.filter((row) => charge(row) !== 0 || beam(row) !== 0).length };
        console.log(`${session.id}: the lance - ready at frame ${session.lanceRun.ready_frame}, charge from frame ` +
          `${session.lanceRun.charge_frame} (${session.lanceRun.charge_starts} start(s)), fired at ` +
          `${session.lanceRun.fire_frame}, beam arrived at ${session.lanceRun.arrive_frame}; health ` +
          `${session.lanceRun.health_at_charge} -> ${session.lanceRun.health_at_fire}; ${fires.length} lance(s) fired ` +
          `at frames ${session.lanceRun.fire_frames.join(", ")}`);
      }
    }
    if (session.bossRegion !== undefined) {
      invariant(session.bossEntry !== undefined, `${session.id} never entered the boss (subject empty)`);
      invariant(session.bossEntry.host_frames <= 350,
        `${session.id}: the boss entry took ${session.bossEntry.host_frames} host frames (bound <= 350)`);
      const chain = session.bossDefeat;
      session.regionRoute = { region: session.bossRegion, entry_host_frames: session.bossEntry.host_frames,
        entry_frame: session.bossEntry.frame, chain_frame: chain?.frame ?? null,
        lance_reticle_frames: session.lanceReticleFrames };
      console.log(`${session.id}: region ${session.bossRegion} entered in ${session.bossEntry.host_frames} ` +
        `host frames at frame ${session.bossEntry.frame}; chain ${chain === undefined ? "not reached" : `at frame ${chain.frame}`}`);
      // S5-5: not the edge-parking player's (region-N-edge-left-1): a
      // stalemate by design, its subject the escort.
      if (session.difficulty === 1 && session.edgeGuard === undefined) {
        invariant(chain !== undefined, `${session.id}: the fight never reached the chain in ${session.frames} frames`);
      }
      // S5-2 (plan s5-boss-regions §4.2, §5): a region whose data carries a
      // finale (manifest boss.regions[].finaleCooldown) enters it on the last
      // armour kill - a frame without a boss shot (owner decision 2026-10-09
      // (B)) - and fires volleys from the next frame on: boss shots born on
      // three consecutive frames. Subject: the session's finale frames; the
      // finale sessions (region-N-finale-*) must have them.
      const finaleCooldown = manifest.boss?.regions?.[session.bossRegion - 1]?.finaleCooldown ?? 0;
      const finaleRows = rows.filter((row) => row.boss_finale !== 0);
      invariant(finaleCooldown !== 0 || finaleRows.length === 0,
        `${session.id}: region ${session.bossRegion} has no finale, yet ${finaleRows.length} frames are in one`);
      if (finaleCooldown !== 0 && finaleRows.length > 0) {
        const startIndex = rows.indexOf(finaleRows[0]);
        const start = rows[startIndex];
        invariant(finaleRows.every((row) => row.boss_finale === finaleCooldown),
          `${session.id}: the finale's floor is not the region's ${finaleCooldown}`);
        invariant(start.boss_spawns === 0,
          `${session.id}: a boss shot was born on frame ${start.frame}, the last armour kill's (rule B)`);
        const after = rows.slice(startIndex + 1).filter((row) => row.boss_state === 1);
        let volleys = 0, run = 0, spawns = 0;
        for (let index = 0; index < after.length; index += 1) {
          const row = after[index];
          const consecutive = index > 0 && row.frame === after[index - 1].frame + 1;
          spawns += row.boss_spawns;
          run = row.boss_spawns > 0 ? (consecutive ? run + 1 : 1) : 0;
          if (run === 3) volleys += 1;
        }
        invariant(volleys > 0,
          `${session.id}: the finale began on frame ${start.frame}, but no three boss shots came on three consecutive frames`);
        session.regionRoute.finale = { start_frame: start.frame, volleys, spawns, floor: finaleCooldown };
        console.log(`${session.id}: the finale from frame ${start.frame}; ${volleys} volleys, ${spawns} boss shots`);
      } else if (finaleCooldown !== 0) {
        session.regionRoute.finale = null;
        console.log(`${session.id}: the finale never began (the last weapon fell before the last armour)`);
      }
      if (finaleCooldown !== 0 && session.id.startsWith(`region-${session.bossRegion}-finale-`)) {
        invariant(finaleRows.length > 0, `${session.id}: region ${session.bossRegion}'s finale never began (subject empty)`);
      }
      // S5-3 (plan s5-boss-regions §4.4, §5; owner answers of 2026-10-13): a
      // region with a force field. Subject: the boss frames with a powered
      // half. No module loses a hit point while every field half over it is
      // powered; the field shows a deflection on a powered half; a half that
      // is down shows no field cell; when the fight reaches the chain, both
      // halves are down (the weapons stand behind the field).
      const fieldRegion = manifest.boss?.regions?.[session.bossRegion - 1]?.field ?? null;
      if (fieldRegion !== null) {
        const bossRows = rows.filter((row) => row.boss_state >= 1 && row.field_state !== 15);
        const powered = bossRows.filter((row) => (row.field_state & 3) === 0 || (row.field_state >> 2) === 0);
        invariant(powered.length > 0, `${session.id}: no boss frame with a powered field half (subject empty)`);
        const violations = rows.reduce((max, row) => Math.max(max, row.field_violations), 0);
        invariant(violations === 0,
          `${session.id}: ${violations} hit points lost behind a powered field half`);
        // The bots that attack the boss (the diag and finale sessions) meet the
        // field; the laser-dodge session's subject is the lasers.
        const deflected = powered.filter((row) => row.field_deflections > 0).length;
        if (!session.id.startsWith(`region-${session.bossRegion}-dodge-`)) {
          invariant(deflected > 0, `${session.id}: the field never showed a deflection on a powered half`);
        }
        const left = bossRows.filter((row) => row.field_cells_down > 0);
        invariant(left.length === 0,
          `${session.id}: ${left.length} frames show the field glyph in a half that is down (first frame ${left[0]?.frame})`);
        const down = bossRows.find((row) => row.field_state === (2 | (2 << 2)));
        if (chain !== undefined) {
          invariant(down !== undefined && down.frame < chain.frame,
            `${session.id}: the chain began on frame ${chain.frame} with the field not down`);
        }
        session.regionRoute.field = { powered_frames: powered.length, deflection_frames: deflected,
          violations, down_frame: down?.frame ?? null };
        console.log(`${session.id}: the field powered on ${powered.length} boss frames, a deflection on ` +
          `${deflected}, ${violations} hit points behind it, down at frame ${down?.frame ?? "-"}`);
      }
      // S5-4 (plan s5-boss-regions §4.5, §6.4; the owner's decisions of
      // 2026-10-13 / 2026-10-14): a region with a gravity well. Subject: the
      // boss frames with the pull on. The pull never on while the ship is not
      // alive; at most one step (2 colour clocks) every 8 frames of a run and
      // x even; once off in the fight with the ship alive (the spires fallen)
      // never on again, and off at the chain; the gravity column never shown
      // without the pull; a still band (fix/r4-immobile) never moves.
      const gravityRegion = manifest.boss?.regions?.[session.bossRegion - 1]?.gravity ?? null;
      if (gravityRegion !== null && gravityRegion !== undefined) {
        const fight = rows.filter((row) => row.boss_state === 1 && row.boss_entry !== 1);
        const on = fight.filter((row) => row.gravity_on === 1);
        invariant(on.length > 0, `${session.id}: the pull was never on (subject empty)`);
        // The well tests the ship's lifecycle when it runs (UPDATE): a death
        // later in that frame (lifecycle 0 -> 1) leaves the frame's pull on,
        // the next frame's off. Judged by the frame-start lifecycle.
        const notAlive = rows.filter((row) => row.gravity_on === 1 && row.player_lifecycle !== 0);
        invariant(notAlive.length === 0,
          `${session.id}: the pull on while the ship was not alive (${notAlive.length} frames, first ${notAlive[0]?.frame})`);
        let runStart = null, worstRate = 0;
        for (let i = 0; i < fight.length; i += 1) {
          const row = fight[i];
          if (row.gravity_on === 1 && runStart === null) runStart = i;
          if (runStart !== null && (row.gravity_on !== 1 || i === fight.length - 1)) {
            const run = fight.slice(runStart, row.gravity_on === 1 ? i + 1 : i);
            const steps = run.at(-1).gravity_steps - run[0].gravity_steps;
            invariant(steps <= Math.floor(run.length / gravityRegion.framesPerStep) + 1,
              `${session.id}: ${steps} steps in ${run.length} frames from frame ${run[0].frame}`);
            worstRate = Math.max(worstRate, steps / run.length);
            runStart = null;
          }
        }
        const odd = on.filter((row) => row.player_x % 2 !== 0 || row.player_x_after % 2 !== 0);
        invariant(odd.length === 0, `${session.id}: an odd x under the pull (frame ${odd[0]?.frame})`);
        const lastOn = on.at(-1);
        const offAlive = fight.filter((row) => row.gravity_on === 0 && row.player_lifecycle === 0 &&
          row.player_lifecycle_after === 0);
        const firstOff = offAlive.find((row) => row.frame > on[0].frame);
        invariant(firstOff === undefined || firstOff.frame > lastOn.frame,
          `${session.id}: the pull came back on frame ${lastOn.frame} after it fell on frame ${firstOff?.frame}`);
        const chainRows = rows.filter((row) => row.boss_state >= 3);
        invariant(chainRows.every((row) => row.gravity_on === 0), `${session.id}: the pull on in the chain`);
        const columnAlone = rows.filter((row) => row.gravity_column !== 0 && row.gravity_on !== 1);
        invariant(columnAlone.length === 0,
          `${session.id}: the gravity column shown without the pull (${columnAlone.length} frames, first ${columnAlone[0]?.frame})`);
        // fix/r4-immobile: a still band (the manifest's stillAt) shows its one
        // position on every fight frame.
        const stillAt = manifest.boss?.regions?.[session.bossRegion - 1]?.stillAt ?? null;
        if (stillAt !== null) {
          const moved = fight.filter((row) => row.boss_shown_pos !== stillAt);
          invariant(moved.length === 0,
            `${session.id}: the still band at ${moved[0]?.boss_shown_pos}, not ${stillAt} (frame ${moved[0]?.frame})`);
        }
        const shown = on.filter((row) => row.gravity_column !== 0).length;
        session.regionRoute.gravity = { pull_frames: on.length, steps: on.at(-1).gravity_steps,
          column_frames: shown, off_frame: firstOff?.frame ?? null };
        console.log(`${session.id}: the pull on ${on.length} boss frames, ${on.at(-1).gravity_steps} steps, ` +
          `the column shown on ${shown}, off for good at frame ${firstOff?.frame ?? "-"}`);
      }
      // S5-5 (feat/boss-region-2, Phase B; the owner's design of 2026-10-14
      // and his answers of 2026-10-15): a region with sliding rails and a
      // hangar. Subject: the fight frames. Per side: the slides done (rail_k)
      // and the front guns destroyed that slide the rail (rail_dead) never go
      // back and step by one; a slide only after a kill (k <= dead <= k + 1),
      // within delay + pitch x framesPerStep frames plus the quiet frames it
      // waits for; never past the last position. A slide that reaches the
      // last position with the cannon standing covers it: that cannon then
      // never falls (invulnerable) and its laser fires again if the fight runs
      // on for 700 frames (it keeps firing). The doors fall before the core;
      // no escort is admitted once they have fallen; never two Lights at once
      // (decision AI). The careless sessions (region-N-finale-*) must cover a
      // cannon (subject).
      const railRegion = manifest.boss?.regions?.[session.bossRegion - 1]?.rails ?? null;
      const hangarRegion = manifest.boss?.regions?.[session.bossRegion - 1]?.hangar ?? null;
      if (railRegion !== null && railRegion !== undefined && hangarRegion !== null && hangarRegion !== undefined) {
        const fight = rows.filter((row) => row.boss_state === 1 && row.boss_entry !== 1);
        invariant(fight.length > 0, `${session.id}: no fight frame (subject empty)`);
        const nibble = (value, side) => (value >> (4 * side)) & 15;
        const alive = (row, index) => ((row.boss_alive >> index) & 1) === 1;
        const slideBound = railRegion.delayFrames + railRegion.pitch * railRegion.framesPerStep + 40;
        const slides = [0, 0], covers = [];
        const deadAt = [null, null];
        for (let i = 1; i < fight.length; i += 1) {
          const before = fight[i - 1], row = fight[i];
          for (const side of [0, 1]) {
            const k0 = nibble(before.rail_k, side), k1 = nibble(row.rail_k, side);
            const d0 = nibble(before.rail_dead, side), d1 = nibble(row.rail_dead, side);
            invariant(k1 >= k0 && k1 - k0 <= 1 && k1 <= railRegion.positions,
              `${session.id}: rail ${side} slid ${k0} -> ${k1} on frame ${row.frame}`);
            invariant(d1 >= d0 && d1 - d0 <= 1, `${session.id}: rail ${side}'s kills ${d0} -> ${d1} on frame ${row.frame}`);
            invariant(k1 <= d1 && d1 <= k1 + 1,
              `${session.id}: rail ${side} at ${k1} slides with ${d1} front-gun kills on frame ${row.frame}`);
            if (d1 > d0) deadAt[side] = row.frame;
            if (k1 > k0) {
              slides[side] += 1;
              invariant(deadAt[side] !== null && row.frame - deadAt[side] <= slideBound,
                `${session.id}: rail ${side}'s slide ended on frame ${row.frame}, ${row.frame - (deadAt[side] ?? 0)} frames ` +
                `after its kill (bound ${slideBound})`);
              const cannon = railRegion.sides[side].cannonIndex;
              if (k1 === railRegion.positions && alive(row, cannon)) covers.push({ side, frame: row.frame, cannon });
            }
          }
        }
        for (const cover of covers) {
          const after = fight.filter((row) => row.frame >= cover.frame);
          const fell = after.find((row) => !alive(row, cover.cannon));
          invariant(fell === undefined,
            `${session.id}: the cannon covered on frame ${cover.frame} fell on frame ${fell?.frame}`);
          const laser = cover.side;          // cannon-l is laser 0; cannon-r slot 1's twin, laser 1
          if (after.length >= 700) {
            const fired = after.some((row) => ((row.laser_states >> (2 * laser)) & 3) === 2);
            invariant(fired, `${session.id}: the cannon covered on frame ${cover.frame} never fired again`);
          }
        }
        if (session.id.startsWith(`region-${session.bossRegion}-finale-`)) {
          invariant(covers.length > 0, `${session.id}: the careless order covered no cannon (subject empty)`);
        }
        // S5-5 Phase B (the owner's looks of 2026-10-15, "B - the window" and
        // "the armour between the cannon and the player"): the bays. Subject:
        // the fight frames. Locked at the start: neither cannon exposed, both
        // armour cells the doors' bars, a shot in a bay stopped under its
        // armour row. A cannon is exposed only once its side's first front gun
        // has fallen, and at most UNLOCK_BOUND frames after it; while it stands
        // exposed and uncovered (UNLOCK_SETTLE frames on) its armour cell holds
        // no bars, its bay's shots stop under its lens row and meet the cannon. A
        // covered cannon is never met by a shot again and its armour never
        // returns. No beam line ever lies in the cannons' rows; a beam's
        // armour-row bit (both lines) is off while its cannon was locked as the
        // frame began (the frame hook reads the frame's start) and on once it
        // was open or covered; on under the band in every state.
        const bays = railRegion.sides.map((side) => side.bay);
        if (bays.every((bay) => bay !== undefined)) {
          const UNLOCK_BOUND = 8, UNLOCK_SETTLE = 6;
          const exposedOf = (row, index) => ((row.boss_exposed >> index) & 1) === 1;
          const byte = (value, k) => (value >>> (8 * k)) & 0xff;
          const stopUnder = (row) => BOSS_BAND_TOP_Y + 8 * (row + 1);
          const first = fight[0];
          invariant(railRegion.sides.every((side) => !exposedOf(first, side.cannonIndex)),
            `${session.id}: a bay is open at the start (exposed ${first.boss_exposed})`);
          // feat/boss-order-scale: "at the start" is the fight's first 16
          // frames, not its first frame - a shot that meets a locked bay's
          // armour on that frame draws the deflection glyph there for its
          // ring's few frames (MEASURED: boss-aim-2 on the Bastion's region-4
          // route, s3: cells $B4 $B4 $40, the left bay deflecting); the bars
          // must show in both bays on one of them.
          const barred = (row) => byte(row.bay_cells, 2) !== 0 && byte(row.bay_cells, 0) === byte(row.bay_cells, 2) &&
            byte(row.bay_cells, 1) === byte(row.bay_cells, 2);
          invariant(fight.slice(0, 16).some(barred),
            `${session.id}: the bays' armour rows are not the doors' bars at the start (cells ${first.bay_cells})`);
          bays.forEach((bay, side) => invariant(byte(first.bay_stops, side) === stopUnder(bay.armourRow),
            `${session.id}: bay ${side}'s shots stop on line ${byte(first.bay_stops, side)} at the start, not under its armour`));
          const firstKill = [null, null], openedAt = [null, null], coveredAt = [null, null];
          for (const cover of covers) coveredAt[cover.side] = cover.frame;
          let beamFrames = 0;
          for (let i = 1; i < fight.length; i += 1) {
            const before = fight[i - 1], row = fight[i];
            invariant((row.beam_rows & 0x28) === 0, `${session.id}: a beam line in the cannons' rows on frame ${row.frame}`);
            railRegion.sides.forEach((side, s) => {
              const cannon = side.cannonIndex, bay = bays[s];
              if (firstKill[s] === null && nibble(row.rail_dead, s) >= 1) firstKill[s] = row.frame;
              const open = exposedOf(row, cannon);
              if (open && openedAt[s] === null) openedAt[s] = row.frame;
              invariant(!open || firstKill[s] !== null,
                `${session.id}: bay ${s} opened on frame ${row.frame} before its rail's first kill`);
              if (firstKill[s] !== null && alive(row, cannon) && row.frame - firstKill[s] > UNLOCK_BOUND) {
                invariant(open, `${session.id}: bay ${s} still locked ${row.frame - firstKill[s]} frames after its rail's first kill`);
              }
              const coveredNow = coveredAt[s] !== null && row.frame >= coveredAt[s];
              const maps = [byte(row.bay_maps, 2 * s), byte(row.bay_maps, 2 * s + 1)];
              if (open && openedAt[s] !== null && row.frame - openedAt[s] >= UNLOCK_SETTLE) {
                // (the bars - the doors' locked glyph at the start - not "empty": a
                // shot crossing the armour row is drawn in its cell)
                invariant(byte(row.bay_cells, s) !== byte(first.bay_cells, 2),
                  `${session.id}: bay ${s}'s armour still drawn on frame ${row.frame}`);
                if (alive(row, cannon) && !coveredNow && nibble(row.rail_k, s) < railRegion.positions && row.rail_sliding === 0) {
                  invariant(byte(row.bay_stops, s) === stopUnder(bay.lensRow) && maps.every((m) => m === cannon),
                    `${session.id}: the open bay ${s}'s shots do not meet its cannon's muzzle row on frame ${row.frame} ` +
                    `(stop ${byte(row.bay_stops, s)}, map ${maps})`);
                }
              }
              if (coveredNow) {
                invariant(maps.every((m) => m !== cannon), `${session.id}: the covered cannon ${s} met by a shot's column on frame ${row.frame}`);
              }
              for (const laser of [s]) {
                if (((row.laser_states >> (2 * laser)) & 3) !== 2) continue;
                const bit = [0, 0x08, 0x20][(row.laser_missiles >> (4 * laser)) & 15] ?? 0;
                invariant(bit !== 0, `${session.id}: laser ${laser}'s beam with no missile on frame ${row.frame}`);
                const locked = !exposedOf(before, cannon);
                // feat/boss-order-scale (the L, decision AX 5 and 13): a covered
                // cannon's beam starts under the rail's foot - off on the armour
                // row, as a locked bay's - once its rail stands at its last
                // position as the frame begins (rail_veil reads rail_k).
                const underFoot = railRegion.foot !== undefined && nibble(before.rail_k, s) >= railRegion.positions;
                const want = locked || underFoot ? 0 : bit;
                invariant((row.beam_armour & bit) === want && ((row.beam_armour >> 8) & bit) === want,
                  `${session.id}: laser ${laser}'s beam ${locked ? "crosses its locked bay's armour"
                    : underFoot ? "crosses the rail's foot over its covered cannon" : "leaves a gap under its muzzle"} ` +
                  `on frame ${row.frame} (armour row ${row.beam_armour})`);
                invariant((row.beam_below & bit) === bit, `${session.id}: laser ${laser}'s beam is off under the band on frame ${row.frame}`);
                beamFrames += 1;
              }
            });
          }
          invariant(beamFrames > 0, `${session.id}: no beam in the fight (the beam clause's subject empty)`);
          session.regionRoute.bays = { first_kill: firstKill, opened: openedAt, covered: coveredAt, beam_frames: beamFrames };
          console.log(`${session.id}: bays - first kills ${firstKill.join(" / ")}, opened ${openedAt.join(" / ")}, covered ` +
            `${coveredAt.join(" / ")}, ${beamFrames} beam frames checked`);
        }
        const bossRows = rows.filter((row) => row.boss_state >= 1 && row.boss_entry !== 1);
        const fallOf = (index) => bossRows.find((row, i) => i > 0 && alive(bossRows[i - 1], index) && !alive(row, index));
        const doorsFell = fallOf(hangarRegion.doorsIndex);
        const coreFell = fallOf(hangarRegion.coreIndex);
        invariant(coreFell === undefined || (doorsFell !== undefined && doorsFell.frame <= coreFell.frame),
          `${session.id}: the core fell on frame ${coreFell?.frame} before the doors`);
        // S5-5 Phase B: the doors unlock (exposed) only once every cannon is
        // destroyed or covered and every rail gun destroyed; once they fall,
        // the core's armoured flank (the jamb) is armour to every shot. The
        // careful bot on MEDIUM keeps the doors phase short (the owner's call
        // of 2026-10-15: about 8-15 s, the time in the core), as the proxy
        // measures it (scripts/measure-boss-r2-fight.mjs).
        const doorsOpen = fight.find((row) => ((row.boss_exposed >> hangarRegion.doorsIndex) & 1) === 1);
        if (doorsOpen !== undefined && railRegion.sides.every((side) => side.bay !== undefined)) {
          railRegion.sides.forEach((side, s) => {
            const cannonGone = !alive(doorsOpen, side.cannonIndex) || covers.some((c) => c.side === s && c.frame <= doorsOpen.frame);
            invariant(cannonGone && side.gunIndices.every((g) => !alive(doorsOpen, g)),
              `${session.id}: the doors unlocked on frame ${doorsOpen.frame} with side ${s}'s cannon or a rail gun standing`);
          });
          if (hangarRegion.jamb !== null && hangarRegion.jamb !== undefined && doorsFell !== undefined) {
            const late = fight.filter((row) => row.frame > doorsFell.frame + 1);
            const open = late.filter((row) => row.jamb_map !== 0xfe);
            invariant(open.length === 0, `${session.id}: the core's flank (column ${hangarRegion.jamb}) not armour on ${open.length} ` +
              `frames after the doors fell (first ${open[0]?.frame})`);
          }
          if (/^boss-aim-careful(-dodge)?-1$/.test(session.id) && doorsFell !== undefined) {
            const seconds = (doorsFell.frame - doorsOpen.frame) * 4612 / 2231 / 50;
            invariant(seconds <= 15, `${session.id}: the doors phase ${seconds.toFixed(1)} s (the owner: about 8-15 s on MEDIUM)`);
          }
        }
        let escorts = 0, afterDoors = 0, together = 0;
        for (let i = 1; i < fight.length; i += 1) {
          let live = 0;
          for (let k = 0; k < LIGHT_TRACE_SLOTS; k += 1) {
            const now = fight[i][`light_state${k}`];
            if (LIGHT_LIVE_STATES.has(now)) live += 1;
            if (fight[i - 1][`light_state${k}`] === 0 && LIGHT_LIVE_STATES.has(now) && fight[i].frame === fight[i - 1].frame + 1) {
              escorts += 1;
              if (doorsFell !== undefined && fight[i].frame > doorsFell.frame) afterDoors += 1;
            }
          }
          if (live > 1) together += 1;
        }
        invariant(afterDoors === 0, `${session.id}: ${afterDoors} escorts admitted after the doors fell on frame ${doorsFell?.frame}`);
        invariant(together === 0, `${session.id}: two Lights live at once on ${together} fight frames`);
        session.regionRoute.rails = { slides, covers: covers.map(({ side, frame }) => ({ side, frame })),
          doors_fell_frame: doorsFell?.frame ?? null, core_fell_frame: coreFell?.frame ?? null, escorts };
        console.log(`${session.id}: rail slides ${slides.join(" / ")}, covers ${covers.map((c) => `${["left", "right"][c.side]}@${c.frame}`)
          .join(", ") || "none"}, the doors fell ${doorsFell?.frame ?? "-"}, the core ${coreFell?.frame ?? "-"}, ${escorts} escorts`);
      }
    }
    const staleHullDraws = rows.reduce((sum, row) => sum + row.hull_map_stale_draws, 0);
    invariant(staleHullDraws === 0,
      `${session.id} drew ${staleHullDraws} capital hull rows from maps changed since the last rebuild ` +
      `(slot E's contract: the hull maps are rebuilt at every gameplay start before any capital row)`);
    session.levelSummaryEvidence = levelSummaryClauses(session, summaryRecords, rows, atrPath);
    // draw_enemy_member publishes a member's 16-row P1/P2 body only on frames
    // where its Y moved. The licence for that skip is "the plane already holds
    // the body at the member's current Y", so hold every traced frame to it:
    // the emulator rebuilds the expected plane from ENEMY_MEMBER_STATE,
    // ENEMY_Y, ENEMY_ARCHETYPE and the archetype body table and counts the
    // visible rows that differ. Any nonzero count is a stale or torn sprite.
    const staleBodyRows = rows.filter((row) =>
      (row.enemy_pmg_mismatch1 ?? 0) !== 0 || (row.enemy_pmg_mismatch2 ?? 0) !== 0);
    invariant(staleBodyRows.length === 0, [
      `${session.id} published a stale or torn enemy PMG body on ` +
        `${staleBodyRows.length} frame(s)`,
      ...staleBodyRows.slice(0, 8).flatMap((row) => [0, 1]
        .filter((slot) => (row[`enemy_pmg_mismatch${slot + 1}`] ?? 0) !== 0)
        .map((slot) => `  frame ${row.frame} P${slot + 1}: ` +
          `${row[`enemy_pmg_mismatch${slot + 1}`]} visible row(s) differ, ` +
          `member_state=${row[`enemy_member${slot}_state`]} ` +
          `y=${row[`enemy_y${slot}`]} ` +
          `first_row=${row[`enemy_pmg_mismatch_row${slot + 1}`]} ` +
          `last_writer=$${(row[`enemy_pmg_mismatch_writer${slot + 1}`] ?? 0)
            .toString(16).padStart(4, "0")}`)),
    ].join("\n"));
    if (muzzleScreenshotPrefix !== undefined &&
        session.kind !== "broadside-transient-lifecycle") {
      const basename = path.basename(muzzleScreenshotPrefix);
      const paths = fs.readdirSync(buildDirectory)
        .filter((name) => name.startsWith(`${basename}-`) && name.endsWith(".png"))
        .filter((name) => name !== `${basename}-sequence.png`)
        .sort()
        .map((name) => path.join(buildDirectory, name));
      invariant(paths.length === 64,
        `${session.id} did not capture 64 consecutive capital-muzzle rasters`);
      const activeRows = rows.filter((row) => row.active_muzzles !== 0);
      const transientCodes = new Set([0x45, 0xd0, 0x51, 0xd2]);
      const broadsideOccludesMuzzle = (row, muzzleSlot) => [0, 1, 2].some((slot) => {
        const turret = row[`broad${slot}_turret`];
        const column = turret === 0 ? 8 : turret === 1 ? 31 : -1;
        return row[`broad${slot}_state`] !== 0 && column >= 0 &&
          row[`broad${slot}_pointer`] + column === row[`muzzle${muzzleSlot}_pointer`];
      });
      // Writer 4: a live, rendered fighter projectile standing on the tracked
      // muzzle's own cell. muzzle{N}_projectile is emitted by
      // dftrace_projectile_occludes and is 1 only while some projectile slot's
      // OWN screen pointer still equals that muzzle pointer AND the cell still
      // holds that slot's glyph family — presence, never history. It cannot
      // forgive a muzzle or launch-flash code, whose values are disjoint from
      // both projectile glyph families.
      const projectileOccludesMuzzle = (row, muzzleSlot) =>
        row[`muzzle${muzzleSlot}_projectile`] === 1;
      // Writer 5: a live break-up cell from the generic collisionless effect
      // pool standing on the tracked muzzle's own cell (2026-09-22). Same shape
      // as writer 4 and emitted the same way, by dftrace_effect_occludes: 1
      // only while some effect slot's OWN published screen pointer still equals
      // that muzzle pointer AND the cell still holds an effect-bank glyph. The
      // slot saved the covered cell into EFFECT_BACKING before it drew and
      // returns it when the cell expires, so the muzzle glyph is occluded for
      // those frames, not lost. The model did not need this term until the
      // Heavy break-up put a five-cell cluster wherever a Heavy dies, which in
      // a capital sector can be on a tracked muzzle: MEASURED,
      // capital-muzzle-ring-2-sweep-fire4 frames 3,811-3,812, muzzle 1 holding
      // $F7, the inverse fragment glyph the dark fade uses.
      const effectOccludesMuzzle = (row, muzzleSlot) =>
        row[`muzzle${muzzleSlot}_effect`] === 1;
      const occludedRows = rows.filter((row) => [0, 1].some((slot) =>
        row[`muzzle${slot}_pointer`] !== 0 &&
        !transientCodes.has(row[`muzzle${slot}_cell`]) &&
        broadsideOccludesMuzzle(row, slot)));
      const projectileOccludedRows = rows.filter((row) => [0, 1].some((slot) =>
        row[`muzzle${slot}_pointer`] !== 0 &&
        !transientCodes.has(row[`muzzle${slot}_cell`]) &&
        projectileOccludesMuzzle(row, slot)));
      invariant(activeRows.length > 0 && [0, 1].every((slot) =>
        activeRows.some((row) => row[`muzzle${slot}_domain`] === 0) &&
        activeRows.some((row) => row[`muzzle${slot}_domain`] === 1)),
      `${session.id} did not cover fixed-divider and ring domains for both hulls`);
      invariant(rows.every((row) => {
        const legalMuzzleCodes = [0, 1].filter((slot) =>
          row[`muzzle${slot}_pointer`] !== 0 &&
          transientCodes.has(row[`muzzle${slot}_cell`])).length;
        // Every active muzzle must be accounted for: it either shows its own
        // transient glyph, or writer 2 (a broadside hull), writer 4 (a live
        // rendered projectile) or writer 5 (a live break-up cell) is standing
        // on that exact cell this frame. The four are per-slot alternatives,
        // not a sum: a slot explained twice is still one slot, and a slot
        // explained by nothing at all still fails.
        // An active muzzle whose cell is empty, with no broadside and no
        // projectile on it, remains an error — including the frame after a
        // projectile leaves without erase_fighter_projectile_restore returning
        // the covered cell.
        const explainedMuzzles = [0, 1].filter((slot) =>
          row[`muzzle${slot}_pointer`] !== 0 &&
          (transientCodes.has(row[`muzzle${slot}_cell`]) ||
            broadsideOccludesMuzzle(row, slot) ||
            projectileOccludesMuzzle(row, slot) ||
            effectOccludesMuzzle(row, slot))).length;
        // Writer 3 of the ownership model above: a live launch flash owns its own
        // cell. Expired flashes, unowned addresses and stray muzzle codes still fail.
        return unownedHullTransientCells(row) === 0 && row.muzzle_pointer_errors === 0 &&
          row.broad_pointer_errors === 0 &&
          row.muzzle_code_cells === legalMuzzleCodes + legalLaunchFlashCells(row) &&
          explainedMuzzles === row.active_muzzles;
      }),
      `${session.id} observed a stale muzzle/flash code or invalid derived pointer`);
      invariant(activeRows.every((row) =>
        (row.muzzle0_domain !== 1 || ![0x45, 0x51].includes(row.muzzle_divider_allied)) &&
        (row.muzzle1_domain !== 1 || ![0xd0, 0xd2].includes(row.muzzle_divider_enemy))),
      `${session.id} retained a transient on the fixed divider after ring transition`);
      const warningRows = rows.filter((row) => [0, 1, 2].some((slot) =>
        row[`broad${slot}_state`] === 1));
      const flyingRows = rows.filter((row) => [0, 1, 2].some((slot) =>
        row[`broad${slot}_state`] === 2));
      const flashRows = rows.filter((row) => [0, 1, 2].some((slot) =>
        row[`broad${slot}_flash`] !== 0));
      invariant(warningRows.length > 0 && flyingRows.length > 0 && flashRows.length > 0,
        `${session.id} did not cover warning, launch flash and flying BROADSIDE`);
      const wraps = rows.slice(1).filter((row, index) =>
        row.engine_a2_head > rows[index].engine_a2_head).length;
      invariant(wraps >= 3, `${session.id} covered only ${wraps} A2 ring wraps`);
      const sheetPath = path.join(buildDirectory, session.kind === "provisional-capital-cold" ||
        session.kind === "broadside-transient-lifecycle"
        ? `${session.id}-muzzle-sequence.png` : "capital-muzzle-clean-sequence.png");
      writeScreenshotContact(paths, sheetPath, 8);
      const transitionRows = activeRows.filter((row, index) => index === 0 ||
        row.muzzle0_domain !== activeRows[index - 1].muzzle0_domain ||
        row.muzzle1_domain !== activeRows[index - 1].muzzle1_domain);
      const evidence = {
        session: session.id,
        emulator: "Atari800 7.1.2 PAL/XL",
        production_artifact: path.relative(rootDirectory, atrPath),
        frames: rows.length,
        maximum_wall_cycles: Math.max(...rows.map((row) => row.wall_cycles)),
        missed_frames: rows.reduce((sum, row) => sum + row.missed_frames, 0),
        ring_wraps: wraps,
        active_muzzle_frames: activeRows.length,
        warning_frames: warningRows.length,
        flash_frames: flashRows.length,
        flying_frames: flyingRows.length,
        legal_broadside_muzzle_occlusion_frames: occludedRows.length,
        legal_projectile_muzzle_occlusion_frames: projectileOccludedRows.length,
        maximum_muzzle_codes: Math.max(...rows.map((row) => row.muzzle_code_cells)),
        // Unowned by any of the three writers; a live launch flash is not an orphan.
        maximum_illegal_codes: Math.max(...rows.map(unownedHullTransientCells)),
        live_launch_flash_cells: rows.filter((row) => legalLaunchFlashCells(row) === 1).length,
        pointer_errors: rows.reduce((sum, row) => sum + row.muzzle_pointer_errors +
          row.broad_pointer_errors, 0),
        transitions: transitionRows.map((row) => ({
          frame: row.frame,
          ring_head: row.engine_a2_head,
          allied: {
            domain: row.muzzle0_domain, row: row.muzzle0_row,
            pointer: row.muzzle0_pointer, cell: row.muzzle0_cell,
          },
          enemy: {
            domain: row.muzzle1_domain, row: row.muzzle1_row,
            pointer: row.muzzle1_pointer, cell: row.muzzle1_cell,
          },
          divider: [row.muzzle_divider_allied, row.muzzle_divider_enemy],
        })),
        screenshot_sequence: path.relative(rootDirectory, sheetPath),
        raw_trace: path.relative(rootDirectory, outputPath),
        passed: true,
      };
      fs.writeFileSync(path.join(buildDirectory, `${session.id}-evidence.json`),
        `${JSON.stringify(evidence, null, 2)}\n`);
    }
    if (session.kind === "broadside-transient-lifecycle") {
      const launches = [0, 1].map(() => [0, 0, 0]);
      const releases = [0, 1].map(() => [0, 0, 0]);
      for (let index = 1; index < rows.length; ++index) for (let slot = 0; slot < 3; ++slot) {
        const row = rows[index];
        const previous = rows[index - 1];
        if (row[`broad${slot}_state`] === 2 && previous[`broad${slot}_state`] === 1)
          launches[row[`broad${slot}_owner`]][slot] += 1;
        if (row[`broad${slot}_state`] === 0 && previous[`broad${slot}_state`] !== 0)
          releases[previous[`broad${slot}_owner`]][slot] += 1;
      }
      const maximum = Math.max(...rows.map((row) => row.wall_cycles));
      const missed = rows.reduce((sum, row) => sum + row.missed_frames, 0);
      const extraVbi = rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0);
      const overruns = rows.filter((row) => row.wall_cycles > SHIELD_BOOSTER_HARD_GATE_CYCLES);
      const transientViolations = rows.filter((row) =>
        row.broad_screen_orphan_cells !== 0 || row.broad_screen_missing_cells !== 0 ||
        [0, 1, 2].some((slot) => row[`broad_pmg_orphan_rows${slot}`] !== 0 ||
          row[`broad_pmg_missing_rows${slot}`] !== 0) ||
        row.broad_pre_rotate_screen_transients !== 0);
      const wraps = rows.slice(1).filter((row, index) =>
        row.engine_a2_head > rows[index].engine_a2_head).length;
      invariant(launches.every((owner) => owner.reduce((sum, value) => sum + value, 0) >= 20),
        `${session.id} did not observe 20 natural launches from both owners`);
      invariant(wraps >= 100, `${session.id} covered only ${wraps} A2 ring wraps`);
      invariant(transientViolations.length === 0,
        `${session.id} violated the full-playfield transient invariant`);
      invariant(missed === 0 && extraVbi === 0 && overruns.length === 0,
        `${session.id} missed PAL timing: missed=${missed}, extra=${extraVbi}, overruns=${overruns.length}`);
      const evidencePath = path.join(buildDirectory, `${session.id}-transient-evidence.json`);
      const framePaths = fs.readdirSync(buildDirectory)
        .filter((name) => name.startsWith(`${session.id}-frame-`) && name.endsWith(".png"))
        .sort().map((name) => path.join(buildDirectory, name));
      invariant(framePaths.length === 64,
        `${session.id} did not capture its 64-frame raster sequence`);
      const sheetPath = path.join(buildDirectory, `${session.id}-muzzle-sequence.png`);
      writeScreenshotContact(framePaths, sheetPath, 8);
      fs.writeFileSync(evidencePath, `${JSON.stringify({
        schema_version: 1,
        artifact_sha256: runtimeArtifacts,
        artifact: session.medium,
        difficulty: session.difficulty === 1 ? "MEDIUM" : "HARD",
        input_replay: session.policy,
        frames: rows.length,
        launches: { allied: launches[0], hostile: launches[1] },
        releases: { allied: releases[0], hostile: releases[1] },
        ring_wraps: wraps,
        invariant: {
          actual_minus_expected_transient_cells: 0,
          expected_minus_actual_transient_cells: 0,
          pre_rotate_screen_transients: 0,
          backing_contamination: 0,
        },
        timing: {
          maximum_wall_cycles: maximum,
          gate_cycles: SHIELD_BOOSTER_HARD_GATE_CYCLES,
          gate_headroom: SHIELD_BOOSTER_HARD_GATE_CYCLES - maximum,
          missed_frames: missed,
          extra_vbi_boundaries: extraVbi,
          physical_overruns: overruns.length,
        },
        csv: path.relative(rootDirectory, outputPath),
        compositor: path.relative(rootDirectory, broadsideCompositorOutput),
        png: path.relative(rootDirectory, sheetPath),
        passed: true,
      }, null, 2)}\n`);
    }
    if (session.kind === "provisional-capital-cold") {
      const previous = (index, field) => index === 0 ? 0 : rows[index - 1][field];
      const warningStarts = [];
      const flashStarts = [];
      const launches = [];
      const shownByOwner = [0, 0];
      const warningsByOwner = [0, 0];
      const flashesByOwner = [0, 0];
      const launchesByOwner = [0, 0];
      const releasesByOwner = [0, 0];
      for (let index = 0; index < rows.length; ++index) {
        const row = rows[index];
        for (let owner = 0; owner < 2; ++owner) {
          const atNewStation = row[`muzzle${owner}_pointer`] !== 0 &&
            row[`muzzle${owner}_domain`] === 0 && row[`muzzle${owner}_row`] === 0;
          const wasAtNewStation = index !== 0 &&
            rows[index - 1][`muzzle${owner}_pointer`] !== 0 &&
            rows[index - 1][`muzzle${owner}_domain`] === 0 &&
            rows[index - 1][`muzzle${owner}_row`] === 0;
          if (atNewStation && !wasAtNewStation) shownByOwner[owner] += 1;
        }
        for (let slot = 0; slot < 3; ++slot) {
          const state = row[`broad${slot}_state`];
          const turret = row[`broad${slot}_turret`];
          if (turret !== 255 && state === 1 && previous(index, `broad${slot}_state`) !== 1) {
            warningStarts.push(row);
            warningsByOwner[turret] += 1;
          }
          if (turret !== 255 && row[`broad${slot}_flash`] > 0 &&
              previous(index, `broad${slot}_flash`) === 0) {
            flashStarts.push(row);
            flashesByOwner[turret] += 1;
          }
          if (turret !== 255 && state === 2 && previous(index, `broad${slot}_state`) === 1) {
            launches.push(row);
            launchesByOwner[turret] += 1;
          }
          const previousState = previous(index, `broad${slot}_state`);
          const previousTurret = index === 0 ? 255 : rows[index - 1][`broad${slot}_turret`];
          if (state === 0 && previousState !== 0 && previousTurret < 2)
            releasesByOwner[previousTurret] += 1;
        }
      }
      const admission = rows.find((row) => row.sector_state !== 7);
      const admissionTraceFrame = admission?.frame ?? Number.POSITIVE_INFINITY;
      const firstAllied = rows.find((row) => row.frame >= admissionTraceFrame &&
        row.capital_visible_allied_cells > 0);
      const firstEnemy = rows.find((row) => row.frame >= admissionTraceFrame &&
        row.capital_visible_enemy_cells > 0);
      const firstBoth = rows.find((row) => row.frame >= admissionTraceFrame &&
        row.capital_visible_allied_cells > 0 && row.capital_visible_enemy_cells > 0);
      const complete = admission === undefined ? undefined : rows.find((row) =>
        row.frame > admission.frame && row.sector_state === 7);
      const maximumWall = Math.max(...rows.map((row) => row.wall_cycles));
      const missed = rows.reduce((sum, row) => sum + row.missed_frames, 0);
      const extraVbi = rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0);
      const overruns = rows.filter((row) =>
        row.wall_cycles > SHIELD_BOOSTER_HARD_GATE_CYCLES).length;
      invariant(admission?.gameplay_frame === 50,
        `${session.id} first capital admission was gameplay frame ${admission?.gameplay_frame}`);
      invariant(firstAllied !== undefined && firstEnemy !== undefined && firstBoth !== undefined,
        `${session.id} did not show both capital hulls in the final displayed rows`);
      invariant(complete !== undefined,
        `${session.id} did not complete the full capital traversal`);
      invariant(warningStarts.length > 0 && flashStarts.length > 0 && launches.length > 0,
        `${session.id} observed ${warningStarts.length}/${flashStarts.length}/${launches.length} ` +
        "enemy warning/flash/launch starts");
      invariant(rows.every((row) => unownedHullTransientCells(row) === 0 &&
        row.muzzle_pointer_errors === 0 && row.broad_pointer_errors === 0),
      `${session.id} regressed tracked-muzzle legality`);
      invariant(missed === 0 && extraVbi === 0 && overruns === 0,
        `${session.id} missed PAL timing: missed=${missed}, extra=${extraVbi}, overruns=${overruns}`);
      const entryPaths = Array.from({ length: 150 }, (_, frame) =>
        `${provisionalEntryPrefix}-${String(frame).padStart(3, "0")}.png`);
      invariant(entryPaths.every((entryPath) => fs.existsSync(entryPath)),
        `${session.id} did not capture 150 cold-start entry rasters`);
      const selectedEntryPaths = [...new Set([
        48, 49, 50, 51, 52,
        Math.max(0, firstBoth.frame - 2), firstBoth.frame - 1, firstBoth.frame,
        firstBoth.frame + 1, firstBoth.frame + 2,
      ])].filter((frame) => frame >= 0 && frame < entryPaths.length)
        .map((frame) => entryPaths[frame]);
      const entrySheet = path.join(buildDirectory, `${session.id}-entry-sequence.png`);
      writeScreenshotContact(selectedEntryPaths, entrySheet, 5);
      const evidencePath = path.join(buildDirectory, `${session.id}-evidence.json`);
      const priorEvidence = JSON.parse(fs.readFileSync(evidencePath, "utf8"));
      const compositorEvents = fs.readFileSync(broadsideCompositorOutput, "utf8").trim()
        .split(/\n/).filter(Boolean).map((line) => JSON.parse(line));
      const compositorFrames = compositorEvents.filter(({ event }) => event === "frame_end");
      const overlapEpisodes = [];
      const openOverlaps = new Map();
      const overlappingPairs = (frame) => {
        const result = [];
        for (const [left, right] of [[0, 1], [0, 2], [1, 2]]) {
          const first = frame.slots[left];
          const second = frame.slots[right];
          if (first.state !== 2 || second.state !== 2 || first.owner === second.owner)
            continue;
          if (first.footprint_address.some((address) => address !== 0 &&
              second.footprint_address.includes(address))) result.push([left, right]);
        }
        return result;
      };
      for (const [index, frame] of compositorFrames.entries()) {
        const currentKeys = new Set();
        for (const pair of overlappingPairs(frame)) {
          const key = pair.join("-");
          currentKeys.add(key);
          if (!openOverlaps.has(key)) openOverlaps.set(key, { pair, start: index, end: index });
          else openOverlaps.get(key).end = index;
        }
        for (const [key, episode] of openOverlaps) if (!currentKeys.has(key)) {
          overlapEpisodes.push(episode);
          openOverlaps.delete(key);
        }
      }
      overlapEpisodes.push(...openOverlaps.values());
      const passThroughEpisodes = overlapEpisodes.flatMap(({ pair, start, end }) => {
        const before = compositorFrames[start - 1];
        const overlap = compositorFrames[start];
        const after = compositorFrames[end + 1];
        if (before === undefined || after === undefined ||
            !pair.every((slot) => before.slots[slot].state === 2 &&
              overlap.slots[slot].state === 2 && after.slots[slot].state === 2)) return [];
        const continued = pair.every((slot) => {
          const owner = overlap.slots[slot].owner;
          const delta = after.slots[slot].x - overlap.slots[slot].x;
          return owner === 0 ? delta > 0 : delta < 0;
        });
        if (!continued) return [];
        const compactFrame = (frame) => ({
          frame: frame.frame,
          orphan_codes: frame.orphan_codes,
          slots: pair.map((slot) => ({
            slot,
            owner: frame.slots[slot].owner,
            state: frame.slots[slot].state,
            x: frame.slots[slot].x,
            y: frame.slots[slot].y,
            raster_x: frame.slots[slot].raster_x,
            raster_y: frame.slots[slot].raster_y,
            footprint_address: frame.slots[slot].footprint_address,
            footprint_cell: frame.slots[slot].footprint_cell,
            backing: frame.slots[slot].backing,
          })),
        });
        return [{ pair, overlap_frames: end - start + 1,
          before: compactFrame(before), overlap: compactFrame(overlap),
          after: compactFrame(after) }];
      });
      invariant(session.difficulty === 0 || passThroughEpisodes.length >= 3,
        `${session.id} observed only ${passThroughEpisodes.length} natural shell pass-throughs`);
      invariant(compositorEvents.every(({ orphan_codes }) => orphan_codes === 0),
        `${session.id} retained an orphan capital-shell glyph`);
      fs.writeFileSync(evidencePath, `${JSON.stringify({
        ...priorEvidence,
        cold_start: true,
        admission: { trace_frame: admission.frame, gameplay_frame: admission.gameplay_frame },
        first_visible: {
          allied: { trace_frame: firstAllied.frame, gameplay_frame: firstAllied.gameplay_frame },
          enemy: { trace_frame: firstEnemy.frame, gameplay_frame: firstEnemy.gameplay_frame },
          both: { trace_frame: firstBoth.frame, gameplay_frame: firstBoth.gameplay_frame },
        },
        traversal_complete: {
          trace_frame: complete.frame, gameplay_frame: complete.gameplay_frame,
        },
        observed_cycles: {
          warnings: warningStarts.map(({ frame, gameplay_frame }) => ({ frame, gameplay_frame })),
          flashes: flashStarts.map(({ frame, gameplay_frame }) => ({ frame, gameplay_frame })),
          launches: launches.map(({ frame, gameplay_frame }) => ({ frame, gameplay_frame })),
        },
        station_counts: {
          generated: [10, 15, 20][session.difficulty],
          accepted: [10, 15, 20][session.difficulty],
          shown: { allied: shownByOwner[0], enemy: shownByOwner[1] },
          warnings: { allied: warningsByOwner[0], enemy: warningsByOwner[1] },
          flashes: { allied: flashesByOwner[0], enemy: flashesByOwner[1] },
          launches: { allied: launchesByOwner[0], enemy: launchesByOwner[1] },
          releases: { allied: releasesByOwner[0], enemy: releasesByOwner[1] },
        },
        shell_pass_through: {
          episodes: passThroughEpisodes.length,
          orphan_codes: 0,
          sequences: passThroughEpisodes,
          raw_compositor_trace: path.relative(rootDirectory, broadsideCompositorOutput),
        },
        timing: {
          maximum_wall_cycles: maximumWall,
          hard_gate_cycles: SHIELD_BOOSTER_HARD_GATE_CYCLES,
          hard_gate_headroom: SHIELD_BOOSTER_HARD_GATE_CYCLES - maximumWall,
          pal_headroom: PAL_FRAME_CYCLES - maximumWall,
          missed_frames: missed, deadline_overruns: overruns, extra_vbi_boundaries: extraVbi,
        },
        entry_screenshot_sequence: path.relative(rootDirectory, entrySheet),
      }, null, 2)}\n`);
    }
    // M5b-S4b (decision 13; owner decisions Q4, Q9; docs/plans/boss-lasers.md
    // §7): the hostile lower-row contact, on the boss's laser. The retired
    // session's requirement - sixteen consecutive contact rasters around one
    // hostile hit in the lower rows, the hit through the canonical gate once,
    // no repeat, the raster boxes intersecting, PAL timing - is evaluated here
    // with the laser as the hostile source; the shell's own clauses stay with
    // capital-contact-hostile-medium (§7 lists where each is covered).
    if (capitalContactPrefix !== undefined && session.kind === "lower-playfield-laser-contact") {
      const basename = path.basename(capitalContactPrefix);
      const paths = fs.readdirSync(buildDirectory)
        .filter((name) => name.startsWith(`${basename}-`) && name.endsWith(".png"))
        .sort()
        .map((name) => path.join(buildDirectory, name));
      invariant(paths.length === 16,
        `${session.id} did not capture 16 consecutive contact rasters`);
      const contactIndex = rows.findIndex((row) => row.laser_damage_calls !== 0 &&
        row.player_health === 10 && row.player_lifecycle === 0 &&
        row.player_damage_cooldown === 0 && row.player_invulnerability === 0 &&
        row.pickup_booster_state !== 5);
      invariant(contactIndex > 0 && rows[contactIndex + 15] !== undefined,
        `${session.id} has no laser contact with the player able to take damage`);
      const contact = rows[contactIndex];
      const window = rows.slice(contactIndex, contactIndex + 16);
      invariant(window.reduce((sum, row) => sum + row.laser_damage_calls, 0) === 1 &&
        window.every((row) => row.capital_player_damage_calls === 0),
      `${session.id} did not enter the laser's damage call exactly once (and no shell's) in the capture window`);
      const laserState = (row, laser) => (row.laser_states >> (2 * laser)) & 3;
      const envelope = (row, hpos) => hpos !== 0 && hpos - row.player_x < 8 && hpos - row.player_x > -4;
      const laser = [0, 1, 2, 3].find((index) => laserState(contact, index) === 2 &&
        envelope(contact, contact[`laser_hpos${index}`]));
      invariant(laser !== undefined,
        `${session.id} damage occurred without a beam over the player's envelope on the contact frame`);
      invariant(contact.player_y >= 191,
        `${session.id} contact is not in the lower playfield rows (player_y ${contact.player_y})`);
      let beamStart = contactIndex;
      while (beamStart > 0 && laserState(rows[beamStart - 1], laser) === 2) beamStart -= 1;
      let warnStart = beamStart;
      while (warnStart > 0 && laserState(rows[warnStart - 1], laser) === 1) warnStart -= 1;
      invariant(beamStart - warnStart >= 24,
        `${session.id} the beam was warned for ${beamStart - warnStart} frames, not >= 24`);
      // VS65-201: the beam's damage is level 1's authored HARD laserDamage
      // (assets/levels/campaign-01.json bossDef), 10 until VS65-190 set it to
      // 5 (beam fairness, P5). A lethal hit (>= 10) kills and stops the beams;
      // a survived one leaves the beam burning. Either way the gate applies
      // the damage once, with the 25-frame cooldown, and no repeat follows.
      const expectedDamage = JSON.parse(fs.readFileSync(path.join(rootDirectory,
        "assets", "levels", "campaign-01.json"), "utf8")).bossDef.laserDamage.hard;
      const lethal = expectedDamage >= 10;
      const damage = 10 - contact.player_health_after;
      invariant(contact.player_health === 10 && damage === expectedDamage &&
        contact.player_lifecycle_after === (lethal ? 1 : 0) && contact.player_invulnerability === 0 &&
        contact.player_damage_cooldown_after === 25,
      `${session.id} did not apply HARD's ${expectedDamage} hull units through the canonical gate ` +
      `(health ${contact.player_health} -> ${contact.player_health_after}, lifecycle ` +
      `${contact.player_lifecycle_after}, cooldown ${contact.player_damage_cooldown_after})`);
      const after = rows.slice(contactIndex + 1, contactIndex + 25);
      invariant(after.every((row) => row.laser_damage_calls === 0 && (!lethal || row.laser_states === 0)),
        lethal ? `${session.id} a beam ran on or hit again while the player died`
          : `${session.id} a beam hit again within 24 frames of the survived contact`);
      const maximumWall = Math.max(...rows.map((row) => row.wall_cycles));
      const missed = rows.reduce((sum, row) => sum + row.missed_frames, 0);
      const extraVbi = rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0);
      const overruns = rows.filter((row) => row.wall_cycles > 32_568).length;
      invariant(missed === 0 && extraVbi === 0 && overruns === 0,
        `${session.id} missed PAL timing around the laser contact`);
      const sheetPath = path.join(buildDirectory, `${session.id}-contact-sequence.png`);
      const sheet = writeScreenshotContact(paths, sheetPath, 4);
      fs.writeFileSync(path.join(buildDirectory, `${session.id}-evidence.json`),
        `${JSON.stringify({
          session: session.id,
          source: "the boss's laser (boss_laser_damage)",
          emulator: "Atari800 7.1.2 PAL/XL",
          production_artifact: path.relative(rootDirectory, atrPath),
          contact_frame: contact.frame,
          laser,
          warning_frames: beamStart - warnStart,
          beam_frame: rows[beamStart].frame,
          beam_hpos: contact[`laser_hpos${laser}`],
          player: { x: contact.player_x, y: contact.player_y,
            hull: [contact.player_health, contact.player_health_after],
            lifecycle_after: contact.player_lifecycle_after,
            cooldown_after: contact.player_damage_cooldown_after },
          damage_hull_units: damage,
          timing: { maximum_wall_cycles: maximumWall, pal_headroom: 35_568 - maximumWall,
            missed_frames: missed, deadline_overruns: overruns, extra_vbi_boundaries: extraVbi },
          screenshot_sequence: sheet,
          raw_trace: path.relative(rootDirectory, outputPath),
          passed: true,
        }, null, 2)}\n`);
    }
    if (capitalContactPrefix !== undefined && session.kind !== "lower-playfield-laser-contact") {
      const basename = path.basename(capitalContactPrefix);
      const paths = fs.readdirSync(buildDirectory)
        .filter((name) => name.startsWith(`${basename}-`) && name.endsWith(".png"))
        .sort()
        .map((name) => path.join(buildDirectory, name));
      invariant(paths.length === 16,
        `${session.id} did not capture 16 consecutive contact rasters`);
      const damageRows = rows.filter((row) => row.capital_player_damage_calls !== 0 &&
        row.player_health_after < row.player_health &&
        [0, 1, 2].some((slot) => row[`broad${slot}_owner`] === session.contactOwner &&
          row[`broad${slot}_state`] === 3 && (row[`broad${slot}_collision`] & 1)));
      invariant(damageRows.length > 0 && damageRows[0].capital_player_damage_calls === 1,
        `${session.id} did not apply a first capital contact through the canonical pipeline`);
      const contactIndex = rows.indexOf(damageRows[0]);
      const before = rows[contactIndex - 1];
      const contact = rows[contactIndex];
      const after = rows[contactIndex + 1];
      invariant(before !== undefined && after !== undefined,
        `${session.id} contact is missing an adjacent trace frame`);
      if (session.kind === "lower-playfield-contact") {
        invariant(contact.player_y_after >= 191,
          `${session.id} contact is not in the lower playfield (y=${contact.player_y_after})`);
      }
      const slot = [0, 1, 2].find((index) =>
        contact[`broad${index}_owner`] === session.contactOwner &&
        contact[`broad${index}_state`] === 3 &&
        (contact[`broad${index}_collision`] & 1) !== 0);
      invariant(slot !== undefined && before[`broad${slot}_state`] === 2 &&
        contact.capital_collision_calls >= 1 && contact.capital_collision_calls <= 3,
      `${session.id} did not transition one matching FLYING shell to IMPACT`);
      invariant(contact.player_health > 2 && contact.player_health_after === contact.player_health - 2 &&
        contact.player_lives_after === 3 && contact.player_lifecycle_after === 0 &&
        contact.player_invulnerability_after === 0 &&
        contact.player_damage_cooldown_after === 25,
      `${session.id} did not apply exactly two HULL units through the canonical gate`);
      invariant(capitalCooldownWindowHeld(rows.slice(contactIndex, contactIndex + 25)),
      `${session.id} repeated damage after the projectile entered IMPACT`);
      // Final-raster boxes, the production collision's space since 4753399
      // (scripts/trace-clause-observers.mjs).
      const { shell: shellBox, player: playerBox, intersect } =
        capitalContactHitboxes(contact, slot);
      invariant(intersect,
        `${session.id} damage occurred without final-raster hitbox intersection`);
      const maximumWall = Math.max(...rows.map((row) => row.wall_cycles));
      const missed = rows.reduce((sum, row) => sum + row.missed_frames, 0);
      const extraVbi = rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0);
      const overruns = rows.filter((row) => row.wall_cycles > 32_568).length;
      invariant(missed === 0 && extraVbi === 0 && overruns === 0,
        `${session.id} missed PAL timing around projectile contact`);
      const sheetPath = path.join(buildDirectory, `${session.id}-contact-sequence.png`);
      const sheet = writeScreenshotContact(paths, sheetPath, 4);
      const frameEvidence = (row) => ({
        frame: row.frame,
        player: {
          x_before_update: row.player_x, y_before_update: row.player_y,
          x_final: row.player_x_after, y_final: row.player_y_after,
          hull_before_update: row.player_health, hull_final: row.player_health_after,
          life_final: row.player_lives_after,
          respawn_invulnerability_final: row.player_invulnerability_after,
          damage_cooldown_final: row.player_damage_cooldown_after,
        },
        projectile: {
          slot, owner: row[`broad${slot}_owner`], state: row[`broad${slot}_state`],
          logical_x: row[`broad${slot}_x`], logical_y: row[`broad${slot}_y`],
          raster_x: row[`broad${slot}_raster_x`], raster_row: row[`broad${slot}_raster_row`],
          raster_top: row[`broad${slot}_raster_top`],
          collision_or_backing: row[`broad${slot}_collision`],
        },
        calls: {
          collision: row.capital_collision_calls,
          player_damage: row.capital_player_damage_calls,
        },
      });
      fs.writeFileSync(path.join(buildDirectory, `${session.id}-evidence.json`),
        `${JSON.stringify({
          session: session.id,
          owner: session.contactOwner === 0 ? "Allied" : "Hostile",
          emulator: "Atari800 7.1.2 PAL/XL",
          production_artifact: path.relative(rootDirectory, atrPath),
          order: "update shell -> common collision -> canonical player damage -> late render",
          pipeline_entries_total: rows.reduce((sum, row) => sum + row.capital_player_damage_calls, 0),
          applied_contact_frames: damageRows.map((row) => row.frame),
          observed_cooldown_frames: Math.min(25, rows.length - contactIndex),
          damage_hull_units: 2,
          post_hit_cooldown_frames: 25,
          hitboxes: { shell: shellBox, player: playerBox },
          frames: {
            before: frameEvidence(before),
            contact: frameEvidence(contact),
            after: frameEvidence(after),
          },
          timing: {
            maximum_wall_cycles: maximumWall,
            pal_headroom: 35_568 - maximumWall,
            missed_frames: missed,
            deadline_overruns: overruns,
            extra_vbi_boundaries: extraVbi,
          },
          screenshot_sequence: sheet,
          raw_trace: path.relative(rootDirectory, outputPath),
          passed: true,
        }, null, 2)}\n`);
    }
    if (pickupContactPrefix !== undefined) {
      const basename = path.basename(pickupContactPrefix);
      const paths = fs.readdirSync(buildDirectory)
        .filter((name) => name.startsWith(`${basename}-`) && name.endsWith(".png"))
        .sort()
        .map((name) => path.join(buildDirectory, name));
      invariant(paths.length >= 8,
        `${session.id} did not capture the complete pickup/player contact window`);
      const contactRows = rows.filter((row) => row.pickup_state === 2 &&
        row.player_y >= row.pickup_y && row.player_y - row.pickup_y <= 40);
      invariant(JSON.stringify([...new Set(contactRows.map((row) =>
        row.pickup_render_phase))].sort()) === JSON.stringify([0, 2, 4, 6]),
      `${session.id} did not cover all four Hard pickup phases at player contact`);
      // PRIOR is $00, on every frame and in every sector state. RE-POINTED
      // 2026-09-28 (owner decision, docs/plans/pickup-colour.md §7 item 2):
      // the capsule is one PLAYER3 image, so nothing programs the GTIA fifth
      // player any more and the $10 this clause used to accept cannot occur.
      // The two-value allowance existed only because the renderer set $10 and
      // release_fighter_pickup_pmg_hardware restored $00, which left the OTHER
      // value on the two boundary frames; with the toggling gone the clause
      // states the stronger, exact fact.
      //
      // pickup_draw_calls no longer counts draws. Commit 04ae0a6 repointed
      // DFTRACE_PC_ENTITY_DRAW from render_weapon_pickup_overlay to
      // update_fighter_pickup_pmg (:485), which is the movement/collection/
      // booster policy wrapper (src/main.s:10415) and writes no pixels; the
      // real renderer is render_fighter_pickup_pmg and is not traced. The
      // wrapper is entered once on every gameplay frame, so `=== 1` held on
      // all 500 post-collection frames of this trace with no capsule on
      // screen: it asserted nothing. No column counts renderer entries, so
      // "exactly one draw" is not assertable here. The clause is repointed to
      // pickup_pmg_rows, which measures the published result directly -- the
      // capsule's 16 rows must be on its plane for every contact frame
      // (post-collection frames of the same trace read 0/2/4/6). VS65-213:
      // its visible rows - the capsule slides under the HUD, which clips it.
      // pickup_erase_calls is unaffected: DFTRACE_PC_ENTITY_ERASE is
      // clear_fighter_pickup_pmg, which does zero the capsule's rows.
      invariant(contactRows.every((row) => row.prior === 0x00 &&
        row.pickup_erase_calls === 1 && row.pickup_pmg_rows === pickupVisibleRows(row) &&
        row.pickup_erase_scanline > row.pickup_prev_y &&
        row.pickup_draw_scanline !== 0),
      `${session.id} changed GTIA priority, the single erase, or the published `
      + `16-row capsule at player contact`);
      const collectionRows = rows.filter((row) => (row.events & (1 << 19)) !== 0);
      // The fourth sub-clause was `pickup_draw_calls === 0`, and it has been
      // unsatisfiable by construction since 04ae0a6 (see the contact clause
      // above). While DFTRACE_PC_ENTITY_DRAW was bound to
      // render_weapon_pickup_overlay -- a character-overlay renderer reachable
      // only when ENTITY_ACTIVE_MASK != 0 -- the three sub-clauses formed one
      // coherent statement: collection cleared the mask, so the capsule glyph
      // was not redrawn on the collection frame. After the rebinding the
      // counter names the policy wrapper, through which the collection itself
      // passes, so it reads 1 on the collection frame and can never read 0.
      // pickup_pmg_rows restores the original intent against the plane the
      // capsule is actually drawn on -- PLAYER3 since 2026-09-28: it goes
      // 16 -> 0 on the collection frame and stays 0.
      invariant(collectionRows.length === 1 && collectionRows[0].pickup_booster_state === 3 &&
        collectionRows[0].entity_active_mask === 0 && collectionRows[0].pickup_pmg_rows === 0,
      `${session.id} did not collect and activate exactly once, or left the `
      + `capsule on its plane after collection`);
      const images = paths.map((framePath) =>
        decodeAtari800Screenshot(fs.readFileSync(framePath)));
      // This clause measures the capsule in the framebuffer, which is why it
      // stays a raster check and is not repointed at pickup_pmg_rows: the
      // memory counters and the beam can diverge (see
      // docs/diagnostics/stage-2b2d-pickup-raster-invisibility.json, where
      // 16/16 PMG rows were set at frame end, 0/16 at the beam crossing,
      // and the framebuffer was pure background). It is the only gate that
      // would catch that case.
      //
      // Window and colour are DERIVED from the same contact rows the clauses
      // above measure, not pinned as literals. Both halves of the old pin --
      // `rgb(13,58,115)` inside `x 140-164` -- went stale at f6eee5c, which
      // retired the character compositor: the capsule moved from character
      // cells to the missile plane, so its colour became COLPF3 ($46 here, not
      // $84 steel) and its column moved with it. The pin therefore counted
      // zero on every captured frame and failed the `>= 40` head clause on
      // frame 00, not only at the tail. The intent -- capsule present through
      // contact, gone three frames after collection -- and the >= 40 / < 40
      // thresholds are unchanged.
      //
      // RE-POINTED 2026-09-28 to COLPM3 (owner decision,
      // docs/plans/pickup-colour.md §7 items 1-2). Deriving the colour is what
      // makes that a one-line change: the capsule is one PLAYER3 image now, so
      // the register it wears is COLPM3 and the count follows it. COLPF3 stays
      // in the trace as the ENEMY accent of the very same frame, which is what
      // the clause below holds the capsule against.
      //
      // Horizontal mapping. The capsule is one player at HPOSP3 with
      // SIZEP3 = 0 -- eight colour clocks, the same eight the four
      // fifth-player missiles spanned -- so it still covers 16 pixels at this
      // capture scale. NOTE, discrepancy:
      // docs/diagnostics/stage-2b2e-pickup-capsule-silhouettes.json records
      // the mapping as `2*HPOS - 64 + 2*cc`, which assumes a wider crop
      // origin than these captures have. This build's own Atari800
      // screenshots are 256x192 and measure `2*(HPOS - 64) + 2*cc`, 64
      // pixels further left; the captures are the authority and the doc
      // carries the annotation.
      //
      // Vertical extent is the full image. The old `y 8-216` was scanline
      // space (8 = activeImageTop, 216 = gameplayBottom 240 - entityTop 24)
      // while the capture crop starts at scanline 24, so it had always
      // clipped -- harmlessly, but it described nothing real.
      const capsuleHpos = contactRows[0].pickup_hposp3;
      const capsuleColour = contactRows[0].colpm3;
      invariant(contactRows.every((row) => row.pickup_hposp3 === capsuleHpos &&
        row.colpm3 === capsuleColour && row.pickup_sizep3 === 0),
      `${session.id} moved the capsule column, changed COLPM3 or widened P3 `
      + `during contact, so one derived raster window cannot describe the `
      + `contact frames`);
      // THE CAPSULE MUST NOT WEAR AN ENEMY'S COLOUR (owner request 2026-09-28,
      // the whole point of the change). COLPF3 on these very frames is the
      // enemy accent the Light Wingman's wing, the Interceptor's pods and the
      // enemy capital mass are drawn in; COLPM1/COLPM2 are the Heavy hull. The
      // capsule's own register must differ from every one of them in HUE, not
      // merely in luminance, because luminance alone is what let a booster mark
      // read as an enemy at a glance.
      const hue = (byte) => (byte >> 4) & 0x0f;
      invariant(contactRows.every((row) => hue(row.colpm3) !== hue(row.colpf3) &&
        hue(row.colpm3) !== hue(row.colpm1) && hue(row.colpm3) !== hue(row.colpm2)),
      `${session.id} drew the capsule in an enemy hue: COLPM3 `
      + `$${capsuleColour.toString(16)} against COLPF3 `
      + `$${contactRows[0].colpf3.toString(16)}, COLPM1 `
      + `$${contactRows[0].colpm1.toString(16)}, COLPM2 `
      + `$${contactRows[0].colpm2.toString(16)}`);
      const capsuleLeft = 2 * capsuleHpos - 64 - (384 - images[0].width) / 2;
      const capsuleRight = capsuleLeft + 16;
      invariant(images.every((image) => capsuleLeft >= 0 && capsuleRight <= image.width),
        `${session.id} derived capsule window x ${capsuleLeft}-${capsuleRight} falls `
        + `outside the captured raster`);
      // The colour is resolved through each screenshot's own PLTE, so the
      // count follows COLPM3 to whatever RGB Atari800's palette gives it.
      const capsuleCounts = images.map((image) => countRgb(image, [
        image.palette[capsuleColour * 3],
        image.palette[capsuleColour * 3 + 1],
        image.palette[capsuleColour * 3 + 2],
      ], { left: capsuleLeft, top: 0, right: capsuleRight, bottom: image.height }));
      invariant(capsuleCounts.slice(0, -3).every((count) => count >= 40) &&
        capsuleCounts.slice(-3).every((count) => count < 40),
      `${session.id} final raster contains a cut capsule or stale post-collection `
      + `footprint (COLPM3 $${capsuleColour.toString(16)} in x ${capsuleLeft}-`
      + `${capsuleRight}: ${capsuleCounts.join(", ")})`);
      const sheetPath = path.join(buildDirectory,
        session.kind === "weapon-pickup-contact"
          ? "weapon-pickup-player-nose-contact.png"
          : "weapon-pickup-player-phase-overlap.png");
      const sheet = writeScreenshotContact(paths, sheetPath, Math.min(5, paths.length));
      const evidence = {
        session: session.id,
        emulator: "Atari800 7.1.2 PAL/XL",
        production_artifact: path.relative(rootDirectory, atrPath),
        frames: rows.length,
        maximum_wall_cycles: Math.max(...rows.map((row) => row.wall_cycles)),
        contact_phases: [...new Set(contactRows.map((row) => row.pickup_render_phase))].sort(),
        gtia_prior_values: [...new Set(contactRows.map((row) => row.prior))],
        collection_events: collectionRows.length,
        effect_state_after_collection: collectionRows[0].pickup_booster_state,
        missed_frames: rows.reduce((sum, row) => sum + row.missed_frames, 0),
        contact_frames: contactRows.map((row) => ({
          frame: row.frame,
          player: { x: row.player_x, y: row.player_y },
          pickup: { x: row.pickup_x, y: row.pickup_y, phase: row.pickup_render_phase },
          order: {
            pickup_erase_scanline: row.pickup_erase_scanline,
            player_erase_scanline: row.player_erase_scanline,
            player_draw_scanline: row.player_draw_scanline,
            pickup_draw_scanline: row.pickup_draw_scanline,
          },
          capsule_column: row.pickup_hposp3,
          plane_rows: row.pickup_plane_rows,
          plane_union: row.pickup_plane_union,
          missile_plane_rows: row.missile_plane_rows,
        })),
        capsule_colour: capsuleColour,
        enemy_accent_colpf3: contactRows[0].colpf3,
        raster_capsule_pixels: capsuleCounts,
        screenshot_contact: sheet,
        passed: true,
      };
      fs.writeFileSync(path.join(buildDirectory, `${session.id}-evidence.json`),
        `${JSON.stringify(evidence, null, 2)}\n`);
    }
    } catch (error) {
      sessionFailures.push({ session: session.id, message: error.message });
      console.error(`CLAUSE FAILURE ${session.id}: ${error.message}`);
      process.exitCode = 1;
    }
    // Outside the catch on purpose. A failed session still contributes its rows
    // and its summary, so the post-loop aggregates keep measuring this replay's
    // coverage and cannot fail for absence instead of for a real defect.
    allRows.push(...rows);
    summaries.push(sessionSummary(session, rows));
    console.log(`${session.id}: ${rows.length} frames, max ` +
      `${maximumRow(rows, (row) => row.wall_cycles).wall_cycles} wall cycles`);
    // Reported per replay, before any later gate invariant can abort the run.
    const palTimingAudit = auditPalTiming(session.id, rows);
    palTimingAudits.push(palTimingAudit);
    reportPalTimingAudit(palTimingAudit);
    if (!palTimingAudit.passed) process.exitCode = 1;
  }
  {
    const missEvents = reportPalTimingAudits(palTimingAudits, { perAudit: false });
    fs.writeFileSync(path.join(buildDirectory, "pal-timing-audit.json"),
      `${JSON.stringify({ distinct_miss_events: missEvents,
        passed: palTimingAuditsPassed(palTimingAudits), audits: palTimingAudits },
        null, 2)}\n`);
    // A distinct miss event is a real dropped PAL frame, so it fails the gate
    // whatever else the run was measuring.
    if (missEvents !== 0) process.exitCode = 1;
    if (!palTimingAuditsPassed(palTimingAudits)) process.exitCode = 1;
  }
  const bossEntrySessions = sessionsToRun.flatMap((session) => session.bossEntries
    .map((bossEntry) => ({ id: session.id, holdPlayerLives: session.holdPlayerLives, bossEntry })));
  const requiresBossEntry = sessionsToRun.some((session) => session.kind === "director-level-complete");
  const bossEntryBlackFramesCoverage = {
    clause: "at the banner's display-on store DMACTL changes from 0 to the banner mode, " +
      "with the banner display list and black background",
    subject: bossEntrySessions.length,
    observations: bossEntrySessions.map((session) => ({
      session: session.id, ...session.bossEntry.blackFrames,
    })),
    held: (!requiresBossEntry || bossEntrySessions.length > 0) &&
      bossEntrySessions.every((session) => session.bossEntry.blackFrames.violation === null),
  };
  recordClauseFailure("boss-entry-black-frames", !requiresBossEntry || bossEntrySessions.length > 0,
    "boss-entry black frames: no replay entered the boss");
  // feat/sector-flow (owner smoke of 2026-10-09, docs/plans/sector-flow.md
  // §4): no debris may be live on the boss entry frame. The world stops
  // there, so a live debris cell would stay frozen where it was, shootable,
  // for the whole fight. Subject: every boss entry of the run (ENTITY slot 0,
  // bit 0 of ENTITY_ACTIVE_MASK, on the entry row); it must be non-empty
  // whenever the run carries the director-complete replays.
  const bossEntryDebris = {
    clause: "no debris live on the boss entry frame (ENTITY_ACTIVE_MASK bit 0 clear on the entry row), " +
      "over every boss entry of the run",
    subject: bossEntrySessions.length,
    sessions: bossEntrySessions.map((session) => session.id),
    violations: bossEntrySessions
      .filter((session) => (session.bossEntry.entity_active_mask & 1) !== 0)
      .map((session) => ({ session: session.id, frame: session.bossEntry.frame,
        entity_x: session.bossEntry.entity_x, entity_y: session.bossEntry.entity_y })),
  };
  for (const violation of bossEntryDebris.violations) {
    recordClauseFailure(violation.session, false,
      `${violation.session} entered the boss at frame ${violation.frame} with debris live ` +
      `(x ${violation.entity_x}, y ${violation.entity_y}); it stays frozen on screen`);
  }
  if (sessionsToRun.some((session) => session.kind === "director-level-complete")) {
    recordClauseFailure("boss-entry-debris", bossEntryDebris.subject > 0,
      "no replay entered the boss: the boss-entry debris clause has no subject");
  }
  bossEntryDebris.held = bossEntryDebris.violations.length === 0 &&
    (bossEntryDebris.subject > 0 ||
      !sessionsToRun.some((session) => session.kind === "director-level-complete"));
  console.log(`Boss-entry debris clause: subject ${bossEntryDebris.subject} boss entries, ` +
    `${bossEntryDebris.violations.length} with debris live`);
  // S5-1 (owner decision Q8, plan s5-boss-regions §4.1, §6): every HUD cell
  // after the boss entry as it was before it - the booster's ten cells
  // included (the owner's smoke finding). Subject: every boss entry of the run.
  const bossEntryHud = {
    clause: "the HUD row (40 cells) when the install first reaches the main loop equals the row as the " +
      "boss entry began (but the lance meter's T and, since VS65-246, its four hollow cells on their blank " +
      "cells), over every boss entry of the run",
    subject: bossEntrySessions.length,
    sessions: bossEntrySessions.map((session) => session.id),
    violations: bossEntrySessions.flatMap((session) => {
      const { hud_before: before, hud_after: after } = session.bossEntry;
      if (before.length !== 80 || after.length !== 80) {
        return [{ session: session.id, frame: session.bossEntry.frame, cells: "no HUD snapshot" }];
      }
      // M6 stage 1b (the owner's smoke of e76ddee): the install writes the
      // lance meter's T (the boss sector's own cell, blank before); since
      // VS65-246 its four hollow cells too; every other cell as it was.
      const cells = bossEntryHudCells(session.bossEntry, session.holdPlayerLives !== undefined,
        manifest.boss?.lance?.hudMeter?.label, manifest.boss?.lance?.hudMeter);
      return cells.length === 0 ? [] : [{ session: session.id, frame: session.bossEntry.frame, cells,
        before, after }];
    }),
  };
  for (const violation of bossEntryHud.violations) {
    recordClauseFailure(violation.session, false,
      `${violation.session}'s HUD changed across the boss entry at frame ${violation.frame}: ` +
      `cells ${Array.isArray(violation.cells) ? violation.cells.join(",") : violation.cells}`);
  }
  if (sessionsToRun.some((session) => session.kind === "director-level-complete")) {
    recordClauseFailure("boss-entry-hud", bossEntryHud.subject > 0,
      "no replay entered the boss: the boss-entry HUD clause has no subject");
  }
  bossEntryHud.held = bossEntryHud.violations.length === 0 &&
    (bossEntryHud.subject > 0 || !sessionsToRun.some((session) => session.kind === "director-level-complete"));
  console.log(`Boss-entry HUD clause: subject ${bossEntryHud.subject} boss entries, ` +
    `${bossEntryHud.violations.length} with a HUD cell changed`);
  // S5-1 (owner decision Q9, plan s5-boss-regions §2.7): slot F's writers in
  // every replay, every phase. Allowed: the start-up writers that finished by
  // copy_hud_charset's last write (the boot loader's staging, the charset
  // copy), and after it only the sector reader - the region block's read at a
  // boss entry. Subject: the reader's slot F writes in the boss-entry replays.
  // S5-3: the field's code and state (region 3's block), from the boss link.
  const fieldWatch = (() => {
    const where = path.join(layout.inputDirectory, "boss.lbl");
    if (!fs.existsSync(where)) return null;
    const boss = parseViceLabels(fs.readFileSync(where, "utf8"));
    // S5-4: region 4's gravity well too - each region's code writing only
    // its own state (the two share BOSS_F_HOOK; one is in memory at a time).
    // S5-5: region 2's rails too - their code at the hook ([rail_hooks,
    // rail_code_end)) writing its state and scratch (in the block's room
    // before BOSS_F_HOOK; "B - the window" moved the scratch there).
    const owner = (feature) => manifest.boss.regions.find((region) => region[feature])?.region;
    const watches = [["field", "field_hooks", "field_state", "field_state", "field_state_end"],
      ["gravity", "gravity_hooks", "gravity_state", "gravity_state", boss.has("gravity_init") ? "gravity_init" : "gravity_state_end"],
      ["rails", "rail_hooks", "rail_code_end", "rail_scratch", "rail_scratch_end"],
      ["rails", "rail_hooks", "rail_code_end", "rail_state", "rail_state_end"]]
      .filter(([, hooks]) => boss.has(hooks))
      .map(([feature, hooks, codeEnd, state, end]) => ({
        bossOwner: owner(feature), codeStart: boss.get(hooks), codeEnd: boss.get(codeEnd),
        stateStart: boss.get(state), stateEnd: boss.get(end),
      }));
    // Citadel's one-shot entry trampoline rewrites only its two JMP operand
    // bytes. Admit the two exact STA PCs/targets, never general code writes.
    if (boss.has("gravity_init")) {
      for (const [offset, operand] of [[7, 1], [12, 2]]) {
        watches.push({ bossOwner: owner("gravity"), codeStart: boss.get("gravity_init") + offset,
          codeEnd: boss.get("gravity_init") + offset + 1,
          stateStart: boss.get("gravity_hooks") + operand,
          stateEnd: boss.get("gravity_hooks") + operand + 1 });
      }
    }
    return watches.length === 0 ? null : watches;
  })();
  const slotFWrites = slotFWriteClause(sessionWatches, {
    field: fieldWatch,
    dock: dockWatch.owner,
    labels, readerAddress: manifest.sectorReader.address,
    readerEnd: manifest.sectorReader.address + manifest.sectorReader.bytes,
    blockBytes: (manifest.boss?.slotF?.blocks?.[0]?.sectors ?? 0) * 128,
  });
  for (const violation of slotFWrites.violations) {
    recordClauseFailure(violation.session, false, `${violation.session}: ${violation.message}`);
  }
  // M6 stage 1 (decision BD 6): the window's unclaimed tail, the lance's run at its top.
  const windowTailWrites = manifest.boss?.lance === undefined ? null : (() => {
    const bossLabelPath = path.join(layout.inputDirectory, "boss.lbl");
    const boss = fs.existsSync(bossLabelPath) ? parseViceLabels(fs.readFileSync(bossLabelPath, "utf8")) : new Map();
    const campaign = parseViceLabels(fs.readFileSync(path.join(layout.inputDirectory, "campaign.lbl"), "utf8"));
    const attract = parseViceLabels(fs.readFileSync(path.join(layout.inputDirectory, "attract.lbl"), "utf8"));
    return windowTailWriteClause(sessionWatches, {
      labels, readerAddress: manifest.sectorReader.address,
      readerEnd: manifest.sectorReader.address + manifest.sectorReader.bytes,
      lanceAddress: manifest.boss.lance.address,
      lanceCodeEnd: boss.get("__LANCE_CODE_RUN__") + boss.get("__LANCE_CODE_SIZE__"),
      runBytes: manifest.boss.lance.capacityBytes,
      page: manifest.boss.lance.page === undefined ? null : { address: manifest.boss.lance.page.address,
        end: manifest.boss.lance.page.address + manifest.boss.lance.page.capacityBytes,
        bytes: manifest.boss.lance.page.capacityBytes },
      zeroPage: manifest.boss.lance.zeroPage === undefined ? null : { address: manifest.boss.lance.zeroPage.address,
        end: manifest.boss.lance.zeroPage.address + manifest.boss.lance.zeroPage.bytes,
        installStart: boss.get("__BOSS_INSTALL_RUN__") ?? boss.get("__BOSS_INSTALL_LOAD__"),
        installEnd: (boss.get("__BOSS_INSTALL_RUN__") ?? boss.get("__BOSS_INSTALL_LOAD__")) + (boss.get("__BOSS_INSTALL_SIZE__") ?? 0) },
      // VS65-194: slot D's two missile colours in the lance's reservation.
      laserColours: boss.get("b2_colour") === undefined || boss.get("b2_colour") >= 0x100 ? null : {
        address: boss.get("b2_colour"), end: boss.get("b2_colour") + 2,
        writers: ["D", "E"].map((slot) => [boss.get(`__BOSS_${slot}_CODE_RUN__`),
          boss.get(`__BOSS_${slot}_CODE_RUN__`) + boss.get(`__BOSS_${slot}_CODE_SIZE__`)]),
      },
      scoreState: {
        address: labels.get("score_bcd_top"),
        writers: [
          [labels.get("init_state"), labels.get("clear_pmg")],
          [labels.get("score_add_carry"), labels.get("score_add_carry") + 2],
          [labels.get("score_saturate"), labels.get("score_add_carry_done")],
          [campaign.get("_campaign_install"), campaign.get("__CAMPAIGN_STATE_RUN__")],
          [attract.get("attract_restore_state"), attract.get("attract_patch_game")],
        ],
      },
    });
  })();
  if (windowTailWrites !== null) {
    for (const violation of windowTailWrites.violations) {
      recordClauseFailure(violation.session, false, `${violation.session}: ${violation.message}`);
    }
    windowTailWrites.held = windowTailWrites.violations.length === 0;
    console.log(`Window tail write clause: ${windowTailWrites.sessions} replays watched, subject ` +
      `${windowTailWrites.subject} lance run reads, ${windowTailWrites.lanceWrites} lance-state writes, ` +
      `${windowTailWrites.violations.length} foreign writers`);
  }
  if (sessionsToRun.some((session) => session.kind === "director-level-complete")) {
    recordClauseFailure("slot-f-writes", slotFWrites.subject > 0,
      "no replay read a region block into slot F: the slot F write clause has no subject");
  }
  slotFWrites.held = slotFWrites.violations.length === 0 &&
    (slotFWrites.subject > 0 || !sessionsToRun.some((session) => session.kind === "director-level-complete"));
  console.log(`Slot F write clause: ${slotFWrites.sessions} replays watched, subject ${slotFWrites.subject} ` +
    `boss block reads, ${slotFWrites.dockReadBytes} dock bytes read, ` +
    `${slotFWrites.fieldWrites + slotFWrites.dockWrites} owner-state writes, ${slotFWrites.violations.length} foreign writers`);
  // The HUD row's writers, by routine, over the whole run (the HUD audit's
  // inventory; informational - the fields' tests are tests/hud-audit.test.mjs).
  const linkLabels = (file) => {
    const where = path.join(layout.inputDirectory, file);
    return fs.existsSync(where) ? parseViceLabels(fs.readFileSync(where, "utf8")) : new Map();
  };
  const hudRowWriters = hudRowWriterInventory(sessionWatches, labelResolver([
    ["reader", linkLabels("sector-reader.lbl")], ["summary", linkLabels("level-summary.lbl")],
    ["kernel", kernelLabels], ["director", directorLabels], ["main", labels], ["boss", linkLabels("boss.lbl")],
  ]));
  if (sessionFailures.length === 0) {
    console.log(`Behavioural clauses: ${sessionsToRun.length} session(s) ran to completion`);
  } else {
    console.error(`Behavioural clauses: ${sessionFailures.length} of ` +
      `${sessionsToRun.length} session(s) accumulated a failure`);
    for (const failure of sessionFailures)
      console.error(`  ${failure.session}: ${failure.message.split("\n")[0]}`);
  }
  if (raiderFirstWriterOnly) {
    console.log(`Raider first-writer raw traces: ${sessionsToRun.length} sessions, ` +
      `${allRows.length} frames`);
    return;
  }
  if (playerPairShotSpeedOnly) {
    console.log(`Player PairShot speed raw traces: ${sessionsToRun.length} sessions, ` +
      `${allRows.length} frames`);
    return;
  }
  if (playerPairShotReentryOnly) {
    console.log(`Player PairShot re-entry raw traces: ${sessionsToRun.length} sessions, ` +
      `${allRows.length} frames`);
    return;
  }
  if (boosterAdmissionOnly) {
    console.log(`Booster admission raw traces: ${sessionsToRun.length} sessions, ` +
      `${allRows.length} frames`);
    return;
  }
  if (debrisGateOnly) {
    const sessions = sessionsToRun.map((session) => {
      const gatePath = path.join(buildDirectory, `${session.id}-debris-gate.csv`);
      const rowPath = path.join(buildDirectory, `${session.id}-debris-row.json`);
      const rows = allRows.filter((row) => row.session === session.id);
      const analysis = analyseDebrisGate(gatePath);
      return {
        session: session.id,
        difficulty: session.difficulty,
        policy: session.policy,
        fire_delay: session.fireDelay,
        gameplay_frames: rows.length,
        maximum_wall_cycles: Math.max(...rows.map((row) => row.wall_cycles)),
        missed_frames: rows.reduce((sum, row) => sum + row.missed_frames, 0),
        extra_vbi_boundaries: rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0),
        dli_sequence_violations: Math.max(...rows.map((row) => row.dli_sequence_violations)),
        host_frames: analysis.host_frames,
        first_capital: analysis.first_capital,
        return_to_fighter: analysis.return_to_fighter,
        publication_inside_playfield: analysis.publication_inside_playfield,
        summary: analysis.summary,
        bottom_row_probe: fs.existsSync(rowPath) ? JSON.parse(fs.readFileSync(rowPath, "utf8")) : null,
        lives: analysis.lives,
        raw_gate_csv: path.relative(rootDirectory, gatePath),
      };
    });
    const report = {
      generated: new Date().toISOString(),
      artifact: path.relative(rootDirectory, atrPath),
      artifact_sha256: crypto.createHash("sha256").update(fs.readFileSync(atrPath)).digest("hex"),
      method: "per completed host frame, Screen_atari compared with the two debris glyphs at 2*HPOS-64, expected top scanline 24+8*((Y-24)>>3), against the record sampled at the previous boundary",
      criteria: "per life entering the playfield: first visible Y 24, 0 blank frames in view, 0 disappear/reappear transitions, ring cells hold the codes whenever RENDERED; bottom row (Y>=232) reported separately",
      sessions,
      passed: sessions.every(({ summary }) => summary.passed),
    };
    const reportPath = path.join(buildDirectory, "debris-visibility-gate-report.json");
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    for (const entry of sessions) {
      const phases = entry.summary.by_phase;
      console.log(`${entry.session}: ${entry.host_frames} host frames, max ${entry.maximum_wall_cycles} wall cycles, ` +
        `missed ${entry.missed_frames}; capital ${phases.capital.lives_in_view} lives ` +
        `(${phases.capital.blank} blank / ${phases.capital.frames_in_view} in view, ` +
        `${phases.capital.disappearances} disappearances, first Y ${phases.capital.first_visible_y_values.join("/")}); ` +
        `post-capital ${phases["post-capital-fighter"].lives_in_view} lives ` +
        `(${phases["post-capital-fighter"].blank} blank / ${phases["post-capital-fighter"].frames_in_view} in view, ` +
        `${phases["post-capital-fighter"].disappearances} disappearances, first Y ` +
        `${phases["post-capital-fighter"].first_visible_y_values.join("/")}); ` +
        `bottom row ${phases.capital.bottom_row_frames + phases["post-capital-fighter"].bottom_row_frames} frames, ` +
        `${phases.capital.bottom_row_blank + phases["post-capital-fighter"].bottom_row_blank} blank ` +
        `(${phases.capital.bottom_row_blank_ring_step + phases["post-capital-fighter"].bottom_row_blank_ring_step} on ring-step frames); ` +
        `${entry.summary.passed ? "PASS" : "FAIL"}`);
    }
    console.log(`Debris visibility gate report: ${path.relative(rootDirectory, reportPath)} ` +
      `(${report.passed ? "PASS" : "FAIL"})`);
    if (!report.passed) process.exitCode = 1;
    return;
  }
  if (debrisSlot0BaselineOnly) {
    const rows = allRows;
    const profileComplete = (row) => {
      const clocks = [row.start_clock,
        ...traceProfileLabels.map((unused, index) => row[`profile_clock${index}`]),
        row.end_clock];
      return clocks.every((clock, index) => Number.isInteger(clock) &&
        (index === 0 || clock >= clocks[index - 1])) &&
        row.profile_publication_begin >= row.profile_clock19 && row.profile_clock19 > 0;
    };
    const dliOverlap = (row, start, end) => Array.from({ length: 2 }, (unused, index) => ({
      start: row[`profile_dli${index}_start`], end: row[`profile_dli${index}_end`],
    })).reduce((sum, dli) => sum + Math.max(0,
      Math.min(end, dli.end) - Math.max(start, dli.start)), 0);
    const activeWorkCycles = (row) => row.wall_cycles -
      (row.profile_publication_begin - row.profile_clock19) +
      dliOverlap(row, row.profile_clock19, row.profile_publication_begin) + 32;
    const completed = rows.filter(profileComplete);
    const event = (row, bit) => (row.events & (1 << bit)) !== 0;
    const maximum = (selected, metric) => selected.length === 0 ? null :
      Math.max(...selected.map(metric));
    const scenario = (selected) => ({
      sample_count: selected.length,
      maximum_full_frame_cycles: maximum(selected, (row) => row.wall_cycles),
      maximum_active_work_cycles: maximum(selected.filter(profileComplete), activeWorkCycles),
    });
    const debrisActive = rows.filter((row) => (row.entity_active_mask & 1) !== 0);
    const spawnRows = rows.filter((row) => event(row, 7));
    const hiddenSpawnRows = spawnRows.filter((row) => row.entity_y + 8 <= 24);
    const visibleSpawnRows = spawnRows.filter((row) => row.entity_y + 8 > 24);
    const contactRows = rows.filter((row) => event(row, 8));
    const despawnRows = rows.filter((row) => event(row, 9));
    const shotRows = rows.filter((row) => event(row, 12));
    const destructionRows = rows.filter((row) => event(row, 13));
    const worldEventRows = debrisActive.filter((row) => event(row, 0));
    const pairshotMissRows = debrisActive.filter((row) =>
      row.player_fighter_projectiles > 0 && !event(row, 12));
    let horizontalSteps = 0;
    let verticalCarries = 0;
    let respawnsAfterRelease = 0;
    let sectorTransitions = 0;
    const seenRelease = new Set();
    for (let index = 1; index < rows.length; index += 1) {
      const previous = rows[index - 1];
      const current = rows[index];
      if (previous.session !== current.session) continue;
      if (previous.sector_state !== current.sector_state) sectorTransitions += 1;
      if (event(previous, 9)) seenRelease.add(previous.session);
      if (event(current, 7) && seenRelease.has(current.session)) respawnsAfterRelease += 1;
      if ((previous.entity_active_mask & 1) !== 0 && (current.entity_active_mask & 1) !== 0) {
        if (previous.entity_x !== current.entity_x) horizontalSteps += 1;
        if (previous.entity_y !== current.entity_y) verticalCarries += 1;
      }
    }
    const byDifficulty = debrisSlot0BaselineSessions.map((session) => {
      const selected = rows.filter((row) => row.difficulty === session.difficulty);
      return {
        difficulty: session.difficulty,
        completed_frames: selected.length,
        spawns: selected.filter((row) => event(row, 7)).length,
        active_debris_frames: selected.filter((row) =>
          (row.entity_active_mask & 1) !== 0).length,
        active_world_events: selected.filter((row) =>
          (row.entity_active_mask & 1) !== 0 && event(row, 0)).length,
        pairshot_hits: selected.filter((row) => event(row, 12)).length,
        destructions: selected.filter((row) => event(row, 13)).length,
        player_collisions: selected.filter((row) => event(row, 8)).length,
        despawns: selected.filter((row) => event(row, 9)).length,
      };
    });
    const missedFrames = rows.reduce((sum, row) => sum + row.missed_frames, 0);
    const extraVbi = rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0);
    const dliAnomalies = rows.reduce((sum, row) => sum + row.dli_sequence_violations, 0);
    const activeValues = completed.map(activeWorkCycles).sort((left, right) => left - right);
    const percentile = (fraction) => activeValues[Math.ceil(activeValues.length * fraction) - 1];
    invariant(rows.length === 15_000 && byDifficulty.every(({ completed_frames }) =>
      completed_frames === 5_000), "Slot-zero debris baseline did not complete all PAL frames");
    invariant(byDifficulty.every(({ spawns, active_debris_frames, active_world_events }) =>
      spawns > 0 && active_debris_frames > 0 && active_world_events > 0),
    "Slot-zero debris baseline did not exercise every difficulty");
    invariant(contactRows.length > 0 && shotRows.length > 0 && destructionRows.length > 0 &&
      despawnRows.length > 0, "Slot-zero debris baseline missed a required lifecycle path");
    invariant(spawnRows.length > 0 && hiddenSpawnRows.length === spawnRows.length &&
      visibleSpawnRows.length === 0,
    "Slot-zero debris baseline admitted visible debris");
    invariant(missedFrames === 0 && extraVbi === 0 && dliAnomalies === 0,
      "Slot-zero debris baseline observed a PAL timing/raster anomaly");
    invariant(completed.every((row) => activeWorkCycles(row) <= 32_568),
      "Slot-zero debris baseline exceeded the hard active-work gate");
    const report = {
      status: "PASS",
      emulator: "Atari800 7.1.2 PAL/XL",
      production_artifacts: runtimeArtifacts,
      sessions: summaries,
      coverage: {
        completed_frames: rows.length,
        by_difficulty: byDifficulty,
        spawns: spawnRows.length,
        active_debris_frames: debrisActive.length,
        active_world_events: worldEventRows.length,
        horizontal_steps: horizontalSteps,
        vertical_carries: verticalCarries,
        pairshot_miss_frames: pairshotMissRows.length,
        pairshot_hits: shotRows.length,
        nonlethal_pairshot_hits: shotRows.length - destructionRows.length,
        destructions: destructionRows.length,
        player_collisions: contactRows.length,
        despawns: despawnRows.length,
        bottom_despawns: despawnRows.filter((row) =>
          !event(row, 8) && !event(row, 12)).length,
        respawns_after_release: respawnsAfterRelease,
        sector_state_transitions: sectorTransitions,
        sector_states_observed: [...new Set(rows.map((row) => row.sector_state))].sort(),
      },
      spawn_contract: {
        visible_top_y: 24,
        height_scanlines: 8,
        spawn_y_values: [...new Set(spawnRows.map((row) => row.entity_y))].sort(),
        fully_hidden_at_activation: hiddenSpawnRows.length,
        visible_at_activation_defects: visibleSpawnRows.length,
        respawns_after_release: respawnsAfterRelease,
      },
      cpu: {
        overall: scenario(rows),
        fighter_open: scenario(rows.filter((row) => row.sector_state === 7)),
        debris_active: scenario(debrisActive),
        debris_ordinary: scenario(debrisActive.filter((row) => !event(row, 0))),
        debris_world_event: scenario(worldEventRows),
        debris_spawn: scenario(spawnRows),
        debris_pairshot_hit: scenario(shotRows),
        debris_pairshot_miss: scenario(pairshotMissRows),
        debris_destruction: scenario(destructionRows),
        debris_player_collision: scenario(contactRows),
        debris_despawn: scenario(despawnRows),
        average_active_work_cycles: activeValues.reduce((sum, value) => sum + value, 0) /
          activeValues.length,
        p95_active_work_cycles: percentile(0.95),
        p99_active_work_cycles: percentile(0.99),
      },
      timing_raster: {
        missed_frames: missedFrames,
        extra_vbi_boundaries: extraVbi,
        dli_sequence_anomalies: dliAnomalies,
        target_overruns: completed.filter((row) => activeWorkCycles(row) > TARGET_CYCLES).length,
        hard_gate_overruns: completed.filter((row) => activeWorkCycles(row) > 32_568).length,
        player_projectile_stale_maximum:
          maximum(rows, (row) => row.player_projectile_stale_cells),
        player_projectile_orphan_maximum:
          maximum(rows, (row) => row.player_projectile_orphan_cells),
      },
      passed: true,
    };
    const reportPath = path.join(buildDirectory, "debris-slot0-native-report.json");
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`Debris slot-zero native report: ${path.relative(rootDirectory, reportPath)}`);
    return;
  }
  if (pairShotStaleOnly) {
    const rows = allRows;
    const fighterRows = rows.filter((row) => row.sector_state === 7 &&
      row.player_lifecycle === 0 && row.player_fighter_explosion_timer === 0);
    const profileComplete = (row) => {
      const clocks = [row.start_clock,
        ...traceProfileLabels.map((unused, index) => row[`profile_clock${index}`]),
        row.end_clock];
      return clocks.every((clock, index) => Number.isInteger(clock) &&
        (index === 0 || clock >= clocks[index - 1]));
    };
    const dliOverlap = (row, start, end) => Array.from({ length: 2 }, (unused, index) => ({
      start: row[`profile_dli${index}_start`], end: row[`profile_dli${index}_end`],
    })).reduce((sum, dli) => sum + Math.max(0,
      Math.min(end, dli.end) - Math.max(start, dli.start)), 0);
    const activeWorkCycles = (row) => {
      const waitStart = row.profile_clock19;
      const waitEnd = row.profile_publication_begin;
      invariant(waitEnd >= waitStart && waitStart > 0,
        `PairShot stale publication interval missing at ${row.session}:${row.frame}`);
      return row.wall_cycles - (waitEnd - waitStart) +
        dliOverlap(row, waitStart, waitEnd) + 32;
    };
    const completeRows = fighterRows.filter(profileComplete);
    invariant(completeRows.length > 0, "PairShot stale native mode has no profiled OPEN frames");
    const heaviest = maximumRow(completeRows, activeWorkCycles);
    let leftFrames = 0;
    let rightFrames = 0;
    let directionChanges = 0;
    let previousDelta = 0;
    for (let index = 1; index < rows.length; index += 1) {
      if (rows[index].session !== rows[index - 1].session) {
        previousDelta = 0;
        continue;
      }
      const delta = rows[index].player_x - rows[index - 1].player_x;
      if (delta < 0) leftFrames += 1;
      if (delta > 0) rightFrames += 1;
      if (delta !== 0 && previousDelta !== 0 && Math.sign(delta) !== Math.sign(previousDelta))
        directionChanges += 1;
      if (delta !== 0) previousDelta = delta;
    }
    const anomalies = {
      recycled_checks: rows.reduce((sum, row) =>
        sum + row.player_projectile_recycled_checks, 0),
      stale_cells: rows.reduce((sum, row) => sum + row.player_projectile_stale_cells, 0),
      maximum_stale_cells: Math.max(...rows.map((row) => row.player_projectile_stale_cells)),
      orphan_cells: rows.reduce((sum, row) => sum + row.player_projectile_orphan_cells, 0),
      maximum_orphan_cells: Math.max(...rows.map((row) => row.player_projectile_orphan_cells)),
      missed: rows.reduce((sum, row) => sum + row.missed_frames, 0),
      target_overruns: completeRows.filter((row) => activeWorkCycles(row) > TARGET_CYCLES).length,
      hard_overruns: completeRows.filter((row) => activeWorkCycles(row) > 32_568).length,
      extra_vbi: rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0),
      dli: rows.reduce((sum, row) => sum + row.dli_sequence_violations, 0),
    };
    const report = {
      schema_version: 1,
      generated_by: "scripts/runtime-wall-trace.mjs --pairshot-stale-only",
      emulator: "Atari800 7.1.2 PAL/XL",
      artifact_sha256: runtimeArtifacts,
      sessions: sessionsToRun.map(({ id, policy, frames }) => ({ id, policy, frames })),
      frames: rows.length,
      fighter_open_frames: fighterRows.length,
      movement: { left_frames: leftFrames, right_frames: rightFrames, direction_changes: directionChanges },
      stale_cells: { recycled_checks: anomalies.recycled_checks, sum: anomalies.stale_cells,
        maximum_per_frame: anomalies.maximum_stale_cells,
        orphan_sum: anomalies.orphan_cells,
        maximum_orphans_per_frame: anomalies.maximum_orphan_cells },
      timing: {
        maximum_active_work_cycles: activeWorkCycles(heaviest),
        maximum_raw_cadence_cycles: Math.max(...rows.map((row) => row.wall_cycles)),
        target_headroom_cycles: TARGET_CYCLES - activeWorkCycles(heaviest),
        hard_gate_headroom_cycles: 32_568 - activeWorkCycles(heaviest),
        ...anomalies,
      },
      csv: sessionsToRun.map(({ id }) => path.relative(rootDirectory,
        path.join(buildDirectory, `${id}.csv`))),
      passed: anomalies.recycled_checks > 0 && anomalies.stale_cells === 0 &&
        anomalies.orphan_cells === 0 &&
        activeWorkCycles(heaviest) <= 32_568 &&
        anomalies.hard_overruns === 0 && anomalies.extra_vbi === 0 &&
        anomalies.dli === 0 && leftFrames > 0 && rightFrames > 0 && directionChanges > 0,
    };
    const reportPath = path.join(buildDirectory, "pairshot-stale-native-report.json");
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`PairShot stale native report: ${path.relative(rootDirectory, reportPath)}`);
    if (!report.passed) process.exitCode = 1;
    return;
  }
  if (raiderRemnantOnly) {
    const rows = allRows;
    const fighterRows = rows.filter((row) => row.sector_state === 7 &&
      row.player_lifecycle === 0 && row.player_fighter_explosion_timer === 0);
    const profileComplete = (row) => {
      const clocks = [row.start_clock,
        ...traceProfileLabels.map((unused, index) => row[`profile_clock${index}`]),
        row.end_clock];
      return clocks.every((clock, index) => Number.isInteger(clock) &&
        (index === 0 || clock >= clocks[index - 1]));
    };
    const dliOverlap = (row, start, end) => Array.from({ length: 2 }, (unused, index) => ({
      start: row[`profile_dli${index}_start`], end: row[`profile_dli${index}_end`],
    })).reduce((sum, dli) => sum + Math.max(0,
      Math.min(end, dli.end) - Math.max(start, dli.start)), 0);
    const activeWorkCycles = (row) => {
      const waitStart = row.profile_clock19;
      const waitEnd = row.profile_publication_begin;
      invariant(waitEnd >= waitStart && waitStart > 0,
        `Raider remnant publication interval missing at ${row.session}:${row.frame}`);
      return row.wall_cycles - (waitEnd - waitStart) +
        dliOverlap(row, waitStart, waitEnd) + 32;
    };
    const completeRows = fighterRows.filter(profileComplete);
    invariant(completeRows.length > 0,
      "Raider remnant native mode has no profiled OPEN frames");
    const heaviest = maximumRow(completeRows, activeWorkCycles);
    // REPAIRED 2026-10-01 (trace-clause-repairs), class (b): the unit is the
    // kill request. The explosion count was a count of FRAMES with the
    // signature, so one Spread fan killing both Raiders in one frame
    // (raider-remnant-spread frame 2052: two requests, one shared flash, two
    // awards) read as a missing explosion, 63 kills against 62. Each request on
    // a signature frame is one generated explosion now
    // (scripts/trace-clause-observers.mjs).
    // Owner decision 2026-10-01 (trace-clause-repairs, Q1): the floor is 50 on
    // the 3 x 3,000-frame replays. 100 was unreachable on the authored level 1:
    // 63 kills here (21 / 20 / 22), and 90 even at 3 x 6,000 frames.
    const RAIDER_REMNANT_KILL_FLOOR = 50;
    const killAccounting = raiderKillAccounting(rows);
    const killRows = killAccounting.killRows;
    const requestedKills = [0, 1].map((slot) => rows.reduce((sum, row) =>
      sum + row[`interceptor_breakup_request_slot${slot}`], 0));
    const kills = killAccounting.kills;
    const mainExplosionsGenerated = killAccounting.mainExplosions;
    const raiderCharacterWrites = rows.reduce((sum, row) =>
      sum + row.raider_character_writes, 0);
    const raiderTransientAllocations = rows.reduce((sum, row) =>
      sum + row.raider_transient_allocations, 0);
    const raiderSlot0Activations = rows.reduce((sum, row) =>
      sum + row.raider_slot0_activations, 0);
    const emitterOwnership = {
      kills_with_emitter_projectile_active: rows.reduce((sum, row) =>
        sum + row.raider_kills_with_emitter_projectile_active, 0),
      emitter_owned_projectiles_at_kill: rows.reduce((sum, row) =>
        sum + row.emitter_owned_projectiles_at_kill, 0),
      emitter_owned_projectiles_removed: rows.reduce((sum, row) =>
        sum + row.emitter_owned_projectiles_removed, 0),
      foreign_projectiles_preserved: rows.reduce((sum, row) =>
        sum + row.foreign_projectiles_preserved, 0),
      foreign_projectiles_incorrectly_removed: rows.reduce((sum, row) =>
        sum + row.foreign_projectiles_incorrectly_removed, 0),
      post_kill_emitter_projectile_continuations: rows.reduce((sum, row) =>
        sum + row.post_kill_emitter_projectile_continuations, 0),
      emitter_owned_physical_slot0_at_kill: rows.reduce((sum, row) =>
        sum + row.emitter_owned_physical_slot0_at_kill, 0),
    };
    const debrisSpawns = rows.filter((row) => (row.events & (1 << 7)) !== 0).length;
    const genericEffectSpawnRows = rows.filter((row) => (row.events & (1 << 13)) !== 0);
    const validGenericEffectSpawns = genericEffectSpawnRows.filter((row) =>
      row.effect_active_mask === 0x1f && row.effect_active_count === 5).length;
    let debrisLifecycle = null;
    let debrisSession = null;
    let debrisFirstVisible = 0;
    let debrisFirstVisibleInvalid = 0;
    for (const row of rows) {
      if (row.session !== debrisSession) {
        debrisSession = row.session;
        debrisLifecycle = null;
      }
      if ((row.events & (1 << 7)) !== 0) {
        debrisLifecycle = { sawOffscreen: row.entity_y < 24, visible: false };
        if (row.entity_y >= 24) debrisFirstVisibleInvalid += 1;
      }
      if (debrisLifecycle !== null && (row.entity_active_mask & 1) !== 0) {
        if (row.entity_y < 24) debrisLifecycle.sawOffscreen = true;
        if (!debrisLifecycle.visible && row.entity_y >= 24) {
          debrisFirstVisible += 1;
          if (!debrisLifecycle.sawOffscreen || row.entity_y !== 24)
            debrisFirstVisibleInvalid += 1;
          debrisLifecycle.visible = true;
        }
      } else if ((row.entity_active_mask & 1) === 0) {
        debrisLifecycle = null;
      }
    }
    // The prior 45898e8 candidate produced 24 frames of orphan $75 restored
    // by PairShot erase plus 29 broad PairShot-range matches. The former is
    // this task's positively attributed gameplay-debris remnant and must now
    // be zero; retain both old counts as an explicit before/after signature.
    const priorCandidate = { effect_orphan_sum: 24, pairshot_orphan_sum: 29 };
    const raiderEffectCodes = new Set([110, 111, 112, 113, 118, 119, 218, 219]);
    const anomalies = {
      effect_orphan_sum: rows.reduce((sum, row) =>
        sum + row.transient_effect_orphan_cells, 0),
      maximum_effect_orphans: Math.max(...rows.map((row) =>
        row.transient_effect_orphan_cells)),
      pairshot_orphan_sum: rows.reduce((sum, row) =>
        sum + row.player_projectile_orphan_cells, 0),
      maximum_pairshot_orphans: Math.max(...rows.map((row) =>
        row.player_projectile_orphan_cells)),
      transient_effect_coordinate_wraps: rows.reduce((sum, row) =>
        sum + row.transient_effect_coordinate_wraps, 0),
      stale_debris_projectile_restores: rows.reduce((sum, row) =>
        sum + row.stale_debris_projectile_restores, 0),
      enemy_projectile_stale_cells: rows.reduce((sum, row) =>
        sum + row.enemy_projectile_stale_cells, 0),
      maximum_enemy_projectile_stale_cells: Math.max(...rows.map((row) =>
        row.enemy_projectile_stale_cells)),
      raider_breakup_orphan_sum: rows.reduce((sum, row) => sum +
        (raiderEffectCodes.has(row.transient_effect_first_code)
          ? row.transient_effect_orphan_cells : 0), 0),
      missed: rows.reduce((sum, row) => sum + row.missed_frames, 0),
      target_overruns: completeRows.filter((row) => activeWorkCycles(row) > TARGET_CYCLES).length,
      hard_overruns: completeRows.filter((row) => activeWorkCycles(row) > 32_568).length,
      extra_vbi: rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0),
      dli: rows.reduce((sum, row) => sum + row.dli_sequence_violations, 0),
    };
    const report = {
      schema_version: 1,
      generated_by: "scripts/runtime-wall-trace.mjs --raider-remnant-only",
      emulator: "Atari800 7.1.2 PAL/XL",
      artifact_sha256: runtimeArtifacts,
      sessions: sessionsToRun.map(({ id, policy, frames }) => ({ id, policy, frames })),
      frames: rows.length,
      fighter_open_frames: fighterRows.length,
      raider_breakup_events: kills,
      raider_kill_requests: {
        slot_0: requestedKills[0],
        slot_1: requestedKills[1],
        total: requestedKills[0] + requestedKills[1],
      },
      main_explosions_generated: mainExplosionsGenerated,
      kill_frames: killRows.length,
      same_frame_kill_frames: killAccounting.sameFrameKillRows,
      raider_generated_character_writes: raiderCharacterWrites,
      raider_generated_transient_effect_allocations: raiderTransientAllocations,
      raider_slot0_effect_activations: raiderSlot0Activations,
      emitter_projectile_cleanup: emitterOwnership,
      post_kill_owner_symptom_objects:
        emitterOwnership.post_kill_emitter_projectile_continuations,
      enemy_projectile_stale_cells: {
        sum: anomalies.enemy_projectile_stale_cells,
        maximum_per_frame: anomalies.maximum_enemy_projectile_stale_cells,
      },
      breakup_fragments_generated: 0,
      wrong_origin_fragments: anomalies.transient_effect_coordinate_wraps,
      gameplay_debris_spawns: debrisSpawns,
      generic_debris_destruction_effect_spawns: genericEffectSpawnRows.length,
      valid_generic_debris_destruction_effect_spawns: validGenericEffectSpawns,
      gameplay_debris_first_visible_publications: debrisFirstVisible,
      gameplay_debris_invalid_first_visible_publications: debrisFirstVisibleInvalid,
      breakup_cores: 0,
      suspicious_first_visible_publications:
        debrisFirstVisibleInvalid + anomalies.transient_effect_coordinate_wraps +
        anomalies.raider_breakup_orphan_sum,
      post_expiry_publications: anomalies.raider_breakup_orphan_sum,
      stale_backing_object_glyph_restores:
        anomalies.stale_debris_projectile_restores,
      owner_symptom_equivalent_events:
        anomalies.stale_debris_projectile_restores,
      previous_candidate_signature: {
        head: "45898e82d7d82e3d8334170cd9cfd1ce67bfc4c6",
        ...priorCandidate,
        effect_orphan_delta: anomalies.effect_orphan_sum - priorCandidate.effect_orphan_sum,
        pairshot_orphan_delta:
          anomalies.pairshot_orphan_sum - priorCandidate.pairshot_orphan_sum,
        classification: "The 24-frame $75 trail was a real stale gameplay-debris restore " +
          "by PairShot erase. The unchanged 29 count is a broad glyph-range detector " +
          "signature, not a live PairShot ownership failure.",
      },
      remnants: {
        sum: anomalies.effect_orphan_sum,
        maximum_per_frame: anomalies.maximum_effect_orphans,
      },
      pairshot_regression: {
        orphan_sum: anomalies.pairshot_orphan_sum,
        maximum_per_frame: anomalies.maximum_pairshot_orphans,
      },
      timing: {
        maximum_active_work_cycles: activeWorkCycles(heaviest),
        maximum_raw_cadence_cycles: Math.max(...rows.map((row) => row.wall_cycles)),
        target_headroom_cycles: TARGET_CYCLES - activeWorkCycles(heaviest),
        hard_gate_headroom_cycles: 32_568 - activeWorkCycles(heaviest),
        ...anomalies,
      },
      csv: sessionsToRun.map(({ id }) => path.relative(rootDirectory,
        path.join(buildDirectory, `${id}.csv`))),
      kill_floor: RAIDER_REMNANT_KILL_FLOOR,
      passed: kills >= RAIDER_REMNANT_KILL_FLOOR && killAccounting.held &&
        raiderCharacterWrites === 0 && raiderTransientAllocations === 0 &&
        raiderSlot0Activations === 0 &&
        emitterOwnership.kills_with_emitter_projectile_active > 0 &&
        emitterOwnership.emitter_owned_projectiles_at_kill ===
          emitterOwnership.post_kill_emitter_projectile_continuations &&
        emitterOwnership.emitter_owned_projectiles_removed === 0 &&
        emitterOwnership.foreign_projectiles_preserved > 0 &&
        emitterOwnership.foreign_projectiles_incorrectly_removed === 0 &&
        anomalies.enemy_projectile_stale_cells === 0 &&
        genericEffectSpawnRows.length > 0 &&
        validGenericEffectSpawns === genericEffectSpawnRows.length &&
        requestedKills[0] > 0 && requestedKills[1] > 0 &&
        anomalies.transient_effect_coordinate_wraps === 0 &&
        anomalies.raider_breakup_orphan_sum === 0 &&
        debrisFirstVisibleInvalid === 0 &&
        anomalies.effect_orphan_sum === 0 &&
        anomalies.stale_debris_projectile_restores === 0 &&
        anomalies.pairshot_orphan_sum <= priorCandidate.pairshot_orphan_sum &&
        activeWorkCycles(heaviest) <= 32_568 &&
        anomalies.hard_overruns === 0 && anomalies.extra_vbi === 0 &&
        anomalies.dli === 0,
    };
    const reportPath = path.join(buildDirectory, "raider-remnant-native-report.json");
    fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`Raider remnant native report: ${path.relative(rootDirectory, reportPath)}`);
    if (!report.passed) process.exitCode = 1;
    return;
  }
  if (effectsStaggerOnly) {
    const rows = allRows.filter((row) => row.sector_state === 7 &&
      row.player_lifecycle === 0 && row.player_fighter_explosion_timer === 0);
    const profileComplete = (row) => {
      const clocks = [row.start_clock,
        ...traceProfileLabels.map((unused, index) => row[`profile_clock${index}`]),
        row.end_clock];
      return clocks.every((clock, index) => Number.isInteger(clock) &&
        (index === 0 || clock >= clocks[index - 1]));
    };
    const dliOverlap = (row, start, end) => Array.from({ length: 2 }, (unused, index) => ({
      start: row[`profile_dli${index}_start`], end: row[`profile_dli${index}_end`],
    })).reduce((sum, dli) => sum + Math.max(0,
      Math.min(end, dli.end) - Math.max(start, dli.start)), 0);
    const activeWorkCycles = (row) => {
      const waitStart = row.profile_clock19;
      const waitEnd = row.profile_publication_begin;
      invariant(waitEnd >= waitStart && waitStart > 0,
        `Effects publication interval missing at ${row.session}:${row.frame}`);
      return row.wall_cycles - (waitEnd - waitStart) +
        dliOverlap(row, waitStart, waitEnd) + 32;
    };
    const completeRows = rows.filter(profileComplete);
    const stableFighterRows = completeRows.filter((row, index) => {
      const next = completeRows[index + 1];
      return next === undefined || next.session !== row.session || next.frame === row.frame + 1;
    });
    const effectRows = completeRows.filter((row) => row.effect_active_count === 5);
    invariant(effectRows.length > 0, "Effects trace did not cover all five active slots");
    const effectMetrics = (row) => {
      const detail = profileCostBreakdown(row).entity_effect_detail;
      return {
        erase: detail.effect_erase,
        update: detail.effect_update,
        render: detail.effect_render,
        visual: detail.effect_erase + detail.effect_render,
        total: detail.effect_erase + detail.effect_update + detail.effect_render,
      };
    };
    const effectPeak = maximumRow(effectRows, (row) => effectMetrics(row).visual);
    const linkedEffectFrames = Array.from({ length: 22 }, (unused, ringHead) =>
      executeDebrisDestructionTrace({ root: rootDirectory, artifact: "atr", ringHead })
        .records.filter((row) => row.phase === "FINAL")).flat();
    const linkedEffectPeak = maximumRow(linkedEffectFrames, (row) =>
      row.effectEraseCycles + row.effectRenderCycles);
    const fullPeak = maximumRow(completeRows, activeWorkCycles);
    const combinedRows = completeRows.filter((row) => row.player_fighter_projectiles > 0 &&
      row.enemy_projectiles > 0);
    const twoHeavyRows = completeRows.filter((row) => row.enemy_member0_state === 1 &&
      row.enemy_member1_state === 1 && row.enemy_pmg_rows1 > 0 && row.enemy_pmg_rows2 > 0);
    invariant(combinedRows.length > 0, "Effects trace did not cover player + enemy PairShots");
    invariant(twoHeavyRows.length > 0, "Effects trace did not cover two Heavy fighters");
    const scenario = (selected) => {
      const peak = maximumRow(selected, activeWorkCycles);
      return { frames: selected.length, maximum_active_work_cycles: activeWorkCycles(peak),
        maximum_raw_cadence_cycles: Math.max(...selected.map((row) => row.wall_cycles)),
        frame: frameState(peak) };
    };
    const spawnLatencies = [];
    let expiryErrors = 0;
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      const next = rows[index + 1]?.session === row.session ? rows[index + 1] : null;
      const previous = rows[index - 1]?.session === row.session ? rows[index - 1] : null;
      if (row.effect_active_count === 5 &&
          (previous === null || previous.effect_active_count !== 5)) {
        for (let slot = 0; slot < 5; slot += 1) {
          const bit = 1 << slot;
          spawnLatencies.push((row.effect_rendered_mask & bit) !== 0 ? 0 :
            next !== null && (next.effect_rendered_mask & bit) !== 0 ? 1 : 2);
        }
      }
      if (row.effect_active_count === 0 && row.effect_rendered_mask !== 0 &&
          (next === null || next.effect_active_count === 0 &&
            next.effect_rendered_mask !== 0)) expiryErrors += 1;
    }
    invariant(spawnLatencies.length > 0, "Effects trace did not observe a five-slot effect spawn");
    const anomalies = {
      missed: rows.reduce((sum, row) => sum + row.missed_frames, 0),
      missed_with_effects_active:
        effectRows.reduce((sum, row) => sum + row.missed_frames, 0),
      missed_stable_fighter_open:
        stableFighterRows.reduce((sum, row) => sum + row.missed_frames, 0),
      missed_at_fighter_to_capital_boundary:
        rows.reduce((sum, row, index) => {
          const next = rows[index + 1];
          return sum + (row.missed_frames > 0 && next?.session === row.session &&
            next.frame !== row.frame + 1 ? row.missed_frames : 0);
        }, 0),
      target_overruns: completeRows.filter((row) => activeWorkCycles(row) > TARGET_CYCLES).length,
      hard_overruns: completeRows.filter((row) => activeWorkCycles(row) > 32_568).length,
      extra_vbi: rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0),
      dli: rows.reduce((sum, row) => sum + row.dli_sequence_violations, 0),
    };
    const report = {
      schema_version: 1,
      generated_by: "scripts/runtime-wall-trace.mjs --effects-stagger-only",
      emulator: "Atari800 7.1.2 PAL/XL",
      artifact_sha256: runtimeArtifacts,
      sessions: sessionsToRun.map(({ id, policy, frames }) => ({ id, policy, frames })),
      measured_frames: rows.length,
      five_slot_effect_frames: effectRows.length,
      effects_peak: {
        instruction_exact_post_playfield: {
          erase: linkedEffectPeak.effectEraseCycles,
          render: linkedEffectPeak.effectRenderCycles,
          visual: linkedEffectPeak.effectEraseCycles + linkedEffectPeak.effectRenderCycles,
        },
        native_in_place_dma_on_interval: {
          ...effectMetrics(effectPeak),
          note: "Includes ANTIC DMA stalls at the current pre-scheduler raster position; it is not the post-playfield commit gate.",
        },
        frame: frameState(effectPeak),
        maximum_active_work_cycles: activeWorkCycles(effectPeak),
        raw_cadence_cycles: effectPeak.wall_cycles,
      },
      visual_spawn_latency_frames: { maximum: Math.max(...spawnLatencies),
        observations: spawnLatencies.length },
      expiry_rendered_mask_errors: expiryErrors,
      fighter_open: scenario(completeRows),
      player_and_enemy: scenario(combinedRows),
      two_heavy: scenario(twoHeavyRows),
      timing: {
        maximum_active_work_cycles: activeWorkCycles(fullPeak),
        maximum_raw_cadence_cycles: Math.max(...rows.map((row) => row.wall_cycles)),
        target_headroom_cycles: TARGET_CYCLES - activeWorkCycles(fullPeak),
        hard_gate_headroom_cycles: 32_568 - activeWorkCycles(fullPeak),
        ...anomalies,
      },
      csv: sessionsToRun.map(({ id }) => path.relative(rootDirectory,
        path.join(buildDirectory, `${id}.csv`))),
      passed: linkedEffectPeak.effectEraseCycles + linkedEffectPeak.effectRenderCycles <= 750 &&
        Math.max(...spawnLatencies) <= 1 && expiryErrors === 0 &&
        activeWorkCycles(fullPeak) <= 32_568 && anomalies.missed_with_effects_active === 0 &&
        anomalies.missed_stable_fighter_open === 0 && anomalies.hard_overruns === 0 &&
        anomalies.extra_vbi === 0 && anomalies.dli === 0,
    };
    const focusedReportPath = path.join(buildDirectory, "effects-stagger-native-report.json");
    fs.writeFileSync(focusedReportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`Effects stagger native report: ${path.relative(rootDirectory, focusedReportPath)}`);
    if (!report.passed) process.exitCode = 1;
    return;
  }
  if (pairShotOnly) {
    const rows = allRows.filter((row) => row.sector_state === 7 &&
      row.player_lifecycle === 0 && row.player_fighter_explosion_timer === 0);
    const modeRows = (mode) => rows.filter((row) => row.session ===
      `pairshot-${mode}-atr-hard` && row.player_fighter_projectiles > 0);
    const normalRows = modeRows("normal");
    const rapidRows = modeRows("rapid");
    const spreadRows = modeRows("spread");
    const combinedRows = rows.filter((row) => row.player_fighter_projectiles > 0 &&
      row.enemy_projectiles > 0);
    const twoHeavyRows = rows.filter((row) => row.enemy_member0_state === 1 &&
      row.enemy_member1_state === 1 && row.enemy_pmg_rows1 > 0 && row.enemy_pmg_rows2 > 0);
    for (const [name, selected] of [["NORMAL", normalRows], ["RAPID", rapidRows],
      ["SPREAD", spreadRows], ["PLAYER_ENEMY", combinedRows], ["TWO_HEAVY", twoHeavyRows]]) {
      invariant(selected.length > 0, `PairShot native trace did not cover ${name}`);
    }
    const profileComplete = (row) => {
      const clocks = [row.start_clock,
        ...traceProfileLabels.map((unused, index) => row[`profile_clock${index}`]),
        row.end_clock];
      return clocks.every((clock, index) => Number.isInteger(clock) &&
        (index === 0 || clock >= clocks[index - 1]));
    };
    const dliOverlap = (row, start, end) => Array.from({ length: 2 }, (unused, index) => ({
      start: row[`profile_dli${index}_start`], end: row[`profile_dli${index}_end`],
    })).reduce((sum, dli) => sum + Math.max(0,
      Math.min(end, dli.end) - Math.max(start, dli.start)), 0);
    const cpuInterval = (row, start, end) => end - start - dliOverlap(row, start, end);
    const activeWorkCycles = (row) => {
      const waitStart = row.profile_clock19;
      const waitEnd = row.profile_publication_begin;
      invariant(waitEnd >= waitStart && waitStart > 0,
        `PairShot publication interval missing at ${row.session}:${row.frame}`);
      const dliInWait = dliOverlap(row, waitStart, waitEnd);
      return row.wall_cycles - (waitEnd - waitStart) + dliInWait + 32;
    };
    const modeEvidence = (selected) => {
      const profiledRows = selected.filter(profileComplete);
      invariant(profiledRows.length > 0, "PairShot native mode has no complete profile frame");
      const heaviest = maximumRow(profiledRows, activeWorkCycles);
      const projectileDetail = {
        update_collision: cpuInterval(heaviest, heaviest.profile_clock5,
          heaviest.profile_clock6),
        player_weapon_control: cpuInterval(heaviest, heaviest.profile_clock10,
          heaviest.profile_clock11),
        enemy_weapon_control: cpuInterval(heaviest, heaviest.profile_clock11,
          heaviest.profile_clock12),
        publication_erase_render: cpuInterval(heaviest,
          heaviest.profile_publication_begin, heaviest.profile_clock20),
        address_mapping_calls: heaviest.profile_pointer_calls,
        address_mapping_cycles: heaviest.profile_pointer_cycles,
        composition_calls: heaviest.profile_compose_calls,
        composition_cycles: heaviest.profile_compose_cycles,
      };
      const projectileCycles = Object.entries(projectileDetail)
        .filter(([name]) => !name.endsWith("_calls") && name !== "address_mapping_cycles" &&
          name !== "composition_cycles")
        .reduce((sum, [, cycles]) => sum + cycles, 0);
      return {
        frames: selected.length,
        maximum_active_player_pairshots: Math.max(...selected.map((row) =>
          row.player_fighter_projectiles)),
        maximum_active_enemy_pairshots: Math.max(...selected.map((row) =>
          row.enemy_projectiles)),
        maximum_raw_cadence_cycles: Math.max(...selected.map((row) => row.wall_cycles)),
        maximum_active_work_cycles: activeWorkCycles(heaviest),
        frame: frameState(heaviest),
        projectile_cycles_at_heaviest: projectileCycles,
        projectile_detail: projectileDetail,
      };
    };
    const completeRows = rows.filter(profileComplete);
    const heaviest = maximumRow(completeRows, activeWorkCycles);
    const anomalies = {
      missed: rows.reduce((sum, row) => sum + row.missed_frames, 0),
      target_overruns: completeRows.filter((row) => activeWorkCycles(row) > TARGET_CYCLES).length,
      hard_overruns: completeRows.filter((row) => activeWorkCycles(row) > 32_568).length,
      extra_vbi: rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0),
      dli: rows.reduce((sum, row) => sum + row.dli_sequence_violations, 0),
    };
    const report = {
      schema_version: 1,
      generated_by: "scripts/runtime-wall-trace.mjs --pairshot-only",
      emulator: "Atari800 7.1.2 PAL/XL",
      artifact_sha256: runtimeArtifacts,
      sessions: sessionsToRun.map(({ id, policy }) => ({ id, policy,
        state_injection: policy !== "pairshot-normal" })),
      frames: rows.length,
      fighter_open: modeEvidence(rows),
      normal: modeEvidence(normalRows),
      rapid: modeEvidence(rapidRows),
      spread: modeEvidence(spreadRows),
      player_and_enemy: modeEvidence(combinedRows),
      two_heavy: modeEvidence(twoHeavyRows),
      timing: {
        maximum_active_work_cycles: activeWorkCycles(heaviest),
        maximum_raw_cadence_cycles: Math.max(...rows.map((row) => row.wall_cycles)),
        target_headroom_cycles: TARGET_CYCLES - activeWorkCycles(heaviest),
        hard_gate_headroom_cycles: 32_568 - activeWorkCycles(heaviest),
        ...anomalies,
      },
      csv: sessionsToRun.map(({ id }) => path.relative(rootDirectory,
        path.join(buildDirectory, `${id}.csv`))),
      passed: activeWorkCycles(heaviest) <= 32_568 && anomalies.missed === 0 &&
        anomalies.hard_overruns === 0 && anomalies.extra_vbi === 0 && anomalies.dli === 0,
    };
    const focusedReportPath = path.join(buildDirectory, "pairshot-native-report.json");
    fs.writeFileSync(focusedReportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`PairShot native report: ${path.relative(rootDirectory, focusedReportPath)}`);
    return;
  }
  if (raiderFormationOnly) {
    const session = sessionsToRun[0];
    const rows = allRows.filter((row) => row.session === session.id);
    const activationRows = rows.filter((row, index) => row.enemy_state === 1 &&
      (index === 0 || rows[index - 1].enemy_state !== 1));
    const hiddenActivations = activationRows.filter((row) => [0, 1].every((slot) =>
      row[`enemy_member${slot}_state`] !== 1 || row[`enemy_y${slot}`] + 14 <= 16));
    const twoActive = rows.filter((row) => row.enemy_state === 1 &&
      row.enemy_member0_state === 1 && row.enemy_member1_state === 1 &&
      row.enemy_pmg_rows1 > 0 && row.enemy_pmg_rows2 > 0);
    const bothVisible = twoActive.filter((row) =>
      // The first accepted anchor row still intersects the fixed top-edge
      // clipping boundary in the screenshot oracle. Begin overlap comparison
      // one scanline below it; spawn/top clipping is proved independently.
      row.enemy_y0 > 48 && row.enemy_y1 > 48 &&
      row.enemy_pmg_rows1 > 0 && row.enemy_pmg_rows2 > 0);
    invariant(activationRows.length > 0 && hiddenActivations.length === activationRows.length,
      `${session.id} admitted a Raider inside the visible playfield`);
    invariant(bothVisible.length > 48,
      `${session.id} did not show both PMG Raider slots long enough`);
    const sameHeight = bothVisible.find((row) => row.enemy_y0 === row.enemy_y1);
    const swapped = bothVisible.find((row) => row.enemy_y0 > row.enemy_y1);
    invariant(sameHeight !== undefined,
      `${session.id} never showed both Raiders at one height`);
    invariant(swapped !== undefined,
      `${session.id} did not reverse the initial vertical ordering`);
    const xDeltas = new Set(twoActive.map((row) => row.enemy_x1 - row.enemy_x0));
    invariant(xDeltas.size > 4,
      `${session.id} retained a fixed horizontal formation offset`);
    const signedSteps = (slot) => twoActive.slice(1).map((row, index) =>
      Math.sign(row[`enemy_x${slot}`] - twoActive[index][`enemy_x${slot}`]));
    invariant([0, 1].every((slot) => {
      const steps = signedSteps(slot);
      return steps.includes(-1) && steps.includes(1);
    }), `${session.id} did not show an independent turn in both slots`);
    invariant(bothVisible.every((row) =>
      row.enemy_hpos2 - row.enemy_hpos1 === row.enemy_x1 - row.enemy_x0),
    `${session.id} HPOSP1/HPOSP2 ownership diverged from the two slot X values`);
    invariant(Math.max(...rows.map((row) => row.player_fighter_projectiles)) > 0,
      `${session.id} did not exercise active PlayerFighter fire`);
    invariant(new Set(rows.map((row) => row.engine_active_dlist_lo)).size > 1 &&
      new Set(rows.map((row) => row.engine_a2_head)).size > 1,
      `${session.id} did not exercise playfield-ring rotation`);
    const dliOverlap = (row, start, end) => Array.from({ length: 2 }, (unused, index) => ({
      start: row[`profile_dli${index}_start`], end: row[`profile_dli${index}_end`],
    })).reduce((sum, dli) => sum + Math.max(0,
      Math.min(end, dli.end) - Math.max(start, dli.start)), 0);
    const activeWorkCycles = (row) => {
      const waitStart = row.profile_clock19;
      const waitEnd = row.profile_publication_begin;
      invariant(waitEnd >= waitStart && waitStart > 0,
        `Two-Heavy publication interval missing at ${row.session}:${row.frame}`);
      return row.wall_cycles - (waitEnd - waitStart) +
        dliOverlap(row, waitStart, waitEnd) + 32;
    };
    const completeRows = rows.filter((row) => row.profile_clock19 > 0 &&
      row.profile_publication_begin >= row.profile_clock19);
    const maximumWall = Math.max(...rows.map((row) => row.wall_cycles));
    const maximumActive = Math.max(...completeRows.map(activeWorkCycles));
    const movementPmgCosts = bothVisible.map((row) =>
      row.profile_clock5 - row.profile_clock4);
    const timingErrors = rows.reduce((counts, row) => ({
      missed: counts.missed + row.missed_frames,
      extra_vbi: counts.extra_vbi + row.extra_vbi_boundaries,
      dli: counts.dli + row.dli_sequence_violations,
    }), { missed: 0, extra_vbi: 0, dli: 0 });
    invariant(maximumWall <= CAPITAL_HUNTER_ACCEPTED_CEILING_CYCLES &&
      maximumWall <= SHIELD_BOOSTER_HARD_GATE_CYCLES &&
      timingErrors.missed === 0 && timingErrors.extra_vbi === 0 && timingErrors.dli === 0,
    `${session.id} failed PAL timing: max=${maximumWall}, ${JSON.stringify(timingErrors)}`);
    const firstVisible = bothVisible[0];
    const heaviestCaptured = maximumRow(
      bothVisible.filter((row) => row.frame < 149), (row) => row.wall_cycles);
    const selectedRows = [firstVisible, sameHeight, swapped, heaviestCaptured];
    /* The screenshot taken on entry to frame F+1 is the completed Atari raster
     * produced by trace row F, after its member-state transition. */
    const screenshots = selectedRows.map((row) => path.join(buildDirectory,
      `${session.id}-${String(row.frame + 1).padStart(3, "0")}.png`));
    invariant(screenshots.every((screenshot) => fs.existsSync(screenshot)),
      `${session.id} is missing a selected native Raider raster`);
    const sheetPath = path.join(buildDirectory, `${session.id}-proof.png`);
    writeScreenshotContact(screenshots, sheetPath, 4);
    const raiderBody = JSON.parse(fs.readFileSync(path.join(rootDirectory,
      "assets", "graphics", "enemy-roster.json"), "utf8"))
      .archetypes.find(({ id }) => id === "INTERCEPTOR").body
      .map((bits) => Number.parseInt(bits, 2));
    let overlapEvents = 0;
    let blackMaskEvents = 0;
    let blackMaskPixels = 0;
    let maximumBlackMaskPixels = 0;
    const corruptedFrames = [];
    for (const row of bothVisible) {
      const framePath = path.join(buildDirectory,
        `${session.id}-${String(row.frame + 1).padStart(3, "0")}.png`);
      invariant(fs.existsSync(framePath), `${session.id} is missing raster ${row.frame + 1}`);
      const screenshot = decodeAtari800Screenshot(fs.readFileSync(framePath));
      const bounds = [0, 1].map((slot) => ({
        left: 2 * (row[`enemy_hpos${slot + 1}`] - 64),
        top: row[`enemy_y${slot}`] - 32,
        right: 2 * (row[`enemy_hpos${slot + 1}`] - 64) + 32,
        bottom: row[`enemy_y${slot}`] - 32 + raiderBody.length,
      }));
      if (bounds[0].left < bounds[1].right && bounds[1].left < bounds[0].right &&
        bounds[0].top < bounds[1].bottom && bounds[1].top < bounds[0].bottom) {
        overlapEvents += 1;
      }
      const expected = new Set();
      for (const bound of bounds) for (let bodyY = 0; bodyY < raiderBody.length; bodyY += 1) {
        for (let bit = 0; bit < 8; bit += 1) {
          if ((raiderBody[bodyY] & (0x80 >> bit)) === 0) continue;
          for (let pixel = 0; pixel < 4; pixel += 1) {
            const x = bound.left + bit * 4 + pixel;
            const y = bound.top + bodyY;
            if (x >= 0 && x < screenshot.width && y >= 0 && y < screenshot.height)
              expected.add(y * screenshot.width + x);
          }
        }
      }
      const missing = [...expected].filter((offset) => screenshot.indices[offset] === 0).length;
      if (missing > 0) {
        blackMaskEvents += 1;
        blackMaskPixels += missing;
        maximumBlackMaskPixels = Math.max(maximumBlackMaskPixels, missing);
        if (corruptedFrames.length < 16) corruptedFrames.push({ frame: row.frame, missing });
      }
    }
    const staleHeavyPageFrames = rows.reduce((count, row) => count +
      [0, 1].filter((slot) => row[`enemy_member${slot}_state`] === 0 &&
        row[`enemy_pmg_rows${slot + 1}`] > 0).length, 0);
    const report = {
      schema_version: 1,
      generated_by: "scripts/runtime-wall-trace.mjs --raider-formation-only",
      emulator: "Atari800 7.1.2 PAL/XL",
      artifact_sha256: runtimeArtifacts,
      session: session.id,
      difficulty: "HARD",
      frames: rows.length,
      input: { policy: session.policy, state_injection: false },
      spawn_contract: {
        visible_top_y: 16,
        height_scanlines: 14,
        spawn_y_values: activationRows.map((row) => [row.enemy_y0, row.enemy_y1]),
        spawns: activationRows.length,
        respawns: Math.max(0, activationRows.length - 1),
        fully_hidden_at_activation: hiddenActivations.length,
        visible_at_activation_defects: activationRows.length - hiddenActivations.length,
      },
      first_visible: twoPmgFrameState(firstVisible),
      same_height_different_x: twoPmgFrameState(sameHeight),
      vertical_order_swapped: twoPmgFrameState(swapped),
      maximum_live_members: Math.max(...rows.map((row) => row.enemy_live_count)),
      independence: {
        horizontal_offset_values: xDeltas.size,
        p1_and_p2_both_turned: true,
        hpos_tracks_slot_x: true,
        maximum_p1_nonzero_rows: Math.max(...rows.map((row) => row.enemy_pmg_rows1)),
        maximum_p2_nonzero_rows: Math.max(...rows.map((row) => row.enemy_pmg_rows2)),
      },
      workload: {
        player_fighter_fire_active: true,
        maximum_player_fighter_projectiles:
          Math.max(...rows.map((row) => row.player_fighter_projectiles)),
        playfield_ring_rotation_active: true,
        maximum_raider_projectiles: Math.max(...rows.map((row) => row.enemy_projectiles), 0),
        raider_combat_cost_included: true,
        maximum_enemy_movement_pmg_wall_cycles:
          Math.max(...movementPmgCosts),
      },
      overlap_raster: {
        two_heavy_active_frames: bothVisible.length,
        overlap_events: overlapEvents,
        black_mask_events: blackMaskEvents,
        black_mask_pixels: blackMaskPixels,
        maximum_black_mask_pixels: maximumBlackMaskPixels,
        first_corrupted_frames: corruptedFrames,
        inactive_slot_stale_page_frames: staleHeavyPageFrames,
      },
      timing: {
        maximum_active_work_cycles: maximumActive,
        maximum_raw_cadence_cycles: maximumWall,
        target_headroom_cycles: CAPITAL_HUNTER_ACCEPTED_CEILING_CYCLES - maximumActive,
        hard_gate_headroom_cycles: SHIELD_BOOSTER_HARD_GATE_CYCLES - maximumActive,
        ...timingErrors,
      },
      screenshot_sequence: path.relative(rootDirectory, sheetPath),
      csv: path.relative(rootDirectory, path.join(buildDirectory, `${session.id}.csv`)),
      passed: blackMaskEvents === 0 && staleHeavyPageFrames === 0 &&
        maximumActive <= SHIELD_BOOSTER_HARD_GATE_CYCLES &&
        timingErrors.missed === 0 && timingErrors.extra_vbi === 0 && timingErrors.dli === 0,
    };
    const focusedReportPath = path.join(buildDirectory, "two-pmg-raiders-native-report.json");
    fs.writeFileSync(focusedReportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`Two-PMG Raider report: ${path.relative(rootDirectory, focusedReportPath)}`);
    invariant(report.passed,
      `${session.id} retained ${blackMaskEvents} black-mask frames or failed PAL timing`);
    return;
  }
  if (raiderSectorOnly) {
    const session = sessionsToRun[0];
    const rows = allRows.filter((row) => row.session === session.id);
    const capitalStartIndex = rows.findIndex((row, index) => index !== 0 &&
      row.sector_state !== 7 && rows[index - 1].sector_state === 7);
    invariant(capitalStartIndex > 0, `${session.id} did not enter the capital sector`);
    const postOpenIndex = rows.findIndex((row, index) => index > capitalStartIndex &&
      row.sector_state === 7 && rows[index - 1].sector_state !== 7);
    invariant(postOpenIndex > capitalStartIndex,
      `${session.id} did not return to post-sector OPEN`);
    // Owner decision 2026-10-01 (trace-clause-repairs, Q2): a full formation is
    // RAIDER_SLOT_COUNT live Raiders, read from the C lifecycle. The clauses
    // asked for three, from 10f1be2; the Heavy class owns P1/P2 only, so the
    // game never has more than two (AGENTS.md, "Enemy classes").
    const raiderSlotMatch = /^#define\s+RAIDER_SLOT_COUNT\s+(\d+)u?\s*$/m.exec(
      fs.readFileSync(path.join(rootDirectory, "src", "c", "lifecycle.c"), "utf8"));
    invariant(raiderSlotMatch !== null, "src/c/lifecycle.c no longer defines RAIDER_SLOT_COUNT");
    const raiderFormationSize = Number(raiderSlotMatch[1]);
    const preSector = rows.slice(0, capitalStartIndex);
    const initialFormation = preSector.find((row) => row.enemy_state === 1 &&
      row.enemy_live_count === raiderFormationSize);
    invariant(initialFormation !== undefined,
      `${session.id} did not run a full ${raiderFormationSize}-Raider formation before the sector`);
    const releasedShots = preSector.findLast((row) => row.enemy_state === 0 &&
      row.enemy_projectiles > 0);
    invariant(releasedShots !== undefined,
      `${session.id} did not preserve released Raider shots after formation release`);
    const capitalStart = rows[capitalStartIndex];
    invariant(capitalStart.enemy_state === 0 && capitalStart.enemy_live_count === 0 &&
      capitalStart.enemy_projectiles === 0,
    `${session.id} entered the capital sector before ordinary pressure drained`);
    const capitalRows = rows.slice(capitalStartIndex, postOpenIndex + 1);
    invariant(capitalRows.every((row) => row.enemy_state === 0 &&
      row.enemy_live_count === 0),
    `${session.id} admitted ordinary machines during the capital lifecycle`);
    const readmission = rows.slice(postOpenIndex + 1).find((row) =>
      row.enemy_state === 1 && row.enemy_live_count === raiderFormationSize);
    invariant(readmission !== undefined,
      `${session.id} did not readmit a formation after post-sector OPEN`);
    const maximumWall = Math.max(...rows.map((row) => row.wall_cycles));
    const timingErrors = rows.reduce((counts, row) => ({
      missed: counts.missed + row.missed_frames,
      extra_vbi: counts.extra_vbi + row.extra_vbi_boundaries,
      dli: counts.dli + row.dli_sequence_violations,
    }), { missed: 0, extra_vbi: 0, dli: 0 });
    invariant(maximumWall <= CAPITAL_HUNTER_ACCEPTED_CEILING_CYCLES &&
      maximumWall <= SHIELD_BOOSTER_HARD_GATE_CYCLES &&
      timingErrors.missed === 0 && timingErrors.extra_vbi === 0 && timingErrors.dli === 0,
    `${session.id} failed PAL timing: max=${maximumWall}, ${JSON.stringify(timingErrors)}`);
    const report = {
      schema_version: 1,
      generated_by: "scripts/runtime-wall-trace.mjs --raider-sector-only",
      emulator: "Atari800 7.1.2 PAL/XL",
      artifact_sha256: runtimeArtifacts,
      session: session.id,
      difficulty: "HARD",
      frames: rows.length,
      input: { policy: session.policy, state_injection: false },
      initial_formation: frameState(initialFormation),
      released_shots_finish_independently: frameState(releasedShots),
      capital_start_empty: frameState(capitalStart),
      post_sector_open: frameState(rows[postOpenIndex]),
      formation_readmitted: frameState(readmission),
      formation_size: raiderFormationSize,
      blocked_capital_frames: capitalRows.length,
      timing: {
        maximum_wall_cycles: maximumWall,
        target_headroom_cycles: CAPITAL_HUNTER_ACCEPTED_CEILING_CYCLES - maximumWall,
        hard_gate_headroom_cycles: SHIELD_BOOSTER_HARD_GATE_CYCLES - maximumWall,
        ...timingErrors,
      },
      csv: path.relative(rootDirectory, path.join(buildDirectory, `${session.id}.csv`)),
      passed: true,
    };
    const focusedReportPath = path.join(buildDirectory, "raider-sector-native-report.json");
    fs.writeFileSync(focusedReportPath, `${JSON.stringify(report, null, 2)}\n`);
    console.log(`Raider sector report: ${path.relative(rootDirectory, focusedReportPath)}`);
    return;
  }
  if (earlyEnemyOnly) {
    const limits = [60, 45, 30];
    const evidence = sessionsToRun.map((session) => {
      const rows = allRows.filter((row) => row.session === session.id);
      const admissions = [];
      const releases = [];
      for (let index = 0; index < rows.length; ++index) {
        const row = rows[index];
        const previous = index === 0 ? undefined : rows[index - 1];
        if (row.enemy_state === 1 && (previous === undefined || previous.enemy_state === 0))
          admissions.push(row);
        if (row.enemy_state === 0 && previous?.enemy_state === 2) releases.push(row);
      }
      const visible = admissions.map((admission, admissionIndex) => rows.find((row) =>
        row.frame >= admission.frame &&
        (admissionIndex + 1 === admissions.length || row.frame < admissions[admissionIndex + 1].frame) &&
        row.enemy_state === 1 && row.enemy_y + 14 > 16)).filter(Boolean);
      const kills = rows.filter((row) => (row.events & (1 << 18)) !== 0);
      const pending = rows.find((row) => row.pickup_state === 1);
      const active = rows.find((row) => row.pickup_state === 2);
      const pickupEpisodes = rows.filter((row, index) => row.pickup_state === 1 &&
        (index === 0 || rows[index - 1].pickup_state === 0));
      const pickupCollections = rows.filter((row) => (row.events & (1 << 19)) !== 0);
      const capital = rows.find((row, index) => row.sector_state !== 7 &&
        (index === 0 || rows[index - 1].sector_state === 7));
      const capitalVisible = capital === undefined ? undefined : rows.find((row) =>
        row.frame >= capital.frame &&
        (row.capital_visible_allied_cells !== 0 || row.capital_visible_enemy_cells !== 0));
      const capitalEnd = capital === undefined ? undefined : rows.find((row) =>
        row.frame > capital.frame && row.sector_state >= 5);
      const simultaneous = capital === undefined ? undefined : rows.find((row) =>
        row.frame >= capital.frame && row.frame < (capitalEnd?.frame ?? Number.POSITIVE_INFINITY) &&
        row.enemy_state === 1 && row.enemy_y + 14 > 16 &&
        (row.capital_visible_allied_cells !== 0 || row.capital_visible_enemy_cells !== 0));
      const simultaneousAdmission = simultaneous === undefined ? undefined :
        admissions.findLast((row) => row.frame <= simultaneous.frame);
      const capitalRelease = simultaneous === undefined ? undefined : releases.find((row) =>
        row.frame > simultaneous.frame && row.frame <
          (capitalEnd?.frame ?? Number.POSITIVE_INFINITY));
      const capitalReadmission = capitalRelease === undefined ? undefined : admissions.find((row) =>
        row.frame > capitalRelease.frame && row.frame <
          (capitalEnd?.frame ?? Number.POSITIVE_INFINITY));
      const broadsideDuringCapital = capital === undefined ? undefined : rows.find((row) =>
        row.frame >= capital.frame && row.frame < (capitalEnd?.frame ?? Number.POSITIVE_INFINITY) &&
        row.broadside > 0);
      const rejectedCapitalRequests = rows.filter((row, index) => {
        const previous = index === 0 ? undefined : rows[index - 1];
        return previous !== undefined && capital !== undefined &&
          row.frame >= capital.frame && row.frame <
            (capitalEnd?.frame ?? Number.POSITIVE_INFINITY) &&
          (row.events & (1 << 21)) !== 0 && previous.enemy_state === 0 &&
          row.enemy_state === 0;
      });
      const visibilityGaps = releases.slice(0, Math.max(0, visible.length - 1))
        .map((release, index) => visible[index + 1].active_gameplay_frame -
          release.active_gameplay_frame);
      const maximumWall = Math.max(...rows.map((row) => row.wall_cycles));
      const gateOverruns = rows.filter((row) =>
        row.wall_cycles > CAPITAL_HUNTER_ACCEPTED_CEILING_CYCLES).length;
      const physicalOverruns = rows.filter((row) => row.wall_cycles >= PAL_FRAME_CYCLES).length;
      const timingErrors = rows.reduce((counts, row) => ({
        missed: counts.missed + row.missed_frames,
        extra_vbi: counts.extra_vbi + row.extra_vbi_boundaries,
        dli: counts.dli + row.dli_sequence_violations,
      }), { missed: 0, extra_vbi: 0, dli: 0 });
      invariant(admissions.length >= 3,
        `${session.id} observed ${admissions.length} admissions`);
      const activeReservationAtEnd = rows.at(-1).enemy_state === 0 ? 0 : 1;
      invariant(releases.length + activeReservationAtEnd === admissions.length,
        `${session.id} charged ${admissions.length} ordinary admissions but accounted for ` +
        `${releases.length} releases and ${activeReservationAtEnd} active reservation`);
      invariant(visible.length >= 3 && visible[0].active_gameplay_frame <= 60,
        `${session.id} first visible frame was ${visible[0]?.active_gameplay_frame}`);
      invariant(visibilityGaps.every((gap) => gap <= limits[session.difficulty]),
        `${session.id} visibility gaps ${visibilityGaps} exceed ${limits[session.difficulty]}`);
      invariant(kills.filter((row) => row.active_gameplay_frame < 600).length >= 3,
        `${session.id} observed fewer than three qualified kills before frame 600`);
      invariant(pending !== undefined && active !== undefined &&
        pending.active_gameplay_frame <= active.active_gameplay_frame &&
        active.active_gameplay_frame < (capital?.active_gameplay_frame ?? 600),
      `${session.id} did not naturally expose PENDING then ACTIVE before capital admission`);
      invariant(pickupEpisodes.length >= 1,
        `${session.id} created no pickup episodes`);
      invariant(pickupCollections.length >= 1 &&
        pickupCollections.length <= pickupEpisodes.length,
      `${session.id} observed ${pickupEpisodes.length} pickup episodes but ` +
        `${pickupCollections.length} natural collections`);
      invariant(capital?.active_gameplay_frame >= 600 && capitalVisible !== undefined,
        `${session.id} capital admission/visibility was ${capital?.active_gameplay_frame}/` +
        `${capitalVisible?.active_gameplay_frame}`);
      invariant(simultaneous !== undefined && simultaneousAdmission !== undefined,
        `${session.id} did not show a visible Hunter with the capital hull`);
      invariant(capitalRelease !== undefined && capitalReadmission !== undefined,
        `${session.id} did not release and readmit a Hunter during the capital traversal`);
      invariant(broadsideDuringCapital !== undefined,
        `${session.id} did not retain natural BROADSIDE fire during coexistence`);
      invariant(rejectedCapitalRequests.length > 0 && rejectedCapitalRequests.every((row) => {
        const previous = rows[row.frame - 1];
        return previous !== undefined && row.director_rng === previous.director_rng;
      }), `${session.id} rejected ordinary admission advanced Director RNG`);
      invariant(maximumWall <= CAPITAL_HUNTER_ACCEPTED_CEILING_CYCLES &&
        timingErrors.missed === 0 &&
        timingErrors.extra_vbi === 0 && timingErrors.dli === 0,
      `${session.id} failed PAL timing: max=${maximumWall}, ${JSON.stringify(timingErrors)}`);
      invariant(rows.every((row) => unownedHullTransientCells(row) === 0 &&
        row.muzzle_pointer_errors === 0 && row.broad_pointer_errors === 0 &&
        row.broad_screen_orphan_cells === 0 &&
        [0, 1, 2].every((slot) => row[`broad_pmg_orphan_rows${slot}`] === 0)),
      `${session.id} observed backing, pointer, or orphan-glyph contamination`);
      const compact = (row) => row === undefined ? null : ({
        trace_frame: row.frame,
        active_gameplay_frame: row.active_gameplay_frame,
        enemy_y: row.enemy_y,
        intensity: row.director_intensity,
        rng: row.director_rng,
      });
      return {
        session: session.id,
        artifact: session.medium,
        difficulty: ["BEGINNER", "MEDIUM", "HARD"][session.difficulty],
        frames: rows.length,
        input: { policy: session.policy, fire_delay: session.fireDelay, state_injection: false },
        first_attempt_active_gameplay_frame: admissions[0].active_gameplay_frame,
        admissions: admissions.map(compact),
        visible: visible.map(compact),
        releases: releases.map(compact),
        maximum_release_to_visibility_gap: Math.max(0, ...visibilityGaps),
        qualified_kills_before_frame_600: kills.filter((row) =>
          row.active_gameplay_frame < 600).map(compact),
        third_qualified_kill: compact(kills[2]),
        pickup: { pending: compact(pending), active: compact(active),
          collected: compact(pickupCollections[0]), episodes: pickupEpisodes.length },
        capital: { configured_due_active_gameplay_frame: 600,
          admission: compact(capital), first_visible: compact(capitalVisible),
          traversal_end: compact(capitalEnd), broadside: compact(broadsideDuringCapital) },
        coexistence: { simultaneous: compact(simultaneous),
          first_admission: compact(simultaneousAdmission),
          release: compact(capitalRelease), readmission: compact(capitalReadmission) },
        director: {
          ordinary_charges: admissions.length,
          ordinary_releases: releases.length,
          active_ordinary_reservations_at_end: activeReservationAtEnd,
          charge_release_balanced:
            releases.length + activeReservationAtEnd === admissions.length,
          maximum_intensity: Math.max(...rows.map((row) => row.director_intensity)),
          rng_sequence_at_admission: admissions.map((row) => row.director_rng),
          rejected_capital_requests_without_rng_advance: rejectedCapitalRequests.length,
          rng_sequence_checksum_sha256: sha256(Buffer.from(
            admissions.map((row) => row.director_rng))),
        },
        timing: { maximum_wall_cycles: maximumWall,
          physical_headroom_cycles: PAL_FRAME_CYCLES - maximumWall,
          focused_gate_headroom_cycles:
            CAPITAL_HUNTER_ACCEPTED_CEILING_CYCLES - maximumWall,
          deadline_overruns: timingErrors.missed,
          physical_pal_overruns: physicalOverruns,
          focused_gate_overruns: gateOverruns,
          ...timingErrors },
        integrity: { backing_contamination: 0, orphan_glyphs: 0,
          extra_pmg_scanlines: 0,
          maximum_active_ordinary_enemies: Math.max(...rows.map((row) =>
            row.enemy_state === 0 ? 0 : 1)) },
        csv: path.relative(rootDirectory,
          path.join(buildDirectory, `${session.id}.csv`)),
        passed: true,
      };
    });
    const focusedReportPath = path.join(buildDirectory, "early-enemy-native-report.json");
    fs.writeFileSync(focusedReportPath, `${JSON.stringify({
      schema_version: 1,
      generated_by: "scripts/runtime-wall-trace.mjs --early-enemy-only",
      emulator: "Atari800 7.1.2 PAL/XL",
      artifact_sha256: runtimeArtifacts,
      cold_boot: bootSmoke,
      sessions: evidence,
      passed: evidence.every((entry) => entry.passed),
    }, null, 2)}\n`);
    console.log(`Early enemy report: ${path.relative(rootDirectory, focusedReportPath)}`);
    return;
  }
  if (onlySession !== undefined || capitalEntryOnly) {
    const focusedReportPath = path.join(buildDirectory, `${onlySession??'capital-entry'}-focused-run.json`);
    const {acceptance, passed} = focusedReplayAcceptance(allRows, sessionFailures);
    const entryFailures=sessionFailures.filter(f=>[...capitalEntrySessions,...spreadCapitalSessions].some(s=>s.id===f.session));
    fs.writeFileSync(focusedReportPath, `${JSON.stringify({
      emulator: "Atari800 7.1.2 PAL/XL",
      guest_instrumentation_bytes: 0, // guest CODE bytes only, not host fixture writes
      diagnostic_allowances: {release_evidence:false, reuse_existing_traces:reuseExistingTraces,
        host_lives_top_up:sessionsToRun.length===1&&sessionsToRun[0].holdPlayerLives!==undefined
          ? String(sessionsToRun[0].holdPlayerLives) : process.env.DFTRACE_HOLD_PLAYER_LIVES ?? null,
        forced_booster_fixture:spreadCapitalSessions.find(s=>s.id===onlySession)?.forcedBooster ?? null,
        l2_exit_fixture:process.env.DFTRACE_L2_EXIT ?? null,
        terminal_state_seed:["game-over","level-end"].includes(process.env.DFTRACE_L2_EXIT),
        l2_variant_alias:["l2-capital-960","l2-main-control"].includes(layout.variant)},
      artifact_sha256: runtimeArtifacts,
      ...(layout.variant === null ? {} : { variant: layout.variant, diagnostic_only: true }),
      sessions: summaries,
      acceptance,
      boss_entry_black_frames: bossEntryBlackFramesCoverage,
      ...(entryFailures.length?{natural_capital_entry_failures:entryFailures}:{}),
      behavioural_clause_failures: sessionFailures,
      passed,
    }, null, 2)}\n`);
    console.log(`Focused report: ${path.relative(rootDirectory, focusedReportPath)}`);
    invariant(acceptance.passed, `Focused PAL acceptance failed: ${JSON.stringify(acceptance)}`);
    invariant(entryFailures.length===0,`Natural capital entry failed: ${JSON.stringify(entryFailures)}`);
    return;
  }
  if (broadsideTransientOnly) {
    const reportPath = path.join(buildDirectory, "broadside-transient-report.json");
    const evidence = broadsideTransientSessions.map((session) => JSON.parse(fs.readFileSync(
      path.join(buildDirectory, `${session.id}-transient-evidence.json`), "utf8")));
    const nativeSlotCoverage = [0, 1, 2].map((slot) => ({
      slot,
      allied: evidence.some((session) => session.launches.allied[slot] !== 0),
      hostile: evidence.some((session) => session.launches.hostile[slot] !== 0),
    }));
    fs.writeFileSync(reportPath, `${JSON.stringify({
      schema_version: 1,
      generated_by: "scripts/runtime-wall-trace.mjs --broadside-transient-only",
      artifact_sha256: runtimeArtifacts,
      native_slot_coverage: nativeSlotCoverage,
      slot_2_note: "The unchanged Director budget admits at most two simultaneous BROADSIDE lifecycles; executed-binary compositor tests cover slot 2 and every pair.",
      sessions: evidence,
      passed: true,
    }, null, 2)}\n`);
    console.log(`BROADSIDE transient report: ${path.relative(rootDirectory, reportPath)}`);
    return;
  }
  if (smokeFrames === null && sessionsToRun.some(({ kind }) => kind === "weapon-pickup-coverage")) {
    invariant(fs.existsSync(pickupScreenshotPath),
      "Atari800 did not render a visible Rapid Fire capsule during the pickup replay");
    invariant(fs.existsSync(rapidScreenshotPath),
      "Atari800 did not render a yellow Rapid Fire PlayerFighter projectile during the pickup replay");
    invariant(fs.existsSync(spreadScreenshotPath),
      "Atari800 did not render a three-projectile Spread Shot fan during the pickup replay");
    const sequencePaths = Array.from({ length: 16 }, (_, index) =>
      `${pickupSequencePrefix}-${index.toString().padStart(2, "0")}.png`);
    invariant(sequencePaths.every((framePath) => fs.existsSync(framePath)),
      "Atari800 did not capture all 16 consecutive pickup raster frames");
    const sequenceImages = sequencePaths.map((framePath) =>
      decodeAtari800Screenshot(fs.readFileSync(framePath)));
    // Owner decision 2026-09-21, the class rule: the column is DERIVED from
    // pickup_hposp3 through the same mapping the contact window already uses,
    // `2 * (HPOSM0 - 64)` for a 16-pixel mark at this 256x192 capture scale --
    // never re-pinned to a new constant. The old `x = 144` was the character-era
    // column; since f6eee5c the capsule measures x[56..71] at HPOSM0 = 92, so the
    // clause searched empty background and found 0 candidates. The vertical scan
    // likewise covers the whole image instead of the old scanline-space `8` and
    // `height - 46`, which described a crop these captures do not have.
    // The column comes from the run the emulator actually captured, not from the
    // whole replay: a 4,000-frame hunt spawns several capsules and they do not
    // share a column. Rebuild the gate's own predicate -- capsule ACTIVE, slot
    // bit set, the plane fully drawn, no effect on screen -- take the first run
    // of consecutive frames long enough to have produced two priming frames plus
    // the sixteen captures, and read HPOSM0 from the captured frames of that run.
    // fix/smoke-2026-10-07 (class (a)): the rows of the session that captures
    // the sequence (weaponPickupSequenceSessions); the predicate is unchanged.
    const sequenceGateRows = allRows.filter((row) =>
      row.trace_kind === "weapon-pickup-sequence-coverage" && row.pickup_state === 2 &&
      (row.entity_active_mask & 2) !== 0 && pickupCapsuleDrawn(row) &&
      row.effect_active_count === 0);
    const sequenceRuns = [];
    for (const row of sequenceGateRows) {
      const run = sequenceRuns.at(-1);
      if (run && run.at(-1).session === row.session && run.at(-1).frame + 1 === row.frame)
        run.push(row);
      else sequenceRuns.push([row]);
    }
    const capturedRun = sequenceRuns.find((run) => run.length >= sequenceImages.length + 2);
    invariant(capturedRun !== undefined,
      `Atari800 pickup replay never held a drawn capsule for ${sequenceImages.length + 2} ` +
        "consecutive effect-free frames, so no sequence could have been captured");
    const capturedRows = capturedRun.slice(2, sequenceImages.length + 2);
    const sequenceHpos = capturedRows[0].pickup_hposp3;
    invariant(capturedRows.every((row) => row.pickup_hposp3 === sequenceHpos),
      `Atari800 moved the capsule column during the captured sequence (HPOSM0 ` +
        `${[...new Set(capturedRows.map((row) => row.pickup_hposp3))].join(", ")})`);
    const sequenceLeft = 2 * sequenceHpos - 64 - (384 - sequenceImages[0].width) / 2;
    invariant(sequenceLeft >= 0 && sequenceLeft + 16 <= sequenceImages[0].width,
      `Derived capsule column ${sequenceLeft}-${sequenceLeft + 16} falls outside the raster`);
    // RE-POINTED 2026-09-29 (owner decision, docs/plans/pickup-colour.md §7
    // items 1-2; the implementation brief's Phase A item 3, "the clauses' own
    // conditions keep their meaning, only what they read changes"). This gate
    // used to require the whole 16x16 RGB window to be byte-identical from frame
    // to frame at a two-scanline step. That asserted far more than the capsule:
    // it asserted that NOTHING crosses the box -- which was only ever true
    // because the object that crosses it most often shared the capsule's colour.
    // PLAYER_FIGHTER_PROJECTILE_COLOR is GAMEPLAY_COLPF2 ($1E then, mint $AE
    // since plasma FX) and the capsule now
    // wears COLPM3 $1C, so a shot over the mark is a distinguishable pixel
    // inside the silhouette. MEASURED on this run: frames 08, 09, 13 and 15 of
    // the captured sixteen carry 8, 8, 4 and 8 such pixels, the byte-identity
    // test found 0 candidates -- and the capsule itself was complete on all
    // sixteen (216 of its own pixels, the full silhouette, translating by
    // exactly two scanlines a frame). The ship was at y 185-200 while the capsule
    // descended 116 -> 146 in the same column (x 94), so it is the player's own
    // shots that cross the mark, not his hull. The traversal gate below already
    // says this in prose -- "these PNGs retain the complete final raster,
    // including legitimate stars/effects that can cross the 16x16 box"; this gate
    // had not been told.
    //
    // So the comparison follows the capsule to its own register, exactly as the
    // contact clause does. A CAPSULE pixel is the boost colour itself. A pixel
    // whose GTIA output merely CONTAINS the boost colour's bits ($1E over $1C, a
    // Heavy hull's $5C) is an OCCLUSION: not a capsule pixel, and not a foreign
    // silhouette either. The reference silhouette is the least-occluded captured
    // frame, and every frame must then hold that same silhouette translated by
    // two scanlines, with every missing pixel explained by an occluding object
    // and no capsule pixel outside it. Completeness and uniqueness are unchanged:
    // the maximum-pixel candidate must be the only one, and at least 16 pixels.
    const sequenceColour = capturedRows[0].colpm3;
    invariant(capturedRows.every((row) => row.colpm3 === sequenceColour),
      `Atari800 changed COLPM3 during the captured sequence ($` +
        `${[...new Set(capturedRows.map((row) => row.colpm3.toString(16)))].join(", $")})`);
    const sequenceMasks = sequenceImages.map((image) => {
      const capsule = new Uint8Array(image.width * image.height);
      const occluded = new Uint8Array(image.width * image.height);
      for (let pixel = 0; pixel < capsule.length; pixel += 1) {
        const value = image.indices[pixel];
        if (value === sequenceColour) capsule[pixel] = 1;
        else if ((value & sequenceColour) === sequenceColour) occluded[pixel] = 1;
      }
      return { capsule, occluded, width: image.width };
    });
    const sequenceBox = ({ capsule, occluded, width }, top) => {
      const capsulePixels = new Set();
      const occludedPixels = new Set();
      for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) {
        const offset = (top + y) * width + sequenceLeft + x;
        if (capsule[offset]) capsulePixels.add(y * 16 + x);
        else if (occluded[offset]) occludedPixels.add(y * 16 + x);
      }
      return { capsulePixels, occludedPixels };
    };
    const smoothCandidates = [];
    const lastInitialY = sequenceImages[0].height - 16 - 2 * (sequenceImages.length - 1);
    for (let initialY = 0; initialY <= lastInitialY; initialY += 1) {
      const boxes = sequenceMasks.map((mask, index) =>
        sequenceBox(mask, initialY + index * 2));
      const reference = boxes.reduce((best, box) =>
        box.capsulePixels.size > best.capsulePixels.size ? box : best);
      if (reference.capsulePixels.size === 0) continue;
      const smooth = boxes.every(({ capsulePixels, occludedPixels }) =>
        [...capsulePixels].every((pixel) => reference.capsulePixels.has(pixel)) &&
        [...reference.capsulePixels].every((pixel) =>
          capsulePixels.has(pixel) || occludedPixels.has(pixel)));
      if (!smooth) continue;
      smoothCandidates.push({
        initialY,
        colouredPixels: reference.capsulePixels.size,
        // A COMPLETE silhouette fills the derived box: sixteen scanlines and all
        // eight colour clocks, which is the raster half of what the CSV clause
        // says as `pickup_plane_rows === 16 && pickup_plane_union === 255`. Without
        // it a sliding window that merely excludes a damaged row still wins the
        // maximum -- MEASURED against a fixture that blanks a 2x2 hole in one
        // captured frame: the old byte-identity gate and the colour gate without
        // these two counts both accept it at 188 px, and with them both reject it.
        rows: new Set([...reference.capsulePixels].map((pixel) => pixel >> 4)).size,
        columns: new Set([...reference.capsulePixels].map((pixel) => pixel & 15)).size,
        occludedPixels: boxes.reduce((sum, box) =>
          sum + (reference.capsulePixels.size - box.capsulePixels.size), 0),
      });
    }
    const maximumColouredPixels = Math.max(...smoothCandidates.map(({ colouredPixels }) =>
      colouredPixels));
    const completeCandidates = smoothCandidates.filter(({ colouredPixels, rows, columns }) =>
      colouredPixels === maximumColouredPixels && colouredPixels >= 16 &&
      rows === 16 && columns === 16);
    invariant(completeCandidates.length === 1,
      `Expected one complete smooth final-raster capsule sequence in COLPM3 $` +
        `${sequenceColour.toString(16)} at x ${sequenceLeft}-${sequenceLeft + 16}, found ` +
        `${completeCandidates.length}/${smoothCandidates.length} (largest silhouette ` +
        `${Number.isFinite(maximumColouredPixels) ? maximumColouredPixels : 0} px)`);
    writeScreenshotContact(sequencePaths, pickupSequenceContactPath, 8);
  }
  if (smokeFrames === null && sessionsToRun.some(({ kind }) => kind === "weapon-pickup-traversal")) {
    const traversalPaths = [];
    for (let index = 0; index < canonicalPlayfield.ringRows; ++index) {
      const framePath = `${pickupTraversalPrefix}-${index.toString().padStart(2, "0")}.png`;
      invariant(fs.existsSync(framePath),
        `Atari800 did not capture pickup traversal position ${index}`);
      traversalPaths.push(framePath);
    }
    const traversalRows = allRows.filter(({ trace_kind: kind }) =>
      kind === "weapon-pickup-traversal");
    const firstActiveIndex = traversalRows.findIndex(({ pickup_state: state }) => state === 2);
    invariant(firstActiveIndex > 0, "Native pickup never entered ACTIVE");
    const pendingRows = traversalRows.slice(0, firstActiveIndex)
      .filter(({ pickup_state: state }) => state === 1);
    const activeRows = traversalRows.slice(firstActiveIndex)
      .slice(0, traversalRows.slice(firstActiveIndex)
        .findIndex(({ pickup_state: state }) => state !== 2));
    const expectedY = Array.from({ length: 108 }, (_, index) => 24 + index * 2);
    invariant(pendingRows.length > 0 && pendingRows.every(({ pickup_y: y }) => y === 8),
      "Native PENDING moved through visible playfield before activation");
    invariant(activeRows.length === expectedY.length &&
      JSON.stringify([...new Set(activeRows.map(({ pickup_y: y }) => y))]) ===
        JSON.stringify(expectedY),
    "Native pickup did not traverse every Hard-mode raster position at +2 scanlines/frame");
    // Owner decision 2026-09-21, option (b) extended to the traversal
    // invariants. `f6eee5c` moved the capsule off the character renderer onto
    // a PMG plane -- the missile plane then, PLAYER3 since 2026-09-28 -- so the
    // three character-renderer clauses that stood here were dead:
    // pickup_drawn_mask is 0 on all 1,800 frames and pickup_footprints_after /
    // glyph_cells_after read four-digit counts of unrelated cells.
    //   - drawn_mask 15/3 -> the coverage the static-capsule gate uses:
    //     sixteen non-empty plane rows whose union is $FF. The character
    //     renderer's clipped bottom row (render_row 26 -> 3) has no
    //     PMG equivalent; a PMG mark is not cut by a character
    //     cell, and all 27 raster positions measure 16 / $FF.
    //   - footprints_after === 1 -> the row count itself. A trail left by a
    //     failed erase shows up as more than sixteen non-empty rows, which
    //     `plane_rows === 16` already rejects: fixture C (erase suppressed)
    //     measures 16, 18, 20 ... 152 rows and fixture D (erase at a stale row
    //     address) fails it on 228 of 233 frames. A contiguous-run count was
    //     tried here first and DELETED under rule (3): the plane has a single
    //     writer and every failure that can be injected -- suppressed erase,
    //     stale erase address, publication in PENDING -- leaves a contiguous
    //     region, so `blocks === 1` held on 108/108 and 233/233 frames of all
    //     four fixtures and could not be made to fail. It survives as a
    //     recorded measurement in the evidence, not as a clause.
    //   - glyph_cells_after in {2,4,6} -> DELETED, not repointed. It counted the
    //     capsule's character cells under the phased 2x2/2x3 footprint; the
    //     capsule writes no character cell at all now, so there is nothing on
    //     its PMG plane for it to measure. Singularity is carried by
    //     pickup_plane_blocks above and the phase itself by pickup_draw_calls.
    // REPAIRED 2026-10-01 (trace-clause-repairs), class (b): the slot term
    // read the whole entity plane (`entity_active_mask === 2`), so a debris
    // admitted in slot 0 beside an intact capsule read as a broken capsule,
    // and the replay passed only because fireDelay 8 leaves 20 frames of
    // debris-clear slack (diagnostics/pickup-traversal-clause-2026-09-28.md).
    // It now reads the pickup's own slot bit, still rejects any slot outside
    // debris/pickup and a non-debris object in slot 0
    // (scripts/trace-clause-observers.mjs); the capsule terms are unchanged.
    invariant(activeRows.every(pickupTraversalFrameIntact),
    "Native pickup did not remain one logical slot and one whole 16-row capsule");
    // The reverse-erase clause that stood here is DELETED under the class rule.
    // It asserted that every saved ring character cell was restored exactly;
    // since f6eee5c the capsule writes no ring cell, every pickup_old_address
    // falls outside [RING_SCREEN, RING_END) and the escape branch was taken on
    // every frame, so the clause could not fail. There is no per-cell backing on
    // the PMG plane to repoint it at -- the erase is a straight zero-fill of
    // the sixteen rows -- and what it protected against, a stale image surviving
    // the erase, is exactly what pickup_plane_blocks === 1 above now proves.
    const releaseRow = traversalRows.find(({ frame }) => frame === activeRows.at(-1).frame + 1);
    // Same decision: the dead fields in the release clause read the PMG plane
    // instead. Fixture A cannot falsify an emptiness clause -- suppressing the
    // capsule empties the plane and satisfies it -- so it is falsified the other
    // way round: fixture C (erase suppressed) leaves the capsule resident and
    // fails it on 2,345 of 2,679 release frames.
    invariant(releaseRow !== undefined && pickupTraversalReleased(releaseRow),
    "Native pickup slot was not released cleanly at the lower boundary");
    // The exact one-footprint and position assertions above come from the
    // production screen codes. These 27 native PNGs retain the complete final
    // raster, including legitimate stars/effects that can cross the 16x16 box.
    writeScreenshotContact(traversalPaths, pickupTraversalContactPath, 7);
    const evidencePath = path.join(buildDirectory, "weapon-pickup-traversal-evidence.json");
    const maximumWall = Math.max(...traversalRows.map((row) => row.wall_cycles));
    fs.writeFileSync(evidencePath, `${JSON.stringify({
      // The id, not a copy of it. The session's fire delay is part of its
      // name and has already moved once (4 -> 8); a literal here silently
      // points the evidence at a replay that no longer exists.
      session: weaponPickupTraversalSessions[0].id,
      emulator: "Atari800 7.1.2 PAL/XL",
      production_artifact: path.relative(rootDirectory, atrPath),
      first_complete_traversal: {
        active_frames: activeRows.length,
        first_y: activeRows[0].pickup_y,
        last_y: activeRows.at(-1).pickup_y,
        release_y: releaseRow.pickup_y,
        maximum_logical_slots: Math.max(...activeRows.map((row) => row.entity_active)),
        maximum_final_plane_blocks: Math.max(...activeRows.map((row) =>
          row.pickup_plane_blocks)),
        final_draws_per_frame: [...new Set(activeRows.map((row) => row.pickup_draw_calls))],
      },
      complete_traversals_observed: traversalRows.filter((row, index) =>
        index !== 0 && row.pickup_state === 0 && traversalRows[index - 1].pickup_state === 2 &&
        row.pickup_y === canonicalPlayfield.gameplayBottom).length,
      timing: {
        maximum_wall_cycles: maximumWall,
        pal_headroom: PAL_FRAME_CYCLES - maximumWall,
        missed_frames: traversalRows.reduce((sum, row) => sum + row.missed_frames, 0),
        deadline_overruns: traversalRows.filter((row) =>
          row.wall_cycles > PAL_FRAME_CYCLES).length,
        extra_vbi_boundaries: traversalRows.reduce((sum, row) =>
          sum + row.extra_vbi_boundaries, 0),
      },
      screenshot_sequence: path.relative(rootDirectory, pickupTraversalContactPath),
      raw_trace: path.relative(rootDirectory,
        path.join(buildDirectory, `${weaponPickupTraversalSessions[0].id}.csv`)),
      passed: true,
    }, null, 2)}\n`);
  }
  if (smokeFrames === null && sessionsToRun.some(({ kind }) =>
    kind === "lower-playfield-boundary")) {
    const rows = allRows.filter(({ trace_kind: kind }) => kind === "lower-playfield-boundary");
    const top = rows.reduce((selected, row) => row.player_y < selected.player_y ? row : selected);
    const returnedBottom = rows.find((row) => row.frame > top.frame &&
      row.player_y === canonicalPlayfield.gameplayBottom - 15);
    invariant(top.player_y === 32 && returnedBottom !== undefined &&
      rows.every((row) => row.player_y >= 32 &&
        row.player_y <= canonicalPlayfield.gameplayBottom - 15),
    "Native joystick replay did not reach both opaque-PlayerFighter-safe PAL clamps");
    invariant(rows.every((row) => row.far_rendered > 0 && row.missed_frames === 0 &&
      row.extra_vbi_boundaries === 0 && row.dli_sequence_violations === 0) &&
      rows.some((row) => row.active_muzzles > 0) && rows.some((row) => row.broadside > 0),
    "Lower-playfield replay lost stars, timing, or the capital encounter");
    /* Derived, not pinned: the two clamps, the midpoint of the return leg and
     * the two ends of the replay. */
    const selectedFrames = [0, top.frame,
      top.frame + ((returnedBottom.frame - top.frame) >> 1),
      returnedBottom.frame, rows.at(-1).frame];
    const selectedPaths = selectedFrames.map((frame) => path.join(buildDirectory,
      `lower-playfield-atr-hard-${String(frame).padStart(3, "0")}.png`));
    invariant(selectedPaths.every((screenshotPath) => fs.existsSync(screenshotPath)),
      "Lower-playfield replay is missing a selected native raster");
    const sheetPath = path.join(buildDirectory, "lower-playfield-boundary-sequence.png");
    writeScreenshotContact(selectedPaths, sheetPath, 5);
    const evidencePath = path.join(buildDirectory, "lower-playfield-boundary-evidence.json");
    fs.writeFileSync(evidencePath, `${JSON.stringify({
      session: "lower-playfield-atr-hard",
      emulator: "Atari800 7.1.2 PAL/XL",
      production_artifact: path.relative(rootDirectory, atrPath),
      canonical_raster: {
        hud: [canonicalPlayfield.hudTop, canonicalPlayfield.hudBottom - 1],
        divider: [canonicalPlayfield.gameplayTop, canonicalPlayfield.entityTop - 1],
        ring: [canonicalPlayfield.entityTop, canonicalPlayfield.gameplayBottom - 1],
        bottom_exclusive: canonicalPlayfield.gameplayBottom,
      },
      player_fighter: {
        minimum_pmg_y: top.player_y,
        minimum_frame: top.frame,
        maximum_pmg_y: returnedBottom.player_y,
        returned_maximum_frame: returnedBottom.frame,
        lowest_opaque_scanline: returnedBottom.player_y + 14,
      },
      stars: {
        minimum_visible_records: Math.min(...rows.map((row) => row.far_rendered)),
        maximum_visible_records: Math.max(...rows.map((row) => row.far_rendered)),
      },
      capital: {
        maximum_active_muzzles: Math.max(...rows.map((row) => row.active_muzzles)),
        maximum_active_broadside: Math.max(...rows.map((row) => row.broadside)),
      },
      timing: {
        maximum_wall_cycles: Math.max(...rows.map((row) => row.wall_cycles)),
        pal_headroom: PAL_FRAME_CYCLES - Math.max(...rows.map((row) => row.wall_cycles)),
        missed_frames: rows.reduce((sum, row) => sum + row.missed_frames, 0),
        extra_vbi_boundaries: rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0),
      },
      screenshot_sequence: path.relative(rootDirectory, sheetPath),
      selected_frames: selectedFrames,
      raw_trace: path.relative(rootDirectory,
        path.join(buildDirectory, "lower-playfield-atr-hard.csv")),
      passed: true,
    }, null, 2)}\n`);
  }
  if (smokeFrames !== null) {
    console.log(`Observer smoke completed: ${smokeFrames} gameplay frames`);
    return;
  }
  if (capitalPlayerCollisionOnly) {
    const geometryEvidence = [];
    for (const session of sessionsToRun) {
      const rows = allRows.filter((row) => row.session === session.id);
      invariant(rows.length === session.frames,
        `${session.id} returned ${rows.length}/${session.frames} gameplay frames`);
      const compositorPath = path.join(buildDirectory,
        `${session.id}-broadside-compositor.jsonl`);
      const compositor = fs.readFileSync(compositorPath, "utf8").trim().split(/\n/)
        .filter(Boolean).map((line) => JSON.parse(line));
      const decisionName = session.expectedHit ? "player_aabb_hit" : "player_aabb_miss";
      let selected;
      let slot;
      let physicalEvent;
      let decision;
      for (const row of rows) {
        for (const index of [0, 1, 2]) {
          if (row[`broad${index}_owner`] !== session.contactOwner) continue;
          const candidateDecision = compositor.find((event) => event.frame === row.frame &&
            event.slot === index && event.event === decisionName);
          const candidatePhysical = compositor.find((event) => event.frame === row.frame &&
            event.slot === index && event.event === "erase_begin" &&
            event.player_physical?.valid === 1 &&
            event.slots.find((item) => item.slot === index)?.physical?.valid === 1);
          if (!candidateDecision || !candidatePhysical) continue;
          const candidateGeometry = nativeCapitalPlayerAabb(row, index, candidatePhysical);
          const horizontalGap = candidateGeometry.hit ? 0 :
            Math.max(candidateGeometry.player.left - candidateGeometry.bolt.sweep_right,
              candidateGeometry.bolt.sweep_left - candidateGeometry.player.right, 0);
          const verticalGap = candidateGeometry.hit ? 0 :
            Math.max(candidateGeometry.player.top - candidateGeometry.bolt.bottom,
              candidateGeometry.bolt.top - candidateGeometry.player.bottom, 0);
          const requestedPhysicalGeometry = session.contactMode === "top"
            ? candidateGeometry.bolt.bottom === candidateGeometry.player.top
            : session.contactMode === "middle"
              ? candidateGeometry.bolt.top === candidateGeometry.player.top + 4
              : session.contactMode === "bottom"
                ? candidateGeometry.bolt.top === candidateGeometry.player.bottom
                : candidateGeometry.bolt.bottom + 1 === candidateGeometry.player.top;
          if (candidateGeometry.hit !== session.expectedHit ||
              !requestedPhysicalGeometry ||
              (!session.expectedHit && (horizontalGap !== 0 || verticalGap !== 1))) continue;
          if (session.expectedHit && (row.capital_player_damage_calls === 0 ||
              row.player_health < 2 ||
              row.player_health_after !== row.player_health - 2 ||
              row.player_damage_cooldown_after !== 25 ||
              row[`broad${index}_state`] !== 3 ||
              (row[`broad${index}_collision`] & 1) === 0)) continue;
          if (!session.expectedHit && row.capital_player_damage_calls !== 0) continue;
          selected = row;
          slot = index;
          physicalEvent = candidatePhysical;
          decision = candidateDecision;
          break;
        }
        if (selected) break;
      }
      invariant(selected !== undefined,
        `${session.id} did not produce the requested physical ${session.contactMode} ` +
        `${session.expectedHit ? "hit" : "one-scanline miss"}`);
      const selectedIndex = rows.indexOf(selected);
      const before = rows[Math.max(0, selectedIndex - 1)];
      const after = rows[Math.min(rows.length - 1, selectedIndex + 1)];
      const geometry = nativeCapitalPlayerAabb(selected, slot, physicalEvent);
      invariant(geometry.hit === session.expectedHit,
        `${session.id} disagrees with the independent gameplay AABBs`);
      if (session.expectedHit) {
        invariant(capitalDamageOutcomeHeld(selected, after),
        `${session.id} bypassed the canonical HULL/cooldown lifecycle`);
      }
      const maximumWall = Math.max(...rows.map((row) => row.wall_cycles));
      const missed = rows.reduce((sum, row) => sum + row.missed_frames, 0);
      const extraVbi = rows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0);
      const overruns = rows.filter((row) => row.wall_cycles > SHIELD_BOOSTER_HARD_GATE_CYCLES);
      const rasterTransientViolations = rows.filter((row) =>
        row.broad_screen_orphan_cells !== 0 || row.broad_screen_missing_cells !== 0 ||
        [0, 1, 2].some((index) => row[`broad_pmg_orphan_rows${index}`] !== 0 ||
          row[`broad_pmg_missing_rows${index}`] !== 0));
      invariant(missed === 0 && extraVbi === 0 && overruns.length === 0,
        `${session.id} exceeded the physical PAL gate`);
      invariant(rasterTransientViolations.length === 0,
        `${session.id} produced an orphan/missing ANTIC or PMG transient`);
      invariant(compositor.every((event) => event.orphan_codes === 0),
        `${session.id} left an orphan BROADSIDE glyph`);
      const invalidTransientBacking = compositor.filter((event) => event.slots.some((item) =>
        item.backing.some((byte, index) => {
          if ((byte & 0x7f) !== 126 && (byte & 0x7f) !== 127) return false;
          const address = item.footprint_address[index];
          return !event.slots.some((lower) => lower.slot < item.slot &&
            lower.state === 2 && lower.footprint_address.includes(address));
        })));
      invariant(invalidTransientBacking.length === 0,
        `${session.id} retained a bolt glyph outside a valid overlapping-slot stack`);
      invariant(decision !== undefined,
        `${session.id} is missing its executed swept-AABB decision event`);
      const basename = `${session.id}-frame`;
      const screenshots = fs.readdirSync(buildDirectory)
        .filter((name) => name.startsWith(`${basename}-`) && name.endsWith(".png"))
        .sort().map((name) => path.join(buildDirectory, name));
      invariant(screenshots.length === 32,
        `${session.id} did not retain its 32-frame native raster window`);
      const sheetPath = path.join(buildDirectory, `${session.id}-sequence.png`);
      writeScreenshotContact(screenshots, sheetPath, 8);
      const captureStartEvent = compositor.find((event) =>
        event.event === "screenshot_capture_begin");
      /* A screenshot taken on entry to gameplay frame F is the completed
       * raster produced by frame F-1.  Therefore a collision decision in S
       * belongs to the screenshot captured on entry to S+1. */
      const selectedScreenshotIndices = [before, selected, after]
        .map((row) => row.frame + 1 - captureStartEvent?.frame);
      invariant(captureStartEvent !== undefined && selectedScreenshotIndices.every((index) =>
        index >= 0 && index < screenshots.length),
      `${session.id} cannot map before/contact/after rows to native screenshots`);
      const hitboxSheetPath = path.join(buildDirectory, `${session.id}-hitboxes.png`);
      const physicalGeometryForRow = (row) => {
        const event = compositor.find((candidate) => candidate.frame === row.frame &&
          candidate.slot === slot && candidate.event === "erase_begin" &&
          candidate.player_physical?.valid === 1 &&
          candidate.slots.find((item) => item.slot === slot)?.physical?.valid === 1);
        return event ? nativeCapitalPlayerAabb(row, slot, event) : null;
      };
      const overlayGeometries = [before, selected, after].map(physicalGeometryForRow);
      invariant(overlayGeometries[1] !== null &&
        JSON.stringify(overlayGeometries[1].player) === JSON.stringify(geometry.player) &&
        JSON.stringify(overlayGeometries[1].bolt) === JSON.stringify(geometry.bolt),
      `${session.id} overlay differs from PMG/LMS/screen/glyph oracle bounds`);
      const hitboxScreenshot = writeHitboxContact(
        selectedScreenshotIndices.map((index) => screenshots[index]),
        overlayGeometries,
        hitboxSheetPath,
      );
      const compactFrame = (row) => ({
        frame: row.frame,
        player: {
          x: row.player_x_after, y: row.player_y_after,
          hull_before: row.player_health, hull_after: row.player_health_after,
          life: row.player_lives_after, cooldown: row.player_damage_cooldown_after,
        },
        projectile: {
          slot, owner: row[`broad${slot}_owner`], state: row[`broad${slot}_state`],
          logical_x: row[`broad${slot}_x`], logical_y: row[`broad${slot}_y`],
          raster_x: row[`broad${slot}_raster_x`],
          physical_row_pointer: row[`broad${slot}_pointer`],
          collision_or_backing: row[`broad${slot}_collision`],
        },
      });
      geometryEvidence.push({
        session: session.id,
        artifact: session.medium,
        difficulty: session.difficulty === 1 ? "MEDIUM" : "HARD",
        owner: session.contactOwner === 0 ? "Allied" : "Hostile",
        contact: session.contactMode,
        expected_hit: session.expectedHit,
        collision_decision: {
          branch: decisionName,
          pc: session.expectedHit ? collisionLabels.get("capital_player_collision_hit") :
            collisionLabels.get("capital_player_collision_miss"),
          clock: decision.clock,
        },
        raster_geometry: geometry,
        physical_oracle: {
          player: physicalEvent.player_physical,
          bolt: physicalEvent.slots.find((item) => item.slot === slot).physical,
        },
        frames: { before: compactFrame(before), contact: compactFrame(selected), after: compactFrame(after) },
        timing: {
          maximum_wall_cycles: maximumWall,
          gate_headroom: SHIELD_BOOSTER_HARD_GATE_CYCLES - maximumWall,
          missed_frames: missed,
          extra_vbi_boundaries: extraVbi,
          physical_overruns: overruns.length,
        },
        orphan_glyphs: 0,
        orphan_pmg_scanlines: 0,
        missing_pmg_scanlines: 0,
        transient_backing_glyphs: 0,
        screenshot_sequence: path.relative(rootDirectory, sheetPath),
        hitbox_screenshot_sequence: hitboxScreenshot,
        raw_trace: path.relative(rootDirectory,
          path.join(buildDirectory, `${session.id}.csv`)),
        compositor_trace: path.relative(rootDirectory, compositorPath),
      });
    }
    const report = {
      schema_version: 2,
      generated_by: "scripts/runtime-wall-trace.mjs --capital-player-collision-only",
      artifacts: runtimeArtifacts,
      geometry: {
        player: { width_hpos: 16, height_scanlines: 15, inclusive: true,
          source: "P0/P3 bytes + HPOSP0/HPOSP3 + SIZEP0/SIZEP3 + DMA-to-capture mapping",
          transparent_sprite_pixels_are_solid_for_gameplay: true },
        bolt: { width_hpos: 8, height_scanlines: 6, inclusive: true,
          source: "cached physical row pointer + displayed LMS + screen RAM + glyph rows 1..6",
          raster_x_alignment: "two adjacent ANTIC 4 cells" },
      },
      checkpoint_counterexample: {
        artifact: "build/runtime-wall-trace/capital-player-atr-1-allied-top-hitboxes.png",
        player_logical_y: 110,
        player_pmg_dma_rows: [110, 124],
        player_final_raster: [102, 116],
        bolt_logical_y: 108,
        bolt_physical_pointer: 0x8410,
        bolt_glyph_rows: [1, 6],
        bolt_final_raster: [113, 118],
        actual_overlap: [113, 116],
        conclusion: "the former top label was a four-scanline lower-PlayerFighter contact",
      },
      sessions: geometryEvidence,
      passed: true,
    };
    const reportBytes = `${JSON.stringify(report, null, 2)}\n`;
    fs.writeFileSync(path.join(buildDirectory, "capital-player-collision-report.json"), reportBytes);
    const durableReport = {
      ...report,
      durable_evidence: true,
      source_report_sha256: sha256(reportBytes),
      provenance: "independent physical oracle; not a byte copy of the build report",
    };
    fs.writeFileSync(path.join(rootDirectory, "docs", "capital-player-collision-trace.json"),
      `${JSON.stringify(durableReport, null, 2)}\n`);
    console.log(`Capital/player geometry: ${geometryEvidence.length} native sessions passed`);
    return;
  }
  assertPublishedAtrUntouched("replays");
  if (onlySession !== undefined) {
    console.log(`Focused trace completed: ${onlySession}`);
    return;
  }

  const baselineRows = allRows.filter((row) => row.trace_kind === "baseline-9040");
  const targetedRows = allRows.filter((row) => row.trace_kind === "targeted-heavy-coincidence");
  const cadenceRows = allRows.filter((row) => row.trace_kind === "parallax-cadence");
  const fighterFlashRows = allRows.filter((row) => row.trace_kind === "fighter-flash-coverage");
  const debrisEffectsRows = allRows.filter((row) => row.trace_kind === "debris-effects-coverage");
  const weaponPickupRows = allRows.filter((row) => row.trace_kind === "weapon-pickup-coverage");
  // The session added for the Spread Shot coverage (see weaponPickupSpreadSessions).
  // It is deliberately NOT part of weaponPickupRows: every clause that reads
  // that set keeps exactly the rows it read before this change.
  const weaponPickupSpreadRows = allRows.filter((row) =>
    row.trace_kind === "weapon-pickup-spread-coverage");
  const directorCompletionRows = allRows.filter((row) =>
    row.trace_kind === "director-level-complete");
  const memoryIntegrityRows = allRows.filter((row) => row.trace_kind === "memory-integrity-160s");
  const engineRows = allRows.filter((row) => row.trace_kind === "engine-first-150");
  const engineRestartRows = allRows.filter((row) =>
    row.trace_kind === "engine-restart-after-game-over");
  invariant(baselineRows.length === 9_040,
    `Baseline trace measured ${baselineRows.length}/9040 frames`);
  invariant(targetedRows.length === 920,
    `Targeted trace measured ${targetedRows.length}/920 frames`);
  const expectedCadenceFrames = cadenceSessions.reduce((sum, session) => sum + session.frames, 0);
  invariant(cadenceRows.length === expectedCadenceFrames,
    `Parallax trace measured ${cadenceRows.length}/${expectedCadenceFrames} frames`);
  invariant(fighterFlashRows.length === 1_600,
    `Fighter-flash trace measured ${fighterFlashRows.length}/1600 frames`);
  // M5b-S4b.4 (owner decision W1): level 1 now reaches its boss inside these
  // replays, and parseCsv sets the boss-entry frame aside (a transition, M5b-S3
  // correction 10) - it is emitted, never measured. measuredFrames counts it so.
  const expectedDebrisEffectsFrames = measuredFrames(debrisEffectsSessions);
  invariant(debrisEffectsRows.length === expectedDebrisEffectsFrames,
    `Debris-effects trace measured ${debrisEffectsRows.length}/${expectedDebrisEffectsFrames} frames`);
  const expectedWeaponPickupFrames = measuredFrames(weaponPickupSessions);
  invariant(weaponPickupRows.length === expectedWeaponPickupFrames,
    `Weapon-pickup trace measured ${weaponPickupRows.length}/${expectedWeaponPickupFrames} frames`);
  // M5a-S2: these replays end at the level-end summary inside their budget
  // (levelSummaryClauses asserts each reached it); the rows are what they flew.
  const expectedDirectorCompletionFrames = directorCompletionSessions
    .reduce((sum, session) => sum + session.frames, 0);
  invariant(directorCompletionSessions.every((session) =>
    session.levelSummaryEvidence?.level_end_summary !== undefined) &&
    directorCompletionRows.length <= expectedDirectorCompletionFrames,
  `Director completion trace measured ${directorCompletionRows.length} frames and ` +
    `${directorCompletionSessions.filter((session) =>
      session.levelSummaryEvidence?.level_end_summary !== undefined).length}/3 level-end summaries`);
  const directorCompletionEvidence = directorCompletionSessions.map((session) => {
    const rows = directorCompletionRows.filter((row) => row.session === session.id);
    /* Owner decision 9, 2026-09-28 (plans/director-4.6.md §11 item 9;
     * alternative 1 of docs/diagnostics/boss-handoff-clause-2026-09-28.md).
     * This clause used to anchor on the LAST `director_try_event` of the replay
     * -- bit 22, which was the retired phase machine's explicit BOSS_HANDOFF
     * event -- and require DRAIN on the very next frame. Roadmap 4.6 step 2
     * RETIRED that machine. The level now ends inside
     * `director_c_world_row_tick`: the row clock runs past the last sector's
     * authored length, `advance_sector()` finds no next sector, raises
     * FLAG_COMPLETE and returns WITHOUT arming a wave, so nothing raises bit 22
     * on the completing frame on any difficulty (MEASURED: the old delta was
     * 156/365/321 on the step-2 level data and 899/352/381 on the re-authored
     * one, against the 1 the clause required -- the diagnostics file has the
     * table). The gate changed because the game's behaviour changed, so the
     * clause is re-pointed at the mechanism that ends a level now, and keeps
     * every relation it owned:
     *   1. the LAST SECTOR's row clock ends the level -- the last
     *      `director_world_row_tick` PC hit (bit 20) before the final DRAIN
     *      sits on the frame before it, and the Director is in its last sector
     *      there and never leaves it (`director_phase` samples $80F6, which
     *      step 2 reinterprets as `STATE_SECTOR`, the sector index);
     *   2. DRAIN follows that tick on the very next frame and happens EXACTLY
     *      ONCE after it -- which is also what separates the level's end from
     *      the capital sector's own DRAIN/COMPLETE pair earlier in every one of
     *      these replays: that one lasts 70/62/56 frames, this one is the
     *      single forced frame of `sector_c_force_final_drain`;
     *   3. COMPLETE follows DRAIN on the next frame;
     *   4. COMPLETE is terminal (asserted below, unchanged).
     * No runtime byte changed for this, and nothing the clause caught is
     * dropped: a level that ended for any other reason, ended more than once,
     * or re-opened afterwards still fails it. */
    /* RE-POINTED M5b-S3 (docs/plans/m5-loading-boss.md §5.2, §5.6; class (a),
     * the scenario the game now plays). Level 1's last sector is the BOSS: the
     * level no longer ends on the last sector's row clock with a forced DRAIN
     * and a terminal COMPLETE - nothing raises FLAG_COMPLETE any more - it ends
     * at the boss's death, through the chain, on the level-end summary. Every
     * relation the clause owned is kept on the mechanism that ends a level now:
     *   1. the row clock ENTERS the last sector (director_phase, $80F6) and the
     *      Director never leaves it again;
     *   2. the entry waits for the drain: it happens in that sector, from a
     *      fighter OPEN frame, exactly once (the entry row is the session's
     *      boss-entry milestone, parseCsv);
     *   3. the boss runs its phases in order and never backwards: guns, core,
     *      chain, hold - the first boss frame follows the entry directly;
     *      RE-POINTED M5b-S4a-i (docs/plans/m5-loading-boss.md §5.13.7; class
     *      (a), the engine the game now runs): the layered engine has no core
     *      phase - the core is a module behind its cover group - so the states
     *      are fight (1), chain (3), hold (4), done (5): fight, then chain at
     *      the last weapon's death (boss_defeated_frame), then hold; and no
     *      boss row may show any other state (S3's retired 2 included);
     *   4. the end is terminal: no DRAIN or COMPLETE, and no row outside the
     *      boss, once the boss is in; the summary follows the hold (asserted
     *      by levelSummaryClauses, which these sessions reach).
     * The budget grew for the fight (frames above), not the clause. */
    const lastSector = Math.max(...rows.map((row) => row.director_phase));
    const sectorEntered = rows.find((row) => row.director_phase === lastSector);
    const entry = session.bossEntry;
    const bossRows = rows.filter((row) => row.boss_state > 0);
    const firstOf = (state) => bossRows.find((row) => row.boss_state === state);
    const engagedRow = firstOf(1);
    const chainRow = session.bossDefeat ?? firstOf(3);
    const holdRow = firstOf(4);
    // The accepted checked death engine replaces the inline CHAIN/HOLD
    // loop. Its three real PC observations and the summary date its order.
    const deathEngine = session.bossTransitions?.find((r) => r.stage === "engine");
    const deathHandoff = session.bossTransitions?.find((r) => r.stage === "handoff");
    const summaryEnd = session.levelSummaryEvidence?.level_end_summary;
    const diskDeath = chainRow?.source === "checked-death-handoff";
    const completionOrdered = diskDeath
      ? deathEngine !== undefined && deathHandoff !== undefined && summaryEnd !== undefined &&
        chainRow.host_frame <= deathEngine.host_frame &&
        deathEngine.host_frame < deathHandoff.host_frame && deathHandoff.host_frame <= summaryEnd.entry &&
        chainRow.frame === rows.at(-1).frame + 1
      : chainRow !== undefined && holdRow !== undefined && chainRow.frame < holdRow.frame;
    const statesSeen = [...new Set(bossRows.map((row) => row.boss_state))].sort((a, b) => a - b);
    const beforeEntry = entry === undefined ? undefined
      : rows.findLast((row) => row.frame < entry.frame);
    const monotonic = bossRows.every((row, index) =>
      index === 0 || row.boss_state >= bossRows[index - 1].boss_state);
    invariant(sectorEntered !== undefined && entry !== undefined &&
      rows.every((row) => row.frame < sectorEntered.frame || row.director_phase === lastSector) &&
      entry.frame > sectorEntered.frame && beforeEntry?.sector_state === 7 &&
      beforeEntry.director_phase === lastSector &&
      engagedRow !== undefined && engagedRow.frame === entry.frame + 1 &&
      chainRow !== undefined && completionOrdered &&
      engagedRow.frame < chainRow.frame && monotonic &&
      statesSeen.every((state) => [1, 3, 4, 5].includes(state)) &&
      rows.every((row) => row.frame < engagedRow.frame || row.boss_state > 0) &&
      rows.every((row) => row.frame < sectorEntered.frame ||
        (row.sector_state !== 5 && row.sector_state !== 6)),
    `${session.id} did not execute LAST-SECTOR ROW CLOCK -> DRAINED BOSS ENTRY -> FIGHT -> ` +
      `CHAIN -> HOLD (entered ${sectorEntered?.frame}, entry ${entry?.frame}, ` +
      `engaged ${engagedRow?.frame}, chain ${chainRow?.frame}, hold ${holdRow?.frame}, ` +
      `states ${statesSeen.join("/")})`);
    const broadsideRows = rows.filter((row) => row.broadside > 0);
    invariant(broadsideRows.length > 0,
      `${session.id} did not observe a natural BROADSIDE projectile`);
    return {
      session: session.id,
      difficulty: session.difficulty,
      // feat/boss-r1-tuning: the bot that played the boss sector (the fight
      // length's proxy, owner decision 2026-10-10).
      boss_policy: session.policy,
      // feat/boss-r1-tuning (owner decision 2026-10-10, variant B): the boss
      // sector's escort - the fight's frames with a Light live and the most
      // live at once (the runtime admits one, decision 5a).
      ...(() => {
        const fightRows = rows.filter((row) => row.boss_state > 0 && row.boss_entry !== 1);
        const liveOf = (row) => Array.from({ length: LIGHT_TRACE_SLOTS }, (_, k) => row[`light_state${k}`])
          .filter((state) => LIGHT_LIVE_STATES.has(state)).length;
        return {
          boss_light_frames: fightRows.filter((row) => liveOf(row) > 0).length,
          boss_max_live_lights: fightRows.reduce((most, row) => Math.max(most, liveOf(row)), 0),
        };
      })(),
      boss_sector: lastSector,
      boss_sector_entered_frame: sectorEntered.frame,
      boss_entry_frame: entry.frame,
      boss_entry_host_frames: entry.host_frames,
      boss_engaged_frame: engagedRow.frame,
      boss_defeated_frame: chainRow.frame,
      boss_hold_frame: holdRow?.frame ?? null,
      ...(diskDeath ? {boss_death_transition: {defeat_host: chainRow.host_frame,
        engine_host: deathEngine.host_frame, handoff_host: deathHandoff.host_frame,
        summary_host: summaryEnd.entry, summary_accept_host: summaryEnd.accept}} : {}),
      boss_fight_frames: chainRow.active_gameplay_frame - engagedRow.active_gameplay_frame,
      boss_phases_monotonic: monotonic,
      boss_states_seen: statesSeen,
      /* Published per session so the test asserts the RELATIONS, not frame
       * numbers that move with every replay. The level-end fields of the
       * row-clock ending (level_end_row_tick_frame, drain_frame,
       * level_complete_frame, terminal_complete) retired with that ending. */
      boss_terminal_through_frame: rows.at(-1).frame,
      last_measured_frame: rows.at(-1).frame,
      /* The discriminator's own record: the replay is held above GAME OVER, and
       * the fighter still dies and respawns this many times on the way. */
      player_lives_held_at: session.holdPlayerLives,
      deaths_survived: rows.filter((row, index) =>
        index !== 0 && row.player_lifecycle === 1 &&
        rows[index - 1].player_lifecycle !== 1).length,
      natural_broadside_first_frame: broadsideRows[0].frame,
      natural_broadside_last_frame: broadsideRows.at(-1).frame,
      natural_broadside_frames: broadsideRows.length,
      maximum_broadside_projectiles: Math.max(...broadsideRows.map((row) => row.broadside)),
    };
  });
  const hardDirectorCompletion = directorCompletionEvidence.find(({ difficulty }) =>
    difficulty === 2);
  invariant(memoryIntegrityRows.length === measuredFrames(memoryIntegritySessions),
    `Memory-integrity traces measured ${memoryIntegrityRows.length}/` +
    `${measuredFrames(memoryIntegritySessions)} frames`);
  invariant(engineRows.length === engineDiagnosticSessions.length * 150,
    `Engine startup traces measured ${engineRows.length}/${engineDiagnosticSessions.length * 150} frames`);
  invariant(engineRestartRows.length === engineRestartSessions.length * 3_200,
    `Engine restart traces measured ${engineRestartRows.length}/` +
    `${engineRestartSessions.length * 3_200} frames`);
  for (const session of memoryIntegritySessions) {
    // M5b-S4b.4 (W1): every one of the 4,000 frames runs; a boss entry is
    // emitted and set aside as a transition (measuredFrames).
    invariant(memoryIntegrityRows.filter((row) => row.session === session.id).length ===
      measuredFrames([session]),
      `${session.medium}/${session.policy} integrity segment did not execute 80 seconds`);
  }
  const engineSessionEvidence = engineDiagnosticSessions.map((session) => {
    const rows = engineRows.filter((row) => row.session === session.id);
    const screenshotPaths = Array.from({ length: 150 }, (_, frame) =>
      path.join(buildDirectory, `${session.id}-${String(frame).padStart(3, "0")}.png`));
    invariant(screenshotPaths.every((screenshotPath) => fs.existsSync(screenshotPath)),
      `${session.id} did not save all 150 consecutive Atari800 screenshots`);
    invariant(rows.length === 150, `${session.id} did not execute 150 gameplay frames`);
    invariant(rows[0].engine_phase === 0 && rows[0].engine_timer === 7,
      `${session.id} did not start from deterministic engine phase 0/timer 8`);
    invariant(rows.every((row) => row.engine_phase === 0 || row.engine_phase === 1),
      `${session.id} observed an engine phase outside 0..1`);
    const transitions = [];
    for (let index = 1; index < rows.length; index += 1) {
      const previous = rows[index - 1];
      const row = rows[index];
      if (row.engine_phase !== previous.engine_phase) {
        invariant(previous.engine_timer === 1 && row.engine_timer === 8 &&
          row.engine_phase === (previous.engine_phase ^ 1) && row.engine_copy_calls === 1,
        `${session.id} phase transition at frame ${row.frame} was not one atomic 8-frame toggle`);
        transitions.push(row.frame);
      } else {
        invariant(row.engine_copy_calls === 0,
          `${session.id} copied engine glyphs without a phase transition at frame ${row.frame}`);
      }
    }
    invariant(transitions.length >= 18 && transitions.every((frame, index) =>
      index === 0 || frame - transitions[index - 1] === 8),
    `${session.id} did not preserve the exact 8+8 PAL engine cadence`);
    /* REPAIRED 2026-10-01 (trace-clause-repairs): class (b), an OBSERVER
     * error, not the (a) the 2026-09-21 measurement recorded. `gameplay_dli`
     * selects byte three of the active A2 list on every gameplay frame, but the
     * observer only counted the selection while the measured main-loop window
     * was open (`dftrace_active`): on a light frame the main loop is already
     * waiting when the first DLI fires, so every `engine-first-150` session
     * observed it 0 times in 150 frames. The trace now also records the
     * selection in the wait after the end hook
     * (`engine_playfield_select_idle_*`, additive header fields), and a frame's
     * selection is whichever window saw it (scripts/trace-clause-observers.mjs).
     * The assertion is unchanged: exactly one selection per observed frame, at
     * $7F00 + active_lo + 3, and at least one observed frame. */
    const { selectedRows, held: firstDliHeld } = firstDliSelectsByteThree(rows);
    recordClauseFailure(session.id, firstDliHeld,
      `${session.id} first DLI did not select byte three of the active A2 list`);
    return {
      id: session.id,
      medium: session.medium,
      cold_ram_fill: session.coldFill,
      difficulty: session.difficulty,
      start_mode: session.frontendDelay === 0 ? "immediate" : "delayed-menu",
      measured_frames: rows.length,
      playfield_select_observations: selectedRows.length,
      first_transition_frame: transitions[0],
      transition_frames: transitions,
      phase_values: [...new Set(rows.map((row) => row.engine_phase))].sort(),
      charset_hashes: [...new Set(rows.map((row) => row.engine_charset_hash))],
      a2_heads: [...new Set(rows.map((row) => row.engine_a2_head))].sort((a, b) => a - b),
      first_recycled_base_write: rows.find((row) =>
        row.engine_first_recycled_write_pc !== 0) ? {
          frame: rows.find((row) => row.engine_first_recycled_write_pc !== 0).frame,
          pc: rows.find((row) => row.engine_first_recycled_write_pc !== 0)
            .engine_first_recycled_write_pc,
          address: rows.find((row) => row.engine_first_recycled_write_pc !== 0)
            .engine_first_recycled_write_address,
        } : null,
      screenshots: 150,
      screenshot_sequence_sha256: sha256(Buffer.concat(screenshotPaths.map((screenshotPath) =>
        fs.readFileSync(screenshotPath)))),
    };
  });
  const engineRestartEvidence = engineRestartSessions.map((session) => {
    const rows = engineRestartRows.filter((row) => row.session === session.id);
    const restartedRows = rows.filter((row) => row.gameplay_generation === 2).slice(0, 150);
    const screenshotPaths = Array.from({ length: 150 }, (_, frame) =>
      path.join(buildDirectory, `${session.id}-${String(frame).padStart(3, "0")}.png`));
    invariant(new Set(rows.map((row) => row.gameplay_generation)).has(2),
      `${session.id} did not reach a second game after GAME OVER`);
    invariant(restartedRows.length === 150,
      `${session.id} did not execute 150 frames of the restarted game`);
    invariant(restartedRows[0].engine_phase === 0 && restartedRows[0].engine_timer === 7,
      `${session.id} restarted game did not initialise engine phase 0/timer 8`);
    invariant(screenshotPaths.every((screenshotPath) => fs.existsSync(screenshotPath)),
      `${session.id} did not save 150 restarted-game screenshots`);
    const transitions = [];
    for (let index = 1; index < restartedRows.length; ++index) {
      const previous = restartedRows[index - 1];
      const row = restartedRows[index];
      if (row.engine_phase !== previous.engine_phase) {
        invariant(previous.engine_timer === 1 && row.engine_timer === 8 &&
          row.engine_phase === (previous.engine_phase ^ 1) && row.engine_copy_calls === 1,
        `${session.id} restarted cadence was not an atomic 8-frame toggle`);
        transitions.push(index);
      }
    }
    invariant(transitions.length >= 18 && transitions.every((frame, index) =>
      index === 0 || frame - transitions[index - 1] === 8),
    `${session.id} restarted game did not preserve 8+8 cadence`);
    return {
      id: session.id,
      medium: session.medium,
      cold_ram_fill: session.coldFill,
      gameplay_generations: [...new Set(rows.map((row) => row.gameplay_generation))],
      first_restarted_row: rows.findIndex((row) => row.gameplay_generation === 2),
      restarted_frames_checked: restartedRows.length,
      restarted_first_phase: restartedRows[0].engine_phase,
      restarted_first_timer: restartedRows[0].engine_timer,
      transition_frames: transitions,
      screenshots: screenshotPaths.length,
      screenshot_sequence_sha256: sha256(Buffer.concat(screenshotPaths.map((screenshotPath) =>
        fs.readFileSync(screenshotPath)))),
    };
  });
  const engineContactSession = "engine-atr-a5-0-immediate";
  const engineScreenshotPath = (frame) => path.join(buildDirectory,
    `${engineContactSession}-${String(frame).padStart(3, "0")}.png`);
  const engineFirstContact = writeScreenshotContact(
    Array.from({ length: 32 }, (_, frame) => engineScreenshotPath(frame)),
    path.join(buildDirectory, "capital-engines-first-32-contact.png"), 8);
  const engineCycleContact = writeScreenshotContact(
    Array.from({ length: 32 }, (_, index) => engineScreenshotPath(23 + index)),
    path.join(buildDirectory, "capital-engines-two-cycles-contact.png"), 8);
  const engineCompactTracePath = path.join(buildDirectory, "capital-engines-first-150.csv");
  const engineCompactRows = engineRows.filter((row) => row.session === engineContactSession);
  fs.writeFileSync(engineCompactTracePath, [
    "frame,gameState,sectorPhase,worldRowAdvanced,vscroll,a2Head,logicalHullRow,enginePhase,phaseCounter,screenRow0,displayedRow0,activeRow0,alliedCells,enemyCells,firstWritePC,firstWriteAddress,firstWriteOld,firstWriteNew",
    ...engineCompactRows.map((row) => [
      row.frame, 6, row.sector_state, (row.events & 1) !== 0 ? 1 : 0,
      row.engine_vscroll, row.engine_a2_head, row.corridor_phase,
      row.engine_phase, row.engine_timer, row.engine_row0_address,
      row.engine_displayed_row0_address, row.engine_active_row0_address,
      row.engine_allied_cells, row.engine_enemy_cells, row.engine_first_write_pc,
      row.engine_first_write_address, row.engine_first_write_old, row.engine_first_write_new,
    ].join(",")),
  ].join("\n") + "\n");
  const engineRuntimeEvidence = {
    source_session: engineContactSession,
    first_32_contact: engineFirstContact,
    two_cycles_contact: engineCycleContact,
    compact_trace: {
      path: path.relative(rootDirectory, engineCompactTracePath),
      rows: engineCompactRows.length,
      bytes: fs.statSync(engineCompactTracePath).size,
      sha256: sha256(fs.readFileSync(engineCompactTracePath)),
    },
  };
  invariant(allRows.every((row) => row.dma_ctl === 0x3e),
    "Trace observed gameplay DMACTL other than $3E");
  invariant(allRows.every((row) => row.nmi_en === 0x80),
    "Trace observed gameplay NMIEN other than DLI-on $80");
  invariant(allRows.every((row) => row.sound_enabled === 1 && row.music_active === 1),
    "Trace observed gameplay sound or music disabled");
  invariant(allRows.some((row) => row.dli_nmis > 0), "Trace observed no DLI NMI");

  const heaviest = maximumRow(allRows, (row) => row.wall_cycles);
  const directorWorldRows = allRows.filter((row) => (row.events & (1 << 20)) !== 0);
  const directorRequestRows = allRows.filter((row) => (row.events & (1 << 21)) !== 0);
  const directorEventRows = allRows.filter((row) => (row.events & (1 << 22)) !== 0);
  invariant(directorWorldRows.length > 0 && directorRequestRows.length > 0 &&
    directorEventRows.length > 0, "Trace did not execute all observed Director paths");
  // The Director's heaviest work is measured and fits the timing budget
  // (42bb21a; fix/smoke-2026-10-07, owner decision of 2026-10-08: the SUBJECT
  // re-targeted from "the heaviest frame has a Director event" to "the heaviest
  // frame that has one", the gates unchanged - scripts/trace-clause-observers.mjs
  // heaviestDirectorFrame, docs/plans/smoke-2026-10-07.md §7). The covered set
  // is the one the clause always read: every measured legal replay (allRows).
  const directorFenceSamples = new Map();
  const directorFrameMargin = (row) => {
    if (!directorFenceSamples.has(row.session)) {
      const sessionRows = allRows.filter((candidate) => candidate.session === row.session);
      const { samples } = palTimingSamples(row.session, sessionRows);
      directorFenceSamples.set(row.session, new Map(sessionRows.map((candidate, index) =>
        [candidate, samples[index]])));
    }
    const sample = directorFenceSamples.get(row.session).get(row);
    return { margin: sample.fence_margin_cycles, overran: sample.overran };
  };
  const directorHeaviest = heaviestDirectorFrame(allRows, directorFrameMargin);
  invariant(directorHeaviest.held,
    `The Director's heaviest measured frame does not fit the timing budget: ${directorHeaviest.reason}` +
    (directorHeaviest.heaviest === null ? "" : ` (${directorHeaviest.heaviest.session} frame ` +
      `${directorHeaviest.heaviest.frame}, ${directorHeaviest.heaviest.wall_cycles} cycles)`));
  console.log(`Director's heaviest frame: ${directorHeaviest.heaviest.session} frame ` +
    `${directorHeaviest.heaviest.frame}, ${directorHeaviest.heaviest.wall_cycles} cycles, fence margin ` +
    `${directorHeaviest.margin ?? "none (capital path)"}, over ${directorHeaviest.directorFrames} Director frames`);
  // L1-L5 retain their original bounds. Attribute each fighter row to the
  // level accepted by the most recent checked START summary in that replay.
  // Compile the actual campaign sectors, including authored opening sectors.
  const campaign = loadCampaign();
  const startsBySession = new Map(sessionsToRun.map(({ id, levelStarts }) => [id, levelStarts]));
  const lightSectors = new Map();
  const lights = lightCoverage(allRows, (row) => {
    const start = startsBySession.get(row.session)
      .findLast(({ accept }) => accept <= row.start_host_frame);
    invariant(start !== undefined, `${row.session} frame ${row.frame} has no accepted level start`);
    if (!lightSectors.has(start.level)) {
      const entry = campaign.levels.find(({ id }) => id === start.level);
      invariant(entry !== undefined, `${row.session} loaded unknown campaign level ${start.level}`);
      const file = path.join(rootDirectory, "assets", "levels", entry.source);
      const source = applyCampaignLevel(loadLevelSource(file), entry, file, { campaign });
      const compiled = compileLevel(source, { file, hullAsset: defaultHullAsset() });
      lightSectors.set(start.level, compiled.sectors.map((sector) => ({
        subtype: sector.kindName === "space" ? sector.subtypeName : null,
        variantA: compiled.waves.slice(sector.waveFirst, sector.waveFirst + sector.waveCount)
          .some((wave) => wave.archetype === "raider" && wave.escort === "interceptor"),
      })));
    }
    const sector = lightSectors.get(start.level)[row.director_sector];
    invariant(sector !== undefined,
      `${row.session} frame ${row.frame} reported an invalid sector for level ${start.level}`);
    return sector;
  });
  invariant(lights.held, `The Lights' clause failed: ${lights.failures.join("; ")}`);
  console.log(`Lights' clause: ${Object.entries(lights.clauses).map(([id, clause]) =>
    `${id} subject ${clause.subject}, ${clause.frames ?? clause.violations}`).join("; ")}; ` +
    `at most ${lights.maximumLiveLights} live at once`);
  const baselineHeaviest = maximumRow(baselineRows, (row) => row.wall_cycles);
  const targetedHeaviest = maximumRow(targetedRows, (row) => row.wall_cycles);
  const targetedReferenceHeaviest = maximumRow(baselineRows.filter((row) =>
    row.session === "2-sweep-fire4"), (row) => row.wall_cycles);
  const cpuCycles = manifest.runtimeTiming.cpu_cycles_dma_off ??
    manifest.runtimeTiming.cpuDmaOff.heaviestMainLoopCycles;
  const estimatedAdditive = manifest.runtimeTiming.estimated_additive_cycles ??
    manifest.runtimeTiming.fullPalFrame.conservativeCycles;
  cpuReferenceByFrame = new Map((manifest.runtimeTiming.cpuReferenceFrames ?? []).map((frame) => [
    `${frame.session}:${frame.frame}`,
    frame,
  ]));
  const topTenBaseline = [...baselineRows]
    .sort((left, right) => right.wall_cycles - left.wall_cycles)
    .slice(0, 10)
    .map((row) => frameState(row, true));
  const topFiveAll = [...allRows]
    .sort((left, right) => right.wall_cycles - left.wall_cycles)
    .slice(0, 5)
    .map((row) => frameState(row));
  const deadlineOverruns = allRows.filter((row) => row.missed_frames > 0);
  const baselineDeadlineOverruns = baselineRows.filter((row) => row.missed_frames > 0);
  const targetedDeadlineOverruns = targetedRows.filter((row) => row.missed_frames > 0);
  const dliSequenceViolations = maxOf(allRows, (row) =>
    row.dli_sequence_violations);
  const maximumDlisPerHostFrame = maxOf(allRows, (row) =>
    row.maximum_dlis_per_host_frame);
  invariant(dliSequenceViolations === 0,
    `DLI phase/order violations observed: ${dliSequenceViolations}`);
  invariant(maximumDlisPerHostFrame <= 2,
    `More than two gameplay DLIs occurred in one host frame: ${maximumDlisPerHostFrame}`);
  // M5b-S3 (decision 9): three, and only inside the boss sector.
  const maximumBossDlisPerHostFrame = maxOf(allRows, (row) =>
    row.maximum_boss_dlis_per_host_frame ?? 0);
  const bossRows = allRows.filter((row) => row.boss_state > 0);
  invariant(bossRows.length === 0 ? maximumBossDlisPerHostFrame === 0
    : maximumBossDlisPerHostFrame === 3,
  `The boss sector's host frames saw at most ${maximumBossDlisPerHostFrame} DLIs; ` +
    `decision 9 is three (${bossRows.length} boss frames)`);
  const integrityCollections = memoryIntegrityRows.filter((row) =>
    (row.events & (1 << 19)) !== 0);
  invariant(integrityCollections.length >= 10,
    `Long integrity traces completed only ${integrityCollections.length}/10 weapon-booster cycles`);
  const integrityPauseRows = memoryIntegrityRows.filter((row) => row.pause_test_completed !== 0);
  invariant(integrityPauseRows.some((row) =>
    row.pause_timer_before === row.pause_timer_after &&
      row.pause_engine_timer_before === row.pause_engine_timer_after &&
      row.pause_engine_phase_before === row.pause_engine_phase_after &&
      row.pause_host_frames >= 25),
  "Integrity replay did not freeze Spread Shot and engine cadence across OPTION pause");
  const maximumBroadside = maxOf(allRows, (row) => row.broadside);
  const emptyEntityRows = allRows.filter((row) => row.entity_active === 0 &&
    row.pickup_state === 0 &&
    row.effect_active_count === 0 &&
    (row.events & ((1 << 7) | (1 << 13) | (1 << 17))) === 0);
  const activeEntityRows = allRows.filter((row) => (row.entity_active_mask & 1) !== 0 &&
    (row.events & (1 << 8)) === 0);
  const spawnRows = allRows.filter((row) => (row.events & (1 << 7)) !== 0);
  const contactRows = allRows.filter((row) => (row.events & (1 << 8)) !== 0);
  const despawnRows = allRows.filter((row) => (row.events & (1 << 9)) !== 0);
  const shotRows = allRows.filter((row) => (row.events & (1 << 12)) !== 0);
  const effectSpawnRows = allRows.filter((row) => (row.events & (1 << 13)) !== 0);
  const interceptorBreakupRows = allRows.filter((row) => (row.events & (1 << 17)) !== 0);
  const interceptorKillRows = allRows.filter((row) =>
    row.interceptor_breakup_request_slot0 + row.interceptor_breakup_request_slot1 > 0);
  const pickupQualifiedKillRows = weaponPickupRows.filter((row) =>
    (row.events & (1 << 18)) !== 0);
  // The deterministic pickup showcase proves capsule/render semantics, while
  // the longer integrity replays prove every booster mode and at least
  // three distinct collections. Admission ownership can legitimately move a
  // later collection beyond the showcase window, so lifecycle coverage is the
  // union of both real production traces.
  const pickupModeRows = [...weaponPickupRows, ...memoryIntegrityRows,
    ...weaponPickupSpreadRows];
  const pickupCollectRows = pickupModeRows.filter((row) =>
    (row.events & (1 << 19)) !== 0);
  const pickupPendingRows = weaponPickupRows.filter((row) => row.pickup_state === 1);
  const pickupActiveRows = weaponPickupRows.filter((row) => row.pickup_state === 2);
  // pickupHasEffectOverlay was deleted with the phased glyph-cell clause it
  // served (owner decision 2026-09-21, the class rule). It resolved whether a
  // transient effect legitimately overwrote one of the capsule's ring character
  // cells; the capsule owns no ring cell since f6eee5c, so there is nothing for
  // an effect to overlay and nothing on its PMG plane to repoint it at.
  const pickupRapidRows = pickupModeRows.filter((row) => row.pickup_booster_state === 3);
  const pickupSpreadRows = pickupModeRows.filter((row) => row.pickup_booster_state === 4);
  const pickupShieldRows = pickupModeRows.filter((row) => row.pickup_booster_state === 5);
  const pickupActiveTransitions = pickupActiveRows.flatMap((row) => {
    const previous = weaponPickupRows.find((candidate) => candidate.session === row.session &&
      candidate.frame === row.frame - 1 && candidate.pickup_state === 2);
    return previous === undefined ? [] : [{ previous, row }];
  });
  let pickupMaximumStationaryRun = 0;
  let pickupStationaryRun = 0;
  let pickupPreviousTransition = null;
  for (const { previous, row } of pickupActiveTransitions) {
    if (pickupPreviousTransition === null ||
      previous.session !== pickupPreviousTransition.session ||
      previous.frame !== pickupPreviousTransition.frame) pickupStationaryRun = 0;
    if (row.pickup_y === previous.pickup_y) pickupStationaryRun += 1;
    else pickupStationaryRun = 0;
    pickupMaximumStationaryRun = Math.max(pickupMaximumStationaryRun,
      pickupStationaryRun);
    pickupPreviousTransition = row;
  }
  const rapidProjectileRows = weaponPickupRows.filter((row) => row.rapid_projectiles > 0);
  /* MEASURED 2026-09-22, owner rule: class (b), WRONG SELECTION — corrected
   * here, not loosened, in exactly the shape the `activeCapsuleDuringBooster`
   * correction below already took. The predicate is unchanged; only the row set
   * it reads is. The owner decision that made a debris SHOT kill a qualified
   * kill moved the capsule cadence, and the difficulty-2 showcase replay no
   * longer collects a Spread capsule at all, so a clause that reads only that
   * replay can no longer see a Spread volley however correct the build is. It
   * now reads the same union the booster-mode coverage clause beside it already
   * reads, plus the session added for this coverage. It still fails if no
   * replay anywhere executes a three-projectile Spread volley. */
  const spreadVolleyRows = pickupModeRows.filter((row) =>
    row.pickup_booster_state === 4 && row.player_fighter_projectiles >= 3);
  const activeCapsuleThreeProjectileRows = weaponPickupRows.filter((row) =>
    row.pickup_state === 2 && row.player_fighter_projectiles >= 3);
  /* MEASURED 2026-09-21, owner rule step 1: class (b), WRONG SELECTION —
   * corrected here, not loosened. The predicate is unchanged; only the row set
   * it reads is. `src/main.s:9702` states the design the clause is covering:
   * "the non-rendered booster controller uses reserved slot-two fields, so one
   * capsule may be earned and collected while the previous mutually exclusive
   * booster runs". The overlap DOES occur in this run — 2,517 frames across 8
   * production replays (`director-complete-*` 506/527/248,
   * `debris-effects-2-sweep-fire4` 466, the two `capital-muzzle-ring` traces
   * 186 each, `raider-remnant-rapid` 191, `raider-remnant-spread` 207) — but
   * ZERO times in the `weapon-pickup` + `memory-integrity` union this clause
   * read, over all 1,515 of that union's ACTIVE frames. The coverage source
   * went stale, not the behaviour, so the clause now reads every production
   * replay in the run.
   *
   * Falsifiability, as the rule requires: the corrected clause still fails
   * when the behaviour is missing. The old union IS that negative control —
   * 1,515 ACTIVE frames with 0 overlap — and both counts are published in the
   * evidence, so a future run where the overlap disappears everywhere turns
   * the clause red rather than passing vacuously. */
  const pickupLifecycleUnionOverlapRows = pickupModeRows.filter((row) =>
    row.pickup_state === 2 && row.pickup_booster_state >= 3);
  const activeCapsuleDuringBoosterRows = allRows.filter((row) =>
    row.pickup_state === 2 && row.pickup_booster_state >= 3);
  // The projectile's screen code follows its 0..7 vertical phase and one of
  // four HPOS sub-cell variants. Every PlayerFighter code keeps D7 clear so selector 3
  // stays on the yellow COLPF2 bank; $0f is only one valid phase.
  const rapidProjectileVisibleRows = rapidProjectileRows.filter((row) =>
    (row.rapid_projectile_screen_code & 0x80) === 0 &&
      row.rapid_projectile_screen_code >= 11 &&
      row.rapid_projectile_screen_code < 47 &&
      row.rapid_projectile_address >= RING_SCREEN && row.rapid_projectile_address < RING_END);
  const rapidScreenshotRow = rapidProjectileVisibleRows.find((row) =>
    row.rapid_projectiles >= 3 && row.effect_active_count === 0);
  const spreadScreenshotRow = spreadVolleyRows.find((row) => row.effect_active_count === 0);
  const pickupScreenshotCandidates = pickupActiveRows.filter((row) =>
    row.entity_active_mask === 2 && row.pickup_plane_rows === 16 &&
      row.effect_active_count === 0);
  const pickupScreenshotRow = pickupScreenshotCandidates.find((row, index, rows) =>
    index > 0 && rows[index - 1].frame + 1 === row.frame);
  const capsuleTripleHeaviest = maximumRow(activeCapsuleThreeProjectileRows,
    (row) => row.wall_cycles);
  const pickupPendingRuns = [];
  let pickupPendingRun = [];
  for (const row of weaponPickupRows) {
    if (row.pickup_state === 1) pickupPendingRun.push(row);
    else if (pickupPendingRun.length > 0) {
      pickupPendingRuns.push(pickupPendingRun);
      pickupPendingRun = [];
    }
  }
  if (pickupPendingRun.length > 0) pickupPendingRuns.push(pickupPendingRun);
  const pickupPendingTransitions = pickupPendingRuns.map((run) => ({
    run,
    next: weaponPickupRows.find((row) => row.session === run.at(-1).session &&
      row.frame === run.at(-1).frame + 1),
  }));
  const pickupCompletedPendingRuns = pickupPendingTransitions.filter(({ next }) =>
    next?.pickup_state === 2);
  // Repointed off the dead ENTITY_RENDER_ID + 1 glyph base onto the booster mode
  // each collection actually grants, which is live: Rapid 3, Spread 4, Shield 5.
  // M6 LIFE does not advance or replace the ordinary weapon grant. Read its
  // actual slot type, not the booster that can continue through a LIFE pickup.
  const pickupGrants = pickupGrantRotation(pickupCollectRows);
  const pickupGrantedBoosterModes = pickupGrants.weapons.map((row) => row.pickup_booster_state);
  const rowsBySessionFrame = new Map(allRows.map((row) => [
    `${row.session}:${row.frame}`, row,
  ]));
  const pickupReleaseRows = weaponPickupRows.filter((row) => row.pickup_state !== 2 &&
    rowsBySessionFrame.get(`${row.session}:${row.frame - 1}`)?.pickup_state === 2);
  const pickupPhysicalAddressChanges = pickupActiveTransitions.filter(({ previous, row }) =>
    Array.from({ length: 6 }, (_, index) => row[`pickup_new_address${index}`] !==
      previous[`pickup_new_address${index}`]).some(Boolean)).length;
  // VS65-51 removed the full-screen enemy kill flash. Check both the kill
  // and its deferred frame, with player damage/death arbitration out of scope.
  const interceptorKillBackgroundSamples = interceptorKillRows.flatMap((row) => {
    const nextFrame = rowsBySessionFrame.get(`${row.session}:${row.frame + 1}`);
    return nextFrame && [row, nextFrame].every((frame) =>
      frame.player_fighter_explosion_timer === 0 && frame.player_damage_cooldown_after === 0)
      ? [[row, nextFrame]] : [];
  });
  const fullEffectRows = allRows.filter((row) =>
    row.effect_active_mask === 0x1f && row.effect_active_count === 5);
  const bottomDespawnRows = despawnRows.filter((row) =>
    (row.events & ((1 << 8) | (1 << 12))) === 0);
  invariant(emptyEntityRows.length > 0, "Trace did not observe the empty entity/effects path");
  invariant(activeEntityRows.length > 0, "Trace did not observe one active debris");
  invariant(spawnRows.length > 0, "Trace did not observe debris spawn");
  invariant(contactRows.length > 0, "Trace did not observe successful debris contact");
  invariant(bottomDespawnRows.length > 0,
    "Trace did not observe debris leaving the bottom after ring/world advancement");
  invariant(shotRows.length > 0,
    "Trace did not observe a PlayerFighter projectile destroying active debris");
  invariant(shotRows.some((row) => row.sector_state === 7),
    "Trace did not observe a PlayerFighter projectile destroying post-capital debris");
  invariant(effectSpawnRows.length > 0,
    "Trace did not execute the debris destruction effect spawner");
  invariant(fullEffectRows.length > 0,
    "Trace did not observe one core plus four active fragments");
  invariant(effectSpawnRows.every((row) =>
    row.effect_active_mask === 0x1f && row.effect_active_count === 5 &&
    (row.events & (1 << 15)) !== 0 && (row.events & (1 << 16)) !== 0),
  "Final-hit frame did not update and render all five spawned effects");
  invariant(fullEffectRows.some((row) => (row.events & (1 << 14)) !== 0),
    "Active debris fragments were never erased on the following frame");
  invariant(effectSpawnRows.some((row) => row.sector_state === 7),
    "Trace did not spawn the five-slot destruction effect after the capital sector");
  invariant(interceptorKillRows.length > 0,
    "Trace did not execute the Interceptor destruction path");
  invariant(interceptorBreakupRows.length === 0 && interceptorKillRows.every((row) =>
    row.raider_character_writes === 0 && row.raider_transient_allocations === 0 &&
    row.raider_slot0_activations === 0),
  "Interceptor death entered the deleted character-effect materialization path");
  invariant(interceptorKillBackgroundSamples.length > 0 &&
    interceptorKillBackgroundSamples.every((pair) => pair.every((row) => row.colbk === 0)),
  "Interceptor kill and deferred breakup did not preserve the black background");
  invariant(pickupQualifiedKillRows.length >= 3,
    "Atari800 replay did not execute three qualifying Interceptor projectile deaths");
  invariant(pickupCompletedPendingRuns.length > 0 &&
    pickupCompletedPendingRuns.every(({ run }) => {
      const pendingFrames = run.length - 1;
      return pendingFrames >= 30 && (pendingFrames - 30) % 8 === 0;
    }) &&
    pickupPendingTransitions.every(({ run, next }) => next === undefined ||
      next.pickup_state === 2 ||
      next.pickup_state === next.pickup_booster_state),
  `Atari800 pending spans/transitions were ${pickupPendingTransitions.map(({ run, next }) =>
    `${run.length - 1}->${next?.pickup_state ?? "end"}`).join(",")}; completed spans must be ` +
    "the 30-frame base delay plus bounded eight-frame director retries");
  invariant(pickupPendingRows.every((row) =>
    (row.entity_active_mask & 2) === 0 && row.pickup_plane_rows === 0),
  "Pending weapon pickup became visible or interactive");
  invariant(pickupActiveRows.length > 0 && pickupActiveRows.every((row) =>
      (row.entity_active_mask & 2) !== 0 && pickupCapsuleDrawn(row)),
  "Atari800 replay did not continuously draw one whole capsule on its PMG plane");
  // The `render_id === 120 || 248` conjunct went with the class rule. It read
  // ENTITY_RENDER_ID + 1, the character glyph base, which production has not
  // written since f6eee5c -- 0 on all 233 ACTIVE frames, so the whole clause
  // failed at that term and the plane measurement beside it never ran. The
  // capsule's per-type identity now lives in its PMG silhouette, which has
  // no trace column; tests/pickup-pmg-raster-visibility.test.mjs asserts it
  // against the artwork source, so it is checked, not lost.
  // The phased 2x2/2x3 glyph-cell clause that stood here is DELETED under the
  // class rule: it counted the capsule's character cells, the capsule writes
  // none, and the plane has rows and colour clocks rather than cells. Its
  // footprint half is repointed at pickup_plane_blocks; the per-frame draw is still
  // pickup_draw_calls. The pickupHasEffectOverlay escape went with it -- it
  // existed only to excuse a character-cell overlay on the capsule's cells.
  invariant(pickupActiveRows.every((row) => row.pickup_draw_calls === 1),
  "Atari800 replay missed the capsule's final draw");
  // The HARD showcase reaches a second capsule in the boss sector. Its
  // stationary world uses boss_capsule_fall rather than the L2 scroll clock.
  const bossPickupSteps = pickupActiveTransitions.filter(({ row }) => row.boss_state > 0);
  invariant(bossPickupSteps.length > 0 && bossPickupSteps.length < pickupActiveTransitions.length &&
    pickupActiveTransitions.every(({ previous, row }) =>
      row.pickup_x === previous.pickup_x &&
      row.pickup_y === previous.pickup_y + (row.boss_state > 0 ? 1 : 2)),
  "HARD capsule motion changed X or deviated from its field or boss scanline rate");
  invariant(pickupMaximumStationaryRun === 0,
    `Booster native-ring motion held for ${pickupMaximumStationaryRun} active frames`);
  /* REPAIRED 2026-10-01 (trace-clause-repairs): class (b), an OBSERVER
   * error, not the (c) the 2026-09-21 measurement recorded. The plane IS
   * cleared -- `pickup_plane_rows === 0` on every release frame. The clause
   * asserts one erase, and it counted ENTRIES to clear_fighter_pickup_pmg: on
   * a release frame the routine is entered by the release, which zeroes the
   * sixteen rows, and again by the per-frame publication, which finds
   * ENTITY_SCREEN_HI = 0 and returns at once (src/main.s clear_fighter_pickup_pmg).
   * The second entry writes nothing. The observer now counts the entries that
   * zero the plane (`pickup_erase_writes`, an additive header field); the
   * assertion -- one erase, an empty plane, on every release frame -- is
   * unchanged. */
  recordClauseFailure("weapon-pickup-2-hunt-fire4",
    pickupReleaseRows.length > 0 && pickupReleaseRows.every(pickupReleaseClearedOnce),
    "Booster release did not clear the capsule from its PMG plane in the release frame");
  /* ADDED 2026-10-01 (trace-clause-repairs): every accepted shot starts the fire
   * sound. The trace samples only POKEY channel 1, so the sound is observed
   * through its software phase: the accept routine loads fire_timer with $32,
   * update_sound advances it to $33 in the same frame, and the next frame starts
   * with fire_sfx set. MEASURED on the 2026-10-01 evidence run before the clause
   * was written: 9,854 accepted-shot frames across 56 replays, all at $33. */
  const fireSoundCoverage = acceptedShotsStartFireSound(allRows);
  invariant(fireSoundCoverage.held,
    `Accepted shots did not start the fire sound on ${fireSoundCoverage.violations.length} ` +
    `of ${fireSoundCoverage.accepted} frames: ${JSON.stringify(
      fireSoundCoverage.violations.slice(0, 4))}`);
  invariant(pickupScreenshotRow,
    "Atari800 replay did not reach the isolated static pickup screenshot state");
  invariant(pickupCollectRows.length >= 3 && pickupRapidRows.length > 0 &&
    pickupSpreadRows.length > 0 && pickupShieldRows.length > 0 &&
    pickupCollectRows.every((row, index, rows) =>
      index === 0 || row.session !== rows[index - 1].session ||
        row.frame > rows[index - 1].frame + 1),
  "Atari800 replay did not collect each visible pickup once and enter all booster modes");
  // M5b-S4b.4 (class (b), the observer): the grants are those of several
  // independent replays laid end to end, and every replay starts its rotation
  // on Rapid; the rotation is the game's, so a capsule is compared with the
  // previous one of the SAME replay - as the collection check above already
  // does. Before W1 no replay happened to end on Rapid; with W1's shorter
  // level three do (MEASURED: 3 5 3 | 3 4 5 | 3 4 5 3 | 3 4 5 3 | 3 4 5 3),
  // and no replay repeats a capsule within itself.
  invariant(pickupGrants.held,
    `Atari800 ordinary booster grants were ${pickupGrantedBoosterModes.join("→")}, ` +
    `with ${pickupGrants.violations.length} wrong/repeated grants (LIFE recorded separately)`);
  invariant(pickupRapidRows[0].pickup_timer_lo === 0x58 &&
    pickupRapidRows[0].pickup_timer_hi === 2,
  "Atari800 replay did not load the exact 600-frame Rapid Fire timer");
  invariant(pickupSpreadRows[0].pickup_timer_lo === 0x58 &&
    pickupSpreadRows[0].pickup_timer_hi === 2,
  "Atari800 replay did not load the exact 600-frame Spread Shot timer");
  invariant(pickupShieldRows[0].pickup_timer_lo === 0x2c &&
    pickupShieldRows[0].pickup_timer_hi === 1,
  "Atari800 replay did not load the exact 300-frame Shield timer");
  invariant(rapidProjectileRows.length > 0 && rapidProjectileRows.every((row) =>
    row.rapid_projectile_slot < 5 && row.pickup_booster_state === 3) &&
    rapidProjectileVisibleRows.length > 0,
  "Atari800 replay did not preserve yellow Rapid Fire projectile screen codes");
  invariant(rapidScreenshotRow,
    "Atari800 replay did not isolate three visible yellow Rapid Fire projectiles without transient effects");
  invariant(spreadVolleyRows.length > 0,
    "Atari800 replay did not execute a logical three-projectile Spread volley");
  invariant(spreadScreenshotRow,
    "Atari800 replay did not isolate a visible three-projectile Spread fan");
  invariant(activeCapsuleThreeProjectileRows.length > 0,
    "Atari800 replay did not observe three PlayerFighter projectiles with one active capsule");
  invariant(activeCapsuleDuringBoosterRows.length > 0,
    "Atari800 replay did not create a collectible capsule during an active booster");
  const emptyEntityMaximum = maximumRow(emptyEntityRows, (row) => row.wall_cycles);
  const activeEntityMaximum = maximumRow(activeEntityRows, (row) => row.wall_cycles);
  const spawnMaximum = maximumRow(spawnRows, (row) => row.wall_cycles);
  const contactMaximum = maximumRow(contactRows, (row) => row.wall_cycles);
  const shotMaximum = maximumRow(shotRows, (row) => row.wall_cycles);
  const enemyBreakupTargetOverruns = allRows.filter((row) =>
    row.wall_cycles > ENEMY_BREAKUP_TARGET_GATE_CYCLES);
  const enemyBreakupHardOverruns = allRows.filter((row) =>
    row.wall_cycles > ENEMY_BREAKUP_HARD_GATE_CYCLES);
  const spreadShotTargetOverruns = allRows.filter((row) =>
    row.wall_cycles > SPREAD_SHOT_TARGET_GATE_CYCLES);
  const spreadShotHardOverruns = allRows.filter((row) =>
    row.wall_cycles > SPREAD_SHOT_HARD_GATE_CYCLES);
  const shieldBoosterTargetOverruns = allRows.filter((row) =>
    row.wall_cycles > SHIELD_BOOSTER_TARGET_GATE_CYCLES);
  const shieldBoosterHardOverruns = allRows.filter((row) =>
    row.wall_cycles > SHIELD_BOOSTER_HARD_GATE_CYCLES);
  const noActiveDebrisPathDelta =
    manifest.runtimeTiming.destructibleDebris.noActiveDebrisPathDeltaCpuCycles;
  const noActivePlayerFighterPathDelta =
    manifest.runtimeTiming.destructibleDebris.noActivePlayerFighterProjectilePathDeltaCpuCycles;
  invariant(noActiveDebrisPathDelta <= 32,
    "Linked no-active-debris path exceeded its +32-cycle limit");
  invariant(noActivePlayerFighterPathDelta <= 48,
    "Linked no-active-PlayerFighter-projectile path exceeded its +48-cycle limit");
  const activeDebrisRows = activeEntityRows.filter((row) =>
    row.entity_render_id >= manifest.entityEffects.glyphIndex &&
      row.entity_render_id < manifest.entityEffects.glyphIndex +
        manifest.entityEffects.debrisGlyphCount);
  const activeGlyphOffsets = activeDebrisRows
    .map((row) => row.entity_render_id - manifest.entityEffects.glyphIndex);
  const observedVariants = [...new Set(activeGlyphOffsets.map((offset) => offset >> 2))].sort();
  const observedPhases = [...new Set(activeGlyphOffsets.map((offset) => offset >> 1 & 1))].sort();
  const observedTrajectories = [...new Set(activeDebrisRows.map((row) =>
    row.entity_vx < 0x80 ? row.entity_vx : row.entity_vx - 0x100))].sort((a, b) => a - b);
  invariant(observedVariants.join(",") === "0,1", "Trace did not observe both debris variants");
  invariant(observedPhases.join(",") === "0,1", "Trace did not observe both tumbling phases");
  invariant(observedTrajectories.join(",") === "-4,0,4",
    "Release replay did not observe all three deterministic debris trajectories");
  invariant(activeDebrisRows.every((row) => row.entity_x >= 84 && row.entity_x + 8 <= 172),
    "Trace observed debris outside the source-derived inner corridor");
  const postCapitalActiveRows = allRows.filter((row) =>
    row.sector_state === 7 && (row.entity_active_mask & 1) !== 0);
  invariant(allRows.some((row) => row.sector_state === 6),
    "Trace did not observe capital-sector COMPLETE reconstruction");
  invariant(postCapitalActiveRows.length > 0,
    "Trace did not observe active debris after the capital sector");
  let postCapitalTransition = null;
  for (const session of new Set(allRows.map((row) => row.session))) {
    const rows = allRows.filter((row) => row.session === session);
    const drainIndex = rows.findIndex((row) => row.sector_state === 5);
    const completeIndex = rows.findIndex((row, index) =>
      index > drainIndex && row.sector_state === 6);
    const openIndex = rows.findIndex((row, index) =>
      index > completeIndex && row.sector_state === 7);
    const spawnIndex = rows.findIndex((row, index) =>
      index >= openIndex && row.sector_state === 7 && (row.events & (1 << 7)) !== 0);
    const activeIndex = rows.findIndex((row, index) =>
      index > spawnIndex && row.sector_state === 7 && row.entity_active === 1);
    if (drainIndex > 0 && completeIndex > drainIndex && openIndex > completeIndex &&
        spawnIndex >= openIndex && activeIndex > spawnIndex &&
        rows.slice(0, drainIndex).some((row) => row.sector_state < 5)) {
      postCapitalTransition = {
        session,
        open_gameplay_frame: rows.slice(0, drainIndex).find((row) => row.sector_state < 5).frame,
        drain_frame: rows[drainIndex].frame,
        complete_frame: rows[completeIndex].frame,
        next_open_frame: rows[openIndex].frame,
        post_capital_spawn_frame: rows[spawnIndex].frame,
        post_capital_spawn_active_frame: rows[activeIndex].frame,
        configured_spawn_delay_scheduler_ticks: 32,
        observable_open_to_spawn_frame_delta:
          rows[spawnIndex].frame - rows[openIndex].frame,
      };
      break;
    }
  }
  invariant(postCapitalTransition !== null,
    "Trace did not observe open gameplay -> DRAIN -> COMPLETE -> next OPEN -> active debris");
  /* Derived from the same source the neighbouring corridor clause measures:
   * the inner entity corridor excludes one boundary column at each end, and
   * debris is a 2x1 renderer, so its right limit is the corridor's right HPOS
   * less its own 8-HPOS width. */
  const debrisCorridorLeftHpos = manifest.fighterWeapons.viewport.leftHpos +
    (manifest.starfield.corridor.firstColumn + 1) * 4;
  const debrisCorridorRightHpos = manifest.fighterWeapons.viewport.leftHpos +
    (manifest.starfield.corridor.endColumn - 1) * 4 - 8;
  const verticalCadence = {
    active_transitions: 0,
    world_events: 0,
    vertical_steps: 0,
    held_events: 0,
    invalid_transitions: 0,
  };
  const isCompletedDebrisRow = (row) => (row.entity_active_mask & 1) !== 0 &&
    row.entity_render_id >= manifest.entityEffects.glyphIndex &&
    row.entity_render_id < manifest.entityEffects.glyphIndex +
      manifest.entityEffects.debrisGlyphCount;
  for (let index = 1; index < allRows.length; index += 1) {
    const previous = allRows[index - 1];
    const current = allRows[index];
    if (previous.session !== current.session || !isCompletedDebrisRow(previous) ||
        !isCompletedDebrisRow(current)) continue;
    verticalCadence.active_transitions += 1;
    // End-of-frame snapshots attribute each state transition to current.events.
    const worldAdvanced = (current.events & (1 << 0)) !== 0;
    if (!worldAdvanced) {
      if (previous.entity_vertical_accumulator !== current.entity_vertical_accumulator ||
          previous.entity_y !== current.entity_y || previous.entity_x !== current.entity_x ||
          previous.entity_render_id !== current.entity_render_id) {
        verticalCadence.invalid_transitions += 1;
      }
      continue;
    }
    verticalCadence.world_events += 1;
    let expectedAccumulator = previous.entity_vertical_accumulator + 3;
    const moved = expectedAccumulator >= 5;
    if (moved) expectedAccumulator -= 5;
    const expectedY = previous.entity_y + (moved ? 8 : 0);
    const offset = previous.entity_render_id - manifest.entityEffects.glyphIndex;
    const expectedGlyph = manifest.entityEffects.glyphIndex +
      (offset & 2 ? offset - 2 : offset + 2);
    let expectedMoveAccumulator = previous.entity_move_accumulator;
    let expectedX = previous.entity_x;
    const vx = previous.entity_vx < 0x80 ? previous.entity_vx : previous.entity_vx - 0x100;
    if (vx !== 0) {
      expectedMoveAccumulator += 1;
      if (expectedMoveAccumulator === 4) {
        expectedMoveAccumulator = 0;
        expectedX += vx;
        /* MEASURED 2026-09-21, owner rule step 1: class (b), the MODEL picked
         * the wrong expected value — production is right and this arithmetic
         * was wrong. `src/main.s:9678-9695` clamps the horizontal step into the
         * entity corridor and zeroes ENTITY_VX when it lands outside:
         *   lda ENTITY_X / clc / adc ENTITY_VX / sta ENTITY_X
         *   cmp #ENTITY_CORRIDOR_LEFT_HPOS  / bcs @right_limit / -> LEFT
         *   cmp #(RIGHT_HPOS-WIDTH+1)       / bcc @collision   / -> RIGHT-WIDTH
         * The model had no clamp, so it expected the debris to walk out of the
         * corridor. Every one of the 125 mismatches was this and only this: all
         * 125 on the frame the step was due (`move_accumulator` 3 -> 0) and the
         * row also stepped down, 119 at the right edge (x 164, vx +4, expected
         * 168) and 6 at the left (x 84, vx -4, expected 80) — exactly the two
         * clamp limits. The accumulator wrapped in the trace as the model
         * predicted; only the X write production suppressed differed.
         * Falsifiability: with these three lines removed the same clause
         * reports those 125 invalid transitions again, so the X term still
         * bites; the y, glyph and accumulator terms are untouched. */
        if (expectedX < debrisCorridorLeftHpos) expectedX = debrisCorridorLeftHpos;
        else if (expectedX > debrisCorridorRightHpos) expectedX = debrisCorridorRightHpos;
      }
    }
    if (current.entity_vertical_accumulator !== expectedAccumulator ||
        current.entity_y !== expectedY || current.entity_render_id !== expectedGlyph ||
        current.entity_move_accumulator !== expectedMoveAccumulator ||
        current.entity_x !== expectedX) {
      verticalCadence.invalid_transitions += 1;
    }
    if (moved) verticalCadence.vertical_steps += 1;
    else verticalCadence.held_events += 1;
  }
  invariant(verticalCadence.world_events > 0 && verticalCadence.vertical_steps > 0 &&
    verticalCadence.held_events > 0 && verticalCadence.invalid_transitions === 0,
  "Trace did not preserve the exact debris 3/5 vertical cadence");

  const expectedLayerSpeeds = [
    // The legacy `far` event bit is now the shared white-glyph publication;
    // it runs every PAL frame. The `near` bit remains the world/ring event.
    { difficulty: 0, world: 20, near: 20, far: 50, debris: 12 },
    { difficulty: 1, world: 22.5, near: 22.5, far: 50, debris: 13.5 },
    { difficulty: 2, world: 25, near: 25, far: 50, debris: 15 },
  ];
  const parallaxCadence = expectedLayerSpeeds.map((expected) => {
    const rows = cadenceRows.filter((row) => row.difficulty === expected.difficulty);
    const seconds = rows.length / 50;
    const worldSteps = rows.filter((row) => (row.events & (1 << 0)) !== 0).length;
    const nearSteps = rows.filter((row) => (row.events & (1 << 10)) !== 0).length;
    const farSteps = rows.filter((row) => (row.events & (1 << 11)) !== 0).length;
    const measured = {
      world: worldSteps / seconds,
      near: nearSteps / seconds,
      far: farSteps / seconds,
      debris: worldSteps / seconds * 3 / 5,
    };
    invariant(measured.world === expected.world && measured.near === expected.near &&
      measured.far === expected.far && measured.debris === expected.debris,
    `Difficulty ${expected.difficulty} parallax cadence diverged from its exact trace rate`);

    let spawnFrame = null;
    const flightFrames = [];
    for (const row of rows) {
      if ((row.events & (1 << 7)) !== 0) spawnFrame = row.frame;
      if (spawnFrame !== null && (row.events & ((1 << 8) | (1 << 12))) !== 0) {
        spawnFrame = null;
      }
      if (spawnFrame !== null && (row.events & (1 << 9)) !== 0 &&
          (row.events & ((1 << 8) | (1 << 12))) === 0) {
        flightFrames.push(row.frame - spawnFrame);
        spawnFrame = null;
      }
    }
    return {
      difficulty: expected.difficulty,
      measured_frames: rows.length,
      measured_seconds: seconds,
      world_steps: worldSteps,
      near_steps: nearSteps,
      far_steps: farSteps,
      measured_rows_per_second: measured,
      full_debris_flight_frames: flightFrames,
      full_debris_flight_seconds: flightFrames.map((frames) => frames / 50),
    };
  });

  // Plasma FX decision 3 / B1.1 item e (docs/plans/plasma-fx.md §11.3, §14):
  // both flashes are 6 frames, stepped - yellow, red, a dark-blue fade, black.
  // Was: the enemy's 4 frames $1E $3C $1C $34, the player's $1E $3C $1C $3C
  // $38 $34. The scenario is rewritten, the clauses are the same: every timer
  // value observed, every row on its profile, black after the player's.
  const enemyFlashSequence = [0x00, 0x00, 0x00, 0x00, 0x00, 0x00]; // VS65-51 (owner 2026-11-21): a kill stays black
  // VS65-185 (critic round 3 m4, owner: "full-screen flashes blinking too
  // fast"): one dark ember fade, $34 $34 $32 $32, then black. Was $1E $3C $82 $80.
  const playerFlashSequence = [0x34, 0x34, 0x32, 0x32, 0x00, 0x00];
  const enemyFlashRows = fighterFlashRows.filter((row) =>
    row.player_lifecycle === 0 && row.player_fighter_explosion_timer < 19 &&
      row.enemy_explosion_timer >= 19);
  const playerFlashRows = fighterFlashRows.filter((row) => row.player_fighter_explosion_timer >= 19);
  invariant([...new Set(enemyFlashRows.map((row) => row.enemy_explosion_timer))]
    .sort((left, right) => right - left).join(",") === "24,23,22,21,20,19",
  "PAL trace did not observe every enemy fighter flash timer value");
  invariant([...new Set(playerFlashRows.map((row) => row.player_fighter_explosion_timer))]
    .sort((left, right) => right - left).join(",") === "24,23,22,21,20,19",
  "PAL trace did not observe every PlayerFighter death flash timer value");
  invariant(enemyFlashRows.every((row) =>
    row.colbk === enemyFlashSequence[24 - row.enemy_explosion_timer]),
  "PAL trace observed an incorrect enemy fighter COLBK sequence");
  invariant(playerFlashRows.every((row) =>
    row.colbk === playerFlashSequence[24 - row.player_fighter_explosion_timer]),
  "PAL trace observed an incorrect PlayerFighter death COLBK sequence");
  invariant(fighterFlashRows.filter((row) =>
    row.player_fighter_explosion_timer > 0 && row.player_fighter_explosion_timer < 19)
    .every((row) => row.colbk === 0),
  "PAL trace observed a background flash after the PlayerFighter death profile restored base");
  invariant([...enemyFlashSequence, ...playerFlashSequence].every((color) => color !== 0x84),
    "Fighter flash reused the accepted $84 local explosion colour");

  const flashRegisterCoverage = {
    enemy_fighter: {
      observed: true,
      active_frames: enemyFlashSequence.length,
      timer_values: [24, 23, 22, 21, 20, 19],
      colbk_values: enemyFlashSequence,
      observations: enemyFlashRows.length,
    },
    player_death: {
      observed: true,
      active_frames: playerFlashSequence.length,
      timer_values: [24, 23, 22, 21, 20, 19],
      colbk_values: playerFlashSequence,
      observations: playerFlashRows.length,
    },
    colpm_values: Object.fromEntries(["colpm0", "colpm1", "colpm2", "colpm3"].map((name) => [
      name,
      [...new Set(fighterFlashRows.map((row) => row[name]))].sort((left, right) => left - right),
    ])),
    colpf_values: Object.fromEntries(["colpf0", "colpf1", "colpf2", "colpf3"].map((name) => [
      name,
      [...new Set(fighterFlashRows.map((row) => row[name]))].sort((left, right) => left - right),
    ])),
  };

  const timingAndDliPassed = heaviest.wall_cycles <= SHIELD_BOOSTER_HARD_GATE_CYCLES &&
    PAL_FRAME_CYCLES - heaviest.wall_cycles >= SHIELD_BOOSTER_MINIMUM_HEADROOM_CYCLES &&
    shieldBoosterHardOverruns.length === 0 && deadlineOverruns.length === 0 &&
    allRows.every((row) => row.extra_vbi_boundaries === 0) &&
    // The Director clause's second site (42bb21a), re-targeted with the first
    // (fix/smoke-2026-10-07, owner decision of 2026-10-08): the heaviest frame
    // WITH Director work fits the gates, not "the heaviest frame has some".
    directorHeaviest.held &&
    dliSequenceViolations === 0 && maximumDlisPerHostFrame === 2 &&
    // AUD-06 (chore/evidence-integrity): every replay's PAL audit holds the
    // documented gates - no miss event, worst fence margin >= 500, DMA-on
    // <= 32,568 - and at least one replay was audited.
    palTimingAuditsPassed(palTimingAudits);
  const report = {
    schema_version: 2,
    method: "Atari800 ANTIC master-clock observation at guest-PC boundaries; no guest logging or instrumentation instructions",
    evidence: {
      status: "complete",
      partial: false,
      required_sessions: sessionsToRun.length,
      completed_sessions: summaries.length,
      artifact_binding: "boot BIN and ATR SHA-256",
    },
    determinism: {
      replay_fingerprint_sha256: sha256JsonArray(allRows),
      ordered_frames: allRows.length,
      basis: "ordered decoded CSV rows from every required legal replay",
    },
    artifacts: runtimeArtifacts,
    artifact: runtimeArtifacts["void-strike-65.atr"],
    emulator: {
      name: "Atari800",
      version: EXPECTED_ATARI800_VERSION,
      official_source_archive_sha256: OFFICIAL_SOURCE_ARCHIVE_SHA256,
      source_patch: "scripts/atari800-wall-trace.h plus one observer call before each emulated opcode",
      // fix/hardware-boot: the replays measure gameplay, which the SIO mode
      // does not reach (the game's reader is register-level either way); the
      // patch is pinned on by -config rather than inherited from the host.
      model_arguments: [
        TARGET_MACHINE, "-pal", ...atari800SioArguments(rootDirectory, { realSio: false })
          .map((argument) => (path.isAbsolute(argument) ? PINNED_CONFIG : argument)), "-nobasic",
        "-nosound", "-turbo", "-no-video-accel", "-no-vsync",
      ],
      sio_mode: SIO_MODE_PATCHED,
      audio_note: "-nosound disables host playback only; guest sound/music state and POKEY register writes remain active",
    },
    boot_smoke: bootSmoke,
    semantics: {
      cpu_cycles_dma_off: cpuCycles,
      cpu_comparison_headroom: PAL_FRAME_CYCLES - cpuCycles,
      measured_wall_cycles_dma_on: heaviest.wall_cycles,
      measured_physical_headroom: PAL_FRAME_CYCLES - heaviest.wall_cycles,
      estimated_additive_cycles: estimatedAdditive,
    },
    heaviest_frame_cost_breakdown: profileCostBreakdown(heaviest),
    gate: {
      pal_frame_cycles: PAL_FRAME_CYCLES,
      maximum_wall_cycles: SHIELD_BOOSTER_HARD_GATE_CYCLES,
      historical_runtime_headroom_gate: {
        maximum_wall_cycles: HISTORICAL_PHYSICAL_GATE_CYCLES,
        preserved_for_history: true,
        replaced: false,
        note: "The feature gate is additional; this historical checkpoint remains explicit.",
      },
      entity_effects_foundation: {
        baseline_wall_cycles: ENTITY_EFFECTS_BASELINE_WALL_CYCLES,
        baseline_physical_headroom: ENTITY_EFFECTS_BASELINE_HEADROOM_CYCLES,
        approved_delta_cycles: ENTITY_EFFECTS_APPROVED_DELTA_CYCLES,
        maximum_wall_cycles: ENTITY_EFFECTS_FEATURE_GATE_CYCLES,
        minimum_physical_headroom: PAL_FRAME_CYCLES - ENTITY_EFFECTS_FEATURE_GATE_CYCLES,
        measured_wall_cycles: 32_025,
        measured_physical_headroom: 3_543,
        actual_delta_cycles: 585,
        remaining_approved_cycles: 15,
        budget_overrun_frames: 0,
        passed: true,
      },
      debris_visual_polish: {
        baseline_wall_cycles: DEBRIS_VISUAL_POLISH_BASELINE_WALL_CYCLES,
        baseline_physical_headroom: DEBRIS_VISUAL_POLISH_BASELINE_HEADROOM_CYCLES,
        approved_delta_cycles: DEBRIS_VISUAL_POLISH_APPROVED_DELTA_CYCLES,
        maximum_wall_cycles: DEBRIS_VISUAL_POLISH_FEATURE_GATE_CYCLES,
        minimum_physical_headroom:
          PAL_FRAME_CYCLES - DEBRIS_VISUAL_POLISH_FEATURE_GATE_CYCLES,
        measured_wall_cycles: DEBRIS_VISUAL_POLISH_ACCEPTED_WALL_CYCLES,
        measured_physical_headroom: DEBRIS_VISUAL_POLISH_ACCEPTED_HEADROOM_CYCLES,
        actual_delta_cycles:
          DEBRIS_VISUAL_POLISH_ACCEPTED_WALL_CYCLES -
            DEBRIS_VISUAL_POLISH_BASELINE_WALL_CYCLES,
        remaining_approved_cycles:
          DEBRIS_VISUAL_POLISH_FEATURE_GATE_CYCLES -
            DEBRIS_VISUAL_POLISH_ACCEPTED_WALL_CYCLES,
        budget_overrun_frames: 0,
        empty_path: {
          maximum_wall_cycles: 31_108,
          delta_from_baseline: -917,
        },
        one_active_debris: {
          maximum_wall_cycles: DEBRIS_VISUAL_POLISH_ACCEPTED_WALL_CYCLES,
          delta_from_baseline: 56,
        },
        spawn_path: {
          maximum_wall_cycles: 28_212,
          delta_from_baseline: -3_813,
        },
        contact_path: {
          maximum_wall_cycles: 26_129,
          delta_from_baseline: -5_896,
        },
      },
      explosion_colour_flash: {
        baseline_wall_cycles: EXPLOSION_FLASH_BASELINE_WALL_CYCLES,
        baseline_physical_headroom: EXPLOSION_FLASH_BASELINE_HEADROOM_CYCLES,
        approved_delta_cycles: EXPLOSION_FLASH_APPROVED_DELTA_CYCLES,
        maximum_wall_cycles: EXPLOSION_FLASH_FEATURE_GATE_CYCLES,
        delta_limited_minimum_physical_headroom:
          EXPLOSION_FLASH_BASELINE_HEADROOM_CYCLES -
            EXPLOSION_FLASH_APPROVED_DELTA_CYCLES,
        absolute_minimum_physical_headroom:
          EXPLOSION_FLASH_ABSOLUTE_MINIMUM_HEADROOM_CYCLES,
        measured_wall_cycles: EXPLOSION_FLASH_ACCEPTED_WALL_CYCLES,
        measured_physical_headroom: EXPLOSION_FLASH_ACCEPTED_HEADROOM_CYCLES,
        actual_delta_cycles:
          EXPLOSION_FLASH_ACCEPTED_WALL_CYCLES - EXPLOSION_FLASH_BASELINE_WALL_CYCLES,
        remaining_approved_cycles:
          EXPLOSION_FLASH_FEATURE_GATE_CYCLES - EXPLOSION_FLASH_ACCEPTED_WALL_CYCLES,
        budget_overrun_frames: 0,
        passed: true,
      },
      destructible_debris: {
        baseline_wall_cycles: DESTRUCTIBLE_DEBRIS_BASELINE_WALL_CYCLES,
        baseline_physical_headroom: DESTRUCTIBLE_DEBRIS_BASELINE_HEADROOM_CYCLES,
        target_delta_cycles: DESTRUCTIBLE_DEBRIS_TARGET_DELTA_CYCLES,
        hard_delta_cycles: DESTRUCTIBLE_DEBRIS_HARD_DELTA_CYCLES,
        target_wall_cycles: DESTRUCTIBLE_DEBRIS_TARGET_GATE_CYCLES,
        maximum_wall_cycles: DESTRUCTIBLE_DEBRIS_HARD_GATE_CYCLES,
        minimum_physical_headroom: DESTRUCTIBLE_DEBRIS_MINIMUM_HEADROOM_CYCLES,
        measured_wall_cycles: ENEMY_BREAKUP_BASELINE_WALL_CYCLES,
        measured_physical_headroom: ENEMY_BREAKUP_BASELINE_HEADROOM_CYCLES,
        actual_delta_cycles:
          ENEMY_BREAKUP_BASELINE_WALL_CYCLES - DESTRUCTIBLE_DEBRIS_BASELINE_WALL_CYCLES,
        remaining_target_cycles:
          DESTRUCTIBLE_DEBRIS_TARGET_GATE_CYCLES - ENEMY_BREAKUP_BASELINE_WALL_CYCLES,
        remaining_hard_cycles:
          DESTRUCTIBLE_DEBRIS_HARD_GATE_CYCLES - ENEMY_BREAKUP_BASELINE_WALL_CYCLES,
        target_overrun_frames: 0,
        hard_overrun_frames: 0,
        no_active_debris_path_delta_cpu_cycles: noActiveDebrisPathDelta,
        no_active_debris_path_limit_cpu_cycles: 32,
        no_active_player_fighter_projectile_path_delta_cpu_cycles: noActivePlayerFighterPathDelta,
        no_active_player_fighter_projectile_path_limit_cpu_cycles: 48,
        debris_shot_path: frameState(shotMaximum),
        passed: true,
      },
      enemy_breakup_effects: {
        baseline_wall_cycles: ENEMY_BREAKUP_BASELINE_WALL_CYCLES,
        baseline_physical_headroom: ENEMY_BREAKUP_BASELINE_HEADROOM_CYCLES,
        target_delta_cycles: ENEMY_BREAKUP_TARGET_DELTA_CYCLES,
        hard_delta_cycles: ENEMY_BREAKUP_HARD_DELTA_CYCLES,
        target_wall_cycles: ENEMY_BREAKUP_TARGET_GATE_CYCLES,
        maximum_wall_cycles: ENEMY_BREAKUP_HARD_GATE_CYCLES,
        minimum_physical_headroom: ENEMY_BREAKUP_MINIMUM_HEADROOM_CYCLES,
        measured_wall_cycles: WEAPON_PICKUP_BASELINE_WALL_CYCLES,
        measured_physical_headroom: WEAPON_PICKUP_BASELINE_HEADROOM_CYCLES,
        actual_delta_cycles:
          WEAPON_PICKUP_BASELINE_WALL_CYCLES - ENEMY_BREAKUP_BASELINE_WALL_CYCLES,
        remaining_target_cycles:
          ENEMY_BREAKUP_TARGET_GATE_CYCLES - WEAPON_PICKUP_BASELINE_WALL_CYCLES,
        remaining_hard_cycles:
          ENEMY_BREAKUP_HARD_GATE_CYCLES - WEAPON_PICKUP_BASELINE_WALL_CYCLES,
        target_overrun_frames: 4,
        hard_overrun_frames: 0,
        interceptor_spawn_frames: 216,
        passed: true,
      },
      weapon_pickup_rapid_fire: {
        baseline_wall_cycles: WEAPON_PICKUP_BASELINE_WALL_CYCLES,
        baseline_physical_headroom: WEAPON_PICKUP_BASELINE_HEADROOM_CYCLES,
        target_delta_cycles: WEAPON_PICKUP_TARGET_DELTA_CYCLES,
        hard_delta_cycles: WEAPON_PICKUP_HARD_DELTA_CYCLES,
        target_wall_cycles: WEAPON_PICKUP_TARGET_GATE_CYCLES,
        maximum_wall_cycles: WEAPON_PICKUP_HARD_GATE_CYCLES,
        minimum_physical_headroom: WEAPON_PICKUP_MINIMUM_HEADROOM_CYCLES,
        measured_wall_cycles: RAPID_ONLY_ACCEPTED_WALL_CYCLES,
        measured_physical_headroom: RAPID_ONLY_ACCEPTED_HEADROOM_CYCLES,
        actual_delta_cycles: RAPID_ONLY_ACCEPTED_WALL_CYCLES -
          WEAPON_PICKUP_BASELINE_WALL_CYCLES,
        remaining_target_cycles: WEAPON_PICKUP_TARGET_GATE_CYCLES -
          RAPID_ONLY_ACCEPTED_WALL_CYCLES,
        remaining_hard_cycles: WEAPON_PICKUP_HARD_GATE_CYCLES -
          RAPID_ONLY_ACCEPTED_WALL_CYCLES,
        target_overrun_frames: 0,
        hard_overrun_frames: 0,
        qualified_kill_events: pickupQualifiedKillRows.length,
        pending_frames: pickupPendingRows.length,
        pending_partial_kill_frame_included: true,
        pending_complete_frame_runs: pickupCompletedPendingRuns.map(({ run }) => run.length - 1),
        pending_lifecycle_interrupted_frame_runs: pickupPendingTransitions
          .filter(({ run, next }) => next !== undefined && next.pickup_state !== 2 &&
            next.pickup_state === next.pickup_booster_state && run.length - 1 <= 30)
          .map(({ run }) => run.length - 1),
        active_frames: pickupActiveRows.length,
        maximum_simultaneous_plane_blocks: Math.max(...pickupActiveRows.map((row) =>
          row.pickup_plane_blocks)),
        layer_fences_per_active_frame: 1,
        maximum_stationary_active_frames: pickupMaximumStationaryRun,
        logical_step_scanlines: 2,
        boss_logical_step_scanlines: 1,
        boss_motion_frames: bossPickupSteps.length,
        physical_address_changes_during_native_motion: pickupPhysicalAddressChanges,
        release_frames: pickupReleaseRows.length,
        /* The corrected coverage selection and its negative control. */
        booster_overlap_frames_all_replays: activeCapsuleDuringBoosterRows.length,
        booster_overlap_frames_pickup_lifecycle_union: pickupLifecycleUnionOverlapRows.length,
        booster_overlap_sessions: [...new Set(
          activeCapsuleDuringBoosterRows.map((row) => row.session))].sort(),
        /* The measurement behind the recorded release failure: the plane is
         * cleared on every one of them, the erase is entered twice. */
        release_frame_detail: pickupReleaseRows.map((row) => ({
          session: row.session,
          frame: row.frame,
          booster_state: row.pickup_booster_state,
          erase_calls: row.pickup_erase_calls,
          draw_calls: row.pickup_draw_calls,
          plane_rows: row.pickup_plane_rows,
        })),
        rapid_frames: pickupRapidRows.length,
        pickup_events: pickupCollectRows.length,
        passed: RAPID_ONLY_ACCEPTED_WALL_CYCLES <= WEAPON_PICKUP_HARD_GATE_CYCLES &&
          RAPID_ONLY_ACCEPTED_HEADROOM_CYCLES >= WEAPON_PICKUP_MINIMUM_HEADROOM_CYCLES,
      },
      weapon_pickup_spread_shot: {
        baseline_wall_cycles: SPREAD_SHOT_BASELINE_WALL_CYCLES,
        baseline_physical_headroom: SPREAD_SHOT_BASELINE_HEADROOM_CYCLES,
        target_delta_cycles: SPREAD_SHOT_TARGET_DELTA_CYCLES,
        hard_delta_cycles: SPREAD_SHOT_HARD_DELTA_CYCLES,
        target_wall_cycles: SPREAD_SHOT_TARGET_GATE_CYCLES,
        maximum_wall_cycles: SPREAD_SHOT_HARD_GATE_CYCLES,
        minimum_physical_headroom: SPREAD_SHOT_MINIMUM_HEADROOM_CYCLES,
        measured_wall_cycles: SHIELD_BOOSTER_BASELINE_WALL_CYCLES,
        measured_physical_headroom: SHIELD_BOOSTER_BASELINE_HEADROOM_CYCLES,
        actual_delta_cycles: SHIELD_BOOSTER_BASELINE_WALL_CYCLES - SPREAD_SHOT_BASELINE_WALL_CYCLES,
        remaining_target_cycles: SPREAD_SHOT_TARGET_GATE_CYCLES - SHIELD_BOOSTER_BASELINE_WALL_CYCLES,
        remaining_hard_cycles: SPREAD_SHOT_HARD_GATE_CYCLES - SHIELD_BOOSTER_BASELINE_WALL_CYCLES,
        target_overrun_frames: 0,
        hard_overrun_frames: 0,
        rapid_frames: pickupRapidRows.length,
        spread_frames: pickupSpreadRows.length,
        pickup_events: pickupCollectRows.length,
        granted_booster_modes: pickupGrantedBoosterModes,
        // M5b-S4b.4: the same grants replay by replay - the rotation is a
        // game's, and every replay starts it on Rapid.
        granted_booster_modes_by_replay: pickupGrants.weapons.reduce((replays, row) => {
          if (replays.at(-1)?.session !== row.session) replays.push({ session: row.session, modes: [] });
          replays.at(-1).modes.push(row.pickup_booster_state);
          return replays;
        }, []),
        life_capsule_collections: pickupGrants.lives.map(({session, frame, slot1_type,
          pickup_booster_state}) => ({session, frame, type: slot1_type, continuing_booster: pickup_booster_state})),
        collected_states: pickupCollectRows.map((row) => row.pickup_state),
        spread_volley_frames: spreadVolleyRows.length,
        active_capsule_three_projectile_frames: activeCapsuleThreeProjectileRows.length,
        active_capsule_during_booster_frames: activeCapsuleDuringBoosterRows.length,
        worst_legal_capsule_three_projectiles: frameState(capsuleTripleHeaviest),
        passed: true,
      },
      weapon_pickup_shield: {
        baseline_wall_cycles: SHIELD_BOOSTER_BASELINE_WALL_CYCLES,
        baseline_physical_headroom: SHIELD_BOOSTER_BASELINE_HEADROOM_CYCLES,
        target_delta_cycles: SHIELD_BOOSTER_TARGET_DELTA_CYCLES,
        hard_delta_cycles: SHIELD_BOOSTER_HARD_DELTA_CYCLES,
        target_wall_cycles: SHIELD_BOOSTER_TARGET_GATE_CYCLES,
        maximum_wall_cycles: SHIELD_BOOSTER_HARD_GATE_CYCLES,
        minimum_physical_headroom: SHIELD_BOOSTER_MINIMUM_HEADROOM_CYCLES,
        measured_wall_cycles: heaviest.wall_cycles,
        measured_physical_headroom: PAL_FRAME_CYCLES - heaviest.wall_cycles,
        actual_delta_cycles: heaviest.wall_cycles - SHIELD_BOOSTER_BASELINE_WALL_CYCLES,
        remaining_target_cycles: SHIELD_BOOSTER_TARGET_GATE_CYCLES - heaviest.wall_cycles,
        remaining_hard_cycles: SHIELD_BOOSTER_HARD_GATE_CYCLES - heaviest.wall_cycles,
        target_overrun_frames: shieldBoosterTargetOverruns.length,
        hard_overrun_frames: shieldBoosterHardOverruns.length,
        shield_frames: pickupShieldRows.length,
        pickup_events: pickupCollectRows.length,
        passed: heaviest.wall_cycles <= SHIELD_BOOSTER_HARD_GATE_CYCLES &&
          PAL_FRAME_CYCLES - heaviest.wall_cycles >= SHIELD_BOOSTER_MINIMUM_HEADROOM_CYCLES &&
          shieldBoosterHardOverruns.length === 0 && deadlineOverruns.length === 0 &&
          allRows.every((row) => row.extra_vbi_boundaries === 0),
      },
      shield_preimplementation_baseline: {
        baseline_wall_cycles: SHIELD_BASELINE_WALL_CYCLES,
        maximum_wall_cycles: SHIELD_READY_MAXIMUM_WALL_CYCLES,
        minimum_physical_headroom: SHIELD_READY_MINIMUM_HEADROOM_CYCLES,
        required_recovery_cycles: SHIELD_READY_REQUIRED_RECOVERY_CYCLES,
        measured_wall_cycles: SPREAD_SHOT_BASELINE_WALL_CYCLES,
        measured_physical_headroom: SPREAD_SHOT_BASELINE_HEADROOM_CYCLES,
        recovered_cycles: SHIELD_BASELINE_WALL_CYCLES - SPREAD_SHOT_BASELINE_WALL_CYCLES,
        preserved_as_accepted_baseline: true,
        passed: true,
      },
      memory_integrity: {
        atr_frames: memoryIntegrityRows.length,
        duration_seconds_pal_per_artifact: memoryIntegrityRows.length / 50,
        pickup_rf_cycles: integrityCollections.length,
        dli_sequence_violations: dliSequenceViolations,
        maximum_dlis_per_host_frame: maximumDlisPerHostFrame,
        pause_sessions: [...new Set(integrityPauseRows.map((row) => row.session))].map((session) => {
          const row = integrityPauseRows.find((candidate) => candidate.session === session);
          return {
            session,
            timer_before: row.pause_timer_before,
            timer_after: row.pause_timer_after,
            engine_timer_before: row.pause_engine_timer_before,
            engine_timer_after: row.pause_engine_timer_after,
            engine_phase_before: row.pause_engine_phase_before,
            engine_phase_after: row.pause_engine_phase_after,
            paused_host_frames: row.pause_host_frames,
          };
        }),
        passed: dliSequenceViolations === 0 && maximumDlisPerHostFrame === 2,
      },
      capital_engine_regression: {
        sessions: engineSessionEvidence,
        restart_sessions: engineRestartEvidence,
        evidence: engineRuntimeEvidence,
        measured_frames: engineRows.length,
        restart_measured_frames: engineRestartRows.length,
        active_frames_per_phase: 8,
        full_cycle_frames: 16,
        full_cycle_hz_pal: 3.125,
        startup_phase: 0,
        phase_count: 2,
        first_dli_selects_active_list_offset: 3,
        screenshots_per_session: 150,
        passed: true,
      },
      measured_wall_cycles_dma_on: heaviest.wall_cycles,
      measured_physical_headroom: PAL_FRAME_CYCLES - heaviest.wall_cycles,
      deadline_overrun_frames: deadlineOverruns.length,
      missed_frames: deadlineOverruns.reduce((sum, row) => sum + row.missed_frames, 0),
      baseline_9040_deadline_overrun_frames: baselineDeadlineOverruns.length,
      baseline_9040_missed_frames:
        baselineDeadlineOverruns.reduce((sum, row) => sum + row.missed_frames, 0),
      targeted_deadline_overrun_frames: targetedDeadlineOverruns.length,
      targeted_missed_frames:
        targetedDeadlineOverruns.reduce((sum, row) => sum + row.missed_frames, 0),
      baseline_9040_active_frames_crossing_host_vbi:
        baselineRows.filter((row) => row.host_vbi_boundaries > 0).length,
      baseline_9040_host_vbi_boundary_crossings:
        baselineRows.reduce((sum, row) => sum + row.host_vbi_boundaries, 0),
      targeted_active_frames_crossing_host_vbi:
        targetedRows.filter((row) => row.host_vbi_boundaries > 0).length,
      targeted_host_vbi_boundary_crossings:
        targetedRows.reduce((sum, row) => sum + row.host_vbi_boundaries, 0),
      active_frames_crossing_host_vbi: allRows.filter((row) => row.host_vbi_boundaries > 0).length,
      host_vbi_boundary_crossings:
        allRows.reduce((sum, row) => sum + row.host_vbi_boundaries, 0),
      extra_vbi_boundaries: allRows.reduce((sum, row) => sum + row.extra_vbi_boundaries, 0),
      // The 286 behavioural clauses are not otherwise represented in this gate.
      // Before stage 1 a clause could only fail by throwing, which prevented the
      // report existing at all, so scripts/build.mjs treated the file's presence
      // as the pass signal. Now that a report is written on a run that had a
      // clause failure, gate.passed MUST carry those failures or that check
      // becomes unsound.
      behavioural_clause_failure_count: sessionFailures.length,
      behavioural_clause_failures: sessionFailures,
      // Published separately from `passed` so the tripwire can tell "this run
      // failed only the behavioural clauses already on the recorded-failure
      // list" from "this run also broke timing or the DLI sequence". `passed`
      // stays the conjunction of both; nothing about the build gate changes.
      timing_and_dli_passed: timingAndDliPassed,
      passed: sessionFailures.length === 0 && timingAndDliPassed,
    },
    instrumentation: {
      start_label: "main_loop_option_poll",
      start_semantics: "first instruction after wait_frame returns, before the released OPTION poll",
      end_label: "main_loop",
      end_semantics: "first instruction of the next wait_frame call",
      guest_instructions_added: 0,
      guest_cycles_added: 0,
      logging_during_measured_path: false,
      production_dma_ctl: 0x3e,
      production_nmi_en: 0x80,
      nmi_note: "The release deliberately enables both gameplay DLIs and leaves OS VBI NMI disabled; Atari800_nframes supplies the host/VBI boundary identifier.",
      raw_trace_directory: "build/runtime-wall-trace",
    },
    replay: {
      baseline_measured_frames: baselineRows.length,
      targeted_measured_frames: targetedRows.length,
      parallax_cadence_measured_frames: cadenceRows.length,
      fighter_flash_measured_frames: fighterFlashRows.length,
      debris_effects_measured_frames: debrisEffectsRows.length,
      weapon_pickup_measured_frames: weaponPickupRows.length,
      director_completion_measured_frames: directorCompletionRows.length,
      memory_integrity_measured_frames: memoryIntegrityRows.length,
      engine_startup_measured_frames: engineRows.length,
      engine_restart_measured_frames: engineRestartRows.length,
      input: "production frontend/options handlers followed by deterministic held-FIRE neutral/sweep/evasive/hunt joystick policies",
      sessions: summaries,
      baseline_heaviest: frameState(baselineHeaviest),
      targeted_reference_heaviest: frameState(targetedReferenceHeaviest),
      targeted_heaviest: frameState(targetedHeaviest),
    },
    coverage: {
      world_near_with_far_erase: coverageRecord(allRows,
        (row) => (row.events & (1 << 0)) !== 0 && (row.events & (1 << 1)) !== 0 &&
          (row.events & (1 << 10)) !== 0 && (row.events & (1 << 11)) !== 0),
      hull_event: coverageRecord(allRows, (row) => (row.events & (1 << 2)) !== 0),
      director_world_row: coverageRecord(directorWorldRows, () => true),
      director_request: coverageRecord(directorRequestRows, () => true),
      director_sparse_event: coverageRecord(directorEventRows, () => true),
      director_level_complete: {
        observed: true,
        session: hardDirectorCompletion.session,
        // M5b-S3: the level ends in its boss (see the clause).
        boss_sector: hardDirectorCompletion.boss_sector,
        boss_entry_frame: hardDirectorCompletion.boss_entry_frame,
        boss_entry_host_frames: hardDirectorCompletion.boss_entry_host_frames,
        boss_engaged_frame: hardDirectorCompletion.boss_engaged_frame,
        boss_defeated_frame: hardDirectorCompletion.boss_defeated_frame,
        boss_hold_frame: hardDirectorCompletion.boss_hold_frame,
        boss_terminal_through_frame: hardDirectorCompletion.boss_terminal_through_frame,
        natural_difficulty_sessions: directorCompletionEvidence,
      },
      // feat/boss-escort-flow (owner answer 6): the left-edge guard's record.
      boss_edge_guard: sessionsToRun.find((session) => session.edgeGuard !== undefined)?.edgeGuardRecord ?? null,
      // feat/boss-art (variant B, decision AV): the row-switch clause's record,
      // one entry per fight, including later levels of a campaign replay.
      boss_row_switches: {
        clause: "every band frame (phase 0 and phase 1 ran: drawn to the band's end) shows exactly its region's " +
          "row switches, each on its row's first line, " +
          `its colour stores done by cycle ${ROW_SWITCH_LANDING_MAX_CYCLE}`,
        landing_max_cycle_bound: ROW_SWITCH_LANDING_MAX_CYCLE,
        sessions: sessionsToRun.flatMap((session) => (session.rowSwitchFights ?? [])
          .filter(Boolean).map((fight) => ({ session: session.id, ...fight }))),
      },
      // fix/smoke-2026-10-07 (owner decision of 2026-10-08): the record of the
      // re-targeted clause, which replaced heaviest_frame_includes_director_work.
      director_heaviest_frame: {
        clause: "the heaviest frame with a Director request, event or world-row tick fits the gates: fence margin >= 500, DMA-on <= 32,568",
        director_frames: directorHeaviest.directorFrames,
        fence_margin_cycles: directorHeaviest.margin,
        passed: directorHeaviest.held,
        frame: frameState(directorHeaviest.heaviest),
        global_heaviest_has_director_event: (heaviest.events & ((1 << 20) | (1 << 21) | (1 << 22))) !== 0,
      },
      boss_entry_debris: bossEntryDebris,
      boss_entry_black_frames: bossEntryBlackFramesCoverage,
      boss_entry_hud: bossEntryHud,
      slot_f_writes: slotFWrites,
      ...(windowTailWrites === null ? {} : { window_tail_writes: windowTailWrites }),
      hud_row_writers: hudRowWriters,
      light_archetypes: {
        clause: "L1 a live Interceptor Light; L2 two or more Lights live at once; L3 no Heavy live in a " +
          "swarm sector; L4 at most one live Light in an elite sector; L5 a variant (a) formation flies " +
          "with its Interceptor - each over a non-empty subject, boss rows apart",
        sectors_by_level: Object.fromEntries(lightSectors),
        held: lights.held,
        failures: lights.failures,
        clauses: lights.clauses,
        maximum_live_lights: lights.maximumLiveLights,
      },
      active_muzzles: coverageRecord(allRows, (row) => row.active_muzzles > 0),
      maximum_projectile_pool: {
        scope: "combined active PlayerFighter and Interceptor fighter-projectile slots in legal Atari800 replays",
        combined_physical_capacity: 10,
        maximum_combined_active_observed:
          maxOf(allRows, (row) => row.projectiles),
        full_combined_capacity_observed:
          allRows.some((row) => row.projectiles === 10),
        full_combined_capacity_matching_frames:
          allRows.filter((row) => row.projectiles === 10).length,
        heaviest_at_full_combined_capacity:
          allRows.some((row) => row.projectiles === 10)
            ? frameState(maximumRow(allRows.filter((row) => row.projectiles === 10),
              (row) => row.wall_cycles))
            : null,
        component_physical_capacities: {
          player_fighter: 5,
          interceptor: 5,
        },
        evidence_note: allRows.some((row) => row.projectiles === 10)
          ? "The physical 10-slot PairShot allocation was reached by a legal replay; 10/10 is observed rather than inferred or artificially seeded."
          : "The combined capacity is physical; the report does not claim a full state unless a legal replay actually observes it.",
      },
      broadside_projectiles: {
        ...coverageRecord(allRows, (row) => maximumBroadside > 0 &&
          row.broadside === maximumBroadside),
        maximum_observed: maximumBroadside,
        pool_capacity: 3,
        release_source_turrets: 2,
        three_slot_legal_coincidence_observed: maximumBroadside === 3,
        classification: maximumBroadside > 0
          ? "observed through the production scheduler during the natural first capital-section pass on EASY, MEDIUM, and HARD; no phase, world row, muzzle, projectile, object, or intensity state was seeded"
          : "not observed",
      },
      live_heavy_formation: coverageRecord(allRows, (row) => row.live_heavy_formation !== 0),
      fighter_explosion: coverageRecord(allRows, (row) => row.fighter_explosion !== 0),
      capital_explosion: coverageRecord(allRows, (row) => row.capital_explosion !== 0),
      music_with_sfx_preemption: coverageRecord(allRows, (row) => row.music_active !== 0 &&
        (row.fire_sfx !== 0 || row.hit_sfx !== 0 || row.capital_sfx !== 0)),
      debris_empty_path: coverageRecord(allRows, (row) => row.entity_active === 0 &&
        (row.events & (1 << 7)) === 0),
      debris_one_active: coverageRecord(allRows, (row) =>
        (row.entity_active_mask & 1) !== 0),
      debris_spawn: coverageRecord(allRows, (row) => (row.events & (1 << 7)) !== 0),
      debris_contact: coverageRecord(allRows, (row) => (row.events & (1 << 8)) !== 0),
      debris_despawn: coverageRecord(allRows, (row) => (row.events & (1 << 9)) !== 0),
      debris_shot: coverageRecord(allRows, (row) => (row.events & (1 << 12)) !== 0),
      debris_destruction_effects: {
        ...coverageRecord(fullEffectRows, () => true),
        spawner_frames: effectSpawnRows.length,
        active_frames: fullEffectRows.length,
        active_mask: 0x1f,
        active_count: 5,
        spawn_updated_and_rendered: effectSpawnRows.every((row) =>
          (row.events & ((1 << 15) | (1 << 16))) === ((1 << 15) | (1 << 16))),
        following_frame_erase_observed: fullEffectRows.some((row) =>
          (row.events & (1 << 14)) !== 0),
        post_capital_spawn_observed: effectSpawnRows.some((row) => row.sector_state === 7),
      },
      interceptor_breakup_effects: {
        ...coverageRecord(interceptorKillRows, () => true),
        kill_frames: interceptorKillRows.length,
        character_materializer_frames: interceptorBreakupRows.length,
        character_writes: allRows.reduce((sum, row) => sum + row.raider_character_writes, 0),
        transient_allocations: allRows.reduce((sum, row) =>
          sum + row.raider_transient_allocations, 0),
        slot0_activations: allRows.reduce((sum, row) =>
          sum + row.raider_slot0_activations, 0),
        active_mask: 0,
        active_count: 0,
        flying_fragment_count: 0,
        black_background_pairs: interceptorKillBackgroundSamples.length,
      },
      weapon_pickup_rapid_fire: {
        qualified_kills: pickupQualifiedKillRows.map((row) => frameState(row)),
        pending: coverageRecord(pickupPendingRows, () => true),
        active: coverageRecord(pickupActiveRows, () => true),
        collected: pickupCollectRows.map((row) => frameState(row)),
        rapid: coverageRecord(pickupRapidRows, () => true),
        screenshot: {
          path: path.relative(rootDirectory, pickupScreenshotPath),
          bytes: fs.statSync(pickupScreenshotPath).size,
          sha256: sha256(fs.readFileSync(pickupScreenshotPath)),
          capture_frame: pickupScreenshotRow.frame,
          capture_host_frame: pickupScreenshotRow.end_host_frame,
          capture_state: frameState(pickupScreenshotRow),
          first_visible_frame: pickupActiveRows.find((row) =>
            row.pickup_plane_rows === 16 && row.effect_active_count === 0)?.frame,
        },
        yellow_projectiles: {
          ...coverageRecord(rapidProjectileRows, () => true),
          player_fighter_screen_code_frames: rapidProjectileVisibleRows.length,
          other_code_or_occluded_frames:
            rapidProjectileRows.length - rapidProjectileVisibleRows.length,
          player_fighter_screen_code_percent:
            Math.round(rapidProjectileVisibleRows.length * 10_000 /
              rapidProjectileRows.length) / 100,
          screen_code_minimum: Math.min(...rapidProjectileVisibleRows.map((row) =>
            row.rapid_projectile_screen_code)),
          screen_code_maximum: Math.max(...rapidProjectileVisibleRows.map((row) =>
            row.rapid_projectile_screen_code)),
          all_screen_codes_select_colpf2: rapidProjectileVisibleRows.every((row) =>
            (row.rapid_projectile_screen_code & 0x80) === 0),
          colour_register: "COLPF2",
          // The asset's own byte (plasma FX: mint $AE since 2026-10-06).
          colour_value: JSON.parse(fs.readFileSync(path.join(rootDirectory,
            manifest.fighterWeapons.source), "utf8")).player_fighter.colourValue,
          screenshot: {
            path: path.relative(rootDirectory, rapidScreenshotPath),
            bytes: fs.statSync(rapidScreenshotPath).size,
            sha256: sha256(fs.readFileSync(rapidScreenshotPath)),
            capture_frame: rapidScreenshotRow.frame,
            capture_host_frame: rapidScreenshotRow.end_host_frame,
            capture_state: frameState(rapidScreenshotRow),
          },
        },
      },
      weapon_pickup_spread_shot: {
        life_capsule_collections: pickupGrants.lives.map(({session, frame, slot1_type,
          pickup_booster_state}) => ({session, frame, type: slot1_type, continuing_booster: pickup_booster_state})),
        collected_states: pickupCollectRows.map((row) => row.pickup_state),
        spread: coverageRecord(pickupSpreadRows, () => true),
        logical_three_projectile_volley: coverageRecord(spreadVolleyRows, () => true),
        screenshot: {
          path: path.relative(rootDirectory, spreadScreenshotPath),
          bytes: fs.statSync(spreadScreenshotPath).size,
          sha256: sha256(fs.readFileSync(spreadScreenshotPath)),
          capture_frame: spreadScreenshotRow.frame,
          capture_host_frame: spreadScreenshotRow.end_host_frame,
          capture_state: frameState(spreadScreenshotRow),
        },
        active_capsule_with_three_player_fighter_projectiles:
          coverageRecord(activeCapsuleThreeProjectileRows, () => true),
        active_capsule_during_booster:
          coverageRecord(activeCapsuleDuringBoosterRows, () => true),
        worst_legal_capsule_three_projectiles: frameState(capsuleTripleHeaviest),
      },
      weapon_pickup_shield: {
        shield: coverageRecord(pickupShieldRows, () => true),
        exact_initial_timer_observed: pickupShieldRows.some((row) =>
          row.pickup_timer_lo === 0x2c && row.pickup_timer_hi === 1),
        player_fighter_colour_phase_source: "authoritative 300-frame booster timer bit 3",
      },
      debris_shot_post_capital: coverageRecord(allRows, (row) =>
        row.sector_state === 7 && (row.events & (1 << 12)) !== 0),
      debris_bottom_despawn: coverageRecord(allRows, (row) =>
        (row.events & (1 << 9)) !== 0 &&
          (row.events & ((1 << 8) | (1 << 12))) === 0),
      debris_post_capital_sector: coverageRecord(allRows, (row) =>
        row.sector_state === 7 && (row.entity_active_mask & 1) !== 0),
      post_capital_transition: postCapitalTransition,
      parallax_cadence: parallaxCadence,
      debris_vertical_cadence: {
        observed: verticalCadence.invalid_transitions === 0,
        ...verticalCadence,
      },
      debris_visual_variants: {
        observed: observedVariants.length === 2,
        values: observedVariants,
      },
      debris_tumbling_phases: {
        observed: observedPhases.length === 2,
        values: observedPhases,
      },
      debris_trajectories: {
        observed: observedTrajectories.length === 3,
        vx_signed_hpos: observedTrajectories,
      },
      fighter_colour_flash: flashRegisterCoverage,
      accepted_shot_fire_sound: {
        observed: fireSoundCoverage.held,
        accepted_shot_frames: fireSoundCoverage.accepted,
        violations: fireSoundCoverage.violations.length,
      },
    },
    ten_heaviest_frames_in_9040_replay: topTenBaseline,
    five_heaviest_frames_scope: "all measured legal runtime replays",
    five_heaviest_frames: topFiveAll.map((frame) => ({
      session: frame.session,
      frame: frame.frame,
      wall_cycles: frame.wall_cycles,
      physical_headroom: frame.physical_headroom,
    })),
    limitations: [
      "This is exact emulated ANTIC master-clock timing for Atari800 7.1.2, not an electrical measurement from a physical 65XE.",
      "The bounded deterministic replay is reproducible coverage, not a proof over every possible joystick history.",
      "Atari800 host-frame boundaries occur at the PAL frame wrap; the gameplay scheduler synchronises at VCOUNT $70, so missed_frames is derived from the exact next start host-frame ID.",
      "The release enables DLI NMI ($80), not OS VBI NMI ($40); enabling OS VBI would change the accepted production runtime.",
    ],
  };

  fs.writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Measured DMA-on maximum: ${report.semantics.measured_wall_cycles_dma_on} cycles`);
  console.log(`Measured physical headroom: ${report.semantics.measured_physical_headroom} cycles`);
  console.log(`Deadline overruns: ${report.gate.deadline_overrun_frames}; ` +
    `missed frames: ${report.gate.missed_frames}`);
  console.log(`Report: ${path.relative(rootDirectory, reportPath)}`);
  if (!report.gate.passed) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
