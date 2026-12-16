// feat/boss-order-scale Phase B (the owner's decisions AX 1-6 and AW,
// docs/plans/boss-order-scale.md): the four bosses in the order easiest to
// hardest - the Blockade Breaker, the Void Citadel, the Siege Spine, the
// Bastion - by data (assets/graphics/boss-regions/order.json).
// RE-KEYED M8 T2 (docs/plans/m8-balance.md §4.1, the owner's answers of
// 2026-11-21): since the 2026-11-19 rotation every boss meets every tier
// (level N: boss (N - 1) % 4, tier (N - 1) / 4 + 1), so the curve is per
// (boss, tier) - one campaign level each - and difficulty:
//   - MEDIUM 92 / 102 / 112 / 122 s at tier 2 (AX 2's anchor, the full-HP
//     boss), tier 1 0.65x, tier 3 1.15x; EASY 0.8x and HARD 1.25x; +-10 % of
//     the target a cell (the three replays' spread);
//   - within a tier each boss longer than the one before it on MEDIUM and
//     HARD (on EASY a dip of up to 5 %), each boss longer at every tier step,
//     and EASY < MEDIUM < HARD in every cell;
//   - the danger rising in the boss order: the boss's own fire a minute on
//     the aiming bot, MEDIUM, within each tier (the escort's laser - the
//     shared Interceptor, decision AX 7 - reported apart in the evidence); the
//     Bastion's every hit about 18-20 a minute at tier 2 (tiers 1 and 3 are
//     reported, not held);
//   - every boss entry within the 350-host-frame limit (decision AY);
//   - each boss's colours keep the rules in its region (the ally steel's
//     hue, the b3 flash pair).
// The curve is the emulator's (scripts/measure-boss-curve.mjs: three replays
// a cell from three arrival states, two bots that only read memory and press
// the joystick), committed as docs/boss-curve.json and bound here to the
// boss data it was measured on.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { bossRegionDirectory, compileBossRegion, loadBossRegionDraft } from "../scripts/boss-assets.mjs";
import { regionRules } from "../scripts/boss-art-rules.mjs";
import { BOSSES, CELLS, curveInputsHash, routeStamp } from "../scripts/measure-boss-curve.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORDER_FILE = path.join(root, "assets", "graphics", "boss-regions", "order.json");
const CURVE_FILE = path.join(root, "docs", "boss-curve.json");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "build", "manifest.json"), "utf8"));
const NAMES = ["Blockade Breaker", "Void Citadel", "Siege Spine", "Bastion"];
// The owner's targets (m8-balance §4.1), seconds by the §AH rule.
const TIER_2_MEDIUM = [92, 102, 112, 122];
const TIER_SCALE = [0.65, 1, 1.15];
const DIFFICULTY_SCALE = [0.8, 1, 1.25];
const TARGET = (c) => TIER_2_MEDIUM[BOSSES.indexOf(c.boss)] * TIER_SCALE[c.tier - 1] * DIFFICULTY_SCALE[c.difficulty];
const TOLERANCE = 0.1;
const curve = () => JSON.parse(fs.readFileSync(CURVE_FILE, "utf8"));
const name = (c) => `L${c.level} ${c.boss} tier ${c.tier} ${"EMH"[c.difficulty]}`;
const cellOf = (cells, boss, tier, difficulty) =>
  cells.find((c) => c.boss === boss && c.tier === tier && c.difficulty === difficulty);

test("the order is data: region 1 Breaker, 2 Citadel, 3 Spine, 4 Bastion - on the built disk", () => {
  assert.ok(fs.existsSync(ORDER_FILE), "assets/graphics/boss-regions/order.json is missing");
  assert.deepEqual(JSON.parse(fs.readFileSync(ORDER_FILE, "utf8")).order, [1, 4, 3, 2]);
  assert.deepEqual(manifest.boss.order, [1, 4, 3, 2]);
  assert.deepEqual(manifest.boss.regions.map((r) => r.name.trim()), NAMES);
  // Each boss's block code goes with it: the well in region 2, the field in 3, the rails in 4.
  assert.deepEqual(manifest.boss.regions.map((r) => [!!r.gravity, !!r.field, !!r.rails]),
    [[false, false, false], [true, false, false], [false, true, false], [false, false, true]]);
});

