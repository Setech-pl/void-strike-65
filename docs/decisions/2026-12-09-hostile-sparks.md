# Hostile break-up sparks — owner decisions of 2026-12-09 ~10:30

Finding: graphics gauntlet VS65-231 (`docs/vs65-231-gauntlet-barb-graphics`,
`6a87b0b`) on VS65-230 (`41dea89`), major: the break-up crosses of hostile
units (the Barb Mine on L7 / L10, also the Scuttle on L4 and the Spire on
L7) keep a centre in exactly the player's white `#d3d3d3` for a few frames,
next to a live hostile shot.

| # | Decision | Source |
| --- | --- | --- |
| 1 | **Kill sparks and break-up fragments of hostile units use the hostile / region hue, never the player's white** - the one-line alternative VS65-230 named (the debris rule on `effectGlyphs`). Check every level and every hostile type's break-up; allied explosions may keep friendly colours | Owner, 2026-12-09 ~10:30 (VS65-233 brief) |
| 2 | **P6 stays measured overall** (the committed rule). The PILOT median boss-entry hull 8 -> 5.5 is recorded as an observation, not a failure | Owner, 2026-12-09 ~10:30 |
| 3 | **Shared hostile art losing its pale tint on coloured-highlight levels is accepted** (VS65-230 known issue 1: the stock Interceptor, the shots and the debris are plain region colour on L2 / L3 / L5 / L6 / L8 / L11) | Owner, 2026-12-09 ~10:30 |

As built (VS65-233, [overlays v2 §28](../plans/overlays-v2.md#28-hostile-break-up-sparks-in-the-hostile-hue-vs65-233)):
an **OWNER-SMOKE CANDIDATE**; values MEASURED.

- **#1.** Every break-up - Light, Heavy, region type, debris - is the same
  five cells: the core (glyph 109 for its first stage, then the sparks 108)
  and four fragments (118 / 119, ending as sparks), all published inverse
  in the enemy bank, so selector 3 is the region's COLPF3 and selector 1 is
  COLPF0: the player's white on L1 / L4 / L7 / L10, grey on L9 / L12, and
  `$0E` in every boss fight. The build now emits the authored selector-1
  centres of 109 and 118 / 119 as selector 3 (`entity-effects.mjs`, the
  debris bank's `hostileOnly`); 108 had none. Shapes, lit-pixel counts,
  spread and timing are unchanged; the authored shapes and their validator
  stay. 0 B of code; the initial block packs to the same 12,380 B.
  `tests/friend-foe-colours.test.mjs` refuses a highlight pixel in the
  emitted break-up glyphs.
- Allied explosions do not use these glyphs: the player's death is PMG
  fire, the allied torpedo's core and impact flash (VS65-227) are unchanged.
  The life capsule's collect burst reuses the same five cells (in the enemy
  bank already); its centre is now the region hue too.
- **#2.** VS65-232 F3: the PILOT median hull at boss entry fell 8 -> 5.5
  (L3 8 -> 3, L11 10 -> 3, L12 9 -> 4; L11 / L12 have no region types and
  L3 PILOT takes no region hull - road divergence). The committed P6 reads
  the overall median (8 = 8) and passes; observation only, noted in
  [balance-backlog.md](../balance-backlog.md) for M8.
- **#3.** Recorded; no change (VS65-230 §27.2 keeps the description).
