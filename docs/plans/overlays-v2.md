# Overlays v2 — memory audit and design for loading gameplay code from disk

Task VS65-153, analysis only. Base: `feat/vs65-150-laser-fix-identity` `d38af58`
(VS65-150 candidate). Every number below is **MEASURED** from the normal build
(`npm run build`) at that HEAD — `build/manifest.json`, `build/*.map`,
`docs/memory-map.md`'s generated block, and a raw scan of `dist/void-strike-65.atr`
by `tools/vs65-153-disk-map.mjs` — unless it carries **ESTIMATE**. Two helper
tools accompany this document: `tools/vs65-153-disk-map.mjs` (the measured sector
map) and `tools/vs65-153-symbol-sizes.mjs` (symbol spans inside one link).

Purpose: the owner wants more enemy types per region, and resident RAM is
exhausted. The owner decided on 2026-10-02 ("decyzje przed M5", item 3, and the
M5 plan §0/§4.3) that code overlays loaded from disk are a **MUST HAVE**, with a
fast SIO loader optional and later (owner decision 31; Q-B8). Parts exist: slots
C/D/E/F/H, the region blocks, the per-level images, the boss as a region overlay,
the checked content module and L2. This document audits what is left and designs
the next step.

---

## 1. Current memory map (MEASURED)

Phases as the generated map defines them: `boot`, `splash`, `loader`,
`resident`, `menu`, `session`, `level`, `overlay`, `pause`, `attract`,
`summary`, `boss-entry`. "Resident all game" means phase `resident`/`session`.

### 1.1 Resident all game (until RESET)

| Range | Size | Free | Contents | Loaded |
| --- | ---: | ---: | --- | --- |
| `$0080-$00C3` | 68 B | 0 | ZP runtime (32), reader ptr (2), music/summary scratch (20), `LANCE_ZP` (14, boss); another 59 B at `$C4-$FF` is unclaimed, not measured | boot |
| `$2000-$316F` | 4,464 B | 0 | `CODE` main resident code (incl. ~550 B boot-only, §5.3) | boot, unpacked over stage 2 |
| `$3170-$3E0F` | 3,232 B | 0 | `RODATA` (tail boot-only, reused by Light kernel/DISK_GUARD) | boot |
| `$3643-$3A90` | 1,102 B | 111 (to PMG base) | Light kernel 822 + disk guard 97 + capital vector image 36 + pause markers 10 + kernel tail 137 | boot (Light kernel record) |
| `$3B00-$5FFF` | 11,776 B | 10 (`STARFIELD` tail) | PMG DMA, screen, charsets, HUD charset, state blocks, GLUE, `PROJECTILES`, `STARFIELD`, weapon roles, asteroid bonus, campaign module | boot / per START GAME (roles) |
| `$5E10-$780E` | 6,655 B | 1 | `BROADSIDE` (incl. overlay slot A $6DE8-$75E7, capital run) | boot; slot A restored from disk after a boss |
| `$7810-$7B99` | ~914 B | phase-shared | attract (627), boss install (383), banner keep (266), pause backup (960) — different phases, same base | per use |
| `$7BD0-$812D` | 1,376 B | 2 (arena) | arena 830/832, A2 display lists, `HYBRID_LIGHT_*` state | boot |
| `$8140-$8775` | 1,604 B | 4 (`HYBRID_C_SECTOR`) | ring, row tables, prepared hull, sector C window 244/248, ABI 106/117 | boot |
| `$8776-$8FED` | 2,166 B | 2,147 | 18 (floor 16) | pickup stream, collision, Director low C, `ENEMY_ARCHETYPE_DATA` 48 B, `HYBRID_C_EXT`, Light/Heavy code | boot |
| `$9000-$9D5D` | 3,166 B | full | 2 | A2 kernel (tail 19), `ENTITY_CODE` | boot |
| `$9D5E-$9FF9` | 1,030 B | 889 | 141 | Director RNG/RODATA/high C, pickup masks, Light rows | boot |
| `$A000-$A5FF` | 1,536 B | 1,528 | 8 | `SECTOR_READER` + overlay directory (14 × 5 B, ends exactly at `$A600`) | boot |
| `$AE00-$B8FF` | 2,816 B | 2,472 | 344 | Director window half (`HYBRID_C_WINDOW*`, Heavy executor) | boot |

### 1.2 Already overlaid (refilled from disk on a transition)

| Range | Size | Phase | Run (sectors) | When read |
| --- | ---: | --- | --- | --- |
| `$0400-$04FA` | 251 B | boss | `boss-lance-page` (2) | every boss entry |
| `$0500-$0BFF` | 1,792 B | session | `level-summary` (14) | once per session, first START GAME |
| `$0C00-$1117` | 1,304 B | menu | `menu-data` (11) | every menu entry |
| `$1118-$117E` | 103 B | menu/attract | `attract-menu` | attract entry |
| **`$0C00-$117F`** | **2,048 B** | **idle in fighter/capital play** | — | **nothing: the window this plan proposes to use (§6)** |
| `$1180-$18FF` | 1,920 B | level | `content-module` (15) + roles (3) + dock (4) | every START GAME, disarmed before boss |
| `$1900-$1EFF` | 1,536 B (+256 protected) | level | `fighter-capital-l2` (14) | every START GAME, disarmed before boss |
| `$0C00-$0FFF`, `$1000-$17FF`, `$1800-$18FF`, `$1900-$1FFF` | 5,120 B | boss | charset (6-8) + slot C (15) + scratch + slot D (14) | every boss entry |
| `$4C00-$4E3F` | 576 B | boss | `boss-slot-e` (4) | every boss entry |
| `$5200-$53FF` | 512 B | boss/level | region blocks (1-4) / repair dock (4) | boss entry / START GAME |
| `$6DE8-$75E7` | 2,048 B | capital | `capital-slot-a` (16) | START GAME after a boss (restore) |
| `$7810-$7B8F` | 896 B | summary | art run (7) | every transition |
| `$A600-$ADFF` | 2,048 B | level | `level-N` (16) | every START GAME, tail-first |
| `$B900-$BBFF` | 768 B | boss | `boss-lance` (6) | every boss entry |

Everything else in `$0000-$FFFF` is machine (OS, hardware, stack) or the OS
screen at `$BC20-$BFFF`.

### 1.3 The binding tails (MEASURED, manifest `residentCapacity` + STATUS)

| Segment | Tail free | Note |
| --- | ---: | --- |
| initial block content | **15 B envelope** (12,913 B / 101 sectors) | +1 B past this adds a boot sector; payload ceiling 16,384 B / 128 sectors leaves ~3.4 KB transport headroom |
| `HYBRID_C_EXT` | 18 B | owner floor 16 B; archetype data + Light/Heavy code stream |
| `ENTITY_CODE` | 2 B | Light art tables live at its tail |
| arena `HYBRID_C_ARENA` | 2 B of 832 | Heavy formation C |
| `HYBRID_C_SECTOR` | 4 B of 248 | sector C window |
| `PICKUP_CODE` | 1 B | |
| `STARFIELD` | 10 B | |
| Director window (before lance) | **344 B** | the only sizeable resident C room |
| `DIRECTOR_RAM` tail | 141 B | |
| slot D | 0 of 1,792 | boss lasers |
| summary module | 0 of 1,792 | |
| content module | 14 of 1,920 | |
| repair dock | 2 of 471 | |
| hole A / hole B | 2 / 1 B | level image holes |
| `SECTOR_READER` | 8 B (directory ends at `$A600`) | §6.4 |

Conclusion: there is **no resident segment with room for a new enemy type's
behaviour code** except the Director window's 344 B, and that is reserved for
veneers/guards, not handlers.

---

## 2. Disk map (MEASURED by `tools/vs65-153-disk-map.mjs`)

ATR: 1,040 sectors × 128 B = 133,120 B (+16 B header; file 133,136 B). SHA-256
`04bf978a…` (manifest `artifacts`). The manifest's `remainingAtrSectors: 508`
counts only the classic 720-sector span for boot chunks; the measured whole-image
picture:

| Sectors | Bytes | Content |
| --- | ---: | --- |
| 1-101 | 12,928 | boot initial block (12,913 B content, 15 B envelope) |
| 102-212 | 14,208 | 11 DFMC extension records (BROADSIDE, pickup, glue, ABI, low C, extension, RNG, high C, arena, window, reader) |
| 213-223 | 1,408 | **FREE (11 sectors)** |
| 224-237 | 1,792 | weapon roles (3), repair dock (4), attract (7) |
| 238-239 | 256 | **FREE (2)** |
| 240-279 | 5,120 | menu-data (11), L2 (14), content module (15) |
| 280-319 | 4,864 | boss banners R1-R4 (9/9/10/10; 289, 299 spare) |
| 320-511 | 24,576 | 12 level images × 16 sectors (2,048 B each, full) |
| 512-527 | 2,048 | capital slot A restore |
| 528-580 | 6,784 | boss code (16), install (3), slot C (15), slot D (14), slot E (4); 562, 581-583 spare |
| 584-599 | 2,048 | summary code (14), disk identity (1), save record (1, the one written sector) |
| 600-631 | 4,096 | summary art R1-R4 (7 each), campaign module (4) |
| 632-719 | 11,264 | boss region runs: theme/band A/band B/charset per region, slot F blocks, lance (6) + lance page (2); 646-647, 663, 695, 697-699, 707 spare |
| 720-743 | 3,072 | boss death bootstrap (4) + engine (20) |
| **744-1040** | **38,016** | **FREE tail (297 sectors)** |

**Total free: 324 sectors = 41,472 B** (31 % of the image), of which the
contiguous 744-1040 range is 297 sectors. Non-zero-but-unclaimed sectors: 0
(measured). A per-region 16-sector code run × 12 levels fits six times over.

---

## 3. Loading today

* **Reader.** `SECTOR_READER` (`$A000`, 1,528 B, own DFMC record): direct SIO
  under owner decision W — polled POKEY/PIA, no OS, `sei` + `NMIEN=0`, standard
  speed only (`AUDF3=$28` at 1.79 MHz, `src/hybrid/sector-reader.s:1077-1089`).
  Reads whole 128-B sectors into the level buffer or an overlay run's
  destination via `sector_reader_read_run` (vector `$A006`, overlay directory
  index in X), each run folded and checked (`src/hybrid/disk-guard.s`).
* **Call sites.** START GAME: `sector_reader_start_gameplay` →
  `summary_start_game` (`src/hybrid/level-summary.s:131`): summary module (once
  per session), region art, capital slot-A restore (after a boss), save record,
  the level image **tail-first**, then `summary_load_l2` → L2 (entry 11) →
  content module (12) + weapon roles + repair dock (`src/hybrid/l2.s:449`).
  Boss entry: `_asm_boss_enter` → warning screen → boss code, install, slots
  C/D/E, region theme/charset/band/block/banner runs (84-89 sectors per entry,
  manifest `boss.regions[].entrySectors`). Level end: summary + save write
  (sector 599). Attract: L2 + content re-read.
* **Speed.** MEASURED (emulator, M5 plan "as built"): ~3.8 host frames per
  sector (77 ms) — 28 sectors = 107-108 frames; today's 84-89-sector boss entry
  rides the ≤ 350-host-frame gate. Per kB (8 sectors): ~0.62 s emulator;
  ESTIMATE ~0.68 s SIO2SD standard, ~1.2 s 1050-class (the M5 plan's ×1.12/×2
  factors, debt item 5). Mid-session START GAME today reads ~76 sectors
  (art 7 + slot A 16 + record 1 + level 16 + L2 14 + content 15 + roles 3 +
  dock 4) ≈ 290 frames ≈ 5.8 s emulator, inside the ~320-frame win→next-level
  transition MEASURED in the M5 plan.
* **Fast loader.** Does **not** exist. It is designed and deferred: M5 plan
  §4.3, optional session S6 (owner decision 31; Q-B8: reconsider only if the
  CA-drive boss entry clearly exceeds ~8 s). See §7.

---

## 4. What the owner needs, precisely

New enemy types per region (owner wish, more variety): per the architecture
invariants each new type is `EnemyArchetype data + small C behaviour handler +
existing renderer class`. Per type that is roughly 12 B archetype record +
~100-200 B behaviour handler + 16-32 B art tables (Light) + optional path
records — call it **~150-250 B per Light-class type** (ESTIMATE from the
Wingman/Interceptor/Bomber precedents in `hybrid-c-architecture.md`). The
handlers run only in fighter/capital sectors: bosses admit only Light escorts
from the resident set, capital drains Heavies before entry, and the Director's
admission policy is C data. So the code's required lifetime is exactly the
`level` phase — the same lifetime the content module and L2 already have.

---

## 5. Byte optimizations in resident code (no behaviour change)

Ranked. Sizes are symbol-span MEASUREMENTS from `build/*.lbl` (upper bounds) or
carried MEASURED figures from the owner-reviewed M5 plan §4.5; savings are
ESTIMATES until a build measures them.

### 5.1 C1 — menu/frontend code becomes a disk run (the deferred M5a S4 "L1")

