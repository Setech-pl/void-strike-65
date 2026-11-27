// MEASUREMENT. M8 T1 (docs/plans/m8-balance.md §6 T1): the campaign's balance
// baseline per level and difficulty, read from the natural campaign-win-N
// replays (the sweep bot on the road, the aiming bot at the boss, lives held):
//
//   node scripts/build.mjs --campaign-start=N
//   VS65_CAMPAIGN_WIN_DIFFICULTY=D node scripts/runtime-wall-trace.mjs --artifacts=build/campaign-start-N-s0 \
//     --only-session=campaign-win-N --atari800-source=build/atari800-trace
//   node scripts/measure-campaign-balance.mjs [--json] [--write=<file>] <route dir> [...]
//
// A route directory holds the replay's campaign-win-N.csv (or .csv.gz) and its
// campaign-win-N-focused-run.json (the boss transitions and the level-end
// summary; a -summary.jsonl beside the CSV is read when the report has no
// transitions). D is 0 EASY, 1 MEDIUM (PILOT, the default), 2 HARD.
//
// MEASURED per route and per sector (the director_sector rows, the boss sector
// split at its entry into its run-in and the fight):
//   entry frame         the sector's first trace row (gameplay frames from the
//                       level's first; the boss entry's WARNING row included);
//   time to boss        the boss entry row / 50;
//   boss fight          engaged row to the defeat, in rows (as
//                       scripts/measure-boss-danger.mjs counts them): raw
//                       seconds = rows / 50, §AH seconds = rows x main's plain
//                       sweep / main's aiming bot, per difficulty, / 50;
//   deaths, hits        rows whose player_lives_after / player_health_after
//                       drop (the replay holds the lives, so the game goes on);
//   score               packed BCD score_lo/score_hi at the sector's first and
//                       last row; the route's final score is the summary's
//                       (boss bonus and the boss's own points included);
//   PAL audit           scripts/pal-timing-audit.mjs over the rows: DMA-on
//                       peak, rows over the 31,500 target and the 32,568 gate,
//                       worst line-238 fence margin, distinct misses.
// The campaign totals add the levels' routes. Each route starts at score 0, so
// the full-campaign score is their sum (VS65-133: five digits since VS65-57 -
// score_top above the packed BCD lo/hi - so a sum past 99,999 wraps).
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

import { auditSamples, auditSession, TARGET_CYCLES, HARD_GATE_CYCLES } from "./pal-timing-audit.mjs";
import { bossDefeat, readBossTransitions } from "./boss-trace-completion.mjs";
import { PLAIN_MAIN, AIM_MAIN } from "./measure-boss-danger.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FRAMES_PER_SECOND = 50;
const SCORE_WRAP = 100_000;
const DIFFICULTIES = ["EASY", "MEDIUM", "HARD"];
const round1 = (x) => Math.round(x * 10) / 10;

export function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.length > 0);
  const header = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    const row = {};
    header.forEach((name, i) => { row[name] = /^-?\d+$/.test(cells[i]) ? Number(cells[i]) : cells[i]; });
    return row;
  });
}

const readText = (file) => file.endsWith(".gz") ? zlib.gunzipSync(fs.readFileSync(file)).toString("utf8")
  : fs.readFileSync(file, "utf8");
// Packed BCD, four digits.
export const bcd = (lo, hi) => [hi >> 4, hi & 15, lo >> 4, lo & 15].reduce((n, d) => n * 10 + d, 0);
const rowScore = (row) => bcd(row.score_lo, row.score_hi) + 10_000 * (row.score_top ?? 0);

// The level's sectors as the build composes them (campaign.json's
// openingSector in front, a template name resolved): S swarm, E elite,
// C capital, A asteroid, B boss, with the authored rows.
export function levelSectors(level) {
  const campaign = JSON.parse(fs.readFileSync(path.join(root, "assets/levels/campaign.json"), "utf8"));
  const entry = campaign.levels.find((l) => l.id === level);
  const source = JSON.parse(fs.readFileSync(path.join(root, "assets/levels", entry.source), "utf8"));
  const sectors = [...(entry.openingSector === undefined ? [] : [entry.openingSector]), ...source.sectors]
    .map((s) => typeof s === "string" ? campaign.sectorTemplates[s] : s);
  return {
    boss: entry.boss, tier: entry.tier,
    sectors: sectors.map((s) => ({
      kind: { swarm: "S", elite: "E", asteroid: "A" }[s.subtype] ?? s.kind[0].toUpperCase(),
      rows: s.rows ?? null,
    })),
  };
}

function routeFiles(dir) {
  const csv = fs.readdirSync(dir).find((f) => /^campaign-win-\d+\.csv(\.gz)?$/.test(f));
  if (csv === undefined) throw new Error(`${dir}: no campaign-win-N.csv(.gz)`);
  const id = csv.replace(/\.csv(\.gz)?$/, "");
  const report = path.join(dir, `${id}-focused-run.json`);
  if (!fs.existsSync(report)) throw new Error(`${dir}: no ${id}-focused-run.json`);
  return { id, csv: path.join(dir, csv), report };
}

