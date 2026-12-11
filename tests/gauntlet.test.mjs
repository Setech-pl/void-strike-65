import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { bossCoverage, bossPictures, phaseCoverage, regionRouteLevels, selectPictures } from "../tools/gauntlet/capture.mjs";
import { acceptedCell, aggressive, aggressivePolicy, fixtures, gates, natural, parseEvents, parseRows, regionObservations, spreadFixtures,
  spreadObservations, spreadPokes, summarize, typeTotals } from "../tools/gauntlet/metrics.mjs";
import { phaseNames, publishOutput, regionTypeKeys, replaceOnce, repo } from "../tools/gauntlet/replay.mjs";

const row = (frame, overrides = {}) => ({
  frame, boss_entry: 0, boss_state: 0, director_sector: 2, next_start_host_frame: 101 + frame,
  player_health: 8, player_health_after: 8, player_lives: 3, player_lives_after: 3,
  wall_cycles: 28000, laser_damage_calls: 0, live_heavy_formation: 0,
  slot1_state: 0, slot1_type: 0, pickup_state: 0, pickup_booster_state: 0,
  laser_states: 0, boss_alive: 0, enemy_hpos1: 0, enemy_hpos2: 0, enemy_pmg_rows1: 0, enemy_pmg_rows2: 0,
  ...overrides,
});

// VS65-212: a shot the Shutter's shield absorbs is a `block` event - counted
// apart from the player's hits (a miss for accuracy, owner rule 2026-12-03).
test("gauntlet separates kills, escapes, deferred breakup, blocked shots, and delayed damage by look", () => {
  const events = parseEvents(`
live,0,0,192,1,25,0
live,1,0,192,2,64,1
block,1,0,192,0
fire,2,0,192,5
hit,2,0,192,0
live,2,0,192,4,64,0
kill,3,0,192,2
death,4,0,192,0
live,4,1,193,1,26,0
bolt,5,0,192,257
live,5,1,193,5,64,0
live,6,2,192,1,25,0
contact,7,2,192,3
live,7,2,192,1,28,0
`);
  const rows = Array.from({ length: 8 }, (_, i) => row(i, i === 3 ? { wall_cycles: 32000 } : {}));
  const result = regionObservations(rows, events);
  assert.deepEqual(result.types[192], {
    encounters: 2, kills: 1, escapes: 0, unresolved: 1, shots: 1, boltHull: 1,
    contactHull: 3, deathsCaused: 1, killFrames: [3], peak: 32000, hits: 2, blocked: 1,
  });
  assert.equal(result.types[193].escapes, 1);
  assert.deepEqual(result.encounters[0].poses, { enter: 0, telegraph: 1, block: 1, fire: 2, hit: 2, death: 4 });
  assert.deepEqual(typeTotals([{ region: result.types }, { region: result.types }])[192], {
    encounters: 4, kills: 2, escapes: 0, unresolved: 2, shots: 2, boltHull: 2,
    contactHull: 6, deathsCaused: 2, killFrames: [3, 3], peak: 32000, hits: 4, blocked: 2,
    killShare: 0.5, medianKillFrames: 3,
  });
});

test("critic takes the completed PAL raster, records Heavy context and exposes missing phases", () => {
  const drawn = { live_heavy_formation: 1, enemy_hpos1: 100, enemy_pmg_rows1: 13 };
  const rows = [row(0), row(1, drawn), row(2)];
  const pictures = selectPictures(rows, parseEvents("live,1,0,192,1,25,0\nlive,2,0,192,5,25,0"));
  assert.deepEqual(pictures.map(({ phase, host }) => [phase, host]), [["heavy", 102], ["enter", 102], ["exit", 103]]);
  assert.deepEqual(phaseCoverage(pictures)[192], {
    pictures: 3, missing: ["telegraph", "fire", "hit", "death"], concurrentHeavy: true, heavyContext: false,
  });
  // VS65-221: a 1-HP type (every hit kills) needs no survived-hit pose; its death still counts.
  assert.deepEqual(phaseCoverage(pictures, new Set([192]))[192].missing, ["telegraph", "fire", "death"]);
  assert.deepEqual(phaseCoverage(pictures, new Set([193]))[192].missing, ["telegraph", "fire", "hit", "death"]);
});

