import assert from "node:assert/strict";
import test from "node:test";
import { compileLevel, defaultHullAsset, levelSourcePath, loadCampaign, loadLevelSource } from "../scripts/level-compiler.mjs";
import { DOCK_OFFSET, ISLAND_RECIPE_BYTES, ISLAND_RECIPES, ISLAND_REPLACEMENT_OFFSET } from "../scripts/l2-islands.mjs";

const source = loadLevelSource(levelSourcePath(1));
const hullAsset = defaultHullAsset();
const compile = overrides => compileLevel({ ...source, ...overrides }, { hullAsset });
const dock = { sector: 1, row: 144 };
// Owner decision 2026-11-19: campaign level 1's capital (and its dock) is its
// third sector; the built image's dock sector is the campaign's.
const BUILT_DOCK_SECTOR = loadCampaign().levels[0].repairDock.sector;
const descriptor = level => [...level.pages.islands.subarray(0x52, 0x58)];

test("repair dock encodes one safe allied recess in six level bytes", () => {
  assert.deepEqual(descriptor(compile({ repairDock: dock })), [2, 78, 81, 3, 84, 68]);
  assert.deepEqual(descriptor(compile({})), [0, 0, 0, 0, 0, 0]);
});

test("repair dock rejects unsafe sector, row, and authored turret overlap", () => {
  for (const repairDock of [
    { sector: 0, row: 248 }, { sector: 1, row: 249 }, { sector: 1, row: 0 },
    { sector: 1, row: 232 }, { sector: 1, row: 248 }, { sector: 1, row: 144, side: "hostile" },
  ]) {
    assert.throws(() => compile({ repairDock }), /repair dock/i);
  }
});

test("recipe replacement uses the remaining 36 bytes and a checked one-based selector", () => {
  const parts = Array.from({ length: 6 }, () => [-3, 3, 0, 1, 2, 3]);
  const level = compile({ repairDock: dock, islandRecipe: { slot: 2, parts } });
  assert.equal(descriptor(level)[0], 0x22);
  assert.deepEqual([...level.pages.islands.subarray(0x58, 0x7c)], parts.flat().map(n => n & 255));
  for (const islandRecipe of [{ slot: 4, parts }, { slot: 1, parts: parts.slice(1) },
    { slot: 1, parts: parts.map(() => [2, 1, 0, 1, 2, 3]) }]) {
    assert.throws(() => compile({ islandRecipe }), /island recipe/i);
  }
});

test("shared island templates use the same checked dock selector as inline parts", () => {
  const { id: template, parts } = ISLAND_RECIPES[0];
  const inline = compile({ repairDock: dock, islandRecipe: { slot: 3, parts } });
  const shared = compile({ repairDock: dock, islandRecipe: { slot: 3, template } });
  assert.deepEqual(shared.pages.islands, inline.pages.islands);
  assert.equal(descriptor(shared)[0], 0x32);
  for (const slot of [-1, 0, 4, 15, 16, 1.5, "2", null]) {
    assert.throws(() => compile({ islandRecipe: { slot, template } }), /slot must be 1–3/);
  }
  for (const recipe of [{ template: "missing" }, { template, parts }, {}]) {
    assert.throws(() => compile({ islandRecipe: { slot: 1, ...recipe } }), /template|parts/);
  }
});

const runtime = () => import("./boss-harness.mjs");
const setPhase = (memory, main, row) => {
  memory[main("corridor_phase")] = row & 255;
  memory[main("CORRIDOR_PHASE_HI")] = row >> 8;
};

test("linked recipe-only install replaces exactly one recipe and leaves the dock hooks dormant", async () => {
  const { bossGateMemory, call, manifest, readBuild, readLabels } = await runtime();
  const m = bossGateMemory();
  const l2 = readLabels("l2.lbl");
  const originalL2 = readBuild("l2.bin");
  const recipeStart = l2.get("l2_recipes");
  const original = originalL2.subarray(recipeStart - 0x1900, recipeStart - 0x1900 + 108);
  const parts = Array.from({ length: 6 }, (_, row) => [-3, 2 + (row & 1), 4, 5, 6, 7]);
  const level = compile({ islandRecipe: { slot: 2, parts } });
  m.set(originalL2, 0x1900);
  m.set(level.pages.islands, 0xad00);
  const result = call(m, manifest.repairDock.address);
  assert.equal(result.p & 1, 0);
  assert.deepEqual([...m.slice(recipeStart, recipeStart + 108)],
    [...original.subarray(0, 36), ...parts.flat().map(byte => byte & 255), ...original.subarray(72)]);
  for (const hook of ["l2_draw_call", "l2_enter_call", "l2_dock_boundary"]) {
    const address = l2.get(hook);
    assert.deepEqual([...m.slice(address, address + 3)], [...originalL2.subarray(address - 0x1900, address - 0x1900 + 3)]);
  }
});

