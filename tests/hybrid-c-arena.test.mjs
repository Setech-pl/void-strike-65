import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { unpackBroadsideLzss } from "../scripts/broadside-lzss.mjs";
import { installBootArtifact } from "../scripts/runtime-image.mjs";

// Roadmap 4.5M-M3: HYBRID_C_ARENA, one contiguous 832-B reusable runtime arena
// $7BD0-$7F0F for cc65 code, cc65 read-only data and assigned ca65 helpers.
// It replaces the temporary 243-B HYBRID_C_HEAVY window ($7E12-$7F04, roadmap
// 4.5a) and its 44-B transport tail in the 4.5M-M2 merged low-C/GLUE record.
// Its linked image is its own DFMC record whose final destination is $7BD0
// (direct landing: no hold, no publish copy). Roadmap 4.5c places the Heavy
// formation C (code + rodata) and its three ca65 lifecycle veneers here.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mainSource = fs.readFileSync(path.join(root, "src/main.s"), "utf8");
const abiSource = fs.readFileSync(path.join(root, "src/hybrid/c-asm-abi.s"), "utf8");
const directorConfig = fs.readFileSync(path.join(root, "cfg/encounter-director.cfg"), "utf8");
const chunkLoaderSource = fs.readFileSync(path.join(root, "scripts/chunk-loader.mjs"), "utf8");
const abiInclude = fs.readFileSync(path.join(root, "build/director-abi.inc"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "build/manifest.json"), "utf8"));
const arenaImage = fs.readFileSync(path.join(root, "build/encounter-director-code-arena.bin"));

const labels = new Map();
for (const file of ["build/void-strike-65.lbl", "build/encounter-director.lbl"]) {
  for (const line of fs.readFileSync(path.join(root, file), "utf8").split(/\r?\n/)) {
    const match = /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim());
    if (match && !labels.has(match[2])) labels.set(match[2], Number.parseInt(match[1], 16));
  }
}

const ARENA = 0x7bd0;
const ARENA_END = 0x7f10;
const CAPACITY = 832;
const MERGED_RECORD = 0x9b40;
const LOW_RESERVATION = 0xf8;
const GLUE_BYTES = 250;

