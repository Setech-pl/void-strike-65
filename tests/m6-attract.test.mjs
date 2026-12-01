import assert from "node:assert/strict";
import test from "node:test";
import {
  atrRun, atrSector, bossGateMemory, cpuOver, Drive, label, manifest, readBuild, readLabels, runUntil,
} from "./boss-harness.mjs";

const main = name => label("main", name);
const reader = name => label("reader", name);
const attract = readLabels("attract.lbl");
const menu = readLabels("attract-menu.lbl");
const sectors = (first, count) => Array.from({ length: count }, (_, i) => first + i);
const STATE_OPTIONS = 2;

test("the checked attract image fits the post-menu run and pause backing", () => {
  const { address, bytes, capacityBytes, startSector, sectors, file, menuBytes } = manifest.attract ?? {};
  assert.deepEqual([address, capacityBytes, startSector, sectors], [0x7810, 896, 231, 7]);
  assert.ok(bytes > 0 && bytes <= 888);
  assert.ok(menuBytes > 0 && menuBytes <= 104);
  assert.deepEqual(readBuild(file), atrRun(startSector, sectors));
  assert.ok(readBuild("l2.bin").subarray(1536).every(byte => byte === 0));
});

function fixture({ warm = false, sectorOf } = {}) {
  const memory = bossGateMemory();
  const controls = { key: null, stick: 15, fire: 1, console: 7 };
  const drive = new Drive({ trig: () => controls.fire, sectorOf });
  const cpu = cpuOver(drive, memory);
  const read = cpu.hooks.read;
  cpu.hooks.read = address => {
    if (address === 0xd20f) return controls.key === null ? 0xff : 0xfb;
    if (address === 0xd209) return controls.key ?? 0x21;
    if (address === 0xd300) return controls.stick;
    if (address === 0xd01f) return controls.console;
    return read(address);
  };
  const puts = [];
  const write = cpu.hooks.write;
  cpu.hooks.write = (address, value, cpu) => {
    if (address === 0xd303 && value === 0x3c && drive.commandLine &&
        [0x50, 0x57].includes(drive.frameBytes[1])) {
      puts.push([...drive.frameBytes]);
    }
    return write(address, value, cpu);
  };
  memory.set(readBuild("menu-overlay.bin"), 0x0c00);
  memory[main("game_state")] = main("STATE_MAIN_MENU");
  memory[reader("sr_summary_resident")] = Number(warm);
  memory[main("DIFFICULTY_SETTING")] = 2;
  if (!warm) memory.fill(0, 0x0500, 0x0c00);
  const stops = {
    menu: main("frontend_loop"), play: main("main_loop"),
    normal: 0xa000, failure: reader("sector_reader_failure_screen"),
    pause: main("enter_pause"), save: label("summary", "summary_update_record"),
  };
  const poll = () => {
    cpu.pc = main("frontend_input_poll");
    return runUntil(cpu, stops);
  };
  const launch = () => {
    assert.equal(poll(), "menu"); // after the splash/operator releases SPACE
    assert.deepEqual(drive.readSectors, []);
    controls.key = 0x21;
    return poll();
  };
  const frame = () => {
    cpu.pc = main("attract_begin_frame_call");
    cpu.sp = 0xff;
    return runUntil(cpu, { ...stops, simulate: main("main_loop_option_poll") });
  };
  const pressSpaceAgain = () => {
    Object.assign(controls, { key: null, stick: 15, fire: 1, console: 7 });
    const before = drive.readSectors.length;
    assert.equal(poll(), "menu", "release stays in the menu");
    assert.equal(drive.readSectors.length, before);
    controls.key = 0x21;
    assert.equal(poll(), "play", "a fresh SPACE starts a second demo");
    assert.deepEqual(drive.readSectors.slice(before, before + 7), sectors(231, 7));
  };
  return { memory, cpu, controls, drive, poll, launch, frame, puts, stops, pressSpaceAgain };
}

