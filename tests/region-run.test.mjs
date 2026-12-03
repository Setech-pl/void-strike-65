// VS65-157 (overlays v2 P1, docs/plans/overlays-v2.md §6.1): the per-region
// behaviour run in the menu window $0C00-$117F, driven on the 6502 harness
// against the built ATR.
//
//   * the disk and the links: four 11-sector runs from sector 752, their
//     header, arm byte and window-tail entry, the loader in each art run's
//     tail, the guarded veneer in the low Director record;
//   * START GAME on every campaign level reads its region's run between L2 and
//     L2_INIT, checks it and arms it; nothing executes in the window;
//   * the lifetime (lesson L2): the boss entry, GAME OVER, EXIT and the
//     level's end disarm it before anything lands in the window, and the menu
//     window comes back intact; the attract demo runs with L2 valid over the
//     menu data and the veneer still refuses;
//   * the failure path: a damaged or foreign run takes the reader's failure
//     screen (WRONG DISK) with L2 invalid and the menu intact behind it; an
//     absent run plays as before; a run armed by an earlier START GAME never
//     stays armed.
import assert from "node:assert/strict";
import test from "node:test";

import { nmos6502Flags } from "../scripts/nmos6502.mjs";
import { guardFold } from "../scripts/disk-guard.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";
import {
  Drive, SECTOR_BYTES, atrSector, bossGateMemory, builtAtr, call, cpuOver, label, manifest,
  readBuild, readLabels, root, runBossEntry, runUntil,
} from "./boss-harness.mjs";

const WINDOW = 0x0c00;
const WINDOW_END = 0x1180;
const ARM = 0x0c04;
const ARMED = 0xa5;
const DISPATCH = 0x117d;
const LOADER = 0x7af8;
const LEVEL_BUFFER = 0xa600;
const SR_BAD_IMAGE = 4;
const runs = manifest.regionRuns.runs;
const runImage = (region) => readBuild(`region-run-${region}.bin`);
const regionOfLevel = (level) => Math.floor((level - 1) / 3) + 1;
const l2Valid = () => label("director", "l2_valid");
const veneer = () => label("director", "region_run_call");
const campaign = readLabels("campaign.lbl");
const loaderLabels = (region) => readLabels(`summary-region-${region}.lbl`);
const fireLate = (frame) => (frame > 220 && frame % 8 < 4 ? 0 : 1);
const sectorsOf = (run) => Array.from({ length: run.sectors }, (_, index) => run.startSector + index);
const overlayRun = (name) => manifest.overlays.runs.find((run) => run.name === name);

// The veneer on a copy of the machine (call() pushes onto the stack page).
function ask(memory, fn = 0) {
  const cpu = call(Uint8Array.from(memory), veneer(), { x: fn });
  return { carry: (cpu.p & nmos6502Flags.carry) !== 0, a: cpu.a };
}

// The machine at the menu, cold: the runtime, the reader, no summary module.
function coldMemory() {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  memory.set(readBuild("sector-reader.bin"), 0xa000);
  memory[LEVEL_BUFFER] = 0;
  memory[label("main", "game_state")] = 1;
  return memory;
}

// START GAME from the reader's vector to start_gameplay or the failure screen.
// `windowFetches` counts every instruction fetched from $0C00-$117F.
function startGame(memory, { sectorOf, watch = null } = {}) {
  const drive = new Drive({ trig: fireLate, ...(sectorOf ? { sectorOf } : {}) });
  const cpu = cpuOver(drive, memory);
  cpu.sp = 0xff;
  cpu.pc = 0xa000;
  let windowFetches = 0;
  const end = runUntil(cpu, {
    start_gameplay: label("main", "start_gameplay"),
    failure: label("reader", "sector_reader_failure_screen"),
  }, {
    maxSteps: 150_000_000,
    watch: (pc, cpuNow) => {
      if (pc >= WINDOW && pc < WINDOW_END) windowFetches += 1;
      watch?.(pc, cpuNow);
    },
  });
  return { end, cpu, drive, memory, windowFetches };
}

