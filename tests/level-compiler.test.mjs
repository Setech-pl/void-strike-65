// Roadmap 4.6 step 1 (docs/plans/director-4.6.md §8, §9): the JSON level
// compiler, the 13-sector level image, and the reproduction gate that says the
// pages the plan marks unchanged really are unchanged.
//
// T1 - the validator rejects every §5 case and warns on a cap above the
//      subtype table.
// T2 - build/level-1.bin is 13 sectors; the magic sits at $AA00; header byte 7
//      is still 9; the geometry page uses a 960-row coordinate and its sequences equal
//      EMIT_ALLIED_SECTOR_SEQUENCE / EMIT_ENEMY_SECTOR_SEQUENCE.
// T12 - (step 3) level-02.json compiles and differs from level 1 in sector
//      count, waves and masks; it is the level the owner approved on
//      2026-09-30 (plan §11 items 15-17).
//
// Nothing resident reads any of it at this step: the Director still runs on
// LEVEL1_DATA (step 2), the payload consumers land at step 5 and the hull
// geometry consumers at step 4.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

import {
  ARCHETYPE_RECORD_BYTES,
  CORE_HEADER_BYTES,
  ENTRY_COLUMN_MAX,
  GEOMETRY_OFFSET,
  HULL_ROW_STEPS,
  HULL_SEQUENCE_BYTES,
  LEVEL_CORE_ADDRESS,
  LEVEL_CORE_BYTES,
  LEVEL_CORE_MAGIC,
  LEVEL_CORE_OFFSET,
  LEVEL_GEOMETRY_ADDRESS,
  LEVEL_GEOMETRY_BYTES,
  LEVEL_GEOMETRY_OFFSET,
  LEVEL_IMAGE_SECTORS,
  LEVEL_PAYLOAD_ADDRESS,
  LEVEL_LOOK_STAR_STEP_OFFSET,
  LEVEL_PAYLOAD_BYTES,
  LEVEL_PAYLOAD_OFFSET,
  BOSS_DEF_GUN_MASK_OFFSET,
  BOSS_DEF_LASER_RELOAD_OFFSET,
  LevelValidationError,
  MAX_SECTORS,
  MAX_WAVES,
  PAYLOAD_BLOCK_BYTES,
  PAYLOAD_OFFSET,
  SECTOR_ARRAY_OFFSET,
  WAVE_ARRAY_OFFSET,
  applyCampaignLevel,
  BOSS_HP_SCALES,
  campaignBossTier,
  compileLevel,
  compileLevelFile,
  defaultHullAsset,
  levelSourcePath,
  loadCampaign,
  loadLevelSource,
  validateHullGeometry,
} from "../scripts/level-compiler.mjs";

const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => fs.readFileSync(path.join(rootDirectory, relative));
const readText = (relative) => fs.readFileSync(path.join(rootDirectory, relative), "utf8");

const hullAsset = defaultHullAsset();
const levelOneImage = read("build/level-1.bin");
const manifest = JSON.parse(readText("build/manifest.json"));

// A minimal legal level every rejection case starts from, so each test changes
// exactly the one thing it is about.
function baseSource(overrides = {}) {
  return {
    level: 1,
    seed: 1,
    hull: { length: 3, turrets: 3 },
    sectors: [
      {
        kind: "space", subtype: "swarm", rows: 512,
        archetypes: ["wingman", "interceptor"], lights: 3,
        hazards: { debris: 1, pickups: true },
        waves: [{ row: 64, archetype: "interceptor", count: 2, spacing: 48, entry: 124 }],
      },
    ],
    ...overrides,
  };
}

function compile(source) {
  return compileLevel(source, { hullAsset, file: "test.json" });
}

function rejection(source) {
  try {
    compile(source);
  } catch (error) {
    assert.ok(error instanceof LevelValidationError,
      `expected a LevelValidationError, got ${error}`);
    return error.message;
  }
  assert.fail("the compiler accepted a level it must reject");
}

test("level look encodes COLPF0 in the former boss definition tail", () => {
  const original = compile(baseSource()).payload;
  const white = compile(baseSource({ look: { highlight: 14 } })).payload;
  assert.deepEqual(white, original);

  const tinted = compile(baseSource({ look: { highlight: 156 } })).payload;
  const expected = Buffer.from(original);
  expected[213] = 156 ^ 14;
  assert.equal(PAYLOAD_OFFSET.look, 213);
  assert.deepEqual(tinted, expected);

  const black = compile(baseSource({ look: { highlight: 0 } })).payload;
  assert.equal(black[213], 14);
  for (const look of [null, [], { highlight: null }, { highlight: -1 },
    { highlight: 256 }, { highlight: 14.5 }, { highlights: 156 }]) {
    assert.match(rejection(baseSource({ look })), /look/);
  }
});

