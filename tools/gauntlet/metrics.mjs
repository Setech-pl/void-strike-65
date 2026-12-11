import fs from "node:fs/promises";
import path from "node:path";
import { readJson } from "./replay.mjs";

export const difficulties = ["ROOKIE", "PILOT", "ACE"];
export const natural = Array.from({ length: 12 }, (_, i) =>
  difficulties.map((_, difficulty) => ({ level: i + 1, difficulty, tag: `L${i + 1}-D${difficulty}` }))).flat();

// VS65-184: the VS65-183 play tester's aggressive profile on all 36 cells -
// the road sweep wider and faster (HPOS 78-170, 56 frames a side), the ship
// held at mid-screen (Y 146-153), the rail guns first in the fight. Its
// capital frames exceeded the PAL gate (worst 33,550 here); P1 times it.
export const aggressivePolicy = "boss-aim-careless-aggressive";
export const aggressive = natural.map(({ level, difficulty }) => ({
  level, difficulty, tag: `agg-L${level}-D${difficulty}`, policy: aggressivePolicy,
}));

export const fixtures = [
  ...[1, 4, 8, 12].map((level) => [level, 1, "hunt", "hunt"]),
  [9, 0, "dodge", "boss-aim-dodge"], [10, 1, "dodge", "boss-aim-dodge"],
  [11, 1, "dodge", "boss-aim-dodge"], [10, 1, "dodgefit", "boss-aim-careful-dodge"],
  [11, 1, "dodgefit", "boss-aim-careful-dodge"],
  ...[2, 5, 8, 11].map((level) => [level, 1, "dock", "l2-brake"]),
].map(([level, difficulty, fixture, policy]) => ({
  level, difficulty, tag: `alt-${fixture}-L${level}-D${difficulty}`, fixture, policy, dock: fixture === "dock",
}));

const columns = ("frame next_start_host_frame player_health player_health_after player_lives player_lives_after " +
  "boss_entry boss_state laser_damage_calls director_sector wall_cycles slot1_state slot1_type pickup_state " +
  "pickup_booster_state live_heavy_formation laser_states boss_alive enemy_hpos1 enemy_hpos2 " +
  "enemy_pmg_rows1 enemy_pmg_rows2").split(" ");

// VS65-178 (critic round 1 F4/F5): a live Heavy formation is not a drawn Heavy.
// Its first frame publishes no PMG rows yet and its last ones run off the
// playfield (HPOS < 48), so a picture must show a member: PMG rows published
// and its left edge well inside the playfield (HPOS 64-176).
export function heavyVisible(row) {
  return Boolean(row.live_heavy_formation) && [1, 2].some((n) => row[`enemy_pmg_rows${n}`] >= 8 &&
    row[`enemy_hpos${n}`] >= 64 && row[`enemy_hpos${n}`] <= 176);
}

export function parseRows(text) {
  const lines = text.trimEnd().split(/\r?\n/);
  const fields = lines.shift().split(",");
  const indexes = columns.map((field) => {
    const index = fields.indexOf(field);
    if (index < 0) throw new Error(`Missing native trace field ${field}`);
    return index;
  });
  return lines.map((line) => {
    const cells = line.split(",");
    return Object.fromEntries(columns.map((field, i) => {
      const value = cells[indexes[i]];
      if (!/^-?\d+$/.test(value ?? "")) throw new Error(`Invalid trace value for ${field}: ${value}`);
      return [field, Number(value)];
    }));
  });
}

const legacyPhases = { 1: "enter", 2: "warn", 5: "exit" };

export function parseEvents(text, phases = {}, lookMap = {}) {
  return text.trim().split(/\r?\n/).filter(Boolean).map((line) => {
    const [kind, ...fields] = line.split(",");
    if (!["live", "hit", "kill", "block", "death", "fire", "bolt", "contact", "dock", "heal", "deflect"].includes(kind) ||
        fields.length !== (kind === "live" ? 6 : 4) || fields.some((x) => !/^\d+$/.test(x))) {
      throw new Error(`Invalid region trace event: ${line}`);
    }
    const [frame, slot, rawLook, value, y, armed] = fields.map(Number);
    // VS65-195: the run's own look key -> the type's campaign-wide key.
    const look = lookMap[rawLook] ?? rawLook;
    const phase = kind === "live" ? (phases[look] ?? legacyPhases)[value] : undefined;
    return { kind, frame, slot, look, value, phase, y, armed: Boolean(armed) };
  });
}

