// VS65-185 (owner smoke 2026-12-04, the friend/foe rule): "the player ship,
// its wingmen/friendly objects and player shots keep the friendly blue family;
// every enemy uses a clearly different hostile hue family, on every level
// palette". This module models every level's gameplay palette and the colours
// each enemy and friendly sprite draws in, measures them, and renders the
// per-level boards.
//
//   node scripts/friend-foe-colours.mjs [--base=<git ref>] [--out=DIR]
//       [--captures=DIR --base-captures=DIR]
//
// --out writes colour-boards/L01..L12.png, region-types.png, measures.json
// and measures.md. --base renders the "before" column from that commit's
// data with the rules of the time (an enemy look's S and a hostile shot's %10
// drew COLPF1, the allied steel). --captures / --base-captures add each
// level's boss band from a gauntlet critic pack (L<n>-D1-boss-engage-*.png).
//
// Colours are the Atari800 PAL palette the owner sees (atari800-pal-palette).
// A colour's family is its hue nibble: 0 neutral, 1 and F amber (the pickup
// capsule's gold), 2-6 hostile (orange-red, red, magenta, purple, violet),
// 7-B friendly (blue-violet, the allied steel, azure, the player's mint,
// sea green), C-E green/olive (neither side).
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { atari800PalRgb, atari800PalDistance } from "./atari800-pal-palette.mjs";
import { applyCampaignLevel, bomberRamp } from "./level-compiler.mjs";
import { hostileWeaponGlyphRows } from "./fighter-weapons.mjs";
import { createImage, decodePng, encodePng } from "./pages/png.mjs";
import { textBitmap } from "./pages/font.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const FRIENDLY_HUES = Object.freeze([7, 8, 9, 10, 11]);
export const HOSTILE_HUES = Object.freeze([2, 3, 4, 5, 6]);
export const family = (value) => {
  const hue = value >> 4;
  if (hue === 0) return "neutral";
  if (hue === 1 || hue === 15) return "amber";
  if (HOSTILE_HUES.includes(hue)) return "hostile";
  if (FRIENDLY_HUES.includes(hue)) return "friendly";
  return "green";
};
const hex = (v) => v.toString(16).toUpperCase().padStart(2, "0");

