# 2026-12-04 · Friend/foe colours, the Lockbolt off L1 (VS65-185)

Owner decisions of 2026-12-04, as applied on `feat/vs65-185-readability-colours`
(OWNER-SMOKE CANDIDATE). The measured palette, the boards and the reasoning
are in [plans/friend-foe-colours.md](../plans/friend-foe-colours.md).

## 06:55 — the Lockbolt leaves L1

- L1 flies stock enemies only. The Lockbolt debuts on L2 and keeps its
  VS65-181 placements on L2 and L3.
- The L1 waves and the L1 tier-1 boss curve return to their band: the L1
  binding (VS65-181's tune: HP 3, recoil 12, lanes 80/168) is removed, so L1's
  region run is empty and its crossing weave flies as authored. The curve
  measures 52.5 / 61.2 / 70.7 s again.
- P2 (the gauntlet's Lockbolt gate) counts from L2: the reveal level is the
  first level whose run flies the type, and the kill share counts from it on.

## 09:38 — friend and foe colours (owner smoke of the 178/181/186 line)

> "On L1 the colours changed: the enemy was meant to be purple and the
> friendly blue; now they are two shades of blue. I don't insist on purple,
> but the enemy colour must be clearly distinguishable. The green Bomber colour
> fits nothing in this light."

1. **The rule, for the whole game.** The player ship, friendly objects and the
   player's shots keep the friendly family (white, the allied steel blue, the
   player's mint). Every enemy uses a hostile hue family on every level
   palette; two enemy types may differ in shade, never fall into the
   friendly blue. Applied:
   - no enemy sprite draws `COLPF1` (the allied steel): the compiler draws an
     enemy look's `S` pixel and a hostile shot's `%10` in `COLPF3`;
   - region hues (campaign.json `regions[].hue`): rose `$3A`, violet `$6A`,
     magenta `$4A` (was teal `$9A`), rust `$2A` (was olive `$EA`);
   - level highlights out of the ally's hues: L5 `$5E`, L8 `$2E`, L11 `$3E`;
   - hostile shots: a hostile-hue body with a one-row highlight tip.
2. **Bomber colours.** The green ramp is gone. Each region has its own Bomber
   colour, distinct from its Lights and Raiders and from the other regions':
   Breaker purple `$58`, Citadel dark magenta `$46`, Spine dark violet `$66`,
   Bastion magenta `$48`. HP signalling (HP 2 two steps darker), the critical
   orange-red `$28` at 1 HP and the damage holes are unchanged.
3. **The VS65-177 recipes** for the planned region types are redone with the
   two hostile registers only (no `COLPF1`): every same-level pair differs in
   silhouette and stays in the hostile family.

## Applied with the round-3 graphics findings (VS65-182)

- Laser: the warning flickers dark amber `$16` / amber `$1A`, the live beam is
  `$4C`, the brightest state. The Citadel's gravity column is a dim dotted
  violet guide. This replaces the 2026-11-25 "beam variant A" (white core,
  violet edges), which was brighter than the warning and the beam.
- The player's death flash is one dark ember fade (`$34`, `$32`, black): it was
  four full-field colours on four consecutive frames.

## Points the owner may want to review

- **The allied capital's shells are mint.** Their body is now the `%11`
  pixel, so the enemy hull's shells wear the region's hue and the allied
  hull's the player's mint, and both still hurt the player (unchanged
  gameplay). Before, both hulls' shells were steel blue and white. Reverting
  the shells alone means one byte table in `src/integration-glue.s`.
- **L7's file is untouched.** L7 takes its region hue (magenta) from
  campaign.json, and its looks and shots take the compiler's rule. The file
  still names `"colour": "$9A"`, which the region hue overrides.
- **Stock Light looks are told apart by shape.** With `COLPF1` gone, an
  enemy has two colours (the region's hue and the level's highlight), so same-level
  looks differ by silhouette and highlight placement, not by a third colour.
