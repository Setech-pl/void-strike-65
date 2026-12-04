// The graphics critic's image set (docs/gfx/critic/CRITIC.md): fixed poses of
// the real game, replayed deterministically in the instrumented Atari800.
//
//   node scripts/critic/capture.mjs --out=<dir> [--routes=a,b] [--jobs=3] [--no-build] [--assemble] [--keep-raw] [--fresh]
//
// docs/gfx/critic/poses.json names the routes (a debug-route build that starts
// the campaign at level N, sector M, and one trace session on it) and the poses
// (named shots, each with a READY condition and an optional frame sequence).
//
// One emulator run per route. The trace header's dfcritic observer (scripts/
// atari800-wall-trace.h, DFCRITIC_*) writes one line per host frame at the
// vertical blank, when the picture is finished - the frame, which of the
// route's PCs ran in it and a few RAM bytes - and saves that finished picture
// (336 x 240: HPOS 44-211, scan lines 8-247, Atari800's PAL palette). The
// session's trace CSV gives the gameplay state of every gameplay frame.
// A shot's frame is chosen from those records after the run: the first frame
// where its READY condition holds (an enemy formation fully in, the boss band
// settled, the banner's bar full, PRESS FIRE drawn ...), never a fixed frame
// number or a timeout. A condition that never holds fails the capture, and so
// does a sequence whose last frame comes before its `through` condition (the
// scene's end: the BROADSIDE's impact, the break-up's last frame). A sequence
// without a fixed count stops on the exact `through` frame.
//
// The route stage keeps only the chosen frames (build/critic/<route>/); the
// assemble stage writes <out>/: stills/ and seq/ at x3 nearest neighbour
// (indexed PNG, the emulator's palette), sheets/ (each sequence on one sheet),
// contact-sheet.png, INDEX.md (what each file shows - for the critic, no code)
// and SHA256SUMS. capture.json (build, frames, timings) goes to build/critic/.
// Same build, same poses: byte-identical PNGs (tests/critic-capture.test.mjs).

import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readIndexedPng } from "../github-showcase.mjs";
import { parseViceLabels } from "../runtime-cycles.mjs";
import { atari800PalRgb } from "../atari800-pal-palette.mjs";
import { textBitmap } from "../pages/font.mjs";
import { encodeIndexedPng } from "../pages/png.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
export const POSES_PATH = path.join(root, "docs", "gfx", "critic", "poses.json");
const WORK = path.join(root, "build", "critic");
const HEADER = path.join(root, "scripts", "atari800-wall-trace.h");
export const SCALE = 3;
export const FRAME_WIDTH = 336;
export const FRAME_HEIGHT = 240;

function invariant(condition, message) {
  if (!condition) throw new Error(`critic capture: ${message}`);
}

const sha256 = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");

export function loadPoses(file = POSES_PATH) {
  const plan = JSON.parse(fs.readFileSync(file, "utf8"));
  invariant(plan.schema === "vs65-critic/1", `${file}: schema must be vs65-critic/1`);
  const names = new Set();
  for (const pose of plan.poses) {
    invariant(/^[a-z0-9-]+$/.test(pose.name) && !names.has(pose.name), `bad or repeated pose name ${pose.name}`);
    names.add(pose.name);
    invariant(plan.routes[pose.route] !== undefined, `pose ${pose.name}: no route ${pose.route}`);
    invariant(typeof pose.look === "string" && pose.look.length > 0, `pose ${pose.name}: no look`);
    invariant(pose.ready?.source === "rows" || pose.ready?.source === "vbl", `pose ${pose.name}: ready.source`);
    invariant(pose.through === undefined || ["rows", "vbl"].includes(pose.through.source), `pose ${pose.name}: through.source`);
    if (pose.seq !== undefined) {
      invariant(Number.isInteger(pose.seq.every) && pose.seq.every >= 1, `pose ${pose.name}: seq.every`);
      invariant(pose.seq.count === undefined ? pose.through !== undefined
        : Number.isInteger(pose.seq.count) && pose.seq.count >= 2, `pose ${pose.name}: seq needs a count or a through condition`);
    }
    invariant(pose.each === undefined || (pose.each === "light-look" && pose.ready.source === "vbl" && pose.seq === undefined),
      `pose ${pose.name}: each is "light-look", on a vbl READY, without seq`);
  }
  for (const [name, route] of Object.entries(plan.routes)) {
    invariant(/^\d+:\d+$/.test(route.start), `route ${name}: start must be N:M`);
    invariant(["observer", "campaign-win"].includes(route.session), `route ${name}: session`);
  }
  return plan;
}

export const routeVariant = (route) => {
  const [level, sector] = route.start.split(":");
  return `campaign-start-${level}-s${sector}`;
};