export function measureRoute(dir) {
  const { id, csv, report } = routeFiles(dir);
  const level = Number(/(\d+)$/.exec(id)[1]);
  const focused = JSON.parse(fs.readFileSync(report, "utf8"));
  const session = focused.sessions.find((s) => s.id === id);
  if (session === undefined) throw new Error(`${report}: no session ${id}`);
  const difficulty = session.difficulty;
  const all = parseCsv(readText(csv));
  // The boss entry's row (the WARNING screen and its read, display off) is a
  // transition the harness sets aside: no frame gate or sector counts it.
  const entry = all.find((r) => r.boss_entry === 1);
  const rows = all.filter((r) => r.boss_entry !== 1);
  const transitions = session.boss_transitions?.length ? session.boss_transitions
    : readBossTransitions(csv.replace(/\.gz$/, ""));
  const audit = auditSession(id, rows);
  const margin = new Map(auditSamples(id, rows).samples.map((s) => [s.frame, s.fence_margin_cycles]));

  const engaged = rows.find((r) => r.boss_state === 1);
  const chain = bossDefeat(rows, transitions);
  const fightRows = engaged === undefined ? [] : rows.filter((r) => r.frame >= engaged.frame &&
    (chain === undefined || r.frame < chain.frame));
  const fightFrames = fightRows.length;
  const defeat = transitions.find((t) => t.stage === "defeat");

  // Per sector, in the order flown (the boss sector's figures include its fight).
  const { boss, tier, sectors: authored } = levelSectors(level);
  const parts = [];
  for (const row of rows) {
    const key = row.director_sector;
    let part = parts.at(-1);
    if (part?.key !== key) {
      const s = authored[row.director_sector];
      part = { key, sector: row.director_sector, kind: s?.kind ?? "?", rows: s?.rows ?? null,
        entryFrame: row.frame, frames: 0, peak: 0, overTarget: 0, overHardGate: 0, fenceMargin: null,
        deaths: 0, hits: 0, scoreIn: rowScore(row), scoreOut: rowScore(row) };
      parts.push(part);
    }
    part.frames += 1;
    part.peak = Math.max(part.peak, row.wall_cycles);
    if (row.wall_cycles > TARGET_CYCLES) part.overTarget += 1;
    if (row.wall_cycles > HARD_GATE_CYCLES) part.overHardGate += 1;
    const m = margin.get(row.frame);
    if (m != null && (part.fenceMargin === null || m < part.fenceMargin)) part.fenceMargin = m;
    if (row.player_lives_after < row.player_lives) part.deaths += 1;
    if (row.player_health_after < row.player_health) part.hits += 1;
    part.scoreOut = rowScore(row);
  }
  const sectors = parts.map(({ key, scoreIn, scoreOut, ...p }) => ({ ...p,
    seconds: round1(p.frames / FRAMES_PER_SECOND), points: (scoreOut - scoreIn + SCORE_WRAP) % SCORE_WRAP }));

  const summary = session.level_summary?.level_end_summary;
  const bossRows = rows.filter((r) => r.boss_state >= 1);
  return {
    route: id, level, boss, tier, difficulty, difficultyName: DIFFICULTIES[difficulty], policy: session.policy,
    atrSha256: focused.artifact_sha256?.["void-strike-65.atr"]?.sha256 ?? null,
    frames: rows.length, seconds: round1(rows.length / FRAMES_PER_SECOND),
    bossEntryFrame: entry?.frame ?? null,
    timeToBossSeconds: entry === undefined ? null : round1(entry.frame / FRAMES_PER_SECOND),
    bossLoadHostFrames: entry === undefined ? null : entry.next_start_host_frame - entry.start_host_frame,
    fight: {
      finished: chain !== undefined, frames: fightFrames, clock: defeat?.fight_clock ?? null,
      rawSeconds: round1(fightFrames / FRAMES_PER_SECOND),
      ahSeconds: chain === undefined ? null
        : Math.round(fightFrames * PLAIN_MAIN[difficulty] / AIM_MAIN[difficulty] / 5) / 10,
      deaths: fightRows.filter((r) => r.player_lives_after < r.player_lives).length,
      hits: fightRows.filter((r) => r.player_health_after < r.player_health).length,
    },
    deaths: sectors.reduce((n, s) => n + s.deaths, 0),
    hits: sectors.reduce((n, s) => n + s.hits, 0),
    score: summary === undefined ? null : Number(summary.score),
    summary: summary === undefined ? null : {
      outcome: summary.outcome, score: summary.score, bossBonus: summary.boss_bonus, kills: summary.kills,
      percent: summary.percent, time: summary.time, activeFrames: summary.active_frames, grade: summary.grade,
    },
    pal: {
      peak: audit.maximum_wall_cycles, overTarget: audit.rows_over_target, overHardGate: audit.rows_over_hard_gate,
      fenceMargin: audit.worst_fence_margin_cycles, fenceMarginFrame: audit.worst_fence_margin_frame,
      misses: audit.distinct_miss_events, bossPhasePeak: bossRows.length ? Math.max(...bossRows.map((r) => r.wall_cycles)) : null,
      passed: audit.passed,
    },
    sectors,
  };
}

