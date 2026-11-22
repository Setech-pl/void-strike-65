// M5b-S3: the 6502-harness pieces the boss tests share (tests/boss-*.test.mjs).
// Not a test file itself (the runner takes tests/*.test.mjs only).
//
// The drive answers from the built ATR, as tests/level-summary.test.mjs's does;
// the runtime image is the default build's, with the reader, the summary
// module and the level image in place, as they are once a game has started.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// fix/boss-polish: VS65_HARNESS_BUILD=<dir> runs the boss tests on a review
// variant's build (build/<dir>/, its own ATR) instead of the default build.
const harnessBuild = process.env.VS65_HARNESS_BUILD ?? null;
export const buildPath = (name) => path.join(root, "build", ...(harnessBuild === null ? [] : [harnessBuild]), name);
export const readBuild = (name) => fs.readFileSync(buildPath(name));
export const exists = (name) => fs.existsSync(buildPath(name));

export function readLabels(file) {
  const labels = new Map();
  if (!exists(file)) return labels;
  for (const line of fs.readFileSync(buildPath(file), "utf8").split(/\r?\n/)) {
    const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
    if (match && !labels.has(match[2])) labels.set(match[2], Number.parseInt(match[1], 16));
  }
  return labels;
}

export function includeConstants(file) {
  if (!exists(file)) return new Map();
  return new Map(fs.readFileSync(buildPath(file), "utf8").split(/\r?\n/)
    .map((line) => /^(\w+)\s*=\s*\$([0-9A-Fa-f]+)/.exec(line))
    .filter(Boolean).map((match) => [match[1], Number.parseInt(match[2], 16)]));
}

export const labelsOf = {
  main: readLabels("void-strike-65.lbl"),
  reader: readLabels("sector-reader.lbl"),
  director: readLabels("encounter-director.lbl"),
  summary: readLabels("level-summary.lbl"),
  music: readLabels("gameplay-music.lbl"),
  boss: readLabels("boss.lbl"),
  kernel: readLabels("light-kernel.lbl"),
};

export function label(link, name) {
  const address = labelsOf[link].get(name);
  assert.ok(Number.isInteger(address), `the ${link} link has no ${name}`);
  return address;
}

export const manifest = JSON.parse(readBuild("manifest.json").toString("utf8"));
// feat/boss-order-scale (decision AX 1): which region shows which boss - a
// boss directory (assets/graphics/boss-regions/region-N/) ends the region the
// built disk's order (order.json) gives it; its levels are that region's.
export const bossOrder = manifest.boss.order ?? [1, 2, 3, 4];
export const regionOf = (directory) => bossOrder.indexOf(directory) + 1;
// Owner decision 2026-11-19: level N meets boss run (N - 1) % 4 - each boss on
// levels k, k + 4, k + 8. bossLevel keeps each test's laser tier (1 / 2 / 4 on
// levels 1-4 / 5-8 / 9-12): the boss's level whose tier the region-of-three
// mapping (3k - 2 + step) gave it.
const laserTierOf = (level) => (level <= 4 ? 1 : level <= 8 ? 2 : 4);
export const bossLevel = (directory, step = 0) => {
  const run = regionOf(directory);
  const before = 3 * run - 2 + step;
  return [run, run + 4, run + 8].find((level) => laserTierOf(level) === laserTierOf(before));
};
export const builtAtr = fs.readFileSync(harnessBuild === null
  ? path.join(root, "dist", "void-strike-65.atr") : buildPath("void-strike-65.atr"));

export const SECTOR_BYTES = 128;
export const ATR_HEADER_BYTES = 16;
export const atrSector = (sector) => builtAtr.subarray(
  ATR_HEADER_BYTES + (sector - 1) * SECTOR_BYTES, ATR_HEADER_BYTES + sector * SECTOR_BYTES);
export const atrRun = (first, count) => Buffer.concat(
  Array.from({ length: count }, (_, index) => atrSector(first + index)));