test("HYBRID_C_ARENA is one contiguous 832-B arena at $7BD0-$7F0F", () => {
  assert.match(directorConfig,
    /HYBRID_C_ARENA_RAM: start = \$7BD0, size = \$0340, type = ro, file = %O/);
  for (const segment of ["HYBRID_ASM_ARENA", "HYBRID_C_ARENA", "HYBRID_C_ARENA_RODATA"]) {
    assert.match(directorConfig, new RegExp(`${segment}:\\s+load = HYBRID_C_ARENA_RAM, type = ro`));
  }
  assert.doesNotMatch(directorConfig, /^\s*HYBRID_C_HEAVY(_RAM)?:/m);
  assert.equal(labels.get("__HYBRID_C_ARENA_RAM_START__"), ARENA);
  assert.equal(labels.get("__HYBRID_C_ARENA_RAM_SIZE__"), CAPACITY);
  assert.equal(labels.get("__HYBRID_ASM_ARENA_RUN__"), ARENA);
  assert.equal(labels.get("__HYBRID_C_HEAVY_RUN__"), undefined);
  const arena = manifest.residentCapacity.arena;
  assert.deepEqual([arena.address, arena.endExclusive, arena.capacityBytes], [ARENA, ARENA_END, CAPACITY]);
  assert.equal(arena.usedBytes, arena.asmBytes + arena.codeBytes + arena.rodataBytes);
  assert.equal(arena.freeBytes, CAPACITY - arena.usedBytes);
  assert.equal(arena.usedBytes, arenaImage.length);
  assert.equal(manifest.residentCapacity.heavyWindow, undefined);
  // 4.5c: 1-B anchor + 19-B Heavy veneers, 339-B Heavy C, 33-B rodata.
  // 4.5d: + 51-B hostile glyph builder and table (moved from BROADSIDE), the
  // Bomber attack run, charge telegraph and hit flash C, 2-B longer start data.
  // RE-PINNED 2026-10-01 (recorded failures review, A15): build/manifest.json
  // residentCapacity.arena is 90 + 589 + 39 B with 114 B free (STATUS); it was
  // 71 + 504 + 39 with 218 free.
  // RE-PINNED 2026-10-01, roadmap 4.6 step 5 (plan §8.3): + 72 B of ca65 -
  // the hostile glyph builder's tail that lays the level's weapon looks over
  // the defaults (57 B) and the sky veneer (15 B). The C is unchanged.
  // RE-PINNED 2026-10-02, the rotate gate for Heavy break-ups
  // (docs/plans/m3-waves-heavy.md §9): + 7 B of C in
  // enemy_c_heavy_breakup_claim - the world_rotate_due call and its test; cc65
  // shares the parking tail with the token denial.
  // RE-PINNED feat/interceptor-standoff (owner answer Q3, plan
  // interceptor-standoff §3): + 21 B of C - director_c_arm_wave, the
  // afterCleared gate, moved out of the window's last segment so its
  // boot-loaded record keeps 11 sectors with the Interceptor's standoff.
  assert.deepEqual([arena.asmBytes, arena.codeBytes, arena.rodataBytes], [162,644,24]);
  assert.equal(arena.freeBytes, 2);
  assert.equal(labels.get("hybrid_arena_anchor"), ARENA);
  assert.equal(arenaImage[0], 0x60, "the anchor stays first");
  for (const veneer of ["enemy_recycle", "enemy_spawn_raiders", "heavy_publish_hull_colour"]) {
    const address = labels.get(veneer);
    assert.ok(address > ARENA && address < ARENA + arena.asmBytes, `${veneer} is an arena ca65 helper`);
  }
  // Link-time (ld65) and assembly-time (main.s) contracts.
  for (const pattern of [
    /\.assert __HYBRID_C_ARENA_RAM_START__ = \$7BD0, lderror/,
    /\.assert __HYBRID_C_ARENA_RAM_SIZE__ = 832, lderror/,
    /\.assert __HYBRID_C_ARENA_RAM_START__\+__HYBRID_C_ARENA_RAM_SIZE__ <= \$7F10, lderror/,
    /\.assert __HYBRID_ASM_ARENA_SIZE__\+__HYBRID_C_ARENA_SIZE__\+__HYBRID_C_ARENA_RODATA_SIZE__ <= __HYBRID_C_ARENA_RAM_SIZE__, lderror/,
  ]) assert.match(abiSource, pattern);
  assert.match(abiInclude, /HYBRID_C_ARENA_RUNTIME = \$7BD0\n/);
  assert.match(abiInclude, /HYBRID_C_ARENA_END = \$7F10\n/);
  assert.match(abiInclude, /HYBRID_C_ARENA_CAPACITY = 832\n/);
  assert.match(abiInclude, new RegExp(`HYBRID_C_ARENA_BYTES = ${arena.usedBytes}\\n`));
  assert.doesNotMatch(abiInclude, /HYBRID_C_HEAVY/);
  assert.match(mainSource, /\.assert HYBRID_C_ARENA_END <= PLAYFIELD_DLIST_A, error/);
  assert.match(mainSource, /\.assert HYBRID_C_ARENA_RUNTIME >= STARFIELD_STAGING\+STARFIELD_STAGING_BYTES, error/);
  // RE-PINNED M6 stage 1b: the lists' shared header follows the arena; list A after it.
  assert.match(mainSource, /PLAYFIELD_DLIST_HEADER = \$7F10/);
  const [streamA] = manifest.starfieldRuntime.streams;
  assert.ok(streamA.stagingEndExclusive <= ARENA);
});