export const sessionId = (name, route) =>
  route.session === "campaign-win" ? `campaign-win-${route.start.split(":")[0]}` : `critic-${name}`;

// --- Records -----------------------------------------------------------------

export function parseCsv(text) {
  const lines = text.trim().split("\n");
  const header = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const cells = line.split(",");
    const row = {};
    header.forEach((name, i) => { row[name] = cells[i]; });
    return row;
  });
}

// heavy_armoured: 1 on every row of a Heavy formation admitted with 2+ HP and
// not in the Bomber's hue C - the armoured Raider. Since every Raider wears its
// region's colour (critic round 0 row 9, owner 2026-11-22) colpm1 no longer
// tells the armoured formation from the assault one; the trace has no armour
// flag, so the formation's admission row decides it for the whole formation.
// VS65-185: the Bomber is no longer the one Heavy in hue C - each region's
// Bomber wears its own ramp (campaign.json regions[].bomber), and a formation
// is admitted at full HP, so its admission row shows the ramp's full colour
// (its flash, +4, can equal another region's hue: Spine $66 + 4 = $6A).
const BOMBER_COLOURS = new Set(JSON.parse(fs.readFileSync(new URL("../../assets/levels/campaign.json", import.meta.url), "utf8"))
  .regions.map((region) => Number.parseInt(region.bomber.slice(1), 16)));
export function annotateRows(rows) {
  let armoured = 0;
  let live = false;
  for (const row of rows) {
    const now = Number(row.live_heavy_formation) === 1;
    if (now && !live) {
      armoured = Math.max(Number(row.enemy_member0_hp), Number(row.enemy_member1_hp)) >= 2 &&
        !BOMBER_COLOURS.has(Number(row.colpm1)) ? 1 : 0;
    }
    live = now;
    row.heavy_armoured = String(now ? armoured : 0);
  }
  return rows;
}

// Derived columns a READY condition may name next to the CSV's own.
const DERIVED = {
  lights_live: (r) => [0, 1, 2, 3].filter((i) => Number(r[`light_state${i}`]) !== 0).length,
  heavy_members_live: (r) => [0, 1, 2].filter((i) => Number(r[`enemy_member${i}_state`]) === 1).length,
  // The lowest live member of the Heavy pair (the trace carries y for two).
  heavy_y: (r) => Math.max(-1, ...[0, 1].filter((i) => Number(r[`enemy_member${i}_state`]) === 1)
    .map((i) => Number(r[`enemy_y${i}`]))),
  // The highest live member of the pair: >= 24 puts both fully under the top.
  heavy_top: (r) => Math.min(256, ...[0, 1].filter((i) => Number(r[`enemy_member${i}_state`]) === 1)
    .map((i) => Number(r[`enemy_y${i}`]))),
  // How far apart the pair's two bodies are (HPOS; 16 = touching), -1 unless both live.
  heavy_gap: (r) => (Number(r.enemy_member0_state) === 1 && Number(r.enemy_member1_state) === 1
    ? Math.abs(Number(r.enemy_x0) - Number(r.enemy_x1)) : -1),
  capital_cells: (r) => Number(r.capital_visible_allied_cells) + Number(r.capital_visible_enemy_cells),
  boss_modules_live: (r) => Number(r.boss_alive).toString(2).replace(/0/g, "").length,
  broadside_live: (r) => [0, 1, 2].filter((i) => Number(r[`broad${i}_state`]) !== 0).length,
  broadside_flying: (r) => [0, 1, 2].filter((i) => Number(r[`broad${i}_state`]) === 2).length,
  // Owner 1 is the enemy hull's turret (it fires right to left).
  broadside_hostile_impact: (r) => [0, 1, 2].filter((i) => Number(r[`broad${i}_state`]) === 3 &&
    Number(r[`broad${i}_owner`]) === 1).length,
};

// The Light kernel's per-slot pair code and screen pointer and each pair's
// look (src/c/lifecycle.c: a pair's code is LIGHT_SCREEN_CODE + 2 x pair, its
// look light_pair_key[pair]). A look is on screen when a slot drawn with its
// pair has a screen pointer.
const LIGHT_SCREEN_CODE = 0xf8;
export const LIGHT_LOOK_PEEKS = [
  ...[0, 1, 2, 3].map((i) => `_light_code+${i}`),
  ...[0, 1, 2, 3].map((i) => `_light_screen_hi+${i}`),
  ...[0, 1, 2].map((i) => `_light_pair_key+${i}`),
];

