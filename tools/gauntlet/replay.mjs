import fs from "node:fs/promises";
import path from "node:path";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { parseViceLabels } from "../../scripts/runtime-cycles.mjs";

const tool = path.dirname(fileURLToPath(import.meta.url));
export const repo = path.resolve(tool, "../..");
const atrName = "void-strike-65.atr";
const header = "atari800-wall-trace.h";

export async function readJson(file) {
  return JSON.parse(await fs.readFile(file, "utf8"));
}

export async function sha256(file) {
  return createHash("sha256").update(await fs.readFile(file)).digest("hex");
}

export function replaceOnce(text, before, after) {
  if (text.indexOf(before) < 0 || text.indexOf(before) !== text.lastIndexOf(before)) {
    throw new Error(`The native harness anchor changed: ${before}`);
  }
  return text.replace(before, () => after);
}

async function edit(file, transform) {
  await fs.writeFile(file, transform(await fs.readFile(file, "utf8")));
}

export async function run(cwd, args, log, variables = {}, { allowFailure = false } = {}) {
  const env = Object.fromEntries(Object.entries(process.env)
    .filter(([name]) => !/^(?:DF[A-Z0-9_]*|VS65_[A-Z0-9_]*|ATARI800_TRACE_SOURCE)$/.test(name)));
  const handle = await fs.open(log, "w");
  try {
    const status = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, args, {
        cwd, env: { ...env, TMPDIR: cwd, ...variables }, stdio: ["ignore", handle.fd, handle.fd],
      });
      child.once("error", reject);
      child.once("exit", (code, signal) => resolve(code ?? signal));
    });
    if (status !== 0 && !allowFailure) {
      const tail = (await fs.readFile(log, "utf8")).split("\n").slice(-16).join("\n");
      throw new Error(`${args.join(" ")} exited ${status}\n${tail}`);
    }
    return status;
  } finally {
    await handle.close();
  }
}

export async function prepare(work, source, emulatorSource, suppliedAtr) {
  const cwd = path.join(work, "source");
  await fs.mkdir(cwd);
  // Build and instrument a private copy. The source checkout, its dist/, and
  // the supplied Atari800 installation can be in use by another task.
  await Promise.all(["assets", "cfg", "docs", "scripts", "src", "tests", "package.json"].map((name) =>
    fs.cp(path.join(source, name), path.join(cwd, name), { recursive: true })));
  await fs.symlink(path.join(source, "node_modules"), path.join(cwd, "node_modules"), "junction");
  const emulator = path.join(work, "emu");
  await fs.cp(emulatorSource, emulator, { recursive: true, verbatimSymlinks: true });

  const launcher = path.join(cwd, "scripts/runtime-wall-trace.mjs");
  const nativeHeader = path.join(cwd, "scripts", header);
  await fs.copyFile(path.join(tool, "observer.h"), path.join(cwd, "scripts/gauntlet-observer.h"));
  await edit(nativeHeader, (original) => {
    let code = replaceOnce(original, "static void DFTrace_Observe(unsigned pc,",
      '#include "gauntlet-observer.h"\n\nstatic void DFTrace_Observe(unsigned pc,');
    code = replaceOnce(code, "\tdfcritic_observe(pc);",
      "\tgauntlet_observe(pc, a_register, x_register, s_register);\n\tdfcritic_observe(pc);");
    return replaceOnce(code, "\t\tdftrace_write_light(&dftrace_current);",
      "\t\tgauntlet_frame();\n\t\tdftrace_write_light(&dftrace_current);");
  });
  await fs.copyFile(path.join(tool, "observer.h"), path.join(emulator, "src/gauntlet-observer.h"));
  await edit(path.join(emulator, "src/cpu.c"), (code) => replaceOnce(code,
    "DFTrace_Observe(GET_PC(), A, X, Y, S);",
    "A = gauntlet_input(GET_PC(), A);\n\t\tDFTrace_Observe(GET_PC(), A, X, Y, S);"));
  await edit(launcher, (original) => {
    let code = replaceOnce(original, "buildDirectory = layout.outputDirectory;",
      "buildDirectory = process.env.VS65_G1_TRACE ?? layout.outputDirectory;");
    code = replaceOnce(code, 'if (layout.variant?.startsWith("campaign-start-") &&\n      onlySession === `campaign-win-${manifest.campaign.startId}`) {',
      'const replayLevel = Number(process.env.VS65_G1_LEVEL ?? manifest.campaign.startId);\n' +
      '  if (onlySession === `campaign-win-${replayLevel}` &&\n' +
      '      (process.env.VS65_G1_LEVEL || layout.variant?.startsWith("campaign-start-"))) {');
    code = replaceOnce(code, "const level = manifest.campaign.levels[manifest.campaign.startId - 1];",
      "const level = manifest.campaign.levels[replayLevel - 1];");
    return replaceOnce(code, 'policy: level.bossAsset === 2 ? "boss-aim-careful" : "boss-aim",',
      'policy: process.env.VS65_G1_POLICY ?? (level.bossAsset === 2 ? "boss-aim-careful" : "boss-aim"),');
  });

  // configure was generated in a different directory on some supplied trees.
  // Atari800's regular --prepare handles fresh sources as well as native builds.
  await run(cwd, ["scripts/build.mjs"], path.join(work, "build.log"));
  const atr = path.join(cwd, "dist", atrName);
  const digest = await sha256(atr);
  if (suppliedAtr && await sha256(suppliedAtr) !== digest) {
    throw new Error(`Built ATR ${digest} differs from --atr. Pass its matching --source checkout.`);
  }
  if (suppliedAtr) await fs.copyFile(suppliedAtr, atr);

  const build = path.join(cwd, "build");
  const trace = ["scripts/runtime-wall-trace.mjs", `--atari800-source=${emulator}`];
  // Exporting one launch is the existing harness's no-replay preparation mode.
  const prepareOut = path.join(cwd, "build", "gauntlet-prepare");
  await fs.mkdir(prepareOut);
  const env = await observerEnvironment(build);
  await run(cwd, [...trace, "--prepare", "--skip-boot-smoke", "--only-session=campaign-win-1",
    `--export-launch=${path.join(work, "launch.json")}`], path.join(work, "prepare.log"), {
    ...env, VS65_G1_LEVEL: "1", VS65_G1_TRACE: prepareOut,
  });
  // VS65-239: the booster slot's bytes the Spread fixture pokes.
  const game = parseViceLabels(await fs.readFile(path.join(build, "void-strike-65.lbl"), "utf8"));
  const labels = Object.fromEntries(["ENTITY_STATE", "ENTITY_TIMER", "ENTITY_MOVE_ACCUMULATOR"].map((name) => {
    if (!game.has(name)) throw new Error(`Missing linked symbol ${name} in void-strike-65.lbl`);
    return [name, game.get(name)];
  }));
  return { cwd, build, trace, env, digest, labels, manifest: await readJson(path.join(cwd, "dist/void-strike-65-manifest.json")) };
}