test("SPACE plays the checked level from cold with the display blanked and no record writes", () => {
  const f = fixture();
  const watchedState = ["DIFFICULTY_SETTING", "score_bcd_lo", "score_bcd_hi", "score_bcd_top", "PLAYER_LIVES",
    "BOOST_STATE", "BOOST_TIMER_LO", "BOOST_TIMER_HI"].map(main);
  watchedState.forEach((address, i) => { f.memory[address] = i + 2; });
  const rank = main("TOP_SCORE_TABLE");
  f.memory[rank] = 0x91;
  assert.equal(f.launch(), "play");
  assert.deepEqual(f.drive.readSectors.slice(0, 7), sectors(231, 7));
  assert.ok(!f.drive.readSectors.includes(manifest.repairDock.startSector), "demo ends in SPACE");
  const dock = manifest.repairDock.descriptorAddress;
  assert.equal(f.memory[dock], readBuild("level-1.bin")[dock - 0xa600], "manual START GAME still sees the checked dock");
  assert.equal(f.memory[reader("sr_summary_resident")], 1);
  assert.equal(f.memory[main("DIFFICULTY_SETTING")], 1);
  const normalRates = readLabels("l2.lbl").get("_l2_normal_rates");
  assert.equal(f.memory[0x86b4], f.memory[normalRates + 1], "NORMAL rate is cached during L2 init");
  assert.deepEqual([...f.memory.slice(0x4016, 0x401a)], [36, 37, 45, 47]);
  assert.equal(f.drive.writes.filter(({ register, value }) => register === 0xd400 && value !== 0).length, 1);

  // Keeping the initial SPACE held is allowed. After release, another SPACE
  // cancels. Check the complete scripted stream independently below.
  assert.equal(f.frame(), "simulate");
  f.controls.key = null;
  assert.equal(f.frame(), "simulate");
  f.controls.key = 0x21;
  assert.equal(f.frame(), "menu");
  assert.equal(f.cpu.sp, 0xff);
  assert.deepEqual(watchedState.map(address => f.memory[address]), [2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(f.memory[rank], 0x91);
  assert.deepEqual(f.puts, []);
  const before = f.drive.readSectors.length;
  for (let frame = 0; frame < 3; frame++) {
    assert.equal(f.poll(), "menu", "held exit SPACE does not relaunch");
    assert.equal(f.drive.readSectors.length, before);
  }
  f.pressSpaceAgain();
});

test("warm demo restores slot A and preserves the resident campaign and records", () => {
  const f = fixture({ warm: true });
  f.memory[reader("sr_slot_a_overlaid")] = 1;
  f.memory[main("read_input") + 2] = 0x04; // lance's temporary stick operand
  const campaign = f.memory.slice(0x5c00, 0x5e00);
  const stable = [main("read_input"), main("attract_begin_frame_call"), main("attract_init_call"),
    main("attract_fire_gate_read"), main("attract_weapon_fire_read"), main("attract_death_call"),
    main("main_loop_option_poll") + 2, label("director", "attract_advance_jump"), reader("attract_sio_tick_first"), reader("attract_sio_tick_poll")];
  const original = stable.map(address => f.memory.slice(address, address + 3));
  original[0][2] = 0xd3;
  assert.equal(f.launch(), "play");
  assert.equal(f.memory[reader("sr_slot_a_overlaid")], 0);
  assert.ok(f.drive.readSectors.includes(manifest.overlays.runs.find(run => run.index === 0).startSector));
  assert.ok(!f.drive.readSectors.includes(manifest.campaign.module.startSector));
  assert.deepEqual(f.memory.slice(0x5c00, 0x5e00), campaign);
  // Holding FIRE through return cannot be treated as a START GAME press.
  f.controls.fire = 0;
  assert.equal(f.frame(), "menu");
  assert.deepEqual(stable.map(address => f.memory.slice(address, address + 3)), original);
  assert.equal(f.poll(), "menu");
  f.controls.fire = 1;
  assert.equal(f.poll(), "menu");
  f.controls.fire = 0;
  assert.equal(f.poll(), "normal");
  assert.deepEqual(f.puts, []);
});

test("key, stick, FIRE and OPTION cancel before simulation or pause and allow a second launch", () => {
  for (const input of [{ key: 0x3f }, { stick: 14 }, { fire: 0 }, { console: 3 }]) {
    const f = fixture({ warm: true });
    assert.equal(f.launch(), "play");
    Object.assign(f.controls, input);
    assert.equal(f.frame(), "menu", JSON.stringify(input));
    assert.deepEqual(f.puts, []);
    assert.equal(f.memory[0x86b3], 0);
    f.pressSpaceAgain();
  }
});

test("an OPTION press after the live sample cannot reach pause or its backup", () => {
  const f = fixture({ warm: true });
  assert.equal(f.launch(), "play");
  assert.equal(f.frame(), "simulate");
  f.controls.console = 3;
  assert.equal(runUntil(f.cpu, { ...f.stops, active: main("main_loop_active") }), "active");
  assert.equal(f.frame(), "menu");
});

test("a released input pulse during checked setup still cancels", () => {
  const f = fixture();
  const start = manifest.campaign.module.startSector;
  f.drive.onCommand = sector => {
    if (sector === start) f.controls.stick = 14;
    if (sector === start + 1) f.controls.stick = 15;
  };
  assert.equal(f.launch(), "menu");
  assert.equal(f.memory[reader("sr_summary_resident")], 1);
  assert.ok(!f.drive.readSectors.includes(manifest.sectorReader.levels[0].startSector));
  assert.deepEqual(f.puts, []);
  f.drive.onCommand = null;
  f.pressSpaceAgain();
});

test("a corrupted or short attract read leaves the resident menu usable and suppresses retries", () => {
  for (const damage of ["corrupt", "short"]) {
    let damagedDisk = true;
    const f = fixture({ sectorOf: sector => {
      if (!damagedDisk || sector !== 237) return atrSector(sector);
      const bytes = Buffer.from(atrSector(sector));
      bytes[123] ^= 1;
      return damage === "corrupt" ? bytes : bytes.subarray(0, 64);
    } });
    assert.equal(f.launch(), "menu");
    assert.equal(f.memory[reader("sr_summary_resident")], 0);
    const menuRun = manifest.overlays.runs.find(run => run.name === "menu-data");
    assert.ok(f.drive.readSectors.every(sector => sector >= 231 && sector <= 237 ||
      sector >= menuRun.startSector && sector < menuRun.startSector + menuRun.sectors));
    assert.deepEqual(f.drive.readSectors.slice(-menuRun.sectors), sectors(menuRun.startSector, menuRun.sectors));
    f.controls.key = null;
    assert.equal(f.poll(), "menu");
    f.controls.key = 0x21;
    assert.equal(f.poll(), "menu");
    assert.equal(f.memory[menu.get("attract_menu_key")] & 0x80, 0x80);
    assert.deepEqual(f.puts, []);

    // Take the normal OPTIONS round trip, with SPACE held across menu entry.
    // Only a new visit and a fresh press should permit a retry.
    damagedDisk = false;
    f.controls.stick = 13;
    assert.equal(f.poll(), "menu");
    f.controls.stick = 15;
    assert.equal(f.poll(), "menu");
    f.controls.fire = 0;
    assert.equal(f.poll(), "menu");
    assert.equal(f.memory[main("game_state")], STATE_OPTIONS);
    f.controls.fire = 1;
    f.memory[main("frontend_selection")] = 3; // OPTIONS Back row
    assert.equal(f.poll(), "menu");
    f.controls.fire = 0;
    assert.equal(f.poll(), "menu");
    assert.equal(f.memory[main("game_state")], main("STATE_MAIN_MENU"));
    f.controls.fire = 1;
    const before = f.drive.readSectors.length;
    assert.equal(f.poll(), "menu", "held SPACE does not bypass a fresh visit's release");
    assert.equal(f.drive.readSectors.length, before);
    f.pressSpaceAgain();
  }
});

test("RLE end, watchdog, death and sector handoff all disarm the overlay", () => {
  for (const exit of ["stream", "watchdog", "death", "handoff"]) {
    const f = fixture({ warm: true });
    assert.equal(f.launch(), "play");
    f.controls.key = null;
    if (exit === "stream") {
      let frames = 0;
      const inputs = new Set();
      while (f.frame() === "simulate" && frames <= 600) {
        frames++;
        inputs.add(f.memory[attract.get("attract_stick")] + f.memory[attract.get("attract_fire")]);
      }
      const stream = readBuild("attract.bin").subarray(
        attract.get("attract_stream") - 0x7810, attract.get("attract_stream_end") - 0x7810);
      assert.equal(frames, stream.filter((_, index) => index % 2 === 0).reduce((sum, n) => sum + n, 0));
      assert.ok(inputs.size >= 5);
    } else if (exit === "watchdog") {
      const deadline = attract.get("attract_deadline");
      f.memory[deadline] = f.memory[deadline + 1] = 0;
      assert.equal(f.frame(), "menu");
    } else {
      f.cpu.pc = exit === "death" ? main("attract_death_call") : label("director", "attract_advance_jump");
      assert.equal(runUntil(f.cpu, f.stops), "menu");
    }
    assert.equal(f.memory[0x86b3], 0, exit);
    assert.deepEqual(f.puts, []);
    f.pressSpaceAgain();
  }
});
