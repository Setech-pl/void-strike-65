import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  applyCampaignLevel, campaignBossOf, compileLevel, defaultHullAsset, lateAsteroidStart, levelSourcePath,
  loadCampaign, loadCampaignBossOrder, loadLevelSource, levelLookSteel, requireCampaignBoss,
  CORE_HEADER_BYTES, MAX_SECTORS, MAX_WAVES, PAYLOAD_OFFSET, LIGHT_HP_OFFSET,
  LIGHT_LOOK_BYTES, WEAPON_LOOK_BYTES, HEAVY_LOOK_BYTES, BONUS_PICKUP_OFFSET, BONUS_PICKUP_BYTES,
} from "./level-compiler.mjs";
import { bossRegionDirectory } from "./boss-assets.mjs";
import { DOCK_OFFSET, ISLAND_RECIPES, ISLAND_REPLACEMENT_OFFSET, ISLAND_RECIPE_BYTES,
  islandBounds, islandSpans } from "./l2-islands.mjs";
import { pathLifetime } from "./wave-chains.mjs";
import { decodePng, encodePng } from "./pages/png.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const difficultyNames = ["EASY", "NORMAL", "HARD"];
const rowKinds = ["space", "capital", "asteroid", "total"];
const relative = file => path.relative(root, file);

function table(headings, rows) {
  const widths = headings.map((heading, column) =>
    Math.max(heading.length, ...rows.map(row => String(row[column]).length)));
  return [headings, ...rows].map(row =>
    row.map((value, column) => String(value).padEnd(widths[column])).join("  ").trimEnd()).join("\n");
}

function routeRows(compiled) {
  const result = { space: 0, capital: 0, asteroid: 0, total: 0 };
  for (const sector of compiled.sectors) {
    if (sector.kindName === "boss") continue;
    const kind = sector.subtypeName === "asteroid" ? "asteroid" : sector.kindName;
    const rows = kind === "capital" ? compiled.geometry.hullRows : sector.rows;
    result[kind] += rows;
    result.total += rows;
  }
  return result;
}

function ledger(level) {
  const { sectors, waves, pages, looks, weaponClasses } = level;
  const asteroid = pages.islands.subarray(BONUS_PICKUP_OFFSET, BONUS_PICKUP_OFFSET + BONUS_PICKUP_BYTES);
  const flags = pages.islands[DOCK_OFFSET];
  const paths = new Set(waves.filter(wave => wave.path !== undefined).map(wave => wave.motion));
  return [
    ["Core (incl. header)", CORE_HEADER_BYTES + 8 * (sectors.length + waves.length), 256],
    ["SectorDefs", sectors.length, MAX_SECTORS],
    ["WaveDefs", waves.length, MAX_WAVES],
    ["Distinct paths", paths.size * 12, 96],
    ["Light looks", looks.length * LIGHT_LOOK_BYTES, 48],
    ["Shot looks", weaponClasses.length * WEAPON_LOOK_BYTES, 18],
    ["Armoured Raider look", HEAVY_LOOK_BYTES, HEAVY_LOOK_BYTES],
    ["Light HP slots", [...pages.payload.subarray(LIGHT_HP_OFFSET, LIGHT_HP_OFFSET + 4)].filter(Boolean).length, 3],
    ["Capital sequence", 2 * level.geometry.modules, 240],
    ["Island spans", pages.islands[2] * 6, 42],
    ["Bonus records", asteroid.filter((byte, index) => index % 3 === 0 && byte).length * 3, BONUS_PICKUP_BYTES],
    ["Dock / recipe selector", flags ? 6 : 0, 6],
    ["Recipe replacement", flags >> 4 ? ISLAND_RECIPE_BYTES : 0, ISLAND_RECIPE_BYTES],
    ["Boss scalars", sectors.at(-1).kindName === "boss" ? 17 : 0, 62],
    ["Disk image", 2048, 2048],
  ];
}