export function visibleLooks(record) {
  const looks = new Set();
  for (let slot = 0; slot < 4; slot += 1) {
    const pair = (record[`_light_code+${slot}`] - LIGHT_SCREEN_CODE) & 0xff;
    if (record[`_light_screen_hi+${slot}`] !== 0 && pair % 2 === 0 && pair < 6) looks.add(record[`_light_pair_key+${pair / 2}`]);
  }
  return looks;
}

export function column(row, name) {
  if (DERIVED[name]) return DERIVED[name](row);
  invariant(row[name] !== undefined, `no trace column ${name}`);
  return Number(row[name]);
}

// { col: v } is equality, { col: [op, v] } compares; op one of = != < <= > >=.
// A value "max" / "min" stands for that column's extreme over the whole route.
export function matches(row, where, extremes = {}) {
  return Object.entries(where).every(([name, test]) => {
    const [op, raw] = Array.isArray(test) ? test : ["=", test];
    const value = raw === "max" || raw === "min" ? extremes[`${raw}:${name}`] : raw;
    const actual = column(row, name);
    switch (op) {
      case "=": return actual === value;
      case "!=": return actual !== value;
      case "<": return actual < value;
      case "<=": return actual <= value;
      case ">": return actual > value;
      case ">=": return actual >= value;
      case "&": return (actual & value) !== 0;
      default: throw new Error(`critic capture: unknown operator ${op}`);
    }
  });
}

export function parseVbl(text, pcs, peeks) {
  return text.trim().split("\n").map((line) => {
    const [host, mask, ...bytes] = line.split(",").map(Number);
    const record = { host, pcs: new Set(pcs.filter((_, i) => (mask >> i) & 1)) };
    peeks.forEach((name, i) => { record[name] = bytes[i]; });
    return record;
  });
}

// Host frames a READY condition can be placed after or before: the first and
// the last gameplay frame, the first main-menu frame, and first:<pc> / last:<pc>
// (the first / last frame in which that probed PC ran).
export function anchors(rows, vbl) {
  const named = {
    "gameplay-start": rows.length ? column(rows[0], "start_host_frame") : Infinity,
    "gameplay-end": rows.length ? column(rows.at(-1), "next_start_host_frame") : Infinity,
    menu: vbl.find((r) => r.game_state === 1)?.host ?? Infinity,
  };
  return new Proxy(named, {
    get(target, name) {
      const match = /^(first|last):(.+)$/.exec(String(name));
      if (match === null) return target[name];
      const hits = vbl.filter((r) => r.pcs.has(match[2]));
      return hits.length === 0 ? Infinity : (match[1] === "first" ? hits[0] : hits.at(-1)).host;
    },
  });
}

// The host frame where `ready` first holds, or an Error naming why it never did.
export function resolveReady(ready, rows, vbl) {
  const at = anchors(rows, vbl);
  const after = ready.after === undefined ? -Infinity : at[ready.after];
  const before = ready.before === undefined ? Infinity : at[ready.before];
  invariant(after !== undefined && before !== undefined, `unknown anchor ${ready.after ?? ready.before}`);
  const offset = ready.offset ?? 0;
  if (ready.source === "vbl") {
    if (ready.anchor !== undefined) {
      invariant(Number.isFinite(at[ready.anchor]), `anchor ${ready.anchor} never happened`);
      return at[ready.anchor] + offset;
    }
    const hits = vbl.filter((r) => r.host > after && r.host < before &&
      (ready.pc === undefined || r.pcs.has(ready.pc)) &&
      Object.entries(ready.peek ?? {}).every(([name, value]) => r[name] === value));
    const hit = ready.nth === "last" ? hits.at(-1) : hits[(ready.nth ?? 1) - 1];
    if (hit === undefined) return new Error(`no host frame with ${JSON.stringify(ready)}`);
    return hit.host + offset;
  }
  const extremes = {};
  for (const [name, test] of Object.entries(ready.where ?? {})) {
    const raw = Array.isArray(test) ? test[1] : test;
    if (raw !== "max" && raw !== "min") continue;
    const values = rows.map((r) => column(r, name));
    extremes[`${raw}:${name}`] = raw === "max" ? Math.max(...values) : Math.min(...values);
  }
  const hold = ready.hold ?? 1;
  let run = 0;
  const candidates = [];
  rows.forEach((row, i) => {
    const host = column(row, "start_host_frame");
    run = host > after && host < before && matches(row, ready.where ?? {}, extremes) ? run + 1 : 0;
    if (run >= hold) candidates.push(i);
  });
  if (candidates.length === 0) return new Error(`no gameplay frame with ${JSON.stringify(ready)}`);
  let index = candidates[0];
  const [mode, name] = (ready.select ?? "first").split(":");
  if (mode === "max" || mode === "min") {
    for (const i of candidates) {
      const better = mode === "max" ? column(rows[i], name) > column(rows[index], name)
        : column(rows[i], name) < column(rows[index], name);
      if (better) index = i;
    }
  }
  // The picture of gameplay frame i is the one finished at the blank before
  // frame i + 1 starts: the vertical blank of next_start_host_frame - 1 is the
  // last one before it, so take the blank of the host frame it started in.
  return column(rows[index], "next_start_host_frame") + offset;
}

