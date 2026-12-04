// Review VS65-34 (docs/reviews/2026-11-20-codex-regions-1-2.md): the host
// tooling binds each retail level to its own route, its own boss data and the
// image the probes measure. Each test below names its finding. The new
// compiler entry points are read through the module namespace, so a tree
// without them fails each assertion on its own instead of failing the import.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import * as compiler from "../scripts/level-compiler.mjs";
import { bossRegionDirectory, compileBossRegion, loadBossRegionDraft } from "../scripts/boss-assets.mjs";
import { captureTimeline } from "../scripts/level-timeline.mjs";

const {
  applyCampaignLevel, BOSS_DEF_GUN_MASK_OFFSET, campaignBossTier, compileLevel, defaultHullAsset,
  LEVEL_CORE_OFFSET, levelSourcePath, loadCampaign, loadCampaignBossOrder, loadLevelSource, PAYLOAD_OFFSET,
} = compiler;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const campaign = loadCampaign();
const hullAsset = defaultHullAsset();
const bosses = loadCampaignBossOrder().map((asset) =>
  compileBossRegion(loadBossRegionDraft(bossRegionDirectory(root, asset))));
const sourceFile = (name) => path.join(root, "assets", "levels", name);
const read = (name) => fs.readFileSync(path.join(root, "build", name));
const maskOf = (compiled) => compiled.payload[PAYLOAD_OFFSET.bossDef + BOSS_DEF_GUN_MASK_OFFSET] |
  (compiled.payload[PAYLOAD_OFFSET.bossDef + BOSS_DEF_GUN_MASK_OFFSET + 1] << 8);

