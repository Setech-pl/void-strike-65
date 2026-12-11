// VS65-169 (campaign enemies v2 T1): a region run's authored content, compiled
// for the region phase kit (src/c/region-kit.c, src/hybrid/region-kit.s).
// VS65-174 (T2): one run per level. The types are a shared library
// (assets/regions/types/<name>.json, one type a file) and the bindings one
// list (assets/regions/bindings.json); a level's run carries the types its
// bindings name, in order of first binding (look key $C0 | n), and those
// bindings - so a type comes back on any later level at the cost of its data
// in that level's run.
// VS65-167 built region 1's Lockbolt as a hand-written handler; the kit flies
// it - and every later region type - from data:
//
//   * types: a look (16 B) with its telegraph rows, HP, kill score, the wave's
//     member count and spacing, the entry offset and a phase script;
//   * phases: dy, lateral cadence and target, telegraph, how the phase ends,
//     its argument and the next phase (the encoding is region-kit.c's);
//     VS65-202 (T4): `"shield": true` - the phase absorbs player shots;
//   * VS65-202 (T4): a type's `"spreadCap": true` - a Spread hit on a member
//     at full HP deals one point (the first-Spread-hit resistance);
//   * VS65-216: a shielding type's `look.block` - the frame a blocked shot
//     shows on the shut box (tip state 4) instead of the common hit streak;
//     VS65-235: a capped type's (`spreadCap`) `look.block` is its deflect
//     frame - what a Spread hit the plate caps shows instead of the streak
//     (KIT_HAS_DEFLECT; the Sever's); VS65-239: its `look.armed.deflect`, a
//     span over the armed cell, is the deflect while the warning shows (tip
//     state 5: the warning's shape with the plate's flash and sparks);
//   * VS65-239: a type that telegraphs while it sinks (a blink or steady
//     phase with dy != 0, the Sever's) gets KIT_HAS_SINK: every telegraph
//     write also refreshes its pair's quad (src/hybrid/region-kit.s), so a
//     member 4 lines into a row draws the telegraph, not the installed look;
//   * VS65-218 (T8): `"lateral": { "to": "stop" }` - the player-relative stop
//     (the Bracket's KIT_HAS_STOP): beside the player's column as sampled at
//     the member's admission (VS65-224: the type's `"stop": { "left": L,
//     "right": R }`, HPOS in whole cells, default 16 / 16), on its flank's
//     side, or with
//     `"opposite": true` on the other side (VS65-221: at a 2- or 4-frame
//     cadence `on` must then be odd); a stop off the playfield skips the
//     phase and the two after it;
//   * VS65-242: a type's `"entryRow": R` - the row its members are admitted
//     on (a whole ring row, 24 + 8n) instead of above the playfield (the
//     Sledge's KIT_HAS_ENTRY_ROW);
//   * VS65-250 (owner decision 2026-12-10 #1, the Harpoon's H-2): a phase's
//     `"telegraph": "lock"` shows the type's `look.armed.lock` frame steady
//     (tip state 6, KIT_HAS_LOCK) - VS65-171's lock, a frame unlike the
//     warning's (owner rule: a lock frame never looks like the warning);
//   * VS65-251 (critic VS65-248 G3, the owner's rule: the silhouette stays
//     readable through a hit reaction): `look.armed.restHit` - a survived
//     hit with no telegraph on screen shows it for one frame instead of the
//     common streak (tip state 7, KIT_HAS_REST_HIT; the Harpoon's cracked
//     spike in its dive) - and `look.armed.lockHit`, the same in the lock
//     (tip state 8; the warning's hit frame there looked like the warning);
//   * bindings: which compiled wave of which level a type claims, and its
//     two lanes (left member, right member); optionally a tune of the type's
//     HP and phase arguments for that level's copy (VS65-181, tuneType).
//
// A binding names a wave by level, sector and wave (1-based, sectors as the
// build compiles the level: the campaign may add one before the authored
// ones) and is resolved here against the compiled level the build puts on the
// disk: the Director's wave index is the level-wide WaveDef index. The wave
// must be a free Light wave of a space sector (never capital or boss), with at
// least the type's member count, and the archetype and path `replaces` names.
// The level image is not changed: with the run absent the wave flies as
// authored (owner rule for P3).
//
// simulateKitFlight is the kit's reference model, frame for frame: the build
// uses it to bound every type's life (one live at a time) and to keep every
// column on the playfield; tests/region-kit.test.mjs flies the 6502 run
// against it.
import fs from "node:fs";
import path from "node:path";

import { LEVEL_LOOK_DEFAULT_HIGHLIGHT, LIGHT_LOOK_PIXEL, PAYLOAD_OFFSET } from "./level-compiler.mjs";

// The record and look key a region Light carries (src/hybrid/region-run-abi.inc).
export const REGION_LIGHT_RECORD = 0;
export const REGION_LOOK_KEY = 0xc0;
// The Light kernel's column bounds (src/c/lifecycle.c LIGHT_X_FIRST/LAST), the
// first drawn line (ENTITY_GAMEPLAY_TOP) and the retire line (LIGHT_RETIRE_Y).
export const LIGHT_X_FIRST = 48;
export const LIGHT_X_LAST = 200;
export const DRAWN_TOP = 24;
const LIGHT_RETIRE_Y = 232;
const SECTOR_KIND_SPACE = 0;
const DIFFICULTIES = ["easy", "medium", "hard"];
// The telegraph rewrites this many glyph rows (src/hybrid/region-kit.s); a
// blinking telegraph holds steady for the last KIT_STEADY_FRAMES of its phase.
// VS65-181 (gauntlet round 2, critic G1): the whole cell, so the armed look
// can change the silhouette, not only recolour a stripe (VS65-178: 5 rows).
export const TIP_ROWS = 8;
// VS65-212 (kit trim): a group is both glyphs' rows - no row byte (every
// telegraph writes the whole cell from row 0, VS65-181) - and the plain group
// is the type's look itself (the run's look table, region-run.s).
export const TIP_GROUP = 2 * TIP_ROWS;
export const KIT_STEADY_FRAMES = 8;
const MAX_LOOKS = 15;
const MAX_LIFE = 255;

// The encoding (src/c/region-kit.c).
export const LAT = { cadence: 0x03, match: 0x0c, target: 0x30, blink: 0x40, steady: 0x80 };
// VS65-250: blink and steady together (never set otherwise) - the lock: the
// type's lock frame, steady (tip state KIT_TIP_LOCK).
export const KIT_TIP_LOCK = 6;
// VS65-251: a survived hit on the rest look (no telegraph) and in the lock.
export const KIT_TIP_REST_HIT = 7;
export const KIT_TIP_LOCK_HIT = 8;
export const TARGETS = { none: 0, lane: 1, flank: 2, player: 3 };
// VS65-218 (T8): the stop shares the player's target code (a run has one or
// the other: KIT_HAS_STOP or KIT_HAS_PLAYER); `opposite` is the cadence
// match bit 2, free when the stop moves every frame.
export const STOP = { target: 3, opposite: 0x04, offset: 16, skip: 3 };
// VS65-224 (gauntlet VS65-223: the Bracket landed 0 of 18 shots - its stops
// 16 HPOS either side of the sampled column straddle the whole 16-HPOS hull):
// a stop type's offsets left and right of the sampled column.
// VS65-224: `sample`, the HPOS added to the player's column before its 4-HPOS
// cell is taken: 6 (the default) is the stock aim, which centres an 8-HPOS
// Light over the ship; 8 takes the cell of the ship's gun line (its shots
// leave at player_x + 8).
function stopOffsets(type) {
  return { sample: 6, left: STOP.offset, right: STOP.offset, ...(type.stop ?? {}) };
}
export const ENDS = { frames: 0, passY: 1, hold: 2, fire: 3, top: 4, bottom: 5 };
export const END = { kind: 0x07, weapon: 0x18, byDifficulty: 0x20, keepTimer: 0x40, shield: 0x80 };
const WEAPONS = { pulse: 1, laser: 2, bomber: 3 };
const CADENCE = { 1: 0, 2: 1, 4: 3 };

function fail(file, message) {
  throw new Error(`${file}: ${message}`);
}