export function shotHosts(pose, host, end) {
  const seq = pose.seq;
  if (seq === undefined) return [host];
  const start = host + (seq.start ?? 0);
  if (seq.count !== undefined) return Array.from({ length: seq.count }, (_, i) => start + i * seq.every);
  invariant(Number.isInteger(end) && end > start, `pose ${pose.name}: through must follow the sequence start`);
  const frames = [];
  for (let frame = start; frame < end; frame += seq.every) frames.push(frame);
  frames.push(end);
  return frames;
}

// each: "light-look" - one frame per Light look the route shows: for every
// look in order of its first appearance, the first host frame (inside
// after/before) where it has been on screen `hold` blanks in a row, + offset.
export function lookHosts(ready, rows, vbl) {
  const at = anchors(rows, vbl);
  const after = ready.after === undefined ? -Infinity : at[ready.after];
  const before = ready.before === undefined ? Infinity : at[ready.before];
  const hold = ready.hold ?? 1;
  const runs = new Map();
  const chosen = new Map();
  for (const record of vbl) {
    const looks = record.host > after && record.host < before ? visibleLooks(record) : new Set();
    for (const look of [...runs.keys()]) if (!looks.has(look)) runs.delete(look);
    for (const look of looks) {
      runs.set(look, (runs.get(look) ?? 0) + 1);
      if (runs.get(look) >= hold && !chosen.has(look)) chosen.set(look, record.host + (ready.offset ?? 0));
    }
  }
  if (chosen.size === 0) return new Error(`no Light look on screen for ${hold} frames`);
  return [...chosen.values()];
}

// --- Images ------------------------------------------------------------------

export function scaleIndexed(frame, scale = SCALE) {
  const width = frame.width * scale;
  const indices = Buffer.alloc(width * frame.height * scale);
  for (let y = 0; y < frame.height; y += 1) {
    const row = Buffer.alloc(width);
    for (let x = 0; x < frame.width; x += 1) row.fill(frame.indices[y * frame.width + x], x * scale, x * scale + scale);
    for (let k = 0; k < scale; k += 1) row.copy(indices, (y * scale + k) * width);
  }
  return { width, height: frame.height * scale, indices, palette: frame.palette };
}

const paletteRows = (plte) => Array.from({ length: plte.length / 3 }, (_, i) => [plte[i * 3], plte[i * 3 + 1], plte[i * 3 + 2]]);

export function upscalePng(rawBytes, scale = SCALE) {
  const frame = readIndexedPng(rawBytes);
  invariant(frame.width === FRAME_WIDTH && frame.height === FRAME_HEIGHT,
    `capture frame is ${frame.width}x${frame.height}, not ${FRAME_WIDTH}x${FRAME_HEIGHT}`);
  const scaled = scaleIndexed(frame, scale);
  return encodeIndexedPng({ ...scaled, palette: paletteRows(frame.palette) });
}

// A sheet of indexed frames on a grey ground, each with its caption in the
// frontend lettering above it. Captions are the capture's, not the game's.
export function sheetPng(tiles, { columns, scale = 1, gap = 6 }) {
  const first = readIndexedPng(tiles[0].bytes);
  const palette = paletteRows(first.palette);
  const nearest = (rgb) => {
    let best = 0;
    palette.forEach((c, i) => {
      const d = (c[0] - rgb[0]) ** 2 + (c[1] - rgb[1]) ** 2 + (c[2] - rgb[2]) ** 2;
      const b = palette[best];
      if (d < (b[0] - rgb[0]) ** 2 + (b[1] - rgb[1]) ** 2 + (b[2] - rgb[2]) ** 2) best = i;
    });
    return best;
  };
  const ground = nearest(atari800PalRgb(0x06));
  const ink = nearest(atari800PalRgb(0x0e));
  const tileW = FRAME_WIDTH * scale;
  const tileH = FRAME_HEIGHT * scale;
  const captionH = 12;
  const rows = Math.ceil(tiles.length / columns);
  const width = gap + columns * (tileW + gap);
  const height = gap + rows * (captionH + tileH + gap);
  const indices = Buffer.alloc(width * height, ground);
  tiles.forEach((tile, n) => {
    const frame = readIndexedPng(tile.bytes);
    invariant(Buffer.from(frame.palette).equals(Buffer.from(first.palette)), "sheet frames must share one palette");
    const x0 = gap + (n % columns) * (tileW + gap);
    const y0 = gap + Math.floor(n / columns) * (captionH + tileH + gap);
    const text = textBitmap(tile.caption.toUpperCase().replace(/[^A-Z0-9 \-./:]/g, "-"), { accentRows: 0 });
    for (let y = 0; y < text.height; y += 1) {
      for (let x = 0; x < Math.min(text.width, tileW); x += 1) {
        if (text.bit(x, y)) indices[(y0 + 2 + y) * width + x0 + x] = ink;
      }
    }
    for (let y = 0; y < tileH; y += 1) {
      for (let x = 0; x < tileW; x += 1) {
        indices[(y0 + captionH + y) * width + x0 + x] = frame.indices[Math.floor(y / scale) * FRAME_WIDTH + Math.floor(x / scale)];
      }
    }
  });
  return encodeIndexedPng({ width, height, indices, palette });
}