// --- data readers -------------------------------------------------------------
export function reader(ref = null) {
  const text = (file) => ref === null
    ? fs.readFileSync(path.join(root, file), "utf8")
    : execFileSync("git", ["show", `${ref}:${file}`], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
  return { ref, text, json: (file) => JSON.parse(text(file)) };
}

// The 6502 sources the art lives in: the stock Light glyphs (src/main.s) and
// the player ship.
function byteRows(source, labelName, count) {
  const at = source.indexOf(`\n${labelName}:`);
  if (at < 0) throw new Error(`no ${labelName}`);
  const bytes = [];
  for (const line of source.slice(at).split("\n").slice(1)) {
    const match = /^\s+\.byte\s+(.+?)\s*(;.*)?$/.exec(line);
    if (!match) { if (bytes.length) break; continue; }
    for (const item of match[1].split(",")) {
      const t = item.trim();
      bytes.push(t.startsWith("%") ? parseInt(t.slice(1), 2) : parseInt(t.slice(1), 16));
    }
    if (bytes.length >= count) break;
  }
  return bytes.slice(0, count);
}
// A Light pair (16 B: left cell rows, right cell rows) as 8 rows of 8 pixel values 0-3.
const pairPixels = (bytes) => Array.from({ length: 8 }, (_, row) =>
  [bytes[row], bytes[8 + row]].flatMap((b) => [6, 4, 2, 0].map((s) => (b >> s) & 3)));

// --- the model of one state (before / after) ---------------------------------
export function model(read = reader(), { legacy = false } = {}) {
  const campaign = read.json("assets/levels/campaign.json");
  const mainSource = read.text("src/main.s");
  const weapons = read.json("assets/graphics/fighter-weapons.json");
  const roster = read.json("assets/graphics/enemy-roster.json");
  const hulls = read.json("assets/graphics/capital-hulls.json");
  const lockbolt = read.json("assets/regions/types/lockbolt.json");
  const bindings = read.json("assets/regions/bindings.json").bindings;
  const glyph = [...byteRows(mainSource, "light_glyph", 16), ...byteRows(mainSource, "light_interceptor_glyph", 16)];
  const playerShape = byteRows(mainSource, "player_shape", 16);
  const cyan = weapons.player_fighter.colourValue;
  const shield = Number.parseInt(/^PLAYER_SHIELD_HULL_COLOR = \$(\w+)/m.exec(mainSource)[1], 16);
  const shellBody = byteRows(read.text("src/integration-glue.s"), "capital_shell_glyph_source", 8);
  const shellNoseMask = Number.parseInt(/sta CHARSET\+CAPITAL_SHELL_LEFT_GLYPH\*8,x[^]*?and #\$(\w+)/.exec(mainSource)[1], 16);
  const shell = pairPixels([...shellBody, ...shellBody.map((r) => ((r & shellNoseMask) << 2) & 255)]);
  const usesImpactStreak = /lda #\$FE +; shell pair/.test(read.text("src/hybrid/light-kernel.s"));
  // Pixel letters of an enemy look: S drew COLPF1 until VS65-185 (legacy).
  const letter = { ".": 0, W: 1, S: legacy ? 2 : 3, R: 3 };
  const look = (rows) => rows.map((row) => [...row].map((c) => letter[c]));
  // A hostile shot as the compiler builds it (VS65-185: steel draws the hostile
  // hue; VS65-230: the highlight too - no bright head); the legacy rows raw.
  const shot = (rows) => (legacy ? rows.map((row) => parseInt(row, 2)) : hostileWeaponGlyphRows(rows, "shot"))
    .map((value) => [6, 4].map((s) => (value >> s) & 3));
  const classRows = Object.fromEntries(weapons.hostileWeaponVisuals.classes.map((c) => [c.id.toLowerCase(), c.leftPhaseRows]));
  const levels = campaign.levels.map((entry) => {
    const file = `assets/levels/${entry.source}`;
    let source = read.json(file);
    if (!legacy) source = applyCampaignLevel(source, entry, file, { campaign });
    const region = campaign.regions.find((r) => r.key === entry.region);
    const colour = (v) => typeof v === "string" ? parseInt(v.slice(1), 16) : v;
    const pf3 = colour(source.payload.heavyLook.colour);
    const palette = [0x00, source.look?.highlight ?? 0x0e, source.look?.steel ?? region.steel, cyan, pf3];
    // [COLBK, COLPF0, COLPF1, COLPF2, COLPF3]; Light/hostile pixel v shows
    // palette[v === 3 ? 4 : v] (the hostile attribute), allied %11 palette[3].
    const bomber = legacy ? [0xc0, 0x28, 0xc6, 0xc8, 0xc8, 0xc8] : bomberRamp(colour(region.bomber));
    const enemies = [];
    const light = (name, pixels, kind = "light") => enemies.push({ name, kind, pixels });
    light("wingman", pairPixels(glyph.slice(0, 16)));
    light("interceptor", pairPixels(glyph.slice(16, 32)));
    // VS65-230: on a white- or grey-highlight level a level look's W draws the
    // hostile hue (level-compiler.mjs lightLookPixel), as a region type's does.
    const neutral = !legacy && (palette[1] >> 4) === 0;
    for (const appearance of source.payload.appearances ?? []) {
      light(appearance.name, look(neutral ? appearance.rows.map((row) => row.replaceAll("W", "R")) : appearance.rows));
    }
    // VS65-195: each bound type's own look (the Scuttle joined the Lockbolt);
    // the armed rows replace the look's from fromRow (scripts/region-content.mjs).
    for (const binding of bindings.filter((b) => b.level === entry.id)) {
      const type = binding.type === "lockbolt" ? lockbolt : read.json(`assets/regions/types/${binding.type}.json`);
      const armedRows = [...type.look.rows];
      type.look.armed.rows.forEach((row, i) => { armedRows[(type.look.armed.fromRow ?? 0) + i] = row; });
      // ... and on a white- or grey-highlight level a type with
      // look.onWhiteHighlight "R" draws its W pixels in the hostile hue.
      const noWhite = !legacy && type.look.onWhiteHighlight === "R" && (palette[1] >> 4) === 0;
      const tint = (rows) => (noWhite ? rows.map((row) => row.replaceAll("W", "R")) : rows);
      light(`${binding.type} rest`, look(tint(type.look.rows)), "region");
      light(`${binding.type} armed`, look(tint(armedRows)), "region");
      // VS65-198: the armed pulse and hit frames, each a span over the armed
      // rows (the warning's other cells; named "... armed" like it). VS65-250:
      // and a lock type's lock frame (the Harpoon's).
      for (const frame of ["pulse", "hit", "lock"]) {
        const source = type.look.armed[frame];
        if (source === undefined) continue;
        const rows = [...armedRows];
        source.rows.forEach((row, i) => { rows[(source.fromRow ?? 0) + i] = row; });
        light(`${binding.type} ${frame} armed`, look(tint(rows)), "region");
      }
      // VS65-216: a blocked shot's own frame on the shut box (the Shutter's),
      // hostile hue only; named an impact like the streak it replaces.
      if (type.look.block) {
        const rows = [...type.look.rows];
        type.look.block.rows.forEach((row, i) => { rows[(type.look.block.fromRow ?? 0) + i] = row; });
        light(`${binding.type} block impact`, look(tint(rows)), "region");
      }
      if (usesImpactStreak) light(`${binding.type} impact`, shell, "region");
      else enemies.push({ name: `${binding.type} impact`, kind: "allied", pixels: look(type.look.rows) });
    }
    // VS65-192: the debris bank (one phase of each variant), drawn with inverse
    // codes since then - selector 3 is the hostile COLPF3. Before, its 1/2
    // selectors showed the highlight and steel (legacy: the allied attribute).
    const effects = read.json("assets/graphics/entity-effects.json");
    for (const variant of effects.debrisVisuals.variants) {
      // VS65-230: the build emits the bank's highlight (1) as the hostile 3.
      const pixels = pairPixels(variant.phases[0].flat()).map((row) => row.map((v) => (!legacy && v === 1 ? 3 : v)));
      if (legacy || pixels.flat().includes(2)) enemies.push({ name: `debris ${variant.id}`, kind: "allied", pixels });
      else enemies.push({ name: `debris ${variant.id}`, kind: "debris", pixels });
    }
    const overrides = Object.fromEntries((source.payload.weapons ?? []).map((w) => [w.class, w.rows]));
    for (const id of ["pulse", "laser", "bomber"]) {
      enemies.push({ name: `${id} shot`, kind: "shot", pixels: shot(overrides[id] ?? classRows[id]) });
    }
    const pmg = (rows) => rows.map((r) => [...(typeof r === "number" ? r.toString(2).padStart(8, "0") : r)].map(Number));
    enemies.push({ name: "raider", kind: "pmg", width: 2, pixels: pmg(source.payload.heavyLook.rows), colour: pf3 });
    const bomberBody = pmg(roster.archetypes[2].body);
    for (const [label, hp] of [["bomber", 5], ["bomber hp2", 2], ["bomber hp1", 1]]) {
      enemies.push({ name: label, kind: "pmg", width: 4, pixels: bomberBody, colour: bomber[hp] });
    }
    const style = hulls.enemyStyles[region.hullStyle - 1];
    const hullGlyphs = style.glyphs.filter((g) => g.pixels.join("").replace(/0/g, "").length > 0).slice(0, 5);
    // VS65-227 hostileHullTrim: on a white- or grey-highlight level the hull's
    // pixel 1 draws the hostile hue.
    const trim = (v) => (!legacy && v === 1 && (palette[1] >> 4) === 0 ? 3 : v);
    enemies.push({ name: "enemy capital", kind: "hull", pixels: Array.from({ length: 8 }, (_, row) =>
      hullGlyphs.flatMap((g) => [...g.pixels[row]].map(Number).map(trim))) });
    const turret = (side, kind, glyphs) => ({ name: `${side} turret`, kind,
      pixels: Array.from({ length: 8 }, (_, row) => glyphs.flatMap((g) => [...g.pixels[row]].map(Number))) });
    enemies.push(turret("enemy", "hull", hulls.core.enemyTurret));
    enemies.push({ name: "enemy BROADSIDE", kind: "shell", pixels: shell });
    const allied = hulls.allied.glyphs.slice(0, 5);
    const friendly = [
      { name: "player", kind: "pmg", width: 2, pixels: pmg(playerShape), colour: 0x0e },
      { name: "shield", kind: "pmg", width: 2, pixels: pmg(playerShape), colour: shield },
      { name: "player shot", kind: "allied", pixels: Array.from({ length: 8 }, (_, r) => [0, r % 4 < 2 ? 3 : 0, 0, 0]) },
      { name: "allied capital", kind: "allied", pixels: Array.from({ length: 8 }, (_, row) =>
        allied.flatMap((g) => [...g.pixels[row]].map(Number))) },
      turret("allied", "allied", hulls.core.alliedTurret),
      { name: "allied BROADSIDE", kind: "allied", pixels: shell },
      { name: "star", kind: "allied", pixels: [[0, 0, 0], [0, 2, 0], [0, 0, 0]] },
    ];
    return { id: entry.id, region: entry.region, boss: entry.boss, palette, bomber, enemies, friendly };
  });
  return { levels, regions: campaign.regions };
}

// The Atari colour value each pixel of a sprite shows.
export function spriteColours(sprite, palette) {
  return sprite.pixels.map((row) => row.map((v) => {
    if (v === 0) return null;
    if (sprite.kind === "pmg") return sprite.colour;
    if (sprite.kind === "allied") return palette[v];            // positive codes: %11 = COLPF2
    return palette[v === 3 ? 4 : v];                              // hostile attribute: %11 = COLPF3
  }));
}

const meanRgb = (values) => {
  const sum = [0, 0, 0];
  for (const v of values) atari800PalRgb(v).forEach((c, i) => { sum[i] += c; });
  return sum.map((c) => c / values.length);
};
const rgbDistance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const luminance = (v) => {
  const [r, g, b] = atari800PalRgb(v).map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

// --- the measures -------------------------------------------------------------
export function measure(state) {
  return state.levels.map((level) => {
    const friendlyColours = [level.palette[2], level.palette[3]];
    const enemies = level.enemies.map((sprite) => {
      const values = spriteColours(sprite, level.palette).flat().filter((v) => v !== null);
      const share = (name) => values.filter((v) => family(v) === name).length / values.length;
      const mean = meanRgb(values);
      return {
        name: sprite.name, kind: sprite.kind, pixels: values.length,
        colours: [...new Set(values)].map(hex),
        friendly: share("friendly"), hostile: share("hostile"), neutral: share("neutral"), amber: share("amber"), green: share("green"),
        mean: mean.map((c) => Math.round(c)),
        toFriend: Math.round(Math.min(...friendlyColours.map((f) => rgbDistance(mean, atari800PalRgb(f))))),
        silhouette: sprite.pixels.map((row) => row.map((v) => (v ? 1 : 0))),
      };
    });
    const lights = enemies.filter((e) => e.kind === "light" || e.kind === "region");
    const pairs = [];
    for (let i = 0; i < lights.length; i += 1) {
      for (let j = i + 1; j < lights.length; j += 1) {
        if (lights[i].name.endsWith("armed") || lights[j].name.endsWith("armed")) continue;
        const a = lights[i].silhouette.flat(), b = lights[j].silhouette.flat();
        const union = a.filter((v, k) => v || b[k]).length, inter = a.filter((v, k) => v && b[k]).length;
        pairs.push({ a: lights[i].name, b: lights[j].name, colour: Math.round(rgbDistance(lights[i].mean, lights[j].mean)),
          shape: Math.round(100 * (1 - inter / union)) });
      }
    }
    // A bolt against the player's mint: its mean colour's RGB distance and the
    // share of its pixels in the hostile hue (critic round 3 M2 measured the
    // white head against the mint, 1.12:1 - the head is COLPF0, unchanged).
    const shots = enemies.filter((e) => e.kind === "shot").map((e) => ({ name: e.name,
      toMint: Math.round(rgbDistance(e.mean, atari800PalRgb(level.palette[3]))),
      body: e.colours, hostile: Math.round(100 * e.hostile), blue: Math.round(100 * e.friendly) }));
    const bomber = level.bomber[5];
    return {
      level: level.id, region: level.region, boss: level.boss,
      palette: { COLPF0: hex(level.palette[1]), COLPF1: hex(level.palette[2]), COLPF2: hex(level.palette[3]), COLPF3: hex(level.palette[4]),
        bomber: level.bomber.slice(1, 4).reverse().map(hex) },
      enemies: enemies.map(({ silhouette, ...rest }) => rest), pairs, shots,
      bomberToRegion: Math.round(atari800PalDistance(bomber, level.palette[4])),
      bomberToCritical: Math.round(atari800PalDistance(bomber, 0x28)),
      worstFriendlyShare: Math.max(...enemies.map((e) => e.friendly)),
      minPairColour: pairs.length ? Math.min(...pairs.map((p) => p.colour)) : null,
    };
  });
}

// --- the boards ---------------------------------------------------------------
const GREY = [48, 48, 48], TEXT = [211, 211, 211], DIM = [137, 137, 137];
function put(image, x, y, rgb) {
  if (x < 0 || y < 0 || x >= image.width || y >= image.height) return;
  image.data.set([...rgb, 255], (y * image.width + x) * 4);
}
function fill(image, x, y, w, h, rgb) { for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) put(image, x + i, y + j, rgb); }
function text(image, x, y, string, rgb = TEXT, scale = 2) {
  const bitmap = textBitmap(string.replace(/[^0-9A-Za-z\-./:?> ]/g, " "));
  for (let j = 0; j < bitmap.height; j += 1) for (let i = 0; i < bitmap.width; i += 1) {
    if (bitmap.bit(i, j)) fill(image, x + i * scale, y + j * scale, scale, scale, rgb);
  }
  return bitmap.width * scale;
}
// One colour clock is CX pixels wide and one scanline CY tall (PAL's 2:1).
const CX = 8, CY = 4;
function sprite(image, x, y, s, palette) {
  const colours = spriteColours(s, palette);
  const clock = s.kind === "pmg" ? s.width : 1;
  colours.forEach((row, j) => row.forEach((v, i) => {
    if (v !== null) fill(image, x + i * clock * CX, y + j * CY, clock * CX, CY, atari800PalRgb(v));
  }));
  return { w: (colours[0]?.length ?? 0) * clock * CX, h: colours.length * CY };
}
function spriteSize(s) {
  const clock = s.kind === "pmg" ? s.width : 1;
  return { w: s.pixels[0].length * clock * CX, h: s.pixels.length * CY };
}

function bossBand(capturesDir, level) {
  if (!capturesDir || !fs.existsSync(capturesDir)) return null;
  const file = fs.readdirSync(capturesDir).find((f) => new RegExp(`^L${level}-D1-boss-engage-h\\d+\\.png$`).test(f));
  if (!file) return null;
  const png = decodePng(fs.readFileSync(path.join(capturesDir, file)));
  // 3x captures of the 336 x 240 viewport: the band and the space below it.
  const out = createImage(336, 110, 4);
  for (let y = 0; y < 110; y += 1) for (let x = 0; x < 336; x += 1) {
    const from = ((y * 3 + 1) * png.width + x * 3 + 1) * png.channels;
    out.data.set([png.data[from], png.data[from + 1], png.data[from + 2], 255], (y * 336 + x) * 4);
  }
  return { file, image: out };
}

export function board(after, before, measures, { captures = null, baseCaptures = null } = {}) {
  const W = 1500;
  const tiles = [];
  const pairOf = (list, name) => list.find((s) => s.name === name);
  for (const s of after.friendly) tiles.push({ section: "FRIENDLY", name: s.name, after: s, before: pairOf(before?.friendly ?? [], s.name) });
  const names = [...new Set([...(before?.enemies ?? []).map((s) => s.name), ...after.enemies.map((s) => s.name)])];
  for (const name of names) tiles.push({ section: "ENEMY", name, after: pairOf(after.enemies, name), before: pairOf(before?.enemies ?? [], name) });
  const tileW = 360, tileH = 180, cols = 4;
  const bands = [bossBand(baseCaptures, after.id), bossBand(captures, after.id)];
  const bandH = bands.some(Boolean) ? 2 * 110 + 60 : 0;
  const rows = Math.ceil(tiles.length / cols);
  const image = createImage(W, 120 + rows * tileH + bandH + 20, 4, [16, 16, 16, 255]);
  const m = measures.find((x) => x.level === after.id);
  text(image, 16, 12, `L${after.id} ${after.region} - BOSS ${after.boss}`, TEXT, 3);
  const pal = (p) => `PF0 ${hex(p[1])} PF1 ${hex(p[2])} PF2 ${hex(p[3])} PF3 ${hex(p[4])}`;
  text(image, 16, 52, `BEFORE ${before ? pal(before.palette) : "-"}  BOMBER ${before ? hex(before.bomber[5]) : "-"}`, DIM);
  text(image, 16, 78, `AFTER  ${pal(after.palette)}  BOMBER ${hex(after.bomber[5])}/${hex(after.bomber[2])}/${hex(after.bomber[1])}   WORST ENEMY BLUE SHARE ${Math.round(m.worstFriendlyShare * 100)}`, TEXT);
  tiles.forEach((tile, index) => {
    const x0 = 16 + (index % cols) * tileW, y0 = 110 + Math.floor(index / cols) * tileH;
    fill(image, x0, y0, tileW - 8, tileH - 8, [24, 24, 24]);
    text(image, x0 + 6, y0 + 6, `${tile.section === "FRIENDLY" ? "F" : "E"} ${tile.name}`, tile.section === "FRIENDLY" ? [134, 178, 234] : [224, 148, 156]);
    const area = { x: x0 + 6, y: y0 + 34, w: (tileW - 20) / 2, h: tileH - 50 };
    for (const [k, s, p] of [[0, tile.before, before?.palette], [1, tile.after, after.palette]]) {
      const ax = area.x + k * (area.w + 4);
      fill(image, ax, area.y, area.w, area.h, [0, 0, 0]);
      text(image, ax + 2, area.y + area.h - 12, k ? "AFTER" : "BEFORE", GREY, 1);
      if (!s || !p) { text(image, ax + 40, area.y + 40, "NONE", GREY); continue; }
      const size = spriteSize(s);
      const scale = Math.min(1, area.w / size.w, (area.h - 14) / size.h);
      if (scale < 1) {
        // Too large at full size (the Bomber's QUAD body): half the clocks.
        const half = { ...s, width: Math.max(1, (s.width ?? 1) / 2) };
        sprite(image, ax + 4, area.y + 4, half, p);
      } else sprite(image, ax + (area.w - size.w) / 2, area.y + (area.h - 14 - size.h) / 2, s, p);
    }
  });
  if (bandH) {
    const y0 = 120 + rows * tileH;
    bands.forEach((band, k) => {
      const y = y0 + k * 125;
      text(image, 16, y, `${k ? "AFTER" : "BEFORE"} BOSS BAND ${band ? band.file.replace(".png", "") : "NOT CAPTURED"}`, DIM);
      if (!band) return;
      for (let j = 0; j < 110; j += 1) for (let i = 0; i < 336; i += 1) {
        const from = (j * 336 + i) * 4;
        fill(image, 16 + i * 2, y + 16 + j, 2, 1, [band.image.data[from], band.image.data[from + 1], band.image.data[from + 2]]);
      }
    });
  }
  return image;
}

function markdown(after, before) {
  const lines = ["# Friend/foe colour measures", "",
    "Atari800 PAL palette. Family by hue nibble: 2-6 hostile, 7-B friendly (allied steel and player fire), 0 neutral, 1 amber (the capsule's gold), C-E green.",
    "`blue %` = share of the sprite's lit pixels in the friendly family; `to friend` = RGB distance of the sprite's mean colour to the nearest friendly colour (level steel, player fire, Shield pulse); pairs = same-level Light types (mean-colour RGB distance / silhouette difference %).", ""];
  lines.push("| L | PF0 | PF1 | PF3 before -> after | Bomber before -> after | worst enemy blue % before -> after | min Light pair colour after | bolts: RGB to mint / hostile % / blue %, before -> after | Bomber to own region | Bomber to critical |",
    "| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |");
  after.forEach((a, i) => {
    const b = before?.[i];
    const shot = (m) => m.shots.map((s) => `${s.name.split(" ")[0]} ${s.toMint}/${s.hostile}%/${s.blue}%`).join(", ");
    lines.push(`| ${a.level} | $${a.palette.COLPF0}${b && b.palette.COLPF0 !== a.palette.COLPF0 ? ` (was $${b.palette.COLPF0})` : ""} | $${a.palette.COLPF1} | ${b ? `$${b.palette.COLPF3}` : "-"} -> $${a.palette.COLPF3} | ${b ? b.palette.bomber.map((v) => `$${v}`).join("/") : "-"} -> ${a.palette.bomber.map((v) => `$${v}`).join("/")} | ${b ? Math.round(b.worstFriendlyShare * 100) : "-"} -> ${Math.round(a.worstFriendlyShare * 100)} | ${a.minPairColour} | ${b ? shot(b) : "-"} -> ${shot(a)} | ${a.bomberToRegion} | ${a.bomberToCritical} |`);
  });
  lines.push("", "## Per enemy (after)", "", "| L | sprite | colours | blue % | hostile % | neutral % | to friend |", "| --- | --- | --- | ---: | ---: | ---: | ---: |");
  for (const a of after) for (const e of a.enemies) {
    lines.push(`| ${a.level} | ${e.name} | ${e.colours.map((c) => `$${c}`).join(" ")} | ${Math.round(e.friendly * 100)} | ${Math.round(e.hostile * 100)} | ${Math.round(e.neutral * 100)} | ${e.toFriend} |`);
  }
  lines.push("", "## Same-level Light pairs (after)", "", "| L | pair | colour | shape % |", "| --- | --- | ---: | ---: |");
  for (const a of after) for (const p of a.pairs) lines.push(`| ${a.level} | ${p.a} / ${p.b} | ${p.colour} | ${p.shape} |`);
  return lines.join("\n") + "\n";
}

// --- the planned region types (VS65-165/171 silhouettes, VS65-177 grids) -------
// Digits: 0 black, 1 COLPF0, 2 COLPF1 (the allied steel - no longer allowed),
// 3 COLPF3. VS65-177's recipes used COLPF1 for three of its four mixtures;
// under the friend/foe rule only COLPF0 (the level's highlight) and COLPF3
// (the region's hue) are left, so a recipe is a mapping of the grid's 1/2/3
// onto W/R, and the mean colour of a two-colour sprite is fixed by its COLPF3
// share: two types on one level differ by |share a - share b| x the level's
// COLPF0-COLPF3 distance.
export const PLANNED_TYPES = Object.freeze({
  scuttle: ["22000022", "21200212", "22211222", "22200222", "22000022", "01000010", "02000020", "00000000"],
  spire: ["00033000", "00311100", "00011000", "00011000", "00111100", "01133110", "11100111", "00000000"],
  shutter: ["33333333", "32233223", "32300323", "33322333", "33222333", "03300330", "00200300", "00000000"],
  bracket: ["00000000", "01100110", "31100113", "31000013", "11000011", "13000031", "01111110", "00111100"],
  barb: ["00033000", "03033030", "00233200", "23322332", "00233200", "03033030", "00033000", "00000000"],
  sever: ["00022200", "00211210", "01211200", "11221000", "00122200", "00001210", "00000220", "00000000"],
  harpoon: ["00031000", "00011000", "00111100", "01311310", "01011010", "00011000", "00011000", "00033000"],
  railjack: ["22000022", "21222222", "21222212", "02211220", "22222222", "10200201", "00200200", "00000000"],
  gatekeeper: ["23300332", "32300323", "32333323", "33222233", "33300333", "32000023", "33000033", "00000000"],
  sledge: ["00000000", "00000000", "00111100", "31111113", "31111113", "31111113", "00111100", "00000000"],
});
// VS65-177's reveal schedule (campaign-enemies-v2 §3.4) without L1, which flies
// stock enemies only since VS65-185.
export const TYPE_POOLS = Object.freeze({
  2: ["lockbolt"], 3: ["scuttle", "lockbolt"], 4: ["spire", "scuttle"], 5: ["shutter", "spire", "lockbolt"],
  6: ["bracket", "shutter", "scuttle"], 7: ["barb", "spire", "lockbolt"], 8: ["sever", "barb", "bracket"],
  9: ["harpoon", "sever", "shutter"], 10: ["railjack", "harpoon", "barb"], 11: ["gatekeeper", "railjack", "spire"],
  12: ["sledge", "gatekeeper", "lockbolt"],
});
// The types with timed COLPF0 lamps (VS65-177: Bracket, Harpoon, Sledge keep them).
const LAMPS = { bracket: [5], harpoon: [7], sledge: [4] };
// Every mapping of the grid's highlight (1), structure (2) and hostile (3)
// digits onto W (COLPF0) or R (COLPF3), named by its letters for 1-2-3.
export const RECIPES = Object.freeze(Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((bits) => {
  const map = { 1: bits & 4 ? 3 : 1, 2: bits & 2 ? 3 : 1, 3: bits & 1 ? 3 : 1 };
  return [[1, 2, 3].map((d) => (map[d] === 3 ? "R" : "W")).join(""), map];
})));
// A lamp (VS65-177: Bracket, Harpoon, Sledge time two COLPF0 pixels) stays W.
const recipePixels = (grid, recipe, lamps = []) => grid.map((row, y) => [...row].map((d) =>
  (d === "0" ? 0 : d === "1" && lamps.includes(y) ? 1 : recipe[d])));
const hostileShare = (pixels) => {
  const lit = pixels.flat().filter(Boolean);
  return lit.filter((v) => v === 3).length / lit.length;
};

export function planRegionTypes(state, lockboltLook) {
  const levelPalette = Object.fromEntries(state.levels.map((l) => [l.id, l.palette]));
  const lockbolt = hostileShare(lockboltLook);
  const options = Object.fromEntries(Object.entries(PLANNED_TYPES).map(([name, grid]) => [name,
    Object.entries(RECIPES).map(([recipe, map]) => ({ recipe, share: hostileShare(recipePixels(grid, map, LAMPS[name])) }))
      .filter((o) => o.share >= 0.5)]));
  const names = Object.keys(PLANNED_TYPES);
  const weight = (level) => atari800PalDistance(levelPalette[level][1], levelPalette[level][4]);
  // Every same-level pair already differs in silhouette (at least a third of
  // its pixels); the colour mixture has to carry the pairs whose silhouettes
  // are most alike (under 60 % different), so those set the score, the rest
  // break ties.
  const silhouette = (t) => (t === "lockbolt" ? lockboltLook : PLANNED_TYPES[t].map((row) => [...row].map(Number))).flat().map(Boolean);
  const shapeOf = (a, b) => {
    const [sa, sb] = [silhouette(a), silhouette(b)];
    return 1 - sa.filter((v, k) => v && sb[k]).length / sa.filter((v, k) => v || sb[k]).length;
  };
  const pairList = Object.entries(TYPE_POOLS).flatMap(([level, pool]) => pool.flatMap((a, i) =>
    pool.slice(i + 1).map((b) => ({ level: Number(level), a, b, close: shapeOf(a, b) < 0.6 }))));
  let best = null;
  const choice = {};
  const score = () => {
    let close = Infinity, all = Infinity;
    for (const p of pairList) {
      const share = (t) => (t === "lockbolt" ? lockbolt : choice[t].share);
      const d = Math.abs(share(p.a) - share(p.b)) * weight(p.level);
      all = Math.min(all, d);
      if (p.close) close = Math.min(close, d);
    }
    return close * 1000 + all;
  };
  const walk = (index) => {
    if (index === names.length) {
      const s = score();
      if (best === null || s > best.score) best = { score: s, choice: { ...choice } };
      return;
    }
    for (const option of options[names[index]]) { choice[names[index]] = option; walk(index + 1); }
  };
  walk(0);
  const pairs = [];
  for (const [level, pool] of Object.entries(TYPE_POOLS)) {
    const palette = levelPalette[level];
    const pixels = (t) => (t === "lockbolt" ? lockboltLook : recipePixels(PLANNED_TYPES[t], RECIPES[best.choice[t].recipe], LAMPS[t]));
    for (let i = 0; i < pool.length; i += 1) for (let j = i + 1; j < pool.length; j += 1) {
      const [a, b] = [pixels(pool[i]), pixels(pool[j])];
      const mean = (p) => meanRgb(p.flat().filter(Boolean).map((v) => palette[v === 3 ? 4 : v]));
      const sa = a.flat().map(Boolean), sb = b.flat().map(Boolean);
      const union = sa.filter((v, k) => v || sb[k]).length, inter = sa.filter((v, k) => v && sb[k]).length;
      pairs.push({ level: Number(level), a: pool[i], b: pool[j], colour: Math.round(rgbDistance(mean(a), mean(b))),
        shape: Math.round(100 * (1 - inter / union)) });
    }
  }
  return { choice: best.choice, minColour: Math.min(...pairs.map((p) => p.colour)),
    minCloseColour: Math.min(...pairs.filter((p) => p.shape < 60).map((p) => p.colour)),
    minShape: Math.min(...pairs.map((p) => p.shape)), lockboltShare: lockbolt, pairs };
}

function regionTypeBoard(state, plan, lockboltLook) {
  const rows = Object.entries(TYPE_POOLS);
  const image = createImage(1300, 80 + rows.length * 120, 4, [16, 16, 16, 255]);
  text(image, 16, 12, "PLANNED REGION TYPES - HOSTILE RECIPES ON EACH LEVEL PALETTE", TEXT, 2);
  text(image, 16, 40, `SAME-LEVEL PAIRS: SILHOUETTE DIFFERS >= ${plan.minShape}   COLOUR >= ${plan.minCloseColour} WHERE SILHOUETTES ARE CLOSEST   NO COLPF1`, DIM, 2);
  rows.forEach(([level, pool], r) => {
    const palette = state.levels.find((l) => l.id === Number(level)).palette;
    const y = 80 + r * 120;
    text(image, 16, y + 40, `L${level}`, TEXT, 3);
    pool.forEach((name, i) => {
      const x = 110 + i * 390;
      const pixels = name === "lockbolt" ? lockboltLook : recipePixels(PLANNED_TYPES[name], RECIPES[plan.choice[name].recipe], LAMPS[name]);
      fill(image, x, y, 380, 110, [0, 0, 0]);
      sprite(image, x + 12, y + 20, { kind: "light", pixels }, palette);
      const share = Math.round(100 * hostileShare(pixels));
      text(image, x + 100, y + 20, name, TEXT, 2);
      text(image, x + 100, y + 48, `${name === "lockbolt" ? "BUILT" : plan.choice[name].recipe} R ${share}`, DIM, 2);
    });
  });
  return image;
}

// Boss lasers before / after: the idle Citadel guide, the warning pair and the beam.
function laserStrip(image, x, y, columns) {
  columns.forEach(([label, colours], i) => {
    const cx = x + i * 150;
    text(image, cx, y, label, DIM, 1);
    colours.forEach((c, k) => {
      if (c !== null) fill(image, cx + k * 24, y + 14, 16, 60, atari800PalRgb(c));
    });
    text(image, cx, y + 80, colours.filter((c) => c !== null).map((c) => contrast(c, 0).toFixed(1)).join(" "), DIM, 1);
  });
}
export const LASERS = Object.freeze({
  before: { guide: [0x6a, 0x0e, 0x0e, 0x6a], warning: [0x0e, 0x1c], beam: [0x4a] },
  after: { guide: [null, 0x6a, 0x6a, null], warning: [0x16, 0x1a], beam: [0x4c] },
});

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, "").split("="); return [k, v ?? true]; }));
  const after = model();
  const base = args.has("base") ? reader(args.get("base")) : null;
  const before = base ? model(base, { legacy: !base.text("src/main.s").includes("no enemy wears it") }) : null;
  const afterMeasures = measure(after), beforeMeasures = before ? measure(before) : null;
  if (args.has("out")) {
    const out = path.resolve(String(args.get("out")));
    fs.mkdirSync(out, { recursive: true });
    for (const level of after.levels) {
      const image = board(level, before?.levels.find((l) => l.id === level.id), afterMeasures,
        { captures: args.get("captures"), baseCaptures: args.get("base-captures") });
      fs.writeFileSync(path.join(out, `L${String(level.id).padStart(2, "0")}.png`), encodePng(image));
    }
    const lockboltLook = JSON.parse(fs.readFileSync(path.join(root, "assets/regions/types/lockbolt.json"), "utf8"))
      .look.rows.map((row) => [...row].map((c) => ({ ".": 0, W: 1, S: 3, R: 3 })[c]));
    const plan = planRegionTypes(after, lockboltLook);
    fs.writeFileSync(path.join(out, "region-types.png"), encodePng(regionTypeBoard(after, plan, lockboltLook)));
    const lasers = createImage(700, 120, 4, [16, 16, 16, 255]);
    laserStrip(lasers, 16, 10, [["BEFORE GUIDE", LASERS.before.guide], ["WARNING", LASERS.before.warning], ["BEAM", LASERS.before.beam],
      ["AFTER GUIDE", LASERS.after.guide], ["WARNING", LASERS.after.warning], ["BEAM", LASERS.after.beam]]);
    fs.writeFileSync(path.join(out, "boss-lasers.png"), encodePng(lasers));
    fs.writeFileSync(path.join(out, "measures.json"), JSON.stringify({ base: args.get("base") ?? null, after: afterMeasures, before: beforeMeasures, regionTypes: plan,
      lasers: Object.fromEntries(Object.entries(LASERS).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([n, cs]) =>
        [n, cs.filter((c) => c !== null).map((c) => ({ colour: hex(c), onBlack: Number(contrast(c, 0).toFixed(2)) }))]))])) }, null, 1) + "\n");
    fs.writeFileSync(path.join(out, "measures.md"), markdown(afterMeasures, beforeMeasures) +
      ["", "## Planned region types (hostile recipes)", "", `Every same-level pair: silhouette difference >= ${plan.minShape} %; mean-colour distance >= ${plan.minCloseColour} where the silhouettes differ least (< 60 %), >= ${plan.minColour} overall (Lockbolt COLPF3 share ${Math.round(plan.lockboltShare * 100)} %). Recipe letters: what the grid's highlight / structure / hostile digits draw (W = COLPF0, R = COLPF3).`, "",
        "| type | recipe | COLPF3 share |", "| --- | --- | ---: |",
        ...Object.entries(plan.choice).map(([t, c]) => `| ${t} | ${c.recipe} | ${Math.round(c.share * 100)} % |`), "",
        "| L | pair | colour | shape % |", "| --- | --- | ---: | ---: |",
        ...plan.pairs.map((p) => `| ${p.level} | ${p.a} / ${p.b} | ${p.colour} | ${p.shape} |`)].join("\n") + "\n");
  }
  for (const m of afterMeasures) {
    console.log(`L${m.level} PF0 $${m.palette.COLPF0} PF3 $${m.palette.COLPF3} bomber ${m.palette.bomber.join("/")} worst-blue ${Math.round(m.worstFriendlyShare * 100)}% min-pair ${m.minPairColour}`);
  }
}
