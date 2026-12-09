// VS65-71 diagnosis (no production change): which SIO commands run from the
// level-1 boss kill to the summary, and what the loader's failure screen
// leaves of the fight's PMG/GTIA state when one of them meets a silent drive
// (the reader's status 1, NO_DEVICE, "NO DRIVE").
//
// JS harness only: the drive answers instantly and every NMI is absent, so
// this pins the CODE PATH and the register state, not real-hardware timing.
// Set VS65_71_EVIDENCE=<dir> to write the observations as JSON.
//
// VS65-73 (owner fix F1): the two post-kill failure tests were inverted from
// the VS65-71 defect pin (GRACTL left at $03) to the fixed state: the failure
// screen blanks GTIA/PMG itself, so GRACTL, GRAF* and the PMG memory are zero.
// The control (a silent drive at the summary art, read 600, which was always
// clean) stays clean.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { runBossEntry, Drive, reg, runUntil, label, readLabels } from "./boss-harness.mjs";

const B = (n) => label("boss", n);
const death = readLabels("boss-death.lbl");
const D = (n) => { assert(death.has(n), n); return death.get(n); };

// GTIA/ANTIC registers whose last write the failure screen inherits.
const PMG_REGISTERS = {
  HPOSP0: 0xd000, HPOSP1: 0xd001, HPOSP2: 0xd002, HPOSP3: 0xd003,
  HPOSM0: 0xd004, HPOSM1: 0xd005, HPOSM2: 0xd006, HPOSM3: 0xd007,
  SIZEP0: 0xd008, SIZEP1: 0xd009, SIZEP2: 0xd00a, SIZEP3: 0xd00b, SIZEM: 0xd00c,
  GRAFP0: 0xd00d, GRAFP1: 0xd00e, GRAFP2: 0xd00f, GRAFP3: 0xd010, GRAFM: 0xd011,
  COLPM0: 0xd012, COLPM1: 0xd013, COLPM2: 0xd014, COLPM3: 0xd015,
  PRIOR: 0xd01b, GRACTL: 0xd01d, DMACTL: 0xd400, NMIEN: 0xd40e, PMBASE: 0xd407,
};
const hex = (v) => `$${v.toString(16).toUpperCase().padStart(2, "0")}`;

// A drive that logs every command frame and stays silent (no ACK) for the
// sectors in `silent`, as an absent or unresponsive D1: would.
class LoggingDrive extends Drive {
  constructor(silent = new Set()) {
    super({});
    this.silent = silent;
    this.commands = [];
  }
  write(address, value) {
    const wasCommand = this.commandLine;
    const frame = [...this.frameBytes];
    const result = super.write(address, value);
    if (address === reg.PBCTL && value === 0x3c && wasCommand && frame.length === 5) {
      const sector = frame[2] | (frame[3] << 8);
      const command = String.fromCharCode(frame[1]);
      const silent = this.silent.has(sector);
      if (silent) this.rxQueue = [];
      this.commands.push({ device: hex(frame[0]), command, sector, silent, pc: this.cpu?.pc });
    }
    return result;
  }
}