export const reg = {
  TRIG0: 0xd010, HPOSM0: 0xd004, SIZEM: 0xd00c, PRIOR: 0xd01b, COLBK: 0xd01a,
  SKRES: 0xd20a, SERIN: 0xd20d, SEROUT: 0xd20d, IRQEN: 0xd20e, IRQST: 0xd20e,
  SKCTL: 0xd20f, SKSTAT: 0xd20f, PBCTL: 0xd303, DMACTL: 0xd400, DLISTL: 0xd402,
  DLISTH: 0xd403, HSCROL: 0xd404, CHBASE: 0xd409, WSYNC: 0xd40a, VCOUNT: 0xd40b,
  NMIEN: 0xd40e, COLPF0: 0xd016, COLPF1: 0xd017, COLPF2: 0xd018,
};
const IRQ_SERIN = 0x20;
const IRQ_SEROUT_RDY = 0x10;
const IRQ_XMTDONE = 0x08;

function carryWrapChecksum(bytes) {
  let sum = 0;
  for (const byte of bytes) {
    sum += byte;
    if (sum > 0xff) sum = (sum & 0xff) + 1;
  }
  return sum & 0xff;
}

// The SIO drive and the few registers the transition writes, recorded in
// order. `onCommand(sector, cpu)` sees every read command as it is sent;
// `sectorOf(sector)` is the disk in the drive (audit-hardening: another disk,
// or the game's with a changed byte), the built ATR unless a test says.
export class Drive {
  constructor({ trig = () => 1, onCommand = null, sectorOf = atrSector } = {}) {
    this.trig = trig;
    this.onCommand = onCommand;
    this.sectorOf = sectorOf;
    this.vcountReads = 0;
    this.frames = 0;
    this.irqen = 0;
    this.latched = 0;
    this.commandLine = false;
    this.frameBytes = [];
    this.readSectors = [];
    this.txPending = false;
    this.txOutstanding = 0;
    this.rxQueue = [];
    this.serin = 0;
    this.writes = [];               // { register, value, sectors } for the display registers
    this.colourWrites = [];         // { register, value, sectors } for COLBK, COLPF0-2
    this.cpu = null;
  }

  read(address) {
    switch (address) {
      case reg.VCOUNT: {
        const phase = this.vcountReads % 23;
        this.vcountReads += 1;
        if (phase === 0) this.frames += 1;
        return phase * 7;
      }
      case reg.IRQST:
        this.advance();
        return 0xff & ~this.latched;
      case reg.SKSTAT:
        return 0xff;
      case reg.TRIG0:
        return this.trig(this.frames) ? 1 : 0;
      default:
        return undefined;
    }
  }

  write(address, value) {
    switch (address) {
      case reg.IRQEN: {
        const cleared = (~value) & 0xff;
        this.latched &= ~(cleared & (IRQ_SERIN | IRQ_SEROUT_RDY));
        this.irqen = value;
        return false;
      }
      case reg.SKCTL:
        if (value === 0x00) {
          this.latched = 0;
          this.txPending = false;
          this.txOutstanding = 0;
          this.rxQueue = [];
        }
        return false;
      case reg.SKRES:
        return false;
      case reg.SEROUT:
        if (this.commandLine) this.frameBytes.push(value);
        this.txPending = true;
        this.txOutstanding += 1;
        this.latched &= ~IRQ_XMTDONE;
        return false;
      case reg.PBCTL:
        if (value === 0x34) {
          this.commandLine = true;
          this.frameBytes = [];
        } else if (value === 0x3c && this.commandLine) {
          this.commandLine = false;
          if (this.frameBytes.length === 5 && this.frameBytes[1] === 0x52) {
            const sector = this.frameBytes[2] | (this.frameBytes[3] << 8);
            this.readSectors.push(sector);
            this.onCommand?.(sector, this.cpu);
            const slice = this.sectorOf(sector);
            this.rxQueue = [0x41, 0x43, ...slice, carryWrapChecksum(slice)];
          }
        }
        return false;
      case reg.WSYNC:
        return false;
      case reg.DMACTL: case reg.DLISTL: case reg.DLISTH: case reg.NMIEN:
      case reg.HSCROL: case reg.CHBASE:
        this.writes.push({ register: address, value, sectors: this.readSectors.length });
        return undefined;
      // feat/boss-banners (the owner's smoke of 2026-10-18): the colours too,
      // and how many sectors had been asked for, for the black screen's check.
      case reg.COLBK: case reg.COLPF0: case reg.COLPF1: case reg.COLPF2:
        this.colourWrites.push({ register: address, value, sectors: this.readSectors.length });
        return undefined;
      default:
        return undefined;
    }
  }

