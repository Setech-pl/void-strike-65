// M5a-S2 — what the build lays down for the level-summary screen
// (docs/plans/m5-loading-boss.md §4.8, §6.3): the disk runs and the overlay
// directory, the save record's one sector, the art per region, the $0500
// module, the payload page's grade block, and the hooks that had to stay
// operand-only because the segments they live in are full.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { compileLevelFile } from "../scripts/level-compiler.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const build = (name) => path.join(root, "build", name);
const manifest = JSON.parse(fs.readFileSync(build("manifest.json"), "utf8"));
const atr = fs.readFileSync(path.join(root, "dist", "void-strike-65.atr"));
const SECTOR_BYTES = 128;
const atrSectors = (first, count) => atr.subarray(16 + (first - 1) * SECTOR_BYTES,
  16 + (first - 1 + count) * SECTOR_BYTES);

function readLabels(file) {
  const labels = new Map();
  for (const line of fs.readFileSync(build(file), "utf8").split(/\r?\n/)) {
    const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
    if (match && !labels.has(match[2])) labels.set(match[2], Number.parseInt(match[1], 16));
  }
  return labels;
}
const readerLabels = readLabels("sector-reader.lbl");
const readerImage = fs.readFileSync(build("sector-reader.bin"));

const SAVE_SECTOR = 599;
const levelSummary = manifest.levelSummary ?? {};

test("the save record has one fixed sector, named once and placed by the directory", () => {
  assert.equal(readerLabels.get("SAVE_RECORD_SECTOR"), SAVE_SECTOR,
    "the reader's SAVE_RECORD_SECTOR is not sector 599 (§4.8.4)");
  assert.equal(levelSummary.saveRecord?.sector, SAVE_SECTOR);
  const entry = readerLabels.get("overlay_directory") - 0xa000 + 7 * 5;
  assert.deepEqual([...readerImage.subarray(entry, entry + 5)],
    [SAVE_SECTOR & 0xff, SAVE_SECTOR >> 8, 1, 0x10, 0x78],
    "directory entry 7 must be {599, one sector, the pause backup $7810}");
  // The shipped disk carries no record: BEST reads -- until the player earns one.
  assert.ok(atrSectors(SAVE_SECTOR, 1).every((byte) => byte === 0),
    "dist/ ships a save record; a fresh disk must read as empty");
});

// RE-POINTED 2026-10-07 (audit-hardening, owner decision 1): a tenth entry,
// the disk's identity sector (598, one sector, to the record's read-back
// buffer), which the summary reads before every PUT.
test("the overlay directory preserves summary entry 8 and checks campaign entry 13", () => {
  const names = manifest.sectorReader.overlayDirectory.names;
  // L1 adds the checked menu run as entry 10; existing entries keep their indices.
  assert.equal(names.length, 14);
  assert.equal(names[10], "menu data (L1)");
  assert.equal(names[8], "level summary code (M5a-S2)");
  assert.equal(names[9], "disk identity (audit-hardening)");
  const directory = readerLabels.get("overlay_directory") - 0xa000;
  const entry = (index) => [...readerImage.subarray(directory + index * 5, directory + index * 5 + 5)];
  const { code, art } = levelSummary;
  const campaign = manifest.campaign.module;
  // RE-PINNED 2026-11-18, M4-B: the initials grow the checked run to its full 628-631 reservation.
  assert.deepEqual(entry(13), [0x74, 2, 4, 0, 0x5c]);
  assert.deepEqual(atrSectors(campaign.startSector, campaign.sectors),
    fs.readFileSync(path.join(root, "build", campaign.file)));
  assert.deepEqual(entry(8), [code.startSector & 0xff, code.startSector >> 8, code.sectors, 0x00, 0x05]);
  assert.deepEqual(entry(6), [art.runs[0].startSector & 0xff, art.runs[0].startSector >> 8,
    art.sectorsPerRegion, 0x10, 0x78], "entry 6 names region 1's art; regions follow at the stride");
  // RE-POINTED 2026-10-04 (M5b-S3): entry 1 is the boss code (528, 16 sectors,
  // slot A) and entry 2 region 1's staging run (547, 4 sectors, $7990); the
  // boss's other regions (3-5) stay empty until S5, and nothing else moved.
  // RE-POINTED M5b-S4a-i (owner answer Q-B8, plan §5.13.4): the boss code's
  // count is its linked sectors, and entry 2 is region 1's 2-sector theme run
  // at 632 (the regions moved to 16 sectors each from 632).
  const slot = manifest.overlays.slotA.address;
  assert.deepEqual(entry(1), [528 & 0xff, 528 >> 8, manifest.boss.slotA.sectors, slot & 0xff, slot >> 8],
    "the boss code");
  assert.ok(manifest.boss.slotA.sectors <= 16);
  assert.deepEqual(entry(2), [632 & 0xff, 632 >> 8, 2, 0x90, 0x79], "region 1's theme run");
  // RE-POINTED S5-1 (owner decision Q10): regions 2-4 are on the disk (copies
  // of region 1), each entry its 2-sector theme run at 632 + 16 x region.
  for (const index of [3, 4, 5]) {
    const sector = 632 + (index - 2) * 16;
    assert.deepEqual(entry(index), [sector & 0xff, sector >> 8, 2, 0x90, 0x79], `entry ${index}: region ${index - 1}'s theme`);
  }
  assert.deepEqual(entry(9), [598 & 0xff, 598 >> 8, 1, 0x90, 0x78],
    "entry 9 is the identity sector, read into the record's read-back buffer");
});