// A first START GAME (level 1, which reads the summary and campaign modules),
// then the continue path into `level` - the campaign's own next-level entry.
function startLevel(level, options = {}) {
  const first = startGame(coldMemory());
  assert.equal(first.end, "start_gameplay", "the session's first START GAME");
  if (level === 1 && Object.keys(options).length === 0) return first;
  const memory = first.memory;
  memory[campaign.get("_campaign_next")] = level;
  memory[LEVEL_BUFFER] = 0;
  return startGame(memory, options);
}

// A routine with the drive attached, to its RTS or to one of `stops`.
function callWithDrive(memory, address, { a = 0, x = 0, stops = {} } = {}) {
  const drive = new Drive({ trig: fireLate });
  const cpu = cpuOver(drive, memory);
  cpu.sp = 0xff;
  const back = 0x0002;
  cpu.push((back - 1) >> 8);
  cpu.push((back - 1) & 0xff);
  cpu.pc = address;
  cpu.a = a;
  cpu.x = x;
  let windowFetches = 0;
  const end = runUntil(cpu, { returned: back, ...stops }, {
    maxSteps: 150_000_000,
    watch: (pc) => { if (pc >= WINDOW && pc < WINDOW_END) windowFetches += 1; },
  });
  return { end, cpu, drive, windowFetches };
}

const armedImage = (region) => {
  const image = Uint8Array.from(runImage(region));
  image[ARM - WINDOW] = ARMED;
  return image;
};
const windowOf = (memory) => memory.subarray(WINDOW, WINDOW_END);
const flipped = (sector, offset) => (number) => {
  const data = Buffer.from(atrSector(number));
  if (number === sector) data[offset] ^= 0x10;
  return data;
};

// ---------------------------------------------------------------------------
// The disk and the links
// ---------------------------------------------------------------------------

test("four 11-sector region runs from sector 752, one per region, each the whole window", () => {
  const { window, sectors, baseSector } = manifest.regionRuns;
  assert.deepEqual([window.address, window.endExclusive, window.bytes], [WINDOW, WINDOW_END, 1408]);
  assert.equal(sectors, 11);
  assert.equal(baseSector, 752, "after the boss death's reservation, 720-751");
  assert.deepEqual(runs.map(({ region, startSector, sectors: count, bytes }) => [region, startSector, count, bytes]),
    [[1, 752, 11, 1408], [2, 763, 11, 1408], [3, 774, 11, 1408], [4, 785, 11, 1408]]);
  for (const run of runs) {
    const image = runImage(run.region);
    const onDisk = Buffer.concat(sectorsOf(run).map((sector) => Buffer.from(atrSector(sector))));
    assert.deepEqual(onDisk, image, `region ${run.region}'s run on the disk is its link`);
    // VS65-166: format 2 - the look count and the hooks byte (both 0 in an
    // empty run) and the look table before the dispatcher, now at $0C08.
    // VS65-167 (P3): region 1's run ships the Lockbolt - one look, hooks.
    assert.deepEqual([...image.subarray(0, 8)],
      [0x52, 0x47, 2, run.region, 0, ...(run.region === 1 ? [1, 1] : [0, 0]), 0],
      run.region === 1 ? "RG, format 2, region 1, unarmed, one look, hooks" : "RG, format 2, region, unarmed, no looks, no hooks");
    // The dispatcher follows the look table (16 B a look).
    assert.deepEqual([...image.subarray(DISPATCH - WINDOW)], [0x4c, 0x08 + 16 * image[5], 0x0c],
      "the tail's JMP to the dispatcher");
    assert.deepEqual(guardFold(image), run.fold);
  }
  // Nothing else on the disk: the sectors before and after are the free tail.
  for (const sector of [751, 836]) assert.ok(atrSector(sector).every((byte) => byte === 0), `sector ${sector}`);
});