test("a Heavy context frame shows a drawn Heavy, not a formation entering or leaving (VS65-178)", () => {
  const events = parseEvents("live,10,0,192,1,25,0\nlive,11,0,192,5,25,0");
  // Flagged but not drawn: the formation's first frame (no PMG rows) and its
  // last (off the playfield's left edge), both nearer than the drawn frame.
  const rows = [row(4, { live_heavy_formation: 1, enemy_hpos1: 100, enemy_pmg_rows1: 13 }),
    row(8, { live_heavy_formation: 1, enemy_hpos1: 4, enemy_pmg_rows1: 13 }),
    row(9, { live_heavy_formation: 1, enemy_hpos2: 120 }), row(10), row(11)];
  const heavy = selectPictures(rows, events).filter(({ phase }) => phase === "context-heavy");
  assert.deepEqual(heavy.map(({ host }) => host), [105]);
});

test("the critic sees the boss fight: entry, engage, warning, beam, part kill, hit, midpoint, defeat", () => {
  const rows = [row(0, { boss_entry: 1 }), row(1, { boss_entry: 1 }),
    ...Array.from({ length: 80 }, (_, i) => row(2 + i, { boss_state: 1, boss_alive: i >= 60 ? 6 : 7,
      laser_states: i >= 50 && i < 60 ? 2 << 2 : i >= 20 && i < 50 ? 1 << 2 : 0,
      ...(i === 70 ? { player_health_after: 7 } : {}) }))];
  const pictures = bossPictures(rows, { boss_transitions: [{ stage: "defeat", trace_frame: 81 }] });
  assert.deepEqual(pictures.map(({ phase, host }) => [phase, host - 101]), [
    ["boss-entry", 1], ["boss-engage", 42], ["boss-warning", 34], ["boss-beam", 56],
    ["boss-part-kill", 64], ["boss-hit", 72], ["boss-midfight", 42], ["boss-defeat", 80]]);
  assert.deepEqual(bossCoverage(pictures), { pictures: 8, missing: [] });
  assert.deepEqual(bossPictures([row(0), row(1)], {}), []);
});

test("kit phase numbers distinguish brake and recoil from telegraph and escape", () => {
  const events = parseEvents(`
live,0,0,192,1,25,0
live,1,0,192,2,64,1
live,2,0,192,3,64,1
live,3,0,192,5,64,0
live,4,0,192,6,62,0
`, { 192: { 1: "enter", 2: "brake", 3: "warn", 5: "recoil", 6: "exit" } });
  const rows = Array.from({ length: 6 }, (_, frame) => row(frame));
  const { encounters } = regionObservations(rows, events);
  assert.deepEqual(encounters[0].poses, { enter: 0, telegraph: 2, exit: 4 });
  assert.equal(encounters[0].outcome, "escape");
});

test("critic route selection follows the bound level IDs, with a full-sweep fallback", () => {
  const manifest = { regionRuns: { runs: [{ content: { bindings: [{ level: 2 }, { level: 3 }] } }, {}] } };
  assert.deepEqual(regionRouteLevels(manifest), new Set([2, 3]));
  assert.equal(regionRouteLevels({}), null);
  manifest.regionRuns.runs.push({ content: {} });
  assert.equal(regionRouteLevels(manifest), null);
});

test("metrics use boundary-inclusive drought, discrete deaths, and confirmed dock repair", () => {
  const rows = [
    row(0, { director_sector: 0 }), row(20, { director_sector: 1, slot1_state: 2 }),
    row(21, { director_sector: 1, pickup_state: 3, pickup_booster_state: 3 }),
    row(70, { director_sector: 1, slot1_state: 2, slot1_type: 1 }),
    row(155), row(160, { boss_entry: 1, wall_cycles: 11000000 }), row(161, { boss_state: 1, player_health_after: 0, player_lives_after: 2, laser_damage_calls: 1 }),
    row(162, { boss_state: 1, laser_damage_calls: 1 }), row(163, { boss_state: 1 }),
  ];
  const stats = summarize(natural[0], rows, parseEvents("dock,20,0,0,0\nheal,20,0,0,2"), {
    id: "campaign-win-1",
    boss_transitions: [{ stage: "defeat", trace_frame: 163 }],
    level_summary: { level_end_summary: { level: 1, grade: "B", score: "00018" } },
  }, { audits: [{ session: "campaign-win-1", maximum_wall_cycles: 28000,
    rows_over_hard_gate: 0, distinct_miss_events: 0 }] }, 3, 0);
  assert.equal(stats.peak, 28000);
  assert.equal(stats.overHard, 0);
  assert.equal(stats.wholeRoadDroughtFrames, 85);
  assert.equal(stats.roadWeaponGapMax, 50);
  assert.equal(stats.deaths, 1);
  assert.equal(stats.laserHits, 1);
  assert.equal(stats.laserDeaths, 1);
  assert.equal(stats.bossDeathsPerMin, 1500);
  assert.equal(stats.bossEntry.hull, 8);
  assert.equal(stats.dockHull, 2);
  assert.equal(stats.dockUses, 1);
  assert.equal(stats.weaponsCollected, 1);
});

