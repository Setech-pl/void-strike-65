import fs from "node:fs";
import {loadCheckedL2} from "./sio-fixture.mjs";
import path from "node:path";
import { parseAtr } from "./formats.mjs";
import { loadChunkFixture } from "./chunk-loader.mjs";
import { unpackBroadsideLzss } from "./broadside-lzss.mjs";

function invariant(condition, message) {
  if (!condition) throw new Error(message);
}

// Expected checked L2 image immediately after INIT, before capital entry.
// The disk bytes still own every other byte, including the protected reserve.
export function installedL2Image({ image, l2Address, l2Labels, levelImage, levelAddress, dock, dockLabels }) {
  const expected = Buffer.from(image);
  const flags = dock ? levelImage[dock.descriptorAddress - levelAddress] : 0;
  if (!flags) return expected;
  const relative = name => l2Labels.get(name) - l2Address;
  const slot = flags >> 4;
  if (slot) {
    const start = dock.recipeAddress - levelAddress;
    levelImage.copy(expected, relative("l2_recipes") + (slot - 1) * dock.recipeBytes,
      start, start + dock.recipeBytes);
  }
  if (flags & 15) {
    expected[relative("l2_dock_boundary")] = 0x4c;
    for (const [offset, symbol] of [[relative("l2_dock_boundary"), "dock_boundary"],
      [relative("l2_enter_call"), "dock_enter"], [relative("l2_draw_call"), "dock_row"],
      [0x1c, "dock_leave"]]) {
      expected.writeUInt16LE(dockLabels.get(symbol), offset + 1);
    }
  }
  return expected;
}