function integer(file, name, value, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) {
    fail(file, `${name} is ${JSON.stringify(value)}; it must be an integer ${min}-${max}`);
  }
  return value;
}

function lookRow(file, where, text, noWhite = false) {
  if (typeof text !== "string" || !/^[.WSR]{8}$/.test(text)) {
    fail(file, `${where} is ${JSON.stringify(text)}; a row is eight pixels . W S R`);
  }
  // VS65-195: on a level whose highlight (COLPF0) is white or grey, a type
  // that asks for it (look.onWhiteHighlight "R") draws its W pixels in the
  // hostile hue - the owner rule that a region enemy never wears the
  // player's white.
  if (noWhite) text = text.replaceAll("W", "R");
  return [0, 1].map((half) => [...text.slice(half * 4, half * 4 + 4)]
    .reduce((byte, pixel) => (byte << 2) | LIGHT_LOOK_PIXEL[pixel], 0));
}

export const REGION_ASSETS = path.join("assets", "regions");

// A self-contained content file (a level, its types and its bindings) - the
// test-only kit probe (assets/regions/kit-probe.json).
export function loadRegionContent(rootDirectory, fileName) {
  const file = path.join(rootDirectory, REGION_ASSETS, fileName);
  if (!fs.existsSync(file)) return null;
  return { file, source: JSON.parse(fs.readFileSync(file, "utf8")) };
}

// VS65-229 (T9): proposed bindings the owner has not decided
// (assets/regions/candidates.json): never in a shipped run. The build links
// each named level's run with its shipped bindings plus these, as a test-only
// run (build/region-run-candidate-l<N>.bin, never on the disk), so a new
// type's bytes are measured on its real levels and the harness can fly it
// while every shipped run stays byte-identical. A decision moves a candidate
// into bindings.json.
export const REGION_CANDIDATES = "candidates.json";
export function loadRegionCandidates(rootDirectory) {
  const file = path.join(rootDirectory, REGION_ASSETS, REGION_CANDIDATES);
  if (!fs.existsSync(file)) return [];
  const candidates = JSON.parse(fs.readFileSync(file, "utf8")).candidates;
  if (!Array.isArray(candidates)) fail(REGION_CANDIDATES, "candidates must be a list");
  candidates.forEach((binding, index) => integer(REGION_CANDIDATES, `candidates[${index}].level`, binding.level, 1, 12));
  return candidates;
}

// Level `level`'s content from the library: its bindings (in the file's
// order) and the types they name (in order of first binding). null when the
// level binds nothing: its run is empty. VS65-229: `extra` bindings follow
// the level's own (a candidate run), so its shipped types keep their look keys.
export function loadLevelContent(rootDirectory, level, { extra = [] } = {}) {
  const bindingsFile = path.join(rootDirectory, REGION_ASSETS, "bindings.json");
  const all = JSON.parse(fs.readFileSync(bindingsFile, "utf8")).bindings;
  if (!Array.isArray(all)) fail("bindings.json", "bindings must be a list");
  all.forEach((binding, index) => integer("bindings.json", `bindings[${index}].level`, binding.level, 1, 12));
  const bindings = [...all, ...extra].filter((binding) => binding.level === level);
  if (bindings.length === 0) return null;
  const names = [...new Set(bindings.map((binding) => binding.type))];
  const types = names.map((name) => {
    if (typeof name !== "string" || !/^[a-z][a-z0-9-]*$/.test(name)) {
      fail("bindings.json", `level ${level} binds the type ${JSON.stringify(name)}; a type is a lower-case identifier`);
    }
    const file = path.join(rootDirectory, REGION_ASSETS, "types", `${name}.json`);
    if (!fs.existsSync(file)) fail("bindings.json", `level ${level} binds ${name}, which has no types/${name}.json`);
    const type = JSON.parse(fs.readFileSync(file, "utf8"));
    if (type.name !== name) fail(`types/${name}.json`, `name is ${JSON.stringify(type.name)}; the file is ${name}'s`);
    return tuneType(type, level, bindings.filter((binding) => binding.type === name));
  });
  return { file: path.join(path.dirname(bindingsFile), `level-${level}`), source: { level, types, bindings },
    origin: `level ${level}'s bindings (assets/regions/bindings.json) and types (assets/regions/types/${names.join(", ")}.json)` };
}

// VS65-181 (gauntlet round 2, owner default 1): a level's run carries its own
// copy of each type it binds, so a binding may tune that copy for its level -
// `"tune": { "hp": 3, "phases": { "recoil": { "arg": 12 } } }` - at no cost
// in bytes or cycles (the same fields, other values). Every binding of the
// type on the level must give the same tune.
export function tuneType(type, level, bindings) {
  const tunes = bindings.map((binding) => JSON.stringify(binding.tune ?? null));
  if (new Set(tunes).size > 1) fail("bindings.json", `level ${level} tunes ${type.name} differently in two bindings`);
  const tune = bindings[0]?.tune;
  if (tune === undefined) return type;
  if (typeof tune !== "object" || tune === null || Object.keys(tune).some((key) => !["hp", "phases"].includes(key))) {
    fail("bindings.json", `level ${level}'s ${type.name} tune may set hp and phases only`);
  }
  const tuned = structuredClone(type);
  if (tune.hp !== undefined) tuned.hp = tune.hp;
  for (const [phaseName, fields] of Object.entries(tune.phases ?? {})) {
    const phase = tuned.phases.find((p) => p.name === phaseName);
    if (phase === undefined) fail("bindings.json", `level ${level}'s ${type.name} tune names no phase ${phaseName}`);
    if (Object.keys(fields).some((key) => key !== "arg")) {
      fail("bindings.json", `level ${level}'s ${type.name} tune of ${phaseName} may set arg only`);
    }
    phase.arg = fields.arg;
  }
  return tuned;
}

// The level's highlight (COLPF0) as its compiled image carries it (the look
// block's byte 0, relative to the default white), or null without one.
export function levelHighlight(compiled) {
  const payload = compiled?.pages?.payload;
  return payload === undefined ? null : payload[PAYLOAD_OFFSET.look] ^ LEVEL_LOOK_DEFAULT_HIGHLIGHT;
}