test("REV-M7-01: a dedicated campaign source serves only its own level; every retail core names its level", () => {
  const file = sourceFile("campaign-04.json");
  // The review's swap: level 5 pointed at level 4's route. Both use the same
  // sector kinds and a one-Interceptor boss escort, so only the binding catches it.
  assert.throws(() => applyCampaignLevel(loadLevelSource(file), { ...campaign.levels[4], source: "campaign-04.json" }, file),
    /campaign level 5: names campaign-04\.json, level 4's own route/);
  // A shared level-NN.json stays reusable through a sectors transform, and the
  // core then carries the campaign id.
  const shared = { id: 10, region: "bastion", boss: "citadel", tier: 3, source: "level-01.json",
    sectors: [0, 3, 4, 1, 2, "asteroid", 6], capitalRows: 864 };
  const reused = compileLevel(applyCampaignLevel(loadLevelSource(levelSourcePath(1)), shared, levelSourcePath(1)),
    { hullAsset, file: "level-01.json" });
  assert.equal(reused.core[1], 10);
  for (const { id } of campaign.levels) {
    const image = read(`level-${id}.bin`);
    assert.equal(image[3], id, `level ${id}: image header`);
    assert.equal(image[LEVEL_CORE_OFFSET + 1], id, `level ${id}: the core's level byte`);
  }
});

test("REV-M7-02: W2 holds on the composed campaign route, in levels:check and in the build", () => {
  const file = sourceFile("campaign-07.json");
  const source = loadLevelSource(file);
  // Keep the terminal boss even when L7 gains a sector. The opening E S pair violates W2.
  const bossSector = source.sectors.length - 1;
  const entry = { ...campaign.levels[6], sectors: [2, 0, 3, 1, 4, "asteroid", bossSector] };
  assert.throws(() => compiler.checkCampaignLevel(source, entry, file, { hullAsset, bosses }),
    /campaign level 7: swarm sector 1 directly after elite sector 0/);
  for (const level of campaign.levels) {
    const levelFile = sourceFile(level.source);
    const compiled = compiler.checkCampaignLevel(loadLevelSource(levelFile), level, levelFile, { hullAsset, bosses });
    assert.equal(compiler.sectorTransitionProblem(compiled), null, `level ${level.id}`);
  }
  const levelsCheck = fs.readFileSync(path.join(root, "scripts", "level-compiler.mjs"), "utf8");
  assert.match(levelsCheck, /checkCampaignLevel\(source, entry, file, \{ hullAsset, bosses, lateAsteroid, campaign \}\)/);
  assert.match(levelsCheck, /const problem = sectorTransitionProblem\(compiled\);\n\s+if \(problem\) fail/);
  assert.match(fs.readFileSync(path.join(root, "scripts", "build.mjs"), "utf8"),
    /\(levelDebugId === null \? sectorTransitionProblem\(compiled\) : null\)/);
});

test("REV-M7-03: a campaign boss needs its bossDef, and no source authors a gun mask", () => {
  const file = sourceFile("campaign-04.json");
  const { boss, bossDef, ...bare } = loadLevelSource(file);
  assert.ok(boss !== undefined && bossDef !== undefined);
  assert.throws(() => compileLevel(applyCampaignLevel(bare, campaign.levels[3], file), { hullAsset, file }),
    /campaign level 4: carries no bossDef/);

  const level1 = loadLevelSource(levelSourcePath(1));
  const masked = { ...level1, bossDef: { ...level1.bossDef, gunMask: 0xffff } };
  assert.throws(() => compileLevel(masked, { hullAsset, file: "level-01.json" }),
    /bossDef: gunMask is set by the campaign tier/);
  const reference = { id: 1, region: "breaker", boss: "breaker", tier: 1, source: "level-01.json" };
  assert.throws(() => compileLevel(applyCampaignLevel(masked, reference, levelSourcePath(1)),
    { hullAsset, file: "level-01.json" }), /bossDef: gunMask is set by the campaign tier/);

  // The tier names resolve against the table the build links: a draft that
  // moves the modules (a --boss-variant or the laser fixture) moves the bits.
  const breaker = bosses[0];
  const rotated = { ...breaker, modules: [...breaker.modules.slice(1), breaker.modules[0]] };
  const names = campaign.bossTiers[0].disabledGuns.breaker;
  const expected = names.reduce((mask, name) => mask | (1 << rotated.modules.findIndex((m) => m.name === name)), 0);
  assert.notEqual(expected, campaignBossTier(campaign, campaign.levels[0]).gunMask, "the rotation must move a bit");
  assert.equal(campaignBossTier(campaign, campaign.levels[0], {}, rotated).gunMask, expected);
  const file1 = sourceFile("campaign-01.json");
  const linked = compileLevel(applyCampaignLevel(loadLevelSource(file1), campaign.levels[0], file1,
    { bossRegions: [rotated, ...bosses.slice(1)] }), { hullAsset, file: file1 });
  assert.equal(maskOf(linked), expected);
});

test("REV-M7-07: the timeline probe on a --campaign-start=4 build measures level 4", () => {
  const built = spawnSync(process.execPath, ["scripts/build.mjs", "--campaign-start=4", "--quiet"],
    { cwd: root, encoding: "utf8" });
  assert.equal(built.status, 0, built.stderr);
  const run = captureTimeline({ buildDirectory: path.join(root, "build", "campaign-start-4-s0"), difficulty: 1, frames: 900 });
  assert.equal(run.level, 4, "the reduced loop ran another level's core");
  const file = sourceFile("campaign-04.json");
  const level4 = compileLevel(applyCampaignLevel(loadLevelSource(file), campaign.levels[3], file), { hullAsset, file });
  const opening = level4.sectors[0];
  assert.deepEqual([opening.kindName, opening.subtypeName], ["space", "swarm"]);
  const end = run.directorSectors.find((step) => step.sector === 1)?.frame;
  assert.ok(Number.isInteger(end), "level 4's opening swarm did not end inside the run");
  const members = level4.waves.slice(opening.waveFirst, opening.waveFirst + opening.waveCount)
    .reduce((sum, wave) => sum + wave.count, 0);
  assert.equal(run.lightSpawns.filter((spawn) => spawn.frame < end).length, members, "Lights admitted in the opening swarm");
  assert.equal(run.heavySpawns.filter((spawn) => spawn.frame < end).length, 0, "a Heavy in the opening swarm");
});

// lifecycle.c m3_path_tick's lateral step: a steering segment (flags 4/8, not
// the tracking 12) moves 4 HPOS on the frames its low bits select and refuses
// a move outside LIGHT_X_FIRST..LIGHT_X_LAST; Y advances by dy and the Light
// retires at 232. Members start at the entry column or 4 HPOS left of it (the
// real-runtime trace of the region 2 peels), any frame phase; the mirrored
// track only on a wave with the mirror flag (m3_admit toggles the phase only
// then, so region 4's unmirrored flank lines never fly it - VS65-37).
function refusedSteers(paths, motion, start, mirror, phase) {
  let segment = motion, timer = paths[segment + 1], x = start, y = 0, refused = 0;
  for (let frame = 0; frame < 4000; frame += 1) {
    const dy = (paths[segment] << 24) >> 24, flags = paths[segment + 2];
    if (((y + dy) & 0xff) >= 232) return refused;
    y = (y + dy) & 0xff;
    const steer = flags & 12;
    if (steer !== 0 && steer !== 12 && ((frame + phase) & flags & 3) === 0) {
      const next = x + ((steer === 4) !== (mirror === 1) ? 4 : -4);
      if (next >= 48 && next <= 200) x = next; else refused += 1;
    }
    if (timer !== 0 && --timer === 0) {
      if (flags & 128) return refused;
      const back = (flags >> 5) & 3;
      segment = back ? segment - 3 * back : segment + 3;
      timer = paths[segment + 1];
    }
  }
  return refused;
}

test("REV-M7-05: no campaign path wave presses a Light against the side clamp (the quiet peel's tail)", () => {
  for (const level of campaign.levels) {
    const file = sourceFile(level.source);
    const compiled = compileLevel(applyCampaignLevel(loadLevelSource(file), level, file), { hullAsset, file });
    const paths = compiled.payload.subarray(PAYLOAD_OFFSET.path, PAYLOAD_OFFSET.path + 96);
    for (const wave of compiled.waves.filter((w) => w.path)) {
      for (const start of [wave.entry, wave.entry - 4]) for (const mirror of wave.mirror ? [0, 1] : [0]) for (const phase of [0, 1, 2, 3]) {
        assert.equal(refusedSteers(paths, wave.motion, start, mirror, phase), 0,
          `level ${level.id} ${wave.path} from HPOS ${start}${mirror ? " mirrored" : ""}, phase ${phase}`);
      }
    }
  }
});