// `buildDirectory` defaults to the default build's. A review variant owns its
// whole build directory (scripts/build.mjs, owner decision 2026-09-28), so a
// harness that installs a variant - the level 2 probe of roadmap 4.6 step 3 -
// names that directory instead.
export function loadRuntimeSegments(rootDirectory,
  buildDirectory = path.join(rootDirectory, "build")) {
  const manifest = JSON.parse(fs.readFileSync(
    path.join(buildDirectory, "manifest.json"), "utf8",
  ));
  const directorCodeRuntimes = manifest.directorCodeRuntimes ??
    (manifest.directorCodeRuntime == null ? [] : [{
      ...manifest.directorCodeRuntime,
      name: "encounterDirectorCode",
      file: "encounter-director-code.bin",
    }]);
  const definitions = [
    ["resident", "resident-runtime.bin", manifest.residentRuntime.runAddress,
      manifest.residentRuntime.rawBytes],
    // L1: frontend tables are present only after the checked menu run. These
    // isolated readers model the menu phase; gameplay fixtures may overwrite
    // this same RAM when they install a boss image.
    ...(manifest.overlays?.runs?.find(({ name }) => name === "menu-data") == null ? [] : [
      ["menuData", "menu-overlay.bin",
        manifest.overlays.runs.find(({ name }) => name === "menu-data").destination,
        manifest.overlays.runs.find(({ name }) => name === "menu-data").bytes],
    ]),
    // The ADR-003 splash blob: boot-only code at $0500-$06FF that both stage-2
    // entries copy there before start, so every runtime harness must place it
    // or the loader hold and its DLI run into $00.
    ...(manifest.transportCapacity?.bootSplash == null ? [] : [
      ["bootSplash", "boot-splash.bin", manifest.transportCapacity.bootSplash.runAddress,
        manifest.transportCapacity.bootSplash.bytes],
    ]),
    ["starfield", "starfield-runtime.bin", manifest.starfieldRuntime.runAddress,
      manifest.starfieldRuntime.bytes],
    ["broadside", "broadside-runtime.bin", manifest.broadsideRuntime.runAddress,
      manifest.broadsideRuntime.bytes],
    ["a2Kernel", "a2-kernel-runtime.bin", manifest.a2Kernel.runAddress,
      manifest.a2Kernel.bytes],
    ["entityCode", "entity-code-runtime.bin", manifest.entityEffects.codeRunAddress,
      manifest.entityEffects.codeBytes],
    ["pickupPhaseRuntime", "weapon-pickup-phase-runtime.bin",
      manifest.entityEffects.pickupPhaseBankAddress,
      manifest.entityEffects.pickupPhaseRuntimeBytes],
    // Music v2 §1.4: the gameplay music player is code inside the per-level
    // image. The level buffer holds it from START GAME onwards on both media,
    // so every runtime harness must place it or each music call runs into $00.
    ...(manifest.gameplayMusic?.placement == null ? [] : [
      ["gameplayMusic", manifest.gameplayMusic.placement.file,
        manifest.gameplayMusic.placement.blockAddress,
        manifest.gameplayMusic.placement.blockBytes],
    ]),
    // Hull set v1 step 2: the level's enemy hull style is the second block in
    // the per-level image. publish_level_hull_style reads it at gameplay start,
    // so every runtime harness must place it or the charset is published from
    // whatever the harness left at $A880.
    ...(manifest.capitalHulls?.levelBlock == null ? [] : [
      ["levelHullBlock", manifest.capitalHulls.levelBlock.file,
        manifest.capitalHulls.levelBlock.blockAddress,
        manifest.capitalHulls.levelBlock.blockBytes],
    ]),
    // VS65-33: LIFE and the Light kill routines ride the per-level image in
    // its two holes, so every runtime harness must place them too.
    ...(manifest.lightKernel?.levelTails ?? []).map((tail) =>
      [`lightKernelLevel${tail.name}`, tail.file, tail.address, tail.fileBytes]),
    // Roadmap 4.6 step 2: the LevelDef core page is the Director's schedule.
    // It is the third block of the per-level image, and like the music player
    // and the hull block it is present in RAM from START GAME onwards on both
    // media - so every runtime harness must place it, or director_c_init reads
    // whatever the harness left at the core address and fails its magic check.
    ...(manifest.levelDef?.core == null ? [] : [
      ["levelCore", manifest.levelDef.core.file,
        manifest.levelDef.core.blockAddress, manifest.levelDef.core.blockBytes],
    ]),
    // Roadmap 4.6 step 4: the HullGeometry page. The capital resolvers read
    // its module sequences and the phase machine its phase starts, so a
    // harness without it would traverse a hull of zeros.
    // Roadmap 4.6 step 5: the payload page. The Light install copies its
    // looks and the hostile glyph builder its weapon looks, so a harness
    // without it would install zeros wherever a level authors a variant.
    ...(manifest.levelDef?.payload == null ? [] : [
      ["levelPayload", manifest.levelDef.payload.file,
        manifest.levelDef.payload.blockAddress, manifest.levelDef.payload.blockBytes],
    ]),
    ...(manifest.levelDef?.geometry == null ? [] : [
      ["levelGeometry", manifest.levelDef.geometry.file,
        manifest.levelDef.geometry.blockAddress, manifest.levelDef.geometry.blockBytes],
    ]),
    ...(manifest.encounterDirector?.enabled === true ? [
      ["integrationGlue", "integration-glue.bin", manifest.integrationGlue.finalAddress,
        manifest.integrationGlue.bytes],
      ...directorCodeRuntimes.map((runtime) => [
        `encounterDirectorCode-${runtime.name}`,
        runtime.file,
        runtime.runAddress,
        runtime.bytes,
      ]),
      ["encounterDirector", "encounter-director.bin", manifest.directorRuntime.runAddress,
        manifest.directorRuntime.bytes],
      ["capitalPlayerCollision", "capital-player-collision.bin",
        manifest.capitalPlayerCollisionRuntime.runAddress,
        manifest.capitalPlayerCollisionRuntime.bytes],
      // The separately linked Light composite is resident in MAIN after L1.
      ...(manifest.lightKernel == null ? [] : [
        ["lightKernel", "light-kernel.bin",
          manifest.lightKernel.address, manifest.lightKernel.bytes],
      ]),
      // M5a-S2: the level-summary stat hooks are the reader's, reached from
      // the kernel and from main through its fixed vectors at $A00C-$A01B, so
      // the reader is resident for every runtime harness too.
      ...(manifest.sectorReader == null ? [] : [
        ["sectorReader", "sector-reader.bin", manifest.sectorReader.address,
          manifest.sectorReader.bytes],
      ]),
      ...(manifest.residentCapacity?.window == null ? [] : [
        ["residentWindow", "resident-window-runtime.bin",
          manifest.residentCapacity.window.address,
          manifest.residentCapacity.window.usedBytes],
      ]),
    ] : []),
  ];
  const segments = definitions.map(([name, fileName, start, expectedBytes]) => {
    const data = fs.readFileSync(path.join(buildDirectory, fileName));
    invariant(data.length === expectedBytes,
      `${name} runtime image is ${data.length} B; expected ${expectedBytes} B`);
    return { name, start, end: start + data.length - 1, data };
  });
  return { manifest, segments };
}

