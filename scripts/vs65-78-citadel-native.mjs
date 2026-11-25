// Run an exported runtime-wall-trace.mjs launch with the VS65-78 observer.
// Prepare a private Atari800 tree with runtime-wall-trace.mjs --prepare first.
// Export launches before wrapping it, since the standard runner verifies its header.
//   node scripts/vs65-78-citadel-native.mjs --prepare <Atari800 source>
// Then use the exported JSON and its build directory:
//   node scripts/vs65-78-citadel-native.mjs <launch.json> <build> <mode> <out> [emulator]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const [launchFile, build, mode, output, emulator] = process.argv.slice(2);
if (launchFile === "--prepare") {
  const directory = path.join(build, "src");
  const standard = fs.readFileSync(new URL("atari800-wall-trace.h", import.meta.url), "utf8");
  const observer = fs.readFileSync(new URL("atari800-vs65-78-citadel.h", import.meta.url), "utf8");
  fs.writeFileSync(path.join(directory, "voidstrike65_trace.h"),
    "#define DFTrace_Observe VS78_NormalObserve\n" + standard + "\n" + observer);
  const buildResult = spawnSync("make", ["-j4"], { cwd: build, stdio: "inherit" });
  if (buildResult.error) throw buildResult.error;
  process.exit(buildResult.status ?? 1);
}
const launch = JSON.parse(fs.readFileSync(launchFile, "utf8"));
const out = path.resolve(output);
fs.mkdirSync(out, { recursive: true });

function labels(name) {
  const lines = fs.readFileSync(path.join(build, name + ".lbl"), "utf8");
  const map = new Map([...lines.matchAll(/^al\s+([\da-f]+)\s+\.?(\S+)$/gmi)]
    .map(([, value, symbol]) => [symbol, Number.parseInt(value, 16)]));
  return (symbol) => {
    assert.ok(map.has(symbol), `${name}: missing ${symbol}`);
    return map.get(symbol);
  };
}

const main = labels("void-strike-65"), boss = labels("boss"), reader = labels("sector-reader");
const banner = mode.startsWith("banner-");
// F1's existing injector redirects the command to an absent D2. The
// wrong-disk guard is a separate path and needs a zero-count run instead.
const vars = {
  PREP: boss("__BOSS_SLOT_F_RAM_START__") + 6,
  COMPOSE: main("compose_player_fighter_projectile_glyph"),
  COMPOSE_END: main("profile_projectile_compose_end"),
  BACKUP: main("FIGHTER_PROJECTILE_BACKUP_TOP"),
  ROW_LO: main("PLAYFIELD_ROW_LO"),
  ROW_HI: main("PLAYFIELD_ROW_HI"),
  FAIL: reader("sector_reader_failure_screen"),
  BLANK_DONE: reader("sector_reader_publish_screen"),
  WAIT: reader("sector_reader_wait_for_fire"),
  REASON: reader("failure_reason_slot"),
  OPERAND: reader("sector_reader_build_frame") + 4,
  ARM: mode === "frontend-no-device" ? reader("sector_reader_read_run") : 0xa000,
  READ_RUN: banner ? boss("banner_read_run") : boss("boss_read_run"),
  RUNS: boss("boss_runs"),
  WRONG: banner ? boss("banner_wrong_disk") : boss("boss_wrong_disk"),
  DEATH_TIMER: main("BROAD_DAMAGE_COOLDOWN") + 1,
  PAUSE: main("pause_frontend_input_poll"),
  OPTION: main("main_loop_option_poll"),
  HIT: boss("boss_mflash_timer"),
  HIT_MODULE: boss("boss_mflash_m"),
  FLASH_REQUEST: boss("boss_mflash_req"),
  DAMAGE: main("damage_timer"),
  RESPAWN: main("PLAYER_LIFECYCLE") + 2,
  BLINK: main("PLAYER_LIFECYCLE") + 3,
  METER_LO: boss("_lance_meter_lo"),
  METER_HI: boss("_lance_meter_hi"),
  STAR: 1,
  DEBRIS: main("ENTITY_DEBRIS_GLYPH_BASE"),
};
const traceEnv = Object.fromEntries(Object.entries(launch.env).map(([name, value]) =>
  [name, typeof value === "string" && value.includes("/runtime-wall-trace/") &&
    /\.(csv|jsonl|json|png)$/.test(value) ? path.join(out, path.basename(value)) : value]));
const env = { ...traceEnv, DFTRACE_FULL_PAL_SCREENSHOTS: "1", VS78_MODE: mode, VS78_OUTPUT: out,
  ...Object.fromEntries(Object.entries(vars).map(([name, value]) => [`VS78_${name}`, String(value)])) };
const sourceAtr = launch.args.at(-1);
const atr = path.join(out, "replay.atr");
fs.copyFileSync(sourceAtr, atr);
const result = spawnSync(emulator ?? launch.emulatorPath, [...launch.args.slice(0, -1), atr],
  { env, stdio: "inherit", timeout: 180_000 });
fs.rmSync(atr, { force: true });
if (result.error) throw result.error;
assert.equal(result.status, 0, mode);
const events = fs.readFileSync(path.join(out, "observer.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
const expected = {
  natural: ["entry-complete", "lit"],
  seeded: ["seeded-before-install", "entry-complete", "lit"],
  spread: ["entry-complete", "lit", "compose"],
  pause: ["before-exit", "menu"],
  over: ["before-exit", "game-over", "menu"],
  colours: ["lance-ready", "damage-flash", "shield", "respawn-blink", "boss-hit-flash", "win-break-up"],
}[mode] ?? ["failure", "blank-complete", "failure-screen", "failure-reason"];
for (const name of expected) assert.ok(events.some(({ event }) => event === name), `${mode}: missing ${name}`);

if (expected.includes("failure-reason")) {
  const named = (name) => events.filter(({ event }) => event === name);
  const wrongImage = mode.endsWith("-wrong-image");
  const count = mode === "frontend-no-device" ? 2 : 1;
  const failures = named("failure");
  assert.deepEqual(failures.map(({ status }) => status), Array(count).fill(wrongImage ? 4 : 1));
  if (count === 2) assert.equal(failures[0].sp, failures[1].sp, "frontend retry stack");
  assert.deepEqual(named("failure-reason").map(({ text }) => text),
    Array(count).fill(wrongImage ? "WRONG DISK" : "NO DRIVE  "));
  assert.deepEqual(named("blank-complete").map(({ dma, gractl, nmien, grafp0 }) => [dma, gractl, nmien, grafp0]),
    Array(count).fill([0, 0, 0, 0]));
  for (const { dma, gractl, nmien } of [...named("failure-screen"), ...named("retry-screen")]) {
    assert.deepEqual([dma, gractl, nmien], [0x22, 0, 0]);
  }
}
