# M4 campaign loop for v0.5.0

**OWNER REVIEW CANDIDATE · 2026-11-18 · baseline `48996f9`.** Two implementation
sessions deliver twelve playable campaign positions, each ending in a boss.
M4 covers progression, state transfer, results, initials and the inter-region
hook. M7 authors the level content. M8 owns pacing and the EASY completion
target. The v0.4.0 release ATR ships level 1. Level 2 and alternate
bosses use debug routes. [Release notes](../releases/v0.4.0.md)

## 1. Owner decisions in implementation order

| Question | Recommended answer and cost |
| --- | --- |
| **1. Confirm the region order.** | Keep the existing Blockade Breaker → Void Citadel → Siege Spine → Bastion order, with R1 → R4 capital styles and summary art. AX 1 already binds the boss order to `[1,4,3,2]`. Confirmation costs 0 resident B and no boss retuning. A change alters boss/laser-tier pairings, banner and palette checks, and requires a new curve audit. |
| **2. Where should the player restart?** | Keep GAME OVER → FIRE → menu → New Game at level 1 with three lives. Treat decision L's RAM-only furthest-level select as a separate owner-scoped increment. The existing footer says CONTINUE and already means return to menu. If L is required in v0.5.0, the old 132 B estimate is a starting point before a fresh menu/boot fit check. A restart feature also needs a separate score eligibility rule. |
| **3. Confirm inter-level carry and the prompt.** | Carry score, lives and the active booster's type and remaining gameplay ticks. Rebuild the ship at full HULL using the current start path and award K's extra life after 3/5/7/9/11, capped at 8 like LIFE capsules. After the completed-level summary's FIRE, show existing loading progress and start the next level when ready. Preserve the cold START GAME prompt. A second between-level press can reuse the existing wait. Setting a different HULL policy costs roughly 1 B state and 8–12 B code with reserve. |
| **4. How wide should a campaign score be for testers?** | Preserve the existing four significant packed BCD digits and stable ranking for v0.5.0. The score wraps at 10,000 today and repeated levels make wrap a credible tester issue. Use a four-digit modular level delta for BEST. If a campaign-wide monotonic score is required, authorize an explicit scoring increment before initials. Five or six significant digits add at least 12 B live/table RAM for a third BCD byte across ten entries, live score and its carry, plus changes to each award path and the HUD, summary and menu formats. That code and frame cost needs its own linked measurement. |
| **5. Confirm the initials and finale UI.** | Three joystick-entered A–Z initials for a qualifying nonzero run, including final success and GAME OVER. Use the existing final-summary prompt row and Game Over footer, with rank and score visible; FIRE confirms each letter and a fresh press returns to the menu. Keep the RAM Top Scores table and the existing checked disk BEST as separate records. Section 4 prices this in the campaign overlay. An animated ending or persisted initials requires scope and testing beyond this plan. |

