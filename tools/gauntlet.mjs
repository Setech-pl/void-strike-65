import fs from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { bossCoverage, captureRoute, captureSpread, legacyPoses, phaseCoverage, regionRouteLevels } from "./gauntlet/capture.mjs";
import { aggressive, fixtures, gates, markdown, natural, readReplay, relaxedStepLevels, SPREAD_STAGE, spreadFixtures, spreadObservations,
  spreadPokes, summarize, totals, typeTotals } from "./gauntlet/metrics.mjs";
import { fly, prepare, publishOutput, quickRoutes, readJson, regionTypeKeys, repo } from "./gauntlet/replay.mjs";

const help = `Usage: node tools/gauntlet.mjs capture|metrics --atari800-source=DIR --out=DIR [options]

  --source=DIR       Checkout to build (default: this repository)
  --atr=FILE         Build and require a byte-identical match to this ATR
  --round=1|2|3      Run the gauntlet round (default: 1)
  --jobs=N           Concurrent native routes (default: 3)
  --types=FILE       JSON map from Light look key to { name, reveal } (reveal optional)
  --previous=FILE    Previous metrics.json or play-review Round 3 route-results.json
  --step=SECONDS    Minimum progression step for P7 (default: 8)
  --relaxed-levels=LIST  Levels P7 only requires longer than the level before
                    (default: 6,9 - owner decision 2026-12-07; empty for none)
  --boss-changed    Record that the comparison changes a boss (P5 skipped)
  --accepted=FILE   Accepted-cells record P5/P7/P8 pass at their values only
                    (default: tools/gauntlet/accepted-cells.json; "none" for none)
  --critic=PASS|FAIL  Include the independent critic's verdict in the stop rule
  --verify-repeat   Replay each selected region raster twice and verify PNG identity
  --help            Show this help

Capture writes an image-only folder: the region poses of every difficulty of a
level with region enemies and the boss fight of every route it flies (every
other level's PILOT route too). Round 3 includes the stock poses.
Metrics writes metrics.json and metrics.md. Rounds 2–3 include the alternate
play-review fixtures, and every metrics run includes both quick timing routes
and the 36 aggressive-bot routes that P1 times with them (VS65-184).
VS65-239: both modes fly the Spread fixture (Spread staged before a capped
type's wave) on every level that binds one: capture its deflect pictures and
sheets, metrics its capped and passed hits (outside P1-P10).
`;

function options(args) {
  const { values, positionals } = parseArgs({
    args, allowPositionals: true, options: {
      "atari800-source": { type: "string" }, out: { type: "string" }, source: { type: "string" },
      atr: { type: "string" }, round: { type: "string", default: "1" },
      jobs: { type: "string", default: "3" }, types: { type: "string" }, previous: { type: "string" },
      step: { type: "string", default: "8" }, "boss-changed": { type: "boolean" },
      accepted: { type: "string", default: path.join(repo, "tools/gauntlet/accepted-cells.json") },
      "relaxed-levels": { type: "string", default: relaxedStepLevels.join(",") },
      critic: { type: "string" }, "verify-repeat": { type: "boolean" }, help: { type: "boolean" },
    },
  });
  const [mode] = positionals;
  if (values.help) return null;
  if (positionals.length !== 1 || !["capture", "metrics"].includes(mode) ||
      !values.out || !values["atari800-source"]) throw new Error(help);
  const [round, jobs, step] = [values.round, values.jobs, values.step].map(Number);
  if (![1, 2, 3].includes(round) || !Number.isInteger(jobs) || jobs < 1 ||
      !Number.isFinite(step) || step < 0 ||
      (values.critic && !["PASS", "FAIL"].includes(values.critic))) {
    throw new Error("Use round 1–3, positive integer jobs, a nonnegative step, and critic PASS or FAIL");
  }
  const relaxed = values["relaxed-levels"].split(",").filter(Boolean).map(Number);
  if (relaxed.some((level) => !Number.isInteger(level) || level < 2 || level > 12)) {
    throw new Error("--relaxed-levels lists levels 2-12");
  }
  return { ...values, mode, round, jobs, step, relaxed, source: path.resolve(values.source ?? repo),
    out: path.resolve(values.out), emulator: path.resolve(values["atari800-source"]) };
}