async function observerEnvironment(directory) {
  const groups = {
    campaign: { START: "campaign_start" },
    "encounter-director": {
      LIGHT: "_light_state", ARCHETYPE: "_light_archetype", CODE: "_light_code",
      PAIRS: "_light_pair_key", PHASE: "_light_burst_left", Y: "_light_y", SLOT: "_light_slot",
    },
    "light-kernel": {
      UPDATE: "light_update", UPDATE_END: "light_kernel_end",
      HIT: "light_hit_landed", BREAKUP: "light_spawn_breakup",
    },
    "void-strike-65": {
      DAMAGE: "apply_player_damage", DAMAGE_END: "update_hud_status",
      BOLT: "profile_interceptor_projectile_update_begin", BOLT_END: "player_fighter_projectile_hits_enemy",
    },
    "repair-dock": { DOCK: "_dock_repair", DOCK_END: "dock_end", DOCK_STATE: "_dock_state" },
    // VS65-212: the region run window (every level's run links there): a
    // shot its hit veneer absorbs is a blocked shot.
    "region-run-l1": { RUN: "__REGION_RUN_RUN__", RUN_END: "region_run_entry" },
  };
  const env = {};
  for (const [file, names] of Object.entries(groups)) {
    const labels = parseViceLabels(await fs.readFile(path.join(directory, `${file}.lbl`), "utf8"));
    for (const [key, symbol] of Object.entries(names)) {
      if (!labels.has(symbol)) throw new Error(`Missing linked symbol ${symbol} in ${file}.lbl`);
      env[`VS65_G1_${key}`] = String(labels.get(symbol));
    }
  }
  env.VS65_G1_TIP = String(await telegraphSymbol(directory, 1));
  return env;
}

// VS65-174: one region run per level; the kit's telegraph write in the run the
// replayed level reads (0: an empty run, nothing to observe).
async function telegraphSymbol(directory, level) {
  const file = path.join(directory, `region-run-l${level}.lbl`);
  const text = await fs.readFile(file, "utf8").catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (text === null) return 0;
  const labels = parseViceLabels(text);
  return labels.get("_region_kit_tip") ?? labels.get("region_lockbolt_asm") ?? 0;
}

// VS65-195: a run's look keys are its own ($C0 | n in order of first binding:
// the Scuttle is $C1 on L3 after the Lockbolt, $C0 on L4 and L6). Region
// statistics use one key per type: its look key in order of first appearance
// over the levels (the Lockbolt 192, the Scuttle 193, ...).
export function regionTypeKeys(manifest) {
  const keys = new Map();
  const runs = [...(manifest.regionRuns?.runs ?? [])].filter((run) => run.content).sort((a, b) => a.level - b.level);
  for (const run of runs) {
    for (const type of [...run.content.types].sort((a, b) => a.lookKey - b.lookKey)) {
      if (!keys.has(type.name)) keys.set(type.name, { key: 0xc0 + keys.size, reveal: run.level });
    }
  }
  return keys;
}

// The trace's phase number (index + 1) -> the pose name. VS65-236: a type
// whose first phase is not called "enter" (the Sever's "dive") enters on that
// phase - the capture's entry pose and the critic's `enter` file.
export function phaseNames(phaseIndex) {
  const first = Math.min(...Object.values(phaseIndex));
  return Object.fromEntries(Object.entries(phaseIndex).map(([phase, index]) =>
    [index + 1, index === first && !("enter" in phaseIndex) ? "enter" : phase]));
}