test("length progression uses the active clock rather than the number of trace rows", () => {
  const rows = Array.from({ length: 10 }, (_, frame) => row(frame, { boss_state: Number(frame >= 6) }));
  const stats = summarize(natural[0], rows, [], {
    id: "campaign-win-1",
    boss_transitions: [{ stage: "defeat", trace_frame: 10, active_gameplay_frame: 8, fight_clock: 3 }],
    level_summary: { level_end_summary: { level: 1 } },
  }, { audits: [{ session: "campaign-win-1" }] }, 3, 0);
  assert.equal(stats.frames, 10);
  assert.equal(stats.activeFrames, 8);
  assert.equal(stats.seconds, 0.16);
  assert.equal(stats.flightSeconds, 0.10);
  assert.equal(stats.fightSeconds, 0.06);
});

test("P1–P10 compare the registered cells and require direct bay repair", () => {
  const current = natural.map((r) => ({ ...r, complete: true, overHard: 0, misses: 0, deaths: 0,
    bossDeathsPerMin: 0, laserHits: 0, bossEntry: { hull: 4 }, seconds: 60 + r.level * 8,
    wholeRoadDroughtFrames: 100, summary: { grade: "B" }, region: r.level <= 2
      ? { 192: { encounters: 2, kills: 1, escapes: 1, contactHull: 0, boltHull: 1, deathsCaused: 0 } } : {} }));
  const report = { natural: current, quick: [{ overHard: 0, misses: 0 }, { overHard: 0, misses: 0 }],
    aggressive: aggressive.map((r) => ({ ...r, overHard: 0, misses: 0 })),
    region: { 192: { escapes: 3, killShare: 0.5 } },
    alternate: fixtures.filter((r) => r.dock).map((r) => ({ ...r, dockHull: 2 })) };
  const previous = structuredClone(report);
  const evaluate = () => gates(report, { previous, reveal: { 192: 1 } }).map((r) => r.result);
  assert.deepEqual(evaluate(), Array(10).fill("PASS"));
  current[0].overHard = 1;
  current[0].wholeRoadDroughtFrames = 111;
  report.alternate[0].dockHull = 0;
  assert.deepEqual(evaluate(), ["FAIL", "PASS", "PASS", "PASS", "PASS", "PASS", "PASS", "FAIL", "PASS", "FAIL"]);
  assert.equal(gates(report).find((r) => r.id === "P4").result, "SKIP");
});

// VS65-213 (owner decision 2026-12-07 ~16:40, 3): the +8 s step is relaxed
// for L6 and L9 only - longer than the level before, by any margin.
test("P7 relaxes the step into L6 and L9 to strictly longer; every other step keeps 8 s", () => {
  const current = natural.map((r) => ({ ...r, complete: true, overHard: 0, misses: 0, deaths: 0,
    bossEntry: { hull: 4 }, seconds: 60 + r.level * 10, region: {} }));
  const report = { natural: current, quick: [], alternate: [] };
  const p7 = (options) => gates(report, options).find((r) => r.id === "P7").result;
  const cell = (level, difficulty) => current.find((r) => r.level === level && r.difficulty === difficulty);
  assert.equal(p7(), "PASS");
  cell(6, 2).seconds = cell(5, 2).seconds + 0.5;
  cell(9, 0).seconds = cell(8, 0).seconds + 1;
  assert.equal(p7(), "PASS", "L6 and L9 only need to be longer");
  assert.equal(p7({ relaxed: [] }), "FAIL", "the strict rule still fails them");
  cell(6, 2).seconds = cell(5, 2).seconds;
  assert.equal(p7(), "FAIL", "equal is not longer");
  cell(6, 2).seconds = cell(5, 2).seconds + 3;
  cell(7, 2).seconds = cell(6, 2).seconds + 7.9;
  assert.equal(p7(), "FAIL", "the step into L7 keeps 8 s");
  cell(7, 2).seconds = cell(6, 2).seconds + 8;
  cell(10, 1).seconds = cell(9, 1).seconds + 7;
  assert.equal(p7(), "FAIL", "the step into L10 keeps 8 s");
});