function pathPoints(wave, data, mirrored) {
  // Every member enters at the wave's column, less four HPOS per Light slot
  // (lifecycle.c m3_admit); mirror flips only left/right steering, never the
  // entry or tracking. The mirrored member is drawn in the second slot.
  let x = mirrored ? (wave.entry - 4 < 48 ? wave.entry + 12 : wave.entry - 4) : wave.entry;
  let y = 0;
  let at = wave.motion;
  let remaining = data[at + 1];
  const points = [[x, y]];
  const lifetime = pathLifetime(data, at);
  // Model a motion sample at admission parity zero with a centred player.
  // The emulator supplies actual aim, admission gaps and selected wave tails.
  const step = Math.max(1, Math.ceil(lifetime / 160));
  for (let frame = 0; frame < lifetime; frame++) {
    y += data.readInt8(at);
    const flags = data[at + 2];
    const steer = flags & 12;
    if (steer && (frame & (flags & 3)) === 0) {
      const movement = steer === 12 ? Math.sign(124 - x) : (steer === 4 ? 1 : -1) * (mirrored ? -1 : 1);
      const next = x + movement * 4;
      if (next >= 48 && next <= 200) x = next;
    }
    if (frame % step === 0 || frame === lifetime - 1) points.push([x, y]);
    if (remaining && --remaining === 0 && !(flags & 128)) {
      const back = (flags >> 5) & 3;
      at += back ? -3 * back : 3;
      remaining = data[at + 1];
    }
  }
  return points;
}

function capitalSpans(level, sector) {
  const bytes = level.pages.islands;
  const replacement = bytes[DOCK_OFFSET] >> 4;
  return islandSpans(bytes, sector).map(span => {
    const parts = replacement === span.recipe + 1
      ? Array.from({ length: 6 }, (_, part) => {
        const at = ISLAND_REPLACEMENT_OFFSET + part * 6;
        return [bytes.readInt8(at), bytes.readInt8(at + 1)];
      })
      : ISLAND_RECIPES[span.recipe].parts;
    return {
      name: replacement === span.recipe + 1 ? "replacement" : ISLAND_RECIPES[span.recipe].id,
      faction: span.hostile ? "hostile" : "allied",
      rows: Array.from({ length: span.end - span.start }, (_, part) => ({
        row: (span.start + part) * 8 - level.geometry.firstRow,
        bounds: difficultyNames.map((_, difficulty) => islandBounds(parts[part], span.shift, difficulty)),
      })),
    };
  });
}

function writeContact(paths, output) {
  const frames = paths.map(file => decodePng(fs.readFileSync(file)));
  const gap = 8;
  const width = frames.reduce((total, frame) => total + frame.width + gap, -gap);
  const height = Math.max(...frames.map(frame => frame.height));
  const data = new Uint8Array(width * height * 4);
  let x = 0;
  for (const frame of frames) {
    for (let row = 0; row < frame.height; row++) {
      data.set(frame.data.subarray(row * frame.width * 4, (row + 1) * frame.width * 4),
        (row * width + x) * 4);
    }
    x += frame.width + gap;
  }
  fs.writeFileSync(output, encodePng({ width, height, channels: 4, data }));
}

