// VS65-167 (overlays v2 P3): a region run's authored content - today region
// 1's Lockbolt (assets/regions/region-1.json) - compiled for the run's link:
// the C handler's header (bindings and tuning, src/c/region-lockbolt.c) and
// the run's look table (src/hybrid/region-run.s REGION_RUN_LOOKS).
//
// A binding names a wave by level, sector and wave (1-based, as authored) and
// is resolved here against the compiled level the build puts on the disk: the
// Director's wave index is the level-wide WaveDef index. The wave must be a
// free Light wave of a space sector (never capital or boss), with at least
// the run's member count. The level image itself is not changed - with the
// run absent the wave flies as authored (owner rule for P3).
import fs from "node:fs";
import path from "node:path";

import { LIGHT_LOOK_PIXEL } from "./level-compiler.mjs";

// The record and look key a region Light carries (src/hybrid/region-run-abi.inc).
export const REGION_LIGHT_RECORD = 0;
export const REGION_LOOK_KEY = 0xc0;
// The Light kernel's column bounds (src/c/lifecycle.c LIGHT_X_FIRST/LAST) and
// the first drawn line (ENTITY_GAMEPLAY_TOP).
const LIGHT_X_FIRST = 48;
const LIGHT_X_LAST = 200;
const DRAWN_TOP = 24;
const SECTOR_KIND_SPACE = 0;
const DIFFICULTIES = ["easy", "medium", "hard"];
// The telegraph rewrites this many glyph rows (src/hybrid/region-lockbolt.s).
export const TIP_ROWS = 3;

function fail(file, message) {
  throw new Error(`${file}: ${message}`);
}

function integer(file, name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    fail(file, `${name} is ${JSON.stringify(value)}; it must be an integer ${min}-${max}`);
  }
  return value;
}

function lookRow(file, where, text) {
  if (typeof text !== "string" || !/^[.WSR]{8}$/.test(text)) {
    fail(file, `${where} is ${JSON.stringify(text)}; a row is eight pixels . W S R`);
  }
  return [0, 1].map((half) => [...text.slice(half * 4, half * 4 + 4)]
    .reduce((byte, pixel) => (byte << 2) | LIGHT_LOOK_PIXEL[pixel], 0));
}

export function loadRegionContent(rootDirectory, region) {
  const file = path.join(rootDirectory, "assets", "regions", `region-${region}.json`);
  if (!fs.existsSync(file)) return null;
  return { file, source: JSON.parse(fs.readFileSync(file, "utf8")) };
}