  advance() {
    if (this.txPending) {
      this.latched |= IRQ_SEROUT_RDY;
      this.txPending = false;
      this.txOutstanding -= 1;
      if (this.txOutstanding <= 0) {
        this.txOutstanding = 0;
        this.latched |= IRQ_XMTDONE;
      }
      return;
    }
    if (this.txOutstanding === 0) this.latched |= IRQ_XMTDONE;
    if (this.rxQueue.length > 0 && (this.irqen & IRQ_SERIN) !== 0 &&
      (this.latched & IRQ_SERIN) === 0) {
      this.serin = this.rxQueue.shift() & 0xff;
      this.latched |= IRQ_SERIN;
    }
  }
}

export function cpuOver(drive, memory) {
  const cpu = new Nmos6502(memory, {
    read: (address) => {
      if (address === reg.SERIN) { drive.advance(); return drive.serin; }
      return drive.read(address);
    },
    write: (address, value) => drive.write(address, value),
  });
  drive.cpu = cpu;
  return cpu;
}

export function runUntil(cpu, ends, { maxSteps = 80_000_000, watch = null } = {}) {
  const endSet = new Map(Object.entries(ends).map(([name, address]) => [address, name]));
  let steps = 0;
  while (steps < maxSteps && !endSet.has(cpu.pc)) {
    watch?.(cpu.pc, cpu);
    cpu.step();
    steps += 1;
  }
  assert.notEqual(steps, maxSteps, "the run never reached an end point");
  return endSet.get(cpu.pc);
}

// Call a routine to its RTS; returns the CPU (cycles counted from 0).
export function call(memory, address, { a = 0, x = 0, y = 0, hooks = {}, watch = null, stopAt = [] } = {}) {
  const cpu = new Nmos6502(memory, hooks);
  const stop = 0x0000;
  cpu.push((stop - 1) >> 8 & 0xff);
  cpu.push((stop - 1) & 0xff);
  cpu.pc = address;
  cpu.a = a;
  cpu.x = x;
  cpu.y = y;
  let steps = 0;
  const stops = new Set(stopAt);
  while (steps < 4_000_000 && cpu.pc !== stop && !stops.has(cpu.pc)) {
    watch?.(cpu.pc, cpu); cpu.step(); steps += 1;
  }
  assert.notEqual(steps, 4_000_000, `routine $${address.toString(16)} did not return`);
  return cpu;
}

// One NMI into `address`, run to its RTI. Returns the cycles it took. The
// interrupted code's registers and P are `a`, `x`, `y`, `p` (P as pushed: the
// NMI keeps D on the NMOS 6502); `out.cpu` receives the CPU at the RTI's return.
export function nmi(memory, address, { hooks = {}, a, x, y, p, out = null } = {}) {
  const cpu = new Nmos6502(memory, hooks);
  if (a !== undefined) cpu.a = a;
  if (x !== undefined) cpu.x = x;
  if (y !== undefined) cpu.y = y;
  if (p !== undefined) cpu.p = p;
  const back = 0x0002;
  cpu.push(back >> 8);
  cpu.push(back & 0xff);
  cpu.push(cpu.p);
  cpu.pc = address;
  let steps = 0;
  while (steps < 100_000 && cpu.pc !== back) { cpu.step(); steps += 1; }
  assert.notEqual(steps, 100_000, "the DLI never returned");
  if (out !== null) out.cpu = cpu;
  return cpu.cycles;
}

