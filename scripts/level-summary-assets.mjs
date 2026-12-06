// M5a-S2 (docs/plans/m5-loading-boss.md §4.8.1): the level-summary screen's
// art runs, one per region, generated from assets. A run is what the summary
// reads FIRST at every transition, seven raw sectors staged at $7810:
//
//   palette    3 B   COLPF0, COLPF1, COLPF3 (COLPF2 and COLBK stay black)
//   glyphs   192 B   24 ANTIC 4 glyphs for frontend codes 72-95 (the menu
//                    never uses 72-127): the allied hull and turret, the
//                    region's enemy hull and turret mirrored, a star, and the
//                    per-cent sign the accuracy line prints (ANTIC 2, code 95)
//   picture  400 B   10 rows x 40 screen codes: the capital corridor in the
//                    region's style, as gameplay draws it
//   labels           SCORE ... BEST, interface text from this file (MIT)
//
// fix/smoke-2026-10-07 P3: the four AI chatter lines (assets/text/
// loader-ai-lines.json) no longer travel here - the summary no longer draws
// them (they ran into the statistics); the backlog's "AI chatter line: find
// a home" keeps the asset and its converter (scripts/loader-ai-lines.mjs).
//
// The creative inputs - the hull art, the rows and stars and palette chosen
// here - are CC BY-NC-SA (LICENSE-ASSETS, "Mixed files"); the labels and this
// converter are MIT.
import fs from "node:fs";

export const SUMMARY_ART_SECTORS = 7;
export const SUMMARY_ART_REGIONS = 4;
export const SUMMARY_GLYPH_COUNT = 24;
export const SUMMARY_FIRST_GLYPH_CODE = 72;
export const SUMMARY_PERCENT_CODE = SUMMARY_FIRST_GLYPH_CODE + SUMMARY_GLYPH_COUNT - 1;
export const SUMMARY_PICTURE_ROWS = 10;
export const SUMMARY_LAYOUT = Object.freeze({
  palette: 0, glyphs: 4, glyphCount: SUMMARY_GLYPH_COUNT,
  firstGlyphCode: SUMMARY_FIRST_GLYPH_CODE,
  map: 4 + SUMMARY_GLYPH_COUNT * 8, mapRows: SUMMARY_PICTURE_ROWS,
  labels: 4 + SUMMARY_GLYPH_COUNT * 8 + SUMMARY_PICTURE_ROWS * 40,
});
// VS65-123 (critic #14, #20): the finale's prompt, 20 glyphs centred on the
// screen, drawn from the staging at PRESS FIRE on the level-end path (nothing
// is read over the labels' part of the staging after the art there: the save
// record and its read-back land in its first 256 B). Behind the labels, at a
// fixed offset.
export const SUMMARY_FINALE_TEXT = "VICTORY - PRESS FIRE";
export const SUMMARY_FINALE_OFFSET = 720;

// The screen the $0500 module lays out (src/hybrid/level-summary-abi.inc):
// 40-B rows from $4000, the title on row 0, row 1 blank (the AI line's until
// fix/smoke-2026-10-07 P3), the stats on rows 2-9, labels from LABEL_COLUMN,
// values right-aligned to VALUE_END_COLUMN.
const SCREEN = 0x4000;
export const SUMMARY_ROWS = Object.freeze({
  title: 0, score: 2, kills: 3, accuracy: 4, time: 5, lives: 6,
  bonus: 7, grade: 8, best: 9, animation: 10, prompt: 11,
});
export const SUMMARY_LABEL_COLUMN = 8;
// VS65-123 (critic #13): GRADE's row is ANTIC 7 (20 glyphs of 16 x 14), so its
// label sits at wide column 4 - x 72, the other labels' left edge.
export const SUMMARY_GRADE_LABEL_COLUMN = 4;
export const SUMMARY_VALUE_END_COLUMN = 31;
const LABELS = Object.freeze([
  ["score", "SCORE"], ["kills", "KILLS"], ["accuracy", "ACCURACY"], ["time", "TIME"],
  ["lives", "LIVES LOST"], ["bonus", "BONUS"], ["grade", "GRADE"], ["best", "BEST"],
]);

const ANTIC4_PIXEL = /^[0-3]{4}$/;
function glyphBytes(pixels, { flip = false } = {}) {
  if (!Array.isArray(pixels) || pixels.length !== 8 ||
    !pixels.every((row) => ANTIC4_PIXEL.test(row))) {
    throw new Error("a summary glyph is not eight rows of four ANTIC 4 pixels");
  }
  return pixels.map((row) => {
    const values = [...row].map(Number);
    if (flip) values.reverse();
    return values.reduce((byte, value) => (byte << 2) | value, 0);
  });
}

function parseHexByte(text, where) {
  const match = /^\$([0-9A-Fa-f]{2})$/.exec(text ?? "");
  if (!match) throw new Error(`${where} must be a "$xx" byte`);
  return Number.parseInt(match[1], 16);
}

function frontendRecord(address, text) {
  return Buffer.from([address & 0xff, address >> 8, ...Buffer.from(text, "latin1"), 0x00]);
}