// compiledLevels: level id -> compileLevel output, as the build links them.
// strict: a binding that does not resolve fails the build (every campaign
// build); a debug build whose level is another source drops it instead.
export function compileRegionContent({ file, source }, region, compiledLevels, { strict = true } = {}) {
  const name = path.basename(file);
  if (source.region !== region) fail(name, `region is ${source.region}; the file is region ${region}'s`);
  if (source.enemy !== "lockbolt") fail(name, `enemy is ${JSON.stringify(source.enemy)}; only "lockbolt" is built`);
  const rows = source.look?.rows;
  if (!Array.isArray(rows) || rows.length !== 8) fail(name, "look.rows must be eight rows");
  const look = Buffer.alloc(16);
  rows.forEach((text, row) => {
    const [left, right] = lookRow(name, `look row ${row}`, text);
    look[row] = left;
    look[8 + row] = right;
  });
  // The telegraph: TIP_ROWS rows from armed.fromRow, as armed and as the look
  // has them (the ASM half writes one or the other, both glyphs).
  const armedSource = source.look.armed;
  const fromRow = integer(name, "look.armed.fromRow", armedSource?.fromRow, 0, 8 - TIP_ROWS);
  if (!Array.isArray(armedSource.rows) || armedSource.rows.length !== TIP_ROWS) {
    fail(name, `look.armed.rows must be ${TIP_ROWS} rows`);
  }
  const armedRows = armedSource.rows.map((text, i) => lookRow(name, `look.armed.rows[${i}]`, text));
  const armedBytes = [...armedRows.map(([left]) => left), ...armedRows.map(([, right]) => right)];
  const baseBytes = [...armedRows.map((_, i) => look[fromRow + i]), ...armedRows.map((_, i) => look[8 + fromRow + i])];
  if (armedBytes.every((byte, i) => byte === baseBytes[i])) fail(name, "look.armed changes nothing");
  const hp = integer(name, "hp", source.hp, 1, 15);
  const score = integer(name, "score", source.score, 1, 99);
  const count = integer(name, "count", source.count, 1, 4);
  const spacing = integer(name, "spacing", source.spacing, 1, 255);
  const entryOffset = integer(name, "entryOffset", source.entryOffset, 0, 64);
  const brakeY = integer(name, "brakeY", source.brakeY, 0, 200);
  const holdY = integer(name, "holdY", source.holdY, brakeY, 200);
  if (holdY < DRAWN_TOP || (holdY - DRAWN_TOP) % 8 !== 0) {
    fail(name, `holdY is ${holdY}; it must be a whole ring row (24 + 8n), so the hold draws from the pair`);
  }
  if (entryOffset % 4 !== 0) fail(name, "entryOffset must be whole 4-HPOS cells");
  const warn = DIFFICULTIES.map((difficulty) =>
    integer(name, `warnFrames.${difficulty}`, source.warnFrames?.[difficulty], 9, 120));
  const fireWait = integer(name, "fireWait", source.fireWait, 1, 64);
  const recoil = integer(name, "recoil", source.recoil, 1, 64);
  // The longest life: the entry (the slower of the climb-down and the slide
  // to the lane, one cell every 4th frame), the warning, the token wait, the
  // recoil and the exit climb (2 lines a frame from the hold to the top).
  const enterFrames = Math.max(Math.ceil(brakeY / 3) + (holdY - Math.ceil(brakeY / 3) * 3),
    (entryOffset / 4) * 4) + 1;
  const life = 1 + enterFrames + Math.max(...warn) + fireWait + recoil + Math.ceil((holdY - DRAWN_TOP) / 2) + 1;
  if (spacing <= life) {
    fail(name, `spacing ${spacing} must exceed the longest life, ${life} frames: at most one is live`);
  }
  const bindings = [];
  for (const [index, binding] of (source.bindings ?? []).entries()) {
    const where = `bindings[${index}]`;
    const level = integer(name, `${where}.level`, binding.level, 1, 12);
    const sector = integer(name, `${where}.sector`, binding.sector, 1, 16);
    const wave = integer(name, `${where}.wave`, binding.wave, 1, 20);
    const lanes = binding.lanes;
    if (!Array.isArray(lanes) || lanes.length !== 2) fail(name, `${where}.lanes must be two columns`);
    lanes.forEach((lane, side) => {
      integer(name, `${where}.lanes[${side}]`, lane, LIGHT_X_FIRST, LIGHT_X_LAST);
      if (lane % 4 !== 0) fail(name, `${where}.lanes[${side}] must be 4-aligned`);
      const start = side === 0 ? lane - entryOffset : lane + entryOffset;
      if (start < LIGHT_X_FIRST || start > LIGHT_X_LAST) {
        fail(name, `${where}.lanes[${side}]: the entry column ${start} is off the playfield`);
      }
    });
    const compiled = compiledLevels.get(level);
    const sectorWaves = compiled?.waves.map((w, i) => ({ ...w, index: i })).filter((w) => w.sector === sector);
    const target = sectorWaves?.[wave - 1];
    const sectorInfo = compiled?.sectors[sector - 1];
    const problem =
      compiled === undefined ? `level ${level} is not in this build` :
      target === undefined ? `level ${level} sector ${sector} has no wave ${wave}` :
      sectorInfo.kind !== SECTOR_KIND_SPACE ? `level ${level} sector ${sector} is not a space sector` :
      target.class !== "light" ? `level ${level} sector ${sector} wave ${wave} is not a Light wave` :
      target.escort !== null ? `level ${level} sector ${sector} wave ${wave} has members` :
      target.count < count ? `level ${level} sector ${sector} wave ${wave} has ${target.count} member(s), fewer than ${count}` :
      target.archetype !== binding.replaces?.archetype || (target.path ?? null) !== (binding.replaces?.path ?? null)
        ? `level ${level} sector ${sector} wave ${wave} is ${target.archetype} on ${target.path ?? "no path"}, ` +
          `not the ${binding.replaces?.archetype} on ${binding.replaces?.path ?? "no path"} it replaces` :
      null;
    if (problem !== null) {
      if (strict && compiled !== undefined) fail(name, `${where}: ${problem}`);
      continue;
    }
    bindings.push({ level, sector, wave, index: target.index, lanes: [...lanes],
      replaces: { archetype: target.archetype, count: target.count, path: target.path ?? null, row: target.row } });
  }
  const lanesFlat = bindings.flatMap((binding) => binding.lanes);
  // An empty binding list still links: the search loop sees a level 0 that no
  // level image carries.
  const levels = bindings.length === 0 ? [0] : bindings.map((binding) => binding.level);
  const waves = bindings.length === 0 ? [0xff] : bindings.map((binding) => binding.index);
  const header = [
    "/* Generated by scripts/region-content.mjs from " + `assets/regions/${path.basename(file)} - do not edit. */`,
    `#define LOCKBOLT_BINDINGS ${levels.length}u`,
    `#define LOCKBOLT_BINDING_LEVELS ${levels.map((v) => `${v}u`).join(",")}`,
    `#define LOCKBOLT_BINDING_WAVES ${waves.map((v) => `${v}u`).join(",")}`,
    `#define LOCKBOLT_BINDING_LANES ${(lanesFlat.length === 0 ? [LIGHT_X_FIRST, LIGHT_X_FIRST] : lanesFlat).map((v) => `${v}u`).join(",")}`,
    `#define LOCKBOLT_WARN_FRAMES ${warn.map((v) => `${v}u`).join(",")}`,
    `#define LOCKBOLT_RECORD ${REGION_LIGHT_RECORD}u`,
    `#define LOCKBOLT_LOOK_KEY 0x${(REGION_LOOK_KEY | 0).toString(16).toUpperCase()}u`,
    `#define LOCKBOLT_SPACING ${spacing}u`,
    `#define LOCKBOLT_COUNT ${count}u`,
    `#define LOCKBOLT_HP ${hp}u`,
    `#define LOCKBOLT_SCORE 0x${String(score).padStart(2, "0")}u`,
    `#define LOCKBOLT_ENTRY_OFFSET ${entryOffset}u`,
    `#define LOCKBOLT_BRAKE_Y ${brakeY}u`,
    `#define LOCKBOLT_HOLD_Y ${holdY}u`,
    `#define LOCKBOLT_FIRE_WAIT ${fireWait}u`,
    `#define LOCKBOLT_RECOIL ${recoil}u`,
    `#define LOCKBOLT_X_FIRST ${LIGHT_X_FIRST}u`,
    `#define LOCKBOLT_X_LAST ${LIGHT_X_LAST}u`,
    "",
  ].join("\n");
  const hex = (bytes) => bytes.map((byte) => `$${byte.toString(16).toUpperCase().padStart(2, "0")}`).join(", ");
  const looks = [
    `; Generated by scripts/region-content.mjs from assets/regions/${path.basename(file)} - do not edit.`,
    "; Look 0, the Lockbolt: the left glyph's eight rows, then the right glyph's.",
    `        .byte ${hex([...look.subarray(0, 8)])}`,
    `        .byte ${hex([...look.subarray(8, 16)])}`,
    "; The telegraph (src/hybrid/region-lockbolt.s): rows LOCKBOLT_TIP_ROW.. of the",
    "; left glyph, then the right one's - armed, then as the look has them.",
    `LOCKBOLT_TIP_ROW = ${fromRow}`,
    ...[...armedBytes, ...baseBytes].map((byte, i) => `LOCKBOLT_TIP_${i} = $${byte.toString(16).toUpperCase().padStart(2, "0")}`),
    "",
  ].join("\n");
  return {
    header: Buffer.from(header), looks: Buffer.from(looks),
    summary: { enemy: source.enemy, hp, score, count, spacing, warnFrames: Object.fromEntries(DIFFICULTIES.map((d, i) => [d, warn[i]])),
      holdY, brakeY, entryOffset, fireWait, recoil, longestLifeFrames: life, look: [...look], armed: { fromRow, rows: TIP_ROWS, armed: armedBytes, base: baseBytes }, bindings },
  };
}