test("linked dock: complete mouth crossings repair after contact, once, and clamp HULL", async () => {
  const { bossGateMemory, call, label, manifest, readLabels, word } = await runtime();
  const main = name => label("main", name);
  const dockLabels = readLabels("repair-dock.lbl");
  const vector = manifest.overlays.capitalVectors.address + 15;
  const health = main("BROAD_PLAYER_HEALTH");
  const cooldown = main("BROAD_DAMAGE_COOLDOWN");
  const state = dockLabels.get("_dock_state");
  const lifecycle = main("PLAYER_LIFECYCLE");
  const firstRow = compile({ repairDock: dock }).pages.islands[0x53] * 8;

  for (const [difficulty, afterDamage, expected] of [[0, 6, 8], [1, 9, 10], [2, 10, 10]]) {
    const m = bossGateMemory();
    m[label("director", "_life_sector")] = BUILT_DOCK_SECTOR;
    call(m, 0x1912);
    assert.equal(word(m, vector + 1), dockLabels.get("dock_contact"));
    m[main("DIFFICULTY_SETTING")] = difficulty;
    m[main("CAPITAL_SECTOR_STATE")] = 2;
    m[main("BROAD_VISIBLE_SCROLLS")] = 29;
    m[lifecycle] = 0;
    m[main("player_y")] = 96;
    m[cooldown] = 17;
    m[health] = afterDamage;
    const contact = (x, phase = firstRow + 12) => {
      m[main("player_x")] = x;
      setPhase(m, main, phase);
      return call(m, vector);
    };
    contact(69);
    contact(84);
    assert.equal(m[state], 0, "a partial entry earns no repair");
    contact(68, firstRow + 11);
    assert.equal(m[state], 0, "one raster straddling the seam cannot arm the bay");
    contact(59);
    assert.equal(m[main("player_x")], 60, "solid dock wall pushes the fighter out");
    assert.equal(m[state], 0, "contact cannot push a fighter into an eligible crossing");

    contact(60);
    assert.equal(m[state], 1);
    m[lifecycle] = 1;
    contact(84);
    assert.equal(m[state], 0, "death clears a partial pass");
    m[lifecycle] = 0;
    contact(64);
    contact(84, firstRow + 36);
    assert.equal(m[state], 0, "the ship must exit while aligned with the mouth");
    contact(68);
    contact(83);
    assert.equal(m[health], afterDamage, "the right wing passing the lip is insufficient");
    const visited = new Set();
    m[main("player_x")] = 84;
    setPhase(m, main, firstRow + 13);
    call(m, vector, { watch: pc => visited.add(pc) });
    assert.equal(m[health], expected);
    assert.equal(m[cooldown], 17);
    assert.equal(m[state], 2);
    assert.equal(visited.has(main("update_hud_status")), expected !== afterDamage);
    m[health] = 4;
    contact(60);
    contact(84);
    assert.equal(m[health], 4, "the dock stays spent");
    call(m, 0x191c);
    assert.equal(word(m, vector + 1), main("handle_player_hull_contact"));
  }
});

