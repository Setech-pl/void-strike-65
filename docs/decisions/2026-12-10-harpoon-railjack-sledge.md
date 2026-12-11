# The Harpoon, the Rail Jack and the Sledge bound — owner decisions of 2026-12-10

| # | Decision | Source |
| --- | --- | --- |
| 1 | **Harpoon H-2:** L9 s5 w1 with the lock from VS65-171's mockup, **replacing the Shutter on that slot** (the Shutter stays on L5). **Accept P2 for the Harpoon on L9** (the natural bot always kills a tracking Harpoon) as an owner-accepted cell at the measured values; record it in the accepted-cells register | Owner (Marcin), 2026-12-10 (VS65-245 / VS65-250 brief; VS65-242 report, options H-1 to H-4) |
| 2 | **Rail Jack RJ-1:** L10 s1 w2, the fork Interceptors, lanes 96/152 | Owner, 2026-12-10 |
| 3 | **Sledge:** L12 s1 w1, lanes 200/48, row 184, **HP 1** (the 0-B tune) | Owner, 2026-12-10 |

Rules restated with the decisions: one region enemy live at a time; the
friend/foe colours (the hostile hue, nothing in the player's white or the
COLPF1 steel); the warning readable by shape and motion and through hit
reactions; any shield, lock or deflect frame must look different from the
warning. Every other region enemy stays RAM-identical.

As built (VS65-250, [overlays v2 §32](../plans/overlays-v2.md#32-the-harpoon-the-rail-jack-and-the-sledge-bound-vs65-250)):

- **#1:** `assets/regions/bindings.json` binds the Harpoon on L9 s5 w1 (the
  post-capital swarm's pincer Wingmen, the Shutter's wave since VS65-213),
  lanes 96/152; L9's run is the Harpoon alone (look `$C0`). The lock is
  VS65-171's: a phase after the warning, still on the rail for 16 / 12 / 8
  frames (ROOKIE / PILOT / ACE), then the dive down the locked column. Under
  the rule above its frame is its own (`look.armed.lock`: the barbs folded
  flat along a thickened shaft, the tail fins spread), shown steady; the
  warning is the blinking cocked head and its pulse frame. The kit draws it
  as tip state 6 (`KIT_HAS_LOCK`, compiled only into L9's run). The P2 cell
  is in the [accepted-cells record](2026-12-07-shutter-recurrences.md#accepted-cells-current-values)
  and `tools/gauntlet/accepted-cells.json`: 6 of 6 killed, 0 escapes on the
  natural routes from L9 on; the gauntlet passes it at that share or lower
  and that many escapes or more, and only while L9 meets the Harpoon on
  every difficulty.
- **#2:** the Rail Jack follows the Barb Mine on L10 (look `$C1`): the first
  swarm's fork Interceptors, before the capital.
- **#3:** the Sledge is L12's only region type (look `$C0`), admitted on row
  184 at the right edge, then the left; the binding tunes its HP to 1 (the
  type keeps HP 3).
- **Bytes** (of 1,405): L9 1,212 (193 free), L10 1,264 (141 free), L12 1,157
  (248 free). Every other run, the boot image's code and every other region
  type's data are byte-identical to VS65-243.
