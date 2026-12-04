// MEASUREMENT. feat/boss-order-scale Phase B (the owner's decision AX 2-6,
// docs/plans/boss-order-scale.md), re-keyed in M8 T2 (docs/plans/m8-balance.md
// §4.1 and §6 T2, the owner's answers of 2026-11-21): the boss fight's length
// per (boss, tier), measured on the emulator (the trace harness) and written
// as evidence, docs/boss-curve.json, which tests/boss-order-scale.test.mjs
// holds to the owner's targets.
//
//   node scripts/measure-boss-curve.mjs --run [--jobs=10] [--level=N[,M]] [--only=<route>[,<route>]] [--budget=S] [--reuse-builds]
//                                       [--bot=boss-aim] [--difficulty=1[,2]]   (M8 T3 tuning: a subset of a route's sessions)
//   node scripts/measure-boss-curve.mjs --report [--write]   the table (and docs/boss-curve.json)
//
// A cell is a campaign level (owner decision 2026-11-19: level N meets boss
// (N - 1) % 4 at tier (N - 1) / 4 + 1, so each level is exactly one (boss,
// tier)) x a difficulty. Each cell is measured three times, the retail level
// entered through --campaign-start=N:sector=M at three arrival states before
// its boss: the capital, the SPACE sector after it and the sector before the
// boss (levels 1-3 fly capital, SPACE, boss, so there the elite before the
// capital stands in for the third). The boss sector itself is no start: the
// aiming bot's road-to-boss switch never fires there. Two bots:
//   boss-aim                 the fight's length (the owner's rule, journal
//                            §AH: frames x main's plain sweep / main's aiming
//                            bot, per difficulty, / 50) and its hits a minute;
//   boss-aim-careful-dodge   the same bot leaving every warned beam.
// The bots read the game's memory and press the joystick; they never write
// memory. The cell's figures are the three replays' means (and their range).
// The evidence names its inputs' SHA-256: the boss order, each boss's
// modules, campaign.json's bossTiers, and the composed level inputs, including
// the hull, bossDef and the sectors its replays fly (the earliest start to the
// boss sector: their rows and composition set the arrival state at the fight).
// VS65-62: M8 T2 left the sectors out so a pacing change would not stale the
// curve; T5's trims then
// moved six cells while VS65-52's curve still passed. A sector before the
// earliest start is no input. Comment keys ("_...") are not inputs.
// --run resumes: a session already measured on the same data (its route's
// stamp, the shown boss's data) is kept; --fresh measures everything again.
// --budget=S launches no session S seconds after the first (the batch's own
// timeout takes the rest); SIGTERM stops the sessions it started.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { applyCampaignLevel } from "./level-compiler.mjs";
import { bossDanger } from "./measure-boss-danger.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
const BOTS = ["boss-aim", "boss-aim-careful-dodge"];
const DIFFICULTIES = [0, 1, 2];
// The bosses in run order (level N meets run (N - 1) % 4).
export const BOSSES = ["breaker", "citadel", "spine", "bastion"];
const readJson = (file) => JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
const campaign = () => readJson("assets/levels/campaign.json");
const order = () => readJson("assets/graphics/boss-regions/order.json").order;
// The data without its comments.
const data = (value) => Array.isArray(value) ? value.map(data)
  : value !== null && typeof value === "object"
    ? Object.fromEntries(Object.entries(value).filter(([k]) => !k.startsWith("_")).map(([k, v]) => [k, data(v)]))
    : value;

// Use the build's composition, including opening sectors, templates and hull overrides.
function levelRoute(entry, campaignData, read) {
  const file = `assets/levels/${entry.source}`;
  const source = read(file);
  const { sectors, ...level } = applyCampaignLevel(source, entry, file, { campaign: campaignData });
  const boss = sectors.length - 1;
  const capital = sectors.findIndex((s) => s.kind === "capital");
  if (sectors[boss].kind !== "boss" || capital < 1 || capital + 1 >= boss || sectors[capital + 1].kind !== "space") {
    throw new Error(`level ${entry.id}: no capital, SPACE ..., boss sequence to start the curve from`);
  }
  const starts = capital + 1 < boss - 1 ? [capital, capital + 1, boss - 1] : [capital - 1, capital, capital + 1];
  const cell = { level: entry.id, boss: entry.boss, tier: entry.tier, source: entry.source, starts };
  const region = campaignData.regions.find((region) => region.key === entry.region);
  // Level-wide inputs (hull, paths, seed, etc.) also feed the flown sectors.
  const inputs = { ...level, bossDef: source.bossDef, region, starts, sectors: sectors.slice(starts[0]) };
  // VS65-181: the region enemies the level's run flies (its bindings and the
  // types they name, as tuned for the level) - a Lockbolt on a flown sector
  // moves the arrival state (VS65-178's L1 curve) like the sector's own waves.
  const bindings = read("assets/regions/bindings.json").bindings.filter((b) => b.level === entry.id);
  if (bindings.length) {
    inputs.regionEnemies = { bindings, types: [...new Set(bindings.map((b) => b.type))]
      .map((name) => read(`assets/regions/types/${name}.json`)) };
  }
  return { cell, inputs };
}
const campaignData = campaign();
export const CELLS = campaignData.levels.map((entry) => levelRoute(entry, campaignData, readJson).cell);
const routeName = (cell, start) => `campaign-start-${cell.level}-s${start}`;
const OUT = path.join(root, "build", "boss-curve");