// --- Route stage -------------------------------------------------------------

function labelsOf(variantDirectory, file) {
  return parseViceLabels(fs.readFileSync(path.join(variantDirectory, file), "utf8"));
}

// Every PC and RAM byte (label or label+N) the route's poses name.
export function probeSpec(plan, routeName) {
  const pcs = [];
  const peeks = ["game_state", "frontend_input_armed"];
  for (const pose of plan.poses.filter((p) => p.route === routeName)) {
    for (const ready of [pose.ready, pose.through].filter(Boolean)) {
      if (ready.pc !== undefined && !pcs.some((p) => p.name === ready.pc)) {
        pcs.push({ name: ready.pc, file: ready.lbl ?? "void-strike-65.lbl" });
      }
    }
    if (pose.each === "light-look") peeks.push(...LIGHT_LOOK_PEEKS.filter((name) => !peeks.includes(name)));
  }
  invariant(pcs.length <= 16 && peeks.length <= 16, `route ${routeName}: more than 16 PCs or peeks`);
  return { pcs, peeks };
}

// The probes resolved in the route's own build.
export function routeProbes(plan, routeName, variantDirectory) {
  const { pcs, peeks } = probeSpec(plan, routeName);
  // Peeks are RAM labels of the resident link or of the encounter director's
  // (the Light kernel's C state).
  const files = ["void-strike-65.lbl", "encounter-director.lbl"].map((file) => labelsOf(variantDirectory, file));
  return {
    pcs: pcs.map((p) => {
      const address = labelsOf(variantDirectory, p.file).get(p.name);
      invariant(Number.isInteger(address), `route ${routeName}: no label ${p.name} in ${p.file}`);
      return { ...p, address };
    }),
    peeks: peeks.map((name) => {
      const [label, plus] = name.split("+");
      const address = files.map((labels) => labels.get(label)).find(Number.isInteger);
      invariant(Number.isInteger(address), `no label ${label}`);
      return { name, address: address + Number(plus ?? 0) };
    }),
  };
}

// A route's run depends on its settings, its build, the trace header and the
// probes its poses need; the choice of frames also on its poses, so a pose
// edit that needs no new probe re-selects from the frames kept (all of them
// after --keep-raw) without a new run.
export function routeKey(plan, routeName, atrBytes) {
  return sha256(JSON.stringify({ route: plan.routes[routeName], atr: sha256(atrBytes),
    header: sha256(fs.readFileSync(HEADER)), probes: probeSpec(plan, routeName) }));
}

export const posesKey = (plan, routeName) => sha256(JSON.stringify(plan.poses.filter((p) => p.route === routeName)));

export const buildArgument = (route) => `--campaign-start=${route.start.replace(":", ":sector=")}`;

function buildRoute(route) {
  const result = spawnSync(process.execPath, [path.join(root, "scripts", "build.mjs"), buildArgument(route), "--quiet"],
    { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 });
  invariant(result.status === 0, `build ${buildArgument(route)} failed:\n${result.stdout}${result.stderr}`);
}

function traceArguments(name, route) {
  const args = [path.join(root, "scripts", "runtime-wall-trace.mjs"), "--atari800-source=build/atari800-trace",
    `--artifacts=build/${routeVariant(route)}`, `--only-session=${sessionId(name, route)}`];
  if (route.session === "observer") args.push(`--smoke-frames=${route.frames}`, `--smoke-difficulty=${route.difficulty}`);
  return args;
}