The LIFE award is documented under K. AC and BU.7 fix the transport reader at
16 IDs, with 12 campaign levels and three levels per region. Decision M specifies RAM-only
Top Scores. Decision P allows a simple completion message. The historical M5
line mentioning high scores on disk conflates that table with the separate
per-level BEST record. Keep the existing disk-write target at sector 599.
[Game design, decisions K–P](../game-design.md#campaign-progression-and-screens--owner-decisions-e-p-2026-09-20),
[boss-order asset](../../assets/graphics/boss-regions/order.json),
[owner journal AC and BU.7](../owner-decisions-2026-09-11.md#bu7-campaign-shape),
[current LIFE cap](m6-void-lance.md#8-stage-2--the-1-life-capsule-as-built-2026-10-22).

## 2. As-built inventory at `48996f9`

| Contract | Current path and owner |
| --- | --- |
| Menu → level | START GAME crosses the fixed reader vector `$A000`. The reader blanks DMA/PMG/NMI and audio, resets the zero-page stats and loads the summary module once per session. Retail requests ID 1. The summary reads art, restores A if overlaid, reads BEST, reads/validates the image (tail then head), loads checked L2 and starts music. The gameplay start rebuilds render state, clears the live score and pickups and sets three lives/full HULL in capital init. Restore carry **after** capital init, before the first HUD and gameplay frame. [Reader](../../src/hybrid/sector-reader.s#L241), [summary start](../../src/hybrid/level-summary.s#L110), [start/initializers](../../src/main.s#L2715), [score reset](../../src/main.s#L3427), [lives and hull reset](../../src/main.s#L8279) |
| Director → boss → level end | The terminal BOSS sector raises `FLAG_BOSS_DUE`. The drained fighter handoff disarms L2 and invalidates the level-buffer magic, retaining the ID. The entry selects the region from the ID, loads checked boss runs, and uses an existing controller plus the region's data and signature overlay. Defeat goes through checked breakup, restores the font and jumps into the reader level end. That entry resets the stack, disarms L2, runs the summary, inserts one score and jumps to menu. The separate no-boss COMPLETE path has a 50-frame hold. [Director](../../src/c/director.c#L415), [C/ASM handoff](../../src/hybrid/c-asm-abi.s#L606), [boss read](../../src/main.s#L13510), [death exit](../../src/hybrid/boss-death.s#L304), [level end](../../src/hybrid/sector-reader.s#L294), [no-boss hold](../../src/hybrid/sector-reader.s#L945) |
| GAME OVER and current score | Following the final death, the game inserts the score once and transitions to GAME OVER. FIRE returns to the menu. The ten two-byte BCD scores at `$4EEA–$4EFD` are cleared on cold start. Equal scores remain in arrival order. No initials input or initials table exists. QUIT goes directly to menu and awards no entry. Preserve the existing death/quit precedence, including death inside a boss. [Death and insertion](../../src/main.s#L8301), [score ranking](../../src/main.s#L5582), [frontend input](../../src/main.s#L1859), [cold clear](../../src/main.s#L11818) |
| Summary and BEST | The `$0500` module uses screen `$4000` and its own ANTIC lists and frontend charset. It shows score, kills, accuracy, time, lives lost, bonus, grade and BEST, with a 150-frame minimum and fresh FIRE. It currently computes lives lost from the initial three and uses the live whole-game score for BEST. Sector 599 already has twelve four-byte grade/score slots, a separate field reserved for scores and safe write/read-back. Require the wire check, identity read of 598 and existing refusal semantics. [Stats and prompt](../../src/hybrid/level-summary.s#L186), [BEST update](../../src/hybrid/level-summary.s#L595), [record slots and identity](../../src/hybrid/level-summary.s#L742), [display lists](../../src/hybrid/level-summary.s#L1051) |
| Level format and addresses | `LEVEL_MAX_ID=16` exists separately in the reader and build. The 48-B directory has 16 triples and a zero count for absent IDs. The linked V1 image is **16 sectors / 2,048 B**. The older budget priced 13 before the islands page. Its 8-B `VS` header carries version, ID, count, little-endian payload length and core sector. Sectors 1–5 contain header/music at `$A600`; 6–8 carry hull; 9–10 core `$AA00`; 11–12 payload `$AB00`; 13–14 geometry `$AC00`; 15–16 islands `$AD00`. Core holds up to 10 sectors and 20 WaveDefs. The path block holds 8×12 B. Integrity is per-wire checksum, header and checked fold over the tail-first read. The 16-sector image leaves zero whole sectors in `LEVEL_BUFFER`. [Reader lookup](../../src/hybrid/sector-reader.s#L1151), [level builder](../../scripts/build.mjs#L1287), [compiler](../../scripts/level-compiler.mjs), [authoring](../level-authoring.md) |
| State lifetime | Per-run score `$8D–$8E`, lives/lifecycle `$4EAB/$4EAA`, HULL `$4E5D`, boost type/remaining time in the entity arrays `$8016/$8032/$802E`. Per-level stat counters `$AC–$B5`, active clock `$4FF8–$4FF9`, Director/slot state and image are reinitialized. The LIFE per-level spawn latch and VOID LANCE charge restart on their existing phase boundaries. Checked content `$1180–$18FF` and L2 `$1900–$1FFF` are fighter/capital-only and are overwritten in boss/death phases. [Memory map](../memory-map.md), [summary ABI](../../src/hybrid/level-summary-abi.inc), [boost timer](../../src/main.s#L10544), [L2 close/guard](../../src/hybrid/l2-lifetime.s#L6) |
| Region identity | Summary and boss use three levels per region. The build currently uses 16 as the divisor base for capital style, yielding four levels per style, and steel `$88` on 1–8 and `$84` on 9–16. Boss lasers retain their separate four-level tier mapping (1–4 / 5–8 / 9–12). Regional M3 enemy recipes are M7 authoring guidance. The only authored alternative is level 2, which has no terminal boss. [Build mapping](../../scripts/build.mjs#L579), [summary art](../../src/hybrid/level-summary.s#L480), [M3 recipes](m3-regional-recipes.md), [boss tiers and order](boss-order-scale.md#4-audit--what-ties-a-boss-to-a-region-fileline), [Director authoring plan](director-4.6.md) |

### Verified starting limits

| Resource | MEASURED or source limit |
| --- | --- |
| PAL | 31,500 target, **32,568 hard**, 35,568 physical. Existing DMA-on peaks Spread NORMAL 30,465, capital-960 NORMAL 31,161 braking/31,156 flight, all ordinary 32,224, boss-death 29,537. Worst boss entry 344/350 host frames. The manifest's 32,500 is a different computed CPU threshold. |
| Director window | 2,437 B at `$AE00–$B784`. 374 usable to `$B8FA`. The manifest's 379 also includes the 5-B `$B8FB–$B8FF` reserve. Lance owns the next 768 B through `$BBFF`. |
| Checked homes | **Content 1,906/1,920, 14 B free** (handoff 1,863/1,920 is the earlier M3 link). L2 1,457/1,536 usable, 79 free, plus 256 protected. C arena 830/832; Director high 324/645 with 321 free. |
| Boot/reader | DFMC 11/11. Initial content 12,865 B in 101 sectors, 112 extension sectors, 213 total. Reader 1,512/1,536 raw. Summary module 1,792/1,792 including its existing pins. Real-SIO frontend 1,401/1,402 on bound v0.4.0 evidence. |
| Disk | Physical ATR is **1040×128 B** plus header, with boss death at 720–743. Reservations stay fixed. Audited occupied runs total 523 sectors at baseline; 517 physically unoccupied, including holes in reserved runs and the expanded tail. The manifest separately reports 507 unused boot-transport sectors against its nominal 720-sector base. |

Build checks used the linked manifest/map from the rebuilt ATR. Gate sources
and prior exact-ATR native evidence are retained in the repository.
[PAL thresholds](../../scripts/pal-timing-audit.mjs#L30),
[generated map](../memory-map.md#generated-map--from-the-build),
[v0.4.0 gate evidence](../diagnostics/v040-milestone/report.md#global-worst-frames),
[boot/SIO evidence](../diagnostics/v040-milestone/boot-final.json).

## 3. Campaign data and transaction

Use one build-owned campaign definition. The proposed `campaign.json` has
`regions[]` in route order and `levels[]` with logical ID, region key and
level-source reference. Each of four region records selects one existing
capital style, summary-art index, boss asset key and optional M7 recipe
reference. The existing boss order supplies the initial boss mapping. Emit
the resolved table to the manifest and populate the first twelve reader
triples and folds. Preserve `LEVEL_MAX_ID=16`, the 48-B reader directory and
the zero-count entries for IDs 13–16, per AC and BU.7. Generate one shared
`LEVELS_PER_REGION=3` constant for the build and ca65 callers that select
region, hull style, summary art or steel. Keep the independent four-level
laser tier. Encode steel in the existing hull byte and derive the contiguous
three-level group from the checked ID, keeping the V1 header byte layout.
Region keys are build identifiers.

| Campaign IDs | Region constant | Image runs (start sectors) | Placeholder source and resolved boss |
| --- | --- | --- | --- |
| 1, 2, 3 | R1 / style R1 / art 1 / steel `$88` | 320, 336, 352 | Level 01 → Blockade Breaker (asset 1) |
| 4, 5, 6 | R2 / style R2 / art 2 / steel `$88` | 368, 384, 400 | Level 01 → Void Citadel (asset 4) |
| 7, 8, 9 | R3 / style R3 / art 3 / steel `$84` | 416, 432, 448 | Level 01 → Siege Spine (asset 3) |
| 10, 11, 12 | R4 / style R4 / art 4 / steel `$84` | 464, 480, 496 | Level 01 → Bastion (asset 2) |

Keep retail level 1's waves, layout and boss unchanged. Compile the same
authored source for each placeholder, stamp the logical ID, region hull and
steel, and validate its existing one-Light escort and boss payload against the
resolved region. Each slot gets its own checked 16-sector image. Keep the
existing authentic level-2 and boss shortcuts as isolated debug disks with
their own effective ID and start-sector behavior. Require dense IDs, four
ordered groups of exactly three, one terminal boss per retail image, correct
escort pairing, nonoverlapping reservations and valid folds. M7 swaps source
references and authors region recipes under these contracts.
[Build directory and pairing](../../scripts/build.mjs#L1377),
[packed level validation](../../scripts/level-compiler.mjs#L990),
[boss escort validation](../../scripts/boss-assets.mjs#L313).

1. On cold START, load and verify the supplemental campaign module after the
   existing summary code load. Mark both resident only after both checks pass.
   New Game sets the active ID from the selected route and resets run state;
   statistics and checked reads retain the reader's existing entry points.
2. On boss defeat, show and save the completed level using the current level
   ID **before** touching its image. Expose the per-level score delta using
   packed BCD subtraction from the entering score. Keep campaign total as the
   live score. Grade and BEST use the finished level's bonus and actual deaths.
   Count a life loss at the existing lethal decrement, independent of capsule
   gains or K awards.
3. After fresh FIRE, C classifies final win or advances once. For 3/6/9, call
   the same return-only minigame stub at the point where the old level is
   finished and audio/PMG have been disarmed. A level-12 finish never resolves
   a next image. Intermediate completions never insert Top Scores.
4. Reuse the checked summary START sequence for the next ID. Keep the old
   summary's mandatory minimum and guard against held FIRE. If approved in
   question 3, keep its loading picture and skip the second wait only after
   the carry path's checked reads have finished. The existing gameplay fire
   latch still requires its normal release. Read art, restore boss-patched
   settings and slot A/vectors, read BEST, then level tail/head and L2/content.
   Publish live carry and HUD/shield appearance after gameplay initialization.
5. Commit the next ID and consume the carry latch only at successful install.
   A failed disk read follows the existing failure screen with
   pending state cleared and no new gameplay calls or score entry. Invalidate
   old magic before a tail overwrite and clear it on a fold failure, so a
   retry or New Game cannot accept a mixed image through the resident-hit
   short circuit. Preserve the release/press recovery, checked reload on a
   cache hit, and the disk identity guard. RESET restores cold boot state.
6. On final win or GAME OVER, rank and insert once. B adds initials only for
   qualifying entries, with the three name bytes moved in lockstep with each
   score. Keep zero/too-low scores unranked and ties stable. Keep the completed
   level's BEST separate from the final campaign score. A pause/quit or fatal
   load error keeps its current menu/retry behavior and earns no entry.

## 4. Evidence and the placement ledger

**MEASURED (linked NMOS instruction cycles).** A disposable cc65 `-Oirs` /
ca65 / ld65 compile of six-field snapshot, K award, bounded advance and
post-init apply measured **136 code + 9 B state**, **113/80 cycles** for the
longest calls including JSR/RTS. A 6502 instruction runner exercised 153
ID/life pairs (IDs 0–16, lives 0–8). This isolates pure policy and the state
copy from C/ASM veneers and ANTIC. The complete lifecycle, error handling and
UI were outside the probe.

**MEASURED (build fit).** A disposable 12-image checked-load variant linked
the reader at **1,535 B** with the 16-entry level directory intact. It
preserves the fixed vectors and the receive/transmit loops. The L2 fold
moves `$A5E1` → `$A5E6` after the added five-byte descriptor. Entry 13 required both the
`cpx #14` reader bound and an explicit recipe for entry 13 in the existing
cold checksum dispatcher. The old fall-through treats every index above 11
as content and cannot verify a campaign module. Keep the dispatcher inside
its existing padding and give the campaign its own expected fold in the
reader. The variant links an isolated payload at `$5C00` and uses the
existing checked sector path. It keeps the initial block at 12,865 B,
**101+112=213 sectors**. Reader packed margin is **5 B** after the
probe. The module content and generated operands still affect packing.
[Reader guard](../../src/hybrid/sector-reader.s#L1044),
[dispatcher](../../src/hybrid/l2-lifetime.s#L18).

| Placement | Session A allocation | Session B allocation | After B |
| --- | ---: | ---: | --- |
| Added checked overlay at `$5C00–$5DFF` | 136 measured policy + 60 veneers/dispatch/title/hook + 25 level-delta and loss tally + 12 state = **233 B** | 140 initials/rank/shift/input + 34 UI + 35 state = **209 B** | **442/512**, 70 B headroom |
| Reader `$A000–$A5FF`, DFMC 9 | `+5` overlay descriptor, `+18` load and fold code → **1,535** | 0 raw B. Retain same-width repoints | **1 raw B**, 5 packed B in probe |
| Resident cold guards, DFMC 1 and 8 | Size-neutral L2 dispatch in existing pad (record 1 +6 packed B in probe). No added Light guard storage (entry 13 fold stays in reader) | 0 | 68 and 95 packed B spare in probe |
| Summary `$0500–$0BFF`, sectors 584–597 | 0 net, retain 16 fold entries. Same-size call/branch replacements before display-list pin `$0B58`, with veneers in the campaign module | 0 net, reuse prompt cells/entry | **1,792 B**, 14 sectors |
| Existing cold/start/death/score hooks | Same-width operand changes at `init_screen`, terminal dispatch, summary load/wait and lethal decrement. Charge at most 16 packed B growth in any touched old stream as an estimate | Top Scores renderer can reuse the existing STARFIELD insertion body after moving ranking/shift to the overlay. Keep original entry through a veneer. Final input call reuses an existing branch/dispatch site | 0 new hot code B. Relink/repack and measure. MAIN, STARFIELD and BROADSIDE are separate packing paths |
| Window / C arena / Director high / content / L2 | 0 | 0 | **374 / 2 / 321 / 14 / 79 usable B** free; L2 256 protected |
| New state inside the overlay tally above | 9 B measured policy; 2 B entering BCD score; 1 B mode/result extension | 30 B initials parallel to the old table, 3 B edit buffer, 2 B cursor/rank or reuse transients | **47 B peak provision**; 50 B score/name data total across the old 20 B and new 30 B |

All allocation rows use measured bytes or rounded estimates with at least
20% reserve on the unmeasured work. Of A's 60-B estimate, provision 29 B for
the start/end veneers, 11 B for the final text selection and 20 B for the
3/6/9 condition and stub call. Region binding reuses the existing compiled
fields with 0 guest B. The per-level summary delta and death tally use their
separate 25-B code allowance. Initials cost is an instruction-count
estimate from a bounded three-cell input loop, a ten-record scan/shift and
existing text/screen writers. Do not add a per-frame sorting pass. The old
Top Scores screen can draw blanks using its template when a score is empty,
including before the supplemental overlay ever loads. The checked overlay
uses released STARFIELD tail RAM after boot (current live segment ends at
`$5A77`. Initial ENTITY staging is dead by menu). Load once per power/RESET
session and keep the tail reserved. Link overlap and execution-trace guards
must cover boot unpack, menu, pause, boss, death and failed cold load.

| Transport/run | Baseline | A | B / after M4 |
| --- | ---: | ---: | ---: |
| Initial 101 sectors; DFMC extension 112 | 213 | 213 | 213 required. No extra boot sector |
| DFMC #1 `$8C80` pickup/guard | 1,185 / 1,259 B | 1,191 measured in probe | 10 sectors, +0 |
| DFMC #9 `$A000` reader | 1,329 / 1,387 B | 1,382 measured in probe | 11 sectors, +0 |
| DFMC #0 `$5E10` BROADSIDE and #8 `$3643` Light | 5,592 / 5,611 and 1,036 / 1,131 packed B | #8 unchanged in probe. Eventual operand deltas require repack | 44 and 9 sectors, +0 budgeted |
| Remaining DFMC #2–7 / #10 | Packed room respectively 2, 47, 122, 84, 45, 40 / 74 B | 0 | 0. Keep narrow record #2 and Director window out of this work |
| Retail level images 320–511 | 1 × 16 | **12 × 16; +176 sectors** | Full. No extra sector per image |
| Campaign module 628–631 | 0 | **2 sectors** 628–629, 233 B allowance | **4 sectors**, +2 from A. Uses all four sectors of the reserved gap |
| Summary art, BEST/identity, slot A, L2/content, boss and death runs | Existing sizes | 0 | 0. Retain their reservations |
| Whole ATR occupied | 523 of 1040 | 701 | **703 of 1040**, 337 unoccupied, including reserved holes and expanded tail |

DFMC numbers are zero-based. Every extension payload has capacity
`sectors × 128 − 21 B`. Raw post-menu overlay sector runs have 128 B per
sector. **The only increased sectors are the eleven additional level runs
and the new M4 overlay.** The 4-sector proof exercised the full B disk
reservation. The A projection deliberately uses just two sectors.

### Timing and later milestones

| Path | Existing MEASURED (PAL) | M4 projection |
| --- | ---: | ---: |
| Baseline ordinary global / Spread NORMAL / capital-960 NORMAL | 32,224 / 30,465 / 31,161 | A and B envelope **32,246 / 30,487 / 31,183**. The lethal-frame hook changes DEC to JSR/DEC/INC/RTS, +18 instruction cycles or **+22** with reserve. Ordinary gameplay and boss combat have no new per-frame polling. Measure DMA phase and page effects, including lethal frames in and out of boss combat. |
| Boss-death loop / boss entry | 29,537 / 344 host frames | Same projected bound. Wave/image reuse preserves the boss-run sizes. Measure all four boss routes at their relevant laser tiers before delivery. |
| Cold START → checked runs ready | 256 host frames, including level read 60 | Guarded four-sector probe **271**, +15 measured. A allowance +10 for two sectors (analogy with reserve); B allow +18 based on the probe. The media reads happen after the cold frontend poll. |
| Post-boss next-image load | **61** level-only and **262** to all checked runs ready | Same **61/262** on the guarded probe's distinct level-2 image. Budget **315 host frames** (262 × 1.20 rounded up) for the loading half, including slot A restore. With the results minimum, allow **465 host frames / 9.3 s**, plus player input time. |
| Final stats SIO | 7 art + 1 BEST read, optional 1 identity read, 1 PUT and 1 verify | Up to ~51 host frames under the stats-page minimum (analogy at ~3.8 frames/read, allow one slower PUT and +20%). The write-safe failures retain existing bounded retry policy. |
| Cold boot frontend | 1,401/1,402 on bound v0.4.0 real-SIO evidence | Guarded probe and control both reached the poll after **1,402 scanline-1 crossings** in the monitor's counting convention (zero delta). Retain hard 1,402 in the release observer. One more boot sector previously moved the poll by 5–6 frames. |

The local direct-SIO measurement uses plain Atari800 7.2.1 PAL 64 KB, BASIC off,
`-nopatch`. The monitor counts guest PAL scanline crossings between entry,
image-call, checked-image-loaded and wait labels. The post-boss control forces
the existing slot-A-restore flag and invalidates the image header before
invoking the real START routine. The probe then selects logical ID 2 at the
summary entry. It measures the checked read path through the summary wait
entry. The test stops before player FIRE acceptance and gameplay entry.
Read accounting is 14 summary-module sectors once, 7 art + 1 BEST, 16 image,
14 L2 + 15 content per cold image, and 16 slot A when overlaid. Real SIO2SD
latency is for the owner's smoke. [Boot reader journal](../diagnostics/v040-milestone/boot-final.json),
[prior M5 pricing](m5-loading-boss.md#48-the-level-summary-screen).

**M6/M7 budget remaining.** VOID LANCE + LIFE are already paid for in the
baseline. M4 spends four post-menu sectors and 512 B of unallocated STARFIELD
tail. That leaves **403 B total**, including a **392-B contiguous span at
`$5A78–$5BFF`**. The earlier 352-B relocation lever remains physically
possible there, with transport and lifetime validation still required.

| Later work | Forecast against the post-M4 ledger |
| --- | --- |
| M6 K1 and weapon roles | The historic reserved line is 180 window B, 12 initial packed B and ~48 hot cycles. It leaves 194 of 374 window B in RAM. Independently fit the packed payload under DFMC #7's 40-B tail through reuse, repacking or cold placement. The audit's upper 400-B scenario would exceed raw window headroom by 26 B. |
| M6 repair dock and demo | BU.8 still calls out the dock, weapon roles and demo. The audit's dock increment with shared geometry is 48–96 resident + 160–320 overlay code + 16–32 state before the M4-style reserve. With 20%, provision 58–116 / 192–384 / 20–39 B. K1 plus the reserved dock resident amount leaves 78–136 window B on the low K1 path. Budget the demo's menu overlay separately, with 15–58 B of resident hooks including reserve from the audit's 12–48 B. Source the demo stream from a separate menu-phase run or after the frontend poll to protect boot. The 628–631 gap is consumed. |
| M7 data and optional additions | Replace all 12 images in place for 0 resident B. Existing sparse debris and boss scalar variants fit current fields. The optional second WaveDef page would add 2 sectors/image and ~48 Director B under the old reserved estimate. It needs compression or a new checked run (24 sectors total). `LEVEL_BUFFER` is already full. The old second-gun estimate was +16 state, up to 48 code B and ~360 cycles on a capital frame. The ordinary measured hard margin is 344 before M4's allowance. Measure co-occurrence before pricing the final composition. |

The expanded ATR tail is a possible placement lever subject to the nominal
720-sector checks and hardware media contract. Prefer moving cold code to
checked disk runs, then compacting the directory or reused art within
their contracts, then trimming optional finale decoration. Attract mode
retains its accepted separate menu scope. Keep its code and assets out of M4.
[Historic baseline budget](budget-1.0.md#m6--boosters-scope-not-defined),
[as-built lance and LIFE](m6-void-lance.md),
[later-work audit](../audits/2026-10-23-memory-cycles.md#a5-rebased-path-to-10),
[window reserve](l1-window-levers.md),
[transport placement checks](../../scripts/build.mjs#L4095).

### Pending hardware HUD fix

The report from hardware implicates `5bc8d51`. The summary uses its own
list and CHBASE with PMG off, so each option leaves the transition overlay
design valid. Take the baseline from the owner-selected raster fix if it
lands before implementation. Keep screen geometry/pin changes in that fix
and remeasure M4 against its new results.

| Option under hardware A/B | Display-list, cycles and regression impact |
| --- | --- |
| Move the HUD one or two scanlines up | Could spend 0 new list bytes if encoded through existing blank/phase budget. Otherwise reprice list stride or a WSYNC sequence. Changes relative DLI/HUD DMA phase and possibly fence alignment. Recheck fighter, boss, death and new-game publication. Summary/game-over lists keep their own coordinates. |
| Shorten the playfield by one ANTIC mode line | May replace/remove a list mode byte and affect circular-list size, row pointers and bottom clip/shot/collision envelope. One mode row is about eight raster lines. Throughput impact depends on when DMA was charged. Refresh generated geometry and replay expectations in the raster branch. M4 uses the same install contract and no screen-line literals. |
| Disable PM DMA on the HUD line | Can leave lists byte-identical if done in existing DLIs. Budgets extra register writes/phase restores, PMG fetch savings and artifacts if latches stay live. Recheck real CRT boundaries and boss-death HUD. Summary publication still blanks DMA/PMG with the existing reader entry. |

The gameplay mode-2 opcode is at `src/main.s:5937`. Line 247 is the last
HUD scanline of the 240–247 row. The reported fault and these trade-offs are
pending the owner's hardware A/B. [Gameplay list](../../src/main.s#L5935),
[HUD and hardware-smoke notes](../STATUS.md#v040-milestone--uncommitted-release-preparation-owner-smoke-pending).

## 5. Implementation and verification

### A · `feat/m4-campaign-loop`

Build the data table, 12 placeholder runs, checked campaign overlay and C
state transfer. Use the current results panel between levels. Add a plain
campaign-complete message and the 3/6/9 stub. Use the existing unnamed rank
insertion on terminal outcomes in this checkpoint. Keep every retail and
debug route playable. Ledger is 233 B overlay, 2 post-menu sectors, reader
**+23 net** after the directory accounting, summary stays at the
current 1,792 B, 0 added boot sectors and 0 B Director/content/L2. Projected
max **32,246** with the reserved lethal-hook cost.

- Start with failing focused tests for compiled route/disk coverage, a
  1→2 transition, region boundaries 3/6/9, final 12, empty IDs 13–16, invalid
  IDs 0 and 17, and the capped K award. Exercise trace transitions from each boss plus GAME OVER/QUIT in
  fighter and boss phases, RESET and repeated New Game. Check exact lives,
  score (including BCD wrap), timed booster and publish order at the first
  next-level HUD, plus per-level statistics and BEST. Test no-fire and held
  FIRE, a short read at tail/head/checksum, corrupt overlay, cold/warm hits,
  write protection, wrong disk and missing disk. Guard against stale PMG,
  DLI, L2/content or slot A after restoration.
- Update only intentional expectations in `sector-reader.test.mjs`
  (directory and checked run coverage), `level-summary*.test.mjs`
  (new optional load, folds, advanced route), `score.test.mjs`,
  `game-over.test.mjs`, `level-compiler.test.mjs`, and hardcoded 16-ID
  hull/region expectations. Regenerate the memory map for the new overlay
  reservation. Preserve 16-ID transport bounds, reader vectors
  `$A000` onwards, `$0500/$0503/$0506`, `$0B58`, sector 599, fixed level/overlay
  homes, and 1,402/350 deadlines. Repoint the cold L2 fold `$A5E1` → `$A5E6`
  in the dispatcher and builder cross-link assertion. Relink changed directory coverage,
  image/fold tables, disk identity/ATR hashes, boot read-count pins and
  release evidence bindings. Preserve direct level and boss smoke replays
  with explicit debug terminal behavior where they intentionally return
  to menu.
- In `levelSummaryClauses`, preserve the stats and
  disk-save predicates and add distinct WIN→SUMMARY→NEXT/SUCCESS clauses.
  Replace the retail post-win menu assertion with checked install/next ID;
  preserve explicit terminal/debug and death/restart menu assertions. Add
  full sequential 12-boundary coverage with deterministic completion
  fixtures and at least one natural 1→2 run. Use extra route selectors and
  default replay samples, then refresh the complete bound evidence only
  during the release milestone. [Current level-end clauses](../../scripts/runtime-wall-trace.mjs#L1972),
  [current default completion clauses](../../scripts/runtime-wall-trace.mjs#L8350).
- Owner SIO2SD smoke after the raster decision includes cold boot with BASIC
  on/off, natural 1→2, representative 3→4/6→7/9→10 and 12→menu debug starts,
  held FIRE at both boundaries, pause/quit, last life in both phases,
  RESET during loading and write-protected BEST. Check music, region colour,
  shield/timer, score/lives and first post-load HUD on the CRT.

### B · `feat/m4-campaign-initials`

Build from the owner-smoked A checkpoint. Add the initials editor and three
letters in columns 4–6 of the existing Top Scores row (zero-based), with
finale/GAME OVER confirmation.
Overlay grows by 209 B / two post-menu sectors, up to 442 B all-in. Preserve
existing reservations and add no standing-frame CPU. Projected worst
**32,246**. Use the existing summary/game-over text rows and frontend
character set. Check initials with delayed presses and held directions.
Apply sorting/insertion in C after the name is confirmed and let ASM
publish the glyphs. Existing scores and their initials survive New Game;
cold RESET clears them together.

- Start with failing focused ranking/input tests for first/middle/last,
  ties, zero, too-low, duplicate triggers, joystick wrap and release,
  GAME OVER while overlaid, final win, cold menu before START, warm New
  Game, quit and RESET. Pin the exact three existing row-cell positions,
  per-level BEST format and the no-PUT contract for initials. Check the
  checked module's size, publication fence, chip/register state and
  initial read-count delta. Extend final-win and GAME OVER replay assertions
  with one confirmed insert, visible initials and the subsequent menu
  and restart. Preserve fixtures that deliberately exercise the old zero
  score and under-qualification fast paths.
- Owner smoke on a qualifying and non-qualifying run, plus final clear:
  select letters with joystick + single FIRE, check ties/scores and names,
  return to menu, start another game and check RAM lifetime across RESET.

**As built (2026-11-18).** A cc65 placement and editor linked at 844 B
against the 512-B home, so the bounded recovery is overlay ASM: 212 B of code
and state plus the 30-B letter table at `$5DE2`, 468/482 B below it. The
record is placed once at the run's end, as v0.4.0 placed it. Its letters are
typed in place on the TOP SCORES screen, which FIRE on GAME OVER opens, instead
of the summary prompt row and GAME OVER footer. A ranked victory reaches GAME
OVER after its results, because only MAIN MENU and GAME OVER reload the
frontend data TOP SCORES needs. Unranked terminal results still quit to the
menu. The rows show rank, score and neighbours with no template text.

### Gates at each implementation checkpoint

Run the normal computed byte/startup/disk gates, focused tests and full
`npm test` audit per the current AGENTS gate policy. Compare against the
actual merge baseline by test name and first failing assertion. Report
A/B/C and self-resolve known fixtures or changed intentional expectations.
Run short DMA-on **capital Spread NORMAL** and **capital-960** checks and
single relevant death/boss routes. Keep a four-Light control for the measured
binding peak. Reserve the full native/home/boot matrix, boss stress,
release trace and strict release for the v0.5.0 release checkpoint. Record
the fresh focused real-SIO frontend observation before each delivery since
the packed reader record changes. The planning session itself used
focused diagnostics only.

| Condition | Response |
| --- | --- |
| Byte/packing/load-range overflow, ordinary frame **>32,568**, gameplay/startup regression, or new non-recorded test failure | Hard STOP after the bounded recovery attempt. Boot poll >1,402, boss-entry >350, bad load guard, invalid overlap or stale execution are existing contract/behavior regressions. Exact bytes/cycles and relevant failing assertion go in the implementation report. |
| 31,500 < frame ≤32,568. Component estimate or per-row target overshoot | Report and proceed when the hard gates pass. Move optional counters/formatting after gameplay disarms if a standing-frame cost slips in. Preserve AI, pacing and shot behavior. |
| Cold-start read/summary pacing estimate missed, all mandatory gates pass | Keep the LOADING/step animation until verified. Reuse the already resident module and avoid extra disk runs. A second press remains the conservative prompt fallback. |
| Forecasted packing margin consumed while sector count and deadlines still pass | Repack and keep reader hooks same-width. If needed, move the 11-B once-per-session load helper to the padded cold dispatcher in record 1 and keep the checked fold in the reader. Rebuild and remeasure both records and the frontend. Keep 11 records and the 16-entry directory. If the fallback still costs a boot sector, stop on the resulting byte/startup contract. |
| Initials/edit UI exceeds its estimate with code still inside the module | Reuse footer/prompt cells and drop decorative copy. If still over 512 B, move text into existing summary-art padding or compress it. Preserve three-letter entry and checked execution. |

No balance tuning is part of these sessions. Record any observed timing,
difficulty or pacing issue for M8 in [the balance backlog](../balance-backlog.md).

Marcin, plan zachowuje kolejność bossów z obecnego kandydata i prosi Cię o jej potwierdzenie. Kampania korzysta z dodatkowej nakładki wczytywanej po wejściu do menu, dzięki czemu zachowuje rezerwy Directora i L2. Próba zachowała 16 wpisów w katalogu poziomów, z jednym wolnym bajtem w czytniku po rozpakowaniu i pięcioma w rekordzie na dysku. Po decyzjach pierwsza sesja wdroży przejścia, a druga doda inicjały.