// Slot identity is per admission. A bolt keeps its look after its emitter
// dies or its slot is reused. Kill and first breakup can be separate ticks.
export function regionObservations(rows, events) {
  const encounters = [];
  const types = {};
  const active = new Map();
  const byFrame = Map.groupBy(events, (event) => event.frame);
  const get = (look) => types[look] ??= {
    encounters: 0, kills: 0, escapes: 0, unresolved: 0, shots: 0,
    boltHull: 0, contactHull: 0, deathsCaused: 0, killFrames: [], peak: 0,
    // VS65-212: player shots that hurt it (survived or lethal) and shots its
    // shield blocked (a miss for accuracy, owner rule 2026-12-03).
    hits: 0, blocked: 0,
  };
  for (const row of rows) {
    const frameEvents = byFrame.get(row.frame) ?? [];
    const liveSlots = new Set(frameEvents.filter((e) => e.kind === "live").map((e) => e.slot));
    for (const e of frameEvents) {
      if (e.kind === "dock" || e.kind === "heal") continue;
      const stats = get(e.look);
      const current = active.get(e.slot);
      if (e.kind === "live") {
        let encounter = current;
        if (!encounter || encounter.outcome || encounter.look !== e.look) {
          if (current && !current.outcome) {
            current.outcome = "unresolved";
            get(current.look).unresolved++;
          }
          encounter = { look: e.look, slot: e.slot, admission: row.frame, poses: {}, outcome: null };
          encounters.push(encounter);
          active.set(e.slot, encounter);
          stats.encounters++;
        }
        stats.peak = Math.max(stats.peak, row.wall_cycles);
        encounter.lastLive = row.frame;
        if (heavyVisible(row) && e.y >= 24) encounter.poses.heavy ??= row.frame;
        // VS65-250: the entry pose is the encounter's first drawn frame (the
        // Harpoon's enter phase ends on the frame it reaches the drawn top).
        if (e.y >= 24 && (e.phase === "enter" || !encounter.drawn)) encounter.poses.enter ??= row.frame;
        if (e.y >= 24) encounter.drawn = true;
        // VS65-250: the Harpoon warns while it tracks; its lock frame is a
        // pose of its own; a contact-only type's attack (the Harpoon's dive,
        // the Sledge's rake) is posed 8 frames in, the body on its way.
        if ((e.phase === "warn" || e.phase === "track") && e.armed) encounter.poses.telegraph ??= row.frame;
        if (e.phase === "lock" && e.armed) encounter.poses.lock ??= row.frame;
        if (e.phase === "dive" || e.phase === "rake") {
          encounter.attackFrames = (encounter.attackFrames ?? 0) + 1;
          if (encounter.attackFrames === 8) encounter.poses.attack ??= row.frame;
        }
        if (e.phase === "exit") encounter.poses.exit ??= row.frame;
      } else if (e.kind === "bolt" || e.kind === "contact") {
        stats[e.kind + "Hull"] += e.value & 255;
        stats.deathsCaused += e.value >> 8;
      } else if (e.kind === "death") {
        if (current?.look === e.look) current.poses.death ??= row.frame;
      } else if (e.kind === "deflect") {
        // VS65-239: a capped type's deflect frame after a survived hit (a
        // shield's block frame follows a block, not a hit: not a deflect).
        if (current?.look === e.look && !current.outcome && current.lastHit === "hit") current.poses.deflect ??= row.frame;
      } else {
        if (!current || current.look !== e.look || current.outcome) {
          throw new Error(`Region ${e.kind} without admission at frame ${row.frame}, slot ${e.slot}, look ${e.look}`);
        }
        stats.peak = Math.max(stats.peak, row.wall_cycles);
        if (e.kind === "kill") {
          current.outcome = "kill";
          stats.kills++;
          stats.hits++;
          stats.killFrames.push(row.frame - current.admission);
        } else {
          current.poses[e.kind] ??= row.frame;
          if (e.kind === "fire") stats.shots++;
          if (e.kind === "hit") stats.hits++;
          if (e.kind === "block") stats.blocked++;
          if (e.kind === "hit" || e.kind === "block") current.lastHit = e.kind;
        }
      }
    }
    for (const [slot, encounter] of active) {
      if (liveSlots.has(slot) || encounter.outcome) continue;
      // Slot loss at a phase boundary or reset is not proof of an escape.
      const lastSector = encounter.sector;
      const escaped = encounter.poses.exit !== undefined && !row.boss_entry &&
        row.director_sector === lastSector && row.player_lives_after >= row.player_lives;
      encounter.outcome = escaped ? "escape" : "unresolved";
      get(encounter.look)[escaped ? "escapes" : "unresolved"]++;
    }
    for (const slot of liveSlots) active.get(slot).sector = row.director_sector;
  }
  for (const encounter of active.values()) {
    if (!encounter.outcome) {
      encounter.outcome = "unresolved";
      get(encounter.look).unresolved++;
    }
  }
  return { types, encounters };
}

