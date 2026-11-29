import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { Nmos6502 } from "../scripts/nmos6502.mjs";
import { installRuntimeSegments } from "../scripts/runtime-image.mjs";
import {
  compileStarfield,
  composeStarfield,
  createStarfieldState,
  loadStarfieldDefinition,
  renderStarfieldCa65Include,
  setStarfieldFullWidth,
  starfieldGeometry,
  stepStarfieldFrame,
  stepStarfieldWorld,
} from "../scripts/starfield.mjs";

const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, "..");
const asset = compileStarfield(loadStarfieldDefinition(
  path.join(root, "assets", "graphics", "starfield.json")));
const source = fs.readFileSync(path.join(root, "src", "main.s"), "utf8");
const generated = fs.readFileSync(path.join(root, "build", "starfield.inc"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "build", "manifest.json"), "utf8"));
const labels = new Map(fs.readFileSync(path.join(root, "build", "void-strike-65.lbl"), "utf8")
  .split(/\r?\n/)
  .map((line) => /^al\s+([0-9a-f]+)\s+\.?([^\s]+)$/i.exec(line.trim()))
  .filter(Boolean)
  .map((match) => [match[2], Number.parseInt(match[1], 16)]));

function runRoutine(memory, name) {
  const cpu = new Nmos6502(memory);
  const stop = 0x7fff;
  cpu.push((stop - 1) >>> 8);
  cpu.push((stop - 1) & 0xff);
  cpu.pc = labels.get(name);
  assert.ok(Number.isInteger(cpu.pc), `missing linked routine ${name}`);
  for (let steps = 0; steps < 100_000 && cpu.pc !== stop; steps += 1) cpu.step();
  assert.equal(cpu.pc, stop, `${name} did not return`);
  return cpu.cycles;
}

function createRuntime() {
  const memory = new Uint8Array(0x10000);
  installRuntimeSegments(memory, root);
  runRoutine(memory, "init_playfield_row_table");
  runRoutine(memory, "init_starfield_state");
  memory[labels.get("CAPITAL_SECTOR_STATE")] = 7;
  return memory;
}

function ringEvent(memory) {
  memory[labels.get("STAR_NEAR_RING_ADVANCED")] |= 1;
  return runRoutine(memory, "rotate_playfield_rows");
}

function renderedWhiteAddresses(memory) {
  const result = [];
  for (let slot = 0; slot < asset.nearLayer.population; slot += 1) {
    const row = memory[labels.get("STAR_NEAR_ROW") + slot];
    const column = memory[labels.get("STAR_NEAR_COLUMN") + slot];
    let address;
    if (row === 0) {
      address = 0x4028 + column;
    } else {
      const table = row - 1;
      address = memory[labels.get("PLAYFIELD_ROW_LO") + table] |
        memory[labels.get("PLAYFIELD_ROW_HI") + table] << 8;
      address += column;
    }
    result.push(address);
  }
  return result;
}

function countWhiteCells(memory) {
  const divider = memory.subarray(0x4028, 0x4028 + 40);
  const ring = memory.subarray(0x8140, 0x8140 + 27 * 40);
  return [...divider, ...ring].filter((code) =>
    code === asset.nearLayer.glyphs[0].screenCode).length;
}

function publish(memory) {
  const erase = runRoutine(memory, "erase_dynamic_near_star_overlays");
  const phase = runRoutine(memory, "publish_dynamic_near_star_phase");
  const render = runRoutine(memory, "render_dynamic_near_star_overlays");
  return { erase, phase, render };
}

test("asset and generated include define one four-point white-only layer", () => {
  assert.deepEqual({
    farRepresentation: asset.farLayer.representation,
    farPopulation: asset.farLayer.population,
    farPatternBytes: asset.farLayer.pattern.bytes.length,
    farGlyphs: asset.farLayer.glyphs.length,
    nearRepresentation: asset.nearLayer.representation,
    nearPopulation: asset.nearLayer.population,
    nearSpeed: asset.nearLayer.speedPixelsPerFrame,
    glyphBytes: asset.glyphBytes.length,
    stateBytes: asset.stateBytes,
  }, {
    farRepresentation: "disabled",
    farPopulation: 0,
    farPatternBytes: 0,
    farGlyphs: 0,
    nearRepresentation: "sparse-dynamic",
    nearPopulation: 4,
    nearSpeed: 1,
    glyphBytes: 8,
    stateBytes: 18,
  });
  assert.equal(generated, renderStarfieldCa65Include(asset));
  assert.deepEqual(asset.glyphs.map(({ screenCode }) => screenCode), [1]);
  assert.equal(asset.nearLayer.colourRegister, "COLPF0");
  assert.deepEqual(asset.nearLayer.glyphs[0].bytes, [16, 0, 0, 0, 0, 0, 0, 0]);
});