// VS65-181 (owner defaults 1 and 2 of 2026-12-04); VS65-185 (owner decision
// 2026-12-04: the Lockbolt leaves L1, "P2 counts from L2").
test("P2 counts the kill share from the reveal level on; P5 lets beam hits fall", () => {
  const cell = (encounters, kills, escapes) => ({ 192: { encounters, kills, escapes, contactHull: 0, boltHull: 0, deathsCaused: 0 } });
  const current = natural.map((r) => ({ ...r, complete: true, overHard: 0, misses: 0, deaths: 0,
    bossDeathsPerMin: 0, fightFrames: 3000, bossDeaths: 0, laserHits: 1, bossEntry: { hull: 4 },
    seconds: 60 + r.level * 8, wholeRoadDroughtFrames: 100, summary: { grade: "B" },
    region: r.level >= 2 && r.level <= 3 ? cell(2, 1, 1) : {} }));
  const report = { natural: current, quick: [{ overHard: 0, misses: 0 }, { overHard: 0, misses: 0 }],
    region: { 192: { escapes: 8, killShare: 6 / 18 } }, alternate: [] };
  const previous = structuredClone(report);
  const result = (id) => gates(report, { previous, reveal: { 192: 2 } }).find((r) => r.id === id).result;
  // L2-L3 kill half: PASS.
  assert.equal(result("P2"), "PASS");
  // The reveal level counts: L2 kills all, L3 none - 6 of 12, PASS; L2 none
  // and L3 one in six (8 %): FAIL.
  for (const r of current.filter((r) => r.level >= 2 && r.level <= 3)) r.region = cell(2, r.level === 2 ? 2 : 0, r.level === 2 ? 0 : 2);
  assert.equal(result("P2"), "PASS");
  for (const r of current.filter((r) => r.level >= 2 && r.level <= 3)) r.region = cell(2, r.level === 3 && r.difficulty === 0 ? 1 : 0, 2);
  assert.equal(result("P2"), "FAIL");
  // An encounter missing on the reveal level: FAIL.
  for (const r of current.filter((r) => r.level >= 2 && r.level <= 3)) r.region = cell(2, 1, 1);
  const reveal = current.find((r) => r.level === 2);
  reveal.region = {};
  assert.equal(result("P2"), "FAIL");
  reveal.region = cell(2, 1, 1);
  assert.equal(result("P2"), "PASS");
  // P5: fewer beam hits pass, more fail.
  assert.equal(result("P5"), "PASS");
  current[5].laserHits = 0;
  assert.equal(result("P5"), "PASS");
  current[5].laserHits = 2;
  assert.equal(result("P5"), "FAIL");
});

test("missing trace columns, corrupt events and ambiguous native anchors fail explicitly", () => {
  assert.throws(() => parseRows("frame,not_health\n0,1\n"), /Missing native trace field/);
  assert.throws(() => parseEvents("fire,5,2,192"), /Invalid region trace event/);
  assert.throws(() => replaceOnce("abc abc", "abc", "def"), /anchor changed/);
  assert.equal(replaceOnce("abc", "abc", "def"), "def");
});

test("gauntlet publishes a staged folder without replacing existing output", async () => {
  const cache = path.join(repo, ".cache");
  await fs.mkdir(cache, { recursive: true });
  const dir = await fs.mkdtemp(path.join(cache, "gauntlet-test-"));
  try {
    const staging = path.join(dir, "staging");
    const output = path.join(dir, "out");
    await fs.mkdir(path.join(staging, "poses"), { recursive: true });
    await fs.writeFile(path.join(staging, "poses", "raster.png"), "raster fixture");
    await publishOutput(staging, output);
    assert.equal(await fs.readFile(path.join(output, "poses", "raster.png"), "utf8"), "raster fixture");
    await assert.rejects(publishOutput(staging, output), { code: "EEXIST" });
    assert.equal(await fs.readFile(path.join(output, "poses", "raster.png"), "utf8"), "raster fixture");
  } finally {
    await fs.rm(dir, { recursive: true, force: true });
  }
});