// VS65-125: the look block is boss_def's former tail. The boss reads only the
// first 19 bytes (the last field is the gun mask's high byte) and the look block
// runs to the end of the payload page. VS65-132 (owner palette table of
// 2026-11-26): each campaign level's look[0] is its look.highlight XOR $0E,
// with one former reserve byte used for the near-star parameter.
test("level look block: boss_def keeps its 19 read bytes, each campaign look is its highlight", () => {
  assert.equal(PAYLOAD_BLOCK_BYTES.bossDef, 19);
  assert.equal(BOSS_DEF_GUN_MASK_OFFSET + 2, PAYLOAD_BLOCK_BYTES.bossDef);
  assert.ok(BOSS_DEF_LASER_RELOAD_OFFSET + 6 <= BOSS_DEF_GUN_MASK_OFFSET);
  assert.equal(PAYLOAD_OFFSET.bossDef + PAYLOAD_BLOCK_BYTES.bossDef, PAYLOAD_OFFSET.look);
  assert.equal(PAYLOAD_OFFSET.look + PAYLOAD_BLOCK_BYTES.look, 256);
  const payloadOffset = manifest.levelDef.payloadImageOffset;
  for (let id = 1; id <= 12; id += 1) {
    const image = read(`build/level-${id}.bin`);
    const look = image.subarray(payloadOffset + PAYLOAD_OFFSET.look, payloadOffset + 256);
    assert.equal(look.length, PAYLOAD_BLOCK_BYTES.look);
    const source = JSON.parse(readText(`assets/levels/campaign-${String(id).padStart(2, "0")}.json`));
    assert.equal(look[0], (source.look?.highlight ?? 0x0e) ^ 0x0e, `level ${id}'s look[0] is not its highlight`);
    const starByte = LEVEL_LOOK_STAR_STEP_OFFSET - PAYLOAD_OFFSET.look;
    assert.equal(look[starByte], 1 + (id - 1) % 3, `level ${id} near-star parameter`);
    // VS65-185: look bytes 2-7 are the region's Bomber ramp (HP 0-5).
    const campaign = JSON.parse(readText("assets/levels/campaign.json"));
    const region = campaign.regions.find((r) => r.key === campaign.levels[id - 1].region);
    const full = Number.parseInt(region.bomber.slice(1), 16);
    assert.deepEqual([...look.subarray(2, 8)], [full & 0xf0, 0x28, full - 2, full, full, full],
      `level ${id}'s Bomber ramp`);
    assert.ok(look.subarray(8).every((byte) => byte === 0),
      `level ${id}'s other reserved look bytes are not zero`);
  }
});

// VS65-132: look.steel is the level's allied steel; it is not stored in the
// look block (the build stamps it into the hull block) and keeps hue 8.
test("level look: steel is accepted at hue 8, leaves the look block alone and is refused at another hue", () => {
  const plain = compile(baseSource()).payload;
  const steeled = compile(baseSource({ look: { steel: 0x8a } })).payload;
  assert.deepEqual(steeled, plain);
  assert.match(rejection(baseSource({ look: { steel: 0x9a } })), /hue 8/);
  assert.match(rejection(baseSource({ look: { steel: 256 } })), /look\.steel/);
});

test('M3-H encodes Raider kind in bit 5 and holds in existing motion bytes, without changing level-1 flags',()=>{
  const s=baseSource();const sector=s.sectors[0];
  sector.subtype='elite';sector.archetypes=['raider','bomber','interceptor'];sector.lights=1;
  sector.waves=[{row:0,archetype:'raider',escort:'interceptor',loops:2,kind:'armoured',hold:{row:40,frames:64}}];
  let c=compile(s);assert.equal(c.core[WAVE_ARRAY_OFFSET.flags],0xa8);assert.equal(c.core[WAVE_ARRAY_OFFSET.path],0x14);
  sector.waves=[{row:0,archetype:'bomber',hold:{row:72,frames:96}}];
  c=compile(s);assert.equal(c.core[WAVE_ARRAY_OFFSET.path],0x36);
  const one=compileLevelFile(levelSourcePath(1));
  assert.deepEqual(one.waves.map(w=>w.flags),[8,8,1,128,0,136,24,8,0]);
  for(const w of one.waves.filter(w=>w.class==='heavy'))assert.equal(one.core[WAVE_ARRAY_OFFSET.path+one.waves.indexOf(w)],0);
});
test('M3-H validator rejects incompatible kinds and invalid or unrepresentable holds',()=>{
  const bad=[
    {archetype:'bomber',kind:'armoured'},
    {archetype:'interceptor',kind:'armoured'},
    {archetype:'raider',kind:'unknown'},
    {archetype:'raider',hold:{row:40,frames:64}},
    {archetype:'raider',kind:'armoured',hold:{row:56,frames:64}},
    {archetype:'raider',kind:'armoured',hold:{row:40,frames:256}},
    {archetype:'raider',kind:'armoured',hold:{row:40,frames:17}},
    {archetype:'bomber',hold:{row:25,frames:64}},
    {archetype:'interceptor',hold:{row:40,frames:64}},
  ];
  for(const wave of bad){const s=baseSource();s.sectors[0].subtype='elite';s.sectors[0].archetypes=['raider','bomber','interceptor'];s.sectors[0].lights=1;s.sectors[0].waves=[{row:0,...wave}];assert.throws(()=>compile(s),LevelValidationError,JSON.stringify(wave));}
  const s=baseSource();s.sectors[0]={kind:'boss',waves:[{row:0,archetype:'raider',kind:'armoured'}]};assert.throws(()=>compile(s),LevelValidationError);
});

// ---------------------------------------------------------------------------
// T1 - the validator
// ---------------------------------------------------------------------------