// Per difficulty: the campaign's length, its worst frame and its score, the
// running sum level by level and where it first passes 9,999.
export function summarize(routes) {
  return [0, 1, 2].map((difficulty) => {
    const set = routes.filter((r) => r.difficulty === difficulty).sort((a, b) => a.level - b.level);
    if (set.length === 0) return null;
    let running = 0;
    let firstWrapLevel = null;
    const cumulative = set.map((r) => {
      running += r.score ?? 0;
      if (firstWrapLevel === null && running >= SCORE_WRAP) firstWrapLevel = r.level;
      return { level: r.level, score: r.score, total: running };
    });
    return {
      difficulty, difficultyName: DIFFICULTIES[difficulty], levels: set.map((r) => r.level),
      seconds: round1(set.reduce((n, r) => n + r.seconds, 0)),
      fightRawSeconds: round1(set.reduce((n, r) => n + r.fight.rawSeconds, 0)),
      deaths: set.reduce((n, r) => n + r.deaths, 0),
      peak: Math.max(...set.map((r) => r.pal.peak)),
      worstFenceMargin: Math.min(...set.map((r) => r.pal.fenceMargin)),
      misses: set.reduce((n, r) => n + r.pal.misses, 0),
      score: running, scoreShown: running % SCORE_WRAP, wraps: Math.floor(running / SCORE_WRAP), firstWrapLevel, cumulative,
    };
  }).filter(Boolean);
}

export function formatRoute(r) {
  const f = r.fight;
  return `L${String(r.level).padEnd(2)} ${r.difficultyName.padEnd(6)} ${r.boss.padEnd(8)} t${r.tier} ` +
    `${String(r.frames).padStart(6)} f ${String(r.seconds).padStart(6)} s  boss@${r.timeToBossSeconds} s  ` +
    `fight ${f.rawSeconds} raw / ${f.ahSeconds ?? "unfinished"} AH  deaths ${r.deaths} (boss ${f.deaths})  ` +
    `score ${r.score}  peak ${r.pal.peak} >${TARGET_CYCLES} ${r.pal.overTarget} margin ${r.pal.fenceMargin} ` +
    `misses ${r.pal.misses} boss-phase ${r.pal.bossPhasePeak} load ${r.bossLoadHostFrames}`;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  const write = argv.find((a) => a.startsWith("--write="))?.slice("--write=".length);
  // A route copied from an earlier task's run carries a SOURCE.txt naming it.
  const routes = argv.filter((a) => !a.startsWith("--")).map((dir) => {
    const source = path.join(dir, "SOURCE.txt");
    return { ...measureRoute(dir), source: fs.existsSync(source) ? fs.readFileSync(source, "utf8").trim() : "this run" };
  }).sort((a, b) => a.difficulty - b.difficulty || a.level - b.level);
  const campaign = summarize(routes);
  if (argv.includes("--json")) console.log(JSON.stringify({ routes, campaign }, null, 1));
  else {
    for (const r of routes) {
      console.log(formatRoute(r));
      for (const s of r.sectors) {
        console.log(`    s${s.sector} ${s.kind.padEnd(10)} rows ${String(s.rows ?? "-").padStart(4)} entry ${String(s.entryFrame).padStart(6)} ` +
          `${String(s.seconds).padStart(6)} s  deaths ${s.deaths} hits ${s.hits} points ${s.points}  peak ${s.peak} ` +
          `>${TARGET_CYCLES} ${s.overTarget} margin ${s.fenceMargin}`);
      }
    }
    for (const c of campaign) {
      console.log(`${c.difficultyName} campaign (levels ${c.levels.join(",")}): ${c.seconds} s, fights ${c.fightRawSeconds} raw s, ` +
        `deaths ${c.deaths}, peak ${c.peak}, worst margin ${c.worstFenceMargin}, misses ${c.misses}, ` +
        `score ${c.score} (shown ${String(c.scoreShown).padStart(5, "0")}, wraps ${c.wraps}, first past 99,999 at L${c.firstWrapLevel ?? "-"})`);
    }
  }
  if (write !== undefined) {
    const evidence = { generated: `scripts/measure-campaign-balance.mjs --write=${write} <route dirs>`, routes, campaign };
    fs.writeFileSync(path.resolve(write), `${JSON.stringify(evidence, null, 1)}\n`);
    console.log(`wrote ${write}`);
  }
}
