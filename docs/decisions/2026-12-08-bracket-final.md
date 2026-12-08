# Bracket final — owner decisions of 2026-12-08 ~23:00

Findings: graphics gauntlet VS65-225 (`docs/vs65-225-gauntlet-bracket-r2-graphics`),
play gauntlet VS65-226 (`docs/vs65-226-gauntlet-bracket-r2-play`), both on
VS65-224 (`9d2ae4f`).

| # | Decision | Source |
| --- | --- | --- |
| 1 | **The Bracket only on L6.** Remove the L8 binding; L8's run goes back to empty (VS65-226 measured P8 L8 ACE back at 50.6 s without it). L8 gets the Sever later | Owner, 2026-12-08 ~23:00 (VS65-227 brief; VS65-226 F1) |
| 2 | **Withdraw the L6 Citadel tier 2 ROOKIE boss exception** (accepted at 71.6 s on 2026-12-07 ~19:15) from the accepted-cells record and from `boss-order-scale`: VS65-224 measured 75.7 s, inside 73.4-89.8 s; the gate passes on the full band again | Owner, 2026-12-08 ~23:00 (VS65-227 brief; VS65-224 note 3) |
| 3 | **White stripes on the hostile capital** (VS65-225 G1, major): in the L1 Broadside sequence the hostile hull shows strips in exactly the player's white. Move them to the hostile hue at the source and check every level and capital / broadside sequence for the same leak - the player's white is reserved for the player | Owner, 2026-12-08 ~23:00 (VS65-227 brief) |

As built (VS65-227, [overlays v2 §26](../plans/overlays-v2.md#26-bracket-final-vs65-227)):
an **OWNER-SMOKE CANDIDATE**; values MEASURED.

- **#1 - L6 only.** The L8 binding (s2 w2, lanes 64 / 184) is removed;
  L8's run is the empty run (18 B; 1,387 B free for the Sever). Natural L8
  ROOKIE / PILOT / ACE: 204.1 / 204.4 / 201.0 s, whole-road droughts 76.4 /
  63.5 / 50.6 s, exactly VS65-226's counterfactual; P8 L8 ACE passes. Every
  route off L8 is identical to VS65-224 in every metric. The Bracket: 6
  natural encounters, 3 killed (50 %, P2), 3 hull from 6 shots, 0 deaths.
- **#2 - the exception is gone** from `tests/boss-order-scale.test.mjs` and
  from the [accepted-cells record](2026-12-07-shutter-recurrences.md#accepted-cells-current-values).
  Boss curve re-measured (216 replays): no cell moves; L6 tier 2 ROOKIE
  75.7 s inside 73.4-89.8 s; `boss-order-scale` 8/8.
- **#3 - the cause is COLPF0.** An enemy capital glyph's pixel 1 is COLPF0,
  the level's highlight: the hostile trim on the six coloured-highlight
  levels (VS65-192), but the player's white on L1 / L4 / L7 / L10 and grey on
  L9 / L12. The four strips were the enemy engine strip's dark phase
  (hostile / highlight / highlight / hostile); the hull's corridor edge, the
  chamfers and the L9 / L12 greebles drew it too. Fixes, 0 B: the engine
  strip's dark phase is black vents on every level (`ldy #$C3`); on a
  white / grey highlight level the build draws every enemy-glyph COLPF0 pixel
  in the hostile hue (`hostileHullTrim`, pixel-wise, so the collision extent
  stays). Checked on every level's capital pass and the L1 Broadside
  sequence; a test refuses the leak.

## Accepted cells

The accepted-cells record stays in
[2026-12-07 Shutter recurrences](2026-12-07-shutter-recurrences.md#accepted-cells-current-values),
without the L6 boss-curve row. VS65-227 adds no accepted cell.