test("each boss keeps the colour rules in its new region: no colour within 45 degrees of the ally steel, the flash pair >= 80", () => {
  const order = JSON.parse(fs.readFileSync(ORDER_FILE, "utf8")).order;
  order.forEach((source, slot) => {
    const result = regionRules(slot + 1, compileBossRegion(loadBossRegionDraft(bossRegionDirectory(root, source))));
    for (const row of result.rows) {
      assert.ok(row.ok, `region ${slot + 1} (${result.name}) row ${row.row}: ally ${row.worstAlly} deg, flash ${row.flash}`);
    }
  });
});

test("the curve evidence was measured on this data, three replays a cell, every fight finished", () => {
  assert.ok(fs.existsSync(CURVE_FILE), "docs/boss-curve.json is missing (node scripts/measure-boss-curve.mjs --run --report --write)");
  const evidence = curve();
  assert.equal(evidence.inputsSha256, curveInputsHash(), "the curve is stale: the boss data, a tier, a bossDef or a flown sector changed since");
  assert.deepEqual(evidence.order, [1, 4, 3, 2]);
  // One cell a campaign level and difficulty: 12 (boss, tier) pairs x 3.
  assert.equal(evidence.cells.length, 36);
  for (const cell of CELLS) {
    assert.equal(cell.boss, BOSSES[(cell.level - 1) % 4]);
    assert.equal(cell.tier, Math.floor((cell.level - 1) / 4) + 1);
    for (const difficulty of [0, 1, 2]) {
      const c = evidence.cells.find((e) => e.level === cell.level && e.difficulty === difficulty);
      assert.ok(c, `L${cell.level} ${"EMH"[difficulty]}: no cell`);
      assert.deepEqual([c.boss, c.tier, c.starts], [cell.boss, cell.tier, cell.starts], `${name(c)}: another route`);
      assert.equal(c.replays, 3, `${name(c)}: ${c.replays} replays`);
      assert.ok(c.finished, `${name(c)}: a fight did not finish`);
      // RE-GATED feat/boss-banners (owner decision AY): 350 (was 300, AV).
      for (const frames of [c.entryHostFrames, c.dodgeEntryHostFrames]) {
        assert.ok(frames > 0 && frames <= 350, `${name(c)}: the boss entry took ${frames} host frames (limit 350)`);
      }
    }
  }
});