test("host model advances white stars exactly one scanline per PAL frame", () => {
  let state = createStarfieldState(asset);
  const initialRows = state.dynamicNear.map(({ row }) => row);
  for (let frame = 1; frame <= 64; frame += 1) {
    state = stepStarfieldFrame(asset, state);
    assert.equal(state.nearPhase, frame % 8);
    assert.deepEqual(state.dynamicNear.map(({ row }) => row),
      initialRows.map((row) => (row + Math.floor(frame / 8)) % 28));
    assert.equal([...composeStarfield(asset, state)].filter(Boolean).length, 4);
  }
});

test("background reconstruction and ring recycling contain no blue or orphan star bytes", () => {
  for (const fullWidth of [false, true]) {
    let state = setStarfieldFullWidth(createStarfieldState(asset), fullWidth);
    for (let step = 0; step < 112; step += 1) {
      state = stepStarfieldWorld(asset, state);
      assert.equal([...state.near].filter(Boolean).length, 0);
      assert.equal([...composeStarfield(asset, state)].filter(Boolean).length,
        fullWidth ? 0 : 4);
    }
  }
});

test("all four coarse/ring combinations preserve exact physical addresses", () => {
  for (const { name, phaseBefore, rotate, expectedFlags } of [
    { name: "no coarse, no ring", phaseBefore: 0, rotate: false, expectedFlags: 0 },
    { name: "coarse only", phaseBefore: 7, rotate: false, expectedFlags: 2 },
    { name: "ring only", phaseBefore: 0, rotate: true, expectedFlags: 1 },
    { name: "coarse plus ring", phaseBefore: 7, rotate: true, expectedFlags: 3 },
  ]) {
    const memory = createRuntime();
    runRoutine(memory, "render_dynamic_near_star_overlays");
    memory[labels.get("STAR_NEAR_FINE_PHASE")] = phaseBefore;
    const update = runRoutine(memory, "update_white_starfield_phase");
    if (rotate) ringEvent(memory);
    assert.equal(memory[labels.get("STAR_NEAR_RING_ADVANCED")], expectedFlags, name);
    const { erase, phase, render } = publish(memory);
    assert.equal(countWhiteCells(memory), 4, name);
    assert.deepEqual(renderedWhiteAddresses(memory), [0, 1, 2, 3].map((slot) =>
      memory[labels.get("STAR_NEAR_SCREEN_LO") + slot] |
      memory[labels.get("STAR_NEAR_SCREEN_HI") + slot] << 8), name);
    assert.ok(update > 0 && erase > 0 && phase > 0 && render > 0);
  }
});