const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const median = (a) => {
  const sorted = [...a].sort((x, y) => x - y);
  return mean(sorted.slice(Math.floor((a.length - 1) / 2), Math.floor(a.length / 2) + 1));
};

export function summarize(route, rows, events, session, timing, sectors, status) {
  const entry = rows.find((row) => row.boss_entry === 1);
  const play = rows.filter((row) => row.boss_entry !== 1);
  const fight = play.find((row) => row.boss_state >= 1);
  const defeat = session.boss_transitions?.find((event) => event.stage === "defeat");
  const activeFrames = defeat?.active_gameplay_frame ?? play.length;
  const fightFrames = defeat?.fight_clock ?? (fight ? play.filter((r) => r.frame >= fight.frame &&
    r.frame < (defeat?.trace_frame ?? Infinity)).length : 0);
  const deaths = play.filter((r) => r.player_lives_after < r.player_lives);
  const bossDeaths = deaths.filter((r) => r.boss_state >= 1).length;
  const beams = play.filter((r) => r.laser_damage_calls && (
    r.player_health_after < r.player_health || r.player_lives_after < r.player_lives));
  const bossSectorStart = play.find((r) => r.director_sector === sectors - 1)?.frame ?? entry?.frame;
  const weaponFrames = [];
  const boostFrames = { Rapid: 0, Spread: 0, Shield: 0 };
  const names = { 3: "Rapid", 4: "Spread", 5: "Shield" };
  let priorPickup = 0, weaponsCollected = 0;
  for (const row of play) {
    if (priorPickup !== 2 && row.slot1_state === 2 && row.slot1_type < 3 &&
        row.frame < bossSectorStart) weaponFrames.push(row.frame);
    if (priorPickup === 2 && row.slot1_state !== 2 && row.pickup_state >= 3) weaponsCollected++;
    priorPickup = row.slot1_state;
    const name = names[row.pickup_booster_state];
    if (name) boostFrames[name]++;
  }
  const interiorGaps = weaponFrames.slice(1).map((frame, i) => frame - weaponFrames[i]);
  const allGaps = weaponFrames.length ? [
    weaponFrames[0], ...interiorGaps, bossSectorStart - weaponFrames.at(-1),
  ] : [bossSectorStart];
  const roadFrames = activeFrames - fightFrames;
  const stats = session.level_summary?.level_end_summary;
  const audit = timing.audits.find((entry) => entry.session === session.id);
  if (!audit) throw new Error(`Missing PAL timing audit for ${session.id}`);
  const region = regionObservations(rows, events);
  const boostTotal = Object.values(boostFrames).reduce((a, b) => a + b, 0);
  return {
    ...route, status, complete: stats?.level === route.level,
    frames: play.length, activeFrames, roadFrames, fightFrames,
    flightSeconds: roadFrames / 50, fightSeconds: fightFrames / 50, seconds: activeFrames / 50,
    bossEntry: entry ? { frame: entry.frame, hull: entry.player_health } : null,
    deaths: deaths.length, bossDeaths, bossDeathsPerMin: fightFrames ? bossDeaths * 3000 / fightFrames : null,
    laserHits: beams.length, laserDeaths: beams.filter((r) => r.player_lives_after < r.player_lives).length,
    dockUses: events.filter((e) => e.kind === "dock").length,
    dockHull: events.filter((e) => e.kind === "heal").reduce((n, e) => n + e.value, 0),
    boostFrames, boostUptimePct: 100 * boostTotal / play.length, weaponsCollected,
    roadWeaponCount: weaponFrames.length,
    roadWeaponGapMax: interiorGaps.length ? Math.max(...interiorGaps) : null,
    wholeRoadDroughtFrames: Number.isInteger(bossSectorStart) ? Math.max(...allGaps) : null,
    summary: stats ? { score: stats.score, grade: stats.grade } : null,
    peak: audit.maximum_wall_cycles, overHard: audit.rows_over_hard_gate,
    misses: audit.distinct_miss_events,
    region: region.types,
  };
}