// Owner decision 2026-12-08 ~23:00 (VS65-227, 2): the L6 Citadel tier 2
// ROOKIE exception (accepted at 71.6 s on 2026-12-07 ~19:15, VS65-216) is
// withdrawn - VS65-224 measured the cell at 75.7 s, inside its band. Every
// cell keeps the band again.
// Owner decision 2026-12-11 09:06 #2 (VS65-247; VS65-250 decision 2 option a,
// docs/decisions/2026-12-11-vs65-250-open-cells.md): the L9 Breaker tier 3
// ROOKIE fight is accepted at 95.2 s, over its 76.1-93.1 s band (fight
// variance after the Harpoon's wave). The exception is this cell alone, at
// its accepted value or nearer the band (never longer), never under the
// band's lower edge; in the boss-order steps it counts at its band's upper
// edge, so the step after it is judged as if the cell were in band.
const ACCEPTED_LONG = new Map([["L9 breaker tier 3 E", 95.2]]);
const ordered = (c) => (ACCEPTED_LONG.has(name(c)) ? Math.min(c.seconds, TARGET(c) * (1 + TOLERANCE)) : c.seconds);
// Owner decision 2026-12-16 (VS65-254, docs/decisions/2026-12-16-vs65-254-owner-decisions.md
// #5): at PLAYER_X_MAX 200 the tier-3 MEDIUM step L9 Breaker -> L10 Citadel is
// accepted at its measured values - both cells in band, the Citadel 108.1 s
// against the Breaker's 110.0 s. The step passes only while the Citadel is at
// least 108.1 s and the Breaker at most 110.0 s (or the step rises again).
const ACCEPTED_STEPS = new Map([["L10 citadel tier 3 M", { before: "L9 breaker tier 3 M", atLeast: 108.1, beforeAtMost: 110.0 }]]);
const acceptedStep = (c, before) => {
  const step = ACCEPTED_STEPS.get(name(c));
  return step !== undefined && step.before === name(before) && c.seconds >= step.atLeast && before.seconds <= step.beforeAtMost;
};
test("the fight's length meets the owner's target in every (boss, tier) and difficulty, and rises at every step", () => {
  const { cells } = curve();
  for (const [key, step] of ACCEPTED_STEPS) {
    assert.ok(cells.some((c) => name(c) === key) && cells.some((c) => name(c) === step.before), `the accepted step ${step.before} -> ${key} is in the curve`);
  }
  for (const key of ACCEPTED_LONG.keys()) {
    assert.ok(cells.some((c) => name(c) === key), `the accepted cell ${key} is in the curve`);
  }
  for (const c of [...cells].sort((a, b) => a.level - b.level || a.difficulty - b.difficulty)) {
    const target = TARGET(c);
    const accepted = ACCEPTED_LONG.get(name(c));
    if (accepted !== undefined && Math.abs(c.seconds - target) > target * TOLERANCE) {
      assert.ok(c.seconds <= accepted && c.seconds >= target * (1 - TOLERANCE),
        `${name(c)}: ${c.seconds} s, accepted at ${accepted} s (target ${target.toFixed(1)} +- ${(target * TOLERANCE).toFixed(1)})`);
      continue;
    }
    assert.ok(Math.abs(c.seconds - target) <= target * TOLERANCE,
      `${name(c)}: ${c.seconds} s, target ${target.toFixed(1)} +- ${(target * TOLERANCE).toFixed(1)}`);
  }
  for (const level of CELLS.map((cell) => cell.level)) {
    const row = cells.filter((c) => c.level === level).sort((a, b) => a.difficulty - b.difficulty);
    assert.ok(row[0].seconds < row[1].seconds && row[1].seconds < row[2].seconds,
      `L${level}: EASY / MEDIUM / HARD ${row.map((c) => c.seconds).join(" / ")} not rising`);
  }
  // Within a tier, in the boss order: MEDIUM and HARD rise strictly; on EASY a
  // step may fall by the replays' spread (5 %).
  for (const tier of [1, 2, 3]) {
    for (const difficulty of [0, 1, 2]) {
      for (let i = 1; i < BOSSES.length; i += 1) {
        const before = cellOf(cells, BOSSES[i - 1], tier, difficulty);
        const c = cellOf(cells, BOSSES[i], tier, difficulty);
        assert.ok(acceptedStep(c, before) || (difficulty === 0 ? c.seconds >= ordered(before) * 0.95 : c.seconds > ordered(before)),
          `${name(c)}: ${c.seconds} s not longer than ${name(before)}'s ${before.seconds} s`);
      }
    }
  }
  // Every boss longer at every tier step.
  for (const boss of BOSSES) {
    for (const difficulty of [0, 1, 2]) {
      for (const tier of [2, 3]) {
        const before = cellOf(cells, boss, tier - 1, difficulty);
        const c = cellOf(cells, boss, tier, difficulty);
        assert.ok(c.seconds > before.seconds, `${name(c)}: ${c.seconds} s not longer than ${name(before)}'s ${before.seconds} s`);
      }
    }
  }
});

// The danger rises by the boss's own fire (its guns' shots and its beams);
// every hit a minute includes the shared escort's laser (decision AX 7: no
// per-boss Interceptor). Both reported in the evidence. The Bastion's 17-21
// hits a minute is anchored to tier 2, the full-HP boss AX set it on.
// Owner decision (a), 2026-11-23: allow the tier-1 Citadel a 5% dip on PILOT.
const TIER_1_CITADEL_DANGER_FACTOR = 0.95;
test("the danger rises in the order of the bosses within each tier (MEDIUM, the aiming bot); the Bastion the hardest, not a wall", () => {
  const { cells } = curve();
  for (const tier of [1, 2, 3]) {
    for (let i = 1; i < BOSSES.length; i += 1) {
      const before = cellOf(cells, BOSSES[i - 1], tier, 1);
      const c = cellOf(cells, BOSSES[i], tier, 1);
      assert.ok(tier === 1 && c.boss === "citadel"
        ? c.aimBossFirePerMinute >= before.aimBossFirePerMinute * TIER_1_CITADEL_DANGER_FACTOR
        : c.aimBossFirePerMinute > before.aimBossFirePerMinute,
        `${name(c)}: ${c.aimHitsPerMinute} hits a minute (boss ${c.aimBossFirePerMinute}), ` +
        `not above ${name(before)}'s ${before.aimHitsPerMinute} (boss ${before.aimBossFirePerMinute})`);
    }
  }
  const bastion = cellOf(cells, "bastion", 2, 1);
  assert.ok(bastion.aimHitsPerMinute >= 17 && bastion.aimHitsPerMinute <= 21,
    `the Bastion at tier 2: ${bastion.aimHitsPerMinute} hits a minute on MEDIUM (target about 18-20)`);
});