// VS65-184: the aggressive-bot routes that overran the PAL gate are timed by P1.
test("P1 times the 36 aggressive-bot routes and the harness knows their policy", async () => {
  assert.equal(aggressive.length, 36);
  assert.deepEqual(aggressive.map((r) => `L${r.level}-D${r.difficulty}`), natural.map((r) => r.tag));
  assert.ok(aggressive.every((r) => r.policy === aggressivePolicy && r.tag === `agg-L${r.level}-D${r.difficulty}`));
  const header = await fs.readFile(path.join(repo, "scripts/atari800-wall-trace.h"), "utf8");
  assert.ok(aggressivePolicy.startsWith("boss-aim-careless-"), "the fight takes the rail guns first");
  assert.equal(header.split('strstr(dftrace_policy, "-aggressive") != NULL').length - 1, 2,
    "the native harness steers the aggressive road sweep and holds its mid-screen line");
  const clean = (r) => ({ ...r, complete: true, overHard: 0, misses: 0, deaths: 0, bossDeathsPerMin: 0, laserHits: 0,
    bossEntry: { hull: 4 }, seconds: 60 + r.level * 8, wholeRoadDroughtFrames: 100, summary: { grade: "B" }, region: {} });
  const report = { natural: natural.map(clean), quick: [{ overHard: 0, misses: 0 }, { overHard: 0, misses: 0 }],
    aggressive: aggressive.map(clean), region: {}, alternate: [] };
  const p1 = () => gates(report).find((r) => r.id === "P1");
  assert.equal(p1().result, "PASS");
  assert.match(p1().note, /36 natural \+ 36 aggressive \+ 2 quick/);
  report.aggressive[22].overHard = 6;          // agg-L8-D1 at 33,550 before the fix
  assert.equal(p1().result, "FAIL");
  report.aggressive[22].overHard = 0;
  report.aggressive.pop();
  assert.equal(p1().result, "FAIL", "a missing aggressive route cannot pass");
});

// VS65-195: look keys are a run's own ($C0 | n by first binding), so the
// Scuttle is $C1 on L3 behind the Lockbolt and $C0 on L4. The statistics key
// each type once, campaign-wide, in order of first appearance.
test("a run's look key maps to its type's campaign-wide key, with the type's reveal level", () => {
  const run = (level, ...names) => ({ level, content: { types: names.map((name, n) => ({ name, lookKey: 0xc0 + n })) } });
  const manifest = { regionRuns: { runs: [run(4, "scuttle"), { level: 1, content: null }, run(2, "lockbolt"),
    run(3, "lockbolt", "scuttle"), run(6, "scuttle")] } };
  assert.deepEqual([...regionTypeKeys(manifest)], [["lockbolt", { key: 192, reveal: 2 }], ["scuttle", { key: 193, reveal: 3 }]]);
  const [event] = parseEvents("live,7,1,192,1,30,0", { 193: { 1: "enter" } }, { 192: 193 });
  assert.deepEqual([event.look, event.phase], [193, "enter"], "L4's $C0 is the Scuttle's 193");
  assert.equal(parseEvents("live,7,1,192,1,30,0", { 192: { 1: "enter" } })[0].look, 192, "no map: the raw key");
});