test("1000-frame mixed cadence at each level speed has no stale, clone, or lost star cells", () => {
  for (const step of [1, 2, 3]) {
    const memory = createRuntime();
    memory[labels.get("near_star_step_load") + 1] = step;
    memory[labels.get("near_star_clear_step_load") + 1] = step;
    memory[0x4400 + 8] = 16;
    runRoutine(memory, "render_dynamic_near_star_overlays");
    const events = new Set();
    for (let frame = 0; frame < 1000; frame += 1) {
      assert.equal(countWhiteCells(memory), 4, `ANTIC-visible count before frame ${frame}`);
      const before = memory[labels.get("STAR_NEAR_FINE_PHASE")];
      runRoutine(memory, "update_white_starfield_phase");
      assert.equal(memory[labels.get("STAR_NEAR_FINE_PHASE")], (before + step) & 7);
      const coarse = memory[labels.get("STAR_NEAR_RING_ADVANCED")] === 2;
      const rotate = frame % 3 === 0 || frame % 17 === 5;
      if (rotate) ringEvent(memory);
      events.add(`${coarse ? 1 : 0}${rotate ? 1 : 0}`);
      runRoutine(memory, "erase_dynamic_near_star_overlays");
      assert.equal(countWhiteCells(memory), 0, `stale/clone at frame ${frame}`);
      runRoutine(memory, "publish_dynamic_near_star_phase");
      runRoutine(memory, "render_dynamic_near_star_overlays");
      assert.equal(countWhiteCells(memory), 4, `lost publish at frame ${frame}`);
      assert.deepEqual(renderedWhiteAddresses(memory), [0, 1, 2, 3].map((slot) =>
        memory[labels.get("STAR_NEAR_SCREEN_LO") + slot] |
        memory[labels.get("STAR_NEAR_SCREEN_HI") + slot] << 8));
      const phase = memory[labels.get("STAR_NEAR_FINE_PHASE")];
      const glyph = memory.subarray(0x4400 + 8, 0x4400 + 16);
      assert.deepEqual([...glyph], Array.from({ length: 8 }, (_, row) => row === phase ? 16 : 0));
    }
    assert.deepEqual([...events].sort(), ["00", "01", "10", "11"]);
  }
});

test("capital keeps white-star time continuous and CH_SPACE-only publication occludes hull", () => {
  const memory = createRuntime();
  runRoutine(memory, "render_dynamic_near_star_overlays");
  const phase = memory[labels.get("STAR_NEAR_FINE_PHASE")];
  runRoutine(memory, "erase_dynamic_near_star_overlays");
  memory[labels.get("CAPITAL_SECTOR_STATE")] = 1;
  runRoutine(memory, "update_white_starfield_phase");
  assert.equal(memory[labels.get("STAR_NEAR_FINE_PHASE")], (phase + 1) & 7);
  const covered = memory[labels.get("STAR_NEAR_SCREEN_LO")] |
    memory[labels.get("STAR_NEAR_SCREEN_HI")] << 8;
  memory[covered] = 42;
  runRoutine(memory, "publish_dynamic_near_star_phase");
  runRoutine(memory, "render_dynamic_near_star_overlays");
  assert.equal(memory[covered], 42, "capital hull must occlude the star");
  assert.equal(countWhiteCells(memory), 3);
  runRoutine(memory, "erase_dynamic_near_star_overlays");
  memory[covered] = 0;
  runRoutine(memory, "update_white_starfield_phase");
  runRoutine(memory, "publish_dynamic_near_star_phase");
  runRoutine(memory, "render_dynamic_near_star_overlays");
  assert.equal(countWhiteCells(memory), 4, "the moving star returns naturally after open space");
  memory[labels.get("CAPITAL_SECTOR_STATE")] = 7;
  runRoutine(memory, "erase_dynamic_near_star_overlays");
  runRoutine(memory, "update_white_starfield_phase");
  runRoutine(memory, "publish_dynamic_near_star_phase");
  runRoutine(memory, "render_dynamic_near_star_overlays");
  assert.equal(countWhiteCells(memory), 4, "fighter re-entry has no reconstruction delay");
});

test("white publication retains the proven post-playfield ANTIC contract", () => {
  const publication = source.slice(source.indexOf("publish_fighter_projectile_overlays:"),
    source.indexOf("fighter_projectile_publication_end = *"));
  assert.match(publication,
    /fighter_projectile_publication_begin = \*[\s\S]+jsr erase_dynamic_near_star_overlays[\s\S]+jsr publish_dynamic_near_star_phase[\s\S]+jsr erase_fighter_projectile_overlays[\s\S]+jmp render_dynamic_near_star_overlays/);
  const frameStart = source.slice(source.indexOf("entity_effects_erase_with_white_starfield:"),
    source.indexOf("update_white_starfield_phase:"));
  assert.doesNotMatch(frameStart, /erase_dynamic_near_star_overlays/);
});