// VS65-62 (M8 T3 after T5): the curve's replays start at the capital, the
// SPACE sector after it or the sector before the boss, and fly every sector
// from there to the boss, so those sectors' rows and composition set the
// arrival state at the fight. The T5 pacing trims moved six cells while the
// old hash (bossDef, tiers, order, modules only) kept VS65-52's curve "fresh".
// A change to a flown sector stales the curve; a change to a sector before
// the earliest start does not.
test("the curve's inputs cover every sector its replays fly: a pacing change there stales the curve", () => {
  const base = curveInputsHash();
  const campaignFile = JSON.parse(fs.readFileSync(path.join(root, "assets", "levels", "campaign.json"), "utf8"));
  for (const cell of CELLS) {
    const entry = campaignFile.levels.find((e) => e.id === cell.level);
    const offset = entry.openingSector === undefined ? 0 : 1;
    const sectorCount = JSON.parse(fs.readFileSync(path.join(root, "assets", "levels", cell.source), "utf8")).sectors.length;
    // Every flown sector: from the earliest start to the boss sector.
    for (let composed = cell.starts[0]; composed < sectorCount + offset; composed += 1) {
      const changed = curveInputsHash(readWith(cell.source, (s) => {
        s.sectors[composed - offset].rows = (s.sectors[composed - offset].rows ?? 0) + 8;
      }));
      assert.notEqual(changed, base, `L${cell.level} sector ${composed} (flown from s${cell.starts[0]}): a rows change does not stale the curve`);
    }
    const composition = curveInputsHash(readWith(cell.source, (s) => {
      s.sectors[cell.starts[0] - offset].archetypes = [...(s.sectors[cell.starts[0] - offset].archetypes ?? []), "probe"];
    }));
    assert.notEqual(composition, base, `L${cell.level} s${cell.starts[0]}: a composition change does not stale the curve`);
    // Not flown: a sector before the earliest start (comments are not inputs).
    if (cell.starts[0] - offset > 0) {
      assert.equal(curveInputsHash(readWith(cell.source, (s) => { s.sectors[0].rows += 8; })), base,
        `L${cell.level} sector ${offset}: not flown by any replay, yet it stales the curve`);
    }
    assert.equal(curveInputsHash(readWith(cell.source, (s) => { s.sectors[cell.starts[0] - offset]._ = "a comment"; })), base,
      `L${cell.level}: a comment key stales the curve`);
  }
});

// A reader of the repository's JSON with one level file changed in memory.
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
function readWith(source, change) {
  return (file) => {
    const value = readJson(file);
    if (file === `assets/levels/${source}`) change(value);
    return value;
  };
}

const citadel = CELLS.find((cell) => cell.level === 2);

function assertRouteInvalidated(before, after) {
  assert.notEqual(curveInputsHash(after), curveInputsHash(before), "flown route change must stale the curve");
  for (const start of citadel.starts) {
    assert.notEqual(routeStamp(citadel, start, after), routeStamp(citadel, start, before),
      `L2 s${start}: flown route change must stale the replay cache`);
  }
}

test("changing a flown capital hull invalidates the curve and every level route stamp", () => {
  assertRouteInvalidated(readJson, readWith(citadel.source, (source) => { source.hull.length = 2; }));
});

test("campaign sector composition and flown named templates invalidate the curve and route stamps", () => {
  const source = readJson(`assets/levels/${citadel.source}`);
  const space = source.sectors.findIndex((sector) => sector.kind === "capital") + 1;
  const withTemplate = (rows) => readWith("campaign.json", (campaign) => {
    const entry = campaign.levels.find((level) => level.id === citadel.level);
    entry.sectors = source.sectors.map((_, index) => index === space ? "probe" : index);
    campaign.sectorTemplates = { ...campaign.sectorTemplates, probe: { ...source.sectors[space], rows } };
  });
  assertRouteInvalidated(readJson, withTemplate(source.sectors[space].rows + 8));
  assertRouteInvalidated(withTemplate(source.sectors[space].rows + 8), withTemplate(source.sectors[space].rows + 16));
});
