# VS65-184 — aggressive-bot frame overruns (capital island contact)

MEASURED on `fix/vs65-184-aggressive-frame-overrun` (base `de4858f`,
VS65-181). Input: the VS65-183 play tester found the aggressive bot over the
PAL hard gate (32,568) on four routes, worst 34,486; the 36 natural routes
stayed inside.

## Reproduction

The tester's profile was a private harness patch. Its recorded inputs
(`policyInputs` in the VS65-183 metrics) are rebuilt as the committed policy
`boss-aim-careless-aggressive` (`scripts/atari800-wall-trace.h`): the road
sweep at HPOS 78-170, 56 frames a side, the ship held at Y 146-153 on the road
and in the fight, the rail guns first. On the same ATR
(`d09fb4ba…214190f`) 35 of the tester's 36 route peaks reproduce exactly and
34 of 36 routes match in every summary field (frames, deaths, boss entry,
score). L5-D2 and L12-D1 diverge on the road (an unrecorded detail of the
private patch); the tester's L12-D1 34,486 frame is therefore not reproduced.

Over the gate at base (frame: wall cycles):

| Route | Frames over 32,568 | Worst |
|---|---|---:|
| L2-D2 | 2797: 32,919 | 32,919 |
| L8-D1 | 3451: 33,518, 3453: 32,919, 3455: 33,269, 3457: 33,264, 3459: 33,550, 3955: 32,729 | 33,550 |
| L8-D2 | 3037: 32,575 | 32,575 |

## Cause

Every over-gate frame is a capital sector frame (sector state 2) with the
ship at mid-screen over an island row, on a ring-rotate frame
(`update_starfield` ~5,600 instead of ~1,700). The per-instruction observer
(`scripts/frame-peak-observer.h`) puts 12.5-13.9k wall cycles of the frame in
the L2 island contact (L8-D1 f3459: `l2_interval` 6,254,
`visible_hull_sector_row` 2,522, `l2_island_contact` 2,490, `l2_solid_pixel`
2,417). `l2_island_contact` tests the ship's 15 scanlines and called
`visible_hull_sector_row` and `l2_interval` on every one, although both
depend only on the character row (screen line / 8): 15 lookups where at most
3 differ. The natural bots sit at the bottom of the screen, where fewer
island rows pass under the ship with the horizontal overlap that reaches the
lookups; the aggressive bot holds the ship over the islands.

## Bisect

The aggressive policy was injected into each revision's harness; all 36
cells flown per revision.

| Revision | Routes over 32,568 | Worst |
|---|---|---|
| `main` `a3bf2c6` | none (difficulty override ported from VS65-47) | 32,290 (L11-D1); island frames already 12.4-14.8k, worst 31,796 |
| `v0.5.1` `ca7373e` | L8-D1 33,550, L9-D2 32,702, L8-D2 32,575 | 33,550 (f3459) |
| VS65-166 `9afa51c` | L8-D1 33,550, L9-D2 32,702, L8-D2 32,575 | 33,550 |
| VS65-169 `386bc3e` | L8-D1 33,550, L2-D2 32,919, L9-D2 32,702, L8-D2 32,575 | 33,550 |
| VS65-170 `3c20fea` | L8-D1 33,550, L2-D2 32,919, L8-D2 32,575 | 33,550 |
| VS65-178 `0a4ceee` | L8-D1 33,550, L2-D2 32,919, L8-D2 32,575 | 33,550 |
| VS65-181 `de4858f` | L8-D1 33,550, L2-D2 32,919, L8-D2 32,575 | 33,550 |

Every over-gate frame on every revision is an island-contact frame (12.5-16.8k
wall cycles in the L2 contact path). **Pre-existing**: the released v0.5.1
already overruns, with the same frames as VS65-181 on L8; VS65-166 to
VS65-181 change only which other routes cross (L2-D2 from VS65-169, when L2's
content changed). The local `main` `a3bf2c6` lags the release line (it is
v0.5.1's ancestor, 180 commits behind); it has the same per-scanline loop and
stays 772 cycles under on this profile.

Between `main` and v0.5.1 (aggressive L8-D1 only, first-parent probes, then
inside the merged v0.5.0 candidate line `9f79207^2`): VS65-105 `1e35838`,
VS65-113 `e12770b`, VS65-124 `ae5e216`, VS65-123 `6abcc0f`, VS65-111
`f328f32`, VS65-132 `7579b7e` and VS65-133 `aefd84e` peak at 31,861 (f1682);
the VS65-134 merge `37aefb7` ("Light contact 3/5/7 and capital damage 1/2/2
HULL units by difficulty") is the first at 33,590 (f3459), and every later
probe overruns. **Introducing change: VS65-134** - not a cost change but a
play change: with a capital brush no longer lethal, the aggressive ship
survives against the islands and is held over them, which exposes the
island contact's per-scanline cost (the routine itself is older).

Three more aggressive variants (Y 130-137, Y 162-169, a 40-frame sweep at
HPOS 70-178; 108 routes) find 24 more over-gate frames on base, worst 34,308
(L6-D2, the size of the tester's unreproduced L12-D1 34,486), all island
contact (13.1-16.2k); on the fix the same 108 routes peak at 32,342.

## Fix

`src/hybrid/l2.s`: `l2_island_contact` computes the hull row and its
interval on the first scanline and where the glyph row wraps to 0, and
reuses the result (`l2_row_interval`, aliasing `l2_draw_row`'s scratch
`l2_fill`) for the other scanlines of the character row. Same decisions and
side effects. Byte-neutral inside L2's pins (`l2_contact` $19CC,
`l2_dock_boundary` $1AF4, `_l2_warning_set_timer` $1D00, $1E0A): `l2_interval`
gives 12 B (reordered index, shared `l2_zero`, a redundant `TAY`, `SBC #0`
on a known-clear carry) that move `l2_commit_row` ahead of `l2_contact`; the
cache's 15 B are paid by that move and 3 B in the island and row paths (an
always-taken `BEQ` for `DEC`, a `CLC` after `BCS`, and `(right-52)/4` for
`(right-48)/4-1`, exact for right >= 88). 2 B are left free before
`l2_dock_boundary`. L2 stays 1,536/1,536 B, the ATR 97 boot / 207 sectors.

## Evidence

- Linked 6502 A/B (repo JS core, `scripts/nmos6502.mjs`), base vs fix L2 on
  identical state, 400,000 authored-shape contact cases (12,118 hits) and
  100,000 row draws: 0 mismatches in carry, damage call or RAM outside L2's
  own scratch. Mean contact cost 2,560 -> 1,204 CPU cycles, worst 6,586 ->
  3,848.
- `tests/island-edge-contact.test.mjs` (692,064 cases against the raster
  oracle): 0 mismatches on both builds; worst `l2_contact` 14,085 -> 9,151
  CPU cycles, now asserted (<= 9,151).
- The 36 aggressive routes: frame-for-frame identical gameplay state (52
  state columns) base vs fix; worst frame 33,550 -> 32,071 (L6-D0, a frame
  without island contact). Before/after per route in the VS65-184 report.
- Over-gate frames after the fix: L8-D1 f3459 33,550 -> 24,607, L2-D2 f2797
  32,919 -> 23,342, L8-D2 f3037 32,575 -> 27,434.

## Regression gate

`tools/gauntlet/metrics.mjs` flies the 36 aggressive cells in every metrics
run and P1 times them with the natural and quick routes
(`tests/gauntlet.test.mjs`).