test("T1: the validator rejects every §5 case and warns on a cap above the subtype table", () => {
  // The baseline itself compiles, so every rejection below is about the one
  // field it changes and nothing else.
  assert.equal(compile(baseSource()).warnings.length, 0);

  // Limit class: sector count.
  assert.match(rejection(baseSource({
    sectors: Array.from({ length: MAX_SECTORS + 1 }, () => ({
      kind: "space", subtype: "swarm", rows: 64, archetypes: [], waves: [],
    })),
  })), /there are 11; the core page holds 10/);

  // Limit class: wave count.
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "swarm", rows: 2040, archetypes: ["interceptor"],
      waves: Array.from({ length: MAX_WAVES + 1 }, (_, index) => ({
        row: index * 8, archetype: "interceptor", count: 1, spacing: 16, entry: 124,
      })),
    }],
  })), /past 20 waves; the core page holds 20/);

  // Limit class: a Heavy archetype in a SWARM sector.
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "swarm", rows: 512, archetypes: ["raider"],
      waves: [{ row: 0, archetype: "raider", count: 1, spacing: 48, entry: 124 }],
    }],
  })), /swarm sector and names the Heavy archetype "raider"/);

  // Limit class: any enemy in a CAPITAL sector (owner decision, plan §11.1).
  assert.match(rejection(baseSource({
    sectors: [{ kind: "capital", archetypes: ["interceptor"], waves: [] }],
  })), /capital sectors carry no Light and no Heavy in 1\.0/);

  // Limit class: a wave whose archetype is outside the sector's mask.
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "swarm", rows: 512, archetypes: ["wingman"],
      waves: [{ row: 0, archetype: "interceptor", count: 1, spacing: 16, entry: 124 }],
    }],
  })), /outside the sector's archetype mask/);

  // Limit class: rule 10, one dominant archetype and at most one supporting.
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "elite", rows: 512,
      archetypes: ["raider", "wingman", "interceptor"],
      waves: [{
        row: 0, members: ["raider", "wingman", "interceptor"], count: 1,
        spacing: 48, entry: 124,
      }],
    }],
  })), /names 3 distinct archetypes .*at most one supporting escort/);

  // Limit class: a BOSS sector that is not last.
  assert.match(rejection(baseSource({
    sectors: [
      { kind: "boss", archetypes: [], waves: [] },
      { kind: "space", subtype: "swarm", rows: 64, archetypes: [], waves: [] },
    ],
  })), /boss sector but not the last one/);

  // Limit class: a boss id with no BOSS sector.
  assert.match(rejection(baseSource({ boss: 2 })), /names boss 2 but no sector has kind "boss"/);

  // Limit class: a hull length outside the four authored steps.
  assert.match(rejection(baseSource({ hull: { rows: 964, turrets: 3 } })),
    /rows is 964; allowed hull lengths are multiples of eight, 288..960 rows/);

  // Limit class: non-monotonic phase thresholds. The thresholds are derived
  // from the hull asset's sections, so this one is pinned on the validator
  // directly - a hull asset whose sections stopped increasing would reach it.
  assert.throws(() => validateHullGeometry({ hullRows: 480, phaseStarts: [4, 14, 14, 56] }),
    /the forward phase starts at module 14, which does not follow 14/);
  assert.throws(() => validateHullGeometry({ hullRows: 480, phaseStarts: [4, 14, 46, 60] }),
    /at or past the hull end/);

  // Limit class: spacing below the class floor (Light 16, Heavy 24 frames).
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "swarm", rows: 512, archetypes: ["interceptor"],
      waves: [{ row: 0, archetype: "interceptor", count: 2, spacing: 8, entry: 124 }],
    }],
  })), /asks for 8 frames between members; the light class floor is 16/);
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "elite", rows: 512, archetypes: ["raider"],
      waves: [{ row: 0, archetype: "raider", count: 2, spacing: 20, entry: 124 }],
    }],
  })), /asks for 20 frames between members; the heavy class floor is 24/);

  // Limit class: entry columns outside the playfield.
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "swarm", rows: 512, archetypes: ["interceptor"],
      waves: [{
        row: 0, archetype: "interceptor", count: 1, spacing: 16,
        entry: ENTRY_COLUMN_MAX + 1,
      }],
    }],
  })), /entry column is 201; the playfield admits 48\.\.200/);

  // Limit class: the packed caps. The nibbles hold 0-4 Light and 0-2 Heavy.
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "swarm", rows: 512, archetypes: ["interceptor"],
      lights: 5, waves: [],
    }],
  })), /lights is 5; it must be an integer in 0\.\.4/);
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "elite", rows: 512, archetypes: ["raider"],
      heavies: 3, waves: [],
    }],
  })), /heavies is 3; it must be an integer in 0\.\.2/);

  // M3 paths are named payload/library records, never raw runtime IDs.
  assert.match(rejection(baseSource({
    sectors: [{
      kind: "space", subtype: "swarm", rows: 512, archetypes: ["interceptor"],
      waves: [{ row: 0, archetype: "interceptor", count: 1, spacing: 16, path: 2 }],
    }],
  })), /path must name a library or payload.paths entry/);

  // WARNS, does not reject: an ELITE sector asking for more Lights than the
  // subtype table admits. The file is legal and the runtime clamps to 1.
  const warned = compile(baseSource({
    sectors: [{
      kind: "space", subtype: "elite", rows: 512, archetypes: ["raider", "interceptor"],
      lights: 4, heavies: 2,
      waves: [{ row: 0, archetype: "interceptor", count: 1, spacing: 16, entry: 124 }],
    }],
  }));
  assert.equal(warned.warnings.length, 1);
  assert.match(warned.warnings[0],
    /asks for 4 Lights; a space\/elite sector admits 1 and the runtime clamps/);
  assert.equal(warned.sectors[0].effectiveLights, 1, "the preview shows the clamped cap");
  // The byte the runtime reads still carries what the author asked for: the
  // clamp is min(requested, subtype table) at admission, not at build.
  assert.equal(warned.core[SECTOR_ARRAY_OFFSET.caps] & 0x0f, 4);
});