// VS65-239 (owner decision 2026-12-09 ~21:50, 4: "prove Spread resistance in
// play"): the Spread fixture. The natural bot never meets a capped type with
// Spread (VS65-238: 0 of 59 Sever hits), so each cell of a level that binds
// one is flown again with the Spread booster STAGED by RAM pokes (booster slot
// 2: state 4 = Spread, its 600-frame timer) `lead` frames before the type's
// first admission on that cell's natural route - a diagnostic fixture, not
// natural play, outside P1-P10. The bot is the natural one.
export const SPREAD_STAGE = { lead: 60, slot: 2, state: 4, frames: 600 };
export function spreadPokes(labels, frame) {
  const { slot, state, frames } = SPREAD_STAGE;
  const byte = (name, value) => `${(labels[name] + slot).toString(16).toUpperCase()}=${value.toString(16).toUpperCase().padStart(2, "0")}`;
  return `${frame}:${byte("ENTITY_STATE", state)},${byte("ENTITY_TIMER", frames & 255)},${byte("ENTITY_MOVE_ACCUMULATOR", frames >> 8)}`;
}
export function spreadFixtures(cappedLevels) {
  return [...cappedLevels].sort((a, b) => a - b).flatMap((level) => difficulties.map((_, difficulty) =>
    ({ level, difficulty, tag: `spread-L${level}-D${difficulty}`, fixture: "spread" })));
}
// Every hit on the capped looks, in order, per encounter: a Spread hit at full
// HP that the plate took (`capped`: the member survives - one point, the
// deflect frame) or not (`passed`: the stock Spread damage, a kill), a Spread
// hit after the plate (`passed`) and a basic hit (`basic`); with its frame,
// and the deflect frame the hit showed (4 in transit, 5 the armed deflect).
export function spreadObservations(rows, events, looks) {
  const booster = new Map(rows.map((row) => [row.frame, row.pickup_booster_state]));
  const encounters = [];
  const open = new Map();
  for (const e of events) {
    if (!looks.includes(e.look)) continue;
    let encounter = open.get(e.slot);
    if (e.kind === "live") {
      // A member is live on consecutive frames; a gap is the next member.
      if (!encounter || encounter.closed || encounter.last !== e.frame - 1) {
        encounter = { look: e.look, admission: e.frame, hits: [], closed: false };
        encounters.push(encounter);
        open.set(e.slot, encounter);
      }
      encounter.last = e.frame;
      continue;
    }
    if (!encounter || encounter.closed) continue;
    if (e.kind === "deflect") {
      const last = encounter.hits.at(-1);
      if (last && last.frame === e.frame && last.kind === "hit" && last.deflect === undefined) last.deflect = e.value;
      else if (last?.deflect !== undefined) last.deflectFrames = [...(last.deflectFrames ?? []), e.frame];
      continue;
    }
    if (e.kind !== "hit" && e.kind !== "kill") continue;
    const spread = booster.get(e.frame) === SPREAD_STAGE.state;
    const first = encounter.hits.length === 0;
    const result = !spread ? "basic" : first && e.kind === "hit" ? "capped" : "passed";
    encounter.hits.push({ frame: e.frame, kind: e.kind, weapon: spread ? "spread" : "basic", result });
    if (e.kind === "kill") encounter.closed = true;
  }
  const all = encounters.flatMap((encounter) => encounter.hits);
  const count = (result) => all.filter((hit) => hit.result === result).length;
  return {
    encounters: encounters.map(({ look, admission, last, hits }) => ({ look, admission, last, hits })),
    spreadHits: all.filter((hit) => hit.weapon === "spread").length,
    capped: count("capped"), passed: count("passed"), basic: count("basic"),
    deflectsShown: all.filter((hit) => hit.deflect !== undefined).length,
    kills: all.filter((hit) => hit.kind === "kill").length,
  };
}

export async function readReplay(replay) {
  const { dir, id } = replay;
  const [csv, region, focused, timing] = await Promise.all([
    fs.readFile(path.join(dir, `${id}.csv`), "utf8"), fs.readFile(path.join(dir, "region.csv"), "utf8"),
    readJson(path.join(dir, `${id}-focused-run.json`)), readJson(path.join(dir, "pal-timing-audit.json")),
  ]).catch((error) => { throw new Error(`${id}: ${error.message}\n${dir}/route.log`); });
  const session = focused.sessions.find((s) => s.id === id);
  if (!session) throw new Error(`Missing focused session ${id} in ${dir}`);
  return { rows: parseRows(csv), events: parseEvents(region, replay.phases, replay.lookMap), session, timing };
}