test("instruction-exact white-only starfield peak remains within the 850-cycle gate", () => {
  const measure = ({ phaseBefore, rotate }) => {
    const memory = createRuntime();
    runRoutine(memory, "render_dynamic_near_star_overlays");
    memory[labels.get("STAR_NEAR_FINE_PHASE")] = phaseBefore;
    const update = runRoutine(memory, "update_white_starfield_phase");
    let recycle = 0;
    if (rotate) recycle = ringEvent(memory);
    const { erase, phase, render } = publish(memory);
    const cleanup = rotate ? runRoutine(memory, "restore_recycled_row_near_underlay") : 0;
    return { update, erase, phase, render, recycle, cleanup,
      total: update + erase + phase + render + cleanup };
  };
  const cases = {
    ordinary: measure({ phaseBefore: 0, rotate: false }),
    coarse: measure({ phaseBefore: 7, rotate: false }),
    ring: measure({ phaseBefore: 0, rotate: true }),
    combined: measure({ phaseBefore: 7, rotate: true }),
  };
  const peak = Math.max(...Object.values(cases).map(({ total }) => total));
  assert.ok(peak <= 850, `white-only peak ${peak} exceeds gate: ${JSON.stringify(cases)}`);
});

test("blue-far production code, data, glyphs and state are absent", () => {
  assert.doesNotMatch(source,
    /STAR_FAR|generate_baked_far_star_row|draw_baked_far_star|far_baked_pattern|update_far_star_fine_phase/);
  assert.doesNotMatch(generated, /STAR_FAR_DIM|EMIT_FAR_STAR_PATTERN/);
  assert.equal(labels.has("generate_baked_far_star_row"), false);
  assert.equal(labels.has("STAR_FAR_PATTERN_ROW"), false);
  assert.equal(labels.has("STAR_FAR_FINE_PHASE"), false);
});