test("the authored level 1 compiles clean and reads back as the level it says", () => {
  const compiled = compileLevelFile(levelSourcePath(1), { hullAsset });
  assert.deepEqual(compiled.warnings, []);
  assert.equal(compiled.level, 1);
  // RE-POINTED 2026-10-04 (M5b-S3, plan §5.1): a fifth sector, the BOSS;
  // sectors 1-4 below are unchanged (tests/boss-band.test.mjs pins them too).
  // RE-POINTED (data/w2-lights, owner answers of 2026-10-08, docs/plans/w2-lights.md
  // §4.1, §8.1): after the capital a swarm (280 rows), elite (a) (120), P2's
  // Bomber sector (224) and elite (b) (240) - the Bomber between the Raider
  // variants so the Heavy waves alternate (decision 8) - seven sectors in all;
  // the 864 post-capital rows move the boss 408 rows later on purpose (Q4).
  assert.equal(compiled.sectors.length, 7);
  assert.deepEqual(compiled.sectors.map((sector) => sector.kindName),
    ["space", "capital", "space", "space", "space", "space", "boss"]);
  // A capital sector carries no enemy in 1.0 (owner decision, plan §11.1).
  assert.equal(compiled.sectors[1].mask, 0);
  assert.equal(compiled.sectors[1].lights, 0);
  assert.equal(compiled.sectors[1].heavies, 0);
  // RE-PINNED at step 2, to the rows step 2 MEASURED (plan §11 item 3, and
  // docs/diagnostics/level-1-baseline-timeline-probe.json). The capital became
  // due at active gameplay frame 600, which on MEDIUM is world row 270 -> 272
  // on the 8-row module grid; the traversal itself is 542 rows on every
  // difficulty; the level used to end at row 3712. So the space sectors run
  // 3,168 rows in all and the level ends two rows short of 3,712, which is the
  // whole of what the module grid cannot express.
  //
  // RE-PINNED AGAIN under owner decision 8 (plan §11 item 8): the 3,168 rows
  // are still 272 + 2,896 and the capital row is untouched, but the 2,896
  // behind it are 856 + 2,040 rather than 1,448 + 1,448. The Director arms one
  // wave at a time and a sector entry restarts the cursor, so a wave list cut
  // short by the row clock is abandoned wherever the cut falls - and when the
  // cut falls before a sector's LAST wave, the next sector's first wave can
  // repeat the archetype the player just saw. 856 rows is short enough that
  // every difficulty reaches the last of its five waves, so the cut can only
  // fall inside it; 2,040 is the format's maximum for one byte of modules and
  // is the LAST sector, whose cut has no successor to collide with. The sum,
  // and therefore the level-complete row, is what it was.
  // RE-POINTED 2026-10-04 (M5b-S3): the boss sector has no authored rows -
  // the world stops in it and it ends at the boss's death - so the sum below,
  // and the row on which the level leaves its space sectors, are unchanged.
  // RE-POINTED 2026-10-07 (M5b-S4b.4, owner decision W1): from the capital's
  // end to the boss, one wave of each kind that was there, in the order of
  // its first appearance: the Raider + Wingman wave in a 144-row sector (the
  // old spacing between waves), then one Bomber wave in a 312-row sector (the
  // rows the old last wave had before the boss). W1 shortens the level on
  // purpose, so the 2,896-row total and the 3,710-row end are no longer
  // invariants; the capital's row (272) and its traversal are untouched.
  // RE-POINTED (fix/smoke-2026-10-07 P2, owner decision of 2026-10-08): the
  // post-capital sectors carry one wave of each Light kind, one Raider wave
  // and one Bomber pair; sector 3 grows 144 -> 232 rows (three waves in turn)
  // and sector 4 shrinks 312 -> 224 (one pair), so the post-capital rows stay
  // 456 and the 1,270-row total - the boss on the row it was - is unchanged.
  // RE-POINTED (data/w2-lights, owner answers of 2026-10-08, docs/plans/w2-lights.md
  // §4.1, §8.1): after the capital a swarm (280 rows), elite (a) (120), P2's
  // Bomber sector (224) and elite (b) (240) - the Bomber between the Raider
  // variants so the Heavy waves alternate (decision 8) - seven sectors in all;
  // the 864 post-capital rows move the boss 408 rows later on purpose (Q4).
  // RE-POINTED (feat/sector-flow, owner answers of 2026-10-08,
  // docs/plans/sector-flow.md §2.5): a space sector's rows are its no-kill
  // cut now, not its length - it ends as soon as its waves are spent and the
  // field is clear (owner Q10), and decision 3 makes the capital's row a
  // maximum. The swarm grows 280 -> 384 for its chained third wave (its
  // no-kill drain, 760 frames, on HARD), elite (b) drops its W2 reserve
  // 240 -> 200 (its Raiders still arrive with no kills on HARD).
  // RE-PINNED feat/interceptor-standoff Phase B (owner answer Q1 of
  // 2026-10-12, plan interceptor-standoff §13.11): the swarm 384 -> 408 - its
  // Interceptors loop twice, and HARD's 384-row cut cancelled two Wingmen of
  // the column that waits for them; the total 1,742 -> 1,766.
  assert.deepEqual(compiled.sectors.map((sector) => sector.rows), [272, 0, 408, 120, 224, 200, 0]);
  assert.equal(compiled.sectors.reduce((sum, sector) => sum + sector.rows, 0) + 542, 1766);
  // Every wave names an archetype offset in the frozen four-record roster.
  for (const wave of compiled.waves) {
    assert.equal(wave.archetypeOffset % ARCHETYPE_RECORD_BYTES, 0);
    assert.ok(wave.archetypeOffset <= 3 * ARCHETYPE_RECORD_BYTES);
  }
});

// ---------------------------------------------------------------------------
// T2 - the image
// ---------------------------------------------------------------------------