export function totals(routes) {
  return difficulties.map((difficulty, d) => {
    const cells = routes.filter((r) => r.difficulty === d);
    const sum = (field) => cells.reduce((n, r) => n + (r[field] ?? 0), 0);
    const score = cells.reduce((n, r) => n + Number(r.summary?.score ?? 0), 0);
    return {
      difficulty, cells: cells.length, deaths: sum("deaths"), bossDeaths: sum("bossDeaths"),
      bossDeathsPerMin: sum("fightFrames") ? sum("bossDeaths") * 3000 / sum("fightFrames") : null,
      laserHits: sum("laserHits"), laserDeaths: sum("laserDeaths"), dockUses: sum("dockUses"),
      dockHull: sum("dockHull"), score, hullMedian: median(cells.map((r) => r.bossEntry?.hull).filter(Number.isFinite)),
    };
  });
}

export function typeTotals(routes) {
  const totalsByLook = {};
  for (const route of routes) {
    for (const [look, stats] of Object.entries(route.region)) {
      const result = totalsByLook[look];
      if (!result) {
        totalsByLook[look] = { ...stats, killFrames: [...stats.killFrames] };
        continue;
      }
      for (const key of ["encounters", "kills", "escapes", "unresolved", "shots", "boltHull", "contactHull", "deathsCaused",
        "hits", "blocked"]) {
        result[key] += stats[key];
      }
      result.peak = Math.max(result.peak, stats.peak);
      result.killFrames.push(...stats.killFrames);
    }
  }
  return Object.fromEntries(Object.entries(totalsByLook).map(([look, stats]) =>
    [look, { ...stats, killShare: stats.kills / stats.encounters, medianKillFrames: median(stats.killFrames) }]));
}

// VS65-213 (owner decision 2026-12-07 ~16:40, 3): with the Shutter's L6 and
// L9 recurrences the +8 s rule is relaxed for L6 and L9 only - each must still
// be longer than the level before it (strictly), by any margin. Every other
// level keeps the full step. VS65-221 (owner brief of 2026-12-08, option A
// of VS65-218): L6 is the Scuttle and the Bracket now; the relaxation stands
// for L6 and L9.
export const relaxedStepLevels = [6, 9];

// VS65-236 (owner decision 2026-12-09 ~18:20, 1): the accepted-cells record
// (tools/gauntlet/accepted-cells.json, a copy of the decision file's table).
// A cell that fails its gate's ordinary rule passes only at its accepted value
// or better, rounded as the record shows it; worse fails. The CLI passes the
// record; gates() alone accepts nothing.
const round = (value, digits) => Math.round(value * 10 ** digits) / 10 ** digits;
export function acceptedCell(accepted, gate, route) {
  return accepted.find((c) => c.gate === gate && c.level === route.level && c.difficulty === route.difficulty) ?? null;
}
const cellName = (c) => `${c.gate} L${c.level} ${c.gate === "P2" ? c.type[0].toUpperCase() + c.type.slice(1) : difficulties[c.difficulty]}`;
// VS65-250 (owner decision 2026-12-10 #1): a P2 cell is a type's (by name, at
// its reveal level): its kill share and escapes from the reveal level on pass
// at the accepted values or better - a share no higher, escapes no fewer. The
// reveal level must still meet the type on every difficulty.
export function acceptedTypeCell(accepted, level, name) {
  return accepted.find((c) => c.gate === "P2" && c.level === level && c.type === name?.toLowerCase()) ?? null;
}