test("linked dock: renderer and hull contact agree across seams on 288, 480 and 960 rows", async () => {
  const { bossGateMemory, call, label, manifest, readLabels } = await runtime();
  const main = name => label("main", name);
  const dockLabels = readLabels("repair-dock.lbl");
  const poses = [[288, 120], [480, 144], [960, 184]];
  for (const [rows, row] of poses) {
    const authored = rows === 960
      ? loadLevelSource(new URL("../assets/levels/diagnostics/l2-capital-960.json", import.meta.url))
      : { ...source, hull: { rows, turrets: 3 } };
    const sector = { ...authored.sectors[1], islands: { pattern: "none" } };
    const level = compileLevel({
      ...authored, sectors: authored.sectors.map((s, i) => i === 1 ? sector : s),
      repairDock: { sector: 1, row },
    }, { hullAsset });
    const m = bossGateMemory();
    m.set(level.pages.geometry, 0xac00);
    m.set(level.pages.islands, 0xad00);
    call(m, main("publish_level_hull_style"));
    m[label("director", "_life_sector")] = 1;
    call(m, 0x1912);
    m[main("CAPITAL_SECTOR_STATE")] = 2;
    m[main("BROAD_VISIBLE_SCROLLS")] = 29;
    const start = level.geometry.firstRow + row;
    const end = start + 24;
    const output = 0x4100;
    m[main("dst_ptr")] = output & 255;
    m[main("dst_ptr") + 1] = output >> 8;
    const l2 = readLabels("l2.lbl");
    const rate = l2.get("_l2_rate");
    m[main("player_y")] = 225;
    m[main("stick_value")] = 13;
    for (const difficulty of [0, 1, 2]) {
      m[main("DIFFICULTY_SETTING")] = difficulty;
      m[rate] = 16 + 2 * difficulty;
      for (let tick = 0; tick < 12; tick++) call(m, l2.get("_l2_brake_tick"));
      assert.equal(m[rate], 8 + difficulty);
      for (const coordinate of [start - 1, start, start + 7, start + 8, end - 1, end]) {
        const inside = coordinate >= start && coordinate < end;
        setPhase(m, main, coordinate);
        call(m, l2.get("l2_original_row"));
        const original = m.slice(output, output + 40);
        call(m, main("draw_hull_row"));
        if (inside) {
          assert.equal(m[output + 2], main("CAPITAL_HULL_ALLIED_ENGINE_CODE") /* VS65-145: the lit bay wall */);
          assert.ok(m.slice(output + 3, output + 9).every(byte => byte === 0));
          assert.deepEqual(m.slice(output + 31, output + 40), original.slice(31), "hostile cells preserved");
        } else {
          // VS65-148 (critic 147 F2): the rows just outside the bay are its
          // lit lintel and sill. Plain allied surfaces (59-65) in cells 2-8
          // take the service stripe; space, turret and effect cells do not.
          const lip = coordinate === start - 1 || coordinate === end;
          const engine = main("CAPITAL_HULL_ALLIED_ENGINE_CODE");
          assert.deepEqual([...m.slice(output, output + 9)], [...original.slice(0, 9)].map((code, cell) =>
            lip && cell >= 2 && code >= 59 && code <= 65 ? engine : code));
        }
        m[main("HULL_DRAW_ROW_LO")] = coordinate & 255;
        m[main("HULL_DRAW_ROW_HI")] = coordinate >> 8;
        const boundaryIndex = 8 + (coordinate & 7);
        const boundary = call(m, dockLabels.get("dock_boundary"), { y: boundaryIndex }).a;
        assert.equal(boundary, inside ? 60 : m[main("allied_collision_boundaries") + boundaryIndex]);
      }
    }
    assert.equal(manifest.repairDock.capacityBytes, 512);
  }
});