test("the summary module fits its claimed home $0500-$0BFF and is on the disk byte for byte", () => {
  // Owner decision 2026-10-03: the module MEASURED 1,359 B in its first build
  // (+~110 B write path) against the plan's 480-B estimate, so it lives at
  // $0500-$0BFF - the splash RAM plus $0700-$0BFF - still read once per session.
  const image = fs.readFileSync(build("level-summary.bin"));
  const { code } = levelSummary;
  assert.equal(code.address, 0x0500);
  assert.equal(code.endExclusive, 0x0c00);
  assert.ok(image.length <= 0x0700, `the module is ${image.length} B of the 1,792 its home has`);
  assert.equal(code.sectors, Math.ceil(image.length / SECTOR_BYTES));
  assert.ok(code.sectors <= 14);
  assert.equal(code.startSector, 584);
  assert.ok(code.startSector + code.sectors - 1 < SAVE_SECTOR, "the code run reaches the save record");
  const onDisk = atrSectors(code.startSector, code.sectors);
  assert.ok(onDisk.subarray(0, image.length).equals(image));
  // The module's two entries: START GAME and the level's end.
  assert.deepEqual([image[0], image[3]], [0x4c, 0x4c]);
});

test("$0700-$0BFF is claimed: no link, cfg area or boot-path range but the summary's reaches it", () => {
  const CLAIM = [0x0700, 0x0c00];
  const overlaps = (start, endExclusive) => start < CLAIM[1] && CLAIM[0] < endExclusive;
  // Every segment every link placed.
  for (const file of fs.readdirSync(path.join(root, "build")).filter((name) => name.endsWith(".map"))) {
    const text = fs.readFileSync(build(file), "utf8");
    const list = text.slice(text.indexOf("Segment list:"), text.indexOf("Exports list"));
    for (const match of list.matchAll(/^(\w+)\s+([0-9A-F]{6})\s+([0-9A-F]{6})\s+([0-9A-F]{6})/gm)) {
      const [, name, start, end, size] = match;
      if (Number.parseInt(size, 16) === 0) continue;
      if (file === "level-summary.map" && name === "LEVEL_SUMMARY") continue;
      assert.ok(!overlaps(Number.parseInt(start, 16), Number.parseInt(end, 16) + 1),
        `${file}: ${name} $${start}-$${end} reaches the summary's $0700-$0BFF`);
    }
  }
  // Every memory area every link config declares, load areas included.
  for (const file of fs.readdirSync(path.join(root, "cfg"))) {
    const text = fs.readFileSync(path.join(root, "cfg", file), "utf8");
    for (const match of text.matchAll(/^\s*(\w+):\s*start\s*=\s*\$([0-9A-Fa-f]+),\s*size\s*=\s*\$([0-9A-Fa-f]+)/gm)) {
      const [, name, start, size] = match;
      if (file === "level-summary.cfg") continue;
      const from = Number.parseInt(start, 16);
      assert.ok(!overlaps(from, from + Number.parseInt(size, 16)),
        `cfg/${file}: ${name} reaches the summary's $0700-$0BFF`);
    }
  }
  // The boot path: the initial block from $2000, the extension records'
  // staging and final destinations, the splash (which is over before START GAME).
  const transport = manifest.transportCapacity;
  assert.ok(!overlaps(manifest.loadAddress, manifest.loadAddress + transport.initialBootBytes));
  for (const record of transport.manifest.parsed.records) {
    assert.ok(!overlaps(record.destination, record.destination + record.rawLength),
      `a record stages at $${record.destination.toString(16)} inside the claim`);
    assert.ok(!overlaps(record.finalDestination, record.finalDestination + record.rawLength),
      `a record lands at $${record.finalDestination.toString(16)} inside the claim`);
  }
  const splash = transport.bootSplash;
  assert.ok(splash.runAddress + splash.bytes <= CLAIM[0], "the boot splash grew into the claim");
  assert.ok(!overlaps(transport.bootOnlyStaging.address,
    transport.bootOnlyStaging.address + transport.bootOnlyStaging.bytes));
});

