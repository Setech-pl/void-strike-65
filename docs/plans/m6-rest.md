# M6 systems freeze plan

**OWNER REVIEW CANDIDATE · 2026-11-18 · planning only.** Baseline
`docs/plan-m6-rest` at `4cee746`, clean. This plan starts after the M4
campaign and charges the parallel initials allocation in full. Each proposed
session branches from the preceding owner-reviewed checkpoint.

## Scope and decisions

- **Repair dock.** §BU.4 specifies an open recess in the allied hull that the
  player flies through. §BW.1 preserves software edge collision for this use
  after the nacelle obstacles were rejected. Use the current L2 traversal and
  visible-raster geometry. The older repair capsule rotation in §AE.8 is
  superseded for this feature.
- **Asteroid bonus.** §BV.4 puts the bonus after a boss in the player's
  sequence and in sector 0 of the **next** level in the engine. Ship the
  schema, scheduling and a representative route in M6. §BU.5 assigns authored
  asteroid-sector content to M7, using existing sparse debris and suppressed
  ordinary waves. The campaign's last boss ends the campaign.
- **Weapon roles and duration.** Price timed roles on Rapid, Spread and Shield
  plus longer timers. Decision N/U and the older K1 plan also describe a
  permanent 0–5 level with loss of one level on death. The current game
  implements three mutually exclusive timed boosters with separate LIFE and
  boss-only LANCE. The brief asks specifically for matchup choices and longer
  boosters. Confirm whether K1 is still an additional freeze requirement. The
  ledger prices timed roles alone and shows the incremental K1 cost. The
  gameplay-variety plan put numerical duration tuning in M8. This plan prices
  a constant-only M6 duration change for owner choice and preserves M8
  balancing.
- **Demo.** §AE.10 makes the attract mode mandatory and assigns it to a
  disk-loaded menu overlay. Its first read follows the first frontend poll.
- **Already paid.** VOID LANCE, +1 LIFE, boss breakup and the Citadel gravity
  well are on the baseline. Minefield, minigames, new level content, M8 tuning
  and the owner HUD/display-list repair are outside this plan. Use the existing
  HUD row, glyph budget and DLI contract. Re-price against a new HUD baseline
  if that repair lands separately before implementation.