export function loadSummaryArtDefinition(sourcePath) {
  const definition = JSON.parse(fs.readFileSync(sourcePath, "utf8"));
  if (definition.format !== 1) throw new Error(`${sourcePath}: unsupported format`);
  if (!Array.isArray(definition.regions) || definition.regions.length !== SUMMARY_ART_REGIONS) {
    throw new Error(`${sourcePath}: one picture for each of the ${SUMMARY_ART_REGIONS} regions`);
  }
  return definition;
}

export function buildSummaryArtRuns({ definition, hullAsset }) {
  const { allied } = hullAsset;
  const star = glyphBytes(definition.star.map((row) => row.replaceAll(".", "0")));
  const percent = definition.percent.map((value, index) =>
    parseHexByte(value, `percent row ${index}`));
  if (percent.length !== 8) throw new Error("the per-cent glyph is not eight rows");
  const labelRecords = Buffer.concat([
    ...LABELS.map(([row, text]) => frontendRecord(
      SCREEN + SUMMARY_ROWS[row] * 40 + (row === "grade" ? SUMMARY_GRADE_LABEL_COLUMN : SUMMARY_LABEL_COLUMN), text)),
    Buffer.from([0xff]),
  ]);
  return definition.regions.map((region, index) => {
    if (region.region !== index + 1) throw new Error("regions must be listed 1-4 in order");
    const style = hullAsset.enemyStyles.find((entry) => entry.id === region.hullStyle);
    if (!style) throw new Error(`region ${region.region}: no hull style ${region.hullStyle}`);
    const run = Buffer.alloc(SUMMARY_ART_SECTORS * 128);
    const palette = ["COLPF0", "COLPF1", "COLPF3"].map((name) =>
      parseHexByte(region.palette?.[name], `region ${region.region} ${name}`));
    if ((palette[1] & 0x0f) < 0x0a) {
      throw new Error(`region ${region.region}: COLPF1 is the text luminance; keep it $xA or brighter`);
    }
    Buffer.from(palette).copy(run, SUMMARY_LAYOUT.palette);

    // Glyphs: the allied hull's seven and its turret's four (0-10), the
    // region's enemy hull's seven and turret's four mirrored for the right-hand
    // side (11-21), the star (22), the per-cent sign (23).
    // VS65-123 (critic #23): the enemy turret's colour-1 pixels (COLPF1, the
    // allied hull's blue on this screen) take colour 1 - the white rim
    // (COLPF0) - so the barrel no longer reads as the player's beam.
    const rim = (glyph) => ({ ...glyph, pixels: glyph.pixels.map((row) => row.replaceAll("2", "1")) });
    // VS65-192 (owner friend/foe rule): in gameplay the allied hull's edge and
    // turret trim are colour 3, the friendly cyan COLPF2 (COLPF0 is the level
    // highlight, the hostile trim on six levels). This screen keeps COLPF2
    // black for its text, so here they take colour 1, the white rim.
    const edge = (glyph) => ({ ...glyph, pixels: glyph.pixels.map((row) => row.replaceAll("3", "1")) });
    const alliedSet = [...allied.glyphs, ...hullAsset.core.alliedTurret].map(edge);
    const enemySet = [...style.glyphs, ...hullAsset.core.enemyTurret.map(rim)];
    if (alliedSet.length !== 11 || enemySet.length !== 11) {
      throw new Error("the summary expects eleven allied and eleven enemy glyphs");
    }
    const glyphs = [
      ...alliedSet.map((glyph) => glyphBytes(glyph.pixels)),
      ...enemySet.map((glyph) => glyphBytes(glyph.pixels, { flip: style.mirror === true })),
      star, percent,
    ];
    if (glyphs.length !== SUMMARY_GLYPH_COUNT) throw new Error("the glyph block is not 24 glyphs");
    // VS65-123 (critic #23, B8): a few hand-placed pixels so the two hulls stop
    // being near-mirrors of flat slabs. Each side's mark is drawn into a slot
    // the picture does not use (assets/graphics/level-summary.json "marks") and
    // put in the listed hull-mass cells.
    const markSlots = {};
    const usedNames = (set, map) => new Set(Array.from({ length: SUMMARY_PICTURE_ROWS }, (_, row) =>
      map[(region.segmentRow + row) % map.length].split(/\s+/)).flat());
    for (const [side, set, map, base, mark, flip] of [
      ["allied", alliedSet, allied.map, 0, definition.marks?.allied, false],
      ["enemy", enemySet, style.map, 11, definition.marks?.enemy, style.mirror === true],
    ]) {
      if (mark === undefined) continue;
      const used = usedNames(set, map);
      const slot = set.findIndex((glyph, index) => index < 7 && !used.has(glyph.name));
      if (slot < 0) throw new Error(`region ${region.region}: no free ${side} glyph slot for the mark`);
      glyphs[base + slot] = glyphBytes(mark.pixels, { flip });
      markSlots[side] = { slot, base, cells: side === "allied" ? mark.cells : region.enemyMarks ?? [] };
    }
    Buffer.from(glyphs.flat()).copy(run, SUMMARY_LAYOUT.glyphs);

    // The picture: rows segmentRow.. of each 32-row hull map. The allied half
    // sits in columns 0-8; the enemy half is mirrored into columns 31-39 and
    // takes colour 3 from COLPF3 (code bit 7), as in gameplay.
    const alliedIndex = new Map(alliedSet.map((glyph, slot) => [glyph.name, slot]));
    const enemyIndex = new Map(enemySet.map((glyph, slot) => [glyph.name, slot]));
    const cells = (row) => row.split(/\s+/);
    for (let row = 0; row < SUMMARY_PICTURE_ROWS; row += 1) {
      const source = (region.segmentRow + row) % allied.map.length;
      const out = SUMMARY_LAYOUT.map + row * 40;
      cells(allied.map[source]).forEach((name, column) => {
        if (name === "space") return;
        if (!alliedIndex.has(name)) throw new Error(`allied map names ${name}`);
        run[out + column] = SUMMARY_FIRST_GLYPH_CODE + alliedIndex.get(name);
      });
      cells(style.map[source % style.map.length]).forEach((name, column) => {
        if (name === "space") return;
        if (!enemyIndex.has(name)) throw new Error(`${style.id} map names ${name}`);
        run[out + 39 - column] = (SUMMARY_FIRST_GLYPH_CODE + 11 + enemyIndex.get(name)) | 0x80;
      });
    }
    for (const { slot, base, cells: markCells } of Object.values(markSlots)) {
      const massName = (base === 0 ? alliedSet : enemySet)[0].name;
      for (const [column, row] of markCells) {
        const source = (region.segmentRow + row) % (base === 0 ? allied.map : style.map).length;
        const name = cells((base === 0 ? allied.map : style.map)[source])[column];
        if (name !== massName) throw new Error(`region ${region.region}: a mark at ${column},${row} is not on the hull mass (${name})`);
        const offset = SUMMARY_LAYOUT.map + row * 40 + (base === 0 ? column : 39 - column);
        run[offset] = (SUMMARY_FIRST_GLYPH_CODE + base + slot) | (base === 0 ? 0 : 0x80);
      }
    }
    for (const [column, row] of region.stars) {
      const offset = SUMMARY_LAYOUT.map + row * 40 + column;
      if (row >= SUMMARY_PICTURE_ROWS || column < 9 || column > 30 || run[offset] !== 0) {
        throw new Error(`region ${region.region}: a star at ${column},${row} is off the corridor`);
      }
      run[offset] = SUMMARY_FIRST_GLYPH_CODE + 22;
    }

    if (SUMMARY_LAYOUT.labels + labelRecords.length > run.length) {
      throw new Error("the summary art run outgrew its seven sectors");
    }
    labelRecords.copy(run, SUMMARY_LAYOUT.labels);
    if (SUMMARY_LAYOUT.labels + labelRecords.length > SUMMARY_FINALE_OFFSET) throw new Error("the labels run into the finale's record");
    const finale = Buffer.concat([frontendRecord(SCREEN + SUMMARY_ROWS.prompt * 40 + (40 - SUMMARY_FINALE_TEXT.length) / 2,
      SUMMARY_FINALE_TEXT), Buffer.from([0xff])]);
    finale.copy(run, SUMMARY_FINALE_OFFSET);
    const used = SUMMARY_FINALE_OFFSET + finale.length;
    return { region: region.region, hullStyle: region.hullStyle, data: run, usedBytes: used };
  });
}