// One type's look and telegraph rows. `highlight`: the run's level COLPF0.
function compileLook(name, where, lookSource, needsTelegraph, highlight = null) {
  const rows = lookSource?.rows;
  if (!Array.isArray(rows) || rows.length !== 8) fail(name, `${where}.look.rows must be eight rows`);
  const onWhite = lookSource.onWhiteHighlight;
  if (onWhite !== undefined && onWhite !== "R") fail(name, `${where}.look.onWhiteHighlight must be "R"`);
  const noWhite = onWhite === "R" && highlight !== null && (highlight >> 4) === 0;
  const look = Buffer.alloc(16);
  rows.forEach((text, row) => {
    const [left, right] = lookRow(name, `${where}.look row ${row}`, text, noWhite);
    look[row] = left;
    look[8 + row] = right;
  });
  const armedSource = lookSource.armed;
  if (armedSource === undefined) {
    if (needsTelegraph) fail(name, `${where} telegraphs but its look has no armed rows`);
    const plain = [...look.subarray(0, TIP_ROWS), ...look.subarray(8, 8 + TIP_ROWS)];
    return { look, armed: { fromRow: 0, rows: TIP_ROWS, armed: plain, base: plain } };
  }
  // VS65-181: an armed span of any rows from fromRow; the telegraph writes the
  // whole cell, the look's own rows around the span.
  const span = armedSource.rows;
  if (!Array.isArray(span) || span.length < 1 || span.length > TIP_ROWS) {
    fail(name, `${where}.look.armed.rows must be 1-${TIP_ROWS} rows`);
  }
  const fromRow = integer(name, `${where}.look.armed.fromRow`, armedSource.fromRow, 0, TIP_ROWS - span.length);
  const armedLook = Buffer.from(look);
  span.forEach((text, i) => {
    const [left, right] = lookRow(name, `${where}.look.armed.rows[${i}]`, text, noWhite);
    armedLook[fromRow + i] = left;
    armedLook[8 + fromRow + i] = right;
  });
  const armed = [...armedLook.subarray(0, TIP_ROWS), ...armedLook.subarray(8, 8 + TIP_ROWS)];
  const base = [...look.subarray(0, TIP_ROWS), ...look.subarray(8, 8 + TIP_ROWS)];
  if (armed.every((byte, i) => byte === base[i])) fail(name, `${where}.look.armed changes nothing`);
  // VS65-198 (critic VS65-196 G1): two optional armed frames, each a span of
  // rows over the armed cell. `pulse` is the blink's other frame (the warning
  // alternates armed / pulse instead of armed / the look, so the warning pose
  // never shows the rest silhouette); `hit` replaces the common hit streak
  // while the telegraph shows (a survived hit keeps the warning's shape). A
  // hit frame needs a pulse frame (the kit's tip tables: armed, pulse,
  // hit).
  const frame = (key) => {
    const source = armedSource[key];
    if (source === undefined) return null;
    const rowsOf = source.rows;
    if (!Array.isArray(rowsOf) || rowsOf.length < 1 || rowsOf.length > TIP_ROWS) {
      fail(name, `${where}.look.armed.${key}.rows must be 1-${TIP_ROWS} rows`);
    }
    const from = integer(name, `${where}.look.armed.${key}.fromRow`, source.fromRow, 0, TIP_ROWS - rowsOf.length);
    const cell = Buffer.from(armedLook);
    rowsOf.forEach((text, i) => {
      const [left, right] = lookRow(name, `${where}.look.armed.${key}.rows[${i}]`, text, noWhite);
      cell[from + i] = left;
      cell[8 + from + i] = right;
    });
    const bytes = [...cell.subarray(0, TIP_ROWS), ...cell.subarray(8, 8 + TIP_ROWS)];
    if (bytes.every((byte, i) => byte === armed[i]) || bytes.every((byte, i) => byte === base[i])) {
      fail(name, `${where}.look.armed.${key} must differ from both the armed cell and the look`);
    }
    return bytes;
  };
  const pulse = frame("pulse");
  const hit = frame("hit");
  // VS65-239 (critic VS65-237 G2): a capped type's deflect while armed (tip
  // state 5): the warning's shape stays, the plate flashes - unlike every
  // other armed frame.
  const deflect = frame("deflect");
  // VS65-250 (owner decision 2026-12-10 #1 and rule: a lock frame must look
  // different from the warning): the lock frame (tip state 6), hostile hue
  // only, unlike the look and every armed frame.
  const lock = frame("lock");
  if (lock !== null) {
    if (armedSource.lock.rows.some((text) => !/^[.WR]{8}$/.test(text))) {
      fail(name, `${where}.look.armed.lock draws . W R only (never the allied steel)`);
    }
    if (pulse === null) fail(name, `${where}.look.armed.lock needs a pulse frame`);
    for (const [key, other] of Object.entries({ pulse, hit, deflect })) {
      if (other !== null && lock.every((byte, i) => byte === other[i])) {
        fail(name, `${where}.look.armed.lock must differ from the ${key} frame`);
      }
    }
  }
  // VS65-251 (critic VS65-248 G3): the rest look's and the lock's own hit
  // frames, hostile hue only, unlike every other frame of the type.
  const restHit = frame("restHit");
  const lockHit = frame("lockHit");
  for (const [key, own] of Object.entries({ restHit, lockHit })) {
    if (own === null) continue;
    if (armedSource[key].rows.some((text) => !/^[.WR]{8}$/.test(text))) {
      fail(name, `${where}.look.armed.${key} draws . W R only (never the allied steel)`);
    }
    if (hit === null) fail(name, `${where}.look.armed.${key} needs a hit frame`);
    for (const [otherKey, other] of Object.entries({ pulse, hit, deflect, lock, restHit, lockHit })) {
      if (otherKey !== key && other !== null && own.every((byte, i) => byte === other[i])) {
        fail(name, `${where}.look.armed.${key} must differ from the ${otherKey} frame`);
      }
    }
  }
  if (lockHit !== null && lock === null) fail(name, `${where}.look.armed.lockHit needs a lock frame`);
  if (lockHit !== null && restHit === null) fail(name, `${where}.look.armed.lockHit needs a restHit frame (KIT_HAS_REST_HIT)`);
  if (lock !== null && restHit !== null && lockHit === null) {
    fail(name, `${where}.look.armed.restHit with a lock needs a lockHit frame (a hit in the lock shows it)`);
  }
  for (const [key, other] of Object.entries({ pulse, hit })) {
    if (deflect !== null && other !== null && deflect.every((byte, i) => byte === other[i])) {
      fail(name, `${where}.look.armed.deflect must differ from the ${key} frame`);
    }
  }
  if (hit !== null && pulse === null) fail(name, `${where}.look.armed.hit needs a pulse frame`);
  if (pulse !== null && hit !== null && pulse.every((byte, i) => byte === hit[i])) {
    fail(name, `${where}.look.armed.hit must differ from the pulse frame`);
  }
  // VS65-216 (critic VS65-214 G1): `look.block`, a span of rows over the
  // look (not the armed cell): what a blocked shot shows on the shut box -
  // hostile hue only, and unlike the look and every open frame.
  let block = null;
  if (lookSource.block !== undefined) {
    const rowsOf = lookSource.block.rows;
    if (!Array.isArray(rowsOf) || rowsOf.length < 1 || rowsOf.length > TIP_ROWS) {
      fail(name, `${where}.look.block.rows must be 1-${TIP_ROWS} rows`);
    }
    const from = integer(name, `${where}.look.block.fromRow`, lookSource.block.fromRow, 0, TIP_ROWS - rowsOf.length);
    const cell = Buffer.from(look);
    rowsOf.forEach((text, i) => {
      if (typeof text !== "string" || !/^[.R]{8}$/.test(text)) {
        fail(name, `${where}.look.block.rows[${i}] is ${JSON.stringify(text)}; a blocked shot draws . and R only (the hostile hue)`);
      }
      const [left, right] = lookRow(name, `${where}.look.block.rows[${i}]`, text);
      cell[from + i] = left;
      cell[8 + from + i] = right;
    });
    block = [...cell.subarray(0, TIP_ROWS), ...cell.subarray(8, 8 + TIP_ROWS)];
    for (const [key, other] of Object.entries({ look: base, armed, pulse, hit })) {
      if (other !== null && block.every((byte, i) => byte === other[i])) {
        fail(name, `${where}.look.block must differ from the ${key} cell`);
      }
    }
  }
  if (deflect !== null && block === null) fail(name, `${where}.look.armed.deflect needs a deflect frame (look.block)`);
  return { look, armed: { fromRow: 0, rows: TIP_ROWS, armed, base, pulse, hit, block, ...(deflect ? { deflect } : {}),
    ...(lock ? { lock } : {}), ...(restHit ? { restHit } : {}), ...(lockHit ? { lockHit } : {}) }, noWhite };
}