// The curve's inputs: the order, each boss's data, the tiers, every level's
// composed level inputs for the flown route. A repository-relative JSON
// reader lets tests change one input in memory.
export function curveInputsHash(read = readJson) {
  const hash = crypto.createHash("sha256");
  const add = (name, value) => hash.update(name).update(JSON.stringify(data(value)));
  add("order.json", read("assets/graphics/boss-regions/order.json"));
  for (const n of [1, 2, 3, 4]) {
    add(`region-${n}/modules.json`, read(`assets/graphics/boss-regions/region-${n}/modules.json`));
  }
  const levels = read("assets/levels/campaign.json");
  add("bossTiers", levels.bossTiers);
  for (const entry of levels.levels) {
    add(entry.source, levelRoute(entry, levels, read).inputs);
  }
  return hash.digest("hex");
}

// A route's stamp: the data its boss fight reads (the order, the shown boss's
// draft, the tiers and the composed level inputs for the flown route).
export function routeStamp(cell, start, read = readJson) {
  const hash = crypto.createHash("sha256");
  const campaignData = read("assets/levels/campaign.json");
  const entry = campaignData.levels.find((e) => e.id === cell.level);
  const bossOrder = read("assets/graphics/boss-regions/order.json");
  for (const value of [bossOrder,
    read(`assets/graphics/boss-regions/region-${bossOrder.order[BOSSES.indexOf(entry.boss)]}/modules.json`),
    campaignData.bossTiers, levelRoute(entry, campaignData, read).inputs]) {
    hash.update(JSON.stringify(data(value)));
  }
  return hash.update(`${cell.level}:${start}`).digest("hex");
}
// The one clause failure the curve sets aside (VS65-42, MEASURED on L7 EASY):
// a bot that takes an extra life on the road shows it in the HUD's lives cell
// (cell 1), the replay's lives hold (holdPlayerLives, a host RAM write, never
// the game's) puts the count back without a redraw, and the boss install
// redraws the cell from RAM - so the boss-entry HUD clause sees cell 1 fall
// from the HUD's count to the held one. Set aside only when the CSV shows that
// top-up before the entry and the cell went from the raised count to the held.
function livesHoldArtifact(route, id, message) {
  const entryHud = /HUD changed across the boss entry at frame (\d+): cells 1$/.exec(message);
  if (entryHud === null) return false;
  const [header, ...lines] = fs.readFileSync(path.join(OUT, route, `${id}.csv`), "utf8").trim().split("\n");
  const keys = header.split(",");
  const rows = lines.map((line) => Object.fromEntries(line.split(",").map((v, i) => [keys[i], v])));
  const entry = rows.find((r) => r.boss_entry === "1");
  if (entry === undefined || entry.frame !== entryHud[1]) return false;
  const raised = rows.filter((r) => Number(r.frame) < Number(entry.frame) &&
    Number(r.player_lives_after) > Number(r.player_lives)).map((r) => Number(r.player_lives_after));
  const cell = (hud) => Number.parseInt(hud.slice(2, 4), 16) - 0x10;
  return raised.length > 0 && cell(entry.hud_entry_before) === Math.max(...raised) &&
    cell(entry.hud_entry_after) === Number(entry.player_lives);
}
const measured = (route, id) => {
  const log = path.join(OUT, route, `${id}.log`);
  const report = path.join(OUT, route, `${id}-focused-run.json`);
  if (!fs.existsSync(log) || !fs.existsSync(report)) return false;
  let value;
  try { value = JSON.parse(fs.readFileSync(report, "utf8")); } catch { return false; }
  const atr = path.join(root, "build", route, "void-strike-65.atr");
  if (!fs.existsSync(atr) || value.artifact_sha256?.["void-strike-65.atr"]?.sha256 !==
    crypto.createHash("sha256").update(fs.readFileSync(atr)).digest("hex")) return false;
  const logText = fs.readFileSync(log, "utf8");
  const failures = value.behavioural_clause_failures ?? [];
  const clean = value.passed === true && !logText.includes("CLAUSE FAILURE");
  return (clean || (value.acceptance?.passed === true && failures.length > 0 &&
      failures.every((f) => livesHoldArtifact(route, id, f.message)))) && logText.includes("Focused report:") &&
    value.sessions.some((s) => s.level_summary?.level_end_summary &&
      s.boss_transitions?.some((r) => r.stage === "defeat" && r.phase === 2) &&
      s.boss_transitions?.some((r) => r.stage === "handoff"));
};