function traceEnvironment(name, route, probes, directory) {
  return {
    ...process.env,
    SDL_VIDEODRIVER: "dummy",
    DFTRACE_FULL_PAL_SCREENSHOTS: "1",
    DFCRITIC_OUTPUT: path.join(directory, "vbl.csv"),
    DFCRITIC_PCS: probes.pcs.map((p) => `0x${p.address.toString(16)}`).join(","),
    DFCRITIC_PEEKS: probes.peeks.map((p) => `0x${p.address.toString(16)}`).join(","),
    DFCRITIC_SHOT_PREFIX: path.join(directory, "raw", "h"),
    DFCRITIC_SHOT_FROM: "0",
    DFCRITIC_SHOT_TO: "65535",
    ...(route.session === "observer" ? {
      VS65_L2_SESSION: sessionId(name, route),
      VS65_L2_POLICY: route.policy,
      VS65_SMOKE_FIRE_DELAY: String(route.fireDelay),
      DFTRACE_HOLD_PLAYER_LIVES: "3",
    } : {}),
    ...(route.frontendDelay === undefined ? {} : { DFTRACE_FRONTEND_DELAY: String(route.frontendDelay) }),
  };
}

const running = new Set();
const stopRunning = () => {
  for (const child of running) {
    try { process.kill(-child.pid, "SIGKILL"); } catch { /* already gone */ }
  }
  process.exit(130);
};

const rawFile = (directory, host) => path.join(directory, "raw", `h-${String(host).padStart(5, "0")}.png`);

// Choose every shot of the route's poses and keep only those frames.
export function selectRoute(plan, routeName, directory, probes, rows, { keepRaw = false } = {}) {
  const vbl = parseVbl(fs.readFileSync(path.join(directory, "vbl.csv"), "utf8"),
    probes.pcs.map((p) => p.name), probes.peeks.map((p) => p.name));
  const lastHost = vbl.at(-1)?.host ?? -1;
  const shots = {};
  for (const pose of plan.poses.filter((p) => p.route === routeName)) {
    const picked = pose.each === "light-look" ? lookHosts(pose.ready, rows, vbl) : resolveReady(pose.ready, rows, vbl);
    invariant(!(picked instanceof Error), `pose ${pose.name}: ${picked?.message}`);
    const host = Array.isArray(picked) ? picked[0] : picked;
    const end = pose.through === undefined ? undefined : resolveReady(pose.through, rows, vbl);
    invariant(!(end instanceof Error), `pose ${pose.name}: through: ${end?.message}`);
    const hosts = Array.isArray(picked) ? picked : shotHosts(pose, host, end);
    for (const h of hosts) {
      invariant(h >= 0 && h <= lastHost && fs.existsSync(rawFile(directory, h)),
        `pose ${pose.name}: host frame ${h} was not captured (route ended at ${lastHost})`);
    }
    if (pose.until !== undefined) {
      const limit = anchors(rows, vbl)[pose.until];
      invariant(hosts.at(-1) < limit, `pose ${pose.name}: frames run past ${pose.until} (${limit}); see poses.json`);
    }
    // The scene's end must be inside the window: a sequence never stops early.
    if (end !== undefined) {
      invariant(hosts.at(-1) >= end, `pose ${pose.name}: frames end at ${hosts.at(-1)}, before the scene ends (${end}); see poses.json`);
    }
    const record = vbl.find((r) => r.host === host);
    shots[pose.name] = { ready: host, hosts, game_state: record?.game_state };
  }
  const keep = new Set(Object.values(shots).flatMap((s) => s.hosts));
  for (const file of keepRaw ? [] : fs.readdirSync(path.join(directory, "raw"))) {
    const host = Number(/^h-(\d+)\.png$/.exec(file)?.[1]);
    if (!keep.has(host)) fs.rmSync(path.join(directory, "raw", file));
  }
  return { shots, hostFrames: lastHost + 1 };
}

function recordRoute(plan, routeName, directory, base, options) {
  const rows = annotateRows(parseCsv(fs.readFileSync(path.join(directory, "trace.csv"), "utf8")));
  const { shots, hostFrames } = selectRoute(plan, routeName, directory, base.probes, rows, options);
  const record = { ...base, poses: posesKey(plan, routeName), hostFrames, gameplayFrames: rows.length, shots };
  fs.writeFileSync(path.join(directory, "route.json"), `${JSON.stringify(record, null, 2)}\n`);
  return record;
}