// One type's phase script -> encoded phases (indices relative to the type).
function compilePhases(name, where, source, diffArgs) {
  const phases = source.phases;
  if (!Array.isArray(phases) || phases.length === 0) fail(name, `${where}.phases must list the phases`);
  const index = new Map();
  phases.forEach((phase, i) => {
    if (typeof phase.name !== "string" || index.has(phase.name)) {
      fail(name, `${where}.phases[${i}] needs a unique name`);
    }
    index.set(phase.name, i);
  });
  const stops = new Set();
  const encoded = phases.map((phase, i) => {
    const at = `${where}.phases[${i}] (${phase.name})`;
    const dy = integer(name, `${at}.dy`, phase.dy ?? 0, -8, 8);
    let lat = 0;
    if (phase.lateral !== undefined) {
      const every = phase.lateral.every ?? 1;
      if (!(every in CADENCE)) fail(name, `${at}.lateral.every must be 1, 2 or 4`);
      const on = integer(name, `${at}.lateral.on`, phase.lateral.on ?? 0, 0, every - 1);
      const isStop = phase.lateral.to === "stop";
      const target = isStop ? STOP.target : TARGETS[phase.lateral.to];
      if (target === undefined || target === 0) fail(name, `${at}.lateral.to must be lane, flank, player or stop`);
      lat |= CADENCE[every] | (on << 2) | (target << 4);
      if (isStop) {
        // VS65-221: the other side is the cadence match bit 2 - free at every
        // frame; at every 2nd or 4th frame it is `on`'s low bit, so `on` is odd
        // for the other side and even for the member's own.
        if (phase.lateral.opposite !== undefined && typeof phase.lateral.opposite !== "boolean") {
          fail(name, `${at}.lateral.opposite must be true or false`);
        }
        const opposite = phase.lateral.opposite === true;
        if (every === 1) {
          if (opposite) lat |= STOP.opposite;
        } else if ((on & 1) !== Number(opposite)) {
          fail(name, `${at}: a stop's lateral.on must be ${opposite ? "odd (the other side)" : "even (its own side)"}`);
        }
      } else if (phase.lateral.opposite !== undefined) {
        fail(name, `${at}.lateral.opposite belongs to a stop`);
      }
      if (isStop) stops.add(i);
    }
    if (phase.telegraph === "blink") lat |= LAT.blink;
    else if (phase.telegraph === "steady") lat |= LAT.steady;
    else if (phase.telegraph === "lock") lat |= LAT.blink | LAT.steady;
    else if (phase.telegraph !== undefined) fail(name, `${at}.telegraph must be blink, steady or lock`);
    const kind = ENDS[phase.end];
    if (kind === undefined) fail(name, `${at}.end must be one of ${Object.keys(ENDS).join(", ")}`);
    let end = kind;
    let arg;
    if (typeof phase.arg === "string") {
      const triple = source.args?.[phase.arg];
      if (triple === undefined) fail(name, `${at}.arg names no args.${phase.arg}`);
      const values = DIFFICULTIES.map((d) => integer(name, `${where}.args.${phase.arg}.${d}`, triple[d], 1, 255));
      const key = values.join(",");
      let base = diffArgs.findIndex((_, k) => k % 3 === 0 && diffArgs.slice(k, k + 3).join(",") === key);
      if (base < 0) {
        base = diffArgs.length;
        diffArgs.push(...values);
      }
      if (base > 252) fail(name, "more than 84 difficulty triples");
      end |= END.byDifficulty;
      arg = base;
    } else if (kind === ENDS.top && phase.arg === undefined) {
      if (dy >= 0) fail(name, `${at}: a top exit climbs (dy < 0)`);
      arg = DRAWN_TOP - dy;
    } else {
      arg = integer(name, `${at}.arg`, phase.arg, kind === ENDS.frames || kind === ENDS.fire ? 1 : 0, 255);
    }
    if (kind === ENDS.hold && (arg < DRAWN_TOP || (arg - DRAWN_TOP) % 8 !== 0)) {
      fail(name, `${at}: a hold row is ${arg}; it must be a whole ring row (24 + 8n), so the hold draws from the pair`);
    }
    if (kind === ENDS.top && arg < DRAWN_TOP - Math.min(dy, 0)) {
      fail(name, `${at}: a top exit at ${arg} lets a climb of ${-dy} pass the first drawn line ${DRAWN_TOP}`);
    }
    if (kind === ENDS.fire) {
      const weapon = WEAPONS[phase.weapon];
      if (weapon === undefined) fail(name, `${at}.weapon must be pulse, laser or bomber`);
      end |= weapon << 3;
    } else if (phase.weapon !== undefined) {
      fail(name, `${at}.weapon belongs to a fire phase`);
    }
    if ((lat & (LAT.blink | LAT.steady)) === LAT.blink && kind !== ENDS.frames) {
      fail(name, `${at}: a blinking telegraph needs a timed phase (end frames)`);
    }
    if (phase.keepTimer === true) end |= END.keepTimer;
    // VS65-202 (T4): the phase blocks player shots (kitHitDisposition).
    if (phase.shield === true) end |= END.shield;
    else if (phase.shield !== undefined && phase.shield !== false) fail(name, `${at}.shield must be true or false`);
    const isExit = kind === ENDS.top || kind === ENDS.bottom;
    const nextName = phase.next ?? (isExit ? phase.name : phases[i + 1]?.name);
    if (!index.has(nextName)) fail(name, `${at}.next ${JSON.stringify(nextName)} is not a phase of this type`);
    return { name: phase.name, dy: dy & 0xff, lat, end, arg, next: index.get(nextName), stop: stops.has(i) };
  });
  // VS65-218: a stop that is off the playfield skips its phase and the two
  // that follow it in the chain (its hold, its shot), to the phase three
  // after it in the list - which must be that chain's third successor and
  // must not blink (the skip loads no argument).
  for (const [i, phase] of encoded.entries()) {
    if (!phase.stop) continue;
    const at = `${where}.phases[${i}] (${phase.name})`;
    const skip = i + STOP.skip;
    if (encoded[skip] === undefined || encoded[encoded[encoded[i].next].next].next !== skip) {
      fail(name, `${at}: a stop skips to the phase three after it, which must follow its next two`);
    }
    if ((encoded[skip].lat & LAT.blink) !== 0) fail(name, `${at}: a stop's skip phase must not blink`);
    if ((phase.end & END.kind) !== ENDS.hold) fail(name, `${at}: a stop ends by hold`);
  }
  return { encoded, index };
}

// The kit's flight, frame for frame, exactly as src/c/region-kit.c flies it.
// Returns one entry per tick from the admission tick through the retiring
// one. token(frame) answers light_take_token; player(frame) is PLAYER_X.
export function simulateKitFlight(kit, { type, binding, side, difficulty,
  token = () => true, player = () => 124, frames = MAX_LIFE } = {}) {
  const t = kit.types[type];
  const lane = (s) => kit.bindings[binding].lanes[s];
  const ph = kit.phases;
  let x = side === 0 ? lane(0) - t.entryOffset : lane(1) + t.entryOffset;
  // VS65-242: KIT_HAS_ENTRY_ROW - admitted on its row (0: above the playfield).
  let y = t.entryRow ?? 0;
  // VS65-218: the stop's base, the sampled column less the offset, at admission.
  const stops = stopOffsets(t);
  let stopBase = (((player(0) + stops.sample) & 0xfc) - stops.left) & 0xff;
  let phase = t.first;
  let timer = 0;
  let tip = 0;
  const log = [{ n: 0, phase, x, y, timer, tip, fire: 0, state: 1, hp: t.hp, score: t.scoreBcd }];
  const load = (p) => {
    const { lat, end } = ph[p];
    let { arg } = ph[p];
    if ((end & END.byDifficulty) !== 0) arg = kit.diffArgs[(arg + difficulty) & 0xff];
    return { lat, end, arg };
  };
  for (let n = 1; n < frames; n += 1) {
    timer = (timer + 1) & 0xff;
    let { lat, end, arg } = load(phase);
    let kind = end & END.kind;
    let fire = 0;
    if ((kind === ENDS.top && y < arg) || (kind === ENDS.bottom && y >= arg)) {
      log.push({ n, phase, x, y, timer, tip, fire, state: 0 });
      return log;
    }
    y = (y + ph[phase].dy) & 0xff;
    let target = x;
    const mode = (lat & LAT.target) >> 4;
    let skipped = false;
    if (mode !== 0) {
      if (mode === TARGETS.lane) target = lane(side);
      else if (mode === TARGETS.flank) target = side === 0 ? LIGHT_X_FIRST : LIGHT_X_LAST;
      else if (ph[phase].stop) {
        // VS65-224: an every-frame stop phase (the approach) follows the
        // player's column until it brakes; a slower one keeps the sample.
        if ((lat & LAT.cadence) === 0) stopBase = (((player(n) + stops.sample) & 0xfc) - stops.left) & 0xff;
        target = stopBase;
        if ((((lat >> 2) ^ side) & 1) !== 0) target = (target + stops.left + stops.right) & 0xff;
        if (target < LIGHT_X_FIRST || target > LIGHT_X_LAST) {
          phase += STOP.skip;
          timer = 0;
          ({ lat, end, arg } = load(phase));
          kind = end & END.kind;
          skipped = true;
        }
      } else target = Math.min(LIGHT_X_LAST, (player(n) + 6) & 0xfc); // VS65-242: above only (player_x >= 48)
      if (!skipped && (((lat >> 2) ^ timer) & lat & LAT.cadence) === 0) {
        if (x < target) x += 4;
        else if (x !== target) x -= 4;
      }
    }
    let advance = false;
    if (skipped) advance = false;
    else if (kind === ENDS.frames) advance = timer >= arg;
    else if (kind === ENDS.passY) advance = y >= arg;
    else if (kind === ENDS.hold) {
      if (y >= arg) {
        y = arg;
        advance = x === target;
      }
    } else if (kind === ENDS.fire) {
      if (token(n)) {
        fire = (end >> 3) & 3;
        advance = true;
      } else advance = timer >= arg;
    }
    if (advance) {
      if ((end & END.keepTimer) === 0) timer = 0;
      phase = ph[phase].next;
      ({ lat, end, arg } = load(phase));
      kind = end & END.kind;
    }
    let want = 0;
    if ((lat & LAT.steady) !== 0) want = (lat & LAT.blink) !== 0 ? KIT_TIP_LOCK : 1; // VS65-250: the lock
    else if ((lat & LAT.blink) !== 0) {
      const left = (arg - timer) & 0xff;
      want = left >= KIT_STEADY_FRAMES ? (left >> 2) & 1 : 1;
      // VS65-198: the blink's dark half is the pulse frame (tip state 2) for a
      // type that has one - except on the phase's first frame (timer 0), which
      // keeps the look, so no glyph write lands on the transition frame.
      if (want === 0 && timer !== 0 && t.armed.pulse) want = 2;
    }
    tip = want;
    log.push({ n, phase, x, y, timer, tip, fire, state: 1 });
  }
  return log;
}