test("four regions of art, seven sectors each from sector 600, generated from assets", () => {
  const { art } = levelSummary;
  assert.equal(art.sectorsPerRegion, 7);
  assert.equal(art.runs.length, 4);
  art.runs.forEach((run, index) => {
    assert.equal(run.region, index + 1);
    assert.equal(run.startSector, 600 + index * 7);
    const bytes = fs.readFileSync(build(run.file));
    assert.ok(bytes.length <= 7 * SECTOR_BYTES);
    assert.ok(atrSectors(run.startSector, 7).subarray(0, bytes.length).equals(bytes),
      `region ${index + 1}'s run on the disk is not the generated file`);
  });
  assert.equal(art.source, "assets/graphics/level-summary.json");
  // RE-POINTED (fix/smoke-2026-10-07 P3): the AI chatter lines left the art
  // runs with the summary's AI line (backlog: "AI chatter line: find a home").
  assert.equal(art.aiLinesSource, undefined);
  // The look changes per region: no two runs share a palette and a picture.
  const keys = art.runs.map((run) => fs.readFileSync(build(run.file)).subarray(0, 4 + 192 + 400)
    .toString("hex"));
  assert.equal(new Set(keys).size, 4, "two regions ship the same art");
});

// RE-POINTED (fix/smoke-2026-10-07 P3): the run no longer carries the four AI
// chatter lines (168 B) - the summary does not draw them - so the labels
// follow the picture at 596 (was 764), and no AI line's text is in any run.
test("an art run carries the palette, the glyphs, the picture and the labels, and no AI line", () => {
  const { art } = levelSummary;
  const run = fs.readFileSync(build(art.runs[0].file));
  const layout = art.layout;
  assert.deepEqual(layout, {
    palette: 0, glyphs: 4, glyphCount: 24, firstGlyphCode: 72,
    map: 196, mapRows: 10, labels: 596,
  });
  const aiSource = JSON.parse(fs.readFileSync(path.join(root, "assets/text/loader-ai-lines.json"), "utf8"));
  for (const summaryRun of art.runs) {
    const bytes = fs.readFileSync(build(summaryRun.file));
    for (const text of aiSource.lines) {
      assert.equal(bytes.indexOf(Buffer.from(text, "latin1")), -1,
        `region ${summaryRun.region}'s run still carries "${text}"`);
    }
  }
  // The labels are interface text from code (MIT), in the same run.
  const labels = run.subarray(layout.labels).toString("latin1");
  for (const label of ["SCORE", "KILLS", "ACCURACY", "TIME", "LIVES LOST", "BONUS",
    "GRADE", "BEST"]) {
    assert.ok(labels.includes(`${label}\u0000`), `the label ${label} is missing`);
  }
  // The picture uses only its own glyph codes (72-95, colour 3 through bit 7) or a blank.
  const map = run.subarray(layout.map, layout.map + 400);
  for (const code of map) {
    const base = code & 0x7f;
    assert.ok(code === 0 || (base >= 72 && base < 72 + layout.glyphCount),
      `the picture names code ${code}`);
  }
});

