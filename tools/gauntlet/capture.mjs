import fs from "node:fs/promises";
import path from "node:path";
import { sheetPng, upscalePng } from "../../scripts/critic/capture.mjs";
import { fly, run, sha256 } from "./replay.mjs";
import { heavyVisible, readReplay, regionObservations, SPREAD_STAGE, spreadPokes } from "./metrics.mjs";

const phases = ["enter", "telegraph", "fire", "exit", "hit", "death"];

export function selectPictures(rows, events) {
  const byFrame = new Map(rows.map((row) => [row.frame, row]));
  const heavyRows = rows.filter(heavyVisible);
  const selected = [];
  const { encounters } = regionObservations(rows, events);
  for (const [index, e] of encounters.entries()) {
    const poses = { ...e.poses, "context-before": e.admission - 12, "context-after": e.lastLive + 12 };
    if (poses.heavy === undefined && heavyRows.length) {
      poses["context-heavy"] = heavyRows.reduce((nearest, row) =>
        Math.abs(row.frame - e.admission) < Math.abs(nearest.frame - e.admission) ? row : nearest).frame;
    }
    for (const [phase, frame] of Object.entries(poses)) {
      const row = byFrame.get(frame);
      if (row && row.next_start_host_frame > 0) {
        // Events are from simulation frame end. Its published glyph and
        // PairShot state appear in the raster of the following host frame.
        selected.push({ look: e.look, encounter: index + 1, phase, host: row.next_start_host_frame });
      }
    }
  }
  return selected;
}

// VS65-178 (gauntlet round 1, item 6): the boss fight, once per route. The
// entry banner, the fight 40 frames in, the first laser warning (12 frames in)
// and beam (4 frames in), the first boss part destroyed (2 frames after), the
// first hull hit, the fight's midpoint and its last frame before the defeat.
// A lane's two bits of laser_states are 1 while it warns and 2 while it fires.
export const bossPhases = ["boss-entry", "boss-engage", "boss-warning", "boss-beam", "boss-part-kill",
  "boss-hit", "boss-midfight", "boss-defeat"];

export function bossPictures(rows, session) {
  const byFrame = new Map(rows.map((row) => [row.frame, row]));
  const fight = rows.filter((row) => row.boss_entry !== 1 && row.boss_state >= 1);
  if (!fight.length) return [];
  const lane = (row, value) => [0, 1, 2, 3].some((k) => ((row.laser_states >> (2 * k)) & 3) === value);
  const entry = rows.filter((row) => row.boss_entry === 1 && row.next_start_host_frame > 0);
  const defeat = session.boss_transitions?.find((event) => event.stage === "defeat")?.trace_frame;
  const last = fight.filter((row) => defeat === undefined || row.frame < defeat).at(-1);
  const partKill = fight.find((row, i) => i > 0 && row.boss_alive < fight[i - 1].boss_alive);
  const beamDeath = fight.find((row) => row.laser_damage_calls && row.player_lives_after < row.player_lives);
  const poses = {
    "boss-entry": entry.length ? entry[Math.floor(entry.length * 3 / 4)].frame : undefined,
    "boss-engage": fight[Math.min(40, fight.length - 1)].frame,
    "boss-warning": fight.find((row) => lane(row, 1))?.frame + 12,
    "boss-beam": fight.find((row) => lane(row, 2))?.frame + 4,
    "boss-part-kill": partKill?.frame + 2,
    "boss-hit": fight.find((row) => row.player_health_after < row.player_health)?.frame,
    "boss-beam-impact": beamDeath?.frame + 2,
    "boss-midfight": fight[Math.floor(fight.length / 2)].frame,
    "boss-defeat": last?.frame,
  };
  const selected = [];
  for (const [phase, frame] of Object.entries(poses)) {
    const row = byFrame.get(frame);
    if (row && row.next_start_host_frame > 0) {
      selected.push({ look: "boss", encounter: 0, phase, host: row.next_start_host_frame });
    }
  }
  return selected;
}

