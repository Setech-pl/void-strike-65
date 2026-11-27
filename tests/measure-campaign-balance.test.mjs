// M8 T1 (VS65-47): scripts/measure-campaign-balance.mjs on a saved replay -
// level 1's natural MEDIUM campaign-win-1 (integration/m7-final b01e178, the
// CSV cut to the columns the script reads, the focused report to its session).
// The figures are the harness's own for that replay (VS65-40's table).
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bcd, measureRoute, summarize } from "../scripts/measure-campaign-balance.mjs";

const fixture = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "campaign-balance");

test("the route's frames and PAL audit match the harness's", () => {
  const r = measureRoute(fixture);
  assert.equal(r.route, "campaign-win-1");
  assert.equal(r.difficulty, 1);
  assert.equal(r.frames, 3866, "the boss entry's row is set aside, as the harness sets it aside");
  assert.deepEqual(r.pal, { peak: 31361, overTarget: 0, overHardGate: 0, fenceMargin: 3247, fenceMarginFrame: r.pal.fenceMarginFrame,
    misses: 0, bossPhasePeak: 30011, passed: true });
  assert.equal(r.bossLoadHostFrames, 325);
});

test("the boss fight is timed from the engaged row to the checked defeat", () => {
  const r = measureRoute(fixture);
  assert.equal(r.bossEntryFrame, 2954);
  assert.equal(r.timeToBossSeconds, 59.1);
  assert.equal(r.fight.finished, true);
  assert.equal(r.fight.clock, 913);
  assert.ok(Math.abs(r.fight.frames - r.fight.clock) <= 1, "rows and the fight clock agree");
  assert.equal(r.fight.rawSeconds, 18.2);
  // §AH on MEDIUM: rows x 4,612 / 2,231 / 50.
  assert.equal(r.fight.ahSeconds, Math.round(r.fight.frames * 4612 / 2231 / 5) / 10);
});

test("sectors follow the level's authored order and add up to the route", () => {
  const r = measureRoute(fixture);
  assert.deepEqual(r.sectors.map((s) => s.kind), ["E", "E", "C", "S", "B"]);
  assert.deepEqual(r.sectors.map((s) => s.entryFrame), [0, 604, 873, 2082, 2953]);
  assert.equal(r.sectors.reduce((n, s) => n + s.frames, 0), r.frames);
  assert.equal(Math.max(...r.sectors.map((s) => s.peak)), r.pal.peak);
  assert.equal(Math.min(...r.sectors.map((s) => s.fenceMargin)), r.pal.fenceMargin);
  assert.equal(r.deaths, r.sectors.reduce((n, s) => n + s.deaths, 0));
  assert.equal(r.sectors.at(-1).deaths, r.fight.deaths, "the boss sector's run-in has no deaths");
});

test("the score is the summary's, the sectors' points the BCD score's steps", () => {
  const r = measureRoute(fixture);
  assert.equal(r.score, 2700);
  assert.equal(r.summary.bossBonus, 2000);
  assert.equal(r.summary.activeFrames, r.fight.clock, "the summary's time is the boss fight's clock");
  const points = r.sectors.reduce((n, s) => n + s.points, 0);
  assert.ok(points > 0 && points < r.score - r.summary.bossBonus + 1, `sector points ${points}`);
  assert.equal(bcd(0x40, 0x06), 640);
  assert.equal(bcd(0x99, 0x99), 9999);
});

// RE-PINNED VS65-133: the score has five digits (VS65-57), so it wraps past 99,999.
test("the campaign sum reports where the five-digit score first wraps", () => {
  const r = measureRoute(fixture);
  const routes = [1, 2, 3, 4].map((level) => ({ ...r, level, score: 30000 }));
  const [medium] = summarize(routes);
  assert.equal(medium.score, 120000);
  assert.equal(medium.scoreShown, 20000);
  assert.equal(medium.wraps, 1);
  assert.equal(medium.firstWrapLevel, 4);
  assert.deepEqual(medium.cumulative.map((c) => c.total), [30000, 60000, 90000, 120000]);
});
