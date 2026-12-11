// VS65-157 (overlays v2 P1, docs/plans/overlays-v2.md §6.1): the per-region
// behaviour run in the menu window $0C00-$117F, driven on the 6502 harness
// against the built ATR.
//
//   * the disk and the links: twelve 11-sector runs, one per level (VS65-174,
//     campaign enemies v2 T2; one per region before) - levels 1-4 from sector
//     752, levels 5-12 from 836 - their header (the level byte), arm byte and
//     window-tail entry, the loader in each region's art run tail with its
//     three levels' table, the guarded veneer in the low Director record;
//   * START GAME on every campaign level reads its own run between L2 and
//     L2_INIT, checks it and arms it; only a run with hooks executes (INSTALL);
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
const runOf = (level) => runs.find((run) => run.level === level);
const runImage = (level) => readBuild(`region-run-l${level}.bin`);
const regionOfLevel = (level) => Math.floor((level - 1) / 3) + 1;
// VS65-185 (owner decision 2026-12-04): no Lockbolt on L1 - it debuts on L2.
const KIT_LEVELS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];   // VS65-250: the Harpoon's (L9, instead of the Shutter), the Rail Jack's (L10), the Sledge's (L12). VS65-236: the Sever's (L8, L11). VS65-230: the Barb Mine's (L7, L10). The Lockbolt's (L2, L3, L7), the Scuttle's (L3, L4, L6: VS65-195), the Spire's (L4, L5, L7: VS65-204), the Shutter's (L5: VS65-212; L9: VS65-213) and the Bracket's (L6: VS65-221, VS65-227; assets/regions/bindings.json)
const SHUTTER_LEVELS = [5];              // VS65-212: its run patches the hit site too (eleven bytes); VS65-250: no longer L9
const LOCK_LEVELS = [9];                 // VS65-250: the Harpoon's run carries its lock cell (16 B)
const SEVER_LEVELS = [8, 11];            // VS65-236: its run patches the hit site, not the shot site (11), and carries its deflect cell
const hookCount = (level) => (SHUTTER_LEVELS.includes(level) ? 13 : SEVER_LEVELS.includes(level) ? 11 : 9);
const runSectors = new Set(runs.flatMap((run) => Array.from({ length: run.sectors }, (_, i) => run.startSector + i)));
const readsARun = (drive) => drive.readSectors.some((sector) => runSectors.has(sector));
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