test("the arena lands directly as its own DFMC record and is the only owner of its range", () => {
  const parsed = manifest.transportCapacity.manifest.parsed;
  const records = parsed.records;
  // RE-PINNED 2026-10-01 (recorded failures review, A15): 11 records, the arena record 649 B
  // packed in 6 sectors, and the transport figures of build/manifest.json
  // (13,621 B, envelope 75, 107 boot sectors, 208 in all). The limits on those
  // figures are held by tests/layout-d1.test.mjs "transport limits in force".
  assert.equal(records.length, 11, "the arena uses the record slot freed by 4.5M-M2");
  const arenaRecords = records.filter((record) =>
    record.finalDestination < ARENA_END && record.finalDestination + record.rawLength > ARENA);
  assert.equal(arenaRecords.length, 1);
  const [record] = arenaRecords;
  const arena = manifest.residentCapacity.arena;
  assert.equal(record.finalDestination, ARENA);
  assert.equal(record.rawLength, arena.usedBytes);
  assert.equal(record.type, 1);
  assert.equal(record.destination, 0x8100);
  assert.deepEqual([arena.transport.startSector, arena.transport.sectors, arena.transport.rawBytes,
    arena.transport.packedBytes], [record.startSector, record.sectorCount, record.rawLength,
    record.packedLength]);
  assert.deepEqual(arena.ownersInArena.map(({ start, endExclusive }) => [start, endExclusive]),
    [[ARENA, ARENA + arena.usedBytes]]);
  // The ATR record decodes to the linked image.
  const atr = fs.readFileSync(path.join(root, "dist/void-strike-65.atr")).subarray(16);
  const offset = (record.startSector - 1) * 128;
  assert.ok(unpackBroadsideLzss(atr.subarray(offset, offset + record.packedLength)).equals(arenaImage));
  for (const artifact of ["atr"]) {
    const memory = new Uint8Array(0x10000).fill(0xa5);
    installBootArtifact(memory, root, artifact);
    assert.ok(Buffer.from(memory.subarray(ARENA, ARENA + arenaImage.length)).equals(arenaImage),
      `${artifact} lands the arena image at $7BD0`);
    assert.ok(memory.subarray(ARENA + arenaImage.length, ARENA_END).every((byte) => byte === 0xa5),
      `${artifact} writes nothing else into the arena`);
  }
  // A full arena of pseudo-random bytes still fits the stage-2 LZ staging.
  assert.ok(arena.worstCaseFullArenaSectors * 128 <= 0x1954);
  assert.match(chunkLoaderSource, /\[0x7bd0, 0x7f10\]/);
  // 4.5M-M3 measured: 8 records, 178 transport sectors, initial block unchanged.
  // Emitter-independent hostile shots: ENTITY_CODE −27 B (−25 B packed).
  // 4.5c Bomber: arena record 355 B packed / 3 sectors; 180 transport sectors.
  // 4.5d enemy identity: arena record 558 B packed / 5 sectors; 182 transport sectors.
  // Roadmap 4.6 step 5: 649 -> 712 B packed, still 6 sectors (35 B spare).
  // Heavy break-up rotate gate (2026-10-02, m3-waves-heavy.md §9): 712 -> 719
  // B packed, still 6 sectors (28 B spare).
  // feat/interceptor-standoff (owner answer Q3): + director_c_arm_wave, 719
  // -> 740 B packed, still 6 sectors (7 B spare).
  assert.deepEqual([record.packedLength, record.sectorCount], [698,6]); // VS65-230: the hostile shot glyphs lose their highlight tips, 1 B shorter packed. VS65-50: the arena record packs 1 B shorter. VS65-185: bomber_colour reads the level's ramp (an address, not the 6-B table): 2 B shorter packed, still 6 sectors
  // Death-frame deferral (2026-09-17): player_dying_tick adds 18 B to ENTITY_CODE.
  // Debris score (2026-09-18): add_debris_score plus its call adds 21 B to
  // ENTITY_CODE; BROADSIDE, the arena and the sector counts are unchanged.
  // Debris contact score (2026-09-18): the ENTITY_CODE tail was down to 1 B
  // before the DIRECTOR_C_PRE record at $9D5E, so the second award site is a
  // 3-B prologue in BROADSIDE's reserved tail (6 B -> 3 B free) instead.
  // ENTITY_CODE is size-neutral; the initial block packs 1 B larger, so the
  // envelope absorbs it (13 -> 12 B) and every sector count holds.
  // RE-PINNED 2026-10-06, 13,621 -> 13,618: plasma FX B1.2 (docs/plans/plasma-fx.md §12): the break-up is main's again, its renderer one stage list with no per-fragment codes and no growth hold, so the initial block content is 13,618 B, 3 B under main's 13,621.
  // RE-PINNED 2026-10-10, fix/hardware-audio (docs/diagnostics/hardware-audio.md, F2): `lda #SKCTL_AUDIO / sta SKCTL` before the first menu, 5 B in ENTITY_CODE's cold start: 13,618 -> 13,623, the envelope 78 -> 73 B; the sector count holds.
  // L1 menu run removes boot content; compressed pads restore the ENTITY address profile.
  // The asteroid hooks add 14 packed bytes and the initials drawer saves 11.
  assert.equal(manifest.transportCapacity.initialBootContentBytes, 12371); // VS65-254: the PairShot map moved into the Light kernel (owner decision 2026-12-11 17:33) and the 29-B pre-fence pass sits in ENTITY_CODE's zero-filled C1 hole, so the ENTITY_CODE stream packs 32 B smaller (12,403 -> 12,371), same 97 sectors. VS65-251: the boss entry's ship-keeping blank (17 B of code in STARFIELD's C1 zero pad) packs 17 B larger (12,386 -> 12,403), same 97 sectors (the footer's 12 B leave 1 B). VS65-246: G5's exhaust cut (6 B of code for 6 B of STARFIELD's C1 zero pad) packs 6 B larger (12,380 -> 12,386), same 97 sectors. VS65-230 (owner decision 2026-12-09, VS65-228 G1): the debris bank's highlight pixels emitted in the hostile hue pack 3 B smaller (12,383 -> 12,380). VS65-192: the hostile debris art packs 1 B smaller (12,385 -> 12,384). VS65-166 P2: the region core's state and undo-list replay in STARFIELD's C1 hole pack +31 B; 12,385 B content, 31-B envelope, 97 sectors (VS65-158 C1: 12,354 B, 62 B). VS65-202: the undo list's two more entries in STARFIELD's hole pack 1 B smaller (12,384 -> 12,383).
  // The envelope 75 -> 78 B with the same 3 B, then 78 -> 73 with F2's 5 B;
  // the sector count holds.
  assert.equal(manifest.transportCapacity.initialBootEnvelopeBytes, 45); // VS65-254: content 12,403 -> 12,371 B (the PairShot map in the Light kernel, owner decision 2026-12-11 17:33), envelope 13 -> 45, same 97 sectors. VS65-251: the boss entry's ship-keeping blank, content 12,386 -> 12,403 B, envelope 30 -> 13. VS65-246: the exhaust cut, content 12,380 -> 12,386 B, envelope 36 -> 30. VS65-230: content 12,383 -> 12,380 B, envelope 33 -> 36. VS65-202: content 12,384 -> 12,383 B, envelope 32 -> 33. VS65-192: content 12,385 -> 12,384 B, envelope 31 -> 32. VS65-166 P2: the region core's state and undo-list replay in STARFIELD's C1 hole pack +31 B; 12,385 B content, 31-B envelope, 97 sectors (VS65-158 C1: 12,354 B, 62 B).
  assert.equal(manifest.transportCapacity.initialBootSectors, 97);
  // RE-PINNED 2026-10-01, roadmap 4.6 step 5 (plan §8.3): 208 -> 209. The
  // code window's C half took the one extension sector budget-1.0 M2 granted
  // the payload (record 8, 8 -> 9 sectors); this record did not move, and the
  // initial block above is unchanged.
  // RE-PINNED 2026-10-04 (M5b-S3, plan §5.11.1): 209 -> 211. The boss entry
  // bought one sector in the window record (its resident half) and one in the
  // pickup record (HYBRID_C_SECTOR's gate); this record and the initial block
  // did not move.
  // RE-PINNED 2026-10-07 (audit-hardening, owner Q2): 211 -> 212, the disk
  // guard's sector in the Light kernel's record.
  // RE-PINNED 2026-10-08 (feat/sector-flow, owner-accepted +163 B of window):
  // Moving the pickup masks out of L1 saves one packed disk sector.
  // RE-PINNED VS65-27 (light smoothing R1): 212 -> 213, the Light kernel's
  // record grew past its exactly full 8th sector (boot frontend 1,402).
  // RE-PINNED VS65-33: 213 -> 212, LIFE left that record for the level image.
  assert.equal(manifest.transportCapacity.totalTransportSectors, 209); // RE-PINNED VS65-254: 208 -> 209, the Light kernel's record 8 -> 9 sectors (the pre-fence PairShot map, owner decision 2026-12-11 17:33; boot stays 97). RE-PINNED VS65-198: 207 -> 208, the BROADSIDE record (allied cap colour)
  // v0.4.0: existing LZ decoding saves one reader transport sector.
  assert.equal(parsed.totalOccupiedSectors, 209); // VS65-254: the Light record +1 sector.
});