export function gates(report, { previous, reveal = {}, step = 8, bossChanged = false, relaxed = relaxedStepLevels,
  accepted = [] } = {}) {
  const current = report.natural;
  const complete = current.length === 36 && current.every((r) => r.complete);
  const compared = previous?.natural ?? [];
  const paired = current.map((r) => [r, compared.find((p) => p.level === r.level && p.difficulty === r.difficulty)]);
  const comparable = complete && compared.length === 36 && paired.every(([, p]) => p);
  const check = (id, name, test, note) => ({ id, name, result: test == null ? "SKIP" : test ? "PASS" : "FAIL", note });
  const revealEntries = Object.entries(reveal);
  // VS65-190 owner decision: 14 deaths is the new L12 ACE finale reference.
  // P5 still uses the original comparison data for boss deaths and beam hits.
  const deathReference = (route) => route.level === 12 && route.difficulty === 2 ? 14 : route.deaths;
  const currentTotals = totals(current);
  const prevTotals = totals(compared.map((route) => ({ ...route, deaths: deathReference(route) })));
  const medianOf = (routes) => median(routes.map((r) => r.bossEntry?.hull).filter(Number.isFinite));
  // VS65-184: the aggressive routes are timed with the natural and quick ones.
  const aggressiveTimings = report.aggressive ?? [];
  const timings = [...current, ...aggressiveTimings, ...report.quick];
  // Round 3's stored rate divided by 100. Recompute from the source counts.
  const deathRate = (r) => r.fightFrames > 0 ? 3000 * r.bossDeaths / r.fightFrames : r.bossDeathsPerMin;
  // The accepted cells a gate leaned on, named in its note (filled while the
  // checks run; each note is built after its own check's test).
  const used = new Set();
  const acceptedNote = (gate) => {
    const cells = [...used].filter((c) => c.gate === gate);
    return cells.length ? `; accepted cells at their values: ${cells.map((c) =>
      `${cellName(c)} ${c.gate === "P5" ? `${c.deathsPerMin ?? "rule"} /min, ${c.beams} beams` :
        c.gate === "P4" ? `${c.deaths} deaths` : c.gate === "P6" ? `hull ${c.hull}` :
        c.gate === "P2" ? `${c.kills} of ${c.encounters} killed, ${c.escapes} escapes` : `${c.seconds.toFixed(1)} s`}`).join(", ")}` : "";
  };
  return [
    check("P1", "PAL frame and miss gate", complete && report.quick.length === 2 &&
      aggressiveTimings.length === aggressive.length &&
      timings.every((r) => r.overHard === 0 && r.misses === 0),
      `${current.length} natural + ${aggressiveTimings.length} aggressive + ${report.quick.length} quick routes`),
    // VS65-181 (owner default 1 of 2026-12-04) let L1's tuned reveal go
    // without a kill. VS65-185 (owner decision 2026-12-04 06:55: "Lockbolt
    // removed from L1 ... P2 counts from L2"): the reveal level must meet the
    // type on every difficulty, and the kill share (and an escape) counts from
    // the reveal level on - L2 and L3 for the Lockbolt.
    check("P2", "Reveal coverage and kill share from the reveal level", complete && revealEntries.length ? revealEntries.every(([look, level]) => {
      const sameLevel = current.filter((r) => r.level === level);
      const window = current.filter((r) => r.level >= level && r.region[look]?.encounters > 0);
      const sum = (key) => window.reduce((n, r) => n + (r.region[look]?.[key] ?? 0), 0);
      const share = sum("encounters") ? sum("kills") / sum("encounters") : 0;
      if (!sameLevel.every((r) => r.region[look]?.encounters > 0)) return false;
      if (sum("escapes") > 0 && share >= 0.25 && share <= 0.90) return true;
      const cell = acceptedTypeCell(accepted, level, report.types?.[look]?.name);
      if (cell === null || share > cell.kills / cell.encounters + 1e-9 || sum("escapes") < cell.escapes) return false;
      used.add(cell);
      return true;
    }) : null, "Reveal level met on every difficulty; kill share 25-90 % from the reveal level on" + acceptedNote("P2")),
    check("P3", "Region damage and ROOKIE deaths", complete ? current.every((r) => {
      const limit = [2, Infinity, 4][r.difficulty];
      return Object.values(r.region).every((s) => s.boltHull + s.contactHull <= limit &&
        (r.difficulty !== 0 || s.deathsCaused === 0));
    }) : null),
    // VS65-239 (owner decision 2026-12-09 ~21:50, 1): P4 and P6 take
    // accepted cells too - the deaths at the value or fewer, the boss-entry
    // hull at the value or more.
    check("P4", "Deaths against previous round", comparable ? paired.every(([r, p]) => {
      if (r.deaths <= deathReference(p) + 1) return true;
      const cell = acceptedCell(accepted, "P4", r);
      if (!cell) return false;
      used.add(cell);
      return r.deaths <= cell.deaths;
    }) && currentTotals.every((r, i) => r.deaths <= prevTotals[i].deaths + 3) : null,
    "Per cell at most one more; per difficulty at most three more" + acceptedNote("P4")),
    // VS65-181 (owner default 2 of 2026-12-04): beam hits may fall; a cell
    // fails only when it takes more beams than before (was: exactly as many).
    check("P5", "Boss death rate and beam hits", comparable && !bossChanged ? paired.every(([r, p]) => {
      if (!Number.isFinite(deathRate(r)) || !Number.isFinite(deathRate(p))) return false;
      const rate = deathRate(r) <= deathRate(p) + 0.5;
      if (rate && r.laserHits <= p.laserHits) return true;
      const cell = acceptedCell(accepted, "P5", r);
      if (!cell) return false;
      used.add(cell);
      return (cell.deathsPerMin === undefined ? rate : round(deathRate(r), 2) <= cell.deathsPerMin) &&
        r.laserHits <= cell.beams;
    }) : null,
    bossChanged ? "Boss change declared" : "Per cell; rate increase at most 0.5/min, beam hits not above" + acceptedNote("P5")),
    check("P6", "Hull at boss entry", comparable ? paired.every(([r, p]) => {
      if (!r.bossEntry || !p.bossEntry) return false;
      if (r.bossEntry.hull >= 3 || p.bossEntry.hull < 3) return true;
      const cell = acceptedCell(accepted, "P6", r);
      if (!cell) return false;
      used.add(cell);
      return r.bossEntry.hull >= cell.hull;
    }) && medianOf(current) >= medianOf(compared) - 1 : null,
    "Per cell at least 3 unless below 3 before; median at most one lower" + acceptedNote("P6")),
    check("P7", "Level length progression", complete ? difficulties.every((_, d) => {
      const levels = current.filter((r) => r.difficulty === d).sort((a, b) => a.level - b.level);
      return levels.slice(1).every((r, i) => {
        const gap = r.seconds - levels[i].seconds;
        if (relaxed.includes(r.level) ? gap > 0 : gap + 1e-9 >= step) return true;
        const cell = acceptedCell(accepted, "P7", r);
        if (!cell) return false;
        used.add(cell);
        return round(gap, 1) >= cell.seconds;
      });
    }) : null, `At least ${step}s per level and difficulty` +
      (relaxed.length ? `; ${relaxed.map((l) => `L${l}`).join(", ")} only longer than the level before (owner 2026-12-07)` : "") +
      acceptedNote("P7")),
    check("P8", "Whole-road weapon drought", comparable ? paired.every(([r, p]) => {
      if (!Number.isFinite(r.wholeRoadDroughtFrames) || !Number.isFinite(p.wholeRoadDroughtFrames)) return false;
      if (r.wholeRoadDroughtFrames <= p.wholeRoadDroughtFrames * 1.10) return true;
      const cell = acceptedCell(accepted, "P8", r);
      if (!cell) return false;
      used.add(cell);
      return round(r.wholeRoadDroughtFrames / 50, 1) <= cell.seconds;
    }) : null, acceptedNote("P8").replace(/^; /, "")),
    check("P9", "Grades against previous round", comparable ? paired.every(([r, p]) =>
      /^[A-F]$/.test(r.summary?.grade) && /^[A-F]$/.test(p.summary?.grade) &&
      r.summary.grade.charCodeAt(0) <= p.summary.grade.charCodeAt(0) + 1) : null),
    check("P10", "Scripted repair bays", report.alternate.length ? [2, 5, 8].every((level) =>
      report.alternate.some((r) => r.level === level && r.fixture === "dock" && r.dockHull > 0)) : null),
  ];
}

