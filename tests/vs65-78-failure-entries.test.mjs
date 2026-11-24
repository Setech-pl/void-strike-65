// Run the assembled F1 entry points against the existing 6502/SIO drive model.
// The native companion checks the same blanking and the rendered text.
import assert from "node:assert/strict";
import test from "node:test";
import { bossGateMemory, cpuOver, Drive, label, reg, runBossEntry, runUntil } from "./boss-harness.mjs";

const main = (name) => label("main", name);
const reader = (name) => label("reader", name);
const boss = (name) => label("boss", name);
const fail = reader("sector_reader_failure_screen");
const beforeDisplay = reader("sector_reader_publish_screen");
const waitForFire = reader("sector_reader_wait_for_fire");
const dma = 0xd400, gractl = 0xd01d, nmien = 0xd40e, grafp0 = 0xd00d;

class SilentDrive extends Drive {
  write(address, value) {
    const result = super.write(address, value);
    if (address === reg.PBCTL && value === 0x3c) this.rxQueue = [];
    return result;
  }
}

function assertFailureScreen(cpu, memory) {
  assert.equal(runUntil(cpu, { failure: fail }), "failure");
  const status = cpu.a;
  // Stand in for an inherited live PMG latch, independent of when the read
  // was attempted. F1 itself must blank it before writing the text display.
  for (const address of [dma, gractl, nmien, grafp0]) memory[address] = 0xff;
  memory.fill(0xff, 0x3b00, 0x4000);
  runUntil(cpu, { beforeDisplay });
  assert.deepEqual([dma, gractl, nmien, grafp0].map((address) => memory[address]), [0, 0, 0, 0]);
  assert.ok(memory.subarray(0x3b00, 0x4000).every((byte) => byte === 0));
  runUntil(cpu, { waitForFire });
  assert.deepEqual([dma, gractl, nmien, grafp0].map((address) => memory[address]), [0x22, 0, 0, 0]);
  return status;
}

test("F1 START GAME with a silent drive blanks the graphics and leaves the failure text visible", () => {
  const memory = bossGateMemory();
  memory[reader("sr_summary_resident")] = 0;
  const cpu = cpuOver(new SilentDrive({}), memory);
  cpu.pc = 0xa000;
  cpu.sp = 0xf0;
  assert.equal(assertFailureScreen(cpu, memory), 1);
});

function failFrontendReload() {
  const memory = bossGateMemory();
  const cpu = cpuOver(new SilentDrive({}), memory);
  cpu.pc = main("enter_frontend_state");
  cpu.a = 1;
  cpu.sp = 0xf0;
  return assertFailureScreen(cpu, memory);
}

test("F1 frontend menu reload blanks graphics on a silent drive", failFrontendReload);

test("F1 frontend menu reload preserves the silent drive status",
  { todo: "VS65-78: the stack discard clobbers A on the way to the failure screen" }, () => {
    assert.equal(failFrontendReload(), 1);
  });

test("F1 boss wrong-disk guard blanks graphics without waiting for a drive", () => {
  const { cpu, memory, end } = runBossEntry();
  assert.equal(end, "main_loop");
  memory[boss("boss_runs") + 2] = 0;
  cpu.y = 0;
  cpu.pc = boss("boss_read_run");
  assert.equal(assertFailureScreen(cpu, memory), 4);
});