test("layout and transport gates remain legal after blue-far removal", () => {
  assert.equal(labels.get("free_broadside_slot"), 0x76a7);
  assert.equal(manifest.starfieldRuntime.runAddress, 0x54e4);
  assert.ok(manifest.starfieldRuntime.bytes <= manifest.starfieldRuntime.reservedBytes);
  assert.ok(manifest.starfieldRuntime.packedBytes <= manifest.starfieldRuntime.stagingBytes);
  assert.ok(manifest.a2Kernel.bytes <= manifest.a2Kernel.reservedBytes);
  assert.equal(manifest.broadsideRuntime.reservedBytes - manifest.broadsideRuntime.bytes, 1); // VS65-57: saturation takes two bytes of the tail
  // 103 -> 104 with owner decision A (2026-09-20): the boot block was exactly
  // full (13,172 content + 12 envelope = 103 x 128), so the six bytes of
  // disable_basic_rom call sites that make the ATR boot without OPTION cost a
  // sector. Deliberate transport growth, visible here and in the boot smoke,
  // which still measures the ATR menu at frame 554 (delta 0 to the committed
  // baseline). This is a transport-format pin, not a deadline pin: re-record
  // it only for a deliberate change, never to accommodate an unexplained one.
  //
  // 104 -> 102, re-recorded 2026-09-22 for music v2 §1.4: the gameplay music
  // player and its score (346 B raw) left STARFIELD for the per-level image,
  // so the packed STARFIELD stream fell 1,785 -> 1,505 B and the initial
  // block lost two sectors. Deliberate SHRINK, and the boot smoke measures
  // it: XEX menu 392 -> 391, ATR menu 596 -> 595, both a single frame early
  // and inside the +-10 warn band, so boot-deadline-baseline.json is NOT
  // re-recorded (its rule is about deliberate growth).
  //
  // 102 -> 103, re-recorded 2026-09-22 for music v2 §10.1: the format-2 menu
  // player and its score are +138 B raw in STARFIELD, and pitch and column
  // tables pack worse than code, so the packed stream rose 1,505 -> 1,701 B
  // and the initial block took one sector back. Deliberate growth, inside the
  // reservation owner decision AB.4 set aside for the starfield expansion
  // (348 B raw / 103 B packed still left). The boot smoke is unmoved at XEX
  // menu 391 / ATR menu 595, so boot-deadline-baseline.json is still NOT
  // re-recorded.
  //
  // 103 -> 107, re-recorded 2026-09-22 for the ADR-003 boot splash: the 512-B
  // boot-only blob that carries the cassette sound, the fade, the SPACE/FIRE
  // skip and loader_dli rides at the tail of the initial block, behind every
  // packed source, so that no packed-source address moves. Nothing here is a
  // STARFIELD change - the packed stream is unmoved at 1,701 B. The four
  // sectors also raised the opt-in initial-block ceiling 105 -> 107. Deliberate
  // growth, MEASURED by the boot smoke: XEX loader/menu unmoved at 135/392,
  // ATR 339/596 -> 343/600, inside the +-10 warn band, so
  // boot-deadline-baseline.json is still NOT re-recorded.
  //
  // 107 -> 106, re-recorded 2026-09-22 for capital hulls v2: the owner replaced
  // the v1 hull art with full mass out to the screen edge (the v1 ribbon look
  // was rejected at the step-1 hardware smoke), and solid mass packs better
  // than a hull drawn around a black interior — the initial block's content
  // falls 13,559 -> 13,556 B and its LZ streams give a sector back, so the XEX
  // payload is 26,624 -> 26,496 B and total transport 208 -> 207 sectors.
  // Nothing here is a STARFIELD change: the packed stream is unmoved at
  // 1,701 B. Deliberate SHRINK, MEASURED by the boot smoke 8/8: XEX unmoved at
  // 135/392, ATR 343/600 -> 344/601, inside the +-10 warn band, so
  // boot-deadline-baseline.json is NOT re-recorded (its rule is about
  // deliberate growth).
  //
  // 106 -> 107, re-recorded 2026-09-23 for the main-menu star sky (owner
  // decision A', docs/diagnostics/menu-stars-alternative-a-boot-sectors.md).
  // The hull v2 shrink above landed the initial block on the sector boundary
  // exactly - 13,556 + the 12-byte minimum envelope = 106 x 128 - so the spare
  // capacity inside 106 sectors was 0 bytes, and the star tables are
  // incompressible: 16 stars cost 13,556 -> 13,681 content bytes. That is the
  // largest sky inside the 107-sector ceiling validateInitialBlockCapacity
  // already enforces (13,684), which the ceiling is deliberately NOT raised
  // past; the mockup's 31 stars would have needed 108. The owner spent exactly
  // the one sector the hull merge had freed by accident. Deliberate growth,
  // MEASURED by the boot smoke 8/8: XEX unmoved at 135/392, ATR 344/601 ->
  // 346/603, +7/+7 against the committed baseline and inside the +-10 warn
  // band, so boot-deadline-baseline.json is still NOT re-recorded.
  // L1 moves menu sources out of the initial block into a checked disk run.
  assert.equal(manifest.transportCapacity.initialBootSectors, 101);
  assert.ok(manifest.transportCapacity.initialBootEnvelopeBytes >= 0);
  assert.equal(labels.get("ENTITY_CODE_START") & 0xff, 0);
});

test("accepted 1 px/frame stars stay independent of restored capital hull cadence", () => {
  const hull = [16, 18, 20].map((rate) => rate * 8 / 40);
  assert.deepEqual(hull, [3.2, 3.6, 4]);
  assert.deepEqual(hull.map((speed) => Number((1 / speed).toFixed(4))),
    [0.3125, 0.2778, 0.25]);
  assert.match(source, /world_scroll_rates:\s*\n\s*EMIT_WORLD_SCROLL_RATES\s*\nhull_scroll_rates:\s*\n\s*EMIT_HULL_SCROLL_RATES/);
});

test("pause cannot advance the white-star phase or logical rows", () => {
  const pausePath = source.slice(source.indexOf("enter_pause:"),
    source.indexOf("pause_silence_audio:"));
  assert.match(pausePath, /jsr backup_gameplay_screen/);
  assert.match(pausePath, /resume_gameplay:[\s\S]+jsr restore_gameplay_screen/);
  assert.doesNotMatch(pausePath, /STAR_NEAR_FINE_PHASE|STAR_NEAR_ROW|update_white_starfield_phase/);
});

test("geometry remains the canonical 40 by 28 PAL playfield", () => {
  assert.deepEqual(starfieldGeometry, { screenColumns: 40, gameplayRows: 28 });
});