test("disk runs never overlap: levels, the capital restore, M5b's reservation, the summary", () => {
  const runs = [
    ...manifest.sectorReader.levels.map((level) => [`level ${level.id}`, level.startSector, 16]),
    ["capital restore", 512, 16],
    ["M5b reservation", 528, 56],
    ["M5b regions", 632, 64],
    // S5-1 (owner decision Q9): the regions' blocks, 4 sectors each from 696.
    ["S5 region blocks", 696, 16],
    // M6 (journal §BG): the VOID LANCE run's own four sectors.
    ["M6 lance run", 712, 4],
    ["summary code", levelSummary.code.startSector, levelSummary.code.sectors],
    ["save record", SAVE_SECTOR, 1],
    ...levelSummary.art.runs.map((run) => [`art ${run.region}`, run.startSector, 7]),
  ];
  for (const [nameA, startA, countA] of runs) {
    assert.ok(startA + countA - 1 <= 720, `${nameA} runs past the disk`);
    for (const [nameB, startB, countB] of runs) {
      if (nameA === nameB) continue;
      assert.ok(startA + countA <= startB || startB + countB <= startA,
        `${nameA} and ${nameB} overlap`);
    }
  }
  // RE-POINTED 2026-10-04 (M5b-S3, Q-S6): the reservation now holds the boss
  // code 528-543, the install 544-546 and region 1 547-555; the 28 sectors of
  // regions 2-4 (556-583) are still empty. The non-overlap above is unchanged.
  // RE-POINTED M5b-S4a-i (plan §5.13.4): 528-583 holds the boss code, the
  // install and slot C (547 on); the regions moved to 16 sectors each from 632
  // (632-695, a run of its own above). Region 1 is on the disk; regions 2-4
  // (648-695) are still empty, and so is the reservation past slot C.
  // RE-POINTED M5b-S4b (owner decision Q7, 2026-10-06): slot D's run (the
  // lasers, $1900) starts at 563, after slot C's 16-sector room, inside the
  // reservation; the reservation between slot C's end and 563, and past slot
  // D's end, is still empty.
  const slotCEnd = 547 + manifest.boss.slotC.sectors;
  const slotDEnd = 563 + manifest.boss.slotD.sectors;
  assert.ok(atrSectors(528, slotCEnd - 528).some((byte) => byte !== 0), "the boss is on the disk");
  assert.ok(atrSectors(563, manifest.boss.slotD.sectors).some((byte) => byte !== 0), "slot D is on the disk");
  assert.ok(atrSectors(slotCEnd, 563 - slotCEnd).every((byte) => byte === 0),
    "528-583 between slot C and slot D must stay empty");
  // RE-POINTED 2026-10-07 (M5b-S4b.5, owner decision: slot E): slot E's run
  // follows slot D's (sector 577); the reservation is empty past it.
  // RE-POINTED S5-1 (plan s5-boss-regions §3.4): slot E's run sits after slot
  // D's 14-sector room (577), not after its run - equal until S5-1, when the
  // look tail left slot D for slot F and slot D's run fell to 13 sectors; the
  // room between them is empty.
  const slotEStart = 563 + 14;
  const slotEEnd = slotEStart + manifest.boss.slotE.sectors;
  assert.equal(manifest.boss.runs.find((run) => run.name === "boss-slot-e").startSector, slotEStart);
  assert.ok(atrSectors(slotDEnd, slotEStart - slotDEnd).every((byte) => byte === 0),
    "the room between slot D's run and slot E's must stay empty");
  assert.ok(atrSectors(slotEStart, manifest.boss.slotE.sectors).some((byte) => byte !== 0), "slot E is on the disk");
  // RE-POINTED feat/m6-void-lance (journal §BD 6): the lance run sits at the
  // reservation's end (581-583); the room between slot E's run and it is empty.
  // RE-POINTED journal §BG (plan §6.3): the lance run left the reservation for
  // its own four sectors at the disk's free tail (712-715); the reservation is
  // empty past slot E again.
  const lance = manifest.boss.runs.find((run) => run.name === "boss-lance");
  assert.deepEqual([lance.startSector, lance.sectors], [712, manifest.boss.lance.sectors], "the lance run: the disk's free tail");
  assert.ok([4, 5, 6, 7].includes(lance.sectors), "seven sectors since M6 stage 1b's gauges (five at §BH, four at §BG)");
  assert.ok(atrSectors(slotEEnd, 584 - slotEEnd).every((byte) => byte === 0),
    "528-583 past slot E must stay empty");
  assert.ok(atrSectors(lance.startSector, lance.sectors).some((byte) => byte !== 0), "the lance run is on the disk");
  assert.ok(atrSectors(632, 16).some((byte) => byte !== 0), "region 1 is on the disk");
  // RE-POINTED S5-1 (owner decision Q10): regions 2-4 are on the disk as
  // copies of region 1, and every region's block at 696 + 4 x region.
  // RE-POINTED S5-2 (plan s5-boss-regions §4.2, owner answers Q3, Q6): a
  // copy takes its entry of assets/graphics/boss-regions/placeholders.json -
  // its fire block only, the finale's floor - so it is region 1's copy but
  // for the tables' byte 4 (band B's run from sector 5 of the region, the
  // tables at its byte 128): region 1 keeps 0, the copies their floor.
  const placeholders = JSON.parse(fs.readFileSync(
    path.join(root, "assets/graphics/boss-regions/placeholders.json"), "utf8")).regions;
  const FINALE_BYTE = 5 * 128 + 128 + 4;
  assert.equal(atrSectors(632, 16)[FINALE_BYTE], 0, "region 1 has a finale (owner answer Q6: off)");
  for (let region = 1; region < 4; region += 1) {
    // RE-POINTED S5-3 (feat/boss-region-3, the owner's answers of 2026-10-13):
    // region 3 is Siege Spine from its own draft, no longer a copy (its own
    // runs: tests/boss-region-3.test.mjs, tests/boss-overlay.test.mjs).
    // RE-POINTED feat/boss-region-4 (S5-4): region 4 is the Void Citadel from
    // its own draft (tests/boss-region-4.test.mjs, tests/boss-overlay.test.mjs).
    // RE-POINTED feat/boss-region-2 (S5-5, the owner's choice of 2026-10-15):
    // region 2 is the Bastion from its own draft (tests/boss-region-2.test.mjs,
    // tests/boss-overlay.test.mjs) - no region is a copy any more.
    if (region === 1 || region === 2 || region === 3) continue;
    const copy = Buffer.from(atrSectors(632 + region * 16, 16));
    assert.equal(copy[FINALE_BYTE], placeholders[String(region + 1)]?.fire?.finaleCooldown ?? 0,
      `region ${region + 1}'s finale floor is not its placeholder's`);
    copy[FINALE_BYTE] = 0;
    // RE-POINTED fix/boss-polish (owner decision AL 1): each region's theme
    // run carries its own boss title's records from byte $C0 (the run's
    // slack, scripts/boss-assets.mjs BOSS_TITLE_OFFSET); the rest stays region
    // 1's copy. The titles themselves: tests/boss-polish.test.mjs.
    const original = Buffer.from(atrSectors(632, 16));
    copy.fill(0, 0xc0, 0x100);
    original.fill(0, 0xc0, 0x100);
    assert.ok(copy.equals(original), `region ${region + 1} is region 1's copy`);
  }
  for (let region = 0; region < 4; region += 1) {
    assert.ok(atrSectors(696 + region * 4, 1).some((byte) => byte !== 0), `region ${region + 1}'s block is on the disk`);
  }
});