test("checked dock SIO rejects changed code before entry and skips off-level cached images", async () => {
  const { atrSector, bossGateMemory, call, cpuOver, Drive, label, manifest, runUntil, word } = await runtime();
  const { address, startSector, sectors } = manifest.repairDock;
  const dockSectors = Array.from({ length: sectors }, (_, n) => startSector + n);
  const vector = manifest.overlays.capitalVectors.address + 15;
  // Which levels read slot F follows from the built images' dock byte (islands
  // page, DOCK_OFFSET: low nibble the dock's sector + 1, high nibble the
  // island recipe slot). A docked level and a recipe-only level read it; the
  // recipe-only one copies its recipe without arming the dock. The no-read case
  // is a checked fixture - the recipe-only level's own image with its dock and
  // recipe bytes cleared on the way in - so no authored level has to stay a
  // placeholder for it (review VS65-34 REV-M7-04).
  const imageStart = (id) => manifest.sectorReader.levels.find((level) => level.id === id).startSector;
  const islandsSector = (id) => imageStart(id) + 0x700 / 128;
  const dockByte = (id) => atrSector(islandsSector(id))[DOCK_OFFSET];
  const ids = manifest.sectorReader.levels.map(({ id }) => id);
  for (const id of ids) {
    const header = atrSector(imageStart(id));
    assert.deepEqual([header.subarray(0, 2).toString("latin1"), header[3]], ["VS", id], `level ${id}: image header`);
  }
  const docked = ids.find((id) => (dockByte(id) & 0x0f) !== 0);
  const recipeOnly = ids.find((id) => (dockByte(id) & 0x0f) === 0 && (dockByte(id) >> 4) !== 0);
  assert.ok(docked !== undefined && recipeOnly !== undefined, "a docked and a recipe-only level on the disk");
  for (const { levelId, corrupt, bare } of [
    { levelId: docked, corrupt: false, bare: false },
    { levelId: docked, corrupt: true, bare: false },
    { levelId: recipeOnly, corrupt: false, bare: false },
    { levelId: recipeOnly, corrupt: false, bare: true },
  ]) {
    const reads = !bare;
    const m = bossGateMemory();
    m[label("director", "_life_sector")] = 1;
    call(m, 0x1912);
    call(m, 0x8656);
    assert.equal(word(m, vector + 1), label("main", "handle_player_hull_contact"));
    const drive = new Drive({
      sectorOf(sector) {
        const bytes = Buffer.from(atrSector(sector));
        if (corrupt && sector === startSector) bytes[1] ^= 1;
        if (bare && sector === islandsSector(levelId)) {
          bytes.fill(0, DOCK_OFFSET, ISLAND_REPLACEMENT_OFFSET + ISLAND_RECIPE_BYTES);
        }
        return bytes;
      },
    });
    const cpu = cpuOver(drive, m);
    const run = (pc, a = 0, x = 0, watch = null) => {
      cpu.a = a;
      cpu.x = x;
      cpu.push(0x7f);
      cpu.push(0xfe);
      cpu.pc = pc;
      runUntil(cpu, { returned: 0x7fff }, { watch });
      return cpu.p & 1;
    };
    assert.equal(run(0xa003, levelId), 0);
    const afterRead = drive.readSectors.length;
    assert.equal(run(0xa003, levelId), 0);
    assert.equal(drive.readSectors.length, afterRead, "reload uses the checked cached level image");
    assert.equal(run(0xa006, 0, 11), 0);
    let fetches = 0;
    assert.equal(run(0x1900, 0, 0, pc => {
      if (pc < address || pc >= address + 512) return;
      fetches++;
      assert.deepEqual(drive.readSectors.slice(-sectors), dockSectors);
      assert.equal(m[0x86b3], 0, "L2 does not arm before the dock publisher returns");
    }), Number(corrupt));
    assert.deepEqual(drive.readSectors.filter(n => dockSectors.includes(n)), reads ? dockSectors : [],
      `level ${levelId}${bare ? " without dock or recipe" : ""}`);
    assert.equal(fetches > 0, reads && !corrupt);
    assert.equal(m[0x86b3], Number(!corrupt));
  }
});

test("a cached dock row survives capsule publication and erase", async () => {
  const { bossGateMemory, call, label } = await runtime();
  const m = bossGateMemory();
  const main = name => label("main", name);
  m[label("director", "_life_sector")] = BUILT_DOCK_SECTOR;
  call(m, 0x1912);
  m[main("CAPITAL_SECTOR_STATE")] = 2;
  setPhase(m, main, 78 * 8 + 7);
  call(m, main("prepare_next_hull_row"));
  const prepared = main("PREPARED_HULL_ROW");
  const divider = main("GAMEPLAY_DIVIDER_SCREEN");
  assert.equal(m[prepared + 2], main("CAPITAL_HULL_ALLIED_ENGINE_CODE") /* VS65-145: the lit bay wall */);
  m[main("PLAYFIELD_ROW_LO")] = m[prepared + 43];
  call(m, main("commit_prepared_hull_row"));
  const dockRow = m.slice(divider, divider + 40);
  assert.deepEqual(dockRow, m.slice(prepared, prepared + 40));
  m[main("ENTITY_STATE") + 1] = 2;
  m[main("ENTITY_X") + 1] = 60;
  m[main("ENTITY_Y") + 1] = 8;
  call(m, main("publish_fighter_pickup_pmg"));
  assert.notEqual(m[main("ENTITY_SCREEN_HI") + 1], 0, "capsule has a live P3 backing marker");
  assert.deepEqual(m.slice(divider, divider + 40), dockRow);
  call(m, main("clear_fighter_pickup_pmg"));
  assert.equal(m[main("ENTITY_SCREEN_HI") + 1], 0);
  assert.deepEqual(m.slice(divider, divider + 40), dockRow);
});