// VS65-202 (T4): the hit disposition, exactly as src/c/region-kit.c
// region_c_hit and the run's veneer (region-kit.s region_hit) decide it, for a
// player shot on a member of `type` in phase `phase` (light_burst_left - 1;
// 255 before its first tick) with `hp` left and the shot's Spread tags
// `spread` (light_shot's AND #$70). "absorb": the shot is spent, no damage,
// no hit stat (owner decision 2026-12-03: a blocked shot is a miss for
// accuracy); otherwise the stock hit with these tags - 0 makes a Spread hit
// a plain one-point hit (weapon_roles_light_hit).
// The players the build flies every type against: still at either edge or the
// centre; VS65-224: a stop type's approach follows the player's column, so it
// also meets one running from either edge or the centre to a wall at the
// ship's top speed (2 HPOS a frame), which lengthens its slide.
const PLAYER_SPEED = 2;
function probePlayers(type) {
  const still = [LIGHT_X_FIRST, 124, LIGHT_X_LAST].map((column) => () => column);
  if (type.stop === undefined) return still;
  const clamp = (x) => Math.max(LIGHT_X_FIRST, Math.min(LIGHT_X_LAST, x));
  const running = [[LIGHT_X_FIRST, 1], [LIGHT_X_LAST, -1], [124, 1], [124, -1]]
    .map(([from, way]) => (n) => clamp(from + way * PLAYER_SPEED * n));
  return [...still, ...running];
}

// VS65-235: `deflect` - a Spread hit the cap took on a type with a deflect
// frame (look.block) shows that frame instead of the common streak.
export function kitHitDisposition(kit, { type, phase, hp, spread }) {
  const t = kit.types[type];
  if (phase < kit.phases.length && (kit.phases[phase].end & END.shield) !== 0) return { absorb: true, spread: 0 };
  if (t.spreadCap && hp === t.hp) {
    return { absorb: false, spread: 0, ...(spread !== 0 && t.armed?.block ? { deflect: true } : {}) };
  }
  return { absorb: false, spread };
}