// feat/boss-art (docs/plans/boss-art.md §3.1): the row palette's DLIs of one
// frame. After the band DLI's phase 0 (whose frame hook points VDSLST at the
// switch handler on a region with a row palette) the display fires one DLI a
// switching row until the last switch hands VDSLST back to boss_dli; run
// right after phase 0, this returns their cycles and count (0 on a region
// without a row palette). The stress compositions count them.
export function bandDliSwitches(memory, { hooks = {} } = {}) {
  const bossDli = label("boss", "boss_dli");
  const vector = () => memory[0x0200] | (memory[0x0201] << 8);
  let cycles = 0;
  let switches = 0;
  while (vector() !== bossDli) {
    assert.ok(switches < 7, "the row switches never handed VDSLST back to boss_dli");
    cycles += nmi(memory, vector(), { hooks });
    switches += 1;
  }
  return { cycles, switches };
}

// The machine a game leaves behind at the boss gate: the whole runtime, the
// reader, the summary module resident (it was read at START GAME), level 1's
// image in the buffer, gameplay state, the playfield drained.
export function bossGateMemory() {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root, ...(harnessBuild === null ? [] : [buildPath("")]));
  memory.set(readBuild("sector-reader.bin"), 0xa000);
  memory.set(readBuild("level-summary.bin"), 0x0500);
  memory.set(readBuild(`level-${manifest.sectorReader.levels[0].id}.bin`), 0xa600);
  neutralBossTier(memory);
  memory[label("reader", "sr_summary_resident")] = 1;
  memory[label("main", "game_state")] = 6;
  memory[label("main", "sound_enabled")] = 1;
  memory[label("main", "GAME_MUSIC_ENABLED")] = 1;
  memory[label("main", "player_y")] = 60;   // inside the band's rows: the floor moves it
  memory[label("main", "DIFFICULTY_SETTING")] = 1;   // MEDIUM, the game's default (M5b-S4a-i: the HP scale)
  memory[label("main", "CAPITAL_SECTOR_STATE")] = 7;   // CAPITAL_HULL_STATE_OPEN: a fighter sector
  // The ring's row tables and the two gameplay lists, as start_gameplay left them.
  call(memory, label("main", "init_playfield_row_table"));
  call(memory, label("main", "init_playfield_display_lists"));
  return memory;
}

// Owner decision 2026-11-19: a campaign level's boss_def carries its boss's
// tier (the hpScale composed with the tier's percentage, the gun mask). The
// gate runs every boss on level 1's image with another level id, so it keeps
// today's boss - tier 2, the identity: the source's own scale, no mask. A test
// of the tiers installs the level's real image (installLevelImage).
const levelCompiler = await import("../scripts/level-compiler.mjs");
export function neutralBossTier(memory) {
  if (!labelsOf.boss.has("_boss_def")) return memory;
  const def = label("boss", "_boss_def");
  const source = levelCompiler.loadLevelSource(path.join(root, "assets", "levels", "level-01.json"));
  const scale = { ...levelCompiler.BOSS_HP_SCALE_DEFAULTS, ...(source.bossDef?.hpScale ?? {}) };
  ["easy", "medium", "hard"].forEach((difficulty, index) => {
    memory[def + levelCompiler.BOSS_DEF_HP_SCALE_OFFSET + index] = levelCompiler.BOSS_HP_SCALES[scale[difficulty]] & 0xff;
  });
  // VS65-52 (M8 T3): campaign level 1's bossDef carries its own laser tuning;
  // the gate keeps today's laser data too - level-01.json's damage, warning
  // and reload. A test of a level's own data installs its image.
  const laser = (field, defaults) => ({ ...defaults, ...(source.bossDef?.[field] ?? {}) });
  const damage = laser("laserDamage", levelCompiler.BOSS_LASER_DAMAGE_DEFAULTS);
  const warning = laser("laserWarning", levelCompiler.BOSS_LASER_WARNING_DEFAULTS);
  const reload = laser("laserReload", levelCompiler.BOSS_LASER_RELOAD_DEFAULTS);
  ["easy", "medium", "hard"].forEach((difficulty, index) => {
    memory[def + levelCompiler.BOSS_DEF_LASER_DAMAGE_OFFSET + index] = damage[difficulty];
    memory[def + levelCompiler.BOSS_DEF_LASER_WARNING_OFFSET + index] = warning[difficulty];
    memory[def + levelCompiler.BOSS_DEF_LASER_RELOAD_OFFSET + index] = reload[difficulty] & 0xff;
    memory[def + levelCompiler.BOSS_DEF_LASER_RELOAD_OFFSET + 3 + index] = reload[difficulty] >> 8;
  });
  memory[def + levelCompiler.BOSS_DEF_GUN_MASK_OFFSET] = 0;
  memory[def + levelCompiler.BOSS_DEF_GUN_MASK_OFFSET + 1] = 0;
  return memory;
}
// Owner decision 2026-11-19: the gate's level image is campaign level 1, whose
// sectors run in campaign.json's sequence, not level-01.json's order. The boss
// sector's index in the built image (the Director's $80F6).
// M7 region 1: levels 1-3 have their own sources, so the index is read from
// the built image itself - a campaign level's boss is its last sector (the
// compiler's requireCampaignBoss), and the core's byte 2 is the sector count.
export function builtBossSector(id = 1) {
  return readBuild(`level-${id}.bin`)[levelCompiler.LEVEL_CORE_OFFSET + 2] - 1;
}
// The built image of campaign level `id` in the level buffer, its tier and all.
export function installLevelImage(memory, id) {
  memory.set(readBuild(`level-${id}.bin`), 0xa600);
  return memory;
}