export async function fly(context, route, hosts = []) {
  const { level, difficulty, tag, policy } = route;
  const id = `campaign-win-${level}`;
  const dir = path.join(context.build, hosts.length ? `shots-${tag}` : tag);
  await fs.mkdir(dir);
  const extra = hosts.length ? {
    DFTRACE_FULL_PAL_SCREENSHOTS: "1",
    VS65_G1_SHOT_PREFIX: path.join(dir, "raster"),
    VS65_G1_SHOT_HOSTS: hosts.join(","),
  } : {};
  const status = await run(context.cwd, [...context.trace, `--only-session=${id}`, "--hit-trace", "--skip-boot-smoke"],
    path.join(dir, "route.log"), {
      ...context.env, ...extra, VS65_G1_LEVEL: String(level), VS65_G1_TRACE: dir,
      VS65_G1_TIP: String(await telegraphSymbol(context.build, level)),
      VS65_G1_EVENTS: path.join(dir, "region.csv"), VS65_CAMPAIGN_WIN_DIFFICULTY: String(difficulty),
      ...(policy ? { VS65_G1_POLICY: policy } : {}),
      ...(route.dock ? { DFTRACE_DOCK_TRAVERSAL: "1" } : {}),
      // VS65-239: the Spread fixture's staged booster (metrics.mjs spreadPokes).
      ...(route.pokes ? { DFTRACE_POKES: route.pokes } : {}),
    }, { allowFailure: true });
  const content = context.manifest.regionRuns?.runs
    ?.find((run) => run.content?.bindings?.some((binding) => binding.level === level))?.content;
  const typeKeys = regionTypeKeys(context.manifest);
  const lookMap = Object.fromEntries((content?.types ?? []).map(({ name, lookKey }) => [lookKey, typeKeys.get(name).key]));
  const phases = Object.fromEntries((content?.types ?? []).map(({ name, phaseIndex }) =>
    [typeKeys.get(name).key, phaseNames(phaseIndex)]));
  return { dir, id, status, phases, lookMap };
}

export async function publishOutput(staging, output) {
  await fs.mkdir(path.dirname(output), { recursive: true });
  await fs.mkdir(output);
  try {
    for (const name of await fs.readdir(staging)) {
      await fs.cp(path.join(staging, name), path.join(output, name),
        { recursive: true, force: false, errorOnExist: true });
    }
  } catch (error) {
    await fs.rm(output, { recursive: true, force: true });
    throw error;
  }
}

export async function quickRoutes(context) {
  const { cwd, build, trace } = context;
  const spread = "campaign-1-spread-capital";
  const capital = "l2-960-1-brake";
  const spreadDir = path.join(build, spread);
  const capitalDir = path.join(build, capital);
  await Promise.all([fs.mkdir(spreadDir), fs.mkdir(capitalDir)]);
  async function audit(id, dir, args, env = {}) {
    const status = await run(cwd, [...trace, `--only-session=${id}`, ...args],
      path.join(dir, "route.log"), { ...env, VS65_G1_TRACE: dir }, { allowFailure: true });
    const data = await readJson(path.join(dir, "pal-timing-audit.json")).catch(async (error) => {
      const log = (await fs.readFile(path.join(dir, "route.log"), "utf8")).split("\n").slice(-20).join("\n");
      throw new Error(`${id}: ${error.message}\n${log}`);
    });
    const entry = data.audits.find((a) => a.session === id);
    if (!entry) throw new Error(`Missing quick-route timing for ${id}`);
    return { id, status, peak: entry.maximum_wall_cycles, overHard: entry.rows_over_hard_gate,
      misses: entry.distinct_miss_events };
  }
  async function capital960() {
    const variant = "build/l2-capital-960";
    await run(cwd, ["scripts/build.mjs", "--level=1:sector=1", "--l2-long-capital"],
      path.join(capitalDir, "build.log"));
    await run(cwd, ["scripts/l2-observer-images.mjs", variant], path.join(capitalDir, "observer.log"));
    return audit(capital, capitalDir,
      [`--artifacts=${variant}`, "--smoke-frames=10000", "--smoke-difficulty=1"], {
        VS65_L2_SESSION: capital, VS65_L2_POLICY: "l2-matrix-brake",
        DFTRACE_L2_BOSS_FRAMES: "120", DFTRACE_HOLD_PLAYER_LIVES: "3",
        DFTRACE_L2_OUTPUT: path.join(capitalDir, "clock.csv"),
        DFTRACE_L2_LIFETIME: path.join(capitalDir, "lifetime.jsonl"),
        DFTRACE_L2_WORLD_ACC: "0x87", DFTRACE_L2_HULL_ACC: "0x4e71",
      });
  }
  const work = await Promise.allSettled([audit(spread, spreadDir, ["--skip-boot-smoke"]), capital960()]);
  return work.map((result) => {
    if (result.status === "rejected") throw result.reason;
    return result.value;
  });
}
