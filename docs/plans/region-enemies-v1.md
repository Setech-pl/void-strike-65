# VS65-165 — regional enemy proposals

Owner selection draft, 2026-12-03. Eight separate Light-class candidates. All use two ANTIC 4 characters across one logical row (8 HPOS × 8 scanlines), plus the existing shifted quad where needed. Each takes one existing Light slot and one of three distinct appearance pairs. P1/P2 stay with Heavies. The PNGs contain one colour-clock pixel per column and four indexed colours: background `$00`, white `$0E`, steel `$88/$8A` and hostile red `$46`. Widen them 2× horizontally for a square-pixel preview of the Atari silhouette. The steel values preview the proposed placements on the VS65-158 campaign palette: L2/L5/L8/L11 use `$88`, and L9/L12 use `$8A`. The regional armour colours in the headings belong to Heavy PMG art. Light silhouettes carry the regional identity using the shared playfield palette.

The regional names follow the art and design themes. The campaign rotates boss types within each band. Breaker recurs on L1/L5/L9, Citadel on L2/L6/L10, Spine on L3/L7/L11 and Bastion on L4/L8/L12. The proposals foreshadow the namesake boss mechanics during ordinary space waves. Menu, boss, capital and asteroid sectors stay outside the proposal's admission scope.

## R1 · L1–3 · Blockade Breaker

Rust-and-steel V shapes and split noses, alongside the existing plated/forked violet Raider. Teach one threatened lane at a time.

### Lockbolt — lane ambush

<img src="region-enemies-v1/breaker-lockbolt.png" width="96" height="48" alt="Lockbolt, split steel wings and a bright forward barrel">