async function pool(items, jobs, task) {
  const results = [];
  let next = 0, failure;
  await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, async () => {
    while (failure === undefined && next < items.length) {
      const index = next++;
      try {
        results[index] = await task(items[index]);
      } catch (error) {
        failure ??= error;
      }
    }
  }));
  if (failure !== undefined) throw failure;
  return results;
}

async function typeRegistry(config, manifest) {
  if (config.types) {
    const types = await readJson(config.types);
    for (const [key, type] of Object.entries(types)) {
      if (!/^[1-9]\d*$/.test(key) || Number(key) > 255 || typeof type.name !== "string" ||
          (type.reveal !== undefined && (!Number.isInteger(type.reveal) || type.reveal < 1 || type.reveal > 12))) {
        throw new Error(`Invalid look key, name, or reveal level in ${config.types}`);
      }
    }
    return types;
  }
  // VS65-185 (owner decision 2026-12-04): the reveal is the first level whose
  // run flies the type - L2 for the Lockbolt since it left L1. VS65-195: every
  // type the runs fly, by its campaign-wide key (regionTypeKeys).
  const keys = regionTypeKeys(manifest);
  if (keys.size) {
    return Object.fromEntries([...keys].map(([name, { key, reveal }]) =>
      [key, { name: name[0].toUpperCase() + name.slice(1), reveal }]));
  }
  const asset = path.join(config.source, "assets/regions/region-1.json");
  const content = await readJson(asset).catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  return content?.enemy === "lockbolt" ? { 192: { name: "Lockbolt", reveal: 1 } } : {};
}

function nextStep(report, critic) {
  if (report.gates[0].result === "FAIL") return "HARD_STOP";
  if (report.gates.every((r) => r.result === "PASS") && critic === "PASS") return "OWNER_SMOKE";
  if (critic === undefined) return "AWAIT_INDEPENDENT_CRITIC";
  return report.round === 3 ? "SEND_EVIDENCE_TO_OWNER" : "FIX_AND_REPEAT";
}