async function runAll() {
  const jobs = Number(args.get("jobs") ?? 10);
  const only = args.get("only");
  const levels = args.has("level") ? String(args.get("level")).split(",").map(Number) : null;
  const budget = args.has("budget") ? Number(args.get("budget")) * 1000 : Infinity;
  if (args.get("fresh")) fs.rmSync(OUT, { recursive: true, force: true });
  const all = CELLS.flatMap((cell) => cell.starts.map((start) => ({ cell, start, route: routeName(cell, start) })))
    .filter((b) => (only === undefined || String(only).split(",").includes(b.route)) && (levels === null || levels.includes(b.cell.level)));
  // A route measured on other data starts again.
  for (const { cell, start, route } of all) {
    const stamp = path.join(OUT, route, "stamp");
    if (fs.existsSync(stamp) && fs.readFileSync(stamp, "utf8") !== routeStamp(cell, start)) {
      fs.rmSync(path.join(OUT, route), { recursive: true, force: true });
    }
  }
  const bots = args.has("bot") ? String(args.get("bot")).split(",") : BOTS;
  const difficulties = args.has("difficulty") ? String(args.get("difficulty")).split(",").map(Number) : DIFFICULTIES;
  const pending = (route) => bots.flatMap((bot) => difficulties.map((d) => `${bot}-${d}`)).filter((id) => !measured(route, id));
  const builds = all.filter(({ route }) => pending(route).length > 0);
  const children = new Set();
  const stop = () => {
    for (const child of children) { try { process.kill(-child.pid, "SIGTERM"); } catch { /* gone */ } }
    process.exit(143);
  };
  process.on("SIGTERM", stop);
  process.on("SIGINT", stop);
  const run = (argv, options) => {
    const child = spawn("node", argv, { cwd: root, detached: true, ...options });
    children.add(child);
    child.on("exit", () => children.delete(child));
    return child;
  };
  // The builds, a few at a time (--reuse-builds keeps a route's built ATR; its
  // replays stay bound to that ATR's SHA-256).
  const toBuild = builds.filter(({ route }) => !args.get("reuse-builds") ||
    !fs.existsSync(path.join(root, "build", route, "void-strike-65.atr")));
  for (let i = 0; i < toBuild.length; i += 4) {
    await Promise.all(toBuild.slice(i, i + 4).map(({ cell, start }) => new Promise((resolve, reject) => {
      const child = run(["scripts/build.mjs", `--campaign-start=${cell.level}:sector=${start}`, "--quiet"], { stdio: "ignore" });
      child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`build level ${cell.level} s${start}: ${code}`))));
    })));
  }
  for (const { cell, start, route } of builds) {
    fs.mkdirSync(path.join(OUT, route), { recursive: true });
    fs.writeFileSync(path.join(OUT, route, "stamp"), routeStamp(cell, start));
  }
  // The longest first: HARD before MEDIUM before EASY, the earliest start first.
  const sessions = builds.flatMap(({ cell, start, route }) => pending(route).map((id) => ({ cell, start, route, id })))
    .sort((a, b) => Number(b.id.at(-1)) - Number(a.id.at(-1)) || a.cell.starts.indexOf(a.start) - b.cell.starts.indexOf(b.start) ||
      b.cell.level - a.cell.level);
  let next = 0, done = 0, failed = 0, launched = 0;
  const launchedFrom = Date.now();
  await new Promise((resolve) => {
    const launch = () => {
      if (next >= sessions.length || Date.now() - launchedFrom > budget) { if (done === launched) resolve(); return; }
      const { route, id } = sessions[next++];
      launched += 1;
      const dir = path.join(root, "build", route, "runtime-wall-trace");
      fs.mkdirSync(dir, { recursive: true });
      const log = fs.openSync(path.join(dir, `${id}.log`), "w");
      const child = run(["scripts/runtime-wall-trace.mjs", `--artifacts=build/${route}`, `--only-session=${id}`,
        "--hit-trace", "--atari800-source=build/atari800-trace"], { stdio: ["ignore", log, log] });
      child.on("exit", (code) => {
        fs.closeSync(log);
        const keep = path.join(OUT, route);
        fs.mkdirSync(keep, { recursive: true });
        for (const f of fs.readdirSync(dir).filter((f) => f.startsWith(`${id}.`) || f.startsWith(`${id}-`))) {
          fs.copyFileSync(path.join(dir, f), path.join(keep, f));
        }
        done += 1;
        if (!measured(route, id)) failed += 1;
        console.log(`${done}/${sessions.length} ${route} ${id} exit ${code} (${Math.round((Date.now() - launchedFrom) / 1000)} s)`);
        launch();
      });
    };
    for (let j = 0; j < jobs; j += 1) launch();
  });
  console.log(`done: ${done} of ${sessions.length} sessions, ${failed} not measured`);
  if (failed) throw new Error(`${failed} curve replays failed; resume --run after repairing the cause`);
}

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const round1 = (x) => Math.round(x * 10) / 10;
export function report() {
  const cells = [];
  for (const cell of CELLS) {
    for (const d of DIFFICULTIES) {
      const aim = [], dodge = [];
      for (const start of cell.starts) {
        const dir = path.join(OUT, routeName(cell, start));
        const a = path.join(dir, `boss-aim-${d}.csv`), b = path.join(dir, `boss-aim-careful-dodge-${d}.csv`);
        if (fs.existsSync(a)) aim.push(bossDanger(a));
        if (fs.existsSync(b)) dodge.push(bossDanger(b));
      }
      if (aim.length === 0) continue;
      const perMin = (r) => r.boss.hits / (r.fightFrames / 3000);
      const seconds = aim.map((r) => r.fightSeconds);
      const raw = aim.map((r) => r.rawSeconds);
      cells.push({
        level: cell.level, boss: cell.boss, tier: cell.tier, difficulty: d, starts: cell.starts, replays: aim.length,
        seconds: round1(mean(seconds)), secondsRange: [Math.min(...seconds), Math.max(...seconds)],
        rawSeconds: round1(mean(raw)), rawSecondsRange: [Math.min(...raw), Math.max(...raw)],
        aimHitsPerMinute: round1(mean(aim.map(perMin))), aimDeaths: round1(mean(aim.map((r) => r.boss.deaths))),
        // The boss's own fire (its guns' shots and its beams; not the escort's
        // laser, which is the shared Interceptor's).
        aimBossFirePerMinute: round1(mean(aim.map((r) => (r.boss.bossPulse + r.boss.beam) / (r.fightFrames / 3000)))),
        aimEscortLaserPerMinute: round1(mean(aim.map((r) => r.boss.lightLaser / (r.fightFrames / 3000)))),
        dodgeHitsPerMinute: dodge.length ? round1(mean(dodge.map(perMin))) : null,
        dodgeDeaths: dodge.length ? round1(mean(dodge.map((r) => r.boss.deaths))) : null,
        finished: aim.every((r) => r.finished), entryHostFrames: Math.max(...aim.map((r) => r.entryHostFrames ?? 0)),
        dodgeEntryHostFrames: dodge.length ? Math.max(...dodge.map((r) => r.entryHostFrames ?? 0)) : null,
      });
    }
  }
  return cells;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  if (args.get("run")) await runAll();
  if (args.get("report")) {
    const cells = report();
    for (const c of cells) {
      console.log(`L${String(c.level).padEnd(2)} ${c.boss.padEnd(8)} t${c.tier} ${"EMH"[c.difficulty]} ${String(c.seconds).padStart(6)} s ` +
        `[${c.secondsRange.join("-")}] raw ${c.rawSeconds} aim ${c.aimHitsPerMinute}/min (boss ${c.aimBossFirePerMinute}, ` +
        `escort ${c.aimEscortLaserPerMinute}) d${c.aimDeaths} | dodge ${c.dodgeHitsPerMinute}/min ` +
        `d${c.dodgeDeaths} | entry ${c.entryHostFrames}/${c.dodgeEntryHostFrames} n${c.replays}${c.finished ? "" : " UNFINISHED"}`);
    }
    if (args.get("write")) {
      for (const cell of CELLS) for (const start of cell.starts)
        for (const bot of BOTS) for (const d of DIFFICULTIES)
          if (!measured(routeName(cell, start), `${bot}-${d}`))
            throw new Error(`Incomplete/unbound curve replay: ${routeName(cell, start)} ${bot}-${d}`);
      const evidence = { generated: "scripts/measure-boss-curve.mjs --run --report --write", order: order(),
        inputsSha256: curveInputsHash(), bots: BOTS, cells };
      fs.writeFileSync(path.join(root, "docs", "boss-curve.json"), `${JSON.stringify(evidence, null, 1)}\n`);
      console.log("wrote docs/boss-curve.json");
    }
  }
}
