# Shutter and the kit trim — owner decisions of 2026-12-07

| # | Decision | Source |
| --- | --- | --- |
| 1 | **Trim the shared region kit to make room for the Shutter on L5.** The Spire stays on L5; the gameplay of the Lockbolt, the Scuttle and the Spire must stay identical (RAM / frame comparison on their waves) | Owner, 2026-12-07 ~13:00 (VS65-212 brief; VS65-208 measured the Shutter 55 B over L5's run beside the Spire) |
| 2 | **The Shutter is the L5 reveal and recurs on L6 and L9** (campaign enemies v2 §3.4), bound on the recurrence levels only if the bytes allow | Owner, 2026-12-07 (VS65-212 brief; plan `docs/plans/campaign-enemies-v2.md` on `docs/vs65-168`) |
| 3 | **A shield-blocked shot counts as a miss** (restated from 2026-12-03) | Owner, 2026-12-03 ([hit hook](2026-12-03-hit-hook-and-blocked-shots.md)) |

As built (VS65-212, [overlays v2 §21](../plans/overlays-v2.md#21-t7-as-built-vs65-212--kit-trim-and-the-shutter)):

- **The trim** frees 94 B on a one-type run and 113 B on a two-type run, with
  no resident byte and no behaviour change: the Lockbolt's, the Scuttle's and
  the Spire's waves are RAM-identical to VS65-208's after every frame (81 of
  81 harness cases, 34,551 frames, 144 player hits), and every kit tick is
  cheaper (worst 844 -> 796 cycles).
- **The bytes allow both recurrences** (MEASURED with them bound: L5 1,345,
  L6 1,330, L9 1,233 of 1,405 B), **but the gauntlet does not**: in every
  placement flown (L6 s2 w1 and s1 w3, L9 s1 w2 and s5 w2) a recurrence
  broke the P7 level-length step (ACE L6 -> L7 1.5-7.3 s, ROOKIE L9 -> L10
  -0.4 s, ACE L9 -> L10 6.5 s; 8 s required) and added P5 / P6 / P8 cells
  on L6 or L9. The Shutter is bound on L5 only; the recurrences wait for an
  owner choice (a level-length budget for L6 and L9, or another wave).
- **Accepted cells**: none new by the agent. The gauntlet's one new failing
  cell, P6 L5 PILOT (boss-entry hull 9 -> 1 against play-review round 3), is
  route divergence from the reveal and is left for the owner.