const fmt = (n, digits = 1) => Number.isFinite(n) ? n.toFixed(digits) : "—";

export function markdown(report) {
  const lines = [
    "# Region enemy gauntlet metrics", "", `ATR SHA-256 \`${report.atrSha256}\``, "",
    "PAL replays at 50 Hz. The life-floor fixture permits deaths and respawns within one route.",
    "Completed routes use the active gameplay and fight clocks at boss defeat. Trace frame counts remain available in the JSON.",
    "Whole-road drought includes the opening and tail. The longest interior gap is between weapon drops.",
    "Dock use counts completed traversals, with healed hull shown separately. Hull is in tenths.", "",
    "## Difficulty totals", "",
    "| Difficulty | Deaths | Boss deaths/min | Beam hits / lethal | Dock uses / hull | Score | Median boss-entry hull |",
    "|---|---:|---:|---:|---:|---:|---:|",
    ...report.totals.map((r) => `| ${r.difficulty} | ${r.deaths} | ${fmt(r.bossDeathsPerMin, 2)} | ${r.laserHits} / ${r.laserDeaths} | ${r.dockUses} / ${r.dockHull} | ${r.score} | ${fmt(r.hullMedian)} |`),
    "", "## Natural routes", "",
    "| Level | Difficulty | Deaths | Boss deaths/min | Beam hits / lethal | Dock uses / hull | Grade / score | Boss hull | Drought / interior gap (s) | Booster % | Flight / fight / total (s) | Peak |",
    "|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
  ];
  for (const r of report.natural) {
    const seconds = (frames) => frames === null ? "—" : fmt(frames / 50);
    lines.push(`| ${r.level} | ${difficulties[r.difficulty]} | ${r.deaths} | ${fmt(r.bossDeathsPerMin, 2)} | ${r.laserHits} / ${r.laserDeaths} | ${r.dockUses} / ${r.dockHull} | ${r.summary?.grade ?? "—"} / ${r.summary?.score ?? "—"} | ${r.bossEntry?.hull ?? "—"} | ${seconds(r.wholeRoadDroughtFrames)} / ${seconds(r.roadWeaponGapMax)} | ${fmt(r.boostUptimePct)} | ${fmt(r.flightSeconds)} / ${fmt(r.fightSeconds)} / ${fmt(r.seconds)} | ${r.peak} |`);
  }
  lines.push("", "## Region enemies", "",
    "| Type | Encounters | Kills | Escapes | Unresolved | Shots | Player hits | Blocked shots | Bolt hull | Contact hull | Deaths caused | Median frames to kill | Peak live |",
    "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|");
  for (const [look, r] of Object.entries(report.region)) {
    lines.push(`| ${report.types[look]?.name ?? `Look ${look}`} | ${r.encounters} | ${r.kills} | ${r.escapes} | ${r.unresolved} | ${r.shots} | ${r.hits ?? "—"} | ${r.blocked ?? "—"} | ${r.boltHull} | ${r.contactHull} | ${r.deathsCaused} | ${r.medianKillFrames ?? "—"} | ${r.peak} |`);
  }
  if (report.aggressive?.length) {
    lines.push("", "## Aggressive routes (P1 timing)", "", "| Route | Complete | Deaths | Peak | Over 32,568 | Misses |",
      "|---|---|---:|---:|---:|---:|");
    for (const r of report.aggressive) lines.push(`| ${r.tag} | ${r.complete ? "yes" : "no"} | ${r.deaths} | ${r.peak} | ${r.overHard} | ${r.misses} |`);
  }
  if (report.spread?.length) {
    lines.push("", "## Spread fixture (VS65-239: Spread staged before the capped type's wave; diagnostic, outside P1-P10)", "",
      "| Route | Staged at | Complete | Deaths | Peak | Over 32,568 | Misses | Spread hits | Capped (deflect shown) | Passed | Basic | Hits (frame: result) |",
      "|---|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|---|");
    for (const r of report.spread) {
      const s = r.spreadResult;
      const hits = s.encounters.map((e) => e.hits.map((h) => `f${h.frame} ${h.weapon} ${h.result}${h.kind === "kill" ? " kill" : ""}` +
        `${h.deflect !== undefined ? ` (deflect ${h.deflect === 5 ? "armed" : "transit"})` : ""}`).join(", ") || "no hit").join("; ");
      lines.push(`| ${r.tag} | f${r.stagedAt} | ${r.complete ? "yes" : "no"} | ${r.deaths} | ${r.peak} | ${r.overHard} | ${r.misses} | ${s.spreadHits} | ${s.capped} (${s.deflectsShown}) | ${s.passed} | ${s.basic} | ${hits} |`);
    }
  }
  if (report.alternate.length) {
    lines.push("", "## Alternate fixtures", "", "| Route | Complete | Deaths | Beam hits | Capsules collected | Dock uses / hull |",
      "|---|---|---:|---:|---:|---:|");
    for (const r of report.alternate) lines.push(`| ${r.tag} | ${r.complete ? "yes" : "no"} | ${r.deaths} | ${r.laserHits} | ${r.weaponsCollected} | ${r.dockUses} / ${r.dockHull} |`);
  }
  lines.push("", "## PASS table", "", "| Gate | Metric | Result | Detail |", "|---|---|---|---|",
    ...report.gates.map((r) => `| ${r.id} | ${r.name} | ${r.result} | ${r.note ?? ""} |`), "");
  return lines.join("\n");
}