> **Built in VS65-167 (owner decision 2026-12-03 14:39), OWNER-SMOKE
> CANDIDATE.** As built: [overlays v2 §13](overlays-v2.md#13-p3-as-built-vs65-167--lockbolt-region-1s-first-region-enemy).
> Where the build departs from the sketch below, MEASURED: one bound wave on
> each of L1, L2 and L3 (not L2 first), two members a wave from alternating
> flanks onto authored lanes; the warning is a thin white needle in the
> bolt's column on the ship (blink, then steady) rather than a lane cue;
> the exit climbs back toward its flank. The run uses 862 B (16 look, 58 ASM,
> 623 C, 157 P2 hook code, 8 header) - the C is about 3x the code estimate
> below; the tick is 410-573 cycles with dispatch, inside the steady/event
> envelope. Peak with a Lockbolt live on the natural routes 29,617.

Crosses into an authored lane, brakes visibly, fires one straight LASER bolt down that lane and exits on a shallow diagonal, alternating lanes between appearances like Breaker's cannons. Leave the selected column during the hold and return fire once the bolt passes, or use Spread Shot to catch it during the crossing. Its aim is committed to a lane before firing, which creates a different dodge from Interceptor pursuit or a Raider pair's continuing bursts.

- **Run, ESTIMATE 124–176 B code + 32–40 B data.** Three-phase C handler and bounded retirement. Data includes the 12 B archetype, 16 B glyph, 4–12 B for phase thresholds and wave bindings.
- **Resident, ESTIMATE +0 B beyond P2 core.** Existing Light collision, LASER and kill scoring with the per-slot score adapter. One split-wing look, one pair/quad, zero PMG.
- **Level.** Replace one ordinary free-Light wave in an L2 space sector, with staggered admissions and alternating approach lanes. Author a second use on L3 only after the first smoke. **Max one live Lockbolt.**

### Scuttle — retreating bomber tender

<img src="region-enemies-v1/breaker-scuttle.png" width="96" height="48" alt="Scuttle, a small catamaran with white engine ports">

Dips in from the side and fires a single PULSE as it starts backing diagonally toward the same edge. The retreat leaves a short chance to shoot through the wake before it escapes. Lead the retreat with the standard gun or use Spread to cover the exit lane. The small catamaran and bright engine ports borrow the Breaker fleet's service-ship silhouette. Each pass has a deliberate firing withdrawal, whereas the existing Heavy Bomber sweeps, charges and salvos before its silent capital evacuation.

- **Run, ESTIMATE 150–212 B code + 34–42 B data.** Entry/withdrawal C handler and one PULSE request. Data includes archetype, one glyph and 6–14 B for timing and wave bindings.
- **Resident, ESTIMATE +0 B beyond P2 core.** Existing hit, PULSE spawn and Light score. One catamaran look, one pair/quad, zero PMG.
- **Level.** Replace a free Light wave on L2 adjacent to an ordinary Bomber group, with normal clear/arm ordering. Vary departure side and approach length between levels. **Max one live Scuttle.**

## R2 · L4–6 · Void Citadel

Square steel towers, pale cores and a dark-violet Heavy keep. Translate the boss's spire/column and gated lens into small timing challenges.

### Spire — timed lane denial

<img src="region-enemies-v1/citadel-spire.png" width="96" height="48" alt="Spire, a narrow white-tipped tower on a wide steel base">

Slides down a short diagonal to a fixed outer lane and holds while two separated PULSE shots make that lane unsafe for a short interval. The pause and white mast cue the attack. Approach through the centre and line up a basic shot during the hold, or use Rapid Fire to shorten exposure to the follow-up shot. The lane stays committed through the sequence, teaching how to leave the Citadel's threatened column without introducing the boss's gravity pull or another tracking Interceptor.

- **Run, ESTIMATE 168–232 B code + 34–42 B data.** Hold/release handler, one existing projectile request per firing tick, fixed finish even if the pool is full. Data includes archetype, glyph and 6–14 B for spacing, lane and bindings.
- **Resident, ESTIMATE +0 B beyond P2 core.** Existing hit, PULSE and Light scoring. One tower look, one pair/quad, zero PMG.
- **Level.** Replace a free-Light group in L5 or L6. Set a left or right outer-lane path and use a contrasting sweep in the next wave. **Max one live Spire.**

### Shutter — overshield sentry

<img src="region-enemies-v1/citadel-shutter.png" width="96" height="48" alt="Shutter, a square steel casing around a bright horizontal lens">

Steps sideways behind a short timed shield, brakes to expose the lens, fires once, then leaves through the far edge. The lateral step cues protection and stopping cues the open window. Wait for the stop and use Rapid Fire to land hits quickly, while Spread deserves its normal open-window damage. This stages a short vulnerability window like Citadel's protected lens and gives the player a timing decision absent from a stock fixed-HP Light.

- **Run, ESTIMATE 188–272 B code + 35–44 B data.** C state machine with a closed-hit disposition, a one-shot request and finite retreat. Data includes archetype, glyph and 7–16 B for phase and wave bindings. Closed phase consumes a shot using existing impact feedback. HP only changes during the open phase, under the normal damage rules.
- **Resident, ESTIMATE +0 B beyond P2 core and shared hit extension.** One shield-box look, one pair/quad, zero PMG. A reusable closed-hit branch needs correct PairShot consumption and hit/accuracy accounting.
- **Level.** Replace one late-region Light wave, give it one legible hold and a clear side lane. **Max one live Shutter.**

## R3 · L7–9 · Siege Spine

Scarlet ridged Heavy hulls, thorned silhouettes and bright ribs. Use the boss's force-field and generator motif in small, visibly bounded encounters.

### Barb Mine — single anchored hazard

<img src="region-enemies-v1/spine-barb-mine.png" width="96" height="48" alt="Barb Mine, a symmetrical red thorn around a white generator core">

Drifts in, settles into a chosen lane and threatens it by contact while the core arms for one straight, ordinary PULSE. The mine times out if the player leaves it alone. Take the neighbouring lane or clear the stationary core with the basic gun before it fires. Spread can reach it from farther off-axis. The persistent local obstacle recalls a Spine field anchor, adding positional pressure through one temporary Light and one normal shot.

- **Run, ESTIMATE 151–218 B code + 35–44 B data.** Drift/anchor/expiry C handler and single-shot latch in common slot state. Data includes archetype, glyph and 7–16 B for target lane, hold, timer and wave bindings.
- **Resident, ESTIMATE +0 B beyond P2 core.** Ordinary Light contact, hit, score and PULSE. One thorn core look, one pair/quad, zero PMG. Prefer aligned rows while anchored so the mine can use the normal pair without a second published row.
- **Level.** Replace one free-Light group in L8, varying the anchored lane between admissions with a clear escape lane. **Max one live mine.** A separate multi-mine sector and independent field/hazard pools stay deferred.

### Sever — plated hook

<img src="region-enemies-v1/spine-sever.png" width="96" height="48" alt="Sever, a hooked scarlet body with a pale ribbed centre">

Crosses on a shallow hook, fires one LASER bolt on the turn and exposes a ribbed core after the first damaging hit. The plate caps Spread at one damage on the first hit. Rapid Fire lands a follow-up quickly and the basic gun can strip the plate with an ordinary hit, after which all weapons use normal rules. The player can strip and finish the same small target, borrowing the Spine's breakable protection without the armoured Raider's Heavy hit-dodge and ongoing burst.

- **Run, ESTIMATE 178–248 B code + 36–46 B data.** Hook/attack C handler and first-hit cap, using max-HP versus current-HP state and an existing surviving-hit flash as the plate-break cue. Data includes archetype, glyph and 8–18 B for timing, policy and wave bindings.
- **Resident, ESTIMATE +0 B beyond P2 core and shared hit extension.** Reuse the one-unit Light hit and feedback. The extension caps only tagged Spread impacts against the plate. One hooked look, one pair/quad, zero PMG. No damage-stage glyph reload.
- **Level.** Replace a late L9 free-Light group. Stagger turn timing and alternate the entry side. **Max one live Sever.**

## R4 · L10–12 · Bastion

Bright-red crenellated Heavy hulls, wide shoulders and exposed white apertures. Foreshadow the Bastion's moving rails and the opening of its gate.

### Rail Jack — stepped broadside

<img src="region-enemies-v1/bastion-rail-jack.png" width="96" height="48" alt="Rail Jack, a wide red chassis with two steel guide rails">

Glides in from a flank and fires one PULSE from its first stop, steps inward by a fixed interval and fires its second PULSE from the next stop before leaving. Pass through the gap after the first shot and intercept the fixed second firing station with the basic gun or Spread. Unlike a tracking Raider or an aiming Interceptor, it creates danger at two known positions in sequence, echoing the Bastion's sliding rail.

- **Run, ESTIMATE 165–232 B code + 35–44 B data.** Bounded two-stop handler and shared PULSE requests. Data includes archetype, glyph and 7–16 B for the stops, timings and bindings.
- **Resident, ESTIMATE +0 B beyond P2 core.** Existing collision and scoring. One low shouldered rail look, one pair/quad, zero PMG.
- **Level.** Replace a late free-Light flank wave on L11 or L12. Vary the side and distance between stations by wave. **Max one live Rail Jack.**

### Gatekeeper — closing firing window

<img src="region-enemies-v1/bastion-gatekeeper.png" width="96" height="48" alt="Gatekeeper, a broad crenellated gate with a white aperture">

Arrives as a wide mantlet, holds with a closed shield, then steps down to open the aperture and fire one LASER bolt. A short backward step closes the shield and leads into the exit. Shoot during the opening or let it leave. Rapid Fire rewards committing to that brief opening and the basic gun has time to hit if already lined up. It adds a short attack-or-evade decision like the Bastion's cannon bay, with a different positional cue from the Shutter's long lateral transit and brake.

- **Run, ESTIMATE 170–252 B code + 36–46 B data.** Incremental code budget assumes a local C handler in R4 and includes closed-hit policy, turn and retreat. Citadel code lives in its own run. Data includes archetype, glyph and 8–18 B for opening and wave bindings.
- **Resident, ESTIMATE +0 B beyond P2 core and shared hit extension.** Same closed-hit adapter as Shutter. One gate look, one pair/quad, zero PMG. A moving aperture can be shown by the body's step with fixed art for the first prototype.
- **Level.** Replace one L12 free-Light group away from the finale transition. **Max one live Gatekeeper.**

## PAL and byte comparison

**MEASURED reference from VS65-158, commit `7f3cde0`.** Campaign worst 32,241 cycles in L3 PILOT, against a 31,500-cycle target and 32,568 hard gate: 327 cycles of hard-gate headroom. The measured quick-route peaks were 31,549 (capital Spread NORMAL) and 31,876 (capital-960). These are reference measurements from the P1/C1 stack. This proposal branch starts at main `a3bf2c6`. The overlay sources and C1 holes are available on the C1 commit and must be present on the implementation base.

**ESTIMATE, PAL delta relative to a stock Light occupying the same slot.** Active steady and event figures are per instance, above existing publication for an equivalent pair/quad. Event takes the larger of the active tick or the candidate-specific fire/hit transition, inclusive of active dispatch. The screen cap is one per candidate. Peak arithmetic adds the upper event bound plus an allowance of 20 cycles/frame for legacy-path changes. The ranges budget about 45–75 cycles for checked dispatch/ABI, 35–120 for extra 8-bit state and branches, and up to roughly 100 more for phase/damage events. They are design ranges to check in listing and native measurement, especially when cc65 introduces stack or page-crossing costs.

| Region | Candidate | Run B | Resident B | Added steady / event cycles | Stress arithmetic / hard margin | Risk |
| --- | --- | ---: | --- | ---: | ---: | --- |
| Breaker | Lockbolt | 156–216 | P2 core | 80–140 / 125–195 | 32,456 / 112 | Low |
| Breaker | Scuttle | 184–254 | P2 core | 95–155 / 145–220 | 32,481 / 87 | Low–medium |
| Citadel | Spire | 202–274 | P2 core | 95–160 / 155–245 | 32,506 / 62 | Medium |
| Citadel | Shutter | 223–316 | P2 core + hit | 105–175 / 185–325 | 32,586 / −18 | High |
| Spine | Barb Mine | 186–262 | P2 core | 80–135 / 140–220 | 32,481 / 87 | Medium |
| Spine | Sever | 214–294 | P2 core + hit | 105–170 / 190–315 | 32,576 / −8 | High |
| Bastion | Rail Jack | 200–276 | P2 core | 100–175 / 170–265 | 32,526 / 42 | Medium–high |
| Bastion | Gatekeeper | 206–298 | P2 core + hit | 100–170 / 180–310 | 32,571 / −3 | High |

For a rough absolute tick budget, the earlier [M3 path measurement](m3-waves-heavy.md) put stock path ticks at 333–437 native cycles and [gameplay-variety §2.3](gameplay-variety.md#23-heavy-member-costs-today-and-a-bomber-damage-stamp) recorded stock firing ticks at 405–415. Applying each candidate's delta gives these **ESTIMATE** steady / event tick envelopes per instance: Lockbolt 413–577 / 530–610, Scuttle 428–592 / 550–635, Spire 428–597 / 560–660, Shutter 438–612 / 590–740, Barb Mine 413–572 / 545–635, Sever 438–607 / 595–730, Rail Jack 433–612 / 575–680 and Gatekeeper 433–607 / 585–725. The event envelope uses a stock firing tick as a cost proxy for event comparisons. Base publication, shot and breakup work is shared frame work. Native instruction cost before the publication fence and PAL wall time can diverge due to DMA and raster waits, so use the frame sums to rank risks and measure the real peaks.

The arithmetic assumes one replacement at a time, an equivalent backing footprint, a stock fire/impact at the comparison point and no additional simultaneously published projectile. An unmatched projectile spawn, pair install/quad generation, straddle on a different row, or an earlier kill/breakup can move the actual peak. The existing Light code records 1,063 cycles for breakup allocation and first render alone. Keep the existing visual-event token, separate expensive admissions from Heavy admission, stagger fire events using authored offsets and compare peak frames with equivalent occupancy alongside actual scenario peaks. A projected positive margin still requires PAL measurement. Closed-hit candidates need a simpler hit path or a quieter replacement scene with measured headroom before implementation passes the hard gate. A second special on screen needs a fresh proof and separate owner selection.

The upper per-region subtotals are **470 / 590 / 556 / 574 B** respectively if both designs eventually ship with mutually exclusive active use. Allow another **192 B per run** (ESTIMATE: 48 B existing glyphs, up to 96 B existing path records ported in the P2 experiment, and 48 B shared dispatch/directory growth). The largest region then uses up to 782/1,390 B, before measured cc65 placement and transport checks. Each design's data figure already includes its own glyph, 12-byte record and small phase/binding data.

## P2 · shared resident work

> **Built in VS65-166 (owner decision 2026-12-03 14:39: P2 core, no hit
> disposition).** The as-built API, lifetime rules and costs are
> [overlays v2 §12](overlays-v2.md#12-p2-as-built-vs65-166--the-shared-resident-core-for-region-enemies).
> Where the build departs from the sketch below, MEASURED:
>
> - **Placement.** 143 B, not 212-288: state and the undo list's replay in
>   STARFIELD's hole (63 B), the four hooks and the disarm in PICKUP_CODE's
>   two holes (80 B). CODE, STARFIELD and ENTITY_CODE bytes pack into the
>   initial block - a 199-B single block in STARFIELD made it 98 sectors - while
>   the pickup record is stored raw with room, so the boot stays 97 + 110.
> - **Stock-path cost.** 0 cycles with an empty or absent run: the hooks are
>   patched in by the run's INSTALL and restored at every disarm, not tested in
>   the stock tick. Once a run installs them, a free stock Light's tick pays
>   +13 cycles (not the sketch's 5): the discriminator is the slot's existing
>   record offset (0, the Raider's, never a Light's), one load and branch in the
>   hook rather than in the shared tick code that every level would pay for.
> - **State.** 4 resident bytes (each slot's kill score); a run keeps its phase
>   and timers in the slot's own fields (`light_burst_left` is 0 on the
>   admission frame) or in its window RAM, which every START GAME rereads.
> - **Appearance.** The kernel keeps the pair key, the deferred-token install
>   and the quad generator; for a region key (`$C0 | n`) the run copies its 16
>   bytes through the guarded veneer (`FN_LOOK`).
> - **Binding.** The sidecar is the run's own `FN_WAVE_ARM`, joined on wave
>   arm by level id and wave index; the level image is unchanged. The shipped
>   runs bind nothing.

Use the checked P1 entry at `$117D` via the existing 17 B `region_run_call`, with the L2-valid/armed guard before any use of run memory. Start with one region's art lookup, as in the overlay plan. Verify the resident hooks on stock waves before activating a P3 handler. The common path for a stock Light should add at most 5 cycles per live Light, using the existing slot's discriminator within current tick/collision code, with no separate idle scan. Qualify this with listing and measured stock paths, including page placement. Region C owns gameplay phase/timing, attack decisions and score and damage policy. ASM owns publishing, the hot hit path, effect scheduling and ABI transport.

| Resident hook | ESTIMATE linked B | Proposed fitting hole on C1 | Contract |
| --- | ---: | --- | --- |
| Admission, guarded tick veneer and dispatch site | 96–128 | CODE `c1_free_frontend_loop` (141 B) | One reserved region-Light discriminator, C call/bootstrap and guarded fallback. Return only the existing fire/retire actions. Centralise bounds and use the existing pool. |
| Appearance source, install and fallback | 64–88 | ENTITY_CODE `c1_free_draw_options_labels` (112 B) | Resolve region look on admission/install only. Keep the current pair key, copies, deferred token and quad generator. |
| Slot state, reset, score cache and call-site glue | 52–72 (40–60 code, 12 state) | CODE `c1_free_draw_top_score_rows` (107 B) | Cache approved BCD score/slot locally, bridge stock award/sound/stat path, keep zero pickup credit for these Lights. Clear phase, timer and score on slot recycling and before an overwrite. |
| Shared hit disposition extension | 68–96 | ENTITY_CODE `c1_free_menu_draws` (148 B) | Consider only if the owner chooses Shutter, Sever or Gatekeeper. On a confirmed special Light impact, use launch-source tags for Spread and C-owned state/flags for damage disposition. Preserve normal impact, score, death and accuracy accounting. Stock targets bypass it. |

**Core 212–288 B once. Core plus hit 280–384 B once.** The 12 state bytes are three 4-slot arrays or equivalent named resident storage (phase, timer, cached score), with position/HP, appearance, current fire timer and archetype/discriminator in the current slot fields. The table includes small call-site changes in each line's estimate. It is a placement sketch for the measured holes, with patch/jump fit and compressed-record capacity to verify against actual relink output. C1 supplied **CODE 540, STARFIELD 337, ENTITY_CODE 312, BROADSIDE 166, PICKUP_CODE 85, RODATA 14 B**, 1,454 B total across separate spans. Figures are RAM costs. Verify packed bytes, boot sectors and original link addresses independently.

**Level data.** The host compiler should resolve a wave's region-Light binding while retaining the current level image size. Prefer a bounded region-run sidecar keyed by level and joined to the current wave ordinal on wave arm, with a stock fallback and one candidate per authored group. All costs above include plausible small binding bytes in the region run, with **0 B growth in the level image** by replacing WaveDefs. The existing level format has 20 wave records, eight 12-byte paths and three 16-byte appearance slots. P2 must prove a sidecar marker/join which preserves those limits, keeps four published Light slots and at most three distinct pair keys, and avoids a per-frame table scan. All IDs, indices, action codes and lifetime are validated at build/load boundaries before lookup. Invalid or absent run leaves the corresponding stock wave and resident boss escorts playable.

**Wave composition.** Author one new behaviour as a short accent among familiar skins and paths. Vary side, depth, timing and quiet exits (including asymmetric sequences). Vary existing wing colours/shapes and authored durability with existing assets for the cheapest breadth. The armoured/assault Raider split stays available in existing Heavy wave data. The Scuttle explores per-attack withdrawal while Heavy Bomber continues its current capital exit. The Barb Mine tests one anchored hazard in ordinary space and gives evidence for the separately deferred minefield. The hit extension is optional. Automatic weapon advantages are limited to the explicit Sever cap proposal, with the other counters coming from timing and coverage.

## P3 recommendation

**Build Lockbolt first**, in one L2 space wave after P2 proves guarded art lookup. It introduces a player-readable commitment and runs on ordinary shots, hit logic, one Light slot and fixed art. Its upper estimated run cost is 216 B and the simple stress arithmetic leaves 112 cycles, the best margin in the set. Teach a brake-then-shot from one flank, repeat on the other with an asymmetric entry, and smoke the basic-gun answer first. Verify both misses and kills, no-fire wave clear and escape, arrival while appearance install is deferred, unavailable shot pool, L2 disarm and reload, plus the two quick PAL routes and the affected L2/L3 peaks.

## Owner choices

1. Which two or three silhouettes/behaviours are worth a first flight test, and should Lockbolt lead P3?
2. Should the boss previews appear in the prior open-space wave of each region, or recur as light accents across the whole band?
3. Is a visually cued closed window or the Sever's Spread resistance worthwhile? If yes, pick one to justify the shared hit extension and choose how a blocked shot should count toward accuracy.
4. Would you prefer a lone shootable mine that can later seed a minefield experiment, or spend that slot on another mobile fighter?
5. Keep the Bomber retreat experiment as the Light Scuttle, or consider a separate Heavy behaviour later with the existing paired PMG renderer and its own timing proof?

## Sources

- Implementation base and measurements: `git show 7f3cde0:docs/plans/overlays-v2.md` §§6.1, 9.1, 10, `git show 7f3cde0:docs/decisions/2026-11-30-overlays-v2.md`, `~/Projects/cache/vs65/VS65-157.md`, `~/Projects/cache/vs65/VS65-158.md` and its `manifest-final.json` for the C1 hole sizes.
- Current behaviour and limits: [archetype ABI](../../src/c/enemy-archetype.h), [lifecycle](../../src/c/lifecycle.c), [Director](../../src/c/director.c), [Light kernel](../../src/hybrid/light-kernel.s), [roster](../../assets/graphics/enemy-roster.json), [level compiler](../../scripts/level-compiler.mjs), and [campaign source](../../assets/levels/). RGB previews use the repository's `atariPalRegisterToRgb` mapping.
- Themes and decisions: [bosses](../bosses.md), [enemy appearances](../enemies.md), [regional recipes](m3-regional-recipes.md), [wave variety and owner smoke](m3-waves.md), [Heavy profiles and retreat](m3-waves-heavy.md), [minefield deferral](../owner-decisions-2026-09-11.md) §BU.5, and [current weapon behaviour](../how-to-play.md).

## Podsumowanie (PL)

Marcinie, w każdym regionie są dwie propozycje, każda z makietą 8 × 8 w czterech kolorach Atari. Na P3 proponuję Lockbolta, który zatrzymuje się przed strzałem w wybraną kolumnę i uczy bezpiecznego zejścia z linii ognia. Jeśli wolisz mocniej odróżnić regiony, następne w kolejce są wycofujący się Scuttle, samotna mina Spine i strzelający z dwóch stanowisk Rail Jack. Tarcze oraz odporność na Spread wymagają wspólnej obsługi trafień i osobnego pomiaru PAL przed wyborem do wdrożenia.
