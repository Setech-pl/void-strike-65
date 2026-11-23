// VS65-71 diagnosis only. Native Atari800 PAL: a level-1 boss kill through the
// focused boss-death observer, with a silent drive injected at one point.
//   node scripts/vs65-71-nodevice-native.mjs --prepare --build=build/level-1-s6 \
//     --at=death-read|death-code|summary-art --output-dir=<dir>
// --at=death-read : the first post-kill read (boss_death_read, sectors 720-)
// --at=death-code : the second post-kill read (death_load_begin, sectors 724-)
// --at=summary-art: the summary's art read, after sector_reader_blank
// Writes <dir>/nodevice-<at>.jsonl and the observer's picture of the failure
// screen (r1.jsonl-f90NN.png; one --output-dir per case, photos need no --case).
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const dir = path.resolve(arg("build", "build/level-1-s6"));
const at = arg("at", "death-read");
const out = path.resolve(arg("output-dir", "build/vs65-71"));
const source = path.resolve(arg("atari800-source", "build/atari800-trace"));
fs.mkdirSync(out, { recursive: true });
const labels = (f) => new Map([...fs.readFileSync(path.join(dir, f), "utf8")
  .matchAll(/^al\s+([\da-f]+)\s+\.?([^\s]+)$/gmi)].map((m) => [m[2], parseInt(m[1], 16)]));
const boss = labels("boss.lbl"), reader = labels("sector-reader.lbl"), summary = labels("level-summary.lbl");
const hex = (v) => `0x${v.toString(16)}`;

if (process.argv.includes("--prepare")) {
  const normal = fs.readFileSync("scripts/atari800-wall-trace.h", "utf8");
  const death = fs.readFileSync("scripts/atari800-boss-death-trace.h", "utf8");
  const mine = fs.readFileSync("scripts/atari800-vs65-71-nodevice.h", "utf8");
  fs.writeFileSync(path.join(source, "src/voidstrike65_trace.h"),
    "#define DFTrace_Observe DFTrace_ObserveUnused\n" + normal +
    "\n#undef DFTrace_Observe\n#define DFTrace_Observe DFDB_ObserveInner\n" + death + "\n" + mine);
  fs.copyFileSync("scripts/atari800-l2-lifetime.h", path.join(source, "src/voidstrike65_l2.h"));
  fs.copyFileSync("scripts/atari800-l2-exits.h", path.join(source, "src/voidstrike65_l2_exits.h"));
  fs.rmSync(path.join(source, "src/atari800-cpu.o"), { force: true });
  const make = spawnSync("make", ["-j4"], { cwd: source, encoding: "utf8" });
  if (make.status !== 0) throw new Error(make.stdout + make.stderr);
}

// lda #$31 is the second instruction of sector_reader_build_frame (after a
// three-byte sta sr_frame+1): its operand is build_frame + 4.
const operand = reader.get("sector_reader_build_frame") + 4;
const bin = fs.readFileSync(path.join(dir, "sector-reader.bin"));
const deathBoot = labels("boss-death-boot.lbl");
const armPc = at === "death-read" ? boss.get("boss_death_read")
  : at === "death-code" ? deathBoot.get("death_load_begin") : summary.get("summary_art");
if (!Number.isInteger(armPc)) throw new Error(`no arm label for ${at}`);
const env = {
  ...process.env,
  DFNODEV_ARM_PC: hex(armPc),
  DFNODEV_OPERAND: hex(operand),
  DFNODEV_FAILURE_PC: hex(reader.get("sector_reader_failure_screen")),
  DFNODEV_WAIT_PC: hex(reader.get("sector_reader_wait_for_fire")),
  DFNODEV_OUTPUT: path.join(out, `nodevice-${at}.jsonl`),
};
// summary-art arms on the summary's first art read: skip the START GAME one.
if (at === "summary-art") env.DFNODEV_ARM_PC = hex(summary.get("summary_level_end"));
const child = spawnSync(process.execPath, ["scripts/measure-boss-death.mjs", `--build=${path.relative(root, dir)}`,
  "--region=1", `--output-dir=${out}`], { cwd: root, env, encoding: "utf8", maxBuffer: 64 << 20 });
// measure-boss-death's own gates do not apply to a forced failure; the log is the result.
console.log(fs.readFileSync(env.DFNODEV_OUTPUT, "utf8"));
console.log(`operand ${hex(operand)} = ${hex(bin[operand - 0xa000] ?? 0)} in sector-reader.bin (expect 0x31); child status ${child.status}`);