test("T2: build/level-1.bin is 16 sectors with the LevelDef and island pages where the plan puts them",
  () => {
    assert.equal(LEVEL_IMAGE_SECTORS, 16);
    assert.equal(levelOneImage.length, LEVEL_IMAGE_SECTORS * 128, "13 sectors of 128 B");
    const [levelOne] = manifest.sectorReader.levels;
    assert.deepEqual([levelOne.id, levelOne.sectors, levelOne.bytes],
      [1, LEVEL_IMAGE_SECTORS, LEVEL_IMAGE_SECTORS * 128]);
    assert.ok(levelOne.sectors <= manifest.sectorReader.levelBuffer.sectors,
      "a 13-sector image fits the 16-sector buffer with 3 sectors spare");

    // The eight-byte header sector_reader_validate checks.
    assert.equal(levelOneImage.subarray(0, 2).toString("latin1"), "VS");
    assert.equal(levelOneImage[2], 1, "format version");
    assert.equal(levelOneImage[3], 1, "level id");
    assert.equal(levelOneImage[4], LEVEL_IMAGE_SECTORS, "sector count");
    assert.equal(levelOneImage.readUInt16LE(5), LEVEL_IMAGE_SECTORS * 128 - 8, "payload length");
    assert.equal(levelOneImage[7], 9,
      "header byte 7 stays 9: LevelDef starts in the ninth sector (plan §2.1)");

    // The pages land at $AA00 / $AB00 / $AC00.
    assert.deepEqual([LEVEL_CORE_ADDRESS, LEVEL_PAYLOAD_ADDRESS, LEVEL_GEOMETRY_ADDRESS],
      [0xaa00, 0xab00, 0xac00]);
    assert.deepEqual([LEVEL_CORE_OFFSET, LEVEL_PAYLOAD_OFFSET, LEVEL_GEOMETRY_OFFSET],
      [0x400, 0x500, 0x600]);
    assert.equal(LEVEL_GEOMETRY_OFFSET + LEVEL_GEOMETRY_BYTES + 256, levelOneImage.length,
      "geometry plus island extension ends at $ADFF");

    // The magic at $AA00 - director_c_init's fail-closed check at step 2.
    assert.equal(levelOneImage[LEVEL_CORE_OFFSET], LEVEL_CORE_MAGIC);
    assert.equal(levelOneImage[LEVEL_CORE_OFFSET] & 0xf0, 0x50, "'V' in the high nibble");
    assert.equal(levelOneImage[LEVEL_CORE_OFFSET] & 0x0f, 2, "format 2 in the low nibble");

    // The core page agrees with the authored file, as campaign level 1 resolves
    // it (owner decision 2026-11-19: its own sector order; M7 region 1: its own
    // source, campaign-01.json).
    const campaignOne = loadCampaign().levels[0];
    const campaignOneFile = path.join(rootDirectory, "assets/levels", campaignOne.source);
    const compiled = compileLevel(applyCampaignLevel(loadLevelSource(campaignOneFile),
      campaignOne, campaignOneFile), { hullAsset, file: campaignOneFile });
    const core = levelOneImage.subarray(LEVEL_CORE_OFFSET, LEVEL_CORE_OFFSET + LEVEL_CORE_BYTES);
    assert.equal(Buffer.compare(core, compiled.core), 0, "the image carries the compiled core");
    assert.equal(core[1], 1, "level_number");
    assert.equal(core[2], compiled.sectors.length, "sector_count");
    assert.equal(core[3], compiled.waves.length, "wave_count");
    // The last sector carries bit 7 of sector_kind and no other does.
    for (const [index, sector] of compiled.sectors.entries()) {
      const last = index === compiled.sectors.length - 1;
      assert.equal((core[SECTOR_ARRAY_OFFSET.kind + index] & 0x80) !== 0, last,
        `sector ${index + 1} last-sector bit`);
      assert.equal(core[SECTOR_ARRAY_OFFSET.waveFirst + index], sector.waveFirst);
      assert.equal(core[SECTOR_ARRAY_OFFSET.waveCount + index], sector.waveCount);
    }
    // Every array is page-bounded and the two SoA blocks do not overlap.
    assert.equal(SECTOR_ARRAY_OFFSET.kind, CORE_HEADER_BYTES);
    assert.equal(WAVE_ARRAY_OFFSET.row, CORE_HEADER_BYTES + 8 * MAX_SECTORS);
    assert.equal(WAVE_ARRAY_OFFSET.memberOffset + MAX_WAVES, LEVEL_CORE_BYTES,
      "the wave SoA ends exactly at the page boundary");

    // Step 1 shipped the payload page zeroed. RE-POINTED 2026-10-01, roadmap
    // 4.6 step 5 (plan §8.3): level 1 now authors one Light look, so the page
    // is the compiler's own payload page byte for byte - and every block a
    // later step owns (paths, hull_params, boss_def) and the weapon looks
    // level 1 does not author are still zero.
    const payload = levelOneImage.subarray(LEVEL_PAYLOAD_OFFSET,
      LEVEL_PAYLOAD_OFFSET + LEVEL_PAYLOAD_BYTES);
    const expectedPayload = Buffer.from(compiled.pages.payload);
    expectedPayload[LEVEL_LOOK_STAR_STEP_OFFSET] = 1;
    assert.deepEqual(payload, expectedPayload, "only the level's near-star parameter is stamped after compilation");
    // RE-POINTED 2026-10-03 (M5a-S2, decision 28): the grade's ten bytes at
    // payload offset 184 are level data now; everything else beyond the look
    // is still zero.
    // RE-POINTED 2026-10-04 (M5b-S3, plan §5.6): boss_def at 194 carries the
    // boss bonus in its first two bytes; the rest of boss_def is still zero.
    // RE-POINTED M5b-S4a-i (owner answer Q-B3): boss_def's bytes 2-4 are the
    // hit points' scale per difficulty; the rest of boss_def is still zero.
    // RE-POINTED M5b-S4b (owner decision Q5, 2026-10-06): boss_def's bytes
    // 5-7 are the laser's damage per difficulty (EASY 5, MEDIUM 10, HARD 10);
    // the rest of boss_def is still zero.
    // RE-POINTED M5b-S4b.1 (owner decision D3, 2026-10-06): bytes 8-16 are
    // the laser's warning (EASY 40, MEDIUM 32, HARD 32) and its 16-bit reload
    // (300, 225, 150 frames) per difficulty; the rest of boss_def is zero.
    // RE-POINTED 2026-11-19 (owner decision, boss tiers): bytes 17-18 are the
    // tier's gun mask (level 1: tier 1); the rest of boss_def is zero.
    // RE-POINTED M7 region 1 (VS65-28): level 1's swarm flies three authored
    // paths, the first 36 B of the 96-B path block at offset 48.
    const pathBytes = 12 * new Set(compiled.waves.filter((wave) => wave.path !== undefined)
      .map((wave) => wave.motion)).size;
    assert.equal(pathBytes, 36, "level 1 authors three distinct paths");
    const reserved = Buffer.from(payload);
    reserved[LEVEL_LOOK_STAR_STEP_OFFSET] = 0;
    // VS65-185: look bytes 2-7 (payload 215-220) are the Breaker's Bomber ramp.
    reserved.fill(0, 215, 221);
    const outside = Buffer.concat([reserved.subarray(16, 48), payload.subarray(48 + pathBytes, 162),
      reserved.subarray(179,184), reserved.subarray(213)]);
    assert.equal(Buffer.compare(outside, Buffer.alloc(outside.length)), 0,
      "Light look, paths, 17-B Heavy look, grade, boss bonus/HP/laser data; other reserved bytes stay zero");
    // RE-POINTED VS65-52 (M8 T3, owner answers of 2026-11-21): level 1's
    // bossDef carries its own HP and laser tuning (campaign-01.json); the
    // bytes are that data, the defaults where it gives none.
    const campaign = loadCampaign();
    const levelOneDef = loadLevelSource(path.join(rootDirectory, "assets", "levels", campaign.levels[0].source)).bossDef;
    const per = (field, defaults) => ["easy", "medium", "hard"].map((d) => ({ ...defaults, ...(levelOneDef[field] ?? {}) })[d]);
    const reload = per("laserReload", { easy: 300, medium: 225, hard: 150 });
    assert.deepEqual([...payload.subarray(202, 205)], per("laserWarning", { easy: 40, medium: 32, hard: 32 }), "the laser's warning, EASY / MEDIUM / HARD");
    assert.deepEqual([...payload.subarray(205, 211)], [...reload.map((r) => r & 0xff), ...reload.map((r) => r >> 8)], "the laser's reload, low then high");
    assert.deepEqual([...payload.subarray(199, 202)], per("laserDamage", { easy: 5, medium: 10, hard: 10 }), "the laser's damage, EASY / MEDIUM / HARD");
    // 2026-11-19: level 1 meets its boss at tier 1 - its hpScale times the
    // tier's percentage, in quarters - and its outermost gun pair down.
    const tier = campaignBossTier(campaign, campaign.levels[0], levelOneDef);
    assert.deepEqual([...payload.subarray(196, 199)], ["easy", "medium", "hard"].map((d) => BOSS_HP_SCALES[tier.hpScale[d]] & 0xff), "tier 1's composed scale");
    assert.notEqual(payload[211] | payload[212], 0, "tier 1's gun mask");
    assert.deepEqual([...payload.subarray(194, 196)], [0x00, 0x10], "level 1's boss bonus, 1,000 BCD (RE-PINNED VS65-133: by tier)");
    assert.ok(payload.subarray(184, 194).some((byte) => byte !== 0), "level 1 grades");
  });