test("the loader rides in each region's checked art run tail and names its own run", () => {
  assert.equal(manifest.regionRuns.loader.address, LOADER);
  for (const run of runs) {
    const art = manifest.levelSummary.art.runs[run.region - 1];
    assert.equal(art.region, run.region);
    const data = Buffer.concat(sectorsOf(art).map((sector) => Buffer.from(atrSector(sector))));
    const labels = loaderLabels(run.region);
    assert.equal(labels.get("summary_region_load"), LOADER);
    const tail = data.subarray(LOADER - 0x7810);
    assert.deepEqual([...tail.subarray(0, 5)], [0xa9, 0x00, 0x8d, 0x04, 0x0c], "lda #0 / sta ARM first");
    assert.equal(data[labels.get("region_run_length") - 0x7810], 11, "the run's length");
    assert.ok(manifest.regionRuns.loader.runs[run.region - 1].bytes <= 152);
    // The summary checks the art run, tail included, against its region's sum.
    const sums = manifest.diskGuard.summaryArtSums[run.region - 1];
    const fold = guardFold(data);
    assert.equal(sums, `$${((fold.hi << 8) | fold.lo).toString(16).toUpperCase().padStart(4, "0")}`);
  }
});

test("the guarded veneer is the low Director record's last 17 B, inside the published copy", () => {
  const address = veneer();
  assert.equal(address, manifest.regionRuns.veneer.address);
  assert.equal(manifest.regionRuns.veneer.bytes, 17);
  assert.ok(address >= 0x8b88 && address + 17 <= 0x8b88 + 245, "director_publish_low copies the 245-B area");
  // The reader's image and the level directory are untouched by the region runs.
  assert.equal(manifest.sectorReader.levels.length, 12);
  assert.ok(manifest.sectorReader.levels.every((level) => level.id <= 12));
});

// ---------------------------------------------------------------------------
// START GAME
// ---------------------------------------------------------------------------

test("START GAME on every level reads its region's run between L2 and L2_INIT and arms it", () => {
  const l2 = sectorsOf(overlayRun("fighter-capital-l2"));
  const content = sectorsOf(overlayRun("content-module"));
  for (let level = 1; level <= 12; level += 1) {
    const region = regionOfLevel(level);
    let early = 0;
    const run = startLevel(level, level === 1 ? {} : {
      watch: (pc, cpu) => { if (pc >= WINDOW && pc < WINDOW_END && cpu.memory[l2Valid()] !== 1) early += 1; },
    });
    assert.equal(run.end, "start_gameplay", `level ${level}`);
    assert.equal(run.memory[LEVEL_BUFFER + 3], level, `level ${level}'s image`);
    const read = run.drive.readSectors;
    const own = sectorsOf(runs[region - 1]);
    const at = read.indexOf(own[0]);
    assert.ok(at > 0, `level ${level} read no region run`);
    assert.deepEqual(read.slice(at - l2.length, at), l2, `level ${level}: L2 just before`);
    assert.deepEqual(read.slice(at, at + own.length), own, `level ${level}: region ${region}'s run whole`);
    assert.deepEqual(read.slice(at + own.length, at + own.length + content.length), content,
      `level ${level}: the content module just after`);
    for (const other of runs.filter((entry) => entry.region !== region)) {
      assert.ok(!read.includes(other.startSector), `level ${level} read region ${other.region}'s run`);
    }
    assert.equal(run.memory[l2Valid()], 1, `level ${level}: L2 valid`);
    if (region === 1) {
      // VS65-167 (P3): region 1's run ships the Lockbolt (VS65-169: as data
      // for the phase kit), so the loader asks it to INSTALL once L2 is valid -
      // and only then does it execute. The install rewrites its own two
      // operands; nothing else in the window moves.
      const differing = [...windowOf(run.memory)].map((byte, i) => (byte === armedImage(region)[i] ? -1 : i))
        .filter((i) => i >= 0);
      const runLabels = readLabels("region-run-1.lbl");
      assert.ok(differing.length <= 4 && differing.every((i) => WINDOW + i > runLabels.get("region_run_dispatch") &&
        WINDOW + i < runLabels.get("region_kit_asm")), `level ${level}: only INSTALL's operands`);
      assert.ok(run.windowFetches > 0, `level ${level}: INSTALL ran`);
      assert.equal(early, 0, `level ${level}: the run executed before L2 was valid`);
      assert.equal(run.memory[label("main", "region_hook_count")], 9, `level ${level}: the hooks installed`);
      assert.equal(siteState(run.memory), "hooked", `level ${level}: every site hooked`);
    } else {
      assert.deepEqual([...windowOf(run.memory)], [...armedImage(region)], `level ${level}: the window`);
      assert.equal(run.windowFetches, 0, `level ${level}: code ran in the window during START GAME`);
      // VS65-166: an empty run installs nothing - every hook site stock.
      assert.equal(run.memory[label("main", "region_hook_count")], 0, `level ${level}: a hook installed`);
      assert.equal(siteState(run.memory), "stock", `level ${level}: a hook site moved`);
    }
    assert.deepEqual(ask(run.memory), { carry: false, a: region }, `level ${level}: the armed run answers`);
    // An unknown function (1, INSTALL, is region 1's since VS65-167).
    assert.equal(ask(run.memory, 7).carry, true, `level ${level}: an unknown function`);
  }
});