export function installRuntimeSegments(memory, rootDirectory, buildDirectory) {
  invariant(memory.length >= 0x10000, "Runtime memory must cover the 6502 address space");
  const runtime = loadRuntimeSegments(rootDirectory, buildDirectory);
  for (const segment of runtime.segments) memory.set(segment.data, segment.start);
  const directory = buildDirectory ?? path.join(rootDirectory, "build");
  loadCheckedL2(memory, rootDirectory, directory, runtime.manifest);
  // Owner decision 2026-11-19 reordered campaign level 1 (two SPACE sectors
  // before the capital). The runtime harnesses poke level-01.json's own route
  // (its capital in sector 1), as the CPU gate replays it, so the default
  // build's reference image replaces the checked load's level 1.
  const reference = path.join(directory, "level-1-reference.bin");
  if (fs.existsSync(reference)) {
    memory.set(fs.readFileSync(reference), runtime.manifest.sectorReader.levelBuffer.address);
  }
  // Isolated gameplay fixtures start after the reader's checked overlay load.
  const campaign = runtime.manifest.campaign?.module;
  if (campaign) memory.set(fs.readFileSync(path.join(directory, campaign.file)), campaign.address);
  return runtime;
}

// Reconstruct the bytes present immediately before the common runtime
// expansion path: the ATR keeps only the dynamic initial block at $2000 and
// stages each validated extension sector image at its manifest-controlled
// boot-only address. The ATR is the only published medium (owner decision,
// 2026-09-30), so it is the only artifact a harness can install.
export function installBootArtifact(memory, rootDirectory, artifact = "atr") {
  invariant(memory.length >= 0x10000, "Boot memory must cover the 6502 address space");
  const manifest = JSON.parse(fs.readFileSync(
    path.join(rootDirectory, "dist", "void-strike-65-manifest.json"), "utf8",
  ));
  invariant(artifact === "atr", `Unknown boot artifact ${artifact}`);
  const { body } = parseAtr(fs.readFileSync(
    path.join(rootDirectory, "dist", "void-strike-65.atr"),
  ));
  const initialBytes = manifest.transportCapacity.initialBootBytes;
  memory.set(body.subarray(0, initialBytes), manifest.loadAddress);
  if (manifest.encounterDirector?.enabled === true) {
    loadChunkFixture({
      atrBody: body,
      manifest: manifest.transportCapacity.manifest.parsed,
      memory,
      unpackLz: unpackBroadsideLzss,
      // L1: the real stage 2 holds record 9 until unpack_loader_bitmap tails
      // into publish_light_record. Do not decode over MAIN's packed source.
      heldRecords: manifest.lightKernel?.address === 0x3643
        ? [{ finalDestination: 0x3643, address: 0x0c00, capacity: 0x0500 }] : [],
    });
    return { manifest, requiresBroadsideUnpack: false };
  }
  const chunk = manifest.broadsideRuntime.externalChunk;
  const sectorOffset = (chunk.startSector - 1) * 128;
  memory.set(body.subarray(sectorOffset, sectorOffset + chunk.transportBytes),
    chunk.stagingAddress);
  return { manifest, requiresBroadsideUnpack: true };
}

