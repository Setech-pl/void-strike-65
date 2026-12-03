import fs from "node:fs/promises";
import path from "node:path";
import { upscalePng } from "../../scripts/critic/capture.mjs";
import { fly, run, sha256 } from "./replay.mjs";
import { readReplay, regionObservations } from "./metrics.mjs";

const phases = ["enter", "telegraph", "fire", "exit", "hit", "death"];

export function selectPictures(rows, events) {
  const byFrame = new Map(rows.map((row) => [row.frame, row]));
  const heavyRows = rows.filter((row) => row.live_heavy_formation);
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

function shotName(dir, host) {
  return path.join(dir, `raster-host${host}.png`);
}

export async function captureRoute(context, route, out, types, repeat) {
  const replay = await fly(context, route);
  const { rows, events, session } = await readReplay(replay);
  if (replay.status !== 0 || session.level_summary?.level_end_summary?.level !== route.level) {
    throw new Error(`Incomplete natural replay ${route.tag} at ${replay.dir}/route.log`);
  }
  const pictures = selectPictures(rows, events);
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
    const file = `${type}-${route.tag}-enc${p.encounter}-${p.phase}-h${p.host}.png`;
    const png = await fs.readFile(shotName(replayed.dir, p.host));
    await fs.writeFile(path.join(out, file), upscalePng(png));
  }
  return pictures;
}

export function phaseCoverage(pictures) {
  const byLook = Map.groupBy(pictures, (p) => p.look);
  return Object.fromEntries([...byLook].map(([look, entries]) => {
    const observed = new Set(entries.map((p) => p.phase));
    return [look, { pictures: entries.length, missing: phases.filter((phase) => !observed.has(phase)),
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