// VS65-166 (overlays v2 P2): a run that declares hooks - the test-only probe,
// served under region 1's sectors with the loader told its fold - is asked to
// INSTALL by the loader once L2 is valid, and only then executes; the boss
// entry, GAME OVER and the next START GAME (after a level end, which does not
// restore) put every patched byte back. The shipped runs declare none
// (above: no window fetch at START GAME, tests/region-hooks.test.mjs).
const hookSites = () => {
  const word = (address) => [address & 0xff, address >> 8];
  const main = (name) => label("main", name);
  const look = label("kernel", "region_site_look");
  return [
    [label("director", "region_site_wave_arm"), word(label("director", "_m3_wave_arm")), word(main("region_wave_arm_hook"))],
    [label("director", "region_site_tick"), word(label("director", "_m3_path_tick")), word(main("region_tick_hook"))],
    [look, [0x49, 0x8f, 0xa8], [0x20, ...word(main("region_look_hook"))]],
    [label("kernel", "region_site_score"), word(main("light_add_score")), word(main("region_add_score"))],
  ];
};
const siteState = (memory) => {
  const all = hookSites();
  const now = all.flatMap(([address, stock]) => stock.map((_, i) => memory[address + i]));
  if (now.every((byte, i) => byte === all.flatMap(([, stock]) => stock)[i])) return "stock";
  if (now.every((byte, i) => byte === all.flatMap(([, , hook]) => hook)[i])) return "hooked";
  return "mixed";
};