test("the stat hooks are operand-only in every full segment", () => {
  const source = fs.readFileSync(path.join(root, "src/main.s"), "utf8");
  for (const [name, value] of [["SECTOR_READER_STATS_FIGHTER", "A00C"],
    ["SECTOR_READER_STATS_CAPITAL", "A00F"], ["SECTOR_READER_STATS_KILL", "A012"],
    ["SECTOR_READER_STATS_DEBRIS_SHOT", "A015"], ["SECTOR_READER_STATS_DEBRIS_CONTACT", "A018"],
    ["SECTOR_READER_STATS_LIGHT_HIT", "A01B"]]) {
    assert.match(source, new RegExp(`^${name}\\s*= \\$${value}`, "m"), name);
  }
  const after = (label, lines) => source.slice(source.indexOf(`\n${label}:`) + 1)
    .split(/\r?\n/).slice(0, lines).join("\n");
  assert.match(after("publish_fighter_projectile_overlays", 32),
    /@fighter_window:\s*\n\s*jsr fighter_frame_pre_wait[\s\S]*?ldx #\$77\s*\n\s*jsr wait_frame_at_line/,
    "Option A performs fighter statistics before the fixed publication wait");
  // VS65-254: the window's call is fighter_frame_pre_wait, an operand-only re-point that runs the stats hook first, then the pre-fence PairShot map.
  assert.match(after("fighter_frame_pre_wait", 2), /^fighter_frame_pre_wait:\s*\n\s*jsr SECTOR_READER_STATS_FIGHTER/,
    "the pre-wait call runs the fighter statistics first");
  assert.match(after("render_launch_flashes_with_capital_debris", 5),
    /jsr SECTOR_READER_STATS_CAPITAL/);
  assert.match(after("add_archetype_score_tail", 12), /jmp SECTOR_READER_STATS_KILL/);
  assert.match(after("debris_shot_reward", 3), /jsr SECTOR_READER_STATS_DEBRIS_SHOT/);
  assert.match(after("debris_contact_destroyed", 3), /jsr SECTOR_READER_STATS_DEBRIS_CONTACT/);
  // The kernel: the publish vector, the PairShot Light hit and the kill refresh.
  const kernel = fs.readFileSync(path.join(root, "src/hybrid/light-kernel.s"), "utf8");
  assert.match(kernel, /light_kernel_vectors:\s*\n(?:\s*;[^\n]*\n)*\s*jmp light_publish/);
  assert.equal((kernel.match(/jsr WEAPON_ROLES_LIGHT_HIT/g) ?? []).length, 1,
    "only the PairShot hit reaches the weapon-role hook");
  const roles = fs.readFileSync(path.join(root, "src/hybrid/weapon-roles.s"), "utf8");
  assert.match(roles, /weapon_roles_light_hit:[\s\S]+?jmp stats_light_hit/);
  assert.match(kernel, /@touch:[\s\S]+?jsr ENEMY_LIGHT_HIT/,
    "the contact path stays on the original Light hit entry");
  assert.match(kernel, /light_destroyed:[\s\S]*?jsr SECTOR_READER_STATS_KILL[\s\S]*?jmp play_hit_sound/);
  // None of it moved a byte: the kernel and the full segments keep their sizes.
  // RE-POINTED 2026-10-07 (audit-hardening): the kernel's link also carries
  // the disk guard and the capital vector image now, in segments of their own
  // behind it; the kernel's own segment is what this pin protects.
  // RE-PINNED feat/interceptor-standoff (owner answer Q4, plan
  // interceptor-standoff §8.1): 771 -> 775 B, light_shot's call and X restore
  // (a lethal debris shot clobbered the PairShot loop's X). Not a stat hook.
  const kernelSegment = /^al\s+([0-9a-f]+)\s+\.__LIGHT_KERNEL_SIZE__$/im.exec(
    fs.readFileSync(build("light-kernel.lbl"), "utf8"));
  // RE-PINNED feat/interceptor-armour (owner answer F1 of 2026-10-12): 775 ->
  // 793 B, the survived hit's flash (start, shift, render, erase, resolver).
  // Not a stat hook.
  // L1 adds a 29-B placement pad; executable Light instructions stay the same.
  assert.equal(Number.parseInt(kernelSegment[1], 16), 822, "the Light kernel grew");
  assert.equal(manifest.broadsideRuntime.bytes, 6655, "BROADSIDE grew");
  // RE-PINNED 2026-10-10, fix/hardware-audio (docs/diagnostics/hardware-audio.md, F2): `lda #SKCTL_AUDIO / sta SKCTL` before the first menu, 5 B in ENTITY_CODE's cold start: the bound 13,621 -> 13,626; the stat hooks still add none.
  assert.ok(manifest.transportCapacity.initialBootContentBytes <= 13621 + 5,
    "a byte landed in the initial block (target 0 for this session)");
});