[Owner journal, §§AE, BN, BS, BT, BU, BV, BW, BY](../owner-decisions-2026-09-11.md) ·
[Stage-1 lance and LIFE](m6-void-lance.md) ·
[Boss breakup](boss-death-breakup.md) ·
[Citadel gravity well](citadel-gravity-color.md) ·
[Implemented booster and LIFE rules](../game-design.md#implemented-boosters) ·
[M4 carry and pending hardware HUD issue](m4-campaign.md)

## Baseline and method

The normal computed-gate build ran from a clean source snapshot under
`build/m6-step0/`, with its publication redirected into that snapshot's
`build/normal/`. Runtime release evidence was pending, as expected on M4 A.
The final normal build reproduced both SHA-256 values.

| Artifact | SHA-256 |
|---|---|
| ATR, 133,136 B | `5887dc4cb58a3386e2ddefc5ac4661d6dd5b19fb1c888ff47e66bd51c9893334` |
| Boot, 27,264 B | `4911540534edaed37e3663466524c30b9bd8ece94a04e889d3a3f7ccfc3f7f8e` |

**MEASURED** means the linked build, ATR inspection, focused test, an explicitly
identified standalone probe or the existing replay for this checkpoint. The
cold-load reference is **1,401/1,402 host frames** from the M4 A real-SIO model
on the matching ATR. The stock `atari800 -pal -xl -nobasic -nopatch` smoke
independently reached the first input poll after **1,402 scanline-1 crossings**.
The monitor alternated breaks at lines 1 and 2 so repeated instructions on
one line counted once. Treat the cold path as having no observed spare
whole frame in this convention. M4 A's measured DMA-on references are
**30,465** Spread NORMAL, **31,161** capital-960 NORMAL brake, **31,077**
natural 1→2, **32,192** four-Light EASY, and **27,437** on the first installed
level-2 frame. The prior v0.4.0 boss-entry maximum of **344/350** and breakup
peak **29,537** are historical controls. The implementation sessions must measure changed paths.
[Current checkpoint](../STATUS.md#checkpoint) · [M4 timing ledger](m4-campaign.md#timing-and-later-milestones)

**IC** is an instruction count or a budget specified in instruction units.
**AN** is analogy to a linked path or an audit. **G** is a design allocation.
Unmeasured byte and cycle budgets below include **20% reserve, rounded up**.
Frame projections add these padded incremental CPU costs to measured DMA-on
peaks as a screening calculation. Alignment, DMA, DLI and bus effects still
need measurement. PAL thresholds are **31,500 target**, **32,568 hard** and
**35,568 physical**.

## Placement and source inventory

### Checked loader and lifetimes

Use the current 19,040-baud direct reader and its retry/quiesce path. Keep the
14-entry resident directory and its pinned dispatch. Fixed, built descriptors
can use the same low-level path as the checked boss-death reader. The adapter
clears the fold, sets the source/count/destination, reads the run, compares the
fold from trusted built metadata and returns status. Generate folds from the
padded linked runs and include their reservation in disk-layout identity.
Publish validity only after all required checks. Reject out-of-bounds
descriptors at build time and invalid selectors before any read. Use three fixed call-site selectors and assert their
values against the generated descriptor offsets. Failed
required loads use the existing error screen and FIRE-to-menu path. A failed
demo returns to the ordinary menu with attract suppressed for that visit.
[SIO reader and directory](../../src/hybrid/sector-reader.s#L473) ·
[sector retries](../../src/hybrid/sector-reader.s#L580) ·
[guard compare](../../src/hybrid/disk-guard.s#L37) ·
[boss-death checked read](../../src/hybrid/boss-death-boot.s#L61) ·
[L2 disarm and directory pins](../../src/hybrid/l2-lifetime.s#L6)

**MEASURED probe.** A standalone ca65/ld65 adapter with three fixed six-byte
descriptors assembled to **68 B**. Appending those bytes to the actual decoded
DFMC #10 payload and repacking with the stock LZ algorithm gave **324→392 raw,
289→357 packed, 3→3 sectors**, 6 packed bytes left. This probe used placeholder
folds and did not change or execute a game image. Provision **72 raw and
+72 packed** for the checked adapter, selector and generated descriptor
variation (G). The packed cap is **363 B**. The existing pin-aware hook
replacements have a **zero growth target** in MAIN and the reader. A small
spill has a separately bounded window allocation below. If the boot deadline
fails with equal sector count, move the demo descriptor/adapter tail into the
checked menu pad or place dock/extension metadata and the cold adapter in L2
padding after a linked fit check. Repack or substitute same-width code before
using another DFMC sector. Try that split only after proving the
additional L2/menu call sites and bytes fit. The probe measures size, while
boot timing of the production link remains open.
[High C link and pack](../../scripts/build.mjs#L1749) ·
[Normal output and validation](../../scripts/build.mjs#L6595)

Use the existing checked summary/level/L2 load boundary for M6 gameplay runs.
Load the fighter extension for each level install (including cached images),
and the dock on levels with a bay or a replacement island recipe. Clear L2
and the dock hook before boss publication; slot F and the death bootstrap
reclaim the dock RAM. Re-arm on a checked next-level install. A death within
the same level leaves checked code in RAM and resets only the state its
feature owns. Preserve summary Art, BEST, campaign carry and boss restore
ordering. Own audio and POKEY only within the existing transition policy.
[Summary transaction](../../src/hybrid/level-summary.s#L155) ·
[L2 content install](../../src/hybrid/l2.s#L428) ·
[boss entry invalidation](../../src/main.s#L13500) ·
[boot-only upper HUD clear](../../src/main.s#L3643)

### Repair dock

Place the dock in the **L2 capital phase**, with a four-sector code/data run
at `$5200–$53FF`. This is unused by the visible HUD's lower 64 glyphs and
phase-exclusive with boss slot F and the death bootstrap. Prove the HUD has
no upper-half writes or fetches between the checked dock install and boss
handoff. Install after the boot-only charset clear. C owns entry/exit,
one-use-per-traversal and saturating HULL repair. ASM publishes the recessed
edge and tests contact against the same world module and raster as the
existing software hull path. Bind a single bay descriptor at entry. Use
existing hull glyphs and the bounded module lookup, leaving islands, broadside
shots and row backing coherent. Award once when the full live ship crosses
the valid bay exit, after normal damage arbitration and without clearing
cooldown. Update HULL using the current publisher only when health changes.
Suggested default is +2 of 10 HULL units, capped at 10. No score or extra life.
[Capital phase C](../../src/c/lifecycle.c#L754) ·
[L2 lookup fill](../../src/c/l2.c#L41) ·
[L2 contact and row publication](../../src/hybrid/l2.s#L123) ·
[shared hull contact](../../src/main.s#L9844) ·
[damage and existing HUD path](../../src/main.s#L8382)

| Charge | Basis and padded ceiling |
|---|---|
| L2 veneers and call-site space | G 20 → **24 B** after same-width retargets. A resident port of the audit's 48–96 B would reserve 58–116 B before overlay code. |
| Slot F dock | AN audit engine 160–320 and state 16–32 → **384 code + 39 state B** combined upper allocation. Reserve **48 additional B** (G 40 → 48) for the optional 36-B island recipe C selection and cold copy through ASM, counted in the same slot. Max **471/512**, 41 B free. |
| Level data | G **6 B** dock descriptor. In off-level and legacy data zero means absent. |
| Frame delta | G **500 → 600 cycles** in a bay frame, including geometry, contact, one award and HUD publish. Other capital frames should skip cheaply. No new frame work outside capital, except a shared dispatch allowance where measured. |

### Asteroid bonus

Use a SPACE subtype/flag in sector 0 with zero waves, sparse existing debris
and 1–4 authored records. Use a checked 3-byte threshold/HPOS/type record for
each pickup, in increasing order. Bounds and a minimum gap ensure at most one
visible capsule and one candidate examined per tick. At the current EASY
rate, a capsule traverses 216 scanlines at 8/20 scanline per tick, about
540 active ticks (IC), plus 30 pending ticks. For an unmodified lifetime
allow **684 ticks** between opportunities (IC with reserve) or use a
bounded, explicitly tested shorter scripted exposure. Tie the gap check to
active ticks at the fastest applicable world rate. Keep the P3/M3 slot,
clear pending/active scripted objects on exit, and suppress random drops and
LIFE injection for this subtype only. Exclude the bonus subtype from the
compiler's last ordinary SPACE marker. C chooses the due record and advances
its cursor. ASM admits, moves, collides and clears through the existing slot.
Recommend score pickups with a single existing visual treatment. A missed
pickup expires without holding the sector open. Preserve the active booster
and score carried by M4. Arm on the first checked world tick after bank
publication. Reset or retain the cursor across death so already consumed
records cannot be replayed. Preserve the cursor on pause.
[SectorDef and hazard bits](../../src/c/director.c#L92) ·
[sector entry](../../src/c/director.c#L392) ·
[level compiler arrays](../../scripts/level-compiler.mjs#L58) ·
[M4 carry](../../src/c/campaign.c#L36) ·
[capsule collect and admission](../../src/main.s#L10455) ·
[LIFE policy](../../src/c/life-capsule.c)

- L2 veneers **20 → 24 B** (G). Fighter extension **130 → 156 B** (AN from
  the L2 plan's 128-B forecast with bounded progression, 4 B state included).
  Data **12 B** fixed reservation. Worst delta **180 → 216 cycles** (G) on
  an admission or award frame, with existing PMG publication reused. No
  per-frame scan of a list. No separate read from the level start beyond the
  shared fighter extension.

### Weapon roles and longer timers

C supplies the damage or matchup rule after confirmed hit. ASM keeps
collision detection, projectile slot ownership, credit and feedback. Use
Rapid as the armour matchup, Spread for evasive Light formations and Shield
to survive dangerous Heavy fire and contact. Price a bounded +1 damage to
the named armoured matchup for Rapid and a single matched bonus on the
existing Spread/Light hit path if owner play needs an explicit advantage.
Shield already covers rams and lethal contact through the canonical gate.
Keep existing protection and shot count. Use a fixed spawn-time tag in
an existing shot flag whose ownership is verified if a hit can outlive a pickup change. Require
an explicit lifetime check for that bit. The visual-only fallback keeps
Spread's wider coverage, Rapid's rate and Shield protection with one
offensive matchup bonus. Keep boss-module damage, LANCE and LIFE paths
outside this rule. An optional Light escort in a boss uses its current hit
rule and may pay only the couple of guard instructions verified by replay.
[Heavy projectile hit and queue](../../src/main.s#L4229) ·
[damage resolution](../../src/main.s#L5491) ·
[Light hit kernel](../../src/hybrid/light-kernel.s#L156) ·
[boss module hit](../../src/hybrid/boss.s#L614)

- Fighter extension **180 → 216 B** (AN from the capsule/roles audit, includes
  role policy, table, veneers and spare tag bookkeeping). Charge up to
  **26 IC per confirmed projectile hit × 5 × 1.2 = 156 cycles**, with all
  misses keeping the existing fast path. Confirm registers, page crossings,
  source credit, no double kill and the complete five-shot bound in the
  linked ABI. A target-specific rule that requires per-slot scans does not
  fit this envelope.
- Duration candidate **600/600/300 active frames** for Rapid/Spread/Shield
  (12/12/6 seconds, each 20% over 500/500/250). The 16-bit timer loads
  need no new code. Both display paths need changes. At 600, the Rapid/Spread
  midpoint becomes 300 and the current high-byte path only handles the
  first threshold. At 300, Shield's low-byte-only meter can blink or step
  incorrectly above 255. Use a retarget into a small 16-bit threshold
  routine, already charged inside the 216-B fighter extension. Budget
  **25 → 30 B** (G) within that allocation and **16 → 20 cycles** (IC budget)
  per active HUD tick including the dispatch delta. Update the generator's
  duration pins and both HUD threshold contracts. Verify each decrement
  and blink across 256, same-type refresh, replacement, death, pause,
  carry and expiry.
  [Boot-generated constants](../../scripts/fighter-weapons.mjs#L345) ·
  [HUD assertions](../../src/main.s#L680) ·
  [collection and timer](../../src/main.s#L10508) ·
  [Shield gauge thresholds](../../src/main.s#L11663)

### Demo

Leave the checked 11-sector menu run unchanged in length. Put the idle
entry and cold handoff in its 104-B tail (`$1118–$117F`). On main-menu idle
(after the initial poll), load a separate checked seven-sector demo module
in `$7810–$7B8F`, then hand it its deterministic input stream on the
gameplay frame token. Budget **70 → 84 B** menu code (G) and **740 → 888 B**
demo code, data and state (G, inside the 896-B disk window), including
bounded RLE, LEVEL 1 / NORMAL start, label, watchdog and safe return.
Use the current gameplay simulation for a short first-SPACE playback. Seed
the Director and input consistently. Read or restore the checked level, L2
and capital vectors using the existing cold logic before arming playback.
Ensure the checked summary/campaign pair for shared init/death call sites.
Reuse it on warm entry so the RAM initials table survives. Capture the
menu's options and any published rank state before demo initialization, and
keep demo-local state out of the campaign result path.
Real joystick or fresh FIRE aborts. Prevent OPTION from entering pause,
terminate before sector handoff and intercept demo death before summary,
ranking or writes. Never retain options, RNG, score, LIFE, booster or BEST
from the demo. Restore user options and original input operands, invalidate
the overlay and reload the ordinary menu. Playback ends if its visible-frame
deadline or stream endpoint is reached. On warm menu, the shared reader can
animate the summary row while the summary module is resident. Complete reads
with the display blanked and before enabling demo, then repaint. Since the
pause/summary backing shares this slot, actively prove those paths cannot
write there until demo invalidates its return vectors. A shorter recording
can use the same restore path, keep the same checked arena and preserve
the demo requirement.
[Frontend poll and input](../../src/main.s#L1718) ·
[menu re-entry](../../src/main.s#L1993) ·
[main loop, pause and input](../../src/main.s#L2808) ·
[per-sector animation call](../../src/hybrid/sector-reader.s#L625) ·
[shared scratch lifetimes](../memory-map.md#generated-map--from-the-build)

Charge **120 → 144 cycles** (G) for the busiest demo frame, including live
abort polling and RLE refill. Reserve **20 → 24 cycles** (G) for the dormant
input path where unavoidable; aim for same-width operands patched only
while a checked demo is active, with zero shared gameplay overhead. Keep
demo glyphs within the established HUD or use existing cells, with no
display-list, DLI, PMG or palette growth.

## Byte and record ledger

Current sizes are measured from the link and manifest. Future charges are
padded budgets. DFMC numbers below use zero-based manifest indices.

| RAM / transport owner | Measured baseline | M6 charge and remaining |
|---|---:|---|
| Content `$1180–$18FF` / disk 265–279 | 1,906/1,920 B | +0, **14 B** |
| Reader `$A000–$A5FF` / DFMC #9 | 1,534/1,536 raw, 1,384/1,387 packed | +0, **2 raw / 3 packed** |
| Arena / DFMC #6 | 830/832 raw, 702/747 packed | +0, **2 raw / 45 packed** |
| Director window `$AE00–$B8FA` / DFMC #7 | 2,437/2,811 raw, 1,987/2,027 packed | allow **36 raw / 40 packed** for split hooks, **338 raw / 0 packed** in the conservative case. No use of `$B8FB–$B8FF` or the lance. |
| Director high `$9D75–$9FF9` / DFMC #10 | 324/645 raw, 289/363 packed, 3 sectors | +72/+72, **249 raw / 2 packed** with allowance. Keep entry at `$9D75`. |
| MAIN / Light composite DFMC #8 | Light 1,196/1,213 raw, 1,036/1,131 packed | same-width retargets, **17 raw / 95 packed** Light. Cadence/duration substitutions may move packed sizes elsewhere and require build verification. |
| L2 `$1900–$1EFF` / disk 251–264 | 1,457/1,536 B | +48 B veneers, **31 B**. Extra cold fallback shares this remainder. Full wire run stays at 14 sectors. |
| L2 post-1.0 reserve `$1F00–$1FFF` | **256 protected B**, all zero in baseline L2 wire image | +0. Fighter/capital linker and build gates enforce this policy. Boss D and death wings legitimately occupy these addresses in other phases. |
| Campaign `$5C00–$5DFF` / disk 628–631 | 256 B A and 209 B committed to B in the plan | **465/512 provisioned**, **47 B** without M6 spend. Older 70 B estimate used 233 B for A. |
| Summary `$0500–$0BFF` / disk 584–597 | 1,792/1,792 B | same-width call retarget, **0 B** |
| Fighter extension `$5A78–$5BFF` | 392 B contiguous STARFIELD tail | roles 216 + bonus 156 = **372 B**. A 384-B read leaves **12 B inside the image + 8 B outside**. Boot staging must be dead before install. |
| Capital dock / boss F `$5200–$53FF` | 512 B phased, boss owns it from entry through death | max 471/512, **41 B** in dock phase. Zero boss F growth. |
| Menu / demo | 1,304/1,408 B menu, 960 B shared backing | menu +84 = **20 B** free. Demo 888/896 plus 64 B past the loaded run up to pause's end. |
| Level image / per-level | 16/16 sectors, LevelDef up to 10 sectors and 20 waves | +0 sectors. Use the island page's `$AD46–$AD7F` 58-B gap for dock 6 + bonus 12 + optional M7 recipe 36 = **54 B**, plus **4 B** for format flags or future data. Existing span and lookup limits stay. |

The other DFMC records have a zero-growth target. These are their packed
payloads and remaining envelope space after M6 at the stated allowance.

| Record | Sectors | Payload / cap | Remaining |
|---|---:|---:|---:|
| #0 Broadside | 44 | 5,594 / 5,611 | 17 B |
| #1 Pickup/collision | 10 | 1,202 / 1,259 | 57 B |
| #2 Director ABI | 1 | 105 / 107 | 2 B |
| #3 Low C/glue | 4 | 444 / 491 | 47 B |
| #4 Extension staging | 7 | 753 / 875 | 122 B |
| #5 Director pre | 1 | 23 / 107 | 84 B |

The initial 101 sectors have a zero-growth target. The manifest's
75-B pickup cold/staging margin measures a different cap. Reserve no new
initial packed bytes. Transport remains **101 + 112 = 213 sectors**, 11/11
records. Current initial content is 12,865 B in a 12,928-B wrapped block.
The old 7,194-B BASIC region figure includes current reader, level buffer and
overlay claims. The 379-B manifest tail includes five protected bytes.
[Generated memory map](../memory-map.md#generated-map--from-the-build) ·
[L2 linker guard](../../src/hybrid/l2.s#L452) ·
[L2 build limit](../../scripts/build.mjs#L2955) ·
[Owner reserve, §§BW.7 and BY](../owner-decisions-2026-09-11.md#by-l2-island-contact-correctness-budget-2026-10-26)

### Disk and SIO

Measured disk is **1,040 × 128 B**, all 12 × 16 level sectors already
allocated. The manifest's 507 is nominal unused **transport** against 720,
before other claims. Baseline sectors **214–239** are physically empty
and outside active disk reservations. Propose a new checked reservation
**224–237**, leaving **214–223 and 238–239** unused. Lock its boundary
against boot growth, menu 240–250, L2 251–264 and content 265–279. This uses
space within the nominal disk limit. If the owner needs to retain the whole
boot-growth range, the existing 1,040-sector image has room from 752 onward.
The 752–1040 range contains 289 sectors outside the death reservation.
That alternative requires a deliberate build reservation, SIO2SD compatibility
probe and an overlap gate because the current expanded-tail exception is for
boss breakup. Carrying the full sector high byte would add about **10 B**
(G with reserve) to the compact loader and descriptors. The present packed
allowance would then need reclaim or the phase-local fallback.

Direct-SIO model rates from the M4 A and M5 references are approximately
3.8 host frames/read sector (measured analogy: +15 for four reads, 60 frames
for a 16-sector level). Use **4.56 frames/sector** plus one frame for transition
publication per added run, rounded up. These are PAL host-frame budgets for
healthy reads. Existing bounded retries remain. SIO2SD and a real 1050 need
their own observed elapsed times.

| Post-menu run | Sectors | Load cost (AN, incl. reserve) |
|---|---|---:|
| Fighter extension, roles then bonus | 224–226 | **+15 frames** per checked level install (0.30 s) |
| Repair dock and optional island recipe support | 227–230 | **+20 frames** when used (0.40 s). With extension **+35** (0.70 s) on an eligible level load. |
| Demo code/stream | 231–237 | **+33 frames** (0.66 s) on idle. A conservative cold/warm union also allows 16 level + 14 L2 + 15 content + 3 extension + 16 slot A restore + 14 summary + 4 campaign sectors. Allow **414 host frames** for up to 89 total sectors including the demo run and per-run publication. Cold summary install and warm slot-A restore need not coincide. Load a dock run only if later demo scope asks for it. The normal frontend poll comes first. |

Additional boot reads **0**, boss-entry reads **0**. Cold frontend is still
**1,401 on the M4 observer and 1,402 on the fresh stock monitor / 1,402 maximum**. Extra decompression or idle
branches can move the poll within that one-frame margin with identical
sector counts. Any new boot sector has historically cost **5–6 frames** and
requires compensating measured savings. Do not spend it on these features.
[M4 early and warm timing](m4-campaign.md#timing-and-later-milestones) ·
[M5 SIO model](m5-loading-boss.md) ·
[Disk checks](../../scripts/build.mjs#L4194)

### Frame forecast

| Path | Screening composition | Hard margin |
|---|---:|---:|
| Spread NORMAL | 30,465 + 156 roles + 20 HUD + 24 dormant demo = **30,665** | 1,903 |
| Capital-960 NORMAL brake / dock | 31,161 + 600 dock + 156 roles + 20 HUD + 24 dormant demo = **31,961** | 607 |
| Dense OPEN / roles | 32,192 + 156 roles + 20 HUD + 24 dormant demo = **32,392** | 176 |
| Bonus/first installed sector | 27,437 first installed control, **32,452** screening bound from 32,192 + 216 bonus + 20 HUD + 24 dormant demo | 116 |
| Demo | 32,192 + 156 roles + 20 HUD + 144 demo = **32,512** | **56** |

The bonus uses the dense OPEN peak as a conservative reference even though
its authored route suppresses ordinary waves. Dock and bonus are disjoint,
and the demo ends before capital. These compositions indicate where to
measure, including co-occurrence of maximum hit load with music-row
publication, dock contact on a row commit, bonus award at expiry and demo
RLE refill. Invoke the existing two registered quick capital routes after
each relevant change and the EASY four-Light control for weapon-role work.
A sampled route above the target needs a report and a focused attribution.
Only a measured hard-gate breach sets the frame STOP.

## M7 capacity and freeze boundary

The required content baseline survives within the 12 allocated images.
M6 spends **14 global sectors**, **384 B** of the 392-B relocation span,
**48 B** of usable L2 and up to **36 raw / 40 packed** in the Director
window. M7 retains all its level sectors and boss region partitions, 31 B
usable L2 and the 256 B protected reserve. At the planned upper packed
allowance, the window and high C record have **0 and 2 packed bytes** even
with 338 and 249 raw B. Consequently M7 content should be data-only using
the authored capabilities below. An optional additional wave page would
still need **24 sectors** for 12 levels, about **48 Director B** per the
earlier padded estimate, and a new run/compressed representation because
the level buffer lacks **256 B** and the normal in-boot window has no packed
room at this allowance.

| M7 content | Available mechanism and limit |
|---|---|
| Longer capitals | Existing 16-bit coordinate and 8-row modules cover **288–960 rows**. Keep recipes and wave/sector budgets, recheck the long brake route. A 961+ row request needs a separate system decision. |
| More island designs | Three existing 36-B recipes and 7 shared span records per image. Reserve one 36-B recipe per level, with M6 install support to substitute for one of the three before capital admission. That allows an extra design across levels with existing glyph roles and no standing cost. Live fourth recipe or eight unique spans is beyond this ledger. Try different layouts, reuse span sets or vary the substituted recipe per level before asking for a new format. |
| Asteroid sector | Existing debris and zero-wave authoring plus the M6 pickup descriptor. Keep at most one capsule and bound duration. Author post-boss routes in existing images. Minefield remains post-1.0. |
| Boss variants | Existing scalar fields for HP, bonus and laser timings/damage subject to compiler and stress budgets. Preserve all boss code, F and charset allocations. Per-level topology/art is outside §BU.6. |

The prior 352-B STARFIELD relocation lever shrinks to 8 unclaimed contiguous
bytes outside the new image, a **344-B shortfall** for that lever. Recover it
by moving the fighter extension to a proven phase-dead range or by breaking
it into narrower phase runs with additional checked loads. Code compression
can restore packed-record headroom and cannot create RAM. Weakest-scope
cuts are optional visual embellishment and additional matchups, compact
RLE and reuse of hull glyphs. Keep the dock, timed-role choice, bonus run and
demo. Keep K1 separate if required. Its historical estimate is **180 window
B, 12 initial packed B and 48 hot cycles** (already padded). Raw window
space exists after this plan. Without reclaim, it has **no provisioned packed
window room**. On the 32,512 demo sensitivity, a coincident +48 gives
**32,560**, just 8 hard cycles. Prefer separate overlay or reuse of existing
timed-role policy and a separate measured checkpoint before allocating it.
[Island layout](../../scripts/l2-islands.mjs#L8) ·
[Capital range](../../scripts/capital-hulls.mjs#L28) ·
[M4 and M7 resource forecast](m4-campaign.md#timing-and-later-milestones)

## Sessions, gates and owner smoke

Each branch yields a normal gated ATR under `build/<variant>/`, focused
proof and a local commit. An intermediate branch preserves the existing
ordinary game on levels without the new data. Update player-facing documentation in English and Polish when
the sessions change its gameplay rules. Freeze only after all four feature
paths and the reserve check have owner review.

| Order and branch | Deliverable | Focused assertions and owner smoke |
|---|---|---|
| 1 · `feat/m6-weapon-roles` | Fixed checked loader and fighter extension for the current campaign. Role table, timer constants and current HUD. | Linked five-hit bound and matrix by target, damage/credit exact once, timer rollover and HUD quarter transitions, pause/death/carry, cold poll and damaged extension, Spread NORMAL and capital-960 plus four-Light EASY. Owner plays Rapid vs armour, Spread vs Lights and Shield in Heavy contact, then a boss. |
| 2 · `feat/m6-asteroid-bonus` | Sector-0 schema and sequence using P3/M3. One positive test route as data, remaining campaign stays data-compatible. | Reject unordered, too-close, out-of-bounds and non-first records. Replay boss→results→next-level-first-frame, seeded pickups and exits, no ordinary waves or LIFE, no duplicate after death, carry and finale. Owner flies through twice, misses some on purpose and pauses during an active pickup. |
| 3 · `feat/m6-repair-dock` | L2 recessed bay, optional recipe substitution, checked slot F reuse. | Geometry/contact agreement at module/scroll seams and high/low HPOS, brush vs full traversal, repair/clamp exactly once, hull/capsule backing, 288 and 960 routes with brake and all difficulties, no dock path in boss/death, restore after summary. Owner compares empty bays, glancing entry, a full repair pass and boss→next-level restart on SIO2SD. |
| 4 · `feat/m6-attract` | Checked menu-triggered deterministic demo and restoration. Freeze check on L2 reserve and complete M7 schema. | Cold/hot menu, real input on every transition, truncated/corrupt stream and wrong disk, no PUT/rank/carry, death/watchdog abort, pause/summary backing lifetime, fresh FIRE to real START, PAL and cold poll. Owner watches an unattended cycle, aborts with stick and FIRE, and starts a normal game without a reset. |

Use focused linked tests built on `boss-claim`, `sector-reader`,
`level-compiler`, `weapon-pickup-*`, `sector-flow`, `overlay-slot`,
`menu-raster` and `boss-death`. Candidate trace clauses should assert
validity before entry and disarm before overwrite, checked-read failure
before execution, no missed frame or unexpected VBI/DLI, raster backing
ownership and the exact scenario effects above. The demo has a zero-PUT
clause. Do not weaken existing clauses. At implementation checkpoints apply
the repository's full `npm test` A/B/C rule against main by test name and
first failing assertion. A/B/C here does not describe the current
planning-only run. Full native matrix, boss stress matrix, release trace and
strict release are milestone work.

**Hard STOP** for a measured frame **>32,568**, byte/disk overflow, behaviour
regression, or a new non-recorded failure after the repository's approved
stale-expectation and harness corrections. Preserve computed build gates
including the 1,402 cold-frontend and 350 boss-entry build/observer acceptance
limits. An exploratory build outside either timing envelope triggers the
same-scope recovery below before delivery. Treat per-feature CPU budgets and
31,501–32,568 measured frames as report-only. Apply reversible fallbacks in
the order below. Owner choices that change gameplay or reserve policy remain
explicit decisions.

- **Packed space or frontend miss.** Repack, retain byte-neutral call-site
  retargets, and split the cold loader between the L2/menu checked runs as
  space permits. Accept only after a fresh matched real-SIO measurement.
- **Dock cost.** Keep the open bay and use one fixed recess width and a
  single descriptor. Reuse the existing atlas, suppress extra feedback and
  move optional island-copy code to the cold half of the same module.
- **Bonus or roles cost.** Use one bounded three-pickup score sequence through
  the current slot and simplify the damage table to one offensive special
  case plus the existing Spread/Shield behavior, subject to owner matchup
  choice. Preserve a capsule choice and a longer duration.
- **Demo cost.** Shorten the deterministic playback and compact the stream.
  Restrict playback to first SPACE with a clean return. Cold read failures
  keep manual play available. Keep the attract entry.

## Owner decisions for implementation

1. Approve the **256 B post-1.0 reserve intact**, the checked phase slots and
   **224–237** post-menu disk reservation. Recommend this layout. The
   alternative expanded-tail reservation preserves 14 sectors of the nominal
   boot-growth range and requires a new media gate. The current boot time
   cannot spend a whole extra sector under either arrangement.
2. Confirm **timed roles as the freeze deliverable**, versus adding N/U's
   permanent level. Recommend timed roles now and 600/600/300 as a bounded
   owner-smoke starting point. Dedicated K1 requires a separate overlay or
   packed reclaim and a new damage/visual policy decision.
3. Approve the minimal player-facing rules: **one +2 HULL repair** per bay
   pass and **score pickups** in the bonus run. A full repair can use the
   same capped setter. A bonus that awards LIFE or a booster adds policy
   cases and carry tests and requires confirming LIFE's once-per-level rule.
   M8 tunes the reward values after the owner accepts the mechanics.
4. Approve **first-SPACE demo only** and one replaceable island recipe per
   level. Extra demo phases would require pause/summary/boss-safe playback
   storage. A concurrent fourth island recipe is 36 B more recipe storage
   plus lookup/tag changes. The planned per-level allowance has only 4 B
   unassigned.

Marcin, plan rezerwuje osobne nakładki dla doku, bonusów, ról broni i dema.
Chronione 256 B modułu L2 pozostaje do prac po 1.0, a M7 zachowuje pełne
obrazy poziomów. Próba pakowania mieści wspólny loader w obecnym rekordzie,
ale po wdrożeniu trzeba zmierzyć start z ATR i najcięższe klatki. Do decyzji
pozostaje przede wszystkim zakres stałego poziomu broni K1.