// Run the boss entry from the window's resident half to the main loop.
// S5-1: `prepare(memory)` adjusts the gate's machine first (a level id, a
// booster); `sectorOf` is the disk in the drive (the built ATR by default).
// Pass the previous entry's memory to exercise a second install in the same RAM.
export function runBossEntry({ memory = bossGateMemory(), onCommand = null, onWrite = null,
  watch = null, prepare = null, sectorOf = undefined } = {}) {
  prepare?.(memory);
  const drive = new Drive({ onCommand, ...(sectorOf === undefined ? {} : { sectorOf }) });
  const cpu = cpuOver(drive, memory);
  if (onWrite !== null) {
    const originalWrite = cpu.hooks.write;
    cpu.hooks.write = (address, value, executingCpu) => {
      onWrite(address, value, executingCpu);
      return originalWrite(address, value, executingCpu);
    };
  }
  cpu.sp = 0xf0;
  cpu.pc = label("director", "_asm_boss_enter");
  const end = runUntil(cpu, {
    main_loop: label("main", "main_loop"),
    failure: label("reader", "sector_reader_failure_screen"),
  }, { watch });
  return { memory, drive, cpu, end };
}

// S5-1: a main.s equate chain (NAME = OTHER+$xx) resolved to an address,
// labels first - for main's state bytes that are equates, not labels.
const mainSource = fs.readFileSync(path.join(root, "src", "main.s"), "utf8");
export function mainAddress(name) {
  try { return label("main", name); } catch { /* an equate */ }
  const match = new RegExp(`^${name}\\s*=\\s*([A-Za-z_]\\w*)?\\s*\\+?\\s*\\$?([0-9A-Fa-f]+)?\\s*(?:;.*)?$`, "m").exec(mainSource);
  assert.ok(match, `main.s has no equate ${name}`);
  const [, base, offset] = match;
  return (base ? mainAddress(base) : 0) + (offset ? Number.parseInt(offset, 16) : 0);
}

export const word = (memory, address) => memory[address] | (memory[address + 1] << 8);

