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
mapping in [the budget](budget-1.0.md#7--content-twelve-levels) and
[the M3 recipe handoff](m3-regional-recipes.md) predates M4. Review all four
existing enemy silhouettes before considering art edits within their current
four-sector blocks. M8 owns numerical tuning. The independent
`fix/hud-vsync-247` branch is optional for M7 authoring; record bottom-lane
visual observations and rerun the two quick timing routes if that change
becomes part of the delivery base.

Reserve no 1.0 capacity for Lights in capital, independently armed islands
or a minefield. Design turret-deck motifs as wreckage. Existing hull turrets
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
  and boss scalars. `level-02.json` is the M3 debug pilot, not the retail
  level 2 source and lacks a terminal boss. Keep its pilot mechanics and
  signatures when adapting, and author a terminal boss for the campaign.
- The [compiler](../../scripts/level-compiler.mjs#L948) emits a 256-byte
  core, payload, geometry and island extension. The
  [image packer](../../scripts/build.mjs#L1353) adds the header, music and
  regional hull block, stamps the image ID, and places the images at disk
  sectors 320–511. The [reader](../../src/hybrid/sector-reader.s#L507)
  checks the media/image and reads the eleven-sector tail before the
  five-sector head. START and campaign transitions install the same format.
- [Payload slots](../../scripts/level-compiler.mjs#L96) allow three Light
  glyphs plus the archetype default; a wave names a look and a Heavy wave
  can name its escort's look. `appearanceHp` provides E/M/H triples for a
  named look and preserves inherited HP for other looks. PULSE and LASER
  each have one eight-row glyph override; use white/steel masks and check
  both phases. `heavyLook` applies to the armoured Raider only and must
  preserve damage masks. Use the existing assault/armoured profiles and
  default Bomber art. Body/shot hues share runtime palettes.
- [Island encoding](../../scripts/l2-islands.mjs#L15) supports independent
  signed left/right edges and four glyph roles per part. Three live
  recipes, seven spans, two faction colours, a per-level recipe substitution
  and one runtime row lookup already exist. Retain the hull-based turret
  schedule and the selected slalom offset family. Check clearance against
  actual substitute silhouettes for all three difficulties.
- [Boss scalar compiler](../../scripts/level-compiler.mjs#L555) emits
  bonus, HP-scale and laser damage/warning/reload fields. Keep the existing
  fired-slot/cover geometry, escort pairing/build guard, region art and
  laser stress conditions. Later instances can use a stepped HP or
  warning/reload identity selected from these fields, with exact values
  deferred to M8. Start from current defaults and compare a single scalar
  axis at a time. Each new boss source must end in one terminal boss.

## 3. Byte ledger and hook

**MEASURED from format/linked artifacts.** Disk is already 16 sectors per
level, 192 total, and the level buffer is 2,048/2,048 B at
`$A600–$ADFF`. A zero byte or padding in one block is no substitute for
space in another. Each row in the plan uses the same image reservation.

| Block | Reserved B | Useful M7 capacity |
| --- | ---: | --- |
| Header + music, `$A600–$A87F` | 640 | 8-B header; shared player/music, no content allocation |
| Regional hull, `$A880–$A9FF` | 384 | One encoded style, allied palette byte in place |
| Core, `$AA00–$AAFF` | 256 | 16 B header, 10×8 B sectors, 20×8 B waves |
| Payload, `$AB00–$ABFF` | 256 | 48 Light, 96 paths, 18 enemy shots, 22 Raider/Light HP, 10 summary, 62 boss |
| Geometry, `$AC00–$ACFF` | 256 | 8 B header, 2×120 B sequence; 8 B positional tail, fixed format |
| Islands and bonus, `$AD00–$ADFF` | 256 | 8 B header, 20 B descriptors, 42 B spans, 12 B bonus, 6 B dock/recipe selector, 36 B recipe, 4 B tail in first half; second half is 120 B runtime lookup plus 8 B pad |

A wave is 8 B plus 12 B **only** for a new distinct path; a chain expands
to ordinary records. An island design is 36 B (6×6), a placement is 6 B
plus the existing two-byte sector descriptor, and one capital row takes
two sequence bytes per eight rows, or 0.25 B/row, within preallocated
arrays. Span bytes are per whole island, and the lookup takes one byte per
eight rows independently of spread. There is no extra load or image growth
from longer rows. A full skin set costs 83 B (3×16 + 2×9 + 17)
plus four bytes for optional packed Light HP, all within its named slots.
No independent shot hue, Bomber phase, or fourth extra Light look.

**Shared / resident ledger.** Content 1,906/1,920 B (14 B free);
fighter/capital L2 1,536/1,536 B with the additional 256 B protected;
reader 1,534/1,536 B. Summary code 1,792/1,792 B. Three shared island
recipes are 108 B already linked, with one level-local replacement.
Regional art and boss banks are already paid. Level 2's wave pilot can be
a source template, not an additional disk run. Keep 213 boot sectors.
Book no resident bytes for optional additions or M4-B's campaign tail.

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
and 9–11→10 cycles before the common store (up to +1 on entry, budget +2).
The 155/156-B bonus block supplies the change, with a net saving and
unchanged state, records, disk and steady-state cost. Confirm assembler
addressing, subtype validity, L2 phase guard, clean exit, death/retry, live
pickup/booster transitions and missed-capsule behaviour before adopting.
Preserve the opening tutorial. Fallback for owner choice is the existing
opening-only route, 0 bytes and 0 new cycles.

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
| 1 | Breaker | preserve retail route | existing teaching groups / 20 / existing | existing/default | 480 | current + dock | Breaker I |
| 2 | Breaker | A S E C S B | west/east sweep, mirrored cross, rising release / 19 / 4 | hunter/lancer, pulse | 480 | asymmetric wreck | Breaker II |
| 3 | Breaker | S E C S A B | split arc into crossing, diagonal scatter / 19 / 4 | hunter, split-wing, pulse | 480 | wide plate, offset weave | Breaker III |
| 4 | Citadel | S E C S A B | wide snake, opposite arc, high return / 18 / 4 | sentry, assault escort, pulse/laser | 560 | jagged wreck | Citadel I |
| 5 | Citadel | S E C S A B | mirror crossing, short return, rising scatter / 19 / 5 | sentry/guard, armoured Raider, laser | 608 | L-shape + plate motif | Citadel II |
| 6 | Citadel | S E S C E A B | cross, dive-return accent, quiet release / 20 / 5 | guard/lancer, armoured Raider, pulse/laser | 672 | side engine, offset weave | Citadel III |
| 7 | Spine | S E C S A B | tracking snake, fixed crossing, lateral release / 18 / 4 | spine hunter, pulse | 704 | asymmetric wreck, allied/enemy alternation | Spine I |
| 8 | Spine | S E S C S A B | west/east/centre crossing and short arc / 19 / 5 | hunter/needle, armoured Raider, laser | 768 | jagged plate, offset weave | Spine II |
| 9 | Spine | S E S C E A B | fixed sweep around tracking, upward fan / 20 / 6 | needle/lancer, armoured Raider, pulse/laser | 832 | L-shape, tight weave if cleared | Spine III |
| 10 | Bastion | S E S C S A B | recall arcs and crossing, split exits / 19 / 5 | bastion guard/scout, pulse | 864 | wide plate, offset weave | Bastion I |
| 11 | Bastion | S E S C E A B | pressure by width and count, calm return / 20 / 6 | guard/needle, armoured Raider, laser | 912 | side engine, offset weave | Bastion II |
| 12 | Bastion | S E S C S A B | four distinct signatures, final quiet scatter / 20 / 6 | three looks + default, armoured Raider, pulse/laser | 960 | asymmetric/jagged silhouette, up to seven spans | Bastion III |

Use a reusable path repertoire at source level, with no more than eight
distinct 12-B records in any assembled level. Alternate approach side and
exit direction by wave. Use unfinished-looking crossings, return arcs,
side scatter and a high/low mix to maintain disorder through each wave's
tail. Vary approach and body as well as exit, avoiding all-zigzag chains.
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
| `feat/m7-authoring` | Campaign-aware compile/preview ledger, shared recipe templates and one checked late-asteroid proof with the current bonus and LIFE handoff. Normal smoke compare level 1 opening/dock/attract, god smoke run the unchanged level 2 tutorial, then late fixture through boss. |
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
route. Review a small side-by-side owner contact sheet with lane and exit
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

## 6. Owner review and M8 handoff

1. Approve the size-neutral late asteroid hook and the level 2 opening
   tutorial. Preserve opening-only as a compatibility fallback.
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
The existing runtime release evidence is pending. The previous M6 run
measured frontend 1,401/1,402, Spread NORMAL 30,465 and 960 brake NORMAL
31,158 cycles. Live verification and per-level inventory are tracked
separately from these inherited measurements.

Marcin, plan rozpisuje dwanaście tras w ramach obecnych obrazów po 16
sektorów. Kadłuby regionów już działają, a pięć nowych kształtów wysp
można rozłożyć między poziomy w istniejących slotach. Bonus przed bossem
wymaga małej zmiany odczytu rodzaju sektora. Bronie wysp, miny i lekkie
myśliwce między kadłubami zostają na później.