test("a run with hooks is installed by the loader after L2_INIT; every disarm path puts the bytes back", () => {
  const probe = readBuild("region-run-probe.bin");
  assert.equal(probe[6], 1, "the probe declares hooks");
  const probeFold = guardFold(probe);
  const served = (number) => {
    const offset = number - runs[0].startSector;
    return offset >= 0 && offset < 11
      ? Buffer.from(probe.subarray(offset * SECTOR_BYTES, (offset + 1) * SECTOR_BYTES))
      : Buffer.from(atrSector(number));
  };
  const foldOperand = loaderLabels(1).get("region_run_fold");
  let early = 0;
  const watch = (pc, cpu) => {
    if (pc === LOADER) {
      cpu.memory[foldOperand] = probeFold.lo;
      cpu.memory[foldOperand + 2] = probeFold.hi;
    }
    if (pc >= WINDOW && pc < WINDOW_END && cpu.memory[l2Valid()] !== 1) early += 1;
  };
  const count = () => label("main", "region_hook_count");
  const installed = () => {
    const run = startLevel(2, { sectorOf: served, watch });
    assert.equal(run.end, "start_gameplay");
    assert.equal(early, 0, "the run executed before L2 was valid");
    assert.ok(run.windowFetches > 0, "INSTALL ran");
    assert.equal(run.memory[count()], 9);
    assert.equal(siteState(run.memory), "hooked");
    return run.memory;
  };
  // GAME OVER (enter_frontend_state).
  {
    const memory = installed();
    callWithDrive(memory, label("main", "enter_game_over"));
    assert.equal(siteState(memory), "stock", "GAME OVER");
    assert.equal(memory[count()], 0);
  }
  // The boss entry, before its first read.
  {
    const memory = installed();
    const gate = bossGateMemory();
    for (const address of [label("main", "region_hook_count"), ...hookSites().flatMap(([site, stock]) =>
      stock.map((_, i) => site + i))]) gate[address] = memory[address];
    for (let i = 0; i < 27; i += 1) {
      gate[label("main", "region_hook_sites_lo") + i] = memory[label("main", "region_hook_sites_lo") + i];
    }
    gate.set(windowOf(memory), WINDOW);
    gate[l2Valid()] = 1;
    assert.equal(siteState(gate), "hooked");
    const entered = runBossEntry({
      memory: gate,
      onCommand: (_sector, cpu) => assert.equal(siteState(cpu.memory), "stock", "a boss read with a hook patched"),
    });
    assert.equal(entered.end, "main_loop");
    assert.equal(siteState(entered.memory), "stock", "the boss entry");
  }
  // A level end does not restore; the next START GAME's loader does.
  {
    const memory = installed();
    const drive = new Drive({ trig: fireLate });
    const cpu = cpuOver(drive, memory);
    cpu.sp = 0xf0;
    cpu.pc = label("reader", "sector_reader_level_end");
    assert.equal(runUntil(cpu, { summary: label("summary", "summary_level_end") }), "summary");
    assert.equal(siteState(memory), "hooked", "the level end leaves them to the loader");
    memory[campaign.get("_campaign_next")] = 4;
    memory[LEVEL_BUFFER] = 0;
    const next = startGame(memory);
    assert.equal(next.end, "start_gameplay");
    assert.equal(siteState(memory), "stock", "the next START GAME (an empty run)");
    assert.equal(memory[count()], 0);
    assert.equal(next.windowFetches, 0, "the empty run was not executed");
  }
});

test("the region run costs START GAME eleven sectors and nothing else", () => {
  // MEASURED here in harness frames; the emulator figure is in the report.
  const run = startLevel(2);
  const before = run.drive.readSectors.filter((sector) => sector < 752 || sector > 795).length;
  assert.equal(run.drive.readSectors.length - before, 11);
});

// ---------------------------------------------------------------------------
// The lifetime (lesson L2)
// ---------------------------------------------------------------------------

test("the boss entry disarms the run with L2 before its first read, and nothing enters the window stale", () => {
  const memory = bossGateMemory();
  memory.set(armedImage(1), WINDOW);
  memory[l2Valid()] = 1;
  assert.deepEqual(ask(memory), { carry: false, a: 1 }, "armed at the boss gate");
  // Slot C's code legitimately runs from $1000 in the boss sector, so the
  // check is the veneer's answer at every boss read, not window fetches.
  let commands = 0;
  const entered = runBossEntry({
    memory,
    onCommand: (_sector, cpu) => {
      commands += 1;
      assert.equal(cpu.memory[l2Valid()], 0, "a boss read with L2 still valid");
      assert.equal(ask(cpu.memory).carry, true, "the veneer opened during a boss read");
    },
  });
  assert.equal(entered.end, "main_loop");
  assert.ok(commands > 0);
  assert.notEqual(entered.memory[ARM], ARMED, "the boss charset left the arm byte armed");
  assert.equal(ask(entered.memory).carry, true, "the veneer opens in the boss sector");
});