test("T2: the geometry page uses a 960-row coordinate and carries today's two module sequences", () => {
  const geometry = levelOneImage.subarray(LEVEL_GEOMETRY_OFFSET,
    LEVEL_GEOMETRY_OFFSET + LEVEL_GEOMETRY_BYTES);
  assert.equal(geometry.readUInt16LE(GEOMETRY_OFFSET.hullRowsLo), 480,
    "level 1 keeps today's 480-row hull");
  assert.ok(HULL_ROW_STEPS.includes(480));
  // Right-aligned phase starts: modules64/74/106/116, drain121.
  // Universal rows512/592/848/928 and drain968 use the full 16-bit clock.
  assert.deepEqual([...geometry.subarray(GEOMETRY_OFFSET.phaseStarts,
    GEOMETRY_OFFSET.phaseStarts + 4)], [64, 74, 106, 116]);
  assert.equal(geometry[GEOMETRY_OFFSET.turretDensityStep], 3);
  assert.equal(geometry[GEOMETRY_OFFSET.reserved], 0);

  // Each 120-byte page sequence contains sixty leading engine modules and
  // the original sixty module IDs, read from the generated macros.
  const include = readText("build/capital-hulls.inc");
  const sequenceFromMacro = (name) => {
    const body = include.match(
      new RegExp(`\\.macro ${name}\\n([\\s\\S]*?)\\.endmacro`))?.[1];
    assert.ok(body, `${name} is missing from build/capital-hulls.inc`);
    return Buffer.from([...body.matchAll(/\$([0-9A-Fa-f]{2})/g)]
      .map(([, hex]) => Number.parseInt(hex, 16)));
  };
  for (const [name, offset] of [["EMIT_ALLIED_SECTOR_SEQUENCE", GEOMETRY_OFFSET.alliedSequence],
    ["EMIT_ENEMY_SECTOR_SEQUENCE", GEOMETRY_OFFSET.enemySequence]]) {
    const expected = sequenceFromMacro(name);
    assert.equal(expected.length,60, `${name} keeps the original 60 module IDs`);
    const engine=name.includes("ALLIED")?defaultHullAsset().sector.engineModuleIds.get("allied"):defaultHullAsset().sector.engineModuleIds.get("enemy");
    assert.deepEqual([...geometry.subarray(offset,offset+60)],Array(60).fill(engine));
    assert.equal(Buffer.compare(
      geometry.subarray(offset+60, offset + HULL_SEQUENCE_BYTES), expected), 0,
    `the geometry page does not carry ${name} byte for byte`);
  }
  assert.equal(GEOMETRY_OFFSET.enemySequence + HULL_SEQUENCE_BYTES + 8, LEVEL_GEOMETRY_BYTES,
    "the two 120-byte sequences leave eight reserved bytes at the end of the 256-byte page");
});

// ---------------------------------------------------------------------------
// The reproduction gate
// ---------------------------------------------------------------------------