// PUBLISH THE ENEMY PROFILE THE ADMISSION PATH WOULD HAVE PUBLISHED.
//
// ENEMY_PROFILE_SCORE_BCD is a C global in HYBRID_C_STATE, written by
// heavy_publish_profile (src/c/lifecycle.c) when a Heavy formation is admitted
// and read by add_archetype_score_tail (src/main.s) when a kill scores. A
// harness that pokes ENEMY_* directly and calls an ASM routine never admits
// anything through C, so the byte was never written -- and it sits inside the
// $8100 GLUE hold, which boot-only A2 staging passes through. Every "score"
// assertion in these isolation traces was therefore reading a LEFTOVER STAGING
// BYTE, and the values they pin are what that byte happened to be: $0A at main
// 2c4c193, which in decimal mode normalises to exactly the $10 the roster
// authors, which is why it looked right.
//
// MEASURED 2026-09-28: shortening the packed stream by 26 B (the pickup
// capsule's move to PLAYER3) moved that byte to $2F, and five tests across four
// files changed their expected scores by +$25 each, with no runtime change
// whatsoever. The correction is the observer, not the assertion: publishing the
// authored score leaves every existing expectation byte-for-byte true, because
// BCD $0A and $10 add identically, and makes it true for the right reason.
//
// All three roster entries score $10; a harness that selects another roster
// must republish this byte itself.
// VS65-33: what START GAME's level read leaves in the level image's two LIFE
// holes (LIFE and the Light kill routines), for a harness that boots the ATR
// but reads no level.
export function installLevelTails(memory, rootDirectory, buildDirectory) {
  const directory = buildDirectory ?? path.join(rootDirectory, "build");
  const manifest = JSON.parse(fs.readFileSync(path.join(directory, "manifest.json"), "utf8"));
  for (const tail of manifest.lightKernel?.levelTails ?? []) {
    memory.set(fs.readFileSync(path.join(directory, tail.file)), tail.address);
  }
}

export function publishEnemyProfileScore(memory, rootDirectory) {
  const abi = fs.readFileSync(
    path.join(rootDirectory, "build", "director-abi.inc"), "utf8");
  const address = /^ENEMY_PROFILE_SCORE_BCD = \$([0-9A-Fa-f]{4})$/m.exec(abi);
  if (address === null) {
    throw new Error("build/director-abi.inc has no ENEMY_PROFILE_SCORE_BCD");
  }
  const roster = fs.readFileSync(
    path.join(rootDirectory, "build", "enemy-roster.inc"), "utf8");
  const scores = /\.macro EMIT_ENEMY_SCORES\s*\n\s*\.byte ([^\n]+)/.exec(roster);
  if (scores === null) {
    throw new Error("build/enemy-roster.inc has no EMIT_ENEMY_SCORES");
  }
  memory[parseInt(address[1], 16)] =
    parseInt(scores[1].split(",")[0].trim().replace("$", ""), 16);
}

export function readRuntimeBytes(rootDirectory, address, length) {
  invariant(Number.isInteger(address) && Number.isInteger(length) && length >= 0,
    "Runtime byte range must use non-negative integer addresses and lengths");
  const { segments } = loadRuntimeSegments(rootDirectory);
  const segment = segments.find(({ start, end }) =>
    address >= start && address + length - 1 <= end);
  invariant(segment,
    `Runtime address $${address.toString(16)} + ${length} B is outside assembled segments`);
  return segment.data.subarray(address - segment.start, address - segment.start + length);
}
