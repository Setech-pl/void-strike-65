# Bracket gauntlet round 1 — owner decisions of 2026-12-08 ~12:00

Findings: graphics gauntlet VS65-222 (`docs/vs65-222-gauntlet-bracket-graphics`),
play gauntlet VS65-223 (`docs/vs65-223-gauntlet-bracket-play`), both on
VS65-221 (`bd823e3`).

| # | Decision | Source |
| --- | --- | --- |
| 1 | **Move the L8 Bracket wave** off the wave in front of sector 2's drop chain (it cut three weapon drops to one; P8 L8 ACE 63.4 s, limit 55.7 s). Find an L8 binding that keeps the drop chain, the +8 s step from L7 and the other gates; if none exists, report the measured options | Owner, 2026-12-08 ~12:00 (VS65-224 brief; VS65-223 finding 1) |
| 2 | **The Bracket stays at HP 1, but its shot must become a real threat**: aim it closer to the player's column (it hit 0 of 18 shots). Keep the warning fair (at least 32 frames before a shot, readable by shape and motion), keep P3 (no ROOKIE deaths from region enemies on natural routes), tune toward P2 25-90 % | Owner, 2026-12-08 ~12:00 (VS65-224 brief; VS65-223 finding 2) |
| 3 | **Hostile capital muzzle in the allied blue** on L11 / L12 (VS65-222 G1, major): move it to the hostile hue at the source and check every level for the same leak. Make the Bracket's darker warning phase readable (G2); fix the other minors where cheap | Owner, 2026-12-08 ~12:00 (VS65-224 brief) |

As built (VS65-224, [overlays v2 §25](../plans/overlays-v2.md#25-bracket-gauntlet-round-1-vs65-224)):
an **OWNER-SMOKE CANDIDATE**; values MEASURED.

- **#1 - no L8 binding keeps the drop chain.** 14 L8 bindings flown with the
  new aim: every free L8 Light wave (s1 w1-w3, s2 w1-w2) and seven lane pairs
  on the s2 waves. Every one moves P8 L8 ACE to 57.6-69.5 s (limit 55.7 s);
  s1 w1-w3 and s2 w1 also break the +8 s step from L7 on ROOKIE or PILOT or
  add a P4 cell. Only s2 w2 on inner lanes (56-120 fly identically) keeps
  every other L8 cell clean: **the candidate binds s2 w2, lanes 64 / 184,
  P8 L8 ACE 63.4 s**. **Open for the owner:** accept P8 L8 ACE at 63.4 s, or
  leave L8's run empty (the Bracket on L6 only; L8 as in round 3, 50.6 s).
  Weapon capsules come only from Heavy and debris kills, so the Bracket moves
  the chain through timing, not through its own kills.
- **#2 - the gun-line aim.** The stops are beside the ship's gun line (the
  cell of `player_x + 8`): 8 HPOS left of it and 4 right, so each Bracket
  brakes over a wingtip, just outside the gun's line, and its PULSE lands on
  that wingtip. The approach follows the player's column until it brakes;
  the warning (48 / 40 / 32 frames, unchanged) and the cross keep it. The rail
  drops from row 24 to row 56 (the Spire's hold): the PULSE falls two rows a
  frame, and from row 24 it took ~85 frames to reach the ship. Natural routes:
  **5 hull from 14 shots** (VS65-221: 0 from 18), kill share **6 of 12
  (50 %)**, 0 deaths caused, P3 PASS.
- **#3 - G1 is a code bug on every level**, not a palette: the BROADSIDE
  muzzle tracker saved column 0 of the row (the allied hull, `$3B`, COLPF1 =
  the level's steel) as a muzzle's backing, so a muzzle dropped from tracking
  became a steel block. Fixed at the source (the muzzle cell's own byte, 0 B).
  The blue seams were a separate data leak: L3 / L6 / L9 / L12 enemy hull
  greebles drew pixel 2 (the allied steel); recoloured, and a test refuses it.
  G2: both warning frames are a shut clamp. G3-G6 deferred (see §25).
- **Boss curve**: re-measured; L6 tier 2 moves to ROOKIE **75.7 s** (inside
  its 73.4-89.8 s band - the accepted L6 ROOKIE exception is no longer
  needed), PILOT 97.4 s, ACE 126.1 s; L4 tier 1 PILOT 77.5 s and L5 tier 2
  PILOT 95.2 s move with the muzzle fix. `boss-order-scale` 8/8.

## Accepted cells

The accepted-cells record stays in
[2026-12-07 Shutter recurrences](2026-12-07-shutter-recurrences.md#accepted-cells-current-values).
VS65-224 adds no accepted cell; P8 L8 ACE 63.4 s is proposed again.