// compiledLevels: level id -> compileLevel output, as the build links them.
// strict: a binding that does not resolve fails the build (every campaign
// build); a debug build whose level is another source drops it instead.
// VS65-174: one level's run - every binding is that level's.
export function compileRegionContent({ file, source, origin }, level, compiledLevels, { strict = true } = {}) {
  const name = path.basename(file);
  const from = origin ?? `assets/regions/${name}`;
  if (source.level !== level) fail(name, `level is ${source.level}; the run is level ${level}'s`);
  if (!Array.isArray(source.types) || source.types.length === 0) fail(name, "types must list the run's enemy types");
  if (source.types.length > MAX_LOOKS) fail(name, `at most ${MAX_LOOKS} types (one look key each)`);
  const diffArgs = [];
  const phases = [];
  const types = source.types.map((typeSource, typeIndex) => {
    const where = `types[${typeIndex}]`;
    if (typeof typeSource.name !== "string" || !/^[a-z][a-z0-9-]*$/.test(typeSource.name)) {
      fail(name, `${where}.name must be a lower-case identifier`);
    }
    const { encoded, index } = compilePhases(name, where, typeSource, diffArgs);
    const needsTelegraph = encoded.some((phase) => (phase.lat & (LAT.blink | LAT.steady)) !== 0);
    const { look, armed, noWhite } = compileLook(name, where, typeSource.look, needsTelegraph,
      levelHighlight(compiledLevels.get(level)));
    const locks = encoded.some((phase) => (phase.lat & (LAT.blink | LAT.steady)) === (LAT.blink | LAT.steady));
    if (locks !== Boolean(armed.lock)) {
      fail(name, locks ? `${where} has a lock phase but no look.armed.lock` : `${where}.look.armed.lock needs a lock phase`);
    }
    if (armed.block && !encoded.some((phase) => (phase.end & END.shield) !== 0) && typeSource.spreadCap !== true) {
      fail(name, `${where}.look.block needs a shield phase or spreadCap: only a blocked or capped shot shows it`);
    }
    const first = phases.length;
    phases.push(...encoded.map((phase) => ({ ...phase, next: phase.next + first })));
    const score = integer(name, `${where}.score`, typeSource.score, 1, 99);
    const entryOffset = integer(name, `${where}.entryOffset`, typeSource.entryOffset ?? 0, 0, 64);
    if (entryOffset % 4 !== 0) fail(name, `${where}.entryOffset must be whole 4-HPOS cells`);
    // VS65-224: a stop type's offsets beside the sampled column (whole cells,
    // never 0: the stops are beside the column, never on it).
    // VS65-242 (KIT_HAS_ENTRY_ROW, the Sledge): the admission row, a whole
    // ring row (the member draws from its pair), or 0 (above the playfield).
    const entryRow = integer(name, `${where}.entryRow`, typeSource.entryRow ?? 0, 0, 224);
    if (entryRow !== 0 && (entryRow < DRAWN_TOP || (entryRow - DRAWN_TOP) % 8 !== 0)) {
      fail(name, `${where}.entryRow is ${entryRow}; it must be a whole ring row (24 + 8n)`);
    }
    let stop;
    if (typeSource.stop !== undefined) {
      if (!encoded.some((phase) => phase.stop)) fail(name, `${where}.stop needs a stop phase`);
      stop = Object.fromEntries(["left", "right"].map((key) => {
        const value = integer(name, `${where}.stop.${key}`, typeSource.stop[key], 4, 32);
        if (value % 4 !== 0) fail(name, `${where}.stop.${key} must be whole 4-HPOS cells`);
        return [key, value];
      }));
      stop.sample = integer(name, `${where}.stop.sample`, typeSource.stop.sample ?? 6, 0, 15);
    }
    return {
      name: typeSource.name, index: typeIndex, lookKey: REGION_LOOK_KEY | typeIndex,
      hp: integer(name, `${where}.hp`, typeSource.hp, 1, 15),
      score, scoreBcd: Number.parseInt(String(score), 16),
      count: integer(name, `${where}.count`, typeSource.count, 1, 4),
      spacing: integer(name, `${where}.spacing`, typeSource.spacing, 1, 255),
      entryOffset, first, phaseCount: encoded.length, highlightAsHostile: noWhite,
      ...(stop ? { stop } : {}),
      ...(entryRow !== 0 ? { entryRow } : {}),
      phaseIndex: Object.fromEntries([...index].map(([key, value]) => [key, value + first])),
      look: [...look], armed,
      // VS65-202 (T4): a Spread hit at full HP deals one point.
      spreadCap: (() => {
        if (typeSource.spreadCap !== undefined && typeof typeSource.spreadCap !== "boolean") {
          fail(name, `${where}.spreadCap must be true or false`);
        }
        return typeSource.spreadCap === true;
      })(),
    };
  });
  if (phases.length > 255) fail(name, "more than 255 phases");
  const typeByName = new Map(types.map((type) => [type.name, type]));
  const bindings = [];
  for (const [index, binding] of (source.bindings ?? []).entries()) {
    const where = `bindings[${index}]`;
    const type = typeByName.get(binding.type);
    if (type === undefined) fail(name, `${where}.type ${JSON.stringify(binding.type)} is not a type of this run`);
    if (binding.level !== level) fail(name, `${where}.level is ${JSON.stringify(binding.level)}; the run is level ${level}'s`);
    const sector = integer(name, `${where}.sector`, binding.sector, 1, 16);
    const wave = integer(name, `${where}.wave`, binding.wave, 1, 20);
    const lanes = binding.lanes;
    if (!Array.isArray(lanes) || lanes.length !== 2) fail(name, `${where}.lanes must be two columns`);
    lanes.forEach((lane, side) => {
      integer(name, `${where}.lanes[${side}]`, lane, LIGHT_X_FIRST, LIGHT_X_LAST);
      if (lane % 4 !== 0) fail(name, `${where}.lanes[${side}] must be 4-aligned`);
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
      target.count < type.count ? `level ${level} sector ${sector} wave ${wave} has ${target.count} member(s), fewer than ${type.count}` :
      target.archetype !== binding.replaces?.archetype || (target.path ?? null) !== (binding.replaces?.path ?? null)
        ? `level ${level} sector ${sector} wave ${wave} is ${target.archetype} on ${target.path ?? "no path"}, ` +
          `not the ${binding.replaces?.archetype} on ${binding.replaces?.path ?? "no path"} it replaces` :
      null;
    if (problem !== null) {
      if (strict && compiled !== undefined) fail(name, `${where}: ${problem}`);
      continue;
    }
    bindings.push({ type: type.name, typeIndex: type.index, level, sector, wave, index: target.index, lanes: [...lanes],
      replaces: { archetype: target.archetype, count: target.count, path: target.path ?? null, row: target.row } });
  }
  const kit = { types, phases, bindings, diffArgs };
  // Every type on every binding that names it (or on a centred probe lane
  // when none does), both flanks, every difficulty, the token refused for a
  // fire's whole wait and the player at either edge or the centre: the
  // columns stay on the playfield, the member retires, and the spacing
  // outlasts the longest life - one member of a wave is live at a time.
  for (const type of types) {
    const probes = bindings.filter((binding) => binding.typeIndex === type.index).map((binding) => bindings.indexOf(binding));
    const probeKit = probes.length > 0 ? kit : { ...kit, bindings: [{ lanes: [124, 124] }] };
    let life = 0;
    for (const binding of probes.length > 0 ? probes : [0]) {
      for (const side of [0, 1]) {
        for (let difficulty = 0; difficulty < 3; difficulty += 1) {
          for (const player of probePlayers(type)) {
            const log = simulateKitFlight(probeKit, { type: type.index, binding, side, difficulty,
              token: () => false, player });
            const last = log.at(-1);
            if (last.state !== 0) {
              fail(name, `${type.name} does not retire within ${MAX_LIFE} frames (binding ${binding}, side ${side}, difficulty ${difficulty})`);
            }
            const off = log.find((entry) => entry.x < LIGHT_X_FIRST || entry.x > LIGHT_X_LAST || entry.y >= LIGHT_RETIRE_Y);
            if (off !== undefined) {
              fail(name, `${type.name} leaves the playfield at frame ${off.n} (x ${off.x}, y ${off.y}; binding ${binding}, side ${side})`);
            }
            life = Math.max(life, log.length);
          }
        }
      }
    }
    if (type.spacing <= life) {
      fail(name, `${type.name}: spacing ${type.spacing} must exceed the longest life, ${life} frames: at most one is live`);
    }
    type.longestLifeFrames = life;
  }

  // Generated C data (build/region-kit.h) and ASM tables.
  const list = (values) => values.map((v) => `${v}u`).join(",");
  const hexByte = (byte) => `0x${byte.toString(16).toUpperCase().padStart(2, "0")}u`;
  const emptyBindings = bindings.length === 0;
  const hasPlayer = phases.some((phase) => ((phase.lat & LAT.target) >> 4) === TARGETS.player && !phase.stop);
  // VS65-218 (T8): the player-relative stop (the Bracket) shares the target
  // code with the player's column, so a run has one or the other.
  const hasStop = phases.some((phase) => phase.stop);
  if (hasPlayer && hasStop) fail(name, "a run's types use the player's column or the stop, not both");
  // VS65-224: one pair of stop offsets a run (the kit's constants).
  const stopTypes = types.filter((t) => phases.some((phase, i) => phase.stop && i >= t.first && i < t.first + t.phaseCount));
  const stopPairs = new Set(stopTypes.map((t) => JSON.stringify(stopOffsets(t))));
  if (stopPairs.size > 1) fail(name, "the stop types of a run must share their stop offsets");
  const runStop = stopOffsets(stopTypes[0] ?? {});
  const hasBottom = phases.some((phase) => (phase.end & END.kind) === ENDS.bottom);
  // VS65-242: the entry row, only in a run with a type that has one.
  const hasEntryRow = types.some((t) => t.entryRow !== undefined);
  // VS65-198: the armed frames (pulse, hit) are compiled only into a run with
  // a type that has them; every other run's C is unchanged.
  const hasFrames = types.some((t) => t.armed.pulse !== null && t.armed.pulse !== undefined);
  // VS65-208: when every type of the run has both frames, the tip states are
  // the constants 2 and 3 - the per-type tables, rk_off and their loads go
  // (the room the Lockbolt's own frames take on L7).
  const allFrames = hasFrames && types.every((t) => t.armed.pulse && t.armed.hit);
  // VS65-202 (T4): the hit disposition (src/c/region-kit.c region_c_hit, the
  // resident hit hook's site) only in a run with a shield phase or a capped
  // type; every other run installs the nine P2 site bytes it had.
  const hasShield = phases.some((phase) => (phase.end & END.shield) !== 0);
  const hasCap = types.some((t) => t.spreadCap);
  const hasHit = hasShield || hasCap;
  // VS65-212 (kit trim): the telegraph groups follow the run's look table
  // (region-run.s region_run_tips) and are indexed from it: state s of type t
  // is at kit_tip_state[s] + kit_tip_group[t] = 16 x (T x s + t), so state 0
  // (plain) is the type's look (look key $C0 | t) and the armed, pulse and hit
  // groups are three more look-sized tables, type by type. A run without the
  // armed frames has the armed table only; one where some type lacks them
  // fills its pulse and hit with its armed cell (never asked for: type_off and
  // type_hit hold 0 for it).
  const tipTables = hasFrames ? 3 : 1;
  // VS65-216 (critic VS65-214 G1): the block frame, tip state 4 - only in a
  // run whose shield type has one (the region kit's KIT_HAS_BLOCK). Its table
  // holds the cells of the block types' span only (a type between two block
  // types without one gets its look, never asked for): state 4's offset is
  // the table's start less the first block type's group, so state + group
  // still lands on the type's cell (one-byte arithmetic, as for the others).
  const blockTypes = types.filter((t) => t.armed.block);
  const hasBlock = blockTypes.length > 0;
  if (hasBlock && !hasFrames) fail(name, "a block frame needs the armed pulse and hit frames in its run");
  // VS65-235: a capped type's block frame is its deflect (KIT_HAS_DEFLECT);
  // a shield type's is a block, which the shot-render hook guards - one look
  // a run (KIT_BLOCK_LOOK).
  const shieldOf = (t) => phases.some((phase, i) => (phase.end & END.shield) !== 0 && i >= t.first && i < t.first + t.phaseCount);
  const guardTypes = blockTypes.filter(shieldOf);
  const deflectTypes = blockTypes.filter((t) => t.spreadCap);
  const hasDeflect = deflectTypes.length > 0;
  if (guardTypes.length > 1) fail(name, "one shield block type a run: the shot hook guards one look");
  // VS65-239 (critic VS65-237 G2): a deflect that meets the warning shows
  // the type's armed deflect frame (tip state 5) for its remaining frames;
  // its table spans the deflect types, as the block table does.
  if (deflectTypes.some((t) => !t.armed.deflect)) {
    fail(name, "a deflect frame needs its armed deflect frame (look.armed.deflect): a deflect that meets the warning shows it");
  }
  // VS65-250: the lock frame (tip state 6, the Harpoon's): its table spans
  // the lock types, as the block and deflect tables do; a run without a block
  // or deflect pads their two state offsets (never asked for).
  const lockTypes = types.filter((t) => t.armed.lock);
  const hasLock = lockTypes.length > 0;
  const blockSpan = hasBlock ? types.slice(blockTypes[0].index, blockTypes.at(-1).index + 1) : [];
  const deflectSpan = hasDeflect ? types.slice(deflectTypes[0].index, deflectTypes.at(-1).index + 1) : [];
  const lockSpan = hasLock ? types.slice(lockTypes[0].index, lockTypes.at(-1).index + 1) : [];
  const blockStart = (1 + tipTables) * types.length * TIP_GROUP;
  const deflectStart = blockStart + blockSpan.length * TIP_GROUP;
  const lockStart = deflectStart + deflectSpan.length * TIP_GROUP;
  // VS65-251 (critic VS65-248 G3): the rest look's hit frame (tip state 7)
  // in a run whose every type has one (the Harpoon's L9: KIT_HAS_REST_HIT,
  // every other run's C unchanged), and the lock's (tip state 8) of its lock
  // types' span.
  const restHitTypes = types.filter((t) => t.armed.restHit);
  const hasRestHit = restHitTypes.length > 0;
  if (hasRestHit && restHitTypes.length !== types.length) {
    fail(name, "a rest-hit frame needs one for every type of its run (a hit on any rest look shows it)");
  }
  const restHitStart = lockStart + lockSpan.length * TIP_GROUP;
  const lockHitSpan = hasRestHit ? lockSpan : [];
  const lockHitStart = restHitStart + (hasRestHit ? types.length : 0) * TIP_GROUP;
  const tipBytes = tipTables * types.length * TIP_GROUP + (blockSpan.length + deflectSpan.length + lockSpan.length) * TIP_GROUP +
    ((hasRestHit ? types.length : 0) + lockHitSpan.length) * TIP_GROUP;
  // VS65-239 (critic VS65-237 G1): a type that telegraphs while it sinks.
  const hasSink = types.some((t) => phases.some((phase, i) => i >= t.first && i < t.first + t.phaseCount &&
    phase.dy !== 0 && (phase.lat & (LAT.blink | LAT.steady)) !== 0));
  if (lockHitStart + lockHitSpan.length * TIP_GROUP > 256) {
    fail(name, `${types.length} types' looks and telegraph groups exceed the one-byte index of the look table`);
  }
  const header = [
    `/* Generated by scripts/region-content.mjs from ${from} - do not edit. */`,
    `#define KIT_RECORD ${REGION_LIGHT_RECORD}u`,
    `#define KIT_X_FIRST ${LIGHT_X_FIRST}u`,
    `#define KIT_X_LAST ${LIGHT_X_LAST}u`,
    `#define KIT_STEADY_FRAMES ${KIT_STEADY_FRAMES}u`,
    // The optional verbs, compiled only into a run whose scripts use them.
    `#define KIT_HAS_PLAYER ${hasPlayer ? 1 : 0}`,
    `#define KIT_HAS_STOP ${hasStop ? 1 : 0}`,
    // VS65-224: the stops, left of the sampled column and left to right.
    `#define KIT_STOP_SAMPLE ${runStop.sample}u`,
    `#define KIT_STOP_LEFT ${runStop.left}u`,
    `#define KIT_STOP_SPAN ${runStop.left + runStop.right}u`,
    `#define KIT_HAS_BOTTOM ${hasBottom ? 1 : 0}`,
    // VS65-242: each type's admission row (0: above the playfield, the stock entry).
    `#define KIT_HAS_ENTRY_ROW ${hasEntryRow ? 1 : 0}`,
    `#define KIT_TYPE_ROW ${list(types.map((t) => t.entryRow ?? 0))}`,
    `#define KIT_HAS_FRAMES ${hasFrames ? 1 : 0}`,
    `#define KIT_ALL_FRAMES ${allFrames ? 1 : 0}`,
    `#define KIT_HAS_HIT ${hasHit ? 1 : 0}`,
    `#define KIT_HAS_SHIELD ${hasShield ? 1 : 0}`,
    `#define KIT_HAS_CAP ${hasCap ? 1 : 0}`,
    // VS65-216: a shield type's blocked-shot frame (tip state 4).
    `#define KIT_HAS_BLOCK ${hasBlock ? 1 : 0}`,
    // VS65-235: a capped type's deflect frame (tip state 4, the Sever's);
    // VS65-239: and its armed deflect (tip state 5).
    `#define KIT_HAS_DEFLECT ${hasDeflect ? 1 : 0}`,
    // VS65-250: a lock phase's frame (tip state KIT_TIP_LOCK, the Harpoon's).
    `#define KIT_HAS_LOCK ${hasLock ? 1 : 0}`,
    `#define KIT_TIP_LOCK ${KIT_TIP_LOCK}u`,
    // VS65-251: a survived hit's own frame on the rest look and in the lock.
    `#define KIT_HAS_REST_HIT ${hasRestHit ? 1 : 0}`,
    `#define KIT_TIP_REST_HIT ${KIT_TIP_REST_HIT}u`,
    `#define KIT_TIP_LOCK_HIT ${KIT_TIP_LOCK_HIT}u`,
    `#define KIT_TYPES ${types.length}u`,
    `#define KIT_TYPE_HP ${list(types.map((t) => t.hp))}`,
    `#define KIT_TYPE_SCORE ${types.map((t) => hexByte(t.scoreBcd)).join(",")}`,
    `#define KIT_TYPE_LOOK ${types.map((t) => hexByte(t.lookKey)).join(",")}`,
    `#define KIT_TYPE_COUNT ${list(types.map((t) => t.count))}`,
    `#define KIT_TYPE_SPACING ${list(types.map((t) => t.spacing))}`,
    // VS65-212 (kit trim): the first phase + 1, as light_burst_left holds it.
    `#define KIT_TYPE_START ${list(types.map((t) => t.first + 1))}`,
    // VS65-198: the tip state of the blink's dark half (0 the look, 2 the
    // pulse frame) and of a survived hit while armed (0 the common streak,
    // 3 the hit frame).
    `#define KIT_TYPE_OFF ${list(types.map((t) => (t.armed.pulse ? 2 : 0)))}`,
    `#define KIT_TYPE_HIT ${list(types.map((t) => (t.armed.hit ? 3 : 0)))}`,
    // VS65-202: a capped type's full HP (its Spread hit at full HP deals one
    // point), else 0 - never a live Light's HP.
    `#define KIT_TYPE_CAP ${list(types.map((t) => (t.spreadCap ? t.hp : 0)))}`,
    // An empty binding list still links: the search loop sees a wave index
    // 255 that no level arms. VS65-174: no level byte - a run is one level's.
    `#define KIT_BINDINGS ${emptyBindings ? 1 : bindings.length}u`,
    `#define KIT_BIND_WAVE ${list(emptyBindings ? [0xff] : bindings.map((b) => b.index))}`,
    `#define KIT_BIND_TYPE ${list(emptyBindings ? [0] : bindings.map((b) => b.typeIndex))}`,
    `#define KIT_BIND_LANE ${list(emptyBindings ? [LIGHT_X_FIRST, LIGHT_X_FIRST] : bindings.flatMap((b) => b.lanes))}`,
    // VS65-212 (kit trim): each member's admission column - its lane less
    // (left) or plus (right) its type's entry offset - instead of a per-type
    // offset and the C that applied it.
    `#define KIT_BIND_START ${list(emptyBindings ? [LIGHT_X_FIRST, LIGHT_X_FIRST] : bindings.flatMap((b) => {
      const entry = types[b.typeIndex].entryOffset;
      return [b.lanes[0] - entry, b.lanes[1] + entry];
    }))}`,
    `#define KIT_DIFF_ARGS ${Math.max(1, diffArgs.length)}u`,
    `#define KIT_DIFF_ARG ${list(diffArgs.length === 0 ? [0] : diffArgs)}`,
    `#define KIT_PHASES ${phases.length}u`,
    `#define KIT_PH_DY ${phases.map((p) => hexByte(p.dy)).join(",")}`,
    `#define KIT_PH_LAT ${phases.map((p) => hexByte(p.lat)).join(",")}`,
    `#define KIT_PH_END ${phases.map((p) => hexByte(p.end)).join(",")}`,
    `#define KIT_PH_ARG ${list(phases.map((p) => p.arg))}`,
    `#define KIT_PH_NEXT ${list(phases.map((p) => p.next))}`,
    "",
  ].join("\n");
  const hex = (bytes) => bytes.map((byte) => `$${byte.toString(16).toUpperCase().padStart(2, "0")}`).join(", ");
  const looks = [
    `; Generated by scripts/region-content.mjs from ${from} - do not edit.`,
    ...types.flatMap((type) => [
      `; Look ${type.index} ($${type.lookKey.toString(16).toUpperCase()}), the ${type.name}: the left glyph's rows, then the right glyph's.`,
      `        .byte ${hex(type.look.slice(0, 8))}`,
      `        .byte ${hex(type.look.slice(8, 16))}`,
    ]),
    "",
  ].join("\n");
  const tipStates = Array.from({ length: 1 + tipTables }, (_, state) => state * types.length * TIP_GROUP);
  if (hasBlock) tipStates.push((blockStart - blockTypes[0].index * TIP_GROUP) & 0xff);
  if (hasDeflect) tipStates.push((deflectStart - deflectTypes[0].index * TIP_GROUP) & 0xff);
  if (hasLock) {
    while (tipStates.length < KIT_TIP_LOCK) tipStates.push(0);
    tipStates.push((lockStart - lockTypes[0].index * TIP_GROUP) & 0xff);
  }
  if (hasRestHit) {
    while (tipStates.length < KIT_TIP_REST_HIT) tipStates.push(0);
    tipStates.push(restHitStart & 0xff);
    tipStates.push(hasLock ? (lockHitStart - lockTypes[0].index * TIP_GROUP) & 0xff : 0);
  }
  const tipTable = (key, label) => types.map((type) =>
    `        .byte ${hex(type.armed[key] ?? type.armed.armed)} ; ${type.name} ${label}`);
  const tips = [
    `; Generated by scripts/region-content.mjs from ${from} - do not edit.`,
    `KIT_TIP_ROWS = ${TIP_ROWS}`,
    `KIT_TIP_GROUP = ${TIP_GROUP}`,
    "; Per tip state (plain, armed, pulse, hit; VS65-216: block; VS65-239: armed deflect; VS65-250: lock; VS65-251: rest hit, lock hit): its table's offset from the look table.",
    "kit_tip_state:",
    `        .byte ${tipStates.map(String).join(", ")}`,
    "; Per type: its group's offset in each table.",
    "kit_tip_group:",
    `        .byte ${types.map((_, i) => String(i * TIP_GROUP)).join(", ")}`,
    // VS65-216: the block type's look key - the shot-render hook's guard
    // (region-run.s region_install, src/main.s region_shot_hook).
    ...(guardTypes.length > 0 ? [`KIT_BLOCK_LOOK = $${guardTypes[0].lookKey.toString(16).toUpperCase()}`] : []),
    "",
  ].join("\n");
  // The tables that follow the look table (state 0, plain, is the look).
  const tipTablesSource = [
    `; Generated by scripts/region-content.mjs from ${from} - do not edit.`,
    "; The armed cells, type by type, then (VS65-198) the pulse and hit frames -",
    "; each the left glyph's rows, then the right glyph's.",
    ...tipTable("armed", "armed"),
    ...(hasFrames ? [...tipTable("pulse", "pulse"), ...tipTable("hit", "hit")] : []),
    // VS65-216: the block frames of the block types' span (tip state 4).
    ...blockSpan.map((type) => `        .byte ${hex(type.armed.block ?? type.armed.base)} ; ${type.name} ${type.spreadCap && type.armed.block ? "deflect" : "block"}`),
    // VS65-239: the armed deflect frames of the deflect types' span (tip state 5).
    ...deflectSpan.map((type) => `        .byte ${hex(type.armed.deflect ?? type.armed.armed)} ; ${type.name} armed deflect`),
    // VS65-250: the lock frames of the lock types' span (tip state 6).
    ...lockSpan.map((type) => `        .byte ${hex(type.armed.lock ?? type.armed.armed)} ; ${type.name} lock`),
    // VS65-251: the rest looks' hit frames (tip state 7), then the lock
    // types' span's lock hit frames (tip state 8).
    ...(hasRestHit ? types.map((type) => `        .byte ${hex(type.armed.restHit)} ; ${type.name} rest hit`) : []),
    ...lockHitSpan.map((type) => `        .byte ${hex(type.armed.lockHit ?? type.armed.lock)} ; ${type.name} lock hit`),
    "",
  ].join("\n");
  const dataBytes = types.length * 6 + (emptyBindings ? 6 : bindings.length * 6) + Math.max(1, diffArgs.length) +
    phases.length * 5 + types.length * (1 + (hasFrames && !allFrames ? 2 : 0) + (hasCap ? 1 : 0) + (hasEntryRow ? 1 : 0)) + tipBytes +
    (hasBlock ? 1 : 0) + (hasDeflect ? 1 : 0) + (hasLock ? KIT_TIP_LOCK - (3 + (hasBlock ? 1 : 0) + (hasDeflect ? 1 : 0)) : 0) +
    (hasRestHit ? KIT_TIP_LOCK_HIT + 1 - (hasLock ? KIT_TIP_LOCK + 1 : 1 + tipTables + (hasBlock ? 1 : 0) + (hasDeflect ? 1 : 0)) : 0);
  return {
    header: Buffer.from(header), looks: Buffer.from(looks), tips: Buffer.from(tips),
    tipTables: Buffer.from(tipTablesSource), kit,
    summary: {
      kit: { types: types.length, phases: phases.length, bindings: bindings.length, diffArgs: diffArgs.length,
        dataBytes, lookBytes: types.length * 16,
        verbs: { player: hasPlayer, stop: hasStop, bottom: hasBottom, frames: hasFrames, hit: hasHit, shield: hasShield, cap: hasCap,
          block: hasBlock,
          // VS65-235: only in a run with a deflect frame (every shipped run's
          // verbs are as before): the deflect, and whether a shield block
          // type's shot-render hook is installed beside it.
          ...(hasDeflect ? { deflect: true, guard: guardTypes.length > 0 } : {}),
          // VS65-239: only in a run whose type telegraphs while it sinks.
          ...(hasSink ? { sink: true } : {}),
          // VS65-242: only in a run with an entry row (the Sledge's).
          ...(hasEntryRow ? { entryRow: true } : {}),
          // VS65-250: only in a run with a lock frame (the Harpoon's).
          ...(hasLock ? { lock: true } : {}),
          // VS65-251: only in a run with the rest looks' hit frames (the Harpoon's).
          ...(hasRestHit ? { restHit: true } : {}) },
        constantFrames: allFrames },
      types: types.map(({ name: typeName, lookKey, hp, score, count, spacing, entryOffset, first, phaseCount, phaseIndex,
        look, armed, longestLifeFrames, highlightAsHostile, spreadCap, stop, entryRow }) => ({ name: typeName, lookKey, hp, score, count,
        spacing, entryOffset, first, phaseCount, phaseIndex, longestLifeFrames, highlightAsHostile, spreadCap, look, armed,
        ...(stop ? { stop } : {}), ...(entryRow !== undefined ? { entryRow } : {}) })),
      phases: phases.map(({ name: phaseName, dy, lat, end, arg, next, stop }) => ({ name: phaseName, dy, lat, end, arg, next,
        ...(stop ? { stop } : {}) })),
      diffArgs,
      bindings,
    },
  };
}