async function metrics(config, context, types, output) {
  const alternate = config.round >= 2 ? fixtures : [];
  const routes = [...natural, ...alternate, ...aggressive];
  const levels = path.join(context.cwd, "assets/levels");
  const campaign = await readJson(path.join(levels, "campaign.json"));
  const sectorCounts = new Map(await Promise.all(campaign.levels.map(async (level) => {
    const source = await readJson(path.join(levels, level.source));
    return [level.id, source.sectors.length + Number(level.openingSector !== undefined)];
  })));
  // VS65-239: the capped types (the Sever) and the levels that bind them, for
  // the Spread fixture; each natural route's first admission of each.
  const keys = regionTypeKeys(context.manifest);
  const cappedRuns = (context.manifest.regionRuns?.runs ?? []).filter((run) => run.content?.types.some((t) => t.spreadCap));
  const cappedLooks = [...new Set(cappedRuns.flatMap((run) => run.content.types.filter((t) => t.spreadCap)
    .map((t) => keys.get(t.name).key)))];
  const firstAdmission = new Map();
  const work = await Promise.allSettled([
    pool(routes, config.jobs, async (route) => {
      const replay = await fly(context, route);
      const { rows, events, session, timing } = await readReplay(replay);
      if (!route.policy && !route.fixture) {
        const admission = events.find((e) => e.kind === "live" && cappedLooks.includes(e.look));
        if (admission) firstAdmission.set(route.tag, admission.frame);
      }
      // The build's campaign manifest gives levels; Round 3's road endpoint
      // is the authored final sector, even when the fight itself times out.
      const sectors = sectorCounts.get(route.level);
      const result = summarize(route, rows, events, session, timing, sectors, replay.status);
      if (replay.status !== 0 || !result.complete) {
        console.error(`${route.tag}: exit ${replay.status}, summary ${result.complete}`);
      }
      console.log(`${route.tag}: ${result.frames} gameplay frames, peak ${result.peak}`);
      return result;
    }),
    quickRoutes(context),
  ]);
  for (const result of work) if (result.status === "rejected") throw result.reason;
  const [results, quick] = work.map((result) => result.value);
  const naturalResults = results.slice(0, natural.length);
  // VS65-239 (owner decision 2026-12-09 ~21:50, 4): the Spread fixture.
  const spreadRoutes = spreadFixtures(new Set(cappedRuns.map((run) => run.level)))
    .map((route) => {
      const admission = firstAdmission.get(`L${route.level}-D${route.difficulty}`);
      if (admission === undefined) throw new Error(`${route.tag}: the natural route never meets a capped type`);
      const stagedAt = admission - SPREAD_STAGE.lead;
      return { ...route, stagedAt, pokes: spreadPokes(context.labels, stagedAt) };
    });
  const spread = await pool(spreadRoutes, config.jobs, async (route) => {
    const replay = await fly(context, route);
    const { rows, events, session, timing } = await readReplay(replay);
    const result = summarize(route, rows, events, session, timing, sectorCounts.get(route.level), replay.status);
    result.spreadResult = spreadObservations(rows, events, cappedLooks);
    const s = result.spreadResult;
    console.log(`${route.tag}: staged f${route.stagedAt}, ${s.spreadHits} Spread hits: ${s.capped} capped, ${s.passed} passed, peak ${result.peak}`);
    return result;
  });
  const report = { version: 1, round: config.round, atrSha256: context.digest, types,
    natural: naturalResults, alternate: results.slice(natural.length, natural.length + alternate.length),
    aggressive: results.slice(natural.length + alternate.length), quick, spread,
    totals: totals(naturalResults), region: typeTotals(naturalResults) };
  const previous = config.previous ? await readJson(config.previous) : null;
  const reveal = Object.fromEntries(Object.entries(types).filter(([, t]) => t.reveal).map(([k, t]) => [k, t.reveal]));
  // VS65-236 (owner decision 2026-12-09 ~18:20, 1): accepted cells pass at
  // their values only.
  const accepted = config.accepted === "none" ? [] : (await readJson(config.accepted)).cells;
  report.accepted = accepted;
  report.gates = gates(report, { previous, reveal, step: config.step, bossChanged: config["boss-changed"],
    relaxed: config.relaxed, accepted });
  report.next = nextStep(report, config.critic);
  await fs.writeFile(path.join(output, "metrics.json"), JSON.stringify(report, null, 2) + "\n");
  await fs.writeFile(path.join(output, "metrics.md"), markdown(report) + `\nGauntlet disposition \`${report.next}\`\n`);
  if (report.gates[0].result !== "PASS" || naturalResults.some((r) => r.status !== 0) ||
      report.aggressive.some((r) => r.status !== 0) || spread.some((r) => r.status !== 0 || r.overHard > 0 || r.misses > 0) ||
      quick.some((r) => r.status !== 0)) process.exitCode = 1;
}