test("the grade thresholds are level data in the payload page", () => {
  const compiled = compileLevelFile(path.join(root, "assets/levels/level-01.json"));
  const block = compiled.pages.payload.subarray(184, 194);
  const source = JSON.parse(fs.readFileSync(path.join(root, "assets/levels/level-01.json"), "utf8"));
  const { accuracyPercent, timeSeconds, livesLost, bonusPerTier } = source.summary;
  assert.deepEqual([...block], [
    accuracyPercent[0], accuracyPercent[1],
    timeSeconds[0] & 0xff, timeSeconds[0] >> 8, timeSeconds[1] & 0xff, timeSeconds[1] >> 8,
    livesLost[0], livesLost[1],
    Number.parseInt(String(bonusPerTier), 16), 0,
  ]);
  const level = fs.readFileSync(build("level-1.bin")), own = JSON.parse(fs.readFileSync(path.join(root, "assets/levels/campaign-01.json"), "utf8")).summary; // RE-PINNED VS65-133: campaign L1's own thresholds
  assert.ok(level.subarray(0x500 + 184, 0x500 + 194).equals(Buffer.from([...own.accuracyPercent, ...own.timeSeconds.flatMap((s) => [s & 0xff, s >> 8]), ...own.livesLost, Number.parseInt(String(own.bonusPerTier), 16), 0])),
    "the image START GAME loads does not carry the thresholds");
});