function runRoute(plan, routeName, options) {
  const route = plan.routes[routeName];
  const variantDirectory = path.join(root, "build", routeVariant(route));
  const directory = path.join(WORK, routeName);
  const atr = fs.readFileSync(path.join(variantDirectory, "void-strike-65.atr"));
  const key = routeKey(plan, routeName, atr);
  const done = path.join(directory, "route.json");
  const ran = path.join(directory, "run.json");
  const previous = fs.existsSync(ran) ? JSON.parse(fs.readFileSync(ran, "utf8")) : null;
  if (previous?.key === key && !options.fresh) {
    const record = fs.existsSync(done) ? JSON.parse(fs.readFileSync(done, "utf8")) : null;
    if (record?.poses === posesKey(plan, routeName)) {
      console.log(`${routeName}: up to date`);
      return Promise.resolve(record);
    }
    console.log(`${routeName}: choosing frames again from the kept run`);
    return Promise.resolve(recordRoute(plan, routeName, directory, previous, options));
  }
  fs.rmSync(directory, { recursive: true, force: true });
  fs.mkdirSync(path.join(directory, "raw"), { recursive: true });
  const probes = routeProbes(plan, routeName, variantDirectory);
  const log = fs.openSync(path.join(directory, "trace.log"), "w");
  const started = Date.now();
  return new Promise((resolve, reject) => {
    // Its own process group, so an interrupted capture stops the emulator too.
    const child = spawn(process.execPath, traceArguments(routeName, route), {
      cwd: root, stdio: ["ignore", log, log], env: traceEnvironment(routeName, route, probes, directory), detached: true,
    });
    running.add(child);
    child.on("exit", (code) => {
      running.delete(child);
      fs.closeSync(log);
      if (code !== 0) {
        reject(new Error(`critic capture: route ${routeName} trace exited ${code}; see ${path.relative(root, directory)}/trace.log`));
        return;
      }
      try {
        fs.copyFileSync(path.join(variantDirectory, "runtime-wall-trace", `${sessionId(routeName, route)}.csv`),
          path.join(directory, "trace.csv"));
        const base = { key, route: routeName, variant: routeVariant(route), session: sessionId(routeName, route),
          atr_sha256: sha256(atr), seconds: Math.round((Date.now() - started) / 1000), probes };
        fs.writeFileSync(ran, `${JSON.stringify(base, null, 2)}\n`);
        const record = recordRoute(plan, routeName, directory, base, options);
        console.log(`${routeName}: ${record.hostFrames} host frames in ${record.seconds} s`);
        resolve(record);
      } catch (error) {
        reject(error);
      }
    });
  });
}

// Routes run in parallel; one that fails does not stop the others, and the
// capture fails at the end naming every route that did.
async function runRoutes(plan, names, jobs, options) {
  const queue = [...names];
  const failures = [];
  const worker = async () => {
    while (queue.length) {
      const name = queue.shift();
      try {
        await runRoute(plan, name, options);
      } catch (error) {
        console.error(error.message);
        failures.push(name);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(jobs, names.length) }, worker));
  invariant(failures.length === 0, `failed routes: ${failures.join(", ")}`);
}

// --- Assemble stage ----------------------------------------------------------

const seconds = (host) => (host / 50).toFixed(2);

export function poseFrameDescription(pose, shot) {
  if (pose.each !== undefined) return `${shot.hosts.length} frames, one per look: ${shot.hosts.join(", ")}`;
  if (pose.seq === undefined) return `frame ${shot.ready} (t ${seconds(shot.ready)} s)`;
  const stride = `every ${pose.seq.every}${pose.seq.every === 1 ? "" : " frames"}`;
  const end = pose.seq.count === undefined ? `, including final frame ${shot.hosts.at(-1)}` : "";
  return `${shot.hosts.length} frames, ${stride}, from frame ${shot.hosts[0]}${end}`;
}

export function indexMarkdown(plan, records, files, commit) {
  const lines = [
    "# Void Strike 65 - critic image set", "",
    `Build ${commit}. Atari 65XE PAL game, captured in the Atari800 emulator (PAL, its default palette).`,
    "", "## How to read the files", "",
    `- Every image is one complete television frame of the real game, ${FRAME_WIDTH} x ${FRAME_HEIGHT} emulator pixels`,
    `  (one hires pixel by one scan line; scan lines 8-247, horizontal positions 44-211, x = 2 x HPOS - 88), enlarged ${SCALE} x with`,
    "  nearest-neighbour scaling. Nothing is retouched or filtered. Pixels are square here; on a PAL television a",
    "  hires pixel is about 4 % wider than a scan line is tall.",
    "- The game runs at 50 frames per second. `frame` is the frame number since power-on; t = frame / 50 s.",
    "- `stills/` hold one frame per pose. `seq/<pose>/` hold consecutive frames of an animated pose, every N-th",
    "  frame as listed; flip through them in order to judge motion, flicker and pop-in. `sheets/<pose>.png` puts",
    "  one sequence on one sheet (1 x), `contact-sheet.png` all stills (1 x).",
    "- Captions on the sheets are added by the capture tool; they are not part of the game.",
    "- The ship is flown by a test bot, and a run may begin in the middle of a level. The score, lives and",
    "  positions are whatever that replay produced; judge the graphics, not the play.",
    "", "## Poses", "", "| # | pose | meant to show | frames | files |", "|---|---|---|---|---|",
  ];
  plan.poses.forEach((pose, i) => {
    const shot = records[pose.route].shots[pose.name];
    const frames = poseFrameDescription(pose, shot);
    lines.push(`| ${i + 1} | ${pose.name} | ${pose.look} | ${frames} | ${files[pose.name].join(", ")} |`);
  });
  lines.push("");
  return lines.join("\n");
}