const htmlEscape = text => String(text).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
function html({ title, tables, waves, capitals, contact }) {
  const data = JSON.stringify({ waves, capitals }).replaceAll("<", "\\u003c");
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${htmlEscape(title)}</title>
<style>
:root{color-scheme:dark;font:16px system-ui;background:#111619;color:#edf1f3}
body{max-width:1100px;margin:3rem auto;padding:0 1.4rem}
section{margin:2rem 0}pre{overflow:auto;padding:1rem;background:#1b252b;border-left:3px solid #79ced4}
figure{display:inline-flex;flex-direction:column;margin:.4rem .8rem .9rem 0;max-width:22rem}
canvas{max-width:100%;background:#182126;margin-bottom:.4rem}figcaption,p{color:#b3c2c9}
img{image-rendering:pixelated;max-width:100%}
</style>
<h1>${htmlEscape(title)}</h1>
${contact ? `<section><h2>Atari800 replay</h2><img alt="Selected gameplay frames" src="${contact}"></section>` : ""}
<section><h2>Capital lanes</h2><p>Authored rows and clipped island bounds in HPOS. Steel is allied, amber is hostile.</p><div id="capital"></div></section>
${waves.length ? '<section><h2>Wave paths</h2><p>One member, entry to exit, with a centred player and fixed starting parity. Dashed lines show the mirrored member.</p><div id="waves"></div></section>' : ""}
${tables.map(([title, text]) => `<section><h2>${htmlEscape(title)}</h2><pre>${htmlEscape(text)}</pre></section>`).join("\n")}
<script>
const data = ${data};
function plot(parent, caption, width, height) {
  const figure = document.createElement("figure");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const label = document.createElement("figcaption");
  label.textContent = caption;
  figure.append(canvas, label);
  document.getElementById(parent).append(figure);
  return canvas.getContext("2d");
}
for (const [index, capital] of data.capitals.entries()) {
  for (const [difficulty, label] of ["EASY","NORMAL","HARD"].entries()) {
    const ctx = plot("capital", "Capital " + (index + 1) + " · " + label, 216, 360);
    const moduleHeight = 336 / capital.rows;
    ctx.fillStyle = "#33454f";
    ctx.fillRect(0, 12, 36, 336);
    ctx.fillRect(180, 12, 36, 336);
    for (const span of capital.spans) {
      ctx.fillStyle = span.faction === "hostile" ? "#ca8767" : "#82b8c6";
      for (const row of span.rows) {
        const [left, right] = row.bounds[difficulty];
        if (right > left) ctx.fillRect((left - 56) * 1.5, 12 + row.row * moduleHeight,
          (right - left) * 1.5, 8 * moduleHeight);
      }
    }
  }
}
for (const wave of data.waves) {
  const ctx = plot("waves", wave.label, 216, 248);
  ctx.strokeStyle = "#79ced4";
  ctx.lineWidth = 2;
  for (const [index, line] of wave.lines.entries()) {
    ctx.setLineDash(index === 0 ? [] : [4, 4]);
    ctx.beginPath();
    for (const [x, y] of line) ctx.lineTo((x - 48) * 1.28 + 10, y + 8);
    ctx.stroke();
    const [exitX, exitY] = line.at(-1);
    ctx.fillStyle = "#eabc80";
    ctx.fillRect((exitX - 48) * 1.28 + 8, exitY + 6, 4, 4);
  }
}
</script>
`;
}

function main() {
  const [argument = "1", ...options] = process.argv.slice(2);
  const values = prefix => options.filter(value => value.startsWith(prefix)).map(value => value.slice(prefix.length));
  const fileArg = argument.endsWith(".json");
  const id = fileArg ? null : Number(argument);
  const campaign = loadCampaign();
  if (!fileArg && (!Number.isInteger(id) || id < 1 || id > campaign.levels.length)) {
    throw new Error("Usage: npm run levels:preview -- LEVEL|file.json [--debug|--late-fixture] [--out=DIR] [--timing=REPORT] [--shot=PNG]");
  }
  const retail = !fileArg && !options.includes("--debug");
  const fixture = options.includes("--late-fixture");
  if (fixture && (!retail || id !== lateAsteroidStart.level)) {
    throw new Error(`--late-fixture previews campaign level ${lateAsteroidStart.level}`);
  }
  if (options.some(option => !["--debug", "--late-fixture"].includes(option) &&
      !["--out=", "--timing=", "--shot="].some(prefix => option.startsWith(prefix)))) {
    throw new Error("Unknown preview option");
  }
  const hullAsset = defaultHullAsset();
  const compileRetail = (entry, lateAsteroid = false) => {
    const file = path.join(root, "assets/levels", entry.source);
    const source = loadLevelSource(file);
    const compiled = compileLevel(applyCampaignLevel(source, entry, file, { lateAsteroid }), { hullAsset, file });
    requireCampaignBoss(compiled, entry.id);
    return { file, sourceLevel: source.level, compiled };
  };
  const retailLevels = campaign.levels.map(entry => compileRetail(entry));
  const debugFile = fileArg ? path.resolve(argument) : levelSourcePath(id);
  const debugSource = fs.existsSync(debugFile) ? relative(debugFile) : null;
  let selected;
  if (retail) selected = fixture ? compileRetail(campaign.levels[id - 1], true) : retailLevels[id - 1];
  else {
    const source = loadLevelSource(debugFile);
    selected = { file: debugFile, sourceLevel: source.level, compiled: compileLevel(source, { hullAsset, file: debugFile }) };
  }
  const { file, sourceLevel, compiled } = selected;
  const levelId = id ?? compiled.level;
  const regionIndex = Math.floor((levelId - 1) / campaign.levelsPerRegion);
  const region = campaign.regions[regionIndex];
  // Owner decision 2026-11-19: the level's own boss, (id - 1) % 4, and tier.
  const { boss: bossRun, tier } = campaignBossOf(levelId, campaign.regions.length);
  const bossAsset = loadCampaignBossOrder()[bossRun];
  const { name: boss } = loadLevelSource(path.join(bossRegionDirectory(root, bossAsset), "modules.json"));
  const art = { region: region.key, enemyHullStyle: `R${region.hullStyle}`,
    alliedSteel: `$${(levelLookSteel(loadLevelSource(retailLevels[levelId - 1].file)) ??
      region.steel).toString(16).toUpperCase()}`, bossAsset, boss, bossTier: tier };
  const title = `Level ${levelId} · ${retail ? fixture ? "late asteroid fixture" : region.key : "debug source"}`;
  const route = { id: levelId, source: relative(file), sourceLevel, encodedLevel: compiled.level,
    retailSource: relative(retailLevels[levelId - 1].file), debugSource, art, ...routeRows(compiled) };
  const bands = campaign.regions.map(({ key }, index) => {
    const totals = retailLevels.slice(index * campaign.levelsPerRegion, (index + 1) * campaign.levelsPerRegion)
      .map(level => routeRows(level.compiled));
    return { region: key, ...Object.fromEntries(rowKinds.map(kind =>
      [kind, totals.reduce((sum, level) => sum + level[kind], 0)])) };
  });
  const timing = values("--timing=").flatMap(file => {
    const report = loadLevelSource(file);
    if (!Array.isArray(report.sessions)) throw new Error(`${file}: expected a focused replay report`);
    return report.sessions.filter(session => Number.isInteger(session.maximum_wall_cycles)).map(session => ({
      route: session.id, cycles: session.maximum_wall_cycles, report: file,
      atrSha256: report.artifact_sha256?.["void-strike-65.atr"]?.sha256,
    }));
  });
  let worldRow = 0;
  const sectorTable = compiled.sectors.map(sector => {
    const rows = sector.kindName === "capital" ? compiled.geometry.hullRows : sector.rows;
    const where = rows ? `${worldRow}..${worldRow + rows - 1}` : "boss clock";
    worldRow += rows;
    const hazards = [sector.debris ? `debris ${sector.debris}` : null, sector.pickups ? "pickups" : null,
      sector.broadside ? "broadside" : null].filter(Boolean).join(" ");
    return [sector.index + 1, sector.subtypeName ?? sector.kindName, where, rows,
      sector.archetypes.join("+") || "—", `${sector.effectiveLights}/${sector.lights}`,
      `${sector.effectiveHeavies}/${sector.heavies}`, hazards || "—", sector.waveCount];
  });
  const waveTable = compiled.waves.map(wave => [wave.sector, wave.row, wave.archetype,
    wave.escort ?? "—", wave.count, wave.spacing, wave.entry, wave.path ?? "archetype",
    wave.mirror ? "alternate" : "—", wave.onCleared ? "clear" : "—"]);
  const budgets = ledger(compiled);
  const pathEnvelopes = compiled.timeline.filter(sector => sector.waves.some(wave => wave.path))
    .flatMap(sector => sector.difficulties.map((model, index) => [
      sector.sector, difficultyNames[index], model.nominalSectorFrames,
      model.rows.filter(row => row.mayCutAtSectorEnd).length,
      model.rows.filter(row => row.finishFrame === null || row.earlierLifetimeUnknown).length,
    ]));
  const tables = [
    ["Sources and art", `Retail  ${route.retailSource}\nDebug   ${route.debugSource ?? "—"}\nInput   ${route.source} (source ID ${sourceLevel}, core ID ${compiled.level})\nEnemy hull ${art.enemyHullStyle} · Allied steel ${art.alliedSteel} · Boss ${art.boss} (asset ${bossAsset})`],
    ["Sector sequence", table(["Sector", "Kind", "World rows", "Rows", "Archetypes",
      "Light", "Heavy", "Hazards", "Waves"], sectorTable)],
    ["WaveDefs", table(["Sector", "Row", "Archetype", "Escort", "Count", "Spacing", "HPOS", "Path", "Mirror", "After"], waveTable)],
    ["Traversal rows", table(["Route", "Space", "Capital", "Asteroid", "Total"], [[`Level ${levelId}`, route.space, route.capital, route.asteroid, route.total],
      ...bands.map(band => [band.region, band.space, band.capital, band.asteroid, band.total])])],
    ["Encoded occupancy", table(["Block", "Used", "Capacity"], budgets)],
    ["PAL frame peaks", timing.length ? table(["Route", "Cycles", "Report"], timing.map(row => [row.route, row.cycles, row.report])) : "Supply focused reports with --timing=REPORT."],
  ];
  if (pathEnvelopes.length) tables.push(["Path envelopes · no-fire estimates",
    table(["Sector", "Difficulty", "Sector frames", "Possible cutoffs", "Needs replay"], pathEnvelopes)]);
  if (compiled.warnings.length) tables.push(["Compiler findings", compiled.warnings.join("\n")]);
  const out = path.resolve(values("--out=").at(-1) ?? ".cache/level-preview");
  fs.mkdirSync(out, { recursive: true });
  const base = path.join(out, `level-${levelId}${fixture ? "-late" : retail ? "" : "-debug"}`);
  const shotPaths = values("--shot=");
  const shotFile = `${base}-contact.png`;
  if (shotPaths.length) writeContact(shotPaths, shotFile);
  const data = compiled.payload.subarray(PAYLOAD_OFFSET.path);
  const waves = compiled.waves.filter(wave => wave.path !== undefined).map(wave => ({
    label: `Sector ${wave.sector} · row ${wave.row} · ${wave.path}`,
    lines: [false, ...(wave.mirror ? [true] : [])].map(mirror => pathPoints(wave, data, mirror)),
  }));
  const capitals = compiled.sectors.filter(sector => sector.kindName === "capital").map(sector => ({
    rows: compiled.geometry.hullRows, spans: capitalSpans(compiled, sector.index),
  }));
  const timeline = { route, bands, budgets, timing, capitals, chains: compiled.chainExpansions, timeline: compiled.timeline };
  fs.writeFileSync(`${base}-timeline.json`, JSON.stringify(timeline, null, 2) + "\n");
  fs.writeFileSync(`${base}.html`, html({ title, tables, waves, capitals,
    contact: shotPaths.length ? htmlEscape(path.basename(shotFile)) : null }));
  console.log([title, ...tables.flat(), `\nPreview  ${relative(base)}.html`,
    `Timeline ${relative(base)}-timeline.json`, ...(shotPaths.length ? [`Contact  ${relative(shotFile)}`] : [])].join("\n"));
}

main();
