// VS65-43: the graphics critic's capture (docs/gfx/critic/CRITIC.md,
// scripts/critic/capture.mjs). The emulator run itself is the round's own
// two-run hash comparison; this file checks what decides and draws the
// frames: the pose plan, the READY conditions, the x3 images and the trace
// header's dfcritic observer.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  FRAME_HEIGHT, FRAME_WIDTH, LIGHT_LOOK_PEEKS, SCALE, annotateRows, buildArgument, column, indexMarkdown,
  loadPoses, lookHosts, matches, parseVbl, probeSpec, resolveReady, routeVariant, sessionId, sheetPng,
  shotHosts, upscalePng, visibleLooks,
} from "../scripts/critic/capture.mjs";
import { readIndexedPng } from "../scripts/github-showcase.mjs";
import { encodeIndexedPng } from "../scripts/pages/png.mjs";
import { traceArtifactLayout } from "../scripts/trace-artifacts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const plan = loadPoses();

const row = (frame, fields = {}) => ({
  frame: String(frame), start_host_frame: String(100 + frame), next_start_host_frame: String(101 + frame),
  light_state0: "0", light_state1: "0", light_state2: "0", light_state3: "0",
  enemy_member0_state: "0", enemy_member1_state: "0", enemy_member2_state: "0", enemy_y0: "0", enemy_y1: "0",
  ...Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, String(v)])),
});

test("the pose plan: unique poses, every route a debug-route campaign start", () => {
  assert.ok(plan.poses.length >= 12, "at least twelve poses");
  for (const [name, route] of Object.entries(plan.routes)) {
    const variant = routeVariant(route);
    assert.match(buildArgument(route), /^--campaign-start=\d+:sector=\d+$/);
    assert.equal(traceArtifactLayout(root, `build/${variant}`).variant, variant, `${name} is a debug route`);
    assert.match(sessionId(name, route), route.session === "campaign-win" ? /^campaign-win-\d+$/ : /^critic-/);
  }
  for (const pose of plan.poses) {
    if (pose.seq !== undefined) {
      assert.ok(pose.seq.every >= 1 && (pose.seq.count >= 2 || pose.through), `${pose.name}: seq`);
    }
  }
});