function fixture(silent, { start = "boss_completion" } = {}) {
  const entry = runBossEntry({ prepare: (m) => { m[0xa603] = 1; } });  // level 1
  assert.equal(entry.end, "main_loop");
  const m = entry.memory;
  m[B("_boss_handoff")] = 1;
  m[B("_boss_phase")] = 2;
  m[B("_boss_n")] = 0;
  m.fill(0, B("boss_ring_timer"), B("boss_ring_timer") + 8);
  m[B("boss_queue_head")] = m[B("boss_queue_tail")];
  // The fight's lasers as the owner's last frame could leave them: M1/M2 quad
  // width at an on-screen HPOS, missile bytes down the whole column, PMG DMA
  // on. The harness's entry never fires a laser, so stage it.
  m[0xd005] = 0x70; m[0xd006] = 0x78; m[0xd00c] = 0x3c;
  for (let y = 0; y < 256; y++) m[0x3b00 + y] = (y & 8) ? 0x3c : 0x14;
  m[0xd011] = 0x3c;                         // GRAFM's last DMA-fed value
  const drive = new LoggingDrive(silent);
  const writes = [];
  const cpu = new Nmos6502(m, {
    read: (address) => {
      if (address === reg.SERIN) { drive.advance(); return drive.serin; }
      return drive.read(address);
    },
    write: (address, value) => {
      if ((address >= 0xd000 && address < 0xd020) || (address >= 0xd400 && address < 0xd410)) {
        writes.push({ address, value, pc: cpu.pc });
      }
      return drive.write(address, value);
    },
  });
  drive.cpu = cpu;
  const before = Object.fromEntries(Object.entries(PMG_REGISTERS).map(([k, a]) => [k, m[a]]));
  cpu.pc = start === "boss_completion" ? B("boss_completion") : label("reader", start);
  cpu.sp = 0xf0;
  const ends = {
    animation: D("death_loop"),
    failure: label("reader", "sector_reader_failure_screen"),
  };
  const end = runUntil(cpu, ends);
  const failureCommandCount = drive.commands.length;
  let screen = null;
  if (end === "failure") {
    // On to the screen's FIRE wait: everything the failure path writes.
    const mark = writes.length;
    runUntil(cpu, { wait: label("reader", "sector_reader_wait_for_fire") });
    screen = {
      written: writes.slice(mark).map((w) => `${hex(w.address >> 8)}${hex(w.address & 0xff).slice(1)}=${hex(w.value)}`),
      state: Object.fromEntries(Object.entries(PMG_REGISTERS).map(([k, a]) => [k, hex(m[a])])),
      missileBytes: [...new Set(m.slice(0x3b20, 0x3bf0))].map(hex),
    };
  }
  return { end, commands: drive.commands.slice(0, failureCommandCount), screen, before, m };
}

const evidence = {};
function record(key, value) {
  evidence[key] = value;
  const dir = process.env.VS65_71_EVIDENCE;
  if (dir) fs.writeFileSync(path.join(dir, "boss-death-read-failure.json"), JSON.stringify(evidence, null, 2));
}

test("the boss kill reads the death boot (720-723) and death code (724-) while gameplay display is live", () => {
  const f = fixture();
  assert.equal(f.end, "animation");
  record("normal", { end: f.end, commands: f.commands, nmienAtKill: hex(f.before.NMIEN), dmactlAtKill: hex(f.before.DMACTL), gractlAtKill: hex(f.before.GRACTL) });
  // 720-723: the death boot to $5200 (boss_death_read); 724-744: the death
  // code to $1000 (death_load_begin). One command each, no retries.
  // VS65-236: 21 code sectors (was 20) - the publish presets the band's font
  // and palette for the crown's first line (2,583 B).
  assert.deepEqual(f.commands.map((c) => c.sector), Array.from({ length: 25 }, (_, i) => 720 + i));
  assert.equal(f.before.NMIEN, 0x80);       // DLIs live through both reads
  assert.equal(f.before.GRACTL, 0x03);
  assert.ok(f.commands.every((c) => c.command === "R" && c.device === "$31"));
});

// No player or missile can show: GTIA's own graphics latches are zero, the
// player/missile DMA is off and so is GRACTL, and the PMG memory is clear.
function assertCleanScreen(f) {
  const s = f.screen.state;
  assert.equal(s.DMACTL, "$22");
  assert.equal(s.GRACTL, "$00");
  assert.equal(s.NMIEN, "$00");
  for (const r of ["GRAFP0", "GRAFP1", "GRAFP2", "GRAFP3", "GRAFM"]) assert.equal(s[r], "$00", r);
  assert.deepEqual(f.screen.missileBytes, ["$00"]);
  const players = [...new Set(f.m.slice(0x3c00, 0x4000))];
  assert.deepEqual(players, [0], "player memory not clear");
}

for (const [name, sector] of [["death boot (first post-kill read)", 720], ["death code (second post-kill read)", 724]]) {
  test(`a silent drive at the ${name} reaches a failure screen with GTIA and PMG blanked`, () => {
    const f = fixture(new Set([sector]));
    assert.equal(f.end, "failure");
    record(`silent-${sector}`, { end: f.end, commands: f.commands, screen: f.screen });
    assert.equal(f.commands.at(-1).sector, sector);
    assert.ok(f.screen.written.includes("$D01D=$00"), f.screen.written.join(" "));
    assertCleanScreen(f);
  });
}

test("control: a silent drive at the summary art (read 600) after the level's end shows a clean failure screen", () => {
  const f = fixture(new Set([600]), { start: "sector_reader_level_end" });
  assert.equal(f.end, "failure");
  record("silent-600", { end: f.end, commands: f.commands, screen: f.screen });
  assert.equal(f.commands.at(-1).sector, 600);
  assertCleanScreen(f);
});
