import assert from "node:assert/strict";
import test from "node:test";
import { manifest, readBuild } from "./boss-harness.mjs";

test("the checked attract image fits the post-menu run and pause backing", () => {
  const { address, bytes, capacityBytes, startSector, sectors, file } = manifest.attract ?? {};
  assert.deepEqual([address, capacityBytes, startSector, sectors], [0x7810, 896, 231, 7]);
  assert.ok(bytes > 0 && bytes <= 888);
  assert.equal(readBuild(file).length, capacityBytes);
});
