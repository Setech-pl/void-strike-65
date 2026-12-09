# The Sever, round 2 — owner decisions of 2026-12-09 ~21:50

| # | Decision | Source |
| --- | --- | --- |
| 1 | **Accept L11 ACE** at the measured values - P4 11 deaths, P5 3.47 boss deaths a minute and 4 beam hits, P6 boss-entry hull 1 - in the accepted-cells register; the gauntlet tool passes them only at those values or better | Owner, 2026-12-09 ~21:50 (VS65-239 brief; VS65-236 report, play tester VS65-238: route divergence, not Sever damage) |
| 2 | **Keep the respawn dim phase `$0A`** (the same pulse as the Shield) | Owner, 2026-12-09 ~21:50 |
| 3 | **Fix the VS65-237 findings**: on L8 a hit must not erase the Sever's warning tooth - the warning stays readable through hit reactions (G1); on L11 the two Spread-deflect frames must look clearly different from the shot warning, in shape and/or hue / brightness, inside ANTIC 4 / PMG / per-line colour limits and the friend/foe rule (G2); the minor HUD issues if cheap | Owner, 2026-12-09 ~21:50 (critic VS65-237 FAIL) |
| 4 | **Prove the Spread resistance in play**: a staged fixture or bot style that meets the Sever with Spread on L8 and L11, reporting hits blocked vs passed, with frames | Owner, 2026-12-09 ~21:50 (VS65-238 finding 2: 0 of 59 Sever hits under Spread) |

As built (VS65-239, [overlays v2 §30](../plans/overlays-v2.md#30-the-sever-round-2-readability-the-spread-fixture-l11-ace-accepted-vs65-239)):

- **#1:** three rows in the
  [accepted-cells record](2026-12-07-shutter-recurrences.md#accepted-cells-current-values)
  and in `tools/gauntlet/accepted-cells.json`. The gauntlet's P4 and P6
  take accepted cells now (deaths at most, boss-entry hull at least), as P5
  already did.
- **#2:** no change (VS65-236's `$0A` / `$0E`).
- **#3, G1:** the hit did not erase the tooth; the quad did. A Light 4
  lines into a ring row draws its pair's quad, which the kernel shifts once
  after the install, and the telegraph wrote the pair only. The Sever sinks
  while it warns, so on every other 4 frames it showed the installed rest
  sickle - the warning, its pulse and its hit frame alternated with it; the
  VS65-236 hit capture fell on such a frame. Every telegraph write in a run
  whose type warns while it sinks (`KIT_HAS_SINK`: the Sever's L8 and L11
  runs) now also refreshes the quad, so the warning shows on every frame;
  gameplay is untouched (the drawn positions, hit scan and shots are the
  kernel's). The hit frame keeps the claw's outline, both tips and the
  needle; only its crown and hollow crack.
- **#3, G2:** a deflect that meets the warning shows the armed deflect
  (tip state 5) for the deflect's frames: the claw and needle with the plate
  flashed bright (the outline in the level's highlight, `$2E` on L8, `$3E`
  on L11 - hostile tints - the ribs dark) and four sparks off its corners;
  it had been one hit frame and two warning frames. The transit deflect is
  unchanged. No allied steel, no player white.
- **#3, HUD minors (G5, G6):** not cheap - G5 (the ship's lowest pixels
  beside the HUD's labels) needs a lower player limit, which moves the
  respawn row and every route with a death, or a PMG clip in the HUD DLI
  (raster-critical); G6's amber sliver is unattributed. Deferred.
- **#4:** the gauntlet's Spread fixture (metrics and capture, every
  difficulty of L8 and L11): the natural route flown again with the Spread
  booster staged 60 frames before the Sever's first admission.
- Every other run and every other region enemy's data is byte-identical;
  resident code unchanged.
