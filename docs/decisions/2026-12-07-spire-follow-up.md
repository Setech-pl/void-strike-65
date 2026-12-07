# Spire follow-up — owner decisions of 2026-12-07

| # | Decision | Source |
| --- | --- | --- |
| 1 | **No Lockbolt on L5.** Drop VS65-204's L5 recurrence (post-capital swarm s5 w2, Interceptor `breach-recoil`, lanes 100/148); the Lockbolt stays on L2, L3 and L7. L5's run room goes to the Shutter (campaign enemies v2 T7) | Owner, 2026-12-07 ~10:00 (VS65-208 brief) |
| 2 | **The Spire's second pulse warns longer on ROOKIE.** The re-arm before the second PULSE was a fixed 24 frames; it is now the first warning's difficulty triple, 48 / 40 / 32 frames (ROOKIE / PILOT / ACE) | Owner, 2026-12-07 (VS65-208 brief; play tester VS65-206 F3/F4) |
| 3 | **Accept the five Spire route-divergence cells** as known issues, like the cells accepted for v0.6.0: P5 L5 PILOT and P5 L7 PILOT (boss beam hits 0 -> 1), P8 L5 PILOT, P8 L7 ROOKIE and P8 L7 ACE (weapon droughts). Do not chase them | Owner, 2026-12-07 (VS65-208 brief; VS65-204, VS65-206) |
| 4 | **Merge `fix/vs65-203-broadside-row28`** (`b09a092`, VS65-203) into the Spire follow-up so feature work carries the fix; its P5 L9 PILOT cell (boss death rate 1.32 -> 2.47 /min, beam hits 1 -> 2) is accepted as route divergence | Owner, 2026-12-07 (VS65-208 brief) |

Earlier accepted cells (owner, 2026-12-06,
[release v0.6.0](2026-12-06-release-v0.6.0.md) #2): P5 L3 ACE, P8 L3 PILOT,
P8 L4 ACE (re-accepted at 52.8 s on 2026-12-07 ~16:40:
[current values](2026-12-07-shutter-recurrences.md#accepted-cells-current-values)).
Every accepted cell is measured against play-review round 3
(`route-results.json`); an accepted cell that later fails by a different
margin stays accepted, a new cell does not.

The graphics critic's major finding of VS65-207 (G1: on L7 the Lockbolt lost
its warning shape for five frames after a survived hit) is fixed in the same
task within the current glyph footprint and palette: the Lockbolt gains a
pulse frame (the blink's dark half) and a hit frame, both keeping its two
prongs ([overlays v2 §20](../plans/overlays-v2.md#20-spire-follow-up-vs65-208)).
