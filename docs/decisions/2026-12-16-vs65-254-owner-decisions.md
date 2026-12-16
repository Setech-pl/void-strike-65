# VS65-254 — owner decisions of 2026-12-11 and 2026-12-16

| # | Decision | Source |
| --- | --- | --- |
| 1 | **The pre-fence PairShot map runs from the Light kernel** (option 1): `map_fighter_projectile_slot` (82 B) is the Light kernel link's last segment, the 29-B pass that calls it sits in ENTITY_CODE's C1 hole. The boot stays at **97** sectors ([decision 6](../plans/director-4.6.md) holds); the Light DFMC record may grow 8 -> 9 sectors (209 sectors in all) | Owner (Marcin), 2026-12-11 17:33, confirmed 2026-12-16 |
| 2 | **G2: `PLAYER_X_MAX` back to 200.** The ship reaches HPOS 200; its wing may clip slightly at the right edge. Accepted. Replaces VS65-246's 192 | Owner, 2026-12-16 15:42 #1 |
| 3 | **Accept P4/P5 L7 ACE, P5 L7 ROOKIE, P7 L8 PILOT and P7 L10 PILOT at their X 200 values, only if they still fail** | Owner, 2026-12-16 15:42 #2 |
| 4 | **The death break-up stays as built** (VS65-243): on every player death `P0` keeps the drawn hull at its HPOS for all 24 frames - whole for 16, then split down its spine (`coreMasks` `$E7`) for the last 8 - with the unchanged FIRE (`P3`) centred behind it. This is the intended design, not a defect | Owner, 2026-12-16 15:42 #3 |
| 5 | **Accept the boss-order step L9 Breaker -> L10 Citadel, tier 3 PILOT, at its X 200 values**: L10 108.1 s against L9 110.0 s (both inside their bands; the step should rise). `boss-order-scale` passes the step only while L10 is at least 108.1 s and L9 at most 110.0 s | Owner, 2026-12-16 (VS65-254 question, option "accept at values") |

As recorded (VS65-254, [STATUS](../STATUS.md)):

- **#1:** `src/hybrid/light-kernel.s` segment `PAIRSHOT_MAP` at
  `PAIRSHOT_MAP_BASE` = `$3A91` (ends `$3AE3`, 29 B free before `$3B00`);
  `prepare_fighter_projectile_overlays` in `src/main.s` before the renderer.
  [memory-map.md](../memory-map.md) carries the layout.
- **#2:** `src/main.s` `PLAYER_X_MAX = 200`. The VS65-246 symmetry assert
  went with it.
- **#3:** measured on the final build (ATR `aac44a1f…`), gauntlet round 3
  against the round-3 results: **P1-P10 all PASS**; none of the five cells
  fails at X 200 (P7 L8 PILOT is 6.3 s, the value already in the
  [accepted-cells record](2026-12-07-shutter-recurrences.md#accepted-cells-current-values)).
  Nothing was added to the register or to
  `tools/gauntlet/accepted-cells.json`. If a later change makes one of the
  five fail, this decision does not cover it: its values were to be the
  X 200 measurement, and there is none.
- **#4:** reviewers and critics treat the split hull in the last 8 death
  frames as intended. A finding about it is not a defect unless it shows
  something else (a wrong colour, position or frame count).
- **#5:** `docs/boss-curve.json` re-measured at X 200 (216 of 216 fights):
  every cell is in band and the only miss is this step (at X 192 base:
  L1 ROOKIE and L3 PILOT out of band, two steps).
  `tests/boss-order-scale.test.mjs` `ACCEPTED_STEPS` carries it; the
  negative check (L10 at 108.0 s) fails the test.