async function main() {
  const config = options(process.argv.slice(2));
  if (!config) { console.log(help); return; }
  const scratch = path.join(repo, ".cache");
  await fs.mkdir(scratch, { recursive: true });
  const work = await fs.mkdtemp(path.join(scratch, "gauntlet-"));
  const output = path.join(work, "output");
  try {
    await fs.mkdir(output);
    const context = await prepare(work, config.source, config.emulator, config.atr && path.resolve(config.atr));
    const types = await typeRegistry(config, context.manifest);
    console.log(`ATR ${context.digest}`);
    if (config.mode === "capture") {
      const levels = regionRouteLevels(context.manifest);
      // Every difficulty of a level with region enemies; every other level's
      // PILOT route for its boss (VS65-178: the boss frames, all twelve bosses).
      const routes = levels ? natural.filter((route) => levels.has(route.level) || route.difficulty === 1) : natural;
      const pictures = await pool(routes, config.jobs, async (route) => {
        const selected = await captureRoute(context, route, output, types, config["verify-repeat"]);
        console.log(`${route.tag}: ${selected.length} pictures`);
        return selected;
      });
      // VS65-221: a type with 1 HP on every level that binds it has no
      // survived hit (the critic still sees its death).
      const keys = regionTypeKeys(context.manifest);
      const copies = (context.manifest.regionRuns?.runs ?? []).flatMap((run) => run.content?.types ?? []);
      const oneHit = new Set([...keys].filter(([name]) => copies.filter((type) => type.name === name)
        .every((type) => type.hp === 1)).map(([, { key }]) => key));
      // VS65-250: per type, from its phase names - a contact-only type
      // (no fire phase) is posed attacking, a lock type locked.
      const named = (test) => new Set([...keys].filter(([name]) => copies.some((type) => type.name === name &&
        test(Object.keys(type.phaseIndex)))).map(([, { key }]) => key));
      const kinds = { contact: named((names) => !names.some((n) => n.startsWith("fire"))), lock: named((names) => names.includes("lock")) };
      let coverage = phaseCoverage(pictures.flat(), oneHit, kinds);
      // VS65-250: a type the natural bot never lets finish a pose (it kills
      // every tracking Harpoon, so none exits) is flown again on its levels'
      // aggressive routes (the ship mid-screen, fewer kills).
      const short = Object.entries(coverage).filter(([, { missing }]) => missing.length).map(([look]) => Number(look));
      if (short.length) {
        const nameOf = new Map([...keys].map(([name, { key }]) => [key, name]));
        const shortLevels = new Set((context.manifest.regionRuns?.runs ?? []).filter((run) =>
          run.content?.types.some((type) => short.some((look) => nameOf.get(look) === type.name))).map((run) => run.level));
        const extra = aggressive.filter((route) => shortLevels.has(route.level));
        console.log(`Missing poses for ${short.join(", ")}: flying ${extra.length} aggressive routes (levels ${[...shortLevels].join(", ")})`);
        pictures.push(...await pool(extra, config.jobs, async (route) => {
          const selected = await captureRoute(context, route, output, types, config["verify-repeat"]);
          console.log(`${route.tag}: ${selected.length} pictures`);
          return selected;
        }));
        coverage = phaseCoverage(pictures.flat(), oneHit, kinds);
      }
      console.log(JSON.stringify(coverage));
      const bosses = bossCoverage(pictures.flat());
      console.log(JSON.stringify({ boss: bosses }));
      if (Object.values(coverage).some(({ missing }) => missing.length) || bosses.missing.length ||
          Object.keys(types).some((look) => coverage[look] === undefined)) process.exitCode = 1;
      // VS65-239: the Spread fixture's deflect pictures, every difficulty of a
      // level that binds a capped type.
      const capped = (context.manifest.regionRuns?.runs ?? []).filter((run) => run.content?.types.some((t) => t.spreadCap));
      const cappedLooks = [...new Set(capped.flatMap((run) => run.content.types.filter((t) => t.spreadCap)
        .map((t) => keys.get(t.name).key)))];
      const spread = await pool(spreadFixtures(new Set(capped.map((run) => run.level))), config.jobs, async (route) => {
        const result = await captureSpread(context, route, output, types, cappedLooks);
        console.log(`${route.tag}: staged f${result.stagedAt}, ${result.pictures.length} pictures, ${result.deflects} deflect sheet(s)`);
        return result;
      });
      if (capped.length && !spread.some((result) => result.deflects > 0)) {
        console.error("No Spread fixture route showed a deflect");
        process.exitCode = 1;
      }
      if (config.round === 3) await legacyPoses(context, path.join(output, "classic"));
    } else {
      await metrics(config, context, types, output);
    }
    await publishOutput(output, config.out);
  } finally {
    await fs.rm(work, { recursive: true, force: true });
  }
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