// VS65-236 (owner decision 2026-12-09 ~18:20, 1): the accepted cells pass at
// their values only. The tool's copy is the decision file's table, row for row.
test("the accepted-cells record: the tool's copy is the decision file's table; a cell passes at its value only", async () => {
  const record = JSON.parse(await fs.readFile(path.join(repo, "tools/gauntlet/accepted-cells.json"), "utf8")).cells;
  const markdown = await fs.readFile(path.join(repo, "docs/decisions/2026-12-07-shutter-recurrences.md"), "utf8");
  const section = markdown.slice(markdown.indexOf("## Accepted cells (current values)"));
  const names = ["ROOKIE", "PILOT", "ACE"];
  const rows = [...section.matchAll(/^\| (P\d+) L(\d+) (ROOKIE|PILOT|ACE|[A-Z][a-z]+(?:-[a-z]+)*) \| ([^|]+) \|/gm)].map(([, gate, level, difficulty, value]) => {
    const plain = value.replace(/\*\*/g, "").replace(/\(was [^)]*\)/, "");
    // VS65-250: a P2 cell is a type's (its name for the difficulty).
    if (gate === "P2") {
      const [, kills, encounters] = /(\d+) of (\d+) killed/.exec(plain);
      return { gate, level: Number(level), type: difficulty.toLowerCase(), kills: Number(kills), encounters: Number(encounters),
        escapes: Number(/(\d+) escapes?/.exec(plain)[1]) };
    }
    const cell = { gate, level: Number(level), difficulty: names.indexOf(difficulty) };
    const rate = /([\d.]+) \/min/.exec(plain), beams = /(\d+) beams?/.exec(plain), seconds = /([\d.]+) s/.exec(plain);
    if (gate === "P5") return { ...cell, ...(rate ? { deathsPerMin: Number(rate[1]) } : {}), beams: Number(beams[1]) };
    if (gate === "P4") return { ...cell, deaths: Number(/(\d+) deaths/.exec(plain)[1]) };   // VS65-239
    if (gate === "P6") return { ...cell, hull: Number(/hull (\d+)/.exec(plain)[1]) };
    return { ...cell, seconds: Number(seconds[1]) };
  });
  assert.deepEqual(record.map(({ accepted, ...cell }) => cell), rows);
  for (const cell of [{ gate: "P7", level: 8, difficulty: 1, seconds: 6.3 }, { gate: "P8", level: 8, difficulty: 2, seconds: 57.2 },
    { gate: "P7", level: 11, difficulty: 1, seconds: 7.9 }]) {
    assert.ok(rows.some((row) => JSON.stringify(row) === JSON.stringify(cell)), `${cell.gate} L${cell.level}: the owner's value`);
  }
  // A P8 and a P7 cell: at the value PASS, worse FAIL, an unlisted cell FAIL.
  const current = natural.map((r) => ({ ...r, complete: true, overHard: 0, misses: 0, deaths: 0, bossDeathsPerMin: 0,
    laserHits: 0, bossEntry: { hull: 4 }, seconds: 60 + r.level * 10, wholeRoadDroughtFrames: 2500, summary: { grade: "B" }, region: {} }));
  const report = { natural: current, quick: [{ overHard: 0, misses: 0 }, { overHard: 0, misses: 0 }], region: {}, alternate: [] };
  const previous = structuredClone(report);
  const cell = (level, difficulty) => current.find((r) => r.level === level && r.difficulty === difficulty);
  const result = (id) => gates(report, { previous, accepted: record }).find((r) => r.id === id);
  cell(8, 2).wholeRoadDroughtFrames = 57.2 * 50;
  assert.equal(result("P8").result, "PASS");
  assert.match(result("P8").note, /P8 L8 ACE 57\.2 s/);
  assert.equal(gates(report, { previous }).find((r) => r.id === "P8").result, "FAIL", "no record: the ordinary rule");
  cell(8, 2).wholeRoadDroughtFrames = 57.3 * 50;
  assert.equal(result("P8").result, "FAIL", "worse than the accepted value");
  cell(8, 2).wholeRoadDroughtFrames = 2500;
  cell(8, 1).seconds = cell(7, 1).seconds + 6.3;
  for (let level = 9; level <= 12; level += 1) cell(level, 1).seconds = cell(level - 1, 1).seconds + 10;
  assert.equal(result("P7").result, "PASS");
  cell(8, 1).seconds = cell(7, 1).seconds + 6.2;
  for (let level = 9; level <= 12; level += 1) cell(level, 1).seconds = cell(level - 1, 1).seconds + 10;
  assert.equal(result("P7").result, "FAIL", "a 6.2 s step is worse than 6.3 s");
  assert.equal(acceptedCell(record, "P7", { level: 8, difficulty: 2 }), null, "only the PILOT cell is accepted");
});

