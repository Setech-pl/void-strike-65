# M7 — Content and wave polish

OWNER REVIEW CANDIDATE. Planning baseline: `docs/plan-m7-content` from
`codex/m6-attract` at `03b6341`. M4-A and full M6 are included. Budget M4-B
initials as already spent when integrating its sibling `feat/m4-campaign-initials`
at `4e7f7a4`. The numbers below refer to the normal PAL campaign unless
identified as a diagnostic. This plan changes documentation only.

## 1. Scope and dependencies

Ship twelve distinct authored routes in four groups of three: Breaker,
Citadel, Spine, Bastion. Use the existing wave, capital, pickup, skin and
boss data. Use two or three different SPACE encounters leading to a longer
capital on later levels, then a SPACE recovery/pressure encounter, one
asteroid sector and the regional boss. Preserve the level 1 teaching route,
dock, and attract replay's level 1 opening through the demo's full input
stream. Keep the M6 opening asteroid on level 2 as its tutorial exception.
Use one later asteroid run per remaining level, subject to the small hook
below. Validate a natural level advance and a fresh START after boss practice.

The M4 region transport already selects R1/R2/R3/R4 for 1–3/4–6/7–9/10–12
and boss source directories 1/4/3/2. Keep the fixed allied hull art and use
the existing allied steel values `$88` / `$84`. The older four-level
mapping in [the budget](budget-1.0.md#m7--content-twelve-levels) and
[the M3 recipe handoff](m3-regional-recipes.md) predates M4. Review all four
existing enemy silhouettes before considering art edits within their current
three-sector blocks. M8 owns numerical tuning. The independent
`fix/hud-vsync-247` branch is optional for M7 authoring; record bottom-lane
visual observations and rerun the two quick timing routes if that change
becomes part of the delivery base.

Move Lights in capital, independently armed islands and minefield to
post-1.0. The old capital Light estimate was up to 190 B plus raster
proof, the second emplacement up to 48 code B and 16 state B with
360 cycles (historical padded guesses), and the minefield plan needed a
separate phase home with an estimated 1,800 B plus 96 B of hooks (its
padded bound). These homes have subsequent owners. Use wrecked turret-deck
motifs and the existing geometric side-engine silhouette for this pass.
Existing hull turrets
scale in total stations with length, under the two tracked-muzzle and existing
shell-pool limits. Preserve the ordinary pickup policy, level 1 dock, and
recognisable breathing lanes. Growth in traversal gives more exposure and
more authored sites, with no additional simultaneously live objects.

## 2. Data path and inventory

- [Campaign source](../../assets/levels/campaign.json#L1) and
  [build selection](../../scripts/build.mjs#L2737) assign the routes,
  regional styles and boss asset keys. All 12 retail entries pull
  `level-01.json`. Retail 2 prepends an asteroid on that source, retail 1
  has the dock, and later levels carry different art but reuse the encounters
  and boss scalars. `level-02.json` is the M3 debug pilot, with six
  sectors, seventeen waves and no terminal boss. Keep its pilot mechanics
  and signatures when adapting, and author a terminal boss for the campaign.
- The [compiler](../../scripts/level-compiler.mjs#L948) emits a 256-byte
  core, payload, geometry and island extension. The
  [image packer](../../scripts/build.mjs#L1353) adds the header, music and
  regional hull block, stamps the image ID, and places the images at disk
  sectors 320–511. The [reader](../../src/hybrid/sector-reader.s#L507)
  checks the media/image and reads the eleven-sector tail before the
  five-sector head. START and campaign transitions install the same format.
- [Payload slots](../../scripts/level-compiler.mjs#L96) allow three Light
  glyphs plus the archetype default; a wave names a look and a Heavy wave
  can name its escort's look. [Payload compilation](../../scripts/level-compiler.mjs#L482)
  packs the named slots and the [level-start publisher](../../src/hybrid/c-asm-abi.s#L471)
  installs the shot glyphs. `appearanceHp` provides 1–4 HP for a named
  look, with zero/inherited HP using the existing archetype's difficulty
  profile. PULSE and LASER
  each have one eight-row glyph override; use white/steel masks and check
  both phases. `heavyLook` applies to the armoured Raider only and must
  preserve damage masks. Use the existing assault/armoured profiles and
  default Bomber art. Body/shot hues share runtime palettes. Across a level
  all four Light look choices can be used. A frame has only three live
  appearance-pair keys, so a four-Light composition must share a pair.
  Default art is keyed by archetype. [Light admission](../../src/c/lifecycle.c#L881)
- [Island encoding](../../scripts/l2-islands.mjs#L15) supports independent
  signed left/right edges and four glyph roles per part. Three live
  recipes, seven spans, two faction colours, a [per-level recipe substitution](../../src/hybrid/repair-dock.s#L10)
  and a [runtime row lookup](../../src/c/l2.c#L41) already exist. Retain the hull-based turret
  schedule and the selected slalom offset family. Check clearance against
  actual substitute silhouettes for all three difficulties.
- [Boss scalar compiler](../../scripts/level-compiler.mjs#L555) emits
  bonus, HP-scale and laser damage/warning/reload fields. Keep the existing
  fired-slot/cover geometry, escort pairing/build guard, region art and
  laser stress conditions. Later instances can use a stepped HP or
  warning/reload identity selected from these fields, with exact values
  deferred to M8. Start from current defaults and compare a single scalar
  axis at a time. HP scales are 0.5, 0.75, 1, 1.25 or 1.5 per difficulty.
  Each new boss source must end in one terminal boss.
  Laser tier is separately derived from level number (1–4 / 5–8 / 9–12).
  Keep this mapping during content authoring.

**MEASURED current fill.** Each entry below reserves 16 sectors and has the
same compiled two Light looks, one 12-B path, default 17-B armoured
Raider, zero shot overrides, inherited Light HP, 480 hull rows, three
island spans and common boss scalars. Packed core/payload/geometry/extension
are byte-identical on 3–12. The image header carries the correct ID; the
replicated core level byte is 1 outside the special level 2 source transform.
The authoring check should assert the resolved source ID for each retail
level. `E C S E E E B` is the current sequence, with `A` prepended on 2.

| Level | Disk sectors | Style | Sectors / WaveDefs / paths / spans used | Extra data |
| --: | --- | --- | --- | --- |
| 1 | 320–335 | R1 | 7 / 9 / 1 / 3 | Dock, 6 B |
| 2 | 336–351 | R1 | 8 / 9 / 1 / 3 | Bonus, 3×3 B |
| 3 | 352–367 | R1 | 7 / 9 / 1 / 3 | — |
| 4 | 368–383 | R2 | 7 / 9 / 1 / 3 | — |
| 5 | 384–399 | R2 | 7 / 9 / 1 / 3 | — |
| 6 | 400–415 | R2 | 7 / 9 / 1 / 3 | — |
| 7 | 416–431 | R3 | 7 / 9 / 1 / 3 | — |
| 8 | 432–447 | R3 | 7 / 9 / 1 / 3 | — |
| 9 | 448–463 | R3 | 7 / 9 / 1 / 3 | — |
| 10 | 464–479 | R4 | 7 / 9 / 1 / 3 | — |
| 11 | 480–495 | R4 | 7 / 9 / 1 / 3 | — |
| 12 | 496–511 | R4 | 7 / 9 / 1 / 3 | — |

## 3. Byte ledger and hook

**MEASURED from format/linked artifacts.** Disk is already 16 sectors per
level, 192 total, and the level buffer is 2,048/2,048 B at
`$A600–$ADFF`. A zero byte or padding in one block is no substitute for
space in another. Each row in the plan uses the same image reservation.

| Block | Reserved B | Useful M7 capacity |
| --- | ---: | --- |
| Header + music, `$A600–$A87F` | 640 | 8-B header, 512-B music block, 120 B padding |
| Regional hull, `$A880–$A9FF` | 384 | 280-B encoded style, including allied palette, 104 B padding |
| Core, `$AA00–$AAFF` | 256 | 16 B header, 10×8 B sectors, 20×8 B waves |
| Payload, `$AB00–$ABFF` | 256 | 48 Light, 96 paths, 18 enemy shots, 22 Raider/Light HP, 10 summary, 62 boss |
| Geometry, `$AC00–$ACFF` | 256 | 8 B header, 2×120 B sequence, 8 B reserved tail |
| Islands and bonus, `$AD00–$ADFF` | 256 | 8 B header, 20 B descriptors, 42 B spans, 12 B bonus, 6 B dock/recipe selector, 36 B recipe, 4 B tail in first half; second half is 120 B runtime lookup plus 8 B pad |

A wave is 8 B plus 12 B **only** for a new distinct path; a chain expands
to ordinary records. An island design is 36 B (6×6), a placement is 6 B
plus the existing two-byte sector descriptor, and one capital row takes
two sequence bytes per eight rows, or 0.25 B/row, within preallocated
arrays. Span bytes are per whole island, and the lookup takes one byte per
eight rows independently of spread. There is no extra load or image growth
from longer rows. A full skin set costs 83 B (3×16 + 2×9 + 17)
plus four bytes for optional packed Light HP, all within its named slots.
The Light HP block has three writable overrides and a zero default slot.
The boss fields occupy the first 17 of 62 B. The remaining 45 B have no
current authoring consumer. No independent shot hue, Bomber phase, or
fourth extra Light look. Current usable headroom on each level is
**11 waves (88 B), 7 paths (84 B), 1 Light skin (16 B), 2 shot looks (18 B),
3 HP overrides, 4 spans (24 B) and 1 replacement design (36 B)**. There
are 3 remaining sector slots (24 B), or 2 (16 B) on level 2. The dock and
bonus allocations have their own limits. These figures price slots and
records, including encoded zeroes relevant to those slots.

**Shared / resident ledger.** Content 1,906/1,920 B (14 B free);
fighter/capital L2 1,536/1,536 B with the additional 256 B protected;
reader 1,534/1,536 raw and 1,384 B packed (3 B of its 11 sectors after
the 21-B footer). Summary code 1,792/1,792 B. The linked Director window
is 2,437 raw / 1,987 packed with 40 B record tail, and high C is 324 raw /
289 packed with 74 B tail. The M6 plan's 0/2 B were upper-growth forecasts,
so keep them as contingency rather than promising the observed record
tails to M7. Keep 213 boot sectors and the 1,402-frame deadline.

| Existing shared set | Cost on this baseline | M7 allocation |
| --- | --- | --- |
| Path / skin templates | Source only. Each level pays its packed entries | Reuse and deduplicate; no new run |
| Island designs | Three linked recipes, 108 B | One 36-B replacement per level; five briefs spread across levels |
| Capital hull styles | Four 280-B encoded style sources, one per image | All four ship; preserve allied art and style-specific masks |
| Summary art | 4×7 sectors, 667/896 B used per set | Reuse |
| Boss region data | 4×16 sectors reserved for theme/bands/charset, plus separate banner and block runs | Reuse; scalar variants consume the existing per-level 17 B |
| Initials sibling | Charge its 468 B code/state + 30 B letter table and four sectors at 628–631 as spent | No allocation from the campaign tail |

**Required small hook for late bonuses.** The requested sequence and
the M6 opening contract differ. The [compiler](../../scripts/level-compiler.mjs#L675)
rejects a later asteroid; the [bonus entry](../../src/hybrid/asteroid-bonus.s#L35)
only reads sector zero, so a compiler change alone silently removes the
bonus. Keep exactly one asteroid data run per level, retain the L1 and
terminal-order checks, and use the current sector's subtype on checked
sector entry. The existing low bits hold kind; the asteroid bit is
`$20`, independent of the last-SPACE and terminal flags. **Instruction
count estimate:** replace the zero default/early branch and absolute load
with `LDY current_sector / LDA sector_kind,Y / AND #$20`, 12→8 B
and 9/14→10 cycles before the common store (up to +1 on entry, budget
2 cycles with upward rounding of a 20% margin).

Reserve the four recovered B and the bonus block's one free B for a
five-byte absolute pickup-state load and branch after a due record advances
its cursor. A late entry can inherit a pending or active ordinary/LIFE
capsule. [Reveal increments the active count](../../src/main.s#L10596),
so publishing on an occupied slot would corrupt the count and discard the
existing award. Keep that pickup and consume the scripted opportunity
when the slot is occupied. This costs 6–7 cycles only on an opportunity
(budget 9, four opportunities maximum) and projects 156/156 B at known
instruction widths. The +20% envelope on the five-byte guard would be
one byte over. Require the exact link and a clean guard proof before
closing the session. No new state, disk sectors or standing frame work.
Check subtype validity and the L2 phase guard, pending and active P3,
already collected boosters, LIFE fallback from the last ordinary SPACE,
clean exit, death/retry, pause and missed-capsule behaviour. Preserve the
opening tutorial. If the link or handoff fails, retain the existing
opening-only route at zero byte/cycle cost for owner review.

## 4. Twelve-level authoring targets

S = swarm Lights, E = elite Heavy with optional Light escorts, C = capital,
A = asteroid, B = boss. Sector letters describe content; each level uses one
C and one B. Numbers are authoring budgets and smoke inputs. Wave counts
include helpers/boss escorts. Boss I = regional baseline, II = durability
variant, III = warning/reload variant where the regional hardware supports
that pattern; otherwise use a second distinct HP-scale profile within the
existing scalar range. Regional names in the skins column are art briefs.

| Lv | Region | Sectors | Wave families / max waves / paths | Skins | Capital rows | Islands | Boss |
| --: | --- | --- | --- | --- | --: | --- | --- |
| 1 | Breaker | E C S E E E B | existing teaching groups / 9 / 1 | existing/default | 480 | current + dock | Breaker I |
| 2 | Breaker | A S E C S B | west/east sweep, mirrored cross, rising release / 19 / 4 | hunter/lancer, pulse | 480 | asymmetric wreck | Breaker II |
| 3 | Breaker | S E C S A B | split arc into crossing, diagonal scatter / 19 / 4 | hunter, split-wing, pulse | 480 | wide plate, offset weave | Breaker III |
| 4 | Citadel | S E C S A B | wide snake, opposite arc, high return / 18 / 4 | sentry, escort look, pulse/laser | 560 | jagged wreck | Citadel I |
| 5 | Citadel | S E C S A B | mirror crossing, short return, rising scatter / 19 / 5 | sentry/guard, armoured Raider, laser | 608 | L-shape + plate motif | Citadel II |
| 6 | Citadel | S E S C E A B | cross, dive-return accent, quiet release / 20 / 5 | guard/lancer, armoured Raider, pulse/laser | 672 | side engine, offset weave | Citadel III |
| 7 | Spine | S E C S A B | tracking snake, fixed crossing, lateral release / 18 / 4 | spine hunter, pulse | 704 | asymmetric wreck, allied/enemy alternation | Spine I |
| 8 | Spine | S E S C S A B | west/east/centre crossing and short arc / 19 / 5 | hunter/needle, armoured Raider, laser | 768 | jagged plate, offset weave | Spine II |
| 9 | Spine | S E S C E A B | fixed sweep around tracking, upward fan / 20 / 6 | needle/lancer, armoured Raider, pulse/laser | 832 | L-shape, tight weave if cleared | Spine III |
| 10 | Bastion | S E S C S A B | recall arcs and crossing, split exits / 19 / 5 | bastion guard/scout, pulse | 864 | wide plate, offset weave | Bastion I |
| 11 | Bastion | S E S C E A B | pressure by width and count, calm return / 20 / 6 | guard/needle, armoured Raider, laser | 912 | side engine, offset weave | Bastion II |
| 12 | Bastion | S E S C S A B | four distinct signatures, final quiet scatter / 20 / 6 | three looks + default, armoured Raider, pulse/laser | 960 | asymmetric/jagged silhouette, up to seven spans | Bastion III |

At the default offset-weave placements, the compiler produces 3, 4, 4, 5,
5, 6, 6, 6, 7 and 7 spans at 480, 560, 608, 672, 704, 768, 832, 864, 912
and 960 rows. These are **MEASURED host compile counts** using the existing
recipes. Use the same span envelope when changing silhouettes. Keep gaps
at least 64 rows, fragments 24–48 rows, the first placement at 64–96 and
the last 64 rows clear. All proposed lengths compile with the existing
density policy. 480→960 scales named turret stations per side from
E/N/H 10/15/20 to 22/33/44, with two tracked muzzles. On longer routes,
stage pickups through the existing admission rules and use the asteroid's
explicit score records. Pickup placement within capital gets no new
scripted scheduler. The `pickupPolicy` byte and legacy turret selector
steps should remain fixed in the authoring templates until their runtime
semantics are demonstrated. Do not treat a compiled field as a proven lever.

**Projected authored occupancy in the fixed blocks.** These are exact slot
costs for the target counts above, with unfilled slots available only to
their own block. Art includes the 17-B Raider block already present in every
image. The island column includes a 36-B replacement except on level 1.
All rows independently allocate the fixed dock/bonus, summary and boss
fields in §3. No row calls for additional sectors or a shared run.

| Lv | Core used / free B | Paths used / 96 B | Art used / 83 B | Spans + replacement used / 78 B |
| --: | ---: | ---: | ---: | ---: |
| 1 | 144 / 112 | 12 | 49 | 18 |
| 2 | 216 / 40 | 48 | 58 | 54 |
| 3 | 216 / 40 | 48 | 58 | 54 |
| 4 | 208 / 48 | 48 | 67 | 60 |
| 5 | 216 / 40 | 60 | 58 | 60 |
| 6 | 232 / 24 | 60 | 67 | 66 |
| 7 | 208 / 48 | 48 | 42 | 66 |
| 8 | 224 / 32 | 60 | 58 | 72 |
| 9 | 232 / 24 | 72 | 67 | 72 |
| 10 | 224 / 32 | 60 | 58 | 72 |
| 11 | 232 / 24 | 72 | 58 | 78 |
| 12 | 232 / 24 | 72 | 83 | 78 |

Use a reusable path repertoire at source level, with no more than eight
distinct 12-B records in any assembled level. Alternate approach side and
exit direction by wave. Mix crossings, return arcs, side scatter and
high and low exits. Use the existing alternating member mirror flag and
admission offsets to keep tails staggered through departure. Vary approach
and body as well as exit, avoiding all-zigzag chains. Check mirrored
tracking waves by replay, where groups can still converge on the same lane.
Back-to-back means the first legal admission after clear, subject to
authored cadence, offscreen travel and the existing lock. Past measured
visible delays remain relevant. Compare no-fire and fast-kill runs in E/N/H,
especially the last two members and the next visible admission. Keep
archer/volley accents apart from the heaviest Heavy/escort coincidences,
and preserve capital drain and boss transition behaviour.

## 5. Implementation sessions and acceptance

Start each branch from the owner-integrated prior checkpoint, one content
slice per session. Each leaves a valid complete campaign with prior
placeholder routes still playable. Give Marcin two ATRs under
`build/play/<session>/`: normal natural campaign and `--god-mode` with
`--campaign-start=N[:sector=M]` for the new band. Use an extra opt-in
direct route locally for targeted proof and gameplay screenshot capture.

| Branch | Deliverable and owner smoke |
| --- | --- |
| `feat/m7-authoring` | Campaign-aware compile/preview ledger, shared recipe templates and one checked late-asteroid fixture with the bonus and LIFE handoff. Fix the host preview's handling of assembly-position aliases. Smoke the normal level 1 opening/dock/attract and god late fixture through boss. |
| `feat/m7-breaker` | 1–3, port the pilot into retail 2, teach alternation and bonus setting. Smoke natural level 1→2 and god 2→3→Citadel, first boss variant, readable exits, repair access. |
| `feat/m7-citadel` | 4–6, first longer capitals and scripted art variants. Smoke new enemy hull versus fixed allied art, clearance, recovery, laser/escort pairing and 6→7. |
| `feat/m7-spine` | 7–9, tracking waves and deliberate worksheet for CPU coincidences. Smoke no-fire release, loose/tight clearance, asteroid to boss and 9→10. |
| `feat/m7-bastion` | 10–12, measured 960-row finish if the authored route passes. Smoke full 12 ending, initials integration, fresh START and attract return. |

Author plain JSON under `assets/levels`, with optional host-only templates
expanded before the regular compiler. Use `npm run levels:check`,
`npm run levels:preview -- N`, generated `level-N-timeline.json`, the
existing heavy-look and boss previews, and Atari800 capture of one capital,
wave tail and boss frame per level. Extend the preview to list retail source
vs debug source, slot and encoded budgets, faction art and the max frame by
route. Show total authored world rows by band, including the separate
capital and bonus lengths, so the increase is visible before M8 tuning.
Review a small side-by-side owner contact sheet with lane and exit
samples. Keep compiler checks for every E/N/H envelope, at most seven spans,
caps, hull type, valid dock, a single asteroid, terminal boss/escort pairing,
and no unintended sector cutoff. Compare exact level image blocks across
the retail and god variant where a debug-start byte is intentionally set.

Normal gated build, focused tests, full `npm test` with A/B/C by test name
and first failing assertion, two quick native routes (Spread NORMAL and
capital-960), and an authored longest capital stress replay per new band.
Run a real-SIO frontend check at the hook checkpoint and whenever transport
or the initial route changes. Check first/final boss loads and startup
separately from gameplay. Hard STOP for >32,568 frame cycles, byte overflow,
frontend >1,402 PAL host frames, a behaviour regression, or a new
non-recorded test failure. Normal computed boss-entry/disk gates stay in
force. Report the 31,500 target and component budgets as advisories.
Keep the full native/release matrix for the milestone release pass.

For a focused 960-row reference, use
`npm run build -- --l2-long-capital --level=1:sector=1`. The host timing
harness is `scripts/runtime-wall-trace.mjs` with a prepared
Atari800 7.1.2 source tree, complete build directories under `build/` and
`--only-session=campaign-1-spread-capital` or the existing
`l2-960-1-brake` smoke policy. For boot, use `--boot-frontend-only`
and `--boot-artifacts=<complete-normal-build-directory>`.

## 6. Owner review and M8 handoff

1. Approve the late asteroid hook (+1 B from the existing bonus block,
   up to 9 cycles on a due record) and the level 2 opening tutorial.
   Preserve ordinary/LIFE pickups by skipping a score capsule due while
   P3 is occupied. Preserve opening-only as the zero-cost fallback.
2. Define Raider horde as back-to-back Heavy groups and Raider-like Lights
   with separate clear tells. Both cost 0 new resident B. Keep Heavy cap two
   and choose four-Light compositions only after content timing evidence.
3. Keep 20 WaveDefs per level and reuse paths. The extra page would need
   256 bytes of new transport/residency per level and about 48 window bytes
   (historical padded estimate). The fixed buffer is already full.
4. Accept the four existing regional enemy styles and defer additional
   capital enemies, armed islands, minefield and independent geometry
   profiles. Spend authoring time on the five island silhouettes. Confirm
   the boss variant axes per region at first smoke. No boss topology change.
5. After routes stabilize, carry completion time and difficulty separation,
   boss HP/reloads, asteroids/dock reward frequency and safer pickup spaces,
   score/grade distribution, no-kill elite admission, Spine EASY duration
   and allied steel `$84`/`$86` to [M8](../balance-backlog.md).

## 7. Measurement record

Step 0 clean at `03b6341 [codex] reconcile the attract lifetime and menu
music checks`. Normal gated build with output redirected under
`build/m7-baseline/` produced ATR
`4f8c88c502969d6ca5fdc67718a91a9c95a1f0cb6bd089c623ba7daf7bec53ad`
and boot
`13a0ddb4b42892d6c960cba57ce02896e1268fb9e980fa69a6daccc1646380d0`.
The normal build passes computed gates. Strict release evidence is pending.

**MEASURED real-SIO model.** On Atari800 7.1.2, PAL XL and `-nopatch`, the
repository's cold frontend smoke passed at **1,401 / 1,402** host frames.
All 12 images took **60 PAL frames (1.20 s), 16 reads and zero retries**
from level-reader entry to the summary's checked-read completion, host
frames 3,144–3,204. The per-ID host fixture selects the request at
`summary_start_game` on one unchanged ATR, lets the stock reader and
fold check run, and compares all 2,048 installed bytes with the built
image. Time excludes the summary art/module and extra phase overlays,
the minimum summary display and player input. This is an emulator SIO
model observation. The owner’s SIO2SD smoke remains the hardware check.

**MEASURED DMA-on PAL frame timings.** The repo wall-clock observer used
the normal campaign Spread route and the existing
`--l2-long-capital --level=1:sector=1` diagnostic with 960 rows and seven
island spans.

| Replay | Frames | Overall peak | Within capital | Hard headroom |
| --- | ---: | ---: | ---: | ---: |
| Spread NORMAL | 1,800 | 30,465 (SPACE frame 246) | 29,770 | 2,103 |
| Capital-960 NORMAL brake | 4,100 | 31,158 (post-capital SPACE frame 3546) | 28,770 | 1,410 |

Both routes show zero missed fences, shifted phases and VBI/DLI
anomalies. The long hull reaches phase 968. Its peak is 342 cycles below
the 31,500 target. These runs cover the existing data. Each regional
checkpoint must measure its authored co-occurrences, especially new
island edges and shared shots plus the post-capital Heavy/escort handoff.
The optional extended lifetime wrapper rejected the intended dock veneer
at `$1AF4` as a foreign opcode because it compares against the unpatched
L2 image. Timing used the focused wall-clock runner with its dock
ownership checks active. The plan's tooling session should teach the
extended observer the exact checked veneer and restore state before
claiming extended lifetime coverage.

**Test audit.** Focused checks passed 54 with two existing skips. Full
`npm test` on `03b6341` and `main` at `094eeab` was reconciled by test
name, first assertion location and first message. The audited result is
**A2 / B0 / C10**. The two shared failures are no-kill Elite (b) admission
and the Spine EASY duration on the refreshed curve. The ten cleared main
failures precede M7. The baseline's attract alias `attract_death_call = :- - 3`
is valid ca65 but the preview's static constant reader rejects it. A
scratch-only parser adjustment verified the affected suite; the complete
broadside file was rerun on both refs with immutable fixture constants
reused. Keep the host parser correction in the authoring session so the
preview workflow works from a clean checkout.

## 8. 2026-11-19 owner changes

Owner decisions of 2026-11-19 replace the 2026-10-23 rule of one boss per
region. Branch `feat/m7-boss-rotation` implements them on `codex/m7-authoring`
(`1753347`). OWNER-SMOKE CANDIDATE.

**Boss rotation.** A different boss ends every level, cycling the regions'
bosses in region order: level N meets boss run `(N - 1) % 4` (Blockade
Breaker, Void Citadel, Siege Spine, Bastion; directories 1/4/3/2 by
`order.json`). The region - enemy hull style, summary art, steel and the
level's music - stays per three levels. The boss's own banner, theme and
block code travel with it. Runtime: `boss_enter_head` (`src/main.s`) computes
the overlay directory entry as `2 + ((id - 1) & 3)`. The banner, slot A head
check and death overlay follow that entry unchanged. The level → boss read
path is the same length for every level; it reads one boss's runs as before.

**Tiers** (once, at the install; 0 cycles per frame). Tier = `(N - 1) / 4 + 1`,
the same bands as the laser tier (1 / 2 / 4 emitter slots).

| Level | Boss | Tier | HP E/M/H (× module HP) | Guns starting destroyed |
| --: | --- | --: | --- | --- |
| 1 | Blockade Breaker | 1 | 0.5 / 0.5 / 0.75 | gun-5, gun-6 |
| 2 | Void Citadel | 1 | 0.5 / 0.5 / 0.75 | gun-1, gun-4 |
| 3 | Siege Spine | 1 | 0.5 / 0.5 / 0.75 | gun-1, gun-4 |
| 4 | Bastion | 1 | 0.5 / 0.5 / 0.75 | rail-l-3, rail-r-3 |
| 5-8 | same order | 2 | 0.75 / 1 / 1.25 (today) | none |
| 9-12 | same order | 3 | 1 / 1.25 / 1.5 | none |

`campaign.json` `bossTiers` holds `hpPercent` 60 / 100 / 130 and the gun
names per boss. The compiler multiplies each difficulty's `hpScale` and rounds
to the runtime's quarter steps, so "≈60 %" encodes as 0.5 on EASY/MEDIUM and
0.75 on HARD, "≈130 %" as 1 / 1.25 / 1.5 (clamped). Finer steps would need
code in slot C, which has 3 B left. The disabled guns are the outermost pulse
guns. The Citadel's salvo spires stay: they are its gravity well's switch and
the lens's cover. A masked gun gets no hit points and is never alive, armed,
a weapon the defeat waits for or armour. `boss_prepare` draws its gone look,
and a shot meets the module behind it or the hull. Only `pulse`/`salvo` guns
can be masked, and at least one gun stays (compiler check). Defeatability is
tested on all twelve levels through the real entry and frames.

**Sequences.** L1-3: SPACE, SPACE, capital, SPACE, boss (level 2 keeps its M6
opening asteroid tutorial in front). L4-6: three SPACE, capital (480 rows),
SPACE, asteroid, boss. L7-12: the same with capitals of 704 / 768 / 832 / 864
/ 912 / 960 rows (the plan's measured span envelope: 6, 6, 6, 7, 7, 7 spans).
Placeholder content: the sectors are level-01.json's E0, E(a), E(b-Bomber),
capital, swarm and boss in that order, plus the shared 200-row asteroid
template with three score capsules. Images use 5-7 of 10 sectors and 7-8 of 20
WaveDefs; no budget change. Level 1's dock moves with its capital to sector 2.
The late-asteroid fixture now starts at level 3 sector 3.

**Consequences for the region sessions.**

- Each region session authors three levels whose bosses are all four in turn
  (e.g. `feat/m7-breaker` authors levels 1-3: Breaker, Citadel and Spine at
  tier 1). Boss smoke is by level, not by region; every escort wave must
  pair with the level's own boss (the build checks it).
- Every boss appears on every band of the curve; the laser tier and the HP
  tier rise together. Fight-length targets (M8) are per (boss, tier), not per
  region. `tests/boss-order-scale.test.mjs` and `docs/boss-curve.json` still
  hold the old per-region curve; re-measure them in M8.
- Level 1 is no longer level-01.json's route: the computed CPU gate replay,
  the level-one tests and the runtime harnesses (`installRuntimeSegments`
  and the harness level pages) use `build/level-1-reference.bin` (the
  source's own E C S E E E B). The boss gate keeps the built level 1; boss
  tests pick levels by `bossLevel` (same laser tier) and the boss sector by
  `builtBossSector`. Native traces bound to level 1's old order (natural capital
  entry, Spread) must be re-checked when level 1 is authored.
- The review routes `--boss-region=N` ride levels 2 / 7 / 12, keeping each
  boss's old laser tier; debug routes carry no tier (today's boss).

**MEASURED.** Normal gated build passes; boot 213 sectors, ATR
`5e12fa1ed39f990ff2e9ea198825a3d6e97c4cf7c6b1aedd34cf4f1b689ffe32`. DMA-on PAL on
Atari800 7.1.2 (wall-clock observer, PILOT unless named):

| Route | Frames | Peak | Notes |
| --- | ---: | ---: | --- |
| Spread NORMAL (level 1, new order) | 1,800 | 30,797 (capital) | validator PASS; was 30,465 / 29,770 in capital |
| Capital-960 NORMAL brake (debug route) | 4,100 | 31,158 (SPACE f3546) | capital 28,770; identical to §7 |
| Level 12 natural, 960-row capital → asteroid → Bastion tier 3 | 8,033 | 31,102 (SPACE) | capital 29,147, boss 29,757 |
| Boss tier 1, levels 1-4 | 1,027-1,607 | 29,309-30,188 | entry 325 / 340 / 344 / 344 host frames |
| Boss tier 3, levels 9-12 | 2,893-3,818 | 29,847-30,345 | entry 325 / 340 / 344 / 344 host frames |

No missed fence, shifted phase, VBI or DLI anomaly, and no frame over the
31,500 target on any route. **Level → boss load time** depends on the boss
only (its runs), not on the level or tier: Breaker 325, Citadel 340, Spine
344, Bastion 344 host frames (bound 350). Real-SIO (`-nopatch`) cold
frontend 1,401 / 1,402 host frames on both play images; level 1's image
loads in 60 PAL frames as before. Fight clocks with the `boss-aim` bot on
PILOT: tier 1 20.1 / 26.7 / 31.2 / 31.5 s, tier 3 57.4 / 74.4 / 72.2 / 69.7 s
(Breaker / Citadel / Spine / Bastion). Tier 1 is short: an M8 input.

Boot smoke's forced-restore session (`atr-a5-force-restore`) does not reach
gameplay inside its 3,400-frame window on this branch **and on the base
`1753347`** (identical reads and milestones): pre-existing, recorded.

Marcin, plan rozpisuje dwanaście tras w ramach obecnych obrazów po 16
sektorów. Kadłuby regionów już działają, a pięć nowych kształtów wysp
można rozłożyć między poziomy w istniejących slotach. Bonus przed bossem
wymaga małej zmiany odczytu rodzaju sektora. Bronie wysp, miny i lekkie
myśliwce między kadłubami zostają na później.