test("the temporary Heavy window transport is retired without moving any address", () => {
  const records = manifest.transportCapacity.manifest.parsed.records;
  const merged = records.find((record) => record.finalDestination === MERGED_RECORD);
  // The merged low-C/GLUE record carries no Heavy tail any more.
  assert.equal(merged.rawLength, LOW_RESERVATION + GLUE_BYTES);
  const transport = fs.readFileSync(
    path.join(root, "build/encounter-director-code-low-transport.bin"));
  const glue = fs.readFileSync(path.join(root, "build/integration-glue.bin"));
  assert.equal(transport.length, LOW_RESERVATION + GLUE_BYTES);
  assert.ok(transport.subarray(LOW_RESERVATION).equals(glue));
  const relocation = manifest.encounterDirector.coldRecordRelocation;
  assert.deepEqual(relocation.mergedRecord.layout.map(({ part }) => part), ["low-C", "GLUE"]);
  assert.equal(relocation.heavyTransportCapacityBytes, undefined);
  // No publish copy: the label is gone; its 14 B and the 3-B tail-jump became
  // padding in place, so the prefix boundary and every later address hold.
  assert.equal(labels.get("hybrid_c_heavy_publish"), undefined);
  assert.doesNotMatch(mainSource,
    /^hybrid_c_heavy_publish:|jmp hybrid_c_heavy_publish|HYBRID_C_HEAVY_(RUNTIME|STAGING|CAPACITY|TRANSPORT_BYTES|BYTES)/m);
  assert.equal(labels.get("resident_runtime_suffix"), 0x21c1, "prefix size unchanged");
  assert.equal(labels.get("stage_glue_holding"), 0x21c1);
  assert.equal(labels.get("hostile_weapon_step_masks"), 0x21bb);
  assert.equal(labels.get("publish_director_abi"), 0x21cf);
  assert.match(mainSource,
    /bne @hold_glue\n\s+rts\n\s+\.if DIRECTOR_ABI_BYTES > 0\n(\s+;[^\n]*\n)*\s+\.res 2\n\s+\.endif/);
  assert.match(mainSource,
    /jsr broadside_unpack_command\n\s+jmp stage_glue_holding\s+; GLUE hold\n/);
});