test("GAME OVER and EXIT disarm the run and bring the menu window back intact", () => {
  const menu = readBuild("menu-overlay.bin");
  assert.ok(menu.length > 1408 && menu.length <= 5120);
  assert.notEqual(menu[ARM - WINDOW], ARMED, "the menu data's byte at the arm address");
  for (const path of ["GAME OVER", "EXIT"]) {
    const start = startLevel(4);
    assert.equal(start.end, "start_gameplay");
    const memory = start.memory;
    memory[label("main", "game_state")] = 6;
    assert.equal(ask(memory).a, 2, `${path}: armed in play`);
    const run = path === "GAME OVER"
      ? callWithDrive(memory, label("main", "enter_game_over"))
      : callWithDrive(memory, label("main", "quit_gameplay_to_menu"),
        { stops: { frontend_loop: label("main", "frontend_loop") } });
    assert.ok(["returned", "frontend_loop"].includes(run.end), `${path}: ${run.end}`);
    assert.equal(memory[l2Valid()], 0, `${path}: L2 still valid`);
    assert.deepEqual([...windowOf(memory)], [...menu.subarray(0, WINDOW_END-WINDOW)], `${path}: the menu window is not the checked menu run`);
    assert.equal(ask(memory).carry, true, `${path}: the veneer opens in the menu`);
    assert.equal(run.windowFetches, 0, `${path}: code ran in the window`);
  }
});

test("the attract demo installs L2 over the menu window; the veneer stays shut", () => {
  const start = startLevel(7);
  const memory = start.memory;
  callWithDrive(memory, label("main", "quit_gameplay_to_menu"),
    { stops: { frontend_loop: label("main", "frontend_loop") } });
  const attract = readLabels("attract.lbl");
  memory.set(readBuild("attract.bin"), manifest.attract.address);
  const run = callWithDrive(memory, attract.get("attract_load_game"));
  assert.equal(run.end, "returned");
  assert.equal(memory[l2Valid()], 1, "the demo's checked L2 install");
  assert.deepEqual([...windowOf(memory)], [...readBuild("menu-overlay.bin").subarray(0, WINDOW_END-WINDOW)], "the demo read a region run");
  assert.ok(!run.drive.readSectors.some((sector) => sector >= 752 && sector <= 795));
  assert.equal(ask(memory).carry, true, "the veneer opens over the menu data");
});

test("the level's end disarms the run with L2 before the summary", () => {
  const start = startLevel(2);
  const memory = start.memory;
  assert.equal(ask(memory).a, 1);
  const drive = new Drive({ trig: fireLate });
  const cpu = cpuOver(drive, memory);
  cpu.sp = 0xf0;
  cpu.pc = label("reader", "sector_reader_level_end");
  assert.equal(runUntil(cpu, { summary: label("summary", "summary_level_end") }), "summary");
  assert.equal(memory[l2Valid()], 0);
  assert.equal(ask(memory).carry, true, "the veneer opens on the summary");
});

// ---------------------------------------------------------------------------
// The failure path
// ---------------------------------------------------------------------------