function assemble(plan, records, out) {
  fs.rmSync(out, { recursive: true, force: true });
  for (const sub of ["stills", "seq", "sheets"]) fs.mkdirSync(path.join(out, sub), { recursive: true });
  const files = {};
  const stills = [];
  plan.poses.forEach((pose, i) => {
    const directory = path.join(WORK, pose.route);
    const shot = records[pose.route].shots[pose.name];
    const number = String(i + 1).padStart(2, "0");
    const raws = shot.hosts.map((h) => fs.readFileSync(rawFile(directory, h)));
    if (pose.seq === undefined && pose.each === undefined) {
      const name = `stills/${number}-${pose.name}.png`;
      fs.writeFileSync(path.join(out, name), upscalePng(raws[0]));
      stills.push({ bytes: raws[0], caption: `${number} ${pose.name}` });
      files[pose.name] = [name];
      return;
    }
    const seqDirectory = `seq/${number}-${pose.name}`;
    fs.mkdirSync(path.join(out, seqDirectory));
    const names = shot.hosts.map((h, k) => {
      const name = `${seqDirectory}/${String(k).padStart(2, "0")}-frame${String(h).padStart(5, "0")}.png`;
      fs.writeFileSync(path.join(out, name), upscalePng(raws[k]));
      return name;
    });
    const sheet = `sheets/${number}-${pose.name}.png`;
    fs.writeFileSync(path.join(out, sheet), sheetPng(raws.map((bytes, k) => ({ bytes,
      caption: `${String(k).padStart(2, "0")} F${shot.hosts[k]}` })), { columns: 4 }));
    stills.push({ bytes: raws[0], caption: `${number} ${pose.name}` });
    files[pose.name] = [`${seqDirectory}/ (${names.length} files)`, sheet];
  });
  fs.writeFileSync(path.join(out, "contact-sheet.png"), sheetPng(stills, { columns: 4 }));
  const commit = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).stdout.trim();
  fs.writeFileSync(path.join(out, "INDEX.md"), indexMarkdown(plan, records, files, commit));
  const listing = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(path.join(out, dir), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const rel = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) walk(rel);
      else if (rel !== "SHA256SUMS") listing.push(`${sha256(fs.readFileSync(path.join(out, rel)))}  ${rel}`);
    }
  };
  walk("");
  fs.writeFileSync(path.join(out, "SHA256SUMS"), `${listing.join("\n")}\n`);
  fs.writeFileSync(path.join(WORK, "capture.json"), `${JSON.stringify({ commit, out, routes: records }, null, 2)}\n`);
  return listing.length;
}

async function main() {
  process.on("SIGINT", stopRunning);
  process.on("SIGTERM", stopRunning);
  const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
  const plan = loadPoses();
  const out = arg("out");
  const names = arg("routes")?.split(",").filter(Boolean) ?? Object.keys(plan.routes);
  for (const name of names) invariant(plan.routes[name] !== undefined, `no route ${name}`);
  const started = Date.now();
  if (!process.argv.includes("--assemble")) {
    if (!process.argv.includes("--no-build")) for (const name of names) buildRoute(plan.routes[name]);
    await runRoutes(plan, names, Number(arg("jobs") ?? 3), { keepRaw: process.argv.includes("--keep-raw"), fresh: process.argv.includes("--fresh") });
  }
  if (out === undefined) {
    console.log(`routes done in ${Math.round((Date.now() - started) / 1000)} s; pass --out=<dir> to assemble`);
    return;
  }
  const records = {};
  for (const name of Object.keys(plan.routes)) {
    const file = path.join(WORK, name, "route.json");
    invariant(fs.existsSync(file), `route ${name} has not been captured; run without --assemble`);
    records[name] = JSON.parse(fs.readFileSync(file, "utf8"));
    const atr = fs.readFileSync(path.join(root, "build", routeVariant(plan.routes[name]), "void-strike-65.atr"));
    invariant(records[name].key === routeKey(plan, name, atr) && records[name].poses === posesKey(plan, name),
      `route ${name} is stale (its build, poses or the trace header changed); capture it again`);
  }
  const count = assemble(plan, records, path.resolve(out));
  console.log(`${count} files in ${out} (${Math.round((Date.now() - started) / 1000)} s)`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(2);
  });
}