// VS65-239 (owner decision 2026-12-09 ~21:50, 1): L11 ACE is accepted at its
// measured values - P4 11 deaths, P5 3.47 /min and 4 beams, P6 boss-entry
// hull 1; at those values or better PASS, worse FAIL.
test("the accepted L11 ACE cell: P4, P5 and P6 pass at the owner's values or better only", async () => {
  const record = JSON.parse(await fs.readFile(path.join(repo, "tools/gauntlet/accepted-cells.json"), "utf8")).cells;
  const of = (gate) => acceptedCell(record, gate, { level: 11, difficulty: 2 });
  assert.deepEqual([of("P4").deaths, of("P5").deathsPerMin, of("P5").beams, of("P6").hull], [11, 3.47, 4, 1]);
  const base = natural.map((r) => ({ ...r, complete: true, overHard: 0, misses: 0, deaths: 8, bossDeaths: 2, fightFrames: 3000 * 2 / 2.31,
    laserHits: 3, bossEntry: { hull: 6 }, seconds: 60 + r.level * 10, wholeRoadDroughtFrames: 2500, summary: { grade: "B" }, region: {} }));
  const previous = { natural: base, quick: [], region: {}, alternate: [] };
  const run = (change) => {
    const current = structuredClone(base);
    change(current.find((r) => r.level === 11 && r.difficulty === 2));
    const report = { natural: current, quick: [{ overHard: 0, misses: 0 }, { overHard: 0, misses: 0 }], region: {}, alternate: [] };
    return (id) => gates(report, { previous, accepted: record }).find((r) => r.id === id);
  };
  const measured = run((r) => Object.assign(r, { deaths: 11, bossDeaths: 2, fightFrames: Math.round(3000 * 2 / 3.47), laserHits: 4, bossEntry: { hull: 1 } }));
  for (const id of ["P4", "P5", "P6"]) assert.equal(measured(id).result, "PASS", `${id} at the accepted value`);
  assert.match(measured("P4").note, /P4 L11 ACE 11 deaths/);
  assert.match(measured("P6").note, /P6 L11 ACE hull 1/);
  assert.equal(run((r) => { r.deaths = 12; })("P4").result, "FAIL", "12 deaths is worse than 11");
  assert.equal(run((r) => { r.laserHits = 5; })("P5").result, "FAIL", "5 beams is worse than 4");
  assert.equal(run((r) => { r.bossEntry = { hull: 0 }; })("P6").result, "FAIL", "hull 0 is worse than 1");
  assert.equal(run((r) => { r.bossEntry = { hull: 2 }; })("P6").result, "PASS", "hull 2 is better than 1");
  assert.equal(acceptedCell(record, "P4", { level: 11, difficulty: 1 }), null, "only the ACE cell is accepted");
});

// VS65-236: the Sever's first phase is "dive"; the capture takes it as the
// entry pose. A type with an "enter" phase keeps its names.
test("a type without an enter phase enters on its first phase", () => {
  assert.deepEqual(phaseNames({ dive: 0, warn: 1, fire: 2, exit: 3 }), { 1: "enter", 2: "warn", 3: "fire", 4: "exit" });
  assert.deepEqual(phaseNames({ enter: 13, warn: 14, fire: 15, spent: 16, exit: 17 }),
    { 14: "enter", 15: "warn", 16: "fire", 17: "spent", 18: "exit" });
});

// VS65-239 (owner decision 2026-12-09 ~21:50, 4): the Spread fixture stages
// the booster by pokes and sorts a capped type's hits - the first Spread hit
// at full HP capped (with the deflect frame it showed), later ones passed.
test("the Spread fixture: staged booster pokes, capped and passed hits with their deflect frames", () => {
  const labels = { ENTITY_STATE: 0x8014, ENTITY_TIMER: 0x8030, ENTITY_MOVE_ACCUMULATOR: 0x802c };
  assert.equal(spreadPokes(labels, 1057), "1057:8016=04,8032=58,802E=02", "slot 2: Spread, 600 frames");
  assert.deepEqual(spreadFixtures(new Set([11, 8])).map((r) => r.tag),
    ["spread-L8-D0", "spread-L8-D1", "spread-L8-D2", "spread-L11-D0", "spread-L11-D1", "spread-L11-D2"]);
  const events = parseEvents([
    ...[10, 11, 12].map((f) => `live,${f},0,198,1,${f * 4},0`),
    "hit,12,0,198,0", "deflect,12,0,198,4",
    ...[13, 14].map((f) => `live,${f},0,198,2,60,1`),
    ...[30, 31].map((f) => `live,${f},0,198,2,60,1`),           // the next member: a gap
    "hit,31,0,198,0", "deflect,31,0,198,5", "kill,33,0,198,1",
    "deflect,40,1,195,4",                                       // another look (a shield's block frame)
  ].join("\n"));
  const rows = [10, 11, 12, 13, 14, 30, 31, 32, 33, 40].map((frame) => ({ frame, pickup_booster_state: frame === 33 ? 0 : 4 }));
  const result = spreadObservations(rows, events, [198]);
  assert.equal(result.encounters.length, 2, "a gap in the live frames is the next member");
  assert.deepEqual(result.encounters.map((e) => e.hits.map((h) => [h.frame, h.result, h.deflect])),
    [[[12, "capped", 4]], [[31, "capped", 5], [33, "basic", undefined]]]);
  assert.deepEqual([result.spreadHits, result.capped, result.passed, result.basic, result.deflectsShown, result.kills], [2, 2, 0, 1, 2, 1]);
  // A deflect event after a survived hit is the encounter's deflect pose; after a block it is not.
  const observed = regionObservations([10, 11, 12, 13, 14].map((frame) => row(frame)), events.filter((e) => e.frame <= 14));
  assert.equal(observed.encounters[0].poses.deflect, 12);
  const blocked = regionObservations([10, 11, 12].map((frame) => row(frame)), parseEvents(
    ["live,10,0,198,1,40,0", "live,11,0,198,1,44,0", "block,12,0,198,0", "deflect,12,0,198,4", "live,12,0,198,1,48,0"].join("\n")));
  assert.equal(blocked.encounters[0].poses.deflect, undefined, "a block's frame is no deflect");
});