test("a damaged region run takes the failure screen (WRONG DISK) with L2 invalid; FIRE returns to an intact menu", () => {
  for (const [sector, offset] of [[runs[0].startSector, 2], [runs[0].startSector + 6, 77], [runs[0].startSector + 10, 125]]) {
    const first = startGame(coldMemory());
    const memory = first.memory;
    memory[campaign.get("_campaign_next")] = 3;
    memory[LEVEL_BUFFER] = 0;
    const run = startGame(memory, { sectorOf: flipped(sector, offset) });
    assert.equal(run.end, "failure", `sector ${sector}: the damaged run was accepted`);
    assert.equal(run.cpu.a, SR_BAD_IMAGE, "not the WRONG DISK reason");
    assert.equal(memory[l2Valid()], 0, "L2 valid after a failed region run");
    assert.notEqual(memory[ARM], ARMED);
    assert.equal(ask(memory).carry, true);
    assert.equal(run.windowFetches, 0, "the damaged run executed");
    // The screen waits for FIRE, then quits to the menu, which rereads its run.
    const drive = new Drive({ trig: (frame) => (frame > 30 && frame % 8 < 4 ? 0 : 1) });
    const cpu = cpuOver(drive, memory);
    cpu.sp = 0xff;
    cpu.pc = label("reader", "sector_reader_failure_screen");
    cpu.a = SR_BAD_IMAGE;
    assert.equal(runUntil(cpu, { menu: label("main", "frontend_loop") }, { maxSteps: 150_000_000 }), "menu");
    assert.deepEqual([...windowOf(memory)], [...readBuild("menu-overlay.bin").subarray(0, WINDOW_END-WINDOW)], "the menu after the failure");
  }
});

test("another region's run under this region's sectors is refused by the fold, and by the marker", () => {
  const swapped = (number) => {
    const offset = number - runs[0].startSector;
    return offset >= 0 && offset < 11 ? Buffer.from(atrSector(runs[1].startSector + offset)) : Buffer.from(atrSector(number));
  };
  const byFold = startLevel(1, { sectorOf: swapped });
  assert.equal(byFold.end, "failure");
  assert.equal(byFold.cpu.a, SR_BAD_IMAGE);
  // The marker: the loader told to expect region 2's fold still rejects it.
  const fold = runs[1].fold;
  const foldOperand = loaderLabels(1).get("region_run_fold"); // lda #<FOLD / ldy #>FOLD
  const byMarker = startLevel(1, {
    sectorOf: swapped,
    watch: (pc, cpu) => {
      if (pc !== LOADER) return;
      assert.deepEqual([cpu.memory[foldOperand - 1], cpu.memory[foldOperand + 1]], [0xa9, 0xa0]);
      cpu.memory[foldOperand] = fold.lo;
      cpu.memory[foldOperand + 2] = fold.hi;
    },
  });
  assert.equal(byMarker.end, "failure", "a run naming another region was armed");
  assert.equal(byMarker.cpu.a, SR_BAD_IMAGE);
  assert.notEqual(byMarker.memory[ARM], ARMED);
  assert.equal(byMarker.memory[l2Valid()], 0);
});

test("an absent run plays as before: no read, nothing armed, L2 valid; a stale armed run is disarmed", () => {
  const first = startGame(coldMemory());
  const memory = first.memory;
  memory[campaign.get("_campaign_next")] = 5;
  memory[LEVEL_BUFFER] = 0;
  memory.set(armedImage(1), WINDOW); // left over: a level that ended without a boss
  const length = loaderLabels(2).get("region_run_length");
  const run = startGame(memory, { watch: (pc, cpu) => { if (pc === LOADER) cpu.memory[length] = 0; } });
  assert.equal(run.end, "start_gameplay");
  assert.ok(!run.drive.readSectors.some((sector) => sector >= 752 && sector <= 795), "an absent run was read");
  assert.equal(memory[ARM], 0, "the stale run stayed armed");
  assert.equal(memory[l2Valid()], 1);
  assert.equal(ask(memory).carry, true, "no region behaviour");
  assert.equal(run.windowFetches, 0);
});

test("the build places nothing else in the window that could read as armed", () => {
  assert.notEqual(readBuild("menu-overlay.bin")[ARM - WINDOW], ARMED);
  for (const region of manifest.boss.regions ?? []) {
    const charset = readBuild(`boss-region-${region.region}-charset.bin`);
    assert.notEqual(charset[ARM - WINDOW], ARMED, `boss region ${region.region}'s charset`);
  }
  assert.ok(builtAtr.length > 0 && SECTOR_BYTES === 128);
});