test("a level whose thresholds cannot grade is refused by the compiler", () => {
  const base = JSON.parse(fs.readFileSync(path.join(root, "assets/levels/level-01.json"), "utf8"));
  const scratch = fs.mkdtempSync(path.join(root, "build", "summary-compile-"));
  try {
    for (const summary of [
      { ...base.summary, accuracyPercent: [80, 70] },
      { ...base.summary, accuracyPercent: [50, 101] },
      { ...base.summary, timeSeconds: [100, 200] },
      { ...base.summary, livesLost: [0, 1] },
      { ...base.summary, bonusPerTier: 100 },
    ]) {
      const file = path.join(scratch, "level-01.json");
      fs.writeFileSync(file, JSON.stringify({ ...base, summary }));
      assert.throws(() => compileLevelFile(file), /summary/, JSON.stringify(summary));
    }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
});

test("the stat block in zero page is the summary ABI's and no link claims it", () => {
  const abi = fs.readFileSync(path.join(root, "src/hybrid/level-summary-abi.inc"), "utf8");
  for (const [name, address] of [["STATS_SHOTS", "AC"], ["STATS_HITS", "AE"],
    ["STATS_KILLS", "B0"], ["STATS_END_HOLD", "B2"], ["SUMMARY_FRAMES", "B3"],
    ["STATS_BONUS", "B4"]]) {
    assert.match(abi, new RegExp(`^${name}\\s*= \\$${address}`, "m"), name);
  }
  const mainLabels = readLabels("void-strike-65.lbl");
  assert.ok(mainLabels.get("__ZP_LAST__") <= 0xa0, "main's ZEROPAGE reaches the summary block");
});

// Owner review of M5a-S2 (2026-10-03): START GAME keeps the old loader's
// identity. The top line is one copy in the sector reader - the interim
// screen of a session's first START GAME draws it, and the summary module
// draws the same record. RE-POINTED (fix/smoke-2026-10-07 P3): the AI lines
// left the art runs too (the test above); neither the reader nor the module
// carries one, as before.
test("ENGAGING ENEMY SECTOR is one record in the reader, reused by the module; no AI line in either", () => {
  const line = Buffer.from("ENGAGING ENEMY SECTOR", "ascii");
  const count = (image) => {
    let found = 0;
    for (let at = image.indexOf(line); at >= 0; at = image.indexOf(line, at + 1)) found += 1;
    return found;
  };
  const summaryImage = fs.readFileSync(build("level-summary.bin"));
  assert.equal(count(readerImage), 1, "the reader holds the line once");
  assert.equal(count(summaryImage), 0, "the module draws the reader's record, not a copy");
  assert.ok(Number.isInteger(readerLabels.get("sr_engaging_record")));
  const aiSource = JSON.parse(fs.readFileSync(path.join(root, "assets/text/loader-ai-lines.json"), "utf8"));
  for (const text of aiSource.lines) {
    const bytes = Buffer.from(text, "ascii");
    assert.equal(readerImage.indexOf(bytes), -1, "an AI line is back in the reader");
    assert.equal(summaryImage.indexOf(bytes), -1, "an AI line is in the module");
  }
  // The reader stays inside its 1,536 B; the window and the initial block
  // are pinned by the operand-only test above.
  assert.ok(manifest.sectorReader.freeBytes >= 0);
  // RE-PINNED 2026-10-04 (M5b-S3): 1,444 -> 1,316, the boss entry's resident
  // half (tests/basic-window-capacity.test.mjs has the breakdown).
  // RE-PINNED 2026-10-07 (audit-hardening, owner Q2): 1,316 -> 1,185, the
  // disk guard and the capital vector image behind the kernel.
  // RE-PINNED 2026-10-08 (feat/sector-flow, owner-accepted): 1,185 -> 1,022,
  // the Director's sector-flow verdicts in the C half.
  // RE-PINNED S5-1 (owner decision Q8): 1,022 -> 1,008, the boss entry's HUD
  // booster backup (14 B) as the Light kernel link's last segment.
  // RE-PINNED 2026-10-10 (feat/boss-escort-flow, owner decision AI): 1,008 ->
  // 965, the Director's escort clock (43 B) in the window's last segment.
  // RE-PINNED feat/interceptor-standoff (owner answer Q4): 965 -> 961,
  // light_shot's X restore in the Light kernel.
  // RE-PINNED feat/interceptor-standoff (owner answers Q1-Q3): 961 -> 978,
  // the standoff's tick and three sector-flow verdicts out of the window.
  // RE-PINNED feat/interceptor-standoff Phase B (owner answer Q2 of
  // 2026-10-12): 978 -> 941, the boss entry's read and records in the Light
  // kernel link, its head in PICKUP_CODE's tail.
  // RE-PINNED fix/boss-polish (plan boss-polish §8, owner decision AL 1): the WARNING screen's
  // "BOSS APPROACHING" record (19 B) out of the kernel's last segment, the 14-B
  // call that draws the region's title in: the kernel link 987 -> 982 B,
  // so the free tail 941 -> 946 (the other side of the same re-pin in
  // tests/basic-window-capacity.test.mjs and tests/level-buffer-16.test.mjs).
  // RE-PINNED feat/interceptor-armour (owner answers F1, H3 and placement C of
  // 2026-10-12): the kernel link 982 -> 957 B - the hit flash in the kernel
  // (+18 B), the boss entry's title, theme start and code read (once per
  // entry) out to every region's theme run (BOSS_ENTRY_COLD), the HUD booster
  // backup inlined into the head in PICKUP_CODE; the free tail 946 -> 971 (the other side of the same re-pin in
  // tests/basic-window-capacity.test.mjs and tests/level-buffer-16.test.mjs).
  // RE-PINNED feat/boss-banners (the owner's smoke of 2026-10-18: no WARNING
  // text screen at the boss entry): the screen's 11-B record (WARNING) out of
  // the kernel's last segment; the kernel link 957 -> 946 B, the tail 971 -> 982.
  // RE-PINNED VS65-38 (owner decision b): the deferred escort's 26 B in window C.
  assert.equal(manifest.residentCapacity.basicWindow.freeBytes, 1112, "the window moved"); // VS65-53: critic row 9's region-hue publisher, +9 B last in the window
  // RE-PINNED 2026-10-06, 13,621 -> 13,618: plasma FX B1.2 (docs/plans/plasma-fx.md §12): the break-up is main's again, its renderer one stage list with no per-fragment codes and no growth hold, so the initial block content is 13,618 B, 3 B under main's 13,621.
  // RE-PINNED 2026-10-10, fix/hardware-audio (docs/diagnostics/hardware-audio.md, F2): `lda #SKCTL_AUDIO / sta SKCTL` before the first menu, 5 B in ENTITY_CODE's cold start: 13,618 -> 13,623.
  // The asteroid hooks add 14 packed bytes and the initials drawer saves 11.
  assert.equal(manifest.transportCapacity.initialBootContentBytes, 12371, "the initial block moved"); // VS65-254: the PairShot map moved into the Light kernel (owner decision 2026-12-11 17:33) and the 29-B pre-fence pass sits in ENTITY_CODE's zero-filled C1 hole, so the ENTITY_CODE stream packs 32 B smaller (12,403 -> 12,371), same 97 sectors. VS65-251: the boss entry's ship-keeping blank (17 B of code in STARFIELD's C1 zero pad) packs 17 B larger (12,386 -> 12,403), same 97 sectors (the footer's 12 B leave 1 B). VS65-246: G5's exhaust cut (6 B of code for 6 B of STARFIELD's C1 zero pad) packs 6 B larger (12,380 -> 12,386), same 97 sectors. VS65-230 (owner decision 2026-12-09, VS65-228 G1): the debris bank's highlight pixels emitted in the hostile hue pack 3 B smaller (12,383 -> 12,380). VS65-192: the hostile debris art packs 1 B smaller (12,385 -> 12,384). VS65-166 P2: the region core's state and undo-list replay in STARFIELD's C1 hole pack +31 B; 12,385 B content, 31-B envelope, 97 sectors (VS65-158 C1: 12,354 B, 62 B). VS65-202: the undo list's two more entries in STARFIELD's hole pack 1 B smaller (12,384 -> 12,383).
});