const armedImage = (level) => {
  const image = Uint8Array.from(runImage(level));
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

test("twelve 11-sector runs, one per level: levels 1-4 from sector 752, 5-12 from 836, each the whole window", () => {
  const { window, sectors, baseSector, highBaseSector } = manifest.regionRuns;
  assert.deepEqual([window.address, window.endExclusive, window.bytes], [WINDOW, WINDOW_END, 1408]);
  assert.equal(sectors, 11);
  assert.equal(baseSector, 752, "after the boss death's reservation, 720-751");
  assert.equal(highBaseSector, 836, "after the menu code's reservation, 796-835");
  assert.deepEqual(runs.map(({ level, region, startSector, sectors: count, bytes }) => [level, region, startSector, count, bytes]),
    Array.from({ length: 12 }, (_, i) => [i + 1, regionOfLevel(i + 1), i < 4 ? 752 + 11 * i : 836 + 11 * (i - 4), 11, 1408]));
  for (const run of runs) {
    const image = runImage(run.level);
    const onDisk = Buffer.concat(sectorsOf(run).map((sector) => Buffer.from(atrSector(sector))));
    assert.deepEqual(onDisk, image, `level ${run.level}'s run on the disk is its link`);
    // Format 3 (VS65-174): byte 3 is the level; the look count and the hooks
    // byte (both 0 in an empty run), then the look table before the
    // dispatcher at $0C08. Levels 2-3 ship the Lockbolt - one look, hooks;
    // VS65-195: the Scuttle adds L3's second look and is L4's and L6's one.
    // VS65-204: the Spire adds L4's second look; L5 and L7 carry it and the
    // Lockbolt; VS65-208: L5 the Spire alone. VS65-212: the Shutter joins L5
    // (after the Spire). VS65-213: and L6 (after the Scuttle); L9's only look.
    // VS65-221: the Bracket replaces it on L6 (VS65-227: L8's run is empty again).
    // VS65-236: the Sever alone on L8 and L11.
    const kit = KIT_LEVELS.includes(run.level);
    const looks = { 2: 1, 8: 1, 9: 1, 10: 2, 11: 1, 12: 1, 7: 3 }[run.level] ?? 2; // VS65-230: L7 + the Barb Mine; VS65-250: L9 the Harpoon, L10 + the Rail Jack, L12 the Sledge
    assert.deepEqual([...image.subarray(0, 8)], [0x52, 0x47, 3, run.level, 0, ...(kit ? [looks, 1] : [0, 0]), 0],
      kit ? `RG, format 3, the level, unarmed, ${looks} look(s), hooks` : "RG, format 3, the level, unarmed, no looks, no hooks");
    assert.equal(run.content !== null, kit, `level ${run.level}: kit content`);
    // The dispatcher follows the look table (16 B a look) and, VS65-212 (kit
    // trim), the telegraph tables indexed from it: the armed, pulse and hit
    // cells, 16 B each a look (every shipped type has both frames).
    // VS65-216: and in the Shutter's runs its block cell (16 B). VS65-236: the
    // Sever's runs carry its deflect cell there (16 B).
    const block = SHUTTER_LEVELS.includes(run.level) ? 16 : LOCK_LEVELS.includes(run.level) ? 48 : SEVER_LEVELS.includes(run.level) ? 32 : 0; // VS65-239: + the armed deflect; VS65-250: the lock cell; VS65-251: + the rest and lock hit cells
    assert.deepEqual([...image.subarray(DISPATCH - WINDOW)], [0x4c, 0x08 + 16 * image[5] * (kit ? 4 : 1) + block, 0x0c],
      "the tail's JMP to the dispatcher");
    assert.deepEqual(guardFold(image), run.fold);
  }
  // Nothing else on the disk: the sectors around the runs are free.
  for (const sector of [751, 819, 835, 924]) assert.ok(atrSector(sector).every((byte) => byte === 0), `sector ${sector}`);
  assert.equal(atrSector(796).some((byte) => byte !== 0), true, "the menu data at 796");
});

test("the loader rides in each region's checked art run tail and names its three levels' runs", () => {
  assert.equal(manifest.regionRuns.loader.address, LOADER);
  for (let region = 1; region <= 4; region += 1) {
    const art = manifest.levelSummary.art.runs[region - 1];
    assert.equal(art.region, region);
    const data = Buffer.concat(sectorsOf(art).map((sector) => Buffer.from(atrSector(sector))));
    const labels = loaderLabels(region);
    assert.equal(labels.get("summary_region_load"), LOADER);
    const at = (address) => data[address - 0x7810];
    const tail = data.subarray(LOADER - 0x7810);
    assert.deepEqual([...tail.subarray(0, 5)], [0xa9, 0x00, 0x8d, 0x04, 0x0c], "lda #0 / sta ARM first");
    assert.equal(at(labels.get("region_run_length")), 11, "the runs' length");
    const loader = manifest.regionRuns.loader.runs[region - 1];
    assert.ok(loader.bytes <= 152);
    assert.deepEqual(loader.levels, [1, 2, 3].map((row) => (region - 1) * 3 + row));
    for (let row = 0; row < 3; row += 1) {
      const run = runOf((region - 1) * 3 + row + 1);
      assert.equal(at(labels.get("region_start_lo") + row) | (at(labels.get("region_start_hi") + row) << 8),
        run.startSector, `region ${region} row ${row}: level ${run.level}'s first sector`);
      assert.deepEqual({ lo: at(labels.get("region_fold_lo") + row), hi: at(labels.get("region_fold_hi") + row) },
        run.fold, `region ${region} row ${row}: level ${run.level}'s fold`);
    }
    // The summary checks the art run, tail included, against its region's sum.
    const sums = manifest.diskGuard.summaryArtSums[region - 1];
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

test("START GAME on every level reads its own run between L2 and L2_INIT and arms it", () => {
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
    const own = sectorsOf(runOf(level));
    const at = read.indexOf(own[0]);
    assert.ok(at > 0, `level ${level} read no region run`);
    assert.deepEqual(read.slice(at - l2.length, at), l2, `level ${level}: L2 just before`);
    assert.deepEqual(read.slice(at, at + own.length), own, `level ${level}: its own run whole`);
    assert.deepEqual(read.slice(at + own.length, at + own.length + content.length), content,
      `level ${level}: the content module just after`);
    for (const other of runs.filter((entry) => entry.level !== level)) {
      assert.ok(!read.includes(other.startSector), `level ${level} read level ${other.level}'s run`);
    }
    assert.equal(run.memory[l2Valid()], 1, `level ${level}: L2 valid`);
    if (KIT_LEVELS.includes(level)) {
      // VS65-167 (P3): levels 1-3's runs ship the Lockbolt (VS65-169: as data
      // for the phase kit), so the loader asks it to INSTALL once L2 is valid -
      // and only then does it execute. The install rewrites its own two
      // operands; nothing else in the window moves.
      const differing = [...windowOf(run.memory)].map((byte, i) => (byte === armedImage(level)[i] ? -1 : i))
        .filter((i) => i >= 0);
      const runLabels = readLabels(`region-run-l${level}.lbl`);
      assert.ok(differing.length <= 4 && differing.every((i) => WINDOW + i > runLabels.get("region_run_dispatch") &&
        WINDOW + i < runLabels.get("region_kit_asm")), `level ${level}: only INSTALL's operands`);
      assert.ok(run.windowFetches > 0, `level ${level}: INSTALL ran`);
      assert.equal(early, 0, `level ${level}: the run executed before L2 was valid`);
      // VS65-216: the Shutter's runs patch the shot site too (13). VS65-236:
      // the Sever's the hit site alone (11).
      assert.equal(run.memory[label("main", "region_hook_count")], hookCount(level),
        `level ${level}: the hooks installed`);
      assert.equal(siteState(run.memory), "hooked", `level ${level}: every site hooked`);
    } else {
      assert.deepEqual([...windowOf(run.memory)], [...armedImage(level)], `level ${level}: the window`);
      assert.equal(run.windowFetches, 0, `level ${level}: code ran in the window during START GAME`);
      // VS65-166: an empty run installs nothing - every hook site stock.
      assert.equal(run.memory[label("main", "region_hook_count")], 0, `level ${level}: a hook installed`);
      assert.equal(siteState(run.memory), "stock", `level ${level}: a hook site moved`);
    }
    assert.deepEqual(ask(run.memory), { carry: false, a: level }, `level ${level}: the armed run answers its level`);
    // An unknown function (1, INSTALL, is the kit runs' since VS65-167).
    assert.equal(ask(run.memory, 7).carry, true, `level ${level}: an unknown function`);
  }
});

test("one session: a cold START GAME, then every level in campaign order through the continue path", () => {
  // VS65-174: each START GAME reads only its own level's run, arms it, and
  // leaves the hooks as that run wants them - the Lockbolt's on levels 1-3,
  // the Scuttle's on levels 3, 4 and 6 (VS65-195) and the Spire's on levels
  // 4, 5 and 7 (VS65-204, with the Lockbolt on 5 and 7), none on the others
  // (the loader's undo replay clears the previous level's).
  let memory = coldMemory();
  for (let level = 1; level <= 12; level += 1) {
    if (level > 1) {
      memory[campaign.get("_campaign_next")] = level;
      memory[LEVEL_BUFFER] = 0;
    }
    const run = startGame(memory);
    assert.equal(run.end, "start_gameplay", `level ${level}`);
    memory = run.memory;
    assert.equal(memory[LEVEL_BUFFER + 3], level, `level ${level}'s image`);
    const own = run.drive.readSectors.filter((sector) => runSectors.has(sector));
    assert.deepEqual(own, sectorsOf(runOf(level)), `level ${level}: its own run, whole, once`);
    assert.equal(memory[ARM], ARMED, `level ${level}: armed`);
    assert.deepEqual(ask(memory), { carry: false, a: level }, `level ${level}: the run answers its level`);
    const kit = KIT_LEVELS.includes(level);
    assert.equal(memory[label("main", "region_hook_count")], kit ? hookCount(level) : 0,
      `level ${level}: hooks`);
    assert.equal(siteState(memory), kit ? "hooked" : "stock", `level ${level}: sites`);
  }
});

// VS65-166 (overlays v2 P2): a run that declares hooks - the test-only probe
// (level 1's header), served under level 1's sectors with the loader told its
// fold - is asked to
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
  assert.equal(probe[3], 1, "the probe is level 1's");
  const served = (number) => {
    const offset = number - runOf(1).startSector;
    return offset >= 0 && offset < 11
      ? Buffer.from(probe.subarray(offset * SECTOR_BYTES, (offset + 1) * SECTOR_BYTES))
      : Buffer.from(atrSector(number));
  };
  const loader = loaderLabels(1);
  let early = 0;
  const watch = (pc, cpu) => {
    if (pc === LOADER) {
      cpu.memory[loader.get("region_fold_lo")] = probeFold.lo;   // row 0: level 1
      cpu.memory[loader.get("region_fold_hi")] = probeFold.hi;
    }
    if (pc >= WINDOW && pc < WINDOW_END && cpu.memory[l2Valid()] !== 1) early += 1;
  };
  const count = () => label("main", "region_hook_count");
  const installed = () => {
    const run = startLevel(1, { sectorOf: served, watch });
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
    for (let i = 0; i < label("main", "region_hooks_restore") - label("main", "region_hook_sites_lo"); i += 1) {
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
    memory[campaign.get("_campaign_next")] = 1; // VS65-250: 12's binds the Sledge - L1's is the only empty run. VS65-195: level 4's run binds the Scuttle; VS65-204: 5's the Spire; VS65-221: 8's the Bracket, 10's is empty; VS65-230: 10's binds the Barb Mine, 11's is empty; VS65-236: 11's binds the Sever, 12's is empty
    memory[LEVEL_BUFFER] = 0;
    const next = startGame(memory);
    assert.equal(next.end, "start_gameplay");
    assert.equal(siteState(memory), "stock", "the next START GAME (an empty run)");
    assert.equal(memory[count()], 0);
    assert.equal(next.windowFetches, 0, "the empty run was not executed");
  }
});

test("the level's run costs START GAME eleven sectors and nothing else, on every level", () => {
  // MEASURED here in harness frames; the emulator figure is in the report.
  for (const level of [2, 5, 12]) {
    const run = startLevel(level);
    const own = run.drive.readSectors.filter((sector) => runSectors.has(sector));
    assert.deepEqual(own, sectorsOf(runOf(level)), `level ${level}`);
  }
});

test("a level id the art run does not name reads no run and plays as with the run absent", () => {
  // A debug image's id outside its region's three (here 13 under region 4's
  // loader): no read, nothing armed, L2_INIT as usual.
  const first = startGame(coldMemory());
  const memory = first.memory;
  memory[campaign.get("_campaign_next")] = 12;
  memory[LEVEL_BUFFER] = 0;
  const run = startGame(memory, {
    watch: (pc, cpu) => {
      if (pc === LOADER) cpu.memory[LEVEL_BUFFER + 3] = 13;
      if (pc === 0x1900) cpu.memory[LEVEL_BUFFER + 3] = 12;   // L2_INIT sees the real id
    },
  });
  assert.equal(run.end, "start_gameplay");
  assert.ok(!readsARun(run.drive), "a run was read");
  assert.equal(memory[ARM], 0);
  assert.equal(memory[l2Valid()], 1);
  assert.equal(ask(memory).carry, true, "no region behaviour");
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
    assert.equal(ask(memory).a, 4, `${path}: armed in play`);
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
  assert.ok(!readsARun(run.drive));
  assert.equal(ask(memory).carry, true, "the veneer opens over the menu data");
});

test("the level's end disarms the run with L2 before the summary", () => {
  const start = startLevel(2);
  const memory = start.memory;
  assert.equal(ask(memory).a, 2);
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
  const own = runOf(3).startSector;
  for (const [sector, offset] of [[own, 2], [own + 6, 77], [own + 10, 125], [own, 3]]) {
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

test("another level's run under this level's sectors is refused by the fold, and by the marker", () => {
  // Level 2's run (the same kit and type as level 1's, another binding) and
  // level 12's (an empty run; VS65-195: level 4's binds the Scuttle; VS65-204:
  // level 5's the Spire; VS65-236: level 8's the Sever) under level 1's sectors.
  for (const other of [2, 12]) {
    const swapped = (number) => {
      const offset = number - runOf(1).startSector;
      return offset >= 0 && offset < 11 ? Buffer.from(atrSector(runOf(other).startSector + offset))
        : Buffer.from(atrSector(number));
    };
    const byFold = startLevel(1, { sectorOf: swapped });
    assert.equal(byFold.end, "failure", `level ${other}'s run by the fold`);
    assert.equal(byFold.cpu.a, SR_BAD_IMAGE);
    // The marker: the loader told to expect the other run's fold still rejects
    // it - its header names another level.
    const fold = runOf(other).fold;
    const loader = loaderLabels(1);
    const byMarker = startLevel(1, {
      sectorOf: swapped,
      watch: (pc, cpu) => {
        if (pc !== LOADER) return;
        assert.deepEqual([cpu.memory[loader.get("region_fold_lo")], cpu.memory[loader.get("region_fold_hi")]],
          [runOf(1).fold.lo, runOf(1).fold.hi], "row 0 holds level 1's fold");
        cpu.memory[loader.get("region_fold_lo")] = fold.lo;
        cpu.memory[loader.get("region_fold_hi")] = fold.hi;
      },
    });
    assert.equal(byMarker.end, "failure", `a run naming level ${other} was armed`);
    assert.equal(byMarker.cpu.a, SR_BAD_IMAGE);
    assert.notEqual(byMarker.memory[ARM], ARMED);
    assert.equal(byMarker.memory[l2Valid()], 0);
  }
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
  assert.ok(!readsARun(run.drive), "an absent run was read");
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