function shotName(dir, host) {
  return path.join(dir, `raster-host${host}.png`);
}

export async function captureRoute(context, route, out, types, repeat) {
  const replay = await fly(context, route);
  const { rows, events, session } = await readReplay(replay);
  if (replay.status !== 0 || session.level_summary?.level_end_summary?.level !== route.level) {
    throw new Error(`Incomplete natural replay ${route.tag} at ${replay.dir}/route.log`);
  }
  const pictures = [...selectPictures(rows, events), ...bossPictures(rows, session)];
  if (!pictures.length) return [];
  const hosts = [...new Set(pictures.map(({ host }) => host))].sort((a, b) => a - b);
  const replayed = await fly(context, route, hosts);
  if (replayed.status !== 0) throw new Error(`Raster replay failed. See ${replayed.dir}/route.log`);
  if (repeat) {
    const round2 = await fly(context, { ...route, tag: `${route.tag}-repeat` }, hosts);
    if (round2.status !== 0) throw new Error(`Raster repeat failed. See ${round2.dir}/route.log`);
    for (const h of hosts) {
      if (await sha256(shotName(replayed.dir, h)) !== await sha256(shotName(round2.dir, h))) {
        throw new Error(`Nondeterministic raster on ${route.tag} host frame ${h}`);
      }
    }
  }
  for (const p of pictures) {
    const type = (types[p.look]?.name ?? `look-${p.look}`).toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    const file = p.look === "boss" ? `${route.tag}-${p.phase}-h${p.host}.png`
      : `${type}-${route.tag}-enc${p.encounter}-${p.phase}-h${p.host}.png`;
    const png = await fs.readFile(shotName(replayed.dir, p.host));
    await fs.writeFile(path.join(out, file), upscalePng(png));
  }
  return pictures;
}

// VS65-239 (owner decision 2026-12-09 ~21:50, 3-4): a capped type's deflect
// frames never occur on a natural route (no Spread at its waves, VS65-238).
// On each Spread fixture route (metrics.mjs spreadFixtures: the booster staged
// SPREAD_STAGE.lead frames before the type's first admission on the natural
// route) every encounter of a capped look gives its warning, its hits, its
// death and the three frames from each deflect on, and one sheet per
// encounter with a deflect puts them side by side with the warning
// (`*-spread-*`: staged, diagnostic pictures).
export async function captureSpread(context, route, out, types, looks) {
  const natural = { level: route.level, difficulty: route.difficulty, tag: `${route.tag}-scan` };
  const scan = await readReplay(await fly(context, natural));
  const admission = scan.events.find((e) => e.kind === "live" && looks.includes(e.look));
  if (!admission) throw new Error(`${route.tag}: the natural route never meets a capped type`);
  const staged = { ...route, stagedAt: admission.frame - SPREAD_STAGE.lead,
    pokes: spreadPokes(context.labels, admission.frame - SPREAD_STAGE.lead) };
  const replay = await fly(context, staged);
  const { rows, events } = await readReplay(replay);
  const byFrame = new Map(rows.map((row) => [row.frame, row]));
  const pictures = [];
  regionObservations(rows, events).encounters.forEach((e, index) => {
    if (!looks.includes(e.look)) return;
    const poses = { telegraph: e.poses.telegraph, hit: e.poses.hit, death: e.poses.death };
    if (e.poses.deflect !== undefined) for (const k of [0, 1, 2]) poses[`deflect-f${k}`] = e.poses.deflect + k;
    for (const [phase, frame] of Object.entries(poses)) {
      const row = byFrame.get(frame);
      if (row && row.next_start_host_frame > 0) pictures.push({ look: e.look, encounter: index + 1, phase, host: row.next_start_host_frame });
    }
  });
  if (!pictures.length) return { pictures, deflects: 0, stagedAt: staged.stagedAt };
  const hosts = [...new Set(pictures.map(({ host }) => host))].sort((a, b) => a - b);
  const shots = await fly(context, { ...staged, tag: `${route.tag}-shots` }, hosts);
  if (shots.status !== 0) throw new Error(`Raster replay failed. See ${shots.dir}/route.log`);
  const name = (look) => (types[look]?.name ?? `look-${look}`).toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  for (const p of pictures) {
    await fs.writeFile(path.join(out, `${name(p.look)}-${route.tag}-enc${p.encounter}-${p.phase}-h${p.host}.png`),
      upscalePng(await fs.readFile(shotName(shots.dir, p.host))));
  }
  let deflects = 0;
  for (const [encounter, group] of Map.groupBy(pictures, (p) => p.encounter)) {
    const order = ["telegraph", "deflect-f0", "deflect-f1", "deflect-f2", "hit"];
    const tiles = order.map((phase) => group.find((p) => p.phase === phase)).filter(Boolean);
    if (!tiles.some((p) => p.phase.startsWith("deflect"))) continue;
    deflects++;
    const sheet = sheetPng(await Promise.all(tiles.map(async (p) => ({ caption: `${p.phase} h${p.host}`,
      bytes: await fs.readFile(shotName(shots.dir, p.host)) }))), { columns: tiles.length });
    await fs.writeFile(path.join(out, `${name(group[0].look)}-${route.tag}-enc${encounter}-sheet.png`), sheet);
  }
  return { pictures, deflects, stagedAt: staged.stagedAt };
}

