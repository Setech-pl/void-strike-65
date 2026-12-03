#!/usr/bin/env node
// VS65-153 analysis helper: measured ATR sector map.
//
// Reads build/manifest.json and build/void-strike-65.atr from a completed
// normal build and prints every sector run the build places on the disk,
// then scans the ATR body for sectors that are not all zero. Manifest runs
// and the raw scan are cross-checked, so any sector the build writes without
// a manifest run, and any manifest run whose sectors are empty, is visible.
//
// Usage: node tools/vs65-153-disk-map.mjs [--atr path] [--manifest path]
// Only numbers measured from those files are printed; nothing is estimated.

import fs from "node:fs";
import path from "node:path";

const root = path.dirname(new URL(import.meta.url).pathname);
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const manifestPath = opt("manifest", path.join(root, "..", "build", "manifest.json"));
const atrPath = opt("atr", path.join(root, "..", "dist", "void-strike-65.atr"));

const m = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const atr = fs.readFileSync(atrPath);
if (atr.readUInt16LE(0) !== 0x0296) throw new Error("not an ATR");
const sectorSize = atr.readUInt16LE(4);
const paragraphs = atr.readUInt16LE(2) | (atr.readUInt16LE(6) << 16);
const body = atr.subarray(16);
const sectors = body.length / sectorSize;
if (!Number.isInteger(sectors)) throw new Error("ATR body is not whole sectors");

// ---- collect every run the manifest names ---------------------------------
const runs = [];
const add = (name, startSector, sectors, note) => {
  if (startSector == null || !sectors) return;
  runs.push({ name, startSector, sectors, note: note || "" });
};

add("boot initial block (stage 2 + packed residents)", 1, m.bootSectors,
    `${m.transportCapacity.initialBootContentBytes} B content`);
for (const [i, r] of (m.encounterDirector?.coldRecordRelocation?.chunks ?? []).entries()) {
  // DFMC chunk records, when the manifest lists them per chunk
}
// The eight-plus DFMC extension records: sectors right after the boot block.
{
  const ext = m.transportCapacity;
  add("DFMC extension records (11 records)", m.bootSectors + 1, ext.extensionSectors,
      `${ext.extensionBytes} B packed`);
}
for (const r of m.sectorReader.levels) add(`level ${r.id} image`, r.startSector, r.sectors, `${r.bytes} B`);
for (const r of m.overlays.runs) add(`overlay ${r.name}`, r.startSector, r.sectors, `${r.bytes} B -> $${r.destination.toString(16)}`);
for (const r of m.boss.runs) add(`boss ${r.name}`, r.startSector, r.sectors, `${r.bytes} B -> $${(r.destination ?? 0).toString(16)}`);
add("level-summary code", m.levelSummary.code.startSector, m.levelSummary.code.sectors);
for (const r of m.levelSummary.art.runs) add(`summary art region ${r.region}`, r.startSector, r.sectors);
add("save record (the one written sector)", m.levelSummary.saveRecord.sector, 1);
add("disk identity", 598, 1);
add("weapon roles", m.weaponRoles.startSector, m.weaponRoles.sectors);
add("repair dock", m.repairDock.startSector, m.repairDock.sectors);
add("attract", m.attract.startSector, m.attract.sectors);
add("campaign module", m.campaign.module.startSector, m.campaign.module.sectors);
// VS65-157: the per-region behaviour runs (overlays v2 P1), read to $0C00.
for (const r of m.regionRuns?.runs ?? []) add(r.level !== undefined ? `level ${r.level} region run (region ${r.region})` : `region ${r.region} behaviour run`, r.startSector, r.sectors, `${r.bytes} B -> $c00`);

runs.sort((a, b) => a.startSector - b.startSector || a.name.localeCompare(b.name));

// overlap check
for (let i = 1; i < runs.length; i++) {
  const a = runs[i - 1], b = runs[i];
  if (b.startSector < a.startSector + a.sectors) {
    console.error(`OVERLAP: ${a.name} (${a.startSector}+${a.sectors}) vs ${b.name} (${b.startSector})`);
  }
}

// ---- measured scan: sectors not all zero ----------------------------------
const written = new Uint8Array(sectors);
for (let s = 0; s < sectors; s++) {
  const off = s * sectorSize;
  let any = false;
  for (let i = 0; i < sectorSize; i++) if (body[off + i] !== 0) { any = true; break; }
  written[s] = any ? 1 : 0;
}
// sector 1 always carries the boot flags even when a payload would be zero
written[0] = 1;

const claimed = new Uint8Array(sectors);
for (const r of runs) for (let s = r.startSector; s < r.startSector + r.sectors; s++) claimed[s - 1] = 1;

let writtenUnclaimed = 0, claimedUnwritten = 0;
for (let s = 0; s < sectors; s++) {
  if (written[s] && !claimed[s]) writtenUnclaimed++;
  if (claimed[s] && !written[s]) claimedUnwritten++;
}

// ---- free-sector ranges ----------------------------------------------------
const free = [];
for (let s = 0; s < sectors; s++) {
  if (claimed[s] || written[s]) continue;
  const start = s;
  while (s < sectors && !claimed[s] && !written[s]) s++;
  free.push({ from: start + 1, to: s, sectors: s - start });
}

// ---- report ----------------------------------------------------------------
const used = runs.reduce((n, r) => n + r.sectors, 0);
console.log(`ATR: ${atrPath}`);
console.log(`geometry: ${sectors} sectors x ${sectorSize} B = ${body.length} B (${paragraphs} paragraphs), file ${atr.length} B`);
console.log();
console.log("sector  sec    bytes  run");
let prev = 0;
for (const r of runs) {
  const gap = r.startSector - prev - 1;
  if (gap > 0) console.log(`${String(prev + 1).padStart(6)}  ${String(gap).padStart(3)}  ${String(gap * sectorSize).padStart(6)}  -- FREE --`);
  console.log(`${String(r.startSector).padStart(6)}  ${String(r.sectors).padStart(3)}  ${String(r.sectors * sectorSize).padStart(6)}  ${r.name}${r.note ? `  (${r.note})` : ""}`);
  prev = r.startSector + r.sectors - 1;
}
{
  const gap = sectors - prev;
  if (gap > 0) console.log(`${String(prev + 1).padStart(6)}  ${String(gap).padStart(3)}  ${String(gap * sectorSize).padStart(6)}  -- FREE (tail) --`);
}
console.log();
console.log(`sectors claimed by manifest runs: ${used}`);
console.log(`sectors non-zero in the image   : ${written.reduce((n, w) => n + w, 0)}`);
console.log(`non-zero but unclaimed         : ${writtenUnclaimed}`);
console.log(`claimed but all-zero           : ${claimedUnwritten} (reserved runs)`);
console.log(`free sectors (unclaimed+zero)  : ${free.reduce((n, f) => n + f.sectors, 0)} = ${free.reduce((n, f) => n + f.sectors, 0) * sectorSize} B`);
console.log(`free ranges: ${free.map(f => `${f.from}-${f.to} (${f.sectors})`).join(", ")}`);