test("the pages the plan marks unchanged are byte-identical to the image that shipped before", () => {
  // The image the build produced at 2577352 (plan step 0), the commit this
  // step branched from: sectors 1-5 header + gameplay music, sectors 6-8 the
  // hull block and its pad. Only the three bytes that STATE the image's own
  // length may move - byte 4 (sector count, 8 -> 13) and bytes 5-6 (payload
  // length, 1,016 -> 1,656). Everything else in the first 1,024 bytes is the
  // same byte, so the hash below is taken over bytes 0-3 and 7-1023.
  //
  // VS65-190 re-pins the hull block's hostile seam in the region palette.
  // VS65-227 (owner decision 2026-12-08 ~23:00, 3; critic VS65-225 G1: no player white on the hostile capital):
  // level 1's hull block draws the enemy glyphs' COLPF0 trim hostile (was b0d389bd).
  const UNCHANGED_PAGES_SHA256 =
    "a8bf5d3ea880b6c1629d5d78f490abede87c382d2c25589785df67e9b9a3e616";
  // VS65-33: LIFE and its neighbours ride two holes of the inert pattern
  // (manifest.lightKernel.levelTails); the image they shipped in had the
  // pattern there, so it is put back before the old hash is taken.
  const shipped = Buffer.from(levelOneImage);
  for (const tail of manifest.lightKernel.levelTails) {
    const offset = tail.address - 0xa600;
    for (let index = offset; index < offset + tail.capacityBytes; index += 1) {
      shipped[index] = ((index * 7) + (shipped[3] * 0x1d) + 0x5a) & 0xff;
    }
  }
  // VS65-132: the hull block's byte 2 is the level's allied steel, level data
  // since hull-set v1 §13 (owner table of 2026-11-26: level 1 $86); the image
  // it shipped in carried $88, which is put back here the same way.
  shipped[manifest.capitalHulls.levelBlock.imageOffset + 2] = 0x88;
  const unchanged = Buffer.concat([
    shipped.subarray(0, 4), shipped.subarray(7, 1024)]);
  assert.equal(crypto.createHash("sha256").update(unchanged).digest("hex"),
    UNCHANGED_PAGES_SHA256,
    "sectors 1-8 of the level image moved; the LevelDef pages may only be written " +
    "over the inert pattern in sectors 9-13");

  // Independently of the hash: the music block and the hull block are still
  // exactly the artifacts the build writes for them, at their frozen offsets.
  const music = read("build/gameplay-music.bin");
  assert.equal(Buffer.compare(levelOneImage.subarray(8, 8 + music.length), music), 0,
    "the gameplay music player moved inside the image");
  const hullBlock = read("build/level-hull-block.bin");
  assert.equal(Buffer.compare(
    levelOneImage.subarray(0x280, 0x280 + hullBlock.length), hullBlock), 0,
  "the hull block moved inside the image");
});

test("levels:check runs the validator alone and the build compiles the authored file", () => {
  const packageJson = JSON.parse(readText("package.json"));
  assert.equal(packageJson.scripts["levels:check"], "node scripts/level-compiler.mjs");
  assert.ok(fs.existsSync(path.join(rootDirectory, "scripts/level-preview.mjs")),
    "the preview tool the plan §6 asks for");
  assert.ok(fs.existsSync(path.join(rootDirectory, "docs/level-authoring.md")),
    "the authoring vocabulary the plan §6 asks for");
  const buildSource = readText("scripts/build.mjs");
  // Retail sources come from the campaign table. Legacy debug builds still
  // accept the authored level or reuse level 1 for --boss-region.
  assert.match(buildSource, /campaignLevels\[id - 1\]\.source/);
  assert.match(buildSource, /levelSourcePath\(bossRegionValue !== null \? 1 : id\)/);
  assert.match(buildSource, /: levelSourceForRun\(run\.id\)\);/);
  assert.match(buildSource, /source = loadLevelSource\(file\)/);
  assert.match(buildSource, /: compileLevel\(m3TempoSource\(source,m3Tempo\?\?"normal"\),\{file,hullAsset:capitalHullsAsset\}\)/);
});

test("retail campaign sources resolve to the checked images, with the tutorial and dock applied", () => {
  const { levels } = loadCampaign();
  for (const entry of levels) {
    const file = path.join(rootDirectory, "assets/levels", entry.source);
    const source = loadLevelSource(file);
    const compiled = compileLevel(applyCampaignLevel(source, entry, file), { hullAsset, file });
    const image = read(`build/level-${entry.id}.bin`);
    assert.equal(image[3], entry.id);
    assert.deepEqual(compiled.core, image.subarray(0x400, 0x500), `retail level ${entry.id}`);
    assert.deepEqual(compiled.pages.islands, image.subarray(0x700, 0x800), `retail level ${entry.id} features`);
  }
  const source = loadLevelSource(levelSourcePath(1));
  assert.throws(() => applyCampaignLevel({ ...source, level: 2 }, levels[0], levelSourcePath(1)),
    /must declare level 1/);
});

