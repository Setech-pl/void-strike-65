# Gauntlet round 2 — owner defaults of 2026-12-04 (VS65-181)

The owner did not answer the round 2 questions by 02:34. The VS65-181 brief
gave these defaults, applied on `feat/vs65-181-gauntlet-r2-fixes`, which the
owner may override at smoke.

| # | Default | As applied |
| --- | --- | --- |
| 1 | No Lockbolt kill is required on L1. P2's kill-share window counts from L2. The L1 tier-1 boss curve returns to its band. L1's Lockbolt stays visible and killable | `tools/gauntlet/metrics.mjs` P2: the reveal level must meet the type on every difficulty; the 25-90 % kill share and an escape count from the next level that flies it. L1's binding tunes its own copy of the Lockbolt: HP 3, recoil 12, outer lanes 80/168 (`assets/regions/bindings.json`, `tune`). **The curve part does not hold**: every Lockbolt on L1 moves the tier-1 Breaker out of its band (VS65-174's own measures 53.0 / 69.1 / 75.9 s; the curve committed then predates the Lockbolt, because the curve's input hash did not cover region content until VS65-181). These lanes come closest (54.1 / 65.9 / 75.9 s). OWNER_DECISION_REQUIRED in the VS65-181 report |
| 2 | P5: boss beam hits may fall | `gates()` P5: `laserHits <= previous` (was `===`), with a test |
| 3 | Bosses need aiming. That the no-aim bot cannot beat the Citadel or the Bastion is accepted | No change. Recorded here and in `docs/balance-backlog.md` |
| 4 | A cheap, readable cue when the player enters a sector with a repair bay, if it fits in bytes and cycles. Otherwise report the cost and skip | Skipped. The dock overlay (`REPAIR_DOCK`, slot F) uses 469 of its 471 B. A HUD marker set at the dock sector's entry and restored at its exit costs about 10 B. A sound cue needs a new routine in resident code, which is full. Cost and options are in the VS65-181 report |

Not changed, as the brief asked: the Bomber's looks and the VS65-177 colour
recipes beyond the Lockbolt's.