The M5 plan costed it and deferred it (Q7: "revisit only if the initial block
binds before M6" — the envelope is now 15 B, i.e. it binds).

* **Moves:** menu renderer/dispatch/options/top-scores/exit code 706 B,
  frontend data 565 B, menu music 867 B, lists and draws 599 B, helpers 164 B;
  keeps 179 B of GAME OVER resident (its FIRE path), shares 149 B with the
  loader/pause. **Returns ~2,800 B raw ≈ 2,180 B packed** from `CODE`, `RODATA`,
  `STARFIELD`, `ENTITY_CODE`, `BROADSIDE` (MEASURED basis: M5 plan §4.5).
* **Cost:** the menu run grows to ~22 sectors read at **every menu entry**
  (~83 frames emulator, ESTIMATE ×2 on a 1050); boot net ~0 (the read lands
  before the first menu frame).
* **Risk:** 4/5 — every pinned address in those segments slides; the two
  deliberate pins (below) close with it; needs a full gate re-run.
* **Frees:** the binding initial-block envelope (15 B → ~2.2 KB), plus
  `ENTITY_CODE`/`STARFIELD`/`BROADSIDE` tails.

### 5.2 C2 — the retired enemy-hull-map pins

`publish_level_hull_style` slack and `enemy_hull_codebook_reserve` (16 B) are
held so no later label moves (`src/main.s:8215-8224`). ~129-160 B. Reclaimable
only inside C1's relink. Risk: none beyond C1's.

### 5.3 C3 — boot-only code in the resident image

MEASURED spans: the raw prefix `$2000-$21C0` (449 B: `boot_header`,
`boot_entry`, `stage_boot_streams`, `stage_boot_stream_record` 51 B,
`stage_a2_kernel`, `unpack_resident_runtime` 23 B, `unpack_entity_runtime`
25 B, `stage_starfield_stream` 24 B, `unpack_starfield_runtime` 36 B) plus
`show_loader` (52 B) and `unpack_loader_bitmap` (49 B) in the unpacked suffix —
**~550 B dead in RAM after cold start** (verified: no runtime call site).
Reclaim requires a post-boot publish into `$2000-$21BF` (the GLUE
hold/publish pattern) of code that is currently squeezed elsewhere. **RAM only;
no transport saving** (the bytes must still boot). Risk: medium — a new boot
publish step, boot smoke re-baseline. Worth doing only if the window segments
(§6) still overflow after Option A.

### 5.4 C4 — GAME OVER block (179 B)

Readable at death like menu data (a new transition read, ~2 sectors, ~1 s
emulator). Only sensible bundled with C1's relink. Low standalone value.

### 5.5 Smaller items (measured, low value or not RAM)

* `PICKUP_MASKS` 80 B → level image: the level image is full (2,048/2,048);
  needs a level-format change. Not recommended.
* Charset glyphs 122-125 (4 glyph codes ≈ 32 B of charset space): art capacity,
  not RAM; asserts pin them (`src/main.s` charset asserts).
* `ENTITY_RUN_PAD` 1 B, A2 tail 19 B, `SECTOR_READER` tail 8 B: link glue and
  the overlay directory; not recoverable without address slides.

**Total realistic byte optimization: ~3.1 KB raw / ~2.5 KB packed (C1+C2+C4),
plus ~550 B RAM-only (C3) — ESTIMATE.** None of it, by itself, creates room in
the segments where enemy behaviour code lives (`HYBRID_C_EXT`, arena, window
tails); C1 relieves the binding transport envelope. The overlay below is what
creates behaviour-code room.

---

## 6. Overlay design for gameplay code

### 6.0 The lesson from L2 (binding, from §BW and `l2-lifetime.s`)

Every entry from resident code into an overlay must be **disabled before the
overlay is overwritten**. The machinery exists and is pinned:
`l2_load_guard` (`$866C`) invalidates on entry-11 reads, `l2_disarm` (`$8656`)
patches the resident brake call, zeroes the cached rate and drops the dock
before the boss's first disk read; `L2_VALID`/`cc2_valid` (`$86B3`) gate every
resident entry into L2/content; `l2_checksum_dispatch` (`$867D`) routes fold
checks per directory entry. Any new overlay must reuse exactly this pattern.

### 6.1 Option A (recommended): a checked per-region behaviour run into `$0C00-$117F`

* **Window:** `$0C00-$117F` (2,048 B) — the menu/attract claim, **idle during
  fighter/capital play** (MEASURED: the boss claim test
  `tests/boss-claim.test.mjs:91-107` admits only menu-phase `MENU_OVERLAY`/
  `ATTRACT_MENU`, level-phase content/L2/M3_L2 and boss images there; no link,
  cfg area or boot range reaches it; menu and attract re-read their runs on
  every entry, so clobbering them in gameplay is safe).
* **What moves first:** per-region enemy behaviour — C handlers, extended
  archetype records, Light glyph tables (the 2×16 B per-type art), path
  records, per-region balance tables. Later: per-region capital/island logic
  if it grows. The resident side keeps only: the archetype table indirection
  (~12-20 B in `HYBRID_C_EXT`/Director window), guarded veneers (~30-60 B,
  Director window tail 344 B), the disarm/rearm hooks (~10-20 B, `l2_disarm`
  call site), and the four resident archetypes the boss escorts use.
* **Lifetime:** valid byte + phase guard (content-module pattern
  `cc2_valid $86B3`); disarmed in `l2_disarm`'s call chain **before** the boss
  charset run lands at `$0C00` and slot C at `$1000`; re-read and re-validated
  at every START GAME after `summary_load_l2`. Menu/attract entries re-read
  their own runs regardless. The boss entry overwrites the window exactly as
  it overwrites L2 — no new conflict.
* **Loading:** one more directory read in the START GAME sequence, 8-16
  sectors. MEASURED ~3.8 frames/sector: a 16-sector run adds **~61 frames
  (~1.2 s) emulator per START GAME**, ~+2.4 s on a 1050-class drive (ESTIMATE
  ×2), behind the summary screen. Note per-level vs per-region granularity is
  **free**: every level ends with a boss that overwrites the window, so the run
  is re-read at every START GAME either way — a region can ship one run used by
  its three levels (4 runs on disk, 12 reads per campaign) or per-level runs
  (12 runs); disk has room for either (§2).
* **PAL cycle impact: 0 per frame.** The run's code executes only from guarded
  veneers in fighter play; the guard is the existing checked-home test
  (~10-20 cycles on the idle path, the same class as `l2_content_brake`).
  Active enemy handlers cost what any enemy costs and stay under the frame
  gates. Verify with the two quick-check routes (capital Spread NORMAL,
  capital-960) plus the 36-route campaign at implementation time.
* **Test/gate impact:** the boss claim ledger and its `found` list grow one cfg
  area (the test's own pattern for L2-in-slot-D); the disk guard's directory
  sums grow one entry; boot sectors and the boot frontend (≤ 1,402 host frames)
  unchanged; level images unchanged; route wall-clock grows (~+1.2 s per START
  GAME emulator) with no frame-gate change; the ATR hash changes so runtime
  evidence regenerates at the next release pass (expected, normal-build
  WARNING).
* **Bytes available: ~2,030 B per region run** (2,048 minus header/fold), i.e.
  **~8-12 new Light-class enemy types per region** at ~150-250 B each
  (ESTIMATE), or fewer including Heavy-behaviour variants (fighter-sector-only
  by construction). Resident cost ~60-100 B from the window tail.

### 6.2 Option B: grow the checked content module to `$0C00-$18FF`

One contiguous 3,968-B checked home instead of a sibling run. Same window,
loading and PAL profile. Higher regression risk: the content module's image is
byte-checked, `M3_L2` is pinned at `$1E0A`, and every content address moves;
all content-module tests re-bind. It also couples the region run's cycle to
the content module's. Only worth it if a single region genuinely needs >2 KB
of behaviour code in one checked image.

### 6.3 Option C: move summary/menu screens instead

The summary module (0/1,792 free) and menu data are already disk runs; moving
more screen code (C1) frees resident transport, not behaviour-code room. It
does **not** satisfy §4 and is recorded under byte optimizations.

### 6.4 Option D: per-sector streamed code (rejected)

Loading code at sector entry inside gameplay violates the "reads only at
transitions, display off" rule and adds per-frame risk. Rejected.

### 6.5 Directory mechanics (all options)

The overlay directory is 14 × 5 B ending **exactly at `$A600`** (the level
buffer) with the reader 8 B "free" being that same space — a 15th entry does
not fit. Two compliant fixes: (a) hang the region run off the **level
directory** (`sectorReader.levels`, fixed destination `$0C00`, fixed 8/16
sectors — the reader's `sector_reader_lookup` path already exists), or (b)
shrink directory entries to 4 B (destinations are per-entry constants). (a) is
the smaller change; the `cpx #14` displaced bound in `l2_load_guard` and the
`OVERLAY_DIRECTORY_ENTRIES = 14` asserts then stay untouched.

### 6.6 Recommendation

**Option A with fix (a)**: one checked run per region at `$0C00-$117F`, read at
every START GAME behind the summary, disarmed with L2 before the boss. It uses
RAM that is idle today, reuses every lifetime mechanism the project has already
accepted, adds ~1.2 s (emulator) to a transition that already takes ~6 s, costs
0 gameplay cycles, and yields ~2 KB of behaviour code per region — enough for
the owner's variety goal several times over.

---

## 7. Fast SIO loader — worth it now?

The design exists (M5 plan §4.3, session S6): one `$3F` probe at the first read,
`sr_divisor` (1 B), `AUDF3 = sr_divisor`, automatic fallback to `$28` after two
fast-rate wire failures. Costed at **84-100 reader bytes**; expected **÷3 on
SIO2SD ultra** (ESTIMATE), stock drives take the fallback.

* **Not now.** The reader has 8 B free; the S6 funding pool (the AI-text stub,
  152 B) was spent when the texts moved to disk. S6 would first need ~100 B
  found or the C1 relink. Its trigger is owner-measured, not emulator-measured:
  Q-B8 — reconsider when the CA-drive boss entry clearly exceeds ~8 s, or when
  Option A's +16 sectors per START GAME makes the real-drive transition
  unacceptable (the owner should measure the VS65-153 candidate's START GAME
  on the CA drive and SIO2SD before deciding).
* Risk on hardware (65XE + SIO2SD + CA drive): the fallback covers a drive
  without ultra speed; a marginal cable falls back mid-load by design; the
  music tick must pause during data frames (music waits in the serial loop
  today, ~340-cycle budget — the M5 plan's §"music during loads" note).
* Verdict: keep S6 exactly as deferred — after Option A is in the owner's hands
  and measured on real drives.

---

## 8. Phased plan (each step builds, tests, and smokes on plain + god ATRs)

Ordered by risk; every step is one task branch with its own smoke pair
(`npm run build` and `npm run build -- --god-mode`, both under `build/`).

1. **P1 — the empty run (plumbing).** Add the region run to the disk layout
   (4 runs × 8-16 sectors in the 744-1040 tail), the level-directory hook
   (§6.5a), the read behind `summary_load_l2`, the fold check, the disarm call
   in the L2 disarm chain, the claim-ledger row, memory-map rows. Content:
   a header + fold only. Gates: full build, focused reader/guard tests, quick
   frame check, boot smoke (reader changed), 36-route campaign unchanged
   except wall-clock. Owner smokes: START GAME on both ATRs; boss entry; menu
   return; attract. **First step that pays off** — it proves the window.
2. **P2 — data first: the region's art tables.** Move one region's Light
   glyph/path tables into the run behind guarded reads. No code executes from
   the run yet. Owner smokes the region's look.
3. **P3 — the first region enemy.** One new Light archetype per region run:
   archetype record + handler + veneer in the window tail; Director admission
   data. Focused tests + the two quick-check routes + 36 routes. Owner smokes
   gameplay.
4. **P4 — the roster.** Further archetypes/regions at the owner's content
   pace; balance observations to `docs/balance-backlog.md` (M8).
5. **P5 (optional, separate decision) — C1**: menu/frontend code to a disk run,
   closing the envelope and the two pins. Big relink, full gate re-run.
6. **P6 (optional, owner-gated) — S6** fast SIO after real-drive measurement
   (§7).

### What must be decided by the owner

1. Confirm `$0C00-$117F` becomes a level-phase checked run (it is inside the
   boss claim's phase-exclusive ledger — owner answers Q-B5/Q7 territory).
2. One run per region (recommended) or per-level runs (same read count).
3. Accept ~+1.2 s emulator (ESTIMATE ~+2.4 s on a 1050-class drive) per START
   GAME, and measure the candidate on the CA drive / SIO2SD to set the S6
   trigger (Q-B8).
4. Whether P5 (menu overlay) is in scope now or stays deferred until the
   initial block actually overflows again.
5. The new-enemy roster per region (content, after P3).

---

## 9. Sources

`build/manifest.json` and `build/*.map` at `d38af58` (normal build,
2026-11-30); `docs/memory-map.md` generated block; `docs/plans/m5-loading-boss.md`
§4.3, §4.5, "as built" tables; `src/hybrid/sector-reader.s`,
`src/hybrid/level-summary.s`, `src/hybrid/l2.s`, `src/hybrid/l2-lifetime.s`,
`src/main.s`; `tests/boss-claim.test.mjs`; `tools/vs65-153-disk-map.mjs`
(measured sector map), `tools/vs65-153-symbol-sizes.mjs` (symbol spans).

---

## 10. P1 as built (VS65-157)

Owner decisions of 2026-11-30: [decisions/2026-11-30-overlays-v2.md](../decisions/2026-11-30-overlays-v2.md).
Every figure below is MEASURED on the normal build unless marked ESTIMATE.

### 10.1 What exists

| Part | Where | Size | Notes |
| --- | --- | ---: | --- |
| Region run (×4) | RAM `$0C00-$117F`; disk sectors 752-762, 763-773, 774-784, 785-795 | 1,408 B = 11 sectors each | `src/hybrid/region-run.s`, `cfg/region-run.cfg`, linked once per region |
| Run header | `$0C00-$0C04` | 5 B | `"RG"`, format 1, region 1-4, **arm byte `$0C04`** (0 on the disk) |
| Dispatcher | `$0C05-$0C0E` | 10 B | X = function; P1: function 0 answers C=0, A = region; others C=1 |
| Window-tail entry | `$117D-$117F` | 3 B | `JMP dispatcher` — the run's only entry point |
| Free for content | `$0C0F-$117C` | **1,390 B per region** | P2/P3 |
| Loader (×4) | the tail of each region's summary art run, RAM `$7AF8-$7B43` | 76 of 152 B | `src/hybrid/summary-region.s`, `cfg/summary-region.cfg`; the region, its run's start, length and expected fold are immediates |
| Guarded veneer | `region_run_call`, `$8C64-$8C74` (debug routes `$8C6A`) | 17 B | `src/hybrid/c-asm-abi.s` segment `REGION_VENEER`, last in `DIRECTOR_C_LOW_RAM`; 22 cycles to refuse |

The reader, the level directory, the overlay directory, the initial block
(12,913 B, envelope 15), every level image, slot D and the L2 pinned lifetime
code are byte-identical to the base. Boot: 101 + 111 = **212 sectors**
(unchanged); the low-C/GLUE cold record grows 447 -> 464 of 491 packed bytes
(still 4 sectors); `director_publish_low` copies the whole 245-B area (was 242).

### 10.2 Lifetime

* **Read**: every START GAME, `summary_load_l2` reads L2 (directory entry 11,
  which invalidates L2), then calls the loader in place of `L2_INIT`. The
  loader clears the arm byte, reads the run whole into `$0C00` (the summary's
  row animates per sector), folds it, compares the fold with its immediate,
  checks the header (`"RG"`, format, region), sets the arm byte to `$A5`, and
  jumps to `L2_INIT`. L2 becomes valid only after the region run is absent or
  armed.
* **Entry**: only `region_run_call`. It enters the window only when
  `l2_valid` (`$86B3`) is non-zero **and** `$0C04` holds `$A5`; otherwise C=1.
* **Disarm**: with L2. `L2_DISARM` runs before the boss's first read, at the
  level's end, on GAME OVER/menu/quit (`enter_frontend_state`) and at the
  attract exit; every L2 read invalidates it as well. Any image that lands in
  the window replaces the arm byte (the menu run's and the four boss
  charsets' byte at `$0C04` is not `$A5`, test-enforced). The attract demo
  installs L2 (valid) over the menu data: the arm byte refuses it.
* **Failure**: a run that does not read or check returns C=1 with the reader's
  status; L2 stays invalid; the summary takes its failure path (the reader's
  failure screen — WRONG DISK for a bad fold or marker — then FIRE, then the
  menu, which rereads its run). A run absent from the disk (length 0) is no
  behaviour: the game plays as before. A run armed by an earlier START GAME is
  disarmed before the next read.
* **PAL**: no gameplay frame calls the veneer in P1 — 0 added cycles. The
  runtime timing table in the manifest is identical to the base.

### 10.3 Loading

The run is 11 sectors read at standard speed between L2 and the content
module. MEASURED in Atari800 with the SIO patch off (`scripts/sio-boot-repro.mjs
--only=nopatch --start-game`): the run's read takes **42 frames (0.84 s PAL)**;
every read after it lands 41-42 frames later; the cold boot to the menu is
unchanged (1,354 frames). ESTIMATE on real drives (the M5 plan's factors):
~0.94 s on SIO2SD at standard speed, ~1.7 s on a 1050-class drive. The run is
read whole even while it is nearly empty, so P2/P3 content does not change it.

### 10.4 What C1 (VS65-158, the menu overlay) must respect

1. **The window is shared by phase.** In the level phase `$0C00-$117F` holds
   the region run, not the menu. Nothing that runs during gameplay — the pause
   menu and its QUIT confirmation, the GAME OVER FIRE path before the menu
   reload, the failure screen, the summary — may live in the menu run.
2. **The arm byte.** Whatever C1 lands at `$0C04` must never be `$A5`
   (`REGION_RUN_ARMED`). `tests/region-run.test.mjs` checks the menu run's
   byte; keep that check pointing at C1's image(s).
3. **Disarm before the menu read.** `enter_frontend_state` calls `L2_DISARM`
   before it reads the menu run. Keep that order, and keep `L2_VALID` clear in
   the menu phase except inside the attract demo.
4. **Growth past `$117F`.** C1's code does not fit `$0C00-$117F` with the menu
   data (1,304 B used). `$1180-$1FFF` is free in the menu phase, but the
   attract demo reads L2 (`$1900`) and the content module (`$1180`) there, so
   menu code above `$117F` needs a reread of its run when the demo returns.
5. **START GAME order.** The transaction is summary -> art (with the loader) ->
   slot A restore -> record -> level -> L2 -> region run -> L2_INIT (content,
   roles, dock). C1 adds no read after L2 inside it.
6. **The loader's home.** The art runs' layout ends at offset 744 and
   `SUMMARY_STAGING` is `$7810`; the build refuses an art run whose data
   reaches the tail. A C1 relink that moves `SUMMARY_STAGING` or grows the art
   layout must move the loader with it.
7. **The veneer's home.** `DIRECTOR_C_LOW_RAM` has 8 B left (2 B on debug
   routes); `c-asm-abi.s` asserts the published copy covers the veneer. C1's
   relink must keep `region_run_call` resident and outside any range C1 frees.
8. **Disk.** Sectors 752-795 are the region runs' (in the disk identity's
   layout); C1's menu runs go elsewhere in the free tail (796-1040).

## 11. C1 as built (VS65-158) — menu/frontend code

Owner instruction, 2026-11-30 15:59: implement C1 now. This is an
**OWNER-SMOKE CANDIDATE**, not owner acceptance.

### Image and residency

The existing directory entry 10 (`menu-data`, retained as an ABI name) now
reads **23 sectors, 796–818**, to `$0C00-$177F`. It contains the unchanged
1,304-B menu-data prefix, the 104-B attract tail, **1,490 B of executable
menu code**, and 46 B of sector padding. The disk identity reserves 40
sectors from 796; the P1 runs at 752–795, their art-tail loaders and the
resident veneer are unchanged. The reader folds the **entire** image,
including executable code and the attract tail, before any menu entry runs.

`MENU_CODE` links at `$1180-$1751`; its reservation ends at `$2000`.
Moved: frontend loop/dispatch, main/options/top-scores/EXIT handlers, sound
and difficulty controls, menu display selection and rendering, structure
and label draws, the Top Scores row renderer, the menu music player, and
star drawing/ticking and menu-only option data. Shared text/palette/marker
helpers, pause and its confirmation, music stop/init, GAME OVER's entry and
input veneer, disk error rendering and all gameplay code stay resident.
The menu star **counter** stays at its original resident address: its phase
must survive menu reloads. The compact font source still serves the HUD.

The M5 estimate predates L1: its screen/music data was already moved in P1's
baseline. C1 therefore moves the **remaining** frontend code, not another
copy of that data. It preserves every gameplay address and every level-image
call operand. Vacated spans are explicit `c1_free_*` zero reservations:

| Resident segment | Newly reusable bytes |
| --- | ---: |
| `CODE` | 540 |
| `RODATA` | 14 |
| `STARFIELD` | 337 |
| `ENTITY_CODE` | 312 |
| `BROADSIDE` | 166 |
| `PICKUP_CODE` | 85 |
| **Total** | **1,454** |

These are holes within the existing segments, **not larger segment tails**.
No feature spends them. The pre-existing six-byte formatter pad is excluded.
The build publishes every range in `manifest.menuFrontend.reclaimed`; the
focused tests require each range to remain empty. Keeping the addresses
avoids changing slot D, any of the twelve level images, or gameplay timing.

Boot transport falls **212 → 207 sectors (97 initial + 110 extension)**.
Initial content **12,913 → 12,354 B**, a **559-B saving**. The dynamically
sized initial block is 12,416 B: envelope **15 → 62 B**; relative to the old
101-sector allocation, available headroom is **574 B**. BROADSIDE packs
131 B smaller and loses one transport sector; the pickup record packs 79 B
smaller. Resident segment tails do not grow. The preserved MAIN layout
still requires stream A's source above `$3FFF`, so some MAIN compression
savings become boot source padding rather than fewer initial bytes.

### Load points and failure handling

`enter_frontend_state` is resident. It stops music and blanks display/PMG,
then calls `L2_DISARM` **before** the checked menu read. It loads the full
image on cold MAIN MENU entry, GAME OVER entry, and every return to MAIN
MENU: pause QUIT, GAME OVER FIRE after ranking/initials, the campaign finale,
Options/Top Scores Back and EXIT NO. Options/Top Scores/EXIT navigation from
an intact menu uses that image. EXIT YES keeps it through the terminal
post-exit screen; RESET cold-boots again.

The demo installs content over `$1180`, so **every** attract return now
reloads the menu. The surviving low tail preserves its key latch on the
stack across that read; its one-byte failure operation copies the failed
check's carry to the suppression bit. The tail fills its existing 104-B
reservation. The gameplay START GAME read order is unchanged: summary →
art/loader → slot A → record → level → L2 → region → L2_INIT. No read is
added after L2. The menu's `$0C04` is never `$A5`; its executable bytes are
never called in the level or boss phase.

A missing disk or failed wire read uses the **resident** NO DRIVE / READ
ERROR screen. A changed image uses WRONG DISK. L2 stays invalid, no menu
code runs from a partial image, and FIRE retries via the resident quit/menu
entry. Repeated failures do not grow the stack. The existing ranking and
save policy is unchanged: initials/Top Scores are session RAM; the best
record is saved at the existing level-end record path (sector 599).

### Measurements and the next milestone

MEASURED Atari800 7.1.2 PAL, SIO patch disabled: return from the production
quit path to the interactive menu is **88 frames, 1.76 s**, reading exactly
23 sectors. P1 cold menu readiness is 1,397/1,388 host frames (BASIC off/on);
C1 is **1,418/1,409**, +21 each. Earlier reports' `menu=1354/1345` numbers
mark **entry before the read**, not the interactive menu. Both smoke ATRs
cold-boot and start gameplay through the direct SIO reader.

This exceeds the separate **1,402-frame milestone frontend gate by 16/7
frames**. It is reported, not silently waived or claimed release-ready;
the per-task gate policy does not run or enforce the full milestone pass.
Before a release, a separate transport task must recover at least 16 host
frames. Two measured ingredients for compliant recovery are the current
**414-B boot source gap** and LZ packing the menu (**2,409 B, 19 sectors**
instead of 23). ESTIMATE: staging the former before MAIN expansion recovers
about three boot sectors (~11 frames); menu compression saves four reads
(~15 frames) before its decoder/font-restore cost. Neither alone is a
measured solution. Combining them is a candidate with no gameplay-frame
cost; it needs a proved cold staging home, a checked compressed read and
font restoration on the error path. No such transport change is made here.

The final 36 campaign-win routes have identical gameplay frame counts and
peaks to P1, 0 misses, worst **32,241**; Spread NORMAL **31,549** and
capital-960 **31,876** are unchanged. The optional menu raster tool's old
owner pin fails on unmodified P1 too; comparison against P1's measured
raster passes all 40 checkpoints on both trees. That comparison does not
promote a new owner pin. The canonical task report and final raw test audit
are `/Users/marcinkrzetowski/Projects/cache/vs65/VS65-158.md` and its sibling
`VS65-158/` evidence directory.

## 12. P2 as built (VS65-166) — the shared resident core for region enemies

Owner decision of 2026-12-03 14:39 ([region enemies v1](region-enemies-v1.md)
§P2 and §P3): build the P2 core, then P3 Lockbolt in region 1; no shield or
weapon-resistance candidate now, so **no hit-disposition hook**. This is an
**OWNER-SMOKE CANDIDATE**; no run ships content, so the game plays as v0.5.1.
Figures are MEASURED on the normal build unless marked ESTIMATE.

### 12.1 What exists

| Part | Where | Bytes | Notes |
| --- | --- | ---: | --- |
| Core state + undo list replay | STARFIELD `$58F4-$5932` (head of `c1_free_music_tick`) | 63 | `region_light_score` (4), `region_hook_count` (1), `region_hook_sites_lo/_hi`, `region_hook_saved` (9 each), `region_hooks_restore` (31) |
| Wave-arm hook | PICKUP_CODE `$8880-$8887` (head of `c1_free_menu_star_cycle`) | 8 | `region_wave_arm_hook` |
| Look, tick, score hooks + disarm | PICKUP_CODE `$888D-$88D4` (`c1_free_menu_star_tick`, 72 of 73 B) | 72 | `region_look_hook` 27, `region_tick_hook` 24, `region_add_score` 15, `region_disarm` 6 |
| **Resident total** | three C1 holes | **143** | 1,454 → 1,311 B of C1 holes left (STARFIELD 245 + 29, PICKUP 4 + 1, the rest untouched) |
| Run format 2 | header `$0C00-$0C07`, looks from `$0C08` | — | `"RG"`, format **2**, region, arm, **look count** (`$0C05`), **hooks byte** (`$0C06`), reserved; looks 16 B each; dispatcher follows |
| Loader | art-run tail `$7AF8` | 93 of 152 | + replay of the undo list first, + INSTALL after `L2_INIT` for a run whose hooks byte is set |
| Probe run (tests only) | `build/region-run-probe.bin` | 215 payload | never on the disk; hooks + one look + a minimal region Light |

Transport: the pickup record is stored raw with sectors to spare, so the 80 B
of hooks there cost no sector (raw 1,133 → 1,211 of 1,259 B, still 10
sectors). Only the core state and its replay pack into the initial block:
content 12,354 → **12,385 B**, envelope 62 → 31 B, still **97 + 110 = 207**
boot sectors. The four shipped runs are format 2 with no looks and no hooks
(18 B of header and dispatcher): **1,387 B per region** free for content.

### 12.2 The hooks

Each hook sits behind a site the run's INSTALL patches; with nothing installed
every site holds its v0.5.1 bytes and no hook is reachable.

| Site (patched bytes) | Hook | Stock path cost while installed (MEASURED, harness) |
| --- | --- | ---: |
| `_asm_m3_wave_arm`'s `JMP _m3_wave_arm` operand (2) | `region_wave_arm_hook`: stock `_m3_wave_arm`, then `region_run_call` X=`FN_WAVE_ARM` | +60 cycles per Light wave arm the run does not claim |
| `_asm_m3_tick`'s `JMP _m3_path_tick` operand (2) | `region_tick_hook`: slot record 0 → `region_run_call` X=`FN_TICK`, else `JMP _m3_path_tick` | **+13 cycles per free stock Light per frame** |
| the kernel install's payload branch `EOR #$8F / TAY` (3) | `JSR region_look_hook`: key `$C0 \| n` → `FN_LOOK`, then skips the payload copy; other keys return into it | +16 cycles per payload-look install |
| `light_destroyed_score`'s `JSR light_add_score` operand (2) | `region_add_score`: record 0 → `region_light_score[slot]`, else `light_add_score` | +8 cycles per stock Light kill |

The wave-arm and tick sites are only reached behind `cc2_valid` (L2 valid,
fighter/capital state); the look and score hooks enter the window only through
`region_run_call` (L2 valid **and** the arm byte). **Discriminator:** a region
Light's `light_archetype` is the Raider's offset **0**, which the level
compiler never puts into a Light slot (Light waves and escorts are Light-class
records); admission itself is the stock `light_admit` (ceiling, free slot,
token, appearance pair, pool), so the region costs no new admission path.

### 12.3 What a region run provides (API)

A run that implements hooks assembles `region-run.s` with `REGION_RUN_HOOKS`
(the generated `build/region-run-imports.inc` names every resident address)
and answers, X = function, through the dispatcher at `$117D`:

| Code | Called by | In | Out / duty |
| --- | --- | --- | --- |
| `FN_IDENTIFY` 0 | tests | — | C=0, A = region |
| `FN_INSTALL` 1 | the loader, after `L2_INIT`, via `region_run_call` | — | patch the 9 site bytes, recording each in the undo list (the shared `region_install`); C=0 |
| `FN_WAVE_ARM` 2 | wave-arm hook, every Light wave the Director arms | `REGION_WAVE_INDEX` (`$80F7`, the cursor, not yet advanced), `REGION_LEVEL_ID` (`$A603`) | to claim the wave: `light_wave_archetype` = 0, `light_wave_look` = `$C0 \| n`; may set `light_wave_spacing_frames`. Entry and count stay the WaveDef's |
| `FN_TICK` 3 | tick hook, each frame, each region slot (`light_slot`) | the slot | A = 0 or a weapon class (1 PULSE, 2 LASER) to fire; retire = `light_state[slot]` = 0 and A = 0. On the slot's first tick (`light_burst_left` = 0, written by `light_admit`) set `light_hp` and `region_light_score[slot]` (BCD). Take `light_take_token` (exported, same bytes) before firing |
| `FN_LOOK` 4 | look hook, when the kernel installs a region key | Y = the pair's last byte past `REGION_LIGHT_GLYPHS` (16k + 15) | copy look n (16 B) down to 16k, C=0; a look it does not have: C=1, nothing copied |

The run owns, per region slot: `light_x`, `light_y`, `light_hp`,
`light_fire_timer`, `light_burst_left`, `light_loops`, and any state it keeps
in its own window RAM (which every START GAME rereads). The kernel keeps the
pair key, the deferred-token install, the quad generator, contact, hits, the
kill (breakup, sound, kill stat) and the shot pool; a full pool drops a
region shot as it drops a stock one.

### 12.4 Lifetime (lesson L2)

- **Install**: only a run's `FN_INSTALL`, asked by the loader through
  `region_run_call` after `L2_INIT` succeeded, and only when the run's hooks
  byte is set. An empty run is never executed at START GAME (as in P1); an
  absent run is refused by the arm byte.
- **Undo list**: every patched byte is recorded with its previous value in
  resident RAM, so the restore never needs the run (the boss and the menu
  overwrite the window after the disarm).
- **Restore**: `region_disarm` (= replay, then `L2_DISARM`) replaces the two
  resident `L2_DISARM` calls - the boss entry before its first read, and
  `enter_frontend_state` (GAME OVER, menu, pause QUIT, EXIT). The loader
  replays the list first at every START GAME, which covers the reader's level
  end (it calls `$8656` directly and is byte-identical). A second replay is a
  no-op.
- **Guards**: L2 invalid → the M3 veneers refuse before any hook; the arm byte
  gone (window overwritten) → `region_run_call` refuses: a region slot retires,
  a region look copies nothing, the wave stays stock. No path reads or runs the
  window otherwise (test-enforced).

### 12.5 Cycles

- **Empty or absent run (every shipped run): 0 added cycles per gameplay
  frame.** No site is patched; the gameplay instruction stream is v0.5.1's.
  Cold paths only: `region_disarm`'s empty replay (+22 cycles at the boss
  entry and frontend entry, display off) and the loader's replay call.
- **Installed (P3 onward)**, per stock object: the four figures in §12.2.
  Per region Light tick, MEASURED: **98 cycles** from `_asm_m3_tick`'s entry
  to the handler and back - 29 of them `cc2_valid` and its branch, which every
  free Light already pays, 69 the hook's region branch, `region_run_call` and
  the dispatcher. The handler's own work comes on top. The design's 45-75
  cycle range for checked dispatch/ABI holds for the 69 (P3 should count it in
  its stress arithmetic).

### 12.6 What P3 (Lockbolt) must respect

1. Region slots carry record offset 0; never call stock per-record code for
   them (`light_reload` reads the Raider's pauses).
2. Write `region_light_score[slot]` and `light_hp` on the first tick
   (`light_burst_left` = 0); a hit cannot land before it (collisions run before
   `light_update`, where the admission and the first tick happen).
3. Fire through the return value only, after `light_take_token`; never write
   the shot pool.
4. Claim only Light waves without an M3 path (`wave_path` = `$FF`); a pathed
   wave would also give the slot an M3 path segment. Validate the binding at
   build time.
5. Keep the hooks byte set only when INSTALL is implemented; keep looks
   `n < look count`; keep the run's state in the window or in the slot fields.
6. Any new resident byte, or a fifth site, needs its own costing: the C1 holes
   used here are 72/73 and 8/12 B full; STARFIELD's hole has 245 B left, and
   its bytes pack into the initial block (19 B of free envelope today).
7. The quick routes and the region's own levels (L2, L3) must be measured with
   the hooks installed: the stock-path costs above apply to every Light of an
   installed level.

## 13. P3 as built (VS65-167) — Lockbolt, region 1's first region enemy

Owner decision of 2026-12-03 14:39: Lockbolt as recommended in
[region enemies v1](region-enemies-v1.md#lockbolt--lane-ambush) - it brakes
and fires one laser into one committed, telegraphed lane; at most one live; it
replaces one stock space wave; the basic weapon can beat it. Built on the P2
hooks (§12) in **region 1's run only** (levels 1-3); runs 2-4 stay empty. An
**OWNER-SMOKE CANDIDATE**. MEASURED on the normal build unless marked.

### 13.1 Sources and build path

| Part | File | Bytes in the run |
| --- | --- | ---: |
| Authored content: look, telegraph rows, tuning, bindings | `assets/regions/region-1.json` → `scripts/region-content.mjs` | look 16 |
| Behaviour (claim, flight, telegraph decision, fire, retirement) | `src/c/region-lockbolt.c`, cc65 `-Oirs` | 623 (code 596, tables 15, state 12) |
| ASM half: C aliases, the telegraph's glyph write | `src/hybrid/region-lockbolt.s` | 58 |
| P2 hook dispatch, `FN_LOOK`, `FN_INSTALL`, site tables (every hooked run) | `src/hybrid/region-run.s` | 157 |
| Header + dispatcher's identity path | `src/hybrid/region-run.s` | 8 |
| **Run payload** | `build/region-run-1.bin` | **862** of 1,405 (543 B free; an empty run uses 18) |

The **run-side C path** (§12.6 item 5): the build compiles the C with the
header the asset generates, refuses any cc65 software-stack or zero-page
helper (as for every resident C module), drops the `.importzp` lines and the
`.import` lines the ASM half answers by alias (`_light_x = LIGHT_X`, ...;
names from the generated `build/region-run-imports.inc`, three added: 
`LIGHT_CODE`, `M3_ARMED_PATH`, `REGION_DIFFICULTY`) and includes the output in
the run. An import nobody aliases fails the build.

**Bindings** name a wave as the build compiles the level (sector and wave
1-based; the campaign may add sectors to a level file, so level 2's first
authored swarm is compiled sector 2) and must match the archetype and path
they replace, a free Light wave of a space sector with at least the member
count. Resolved to the Director's level-wide wave index at build time; a
debug build whose level is another source drops a binding that no longer
fits. **The level images are unchanged**: with the run absent or disarmed the
wave flies as authored.

| Level | Wave (compiled) | Index | Replaces | Lanes (left, right) |
| --- | --- | ---: | --- | --- |
| 1 | sector 4 wave 3 | 5 | 4 Wingmen, cross-weave (row 96), post-capital swarm | 100, 144 |
| 2 | sector 2 wave 2 | 1 | 4 hunter Interceptors, swoop-return, opening swarm | 92, 152 |
| 3 | sector 4 wave 2 | 8 | 4 needle Interceptors, scatter-dive, post-capital swarm | 108, 140 |

### 13.2 Behaviour

- **Claim** (`FN_WAVE_ARM`): region record 0, look `$C0`, **2 members**,
  spacing 160 frames, and the armed M3 path dropped (`m3_armed_path` =
  `$FF`). Two ABI additions to §12.3: the claim may write the member count
  (`REGION_WAVE_REMAINING` = `$80FC`, `STATE_WAVE_REMAINING`, which the
  Director loads into the stepper only after the hook - the build checks
  `director.c` still defines it there) and drop the armed path, which makes a
  pathed WaveDef claimable (§12.6 item 4 asked for pathless waves; L2 and L3
  have none). A Light wave excludes every other Light wave and every Heavy
  formation (the wave lock), so a Lockbolt flies with debris, capsules and
  leftover shots only.
- **Flight** (C, per slot: `light_burst_left` = phase, `light_fire_timer` =
  timer, `light_loops` = flank): enter 32 HPOS outside its lane on its flank,
  3 lines a frame then 1 from row 40 (the brake), one cell toward the lane
  every 4th frame; hold at row 64 (a whole ring row: drawn from the pair, never
  the shifted quad); **warn** 48 / 40 / 32 frames (ROOKIE / PILOT / ACE);
  **fire** one LASER (weapon class 2) with the frame's token (no token within
  16 frames: no shot); recoil 12; exit 2 lines a frame up, one cell toward its
  flank every other frame, retired at the top. Longest life 135 frames <
  spacing 160: one live at a time (test-enforced over a whole wave).
- **Telegraph**: glyph rows 5-7 of its pair switch between the look's barrel
  and a **one-pixel white needle in the bolt's column**, 4 frames each, then
  armed for the last 8 frames; back on the fire frame. The bolt is the stock
  LASER (steel trail, white head) and travels; the needle never leaves the
  ship (the boss-laser lesson, VS65-160: the warning thin and unlike the shot).
  Two drafts were rejected on Atari800 frames: a red tip under the barrel
  (read as the body one pixel longer) and a 2-pixel white needle (wider than
  the bolt).
- **Class rules reused**: Light contact damage (3 / 5 / 7 tenths), the
  Interceptor's LASER bolt (one tenth), HP 3 (the Interceptor's), the
  survived-hit flash, the stock kill/breakup; 20 points through P2's per-slot
  score.

### 13.3 Cycles (MEASURED)

- **Lockbolt tick**, `_asm_m3_tick` entry to RTS on the harness (P2's 98-cycle
  dispatch included): enter 415, warn 508 (a telegraph toggle frame), fire
  573, exit 410; a stock path tick is 333-437. The telegraph write is 6 glyph
  bytes, only on a change.
- **Natural routes**: the worst frame with a Lockbolt live is **29,617**
  cycles (L3 ACE) over 18 Lockbolts in the nine L1-L3 routes, 0 misses; each
  route's own worst frame lies elsewhere (L3 PILOT 32,253, v0.5.1 32,241).
- Installed-hook costs (§12.2) now apply on L1-L3: +13 per free stock Light
  tick, +60 per unclaimed Light wave arm, +8 per stock Light kill.

### 13.4 What changed outside the run

Nothing resident: the boot is 97 + 110 = 207 sectors, the initial block's
content unchanged; the boot bytes that differ are the guard sums of region
1's art run and run (the loader in the art tail names the run's fold).
Harness only: the trace observer counts a region kill at
`region_add_score` + 3 (`DFSUMMARY_SCORE_REGION`; the region branch skips
`light_add_score`), pinned in `tests/region-lockbolt.test.mjs`.

## 14. T1 as built (VS65-169) — the region phase kit; the Lockbolt as data

Owner decisions of 2026-12-03 ([campaign enemies v2](campaign-enemies-v2.md),
task T1, on branch `docs/vs65-168-campaign-enemy-progression`): a data-driven
**phase kit** and, later (T2), per-level runs. This task rewrites §13's
hand-written Lockbolt as kit data with **identical gameplay**; region 1's run
still serves L1-L3 and runs 2-4 stay empty. An **OWNER-SMOKE CANDIDATE**.
MEASURED on the normal build unless marked.

### 14.1 The kit

One C interpreter (`src/c/region-kit.c`, cc65 `-Oirs`, no software stack)
flies every region Light of a run from generated data
(`scripts/region-content.mjs` → `build/region-N-kit.h`):

- **Type record** (7 B): HP, BCD score, look key `$C0 | n`, member count,
  spacing, entry offset, first phase. Plus its look (16 B) and two 7-B
  telegraph groups (glyph row + both glyphs' three rows, armed and plain) in
  the ASM half.
- **Phase** (5 B, structure of arrays): `dy`; lateral cadence (every 1/2/4
  frames, at a chosen frame of the cycle) and target (the binding's lane for
  the member's flank, the flank's playfield edge, or the player's column);
  telegraph (blink 4/4 with the last 8 frames steady, or steady); end (after
  N frames, once y >= row, hold at a ring row until on the target, fire a
  weapon class with the frame's token within N frames, top exit, bottom
  exit); argument (a number or a per-difficulty triple); keep the timer into
  the next phase; next phase.
- **Binding** (5 B): level, the Director's wave index, type, two lanes.
- **Generic telegraph** (`src/hybrid/region-kit.s`, `region_kit_tip`): the
  type's three rows into the ticked slot's pair, only on a change; unrolled.
- **ABI veneer** (`region_tick` in the ASM half): copies the slot's phase,
  column, row and timer into the C's statics with one slot index and back
  after (cc65 reloads the index for every indexed access; MEASURED 157 cycles
  in C, ~100 in the veneer).
- **Optional verbs** compiled only into a run whose scripts use them
  (`KIT_HAS_PLAYER`, `KIT_HAS_BOTTOM`): the player-column target (aimed as a
  stock path aims, `(PLAYER_X + 6) & $FC`, clamped) and the bottom exit.
  Region 1's run has neither.
- **The build simulates every type** with the kit's reference model
  (`simulateKitFlight`, frame for frame the C) on every binding, flank,
  difficulty and three player columns, the token refused for each fire's
  whole wait: every column stays on the playfield, every member retires, and
  the spacing must exceed the longest life (one member live at a time). It
  also refuses a hold off a ring row, a blink on an untimed phase, a top exit
  that does not climb, an unknown phase, argument or weapon.

A test-only **kit probe run** (`assets/regions/kit-probe.json` →
`build/region-run-kit-probe.bin`, never on the disk) has two types whose
scripts between them use every verb, both optional ones included.

### 14.2 The Lockbolt script (`assets/regions/region-1.json`)

| Phase | dy | Lateral | Telegraph | Ends | Next |
| --- | ---: | --- | --- | --- | --- |
| enter | +3 | lane, every 4th frame | — | y >= 40, timer kept | brake |
| brake | +1 | lane, every 4th frame | — | hold at row 64 on the lane | warn |
| warn | 0 | — | blink | `warn` frames (48 / 40 / 32) | fire |
| fire | 0 | — | steady | LASER with the token, within 16 frames | recoil |
| recoil | 0 | — | — | 12 frames | exit |
| exit | -2 | flank edge, every 2nd frame (odd) | — | top exit (retired below row 26) | — |

HP 3, 20 points, 2 members, spacing 160, entry 32 HPOS outside the lane; the
same three bindings as §13.1. The build's simulated longest life is **134
frames** (§13.2's closed-form bound was 135).

### 14.3 Equivalence with §13 (MEASURED)

- **Lockstep on the 6502**: VS65-167's `region-run-1.bin` and the kit's, each
  in its own harness machine on this tree's resident image, through whole
  claimed waves on all three bindings and difficulties, with the token free,
  starved through both fire waits, and denied two frames in three: **27 of 27
  cases RAM-identical every frame** outside the run window, the stack page and
  the region slots' `light_burst_left` / `light_fire_timer` (the kit encodes
  phase and timer differently; nothing else reads them for a region slot).
- `tests/region-lockbolt.test.mjs` (VS65-167's nine tests) passes on the kit,
  reading the tuning from the type; only the cost bound changed (§14.4).
- `tests/region-kit.test.mjs`: the script under the reference model equals a
  port of VS65-167's handler on 432 binding/flank/difficulty/token cases; the
  6502 run equals the model frame for frame (column, row, liveness,
  telegraph, shot) for both members of every binding and difficulty, token
  free and starved; the probe's two types likewise at two player columns.
- Natural routes: §14.5.

### 14.4 Bytes and cycles (MEASURED)

| Part | §13 (VS65-167) | Kit (VS65-169) |
| --- | ---: | ---: |
| Header 8 + look 16 | 24 | 24 |
| P2 dispatch, `FN_LOOK`, `FN_INSTALL`, site tables | 157 | 157 |
| ASM half (aliases, telegraph tables and write; kit: + veneer) | 58 | 159 |
| C (kit: interpreter code 686 B + generated data 55 B + state 17 B) | 623 | 758 |
| **Run 1 payload** (of 1,405) | **862** (543 free) | **1,098** (307 free) |

Generated data per **further type**: 7 + 5 per phase + 15 telegraph + 16 look
(+ 3 per new difficulty triple) — a six-phase type like the Lockbolt **68 B**,
a three-phase one 53 B — plus **5 B per binding**. Fixed kit cost in a run:
1,098 − 70 (the Lockbolt's data) − 16 (its look) = **1,012 B** with no
optional verb.

Tick, `_asm_m3_tick` entry to RTS on the harness, worst per phase (P2's
dispatch included): **enter 709** (the brake's last frame loads two phases,
the warning's through the difficulty table), **warn 631**, **fire 703**,
**exit 475**; §13's handler 415 / 508 / 573 / 410. A tick without a phase
change or telegraph write costs 474-532.

MEASURED in a build with a second, six-phase type (a copy of the Lockbolt's
script) added to region 1: run payload 1,098 → **1,166 B (+68)**; one more
binding → 1,171 B (+5).

### 14.5 Gates (MEASURED)

- **Natural routes**: 36/36 campaign-win routes reach their summaries, 0
  misses, frame counts and peak wall cycles **identical to VS65-167** in all
  36 (worst 32,253, L3 PILOT); L4-L12 are therefore v0.5.1's. The nine L1-L3
  routes, re-run on the parent with traces kept, are **game-state-identical
  every frame**: 420 trace columns (every column but the timing ones) equal
  on every row; Lockbolt-live frames 236 / 164-220 / 204 as before.
- **Where the kit's cycles go**: on frames with a Lockbolt live the extra
  tick time is absorbed before the line-238 fence wait: `wall_cycles` moves
  within raster jitter (median 0, ±24), the worst fence margin on those
  frames drops by **30-114 cycles** (to **6,378** at the tightest; GO >= 500),
  and every route's own worst fence margin is unchanged.
- **Quick check**: capital Spread NORMAL 31,549, capital-960 31,873 (=
  VS65-167), 0 misses.
- **Boot**: 97 + 110 = 207 sectors; the ATR differs from VS65-167's only in
  region 1's run (sectors 752-760), its art run's loader (597, 606) and their
  guard sums in the boot (16, 97, 192-193). Cold boot (SIO patch off)
  1,372 / 1,363 host frames to the interactive menu, START GAME to gameplay
  1,838 / 1,829, 319 reads: every milestone identical to VS65-167.
- **One-Light ESTIMATE for later types**: the campaign's worst one-Light
  scene (31,890, L7 PILOT, VS65-168) with the kit's worst tick instead of the
  cheapest stock tick: 31,890 − 333 + 709 = **32,266** ≤ 32,568, if the tick
  fell inside the wall window at all (on the Lockbolt's frames it did not).

### 14.6 What T2 and the type tasks inherit

- A type is data plus, when it needs a verb the kit lacks, a small kit
  addition compiled only into the runs that use it (the `KIT_HAS_*`
  pattern). Region 1 has 307 B free: four more six-phase types with a binding
  each (73 B) fit.
- The hit-disposition hook (T4) is not in the kit; shield types need it.
- `tests/region-kit.test.mjs`'s 6502-vs-model comparison is the template for
  every new type: fly each binding on every difficulty, token free and
  starved, and compare frame for frame.

## 15. T2 as built (VS65-174) — one region run per level

Owner decision of 2026-12-03 ([campaign enemies v2](campaign-enemies-v2.md)
§2.3, §5 task T2): **one run per level** with the §14 phase kit, so a region
type can come back on any later level (a per-region run is full with one
region's own reveals). The Lockbolt stays on L1-L3 with identical gameplay;
L4-L12 get empty runs. An **OWNER-SMOKE CANDIDATE**. MEASURED on the normal
build unless marked.

### 15.1 Disk and loader

- **Twelve 11-sector runs**, each the whole window `$0C00-$117F` and read
  whole at every START GAME (load time does not depend on content). Levels
  1-4 take the four slots the per-region runs had (**752-795**), levels 5-12
  follow the menu code's reservation (796-835) in the free tail
  (**836-923**). The disk identity names the new reservation
  (`regionRunCount` 12, `regionRunLowCount` 4, `regionRunHighBaseSector`
  836), so its layout id and the guard's identity block change.
- **Header format 3**: byte 3 is the run's **level** (1-12; it was the
  region). The identity query (function 0) answers the level.
- **Loader** (`src/hybrid/summary-region.s`, still one link per region in its
  art run's 152-B tail): a three-row table - first sector and expected fold
  of the region's three level runs - indexed by the level image's id
  (`$A603`, read and checked before the loader runs). After the read it
  checks the fold of that row, the 3-byte marker (`RG`, format) and the
  header's level byte against the level id. An id outside the region's three
  (a debug image) reads nothing and plays as with the run absent. The
  stale-run and undo-list rules (§10, §12) are unchanged: the arm byte is
  cleared and the undo list replayed first, so level 3's hooks never reach
  level 4.
- **Nothing resident changes** (0 B): no reader directory entry, no resident
  table; boot stays 97 + 110 sectors.

### 15.2 Content: a type library and one bindings list

- `assets/regions/types/<name>.json`: one type a file (the §14.1 type:
  look, telegraph rows, HP, score, count, spacing, entry offset, phase
  script). The Lockbolt is `types/lockbolt.json` (§14.2's script, unchanged).
- `assets/regions/bindings.json`: every binding of the campaign, with its
  level. A level's run carries the types its bindings name, in order of first
  binding (look key `$C0 | n`), and those bindings; a level with no binding
  gets the empty run (identity only, never executed).
- `assets/regions/region-1.json` is gone; `assets/regions/kit-probe.json` (test only)
  is a level 2 file with its own types and bindings.
- **The kit's binding loses its level byte** (4 B a binding, was 5): a run is
  one level's, and the loader admits it only under that level's image. The
  wave arm's search is one binding long on L1-L3 (was three).
- `scripts/region-content.mjs` (`loadLevelContent`) resolves and validates a
  level's content; the build refuses a binding of another level in a run.

### 15.3 Bytes, sectors, load time (MEASURED)

| Measure | Base (`62be9a9`, per region) | Per level (VS65-174) |
| --- | ---: | ---: |
| Runs on the disk | 4 x 11 = 44 sectors (752-795) | 12 x 11 = **132** (752-795, 836-923): **+88** |
| Free disk sectors (scan of the ATR) | 273 | **185** (free tail now 924-1040, 117) |
| Boot (initial + extension) | 97 + 110 | 97 + 110 (unchanged) |
| Resident bytes | — | **0** |
| Loader in each art run's tail (of 152 B) | 93 | **134** (+41; 18 free) |
| L1-L3 run payload (of 1,405 B) | 1,098 (one run, 3 bindings) | **1,076** each (329 free): kit data 59 B (binding 4 B) |
| L4-L12 run payload | 18 (empty) | 18 (empty; 1,387 free) |
| Sectors read per START GAME | 11 | 11 |
| START GAME to gameplay, every level, cold boot (SIO patch off, BASIC off / on) | f1,838 / f1,829 | **f1,838 / f1,829 on all 12 levels: 0 frames** |

The ATR differs from the base only in the guard sums and identity block in
the boot (sectors 16, 97, 192-193), the summary module's art sums (597), the
identity sector (598), the four art runs' tails (605-606, 612-613, 619-620,
626-627) and the runs (752-795, 836-923). Atari800's drive model has no seek
time, so a run at 913 loads exactly as one at 752. On a mechanical drive the
head travels further for L5-L12 (ESTIMATE: a few frames); SIO2SD, the
owner's hardware path, has no seek.

### 15.4 Equivalence and gates (MEASURED)

- **Lockstep on the 6502** (base `62be9a9`'s region 1 run, three bindings,
  against each of the L1-L3 level runs, each in its own harness machine on
  the same resident image): **27/27 claimed waves RAM-identical after every
  frame** (3 levels x 3 difficulties x token free / starved / late; only the
  run window and the stack page excluded), and wave indices 0-11 armed on
  each level under both runs: **36/36 identical** (the bound wave claimed,
  the rest stock).
- **36 natural campaign-win routes** against the base re-run by this task:
  **36/36 reach their summaries** (L12 `campaign-complete`), **0 misses, 0
  overruns**, frame counts and peak wall cycles **identical in all 36**
  (worst **32,325**, L10 ROOKIE). The nine L1-L3 routes are
  **game-state-identical every frame** (420 trace columns, all but the timing
  ones); Lockbolt-live frames and their worst (29,626) unchanged.
- **Quick check**: capital Spread NORMAL **31,549**, capital-960 **31,873**
  (= base), 0 misses.
- **Cycles**: the kit tick is unchanged (harness worst enter 709, warn 621,
  fire 703, exit 475); the wave arm is 14-74 cycles cheaper on L1-L3 (one
  binding to search instead of three).
- **Boot / START GAME** (SIO patch off, BASIC off / on, plain and god):
  interactive menu f1,372 / f1,363, gameplay f1,838 / f1,829, 319 reads, 0
  retries - identical to the base.
- **Every level from a cold boot** (each `--campaign-start=N` variant, SIO
  patch off): each level's START GAME reaches gameplay at f1,838 /
  f1,829 with 319 reads and 0 retries, as on the base; the highest sector
  read shows L5-L12 reading their own runs (846 ... 923).
- **Harness, one session**: a cold START GAME then L2-L12 in order through
  the continue path - each START GAME reads only its own run, arms it, the
  Lockbolt's hooks on L1-L3, none from L4 (`tests/region-run.test.mjs`).

### 15.5 What the type tasks inherit

- A new type is `types/<name>.json` plus its bindings in `bindings.json`; a
  recurring type is just another binding on a later level (its data, ~52-68
  B plus 4 B per binding, lands in that level's run only).
- Each level's run has its own room: L1-L3 1,076 of 1,405 B (329 free) with
  the Lockbolt; L4-L12 1,387 free before the kit's fixed ~1,000 B.
- The loader has 18 B left in each art-run tail (134 of 152 B).

## 16. T5 as built (VS65-195) — the Scuttle, the second region type

Owner brief of 2026-12-06 ([campaign enemies v2](campaign-enemies-v2.md) §3
reveal table, §5 T5): the Scuttle ([region enemies v1](region-enemies-v1.md),
"Scuttle") is **L3's reveal** and recurs on **L4 and L6**. It is pure kit data
(`assets/regions/types/scuttle.json`): no kit verb, no resident byte, no
loader change. An **OWNER-SMOKE CANDIDATE**. MEASURED on the normal build
unless marked.

### 16.1 The type

- **Look**: a catamaran, two hostile-hue hulls (`R`, COLPF3) and a bridge, a
  hollow centre, bright engine ports (`W`, the level's highlight): 26 R / 6 W,
  81 % hostile (the `WRW` recipe of [friend/foe colours](friend-foe-colours.md)
  §5). The armed cell drops a pod into the gap down to row 7 and flares the
  bows: the open catamaran becomes a closed trident (+10 lit pixels), a change
  of silhouette, not of colour.
- **New generator field `look.onWhiteHighlight: "R"`** (owner rule: never the
  player's white): in a run whose level highlight has hue 0 (white or grey -
  L4 of the Scuttle's levels), every `W` pixel of the look and the armed rows
  is compiled as `R`. `scripts/region-content.mjs` reads the highlight from
  the compiled level image (`levelHighlight`); the manifest records
  `highlightAsHostile`. 0 run bytes (other values in the same tables).
- **Script** (four phases): `enter` dy +2 with one cell toward the lane every
  4th frame to row 64 (the hover row, a whole ring row) - a diagonal that
  stops two cells short; `warn` blinks the pod 48 / 40 / 32 frames (the
  Lockbolt's triple, shared in L3's run) while it sidles the last two cells
  into its lane; `fire` one PULSE (weapon class 1, the Wingman's shot, stock
  damage) with the frame's token, none within 16 frames; `exit` dy -1 with one
  cell toward the flank's edge every other frame, retired at the top.
  HP 2, 20 points, two members 140 frames apart (longest life 138: one live).
- The warning lengths start the blink dark (`(arg >> 2) & 1 = 0`): with
  44 / 36 / 28 the pod's first glyph write landed on the dip's last frame,
  which already loads two phases (929 harness cycles).
- A survived hit while the pod shows streaks for one frame (VS65-194's kit
  rule), three otherwise (`tests/region-scuttle.test.mjs`).

### 16.2 Bindings and bytes (MEASURED)

| Level | Wave (compiled) | Replaces | Lanes | Run B of 1,405 | Free |
| ---: | --- | --- | --- | ---: | ---: |
| 3 | s1 w2 (index 1), the opening swarm | Interceptor `loop-back` ×3 | 96 / 152 | 1,266 (+82; Lockbolt + Scuttle) | 139 |
| 4 | s2 w1 (index 3), the second swarm | Interceptor `hook-climb` ×4 | 88 / 160 | 1,174 | 231 |
| 6 | s5 w2 (index 12), after the capital | Interceptor `breach-recoil` ×4 | 100 / 148 | 1,174 | 231 |

L3's binding is listed after the Lockbolt's, so the Lockbolt keeps `$C0` and
the Scuttle is `$C1` there; on L4 and L6 it is `$C0`. The gauntlet tools key
region statistics per type, campaign-wide (`regionTypeKeys`: Lockbolt 192,
Scuttle 193). A type in a run: 7 B record + 4 × 5 B phases + 4 B binding +
35 B telegraph + 16 B look; the C grows 31 B on L3 (two-entry tables). Boot
97 + 110 sectors, disk and loader unchanged.

### 16.3 Cycles and gates (MEASURED)

- **Tick** (`_asm_m3_tick` entry to RTS on the harness, worst over L3/L4/L6):
  enter 704, warn 799, fire 813, exit 483 (Lockbolt 708 / 712 / 794 / 474).
- **Gauntlet** (36 natural + 36 aggressive + quick): 0 misses, worst natural
  32,169, aggressive 32,061; quick capital Spread NORMAL 31,539, capital-960
  31,876. Worst frame with a Scuttle live 29,711 (L6 ACE).
- **Scuttle on the natural routes**: met twice on all nine L3/L4/L6 cells;
  7 kills of 18 (39 %), 11 escapes, 11 pulses, 2 hull tenths in all (L6), no
  death; median admission-to-kill 52 frames.

### 16.4 What the next type tasks inherit

- L3's run has 139 B left, L4's and L6's 231 B (a second type ~80 B each).
- `look.onWhiteHighlight` serves any later type that must avoid white on
  L4, L7, L9, L10 and L12.

## 17. Gauntlet round 1 of the Scuttle (VS65-198) — armed frames, allied cap

Inputs: graphics critic VS65-196 (G1 major, G2 minor), play tester VS65-197
(P5/P6/P8 cells; proposals F5, F8). An **OWNER-SMOKE CANDIDATE**. MEASURED
on the normal build unless marked.

### 17.1 The kit's armed frames

- **New look fields** `look.armed.pulse` and `look.armed.hit` (each a span of
  rows over the armed cell; a hit frame needs a pulse frame; each must differ
  from the armed cell and the look). `scripts/region-content.mjs` emits the
  extra telegraph groups (armed, plain, pulse, hit), `KIT_TYPE_OFF` /
  `KIT_TYPE_HIT` (tip states 2 / 3 or 0) and `KIT_HAS_FRAMES`; a run with no
  such type compiles the C it had (L2's run is byte-identical).
- **`region_kit_tip`** takes a tip state in A (0 plain, 1 armed, 2 pulse,
  3 hit): a 4-byte state table plus the type's group offset, byte-neutral.
- **Blink**: the dark half of a blinking telegraph is the type's pulse frame,
  so the warning never shows the rest pose; the phase's first frame (timer 0)
  keeps the look, so no glyph write lands on the transition frame (the
  929-cycle case of §16.1). The model (`simulateKitFlight`) reports state 2,
  and the 6502 matches it on every shipped binding.
- **Hit while armed**: at the tick's end, where VS65-194's one-frame trim
  already reads `light_flash`, a type with a hit frame shows it for one frame
  and clears the streak bit - no streak frame while the warning shows. The
  Lockbolt keeps VS65-194's one-frame streak. A hit on a blink edge writes the
  cell twice that frame (ESTIMATE ~190 cycles, that frame only).

### 17.2 The Scuttle

- **Armed pose (a body flip)**: rest is top-heavy (wide hulls, short tips);
  armed is bottom-heavy - a narrow spine, lowered shoulders and three prongs
  (two claws and the bright lance) to the bottom row. 34 of 64 pixels change
  silhouette (VS65-195's pod: 18). Pulse: the claws snap in and the muzzle
  flares (16 pixels from the armed cell, a change of shape on one-colour L4).
  Hit: the shoulders flash to a hollow outline, the lance goes dark; lance and
  claws stay. All cells 100 % hostile, no allied steel, no white on L4
  (`scripts/friend-foe-colours.mjs`).
- **Withdrawal**: one cell toward the flank every 4th frame (was every 2nd);
  the climb is unchanged (40 frames), longest life 138.
- **Tick** (harness, worst over L3/L4/L6): enter 715, warn 846, fire 808,
  exit 483 (VS65-195: 704 / 799 / 813 / 483; bound 860). The warn worst is a
  pulse write on L3, whose pulse group crosses a page (+16 over L4/L6).

### 17.3 The Lockbolt and the lanes

- Lockbolt recoil 20 -> 28 frames (longest life 150, spacing 160); its tick
  on L3's shared kit: 715 / 741 / 797 / 481.
- Lanes from 69 flown variants: L2 Lockbolt 108/140, L3 Lockbolt 100/144,
  L4 and L6 Scuttle 92/156 (waves unchanged).

### 17.4 The allied broadside cap

The warning's charging cap is the slot's missile (M1/M2, COLPM1/COLPM2: the
Heavy palette or `$1C`), not a glyph. `broadside_warning_colour` (13 B in
`launch_flash_layout_pad`) writes `COLPM1`+slot from `BROAD_OWNER` each
warning frame: allied the allied shell's cyan (`GAMEPLAY_COLPF2`), enemy
`BROADSIDE_WARNING_COLOUR`. A capital sector carries no Heavy, so the
registers are the missiles' there. No pinned address moves; the BROADSIDE
record grows one sector (5,484 B packed; [memory map](../memory-map.md)),
cold boot +4 frames (1,376 / 1,402). ~21 cycles a live warning a frame
(ESTIMATE); quick routes Spread 31,539, capital-960 31,876 (unchanged).

### 17.5 Gates

Normal build; region tests; 36 natural + 36 aggressive + quick routes, 0
misses, worst 32,169 / 32,061; +8 s (smallest 9.36 s); boss curve
re-measured (L3 M/H, L6 moved), `boss-order-scale` 8/8. Open P-cells (route
divergence, [balance notes](../balance-backlog.md)): P8 L3 PILOT, P5 L3 ACE,
P8 L4 ACE.

## 18. T4 as built (VS65-202) — the hit-disposition hook

Owner decisions of 2026-12-03 ([campaign enemies v2](campaign-enemies-v2.md)
§3.3, §7 item 4; [decision](../decisions/2026-12-03-hit-hook-and-blocked-shots.md)):
Shutter, Sever and Gatekeeper get a hit hook, and a shot blocked by a shield
counts as a miss for accuracy. This task builds the hook and the kit's two
dispositions; no enemy uses them yet (T7 Shutter is the first). An
**OWNER-SMOKE CANDIDATE**; the game plays as VS65-198. MEASURED on the normal
build unless marked.

### 18.1 The site and the resident hook

- **Site**: light_shot's `JSR WEAPON_ROLES_LIGHT_HIT` operand
  (`region_site_hit` = `light_shot` + 76, asserted in the kernel: a global
  label inside light_shot would fence its cheap locals), the kernel's
  confirmed hit of a player PairShot on a live Light. It is the only path by
  which a shot damages a Light (the other caller of `enemy_light_hit` is body
  contact, which the hook does not touch).
- **Install-only**, with P2's discipline (§12.4): a run patches it in its
  INSTALL only when it assembles with `REGION_RUN_HIT` (the build defines it
  for a level whose types have a shield phase or the Spread cap), records the
  two bytes in the resident undo list (now 11 bytes: 9 + 2, `REGION_HOOK_SITE_BYTES`)
  and every disarm (boss entry, frontend, the next START GAME) puts them back.
  A run without it installs the nine P2 bytes it always had. **No shipped run
  sets it**: light_shot keeps its stock bytes on every level (test-enforced).
- **`region_hit_hook`** (27 B, BROADSIDE's C1 hole at `$5E10`: an extension
  record with 102 B of room, so no boot sector and no transport sector; the
  hole is resident in every phase). Entered like `WEAPON_ROLES_LIGHT_HIT`: A
  the shot's Spread tags, X the shot, Y the slot. A stock slot pays a push,
  the record load, the untaken branch, a pull and the jump; a region slot
  (record 0) asks the run through `region_run_call` (`REGION_RUN_FN_HIT` = 5).
  A refused call (the run gone) is a plain stock hit with no Spread bonus.

### 18.2 The kit's disposition

- **Data**: a phase's `"shield": true` (`ph_end` bit 7, the last free bit of
  the phase encoding) absorbs player shots for that phase; a type's
  `"spreadCap": true` makes a Spread hit on a member at full HP deal one
  point (`KIT_TYPE_CAP` holds the capped type's full HP, 0 otherwise - never
  a live Light's HP).
- **C decides, ASM executes**: the run's veneer (`region-kit.s`
  `region_hit`) loads the slot's phase and the shot's Spread tags into the C
  statics; `region_c_hit` leaves the tags the stock hit may use (0: a plain
  hit) or `$FF` (absorb). The veneer then calls `WEAPON_ROLES_LIGHT_HIT` with
  those tags (the Spread bonus, the shot spent, the hit stat,
  `enemy_light_hit`), or spends the shot itself and returns 0: no damage, no
  hit stat (`stats_light_hit` is not reached, so accuracy counts the shot as
  a miss - owner decision), and the kernel's survived-hit flash.
- **Reference model**: `kitHitDisposition` in `scripts/region-content.mjs`;
  compiled only into a run that uses a shield or a cap (`KIT_HAS_HIT`,
  `KIT_HAS_SHIELD`, `KIT_HAS_CAP`).
- **Test-only hit probe** (`assets/regions/hit-probe.json` →
  `build/region-run-hit-probe.bin`, never on the disk): one type (drop,
  closed and shielded 24 frames, open, PULSE, climb) with both verbs;
  `tests/region-hit-hook.test.mjs` shoots it through the real light_shot.

### 18.3 Bytes (MEASURED)

| Item | Bytes |
| --- | ---: |
| `region_hit_hook` (BROADSIDE, `$5E10-$5E2A`) | 27 |
| Undo list 9 → 11 entries (STARFIELD region core 63 → 69 B) | +6 |
| **Resident total** (region core, hooks, wave arm, hit hook) | 143 → **176** |
| BROADSIDE record (packed, of 44 sectors) | 5,484 → 5,509 (102 B room) |
| Initial block content / envelope | 12,384 → 12,383 / 33; 97 sectors |
| Boot + transport sectors | 97 + 111 = **208** (unchanged) |
| Cold boot, frontend (BASIC off / on) | **1,376 / 1,367** host frames (unchanged); START GAME → gameplay f3,396 |
| Shipped runs L2 / L3 / L4 / L6 | 1,184 / 1,357 / 1,263 / 1,263 B (unchanged; two INSTALL operand bytes differ) |
| A run with the disposition | **+107 B** (veneer 44, C 48 + 2, dispatcher 7, site table 6); hit probe 1,279 B vs 1,172 B for the same type without it |

The plan's estimates were 20-30 B resident (27 + 6 for the undo list) and
60-100 B of run (107).

### 18.4 Cycles

- **Harness** (light_shot entry to RTS, the shot on a live Light, HP 3):
  stock hit 241 (basic) / 263 (Spread). Installed, a **stock** Light's hit is
  the stock hit plus **16** (+8 more on a kill: P2's score hook), result and
  RAM byte-identical. A **region** hit: absorbed **351** (+110), normal
  **426** (+185), a capped Spread hit **426** (+163 over a stock Spread hit).
  Hit frames only; 0 on every shipped level.
- **Native, the worst one-Light level** (L7, where VS65-168 measured the
  campaign's worst one-Light scene, 31,890): a scratch build with the probe
  type bound on L7's opening swarm (s1 w2), its 3 natural and 3 aggressive
  routes: 0 misses, 0 frames over 32,568; the natural bot lands 4 hits on the
  type per route, 2 of them absorbed; the worst frame with a hit on it
  **28,639** (absorbed 28,600), with the type live 29,491; the routes' own
  worst frames 31,877 / 32,184 / 32,121 lie elsewhere.
- **ESTIMATE, the worst case**: a whole Spread volley (three shots) landing on
  a region Light in one frame of the worst one-Light scene: 31,890 + 3 × 185
  = 32,445 ≤ 32,568 - and light_shot runs in the PairShot scan before the
  line-238 fence, where VS65-169 saw the kit's extra cycles absorbed (fence
  margin, not wall cycles).

### 18.5 Equivalence and gates (MEASURED)

- **RAM lockstep**: VS65-198's build and this one, each in its own harness
  machine, every Lockbolt and Scuttle binding (L2, L3 ×2, L4, L6) × 3
  difficulties × token free / starved / late, with a PairShot fired through
  light_shot at the live member every 23rd frame (basic and Spread
  alternately): **45/45 waves identical after every frame** (18,735 frames,
  72 hits), outside the run window, the stack page, the region core and the
  65 bytes that differ between the two images before any frame (boot-time
  packed-stream tables, one byte of the boot-only loader bitmap, the moved
  `region_hooks_restore`, the hook and `region_disarm`'s operand).
- **Gauntlet** (36 natural + 36 aggressive + 2 quick routes): every route's
  metrics **identical** to VS65-198's (72/72); 0 misses, worst 32,169 /
  32,061, quick 31,539 / 31,876; P1-P9 pass against VS65-198 (P10 is a round-2
  fixture).

## 19. T6 as built (VS65-204) — the Spire, the third region type

Owner brief of 2026-12-07 ([campaign enemies v2](campaign-enemies-v2.md) §3.4
reveal table, §5 T6): the Spire ([region enemies v1](region-enemies-v1.md),
"Spire") is **L4's reveal** and recurs on **L5 and L7**, where the table also
brings the Lockbolt back. Pure kit data (`assets/regions/types/spire.json`):
no kit verb, no resident byte, no loader or disk change; it does not install
the hit hook (no shield). An **OWNER-SMOKE CANDIDATE**. MEASURED on the
normal build unless marked.

### 19.1 The type

- **Look**: a tower - a two-pixel mast with a bright tip on a wide split
  base (22 R / 4 W, 85 % hostile; no COLPF1 pixel), the VS65-165 mockup in
  the friend/foe colours. `look.onWhiteHighlight: "R"`: one hostile colour on
  L4 and L7 (highlight `$0E`), the bright tint `$5E` on L5.
- **Warning** (kit armed frames, VS65-198): the tower folds into an open
  lens (a hollow diamond) with a bright needle to row 7 - the lane it fires
  into; the blink alternates it with a pulse frame (the lens closes, the
  needle's tip flares) 4 / 4, steady for the last 8; a survived hit while
  armed shows the hit frame (four corner shards, the needle stays) for one
  frame instead of the streak. Armed cells differ from the rest pose in
  >= 20 of 64 pixels; the rest pose differs from every same-level Light's by
  >= 53 % (friend/foe model: 84 % to the Scuttle, 63 % to the Lockbolt); the
  armed lens is 41 % from L4's stock warden eye.
- **Script** (seven phases): `enter` dy +2, one cell toward the lane every
  other frame, `hold` row 56 - the member starts 12 cells across the centre
  (the bindings list the right lane first), so the diagonal crosses the
  middle; `warn` blink 48 / 40 / 32 (the Lockbolt's triple, shared in the
  run); `fire` PULSE (stock, token, 16-frame wait); `settle` 4 frames, no
  telegraph (the tower; see 19.3); `rearm` blink 24; `fire2` PULSE; `exit`
  dy -2 straight up. HP 2, 20 points, two members 160 frames apart (longest
  life 154: one live).

### 19.2 Bindings and bytes (MEASURED)

| Level | Type | Wave (compiled) | Replaces | Lanes | Run B of 1,405 | Free |
| ---: | --- | --- | --- | --- | ---: | ---: |
| 4 | Spire (`$C1`, after the Scuttle) | s5 w3 (index 11), after the capital, before the boss | Wingman `peel` ×3 | 152 / 96 | 1,396 (was 1,263) | 9 |
| 5 | Spire (`$C0`) | s2 w1 (index 2), the second swarm | Wingman `switchback` ×5 | 152 / 96 | 1,372 (was 18) | 33 |
| 5 | Lockbolt (`$C1`) | s5 w2 (index 11), after the capital | Interceptor `breach-recoil` ×4 | 100 / 148 | | |
| 7 | Spire (`$C0`) | s2 w2 (index 5), the second swarm | Wingman `pincer` ×6 | 152 / 96 | 1,372 (was 18) | 33 |
| 7 | Lockbolt (`$C1`) | s1 w4 (index 3), the opening swarm | Interceptor `coil` ×4 | 100 / 148 | | |

- The Spire costs a run 133 B (L4: record 7, phases 7 × 5, binding 4, look
  16, telegraph 4 × 17 + 1, C tables). The Lockbolt gained
  `look.onWhiteHighlight` for L7; L2/L3/L5 bytes are unchanged.
- Placements from 78 flown placement variants plus 11 L7 boss-curve probes (VS65-204 report): lanes 84/164 (the
  VS65-165 outer lane) gave the natural bot no kill in 18; L4's opening swarm
  shortened L4 (+8 s step L3 -> L4 ROOKIE 5.3 s). L7's Lockbolt sits before
  the capital: after it the tier-2 boss curve's L7 cells moved with the
  arrival state and no lane pair kept `boss-order-scale` and the +8 s step.
- Boot 97 + 111 sectors, cold boot, loader and resident code unchanged.

### 19.3 Cycles and gates (MEASURED)

- **Tick** (`_asm_m3_tick` to RTS, harness, worst over L4/L5/L7 ROOKIE and
  ACE): enter 729, warn 784, fire 813, settle 608, rearm 759, fire2 813, exit
  409 (bound 860). Without `settle` the first shot's tick entered the
  blinking `rearm` on the shot's frame: 915.
- **Gauntlet** (round 3 against VS65-202): 0 misses, worst natural 32,162,
  aggressive 32,061, quick 31,539 / 31,876; worst frame with a Spire live
  29,882. Spire 9 kills of 18 (50 %), 9 escapes, 20 pulses, 4 hull tenths
  in all, no death. Lockbolt 14 of 24 (58 %). P1-P4, P7 (smallest step 9.94
  s), P9, P10 pass; P5 (L5 PILOT, L7 PILOT: a beam 0 -> 1), P6 (L7 ROOKIE
  hull 10 -> 2) and P8 (L7 ROOKIE, L7 ACE) fail on route divergence
  ([balance notes](../balance-backlog.md)).
- Boss curve re-measured: L4 and L5 cells moved (L4's binding is on a flown
  sector, L5's Lockbolt too); `boss-order-scale` 8/8.

### 19.4 What the next type tasks inherit

- L4's run has 9 B left: Shutter does not recur there. L5's and L7's 33 B
  will not hold Shutter (L5's reveal, +107 B hit extension) or Barb Mine
  (L7's): T7 and T9 need room - trims in the kit or fewer recurrences.

## 20. Spire follow-up (VS65-208)

Owner decisions of 2026-12-07
([decisions](../decisions/2026-12-07-spire-follow-up.md)) on VS65-204, the
play tester VS65-206 and the graphics critic VS65-207 (G1, major). Built on
`feat/vs65-204-spire` with `fix/vs65-203-broadside-row28` (`b09a092`, the
broadside row-28 bound) merged in. An **OWNER-SMOKE CANDIDATE**. MEASURED on
the normal build unless marked.

### 20.1 What changed

- **No Lockbolt on L5** (owner #1): VS65-204's s5 w2 binding (Interceptor
  `breach-recoil`, lanes 100/148) is gone; that wave flies as authored again.
  The Lockbolt flies L2, L3 and L7; the Spire is L5's only region type.
- **Spire re-arm** (owner #2): the `rearm` phase takes the warning's
  difficulty triple, 48 / 40 / 32 frames (was a fixed 24), so the second
  PULSE warns as long as the first. The triple is shared in the run: 0 B.
  The longest life grows 154 -> 178 frames (ROOKIE, the token refused), so
  the spacing goes 160 -> 180 (one Spire live).
- **Lockbolt warning frames** (critic VS65-207 G1): on L7 (white highlight,
  the Lockbolt drawn in one hostile colour) a survived hit while armed showed
  the common streak and the blink's dark half the rest look - five frames
  without the cue. The Lockbolt gains the kit's armed frames (VS65-198): a
  **pulse** frame (the wing ends beat down a row, the bridge closes) as the
  blink's dark half and a **hit** frame (the shoulders break into shards) for
  one frame on a survived armed hit. Both keep the two long prongs (rows 4-7
  of the armed cell, test-checked), so the warning never shows the rest look
  on any level. Same 8 x 8 cell, same hostile index and level highlight; on
  L7 every pixel is the hostile hue.
- **Kit: constant tip states** (bytes for the frames): a run whose every type
  has both frames (every shipped run now) compiles the tip states as the
  constants 2 / 3 - no per-type `type_off` / `type_hit` tables, no `rk_off`
  and its load at wave arm (`KIT_ALL_FRAMES`, `scripts/region-content.mjs`).
  -22 to -24 B a run; behaviour identical (the 6502 matches the model on
  every binding).

### 20.2 Run bytes (MEASURED, of 1,405)

| Level | Types | VS65-204 | VS65-208 | Free |
| ---: | --- | ---: | ---: | ---: |
| 2 | Lockbolt | 1,184 | 1,251 | 154 |
| 3 | Lockbolt, Scuttle | 1,357 | 1,367 | 38 |
| 4 | Scuttle, Spire | 1,396 | 1,372 | 33 |
| 5 | Spire | 1,372 | 1,256 | 149 |
| 6 | Scuttle | 1,263 | 1,241 | 164 |
| 7 | Spire, Lockbolt | 1,372 | 1,382 | 23 |

- L2: +67 (the Lockbolt's 2 x 17 B frames and the frame C, first run with
  frames). L3 / L7: +34 frames -24 constants. L4 / L6: -24 / -22 constants.
  L5: -116 (the Lockbolt's type, phases and binding) -22 constants.
- **Shutter on L5** (T7, ESTIMATE from a MEASURED sketch, not committed): a
  six-phase shielded type with pulse and hit frames (step and guard
  shielded, open blink, fire, recoil, exit; HP 3) bound beside the Spire
  overflows L5's run by **55 B** (1,460 of 1,405): the type ~130 B plus the
  hit disposition's shield path ~74 B against 149 free. T7 needs about 55 B
  more: a kit trim, a smaller Shutter (fewer phases, no frames: about -45 B,
  still short) or the Spire's L5 recurrence (about 137 B) given up.

### 20.3 Cycles and gates (MEASURED)

- **Tick** (`_asm_m3_tick` to RTS, harness, worst per phase, bound 860):
  Lockbolt enter 729, warn 766, fire 797, exit 482; Spire enter 728, warn
  783, fire 813, settle 631, rearm 783, fire2 813, exit 409; Scuttle warn 844
  (unchanged order of magnitude: the constants trade a table load for an
  immediate).
- **Gauntlet** (round 3, against play-review round 3): 0 misses, worst
  natural 32,162, aggressive 32,061, quick Spread 31,539 / capital-960
  31,876. P1-P4, P6, P7 (smallest step 8.86 s, ACE L4 -> L5), P9, P10 pass;
  P5 and P8 fail only on owner-accepted cells (P5 L3 ACE, L5 PILOT, L9
  PILOT; P8 L3 PILOT, L4 ACE, L5 PILOT, L7 ROOKIE, L7 ACE). P5 L7 PILOT
  passes again.
- **Spire vs a lane-holder** (aggressive profile, not gated): L4 ROOKIE
  3 -> **1** hull tenth from the Spire; all aggressive Spire damage 10 -> 8.
  Natural: Spire 9 of 18 killed, 5 tenths in all, no death; Lockbolt 11 of
  18, Scuttle 7 of 18.
- **Route moves**: L6 ACE, L8 PILOT and L9 PILOT match VS65-203 (the
  broadside fix); L4, L5 and L7 move with this task's content.
- **Boss curve** re-measured (216 replays): against VS65-204, L4 E/H and
  L5 E/H move (this task), L7 M, L9 M, L10 M/H and L12 H (the broadside fix,
  as VS65-203 measured); `boss-order-scale` 8/8.

## 21. T7 as built (VS65-212) — kit trim and the Shutter

Owner decisions of 2026-12-07 ~13:00
([decisions](../decisions/2026-12-07-shutter-kit-trim.md)): trim the shared
kit to make room, keep the Spire on L5, and keep the Lockbolt's, the Scuttle's
and the Spire's gameplay identical. Built on `feat/vs65-208-spire-followup`
(`1477fa1`). An **OWNER-SMOKE CANDIDATE**. MEASURED on the normal build
unless marked.

### 21.1 The kit trim (no resident byte, no behaviour change)

| Change | Bytes |
| --- | ---: |
| The telegraph cells follow the run's look table and are indexed from it (`region_run_tips`; state *s* of type *t* at 16 x (types x *s* + *t*)): state 0 is the look itself - no plain copy - and a cell has no row byte (every telegraph writes the whole cell from row 0) | -20 a type |
| `_region_kit_tip`: one index register, no `kit_tip_at` scratch, no per-group row add | -8 |
| Per-binding admission columns (`KIT_BIND_START`, the lane less / plus the entry offset) replace the type's `type_entry` and the C that applied it; the first phase stored + 1 (`KIT_TYPE_START`) | -19 (+2 a binding, -1 a type) |
| The tick's hit-frame branch under `KIT_ALL_FRAMES` (the streak byte is always cleared), the admission's plain cell straight through `region_kit_tip` | -19 |
| The cadence test in one expression; no `goto` label word for the retire | -10 |
| **Total** | **-94 a one-type run, -113 a two-type run** |

- **Identical gameplay**: the Lockbolt's, the Scuttle's and the Spire's waves
  are RAM-identical to VS65-208's after every frame on the 6502 harness - 81
  of 81 cases (every binding x 3 difficulties x the token free / starved /
  late, a PairShot into the live member every 23rd frame; 34,551 frames, 144
  hits). Outside the run window only 4 B of the disk guard's sum table differ
  (the summary art run's and the identity sector's sums follow the new runs).
- **Cheaper ticks** (harness, worst per phase, bound 860): Lockbolt warn
  766 -> 743, fire 797 -> 784; Scuttle warn 844 -> **796**, fire 814 -> 783;
  Spire warn / rearm 783 -> 743, fire / fire2 813 -> 783.

### 21.2 The Shutter (`assets/regions/types/shutter.json`)

Kit data only, no new verb; the first shipped user of the hit hook (§18).

- **Look**: shut, three horizontal louvre slats between corner brackets, all
  hostile hue (at least 56 % of its silhouette differs from every Light of
  L5, L6 and L9; the solid guard and sentry blocks were 31 % / 48 % from a
  first slatted-box draft). Open (the armed cell): the slats fold into a
  square casing around a bright lens (the level highlight); pulse frame: the
  lens narrows to one slit; hit frame: the lens cracks, the casing stays
  open. On a white-highlight level the lens would draw in the hostile hue
  (`onWhiteHighlight`).
- **Phases**: `enter` - shut and **shielded**, 2 lines a frame down and one
  cell toward its lane every fourth frame, then along hold row 48 until on
  the lane; `warn` - open, blink with the pulse frame for 48 / 40 / 32
  frames; `fire` - one PULSE (stock); `recoil` - open, steady, 48 frames;
  `exit` - shut and shielded, climbs out drifting toward its flank. HP 2,
  25 points, two a wave, spacing 180 (longest life 174), one live.
- **Shield**: a shot on a shut phase is absorbed - spent, no damage, no hit
  stat (a miss for accuracy), the stock survived-hit streak on the shut box;
  open, the stock hit with the hit frame for one frame. Body contact keeps
  the stock rule.
- **Where**: L5's opening swarm, s1 w2 (the breach-recoil Interceptors),
  lanes 148 / 100 (the right lane first: each member steps in across the
  centre); listed after the Spire's L5 binding, so the Spire keeps look $C0
  and its phase numbers. L5's run: **1,345 of 1,405 B** (60 free).
- **Cost** (harness): tick worst enter 723, warn 742, fire 619, recoil 692,
  exit 473; `light_shot` with the hook on a Shutter: absorbed 319, damaging
  394 cycles (the stock basic hit 241). Natively the worst frame with a
  Shutter live is 29,511 (worst Shutter scene; 3,000 cycles under the
  32,568 gate even with a Spread volley of three damaging hits, +3 x 153,
  ESTIMATE).

### 21.3 Gauntlet tuning (round 3, MEASURED)

| Variant | Shutter kills (natural) | Result |
| --- | ---: | --- |
| HP 3, recoil 20, hold 40, lanes 112/136; L5 + L6 s2 w1 + L9 s1 w2 | 0 / 18 | P2 FAIL; P7 FAIL |
| HP 2, recoil 40, hold 48, same lanes | 0 / 18 | P2 FAIL |
| HP 2, recoil 32, lanes 100/148 | 5 / 18 (L5 0) | P7 FAIL; P5 / P8 L6 |
| L6 s1 w3, L9 s5 w2 | 5 / 18 (L5 0) | P7 ACE L6 -> L7 1.48 s; P6 L9 ACE |
| recoil 48; L6 s2 w1, L9 s1 w2 | 7 / 18 (L5 0) | P7 FAIL; P5 L6 ROOKIE |
| L5 lanes 148/100; L9 s5 w2 | 6 / 12 | P7 ACE L9 -> L10 6.52 s; P6 L5 PILOT |
| **L5 only** (final) | **3 / 6** | P2 / P7 PASS; P6 L5 PILOT new |
| L5 lanes 152/96 | 6 / 6 | P2 FAIL (no escape); P6 L5 ROOKIE / PILOT |

The natural road bot parks at HPOS 94 and 154 and switches every 72 frames;
its shot climbs ~30 frames to row 48. Lanes between the parks (112 / 136)
met it only in transit, so the window and the lanes, not the HP, set the
kill share.

### 21.4 Gates (final, against play-review round 3)

- **P1**: 36 natural + 36 aggressive + 2 quick routes, 0 misses, 0 frames
  over 32,568; worst natural 32,162, aggressive 32,061, quick 31,539 /
  31,876 (all as VS65-208).
- **P2**: Shutter 3 of 6 killed on L5 (50 %), 3 escapes; 9 player hits,
  3 blocked shots. Lockbolt 11/18, Scuttle 7/18, Spire 9/18 (as VS65-208).
- **P7**: smallest step PILOT L7 -> L8 9.06 s (L5 grows 3.6-10.8 s with the
  Shutter wave; L5 -> L6 9.78 s on PILOT).
- **P5, P8**: fail only on accepted cells (P5 L3 ACE, L5 PILOT, L9 PILOT;
  P8 L3 PILOT, L4 ACE, L7 ROOKIE, L7 ACE). P8 L5 PILOT passes now.
- **P6**: one new cell, **L5 PILOT** (boss-entry hull 9 -> 1 against round
  3; 5 in VS65-208) - route divergence from the reveal, for the owner.
- **Recurrences**: L6 and L9 fit the bytes (L6 1,330, L9 1,233 MEASURED) but
  broke P7 in all four placements flown; not bound.
- **Boss curve**: re-measured (L5, L6, L9 sessions); every cell's figures
  unchanged, the evidence stamp moves; `boss-order-scale` 8/8.

## 22. Shutter placement, recurrences and the critic's fixes (VS65-213)

Owner decisions of 2026-12-07 ~16:40
([decisions](../decisions/2026-12-07-shutter-recurrences.md)): P8 L4 ACE
re-accepted at 52.8 s; another L5 placement so P6 L5 PILOT recovers; the
L6 and L9 recurrences bound, with P7 relaxed for L6 and L9 (longer than the
level before, by any margin); the critic VS65-210's two findings fixed.
Built on `feat/vs65-212-shutter` (`7ae5291`). An **OWNER-SMOKE CANDIDATE**.
MEASURED unless marked.

### 22.1 The Spire's tip (critic VS65-210 G1)

The pulse frame closed the lens into a solid core and flared the needle's
tip into two feet, so on L4 (one colour) every pulse removed the pixels that
name the lane for 4 frames. The new pulse frame keeps the open lens's
diamond and its needle and tip (rows 5-7 are the open lens's own pixels);
the pulse is the rim thickening inward by 8 pixels (rows 1-4). The cells are
16 B as before: 0 run bytes, 0 cycles, and the Lockbolt's, Scuttle's and
Spire's waves stay RAM-identical to VS65-212's after every frame on the
6502 harness (81 of 81 cases, 34,551 frames, 144 hits; only the charset's
glyph bytes differ, on Spire frames). `tests/region-spire.test.mjs` asserts
the needle in the pulse frame, its tip rows equal to the open lens's, and
no pulse pixel outside the diamond.

### 22.2 The capsule under the HUD (G2)

The weapon and LIFE capsule (PLAYER3, 16 rows at PMG line `ENTITY_Y + 8`)
falls until `ENTITY_Y` reaches `GAMEPLAY_BOTTOM`, so over its last 23 lines
it drew rows over the HUD (L8: amber on SCORE). `render_fighter_pickup_pmg`
now draws no row at or below the HUD's first PMG line (`cpy
#GAMEPLAY_BOTTOM / bcs` before each store): the capsule slides under the
HUD. Byte-neutral: the drawn flag and the top row moved into
`pickup_pmg_top`, the nine dead bytes after `boss_enter_head`'s JMP (every
PICKUP_CODE label stays put). Cost: +4 cycles a drawn row, +12 for the JSR
(ESTIMATE, at most +76 a frame with a capsule live, post-playfield window).
Collision is by coordinates, so play is unchanged (an L8 PILOT replay is
frame-identical in every gameplay column). The trace harness and its
clauses count the capsule's visible rows (`pickupVisibleRows` /
`pickupCapsuleDrawn`, `scripts/trace-clause-observers.mjs`; the native
static-capsule, sequence and traversal gates).

### 22.3 Where the Shutter flies

| Level | Binding | Replaces | Lanes | Look | Run bytes (of 1,405) |
| --- | --- | --- | --- | --- | ---: |
| 5 | s5 w2 (was s1 w2) | breach-recoil Interceptors, after the rampart-sweep Wingmen | 148 / 100 | $C1, after the Spire | 1,345 |
| 6 | s5 w1 | rampart-sweep Wingmen, the wave before the Scuttle | 148 / 100 | $C1, after the Scuttle | 1,330 |
| 9 | s5 w1 | pincer Wingmen, before the talon and rake Interceptors | 144 / 104 | $C0 (alone; white highlight: the lens in the hostile hue) | 1,233 |

All three are post-capital swarms, the last stretch before the boss. On L6
the Shutter and the Scuttle are consecutive waves of one swarm; the
Director arms them one after the other (0 frames with both live on L6's six
gauntlet routes). Boot is 97 + 111 = 208 sectors, unchanged.

Flown (focused natural + aggressive routes of the changed level, against
round 3): L5 6 waves; L6 8 waves at 148/100 and 14 further lane variants on
s1 w1-s5 w1; L9 6 waves and 9 lane pairs. The L6 boss curve was measured on
16 L6 bindings (15 lane pairs on s5 w1, s5 w3). The chosen bindings keep
every gauntlet cell of their level clean.

### 22.4 Gates (against play-review round 3)

- **P1**: 36 natural + 36 aggressive + 2 quick routes, 0 misses, 0 frames
  over 32,568; worst natural 32,170, aggressive 32,091, quick 31,247 /
  31,876.
- **P2**: Shutter 6 of 18 killed (33 %), 12 escapes, 18 player hits, 7
  blocked shots. Lockbolt 11/18, Scuttle 8/18, Spire 9/18.
- **P6**: L5 PILOT boss-entry hull 6 (round 3: 9; VS65-212: 1). No new cell.
- **P7**: every step at least 8 s, the relaxed ones included (smallest
  PILOT L7 -> L8 9.06 s; L5 -> L6 17.3 / 20.0 / 18.5 s, L6 -> L7 26.7 /
  20.6 / 12.7 s, L8 -> L9 12.1 / 22.4 / 19.9 s, L9 -> L10 15.7 / 15.0 /
  11.1 s).
- **P5, P8**: fail only on accepted cells, each at its accepted value
  (P5 L3 ACE, L5 PILOT; P8 L3 PILOT, L4 ACE 52.8 s, L5 PILOT, L7 ROOKIE,
  L7 ACE). P5 L9 PILOT passes now.
- **Boss curve**: re-measured; **L6 Citadel tier 2 ROOKIE 71.6 s** against
  its 73.4-89.8 s band (VS65-212: 73.7 s). The L6 Shutter's left lane sets
  it: a left lane of 100 or 96 gives 71.6-71.7 s; 104 or 108 gives
  73.1-75.7 s but adds P5 L6 ROOKIE / ACE and P6 L6 ROOKIE cells and
  shortens ACE L6 -> L7 to 7.0-7.5 s. Waves in L6's first two sectors leave
  the curve alone but every one flown adds P5 L6 cells. Left for the owner.

## 23. Shutter readability (VS65-216)

Owner decisions of 2026-12-07 ~19:15
([decisions](../decisions/2026-12-07-shutter-readability.md)): the L6
Citadel tier-2 ROOKIE boss fight accepted at 71.6 s (option A of §22.4);
the graphics gauntlet VS65-214's three Shutter findings fixed, graphics
only. Built on `feat/vs65-213-shutter-spire-fixes` (`8bc63bc`). An
**OWNER-SMOKE CANDIDATE**. MEASURED unless marked.

### 23.1 The block frame (G1, major)

An absorbed shot set the kernel's survived-hit flash (three frames of the
common streak, the filled shell pair). When the lens opened within those
frames, the kit's "hit while armed" branch turned the streak's leftover bit
into the open-lens hit frame (L6 h6501-h6502, L9 h8136-h8137): a block read
as a hit on an opening, attacking Shutter.

- **Art** (`assets/regions/types/shutter.json` `look.block`, hostile hue
  only): the shut look's brackets and louvres, the struck bottom slat split
  at the centre, sparks above and below it.
- **Kit** (`src/c/region-kit.c`, `KIT_HAS_BLOCK`): tip state 4.
  `region_c_hit`'s absorb sets `rk_block = 3`; `flight()` shows the block
  frame while the frame would show the shut box (tip 0: the shut phases and
  the warning's first frame), clears the slot's flash (no streak), and marks
  the slot's render column so a straddling member draws its pair, not its
  quad (which holds the look), on a cell boundary, as the streak did. The
  first frame that wants an open frame ends it: the clean lens, never the
  hit frame. The admission clears it.
- **Generator** (`scripts/region-content.mjs`): `look.block` (`.` and `R`
  only, unlike the look and every open frame, needs a shield phase); state
  4's table holds the block types' span only (16 B on L5, L6, L9); at most
  one block type a run. `KIT_BLOCK_LOOK` names its look for the shot hook.
- **Gauntlet observer**: tip state 4 is not "armed".

### 23.2 The pulse frame (G2)

The pulse frame narrowed the lens to one slit between dark rows; on L9 (one
colour) the casing plus slit read as three thin bars, like the shut
louvres. The pulse now swells the lens to a band across the casing (rows
2-4 full); the lens's centre (columns 3-4, rows 2-4) is lit in the armed,
pulse and hit frames on every level. 0 bytes, 0 cycles.

### 23.3 Both halves before a block (G3)

The Light ticks run after the frame's hit scan, so a Shutter stepping
sideways into a bolt's column was drawn, then the bolt over one of its two
cells, for the frame before the next scan registered the contact (L5
h5389). The Shutter's runs (`REGION_RUN_BLOCK`) patch the PairShot render's
`JSR player_projectile_solid_backing` operand (`region_site_shot`, two more
undo-list bytes: 13) to `region_shot_hook` (BROADSIDE's C1 hole, 47 B with
the guard) and write the Shutter's look key to `region_shot_guard`. A bolt
over a cell of the pair wearing that look (its pair or quad codes)
publishes nothing that frame; it stays live and the next scan blocks or hits
it as before. Any other cell takes the stock test. Worst call 108 cycles
(MEASURED, harness), only for a bolt over a non-space cell while installed.
Every other run leaves the site stock (0 cycles).

### 23.4 Room

| Run | VS65-213 | VS65-216 | Free (of 1,405) |
| --- | ---: | ---: | ---: |
| L5 (Spire, Shutter) | 1,345 | 1,392 | 13 |
| L6 (Scuttle, Shutter) | 1,330 | 1,377 | 28 |
| L9 (Shutter) | 1,233 | 1,280 | 125 |

+64 B of content and code (block cell and state 17, C ~36, site table 6,
guard write 5) less 34 B: in `REGION_RUN_BLOCK` runs the telegraph copy
runs one unrolled glyph twice (ESTIMATE +40 cycles a tip write; the Spire's
and Scuttle's ticks on L5 / L6 stay under the kit's 860-cycle bound).
L2 / L3 / L4 / L7 keep their sizes and code; two INSTALL operands differ
(the moved undo list). Resident: region core +6 B (STARFIELD hole), shot
hook +47 B (BROADSIDE hole); boot 97 + 111 = 208 sectors, unchanged.

### 23.5 Gates

- **Gameplay identical**: the 36 natural, 36 aggressive, 13 alternate and 2
  quick gauntlet routes equal VS65-213's in every gameplay field (deaths,
  kills, blocks, hull, lengths, droughts, boss rates); only region-frame
  peaks move by a few cycles on L5 / L6 / L9. P1: worst natural 32,170,
  aggressive 32,091, quick 31,247 / 31,876, 0 misses; worst frame with a
  Shutter live 29,935 (VS65-213: 29,932). P5 / P8 fail on the accepted
  cells only, at their accepted values.
- **Lockbolt, Scuttle, Spire**: RAM-identical to `8bc63bc` on the 6502
  harness, charset included (81 of 81 cases, 34,551 frames, 144 hits).
- **Boss curve**: re-measured (the type file is a curve input): every cell
  identical; L6 Citadel tier 2 ROOKIE 71.6 s passes as the accepted cell
  (`tests/boss-order-scale.test.mjs`).

## 24. T8 as built (VS65-221) — the Bracket on L6 and L8

Owner decision of 2026-12-08 ~09:05
([decisions](../decisions/2026-12-08-bracket.md)): option A of VS65-218 - the
Shutter no longer recurs on L6, so L6 carries the Scuttle and the Bracket; the
Bracket recurs on L8. Built on VS65-218's measured patch
(`docs/diagnostics/vs65-218-bracket.patch`: the type, the `KIT_HAS_STOP` verb,
the reference model) on `fix/vs65-216-shutter-readability` (`6478da0`). An
**OWNER-SMOKE CANDIDATE**. MEASURED unless marked.

### 24.1 The type and the verb

- **Type** (`assets/regions/types/bracket.json`; mockup
  `docs/plans/new-enemy-mockups.md`, variant A "Split jaws"): HP 1, 20
  points, two members 176 frames apart, the binding's lanes are the edges
  they start from (48 / 200). Seven phases in the kit's names (the gauntlet
  tools read `enter`, `warn`, `exit`): `enter` (drop to the top rail, row 24,
  and slide a cell a frame to the first stop), `warn` (the region warning
  triple, blinking with the pulse frame), `fire` (one PULSE), `cross` (one
  cell every fourth frame to the other stop), `rearm`, `fire2`, `exit`.
  Longest life 159 frames (`KIT_ALL_FRAMES`: look, armed, pulse and hit
  cells, hostile hue plus the level's highlight for the lamps).
- **Verb** `KIT_HAS_STOP` (`src/c/region-kit.c`): the player's column is
  sampled once, at admission (`(player_x + 6) & $FC`, the stock aim), and the
  stops are 16 HPOS either side of it; the member's flank picks the first, bit
  2 of the lateral byte the other side. A stop off 48-200 skips its phase and
  the two after it (its warning and its shot). Only the Bracket's runs
  compile it; every other run is byte-identical to VS65-216's.
- **Generator** (`scripts/region-content.mjs`): `"lateral": { "to": "stop" }`;
  VS65-221 lets a stop move at a 2- or 4-frame cadence - the other side is
  then `on`'s low bit (odd), checked, so `cross` can be slow at 0 bytes.
- **Look**: the mockup's square jaws were 48 % from L6's Scuttle on the
  friend/foe shape measure (rule: at least 50 %); the jaws are one pixel
  thinner below their flared tips (54-84 % from every L6 and L8 Light).

### 24.2 Placement

| Level | Binding | Chosen from | Why |
| --- | --- | --- | --- |
| L6 | s5 w1, the post-capital rampart-sweep Wingmen (the Shutter's old slot), before the Scuttle; look $C1 | s2 w1 (the plan's; four tunes), s2 w1 with reversed lanes, s5 w1, s5 w1 reversed | s2 w1 added P5 or P8 L6 cells against round 3 in every tune and stretched L6 ACE to 179 s (L6 -> L7 3.2 s); s5 w1 flies every L6 cell clean |
| L8 | s2 w2, the second swarm's fan-climb Interceptors; look $C0 | s1 w1-w3, s2 w1, s2 w2 (lanes 48/200, 64/184, 80/168 on s2) | the s1 waves shortened L8 under the +8 s step from L7 (PILOT 198.3-200.8 s); every s2 binding moves P8 L8 ACE to 63.4-63.5 s (limit 55.7 s); s2 w2 has the widest step (PILOT +9.4 s) |

**Open for the owner:** P8 L8 ACE (whole-road weapon drought 63.4 s, round 3
50.6 s, limit 55.7 s). The alternative is an empty L8 run.

### 24.3 Tune toward P2

The natural bot parks on two road columns (HPOS 94 / 154) and swaps every 72
frames; the Bracket's stops are 16 HPOS from the column it sampled, so the
bot only hits it as it passes. On L6 it killed 0 of 6 at the mockup's HP 3
and at HP 2 on every placement flown (s2 w1: 4 hits in 12 encounters). A
slow cross (one cell every fourth frame) doubled the hits; HP 1 turns them
into kills. Gauntlet: Bracket 5 of 12 natural kills (42 %), 0 hull to the
natural bot; aggressive 7 of 12, at most 2 tenths a route (L6 ACE).

### 24.4 Room and cost

| Run | VS65-216 | VS65-221 | Free (of 1,405) |
| --- | ---: | ---: | ---: |
| L6 (Scuttle + Shutter -> Scuttle + Bracket) | 1,377 | 1,349 | 56 |
| L8 (empty -> Bracket) | 18 | 1,252 | 153 |

Boot 97 + 111 = 208 sectors, initial block 12,416 B, unchanged; no resident
byte. Bracket tick (`_asm_m3_tick`, harness, worst per phase): enter 742,
warn 744, fire 785, cross 753, rearm 744, fire2 785, exit 409 cycles, under
the kit's 860. Worst native frame with a Bracket live 29,945 cycles.

### 24.5 Gates

- **Gauntlet** (round 3 vs play-review round 3): 0 misses; worst natural
  32,170, aggressive 32,091, quick 31,247 / 31,876. Every route of every
  level but L6 and L8 equals VS65-216's in every gameplay field. P5 / P8 fail
  on the accepted cells at their accepted values and on P8 L8 ACE (new, open).
  P7: L5 -> L6 +13.5 s at least (L6 relaxed), L6 -> L7 +12.7 s at least,
  L7 -> L8 +9.4 s at least, L8 -> L9 +7.5 s at least (L9 relaxed).
- **Boss curve**: re-measured (216 replays; L6's s5 w1 binding and the type
  are curve inputs). Only L6 moves: tier 2 ROOKIE 71.6 -> 71.7 s, PILOT 97.7
  -> 96.2 s, ACE 127.7 -> 124.0 s; L8 (its binding is before the capital, no
  curve input) and every other cell identical. **The L6 ROOKIE exception is
  still needed** (band 73.4-89.8 s): 71.7 s passes it (at or above the
  accepted 71.6 s), and `boss-order-scale` passes 8 of 8.
- **Critic capture** (round 3, `--verify-repeat`): every pose of the four
  earlier types and of every boss; the Bracket's enter, telegraph, fire, exit
  and death on L6 and L8. A 1-HP type has no survived hit, so
  `tools/gauntlet.mjs capture` no longer asks for its `hit` pose (types whose
  every bound copy has 1 HP; `tests/gauntlet.test.mjs`).
- **Region tests**: `tests/region-bracket.test.mjs` (new: runs and verbs,
  look, admission, the flight at three sampled columns and every difficulty,
  the wall skip, the 6502 flight against the reference model for ten sampled
  columns x three difficulties x three token patterns x both members, kill,
  hit frame, generator rules, run absent, tick cost); the other region tests'
  L6 expectations follow the Shutter's move (L6: nine hook bytes, no block
  cell).

## 25. Bracket gauntlet round 1 (VS65-224)

Owner decisions of 2026-12-08 ~12:00
([decisions](../decisions/2026-12-08-bracket-gauntlet-r1.md)) on the graphics
(VS65-222) and play (VS65-223) gauntlets of §24. An **OWNER-SMOKE
CANDIDATE** on `fix/vs65-224-bracket-gauntlet-r1` (from `bd823e3`). MEASURED
unless marked.

### 25.1 The Bracket's aim (decision 2)

- **Why it missed:** the stops were 16 HPOS either side of the column
  sampled at admission, both outside the 16-HPOS hull; the column was stale
  by the shot; and the PULSE (the stock Light shot, 2 rows a frame) fell
  ~85 frames from row 24. Four offset pairs alone (4 / 4 to 8 / 8): 0 natural
  hull.
- **The stop data** (`bracket.json` `stop`, generator `KIT_STOP_SAMPLE`,
  `KIT_STOP_LEFT`, `KIT_STOP_SPAN`; 0 B of C): the sampled cell is
  `(player_x + 8) & $FC`, the cell of the ship's gun line; the left stop is
  8 HPOS left of it, the right one 4 HPOS right. Each Bracket brakes over a
  wingtip, outside the gun's line (the gun fires at `player_x + 8`), and its
  PULSE (`x + 2`) lands on that wingtip: a ship that stays put is hit by
  both. Default (no `stop`): VS65-221's 6 / 16 / 16, byte-identical runs.
- **Tracking:** a stop phase that slides every frame (`enter`) re-samples the
  column each frame until it brakes; the slower `cross` keeps it. The
  warning shows the shot's column for 48 / 40 / 32 frames, as before. Cost:
  +20 B in each Bracket run; ESTIMATE ~20 cycles per approach frame (the
  harness bound test, under 860 cycles a tick, passes). The generator's life
  bound now also flies players running at 2 HPOS a frame: longest life
  174 frames, spacing 176 (one Bracket at a time).
- **Rail row 56** (was 24; the Spire's hold): row 88 outlives the spacing
  (190 frames).
- **Natural routes:** 6 of 12 killed (50 %), 14 shots, 5 hull, 0 deaths;
  aggressive: 1 hull, 0 deaths. Worst frame with a Bracket live 30,745.

### 25.2 L8 (decision 1)

14 L8 bindings flown with the new aim (`~/Projects/cache/vs65/VS65-224/variants`):

| Binding | Lanes | L8 R / P / A s (need 202.1 / 202.8 / 190.5) | Cells |
| --- | --- | --- | --- |
| s1 w1 lash | 48/200 | 205.6 / 197.8 / 196.0 | P7 P; P4, P8 69.5 s A |
| s1 w2 coil | 48/200 | 200.3 / 192.3 / 199.0 | P7 R, P; P5, P6 R |
| s1 w3 stalk | 48/200 | 202.4 / 198.3 / 208.1 | P7 P; P4, P8 57.6 s A |
| s2 w1 rake | 48/200, 56/192 | 209.3 / 205.9 / 200.4 | P4 R; P4, P8 59.5 s A |
| s2 w1 rake | 64/184, 80/168 | 199.1 / 205.9 / 200.4 | P7 R; P4, P8 59.5 s A |
| s2 w2 fan-climb | 48/200 | 205.5 / 199.1 / 203.0 | P7 P; P8 61.4 s A |
| **s2 w2 fan-climb** | **56-120 (6 pairs), 64/184 bound** | 205.5 / 204.2 / 202.8 | **P8 63.4 s A only** |

None keeps the drop chain; the candidate binds s2 w2, lanes 64 / 184. The
owner's call: accept P8 L8 ACE 63.4 s or an empty L8 run.

### 25.3 Graphics (decision 3)

- **G1, the capital muzzle** (every level, not only L11 / L12): BROADSIDE's
  `advance_tracked_muzzles` read the new muzzle cell's backing with
  `ldy #$00` from the row pointer, i.e. column 0 - the allied hull `$3B`
  (COLPF1, the level's steel). When `track_top_muzzles` claimed a newer muzzle
  on the same side, the old one was restored to that byte: an 8 x 8 steel
  block on the hostile gun, riding the hull to the HUD. Now `tay` (the muzzle's
  column) and an unexecuted pad byte: 0 B, +1 cycle on a page crossing per
  hull scroll. A 36-route scan (VS65-224 agent) found the leak on all 12
  levels and 3 difficulties. Test: `broadside-fire` "an advanced muzzle backs
  up its own cell" (fails on the old code).
- **G1, the seams:** the enemy hull greebles of L3 (rungs), L6 (rivets), L9
  (panel seam) and L12 (hazard steps, accent) drew pixel 2 (the allied steel):
  now pixel 1 or 0, 0 B; `hull-greebles` refuses pixel 2 in any level's
  greebles.
- **G2, the Bracket's warning:** both frames shut the clamp - the teeth meet
  across the notch for two rows (lit in the bright frame, hostile in the
  dark one) - so the dark half is a closed clamp, never the open U.
- **Deferred:** G3 (the Spire's armed hit frame) changes L4 / L5 / L7 run
  bytes (the brief keeps the other region enemies RAM-identical) and reverses
  VS65-208's shards; G4 (the 1-clock first third of the boss lane,
  `boss.s` `@thin`) reverses owner decision S4b.5 F1; G5 (Breaker defeat
  blue) is unconfirmed - lead: `death_dli_ring` restores the gameplay
  COLPF1 (steel) below the band; G6 (ship feet on the HUD) moves
  `PLAYER_Y_MAX` and every replay fixture.

### 25.4 Effects off the Bracket's waves

Other region waves are RAM-identical (their runs byte-identical). The muzzle
fix and the greebles change boss fights on some routes (MEASURED,
`metrics-vs-221.json`): natural L4 PILOT -1 frame, L10 PILOT -89 frames,
aggressive L3 PILOT -82 frames; every road segment off L6 / L8 is
frame-identical. Boss curve: L4 t1 PILOT 78.3 -> 77.5 s, L5 t2 PILOT 93.8 ->
95.2 s; L6 t2 75.7 / 97.4 / 126.1 s (ROOKIE back inside its band).

## 26. Bracket final (VS65-227)

Owner decisions of 2026-12-08 ~23:00
([decisions](../decisions/2026-12-08-bracket-final.md)) on the graphics
(VS65-225) and play (VS65-226) gauntlets of §25. An **OWNER-SMOKE
CANDIDATE** on `fix/vs65-227-bracket-final` (from `9d2ae4f`). MEASURED
unless marked.

### 26.1 The Bracket on L6 only (decision 1)

- The L8 binding (s2 w2, lanes 64 / 184) is removed; L8's region run is the
  empty run again (18 B, 1,387 B free for the Sever). L6's run is
  byte-identical to VS65-224's (1,369 B), and so is every other run.
- Natural routes: L8 ROOKIE / PILOT / ACE 204.1 / 204.4 / 201.0 s; whole-road
  droughts 76.4 / 63.5 / 50.6 s - VS65-226's no-Bracket counterfactual to the
  frame. P8 L8 ACE passes (round 3 50.6 s). Every route off L8 (33 natural, 33
  aggressive, 11 alternates, 2 quick) is identical to VS65-224 in every
  metric.
- The Bracket now: 6 natural encounters (L6), 3 killed (50 %, P2), 6 shots,
  3 hull, 0 deaths (P3); worst frame with it live 29,945.

### 26.2 The L6 boss exception (decision 2)

`tests/boss-order-scale.test.mjs` no longer carries `ACCEPTED_SHORT`; every
cell is held to its band. Boss curve re-measured (216 replays): no cell
moves (L8's replays start after sector 2), only the inputs hash; L6 tier 2
ROOKIE 75.7 s inside 73.4-89.8 s. The accepted-cells record drops the row.

### 26.3 The player's white on the hostile capital (decision 3)

VS65-225 G1: in the L1 Broadside sequence four tall strips on the hostile
hull are `#D3D3D3`, the ship's and the HUD's white. Cause (MEASURED): an
enemy capital glyph's pixel 1 is COLPF0, the level's highlight. VS65-192 made
it the hostile hull's trim, which reads as a hostile hue on the six levels
with a coloured highlight (L2 / L3 / L5 / L6 / L8 / L11) but is the player's
white `$0E` on L1 / L4 / L7 / L10 and grey `$0C` on L9 / L12. Three sources
drew it on the hostile side:

| Source | Where | Fix |
| --- | --- | --- |
| Engine strip, dark phase (`copy_engine_animation_phase`, `ldy #$D7` = hostile/highlight/highlight/hostile) | the four strips G1 saw; every level's engine bank | `ldy #$C3` (hostile/black/black/hostile): black vents cut in the hull, every level. Same bytes, same cycles. `capital-hulls.json` `enemy_engine_energy` `3003` |
| Enemy surface glyphs' edge trim (`wall`, `accent`, `chamfer_in`, `chamfer_out`; R2 `detail_b`) | the hull's corridor edge, every capital and BROADSIDE pass | on a level whose highlight has hue 0 the build draws every enemy-glyph pixel 1 in the hostile hue (`capital-hulls.mjs` `hostileHullTrim`, called in the level-block build after the greebles; manifest `capitalHulls.levelStyles[].hostileTrim`). Pixel-wise 1 -> 3, so the corridor extent and collision boundaries do not move. Coloured-highlight levels keep their trim |
| L9 / L12 greebles (running lights, hazard steps) | L9 / L12 hull | the same build rule (they draw pixel 1; VS65-225 G2's grey zigzag on L12) |

The capital explosion core (pixel 1 in both banks) is a shot-impact flash on
either hull and stays (not a hull marking). Region enemies already follow
the rule (`look.onWhiteHighlight`, VS65-195). `tests/hull-greebles.test.mjs`
refuses a COLPF0 pixel in the shipped enemy glyphs of every white / grey
level and checks the engine constants.

## 27. Barb Mine bound, hostile whites, respawn pulse (VS65-230)

Owner decisions of 2026-12-09 ~07:50
([decisions](../decisions/2026-12-09-barb-mine-whites.md)) on VS65-229's
options and the VS65-228 graphics review. An **OWNER-SMOKE CANDIDATE** on
`feat/vs65-230-barb-mine-whites-l10` (from `045002d`). MEASURED unless
marked.

### 27.1 The Barb Mine on L7 and L10 (decision 1)

- Bindings (`assets/regions/bindings.json`): L7 s5 w2 (the post-capital
  talon Interceptors; look $C2 after the Spire and the Lockbolt) and L10 s5
  w2 (the post-capital recall Interceptors; look $C0). HP 2, lanes 96 / 156,
  as flown in VS65-229. `assets/regions/candidates.json` is empty; L8's run
  stays empty (reserved for the Sever).
- Runs: L7 1,371 B (34 free), L10 1,152 B (253 free) of 1,405 - byte-identical
  to VS65-229's candidate runs. Boot 208 sectors unchanged.
- Natural routes: 12 encounters, 9 killed (75 %, P2 band 25-90 %), 6 shots,
  2 hull, 0 deaths; worst frame with a mine live 29,398. Lengths: L7
  194.0 / 195.0 / 182.1 s, L10 unchanged; smallest P7 step L7 -> L8 PILOT
  +9.4 s. Boss curve re-measured: L10 tier 3 88.5 / 108.1 / 146.1 s, L7 and
  every other cell's means unchanged; `boss-order-scale` 8/8.

### 27.2 No player white on hostile fighters, shots and debris (decision 2a)

VS65-228 G1: white endcaps on hostile shots (on every boss fight, coloured
levels included), white rotor tips on the boss escort, a white-trimmed
"salmon oval" on L10. Every one is pixel 1, COLPF0: the level's highlight
on the road (the player's white `$0E` on L1 / L4 / L7 / L10, grey `$0C` on
L9 / L12) and `$0E` below the boss band on every level (the boss DLI loads
`GAMEPLAY_COLPF0`).

| Source | Where | Fix (0 B of code) |
| --- | --- | --- |
| Stock Interceptor, six W pixels (rotor tips, hub) | resident art; every boss escort | the hostile hue (R) on every level: `light_interceptor_glyph` |
| Hostile shot tip (`%01` on each run's leading row, VS65-185) | every shot class, every level weapon look | `fighter-weapons.mjs` `highlightToHostile`: every drawn pixel `%11` |
| Level appearances' W | per level (L10 trident / visor / mantlet, L1 flight-lead, ...) | `level-compiler.mjs` `lightLookPixel`: W = R where the highlight has hue 0; coloured levels keep the trim |
| Debris bank, selector 1 | shared; the L10 "salmon oval" | `entity-effects.mjs`: the emitted bank draws selector 1 as 3; the authored two-tone phases and their validator stay |

Shared art has no level palette, so the stock Interceptor, the shots and the
debris lose their pale tint on the six coloured-highlight levels too. Left
as they are: the kill sparks' white core (an explosion effect, a few
frames), the allied torpedo's core and impact flash (VS65-227), the boss
ring's `$0E` (no hostile art draws it now). Checked on the round-3 critic
pack, 12 levels' capital passes and the respawn captures (white / grey
component scan); `tests/friend-foe-colours.test.mjs` refuses the leak.

### 27.3 The respawn protection pulses instead of hiding the ship (decision 2b)

VS65-228 G2's four frames (L10 PILOT h4135-h4138): the bot died at host 4055
and respawned at 4080; `draw_player_for_lifecycle` left the ship erased on
every other eight-frame phase of the five-second protection. Now the ship is
drawn on every frame and the phase is COLPM0: the dim grey `$06`
(`PLAYER_RESPAWN_DIM_HULL_COLOR`) and the hull's white `$0E` - the blink bit
ORed into the grey. It starts dim and ends white (asserted: the last draw
writes no colour). CODE byte-neutral (the routine falls through into
`draw_player`; a never-executed pad keeps every later address). Cost
ESTIMATE: +~250 cycles on a dim-phase boundary or a vertical move during
the protection (one more draw); P1 holds. `tests/respawn-visibility.test.mjs`
flies the protection on the harness; a capture check found the ship in all
8,715 protected frames of five natural routes (L10 PILOT / ACE, L1 PILOT,
L7 ACE, L12 PILOT).

## 28. Hostile break-up sparks in the hostile hue (VS65-233)

Owner decisions of 2026-12-09 ~10:30
([decisions](../decisions/2026-12-09-hostile-sparks.md)) on the VS65-231
graphics gauntlet. An **OWNER-SMOKE CANDIDATE** on
`fix/vs65-233-hostile-sparks` (from VS65-230 `41dea89`). MEASURED unless
marked.

VS65-231 (major): the break-up crosses of hostile units keep a centre in the
player's white for a few frames. Every break-up (Light, Heavy, region type,
debris) is the same five cells - the core (109, then the sparks 108) and
four fragments (118 / 119) - published inverse in the enemy bank; their
centres were selector 1, COLPF0: `$0E` on L1 / L4 / L7 / L10 and in every
boss fight, `$0C` on L9 / L12.

| Glyph | Authored | Emitted |
| --- | --- | --- |
| 108 sparks | `H` only | unchanged |
| 109 core | `HWWH` centre | `HHHH` (selector 1 -> 3) |
| 118 / 119 fragments | two `W` middle pixels | `H` |

The rule is the debris bank's (§27.2, `entity-effects.mjs` `hostileOnly`):
shapes, lit-pixel counts, spread and timing unchanged; the authored shapes
and the validator stay. 0 B of code, initial block 12,380 B, 208 sectors.
The life capsule's collect burst reuses these cells and takes the region hue
too; allied explosions (the player's PMG death fire, the allied torpedo's
core and impact flash) do not use them. `tests/friend-foe-colours.test.mjs`
refuses a highlight pixel in the emitted break-up glyphs. Recorded with the
owner's decisions: P6 stays measured overall (the PILOT median 8 -> 5.5 is an
observation); the shared hostile art's lost pale tint on the coloured
levels is accepted.

## 29. The Sever bound, boss-wreck colours, the respawn grey (VS65-236)

Owner decisions of 2026-12-09 ~18:20
([decisions](../decisions/2026-12-09-sever.md)). An **OWNER-SMOKE
CANDIDATE** on `feat/vs65-236-sever-gfx` (from VS65-235 `6cca686`).
MEASURED unless marked.

**29.1 The Sever (T10) bound.** L8 s2 w2 (the second swarm's fan-climb
Interceptors, lanes 156/96) and L11 s5 w2 (the post-capital swarm's
boomerang Wingmen, lanes 100/148), each run the Sever alone with its deflect
frame: 1,286 of 1,405 B, byte-identical to VS65-235's candidates; every
other run byte-identical; 0 B resident, boot 208 sectors. No Sever on L9.
Gauntlet (36 natural routes): 12 encounters, 6 killed (50 %), 1 hull from 7
shots, 0 deaths caused. Only L8 and L11 routes change (and the per-type
peak cycles of routes with respawns elsewhere, 29.3); every other route's
gameplay is identical to VS65-233.

| Cell | Measured | Rule | Status |
| --- | --- | --- | --- |
| P7 L7 -> L8 PILOT | 6.3 s step | 8 s | accepted at 6.3 s (owner #1) |
| P8 L8 ACE | 57.2 s | 55.7 s | accepted at 57.2 s (owner #1) |
| P7 L10 -> L11 PILOT | 7.9 s step | 8 s | accepted at 7.9 s (owner #1) |
| L11 ACE: P4 deaths | 11 | round 3 8 + 1 | **open** - not accepted |
| L11 ACE: P5 boss deaths / beams | 3.47 /min, 4 | 2.31 + 0.5, 3 | **open** |
| L11 ACE: P6 boss-entry hull | 1 | >= 3 (round 3: 3) | **open** (VS65-235's table had it; its summary did not) |

The L11 ACE cell takes no Sever damage: the hull goes on the road the
Sever's wave reshapes (VS65-235 flew 18 L11 placements; none keeps both
PILOT and ACE). The gauntlet's P5 / P7 / P8 read the accepted-cells record
(`tools/gauntlet/accepted-cells.json`, the decision file's table) and pass a
cell only at its value or better.

**29.2 Boss wrecks: no ally blue, no player white** (critic VS65-234 G1,
G2). While the breakup code loads after the defeat, `boss_death_strobe`
XORed a free-running counter into the band's COLPF3: the wreck's insets ran
through every hue (blue / violet on L1 and L10, the player's white on L7 /
L11, where the Spine's COLPF3 is grey `$04`). It now keeps the hue of the
band's COLPF1 (the hull, hostile on every boss) and steps its luminance,
four steps of four frames (`and #$0C` / `eor BOSS_T_PALETTE+1`, +2 cycles in
that DLI, no frame budget: VBI off during the load). The boss-head card is
48 of its 68 B (`boss_read_run` unmoved). The breakup's final flash filled
the band with `$0E`; it is a warm `$24` darker than the wreck (`$2C` /
`$28`), asserted in `boss-death.s`. A third leak on every boss: once the
breakup's crown rises into the divider, its first scanline was drawn before
the top DLI's stores landed - the HUD's font and white COLPF1, a full-width
`$0E` line for about 12 frames; `death_publish` presets the band's font and
COLPF0-2 in vblank after the backdrop (death code 2,560 -> 2,583 B, 20 -> 21
disk sectors of its 720-751 reservation, 0 B resident). A scan of every
level's PILOT route (130 frames from the defeat, the upper 40 % of the
screen) finds 0 player-white and 0 allied-blue wreck pixels (the base: up to
26,880 white, 806 blue on L1); the HUD's white is unchanged in every frame.
`tests/boss-death.test.mjs` runs the strobe for all 256 counter values on
every boss and checks the preset.

**29.3 The respawn grey** (G3). The protection pulses `$0A` / `$0E` (was
`$06` / `$0E`), the Shield's pulse - both mark a ship that cannot be hurt.
`and #8 / lsr / ora #$0A`: the LSR takes back VS65-230's pad, CODE
byte-neutral (`draw_player` moves one byte inside its page). +2 cycles on a
protection frame; routes with respawns move their peak by -15 to +12 wall
cycles (WSYNC alignment), gameplay identical.

**29.4 PAL.** 36 natural + 36 aggressive routes: 0 misses, worst 32,170 /
32,091; quick capital Spread NORMAL 31,247, capital-960 31,876 (as
VS65-233).

**29.5 Boss curve and critic.** Re-measured (216 replays): only L11 tier 3
HARD moves, 161.8 -> 165.7 s (band 144.9-177.1); `boss-order-scale` passes.
The critic capture (round 3, `--verify-repeat`) has every pose of all seven
types and all 275 boss poses; the capture takes a type's first phase as its
entry pose when it has no `enter` phase (the Sever's `dive`). The natural
bot never meets the Sever with Spread, so the deflect frame was captured on
L8 / L11 PILOT with the Spread booster staged by RAM pokes (diagnostic
pictures, `*-staged-*`): the sickle sheds sparks in the hostile hue, the
first Spread hit is capped.


## 30. The Sever round 2: readability, the Spread fixture, L11 ACE accepted (VS65-239)

Owner decisions of 2026-12-09 ~21:50
([decisions](../decisions/2026-12-09-sever-round-2.md)), on VS65-236
(`4256fe2`). An **OWNER-SMOKE CANDIDATE** on `fix/vs65-239-sever-readability`.
MEASURED unless marked.

**30.1 The warning on every frame (critic VS65-237 G1).** The L8 "hit that
erased the tooth" was the quad. A Light whose top is 4 lines into a ring row
draws four cells from its pair's quad (light smoothing R1), which the
weapon-roles shifter generates once after the install; the kit's telegraph
wrote only the pair. Every other region type holds its row while it warns;
the Sever sinks (dy 1), so it straddled on every other 4 frames and there
showed the installed rest sickle - its claw, pulse and hit frames alternated
with the sickle (VS65-236's L8 hit capture fell on a straddled frame). A run
whose type telegraphs while it sinks gets `KIT_HAS_SINK` /
`REGION_RUN_SINK` (the Sever's L8 and L11 runs only): `region_kit_tip` falls
into `region_kit_quad`, which copies the pair's 16 rows into the quad's data
lines (self-modified source and quad bases, a 16-byte line table; the quad's
blank halves are the shifter's). The drawn positions, the hit scan and the
shot are the kernel's, so gameplay is identical (L8 PILOT: the same events
on the same frames before and after). Cost ~345 cycles on a tick that writes
a tip (harness: the Sever's warn tick 838 -> 1,184, fire 831 -> 1,175;
dive / exit unchanged), in `light_update` before the fence. The hit frame
(tip 3) keeps the claw's outline, both tips and the needle; only the crown
and the hollow crack (`tests/region-sever.test.mjs` asserts the outline).

**30.2 The armed deflect (G2).** A Spread hit the plate caps while the
warning is on screen shows tip state 5, the type's `look.armed.deflect`, for
the deflect's remaining frames - the claw and needle with the plate flashed
bright (outline in W: the level's highlight, `$2E` on L8 and `$3E` on L11,
hostile tints; ribs dark) and four sparks off its corners - then the warning
(it was one hit frame and two warning frames, identical to the warning). The
generator requires `look.armed.deflect` of every deflect type and puts its
table after the block table (`kit_tip_state` gets a sixth entry). The
transit deflect (tip 4) is unchanged; a deflect that starts on the dive's
last frame shows 4, then 5, 5.

**30.3 Bytes.** L8 and L11 runs 1,286 -> 1,372 of 1,405 B (33 B free): the
quad refresh 58 B, the armed deflect cell and its tip-state byte 17 B, the
C 11 B. Every other run, every other region enemy's data and the resident
code are byte-identical (the disk guard's sums and the CRCs of the two runs
change); boot 208 sectors.

**30.4 L11 ACE accepted** (owner #1): P4 11 deaths, P5 3.47 /min and 4
beams, P6 boss-entry hull 1; the gauntlet's P4 and P6 take accepted cells
(deaths at most, hull at least).

**30.5 The Spread fixture** (owner #4): both gauntlet modes fly, on every
difficulty of a level that binds a capped type, the natural route again
with the Spread booster staged by RAM pokes (slot 2, state 4, 600 frames)
60 frames before the type's first admission. Metrics lists each hit on the
capped type - capped (with the deflect it showed), passed or basic - with
its frame; capture writes the warning, hits and deflect frames and one sheet
per encounter side by side with the warning.

**30.6 Gates.** Gauntlet round 3 (`--previous` play-review round 3): P1-P10
all PASS. Every natural, alternate and aggressive route equals VS65-236's
in every gameplay field and in its peak; only the Sever's per-type peak
moves (-12 to +3 cycles, the quad refresh). Worst frames: natural 32,170,
aggressive 32,091, Spread fixture 32,103; quick capital Spread NORMAL
31,247, capital-960 31,876; 0 misses. Spread fixture: 14 Spread hits on the
Sever over the six cells, 10 capped (each showed its deflect: 2 in transit,
8 armed), 4 passed (kills).

## 31. The ship stays white through a beam kill (VS65-243)

Critic VS65-240 G1 (major), on VS65-239 (`d20de7d`). An **OWNER-SMOKE
CANDIDATE** on `fix/vs65-243-player-visible-beam-hit`. MEASURED unless marked.

**31.1 What G1 was.** Every "beam impact" picture is the frame two after a
laser kill: the player's death explosion. `begin_player_fighter_explosion`
erased the ship's `P0` rows and the renderer drew a white core cut from the
fire mask (`coreMasks` 24 = two columns) at the fire's X, four clocks left of
the hull, with the amber/red fire on `P3` around it - the white triangle
became a short white bar with amber lobes, on every boss and every other
death (Heavy contact, capital, Light). A non-lethal hit never hid the ship
(only `COLBK` flashes); it was the kill.

**31.2 The fix.** The ship is no longer erased. `P0` keeps the hull exactly
as drawn on the death frame at `HPOSP0 = player_x` (the renderer no longer
writes `HPOSP0`); on each phase boundary the renderer ANDs the drawn rows
with the phase's mask (`sharedFighterExplosion.coreMasks`, now the hull mask:
`$FF` for phases 0-3, `$E7` for 4-5). So the white silhouette is whole for
the first 16 frames and split down its spine for the last 8, then the
existing timer-1 erase clears it in the respawn frame (no frame without a
ship). The fire is unchanged (owner Plasma FX decision 3: FIRE, 24 frames,
the same masks and `COLPM3` cycle) but centred on the hull (`FIGHTER_
EXPLOSION_X = player_x`, was -4): `P0` has priority, so it burns behind the
white ship - through the cockpit, the wing gaps and the crack - and around
it from phase 2. `COLPM0` is not touched (white `$0E`). The beam, its
warning and the hit / death `COLBK` flashes are unchanged.

**31.3 Bytes and cycles.** Byte-neutral in both segments: CODE drops the
`jsr erase_player` and the `sec / sbc #4` (6 B, a `.res 6` after the rts,
never executed); the BROADSIDE renderer trades `sta HPOSP0` for an
`lda PLAYER0,y` (0 B, the 182-B explosion slot keeps its 7-B pad). Every
global label in every link is at its base address; boot 208 sectors. The
renderer runs on phase boundaries only (every 4 frames): +4 cycles a drawn
row, ~+64 on such a frame, -3 for the dropped store; the begin frame saves
the erase (~150 cycles). ESTIMATE from the instruction counts; the routes
below measure it.

**31.4 Gameplay identical.** Nothing reads the `P0` bitmap during DYING
(no hardware collision register is used; read_input and gravity skip a
dying ship). The critic capture's 1,280 pictures are the same host frames;
1,230 are byte-identical, the 50 that differ are all player-death frames
(20 beam impacts, 9 first-hit, 6 beam, 3 road contexts, the classic
capital death). The death sequences of the 12 bosses
(`death-sequence-*.png` in the task cache) die on the same frames at the
same X before and after.

**31.5 Not done (critic minors, not cheap).** G2 (the wing clipped at the
right edge) needs a smaller `PLAYER_X_MAX`: a movement change, so every
route would move. G3 (the bare `T` at boss entry) needs the hollow-pip glyph
in the HUD charset before the fight's first frame; the lance page that
installs it is full (254 of 256 B) and the entry code is in a packed boss
slot. Both stay in the critic backlog.

## 32. The Harpoon, the Rail Jack and the Sledge bound (VS65-250)

Owner decisions of 2026-12-10 ([decisions](../decisions/2026-12-10-harpoon-railjack-sledge.md)),
on VS65-243 (`514858f`) with VS65-242's unbound types merged. An
**OWNER-SMOKE CANDIDATE** on `feat/vs65-250-harpoon-railjack-sledge`.
MEASURED unless marked.

**32.1 Bindings.** `assets/regions/bindings.json`: the Harpoon on L9 s5 w1
(the pincer Wingmen; the Shutter's wave, which leaves L9 - the Shutter is
L5's only), lanes 96/152; the Rail Jack on L10 s1 w2 (the fork
Interceptors), lanes 96/152, after the Barb Mine (look `$C1`); the Sledge on
L12 s1 w1 (the recall Wingmen), lanes 200/48, row 184, tuned to HP 1.
`assets/regions/candidates.json` is empty. One region enemy is live at a
time (every type's spacing exceeds its longest life: Harpoon 123 / 136,
Rail Jack 180 / 184, Sledge 92 / 112 frames).

**32.2 The Harpoon's lock (`KIT_HAS_LOCK`).** VS65-171's lock is a phase of
its own after the warning: still on the rail over the column it reached for
16 / 12 / 8 frames, then the dive down that column. The owner's rule (a
lock frame looks different from the warning) gives it its own frame,
`look.armed.lock` - the barbs folded flat along a thickened shaft, tail fins
spread - shown steady; the warning stays the blinking cocked head and its
pulse frame. A phase's `"telegraph": "lock"` sets both telegraph bits of
`ph_lat` (never set together before); the kit's steady branch then asks for
tip state 6 (`KIT_TIP_LOCK`). The lock table spans the lock types, as the
block and deflect tables do; a run without a block or deflect pads their
two `kit_tip_state` entries. The transition into a lock skips the phase
argument's load (only a blinking phase needs it), which keeps the track
tick's worst at 830 cycles (harness; it would be 909 with the load). A hit
while locked shows the hit frame once, then the lock frame again. Compiled
only into L9's run; every other run is byte-identical to VS65-243.

**32.3 Bytes** (of 1,405): L9 1,212 (193 free; the Harpoon alone - its
data, the player-column target, the lock: 16 B frame, 3 B triple, 5 B
phase, 3 B tip-state pad, the C), L10 1,264 (141 free), L12 1,157 (248
free). Resident code unchanged: every global label at its base address;
only the disk guard's expected folds and the summary art's sums of the
changed records move. Boot 208 sectors.

**32.4 Cycles (harness, worst tick per phase, no DMA):** Harpoon enter 708,
track 830, lock 719, dive 431; Rail Jack 644 / 742 / 782 / 721 / 742 /
782 / 406 (enter, warn, fire, step, rearm, fire2, exit); Sledge appear 630,
warn 743, rake 563, exit 349 - all under the kit's 860.

**32.5 Gauntlet (round 3 against VS65-243).** 36 natural + 36 aggressive +
13 alternate + 2 quick + 6 Spread routes: 0 misses, nothing over 32,568;
worst 32,227 natural (L12 ACE), 32,167 aggressive, quick 31,247 / 31,876.
Only L9, L10 and L12 cells move. P2 passes on the accepted cell P2 L9
Harpoon (6 of 6 killed, 0 escapes; the natural bot kills every tracking
Harpoon); the Rail Jack 3 of 6 and the Sledge 3 of 6 are in the band.
**P5 fails one cell, L10 ROOKIE** (boss deaths 0 -> 1.53 a minute, beam hits
0 -> 1; boss-entry hull 10 -> 4: the road diverges after the Rail Jack's
wave). VS65-242's flier did not check P5. Rail Jack lanes 88/160 (flown,
`variant.mjs`) give L10 ROOKIE and PILOT frame-identical to VS65-243 and
ACE as with 96/152 - an owner choice, since the decision names 96/152.

**32.6 Boss curve (216 replays).** Only L9 moves (Breaker tier 3: ROOKIE
90.0 -> 95.2 s, PILOT 106.6 -> 110.0, HARD 141.9 -> 134.0). **L9 ROOKIE is
over its band** (84.6 +- 8.5 s): the capital start's replay reaches the boss
on the same frame with more hull (2 vs 1) and its fight runs 375 frames
longer (88.8 -> 104.4 s) - fight variance after the Harpoon's wave. The
Harpoon's lanes do not move it (four pairs flown, identical). An owner
decision.

## 33. Polish: the ship on the warning screen, the capital-entry hot spot, HUD G5/G6, G2/G3 (VS65-246)

Owner order of 2026-12-10 on VS65-243 (`514858f`): critic VS65-244 G1-G3
and VS65-237 G5/G6, and the capital-entry fence hot spot VS65-242 found. An
**OWNER-SMOKE CANDIDATE** on `fix/vs65-246-polish`. MEASURED unless marked.

**33.1 The ship on the boss warning screen (G1, all 12 bosses).** The entry's
head blanks the display and clears the PMG area (`sector_reader_blank`), and
the banner's picture used the PMG pages for its lines 0-48, so the ship
vanished from the last flight frame to the fight's first. The picture's 64
lines now go round `P0`'s page (`$3C00-$3CFF`) in four runs
(`scripts/boss-banner.mjs` `BANNER_PICTURE_RUNS`): lines 0-8 from `$3B16`
(the missiles' page), 9-37 from `$3D00` (`P1-P3`'s pages), 38-52 from
`$4000`, 53-63 from `$4286` (behind the text rows; the summary's per-sector
row at `$4190` stays clear). The set-up builds them with one rule (a line that
would start in `P0`'s page starts a page on) and two switches; the build
replays that rule and checks every line against the runs, the 4 KB edge and
`P0`'s page. The set-up draws the ship (`draw_player`) into `P0`'s page, puts
`P1-P3` at HPOS 0 (their pages hold picture lines), stores `COLPM0` white and
`GRACTL` players only, and the banner's `DMACTL` gains single-line player
DMA (`$21` -> `$39`); `HPOSP0` and `SIZEP0` keep the last flight frame's
values. The hand-over now calls `sector_reader_blank` (GRACTL off, latches
clear, PMG cleared). The ship shows from the banner's first frame to its
last, white, where it flew (L1: h3913-h4218, X 150, rows 216-230). The 16
black frames before the banner and the 2 at the hand-over are unchanged.
Bytes: `BOSS_BANNER` 229 -> 256 of 256 B (the 3 HPOS stores reuse the clear's
A = 0, the list loop its X = 0); `BOSS_BANNER_KEEP` -5 B. The Breaker's
banner run grows 1,150 -> 1,172 B, 9 -> 10 sectors (inside its 10-sector
reservation): its entries (L1, L5, L9) read 85 sectors, not 84 - 4 host
frames longer (L1: 323 -> 327, bound 350). Player DMA costs the banner ~5
cycles a line; its set-up 13.2-13.9k cycles (6502 core).

**33.2 The whole lance meter from the fight's first frame (G3).** The install
called nothing of the lance's HUD: the fight's first frame wrote the meter's
glyphs, the second its four cells, so the first live raster showed a bare
`T`. The install now calls `lance_hud_meter` once with the display off: the
`T`, the two glyphs (HUD codes 59/60), then the four hollow cells. The page-4
run pays for the `T`'s store with 3 B: the full glyph's first three rows
(`$00, $00, $18`) are the explosion table's last three bytes (`LANCE_PAGE`
255 of 256 B); the install drops its own `T` store (-2 B). The trace's
boss-entry HUD clause exempts the four hollow cells as it exempts the `T`.

**33.3 G2: the right-edge clip.** `PLAYER_X_MAX` 200 -> 192: the
double-width ship's right edge at clock 207, the normal playfield's last, as
its left edge sits on the first (48) at `PLAYER_X_MIN` - symmetric about the
playfield (asserted). Atari800's 336-pixel view spans HPOS 44-211, so both
edges keep 4 clocks of margin; at 200 the outer wing lost 4. `read_input`'s
right test is now `BCS` (at or past the limit), so a contact push past it
cannot drive the ship further. Byte- and cycle-neutral. A movement change:
a route whose bot reaches the right edge (the boss-aim bots) flies
differently from there (see 33.6).

**33.4 HUD G5 and G6.** G5: on the lowest row (`player_y` 225) the ship's
exhaust (row 15, `publish_player_thrust`) is the HUD's blank first scanline,
right over the text. The exhaust is cut on that row (+6 B, 7 cycles), so one
dark line always separates the ship from the HUD; the hull and its hit box
are unchanged. The 6 B come from STARFIELD's C1 zero hole
(`c1_free_music_start_menu` 29 -> 23), so only the near-star routines between
them move (`NEAR_STAR_PIXEL_OPERAND` +6). G6, attributed: the amber 16x1 bar
above the score band is the pickup capsule (`P3`, `COLPM3` `$1C`) sliding
under the HUD - on its last visible frame only its cap's top row was left on
the playfield's last line. `render_fighter_pickup_pmg` now draws nothing once
3 rows or fewer would show; collection is by coordinates, so play is
unchanged. Byte-neutral in PICKUP_CODE (its `CLC` - C = 1 on its only entry -,
its pad, `update_fighter_pickup_pmg`'s `RTS` and one C1 hole byte); the level
runs are byte-identical. STARFIELD packs 6 B larger: initial envelope 36 ->
30 B, boot 97 sectors unchanged.

**33.5 The capital-entry fence hot spot (item 2).** The capital's entry
frame is a fence-bound fighter frame. On it `l2_c_enter` built the island
lookup (`L2_LOOKUP`, 120 entries cleared, the sector's spans filled: 2,371-
3,526 CPU cycles by level, ~6,500 of fence margin under the playfield's DMA)
before that frame's first hull row, whose draw reads it. The Director raises
`CAPITAL_DUE` in a frame's world segment and tests the entry in a later
frame's player segment, so `capital_lookup_prebuild` (BROADSIDE, in C1's
34-B hole and 3 B of the next; its own boot record, 208 sectors unchanged)
runs in the sector segment ahead of `HYBRID_SECTOR_FORCE_FINAL_DRAIN`: on the
frame the flag rose (fighter state, L2 valid) it calls `l2_c_enter`'s lookup
half (`$1C08`, checked by the build against the L2 link) and patches its
`LDA` to an `RTS`, so the entry's `l2_c_enter` - direct or through the repair
dock's `dock_enter` - only sets the capital's phase; with no capital due it
puts the `LDA` back (only while L2 is valid: a boss slot holds `$1C08` after
`L2_DISARM`). The lookup bytes are the entry's (6502 core, all 12 capitals,
`tests/capital-lookup-prebuild.test.mjs`); gameplay is field for field
identical on the aggressive routes but for this task's G1/G2/G3/G6 effects.
22 cycles a frame with no capital due. Aggressive PILOT routes, pre-fence
cycles on the entry frame, base -> head: L1 15,925 -> 11,201, L2 20,261 ->
15,510, L9 23,834 -> 17,341, L10 23,282 -> 16,802, L11 18,533 -> 11,411 (every
level -4.7k to -7.1k); the prebuild frame gains ~6.7k (L10 f3973: 14,375 ->
21,092). Worst fence margin per route: L9 1,580 -> 4,567, L10 2,141 ->
4,111; the minimum over the 12 aggressive PILOT routes 1,580 -> 3,307 (L8
f6086, a frame the change does not touch).
All 36 aggressive routes, base -> head (`~/Projects/cache/vs65/VS65-246/
agg-fence-summary.txt`): the entry frame's pre-fence cycles -4,690 to -7,122
on every route; the minimum fence margin over the 36 is 1,580 (L9 PILOT, its
entry) -> 3,001 (L8 ROOKIE f559, an early frame the change does not touch);
no entry frame binds a route any more; the prebuild frame's smallest margin
is 4,322 (L10 PILOT f3973). 0 misses on both builds.

**33.6 Gauntlet round 3 (metrics, base VS65-243).** P1 PASS: 36 natural, 36
aggressive, 13 alternate, 2 quick and 6 Spread routes, 0 misses, 0 over
32,568; worst natural 32,175 (L12 PILOT; base 32,170), aggressive 32,088,
quick 31,249 / 31,873 (capital Spread NORMAL / capital-960). Even levels'
routes are field for field as before (peaks within ±15 cycles). G2 moves the
boss fights of the odd levels (the Breaker on L1/L5/L9 and the Siege Spine on
L3/L7/L11), whose boss-aim bot reached X 200 and now stops at 192 - in every
changed route the first difference is `player_x` 194 -> 192 in the fight.
Their deaths change by -2 to +2 per cell, which fails P4 (L7 ACE 6 -> 8
deaths), P5 (L7 ROOKIE 1.25 -> 2.28 boss deaths/min and 0 -> 1 beam hits,
L7 ACE 0.96 -> 2.67 and 1 -> 3, L9 ROOKIE 0 -> 1.27) and P7 (L7 PILOT's
fight +8 frames, so L8 PILOT's step falls 6.3 -> 6.1 s against its accepted
6.3 s); P4/P5 are judged on the natural routes (the aggressive ones move
too: L3/L7/L11 cells +-1 death). P2, P3, P6, P8, P9, P10 PASS. Owner decision needed: accept
these G2 cells or move the right limit back.

## 34. Integration: VS65-246's polish on VS65-250's bindings (VS65-247)

Owner order of 2026-12-11. `feat/vs65-247-integration` is
`feat/vs65-250-harpoon-railjack-sledge` (`6045b72`) with
`fix/vs65-246-polish` (`f2f4788`) merged; both sit on VS65-243 (`514858f`).
MEASURED unless marked.

**34.1 Merge.** The code merged without conflicts: 246 touches the banner,
the lance page, the HUD, `read_input` and the capital entry; 250 touches the
region bindings, the kit and the gauntlet tools. Only the docs conflicted:
both wrote a section 32 here (250 keeps 32, 246's is 33) and a STATUS
checkpoint (both kept). Region runs are byte-identical to 250's; boot
97 + 111 = 208 sectors.

**34.2 The capital entry with the new bindings.** L9 / L10 / L12, natural and
aggressive (18 routes), 250 alone against the integration: every capital
entry frame does 6.4-7.1k fewer pre-fence cycles, and the entry is no longer
any route's worst frame (250: agg L9 PILOT 1,580 and natural L9 ROOKIE 2,347
at the entry). The smallest worst margin over the 18 is 2,551 (agg L12
ROOKIE f8524, a road frame; 2,575 on 250 alone). Over all 36 aggressive
routes it is the same 2,551; over the 36 natural ones 1,714 (L11 ACE f3719,
pre-capital road, not touched by either branch). Peaks: natural 32,229 (L12
ACE), aggressive 32,169, quick capital Spread 31,249 and capital-960 31,873,
Spread fixture 32,097; 0 misses.

**34.3 G2 (`PLAYER_X_MAX` 192) is kept, an owner decision.** The gauntlet ran
twice, X 192 (the build) and X 200 (a scratch copy with only the limit
moved back), against VS65-243's round 3. X 200 fails P5 L7 ROOKIE
(1.25 -> 2.52 /min, a beam) and P5 L10 ROOKIE (250's Rail Jack); X 192 adds
P4 L7 ACE, P5 L7 ACE and L9 ROOKIE, and P7 L8 PILOT (6.1 s, accepted 6.3),
L10 PILOT (6.4 s) and L11 PILOT (-2.1 s, accepted 7.9). P5 L7 ROOKIE is not
G2's alone: it fails at X 200 too (246's other changes move that fight). No
cell is recorded as accepted.

**34.4 Boss curve (216 replays a variant).** `docs/boss-curve.json` is
re-measured on the build (X 192). X 200 reproduces 250's curve except L3 and
L11 (up to 2.4 s, 246's other changes) and keeps 250's misses: L9 Breaker t3
ROOKIE 95.2 s over its band, and L10 Citadel t3 not longer than L9 on ROOKIE
and PILOT. X 192 moves every odd level's fight: L1 ROOKIE 52.7 s and L3 PILOT
80.9 s leave their bands (with L9 ROOKIE 95.2 s), and the boss order fails
L4 vs L3 PILOT, L6 vs L5 PILOT and L10 vs L9 ROOKIE. `boss-order-scale`
fails on the first of them, an owner decision with G2.

**34.5 Owner decisions of 2026-12-11 09:06** ([decisions](../decisions/2026-12-11-vs65-250-open-cells.md)).
VS65-250's two cells are accepted. P5 L10 ROOKIE at 1.53 /min and 1 beam is
in the accepted-cells record (the Rail Jack's lanes stay 96/152): the gauntlet
passes it at both X values. The L9 Breaker tier 3 ROOKIE cell is a curve
exception at 95.2 s (`ACCEPTED_LONG` in `boss-order-scale`: that value or
nearer the band; in the boss-order steps it counts at its band's upper edge,
so the L10 Citadel's ROOKIE step passes). Left: on X 192 G2's cells (P4/P5/P7
and the curve's L1 ROOKIE, L3 PILOT and two PILOT order steps); on X 200 P5
L7 ROOKIE and the curve's L10-vs-L9 PILOT step (108.1 vs 110.0 s). G2 stays
open.

## 35. Gauntlet round 2 fixes: the ship through the boss handoffs, Harpoon and Sledge readability, Sledge fairness, L11 length (VS65-251)

Owner order of 2026-12-11 on `feat/vs65-247-integration` (`13c4aad`), after
the graphics review VS65-248 (FAIL: G1-G4) and the play review VS65-249
(FAIL: P4/P5/P7; the Sledge kills a higher-flying player at L12's start).
MEASURED unless marked. G2 (`PLAYER_X_MAX` 192) is still open and kept.

**35.1 The white ship through both boss handoffs (critic G1).** The entry's
head (`boss_enter_head`) blanked the display and cleared the PMG area before
the theme's and the banner screen's reads (16 black frames), and the banner's
hand-over blanked again before the install (2-3 black frames). Now both
blanks wait for line 240 (`wait_frame_at_line` at VCOUNT `$77`: every ship
row has been shown), blank and clear as before, and put the ship straight
back (`boss_ship_on`: `draw_player`, GRACTL players, DMACTL `$18` - player
DMA with the list and the playfield off; ANTIC fetches the players with the
list off, and width 0 keeps it from repeating the list's last line). The
clear and the redraw end by line ~5 (ESTIMATE ~8,100 cycles from line 240
with no DMA), above `PLAYER_Y_MIN`; an assert holds it. The install keeps P0
on too (DMACTL `$18` while it switches lists) and erases the rows the ship
leaves when it clamps the ship under the band, then redraws at once.
Bytes: the routine is 17 B in STARFIELD's C1 hole (the initial block's packed
room was 18: it stays 97 sectors); the head pays for its wait with
`music_stop` in place of `music_stop_gameplay` + `pause_silence_audio` (the
same, plus the capital explosion's sound timer; 3 B) and its A = 0 (2 B);
BOSS_INSTALL merges two loads (2 B). Native L1 PILOT, frames h3888-3922 and
h4212-4234: the 248 white ship pixels on every black frame (h3898-3913,
h4224-4225); gameplay identical (L1, L9 and L10 routes equal to VS65-247's
to the frame). Left: the frame the blank starts in shows the HUD's first 2-3
scan lines before the display goes off.

**35.2 The top edge (critic G2).** The torn ship was the respawn pulse's
refresh (erase, then redraw, on the 8-frame boundary; the frames show the dim
pulse grey): the beam met rows between the two. The refresh and the end of
respawn protection now redraw in place (same image; the pulse is COLPM0);
their erases are pads behind the routines' RTS, so no address moves.

**35.3 The Harpoon's hit (critic G3).** A survived hit with no telegraph on
screen showed the kernel's common streak (the shell pair: a solid block), and
in the lock the cocked head's hit frame (the warning's shape). New kit frames
(`look.armed.restHit`, tip state 7; `lockHit`, tip state 8;
`KIT_HAS_REST_HIT`, compiled only where every type of the run has one - L9):
the dive's hit shows the spike cracked for one frame (stem stepped, both
barbs and the point kept), drawn on its cell boundary that frame (the quad
holds the look); the lock's hit shows the lock frame cracked. The gauntlet
observer counts tip 7 as no warning. L9's run 1,212 -> 1,274 of 1,405 B;
every other run byte-identical.

**35.4 The Sledge's rams (critic G4).** On L12 the lamps are drawn in the
hostile hue, so VS65-250's warning was a one-pixel cap above and below each
end. Now both warning cels have full-height rams, two pixels wide on every
row (armed: straight; pulse: flared wedges, and the beam's ports move out a
pixel); the hit frame keeps the rams. Same bytes (L12 1,157 B).

**35.5 The Sledge's fairness (VS65-249).** The first member was admitted on
L12's frame 0 and raked after 52 / 44 / 36 frames; the second 112 frames
later on the same row; a player flying above the bottom row (the rookie-like
`evasive` bot) took 5 + 5 / 7 + 3 tenths and lost a life at f169 / f163 on
PILOT / ACE. Five variants flown (rookie-like, aggressive and natural L12,
each difficulty): a longer warning alone (64/56/48) keeps both deaths; every
variant with a 36-frame entry stops them; a longer warning with the entry
drops the natural bot's kills to 1 of 6 (P2 needs 25-90 %). Chosen: the
appear phase 4 -> 36 frames (the ram at rest at its edge, seen where it will
rake, before the stock warning: the rake starts 84 / 76 / 68 frames after
admission) and the spacing 112 -> 176 (3.5 s between the rakes). 0 B.
Outcome: rookie-like 0 / 0 / 7 tenths of Sledge contact and no Sledge death
(was 6 / 10 / 10 and two deaths); aggressive 0 / 0 / 0 (was 0 / 5 / 7);
natural 0 contact, 2 of 6 killed (P2 in band).

**35.6 L11 longer than L10 (VS65-249 P7).** L11 PILOT's road was shorter
than L10's even with no region enemy. L11's asteroid field (after the
Sever's swarm, so everything before it flies as before) 520 -> 736 rows
(L10's is 752): +10.8 / +9.5 / +8.6 s of road. The fights it leads into move
by route divergence, so the length is a scan (600-880 rows, 8-row steps at X
192; the passing ones at X 200): 736 is the one length near L10's that keeps
every L11 cell (P4-P9) at both X values. L10 -> L11: +34.7 / +13.8 / +16.8 s
at X 192, +25.3 / +8.9 / +16.6 s at X 200; L11 -> L12: +13.8 / +28.3 /
+23.5 s and +23.2 / +33.2 / +23.7 s.

**35.7 Gauntlet round 3 (against VS65-243's round 3).** P1: 36 natural + 36
aggressive + 2 quick routes, 0 misses, worst 32,159 (natural L3 PILOT) /
32,088 (aggressive); quick 31,249 / 31,873; Spread fixture 32,097. X 200
passes P1-P10. X 192 fails only G2's cells: P4 and P5 L7 ACE, P7 L8 PILOT
(6.1 s, accepted 6.3) and L10 PILOT (6.4 s). P7 L11 PILOT passes the
ordinary rule now (+13.8 s; its accepted 7.9 s is not needed). No cell is
recorded as accepted.

**35.8 Boss curve (216 replays).** `docs/boss-curve.json` re-measured on the
build (X 192). Only L11's fights move (the curve starts at the capital, so the
longer field is flown): Spine t3 97.4 -> 108.5 / 127.3 -> 131.9 /
160.9 -> 169.3 s, all in band and below L12's Bastion. Every boss entry is 2
host frames longer (the two line-240 waits): 329-344, under the 350 limit.
The rule misses are VS65-247's, unchanged (G2's L1 ROOKIE, L3 PILOT, L4/L3
and L6/L5 PILOT; L9 ROOKIE passes on its accepted exception);
`boss-order-scale` still stops at L1 ROOKIE 52.7 s.

**35.9 Trace clause.** `bossEntryBlackFrames` (scripts/runtime-wall-trace.mjs)
expected DMACTL 0 before the banner's store; it now expects `$18`, the ship's
DMA alone (any other value - no ship, or a list - fails;
tests/boss-entry-black-frames.test.mjs).