// The constants the $0500 module assembles against.
export function renderSummaryLayoutInclude() {
  const lines = [
    "; Generated by scripts/level-summary-assets.mjs - do not edit.",
    "; M5a-S2: the art run's layout and the summary screen's rows and columns.",
    `SUMMARY_ART_SECTORS     = ${SUMMARY_ART_SECTORS}`,
    `SUMMARY_ART_PALETTE     = ${SUMMARY_LAYOUT.palette}`,
    `SUMMARY_ART_GLYPHS      = ${SUMMARY_LAYOUT.glyphs}`,
    `SUMMARY_ART_GLYPH_BYTES = ${SUMMARY_GLYPH_COUNT * 8}`,
    `SUMMARY_FIRST_GLYPH     = ${SUMMARY_FIRST_GLYPH_CODE}`,
    `SUMMARY_PERCENT_CODE    = ${SUMMARY_PERCENT_CODE}`,
    `SUMMARY_ART_MAP         = ${SUMMARY_LAYOUT.map}`,
    `SUMMARY_PICTURE_ROWS    = ${SUMMARY_PICTURE_ROWS}`,
    `SUMMARY_ART_LABELS      = ${SUMMARY_LAYOUT.labels}`,
    `SUMMARY_ART_FINALE      = ${SUMMARY_FINALE_OFFSET}`,
    `SUMMARY_LABEL_COLUMN    = ${SUMMARY_LABEL_COLUMN}`,
    `SUMMARY_VALUE_END       = ${SUMMARY_VALUE_END_COLUMN}`,
    ...Object.entries(SUMMARY_ROWS).map(([name, row]) =>
      `SUMMARY_ROW_${name.toUpperCase().padEnd(10)} = ${row}`),
    "",
  ];
  return lines.join("\n");
}