// M5b-S4a-i: a compiled region (scripts/boss-assets.mjs) put into a machine
// the boss entry already reached: its band, tables and charset where the head
// reads them, the divider's codes as the install copies them, the level id
// (its laser tier) and the difficulty; then the install's order - the
// controller's init, then boss_prepare (the capped plates, the column map).
export function installRegion(memory, region, { level = 1, difficulty = 1 } = {}) {
  memory.set(region.runs.bandA.data, region.runs.bandA.address);
  memory.set(region.runs.bandB.data, region.runs.bandB.address);
  memory.set(region.runs.charset.data, region.runs.charset.address);
  // M5b-S4b.4 (owner decision E4 (b)): the look tail is no longer in the
  // charset run. RE-POINTED S5-1 (owner decision Q9): it is the region's
  // block, read into slot F by the head as the region's fourth run, so a test
  // region's block goes where the build's goes (before S5-1 it was linked
  // first in slot D and had to fit the bytes reserved there).
  if (manifest.boss.slotF !== undefined) {
    if (region.runs.block.address !== manifest.boss.slotF.address ||
      region.runs.block.data.length > manifest.boss.slotF.capacityBytes) {
      throw new Error(`installRegion: the region's ${region.runs.block.data.length}-B block does not fit slot F`);
    }
    memory.set(region.runs.block.data, region.runs.block.address);
  } else if (manifest.boss.slotD.lookTail !== undefined) {
    memory.set(region.lookTail, manifest.boss.slotD.lookTail.address);
  }
  const charset = label("main", "CHARSET");
  memory.copyWithin(region.runs.charset.address, charset, charset + 7 * 8);
  memory[0xa603] = level;
  memory[label("main", "DIFFICULTY_SETTING")] = difficulty;
  // M5b-S4b: the install's order around the controller - the laser tier
  // before its init (the init reads it), the lasers' column after the map.
  // Builds before S4b have neither routine.
  if (labelsOf.boss.has("laser_tier")) call(memory, label("boss", "laser_tier"));
  call(memory, label("boss", "_boss_c_init"));
  call(memory, label("boss", "boss_prepare"));
  if (labelsOf.boss.has("laser_prepare")) call(memory, label("boss", "laser_prepare"));
  return memory;
}

// The band placed at position p (colour clocks) and published, as the DLI
// would publish it: a shot's band column is then (x - 32 + p) / 4.
export function placeBand(memory, p) {
  memory[label("boss", "boss_pos")] = p;
  memory[label("boss", "boss_dli_pos")] = p;
  call(memory, label("boss", "boss_apply_pos"));
}

export const BAND_BOTTOM_Y = 88;
export const BAND_ORIGIN_HPOS = 32;

// The screen columns a band position shows: cells whose colour clocks fall
// inside the normal window (HPOS 48-207).
export function visibleCells(p) {
  return { left: Math.ceil((16 + p) / 4), right: Math.floor((175 + p) / 4) };
}

// A PairShot in `slot` at the band's bottom edge whose band column is `cell`:
// its HPOS inside the cell's colour clocks and inside the screen's window (a
// cell at the window's edge shows one colour clock; the fortress session's
// layouts put modules there, S4a-i's never did).
export function shootAt(memory, cell, slot = 0) {
  const p = memory[label("boss", "boss_shown_pos")];
  const first = cell * 4 + BAND_ORIGIN_HPOS - p;
  const x = Math.min(207, Math.max(48, first + 1));
  assert.ok(x >= first && x <= first + 3, `column ${cell} is off screen at position ${p}`);
  memory[label("main", "FIGHTER_PROJECTILE_ACTIVE") + slot] = 1;
  memory[label("main", "FIGHTER_PROJECTILE_X") + slot] = x;
  memory[label("main", "FIGHTER_PROJECTILE_Y") + slot] = BAND_BOTTOM_Y - 4;
  // fix/boss-readability (decision M, plan §5.16): a shot meets the cell
  // that stops it, no longer the band's bottom edge, and flies there over
  // several frames. A test shot starts inside that cell, so it meets its
  // target on this UPDATE as it met the edge before; an open column keeps the
  // edge (the shot flies on). Builds before the change have no stop lines.
  const stops = labelsOf.boss.get("boss_stop_y");
  if (stops !== undefined) {
    const line = memory[stops + cell];
    if (line > 0) memory[label("main", "FIGHTER_PROJECTILE_Y") + slot] = Math.min(BAND_BOTTOM_Y - 4, line - 4);
  }
}