// RE-PINNED at step 2. The step-1 version of this test asserted the OPPOSITE -
// that nothing resident read the new pages yet - and named step 2 as the one
// that would change it. This is that change, and the pin the brief asks for:
// the Director's schedule comes from the level IMAGE, not from constants the
// build compiled into the runtime.
test("step 2: the Director's schedule is the level image, and the geometry page still waits", () => {
  const directorSource = readText("src/c/director.c");
  // The retired half. Nothing in the Director names a level any more.
  assert.doesNotMatch(directorSource, /level1_phase|level1_event|LEVEL1_DATA/,
    "step 2 retires LEVEL1_DATA outright");
  assert.doesNotMatch(directorSource, /PHASE_COUNT|EVENT_COUNT/,
    "and the phase machinery that walked it");
  // The arrived half: one C array per column of the core page, placed at the
  // page by the link config and asserted onto the compiler's own offsets.
  assert.match(directorSource, /#pragma bss-name \("LEVEL_CORE"\)/);
  assert.match(readText("cfg/encounter-director.cfg"),
    /LEVEL_CORE_RAM: start = \$AA00/);
  assert.match(readText("src/hybrid/c-asm-abi.s"),
    /\.assert _wave_row = LEVEL_CORE_WAVE_ROW_ADDRESS, lderror/);
  // The Director reads the SectorDef by index; there is no second copy of it
  // to fall out of step, so poking the sector index selects a sector whole.
  for (const column of ["sector_kind", "sector_caps", "sector_archetypes", "sector_hazards",
    "wave_row", "wave_archetype", "wave_count", "wave_spacing", "wave_member_offset"]) {
    assert.match(directorSource, new RegExp(`uint8_t ${column}\\[`));
  }
  // RE-PINNED at roadmap 4.6 step 4, which is the step this half was waiting
  // for: the resolvers read the level's HullGeometry page and the resident
  // BROADSIDE sequences are a zero pin. The Director's own C still reads only
  // the core page - the geometry page belongs to the capital code.
  const mainSource = readText("src/main.s");
  assert.doesNotMatch(mainSource, /EMIT_(ALLIED|ENEMY)_SECTOR_SEQUENCE/,
    "step 4 moves the module sequences out of BROADSIDE");
  assert.match(mainSource, /lda LEVEL_GEOMETRY_ALLIED_SEQUENCE,y/);
  assert.match(mainSource, /lda LEVEL_GEOMETRY_ENEMY_SEQUENCE,y/);
  assert.match(readText("src/c/lifecycle.c"), /#pragma bss-name \("LEVEL_GEOMETRY"\)/);
  assert.doesNotMatch(directorSource, /LEVEL_GEOMETRY|level_hull/,
    "the Director reads the core page only");
});

// ---------------------------------------------------------------------------
// T12 - step 3: the authored level 2
// ---------------------------------------------------------------------------

test("T12: level-02.json compiles and differs from level 1 in sector count, waves and masks",
  () => {
    const one = compileLevelFile(levelSourcePath(1), { hullAsset });
    const two = compileLevelFile(levelSourcePath(2), { hullAsset });
    assert.deepEqual(two.warnings, [
      "level-02.json sector 6 wave 3: path shares the ELITE budget; measure Heavy/path coincidences",
    ], "level 2 has only the authored M3 coincidence warning, no runtime clamp");
    assert.equal(two.level, 2);
    assert.equal(two.pages.core[1], 2, "level_number in the core page");

    // Sector count: six against level 1's four (R4). RE-POINTED 2026-10-04
    // (M5b-S3): level 1 gained its boss, a fifth; the two still differ.
    // RE-POINTED (data/w2-lights): level 1 has seven sectors now (a swarm and
    // elite (a)/(b) after the capital); the two still differ.
    assert.equal(one.sectors.length, 7);
    assert.equal(two.sectors.length, 6);
    assert.deepEqual(two.sectors.map((sector) =>
      sector.subtypeName === null ? sector.kindName : `${sector.kindName}/${sector.subtypeName}`),
    ["space/swarm", "space/elite", "capital", "space/swarm", "space/elite", "space/elite"]);
    assert.equal(two.pages.core[2], 6, "sector_count in the core page");

    // Masks (R3): no sector of level 2 carries the mask level 1's sector in the
    // same position carries, and the two swarm sectors are Light-only.
    const bit = (name) => 1 << ["raider", "wingman", "interceptor", "bomber"].indexOf(name);
    const mask = (...names) => names.reduce((sum, name) => sum | bit(name), 0);
    assert.deepEqual(two.sectors.map((sector) => sector.mask), [
      mask("interceptor", "wingman"),
      mask("bomber", "wingman"),
      0,
      mask("interceptor"),
      mask("raider", "wingman", "bomber"),
      mask("raider", "wingman", "interceptor", "bomber"),
    ]);
    // RE-POINTED (data/w2-lights): level 1 has seven sectors, level 2 six, so
    // the masks are compared at every position both levels have.
    for (const [index, sector] of one.sectors.entries()) {
      if (sector.kindName === "capital" || index >= two.sectors.length) continue;
      assert.notEqual(two.sectors[index].mask, sector.mask, `sector ${index + 1}'s mask`);
    }
    for (const index of [0, 3]) {
      assert.equal(two.sectors[index].effectiveLights, 4, "a swarm sector's Light ceiling");
      assert.equal(two.sectors[index].effectiveHeavies, 0, "and it has no Heavy slot");
    }

    // Waves (R2): level 2 opens on a Light-dominant wave and has seven.
    // RE-POINTED (fix/smoke-2026-10-07 P2): level 1 now has two after its
    // capital - one Interceptor, one Wingman - where it had none; it still
    // never opens on one (its first wave is the Raider + Wingman formation).
    // RE-POINTED (feat/sector-flow, owner answer of 2026-10-08): the swarm
    // chains a third Light wave, so level 1 has three.
    // RE-POINTED (feat/boss-r1-tuning, owner decision 2026-10-10, variant B):
    // the boss sector's Interceptor escort is a fourth.
    assert.equal(one.waves.filter((wave) => wave.class === "light").length, 4);
    assert.notEqual(one.waves[0].class, "light");
    assert.equal(two.waves.filter((wave) => wave.class === "light").length, 8);
    assert.equal(two.waves[0].archetype, "interceptor");
    assert.equal(two.waves.length, 20);

    // Accepted M3 checkpoint4 replaces the older three-wave recipe with
    // teach → mirror → pressure → release, retaining room to escalate at M7.
    const sectorFour = two.waves.filter((wave) => wave.sector === 4);
    assert.deepEqual(sectorFour.map((wave) => [wave.archetype, wave.count, wave.spacing]),
      Array.from({length:4},()=>["interceptor",8,16]));
    // Owner tuning uses the16-frame Light floor for back-to-back pilot groups.
    for (const wave of two.waves.filter((candidate) => candidate.class === "light")) {
      assert.ok(wave.spacing >= 16, `a level-2 Light wave at spacing ${wave.spacing}`);
    }

    // Owner decision, 2026-09-30: debris 1 wherever the draft said 2. The
    // runtime reads the field as a nonzero test (HAZARD_DEBRIS_MASK) and no
    // plan step makes the count live, so 2 would have said something the game
    // does not do.
    assert.deepEqual(two.sectors.map((sector) => sector.debris), [1, 1, 0, 1, 1, 1]);

    // Owner decision, 2026-09-30: everything else as drafted - the capital on
    // post-smoke NORMAL opening grows to896 rows to preserve all slower groups;
    // the Heavy sector stays640 and sector6 stays1152.
    assert.equal(two.sectors[0].rows + two.sectors[1].rows, 1536);
    assert.equal(one.sectors[0].rows, 272);
    assert.equal(two.sectors[5].rows, 1152);
    assert.deepEqual(two.sectors.map((sector) => sector.rows), [896, 640, 0, 1280, 800, 1152]);
    // RE-PINNED at roadmap 4.6 step 4 (plan §8 step 4, owner 2026-09-30):
    // level 2 flies a 352-row hull, level 1 keeps 480 (T7,
    // tests/hull-length.test.mjs).
    assert.equal(two.geometry.hullRows, 352);
    assert.equal(one.geometry.hullRows, 480);
  });
