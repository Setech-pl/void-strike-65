# VOID STRIKE 65 — CURRENT STATUS

Last update: 2026-12-17 (VS65-258: release v0.7.0 prepared from the VS65-254 candidate - tagged locally, not pushed)

What is true now. Rules: [reguly-projektu.txt](reguly-projektu.txt). Roadmap:
[plan-realizacji.md](plan-realizacji.md). Source-of-truth order:
[README.md](README.md). Always verify local HEAD and artifacts before relying on
the values below.

> **One-document picture:** [project-overview.md](project-overview.md)
> consolidates roadmap, architecture, the measured memory map, decisions,
> backlog, the content target and the working method at HEAD `c31b220`, and
> lists every disagreement it found between these documents and the repo — this
> file's included (see its §8.3 and §8.4). It does not replace this file; this
> file stays the primary handoff.

> **Memory map:** the generated block at the top of [memory-map.md](memory-map.md) (`npm run memory-map`, checked by `tests/memory-map-generated.test.mjs`) is the build's own `$0000-$FFFF` map, with phases, unclaimed ranges, reservation tails and per-segment contents; it overrides every hand-written row.

---

## Checkpoint

### Release v0.7.0 (VS65-258) — prepared, tagged locally, not pushed

`release/v0.7.0`: the VS65-254 candidate `2ff73af5` plus the regenerated
release evidence and version 0.7.0, release notes
[EN](releases/v0.7.0.md) / [PL](releases/v0.7.0.pl.md), README and guide
release links ([decisions 2026-12-16](decisions/2026-12-16-release-v0.7.0.md)).
Local annotated tag `v0.7.0`; the owner merges to `main`, pushes `main` and the
tag and creates the GitHub pre-release (commands in the VS65-258 report). The
Setech Arcade pin stays on v0.6.0 until its re-pin follow-up (README's
"Plays release v0.6.0" line changes with it).
- **Strict release build passes** (`final-bound`); `void-strike-65.atr`
  SHA-256 `aac44a1fc27dbf52496f82125e8d8109bcef1b3e9a3b633ea47091d575141bdb`,
  byte-identical to the VS65-254 plain ATR; 97 + 112 = 209 sectors; cold boot
  frontend 1,381 / 1,372 host frames (BASIC off / on; ceiling 1,402).
- **Release trace** 63/63 replays, DMA-on maximum 32,113 cycles (2-sweep-fire4
  f303, fence margin 1,361), physical headroom 3,455, 0 misses, 0 deadline
  overruns, 0 behavioural clause failures; boot smoke 7/7; menu raster 4/4.
  Two harness expectations had gone stale since v0.6.0 (no feature task runs
  the trace) and were repaired: the L2 lifetime observer now accepts the RTS
  that VS65-246's capital prebuild writes over l2_c_enter's lookup half
  (`$1C08`, ownership header slot 23; any other opcode there still fails),
  and the capsule clause counts VS65-246's sliver cut (3 rows or fewer above
  the HUD draw none).
- **Recorded debt:** `campaign-1-flight` (31,632 > 31,500 soft) cleared at
  31,322 and retired to `removed_2026_12_17`; the gate list is empty. Test
  debt: `level-one-waves:223` only.
- **Gameplay gates** (same ATR): gauntlet round 3 P1-P10 PASS with the
  accepted cells (natural worst 31,413, aggressive 31,345, Spread NORMAL
  30,876, capital-960 31,310, Sever Spread fixtures 31,400, 0 over, 0
  misses); Spread-carrier sweep 36/36, worst 31,883 (L9 ACE); every route
  identical to VS65-254. VS65-256 (play) PASS; VS65-255's G1 is accepted
  design, G2-G5 ship as known issues. Not hardware-smoked.
**NEXT TASK:** owner: merge, push and publish v0.7.0 (VS65-258 report); then
the Setech Arcade re-pin to v0.7.0.

### Spread-carrier frame, respawn tear, X 200 (VS65-254) — released in v0.7.0

Branch `fix/vs65-254-spread-frame-l7` on `fix/vs65-251-new-enemies-r2`
(`1b32d794`). Play review VS65-253 F1, critic VS65-252 G2; owner decisions
of 2026-12-11 17:33 and 2026-12-16 15:42
([decisions](decisions/2026-12-16-vs65-254-owner-decisions.md)).
- **F1 (32,684 > 32,568, Spread carrier L7 ROOKIE f2635):** the fighter
  frame's wall is the line-238 fence (~25,440) plus the post-fence
  publication; that frame met a falling capsule (698 cycles of PMG), a Light
  over debris (983), nine PairShots and one Spread compose. Each active
  PairShot's code and cell are now mapped BEFORE the fence
  (`prepare_fighter_projectile_overlays`, slot by slot while VCOUNT < `$73`,
  since the fence waits for VCOUNT to equal `$77`); the renderer only copies
  them (-60 to -75 post-fence cycles per shot). The map
  (`map_fighter_projectile_slot`, 82 B) is the Light kernel's last segment,
  the 29-B pass is in ENTITY_CODE's C1 hole (decision #1). No gameplay
  change: at X 192 all 36 natural, 13 alternate and 6 Spread fixtures were
  identical to base in every metric but cycles.
- **Peaks** (MEASURED, X 200): Spread carrier, all 36 cells: worst
  32,684 -> 31,883 (L9 ACE; L7 ROOKIE 31,866), 0 over, 0 misses. Natural
  32,159 -> 31,413, aggressive 32,088 -> 31,345, Spread NORMAL
  31,249 -> 30,876, capital-960 31,873 -> 31,310.
- **Respawn top-edge tear (G2 of VS65-252):** a protected ship moving
  vertically erased all 16 rows early in the frame and redrew them later;
  it now draws over the old rows and clears only the departing row.
- **G2: `PLAYER_X_MAX` 200** (decision #2). Gauntlet round 3 at X 200:
  P1-P10 PASS; none of the five cells the owner offered to accept fails,
  so the accepted-cells register is unchanged (#3). Boss curve at X 200:
  every cell in band; the L9 -> L10 tier-3 PILOT step accepted at
  110.0 / 108.1 s (#5). The death break-up's
  split hull is intended design (#4).
- Cost: boot stays **97** sectors, the Light record 8 -> **9** sectors
  (1,080 packed B; kernel 29 B free), total **209** (97 + 112); ENTITY_CODE
  C1 hole 112 -> 145 B, `PROJECTILE_RAM` tail 30 -> 0 B.
**NEXT TASK:** superseded by VS65-258 (release v0.7.0).

### Gauntlet round 2 fixes (VS65-251) — OWNER-SMOKE CANDIDATE, G2 decision open

Branch `fix/vs65-251-new-enemies-r2` on `feat/vs65-247-integration`
(`13c4aad`). Critic VS65-248 (G1-G4) and play review VS65-249.
[As built](plans/overlays-v2.md#35-gauntlet-round-2-fixes-the-ship-through-the-boss-handoffs-harpoon-and-sledge-readability-sledge-fairness-l11-length-vs65-251).
- **The ship through the boss handoffs** (G1): both blanks wait for line 240
  and put the ship back at once (player DMA alone, no list); the white ship
  shows on every black frame before the warning and before the fight.
  Boss entry +2 host frames (329-344 of 350). The top-edge tear (G2) was
  the respawn refresh's erase: it redraws in place now. Boot stays
  97 + 111 = 208 sectors.
- **Harpoon** (G3): a hit in the dive shows the spike cracked (tip 7), in
  the lock the lock frame cracked (tip 8) - never the solid streak. L9 run
  1,274 of 1,405 B. **Sledge** (G4): full-height rams on both warning cels.
- **Sledge fairness**: a 36-frame entry at its edge before the warning and
  176 frames between the members; the rookie-like bot no longer dies to it
  (0 / 0 / 7 tenths), the aggressive bot takes none; natural kills 2 of 6.
- **L11 longer**: its asteroid field 520 -> 736 rows (L10 -> L11 PILOT
  +13.8 s at X 192, +8.9 s at X 200).
- Gauntlet round 3: P1 PASS (worst 32,159, 0 misses); X 200 passes P1-P10;
  X 192 fails only G2's P4/P5 L7 ACE and P7 L8 / L10 PILOT. Boss curve: only
  L11 moves (in band); `boss-order-scale` misses unchanged (G2).
**NEXT TASK:** owner decision on G2, then owner smoke (plain and god ATRs).

### Integration of VS65-246 into VS65-250 (VS65-247) — OWNER-SMOKE CANDIDATE, G2 decision open

Branch `feat/vs65-247-integration`: VS65-250 (`6045b72`) with VS65-246
(`f2f4788`) merged. [As built](plans/overlays-v2.md#34-integration-vs65-246s-polish-on-vs65-250s-bindings-vs65-247).
- Both changes as built below; the code merged cleanly, region runs are
  250's, boot 208 sectors.
- The capital-entry prebuild holds with the new L9 / L10 / L12 bindings: the
  entry frames -6.4k to -7.1k pre-fence cycles; worst margin 2,551
  (aggressive) / 1,714 (natural, pre-capital road). Peaks 32,229 / 32,169,
  0 misses.
- G2 (X 192) is kept and still an owner decision: against X 200 it adds
  P4 L7 ACE, P5 L7 ACE and L9 ROOKIE, P7 L8 / L10 / L11 PILOT, and moves the
  boss curve (L1 ROOKIE and L3 PILOT out of band, three boss-order steps).
  P5 L7 ROOKIE and P5 L10 ROOKIE fail at X 200 too. No cell accepted.
- Owner decisions of 2026-12-11 09:06 ([decisions](decisions/2026-12-11-vs65-250-open-cells.md)):
  P5 L10 ROOKIE accepted at 1.53 /min, 1 beam (Rail Jack lanes 96/152
  stay); the L9 Breaker t3 ROOKIE curve cell accepted at 95.2 s.
- `docs/boss-curve.json` re-measured on X 192; `boss-order-scale` still fails
  on G2's cells (L1 ROOKIE 52.7 s first).
**NEXT TASK:** owner decision on G2 (192 / 200) and on P5 L7 ROOKIE (moved by
VS65-246 at either X), then owner smoke (plain and god ATRs).

### Harpoon, Rail Jack, Sledge bound (VS65-250) — OWNER-SMOKE CANDIDATE, two owner decisions open

Branch `feat/vs65-250-harpoon-railjack-sledge` on VS65-243 (`514858f`) with
VS65-242 merged. Owner decisions of 2026-12-10 ([decisions](decisions/2026-12-10-harpoon-railjack-sledge.md)).
[As built](plans/overlays-v2.md#32-the-harpoon-the-rail-jack-and-the-sledge-bound-vs65-250).
- **Harpoon** on L9 s5 w1 instead of the Shutter (L5's only now), with
  VS65-171's lock as its own phase and frame (`KIT_HAS_LOCK`, tip state 6:
  still for 16 / 12 / 8 frames, the barbs folded flat - unlike the warning).
  P2 L9 Harpoon accepted (6 of 6 killed). **Rail Jack** on L10 s1 w2 (lanes
  96/152) after the Barb Mine. **Sledge** on L12 s1 w1 (200/48, row 184),
  HP 1.
- Runs (of 1,405 B): L9 1,212, L10 1,264, L12 1,157; every other run
  byte-identical; resident labels unchanged; boot 208 sectors.
- Gauntlet round 3: 0 misses, worst 32,227 / 32,167 (natural / aggressive);
  P1-P4, P6-P10 PASS; **P5 L10 ROOKIE fails** (0 -> 1.53 boss deaths a
  minute, 1 beam; Rail Jack lanes 88/160 fly it frame-identical to the base).
- Boss curve: only L9 moves; **L9 ROOKIE 95.2 s, over its 84.6 +- 8.5 band**
  (fight variance; the Harpoon's lanes do not move it) - boss-order-scale
  fails that band.
**NEXT TASK:** owner decisions on P5 L10 ROOKIE (accept, or Rail Jack lanes
88/160) and the L9 ROOKIE boss-curve cell; then owner smoke (plain and god ATRs).

### Polish: the ship on the warning screen, the capital-entry hot spot, HUD G5/G6, G2/G3 (VS65-246) — OWNER-SMOKE CANDIDATE

Branch `fix/vs65-246-polish` on VS65-243 (`514858f`). Owner order of
2026-12-10. [As built](plans/overlays-v2.md#33-polish-the-ship-on-the-warning-screen-the-capital-entry-hot-spot-hud-g5g6-g2g3-vs65-246).
- **Ship on the warning screen** (critic VS65-244 G1, all 12 bosses): the
  banner's picture goes round `P0`'s page and the banner shows the white ship
  where it flew (single-line player DMA, `P1-P3` at HPOS 0). The Breaker's
  banner run takes 10 sectors (entry 84 -> 85, 4 host frames longer).
- **Capital-entry hot spot** (VS65-242): the island lookup is built on the
  frame the Director raises `CAPITAL_DUE`, not on the fence-bound entry
  frame; gameplay identical. All 36 aggressive routes: the entry frame
  -4.7k to -7.1k pre-fence cycles; the minimum fence margin 1,580 -> 3,001.
- **HUD**: G3 - the install draws the lance meter's `T` and four hollow
  markers (no bare `T`); G5 - the exhaust is cut on the lowest row (a dark
  line between ship and HUD); G6 - the amber sliver was the pickup capsule
  sliding under the HUD: it vanishes with 3 rows left.
- **G2**: `PLAYER_X_MAX` 200 -> 192 (the whole ship on screen, limits
  symmetric). A movement change: odd-level boss fights move (P4 L7 ACE,
  P5 L7 ROOKIE/ACE and L9 ROOKIE, P7 L8 PILOT 6.1 s vs accepted 6.3 s) -
  **owner decision**.
- Boot 97 + 111 = 208 sectors; P1 PASS, worst 32,175, 0 misses.
**NEXT TASK:** owner smoke (plain and god ATRs) and the G2 route decision.

### The ship stays white through a beam kill (VS65-243) — base of VS65-250 and VS65-246

Branch `fix/vs65-243-player-visible-beam-hit` on VS65-239 (`d20de7d`).
Critic VS65-240 G1 (major) under the owner's rule (the ship is white and
always visible). [As built](plans/overlays-v2.md#31-the-ship-stays-white-through-a-beam-kill-vs65-243).
- **The death keeps the ship.** G1's "beam impact" was the player's death
  explosion, which erased `P0` and drew a white bar inside amber fire. Now
  `P0` keeps the drawn hull at its HPOS for all 24 frames - whole for 16,
  split down its spine (`coreMasks` `$E7`) for 8 - with the unchanged FIRE
  (`P3`, colours, timing) centred behind it. Every death (beam, contact,
  capital) on every level; the beam, warning and flashes are unchanged.
- **Byte-neutral, gameplay identical:** every global label at its base
  address, boot 208 sectors; gauntlet round 3: all 36 natural, 36
  aggressive, 13 alternate, 2 quick and 6 Spread routes field for field
  (peaks included) as VS65-239, P1-P10 PASS, worst 32,170, 0 misses.
- Critic minors G2 (right-edge clip: a movement change) and G3 (bare `T` at
  boss entry: the lance page is full) not done - not cheap.
**NEXT TASK:** done - VS65-246 does G2/G3 and keeps the ship on the warning
screen (critic VS65-244 G1); VS65-250 builds on it too; VS65-247 integrates both.

### Sever round 2: readability, Spread fixture, L11 ACE accepted (VS65-239) — base of VS65-243

Branch `fix/vs65-239-sever-readability` on VS65-236 (`4256fe2`). Owner
decisions of 2026-12-09 ~21:50 ([decisions](decisions/2026-12-09-sever-round-2.md)).
[As built](plans/overlays-v2.md#30-the-sever-round-2-readability-the-spread-fixture-l11-ace-accepted-vs65-239).
- **Warning on every frame** (critic VS65-237 G1): the Sever sinks while it
  warns, and on straddled rows the kernel drew the pair's quad, which still
  held the rest sickle; its runs (`KIT_HAS_SINK`) now refresh the quad on
  every telegraph write. The hit frame keeps the claw's outline, tips and
  needle. Gameplay identical (85 gauntlet routes field for field).
- **Armed deflect** (G2): a Spread hit capped during the warning shows the
  claw flashed bright with corner sparks (tip state 5) for the deflect's
  frames. Runs L8 / L11 1,372 of 1,405 B (33 B free); every other run
  byte-identical; resident unchanged; boot 208 sectors.
- **L11 ACE accepted** (P4 11 deaths, P5 3.47 /min + 4 beams, P6 hull 1);
  the gauntlet's P4 / P6 take accepted cells. P1-P10 all PASS.
- **Spread fixture** (gauntlet metrics + capture, L8 / L11, all
  difficulties): 14 Spread hits on the Sever, 10 capped (each with its
  deflect frame), 4 passed (kills); worst frame 32,103.
- Respawn dim phase stays `$0A` (owner #2). HUD minors G5 / G6 deferred (not
  cheap). Gauntlet worst 32,170 / 32,091, quick 31,247 / 31,876.
**NEXT TASK:** done - critic VS65-240 (G1: the ship lost at a beam kill);
fixed in VS65-243.


### Harpoon, Rail Jack, Sledge bytes and placements (VS65-242) — decided (VS65-250: H-2, RJ-1, Sledge HP 1)

Branch `docs/vs65-242-harpoon-railjack-sledge-bytes` on VS65-236 (`4256fe2`).
[Measurements and options](diagnostics/vs65-242-bytes.md).
- **Types** (campaign enemies v2 T11, T12, T14), **not bound**: the normal
  build is byte-identical to VS65-236 (ATR, boot image, every shipped run,
  the hit and region probes); candidates in `assets/regions/candidates.json`
  (test-only runs), tests `tests/region-{harpoon,rail-jack,sledge}.test.mjs`
  on a shared harness `tests/region-candidate-harness.mjs`.
  - `harpoon.json`: tracks the ship's column on the top rail while it warns,
    then dives the column it reached; contact only, HP 2, 15 points. No new
    verb (the kit's player-column target, its dead lower clamp trimmed:
    shipped runs do not compile it). VS65-171's separate lock does not fit
    L9 beside the Shutter (1,409 B); the warning's steady tail is the lock.
  - `rail-jack.json`: a PULSE from an outer station, six cells along its
    rail, a PULSE from its lane; HP 2, 20 points; pure data.
  - `sledge.json`: admitted at a playfield edge on row 184, warns, rakes the
    whole row; contact only, HP 3, 20 points; one verb,
    `KIT_HAS_ENTRY_ROW` (10 B, compiled only into a run that has it).
- **Run bytes** (of 1,405): L9 Shutter + Harpoon 1,401; L10 Barb Mine +
  Rail Jack 1,264 (+ Harpoon 1,385); L11 Sever + Rail Jack 1,399, Sever +
  Harpoon 1,408 (3 over); L12 Sledge 1,157 (+ Rail Jack + Harpoon 1,392).
- **Placements** (53 variants, natural + aggressive): Rail Jack L10 s1 w2
  and Sledge L12 s1 w1 keep every gate (at HP 3 the natural bot, which
  flies below its row, never kills the Sledge; a 0-B HP 1 tune gives 3 of 6,
  still clean); no Harpoon L9 wave beside the Shutter keeps
  the L9 -> L10 step (the boss fight grows) and the natural bot kills it
  6 of 6 (P2 over 90 %); with VS65-171's lock instead of the Shutter (L9
  s5 w1, 1,179 B) it keeps every gate but P2.
- **Found:** the aggressive PILOT route's capital-entry frame is a base
  fence-margin hot spot (L10 margin 2,141); three variants that move the
  capital's arrival tip it into one miss (no Light live, no run code).
**NEXT TASK:** done - the owner chose H-2, RJ-1 and the Sledge at HP 1;
bound in VS65-250. Open: a kernel follow-up for the capital-entry frame.

### Sever bound, boss-wreck colours, respawn grey (VS65-236) — base of VS65-239

Branch `feat/vs65-236-sever-gfx` on VS65-235 (`6cca686`). Owner decisions
of 2026-12-09 ~18:20 ([decisions](decisions/2026-12-09-sever.md)).
[As built](plans/overlays-v2.md#29-the-sever-bound-boss-wreck-colours-the-respawn-grey-vs65-236).
- **Sever bound** on L8 s2 w2 (lanes 156/96) and L11 s5 w2 (lanes 100/148)
  with its deflect frame; no Sever on L9. Accepted cells: P7 L8 PILOT 6.3 s
  step, P8 L8 ACE 57.2 s, P7 L11 PILOT 7.9 s step (VS65-239 adds L11 ACE).
- **Boss wrecks** (VS65-234 G1/G2): the death-load strobe keeps the hull's
  hue; the final flash is a warm `$24`; the rising crown's first line no
  longer shows the HUD's white (death code 2,583 B, 21 disk sectors).
- **Respawn grey** (G3): the protection pulses `$0A` / `$0E` (was `$06`).
**NEXT TASK:** done - critic VS65-237 and play tester VS65-238 reviewed it;
round 2 is VS65-239.

### Sever bytes and placements (VS65-235) — decided (VS65-236: option A, L9-1)

Branch `docs/vs65-235-sever-bytes` on VS65-233 (`ef75d81`).
[Measurements and options](diagnostics/vs65-235-sever-bytes.md).
- **Type** `assets/regions/types/sever.json` (T10): a fast dive down its
  flank, a hook onto its lane while it warns (it never brakes), one LASER,
  the climb back out; a sickle look, a claw with a needle as the warning.
  HP 2, 25 points, `spreadCap` (the first Spread hit deals one point) and one
  kit verb, `KIT_HAS_DEFLECT`: the capped Spread hit shows the type's deflect
  frame for three frames instead of the streak. **Not bound:** the normal
  build is byte-identical to VS65-233 (ATR, boot image, every shipped run).
- **Run bytes** (of 1,405): L8 alone 1,286 (119 free; the hit-hook install
  and cap +85, the deflect +54), L11 alone 1,286, **L9 beside the Shutter
  1,443 - 38 B over** (1,404 without the deflect). Candidates
  (`assets/regions/candidates.json`, test-only runs): L8 s2 w2 156/96, L11
  s5 w2 100/148.
- **Placements** (39 flown): no L8 wave is clean (the L7 -> L8 PILOT step and
  the L8 ACE drop chain, as for the Bracket and the Barb Mine); L11 PILOT's
  step rests on a long base boss fight, so most L11 waves fail it.
**NEXT TASK:** done - the owner chose option A (L8 + L11) and L9-1; bound in
VS65-236.

### Hostile break-up sparks (VS65-233) — OWNER-SMOKE CANDIDATE

Branch `fix/vs65-233-hostile-sparks` on VS65-230 (`41dea89`). Owner
decisions of 2026-12-09 ~10:30 ([decisions](decisions/2026-12-09-hostile-sparks.md)).
[As built](plans/overlays-v2.md#28-hostile-break-up-sparks-in-the-hostile-hue-vs65-233).
- **Break-ups in the hostile hue** (VS65-231 major): the break-up core (109)
  and fragments (118 / 119) are emitted with their white centres as the
  hostile selector 3, the debris bank's rule; every hostile break-up (Light,
  Heavy, region type, debris; road and boss fight) is the region hue on
  every level. 0 B of code, initial block 12,380 B, 208 sectors.
- **Gameplay identical:** all 87 gauntlet routes (36 natural, 36 aggressive,
  13 alternate, 2 quick) equal VS65-230 field for field, peaks included.
- Recorded: P6 stays overall (PILOT median 8 -> 5.5 an observation); the
  shared hostile art's lost pale tint on coloured levels is accepted.
**NEXT TASK:** owner smoke (plain and god ATRs).

### Barb Mine bound, hostile whites, respawn pulse (VS65-230) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-230-barb-mine-whites-l10` on VS65-229 (`045002d`). Owner
decisions of 2026-12-09 ~07:50 ([decisions](decisions/2026-12-09-barb-mine-whites.md)).
[As built](plans/overlays-v2.md#27-barb-mine-bound-hostile-whites-respawn-pulse-vs65-230).
- **Barb Mine** bound on L7 s5 w2 (look $C2, after the Spire and the
  Lockbolt) and L10 s5 w2 (alone), HP 2, lanes 96 / 156; L8's run stays
  empty, `candidates.json` is empty. Runs L7 1,371 / L10 1,152 of 1,405 B;
  boot 208 sectors. Natural: 12 encounters, 9 killed (75 %), 2 hull, 0
  deaths. Boss curve: L10 tier 3 88.5 / 108.1 / 146.1 s; `boss-order-scale`
  8/8.
- **No player white on hostiles** (VS65-228 G1): the stock fighters' and
  every shot's highlight pixels, and the debris bank's, are the hostile hue
  on every level (shared art; the boss ring's COLPF0 is $0E everywhere); a
  level look's W is hostile where the highlight is white / grey (L1 / L4 /
  L7 / L9 / L10 / L12). 0 B of code.
- **Respawn** (VS65-228 G2, the L10 "vanishing"): the protection's blink
  erased the ship on every other 8-frame phase for 5 s; now it pulses dim
  grey $06 / white $0E and is drawn on every frame. CODE byte-neutral.
- **Gauntlet:** 0 misses, worst 32,170 / 32,091, quick 31,247 / 31,876; P5 /
  P8 fail only on the accepted cells at their accepted values; P7 smallest
  step L7 -> L8 PILOT +9.4 s.
**NEXT TASK:** owner smoke (plain and god ATRs).

### Barb Mine bytes and placements (VS65-229) — decided (VS65-230: option A)

Branch `docs/vs65-229-barb-mine-l7-bytes` on VS65-227 (`0c39859`).
[Measurements and options](diagnostics/vs65-229-barb-mine-bytes.md).
- **Type** `assets/regions/types/barb-mine.json` (T9), pure kit data, no
  verb: drifts onto its lane, anchors at row 88, warns, one PULSE, 24 spent
  frames, expires in place (a still top exit). HP 2, 20 points, spacing 144.
  **Not bound:** the normal build is byte-identical to VS65-227 (ATR and
  every shipped run).
- **Run bytes** (of 1,405): L7 with the Spire and the Lockbolt 1,371 (34
  free; +102, of which 0 code), L8 alone 1,152, L10 alone 1,152. The
  proposed bindings are `assets/regions/candidates.json`: the build links
  them as test-only runs (`build/region-run-candidate-l<N>.bin`) and
  `tests/region-barb-mine.test.mjs` flies them on the harness.
- **Placements** (37 flown, natural routes vs VS65-227): L7 s5 w2 and L10 s5
  w2 keep every cell and the boss curve; no L8 wave is clean (best: s2 w2,
  P7 L7 -> L8 PILOT 7.3 s).
**NEXT TASK:** done - the owner chose option A (L7 + L10, L8 empty); bound
in VS65-230.

### Bracket final (VS65-227) — OWNER-SMOKE CANDIDATE

Branch `fix/vs65-227-bracket-final` on VS65-224 (`9d2ae4f`). Owner decisions
of 2026-12-08 ~23:00 ([decisions](decisions/2026-12-08-bracket-final.md)).
[As built](plans/overlays-v2.md#26-bracket-final-vs65-227).
- **The Bracket on L6 only:** the L8 binding is gone, L8's run is empty
  again (18 B). L8 droughts 76.4 / 63.5 / 50.6 s (P8 L8 ACE back to round
  3's 50.6 s); every route off L8 is identical to VS65-224. Bracket: 3 of 6
  killed (50 %), 3 hull from 6 shots, 0 deaths.
- **L6 boss exception withdrawn:** `boss-order-scale` holds every cell to
  its band (L6 tier 2 ROOKIE 75.7 s); boss curve re-measured, no cell moves.
- **No player white on the hostile capital** (VS65-225 G1): the enemy
  engine strip's dark phase is black vents (`ldy #$C3`, every level), and on
  a white / grey highlight level (L1 / L4 / L7 / L9 / L10 / L12) the build
  draws the enemy hull glyphs' COLPF0 trim in the hostile hue
  (`hostileHullTrim`); coloured-highlight levels keep their trim. 0 B,
  collision unchanged.
- **Gauntlet:** 0 misses, worst 32,170 / 32,091, quick 31,247 / 31,876; P5 /
  P8 fail only on the accepted cells at their accepted values; P7 smallest
  step L7 -> L8 PILOT +9.6 s. Boot 208 sectors unchanged.
**NEXT TASK:** owner smoke (plain and god ATRs).

### Bracket gauntlet round 1 (VS65-224) — OWNER-SMOKE CANDIDATE

Branch `fix/vs65-224-bracket-gauntlet-r1` on VS65-221 (`bd823e3`). Owner
decisions of 2026-12-08 ~12:00 ([decisions](decisions/2026-12-08-bracket-gauntlet-r1.md)).
[As built](plans/overlays-v2.md#25-bracket-gauntlet-round-1-vs65-224).
- **Bracket aim** (VS65-223: 0 of 18 shots landed): it brakes over a
  wingtip beside the ship's gun line (8 HPOS left / 4 right of the gun's
  cell), following the player's column until it brakes; rail row 56 (was
  24). Natural routes: 5 hull from 14 shots, 6 of 12 killed (50 %), 0 deaths;
  the warning stays 48 / 40 / 32 frames. HP 1. Runs L6 1,369, L8 1,272 of
  1,405 B; boot 208 sectors unchanged.
- **L8:** no binding keeps the drop chain (14 flown): every one has P8 L8
  ACE 57.6-69.5 s (limit 55.7 s). Bound: s2 w2, lanes 64 / 184 - P8 L8 ACE
  63.4 s, every other L8 cell clean.
- **Graphics:** the hostile capital muzzle's steel block (every level: the
  muzzle tracker backed up column 0, the allied hull) fixed at the source,
  0 B; L3 / L6 / L9 / L12 enemy greebles no longer draw the allied steel;
  the Bracket's dark warning frame is a shut clamp. G3-G6 deferred.
- **Gauntlet:** 0 misses, worst 32,170 / 32,091, quick 31,247 / 31,876; P5 /
  P8 fail on the accepted cells and P8 L8 ACE only. Boss curve re-measured:
  L6 tier 2 ROOKIE 75.7 s (back in its band), `boss-order-scale` 8/8.
**NEXT TASK:** owner smoke (plain and god ATRs); the owner's call on P8 L8
ACE 63.4 s (accept, or an empty L8 run).

### The Bracket on L6 and L8 (VS65-221, T8) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-221-bracket` on VS65-216 (`6478da0`) with VS65-218's
measured patch. Owner decision of 2026-12-08 ~09:05
([decisions](decisions/2026-12-08-bracket.md)): option A - the Shutter no
longer recurs on L6. [As built](plans/overlays-v2.md#24-t8-as-built-vs65-221--the-bracket-on-l6-and-l8).
- **Bracket** (`assets/regions/types/bracket.json`, kit verb `KIT_HAS_STOP`):
  samples the player's column at admission, slides along the top rail to 16
  HPOS beside it, warns, one PULSE, crosses slowly over the column (a cell
  every fourth frame), warns, a second PULSE on the other side, climbs out; a
  stop off the playfield is skipped with its shot. HP 1 (tune toward P2: at
  the mockup's HP 3 and at HP 2 the natural bot killed none), 20 points.
- **Placement**: L6 s5 w1 (the post-capital rampart-sweep Wingmen, before
  the Scuttle; the plan's s2 w1 added L6 cells and broke L6 -> L7); L8 s2 w2
  (the second swarm's fan-climb wave). Runs L6 1,349, L8 1,252 of 1,405 B;
  every other run byte-identical; boot 208 sectors unchanged.
- **Gauntlet** (round 3): 0 misses, worst 32,170 / 32,091, quick 31,247 /
  31,876; P2 Bracket 5 of 12 natural kills; P7 holds (L6 / L9 relaxed);
  P5 / P8 fail on the accepted cells and on **P8 L8 ACE 63.4 s** (limit
  55.7 s): new, every L8 binding flown that keeps P7 has it - owner's call.
- **Boss curve**: re-measured; only L6 moves (ROOKIE 71.7 s, PILOT 96.2 s,
  ACE 124.0 s). The L6 ROOKIE exception (accepted at 71.6 s) is still needed
  and passes; `boss-order-scale` 8/8.
**NEXT TASK:** owner smoke (plain and god ATRs); the owner's call on P8 L8
ACE (accept, or leave L8's run empty).

### Shutter readability (VS65-216) — OWNER-SMOKE CANDIDATE

Branch `fix/vs65-216-shutter-readability` on VS65-213 (`8bc63bc`). Owner
decisions of 2026-12-07 ~19:15 ([decisions](decisions/2026-12-07-shutter-readability.md)).
[As built](plans/overlays-v2.md#23-shutter-readability-vs65-216).
- **Block frame** (graphics gauntlet VS65-214 G1): a blocked shot shows the
  Shutter's own frame - the shut louvres with a spark on the struck slat,
  hostile hue only - for three frames on the shut box, never the streak; it
  ends the frame the lens opens (the clean lens, never the hit frame).
- **Pulse** (G2): the lens swells to a band; its centre is lit in every open
  frame (L9 no longer pulses into thin bars).
- **Both halves** (G3): the Shutter's runs hook the PairShot render: a bolt
  over the Shutter's cells before contact publishes nothing for that frame.
- **Gameplay identical**: 36 natural + 36 aggressive + 13 alternate + 2
  quick routes equal VS65-213's in every gameplay field; Lockbolt / Scuttle
  / Spire waves RAM-identical (81/81, charset included). Runs L5 1,392,
  L6 1,377, L9 1,280 of 1,405 B; boot 208 sectors unchanged.
- **Boss curve**: re-measured identical; **L6 Citadel tier 2 ROOKIE 71.6 s
  accepted** (owner, option A); `boss-order-scale` passes on that cell alone.
**NEXT TASK:** owner smoke (plain and god ATRs); then merge (VS65-213 first,
this branch builds on it). VS65-221 builds on it (the Shutter leaves L6).

### Shutter placement, recurrences and the critic's fixes (VS65-213) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-213-shutter-spire-fixes` on VS65-212 (`7ae5291`). Owner
decisions of 2026-12-07 ~16:40 ([decisions](decisions/2026-12-07-shutter-recurrences.md)).
[As built](plans/overlays-v2.md#22-shutter-placement-recurrences-and-the-critics-fixes-vs65-213).
- **Spire tip** (critic VS65-210 G1): the pulse frame keeps the open lens's
  needle and tip; the pulse is the lens rim (0 B, 0 cycles; Lockbolt /
  Scuttle / Spire waves RAM-identical, 81/81 harness cases).
- **Capsule under the HUD** (G2): the PLAYER3 capsule draws no row from the
  HUD's first line on (byte-neutral; +4 cycles a row); trace clauses count
  its visible rows.
- **Shutter**: L5 s5 w2 (post-capital breach-recoil, 148/100; P6 L5 PILOT
  hull 6), L6 s5 w1 (rampart-sweep, 148/100, before the Scuttle), L9 s5 w1
  (pincer, 144/104). Runs L5 1,345, **L6 1,330, L9 1,233** of 1,405 B; boot
  208 sectors unchanged.
- **Gauntlet** (round 3 vs play-review round 3): 0 misses, worst 32,170 /
  32,091, quick 31,247 / 31,876; P5 / P8 fail only on accepted cells at
  their accepted values (P8 L4 ACE re-accepted at 52.8 s); P6 and P7 pass
  (every step at least 8 s; the tool relaxes L6 / L9 per the decision).
- **Boss curve**: re-measured; **L6 Citadel tier 2 ROOKIE 71.6 s** below its
  73.4-89.8 s band - every L6 binding that keeps the curve in band adds P5
  L6 cells. Accepted by the owner 2026-12-07 ~19:15 (VS65-216).
**NEXT TASK:** superseded by VS65-216 (the L6 boss-curve cell accepted
2026-12-07 ~19:15; graphics gauntlet VS65-214's findings fixed there).

### Kit trim and the Shutter (VS65-212, T7) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-212-shutter` on VS65-208 (`1477fa1`). Owner decisions of
2026-12-07 ~13:00 ([decisions](decisions/2026-12-07-shutter-kit-trim.md)).
[As built](plans/overlays-v2.md#21-t7-as-built-vs65-212--kit-trim-and-the-shutter).
- **Kit trim** (no resident byte): telegraph cells indexed from the look
  table (state 0 is the look), per-binding admission columns, smaller tick C:
  -94 B a one-type run, -113 B a two-type run. Lockbolt / Scuttle / Spire
  waves RAM-identical to VS65-208 (81/81 harness lockstep cases); every kit
  tick cheaper (worst 844 -> 796 cycles).
- **Shutter** (`assets/regions/types/shutter.json`, the hit hook's first
  user): shut louvres that step in across the centre and block every shot
  (a miss for accuracy), open lens for the 48 / 40 / 32-frame warning, one
  PULSE and a 48-frame open recoil, then shut and out. HP 2, 25 points.
  L5 s1 w2 (breach-recoil Interceptors), lanes 148 / 100, look $C1 after the
  Spire. Runs: L2 1,157, L3 1,254, L4 1,259, **L5 1,345**, L6 1,147, L7
  1,269 of 1,405 B; boot 97 + 111 = 208 sectors unchanged.
- **Gauntlet** (round 3 vs play-review round 3): 0 misses, worst 32,162 /
  32,061, quick 31,539 / 31,876; Shutter 3 of 6 killed (P2 PASS), smallest
  P7 step 9.06 s; P5 / P8 fail only on accepted cells; **P6 L5 PILOT** is
  new (boss-entry hull 9 -> 1). The metrics count blocked shots per type.
  Boss curve figures unchanged (stamp re-measured), `boss-order-scale` 8/8.
- **L6 / L9 recurrences** fit the bytes but broke P7 in every placement
  flown: not bound.
**NEXT TASK:** superseded by VS65-213 (the owner's decisions on P6 L5 PILOT
and the recurrences); the owner smoke still stands.

### Spire follow-up and the broadside fix (VS65-208) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-208-spire-followup` on VS65-204 (`c5ff13c`) with
`fix/vs65-203-broadside-row28` (`b09a092`) merged in. Owner decisions of
2026-12-07 ([decisions](decisions/2026-12-07-spire-follow-up.md)); critic
VS65-207 G1. [As built](plans/overlays-v2.md#20-spire-follow-up-vs65-208).
- **L5**: the Lockbolt no longer recurs there (L2, L3, L7 only); the Spire is
  L5's only region type. L5's run 1,372 -> 1,256 B (149 free).
- **Spire re-arm**: the second PULSE warns 48 / 40 / 32 frames like the
  first (was 24); spacing 160 -> 180. The aggressive L4 ROOKIE lane-holder
  takes 1 Spire tenth (was 3).
- **Lockbolt warning** (G1): pulse and hit frames keep its two prongs through
  the blink and a survived armed hit - never the rest look (L7 one colour).
  Paid by the kit's constant tip states (`KIT_ALL_FRAMES`, -22..-24 B a
  run). Runs L2 1,251, L3 1,367, L4 1,372, L5 1,256, L6 1,241, L7 1,382 of
  1,405 B; boot 97 + 111 = 208 sectors unchanged.
- **Gauntlet** (round 3 vs play-review round 3): 0 misses, worst 32,162 /
  32,061, quick 31,539 / 31,876. P5/P8 fail only on owner-accepted cells;
  all other gates pass. Boss curve re-measured, `boss-order-scale` 8/8.
- **Shutter on L5** (T7): a measured sketch beside the Spire is 55 B over the
  run (needs a trim, a smaller Shutter or the Spire's L5 recurrence).
**NEXT TASK:** superseded by VS65-212 (the owner chose a kit trim; T7 built
on top); the owner smoke still stands.

### The Spire, the L4 reveal (VS65-204, T6) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-204-spire` on VS65-202 (`9ccced3`). Plan: campaign enemies
v2 §3.4 / §5 T6; design: region enemies v1 "Spire".
[As built](plans/overlays-v2.md#19-t6-as-built-vs65-204--the-spire-the-third-region-type).
- **Type** (`assets/regions/types/spire.json`, kit data only, no hit hook): a
  tower that slides diagonally across the centre to its lane, folds into a
  lens with a needle down the lane (blink with a pulse frame; a survived hit
  while armed shows corner shards, the needle stays), fires a PULSE, recoils
  4 frames, re-arms 24 and fires a second PULSE down the same lane, then
  climbs straight out. HP 2, 20 points, two a wave, one live.
- **Where**: L4 after the capital (s5 w3), L5 second swarm (s2 w1), L7
  second swarm (s2 w2), each in place of a Wingman wave, lanes 152/96. The
  Lockbolt recurs beside it: L5 s5 w2, L7 s1 w4 (lanes 100/148; on L7 drawn
  in the hostile hue only). Runs L4 1,396, L5 and L7 1,372 of 1,405 B.
- **Cycles**: tick worst 813 (harness); gauntlet 0 misses, worst 32,162 /
  32,061, quick 31,539 / 31,876; worst with a Spire live 29,882.
- **Gauntlet** (round 3 vs VS65-202): Spire 9 of 18 killed (50 %), 4 hull
  tenths, no death; P1-P4, P7, P9, P10 pass; P5 L5/L7 PILOT, P6 L7 ROOKIE,
  P8 L7 ROOKIE/ACE fail on route divergence ([balance notes](balance-backlog.md)).
  Boss curve re-measured (L4, L5 moved); `boss-order-scale` 8/8.
**NEXT TASK:** superseded by VS65-208 (owner decisions, the critic's G1
and the play tester's cells handled there).

### Hit-disposition hook (VS65-202, T4) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-202-hit-disposition-hook` on VS65-198 (`4d71a48`). Plan:
campaign enemies v2 §3.3 / §5 T4; owner decisions of 2026-12-03 (Shutter,
Sever, Gatekeeper get the hook; a blocked shot is a miss for accuracy:
[decision](decisions/2026-12-03-hit-hook-and-blocked-shots.md)).
[As built](plans/overlays-v2.md#18-t4-as-built-vs65-202--the-hit-disposition-hook).
- **Resident**: `region_hit_hook` (27 B) in BROADSIDE's C1 hole at `$5E10`,
  reached only through light_shot's `JSR WEAPON_ROLES_LIGHT_HIT` operand, an
  install-only site with the P2 undo discipline (undo list 9 -> 11 bytes,
  +6 B). Boot 97 + 111 = 208 sectors, cold boot 1,376 / 1,402 (unchanged).
- **Kit**: a phase's `"shield": true` absorbs player shots (spent, no damage,
  no hit stat, the survived-hit flash); a type's `"spreadCap": true` makes
  its first Spread hit at full HP deal one point. C decides
  (`region_c_hit`), the run's veneer executes; compiled only into a run that
  uses either (+107 B of run, MEASURED on the test-only hit probe).
- **No gameplay change**: no shipped type uses it, light_shot keeps its stock
  bytes on every level; Lockbolt and Scuttle waves RAM-identical to VS65-198
  (45/45 lockstep cases) and all 72 gauntlet routes identical to VS65-198's.
- **Cycles** (harness, light_shot entry to RTS): a region hit +110 absorbed,
  +185 normal, +163 capped Spread over the stock hit; a stock Light's hit
  +16 while installed (0 on every shipped level).
**NEXT TASK:** superseded by VS65-204 (the Spire on top); the owner smoke
(no visible change expected) still stands.

### Broadside row-28 fix (VS65-203) — prepared for the owner's release choice

`fix/vs65-203-broadside-row28` on `release/v0.6.0` (`7070795`). Not tagged,
not pushed; the local tag `v0.6.0` still points to `7070795`.

- **Fix.** `advance_broadside_row` holds `GAMEPLAY_SCREEN_ROWS-1`: a shell
  launched on row 26 is no longer carried by its launch flash past the last
  gameplay row (row 28 had no ring-table entry, and the overlay wrote through
  `$6B8x`/`$118x`). The shell flies on along the bottom row, visible, and hits
  a player there by the friendly-fire rule. Warnings release at row 26 first,
  so they are unchanged.
- **Bytes.** +7 B paid inside `scroll_broadside_scene` (-6, same behaviour)
  and `launch_flash_layout_pad`'s last byte; no pinned address moves. BROADSIDE
  packs 5,484 -> **5,489 B** (5,611 in 44 sectors); 97 + 111 = 208 sectors.
- **Evidence.** Strict release build `final-bound` (evidence `37626cc`); ATR
  SHA-256 `8b12b6247d655ed799c500050cbb1e7dbfbfda7862919e096d8e14c1e34a7d26`.
  Release trace 63/63, DMA-on maximum 32,195, 0 misses; boot smoke 7/7; menu
  raster 4/4. `capital-muzzle-ring-2-sweep-fire4` passes (0 pointer-error
  frames, was 47); its record moved to `removed_2026_12_07`. A per-frame RAM
  probe shows no write to `$6B4C-$6BCF` / `$1180-$11FF` during the shell (base:
  42 frames, each restored the next frame).
- **Gameplay.** 61 of 63 trace sessions are frame-identical in game state to
  `7070795` (cycle columns move with the code). The two that change are the
  defect itself: the fixed session (f5686) and
  `memory-integrity-atr-2-evasive-fire4` (an enemy shell at row 28 from f1656,
  which its clauses never checked; it now hits the player on row 27). In the
  gauntlet 15 of 85 replays met the case (871 frames); each diverges from that
  frame, and against round 3 one more cell fails P5 (L9 PILOT, boss deaths
  2.47 vs 1.32/min, beam hits 2 vs 1; owner to accept as route divergence,
  [balance backlog](balance-backlog.md)). P1 PASS: worst 32,169 natural /
  32,061 aggressive, Spread 31,539, capital-960 31,876, 0 misses. Fresh boss
  curve: five cells moved, boss-order-scale 8/8.
- Gates and the commands to publish a fixed v0.6.0 or a v0.6.1: VS65-203
  report.

**NEXT TASK:** owner: publish v0.6.0 as prepared (`7070795`), re-tag v0.6.0
on this branch, or release it as v0.6.1 (VS65-203 report); then hardware
smoke. Merged into VS65-208 (owner decision 2026-12-07); its P5 L9 PILOT
cell is accepted.

### Release v0.6.0 (VS65-201) — prepared, tagged locally, not pushed

`release/v0.6.0`: the VS65-198 candidate `4d71a48` (Scuttle round 2) plus the
regenerated release evidence and version 0.6.0, release notes
[EN](releases/v0.6.0.md) / [PL](releases/v0.6.0.pl.md), README and guide
release links ([decisions 2026-12-06](decisions/2026-12-06-release-v0.6.0.md)).
Local annotated tag `v0.6.0`; the owner pushes `main` and the tag, creates the
GitHub pre-release and pushes the Setech Arcade pin (commands in the VS65-201
report).
- **Strict release build passes** (`final-bound`); `void-strike-65.atr`
  SHA-256 `f1c4628dd91e27e93f10c924491d0d5b74a29e39ad464d163a8780d5f9611d92`,
  byte-identical to the VS65-198 plain ATR; 97 + 111 = 208 sectors; cold boot
  1,376 / 1,367 host frames (VS65-198, same ATR; ceiling 1,402).
- **Release trace** 63/63 replays, DMA-on maximum 32,195 cycles, 0 misses, 0
  deadline overruns; boot smoke 7/7; menu raster 4/4. Three trace clauses had
  gone stale since VS65-166 (no feature task runs the trace) and were repaired:
  the fire-sound clause no longer reads the next level's first frame as the
  frame after the accept (a level-end gap); the laser-contact clause takes L1
  HARD's authored beam damage (5 since VS65-190); the death-flash clause takes
  VS65-185's ember fade.
- **Recorded defect** (class c at `7070795`):
  `capital-muzzle-ring-2-sweep-fire4` - a broadside warned on the bottom row
  is advanced to row 28 by its launch flash and flies there through an
  off-screen row pointer (`$6B8x`/`$118x`: pause screen text, menu code run).
  The code is unchanged since v0.5.1; VS65-190's route change exposed it.
  Fixed on `fix/vs65-203-broadside-row28` (above).
- Known: the three accepted route-divergence cells (P5 L3 ACE, P8 L3 PILOT,
  P8 L4 ACE); VS65-199's four minor graphics notes. Not hardware-smoked.
- Recorded test debt: `level-one-waves:223` only.
**NEXT TASK:** superseded by VS65-203 (above).

### Scuttle gauntlet round 1 (VS65-198) — released in v0.6.0

Branch `fix/vs65-198-scuttle-gauntlet-r1` on VS65-195 (`93e7739`). Inputs:
critic VS65-196 (G1 major, G2 minor), play tester VS65-197 (P5/P6/P8).
[As built](plans/overlays-v2.md#17-gauntlet-round-1-of-the-scuttle-vs65-198--armed-frames-allied-cap).
- **Scuttle warning** (G1): the armed pose flips the body - top-heavy at
  rest, bottom-heavy armed with three prongs (claws and a bright lance) to
  the bottom row; the blink alternates armed and pulse frames (never the rest
  pose); a survived hit while armed shows a hit frame (shoulders flash, lance
  and claws stay) instead of the streak. New kit look fields
  `look.armed.pulse` / `hit`; the Lockbolt is unchanged.
- **Allied broadside cap** (G2): the warning missile wears its side's colour
  (allied cyan, enemy `$1C`); BROADSIDE +1 transport sector (208), cold boot
  1,376 / 1,402 frames.
- **Play**: Scuttle withdrawal every 4th frame, Lockbolt recoil 28; lanes L2
  Lockbolt 108/140, L3 Lockbolt 100/144, L4/L6 Scuttle 92/156. Natural kill
  shares Lockbolt 7/12, Scuttle 8/18.
- **Gauntlet**: P1-P4, P6, P7, P9, P10 pass; open route-divergence cells
  P8 L3 PILOT, P5 L3 ACE, P8 L4 ACE ([balance notes](balance-backlog.md)).
  Runs L3 1,357, L4/L6 1,263 of 1,405 B. Boss curve re-measured,
  `boss-order-scale` passes.
**NEXT TASK:** superseded by VS65-201 (release v0.6.0); the owner accepted
the three cells as route divergence (2026-12-06).

### Scuttle, the L3 reveal (VS65-195) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-195-scuttle` on VS65-194 (`9095284`). Plan: campaign
enemies v2 T5; design: [region enemies v1](plans/region-enemies-v1.md)
"Scuttle". [As built](plans/overlays-v2.md#16-t5-as-built-vs65-195--the-scuttle-the-second-region-type).
- **Type** (`assets/regions/types/scuttle.json`, kit data only): a twin-hulled
  catamaran in the region's hue with bright ports; dips in diagonally from its
  flank, hovers while a bright pod fills its hollow centre (48 / 40 / 32
  frames, sidling into its lane), fires one stock PULSE and backs off
  diagonally to the same edge. HP 2, 20 points, two a wave, one live.
- **Where**: L3 opening swarm (s1 w2), L4 second swarm (s2 w1), L6 after the
  capital (s5 w2), each in place of a stock wave of the same Light class.
  Runs: L3 1,266 / 1,405 B, L4 and L6 1,174 B.
- **White rule**: on a white-highlight level (L4) the generator draws the
  type's highlight pixels in the hostile hue (`look.onWhiteHighlight`).
- **Gauntlet**: 0 misses, worst 32,169; P1-P4, P7 (smallest step 9.36 s),
  P9, P10 pass; P5 (4 cells), P6 and P8 (L3 PILOT) fail from route
  divergence ([balance notes](balance-backlog.md)). Boss curve re-measured:
  only L6's three cells move; `boss-order-scale` passes.
**NEXT TASK:** owner smoke (plain and god ATRs); then T6 (Spire) or the
owner's choice.

### Torpedo colour, frozen warnings, armed Lockbolt hit (VS65-194) — OWNER-SMOKE CANDIDATE

Branch `fix/vs65-194-l6-warning-lance-colour` on VS65-192 (`50327f3`). Input:
the graphics critic VS65-193 (G1, G7 major; G2 minor).
- **VOID LANCE colour** (G7, pink on L8/L10): a beam that ran its course left
  `$4C` on its missile, so after a two-laser spell M1 - and COLPM1, the
  torpedo's and the reticle's register - stayed pink. `b2_free` now gives
  every freed missile the idle cyan back. A charged lance does not launch
  while a laser holds M1 (hollow mark, the charge waits; `lance_c_aim`) and
  launches the frame M1 is free; `laser_admit`'s bias keeps M1 free from
  there to the blast's end.
- **Frozen warnings** (G1, L6): the death flash's frozen frames (and the
  lethal impact's) lift a dark-phase warning `$16` to the pale gold `$1E`;
  beams keep their colour.
- **Lockbolt** (G2, L3): while the armed telegraph shows, a survived hit
  draws its streak for one frame (was three), so the warning stays readable.
- Bytes: `b2_colour` moved into the lance's zero-page reservation
  (`$00C4-$00C5`); slot D 0 B free (was 2), slot E 0 B, lance run 766/768 B.
  Per-frame boss code keeps its cycles: L3 ROOKIE's +8 s step flips on a
  few cycles (the band's drift step). [Memory map](memory-map.md).
**NEXT TASK:** owner smoke (plain and god ATRs); then Scuttle (owner,
2026-12-06).

### Friend/foe final fixes and the last P5 cells (VS65-192) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-192-friend-foe-final` on VS65-190 (`05a016e`: cyan player
fire, boss beam kept through the death flash). Inputs: the graphics critic
VS65-191 (G1-G5) and VS65-190's four P5 cells.
- **Debris** (critic G1, the "blue fighter" on L3): the debris bank drew steel
  `COLPF1`; it is the region's hostile `COLPF3` with highlight edges now (inverse
  codes, `assets/graphics/entity-effects.json`, `render_interactive_entity_overlays`).
- **Capital hulls**: the enemy engine strip drew steel (G2) - hostile and
  highlight now; the allied edge and turret trim drew `COLPF0`, the level
  highlight that is the hostile trim on L2/L3/L5/L6/L8/L11 (G3) - friendly cyan
  `COLPF2` now (the summary screen keeps them white).
- **Lockbolt** (G4): rests as a crossbow with a full-width bar; arms into the
  open fork as before.
- **Laser warning** (G5): holds its bright amber `$1A` while the damage flash
  runs (`lance_warn_dim`, in the lance run: slots D and E are full; +7 cycles
  on a dark-phase frame, every lance stress state stays under 8,500).
- **VOID LANCE**: torpedo, exhaust and explosion are P1 only (was P2 for the
  exhaust and the explosion); `laser_admit` allows one laser while they are on
  screen (an operand the lance patches), so no beam's colour reaches them. A
  beam already burning on M1 at the launch still colours the torpedo until it
  ends.
- **Boss data** (P5): L7 EASY reload 250, L7 MEDIUM warning 85 / reload 360,
  L9 EASY reload 330, L12 HARD beam damage 5; curve re-measured, every
  `boss-order-scale` clause passes. [Balance notes](balance-backlog.md).
**NEXT TASK:** superseded by VS65-194 (critic VS65-193's fixes on top).

### Enemies integration r2 (VS65-187) — OWNER-SMOKE CANDIDATE

Branch `integ/vs65-enemies-r2`: VS65-185 (`21ee387`) with VS65-186
(`4aaa655`) merged; the only conflict was `docs/boss-curve.json`, re-measured.
- **Boss data** (L9-L12 bossDef only): L9 MEDIUM hpScale 1 -> 1.25; L11 EASY
  laserReload 300 -> 400; L11 MEDIUM hpScale 1.25 -> 1 and laserReload
  225 -> 180; L12 HARD hpScale 1.25 -> 1.5.
- **Curve** (216 replays): L9 M 94.2 -> 104.3 s, L11 E 114.7 -> 104.7 s,
  L11 M 142.6 -> 127.7 s (boss fire 6.9 -> 10.1/min, above L10's 7.2),
  L12 H 164.8 -> 191.6 s (above L11 168.3 and L8 165.4; band top 192.9).
  `boss-order-scale` passes every clause; every other cell is unchanged.
- **Gauntlet** (36 natural + 36 aggressive): 0 misses, worst 32,253; P7
  (+8 s) and P8 pass; L7 keeps VS65-186's result. P4 fails on L12 ACE only
  (deaths 12 -> 14: the longer tier-3 HARD Bastion on the natural bot); P5
  fails on the tuned cells (L11 PILOT, L12 ACE) and VS65-186's L7 ROOKIE.
**NEXT TASK:** owner smoke (plain and god ATRs), owner decision on the L12
ACE deaths (P4).

### Friend/foe colours, Lockbolt off L1 (VS65-185) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-185-readability-colours` on VS65-184 (`cb01c51`). Inputs:
the owner's smoke of 2026-12-04 09:38 (the friend/foe rule, the Bomber's
green), the owner's decisions of 06:55 (no Lockbolt on L1) and the round 3
graphics critic (VS65-182). [Decision](decisions/2026-12-04-friend-foe-colours.md),
[plan and measures](plans/friend-foe-colours.md).
- **Why L1's enemies were blue**: VS65-178's Lockbolt Split recipe drew its
  body in `COLPF1`, the allied steel `$86`, the colour the allied capital and,
  since VS65-178, the stars wear; the stock X-fighter's arms, the level looks'
  `S` pixels and every hostile shot's tail were the same register.
- **Rule**: no enemy sprite draws `COLPF1` (the compiler draws an enemy look's
  `S` and a hostile shot's `%10` in `COLPF3`); hostile shots are a region-hue
  body with a one-row highlight tip; region hues rose `$3A`, violet `$6A`,
  magenta `$4A` (was teal), rust `$2A` (was olive) from campaign.json; L5/L8/L11
  highlights out of the ally's hues. Largest enemy blue share 50-100 % -> 1 %
  (two enemy-capital seam pixels). `tests/friend-foe-colours.test.mjs`.
- **Bomber**: per-region ramp in level look bytes 2-7 - purple `$58`, dark
  magenta `$46`, dark violet `$66`, magenta `$48`; HP 2 darker, critical `$28`.
  Window look segment size unchanged.
- **Lockbolt**: off L1 (L1 run empty, L1 curve 52.5 / 61.2 / 70.7 s);
  region-hue body, bright X when armed; its hit flash shows again.
- **Boss lasers**: warning `$16`/`$1A`, beam `$4C` (brightest); the Citadel's
  gravity guide a dim dotted violet line (was white, brighter than the beam).
  Death flash: one dark ember fade (was a 4-colour strobe).
- **Gameplay**: 33 of 36 natural routes and 33 of 36 curve cells identical
  frame for frame; only L1 moves (no Lockbolt). Worst frame 32,253 (natural),
  0 misses. `boss-order-scale` still fails its inherited L9/L11/L12 bands (L1
  holds); P5 fails on L1 ROOKIE only (beam hits 1 -> 2, the pre-Lockbolt value).
**NEXT TASK:** owner smoke (L1 colours, the Bombers, the Citadel guide, the
allied shells now mint), then the boss re-tune of L9/L11/L12.

### Aggressive-bot frame overruns (VS65-184) — OWNER-SMOKE CANDIDATE

Branch `fix/vs65-184-aggressive-frame-overrun` on VS65-181 (`de4858f`). Input:
the VS65-183 play tester's aggressive bot over the PAL hard gate on capital
frames ([diagnostics](diagnostics/vs65-184-aggressive-frames.md)).
- **Cause**: the L2 island contact looked the hull row and its interval up on
  each of the ship's 15 scanlines (12.5-13.9k wall cycles with the ship held
  over an island; a ring-rotate frame on top reached 33,550). Pre-existing:
  the released v0.5.1 overruns on the same L8 frames, first exposed by
  VS65-134 (capital contact damage 1/2/2: the ship survives over the
  islands); VS65-166 to VS65-181 only add L2-D2.
- **Fix** (`src/hybrid/l2.s`): one lookup per character row, reused for its
  scanlines; byte-neutral inside L2's pins (2 B left free before
  `l2_dock_boundary`), 0 gameplay change (400,000-case linked A/B, 692,064
  oracle cases, the 36 aggressive routes frame-for-frame identical).
  Aggressive set worst 33,550 -> 32,071; worst `l2_contact` 14,085 -> 9,151
  CPU cycles.
- **Gate**: the gauntlet flies the 36 aggressive cells
  (`boss-aim-careless-aggressive`) in every metrics run and P1 times them.
**NEXT TASK:** owner smoke (capital sectors), then the VS65-181 owner
decisions (boss curve, L7 drought).

### Gauntlet round 2 fixes (VS65-181) — OWNER-SMOKE CANDIDATE, owner decision pending

Branch `feat/vs65-181-gauntlet-r2-fixes` on VS65-178 (`0a4ceee`). Inputs: the
round 2 critic (VS65-179, FAIL) and play tester (VS65-180, FAIL); owner
defaults of 2026-12-04 ([decisions](decisions/2026-12-04-gauntlet-round-2-defaults.md)).
- **Lockbolt warning** (G1): the armed look is the whole cell and another
  silhouette - wingtips flare, a full-height red barrel stripe, a bright shroud
  and muzzle prongs (the Y becomes an X) - blinking 4/4 against the resting
  look. The kit writes 8 rows (L1-L3 runs 1,156 of 1,405 B; tick warn 712 /
  fire 794 cycles, was 631 / 703).
- **Live boss beam** (G2): `$4A` (was `$46`), 4.2:1 over the damage flash
  (was 1.9:1); `$46` stays the idle missile and reticle colour. 0 B.
- **Post-capital rams** (F1/F3): the 7-tenth hits after the capital respawn
  were the swarm's first wave falling through the centre lane: L9/L10 openers
  enter at 100, L11's scatter has 5 members; L9's rearguard has no debris (its
  ACE death was a rock). L10/L11 ACE reach the boss at 8 / 10 (were 1 / 2).
- **Gauntlet** (owner defaults 1-2): P2's kill share counts from L2; P5 lets
  beam hits fall. L1's Lockbolt: HP 3, recoil 12, lanes 80/168 (a binding
  `tune`).
- **Not fixed**: L7's drought (F2; no rearguard met the +8 s steps and the
  Spine curve together) and the boss curve (`boss-order-scale` fails as on
  VS65-178: every Lockbolt on L1 moves the tier-1 band, and the curve committed
  since VS65-167 never covered it - its hash now does). P4 L7 PILOT, P5 7 cells,
  P8 L7 ROOKIE/ACE. Repair-bay cue skipped (dock overlay 469/471 B).
**NEXT TASK:** owner decision on the boss curve (boss re-tune vs no Lockbolt
on L1) and L7's drought, then gauntlet round 3 / owner smoke.

### Gauntlet round 1 fixes (VS65-178) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-178-gauntlet-r1-fixes` on VS65-174 (`6fc89dc`). Inputs: the
round 1 critic (VS65-175, FAIL) and play tester (VS65-176, FAIL).
- **Lockbolt look**: VS65-177's Split recipe (COLPF0 wingtips and core, COLPF1
  body, no COLPF3 at rest) and a two-row barrel; the telegraph is a two-pixel
  COLPF3 stripe through core, body and barrel (rows 3-7), blinking 4/4, steady
  for the last 8. The kit writes five telegraph rows (was three): +24 B ASM,
  +8 B data a type, in the run only; L1-L3 runs 1,108 of 1,405 B.
- **Stars**: the steel pixel (COLPF1) in every space sector of every level, so
  no hostile shot's bright head shares their colour. L3's laser look draws the
  stock LASER's pixel (inside the Lockbolt's barrel; hit box unchanged).
- **Lockbolt play** (P2): HP 2, recoil 20, lanes L1 112/136, L2 104/144: 7 of
  18 natural encounters killed (was 1), damage 0.
- **Levels** (P8/P4/P5/P7): L9-L11 get a Raider-pair rearguard before the
  asteroid run (the capsule supply after the capital), L9's long battery ends
  in Raiders and has no debris, asteroid runs L9 320, L10 752, L11 520, L12 560
  rows; every level keeps +8 s on every difficulty.
- **Gauntlet capture**: a Heavy context frame needs a drawn Heavy (the round 1
  "missing Heavy" frames were a formation's first and last frames; the "noisy
  L1 Heavy" was a debris rock); eight boss poses per flown route, all twelve
  bosses.
- Open (docs/balance-backlog.md): L7 ROOKIE/ACE droughts, L7 PILOT and L9 ACE
  deaths, L11 ACE boss-entry hull 2/10, beam counts on L10/L11.
**NEXT TASK:** superseded by VS65-181 (above).

### Campaign enemies v2 T2: one region run per level (VS65-174) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-174-per-level-runs` on `integ/vs65-enemies-r1` (`62be9a9`:
VS65-169's kit, VS65-170's length pass A, VS65-172's gauntlet). Owner
decision of 2026-12-03: per-level runs with the phase kit. As built:
[overlays v2 §15](plans/overlays-v2.md#15-t2-as-built-vs65-174--one-region-run-per-level).
- **Twelve 11-sector runs, one per level**: L1-L4 at 752-795 (the old
  per-region slots), L5-L12 at 836-923, after the menu code's reservation.
  Header format 3 names the level. Each region's loader (art-run tail, 134 of
  152 B) picks its level's run by the level image's id from a three-row table
  (first sector, fold) and checks the header's level. Nothing resident; boot
  97 + 110 = 207 sectors; +88 disk sectors (free tail 924-1040).
- **Content**: a type library (`assets/regions/types/`) and one bindings list
  (`assets/regions/bindings.json`); a level's run carries the types its
  bindings name. L1-L3: the Lockbolt, one binding each, 1,076 of 1,405 B
  (329 free); L4-L12: empty runs. The kit's binding has no level byte now.
- **Gameplay identical**: 27/27 Lockbolt waves RAM-identical every frame
  against the base's region 1 run on the 6502; 36/36 campaign-win routes with
  frame counts and peaks identical to the base (worst 32,325, 0 misses); the
  nine L1-L3 routes game-state-identical every frame. Spread 31,549,
  capital-960 31,873. Cold boot 1,372 / 1,363, START GAME 1,838 / 1,829 (=
  base); every level's START GAME load time unchanged.
**NEXT TASK:** owner smoke (L1-L3 should play exactly as before; L4-L12 as
v0.5.1); then the type tasks (T5 Scuttle on) or T4 (hit hook), by owner
decision.

### Campaign enemies v2 T1: the region phase kit (VS65-169) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-169-region-phase-kit` on the VS65-167 P3 candidate
(`7a09c6b`). Owner decisions of 2026-12-03: a data-driven phase kit, per-level
runs later (T2). As built:
[overlays v2 §14](plans/overlays-v2.md#14-t1-as-built-vs65-169--the-region-phase-kit-the-lockbolt-as-data);
the plan is `docs/plans/campaign-enemies-v2.md` on
`docs/vs65-168-campaign-enemy-progression`.
- **One C interpreter for every region Light** (`src/c/region-kit.c`, ASM
  half `src/hybrid/region-kit.s`: veneer, generic telegraph); each type is
  data from `assets/regions/region-N.json` (`scripts/region-content.mjs`): a
  7-B record, 5 B a phase, 15 B of telegraph, a 16-B look, 5 B a binding. The
  build simulates every type (one live at a time, columns on the playfield).
  Optional verbs (player-column target, bottom exit) are compiled only into a
  run that uses them; a test-only probe run uses every verb.
- **The Lockbolt is a six-phase script with identical gameplay**: lockstep
  against VS65-167's run on the 6502, 27/27 waves RAM-identical every frame
  (token free, starved, late); VS65-167's nine Lockbolt tests pass;
  36/36 campaign-win routes reach their summaries with frame counts and
  peaks identical to VS65-167 (worst 32,253, 0 misses); the nine L1-L3 routes
  are game-state-identical every frame (420 trace columns); L4-L12 = v0.5.1.
- **Bytes**: region 1's run 1,098 of 1,405 B (307 free; VS65-167 862); a
  further six-phase type 68 B + 5 per binding. Nothing resident; boot 97 + 110
  = 207 sectors; cold boot 1,372 / 1,363 and START GAME 1,838 / 1,829 frames,
  identical to VS65-167.
- **Cycles**: kit tick (harness, worst per phase) enter 709, warn 631, fire
  703, exit 475 (VS65-167 415 / 508 / 573 / 410); on the routes it costs
  30-114 cycles of fence margin on Lockbolt frames (worst live margin 6,378),
  none elsewhere. Spread 31,549, capital-960 31,873 (= VS65-167).
**NEXT TASK:** superseded by VS65-174 (above): T2 per-level runs on the
integration branch with T3 (length pass A).

### Overlays v2 P3: Lockbolt, region 1's first region enemy (VS65-167) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-167-lockbolt-p3` on the VS65-166 P2 candidate (`9afa51c`).
Owner decision of 2026-12-03 14:39: Lockbolt as recommended. As built:
[overlays v2 §13](plans/overlays-v2.md#13-p3-as-built-vs65-167--lockbolt-region-1s-first-region-enemy);
player-facing: [enemies](enemies.md#lockbolt).
- **Region 1's run only** (L1-L3): C behaviour (`src/c/region-lockbolt.c`,
  now `src/c/region-kit.c` data since VS65-169,
  compiled into the run, no software stack), ASM telegraph write, asset
  `assets/regions/region-1.json`. Runs 2-4 stay empty. Run 1 uses 862 of
  1,405 B (543 free). Nothing resident; boot 97 + 110 = 207 sectors.
- **One replaced swarm wave per level**, bound at build time, level images
  unchanged: L1 sector 4 (the crossing Wingmen, after the capital), L2
  sector 2 (the hunter Interceptors of the first swarm), L3 sector 4 (the
  needle Interceptors, after the capital). Two Lockbolts a wave, left then
  right flank, one live at a time. With the run absent the stock wave flies.
- Brakes onto an authored lane, a thin white needle in the bolt's column
  blinks for 48 / 40 / 32 frames (steady for the last 8), one LASER bolt,
  recoil, climbs out. HP 3, 20 points, Light contact and shot damage.
- **Gates**: 36/36 campaign-win routes reach their summaries, 0 misses;
  L4-L12 frame- and peak-identical to v0.5.1; L1-L3 frames change (listed in
  the task report); worst 32,253 (L3 PILOT; v0.5.1 32,241); worst frame with
  a Lockbolt live 29,617. Spread 31,549, capital-960 31,873. Boss curve L1-L3
  re-measured, identical to `docs/boss-curve.json`. Cold boot 1,372 / 1,363,
  START GAME to gameplay 1,838 / 1,829 (= v0.5.1).
**NEXT TASK:** superseded by VS65-169 (above), which flies this Lockbolt
from kit data with identical gameplay.

### Overlays v2 P2: shared resident core for region enemies (VS65-166) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-166-region-enemy-core-p2` on `release/v0.5.1` (`b3036a5`),
with the VS65-165 proposals merged. Owner decision of 2026-12-03 14:39: P2
core, then P3 Lockbolt (region 1); no hit-disposition hooks. As built:
[overlays v2 §12](plans/overlays-v2.md#12-p2-as-built-vs65-166--the-shared-resident-core-for-region-enemies).
- **Resident core 143 B** in three C1 holes: state + undo-list replay in
  STARFIELD (63 B), the wave-arm, look, tick and score hooks and
  `region_disarm` in PICKUP_CODE's two holes (80 B). Four hook sites (9 bytes)
  are patched only by a run's `FN_INSTALL` and restored at the boss entry,
  every frontend entry and every START GAME.
- **Region run format 2** (look count, hooks byte, looks at `$0C08`,
  `FN_INSTALL/WAVE_ARM/TICK/LOOK`). The four shipped runs are empty: never
  executed, nothing patched, **1,387 B per region** free. A test-only probe run
  (`build/region-run-probe.bin`, not on the disk) flies region Lights on stock
  waves in `tests/region-hooks.test.mjs`.
- **Plays as v0.5.1**: 97 + 110 = 207 sectors (initial content 12,354 ->
  12,385 B); DMA-off timing table identical; 36/36 campaign-win routes and all
  63 release-trace sessions frame- and peak-identical (worst 32,241; trace max
  32,133; Spread 31,549; capital-960 31,876); L10 stress 8,067 / 7,310; cold
  boot 1,372 / 1,363. Strict release build `final-bound` with the candidate's
  bound trace (task evidence); the committed `docs/runtime-wall-trace.json`
  stays v0.5.1's, because binding it without `docs/media` (not committed in
  a feature task) breaks the showcase binding tests - the release pass rebinds
  both.
- Installed-hook costs for P3 (harness, MEASURED): +13 cycles per free stock
  Light tick, +60 per unclaimed Light wave arm, +16 per payload-look install,
  +8 per stock Light kill; a region slot's dispatch 98 cycles around its
  handler.
**NEXT TASK:** owner smoke (should play exactly as v0.5.1), then P3 Lockbolt
(region 1, Breaker) on these hooks.

### Release v0.5.1 (VS65-163) — published pre-release, not hardware-smoked

`main` = `release/v0.5.1`: the VS65-162 candidate `2723465` (VS65-160 then
VS65-161 merged on v0.5.0) plus version 0.5.1, release notes
[EN](releases/v0.5.1.md) / [PL](releases/v0.5.1.pl.md), README and guide
release links. Tag `v0.5.1`, GitHub pre-release with `void-strike-65.atr`
(SHA-256 `5605850007add683c00a50b407f6034ed12b452109fb5a21270078f1aba1c6ea`,
byte-identical to the VS65-162 candidate) and `void-strike-65-0.5.1.zip`.
Setech Arcade is pinned to v0.5.1, skipping v0.5.0
([decisions 2026-12-03](decisions/2026-12-03-release-v0.5.1.md)).
- **Strict release build passes** (`final-bound`); 97 + 110 = 207 sectors;
  cold boot 1,372 / 1,363 host frames (BASIC off/on, ceiling 1,402).
- Published **without a hardware smoke** (owner decision 1). Unverified on
  hardware: the VS65-160 fixes, the gold dash beside an emitter, the grey
  square on the hull beam. Known: the reticle can flicker with two lasers at
  once (L10).
- Recorded test debt: `level-one-waves:223` only.
**NEXT TASK:** owner hardware smoke of v0.5.1 (owner to schedule).

### v0.5.1 boss visual artifacts (VS65-160) — released in v0.5.1

Branch `fix/vs65-160-boss-visual-artifacts` on `v0.5.0` (`f3f6909`). The
owner's hardware smoke of 2026-12-01; every artifact reproduced in the
instrumented Atari800 first, the details in
[boss-lasers §19](plans/boss-lasers.md#19-vs65-160-the-owners-hardware-smoke-of-v050-2026-12-01):
- The warning is 1 colour clock, then 2 for its last two thirds; only the beam
  is 4 clocks, violet `$46` from its first frame (the last third was the
  beam's width in white / gold).
- Missile slot 1 is M2: a lone laser no longer colours the VOID LANCE's
  reticle (P1 / COLPM1); a cut-short warning gives its missile `$46` back.
  Residual by hardware: two lasers at once (one of them on M1).
- The divider row's near-star glyph is blank over the hull (a frozen star
  point showed as a dot over the top beam).
- Shot cells toggled by the b3 hit flash are restored (a grey 1-clock bar
  stayed under the hull).
- Not changed: the emitter's heat glyphs (E2) and the ship's green while a
  lance is ready (journal §BI 3).

No data change. Slot D 1,792/1,792 B, slot E 576/576 B (+1), boot
97 + 110 = 207 sectors. 36/36 campaign-win routes frame- and
peak-identical to v0.5.0, 0 misses, worst 32,241 (L3 PILOT); Spread 31,549,
capital-960 31,876; L10 Citadel stress warn 8,067 / beam 7,310 <= 8,500
(v0.5.0 8,071 / 7,306). Candidate ATRs, frame strips and the full-suite
A/B/C are in the task report `~/Projects/cache/vs65/VS65-160.md`.

### Release v0.5.0 (VS65-159) — published pre-release

`main` = `release/v0.5.0`: the VS65-158 C1 candidate `7f3cde0` merged with
`--no-ff` (no conflicts; game tree identical), version 0.5.0, release notes
[EN](releases/v0.5.0.md) / [PL](releases/v0.5.0.pl.md), README release links.
Tag `v0.5.0`, GitHub pre-release with `void-strike-65.atr` (SHA-256
`a7afac1431f615c128b1736ac29995ba20673e44f213e6cab51f3ad4049a4a06`,
byte-identical to the smoked candidate) and `void-strike-65-0.5.0.zip`;
Setech Arcade pinned to v0.5.0 (superseded by v0.5.1).
- **Normal build, not strict release** (owner decision 3 of
  [2026-12-01](decisions/2026-12-01-release-v0.5.0.md)): computed gates pass
  (97 + 110 = 207 sectors); runtime evidence pending. The release trace is
  not adapted to the campaign (6 clause failures, abort at session ~40).
- Debt then: cold boot 1,418 / 1,409 host frames (ceiling 1,402) and the
  unadapted release trace; both cleared by VS65-161 and shipped in v0.5.1.

### Overlays v2 C1: executable menu/frontend run (VS65-158) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-158-menu-overlay-c1`, based on VS65-157 `a4b0536`.
Owner instruction of 2026-11-30 15:59: do C1 now. See
[overlays-v2 §11](plans/overlays-v2.md#11-c1-as-built-vs65-158--menufrontend-code).
- Entry 10 reads a checked **23-sector** menu image (796–818) at cold menu,
  GAME OVER and every menu return, including all attract exits. Menu-only
  execution is at `$1180-$1751`; the data/attract prefix stays at `$0C00`.
  Pause, pre-read GAME OVER handling and the error screen remain resident.
- **1,454 B** become reusable zero reservations: CODE 540, RODATA 14,
  STARFIELD 337, ENTITY_CODE 312, BROADSIDE 166, pickup 85. They are holes,
  not segment-tail growth, and no new feature uses them. All gameplay
  addresses, slot D, twelve level images and the P1 mechanism are unchanged.
- Boot **97 + 110 = 207 sectors** (was 212). Initial content **12,354 B**
  (−559), dynamic envelope **62 B** (was 15); **574 B** headroom against the
  previous 101-sector allocation. Normal build and computed gates pass;
  runtime release evidence remains pending.
- **0 added gameplay cycles**; all 36 campaign-win routes have identical
  frame counts/peaks, 0 misses, worst **32,241**. Spread **31,549** and
  capital-960 **31,876** equal P1. Menu return: **88 PAL frames / 1.76 s**.
- Direct-SIO cold boot reaches the interactive menu at **1,418/1,409** host
  frames (BASIC off/on), +21 against freshly measured P1. The separate
  milestone 1,402-frame gate therefore needs **16 frames recovered** before
  release; it is not waived. Earlier `menu=1354` measurements marked the
  entry before the read, not first interactive input. See §11 for bounded
  transport recovery ingredients; no extra transport work is included.
- The full final-HEAD test log, A/B/C comparison and smoke ATR hashes belong
  to the canonical task report `~/Projects/cache/vs65/VS65-158.md`.
**NEXT TASK:** owner smoke of both C1 ATRs: all menu screens and option
values, Top Scores initials/ranking and the existing record save, GAME OVER
→ menu → new game twice, attract return and EXIT; measure menu return on
CA drive/SIO2SD. No owner acceptance, merge, tag or push is implied.

### Overlays v2 P1: the empty per-region behaviour run (VS65-157) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-157-region-run-p1` over `play/vs65-154-boss-fairness-data`
(`ddaa99c`) with the VS65-153 design merged. Owner decisions of 2026-11-30
([decisions/2026-11-30-overlays-v2.md](decisions/2026-11-30-overlays-v2.md)):
`$0C00-$117F` is the level phase's too, one run per region, the load cost
accepted, C1 next (VS65-158). Mechanism only, no gameplay content
([overlays-v2 §10](plans/overlays-v2.md#10-p1-as-built-vs65-157)):
- Four checked 11-sector runs (sectors 752-795), one per region, read whole
  into `$0C00-$117F` at every START GAME between L2 and L2_INIT, behind the
  summary; header `"RG"`, format, region, arm byte `$0C04`; entry `JMP` at
  `$117D`. **1,390 B per region** free for content (the window is 1,408 B,
  not the design's 2,048).
- The loader (76 B) rides in each region's checked summary art run tail
  (`$7AF8`); the guarded veneer `region_run_call` (17 B) is the low Director
  record's last segment (`$8C64`). It enters the run only with L2 valid and
  the arm byte set; `L2_DISARM` (boss, level end, GAME OVER/menu/quit,
  attract exit) disarms it with L2.
- A damaged or foreign run: the reader's failure screen (WRONG DISK), L2
  invalid, FIRE back to an intact menu. An absent run: the game as before.
- The level directory is untouched: the design's ids 13-16 cost the reader's
  record a boot sector (MEASURED +9 packed B against 3 B of slack).

Sizes: 101 + 111 = 212 sectors (unchanged); initial block 12,913 B
(envelope 15, unchanged); low-C/GLUE record 447 -> 464 of 491 packed B
(4 sectors); `DIRECTOR_C_LOW_RAM` free 25 -> 8 B (debug routes 2 B), the
whole 245-B area now published; reader, level images, slot D, L2 and
content byte-identical. The disk identity's layout id changes (the new
reservation). START GAME: +11 sectors, MEASURED +42 frames (0.84 s PAL,
SIO patch off); the summary's FIRE-ready moves +41 frames. 0 added cycles
per gameplay frame (runtime timing table identical). 36/36 campaign-win
routes frame- and peak-identical to the base, 0 misses, worst 32,241;
Spread 31,549, capital-960 31,876, L10 boss stress 8,071/8,305 = base.
**NEXT TASK:** owner smoke of the VS65-157 plain and god ATRs (START GAME
on several levels, the load timed on the CA drive and SIO2SD, menu after
GAME OVER and EXIT); then C1 (VS65-158) under overlays-v2 §10.4.

### Boss fairness and pacing data (VS65-154) — OWNER-SMOKE CANDIDATE

Branch `play/vs65-154-boss-fairness-data` over `play/vs65-151-boss-curve-retune-2`
(`76f1019`). Data only, one commit per review item, 0 B code or data
growth (31 ATR bytes vs the base: 12 in-place level-data bytes plus
checksum/guard bytes):
- **L3 ACE Siege Spine** (round-3 rank 1): `bossDef.laserReload.hard`
  60 → 75. The controlled cell moves 87.7 → 89.1 s (target 91.0, −2.1 %,
  in band since VS65-151) and the natural fight loses both full-hull beam
  kills (2 lethal beams → 1, from hull 8 not 10; deaths 6 → 5). The other
  end of the suggested range, 90, brings both kills back — measured and
  rejected.
- **L7 ROOKIE Siege Spine** (rank 4): `bossDef.laserWarning.easy`
  40 → 56 (ordering ROOKIE 56 ≥ PILOT 32 ≥ ACE 25 holds). The natural
  fight drops 99.8 → 90.3 §AH (+11.4 % → +0.8 % of the 89.6 target) with
  one death fewer; the controlled cell stays in band at 95.1 s (+6.1 %,
  ceiling 98.6). Reload 225 and warning 64 both push the cell out of band
  (103.8 / 104.3 s) — measured and rejected.
- **L9 repeated 720-row elite** (rank 3): the second elite section's wave
  3/4 swap (existing records verbatim, order only). No new blank stretch
  (longest quiet 257/142/180 unchanged); PILOT/ACE replays byte-identical;
  the ROOKIE flight shifts (Heavy admissions 12 → 14, weapon drought
  4,409 → 4,549 f, reported). **L11 unchanged**: the pacing-best
  second-section Bomber swap (blanks 254/158/25 → 155/101/25, drought
  5,222 → 2,552 f) misses one frame on ACE (capital-handoff load, margin
  361 < 500) and every other compliant variation lengthens blank
  stretches — five variants measured, none passes every gate.

The fresh 216-replay curve rewrote `docs/boss-curve.json`: exactly two
cells moved (L3 H 87.7 → 89.1, L7 E 94.4 → 95.1), all 36 in band (max
L11 M +9.9 %), ordering and danger assertions hold; `boss-order-scale`
8/8, `boss-laser-damage` 5/5. Sizes and PAL equal the base: 101 + 111 =
212 sectors, initial block 12,913 B (envelope 15), slot D 1,792/1,792,
level images 2,048 B each. 36/36 campaign-win routes reach summaries
with 0 misses; worst frame 32,241 (L3 PILOT) = base, no route's peak
worsened; only L3 ACE (5,847 → 5,817 f), L7 ROOKIE (9,504 → 9,275 f)
and L9 ROOKIE (9,824 → 9,884 f) moved. Spread NORMAL 31,549,
capital-960 31,876, Citadel L2 31,299, L10 30,387 fly untouched level
data (L1/L2/L5/L8/L10) — identical by construction; L10 boss stress
warn 8,071 / beam 7,306 ≤ 8,500 = base. The full suite keeps only the
recorded `level-one-waves:223` failure.
**NEXT TASK:** owner smoke of the VS65-154 plain and god ATRs — L3 ACE
(beam cadence now reload 75 + warning 25 + beam 50 ≈ 3.0 s per emitter),
L7 ROOKIE (1.12 s warnings) and L9's second elite (new wave order).

### Boss curve band restore (VS65-151) — OWNER-SMOKE CANDIDATE

Branch `play/vs65-151-boss-curve-retune-2` over `feat/vs65-150-laser-fix-identity`
(`d38af58`). Data only, no code: L3 Siege Spine ACE `bossDef.laserReload.hard`
150 → 60 frames and L7 Siege Spine PILOT `bossDef.laserReload.medium`
150 → 300 (3 in-place image bytes; warnings, damage, HP, Shield, contact
damage and the once-per-firing rule untouched). The fresh 216-replay curve
puts all 36 cells back inside ±10 %: L3 ACE 80.8 → 87.7 s (target 91.0,
−3.6 %) and L7 PILOT 123.3 → 109.9 s (target 112.0, −1.9 %); the retune also
restores the tier-2 PILOT rise against L8 (123.0 s), which the drifted 123.3 s
had broken. `docs/boss-curve.json` is rewritten from the new measurement;
`boss-order-scale` passes 8/8 and `boss-laser-damage` 5/5.

Sizes and PAL peaks equal the base: 101 + 111 = 212 sectors, initial block
12,913 B (envelope 15), slot D 1,792/1,792 B; worst campaign-win frame 32,241
(L3 PILOT), Spread 31,549, capital-960 31,876, Citadel L2 31,299, L10 30,387,
L10 boss stress 8,071/8,305. 36/36 campaign-win routes reach their summaries
with 0 misses; only L3 ACE (5,871 → 5,847 f) and L7 PILOT (9,291 → 9,071 f)
moved. The full fifteen-route frame-peak matrix stops at `campaign-1-flight`
(1 frame 31,632 > the 31,500 target, max well under the 32,568 hard gate) —
identical on the base, pre-existing and report-only (§BM). The full suite
keeps only the recorded `level-one-waves:223` failure.
**NEXT TASK:** owner smoke of the VS65-151 plain and god ATRs.

### Boss laser fix, star speed, thrust flame (VS65-150) — OWNER-SMOKE CANDIDATE

Branch `feat/vs65-150-laser-fix-identity` over `gfx/vs65-148-round-8-fixes`
(`866a2a2`). Each change is its own commit:
- Boss beams: a beam's one hit per firing now waits out the player's
  25-frame post-hit cooldown. Before, the hit was spent on a call the
  cooldown refused, so a pulse hit just before the beam left the whole beam
  harmless (owner smoke 2026-11-29; MEASURED 8 of 229 crossing beams on the
  12 boss routes, and 5 of the 36 campaign-win boss fights). Damage values,
  the Shield and the warning are unchanged. Slot D 1,792/1,792 B.
  `tests/boss-laser-damage.test.mjs` covers every level, laser and difficulty.
- `laser-hold-0/1/2` debug-route sessions with `DFTRACE_LASER_HOLD_ANY`
  (diagnostic; rerun `--prepare` once).
- Near stars: 1 / 2 / 3 scanlines a frame on the first / second / third
  level of each trio (VS65-149 prototype B).
- Thrust flame: P0 row 15 shows a narrow idle flicker, a wider flame on UP
  and none on DOWN (VS65-149 prototype C). The START flash and the thick `/`
  stay.

Sizes: 101 + 111 = 212 sectors, initial block 12,913 B (envelope 15), hole
B 103/104, ENTITY_CODE tail 2 B, HYBRID_C_EXT tail 18 B, dock 469/471 B.
PAL: worst 32,241 (L3 PILOT), L7 swarm 32,169, Spread 31,549, capital-960
31,876, Citadel L2 31,299, L10 30,387, boss stress 8,071/8,305. 36/36
campaign-win routes reach their summaries with 0 misses. Re-measured boss
curve: L3 ACE 80.8 s and L7 PILOT 123.3 s are just outside ±10 %; neither
replay has a firing the fix changed (Part 2 frame timing moves those bot
replays). `docs/boss-curve.json` is not rewritten (no retune here).
**NEXT TASK:** owner smoke of the VS65-150 plain and god ATRs.

### Round-8 graphics fixes (VS65-148) — OWNER-SMOKE CANDIDATE

Branch `gfx/vs65-148-round-8-fixes` over `gfx/vs65-145-round-7-fixes`
(`10146f7`). Each change is its own commit:
- The Shield still pulses the ship white / blue in 8+8-frame halves, but the
  blue half is light blue `$8C` (9.3:1 on black). It was steel `$84` (1.8:1).
- Repair-bay mouth: the hull rows just above and below the bay are now lit.
  Their plain allied surface cells take the service-stripe glyph that the
  back wall uses, so the wall and both lips form one lit frame on L1, L2,
  L5, L8 and L11. Turret, space and effect cells are left as drawn. The
  collision boundary, the shot-solid range and the cut columns are
  unchanged. Repair dock 438 → 469 of its 471-B budget, still 4 sectors.

Not taken:
- Summary `%`: the glyph already has both 2x2 pips. The frame decodes
  exactly to `$C1,$C2,$04,$08,$10,$23,$43`.
- TOP SCORES "FIRE: BACK": costs +1 B in the menu record, which is pinned
  at 1,304 B (the build fails).

Sizes: 101 + 111 = 212 sectors, initial block 12,907 B (envelope 21),
packed resident suffix 6,275 B, every slot and level image unchanged. Every
PAL peak and all 36 campaign-win routes are identical to VS65-145 (worst
32,222, L3 ACE).
**NEXT TASK:** owner smoke of the VS65-148 plain and god ATRs.

### Round-7 graphics fixes (VS65-145) — OWNER-SMOKE CANDIDATE

Branch `gfx/vs65-145-round-7-fixes` over `play/vs65-143-playability-data`
(`44f431b`). Each change is its own commit:
- LIFE capsule is magenta `$4C`. It was mint `$AC`, which matches the player's shots.
- Sector panels: L7-9 now mint vs violet, L10-12 mint vs gold. This is a change to the summary-art palette.
- TOP SCORES has a blank cell after the rank.
- The HUD lives label is a small-ship glyph in HUD code 9 instead of `L`.
- The GAME OVER rules now span both side ticks.
- The repair bay's back wall uses the amber allied service-stripe glyph.
- The laser warning flickers white/gold and is never the beam's `$46`.

Not taken:
- Loading-bar notch: it is the deliberate per-sector walking notch.
- BEST/ENGAGING recentring: +2 B in the full summary module; 21 cells is an odd width.
- EXIT colour state: an ANTIC 2 screen, about 12 B in `CODE`.
- Boss-phase shot pattern: those shots use each level's ordinary PULSE look.

Sizes: 101 + 111 = 212 sectors, initial block 12,907 B (envelope 21), every
slot unchanged. The packed resident suffix is +8 B (6,267 → 6,275, the ship
glyph). Every PAL peak and all 36 campaign-win routes are identical to
VS65-137 (worst 32,222, L3 ACE).
**NEXT TASK:** owner smoke of the VS65-145 plain and god ATRs.

### Boss curve retune (VS65-137) — OWNER-SMOKE CANDIDATE

Branch `play/vs65-137-boss-curve-retune` over integration 9 (`64166e8`).
L3 ACE authored HP 1.5 → 1.25 (effective 1.25 → 1), L10 PILOT laser reload
225 → 180 frames, L11 PILOT HP 1 → 1.25, warning 32 → 40 and reload
150 → 225 frames. The VS65-133 warning order and minimum still hold.
The fresh 216-replay curve has 36/36 cells in band and `boss-order-scale`
passes 8/8. L3 ACE 103.6 → 81.9 s, L11 PILOT 115.6 → 141.6 s,
L10 PILOT boss hits 5.3 → 6.9/min (L9 5.5/min).
Build 101 + 111 = 212 sectors, level images 2,048 B each, no residency
delta. All 36 campaign-win routes pass with zero misses and a worst frame
of 32,222 cycles (L3 ACE).
**NEXT TASK:** owner smoke of the VS65-137 plain and god ATRs.

### Integration 9 (VS65-135) — OWNER-SMOKE CANDIDATE

Branch `feat/m8-integration-9` over integration 8 (`f328f32`): VS65-132
(per-level palettes), VS65-133 (boss lasers, scoring, repair bays) and
VS65-134 (Light contact 3/5/7, capital damage 1/2/2) merged in that order,
all three whole. The level JSONs merged without conflict (different keys);
level images are the exact union of the three branches. 101 + 111 = 212
sectors, initial block 12,907 B (envelope 21), every slot, summary, Light,
reader, install, death-engine, level-image and hole B (94/104) gate at
VS65-134's value. PAL peaks equal base: L7 32,171, Spread 31,551,
capital-960 31,860, Citadel L2 31,242, L10 30,684, L10 boss stress 8,071;
36 natural routes 0 misses, every clause passed, worst 32,222 (L3 ACE).
The integration-9 curve measured 34/36 cells in band and failed the two
boss-order assertions. The VS65-137 candidate above addresses those results.
The sections below describe the merged branches.

### Per-level palettes (VS65-132) — OWNER-SMOKE CANDIDATE

Branch `gfx/vs65-132-level-palettes` over integration 8 (`f328f32`). The
owner's palette table of 2026-11-26 as level data: every `campaign-NN.json`
sets `look.highlight` (COLPF0, the VS65-125 hook) and the new `look.steel`
(COLPF1, stamped into the hull block byte `publish_level_hull_style` already
publishes); level 7's sky is steel (PF1). COLBK was already `$00`. Not set:
the table's PF2 stars on L1/L4/L10 (identical to the player's mint `$AE`
shots) and PF3 stars on L2/L6/L9/L12 (need the hostile bit on the star code:
over hole B and the full Light record) - owner decisions, see
`docs/level-authoring.md` "Per-level palettes". The boss bands keep their
bosses' own palettes. 0 runtime bytes, 0 cycles: 212 sectors and every slot
at base, all gate replays identical to base except the `colpf0`/`colpf1`
columns, boss curve identical (input hash only). **NEXT TASK: owner smoke of
the VS65-132 ATRs.**

### Gameplay data package (VS65-133) — OWNER-SMOKE CANDIDATE

Branch `play/vs65-133-data-balance` over integration 8 (`f328f32`). Data
only (level JSON, docs, tool constants; no C/asm). Owner approval
2026-11-27 of packages A, A2 and B from the round-1 play reviews.

- **Boss lasers.** Warnings ROOKIE >= PILOT >= ACE and >= 25 frames on 11
  levels: L1 ROOKIE 40 -> 85, L4/L7 ROOKIE 20 -> 40, L10 PILOT 20 -> 32, L11
  PILOT 12 -> 32. L1 PILOT reload 1,200 -> 360, ACE 100 -> 180; L7 ROOKIE
  reload 60 -> 150 with HP 0.5 -> 0.75; L11 PILOT reload 225 -> 150. **Open:**
  level 9 keeps ROOKIE 40 < PILOT 85 and HP 1 (no monotone data setting
  holds its cell); L4 ROOKIE reload stays 60 (balance-backlog, VS65-133).
- **Curve.** `docs/boss-curve.json` regenerated: 36/36 cells within
  +-10 %, every order and danger rule holds.
- **Scoring.** Boss bonus 1,000 / 2,000 / 3,000 by tier; summary accuracy
  tiers 25 / 50 %, per-level time tiers 1.15x / 0.85x the PILOT fight,
  99 per tier point (the field's maximum).
- **Repair bays** on levels 2, 5 and 8 (row 144 / 608) and 11 (row 608).
- **Gates.** 101 + 111 = 212 sectors and every slot at base; all PAL
  peaks, the HARD routes and the L10 boss stress (8,071) equal base.

Not smoked: **NEXT TASK: owner smoke of the VS65-133 ATRs, and the owner's
level 9 laser decision.**

### Contact fairness (VS65-134) — OWNER-SMOKE CANDIDATE

Branch `play/vs65-134-contact-damage` over integration 8 (`f328f32`), owner
package C (2026-11-27). Light body contact (Wingman, Interceptor: the 8-HPOS
character enemies) costs 3 / 5 / 7 HULL units on ROOKIE /
PILOT / ACE instead of the whole hull; Raider and Bomber contact stays lethal.
Capital shells, hull and fragment contact and L2 island contact cost 1 / 2 / 2
(2 on every difficulty before). Cooldown, Shield, respawn blink and death at 0
are unchanged. 17 B: `apply_light_contact_damage` 7 B at ENTITY_CODE's tail
(9 -> 2 B free), the capital routine 10 B in hole B (84 -> 94/104), the shared
`adc #3` in the former two-byte BROADSIDE entry; `HYBRID_C_EXT` tail 18 B (owner
floor 16) untouched. Initial block 12,900 -> 12,907 B (envelope 21), 101 + 111
= 212 sectors, Light record 1,003/1,003, every other slot at base. Fixed PAL
routes equal base (Spread 31,551, capital-960 31,860, Citadel L2 31,242, L10
30,684, L10 boss stress 8,071); 36 natural routes 0 misses, worst 32,222 (L3
ACE, a post-divergence boss frame). One-touch swarm deaths 21/20/23 -> 1/5/8
per campaign (`docs/balance-backlog.md`). Not smoked: **NEXT TASK: owner
smoke of the VS65-134 ATRs.**

### Integration 8 (VS65-111) — OWNER-SMOKE CANDIDATE

Branch `feat/m8-integration-8` over integration 7 (`94086f0`): VS65-126, 100,
105, 125, 107, 113, 117, 101, 124, 121, 122 and 123 merged in that order, all
twelve kept whole (VS65-121's START flash and thick `/` included). The
initial block packs to 12,900 B (envelope 44 -> 28, 16 B above the 12-B
footer); 101 + 111 = 212 sectors; every slot, summary, Light, loader and
image gate at base. PAL peaks equal base (L7 32,171; Spread 31,551;
capital-960 31,860; Citadel L2 31,242; L10 30,684), HARD L6/L7/L3/L5
32,339/32,207/32,202/32,158, L10 boss stress 8,071. `docs/boss-curve.json`
regenerated: boss entry 2 host frames earlier (VS65-123 banners), fight
lengths unchanged. Not smoked: **NEXT TASK: owner smoke of the VS65-111
ATRs.** The sections below describe the merged branches.

### Per-level hull greebles (VS65-107) — OWNER-SMOKE CANDIDATE

Branch `gfx/vs65-107-hull-greebles-per-level` over `94086f0`. A level JSON's
optional `hullGreebles` redraws some of its region's seven enemy surface
glyphs (`docs/level-authoring.md`, "Hull greebles"); the build stamps the
56 glyph bytes over the region's hull block, the map, codebook and collision
boundaries stay the region's. Levels 3, 6, 9 and 12 carry their own greebles
(slot grooves, rivets, seams, hazard bands; no new colour), so L5/L6, L1/L3
and L10/L12 no longer share a capital screen; hostile islands of those levels
carry them too. 0 cycles, 0 bytes: images 2,048, 212 sectors, every slot
unchanged; only integrity sums moved. The allied hull stays global. Not
smoked: **NEXT TASK: owner smoke of L3, L6, L9, L12 capital runs.**

### HUD, ship and capsule (VS65-124, critic round 6) — OWNER-SMOKE CANDIDATE

Branch `gfx/vs65-124-hud-ship-shots` over `94086f0`. Not smoked; only the
owner records smoke acceptance.

- **HUD.** The weapon-booster cell (code 7) is a hollow 6x5 box on the
  letters' baseline instead of a 2x7 bar ("BIIII"); the Shield link (code 8)
  starts one pixel in, so `B` stands alone; the VOID LANCE diamonds end on
  the baseline. HULL keeps its last plate while any hull is left (first
  threshold 3 -> 1). The plate stays white: ANTIC 2 has one colour per line,
  and a red plate needs PMG or DLI code (not built).
- **Ship.** `player_shape` is a delta (needle nose, two nozzles, canopy glint
  and right-wing panel cut). Hit box, collision rows and the PMG union are
  unchanged; the L2 island test reads `player_island_mask` (the old rows, in
  the dead P3 plume's bytes). No bank frames.
- **Rapid Fire capsule.** A window with a 2x4 core instead of the O-like
  slot; still gold, still the square silhouette.
- **Gates.** 101 + 111 = 212 sectors and every slot unchanged; packed initial
  content 12,884 -> 12,894 B, director record 351 -> 357 B (3 sectors). All
  five PAL peaks and the L10 boss stress equal to base; replays identical in
  every gameplay column. **NEXT TASK: owner smoke on the VS65-124 ATRs.**

### Main menu and OPTIONS polish (VS65-121, critic round 6) — OWNER-SMOKE CANDIDATE

Branch `gfx/vs65-121-menu-options` on `feat/m8-integration-7` `94086f0`.
Menu screens only (critic `VS65-119` #1, #3, #4, #19, #20, #26, #27, B1-B5,
B17); the owner's request supersedes the 2026-11-22 "OPTIONS half a cell off
axis" acceptance (CRITIC.md §5):

- **OPTIONS rows:** the labels stay in column 1 (x 24, the rules' left end),
  the lime `>` takes column 0, the values end flush in column 18 (x 311): no
  row moves when the cursor arrives and DIFFICULTY keeps two empty cells
  before ROOKIE. The blue side ticks are gone; the rules span x 24-311, four
  lines each, with two blank lines above SOUND and below BACK.
- **One axis (167.5):** rules, labels/values block, hint (`L/R CHANGE` at
  column 8) and the OPTIONS title. The two seven-letter lines (the title and
  the main menu's OPTIONS entry) sit on HSCROL rows (HSCROL 12, LMS one byte
  early): half a cell right, centred.
- **Main menu:** four-line rules (y 42-45, 68-71), the emblem redrawn as 4x2
  cells two pixels right (x 156-179) with a two-line longer flame (amber, then
  a white tip) and two lines of air to each rule; hint `UP/DOWN MOVE   FIRE
  SELECT` (the OPTIONS hint's separator, x 64-271); the hint `/` is three
  pixels thick.
- **START GAME:** FIRE shows the row in the menu's white for two frames before
  the reader blanks the display.
- **Bug fixed:** moving the main-menu cursor left every previous row lime (the
  star twinkle tick reused `dst_ptr`, the cursor's pointer; it now uses
  `frontend_data_ptr`).

Bytes: 101 + 111 = 212 sectors; every segment size unchanged (MENU_OVERLAY
`$0C00-$1117`, ENTITY_CODE, CODE, PICKUP_CODE); the menu structure block keeps
its 103 B, the OPTIONS display list gives up one LMS for the longer hint. CPU:
menu only (+2 frames of white on START); no gameplay code or address moved.
Quick check: Spread NORMAL 31,551, capital-960 brake 31,860 (as base), 0
misses. **NEXT TASK: owner smoke.**

### Sector screens, boss banners and summary polish (VS65-123, critic round 6) — OWNER-SMOKE CANDIDATE

Branch `gfx/vs65-123-sector-banner-summary` over integration 7 (`94086f0`).
Every byte gate equals base (summary module 1,792/1,792, slots, Light, reader
1,384/1,387, 212 sectors); the boss banner runs keep their sector counts
(9/9/10/10).

- **Sector screen (START GAME):** the loading row is a solid 8-line bar (20
  inverse spaces, x 88-247) with one notch walking a cell per sector, 4 lines
  above LOADING; BEST sits 32 lines under the ships with its value beside it
  (`BEST  --` / `BEST  A 02575`); the text is luminance `$C` from the first
  frame (interim screen too).
- **Summary:** the table 8 lines lower; GRADE is an ANTIC 7 row (label and
  letter in the 16 x 14 face) on a full-width `$24` band; one free line before
  BEST; the PRESS FIRE band is full-width too (both bands are set and reset on
  whole lines by WSYNC DLIs); the finale shows `VICTORY - PRESS FIRE` (20
  glyphs, from the art run) on the green band. The summary pictures: the enemy
  turret's blue pixels take the white rim colour; a vent grille (allied) and
  ports (enemy) break the mirrored slabs.
- **Boss banners:** the name in WARNING's ANTIC 7 face; 6 empty lines between
  every two text lines and above the bar; the hint is `VOID LANCE - HOLD
  FIRE+FORWARD` (30 glyphs, centred); the bar is a gauge - a 1-px frame two
  pixels outside the 160-pixel fill - drawn with the picture.
- **Not done:** `ENGAGING ENEMY SECTOR` and `LOADING` stay half a cell off the
  axis (odd lengths in ANTIC 2; centring needs a wording choice); the title
  colour role (ANTIC 2 text takes its hue from its own background).
  **NEXT TASK: owner smoke** (ATRs under `~/Projects/cache/vs65/VS65-123/`).

### Integration 6 and Citadel beam A (VS65-79, VS65-90) — OWNER-SMOKE CANDIDATE

Branch `feat/m8-integration-6` at `affc22d` (base `feat/m8-integration-5`
`7a077ef`); VS65-90 (`docs/vs65-90-beam-a-docs`) is the byte-neutral
documentation pass on top of it. Owner decision 2026-11-25: Citadel gravity
beam **variant A**. The integration is still not smoked: only the owner
records smoke acceptance.

- **Beam A.** The Citadel's gravity column is no longer missile M0 (white, in
  `COLPM0`, a travelling S-wave) but one ANTIC 4 glyph (gameplay glyph 9, code
  `$D7`: 4-pixel white core, 2-pixel violet edges - `COLPF0` and `COLPF3`) in
  ring column 19, rows 5-26, drawn by `gravity_render_prepare` at the install
  (DMA off, **22 of 22 cells**) and shown or hidden by the band DLI's phase 0
  (`gravity_render`). `PRIOR` is 1 while the beam is lit, so the ship passes in
  front of it. It **supersedes** the owner decisions of 2026-11-22 in the
  section below: row 7 (beam in M0 white) and, for the Citadel fight, row 9
  (the ring's `COLPF3` is forced to `$6A` there, whatever the level's region
  hue; hostile shots and break-up pixels in that fight are violet too). Hit
  boxes, the pull and the lasers are unchanged. The installer first retires
  both effect parities, PairShots and guarded debris backing on the column.
  `waveStep` is dead data (nothing reads it).
- **Loader failure screens (F1).** `sector_reader_failure_screen` blanks
  DMACTL, GRACTL, NMIEN, GRAF* and PMG memory; the menu keeps the reader's
  reason (NO DRIVE / WRONG DISK) across the stack pops.
- **L10 Lance trim.** All 18 L10 Lance states are at or under 8,500 (worst
  `swap` 8,491), the collision-map rebuild trimmed (VS65-77).
- **Gates (VS65-79).** 212 sectors, initial content 12,884 B, Citadel slot F
  436/512, rails block 509/512, Lance slot G 768/768, reader record 1,384 of
  1,387 B packed. Spread NORMAL 31,551, capital-960 brake 31,860, minimum
  fence margin 4,666, boss entry 340 host frames.
- **Open.** Pause-quit / game-over leave `PRIOR` 1 and the glyph's `$D7` bytes
  until the next START GAME (harmless in the menu; cleanup deferred). The
  beam docs' media (`docs/media/bosses/citadel-gravity*`) still show the old
  white S-wave until the next media refresh. Play ATRs under
  `~/Projects/cache/vs65/VS65-79/`. **NEXT TASK: owner smoke on the four ATRs
  (beam A on L2, L6, L10; drive off on the menu and at a boss entry).**

### Loader failure screen blank (VS65-73, owner fix F1) — OWNER-SMOKE CANDIDATE

Branch `fix/vs65-73-failure-screen-blank`. `sector_reader_failure_screen` now
calls `sector_reader_blank` (DMACTL, GRACTL, NMIEN, GRAF* and PMG memory to 0)
in place of its redundant `sector_reader_quiesce`, so a failed post-kill boss
read (720-, 724-) no longer shows the ship's P0 as a full-height column beside
`DISK READ FAILED`. Same 3 bytes: reader 1,528 raw, packed 1,379 -> 1,384 of
the 11-sector record's 1,387; 212 sectors; no address moves; no gameplay
cycle. Reads, retries and NMIEN during the reads are unchanged (F2 not
approved). Play ATRs under `~/Projects/cache/vs65/VS65-73/`. **NEXT TASK:
owner smoke (drive off -> START GAME -> clean NO DRIVE; three boss kills per
ATR).**

### M8 boss re-tune (VS65-66) — OWNER-SMOKE CANDIDATE

Branch `feat/m8-boss-retune-final-2` carries the re-tuned data from `9f53fdd`.
The owner approved a 0.95× floor for the tier-1 PILOT Void Citadel's
boss-attributed damaging hits per minute relative to the Blockade Breaker
(4.0 vs 4.1 measured). The other eight steps still require a strict rise.
See the [balance backlog](balance-backlog.md#the-boss-re-tune-on-the-paced-levels-vs65-62--vs65-65)
and [M8 plan §8](plans/m8-balance.md#8-as-built-decisions).

- The curve hash and replay stamps use composed sectors and the level's hull.
  The 216 replays in VS65-65 reproduced all 36 length values exactly, all
  within ±10 %. The VS65-66 validation ATR is byte-identical to that build
  (`4264ea14…`). Runtime delta from `9f53fdd` is 0 cycles and 0 resident bytes.
- Byte gates pass at 212 transport sectors and 12,884 B initial content.
  The bound curve's worst frame is 32,177 / 32,568 cycles with a minimum
  fence margin of 3,186 / 500. Quick PAL routes are 31,551 cycles (Spread
  NORMAL) and 31,860 (capital-960 brake), with zero misses on both.
- The parallel audio and boot tests use private SIO diagnostic emulator
  builds, with the same hardware assertions.
- **VS65-70 INTEGRATION CANDIDATE** on `feat/m8-integration-4` combines M8 re-tune candidate `444eeb9` with the T8 cherry-picks (RED `791b24a`, GREEN `282161c`).

Play ATRs under `build/play/vs65-66/`. **NEXT TASK: owner smoke on PILOT
with the plain and god-mode full-game disks.**

### M8 integration (VS65-59) — OWNER-SMOKE CANDIDATE

Branch `feat/m8-integration` on `chore/m8-baseline` (`0daf36c`). Real merge
commits, in order: `feat/m8-boss-tiers` (VS65-52, T3), `feat/m8-pacing-l1-6`
(VS65-54, T5a), `feat/m8-pacing-l7-12` (VS65-55, T5b) - the M8-only
checkpoint `0875292` - then `gfx/r1-fixes` (VS65-58), which carries
VS65-50/51/53, the 5-digit score (VS65-57) and main `a3bf2c6`'s review and
critic merges. Conflicts were adjacent-line only (`balance-backlog.md`,
`STATUS.md`, `tests/gfx-pins.test.mjs`); no test pin needed re-pinning. The
sections below describe each branch.

- Bytes: equal to VS65-58 (M8 is data only): 101 + 111 = 212 sectors,
  initial content 12,884 B, window 2,472 / 3,584 B, slots A/C/D/E
  2,039 / 2,045 / 1,781 / 575 B, Light record 1,003 / 1,003 B, summary
  1,792 / 1,792 B, images 2,048 / 2,048 B.
- Natural NORMAL `campaign-win-1..12`: every boss defeated, L12 to the menu,
  0 misses; worst peak 32,171 (L7), worst fence margin 3,227 (L1), boss-phase
  peaks 29,488-30,837, boss loads 325-344. Spread 31,551, capital-960 brake
  31,860. Boss stress worst 8,174 (Citadel L10) of 8,500. Real-SIO frontend
  1,396 / 1,402.
- **Boss curve (216 replays):** six cells leave §4.1's ±10 % and five order
  rules break - the same on the M8-only checkpoint, so T3 + T5 cause it, not
  the graphics line ([balance backlog](balance-backlog.md#m8-integration-the-boss-curve-after-pacing-vs65-59)).
  `boss-order-scale` reads VS65-52's committed curve and stays green.
- Full `npm test` twice: 1,854 tests, 1 failure (recorded
  `level-one-waves:223`), reconcile PASS.

Play ATRs under `build/play/vs65-59/` (normal `7ca66006…`). The owner's
re-tune decision and the current smoke candidate are recorded above.

### M8 T3 boss tuning (VS65-52) — OWNER-SMOKE CANDIDATE

Branch `feat/m8-boss-tiers` on `chore/m8-baseline` (VS65-47). Data only, no
code: `campaign.json` `bossTiers.hpPercent` tier 1 60 → 80, tier 3 130 →
100 (the tier-3 toughness moved into each level's bossDef `hpScale`), and
per-level bossDef `hpScale` and laser data on levels 1-4 and 6-11. The
per-level values are in [bosses.md](bosses.md#every-levels-boss)
([PL](bosses.pl.md#boss-każdego-poziomu)); the reasoning is in
[plans/m8-balance.md](plans/m8-balance.md) §4.2.

- `docs/boss-curve.json`: 216 replays, 0 cells outside ±10 % (VS65-42: 20
  of 36). Boss fire a minute on MEDIUM rises in boss order in every tier
  (t1 4.1 / 6.4 / 9.3 / 14.8, t2 3.1 / 5.5 / 7.3 / 10.8, t3 5.9 / 6.7 /
  9.2 / 13.9); the tier-2 Bastion takes 17.8 hits a minute.
  `boss-order-scale` 5/5; both recorded M8 debts for it are removed.
- Natural MEDIUM `campaign-win-1..12`: every boss defeated, 0 misses,
  nothing over 32,568; boss-phase peaks 29,362-31,003 (L7), all under
  31,500; whole-route peaks as VS65-40. Boss loads 325-344 host frames.
  Spread NORMAL 31,551, capital-960 brake 31,860.
- Play ATRs under `build/play/vs65-52/`. **NEXT TASK: owner smoke, then
  merge; then the next M8 task per the plan.**

### Graphics critic round 0 rows 7 and 9 (VS65-53) — OWNER-SMOKE CANDIDATE

> **Row 7 is SUPERSEDED and row 9 is overridden in the Citadel fight** by the
> owner's decision of 2026-11-25 (beam variant A, checkpoint above). The text
> below is the 2026-11-22 history.

Branch `gfx/r0-code-rows` on `gfx/r0-owner-decisions` (VS65-51, below). The
owner's decisions of 2026-11-22 (options (a) of the VS65-50 and VS65-51
reports), recorded in [gfx/critic/CRITIC.md](gfx/critic/CRITIC.md) §7:

- **Row 7 (superseded 2026-11-25), the Citadel's gravity column** was missile M0 in `COLPM0` again,
  the ship's white, flashing with the ship (damage flash, Shield, respawn
  blink, lance-ready green). It supersedes the 2026-10-14 / 10-23 smoke
  choice of M3 in the capsule gold; the one-shot entry trampoline
  (`gravity_init`) is gone. Citadel slot F block 429 -> 406 B.
- **Row 9, one hue per region**: R1 `$3A`, R2 `$6A`, R3 `$9A`, R4 `$EA` in
  every level's heavy-look colour. Every Heavy drawn with the Raider art
  (plain and armoured Raider, the Heavy Interceptor) wears it; the Bomber keeps
  hue C. `director_init` patches the gameplay DLI's `COLPF3` immediate from
  it once per gameplay start, so the Lights, the enemy capital hull and its
  rotor pods wear it too; the boss and death DLIs restore it under the band.
- Confirmed as is: the boss death's opening/final flash, the menu's `$DE`
  and OPTIONS half a cell off axis (CRITIC.md §5).

Bytes: 212 sectors; initial content 12,874 B and Light record 1,003 B
unchanged; `DIRECTOR_ABI` 106 B unchanged (its record has 2 B of sector
slack, so the 9-B publisher sits last in the window: 2,463 -> 2,472 B, record
padding 13 -> 5 B); slot A 2,038 -> 2,039 B (9 free); slots C/D/E unchanged;
boss death engine +1 B (1,024 free); images 2,048/2,048 B. CPU: 0 cycles a
frame in the gameplay DLI (immediate kept); +2 cycles in the boss DLI under
the band and in the death ring DLI; +7 cycles on a plain Raider's admission
frame only (the store the armoured Raider always paid). Quick check: Spread
31,551, capital-960 brake 31,860, natural heads L2 32,120 / L5 31,731 / L8
32,400 / L11 31,607 - all as VS65-51, 0 misses. **NEXT TASK: owner smoke.**

### Graphics critic round 0 owner decisions (VS65-51) — OWNER-SMOKE CANDIDATE

Branch `gfx/r0-owner-decisions` on `gfx/r0-colours` (VS65-50, below). The
owner's decisions of 2026-11-21 on rows 3, 8, 9 and 11 and the boss death
hold, recorded in [gfx/critic/CRITIC.md](gfx/critic/CRITIC.md) §7. Colour and
art data plus three byte-neutral fill operands; no code path changed:

- **No kill flash.** A Heavy or boss-module kill leaves the background black
  (`enemy_fighter_flash_colors` all black); the player's death keeps its flash.
- **Score diamond** in the pickup gold `$1C` (was rust `$28`).
- **Engine banks**: still two 8-frame phases, now two vertical nozzle streaks
  per cell in both (allied steel/mint -> mint/white, enemy hull/steel ->
  hull/white) instead of a flat hull/white block.
- **Boss death hold** (1.9 s read strobe) is on the leave-as-is lists.

Row 9 (one hue per region for Heavies and Lights) is not changed: Lights wear
the shared `COLPF3` and the plain Raider a C constant, so it needs code -
OWNER_DECISION_REQUIRED, palette and options in the task report. Bytes: 212
sectors; initial content 12,871 -> 12,874 B (envelope 57 -> 54); images
2,048/2,048 B; Light record 1,003 B. Quick check: Spread 31,551, capital-960
brake 31,860, natural heads L2 32,120 / L5 31,731 / L8 32,400 / L11 31,607 (the
recorded full-route peaks), 0 misses. **NEXT TASK: owner smoke; owner decision
on row 9.**

### Title picture and fade (VS65-122) — OWNER-SMOKE CANDIDATE

Branch `gfx/vs65-122-title-picture` on integration 7 `94086f0`; critic round 6
#12, #16, #17, #21, #22. The title fade drops the hue below a quarter
brightness, so the bands go black and the last frame is all `$00` (ADR-003
amendment 2026-11-26). The logo uses the main menu's bold face (16 x 28 px
glyphs, 4-px stems, 3-px gaps); no drop shadow (the ANTIC F band has no spare
register; a dithered one costs +263 packed bytes). The ship's hull planes are
shaded (lit tops solid, undersides dithered) and the bow is plated (three
panel lines, a dithered top-edge sheen, a shaded keel instead of the dither
teeth). Star moved off the band edge; footer `M` five units wide, curved
parentheses, studio colour `$D8` -> `$DC`. Loader packed 1,960 -> 1,911 of
1,997 B; splash blob 510 -> 512 of 512 B; 101 + 111 = 212 sectors; ATR
loader/menu frames as base; gameplay code byte-identical.

### Graphics critic round 0 fixes (VS65-50) — OWNER-SMOKE CANDIDATE

Branch `gfx/r0-colours` on main `a3bf2c6`. Rows 5, 6, 10 and 12 of the round-0
critic table ([gfx/critic/](gfx/critic/CRITIC.md)); art, layout and colour
bytes only - no code path changed (the menu title's styling loop takes its new
column through a constant):

- **Enemy fire.** The default PULSE (level 1 and every boss fight's shot) is
  a steel row over two white rows a pulse (was one white row). The shot marks
  of levels 2-3 and 7-12 are redrawn two pixels wide with white the larger
  share; levels 7-12 drew mostly in the `$84` steel, a navy that vanished on
  black. Levels 4-6 keep theirs. A boss fight's shot stays the boss
  palette's `COLPF0` (grey `$0A` on the Breaker): brighter means recolouring
  the boss plates.
- **BROADSIDE shell.** White/steel only, never `%11`: the allied hull's
  shell no longer wears the player's mint (nor the enemy's the hull red).
- **Main menu.** The active green `$D8` -> `$DE` (white's luminance); one
  centre axis: title column 3, START GAME and TOP SCORES 5; OPTIONS (seven
  letters) stays half a cell off at 6.
- **Title picture.** The title 20 px right (margins 56 / 55), the footer
  three lines lower, off the picture.

Row 7 (the Citadel's gold gravity column, missile M3 in the capsule's
`COLPM3`) needs code and reopens the owner's 2026-10-14 smoke choice:
OWNER_DECISION_REQUIRED, options in the task report. Bytes: 101 + 111 = 212
sectors; initial content 12,868 -> 12,871 B (envelope 60 -> 57); loader
packed 1,967 -> 1,968 B; images 2,048/2,048 B; Light record 1,003 B; slots
C/D/E unchanged. Quick check: Spread NORMAL 31,551, capital-960 brake 31,860
(both as main), 0 misses. Critic set `round-1-VS65-50`: only the fixed poses
and the level-1 shots in 04/18 differ from main. Play ATRs under
`build/play/VS65-50/`. **NEXT TASK: owner smoke; owner decision on row 7.**

### Final M7 integration (VS65-40) — OWNER-SMOKE CANDIDATE

Branch `integration/m7-final` on `fix/m7-r1-budget` (VS65-38, which carries
`integration/m7`, VS65-37: regions 1-4, the review tooling, R1 with columns
and the REV-M7-05 piston fix of 20 frames on L10-12). Merged on top, both
without conflicts:

- `fix/harness-finale` (VS65-39): the campaign harness follows the finale.
  `campaign-win-12` ends at the menu after VICTORY, GAME OVER and the
  initials; `CAMPAIGN_WIN_FRAMES` is 20,000 (`campaign-win-N` only); the
  Spine VOID LANCE test runs as `tests/boss-region-3-lance-{a..f}.test.mjs`.
- `docs/plan-m8` (VS65-41): [plans/m8-balance.md](plans/m8-balance.md), the
  M8 balance plan. Its RE-MEASURE baseline is the table below.

The play images are byte-identical to VS65-38's: the merges touch only the
trace harness (`scripts/atari800-wall-trace.h`, `scripts/runtime-wall-trace.mjs`),
`tests/` and `docs/plans/`.

VS65-38's changes (owner decision 2026-11-21, options (b) and (c) for
VS65-37's L8 missed frame) and its decisions stand:

- **(b) admission policy.** No Light is admitted, and no Light look
  installed, on the frame a Heavy formation is admitted. The formation's
  escort is latched in `light_escort_next` (`$9FDD`) and admitted by the
  next frame's stepper; a Light wave armed after the Heavy on the same frame
  waits one frame too. The stray `light_archetype[light_slot]` pre-store in
  `encounter_light_admit` stays removed (it could write `$80F0` or a live
  slot's record).
- **(c) R1's Light tick.** The resolver's bit-5 code filter is kept: codes
  without bit 5 (the capital hull, hostile shots) leave in 18 cycles, not
  38; exact for all 256 codes and byte-neutral, though not measurable on the
  native capital routes. The quad shifter runs after the ticks and skips a
  look-install frame (-308 cycles there, +8 on every Light frame).

Bytes: 101 + 111 = 212 sectors; the Light record is 1,003/1,003 B packed
(8 sectors, no slack left); composite end `$3A91`, 111 B before PMG RAM;
window C half 2,463 B (1,121 free); images 2,048/2,048 B; slots C/D/E
2,045/2,048, 1,791/1,792, 575/576 B; LIFE holes A/B (103/105, 67/104 B)
checked in all five play images.

DMA-on PAL, natural NORMAL `campaign-win-N` from sector 0 to the summary,
every level in one run, 0 misses and nothing over 32,568: peaks L1 31,361,
L2 32,120, L3 31,852, L4 32,054, L5 31,731, L6 31,976, L7 32,171, L8 32,400,
L9 32,389, L10 31,657, L11 31,607, L12 31,584; worst fence margin 2,065
(L3), L8 3,860. L12 runs 13,018 frames through the whole boss fight,
VICTORY, GAME OVER and the initials to the menu (boss-phase peak 29,880).
Boss loads 325-344 host frames. L1 s2 Wingman 31,061 / 31,097, four-Light
EASY 31,801, Spread 31,551, capital-960 brake 31,860. Real-SIO cold
frontend 1,397/1,402. See
[diagnostics](diagnostics/m7-integration-l8-miss/README.md). Play ATRs are
under `build/play/vs65-40/`. **NEXT TASK:
owner smoke, then merge; then M8 per the plan.**

### Graphics critic loop (VS65-43) — tooling, owner review

Branch `tools/gfx-critic` (on VS65-39). `node scripts/critic/capture.mjs
--out=<dir>` captures the fixed pose set of
[gfx/critic/poses.json](gfx/critic/poses.json): 25 poses in 16 scenes (title,
menu, HUD, explosion, each region's Heavy and Lights, capital and BROADSIDE,
the asteroid run, the four boss banners and fights, the boss death, the
summary) from 15 debug routes, one emulator run each, every frame chosen by a
READY condition. The trace header has a new opt-in `dfcritic` observer, so
every emulator copy needs `--prepare` once. Round 0 is in
`~/Projects/cache/vs65/gfx-critic/round-0/` (153 files; two fresh runs
byte-identical). Protocol and task templates: [gfx/critic/](gfx/critic/CRITIC.md).
Game artifacts are byte-identical to the base. **NEXT TASK: the round-0
critic ([critic-spec.md](gfx/critic/critic-spec.md)), then fixer tasks.**

### M7 region 4 (levels 10-12) — OWNER-SMOKE CANDIDATE

Branch `feat/m7-region4` (VS65-35) on `feat/m7-region3`. Levels 10-12 have
their own sources, `assets/levels/campaign-10..12.json`
([authoring notes](level-authoring.md#region-4-m7-levels-10-12)): Citadel,
Spine and Bastion, all at tier 3, with capitals of 864 / 912 / 960 rows
(level 11 on the Tight Weave). The Heavy sectors rise by one per level:
level 10 runs swarm, swarm, elite, capital, swarm, asteroid, boss; level 11
swarm, elite, elite, capital, swarm, asteroid, boss; the level 12 finale swarm,
elite, elite, capital, elite, asteroid, boss. They have 19 / 19 / 20 waves and
8 / 8 / 7 paths from eight new shapes, including unmirrored flank sweeps that
cross the field from either edge. The looks are shouldered and armoured, with
doubled-slug PULSE and double-rail LASER marks and a bright-red (`$46`)
crenellated armoured Raider. The island recipes are the cross-beam, the
z-girder and the breach. Swarms admit at most three Lights; each boss sector
keeps its one-escort wave.

DMA-on PAL peaks: natural NORMAL routes 31,172 / 31,307 / 31,058 (no frame
over 31,500); densest SPACE sectors EASY/HARD at most 31,391; capitals
28,323-30,834; bosses 29,492-30,510; Spread NORMAL 30,806; capital-960 brake
31,166. No misses or VBI/DLI anomalies. Boss loads are 340 / 344 / 344 host
frames. Boot frontend 1,397/1,402 and real-SIO cold frontend pass on both play
images. Every image is 2,048/2,048 B, and boot stays at 101 + 111 = 212
sectors. Since VS65-39 the harness follows the finale: `campaign-win-12` ends
at the menu after VICTORY, GAME OVER and the initials (13,368 rows), and its
clause passes. Play ATRs are under `build/play/vs65-35/`. **NEXT TASK: owner smoke
of levels 10-12, the finale and a fresh START.**

### M7 region 3 (levels 7-9) — OWNER-SMOKE CANDIDATE

Branch `feat/m7-region3` (VS65-32) on `feat/m7-region2`. Levels 7-9 have
their own sources, `assets/levels/campaign-07..09.json`
([authoring notes](level-authoring.md#region-3-m7-levels-7-9)): Spine tier 2,
Bastion tier 2 and Breaker tier 3, capitals of 704 / 768 / 832 rows (level 9
on the Tight Weave). Level 7 runs swarm, swarm, elite, capital, swarm,
asteroid, boss; level 8 moves its Heavies after the capital (swarm, swarm,
elite, capital, elite, asteroid, boss); level 9 runs two elites into the
capital (swarm, elite, elite, capital, swarm, asteroid, boss). They have
19 / 20 / 20 waves and 7 / 8 / 8 paths from nine new shapes, two of which
track the ship briefly. Path waves enter at HPOS 100, 124 or 148. The looks
are thorned and ribbed, with chevron PULSE and vertebra LASER marks and a
scarlet ridged armoured Raider. The island recipes are the spine spur, the
arrowhead and the hourglass. Swarms admit at most three Lights. The
fan-climb's dive holds fire (three firing Lights measured 32,082 on L8 HARD).

DMA-on PAL peaks: natural NORMAL routes 31,746 / 31,477 / 31,639 (7 / 0 / 4
frames over 31,500); densest SPACE sectors EASY/HARD at most 31,575; capital
28,705-30,598; bosses 29,587-30,409; Spread NORMAL 30,806; capital-960 brake
31,166. No misses or VBI/DLI anomalies. Boss loads are 344 / 344 / 325 host
frames. Boot frontend 1,397/1,402 and real-SIO cold frontend pass on both play
images. Every image is 2,048/2,048 B, and boot stays at 101 + 111 = 212
sectors. A transition into levels 7-9 reads the four slot-F sectors. Play
ATRs are under `build/play/vs65-32/`. **NEXT TASK: owner smoke of levels 7-9.**

### M8 T5b late-campaign pacing (VS65-55)

On the M8 baseline `0daf36c`, the L7, L8, L9 and L12 swarms end earlier
after wave-tail and row-budget trims. The NORMAL no-kill probe reaches the
boss in 149.62 / 159.66 / 168.96 / 179.96 / 193.16 / 200.02 s on L7–L12.
The largest step is 7.3%, and L10 follows L9 by 11.00 s. Swarm row reserve
is 29.6–31.3% across EASY, NORMAL and HARD. See the [T5b before/after
table](balance-backlog.md#t5b-late-campaign-pacing-vs65-55).

The authoring changes are confined to four levels' swarm sectors.
Candidate play ATRs are in `~/Projects/cache/vs65/m8-pacing-l7-12/`.
**NEXT TASK: owner smoke of the shorter swarms, including L12's approach
to the finale.**

### M7 review tooling (VS65-36) — OWNER-SMOKE CANDIDATE

Branch `fix/m7-review-tooling` on `feat/m7-region3`, with Codex review
VS65-34 ([document](reviews/2026-11-20-codex-regions-1-2.md)) cherry-picked.
Host tooling and one content byte per level; no `src/` change, no segment
grew. The compiler refuses a `campaign-NN.json` named by another level, a
campaign level without a `bossDef`, and an authored `bossDef.gunMask`. The
tier mask resolves against the boss table the build links. W2 (no swarm
directly after an elite) is the compiler's `sectorTransitionProblem`:
`levels:check` applies it to every source and composed campaign route, and the
build to every retail route. The checked level load behind the runtime
harnesses (and the timeline probe) loads a `--campaign-start=N` build's
level N and refuses an image of another level. The slot-F no-read test uses a
checked fixture instead of a placeholder level. The L4/L6 quiet peel's third
segment is 40 frames, not 24, so no member presses against HPOS 48/200 at its
tail. The vertical path and schedule are unchanged. L4 / L6 natural NORMAL
measure 31,796 / 31,627 (6 / 2 frames over 31,500), with no misses. Only the
L4/L6 images and their guard folds differ from VS65-32's ATR.
**NEXT TASK: owner smoke of the L4/L6 peel with regions 2-3.**

### M7 region 2 (levels 4-6) — OWNER-SMOKE CANDIDATE

Branch `feat/m7-region2` (VS65-30) on `feat/m7-region1` with
`codex/boss-mask-hardening` (VS65-29) merged. Levels 4-6 have their own
sources, `assets/levels/campaign-04..06.json`
([authoring notes](level-authoring.md#region-2-m7-levels-4-6)). Each runs
swarm, swarm, elite, capital (480 rows), swarm, asteroid, boss: Bastion
tier 1, Breaker tier 2 and Citadel tier 2. They have 16 / 18 / 19 waves and
6 / 7 / 8 paths, none flown in region 1. The looks are blocky and
steel-plated, with twin-bolt PULSE and zigzag LASER marks. Levels 5-6 add a
dark-violet keep armoured Raider and volley accents. The island recipes are
the jagged wreck, the L-shape and the side engine. Swarms admit at most three
Lights. Each post-capital swarm opens on a Wingman rampart sweep, because a
firing three-Light opening with the capital pickup still live measured
32,058-32,196 cycles.

DMA-on PAL peaks: natural NORMAL routes 31,796 / 31,734 / 31,627 (4 / 2 / 1
frames over 31,500); densest swarms EASY/HARD at most 31,615; capital
28,344-30,001; bosses 29,788-30,357; Spread NORMAL 30,806; capital-960 brake
31,166. No misses or VBI/DLI anomalies. Boss loads are 344 / 325 / 340 host
frames. Real-SIO cold frontend is 1,397/1,402. Every image is 2,048/2,048 B,
and boot stays at 101 + 111 = 212 sectors. A transition into levels 4-6 now
reads the four slot-F sectors, as levels 2-3 do. Play ATRs are under
`build/play/vs65-30/`. **NEXT TASK: owner smoke of levels 4-6.**

### M8 T5a level pacing, levels 1-6 (VS65-54) — OWNER-SMOKE CANDIDATE

Branch `feat/m8-pacing-l1-6` on the M8 baseline `0daf36c`. Only the swarm
sectors of `campaign-02..06.json` change: member counts, trailing waves,
three lancer gates and rows. Elites, capitals, level 1 and the reference
route (`level-1-reference.bin`, byte-identical) do not. The owner decided on
2026-11-22 to follow plan §4.3's absolute targets after the re-measure showed
L2/L3 at 119 / 144 s, not 94 / 111. EASY no-kill time to the boss on the
real-runtime probe is 76.8 / 88.0 / 100.2 / 114.7 / 129.8 / 140.0 s on
L1-L6, each step at most +15 %. With no kills, every swarm drains inside its
rows (HARD reserve 17-18 % on L2-L3, 30 % on L4-L6). Natural NORMAL routes
L2-L6 have 0 misses: peaks 31,950 / 32,061 / 31,659 / 31,822 / 31,924, worst
margin 3,542. The densest swarm of each level on EASY and HARD peaks at
32,202 at worst (L3 s0 HARD). The quick check is Spread 31,551 and
capital-960 31,860. See [balance-backlog.md](balance-backlog.md) and the
row tables in [level-authoring.md](level-authoring.md#region-1-m7-levels-1-3).
Play ATRs are under `build/play/vs65-54/`. **NEXT TASK: owner smoke of the
shorter L2-L6 swarms.**

### M7 region 1 (levels 1-3) — OWNER-SMOKE CANDIDATE

Branch `feat/m7-region1` (VS65-28) on `feat/m7-line`. Levels 1-3 have their
own sources, `assets/levels/campaign-01..03.json`
([authoring notes](level-authoring.md#region-1-m7-levels-1-3)).
`level-01.json` stays the reference route for the CPU gate and the level-one
tests. Level 1 keeps its opening, elite (a), capital and dock byte for byte. Its
post-capital swarm now flies mirrored path waves. Level 2 (Citadel t1) has 12
waves and level 3 (Spine t1) 15, with 7 and 8 paths. Each has three Light looks,
its own shot marks, an armoured Raider look and an island recipe (asymmetric
wreck, wide plate). All region 1 swarms admit at most three Lights. Four path
Lights measured 32,280 cycles on level 3, so that composition is left to a
later region.

DMA-on PAL peaks: natural NORMAL routes 30,681 / 31,629 / 31,641; densest
swarms EASY/HARD at most 31,600; Spread NORMAL 30,806 and capital-960 brake
31,166. No misses or VBI/DLI anomalies. Boss loads stay at 325 / 340 / 344 host
frames. Real-SIO cold frontend is 1,397/1,402. A transition into level 2 or 3
reads four more sectors (the slot-F recipe install): 288 against 273 host
frames. Byte gates are unchanged (212 sectors). Play ATRs are under
`build/play/vs65-28/`. **NEXT TASK: owner smoke of levels 1-3.**

### Light smoothing R1 with columns — OWNER-SMOKE CANDIDATE

Branch `feat/light-quads-columns` builds on `feat/m7-line` (`f3528cf`) with
R1 ([diagnostics](diagnostics/light-phase-quads/README.md)): Lights step 4
lines, drawing their pair's quad over two rows (D1-D4: hit box on the drawn
top, codes 52-55/96-99/104-107, at most three straddling). Owner decision of
2026-11-20: a Light straddles only when no other Light is within |dx| < 8
and |dy| < 16, so a column such as the L1 s2 Wingmen keeps its 8-line steps
and no Light loses half a hull. LIFE and the boss entry's region read ride
two holes of every level image, so the Light record is 8 sectors again
(998 B packed) and the transport 212 sectors.

DMA-on PAL peaks: L1 s2 Wingman NORMAL 31,037 and HARD 31,106 (R1 32,771 /
32,584), four-Light EASY 31,801, Spread NORMAL 31,546, capital-960 brake
31,863, boss entry 30,647 in 325 host frames. No route misses a frame or
exceeds 32,568; the last three exceed the 31,500 target on 45 / 1 / 10
frames, as under R1. Real-SIO cold frontend 1,396/1,402. Play ATRs are under
`~/Projects/cache/vs65/light-columns/`. **NEXT TASK: owner smoke.**

### M7 working line — OWNER-SMOKE CANDIDATE

Branch `feat/m7-line` merges `feat/m7-boss-rotation` (`67a8b7e`) into
`codex/hw-smoke-1119` (`44cf11a`). Later M7 sessions branch from it. It has
the hardware fixes. The display lists enter at their shared header, so the
HUD is on scanlines 239-246 and the list's JMP on 247. No hi-res line reaches
247 in any list. PMG follows one scanline up (`PMG_Y_SHIFT`). The line also
has the smoke fixes, the demo's SPACE rearm and the pickup slot assertion. It
adds the boss rotation ([plan §8](plans/m7-content.md#8-2026-11-19-owner-changes)).
A different boss ends every level: Breaker, Citadel, Spine, Bastion in turn.
Tier 1 (levels 1-4) halves module hit points (EASY/MEDIUM, x0.75 HARD) and
starts the outermost gun pair destroyed. Tier 2 (5-8) is today's boss and
tier 3 (9-12) is x1 / x1.25 / x1.5. Regions stay per three levels. Levels 1-3
run SPACE SPACE capital SPACE boss, and level 2 keeps its opening asteroid.
Levels 4-6 run three SPACE, capital, SPACE, asteroid and boss. Levels 7-12
are the same with 704-960-row capitals. The placeholder waves reuse
level-01.json's sectors.

Bytes: the two parents touch disjoint segments. Boss slot C holds 1,870 B
with 3 free, slot E RAM has 1 B free and Lance 758/768 B. Initial packing
spare is 60 B, and the transport uses 101 + 111 = 212 sectors. DMA-on PAL
peaks are Spread NORMAL 30,806, capital-960 brake 31,166 and the level 12
natural route 31,178. Tier 1 bosses peak at 29,317-30,193, tier 3 at
30,062-30,353, and the demo at 30,819. No route shows a miss or a VBI/DLI
anomaly, and nothing exceeds 31,500. Boss loads take 325 / 340 / 344 / 344
host frames for Breaker / Citadel / Spine / Bastion. Real-SIO cold frontend
1,397/1,402. The CPU gate replay and the level-one tests keep level-01.json's
own route (`build/level-1-reference.bin`). Two issues are pre-existing. The
boot smoke's forced-restore session misses its 3,400-frame window. The
`campaign-win-12` replay could not end at level 12's summary because the
finale follows it (fixed by VS65-39).

Play ATRs are under `build/play/vs65-25/`. **NEXT TASK: owner hardware smoke.**

### v0.5.0 integration — OWNER-SMOKE CANDIDATE

Branch `codex/integration-v050` combines the complete
[M4 campaign and initials](plans/m4-campaign.md) with the
[M6 systems](plans/m6-rest.md). START GAME opens level 1 of the 12-level loop.
Results carry score, lives and the active booster across levels. The three
region exits call the intermission hook. A ranked finale or last death opens
RAM TOP SCORES from GAME OVER. UP/DOWN step each letter, FIRE confirms it,
and a fresh FIRE after the third letter returns to the menu. Initials persist
through New Game and clear with scores on RESET. The disk BEST record stays
separate.

M6 equips the weapon roles, opens level 2 with three +25 asteroid capsules,
adds a one-use +2 HULL bay on level 1, and plays the checked NORMAL demo on
SPACE from the menu. The harness verifies the checked dock handoff and its
lifetime. The [M4 review](reviews/2026-11-18-kimi-m4.md) and
[M6 review](reviews/2026-11-19-kimi-m6.md) are included. Removing the unreachable
reader tail saves 6 raw bytes. The carry test now checks both timer bytes
through the asteroid path. REV-M6-01 goes to M7 tooling validation of the
island recipe slot. The [M7 plan](plans/m7-content.md) is present for review.

Campaign code and state use 467 B at `$5C00`, with 15 B free before the 30-B
initials table at `$5DE2`. Roles 113/216 B, asteroid bonus 155/156 B, dock
438/512 B, attract 614/896 B plus 103/104 B in the menu tail. L2 uses all 1,536
usable bytes and its protected 256 B are clear. Reader 1,528 raw / 1,379
packed, content 1,906 B, summary 1,792 B and boot 213 sectors. Initial packing
uses 12,868 B with 60 B free. Real-SIO model cold frontend 1,401/1,402 host
frames on both play images. DMA-on Spread NORMAL and capital-960 brake peaked
at 30,465 and 31,158 cycles. The highest sampled gameplay frame was 31,327
on the natural HARD game-over route. The natural NORMAL boss-to-results
run collected all three level 2 capsules, with 28,173 cycles at the level 2
peak. Both full suite audits are A2/B0/C0 after the focused reader fixture
correction. The two M8 debts are Spine EASY duration and elite (b) no-kill
Raider admission.

Owner play ATRs are under `build/play/vs65-15/`. The god-mode image preserves
HULL and lives for the 12-level finale smoke. Runtime release evidence is
pending. **NEXT TASK: owner smoke and merge.**

### v0.4.0 milestone — historical verification baseline

Milestone verification is recorded at `48996f9` on `codex/v0.4.0-milestone`,
based on main `094eeab`. Strict release and release binding passed for its ATR
SHA-256 `9d120d0d0a58c5be16c2bb025d7deb61baa9ef6ba7b26541bf0f6351ef2bdfd5`.

Owner continuation, 2026-11-02: the single bounded boot-packing attempt succeeded.
The existing LZ decoder packs the unchanged reader 1512→1329 B; its record 12→11
sectors, total 214→213. Complete boot smoke 7/7 PASS, frontend maximum 1401≤1402.
The conditional 1410 fallback was not activated; the 1402 deadline remains.
No new guest runtime path, gameplay tuning or reserved-memory change.

Native 16/16, extended Light 9/9, home 28+9, all four checked boss-death/restart
routes, stress, menu raster and complete release trace 62/62 PASS. Global worst
32224 cycles (four-Light volley EASY), 344 below hard 32568; target 31500 excess 724
is report-only. Global raw scan 683271 ordinary frames; dedicated death 700,
maximum 29537. Curve 108/108 valid and finished; maximum boss entry 344≤350.
Main-loop CPU and RAM/residency delta 0. Boot transport saves one sector.

Native debt 32→0; all eight evidence-bound unit cases clear. Full raw main
1672/13/3, task 1678/11/3; audited A2/B0/C12 after justified fixture/expectation
repairs. Final focused 106 PASS/2 shared FAIL. Remaining: no-kill elite(b)
admission (native NORMAL reproduction), and Spine EASY calibrated 104.3s versus
89.6±8 target, reproduced on unchanged main with the fresh curve. Both are
recorded for M8 without tuning. Preview clipping, collision oracle and bilingual
HUD/lance contract are repaired; no game source/assets/level/configuration diff.

[Final gates, top ten, debt audit, cleanup and release identity](diagnostics/v040-milestone/report.md).
[EN notes](releases/v0.4.0.md), [PL notes](releases/v0.4.0.pl.md).
Release disk remains in `dist/`; seven owner debug disks remain in
`build/play/v040-debug/` ([hashes](diagnostics/v040-milestone/debug-delivery.json)).
Own task cache and entire worktree cache 1.3G→0B; own builds 2.5G→1.1M; Data free
217→221Gi. Root node_modules retained; all tracked processes closed, no task port.

**NEXT TASK: owner commits the [exact chunks](diagnostics/v040-milestone/commit-plan.md)
and performs the [SIO2SD smoke](diagnostics/v040-milestone/hardware-smoke.md).**
No tag, push, publication or automatic M8 work. Older checkpoints below are
historical; their debt/readiness counts do not describe this milestone.

### M3 varied endings — OWNER-SMOKE CANDIDATE

Owner smoke **REJECTED463cdbb**: all paths became wide zigzags. Branch
`codex/m3-tune` now restores597e4e5's distinct body segments and accepted
E/N/H tempo, counts24/32, HP and fire modes. Only endings change: diagonal
side exits, upward arcs/return and mirrored tracking fan-out. The named chain
has four shape families and no adjacent repeated shape. Original row bounds
NORMAL896/1280, EASY1280/1792, HARD480/768 are restored.

Authorised C admission spread: slot*4 HPOS, bounded to48..200;43 content B,
0 new state/L2/window B, at most59 linked instruction cycles once/frame.
Content1906/1920 (14 free), window2437/2811, L2 1457/1536 plus256 protected.
No per-tick policy or scan; no-path/escort/boss behaviour remains unchanged.
All pre-terminal data bytes match597e4e5. Focused48/48 passes, including
same-state no-path comparison with main and exhaustive start-column pricing.
Actual clear/arm gaps2–4 frames; hidden entry/refill can still leave visible
gaps13–106, and tracking/crossings can coincide. No perpetual-disorder claim.

Normal gated build and generated map PASS; full suites audited A11/B0/C1
(task1671/11/6 after one stale whole-content size pin repair). Quick Spread
30465/capital-96031156; four-Light E/N/H32224/32184/32033 (zero peak increase,
344 hard margin worst); pilot NORMAL31260. Native pilot admits32, gaps2/3/3.
No VBI/DLI/miss events. Runtime release evidence remains pending.

[Current report and validation](diagnostics/m3-endings/report.md). Play ATRs:
`build/play/m3-tune/`; rebuild `node scripts/build-m3-tune-play.mjs`.
Only the owner records smoke acceptance. **NEXT TASK: owner smoke; STOP.**
No merge, push, release, tag or next roadmap task.

### Pre-v0.4.0 test debt triage — baseline merged in main4e84bc4

Main baseline 6046c0b. Full suite 1512 PASS/137 FAIL/4 SKIP before; raw after 1527/121/4. One generated-ABI fixture race repaired and full affected file rerun; audited 1528/120/4, A120/B0/C17 (line-only assertion shifts audited). 119 unit cases and all 32 native assertions remain unknown; the known preview-tool defect remains. No game source, CPU/RAM layout or canonical runtime evidence changed. The triage session reported Git metadata permissions blocking its own commits; the owner subsequently supplied this work in main4e84bc4, merged above. [Per-test classification, audit and remaining work](diagnostics/test-debt/report.md). NEXT TASK: investigate remaining unknowns and refresh milestone release evidence; no release-readiness claim.
### Pre-v0.4.0 test debt part 2 — merged baseline8da7c66

Main8da7c66 includes the accepted test-debt part2 commits; merged into this task at checkpoint5. The original infrastructure handoff reported metadata restrictions, now resolved by the owner merge. No game source, asset, layout or native predicate changed.

Nine root families cover all 120 baseline unit failures (119 former unknowns plus the known preview defect). **109 addressed**, including five obsolete tests retired with replacement coverage. Raw full suite **1625 PASS/18 FAIL/4 SKIP**; after seven §BR stale expectations and 35/35 affected-file checks, audited **1632/11/4**. No task-only failing names. Two first-assertion moves expose existing baseline collision/evidence debt and are recorded explicitly.

Remaining: eight milestone-evidence unit checks; a linked NMOS collision regression first bad 5bc8d51; the preview clipping bug (source condition first bad effe71c); and a no-kill authored-wave/fixture candidate requiring native/intent confirmation. All 32 native ledger assertions are grouped as needing fresh milestone reproduction, not cleared. [Groups, bisects, exact assertions and audit](diagnostics/test-debt/part2/report.md). **NEXT TASK: owner selects defect follow-up and milestone evidence refresh; no release certification.**

### M3-H session 2 — smoke repair OWNER-SMOKE CANDIDATE

Checkpoint6 visuals `3468204` remain OWNER-ACCEPTED. Owner smoke of the
subsequent session-finish `77cbfd1` **FAILED**: strips after level2 capital
entry and an overly fast sideways exit. That failed candidate is superseded
by this repair; no new owner acceptance is inferred.

Native attribution on main71a38a8,3468204 and77cbfd1 reproduces strips only
on77cbfd1. At trace2088 the left Bomber's offscreen Wingman escort writes
$F8/$F9 into the playfield row-pointer table ($8586/$8587, writer$37AF).
The divider copier$5700 first spreads hull codes into the corridor at
trace2357/host3228. Main and checkpoint6 do not corrupt the table.
C now clamps the escort's lower X edge48, matching its existing upper200.
No turret-shot backing, erase, renderer or scheduler code change.

Bomber exits average3 raster pixels/frame, alternating1/2 HPOS steps on
existing frame parity. Linked2,322 cases: maximum75 frames, damage/hole and
full-erase checks pass. Capital retains the2-frame Heavy-free invariant;
MEDIUM full level2 has229 empty frames before admission. Independent native
terrain audit:1,864 capital/post-capital frames, zero invalid corridor cells
or row-pointer corruption. All1,208 turret-shot restore tuples match the
normal3468204 run byte-exactly; main matches too.

Window2,302 B (+234/250 B for session2), home1,123/1,920 B; arena830,
Director324 and L2 1,290 unchanged. No new state or reserved range. Normal
computed gates pass; runtime release evidence remains pending. Quick Spread
NORMAL30,465; capital-960 NORMAL31,153 (zero timing anomalies, boss entry325).
Escort C tick+9 cycles in range/+14 at lower clamp; representative departure
updates+19/+23 moving,+18/+19 terminal versus failed77cbfd1.

Full test audit versus main: **A137/B0/C0**, candidate1512 PASS/137 shared
FAIL/4 SKIP after two focused self-resolutions; no release/full-suite-green claim.

Fresh campaign,level2 and Heavy-sector ATRs replace the failed session-finish
files under `build/play/m3h-session2/session-finish/`.
[Attribution, native invariant, test audit and delivery hashes](diagnostics/capital-strips/report.md).
**NEXT TASK: owner smoke of the repaired candidate; STOP.**

### Loop-phase resync — partial OWNER-SMOKE CANDIDATE

Branch `codex/phase-resync`, main baseline `a066098`; reference spike `a378dc2`.
Fighter-path token drain removes persistent SPACE/boss phase slip in all 84
forced injections. Every next admitted loop is synchronized, at miss-start+2
physical frames (one skipped frame). Capital retains its token and cadence.
All four no-injection controls have identical logical snapshots and 575/575
pixel-identical rasters each versus main.

**The one-mixed-raster-per-miss goal is NOT universally met.** Single/repeated
mixed totals: SPACE 1/21, capital 2/41, boss 3/31, HUD/music 0/17 (20 repeats).
This is the cheap partial recovery only; no coherent-publication redesign.
Owner smoke and acceptance are pending. [Report and recovery counts](diagnostics/phase-resync/report.md).

The 23-byte tail reuses unused boot-publication padding; no segment/old-label
movement or RAM/residency growth. Added instruction cycles 22 fighter/boss,
14 capital preserve normal polling phases. Packed content +22 B, sectors+0.
Normal build/byte gates PASS. Quick Spread NORMAL 30,465 and capital-960 NORMAL
31,153 cycles; worst 31,153, hard margin 1,415. Full npm test audited
**A139/B0/C0** after two stale packed-size pins and one concurrent-media race
were self-resolved, with focused rerun proof. Raw totals, exact tuples and
[the five added baseline failures' origins](diagnostics/phase-resync/failure-growth.md)
are retained; none of those five was fixed. Legacy release/unit debt remains.

Play ATRs: `build/play/phase-resync/campaign.atr` and `capital-480.atr`;
[SHA-256s and audit](diagnostics/phase-resync/audit.md). NEXT TASK: owner
review/smoke of this explicitly partial recovery. No automatic broader fix.


### Shot solid impact — uncommitted play build; owner commit and smoke pending

Branch `codex/shot-solid-impact`, task HEAD `8202b07`, baseline main `8c0c2ed`.
Player shots now end on the next solid island/hull cell, including a solid
spawn cell, using the existing backing read. Existing target handling runs
first with unchanged damage/score. Terrain remains intact; no impact effect.
Enemy/turret shots are unchanged. Not OWNER-ACCEPTED; the owner commits and
plays. No agent commit, merge, push or tag.

B1 is confirmed pre-existing on `5053697` and main. B2 is not reproduced in
16 bounded baseline cases (two sources, EASY/NORMAL, four modes), with zero
alive-capital early retirements or missing glyphs in 50,756 checked shot cells.
Spread diagonals explain a sparse centre column in the controlled case;
whether they explain the owner recording remains UNKNOWN.

The exact NORMAL/MEDIUM Spread route is now a permanent native gate. Its peak
is **32,792 on main →30,443 with B1**, capital peak29,528. On5053697 the same
inputs peak31,422, without a hard overrun. Three solid composites account for
3,225/3,237/3,228 wall cycles on the three failing main frames; no active
explosion or music-row advance. No shot-cap or other recovery was needed.

**Native16/16; home28/28; boot7/7 PASS**, frontend1390<=1402. Overall peak
31,444 (56 target cycles spare), capital30,152, composed30,777<=31,200;
zero native misses/VBI/DLI/shift/stale events, boss entry 325<=350. All45 boss
stress summaries equal main, lost-target maximum8473. Every linked segment
start/size is unchanged: window2068 (+0), arena827/832 (+0), Director net0.
Packed initial content12843 (+18 B), transport211 sectors unchanged. Maximum
net renderer addition27 instruction cycles/shot,135/five-shot synthetic frame;
blank/enemy fixtures0 delta. Native wall measurements include DMA.

**Full tests versus main: A140/B0/C0 after five justified B1 expectation
updates.** Raw candidate145 failures versus main140; the five corrected tests
pass focused, no second full suite. Complete diagnostic62/62 sessions per
source plus separate boot7/7: **A32/B0/C2**, the two C timing clauses cleared
by B1. No new candidate predicate. The known booster assertion has shared
exact-message ledger drift (31 exact matches/1 MOVED message), with its complete
predicate byte-identical to recorded source.18 dependent metadata groups per
side are unavailable, not passed. Strict release remains blocked by prior
unit/release debt; no green full-suite or strict-release claim. Canonical
runtime evidence and failure ledgers are unchanged.

Fresh normal play ATRs (all match native-bound hashes) are in
`build/play/shot-solid-impact/`: campaign, capital-480, capital-960. Owner will
re-check B1, B2 and Spread. [Complete attribution, gates, hashes, limitations
and exact commit paths](diagnostics/shot-solid-impact/implementation-2026-10-30/report.md).

Main includes the accepted capital increments1+0; increment2 remains parked at
`bfda36b` on `codex/capital-content-v2` and is untouched. Prior merge evidence:
[capital delivery](diagnostics/capital-content-v2/merge-2026-10-28/merge-ready-8763397.md).

### M3-H session 1 — OWNER-SMOKE CANDIDATE

**OWNER-SMOKE CANDIDATE.** H1–H9/H15 implemented on `codex/m3h-step1`;
owner play and acceptance remain pending. [Audit and smoke checklist](audits/2026-10-27-m3h-step1.md#eighth-continuation--native-main-audio-proof-and-amendment-5),
[checks/artifact hashes](diagnostics/m3h-step1/continuation8-checks-summary.json).
Main baseline `8e1dface`; eighth continuation starts at `e4893a7`.

Raiders descend on alternate frames with unchanged pursuit. Raider armour is
WaveDef bit 5, with authored holds, surviving-hit dodge and 2/2/3 HP; assault
stays 1/1/1. Bomber 4/4/5 HP, flash luminance 4, authored hold and flight-hit dodge;
charge brightness publishes immediately. Armour uses existing Raider art;
second sprite and stamped damage holes remain session 2. Compiler/data and
EN/PL movement docs are updated. Level 1 flags remain
`08 08 01 80 00 88 18 08 00`, motion $00; escort loops keep bits 6–7.

Option A plus A2: H2 is appended ASM in record 8, H9 spawn is in the window;
the 9-byte profile table moves from arena to window. Arena **827/832** (5 free),
window **2,065/2,811 usable** (746 free), H15 **13/14** bytes. Records 1/7 remain
**44/6 sectors**, record 8 **14** (+3), records 9/11 unchanged sizes. Initial
content **12,825/13,652** (101 initial sectors), total transport 214 sectors;
L2 **1,250/1,536 usable**, 286 free and 256-B reserve untouched. Level images
stay 2,048 B. No CODE/RODATA/STARFIELD/ENTITY_CODE byte change versus baseline.

The sampled capital ceiling is **30,025**, owner Amendment 5 (2026-10-27).
Audio code is byte-identical to main; native main with recorded mutable
world/audio state reproduces 30,025 exactly, all 23 segments matching. Changed
kill/hit timing places the capital-shell impact on a two-note music row.
[Proof](diagnostics/m3h-step1/continuation8-audio-summary.json),
[amended frame-peak contract](decisions/2026-10-27-frame-peak-split.md#sampled-capital-ceiling--owner-amendment-5-2026-10-27).
The ordinary 31,500 target, fence 500 and all other hard gates remain unchanged.
Future capital content must budget 29,128 non-audio +1,187 audio = 30,315,
then measure its own DMA alignment. Early Heavy departure/admission cutoff is
[future capital-content work](plan-realizacji.md#capital-content-spike--measurement-prerequisites-2026-10-27),
not implemented here.

Fifteen native routes /**59,538** iterations PASS: worst **31,432**, capital
**30,025**, minimum fence **3,441**, all boss entries **325/350**. Heavy 13,473
rows, peak 30,923; 60 spawn rows, minimum fence 3,441, none below 1,100; zero plane
mismatches. H4 is only at successful Heavy admission. The guest is byte-identical
to 81b1e26, preserving every boss-stress composition's **zero delta**, maximum
**8,473**, and the 720 SPACE fixtures' zero CPU delta. Assault mean 1,060.331
(saving 485.669), maximum 1,198; reset deltas +63/+65/+75 by profile on every
difficulty, H2 call/return 12 cycles; no tolerance overshoot.

Normal build PASS with stale release evidence pending. Focused **60+19+2 PASS**.
Menu **604/650** (patched-SIO mode matching the handoff). Native authored level 2
full route: 8,950 iterations, peak 31,291, fence 3,752, Bomber holds and armour;
sector 5 start: 4,565 iterations, peak 30,767, fence 3,671, armoured stop. Zero plane
mismatches on both. The level 2 wrappers retain three boss-only no-subject
clauses because level 2 has no authored boss; their scoped feature/PAL checks
pass, and the wrappers are not labelled overall PASS. No release evidence,
full npm test or release build was run. Release build will fail until evidence
is refreshed; no trace hashes were repaired by hand.

Smoke ATRs under `build/play/m3h-step1/`: **campaign.atr**, **level-2.atr**,
and **heavy-sector.atr** (level 2 sector 5 shortcut). Absolute launch commands,
full SHA-256s and the charge-brightness check are in the audit. Keep the disk
mounted for menu returns. Real hardware must confirm both Heavy planes.

**NEXT TASK:** owner smoke of M3-H session 1. No automatic session 2,
capital-content implementation, release, push or merge.

### Siege Spine nacelle link B3 — OWNER-SMOKE CANDIDATE

Continuation of `2c06453` on `codex/spine-nacelle-link`; main `7fe9040`
(phase-resync) merged as `4d3c691`, without rebase. B3 art/production code
unchanged. Owner approved regenerating the four Spine generated memory-map
rows; main's hand-written text is preserved. Sole docs-ledger merge conflict
retains both debt sets. No code/asset/script/test conflict occurred.

Normal campaign/direct/960 builds pass computed gates; B3 focused 6/6 and
memory-map 3/3 PASS. Full-suite audited diff **A137/B0/C0**; candidate 1,486/1,623 PASS, 137 shared
recorded failures. Four transient main generated fixtures pass isolated rerun.
Three quick native frame checks pass: Spread NORMAL 30,465, capital-960
31,319, Siege Spine 30,369; worst 31,319, 1,249 below the hard gate. Zero
misses/VBI/DLI anomalies. Entries: capital-960 325, Spine 344 <=350 host frames.
Spine bot-completion clause is shared with fresh main (main peak 30,372):
neither reaches the chain in its host-frame limit. It is recorded debt,
not evidence of owner acceptance or completed bot fight.

Against main: resident/range allocation delta 0; R3 F code +30 B (159 B
free); meaningful charset +112 B, 122 codes (48 B free), disk +1 charset
sector. Initial packed content 12,865 B, initial transport 211 sectors,
ATR 133,136 B on both sources. Stale release evidence remains pending.

Rebuilt play ATRs: `build/play/spine-nacelle-link/campaign.atr` and
`spine-direct.atr`. [Current audit, full hashes, launch commands and owner
smoke checklist](diagnostics/spine-nacelle-link-refresh-2026-10-30/report.md).
**NEXT TASK: owner smoke, then owner's merge decision.** No release,
merge into main, push, tag or next roadmap work. Not OWNER-ACCEPTED.


### L2 audit fixes — OWNER-ACCEPTED

Owner smoke **PASS**, 2026-10-26, on the fixed L2 candidate built from
`1551cf0` (`1551cf0263ff11f73877b449009a2e49e07e0f51`), campaign ATR SHA-256
`ad4e51694af3a74bbf7c01c2790836933982f48c64190e9e9bcaa08f51edaca6`.
L2 is **OWNER-ACCEPTED**. Earlier smoke of `b2b38ff` passed on 2026-10-25
("generally OK"). Report `668f692` merged
unchanged in `66f53b9`. L2-01 fixed `52ee66b`, L2-04 `c77ebba`, remaining
code `cba50fd`. [Audit ledger](audits/README.md), [results](plans/l2-phase-module.md#audit-fix-results--owner-smoke-candidate-2026-10-26),
[evidence and all test results](diagnostics/l2-audit-fixes-2026-10-25/).

Owner requirement: losing a life is not a capital exit. DYING/respawn keep
the checked image valid. Boss install, GAME OVER, pause-quit, level teardown,
RESET/warm start and every L2 load head invalidate/disarm. Checked load + INIT
alone validates; invalid START GAME returns to the checked reader. Brake
arms only in a capital; resident contact gate enters L2 only in states 0–4.
L2-04 uses 32 new B, L2-02 uses 31; capsule scaling and generated ABI use 0.
No protected reservation or new per-frame page crossing. Death/capital exit
snap to normal intentionally; release ramps; capsules track half world speed.

**12 routes /47,326 frames**, 480/960 ×E/M/H ×flight/contact and
brake/contact: **10 frames exceed 31,500** (previously 10), peak **31,598**
(previously 31,598), maximum target excess 98. Hard gate 32,568: **970 cycles
margin**; physical 35,568: 3,970. Minimum publication fence **4,977**, capital
peak 17,660; zero missed frames, extra VBI boundaries, DLI errors, shifted
phase rows, world/hull clock mismatches or stale L2 accesses. Every route
reaches universal phase 968. Broadened lifetime checks PASS at both lengths,
through boss install and all real exits (8/8), including capital death and
respawn with validity retained.

SPACE CPU vs main `19b1464` is **−2 cycles in all 720 identical full-loop
fixtures**, per-Light predictor delta 0. Boss stress all 20 deltas 0, max 8478
≤8,500; entry 325/340/340/344≤350. Four native boss→summary→menu→START GAME
reloads and post-boss pause PASS. Cold/RESET/130XE/forced-restore boot 7/7.
Focused edited gameplay files 98: 86 PASS/12 pre-existing FAIL, all matched
fresh main by name and first assertion; generated map 3/3, observer tools 4/4,
reuse rejection 1/1, regional Q-S4 checks 3/3. All 13 boss-runtime results:
12 PASS, "the win" pre-existing FAIL. No gate/assertion relaxed. Normal
build passes computed gates with expected stale release-evidence warning.

| Resource | MEASURED used / capacity B | Free B |
| --- | ---: | ---: |
| L2 `$1900–$1D39` | 1082 /1792 | 710;256 reserve intact, 454 otherwise free |
| C sector | 244 /248 | 4 tail +54 reclaimable pinned padding |
| Reader / summary | 1529 /1536;1792 /1792 | 7 /0 |
| MAIN Light | 1196 /1213 | 17 |
| Director high / C arena | 634 /645;818 /832 | 11 /14 |
| ENTITY_CODE / HYBRID_C_EXT / A2 | — | 5 /24 /19 |
| Initial content | 12,825 /13,652 planning gate | 827 |
| Boot/chunk transport | 211 sectors | +1 vs main |

Physical linked delta vs pre-audit `b2b38ff`: resident+3 B, L2+19 B; remaining
new meaningful bytes reclaim padding/slack. Summary is full: future M4 grade/
next-level work needs room or relocation. Dock 352+bonus 128 are ESTIMATES,
26 B beyond current nonreserve space; reserve stays unspent. Art01/03/05 in
both colours, zero new glyph slots and §BW.7 placement defaults remain.
Normal build is not release certification. Owner smoke PASS is recorded in §BW.8.

The six accepted candidate ATRs were built from `1551cf0`; their SHA-256 and
build provenance remain in `build/l2-owner-smoke/candidate.json` (campaign,
960-row capital and R1/Citadel/Spine/Bastion direct starts). The owner authorizes
normal branch build, `--no-ff` merge into main, normal main build and push.
No release or next roadmap item is authorized by this handoff.

**Open before M3-H:** the frame-split candidate resolves the five steady-state
target excesses and natural-entry hard-gate failures; owner smoke is pending.
See the current worst-frame checkpoint above.

**NEXT TASK:** see the current OWNER-SMOKE CANDIDATE section above.

### L1 window levers — OWNER-ACCEPTED

Owner smoke **PASS**, 2026-10-25, on the fixed L1 candidate built from
`b6a412a` (`b6a412aba3aaa578b07d14a497f5bac0f0ca460a`), campaign ATR SHA-256
`410652973ed76f0033f0fbff84c17a484104f95ff97cbcc1d9eff9e6cb996ae7`.
L1 is **OWNER-ACCEPTED**. The owner authorizes the normal branch build,
merge into main, normal main build and push; no release. See
[§BV.6](owner-decisions-2026-09-11.md#bv6-audit-fixes-and-owner-smoke) and
[the fix evidence](diagnostics/l1-audit-fixes-2026-10-24/).

The complete Light composite (including resident pause markers) remains at
`$3643-$3AEE`, with **17 B** MAIN slack and the retained 46 B at `$3615-$3642`.
The checked menu run is exactly `$0C00-$117F`, re-read on every MAIN MENU and
GAME OVER entry. **The game disk must remain in the drive at every menu entry.**
GAME OVER followed by MAIN MENU performs two checked reads. README/how-to-play
follow-up line (EN + PL): “Keep the game disk mounted when returning to menus” /
“Pozostaw dysk gry w napędzie podczas powrotu do menu”.

The shared native fixture now preserves the checked packed Light hold and
runs the real bitmap-unpack/publication path; per-harness Light/STARFIELD
injections are removed. Compressed ENTITY_CODE pads restore its pre-L1
per-frame addresses. Exact assertions cover **12,829 B** initial content,
**17 B** MAIN slack and the actual **712-719** lance/page-2 read. Failure paths
halt red at boot or drop the abandoned menu return address before retry.
The boot observer phase guard rejects transient stage-2 PC matches; the
loader-to-gameplay handoff assertion remains strict.

Normal build and computed gates pass, with expected pending release evidence.
Initial content is **12,829 B** (+34 B against pre-audit L1; **823 B** planning
slack), **101** initial sectors, **210** occupied boot/chunk sectors and DFMC
**11/11**. The complete moved per-frame routine audit adds **zero** branch
page crossings. The identical level-2 route on `a3c8e47` and fixed L1 is
**31,517 cycles**, delta **0**: 17 above the 31,500 target, 1,051 below the
32,568 hard gate; zero misses, extra VBI or DLI anomalies. Patched-SIO cold
menu is **598/650 frames**; standard-SIO cold **1,384**, menu-entry added
**41/50**. Boot smoke passes cold, RESET, 130XE and forced capital restore.

Restoring ENTITY_CODE uses **405 raw B** against pre-audit L1, returning its
resident use to clean main's **3,161 B**; its free tail is **5 B** (was 410 B).
No state/reservation grows. The single full run was **1,459/1,566 pass, 107 fail**. Targeted clean-main
comparison and focused repairs leave **81 pre-existing failures, zero new**;
26 full-run failures are cleared. The audit's four pre-existing failures were
only its fixture subset. All edited test files, including `boss-runtime`, are
reported in the evidence; its real 8-sector read passes, separate old summary
failure remains. All reachable boss stress deltas are **0**, maximum **8,478**;
entry **325/340/340/344**. These checks do not certify release readiness.

Window use stays **1,656 B**, with **1,155 B** at `$B478-$B8FA` freed for M3-H
and `$B8FB-$B8FF` reserved. M3-H's **32-B** buffer stays `$549E-$54BD` with no
consumer; initialise it after boot. L2's `$1900-$1FFF` belongs to slot D /
boss-death during boss phases and must be re-read at level start.

Order: **L1 → nacelle spike (GIFs + trace) → L2 → M3-H → M3 → M4 (12 levels,
4×3) → rest of M6 (dock, weapon roles, demo) → systems freeze → M7 (asteroid
sector from data, boss scalar variants, 12 levels) → M8 → M9**.
L2 is the 1 792-B fighter/capital module at $1900–$1FFF, loaded at level start,
overwritten by boss install and reloaded by M4. The 5 B at $B8FB remain reserved.
Capital Lights are optional M7 work after a one-Light proof, outside the base
plan. Citadel's region-2 versus final-R4 placement stays open before M4.

NEXT TASK: see the current L2 audit-fix checkpoint above.

| Current L1 resource | Linked use / limit | Free |
| --- | ---: | ---: |
| Initial content, planning STOP | 12,829 / 13,652 B | 823 B |
| Initial content, physical | 12,829 / 13,684 B | 855 B |
| MAIN holes, including 46 retained B | 1,242 / 1,259 B | 17 B |
| Light record 9 (including pause markers) | 1,196 / 1,213 B | 17 B |
| BASIC window `$AE00-$BBFF` | 1,656 / 3,584 B | 1,928 B total; 1,155 B unreserved below the lance |
| `PROJECTILES` damaged-body reservation | 32 B at `$549E-$54BD` | 38 B tail |

### Citadel gravity colour — OWNER-ACCEPTED

Owner smoke PASS on `0989f17`, 2026-10-23, §BT; branch
`codex/citadel-gravity-color`, baseline `6dae5a6`.
The well uses M3 / capsule gold COLPM3; a Citadel-only first-frame initializer
clears remembered SPACE LIFE before the first visible column. Capsule,
breakup, HUD and lance code are unchanged. Slot F region 2 (Citadel) uses
429/512 B: +23 B, **83 B free**; +27 cycles
once, no recurring overhead or resident/window/DIRECTOR_RAM growth.
Citadel stress L4/L5 **8112/8447**, unchanged; native entry **340/350 frames**.
Normal build PASS with expected pending release evidence. Other boss regional
payloads are byte-identical. Shared header changes only Citadel's checksum.
[Plan](plans/citadel-gravity-color.md),
[evidence and known pre-existing test failure](diagnostics/citadel-gravity-color-2026-10-23/README.md),
[five candidate ATRs](diagnostics/citadel-gravity-color-2026-10-23/candidate.json).
Owner confirms gold from fight start after collecting LIFE in the last SPACE,
gold while the ship is lance-ready green, and unchanged pull/collision and
capsules. Gold reads as a small sun. Distinct capsule colours remain backlogged
below. Campaign ATR SHA-256:
`05b9e5b7a96115b8eed303b8df38b5090c76bb6b25e11500b53af1ec49ab48a7`.

### Normal build / release evidence policy — §BR

Owner decision 2026-10-23, Session: Codex; branch
`codex/build-release-evidence-mode`, based on main `8e1f6bf3`.
`npm run build` passes computed gates and warns about stale runtime evidence;
`npm run build:release` (`--release`) keeps binding and external release gates
fatal. The packager invokes the strict build even when called directly.
Pending evidence is explicit in the manifest; stale report timing is never
attached as current measurements. All computed CPU/frame, DMA-on, fence,
block-size, window, boss-entry and disk gates remain unchanged and fatal.

Branch verification: normal build PASS with a warning naming both boot.bin
and ATR, evidence commit `b3b8e466` and "release build will fail". Release
build FAIL as required at `Runtime wall trace binding mismatch for
void-strike-65-boot.bin`. Ten focused evidence-policy tests PASS, including
strict release rejection and packager failure before ZIP creation. Every
manifest field outside build/evidence metadata matches the `8e1f6bf3`
baseline. No game, ASM, data, linker or wall-trace-validator change.

Campaign ATR remains byte-identical:
`b282f1a86ec2b103f5ba5d0b2c07f3c927a3514be6f3bfbd721bd1ca61042034`.
No owner smoke is needed for this tooling/docs change; the owner authorizes
merge/push after these checks and one passing normal build on main. The four
validator repairs and full release-evidence chain remain deferred in KNOWN
DEBT below; no long trace or full tests run in this task.


### Capsule boss-stress recovery — OWNER-ACCEPTED

**OWNER-ACCEPTED**, owner smoke PASS on `421f5b6` (2026-10-22): forced LIFE
in the last SPACE sector, torpedoes losing their targets mid-flight and boss
ordinary pickups all passed. Implementation `7a61e89`, branch
`codex/boss-stress-capsule`, from main `36de308`; journal [§BP](owner-decisions-2026-09-11.md#bp-boss-sectors-bypass-life-selection-2026-10-22).
No gameplay-policy change: the once-only boss install points the
shared pickup spawn's tail JMP at the existing ordinary rotation, bypassing
LIFE selection; START GAME restores both operands. C retains all LIFE policy.
No new state or per-frame/per-spawn phase check. Plan committed before code:
[capsule stress recovery](plans/m6-capsule-stress-fix.md).

**Full four-region boss stress certification redone after §BO and the capsule
fix**; all reachable states pass, rule-(B) clashes zero.
Native 6502 cycles; each cell shows maximum (lost-target arrival):

| Case | Stage 1b | main `36de308` before fix | Accepted fix | Margin to 8,500 |
| --- | ---: | ---: | ---: | ---: |
| R1 L1 | 7,592 (7,565) | 7,712 (7,684) | 7,596 (7,568) | 904 |
| Citadel L4 | 8,109 (8,109) | 8,228 (8,228) | 8,112 (8,112) | 388 |
| Citadel L5 | 8,444 (8,444) | 8,563 (8,563) | 8,447 (8,447) | 53 |
| Spine L7 | 8,190 (8,186) | 8,191 (8,186) | 8,191 (8,186) | 309 |
| Spine L9 | 8,445 (8,440) | 8,446 (8,440) | 8,446 (8,440) | 54 |
| Bastion L10 | 8,477 (8,473) | 8,478 (8,473) | 8,478 (8,473) | 22 |

SPACE maximum CPU **15,116 -> 15,116** (DMA off); ordinary SPACE spawn
**192 -> 180**, boss spawn **76 cycles**, stage 1b +3. Install adds 24 cycles
once with DMA off. DIRECTOR_C_LOW **203 -> 214/245 B**, **31 B free**;
window end **$B8FB**, all **5 B reserved**; initial content **13,572 ->
13,569 B**, **83 B planning slack**; DIRECTOR_RAM **643/645 B** unchanged.
Lance **757/768 B**, page 4 **250/256 B** unchanged. Boss install **383/384 B**
(1 B free); summary **1,775/1,792 B** (17 B free), display list still **$0B58**.
Safe residency margin **1,863 -> 1,852 B**; no reservation changes.

Candidate build passes; 23 focused capsule/restore/map/R1 stress checks pass.
Four short native ATR entry checks: **325/340/340/344 host frames**, maximum
DMA-on **28,116**, minimum fence margin **12,363**, zero misses, extra VBI
boundaries or DLI errors. These entry checks do not regenerate release evidence;
the pre-existing stale runtime-evidence binding remains deferred under §BM.
No full npm test, broad trace suite or ledger changes.

Campaign ATR SHA-256
`3100d2fd504025b4fa44fc64815e5e9538f4dce863ce4a8798b441c863a48fcb`.
[Measurements, instruction attribution and smoke checks](diagnostics/m6-capsule-stress-fix-2026-10-22/README.md);
[campaign and four boss ATRs, hashes and commands](diagnostics/m6-capsule-stress-fix-2026-10-22/candidate.json).
The boss-stress debt below is fixed and owner-accepted. Owner authorized the
`--no-ff` merge into main and push; no release. NEXT TASK: await owner direction.

### M6 stage 1c — lance fire-only-with-lock (§BO), merged

**OWNER-ACCEPTED**, owner smoke PASS on `aeaf440` (2026-10-22), merged from
`codex/m6-lance-lock` with the owner-authorized `--no-ff` merge. At full charge
an empty reticle waits while held; first lock fires, release cancels and keeps
the lance. Spine field wait and ordinary-fire lockout passed owner smoke.
`lance_charge = 50` persists during the wait; movement parity uses the existing
frame counter. No new state byte; zero page remains `$B6–$C3`. Straight-launch
setup removed. Plan: [stage 1c](plans/m6-void-lance.md#stage-1c--fire-only-with-lock-bo).

Resources: lance **757/768 B** (−6 B), page 4 **250/256 B**, window end
**$B8FB** (5 B reserved), initial content **13,572 B** (80 B planning slack),
DIRECTOR_RAM **643/645 B**, DIRECTOR_C_LOW **203/245 B**. Bastion measured
maximum **8,478 cycles** (22 margin); §BO R1 maximum **7,712**. Candidate build
passed and all 34 focused lance tests passed; no new full certification.
ATR SHA-256 `ce0167bba2be5c9ff1ab2c6e770aec7e16c0876479e5860497b2efea66700272`.

**Boss-stress debt fixed in `7a61e89`**, owner smoke PASS on `421f5b6`
(2026-10-22, §BP). Citadel L5 lost-target **8,563 -> 8,447** (53 margin),
R1 maximum **7,712 -> 7,596**, Bastion **8,478** (22 margin). Full four-region
boss stress certification was redone after §BO and this capsule fix; see the
accepted table above. The `b2261c9` stress regression no longer blocks release;
pre-release runtime-evidence regeneration remains due under §BM.
[Cause and measurements](diagnostics/m6-capsule-stress-fix-2026-10-22/README.md).

### Repository HEAD

Owner-accepted L1 checkpoint: fixed candidate `b6a412a`, owner smoke PASS
2026-10-25 (§BV.6). Audit report merged unchanged in `f84b1fd`; runtime/fixture
fixes `80b2f94`, follow-up fixture/assertion repairs and complete evidence
`9cf46ef`. Owner-authorized merge into main and push follow passing normal
builds on the branch and main. Verify current Git for the resulting HEAD.
The candidate provenance remains in `build/l1-owner-smoke/candidate.json`.

**The roadmap 4.6 step-2 data-driven Director is `OWNER-ACCEPTED`** (owner
smoke PASS **2026-09-29**, on XEX `3c0aaea1…` / ATR `0d0d9ba9…`; section
"Roadmap 4.6 step 2 — the Director reads the level image" below). The Director's
schedule is the level image now, six named schedulers are retired, level 1 is
authored to the row step 2 measured, and transport FALLS — boot **107** unmoved,
total 209 → **208** sectors, initial block 13,652 → **13,634 B**. Its evidence
is regenerated and bound, and the default build links against it.

**The roadmap 4.6 step-1 JSON level compiler is `OWNER-ACCEPTED` too** (owner
smoke PASS **2026-09-23**, before it was merged; section "Roadmap 4.6 step 1 —
the JSON level compiler" below). Levels are authored JSON now and the level image
grows 8 → 13 sectors to carry the three LevelDef pages; at step 1 **the runtime
read none of them yet**, and every gate was unmoved — worst fence margin **991**,
DMA-on maximum **31,349**, boot **107** sectors, ATR menu **603** with all three
warn frames intact. Step 2 above is what made the runtime read the image, and it
supersedes those four figures.

**Owner decision, 2026-09-30: the game ships as the ATR only; the XEX is not
released.** Section "ATR-only build" below.

**Owner decision AM, 2026-10-12: the boss entry's limit is 280 host frames
(was 250), in every task from now on.** The boss loading screen now shows the
title and the loader bar, and the banner (decision AL) will load first later;
S5-3 / S5-4 and the M6 torpedo need the headroom. The S5 rule "more than 65
sectors is a STOP" is replaced by the 280-frame limit: the sector count is
reported, the frames are the gate. The gates in
`tests/runtime-wall-trace.test.mjs`, `scripts/runtime-wall-trace.mjs` and
`tests/slot-f.test.mjs` moved with that reason (an approved gate change, not a
pin). Journal §AM. **Superseded by decision AV (2026-10-16): the standing limit is 300 host frames**; the gates moved again in feat/boss-art (journal §AV).

**Boss art rule (fix/boss-polish, owner answers of 2026-10-12):** every damage
stage of every destructible boss module - intact, cracked, broken, open looks
included - must contain clearly visible colour-3 pixels (COLPF2, or COLPF3 in a
bit-7 cell), or the b3 hit flash (bit 7 toggled) does not show on that stage.
Region 1's plates were redrawn for it (plan `boss-polish` §10). **Slot E after
b3:** 358 B of code, 3 sectors, 373 of 576 B RAM; the M6 torpedo's ~200 B does
not fit beside it with its own state, so M6 needs another home or a smaller
torpedo (candidates with free bytes: plan `boss-polish` §10.4).

**Licensing (2026-10-01):** code and engineering docs MIT ([LICENSE](../LICENSE)); game content and the ATR as a whole CC BY-NC-SA 4.0 ([LICENSE-ASSETS](../LICENSE-ASSETS)); the names and logos are reserved; tools, AI-generated and unknown-origin images in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md); `package.json` `(MIT AND CC-BY-NC-SA-4.0)`.

**Current budget direction:** the [2026-10-23 audit](audits/2026-10-23-memory-cycles.md) §A5/§A6 and owner §BU supersede the cumulative forecast below.

**Resource budget to 1.0 (2026-10-01, `OWNER REVIEW CANDIDATE`, planning only, no artifact byte changed):** [plans/budget-1.0.md](plans/budget-1.0.md) — the inventory, what M2–M9 each spend, the first shortfall (the `$AE00` window at M5, the boss), the priced levers and the owner decisions with their latest milestone.

**Current next steps:** follow §BU.8 above; the 2026-10-02 order below is historical and superseded.

**Road to 1.0 — order synced (2026-10-02, `docs/plan-realizacji-sync`, docs only, `OWNER REVIEW CANDIDATE`):** [plan-realizacji.md](plan-realizacji.md) §0 records the owner's order of 2026-10-02 — showcase (next task, not yet done, includes recapturing the screenshots from the ATR) → Heavy break-up rotate gate (built) → M5 boss → M4 campaign loop → M3 + M3-H → M6 → M7 → M8 → M9; M5 before M4 supersedes the order in [plans/m3-waves-heavy.md](plans/m3-waves-heavy.md) §6.3.

**Showcase from the ATR — done (2026-10-02, `docs/showcase-atr`, media and scripts only, `OWNER REVIEW CANDIDATE`):** [plans/showcase-atr.md](plans/showcase-atr.md). The README opens with a 14-s gameplay GIF of level 1 recorded from the ATR (`npm run showcase:gif`, 384,732 B) and a PAL timing chart of the worst fence margin and the DMA-on maximum at 14 cited milestones (`npm run showcase:chart`); all nine gallery frames are recaptured from the ATR (`npm run showcase -- --capture`), so `chore/showcase-recapture` is done and the recorded `github-showcase` failure is cleared ([recorded-test-failures.json](recorded-test-failures.json)). The Blockade Breaker concept art is a README link now (owner decision 2026-10-02, the 4 MB README image budget). ATR and boot image byte-identical to `main` `c0d13c9`.

**Contact scenario redesign — done (2026-10-02, `chore/contact-scenario-redesign`, harness and evidence only, `OWNER REVIEW CANDIDATE`):** [plans/contact-scenario-redesign.md](plans/contact-scenario-redesign.md). The recorded contact failures hid four stacked faults — scenarios ending before level 1's capital sector (a), a capture oracle still requiring the P0/P3 pair retired in `800322b`, a 32-frame capture window leaking into a 16-frame clause, and a hitbox clause in the coordinates production left in `4753399` (all b). Recorded clause failures 3 → **1**: both `capital-contact-*` sessions pass; new session `lower-playfield-allied-contact-atr-hard` gates the lower-row contact raster; `lower-playfield-hostile-contact-atr-hard` stayed recorded (a) until M5 (owner decision Q1) - **closed** in M5b-S4b by retirement and replacement (`lower-playfield-laser-contact-atr-hard`, `removed_2026_10_06` in [recorded-gate-failures.json](recorded-gate-failures.json), whose active list is empty; the m5 audit's addendum M6, 2026-10-19). Worst fence margin 1,439 and DMA-on maximum 31,133 unmoved; `npm test` 910 tests (+2); ATR and boot image byte-identical to `main` `c59e28a`.

**M5 — the loading platform (M5a) and the boss (M5b) — plan (2026-10-03, `docs/plan-m5`, `OWNER REVIEW CANDIDATE`, planning only, no artifact byte changed):** [plans/m5-loading-boss.md](plans/m5-loading-boss.md). Owner decisions of 2026-10-02 recorded: M5 = M5a (code overlays loaded from disk at transitions, a fast SIO loader with automatic fallback) then M5b (the boss on it); `v0.2.1` is the checkpoint before the loading rework, `v0.3.0` ships after the whole of M5. The boss becomes an **overlay** in the capital-phase code's range (3,795 B of `BROADSIDE` run only while a hull is on screen) and costs the window ~170 B of hooks instead of 1,368: re-priced in the new order the window ends M6 at −38 B budgeted before any lever (was −1,238). Three probe measurements on the binding replay: one HSCROL band row above the fence −90 of margin (the budget's 72 was an instruction count), a third DLI −174, the one-Light boss frame clears GO only with the world scroll stopped in the boss sector (owner question Q1). Six sessions, the wish list (items 14–25) priced with nine recommended, owner questions Q1–Q17. **Amended 2026-10-03 with the owner's decisions on the level-summary screen** (plan §1.3, §4.8): the transition becomes a stats screen in the region's look with the region's music, loading behind it at standard speed (post-boss transition 37 sectors ≈ 2.8 s emulator MEASURED rate, ~5.6 s on a 1050-class drive ESTIMATE, against a recommended 3-s minimum display); its code lives in the splash RAM `$0500` read once per session, its art is read first; the stat counters cost the window 44 B and the initial block 0 B by design (the shots-fired hook is Q13); the letter grade and the per-level best (one save record with the high-score table, direct-SIO write) are priced with it; the fast loader becomes an optional later session. **Every owner question is answered (plan §1.4, 2026-10-03):** the boss sector stops the world scroll, 8-row band, restore variant (b), the frontend overlay deferred, speech dropped, the shots counter as a per-frame window scan (+60 cycles on every frame; the initial block keeps its room for M6's hooks), the personal best with the summary session under disk-write safety rules, the wish list accepted as recommended. End of the road (M5 → M4 → M3 → M6 with the accepted items): window −610 B budgeted / −364 expected before levers; the four remaining levers (`STARFIELD` tail 309, arena 95, pins 15, `LEVEL_BUFFER` 16 → 15 at 128) give 547, so −63 budgeted / +183 expected; the attract mode (240) gives way first if the measured figures are short at M6. Initial block after M6: 1 … 19 B to STOP. ATR and boot image byte-identical to `main` `7ccd57e`.

**M5a-S1 — overlay slot A, the capital vector table and the run read — built (2026-10-03, `feat/overlay-slot`, `OWNER-SMOKE CANDIDATE`)** (section "M5a-S1 — overlay slot A" below; plan [plans/m5-loading-boss.md](plans/m5-loading-boss.md) §4.9). The capital phase's code is contiguous in `BROADSIDE` and its first 2,048 B are slot A; every resident call into the capital group goes through a 12-entry table in the window; the sector reader reads named runs at `$A006` and restores slot A at START GAME after an overlay (restore variant (b), forced in the boot smoke); the AI pool is four lines from `assets/`. No visible change and gameplay frame-identical to `main` in all 61 trace CSVs. Owner decision 2026-10-03: the table's measured cost (worst fence margin 1,439 → **1,391**) is accepted, this session's floor 1,350; Probe B (+207 for +42 B of window) is recorded as a reserve lever. Initial block 13,621 B and transport 107 / 102 / 209 unchanged; ATR `84c7af52…`.

**M5b boss redesign — plan (2026-10-04, `docs/plan-m5-boss-combat`, `OWNER REVIEW CANDIDATE`, planning only, no artifact byte changed):** [plans/m5-loading-boss.md](plans/m5-loading-boss.md) §5.13 (owner decisions A–G in §1.6): the layered fight of [boss-concepts.md](boss-concepts.md) and the S3 core boss as a second style from one engine as data (cover groups, damage stages, sparks, band flash, hit tick, pulse and salvo fire through the hostile pool, nozzles, emitter slots by tier, the last-weapon defeat rule); MEASURED on a probe build: slot A cannot grow and cannot hold the engine with the lasers, so the C controller moves to a slot C in the low-RAM claim `$0C00-$18FF` with a region charset of its own; the worst probe boss frame (stand-in lasers, pulses, no escort) 7,339 over GO, DMA-on 29,305; sessions S4a-i / S4a-ii / S4b / S5 replace S4 / S5; owner questions Q-B1–Q-B8 (the region → style mapping, the art format, HP per kind, the hit sound, the low-RAM claim, the native pin 3,500 → 7,000, absorbed hits, the entry length). ATR and boot image byte-identical to `main` `d586228`.

**Region 1 as the layered fortress, the fight's feedback and fire — built (2026-10-05, `feat/boss-fortress-r1`, `OWNER-SMOKE CANDIDATE`)** (section "The fortress session" below; plan §5.15): owner decisions H–K after the S4a-i smoke (plan §1.6) and the owner's answers to the Phase A design (§5.15.6). Level 1's boss is the layered fortress **Blockade Breaker** — ten plates as the hull's face, four pulse cannons recessed behind them (one in an open bay, firing from the first frame), the emitter slot capped until the lasers; the S4a-i core boss stays in the engine as the Bastion fixture. Every hit reads (spark or deflection, one-frame band flash, channel-3 tick, high-contrast stages); a destroyed module disappears (owner decision L after the smoke: background below the hull, a plain cavity inside it, no rim); the boss fires pulse shots through the hostile pool; nozzles at both ends; one module drawn a frame; S4a-ii's scope included. Worst fence margin 1,370 and DMA-on maximum 31,237 unchanged; boss frames 12,523 / 28,457; the fights 36.9 / 47.1 / 71.1 s (EASY / MEDIUM / HARD, bot), lives lost 0 / 0 / 0; the entry 48 sectors, 184 host frames (EMULATOR); initial block, window, reader, `$0500` 0 B; ATR `af0180b3…`.

**M5b-S4a-i — the layered boss engine — built (2026-10-04, `feat/boss-engine`, `OWNER-SMOKE CANDIDATE`)** (section "M5b-S4a-i" below; plan §5.14): the owner's answers Q-B1–Q-B8 recorded (plan §1.6); level 1's boss is the S3 core boss rebuilt as style 2 in the layered engine (cover group, four damage stages, the defeat on the last weapon, armour optional, HP ×¾ / ×1 / ×5⁄4); the controller in slot C `$1000`, the band in its own charset at `$0C00` (the claim `$0C00-$18FF`, Q-B5); PNG drafts converted by `scripts/boss-assets.mjs` v2 and previewed by `npm run boss:preview`; region 1's art agent-drawn (decision G). Worst fence margin 1,370 and DMA-on maximum 31,237 unchanged; boss frames 13,493 / 28,079; the entry 38 sectors, 146 host frames (EMULATOR); initial block, window, reader, `$0500` 0 B; ATR `82113495…`.

**M3 wave paths and M3-H Heavy package — plan (2026-10-02, `OWNER REVIEW CANDIDATE`, planning only, no artifact byte changed):** [plans/m3-waves-heavy.md](plans/m3-waves-heavy.md) — native measurements (a held Raider saves 485 cycles; the decided descent rule returns 467 per frame with two Raiders live), the two Raider kinds and the damaged look, and three implementation sessions. Owner decisions taken 2026-10-02 (its §8.1): the sessions wait until after M4 and M5, and the rotate-gate fix for Heavy break-ups (its §9) is a standalone task that runs before M4 — **built, owner-smoked, merged and released as `v0.2.1` (`OWNER-ACCEPTED`)** (section "Heavy break-up rotate gate" below): worst fence margin 788 → **1,439**.

**Gameplay variety before the systems freeze — plan (2026-10-08, `docs/plan-gameplay-variety`, `OWNER REVIEW CANDIDATE`, planning only, no artifact byte changed):** [plans/gameplay-variety.md](plans/gameplay-variety.md). The owner's nine items after playing level 1 post-W2 (decisions AE in the journal), each priced against the window, the boss slots, the initial block and the worst rows, placed in a milestone, with a recommendation. **MEASURED (new `scripts/measure-dead-time.mjs` over the committed CSVs): 54–61 % of level 1's post-capital space-sector frames have no enemy live for the natural-sweep bot (1,265 / 1,359 / 1,759 frames HARD / MEDIUM / EASY), 86–90 % of it the tails of sectors ending on their row count after one short wave (22.7–30.3 s a level); the W2 reserves are about a fifth of the tails.** Recommended first, before S5: a Director sector-flow session (C1 + `afterCleared` + an early end when the waves are spent and the field is clear; `DIRECTOR_RAM` 20 → 24 of 35, window 110 → 140, ≈ 90 → 130 of margin on the binding row), which lets the data drop both W2 reserves. The envelope set is M3's form B (357 B, the most envelopes per byte); Raider weapon profiles 30 → 40 B at spawn; the half-aimed shot not recommended; Bomber holes and a lifted luminance ramp both; the proton torpedo (replaces the Nova Missile) 150 → 260 B of slot E + 65 → 80 B of window and +2 sectors at the boss entry against the 250-frame bound — an owner decision before S5; the +1 life and hull-restore capsules ~130 → 165 B of window with the silhouette table out of the initial block (−48 B there); eight lives fit the HUD as it is. The window ends the road −251 expected / −543 budgeted after the four levers in either order; the attract mode gives way first, then the M3 cuts or a fighter-phase overlay in `$1900-$1FFF`. **The owner answered the same day (plan §7.1, journal §AE):** order B adopted — sector flow → S5 → M3-H → M3 → window levers → M4 → M6 boosters → M6 torpedo → the attract mode as a **menu-phase overlay** (0 window during play) → the freeze; no half-aimed shot; the Nova firing rule; Bomber holes and the lifted ramp; 200 B of slot E reserved for the torpedo and the boss-entry bound 250 → 260 as a measured limit (the torpedo session STOPs over it); per-region boss overlays as an S5 Phase A requirement; every boss capsule a torpedo with the fight rebalanced in data; the life capsule drawn rarely at random, never zero, at most once a level; the repair capsule in a rotation of six; the sector-flow rules as every level's default. The window ends the road −66 expected / −323 budgeted after the four levers. **Resident constant data inventoried (plan §8, `scripts/measure-resident-data.mjs`, MEASURED from the listings, the maps and the image): 6,230 B, ≈ 4,700 of them in the initial block; a menu-phase overlay of the menu's data returns ≈ 1,200 B of initial block (AN), LZSS-packing the boot-read-once glyph sources ≈ 200–400 B (G), one duplicate (the two 96-B sector-module source tables) 96 B of `BROADSIDE`; no window bytes but 30.** ATR and boot image byte-identical to `main` `13c61e6`.

**Sector flow — built (2026-10-08; the owner's smoke fix of 2026-10-09, `feat/sector-flow`, `OWNER-SMOKE CANDIDATE`)** (section "Sector flow" below; plan [plans/sector-flow.md](plans/sector-flow.md)): session 1 of order B. A space sector ends as soon as its waves are spent and the field is clear (its rows are the no-kill cut), an `afterCleared` wave waits for a clear field, and C1 holds a sector's end while the live enemies exceed the next space sector's caps. Level 1's swarm chains a third wave (a plain Wingman column), the Bomber pair arms `afterCleared`, the W2 reserves are gone. Dead time after the capital 1,583 / 1,273 / 1,185 → **200 / 83 / 81** frames (E / M / H); the bot reaches the boss at **66.9 / 56.8 / 53.7 s** (88.2 / 77.2 / 71.5). `DIRECTOR_RAM` +3 B, window +163 B (owner-accepted over the 140-B line), transport 212 → 213, initial block 13,618 unchanged; worst fence margin 1,472 → **1,447** (the same row), DMA-on 31,304 unchanged; ATR `977108bf…`. Owner decision 3 amended: the capital's row is a maximum. **Smoke fix (2026-10-09):** a debris piece live at the boss entry stayed frozen through the fight (also on `main`); the boss entry now waits for it to fall off (`HYBRID_C_SECTOR` +11 B, 0 window); clause: 12 boss entries, 0 with debris live.

**S5 — bosses for regions 2–4 on the shared engine, per-region overlays — plan (2026-10-09, `docs/plan-s5`, `OWNER REVIEW CANDIDATE`, planning only, no artifact byte changed):** [plans/s5-boss-regions.md](plans/s5-boss-regions.md). Phase A measured on probe builds (reverted): **the boss entry costs 3.5–4.0 host frames a sector** (64 / 65 / 66 sectors → 245 / 249 / 252), so the `< 250` bound admits 65 sectors and the torpedo's 260 needs every region at ≤ 65 after S5; an Interceptor escort in the boss sector is **data only** (a count-N wave under `lights: 1` is a stream, one at a time) and costs a boss frame ≈ 1,400–1,600 of margin, +271 DMA-on; a salvo step is ≈ 95 + 420–495 native on three frames; the R3 force field as a glyph row under the band with P1 / P2 as the generators' glow is **212 B, 103–134 native a frame, 122 an absorbed shot** (probe); the finale phase in C is **+70 B of slot C** with an armour counter (+96 with a scan), which crosses slot C's 13-sector boundary unless 65 B are trimmed. The per-region block (the look tail plus region code) gets **slot F, the HUD charset's unused upper half `$5200–$53FF`** (512 B, dead in every phase after start-up, no restore; `BROADSIDE`'s tail after slot A is not capital-only — `wait_for_master_pal_frame`, `light_add_score` live there). The owner's booster-bar finding has one site: the boss install rewrites the HUD row and never calls `show_weapon_booster_hud`; the fix backs the ten cells up before the WARNING screen (28 B). Five sessions (platform and `-xl` first, then the finale, region 3, region 4, region 2 with the `v0.3.0` prep), each ≤ 65 entry sectors, with the ledgers, the `--boss-region=N` debug routes and ten owner questions (style per region, the field's look, the stress pin for region 3's tier 4, the escort's cadence, slot F). **The owner answered the same day (plan §7.1, journal §AF):** the mapping, field (b) with a comparison build of (a) in S5-3, the three-shot volleys, the 8,500 pin kept with R3's tier-4 fixture at 8,750 and the spawn added to the stress composition in S5-1 (region 1 measured first, STOP over 8,500), 6 escorts at spacing 100, the finale off in region 1, no bound change now, the ten-cell backup with a HUD audit of every field in S5-1, slot F, regions 2–4 as copies after S5-1. ATR and boot image byte-identical to `main` `9c41738`.

**S5-1 — the boss platform for regions 2-4 — built (2026-10-09, `chore/s5-platform`, `OWNER-SMOKE CANDIDATE`)** (section "S5-1" below; plan [plans/s5-boss-regions.md](plans/s5-boss-regions.md) §6.1): the 64 KB machine everywhere, slot F, regions 2-4 on the disk, the booster bar through the boss entry; boss stress with a spawn 6,895 (R1) / 7,744 (fixture) of 8,500 after the owner's decision §AG; every gate and 45 of 57 replays unchanged frame for frame; ATR `67d95ed8…`.

**S5-2 — the boss finale — built (2026-10-09, `feat/boss-finale`, `OWNER-SMOKE CANDIDATE`)** (section "S5-2" below; plan [plans/s5-boss-regions.md](plans/s5-boss-regions.md) §6.2): when the last armour module falls every weapon still standing fires three-shot volleys (x−1, x, x+1) at half its reload, never under the region's `fire.finaleCooldown`; off in region 1 (Q6), on (12) in the region 2–4 placeholders; slot C 1,663 → 1,648 B (13 sectors) with behaviour-preserving trims; boss stress 6,910 (R1) / 7,784 (fixture) / 6,682 (the finale's layouts) of 8,500; every gate unchanged, 46 of 58 replays identical to `main` frame by frame; ATR `70063213…`.

**No more kamikaze runs — the standoff: hold above the player, fire only in the player's column, loop twice in level 1, climb out — built (2026-10-12, `feat/interceptor-standoff`, `OWNER-SMOKE CANDIDATE`)** (section "No more kamikaze runs" below; plan [plans/interceptor-standoff.md](plans/interceptor-standoff.md); journal §AK): no Interceptor met the fighter in any replay; level 1's swarm and elite (a) Interceptors loop twice through an on-screen top-hold row, then climb out upward, the boss escort one pass; the swarm 408 rows; the fight 86.5 / 103.0 / 154.4 s; window record 1,322 of 1,387 B (effectively full), worst fence margin 1,287, DMA-on 31,443; ATR `3b05ca34…`.

**The boss escort's flow — from the first weapon kill, then every 3-4 s until the boss falls — built (2026-10-11, `feat/boss-escort-flow`, `OWNER-SMOKE CANDIDATE`)** (section "The boss escort's flow" below; plan [plans/boss-escort-flow.md](plans/boss-escort-flow.md); journal §AI): replaces variant B's six escorts 100 frames apart from the fight's first frame. The Director arms one Interceptor at the first weapon kill and then every 150 + 0..63 frames on frames with no kill; the left-edge guard replay is permanent; MEDIUM up to 126 s is accepted temporarily (the next task changes the Interceptor's behaviour). ATR `90f3e24e…`.

**Region 1's boss tuning — far-end guns, half-durability guns, a Light escort — built (2026-10-10, `feat/boss-r1-tuning`, `OWNER-SMOKE CANDIDATE`)** (section "Region 1's boss tuning" below; plan [plans/boss-r1-tuning.md](plans/boss-r1-tuning.md); journal §AH): the owner's variant B. The coverage map has no safe position. The fight's length is now measured with the aiming bot in the boss sector, as a ratio against `main`'s plain sweep: 91.8 / 118.1 / 139.9 s (E / M / H). Worst fence margin 1,447 and DMA-on 31,304 unchanged; boss frames 6,026 / 30,029 with the escort; boss stress 6,965; entry 245; initial block unchanged; ATR `020fea98…`.

**Hardware audio — channels 3 and 4 play on a real machine — built (2026-10-10, `fix/hardware-audio`, `OWNER-SMOKE CANDIDATE`, part of the v0.2.3 gate)** (section "Hardware audio" below; diagnosis [diagnostics/hardware-audio.md](diagnostics/hardware-audio.md)): `SKCTL = $13` left by the OS's SIO and the sector reader held POKEY's timers 3 and 4 on hardware, silencing the menu's melody and arpeggio and every channel-3/4 effect; the reader's rest value `$03` (F1, 0 B) and `$03` once before the first menu (F2, +5 B `ENTITY_CODE`, initial block **13,623 B**, 29 B to the STOP); confirmed by the owner's probe test; gameplay frame-identical to `main`; ATR `75cf839c…`.

**Hardware boot — the first ATR that boots on a real machine — built (2026-10-09, `fix/hardware-boot`, `OWNER-SMOKE CANDIDATE`, release blocker)** (section "Hardware boot" below; diagnosis [diagnostics/hardware-boot.md](diagnostics/hardware-boot.md)): stage 2 re-arms `DSTATS` before every `SIOV` call (F1, 0 B; every ATR from `e1614e7` to `v0.2.2` stopped on the red halt on hardware), the reader's settle outlasts a data frame (R7, 0 B); the boot smoke runs real SIO, every other launch pins Atari800's SIO patch on; ATR menu **1,351 / 1,342** frames under real SIO (553 / 544 with the patch); gameplay frame-identical to `main` (the replay fingerprint unchanged); ATR `b99fb418…`.

**The m5 audit's inventory (addendum M12, 2026-10-19):** the audit listed
the sixteen candidates below plus seventeen later checkpoints - **33
`OWNER-SMOKE CANDIDATE` items** - and found the shared trace evidence
regenerated since each; it accepted none and revoked nothing (the standoff,
journal §AK, is already `OWNER-ACCEPTED`). **The owner decides at `v0.3.0`
which of them need the run on hardware** (journal §BA 9). **Decided
2026-10-19 (journal §BC 4):** for `v0.3.0` real hardware covers only what
the shipped game reaches - level 1 and region 1's boss (the owner's run,
[hardware-testing.md](hardware-testing.md) §36) - and the rest are accepted
on emulator smoke.

**M8 T8 (owner decision 2026-10-19, journal §BB 2): the boss-entry black-frames
trace clause.** The wall-trace harness arms DFTITLE for each gameplay replay.
For every boss entry, it requires an armed observation at the linked
`banner_display_on` store. DMACTL must change from zero to the banner's
mode, with its display list selected and a black background. The historical
16 PAL host frames remain a measurement (plan `boss-banners` §9.6).
`tests/boss-banners.test.mjs` checks the sequence of writes on the 6502 core.

**Recorded test failure accepted (owner decision 2026-10-19, journal §BB 3):**
`tests/preview.test.mjs:164` stays recorded
([recorded-test-failures.json](recorded-test-failures.json)). It is a
development-tool defect: `scripts/preview.mjs` draws 24 of the 29 playfield
rows. It is not player-visible and not in the ATR, and the owner accepts it.
`chore/preview-29-rows` is dropped.

**Sixteen `OWNER-SMOKE CANDIDATE`s are outstanding: plasma FX** (section
"Plasma FX" below; the player side mint `$AE`, small enemy break-ups in the
enemy bank, the stepped flash; worst fence margin 1,370 → **1,472**, initial
block 13,621 → **13,618 B**; the green Bomber left this list, `OWNER-ACCEPTED`
2026-10-06), **the M5a-S1 overlay slot**
(section "M5a-S1 — overlay slot A" below; no visible change by design, the
loader screen now draws one of four AI lines), **the all-or-nothing Spread
volley** (section "Spread volley — all-or-nothing" below; a Spread volley that
began with fewer than three free shot slots held the pool full of lone side
shots with no shot sound until Spread expired; reachable in the default level 1
ATR, typically Spread right after Rapid with fire held), **the ATR-only build** (section
"ATR-only build" below; no player-visible change: the ATR and the boot image are
byte-identical to `main` `e39f2ec`), **the pickup boost colour**
(section "Pickup boost colour — the capsule is one `PLAYER3` image in gold `$1C`"
below; the capsule leaves the GTIA fifth player and `COLPF3` for `PLAYER3` and a
dedicated `COLPM3`, so a booster mark can never wear an enemy's colour again; the
colour itself is owner-decided gold `$1C` from the 2026-09-29 hardware smoke, and
every gate moved the right way — worst fence margin 727 → **788**, DMA-on maximum
31,670 → **31,626**, ATR menu 602 → **601**, XEX 29,355 → **29,332 B**), **the
splash cassette sound and the level-loading line** (section "Splash cassette sound — the second
record is an octave down" below; the middle of the three imitated data records
drops an octave and the level loading screen reads **ENGAGING ENEMY SECTOR**
instead of `LOADING SECTOR`; **zero transport bytes for the sound** — it was
spent out of the blob's own 512-B pad — and every gate unmoved), **the capital hull set v1 step
2** (section "Capital hull set v1 — step 2" below; the enemy hull style and the
allied steel become level data, the allied steel's release default becomes the
brighter `$88` the owner chose at the step-1 smoke, and every gate is unmoved —
worst fence margin **991**, DMA-on maximum **31,349**, boot **107** sectors,
ATR menu **603** with all three warn frames intact), **the main-menu star sky**
(section "Main-menu star sky (owner decision A′)" below; sixteen twinkling stars
behind the MAIN MENU, and the one thing the owner should read before accepting
it is that it spends the boot sector the hull merge freed — boot 106 → 107,
total transport 207 → 209, ATR milestones +2/+2 to a delta of +7/+7 inside the
+10 warn band), **the capital hull set v1 step
1, now carrying the v2 FULL MASS art** (section "Capital hull set v1 — step 1"
below; the owner rejected the v1 look on hardware — a black deck interior left
the hull reading as a thin ribbon — so the hull is redrawn as full mass to the
screen edge with grooves and seams cut into it; allied hull and enemy style R1
replace the H4.2 C INDUSTRIAL pair, 74-replay PAL audit PASS with the worst
fence margin **979**, unmoved, boot smoke 8/8, boot 107 → 106 sectors, and a
full-suite failure list identical to `ded0687`), **the Heavy break-up** (section
"Heavy break-up — both archetypes" below; it closes the backlog item "HEAVY
DESTRUCTION EFFECT", and it costs the worst fence margin 1,985 → **979**, which
the owner should read before accepting it — three compliant alternatives are
tabulated there), **the debris reward** (section "Debris reward" below;
`DEBRIS_SCORE` `$05` → `$25` and a debris shot kill now counts toward the
weapon capsule), **the ADR-003
boot splash —
cassette sound, fade, SPACE/FIRE skip and the allied-blue ship** (section
"ADR-003 boot splash" below; it raises the opt-in initial-block ceiling 105 →
107 sectors, which moves the ATR milestones +4/+4 inside the warn band and is
the one owner-visible envelope change in it), **the roadmap 4.6 ring-rotate
token gate** (section "Roadmap 4.6 — the ring-rotate token gate" below;
72-replay PAL audit PASS with the worst fence margin 552 → 2,981, boot smoke
8/8, full-suite failure list identical to `4cd3024`), **owner decision A, the
ATR boot fix** (section "Owner decision A" below) — it changes the boot contract,
so it also needs a real-hardware smoke this session could not run —
**owner decision B, the open BASIC window**, and **the main-menu title colour
run** (sections below).

### Splash cassette sound — the second record is an octave down, and the level loading line (`OWNER-SMOKE CANDIDATE`, 2026-09-23)

Two owner requests of 2026-09-23, on two **different** screens.

**1. The splash (the start-up screen with the ship): the three data blocks no
longer sound identical.** The leader tone is unchanged and so are records one
and three. The **middle** record is now `DATA_LOW` — the **same pure tone with
its divider doubled**, one octave down.

| | mark | space |
| --- | ---: | ---: |
| `DATA` (records 1 and 3) | AUDF 5 → 5,278 Hz | AUDF 7 → 3,959 Hz |
| `DATA_LOW` (record 2) | AUDF **11** → **2,639 Hz** | AUDF **15** → **1,979 Hz** |

The owner preferred the octave over a second waveform if both cost the same,
"because it reads as a different kind of block rather than as a glitch". **The
buzz rule does not block it:** the "(N + 1) not divisible by 3 or 5" rule
governs **poly-4 / buzz** dividers, and this channel is `AUDC_BASE = $A0`, a
**pure tone**, so the rule does not bind. (Stated because mark 11 gives
`N + 1 = 12`, divisible by 3 — forbidden on a buzz channel, irrelevant here.)
The sound contract is [plan-boot-splash-cassette.md](plan-boot-splash-cassette.md)
§2.3.1, updated to match what ships; the segment is data in
`assets/audio/boot-splash.json`, so the owner retunes it without a code change.

**2. The level loading screen reads `ENGAGING ENEMY SECTOR`.** Was
`LOADING SECTOR`. MEASURED fit before the change: 21 characters on the 40-column
ANTIC 2 line, every character inside the frontend glyph contract
(`A-Z 0-9 space - . / :`), and the sector reader had **70 free bytes** for a
7-byte string. It is written through its own row constant, `LOADER_ENGAGING_ROW`
at column 9, because `LOADER_STATUS_ROW`'s column 12 centres the 16-character
`DISK READ FAILED` line it shares and would have left the longer string three
columns right of centre. The failure screen is untouched.

**Cost — MEASURED, and the sound cost nothing to transport.** `src/boot-splash.s`
pads itself to a fixed `SPLASH_BLOB_BYTES` (`$0200`) window, so the transported
blob is 512 B whatever the code inside it weighs. The octave test is **+11 B of
blob code spent out of that pad**: code **499 → 510 B, pad 13 → 2 B free, blob
still 512 B**. `DATA_LOW` numbers 3, above `DATA`'s 2, so `splash_segment_load`
admits both with the `cmp` it already had, `bne` → `bcc` — no extra byte. The
loading string is **+7 B** in the sector reader (free tail **70 → 63 B**), which
does not change its chunk's sector count.

| | `6e05644` | delivered |
| --- | ---: | ---: |
| initial block content / ceiling | 13,652 / 13,684 (32 B) | **13,652 / 13,684 (32 B)**, unmoved |
| boot / extension / total sectors | 107 / 102 / 209 | **107 / 102 / 209**, unmoved |
| splash blob code / window | 499 / 512 B | **510 / 512 B** (2 B pad left) |
| sector reader free tail | 70 B | **63 B** |
| XEX / ATR bytes | 28,383 / 92,176 | **28,390** / **92,176** |

**This closes backlog item 2 of "Splash initial-block reclaim, and then the
cassette-sound variation", and corrects its reasoning.** That entry deferred the
sound because "any real byte added to splash code costs a boot sector". True of
the **initial block**; not true of the **blob**, whose window is fixed and still
had 13 B of pad. Item 1 (packing the blob and `A2_KERNEL`) is untouched and
still worth doing.

**What the owner checks.** On the **splash**: the middle of the three bursts of
data chatter should sit an octave lower — same texture, lower pitch — with the
leader tone and the first and third bursts unchanged. On the **level loading
screen**: the line under the title should read `ENGAGING ENEMY SECTOR`, centred.

### Bomber hull colour — green (`OWNER-ACCEPTED`, 2026-10-06)

**Accepted by the owner on 2026-10-06** (plasma FX B1.3/B2,
`docs/plans/plasma-fx.md` §13-14), after a side-by-side of five hues with the
mint player shots; until then it stood as `OWNER-SMOKE CANDIDATE` (2026-09-23,
commit `6e05644`). The hue and the ramp below are unchanged.
`--bomber-colour=C8|08|68|E8|28` builds the comparison hues as review variants.

The owner's smoke of 2026-09-23 rejected the Bomber as blue. The cause was not
a near miss: `HULL_COLOUR_BOMBER` was **`$88`**, which is the **same byte** as
`GAMEPLAY_COLPF1`, the allied steel. That register carries the allied capital
hull body, the Light steel arms and the `PULSE`/`LASER`/`BOMBER` shell trails,
so in capital sectors a hostile Heavy wore the allied hull's own colour and in
fighter sectors it wore the colour of the shots aimed at it.

**What changed.** One constant. `BOMBER_HULL_HUE` `$80` → **`$C0`**,
`HULL_COLOUR_BOMBER` now derived as `BOMBER_HULL_HUE | $08` = **`$C8`**
([../src/c/lifecycle.c](../src/c/lifecycle.c)). The ramp shape, the charge
`+4`, the flash `+6`, the compile-time overflow assertion (renamed
`bomber_hull_ramp_must_stay_inside_its_hue`) and the recycle path that restores
`HULL_COLOUR_RAIDER` `$44` for the capital broadside missiles M1/M2 are all
untouched.

| HP | base | + charge (+4) | + flash (+6) |
| ---: | ---: | ---: | ---: |
| 4 | `$C8` | `$CC` | `$CE` |
| 3 | `$C6` | `$CA` | `$CC` |
| 2 | `$C4` | `$C8` | `$CA` |
| 1 | `$C2` | `$C6` | `$C8` |

**Why green and not the owner's red fallback.** Gameplay uses **no hue C at
all** — white `$0E`, allied steel hue 8, allied faction amber `$1E`, hostile
burgundy `$44`/`$46` — so green is the only hue that separates from steel,
burgundy and amber at once. Red does not: `$40 | $08` = `$48` ramps through
**`$44` at 2 HP, byte-identical to the Raider**, which is the very collision
4.5d moved the Bomber to fix. The frontend and loader greens (`$D8`, `$D0`) are
hue D, on screens gameplay never shares. The red build exists anyway so the
owner can check that on hardware: `npm run bomber:hull:red` →
`build/bomber-hull-red/` (review variant, never `dist/`, no gate consults it).
Green is the default and needs no flag: `npm run build` → `dist/`.

**Cost: zero.** `heavy_hull_colour` is already per-archetype C data that the
veneer copies to COLPM1/COLPM2 (`heavy_publish_hull_colour`,
[../src/hybrid/c-asm-abi.s](../src/hybrid/c-asm-abi.s)), so no new DLI, no new
register, no new per-slot byte, no new code path. Every transport number is
byte-for-byte what it was.

**Gates — the DEFAULT build.** XEX
`2327efb28cff393816095a7db570947efa6cda41c1d8a57aa4bc2f3e76b9944c` (28,383 B),
ATR `1f7d465449f1adf6f1f5bdb80af6951ceb7f7dd0fe2c5f71cd0710162a69c341`
(92,176 B), boot
`a9a259db3a103f6c6a09a570aa682f818946c4012c6a3d4125a7f9732ab01243`.

| | `95ffffa` | delivered |
| --- | ---: | ---: |
| worst fence margin (GO ≥ 500) | 991 | **991** |
| DMA-on maximum | 31,349 | **31,349** |
| physical headroom | 4,219 | **4,219** |
| rows over the 31,200 target | 4 + 3 | **4 + 3** |
| recorded clause failures | 40 | **40**, same names, 0 new, 0 disappeared |
| initial block content / ceiling | 13,652 / 13,684 | **13,652 / 13,684** (32 B) |
| boot / extension / total sectors | 107 / 102 / 209 | **107 / 102 / 209** |
| XEX / ATR bytes | 28,383 / 92,176 | **28,383 / 92,176** |
| ATR menu deadline | 603 (+7, 3 warn frames left) | **603**, unmoved |

**PAL audit — 74 replays, 0 distinct miss events, 0 rows over the hard gate, 0
deadline overruns, 0 missed frames.** Worst frame still
`director-complete-2-natural-sweep-fire0` at **991**; the two replays over the
31,200 target are still `director-complete-1-natural-sweep-fire0` (4 rows) and
`raider-remnant-rapid-xex-hard` (3). **Boot smoke 8/8**, milestones unmoved:
XEX 135/392, ATR 346/603.

Evidence re-recorded because the artifact SHAs moved (the constant is in the
binary): `build:candidate` → `runtime:wall-trace
--atari800-source=build/atari800-trace` → `build`, one unbroken default run.
`docs/media` is regenerated and **committed** this time rather than restored —
the committed manifest on `95ffffa` still named a 21,399-byte XEX that no
longer exists, which is why the showcase sheets disagreed with `dist/`.

**Tests.** `npm test` on the **default** build. One new assertion, which is the
cheap check the tree did not have: `tests/heavy-bomber.test.mjs` now reads the
Bomber hue out of `src/c/lifecycle.c` and the allied steel out of `src/main.s`
and `scripts/build.mjs`, and fails the moment a hostile hull and the player's
own side share a hue again. Pinning the enemy hue against the *other enemy* was
never enough.

### Accepted runtime checkpoint

Commit `0002d84` — `perf(renderer): skip the P1/P2 body copy when a Heavy
member holds its Y` (Option D; owner smoke PASS 2026-09-18 over the whole
stack: the Bomber lane sweep, the Bomber attack-phase freeze — the longest skip
runs — the Raider crossing and pause/resume all render correctly, with no stale
or torn sprites).

XEX SHA-256:
`ecc9cedafd87f871989fc0b279343d1848c225792bf17e5be4ad9fadd1f7d3c7`

**Provenance of the hash.** It is measured from the existing
`dist/void-strike-65.xex` artifact in this worktree (2026-09-18) and matches
the XEX recorded in
[diagnostics/stage-2b2t-option-d-standing-cost.json](diagnostics/stage-2b2t-option-d-standing-cost.json).
**A clean-export reproduction of `ecc9ceda…` has NOT been re-verified since the
acceptance** — unlike `b4b942e`, whose reproduction was re-verified. Re-run
`npm run build:candidate -- --quiet` from a clean export of `0002d84` before
relying on this hash for a release or a hardware milestone.

**The stack this checkpoint carries (owner-enumerated, 2026-09-18):**

- roadmap 4.5c Bomber;
- the death-frame deferral (Option E);
- the respawn double-image fix;
- the debris score, on a player shot and on contact;
- the segment neighbour guards;
- the 4.5d enemy identity freeze (catamaran silhouette, HP-driven blue hull
  ramp);
- Option D — the `draw_enemy_member` `P1`/`P2` body-copy skip on frames where a
  Heavy member holds its Y.

**Measured state at this checkpoint:**

| Measure | Value |
| --- | --- |
| Worst fence margin | **1,464 cycles** (`raider-remnant-rapid-xex-hard` row 1945) |
| Distinct miss events | **0** across 69 audited replays |
| Native stale-body gate | **0** stale-body rows across 78,124 live-body frames |
| `HYBRID_C_ARENA` | **617 / 832 B**, 215 B free |
| `BROADSIDE` free tail | **3 B** |
| `ENTITY_CODE` free tail | **1 B** |

**Folded into the same acceptance (owner instruction, 2026-09-18).** The
increments that reached this binary as candidates — roadmap 4.4 Interceptor
with its 4.4b visual identity and 4.4c hostile weapon visuals, roadmap 4.5a,
4.5b, 4.5M-M1, 4.5M-M2, 4.5M-M3 and the emitter-independent hostile shots — all
run in `0002d84` and were exercised in the owner smoke. They are
**OWNER-ACCEPTED** under this checkpoint; a candidate label is not carried for
code that ships in an accepted binary. Each keeps its own section and its own
history below — only the status label changed.

It also contains everything the earlier accepted checkpoints carried: the
hybrid C Director foundation (`2df89da`), Light Wingman M1 (`41ace65`), the PMG
pickup raster fix and per-type capsule silhouettes (`f30754a`, `c2af6a6`),
step 4.3 Stage 1 reusable resident capacity (`fca5e31`, `0290d83`) and the
debris late publication with exact ownership (`b4b942e`).

Previous accepted runtime checkpoint: `0a90c1c` (XEX
`8940d646fcb2e59e54cb383de382ac86dfb4959f18016854919c3f5157b89d34`,
owner smoke PASS 2026-09-18); before it `b4b942e` (XEX
`965468077747f527b7d3f8ffeb7c37ace27377892ea5fc6f2e8aaf062d0d8a6e`,
owner smoke PASS 2026-09-16); before that `41ace65` (XEX `900152fe…`).

---

## M6 stage 2 — the +1 life capsule — **OWNER-ACCEPTED** (owner play test PASS on `b2261c9`, 2026-10-22; look A, placement A)

Session: Codex. Plan [m6-void-lance.md §8](plans/m6-void-lance.md#8-stage-2--the-1-life-capsule-as-built-2026-10-22), journal **§BN**, and the
[build report](diagnostics/m6-life-capsule-2026-10-22/option-a-candidate.md).

**Accepted behaviour.** A rescue cross (magenta `$4C` since VS65-145, was mint `$AC`) gives +1 life, capped at 8,
without changing the active booster or consuming the ordinary capsule
rotation. In SPACE, each ordinary spawn has a 1-in-4 chance until LIFE has
appeared once that level. The flag records appearance, survives death and
resets at level start. If it has not appeared, it spawns immediately at the
start of the last SPACE sector, replacing any existing capsule cleanly in
the same slot. At 8 lives, LIFE is suppressed and ordinary capsule logic
continues. The existing bottom HUD keeps LIFE, HULL, BOOST, T meter | SCORE;
the life digit updates only on a change. Existing sound and an opportunistic
free effect pool provide collection feedback.

**Placement.** Option A puts **95 B of C policy in DIRECTOR_C_LOW** and all
four masks in the appended window tail **$B82A-$B8FA (209 B)**. A 3-B init
clear and a 6-B PICKUP_CODE continuation preserve the existing window layout;
48 B of masks leave STARFIELD. The lance stays **$B900-$BBFF**, guarded
against overlap. The failed prototype's **302 B actual versus 125-160 B
estimate** prompted the owner placement decision; final net runtime content
is **+265 B**. Death-colour priority adds 5 B, leaving **5 B** below the lance.

Six stale resource rows reconciled to the current values in the
[2026-10-23 audit §A3](audits/2026-10-23-memory-cycles.md#a3-status-reconciliation);
other rows retain their checkpoint context.

| Resource | Used / limit | Free bytes |
| --- | ---: | ---: |
| Initial content, project planning STOP | **13,569 / 13,652 B** | **83** |
| Initial content, physical transport capacity | **13,569 / 13,684 B** | **115** |
| Window below lance | end **$B8FB / $B900** | **5** |
| DIRECTOR_C_LOW | **214 / 245 B** | **31** |
| DIRECTOR_RAM | **643 / 645 B** | **2** |
| Overlay A (boss) | **2,038 / 2,048 B** | **10** |
| Overlay B (band and tables, fixed data ranges) | **768 / 768 B** | **0** |
| Overlay C | **2,044 / 2,048 B** | **4** |
| Overlay D | **1,788 / 1,792 B** | **4** |
| Overlay E | **527 / 576 B** | **49** |
| Overlay F, regions 1 / 2 / 3 / 4 | **110 / 406 / 323 / 508 of 512 B** | **402 / 106 / 189 / 4** |
| Overlay G (lance) | **757 / 768 B** | **11** |
| Overlay H (page 4) | **250 / 256 B** | **6** |
| Boss install | **383 / 384 B** | **1** |
| Summary overlay | **1,775 / 1,792 B** | **17** |

PICKUP_CODE: **7 B** free. The initial-block physical content limit is
13,684 B; the 13,652-B planning STOP keeps a further 32 B. Both are unchanged.

**Verification.** Candidate build gates and 3 focused regression cases PASS;
owner play test PASS. Build CPU replay maximum **15,116 cycles (+100)**,
DMA accounting **12,531**, DLI **369**; additive **28,016, ESTIMATE**, not a
new native PAL measurement. All boss disk runs unchanged byte-for-byte;
entry reads **84/88/88/89 sectors**, prior timings **325/340/340/344 of 350
host frames**, not remeasured. **The save-test address $0B58 has not moved.**
Runtime evidence regeneration remains due before the next release (§BM).
The accepted stage-1b real-hardware debt below remains open.

**ATR:** `dist/void-strike-65.atr`, SHA-256
`3f8f8e229a3189342136754fcf4cc311d68d5970bed8c729b7796ec4e1e1db10`.
The normal and forced-sector-6 copies remain under `build/play/m6-life-capsule/`.
Owner authorized the merge commit and push of main; no release.

---

## M6 stage 1b — the HUD at the bottom, the lance meter in the HUD, the spindle torpedo, the 50-frame charge (feat/m6-gauges) — **OWNER-ACCEPTED** (the owner's quick test of `8715fda`, "OK", 2026-10-22; merged into main)

Plan [plans/m6-gauges.md](plans/m6-gauges.md) §7-§9 (the stage's rounds) and **§10 (as built, the accepted configuration)**; journal **§BL** (every stage 1b decision, its 2026-10-22 entry the final state) and **§BM** (the owner's testing rule, also in AGENTS.md).

**What the player gets.**
- **The HUD's line at the bottom** (240-247; its first line blank, no separator): `L` lives, `H` hull, `B` and the booster's cells on the left, the VOID LANCE's **`T` and its four meter cells** (cells 15, 16-19, the boss sector's), `SCORE` on the right. No bar over the HUD: its cause - the boss DLI's HUD phase writing WSYNC too late on 57% of frames - fixed (0 bar frames on R1 and R4).
- **The charge:** FIRE + stick UP for **50 frames (1 s)**; sideways at full speed, the advance at half; **no ordinary fire while aiming** (a cancelled charge with FIRE held: release to fire again).
- **The torpedo:** a spindle (11 rows, 1-clock tips, a 3-clock body) with a 1-clock flame pulsing 0.8 / 1.2 of the hull, one colour (the lasers'), locked on the module under the reticle at the launch and homing on it; one line a frame (~2.5 s from a typical launch); the reticle off for the flight; **the ordinary fire off for 1 s after the launch**, then back while it flies. A kill: the module destroyed through the shot's path, the ring's explosion, the lance spent. A miss or a lost lock: nothing hit, the lance kept, the reticle back one frame later (with the ready cue).
- **What it destroys:** what a normal shot hurts - outer armour, generators, guns and emitters once uncovered - never the core or a covered module; over the Spine's field, a dry shot.

**Room.** The lance run 763 of 768 B (six sectors), page 4 (slot H, `$0400-$04FF`, sectors 718-719) 250 of 256 B, the lance's state in the zero page `$B6-$C3` (14 B; MEASURED written only by the OS's RAM clear), slot A 2,038 of 2,048 B, the install 380 of 384 B; **the window keeps 214 B**. Resident 0 B, window record 0 B.

**DMA-on target 31,500** (journal §BL 1).

**Per region (M).**

| region | worst boss frame (headroom), state | torpedo in flight | entry, host frames |
| --- | ---: | ---: | ---: |
| 1 Breaker | 7,592 (908), fire | 7,336 | **325** |
| 2 Citadel L5 | 8,444 (56), fire / lost | 8,215 | **340** |
| 3 Spine L9 | 8,445 (55), fire | 8,211 | **340** |
| 4 Bastion L10 | **8,477 (23)**, fire | 8,244 | **344** |

The stress with the ordinary fire back, the torpedo in flight and the lasers' modes (plan §10's table). The default trace at `e8d9488` (the last full run): 0 misses, worst fence margin 1,497, DMA-on maximum 31,476, 0 replays over 31,500; the 8715fda changes are boss-sector only (the lance's tick, P1 / P2), measured on the four routes' lance sessions (0 misses, 0 clause failures).

**Open items - owner-accepted debt, due before the next release:**
1. The HUD fully visible on lines 240-247 on a real CRT.
2. The boss DLI's HUD-first change on real hardware.
3. The falling capsule crossing the HUD lines (cosmetic backlog; an option costed in plan §9: PRIOR on the HUD line, ~10 B).
4. The runtime evidence's regeneration before a release (journal §BM): the default build refuses to link until `build:candidate` -> `runtime:wall-trace` -> `build`.

**The ATRs** (`build/play/m6-spindle/`, not committed): R1 Breaker `void-strike-65-m6-spindle-charge50-r1-breaker-5576e8bc.atr`, R4 Bastion `…-r4-bastion-a40a2fb6.atr`; the GIF and stills beside them.

---

## M6 — the VOID LANCE, stage 1 final: the banner's onboarding line, the charge ramp, the discharge, indicator C only (feat/m6-void-lance) — **OWNER-ACCEPTED** (hardware smoke PASS 2026-10-21, merged into main)

**Owner smoke PASS on real hardware (2026-10-21, journal §BJ; [hardware-testing.md](hardware-testing.md) §41):** a 65XE PAL through the SIO2SD, on all five ATRs - the whole game `30b94e65` (= `dist/`) and the routes R1 `f755fac7`, R2 `59a41d36`, R3 `7b1c3eb1`, R4 `79c93e48`. Accepted as built: the channel-3 hand-back on the beam's last frame, the banner line, the charge ramp, and the Citadel's gravity column sharing the green. Plan §6.1-§6.5 smoke-confirmed. Merged into `main` with a merge commit (`8eecc89`). Evidence chain re-run once on merged `main` (build:candidate → runtime:wall-trace → menu raster → build → memory-map → showcase:gif → showcase → `npm test` ×2 + `failures:reconcile`): 58 replays, 0 misses, 0 clause failures; `npm test` 1,526/1,527 twice, the only failure the recorded `tests/preview.test.mjs:164`, 0 NEW, 0 MOVED; `dist/void-strike-65.atr` byte-identical to the smoked ATR (`30b94e65`), and every regenerated evidence file came back unchanged.

**Test discipline, recorded (owner, 2026-10-21):** the charge-ramp, discharge and banner-line tests were written alongside the code, not RED first (the earlier §BH tests were RED first).

Plan [plans/m6-void-lance.md](plans/m6-void-lance.md) §6.5 (this state), §6.3 (the meter and the indicator, as built), §6.4 (the charge whatever is under the ship), §6.1-§6.2 (stage 1); journal **§BD**-**§BH**, and **§BI**: the owner accepted §BH's rules on the smoke of `abaab35` (the no-target shot keeping the lance is the rule) and asked for the stage's finish.

**What the player gets** (every boss fight of the full game; how-to-play EN / PL "The VOID LANCE"):
- **The meter:** a lance is ready 25 s into the fight (1,250 frames on MEDIUM; 938 on EASY, 1,562 on HARD - the boss's hit-point ratios), one at a time, empty at every boss entry.
- **Readiness:** the ship turns green (`$CA`) and a 0.32 s tone sounds on channel 3 (again after a death). Indicator **C** is the only one: T, `--lance-indicator` and `LANCE_INDICATOR_*` are gone (§BI 3).
- **The reticle (§BH 2):** while ready, the crosshair at a target's centre, the hollow mark at the ship's column over none.
- **The charge (§BH 1):** FIRE + stick UP held 75 frames at half speed, whatever is under the ship; only a release cancels it. **New (§BI 2):** the ship's green brightens from luminance 4 (the steel's) to near-white `$CE` over the charge - an 11-B table, the same one COLPM0 write a frame - and is the green again the frame the gesture is released.
- **The shot:** over a target the beam kills that module and spends the lance; over none it flies to the band's foot and the lance is kept. **New (§BI 2):** a noise discharge on channel 3 from the fire frame, given back to the engine bed by the beam's last frame (or earlier by the kill's tick, a hit or a laser warning).
- **New (§BI 1):** every boss's loading banner has one line under INCOMING, `VOID LANCE: HOLD FIRE+FORWARD`, in the game's lettering (ANTIC 2, in INCOMING's 12 blank lines to the bar, so the picture, the title and the bar keep their lines; its '+' written into the frontend charset's blank code 45 by the banner run).

**Deviation from the brief's sound rule, recorded (§BI "as built"):** the discharge does not hold `boss_tick_timer` as the cue does. A running timer costs every `boss_frame_timers` call, and a Bastion rail's slide calls it four times on a frame (MEASURED +40 cycles: a fire frame of 8,513, over 8,500). The beam is bounded, so the channel is always released (M5-03's rule). The sound is 15 B on the fire frame.

**Resident bytes: 0** for the weapon and the banner line (initial block, slots A / C / D / E, banner keep and level summary unchanged; the accepted slot A +5, banner loader +2, level summary +10 stand).

| Item | `abaab35` | **this state** |
| --- | ---: | ---: |
| lance run | 597 of 640 B (C) | **639 of 640 B** (626 code + 13 BSS), 5 sectors **712-716**, `$B980-$BBFF` |
| boss code reservation | 581-583 free | 581-583 free |
| banner runs (shared code) | 9 / 9 / 9 / 9 sectors (666 B) | **9 / 9 / 10 / 10** (725 B: the line, its '+', 3 B of list) |
| boss entry, sectors | 81 / 85 / 84 / 85 | **81 / 85 / 85 / 86** |

**Per region (M; worst frame per state: the 6502 stress tools, native cycles, limit 8,500; entry: Atari800, the routes and the trace, limit 350).**

| region | level | filling | draw | idle | charge | swap | fire | dry | grow | arrive | erase | end | worst (headroom) | entry, host frames |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 Breaker | L1 | 7,216 | 7,498 | 7,495 | 7,517 | 7,558 | 7,575 | 7,515 | 7,507 | 7,125 | 7,527 | 7,543 | 7,575 (925) | 314 |
| 2 Citadel | L5 | 8,095 | 8,354 | 8,361 | 8,383 | 8,396 | 8,413 | 8,413 | 8,386 | 8,218 | 8,406 | 8,422 | 8,422 (78) | 329 |
| 3 Spine | L9 | 8,091 | 8,350 | 8,348 | 8,370 | 8,411 | 8,428 | 8,364 | 8,382 | 8,020 | 8,402 | 8,418 | 8,428 (72) | 329 |
| 4 Bastion | L10 | 8,126 | 8,417 | 8,382 | 8,404 | 8,445 | 8,462 | 8,399 | 8,417 | 7,556 | 8,437 | 8,453 | **8,462 (38)** | 332 |

`end` is new: the beam's last frame, where the channel goes back to the bed. The Bastion fixture (the lance fired on its worst frame): 8,462. Without the discharge's timer rule the Bastion's fire frame was 8,513; the ramp alone costs about 20 cycles there.

**Evidence chain (M, the default build, this tree):** `build:candidate` -> `runtime:wall-trace` (58 replays, **0 misses, 0 clause failures**; worst fence margin **1,465** `2-sweep-fire6`, DMA-on maximum **31,059**, both unchanged; 17 boss entries, all **314** host frames; the window-tail clause 17 lance-run reads, 0 foreign writers) -> menu raster (4 pass) -> `build` (ATR `30b94e65…`, the same bytes as the candidate's) -> `memory-map` -> `showcase:gif` (the GIF unchanged) -> `showcase`. Two full `npm test` runs on the default build: each **1,526 of 1,527** - the recorded `tests/preview.test.mjs:164` only, matched by name and first assertion; `failures:reconcile` PASS after each (0 NEW, 0 MOVED, 0 disappeared). `tests/source-contracts.test.mjs` 14 of 14.

**The four routes (M, Atari800, `--level=1:sector=6 [--boss-region=N]`, 34 focused sessions, all pass):**

| route | sessions | worst margin | DMA-on max | entry, host frames | misses / clause failures | `boss-aim-lance-1` fires |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| R1 Breaker | 6 | 8,507 | 29,813 | 314 | 0 / 0 | 1 (f1,402) |
| R2 Citadel | 9 | 6,166 | 30,293 | 329 | 0 / 0 | 1 (f1,327) |
| R3 Spine | 9 | 6,959 | 30,392 | 329 | 0 / 0 | 4 (dry shots kept the lance: the column drifted empty) |
| R4 Bastion | 10 | 6,459 | 29,811 | 332 | 0 / 0 | 2 (f1,327, f2,654) |

On every route the charge shows all six ramp colours (`$C4`-`$CE`) and the fire frame writes the noise.

**Tests.** `tests/lance.test.mjs` **33 of 33, no skips**: the T branches gone; new - the charge ramp (luminance 4 to near-white, never down, six steps, one write a frame, the green on a release, white after a kill, green after a dry shot) and the discharge (the fire frame only, target or none, no timer held, the noise through a dry beam, the bed back after the beam or the kill's tick, silent with the sound off). `tests/boss-banners.test.mjs` 31 of 31: new per region (all four) - the line's text and column, its '+' glyph in code 45 (rows 1-5, the neighbours untouched), its row in the list, the bar's scan line unchanged, the row blank as the screen comes on. `tests/lance-states.mjs`: the `end` state. Layout re-pins, values only: `boss-banners` (runs 9 / 9 / 10 / 10, entries 81 / 85 / 85 / 86), `boss-region-2` (entry 86).

**Backlog (§BI 4):** a rocket indicator under the wing, if the Bastion's budget ever allows it; a "miss spends the lance" constant as a harder option. Stage 2: the +1 life capsule only.

**Known risks.** Both reticle marks are in the lasers' colour (shape only tells them apart). The Citadel's gravity column (M0, `COLPM0`) turns green with the ship and ramps with the charge. A Shield's pulse overrides the green while it runs. The lance run is full (1 B free): any further lance feature needs a sixth sector (+1 sector at every entry, about +4 host frames). The Bastion's fire frame has 38 cycles of headroom.

**The smoked ATRs** (`build/play/`, not committed): `void-strike-65-m6-bi-full-30b94e65.atr`, `-r1-breaker-f755fac7`, `-r2-citadel-59a41d36`, `-r3-spine-7b1c3eb1`, `-r4-bastion-79c93e48`.

**Stage 2:** completed and owner-accepted on `b2261c9`; journal §BN and the current stage-2 section above supersede the earlier estimate and placement.

---

## The m5 audit's fixes (fix/audit-m5) — **OWNER-ACCEPTED** (owner smoke PASS 2026-10-19, merged into main by fast-forward)

Audit [audits/2026-10-19-m5.md](audits/2026-10-19-m5.md) (Codex, `main` `2e93173`, addendum M1-M12); ledger [audits/README.md](audits/README.md); the owner's triage journal **§BA**. Every finding was checked against the repository and confirmed; none rejected. Each fix landed as a RED test commit, then the GREEN fix. **Owner smoke PASS (2026-10-19, journal §BB; [hardware-testing.md](hardware-testing.md) §40)** on all five ATRs below: the hit sound, the laser fighter's second pass over a ship held still near the top, and the lead through the banner screen after a hit just before the boss.

**What changes for the player.**
- **The hit sound** (M5-01, S1): the projectile-hit sweep is the same 32 → 60 divider climb on every machine. It no longer reads `$D202` (POKEY's POT2 there, not AUDF2), so it no longer depends on the paddle port. RED `2af93e4`, GREEN `021e45d`.
- **The looping laser fighter** (M5-02, S2): a fighter returning from its hold over a player who sits still near the top backs off instead of diving into the ship. The distance could wrap below zero while the Light was still above the player. The exit, speeds, hold rows and the catch rule of journal §AK are unchanged. RED `7aa34ea`, GREEN `a60105d`.
- **The boss music** (M5-03, S2): a hit landed in the last frames before the boss entry no longer mutes the theme's lead through the black screen, the banner and the load. `sector_reader_blank` (START GAME, the level's end, the boss entry) clears `hit_timer`. RED `c05e4b2`, GREEN `647cac8`.
- **Owner decision (§BB 1), not changed:** a player parked on the top-hold rows (y ≤ 64) is still met by the hold step itself. That is §AK's hold rows, on main and here alike, and the owner accepts it as intended anti-camping pressure.

**Tools.**
- **M5-04 (S3):** the SIO-diagnostic emulator copy runs `make clean` before `make`. It is stamped by the header's and the executable's hashes, so it can no longer keep the wall-trace binary. RED `2140219`, GREEN `6c34ebe`. After the fix, `tests/hardware-boot.test.mjs` and `tests/hardware-audio.test.mjs` pass 7 of 7, 0 skipped.
- **M5-05 (S4):** the release zip carries LICENSE, LICENSE-ASSETS and THIRD_PARTY_NOTICES.md. RED `83e49dd`, GREEN `34e8c37`.

**Addendum items.**
- **M3:** the 5,000 / 4,999 comment in `tests/runtime-wall-trace.test.mjs` now says what it counts: CSV rows minus the one boss-entry row (entry at frame 2,808, MEASURED).
- **M6:** closed (the "until M5" line above corrected).
- **M12:** the inventory note above.
- **M2 (a boss-entry black-frames clause in the trace): implemented in M8 T8
  (§BB 2, above).**
- **Optional `chore/preview-29-rows`: not started, then dropped (§BB 3; the recorded failure accepted, above).** `SOURCE_HEIGHT` (24) is shared by every preview: PMG and shot clipping, plus the panel, comparison and grid layouts across ~10 functions. Drawing 29 rows also needs regenerated preview media: ~100-200 lines (ESTIMATE), over the ~50-line limit.

**Resident bytes: 0.**
| Item | Before | After |
| --- | ---: | ---: |
| `_light_tick_body` | 574 B | 573 B |
| `HYBRID_ASM_WINDOW` pad | 0 B | 1 B |
| Window record (packed) | 1,319 B | 1,315 B (of 1,387) |

- The pad keeps `HYBRID_C_WINDOW_FLOW` at `$B3FE` and the Light kernel at `$B478`. Every pin is byte for byte.
- CODE is byte-neutral. The initial block stays 13,623 B, 107 boot sectors.
- The reader record stays 1,498 B. BROADSIDE and `PICKUP_CODE` are untouched.
- No allowance used (the M5-01 allowance was +8 B).

**CPU cost.**
- The hit sound costs −7 cycles on a hit frame.
- The Light tick costs +4…+5 cycles a slot tick. With three live slots the worst frame is +0…+15 cycles (6502 core, native).

**Gates (M; before = main `74bedb4`, ATR `13c950e0`).**
| gate | before | after | source |
| --- | ---: | ---: | --- |
| worst fence margin | 1,470 (2-sweep-fire6) | 1,465 (2-sweep-fire6) | PAL audit, the trace |
| DMA-on maximum | 31,059 | 31,059 | the trace |
| PAL audit / clause failures | 0 misses, 58 replays / 0 | 0 misses, 58 replays / 0 | the trace |
| menu raster | 4 sessions pass | 4 sessions pass | the trace |
| boss-frame stress (limit 8,500) | worst 8,060 | worst 8,060 (R1 7,150, Citadel 8,029, Spine 8,025, Bastion 8,060; unchanged) | the 6502 tools |
| resident bytes | – | 0 | the manifest |
| ATR / boot BIN | `13c950e0` / `1085256a` | `c977efe0` / `86e76d6a` | `dist/` |

**Tests.**
- `tests/audit-m5.test.mjs` (6):
  - M5-01: the envelope under POT2 = RAM / 0 / 64 / 228; pause and resume at all 14 phases.
  - M5-02: the audit's fixture on production frames; three slots through both loops with the player high, mid, low and climbing. Checked by drawn boxes and a signed distance.
  - M5-03: the end-to-end hit → entry → banner and load with the lead published; a control with no transition.
- `tests/sio-diag-prepare.test.mjs` (1): equal-second and future timestamps, the cached call, a replaced binary.
- `tests/package-release.test.mjs` (1): the zip's central directory, the three files byte for byte.
- No re-pin. The memory map was regenerated: the window's 1-B segment split.
- Full `npm test` ran on the default build after the evidence's regeneration, twice: each **1,485 of 1,486** (+8 tests). The one failure is the recorded `tests/preview.test.mjs:164`, matched by name and first assertion. `failures:reconcile` PASS after each run (0 NEW, 0 MOVED, 0 disappeared; the trace's clause failures 0).
- The evidence chain: build:candidate -> runtime:wall-trace -> menu raster -> build -> memory-map -> showcase:gif (the GIF moved: the Light behaviour) -> showcase.

**ATRs for the owner's smoke** (`build/play/`, not committed; `atari800 -xl -pal -nobasic <absolute path>`):
- the whole game `audit-m5-full-game-c977efe0.atr` (= `dist/`, `c977efe068d33356…`);
- the boss routes (`--level=1:sector=6 [--boss-region=N]`): `audit-m5-r1-breaker-714a3d9b.atr` (`714a3d9bdd526883…`), `audit-m5-r2-citadel-962f1b0d.atr` (`962f1b0d8da3de66…`), `audit-m5-r3-spine-17786d4d.atr` (`17786d4d26716d02…`), `audit-m5-r4-bastion-5e2888eb.atr` (`5e2888eb40b085b0…`).

All five passed the owner's smoke on 2026-10-19.

## The boss loading-screen banners (feat/boss-banners) — merged on emulator evidence (2026-10-18, owner decision §AZ); hardware PASS 2026-10-19 (journal §BC)

Plan [plans/boss-banners.md](plans/boss-banners.md) (§9 Phase B, §9.6 the smoke fix); journal §AL 1-2, **§AY** (the owner's choices of 2026-10-18 after Phase A; supersedes §AV 5; **§AY 8** the owner's smoke of Phase B). Smoke checklist [hardware-testing.md](hardware-testing.md) §39.

**Hardware: PASS 2026-10-19 (journal §BC 1); the §AZ technical debt is cleared.** The owner ran a real 65XE PAL through the SIO2SD on newer builds of the same banners: the whole game `c977efe0` (region 1's banner: black, no old WARNING screen, the bar completes) and the region-4 route `5e2888eb` (the Bastion's banner). Regions 2 and 3's banners are accepted on emulator smoke (§BC 4); [hardware-testing.md](hardware-testing.md) §39. The record of 2026-10-18 follows. **Status then: merged into main at `b0afa27` WITHOUT the hardware smoke (owner decision 2026-10-18, journal §AZ).** The owner accepted the emulator evidence (the frame screenshots, 16 black host frames in every region, the five `build/play/boss-banners-black-*.atr` builds) and deferred the real-65XE check to the `v0.3.0` hardware test. **Technical debt, not a smoke PASS; not `OWNER-ACCEPTED` by smoke; §AY is NOT smoke-confirmed.** §39: NOT RUN on hardware - must be run before `v0.3.0` on the whole game `13c950e0` and the routes R1 `f17bef23`, R2 `a788147b`, R3 `595e834d`, R4 `96956183`. On merged main the evidence chain (build:candidate -> runtime:wall-trace -> menu raster -> build -> memory-map -> showcase:gif -> showcase) reproduced the committed evidence byte for byte (`dist/void-strike-65.atr` = `13c950e0…`, the full-game ATR of the report), and npm test ran 1,477 of 1,478 twice (the recorded preview failure; `failures:reconcile` PASS, 0 NEW, 0 MOVED).

**The owner's smoke of Phase B (2026-10-18, HEAD `713fc95`):** the banners, pictures, titles and bar accepted; one defect on every boss - the old text screen with the small WARNING for ~0.9 s, a black cut, then the banner. Fixed below (§AY 8, plan §9.6), the fallback the owner allowed: black, then the banner.

**What the game does now.** When the level part ends the screen goes **black** (no text, no old screen; the boss theme starts) and **16 host frames (0.32 s) later**, in every region, the banner's screen comes up: `WARNING` in ANTIC 7, the boss's name and `INCOMING` in ANTIC 6 (centred; the odd lengths by HSCROL 4) and the empty 160-pixel loading bar; the boss's 160 × 64 picture (mode F, white on black) draws in above them ~0.6 s later, top to bottom, and the bar fills 2-3 pixels after every sector of the boss's data (65-69 sectors), full on the last; then the fight as before. Pictures (`assets/graphics/boss-banners/`, `banners.json`): the Blockade Breaker, the Void Citadel with its gravity column, the Siege Spine side-on, the Bastion with its rails off the edges. The bar replaces decision O's dotted row on the boss loading screen only. The reader's text screen (`sector_reader_show_records`) is no longer used by any boss entry; it stays for the session's first START GAME (ENGAGING ENEMY SECTOR) and the failure screen.

**How.** The head (resident) leaves the display off and COLBK black - no text screen; the kernel's WARNING record and two pins are gone. The theme run (2 sectors, its place and resident path unchanged) ends in the cold tail (66 of 67 B: the theme's start, CHBASE / HSCROL / COLPF2, the read) and a 5-B spec naming the region's banner run's **first 2 sectors** - the screen (188 B) and the region's head (48 B: the title's records, the bar's step, the rest's sector count and fold) - which land in slot C's area and are checked against the spec's disk-guard fold. The screen draws the list, the title and the empty bar with the display off (~13,000 cycles), switches on at a frame edge, then reads the run's other **7 sectors** under it and checks them against the head's fold before any of their code runs; that code copies the reads to `$7A90`, sets the bar's state and unpacks and mirrors the picture into its lines (~141,000 cycles, the display on). The reads read the boss code and slot A's head's eight runs one sector a call - the same runs, order, folds and checks; SKCTL `$03` after every call - then hand over to `boss_head_check` with the PMG area and the frontend screen cleared. Banner runs **9 sectors** in every region (the code 664 B; the Bastion's 1,147 B, 5 under a 10th), a reservation of 10 a region at **280-319**. **Slot A, the install, slots C-E and every band, charset and block run are byte-identical to `713fc95` and to main**; only the theme runs' tails and the banner runs changed.

**Resident bytes: -15** (the head -4 B in `PICKUP_CODE`'s filled tail, the Light kernel 957 -> 946 B, the window's free tail 971 -> 982 B); the reader 1,498 B, the initial block 13,623 B and 107 boot sectors unchanged.

**Per region (M; entry: Atari800, the boss routes and the trace; black: the routes, `DFTITLE_FROM` the head, `DFTITLE_TO` the banner's DMACTL store; M6: +2 sectors at 3.75-4.0 host frames a sector, EST; stress: the 6502 core, native cycles, unchanged to the cycle).**
| region | boss | black until the banner | entry, host frames (sectors) | Phase B | main | under 350 | with M6 (EST) | worst reachable | M6 headroom |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | Blockade Breaker | 16 (0.32 s) | 295 (76) | 296 | 257 (67) | 55 | ~303 | 7,150 | 1,350 |
| 2 | Void Citadel | 16 (0.32 s) | 310 (80) | 311 | 272 (71) | 40 | ~318 | 7,694 (L4) / 8,029 (L5) | 471 |
| 3 | Siege Spine | 16 (0.32 s) | 306 (79) | 307 | 268 (70) | 44 | ~314 | 7,771 (L7) / 8,025 (L9) | 475 |
| 4 | Bastion | 16 (0.32 s) | 310 (80) | 310 | 272 (71) | 40 | ~318 | 8,060 (L10) | 440 |

The screenshots of region 1's route (host frames 772-823, `build/banner-black/`, not committed): the head's frame cut part-drawn, 15 frames with no pixel lit, then the banner's screen with the title and the empty bar first.

**Gates (M; before = main `f8557e3`, ATR `eb77e4c2`; Phase B `713fc95`, ATR `e6463baa`).**
| gate | before | after | source |
| --- | ---: | ---: | --- |
| worst fence margin | 1,470 (2-sweep-fire6) | 1,470 (2-sweep-fire6) | PAL audit, the trace |
| DMA-on maximum | 31,059 | 31,059 | the trace |
| PAL audit / clause failures | 0 misses, 58 replays / 0 | 0 misses, 58 replays / 0 | the trace |
| boss entry in the trace | 257 | 295 (<= 350; Phase B 296) | the trace |
| boss routes (s41-diag-1, region-2..4-diag-1), worst margin / DMA-on | – | 9,829 / 29,144, 6,529 / 29,574, 8,996 / 30,237, 8,324 / 29,633; 0 misses | the routes |
| boss-frame stress (limit 8,500) | worst 8,060 | 8,060 (the fight's code and data byte-identical) | the 6502 tools |
| resident bytes | – | -15 | the manifest |
| ATR / boot BIN | `eb77e4c2` / `a72b9ed8` | `13c950e0` / `1085256a` | `dist/` |

One trace fix came with Phase B: the trace finds the boss entry by `banner_reads` (slot A's head no longer runs); unchanged here.

**Tests.** `tests/boss-banners.test.mjs` (27): each region's picture by hash, its packed size, its run's and the entry's sectors; the run on the disk, the theme run's spec naming its 2 screen sectors and their fold, the head's region, the rest's count and fold, the packed picture; the title's centring; on the 6502 core for every region **no old WARNING screen** (no text-screen list ever set, every DMACTL write 0 until the banner's `$21` with the banner's list after the theme's and the screen's 4 sectors, COLBK black from the head, COLPF2 black, the title and the empty bar drawn and the picture's lines blank when it switches on), the read order, the banner on screen with its picture before the boss code's first sector, the bar, the hand-over's clears; a damaged screen sector WRONG DISK on the black screen, a damaged later sector WRONG DISK under the title before its code runs, both before any boss data; the screen's and the picture's cycles. AUD-02 splits the banner run's case into its two checked stages. Re-pins for layout values only (the window's free tail 971 -> 982, the kernel 957 -> 946, the pickup record's fill 9 -> 13, the pins 9 -> 8; the two new segments registered in slot C's area for `boss-claim`, the cold tail's CHBASE / COLPF2 stores for `gfx-pins`); four tests re-pointed from the old WARNING screen to the black screen (`boss-overlay`, `boss-polish`, `boss-runtime`). Full `npm test` on the default build after the evidence's regeneration, twice: each **1,477 of 1,478** - the recorded `tests/preview.test.mjs:164` only, matched by name and first assertion; `failures:reconcile` PASS after each (0 NEW, 0 MOVED, 0 disappeared; the trace's clause failures 0). The evidence chain: build:candidate -> runtime:wall-trace -> menu raster -> build -> memory-map -> showcase:gif (the GIF unchanged) -> showcase.

**ATRs for the deferred hardware smoke** (`build/play/`, not committed; `atari800 -xl -pal -nobasic <absolute path>`): the whole game `boss-banners-black-full-game-13c950e0.atr` (= `dist/`, SHA-256 `13c950e0b6f915af…`; region 1's boss at the end of level 1), and the boss routes (`--level=1:sector=6 [--boss-region=N]`, entered at sector 6, each region's first level's tier): `boss-banners-black-r1-breaker-f17bef23.atr` (`f17bef2344af06ae…`), `boss-banners-black-r2-citadel-a788147b.atr` (`a788147be83258fe…`), `boss-banners-black-r3-spine-595e834d.atr` (`595e834d18cab12c…`), `boss-banners-black-r4-bastion-96956183.atr` (`969561830fe39430…`). The Phase B ATRs (`boss-banners-*-e6463baa` etc.) show the old WARNING screen; do not smoke them again.

## The boss order and the difficulty curve; the drawn hit box; the Bastion's L, palette O and its wrecks (feat/boss-order-scale)

Status: **OWNER-ACCEPTED** (owner smoke PASS 2026-10-17 on all five ATRs - eb77e4c2 (the whole game, = dist/), 6fb343e6 (R1 Breaker route), c823c589 (R2 Citadel), c224162b (R3 Spine), d51b032e (R4 Bastion); merged into main at `05346cc`). The owner accepted the two deviations as measured: the danger judged by the boss's own fire (by every hit the Spine sits under the Citadel), and the Spine's EASY 97.2 s against the Bastion's 96.4 s within the replays' spread; the curve test's changes and the Last update rewrite approved. On merged main the evidence chain (build:candidate -> runtime:wall-trace -> menu raster -> build -> memory-map -> showcase:gif -> showcase) reproduced the committed evidence byte for byte, and npm test ran 1,450 of 1,451 twice (the recorded preview failure; reconciled, 0 NEW, 0 MOVED).

Plan [plans/boss-order-scale.md](plans/boss-order-scale.md); journal §AW, §AX (1-21). Phase A (the dead zone, the hit box, the proposal) and Phase B (the order, the curve, the Bastion's L, the owner's looks of 2026-10-17) are built; the curve and the order are the bosses' own data.

**What the game does now.**
* **The order** (`assets/graphics/boss-regions/order.json` `[1, 4, 3, 2]`; the boss directories keep their drawn names): region 1 Blockade Breaker (levels 1-3), region 2 Void Citadel (4-6), region 3 Siege Spine (7-9), region 4 Bastion (10-12). Each boss keeps its region's colour rules (ally steel >= 45° on every row, flash pair >= 80) and takes the level's laser tier (AC): the Citadel's core lens moved to laser slot 1, its two cannons stand capped on level 4 (slot 2 from level 5, slot 3 on 5-6) (§AX 15).
* **The drawn hit box** (decision AW): every hostile shot and boss beam meets the ship as drawn, `x .. x + 15` (was its left 8 HPOS), 0 B.
* **The Light laser fighter's dead zone**: hovering, it does not step sideways while the ship's centre is within 4 HPOS of its own column; 0 B net in the window.
* **The Bastion's L** (§AX 5, 11-13): a rail that covers a living cannon ends in an L - its bumper upright, a two-cell foot along the armour row, sliding in front of the cannon on the last step (the cannon back in locked steel, the shots stop on the foot, the beam starts under it). The rail code in slots C (15 sectors) and D (14 sectors); slot E unchanged; the build refuses a slot whose sectors leave its RAM area.
* **The Bastion's palette O** (§AX 19): orange trim `$1A / $18 / $18 / $16` (the armour row `$04`), the bulk shades `$12 / $34 / $34 / $32 / $12`, the hurtable parts yellow `$EC` (an open cannon, the visors, the core's top third, the open gate). Checked in play: the boss's in-band shots are trim / steel dots (PF1 / PF0), not yellow; yellow only on the muzzle flash and the spark at the module - nothing to confuse them with.
* **One-slab wrecks** (§AX 20): a destroyed rail gun (cavityRows 1) and a cannon destroyed in its open bay (`wreckRows` 1, new in the module data) leave one burnt slab row with a red ember and background below; a shot at that spot stops on the slab. Done at build time (bits 4-7 of the module's height byte, the hull-stop table): **0 B of 6502 code, 0 sectors.**
* **The curve** (§AX 21, the owner's brief of 2026-10-17): the Breaker's guns 8 -> 9 HP (130 of 178 HP, 73 %), the Spine's guns' reload x 0.85 of main (51 / 60 / 64 / 51), the rest of §AX 16. The danger rises by the boss's own fire; the EASY step from the Spine to the Bastion falls within the replays' 5 % (owner to judge in the smoke).

**The curve** (`docs/boss-curve.json`, 108 sessions, 3 replays a cell, 0 non-zero exits; M; seconds by the §AH rule; MEDIUM hits a minute on the aiming bot, the boss's own fire in brackets).
| region, boss | levels | EASY / MEDIUM / HARD, s | target MEDIUM | hits / min (own fire) |
| --- | --- | --- | ---: | --- |
| 1 Blockade Breaker | 1-3 | 78.3 / 93.2 / 125.0 | 92 | 8.0 (5.8) |
| 2 Void Citadel | 4 | 84.3 / 99.4 / 126.4 | 102 | 14.5 (7.1) |
| 2 Void Citadel | 5-6 | 98.9 / 120.3 / 150.7 | – | – |
| 3 Siege Spine | 7-8 | 97.2 / 106.1 / 138.8 | 112 | 13.2 (10.1) |
| 3 Siege Spine | 9 | 104.4 / 111.5 / 138.1 | – | – |
| 4 Bastion | 10-12 | 96.4 / 121.8 / 160.5 | 122 | 20.4 (14.9) |

Two points for the owner (the diagnostics note's option 2, `docs/diagnostics/boss-order-scale-m6-headroom-2026-10-17.md`): by every hit the Spine's 13.2 sits under the Citadel's 14.5 (half of that is the shared escort's laser); the Spine's EASY 97.2 s against the Bastion's 96.4 s. Neither moves by data without breaking another target.

**Per region (M; M6 headroom = 8,500 − the worst reachable boss frame, native cycles).**
| region | boss | entry, host frames (sectors) | entry headroom under 300 (the banners) | worst reachable | M6 headroom | tool |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| 1 | Blockade Breaker | 257 (67) | 43 | 7,150 | 1,350 | `tests/boss-stress.test.mjs` |
| 2 | Void Citadel | 272 (71) | 28 | 7,694 (L4) / 8,029 (L5) | 471 | `measure-boss-stress-r4.mjs` |
| 3 | Siege Spine | 268 (70) | 32 | 7,771 (L7) / 8,025 (L9) | 475 | `measure-boss-stress-field.mjs` |
| 4 | Bastion | 272 (71) | 28 | 8,060 (L10) | 440 | `measure-boss-stress-r2.mjs` |

The M6 VOID LANCE (the estimate that stood here, ~300 / ~120, is replaced by measurement): M6 Phase A measured the reticle (plan `m6-void-lance` §2), and stage 1 measures the built lance in every state - the worst 7,548 / 8,386 / 8,398 / 8,437 (section *M6 stage 1* above).

**Gates (`docs/runtime-wall-trace.json`; before = main `4767691`, ATR `33b1acb3`; M).**
| gate | before | after | source |
| --- | ---: | ---: | --- |
| worst fence margin | 1,260 (2-sweep-fire6) | 1,470 (2-sweep-fire6) | PAL audit, the trace |
| DMA-on maximum | 31,059 | 31,059 | the trace |
| PAL audit / clause failures | 0 misses, 58 replays / 0 | 0 misses, 58 replays / 0 | the trace |
| replays that enter the boss | 16 | 17 | the trace |
| boss routes, regions 2-4 (21 sessions: diag, dodge, finale), worst margin / DMA-on | – | 6,504 / 30,513, 0 misses, 0 clause failures | the routes |
| slot C, slot D (sectors, free) | 14 (46 B), 13 (25 B) | 15 (4 B), 14 (4 B) | the manifest |
| R4 slot F block (the Bastion) | 511 of 512 (as R2) | 508 of 512 | the manifest |
| slot A, window record, Light kernel, initial block, resident bytes | – | unchanged, 0 B (window packed 1,322 -> 1,319) | the manifest |
| ATR / boot BIN | `33b1acb3` / `46ce0c9b` | `eb77e4c2` / `a72b9ed8` | `dist/` |

**Tests.** Full `npm test` on the default build after the evidence's regeneration, twice: each **1,450 of 1,451** - the recorded `tests/preview.test.mjs:164` only, matched by name and first assertion; `failures:reconcile` PASS after each (0 NEW, 0 MOVED, 0 disappeared; the trace's clause failures 0). `tests/source-contracts.test.mjs`'s STATUS label check, red on main `4767691` (its Last update line), is green with the line rewritten. New / re-pointed with reasons: `tests/boss-order-scale.test.mjs` (the order, the colour rules, the curve's evidence, length and danger), `tests/boss-region-2.test.mjs` (the L, the one-slab wrecks), `tests/boss-r1-tuning.test.mjs` (the Breaker's guns 9 HP).

**ATRs for the owner's smoke** (`build/play/`, not committed; `atari800 -xl -pal -nobasic <absolute path>`): the whole game `boss-order-scale-full-game-eb77e4c2.atr` (= `dist/`), the boss routes (level 1 entered at sector 6, each region's boss at its first level's tier) `boss-order-scale-r1-breaker-6fb343e6.atr`, `boss-order-scale-r2-citadel-c823c589.atr`, `boss-order-scale-r3-spine-c224162b.atr`, `boss-order-scale-r4-bastion-d51b032e.atr`. Smoke checklist: [hardware-testing.md](hardware-testing.md) §38.

## The boss art pass: a palette per band row, the redrawn bosses (feat/boss-art) — `OWNER-SMOKE CANDIDATE` (2026-10-16)

Plan [plans/boss-art.md](plans/boss-art.md) (audit §1, the R3 study §2, variant B §3, the art §5, the owner's looks §9, Phase B §10); journal §AV. The owner chose variant B (a palette per band row by DLI, the band's size unchanged) and looked three times (Phase A, `854d4d7`, `3131f47`); Phase B followed without another stop.

**What the game does now.** The bosses of regions 1, 2 and 4 are lit from above: each switching band row has its own trim (COLPF1) and bulk shade (COLPF3), lighter on the top rows; COLPF0 and COLPF2 (the in-band shots, the b3 flash's pair) and PRIOR are unchanged.
* **R1 Blockade Breaker** (levels 1-3): light steel slabs with a rust trim, the dark red only in the recesses; 2 row switches (rows 1, 3).
* **R2 Bastion** (levels 4-6): redrawn on R3's recipe - a military olive-green trim (hue D, `$D6 / $D4 / $D4 / $D2`, the armour row grey `$04`; 118° from the ally steel `$88`) drawing the outlines; the laser cannons pointed finned spires with a long barrel and a squared muzzle brake (lit left, the trim on the shadow side; locked light steel over the grey bars, open amber on the plate, the barrel ring and the muzzle; the damage on the whole cannon, cracked and broken); the rail pods with a framed amber visor and a red lamp; the dome, the core gradient (orange top, red below) and the striped rail ends kept. 3 row switches (rows 1, 3, 4).
* **R3 Siege Spine** (levels 7-9): exactly as before (the owner's choice: no row palette, its data byte-identical to main's).
* **R4 Void Citadel** (levels 10-12): the gold trim; 1 row switch (row 3; the owner's choice, M6 headroom).
* **Mechanics, hit boxes, timings unchanged:** `scripts/boss-art-mechanics.mjs` identical to main in all four regions (module records, column map inputs, hull stops, armour, see-through cells, occupancy in every look, motion / fire / escort tables); the column map and stop lines after a real boss entry byte-identical to main's. Projectiles, beams, M0 and the capsule keep their colours.
* **Boss entry limit 300 host frames** (decision AV, standing; was 280): the gates in `scripts/runtime-wall-trace.mjs`, `tests/runtime-wall-trace.test.mjs` and `tests/slot-f.test.mjs` moved with that reason.

**How (native cost, M).** The band DLI's phase 0 publishes through `boss_pal_frame` (35 cycles): `VDSLST` to `boss_pal_dli`, which on each switching row (a DLI bit on the row before) writes COLPF1 and COLPF3 4 and 12 cycles after its WSYNC (54 cycles; the last 65, `VDSLST` back to `boss_dli`). A frame: R1 154, R2 208, R3 0, R4 100 cycles. The row palette's bytes live in the charset run's divider area (copied to slot D's BSS by `boss_pal_prepare`, slot C); a region without one runs exactly as before.

**Gates (`docs/runtime-wall-trace.json`; before = main `b1bd411`, ATR `77382e29`; M = MEASURED).**
| gate | before | after | source |
| --- | ---: | ---: | --- |
| worst fence margin | 1,260 (2-sweep-fire6) | 1,260 (2-sweep-fire6) | PAL audit, the trace (M) |
| DMA-on maximum | 31,059 | 31,059 | the trace (M) |
| PAL audit / clause failures | 0 misses, 58 replays / 0 | 0 misses, 58 replays / 0 | the trace (M) |
| replays that enter the boss | 16 | 16, each with R1's 2 switches in every band frame | the trace (M) |
| region 1's boss frames (director-complete-0..2), worst margin / DMA-on | 8,937 / 30,315 | 8,538 / 29,891 | `measure-boss-fight.mjs` (M) |
| boss-route frames (HARD dodge, 3,000 frames), worst margin R1 / R2 / R3 / R4 | 15,370 / 11,965 / 13,095 / 9,407 | 14,935 / 11,337 / 13,095 / 9,209 | the routes (M; DMA-on 27,580 / 27,993 / 27,897 / 28,503, 0 misses) |
| boss entry R1 / R2 / R3 / R4, host frames (sectors) | 249 (65) / 256 (67) / 256 (67) / 261 (68) | 249 (65) / 264 (69) / 260 (68) / 264 (69) | the routes (M); limit **300**: 51 / 36 / 40 / 36 left |
| stress, worst reachable R1 / R2 / R3 L7 (L9) / R4 | 6,996 / 7,723 / 7,771 (8,025) / 8,044 | 7,154 / 7,935 / 7,775 (8,029) / 8,148 | `tests/boss-stress`, `measure-boss-stress-*` incl. the switches (M-N; limit 8,500) |
| M6 headroom (8,500 − worst) | 1,504 / 777 / 475 / 456 | **1,346 / 565 / 471 / 352** — stale: **corrected 2026-10-20** to the values measured on `main` `3d59ded` with the boss order (§AX), **1,350 / 471 / 475 / 440** (R1 Breaker / R2 Citadel L5 / R3 Spine L9 / R4 Bastion; plan `m6-void-lance` §1.2) | the same |
| charset R1 / R2 (codes / sectors) | 105 / 7, 88 / 6 | 93 / 6, 99 / 7 | the manifest |
| slot C (sectors, code), slot D | 13, 1,662 B; 1,751 B | 14, 1,779 B (46 free); 1,767 B (25 free; BSS +16) | the manifest |
| slot A, window record, Light kernel, initial block, resident bytes | unchanged | unchanged, 0 B | the manifest |
| ATR / boot BIN | `77382e29` / `8b0977bd` | `33b1acb3` / `46ce0c9b` | `dist/` |

**Replays that differ from main inside a fight (not mechanics).** Before the boss entry every replay matches main frame for frame. Inside the fight two do not: `memory-integrity-atr-2-hunt-fire5` (one shot at frame 3694 hits module 3 where main's hit the hull, column 30 vs 29; one capsule fewer: the pickup gate 23 -> 22 events) and `director-complete-2-natural-sweep-fire0` (HARD's fight 3,410 -> 3,380 frames). Cause, MEASURED with a debug journal at `boss_shot_meet` on both builds: whether a drift step shows this frame or the next depends on whether `boss_motion` runs before or after the band's last line; the shot test reads the shown position, so hits follow the screen. Main had 107 of that replay's 822 shot tests with the step pending, this branch 5 (the switches' +154 cycles in the band). Pre-existing raster timing, not a hit-box change.

**The trace.** New observer fields `row_switch_*` and the clause: every band frame (phase 0 and phase 1 ran) shows exactly its region's switches, each on its row's first line, both stores done by cycle 14 (MEASURED on all four routes and the 16 default boss entries); frames cut before the band's end are counted apart (`row_switch_cut_frames`: one, `slot-e-pause-2`'s pause entry, which turns DMA off mid-frame - the first full trace's one clause failure until the clause said so, `d25af06`).

**Tests.** `tests/boss-art.test.mjs` (15, RED before the stress compositions counted the switches): the row palettes per region, the bytes in the divider area, the install's DLIs / colours / frame hook per route, each switch writing WSYNC / COLPF1 / COLPF3 only, the native cost 154 / 208 / 0 / 100, the flash pair >= 80 and the ally rule per row, PF2 pixels in every stage. Re-pins with reasons in `bd7f89d`. Full `npm test` on the default build after the evidence's regeneration, twice: each **1,409 of 1,410** - the recorded `tests/preview.test.mjs:164` only, matched by name and first assertion; `failures:reconcile` PASS after each (0 NEW, 0 MOVED, 0 disappeared; the trace's clause failures 0). A first run had one NEW, `tests/target-machine.test.mjs:39` - the preview's file suffix `"-a"` spelt Atari800's machine option; renamed `-one-palette` (`d682053`, the test unchanged), then the two runs above.

**ATRs for the owner's smoke** (`build/play/`, not committed; `atari800 -xl -pal -nobasic <absolute path>`): the whole game `boss-art-b-full-game-33b1acb3.atr` (= `dist/`), the boss routes (level 1 entered at sector 6, each region's boss) `boss-art-b-r1-boss-route-6c99ec41.atr`, `boss-art-b-r2-boss-route-ccbc37c3.atr`, `boss-art-b-r3-boss-route-536b3617.atr`, `boss-art-b-r4-boss-route-196d681d.atr`.
Smoke checklist: [hardware-testing.md](hardware-testing.md) §37. Banner task: [design/boss-banners/r2-bastion-note.md](design/boss-banners/r2-bastion-note.md) (entry headroom under 300: R1 51, R2 36, R3 40, R4 36 frames).

## Region 2's boss: the Bastion - the dome hangar, the armoured cannon bays, the sliding rails (feat/boss-region-2, S5-5) — `OWNER-SMOKE CANDIDATE` (2026-10-15)

Plan [plans/s5-boss-regions.md](plans/s5-boss-regions.md) §6.5 (Phase A §6.5.1-§6.5.6, the N-C candidate §6.5.7-§6.5.8, "B - the window" and the owner's looks §6.5.9-§6.5.13, Phase B finished §6.5.14); journal §AT, §AU. With it every S5 session is built: **S5 complete**, pending the owner's smokes. The owner's standing rule (§AU 6, 2026-10-15): **bosses do not save resources** - an extra charset or disk sector or more memory for quality is allowed while the hard gates hold (boss entry <= 280 host frames at the time - 300 since decision AV -, worst fence margin >= 500, the DMA gate 32,568, boss-sector stress <= 8,500, no resident byte without asking).

**What the game does now.** Levels 4-6 end on the **Bastion** (`assets/graphics/boss-regions/region-2/`, drawn by `scripts/boss-r2-art.mjs`). A still band hung from one overhead track: at the centre a round **dome hangar** with the **sphere core** inside it (an amber reactor with a white eye; a salvo launcher) and a single barred **gate** (the doors) at its foot; beside it a **laser cannon in an armoured bay** each side - the whole cannon always in view (a stepped steel spire; grey and unlit while locked, lit amber once open), its armour (the gate's bars) in the row under it, between the cannon and the player; outside them a **gun rail** each side running off the screen (three pod turrets, a striped buffer at its front).
* **Locked bays:** shots deflect off the armour; the cannon warns and fires through under it - its beam starts under the armour.
* **The window:** a rail's front-gun kill slides that rail one pitch inward and **opens that side's bay** (flash, tone): the armour gone, the cannon amber and hittable, its beam from the muzzle; no timer. The **second** kill slides the rail over the cannon - a standing cannon covered for good (invulnerable, still firing, its beam from under the rail's end), or an empty socket slid over. While a bay is open and its cannon stands, the gun whose fall would cover it pulses.
* **The gate:** locked until every cannon and rail gun is destroyed or covered; then amber, a flash and a held tone; a short phase (22 hit points); when it falls the escort stops, the core - its left flank armoured - is exposed and the finale begins; the core (74) falls last.
* **The escort** over the gate (its flash just before each), region 1's cadence (decision AI). **Lasers (AC):** one beam on level 4 (the cannons take turns), two on levels 5-6.
* Hit points: rail guns 15, cannons 8, gate 22, core 74 - **unchanged by Phase B's tuning** (every target held before any change).

**Gates (`docs/runtime-wall-trace.json`; before = the committed evidence of `3d83bbb`, the N-C candidate; M = MEASURED).**
| gate | before (`3d83bbb`, the N-C candidate) | after | source |
| --- | ---: | ---: | --- |
| worst fence margin | 1,260 (2-sweep-fire6) | 1,260 (2-sweep-fire6) | PAL audit, the trace (M) |
| DMA-on maximum | 31,059 | 31,059 | `docs/runtime-wall-trace.json` (M) |
| PAL audit / clause failures | 0 misses, 58 replays / 0 | 0 misses, 58 replays / 0 | the trace (M) |
| replays that enter the boss | 16 | 16 | the trace (M) |
| region 1's boss frames, worst margin / DMA-on | 8,897 / 30,315 | 8,937 / 30,315 (slot A's `boss_hit` -13 B shifted the code after it; the fights frame-identical in length) | `measure-boss-fight.mjs`, director-complete-0..2 (M) |
| region 2's boss frames, worst margin / DMA-on | 8,881 / 30,198 (32 sessions) | **5,804** / 29,984 (34 sessions; the worst a slide's column frame - the ring's flush, four passes of `boss_frame_timers`, the window build's trade for block bytes; gate >= 500) | region 2's routes (M) |
| boss entry R1 / R2 / R3 / R4, host frames (sectors) | 249 (65) / 253 (66) / 256 (67) / 261 (68) | 249 / **256 (67)** / 256 / 261 | the routes (M); limit 280; the banner task's headroom 31 / 24 / 24 / 19 |
| stress, region 2's worst reachable (level 4 / level 5) | 7,523 (level 4) | 7,723 / 7,615 | `tests/boss-region-2` (M-N; limit 8,500) |
| region 2's block | 512 of 512 B (look tail 81, data 28 of 29, code 402 of 402) | **511 of 512 B** (look tail 43, data 65 of 67, code 401 of 402; 509 used) | the manifest |
| region 2's charset | 76 codes / 5 sectors | **88 of 96 codes / 6 sectors** (the owner's pre-approved sector; nozzle codes 126-127 outside the run) | the manifest |
| slot A | 2,047 of 2,048 B | 2,034 of 2,048 B (16 sectors) | the manifest |
| slots C / D / E, install, window record, Light kernel, initial block | 1,662 / 1,663 / 511, 381, 1,322 of 1,387, 847 of 875, 13,623 B / 107 sectors | unchanged | the manifest |
| resident bytes | 0 | 0 B | the build |
| ATR / boot BIN | `cca70ae5` / `b9b9ca05` | `77382e29` / `8b0977bd` | `dist/` |

**The fight (R, the aiming bot's ratio, E / M / H seconds; level 4 / levels 5-6; plan §6.5.14). Before = after** (no hit point moved; the game's bytes unchanged by the tuning step):
| bot | level 4 | levels 5-6 | doors phase, MEDIUM |
| --- | --- | --- | --- |
| careful | 89.8 / **109.6** / 142.8 | 89.8 / **112.4** / 143.7 | 12.1 / 13.2 s |
| careful, leaving beams | 90.4 / 109.6 / 147.8 | 90.4 / 116.7 / 149.6 | 12.1 / 12.5 s |
| careless | 85.1 / 100.4 / 130.1 | 85.1 / 99.6 / 129.2 | 13.2 / 13.2 s |
| careless, leaving beams | 84.7 / 109.9 / 139.4 | 85.1 / 108.7 / 137.4 | 13.2 / 12.9 s |

MEDIUM's careful fight inside 90-120 s, EASY shorter, HARD not shorter; the doors phase 8-15 s with the time in the core (783 / 786 frames on MEDIUM). Escorts 8-12 a fight. **Fairness:** the core's reach lies under a beam or its volley; >= 22 warning frames left after leaving a beam on HARD. **The left edge:** `region-2-edge-left-1` holds the guard (the escort reaches a parked ship).

**Tests.** `tests/boss-region-2.test.mjs` (20): the bays (the armour row under the whole cannon, the locked cannon grey steel, the window, the beams' start per state, the cover), the rails, the gate, the core, fairness, stress. Full `npm test` on the default build after the evidence's regeneration, twice: each **1,393 of 1,394** - the recorded `tests/preview.test.mjs:164` only, matched by name and first assertion; `failures:reconcile` PASS after each (0 NEW, 0 MOVED, 0 disappeared; the trace's clause failures 0). A first run before the regeneration was complete had one NEW, `tests/github-showcase.test.mjs:194` ("the GIF predates the current ATR") - the GIF tool had not been run; `npm run showcase:gif` (the GIF's frames byte-identical, its ATR binding new) and `npm run showcase`, then the two runs above.

**The trace.** New observer columns `boss_exposed`, `bay_cells`, `bay_stops`, `bay_maps`, `laser_missiles`, `beam_rows`, `beam_armour`, `beam_below`, `jamb_map` and clauses on region 2's sessions (debug routes; the default evidence has no region 2 replay): the bays locked at the start with their armour, opened only by their rail's first kill (MEASURED: 1 frame after it), the armour gone and the shots meeting the muzzle row once open, a covered cannon never met again, no beam line in the cannons' rows, the armour row's beam bit per state, the gate's unlock condition, the core's flank, the careful bot's doors phase <= 15 s on MEDIUM. 34 sessions (the aiming bots on both level routes, `region-2-diag-*`, `-dodge-2`, `-finale-*`, `-edge-left-1`, the two-beam diag and finale): 0 clause failures, 0 misses.

**ATRs for the owner's smoke** (`build/play/`, not committed; `atari800 -xl -pal -nobasic <absolute path>`): the whole game `s5-5-phase-b-full-game-77382e29.atr` (= `dist/`), region 1's boss route `s5-5-phase-b-r1-boss-route-54a1cf6f.atr`, region 2's boss route level 4 `s5-5-phase-b-r2-boss-route-level4-045280c0.atr` and levels 5-6 `s5-5-phase-b-r2-boss-route-levels5-6-afa3f108.atr` (both byte-identical to the accepted `478389b` builds).
Smoke checklist: [hardware-testing.md](hardware-testing.md) §35; the `v0.3.0` release smoke §36 and the notes' draft [releases/v0.3.0.md](releases/v0.3.0.md). Banner task: [design/boss-banners/r2-bastion-note.md](design/boss-banners/r2-bastion-note.md) (entry headroom R1 31, R2 24, R3 24, R4 19 frames against ~25).

## The Light laser fighter a shot can catch (fix/interceptor-speed) — `OWNER-SMOKE CANDIDATE` (2026-10-14)

Plan [plans/interceptor-speed.md](plans/interceptor-speed.md); journal §AS.

**What the game does now.** Every Interceptor (the swarm, elite (a)'s
companion, the boss escort) can be hit by the player's shot in every phase
of its flight:
* **it hovers over the ship's centre**, not its left edge: the standoff
  tracks `(PLAYER_X + 6) & $FC`, the column the ship's shots fly up (on
  `main` it held one HPOS beside it and a ship under it never hit it);
* **its climbs are 3 lines a frame** (the shot's 6 closes on it; 8 outran
  it), the back-off stays 2; **the dive 4** (was 2), **the hover 64 frames**
  (was 100), **the top phase 64** (holds 16 / 27 / 37 frames on screen);
  the escort's longest life stays **121** frames, under the escort clock's
  128-frame floor, and still fires 1 / 2 / 3 lasers a visit; the swarm's
  longest life ~375 frames;
* **the laser's reload 40 / 31 / 20** (E / M / H; was 56 / 44 / 32): on
  EASY a fighter parked at the left edge still takes the escort's laser (17
  hits, `main` 17);
* **region 4's Void Citadel about a fifth lighter** (spires 9, core 23, lens
  21, cannons 14, guns 10, plates 8): the escort, centred on the ship, now
  takes shots meant for the boss.

It never rams; 3 hits as before (§AN); the window pad 4 -> 1 B keeps the
Light kernel at `$B478` (window record 1,322 packed, unchanged).

**Gates (`docs/runtime-wall-trace.json`; before = `main` `2394f63`).**
| gate | before (`main`) | after | source |
| --- | ---: | ---: | --- |
| worst fence margin | 1,260 (2-sweep-fire6) | 1,260 (2-sweep-fire6) | PAL audit, the trace (M) |
| DMA-on maximum | 31,483 | 31,059 | `docs/runtime-wall-trace.json` (M) |
| PAL audit | 0 misses, 58 replays | 0 misses, 58 replays | the trace (M) |
| clause failures | 0 | 0 | the trace (M) |
| replays that enter the boss | 14 | 16 | the trace's boss-entry clauses (M) |
| region 1's boss frames, worst margin / DMA-on | 9,191 / 29,821 | 8,869 / 30,211 | `measure-boss-fight.mjs`, director-complete-0..2 (M) |
| region 1's entry | 249 host frames | 249 | the same (M) |
| Light tick per Interceptor, worst | 528 | 532 | the catch harness, HARD, three live (M-N) |
| window record / Light kernel / initial block | 1,322 / 847 at `$B478` / 13,623 B | unchanged | the manifest |
| `DIRECTOR_RAM`, resident bytes | - | 0 B | the build |
| ATR / boot BIN | `fee54bea` / `62e40077` | `0f639496` / `e3d3b9e8` | `dist/` |

**Play (M).**
| | `main` | after | source |
| --- | --- | --- | --- |
| level 1 before the boss: Interceptors shot down / escaped | 42 / 27 | 67 / 2 | `measure-interceptor-play.mjs`, `--hit-trace` runs |
| held fire under one (the harness, every difficulty) | never killed | killed (31 frames, 4 shots on MEDIUM) | `tests/interceptor-speed.test.mjs` |
| road to the boss (sweep bot, E / M / H) | 75.7 / 76.2 / 66.0 s | 66.5 / 60.8 / 59.2 s | director-complete-0..2 |
| region 1 (and 2) fight (aiming bot, E / M / H) | 89.1 / 108.7 / 154.0 s | 97.4 / 111.0 / 152.7 s | the region routes, the ratio |
| region 3 fight | 89.5 / 118.8 / 150.1 s | 109.3 / 112.3 / 174.9 s | the same |
| region 4 fight | 92.6 / 107.3 / 154.3 s | 100.2 / 107.0 / 139.3 s | the same |
| parked at the left edge, hits E / M / H | 17 / 17 / 16 | 17 / 16 / 15 | `boss-park-left-N` |

Every fight inside the band (MEDIUM 90-120, EASY shorter, HARD not shorter).

**The trace (journal §AS.7, §AS.8; no clause changed).** The level-end stats
race the r4-immobile section recorded for two diagnostic region sessions is
**fixed**: the summary observer snapshots its shot counters at every
`stats_scan` entry, the game's own moment, and the level-end record takes the
snapshot - the check stays exact (the new timing had landed the race in
`director-complete-1`). The HARD laser-contact bot (class (a)) meets a beam
only whole and unshielded, escapes a beam to the ship's own limits (48 /
200) and sidesteps falling debris on the whole road; no memory writes.

**Tests.** `tests/interceptor-speed.test.mjs` 5: RED on `main` `2394f63` (5
of 5), GREEN here. Re-pinned with their reasons at the sites (exact layout
values only): the standoff's column and hover (`interceptor-standoff`), the
loop window (`interceptor-loops`), the reference model, admission and cadence
(`light-interceptor`), the record bytes (`light-wingman`), region 4's hit
points (`boss-region-4`). No floor, gate or budget moved.
The debris-effects replay's measured frames 5,000 -> 4,999 (owner approval
of 2026-10-14): the HARD fire-4 sweep bot now reaches the boss (entry at
frame 3,169), whose entry frame is set aside. Full `npm test` on the default
build: the first run 1,372 of 1,374 (that pin NEW - STOP, approved, re-pinned);
the second run 1,373 of 1,374, the one failure the recorded
`tests/preview.test.mjs:164`, matched by name and first assertion;
`failures:reconcile` PASS (0 NEW, 0 MOVED, 0 disappeared).

**ATRs for the owner's smoke** (`build/play/`, not committed; `atari800 -xl -pal -nobasic <path>`): the whole game `interceptor-speed-full-game-0f639496.atr` (= `dist/`, SHA-256 `0f639496...`), region 1's boss route `interceptor-speed-boss-route-d4c143b0.atr` (`node scripts/build.mjs --level=1:sector=6`, SHA-256 `d4c143b0...`).
Smoke checklist: [hardware-testing.md](hardware-testing.md) §34.

## The still Void Citadel: no drift, G2, no engines, no refuge at the core (fix/r4-immobile) — `OWNER-SMOKE CANDIDATE` (2026-10-14)

Plan [plans/s5-boss-regions.md](plans/s5-boss-regions.md) §6.4.8; journal §AR.

**What the game does now.**
* **Region 4's Void Citadel does not drift:** the band stays at position 32
  for the whole fight (the win's shake stays); regions 1-3 drift as before.
* **The whole ship on screen, centred:** the open bays closed up, the hull
  32 cells (16-47), the spires against its ends - 36 cells, HPOS 56-199, the
  same 8 clocks of black at both screen edges; every module in the player's
  shots (HPOS 56-208; centred as it was, the left spire would have been out of
  every shot).
* **No engines** (the vents at the hull's ends).
* **The pull is G2:** 2 colour clocks every 4 frames, a quarter of the ship's
  speed; leaving a warned axis beam against it leaves **36 / 28 / 21** warning
  frames (EASY / MEDIUM / HARD; rule >= 10).
* **No refuge beside the core:** the cannons are two cells wide (28-29,
  33-34), hugging the core; their beams meet the lens's edge to edge (x
  108-136). No x from which the lens or the core can be shot (112-122) is out
  of every weapon's reach. The gaps between the outer guns stay (the owner's
  answer 2, option 3): 48, 74-76, 86-92, 102-106, 138-144, 154-160, 170-172,
  182-184 with every weapon alive.

**Gates (`docs/runtime-wall-trace.json`; before = `main` `53847b2`).**
| gate | before (`main`) | after | source |
| --- | ---: | ---: | --- |
| worst fence margin | 1,260 (2-sweep-fire6) | 1,260 (2-sweep-fire6) | PAL audit, the trace (M) |
| DMA-on maximum | 31,483 | 31,483 | `docs/runtime-wall-trace.json` (M) |
| PAL audit | 0 misses, 58 replays | 0 misses, 58 replays | the trace (M) |
| clause failures | 0 | 0 | the trace (M) |
| region 1's boss frames, worst margin / DMA-on | 9,191 / 29,821 | 9,191 / 29,821 | `measure-boss-fight.mjs`, director-complete-0..2 (M) |
| region 1's entry | 249 host frames | 249 | the same (M) |
| region 4's entry | 261 host frames | 261 | the region route (M) |
| region 4's stress, worst reachable | 8,315 | 8,094 | `tests/boss-region-4.test.mjs` (M-N) |
| region 4's boss frames (the aim runs, E / M / H) | - | 7,163 / 30,277; 6,527 / 30,204; 6,849 / 30,440 | the aim runs (M) |
| resident bytes | - | 0 | the build |
| ATR / boot BIN | `3a8f014d` / `c473b3a1` | `fee54bea` / `62e40077` | `dist/` |

The trace's session summaries are unchanged against `main`; only the bindings
and the replay fingerprint moved (the install's bytes).

**The level-end stats race (fixed on fix/interceptor-speed, journal §AS.7):**
two diagnostic region route sessions (region-4-diag-1, finale-1) failed the
level-end stats clause here by one shot - a shot fired on the boss's hand-off
frame was counted by the observer, not by the game's `stats_scan`. The
observer now counts at `stats_scan`'s own moment; the check stays exact.

**Play (the aiming bot's ratio, region 4's level route):** **92.6 / 107.3 /
154.3 s** (EASY / MEDIUM / HARD; S5-4 91.8 / 102.2 / 158.3); hits on the bot
11 (2 laser) / 17 (1) / 21 (3); deaths 2 / 2 / 3; escorts 13 / 15 / 18.
Hit points: spires 11, the core 29, its lens 26, cannons 18, guns 12, plates
10.

**Budgets (M).**

| | value | note |
| --- | ---: | --- |
| install | 381 of 384 B | +7: the drift's direction from the region's data |
| region 4's charset | 864 B, 7 sectors | 108 of 128 codes (+2) |
| region 4's block (slot F) | 406 of 512 B, 4 sectors | unchanged |
| region 4's entry | 68 sectors, 261 host frames | limit 280: **19 left** |
| slot A, C, D, E, window, Light kernel, initial block | unchanged | 2,047 / 1,662 / 1,663 / 504 / 1,322 / 847 / 13,623 B |

**R4's stress headroom (for M6):** region 4's worst reachable boss frame is
**8,094** native of **8,500** (S5-4: 8,315) - **406 left**; a still band never
shows the drift's worst positions.

**The banner task's entry headroom (the owner's answer 4):** 19 frames left
against the ~25 the banner is expected to cost - left to the banner task, with
its options (a smaller banner; the banner replacing the loading screen's
gun-row data; reclaimed entry frames; an owner decision on the limit),
[design/boss-banners/r4-void-citadel-note.md](design/boss-banners/r4-void-citadel-note.md).

**Tests.** `tests/boss-region-4.test.mjs` 15 (+3: the band never moves,
everything on screen and in reach, no refuge in the endgame's reach): RED on
`main` 6 of 15 (with this branch's coverage model), GREEN here; fairness
passes on `main` too (a guard). Re-pinned with their reasons at the sites: the
hit points, G1's 8 -> G2's 4 frames, the deck 14-49 -> 16-47. Full `npm test` twice on the default build: 1,369 tests, 1,368 pass; the one failure is the recorded `tests/preview.test.mjs:164`, matched by name and first assertion; `failures:reconcile` PASS both times (0 NEW, 0 MOVED, 0 disappeared). No other test re-pinned.

**ATRs for the owner's smoke** (`build/play/`, not committed; `atari800 -xl -pal -nobasic <path>`): the whole game `r4-immobile-full-game-fee54bea.atr` (= `dist/`, SHA-256 `fee54bea...`), region 4's boss route `r4-immobile-r4-boss-route-cb1ae4f0.atr` (level 10, `node scripts/build.mjs --level=1:sector=6 --boss-region=4`, SHA-256 `cb1ae4f0...`).
Smoke checklist: [hardware-testing.md](hardware-testing.md) §33.

## Region 4's boss: the Void Citadel and its gravity well (feat/boss-region-4, S5-4) — `OWNER-SMOKE CANDIDATE` (2026-10-14)

Plan [plans/s5-boss-regions.md](plans/s5-boss-regions.md) §6.4 (Phase A §6.4.1-6.4.5,
Phase A-2 §6.4.6, as built §6.4.7); journal §AQ.

**What the game does now.**
* **Levels 10-12 end on the Void Citadel** (`VOID CITADEL` on the loading
  screen): an octagonal fortress, one deck end to end, a black void core at
  the centre with its lens under it, a laser cannon hugging the core on each
  side, three guns each side, a salvo spire against each end of the hull, a
  one-row armour belt.
* **The gravity well:** while either spire stands, the ship is pulled sideways
  towards the well's axis - 2 colour clocks every 8 frames (G1), a quarter of
  its own speed; never while dying or respawning, never after the defeat; the
  core pulses (its hit flash every 16 frames); a **white gravity column**
  (missile M0, a travelling S-wave) shows the axis under the core.
* **The axis is danger, not a refuge** (owner answer 4): the core fires its
  own beam down the column from its lens - the column flares in the warning
  and gives way to the beam; the lens cannot be hurt while a spire stands.
  Both spires destroyed: the pull, the pulse and the column stop at once; the
  lens is then exposed (fires once at once), and the core falls after it.
* Three lasers on levels 10-12 (the two cannons and the lens: the engine's
  four laser slots hold at most four emitters); the escort as region 1's,
  the final salvos on (floor 12), the b3 flash on every module.
* **Every region:** the band DLI writes COLPF2 first under the band, so the
  player's shot keeps its colour on the first line under the boss.
* Regions 1-3 otherwise unchanged; region 2 is still region 1's copy.

**Gates (`docs/runtime-wall-trace.json`; before = `main` `e7d9020`).**
* 58 replays, 0 clause failures, 0 miss events, PAL audit PASS.
* Worst fence margin **1,260** (`2-sweep-fire6` f311) and DMA-on **31,483**,
  unchanged. Every replay's summary (frames, the boss's frames, the
  level-end summaries, the guards) equal to `main`'s. Region 1's boss frames
  (director-complete, boss rows, `scripts/measure-boss-fight.mjs`) worst
  margin 9,219 -> **9,191**, DMA-on 29,902 -> **29,821** (the scanline fix's
  store order and the M0 publish in the shared slot D). 14 boss entries,
  **249** host frames each (region 1's route).
* The left-edge guard (`boss-edge-left-1`): 19 escorts, 17 hits, unchanged;
  `lower-playfield-laser-contact-atr-hard` unchanged.
* Region 4's route sessions (the well's clause, the finale clause): seven
  sessions, every clause holding, boss frames worst margin **6,765**, DMA-on
  **30,429** (plan §6.4.7); the level route's aiming runs (E / M / H) 7,503 /
  6,881 / 7,077, DMA-on 30,090 / 30,433 / **30,503** (gate 32,568).
* Stress (native, `npm test`): region 4 **8,315** reachable (limit 8,500);
  every other composition **+14** (the column's publish runs in every
  region): region 1 7,032 -> 7,046; the tier-4 fixture 7,822 -> 7,836 (warn)
  / 6,866 -> 6,880 (beam); the finale layouts 6,701 -> 6,715; region 3 7,810
  -> 7,824 / 8,063 -> 8,077 (level 7 / 9; its pin 8,750); 0 frames with a
  kill and a spawn.

**Play (the aiming bot's ratio, region 4's level route):** **91.8 / 102.2 /
158.3 s** (EASY / MEDIUM / HARD); hits on the bot 4 (2 laser) / 7 (3) / 10
(3); escorts 12 / 14 / 18. **Fairness:** leaving a warned axis beam against
the pull and the drift - worst 5 frames, **35 / 27 / 20 frames of the
warning left** (rule: >= 10 on HARD).

**Budgets (M).**

| | value | note |
| --- | ---: | --- |
| region 4's block (slot F) | 406 of 512 B, 4 sectors | look tail 80 B in its 110, the well's code 296 B (`BOSS_G_CODE`) |
| region 4's charset | 848 B, 7 sectors | 106 of 128 codes |
| region 4's entry | 68 sectors, 261 host frames | limit 280 |
| slot D / slot E | 1,663 B (13) / 504 B (4) | +2 (laser_publish's tail jump) / +8 (the column's HPOS publish) |
| slot A, install, slot C, window, Light kernel, initial block | unchanged | 2,047 / 374 / 1,662 / 1,322 / 847 / 13,623 B |

**R4's stress headroom (for M6, the VOID LANCE runs in the boss sector):**
region 4's worst reachable boss frame is **8,315** native of **8,500** - **185
left**; the biggest region 4 costs on it, the reclaim candidates: the lasers'
warning heat step on a kill frame (~770 native), the well's step and pulse
request (154), the second kill of a two-kill frame (plan gameplay-variety §3.5).

**Design rules (the owner, 2026-10-14):** a module that gates the end of
the fight must not sit at the band's extreme ends; a boss's signature
mechanic must create danger, not a refuge. **PMG in the boss sector:** the
gravity column is M0 (region 4); **P1 / P2 free for the M6 VOID LANCE
reticle**; M1 / M2 the lasers; P3 / M3 the capsule.

**Tests.** New `tests/boss-region-4.test.mjs` (12): RED on `main` (11 of 11,
the twelfth added with the covered lens), GREEN here. Re-pointed / re-pinned
with their reasons at the sites (plan §6.4.7). Two full `npm test`
runs on the default build: 1,366 tests, 1,365 pass, 1 fail each (the
recorded preview test); `npm run failures:reconcile` after each: **0 NEW,
0 MOVED**; the trace 0 clause failures.

**ATR** `3a8f014db53f01848c9bffee2bd498ef3f8e7d819610a1c9e8e37d5c1c61da5e`,
**boot** `c473b3a1d5e4d72eb582fda5ab477d6e493d7ccf1f8e7c393e0a549616a9d79b`.
Smoke checklist: [hardware-testing.md](hardware-testing.md) §32.

## Region 1's twin laser cannons, the hull spine, the armour belt (feat/boss-r1-twin-lasers) — `OWNER-SMOKE CANDIDATE` (2026-10-13)

Plan [plans/boss-r1-twin-lasers.md](plans/boss-r1-twin-lasers.md) (Phase A §1-§8,
Phase A-2 §9, as built §10); journal §AP.

**What the game does now.**
* **Two laser cannons** on region 1's boss (and its copies, regions 2 and 4),
  left and right of the centre (columns 21-23 behind plate-c, 41-43 behind
  plate-f): one laser fired from them in turn - never two beams at once,
  each cannon's first shot as its plate falls, strict turns at one cannon's
  cadence (306-307 frames on MEDIUM), the survivor alone. gun-1 in the
  central slot (behind plate-d).
* **A continuous hull spine** along the band's top, engine to engine: every
  gun and cannon hangs from it by a strut; it stops every shot and never
  breaks. **The plates are a one-row armour belt** (row 4), each still in
  front of every column of its weapon.
* **The rows under the belt are the playfield's** (the owner's smoke: shots
  turned grey there): the display list ends the band under its last row
  with a cell, so a player shot, a boss shell or an escort's laser under the
  boss has the playfield's charset and colours. The first line under the band
  still takes part of the band's colours for the DLI's write time, as main's
  line 88 did (pre-existing, measured).
* Rule (B) as recorded (a): only gun shots wait on a module-kill frame; a
  laser warning may start on it. The b3 flash and the PF2 art rule on both
  cannons in every stage; P1 / P2 unused.

**Gates (`docs/runtime-wall-trace.json`; before = `main` `7b84d89`).**
* 58 replays, 0 clause failures, 0 miss events, PAL audit PASS.
* Worst fence margin **1,260** (`2-sweep-fire6` f311) and DMA-on **31,483**,
  unchanged. Boss frames (director-complete, boss rows) worst margin 8,558 →
  **9,219**, DMA-on 29,932 → **29,902**. 14 boss entries, **249** host frames
  each (65 sectors; limit 280).
* The left-edge guard (`boss-edge-left-1`): 19 escorts, 17 hits;
  `lower-playfield-laser-contact-atr-hard`: contact on emitter-r's beam, 10 →
  0 units (the bot's park moved to emitter-r's lens; the clause unchanged).
* Stress (native): region 1 7,019 → **7,032**; the tier-4 fixture 8,018 →
  **7,822** (warn) / 6,866 (beam) - the fixture now drops plate-c, its slot-1
  emitter's cover; regions 2-4 finale 6,701; region 3 7,810 / 8,063 (level 7 /
  9; its pin 8,750); 0 frames with a kill and a spawn.

**Play (the aiming bot's ratio).** Region 1: **89.1 / 108.7 / 154.0 s** on
EASY / MEDIUM / HARD (main 82.4 / 108.3 / 150.5); plates a, b, c, g, h 12 →
8, d and e 16 → 10, f 8 → 6.

**Budgets (M).**

| | value | note |
| --- | ---: | --- |
| slot D | 1,661 B, 13 sectors, 43 B RAM free | main 1,655: the band measure +31; the twins' hand-over and hooks, net of the admission moved to slot E, -25 |
| slot E | 496 B, 4 sectors (was 366, 3) | the lasers' admission and the twins' index and gate (`BOSS_TWIN`) |
| install | 374 of 384 B | the shown band's list and its four patched operands |
| region 1 | 16 modules, 105 of 128 codes, charset 840 B / 7 sectors, look tail 110 B | regions 2 and 4 the same |
| entry | 65 sectors (R1, R2, R4), 67 (R3) | 249 host frames |
| slot A, slot C, window, Light kernel, initial block | unchanged | 2,047 / 1,662 / 1,322 / 847 / 13,623 B |

**Tests.** New: `tests/boss-r1-twin-lasers.test.mjs` (14): RED on `b7ccf87`
(9 of 14 with Phase A-2's data; the 3 route tests of regions 1, 2, 4 with
the new data and the old boss code), GREEN here. Re-pointed and re-pinned
with their reasons at the sites (plan §10.5). Two full `npm test` runs on the
default build: 1,354 tests, 1,353 pass, 1 fail each (the recorded preview
test); `npm run failures:reconcile` after each: **0 NEW, 0 MOVED**; the trace
0 clause failures. (A first run had found one NEW - AUD-02's shipped module
count, 15 -> 16 - re-pinned at `8d93d6c`, and both runs repeated.)

**ATR** `3c8f1110129242fde50baf91c02877ac3a1c1b1eeaac5c44cf15904d71e24dd9`,
**boot** `a187caef40b84465d9f70e8d0e3e94296ea5bd39c3a9323fa73a82329b313781`.
Smoke checklist: [hardware-testing.md](hardware-testing.md) §31.

## Region 3's boss: Siege Spine and its force field (feat/boss-region-3, S5-3) — `OWNER-SMOKE CANDIDATE` (2026-10-13)

Plan [plans/s5-boss-regions.md](plans/s5-boss-regions.md) §6.3 (Phase A §6.3.1-6.3.5,
the owner's answers §6.3.6, as built §6.3.7); journal §AO.

**What the game does now.**
* **Levels 7-9 end on Siege Spine** (`SIEGE SPINE` on the loading screen): a
  segmented spine with dorsal spikes, a generator sphere at each end, the
  domed siege cannon (a laser on every tier), two more emitters and two guns
  behind plates, two open guns near the ends.
* **A force field** under the spine, in the band's front row, in two halves:
  while a half's generator stands, every player shot into it stops on the
  field (the deflection, no damage); the boss's guns and lasers fire through.
  A generator destroyed: its half collapses column by column from that end.
* The escort (region 1's cadence), the final salvos (floor 12), the b3 hit
  flash, rule (B) - as region 1. No sprite: P1 / P2 stay unused.
* Colours: steel plates, a dark steel hull, a **violet** trim and field (`$66`,
  hue 294°, against the levels 7-9 ally steel `$84` at 226°).
* Regions 1, 2 and 4 are unchanged (2 and 4 still copies of region 1).

**Gates (`docs/runtime-wall-trace.json`; before = `main` `9b7ccaf`).**
* 58 replays, 0 clause failures, 0 miss events, PAL audit PASS.
* Worst fence margin **1,260** (`2-sweep-fire6` f311) and DMA-on **31,483**,
  unchanged. Region 1's fights frame for frame as before (1,985 / 2,619 /
  3,359); its entry **249** host frames. Boss frames (director-complete, boss
  rows): 8,569 → **8,558**, DMA-on 29,884 → **29,932**.
* Region 3 (focused runs on `--boss-region=3`, debug route): entry **253**
  host frames, 66 sectors (limit 280); boss frames worst margin **7,396**
  (level 9, MEDIUM), DMA-on max **30,668**; the field's clause - 0 hit points
  lost behind a powered half, deflections shown, no field glyph left in a
  fallen half, both halves down before the chain - on all seven sessions.
* Stress (native): region 1 7,006 → **7,019**, the tier-4 fixture 8,006 →
  **8,018** (the brief's 7,805 baseline was stale); region 3 level 7
  **7,782**, level 9 **8,007** (its pin 8,750; reachable limit 8,500); 0
  frames with a kill and a spawn.

**Play (the aiming bot's ratio).** Region 3: **89.5 / 118.8 / 150.1 s**
(levels 7-8) and **109.4 / 118.2 / 152.0 s** (level 9) on EASY / MEDIUM /
HARD; escorts 10 / 12 / 13 and 12 / 13 / 14. The owner's hit points (generators
16, plates and guns 10, cannon 20) gave 118.8 / 128.8 s MEDIUM; one more step
(generators 14, plates 8, cannon 18, emitters 2-3 16) brings level 9 inside
120, but levels 7-8 stay at 118.8 s: the generators' reach windows at the
band's ends bind the fight, not the hit points - about 105 s needs the
generators moved inward (the owner's smoke, or M8). **HARD is far longer than
MEDIUM, for M8.**

**Budgets (M).**

| | value | note |
| --- | ---: | --- |
| slot D / slot E | 1,655 B (13 sectors) / 366 B (3) | +8 / +8: the field's gated calls (frame, SECTOR_COMPLETION) |
| region 3's block (slot F) | 323 of 512 B, 3 sectors | look tail 80 B, the field's code 213 B from `$526E` |
| region 3's charset | 864 B, 7 sectors | 108 of 128 codes |
| slot A, install, slot C, window, Light kernel, pickup tail, initial block | unchanged | 2,047 / 362 / 1,662 / 1,322 / 847 / 9 B / 13,623 B |

**Tests.** New: `tests/boss-region-3.test.mjs` (7), `tests/slot-f-write-clause.test.mjs`
(5), RED on `main` (7 of 7; the clause file fails to import), GREEN here.
Re-pointed with their reasons at the sites: plan §6.3.7. Two full `npm test`
runs on the default build: 1,340 tests, 1,339 pass, 1 fail each (the recorded
preview test); `npm run failures:reconcile` after each: **0 NEW, 0 MOVED**;
the trace 0 clause failures.

**ATR** `e079093ef92bafd5256235e60be4b24fcdde1327b239797c1eb0be14334ba5f9`,
**boot** `508991fa90de54a671cfca462500b4775548cfbb104a7e1019881b70da5f79d3`.
Smoke checklist: [hardware-testing.md](hardware-testing.md) §30.

## The tougher Light laser fighter (feat/interceptor-armour) — three hits, the pod flash on a hit it survives — `OWNER-SMOKE CANDIDATE` (2026-10-12)

Plan [plans/interceptor-armour.md](plans/interceptor-armour.md) (§10 the
owner's answers and the placement, §11 as built); journal §AN.

**What the game does now.**
* **Every Interceptor takes 3 hits** — the swarm, elite (a)'s companion and
  the boss escort — from its archetype record; no wave or difficulty bonus
  (`wave_flags` bit 5 stays unused). 1 hit until now.
* **A hit it lives through flashes its red pods** for 3 frames (the hit frame
  and the next two) on that Interceptor only: its two cells drawn with bit 7
  cleared, so colour 3 shows `COLPF2`. No colour register, no blink, no small
  explosion.
* **The kill is as before:** 21 points, the debris, the slot released on the
  kill frame (equal, frame for frame, to a one-hit-point kill — the A/B test).
* The standoff, the loops, the climb-out (§AK) and the boss escort's flow
  (§AI) are unchanged.

**Gates (`docs/runtime-wall-trace.json`; before = `main` `2f7e615`).**
* 58 replays, 0 clause failures, 0 missed frames, 0 overruns, PAL audit PASS.
* Worst fence margin 1,287 → **1,260** (`2-sweep-fire6` f311, a Light
  admission frame). Decision L4 accepted 1,285 and STOPs only below 1,000;
  1,260 is 25 under it, the cause the flash's admission clear and per-Light
  work (+14 cycles per live Interceptor per frame).
* DMA-on maximum 31,443 → **31,483** (`weapon-pickup-2-hunt-fire4` f2,361;
  gate 32,568).
* **Boss frames — method:** the rows of the three `director-complete-*`
  replays with the boss on (`boss_state >= 1`), the boss-entry row set aside
  as the full run does, each row's line-238 fence margin by the PAL audit's
  own computation (`scripts/pal-timing-audit.mjs` `auditSession`) and its
  DMA-on wall cycles; the worst over the three replays. 8,359 → **8,569**
  (`director-complete-2`), DMA-on 29,987 → **29,884**. Boss stress unchanged
  (the boss slots are untouched).
* Boss entry **249** host frames, 65 sectors (limit 280).
* 14 boss entries in the run (16 on `main`): `debris-effects-2-sweep-fire4`
  and `capital-muzzle-ring-2-sweep-fire4` (HARD, lives not held, not hunting
  bots) now lose their last life before the boss. Every hunting replay still
  reaches it; HARD keeps six replays through the boss sector (plan §11.6).

**Play (the sweep bot, lives held; the fight by the aim proxy).** The road to
the boss 68.8 / 65.5 / 56.1 → **75.7 / 75.7 / 65.5 s** (EASY / MEDIUM / HARD);
the fight 86.5 / 103.0 / 154.4 → **82.4 / 108.3 / 150.5 s** (no retune: MEDIUM
inside 90-120, EASY shorter, HARD not shorter); escorts 9 / 12 / 17; the
no-kill swarm arms 9 of 9 on every difficulty.

**Budgets (M).**

| | value | note |
| --- | ---: | --- |
| Light kernel record | **847 of 875 B** (7 sectors) | 865 before: the flash +18 B in the kernel; the boss entry's tail (theme start, title, boss code read; 32 B) cold in every region's theme run at `$7A48`, the HUD booster backup inlined into the head |
| window record / free tail | 1,322 of 1,387 B / **971 B** | the window untouched |
| C extension record | 746 of 747 B | `light_admit` clears the flash |
| pickup record / `PICKUP_CODE` fill | 1,191 of 1,259 B / **9 B** | 20 B before |
| BROADSIDE, `hull_sequence_reserve` | unchanged | M3-H keeps its 98 B |
| RAM | `light_flash[4]` `$8137-$813A` | unowned left `$813B-$813F` (5 B) + `$85E6-$85EE` (9 B); M3's P8 needs a new home (plan `m3-waves-heavy`, note of 2026-10-12) |
| initial block, boot, total sectors | unchanged | 13,623 B, 107, 213 |

**Tests.** New: `tests/interceptor-armour.test.mjs` (4), RED on `main` (4 of
4), GREEN here. Re-pointed and re-pinned, each with its reason at the site:
plan §11.7. Two full `npm test` runs on the default build: 1,328 tests, 1,327
pass, 1 fail each (the recorded preview test); `npm run failures:reconcile`
after each: 1 matched, **0 NEW, 0 MOVED**; the trace 0 clause failures.

**ATR** `581fa463943859d6d8f1fe1dc0a2854621cd389757ee5c4d22670724f6618ccd`,
**boot** `70643ea4ddbcfc79aed3932f6b5193f82145b56aa8385802d7bd0999f0a2136c`.
Smoke checklist: [hardware-testing.md](hardware-testing.md) §29.

## Boss polish — the module hit flash, vanishing HULL quarters, the boss title — `OWNER-SMOKE CANDIDATE` (2026-10-12)

Plan [plans/boss-polish.md](plans/boss-polish.md) (§11 as built); journal
§AL (the names, the banners, the Bastion shape) and §AM (the boss entry's
280-frame limit). Owner design input: [design/boss-banners/](design/boss-banners/).

**What the game does now.**
* **A hit a boss module lives through flashes the module** (owner choice b3):
  bit 7 of its non-blank cells toggled for 3 frames, so its amber turns the
  hull's dark red (and a dark-red cell amber), then back. No colour register is
  written and no small explosion shows. A kill keeps the spark; a hit that does
  no damage keeps the deflection; the hit sounds are unchanged.
* **Every plate stage carries amber** so the flash shows (region 1's art,
  regions 2-4 copy it): the intact plate's bottom rim and rivets, the cracked
  plate's glowing cracks, the capped plate's band and crack. Owner-accepted
  2026-10-12. **The art rule for every later boss:** every damage stage of every
  destructible module has visible colour-3 pixels (see "Boss art rule" above);
  `tests/boss-polish.test.mjs` holds it for every region.
* **Spent HULL quarters vanish**, as spent BOOST cells do, in normal sectors
  and in the boss sector.
* **The boss loading screen** reads `WARNING`, then the boss's name and
  `INCOMING`: BLOCKADE BREAKER, BASTION, SIEGE SPINE, VOID CITADEL for regions
  1-4 (region data; 7 host frames after WARNING on every route).

**Gates (`docs/runtime-wall-trace.json`; before = `main` `26ad91d`).**
* 58 replays, 0 clause failures, 0 missed frames, PAL audit PASS.
* Worst fence margin **1,287** (`2-sweep-fire6`) and DMA-on **31,443**
  (`weapon-pickup-2-hunt-fire4` f2,356), unchanged.
* The boss fights frame for frame as on `main` (fight frames 2,084 / 2,492 /
  3,447); the A/B test proves the flash changes no gameplay byte.
* Boss frames (director-complete, boss-sector rows): worst margin 8,359,
  DMA-on 29,987. Boss stress, region 1: 6,987 → **7,006** (limit 8,500).
* Boss entry **249** host frames (65 sectors, 16 entries; limit **280**,
  decision AM).

**Budgets (M).**

| | value | note |
| --- | ---: | --- |
| slot A | **2,047 of 2,048 B** | 1 B free |
| slot E | **358 B, 3 sectors** (373 of 576 B RAM) | 254 / 2 before; the M6 torpedo needs another home (plan §10.4) |
| install | 362 of 384 B | |
| Light kernel record | 865 of 875 B | 866 before (the WARNING records' 19 B out, the title call's 14 in) |
| window record / free tail | 1,322 of 1,387 B / **946 B** | the window untouched |
| initial block, slot C, slot D, slot F, the charset | unchanged | 13,623 B; 13 / 13 sectors; 110 B; 976 B, 122 codes |

**Tests.** New: `tests/boss-hit-flash.test.mjs` (6) and
`tests/boss-polish.test.mjs` (9), 13 of the 15 RED on `main`. Re-pinned or
re-pointed, each with its reason at the site: plan §11.3. Two full `npm test`
runs on the default build: 1,324 tests, 1,323 pass, 1 fail each (the recorded
preview test); `npm run failures:reconcile` after each: 1 matched, **0 NEW,
0 MOVED**; the trace 0 clause failures.

**ATR** `ddf01a9fdd53a0adb2060509c401d74d8c02981286bf7c59bbe1263254cc8049`,
**boot** `186739b23680f4a347dd30835685ba5128ebc1dba2be0f67206b01c4ba8a015d`.
Smoke checklist: [hardware-testing.md](hardware-testing.md) §28.

## No more kamikaze runs — the standoff: hold above the player, fire only in the player's column, loop twice in level 1, climb out — **OWNER-ACCEPTED** (owner smoke passed 2026-10-12, merged at `26ad91d`)

Plan [plans/interceptor-standoff.md](plans/interceptor-standoff.md) (§11 the
standoff as built, §13 the loop as built); journal §AK points 1-11. The
owner's finding after the escort flow: the Interceptor chased at the
player's own top speed, so every pass ended rammed or shot down. The owner's
smoke of 2026-10-11 then found the Interceptor climbing off the top of the
swarm and never coming back (answers L1-L5 of 2026-10-12, then E1/E2, then
Q1/Q2 of Phase B).

**What the game does now.** Every Interceptor, in the level waves and as the
boss escort (variant R, owner answers Q1/Q2 of 2026-10-11):
* descends as before (2 lines a frame, one cell sideways every other frame) to
  **7 rows above** the player and holds there;
* backs off upwards while the player is **under 6 rows** below it;
* each Light slot holds **2 rows higher** than the one before, so a swarm
  stacks instead of merging into one cell;
* fires its laser **only in the player's column** (1 / 2 / 3 shots a visit,
  EASY / MEDIUM / HARD);
* ends its standoff after **100 frames**.

Then (owner answers L1, L2, E1; AK points 9-11):
* **level 1's swarm and elite (a) Interceptors loop twice** - a wave's
  `loops` (0-3, Interceptor waves only, wave_flags bits 6-7). Each loop climbs
  to the slot's **top-hold row** (y 32 / 48 / 64 for slots 0 / 1 / 2, on
  screen), holds 39 frames without firing, dives back and flies the standoff
  again. The longest life is 399 frames;
* after the last loop it **climbs out upward** at 8 lines a frame, as R does,
  and frees its slot;
* **the boss escort keeps 0 loops**: one pass, its longest life 121 frames,
  under the escort clock's 128-frame floor.

**Why the exit is always up (E1 (b)).** The owner asked for an exit by the
nearer vertical edge, never down through or next to the player's column. The
Interceptor tracks the player's column at the player's top speed, so the
28-HPOS clearance that rule needs never opens: in all 58 replays no exit
would have gone down (plan §13.5). The visible alternative, "break away
sideways, then dive", needs a window record of 1,423 of 1,387 B. It is in the
backlog below as an option after the window levers.

**The swarm's rows (owner answer Q1 of Phase B).** With two loops the swarm's
Interceptors live about 400 frames and its Wingman column waits for the last
of them. HARD's 384-row cut (+768 frames) cancelled two of the column's
three, so the swarm is **384 → 408 rows**. With no kills all 9 Lights arm on
every difficulty (the last at +814 / +813 / +814 frames, HARD's cut at +816:
2 frames to spare), and the swarm ends at +1,020 / +1,013 / +1,014. A player
who kills ends it early as before: the sweep bot's swarm lasts
13.2 / 14.3 / 10.1 s (E / M / H).

**The debris-shot fix (owner answer Q4).** A lethal shot on a debris piece
handed the PairShot loop a garbage slot, so a higher shot skipped its move and
the level-end summary counted it twice. `light_shot` now calls the target path
and restores X: +4 B in the Light kernel's record, ~+12 native cycles per
player shot no Light owns.

**The fight's length (owner answer Q6).** Region 1's plates b-g are 4 HP
lighter, and every gun goes 14 → 12. Regions 2-4 copy region 1.

| By the aiming bot, as the ratio | EASY | MEDIUM | HARD |
| --- | ---: | ---: | ---: |
| before (`main`, the escort flow) | 101.1 s | 125.9 s | 142.8 s |
| **after** | **86.5 s** | **103.0 s** | **154.4 s** |

MEDIUM is inside 90-120 s, EASY is shorter, HARD is not shorter. The escort
flow's temporary acceptance of up to 126 s (AI point 5) has ended (AK point
6); `tests/boss-r1-tuning.test.mjs` holds MEDIUM to 120 s again.

**Play (M, all 58 replays).** No Interceptor met the fighter. Level 1's hits
before the boss are laser only. The three HARD hunting bots (`memory-integrity`
hunt 5 / 6 / 7) step away from an Interceptor's laser (owner answer L5, kept
by E2: their policy only, every other replay unchanged), so they keep
reaching the boss. Without the dodge each loop doubles the laser time over a
bot that sits in the column, and all three died before the boss.

**The left-edge guard (owner answer Q5).** `boss-edge-left-1` runs 7,400
frames; the clause is unchanged. The `n2` control still gets no escort.

**The laser-contact replay (AK point 8).** A debris piece from sector 5 hit
the HARD laser-contact bot in the boss sector's run-in; that debris behaviour
is designed and happens on `main` too (class (a)). The bot now steps away from
falling debris while the boss is due, in its own policy only.

**Gates (`docs/runtime-wall-trace.json`, the PAL audit; before = `main`).**
* 58 replays, 0 clause failures, 0 missed frames, PAL audit
  PASS.
* Worst fence margin 1,423 → **1,287** (`2-sweep-fire6`). The owner accepted
  1,285 (L4; STOP below 1,000). The binding rows are Light admission frames:
  the loop count's store at admission is 13 cycles.
* DMA-on maximum 31,310 → **31,443** (`weapon-pickup-2-hunt-fire4` f2,356): over the 31,200 target,
  under the 32,568 gate, accepted by the owner (AK point 7).
* Boss frames (the director-complete replays): worst margin **8,427 (`director-complete-2` f3,643)**,
  DMA-on **29,846**.
* Boss stress, the reachable worst for region 1: 6,979 → **6,987** (limit
  8,500).
* Boss entry **245** host frames (64 sectors, 16 entries), under the
  250 bound.

**Budgets (M).**

| | value | limit |
| --- | ---: | --- |
| window record (packed) | **1,322 of 1,387 B**, 11 sectors, 65 B free | the owner: any further resident byte is a STOP until the window levers (order B, after S5 / M3-H / M3) |
| window free tail | **941 B** (978 before the loop) | floor 900 |
| Light kernel record | **866 of 875 B**, 7 sectors, base `$B478` | no taken branch crosses a page |
| `PICKUP_CODE` free tail | **20 B** (65 before) | the boss entry's head moved here, 45 B at `$8B26` |
| C extension | 869 B (record 742 of 747) | |
| arena | 14 B free | floor 14 B (owner decision, AK point 3) |
| initial block | 13,623 B / 107 sectors, unchanged | |
| transport | 213 sectors, unchanged | |
| level 1 image | 13 sectors, unchanged | the 16-sector buffer |

New RAM: `light_loops[4]` at `$8133-$8136` (`HYBRID_LIGHT_LOOK_RAM` 5 → 9 B;
the unowned gap after it is `$8137-$813F`, 9 B). Memory map updated.

**Tests.**
* New: `tests/interceptor-standoff.test.mjs` (4),
  `tests/light-shot-slot-restore.test.mjs` (2) and
  `tests/interceptor-loops.test.mjs` (5), each RED before its change.
* Re-pinned with the owner's approval and a reason at each site (plan §11.8,
  §13.11): the window, kernel, pickup and extension figures, the boss-entry
  pins, the WARNING records' link, the wave flags' loops bits, and the
  swarm's 408 rows.
* Two full `npm test` runs on the default build: 1,309 tests, 1,308 pass,
  1 fail each. `npm run failures:reconcile` after each: 1 matched (the
  recorded preview test), **0 NEW, 0 MOVED**; the trace 0 clause failures,
  0 NEW.

**ATR** `3b05ca343d857c172e4301f7216c2c10d3136fbf35352bd2434d18c153a4a842`, **boot** `731e5703a2149cba6adf02a14bd06a5cf99af51a8e9617afe6de54ef932b7a01`. Smoke checklist:
[hardware-testing.md](hardware-testing.md) §27.

## The boss escort's flow — from the first weapon kill, then every 3-4 s until the boss falls — `OWNER-SMOKE CANDIDATE` (2026-10-11)

Plan [plans/boss-escort-flow.md](plans/boss-escort-flow.md) (§9 as built);
journal §AI. The owner's smoke of 2026-10-10: the escort came about three times
at the start of the fight and never again (variant B's stream: six escorts 100
frames apart from the fight's first frame).

**What the game does now.**
* The boss sector's Interceptor escort starts at the **first weapon kill** (a
  gun or the emitter; armour does not count), on the next frame with no
  module kill and no exposure check.
* Then one Interceptor every **150 + 0..63 frames** (3.0-4.3 s), only on such
  frames, until the boss falls. Never two Lights live, none after the defeat.
* Regions 2-4 (copies of region 1) do the same. There is no re-entry at the
  top (TW out, owner answer 3).
* The Director decides. The boss controller reports its weapon kills and its
  quiet frames (`src/c/director.c` `director_c_boss_weapon_down` /
  `director_c_boss_escort_frame`, `src/c/boss.c`). The region's `escort`
  block is the tables' bytes 17-19, and the level's boss wave is
  `{ interceptor, count 1 }`. The build refuses a level and boss region that
  disagree.

**Temporary acceptance (owner answer 5) — ENDED by `feat/interceptor-standoff` (AK point 6: MEDIUM 103.0 s, the 90-120 s rule again).** MEDIUM was **125.9 s** by the aiming
bot as the ratio (EASY 101.1, HARD 142.8; before: 91.8 / 118.1 / 139.9). The
owner accepts up to about **126 s** until the next task:
* the next task changes the Interceptor's behaviour (no kamikaze runs: it backs
  off and fires);
* that changes the bot's deaths and so the fight's length;
* the fight is retuned after it.

No plate HP or boss data changed here. EASY stays shorter, HARD not shorter.
`tests/boss-r1-tuning.test.mjs` carries the 126 s bound with this reason.

**The left-edge guard (owner answer 6).** The replay `boss-edge-left-1` is
part of the default evidence: MEDIUM, parked at HPOS 48 and firing, 80 s of
fight, its clause in `coverage.boss_edge_guard`.
* On the final build: 16 escorts, the first at f4,166; 6 hits; 3,951 of 4,025
  frames parked. PASS.
* On the `n2` control (the escort from the second weapon kill): 0 escorts.
  FAIL.

**Backlog item closed: the laser-contact replay finishes the boss again.**
`lower-playfield-laser-contact-atr-hard`'s bot plays the rest of the boss
with the aiming bot 300 frames after its laser contact. The chain is at
f6,783, the post-boss rebuild at f6,945, and the second START summary at
f8,136. All of it fits in its 9,500 frames, so the budget needed no change;
the plain sweep could never reach the far-end guns.

**Gates (before → after).**
* 58 replays (+1, the guard), 0 clause failures, 0 miss events, PAL audit
  PASS.
* Worst fence margin 1,447 → **1,423** (`2-sweep-fire6` f311: the window's
  code moved the Light kernel 43 B). DMA-on 31,304 → **31,310**.
* Boss frames 6,026 / 30,029 → **7,795** (`director-complete-1` f5,216) /
  **29,912**.
* Boss stress, reachable worst: region 1 6,965 → **6,979**; the fixture
  7,805 / 7,015 → 7,809 / 7,019; the finale copies 6,657 → 6,676; the fixture
  with the finale 7,115 / 6,337 → 7,151 / 6,405 (limit 8,500).
* Boss entry 64 sectors, **245** host frames (13 entries; the 12 of `main`
  plus the guard).

**Budgets.**
* Code window 1,008 → **965** free; its record still 11 sectors (14 B to the
  twelfth).
* DIRECTOR_RAM +30 B (2 B left before `$9FFA`); its chunk 5 sectors.
* Slot C 1,648 → 1,662 B, 13 sectors (2 B to the edge).
* Slots A, D and E unchanged; the install run −11 B.
* The initial block 13,623 B, 107 sectors, unchanged.

**Tests.**
* New: `tests/boss-escort-flow.test.mjs`, 10 tests (RED on `main`: 1 / 8).
* Re-pointed with reasons: `boss-r1-tuning`, `level-buffer-16`,
  `level-summary-build` and `basic-window-capacity` (the window's floor
  1,000 → 900 free).
* `npm test` on the default build twice after the last change: **1,297 / 1,296
  / 1 / 0 skipped**; the failure is the recorded `preview`.
  `failures:reconcile` PASS on both and on the trace.

**ATR** `90f3e24e4bfebde0f72f2fc02f321607a6d1989150e07763415539d10d0271c5`,
**boot** `fce37c740d685386ca148bd240d89b4748e9835ee13757b0461ca9f32286b4c7`.
Smoke checklist: [hardware-testing.md](hardware-testing.md) §26. **Next task
(owner):** the Interceptor's behaviour (no kamikaze runs), then the fight's
retune.

## Region 1's boss tuning — far-end guns, half-durability guns, a Light escort; the aiming bot measures the fight — `OWNER-SMOKE CANDIDATE` (2026-10-10)

> **The escort's flow is superseded** by the section above (`feat/boss-escort-flow`,
> journal §AI): the six escorts 100 frames apart are replaced by the Director's
> cadence; the laser-contact backlog item below is closed there.

**Branch and plan:** `feat/boss-r1-tuning` from `main` `dcc331a`;
[plans/boss-r1-tuning.md](plans/boss-r1-tuning.md) (Phase A §1–§7, as built §8).
Owner decisions: journal §AH.

**The owner's smoke of 2026-10-09:** the player hid at a screen edge and
survived there indefinitely; the guns were too durable and the fight got
boring. MEASURED on `main`: a fighter parked at HPOS 48 and firing took 0 hits
in 80 s of fight on every difficulty. The coverage model
(`npm run boss:coverage`) showed x 48–54 out of every weapon's reach even with
every weapon exposed.

**Variant B, chosen by the owner on 2026-10-10 after playing the comparison
builds:**
* two pulse guns at the boss's far ends, gun-5 behind plate-a (x 12–14) and
  gun-6 behind plate-h (x 50–52), drawn with gun-1's art;
* every gun 28 → 14 hit points, the emitter 20 unchanged;
* plate-a and plate-h 16 → 12;
* one Interceptor stream in level 1's boss sector (`lights: 1`, 6 escorts,
  spacing 100, one live at a time). This replaces "no Light escort in R1"
  (m5-loading-boss owner answer 4).

The coverage map has no safe position with every weapon exposed, in region 1
and in its copies (regions 2–4, with and without the finale). Parked at the
left edge on the comparison build, the fighter took 4 / 5 / 5 hits in 80 s
(E / M / H; variant A without the escort: 0 / 0 / 1).

**The fight's length (owner decision 2026-10-10):** measured with the aiming
bot (`boss-aim`) in the boss sector. It is the sweep, frame for frame, until
the boss entry; then it stands under the nearest live, exposed weapon or the
plate that guards one, leading it for the drift. The length is read as a ratio
against `main`'s plain-sweep replay. The director-complete replays switch to
this bot in the boss sector only; every frame before the boss is unchanged.

| | `main` (plain sweep) | after (boss-aim, as the ratio) |
| --- | --- | --- |
| EASY / MEDIUM / HARD | 76.7 / 92.2 / 119.3 s | **91.8 / 118.1 / 139.9 s** (raw 44.2 / 57.1 / 62.5 s; `main`'s layout under the same bot 36.9 / 44.6 / 53.3) |
| bot deaths, whole replay (lives held) | 3 / 6 / 6 | 3 / 2 / 2 |
| bot deaths in the boss sector | 1 / 4 / 5 | 1 / 0 / 1 |
| escort: fight frames with a Light live / most live | — | 414 / 340 / 408, at most 1 |

**Gates.**
* 57 replays, 0 clause failures, 0 miss events, PAL audit PASS.
* Worst fence margin **1,447** (`2-sweep-fire6`) and DMA-on **31,304**,
  unchanged.
* Boss frames: worst margin 10,017 → **6,026** (a Light-live frame,
  `director-complete-2` f3,292), DMA-on 29,238 → **30,029**. Inside GO and
  the hard gate; boss frames are not the binding rows.
* Boss stress, reachable worst (limit 8,500): region 1 6,910 → **6,965**;
  the region 2–4 finale copies 6,682 → **6,657**; the tier-4 fixture
  7,784 / 6,994 → **7,805 / 7,015**; with the finale 7,034 / 6,217 →
  **7,115 / 6,337**. The escort runs in the Light kernel, outside the boss's
  own sum.
* Boss entry 64 sectors, **245** host frames (12 entries).

**Budgets.**
* Modules 13 → **15** of 16; charset codes 122 of 128, unchanged.
* The look tail 98 → **110 B**, at the owner's E4 cap (accepted 2026-10-10;
  `$5200–$526D`).
* Slot C, slot D, slot E (its 200 B torpedo reserve) and the initial block
  (13,623 B, 107 sectors) unchanged. 15 boot-image bytes differ, all checksums.
* Level 1: 9 waves (+1).

**Also in this session:**
* Regions 2–4's loading screens show the hull's gun rows: `segmentRow`
  10 / 16 / 22 → 4, the framing region 1 has. This closes the S5-1 review
  backlog item.
* README / README.pl: "Plays release v0.2.3" (Setech Arcade pins v0.2.3).

**The evidence.** The replay frames total 132,810 → 123,451 (the aimed fights
are shorter). `lower-playfield-laser-contact-atr-hard` no longer finishes the
fight inside its budget, so its second START summary and its post-boss hull
rebuild are gone; its clauses pass. The menu raster keeps its pin; the GIF and
the gallery are byte-identical.

**Tooling (debug routes only):**
* `npm run boss:coverage` (`scripts/boss-coverage.mjs`, MODEL);
* `scripts/boss-r1-variants.mjs` (the comparison drafts) and
  `node scripts/build.mjs --boss-variant=NAME`;
* `npm run boss:preview -- --variant=NAME`;
* the bot policies `boss-aim`, `sweep-boss-wide` and `park-X`, with sessions
  `boss-aim-N`, `boss-fight-N` and `boss-park-SIDE-N` on
  `build/[boss-variant-NAME-]level-1-sM`;
* `scripts/measure-boss-fight.mjs`.

**Tests.**
* New: `tests/boss-r1-tuning.test.mjs`, 9 tests. On `main`'s data: the six
  of Phase B's first commit RED, and the escort and plate tests RED. All 9
  GREEN.
* Re-pointed with their reasons in place: `boss-cover-rule`, `boss-fire-rule`,
  `boss-fortress`, `boss-lasers`, `boss-lasers-s44`, `boss-look-tail` (E4
  digests from `main`'s art), `level-compiler` T12, `level-one-equivalence`,
  `audit-hardening` AUD-02. No clause weakened.
* `npm test` on the default build: twice after the last change, **1,287 / 1,286 / 1 / 0
  skipped** both times; the failure is the recorded `preview`
  (`tests/preview.test.mjs:164`). `npm run failures:reconcile` PASS on both runs
  and the trace (0 NEW, 0 MOVED, 0 disappeared). The first full run after the
  evidence binding found one NEW failure, `audit-hardening` AUD-02's module count
  13, re-pointed to 15.

**ATR** `020fea98806c92b83d313e0edb4c5a0f497aaf6c8eea22f52ec875d40c155df4`,
**boot** `4b8886dae3d2fb291f055f11ebdad6fb997006b6ee5573f7cc83705deec4c5b6`.
Smoke checklist: [hardware-testing.md](hardware-testing.md) §25.

## Hardware audio — SKCTL leaves async receive off at the menu and after every load — `OWNER-SMOKE CANDIDATE` (2026-10-10)

**Branch and diagnosis:** `fix/hardware-audio` from `main` `88626d0`;
[diagnostics/hardware-audio.md](diagnostics/hardware-audio.md) (Phase A,
`c8c2171`). The owner's real-hardware probe test of 2026-10-10 matched every
prediction: P1 (both writes) all sound correct, P2 (menu write only) menu
correct and play silent, P3 (reader only) menu wrong and play correct, P4
(channel test) channels 3 and 4 silent. **ATR:**
`75cf839c01c9baa5b5c74ebe7f5de21072e05c941b7abeef176045148c6ad327`, boot
`7c44df1afb1346804a6328bc365e322a24313bc564019e0ab17df2477900b434`, evidence
bound. Part of the `v0.2.3` release gate with the hardware boot below; the
sound fix is in [releases/v0.2.3.md](releases/v0.2.3.md) (draft, not
published).

**The defect.** The OS's SIO receive enable (`$EC40`, XL OS) leaves `SKCTL =
$13` after every read and never restores it; the sector reader's
`sector_reader_quiesce` left `SKCTL_REST = $13` after every load. Bit 4 is
POKEY's asynchronous receive mode, which on a real chip holds timers 3 and 4 in
reset while no start bit arrives, so channels 3 and 4 played nothing (Altirra
Hardware Reference Manual, ch. 5). The menu theme lost its lead (ch3) and
arpeggio (ch4); play lost the engine bed (ch3), the shot (ch4), the
capital-hull explosion (ch4) and the boss's bed and hit tick (ch3). The music on
channels 1 and 2 and the kill / hit noise (ch2) were unaffected. Atari800 does
not model the hold and played everything, with and without the SIO patch.

**F1 (`src/hybrid/sector-reader.s`).** `SKCTL_REST` `$13` → **`$03`**: keyboard
scan and debounce, serial mode %000. Every reader operation writes its own mode
before it uses the port, so only the audio sees the rest value. 0 B, 0 cycles.
A 0-byte label `sector_reader_quiesce_done` marks the reader's single exit for
the tests.

**F2 (`src/main.s`, the cold start).** `lda #SKCTL_AUDIO / sta SKCTL` (`$03`)
once before the first `enter_main_menu`, after the OS's last `SIOV`; no OS call
follows the takeover. **+5 B in `ENTITY_CODE`** (3,156 → 3,161, tail 10 → 5);
initial block **13,618 → 13,623 B**, envelope 78 → 73, **34 → 29 B to the
STOP**; boot / extension / total 107 / 106 / 213 sectors unchanged; the
`ENTITY_CODE` staging overlap 22 → 27 B, staging → `BROADSIDE` margin 22 → 17;
6 cycles, once per power-on. `start`'s takeover prefix has 2 spare bytes and
cannot hold it. Comments fixed in `src/boot-splash.s` and the reader.

**Measured SKCTL (Atari800, the boot repro's STOP and MARK lines):** `$03` at
`enter_main_menu`, at every `sector_reader_quiesce_done` (5 during START GAME,
10 more at the boss entry on the `--level=1:sector=6` route) and at
`main_loop`, real SIO and SIO patch, BASIC on and off (it was `$13` at all of
them on `main`). Boot to the menu 1,351 frames and START GAME to `main_loop`
f1704 under real SIO, unchanged.

**Gates:** 57 replays, 0 clause failures, 0 miss events, PAL audit PASS; worst
fence margin **1,447** (`2-sweep-fire6`) and DMA-on **31,304** unchanged; the
replay fingerprint (132,810 frames) **identical to `main`'s**; the boot smoke
7 / 7 under real SIO; the menu raster keeps its pin `cfc72f31…`; the GIF and
every gallery image byte-identical (bindings only); the generated memory map
re-recorded (the initial block's last 5 B).

**Tests.** New, RED on `main`'s code and GREEN after (F1 reverted alone turns
three of them red): `tests/hardware-audio.test.mjs` - the rest values
(`SKCTL_REST`, `SKCTL_AUDIO`: bit 4 clear, bits 0-1 set, no two-tone), every
`sta SKCTL` in `src/` against the reviewed list, both exits of the summary's
save write through quiesce, F2 before the first menu, and a real-SIO run of
the boss-entry debug route (every reader exit after gameplay begins, and the
fight, with bit 4 clear); `tests/hardware-boot.test.mjs`'s four
`--start-game` boots now assert bit 4 clear at the menu, at every reader exit
and at `main_loop`. `scripts/sio-boot-repro.mjs` and
`scripts/atari800-sio-diag.h` report SKCTL / AUDCTL on the STOP and MARK lines
(`skctl_at` in the report), `--labels=<directory>` and `--stop=frames`. The
Phase A `--audio-probe` flag is removed; the probes rebuild from `c8c2171`.
The first full run after the evidence binding found 14 NEW failures, all
F2's 5 B or F1's value, none a behaviour change: eleven byte pins of the
initial block (13,618 → 13,623), its envelope (78 → 73), the `ENTITY_CODE`
size and tail (3,156 / 10 → 3,161 / 5), its staging (the packed sources end
`$532E` → `$5333`, the staging `$5DFA` → `$5DFF`, the margin to `BROADSIDE`
22 → 17) and `light_glyph` / `light_interceptor_glyph` (`$9D22` / `$9D32` →
`$9D27` / `$9D37`), each re-pinned with its reason; the reader's rest value in
`tests/sector-reader.test.mjs` (`$13` → `$03`); and two direct-call fixtures
(`weapon-pickup-rapid-fire`, `weapon-pickup-spread-shot`) that met a phantom
target: `scripts/weapon-pickup-runtime.mjs` never cleared the Director's C
state at `$8100-$8132`, which holds the boot staging's leftovers until START
GAME, and F2 moved those leftovers. The harness now clears it before
`director_init`; all 100 tests on that harness pass. The game itself never
read them: the replay fingerprint is unchanged. After the re-pins and the harness fix, `npm test` (default build) twice:
**1,278 / 1,277 / 1 / 0 skipped** both times (main 1,273 + the 5 new tests),
the failure the recorded `preview` @ `tests/preview.test.mjs:164`; `npm run
failures:reconcile` PASS on both runs and the trace (0 NEW, 0 MOVED, 0
disappeared). `npm run boot:smoke` on the default build 7 / 7. Hardware smoke checklist:
[hardware-testing.md](hardware-testing.md) §24 (after §23's boot).
Technical-debt row 6 added.

## Hardware boot — stage 2 re-arms DSTATS before every SIOV call; real SIO in the boot smoke — `OWNER-SMOKE CANDIDATE` (2026-10-09)

**Branch and diagnosis:** `fix/hardware-boot` from `main` `343d55e`;
[diagnostics/hardware-boot.md](diagnostics/hardware-boot.md) (Phase A,
`7d2b3c3`), owner answers Q1-Q5 of 2026-10-09 (Q6, the SIO2SD readings, waits
for the hardware re-check). **ATR:**
`b99fb418de94db1b0ad5b5b4468ba767fb96e8d9f00c74ad8371120b7cf0dae3`, boot
`ce3d4adf5a0546ff2e46f46e8f1d57bc5ef832077383faef23e85fd3ce71bd10`, evidence
bound. **Release blocker:** nothing else merges before it; `v0.2.3` is
released from `main` after the owner's real-hardware smoke
([hardware-testing.md](hardware-testing.md) §23); its notes are drafted in
[releases/v0.2.3.md](releases/v0.2.3.md), not published.

**The defect.** Stage 2 reads the 106 extension sectors through the OS `SIOV`,
which writes its status into `DSTATS`; `DSTATS = $40` was set once per chunk,
so from a chunk's second sector on `SIOV` ran a no-data command (ACK, COMPLETE,
no data frame), the chunk's CRC failed and `boot_stage2_error` painted the
screen red - on a real 65XE with an SIO2SD after about 15 s, every ATR from
`e1614e7` (2026-08-28) to `v0.2.2`. Atari800's SIO patch reads a sector
whatever `DSTATS` says, and every committed launch ran with it.

**F1 (`src/main.s`, `stage2_read_sector`).** `lda #$40 / sta DSTATS` moved from
`stage2_load_chunk` into the per-sector loop, before `jsr SIOV`. `BOOT_STAGE2`
0 B (`stage2_read_sector` `$2263` → `$225E`, nothing after the loop moves);
initial block **13,618 B / 107 sectors**, 34 B to the STOP, unchanged;
extension 106, total 213; about 640 boot-only cycles.

**R7 (`src/hybrid/sector-reader.s`).** `BUDGET_SETTLE` 2 → **5** frames: after a
failed attempt a drive may still be sending the rest of a 67.8-ms data frame,
and a retry's command sent into it reads as silence and spends one of the
load's two device probes. 0 B; the retry path only (never taken in the trace).

**The SIO mode (owner answer Q2).** `scripts/atari800-machine.mjs` defines it
once: `REAL_SIO` (`-nopatch`) and `atari800SioArguments`, which gives every
launch `-config build/atari800-pinned.cfg` - the host's own config with
`ENABLE_SIO_PATCH=1` forced (Atari800 has no flag to force the patch on).
Real SIO: every boot-smoke session (4 cold, RESET, forced restore, 130XE) and
`npm run play:atr` (`--fast` keeps the patch). Patch on, pinned and recorded
(`sio_mode`): the 57 replays, the menu raster, the capacity watch. The boot
smoke's direct clause: stage 2 runs once (twice with RESET), makes exactly
106 `SIOV` reads a run, every one armed for receive, and never executes
`boot_stage2_error` - checked before any other clause, by name.

**Load times (MEASURED, Atari800 real SIO; owner answer Q4: accepted for
now).** Power-on → loader **1,094** / menu **1,351** frames (21.9 / 27.0 s),
BASIC on 1,085 / 1,342 (patch on: 296 / 553). The OS reads 107 sectors at 3.8
frames each, stage 2 106 at 3.7, plus about 145 frames of CRCs and unpacking.
START GAME's reads 49 frames; the boss entry 245 host frames (both
register-level, unchanged). SIO2SD ESTIMATE 27-36 s to the menu.
`docs/boot-deadline-baseline.json` re-recorded 339 / 596 → **1,094 / 1,351**
(the 3,000-frame ceiling holds). The boot smoke's host time is unchanged
(50.8 s): its sessions are frame-bounded.

**Gates:** 57 replays, 0 clause failures, 0 miss events, PAL audit PASS; worst
fence margin **1,447** (`2-sweep-fire6`) and DMA-on **31,304** unchanged; the
replay fingerprint (132,810 frames) **identical to `main`'s**; the boot smoke
7 / 7 under real SIO, 0 wire retries; the menu raster keeps its pin; the GIF
and every gallery image byte-identical (bindings only).

**Tests.** New, RED on `main`'s code and GREEN after:
`tests/hardware-boot.test.mjs` (the static DSTATS check; `node
scripts/sio-boot-repro.mjs --start-game` - four boots, BASIC on/off, patch
on/off, to gameplay, 0 no-data COMPLETEs - in `npm test`, skipped only without
`build/atari800-trace`), `tests/sio-patch-policy.test.mjs` (the mode defined
once, every launch list states it, exactly one real-SIO list in the harness,
`play:atr` real by default, the committed evidence's stage-2 clause),
`tests/sector-reader.test.mjs` R7. `npm test` (default build) twice after the
last change: **1,273 / 1,272 / 1 / 0 skipped** both times, the failure the
recorded `preview` @ `tests/preview.test.mjs:164`; `npm run failures:reconcile`
PASS on both runs and the trace (0 NEW, 0 MOVED, 0 disappeared). The first full
run after the evidence binding found two NEW failures, both the moved build:
the generated memory map (`stage2_read_sector` `$2263` 113 B → `$225E` 118 B,
`npm run memory-map`) and the showcase manifest's ATR binding (`npm run
showcase`, images byte-identical). Hardware smoke checklist:
[hardware-testing.md](hardware-testing.md) §23. Technical-debt rows 2 and 3
below updated.

## S5-2 — the boss finale: volleys after the last armour module, data per region, off in region 1 — `OWNER-SMOKE CANDIDATE` (2026-10-09)

**Branch and plan:** `feat/boss-finale` from `main` `4021de5`;
[plans/s5-boss-regions.md](plans/s5-boss-regions.md) §6 S5-2, as built §6.2.
**ATR:** `70063213c1c765870cd7de91f1e82e6549abf3e7809f406557225431f08a73a1`,
boot `8cc7d10a9e30f09eaf85104e0452b83dfd276b5f6de521d800d3b5e08c002d3f`,
evidence bound.

**The finale (owner answers Q3, Q6).** When the last armour module falls (a
capped emitter counts), every weapon still standing fires the salvo's volley -
three shots on three frames from columns x−1, x, x+1 - at half its reload
(after EASY +1/2 / HARD −1/4), never under the region's `fire.finaleCooldown`;
the first volley on the frame after that kill (rule (B)), nothing after the
last weapon. O(1) on the kill (an armour counter). Data: `modules.json`
`fire.finaleCooldown` (0 = none, ≤ `fire.cooldown`), the tables' byte 4.
**Region 1: off.** Regions 2-4 (copies of region 1) take
`assets/graphics/boss-regions/placeholders.json` (their `fire` block only):
12. Debug routes `--level=1:sector=M --boss-region=N` play region 1's boss with
the finale - the plan's comparison build.

**Bytes.** Slot C 1,663 → **1,648 B** code (13 sectors, 16 B before the
boundary; the finale +60, six trims −75, each pinned by a test - plan §6.2's
table), BSS 221 → 223, free 164 → 177 of 2,048. Slots A, D, E move only with
slot C's BSS (15 B lower): A 2,016, D 1,647 (13 sectors), E 254 (310 free, 200
for the torpedo); slot F only the region blocks; window 1,008 free;
`DIRECTOR_RAM` 32 free; initial block **13,618 B / 107 sectors**, 15 bytes of
checksums differ (the disk guard's fold of the boss-code run, the chunk
manifest's CRCs, the trailer). Boss entry **64 sectors, 245 host frames** in
every region.

**Boss work.** A firing tick +13 native (537 → 550); a finale volley's first
frame 752, its later shots ≈ 590-620. Stress (reachable, ≤ 2 hits a frame,
limit 8,500): region 1 **6,910**, the tier-4 fixture **7,784 / 6,994** (`main`'s
build 6,897 / 7,764 / 6,974; STATUS recorded 6,895 / 7,744 / 6,954 at S5-1, a
small drift before this branch); the finale's layouts with the volleys' burst
steps **6,682** (regions 2-4), **7,034 / 6,217** (the fixture with the finale);
0 frames with a kill and a spawn.

**The trace.** Columns `boss_finale`, `boss_spawns`, `boss_armour_left`. The
finale clause on the region routes (subject: the finale frames) on the new
sessions `region-N-finale-{0,1,2}` (policy `sweep-wide`: the plain sweep bot
never meets the edge plates and never reaches the finale). Region 2/3/4 (one
copy, identical): the finale from f2,446 / f2,698 / f7,438 (E / M / H), 25 / 43
/ 26 volleys, the boss down at 106 / 140 / 196 s with that bot; the plain
sweep's MEDIUM fight 102.6 s, no finale. The EASY / HARD diag sessions now end
at the summary (pre-existing since S5-1: EASY re-entered the boss).

**Gates:** 57 replays, 0 clause failures, 0 miss events, PAL audit PASS; worst
fence margin **1,447** (`2-sweep-fire6` f311) and DMA-on **31,304** unchanged;
boss frames' worst margin 10,038 → **10,017** (the same frame), DMA-on 29,238;
ATR menu 553 / 544. Against `main` frame by frame: 46 of 58 CSVs identical, the
12 boss-entry replays differ on boss rows only, only in timing; level 1's fight
76.7 / 92.2 / 112.4 s unchanged (every fight ends on `main`'s frame).

**Tests:** `npm test` (default build) twice after the last change: **1,265 /
1,264 / 1 / 0 skipped** both times, the failure the recorded `preview` @
`tests/preview.test.mjs:164`; `npm run failures:reconcile` PASS on both runs and
the trace (0 NEW, 0 MOVED, 0 disappeared). The first full run after the
evidence binding found one NEW failure, `tests/level-summary-build.test.mjs:256`
("region 2 is region 1's copy") - the placeholders' finale byte; re-pointed
with its reason in the file (`3b05fc7`). New: `boss-finale` (RED on `main`'s build for the counter, the volley, the
halved reload and floor, rule (B) in the finale, the last weapon); the stress
test's finale layouts. Hardware smoke checklist:
[hardware-testing.md](hardware-testing.md) §22.

## S5-1 — the boss platform for regions 2-4: the 64 KB machine, the HUD, slot F, regions 2-4 on the disk — `OWNER-SMOKE CANDIDATE` (2026-10-09)

**Branch and plan:** `chore/s5-platform` from `main` `e52fcfe`;
[plans/s5-boss-regions.md](plans/s5-boss-regions.md) §6 S5-1, as built §6.1.
**ATR:** `67d95ed878f008bf2e559a0688c0093556d475986097c6622b0c10d0a190414c`,
boot `6d946eade3b465076ae900e90212bcddae6e4fcd6779af04ba23f39b8f0b088e`,
evidence bound.

**The target machine.** The 64 KB Atari 800XL / 65XE (`-xl`, PAL) at every
emulator launch - the trace replays, the boot smoke, the menu raster, the GIF,
`npm run play:atr`, the capacity watch and every documented command. Enforced
by `scripts/atari800-machine.mjs` (the one place the flags are spelled) and
`tests/target-machine.test.mjs` (no machine flag elsewhere, every launch list
takes the target's, the evidence's arguments, the docs). One boot-smoke
session, `atr-a5-130xe`, runs the 130XE as its compatibility check. The game
writes PORTB once (`disable_basic_rom`, `PORTB | $02`, boot stage 2): bits 4, 5
and 7 kept (`tests/portb-writes.test.mjs`, with the four PBCTL writes).

**The boss stress figure.** The composition now fires a weapon on the meeting
frame (owner Q4). Region 1 first measured 8,751 / 9,457 over 8,500
(`BLOCKED_BOSS_STRESS_SPAWN`, [diagnostic](diagnostics/s5-1-stress-spawn-blocked.md));
the owner's decision (journal §AG): no gun fires on a module-kill frame (its
firing moves to the next frame) and the next-gun walk in ASM (24 native a
module, was ~110), the limit gating the reachable cases. **Region 1 6,895, the
tier-4 fixture 7,744 / 6,954 of 8,500** (up to five hits, information: 7,634 /
8,446 / 7,656). Slot C 1,663 B, 13 sectors.

**The HUD (owner Q8).** The boss entry backs the ten booster cells up before
the WARNING screen and the install puts them back (the routine is the Light
kernel link's last segment, called by a pin); every field (score, lives, hull,
booster / weapon) audited at the boss entry, the capital, a death, START GAME
and pause - no other missing redraw (plan §6.1's table). Clause
`coverage.boss_entry_hud`: 12 entries, 0 cells changed.

**Slot F (owner Q9)** `$5200-$53FF`, the HUD charset's unused codes 64-127:
each region's block (its look tail, 98 B) read there as the region's fourth
run, checked with the other seven. Write-watch `coverage.slot_f_writes`: only
start-up, `copy_hud_charset` and the region block's read ever write it - 0
foreign writers in 57 replays and every boot-smoke session (RESET included).

**Regions 2-4 (owner Q10)** on the disk as copies of region 1 (sectors 648-695,
blocks 696-711); debug routes `--level=1:sector=M --boss-region=N`. Every
region's entry 64 sectors, 245 host frames. Fixed: the region index from the
level id was wrong for levels 4-12 (latent; a reordered compare, same bytes).

**Gates:** 57 replays, 0 clause failures, 0 miss events, PAL audit PASS;
worst fence margin **1,447** (`2-sweep-fire6` f311) and DMA-on **31,304**
unchanged; boss frames' worst margin 8,650 → **10,038**, DMA-on 29,134 →
29,238; boss entry 245; ATR menu 553 / 544 (limit 603). Against `main`'s
evidence frame by frame: 45 of 57 replays identical, the other 12 differ only
in their boss sectors (every fight ending on the same frame). Initial block
13,618 B / 107 sectors, its code and data `main`'s (12 bytes of the boot chunk
manifest's record lengths and CRCs differ); transport 107 / 106 / 213; window
1,022 → **1,008** free; slot A 2,016, slot D 1,647 (13 sectors), slot E 254
(310 free, 200 for the torpedo), scratch 255 / 256; `DIRECTOR_RAM` 32 free.

**Tests:** `npm test` (default build) twice: **1,254 / 1,253 / 1 / 0 skipped**
both times, the failure the recorded `preview` @ `tests/preview.test.mjs:164`;
`npm run failures:reconcile` PASS on both runs and the trace (0 NEW, 0 MOVED,
0 disappeared). New: `boss-fire-rule`, `target-machine`, `portb-writes`,
`hud-audit`, `slot-f`; re-points with their reasons in the files (plan §6.1).
Hardware smoke checklist: [hardware-testing.md](hardware-testing.md) §21.

## Sector flow — the early end, `afterCleared`, C1; level 1's chained Light wave — `OWNER-SMOKE CANDIDATE` (2026-10-08)

**Branch and plan:** `feat/sector-flow` from `main` `5e68875`;
[plans/sector-flow.md](plans/sector-flow.md) (Phase A §1–§2, as built §3).
**ATR:** `977108bf32d4832f67e4d8e389b5a487f7ca6d853762f42f1e2f67f8b44ac94f`,
boot `a25c3e3ab1b85c0c1f604a2198963c0b6297f1f291398751a24fb4271abd186f`,
evidence bound (after the smoke fix below).

**The owner's smoke of 2026-10-09 — fixed.** After the boss sector began a
debris piece from the previous sector stayed frozen on screen, shootable. The
boss entry's drain never checked debris and the world stops at the entry
(also on `main` `5e68875`: the same native fixture fails there; its replays
happened to miss it). The boss entry now waits while the debris slot is live
- the world still scrolls, the piece falls off, no pop
(`sector_c_update_first_capital`, `HYBRID_C_SECTOR` 230 → 241 of 248 B; no
window, boss-slot or overlay byte; ~9 cycles while the boss is due). New
trace clause `coverage.boss_entry_debris`: 12 boss entries, 0 with debris
live (6 of 11 before). Gates unchanged: 1,447 / 31,304 / 245 / 553. Plan
[plans/sector-flow.md](plans/sector-flow.md) §4.

**What changes for a player.** After a wave dies the next sector starts at
once instead of after a long empty stretch; the Bomber pair follows (a) as
soon as (a) is cleared; the swarm sends a third wave, a plain Wingman column
down the left side; no Heavy flies into a swarm and no swarm Lights into an
elite sector (C1). Level 1's order is unchanged (elite, capital, swarm, (a),
Bomber pair, (b), boss); so is everything before the capital for a player who
does not clear sector 0's eight formations before row 272.

**The Director (`src/c/director.c`, C only).** Three verdicts in a window
segment of their own, `HYBRID_C_WINDOW_FLOW`, placed after the boss entry so
the Light C keeps `main`'s addresses (page-crossing proof in the plan §3.2):
the early end (waves spent, no formation pending, the Light lock down, the
field clear; a wave-less sector keeps its rows), `afterCleared`
(`wave_flags` bit 4; `director_c_try_event` stays unconditional for the boss
install), C1 (at the row count the pending members are cancelled and the end
is held while a Heavy is live where the next space sector admits none, or more
Lights live than its Light ceiling; a capital or boss waits for its own
drain). `DIRECTOR_RAM` 35 → **32 B free**; window 1,185 → **1,022 B free**
(+163, owner-accepted 2026-10-08 over the brief's 140); window record 10 → 11
sectors, transport 212 → **213**; initial block **13,618**, boot 107.

**Owner decisions (2026-10-08, journal §AE items 14–16):** decision 3
amended — the capital's authored row is a maximum, and the drain hold before
the capital stays (it holds when the capital comes early: level-2 diagnostic,
capital due on row 954 instead of 1,120, the hull started with nothing live
after a 339-frame hold); the window +163 B; the "no swarm directly after an
elite" data test stays hard beside C1.

**Level 1's data:** swarm 280 → 384 rows with the chained Wingman column (X
88); the Bomber wave row 24 → row 0 `afterCleared`; elite (b) 240 → 200 rows.
Decision 8's order R4 B4 R1 B1 R1 holds.

**Gates:** 57 replays, 0 clause failures, 0 miss events, PAL audit PASS;
worst fence margin **1,447** (`2-sweep-fire6` f311, `main` 1,472: the
early-end test runs on that row tick, +50 native in the world stage); DMA-on
**31,304** (`memory-integrity-atr-2-hunt-fire5` f2388), unchanged; boss
stress 8,434 / 8,500, the boss frame's own work 5,404 / 7,000, fortress
6,671 / 8,500, unchanged; boss entry 245 host frames; ATR menu 553 / 544
(`main` 551 / 542, limit 603). Lights' clause subjects 35,001 / 35,001 /
10,972 / 39,690 / 13, 0 violations.

**Dead time and the road (natural-sweep bot, `scripts/measure-dead-time.mjs`,
`coverage.director_level_complete`):** space sectors 61 / 54 / 55 % dead →
**21 / 11 / 11 %**; after the capital 1,583 / 1,273 / 1,185 → **200 / 83 /
81** frames (E / M / H). Boss sector entered at 66.9 / 56.8 / 53.7 s (88.2 /
77.2 / 71.5); fight 76.7 / 92.2 / 112.4 s (71.7 / 93.9 / 120.7); bot deaths
3 / 6 / 5 (2 / 4 / 5); the capital on row 272 on every difficulty, before and
after.

**Boss-sector integrity coverage (the requirement of evidence-integrity §4,
closed):** three integrity replays with laser-active frames (hunt 5 HARD 27,
hunt 6 HARD 75, hunt 5 EASY 180; boss frames 2,669 → 3,597), no sixth replay
needed, no lives held; budgets re-derived: hunt 5 4,700 → 4,900, hunt 6 4,821
→ 5,000, EASY 5,100 kept, evasive 4 and hunt 7 4,000 (no boss at 7,000).

**Trace scenarios moved (class (a), no clause touched):**
`capital-muzzle-ring-2-sweep-fire4`'s fixture waits for an open fighter frame
with the player alive; `lower-playfield-laser-contact-atr-hard`'s bot seeks a
beam only with a whole hull.

**Tests:** `tests/sector-flow.test.mjs` 15 (7 RED on `main`, then the boss-entry
debris fixture RED on this branch and on `main`); re-points with their reasons
in the plan §3.5 and §4. `npm test` (default build), twice after the smoke
fix: **1,227 / 1,226 / 1 / 0 skipped** both times; the failure is the recorded `preview` @
`tests/preview.test.mjs:164`; `npm run failures:reconcile` PASS on both runs
and the trace (0 NEW, 0 MOVED, 0 disappeared). Hardware smoke checklist:
[hardware-testing.md](hardware-testing.md) §20.

## Evidence integrity — AUD-05, AUD-06, AUD-07, LA-7, boss-sector integrity coverage — `OWNER REVIEW CANDIDATE` (2026-10-08)

**Branch and record:** `chore/evidence-integrity` from `main` `85fccb7`;
[plans/evidence-integrity.md](plans/evidence-integrity.md). No game byte
changed: ATR `77d4cbf6…`, boot `4154b5f4…` as on `main`.

* **AUD-05:** the recorded `preview` test reaches its behavioural checks
  (COLPF2 `$AE`); it fails at `tests/preview.test.mjs:164`, the recorded class
  C cause. **AUD-06:** a PAL audit PASS is GO ≥ 500, DMA-on ≤ 32,568, no miss,
  a non-empty input, bound into `gate.timing_and_dli_passed`. **AUD-07:**
  `architecture.md` and `game-design.md` describe the code. **LA-7:** the trace
  column is `live_heavy_formation`.
* **Reconciliation:** `npm run failures:reconcile -- --tests <log> --trace
  docs/runtime-wall-trace.json` matches by name and first failing assertion;
  every recorded test failure carries `first_failing_message`.
* **Integrity replays in the boss sector:** 2 → **3** of 5, 524 → **2,669** boss
  frames, 0 → **102** laser-active frames (hunt 5 4,700, hunt 6 4,821, EASY
  hunt 5 5,100). Evasive 4 and hunt 7 lose every life before the boss at any
  budget, and EASY hunt 5's fight fires no laser. Owner decision 2026-10-08:
  accepted for now (alternative (c)); restoring three laser-covered replays is
  a requirement of the sector-flow session (backlog).
* **Gates:** 57 replays, 0 clause failures, 0 miss events, PAL audit PASS;
  worst fence margin **1,472** (`2-sweep-fire6` f311), DMA-on **31,304**
  (`memory-integrity-atr-2-hunt-fire5` f2388), both unchanged; boss entry 245
  host frames; trace 1,656 s.
* **`npm test`** (default build): run 1 1,211 / 1,209 / 2 / 0 skipped (the
  stale media hash, bound by `npm run showcase`); run 2 1,211 / 1,210 / 1 / 0
  skipped, `preview` @ `:164`, recorded. Clause failures recorded: none.

## W2 — the Lights in level 1: a swarm after the capital, elite Raider sectors (a) and (b), the Light archetype in the trace — `OWNER-SMOKE CANDIDATE` (2026-10-08)

**Branch and plan:** `data/w2-lights` from `main` `cfbc6a0`;
[plans/w2-lights.md](plans/w2-lights.md) (Phase A: the inventory, the elite ↔
swarm transition, the sector table; the owner's answers of 2026-10-08 §8.1;
as built §10). The Lights audit is
[audits/2026-10-08-lights.md](audits/2026-10-08-lights.md), its points in
[audits/README.md](audits/README.md).

**ATR:** `77d4cbf6aa74ccb98d2f62bb4e687f8bbbeef64407e839d27e1afc77a7e2358d`,
boot `4154b5f451de55f50d7e321bd2754f2230d0073d33320e49aaed561bc4745b04`,
evidence bound.

**Owner decision a/b (2026-10-08, refines decision 15 of 2026-09-16):** elite
sectors with Raiders come as (a) a Raider formation with an Interceptor
companion or (b) Raiders with no Light; a Raider with a Wingman remains a third
option ([plans/director-4.6.md](plans/director-4.6.md) §11 item 20).

**What changes for a player — level 1 after the capital** (data only; before
the capital and the capital unchanged):

* **A swarm** (280 rows, no Heavy): a column of three Wingmen in the
  `flight-lead` look, then three Interceptors closing on the player; up to
  three Lights at once.
* **Elite (a)** (120 rows): a Raider pair with an Interceptor companion.
* **The Bomber pair** (P2's sector, 224 rows), between the Raider variants so
  the Heavy waves alternate (owner decision 8).
* **Elite (b)** (240 rows): a Raider pair alone; no Light.
* P2's Raider + `flight-lead` Wingman wave leaves (owner answer Q2); sector 0
  keeps its Raider + Wingman × 4. The boss's debug route is
  `build/level-1-s6/` now.

**The elite ↔ swarm transition — confirmed both ways, guarded by data.** A
space sector ends on its row count whatever is live: a Heavy formation crosses
into a swarm (and up to three Lights are admitted beside it), and a swarm's
Lights cross into an elite sector with the Light wave lock cleared. Level 1 has
no swarm after an elite (a test over every level source), its swarm drains on
HARD with 21 % reserve, and clauses L3/L4 hold on every replay. The code fix
C1, the M4 prerequisite this section left in the backlog, is built by `feat/sector-flow` (section "Sector flow" above).

**The trace and the clause:** the main CSV records each Light slot's state and
archetype (`light_state0-3`, `light_archetype0-3`); clause L1-L5 over every
measured legal replay, each over a non-empty subject (owner addition 2):

| Clause | Subject | Result |
| --- | ---: | --- |
| L1 a live Interceptor Light | 28,847 rows with a live Light | 3,395 rows with an Interceptor |
| L2 two or more Lights at once | 28,847 | 3,612 rows; at most 3 |
| L3 no Heavy in a swarm sector | 9,729 swarm rows | 0 violations |
| L4 at most one Light in an elite sector | 49,167 elite rows | 0 violations |
| L5 variant (a) flies with its Interceptor | 15 (a) formations | 1,219 rows |

On `main`'s build (the new harness, `director-complete-1`, diagnostic): L2,
L3 and L5 fail (at most one Light; no swarm; no (a)), L1 and L4 hold.

**Gates (all held):**

* **Worst fence margin:** 1,472, unchanged (the same pre-capital frame).
* **DMA-on:** 31,041 → **31,304** (`memory-integrity-atr-2-hunt-fire5` f2388:
  the swarm, three Interceptors live, nine shots in flight; fence margin
  12,076). Under the 32,568 gate by 1,264; **104 over the 31,200 target**.
* **The Director clause:** the same frame, 31,304, margin 12,076.
* **Boss frames:** worst margin / DMA-on 8,687 / 29,126.
* **Stress, native** (code unchanged): boss sector 8,434 of 8,500 (reachable
  7,732); the worst boss frame's own work 5,404 of 7,000; the fortress's
  per-frame work 6,671 of 8,500.
* **Initial block / boot / extension:** 13,618 B / 107 / 105, unchanged; level
  image 13 sectors; `DIRECTOR_RAM` 35 B and the window 1,185 B free,
  unchanged; ATR menu frame 551 (BASIC 542); boss entry 245 host frames.
* **Trace:** 57 replays, 0 clause failures, 0 miss events. Class (a):
  `slot-e-*` budgets 3,600 / 4,400 → 4,300 / 5,100 (the boss is later).
* **`npm test`** (default build, twice): 1,195 tests, 1,194 pass, 1 fail - `preview`, recorded, first failing `tests/preview.test.mjs:129`; 0 skipped. +14 tests: the W2 data tests and the Light clause's.

**Level 1 for the bot** (lives held): the boss reached at **88.2 / 77.2 /
71.5 s** (`main` 67.3 / 59.5 / 55.1; owner answer Q4), the fight 71.7 / 93.9 /
120.7 s (71.4 / 115.6 / 146.6), lives lost 2 / 4 / 5 (1 / 5 / 4).

**Pending:** the owner's smoke, [hardware-testing.md](hardware-testing.md) §19.

## Owner smoke fixes of 2026-10-07 — shots in the boss band, level 1 after the capital, the AI line — `OWNER-SMOKE CANDIDATE` (2026-10-08)

**Branch and plan:** `fix/smoke-2026-10-07` from `main` `08c79e7`;
[plans/smoke-2026-10-07.md](plans/smoke-2026-10-07.md) (the diagnosis, the
owner's decisions P1-P3 and the Director clause of 2026-10-08, the figures).

**ATR:** `51d8fac71499e0952c5d9de7d7ea566325721796c25cc9646de806778e5950e3`,
boot `c694bf16828c95aefb07801cfde58669a1bf7d1ac8ffacdc58e77df441d01832`,
evidence bound.

**What changes for a player:**

* **P1, the boss band (decision M):** the player's shots stay on the screen
  up the band's empty rows to the module that stops them. The cause was a
  raster race: UPDATE wrote the band's shot cells while ANTIC was fetching the
  band (MEASURED: rows 4-5 almost never shown). The cells are now written at
  SECTOR_COMPLETION, after the band's last line (`boss_shots_late`, slot E).
* **P2, level 1 after the capital (superseded by W2 above):** one Interceptor, one Wingman, one Raider
  pair (with its flight-lead escort), one Bomber pair - each alone on the
  screen; before the capital and the capital unchanged; the boss reached when
  it was (67.3 / 59.5 / 55.1 s).
* **P3, the AI line:** off the loading and level-end screens (it ran into the
  statistics); not moved to the WARNING screen (no home without boot bytes) -
  backlog "AI chatter line: find a home". START GAME shows only BEST of the
  statistics.

**Gates (all held):**

* **Worst fence margin:** 1,472, unchanged (the same frame).
* **DMA-on:** 31,074 → 31,041; boss frames 8,199 / 29,169 → 8,323 / 29,082.
* **The Director clause** (owner decision of 2026-10-08, re-targeted to its
  intent: the heaviest frame with a Director request, event or row tick fits
  the gates): `1-evasive-fire3` f297, 31,011, fence margin 9,609 (`main`:
  `director-complete-1` f2153, 31,074, 8,096).
* **Boss stress, native:** 7,982 → **8,434 of 8,500** (unproven 3-5 meetings;
  reachable 7,732): about 66 cycles left - an S5 constraint
  ([plans/m5-loading-boss.md](plans/m5-loading-boss.md) "S5 requirements").
* **Slots:** A 2,045 → 2,042; C 1,992 → 1,880 (13 sectors); D 1,773 → 1,783
  (9 B free); E 102 → 266 (2 sectors); scratch 244; region 1's charset 976 B;
  the summary module 1,788 → 1,760 B.
* **Initial block / boot / extension:** 13,618 B / 107 / 105, unchanged; ATR
  menu frame 551 (BASIC 542), unchanged.
* **Boss entry:** 64 sectors, 245 host frames.
* **Trace:** 57 replays, 0 clause failures, 0 miss events. Scenario rewrites,
  class (a): `memory-integrity-atr-0-hunt-fire5` (booster cycles 8 → 11),
  `weapon-pickup-sequence-2-hunt-fire3` (the capsule raster sequence), the
  laser contact's parked fighter dodges boss shots.
* **`npm test`** (default build, twice, identical): 1,181 tests, 1,180 pass,
  1 fail - `preview`, recorded, first failing `tests/preview.test.mjs:129`.

**The fight for the bot** (lives held): 71.4 / 115.6 / 146.6 s (`main` 73.4 /
100.1 / 129.0): the player enters the boss in another state after P2.

**Pending:** the owner's smoke, [hardware-testing.md](hardware-testing.md) §18.

**Done 2026-10-08 (`docs/readme-play-button`):** the "Play in your browser"
link to the game's Setech Arcade page sits under the title of `README.md` and
`README.pl.md`; it is out of the `chore/evidence-integrity` scope, which stays
AUD-05, AUD-06, AUD-07. Game bytes unchanged.

## Audit hardening — disk writes, transition loads, interrupt decimal mode — `OWNER-SMOKE CANDIDATE` (2026-10-07)

**Branch and plan:** `fix/audit-hardening` from `main` `f8611ab`;
[plans/audit-hardening.md](plans/audit-hardening.md) (Phase A §0–§8, the
owner's answers §6.1, as built §9). The audit is
[audits/2026-10-06-pre-m5.md](audits/2026-10-06-pre-m5.md); its ledger
[audits/README.md](audits/README.md).

**ATR:** `19b82947a3b280e05040d8200d96de81e2ae79b504e6d7f2c010579a4604c4d4`,
evidence bound.

**What changes for a player:**

* **The save (AUD-01):** the record is written only to the game's own disk.
  Sector 598 carries the disk's identity (`VS65` and a layout id, the same in
  every copy and every build of this layout); it is read immediately before
  every PUT. Another disk, or an unreadable identity, skips the write
  silently, as a write-protected disk does.
* **Loads (AUD-02):** nothing read at START GAME, the level end or the boss
  entry is run or used unless its run checks against the value the
  boot-validated image holds - the summary module, the art, the capital
  restore, the level image (owner Q3), the boss's theme, slot A and the
  head's seven runs. Another disk or a damaged run ends at the existing
  failure screen, `DISK READ FAILED` / `WRONG DISK`. The boss's module count
  is bounded to 1..16 before its controller starts.
* **The gameplay DLI (AUD-03):** `CLD` at its entry (with list B active, a
  DLI inside a score add wrote the wrong display-list byte). The frontend and
  loader DLIs do no arithmetic; the game installs no VBI and no IRQ handler.

**Gates (all held):**

* **Worst fence margin:** 1,472, unchanged (the same frame).
* **DMA-on:** 31,074, unchanged; boss frames 8,199 / 29,169, unchanged.
* **Boss stress, native:** 7,982 of 8,500; per-frame 5,259 of 7,000, unchanged.
* **Gameplay against `main`, row by row:** every game-state column identical;
  wall cycles identical in 124,635 of 124,775 rows, the rest the `CLD`'s 2
  cycles crossing a line.
* **Initial block:** 13,618 B (+0); boot 107 sectors.
* **Extension:** 104 → **105** sectors (owner Q2: the disk guard, 95 B, in
  the Light kernel's record); the reader stays 12 sectors (the capital
  vector image moved out of it).
* **ATR menu frame:** 550 → **551** (BASIC 541 → 542), the extra sector's
  read; within the rule (596 + 7). Reported to the owner: Phase A's list had
  "adds a menu frame" as a STOP rule.
* **Boss entry:** 64 sectors, 245 host frames, unchanged.
* **Slots:** A 2,045 (3 free); C, D, E unchanged; the summary module 1,788
  of 1,792 B.
* **Recorded failures:** tests 1 (`preview`, first failing `:129`), clauses 0.

**Pending:** the owner's smoke, [hardware-testing.md](hardware-testing.md)
§17. **Next:** `chore/evidence-integrity` (AUD-05, AUD-06, AUD-07).

## M5b-S4b — the boss lasers — `OWNER-SMOKE CANDIDATE` (2026-10-07, S4b.5)

**Branch and plan:** `feat/boss-lasers` from `main` `1a3c8bf`. The plan and
its record are [plans/boss-lasers.md](plans/boss-lasers.md): Phase A §0–§11,
decisions §12, addendum §13, smoke rounds §15–§16, S4b.4 §17, S4b.5 §18.

**ATR:** `bd5c5c2d9e9431b47f6ad294795d8bce63adcf27e23c4a051c60a921dc0cd7fa`,
evidence bound.

**What the boss sector gains:**

* **Who fires lasers:** the emitters only (D1), 1 / 2 / 4 by tier.
* **Cadence:** each emitter's warning and reload are per-difficulty level data
  (D3), so per-level cadence is M8's data work. At most two lasers at once.
* **The first shot:** an emitter warns on the frame after its shield falls, at
  the front of the queue.
* **The warning (F1, flicker):** only the line flickers, in its own missile's
  colour (white and `$46` by 2-frame groups), widening 1 → 2 → 4 colour clocks
  from the lens; the lens heats and the tone rises as before.
* **The beam (B2):** missiles M1 / M2 in `$46`, leaving the lens. PRIOR is
  untouched; P1 / P2 stay free for S5.
* **No band flash (F2, then removed):** a hit shows its spark and tick, a stage
  its damage look, a destruction the module disappearing, its sound and score.
* **Capsules (F3):** every third destroyed module drops a capsule below the
  band, as enemy kills do; never the defeating kill.
* **The emitter:** the projector tower, 3 × 3, its lens heating before the beam
  with its own glyphs. Only the lens has damage stages. 20 hit points (×2).
* **The fight:** decision I's MEDIUM target is 90–120 s; every plate and
  cannon ×2. MEASURED 73.4 / 100.1 / 129.0 s.
* **Boss shots:** born at the muzzle and riding the band (QA1).
* **AUD-03 / AUD-04:** `CLD` in the boss DLI; at most two player shots meet
  the boss a frame.
* **Level 1 (W1, superseded by fix/smoke-2026-10-07 P2):** one Raider + Wingman wave and one Bomber wave between the
  capital and the boss; the level reaches the boss in 67.3 / 59.5 / 55.1 s
  (was 190.3 / 169.9 / 155.1).
* **Slot E** (`$4C00–$4E3F`) over the expanded hull maps, the boss sector only;
  no reader of the maps runs between a boss entry and the next rebuild, in
  every replay, the pause, the last death and RESET in the boss sector included.

**Gates (all held):**

* **Worst fence margin:** 1,472, unchanged.
* **DMA-on:** 31,074 (`main` 31,240).
* **Boss frames:** worst 8,199, DMA-on 29,169.
* **Tier-4 fixture, two beams on:** 14,451 / 27,392.
* **Boss stress, native:** 7,982 of 8,500; per-frame 5,259 of 7,000.
* **Slots:** A 2,007; C 1,992; D 1,773 (19 B of `$1900–$1FFF` left); E 102 of
  576; scratch 244.
* **Region 1's charset:** 976 B, 6 codes free.
* **Initial block:** 13,618 B; boot 107 sectors.
* **Boss entry:** 64 sectors, 245 host frames (the evidence test's bound is
  250).
* **Non-boss frames:** identical to the S4b.4 candidate in all 65 shared
  sessions; two sessions' frames after the boss shift by the entry's 8 more
  host frames.

**Bot deaths** (lives held): 1 / 5 / 5 per run, 1 / 3 / 3 of them in the
fight; `main`'s are 2 / 6 / 6, none in the fight.

**Recorded test failures:** 2 → 1. "ten heaviest frames …" left the set
(owner decision of 2026-10-07: it passes by coincidence after W1); the
`preview` record's first failing line is `:129`, as on `main`.

**Backlog:** `chore/cycle-model-pairshot` stays: the JS cycle model still
models the retired shot pool, so a later reshuffle can turn "ten heaviest
frames …" red again without a regression.

**For the owner:** the defeat chain's per-blast COLBK flash (plan §5.6) is
unchanged; it is the win's, not a hit's or a module's.

**S5 requirements:**
* a home per region for the look table (slot E is the candidate);
* a second phase (the finale volleys) for the 90–120 s fight;
* the boss entry's load within the 250-frame bound, or the bound brought to the
  owner with the measured basis.

**Pending:** the owner's hardware smoke.

## Plasma FX — mint player side, small enemy break-ups in the enemy bank, the stepped flash — `OWNER-SMOKE CANDIDATE` (2026-10-06)

Plan: [plans/plasma-fx.md](plans/plasma-fx.md) (Phase A, B1-B1.3, B2 §10-14).
Branch `feat/plasma-fx` from `main` `8a05b43`.

**Owner decisions (2026-10-06).** (1) The player's side is **mint `$AE`**, which
reverses decision U (yellow `$1E`): the shots, the allied hull details, the
capital explosion core and the stars of the yellow-sky sector (level 1 sector 4,
now mint) - everything `COLPF2` draws. (2) The Bomber stays **green `$C8`** and
is now `OWNER-ACCEPTED` (section "Bomber hull colour — green" above).
(3) `--player-colour=1E|9E|AE` and `--bomber-colour=C8|08|68|E8|28` stay as
review build options. (4) Follow-ups below.

**What a player sees.** Enemy break-ups (Light, debris, Heavy) are `main`'s
size and shapes again - one core and four fragments, spreading asymmetrically
and fading to single sparks - drawn wholly in the enemy bank: a white centre
(`COLPF0`) and the enemy colour (`COLPF3`, inverse codes), never `COLPF2`. A
Light's or a debris's fragments live 30 frames, a Heavy's 45; the core 5. The
background flash of a Heavy kill, of a boss module and of the player's death is
6 frames, stepped: `$1E $3C $82 $80`, then black (was 4 frames
`$1E $3C $1C $34`). The player's death is 16 lines tall with a fire cycle on
`COLPM3` (`$1E $1C $2A $28 $26 $34`), 24 frames, respawn unchanged. The
broadside hull-edge scan reads only the hull codes 59-89 (a pre-existing defect:
any effect, debris, Light or shot before the hull counted as hull).

| | `main` `8a05b43` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 1,370 (`2-evasive-fire3` f287) | **1,472** (`2-sweep-fire6` f311) | fence scan of the 59 default replay CSVs (`scripts/pal-timing-audit.mjs` samples), boss rows apart, 0 miss events |
| worst Heavy kill frame = SPREAD multi-kill | 2,841 (`raider-remnant-spread-atr-hard` f2052) | **2,747** (same frame) | same |
| boss frames: worst fence margin / DMA-on | 12,984 / 28,689 (12,499 frames) | **12,974 / 28,687** (same 12,499; worst = module destroyed, `director-complete-1-natural-sweep-fire0` f11216) | same |
| boss per-frame work, native (limit 7,000) | 6,678 (fortress), 5,516 (core boss) | **6,689**, **5,518** | `tests/boss-fortress.test.mjs`, `tests/boss-runtime.test.mjs` |
| DMA-on maximum | 31,237 (`director-complete-2` f5797) | **31,240** (same row) | `docs/runtime-wall-trace.json` |
| DLI per host frame / sequence violations | 2, 3 in the boss sector / 0 | **2, 3 in the boss sector / 0** | replay CSVs |
| behavioural clause failures | 1 (`lower-playfield-hostile-contact-atr-hard`) | **1**, the same | [recorded-gate-failures.json](recorded-gate-failures.json) |
| gameplay against `main` | — | **two replays differ, one shell**: `broad0_state` from frame 1197 in `weapon-pickup-2-hunt-fire4` and `raider-remnant-normal-atr-hard` (the broadside fix: `main` hit two frames early; 6 rows each); everything else identical | trace CSVs of both builds |
| `npm test` (default build) | 1,079 / 1,078 / 1 (`preview`) | **1,090 / 1,088 / 2**: `preview` and `ten heaviest frames ...` - both recorded ([recorded-test-failures.json](recorded-test-failures.json); the second red again as its record predicted) | same |
| initial block / boot sectors | 13,621 B / 107 | **13,618 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 104 / 211 | **104 / 211** | same |
| ATR menu frame (baseline 596) | 550 (BASIC 541) | **550** (BASIC 541) | boot smoke |
| `$AE00` window free | 1,316 | **1,316** | `residentCapacity.basicWindow` |
| slot A / slot C / install run / scratch page | 1,995 / 2,003 / 346 / 249 B | **1,995 / 2,003 / 346 / 249 B** | manifest `boss` |
| `ENTITY_CODE` tail | 26 B | **10 B** (the break-up's two spark/core glyphs, 16 B) | `residentCapacity.tails` |
| ATR SHA-256 | `4926dc05ecc047d2…` | **`e0aa70620e1ae07449410521c65eade0a8cd77254a78a44a140743dc348f41a1`** | `dist/` |
| boot SHA-256 | `b84ab9dbd4355ae8…` | **`3be9a2410be344f6aa84931b7440708f9013cf5b9f0937d289d983faf8a8531a`** | `dist/` |

Debug-route ATRs (`build/<variant>/`, never `dist/`): level 1 sector 4 (the mint
sky, a Bomber pair at once) `build/level-1-s3/void-strike-65.atr`
`2c9a413f82124b97…`; level 1's boss sector `build/level-1-s4/void-strike-65.atr`
`0ad326648b89241d…`.

**Break-up truncation** (the next kill cuts the live break-up; 1,334 kills over
the default replays): Heavy (950) cut before its own life 40.4 % on `main` (30
frames) → **49.7 %** (45); Light + debris (384) 31.5 % → **31.5 %** (30 both).

**Follow-ups.** `fix/broadside-scan-hull-map` (backlog below: an object on the
hull's edge cell can delay a broadside hit by a cell, accepted). The Bomber at
1 HP is luminance 2 and nearly disappears against black, for every hue -
revisit with M3-H's ramp, hit points and damage look
([plans/m3-waves-heavy.md](plans/m3-waves-heavy.md) §8.2a). The README gallery
stills (`docs/media/gameplay/`) still show the yellow shots of the
`main` capture; the gameplay GIF is regenerated from this ATR (mint).

## Boss readability — shots up to the boss, the skeleton that does not block — `OWNER-SMOKE CANDIDATE` (2026-10-05)

Plan and as-built record: [plans/m5-loading-boss.md](plans/m5-loading-boss.md)
§5.16 (decision M and its refinements M1, M2 in §1.6; Phase A §5.16.1-5.16.5,
as built §5.16.6; decision N §5.16.7; decision O §5.16.8). Branch `fix/boss-readability` from `main` `a55d2a5`. Smoke:
[hardware-testing.md](hardware-testing.md) §16.

**What changed.** The player's shots are **drawn inside the boss band up to
the cell that stops them** (option a): per column a stop line - the front
module's bottom row, else the hull's own stop row, else open sky - kept with
the column map; on its way a shot is drawn in blank cells in **light steel**
(the band colour closest to the playfield shot's pale yellow; an exact match is
not possible) and passes behind anything drawn; past the band's top it is
removed (so no shot glyph appears in the region's charset on the divider row).
**Hull art below the hull line stops nothing** (decision M; `hullRows` 4 for
region 1); the thin strip under a recessed cannon is passed behind (M1). **A
boss-sector defect is fixed**: a hull hit in the frames after a plate's kill
used to place its deflection on the dead plate's still-drawn cell, and the
ring wrote the broken-plate glyph back after the plate was erased - a stray
fragment hanging under the hull for the rest of the fight (plan §5.16.1); the
deflection now lands on the hull's own stop cell. Region 1's drafts: girders
end one row under the hull line, the bay's wall strips are gone, **plate-e
spans all of gun-3's columns** (36-40, 10 HP; plate-f 41-42, 6 HP), so every
cannon's cover is what stands in front of each of its columns. **The capital
sector**: no stray bytes there (14 shot-over-shell crossings in a 1,800-frame
trace unwind exactly); the shot's opaque cell hiding half a shell for a frame
or two is known and accepted (decision M2). **Decision N, after the owner's
smoke** (§5.16.7): the open-bay cannon (gun-2) sat in a bay of its own three
columns with plates touching it - the bay is now columns 25-29, a clear column
each side (gun-1 moved to 22-24, plate-c 21-24, plate-b 17-20, plate-d 30-34);
the two far-left plates "surviving" were the engine's reach, not its collision
(every plate dies to its hit points in every column; a player shot starts at
the fighter's centre, so the cowl plates under the engine housings were in
reach at 8-23 of the band's 64 positions) - **the cowl plates are removed**,
the least-reachable armour column is now plate-a's at 24 of 64. Data only.
**Decision O, after the decision-N smoke** (§5.16.8; **M1 withdrawn**): gun-2
still died through the hull's lower strip running at its base; now no hull art
is drawn below any weapon - the strip is cut under gun-1 and the emitter and
beside gun-2's and gun-4's bases, gun-4's row-4 pieces under it removed - and
the only see-through hull art is the girders' stubs (`seeThrough` replaces
`hullRows`; the converter refuses hull art under a weapon). 0 code bytes: M1
had no runtime code of its own. The core-boss fixture's hull bar under its core
cleared the same way.

| | `main` `a55d2a5` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 1,370 (`2-evasive-fire3` f287) | **1,370** (the ten worst rows `main`'s, value for value) | fence scan of the replay CSVs (`scripts/pal-timing-audit.mjs` samples), boss and boss-entry rows apart, 0 miss events |
| boss frames: worst fence margin / DMA-on | 12,523 / 28,457 (11,958 frames) | **12,984 / 28,689** over 12,499 boss frames (GO 500, gate 32,568) | same |
| boss per-frame work, native (limit 7,000) | 6,676 (fortress), 5,289 (core boss) | **6,678** (fortress, five hits a frame; 6,876 before decision N's smaller layout), **5,516** (core boss) | `tests/boss-fortress.test.mjs`, `tests/boss-runtime.test.mjs` |
| DMA-on maximum | 31,237 (`director-complete-2` f5797) | **31,237** (same row) | `docs/runtime-wall-trace.json` |
| behavioural clause failures | 1 (`lower-playfield-hostile-contact-atr-hard`) | **1**, the same | [recorded-gate-failures.json](recorded-gate-failures.json) |
| gameplay against `main` | — | **63 of 63 replay files identical** on 331 gameplay columns frame by frame up to the boss entry | trace CSVs of both builds |
| the fights, EASY / MEDIUM / HARD (bot, held lives) | 1,847 / 2,353 / 3,557 frames (36.9 / 47.1 / 71.1 s); hits 2 / 3 / 7; lives lost 0 | **2,302 / 2,429 / 3,562 frames (46.0 / 48.6 / 71.2 s)**; hits **1 / 4 / 7**; lives lost **0 / 0 / 0** | same |
| boss entry (EMULATOR) | 48 sectors, 184 host frames (3.7 s) | **49 sectors, 188 host frames (3.8 s)** | same |
| `npm test` (default build) | 1,056 / 1,055 / 1 | **1,079 / 1,078 / 1**: `preview` (recorded) | [recorded-test-failures.json](recorded-test-failures.json) |
| initial block / boot sectors | 13,621 B / 107 | **13,621 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 104 / 211 | **104 / 211** | same |
| ATR menu frame (baseline 596) | 550 (BASIC 541) | **550** (BASIC 541) | boot smoke |
| `$AE00` window free | 1,316 | **1,316** | `residentCapacity.basicWindow` |
| slot A (boss) | 1,963 of 2,048 B | **1,995** (53 free, 16 sectors) | `build/boss.lbl`, manifest `boss` |
| slot C `$1000-$17FF` | 1,748 of 2,048 B (13 sectors) | **2,003** (code + rodata + ASM 1,782, 14 sectors; BSS 221) | same |
| install run / scratch page | 346 of 384 B / 237 of 256 B | **346 / 249** | same |
| slot B | 768 B | **768 B** | same |
| region 1 charset at `$0C00` | 938 B, 109 of 128 codes, 8 sectors | **978 B, 110 of 128 codes, 8 sectors** (the region run 16 of 16) | manifest `boss.regions` |
| `$0500` summary module / sector reader | 115 free / 29 free | **unchanged** | manifest |
| low RAM | `$0C00-$18FF` the boss's claim; `$1900-$1FFF` unclaimed | **unchanged** | generated memory map |
| disk | 528–559; region 1 632–647 | **528–560** (code 16, install 3, slot C 14); region 1 632–647 | `build/manifest.json` |
| ATR SHA-256 | `af0180b356ec33bf…` | **`4926dc05ecc047d226c8939cb48ecdc39d28fb089d986365272ad9797a5d40ff`** | `dist/` |
| boot SHA-256 | `b84ab9dbd4355ae8…` | **`b84ab9dbd4355ae86644b8bd98cdfd3959e76e273a2a81d7554f4e12f64d7ce2`** (unchanged) | `dist/` |

Debug-route ATRs (`build/<variant>/`, never `dist/`): level 1's boss sector
`build/level-1-s4/void-strike-65.atr` `255fbc1920010041…`; its capital sector
`build/level-1-s1/void-strike-65.atr` `a89b2c44f4b6032c…`.

**Read before accepting.** The stress pin reads 6,678 of 7,000 (the owner's
note: reviewed in S4b against the boss-frame margins, which are above 11,000).
**Slot A has 53 B, slot C 45 B, the scratch page 7 B left**: S4b's lasers
still need the next once-per-entry ASM out of slot A first (plan §5.15.7 item
9). In the band a shot is light steel, not the playfield's pale yellow (answer
2). The fight's lengths moved (EASY +3.3 s: shots now fly to their stop cell;
then decisions N and O moved them again: 46.0 / 48.6 / 71.2 s; the housings'
row-4 cells now stop shots and a dead cannon's columns are open sky). The
cowl plates under the engine housings are gone (decision N: out of reach). Region 1's art stays the agent-drawn
placeholder (decision G). **Smoke on copies** (§12).

**NEXT TASK:** the owner's smoke (`hardware-testing.md` §16); then S4b
(`feat/boss-lasers`), not started.

## The fortress session — region 1 as the layered fortress, the fight's feedback and fire — `OWNER-SMOKE CANDIDATE` (2026-10-05)

Plan and as-built record: [plans/m5-loading-boss.md](plans/m5-loading-boss.md)
§5.15 (decisions H–K in §1.6, the Phase A answers in §5.15.6, as built
§5.15.7). Branch `feat/boss-fortress-r1` from `main` `f88b7cb`. Smoke:
[hardware-testing.md](hardware-testing.md) §15.

**What changed.** Region 1's boss is the layered fortress **Blockade Breaker**
(decision H): fifteen modules — ten armour plates of nine sizes up to 6 × 4
that make up the hull's lower face, four pulse cannons recessed behind them
(`gun-2` in an open bay fires from the first frame; `gun-3` sits behind two
plates), the emitter slot capped until the lasers (S4b). The boss falls with its
last cannon; armour may stand. The S4a-i core boss stays in the engine as
`assets/graphics/boss-regions/bastion/` (style-2 fixture, a later region's boss
at S5). Every hit reads (decision J): a spark on a damaging hit, a deflection on
a hull or covered hit, the band's one-frame flash, three distinct channel-3
ticks with the engine bed back after two frames; cracked plates darken with
black fractures, broken ones are torn with amber edges, and **a destroyed
module disappears** (owner decision L after the smoke, plan §5.15.8): its rows
below the hull become band background, its rows inside the hull a plain dark
cavity, no rim — the cannon a fallen plate exposes shows whole. The boss fires (decision I): PULSE
shots through the shared hostile pool from each exposed cannon's centre, one
countdown, a muzzle flash; salvo launchers (S5's region 4) fire three on three
frames. Nozzles at both ends animate and go dark at the defeat (decision K).
The module limit stays 16 (owner answer: option A) with a one-module-a-frame
draw queue and the exposure check a frame after a kill; `boss_prepare` moved
into slot C. **A defect the trace found was fixed here**: the player's damage
cooldown froze in the boss sector (plan §5.15.7 item 1).

| | `main` `f88b7cb` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 1,370 (`2-evasive-fire3` f287) | **1,370** (the ten worst rows are `main`'s, value for value) | fence scan of the replay CSVs (`scripts/pal-timing-audit.mjs`), boss-entry and boss rows apart, 0 miss events |
| boss frames: worst fence margin / DMA-on | 13,493 / 28,079 (13,076 frames) | **12,523 / 28,457** over 11,958 boss frames (GO 500, gate 32,568; decision L moved it by 2) | same |
| boss per-frame work, native (limit Q-B6: 7,000) | 5,021 | **6,676** worst (the fortress, five shots a frame); 5,289 (core-boss drive) | `tests/boss-fortress.test.mjs`, `tests/boss-runtime.test.mjs` |
| DMA-on maximum | 31,237 (`director-complete-2` f5797) | **31,237** (same row) | `docs/runtime-wall-trace.json` |
| DLI per host frame / sequence violations | 2, 3 in the boss sector / 0 | **unchanged** | same |
| behavioural clause failures | 1 (`lower-playfield-hostile-contact-atr-hard`) | **1**, the same | [recorded-gate-failures.json](recorded-gate-failures.json) |
| gameplay against `main` | — | **63 of 63 replay files identical** on 326 gameplay columns frame by frame up to the boss entry | trace CSVs of both builds |
| the fights, EASY / MEDIUM / HARD (bot, held lives) | 2,353 / 2,871 / 3,682 frames, no boss fire | **1,847 / 2,353 / 3,557 frames (36.9 / 47.1 / 71.1 s)**; hits taken 2 / 3 / 7, lives lost 0 / 0 / 0 | `docs/runtime-wall-trace.json`, trace CSVs |
| boss entry (EMULATOR) | 38 sectors, 146 host frames (2.9 s) | **48 sectors, 184 host frames (3.7 s)** in every replay | same |
| `npm test` (default build) | 1,034 / 1,033 / 1 | **1,056 / 1,055 / 1**: `preview` (recorded) | [recorded-test-failures.json](recorded-test-failures.json) |
| initial block / boot sectors | 13,621 B / 107 | **13,621 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 104 / 211 | **104 / 211** | same |
| ATR menu frame (baseline 596) | 550 (BASIC 541) | **550** (BASIC 541) | boot smoke |
| `$AE00` window free | 1,316 | **1,316** | `residentCapacity.basicWindow` |
| slot A (boss) | 1,033 of 2,048 B (9 sectors) | **1,963 of 2,048 B** (85 free, 16 sectors) | `build/boss.lbl`, manifest `boss` |
| slot C `$1000-$17FF` | 1,448 of 2,048 B (11 sectors) | **1,748 of 2,048 B** (code + rodata + `boss_prepare` 1,607, 13 sectors; BSS 141) | same |
| install run / scratch page | 346 of 384 B / 152 of 256 B | **346 of 384 B / 237 of 256 B** | same |
| slot B | 768 B | **768 B** | same |
| region 1 charset at `$0C00` | 840 B, 98 of 128 codes, 7 sectors | **938 B, 109 of 128 codes, 8 sectors** (the region run 16 of 16; decision L freed the five rim glyphs) | manifest `boss.regions` |
| `$0500` summary module | 1,677 B, 115 free | **unchanged** | `levelSummary.code` |
| sector reader | 1,507 / 29 free | **unchanged** (its directory's boss-code count byte 9 → 16) | `sectorReader` |
| low RAM | `$0C00-$18FF` the boss's claim; `$1900-$1FFF` unclaimed | **unchanged** | generated memory map |
| disk | 528–557; region 1 632–646 | **528–559** (code 16, install 3, slot C 13); **region 1 632–647** | `build/manifest.json` |
| ATR SHA-256 | `821134954c4608a8…` | **`af0180b356ec33bf9ec425a74e3f294f7a9dc8f41c35624c28f4cbe4fe423601`** | `dist/` |
| boot SHA-256 | `640249a7a75234f1…` | **`b84ab9dbd4355ae86644b8bd98cdfd3959e76e273a2a81d7554f4e12f64d7ce2`** | `dist/` |

**Read before accepting.** The art is the owner-approved agent-drawn
placeholder (decision G; provenance in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md));
hit points (cannons 14, plates 6 / 8 / 10 by size), reloads and the bonus are
placeholders (M8). **The bot loses no life**: a PULSE hit costs 1 of the
player's 10 health units, a resident rule — more threat for the bot needs ~3×
the fire rate or a different damage rule, an owner question (plan §5.15.7
item 8). **Slot A has 85 B left**: S4b needs the head's region reads or the
queue's merge out of slot A first (item 9). The stress pin reads 6,676 of
7,000 native cycles on a drive no real fire produces (item 7). The entry is
10 sectors longer than S4a-i's (the owner's CA-drive stopwatch decides the fast
loader, Q-B8). Region 1 has no escort Light (owner answer). **Smoke on copies**
(§12).

**NEXT TASK:** superseded by `fix/boss-readability` above (owner decision M
after the merged fortress's smoke).

## M5b-S4a-i — the layered boss engine, slot C and the region charset — `OWNER-SMOKE CANDIDATE` (2026-10-04)

Plan and as-built record: [plans/m5-loading-boss.md](plans/m5-loading-boss.md)
§5.13–5.14 (owner decisions A–G, answers Q-B1–Q-B8 in §1.6). Branch
`feat/boss-engine` from `main` `4121ffd`. Smoke:
[hardware-testing.md](hardware-testing.md) §14.

**What changed.** Level 1's boss is S3's core boss rebuilt in the **layered
engine** as style 2 (Q-B1): two pulse guns and the tier's emitter cover the
core (a cover group, decision F); two armour plates; every module cracks, breaks
and is gone (a bay) in turn (decision C); the core opens when its cover group
falls; the boss is defeated by its **last weapon**, armour left standing
(decision A); hit points per difficulty ×¾ / ×1 / ×5⁄4 from `boss_def` (Q-B3);
covered and hull hits absorbed, not counted for accuracy (Q-B7). The engine is
data: up to 16 modules, geometric or explicit covers, emitter slots by laser
tier (the rest capped armour), one fire countdown (policy only: the shots are
S4a-ii's). It lives in **slot C** (`$1000`, the C) and slot A (the ASM); the
band is drawn in the **region's own charset at `$0C00`** (CHBASE switched by the
band's DLI); the boss claims **`$0C00-$18FF`** (Q-B5). The art is **PNG drafts**
(Q-B2) under `assets/graphics/boss-regions/region-1/`, converted by
`scripts/boss-assets.mjs` v2, previewed by `npm run boss:preview`; region 1's
are **agent-drawn placeholders** (decision G). Every boss run is sized to its
contents (Q-B8).

| | `main` `4121ffd` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 1,370 (`2-evasive-fire3` f287) | **1,370** (the ten worst rows are `main`'s, value for value) | standalone fence scan of the 51 default replay CSVs, boss-entry rows set aside, 0 miss events |
| boss frames: worst fence margin / DMA-on | 16,089 / 28,008 (11,171 frames) | **13,493 / 28,079** over 13,076 boss frames (GO 500, gate 32,568) | same |
| boss per-frame work, native (limit Q-B6: 7,000) | 2,760 (limit 3,500) | **5,021** worst, DLIs included | `tests/boss-runtime.test.mjs` |
| DMA-on maximum | 31,237 (`director-complete-2` f5797) | **31,237** (same row) | `docs/runtime-wall-trace.json` |
| DLI per host frame / sequence violations | 2, 3 in the boss sector / 0 | **2, 3 in the boss sector / 0** | same |
| behavioural clause failures | 1 (`lower-playfield-hostile-contact-atr-hard`) | **1**, the same | [recorded-gate-failures.json](recorded-gate-failures.json) |
| gameplay against `main` | — | **51 of 51 replay files identical** on 369 gameplay columns frame by frame up to the boss entry | trace CSVs of both trees |
| the fights, EASY / MEDIUM / HARD (bot, held lives) | 2,626 / 2,871 / 2,629 frames | **2,353 / 2,871 / 3,682** (×¾ / ×1 / ×5⁄4 HP); the chain 6 → **8** blasts | `docs/runtime-wall-trace.json` |
| boss entry (EMULATOR) | 28 sectors, 108 host frames (2.2 s) | **38 sectors, 146 host frames (2.9 s)** in every replay | same |
| `npm test` (default build) | 1,003 / 1,002 / 1 | **1,034 / 1,033 / 1**: `preview` (recorded) | [recorded-test-failures.json](recorded-test-failures.json) |
| initial block / boot sectors | 13,621 B / 107 | **13,621 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 104 / 211 | **104 / 211** | same |
| ATR menu frame (baseline 596) | 550 (BASIC 541) | **550** (BASIC 541) | boot smoke |
| `$AE00` window free | 1,316 | **1,316** | `residentCapacity.basicWindow` |
| slot A (boss) | 1,297 of 2,048 B (16 sectors read) | **1,033 of 2,048 B** (9 sectors read) | `build/boss.lbl`, manifest `boss` |
| slot C `$1000-$17FF` | — | **1,448 of 2,048 B** (code + rodata 1,329, 11 sectors; BSS 119 behind it) | same |
| install run / scratch page | 343 of 384 B / — | **346 of 384 B / 152 of 256 B** | same |
| slot B | 704 B (band 512, tables 128, column map 64) | **768 B** (band 512, tables 256; the column map moved to scratch) | same |
| region 1 charset at `$0C00` | — (31 glyphs over codes 59-89) | **840 B, 98 of 128 codes, 7 sectors** | manifest `boss.regions` |
| `$0500` summary module | 1,677 B, 115 free, 14 sectors | **unchanged** | `levelSummary.code` |
| sector reader | 1,507 / 29 free (record: 8 B before another sector) | **unchanged** (its directory's boss-code count byte 16 → 9) | `sectorReader` |
| low RAM | `$0C00-$1FFF` unclaimed, measured-free (5,120 B) | **`$0C00-$18FF` the boss's claim; `$1900-$1FFF` unclaimed (1,792 B)** | generated memory map |
| disk | boss 528–555; 556–583 reserved | **528–557** (code 9, install 3, slot C 11); **region 1 632–646**; 648–695 reserved | `build/manifest.json` |
| ATR SHA-256 | `8300ba01…` | **`821134954c4608a8f73527f65b49d0b8e6c9e184213232773249d58e42b7f6da`** | `dist/` |
| boot SHA-256 | `4ba68124…` | **`640249a7a75234f1c559e61965b4e6b8326d2f87d9a1b9879dd7a147fd4142e2`** | `dist/` |

**Read before accepting.** The region-1 art is an agent-drawn placeholder
(decision G; provenance in [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md));
the owner retouches the PNGs and checks them with `npm run boss:preview`. A hit
still shows no spark or flash and the guns do not fire yet — that is S4a-ii. The
entry is 10 sectors longer (38, ~0.7 s more in the emulator); the owner's CA
drive stopwatch decides whether the optional fast loader comes back (Q-B8). The
`$0C00-$18FF` claim is EMULATOR-only evidence until the 65XE smoke, as `$0500`.
The `director-complete-*` clause was re-pointed to the engine's phases, class
(a) (fight → chain → hold; no other state). **Smoke on copies** (§12).

**NEXT TASK:** superseded by the fortress session above (owner decisions H–K;
S4a-ii's scope built there).

## M5b-S3 — the boss band, its phases and the boss entry — `OWNER-SMOKE CANDIDATE` (2026-10-04)

Plan and as-built record: [plans/m5-loading-boss.md](plans/m5-loading-boss.md)
§5.12 (owner answers Q1, Q2, Q-S1–Q-S6, decisions 9 and 32, correction 9).
Branch `feat/boss-band` from `main` `ce464eb`. Smoke:
[hardware-testing.md](hardware-testing.md) §13.

**What changed.** Level 1 gains a fifth sector, its **boss** (sectors 1-4
unchanged). When the row clock enters it and the playfield drains, the screen
shows **`WARNING` / `BOSS APPROACHING`**, the boss theme starts under it
(decision 32), and 28 sectors land behind it: region 1's glyphs and theme,
the boss code into overlay slot A, a once-only install run, the band. Then the
world stops (Q1), an **8-row band** with HSCROL/LMS motion sits under the
divider with its own palette (the **third DLI**, boss sector only), and the
player fights **three guns, then the core**; the core's death sets off six
blasts with flashes and the band shaking, and hands off to the level-end
summary with the **boss bonus** (2,000, placeholder) and the **fight's time**.
A game that ends inside the boss sector leaves nothing behind: START GAME
restores slot A and every patched setting (Q-S4).

**Also in this session (owner-approved):** the summary's dotted row now steps
as decision O designed (it was solid dashes since 4.3: the space branch never
ran); the cfg overlap at `$8776` (and a second at `$8C7D-$8C7F`) is gone and a
test fails on any undeclared overlap between cfg memory areas; the manifest's
STARFIELD reservation is the cfg's 2,348 B.

| | `main` `ce464eb` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 1,378 (`2-evasive-fire3` f287) | **1,370** (same row; the ten worst rows are the same rows, each 8–32 lower) | standalone fence scan of the 51 default replay CSVs, 0 miss events |
| boss frames: worst fence margin / DMA-on | — | **16,089 / 28,008** over 11,171 boss frames (GO 500, gate 32,568) | same |
| boss per-frame work, native (limit 3,500) | — | **2,760** worst, DLIs included | `tests/boss-runtime.test.mjs` |
| DMA-on maximum | 31,268 (`director-complete-2` f5797) | **31,237** (same row) | `docs/runtime-wall-trace.json` |
| DLI per host frame / sequence violations | 2 / 0 | **2**, **3 in the boss sector** / **0** | same |
| behavioural clause failures | 1 (`lower-playfield-hostile-contact-atr-hard`) | **1**, the same | [recorded-gate-failures.json](recorded-gate-failures.json) |
| gameplay against `main` | — | **51 of 51 replay files identical** on 42 gameplay columns frame by frame up to the boss sector | trace CSVs of both trees |
| `npm test` (default build) | 964 / 963 / 1 | **1,003 / 1,002 / 1**: `preview` (recorded) | [recorded-test-failures.json](recorded-test-failures.json) |
| initial block / boot sectors | 13,621 B / 107 | **13,621 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 102 / 209 | **104 / 211** (window and pickup records +1 each, the plan's figure) | same |
| ATR menu frame (baseline 596) | 547 (BASIC 538) | **550** (BASIC 541) | boot smoke |
| `$AE00` window free | 1,444 | **1,316** (−128; plan ~157) | `residentCapacity.basicWindow` |
| slot A (boss) | — | **1,297 of 2,048 B** (751 free); install run **343 of 384 B** | `build/boss.lbl` |
| `$0500` summary module | 1,598 B, 194 free, 13 sectors | **1,677 B, 115 free, 14 sectors** (Q-S4 restore, 70 B) | `levelSummary.code` |
| sector reader | 1,507 / 29 free | **unchanged** | `sectorReader` |
| disk | levels, restore 512–527, summary 584–627 | **+28**: boss 528–555; 556–583 for regions 2–4 | `build/manifest.json` |
| boss entry (EMULATOR) | — | **28 sectors, 108 host frames (2.2 s)** in every replay | `docs/runtime-wall-trace.json` |
| ATR SHA-256 | `cbbafe93…` | **`8300ba01f4000b7172759783fb86241134900f2eadd17111bc9e58a41657d2a9`** | `dist/` |
| boot SHA-256 | `fdc7af70…` | **`4ba68124ed2336fa7dd7d3d1be491357d45ea41f8994a8c21cc0a3503e263b53`** | `dist/` |

**Read before accepting.** The boss's art, theme, hit points and bonus are
placeholders (owner work, M8). A non-lethal hit on a gun or the core shows no
flash — only a kill shows (wreck look, sound, score). The `$0500` module is
one sector longer (read once per session). The `director-complete-*` replays
now fight the boss (budget 15,000 frames); their ending clause and the
summary's clock and score clauses were re-pointed to the boss, class (a), and
the trace learned the boss DLI, the boss-entry frame and a boss-state column
(correction 10). Lasers (S4) and regions 2–4 (S5) are not built; a level 4+
boss would fail at its region read today. **Smoke on copies** (§12).

**NEXT TASK:** superseded by M5b-S4a-i above (the boss redesign, plan §5.13).

## M5a-S2 — the level-summary screen — `OWNER-SMOKE CANDIDATE` (2026-10-03)

Plan and as-built record: [plans/m5-loading-boss.md](plans/m5-loading-boss.md)
§4.8, §4.10. Branch `feat/level-summary` from `main` `f349c80` (M5a-S1 merged).
Memory: [memory-map.md](memory-map.md) "M5a-S2". Smoke:
[hardware-testing.md](hardware-testing.md) §12.

**What changed.** START GAME and the level's end pass the **level-summary
screen** (decisions 26–28, Q13–Q17): at START GAME the title, the level's best
and an empty panel while the region's art, the capital restore, the save
record and the level (tail first) load behind it; at the level's end — 50
frames after the terminal COMPLETE, a trigger the repo did not have — score,
kills, accuracy, time, lives lost, bonus and the S/A/B/C grade on the first
frame, then the art, and the save record read, updated, written to **sector
599 only** and read back (Q16; a write-protected disk is skipped silently).
The screen stays up 150 frames and FIRE counts only after the reads (Q15);
the finished level's music ticks through the reads. Until M4, FIRE returns to
the menu and the score goes into TOP SCORES. The stats are counted by hooks
in the sector reader behind fixed vectors `$A00C-$A01B`, reached by
operand-only re-points; the shot count is the per-frame scan (Q13), after the
line-238 fence on fighter frames.

**Owner decision 2026-10-03.** The `$0500` module MEASURED 1,359 B (+~110 B
write path) against the plan's 480-B estimate; the owner gave it
**`$0500-$0BFF`**, read once per session. `$0700-$1FFF` is claimed by no link
and was MEASURED never written after `start` in the emulator
([diagnostics/low-ram-0700-1fff-2026-10-03.md](diagnostics/low-ram-0700-1fff-2026-10-03.md));
`$0700-$0BFF` is now claimed (cfg, memory map, a test), **`$0C00-$1FFF`
(5,120 B) stays an unclaimed lever for M3/M6, not used**. The real-hardware
proof is a smoke item: the summary after several games and a GAME OVER on the
65XE.

**Owner review 2026-10-03 (the smoke of `caf8c93f` passed), applied.**
(1) The START GAME clause relaxed to `display + 149` in `df78be6` compensated
for the observer, which dated a summary's first frame one frame late; the
observer now dates it by scanline and the clause is back to `display + 150`.
Checking it found a game-side off-by-one too — the first disk wait after the
summary came on counted that frame's edge twice, so PRESS FIRE was drawn after
149 shown frames (FIRE was still read only from frame 150) — fixed: every
START summary now reads FIRE from `display + 151`. (2) START GAME keeps the old
loader's identity: `ENGAGING ENEMY SECTOR` on top (the level number joins it
in M4) and one of the four AI lines under the empty panel; the level-end
summary is unchanged. A session's first START GAME shows that top line alone,
same place and luminance, while the module loads, instead of the near-empty
title screen. (3) Plan §5.6: once the boss exists the time grade counts the
boss fight only.

| | `main` `f349c80` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 1,391 (`2-evasive-fire3` f287) | **1,378** (same row; unchanged by the owner review, and the ten worst rows with it) | standalone fence scan of the replay CSVs (59 after the review: 51 default + 8 mode-gated), 0 miss events |
| DMA-on maximum | 31,117 (`director-complete-2` f5797) | **31,268** (same row): over the 31,200 target by 68, under the 32,568 gate | same; `docs/runtime-wall-trace.json` |
| DLI per host frame / sequence violations | 2 / 0 | **2 / 0** | `docs/runtime-wall-trace.json` |
| behavioural clause failures | 1 (`lower-playfield-hostile-contact-atr-hard`) | **1**, the same | [recorded-gate-failures.json](recorded-gate-failures.json) |
| gameplay against `main` | — | **61 of 61 replay files identical** (40 gameplay columns frame by frame; the debris-gate files aligned by gameplay frame); the three `director-complete` replays identical up to their level-end summary | trace CSVs of both trees |
| `npm test` (default build) | 921 tests | **964 / 963 / 1**: `preview` (recorded). After the owner review the first full run failed 6: `preview`, three bindings to the new ATR (menu raster, showcase ×2, regenerated by their own tools) and two transport pins (total ≤ 209 and = 209), cleared by moving the dotted-row step into the module, not by re-pinning; this is the run after | [recorded-test-failures.json](recorded-test-failures.json) |
| initial block / boot sectors | 13,621 B / 107 | **13,621 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 102 / 209 | **102 / 209** | same |
| ATR menu frame (baseline 596) | 547 | **547** (BASIC 538) | boot smoke |
| menu raster (4 cold fills, three games each) | pass | **pass**; after a game the menu charset carries the summary glyphs in codes 72–95, which no frontend screen names (the audit expects them exactly) | [menu-raster-trace.json](menu-raster-trace.json) |
| `$AE00` window free | 1,444 | **1,444** | `residentCapacity.basicWindow` |
| `HYBRID_C_ARENA` free | 35 | **35** | `residentCapacity.arena` |
| sector reader used / free | 1,498 / 38 | **1,507 / 29**; but record 10 holds 1,507 of 1,515 B (12 sectors): **8 B** before the reader buys a transport sector | `sectorReader` |
| summary module | — | **1,598 B at `$0500`**, 194 free of `$0500-$0BFF`, 13 sectors | `levelSummary.code` |
| zero page | `$AC-$FF` unclaimed | **`$AC-$B5`** the stat block | `level-summary-abi.inc` |
| disk | levels from 320, restore 512–527 | **+42**: module 584–596, save record 599 (shipped empty), art 600–627 | `levelSummary` |
| START GAME (EMULATOR) | 49 frames, loader screen | first of a session: the interim top line for **52** frames, then the summary; reads done **76** later; `PRESS FIRE` after **150** shown frames, FIRE read from **+151**; later START GAMEs: summary in 1 frame, 8 sectors | boot smoke, replays |
| ATR SHA-256 | `84c7af52…` | **`cbbafe93737f8840862cade4c64e8e6b4813f382d30bfa2e749d811461fa67c4`** (smoked `caf8c93f…` before the review) | `dist/` |
| boot SHA-256 | `8a9f4795…` | **`fdc7af705332623f1e20e0459f91e418570b8ae6b44af72abf5ce485a7a56786`** | `dist/` |

**Read before accepting.** The level's clock is scroll-bound (3:10 / 2:47 /
2:33 on EASY / MEDIUM / HARD in the `director-complete` replays), so the time
tier mostly follows the difficulty — an M8 tuning note. The grade thresholds
are placeholders; BONUS reads `00000` until M8 and M5b. The sector reader's
limit is its transport record, not its RAM: 8 B before record 10 buys a
sector (the review's interim screen did once; the dotted-row step moved into
the module to win it back). The failure screen's text is now luminance $A
(the reader's shared publish). The dotted row's step never drew a space
(`lda #CH_FRONT_SPACE` / `bne` with `CH_FRONT_SPACE` = 0) since 4.3 — **fixed
in M5b-S3** (owner-approved), see above.
The late publication window (debris, Light) now starts about a scanline later
on fighter frames — the shot scan runs ahead of it; every visibility clause
passes. **The ATR now writes to its own disk: smoke on copies.**

**NEXT TASK:** the owner's smoke of the review changes (`hardware-testing.md`
§12, the items marked as changed; on copies of the ATR and the floppy); then
M5b-S3 (`feat/boss-band`), not started.

## M5a-S1 — overlay slot A — `OWNER-SMOKE CANDIDATE` (2026-10-03)

Plan and as-built record: [plans/m5-loading-boss.md](plans/m5-loading-boss.md)
§4.9. Branch `feat/overlay-slot` from `main` `18234da`. Memory:
[memory-map.md](memory-map.md) "M5a-S1".

**What changed.** The player damage gate and HUD (248 B) move ahead of
`update_broadside`, so the capital code runs contiguous; **slot A** is its
first 2,048 B, `$6DE8-$75E7`, code only. The 12 calls into the capital group
from outside it go through **`CAPITAL_VECTOR_*`**, 3-byte `jmp`s appended to
the Light kernel's vector block (`$B368`). The sector reader gains
**`sector_reader_read_run` at `$A006`** (owner Q11; the 4.9 drain vector moves
to `$A009`), an 8-entry overlay directory, a slot-A-overlaid flag and the
capital table image; at START GAME, after an overlay, it reads the capital
restore run (sectors 512–527, the resident slot bytes) and puts the table
back before the level (restore variant (b), Q6). A failed read reaches the
failure screen with the flag still set; gameplay never runs a partial slot.
The AI pool is 4 lines (Q3), creative text in
`assets/text/loader-ai-lines.json`.

**Owner decision 2026-10-03.** The plain table cost the binding row −48 of
fence margin, under the brief's STOP at 1,400; the owner kept it as planned
and set the session floor at 1,350. Probe B, measured and not taken: zero-timer
fast paths in four table entries, +207 (1,391 → 1,598) for +42 B of window.
Repo deviations recorded in the plan: 12 entry points, not 20 (table 36 B,
not 60 → 72); the capital table image lives in the reader, because slot A's
head would need 60 B of `BROADSIDE`, which has 3.

| | `main` `18234da` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 1,439 (`2-evasive-fire3` f287) | **1,391** (same row) | standalone PAL audit, 49 + 8 replays on each tree, 0 miss events |
| DMA-on maximum | 31,133 | **31,117** (`director-complete-2-natural-sweep-fire0`) | same |
| DLI per host frame / sequence violations | 2 / 0 | **2 / 0** | `docs/runtime-wall-trace.json` |
| behavioural clause failures | 1 (`lower-playfield-hostile-contact-atr-hard`) | **1**, the same | [recorded-gate-failures.json](recorded-gate-failures.json) |
| gameplay against `main` | — | **61 of 61 trace CSVs identical** on 30 gameplay columns, frame for frame (score, lives, health, capsules, enemies, Director RNG) | trace CSVs of both trees |
| `npm test` (default build) | 910 tests | **921** (+11 new); one full run failed 4: `preview` (recorded) and three bindings to the new ATR (menu raster, showcase ×2), regenerated by their own tools in `acc4754`, after which only `preview` fails | [recorded-test-failures.json](recorded-test-failures.json) |
| initial block / boot sectors | 13,621 B / 107 | **13,621 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 102 / 209 | **102 / 209** | same |
| ATR menu frame (baseline 596) | 547 | **547** | boot smoke |
| `BROADSIDE` used / free (record 1 packed) | 6,653 / 3 (5,517) | **6,653 / 3 (5,494)**, 44 sectors | same |
| `$AE00` window used / free | 2,104 / 1,480 | **2,140 / 1,444** | `residentCapacity.basicWindow` |
| sector reader used / free | 1,473 / 63 | **1,498 / 38**, 12 sectors | `sectorReader` |
| disk | levels from 320 | **+16**: the capital restore run, sectors 512–527 | `overlays.runs` |
| START GAME level read / capital restore | 49 frames / — | **49 / 60 frames** (13 / 16 sectors, 0 retries), EMULATOR | boot smoke, forced-restore session |
| boot smoke | 4 + RESET | **4 + RESET + forced restore**, slot A and the table byte-verified after START GAME on every session | same |
| ATR SHA-256 | `f127d7a4…` | **`84c7af5299788c61644c75f4a53aaa4436ec26197b1f55443f4b0ad1a9eadc2b`** | `dist/` |
| boot SHA-256 | `1daed1be…` | **`8a9f479552e3364db2f970349e3e286652128d7a0042f3eb53fae73c8d42fdcf`** | `dist/` |

**Read before accepting.** The README gameplay GIF was regenerated: 3 of its
700 frames differ from `main`'s by 8–16 pixels on one scanline (a Bomber hull
and the gold capsule, PMG writes racing the beam a line later because the
frame's work runs ~50 cycles later). Gameplay is identical. Hardware smoke
items: plan §8, row M5a-S1.

**NEXT TASK:** see M5a-S2 above.

## Heavy break-up rotate gate — **OWNER-ACCEPTED** (owner smoke PASS, merged, released as `v0.2.1`; built 2026-10-02)

Plan and as-built record: [plans/m3-waves-heavy.md](plans/m3-waves-heavy.md)
§9 and §9.5. Branch `fix/heavy-breakup-rotate-gate` from `main` `e3bd098`.

**What was wrong.** A Heavy break-up is a deferrable consumer of the
one-expensive-event token and should never land on a ring-rotate frame, but
the claim runs inside `handle_collisions`, before `update_starfield` decides
whether the frame rotates, so the rotate marker it tested always named an
earlier frame. 389 of the 902 Heavy kills in the evidence run put their
break-up on a rotate frame, including the game's worst fence row.

**What changed.** `world_rotate_due` (17 B, the head of the `BROADSIDE` zero
pin `hull_sequence_reserve`; label, length and every later address unchanged)
makes `update_starfield`'s own sum early; `enemy_c_heavy_breakup_claim` (+7 B,
arena) parks the break-up when the frame will rotate, without spending the
token, and the existing ungated retry lands it on the next frame, which never
rotates. Kill, score, sound and the `COLBK` flash stay on the kill frame.

| | `main` `e3bd098` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 788 (`director-complete-2` f5815, Raider kill, rotate) | **1,439** (`2-evasive-fire3` f287, Heavy spawn, rotate) | standalone PAL audit, 48 + 8 replays, 0 miss events |
| Heavy kills with the break-up on a rotate frame | 389 of 902 | **0** of 902 | `scripts/measure-breakup-rotate-frames.mjs` |
| worst rotate-frame Heavy kill row | 788 | **3,459** (`raider-remnant-rapid-atr-hard` f123) | same |
| DMA-on maximum / physical headroom | 31,133 / 4,435 | **31,133 / 4,435** | `docs/runtime-wall-trace.json` |
| DLI per host frame / sequence violations | 2 / 0 | **2 / 0** | same, `gate.memory_integrity` |
| behavioural clause failures | 3 | **3**, the same contact sessions | [recorded-gate-failures.json](recorded-gate-failures.json) |
| `npm test` (default build): tests / pass / fail | 897 / 894 / 3 | **906 / 904 / 2**, one full run | `npm test`; [recorded-test-failures.json](recorded-test-failures.json) |
| initial block / boot sectors | 13,621 B / 107 | **13,621 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 102 / 209 | **102 / 209** | same |
| `BROADSIDE` packed (record 1) | 5,502 of 5,611 | **5,517 of 5,611**, 44 sectors | same |
| ATR menu frame (baseline 596) | 547 | **547** | boot smoke |
| `$AE00` window used / free | 2,104 / 1,480 | **2,104 / 1,480** | `residentCapacity.basicWindow` |
| `HYBRID_C_ARENA` used / free (record 7 packed) | 790 / 42 (712) | **797 / 35 (719)**, 6 sectors | `residentCapacity.arena` |
| `BROADSIDE` zero pins | 136 B | **119 B** (103 + the 16-B codebook reserve) | `build/void-strike-65.lbl` |
| ATR SHA-256 | `04943660…` | **`f127d7a48674c7b2cdf103d3808b4145938a8d687586b82e83b3bcb651f33cd1`** | `dist/` |
| boot SHA-256 | `c303c33f…` | **`1daed1be86e54b1e3195228aa3b05f20d2501a87efc5403ca0638b60e943bd33`** | `dist/` |
| level 2 worst margin / maximum (diagnostic) | 1,615 / 31,140 | **1,615 / 31,140**, same frames; 0 rotate-frame break-ups; elite-sector minima up to +2,352 | [diagnostics/level-2-timing-2026-09-30.md](diagnostics/level-2-timing-2026-09-30.md) |

**Read before accepting — gameplay is not byte-for-byte `main`'s.** Scores,
Heavy kill frames, capsule sequences and lives are frame-exact against `main`
in all 56 replays, but `player_health` differs in 4. `LIGHT_TOKEN_BUDGET` is 1;
on `main` a rotate-frame break-up spent the frame's token and a Light's fire
or admission claim later that frame was refused, while now the parked claim
leaves the token unspent (as §9 specified), so that Light acts one frame
earlier and the hostile-shot timeline shifts. Owner decision 2026-10-02: keep
the token unspent.

**Tests.** RED on `main`, GREEN here (`tests/heavy-breakup.test.mjs`): a
Raider and a Bomber killed on a rotate frame park their break-up in the
production frame order and it lands on the next frame; `world_rotate_due`
agrees with `update_starfield` over 400 frames on each difficulty; a denied
claim leaves the token unspent; the size pins. Controls: a non-rotate kill
still spawns on the kill frame. Cycle pins: `resolve_enemy_damage` on a
rotate-frame contact kill ≤ 850 (804 / 836), the retry ≤ 520. §9's 850 was set
from `scripts/measure-heavy-member-costs.mjs`, whose kill source 1 is
`DAMAGE_PLAYER_CONTACT` (its comment said projectile; fixed); a shot kill is
32 cycles dearer (836 / 868) and is pinned structurally instead
(`heavy_spawn_breakup` does not run on its frame).

**Re-pointed, each with its reason in the test:** `heavy-breakup` (killNow and
the fragment-contact test put the accumulator on a non-rotate frame; the
hand-set-marker test is kept and says so), `hybrid-c-arena` (arena bytes,
record 7 packed), `capital-hull-extension` (the zero pin starts after the
routine), `hybrid-lifecycle` (the claim's call list gains
`_asm_world_rotate_due`; still five token claim sites).

**Recorded test failures:** `github-showcase` (D) and `preview` (C) fail as
recorded. `runtime-wall-trace` "ten heaviest frames…" (D) **passes by
coincidence**: the JS cycle model re-picked its reference frames and one now
falls in the trace's ten heaviest; its cause is untouched, so it stays
recorded and annotated (owner decision 2026-10-02). 0 new.

**Owed by the owner.** The smoke: Raider and Bomber kills still break up into
fragments, on the hit or one frame after; no missing or doubled fragments;
score, kill sound and flash unchanged; no stutter when a kill coincides with
the scrolling.

## Roadmap 4.6 step 5 — the payload: Light looks, weapon looks, a sky per sector — **OWNER-ACCEPTED** (released as `v0.2.0`; built 2026-10-01)

Plan, placement, data and the as-built record:
[plans/director-4.6.md](plans/director-4.6.md) §8.3. Branch
`feat/director-step-5-payload` from `main` `f3e3660`. Priced as budget-1.0 M2
without the nebula (owner: sky variant S2 only).

**What the player sees.**

* **A sky per sector** (budget variant S2): the near-star pixel value, patched
  into the star publish operand on the frame the Director enters a sector -
  white `COLPF0`, the allied steel `COLPF1` or yellow `COLPF2`; no palette
  register is touched. One rule for both levels: capital sector steel, last
  sector yellow, every other sector white. Level 1: white, steel, white,
  yellow. Level 2: white, white, steel, white, white, yellow.
* **Light appearance variants** (decision AD): a wave's `wave_flags` bits 0-1
  pick the archetype's art or one of three 16-B payload looks; a Heavy wave's
  look re-skins its Light escort. Behaviour, HP, fire and score stay the
  archetype's. Level 1: one wave - sector 3's last (row 576), its Wingman
  escorts wear `flight-lead` (white wingtips and nose). Level 2: `hunter`
  (Interceptor recolour), `escort` (Wingman with a steel inner edge),
  `lancer` (Interceptor re-glyph, a kite-shaped dart).
* **Hostile weapon looks**, level 2 only: `PULSE` a staggered twin pulse,
  `LASER` a broken beam, laid over the defaults at level start. `BOMBER`
  keeps its shell. Level 1's fire is unchanged.
* Level 1's waves, rows, counts and timing are unchanged. `how-to-play` EN/PL
  say that a re-skinned enemy is still its type and that the star colour only
  marks the sector.

**How.** Pairs are keyed on the look they were admitted for
(`light_pair_key[3]`), so the tick's per-frame compare keeps its 24 cycles;
`light_pair_for_record` changes two operands and stays 124 B;
`encounter_light_admit` moves to the window so the full extension record 5
shrinks; the weapon looks are a tail of `build_hostile_weapon_glyphs` (arena);
the sky is `_asm_publish_star_pixel` (arena), called from `enter_sector` only,
writing an address `src/main.s` asserts at link time. Five bytes of RAM,
`HYBRID_LIGHT_LOOK` `$812E-$8132`.

| | `main` `f3e3660` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 785 (`director-complete-2` f5815) | **788**, same row and frame | standalone PAL audit, 48 + 8 replays, 0 miss events, 0 rows over 31,200 |
| DMA-on maximum / physical headroom | 31,121 / 4,447 | **31,133 / 4,435** | `docs/runtime-wall-trace.json` |
| DLI per host frame / sequence violations | 2 / 0 | **2 / 0** | same, `gate.memory_integrity` |
| behavioural clause failures | 3 | **3**, the same contact sessions | [recorded-gate-failures.json](recorded-gate-failures.json) |
| mode-gated: formation / sector / remnant / debris | PASS / PASS / PASS / FAIL (1 blank) | **PASS / PASS / PASS / FAIL**, the same blank, identical summary | mode-gated reports |
| `npm test` (default build) | 885 / 882 / 3 | **897 tests**; one full run 891 pass / 6 fail, of which 3 recorded; the 3 new were repaired after it (below) and pass in focused re-runs | `npm test`; [recorded-test-failures.json](recorded-test-failures.json) |
| initial block / boot sectors | 13,621 B / 107 | **13,621 B / 107** | `build/manifest.json` |
| extension / total transport sectors | 101 / 208 | **102 / 209** (record 8, the window C half, 8 → 9) | same |
| ATR menu frame (baseline 596) | 546 | **547** (−49) | boot smoke |
| `$AE00` window used / free | 1,991 / 1,593 | **2,104 / 1,480** | `residentCapacity.basicWindow` |
| `HYBRID_C_ARENA` used / free | 718 / 114 | **790 / 42** | `residentCapacity.arena` |
| `HYBRID_C_EXT` composite / record 5 packed | 874 / 747 of 747 | **860 / 735 of 747** | `directorCodeRuntimes` |
| `DIRECTOR_RAM` | 602 / 645 | **602 / 645** | map |
| ATR SHA-256 | `af2e47b6…` | **`04943660e05a380678c4bf6197810588f81772b8be3b9eca049c2da7f86386e8`** | `dist/` |
| boot SHA-256 | `06d2f256…` | **`c303c33f347280520f4c466e2889f6d849aa3b126c439de3cefe0d62165d8427`** | `dist/` |
| level 2 worst margin / maximum (diagnostic) | 1,607 / 31,205 (step 4) | **1,615 / 31,140** | [diagnostics/level-2-timing-2026-09-30.md](diagnostics/level-2-timing-2026-09-30.md) |

**No standing per-frame cost**, MEASURED natively on both builds: escort
Wingman, free Wingman, Interceptor pursuit, Light publish and shot scan, the
cell resolver and the Bomber member update are equal to or cheaper than
`main`. Two layout effects that first added a cycle each were found that way
and fixed (plan §8.3).

**Tests the step re-pointed, each with its reason in the test:** size pins in
`basic-window-capacity`, `level-buffer-16`, `hybrid-c-arena`,
`hybrid-lifecycle`, `light-interceptor`, `fighter-weapons` (the builder's
bytes) and `level-compiler` (the payload page is no longer zero);
`effects-stagger` (resolver peak 1,071 → 1,068); `light-multiplicity` (its
negative control now constructs the install that `main`'s Wingman/Interceptor
pair ping-pong supplied by accident - threshold unchanged); two source slices
in `light-interceptor`. **Harness repaired, class (b):** the colour-lifecycle
trace in `scripts/weapon-pickup-runtime.mjs` read hostile slot 10, past the
5 + 5 pool, i.e. an arena code byte; it now reads slot 5 and passes on `main`
and here. `docs/menu-raster-trace.json` regenerated for the new ATR (masked
raster still `cfc72f31…`).

**Recorded test failures, unchanged by name:** `github-showcase` (D),
`preview` (C), `runtime-wall-trace` "ten heaviest frames…" (D). 0 new,
0 disappeared.

**Budget consequence.** The arena's free tail fell 114 → 42 B, so the
decision-19 lever (`sector_c_update_capital_phase` into the arena for one menu
frame) no longer fits; with the menu at −49 it is not needed now.

**Owed by the owner.** The smoke: the sky changing at sector boundaries on
levels 1 and 2; the `flight-lead` escorts in level 1's sector 3; the three
Light looks and the two weapon looks on level 2; nothing else changed.

## trace-clause-repairs — recorded clauses 16 → 3, recorded tests 5 → 3 — `OWNER REVIEW CANDIDATE` (2026-10-01)

Plan, measurements and the per-item table:
[plans/trace-clause-repairs.md](plans/trace-clause-repairs.md). Branch
`fix/trace-clause-repairs` from `main` `72f8bf6`.

**Why.** The recorded-failures review classified the 16 recorded clause
failures as 3 stale scenarios and 13 observer errors. Before v0.1.0 the trace
gates must say what the game does.

**What changed.** The trace harness, its emulator header and tests only. **No
source, cfg or build-script change; the ATR and the boot image are
byte-identical to `main`**, so no hardware smoke is owed.

* **Observers count what the clauses state** (thresholds and meanings
  unchanged; predicates in `scripts/trace-clause-observers.mjs`, RED → GREEN
  unit tests): the first-DLI selection is also seen in the wait after a frame's
  end hook (12 engine clauses: 150 of 150 frames select byte three); the
  booster release counts erases that zero the plane, not the publication's
  empty re-entry; the traversal clause reads the pickup's own slot bit; the
  remnant gate counts kill requests, so one Spread fan killing both Raiders in
  one frame is two explosions. Four additive CSV columns
  (`engine_playfield_select_idle_*`, `pickup_erase_writes`).
* **Scenario:** `raider-sector-atr-hard` 1,800 → 2,400 frames (the sector
  returns to OPEN at 1,954).
* **New clause:** every accepted shot starts the fire sound (`fire_timer` `$33`
  at the end hook, `fire_sfx` on the next frame) — 7,598 accepted-shot frames
  in the default run, 0 violations.

**Owner decisions of 2026-10-01** (plan §5): **Q1** the remnant gate's kill floor
is 50 on the 3 × 3,000 replays (100 was unreachable: 63 measured, 90 even at
3 × 6,000); **Q2** a full Raider formation is `RAIDER_SLOT_COUNT` = 2, read from
`src/c/lifecycle.c` (the clauses asked for 3); **Q3** the three contact-raster
sessions stay recorded as (a) until `chore/contact-scenario-redesign`; **Q4** the
menu raster audit is star-aware and the menu raster is pinned with the star
cells masked, `cfc72f31…`, **accepted by the owner** on ATR `af2e47b6…`;
evidence regenerations commit the binding hashes in
`dist/void-strike-65-manifest.json` and `docs/media/manifest.json` (no artifact
or image byte changes).

| | `main` `72f8bf6` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 785 (`director-complete-2` f5815) | **785**, same row and frame | PAL audit, 48 + 8 mode-gated replays, 0 miss events, 0 rows over 32,568 |
| DMA-on maximum / physical headroom | 31,121 / 4,447 | **31,121 / 4,447** | `docs/runtime-wall-trace.json` |
| DLI per host frame / sequence violations | 2 / 0 | **2 / 0** | same |
| behavioural clause failures | 16 | **3** | [recorded-gate-failures.json](recorded-gate-failures.json) |
| `npm test` (default build): tests / pass / fail / todo | 873 / 868 / 5 / 0 | **885 / 882 / 3 / 0** | one full run; 12 new tests |
| recorded test failures | 5 | **3** | [recorded-test-failures.json](recorded-test-failures.json) |
| `--raider-sector-only` / remnant gate / `--raider-formation-only` | FAIL / FAIL / PASS | **PASS / PASS / PASS** | mode-gated reports |
| debris visibility gate | FAIL, 1 blank (death-frame blink) | **FAIL, the same 1 blank**, summaries identical | owner-accepted low-severity issue |
| `docs/menu-raster-trace.json` | 2026-09-20, XEX + old ATR | **4 ATR sessions, 40 checkpoints, star-aware** | `--menu-raster-only` |
| ATR / boot SHA-256 | `af2e47b6…` / `06d2f256…` | **identical** | `dist/` |

**The recorded clause failures, all class (a), stale scenario:**
`capital-contact-allied-medium` (sector at 774, no mode-1 contact captured, the
passive player loses two lives first), `capital-contact-hostile-medium` (the
sector never opens with the passive player at x 84),
`lower-playfield-hostile-contact-atr-hard` (HARD hostile shells stop at Y 180,
under the policy's 191; on MEDIUM they stop at 156).

**The recorded test failures:** `github-showcase` (D, XEX-era captures,
`chore/showcase-recapture`), `preview` (C, a tool defect,
`chore/preview-29-rows`), `runtime-wall-trace` "ten heaviest frames…" (D, the
cycle model is a build script, `chore/cycle-model-pairshot`).

**The review's findings, checked.** Every observer finding was right. Three
scenario findings were incomplete: extending `--raider-sector-only` exposed the
three-Raider clause (Q2), the contact sessions need a redesign rather than a
budget (Q3), and the remnant floor was unreachable by length alone (Q1).

**Owed by the owner.** A review of the plan and of the two recorded files.

## recorded-failures-review — the recorded test set falls from 105 to 5 — `OWNER REVIEW CANDIDATE` (2026-10-01)

Review, evidence and the Phase B record:
[diagnostics/recorded-failures-review-2026-10.md](diagnostics/recorded-failures-review-2026-10.md).
Branch `fix/recorded-failures-review` from `main` `9694ca9`.

**Why.** Three recorded test failures had failed on a stale pin before their
behavioural assertions ran, which hid the SPREAD livelock for two weeks. This
task read every recorded failure: 105 tests, 3 todo tests and 16 trace clauses.

**What it found.** No recorded failure hides a second player-visible defect.
Of the 105 tests, 33 were stale pins, 41 checked behaviour that had been
deliberately changed, 30 were the test's own harness or a stale evidence file,
and 1 is a defect of a development tool. Of the 16 recorded clauses, 3 are
stale scenarios, 13 are observer or clause errors and none is a runtime
defect; the clauses and the trace harness are unchanged (follow-up list in the
review, §8).

**What changed.** Tests and one test harness only
(`scripts/weapon-pickup-runtime.mjs`, which the build does not import and
whose changed functions the wall trace never calls; static evidence in the
review, §10.5). **No source, cfg, build script, wall-trace harness, `dist/` or
`docs/media/` change; the ATR and the boot image are byte-identical to `main`**,
so every gate figure of the section below stands and no hardware smoke is owed.

| | `main` `9694ca9` | this branch | source |
| --- | ---: | ---: | --- |
| `npm test` (default build): tests / pass / fail / todo | 891 / 783 / 105 / 3 | **873 / 868 / 5 / 0** | one full run on each |
| recorded test failures | 105 | **5** | [recorded-test-failures.json](recorded-test-failures.json) |
| tests retired (owner-approved, each with its reason) | | 18 (16 recorded failures, 2 todo) | review §10.6 |
| new failing names | | **0** | reconciliation by name, review §10.2 |
| recorded clause failures | 16 | **16**, unchanged | [recorded-gate-failures.json](recorded-gate-failures.json) |
| ATR SHA-256 | `af2e47b6…` | **`af2e47b6…`**, identical | `dist/` |
| boot SHA-256 | `06d2f256…` | **`06d2f256…`**, identical | `dist/` |

**The recorded test failures, by class** (the file carries each one's first
failing assertion and the task that would clear it). *Superseded by
trace-clause-repairs above: the two `menu-raster` rows have left the set, which
is now 3.*

| Class | Test | Reason |
| --- | --- | --- |
| D | `github-showcase` "showcase manifest binds every image to the current packed release" | the showcase gameplay frames are XEX-era captures |
| D | `menu-raster` "native menu raster is exact for the ATR and four cold RAM fills" | `docs/menu-raster-trace.json` dates from 2026-09-20 and still describes XEX sessions and an older ATR |
| D | `menu-raster` "menu evidence preserves the audited boot streams and independent charsets" | the same stale file |
| D | `runtime-wall-trace` "ten heaviest frames retain exact clock positions, VBI IDs and state" | the JS cycle model in `scripts/runtime-cycles.mjs` still models the retired 10 + 9 shot pool |
| C | `preview` "preview consumes the canonical charset, screen, PMG, and palette source" | `scripts/preview.mjs` draws 24 of the 29 playfield rows; a tool defect, not in the ATR |

**The recorded set is one file now.** It replaces the list that had to be
combined from Appendix A of `plans/hull-set-v1.md`, its renames and the
removals noted in this file. A full default-build `npm test` must fail exactly
the tests in it.

**Transport limits now have a test on the built image.**
`tests/layout-d1.test.mjs` "transport limits in force…" holds the STOP rule
(107 boot sectors, initial block ≤ 13,652 B) and, new, the capacity of every
extension record (`sectors × 128 − 21` B). The frozen Layout D.2 budget it
replaces and the frontend H3.1 code budget are retired (owner decision B15).

**Owner decisions of 2026-10-01** (review §10.1): the current gun layouts are
accepted and the shared-row limit is today's 5 / 8 / 9 (B12); **the debris
death-frame blink is owner-accepted as a known low-severity issue, with no
task for now**; the preview clipping becomes the follow-up
`chore/preview-29-rows`.

**One visible side effect, outside the game.** `npm run preview` uses the fixed
harness: the Rapid Fire preview, which threw, runs again, and the Spread
preview shows the full three-shot fan. The four diagnostic CLIs that use the
harness start from the same fixed image if re-run; their committed outputs
were not regenerated.

**Follow-ups proposed** (`chore/menu-raster-regeneration` and the clause-side
fixes of review §8 were done by trace-clause-repairs, above): `chore/preview-29-rows`,
`chore/menu-raster-regeneration` (until it runs, no committed evidence shows
the menu raster of an ATR built after 2026-09-20), `chore/showcase-recapture`,
`chore/cycle-model-pairshot`, and the clause-side fixes of review §8.

**Owed by the owner.** A read of the review and of
`docs/recorded-test-failures.json`. No smoke: the game bytes did not change.

## boot-loading-blank-screen — no garbage before the splash — `OWNER-SMOKE CANDIDATE` (2026-10-01)

Plan and measurements: [plans/boot-loading-blank-screen.md](plans/boot-loading-blank-screen.md).
Branch `fix/boot-loading-blank-screen` from `main` `55cc361`.

**The defect (pre-existing).** With BASIC enabled at the OS cold start — every
default 65XE boot, and every RESET — the player saw 65 frames (1.3 s) of
changing characters and a coloured line before the splash. Stage 2 loads
records 162/171/204 into `$9B40-$9FCE` while the OS VBI still displays its
screen-editor list at `$9C20`. `-nobasic` was clean because its OS screen is at
`$BC20`. **RESET is an OS cold start, not a warm start through `DOSVEC`**:
`COLDST` stays `$FF` because the boot never returns to the OS (owner decision A),
so RESET re-boots the disk to the splash, loader and menu, and with OPTION up
the OS maps BASIC — the same garbage. Not changed here; recorded because the
boot smoke used to call the warm start "checked through `DOSVEC`".

**The fix.** `boot_stage2_atr_entry`, after `copy_boot_splash_blob`:
`stx SDMCTL` (X = 0), `lda COLOR2`, `sta COLOR4` — ANTIC DMA off and the whole
screen in the OS blue from the next vertical blank, before the first SIO read.
Every path now goes black → OS blue screen (while the OS loads the initial
block) → plain blue → splash. 9 B of `BOOT_STAGE2`, no frame code.

**Gates — the DEFAULT build.** ATR
`af2e47b62c315ddf9ed05cab44842d8921bcb8c561b9cc2dcf103f1b1e8b31b7`, boot
`06d2f25665a17c0858c92245f257d6d339858149a5ed4679919d120d6eb4d80a`.

| | `main` `55cc361` | this branch | source |
| --- | ---: | ---: | --- |
| frames before the splash showing characters (BASIC / `-nobasic` / RESET) | 65 / 0 / 65 | **0 / 0 / 0** | boot smoke `blank_windows` |
| worst line-238 fence margin | 785 (`director-complete-2` f5815) | **785**, same row and frame | PAL audit, 48 + 8 mode-gated replays |
| DMA-on maximum / physical headroom | 31,121 / 4,447 | **31,121 / 4,447** | `docs/runtime-wall-trace.json` |
| distinct miss events / rows over 32,568 | 0 / 0 | **0 / 0** | PAL audit |
| DLI per host frame / sequence violations | 2 / 0 | **2 / 0** | `docs/runtime-wall-trace.json` |
| behavioural clause failures | 16 | **16**, the same by session and message | `docs/recorded-gate-failures.json` |
| boot smoke / ATR start / loader / menu (delta) | 4/4 / 284 / 341 / 598 (+2) | **4 cold + 1 RESET / 232 / 289 / 546 (−50)** | default trace run; `main` re-measured with the new harness |
| the same, BASIC enabled | 256 / 313 / 570 | **223 / 280 / 537** | same |
| boot / extension / total sectors | 107 / 101 / 208 | **107 / 101 / 208** | `build/manifest.json` |
| initial block content / ceiling (STOP line 13,652) | 13,612 / 13,684 | **13,621** / 13,684 | same |
| `BOOT_STAGE2` | 1,323 B, `$21C1-$26EB` | **1,332 B, `$21C1-$26F4`** | `build/void-strike-65.map` |
| packed starfield → pickup cold staging margin | 152 B | **143 B** | `build/manifest.json` |
| `ENTITY_CODE` free tail / `HYBRID_C_ARENA` free | 26 / 114 B | **26 / 114 B** | same |
| `$AE00` window used / free | 1,991 / 1,593 | **1,991 / 1,593** | same |
| `DIRECTOR_RAM` used / capacity | 602 / 645 | **602 / 645** | `build/encounter-director.map` |
| `npm test` (default build): tests / pass / fail / todo | 887 / 779 / 105 / 3 | **891 / 783 / 105 / 3**, the same 105 by name | `main` from boot-xex-reclaim; re-run this session in a detached worktree: 106 failures, the extra one (`--artifacts refuses anything that is not build/level-N-sM`) an artefact of the worktree's own path `../dark-fighter-baseline` |

**Why the boot is 33-52 frames faster (MEASURED).** The OS screen's ANTIC DMA
no longer steals cycles from the stage-2 CRC and decode. The ATR menu delta
against `docs/boot-deadline-baseline.json` (596) is now −50; the baseline is
not re-recorded (it gates growth; re-basing it is an owner call). Boot-time
only: gameplay rows are the same rows at the same gameplay frames, 52 host
frames earlier. The CRC per-bit loop moves +9 B and stays in page `$25`
(2 B to spare), now held by two link-time `.assert`s.

**Mode-gated gates**, unchanged from `main`'s recorded state:
`--raider-formation-only` passes; `--raider-sector-only` fails with "did not
return to post-sector OPEN"; the remnant gate still reports 63 kills and 62
explosions; the debris visibility gate keeps its one known blank (1 of 990
capital frames), the life at host frames 4451-4487.

**Tests.** New: `tests/boot-loading-blank-screen.test.mjs` (4; three RED on
`main`, the fourth the CRC guard). The boot smoke checks every frame from
power-on (and from the frame after RESET) to the splash in every session, and
has a RESET session (`atr-a5-reset`, reported as `boot_smoke.reset_sessions`);
`--prepare` patches Atari800's `atari.c` so the observer can raise the
warm-start key. Re-pointed: `tests/boot-xex-reclaim.test.mjs` — the call-order
pattern includes the three blanking instructions, and the `BOOT_STAGE2` /
initial-block ceilings carry the 9 B; the reclaimed 14 B are still asserted.

**Owed by the owner.** A smoke of the default ATR (`npm run play:atr`,
SHA-256 `af2e47b6…`) and a BASIC-enabled cold boot
(`atari800 -xe -pal -basic <absolute .atr path>`): no characters before the
splash, BASIC on and off; F5 during play: no garbage before the splash comes
back; the splash with its cassette sound, the loader, the menu and the start of
level 1 unchanged. On SIO2SD: boot once normally and once holding OPTION. The
screen during loading is now plain blue edge to edge (the border too) instead of
the OS's blue box; if black is preferred, it is the same change minus 6 B.

## boot-xex-reclaim — the retired XEX entry leaves the initial block — `OWNER-SMOKE CANDIDATE` (2026-10-01)

Plan and measurements: [plans/boot-xex-reclaim.md](plans/boot-xex-reclaim.md).
Branch `feat/boot-xex-reclaim` from `main` `97344ad`. It closes the follow-up in
[plans/atr-only-build.md](plans/atr-only-build.md) §11 and supersedes that
plan's owner decision 5 ("the ATR stays byte-identical"); nothing else of it is
reopened.

**What changed.** `boot_stage2_xex_entry` (14 B, `$2338-$2345`, `BOOT_STAGE2`)
and its export are removed. Nothing had called it since the XEX was retired.
`boot_stage2_atr_entry` is the only stage-2 entry. The audit found no other dead
XEX code: the `$02` chunk-complete token, `disable_basic_rom`,
`copy_boot_splash_blob` and the sector reader's resident skip are all live on the
ATR, and no `RUNAD`/`INITAD` handling was left. `BOOT_STAGE2` rides raw in the
initial block, so the block returns exactly 14 B. **Every runtime image is
byte-identical to `main`**, and the ATR differs only in boot sectors 1-107. In the
fixed `$01A3` prefix (same size, same instructions) six operand bytes follow
the moved region by −14: `start`'s `jmp boot_stage2_error` and the five
`boot_stage_streams` source addresses.

**Gates — the DEFAULT build.** ATR
`1c3ad1b37149cb1c51b19bb356698ff663df17747eac0762feae7be6ea9b3314`, boot
`549387abf385562cf3a7ca7cbfef8d5885709add9a5e6bb20cee006034ac366e`.

| | `main` `97344ad` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 785 (`director-complete-2` f5815) | **785**, same row and frame | PAL audit, 56 replays |
| DMA-on maximum / physical headroom | 31,121 / 4,447 | **31,121 / 4,447** | `docs/runtime-wall-trace.json` |
| distinct miss events / rows over 32,568 | 0 / 0 | **0 / 0** | PAL audit |
| DLI per host frame / sequence violations | 2 / 0 | **2 / 0** | `docs/runtime-wall-trace.json` |
| behavioural clause failures | 16 | **16**, the same by session and message | `docs/recorded-gate-failures.json` |
| boot smoke / ATR start / loader / menu (delta) | 4/4 / 288 / 345 / 602 (+6) | **4/4 / 284 / 341 / 598 (+2)** | default trace run; `main` re-measured in a detached worktree |
| the same, BASIC enabled | 259 / 316 / 573 | **256 / 313 / 570** | same |
| boot / extension / total sectors | 107 / 101 / 208 | **107 / 101 / 208** | `build/manifest.json` |
| initial block content / ceiling (STOP line 13,652) | 13,626 / 13,684 | **13,612** / 13,684 | same |
| `BOOT_STAGE2` | 1,337 B, `$21C1-$26F9` | **1,323 B, `$21C1-$26EB`** | `build/void-strike-65.map` |
| packed starfield → pickup cold staging margin | 138 B | **152 B** | `build/manifest.json` |
| `ENTITY_CODE` free tail / `HYBRID_C_ARENA` free | 26 / 114 B | **26 / 114 B** | same |
| `$AE00` window used / free | 1,991 / 1,593 | **1,991 / 1,593** | same |
| `DIRECTOR_RAM` used / capacity | 602 / 645 | **602 / 645** | `build/encounter-director.map` |
| `npm test` (default build): tests / pass / fail / todo | 883 / 775 / 105 / 3 | **887 / 779 / 105 / 3**, the same 105 by name | full run on each |

**Why the ATR boots 3-4 frames sooner (MEASURED cause, cycle count ESTIMATE).**
`boot_stage2_crc16` also moved 14 B. On `main` its per-bit `bne` at `$2600`
crossed into page `$25`, costing one cycle on each of the 7 taken branches per
byte. Now it sits at `$25F2` and stays in page `$25`. The once-per-byte length
`bne` (`$25FD` → `$2602`) crosses instead. Over the 12,928 B of CRC'd chunks
that is about −77,000 cycles, all before `start`. Every gameplay
figure in the trace is the same frame four host frames earlier (537 leaves move
by exactly −4 frames / −142,272 cycles; nothing else changed). Boot-time only:
nothing in a gameplay frame moved.

**Mode-gated gates**, unchanged from `main`'s recorded state:
`--raider-formation-only` passes; `--raider-sector-only` fails with "did not
return to post-sector OPEN"; the remnant gate still reports 63 kills and 62
explosions; the debris visibility gate still has the one known blank in
`debris-gate-capital-muzzle-ring-2-sweep-fire4` (1 of 990 capital frames, the
life at host frames 4503-4539, four frames earlier than `main`'s 4519 like
everything else).

**Tests.** New: `tests/boot-xex-reclaim.test.mjs` (4; three RED on `main`, the
fourth a prefix guard). Re-pointed: `tests/broadside-fire.test.mjs` "packed
resident broadside image round-trips …" used `boot_stage2_xex_entry` only as
the END delimiter of `boot_stage2_atr_entry`; it now ends at
`copy_boot_splash_blob`, with the pattern unchanged, and it passes. The header
comment of `tests/atr-only-build.test.mjs` no longer cites owner decision 5.

**Owed by the owner.** A hardware smoke of the default ATR (`npm run play:atr`,
SHA-256 `1c3ad1b3…`). Cold boot without OPTION, BASIC on and off; the splash
with its cassette sound; the loader; the menu; the start of level 1; RESET warm
start back into the game. The boot smoke has no RESET session; it checks the
warm-start entry only as `DOSVEC = start`.

## Spread volley — all-or-nothing — `OWNER-SMOKE CANDIDATE` (2026-10-01)

Plan and measurements: [plans/spread-volley-fix.md](plans/spread-volley-fix.md).
Diagnosis: [diagnostics/spread-debug-route-2026-09-30.md](diagnostics/spread-debug-route-2026-09-30.md).
Branch `fix/spread-volley-livelock` from `main` `1c3da14`.

**The defect.** The Spread volley placed its left and right shots first and kept
them, and only the centre decided whether the fire event counted. A volley that
began with fewer than three of the five active slots free, while fire was held,
filled every freed slot with a lone side shot. The centre never fitted, the
burst never advanced and the shot sound never started, until Spread expired.
In the default evidence it hit four replays, all of them Spread taken during or
right after a Rapid burst.

**Owner decision (2026-09-30): the volley is all-or-nothing.** It is admitted
only with three free slots; then left, centre and right are placed in one frame,
the burst advances and the sound starts. Otherwise nothing is placed and the one
pending fire event is retried next frame. The follow-up, offsets, drift,
duration and sound are unchanged. Also corrected in `docs/game-design.md`: the
capsule counter counts every Heavy (Raider or Bomber) and every debris
destroyed by a player shot, one shared counter, capsule on the third (code
unchanged).

**Gates — the DEFAULT build.** ATR
`3bab2e15a2200d22e00f7581ef02bceedd361035e1941f048edb8c0fbf6ae869`, boot
`3cf380ec16098e8c6673a80e0f99893aa7667a3d3da9f5a375cba77a06890327`.

| | `main` `1c3da14` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 788 | **785** (same row, `director-complete-2` f5815) | PAL audit, 56 replays |
| DMA-on maximum / physical headroom | 31,626 / 3,942 | **31,121 / 4,447** | `docs/runtime-wall-trace.json` |
| distinct miss events / rows over 32,568 | 0 / 0 | **0 / 0** | PAL audit |
| DLI per host frame / sequence violations | 2 / 0 | **2 / 0** | `docs/runtime-wall-trace.json` |
| behavioural clause failures | 16 | **16**, the same by session and message | `docs/recorded-gate-failures.json` |
| boot smoke / ATR loader / ATR menu (delta) | 4/4 / 345 / 602 (+6) | **4/4 / 345 / 602 (+6)** | default trace run |
| boot / extension / total sectors | 107 / 101 / 208 | **107 / 101 / 208** | `build/manifest.json` |
| initial block content (owner cap) | 13,626 | **13,626** (13,626) | same |
| extension record 2 (pickup + `HYBRID_C_SECTOR`) | 1,120 B, 9 sectors | **1,128 B, 9 sectors** | same |
| `PICKUP_CODE` used / free tail before `$8B67` | 934 / 75 | **944 / 65** | `build/void-strike-65.map` |
| `CODE` / `RODATA` start | 4,478 / `$317E` | **4,478 / `$317E`** | same |
| `$AE00` window used / free | 1,991 / 1,593 | **1,991 / 1,593** | `build/manifest.json` |
| `DIRECTOR_RAM` used / capacity | 602 / 645 | **602 / 645** | `build/encounter-director.map` |
| `npm test` (default build): tests / pass / fail / todo | 880 / 768 / 109 / 3, then 108 recorded after step 4's one re-point | **883 / 774 / 106 / 3**, then **105** after one owner-approved re-pin | the recorded set below |

**Where the bytes went.** `MAIN` is full and its LZ image is the capped initial
block, so the two side allocations moved to the end of `PICKUP_CODE`
(`player_fighter_spread_volley_sides`, 10 B). The free-slot count lives in a
reordered, size-neutral fire path in `CODE`; 3 B of never-executed pad keep
`play_player_fighter_projectile_sound` at `$2D65`. The Director link,
`BROADSIDE`, `ENTITY_CODE` and the sector reader are byte-identical to `main`.

**Cycles** (native, all 32 occupancy patterns): an admitted volley costs
**+46 … +70**, a blocked one **−208 … −298**, the follow-up −4. The
controller's worst volley-due frame goes 516 → 562. The DMA-on maximum falls
because `main`'s five heaviest frames were all inside the stuck Spread window
of `director-complete-0` (f8619-f8654).

**The four replay windows** (plan §8.5): shot-sound frames per Spread
activation go 6 → **154**, 7 → **79**, 11 → **113** and 3 → **153**. The left /
centre / right counts go from 59/0/2, 51/0/5, 71/1/2 and 113/0/29 to
13/25/13, 6/12/6, 9/19/9 and 13/25/13.

**Mode-gated gates.** `--raider-sector-only` ("did not return to post-sector
OPEN") and the remnant gate (63 kills, 62 explosions) fail identically on `main`.
**The debris visibility gate fails on this branch and passes on `main`**:
`debris-gate-capital-muzzle-ring-2-sweep-fire4` has 1 blank of 990 capital
frames, at host frame 4519. That replay diverges from `main` at game frame
2660, once the Spread volleys fire, and host frame 4518 is the player's final
death. This is the known debris death-frame blink (below), reached by a
different replay. **Owner decision (2026-10-01): pre-existing; the clause is
unchanged.**

**Tests.** New: `tests/spread-volley-admission.test.mjs` (3; the crowded-pool and
no-catch-up tests are RED on `main`). Three recorded failures re-pinned to the
build and now pass, leaving the recorded set:
* "one Spread emission is an unambiguous three-projectile fan";
* "Spread respects the six-projectile active budget and admits centre before an
  atomic side pair", **renamed** "Spread respects the five-projectile active
  budget and admits its volley whole or not at all";
* "the configured 28-frame Spread cooldown avoids catch-up at the active limit".

They had failed at their first assertion on stale pins and stale harness
scenarios, which hid this defect. The full run had one new name,
`light-interceptor.test.mjs` "placement contract: …" (the `PICKUP_CODE` tail pin
75 → 65). It was re-recorded with the owner's approval and passes. **The
recorded test failure set is now 105**: the 108 less those three.
(Superseded 2026-10-01: the recorded set is
[recorded-test-failures.json](recorded-test-failures.json), 5 tests.)

**Owed by the owner.** A hardware smoke of the default ATR (`npm run play:atr`,
SHA-256 `3bab2e15…`). Collect Rapid, then Spread while holding fire. Every
volley should be a full left/centre/right fan with the shot sound. Spread from
an empty screen should behave as before, with its single centre follow-up.
After a crowded moment there should be no burst of catch-up fire.

## Roadmap 4.6 step 4 — the capital hull length is level data — **OWNER-ACCEPTED** (released as `v0.2.0`; built 2026-09-30)

Plan: [plans/director-4.6.md](plans/director-4.6.md) §8 step 4, §8.2, owner
decision §11 item 18 (2026-09-30). Branch `feat/director-step-4-hull-length`
from `main` `a930ba0`.

**What changed.** Each level's capital hull length is in its HullGeometry page
(`$AC00`), and the capital code reads the page. The two resolvers take the
module sequences from `$AC08`/`$AC44`, and the phase machine takes the phase
starts from `$AC02`. The 120 resident `BROADSIDE` sequence bytes are a zero pin.
**Level 1 keeps 480 rows. Level 2 flies 352.** One length serves all three
difficulties.
* **Right-aligned** (owner, placement A): a short hull occupies rows
  `480 − L … 479`, and capital entry starts the row clock at `480 − L`. The prow
  taper, the prow collision and the DRAIN mapping stay on the rows they always
  used, so none of them changed.
* **Turrets keep today's density per row** (owner): EASY / MEDIUM / HARD
  **7 / 10 / 14** on level 2's 352 rows, against 10 / 15 / 20 on 480. Density
  steps 0-2 are refused by the compiler until defined.
* **Visible difference found while building A:** the enemy hull trails the
  allied one by 8 rows. No hull module is blank, so on a short hull those 8 rows
  draw the engine module: level 2's enemy engine block is 8 rows longer, and
  its tail lines up with the allied tail. This is a smoke point.

**The wall-trace harness takes a debug-route build** (phase 0):
`--artifacts=build/level-N-sM` runs one focused replay. Its inputs and outputs
stay inside that directory, and it cannot write `docs/`. Its figures are
diagnostic only. Level 2's figures before and after are in
[diagnostics/level-2-timing-2026-09-30.md](diagnostics/level-2-timing-2026-09-30.md):
worst fence margin **1,607 → 1,607**, DMA-on maximum **31,132 → 31,205**, 0 miss
events, capital traversal **1,355 / 1,228 / 1,085 → 1,035 / 921 / 829** frames.

**Gates — the DEFAULT build** (level 1 only). ATR
`43e0495eaac757084da26eb07a17c7a5b5b7d1dac9dedbcd3acd0da41c07a063`, boot
`be71fcae97133e63b509ff3888ed5c2dd2b0ef84f340c57903ea1a9f65c6de09`.

| | `main` `a930ba0` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 788 | **788** (same replay and frame, `director-complete-2` f5815) | PAL audit, 56 replays |
| DMA-on maximum / physical headroom | 31,626 / 3,942 | **31,626 / 3,942** | `docs/runtime-wall-trace.json` |
| distinct miss events / rows over 32,568 | 0 / 0 | **0 / 0** | PAL audit |
| behavioural clause failures | 16 | **16**, the same by session and message; 0 new, 0 gone | `docs/recorded-gate-failures.json` |
| boot smoke | 4 / 4 | **4 / 4** | default trace run |
| ATR menu frame / delta | 601 / +5 | **602 / +6** (inside the ≤ +7 rule) | same |
| boot / extension / total sectors | 107 / 101 / 208 | **107 / 101 / 208** | `build/manifest.json` |
| initial block content / ceiling | 13,626 / 13,684 | **13,626** / 13,684 (owner cap 13,626) | same |
| extension record 1 (`BROADSIDE`), packed | 5,583 | **5,502** (−81; 44 sectors) | same |
| `HYBRID_C_SECTOR` | 187 / 248 | **215 / 248** (extension record 2, 9 sectors) | `build/encounter-director.map` |
| `$AE00` window used / free | 1,991 / 1,593 | **1,991 / 1,593** | `build/manifest.json` |
| `DIRECTOR_RAM` used / capacity | 602 / 645 | **602 / 645** | `build/encounter-director.map` |
| capital phase machine, worst case | 104 cycles | **104 cycles** (mean 74 → 80) | native harness, rows 0-519 |
| `npm test` (default build) | 868 / 757 / 108 / 3 | **880 / 768 / 109 / 3**, then **108** after one re-point | the recorded 108: 0 new, 0 disappeared |

**The initial block did not shrink, and could not.** The plan expected the
sequences' 120 B to come out of the initial block. `BROADSIDE` ships in extension
record 1, so the refund lands there: −81 packed B, no sector. The owner accepted
this with a condition: step 4 must not grow the initial block. It does not.
Everything step 4 adds is in extension records.

**The ATR menu frame moved by one** (601 → 602). No sector count changed.
**Cause, MEASURED 2026-09-30** (boot smoke on `main` `a930ba0` in a detached
worktree and on this branch with the same emulator, plus native cycle counts of
the boot sequence in each tree):
* `start` is frame 288 on both, and loader → menu is 257 frames on both. Only
  `show_loader` moves, 344 → 345. The BASIC-enabled sessions (loader 316, menu
  573) do not move.
* `start` → `show_loader` runs with NMI and DMA off, and it is **+2,791 cycles**
  (1,866,322 → 1,869,113). `stage_boot_streams` is +1,265 and
  `unpack_weapon_pickup_phase_runtime` is +1,526. Every other routine is
  cycle-identical, including `unpack_resident_runtime`, the BROADSIDE record
  that got 81 packed B smaller.
* The one staged stream that grew is the pickup/collision record (extension
  record 2, `$8C80` → `$4801`), 1,097 → 1,120 B. Its second LZ stream is
  `HYBRID_C_SECTOR`, 187 → 215 B. `main` reached `show_loader` fewer than 2,791
  cycles before a frame boundary, and this branch crosses it.
* **Candidate fix, NOT implemented, awaiting the owner:** place
  `sector_c_update_capital_phase` (98 B) in `HYBRID_C_ARENA` with a `code-name`
  pragma, where plan §2.4 first put it. The arena record lands in place before
  `start`. A throwaway build measured menu **601**, loader 344,
  start → loader 1,858,168 cycles, arena record 6 sectors (730 packed), all
  sector counts unchanged, initial block 13,626 B.
* **Its costs:** the arena falls from 114 B free to **16 B**, which is the room
  later Heavy C would use, and the evidence would need regenerating again.
* **Owner decision 19 (2026-09-30): not taken.** The menu frame stays 602
  (+6), and the arena move is kept in reserve for when the delta reaches +7
  ([plans/director-4.6.md](plans/director-4.6.md) §11 item 19).

**`HYBRID_C_SECTOR`, +28 B.** It lives in the Director link at `$8602-$86D8`
and travels as the second LZ stream of extension record 2 (start sector 152,
9 sectors), outside the 107-sector initial block. The initial block's 13,626 B
are unchanged in size. Of its 15 changed byte values, the ones identified are
`pickup_packed_size` (1,097 → 1,120) and record 2's entry and CRC in
`boot_chunk_manifest`. The +28 B splits into two parts:
* `sector_c_update_first_capital`, 47 → 55 B (**+8**): the row-clock store,
  under the ~15 B estimated for it.
* `sector_c_update_capital_phase`, 78 → 98 B (**+20**): the phase-start read.
  Plan §2.4 costs this separately at +25-40 B, and it was not part of the ~15 B.

So the "13 B over" is the phase machine, which that estimate never covered.

**The 108 test failures, by name.** The full default-build run's 109 names,
minus the re-pointed flagship test, equal the recorded set exactly: 0 extra and
0 missing. The recorded set is Appendix A of
[plans/hull-set-v1.md](plans/hull-set-v1.md) with its 11 ATR-only renames
applied, less "showcase and asset sheets regenerate without ignored capture
files", which disappeared at `c04156a`. The four test files that commits after
the full run could affect (`flagship-sector`, `github-showcase`,
`source-contracts`, `branding`) were re-run at HEAD and fail with the same four
recorded names, and nothing else. (Superseded 2026-10-01: the recorded set is
[recorded-test-failures.json](recorded-test-failures.json); Appendix A is a
pointer to it.)

**Tests.** New: T7, `tests/hull-length.test.mjs` (7, RED 7/7 on `main`), and
`tests/wall-trace-debug-route.test.mjs` (5, RED on `main`). Five were
re-pointed, each because step 4 did what it pinned the absence of:
* the `HYBRID_C_SECTOR` byte pin (187 → 215);
* step 2's "the geometry page still waits";
* T12's level 2 hull rows (480 → 352);
* the ATR's seeded layout bytes, now read from level 1's run;
* the flagship test's sequence read, now from the geometry page.

The last was the one new name in the full run's 109. It passed after the
re-point, and the suite was not re-run in full.

**Owed by the owner.** A hardware smoke of level 1 (`npm run play:atr`, which
should be unchanged) and of level 2 through the debug route (the 352-row hull,
its turrets and the enemy's 8-row engine lead-in). The checklist is in the
session report.

## ATR-only build — the XEX is removed as a product — `OWNER-SMOKE CANDIDATE` (2026-09-30)

Plan and measurements: [plans/atr-only-build.md](plans/atr-only-build.md). Branch
`feat/atr-only-build` from `main` `e39f2ec`. **Owner decision (2026-09-30): the
XEX is not released; only the ATR ships.** It closes
[plans/director-4.6.md](plans/director-4.6.md) §11 item 7.

**What changed.** The build, every review variant (including the `--level=N`
debug route behind `level:play`) and `dist/` publish the ATR, the boot image and
the manifest, and nothing else. `play:xex`, the XEX format helpers, the XEX
manifest fields, the XEX evidence binding and the stale
`dist/void-strike-65-0.1.1.zip` are gone. Every wall-trace replay boots the ATR.
Sessions with no medium switched and keep their ids; XEX halves with an ATR twin
are deleted; XEX-only sessions are renamed `-xex-` → `-atr-`. The XEX-vs-ATR
parity clauses and parity tests are deleted. `boot_stage2_xex_entry` stays in the
boot image: **14 B, `$2338-$2345`, segment `BOOT_STAGE2`, inside the initial
block**. Removing it would move the ATR, so it waits for its own reclaim task
(done 2026-10-01: boot-xex-reclaim, above).

**Gates — the DEFAULT build.** ATR
`abe3b1819ed23ec74b23b31260adf3317519dd99caa0a757f1a6c4e15b3e80b4` (92,176 B) and
boot `9e5c5d6f73704963d20be5516e15da4ee5c287b30a362a347019180afcddd349`
(26,624 B), **byte-identical to `main`**.

| | `main` `e39f2ec` | this branch | source now |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 788 (`director-complete-2`, XEX replay) | **788** (same replay, ATR) | PAL audit, 56 replays |
| DMA-on maximum / physical headroom | 31,626 / 3,942 (`director-complete-0`, XEX) | **31,626 / 3,942** (same replay, ATR) | `docs/runtime-wall-trace.json` |
| distinct miss events / rows over 32,568 | 0 / 0 over 73 replays | **0 / 0** over 56 ATR replays | PAL audit |
| DLIs per host frame / sequence violations | 2 / 0 | **2 / 0** | same |
| default replays / ordered frames | 65 / 108,180 | **48 / 94,680** | same |
| integrity booster cycles (`>= 10`) | 10 (5 XEX + 5 ATR) | **11** (5 + 6, all ATR) | same |
| behavioural clause failures | 40 | **16**: 24 removed with their XEX sessions, 1 renamed | `docs/recorded-gate-failures.json` |
| boot smoke | 8 / 8 | **4 / 4** (ATR only) | same |
| ATR menu frame / delta | 601 / +5 | **601 / +5** | same |
| boot / extension / total sectors | 107 / 101 / 208 | **107 / 101 / 208** | `build/manifest.json` |
| initial block content / ceiling | 13,626 / 13,684 | **13,626 / 13,684** | same |
| `npm test` (default build) | 865 / 754 / 108 / 3 | **868 / 757 / 108 / 3** | the 108: 0 new, 0 disappeared, 11 renamed |
| full trace set, wall-clock | 1,380 s | **1,918 s** | §"Trace wall-clock" below |

Every figure above that moved, moved because of the switch itself: sessions were
counted twice or removed. No worst figure moved. The ATR probe of `main`'s own
code (plan §6) gives the same worst fence margin and maximum on 73 of 73 replays.

**The integrity count, restored the owner's way (class (a)).** The ATR
integrity replays alone collect 5 booster cycles; the XEX twin had supplied the
other 5. `memory-integrity-atr-2-hunt-fire6` is added: fire delay 5 → 6, 6
collections, worst margin 2,409. The clause is unchanged. One node-side test had
the same shape. "more than 5000 Raider kills…" summed 2,500 XEX and 2,500 ATR
kills; the ATR now runs the matrix's own 5,000.

**Recorded clause failures, by name.** Removed with their XEX sessions:
`engine-xex-{a5,5a}-{0,1,2}-{immediate,delayed}` "first DLI did not select byte
three of the active A2 list" (12), and the same 12 sessions' "screenshot sequence
differs between XEX and ATR" (12). Renamed:
`lower-playfield-hostile-contact-xex-hard` → `lower-playfield-hostile-contact-atr-hard`,
same message, same cause.

**Tests.** 4 deleted, each a pure XEX-vs-ATR comparison or an XEX-format check.
The list with reasons is in plan §9; none of them was a recorded failure. New
and GREEN: `tests/atr-only-build.test.mjs` (4, RED 4/4 on `main`) and
`tests/atari800-trace-freshness.test.mjs` (3). The 11 recorded failures that lost
their XEX half fail under their new names with the same first error as on `main`.
The rename list is appended to Appendix A of
[plans/hull-set-v1.md](plans/hull-set-v1.md).

**Trace wall-clock.** `main`: 1,380 s (default pass 1,098 s, mode-gated passes
278 s). This branch: **1,918 s**. The default pass took 913 s (48 replays instead
of 65); the mode-gated passes were `--raider-formation-only` 12,
`--raider-sector-only` 19, `--debris-gate-only` **888** and
`--raider-remnant-only` 82. The debris gate took 888 s against 179 s on `main`
for the same three replays, with identical timing figures. The cause was not
investigated; this is a measured wall-clock figure, not a claim that the ATR is
slower.

**Found on the way, pre-existing, not caused here.**
- The in-folder trace emulator was stale (built 22 Sep, header changed
  28/29 Sep). `main`'s own trace aborted with it; rebuilt with `--prepare`,
  `main` reproduces its evidence exactly. The trace now refuses a stale
  emulator (`scripts/atari800-trace-freshness.mjs`).
- `--menu-raster-only` throws "… 0:3 differs from the generated frontend asset" on
  its first session, `xex-00` on `main` and `atr-00` here, so
  `docs/menu-raster-trace.json` cannot be regenerated. It stays as committed,
  and its test stays a recorded failure.
- `npm run verify` refuses with "Runtime wall trace failed its current gate" on
  `main` and here, because `gate.passed` is false while recorded failures exist.

**Owed by the owner.** A smoke of the ATR (`npm run play:atr`), to confirm
nothing player-visible moved. The bytes say it cannot have.

## Roadmap 4.6 step 3 — level 2 — **OWNER-ACCEPTED** (released as `v0.2.0`; built 2026-09-30)

Plan: [plans/director-4.6.md](plans/director-4.6.md) §8 step 3, §8.1, owner
decisions §11 items 15-17 (2026-09-30). Branch `feat/director-step-3-level-2`
from `main` `138689e`.

**What changed.** `assets/levels/level-02.json`, as the owner approved it on
the draft `bb3feeb`. It has six sectors against level 1's four: swarm, elite
(Bombers only), capital, swarm, elite, elite. It has 19 waves, seven of them
Light waves where level 1 has none. It opens on three live Lights and no Heavy.
The capital is on authored row **1,120** (level 1: 272), so it arrives at frame
2,800 / 2,489 / 2,240 on EASY / MEDIUM / HARD. Sector 4 is three Interceptor
waves of 8 at spacing 20; the 16-frame floor is left for later levels. Debris
is 1 in every sector. Region R1: enemy hull style R1, allied steel `$88`.
**Level 2 is not in the default build**: it is reached with the debug route
only, which step 3 made work for any level but 1 (`scripts/build.mjs` read the
level image back with a hard-coded id 1 and threw). The route has plan §7's npm
script now: `npm run level:play -- --level=2[:sector=M]`.

**Gates — the DEFAULT build is byte-identical to `main`.** XEX `bb5ec363…`
(29,332 B), ATR `abe3b181…`, boot image `9e5c5d6f…` and the manifest
`7bce3627…` equal `main` `138689e`. So `docs/runtime-wall-trace.json` still
binds, it was **not** regenerated (it would change only its path strings), and
every figure below is unmoved:

| | `main` `138689e` | this branch | source |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 788 | **788** | STATUS (pickup boost colour); artifacts identical |
| DMA-on maximum / physical headroom | 31,626 / 3,942 | **31,626 / 3,942** | `docs/runtime-wall-trace.json` `gate`, unchanged |
| behavioural clause failures | 40 | **40** | `docs/recorded-gate-failures.json`, unchanged |
| boot smoke | 8 / 8 | **8 / 8** | `--boot-smoke-only`, this branch |
| ATR / XEX menu frame | 601 (+5) / 392 (+0) | **601 (+5) / 392 (+0)** | same run |
| boot / extension / total sectors | 107 / 101 / 208 | **107 / 101 / 208** | `build/manifest.json` |
| initial block content / ceiling | 13,626 / 13,684 | **13,626 / 13,684** | same |
| `$AE00` window used / free | 1,991 / 1,593 | **1,991 / 1,593** | same |
| `DIRECTOR_RAM` used / capacity | 602 / 645 | **602 / 645** | same |
| `npm test` (default build) | 860 / 749 / 108 / 3 | **865 / 754 / 108 / 3** | the 108 recorded names: **0 new, 0 disappeared** |

The +5 tests are all new and all pass: T12 in `tests/level-compiler.test.mjs`
and four in `tests/level-two.test.mjs`. No existing test was re-pointed.

**Level 2's timing** was measured at step 4, once the wall-trace harness could
take a debug-route build: worst fence margin 1,607, DMA-on maximum 31,132 on the
480-row hull. See the step 4 section above.

**The level timeline probe had two observer defects**, both invisible to level
1 because level 1 authors no Light wave. It never ran the Light wave stepper.
It also lost a member admitted into a slot the probe had just retired.
Both are fixed in `scripts/level-timeline.mjs`; level 1's probe output is
unchanged on all three difficulties. The probe also sized level 2: every sector
spends its waves inside itself on every difficulty (figures in the level file's
notes). Sector 4's last member admits on row **316 of 768** on EASY, so a
player on EASY flies about **22 s** of sector 4 with no new wave — a smoke
point, not a defect.

**Owed:** the owner's smoke of level 2 through the debug route (length is judged
there; plan §11 item 15 says sector 6 is what gets cut), and of the default
build to confirm level 1 plays unchanged.

## Pickup boost colour — the capsule is one `PLAYER3` image in gold `$1C` — `OWNER-SMOKE CANDIDATE` (2026-09-29)

Branch `feat/pickup-boost-colour` from `main` `2c4c193`. Plan
[plans/pickup-colour.md](plans/pickup-colour.md), **Option 2 variant 2a**, owner
decisions of 2026-09-28 (items 1-9) and 2026-09-29 (the colour, items 10-12) in
its §7. Measurements:
[diagnostics/pickup-boost-colour-2026-09-29.md](diagnostics/pickup-boost-colour-2026-09-29.md).

**What changed.** The booster capsule wore `$46` — the enemy accent the Light
Wingman's wing, the Interceptor's rotor pods and the enemy capital mass are drawn
in — because as the GTIA fifth player (`PRIOR $10`, missiles `M0-M3`) its only
possible colour register was `COLPF3`. It is **one `PLAYER3` image** now and
**`COLPM3` is dedicated to it in `OPEN`**, so no palette choice is needed to stop
a pickup reading as an enemy: it has its own register. `PRIOR` is `$00` for the
whole of gameplay, the ship publishes `P0` alone (its amber `P3` plume reached no
pixel — every plume bit lay under a hull bit), the shield pulse writes `COLPM0`
only, and `COLPM3` reverts to `$28` in every capital state for the broadside
missile `M3` and the player explosion.

**The colour is GOLD `$1C`** — decided by the owner on **2026-09-29** after the
hardware smoke of three review builds (gold `$1C` `abe3b181…`, cyan `$AC`
`939cd2cc…`, orange `$2C` `5a5f0c6f…`). `--pickup-colour=1C|AC|2C` stays in the
build for a later comparison; no gate consults a variant. Named to players in
`how-to-play` EN **and** PL together (owner decision V).

### Gates — the DEFAULT build

| | `main` `2c4c193` | this branch | rule |
| --- | ---: | ---: | --- |
| worst line-238 fence margin | 727 | **788** | GO >= 500 |
| DMA-on maximum | 31,670 | **31,626** | target 31,200 / hard 32,568 |
| frames over the hard gate | 0 | **0** | 0 |
| physical headroom | 3,898 | **3,942** | — |
| deadline overruns / missed frames | 0 / 0 | **0 / 0** | 0 |
| DLIs per host frame / sequence violations | 2 / 0 | **2 / 0** | the two-DLI frame is unchanged |
| replay sessions | 65 / 65 | **65 / 65** | complete |
| `determinism.ordered_frames` | 108,180 | **108,180** | — |
| behavioural clause failures | 40 | **40** | name by name against `recorded-gate-failures.json`: **0 new, 0 disappeared** |
| boot smoke | 8 / 8 at 3,300 frames | **8 / 8** | PASS |
| boot / extension / total sectors | 107 / 101 / 208 | **107 / 101 / 208** | no new boot sector |
| initial block content / ceiling | 13,634 / 13,684 | **13,626 / 13,684** | not above the baseline content |
| ATR menu frame / delta | 602 / +6 | **601 / +5** | delta not above +7 |
| XEX menu frame / delta | 392 / +0 | **392 / +0** | — |
| XEX bytes | 29,355 | **29,332** | — |

Everything that moved, moved the right way. One recorded gate failure was
**RENAMED** with the clause it names ("…from the missile plane…" → "…from its PMG
plane…") in `docs/recorded-gate-failures.json`: same session, same frames, same
cause — neither a new failure nor a disappeared one.

| Artifact | SHA-256 | bytes |
| --- | --- | ---: |
| `dist/void-strike-65.xex` | `bb5ec363e4910f7a47e4cb1071658f36098bc1f6b13a8705da5b80ad67b5cad4` | 29,332 |
| `dist/void-strike-65.atr` | `abe3b1819ed23ec74b23b31260adf3317519dd99caa0a757f1a6c4e15b3e80b4` | 92,176 |
| `dist/void-strike-65-boot.bin` | `9e5c5d6f73704963d20be5516e15da4ee5c287b30a362a347019180afcddd349` | 26,624 |

### Bytes — both segments that moved SHRANK

| | `main` `2c4c193` | this branch |
| --- | ---: | ---: |
| `ENTITY_CODE` | 3,161 B, free tail 5 B | **3,140 B**, free tail **26 B** |
| `PICKUP_CODE` | 960 B, stream fill 49 B | **934 B**, stream fill **75 B** |
| `ENTITY_CODE` staging margin | 25 B | **38 B** |
| `$AE00` window used / free | 1,991 / 1,593 | **1,991 / 1,593** |

`CODE` (`$2000-$317D`) and `RODATA` (`$317E-$3FFF`) are byte-identical in size
and no segment start moved: the `MAIN` bytes the change returns went into
`LOADER_SPLASH_CODE_SLACK` (56 → **57**) and
`white_starfield_broadside_abi_pad` (`.res 0` → **`.res 1`**), which is what keeps
`free_broadside_slot` on its fixed `$76A7` integration ABI.

### Tests — the DEFAULT build

`npm test`: **860 tests, 749 pass, 108 fail, 3 todo**, against the default-build
baseline of **852 / 741 / 108 / 3** measured on `main` `2c4c193` in this session's
detached worktree. **+8 tests, all passing** (`tests/pickup-boost-colour.test.mjs`
and the re-pointed pickup raster file), and the failures are **exactly the 108
recorded names — 0 new, 0 disappeared**.

The 108 are Appendix A of [plans/hull-set-v1.md](plans/hull-set-v1.md) minus
`showcase and asset sheets regenerate without ignored capture files`, as the
"Full-suite failure baseline" section below already records. A **candidate**
build fails **113**: the five extra are the ones the default target itself clears
by filling in the measured manifest fields `--candidate` leaves `null`
(`runtime-wall-trace` Spread Shot / debris visual polish / destructible debris,
`runtime-timing` "measured DMA-on fields …", `enemy-roster` "compile-time review
harness …"). **The default-build figure is the baseline; a `--candidate` A/B is
not.**

**Twenty test re-points**, each following the behaviour change it names: the
three of `800322b` and `9a6d70c` (the capsule's plane and bit order, the art
direction's own words, the shield pulse), the twelve of `c150ab6`, the **four
`broadside-fire` `P3` pins** (the `HPOSP3` mirrors dropped from `read_input`,
`respawn_player` and the hull-contact clamp, and `SIZEP3` returned to the
capsule's one-clock size after the explosion — the PMG oracle in that file loses
its "`P0`/`P3` must share one width and one HPOS" assertions with the half they
compared against), and the evidence key
`maximum_simultaneous_missile_blocks` → `maximum_simultaneous_plane_blocks`. One
genuine **harness defect** was found and fixed with them:
`ENEMY_PROFILE_SCORE_BCD` (`$8117`) is never published by the isolation
harnesses, so five score assertions in four files were reading a leftover
boot-staging byte that happened to normalise to the roster's score in decimal
mode. The observer now publishes the authored score
(`publishEnemyProfileScore`); every expectation holds byte-for-byte, now for the
right reason.

### The one clause this change had to re-point, and why

The post-loop **smooth-sequence** gate compared a 16x16 raster window
**byte-for-byte** frame to frame, which asserts that nothing crosses the box
rather than that the capsule is intact. That held only while the object crossing
it shared the capsule's colour: the player's shots are `GAMEPLAY_COLPF2` `$1E`
and the capsule is `COLPM3` `$1C`. MEASURED: the capsule was complete on all
sixteen captured frames (216 px, +2 scanlines a frame, fixed column) while four
of them carried shot pixels inside the silhouette, and the gate threw
`0/0`. It reads the capsule's own register now, exactly as the contact clause
does, and a **complete** silhouette must fill 16 scanlines and all 8 colour
clocks — the raster half of `pickup_plane_rows === 16 && pickup_plane_union ===
255`. It is **stricter** than what it replaces: against a fixture that blanks a
2x2 hole in one captured frame, byte-identity accepts a smaller window at 188 px
and the shipped clause rejects it. Full measurement and both fixtures in §6 of
the diagnostics file.

### What the owner still owes this branch

An owner smoke of the **default** build (`hardware-testing.md` §6-§7): the
capsule's gold against a Wingman's wing, an Interceptor's pods, a Raider and a
Bomber hull, against the player's own yellow shots and against a star; the ship
unchanged; the shield pulse; the player explosion's outer ring in open space and
in a capital sector, where `COLPM3` must go back to `$28`.

---

## Architecture

Hybrid **C/cc65 + ca65**, defined in
[hybrid-c-architecture.md](hybrid-c-architecture.md).

- C decides WHAT: Encounter Director, sector state, high-level lifecycle,
  `EnemyArchetype` (Raider, Light Wingman; Interceptor in the candidate),
  Raider and Light HP/state, Light archetype selection,
  admission/retire/recycle, formation motion, fire decisions, Director
  scheduling and RNG; progressively waves, AI, pickup policy, progression and
  boss state.
- ASM performs HOW: VBI/DLI, ANTIC/raster, PMG, Heavy, Light, debris and
  PairShot publication, character ring, backing/restore, hot collisions,
  hardware writes, audio hot paths, loader and XEX/ATR startup.

---

## Gameplay capability (accepted)

- Player Fighter movement and PairShot weapon (Normal/Rapid/Spread, Shield);
- two Heavy Raiders on P1/P2 with fire, contact damage, score and
  character-free destruction;
- one Light Wingman per Raider formation: character 2x1, centred behind Heavy
  slot 0, no side switching, published late after the playfield (no flicker),
  destructible, 5 points, retired before the capital sector; its 8-line
  vertical stepping relative to the leader is intentional and accepted;
- debris, published late with exact ownership (debris < effects < Light <
  PairShots < sparse near), visible from Y 24 in capital and post-capital
  fighter phases;
- Encounter Director Level 1, capital broadside traversal;
- fighter-sector pickup: deterministic admission (every third Raider kill by
  Player PairShot), PENDING/ACTIVE lifecycle, collection and boosters, visible
  as a fifth-player PMG mark published after the playfield, with a per-type
  capsule silhouette (Rapid slot, Spread fan, Shield crest) in `COLPF3`;
- white four-point starfield, one scanline per frame.

Deferred by the owner: smooth 1-line Light tracking (M2).

---

## CPU / RAM baseline (`2-evasive-fire3`, 920 PAL frames, XEX `96546807`)

| Measure | Value |
| --- | ---: |
| PAL max wall cycles | 29,258 |
| Target 31,200 headroom | 1,942 |
| Hard gate 32,568 headroom | 3,310 |
| Missed frames / extra VBI / DLI errors | 0 / 0 / 0 |
| Linked runtime | 17,495 B |
| Simultaneous residency | 20,986 B |
| Safe residency remaining | 1,201 B |

The three residency rows are the accepted-checkpoint CPU baseline's companions
only for the CPU columns; the byte columns above are re-measured at HEAD.

**Re-measured 2026-09-21 at `4d12d6e`** (finding F5 of
[plan-4.6-placement.md](plan-4.6-placement.md)). The rows read 17,521 / 20,131
/ 2,056 while `build/manifest.json` measured 17,495 / 20,986 / 1,201 — they had
not in fact been re-measured across roadmap 4.3 and Light multiplicity.
**Safe residency remaining has fallen by 855 B** since that table was written;
linked runtime fell 26 B because the Light ASM left `CODE`/`LIGHT_RESIDENT`/the
`STARFIELD` tail for its own window link, and simultaneous residency rose by
what the code window now holds at the same time.
(Corrected 2026-09-20: simultaneous residency and safe residency remaining read
20,128 / 2,059 here while `build/manifest.json` measured 20,131 / 2,056. The
manifest's own `runtimeCodeBudget.measurement` label was also corrected in the
same pass: it named five segments for a six-segment sum that includes
`PICKUP_CODE`.)

Reusable free capacity at HEAD (measured, `build/manifest.json` and the `.lbl`
files; the authoritative table is the current-checkpoint override section of
[memory-map.md](memory-map.md)): `HYBRID_C_EXT` tail 19 B, `HYBRID_C_SECTOR`
window **18 B**, `ENTITY_CODE` tail **1 B** (`$9D5D`), A2 kernel tail 19 B,
pickup stream fill **236 B**, BROADSIDE 6,653 B with a **3 B** free tail,
`HYBRID_C_ARENA` **114 B** free, `DIRECTOR_ABI` **11 B**, `DIRECTOR_C_LOW` 3 B,
pickup/collision record
1,170 of 1,277 B cold capacity. Packed STARFIELD is **1,780 B: 24 B under** the
1,804-B two-stream correction gate and 45 B under the 1,825-B hard staging
limit, since Light multiplicity step 1b moved the 31-byte resolver out of it
(2026-09-21; the segment was 1,811 B and 7 B over before). Use identical
replays when comparing CPU.

`ENTITY_CODE` is effectively full: 1 B. Its ca65 asserts measure against
`ENTITY_CODE_RESERVED_BYTES = $F00` (the `$9000-$9FFF` memory area), but the
first real neighbour is the `DIRECTOR_C_PRE` record at `$9D5E`, so those two
asserts guarded 675 B of phantom headroom and could not fire until 675 B of
somebody else's memory had been overwritten. The same class of phantom existed
for `DIRECTOR_C_LOW` (3 B) and `DIRECTOR_ABI` (1 B). Link-time
`__*_RAM_LAST__` guards now bound all four against their real neighbours, and
`scripts/build.mjs` refuses any negative free tail instead of publishing it in
the manifest. **Standing rule: any commit that changes a segment's size must
state the resulting free tail in its message and in the memory-map override
section.**

---

## Roadmap 4.6 step 2 — the Director reads the level image — `OWNER-ACCEPTED` (owner smoke 2026-09-29)

Plan: [plans/director-4.6.md](plans/director-4.6.md) §2.2, §4, §8 step 2.
Branch `feat/director-level-data` from `main` `28bd1e7`.

**What changed.** `LEVEL1_DATA` is gone — thirteen phase arrays, five event
arrays, 158 B of level 1 compiled into the runtime, and the machinery that
walked them. `src/c/director.c` declares the LevelDef core page as the
structure of arrays it is, one C object per column, in a bss segment the link
config places at `$AA00` with `file = ""`; no byte is emitted into any
artifact and no transport byte is spent, because the sector reader already
fills the level buffer from the level image on both media.
`scripts/level-compiler.mjs` generates both halves of the contract
(`build/level-def.h` for the reader, `build/level-def.inc` for the ABI) and
`src/hybrid/c-asm-abi.s` asserts at LINK time that all seventeen arrays landed
on the offsets the compiler writes.

The row clock drives it: a row-in-sector counter ends a SPACE sector at its
authored length (**R4**) and arms WaveDefs at their authored rows (**R2**); a
Heavy request is answered from the armed wave plus the sector's caps and
archetype mask (**R3**), clamped by the runtime's own subtype ceilings; a Light
wave is handed to the window's stepper. `min(requested, ceiling)` is computed
in one place and the Light class calls it.

**Retired.** The Heavy smoke scheduler and its counter; the Light escort
schedule, its entry-column cycle and its per-difficulty spacing table;
`--force-light-population`; `FIRST_CAPITAL_FRAME` — a CAPITAL sector raises
`CAPITAL_DUE` when the row clock enters it, and the entry still waits for
`sector_c_drain_clear`; and in ASM the provisional Interceptor request wrapper
and its phase selector, which forced a phase policy before asking and would now
force a different SECTOR's caps.

**Level 1, authored to what step 2 measured.** Sector 1 runs **272 rows**: the
capital became due at active gameplay frame 600, the MEDIUM world row there is
**270** (600 × 9/20), and 272 is the nearest 8-row module boundary — and the
row the capital actually admits on. The traversal is **542 rows** on all three
difficulties, so the sectors behind it run **2,896 rows** in all and the level
ends at row **3,710** against 3,712, the two rows the module grid cannot
express. Seed `$6D` keeps all three RNG streams. Spacing 24 is the Heavy class
floor, so the kernel's admission retry still paces the stream. Under owner
decision 8 (below) those 2,896 rows are split **856 + 2,040** rather than
1,448 + 1,448; the total, and therefore the capital row and the level-complete
row, are unchanged.

**Transport — MEASURED, and it FELL.** Owner decision 6's rule is "no new boot
sector, initial block content not above 13,652 B, ATR menu delta not above +7".

| | `28bd1e7` | delivered |
| --- | ---: | ---: |
| boot / extension / total sectors | 107 / 102 / 209 | **107 / 101 / 208** |
| initial block content / ceiling | 13,652 / 13,684 | **13,634 / 13,684** |
| free ATR sectors | 511 | **512** |
| `DIRECTOR_RAM` used / capacity | 643 / 645 | **602 / 645** (43 B tail) |
| code window used / free | 1,509 / 2,075 | **1,991 / 1,593** |

Three of those figures are **re-measured in this session and corrected** from
what the step-2 report carried: the extension is **101** sectors, not 100 (boot
107 + extension 101 = the 208 total both agree on); the ATR keeps **512** free
sectors, not 513; and `DIRECTOR_RAM` holds **602** of its 645 B — a **43-B**
tail, not 54 — measured from `build/encounter-director.map`
(`DIRECTOR_C_RODATA` `$9D75-$9D88` plus `DIRECTOR_C_CODE` `$9D89-$9FCE`) against
`cfg/encounter-director.cfg`'s `start = $9D75, size = $0285`. No runtime byte
moved for this: the build is the same build, the accounting was wrong.

The Director's cold half — sector entry, the wave arm, the ceilings, the
archetype mask and the release veneer — lives in the `$AE00` window, which is
what Q-1 made the room for; `DIRECTOR_RAM` keeps only what its predecessor's
bytes already paid for in the initial block (plan §3.3).

**The reproduction gate, MEASURED.** `scripts/level-timeline.mjs` drives the
real runtime image through a reduced main loop with one fixed kill policy;
`diagnostics/level-1-baseline-timeline-probe.json` is the pre-change timeline
and `diagnostics/level-1-baseline-timeline.json` the native replay it was
cross-checked against.

| MEDIUM | before | after |
| --- | ---: | ---: |
| capital admits | frame 605, row 272 | **frame 606, row 272** |
| level complete | frame 8,249 | **frame 8,249** |
| Heavy formations in 9,000 frames | 109 | **109** |
| first four formations | frames 1, 64, 129, 192 | **1, 64, 127, 190** |
| HARD level complete | frame 7,424 | **frame 7,424** |

**What could NOT be reproduced, and the owner should read it before smoking.**
The retired scheduler alternated Raider and Bomber on **every** admission. A
WaveDef names ONE archetype and the core page holds 20 waves, so 41 alternating
formations cannot be written as 41 waves; level 1 alternates in **blocks**
instead — four Raiders, four Bombers, six and six after the capital. The
repository always described that alternation as smoke scheduling and not a
gameplay contract, which is why the density and the cadence were reproduced and
the order was not. Two further consequences of the row clock (owner decision 3)
are visible and intended: the capital arrives **later on EASY** (frame 681 for
600) and **earlier on HARD** (545 for 601), because the row is now the same on
all three difficulties and the frame is not.

**The owner smoked that and sent it back — level 1 is re-authored in DATA**
(decided by the owner, **2026-09-28, after hardware smoke** of the candidate
below; plan [plans/director-4.6.md](plans/director-4.6.md) §11 item 8). On
hardware (`atari800 -xe -pal -nobasic`) the finding was: after the capital
Raiders appear, and the level then ends with four consecutive Bomber waves and
nothing else, where `main` `28bd1e7` alternated Raider and Bomber throughout.
The decision:

* level 1 is re-authored so **Raider and Bomber waves alternate across the
  whole level**, within the page's **20 waves**. **No Director code, compiler
  or format change** is made for this — it is a data edit to
  `assets/levels/level-01.json`;
* the retired scheduler's **per-formation** alternation is **not** reproduced
  exactly: **per-wave alternation is the accepted equivalent**;
* **backlog idea, not implemented:** a **"mixed wave" bit** in `WaveDef`, so
  that consecutive formations inside one wave alternate between two
  archetypes — for a later level that needs alternation *inside* a wave.

The block order described in the paragraph above is therefore **superseded as
authored data** while its *cause* stands: one `WaveDef` still names one
archetype, and the core page still holds twenty of them.

**What was delivered, MEASURED.** All twenty waves now alternate
R,B,R,B,… with no repeat anywhere — **including across the sector boundary**,
which is exactly what the first authoring got wrong. The Director arms one wave
at a time and a sector entry restarts the cursor, so a wave list the row clock
cuts short is abandoned where the cut falls; when the cut falls *before* a
sector's LAST wave, the next sector's first wave can repeat the archetype the
player just saw. That is how a list which alternates on paper played **twelve
consecutive Raider formations on HARD and twelve consecutive Bombers on EASY**.
The two post-capital sectors are therefore sized for the cut: **856 rows**
carrying 5 waves (every difficulty reaches the last of them, so the cut can
only fall inside it) and **2,040 rows** — one byte of modules, the format's
maximum — carrying the other 13, as the LAST sector, whose cut has no successor.

| 9,000 frames, `scripts/level-timeline.mjs` | EASY | MEDIUM | HARD |
| --- | ---: | ---: | ---: |
| Heavy formations, pre-step-2 baseline | 99 | 109 | 122 |
| Heavy formations at `68b5968` | 100 | 109 | 116 |
| **Heavy formations delivered** | **100** | **109** | **116** |
| longest run of one archetype at `68b5968` | 12 | 9 | 12 |
| **longest run delivered** | **6** | **6** | **6** |

**Six is the floor the format allows at this density**, and the owner should
know the trade before asking for less: one `WaveDef` names one archetype and
the page holds twenty of them, so 116 formations cannot give a run shorter than
six. A run of **two** would cost **63 %** of the level's Heavy density (20
waves × 2 = 40 formations). Per-formation alternation needs the backlog "mixed
wave" bit and nothing else. HARD's 116 against the baseline's 122 is the same
arithmetic seen from the other side: HARD's row clock leaves room for about
122, and buying those six would mean wave counts of seven — a run of seven on
every difficulty. The alternation was taken first, as decision 8 asks.

Sector 1 is left exactly as step 2 authored it, 4 + 4 formations on rows 0 and
88. Raising it to 5 + 5 puts the pre-capital count back on the ten `28bd1e7`
measured — it was measured, and it works — but it also moves the third kill and
with it the first weapon capsule, which three native pickup replays script
themselves around: `weapon-pickup-contact-2-hunt-fire4` fails a clause with it
and passes without it. The alternation does not need it, and the level's own
Heavy counts come out *closer* to the baseline without it.

**Gates — MEASURED on the candidate build carrying owner decision 8.** PAL
timing audit: **65 replays, 0 distinct miss events, 0 frames over the hard
gate**. Boot smoke **8/8**; ATR menu **602**, delta **+6** against the +7 the
owner asked not to exceed; `gameplay_init` 3,102 unmoved. Transport unchanged
from the step-2 candidate: initial block **13,634 / 13,652**, 107 boot sectors,
208 total.
[diagnostics/level-order-pal-audit-2026-09-28.json](diagnostics/level-order-pal-audit-2026-09-28.json).

| PAL gate | `28bd1e7` | step 2 (`68b5968`) | delivered | Gate |
| --- | ---: | ---: | ---: | --- |
| worst line-238 fence margin | 991 | 1,264 | **727** | GO ≥ 500 |
| DMA-on maximum | 31,349 | 31,089 | **31,670** | target 31,200 / hard 32,568 |
| frames over the 31,200 target | ≥ 1 | 0 | **9** | not a gate; the hard gate is 32,568 |
| frames over the hard gate | 0 | 0 | **0** | 0 |
| physical headroom | 4,219 | — | **3,898** | — |

**Two of those moved the wrong way and the owner should see them stated
plainly.** Both come from the same replay family — the three natural
level-completion replays, which are the only ones that play a whole level:

* the worst fence margin is **727** on `director-complete-2-natural-sweep-fire0`
  (HARD). It is still GO by 227 cycles, but it is 264 below the 991 the plan
  §0.1 recorded as the budget ceiling. The next-thinnest margin in the set is
  1,264;
* the DMA-on maximum is **31,670** on `director-complete-0-natural-sweep-fire0`
  (EASY) frame 8,654, with **9 frames over the 31,200 target** on that replay
  and none anywhere else. The frame is a fighter frame with **ten player
  projectiles**, one live Heavy member and both entity slots busy (a debris and
  a pickup) — a Spread-shot frame, not a Director frame. `28bd1e7`'s own
  maximum, 31,349, was already over the target; the hard gate has 898 cycles of
  room left.

**The evidence blocker — blockers 1 and 2 are FIXED; three more are now
visible, and one further clause failure is repaired.**
`docs/runtime-wall-trace.json` is **still not regenerated**. Every step of the
chain below is measured rather than guessed at, and the run now reaches the
**post-loop pickup/booster clauses** before it stops.

*Blocker 1, the weapon-pickup traversal clause — FIXED.*
`scripts/runtime-wall-trace.mjs:5298`, *"Native pickup did not remain one
logical slot and one whole 16-row missile capsule"*. The step-2 note reasoned
from "the same session passes when run alone"; **that premise was an artefact
of the harness** — `--only-session` writes a focused report and *returns*
about a hundred lines before the clause, so a lone run never evaluates it. The
session's own CSV, written by that "passing" run, already violated the clause
on **26 of its 108 ACTIVE frames**. The failing conjunct is
`entity_active_mask === 2`, whose bit 0 is the **debris** slot: the capsule was
intact on 108/108 frames (16 missile rows, union `$FF`, one draw call) and a
debris was simply alive beside it. Class **(a)**, a stale scenario, exactly as
step 2 called it: repaired by re-scripting the session's fire delay 4 → **8**,
which puts the traversal inside the debris-clear window 125-252 with 18 frames
of lead and 2 of trail. **The clause is untouched.** Full measurement, and the
fire-delay sweep behind the choice, in
[diagnostics/pickup-traversal-clause-2026-09-28.md](diagnostics/pickup-traversal-clause-2026-09-28.md).

*Blocker 2, `BLOCKED_STALE_CLAUSE_BOSS_HANDOFF` — `OWNER_DECISION_REQUIRED`.*
With blocker 1 gone the run reaches **65/65 sessions** and throws at
`scripts/runtime-wall-trace.mjs:5723`-`:5729`: *"director-complete-0-natural-sweep-fire0
did not execute BOSS_HANDOFF -> DRAIN -> COMPLETE"*. The clause requires the
**last `director_try_event` of the replay** to sit exactly one frame before
DRAIN — which was the retired phase machine's `BOSS_HANDOFF` event. **Step 2
retired it**: the level now ends inside `director_c_world_row_tick`, which
calls `advance_sector()` without calling `director_try_event`. MEASURED delta
**156 / 365 / 321** on the step-2 level data and **899 / 352 / 381** on the
re-authored one: it fails on both authorings and on all three difficulties, so
it is **inherited from step 2, not introduced by decision 8** — step 2 never
saw it because its run aborted at blocker 1 first. No re-script can repair it;
the mechanism it measures is gone. Everything the clause's *message* names is
true on all three replays (DRAIN, then COMPLETE on the next frame, COMPLETE
terminal, a natural BROADSIDE observed). Three compliant alternatives, with the
recommendation, in
[diagnostics/boss-handoff-clause-2026-09-28.md](diagnostics/boss-handoff-clause-2026-09-28.md).

**DECIDED — the clause is re-pointed, alternative 1** (decided by the owner,
**2026-09-28**; plan [plans/director-4.6.md](plans/director-4.6.md) §11 item 9).
The clause is re-pointed at the mechanism step 2 introduced: **trace/test code
only, no runtime byte**. It is a gate changing because game behaviour changed,
not a gate relaxed — the level-end sequence stays measured, in the terms that
now exist. Alternatives 2 (give the runtime the event back) and 3 (record the
three replays as accepted failures) are REJECTED.

**DECIDED — the new PAL figures are the recorded ones** (decided by the owner,
**2026-09-28**; §11 item 10). Worst fence margin **727** and DMA-on maximum
**31,670** replace **991** and **31,349** as the project's recorded figures.
They come from a **new load coincidence in the natural level-complete run** —
Spread, ten player projectiles, one live Heavy, a debris and a pickup — and
**not from new code**. The plan §4 step-2 tolerance ("+100 cycles on any replay
row" against 991) is **superseded for step 2 only** and stands for steps 3-7,
now measured against 727. **GO ≥ 500** and the **32,568** hard gate are
unchanged and both hold, by **227** and **898** cycles. **This narrows the
budget for the remaining 4.6 steps and for 4.8c**: steps 3-7 have 227 cycles of
fence margin on the thinnest row instead of 491, and 4.8c would be paid out of
the same 227. A step needing more STOPs with its exact cycle requirement rather
than re-basing these figures again.

*Blocker 2 — DONE, and it discriminates.* Owner decision 9's alternative 1 is
implemented in `scripts/runtime-wall-trace.mjs` and
`tests/runtime-wall-trace.test.mjs`: **trace/test code only, no runtime byte**.
The clause now measures the mechanism that ends a level — the **last sector's
row clock** (bit 20, a `director_world_row_tick` PC hit) sits on the frame
before DRAIN, with the Director in its last sector and never leaving it; DRAIN
happens **exactly once** after that tick; COMPLETE follows on the next frame;
COMPLETE is terminal. The single DRAIN frame is also what separates the level's
end from the capital sector's own DRAIN/COMPLETE pair, which lasts **70 / 62 /
56** frames in the same three replays. `boss_handoff_frame` becomes
`level_end_row_tick_frame` and gains `level_end_sector`, so the published
evidence is named for what it measures.
**Discrimination, MEASURED.** It PASSES on all three natural director-complete
replays (EASY row clock 9,517 → DRAIN 9,518 → COMPLETE 9,519; MEDIUM 8,493 →
8,494 → 8,495; HARD 7,731 → 7,732 → 7,733, all in sector 3 of 4, terminal to
frame 10,499). It FAILS, with its own message, on **four** mutations of the
EASY replay's own CSV: the level-ending row tick removed, the level never
completing, DRAIN spanning two frames, and the level ending outside the last
sector. One consequence to read plainly: **until the evidence is regenerated
the re-pointed test is red**, because the committed evidence still publishes
`boss_handoff_frame` — `tests/runtime-wall-trace.test.mjs` goes 10 → **11**
failing against it, and the eleventh is that test. The test and the evidence
move together.

*Blockers 3, 4 and 5 — the pickup/booster family, `OWNER_DECISION_REQUIRED`.*
With blocker 2 re-pointed the run reaches the post-loop pickup/booster clauses
and stops at `scripts/runtime-wall-trace.mjs:6108` — *"Long XEX/ATR traces
completed only 8/10 weapon-booster cycles"* — with two more standing behind it:
`:6116`, the OPTION pause test never arms, and `:6308`, *"Pending weapon pickup
became visible or interactive"*. **One cause for all three:** step 2 moved the
Heavy cadence, which moved the kills, which moved the weapon capsules, and each
of these clauses is scripted around a capsule arriving at a particular moment.
MEASURED against the committed `28bd1e7` evidence — which records
`pickup_rf_cycles` **10**, the pause armed on the two `evasive` integrity
sessions, and 40 behavioural failures equal to the recorded 40:

* the two `hunt` integrity sessions now collect **4** capsules each and the
  `evasive` pair **0**, so the run has **8** where the clause asks 10. The fifth
  capsule is not missing but **late**: its third qualifying kill lands on frame
  **3,943** and it goes ACTIVE on **3,974**, **25 frames** before the session's
  4,000-frame window closes;
* the observer arms the pause test only while the **Spread booster** is active,
  and the flag sits on the `evasive` pair — which now never collects at all, so
  its booster state never leaves 0 and `pause_test_completed` is **0 on both
  media**. The `hunt` pair does reach that state, on frame **2,537**;
* **181 of 514** pending rows read `pickup_missile_rows` 2-10 with union
  **`$30`/`$3C`** — bits 4-7, the **fighter's own missiles** — because the
  observer counts the whole `$3B00` missile-plane page, all four missiles, while
  the capsule is the GTIA fifth player across all four (union `$FF`). The
  pickup's own slot bit is clear on **all 514**.

Two are class **(a)**, one class **(b)**; **none is a runtime defect**. Three
compliant alternatives each, with the recommendation and the grouped question:
[diagnostics/pickup-booster-clauses-2026-09-28.md](diagnostics/pickup-booster-clauses-2026-09-28.md).

**DECIDED — the recommended alternative in each of the three** (decided by the
owner, **2026-09-28**; plan [plans/director-4.6.md](plans/director-4.6.md) §11
item 12), under one rule: **a class (a) clause is never touched, only its
scenario moves; a class (b) clause's condition is never touched either, the
observer behind it is corrected to count what the clause is about.**

* `:6108`, class (a) — the `hunt` half of the `memory-integrity-160s` factory
  is **re-scripted** to a fire delay at which the fifth collection falls inside
  the 4,000-frame window. Clause, threshold of ten and the XEX/ATR parity
  clause beside it untouched.
* `:6116`, class (a) — `pauseTest` moves **back to the `hunt` pair**, where the
  Spread booster the arming condition names is actually reached. Clause, arming
  condition and coverage untouched; the same repair the factory's own
  2026-09-22 comment records in the other direction.
* `:6308`, class (b) — the **observer** is corrected, not the clause.
  `dftrace_measure_pickup_missiles` counts every non-zero byte of the whole
  256-row `$3B00` page, all four missiles, while `pickup_missile_rows` is named
  for and read as the capsule. It is re-pointed at **the capsule's own rows** —
  the `WEAPON_PICKUP_HEIGHT_SCANLINES` window the runtime publishes at
  `ENTITY_SCREEN_LO/HI + WEAPON_PICKUP_SLOT`, exactly the rows
  `clear_fighter_pickup_pmg` clears. The clause's condition stays byte-for-byte
  as written. Every row of all three 16-row silhouettes is non-zero with union
  `$FF`, so the corrected counter still reads **16 / `$FF` / one block** for an
  intact capsule and the six other clauses pinning those values are unaffected
  by construction.

Rejected in every case: lengthening the 160-second sessions (it breaks the
16,000-frame pin and four published figures), arming the pause on both pairs,
and recording any of the three (each needs an `invariant` →
`recordClauseFailure` clause change anyway and each leaves real coverage
unmeasured). **Standing authorisation, this session only:** further
pickup/booster-family clauses whose cause is step 2's moved capsule cadence are
classified, repaired under the same two rules, recorded here and in the
diagnostics file, and the run continues — but a class **(c)** clause, a clause
outside the family, more than **three** further clauses, a fence margin below
**727**, a DMA-on maximum above **31,670** or a failure outside the recorded 40
each STOP the session. No clause is weakened, skipped or re-ordered around.

**Known fragility — recorded, not fixed** (owner, **2026-09-28**; §11 item 13).
The pickup scenarios pass only at specific fire delays — **8** for the
traversal, **5 or 48** for the overlap — so any future change to the debris or
capsule cadence moves them again. The durable repair is the **pickup-colour**
task (`docs/plans/pickup-colour.md`, Option 2a, the capsule on **P3**; that plan
document does not exist yet): with the capsule off the shared missile plane the
pickup observer is re-pointed from the missile plane to **PLAYER3**, and robust
scenarios replace delay-tuned ones. Item 11's `entity_active_mask === 2`
conjunct in the traversal clause hands over with it.

**Behavioural clause failures, name by name — RECONCILED.** MEASURED on a full
from-scratch run of all **65** replays against the reproduced candidate
(boot smoke 8/8 first, then 0 distinct miss events across 65 replays): the run
accumulates **39** failures and **every one of them is in
`docs/recorded-gate-failures.json` — 0 unrecorded**. The overlap failure is
**gone**, which is the re-script working. The **40th** recorded failure,
`weapon-pickup-2-hunt-fire4` *"Booster release did not clear the capsule from
the missile plane in the release frame"*, sits **behind** the abort at `:6108`
and is not reached. Driving the same 65 CSVs through the analysis with those
three aborts **observed instead of thrown** — a diagnostic, not a gate change,
and not committed — the total is **exactly the 40, name for name: 0 new, 0
disappeared**, and the three clauses above are the only things between the run
and its report. That diagnostic also re-derives **DMA-on maximum 31,670** and
**physical headroom 3,898** from the fresh CSVs, unchanged.

*The fourth failure in that family is REPAIRED here, class (a).*
`weapon-pickup-overlap-2-hunt-fire4` — *"final raster contains a cut capsule or
stale post-collection footprint"*, the one the step-2 report listed as not among
the recorded 40. Decoding its fifteen captures: the capsule is 216 COLPF3 pixels
at y 176-191, and from capture 09 a **second** COLPF3 run appears at **y 0-6**
— a fighter missile at the top of the screen, in the column the capsule happens
to occupy. On the last three captures only that run is left (46, 46, 0), and the
capsule is gone from the raster; the trace agrees, reading 0 missile rows, union
0 and a clear slot bit from the collection frame on. **Nothing is cut and
nothing is stale** — capsule and shots share COLPF3 and the missile plane. Of
fifteen fire delays swept, only **5** and 48 pass every clause of the session
(ten of the others collect twice inside 1,300 frames; 4, 6 and 8 leave 46-56
pixels). The session is re-scripted to **5** — the smallest change from the
authored 4 — and renamed `weapon-pickup-overlap-2-hunt-fire5`. **The clause is
untouched.**

**STEP 2 IS CLOSED (2026-09-29).** All five blockers are decided and repaired,
the evidence is regenerated from a full from-scratch run and the default build
links against it.

**The evidence.** `docs/runtime-wall-trace.json` is the output of a complete
`build:candidate` → `runtime:wall-trace` → `build` chain: `evidence.status`
complete, **65 / 65** sessions, `determinism.ordered_frames` **108,180**, boot
smoke **8 / 8** at 3,300 frames, and behavioural clause failures **40** —
reconciled **name by name** against `docs/recorded-gate-failures.json`, **0 new,
0 disappeared**. `npm run build` on the **DEFAULT** target links and binds;
`tests/runtime-evidence-binding.test.mjs` is **2 / 2 green** against the
committed pair.

| Artifact | SHA-256 | bytes |
| --- | --- | ---: |
| `dist/void-strike-65.xex` | `3c0aaea19026abbf699fdbef5cc8d25ce8beb63b16d4596b5b28a933b71e614e` | 29,355 |
| `dist/void-strike-65.atr` | `0d0d9ba9e2333fb2f4edc7370cbc3dc19411a97eec0df7aca9f97fcb56b3138c` | 92,176 |
| `dist/void-strike-65-boot.bin` | `c65819977080b4d642e99fa05b77d0fa1717cd6a843204b575cf2c72e86fef04` | 26,624 |

**Tests.** `npm test` on the **default** build: **852 tests, 741 pass, 108 fail,
3 todo**. The failures are **exactly 108 of the 109** names of
`docs/plans/hull-set-v1.md` Appendix A — **0 new**, and **one disappeared**:
`showcase and asset sheets regenerate without ignored capture files` now
**passes**, because `docs/media/manifest.json` is regenerated against the
current `dist/` rather than restored. So the default-build baseline moves from
**836 / 725 / 108 / 3** to **852 / 741 / 108 / 3**, with the recorded failure set
**108** names rather than 109.

**One failure fell outside that set and is repaired here** — see the parallax
cadence decision below.

**Variant builds no longer share `build/` with the default build** (owner
decision, 2026-09-28). A review variant used to write its artifacts into
`build/<variant>/` but every intermediate it generated — the level images, the
`.inc` files, the maps, the labels, `build/manifest.json` — straight into
`build/`, on top of the default build's. MEASURED instance: `--level=1:sector=2`
left `build/level-1.bin` carrying `debug_start_sector = 2`, and
`tests/level-compiler.test.mjs` T2 failed against it whenever the suite ran them
in that order. The variant's directory is now the **build directory itself**, and
`tests/build-variants.test.mjs` T8 pins that not one byte of the default build's
`build/` moves.

**DECIDED — the introductory parallax cadence conjunct is RE-POINTED,
alternative 1** (decided by the owner, **2026-09-29**; plan
[plans/director-4.6.md](plans/director-4.6.md) §11 item 14;
[diagnostics/parallax-cadence-debris-clause-2026-09-29.md](diagnostics/parallax-cadence-debris-clause-2026-09-29.md)).
The one failure outside the recorded set was `every difficulty preserves exact
introductory parallax cadence before debris admission`
(`tests/runtime-wall-trace.test.mjs`), green at `28bd1e7`. Its stale conjunct was
`full_debris_flight_frames === []` on all three difficulties — the measurement
window held **no debris at all**. **The cause is step 2 working as intended:**
the Director now reads level 1 sector 1's authored `hazards.debris: 1` — a field
**unchanged since `28bd1e7`** — and admits it on sector entry at active gameplay
frame **32**, in a session that never fires (MEASURED: spawn at frame 31 on all
three difficulties, `entity_y` 16, both Heavy members alive, from the run's own
CSVs). **The owner smoked this exact candidate, with debris in the opening
seconds, and accepts it**, so the premise is gone for good.

The conjunct is re-pointed at the clause's own subject, measured through the
debris layer: a flight's `seconds × measured_rows_per_second.debris` is the
**distance** crossed, which is the **28-row gameplay band** (224 scanlines / 8 —
MEASURED as 28 distinct `entity_y` values, 16 to 232 in 8-scanline steps) on
**every** difficulty while the rate is not, so the lengths fall strictly as the
rate rises: **116 / 104-105 / 94** frames at 12 / 13.5 / 15 rows per second. The
one-row tolerance is derived from frame-granularity sampling at both ends, not
fitted. The cadence half of the clause — the three sessions and their
`fire_delay` 4,000 — is **unchanged**, and the test is renamed to say what it now
measures. **Trace/test code only, no runtime byte.** It discriminates: three
mutations of the report — a 60-frame flight, HARD given the EASY length, and EASY
given the HARD rate *and* length — each fail, the last on the ordering conjunct
alone, while the real report passes on all three difficulties. Alternatives 2 (a
harness-only debris-free sector) and 3 (record it as an accepted failure) are
REJECTED.

**Tests re-pointed off the retired symbols** (owner decision, 2026-09-28, item
1). Ten files asserted on the six schedulers step 2 retired. Nine are
**re-pointed** at the mechanism that replaced them — the armed WaveDef's own
bytes, `heavy_archetype_offset` and `heavy_escort_offset` (with `NO_ESCORT`
`$FF`), the two halves of `director_c_light_ceiling()`, and the `CAPITAL_DUE`
flag the row clock raises in place of the retired `FIRST_CAPITAL_FRAME` gate —
and the schedule *positions* 0/1 become archetype **byte offsets** 0/36 wherever
a test named a formation. Two assertions in `tests/heavy-bomber.test.mjs` are
**retired rather than re-pointed**, because T10 requires the smoke scheduler and
its two-entry escort table to be gone and there is no schedule left to be
temporary data; the placement contract they shared a test with keeps its own
test. The automatic Raider/Bomber and Wingman/Interceptor **rotations** are not
reproduced either: which archetype a wave names is authored level data now,
pinned in `tests/level-one-equivalence.test.mjs`.

**What the owner checks on hardware.** Level 1 should open with a Raider
formation and its Wingman escort, exactly as before; from then on **Raiders and
Bombers should alternate the whole way through — before the capital, after it,
and to the level's end** — in blocks of at most six, with no stretch of one
archetype longer than that anywhere. The capital should arrive at about the
same moment on MEDIUM and visibly later on EASY, as decision 3 intends, and the
level should end where it did.

## Roadmap 4.6 step 1 — the JSON level compiler — `OWNER-ACCEPTED` (owner smoke 2026-09-23)

Branch `feat/level-compiler` from `main` at `2577352` (step 0, `LEVEL_BUFFER`
16 sectors). Step 1 of [plans/director-4.6.md](plans/director-4.6.md) §8, under
the owner decisions of 2026-09-23 in that plan's §11 (JSON authoring source,
Q-1 = 16 sectors, capital start on an authored row, four hull lengths, capital
Light ceiling restricted).

> This section records **step 1 as it was smoked**. Step 2 above is accepted on
> top of it and supersedes every figure here that it moved — the runtime reads
> the image now, and the transport and PAL figures are step 2's.

**Levels are authored data now.** `assets/levels/level-01.json` is the source;
`scripts/level-compiler.mjs` validates it against the caps the runtime can
honour and compiles it into the three pages of plan §2, and the level image
carries them. [level-authoring.md](level-authoring.md) is the vocabulary;
`npm run levels:check` is the validator alone (under a second, no build) and
`npm run levels:preview -- 1` prints the level as a table.

**The runtime reads nothing new.** The Director still runs on `LEVEL1_DATA`,
the hull resolvers still read the resident `BROADSIDE` sequences, and the
capital phase thresholds are still constants. Those consumers are steps 2, 4
and 5. The format is frozen at this step so no later step changes the image
layout. `tests/level-compiler.test.mjs` pins that nothing in `src/` reads
`$AA00`-`$AC7F` yet.

**What travels.** The level image grows **8 → 13 sectors** (1,024 → 1,664 B):
LevelDef core `$AA00` (256 B), LevelDef payload `$AB00` (256 B, zeroed until
steps 5-6) and HullGeometry `$AC00` (128 B — 480 rows, phase starts 4/14/46/56,
and the two 60-byte module sequences byte-for-byte as `BROADSIDE` assembles
them). 13 of 16 buffer sectors; `$AC80-$ADFF` stays spare. The XEX-only block
at `$A600` grows by the same **640 B** (28,390 → 29,030 B); on the ATR the
level run is sectors 320-332 and the START GAME read grows five sectors.

**Reproduction gate.** Sectors 1-8 of the image are byte-identical to the image
that shipped at `2577352` apart from header bytes 4-6, which state the image's
own length (sector count 8 → 13, payload length 1,016 → 1,656). Byte 7 stays
**9**. Pinned as a SHA-256 over bytes 0-3 and 7-1023 in
`tests/level-compiler.test.mjs`; the music and hull blocks are additionally
compared against `build/gameplay-music.bin` and `build/level-hull-block.bin`.

### Gates — the DEFAULT build

`dist/void-strike-65.xex` 29,030 B
`0b8cd967ce16b22885c79dcba77e6e04ba51842d75ed88c49374c045586debba`;
`dist/void-strike-65.atr` 92,176 B
`b479f2437a7c887a400b6c8fa3c1753a4e611516e19f4e6706b3a40bb00a2f94`;
`dist/void-strike-65-boot.bin` 26,752 B
`ae4f574df1776803610e8750cd7b834a83f1616b9dbaabdb40480b4a63cdc0c2`.
Evidence regenerated and `final-bound` to those artifacts.

| Gate | Before (`2577352`) | After | Source |
| --- | ---: | ---: | --- |
| worst fence margin (GO ≥ 500) | 991 | **991** | PAL audit, `director-complete-2-natural-sweep-fire0`; 65 replays, 65 PASS, 0 deadline overruns, 0 missed frames |
| DMA-on maximum (target 31,200 / hard 32,568) | 31,349 | **31,349** | `runtime-wall-trace.json` `gate.measured_wall_cycles_dma_on` |
| physical headroom | 4,219 | **4,219** | same file |
| boot / extension / total transport sectors | 107 / 102 / 209 | **107 / 102 / 209** | `build/manifest.json` |
| initial block content vs ceiling | 13,652 / 13,684 | **13,652 / 13,684** | manifest `initialBootContentBytes` |
| ATR menu frame / delta / warn frames left | 603 / +7 / 3 | **603 / +7 / 3** | boot smoke 8/8 PASS; ATR loader 346 and start 288 also unmoved |
| `HYBRID_C_WINDOW` free tail | 2,075 B at `$AE00` | **2,075 B at `$AE00`** | manifest `residentCapacity.basicWindow` |
| free ATR sectors | 511 | **511** | manifest `remainingAtrSectors` |
| level image | 8 sectors / 1,024 B | **13 sectors / 1,664 B** | the one figure plan §8 step 1 names for this step |
| ATR START GAME read | 30 frames / 8 command frames | **49 / 13** | boot smoke; ~3.8 frames a sector, behind the loader screen and after the menu milestone |

**No resident byte moved.** `dist/void-strike-65-boot.bin` is the same 26,752 B
and differs in 14 bytes: the reader directory's sector count for level 1
(`40 01 08` → `40 01 0d`) and the packing and checksum bytes that follow from
it. The only boot-smoke milestone that moves is `gameplay_init` 3,083 → 3,102
(`main_loop` 3,086 → 3,105) — the +19 frames of the longer START GAME read,
which happens behind the loader screen, after the menu deadline, and is
outside every gate.

**The PAL clause failures are the recorded set, A/B'd:** 40 before, 40 after,
0 added, 0 disappeared.

### Tests

`npm test` on the default build. `tests/level-compiler.test.mjs` is new (7
tests: T1 the validator, T2 the image and the geometry page, the reproduction
gate, the authored level 1, the tooling pins, and "step 1 leaves the runtime
reading nothing new"). Re-pinned with their reason in the test:
`level-buffer-16.test.mjs` and `level-hull-block.test.mjs` (8 → 13 sectors),
`gameplay-music-placement.test.mjs` (8 → 13, byte 7 now points at a page that
exists, and the START GAME frame bound 7+32 → 7+44).

### Deviations from the plan, reported

1. **The core page magic is `$51`, not `$56 | 1`.** Plan §2.2 writes the byte
   as "`$56 | format nibble`", which a bitwise OR cannot express: `$56`'s low
   nibble is already 6, so `$56 | 2` would equal `$56`. The magic takes the
   **high** nibble of `$56` (`V`) and the format the low one — `$51` for
   format 1. Fail-closed still works and the format is still distinguishable.
2. **The reproduction gate excludes header bytes 4-6.** The brief asks for the
   unchanged pages to be byte-identical; bytes 4-6 are the sector count and
   payload length, which state the image's own size and must move when it
   grows from 8 to 13 sectors. Every other byte of sectors 1-8 is identical,
   and the test pins exactly that.
3. **The capital sector's row in `level-01.json` is provisional.** Today's
   capital arrives on `FIRST_CAPITAL_FRAME = 600`, a frame gate with no row.
   Plan §11 item 3 puts the capital on an authored row and measures the
   MEDIUM row reached at frame 600 **at step 2**; this file authors a
   structurally faithful placeholder (four sectors summing to the 3,712 rows at
   which `LEVEL1_DATA` completes the level) and step 2 re-authors the row.
4. **A hull length other than 480 rows is rejected, not compiled.**
   `compileCapitalHulls` grows its length and density parameters at plan step
   4; until then the compiler validates the four authored lengths and emits the
   hull the asset compiles, with a message that names step 4.

---

## Capital hull set v1 — step 2 (level hull styles) — OWNER-SMOKE CANDIDATE (2026-09-23)

Branch `feat/hull-level-styles` from `main` at `b49bb96`. Step 2 of
[plans/hull-set-v1.md](plans/hull-set-v1.md), under the owner decisions of
2026-09-22/23 recorded in that plan's §13. **The enemy hull style and the
allied hull colour are level data now.**

**What travels.** The region's 280-byte hull block — enemy packed map (160 B),
codebook (16 B), the seven surface glyphs for charset codes 70-76 (56 B) and
the 32 per-row collision boundaries — rides in the level image at sector 6,
`$A880-$A997`, with the level's allied `GAMEPLAY_COLPF1` as byte 2. One
resident routine, `publish_level_hull_style` (31 B), publishes it at gameplay
start on the loader screen: 56 bytes to `$4630-$4667`, 32 into
`enemy_collision_boundaries`, one into the gameplay DLI's immediate operand,
then it tail-jumps into the unpack, whose enemy half now reads the block.
**MEASURED cost at level start ≈ 1,250 cycles**, outside every visible-frame
budget. **In-frame cost is zero by construction**: the DLI still executes
`lda #imm`, and no other instruction changed.

**Region and colour.** `hullStyleIdForLevel` divides the campaign into four
equal regions — `1 + floor((level − 1) × 4 / LEVEL_MAX_ID)` — so the mapping is
parametric, not hardcoded. The campaign length is `LEVEL_MAX_ID = 16`
(`scripts/build.mjs`, `src/hybrid/sector-reader.s`, asserted against the level
directory; owner decision E says the same). **One document disagrees**:
`docs/how-to-play.md` §"What is in the build" still says "The twelve-level
campaign" — stale player-facing text from before decision E, read by no code.
The allied steel is `$88` for the first half of the campaign and `$84` for the
second; **`$88` is the release default now** and the value the previews render.
The final darker step (`$84` or `$86`) is an owner decision at this step's
smoke. `COLPF1` also colours enemy accents, hostile projectile trails and the
Light steel arms, which is the accepted point of the change.

**Zero resident bytes, and MEASURED zero address moves.** The retired enemy
packed map keeps its 160 `RODATA` bytes in place — the routine at `$3770` plus
`hull_level_publish_slack`, 129 B at `$378F-$380F` — and the retired codebook
keeps its 16 `BROADSIDE` bytes as `enemy_hull_codebook_reserve` at `$68AB`.
A/B against a clean build of `b49bb96`: **1,528 linked labels in both links, 0
moved**; the only differences are the two retired labels and the new ones.
Deleting either slack slides every later address and has cost the heaviest
frame 17 cycles before.

**Envelope.** The initial block **shrank** 13,682 → **13,652 B** of its
13,696 B envelope (160 B of map pack worse than 31 B of code and 129 zeros), so
the headroom against the 13,684 B ceiling goes 2 → 32 B. **Boot stays 107
sectors**, extension 102, total transport **209** — unchanged, so
`boot-deadline-baseline.json` is not re-recorded. Level 1 grows **7 → 8
sectors** and header byte 7 goes **6 → 9**; the two inert pattern sectors the
image carried are consumed and one sector is added, none of it boot transport.
The XEX grows 28,255 → 28,383 B; the ATR is unchanged at 92,176 B.

### Gates — the DEFAULT build

XEX `dffc73ea1dcac8a3bf846ab995daca30bce72c73d1c6d0d33abc3db9e2a2a7fa`
(28,383 B), ATR `5f0cad436a0f41844a6475c107dc254f55cda61f1c0e99b2e1f57083b2465851`
(92,176 B), boot `193dc36dcd05acff7bb59ff3bf5595a7033f847d79917a5cb4f88a77d3e3662c`.

| | `b49bb96` | delivered |
| --- | ---: | ---: |
| worst fence margin (GO ≥ 500) | 991 | **991** |
| DMA-on maximum | 31,349 | **31,349** |
| physical headroom | 4,219 | **4,219** |
| rows over the 31,200 target | 4 + 3 | **4 + 3** |
| recorded clause failures | 40 | **40**, same names, 0 new, 0 disappeared |
| initial block content / envelope | 13,682 / 13,696 | **13,652 / 13,696** |
| boot / extension / total sectors | 107 / 102 / 209 | **107 / 102 / 209** |
| ATR menu deadline | 603 (+7, 3 warn frames left) | **603**, unmoved |
| level-1 image | 7 sectors | **8 sectors** |

**PAL audit — 74 replays, 0 distinct miss events, 0 rows over the hard gate, 0
deadline overruns, 0 missed frames.** The worst frame is still
`director-complete-2-natural-sweep-fire0` at **991**; the two replays over the
31,200 target are `director-complete-1-natural-sweep-fire0` (4 rows) and
`raider-remnant-rapid-xex-hard` (3), exactly as before. Evidence regenerated in
one unbroken default run (`build:candidate` → `runtime:wall-trace
--atari800-source=build/atari800-trace` → `build`);
`tests/runtime-evidence-binding.test.mjs` and
`tests/release-gate-semantics.test.mjs` 9/9 green.

**Boot smoke 8/8**, every milestone unmoved: XEX 135/392, ATR 346/603. The ATR
START GAME read grows to **8 command frames and 30 load frames** (was 7 and 26)
— after the menu, on the loader screen, gated by nothing.

**Tests.** `npm test` on the **default** build: **820 tests, 709 pass, 108
fail, 3 todo**, plus the documented `docs/media` regeneration failure that
passes only on a second consecutive run. Counted with it the failures are
exactly the **109** names of the plan's Appendix A — **0 new, 0 disappeared**.
`820 − 811 = 9` new tests, all in `tests/level-hull-block.test.mjs`, **all nine
red at `b49bb96`**: the block in the image and header byte 7, the region
mapping read from `LEVEL_MAX_ID`, the per-level colour byte, the block's glyphs
against `hull-set-v2.json`, the 14 surface codes (compile-time and after
publication), the publication executed on the 6502, a second region publishing
different glyphs/boundaries/steel, the 8-sector START GAME read and the
`--hull-style` review variant. Six existing pins are re-pinned with their reason
in the test: the LevelDef sector arithmetic and the START GAME read
(`gameplay-music-placement`), the block's reserved header field and the steel
constant (`hull-set-v1`), the resident enemy map/codebook and the strip render
(`capital-hulls`), and the gameplay palette row plus the strip SHA (`preview`).

**One harness fix the suite found**, in `scripts/weapon-pickup-runtime.mjs`:
the runtime harness placed the level image only where the XEX happens to carry
it as a block. The ATR reads it over SIO before `start_gameplay` runs, so a
harness that starts after that read must place it for both media; without it
the ATR path unpacked the enemy hull from cold RAM and the Spread hull traces
diverged between media for a reason the hardware does not have.

**Q-1 (`LEVEL_BUFFER` 16 vs 24 sectors) — unchanged, and now MEASURED.** The
per-level hull demand is **3 sectors** (280 B used of 384). A level is
therefore header + music 5 + hull 3 = **8 sectors today**, and with 4.6's
LevelDef pages (2 + 2, ESTIMATE) **12 sectors** worst case. Sixteen sectors
leave 4, twenty-four leave 12. **The hull set does not force the 24-sector
answer**; Q-1 stays a music/4.6 question.

**Seeing all four regions before the campaign exists.** `npm run hull:style:R1`
… `R4` (`node scripts/build.mjs --hull-style=Rn`) bake one region — its style
*and* its half's allied steel — into level 1. They are review variants:
artifacts go to `build/hull-style-Rn/`, never `dist/`, runtime measurement is
skipped and no gate consults them. The default build is R1 with `$88`, as
level 1 is in region one.

**What the owner should look at in smoke:**

1. **R1 in the default build** must look exactly like the step-1 candidate —
   this step moves the art, it does not change it.
2. **Each region's enemy style**, one build at a time: `build/hull-style-R2`,
   `R3`, `R4`. R2, R3 and R4 still show one emplacement per 32-row texture
   (the §12 decision, revisited in step 3).
3. **The allied steel in both halves**: `$88` in R1/R2 and `$84` in R3/R4, and
   whether the darker half should ship `$84` or `$86`.
4. **Readability in the darker half.** `COLPF1` is shared, so `$84` also dims
   the enemy `wacc` accents, the hostile `PULSE`/`LASER`/`BOMBER` projectile
   trails and the Light steel arms against black. The trails are the ones to
   watch: they are thin and they are the warning the player reacts to.

## Capital hull set v1 — step 1 (art v2, FULL MASS) — OWNER-SMOKE CANDIDATE (2026-09-22)

Branch `feat/hull-v2-generator` from `main` at `ded0687`. Step 1 of
[plans/hull-set-v1.md](plans/hull-set-v1.md): the owner-approved hull art
replaces the accepted H4.2 C INDUSTRIAL allied/enemy pair. **The runtime is
untouched.**

**The art is now v2.** The owner ran the step-1 smoke on hardware and rejected
the v1 look: the deck interior was black, so the hull read as a thin ribbon
floating in space rather than reaching the screen edge, and the v1 frame line
and rib appeared as detached vertical lines that look like display artefacts.
**Owner decision, 2026-09-22: the hull is FULL MASS out to the screen edge,
with texture cut into the mass as grooves and seams.**
`assets/graphics/hull-drafts/hull-set-v2.json` (preview
`set-MASS-sheet.png`) is the source of truth and
`scripts/hull-set-import.mjs` now reads it; `hull-set-v1.json` stays in Git as
the superseded draft and the provenance of the rejected smoke. **The hull
profile, the turret positions and count, the colour registers, the chamfer
collision convention, the code layout inside 59-89 and every address are
unchanged from v1** — only the pixels and the map cells behind the wall move. The resident path still carries one allied map and one enemy map,
`build/capital-hulls.inc` emits byte-identical constants, and **every linked
segment keeps its address and size** — `CODE $2000-$317D`, `RODATA
$317E-$3FFF`, `STARFIELD $54E4-$5CA9`, `BROADSIDE $5E10-$780C`, `PICKUP_CODE
$8776-$8B0D`. Only data bytes changed, so `docs/memory-map.md` has nothing to
re-record (no reserved address, segment or range moved).

`assets/graphics/capital-hulls.json` is `formatVersion 2`: one allied hull and
four enemy styles by region, compiled into four level hull sets (allied ∪ style
*n*). The enemy art and map are authored in allied orientation and mirrored at
compile time. `scripts/hull-set-import.mjs` converts the reviewed draft
`assets/graphics/hull-drafts/hull-set-v2.json` into that asset and `--check`
asserts the committed asset is exactly what the draft produces, so the art
cannot drift by hand. **v2 draws no blank cell**, so the v1 shared `deck` glyph
is gone: the allied hull owns all seven of codes 59-65 (`solid`, `wall`, `wacc`,
`ch_in`, `ch_out`, `groove`, `seam`) and each style owns its own 70-76. Per-level
surface codes are **13 / 14 / 13 / 14** for R1-R4 (7 allied + 6/7/6/7 enemy),
equal to the draft's own `totalWithAllied` counts and inside decision AA's
14-code budget. The generator keeps its `faction: "shared"` rule for anything
that declares one; no shipped glyph does.
`packedDataBytes` is 1,005, unchanged. The four 280-byte per-style hull blocks
are emitted to `build/hull-style-R{1..4}.bin`; nothing loads them yet — that is
step 2.

**Owner decisions of 2026-09-22** are recorded in
[plans/hull-set-v1.md](plans/hull-set-v1.md) §12. The one that changes what the
owner will see: decisions 3/4 (move the recessed muzzles onto the projection
column) and decision 5 (one active turret module per side, no decorative
turrets) are only jointly satisfiable with **one turret per style**, because
under a single turret module a second muzzle row makes the generator substitute
the disabled module for whichever module contains it — hiding the emplacement
*and* deleting an eighth of that style's texture. R2, R3 and R4 therefore show
one emplacement per 32-row texture instead of the two on `set-B-sheet.png`.
Those three styles are `DEFERRED` until after the allied + R1 smoke, so step 3
can revisit it at no cost to steps 1-2.

The contour rules relax to the one hard band `5 <= depth <= 8` (decision 6). The
v1 transition count, the two-to-eight run-length window and the "use all four
depths" rule were generator-only statistics; the runtime reads per-row boundary
tables and never inspects them. The approved drafts draw one-row 45-degree
chamfers and runs up to 13.

### Gates — the DEFAULT build

XEX `9ea9dbfa870d511b154132b3be7906fe4d52b916480278037a7c924460c953b9`
(28,047 B), ATR `4622beb15b3f728d24905e8eeeeac2c3a9be003ea5be1ca62fa91e4c10c6079d`
(92,176 B). **The link map is identical to the branch head in every segment —
0 byte deltas, 0 address moves — and `packedDataBytes` is still 1,005.** The
only envelope movement is a SHRINK in transport: solid mass packs better than a
hull drawn around a black interior, so the initial block's content falls
13,559 → 13,556 B and its LZ streams give a sector back — **boot 107 → 106
sectors**, total transport 208 → 207, XEX payload 26,624 → 26,496 B, XEX file
28,175 → 28,047 B. The resident staging end moves `$9AC3` → `$9AC0` (3 B of
extra margin) and the BROADSIDE runtime packs 5,590 → 5,596 B. ATR size
unchanged. `docs/boot-deadline-baseline.json` is **not** re-recorded: its rule
is about deliberate growth, and boot smoke measures XEX unmoved at 135/392 with
ATR 343/600 → 344/601, inside the ±10 warn band.

**PAL timing audit — the full set, 74 replays, 0 distinct miss events, 0 rows
over the hard gate, 0 deadline overruns, 0 missed frames.** Boot smoke **8/8**. The evidence was regenerated
once as this branch's own change — `build:candidate` → `runtime:wall-trace
--atari800-source=build/atari800-trace` → `build`, one unbroken default run.
Recorded clause failures **40, 0 new and 0 disappeared**;
`gate.timing_and_dli_passed` true; `gate.passed` false on this branch and on
`ded0687` alike, which is the recorded-failure state, not a regression.
`tests/runtime-evidence-binding.test.mjs` green.

**The worst fence margin is 979 cycles**, unmoved, at
`director-complete-2-natural-sweep-fire0` — the same replay, the same number the
v1 art measured. The measured DMA-on maximum is **31,351** and the physical
headroom **4,217**, both identical to the v1 art; rows over the 31,200 target
are **7** across the whole set (4 on `director-complete-1-natural-sweep-fire0`,
3 on `raider-remnant-rapid-xex-hard`), `>hard` is 0 everywhere. **The v2 art
moves the runtime evidence by nothing at all.** Against the committed evidence
of `ded0687` the heaviest frame had **moved between replays** rather than
growing anywhere it binds:

| replay | `ded0687` max wall | branch max wall | rows over the 31,200 target |
| --- | ---: | ---: | --- |
| `debris-effects-2-sweep-fire4` | 31,216 | **30,957** | 2 → **0** |
| `capital-muzzle-ring-2-sweep-fire4` | 31,216 | **30,957** | 2 → **0** |
| `director-complete-0-natural-sweep-fire0` | 31,164 | 31,164 | 0 → 0 |
| `director-complete-1-natural-sweep-fire0` | ≤ 31,164 | **31,351** | 0 → **4** |
| `raider-remnant-rapid-xex-hard` | — | 31,226 | 2 → **3** |
| `raider-remnant-spread-xex-hard` | — | 30,571 | 1 → **0** |
| `debris-gate-capital-muzzle-ring-2-sweep-fire4` | — | 30,957 | 2 → **0** |

Measured DMA-on maximum **31,216 → 31,351** (+135), physical headroom
**4,352 → 4,217** — both against the accepted checkpoint, and both unmoved by
the v2 art. Rows over the **31,200 target** across the whole set go
**9 → 7** against the figures recorded for the accepted checkpoint; `>hard` is
**0** on every one of the 73 replays, as is `missed_frames`. This is the
second-order effect the plan's §9 predicted and bounded:
`broadside_hits_opposite_hull` scans from the corridor edge outward until the
first hull cell, so a different contour moves where the heavy frames land. No
code executes a different instruction.

The debris visibility gate's single post-capital blank on
`debris-gate-0-neutral-fire0` is the documented pre-existing failure and is
unchanged (1 blank / 1 disappearance; the other two debris replays are 0 / 0).

**Full-suite failure list identical to `ded0687`.** `npm test` on the **default**
build: **800 tests, 689 pass, 108 fail, 3 todo**, plus the documented
`docs/media` regeneration failure, which passes only on a second consecutive run
because the first run already rewrote the tracked media — restore `docs/media`
and it fails as it does on the baseline. Counted with it, the failures are
exactly the **109** names of the plan's Appendix A: **0 new, 0 disappeared**.
`800 − 792 = 8` new tests, all passing: seven in `tests/hull-set-v1.test.mjs`
and the shared-glyph rule in `tests/capital-hulls.test.mjs`. Twelve existing
tests carry re-pins, each with its reason in the test; the v2 art re-pinned six
of them again — the surface pixel census, the ANTIC 2 prototype glyph names and
count (**20 → 21**: nothing is shared any more, and R1 leaves one of its seven
per-level slots unused), the H4 `capitalGlyphs` stream SHA, the capital-hulls
strip preview SHA, the allied-map glyph names used by the corrupt-definition
paths, and the transport sector pin in `tests/starfield.test.mjs`
(**107 → 106**, the deliberate shrink above).

**Allied steel: `$84` in the default build** (owner decision 1). A non-default
review variant `--allied-steel=88|8A` (`npm run steel:88`) defines
`GAMEPLAY_COLPF1_OVERRIDE`, writes to `build/allied-steel-<v>/` and never to
`dist/`, skips runtime measurement and is consulted by no gate. The $88 build for
side-by-side smoke is `build/allied-steel-88/void-strike-65.xex`.

**What the owner should look at in smoke:** first, whether the hull now reads as
mass reaching the screen edge rather than a floating ribbon, and whether the
grooves and seams read as texture cut into it rather than as display artefacts —
that is the whole point of v2. Then the allied hull on the left and enemy style
R1 on the right; turret fire from both sides; and player contact on the
chamfers, where the `ch_in` cell counts as hull (decision 7) and collision
therefore sits at that cell's outer edge.

**One thing in the v2 draft fought the generator, on two cells.** The generator
stamps the standard emplacement at segment rows 8/9/10 and closes each ring row
on the style's own `wall` glyph (owner decision: "turret positions and profile
come from the generator"). The draft draws `wacc` at column 7 of allied row 10
and of R4 row 12; the stamp replaces both with `wall`. Two accent cells, inside
the emplacement, on two hulls. Everything else in the draft compiled exactly as
authored, and every shipped glyph matches `hull-set-v2.json` byte for byte.

## Main-menu star sky (owner decision A′) — `OWNER-SMOKE CANDIDATE` (2026-09-23)

> **Second pass, 2026-09-23 — the slower twinkle.** The first owner smoke
> accepted the sky and rejected its speed. The twinkle now advances one cycle
> step every fourth menu frame, so a full pass takes 48 frames instead of 12.
> The section below still describes the candidate; the changed numbers and what
> to look at are in "Slower twinkle" at the end of it.

**Sixteen stars behind the MAIN MENU.** Mockup A's full seven-row layout, both
tones, the twinkle and the side stars, cut from 31 stars to 16. Positions,
tones, phases and dot shapes are chosen once at build time from the seed in
`assets/graphics/frontend-h31.json`, so the sky is identical on every boot and
reproducible from Git; the runtime only walks the emitted arrays. Seven blank-8
(`$70`) display-list lines become ANTIC 4 LMS rows, which is scanline-neutral —
the menu still totals **216 scanlines** and still has exactly **one DLI**. Five
rows that already existed carry the side stars with no display-list change at
all. Only the MAIN MENU gets stars; OPTIONS, TOP SCORES, GAME OVER and PAUSE are
untouched, and `clear_screen` already covers `$4000-$43FF`, so the OPTIONS
round-trip restores the sky for free.

Two accepted hardware compromises, pinned in `tests/menu-stars.test.mjs` so a
later session does not "fix" them into a regression: a twinkling star's dim step
is the menu's own steel `$84`, not a dim white (all four playfield registers are
spent and the brief rules out a second DLI), so the twinkling third is drawn
from the **white** stars and steel stars stay steady; and the eight star glyphs
are frontend charset codes **64-71**, which ANTIC 4 reaches and ANTIC 6/7 cannot.

**Why sixteen.** The earlier costing
([menu-stars-resident-space.md](diagnostics/menu-stars-resident-space.md) §4)
priced this feature in **address space** and concluded "0 new boot sectors".
That was wrong, and the measurement is in
[menu-stars-alternative-a-boot-sectors.md](diagnostics/menu-stars-alternative-a-boot-sectors.md):
boot sectors are paid in **packed** bytes, a reserved tail is free only while it
holds zeros, and star coordinates are incompressible. Mockup A as drawn costs
boot 106 → **108**; the display-list change with **no stars at all** already
overruns 106. The owner lifted the budget by exactly one sector — boot may reach
107, not 108, and `validateInitialBlockCapacity`'s ceiling stays **107** — on
the ground that the tree shipped at 107 sectors until the hull v2 art freed that
sector by accident. **16 stars is the largest sky inside that ceiling**: 13,681
content bytes against 13,684.

**Transport and placement.** MEASURED on the delivered build.

| | `73108dc` | delivered |
| --- | ---: | ---: |
| `initialBootContentBytes` / envelope | 13,556 / 12 | **13,681 / 15** |
| boot sectors | 106 | **107** (ceiling 107, unchanged) |
| extension sectors | 101 | **102** |
| total transport sectors | 207 | **209** |
| `STARFIELD` raw / packed | 1,990 / 1,701 | **2,039 / 1,749** |
| `PICKUP_CODE` stream fill | 89 B | **5 B** |
| `ENTITY_CODE` → BROADSIDE staging margin | 84 B | **7 B** |

`MAIN` is byte-identical in size and **no pinned `CODE`/`RODATA` address moves**:
the display-list growth and the one-shot star draw fit inside alignment padding
that was already there, and the splash slack was not spent. The extension sector
is the 84 bytes of fixed tick code, cycle table and frame counter in
`PICKUP_CODE`, which rides an extension chunk; that cost does not scale with the
star count. **The 7-byte `ENTITY_CODE` → BROADSIDE staging margin is now the
scarcest number in the transport** — it is measured against the packed
`STARFIELD` stream, so the next thing added there hits it, and the 16-byte
staging stream A margin, long before the 76 B left to the packed hard gate.
`memory-map.md` carries the reservation arithmetic.

**Boot smoke 8/8 at 106 and again at 107**, both on the in-repo Atari800.

| milestone | committed baseline | at 106 | at 107 | delta |
| --- | ---: | ---: | ---: | --- |
| `xex_loader_frames` | 135 | 135 | **135** | +0 |
| `xex_menu_frames` | 392 | 392 | **392** | +0 |
| `atr_loader_frames` | 339 | 344 | **346** | **+7**, warn band +10 |
| `atr_menu_frames` | 596 | 601 | **603** | **+7**, warn band +10 |

XEX does not move — it is one load. The ATR pays ~1 frame per transport sector
and the feature adds two. Against the 3,000-frame absolute ceiling the ATR menu
uses 603; against the delta gate **3 frames of warn margin** and 43 of fail
margin remain. The old hard-coded frame-300 loader checkpoint no longer exists;
since 2026-09-20 the loader observation point follows the measured milestone and
the loader has its own baseline row. `docs/boot-deadline-baseline.json` is
**NOT** re-recorded: the repo applies that rule as *re-record when the band is
being moved, not while the measurement is still inside it* (the ADR-003 splash
grew 103 → 107 at +4/+4 without re-recording, and the hull v2 shrink likewise),
and re-recording here would silently absorb the +5 of drift those commits left
standing — which is the drift the delta gate exists to show.

**PAL audit — 67 replays, 0 distinct miss events, 0 rows over the hard gate, 0
deadline overruns, 0 missed frames.** Gameplay did not move, and what did move
moved the right way:

| | `73108dc` | delivered |
| --- | ---: | ---: |
| worst fence margin (GO ≥ 500) | 979 | **991** |
| DMA-on maximum | 31,351 | **31,349** |
| physical headroom | 4,217 | **4,219** |
| rows over the 31,200 target | 4 | **4** |
| behavioural clause failures | 40 | **40**, same names, 0 new, 0 disappeared |

The worst frame is still `director-complete-2-natural-sweep-fire0`. The 2-12
cycle improvements are not a gameplay change: the sky's 49 bytes sit at the head
of `STARFIELD`, so the gameplay code after them shifts by 49 bytes and a handful
of indexed accesses land on the cheap side of a page boundary.

**Tests.** `npm test` on the **default** build: **809 tests, 697 pass, 109 fail,
3 todo**. The 109 names are exactly the plan Appendix A list — **0 new, 0
disappeared**. `809 − 800 = 9` new tests, all passing, all in
`tests/menu-stars.test.mjs`, which executes the linked artifact on the 6502
simulator: the star table, the one-shot draw, the twelve-frame twinkle, the tick
write-set, the OPTIONS round-trip, the charset glyphs, the display list and the
"only the MAIN MENU gets stars" guard. Five existing pins were re-recorded with
their reason in the test: boot sectors 106 → 107 (`starfield`), the menu layout
(`frontend`), the `STARFIELD` reservation (`gameplay-music-placement`), the
`PICKUP_CODE` fill (`light-interceptor`) and the `ENTITY_CODE` staging margin
(`light-wingman`). All six fail at `aac0435` and pass here.

**What the owner should look at in smoke:** the star count and how the sky
spreads (16 is deliberately thin — it is what one boot sector buys); the twinkle
rhythm — bright, dim, off over a twelve-step cycle, each star on its own phase,
so nothing should blink in unison; the two tones — white stars and steel stars,
with twinkling ones dimming to steel rather than to a dim white; the menu layout
after the display-list change — title, items, both blue bars, the fighter and the
hint must sit exactly where they did; and the OPTIONS round-trip — enter OPTIONS
mid-twinkle and come back, and the sky must be there, whole.

### Slower twinkle (owner smoke feedback, 2026-09-23)

*"The sky is right, but the twinkle is too fast."* One cycle step per frame made
a whole pass 12 frames — 0.24 s — which reads as a flicker. A step now holds for
**four** frames, so the cycle is **48 frames, 0.96 s** on PAL: bright 24, dim 16,
off 8. The twelve-step shape and the per-star phase spread are unchanged; only
the clock is slower.

**It is a frame divider, not a longer table.** A 48-entry cycle table is 36 more
packed bytes, and the two windows that could pay hold 7 B (`ENTITY_CODE` →
BROADSIDE staging) and 5 B (`PICKUP_CODE` fill). The divider costs neither a
table nor a second counter byte: `menu_star_frame` itself counts `0..47` and the
cycle index is that counter shifted right twice, with each star's phase offset
emitted pre-multiplied by four. In the source that is **two `LSR`s and two
constants**.

| | star sky as smoked | slower twinkle |
| --- | ---: | ---: |
| `initialBootContentBytes` / envelope | 13,681 / 15 | **13,682 / 14** (ceiling 13,684) |
| boot / extension / total transport sectors | 107 / 102 / 209 | **107 / 102 / 209** |
| `STARFIELD` raw / packed | 2,039 / 1,749 | **2,039 / 1,750** |
| packed hard-gate margin | 76 B | **75 B** |
| staging stream margins A / B | 16 / 155 B | **16 / 154 B** |
| `PICKUP_CODE` stream fill | 5 B | **3 B** |
| `ENTITY_CODE` → BROADSIDE staging margin | 7 B | **7 B**, unmoved |

`validateInitialBlockCapacity` is **not touched** and its ceiling stays 107
sectors. The one packed byte the change costs is not code at all: the phase array
still holds one byte per twinkling star, but the offsets are now multiples of
four and pack one byte worse.

**Boot smoke 8/8** on the in-repo Atari800, every milestone **unmoved**: XEX
135/392 (+0/+0), ATR **346/603** (+7/+7 against the committed baseline), so the
ATR menu keeps all **3 frames of warn margin** and 43 of fail margin. `+0` warn
frames lost against the limit of 1 the brief allowed.
`docs/boot-deadline-baseline.json` is not re-recorded, for the reason above.

**PAL audit — 65 traced replays, 0 distinct miss events, 0 rows over the hard
gate, 0 deadline overruns, 0 missed frames.** Every gameplay number is
**byte-identical** to the sky's own evidence, which is what a frontend-only
change should produce: worst fence margin **991**
(`director-complete-2-natural-sweep-fire0`), DMA-on maximum **31,349**, physical
headroom **4,219**, rows over the 31,200 target **4**, behavioural clause
failures **40**, same names, 0 new and 0 disappeared. Outside the fence
altogether — the tick runs in the frontend loop, which has no cycle fence — the
tick now also costs **+4 cycles per twinkling star** for the two `LSR`s, ~20
cycles per menu frame.

**Tests.** `npm test` on the **default** build: **811 tests, 700 pass, 108 fail,
3 todo**, plus the documented `docs/media` regeneration failure, which passes
only on a second consecutive run because the first run already rewrote the
tracked media — restore `docs/media` and `showcase and asset sheets regenerate
without ignored capture files` fails as it does on the baseline, which was
re-checked here. Counted with it the failures are exactly the **109** names of
the plan's Appendix A: **0 new, 0 disappeared**. `811 − 809 = 2` new tests, both
passing. The
two new tests are in `tests/menu-stars.test.mjs`: the divider itself (the
counter wraps at 48 and not 12, every held value is a whole number of four-frame
steps, the timeline is periodic over 48 frames and not over 12, and the per-star
phase spread survives) and the steel-twinkle review variant. Four existing
tests there were moved to the new cadence, and two pins were re-recorded with
their reason in the test: the `PICKUP_CODE` fill 5 → 3 B (`light-interceptor`)
and the `STARFIELD` packed size 1,749 → 1,750 B (`gameplay-music-placement`).
All six fail at `70adce6` and pass here.

**A review variant, not a default change: `npm run menu:steel-twinkle`.** Today
only white stars twinkle, because the twinkle *dims to steel* and steel has
nothing left to dim to. The variant gives the steel stars the same share of
twinklers using the cycle's existing **off** step — steel → off → steel — so
5 white twinklers become 5 white + 2 steel. It needs **no runtime code**: the
tick ORs the dim bit into a glyph that already carries it, which is a no-op, and
`$80` blanks any glyph. Like every review variant it writes
`build/menu-steel-twinkle/` and never `dist/`, runtime measurement is skipped and
no gate consults it. **The default build keeps today's behaviour: white stars
twinkle, steel stars stay steady.**

**What the owner compares in this smoke:** the new twinkle rhythm — is a
48-frame pass the right speed, or still wrong in either direction — and, between
the default build and `build/menu-steel-twinkle/`, whether steel stars twinkling
through the off step adds life or reads as noise.

## PAL timing gate — distinct miss events

`scripts/pal-timing-audit.mjs` is the PAL frame-overrun gate. It runs on every
traced replay of `scripts/runtime-wall-trace.mjs` (baseline, targeted, debris,
forced and diagnostic sessions alike), reports per replay, writes
`build/runtime-wall-trace/pal-timing-audit.json`, and fails the run on any
distinct miss event. It also runs standalone over CSVs:
`node scripts/pal-timing-audit.mjs [--json <path>] <csv-or-dir>...`.

**The fence.** In fighter OPEN the main loop reaches `profile_after_sector` and
calls `publish_fighter_projectile_overlays`, which waits for VCOUNT `$77`.
`wait_frame_at_line` waits for VCOUNT `== $77` and then for `!= $77`, so arrival
anywhere inside PAL scanlines 238-239 still catches the fence; the deadline is
the start of scanline 240. Arriving at or after it costs one whole PAL frame.
The audit reports worst pre-wait cycles and worst margin to that deadline, and
confirms each verdict against the measured `profile_publication_begin` release
(0 disagreements across both full gate sets, ~245,000 traced frames).

**Distinct miss events.** An overrun row whose predecessor was still in the
normal loop phase is one miss event. After a miss the loop keeps starting one
phase later (fighter row start moves from scanline 18 to ~250-273) until a new
gameplay generation resyncs it; those shifted-phase rows are attributed to the
event that caused them, never counted as new misses. The normal phase is
derived per replay and per publication path from the modal start scanline.

**`missed_frames` and `extra_vbi_boundaries` are unreliable for overrun
detection** and are kept in the report for continuity only: both are derived
from `Atari800_nframes` boundaries crossed inside one traced iteration, and an
overrunning frame simply waits for the same VCOUNT one frame later, so they
report 0 through a real dropped frame. Raw counts of rows over 31,200 or 32,568
are equally unusable for comparing builds: they conflate one real miss with its
phase-shift aftermath (1,394 and 1,055 such rows for the two single miss events
measured below).

**Measured 2026-09-17/18.** Full gate set (66 audited replays; 67 on the
candidate, which also traces `weapon-pickup-overlap-2-hunt-fire4`).
`7b50bd6` (4.5d WIP, XEX `838a9686…`): **2 distinct miss events — FAIL**:
`debris-gate-0-neutral-fire0` row 3007 (pre-wait 25,656, margin −407) and
`raider-remnant-rapid-xex-hard` row 1945 (pre-wait 26,042, margin −765); worst
clean margin 137 cycles. `2a8ff26` (XEX `0e4721b2…`): 0 miss events, worst
margin 781. **Death-frame deferral candidate (XEX `b8ed318c…`): 0 distinct miss
events across 67 replays — PASS**; the same rows are still each replay's worst
row (they precede any replay divergence): row 3007 pre-wait 24,206, margin
**+1,043**; row 1945 pre-wait 24,811, margin **+466** (the worst of the set);
the former thin rows were death frames too and rose to 1,847 / 1,920 / 2,146.
**Respawn double-image fix (XEX `3ce1a1d6…`): 0 distinct miss events across 67
replays — PASS, and timing-neutral**: no session's worst fence margin moved in
either direction, row 3007 still pre-wait 24,206 / margin +1,043 and row 1945
still pre-wait 24,811 / margin +466 (still the worst of the set). The fix costs
nothing on the death frame and removes 809 cycles from the respawn frame, which
is not fence-bound.
Root cause of the two 4.5d misses (measured, native frame profiler): both misses are Light contact
kills inside `light_update`, which runs after the enemy update and the ring
rotate; the two Bombers' standing cost (`integration_update_enemy` 4,630
cycles per frame with two live *before Option D*: `heavy_member_update` ~946,
`draw_enemy_member` ~1,164, `erase_enemy_departing_row` ~56 per member) plus
the death (+4,317) and kill (+3,009) coincidence overran the fence; the 4.5d
behaviour itself adds +36 cycles to the death frame. **After Option D that
standing cost is 3,418-3,894 wall cycles per frame** (the range is the
held/moved mix: a member that holds its Y republishes only `HPOSP1,x`).
Cross-checked in the NMOS harness, where `update_enemy` with two live Bombers falls
from a 2,195-cycle mean (min 1,901) to a 1,532-cycle mean (min 1,058) and the
Raider stays level (1,517 → 1,467). Evidence:
[diagnostics/stage-2b2q-pal-timing-audit.json](diagnostics/stage-2b2q-pal-timing-audit.json),
[diagnostics/stage-2b2r-death-frame-deferral.json](diagnostics/stage-2b2r-death-frame-deferral.json),
[diagnostics/stage-2b2s-respawn-double-image.json](diagnostics/stage-2b2s-respawn-double-image.json).

**Option D — Bomber standing cost (XEX `ecc9ceda…`, commit `0002d84`) —
OWNER-ACCEPTED (owner smoke PASS 2026-09-18): 0 distinct miss events across 69
audited replays.** Full gate set re-run 2026-09-18 (default run through its
pre-existing abort, the post-abort `--only-session` list, the
`--raider-formation-only` and `--raider-sector-only` modes, `--debris-gate-only`
and `--raider-remnant-only`; 0 rows over target, 0 over the hard gate). The
worst fence margin is **1,464 cycles** at `raider-remnant-rapid-xex-hard` row
1945 — the same row that was the worst of the set at **+466** before Option D,
so the skip buys **+998 cycles** on the binding row; the next worst is 1,713 at
row 1963. The new native stale-body gate reads **0 stale or torn rows across
134,880 traced frames**, 78,124 of which carry a live `P1`/`P2` body: the
emulator rebuilds the expected plane from `ENEMY_MEMBER_STATE`, `ENEMY_Y`,
`ENEMY_ARCHETYPE` and the archetype body table on every traced frame, so the
skip's licence is verified rather than assumed. Byte-neutral in `BROADSIDE`
(6,653 B used, free tail still 3 B); packed transport 5,642 → 5,644 B, 45
sectors unchanged, ATR menu 554 against a 554 deadline. Every native gate
failure in the set is A/B-confirmed pre-existing (identical on a freshly built
`0a90c1c` worktree), including two the recorded procedure did not list:
`weapon-pickup-overlap-2-hunt-fire4` on the same GTIA/erase-draw invariant as
the recorded abort, and `raider-sector-xex-hard` "did not return to post-sector
OPEN"; the debris visibility gate's single post-capital blank on
`debris-gate-0-neutral-fire0` is likewise identical on `0a90c1c`. Evidence:
[diagnostics/stage-2b2t-option-d-standing-cost.json](diagnostics/stage-2b2t-option-d-standing-cost.json).

**Procedure correction (found during the Option D audit, 2026-09-18).**
`two-pmg-raiders-xex-hard` and `raider-sector-xex-hard` are **not**
`--only-session` ids: they are mode-gated and only run under
`--raider-formation-only` and `--raider-sector-only` respectively. A full gate
run driven from an `--only-session` list alone is therefore **silently two
replays short** — it reports 67 replays where the audited set is 69, with no
error. Both modes must be run explicitly.

## Measurement tooling (`scripts/measure-*`)

Rescued from a measurement session's scratchpad 2026-09-18 and committed so it
survives. All of it is MEASUREMENT ONLY — not part of the build, the boot smoke
or the test suite — and each file carries a header saying what it measures and
how to run it.

- [../scripts/measure-stage-profile-from-trace.mjs](../scripts/measure-stage-profile-from-trace.mjs)
  — the most valuable of the set: turns **any existing wall-trace CSV** into a
  per-stage native profile grouped by live population, with **no emulator
  re-run**.
- [../scripts/measure-population-harness.mjs](../scripts/measure-population-harness.mjs)
  — the shared JS NMOS-6502 population harness (pre-fence cycles directly
  comparable to the audit's `worst_pre_wait_cycles`); imported by the rest,
  needs a linked build in `build/`.
- `measure-population-harness-smoke.mjs` (5-frame boot check — run it first),
  `measure-population-drive.mjs` (N driven frames, worst frame by population),
  `measure-population-cost-deltas.mjs` and
  `measure-population-cost-distribution.mjs` (marginal cost of a Light, a
  debris object and each Heavy member, by A/B poking),
  `measure-frame-stage-calibration.mjs` and `measure-routine-call-costs.mjs`
  (inclusive JSR..RTS cost per routine),
  `measure-heavy-body-copy-skip.mjs` (the Option D A/B itself),
  `measure-starfield-row-cost.mjs` (per-row starfield budget for 4.6 nebulae).

These are the direct inputs to roadmap item 2, the population budget.

## 4.6 data architecture — proposal committed, not approved

[design-4.6-data-architecture.md](design-4.6-data-architecture.md) is committed
as of 2026-09-19 as a **design proposal**: not implemented, not a build plan,
and not an accepted scope. It is in the repository so that the owner answers
recorded against it have something to bind to.

The owner has answered six of its §10 decisions (owner decision 23): levels
load **from disk** (§10.1 variant B; the BASIC window `$A000-$BFFF` is
rejected), the ATR menu deadline is **re-based** (§10.3 → decision 22),
flight paths are **piecewise-linear segments** (§10.4), aimed fire is a
**column choice at admission** with no angled projectiles (§10.5), difficulty
scales **spacing but not counts** (§10.6), and the SWARM ceiling to ship is
**3** with the format allowing 4 (§10.7). §10.2 (the per-sector starfield's
placement) and §10.8 (the level-1 mapping) remain open.

**§7.4 of that design is void as a risk.** It assumed every 4.6 candidate that
grows a record decoded before the menu must be presumed to fail boot smoke
until measured. Under the re-based deadline that is no longer true: at 2 PAL
frames per occupied 128-byte sector, the full ~745 B resident ask of §7.3
costs **+6 sectors = +12 frames** (menu 554 → 566, 11.3 s), a 4 KB level bank
costs +32 sectors = +64 frames, and filling **every** free sector of the
single-density ATR (538 of them) still reaches the menu at ~1,630 frames
≈ **32.6 s** — half the 60-second budget, with a completely full disk. The
loader-ordering mitigation §7.4 proposed, and the rule-89 exception it would
have needed, are both unnecessary.

**What still constrains 4.6 is resident RAM, not boot time.** `HYBRID_C_ARENA`
has 215 B free, `BROADSIDE` 3 B, `ENTITY_CODE` 1 B, against a §7.3 deficit of
roughly 350-450 B. That is a placement problem and it is unchanged by the
re-basing.

## Roadmap 4.6 prerequisite — Light multiplicity — `OWNER-SMOKE CANDIDATE` (2026-09-21)

Branch `experiment/light-multiplicity`, from `main` at `82c155b`.
`docs/plan-light-multiplicity.md` steps 0-4, under **owner decision X** (the
level buffer 44 → 32 sectors) and four in-flight corrections recorded in the
plan as `[C1]`-`[C5]`.

**What it is.** The single Light slot became **four SoA slots**, 48 B at
`$7FC4-$7FF3`, with a shipped SWARM ceiling of **3** (format and ceiling are
separate; see `hybrid-c-architecture.md`). `light_leaderless` and
`light_post_burst_slot` are gone — the first is the `light_state` value, the
second one add at reload. The backing resolver is keyed by **screen address**
rather than glyph code, because with several slots the code no longer names a
cell and two slots may carry the same code. The glyph install is **hoisted out
of every frame** onto the admission frame. A **one-expensive-event token**
serialises the five things that can collide on a frame: the deferred breakup
spawn, the appearance install, an admission, a fire and a lethal hit.

**The provisional swarm wave is NOT in the default build.** It is measurement
scaffolding behind `--force-light-population`; real waves arrive with 4.6's
Director and WaveDef. The default build runs one Light exactly as before, so
every replay and every reviewed coverage clause passes unchanged (plan §2.4
`[C4]`, owner decision 2026-09-21).

**Placement.** The Light kernel is its **own link after main**
(`src/hybrid/light-kernel.s`, `cfg/light-kernel.cfg`), built by
`buildResidentModule` the way the sector reader is, landing in decision X's
code window above the Director link's C half. The boundary between the two
links is not a constant: `HYBRID_ASM_WINDOW_BASE` in `director-abi.inc` **is**
`__HYBRID_C_WINDOW_RAM_LAST__` from the same build, asserted at link time and
again against the XEX block. `main.s` reaches the kernel through a frozen
five-entry vector table and nothing else; the kernel reaches `main.s` through
the generated `build/light-kernel-abi.inc`.

**MEASURED.** Marginal cost of one Light, pre-fence, harness (n = 282):
**412 → 257 mean**, −38 %, because the install hoist is −234 and steps 1a-1c
added +79. Native `2-sweep-fire4`, 920 frames: worst pre-fence 19,186 →
19,676, margin 5,573, 0 miss events. Transport 195 → 203 sectors, eleven DFMC
records. Free tails: `HYBRID_C_EXT` 19 → **70 B**, pickup stream fill 7 →
**236 B**, code window **58 B**, `HYBRID_LIGHT_SLOTS` 5 B,
`HYBRID_LIGHT_STATE` 1 B, `DIRECTOR_ABI` 0 → **11 B**, `HYBRID_C_ARENA` 165 B.
**`STARFIELD` 1,811 → 1,780 B packed** — the resolver left it, which closed
the open correction-gate decision (below).

**GO for the ceiling of 3, MEASURED.** M1, eight sessions, 9,300 frames,
un-serialised: worst fence margin at three live Lights **6,227 standing /
4,941 where a slot emptied**, against a ≥ 500 requirement. The binding row of
the whole set is a **one-Light admission frame** (margin 2,205) — Light count
is not what binds, which is why admission became the token's fourth consumer.
M2 forces the coincidence the replays cannot guarantee (three Lights, a kill
and a volley on one frame) and measures the token saving at **513 cycles at
three Lights and 942 at four**, with a negative control that must show the
same frame costing more without it. Evidence:
[diagnostics/light-population-m1-2026-09-21.md](diagnostics/light-population-m1-2026-09-21.md).

**Not shipped:** a fourth live slot. The format allows it, no ceiling grants
it, and M2's four-Light result is recorded as evidence for a later owner
decision only.

### Step 5 — the CPU cost, where it is, and owner fix (a)

The full audit found **0 distinct miss events** but two fighter rows far below
anything this file recorded, both A/B-confirmed against a clean `82c155b`
worktree. Three rounds of work followed; all of it is per-function MEASURED in
[diagnostics/light-population-m1-2026-09-21.md](diagnostics/light-population-m1-2026-09-21.md).

| worst fighter-row margin | `82c155b` | after the slot-limit gating | **after fix (a)** |
| --- | ---: | ---: | ---: |
| `weapon-pickup-2-hunt-fire4` | 1,713 | 898 | **951** |
| `director-complete-1-natural-sweep-fire0` | 1,831 | 705 | **896** |

**These two are the sessions this work PROFILED, not the worst in the audited
set.** The full §5.1 re-run on the final binary (section below) found the
binding row of all 72 replays is `raider-remnant-rapid-xex-hard` frame 1945 at
**552** (`82c155b`: 1,464). Everything this section says about *where* the cost
is still holds — it is the same Light-class cost on a different replay — but
the worst margin to quote for this candidate is **552**, not 896.

**Where the cost is.** Both binding frames were profiled per function, inclusive
of callees, against the same `82c155b` worktree. On both, Light-class code
carries essentially the whole delta (+685 of +882 on one, +993 of +935 on the
other); the remainder sits in routines whose instruction counts are
byte-for-byte identical — ANTIC DMA redistribution as the frame's work shifts
later in the raster, not new work. Within the Light class it is `light_shot`'s
SoA slot loop, the lifecycle logic that moved from ASM into C, address-keyed
backing resolution, and the kernel's vector table (36-52 cycles a frame, as M1
said). **`light_publish` is not in the fence budget at all** — it runs in the
late window, after the fence — so the erase loop's full width costs wall cycles
and zero margin.

**Fix (a), the one change made.** `light_cell_resolve` walks
`light_screen_slot_limit` instead of all four slots. `light_publish` maintains
that byte from `screen_hi` — zeroed as the full-width erase loop clears each
slot, raised inside the render loop as a slot's `screen_hi` goes live, so a
lower slot still resolves over a higher one published moments earlier. It is
**not** `light_slot_limit`: that one is state-derived and drops beneath a slot
killed this frame whose cells are still on screen. Stale HIGH is safe by
construction; stale LOW is impossible.
`tests/light-wingman.test.mjs` "a published slot above the state limit is still
resolved" pins both halves and carries a negative control; deleting the
render-loop raise fails it.

**ASSESS 2026-09-21 — deny the token to deferrable consumers on rotate frames —
COSTED FOLLOW-UP, GO recommended, NOT implemented.** MEASURED: **both binding
frames are ring-rotate frames**, and in the profiled window the ring rotates on
every other frame. On `weapon-pickup-2-hunt-fire4` row 1963 the deferrable
event is `light_spawn_breakup`, **1,063 cycles**, claimed by the contact-kill
path inside `light_update` — which runs *after* the rotate, so a gate would see
it exactly and move it to frame 1964 (pre-fence 15,012, ~9,000 cycles spare):
that row's margin **951 → ~2,014** ESTIMATE. The test is a **single compare**
(`_director_c_world_row_tick` already runs once per rotate and can mark the
frame), plus **1 B with no home** — both Light RAM areas are exactly full.
Must NOT be deferred: the kill's score and sound (they never take the token
today), the fire cadence (gameplay, and it would make fire rate a function of
the scroll cadence) and the admission (entry rhythm — owner call). The
forced-coincidence test's constructed frame **is itself a rotate frame** in all
four arms, so it is the right home for the new test.
**Why it stops at a follow-up:** the starvation question. Rotate frames are
never consecutive, so that half holds, but a pending event today waits for "the
first later frame with a free token" with **no counter and no bound**.
**The forcing rule, for the next session to start from (owner, 2026-09-21):**
because rotate frames are never consecutive, **the gate need only apply to an
event's FIRST attempt** — an event already deferred once ignores the rotate
gate on its next try, which **bounds the delay at two frames by construction**,
with no counter and no forcing branch. That is **one bit per slot**, and the
slot already carries `BREAKUP_PENDING`, so a second pending value encodes it
without a new byte. **Estimated worth ~1,000 cycles of margin on the binding
frames.** Full costing: `plan-light-multiplicity.md` §4.6.

**OWNER DECISION 2026-09-21 — effect scheduling.** The token is already a
minimal effect scheduler — a per-frame budget, pending states, an ordered set
of consumers — and a 1-2 frame delay is invisible, so deferrable work can move
off frames that are already expensive. But it **redistributes peaks and does
not create capacity**: it makes burst effects affordable (explosions, breakups,
flashes, admissions) and does nothing for standing per-frame costs such as
parallax, a second star layer or a static Andromeda, which every frame needs.
**Do not build a general scheduler.** Grow the token one consumer at a time,
when a concrete effect needs it. Every new consumer must be **visual only** (no
gameplay, score or collision effect), **capture its position at enqueue**
rather than read state that may have changed, and have **at most two frames of
delay** before it is forced or dropped. The risk is the stale-state class this
project has already paid for twice — the respawn double image and the
launch-flash orphan. Generalise only if five or more consumers show a clear
pattern. Full text: `plan-light-multiplicity.md` §4.5.

**OWNER DECISION 2026-09-21 — the margin threshold.** The ~1,000-cycle figure
used through this work was a rule of thumb, **not a measured requirement**, and
is withdrawn as a gate. The requirements are **zero distinct miss events** and
the plan's own **500-cycle** GO threshold. Both audited sessions clear 500 with
zero misses, so **the resulting worst margin is accepted as the deliberate cost
of Light multiplicity** — four slots, shared appearance pairs and the C/ASM
boundary — and not as a defect to chase with bytes 4.6 will need. Several
hundred cycles a frame is the price of swarms.

**What 4.6 inherits — SUPERSEDED by the rotate-frame token gate below.** At
step 5 the worst margin was materially thinner than 4.6's design assumed:
**1,713 / 1,831 → 951 / 896**, with the set's own binding row at **552**. The
gate took the set's worst margin to **2,981** (section "Roadmap 4.6 — the
ring-rotate token gate" below), so that is the number 4.6 branches from.
**4.6 must still set an explicit per-frame cycle budget in its own plan before
implementation begins**, derived from the measured worst margin at the
checkpoint it branches from — not from the historical margins recorded
elsewhere in this file. See `plan-light-multiplicity.md` §4.4.

**Placement after fix (a).** The change needed 19 B in a kernel with a 17-B
window tail; the link guards caught the overrun.
`encounter_light_schedule_advance` moved from `HYBRID_C_WINDOW` to
`HYBRID_C_ARENA` — the coldest thing in the window, at most once per admission,
and an absolute `jsr` costs the same either way. The bound's byte fits neither
Light RAM area (`HYBRID_LIGHT_STATE` 16 of 16, `HYBRID_LIGHT_SLOTS` 60 of 60),
so it became its own 1-byte segment **`HYBRID_LIGHT_SCREEN` at `$8126`**, the
first byte of the unowned gap above `HYBRID_HEAVY_STATE`, asserted against both
neighbours at link time.

| segment | before | after |
| --- | ---: | ---: |
| `LIGHT_KERNEL` | 689 B | **708 B** |
| code window free tail | 17 B | **32 B** |
| `HYBRID_C_ARENA` | 684 / 832 B | **718 / 832 B** (114 B free) |
| extension composite | 874 B | **877 B** (tail 22 B) |
| unowned `$8126-$813F` | 26 B | **25 B** (`$8127-$813F`) |

### Step 5 — the gates on the candidate binary (MEASURED 2026-09-21)

Branch `experiment/light-multiplicity`. XEX SHA-256
`3bbee68dad5f24966ffca0254e8bfe95b6862fe548ecfb991d1434852281bb19`, ATR
SHA-256 `e3fdd326e6117505d79b3917acd07fd0189211333943ecd16363fed7c8e58a93`,
reproduced by `node scripts/build.mjs --candidate --quiet` from this worktree.

**§5.1 PAL timing audit — 0 distinct miss events across 72 audited replays,
137,000 frames, 0 rows over the 31,200 target and 0 over the 32,568 hard gate.
PASS.** Re-run in full on this binary (procedure correction below), summarised
with `scripts/pal-timing-audit.mjs` over every CSV. Evidence:
[diagnostics/light-multiplicity-pal-audit-2026-09-21.json](diagnostics/light-multiplicity-pal-audit-2026-09-21.json).

**THE BINDING ROW OF THE WHOLE SET IS NOT A FIGHTER ROW, and it is thinner than
the two sessions this work profiled.** MEASURED, and A/B'd against a clean
`82c155b` export on the same emulator build:

| replay | `82c155b` | candidate | Δ |
| --- | ---: | ---: | ---: |
| `raider-remnant-rapid-xex-hard` frame 1945 | **1,464** | **552** | **−912** |
| `director-complete-1-natural-sweep-fire0` frame 2557 | 1,831 | 896 | −935 |
| `weapon-pickup-2-hunt-fire4` frame 1963 | 1,713 | 951 | −762 |
| `raider-remnant-normal-xex-hard` frame 1963 | 1,713 | 951 | −762 |

**552 clears the plan's 500-cycle GO threshold by 52 cycles** (and is
superseded by the gate section below, which takes the same row to 3,972).
It satisfies the owner's two stated requirements — zero distinct miss events, and ≥ 500 — and it
is the same row and the same replay that `0002d84` recorded as its worst
(1,464), so the delta is like-for-like and is the Light-class cost measured
elsewhere in this section, not a new mechanism. **But it is 52 cycles of
headroom, not 396**, and anything 4.6 adds to a Rapid-fire remnant frame spends
it. The rotate-frame token gate below is the cheapest recovery and is costed.

Behavioural clauses in the same run, every one A/B-confirmed pre-existing:
`capital-contact-{allied,hostile}-medium` and
`lower-playfield-hostile-contact-xex-hard` (16 consecutive contact rasters),
`raider-sector-xex-hard` ("did not return to post-sector OPEN"), the default
run's terminal pickup-raster abort, and the debris visibility gate at 2/3 —
`debris-gate-0-neutral-fire0` post-capital **1 blank / 1,558 in view, 1
disappearance**, byte-identical to the figure recorded for `0a90c1c`. The other
two debris replays are 0 blank / 0 disappearances.

**PROCEDURE CORRECTION, MEASURED 2026-09-21.** The recorded procedure says the
default `runtime-wall-trace.mjs` run aborts after 21 sessions at
`weapon-pickup-contact-2-hunt-fire4`, so each later session must be re-run with
`--only-session=`. **That is no longer true**: the default run now completes all
**64** sessions and throws the pickup-raster invariant at the very end, after
writing every CSV. Only the four mode-gated runs
(`--raider-formation-only`, `--raider-sector-only`, `--debris-gate-only`,
`--raider-remnant-only`) are still needed, which brings the set to 72 replays
and the wall time to roughly a third of what the per-session loop costs.

**§5.6 native gates.** Boot smoke **8/8** on both media against the re-recorded
`boot-deadline-baseline.json`: XEX 135 / 392 unmoved, ATR 336 / 593 → **338 /
595**, +2/+2 for the one transport sector fix (a) costs (203 → **204**), inside
the +10 warn band. The reader's level image at `$A600` compares byte-exact in
every session (identical `level_checksum`) and command frames stay **XEX 0 /
ATR 2** with 0 wire retries. cc65 audit: **C stack 0 B**, zero-page 0 B, and no
cc65 runtime helper is linked in any of the six maps. Write-watch: the
`$7FC4-$7FFF` classification recorded in the diagnostics file stands — fix (a)
adds no writer to that range, and its own byte is `HYBRID_LIGHT_SCREEN` at
`$8126`, a 1-byte segment ld65 gives exclusively to it, bounded by named
asserts against both neighbours.

**Residency, the three metrics separate** (`build/manifest.json`, against a
clean `82c155b` export built the same way):

| metric | `82c155b` | candidate | Δ |
| --- | ---: | ---: | ---: |
| Linked runtime | 17,521 B | **17,490 B** | **−31** |
| Simultaneous residency | 20,149 B | **20,973 B** | **+824** |
| Safe residency remaining | 2,038 B | **1,214 B** | **−824** |

Linked runtime *falls* because the Light ASM left `CODE`/`LIGHT_RESIDENT`/the
`STARFIELD` tail for its own link; simultaneous residency rises by what the
code window now holds at the same time.

**Free tails as measured at the candidate** (the authoritative table stays the
current-checkpoint override section of [memory-map.md](memory-map.md)):
`HYBRID_C_EXT` **22 B**, `ENTITY_CODE` **1 B**, pickup stream fill **236 B**,
A2 kernel **19 B**, `HYBRID_C_SECTOR` window **18 B**, `HYBRID_C_ARENA`
**114 B** (718 / 832), code window **32 B** (C half 796 B + `LIGHT_KERNEL`
708 B of 1,536), `BROADSIDE` **3 B**, `HYBRID_LIGHT_STATE` **0 B** (16 of 16),
`HYBRID_LIGHT_SLOTS` **0 B** (60 of 60), unowned `$8127-$813F` **25 B**,
packed `STARFIELD` **1,780 B** (24 B under the 1,804-B correction gate).

**Tests — focused set of plan §5.5, every failure A/B'd against a clean
`82c155b` export built the same way.** Green, 13 files: `light-wingman`,
`light-interceptor`, `light-multiplicity`, `hybrid-lifecycle`,
`source-contracts`, `enemy-combat`, `chunk-loader`, `sector-reader`,
`starfield-staging-streams`, `pal-timing-audit`, `focused-pal-acceptance`,
`heavy-bomber`, `debris-score` — every Light-class file among them.

Two rebaselines this step owed and paid, both in `light-interceptor`: the
`HYBRID_C_EXT` tail 25 → **22 B** (fix (a)'s initialiser) and the
`HYBRID_LIGHT_SLOTS` segment 48 → **60 B** (48 B is the ten per-slot arrays
plus the cell-major backing — the whole segment only at step 1a; steps 2-4 put
the resolver scratch, the appearance pairs, the ceilings, the live count and
the wave state beside them).

**Known remaining issues — 11 pre-existing failures.** The clean `82c155b`
export fails the same 12 tests this worktree did before the two rebaselines
above; `light-interceptor` is now green and the other 11 are untouched, so none
of them belongs to this work:
`hybrid-c-arena` ×2, `entity-effects` ×3, `runtime-timing` ×3, `layout-d1`,
`transport-layout-regression` and `formats` — the set recorded under
"Known open defects", which has grown since it was last enumerated there. **`hybrid-c-arena` and `layout-d1`
were deliberately NOT rebaselined.** Their frozen numbers were already stale at
`82c155b` — the arena test expects `codeBytes` 504 against 535 there, and
`layout-d1` expects 13,113 against 13,196 — by a drift this work did not cause
and cannot account for. Rewriting a frozen-budget guard to match a number
nobody has explained would launder a pre-existing defect into this commit, so
they stay red and stay listed. What this work *did* move in them is stated for
whoever clears them: arena `asmBytes` 71 → 90 and `codeBytes` 535 → 589,
free 187 → 114; `layout-d1`'s figure 13,196 → 13,197; DFMC records 9 → 11.

---

## Roadmap 4.6 — the ring-rotate token gate — `OWNER-SMOKE CANDIDATE` (2026-09-21)

Branch `main`. XEX SHA-256
`d667d88d742b9febf3c8c4a45d79f9500b3391278011428b68b8bf5c21f5283f`, ATR
SHA-256 `514dba491a61111ec33d69bb883312a3cf1c333e466adb938a27fc478054fb26`,
reproduced by `node scripts/build.mjs --candidate --quiet` from this worktree.
`plan-light-multiplicity.md` §4.6 costed it; §4.7 records what shipped.

**What it is.** A DEFERRABLE consumer may not claim the one-expensive-event
token on a frame the background ring rotates. `advance_starfield_layers` — the
one place a rotate is decided, reached exactly once per rotate — stores
`frame_counter` in `light_rotate_frame`, 1 B at `$8127`;
`light_take_deferrable_token()` compares it against `FRAME_COUNTER` and
refuses without burning a token. The two deferrable consumers are the breakup
spawn and the appearance install. **The kill, its score and its sound are not
gated** and land on the frame the Light dies, as before.

**The starvation bound, which is why §4.6 stopped short before.** Rotate frames
are never consecutive, so the gate need only apply to an event's FIRST attempt.
`BREAKUP_PENDING` is already the one bit of per-slot history that says "this
event has been deferred once", so the retry in `light_tick_body` is now
**ungated — no rotate marker, no budget** — and the delay is bounded at two
frames by construction, with no counter. That also removes the unbounded
"first later frame with a free token" wait the token had before this change.

**Never consecutive, proved against the source and not the replays.**
`src/main.s` asserts `WORLD_SCROLL_RATE_HARD*2 <= WORLD_SCROLL_RATE_DENOMINATOR`
(10*2 <= 20), with the accumulator proof beside it: both branches of
`update_starfield` run the same fraction r/D, `scroll_accumulator` is the
residue so it is always < D, a rotate leaves acc' = acc + r - D, and a second
one would need acc >= 2D - 2r >= D. `scripts/capital-hulls.mjs` fixes
EASY < MEDIUM < HARD on the source data, so HARD is the bound.

**PAL timing audit — 72 replays, 137,000 frames, 0 distinct miss events, 0 rows
over the 31,200 target, 0 over the 32,568 hard gate. PASS.** Evidence:
[diagnostics/light-rotate-gate-pal-audit-2026-09-21.json](diagnostics/light-rotate-gate-pal-audit-2026-09-21.json).
A/B against `4cd3024` on the same instrumented Atari800 build:

| replay | frame | `4cd3024` | candidate | Δ |
| --- | ---: | ---: | ---: | ---: |
| `raider-remnant-rapid-xex-hard` | 1945 | **552** | **3,972** | **+3,420** |
| `director-complete-1-natural-sweep-fire0` | 2557 → 3631 | 896 | **2,981** | +2,085 |
| `raider-remnant-normal-xex-hard` | 1963 | 951 | 4,179 | +3,228 |
| `memory-integrity-{xex,atr}-2-hunt-fire4` | 1963 | 951 | 4,179 | +3,228 |
| `debris-effects-2-sweep-fire4` | 4189 | 3,740 | 3,737 | **−3** |
| `memory-integrity-atr-2-evasive-fire4` | 2013 | 3,899 | 3,868 | **−31** |

**Worst fence margin across the whole set 552 → 2,981**, on
`director-complete-1-natural-sweep-fire0` frame **3631**. The three binding
rows of the candidate are **2,981**, then `debris-effects-2-sweep-fire4` 3,737
and `memory-integrity-{xex,atr}-2-evasive-fire4` 3,868. The last two rows of
the table are frames where the gate does not fire: they pay its overhead and
nothing else, which is **3 to 31 cycles** and is the honest cost of the
change.

**The recovery is larger than the ~1,000-cycle ESTIMATE, and the reason is
measured.** §4.6 costed `light_spawn_breakup` alone at 1,063 cycles. Moving the
spawn off the frame also moves the FIRST RENDER of the effects it allocates,
which happens later in the same pre-fence window. `maximum_wall_cycles` is
unchanged on both remnant rows (30,605 → 30,602; 30,373 → 30,373) while
`worst_pre_wait_cycles` falls 24,713 → 21,293 and 24,298 → 21,070: the same
work, on a different frame.

**Behavioural clauses, every one A/B-confirmed pre-existing and byte-identical
to the figures recorded for step 5:** the two `capital-contact-*` and
`lower-playfield-hostile-contact-xex-hard` raster clauses, the default run's
terminal pickup-raster abort, `raider-sector-xex-hard` "did not return to
post-sector OPEN", and the debris gate at 2/3 with
`debris-gate-0-neutral-fire0` post-capital 1 blank / 1,558 in view, 1
disappearance.

**Harness measurement of the constructed frame** (`measure-population-harness`
units, NOT comparable to the native figures above), three Lights, contact kill,
token budget 8:

| frame | `4cd3024` | candidate |
| --- | ---: | ---: |
| rotate frame, pre-fence | 10,099 (spawn lands) | **7,827** (spawn deferred) |
| the next frame, pre-fence | 7,308 | 7,598 (spawn lands) |
| non-rotate frame, pre-fence | 8,961 | 9,030 |

The §5.2 negative control had to be re-based: its constructed frame was a
rotate frame by accident, and on one of those the gate denies the deferrable
half in BOTH arms, so the control measured the gate instead of the token
(saving 513 → 212 at three Lights). It now runs on a deliberately non-rotate
frame, where only the token can act: **528 saved at three Lights, 985 at
four** against 514 / 943 at `4cd3024`.

**Boot smoke 8/8** on both media against a re-recorded
`boot-deadline-baseline.json`. Transport 204 → **205 sectors**: 6 B of marker
store in `STARFIELD` re-packs that stream 1,780 → **1,785 packed B**. ATR
milestones 338 / 595 → **339 / 596**, +1/+1, inside the +10 warn band; XEX
unmoved at 135 / 392. The level image at `$A600` compares byte-exact in every
session and command frames stay **XEX 0 / ATR 2** with 0 wire retries.

**Placement.**

| segment | before | after |
| --- | ---: | ---: |
| `HYBRID_C_WINDOW` (C half) | 796 B | **801 B** |
| code window free tail | 32 B | **27 B** |
| extension composite | 877 B | **880 B** (tail 19 B) |
| unowned `$8127-$813F` | 25 B | **24 B** (`$8128-$813F`) |
| packed `STARFIELD` | 1,780 B | **1,785 B** |

`HYBRID_LIGHT_STATE` (16 of 16) and `HYBRID_LIGHT_SLOTS` (60 of 60) are still
exactly full and neither grew; the marker took `$8127` as its own 1-byte
`HYBRID_LIGHT_ROTATE` segment with named ld65 asserts against
`HYBRID_LIGHT_SCREEN` below and the gap's end above, the same answer fix (a)
gave at `$8126`.

**Two deviations from the §4.6 costing, both stated in
`plan-light-multiplicity.md` §4.7.** The appearance install has no per-slot
deferred-once bit, so its gate applies to every attempt — still bounded at one
frame by the cadence itself. And the marker is one frame stale on the PairShot
kill path, because `update_starfield` runs after
`update_player_fighter_weapon`; that is conservative in the only direction that
matters (it can miss a saving, it can never deny on a non-rotate frame), and
the contact-kill path §4.6 measured on the binding frame is inside
`light_update`, which runs after the rotate and sees the marker exactly.

**Tests.** Three new in `tests/light-multiplicity.test.mjs`, each A/B'd against
a build with the gate removed and a build with the forcing rule removed: the
breakup spawn does not land on a rotate frame (fails without the gate); a
breakup deferred once lands on the very next frame with the budget poked to
zero (fails without the forcing rule); two ring rotates can never land on
consecutive frames (the premise, re-run over the linked rate table for all
three difficulties). Five frozen contracts rebaselined with the reason in
place: `hybrid-lifecycle` (extension 880 B; the token call-site freeze, now
four claim sites with the two deferrable ones behind the wrapper),
`light-interceptor` (`HYBRID_C_EXT` tail 19 B), `light-wingman`
(`ENTITY_CODE` staging margin 77 B) and `entity-effects` (the
`advance_starfield_layers` source shape).

**Full suite: 732 tests, 613 pass, 116 fail — the failure list is IDENTICAL to
`4cd3024`'s**, 0 new and 0 fixed, A/B'd from a clean worktree export of that
commit built the same way. The 116 are the pre-existing set recorded under
"Known open defects".

---

## Heavy break-up — both archetypes — `OWNER-SMOKE CANDIDATE` (2026-09-22)

Branch `feat/kill-rewards` from `main` at `8a4fb1b`.
`docs/plan-4.6-placement.md` §7.4 **variant 2**, extended from the Bomber alone
to **both** Heavy archetypes (Raider and Bomber). Closes the backlog item
"HEAVY DESTRUCTION EFFECT".

**What was true before, and why it was not a regression.** §7.1 MEASURED it:
`render_shared_fighter_explosions` reads
`FIGHTER_EXPLOSION_TIMER + FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT` only, so the
six-phase PMG explosion was **never drawn for the enemy slot**; the 24-frame
`FIGHTER_EXPLOSION_TIMER + ENEMY_SLOT` was a lifecycle hold, not an animation;
the only feedback was the four-frame `COLBK` flash. "Vanishes in a flash" was
the literal implementation, long-standing, not a regression.

**What it is now.** A dying Heavy member publishes one core plus four fragments
into the existing five-slot collisionless effect pool, placed from a
**per-archetype offset table across the hull footprint** instead of the +4/+4
point cluster `spawn_breakup_effects_at` hard-codes for debris. **No new art,
no new object type, no new pool, no new renderer:** the existing debris core
glyph (110), the existing fragment glyphs (118-119), the existing stagger
renderer, the existing 30-frame fragment / 5-frame core lifetimes.

**One implementation, two tables.** `heavy_breakup_offset_index` selects by
`ENEMY_ARCHETYPE`; a third Heavy shape needs a table row, not a code path.
The Raider (16 HPOS × 14 scanlines) gets the smaller spread, the Bomber
(32 HPOS × 16, eight cells of silhouette) the larger: corners at cells 0 and 6
with the core at cell 3.

**Scheduling.** A **DEFERRABLE** consumer of the one-expensive-event token —
the fifth claim site and the third deferrable one — claiming through
`light_take_deferrable_token`, so the **ring-rotate gate applies with no new
gate code**. The enqueue costs 0 new bytes:
`begin_enemy_fighter_explosion_tail` already writes
`FIGHTER_EXPLOSION_X/Y + ENEMY_SLOT` from the live hull position on the kill
frame. **The forcing rule** is `heavy_breakup_pending` at `$8128` plus an
**ungated** second attempt at `integration_update_enemy`, which bounds the
delay at **two frames** with no counter and no deadline compare — the same
shape as the Light's `BREAKUP_PENDING` branch.

**Not gated, on either return:** the kill, its score, its sound and the COLBK
flash. `resolve_enemy_damage` does all four on the kill frame whichever way
the claim answers.

**Collisionless** (owner decision Q-2, plan §7.6). Contact damage lives in
`entity_collide_player`, which walks the **interactive** entity pool
(`ENTITY_*`); the fragments are in the `EFFECT_*` pool, which no collision path
reads. A dying Heavy's fragments cannot hurt the player.

**Where the retry hook went, and why not where the plan said.** Plan §7.3 put
the ungated second attempt inside `update_enemy`. `update_enemy` is in
`BROADSIDE`, whose free tail is **3 B**, and the smallest inline form of the
retry is 8; it overflowed by 10 on the first attempt. It went instead to
`integration_update_enemy` in `CODE`, which is `update_enemy`'s only caller and
has **already established that a Heavy exists** before it asks. That is
strictly better than the plan's site for the audit: on a Light-swarm frame —
where every binding row of the whole replay set is — `ENEMY_ACTIVE` is zero,
the existing early branch is taken and the break-up costs **0 cycles**. The
test itself lives in `PICKUP_CODE`, so the resident site spends three bytes of
`jsr` and the seven-byte `integration_update_enemy_pad` gives them back: every
later `CODE` entry keeps the address it had.

### Bytes (MEASURED at the candidate)

| Piece | Home | Bytes | Tail after |
| --- | --- | ---: | ---: |
| `heavy_death_feedback` `$8A7B`, `heavy_breakup_retry` `$8A84`, `heavy_spawn_breakup` `$8A8A`, `heavy_breakup_offset_index` `$8ADE`, `heavy_breakup_offsets` `$8AE1-$8AF4` | pickup stream fill `PICKUP_CODE` | **122** | 236 → **114 B** |
| `enemy_c_heavy_breakup_claim` | `HYBRID_C_ARENA` | **26** | 114 → **88 B** (744 / 832) |
| `heavy_breakup_pending` | `HYBRID_HEAVY_BREAKUP` `$8128`, own segment, named ld65 asserts | **1** | unowned gap 24 → **23 B** (`$8129-$813F`) |
| `lifecycle_c_init`'s clear | `HYBRID_C_EXT` composite | **3** | 880 → **883 B**, extension-window tail 19 → **16 B** |
| `jsr heavy_breakup_retry` | resident `CODE` | **+3, −3** | `integration_update_enemy_pad` 7 → **4 B**; **net 0** |

`HYBRID_C_WINDOW` is **unchanged at 801 B**: dropping `static` from
`light_take_deferrable_token` so the arena can call it costs nothing, because
the gate was already a real function with two callers. Code window tail still
**27 B**, `BROADSIDE` tail still **3 B**, `ENTITY_CODE` tail still **5 B**.

**Re-cost against the plan's Bomber-only ~90 B.** The plan costed variant 2 at
~90 B for the Bomber alone. The delta to **149 B** is: the second archetype's
offset table and the 3-byte index (**+13**); a standalone five-cell fill loop
rather than a flag inside `spawn_breakup_effects_at`, chosen so the **debris
hot path is not touched at all** (**+~35**); and the retry's indirection
through `PICKUP_CODE` to keep the resident segment size-neutral.

### Cycles

| Where | Cost |
| --- | --- |
| Kill frame | **+~20** — the claim and its branch, on a frame that already pays score, sound, erase and `HITCLR` |
| Spawn frame | **~1,100** MEASURED-ESTIMATE, against the 1,063 `light_spawn_breakup` costs through the same call chain; the delta is the two extra indexed loads per cell |
| Each of the **30 frames** the fragments then live | the full five-slot pool walk — `entity_effects_erase`, `update_transient_effects`, `entity_effects_render`. **Not free.** See the correction below |
| Every frame with a Heavy alive, nothing pending | **+19** — `jsr`/`rts` plus one load and one branch |
| Every frame with **no** Heavy | **0** — the existing `ENEMY_ACTIVE` gate at `integration_update_enemy` is taken first |

**CORRECTION to plan §7.4's "+0 new per frame while the fragments live."** That
figure is right about the **peak** and wrong about these replays. It reasoned
that the pool walk "is already represented in the binding set by
`debris-effects-2-sweep-fire4`" — true of a frame that already carries a debris
cluster, because the pool holds one break-up and the second wipes the first.
But on a frame where the pool was **empty**, a Heavy break-up makes the walk
happen where it did not, for 30 frames after **every** Heavy death. That is
what the audit measured, and it is the dominant term, not the spawn frame.

**Where the cost lands, MEASURED.** The admission rule holds — **Heavy and
swarm never coexist**, so no Heavy break-up can occur on a Light-swarm frame —
but that is not what protects the binding row here, because the binding row is
not a swarm row. Traced on `director-complete-2-natural-sweep-fire0`, the worst
row of the whole set: a Heavy dies at **frame 6,604** (`enemy_explosion_timer`
24, effect mask `$1F`, count 5), its fragments live their 30 frames through
**6,628**, and **frame 6,629** — the sector-completion frame, which already
does the most pre-fence work of the replay — now also erases four fragment
cells before the pool expires. That is the −1,006 cycles below.

### Tests

`tests/heavy-breakup.test.mjs`, eight tests, all **A/B'd RED** against a clean
build of the tree without the change:

| test | proves |
| --- | --- |
| a Raider / a Bomber kill breaks the hull up into its own fragment spread | the five cells land at that archetype's table offsets from the captured anchor, with the existing glyphs |
| a Raider / a Bomber kill reaches its fragments within two frames | the bound, under the shipped token budget and whatever the scroll cadence is doing |
| the two archetypes differ only by their spread, and the Bomber's is wider | one implementation, two tables; each spread crosses at least three character cells |
| a rotate-frame kill defers, and the deferred break-up lands on the very next frame | the rotate gate, then the forcing rule with the budget poked to zero — which refuses every gated claim there is |
| the kill frame keeps its score, its sound and its COLBK flash | measured on the DEFERRING frame, the one that could lose them |
| no break-up fragment can ever damage the player | owner decision Q-2, with a full cluster sitting on the player for eight frames |

**Two frozen pins re-recorded deliberately**, both the tripwires that exist to
make a new token consumer get reviewed, and the owner reviewed this one:
`tests/hybrid-lifecycle.test.mjs`'s `_light_take_token` call-site list (four
sites → **five**, two deferrable → **three**) and the extension composite
(880 → **883 B**). `scripts/runtime-cycles.mjs`'s own replay invariant was
**inverted**: a Raider death must now either spawn its break-up or defer it,
where it previously had to leave the pool untouched.

### Gates — the branch as a whole (both commits)

The two commits were gated together at the end of the branch, on the **default**
build. XEX `9d401b21d5404eaedf2fdc5e8773394d2460958ec0dcf99d3616c19e58ce3906`,
ATR `aab9fec5148252faad97d43adf9b12d468043190325504177f2b718f72a97c52`.

**PAL timing audit — the full set, 73 replays (65 in the default run + 8
mode-gated), 0 distinct miss events, 0 rows over the hard gate.** Boot smoke
**8/8**. Measured DMA-on maximum **31,216** cycles, physical headroom **4,352**,
deadline overruns **0**, missed frames **0**.

**The worst fence margin is 1,985 → 979 cycles**, and the whole drop is the
Heavy break-up's standing cost. Every row below is A/B'd against a clean build
of `main` at `8a4fb1b` in its own worktree, same emulator, same procedure:

| replay | `main` margin | branch margin | delta | rows over the 31,200 target |
| --- | ---: | ---: | ---: | --- |
| `director-complete-2-natural-sweep-fire0` f6,629 | 1,985 | **979** | **−1,006** | 0 → 0 |
| `debris-effects-2-sweep-fire4` f4,189 | 3,737 | **1,381** | **−2,356** | 0 → **2** |
| `director-complete-1-natural-sweep-fire0` f3,457 | 2,985 | **1,837** | **−1,148** | 0 → 0 |
| `2-evasive-fire1` f31 | 4,945 | 2,040 | −2,905 | 0 → 0 |
| `capital-muzzle-ring-2-sweep-fire4` | 4,835 | 2,769 | −2,066 | 0 → **2** |

Those three "rows over target" figures are rows over the **31,200-cycle
target**, not over the **32,568 hard gate**: `>hard` is **0** on every one of
the 73 replays, as is `missed_frames`. Rows over target are not new to the set
(`raider-remnant-rapid` 2, `raider-remnant-spread` 1 and
`debris-gate-capital-muzzle-ring` 2 are all unchanged from `main`).

**This is a real cost and the owner should see the levers.** The work is
delivered as specified — variant 2, both archetypes, the owner's fragment
lifetime — and these are the compliant alternatives if 979 is too little slack:

| option | player-visible effect | cost | risk |
| --- | --- | --- | --- |
| **A — ship as is** | the break-up the owner asked for | 0 further bytes | worst margin 979 of the line-238 fence, 0 miss events across 73 replays |
| **B — shorten the Heavy fragment lifetime** 30 → 15 frames | the break-up is half as long; the 24-frame COLBK/lifecycle hold then outlasts it | **~2 B** — one immediate operand, a Heavy-only timer constant instead of the shared `EFFECT_DEBRIS_FRAGMENT_TIMER_LOAD` | halves the standing window, which is the dominant term; nothing else changes |
| **C — four cells instead of five**, dropping the core | no centre flash, corners only | ~10 B and a shorter table | ~20 % of the standing cost; weakens the read the owner asked for |

**Release gate green on the default build.** The runtime evidence was
regenerated once, at the end of the branch, as this branch's own change —
`build:candidate` → `runtime:wall-trace` → `build`, one unbroken default run,
**65/65 sessions**. The recorded-failure list is **exactly identical**: 40
recorded, **0 new and 0 disappeared**, `gate.timing_and_dli_passed` true.
`tests/runtime-evidence-binding.test.mjs` green.

### What the native harness needed, and why — four changes, no assertion weakened

Both features changed things the native gate observes, and the owner's rule for
behavioural blockers (2026-09-21) was applied to each: MEASURE the class first,
then handle it only as that class allows.

**1. The hull-transient ownership model gained a FIFTH writer (a narrowing).**
`capital-muzzle-ring-2-sweep-fire4` frames 3,811-3,812 failed "observed a stale
muzzle/flash code or invalid derived pointer": muzzle 1's cell held `$F7`, the
inverse fragment glyph `EFFECT_FRAGMENT_GLYPH_BASE|$80` that the dark fade
uses. A break-up cell standing on a tracked muzzle is the **same shape as
writer 4**, the live fighter projectile — the slot saves the covered cell into
`EFFECT_BACKING0` before it draws and returns it when the cell expires, so the
muzzle glyph is occluded for those frames, not lost — and the model simply did
not know about it, exactly as it did not know about writer 3 (the launch flash)
before. `dftrace_effect_occludes` in `scripts/atari800-wall-trace.h` emits
`muzzle{N}_effect` as presence, never history: 1 only while some effect slot's
OWN published screen pointer still equals that muzzle pointer **and** the cell
still holds an effect-bank glyph. The assertion is unchanged.

**2. A weapon-pickup coverage session was ADDED (class (a), stale scenario).**
Making a debris shot kill a qualified kill moved the capsule cadence, which is
what it was for. MEASURED: on a clean `main` build the difficulty-2 showcase
replay collected RAPID, SPREAD and SHIELD; on this branch a debris kill
completes the count ~100 frames earlier, that SPREAD capsule spawns at frame
1,956 and **the player dies at frame 1,963 before reaching it**, so the
three-step rotation never lands a Spread booster and the Spread Shot screenshot
clause stopped being satisfiable. Running the same replay longer does not help:
it reaches GAME OVER, MEASURED over 7,000 frames. So the set gains
`weapon-pickup-spread-0-hunt-fire4` — the same replay on EASY, where all three
booster states do appear — under its **own** trace kind, so every other
weapon-pickup clause still reads exactly the rows and exactly the captures the
difficulty-2 session produced before. The audited default run is 64 → **65**
sessions.

**3. The OPTION pause test moved from the `hunt` memory-integrity pair to the
`evasive` pair (class (a)).** The emulator arms that test only while the Spread
booster is active. MEASURED on this build: the `hunt` pair reaches booster
states 3 and 5 only, the `evasive` pair holds state 4 for 621 frames. The
assertion, the arming condition and the coverage it names are untouched; only
which replay of the same pair carries it changed. It now completes: pickup
timer frozen 450 → 450, engine timer 1 → 1, engine phase 0 → 0, 27 host frames.

**4. `spreadVolleyRows` reads the union instead of one replay (class (b), wrong
selection).** The predicate is unchanged; only the row set it reads is —
exactly the shape of the `activeCapsuleDuringBooster` correction already in that
file. It now reads the same `pickupModeRows` union the booster-mode coverage
clause beside it already read, plus the session added in (2). It still fails if
no replay anywhere executes a three-projectile Spread volley.

**Not one assertion was loosened, deleted or re-pinned to pass.**

**What the older Raider traces still cover.** `tests/entity-effects.test.mjs`'s
three `executeInterceptorBreakupTrace` tests keep passing, and truthfully: that
harness drives `update_enemy` directly rather than through
`integration_update_enemy`, and never runs `lifecycle_c_init`, so the token
budget is zero and the kill frame always defers. They therefore still prove the
**deferring half** — that the kill frame publishes nothing into the pool,
leaves an unrelated debris break-up alone, and costs no more than it did. The
spawning half, the bound and the geometry are `tests/heavy-breakup.test.mjs`.
A note in that file says so.

---

## Debris reward — `OWNER-SMOKE CANDIDATE` (2026-09-22)

Branch `feat/kill-rewards`, second commit. **Owner decision 2026-09-22:**
debris is hard to hit and tough, and that stays; the reward goes up.

**The score.** `DEBRIS_SCORE` `$05` → **`$25`** — twenty-five points, packed
BCD, difficulty-independent — **for a shot kill and a ram kill alike**. That
half needed no new code: the existing owner rule (2026-09-18) already routes
both player-caused destructions through one `add_debris_score`, so raising the
constant raises both. Debris now sits between the Interceptor (21) and the
Bomber (50) in the scoring table, which is what "hard to hit and tough" is
worth. The `.assert` and both `how-to-play` tables (EN and PL) carry the new
value.

**The capsule.** A debris **SHOT** kill now counts toward the weapon-pickup
capsule exactly like a qualified enemy kill; a **RAM** kill does not. The count
lives on the shot path, in the new `debris_shot_reward` (`PICKUP_CODE`,
`$8A84`, **25 B**), which `entity_debris_destroyed` reaches in place of its
direct `jsr add_debris_score` — so the resident `CODE` segment is size-neutral
and `debris_contact_destroyed` is untouched, which is exactly what makes a ram
kill not count. The one-capsule-at-a-time rule is the same idle-slot test
`resolve_enemy_damage` makes before its own call.

**The position.** A debris kill that completes the count spawns the capsule at
the **debris**. The spawn used to read `FIGHTER_EXPLOSION_X + ENEMY_SLOT` — the
Heavy's kill snapshot, which a debris kill never writes, so the capsule would
have landed wherever the last enemy died. It could not simply be made to write
that snapshot either: a Heavy break-up parked in `HEAVY_BREAKUP_PENDING` would
then spawn its fragments at the debris. So the debris entry passes its own X
and joins the enemy path at **`weapon_pickup_spawn_capsule_at`**, a new label
and nothing else — **zero bytes in `ENTITY_CODE`**, whose free tail is 1 B.
Everything after the counter is therefore shared: the `+4` centring (debris is
two cells wide, so that is its exact centre), the corridor clamp, the type
rotation and the pending timer. Only the four-instruction counter test is
repeated.

`weapon_pickup_count_incomplete` is a global label for a mechanical reason: the
new `weapon_pickup_spawn_capsule_at` above it fences the cheap `@locals` the
branch used to share with its exit.

**Nothing else changed.** Debris HP (three PlayerFighter hits), spawn rates,
contact damage and the one-capsule-at-a-time rule are all untouched, and
`tests/debris-score.test.mjs` pins that explicitly.

### Bytes

| Piece | Home | Bytes |
| --- | --- | ---: |
| `debris_shot_reward` `$8A84` | pickup stream fill `PICKUP_CODE` | **25** (tail 114 → **89 B**) |
| `weapon_pickup_spawn_capsule_at` `$9827` | `ENTITY_CODE` | **0** — a label; the segment's 5-B tail is untouched |
| `weapon_pickup_count_incomplete` `$9863` | `ENTITY_CODE` | **0** — a renamed label |
| `entity_debris_destroyed`'s retargeted `jsr` | resident `CODE` | **0** |

**Cycles.** MEASURED-ESTIMATE **~30** on a frame that has no capsule pending,
and only on the frame a shot destroys debris — a frame that already runs the
effect spawn, the Director release and the score add.

### Tests

`tests/debris-score.test.mjs`, six new tests plus four re-recorded ones. A/B'd
against a clean build of the tree without the change: **9 of 11 red there, 11
of 11 green here**.

| test | proves |
| --- | --- |
| a debris shot kill adds 25 points | the constant, through the executed path |
| a debris ram kill adds the same 25 points | the 2026-09-18 owner rule still holds at the new value |
| a debris SHOT kill counts toward the capsule and a RAM kill does not | the asymmetry the owner asked for |
| a debris kill that completes the count spawns the capsule at the debris X | the position, and that the Heavy kill snapshot stays untouched |
| the capsule is clamped into the entity corridor at both edges | the clamp is the enemy path's, unchanged, at both ends |
| nothing else about debris changed | HP, the non-lethal hit, and the one-capsule-at-a-time rule |

**Gates.** Both commits were gated together at the end of the branch: see
§"Gates — the branch as a whole" under "Heavy break-up" above. The capsule
cadence change is the reason three of the four native-harness scenario changes
recorded there were needed; none of them weakened an assertion.

**Four pins re-recorded deliberately, with the owner decision as the reason and
no other:** `DEBRIS_SCORE = $05` → `$25` in the source-shape assertion, the two
executed-trace score totals (`$0747` → `$0767`), and the `entity_debris_destroyed`
call-graph shape (`jsr add_debris_score` → `jsr debris_shot_reward`, with
`debris_shot_reward: jsr add_debris_score` pinned in its place, so
`add_debris_score` still has exactly two call sites).

---

## ADR-003 boot splash — cassette sound, fade, skip, blue ship — `OWNER-SMOKE CANDIDATE` (2026-09-22)

Branch `feat/splash-cassette` from `main` at `2b1f69b`.
`docs/plan-boot-splash-cassette.md` implemented in full. **The hold is
unchanged: 250 complete PAL frames, no I/O, `LOADER_DURATION_FRAMES = 250`, the
same one-decrement-per-frame counter the boot smoke's countdown proof reads.**

**What the splash now does.** POKEY channel 1 imitates a 600-baud Atari cassette
load, switching **per bit** on a VCOUNT-timed 12-cell frame (26 scanlines per
cell = exactly 600 baud), mark `AUDF1 = 5` / space `AUDF1 = 7`, bytes framed
start-0 / 8 data LSB-first / stop-1 behind two `$55` sync bytes. Over the last
75 frames one fraction fades both the volume (10 → 2 on frame 250, never to
silence) and the luminance of all six splash colour bytes, the two DLI zones
included, keeping every hue and reaching luminance 0 on frame 250. SPACE or FIRE
skips, read straight from `TRIG0` / `SKSTAT`+`KBCODE`, edge-triggered so an
input held from frame 1 never skips, taking the same exit path as frame 250 and
then waiting for release so the press cannot reach the menu. The capital ship is
allied blue `$8A`/`$80` — changed at the source in `loader-bitmap.json`, bitmap
bytes and packed size unchanged.

**Placement — MEASURED, and the one thing the plan did not foresee.** The blob
is **499 B** of code, tables and variables in a 512-B boot-only window at
`$0500-$06FF`, copied there by **both** stage-2 entries immediately after
`disable_basic_rom`. **Zero resident bytes.** Moving the hold loop and `loader_dli` out of MAIN freed exactly **56 B** of CODE. That slack is deliberately held as padding (`LOADER_SPLASH_CODE_SLACK`) rather than closed: letting it close slides every later CODE and RODATA address 56 bytes down, which changes which indexed reads cross a page and cost the heaviest gameplay frame 17 cycles (MEASURED 31,200 → 31,217, worst fence margin 1,985 → 1,959) for no gain. Pinned, CODE is `$117E` and RODATA starts at `$317E` exactly as before, and `build/broadside-runtime.bin` and `build/entity-code-runtime.bin` come out **byte-identical** to the previous build — only the loader area of the resident image differs (81 bytes). The 56 B stay available to whatever needs them next, against a re-measured baseline. The packed resident
suffix still shrinks (6,687 → 6,657 B), so the `$9B40` margin is not spent.

The blob rides at the **tail** of the initial block, behind every packed source,
so the measured addresses of the packed resident, starfield, A2 and ENTITY
streams — and the 91-byte margin the packed starfield keeps below the pickup
cold staging at `$4801` — do not move. Its two `lda abs,x` copy operands are
patched by `scripts/build.mjs` the way the other packed-source reads already
are.

Plan §6.5 assumed the bytes would fit. They did not: `scripts/chunk-loader.mjs`
caps the opt-in initial block at 105 sectors / 13,440 B, and at 13,102 B of
content plus a 12-B envelope only **326 B** were free — **186 B short**. Every
compliant alternative (a DFMC record to `$0500`, the `$A980` tail the owner
excluded) costs the same four sectors of SIO read, so the ceiling was raised
**105 → 107 sectors** and the cost measured rather than estimated:

| | baseline | now | band |
| --- | ---: | ---: | --- |
| initial block | 103 sectors | **107** | — |
| `xex_loader_frames` | 135 | **135** | +0 |
| `xex_menu_frames` | 392 | **392** | +0 |
| `atr_loader_frames` | 339 | **343** | +4, inside the +10 warn band |
| `atr_menu_frames` | 596 | **600** | +4, inside the +10 warn band |

`docs/boot-deadline-baseline.json` is **not** re-recorded. This envelope change
is owner-visible and is the one item of this candidate that is not purely a
consequence of the plan as written.

**Intactness proof.** The boot smoke checksums `$0500-$06FF` at the `start`
milestone against `build/boot-splash.bin`, and the blob's immutable tables and
code (`$0515-$06FF`) again at both loader milestones — so the ATR chunk load,
`unpack_resident_runtime` and every publisher that runs between them are proved
not to have written into the range. The variables at `$0500-$0514` are excluded
because the hold mutates them itself.

**Sound as data.** `assets/audio/boot-splash.json` → `scripts/boot-splash-assets.mjs`
→ `build/boot-splash.inc`. The generator asserts that the segment frames sum to
250, that the fade ends on the last hold frame, that the end volume is not
silence and that a `DATA` segment is long enough for its two sync bytes. The
owner retunes by ear by editing that file and rebuilding; no code change is
needed for any value in it. Growth axis: 2 B per segment, 13 B of window left.

**The intactness gate is proved red.** With a single injected
`lda #$FF / sta $0600` in `unpack_loader_bitmap` — one byte inside the range,
written between the copy and the hold — the boot smoke fails with
`xex-a5 splash blob at $515 changed to 2806190798 by frame 138`. Reverted.

**Evidence.** Boot smoke 8/8 on both media with the new splash gate (intactness,
per-bit AUDF1 switching, non-increasing volume to 2, allied-blue ship at the
second DLI, `AUDC1 = 0` at the teardown). `tests/boot-splash.test.mjs` 7/7 on
the JS `Nmos6502` with the blob installed at `$0500`, a cycle-derived VCOUNT and
both DLIs fired per frame; five of them verified red against `2b1f69b` first.
`tests/loader-screen.test.mjs` rebaselined for the blue ship and the DLI's
RAM-loaded colours; `tests/transport-enabler.test.mjs` rebaselined for the
107-sector ceiling. Every other frozen address is unchanged, the layout pin
above being why.

**Correction to the plan.** §8.2 asked for `AUDC1 = 0` on the first frontend
frame. Music v2 gives the menu theme POKEY channel 1 inside that same frame, so
that observation is not about the splash; the gate is taken at the teardown
instead — the instant the hold has blanked the display and no frontend code has
run. The frontend value is still reported, as an observation.

**Not done.** Plan §8.4's four native `--splash-skip-only` sessions (XEX/ATR ×
FIRE/SPACE with injected input) are **not** implemented. The skip is covered by
`tests/boot-splash.test.mjs` on the JS core — press, release, held-from-frame-1,
teardown ordering and the no-leak contract — and by a source-contract check on
`enter_frontend_state` / `frontend_input_poll`, but it has **no native
observation**. Owner smoke on real input is the first place a skip runs on
hardware.

---

## Roadmap 4.3 — resident direct-SIO sector reader — `OWNER-SMOKE CANDIDATE` (2026-09-20)

Owner decision W's reader exists, is transported on both media, and runs at
START GAME. Steps 1-4 of `plan-4.3-sector-reader.md`; steps 5-7 are open.

**What it is.** `src/hybrid/sector-reader.s`, its own link at `$A000`
(plan §4 `[C5]`), transported as the ninth DFMC record, RAW, direct-landing.
**1,466 B of 1,536; 70 B free.** Steps 1-7 of the plan are complete. Level buffer `$A600-$BBFF` (44 sectors),
BSS `$BC00-$BC14`, 2 B of zero page at `$A0`. START GAME reaches it through a
frozen vector table at `$A000`, an operand-only change that cost MAIN nothing:
`CODE` still ends `$3174` and `RODATA` `$3FF6`, exactly as before.

**Three corrections to the approved plan, measured not assumed.** A register
probe run before any reader code existed found three defects in plan §1.1 that
no automated gate would have caught. `SKCTL` is `$23`/`$33`, not a single
`$13` — `$13` clocks the output from the external clock, so the command frame
never reaches the wire and the reader would have returned `NO_DEVICE` on every
medium. The `SKSTAT` mask is `$A0`, not `$C0` — bit 6 is the *keyboard*
overrun. And the command frame needs the 750-1600 µs pre-frame delay that
§1.2 omitted. All three are folded into the plan in place and guarded by
tests. Evidence:
[diagnostics/sio-register-probe-2026-09-20.json](diagnostics/sio-register-probe-2026-09-20.json);
protocol facts with citations:
[diagnostics/sio-protocol-facts.md](diagnostics/sio-protocol-facts.md).

**MEASURED.** Transport 183 → **195 sectors**. ATR boot milestones
297/554 → **319/576** (+22 over two steps, inside the +50 band); XEX
milestones unmoved at 135/392. Boot smoke **8/8**. The figure that proves the
reader works end to end is the gameplay handoff: `gameplay_init` is frame
**3060 on ATR against 3053 on XEX**. That 7-frame difference *is* the
two-sector SIO read — the XEX carries the level image as a block and takes the
resident-skip path without touching SIO, the ATR reads it over the wire — and
it matches plan §1.6's ~3.8 frames/sector. Both media reach `game_state 6`,
which is reachable only if the read completed *and* the header validated,
since every failure class diverts to the failure screen instead. Three PAL
replays clean, 0 distinct miss events, max wall 30,375 cycles.

**The window budget is now the binding constraint.** The reader core measured
**682 B against a 300-360 B estimate** (plan §1.5 `[C4]`). With the display
driver, failure screen and an eight-line AI text pool, 70 B of the 1,536-B
area remain. **Sixteen AI lines do not fit** — they would need a further
304 B. Eight is decision O's v1 shape, so nothing is lost now, but a sixteen-
line pool needs the level buffer to shrink below 44 sectors, and that is an
owner decision.

**The read is gated, not inferred (step 6).** The boot smoke now compares the
image at `$A600` byte for byte against `build/level-1.bin` on every session and
counts what reached the wire: **XEX 0 command frames, ATR exactly 2 (one per
sector), 0 wire retries anywhere**, load window 7 frames on ATR and 0 on XEX.
Two negative controls confirm the gate is live — corrupting one byte of the
expected image fails it (the header still matched, so a header-only check would
not have), and breaking the resident-skip magic compare stops the XEX reaching
gameplay at all, which proves the XEX passes *because* of the skip rather than
because SIO happens to work with no disk. Evidence:
[diagnostics/sio-boot-smoke-gate-2026-09-20.json](diagnostics/sio-boot-smoke-gate-2026-09-20.json).

**Step 5:** `sector_c_drain_clear` extracted to the arena and exported as
`HYBRID_SECTOR_DRAIN_CLEAR`, so 4.9's level boundary reuses the capital entry's
drain test. Behaviour- and cycle-neutral: `2-sweep-fire4` replays to identical
numbers across the change. Arena 215 → 187 B free.

**What is NOT done.** Plan §8.3's in-emulator fault injection: there is no
`DFTRACE_SIO_CORRUPT_BYTE`, no `DFTRACE_SIO_FORCE_ERROR` and no stripped-XEX
flag. The reader's **success** path is gated end to end on both media; its
**failure** paths are gated in the 6502 harness only, and **the failure screen
has never been rendered in any automated run** — the owner's SIO2SD smoke will
be the first time a human sees it. The loader-mode animation is drawn but
unobserved; on a 2-sector level it steps twice, so it earns a gate when 4.6
lands a level big enough for the sweep to show. No hardware run: both
command-line hold windows and async receive against a real drive remain
unverified under decision R — see `hardware-testing.md` §11.

**Owner smoke.** XEX `ad06d6fb…b35205a9`, ATR `83d89fdb…d43fa18c`. See the
section's "what to look for" in the implementation report.

---

## Known open defects and open decisions

- **KNOWN DEBT — pre-release (owner, 2026-10-25):** full npm test on a3c8e47 has 81 pre-existing failures (list in docs/diagnostics/l1-audit-fixes-2026-10-24/test-results.json) — triage before v0.4.0 (stale validator vs real defect).

- **KNOWN DEBT — hull-style/steel region mapping (§BU.7):** hull style/steel
  use quarters of LEVEL_MAX_ID=16 (1–4 / 5–8 / 9–12 / 13–16), while boss
  regions, summary art and escort validation use three-level groups. With 12
  levels hull style 4 is absent and hull/boss regions disagree. Fix in **M4**:
  one levels-per-region constant drives boss region, enemy hull style, summary
  art region and steel; **3 for 1.0**, LEVEL_MAX_ID stays **16**.

- **KNOWN DEBT — stale end-of-fight validator, unchanged (§BT):** the
  combined pull test in `tests/boss-region-4.test.mjs` fails at its obsolete
  post-defeat chain, line 236: `routine $b49f did not return`. The same test
  fails at the identical assertion on baseline `6dae5a6`; the gravity colour
  fix does not change this debt. Evidence:
  [baseline/candidate comparison](diagnostics/citadel-gravity-color-2026-10-23/README.md).

- **KNOWN DEBT — before release (§BQ):** real 65XE PAL + SIO2SD verification
  of the post-fight read with active DLI strobe (~1.9 s on emulator) and the
  full breakup; regenerate stale binding/stage-2 release evidence in the full
  pre-release chain. Emulator owner smoke is accepted; these checks remain open.

- ~~**Technical debt (2026-10-18, owner decision §AZ): the boss banners' hardware smoke - NOT RUN on hardware - merged on emulator evidence 2026-10-18, owner decision; must be run before `v0.3.0`.**~~ — **CLEARED 2026-10-19 (journal §BC 1):** PASS on a real 65XE on `c977efe0` and the region-4 route `5e2888eb`. The original entry: [hardware-testing.md](hardware-testing.md) §39 on a real 65XE PAL with the SIO2SD, ATRs (SHA-256 prefixes) the whole game `13c950e0`, the boss routes R1 `f17bef23`, R2 `a788147b`, R3 `595e834d`, R4 `96956183`. §AY is not smoke-confirmed until it passes.

- ~~**Follow-up (licensing, 2026-10-01):** `scripts/package-release.mjs` builds the release zip without `LICENSE`, `LICENSE-ASSETS` and `THIRD_PARTY_NOTICES.md`; the zip should include all three.~~ — **FIXED** by M5-05 (`34e8c37`, journal §BC 5). GitHub releases ship the ATR alone, with both licences linked from the release notes.

- ~~BLOCKED: the runtime evidence cannot be regenerated, so the default build
  cannot link~~ — **CLOSED.** `docs/runtime-wall-trace.json` was regenerated on
  2026-09-21 (64/64 sessions, one unbroken run) and binds to the artifacts this
  tree builds; the `pickup_drawn_mask` guard that blocked the write is repointed
  at the missile plane, and the deadlock in the release gate itself is resolved
  by owner decision 1 below. `tests/runtime-evidence-binding.test.mjs` is
  **green**, and `npm test` runs on the default build. History and the seven
  classified blockers:
  [diagnostics/runtime-wall-trace-report-regeneration-blocked.md](diagnostics/runtime-wall-trace-report-regeneration-blocked.md)
  §11-§15.

- **`npm test` is red at HEAD, and has been before roadmap 4.3 started.**
  A/B-confirmed on 2026-09-20 at `e48335f` by stashing all local changes and
  rebuilding clean, so none of it belongs to 4.3. **The first of its four
  causes is gone as of 2026-09-21** — `node scripts/build.mjs --quiet` no longer
  throws, so the suite reaches the tests and the default-build baseline further
  down this file is the current failure list. The rest stand:
  - `tests/formats.test.mjs`: "resident compaction proof survives and Spread
    Shot leaves at least 64 source-owned bytes";
  - `tests/hybrid-c-arena.test.mjs`: "HYBRID_C_ARENA is one contiguous 832-B
    arena at `$7BD0-$7F0F`" and "the arena lands directly as its own DFMC
    record and is the only owner of its range" — the arena assertion reads
    `[562, 5]` against an expected `[558, 5]`, a 4-byte drift.

  These were symptoms of the **stale-report blocker**
  (`diagnostics/runtime-wall-trace-report-regeneration-blocked.md`), now closed:
  the committed evidence again binds to the artifacts the build produces, and the
  gate that notices runs. The working rule stands regardless — **A/B any failure
  against the default-build baseline below before calling it a regression**, or
  it will be attributed to whatever landed last.

  **RE-ENUMERATED 2026-09-21** against a clean `82c155b` export, built with
  `--candidate` and its `node_modules` linked, running the focused set of
  `plan-light-multiplicity.md` §5.5: the set is **11 failing tests in 6 files**,
  not four. **SUPERSEDED as the reference baseline 2026-09-21** — that figure is
  a focused set on a clean `82c155b` export and is kept only as the history of
  this A/B. The current reference baseline is the whole-suite A/B further down
  this file ("Full-suite failure baseline — the DEFAULT build, measured
  2026-09-21"): **110 failures on the default build**, against 118 on a
  candidate build at `d4f085c` and 117 at `be91d17`. `hybrid-c-arena` ×2 (the arena assertion reads `codeBytes` 535
  against an expected 504, and the DFMC record count 9 against 8),
  `entity-effects` ×3, `runtime-timing` ×3, `layout-d1` (13,196 against 13,113),
  `transport-layout-regression` and `formats`. Most are frozen budgets that
  drifted; the three `entity-effects` ones are not — they assert a Raider kill
  scores 16 where the build scores 0 on that harness path — but they read
  identically on the clean `82c155b` export, so they predate this branch too
  and are named here rather than folded into it.

- **ATR boot contract is proven in Atari800 only.** Owner decision A
  (2026-09-20) makes the disk boot without OPTION; it is an
  `OWNER-SMOKE CANDIDATE` and the SIO2SD checks listed in its section below —
  BASIC enabled with nothing held, OPTION still held, and RESET during
  gameplay not re-mapping the ROM — have not been run on hardware;
- PAL fence budget: **relieved but not closed by Option D.** With two Bombers
  live the worst death frame now sits **1,464 cycles** under the fence (it was
  466 after the death-frame deferral alone), so a death frame in which both
  Bombers also fire (~+1,090 harness cycles) no longer misses on the measured
  set. The remaining margin is still the binding constraint on 4.6 population:
  roadmap item 2 measures it before further Bomber or 4.6 content;
- intermittent purple artifact after a Raider, not reproduced
  deterministically (hypothesis only: a stale hostile pulse — if it now shows
  white/steel on the 4.4c candidate, that points to its source);
- Spread second capsule trace / final glyph reported in plan v4.12 §11, not
  re-verified since PairShot and the PMG capsule;
- debris known limitation: a cell yielded to a 25 Hz effect shows the effect's
  lower backing for the frame in which that effect expires (effects still
  publish mid-frame; measured once in 4,600 in-view frames);
- debris contact-kill inconsistency (recorded 2026-09-18, owner left as is):
  `entity_player_debris_overlap` releases the debris only when
  `apply_player_damage` actually sets `BROAD_DAMAGE_APPLIED`. While the player
  is not `PLAYER_ALIVE` (dying / respawning) or inside the post-hit
  `BROAD_DAMAGE_COOLDOWN`, the call is refused, so flying through debris in
  that window destroys nothing and — since the award now hangs off the same
  release — awards nothing either. An active Shield *does* set the flag, so a
  shielded contact destroys the debris, awards `DEBRIS_SCORE` and costs no
  hull, which is what the owner rule asks for. A lethal contact also still
  destroys full-HP (3 HP) debris outright rather than decrementing HP, so it
  awards the same `DEBRIS_SCORE` that three shots would. Both behaviours were
  explicitly left unchanged by the owner in the contact-score task. Enemy
  contact is unconditional by comparison — contact scoring and destruction do
  not depend on PlayerFighter damage, death or invulnerability, asserted by
  "contact scoring is independent of PlayerFighter damage, death, and
  invulnerability" in `tests/enemy-combat.test.mjs`. The asymmetry is the
  defect's shape: it is debris, not enemies, that survives the dying/respawn
  window. Carried in the backlog below;
- boot-smoke margin: **closed.** The old ATR menu deadline
  (190 + 2 × transport sectors) was met with 0 frames of margin at every
  candidate that measured it (`3838c00`; 4.5a and 4.5b — 4.5b's +6 B packed
  BROADSIDE alone missed it by one frame; a 239-B Heavy proof payload;
  4.5M-M2 177 sectors, menu 544 / deadline 544; 4.5M-M3 178 sectors, 546/546;
  4.5c Bomber 180 sectors, 550/550; the 4.5d WIP and the death-frame deferral
  182 sectors, 554/554), and a throwaway 832-B arena at 180 sectors landed one
  frame late at 551 vs 550. That zero margin was an artefact: the formula
  tracked its own growth, so the slack was zero by construction. Owner decision
  22 (2026-09-18) re-based it on the owner's real budget — the menu within
  60 s ≈ 3,000 PAL frames — and the restatement is **implemented at this HEAD**
  (2026-09-19): an absolute ceiling of 3,000 frames, a hard fail at
  baseline + 50 and a non-blocking warn at baseline + 10, with the baseline in
  the committed [boot-deadline-baseline.json](boot-deadline-baseline.json)
  (XEX **392**, ATR **554**, measured on `ecc9ceda…` at 182 transport
  sectors). The baseline is re-recorded deliberately, in the same commit that
  grows the transport on purpose, with the reason in the commit message. The
  gate is NOT deleted: a build that suddenly boots twice as slowly still fails
  it, and so does an unexplained loader/decode regression with no sector
  change, because the baseline does not move on its own. The boot harness
  horizon moved with it — the session now runs to frame 3,300 — so a boot at
  the ceiling is observable instead of nominal; details in
  [diagnostics/atr-boot-deadline-rebasing.md](diagnostics/atr-boot-deadline-rebasing.md)
  and in the implementation note under owner decision 22. Every per-candidate
  "menu N against deadline N" figure recorded further down this file is a
  historical measurement under the superseded formula;
- boot-smoke **loader** checkpoint: **re-based** (2026-09-20, owner decision,
  same shape as decision 22). Decision 22's survey found one formula site and
  missed this one: the boot smoke observed the loader raster at a hard-coded
  frame **300**, and the loader raster arrives at `start + stage-2 decode`, so
  that constant tracked the transport exactly as the menu formula had. At the
  measured ATR milestone **297** it had 3 frames of slack, and the first real
  record landed in the BASIC window (loader 297 → 299) would have tripped it
  and reported "the loader raster never came up". The checkpoint is now split
  in two, because it was doing two jobs with one number. The **timing** half is
  an explicit gate in decision 22's shape: `milestones.loader` against the same
  3,000-frame ceiling and a committed per-medium baseline (`xex_loader_frames`
  **135**, `atr_loader_frames` **297**) with the same +10 warn / +50 fail
  bands. The **state** half — loader DLIST, charset, DMACTL/NMIEN, VDSLST and
  the countdown — is observed at `loader + 3` and `loader + 53`, derived from
  the measured milestone in the same run, inside the 250-frame loader hold by
  construction. Self-tracking is correct there because that half no longer
  carries a budget. Two side effects: the old frame-250 snapshot fell *before*
  the ATR loader raster and its countdown check was silently skipped on both
  ATR sessions, which is now fixed and unconditional; and the countdown proof
  is exact (50 frames of timer across 50 PAL frames) instead of "strictly
  decreasing". Snapshots are now `1, loader+3, loader+53, 3050, 3300`;
- ~~**`docs/runtime-wall-trace.json` is stale and cannot be regenerated**~~ —
  **RESOLVED 2026-09-21. THE EVIDENCE IS WRITTEN**, the first regeneration
  since `d72dd6a`, 184 commits back. One unbroken default run,
  **64/64 sessions**, XEX `d667d88d…`. Full narrative:
  [diagnostics/runtime-wall-trace-report-regeneration-blocked.md](diagnostics/runtime-wall-trace-report-regeneration-blocked.md)
  §14; §1-§13 are the history of the eight superseded blockers.

  **The owner's rule for behavioural blockers (2026-09-21).** Every clause that
  stopped the write was MEASURED into (a) stale scenario, (b) wrong selection
  or (c) real failure BEFORE being touched, and handled only as its class
  allows. Seven clauses: **four (a), two (b), two (c)** (one clause counts in
  two classes below because its (a) cannot be extended cheaply and is recorded
  like a (c)). **Not one assertion was loosened, deleted or re-pinned.**

  | Clause | Class | Handling |
  | --- | --- | --- |
  | `lower-playfield` clamp | (a) | scenario extended 420 → 1,400 frames |
  | `lower-playfield` capital encounter | (a) | same extension; muzzle 917, BROADSIDE 919 |
  | `director-complete-*` BOSS_HANDOFF | (a) | trace-only held lives; clause unchanged |
  | `engine-*` A2-list first DLI | (a), not cheaply extendable | **recorded**, 24 entries |
  | `engine-xex-*` XEX/ATR parity | **(c)** | **recorded**, 12 entries |
  | booster release erase count | **(c)** | **recorded**, 1 entry |
  | capsule during active booster | (b) | selection corrected + negative control |
  | debris 3/5 cadence | (b) | harness model corrected + negative control |

  **THE DIRECTOR IS HEALTHY — this does not block 4.6.** The BOSS_HANDOFF
  clause was expected to be (b); measurement says (a). BOSS_HANDOFF (level-1
  event index 5, world row 3712) never executed because the fighter lost its
  last life first and GAME OVER runs `director_c_init`, resetting the world
  row on a ~2,400-frame cycle against the ~9,300 the handoff needs — no frame
  budget can outrun that. With `DFTRACE_HOLD_PLAYER_LIVES=3` (trace-only,
  env-gated, no production byte patched) all three difficulties execute
  BOSS_HANDOFF → DRAIN on the next frame → terminal COMPLETE holding to frame
  10,499: **d0 9377/9378/9379, d1 8319/8320/8330, d2 7543/7544/7567**, with 4,
  3 and 5 deaths survived. The clause is byte-for-byte unchanged.

  **Gameplay-difficulty signal for the owner (measured, not gated).** Same
  replay, `d72dd6a` (XEX rebuilt and byte-identical as `ab682d84…`) vs HEAD:
  first life lost **never** vs frame **2690**; GAME OVERs **none** vs **6337
  and 8713**; final `sector_state` **6 terminal** vs 3. A continuously-firing
  `sweep` bot (`fire0` holds FIRE from frame 1 — TRIG0 is 0 when pressed) took
  **zero** damage across 10,500 frames at `d72dd6a` and now dies out twice.
  The 184-commit range carries 4.4 Interceptor, 4.5b `BOMBER`, 4.5c Bomber and
  the hostile weapon visuals; it was not narrowed further.

  **The 40 recorded gate failures** (`gate.behavioural_clause_failures`) live in
  **one data file**, `docs/recorded-gate-failures.json`, each entry carrying its
  class and its measurement reference: 24 A2-select (a) + 12 XEX/ATR parity (c)
  + 3 pre-existing contact-raster + 1 booster release (c). `scripts/build.mjs`
  and `tests/runtime-evidence-binding.test.mjs` both read that one file through
  the same evaluator, so the release gate and the tripwire cannot disagree.
  `gate.passed` is **false** and that is correct — the evidence is a truthful
  description of the build, failures included.

- ~~`npm test` on the DEFAULT build cannot run — OWNER DECISION REQUIRED~~ —
  **RESOLVED 2026-09-21 by owner decision 1 (release gate semantics).** The
  default build passes when there is **no UNRECORDED gate failure** and
  `gate.timing_and_dli_passed` is true; `gate.passed` keeps its meaning (false
  while any failure is recorded) and is still published. The recorded list is one
  data file, `docs/recorded-gate-failures.json`, read by `scripts/build.mjs` and
  by the tripwire through the same evaluator in `scripts/runtime-evidence.mjs`,
  so neither duplicates it and neither can drift from the other. Proven through
  the real default build: it is refused on an injected unrecorded failure, on a
  silently cleared recorded one, on `timing_and_dli_passed: false` and on a
  `gate.passed` that contradicts the published list, and passes on the real
  report. Standing regression test `tests/release-gate-semantics.test.mjs`;
  evidence §15.1 and
  [diagnostics/release-gate-and-pin-conversion-injection-proof.md](diagnostics/release-gate-and-pin-conversion-injection-proof.md).

- **Full-suite failure baseline — the DEFAULT build, measured 2026-09-21.**
  `npm test` (`node scripts/build.mjs --quiet && node --test tests/*.test.mjs`)
  runs to completion on the **default target** for the first time since the
  evidence went stale. This is the reference baseline; the candidate-build
  figures it replaces are kept only as the A/B below.

  | | tests | pass | fail |
  | --- | --- | --- | --- |
  | candidate build at `d4f085c` (re-measured in a `git worktree`) | 737 | 616 | **118** |
  | **default build at HEAD** | **744** | **631** | **110** |

  `744 − 737 = 7` new tests, all of `tests/release-gate-semantics.test.mjs`, all
  passing. **110 failures, every one of them already on the `d4f085c` list —
  0 NEW.** Eight cleared: three by owner decision 2 (the converted pins) and
  decision 1 (the `gate.passed` meaning), and **five by the default target
  itself**, which fills in the measured manifest fields `--candidate` leaves
  `null` (`runtime-wall-trace` Spread Shot / debris visual polish / destructible
  debris, `runtime-timing` "measured DMA-on fields …", `enemy-roster`
  "compile-time review harness …"). Full classification: §15.3 of
  [diagnostics/runtime-wall-trace-report-regeneration-blocked.md](diagnostics/runtime-wall-trace-report-regeneration-blocked.md).

  The remaining 110 are pre-existing. Five are in
  `tests/runtime-wall-trace.test.mjs` and are stale pins of the same family as
  the five converted, each a different number (`a2_heads` 27 vs 22; coverage
  `[10, 10, true]` vs `[19, 13, false]`; the explosion `colpm1`/`colpm2` sets;
  the enemy-breakup five-slot path; no frame carrying a `cpu_dma_off_reference`);
  their disposition is the same owner call and is **not** in scope of this
  session. A large share of the rest are preview/showcase/manifest determinism
  tests. Running the suite regenerates tracked media
  (`docs/media/assets/*.png`, `docs/media/manifest.json`); those are restored
  with `git checkout` and are not part of this session's commits.

- ~~open owner decision: the packed STARFIELD correction gate~~ — **RESOLVED
  2026-09-21, owner-confirmed. The gate was not moved; the segment fitted by
  itself.** It stood 7 B over the 1,804-B two-stream correction gate from
  4.5M-M1 until Light multiplicity step 1b took the 31-byte
  `light_cell_resolve` block out of `STARFIELD` and into the Light kernel's own
  link. MEASURED: packed STARFIELD **1,811 → 1,780 B, 24 B under** the
  correction gate and 45 B under the 1,825-B hard staging limit.
  `tests/light-wingman.test.mjs` ("Light kernel placement…") passes for the
  first time since 4.5M-M1. The reviewed margin is untouched, so nothing about
  the gate itself needs re-reviewing;
- 4.5M-M1 owner-visible deviations from the task text (see the 4.5M-M1
  section): the boot-only GLUE hold moved `$8300 → $8100` so that stream B
  has a contiguous idle window, and each stream is bounded by one 960-B
  resident copy (B ≤ 960 B, not 1,032 B) because the table-driven boot copier
  is stage-2 overlay code that is gone by the time the deferred copies run;
- debris death-frame blink (found 2026-09-17, pre-existing mechanism): when a
  player PairShot was published over a debris cell and the player dies next
  frame, `apply_player_damage → erase_bullet` restores the shot's resolved
  (space) backing mid-frame and the debris returns only in the late window, so
  the cell scans blank for one frame. It fails `debris-gate-0-evasive-fire3` on
  the hostile-shot candidate (divergent replay); first-writer proof in
  [diagnostics/stage-2b2n-hostile-shot-emitter-independence.json](diagnostics/stage-2b2n-hostile-shot-emitter-independence.json).
  Seen again 2026-10-01 on the Spread-volley candidate:
  `debris-gate-capital-muzzle-ring-2-sweep-fire4`, 1 blank at host frame 4519,
  the frame after the player's final death. The replay is divergent, and no
  first-writer proof was made (owner: pre-existing). **Owner-accepted as a
  known low-severity issue, 2026-10-01** (recorded failures review §6 C1 and
  §10.1): one frame, during the player's own explosion; it stays recorded and
  no task is open;
- pre-existing native gate failures (identical on `2a67684`): the default
  wall-trace mode aborts at `weapon-pickup-contact-2-hunt-fire4` ("changed GTIA
  priority or the single erase/draw lifecycle") after 21 sessions, and
  `--raider-remnant-only` reports fewer main explosions than kills (139/141 at
  `2a67684`, 134/135 on the candidate). **Superseded as of 2026-09-19** for the
  first of those: the three pickup clauses are fixed, both pickup sessions
  pass, and the default-mode abort has moved to
  `capital-muzzle-ring-2-sweep-fire4`, and from there, once term 4e was taught
  its fourth writer, to `capital-contact-allied-medium` — see the
  `BLOCKED_CAPITAL_CONTACT_MODE_UNSET` entry above;
- test debt: the full `node --test tests/*.test.mjs` run keeps known stale
  failures — 115 at `b4b942e` (measured 2026-09-16 on a clean export, counting
  the owner's uncommitted `tests/booster-admission-diagnostic.test.mjs`) and
  the same 115 names at the Interceptor candidate, its 4.4b visual identity
  and the 4.4c weapon visuals; treat a new failure name as a regression signal.

---

## Accepted increments in this checkpoint — summary and evidence

### Pickup runtime visibility (P0)

Root cause was raster: the missile plane was erased just after the frame gate
and rewritten mid-frame, so ANTIC saw zeroes when the beam crossed the capsule
(0/16 rows at beam crossing). The plane is now erased and redrawn in the
post-playfield window after `wait_frame_at_line $77`; each booster carries its
own capsule silhouette again. The earlier native gate used a `& $F0` mask that
inspected only half of the fifth-player missile bits. Owner decision 12 (solid
fifth-player PMG design) is unchanged. Evidence:
[diagnostics/stage-2b2d-pickup-raster-invisibility.json](diagnostics/stage-2b2d-pickup-raster-invisibility.json),
[diagnostics/stage-2b2e-pickup-capsule-silhouettes.json](diagnostics/stage-2b2e-pickup-capsule-silhouettes.json).

### Step 4.3 Stage 1 — reusable resident capacity

Option D = A + C1. C1 removed dead ENTITY_CODE (39 B). A moved the boot-only
GLUE hold from `$8600` to `$8300` and turned the former hold into the C area
`HYBRID_C_SECTOR_RAM` `$8602-$86F9` (248 B), carrying the five `sector_c_*`
functions (240 B) as a second LZ stream of the pickup/collision DFMC record
(8/8 records, 142 B manifest unchanged). The native write-watch
(`scripts/capacity-window-watch.mjs` — a **manually invoked proof tool**, not a
standing gate: it is referenced by nothing in `package.json`,
`scripts/build.mjs`, `scripts/runtime-wall-trace.mjs` or `tests/`, and it ran
once for this step) passed on XEX and ATR. Startup costs
+8,463 cycles once. Evidence:
[diagnostics/stage-2b2f-resident-capacity-glue-window.json](diagnostics/stage-2b2f-resident-capacity-glue-window.json);
the owner's post-capital debris observation was A/B-cleared as `PREEXISTING`:
[diagnostics/stage-2b2f-step43-post-capital-debris-ab.json](diagnostics/stage-2b2f-step43-post-capital-debris-ab.json).

### Debris late publication — exact ownership

Fighter OPEN: debris erase and render run adjacently inside the post-playfield
window, between the Light erase and the Light render. Capital frames: right
after the entity update, in the vertical blank, after every transient restore
and before every transient capture. The erase restores a cell only while it
still holds the published code; the render leaves a cell a rendered effect
owns to the effect; the recycled bottom ring row republishes the debris for the
frame that rotates it. `LIGHT_CODE` 133 → 203 B; PAL max 29,217 → 29,258
cycles. Native final-framebuffer gate (`node scripts/runtime-wall-trace.mjs
--debris-gate-only`) on three natural replays: 0 blank, 0 partial, 0
transitions, first visible Y 24 in capital and post-capital phases (pre-fix
`0-neutral-fire0` post-capital: 549 blank of 1,028 in view). Evidence:
[diagnostics/stage-2b2g-debris-late-publication.json](diagnostics/stage-2b2g-debris-late-publication.json).

---

## Interceptor (plan step 4.4) — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18, `0a90c1c`)

Not accepted until the owner smokes it. Built on the accepted `b4b942e`; the
2026-09-16 `BLOCKED_PLACEMENT` attempt is superseded.

**Design (owner decision 18).** Third `EnemyArchetype` (byte offset 24): HP 1,
pursuit movement 2, fire policy 3 (since 4.4c a single `LASER` bolt, then
56/44/32 frames EASY/MEDIUM/HARD; originally a 2-shot double-tap), character
2x1 renderer, score `$15`,
Director value 1. It has no leader: it enters at X 124, Y 0, descends 2 lines
per frame and, every other frame, steps one 4-HPOS cell toward
`player_x & $FC`, clamped to 48-200. It retires at Y 232 or outside the fighter
sector, exactly like the Wingman. No P1/P2, PMG, renderer, publication,
collision, Director or capacity change.

**Selection contract.** The single Light slot is explicitly
archetype-selectable (`Wingman OR Interceptor`) through the C-owned byte
`light_archetype_offset` (12 or 24). The Light admission in
`enemy_c_spawn_raiders` and `enemy_c_light_tick` only read it; the rejected
per-admission alternation of `32f2c20` is removed. Its only writer is the
separate, labelled **provisional** schedule `encounter_light_schedule_advance()`
— table `{WINGMAN, INTERCEPTOR}` indexed by `encounter_light_index` — called
only when the slot is free, so a fresh game shows Wingman, Interceptor,
Wingman… Roadmap 4.6 replaces it. Schedule index finding: no existing state
qualifies — `STATE_EVENT_INDEX` advances once per Director event (including
deferral expiry and boss handoff), not once per Light admission, and a busy
slot skips admission, so it cannot index the table without changing meaning;
the accepted 1 B counter at `$8119` (`HYBRID_ENCOUNTER_STATE`, reset in
`lifecycle_c_init`) is used. ASM changes are limited to the
`light_archetype_offset` ABI equate, `ldx LIGHT_ARCHETYPE_OFFSET` in
`light_destroyed` and `adc LIGHT_SCORE_BCD,x` in the unchanged 17 B pad.

**Placement (measured, `b4b942e` → candidate).**

| Metric | Before | After |
| --- | ---: | ---: |
| `ENEMY_ARCHETYPE_DATA` (3 records + 2 B schedule table) | 24 B `$8C7D-$8C94` | 38 B `$8C7D-$8CA2` |
| `HYBRID_C_EXT` C | 485 B `$8C95-$8E79` | 635 B `$8CA3-$8F1D` |
| `LIGHT_CODE` (unchanged size) | 203 B `$8E7A-$8F44` | 203 B `$8F1E-$8FE8` |
| Extension record raw / packed (limit 960) | 712 / 636 B | 876 / 785 B |
| **Free `HYBRID_C_EXT` tail** | 187 B | **23 B `$8FE9-$8FFF`** |
| `LIGHT_RESIDENT` | 226 B | 229 B `$8776-$885A` |
| `PICKUP_CODE` (unchanged size, 769 B) | `$8858-$8B58` | `$885B-$8B5B` |
| Pickup stream fill / pickup record of 1,277 B cold | 14 B / 1,158 B | 11 B / 1,161 B |
| `HYBRID_LIGHT_STATE` | `$8100-$810B` | `$8100-$810F` |
| Provisional schedule counter | — | `$8119` (1 B) |
| Simultaneous / safe residency | 19,295 / 2,892 B | 19,459 / 2,728 B |
| cc65 CODE / RODATA; C stack / new ZP | 1,233 / 182 B; 0 / 0 | 1,383 / 196 B; 0 / 0 |

Physical resident code/data +167 B, BSS +5 B, in previously unowned RAM;
reserved envelopes unchanged; reusable free capacity −164 B extension tail and
−3 B pickup fill. The extension record grows from 6 to 7 ATR sectors
(166-172), moving the RNG record to sector 173. The **23 B extension tail is
scarce remaining capacity**: above the 16 B owner floor, but the next
archetype or C growth needs a placement decision. Linked runtime (17,470 B) and
packed STARFIELD (1,805 B) are unchanged. The cc65 stack/helper audit passes.

**CPU (measured).** Ten `runtime-wall-trace` baseline replays, native PAL, on
both `b4b942e` and the candidate: 0 missed frames, 0 extra VBI, 0 DLI errors in
all 20. Candidate worst maximum 29,918 cycles (`2-sweep-fire4`; target headroom
1,282, hard-gate headroom 2,650) against 29,697 for `b4b942e`
(`2-sweep-fire6`); `2-evasive-fire3` 29,258 → 29,605. Replays diverge after the
first Light admission, so per-session deltas (−259 to +831) mix gameplay
divergence with cost. Isolated C cost (6502 harness, HARD): Light tick worst
case 127 → 173 cycles for the Wingman and 182 for the Interceptor (firing
frame), formation admission 88 → 174 cycles once per formation; the score path
adds one `ldx` (3 cycles). A native Light-slot probe
(`DFTRACE_LIGHT_OUTPUT`, opt-in, no emulated cost) shows an Interceptor alive
in all ten candidate replays (1-3 lives each, lateral pursuit observed).

**Native gates.** `--boot-smoke-only`: 4 XEX/ATR cold-start sessions pass.
`--debris-gate-only` on the three natural replays: PASS — 0 blank, 0 partial,
0 disappearances, first visible Y 24 in capital and post-capital phases, 0
publications inside the scanned playfield, 0 missed frames; maxima 30,098 /
30,406 / 30,050 cycles against 30,008 / 29,764 / 30,022 for `b4b942e` on the
same (diverging) replays, all under the 31,200 target.

**Tests.** New `tests/light-interceptor.test.mjs` (13): selection contract, no
toggle source contract, provisional schedule order, admission per difficulty,
descent and retirement, pursuit clamp and alignment, independence from Heavy
slot 0, double-tap cadence, visibility and dying gates, 15-point kill and
fighter-only retirement, placement contract, no PMG. Updated:
`light-wingman` (third record, explicit Wingman re-admission),
`hybrid-lifecycle` (extension 876 B, the two static helper calls in the
generated-C audit), `enemy-combat` (union syntax), `source-contracts`. Full
suite: 626 tests, 115 failing, the identical failure-name set to `b4b942e`
(613 tests, 115 failing).

Candidate XEX `01a6ae07…`, owner-smoke copy in
`build/owner-smoke/light-interceptor-01a6ae07/`. Evidence:
[diagnostics/stage-2b2h-light-interceptor.json](diagnostics/stage-2b2h-light-interceptor.json);
superseded blocked-experiment evidence:
[diagnostics/stage-2b2c-interceptor-blocked-placement.json](diagnostics/stage-2b2c-interceptor-blocked-placement.json).

---

### 4.4b Interceptor visual identity (owner decision A+C) — **OWNER-ACCEPTED**

ASM publication data only; C, records, codes, erase/render, backing, collision,
PMG, DLI/palette and the PairShot renderer are unchanged (a distinct
Interceptor projectile is deferred to 4.5).

- **Art.** A new 16-byte Interceptor table (owner-approved X/quad silhouette,
  candidate A: steel `COLPF1` arms, red `COLPF3` corner rotor pods, white
  `COLPF0` hub) follows the
  unchanged Wingman table; both moved from `LIGHT_RESIDENT` to the ENTITY_CODE
  tail, `$9D31-$9D50`, contiguous in one page (link-time asserts).
- **Selection.** `light_update` reads source end 15 (Wingman) or 31
  (Interceptor) by comparing `light_archetype_offset` with the ASM equate
  `LIGHT_OFFSET_INTERCEPTOR = 24`, which `source-contracts` cross-checks with
  `ENEMY_ARCHETYPE_OFFSET(ENEMY_ARCHETYPE_INTERCEPTOR)`; it still writes glyphs
  120/121 with codes `120|$80`/`121|$80`.
- **Placement (measured, `c1c106e` → candidate).** ENTITY_CODE 3,121 → 3,153 B
  (packed 2,701 → 2,733 B); **ENTITY_CODE free tail 45 → 13 B**;
  `LIGHT_RESIDENT` 229 → 225 B; pickup stream fill 11 → 15 B; pickup record
  1,161 → 1,157 B; ENTITY_CODE staging-to-BROADSIDE margin 107 → 75 B; linked
  runtime 17,470 → 17,502 B; simultaneous / safe residency 19,459 / 2,728 →
  19,491 / 2,696 B; **initial boot envelope 44 → 12 B**, the 12 B minimum at an
  unchanged sector count. `HYBRID_C_EXT` tail (23 B) and packed STARFIELD
  (1,805 B) unchanged. Both scarce margins are recorded, not gates.
- **CPU (measured).** 6502 harness, `light_update` with a live Light: Wingman
  472 → 515 cycles (+43), Interceptor 437 → 481 (+44; it previously installed
  the Wingman art). Native PAL, candidate: `2-sweep-fire4` 29,918,
  `2-sweep-fire6` 29,705, `2-neutral-fire0` 29,847, `2-evasive-fire3` 29,624
  cycles; 0 missed frames, 0 extra VBI, 0 DLI ordering errors; the
  `DFTRACE_LIGHT_OUTPUT` probe shows an Interceptor alive in all four (1-2
  lives, lateral pursuit in three). Worst candidate maximum 30,406 cycles
  (`debris-gate-0-neutral-fire0`), under the 31,200 target.
- **Native gates.** `--boot-smoke-only`: 4 XEX/ATR cold starts pass.
  `--debris-gate-only`: PASS on the three natural replays — 0 blank, 0 partial,
  0 disappearances, first visible Y 24 in capital and post-capital phases,
  0 missed frames; maxima 30,101 / 30,406 / 30,050 cycles.
- **Tests.** `light-wingman` (glyph 120/121 bytes via `light_update` for
  offsets 12 and 24, table contiguity), `light-interceptor` (placement
  numbers), `source-contracts` (offset cross-check). Harness defect fixed:
  `scripts/debris-destruction-runtime.mjs` now clears the whole Light state
  `$8100-$810F`, as `lifecycle_c_init` does; boot-staging residue there had
  decoded to a phantom live Light that took 6 of the 745 reproducer PairShots
  once ENTITY_CODE grew. The reproducer is 745/745 with 0 remnants on both
  `c1c106e` and the candidate. Full suite: 628 tests, 115 failing, the
  identical failure-name set to `c1c106e` (626 tests, 115 failing).

Candidate XEX `3adc3954…`, owner-smoke copy in
`build/owner-smoke/interceptor-visual-3adc3954/`.

---

### 4.4c Hostile weapon visuals (owner decision 19) — **OWNER-ACCEPTED**

Projectile colour and shape belong to `weapon_class`, not to the emitter's hull
colour. C picks the class and cadence; ASM publishes it.

- **Classes.** `ENEMY_WEAPON_RED_PAIRSHOT` is renamed `ENEMY_WEAPON_PULSE = 1`
  (Raider, Wingman); `ENEMY_WEAPON_LASER = 2` (Interceptor); 3 is reserved for
  the Bomber. The ids are mirrored in `src/main.s` and cross-checked by
  `source-contracts`.
- **Per-slot class, 0 B RAM.** Hostile ACTIVE = owner bits 0-2 |
  `weapon_class << 3`. The Raider emitter uses constant `ora`/`eor`, and the
  cursor stays 0/1. `enemy_c_light_tick` returns the record's class (≥ 1) on
  fire, and `light_update` shifts it into ACTIVE.
- **Publication.** `hostile_projectile_screen_code` (BROADSIDE) returns
  `(89 + class + (X & 2 ? 10 : 0)) | $80`, so PULSE publishes `$DA/$E4`
  (unchanged codes) and LASER `$DB/$E5`. The resolver range check is
  `$DA`..`$E5`. The table-driven builder writes glyphs 90+ and 100+ from the
  authored `hostileWeaponVisuals` in `assets/graphics/fighter-weapons.json`,
  validated by `scripts/fighter-weapons.mjs` (high nibble only, no `%11`
  pixels).
  - PULSE: white/steel tracer `$00,$A0,$50,$00,$00,$A0,$50,$00`.
  - LASER: thin 1-HPOS bolt `$20,$20,$20,$10,$10,$10,$10,$00`.
  - Unchanged: `GAMEPLAY_COLPF3`, speed, hitbox, lifetime, PMG, DLI, collision.
- **Interceptor cadence (C data).** Burst 1, interval 0, post 56/44/32. Fire
  ticks per pass: EASY 57; MEDIUM 45, 90; HARD 33, 66, 99 (1 / 2 / 3 shots).
  Raider and Wingman cadences are unchanged.
- **Trace header.** The `scripts/atari800-wall-trace.h` hostile code range now
  ends at `$E5`, so native classifiers see the LASER bolt.

**Placement (measured, `0c90d53` → candidate).**

| Metric | Before | After |
| --- | ---: | ---: |
| `HYBRID_C_EXT` C | 635 B | 637 B `$8CA3-$8F1F` |
| Free `HYBRID_C_EXT` tail | 23 B | **21 B** `$8FEB-$8FFF` (floor 16 B) |
| Extension record raw / packed | 876 / 785 B | 878 / 786 B |
| `LIGHT_RESIDENT` | 225 B | 229 B `$8776-$885A` |
| Pickup stream fill / pickup record | 15 / 1,157 B | 11 / 1,161 B |
| ENTITY_CODE raw / packed | 3,153 / 2,733 B | 3,153 / 2,727 B |
| Initial boot envelope | 12 B | 18 B |
| BROADSIDE raw / packed | 6,650 / 5,659 B | 6,650 / 5,662 B |
| Simultaneous / safe residency | 19,491 / 2,696 B | 19,493 / 2,694 B |

- **ENTITY_CODE.** The renderer's hostile-code block shrank from 16 B to 5 B.
  The 11 B saved land in the `.align $100` pad before `$9400`, so the tail is
  still 13 B.
- **BROADSIDE.** The 70 B builder slot keeps its size and address (19 B
  builder, 16 B table, 23 B helper, 12 B pad), because
  `free_broadside_slot = $76A7` is a fixed integration address. The pad holds
  the Bomber's 8 B glyph row without moving anything. §6 estimated −12 B here;
  the fixed address turns that into a pad.
- **Unchanged.** Linked runtime 17,502 B, packed STARFIELD 1,805 B, RAM, ZP,
  PMG, DLI and charset ranges.

**CPU (measured).**

- **6502 harness.**
  - `render_fighter_projectile_overlays` with 5 hostile slots: 1,056 → 1,186
    cycles (+26 per slot; §6 estimate +27).
  - Firing frame: Wingman `enemy_c_light_tick` 173 → 179 and `light_update`
    647 → 662.
  - Interceptor firing tick 147 → 163 and `light_update` 622 → 647. Burst 1
    now takes the reload branch.
- **Native PAL, 4 baseline replays.** 0 missed frames, 0 extra VBI, 0 DLI
  ordering errors.

  | Replay | Max cycles |
  | --- | ---: |
  | `2-sweep-fire4` | 29,814 |
  | `2-sweep-fire6` | 29,856 |
  | `2-neutral-fire0` | 29,641 |
  | `2-evasive-fire3` | 29,522 |

  The `DFTRACE_LIGHT_OUTPUT` probe shows an Interceptor alive in all four
  replays (1-2 lives) and firing its HARD bolts.
- **Worst candidate maximum.** 30,436 cycles (`debris-gate-0-neutral-fire0`),
  under the 31,200 target.

**Native gates.**

- `--prepare --boot-smoke-only`: 4 XEX/ATR cold starts pass.
- `--debris-gate-only`: PASS on the three natural replays.
  - 0 blank, 0 disappearances, first visible Y 24 in capital and post-capital
    phases.
  - 0 publications inside the scanned playfield, 0 missed frames.
  - Maxima: 30,232 / 30,436 / 30,207 cycles.

**Tests.**

- **Updated.**
  - `fighter-weapons`: assembled builder against the authored model, exact
    builder bytes, screen-code mapping, renderer, helper and resolver contracts.
  - `light-interceptor`: single-bolt ticks, tick return 2, placement numbers.
  - `light-wingman`: Interceptor record, emit ACTIVE `$0E`.
  - `raider-projectile-ownership`: ACTIVE `$0A/$0B`.
  - `hybrid-lifecycle`: extension 878 B.
- **New.**
  - `source-contracts`: C↔ASM class ids and authored order.
  - 6502 harness in `light-interceptor`: a real Raider emit publishes
    `$DA/$E4`, a real Interceptor emit `$E5`, and the resolver restores all
    three and ignores `$D9`/`$E6`.
- **Full suite.** 630 tests, 115 failing, the identical failure-name set to
  `0c90d53` (628 tests, 115 failing, clean export reproducing XEX `3adc3954…`).

Candidate XEX `3d88b35d…`, ATR `27ad309b…`, owner-smoke copy in
`build/owner-smoke/weapon-visuals-3d88b35d/`.

---

## Roadmap 4.5a — Heavy window `HYBRID_C_HEAVY` (owner decision 20) — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

Capacity only, for the Bomber's C (4.5c). No gameplay, C, archetype, PMG, DLI,
collision or projectile change; the window holds 0 B.

- **Window.** `HYBRID_C_HEAVY_RAM` `$7E12-$7F04`, **243 B contiguous and
  C-reachable** (`#pragma code-name ("HYBRID_C_HEAVY")`). The limit is staging,
  not the 254-B runtime range: `$7F2B` (A2 cold staging) − `$7E38` (low-C
  record + full `$F8` reservation).
- **Transport.** No new DFMC record (still 8). The linked image (used bytes
  only) follows the low-C LZ record image at `$7E38`. The low-C record is
  248 B raw / 213 B packed in 2 sectors (242 / 210 B before). A full window of
  incompressible bytes packs to 458 B in 4 sectors; a real 239-B cc65 proof
  payload to 435 B in 4 sectors. The chunk loader's reviewed cold range now
  ends at `$7F2A` instead of `$7F0F`: the A2 display lists at `$7F10` are built
  only at gameplay init.
- **Held publication (GLUE precedent).** `publish_director_abi` tail-jumps
  (former `rts` + 2 B pad) to `hybrid_c_heavy_hold`, which copies the full
  243 B to idle ring RAM `$8400-$84F2` before starfield staging overwrites
  `$7810-$81CF`. After `show_loader`, `hybrid_c_heavy_publish` expands the
  starfield and copies the hold to `$7E12`. Both copies (31 B) sit in the zero
  padding of the fixed bootstrap prefix (36 → 5 B), so the initial content
  does not grow.
- **Accounting (measured).** Physical: linked runtime 17,502 B, simultaneous
  19,493 B, safe 2,694 B unchanged. Reserved: +243 B `HYBRID_C_HEAVY_RAM`,
  +243 B boot-only hold. Reusable free: +243 B C-reachable; `HYBRID_C_EXT`
  21 B, `HYBRID_C_SECTOR` 8 B, ENTITY_CODE 13 B, A2 18 B and pickup fill 11 B
  unchanged. Initial content 13,166 B, envelope 18 B, 103 boot sectors and
  178 transport sectors unchanged.
- **CPU.** One-time boot cost (6502 harness): hold copy 3,938 cycles,
  publish copy 3,907 cycles. Native PAL focused replays are identical to
  `3838c00`: `2-evasive-fire3` 29,522 and `2-sweep-fire4` 29,814 cycles;
  0 missed frames, 0 extra VBI, 0 DLI ordering errors.
- **Native write-watch** (`scripts/capacity-window-watch.mjs` — manually
  invoked proof tool, not a standing gate; see the note under "Step 4.3
  Stage 1" — extended with a
  hold-size parameter, full-capacity staging injection, capital
  entry/completion counters and a keep-alive until one capital completes).
  XEX and ATR × cold fill `$00`/`$A5`: cold start, OPTIONS, gameplay,
  pause/resume, one capital sector entered and completed, game over, restart,
  pause, quit.
  - Heavy window: PASS 4/4. 0 hold writes, 0 window writes after publication,
    and the injected 243-B pattern arrives byte-exact in hold and window.
  - 4.3 GLUE hold and `$8602` window: PASS 4/4 (regression).
  - Real C proof (scratch tree, not committed): a 239-B cc65 payload is
    published equal to its linked image, PASS 4/4. One more statement makes
    ld65 reject the build (memory area overflow).
- **Boot smoke.** PASS 4/4, milestones identical to `3838c00`. The first
  variant carried the zero-padded full capacity (491 B raw); its stage-2
  decode moved ATR `start` by one frame on the `$A5` fill and missed the menu
  deadline, so only used bytes travel now.
- **Tests.** New `tests/heavy-window.test.mjs` (4): window contract, low-C
  transport, size-neutral boot wiring, byte-exact full-capacity copies in the
  6502 harness. Updated `formats` (the low-C XEX segment length is its
  `transportRawBytes`). Full suite: 634 tests, 115 failing, the identical
  failure-name set to a clean export of `3838c00` (630 tests, 115 failing).
- **Fallback.** `LIGHT_CODE` relocation was not needed.

Candidate XEX `8ac71861…`, ATR `6660c504…`, owner-smoke copy in
`build/owner-smoke/heavy-window-8ac71861/`. Evidence:
[diagnostics/stage-2b2i-heavy-window-placement.json](diagnostics/stage-2b2i-heavy-window-placement.json).

Carried owner corrections for 4.5b/c (decision 20, not implemented): generic
Heavy `weapon_class` emission chosen by C; "no Light escort with Bombers" is a
provisional 4.5 smoke policy only; visible separation of two QUAD Bombers
(lanes about `[48,92]` / `[132,176]`); roadmap after 4.5 is 4.6 data-driven
Encounter/Wave Director, 4.7 Boss, 4.8 capital traversal enrichment, then level
loop / 16-level campaign data (**twelve** since owner decision AC, 2026-09-22).

## Roadmap 4.5b — `weapon_class = BOMBER` (decision 20) — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

On top of the 4.5a candidate `984f3ae` (owner smoke PASS, no gameplay
regression). Weapon class only: no emitter fires `BOMBER` yet, so gameplay is
unchanged. No Bomber movement, spawn, Heavy scheduling, PMG, DLI or C change
beyond the id.

- **Class.** `ENEMY_WEAPON_BOMBER = 3` in C and ASM (source contract). Authored
  glyph `$A0,$50,$50,$50,$50,$50,$A0,$00` (steel caps, white core, no `%11`),
  published `$DC` left / `$E6` right. The backing resolver range is derived
  from the class count and now covers `$DA-$E6`; the Atari800 trace hostile
  range ends at `$E6`.
- **Movement rate per class (generic).** Each class in
  `hostileWeaponVisuals` authors `stepPeriodFrames` (1, 2, 4 or 8). The
  generator emits `hostile_weapon_step_masks` (period − 1, indexed by
  `weapon_class − 1`). The hostile update loop reads `ACTIVE >> 3`, then
  `frame_counter & mask`; a non-zero result skips the slot. PULSE/LASER step
  every frame (2 lines/frame). BOMBER steps on even frames: 2 lines every
  second frame, 1 line/frame on average. Speed, hitbox, damage, renderer and
  lifetime semantics are shared; lifetime counts steps, not frames. The
  mechanism reads the class from ACTIVE, so 4.5c's generic Heavy emission of
  the C-chosen class needs no further change here.
- **6502 harness proof** (`tests/hostile-weapon-step-rate.test.mjs`, 6 tests).
  - On BOMBER skipped frames, Y, PREV_Y and LIFETIME stay byte-identical and
    `interceptor_projectile_hits_player` never runs for the slot.
  - On active frames the shot moves exactly 2 lines, lifetime −1, one sweep.
  - Over 40 frames: BOMBER 40 lines / 20 lifetime; PULSE 80 lines.
  - A full 96-step lifetime covers the same travel as PULSE in 192 frames
    instead of 96. The bottom exit stops at the same last Y.
  - A BOMBER resting on the player during a skipped frame hits on the next
    active step. The sweep starts at the resting Y, so detection is at most
    one frame late and never missed.
  - PULSE bottom exit, lifetime expiry and hit behave as before.
- **CODE placement: size-neutral, every address fixed.** The gate costs +11 B.
  The loop pays for it: the bottom test compares Y before the step (−4 B), and
  the hit path falls into `@interceptor_free` (−8 B). One never-executed pad
  byte after `rts` keeps every later CODE label at its address. The
  lbl diff shows only local loop labels and the BROADSIDE builder slot
  interior. `free_broadside_slot` stays at `$76A7`.
- **Tables.**
  - The 3-B step mask table sits in raw bootstrap-prefix padding at
    `$21BC-$21BE` (5 → 2 B free), the HUD-table precedent.
  - A first variant kept it in the BROADSIDE builder pad. BROADSIDE then
    packed +6 B, and ATR `$A5` reached the menu on frame 547, one frame past
    its 546 deadline (loader milestone 289 → 290). That variant was rejected.
  - The 8-B glyph uses the builder pad (12 → 4 B). The helper moves
    `$6287 → $628F` inside the fixed 70-B slot.
- **Accounting (measured).** Linked runtime 17,502 B, simultaneous 19,493 B,
  safe 2,694 B, initial content 13,166 B and envelope 18 B are unchanged.
  - BROADSIDE: 6,650 B raw (unchanged), 5,662 → 5,666 B packed.
  - Transport: 178 sectors, unchanged. XEX stays 23,104 B.
  - Reusable free: prefix padding 5 → 2 B, BROADSIDE builder pad 12 → 4 B.
    `HYBRID_C_HEAVY` 243 B and the others are unchanged.
- **CPU.**
  - Harness: +11 cycles per stepping hostile slot. Build model
    `maximumProjectilePool` update 1,714 → 1,769 (5 slots). Legal heavy
    main loop 13,504 → 13,515.
  - With 5 hostile slots: PULSE 548 cycles, BOMBER skipped frame 233, BOMBER
    step 548.
  - Native PAL (0 missed frames, 0 extra VBI, 0 DLI ordering errors):

    | Replay | 4.4c/4.5a | 4.5b |
    | --- | ---: | ---: |
    | `2-sweep-fire4` | 29,814 | 29,801 |
    | `2-sweep-fire6` | 29,856 | 29,856 |
    | `2-neutral-fire0` | 29,641 | 29,632 |
    | `2-evasive-fire3` | 29,522 | 29,519 |
    | debris gate worst (`0-neutral-fire0`) | 30,436 | 30,439 |
- **Native gates.** Boot smoke PASS 4/4 with milestones identical to
  `984f3ae`: XEX menu 393, ATR menu 546 against a 546 deadline, so there is
  still **0 frames of margin**. Debris gate PASS on the three natural replays:
  0 blank, 0 disappearances, first Y 24.
- **Tests.** New `hostile-weapon-step-rate` (6). Updated `fighter-weapons`
  (BOMBER glyph and codes), `source-contracts` (id 3), `light-interceptor`
  (resolver boundary `$D9`/`$E7`, BOMBER `$DC`/`$E6` resolved). Full suite:
  640 tests, 115 failing, the identical failure-name set to `984f3ae`
  (634 tests, 115 failing, same run command).

Candidate XEX `2fd5ace4…`, ATR `dd3977e2…`, owner-smoke copy in
`build/owner-smoke/bomber-weapon-class-2fd5ace4/`.

---

## Roadmap 4.5M-M1 — starfield staging swap — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

Boot/lifetime change only, on top of the 4.5b candidate (`9547bf0`), first step
of the 4.5M memory/lifetime migration (Strategy B). No gameplay change: linked
runtime 17,502 B, simultaneous 19,493 B, safe 2,694 B, runtime memory map,
GLUE/ABI/low-C/extension/A2/pickup publication, ENTITY order, Light, debris,
PMG, collision, DLI/VBI and every CODE/BROADSIDE/ENTITY address are unchanged
(`.lbl` diff: only bootstrap-prefix labels below `$21C1` moved;
`stage_starfield_stream` left ENTITY_CODE `$9495` for the prefix `$217C`;
`hybrid_c_heavy_hold`, `unpack_boot_broadside_runtime` and
`broadside_packed_source` are gone; `starfield_packed_source_b/size_b` added).

- **Packed STARFIELD as two independent LZ streams.** `build/starfield-runtime.bin`
  (2,224 B, byte-identical) is cut at raw offset 985: stream A 915 B packed
  (staged `$7810`, 960-B window, margin 45 B), stream B 896 B packed (staged
  `$81FA`, 960-B window, margin 64 B); total **1,811 B** against 1,805 B for
  the single stream (+6 B split overhead; the build picks the smallest total
  among 16-byte-step cuts below the largest stream-A prefix that fits).
  `unpack_starfield_runtime` expands A then B into the one continuous `$54E4`
  destination. Nothing writes `$7BD0-$7F2A` for the starfield any more.
- **Total-packed gate.** New reviewed baseline 1,811 B, hard gate **1,825 B**
  (build error above it) and correction gate 1,804 B — the single stream's
  14 B / −7 B content headroom carried over, not the 1,920 B of windows. The
  1,798 / 1,819 B single-stream gates are recorded as superseded in the
  manifest (`starfieldRuntime.packedTotalGate.supersedes`).
- **Heavy window.** `HYBRID_C_HEAVY_RAM = $7E12`, 243 B, staging `$7E38`
  unchanged; `hybrid_c_heavy_publish` (the retargeted former hold copy) copies
  `$7E38 → $7E12` once, ascending, at the existing `publish_director_abi`
  tail; the `$8400` hold and the post-loader publish (17 B) are retired and
  `jsr unpack_starfield_runtime` follows `show_loader` again.
- **Deviations from the task text (owner-visible).** (1) The task's stream-B
  window `$83FA-$8601` is 520 B, not 1,032 B; 1,032 B is the idle ring
  `$8100-$8601` minus the 250-B GLUE hold, which is contiguous only if the
  hold sits at `$8100`. The boot-only hold therefore moved `$8300 → $8100`
  (write-watched, PASS); the three-stream alternative around an unmoved hold
  measured +58 B of split overhead and needed 26 B more prefix code. (2) The
  plan assumed the table-driven `copy_boot_stream_backward` for the deferred
  copies; it is stage-2 overlay code at `$21C1` that `unpack_resident_runtime`
  replaces, so each stream is moved by one exact 960-B resident
  `copy_pause_screen` copy from the bootstrap prefix (HEAD used the same copier
  three times with a spill to `$81CF`). Hence B ≤ 960 B, not 1,032 B, and the
  prefix keeps 3 B of padding after retiring the dead pre-DFMC
  `unpack_boot_broadside_runtime` (27 B).
- **Transport (measured).** Initial content 13,166 → 13,162 B, envelope
  18 → 22 B, 103 boot sectors and 178 transport sectors unchanged (ATR deadline
  546 unchanged); the eight DFMC records are unchanged; XEX 23,104 B.
- **Boot CPU (native write-watch clocks, XEX).** `start → show_loader`
  2,070,929 → 2,051,496 cycles (−19,433); `unpack_starfield_runtime →
  layout_d_glue_publish_complete` 161,072 → 156,087 (−4,985): −24,418 fixed
  boot cycles (≈0.69 PAL frame). Boot smoke PASS 4/4: XEX menu 393 → **392**,
  ATR menu 546 against deadline 546 (still 0 frames of margin; the ATR loader
  countdown is frame-aligned and absorbs the sub-frame saving).
- **Native write-watch** (`scripts/capacity-window-watch.mjs` — manually
  invoked proof tool, not a standing gate — extended with
  `--stage`, `--expect-stage-bins`, `--expect-range-bin` and `--window-from`),
  XEX and ATR × cold fill `$00`/`$A5`, lifecycle cold start, OPTIONS, START,
  gameplay, pause/resume, one capital sector entered and completed (XEX frames
  1257-2463, ATR 1411-2617), game over, restart, pause/quit: GLUE hold `$8100`
  and `$8602` window (4.3 regression) PASS 4/4; Heavy window `$7E12` with the
  243-B injected pattern at `$7E38`, watched from `layout_d_entity_unpack_complete`
  to the end of the lifecycle, PASS 4/4; both stream stagings byte-equal to
  the packed streams with 0 writes from `init_entity_effects` to the decoder;
  decoded STARFIELD byte-equal to `build/starfield-runtime.bin` at GLUE
  publication, PASS 4/4.
- **PAL (native).** `2-evasive-fire3` 29,519 and `2-sweep-fire4` 29,801 cycles,
  identical to HEAD; 0 missed frames, 0 extra VBI, 0 DLI ordering errors.
  Debris gate PASS on the three natural replays (0 blank, 0 disappearances,
  first Y 24; maxima 30,232 / 30,439 / 30,216).
- **Tests.** New `tests/starfield-staging-streams.test.mjs` (4). Rebaselined
  with the reason in each file: `heavy-window` (direct publish, no hold),
  `layout-d1` (two-copy staging, `stage_a2_kernel` `$212B → $213E`, stream and
  Heavy lifetimes), `transport-layout-regression` (hold `$8100`, two staging
  windows), `runtime-timing` (`STARFIELD_STAGING_BYTES $03C0`, stream B
  equates), `light-wingman` and `broadside-fire` (1,804 B correction gate, two
  streams). Full suite: 644 tests, 115 failing, against 640 tests / 115
  failing on a clean export of `9547bf0` (candidate build then
  `node --test tests/*.test.mjs`); the failure-name sets are identical except
  one explained difference: `tests/pairshot-foundation.test.mjs` "PairShot
  uses one logical record and one character cell for two pulses" fails at HEAD
  (one restored-cell mismatch) and passes on the candidate. Its harness
  (`scripts/pairshot-proof.mjs`) watches the ring rows `$8140-$8577` after a
  harness boot; HEAD's three-copy starfield spill wrote packed bytes into
  `$8140-$81CF`, the candidate stages nothing there.

Candidate XEX `361cb8cf…`, ATR `b8766308…`, owner-smoke copy in
`build/owner-smoke/starfield-staging-swap-361cb8cf/`. Evidence:
[diagnostics/stage-2b2k-starfield-staging-swap.json](diagnostics/stage-2b2k-starfield-staging-swap.json).
Owner smoke PASS 2026-09-17 (M1 accepted as a migration step; the runtime
acceptance checkpoint stays `b4b942e`).

---

## Roadmap 4.5M-M2 — cold-record relocation — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

Boot-transport and cold-lifetime change only, on top of the 4.5M-M1 candidate
(`58404c6`), second step of the 4.5M migration. No gameplay change: linked
runtime 17,502 B, simultaneous 19,493 B, safe 2,694 B, the runtime memory map,
every CODE/BROADSIDE/STARFIELD/A2/ENTITY/PICKUP/C address, the ABI, low-C,
extension and GLUE runtime destinations, the `$8100` GLUE hold, the Heavy
window `$7E12` and the ENTITY order are unchanged (`.lbl` diff: one added
label `layout_d_cold_publish_complete` `$2040`; `encounter-director.lbl`
identical). Goal reached: **`$7BD0-$7E11` has no boot, cold or runtime owner**
(the M3 arena is not declared yet).

- **ABI cold record → `$8018-$808C`** (117 B raw / 116 B packed, 2 sectors,
  unchanged sizes): directly after A2 staging, inside the entity-state page;
  consumed by `publish_director_abi` before `unpack_entity_runtime` and
  255,216 cycles before `init_entity_effects` clears `$8000-$80FF`.
- **low-C + GLUE merged into one LZ record → `$9B40-$9D31`** (498 B raw /
  457 B packed, 4 sectors; separately 245 + 213 = 458 B in 3 + 2 sectors):
  low-C image at `$9B40` (242 B used, 6 B pad to its `$F8` reservation), GLUE
  image at `$9C38`; the Heavy window image rides the tail at `$9D32-$9D5D`.
  Runtime destinations unchanged: low C `$8B88`, GLUE hold `$8100` →
  `$4EFE`, Heavy `$7E12`.
- **Boot order.** `publish_director_abi` (ABI, low C, extension, then the
  GLUE hold and the Heavy copy as its `stage_glue_holding` tail) now runs
  between `unpack_resident_runtime` and `unpack_entity_runtime`;
  `stage_a2_kernel` tail-jumps `stage_starfield_stream` directly. Nothing
  else is reordered; the resident suffix and bootstrap prefix are
  size-neutral (prefix padding 3 B).
- **Deviations from the task text (owner-visible).** (1) The approved `$9B14`
  landing is inside the packed resident staging, which ends at `$9B1E`
  (6,687 B packed; the `$9B13` figure in the memory map was stale), so the
  record lands at `$9B40` with a build-enforced 33 B margin above the measured
  staging end. (2) The Heavy window image cannot keep a 243-B transport
  capacity there: `$9B40` + 498 B leaves 44 B below the direct-landing
  `DIRECTOR_C_PRE` record at `$9D5E`. The runtime window keeps 243 B, the
  build enforces `HYBRID_C_HEAVY_BYTES` ≤ 44 (0 B used today) and the copy
  moves exactly 44 B; M3's arena replaces this staging. (3) The ATR menu
  deadline follows the sector count (546 → 544): the menu also moved 546 →
  544, so the margin is still 0 frames, not weakened or re-baselined.
- **Transport (measured).** 8 → **7 DFMC records** (one slot free for M3);
  178 → **177 transport sectors**; initial content 13,162 B, envelope 22 B,
  103 boot sectors unchanged; manifest 142 → 126 B inside the fixed stage-2
  reservation; XEX 23,104 → 23,100 B; boot image 22,784 → 22,656 B. Sector
  padding: merged 34 B, ABI 119 B (before: GLUE 118 B, low 22 B, ABI 119 B).
  Record order: BROADSIDE 104-148, pickup 149-158, ABI 159-160, merged
  161-164, extension 165-171, pre 172, Director 173-177.
- **Boot CPU (native write-watch clocks, same emulator, HEAD export vs
  candidate).** `start → show_loader` XEX 2,051,496 → **2,047,758**
  (−3,738), ATR 2,051,505 → 2,047,766 (−3,739): the Heavy copy moves 44
  instead of 243 bytes (≈3,227 cycles of the saving). `start →
  layout_d_glue_publish_complete` XEX 11,111,171 unchanged (frame-aligned
  loader), ATR 11,120,699 → 11,113,417. Boot smoke PASS 4/4: XEX menu 392
  (deadline 502) unchanged; ATR menu 546 → **544** against deadline 546 →
  544 (one sector fewer; 0 frames of margin as before).
- **Native write-watch** (`scripts/capacity-window-watch.mjs` — manually
  invoked proof tool, not a standing gate — extended with
  `--hold-done`, windows up to 1,024 B and three added clock points), XEX and
  ATR × cold fill `$00`/`$A5`, lifecycle cold start, OPTIONS, START, gameplay,
  pause/resume, one capital sector entered and completed (XEX frames
  1257-2463, ATR 1409-2615), game over, restart, pause/quit; all PASS 4/4:
  - ABI record `$8018` and merged record `$9B40`: byte-equal to the linked
    images (`encounter-director-code-abi.bin`,
    `encounter-director-code-low-transport.bin`) at `start`, 0 writes until
    `layout_d_cold_publish_complete`, intact at consumption;
    `layout_d_cold_publish_complete` precedes `unpack_entity_runtime` (6
    cycles) and `init_entity_effects` (255,216 cycles);
  - `$7BD0-$7E11` (578 B): 0 writes from `start` to the end of the lifecycle;
    build-time: no record, XEX segment, staging window or hold intersects it;
  - GLUE hold `$8100` watched from `layout_d_cold_publish_complete` (and, in
    the M1 configs, from `stage_starfield_stream`): 0 writes, final GLUE
    equals the hold; `$8602` window equals its linked image, 0 writes;
  - STARFIELD streams A/B byte-equal and untouched, decoded STARFIELD
    byte-equal to `build/starfield-runtime.bin`;
  - Heavy window `$7E12`: the injected 44-B pattern at `$9D32` arrives
    byte-exact, 0 writes from `layout_d_entity_unpack_complete` to the end.
- **PAL (native).** `2-evasive-fire3` 29,519 and `2-sweep-fire4` 29,801
  cycles, identical to HEAD; 0 missed frames, 0 extra VBI, 0 DLI ordering
  errors. Debris gate PASS on the three natural replays (0 blank, 0 disappearances,
  first Y 24; maxima 30,232 / 30,439 / 30,216, identical to M1).
- **Tests.** Rebaselined with the reason in each file: `heavy-window` (merged
  record, 44-B transport, 7 records, 177 sectors, disjoint copy),
  `layout-d1` (publish before ENTITY expansion, call bytes, lifetime model),
  `formats` (no GLUE XEX segment), `starfield-staging-streams` (order),
  `transport-enabler` (fixture landings out of `$7BD0`),
  `transport-layout-regression` (GLUE at `$9C38`; still failing at HEAD and
  here on its stale numeric freezes and `light-wingman.s` include).
  Full suite: 644 tests, 114 failing, against 644 tests / 114 failing on a
  clean export of `58404c6` built in the same environment (candidate build
  then `node --test tests/*.test.mjs`, counting the owner's uncommitted
  `tests/booster-admission-diagnostic.test.mjs`); the failure-name sets are
  identical.

Candidate XEX `a5342494…`, ATR `c6d6ff8c…`, owner-smoke copy in
`build/owner-smoke/cold-record-relocation-a5342494/`. Evidence:
[diagnostics/stage-2b2l-cold-record-relocation.json](diagnostics/stage-2b2l-cold-record-relocation.json).
Owner smoke PASS 2026-09-17 (M2 accepted as a migration step; the runtime
acceptance checkpoint stays `b4b942e`).

---

## Roadmap 4.5M-M3 — `HYBRID_C_ARENA` — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

Infrastructure only, on top of the 4.5M-M2 candidate (`cac8657`), third step of
the 4.5M migration. No gameplay change and no Bomber code (no C tick,
admission, Heavy scheduler, QUAD, hull colour or Heavy marshalling; the
`experiment/bomber-4.5c-blocked-placement` branch is untouched). Every
CODE/BROADSIDE/LIGHT_CODE/A2/ENTITY_CODE/STARFIELD/debris/projectile/backing/
collision/VBI/DLI/PMG address is unchanged (`.lbl` diff: only
`hybrid_c_heavy_publish` removed and the arena symbols added).

- **`$7BD0-$7F0F` = `HYBRID_C_ARENA`, 832 B**, one contiguous reusable runtime
  arena (`HYBRID_C_ARENA_RAM` in `cfg/encounter-director.cfg`) that replaces
  the temporary 243-B `HYBRID_C_HEAVY` window architecture. Segments:
  `HYBRID_ASM_ARENA` (ca65 helpers, linked with the ABI veneer),
  `HYBRID_C_ARENA` (cc65 CODE, `#pragma code-name`) and
  `HYBRID_C_ARENA_RODATA` (cc65 RODATA, `#pragma rodata-name`). Content: the
  1-B `rts` anchor `hybrid_arena_anchor` at `$7BD0`. Used 1 B (ASM 1, CODE 0,
  RODATA 0), free 831 B.
- **Assertions.** ld65 (`src/hybrid/c-asm-abi.s`): start `$7BD0`, capacity
  832 B, end ≤ `$7F10` (A2 display lists), contents ≤ capacity, non-empty
  anchor; `src/main.s`: end ≤ `PLAYFIELD_DLIST_A` and A2 staging, start ≥
  starfield stream A / pause backup end; `scripts/build.mjs`: the same plus the
  arena record as the only owner of the range.
- **Transport (measured).** The arena is its own DFMC record in the slot M2
  freed: LZ, final destination `$7BD0`, 1 B raw / 3 B packed, 1 sector (173),
  104 B padding; direct landing (ATR stage 2 decode, XEX 1-B segment), no hold,
  no publish copy. **8 records, 178 transport sectors** (177 before), initial
  block 103 sectors / 13,162 B unchanged, XEX 23,100 → 23,105 B.
- **Retired.** `hybrid_c_heavy_publish` (its 14 B stay zero padding in place),
  the `stage_glue_holding` tail-jump (now `rts` + 2 B padding), the 44-B Heavy
  tail of the merged record (now 498 B, 44 B below `$9D5E`), the
  `HYBRID_C_HEAVY_*` equates, asserts and manifest `residentCapacity.heavyWindow`
  (now `residentCapacity.arena`). `scripts/chunk-loader.mjs` reviews
  `[$7BD0, $7F10)` as a landing range; `scripts/capacity-window-watch.mjs`
  documents the arena configuration.
- **Accounting.** Physical: linked runtime 17,502 B unchanged, simultaneous
  19,493 → 19,494 B, safe 2,694 → 2,693 B (the anchor). Reserved: arena 832 B
  (replaces the 243-B window). Reusable: arena 831 B free; `HYBRID_C_EXT` 21 B,
  `HYBRID_C_SECTOR` 8 B, ENTITY_CODE 13 B, A2 18 B, pickup fill 11 B unchanged.
  BSS unchanged (16 B C, no C stack, no new zero page). Packed record bytes
  8,751 → 8,754 B.
- **Boot (measured).** Native clocks `start → show_loader` XEX 2,047,758 →
  2,046,995 (−763), ATR 2,047,766 → 2,046,995 (−771): the retired 44-B copy;
  the extra ATR sector read and 3-B decode run before `start`. Boot smoke PASS
  4/4: XEX menu 392 (deadline 502) unchanged; ATR start 229 → 231, menu 544 →
  **546** against deadline 544 → **546** (formula unchanged, 0 frames margin as
  before).
- **Native write-watch** (XEX/ATR × cold fill `$00`/`$A5`; cold start,
  OPTIONS, gameplay, pause/resume, one capital sector entered and completed,
  game over, restart, pause/quit), all PASS 4/4: full arena `$7BD0-$7F0F`
  equal to `build/encounter-director-code-arena.bin` at `start` and 0 writes
  to the end of the lifecycle, combined with the M2 ABI (`$8018`) and merged
  (`$9B40`) record checks and GLUE hold from `layout_d_cold_publish_complete`;
  M1 streams A/B, decoded STARFIELD, GLUE hold `$8100` and `$8602` window.
- **Capacity proof (throwaway, not committed).** 20 cc65 functions (775 B
  CODE) + 34 B cc65 RODATA + 22 B ca65 helper behind the anchor: exactly 832 B
  linked; 833 B fails in ld65. Record 363 B packed, 3 sectors (180 transport
  sectors). Native write-watch PASS 4/4 byte-exact over all 832 B on XEX and
  ATR. Boot smoke: XEX 392; **ATR menu 551 vs deadline 550 (one frame late)**
  — see the boot-smoke margin under open defects; not a gate of this
  candidate, relevant to the Bomber retry.
- **PAL (native).** `2-evasive-fire3` 29,519 and `2-sweep-fire4` 29,801 cycles,
  identical to M2; 0 missed frames, 0 extra VBI, 0 DLI ordering errors. Debris
  gate PASS (maxima 30,232 / 30,439 / 30,216).
- **Tests.** `tests/heavy-window.test.mjs` → `tests/hybrid-c-arena.test.mjs`
  (3 tests: arena contract, direct-landing record, retired Heavy transport);
  rebaselined `layout-d1` (suffix tail, lifetime model) and
  `starfield-staging-streams` (arena instead of the Heavy window). Full suite:
  643 tests, 114 failing, against 644 / 114 on a clean export of `cac8657`
  (the renamed file has 3 tests instead of 4); the failure-name sets are
  identical.

Candidate XEX `cbba293f…`, ATR `a75c62b9…`, owner-smoke copy in
`build/owner-smoke/hybrid-c-arena-cbba293f/`. Evidence:
[diagnostics/stage-2b2m-hybrid-c-arena.json](diagnostics/stage-2b2m-hybrid-c-arena.json).

---

## Emitter-independent hostile shots — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

Owner decision 2026-09-17: an already-emitted hostile projectile is
independent of its emitter and continues its normal lifecycle after the enemy
dies (Raider, Light Wingman, Interceptor, future Bomber shell).

- **Root cause.** Every lethal Raider hit ran
  `begin_enemy_fighter_explosion_with_projectile_cleanup`, freeing the hostile
  slots whose ACTIVE bit 0 matched the dead Raider; Light shots carry the P1
  tag, so they vanished with Raider P1. The Light kill path never cleared
  shots; no C code touches projectile slots.
- **Change.** `spawn_interceptor_breakup_effects` jumps straight to
  `begin_enemy_fighter_explosion`; the 27-B cleanup routine is removed.
  Owner/class bits stay (allocation, burst alternation, tracing). Shots still
  end on player collision, lifetime expiry, the bottom edge, player death
  (`clear_interceptor_pulses`), respawn (`clear_fighter_projectiles`) and new
  game/quit (`init_fighter_projectiles`); capital admission already waits for
  released shots.
- **Placement (measured).** ENTITY_CODE 3,153 → 3,126 B; free ENTITY tail
  13 → 40 B; Light art `$9D31-$9D50` → `$9D16-$9D35`; linked runtime
  17,502 → 17,475 B; simultaneous 19,494 → 19,467 B; safe 2,693 → 2,720 B;
  initial boot content 13,162 → 13,137 B; 178 transport sectors unchanged;
  BSS, zero page and C stack unchanged. No memory-architecture change.
- **CPU.** No added code; per-kill cost −144 cycles (5-slot scan gone).
  Orphaned shots live out their lifetime inside the unchanged 5-slot pool.
  Native PAL, 21 sessions: 0 missed frames, 0 extra VBI, 0 DLI errors; worst
  30,820 → 30,820 (`director-complete-1`); largest delta
  `debris-effects-2-sweep-fire4` 30,216 → 30,767 (diverging replay);
  `2-evasive-fire3` 29,519 → 29,570, `2-sweep-fire4` 29,801 unchanged.
- **Gates.** Boot smoke PASS 4/4 (XEX menu 392; ATR 546 vs deadline 546).
  PairShot-stale native PASS. Raider-remnant native: 200 emitter-owned shots at
  135 kills all continued, 0 removed, 0 foreign removed, 0 stale cells / orphans
  (report fails only on the pre-existing explosion count). Debris gate: 2/3 PASS;
  `0-evasive-fire3` has 1 blank frame in 1,013 caused by the pre-existing
  death-frame blink (open defects); baseline PASS 3/3 on its own diverging
  replay.
- **Tests.** New `tests/hostile-projectile-emitter-independence.test.mjs` (6,
  all fail on `2a67684`); updated `raider-projectile-ownership`,
  `light-wingman`, and the measured sizes in `light-interceptor` and
  `hybrid-c-arena`. Full suite: failure-name set identical to `2a67684`
  except one renamed ownership test that keeps its pre-existing harness score
  assertion (0x35 ≠ 0x10).

Candidate XEX `f9c4a96d…`, ATR `5e026009…`, owner-smoke copy in
`build/owner-smoke/hostile-shot-independence-f9c4a96d/`. Evidence:
[diagnostics/stage-2b2n-hostile-shot-emitter-independence.json](diagnostics/stage-2b2n-hostile-shot-emitter-independence.json).

---

## Roadmap 4.5c — Bomber (decision 20) — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

The `BLOCKED_PLACEMENT` design of `experiment/bomber-4.5c-blocked-placement`
(`8e138a8`) reapplied on top of `67bfa73` with its Heavy formation C in the
4.5M-M3 arena. No redesign; the only adaptations are placement (arena
pragmas and veneer segment), an `asl/asl/asl/ora` class encoding in the
allocator (the build-time 6502 model has no `ROL A`) and the checked-in
`LIGHTFILE` placeholder size for raw test links.

- **Gameplay (candidate).** Fourth `EnemyArchetype` (offset 36): HP 4, lane
  sweep, single shot, pause 80/64/48, `BOMBER` class, score `$50`, Heavy
  `P1`/`P2` renderer with QUAD `SCYTHE_BOMBER` art in hull colour `$24`
  (recycle restores `$44` for the broadside missiles). Slot 0 sweeps X 48-92,
  slot 1 X 132-176 at 1 HPOS/frame, turning at lane edges or on a per-slot
  24-55-frame timer; entry at 1 line/frame to depth 40 / 16, then 1 line every
  other frame on opposite parity; each member fires on its own timer (first
  shot 48 / 72 frames) only for Y 24-200, player alive, capital not due. A
  **TEMPORARY 4.5 HEAVY SMOKE SCHEDULER** alternates Raider (with Light escort)
  and Bomber (no escort) formations, Raider first; roadmap 4.6 replaces it.
- **Ownership.** C: record, formation schedule, profile publication from the
  selected record, admission, lane-sweep tick and fire decision. ASM:
  `heavy_member_update` marshals the member's five slot bytes around
  `enemy_c_heavy_tick` and emits the returned class through the generic
  allocator (`ACTIVE = class << 3 | 2 | slot`, `$1A/$1B`); arena veneers write
  the hull colour to `COLPM1`/`COLPM2`. Raider formations keep their ASM
  motion.
- **Placement (measured).** Arena 392 / 832 B (ASM 20 incl. anchor, C 339,
  RODATA 33; 440 B free), record 355 B packed in 3 sectors. `HYBRID_C_EXT`:
  records 50 B + C 563 B + `LIGHT_CODE` 203 B + `HEAVY_CODE` 55 B, **tail 28 B**
  (21 B before; floor 16 B). `PICKUP_CODE` 769 → 773 B (fill 7 B). BSS +10 B:
  `$8119` Heavy schedule counter, Light counter moved to `$811A`,
  `HYBRID_HEAVY_STATE` `$811B-$8123`; C stack 0, new zero page 0. 180 transport
  sectors (178); XEX 23,105 → 23,497 B.
- **Accounting.** Physical: linked runtime 17,475 → 17,479 B, simultaneous
  19,467 → 19,855 B, safe 2,720 → 2,332 B. Reserved: unchanged. Reusable:
  arena 831 → 440 B, EXT tail 21 → 28 B, pickup fill 11 → 7 B.
- **CPU.** Build harness: Bomber member tick worst 545 cycles with a shot, 374
  without (≈1,090 per frame if both fire); admission 1,121, recycle 45 once per
  formation. Native PAL focused replays (67bfa73 → candidate, Bomber frames
  found by `colpm1 = $24`): `2-sweep-fire4` 29,801 → 29,101, `2-sweep-fire6`
  29,849 → **30,075**, `2-neutral-fire0` 29,807 → 29,894, `2-evasive-fire3`
  29,570 → 29,822; 0 missed frames, 0 extra VBI, 0 DLI errors (diverging
  replays).
- **Gates.** Boot smoke PASS 4/4: XEX 78/135/392; ATR start 235, loader 293,
  menu **550 vs deadline 550** (0 frames margin). Arena write-watch PASS 4/4
  (image exact at `start`, 0 writes). Debris gate PASS 3/3 (maxima 30,038 /
  29,881 / 30,077, with Bomber frames); `67bfa73` fails `0-evasive-fire3` on
  its own replay with the known death-frame blink, which is not fixed here.
- **Tests.** New `tests/heavy-bomber.test.mjs` (12). Rebaselined
  `hybrid-c-arena`, `hybrid-lifecycle`, `light-interceptor`, `light-wingman`,
  `cold-pickup-record-fit`, `enemy-combat`, `raider-projectile-ownership`
  (+ its runtime script), `hostile-projectile-emitter-independence`,
  `enemy-roster` (QUAD width, schedule shape) and `offscreen-spawn` (Bomber
  generation). Full suite 661 tests / 114 failing; failure names identical to
  a clean export of `67bfa73` plus the owner's untracked booster diagnostic,
  which fails identically there.

Candidate XEX `0e4721b2…`, ATR `42985ceb…`, owner-smoke copy in
`build/owner-smoke/bomber-4.5c-0e4721b2/`. Evidence:
[diagnostics/stage-2b2o-bomber-arena.json](diagnostics/stage-2b2o-bomber-arena.json).

---

## Death-frame deferral (Option E) — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

On top of the roadmap 4.5d Enemy Identity Freeze WIP (`7b50bd6`, its report:
[diagnostics/stage-2b2p-enemy-identity-freeze-report.md](diagnostics/stage-2b2p-enemy-identity-freeze-report.md),
corrected 2026-09-18) and the timing tooling (`423818e`). The branch now passes
the PAL timing gate that 4.5d failed; 4.5d itself is presented to the owner
together with this fix (the report's option 2).

- **Change.** The PMG publication of the player death is deferred by one
  frame. `apply_player_damage` keeps every decision and clear (lifecycle
  `DYING`, life, `erase_bullet`, `clear_interceptor_pulses`,
  `clear_transient_effects`, HUD, hit sound) but no longer calls
  `begin_player_fighter_explosion`; the first DYING tick of
  `update_player_death` (`player_dying_tick`, 18 B in the ENTITY_CODE tail)
  begins it when the player explosion slot is idle, so the death frame pays
  neither `erase_player` nor the first explosion phase. `BROAD_DEATH_TIMER` is
  now `SHARED_FIGHTER_EXPLOSION_TOTAL+1` (25): the explosion still erases
  itself in the respawn frame, before `respawn_player`. No C, enemy, ring,
  backing/restore, collision, VBI/DLI or PMG-kernel change; hostile pools are
  still zeroed on the death frame.
- **Why not the enemy update or the ring.** Both misses are Light contact
  kills inside `light_update`, after `integration_update_enemy` and
  `rotate_playfield_rows` have already run in the frame; the transition
  cannot skip work that precedes it. Skipping the Light breakup on a lethal
  contact (C-owned) would save ~2,800 more but needs ~14 B in `HYBRID_C_EXT`
  (tail 19 B, floor 16 B): an owner placement decision, not taken.
- **Placement (measured).** BROADSIDE 6,650 B unchanged (size-neutral edits,
  `free_broadside_slot` `$76A7` asserted); ENTITY_CODE 3,126 → 3,144 B
  (`player_dying_tick` `$9D36-$9D47` behind the unmoved Light art, tail 40 →
  22 B); 182 transport sectors, initial boot content 13,132 → 13,150 B
  (envelope 52 → 34 B); linked runtime 17,479 → 17,497 B; `.lbl` diff: only
  the new labels and the ENTITY_CODE size.
- **PAL (measured).** PAL timing audit section above: 0 distinct miss events
  across 67 replays, worst margin 466 (`raider-remnant-rapid-xex-hard` row
  1945, −765 before), row 3007 +1,043 (−407 before); the measured saving per
  death frame is 1,231-1,465 wall cycles. Debris gate: `0-evasive-fire3` and
  `capital-muzzle-ring` PASS; `0-neutral-fire0` 1 blank frame in 1,558
  post-capital frames at host frame 5426, a player-death frame with four
  PairShots erased mid-frame — the documented pre-existing death-frame blink,
  not caused here (its 32 blank frames at `7b50bd6` were the overrun's
  aftermath and are gone). Raider-remnant: fails only on the pre-existing
  explosion count (42/42 emitter shots continued, 0 stale, 0 orphans).
- **Boot smoke.** PASS 4/4: XEX menu 392; ATR menu 554 against deadline 554.
- **Tests.** New harness test (entity-effects): deferred begin, 25-frame
  DYING, explosion erase before respawn. Rebaselined with the reason in each
  file: `game-over`, `score`, `hud-status`, `entity-effects`, `broadside-fire`,
  `light-wingman`, `light-interceptor`, `hybrid-c-arena`, and the
  `scripts/broadside.mjs` model. Focused set 181 tests / 13 failing and full
  suite 675 / 114, both the identical failure-name set to a clean export of
  `423818e` (674 / 114).
- **Owner-visible.** The fighter stays visible one extra frame after a lethal
  hit and shows the ordinary hit flash on it before the death flash; respawn
  and Game Over come one frame later.

Candidate XEX superseded by the respawn double-image fix below. Evidence:
[diagnostics/stage-2b2r-death-frame-deferral.json](diagnostics/stage-2b2r-death-frame-deferral.json).

---

## Respawn double image after the deferral — fixed — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

Owner smoke of `b8ed318c…` **FAILED**: on every death, two PlayerFighter images
appeared during respawn — one at the corridor centre, one four colour clocks
left — flickered, then resolved to one ship. Fixed here; the deferral itself is
unchanged.

- **Cause (measured).** `player_dying_tick` guarded the deferred begin with
  "player explosion slot timer 0 means begin pending". On the LAST DYING frame
  that is false: `tick_shared_fighter_explosions` runs earlier in the same
  frame and, at `EXPL_TIMER` 1, erases the slot and decrements it to 0. The
  guard then read 0, restarted the explosion at the still-pre-death
  `player_x`/`player_y`, and fell through two instructions later to
  `respawn_player` — publishing a second image into P0/P3 for a further 24
  frames and leaving `HPOSP0`/`HPOSP3` at the explosion X instead of
  `PLAYER_RESPAWN_X`. `BROAD_DEATH_TIMER = SHARED_FIGHTER_EXPLOSION_TOTAL+1`
  is what makes both timers finish on that one frame. A regression of the
  deferral, not pre-existing: `2a8ff26` has no begin call in the DYING path.
- **Fix.** The finishing frame leaves before the idle-slot test:
  `player_dying_tick` decrements `BROAD_DEATH_TIMER` first and branches to
  `update_player_death_finished` on zero, so only a non-finishing DYING frame
  reaches the idle-slot test and the begin. `apply_player_damage` is the only
  entry into DYING and sets `PLAYER_DYING` and
  `BROAD_DEATH_TIMER = SHARED_FIGHTER_EXPLOSION_TOTAL+1` in one unbranched
  tail, so "not the finishing frame" is exactly "not yet begun, or still
  running". No begin-pending flag needed, no RAM, 18 B unchanged.
- **Unchanged.** The deferral stands: the death frame still pays neither
  `erase_player` nor the first explosion phase, DYING still lasts 25 frames,
  the explosion still self-erases in the respawn frame before `respawn_player`.
  BROADSIDE 6,650 B (`free_broadside_slot` `$76A7` asserted); ENTITY_CODE
  unchanged; `.lbl` diff is one cheap local label (`.@tick` → `.@running`).
- **PAL (measured).** 0 distinct miss events across 67 replays; **timing-
  neutral** — no session's worst fence margin moved. Worst margin still 466
  (`raider-remnant-rapid-xex-hard` row 1945); row 3007 still +1,043. Death-frame
  cost +0; respawn frame −809 cycles (`update_player_death` 1,898 → 1,562,
  `render_shared_fighter_explosions` 493 → 20).
- **Boot smoke.** PASS 4/4: XEX menu 392; ATR menu 554 against deadline 554.
- **Debris gate and raider-remnant.** Byte-identical to `b8ed318c`: the one
  `0-neutral-fire0` blank frame (pre-existing death-frame blink) and the
  remnant explosion-count failure both persist unchanged, A/B-verified against
  a build of `ac67d9e`.
- **Tests.** The old deferral test could not see this: it never re-read the
  explosion timer after the final `update_player_death`, never called
  `render_shared_fighter_explosions`, and asserted nothing about P0/P3,
  `HPOSP0`/`HPOSP3` or `COLBK`. Two new entity-effects tests drive the full
  main-loop order through frame N+50 and assert one published image, the
  respawn HPOS and no death-flash replay; both fail on a rebuilt `b8ed318c`.
  The `game-over` `player_dying_tick` source freeze is rebaselined with the
  reason in the file. Focused set 175 tests / 17 failing, the identical
  failure-name set to a build of `ac67d9e` (173 / 17).

Candidate XEX `3ce1a1d6…`, ATR `823b961b…`. Evidence:
[diagnostics/stage-2b2s-respawn-double-image.json](diagnostics/stage-2b2s-respawn-double-image.json).

---

## Debris score (owner change request) — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

> **SUPERSEDED IN PART, 2026-09-22 (owner decision).** `DEBRIS_SCORE` is now
> **`$25`**, twenty-five points, and a debris SHOT kill counts toward the
> weapon-pickup capsule. See "Debris reward" below. The mechanism, the
> placement and the "contact awards what a shot awards" rule below are all
> still exactly true; only the constant and the capsule count changed.

- **Request.** Destroying interactive debris awarded nothing; it must award a
  single difficulty-independent `DEBRIS_SCORE = $05`. Debris is an obstacle,
  not an enemy: the value stays an order below the Bomber's `$50` so clearing
  debris cannot compete with killing enemies. *(The value was raised to `$25`
  on 2026-09-22; the reasoning is in "Debris reward" below.)*
- **Where.** `entity_debris_destroyed` (`src/main.s`, ENTITY_CODE) is reached
  only from `entity_debris_hit`, itself reached only from
  `entity_player_fighter_projectile_debris_target` — the lethal PlayerFighter
  shot. It now calls the new 18-B `add_debris_score`, which is the same
  mechanism as `light_add_score` / `add_archetype_score_tail`: one packed-BCD
  add and `jmp update_score_display`. No per-object state, no new RAM beyond
  the constant, no collision-architecture change.
- **Not scored.** Player contact (`entity_player_debris_overlap`), the despawn
  path (`entity_despawn_debris`) and the sector-boundary release all reach
  `integration_debris_release` without passing through
  `entity_debris_destroyed`, so they award nothing. A non-lethal hit awards
  nothing. *Superseded for player contact by the contact-score section below
  (2026-09-18): contact now awards the same `DEBRIS_SCORE`.*
- **Cost.** ENTITY_CODE `$C48` → `$C5D` (+21 B: the routine plus its call);
  ~105 cycles, only on a debris-kill frame. BROADSIDE 6,650 B unchanged
  (`free_broadside_slot` `$76A7` asserted); `HYBRID_C_ARENA` 614/832 B used,
  218 free, unchanged; transport 182 sectors, boot 103 sectors, both unchanged.
- **PAL (measured).** 0 distinct miss events across the audited replays.
  Worst fence margin 466 → **463** (`raider-remnant-rapid-xex-hard`, pre-wait
  24,811 → 24,802); `debris-gate-0-neutral-fire0` row unchanged at pre-wait
  24,206 / margin +1,043.
- **Boot smoke.** PASS 4/4: XEX menu 392; ATR menu 554 against deadline 554.
- **Debris gate.** A/B-identical to a rebuilt `1358ea1`: same lives per phase
  in all three sessions and the same single `0-neutral-fire0` blank frame
  (pre-existing death-frame blink).
- **Pre-existing native failures, A/B-verified unchanged on `1358ea1`:** the
  default wall-trace abort at `weapon-pickup-contact-2-hunt-fire4`, the same
  abort on `weapon-pickup-overlap-2-hunt-fire4`, the
  `capital-muzzle-ring-2-sweep-fire4` stale muzzle/flash abort, and the
  emulator status-2 exits of `capital-contact-{allied,hostile}-medium` and
  `lower-playfield-hostile-contact-xex-hard`.
- **Tests.** New `tests/debris-score.test.mjs` (5 tests): the trace-driven
  lethal award, a non-lethal hit, the contact path, the despawn path and a
  single-call-site source contract. `entity-effects` debris destruction and the
  `hybrid-c-arena` byte ledger rebaselined.

Candidate XEX `07dea143…`.

## Enemy roster freeze (owner decision 21, 2026-09-18)

**ROSTER FREEZE.** With the 4.5d Enemy Identity Freeze accepted, the enemy
roster is closed: **no new enemy archetype without a new owner decision.** This
makes binding what owner decision 20 announced ("the Bomber is the last MVP
archetype"). From here, new gameplay content comes from waves, flight paths,
sector subtypes and boosters — not from new enemy types. The 4.7 boss is not an
enemy archetype and the freeze does not cover it.

The accepted roster is: Raider and Bomber (Heavy, `P1`/`P2`), Wingman and
Interceptor (Light, character-rendered).

## Current task

M6 stage 1c is **OWNER-ACCEPTED**, owner smoke PASS on `aeaf440`:
lance fire-only-with-lock (§BO), merged into main. Finalization includes the
owner-authorized merge and push of main and `codex/m6-lance-lock`.

The separate `b2261c9` boss stress regression was fixed in main merge
`686d3f5` (§BP); it no longer blocks the window levers or release.
Boss death breakup is **OWNER-ACCEPTED** on `acd9590` (§BQ, 2026-10-23),
branch `codex/boss-death-breakup`. Owner smoke passed campaign and direct-start
R1/Citadel/Spine/Bastion ATRs: different horizontal fragment speeds, strong
VSCROL shake decaying over flight, steady clean HUD/ship and normal summary.
Variant B (crown + two wings), 175 frames / 3.5 s, secondary blasts and final
flash are complete. Per-piece vertical wobble was rejected as too costly
(03fe9ee). The scroll-buffer row's possible brief star clipping is accepted.
Seeded entity RNG is saved/restored before summary. Read strobe remains safe
DLI-only, VBI off; four extra engine sectors make it about 1.9 s on emulator.

Accepted resources, measured against 77c3104; this closure changes docs only:

```markdown
| Area | Before -> accepted acd9590 | Free / invariant |
| --- | --- | --- |
| Engine $1000–$1DFF | 1948 -> 2559 useful B | 1025 B |
| Engine disk bytes | 2048 -> 2560 B | +4 sectors |
| Bootstrap F $5200–$53FF | 157 useful / 512 disk B, unchanged | 355 B |
| Wing/crown buffer $1E00–$1FFF | 512 -> 512 B | no growth |
| E scratch $4C00–$4E3F, used span | 301 -> 480 / 576 B | 96 B above high-water |
| Boss install | 383 -> 383 B | 1 B |
| New resident / window / forbidden bytes | 0 | window end $B8FB unchanged |
| Breakup disk sectors | 20 -> 24 | 8 of its 32-sector reservation free |
| Campaign disk sectors | 478 -> 482 placed / 1040 | 558 total free |
```

Accepted native pre-fence R1/Citadel/Spine/Bastion:
14247/14245/22011/14248 against 24300; DMA-on
29535/29537/29534/29537 against 31500; minimum fences
10592/10594/2828/10591 against 500. Entry 325/340/340/344 frames, install
383 B unchanged. All 16800 paired frame checks pass; RNG/VSCROL/list restoration
passes. Seven focused death checks and three map checks passed on acd9590.
Fight/reader code is unchanged; only generated cold count/fold values differ.
[Done as-built plan](plans/boss-death-breakup.md),
[accepted proof and ATRs](diagnostics/boss-death-shake-2026-10-23/README.md).

**M4 limitation:** after the breakup, overlays C/D ($1000–$1DFF), E
($4C00–$4E3F) and F ($5200–$53FF) have been overwritten; the wing/crown buffer
also owns $1E00–$1FFF. A direct transition to the next level must reload C/D/E/F
and reinitialise any reused state before gameplay resumes. Current continuation
is summary -> menu -> START GAME; M4 direct progression is not implemented here.

**KNOWN DEBT — before release:** verify the active-DLI post-fight strobe/read
(~1.9 s on emulator) and full breakup on a real 65XE PAL with SIO2SD. Regenerate
stale release evidence (binding / stage-2) in the full pre-release chain.
Owner acceptance does not clear either debt.

- **Historical normal-build failure since `b2261c9` (2026-10-22):**
  `Runtime wall trace binding mismatch for void-strike-65-boot.bin`.
  Last valid committed evidence is `b3b8e466` (2026-10-21); clean pre-breakup
  main `686d3f5` failed the same binding check. Merges used candidate gates.
  Under §BR this stale binding is a normal-build WARNING with pending evidence;
  the explicit release build still rejects it.
- **Deferred runtime wall-trace repairs — all category (a), before release.**
  No game or scripted-input change is indicated:
  1. **Four "core never fell" / 0/3 summaries:** record defeat before the
     overlay overwrite; replace CHAIN/HOLD samples with read -> breakup ->
     summary events (`scripts/atari800-wall-trace.h`,
     `scripts/runtime-wall-trace.mjs`). Actual summaries and boss bonuses exist.
  2. **Row-switch count / mask 80 -> 82:** scope hooks by overlay phase. The
     old $16DC hook aliases the new top DLI's STA WSYNC; validate breakup
     separately from fight palette switches.
  3. **92 DLI observer deviations:** recognise safe-read and breakup paths
     with their own expectations, including the safe-read HUD entry and its
     three DLIs. Do not apply the old fight entry/phase oracle to these modes.
  4. **Pickup oracle, since `b2261c9`:** capture collected kind and validate
     LIFE separately from Rapid/Spread/Shield rotation. LIFE keeps booster
     state, including 0. All 33 collection records match on `686d3f5` and main.
  The clean `686d3f5` runtime trace took 69 min 42.14 s: all 58 timing audits
  PASS (DMA-on 31479/31500, minimum fence 1497, zero skipped frames and DLI
  deviations), then the old pickup oracle failed. Main's earlier failure at
  0/3 summaries hides that later assertion. The same-failure bisect condition
  was not met. Do not repair or rerun now; M3-H/M3/M4 will change boot/flow.
- **Full release chain still required:** after those repairs regenerate
  runtime evidence and stage-2 evidence, showcase:gif, full npm test and
  failures:reconcile. Normal computed-gate PASS does not clear this debt.

**NEXT TASK:** the pre-existing Citadel gravity-well/lance colour collision
below, as a separate task. Do not implement it as part of breakup closure.

## Music v2 step 10.2 — the GAMEPLAY theme is GRA-2 — `OWNER-SMOKE CANDIDATE` (2026-09-22)

**MUSIC V2 IS COMPLETE.** Both themes are format 2, both compile through one
module, and the gameplay theme the owner approved by ear now plays from the
level image. This is the second and last commit that changes what the owner
hears.

What changed, in one line each:

* **The score.** "GRA-2": 2 voices, 16 bars × 16 rows at 6 frames a row — a
  **30.72 s** loop, the same length as v1 "Contact Line", which it replaces.
  10 pitches on the bass, 9 on the lead, both pure tones with per-frame volume
  envelopes.
* **The player.** 222 → **262 B** of code (the plan estimated 286), 138 →
  **241 B** of score, all inside the 632 B the 2a move reserved: **512 B used,
  120 B free**, and the level image stays at **7 sectors** — no transport
  change at all.
* **The converter.** `scripts/gameplay-music.mjs` is folded into
  `scripts/music.mjs` and deleted, and with it the frozen copy of the v1 menu
  divider table that menu v2 had to leave behind. The gameplay theme carries
  no pitch table: it shares the menu's, and only the dividers it plays are
  compiled into its block.
* **The assets.** `gameplay-theme.v2.json` → `assets/music/gameplay-theme.json`.
  `v2-drafts/` now holds only the two MP3s the owner approved by ear.

**A different encoding from the menu's, on purpose** (plan §1.1). The menu has
four voices with arpeggios and drums and runs in the frontend, where there is
no fence. The gameplay tick is two voices, no arpeggio, no drum, and every
byte of it is fence-relevant — so a row token is a **nibble**, a 16-row column
is **8 bytes**, and it is reached as `gm_columns + id * 8` through a one-byte
offset. No pointer table, no pitch table, one column byte read per channel per
row, no loop over rows. 22 deduplicated columns, two 16-byte sequences, a 10-
and a 9-entry divider map, two envelopes and two AUDC bases: **241 B**.

**Owner answer Q-S1 landed** (`owner-decisions-2026-09-11.md` §AB.2). The
Player Fighter shot SFX moved from POKEY channel 1 to channel 4:

| Channel | Owner | Preempted by |
| --- | --- | --- |
| 1 | music bass | **nothing** |
| 2 | music lead | the hit SFX |
| 3 | engine bed | — |
| 4 | the shot **and** the capital-hull explosion | the explosion outranks the shot |

The lead resumes the score **in place** because the envelope cursors advance
every frame whether or not the register write is suppressed. The two owners of
channel 4 need no arbitration state: `update_sound` writes the shot first and
the explosion second, so the explosion simply wins while its timer runs, and
the shot re-asserts its control byte every frame so it takes the channel back
the moment the explosion ends. The policy is written into
`gameplay-theme.json` itself and the converter refuses any other wording, so
the asset and the player cannot drift apart.

**The Q-S1 condition is MEASURED, not assumed.** The owner made the move
conditional on the capital explosion's AUDCTL not changing the shot's sound,
with a STOP and a fallback to channel 2 if it did. Measured from the running
binary's POKEY write stream: the music and the shot write AUDCTL **not at
all**, and the explosion writes **only 0** — the value gameplay already runs
at (64 kHz clock, no 16-bit pairing, no high-pass). The shot's divider
therefore means exactly the same thing during an explosion as outside one.
**The fallback does not apply.** `tests/music-v2-runtime.test.mjs` holds the
measurement and also pins `CAPITAL_EXPLOSION_SOUND_AUDCTL = 0`, so a later
hull-audio edit cannot change the answer quietly.

**Three tests, all red on `988d5fd` by construction:**

* `tests/music-v2-stream.test.mjs` — plan test (a). The compiled gameplay
  bytes replay the **oracle's** stream for 1,542 frames (a full loop plus one
  row, so the wrap is covered). Source and stream pinned by SHA-256.
* `tests/music-v2-runtime.test.mjs` — plan test (b). The **shipped XEX** in
  the NMOS harness, through the level-image vector, 1,542 ticks: the binary's
  per-frame register state equals the oracle's, **0 differences**, and no
  write reaches AUDCTL or channels 3 and 4.
* same file — plan test (c). With `play_player_fighter_projectile_sound` at
  frames 30 and 200 and `play_hit_sound` at frame 100, in `main_loop`'s own
  order (`update_sound`, then the tick): **channel 1 equals the oracle on
  every frame**; while the hit runs channel 2 carries `$88` and not the music;
  from the first frame after it clears channel 2 is the oracle's again, at the
  envelope position the score reached; and the shot's `$33..$38` phase appears
  on channel 4. A fourth test runs the shot with the music on and with it off
  and asserts the two channel-4 register sequences are **identical** — the SFX
  envelope is intact.

**`tests/player-fire-audio.test.mjs` re-targeted to channel 4.** Every
assertion is the one it always was, with `AUDF1`/`AUDC1` replaced by
`AUDF4`/`AUDC4`: the phase still lives in RAM, the write-only register is
still never read back, the `$33..$38` sequence is still complete and never
restarted, and `scripts/player-fire-audio-trace.mjs` follows the shot to its
new registers. Two assertions are **new**, because the channel is now shared:
the shot must not touch channel 1 anywhere, and `@capital_silent` must not cut
a live shot. One harness fix was forced by the move: the trace never zeroed
`CAPITAL_EXPLOSION_SOUND_TIMER`, which did not matter while the two SFX were
on different channels; left at the cold fill it indexes the explosion's
frequency table far past its end and masks every shot. `silence_audio` zeroes
it on the real startup path, so the harness now does too.

**`tests/gameplay-music.test.mjs` rewritten for v2.** The v1 encoding pins are
replaced by test (a); everything else is re-targeted and kept — the transport,
the GAME MUSIC option, the ON/OFF watchdog, the death path, the call sites,
and the SFX ownership. The placement test's "byte-identical to the v1 player"
half is replaced by test (b); its placement, vector and transport assertions
are untouched.

**Measured, against `988d5fd`:**

| | before | after |
| --- | ---: | ---: |
| gameplay player code | 222 B | **262 B** (plan estimated 286) |
| gameplay score | 138 B | **241 B** |
| level-image block | 369 of 632 B | **512 of 632 B**, 120 B free |
| level image | 7 sectors | **7 sectors**, unchanged |
| gameplay state | 6 B at `$4EDD` | **6 B at `$4EDD`**, byte-neutral |
| `ENTITY_CODE` | 3,165 B, 1 B free tail | **3,161 B, 5 B free tail** |
| `music_tick_gameplay` min / max | 41 / 246 cycles | **118 / 336** |
| worst fence margin | 1,977 | **1,985** |
| measured DMA-on maximum | 31,081 | **31,200** (physical headroom 4,368) |
| `STARFIELD` raw / packed | 1,990 / 1,701 B | **1,990 / 1,701 B**, untouched |
| boot transport | 204 sectors | **204 sectors**, initial block 103 |

**The tick got dearer and the margin got better.** The plan costed a worst
case of +280 cycles on a single frame and asked for a flag below 1,700. The
measured tick is +77 on an ordinary frame and +90 on a row frame, and the
worst fence margin **rose 8 cycles to 1,985** — the binding frame
(`director-complete-2-natural-sweep-fire0` f6629) is not a row frame, and v2's
row frame is cheaper than v1's because the nibble encoding replaced a
self-modified pointer load. The next binding rows are **2,985**
(`director-complete-1-natural-sweep-fire0` f3631) and **3,737**
(`debris-effects-2-sweep-fire4` f4189). Nothing moves toward 1,700.

**Reserved: starfield expansion — unchanged.** Owner decision AB.4. This
session spent **none** of it: the gameplay music lives in the level image, not
in `STARFIELD`.

| | reserved |
| --- | ---: |
| `STARFIELD` free run tail | **348 B raw ** |
| margin to the 1,804 B correction gate | **103 B packed** |
| margin to the 1,825 B hard gate | 124 B |
| staging stream margins A / B | 16 / 203 B |

**Gates (MEASURED this session).**

* Default build links and the **release gate is green**: no unrecorded gate
  failure, `timing_and_dli_passed = true`, `docs/recorded-gate-failures.json`
  unedited, the recorded-failure list **exactly the same 40 entries**.
* Runtime evidence regenerated as this commit's own change: 64 sessions,
  **0 distinct miss events**, 0 rows over the hard gate, every session PASS.
* Boot smoke **8/8**, `--atari800-source=build/atari800-trace`. Milestones
  unmoved: XEX loader 135 / menu 391, ATR loader 339 / menu 595; the level
  image verifies byte-exact at `$A600` on every session, 7 command frames, 26
  load frames, 0 wire retries. `boot-deadline-baseline.json` is **not**
  re-recorded.
* `npm test` on the default build: 771 tests, **0 new failures** against the
  `988d5fd` list. Four pins re-recorded deliberately in the same commit, each
  with its reason in the test, and all four are the same four bytes: deleting
  the v1 player's self-modified read tail at `$9D21` shrank `ENTITY_CODE` —
  `light-interceptor.test.mjs` code bytes 3,165 → 3,161, free tail 1 → 5,
  `light_glyph` `$9D2B` → `$9D27`, `light_interceptor_glyph` `$9D3B` →
  `$9D37`, and `light-wingman.test.mjs` staging margin 77 → 81. A fifth,
  `pause.test.mjs`, dropped its `fire_timer` test of `music_stop_gameplay` for
  the stronger assertion that the shot is not on channel 1 at all.
* Still red exactly as at baseline, and **not** touched:
  `player-fire-audio.test.mjs`'s SPREAD cadence histogram
  (`{12: 62, 28: 187}` pinned, `{12: 149, 28: 150}` measured). That pin was
  already stale at `988d5fd`, it is about weapon cadence and not audio, and
  re-recording it is not this session's work. Its audio assertions, which this
  session did re-target, pass.

**Two things the code does that the plan did not say.**

1. `music_restore_gameplay_channels` is now just `jmp gm_publish`. v1 cached
   an AUDF/AUDC pair because it only wrote POKEY on a row boundary, so without
   the cache an unpause could leave the voices silent for five frames. v2
   publishes every frame, so restoring is one publication brought forward; it
   costs one frame of envelope cursor per unpause and no state at all.
2. The `$39 → $3F` ABI pad before `free_broadside_slot`. `music_stop_gameplay`
   lost the six bytes of its `fire_timer` test when the shot left channel 1,
   which would have moved the fixed `$76A7` integration release target. That
   pad exists to absorb exactly this; nothing executes in it.

**What the owner must smoke.** The gameplay theme itself, on the XEX and the
ATR, and on SIO2SD where the level read is real hardware: that GRA-2 is what
they approved; that the bass really does keep the pulse through shots and
hits; that the shot on channel 4 still reads as the same shot; and that the
music sits under the SFX at the drafted ~60 % rather than fighting them. If
the balance is wrong, the fix is per-instrument volume edits in
`gameplay-theme.json`, re-auditioned through `preview/render.py` — not a
player change.

## Music v2 step 10.1 — the MENU theme is sketch B — `OWNER-SMOKE CANDIDATE` (2026-09-22)

**The menu sounds different now.** This is the first commit of the music work
that changes what the owner hears. `assets/music/menu-theme.json` is the
owner-approved **sketch B** draft, in **format 2**, and the menu player in
`STARFIELD` is a new per-frame renderer that plays it.

What changed, in one line each:

* **The score.** 43 pitches (38 chromatic pure B2-C6 plus 5 poly-4 buzz bass),
  5 instruments with volume envelopes and arpeggios, 3 drums, 8 bars × 16 rows
  × 4 channels at 6 frames a row — a **15.36 s** loop. The v1 "Fleet in
  Shadow" cinematic mix is gone.
* **The player.** v1 wrote POKEY once every eight frames. v2 publishes four
  voices **every frontend frame**, advancing each voice's envelope, arpeggio
  or drum macro. 216 → **353 B** of code, 513 → **514 B** of data.
* **The converter.** `scripts/menu-music.mjs` is replaced by
  `scripts/music.mjs` (validate, compile, render the include, model the
  player) plus `scripts/music-oracle.mjs`, an independent port of the
  reference renderer's rules. `scripts/gameplay-music.mjs` stays until 2b.
* **The assets.** `menu-theme.v2.json` → `assets/music/menu-theme.json`;
  the renderer is `assets/music/preview/render.py` (reads a theme, writes a
  WAV, never writes a JSON); the sketch generators are provenance under
  `preview/sketches/` behind a `--write` guard;
  `assets/music/README.md` rewritten for v2.

**Three tests, all red on `307bcd1` by construction** (the tree's menu theme
was format 1 and the binary carried the v1 player):

* `tests/music-v2-stream.test.mjs` — plan test (a). The converter's model over
  the **compiled bytes** equals the **oracle's** stream for 774 frames (a full
  loop plus one row, so the wrap is covered), AUDF ignored while AUDC is `$00`.
  Pins the approved music by SHA-256 of the source and of its stream.
* `tests/music-v2-runtime.test.mjs` — plan test (b). The **shipped XEX** is
  loaded into the NMOS harness, `music_start_menu` then `music_tick` 774
  times, every POKEY write trapped: the binary's per-frame register state
  equals the oracle's, **0 differences**, and the tick touches nothing above
  `$D207` — no AUDCTL, no channels it does not own.
* `tests/music-v2.test.mjs` — the converter's validation rules, each exercised
  by mutating the committed theme: the poly-4 buzz rule, the chromatic pure
  block, four instruments per channel, terminal silence, drum volumes, the
  255-byte macro page, `audctl = 0`, arpeggio reach, and the drum-token bias.

**`tests/menu-music.test.mjs` is retired.** Where each of its assertions went:

| v1 assertion | now |
| --- | --- |
| deterministic compile, byte counts, manifest agreement | `music-v2-stream.test.mjs`, test 1 |
| approved source and POKEY trace SHA-256 | `music-v2-stream.test.mjs`, test 3 — against the v2 source and the oracle stream |
| start / stop / restart reset the transport and the registers | `music-v2-stream.test.mjs` (model) and `music-v2-runtime.test.mjs` (binary) |
| the tick advances on exact PAL row boundaries without drift | `music-v2-stream.test.mjs`, last test — and the frame-exact stream comparison over a whole loop would catch any drift anyway |
| the call sites: starts in the main menu, stops before gameplay | `music-v2-runtime.test.mjs`, last test, carried verbatim |
| `music_stop` clears AUDF1-4 / AUDC1-4 / AUDCTL through `silence_audio` | same test, plus the behavioural check in `music-v2-runtime.test.mjs` |
| **"summed volume ≤ 13", the gated drone** | **no longer applies.** That rule and that instrument belonged to the v1 cinematic mix. Owner decision AB, Q-V1 declines a rescale: sketch B peaks at **41** and the owner judges it in the emulator. The peak is reported in the manifest and asserted, not capped |
| **the channel mask leaves channels free for SFX** | **no longer applies.** The v2 menu owns all four voices unconditionally; `MUSIC_CHANNEL_MASK` is the gameplay player's alone now. The "writes only AUDF1-4/AUDC1-4" test is the property that survived |

**One forced change outside the menu.** The v1 gameplay score indexed
`music_frequency_table` **inside the menu data** (`frequencySource:
"menu-theme"`). The menu's table is now 43 format-2 dividers, so
`scripts/gameplay-music.mjs` carries a frozen copy of the sixteen v1 dividers
and emits the leading 14 into its own block as `game_music_frequency_table`.
**Superseded by step 2b below**, which replaced the v1 score entirely and
deleted that module and its frozen table.
The gameplay data grows 124 → **138 B** inside the level image (263 B still
free there) and its POKEY stream is **unchanged, byte for byte** —
`tests/gameplay-music-placement.test.mjs` still proves it over a full loop.
`music_frequency_table` is no longer exported from main. Step 2b deletes all
of it.

**Measured, against `307bcd1`:**

| | before | after |
| --- | ---: | ---: |
| menu player code | 216 B | **353 B** (plan estimated 358) |
| menu score | 513 B | **514 B** |
| menu state | 6 B | **4 B** counters + **20 B** BSS (`$548A-$549D`) + **10 B** zero page (`$00A2-$00AB`) |
| `STARFIELD` raw | 1,852 B | **1,990 B** (+138; the plan costed +143) |
| `STARFIELD` free run tail | 486 B | **348 B** |
| `STARFIELD` packed | 1,505 B | **1,701 B** (+196) |
| margin to the 1,804 B correction gate | 299 B | **103 B** |
| margin to the 1,825 B hard gate | 320 B | **124 B** |
| staging stream margins A / B | 44 / 371 B | **16 / 203 B** |
| boot transport | 203 sectors | **204 sectors**; initial block 102 → **103** |
| level image | 7 sectors | **7 sectors**, unchanged |
| worst fence margin | 1,977 | **1,977**, unchanged |
| menu tick cost | ~46 / ~300 cycles | **383-492** ordinary frame, **515-920** row frame (peak = bar load) |

**Reserved: starfield expansion — what is left.** Owner decision AB.4. Menu v2
spent 138 B raw / 196 B packed of the room 2a freed. **Still reserved and
untouchable: 348 B raw, 103 B packed** against the correction gate (124 B
against the hard gate). The packed figure is the binding one — the v2 score is
pitch and column tables, which pack worse than code. Staging stream A is now
at **16 B** of its 960-byte window, and that, not the gate, is what a further
raw growth in the first 1,017 bytes of `STARFIELD` would break first.

**Gates (MEASURED this session).**

* Default build links and the **release gate is green**: no unrecorded gate
  failure, `timing_and_dli_passed = true`, `docs/recorded-gate-failures.json`
  unedited, the recorded-failure list **exactly the same 40 entries**.
* Runtime evidence regenerated as this commit's own change: 64 sessions,
  **0 distinct miss events**, 0 rows over the hard gate, every session PASS.
  Worst fence margin **1,977** (`director-complete-2-natural-sweep-fire0`
  f6629, pre-wait 23,272) — **unchanged**, as it must be: the menu has no
  fence. The next binding rows are **2,981**
  (`director-complete-1-natural-sweep-fire0` f3631) and **3,742**
  (`debris-effects-2-sweep-fire4` f4189), both unchanged. Measured DMA-on
  maximum 31,081, physical headroom 4,487.
* Boot smoke **8/8**, `--atari800-source=build/atari800-trace`. Milestones
  unmoved from 2a: XEX loader 135 / menu 391, ATR loader 339 / menu 595, level
  image byte-exact at `$A600` on every session, 7 command frames, 0 wire
  retries. `boot-deadline-baseline.json` is **not** re-recorded.
* `npm test` on the default build: 764 tests, **109 failures, 0 new** against
  the `307bcd1` list; one that was red there now passes (`showcase and asset
  sheets regenerate without ignored capture files`). One pin re-recorded
  deliberately in the same commit with the reason in the test:
  `tests/starfield.test.mjs` initial boot sectors 102 → 103.

**The listening check (plan §5) is only half done — the owner owes the other
half.** What was verified: every `$C` divider in the theme now passes the
poly-4 rule as a **converter validation**, and the rule is exercised by a test
that breaks the theme deliberately. Measured periods, all full 15 (a periodic
tone, not noise):

| id | N | N+1 | poly-4 period | f | cents |
| --- | ---: | ---: | ---: | ---: | ---: |
| C2~ | 63 | 64 | 15 | 65.98 Hz | +15 |
| E2~ | 51 | 52 | 15 | 81.20 Hz | −26 |
| F2~ | 48 | 49 | 15 | 86.17 Hz | −23 |
| G2~ | 42 | 43 | 15 | 98.20 Hz | +4 |
| A2~ | 37 | 38 | 15 | 111.12 Hz | +18 |
| KICK | 42, 57, 76, 91, 102 | — | 15 each | 98.2 → 41.0 Hz | sweep |

**No divider misbehaves and nothing was retuned.** What was **not** done: an
actual by-ear pass in Atari800. The emulator's audio could not be captured
headlessly on this machine — SDL's disk audio driver writes one buffer and
stalls, and Atari800's own audio recorder is started from the UI. So the
"does 41 sound like a drum hit or like clipping" question (Q-V1) and the ear
test of the bass and the kick are **both owner smoke**, through
`npm run play:xex`. The owner can also audition the composition away from the
hardware with
`python3 assets/music/preview/render.py assets/music/menu-theme.json out.wav`.

**Defaults applied where the owner has not answered**, both to be confirmed:

* **Q-Z1 — zero page, as the plan recommends.** The four column pointers and a
  scratch pair are 10 bytes of equates at `$00A2`, the first free zero page
  above `READER_ZP`, guarded by `.assert __ZP_LAST__ <= $A0`. The alternative
  was four self-modified `lda $FFFF,y` sites at +16 B of code.
* **Q-A1 — the Python sketches kept as provenance**, under
  `assets/music/preview/sketches/`, behind a `--write` guard. **The MP3s were
  NOT deleted**, which is a deliberate deviation from the recommended default:
  `MENU-B-z-pliku.mp3` is the recording the owner approved by ear and the
  reference for the smoke that has not happened yet, and `GRA-2-z-pliku.mp3`
  belongs to 2b. Delete them when the owner has accepted what the hardware
  plays.

**What the owner must smoke.** The menu theme, on the XEX and on the ATR: that
sketch B is what they approved, that the buzz bass and the kick are tones and
not noise on real POKEY, and whether a peak summed volume of 41 sounds like a
mix or like clipping. If it clips, the fix is per-instrument volume edits in
`menu-theme.json`, re-auditioned through `render.py` — not a player change.

## Music v2 step 2a — the gameplay player moves into the level image — `OWNER-SMOKE CANDIDATE` (2026-09-22)

Owner answer **Q-P1 ACCEPTED** (`owner-decisions-2026-09-11.md` §AB,
`plan-music-v2.md` §1.4 placement G1). The gameplay music player and its score
left `STARFIELD` and became the fifth independent link,
`src/hybrid/gameplay-music.s` + `cfg/gameplay-music.cfg`, spliced into every
level image behind the reader's eight-byte header and executing from `$A608`.

**This commit changes nothing the owner hears.** It is a pure move: the v1
score, encoding, tick and POKEY write stream are unchanged.
`tests/gameplay-music-placement.test.mjs` proves it by running the moved
player through its vector in the NMOS harness for a full loop plus one row
(1,542 frames) and comparing the final `AUDF1/AUDC1/AUDF2/AUDC2` state of
every frame with the committed v1 JS player model — 0 differences, and no
write ever reaches `AUDCTL` or channels 3 and 4.

**Why this came before menu v2.** `plan-music-v2.md` §10 ordered the menu
first; §1.3 of the same plan shows why that order cannot hold — menu v2 alone
is +143 B raw against a packed gate with 19 B of correction-gate headroom, so
an intermediate menu-first commit would break the gate. The landed order is
**2a → menu v2 → 2b**.

**Measured, against `278199a`:**

| | before | after |
| --- | ---: | ---: |
| `STARFIELD` raw | 2,198 B | **1,852 B** (−346) |
| `STARFIELD` free run tail | 140 B | **486 B** |
| `STARFIELD` packed | 1,785 B | **1,505 B** (−280) |
| margin to the 1,804 B correction gate | 19 B | **299 B** |
| margin to the 1,825 B hard gate | 40 B | **320 B** |
| staging stream margins A / B | 44 / 91 B | **44 / 371 B** |
| boot transport | 205 sectors | **203 sectors**; initial block 104 → **102** |
| level 1 image | 2 sectors (256 B) | **7 sectors (896 B)** |
| ATR START GAME read | 7 frames, 2 command frames | **26 frames, 7 command frames** (+19, exactly as planned) |
| `music_tick_gameplay` min / max | 42 / 246 cycles | **41 / 246** (the min path lost a page-crossing branch penalty) |
| worst fence margin | 1,985 | **1,977** (`director-complete-2-natural-sweep-fire0` f6629, pre-wait 23,272) |
| `ENTITY_CODE` free tail | 1 B | **1 B** (unchanged, deliberately — see below) |
| music state `$4ED9-$4EE9` | 17 B | **17 B**, byte-neutral |

**Reserved: starfield expansion.** Owner decision 2026-09-22 — the room
`STARFIELD` gained (346 B raw / 280 B packed) is reserved for the roadmap's
"STARFIELD PER SECTOR" work (conditional thickening in
`generate_starfield_row`, per-sector star colour) and is not available to
anything else in the music sessions. **Superseded by the menu v2 section
above**, which spent 138 B raw / 196 B packed of it and leaves **348 B raw /
103 B packed** — quote that section's figures, not these.

**Two deliberate deviations from plan §1.4**, both recorded in
`memory-map.md` and `plan-music-v2.md`:

1. The vector table is **three** entries (`START`, `TICK`, `RESTORE`), not
   two: `resume_gameplay_audio` really does call
   `music_restore_gameplay_channels`, so a two-entry table would have meant
   inventing a behaviour change inside a pure move.
2. The four-byte self-modified read tail `game_music_read_token_tail`
   **stays in `ENTITY_CODE`** at `$9D21`. The boot smoke checksums the whole
   level buffer at its gameplay snapshot (frame 3300, after
   `start_gameplay`), so a block that modified itself would fail that
   comparison. The block is strictly read-only at runtime; `ENTITY_CODE`'s
   tail stays 1 B rather than the 5 B the plan predicted.

**Gates (MEASURED this session).**

* Default build links and the **release gate is green**: no unrecorded gate
  failure, `timing_and_dli_passed = true`, `docs/recorded-gate-failures.json`
  unedited.
* Runtime evidence regenerated as this commit's own change: 64 sessions,
  **0 distinct miss events**, every session PASS. Worst fence margin **1,977**
  (`director-complete-2-natural-sweep-fire0` f6629); next binding rows
  **2,981** (`director-complete-1-natural-sweep-fire0` f3631) and **3,742**
  (`debris-effects-2-sweep-fire4` f4189). Measured DMA-on maximum 31,081,
  physical headroom 4,487.
* Boot smoke **8/8**, `--atari800-source=build/atari800-trace`. The level
  image is verified byte-exact at `$A600` on every session, 0 wire retries.
  Milestones move −1 frame (XEX menu 392 → 391, ATR menu 596 → 595): a
  shrink, inside the ±10 warn band, so `boot-deadline-baseline.json` is
  **not** re-recorded — its rule is about deliberate growth.
* The four mode-gated native replays were A/B'd against a clean `278199a`
  build: `--raider-formation-only` PASS; `--raider-sector-only`,
  `--raider-remnant-only` and `--debris-gate-only` fail **identically** before
  and after (same message, same session, same single blank frame in
  `debris-gate-0-neutral-fire0`). **0 new.**
* `npm test` on the default build: **0 new failures** against the `278199a`
  list, and one that was red there now passes (`assembly preserves SFX
  ownership, lifecycle, and GAME MUSIC persistence`). One pin re-recorded
  deliberately in the same commit, with the reason in the test:
  `tests/starfield.test.mjs` initial boot sectors 104 → 102.

**What it costs roadmap 4.6.** LevelDef starts at image sector **6** (header
byte 7, previously reserved and zero, now records it), leaving **27 sectors /
3,456 B** of the 32-sector buffer. The reservation inside the image is sized
for the **v2** player (632 B, 355 used, 277 free), so session 2b moves no
sectors and pays no further transport cost. The owner's recorded consequence:
pending decision **Q-1** (`LEVEL_BUFFER` 16 vs 24 sectors,
`plan-4.6-placement.md`) must be re-costed with the per-level music — the
owner leans to 24.

**What the owner must smoke.** That gameplay music still sounds exactly as it
did, on the XEX and — because the player now arrives over SIO — on the ATR,
including a START GAME that takes about 0.4 s longer, and on SIO2SD, where
the level read is real hardware.

## Main-menu title colour run — fixed — `OWNER-SMOKE CANDIDATE` (2026-09-20)

The menu title coloured **12** cells of a **14**-character title: on screen
`VOID STRIKE` was highlighted and `65` was left in the plain colour. Two sides
encoded the title's length and only one followed the 2026-09-04 rename
(`d72dd6a`): `scripts/preview.mjs` derived its run from the title record,
`src/main.s`'s `style_main_menu_title` hard-coded `ldx #11`. The defect stood
from 2026-09-04 and was masked because `--menu-raster-only` aborted in its
static clauses before reaching a live session. Diagnostic:
[diagnostics/menu-title-colour-run-two-cells-short.md](diagnostics/menu-title-colour-run-two-cells-short.md).

**Fixed by derivation, not by a corrected literal.** The title string now
exists once in the repository, as `.define MAIN_MENU_TITLE_TEXT` in
`src/main.s`; `MAIN_MENU_TITLE_LENGTH = .strlen(MAIN_MENU_TITLE_TEXT)` is what
`style_main_menu_title` loads, and the screen record emits the same define.
`scripts/preview.mjs` gained a ca65 `.define` expansion pass and `.strlen`
support, and no longer carries the title as a literal of its own.
`tests/frontend.test.mjs` evaluates the routine's `ldx` operand and compares it
with the record's own length, so neither side can be handed a number again;
the test reads `12 !== 14` at `6190d2e`.

**Cost: 0 bytes, 0 cycles.** `build/void-strike-65.lbl` is byte-identical to
the pre-fix build and every segment size is unchanged; the only map difference
is the `main.s` line number of a segment's first contribution. The loop runs
two iterations more per menu build, outside the visible frame.

**`--menu-raster-only` now clears the title clause** and every other
per-snapshot clause, and stops one clause further along, on the harness's
hard-coded `canonicalRasterSha256` (`runtime-wall-trace.mjs:1992`) — an
accepted-raster hash captured before the fix. All ten required checkpoints
agree on one new raster,
`ee08628457a1c489a7ee780c7e2739410c31284c53e9b021f4d2ff8efad8999a`. That hash
was deliberately **not** updated here: it is the accepted player-visible image,
so re-accepting it is the owner's call. With it swapped locally the audit runs
to completion, 8/8 sessions — it is the only thing left in the way.

**Gates.** Boot smoke **8/8**. PAL timing audit over every replay that runs —
the default set to its pre-existing abort, each post-abort session by
`--only-session=`, then `--raider-formation-only`, `--raider-sector-only`,
`--debris-gate-only` and `--raider-remnant-only` — **72 replays, 137,000
frames, 0 distinct miss events, every replay PASS**. Worst fence margin
**1,464 cycles** (`raider-remnant-rapid-xex-hard`, frame 1945, maxWall 30,437);
maximum wall across the set 30,609 cycles. The worst margin is unchanged from
the accepted Option D figure, as a 0-cycle change should leave it.

**Test suite**: `npm test` cannot complete at this HEAD and could not before
this change either — its final (non-candidate) build requires
`docs/runtime-wall-trace.json` to bind to the current artifacts, and the
committed report still binds to XEX `ab682d84…`, 21,399 B. Verified by A/B:
`node scripts/build.mjs --quiet` fails with the identical
`Runtime wall trace binding mismatch` with this session's source changes
stashed. Against a candidate build the suite reads **694 tests / 578 pass /
113 fail**, versus **693 / 577 / 113** at `6190d2e`, and the two failing-test
name sets are **identical** — one new test, one new pass, no regression.

## Owner decision A (2026-09-20) — the ATR must boot without OPTION — **OWNER-SMOKE CANDIDATE**

**Not accepted. Needs owner smoke AND a real-hardware smoke this session could
not run** (see "What the owner must verify on SIO2SD" below).

### The defect

Distribution defect, not a gameplay one. The free ATR only reached the game if
the player held OPTION at power-on. `boot_entry` ended in `rts` and relied on
OS coldstart jumping through `DOSVEC`; coldstart only does that when no
cartridge is enabled. Measured by the feasibility session in the trace
emulator: with BASIC enabled the ATR loads all 182 sectors and the PC then
lands at **$A8AA inside the BASIC ROM at frame 223**, and the menu never
arrives by frame 2500; with BASIC off the menu arrives at frame 555.

It went unnoticed because **all four boot-smoke cold sessions ran `-nobasic`**.
No gate ever exercised the OS path that fails.

### The boot sequence change

- `boot_stage2_atr_entry` now begins `jsr disable_basic_rom`, ahead of the SIO
  chunk load; `boot_stage2_xex_entry` likewise, ahead of `jmp start`.
- `boot_entry` ends `jmp start` instead of `clc` / `rts`. The OS is never
  returned to. `DOSVEC` is still published — for the warm-start path and for
  the boot-smoke ATR entry-identity invariant.
- `disable_basic_rom` is `lda PORTB / ora #$02 / sta PORTB / lda #$01 /
  sta BASICF / rts`. Read-modify-write, so **bit 0 (OS ROM) and bit 7
  (self-test) are preserved** and only bit 1 is forced to 1; `BASICF` ($03F8)
  = $01 is the flag the OS warm start re-reads, so RESET does not map the ROM
  back in.
- **Ordering.** Writes into a mapped ROM window are lost, so the unmap runs at
  each medium's stage-2 entry — strictly earlier than every write either medium
  makes. Nothing in this build targets `$A000-$BFFF` today (ATR chunk staging
  is `$8100`; no segment in `cfg/atari-boot.cfg` loads above `$9FFF`), so no
  write was being lost before the change either; unmapping first makes that
  structural rather than incidental.
- It is not in `start` because the fixed `$01A3` bootstrap prefix has fewer
  than three bytes free, and not at the top of `boot_entry` because
  `boot_entry` must stay exactly 24 bytes: `start` is pinned at `$201E` since
  `scripts/build.mjs` requires `resident_runtime_suffix` at `$21C1` = `start` +
  `$01A3`. The 14-byte routine reuses the retired 4.5M-M3 padding exactly, so
  every later address is unchanged, and `boot_return` (the OS init vector)
  shares its `rts`.

### Cost

The initial boot block was **exactly full** (13,172 content + 12 envelope =
103 × 128), so the six bytes of call sites cost one sector: initial block
**103 → 104**, transport **182 → 183**. Deliberate growth under owner decision
22. `docs/boot-deadline-baseline.json` was **not** re-recorded — the measured
ATR menu frame did not move. `tests/starfield.test.mjs` re-records
`initialBootSectors` 103 → 104 (a transport-format pin, not a deadline pin).

### Boot smoke — now eight cold sessions, 8/8 pass

`-basic` sessions added on both media at both cold RAM fills.

| Session | Medium | Cold fill | BASIC | `menu` | `frontend_poll` | baseline | delta |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| `xex-a5` | XEX | `$A5` | off | 392 | 393 | 392 | 0 |
| `xex-5a` | XEX | `$5A` | off | 392 | 393 | 392 | 0 |
| `atr-a5` | ATR | `$A5` | off | **554** | 555 | 554 | 0 |
| `atr-5a` | ATR | `$5A` | off | **554** | 555 | 554 | 0 |
| `xex-a5-basic` | XEX | `$A5` | **on** | 383 | 384 | 392 | -9 |
| `xex-5a-basic` | XEX | `$5A` | **on** | 383 | 384 | 392 | -9 |
| `atr-a5-basic` | ATR | `$A5` | **on** | **538** | 539 | 554 | -16 |
| `atr-5a-basic` | ATR | `$5A` | **on** | **538** | 539 | 554 | -16 |

The ATR menu frame did **not** move on the BASIC-off sessions despite the extra
sector. With BASIC enabled both media reach the menu *earlier* — OS coldstart
takes a shorter path when a cartridge is enabled.

**Negative control.** The pre-fix source was rebuilt and run against the new
eight-session gate: `atr-a5-basic` fails ("did not reach a complete loader
raster by frame 300") while the four `-nobasic` sessions and both
`xex-*-basic` sessions pass. The new coverage reproduces the reported defect
and localises it to ATR × BASIC-enabled. **The XEX was never affected**: it
enters at `RUNAD = boot_stage2_xex_entry` and never executes `boot_entry`, so
it never depended on `DOSVEC`.

### PAL timing audit

Full set re-run on this build: default wall-trace run, then
`--raider-formation-only`, `--raider-sector-only`, `--debris-gate-only`,
`--raider-remnant-only`, then the standalone summary over
`build/runtime-wall-trace`.

**72 replays, 137,000 traced frames, 0 distinct miss events**, 0 rows over
target, 0 over the hard gate, 0 fence-model disagreements, every session
`passed`. Worst fence margin **1,464 cycles** on `raider-remnant-rapid-xex-hard`
frame 1945 (max wall 30,437) — byte-for-byte the Option D worst margin, as
expected: this change adds no gameplay-time work, only 14 B of one-shot boot
code and 6 B of call sites. Next five: 1,713 on
`memory-integrity-{xex,atr}-2-hunt-fire4`, `raider-remnant-normal-xex-hard` and
`weapon-pickup-2-hunt-fire4` (frame 1963), then 1,831 on
`director-complete-1-natural-sweep-fire0`.

The replay set covers the 64-replay default run (the eleven `baseline-9040`
sessions, targeted, parallax cadence, fighter flash, debris effects, weapon
pickup and its traversal/contact/overlap sessions, the three director-completion
runs, early-enemy, memory-integrity, lower-playfield, engine startup and
engine-restart) plus `two-pmg-raiders-xex-hard`, `raider-sector-xex-hard`, the
three debris-gate replays and the three raider-remnant replays.

Every behavioural failure in the set is the recorded pre-existing one, with
unchanged numbers: the three "did not capture 16 consecutive contact rasters"
sessions, the default run's terminal pickup-raster abort, `raider-sector-xex-hard`
"did not return to post-sector OPEN", and the debris visibility gate's
`debris-gate-0-neutral-fire0` post-capital 1 blank / 1,558 in view / 1
disappearance — identical counts to the recorded `0a90c1c` baseline.

### Test suite

`node --test tests/*.test.mjs` A/B against HEAD `80bf1e2` on the same machine:
**577 pass / 112 fail before and after, 0 new failures.** The 112 are the
pre-existing set caused by the stale, currently un-regenerable
`docs/runtime-wall-trace.json`; `npm test` itself is blocked at HEAD too,
because it runs a *final* build which refuses to bind to that stale report.
`tests/runtime-wall-trace.test.mjs` now asserts the boot-smoke session list as
a (medium, cold RAM fill) matrix per BASIC state instead of a pinned count of
four, so it validates the stale committed four-session report and a live
eight-session one exactly, and does not become a trap when that report is
finally regenerated.

### What the owner must verify on SIO2SD

Emulator success is necessary but not sufficient, and this changes the boot
contract. On a stock 65XE PAL from SIO2SD:

1. the ATR boots to the main menu with **BASIC enabled and nothing held on the
   keyboard**;
2. the ATR still boots with **OPTION held**;
3. the XEX still runs in both cases;
4. **RESET during gameplay does not bring the BASIC ROM back** (this is what
   the `BASICF` write is for and it is the part an emulator proves least well);
5. load time is unchanged in practice — the transport grew by one sector.

Until 1-4 pass on hardware, the ATR boot contract is proven in Atari800 only.

### Evidence

[diagnostics/atr-basic-enabled-boot.json](diagnostics/atr-basic-enabled-boot.json).
Documentation corrected with it: `hardware-testing.md` (the "No BASIC
dependency" line was **wrong before this fix and is right after it**; the
correction is recorded inline, with new cold-start and real-hardware boxes),
`memory-map.md` (`$A000-$BFFF` is now unconditionally RAM), `architecture.md`
(cold-startup handoff, 104-sector initial block).

## Roadmap (owner decision 21, 2026-09-18)

This ordering **replaces** every earlier ordering in the documents, including
the "roadmap after 4.5" list in owner decision 20. The full text of each item
is in [plan-realizacji.md](plan-realizacji.md) §4.

1. **Option D — Bomber standing cost.** Skip the 16-row `P1`/`P2` body copy in
   `draw_enemy_member` when a member's Y is unchanged (X goes through
   `HPOSP1,x` anyway). ~1,164-2,328 cycles per frame with two Bombers. This is
   a **hardware-critical renderer invariant**: it needed a High plan with proof
   of every `P1`/`P2` writer and of the pause and respawn paths.
   **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18, `0002d84`): the worst fence
   margin rises from
   450/466 to **1,464 cycles**, and a native `enemy_pmg_mismatch` gate now
   rebuilds the expected plane every traced frame and holds the skip to its
   invariant.
2. **Population budget measurement** — three numbers that gate 4.6 wave design:
   (a) how many Lights fit simultaneously with debris and a pickup capsule
   live; (b) how many Heavy + debris + capsule (roughly known: 1,464 cycles of
   margin with two Bombers after Option D, 450/466 before it); (c) what debris
   alone costs as object count rises.
   The same task answers: does player-vs-capital-hull collision read the
   character map or assume a fixed corridor width; can the starfield colour
   change per sector, and what else uses that register; and can
   `generate_starfield_row` conditionally thicken the field, at what per-row
   cost.
3. **4.6 data-driven Encounter / Wave Director**, with three owner decisions
   folded in:
   - **SECTOR SUBTYPES.** A level is a path of sectors: `SPACE`, `CAPITAL`,
     `BOSS`. `SPACE` has two subtypes: **SWARM** (many character-rendered
     Lights, no Heavy) and **ELITE** (one or two Heavy, no swarm). Heavy and
     swarms never coexist — this removes the worst-case population the budget
     cannot afford. Each subtype declares a maximum simultaneous population and
     **admission ENFORCES it**, rather than leaving it to level-design intent.
     Debris and pickups run in every sector, so they are a standing tax in
     every budget.
   - **PATH-DRIVEN WAVES.** The flight path is a property of the wave, not of
     the archetype, so the same archetype can fly a sine, an arc, a loop or a
     snake in different waves (Zybex-style envelopes). `WaveDef` carries:
     `archetype`, `path`, `count`, `spacing`, `entry`.
   - **STARFIELD PER SECTOR.** The `SPACE` sector should look distinct:
     nebulae as conditional thickening/brightening inside
     `generate_starfield_row`, plus a per-sector star colour. No new objects,
     no second scroll layer.

   Hierarchy: `LevelDef -> SectorDef(+subtype) -> WaveDef -> Encounter Director
   -> admission -> EnemyArchetype`. The Director owns what / when / how many /
   formation / wave end; the Archetype owns movement, fire, HP, score,
   `weapon_class`.
4. **Player weapon boosters.** `weapon_class` already exists, pickup capsules
   already have a full lifecycle, and 12 hostile projectile glyphs are free.
   The cost lands in the player projectile slots (**4,407** cycles in
   `handle_collisions`, MEASURED at HEAD in `build/manifest.json`
   `runtimeTiming.cpuDmaOff`; the 2,945 previously stated here is stale), so
   prefer boosters that do **not** multiply shots in flight (faster rate,
   stronger shot, piercing) over spread, which must be costed separately.
   Scheduled **after Option D**. **Owner decision N (2026-09-20) makes the
   headline booster permanent:** one variable, "booster level 0-5", setting
   projectile damage, with death costing one level. **Decision U** settles the
   signalling: **shape and sound**, not colour — a per-level bolt from the
   player glyph bank's three spare codes, plus a different firing sound as
   parameters on the existing POKEY channel. Colour is rejected; `COLPF2` is
   shared. See the new decisions section below.
5. **4.7 Boss** — designed **data-driven** (phases, movement pattern, fire
   pattern, HP, weak points as data) so that later bosses are records rather
   than implementations. This is a decision to make **when planning 4.7**, not
   afterwards.
6. **4.8a Capital geometry** — deeper, uneven gondolas at varying heights,
   variable corridor width, bigger debris; River Raid-style spatial flying.
   Data plus a collision check.
   **4.8c enemy traffic in the capital corridor** is the backlog item next to
   it (recorded 2026-09-22): Lights share the corridor with the player, and
   because transients publish only to `CH_SPACE` the hull, gondola and turret
   always win priority. Minimum scope, owner-approved — free-cell placement
   and a lateral clamp, **no avoidance AI and no enemy-vs-hull collision**.
   Described in `project-overview.md` §4.8 and `plan-realizacji.md` §5.
7. **Level complete / next level**; **12-level campaign as data**; polish.
   **Owner decision AC (2026-09-22): TWELVE levels**, a boss on each, easiest
   difficulty beatable by anyone — superseding decision E's sixteen, which is
   withdrawn as the 1.0 target and kept only as a possible post-1.0 extension.
   The eight-level content target that appeared in `project-overview.md` §6.1
   and design-4.6 §6 stays withdrawn. Twelve is **four regions of three**
   (1-3, 4-6, 7-9, 10-12), one enemy hull style per region, so all four styles
   are used in 1.0.

## Owner decisions E-W (2026-09-20) — the game concept is settled

**Recorded, not implemented.** No gameplay, renderer, engine or build behaviour
changed for these. Full text, with rationale, in the decision journal:
[owner-decisions-2026-09-11.md](owner-decisions-2026-09-11.md), section
"Decyzje literowe 2026-09-20". A-D were moved into the same section from
`project-overview.md` §5.3.

| Letter | Decision |
| --- | --- |
| **E** | ~~**Sixteen levels**, not eight~~ — **SUPERSEDED in its number by AC (2026-09-22): 1.0 ships TWELVE levels**; sixteen is withdrawn as the 1.0 target and kept only as a possible post-1.0 extension. E's other clauses survive under AC: **a boss ends every level; the easiest difficulty beatable by anyone.** The eight-level content target stays withdrawn. |
| **F** | Capital variety is **parametric**: four segment-art sets, with length in segments, turret density and maximum gondola protrusion as three independent 4-step parameters. One hull variant per level. ≈ 4 × 1,253 B on disk instead of one art set per level. (Assumptions changed by **AA**: one allied hull for the whole game, four *enemy* styles by region. Regions are three levels each under **AC**.) |
| **G** | Capital turrets stay **non-destructible**. Confirms backlog 4.8b. |
| **H** | Boss: **one controller, a record per boss** (module layout, weapon placement and count, weak points). Boss weapons reuse existing `weapon_class` records, to save code for the boosters. |
| **I** | **Boss laser**: drawn at once from gun to bottom of screen — the earlier "unfolding beam" is withdrawn. One second, telegraphed by ~2 s of visible gun heating with sound, destroys everything in its path. 1 / 2 / 4 per level on ~~1-4 / 5-9 / 10-16~~ → **1-4 / 5-8 / 9-12, rescaled by AC (2026-09-22)** to the twelve-level campaign. Cost assessment is an owner ESTIMATE, to be costed at 4.7. |
| **J** | Difficulty scales the existing reload/spacing scaling **and** damage: player-dealt, player-taken, contact and boss. |
| **K** | Lives: three at start, **+1 after each odd level from 3**. The rule is unchanged; the enumeration follows the campaign length, so under **AC** it is **3, 5, 7, 9, 11 — five extra, eight in all**, not the seven (ten in all) that sixteen levels gave. A shorter campaign carrying less reserve is intended — owner confirmed 2026-09-23. |
| **L** | Level select from the furthest level reached. RAM only; a difficulty change in the menu resets it to level 1; the menu shows which levels are available. |
| **M** | High scores: **RAM only, no disk write.** Confirms today's behaviour. |
| **N** | **Permanent weapon booster**, level 0-5. One variable; the level sets damage; death costs one level. Both repo checks **ANSWERED** (below). Colour no longer carries the signal — see **U**. |
| **O** | **Loader screen**: a random line from 8-16 short English texts spoken by the fighter's cynical onboard AI, plus an animation stepped one frame per sector read — not a progress bar. Texts (~640 B for 16 lines) resident before the read starts. Written in a later session. |
| **P** | **End screen**: eventually an animation in the top third at full width plus a text scroll below — a separate sub-project, a loaded sector, not resident. A simple message suffices for now. |
| **Q** | **The project rules are explicitly superseded.** `plan-realizacji.md` §7 and `reguly-projektu.txt` §11 keep their "BASIC RAM, loader changes, runtime disk I/O" entries, marked SUPERSEDED with the superseding decision and why the ground changed. `reguly-projektu.txt` is now version 3.2. |
| **R** | **Hardware measurements deferred — risk OWNER-ACCEPTED 2026-09-20.** Register below. |
| **W** | **The between-levels reader uses DIRECT SIO, not the OS `SIOV`.** Supersedes the "resident `SIOV` reader (~80-120 B)" of decision 23 §10.1 and `project-overview.md` §4.3, which named the wrong reader *and* the wrong estimate: direct SIO is **~250-350 B** (ESTIMATE). The game has run with `sei` set, with `NMIEN` never enabling the VBI, and with nothing but the game writing `DLISTL`/`DLISTH`, `CHBASE`, `PMBASE` or the colour registers since start; the OS route would have to unwind all three and re-establish them, with a display-shadow exposure window on both sides of the call. Direct SIO unwinds none of them — no OS vector is ever taken. Implemented from the protocol specification (Altirra Hardware Reference Manual ch. 9), not vendor GPL-2 code, so `AGENTS.md` rule 13 is not strained. **IMPLEMENTED 2026-09-20 by roadmap 4.3** (section above). The ESTIMATE was low: the core measured **682 B**, the whole module 1,466 B with its display and texts. Three register values in the plan built on this decision were wrong and were corrected against the manual before any code was written — see the 4.3 section and `diagnostics/sio-register-probe-2026-09-20.json`. |
| **U** | **Booster level is signalled by SHAPE and SOUND**, not colour. A thicker/doubled bolt per level (the player glyph bank has three spare codes) plus a different firing sound per level (parameters on an existing POKEY channel). The two act at different moments and reinforce rather than duplicate, so neither may later be dropped as redundant. Colour was conditional on one check, the check was run, and **colour is REJECTED**: `COLPF2` is shared (below). Five levels stand; three may read more clearly if sound discrimination proves weak — settled during balancing. |

### Campaign decisions 2026-09-22 — AC (twelve levels) and AD (enemy variants)

**Recorded, not implemented.** No gameplay, renderer, engine or build behaviour
changed. Full text in the journal:
[owner-decisions-2026-09-11.md](owner-decisions-2026-09-11.md), sections AC and
AD.

| Letter | Decision |
| --- | --- |
| **AC** | **Version 1.0 ships TWELVE levels.** Sixteen is withdrawn as the 1.0 target and kept only as a possible **post-1.0 extension**; decision **E** is superseded in its number and keeps its history. The campaign is **four regions of three levels — R1 1-3, R2 4-6, R3 7-9, R4 10-12** — so **all four enemy hull styles are used in 1.0**. This narrows decision **AA** item 2's regions (were 1-4, 5-8, 9-12, 13-16); the rest of AA stands. The **allied** hull colour changes at the halfway point: levels **1-6** the brighter steel **`$88`** (chosen at the hull step-1 smoke), levels **7-12** a darker step — **`$84` or `$86`**, picked at a later smoke. **The enemy colour is unchanged.** Decision **I**'s boss lasers rescale to **1 / 2 / 4 on levels 1-4 / 5-8 / 9-12**. A boss still ends every level and the easiest difficulty stays beatable by anyone. Decision **K**'s enumeration follows the rule to **3, 5, 7, 9, 11 — five extra, eight lives in all** (owner-confirmed 2026-09-23). |
| **AD** | **A per-level enemy "variant" is a RE-SKINNED existing archetype, never a new one.** "Defender" and anything like it is an `appearance[3]` Light bitmap, optionally a `weapon_glyph[2]` projectile look, plus path, cadence and subtype ceiling — **all level data, no new archetype code**. A variant behaves **exactly** like its archetype; **differing behaviour is a separate roadmap item with its own budget**. Rationale: level files may repaint and re-arrange, never add behaviour (4.6 data architecture). |

**`LEVEL_MAX_ID` stays 16 — owner decision, 2026-09-23.** The code indexes
sixteen and **the data delivers twelve**: `LEVEL_MAX_ID = 16`
(`src/hybrid/sector-reader.s:131`), the `16 * 3 B = 48 B` directory assertion
(`:903`) and the generator (`scripts/build.mjs:622`) are **unchanged**. Nothing
breaks — the four surplus directory entries simply carry a zero `count`, which
`sector_reader_lookup` already rejects without touching SIO, exactly as it
rejects a level absent from the disk today.

Trimming to twelve would free **12 B resident** and **recompute the evidence**
(runtime evidence, boot baseline). It is therefore **a minor memory reclaim in
the backlog — to be taken when bytes run short**, not opportunistically.
`plan-4.3-sector-reader.md` §9 keeps its figures because they describe code
that stays. Carried in `plan-realizacji.md` §5 and the journal backlog; **not**
added to STATUS §Backlog, which unmerged `caab79d` is editing.

### Correction 2026-09-20 — the OS VBI does **not** rewrite the display shadows during SIO

Several documents, `design-4.6-data-architecture.md` §3 and
`project-overview.md` §6 among them, stated that the OS VBI rewrites `DMACTL`,
the display list, the colours, `CHBASE` and `PMBASE` from its shadows **during**
SIO. **It does not.** OS SIO sets `CRITIC`, which suppresses VBI stage 2 for the
whole call (*Mapping the Atari*, location 66 `$42`; corroborated by HiassofT's
OS-SIO replacement, which sets `CRITIC` as its third instruction after `SEI`).
The real exposure is narrower: a window on either side of the call — between
re-enabling the VBI and SIO setting `CRITIC`, and again after SIO clears it.

**The hard requirement survives intact**: a loader-mode display must **set** the
OS shadows (`SDLSTL`/`SDLSTH`, `RAMTOP`, `MEMTOP`), not merely restore the
hardware registers afterwards. Only its stated reason was wrong — and a plan
written from the wrong reason would guard the wrong window. Corrected in
`design-4.6-data-architecture.md` §3 and `project-overview.md` §6 on 2026-09-20.

> **VOID 2026-09-20, once the reader existed.** The requirement was conditional
> on a reader that hands control to OS SIO. Under decision W the reader is
> direct SIO, and the one roadmap 4.3 built calls no OS routine, takes no
> vector and writes no shadow; its loader-mode display is a DLI-free ANTIC 2
> screen raised with `NMIEN = 0`, so there is no VBI to restore anything from,
> and `start_gameplay` rebuilds every display register afterwards regardless.
> Nothing needs to survive the read. The measurement behind the requirement
> still stands; the requirement itself is withdrawn in all three documents.

### What decision N's two repo checks measured — both ANSWERED

- **No existing booster modifies damage. ANSWERED: no.** MEASURED:
  player-shot damage is a hardcoded `lda #$01` at `src/main.s:3892`;
  `queue_enemy_damage`'s only other callers are player-enemy contact and
  capital fire. Rapid Fire changes cadence, Spread changes count, Shield
  absorbs. The booster level can be the sole source of the number, so "one
  variable, level 0-5" stays one variable and does not become a system of
  composing modifiers.
- **Player projectile classes do not share the hostile `<= 9` limit.
  ANSWERED: they have their own bank.** MEASURED
  (`build/fighter-weapons.inc`): player glyphs are their own bank at base 11,
  stride 9, 36 codes; the `<= 9` assert (`src/main.s:797`) bounds the hostile
  bank at base 90 only. The player ceiling is `src/main.s:792`,
  `BASE + COUNT <= CAPITAL_HULL_GLYPH_BASE = 59`, so **five looks (45 glyphs,
  codes 11-55) fit with three to spare**; a sixth does not. This is what pays
  for decision U's per-level bolt shape.

### Decision U — the COLPF2 check, and why colour is REJECTED

MEASURED at HEAD `95eac61`. In the gameplay field,
`GAMEPLAY_COLPF2 = PLAYER_FIGHTER_PROJECTILE_COLOR` (`src/main.s:511`) is the
register for pixel value `%11` **in a positive screen code** (a code with D7
set goes to `COLPF3` instead). Three live objects besides player projectiles
draw in it, and a fourth is declared:

1. **The debris-destruction effect, in its yellow phase.** Fragments and core
   at `EFFECT_FRAGMENT_GLYPH_BASE = 118` (`src/main.s:716`, assert `:771`) are
   deliberately alternated between a positive code and `code|$80` —
   `@fragment_yellow`/`@fragment_red` and `@yellow_core`/`@red_core`
   (`src/main.s:10754-10789`). The fragment glyphs
   (`build/entity-effects.inc:122-124`: `$C0,$F0,$3C,$30`) carry `%11` pixels,
   so the yellow half of that two-phase flicker is drawn in `COLPF2`.
2. **Three allied capital-hull glyphs.** Every allied glyph is `screenBank:
   pf2`, i.e. a positive code (`EMIT_ALLIED_HULL_CODEBOOK` =
   `$3D,$3E,$3B,$41,$3C,$3F,$40,$42,$43,$44,$45`; the enemy codebook is
   `$CC,$C9,…`, all inverse). `allied_service`, `allied_turret_housing` and
   `allied_turret_muzzle` carry `%11` pixels, and all three are placed in
   `EMIT_ALLIED_HULL_PACKED_MAP` (nibbles `6`, `9`, `B`).
3. **The capital explosion core in its `pf2`-banked cells.**
   `EMIT_CAPITAL_EXPLOSION_PHASES` (`build/capital-hulls.inc:259-264`) emits
   `$57` (positive → `COLPF2`) alongside `$D7` (inverse → `COLPF3`) for the
   same glyph, which carries `%11` pixels.
4. **The allied capital shell — declared, not yet emitted.**
   `projectileVisuals.capital.alliedRegister = COLPF2` and
   `CAPITAL_PROJECTILE_ALLIED_ATTRIBUTE = 0`
   (`build/capital-hulls.inc:83`), but nothing in `src/` uses it: only the
   hostile attribute is written (`src/integration-glue.s:177`).

**Checked and not sharing it:** stars (`COLPF0`/`COLPF1`); debris glyphs
110-117 (no `%11` pairs at all); hostile projectiles (`COLPF0`/`COLPF1` by
contract, never `%11`); Light Wingman and Interceptor
(`src/hybrid/light-wingman.s:27`, inverse code → `COLPF3`); Heavy Raider (PMG);
the HUD (its own DLI zone, `HUD_COLPF2 = $00`, `src/main.s:515`); allied
engines. **Dead data, not a user:** `weaponPickupRapidFire`'s
`fillRegister: COLPF2` — the `EMIT_WEAPON_PICKUP_*` macros are invoked nowhere
in `src/`; the character capsule was replaced by the fifth-player PMG mark in
`COLPF3`.

Recolouring `COLPF2` per booster level would therefore recolour the debris
breakup, three allied hull glyphs and the capital explosion core — exactly what
`art-direction.md` forbids. **Colour stays `$1E` at every level**; shape and
sound carry the signal.

## Technical-debt register — OWNER-ACCEPTED RISK 2026-09-20 (decision R)

| # | Debt | What it invalidates if it goes wrong |
| --- | --- | --- |
| 1 | **RESET during gameplay may re-map the BASIC ROM over `$A000-$BFFF`.** The `BASICF = $01` write should prevent it; an emulator proves this least well. | Decision B stands entirely on it. |
| 2 | **Real per-sector read rate.** Since `fix/hardware-boot` (2026-10-09) the boot smoke runs real SIO (`-nopatch`) and MEASURES the register-level rate in Atari800: 3.7–3.8 frames a sector (about 75 ms), boot to menu 1,351 frames (27.0 s). The game's own reader was register-level all along. Atari800's drive model is not a real drive; the hardware stopwatch is [hardware-testing.md](hardware-testing.md) §23. | The inter-level pause and how much content fits on disk. Decision O is designed not to care; E and F do. |
| 3 | **The ATR boot-without-OPTION fix is emulator-proven only.** Until `fix/hardware-boot` (2026-10-09) **no ATR booted on a real machine at all**: stage 2 armed `DSTATS` once per chunk, so a real machine stopped on the red halt with or without OPTION ([diagnostics/hardware-boot.md](diagnostics/hardware-boot.md)); the SIO patch hid it from every committed run. Fixed; both OPTION states boot under real SIO in Atari800; the hardware smoke is [hardware-testing.md](hardware-testing.md) §23. | Decision A, and through it the unconditional window (B) and the whole roadmap on real hardware. |
| 4 | **What the OS occupies above `$BC20`** was unmeasured. | **Measured 2026-09-20 — see below.** Entry retained because the measurement is Atari800-only. |
| 5 | **The ATR's sector interleave is not a documented property of the build** (added 2026-09-20). Sectors are laid out logically ordered. | Nothing on SIO2SD or in emulation. On a **real 1050**, logically-ordered sectors make the drive "blow a rev" between reads: roughly **half speed, ~208 ms per sector instead of ~104**. Every real-hardware load figure derived from disk doubles, including the inter-level pause (decision O) and how much content fits inside an acceptable wait. The owner will verify on a CA2001 once he has a monitor for it, and notes that in practice almost everyone will run this on an emulator or SIO2SD. |
| 6 | **Atari800 cannot hear what POKEY really plays** (added 2026-10-10, `fix/hardware-audio`). It does not model SKCTL bit 4 holding timers 3 and 4, so channels 3 and 4 were silent on hardware from the first ATR to `b99fb418…` while every emulator run played them ([diagnostics/hardware-audio.md](diagnostics/hardware-audio.md)). Fixed; `tests/hardware-audio.test.mjs` and `tests/hardware-boot.test.mjs` assert SKCTL bit 4 clear at the menu, at every sector-reader exit (START GAME, the boss entry) and in play. Other POKEY behaviour Atari800 does not model (init-mode clocks, two-tone, timer phase) would be just as silent in every committed run. | Whether a sound is audible on hardware: only the ear test ([hardware-testing.md](hardware-testing.md) §24) proves it. |

### The window measurement (debt item 4, done)

The boot-smoke observer now records `SDLSTL`/`SDLSTH` (`$0230`), `MEMTOP`
(`$02E5`) and `RAMTOP` (`$6A`) in every snapshot. **8/8 sessions pass.**
EMULATOR-MEASURED, Atari800 7.1.2 PAL/XL, identical on both media and both cold
RAM fills:

| BASIC at coldstart | `RAMTOP` | `MEMTOP` | `SDLSTL`/`SDLSTH` | OS screen | Usable window |
| --- | ---: | ---: | ---: | --- | ---: |
| disabled | `$C0` | `$BC1F` | `$BC20` | `$BC20-$BFFF`, 992 B | `$A000-$BC1F` = **7,200 B** |
| enabled | `$A0` | `$9C1F` | `$9C20` | `$9C20-$9FFF`, 992 B | all 8,192 B |

**Plan against 7,200 B.** The frame-1 snapshot reads zero in all eight sessions
— the OS has not initialised those cells that early; the values above come from
frames 250 onward and are constant thereafter.

**Second result, not looked for:** cold-started **with** BASIC the OS puts its
screen at `$9C20-$9FFF` — inside resident game RAM (`ENTITY_CODE` tail,
`DIRECTOR_C_PRE`, `LEVEL1_DATA`, `DIRECTOR_C_CODE`), not in the window.
`disable_basic_rom` unmaps the ROM but does not move the OS shadows. Nothing
breaks today — MEASURED `NMIEN = $80` from frame 250 on, so the OS VBI NMI is
off — but the between-levels reader must **set the OS shadows before handing
control to SIO**, not just restore hardware registers afterwards. This is now a
**hard requirement on the sector reader**, written where the reader is
specified: `design-4.6-data-architecture.md` §3. Evidence: `build/runtime-wall-trace/boot-smoke/report.json`,
`snapshots[].sdlst` / `.memtop` / `.ramtop`.

### Boot-frame note, re-measured 2026-09-20

"**+2 PAL frames per occupied sector**" is **not an identity**. With the same
183 sectors the ATR menu arrives at **554** frames cold-started without BASIC
and **538** with BASIC enabled (XEX: 392 and 383). A 16-frame ATR spread —
eight sectors' worth by the rule — from a variable unrelated to sector count.
Combined with decision A's +1 sector not moving the frame at all, the rule is
frame-quantised and was calibrated over one 177→182 range on one emulator. Use
it to size a budget, never to predict a frame. The committed baselines
(XEX 392, ATR 554) are the BASIC-off figures.

## Backlog — deferred, not forgotten

- **Distinct capsule colours — after the window levers** (owner 2026-10-23):
  Rapid `$1C`, Spread `$2C`, Shield white `$0E`; LIFE is magenta `$4C` since VS65-145.
  Deferred, not implemented: **~22+ B incl. publication bypass**, before the
  remaining restore/init work. Costing: commit `a64229b`,
  [Citadel gravity colour plan](plans/citadel-gravity-color.md).

Deliberately deferred work, distinct from the open defects above. Not to be
started without owner instruction.

- **Bastion indestructible-part hit feedback** (owner request 2026-10-23,
  later task): players cannot distinguish indestructible shields or guns
  locked behind sequential shields from destructible elements. Signal an
  ineffective hit with a lower, duller sound than segment destruction and/or
  a different-colour flash. Graphic changes are the costlier option. Deferred;
  not implemented by the boss-breakup task.

- **Bind docs/media/{enemies,bosses} into the media manifest — needs the
  one-animation pin in tests changed (separate task)** (docs/enemies-bosses-pages,
  owner's Phase A answer 8, 2026-10-19). The Enemies and Bosses pages' 40
  pictures and cuts are regenerated by `node scripts/pages/media.mjs` from the
  captures in `scripts/pages/stills.json`, but `tests/github-showcase.test.mjs`
  pins `docs/media/manifest.json` to one animation, so they are not hash-bound
  to the build.

- **The banner task's boss entry headroom** (fix/r4-immobile, the owner's
  answer 4, journal §AR). Region 4's entry is 261 host frames of the 280
  limit (decision AM): 19 left, against the ~25 the banner is expected to
  cost. Options for that task: a smaller banner; the banner replacing the
  loading screen's gun-row data; reclaimed entry frames; an owner decision on
  the limit. [design/boss-banners/r4-void-citadel-note.md](design/boss-banners/r4-void-citadel-note.md).

- **The Interceptor's downward exit: "break away sideways, then dive"**
  (feat/interceptor-standoff, owner answer E1 of 2026-10-12, decision AK
  point 10; **an option after the window levers**, order B). The owner asked
  that a looping Interceptor leave by the nearer vertical edge, never down
  through or next to the player's column. Built and measured: no Interceptor
  ever left downward in 58 replays. The standoff tracks the player's column
  at the player's top speed, so the 28-HPOS clearance the rule needs never
  opens; the rule reduced to "always up", which ships (E1 (b), 0 B). The way
  to a visible downward exit: from the lower half the Interceptor first
  slides out of the player's column (4 HPOS a frame, away from the player;
  at a wall it climbs instead), then dives once 28 HPOS clear. MEASURED as a
  build: +74 raw / +51 packed in `light_tick_body` over the rule as asked,
  **window record 1,423 of 1,387 B: a twelfth sector**. It waits for the
  window levers, or for another home for window code. Plan
  [plans/interceptor-standoff.md](plans/interceptor-standoff.md) §13.5, §13.10.

- **C1 and the boss-sector integrity coverage — CLOSED by `feat/sector-flow`
  (2026-10-08, `OWNER-SMOKE CANDIDATE`)**, section "Sector flow" above: the
  Director holds a space sector's end while the live enemies exceed the next
  space sector's caps (M4's prerequisite met), and three integrity replays
  carry laser-active frames with no lives held.

- **Frozen-checkpoint gate fields computed from the rows** (chore/evidence-
  integrity item 5, follow-up). `scripts/runtime-wall-trace.mjs` writes these
  `gate.*` fields as hard-coded constants from frozen accepted checkpoints, so
  the tests that assert them measure nothing on the current build:
  `entity_effects_foundation` `:7994-7995` (`budget_overrun_frames`,
  `passed`, and its measured figures); `debris_visual_polish` `:8012`;
  `explosion_colour_flash` `:8046-8047`; `destructible_debris` `:8065-8066`,
  `:8072`; `enemy_breakup_effects` `:8090-8093`; `weapon_pickup_rapid_fire`
  `:8111-8112`; `weapon_pickup_spread_shot` `:8162-8163`, `:8180`. Asserted at
  `tests/runtime-wall-trace.test.mjs:573-580`, `:760`, `:788`, `:851-855`,
  `:912-914`, each annotated "RECORDED AS VACUOUS". Make them computed from
  the rows (or retire them as history); the live per-frame gates today are
  `weapon_pickup_shield` and the PAL audit in `gate.timing_and_dli_passed`.

- **Hull style by level: 16-level quarters in play, three-level regions on the
  loading screen and the boss** (S5-1 review finding, recorded by S5-2,
  2026-10-09; **an owner decision for M7**). `hullStyleIdForLevel`
  (`scripts/build.mjs`) maps levels 1-4 / 5-8 / 9-12 / 13-16 to R1-R4 through
  `LEVEL_MAX_ID` 16, and `alliedColpf1ForLevel` switches the allied steel at
  level 8 (`level * 2 <= 16`; the decision text says 1-6 / 7-12); `--hull-style`
  overrides the same mapping. The loading screen's art and the boss region use
  three-level regions (decision AC: 1-3, 4-6, 7-9, 10-12;
  `min(3, (id - 1) / 3)`). Recommended: three-level regions everywhere. To
  reconcile in the same decision: the owner's earlier wish that the capital
  colours change every four levels with the laser tiers (1-4 / 5-8 / 9-12).

- **Record the player's state at boss entry (hull, booster, lives, entry
  frame) per director-complete session in the committed trace report, so
  fight-length changes can be explained (tool for M8)** (owner brief,
  chore/evidence-integrity, 2026-10-08). Not implemented.

- ~~HEAVY DESTRUCTION EFFECT~~ — **CLOSED 2026-09-22**, implemented as
  plan-4.6-placement.md §7.4 **variant 2** for **both** Heavy archetypes. See
  "Heavy break-up" below.

- **PROJECTILE LOAD LEVERS — costed 2026-09-21, NOT applied.** A **25 % fire-rate
  reduction** (with damage +25 % to keep time-to-kill, or damage left to final
  balancing) lowers the **average** projectiles in flight by about a quarter —
  roughly **700-1,500 cycles on a dense frame**.
  **Figures verified against the current build** (`weapon-pickup-2-hunt-fire4`,
  2,788 effect-free fighter rows, pre-fence bucketed by projectiles in flight):
  **~574 cycles per player projectile** least-squares, **~729** between the two
  best-populated buckets — the brief's ~740 stands; **~79-117 per hostile
  projectile**, which is **lower than the ~200 the brief assumed**. Mean load is
  2.8 player and 2.5 hostile projectiles, so a quarter off the average is
  ~450-580 cycles on an ordinary frame and ~820-1,050 on a dense one.
  **It does not bound the WORST frame.** The pools are fixed-size and a held
  trigger still fills them, only more slowly, and the fence cares about the
  worst case, not the average.
  **The direct worst-case lever is POOL SIZE**: one fewer player PairShot slot
  (five today, `INTERCEPTOR_PROJECTILE_SLOT_BASE = 5`) is a hard ceiling
  regardless of rate, worth ~574-729 cycles off the worst frame by the same
  measurement.
  **Fire rate is a feel decision, not a performance one**, and belongs to final
  balancing alongside difficulty and the permanent booster. **If margin is ever
  short, reach for pool size first.**

- **Disk save (progress, high scores) — PARKED** (2026-09-20). Needs SIO write,
  error handling, and a decision about whether the game's own ATR stays
  pristine when people share disk images. Decisions L and M keep both in RAM
  for exactly that reason.
- **End-screen animation and its scroll text** (decision P, 2026-09-20). The
  scroll text is written at the end of the process.

- **4.8b destructible gondola guns.** Confirmed as backlog by **owner decision
  G (2026-09-20): capital turrets stay non-destructible.** Turrets are not
  objects today:
  `BROAD_TURRET` is a shell field and `BROAD_TURRET_FIRED` a fire latch — no
  HP, no slot state, not a collision target. This is a **new object type**
  needing its own plan and budget, and it **must not delay the boss**.
- **Hostile projectile motion is visibly stepped** (recorded 2026-09-18, a
  deferred finding, **not a defect and not a regression**). Hostile projectiles
  advance 2 scanlines per frame — the Bomber torpedo 2 scanlines every other
  frame — drawn as glyph phases inside a single ANTIC 4 cell, so the motion
  reads as stepping rather than gliding. The owner verified it is present in
  every build back to 4.5c (`2a8ff26`) and earlier, so **it did not come from
  4.5d or Option D**. Smoothing it needs either more glyph phases (12 free
  hostile codes exist) or a different rendering approach, and it touches the
  projectile publication hot path — so it is costed work, not polish.
- **`advance_tracked_muzzles` captures `MUZZLE_BACKING` from the wrong cell**
  (recorded 2026-09-19, **unmeasured**, a deferred finding). `src/main.s:6281-6283`
  derives `MUZZLE_SCREEN_LO/HI` = row start + column 8/31, then reads the backing
  byte with `lda (dst_ptr),y` at `y = 0` — the **row start**, not the muzzle cell
  it just derived. `restore_active_muzzles` therefore returns column 0's content
  to column 8/31. Same defect class as the launch-flash constant fixed in the
  BLOCKED_MUZZLE_ORPHAN_TRANSIENT work below, in the tracked path instead. Found
  while implementing that fix and deliberately left alone: outside the bounded
  task, and no measurement yet shows a player-visible effect.
- **Broadside admission can move `BROAD_ROW_LO` under a live flash**
  (recorded 2026-09-19, **unmeasured**, pre-existing). `src/main.s:7829` calls
  `set_broadside_row_ptr` for a newly admitted slot without consulting
  `BROAD_FLASH_TIMER`. A shell released within four frames of launch frees its
  slot while the flash is still running, so re-admission repoints the flash at a
  new cell and abandons the old one. `scroll_broadside_scene` already treats a
  live flash as owning the row pointer (`:7973-7975`), so admission is the one
  path that does not. Not observed in the 6,000-frame capital-muzzle replay.
- **`fix/broadside-scan-hull-map` — the hull-edge scan reads the screen row**
  (recorded 2026-10-06, accepted by the owner, plasma FX B1.2 option 3,
  `docs/plans/plasma-fx.md` §11.6 and §12.1). `broadside_hits_opposite_hull`
  finds the opposite hull's edge on the shell's **screen** row, bounded since
  plasma FX B1.1 to the hull codes 59-89. Any object drawn on the hull's edge
  cell - a break-up effect, debris, a Light, an enemy shot - hides that cell,
  so the edge moves one cell inward and the shell's hit is delayed by a cell
  (a frame). Accepted as is, no bytes. The fix: the scan reads the hull map or
  the saved background instead of the screen row. Do it together with a
  BROADSIDE relocation, hull damage marks (M5 wish-list item 19) or the
  capital hull geometry 4.8a (M7).
- **The weapon-pickup traversal clause should measure the pickup's own slot**
  (recorded **2026-09-28**, MEASURED, deferred by the owner at 4.6 step 2's
  closure; plan [plans/director-4.6.md](plans/director-4.6.md) §11 item 11).
  The step-2 blocker was repaired by re-scripting
  `weapon-pickup-traversal-2-observe-*` from fire delay 4 to **8**, and **8 is
  the only value of the fifteen swept with no violation**. The repair is
  therefore **fragile**: the traversal needs 108 frames, level 1 sector 1's
  debris-clear window is 128, so **20 frames is the whole slack the replay has**
  and any future change to that debris cadence moves it again. The durable fix
  is a clause that **distinguishes the debris slot from the pickup's logical
  slot**: `entity_active_mask === 2` is a surviving character-era conjunct
  measuring the whole entity plane, so a debris admitted beside an **intact**
  capsule reads as a broken capsule. Re-pointing it at the pickup's own slot bit
  — `(mask & 2) !== 0`, which the smooth-sequence gate already uses — would make
  the clause say what its message says and cost nothing it currently catches.
  Full measurement and the fire-delay sweep:
  [diagnostics/pickup-traversal-clause-2026-09-28.md](diagnostics/pickup-traversal-clause-2026-09-28.md).
  **STILL OPEN after the pickup-colour task, and confirmed by it** (owner
  decision, **2026-09-29**, plan [plans/pickup-colour.md](plans/pickup-colour.md)
  §7 item 10). Re-measured on `PLAYER3` at fire delays 4, 5, 6 and 8: the
  capsule's own three conjuncts hold on **108/108 frames at every delay**, and
  `entity_active_mask === 2` is the only one that ever fails — 26 frames at delay
  4, 27 at 5, 0 at 8. **The clause was not changed there**; the session stays at
  fire delay 8 and this item is the follow-up, with the measurement in
  [diagnostics/pickup-boost-colour-2026-09-29.md](diagnostics/pickup-boost-colour-2026-09-29.md)
  §2.2.

- **The pickup replays are delay-tuned, and the durable fix is the pickup
  colour task** (recorded **2026-09-28**, MEASURED, deferred by the owner at
  4.6 step 2's closure; plan [plans/director-4.6.md](plans/director-4.6.md) §11
  item 13). The entry above is one half of this. Both pickup scenarios pass
  only at specific fire delays — **8** for the traversal (1 of 15 swept), **5
  or 48** for the overlap (2 of 15) — and the `memory-integrity-160s` `hunt`
  pair joins them at step 2's closure. The cause is shared: the capsule is the
  GTIA **fifth player** on the same `$3B00` missile plane and the same COLPF3
  as the fighter's own shots, so a shot fired up the capsule's column reads as
  the capsule in both the raster and the trace, and only a delay that keeps
  them apart passes. The durable repair is the **pickup-colour** task
  (`docs/plans/pickup-colour.md`, **Option 2a — the capsule on P3**; that plan
  document does not exist in the repo yet). Moving the capsule onto its own
  player lets the pickup observer be re-pointed from the missile plane to
  **PLAYER3**, after which the scenarios no longer need tuned delays. The
  observer correction taken at step 2's closure (the capsule's own published
  window instead of the whole page) removes the trace-side half of the
  confusion; the raster-side half needs the separate plane. Measurements:
  [diagnostics/pickup-booster-clauses-2026-09-28.md](diagnostics/pickup-booster-clauses-2026-09-28.md).
  **HALF CLOSED, 2026-09-29, by the pickup-colour task** (plan
  [plans/pickup-colour.md](plans/pickup-colour.md) §7 items 10-11; that plan
  document exists now). With the capsule on `PLAYER3` in its own `COLPM3`,
  `weapon-pickup-overlap` and `weapon-pickup-contact` pass at **all four** swept
  delays (4, 5, 6, 8) — the 46 contaminating pixels were a player shot counted as
  capsule pixels, and nothing else in fighter space writes `COLPM3`, so the
  contamination is not reduced but impossible. The two that remain are
  **Director-cadence** properties, measured rather than assumed and both accepted
  by the owner as such: the traversal needs its 108 ACTIVE frames inside a
  debris-clear window (the entry above), and the `hunt` booster-cycle clause needs
  10 collections inside a fixed 4,000-frame window — **8 at delay 4, 10 / 12 / 10
  at 5 / 6 / 8**, with XEX/ATR parity at every delay. The same task also had to
  re-point the **smooth-sequence** gate, which compared a raster window
  byte-for-byte and so depended on the capsule and the shots sharing a register;
  measurements in §6 of
  [diagnostics/pickup-boost-colour-2026-09-29.md](diagnostics/pickup-boost-colour-2026-09-29.md).

- **Starfield parallax** — ~3,000 cycles for a second scrolling layer; revisit
  after Option D.
- **Static Andromeda** in the `SPACE` sector background, occluded during
  capital traversal.
- **XEX/ATR engine screenshot parity, frames 0-4** — known, low priority, **not
  in scope**. MEASURED across all 12 XEX/ATR pairings: exactly frames **0-4**
  differ and frames 5-149 are byte-identical, in every pairing; the only
  non-clock traced-state difference is `capital_visible_allied_cells` **6 (XEX)
  vs 8 (ATR)** on frame 0, identically in all 12. A five-frame medium-dependent
  entry transient; pre-existing, and neither the engine nor the boot path was
  touched by the sessions that found it. It is one of the 40 recorded gate
  failures (12 entries, class `c-real-failure`) in
  `docs/recorded-gate-failures.json`, so it cannot disappear unnoticed. Whether
  it is acceptable is an owner judgement. Evidence:
  [diagnostics/runtime-wall-trace-report-regeneration-blocked.md](diagnostics/runtime-wall-trace-report-regeneration-blocked.md)
  §14.7.

- **Double erase on booster release** — known, low priority, **not in scope**.
  The missile plane IS cleared on every release frame
  (`pickup_missile_rows === 0`), but `pickup_erase_calls` is **2** where the
  clause asserts 1, on exactly the 4 release frames of the replay; ACTIVE frames
  (233 of them) do exactly one erase and one draw. Whether the second erase in
  the collection frame is real waste or an intended belt-and-braces teardown is
  an owner judgement; `release_frame_detail` in the evidence carries the
  per-frame numbers. Recorded gate failure, class `c-real-failure`. Evidence:
  §14.8 of the same document.

- **Splash initial-block reclaim, and then the cassette-sound variation**
  (recorded 2026-09-23). **Two items that must be done in this order**, because
  the second only fits once the first has freed bytes.
  1. **Pack the splash blob and `A2_KERNEL`.** Both travel **unpacked** today:
     the splash blob (`bootSplashRuntime`) 512 B raw → **473 B** packed, and
     `A2_KERNEL` (237 B used in a 256 B `fill = yes` region) 256 B raw →
     **218 B** packed — about **77 B** recovered in the initial block. MEASURED
     with the tree's own `LZ-10/5` packer;
     [diagnostics/menu-stars-alternative-a-boot-sectors.md](diagnostics/menu-stars-alternative-a-boot-sectors.md)
     §6.1. Both need a **decoder at a point in boot where none runs today**, and
     that decoder — where it lives, what it costs, and that it runs before the
     blobs are used — **is the real content of the task**, not the packing.
  2. ~~**Vary the cassette loading sound on the splash.**~~ — **CLOSED
     2026-09-23**, and it did **not** need step 1. See "Splash cassette sound —
     the second record is an octave down" below and
     [plan-boot-splash-cassette.md](plan-boot-splash-cassette.md) §2.3.1.
  **Why item 2 did not have to wait, corrected 2026-09-23.** This entry
  deferred the sound on the reasoning that "any real byte added to splash code
  costs a boot sector". That is true of bytes added to the **initial block**,
  but **not** of bytes added to the **blob**: `src/boot-splash.s` pads itself to
  a fixed `SPLASH_BLOB_BYTES` (`$0200`) window, so the transported blob is 512 B
  whatever the code inside it weighs, and MEASURED at `6e05644` that window
  still had **13 B of pad** (code 499 B). The octave cost **11 B** of it.
  The initial-block figure quoted above was also stale: MEASURED at `6e05644`,
  `initialBootContentBytes` is **13,652**, so the headroom is **32 B**, not 2 B.
  **Item 1 stands and is untouched** — but see the cheaper reclaim named in the
  silhouette entry below, which does not need a new decoder at all.

- **Splash silhouette replacement** (owner, 2026-09-23). The splash ship is to
  be redrawn so the game carries **its own** silhouette, built from the capital
  hulls' visual language — **mass, chamfers, grooves**. **Owner's reason,
  recorded as his:** the current ship reads as the hull of a well-known
  television fleet rather than as this game's own. (That fleet's name is in the
  retired-vocabulary list `tests/branding.test.mjs` enforces over tracked
  content, so it is described here rather than written.) **The silhouette will
  be chosen from owner-approved previews before any session replaces it** — no
  session picks the shape.
  **What it costs, MEASURED 2026-09-23 — and a correction to the brief that
  asked for this entry.** The brief described the splash picture as "a 512 B
  RAW bitmap at `$0500-$06FF`", from which it followed that a simpler drawing at
  the same size would save nothing. **The repository says otherwise, and the
  difference changes the task:**
  * `$0500-$06FF` / 512 B RAW is `bootSplashRuntime` — the **cassette sound,
    fade and skip CODE blob**, not the picture (`src/boot-splash.s`).
  * The **picture** is `assets/graphics/loader-bitmap.json` → 320x192 mixed
    ANTIC F/E, **7,680 B raw, already LZ-10/5 packed to 1,967 B**
    (`loaderScreen.packedBitmapBytes`), living at `loader_bitmap_lzss`
    **`$3833-$3FE2`, inside MAIN — that is, inside the initial block**.
  * A decoder **already runs at this boot point**: `unpack_loader_bitmap`
    (`src/main.s:3203`) calls the same bounded `broadside_unpack_command` the
    resident broadside block uses, immediately before `show_loader`.
  **So a simpler drawing DOES pay, today, with no new decoder** — a flatter,
  grooved silhouette compresses better under the packer already in the path, and
  every byte it saves is an **initial-block** byte. Fewer image lines saves as
  well, and the two compound rather than being independent. This also makes the
  silhouette work a **cheaper reclaim route than backlog item 1 above** (packing
  the blob and `A2_KERNEL` for ~77 B, which does need a decoder where none runs).
  **Unmeasured until a shape exists:** how much a given drawing actually packs
  to. Cost is a property of the art, so it is measured per preview, not
  estimated here.

- **PAL resync after a miss** — one overrun costs ~1,393 shifted-phase rows
  until the next gameplay generation.
- **Debris blink on the player death frame** — pre-existing, documented under
  the open defects above.
- **Debris survives player contact** in the dying/respawn window and inside
  `BROAD_DAMAGE_COOLDOWN` — pre-existing, explicitly left as is by the owner;
  described under the open defects above ("debris contact-kill
  inconsistency").

---

## Segment neighbour guards — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

- **Defect.** `ENTITY_CODE_RESERVED_BYTES = $F00` gives a `$9FFF` ceiling, but
  the first real neighbour is the `DIRECTOR_C_PRE` record at `$9D5E`. The two
  ca65 asserts (`src/main.s:1311`, `:11406`) therefore guarded **675 B of
  phantom headroom** and could not fire before 675 B of somebody else's memory
  had been overwritten. Same class: `DIRECTOR_C_LOW` (3 B phantom, real ceiling
  `$8C7D`), `DIRECTOR_ABI` (1 B phantom, `$8776`) and `HYBRID_C_EXT` (its tail is
  shared between two link units, so no linker symbol can see the composite).
  This had already caused a silent overrun: a 3-byte inline insert assembled
  cleanly, ran ENTITY_CODE past `$9D5D` and crashed at runtime on
  `2-contact-debris-fire0` frame 61.
- **Guards (0 bytes).** `lderror` asserts on the linker's own
  `__*_RAM_LAST__` (the address *after* the last byte used in the memory area)
  against the neighbour's first byte: `__ENTITY_CODE_RAM_LAST__ <= $9D5E` and
  `__PICKUP_CODE_RAM_LAST__ <= $8B67` in `src/main.s`;
  `__DIRECTOR_ABI_RAM_LAST__ <= $8776` and
  `__DIRECTOR_C_LOW_RAM_LAST__ <= $8C7D` in `src/hybrid/c-asm-abi.s`. The last
  two are **not** in `build/void-strike-65.lbl` — they exist only in
  `build/encounter-director.lbl`, a separate ld65 link — so they had to go into
  that link's only hand-written ca65 source, next to the existing
  `HYBRID_C_ARENA` asserts. No substitute symbol was invented.
  `ENTITY_CODE_RESERVED_BYTES` is unchanged and the old asserts are not
  contradictory: `$9D5E` is simply stricter than `$9FFF`.
- **Proof (the point of the task).** A temporary `.res 4` in ENTITY_CODE makes
  the build fail at link, with no XEX produced:
  `main.s:1321: Error: Assertion failed: ENTITY_CODE reaches the DIRECTOR_C_PRE record at $9D5E`.
  The same filler at the head of `DIRECTOR_ABI` gives
  `encounter-director-abi.s:292: Error: Assertion failed: DIRECTOR_ABI reaches the PICKUP_CODE window at $8776`.
  In both cases the pre-existing `ENTITY_CODE_RESERVED_BYTES` asserts stayed
  silent. Filler removed afterwards.
- **Manifest refuses.** `residentCapacity.tails` now throws
  `segment free tail is negative: <name> <n> B` instead of shipping the
  overrun, and derives the ENTITY_CODE ceiling from `directorPreRunAddress`.
  The A2 tail off-by-one is fixed (`0x00ff` → `0x0100`): reported 18 → **19 B**.
- **Size-neutral.** XEX and ATR byte-identical to a build of the same HEAD
  without the change (`04821731…` / `6aaff6fd…`); both `.lbl` files
  byte-identical; `free_broadside_slot` `$76A7` still asserted.
- **Free tails after (measured).** BROADSIDE **3 B** (6,653 of 6,656 B),
  `HYBRID_C_ARENA` 218 of 832 B, `DIRECTOR_ABI` **0 B**, `HYBRID_C_SECTOR` 8 B,
  pickup stream fill 7 B, `DIRECTOR_C_LOW` 3 B, `HYBRID_C_EXT` 19 B, A2 kernel
  19 B, `ENTITY_CODE` **1 B** (`$9D5D`). Transport: 103 boot sectors + payload
  sectors 104-182 (79), last sector 182.
- **Gates.** Boot smoke PASS 4/4 (XEX menu 392; ATR menu 554 against deadline
  554). PAL timing audit: **0 distinct miss events across 28 replays**, worst
  fence margin 463 (`raider-remnant-rapid-xex-hard` row 1945), maximum wall
  30,609 (`director-complete-2-natural-sweep-fire0`). Focused set: 8 failing
  names, the identical failure-name set with the change stashed — all
  pre-existing. Debris gate and raider-remnant keep their documented
  pre-existing failures unchanged.
- **Standing rule (new).** Any commit that changes a segment's size must state
  the resulting free tail in its commit message and in the current-checkpoint
  override section of [memory-map.md](memory-map.md).

Evidence:
[diagnostics/stage-2b2t-segment-neighbour-guards.json](diagnostics/stage-2b2t-segment-neighbour-guards.json).

---

## 4.5d Enemy Identity Freeze — Bomber silhouette and hull ramp — **OWNER-ACCEPTED** (owner smoke PASS 2026-09-18)

Owner smoke PASS 2026-09-18: the catamaran silhouette and the HP-driven blue
hull ramp are **owner-accepted** as the Bomber's identity, as part of the whole
`0a90c1c` stack (see *Accepted runtime checkpoint*).

Owner decision after the 4.5d smoke: the Bomber read as a bigger Raider — the
two masks were the same family (full-width shoulders, converging V, identical
three-row spine tail) in adjacent hues at the same luminance (`$24` vs `$44`).
Fixed with **data and C only**: no renderer, raster, PMG, `PRIOR`, DLI or
collision change, no new PMG allocation, no multiplexing, no accent plane.

- **Silhouette (data).** `SCYTHE_BOMBER` in
  [../assets/graphics/enemy-roster.json](../assets/graphics/enemy-roster.json)
  is now a **catamaran**: two hulls joined by a bridge (rows 3-5) and twin
  prongs instead of a single spine.
  `$C3 $E7 $E7 $DB $FF $FF $DB $E7 $E7 $E7 $C3 $C3 $81 $00 $00 $00`.
  Height stays 16 rows (anything taller is blocked by the BROADSIDE 3 B and
  ENTITY_CODE 1 B free tails and by the fence margin).
  `build/enemy-roster.inc` regenerated by `scripts/enemy-roster.mjs`; the
  generated include is never hand-edited.
- **Compiler gates (measured).** `connectedComponents` **1** (≤ 2; the flood
  fill runs over the whole mask, not per row, so the bridge joins the two
  masses); Hamming distance to the Raider **44** (≥ 20) and to the Talon **76**
  (≥ 35); `occupiedArea` **72** > 1.5 × Talon 44 = 66; `visibleBits` `[0,7]`
  matching the occupied columns; last row cleared (the compiler's
  "one explicit cleared tail row" minimum — the shape leaves rows 13-15 clear);
  `upperWidth` 8 ≥ `noseWidth` 2.
- **Projectile origin.** `enemy_projectile_spawn_y_offsets` `$0E` → **`$0D`**
  (the mask ends at row 12), so the torpedo now leaves between the prongs.
- **Frame height unchanged.** `enemy_frame_heights` stays `$0E,$10,$10`, so the
  fighter-projectile hit box ([../src/main.s](../src/main.s):3919), the
  departing-row erase and the explosion anchor ([../src/main.s](../src/main.s):11383)
  — all three read `enemy_frame_heights` — are untouched.
- **Hull colour and damage ramp (C).** `HULL_COLOUR_BOMBER` `$24` → **`$88`**
  (hue 8, blue) and `bomber_colour()`
  ([../src/c/lifecycle.c](../src/c/lifecycle.c)) derives the luminance from the
  remaining HP: `BOMBER_HULL_HUE | (HP << 1)`. This also supplies the
  non-lethal Heavy hit feedback listed as a known gap. HP is existing state
  (`ENEMY_HP_n`), so **no new per-slot state and no ASM change**.

  | HP | base | + charge (+4) | + flash (+6) |
  | ---: | ---: | ---: | ---: |
  | 4 | `$88` | `$8C` | `$8E` |
  | 3 | `$86` | `$8A` | `$8C` |
  | 2 | `$84` | `$88` | `$8A` |
  | 1 | `$82` | `$86` | `$88` |

  `BOMBER_FLASH_LUMA` and `BOMBER_CHARGE_LUMA` are still added without
  clamping; the worst case is HP 4 + flash = `$8E`, inside hue 8. A compile-time
  assertion (`bomber_hull_ramp_must_stay_inside_its_hue`) now proves it.

  > **Superseded 2026-09-23.** Hue 8 is gone: `$88` is the same byte as the
  > allied steel. The hue is now C (green), `HULL_COLOUR_BOMBER` `$C8`. See
  > "Bomber hull colour — green" in the checkpoint above. The ramp shape, the
  > charge/flash steps and the assertion are unchanged; only the hue moved.
  The recycle path still restores `HULL_COLOUR_RAIDER` `$44` for the capital
  broadside missiles M1/M2.
- **Placement (measured).** The only segment that changed size is
  `HYBRID_C_ARENA`: 614 → **617 B** of 832, **free tail 218 → 215 B**
  (`$7E39` last used byte). `.lbl` diff is exactly those three bytes
  (`__HYBRID_C_ARENA_SIZE__` `$1F8` → `$1FB`, rodata `$7E0F` → `$7E12`,
  `__HYBRID_C_ARENA_RAM_LAST__` `$7E36` → `$7E39`); no other label in
  `void-strike-65.lbl`, `encounter-director.lbl` or `integration-glue.lbl`
  moved. **BROADSIDE 6,653 of 6,656 B (3 B free) and ENTITY_CODE 1 B free are
  unchanged**, as required. Transport 182 sectors unchanged.
- **PAL (measured) — NOT timing-neutral, reported as asked.** 0 distinct miss
  events across **64 replays**. Worst fence margin **450**
  (`raider-remnant-rapid-xex-hard`, pre-wait 24,815) against 463 / 24,802 on an
  A/B build of the same HEAD: **−13 cycles**. `update_enemy` 2,493 → 2,501
  (+8 measured), heaviest main-loop frame 15,634 → 15,638 DMA-off. The extra
  work is the HP derivation (`lda`/`asl`/`ora #$80` instead of one `lda` of
  `heavy_hull_colour`), which runs once per ticked Heavy member; it is charged
  even in Raider replays because `HYBRID_C_ARENA` rodata shifted three bytes.
  Every other audited session is within a cycle or two of the A/B baseline.
- **Boot smoke.** PASS 4/4: XEX menu 392; ATR menu 554 against deadline 554
  (zero slack, as before).
- **Debris gate A/B.** Verdicts and counts identical to an A/B build of the
  same HEAD: same lives per phase in all three sessions (23/5, 16/17, 8/16) and
  the same single `debris-gate-0-neutral-fire0` blank frame in 1,558
  post-capital frames (the documented pre-existing death-frame blink). Only the
  `covered`/`occluded` tallies move, as the new, wider silhouette hides
  different cells.
- **Raider-remnant A/B.** Explosion and cleanup counters byte-identical
  (26 main explosions, 42 emitter-owned continuations, 0 stale restores, 0
  orphans); it still fails only on the pre-existing explosion count.
- **Pre-existing native failures, A/B-verified unchanged:** the default
  wall-trace abort at `weapon-pickup-contact-2-hunt-fire4` (after 21 sessions),
  the same abort on `weapon-pickup-overlap-2-hunt-fire4`, the
  `capital-muzzle-ring-2-sweep-fire4` stale muzzle/flash abort, the
  `raider-sector-xex-hard` "did not return to post-sector OPEN" abort (A/B
  confirmed at HEAD; not previously recorded here) and the emulator status-2
  exits of `capital-contact-{allied,hostile}-medium` and
  `lower-playfield-hostile-contact-xex-hard`.
- **Tests.** New `tests/enemy-roster.test.mjs` case pinning the catamaran mask,
  its component count, area, spawn offset `$0D` and the unchanged frame
  heights; `tests/heavy-bomber.test.mjs` reworked onto `HULL_AT`/`CHARGE_AT`/
  `FLASH_AT` helpers with a new assertion over the whole HP ramp including
  every charge and flash combination. Focused set: the same two pre-existing
  failure names with the change stashed (`PMG ownership…`, `compile-time review
  harness…`, both artefacts of the candidate build variant).

---

## Owner decision B — the BASIC window is open to the build — `OWNER-SMOKE CANDIDATE` (2026-09-20)

**Plumbing only. Nothing moved into the window.** Placement of content is a
per-record decision and belongs with roadmap 4.6.

- **Region and guard.** `cfg/encounter-director.cfg` declares
  `BASIC_WINDOW_RAM` `$A000-$BC19` (7,194 B, `type = ro, file = %O`) and
  `BASIC_WINDOW_GUARD` `$BC1A-$BC1F` (6 B, `file = ""`, no segment), in the
  same shape as the `$9FFA` Director guard. The `BASIC_WINDOW` segment is the
  last MEMORY area in the config, so its bytes close the combined image.
  7,200 B measured usable minus the 6-byte guard = 7,194 B addressable.
- **The assert fires.** `src/hybrid/c-asm-abi.s` carries
  `.assert __BASIC_WINDOW_RAM_LAST__ <= __BASIC_WINDOW_GUARD_START__, lderror,
  "BASIC_WINDOW reaches the window guard at $BC1A"`. A temporary `.res 7179,
  $00` in the segment — one byte past `$BC19` — fails the build at link with
  `encounter-director-abi.s:358: Error: Assertion failed: BASIC_WINDOW reaches
  the window guard at $BC1A`, with no XEX or ATR produced. Filler removed.
- **Loader bound lifted, on both sides of the ABI.**
  `scripts/chunk-loader.mjs` accepts destinations up to `$BC1F` and refuses
  `$BC20` upwards as `chunk destination enters the OS screen above $BC1F`; the
  stage-2 validator in `src/main.s` enforces the same bound in 6502 (record end
  `<= $BC20`, destination page `< $BD`), 18 B. `MAX_CHUNKS` / `CHUNK_MAX_COUNT`
  8 → 9: **MEASURED** `BOOT_STAGE2` `$4EF` → `$4FF` = +16 B exactly, inside its
  `$800` reservation (767 B still free), boot payload unchanged at 104 sectors.
- **The XEX needed one more thing.** The ATR is safe by construction —
  `boot_stage2_atr_entry` unmaps BASIC before the first SIO read. The XEX is
  not: its blocks are placed by the binary loader and `RUNAD` only runs after
  the whole file is loaded, so a block at `$A000` started with BASIC enabled
  would be written into ROM and lost. `scripts/build.mjs` now emits a 2-byte
  `INITAD` (`$02E2`) record after the first block **whenever a block lands at
  or above `$A000`**, pointing at `disable_basic_rom` (`$21AD`, already inside
  that first block). It emits nothing while the window is empty.
- **MEASURED proof that the window is real.** An inert 16-byte record
  (`"VS65WINDOW" $A0 $00 $BC $1F $DE $AD`) was landed at `$A000` as the ninth
  DFMC record and read back **byte-exact at frames 3050 and 3300 on all eight
  cold boot sessions** — XEX and ATR, cold RAM fills `$A5` and `$5A`, BASIC
  enabled and disabled — with `PORTB` bit 1 set in every snapshot. The two
  BASIC-enabled XEX sessions prove both that the ROM is unmapped and that the
  `INITAD` record is honoured.
- **The probe was then removed, and this is the one thing the owner should
  weigh.** Its own DFMC record costs one ATR transport sector (183 → 184). The
  ATR menu deadline is fine — 554 → 556 against a +50 band — but the
  `-nobasic` ATR loader milestone moves 297 → 299 and the loader raster is no
  longer complete at the boot smoke's **fixed frame-300** observation. That
  checkpoint has only **3 frames of margin** and was never re-based when owner
  decision 22 re-based the menu deadline; it is the same "zero margin by
  construction" class as the reservation-vs-neighbour guards of `254ca16`.
  **The first real window record will trip it.** Options are to re-base the
  loader observation frame, to give it a recorded baseline with a band like the
  menu deadline, or to accept the loader screen appearing ~2 frames later per
  added sector. This task did not decide that.
- **What stays.** The boot smoke keeps a standing `PORTB` bit 1 assertion at
  frames 3050 and 3300 on all eight sessions, records the first 16 bytes of the
  window in every snapshot, and reads them back automatically as soon as
  `BASIC_WINDOW` carries content again.
- **Accounting.** `manifest.residentCapacity.basicWindow`: address `$A000`,
  guard `$BC1A`, end `$BC20`, capacity 7,194 B, used 0, free 7,194, transport
  `null`. `manifest.xexInitAd` is `null` while the window is empty.
  `transportCapacity.maximumChunkCount` 8 → 9 and, with it,
  `architecturalAdditionalCapacityBytes` **0 → 6,400 B**: the ninth record slot
  is real additional transport capacity (one record, up to 50 sectors) where
  the build had none.
  `runtime-cycles` replaces the old `basicRomConditionalRange` entry with
  `basicWindowRange` (unconditional, `inRuntimeRanges: false`) and
  `osScreenRange` `$BC20-$BFFF`; its limitation text no longer claims the
  window is excluded because it is conditional.
- **The one narrow margin this cost.** The 18 B of stage-2 validation code sit
  inside the boot payload, so every packed source after `BOOT_STAGE2` moves up
  18 B: `starfieldRuntime.packedSourceToPickupMarginBytes` **36 → 18 B**
  (packed STARFIELD now ends `$47EF`, pickup cold staging starts `$4801`). It
  is hard-gated — `scripts/build.mjs` throws on overlap — but 18 B is thin, and
  anything that grows the fixed prefix or the packed resident/starfield images
  eats it next.
- **Size-neutral below `$A000`.** Transport 183 sectors, XEX 23,862 B, boot 104
  sectors — the same shape as HEAD. Every runtime address that moved is inside
  `BOOT_STAGE2` `$21C1-$26C2`, the transient overlay `unpack_resident_runtime`
  overwrites before gameplay; no gameplay, renderer, raster, PMG or collision
  address changed.
- **Free tails.** `BASIC_WINDOW` 7,194 of 7,194 B free; `BOOT_STAGE2` 767 B
  free (785 before). Every other tail unchanged: BROADSIDE 3 B,
  `HYBRID_C_ARENA` 440 B, `DIRECTOR_ABI` 0 B, `HYBRID_C_SECTOR` 8 B, pickup
  stream fill 7 B, `DIRECTOR_C_LOW` 3 B, `HYBRID_C_EXT` 28 B, A2 kernel 19 B,
  `ENTITY_CODE` 22 B.

- **Gates.** `build:candidate` PASS. Boot smoke **8/8 PASS**, menu frames
  identical to HEAD: XEX 392/392 (`-nobasic`) and 383/383 (`-basic`); ATR
  554/554 (`-nobasic`) and 538/538 (`-basic`), all delta 0 against the
  committed baseline. PAL timing audit: **0 distinct miss events across 72
  replays**, 0 rows over target, 0 over the hard gate; worst fence margin
  **1,464** (`raider-remnant-rapid-xex-hard` row 1945), maximum wall 30,609
  (`director-complete-2-natural-sweep-fire0`). Replay set: the default
  wall-trace set plus `--raider-formation-only`, `--raider-sector-only`,
  `--debris-gate-only` and `--raider-remnant-only`. Focused tests: 92 pass /
  17 fail, the 17 being exactly HEAD's failure set (A/B-verified with the
  change stashed; HEAD is 91/17, the extra pass is the new window test).
  Pre-existing native failures unchanged: the `capital-contact-*` and
  `lower-playfield-hostile-contact-xex-hard` contact-raster clauses and the
  `raider-sector-xex-hard` post-sector OPEN abort.
- **One test this change had to move.** The ENTITY_CODE reservation tests read
  `src/main.s` textually from the first `.segment "ENTITY_CODE"` to its end and
  refuse the literals `$A000`/`$BFFF`. The new stage-2 comments were reworded
  rather than the tests relaxed: ENTITY_CODE still must not address the window,
  and decision B does not change that.

XEX SHA-256 `4ff49d887e7375076214d3461f598bc6d59218789c8e3e3ac7b3ee17f2944415`;
ATR `62fd0a72a7c435f036465b4712f846f0d1d95eaa8124f7e7440f466f1fd21bba`.

Evidence:
[diagnostics/owner-decision-b-basic-window.json](diagnostics/owner-decision-b-basic-window.json).
Memory map: [memory-map.md](memory-map.md), "Owner decision B plumbing".
