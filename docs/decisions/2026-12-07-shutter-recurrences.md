# Shutter placement and recurrences — owner decisions of 2026-12-07 ~16:40

| # | Decision | Source |
| --- | --- | --- |
| 1 | **Accept P8 L4 ACE at 52.8 s** (whole-road weapon drought; accepted at 50.5 s for v0.6.0, VS65-204 52.4 s, VS65-208 52.8 s - the Spire wave lengthens L4's post-capital swarm, VS65-211 F1). The accepted-cells record below carries the new value | Owner, 2026-12-07 ~16:40 (VS65-213 brief; play tester VS65-211) |
| 2 | **Find another L5 placement for the Shutter** so P6 L5 PILOT (boss-entry hull 9 -> 1 in VS65-212) recovers; the Shutter stays L5's reveal | Owner, 2026-12-07 ~16:40 (VS65-213 brief; VS65-212 note 1) |
| 3 | **Bind the Shutter's L6 and L9 recurrences. The +8 s rule (P7) is relaxed for L6 and L9 only**: each must still be longer than the level before it (strictly), by any margin; report the actual steps. Every other level keeps +8 s | Owner, 2026-12-07 ~16:40 (VS65-213 brief; VS65-212 note 2) |
| 4 | **Fix the Spire's warning tip** (critic VS65-210 G1): keep the tip in both warning frames, move the pulse to the lens outline. **Remove the amber pixels over SCORE** on L8 (G2) | Owner, 2026-12-07 ~16:40 (VS65-213 brief; critic VS65-210) |

As built (VS65-213, [overlays v2 §22](../plans/overlays-v2.md#22-shutter-placement-recurrences-and-the-critics-fixes-vs65-213)):

- **L5**: the post-capital swarm's breach-recoil Interceptors (s5 w2, lanes
  148/100; was the opening swarm's s1 w2). P6 L5 PILOT: boss-entry hull 6
  (round 3: 9); L5 PILOT's accepted P5 and P8 cells exactly at their
  accepted values.
- **L6**: the post-capital swarm's rampart-sweep Wingmen (s5 w1, lanes
  148/100), the wave before the Scuttle. **L9**: the post-capital swarm's
  pincer Wingmen (s5 w1, lanes 144/104).
- **P7**: with these placements every step, the relaxed ones included, is
  at least 8 s (smallest PILOT L7 -> L8 9.06 s; L5 -> L6 17.3 / 20.0 /
  18.5 s, L8 -> L9 12.1 / 22.4 / 19.9 s). The gauntlet tool's P7 applies the
  relaxed rule (`--relaxed-levels`, default 6,9).
- **The boss curve**: L6's Citadel tier 2 ROOKIE fight measures 71.6 s
  against the 73.4-89.8 s band (`tests/boss-order-scale.test.mjs`); every
  L6 lane pair that keeps it in the band adds P5 / P6 cells on L6. Left for
  the owner (VS65-213 report); **accepted at 71.6 s** on 2026-12-07 ~19:15
  ([Shutter readability #1](2026-12-07-shutter-readability.md)); **withdrawn**
  on 2026-12-08 ~23:00 ([Bracket final #2](2026-12-08-bracket-final.md)):
  VS65-224 measured 75.7 s, inside the band, and the gate holds the full band
  again.

## Accepted cells (current values)

Every accepted cell is measured against play-review round 3
(`route-results.json`); an accepted cell that later fails by a different
margin stays accepted, a new cell does not
([2026-12-07 Spire follow-up](2026-12-07-spire-follow-up.md)).

The boss-curve exception for L6 Citadel tier 2 ROOKIE (accepted at 71.6 s
on 2026-12-07 ~19:15) is withdrawn ([2026-12-08 ~23:00 #2](2026-12-08-bracket-final.md);
VS65-227 measures 75.7 s, inside 73.4-89.8 s). `boss-order-scale` holds every
cell to its band, except the L9 Breaker tier 3 ROOKIE cell, accepted at
95.2 s on [2026-12-11 09:06 #2](2026-12-11-vs65-250-open-cells.md).

VS65-236 (owner decision [2026-12-09 ~18:20 #1](2026-12-09-sever.md)): the
gauntlet tool reads this table's copy, `tools/gauntlet/accepted-cells.json`
(`tests/gauntlet.test.mjs` keeps the two equal). A cell that fails its gate's
ordinary rule passes only at its accepted value or better, rounded as shown
here; worse fails. A P7 value is the step from the level before. VS65-239
(owner decision [2026-12-09 ~21:50 #1](2026-12-09-sever-round-2.md)): P4
takes a cell too (its deaths, at most) and so does P6 (its boss-entry hull,
at least). VS65-250 (owner decision [2026-12-10 #1](2026-12-10-harpoon-railjack-sledge.md)):
P2 takes a type's cell at its reveal level (the kill share, at most, and the
escapes, at least); the reveal level must still meet it on every difficulty.

| Cell | Accepted value | Accepted | VS65-213 |
| --- | --- | --- | --- |
| P5 L3 ACE | 4.82 /min, 3 beams | [2026-12-06 #2](2026-12-06-release-v0.6.0.md) | 4.82, 3 |
| P8 L3 PILOT | 63.0 s | 2026-12-06 #2 | 63.0 s |
| P8 L4 ACE | **52.8 s** (was 50.5 s) | 2026-12-06 #2; **this record #1** | 52.8 s |
| P5 L5 PILOT | 1.27 /min, 1 beam | [2026-12-07 #3](2026-12-07-spire-follow-up.md) | 1.27, 1 |
| P8 L5 PILOT | 67.8 s | 2026-12-07 #3 | 67.8 s |
| P5 L7 PILOT | 1 beam | 2026-12-07 #3 | passes |
| P8 L7 ROOKIE | 82.4 s | 2026-12-07 #3 | 82.4 s |
| P8 L7 ACE | 73.0 s | 2026-12-07 #3 | 73.0 s |
| P5 L9 PILOT | 2.47 /min, 2 beams | 2026-12-07 #4 | passes |
| P7 L8 PILOT | 6.3 s step (L7 -> L8) | [2026-12-09 ~18:20 #1](2026-12-09-sever.md) (the Sever on L8) | — |
| P8 L8 ACE | 57.2 s | 2026-12-09 ~18:20 #1 (the Sever on L8) | — |
| P7 L11 PILOT | 7.9 s step (L10 -> L11) | 2026-12-09 ~18:20 #1 (the Sever on L11) | — |
| P4 L11 ACE | 11 deaths | [2026-12-09 ~21:50 #1](2026-12-09-sever-round-2.md) (the Sever on L11) | — |
| P5 L11 ACE | 3.47 /min, 4 beams | 2026-12-09 ~21:50 #1 (the Sever on L11) | — |
| P6 L11 ACE | boss-entry hull 1 | 2026-12-09 ~21:50 #1 (the Sever on L11) | — |
| P2 L9 Harpoon | 6 of 6 killed, 0 escapes (natural routes, from L9 on) | [2026-12-10 #1](2026-12-10-harpoon-railjack-sledge.md) (the Harpoon on L9) | — |
| P5 L10 ROOKIE | 1.53 /min, 1 beam | [2026-12-11 09:06 #1](2026-12-11-vs65-250-open-cells.md) (the Rail Jack on L10, lanes 96/152) | — |