test("the critic's text carries no code: looks are plain words", () => {
  for (const pose of plan.poses) {
    assert.doesNotMatch(pose.look, /[_$`{}]|0x|\.s\b|\.c\b|\.mjs\b/, `${pose.name}: ${pose.look}`);
  }
});

test("every scene the owner named has a pose", () => {
  const names = plan.poses.map((p) => p.name);
  for (const required of ["title", "main-menu", "hud", "explosion", "capital", "asteroid-bonus", "summary", "boss-death"]) {
    assert.ok(names.includes(required), required);
  }
  for (const region of ["breaker", "citadel", "spine", "bastion"]) {
    assert.ok(names.includes(`${region}-heavy`) && names.includes(`${region}-lights`), region);
    assert.ok(names.includes(`banner-${region}`) && names.includes(`boss-${region}`), `boss ${region}`);
  }
});

test("derived columns and comparisons", () => {
  const r = row(0, { light_state1: 2, light_state3: 1, enemy_member0_state: 1, enemy_member1_state: 2,
    enemy_y0: 30, enemy_y1: 50, boss_alive: 0b1011 });
  assert.equal(column(r, "lights_live"), 2);
  assert.equal(column(r, "heavy_members_live"), 1);
  assert.equal(column(r, "heavy_y"), 30, "a dead member's y does not count");
  assert.equal(column(r, "boss_modules_live"), 3);
  assert.ok(matches(r, { lights_live: [">=", 2], boss_alive: ["&", 8], enemy_y1: 50 }));
  assert.ok(!matches(r, { lights_live: [">", 2] }));
  assert.throws(() => column(r, "no_such_column"), /no trace column/);
});

test("a rows READY: first frame after the hold, max select, extremes and anchors", () => {
  const rows = [0, 1, 2, 3, 4, 5, 6].map((f) => row(f, { lights_live_src: 0, light_state0: f >= 2 ? 1 : 0,
    light_state1: f === 5 ? 1 : 0 }));
  assert.equal(resolveReady({ source: "rows", where: { lights_live: [">=", 1] }, hold: 3 }, rows, []), 105,
    "frame 4 completes a three-frame hold; its picture is the blank at next_start_host_frame");
  assert.equal(resolveReady({ source: "rows", where: { lights_live: "max" } }, rows, []), 106);
  assert.equal(resolveReady({ source: "rows", where: {}, select: "max:lights_live" }, rows, []), 106);
  assert.equal(resolveReady({ source: "rows", where: { lights_live: 1 }, offset: -1 }, rows, []), 102);
  const never = resolveReady({ source: "rows", where: { lights_live: 4 } }, rows, []);
  assert.ok(never instanceof Error, "a condition that never holds is an error, never a fallback frame");
});

// VS65-53 (critic round 0 row 9): every Raider wears its region's colour, so
// the elite poses find the armoured formation by its admission HP instead.
// VS65-185 (the friend/foe rule): the Bomber wears its region's ramp, not hue C,
// so a Bomber formation is told by those exact colours; R3 is magenta $4A and
// R4 rust $2A (were teal $9A and olive $EA).
test("heavy_armoured: a formation admitted with 2+ HP that is not a Bomber, on all its rows", () => {
  const heavy = (hp0, hp1, colpm1, live = 1) => row(0, { live_heavy_formation: live, enemy_member0_hp: hp0, enemy_member1_hp: hp1, colpm1 });
  const rows = annotateRows([heavy(1, 1, 0x6a), heavy(0, 0, 0x6a, 0), heavy(2, 2, 0x6a), heavy(1, 0, 0x6a),
    heavy(0, 0, 0x6a, 0), heavy(4, 4, 0x46), heavy(1, 1, 0x2c), heavy(0, 0, 0x6a, 0), heavy(5, 5, 0x58)]);
  assert.deepEqual(rows.map((r) => r.heavy_armoured), ["0", "0", "1", "1", "0", "0", "0", "0", "0"]);
  const elite = plan.poses.filter((p) => /-heavy$/.test(p.name));
  assert.deepEqual(elite.map((p) => [p.ready.where.heavy_armoured, p.ready.where.colpm1]),
    [[1, 0x3a], [1, 0x6a], [1, 0x4a], [1, 0x2a]], "the four region hues");
});

test("a vbl READY: PC hits, peeks, anchors and nth", () => {
  const vbl = parseVbl(["10,1,0,0", "11,0,1,0", "12,2,1,1", "13,2,1,1", "200,1,6,0", "300,2,6,0"].join("\n"),
    ["splash_hold", "frontend_input_poll"], ["game_state", "frontend_input_armed"]);
  const rows = [row(50), row(51)];
  assert.equal(resolveReady({ source: "vbl", pc: "splash_hold", before: "menu", offset: 2 }, rows, vbl), 12);
  assert.equal(resolveReady({ source: "vbl", pc: "frontend_input_poll",
    peek: { game_state: 1, frontend_input_armed: 1 }, offset: 1 }, rows, vbl), 13);
  assert.equal(resolveReady({ source: "vbl", pc: "frontend_input_poll", peek: { game_state: 1 }, nth: 2 }, rows, vbl), 13);
  assert.equal(resolveReady({ source: "vbl", pc: "splash_hold", after: "gameplay-start" }, rows, vbl), 200);
  assert.equal(resolveReady({ source: "vbl", anchor: "gameplay-end" }, rows, vbl), 152);
  assert.equal(resolveReady({ source: "vbl", pc: "frontend_input_poll", after: "last:splash_hold" }, rows, vbl), 300);
  assert.ok(resolveReady({ source: "vbl", pc: "frontend_input_poll", before: "first:splash_hold" }, rows, vbl) instanceof Error);
  assert.deepEqual(shotHosts({ seq: { every: 4, count: 3 } }, 13), [13, 17, 21]);
  assert.deepEqual(shotHosts({}, 13), [13]);
});

test("VS65-49: the pair's top member, BROADSIDE phases and owners", () => {
  const r = row(0, { enemy_member0_state: 1, enemy_member1_state: 1, enemy_y0: 30, enemy_y1: 26,
    broad0_state: 2, broad0_owner: 0, broad1_state: 3, broad1_owner: 1, broad2_state: 3, broad2_owner: 0 });
  assert.equal(column(r, "heavy_top"), 26, "the higher of the two live members");
  assert.equal(column(row(0), "heavy_top"), 256, "no live member never passes a >= test by accident");
  assert.equal(column(row(0, { enemy_member0_state: 1, enemy_member1_state: 1, enemy_x0: 100, enemy_x1: 118 }), "heavy_gap"), 18);
  assert.equal(column(row(0, { enemy_member0_state: 1, enemy_x0: 100, enemy_x1: 140 }), "heavy_gap"), -1,
    "a lone member has no gap");
  assert.equal(column(r, "broadside_live"), 3);
  assert.equal(column(r, "broadside_flying"), 1);
  assert.equal(column(r, "broadside_hostile_impact"), 1, "only the enemy hull's shell counts");
});

test("VS65-49: a through condition and the last PC hit", () => {
  const vbl = parseVbl(["10,1,0,0", "11,1,0,0", "14,1,0,0", "15,0,0,0"].join("\n"), ["death_frame_begin"],
    ["game_state", "frontend_input_armed"]);
  assert.equal(resolveReady({ source: "vbl", pc: "death_frame_begin", nth: "last" }, [], vbl), 14);
  assert.equal(resolveReady({ source: "vbl", pc: "death_frame_begin" }, [], vbl), 10);
  for (const pose of plan.poses.filter((p) => p.through !== undefined)) {
    assert.ok(pose.seq !== undefined, `${pose.name}: through bounds a sequence`);
  }
  const names = Object.fromEntries(plan.poses.map((p) => [p.name, p]));
  assert.ok(names.broadside.through && names["boss-death"].through, "the two windows round 0 cut short");
});

test("VS65-84: pose 18 stops on the last break-up frame, even off the sampling grid", () => {
  const pose = plan.poses.find(({ name }) => name === "boss-death");
  const vbl = parseVbl("103,1\n104,1\n109,1\n110,0", ["death_frame_begin"], []);
  const end = resolveReady(pose.through, [], vbl);
  assert.deepEqual(shotHosts(pose, 100, end), [102, 106, 109]);
  assert.deepEqual(shotHosts(pose, 100, 110), [102, 106, 110]);
});

test("VS65-84: pose 19 uses the first completed FIRE release frame after gameplay", () => {
  const { ready } = plan.poses.find(({ name }) => name === "summary");
  const vbl = parseVbl("98,1\n151,0\n159,0\n160,1\n161,0\n162,0", ["summary_fire_release"], []);
  assert.equal(resolveReady(ready, [row(50)], vbl), 160,
    "a replay can switch to next-level loading on the following frame");
  assert.ok(resolveReady(ready, [row(50)], vbl.slice(0, 3)) instanceof Error);
});

test("VS65-49: Light looks on screen, one frame per look", () => {
  const record = (host, codes, his, keys) => {
    const r = { host, pcs: new Set() };
    codes.forEach((v, i) => { r[`_light_code+${i}`] = v; });
    his.forEach((v, i) => { r[`_light_screen_hi+${i}`] = v; });
    keys.forEach((v, i) => { r[`_light_pair_key+${i}`] = v; });
    return r;
  };
  const keys = [0x90, 0xa0, 0x12];
  assert.deepEqual([...visibleLooks(record(1, [0xf8, 0xfa, 0xf8, 0xfc], [0x40, 0, 0x41, 0], keys))], [0x90],
    "a slot without a screen pointer shows nothing");
  assert.deepEqual([...visibleLooks(record(1, [0xf8, 0xfa, 0xfc, 0xf8], [0x40, 0x40, 0x40, 0], keys))].sort((a, b) => a - b),
    [0x12, 0x90, 0xa0]);
  const vbl = [
    record(10, [0xf8, 0xfa, 0, 0], [0x40, 0, 0, 0], keys),
    record(11, [0xf8, 0xfa, 0, 0], [0x40, 0x40, 0, 0], keys),
    record(12, [0xf8, 0xfa, 0, 0], [0x40, 0x40, 0, 0], keys),
    record(13, [0xf8, 0xfa, 0, 0], [0, 0x40, 0, 0], keys),
  ];
  assert.deepEqual(lookHosts({ source: "vbl", hold: 2 }, [], vbl), [11, 12]);
  assert.deepEqual(lookHosts({ source: "vbl", hold: 2, offset: 1 }, [], vbl), [12, 13]);
  assert.ok(lookHosts({ source: "vbl", hold: 5 }, [], vbl) instanceof Error, "never a fallback frame");
});

test("VS65-49: probes follow the poses; a route's run key changes with them", () => {
  const swarm = plan.poses.find((p) => p.each === "light-look");
  assert.ok(swarm !== undefined, "a per-look Light pose");
  const spec = probeSpec(plan, swarm.route);
  for (const name of LIGHT_LOOK_PEEKS) assert.ok(spec.peeks.includes(name), name);
  assert.ok(spec.peeks.length <= 16, "the dfcritic observer reads at most 16 bytes");
  const death = probeSpec(plan, plan.poses.find((p) => p.name === "boss-death").route);
  assert.ok(death.pcs.some((p) => p.name === "death_frame_begin" && p.file === "boss-death.lbl"),
    "a through condition's PC is probed in its own label file");
});

function syntheticFrame(seed) {
  const indices = Buffer.alloc(FRAME_WIDTH * FRAME_HEIGHT);
  for (let i = 0; i < indices.length; i += 1) indices[i] = ((i * 7 + seed) >> 5) % 16;
  const palette = Array.from({ length: 256 }, (_, i) => [i, 255 - i, (i * 3) & 255]);
  return encodeIndexedPng({ width: FRAME_WIDTH, height: FRAME_HEIGHT, indices, palette });
}

test("x3 nearest-neighbour stills: exact pixel replication, byte-identical on every run", () => {
  const raw = syntheticFrame(1);
  const first = upscalePng(raw);
  assert.ok(first.equals(upscalePng(raw)), "same frame, same bytes");
  const source = readIndexedPng(raw);
  const scaled = readIndexedPng(first);
  assert.equal(scaled.width, FRAME_WIDTH * SCALE);
  assert.equal(scaled.height, FRAME_HEIGHT * SCALE);
  assert.ok(Buffer.from(scaled.palette).equals(Buffer.from(source.palette)), "the emulator's palette is kept");
  for (const [x, y] of [[0, 0], [17, 3], [335, 239], [200, 120]]) {
    for (let k = 0; k < SCALE * SCALE; k += 1) {
      const sx = x * SCALE + (k % SCALE);
      const sy = y * SCALE + Math.floor(k / SCALE);
      assert.equal(scaled.indices[sy * scaled.width + sx], source.indices[y * FRAME_WIDTH + x]);
    }
  }
  assert.throws(() => upscalePng(encodeIndexedPng({ width: 4, height: 4, indices: Buffer.alloc(16), palette: [[0, 0, 0]] })),
    /not 336x240/);
});

test("sheets are deterministic and lay frames out in a grid", () => {
  const tiles = [1, 2, 3, 4, 5].map((seed) => ({ bytes: syntheticFrame(seed), caption: `0${seed} F${seed}` }));
  const sheet = sheetPng(tiles, { columns: 4 });
  assert.ok(sheet.equals(sheetPng(tiles, { columns: 4 })));
  const decoded = readIndexedPng(sheet);
  assert.equal(decoded.width, 6 + 4 * (FRAME_WIDTH + 6));
  assert.equal(decoded.height, 6 + 2 * (12 + FRAME_HEIGHT + 6));
});

test("INDEX.md names every pose with its files and no code", () => {
  const records = Object.fromEntries(Object.keys(plan.routes).map((name) => [name, { shots: {} }]));
  const files = {};
  for (const pose of plan.poses) {
    records[pose.route].shots[pose.name] = { ready: 1000, hosts: shotHosts(pose, 1000, 1020) };
    files[pose.name] = [`stills/${pose.name}.png`];
  }
  const index = indexMarkdown(plan, records, files, "abc1234");
  for (const pose of plan.poses) assert.ok(index.includes(`| ${pose.name} | ${pose.look} |`), pose.name);
  assert.doesNotMatch(index, /DFCRITIC|\.mjs|colpm|_state|campaign-start/);
});

test("the trace header's dfcritic observer: opt-in, at the blank, host-side only", () => {
  const header = fs.readFileSync(path.join(root, "scripts", "atari800-wall-trace.h"), "utf8");
  const body = header.slice(header.indexOf("static void dfcritic_observe("), header.indexOf("static void dffence_observe("));
  assert.match(body, /getenv\("DFCRITIC_OUTPUT"\) != NULL/, "off unless DFCRITIC_OUTPUT is set");
  assert.match(body, /ANTIC_ypos < 248/, "written at the vertical blank, the picture finished");
  assert.doesNotMatch(body, /MEMORY_mem\[[^\]]+\]\s*=[^=]|dftrace_set_input|GTIA_|ANTIC_[A-Z]+\s*=[^=]/,
    "reads emulated memory only, never writes it or the inputs");
  assert.match(header, /dfshot_observe\(\);\n\tdfcritic_observe\(pc\);/, "called once per emulated opcode");
});