// VS65-250 (owner decision 2026-12-10 #1): the Harpoon's P2 on L9 is accepted
// at its measured values - the natural bot kills every tracking Harpoon (6 of
// 6, no escape). At that share or lower and those escapes or more PASS; the
// reveal level must still meet it on every difficulty; another type's share
// keeps the ordinary 25-90 % rule.
test("the accepted P2 L9 Harpoon cell: its kill share passes at the owner's values; the reveal coverage still holds", async () => {
  const record = JSON.parse(await fs.readFile(path.join(repo, "tools/gauntlet/accepted-cells.json"), "utf8")).cells;
  const cell = record.find((c) => c.gate === "P2");
  assert.deepEqual([cell.level, cell.type, cell.kills, cell.encounters, cell.escapes], [9, "harpoon", 6, 6, 0]);
  const HARPOON = 199;
  const types = { [HARPOON]: { name: "Harpoon", reveal: 9 } };
  const run = (region) => {
    const natural36 = natural.map((r) => ({ ...r, complete: true, overHard: 0, misses: 0, deaths: 0, bossEntry: { hull: 4 },
      seconds: 60 + r.level * 10, wholeRoadDroughtFrames: 2500, summary: { grade: "B" },
      region: r.level === 9 ? { [HARPOON]: region(r.difficulty) } : {} }));
    const report = { types, natural: natural36, quick: [{ overHard: 0, misses: 0 }, { overHard: 0, misses: 0 }], region: {}, alternate: [] };
    return gates(report, { reveal: { [HARPOON]: 9 }, accepted: record }).find((r) => r.id === "P2");
  };
  const measured = run(() => ({ encounters: 2, kills: 2, escapes: 0 }));
  assert.equal(measured.result, "PASS", "6 of 6 killed, no escape: the accepted value");
  assert.match(measured.note, /P2 L9 Harpoon 6 of 6 killed, 0 escapes/);
  assert.equal(run((d) => (d === 1 ? { encounters: 0, kills: 0, escapes: 0 } : { encounters: 2, kills: 2, escapes: 0 })).result,
    "FAIL", "the reveal level must meet it on every difficulty");
  assert.equal(run(() => ({ encounters: 2, kills: 1, escapes: 1 })).result, "PASS", "a share in the band: the ordinary rule");
  const ordinary = gates({ types, natural: natural.map((r) => ({ ...r, complete: true, region: r.level === 9 ? { [HARPOON]: { encounters: 2, kills: 2, escapes: 0 } } : {} })),
    quick: [], region: {}, alternate: [] }, { reveal: { [HARPOON]: 9 } }).find((r) => r.id === "P2");
  assert.equal(ordinary.result, "FAIL", "no record: the ordinary rule");
});

// VS65-250: a contact-only type (no fire phase) is posed attacking instead of
// firing; a lock type is posed locked.
test("capture coverage: a contact-only type needs its attack pose, not a shot; a lock type its lock pose", () => {
  const poses = (look, list) => list.map((phase) => ({ look, encounter: 1, phase, host: 1 }));
  const pictures = [...poses(199, ["enter", "telegraph", "lock", "attack", "exit", "hit", "death"]),
    ...poses(201, ["enter", "telegraph", "attack", "exit", "death"])];
  const coverage = phaseCoverage(pictures, new Set([201]), { contact: new Set([199, 201]), lock: new Set([199]) });
  assert.deepEqual([coverage[199].missing, coverage[201].missing], [[], []]);
  const short = phaseCoverage(poses(199, ["enter", "telegraph", "attack", "exit", "hit", "death"]), new Set(),
    { contact: new Set([199]), lock: new Set([199]) });
  assert.deepEqual(short[199].missing, ["lock"]);
  assert.deepEqual(phaseCoverage(poses(199, ["enter", "telegraph", "exit", "hit", "death"]))[199].missing, ["fire"]);
});