export function bossCoverage(pictures) {
  const observed = new Set(pictures.filter((p) => p.look === "boss").map((p) => p.phase));
  return { pictures: pictures.filter((p) => p.look === "boss").length,
    missing: bossPhases.filter((phase) => !observed.has(phase)) };
}

// VS65-221: `oneHit` - the look keys of region types whose every bound copy
// has 1 HP (the Bracket): every hit kills, so no survived-hit pose exists;
// their `death` pose is still required. VS65-250: `contact` - the look keys
// of types without a fire phase (the Harpoon, the Sledge): their `attack`
// pose (the dive, the rake) instead of `fire`; `lock` - types with a lock
// phase (the Harpoon): its `lock` pose too.
export function phaseCoverage(pictures, oneHit = new Set(), { contact = new Set(), lock = new Set() } = {}) {
  const byLook = Map.groupBy(pictures.filter((p) => p.look !== "boss"), (p) => p.look);
  return Object.fromEntries([...byLook].map(([look, entries]) => {
    const observed = new Set(entries.map((p) => p.phase));
    const key = Number(look);
    const required = [
      ...phases.filter((phase) => !(phase === "hit" && oneHit.has(key)) && !(phase === "fire" && contact.has(key))),
      ...(contact.has(key) ? ["attack"] : []), ...(lock.has(key) ? ["lock"] : []),
    ];
    return [look, { pictures: entries.length, missing: required.filter((phase) => !observed.has(phase)),
      concurrentHeavy: observed.has("heavy"), heavyContext: observed.has("context-heavy") }];
  }));
}

export function regionRouteLevels(manifest) {
  const runs = manifest.regionRuns?.runs?.filter((run) => run.content);
  if (!runs?.length || runs.some((run) => !run.content.bindings?.length)) return null;
  return new Set(runs.flatMap((run) => run.content.bindings.map((binding) => binding.level)));
}

export async function legacyPoses(context, output) {
  // Existing plan and 29-pose runner use their documented fixed emulator path.
  const source = context.trace[1].slice("--atari800-source=".length);
  await fs.symlink(source, path.join(context.build, "atari800-trace"), "junction");
  const dir = path.join(context.build, "classic-poses");
  await run(context.cwd, ["scripts/critic/capture.mjs", `--out=${dir}`],
    path.join(context.build, "classic-poses.log"));
  await fs.mkdir(output);
  // Only images go to the critic. The stock tool's index and binding stay private.
  for (const file of await fs.readdir(dir, { recursive: true })) {
    if (!file.endsWith(".png")) continue;
    const dest = path.join(output, file);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(path.join(dir, file), dest);
  }
}
