# Current memory map

## Spread-carrier frame and respawn tear — VS65-254 (2026-12-16)

MEASURED from the build. Owner decision 2026-12-11 17:33 (option 1): the
pre-fence PairShot map lives in the Light kernel's free run space; the initial
block stays at **97** sectors (STOP rule, decision 6), the Light DFMC record
grows **8 -> 9** sectors (1,003 -> 1,080 packed B), total **209** sectors
(97 + 112). Initial block content 12,403 -> 12,371 B (envelope 45 B); the
ENTITY_CODE stream packs 32 B smaller (staging-to-BROADSIDE margin 428 -> 460).

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| `$3A91-$3AE2` | 82 (+82) | `map_fighter_projectile_slot` (Light kernel segment `PAIRSHOT_MAP`, the link's last): a slot's screen code and cell into `FIGHTER_PROJECTILE_NEXT_*`; main binds by constant `PAIRSHOT_MAP_BASE` (asserted in the kernel). Kernel end `$3A91` -> `$3AE3`, **29 B** free before PMG RAM | `resident` (Light kernel) |
| `$91CA-$925A` | 145 (-112 +145) | ENTITY_CODE C1 hole `c1_free_draw_options_labels`, 112 -> **145 B** | `resident` (ENTITY_CODE) |
| `$925B-$9277` | 29 (+29) | `fighter_frame_pre_wait` (main's pre-wait call, an operand-only re-point of its `JSR SECTOR_READER_STATS_FIGHTER`) and `prepare_fighter_projectile_overlays` (the VCOUNT-bounded pre-fence pass) | `resident` (ENTITY_CODE) |
| `$9278-$92A4` | 45 (-62) | `render_fighter_projectile_overlays`' head: the flag test, the fallback map and the copy; `profile_projectile_pointer_end` (`$92A5`) and every later ENTITY_CODE address are unchanged (asserted) | `resident` (ENTITY_CODE) |
| `$545A-$5463` | 10 (0) | `FIGHTER_PROJECTILE_PREPARED` (bit 7: mapped before the fence), the former never-read `FIGHTER_PROJECTILE_BACKUP_BOTTOM`; still inside the 138-B block `init_fighter_projectiles` clears | `resident` (PROJECTILES) |
| `$54C6-$54E3` | 30 (+30) | `FIGHTER_PROJECTILE_NEXT_CODE` / `_LO` / `_HI`, written for each mapped slot before the renderer reads it; the whole former free tail of `PROJECTILE_RAM` (0 B left) | `resident` (PROJECTILES) |
| `read_input` | 0 | the respawn protection's vertical move no longer erases all 16 rows first (critic VS65-252 G2): 26 B become a never-executed pad after its RTS, so `erase_player` and every later CODE address stay put | `resident` (CODE) |

## Bracket final — VS65-227 (2026-12-08)

MEASURED from the build. No resident byte, no address, segment or size
changes; total 208 sectors (97 + 111), initial block 12,416 B.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| region run L8 | -1,254 | the empty run again, 18 B (1,387 free): the Bracket's L8 binding is removed (owner decision 2026-12-08 ~23:00, 1) | `level` |
| region runs L2-L7, L9 | 0 | byte-identical to VS65-224's (L6 1,369 B) | `level` |
| BROADSIDE `copy_engine_animation_phase` | 0 | `ldy #$C3` replaces `ldy #$D7`: the enemy engine strip's dark phase draws black, not COLPF0 | `resident` (BROADSIDE) |
| level images L1 / L4 / L7 / L9 / L10 / L12, capital hull glyph bytes | 0 | the enemy surface glyphs' COLPF0 pixels drawn in the hostile hue on a white / grey highlight level (build rule `hostileHullTrim`); same 56 glyph bytes, other values | `level` |

## Bracket gauntlet round 1 — VS65-224 (2026-12-08)

MEASURED from the build. No address, segment, range or size changes outside
the two Bracket runs: total 208 sectors (97 + 111), initial block 12,416 B,
no pinned address moves.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| region run L6 | +20 | 1,369 B of 1,405 (36 free): the stop follows the player's column while the approach slides (`flight()`, the re-sample under the every-frame cadence test); the stop offsets and sample bias are generated constants (`KIT_STOP_SAMPLE` / `KIT_STOP_LEFT` / `KIT_STOP_SPAN`, 0 B); the Bracket's warning cells change content, not size | `level` |
| region run L8 | +20 | 1,272 B of 1,405 (133 free): the same; the binding's lanes 64 / 184 | `level` |
| region runs L2 / L3 / L4 / L5 / L7 / L9 | 0 | byte-identical (`KIT_HAS_STOP 0`) | `level` |
| BROADSIDE `advance_tracked_muzzles` | 0 | `tay` replaces `ldy #$00` (the muzzle cell's column, not column 0); one never-executed pad byte after its `jmp` keeps `@deactivate` and every later BROADSIDE address | `resident` (BROADSIDE) |
| level images L3 / L6 / L9 / L12, capital hull glyph bytes | 0 | the enemy hull greebles draw no pixel 2 (the allied steel); same 56 glyph bytes, other values | `level` |

## The Bracket on L6 and L8 — VS65-221 (2026-12-08)

MEASURED from the build. Only the per-level region runs in the menu window
(`$0C00-$117F`) change: no resident byte, no boot sector, no transport
sector, no pinned address; total 208 sectors (97 + 111), initial block
12,416 B.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| region run L6 | -28 | 1,349 B of 1,405 (56 free): the Scuttle and the Bracket (was the Scuttle and the Shutter, 1,377 B; owner decision 2026-12-08, option A of VS65-218). The Bracket's look and its armed / pulse / hit cells (64 B), type, binding and seven phases (47 B), the stop verb in `flight()` and the sample at admission (`rk_stop`, ~90 B); the Shutter's block frame, hit disposition and shot-site table are gone with it | `level` |
| region run L8 | +1,234 | 1,252 B of 1,405 (153 free): the Bracket alone (was the empty run, 18 B) | `level` |
| region runs L2 / L3 / L4 / L5 / L7 / L9 | 0 | byte-identical to VS65-216's (`KIT_HAS_STOP 0`) | `level` |

The disk differs from VS65-216's only in the L6 / L8 run sectors, their folds
in the L6 / L8 level images (sectors 613, 620) and the checksums that cover
them (sectors 16, 97, 193-194, 597).

## Shutter readability — VS65-216 (2026-12-07)

MEASURED from the build. No boot sector, no transport sector, no pinned
address moves; total 208 sectors (97 + 111), initial block 12,416 B.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| `$5E2B-$5E58` | 46 (+46) | `region_shot_hook` (critic VS65-214 G3) and its two 3-B glyph tables, after `region_hit_hook` in BROADSIDE's 93-B C1 hole `c1_free_handle_options_input_resident` (19 B left, `$5E5A-$5E6C`). Reached only through the PairShot render's `JSR player_projectile_solid_backing` operand (`region_site_shot`, `$92BB` in ENTITY_CODE, whose bytes do not change), which the Shutter's runs (L5, L6, L9) patch | `resident` (BROADSIDE) |
| `$5E59` | 1 (+1) | `region_shot_guard`: the guarded look key the blocking run's INSTALL writes (no undo: unreachable once the site is restored) | `resident` (BROADSIDE) |
| `$58F4-$593E` | 75 (+6) | region core: the undo list holds 13 site bytes (was 11: the shot site's two), so `region_hook_sites_hi` / `region_hook_saved` / `region_hooks_restore` move 2 / 4 / 6 B; `c1_free_music_tick` starts at `$593F` (233 B, was 239) | `resident` (STARFIELD) |
| region runs L5 / L6 / L9 | +47 / +47 / +47 | 1,392 / 1,377 / 1,280 B of 1,405 (13 / 28 / 125 free): the block frame (16 B cell + 1 B tip state), its C (~50 B), the shot site's table (6 B) and the guard write (5 B), less 34 B from the two-pass telegraph copy (`REGION_RUN_BLOCK` runs only) | `level` |
| region runs L2 / L3 / L4 / L7 | 0 | unchanged sizes; two operand bytes of each INSTALL differ (the moved undo list) | `level` |

The BROADSIDE record packs to **5,558 B** of 44 sectors (5,611; was 5,514);
the starfield stream 1,054 -> 1,053 B.

## Kit trim and the Shutter — VS65-212 (2026-12-07)

MEASURED from the build. Only the per-level region runs in the menu window
(`$0C00-$117F`) change: no resident byte, no boot sector, no pinned address.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| `$0C08 + 16 x looks` (`region_run_tips`) | 48 a type | the kit's telegraph cells - armed, pulse, hit, type by type - now follow the run's look table and are indexed from it: tip state 0 is the look itself (the plain copy and the row byte are gone, 20 B a type); the dispatcher follows them | `level` |
| region runs L2 / L3 / L4 / L6 / L7 | -94 / -113 / -113 / -94 / -113 | 1,157 / 1,254 / 1,259 / 1,147 / 1,269 B of 1,405 (the trim alone) | `level` |
| region run L5 | +89 | 1,345 B (was 1,256): the Spire and the Shutter, with the hit disposition (VS65-202) - 60 B free | `level` |
| `$58F4-$5938` undo list | 0 | now filled to all 11 site bytes on L5 (the hit site); 9 elsewhere | `resident` |

The disk guard's sum table (`guard_sums`, light kernel) differs in 4 B: the
summary art run's (the runs' new folds) and the identity sector's entries. The
initial block stays 12,416 B / 97 sectors; total 208 sectors.

## Hit-disposition hook — VS65-202 (2026-12-07)

MEASURED from the build. No boot sector, no transport sector, no pinned
address moves.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| `$5E10-$5E2A` | 27 | `region_hit_hook` (campaign enemies v2 T4): the region core's hit hook, at the head of BROADSIDE's 93-B C1 hole `c1_free_handle_options_input_resident` (66 B left, `$5E2B-$5E6C`). Reached only through light_shot's `JSR` operand (`region_site_hit` = `light_shot` + 76, `$36C2`), which a run with a shield phase or a capped type patches; no shipped run does | `resident` (BROADSIDE) |
| `$58F4-$5938` | 69 (+6) | region core: the undo list holds 11 site bytes (was 9), so `region_hook_sites_hi` / `region_hook_saved` / `region_hooks_restore` move 2 / 4 / 6 B; `c1_free_music_tick` starts at `$5939` (239 B, was 245) | `resident` (STARFIELD) |
| region runs L2/L3/L4/L6 | 0 | unchanged sizes (1,184 / 1,357 / 1,263 / 1,263 B); two operand bytes of each INSTALL differ (the moved undo list) | `level` |
| test-only `region-run-hit-probe.bin` | 1,279 | never on the disk: the kit with one shield / Spread-cap type; the disposition is **+107 B** of run (ASM veneer 44, C 48 + state and table 2, dispatcher 7, site table 6) against the same type without it (1,172 B) | — |

The BROADSIDE record packs to **5,509 B** of 44 sectors (5,611; was 5,484,
102 B of room left); the initial block's content 12,384 -> **12,383 B**
(envelope 33), still 97 sectors; total 208 sectors. Boot smoke: cold-boot
frontend **1,376** / 1,367 host frames (BASIC off / on), START GAME to
gameplay f3,396 - identical to VS65-198.

## Scuttle warning frames, allied broadside cap — VS65-198 (2026-12-06)

MEASURED from the build. One more transport sector (the BROADSIDE record);
no pinned address moves, no new state.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| `$71A8-$71B4` | 13 | `broadside_warning_colour`: a broadside warning's missile wears its side's colour (`COLPM1`+slot, by `BROAD_OWNER`); 13 of `launch_flash_layout_pad`'s 14 zero bytes (1 left), so `update_engine_animation` (`$71B6`) and `free_broadside_slot` (`$76A7`) stay put; `render_broadside_warning`'s first load moved into it | `resident` (BROADSIDE) |
| `$6C52-$6C53` | 2 | `broadside_cap_colours` (allied `GAMEPLAY_COLPF2`, enemy `BROADSIDE_WARNING_COLOUR`): two of the four pad bytes behind `publish_broadside_missile_sizes` (2 left) | `resident` (BROADSIDE) |
| region runs L3/L4/L6 | +91 / +89 / +89 | the kit's armed frames (`KIT_HAS_FRAMES`): the Scuttle's pulse and hit telegraph groups (2 x 17 B), the two per-type tip-state tables, `rk_off` and the C; `region_kit_tip` takes a tip state (byte-neutral). L3 1,266 -> **1,357 B** (48 free), L4/L6 1,174 -> **1,263 B** (142 free); L2 unchanged at 1,184 B | `level` |

The BROADSIDE record packs to **5,484 B**, one byte over 43 sectors
(43 x 128 - 21 = 5,483; was 5,471): 43 -> 44 sectors, chunks 110 -> 111,
total 207 -> **208** sectors, and the largest record's staging grows to
`$8100-$96FF`. Boot smoke MEASURED: cold-boot frontend 1,372 -> **1,376**
host frames (BASIC on 1,363 -> 1,367; ceiling 1,402); the initial block is
unchanged at 97 sectors.

## Torpedo colour and frozen warnings — VS65-194 (2026-12-06)

MEASURED from the build. Byte-neutral across the boss slots; no new sector.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| `$00C4-$00C5` | 2 | `b2_colour` (the two missile colours the band DLI publishes) moves from slot D's BSS into the lance's zero-page reservation; `LANCE_ZP` 14 -> **16/16 B** | `overlay` |
| boss slot D `$1900-$1FFF` | +2 | `b2_free` gives every freed missile the idle cyan back (which also marks `b2_owner` free, +3), the death freeze's bright-warning loop (+11); paid by install-time code (`b2_prepare` -4, `b2_restore` -2, `laser_tier` -1, `laser_prepare` -3) and the BSS (-2): code 1,686 -> 1,690 B, BSS 104 -> 102 B; **1,792/1,792 B, 0 free** (was 2). The per-frame paths keep their bytes and cycles; the DLI reads `b2_colour` absolute | `overlay` |
| lance run `$B900-$BBFF` | +2 | `lance_c_aim` launches only while M1 is free (+7, the charged branch), `lance_indicate` no longer writes `SIZEP2` (-3): **766/768 B** | `overlay` |
| region runs L2/L3 | +28 | `region_c_tick`: one-frame hit streak while the telegraph shows (1,156 -> 1,184 B, 221 B free) | `level` |

## Contact fairness — VS65-134 (2026-11-27)

MEASURED from the build. Light body contact (3/5/7 HULL units) and capital
damage (1/2/2) by difficulty, 17 B of code in three existing homes and no
new state:

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| `$6CF0-$6CF1` | 2 | `apply_scaled_player_damage` (`adc #3`, falls into `apply_player_damage`): the former `apply_broadside_player_damage: lda #2` entry, same bytes, so `apply_player_damage` (`$6CF2`) and `free_broadside_slot` (`$76A7`) stay put | `resident` (BROADSIDE) |
| `$9D55-$9D5B` | 7 | `apply_light_contact_damage` at ENTITY_CODE's tail (9 -> **2 B** free, `$9D5C-$9D5D`); resident because boss escorts touch the ship too | `resident` |
| `$A9EC-$A9F5` | 10 | `capital_player_damage` in every level image's hole B behind `level_look_hook` (hole B 84 -> **94/104 B**); fighter play only, which is the only place capital shells, hull and fragment contact and L2 islands exist; main calls it by the pin `apply_broadside_player_damage = $A9EC`, the Light-kernel link asserts it | `level` |

Initial block content 12,900 -> **12,907 B** (envelope 28 -> 21, 9 B above
the 12-B footer), still 101 boot sectors; 101 + 111 = 212 sectors. The C
extension stream (`HYBRID_C_EXT` tail, owner floor 16 B) is unchanged at 18 B
free; the Light record stays 1,003/1,003 B (its contact call site keeps five
bytes); BROADSIDE packs to 5,603 B as before; level images stay 2,048 B.

## Laser fix, star speed and thrust — VS65-150 (2026-11-29)

MEASURED from the build.

| Range | Bytes | Owner | Phase |
| --- | ---: | --- | --- |
| boss slot D `$1900-$1FFF` | +3 | `laser_collide` ORs `BROAD_DAMAGE_COOLDOWN` into the fired test: slot D **1,792/1,792 B** (0 free), 14 sectors | `overlay` |
| `$A9EC-$A9F4` | 9 | `level_look_hook` also installs the level's near-star step (look byte 1, `$ABD6`) into the advance and erase operands (prototype B) | `level` |
| `$A9F5-$A9FE` | 10 | `capital_player_damage`, pinned `apply_broadside_player_damage = $A9F5`: hole B **103/104 B** | `level` |
| STARFIELD | 1,418 B | `publish_player_thrust` (P0 row 15) and the indexed four-slot row loop (prototype C); packed 1,315 B, free tail 10 B | `resident` |

Initial block content 12,907 -> **12,913 B** (envelope 21 -> 15, 3 B above
the 12-B footer), still 101 boot sectors; 101 + 111 = 212 sectors.
`NEAR_STAR_PIXEL_OPERAND` is `$57F0`. ENTITY_CODE tail 2 B and the
`HYBRID_C_EXT` tail 18 B are unchanged; the repair dock stays 469/471 B.

## Light smoothing R1 columns — VS65-33 (2026-11-20)

MEASURED from the build. LIFE (state, colour, collect, ordinary rotation,
pick, sector entry) and the boss entry's region read leave the Light
composite for two holes of the inert pattern every level image carries:
`$A817-$A87F` (103/105 B, behind the boss theme's 256-B copy; resident in
fighter and boss play) and `$A998-$A9FF` (67/104 B, behind the hull block;
fighter play only, every boss's band A lands over it). The composite is
`$3643-$3A8A` (1,096 B, 998 B packed, 8 sectors): kernel 822 B unchanged,
disk guard and capital vector image on their pins, pause markers at `$39FE`,
then the new `LIGHT_KERNEL_TAIL` (131 B: the kill path, `light_top`, the
sanitizing resolver, `light_columns`); 117 B free before PMG RAM.
`HYBRID_LIGHT_ROWS` grows 4 B down to `$9FDE` for the column flags;
`DIRECTOR_RAM`'s declared area ends at `$9FDD` (free tail 142 B).
Transport 212 sectors.

## M3 endings-only repair — 2026-11-02 candidate

MEASURED admission spread adds43 CONTENT_CODE B,0 new state B,0 L2/window B.
Content1906/1920 (14 free), window2437/2811 (374 free), L2 1457/1536 usable
(79 free plus256 protected). Reserved homes and transport214 sectors unchanged.
CONTENT_CODE is$1181–$18B8; existing57-B CONTENT_DATA moves to$18B9–$18F1.
Generated ranges below reflect the link. No new reservation or state array.
Direct linked admission adds at most59 instruction cycles, once per frame.
[Current proof and PAL measurements](diagnostics/m3-endings/report.md).

## M3 final combined handoff — 2026-11-01

MEASURED content1863/1920 (57 free), window2437/2811 usable (374 free;
3584 physical capacity,1147 physical free), L2 1457/1536 usable (79 free,
plus256 protected), arena830/832, Director high324, extension878/tail21.
Initial content12865,11 records/214 total transport sectors. Tuning/ceiling4
adds0 code/state/allocation bytes; all slot/render/glyph-pair storage existed.
M3 window growth135 B remains≤300. M3_L2 at$1E0A holds131-B volley prep and
36-B HP policy, ends$1EB1. Appearance HP$ABB3-$ABB6 leaves$ABB7 before summary.
No new reserve/segment/address. CPU worst32224, hard margin344; target exceeded
724. [Final resources, tests and play handoff](diagnostics/m3/final/report.md).

## M3 checkpoint3 — 2026-11-01

MEASURED content1,863/1,920 B; window2,421/2,811 usable; L2 1,421/1,536
usable plus256 protected. M3_L2 aliases$1E0A-$1EFF, the existing L2 tail,
and emits131 helper bytes appended into its checked image. Shared checked
validity and gameplay/fighter guard precedes entry. No new memory capacity.
[Checkpoint3 audit](diagnostics/m3/checkpoint-3/implementation/report.md).

## M3 checkpoint2 — 2026-10-31

MEASURED: checked content1,800/1,920 B (+677:660 code +17 state/table),
window2,384/2,811 usable B (+82), L2 1,290 B unchanged. Content state is
cleared on checked gameplay initialization and successful admission/reuse;
invalid-home guards precede every state/code read. LEVEL_PATHS aliases the
existing96-B payload block at $AB30, not extra RAM. No new protected range
is consumed. Checkpoint1 was1,491 B; checkpoint2 adds304 code +5 state/table
B in content, zero window/L2. Content has120 B free; window427 usable;
L2 246 usable plus256 protected. The later HP helper's placement still waits
for compiled full M3. [Checkpoint audit](diagnostics/m3/checkpoint-2/report.md).

## M3-H session 2 finish — 2026-10-31

MEASURED: resident window **2,290 B**, **+222 B** across session 2,
28 B below the owner ceiling of +250 B. Arena **830/832 B**, Director
**324 B**, L2 **1,290/1,792 B**, decoded extension **875 B**.
Checked content home `$1180–$18FF` uses **1,097/1,920 B** (823 free):
1 B header, 1,067 B code, 29 B data (24 B H13 tables + 5 B existing state).
The final Bomber sideways departure adds **68 B home code** (56 C, 12 ASM),
**0 B window/state/arena/Director**. H12/H13 stay in this checked home with
resident validity/phase guards. Heavy policy state is 13 B; damage metadata
is 8 B; damaged bodies reuse the existing 32 B H16 reservation.
Home stays 15 disk sectors, extension 7, window 15; transport total 213.
Fixed-size content reads and level-load time add **0 sectors / 0 cycles**
for this departure change; whole-session transport growth is 2 sectors.
No reserved ranges change. [Final measurements](diagnostics/m3h-session2/session-finish/measurements.json).

## Spine B3 refreshed onto main — 2026-10-30

MEASURED against main `a066098`: R3 `BOSS_F_CODE` **213 -> 243 B**
(+30), F occupied span **323 -> 353/512 B** (159 free), look data
**80 -> 98/110 B** (18 B reclaimed padding). R3 glyphs **864 -> 976/1024 B**
(+112, 48 free); charset disk run **896 -> 1024 B**, 7 -> 8 sectors.
F disk run remains 384 B / 3 sectors. All other linked segment starts/sizes
and reserved ranges are unchanged; resident allocation delta 0.
Shared boss image, R3 theme and banner have size delta 0; only generated
R3 sector-count/integrity/progress-bar metadata changes in those runs.
[Complete main/candidate segment table](diagnostics/spine-nacelle-link-refresh-2026-10-30/byte-comparison.json).
The older B-to-B3 accounting below remains historical.

## Siege Spine B3 link candidate — 2026-10-26

Current candidate delta from B (`73f7512`), MEASURED by the compiler/build:
R3 overlay F `$5200–$53FF` remains **353/512 B, 159 free**, last occupied
byte `$5360`. Layouts remain 9 B per side, look tail 98/110 B, transport three
sectors; helper/call/tables unchanged. R3 charset `$0C00–$0FFF` grows
**952 -> 976 B**, 119 -> 122 codes, free **72 -> 48 B**, last glyph byte
`$0FCF`; transport remains eight sectors. B3 adds 7 right glyphs (56 B) and
7 mirror-only glyphs (56 B), replacing B's 48+40 B: net **+24 B**.
No reserved address/range or resident allocation change. L2, window, summary
and start-block sources untouched. This candidate-specific accounting
supplements the historical snapshots below.
[Plan and B3 evidence](plans/spine-nacelle-link.md).

Accepted runtime checkpoint: `b4b942e` on `experiment/hybrid-c-director`
(XEX `96546807…`, owner smoke PASS 2026-09-16). The linked-segment and BSS
tables below are still the earlier `41ace65` snapshot (Light Wingman M1 + solid
PMG pickup, XEX `900152fe…`); the accepted placement changes since then are
listed in *Accepted placement since `41ace65`* and override those rows.
Sections marked *earlier `2df89da`* were not regenerated.

> **STALE ROWS — read this first.** The *Linked segments* table below and the
> *BSS and high relocated runtime* table near the end are `41ace65` snapshots
> and are wrong at the current HEAD in ways that have already caused a runtime
> crash (they state a 45 B `ENTITY_CODE` tail where the measured tail is 1 B).
> The authoritative rows are in *Segment free tails at the current checkpoint*
> further down, and a full re-measured segment table with real neighbours and
> real free tails is in [project-overview.md](project-overview.md) §2, which
> also lists every stale row in this file individually (§8.1, §8.2).
>
> **Corrected 2026-09-20.** Every stale row named in `project-overview.md`
> §8.1 and §8.2 now carries its measured value **inline, at the point a reader
> hits it**, instead of only being listed elsewhere. The historical row is kept
> beside it, because the history of how a tail moved is the reason these
> sections exist. Rows corrected this way are marked `[SUPERSEDED …]`.
>
> **Corrected 2026-10-03.** The authoritative map is now the generated block
> below. *Segment free tails at the current checkpoint* and
> `project-overview.md` §2 are 2026-09-18/20 measurements and have drifted
> too. Every row of the current-state tables that the build contradicted on
> 2026-10-03 carries its build value inline, marked `[BUILD 2026-10-03 …]`.

> **Generated map (2026-10-03).** The section *Generated map — from the
> build* directly below is rendered from the default build by
> `npm run memory-map` (`scripts/memory-map-report.mjs`) and checked by
> `tests/memory-map-generated.test.mjs`. It covers `$0000-$FFFF` in address
> order, with phases, the unclaimed ranges, reservation tails, cfg overlaps,
> phase reuse and per-segment contents. Where any hand-written row in this
> file disagrees with it, the generated block is right. The hand-written
> sections stay as design notes and history.

### Capital content v2 increments 1+0 merge candidate at 434871e (2026-10-28)

Platform 1 OWNER-ACCEPTED at f0b0dd1. Committed increment 0 at `434871e` links
CONTENT_HEADER/CODE/DATA at $1180–$13E3:612 B in the checked 1,920-B image,
including 5 B state: **1,308 B free as of `434871e`**. Increment 2 at `bfda36b` is
PARKED and excluded from this map. The Director link emits this as a separate file; its
resident high segment shrinks 634→324 B (Amendment6 inline row guard adds 6 B). Window grows 3 B to 2,068 B, arena
unchanged. L2 remains1290 B (+40 versus5053697); reserve 256 B untouched.
Reader 1,512 B unchanged. Generated map includes the shared link's content
labels; content-module.map is currently an alias of the Director map.
Amendment6 recovers measured Heavy row overhead to28 ordinary /52 trigger CPU
(60 gate,63 tolerated). No M3-H reservation change. Native outcomes and play
delivery are recorded in the current audit; owner acceptance remains pending.
See [report](audits/2026-10-28-capital-content-v2.md).

<!-- BEGIN GENERATED MEMORY MAP: npm run memory-map -->

## Generated map — from the build

Generated by `scripts/memory-map-report.mjs` from `build/*.map`, `build/*.lbl`, `build/*.lst`, `build/manifest.json`, `cfg/*.cfg` and the equates of `src/main.s`. **Do not edit by hand**: run `npm run memory-map` after a build; `tests/memory-map-generated.test.mjs` fails when this block does not match the build. Where the hand-written sections below disagree with this block, this block is right.

Ranges are inclusive. Rows overlap where bytes change owner between phases; overlapping rows are never additive free memory. Physical use, reservation tails and unclaimed space are reported in separate tables.

### Phases

| Phase | Meaning |
| --- | --- |
| `boot` | stage 2 / cold start only; dead before the first menu frame |
| `splash` | the boot splash hold (inside boot) |
| `loader` | the loader screen (inside boot) |
| `resident` | published by stage 2, lives until RESET |
| `menu` | the frontend screens only |
| `session` | from the first START GAME of a session until RESET |
| `level` | refilled from the level image at every START GAME |
| `overlay` | an overlay slot's current run, restored by the sector reader |
| `pause` | while the pause menu is up |
| `attract` | from the menu SPACE press to the demo return |
| `summary` | while the level-summary screen is up |
| `boss-entry` | the boss entry's transition (black, then the banner and its reads; the WARNING text screen until feat/boss-banners), M5b-S3, feat/boss-banners |

### Address map `$0000-$FFFF`

| Range | Size | Kind | Owner | Phases | Source |
| --- | ---: | --- | --- | --- | --- |
| `$0000-$007F` | 128 B | machine | OS zero page (the game's ZP area starts at the cfg's `ZP` start) | `boot` `resident` | cfg/atari-boot.cfg `ZP` |
| `$0080-$009F` | 32 B | segment | `ZEROPAGE` — main: zero-page runtime variables | `resident` | build/void-strike-65.map |
| `$00A0-$00A1` | 2 B | segment | `READER_ZP` — sector reader (zp),y pointer | `resident` | build/sector-reader.map |
| `$00A2-$00AB` | 10 B | state | menu music v2 column pointers and publication scratch (equates) | `resident` | src/main.s `MUSIC_VOICE_COLUMN` |
| `$00AC-$00B5` | 10 B | state | level-summary stat block (`STATS_SHOTS` … `STATS_BONUS`), cleared at every START GAME | `session` | manifest `levelSummary.statBlock` |
| `$00B6-$00C5` | 16 B | segment | `LANCE_ZP` — the VOID LANCE's state in the zero page (the torpedo - its lines, its HPOS, the exhaust's and the explosion's counts -, the reticle's line and mark, the readiness shown, the slow frame's stick, the HUD meter's cells shown, the ordinary fire's hold after a launch): the boss sector only, cleared by the boss install at every entry; MEASURED written by nothing else but the OS's RAM clear at boot and RESET (the trace's zero_page_b6 watch); since VS65-194 its last two bytes are slot D's missile colours (`b2_colour`, the band DLI's), written only by slot D's and slot E's laser code (the same watch) | `overlay` | build/boss.map |
| `$00C6` | 1 B | state | live score leading digit | `resident` | src/main.s `score_bcd_top` |
| `$00C7-$00FF` | 57 B | unclaimed | **unclaimed — not measured** | — | — |
| `$0100-$01FF` | 256 B | machine | 6502 stack | `boot` `resident` | 6502 |
| `$0200-$03FF` | 512 B | machine | OS page 2-3 workspace, shadows and vectors (`VDSLST`, `SDMCTL`, `MEMLO`, SIO `DDEVIC`-`DAUX2`, `BASICF`) | `boot` `resident` | src/main.s equates |
| `$0400-$04FF` | 256 B | slot | the VOID LANCE's page 4 run (slot H, journal §BL): the OS's cassette buffer, which no path of the game uses; read at every boss entry after the lance run, the boss sector only; run `boss-lance-page` (2 sectors, 718-719); the trace's `page_4` watch lists its writers | `overlay` | manifest `boss.lance.page` |
| `$0400-$04FE` | 255 B | segment | `LANCE_PAGE` — the VOID LANCE's page 4 run (slot H, journal §BL): the HUD meter (its two glyphs, the four cells by the meter's quarters), the reticle's rows, the explosion on P1 (VS65-192) and the torpedo's shapes; read at every boss entry after the lance run, the boss sector only | `overlay` | build/boss.map |
| `$0500-$0BFF` | 1,792 B | slot | level-summary claim (owner decision 2026-10-03): no other link, cfg area or boot range may reach it | `session` | manifest `levelSummary.code`, tests/level-summary-build.test.mjs |
| `$0500-$0BFF` | 1,792 B | segment | `LEVEL_SUMMARY` — level-summary module (read at the first START GAME) | `session` | build/level-summary.map |
| `$0500-$06FF` | 512 B | segment | `BOOT_SPLASH` — boot splash blob (ADR-003 hold, cassette sound, fade, loader_dli) | `splash` | build/void-strike-65.map |
| `$0C00-$1FFF` | 5,120 B | slot | phase-exclusive low RAM: checked C1 menu data/code at $0C00-$1FFF in menus; the checked region run at $0C00-$117F (VS65-157) and checked L2 at $1900-$1FFF during fighter/capital play; boss charset, C/scratch/D and death image in their installed phases; no unrelated link or boot allocation | `overlay` | manifest `boss.claim`, tests/boss-claim.test.mjs |
| `$0C00-$117F` | 1,408 B | slot | per-level region run (VS65-157, VS65-174; owner decisions 2026-11-30, 2026-12-03): one per level, read whole (11 sectors; levels 1-4 from sector 752, 5-12 from 836) and checked at every START GAME behind the summary; arm byte at $0C04, entry JMP at $117D; entered only through `region_run_call` while L2 is valid and the run armed; free for content per level: 1: 1387 B, 2: 248 B, 3: 151 B, 4: 146 B, 5: 13 B, 6: 36 B, 7: 34 B, 8: 33 B, 9: 131 B, 10: 141 B, 11: 33 B, 12: 248 B | `level` | manifest `regionRuns`, tests/region-run.test.mjs |
| `$0C00-$116F` | 1,392 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l5.map |
| `$0C00-$115B` | 1,372 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l11.map |
| `$0C00-$115B` | 1,372 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l8.map |
| `$0C00-$115A` | 1,371 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l7.map |
| `$0C00-$1158` | 1,369 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l6.map |
| `$0C00-$1117` | 1,304 B | segment | `MENU_OVERLAY` — checked L1 menu data run; refilled on every menu entry | `menu` | build/void-strike-65.map |
| `$0C00-$10F9` | 1,274 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l9.map |
| `$0C00-$10EF` | 1,264 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l10.map |
| `$0C00-$10EA` | 1,259 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l4.map |
| `$0C00-$10E5` | 1,254 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l3.map |
| `$0C00-$1084` | 1,157 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l12.map |
| `$0C00-$1084` | 1,157 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l2.map |
| `$0C00-$0FFF` | 1,024 B | slot | boss region charset (CHBASE `$0C` under the band), read at every boss entry; codes 0-6 the divider's, copied by the install; each region's run: R1 93 codes / 6 sectors, R2 108 codes / 7 sectors, R3 122 codes / 8 sectors, R4 100 codes / 7 sectors (region 2's two nozzle codes, never drawn, at 126-127 outside its run: the engine writes them unseen) | `overlay` | manifest `boss.charset` |
| `$0C00-$0C11` | 18 B | segment | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows | `level` | build/region-run-l1.map |
| `$1000-$1A16` | 2,583 B | slot | boss breakup B: disk-only post-defeat C policy, ASM executor and region palettes; replaces dead fight C/D storage | `boss` `death` | manifest `boss.death`, cfg/boss-death.cfg |
| `$1000-$17FF` | 2,048 B | slot | boss slot C: the C controller, run `boss-slot-c` (15 sectors) | `overlay` | manifest `boss.slotC` |
| `$1000-$1524` | 1,317 B | segment | `BOSS_C_CODE` — boss slot C: the C controller (cover and exposure, stages, tier, defeat, fire countdown, the finale, chain, bonus, clock) | `overlay` | build/boss.map |
| `$1000-$14F0` | 1,265 B | transient | boss banner run (the largest region's), landed in slot C's area before slot C is read | `boss-entry` | manifest `boss.banner` |
| `$1000-$11EB` | 492 B | segment | `DEATH_HEAD` — boss breakup: post-load setup and private animation loop | `boss` `death` | build/boss-death.map |
| `$1000-$10CF` | 208 B | segment | `BOSS_BANNER` — boss banner screen (feat/boss-banners): the frontend screen cleared, the list, the title (VS65-123: the gauge lands with the picture), shown on a frame edge, then the run's other sectors read and checked; first in each region's banner run (its first 2 sectors with the head), landed in slot C's area before slot C is read | `boss-entry` | build/boss.map |
| `$10D0-$10FF` | 48 B | segment | `BOSS_BANNER_HEAD` — boss banner region head (feat/boss-banners): the region, the bar's step, the name's line, the run's other sectors and their fold, the title's records; written by the build into each region's banner run, in the screen's 2 sectors | `boss-entry` | build/boss.map |
| `$1100-$1210` | 273 B | segment | `BOSS_BANNER_LATE` — boss banner rest of the set-up (feat/boss-banners): the reads copied out, the bar's state, the VOID LANCE's line under INCOMING and its '+' glyph (M6 journal §BI 1), the bar's empty gauge (VS65-123), the picture unpacked and mirrored into its lines under the shown screen | `boss-entry` | build/boss.map |
| `$1118-$117F` | 104 B | segment | `ATTRACT_MENU` — SPACE poll, checked run load and menu repaint | `menu,` `attract` | build/attract-menu.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l1.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l10.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l11.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l12.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l2.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l3.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l4.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l5.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l6.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l7.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l8.map |
| `$117D-$117F` | 3 B | segment | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) | `level` | build/region-run-l9.map |
| `$1180-$18FF` | 1,920 B | slot | checked content module; retained through pause/death, executable only in valid gameplay | `level` | manifest `contentModule` |
| `$1180-$1751` | 1,490 B | segment | `MENU_CODE` — checked C1 menu/frontend executable run; reread after attract and gameplay | `menu` | build/void-strike-65.map |
| `$1180` | 1 B | segment | `CONTENT_HEADER` — checked content entry header | `level` | build/encounter-director.map |
| `$1181-$18B8` | 1,848 B | segment | `CONTENT_CODE` — phase-exclusive content C policy | `level` | build/encounter-director.map |
| `$11EC-$1967` | 1,916 B | segment | `DEATH_CODE` — boss breakup: C decisions, character copies and PMG/DLI publication | `boss` `death` | build/boss-death.map |
| `$1500-$17FF` | 768 B | transient | boss banner picture's stored half, unpacked (12 B a line), mirrored into the screen | `boss-entry` | manifest `boss.banner` |
| `$1525-$1575` | 81 B | segment | `BOSS_DEATH_PREP` — post-defeat takeover in the former chain/hold tail; no fight work, no new resident bytes | `overlay` | build/boss.map |
| `$1577-$1580` | 10 B | segment | `BOSS_C_RODATA` — boss slot C: C read-only data | `overlay` | build/boss.map |
| `$1581-$174D` | 461 B | segment | `BOSS_C_ASM` — boss slot C: the overlay's once-per-entry ASM (boss_prepare) | `overlay` | build/boss.map |
| `$174E-$17FC` | 175 B | segment | `BOSS_C_BSS` — boss slot C: the controller's state (after its code, never read from disk) | `overlay` | build/boss.map |
| `$1800-$18FF` | 256 B | slot | boss scratch page: the column map, the ring, slot A's state; set by the install | `overlay` | manifest `boss.scratch` |
| `$1800-$1897` | 152 B | segment | `BOSS_SCRATCH` — boss scratch page: the column map, the cell-flash ring, the draw queue, a rebuild's candidates | `overlay` | build/boss.map |
| `$1898-$18F4` | 93 B | segment | `BOSS_BSS` — boss scratch page: slot A's band, collision, feedback, queue and nozzle state | `overlay` | build/boss.map |
| `$18B9-$18F1` | 57 B | segment | `CONTENT_DATA` — checked content state, reset on level load | `level` | build/encounter-director.map |
| `$18FB-$18FF` | 5 B | segment | `BOSS_HUD_BACKUP` — the HUD's five booster cells across the boss entry (S5-1; five since journal §BL 2), the scratch page's last five bytes | `overlay` | build/boss.map |
| `$1900-$1FFF` | 1,792 B | slot | boss slot D: the lasers and the boss's shots in the band, run `boss-slot-d` (14 sectors) | `overlay` | manifest `boss.slotD` |
| `$1900-$1F99` | 1,690 B | segment | `BOSS_D_CODE` — boss slot D: the lasers (B2: M1 / M2, the column, the warning, the beam, the hit test; the twin cannons' turn, feat/boss-r1-twin-lasers; the gravity renderer's phase-0 publication and cold setup, S5-4), the boss's shots in the band (QA1) and the band's shown rows, measured once at the install | `overlay` | build/boss.map |
| `$1900-$1EFF` | 1,536 B | segment | `L2` — checked fighter/capital phase module; overwritten by boss D/death | `level` | build/l2.map |
| `$1968-$1A16` | 175 B | segment | `DEATH_DATA` — boss breakup: all four regions' source-row palettes and glyph codes | `boss` `death` | build/boss-death.map |
| `$1E00-$1FFF` | 512 B | slot | boss breakup: second wing buffer, published after the fence; reuses dead boss claim | `boss` `death` | cfg/boss-death.cfg |
| `$1E00-$1FFF` | 512 B | segment | `DEATH_BUFFER` — boss breakup: offscreen wing buffer over dead slot D | `boss` `death` | build/boss-death.map |
| `$1E0A-$1EB0` | 167 B | segment | `M3_L2` — fighter-only volley snapshot + appearance HP admission, checked L2 tail; disarmed before boss/death | `level` | build/encounter-director.map |
| `$1F9A-$1FFF` | 102 B | segment | `BOSS_D_BSS` — boss slot D: the lasers' state and the boss shots' band cells (after its code, never read from disk) | `overlay` | build/boss.map |
| `$2000-$5052` | 12,371 B | transient | initial boot block image, 97 sectors (code, data and packed sources) | `boot` | manifest `transportCapacity` |
| `$2000-$316F` | 4,464 B | segment | `CODE` — main: resident code | `resident` | build/void-strike-65.map |
| `$21C1-$27B3` | 1,523 B | segment | `BOOT_STAGE2` — stage-2 loader; the resident suffix is unpacked over it | `boot` | build/void-strike-65.map |
| `$3170-$3E0F` | 3,232 B | segment | `RODATA` — main: resident read-only data (its tail is boot-only, see reuse) | `resident` | build/void-strike-65.map |
| `$3643-$3DB9` | 1,911 B | transient | packed loader bitmap (in `RODATA`) | `boot` | build/void-strike-65.lbl |
| `$3643-$3978` | 822 B | segment | `LIGHT_KERNEL` — Light composite in MAIN; carries the capital vector table | `resident` | build/light-kernel.map |
| `$3652-$3675` | 36 B | slot | capital vector table, 12 entries (inside `LIGHT_KERNEL`) | `resident` | manifest `overlays.capitalVectors` |
| `$3979-$39D9` | 97 B | segment | `DISK_GUARD` — the disk guard (audit-hardening): the run fold and check, every directory run's expected value, the disk's identity block; behind the Light kernel in its record | `resident` | build/light-kernel.map |
| `$39DA-$39FD` | 36 B | segment | `CAPITAL_VECTOR_IMAGE` — the capital vector table's boot image, which the reader's capital restore copies back (moved from the reader by audit-hardening) | `resident` | build/light-kernel.map |
| `$39FE-$3A07` | 10 B | segment | `PAUSE_FRONTEND` — five pause and pause-quit marker positions, read while boss owns menu RAM | `resident` | build/light-kernel.map |
| `$3A08-$3A90` | 137 B | segment | `LIGHT_KERNEL_TAIL` — the Light composite's last segment (VS65-33): the Light kill path, light_top and the column rule | `resident` | build/light-kernel.map |
| `$3A91-$3AE2` | 82 B | segment | `PAIRSHOT_MAP` — the pre-fence PairShot map (VS65-254): a slot's screen code and cell, the Light kernel link's last segment | `resident` | build/light-kernel.map |
| `$3B00-$3FFF` | 1,280 B | state | PMG DMA: missiles `MISSILES` and players `PLAYER0`-`PLAYER3` (single-line, `PMG_BASE` + `$300`) | `resident` | src/main.s `PMG_BASE` |
| `$3B16-$3C05` | 240 B | transient | boss banner picture: mode F lines 26 B apart, lines 0-8 in the missiles' page (VS65-246: around P0's page) | `boss-entry` | manifest `boss.banner` |
| `$3C00-$3CFF` | 256 B | state | P0's page through the banner: the ship (`draw_player`), shown with single-line player DMA (VS65-246) | `boss-entry` | manifest `boss.banner` |
| `$3C00-$3CC9` | 202 B | transient | expanded loader display list (202 B) | `loader` | src/main.s `LOADER_DISPLAY_LIST_ADDRESS` |
| `$3D00-$3FF7` | 760 B | transient | boss banner picture: mode F lines 26 B apart, lines 9-37 in P1-P3's pages (VS65-246: around P0's page) | `boss-entry` | manifest `boss.banner` |
| `$4000-$43FF` | 1,024 B | state | screen: HUD prefix, divider, frontend screen RAM | `resident` | src/main.s `SCREEN` |
| `$4000-$43A1` | 930 B | transient | packed STARFIELD stream A | `boot` | manifest `starfieldRuntime.streams` |
| `$4000-$418B` | 396 B | transient | boss banner picture: mode F lines 26 B apart, lines 38-52 over the text screen's rows 0-9 (VS65-246: around P0's page) | `boss-entry` | manifest `boss.banner` |
| `$4010-$4FFF` | 4,080 B | transient | loader bitmap lines 0-101 | `loader` | manifest `loaderScreen` |
| `$41B8-$426F` | 184 B | transient | boss banner text and bar rows: WARNING and the name (ANTIC 7), INCOMING (ANTIC 6), the bar's two mode F rows, the VOID LANCE's line (ANTIC 2, M6 journal §BI 1), the gauge's sides row (VS65-123) | `boss-entry` | manifest `boss.banner` |
| `$4286-$43A9` | 292 B | transient | boss banner picture: mode F lines 26 B apart, lines 53-63 behind the text and bar rows (VS65-246: around P0's page) | `boss-entry` | manifest `boss.banner` |
| `$43A2-$4435` | 148 B | transient | packed STARFIELD stream B | `boot` | manifest `starfieldRuntime.streams` |
| `$4400-$47FF` | 1,024 B | state | gameplay charset (the Citadel prototype uses ring glyph 9 for the gravity column) | `resident` | src/main.s `CHARSET` and src/hybrid/boss.s |
| `$4436-$4522` | 237 B | transient | A2 kernel image in the initial block | `boot` | manifest `a2Kernel` |
| `$4523-$4E4E` | 2,348 B | transient | packed ENTITY_CODE source | `boot` | manifest `entityEffects` |
| `$4800-$4BFF` | 1,024 B | state | frontend charset | `resident` | src/main.s `FRONTEND_CHARSET` |
| `$4801-$4CC0` | 1,216 B | transient | packed pickup/collision + window streams held in the frontend charset | `boot` | src/main.s `WEAPON_PICKUP_COLD_STAGING`, manifest `residentCapacity.pickupRecordPackedBytes` |
| `$4C00-$4E3F` | 576 B | slot | boss breakup: row list, palettes and state over dead pickup/laser slot E; player's P0 and bottom HUD preserved | `boss` `death` | src/hybrid/boss-death.s |
| `$4C00-$4E3F` | 576 B | slot | boss slot E: read at the boss entry over the expanded hull maps (the capital's, rebuilt at every gameplay start), the boss sector only; run `boss-slot-e` (4 sectors) | `overlay` | manifest `boss.slotE`, cfg/boss.cfg |
| `$4C00-$4DFF` | 512 B | segment | `BOSS_E_CODE` — boss slot E (M5b-S4b.5): the capsule from a destroyed module (none on the defeat), the laser warning's flicker colour, the module hit flash's frame step, guards and bit-7 toggle (fix/boss-polish), the lasers' admission and the twin cannons' index and gate (feat/boss-r1-twin-lasers, a build with twins), the gravity column's HPOSM0 publish and its position byte (S5-4, a build with the well); read at the boss entry over the expanded hull maps, the boss sector only | `overlay` | build/boss.map |
| `$4C00-$4D1F` | 288 B | state | expanded Allied hull map: built at every gameplay start, read by the capital's draw_hull_row; the boss's slot E holds this RAM in the boss sector | `resident` | src/main.s `CAPITAL_HULL_RUNTIME_ALLIED` |
| `$4D20-$4E3F` | 288 B | state | expanded Hostile hull map: built at every gameplay start, read by the capital's draw_hull_row; the boss's slot E holds this RAM in the boss sector | `resident` | src/main.s `CAPITAL_HULL_RUNTIME_ENEMY` |
| `$4D20-$4D36` | 23 B | segment | `DEATH_STATE` — boss breakup: C policy state over dead slot E | `boss` `death` | build/boss-death.map |
| `$4E00-$4E3F` | 64 B | segment | `BOSS_E_BSS` — boss slot E: its state - the boss shots' band cells, the hit flash's timer, module and request (fix/boss-polish), the twin flag (feat/boss-r1-twin-lasers); the controller's crack/break thresholds and hidden list (2026-11-19 boss tiers) - after its code, never read from disk | `overlay` | build/boss.map |
| `$4E40-$4E6F` | 48 B | state | broadside slot state | `resident` | src/main.s `BROAD_STATE_BASE` |
| `$4E4F-$504E` | 512 B | transient | boot splash blob in the initial block, copied to `$0500` | `boot` | manifest `transportCapacity.bootSplash` |
| `$4E70-$4ED0` | 97 B | state | difficulty, hull scroll, final-raster bolt tops, flash backing, capital SIZEM shadow ($4E78), sector, player lifecycle, capital explosion, engine and Raider state | `resident` | src/main.s `DIFFICULTY_SETTING` |
| `$4ED1-$4ED6` | 6 B | state | star RNG, near-star phase, PAL frame ids | `resident` | src/main.s `STAR_RNG_STATE` |
| `$4ED7-$4ED8` | 2 B | state | muzzle row-domain state | `resident` | src/main.s `MUZZLE_ROW_DOMAIN` |
| `$4ED9-$4EE9` | 17 B | state | music and tracked-muzzle state | `resident` | src/main.s `MUSIC_ACTIVE` |
| `$4EEA-$4EFD` | 20 B | state | TOP SCORES table (packed BCD) | `resident` | src/main.s `TOP_SCORE_TABLE` |
| `$4EFE-$4FF7` | 250 B | segment | `GLUE` — late-published integration glue | `resident` | build/integration-glue.map |
| `$4FF8-$4FF9` | 2 B | state | 16-bit active-gameplay frame counter | `resident` | src/main.s `ACTIVE_GAMEPLAY_FRAME_LO` |
| `$5000-$5E0F` | 3,600 B | transient | loader bitmap lines 102-191 (second LMS) | `loader` | manifest `loaderScreen` |
| `$5000-$53FF` | 1,024 B | state | gameplay HUD charset | `resident` | src/main.s `HUD_CHARSET` |
| `$504F-$5052` | 4 B | transient | boot payload trailer `DFB1` | `boot` | manifest `bootPayloadTrailer` |
| `$5200-$53FF` | 512 B | slot | boss breakup: checked disk bootstrap over dead region slot F; reads the engine while the A-only DLI retains boss, player and HUD | `boss` `death` | cfg/boss-death-boot.cfg |
| `$5200-$53FF` | 512 B | slot | boss slot F (S5-1, owner decision Q9): the HUD charset's unused upper half (codes 64-127, never shown); the region's block, read at every boss entry as the region's fourth run; no restore | `overlay` | manifest `boss.slotF`, tests/slot-f.test.mjs |
| `$5200-$53FF` | 512 B | slot | checked repair dock and recipe installer over upper HUD RAM, reclaimed by boss F and death | `overlay` | manifest `repairDock` |
| `$5200-$53D4` | 469 B | segment | `REPAIR_DOCK` — checked allied hull recess, traversal, repair and island recipe install | `level` | build/repair-dock.map |
| `$5200-$526D` | 110 B | slot | boss region look tail (open looks, nozzle phases, hull stops; owner decision E4 (b)): the region block, first in slot F (S5-1; slot D's head until then) | `overlay` | manifest `boss.slotF.lookTail` |
| `$5233-$526C` | 58 B | segment | `BOSS_R_DATA` — region 2's cannons' lens cells, the rails' scratch and the frame hook (S5-5, "B - the window"; the owner's look at 110c274): the locked bays' laser countdown, the warning's heat on each lens, the missile plane's armour row - no beam behind a locked bay's armour; in region 2's block between its look tail and BOSS_F_HOOK; read with that block at region 2's boss entry only | `overlay` | build/boss.map |
| `$526E-$53FC` | 399 B | segment | `BOSS_R_CODE` — region 2's sliding rails and hangar (S5-5): a front gun's kill slides its rail one pitch inward and opens its bay (the stop lines up to the muzzle row), the cover, the warning pulse, the doors' escort cue, the doors' and the bays' unlock cue, the core's armoured flank; the rails' tables and state after the code; its code in region 2's block (slot F, after the look tail's 110 B, at the field's and the well's address - one region's block is in memory at a time); read with that block at region 2's boss entry only | `overlay` | build/boss.map |
| `$526E-$53A1` | 308 B | segment | `BOSS_G_CODE` — the Void Citadel's gravity well (S5-4): the pull, lens pulse, and the prototype ANTIC 4 gravity column, stored in slot F behind the 110 B look-tail reservation | `overlay` | build/boss.map |
| `$526E-$5361` | 244 B | segment | `BOSS_F_CODE` — region 3's force field (S5-3): its code, tables and state in region 3's block (slot F, after the look tail's 110 B); read with that block at region 3's boss entry only | `overlay` | build/boss.map |
| `$5318-$5C43` | 2,348 B | transient | ENTITY_CODE packed source after its backward staging copy | `boot` | manifest `entityEffects` |
| `$5400-$54E3` | 228 B | segment | `PROJECTILES` — PairShot pool, burst controllers, fighter explosions, Raider records, menu music voice state, M3-H damaged-body reservation | `resident` | build/void-strike-65.map |
| `$549E-$54BD` | 32 B | reserved | M3-H 32-B damaged-body buffer; admission invalidates its lazy copy | `resident` | src/main.s `M3H_DAMAGED_BODY_BUFFER` |
| `$54BE-$54C5` | 8 B | state | M3-H render metadata: body indices, stages, retry, profile/copy flags and scratch; initialized at admission | `resident` | src/main.s `M3H_BODY_INDEX` |
| `$54E4-$5A6D` | 1,418 B | segment | `STARFIELD` — relocated STARFIELD segment (see contents) | `resident` | build/void-strike-65.map |
| `$58F4-$593E` | 75 B | segment | region core (VS65-166): each region Light slot's kill score, the hooks' undo list and its replay, `region_hooks_restore`; head of C1's STARFIELD hole | `resident` | manifest `regionHooks.core`, tests/region-hooks.test.mjs |
| `$5A6E-$5A77` | 10 B | reserved | free tail of `STARFIELD_RAM` | `resident` | cfg/atari-boot.cfg |
| `$5A78-$5B43` | 204 B | segment | `WEAPON_ROLES` — checked fighter extension, retained through the boss for fire and HUD calls | `level` | build/weapon-roles.map |
| `$5B44-$5B4D` | 10 B | segment | `WEAPON_ROLES_DATA` — cc65 booster tags and matchup policy | `level` | build/weapon-roles.map |
| `$5B4E-$5B4F` | 2 B | reserved | free tail of `WEAPON_ROLES_RAM` | `level` | cfg/weapon-roles.cfg |
| `$5B50-$5BEB` | 156 B | segment | `ASTEROID_BONUS` — checked score capsule scheduler, publication veneers and state | `level` | build/asteroid-bonus.map |
| `$5C00-$5D4C` | 333 B | segment | `CAMPAIGN_ABI` — checked campaign transition and publication veneers, Top Scores placement and initials editor | `session` | build/campaign.map |
| `$5D4D-$5DD4` | 136 B | segment | `CAMPAIGN_CODE` — cc65 campaign classification, carry and install | `session` | build/campaign.map |
| `$5DD5-$5DE0` | 12 B | segment | `CAMPAIGN_STATE` — campaign ID, pending ID/result, entering BCD score, lives, death count, timed boost, initials cursor and cell | `session` | build/campaign.map |
| `$5DE1` | 1 B | reserved | free tail of `CAMPAIGN_RAM` | `session` | cfg/campaign.cfg |
| `$5DE2-$5DFF` | 30 B | segment | `CAMPAIGN_NAMES` — Top Scores initials: three ten-byte letter columns parallel to the score records, cleared by the session's one checked load | `session` | build/campaign.map |
| `$5E00-$5E09` | 10 B | state | TOP SCORES leading digits | `resident` | src/main.s `TOP_SCORE_TABLE_TOP` |
| `$5E0B-$5E0F` | 5 B | state | BOOST HUD-cell backing | `resident` | src/main.s `HUD_BOOSTER_BACKING` |
| `$5E10-$780E` | 6,655 B | segment | `BROADSIDE` — relocated BROADSIDE segment (see contents); holds overlay slot A | `resident` | build/void-strike-65.map |
| `$6DE8-$75E7` | 2,048 B | slot | overlay slot A (`update_broadside` onward; run `capital-slot-a`) | `overlay` | manifest `overlays.slotA` |
| `$6DE8-$6E0E` | 39 B | segment | `BOSS_HEAD` — boss overlay: head JMP and the capital vector table's boss image | `overlay` | build/boss.map |
| `$6E0F-$75BB` | 1,965 B | segment | `BOSS_CODE` — boss overlay: band, boss DLI, motion, the column map, shot-versus-module, hit feedback, fire, the draw queue, nozzles, drawing, hand-off | `overlay` | build/boss.map |
| `$75BC-$75DF` | 36 B | segment | `BOSS_HEAD_CHECK` — boss overlay: the head's run check and module-count bound (audit-hardening), last in slot A | `overlay` | build/boss.map |
| `$780F` | 1 B | reserved | free tail of `BROADSIDE_RAM` | `resident` | cfg/atari-boot.cfg |
| `$7810-$7BCF` | 960 B | transient | pause-screen backup (`PAUSE_SCREEN_BACKUP`) | `pause` | manifest `pause` |
| `$7810-$7BB1` | 930 B | transient | STARFIELD stream A staging | `boot` | manifest `starfieldRuntime.streams` |
| `$7810-$7B8F` | 896 B | slot | seven-sector checked demo overlay in idle pause backing | `attract` | manifest `attract` |
| `$7810-$7B8F` | 896 B | transient | summary art run (largest region run) read for the summary screen | `summary` | manifest `levelSummary.art` |
| `$7810-$7B03` | 756 B | transient | packed C extension record landing (`HYBRID_C_EXT_STAGING`) | `boot` | manifest `directorCodeRuntimes` |
| `$7810-$7A82` | 627 B | segment | `ATTRACT` — checked attract playback, state and hook restoration over idle pause backing | `attract` | build/attract.map |
| `$7810-$798D` | 382 B | segment | `BOSS_INSTALL` — boss install run at $7810, run once in place per boss entry; builds the band's list down to its last row with a cell (feat/boss-r1-twin-lasers) | `boss-entry` | build/boss.map |
| `$7810-$788F` | 128 B | transient | save-record sector buffer | `summary` | manifest `levelSummary.saveRecord` |
| `$7990-$7A81` | 242 B | transient | boss banner display list (40 blank lines, 64 LMS lines, the text, the VOID LANCE's line, the bar) | `boss-entry` | manifest `boss.banner` |
| `$7A48-$7A89` | 66 B | segment | `BOSS_ENTRY_COLD` — the boss entry's cold tail (feat/interceptor-armour): the theme's start, then (feat/boss-banners) the banner screen's registers and the region's banner run's 2 screen sectors read and checked against the theme run's spec; copied into every region's theme run at $7A48, run once per entry | `boss-entry` | build/boss.map |
| `$7A90-$7B8C` | 253 B | segment | `BOSS_BANNER_KEEP` — boss banner reads (feat/boss-banners): the boss code and the head's eight runs one sector a call, the bar's step, the hand-over; copied from the banner run behind the banner's display list | `boss-entry` | build/boss.map |
| `$7AF8-$7B8F` | 152 B | transient | region run loader (VS65-157; VS65-174: picks one of its region's three level runs by the level image's id): the summary art run's tail, 134 of 152 B, run once per START GAME between L2 and L2_INIT | `summary` | manifest `regionRuns.loader` |
| `$7AF8-$7B7D` | 134 B | segment | `SUMMARY_REGION` — region run loader in the summary art run's tail (VS65-157), run once per START GAME; picks its region's level run by the level image's id (VS65-174); replays the region hooks' undo list and asks a run with hooks to INSTALL (VS65-166) | `summary` | build/summary-region-1.map |
| `$7AF8-$7B7D` | 134 B | segment | `SUMMARY_REGION` — region run loader in the summary art run's tail (VS65-157), run once per START GAME; picks its region's level run by the level image's id (VS65-174); replays the region hooks' undo list and asks a run with hooks to INSTALL (VS65-166) | `summary` | build/summary-region-2.map |
| `$7AF8-$7B7D` | 134 B | segment | `SUMMARY_REGION` — region run loader in the summary art run's tail (VS65-157), run once per START GAME; picks its region's level run by the level image's id (VS65-174); replays the region hooks' undo list and asks a run with hooks to INSTALL (VS65-166) | `summary` | build/summary-region-3.map |
| `$7AF8-$7B7D` | 134 B | segment | `SUMMARY_REGION` — region run loader in the summary art run's tail (VS65-157), run once per START GAME; picks its region's level run by the level image's id (VS65-174); replays the region hooks' undo list and asks a run with hooks to INSTALL (VS65-166) | `summary` | build/summary-region-4.map |
| `$7B8D-$7B9C` | 16 B | segment | `BOSS_BANNER_KEEP_BSS` — boss banner state (feat/boss-banners): the run spec, the bar's position and step, the region; behind the reads, never read from disk | `boss-entry` | build/boss.map |
| `$7BD0-$7C71` | 162 B | segment | `HYBRID_ASM_ARENA` — arena: assigned ca65 helpers | `resident` | build/encounter-director.map |
| `$7C72-$7EF5` | 644 B | segment | `HYBRID_C_ARENA` — arena: cc65 code (Heavy, recycle, drain) | `resident` | build/encounter-director.map |
| `$7EF6-$7F0D` | 24 B | segment | `HYBRID_C_ARENA_RODATA` — arena: cc65 read-only data | `resident` | build/encounter-director.map |
| `$7F0E-$7F0F` | 2 B | reserved | free tail of `HYBRID_C_ARENA_RAM` | `resident` | cfg/encounter-director.cfg |
| `$7F10` | 1 B | state | the gameplay display lists' shared header ($E0: 7 blank lines after a list's JMP, the first DLI on line 15) | `resident` | src/main.s `PLAYFIELD_DLIST_HEADER` |
| `$7F11-$7F6A` | 90 B | state | gameplay display list A (the divider, 27 ring rows, the HUD's line, the JMP to the header) | `resident` | src/main.s `PLAYFIELD_DLIST_A` |
| `$7F2B-$8017` | 237 B | transient | A2 kernel staging (`BOOT_A2_STAGING`) | `boot` | manifest `a2Kernel` |
| `$7F6B-$7FC4` | 90 B | state | gameplay display list B | `resident` | src/main.s `PLAYFIELD_DLIST_B` |
| `$7FC5-$7FFF` | 59 B | segment | `HYBRID_LIGHT_SLOTS` — Light per-slot SoA state | `resident` | build/encounter-director.map |
| `$8000-$80FF` | 256 B | segment | `ENTITY_STATE` — entity/effect slots and Encounter Director state | `resident` | build/void-strike-65.map |
| `$8018-$8081` | 106 B | transient | ABI record landing (`DIRECTOR_ABI_STAGING`) | `boot` | manifest `coldRecordRelocation.abiRecord` |
| `$8100-$97E4` | 5,861 B | transient | packed resident-suffix staging (`PACKED_RESIDENT_STAGING`) | `boot` | manifest `residentRuntime`, `coldRecordRelocation.mergedRecord` |
| `$8100-$96FF` | 5,632 B | transient | DFMC record sector staging (largest record) | `boot` | manifest `transportCapacity.manifest` |
| `$8100-$81F9` | 250 B | transient | GLUE hold until `layout_d_publish_glue` | `boot` | manifest `integrationGlue.holdingAddress` |
| `$8100-$810F` | 16 B | segment | `HYBRID_LIGHT_STATE` — Light record and render cache | `resident` | build/encounter-director.map |
| `$8110-$8118` | 9 B | segment | `HYBRID_C_STATE` — derived Raider profile cache | `resident` | build/encounter-director.map |
| `$8119-$811A` | 2 B | segment | `HYBRID_ENCOUNTER_STATE` — Encounter state | `resident` | build/encounter-director.map |
| `$811B-$8125` | 11 B | segment | `HYBRID_HEAVY_STATE` — Heavy state | `resident` | build/encounter-director.map |
| `$8126` | 1 B | segment | `HYBRID_LIGHT_SCREEN` — Light published-slot bound | `resident` | build/encounter-director.map |
| `$8127` | 1 B | segment | `HYBRID_LIGHT_ROTATE` — ring-rotate marker | `resident` | build/encounter-director.map |
| `$8128` | 1 B | segment | `HYBRID_HEAVY_BREAKUP` — Heavy break-up deferred bit | `resident` | build/encounter-director.map |
| `$8129-$812D` | 5 B | segment | `DIRECTOR_SECTOR_STATE` — Director sector row clock and call holds | `resident` | build/encounter-director.map |
| `$812E-$813A` | 13 B | segment | `HYBRID_LIGHT_LOOK` — Light appearance keys | `resident` | build/encounter-director.map |
| `$813B-$813F` | 5 B | segment | `HYBRID_HEAVY_PACKAGE` — M3-H formation motion, rate, kind, hold row and damage request | `resident` | build/encounter-director.map |
| `$8140-$8577` | 1,080 B | state | physical gameplay ring, 40 B per row | `resident` | src/main.s `GAMEPLAY_RING_SCREEN` |
| `$81FA-$828D` | 148 B | transient | STARFIELD stream B staging | `boot` | manifest `starfieldRuntime.streams` |
| `$8578-$85B6` | 63 B | state | ring row tables and A2 publication state | `resident` | src/main.s `PLAYFIELD_ROW_LO` |
| `$85B7` | 1 B | state | fresh allied boundary cell (row 0 of the retired left boundary cache) | `resident` | src/main.s `CORRIDOR_BOUNDARY_LEFT` |
| `$85B8-$85B9` | 2 B | state | allied/enemy tracked-muzzle backing | `resident` | src/main.s `MUZZLE_BACKING` |
| `$85BA-$85E1` | 40 B | state | prepared COMBAT hull row (centre byte `CORRIDOR_BOUNDARY_RIGHT` aliases the fresh enemy boundary cell) | `resident` | src/main.s `PREPARED_HULL_ROW` |
| `$85E2-$85E5` | 4 B | state | prepared-row key | `resident` | src/main.s `PREPARED_HULL_LO` |
| `$85E6-$85ED` | 8 B | segment | `HYBRID_HEAVY_MEMBERS` — M3-H pending hold metadata and per-member hold, last HP and dodge state | `resident` | build/encounter-director.map |
| `$85EF-$85F1` | 3 B | state | corridor phase, hull draw row | `resident` | src/main.s `CORRIDOR_PHASE_HI` |
| `$85F2-$8601` | 16 B | state | near-star tables | `resident` | src/main.s `STAR_NEAR_ROW` |
| `$8602-$86F5` | 244 B | segment | `HYBRID_C_SECTOR` — cc65 sector functions (the resident window) | `resident` | build/encounter-director.map |
| `$86F6-$86F9` | 4 B | reserved | free tail of `HYBRID_C_SECTOR_RAM` | `resident` | cfg/encounter-director.cfg |
| `$86FA-$8700` | 7 B | segment | `DIRECTOR_C_BSS` — cc65 Director mailbox and scratch | `resident` | build/encounter-director.map |
| `$8701-$876A` | 106 B | segment | `DIRECTOR_ABI` — C/ASM ABI veneer and startup publishers | `resident` | build/encounter-director.map |
| `$876B-$8775` | 11 B | reserved | free tail of `DIRECTOR_ABI_RAM` | `resident` | cfg/encounter-director.cfg |
| `$8776-$8B65` | 1,008 B | segment | `PICKUP_CODE` — pickup/collision stream: PMG pickup, publication scaffold, backing resolver, admission helpers | `resident` | build/void-strike-65.map |
| `$8880-$8887` | 8 B | segment | region core (VS65-166): the wave-arm hook (the stock M3 arm, then the run's FN_WAVE_ARM); head of C1's 12-B PICKUP_CODE hole | `resident` | manifest `regionHooks.waveArm` |
| `$888D-$88D4` | 72 B | segment | region core (VS65-166): the look, tick and score hooks and `region_disarm`; C1's 73-B PICKUP_CODE hole | `resident` | manifest `regionHooks.hooks`, tests/region-hooks.test.mjs |
| `$8B66` | 1 B | reserved | free tail of `PICKUP_CODE_RAM` | `resident` | cfg/atari-boot.cfg |
| `$8B67-$8B87` | 33 B | segment | `COLLISION` — capital-bolt / Player Fighter collision module | `resident` | build/capital-player-collision.map |
| `$8B88-$8C63` | 220 B | segment | `DIRECTOR_C_LOW` — low cc65 Director code | `resident` | build/encounter-director.map |
| `$8C64-$8C74` | 17 B | segment | `REGION_VENEER` — the one guarded entry into the per-region behaviour run at $0C00 (VS65-157): L2 valid and the run's arm byte, else C=1 | `resident` | build/encounter-director.map |
| `$8C75-$8C7C` | 8 B | reserved | free tail of `DIRECTOR_C_LOW_RAM` | `resident` | cfg/encounter-director.cfg |
| `$8C7D-$8CAC` | 48 B | segment | `ENEMY_ARCHETYPE_DATA` — C EnemyArchetype table | `resident` | build/encounter-director.map |
| `$8C80-$913F` | 1,216 B | transient | pickup/collision + window record landing (`WEAPON_PICKUP_PACKED_STAGING`) | `boot` | manifest DFMC records |
| `$8CAD-$8F6A` | 702 B | segment | `HYBRID_C_EXT` — cc65 extension: sector, lifecycle, Light | `resident` | build/encounter-director.map |
| `$8F6B-$8FAD` | 67 B | segment | `LIGHT_CODE` — Light late-publication kernel (tail of the C extension composite) | `resident` | build/void-strike-65.map |
| `$8FAE-$8FED` | 64 B | segment | `HEAVY_CODE` — Heavy late-publication helper (tail of the C extension composite) | `resident` | build/void-strike-65.map |
| `$8FEE-$8FFF` | 18 B | reserved | free tail of `HYBRID_C_EXT_RAM` | `resident` | cfg/encounter-director.cfg |
| `$9000-$90EC` | 237 B | segment | `A2_KERNEL` — A2 display/ring kernel | `resident` | build/void-strike-65.map |
| `$9000` | 1 B | segment | `ENTITY_RUN_PAD` — 1-B bss link pad that aligns ENTITY_CODE; nothing writes it | `resident` | build/void-strike-65.map |
| `$90ED-$90FF` | 19 B | reserved | free tail of `A2KERNEL_RAM` | `resident` | cfg/atari-boot.cfg |
| `$9100-$9D5B` | 3,164 B | segment | `ENTITY_CODE` — relocated ENTITY_CODE segment (see contents) | `resident` | build/void-strike-65.map |
| `$9B40-$9D31` | 498 B | transient | merged low-C/GLUE record landing | `boot` | manifest `coldRecordRelocation.mergedRecord` |
| `$9D5C-$9D5D` | 2 B | reserved | free tail of `ENTITY_CODE_RAM` | `resident` | cfg/atari-boot.cfg |
| `$9D5E-$9D72` | 21 B | segment | `DIRECTOR_C_PRE` — cc65 Director RNG | `resident` | build/encounter-director.map |
| `$9D73-$9D74` | 2 B | reserved | free tail of `DIRECTOR_C_PRE_RAM` | `resident` | cfg/encounter-director.cfg |
| `$9D75-$9D88` | 20 B | segment | `DIRECTOR_C_RODATA` — cc65 Director constants | `resident` | build/encounter-director.map |
| `$9D89-$9EB8` | 304 B | segment | `DIRECTOR_C_CODE` — high cc65 Director code | `resident` | build/encounter-director.map |
| `$9EB9-$9EFF` | 71 B | unclaimed | **unclaimed — not measured** | — | — |
| `$9F00-$9F4F` | 80 B | segment | `PICKUP_MASKS` — five sixteen-row P3 pickup masks | `resident` | build/encounter-director.map |
| `$9F50-$9FDC` | 141 B | reserved | free tail of `DIRECTOR_RAM` | `resident` | cfg/encounter-director.cfg |
| `$9FDD` | 1 B | segment | `HYBRID_LIGHT_ESCORT` — deferred Light escort (VS65-38, owner decision b): the escort offset + 1 a Heavy admission defers by one frame, bit 7 its admission frame; C-owned, no file image | `resident` | build/encounter-director.map |
| `$9FDE-$9FF9` | 28 B | segment | `HYBRID_LIGHT_ROWS` — Light published rows (light smoothing R1, VS65-27): the four slots' column flags (VS65-33), then two backing cells and the first code drawn for each of the eight rows - a straddling slot's lower row is slot+4; ASM-owned, no file image | `resident` | build/encounter-director.map |
| `$9FFA-$9FFF` | 6 B | guard | `DIRECTOR_GUARD`: reserved, no segment | `resident` | cfg/encounter-director.cfg |
| `$A000-$BFFF` | 8,192 B | machine | RAM under the BASIC ROM: `disable_basic_rom` forces `PORTB` bit 1 and `BASICF` at every stage-2 entry (a description, not a claim) | `boot` `resident` | src/main.s, cfg/encounter-director.cfg |
| `$A000-$A5F7` | 1,528 B | segment | `SECTOR_READER` — between-levels sector reader, overlay runs, stat hooks | `resident` | build/sector-reader.map |
| `$A5F8-$A5FF` | 8 B | reserved | free tail of `SECTOR_READER_RAM` | `resident` | cfg/sector-reader.cfg |
| `$A600-$ADFF` | 2,048 B | slot | `LEVEL_BUFFER`, 16 sectors: the level image | `level` | manifest `sectorReader.levelBuffer` |
| `$A600-$A607` | 8 B | slot | level image header (byte 7: LevelDef's first sector) | `level` | manifest `capitalHulls.levelBlock` |
| `$A608-$A807` | 512 B | segment | `GAMEPLAY_MUSIC` — gameplay music player (in the level image) | `level` | build/gameplay-music.map |
| `$A808-$A816` | 15 B | reserved | free tail of `GAMEPLAY_MUSIC_RAM` | `level` | cfg/gameplay-music.cfg |
| `$A817-$A86E` | 88 B | segment | `LIFE_LEVEL_A` — M6 stage 2 LIFE state, colour, collect and ordinary-rotation veneers in every level image, behind the boss theme's copy, reached in fighter and boss play (VS65-33); policy lives in DIRECTOR_C_LOW | `level` | build/light-kernel.map |
| `$A86F-$A87D` | 15 B | segment | `LIGHT_LEVEL_A` — light_hit_landed in every level image, behind LIFE in hole A (VS65-33) | `level` | build/light-kernel.map |
| `$A880-$A997` | 280 B | slot | level hull block (style, packed map, codebook, glyphs, collision boundaries) | `level` | manifest `capitalHulls.levelBlock` |
| `$A998-$A9C4` | 45 B | segment | `LIFE_LEVEL_B` — M6 stage 2 LIFE pick and sector-entry veneers in every level image, behind the hull block; fighter play only, every boss's band A lands over it (VS65-33) | `level` | build/light-kernel.map |
| `$A9C5-$A9FE` | 58 B | segment | `LIGHT_LEVEL_B` — the boss entry's region read and the startup level look hook in every level image, behind LIFE in hole B; boss band A overwrites both | `level` | build/light-kernel.map |
| `$AA00-$AAFF` | 256 B | segment | `LEVEL_CORE` — LevelDef core page (bss inside the level buffer) | `level` | build/encounter-director.map |
| `$AB00-$ABFF` | 256 B | slot | LevelDef payload page | `level` | manifest `levelDef.payload` |
| `$AB30-$AB8F` | 96 B | segment | `LEVEL_PATHS` — M3 path records: alias of the existing level payload path block | `level` | build/encounter-director.map |
| `$AC00-$ADFF` | 512 B | slot | HullGeometry page (after its linked 8-B header) | `level` | manifest `levelDef.geometry`, `sectorReader.levels` |
| `$AC00-$AC07` | 8 B | segment | `LEVEL_GEOMETRY` — HullGeometry header (bss inside the level buffer) | `level` | build/encounter-director.map |
| `$AD46-$AD51` | 12 B | slot | checked asteroid sector pickup records in the island page | `level` | manifest `asteroidBonus` |
| `$AD52-$AD57` | 6 B | slot | repair dock descriptor and optional island recipe selector | `level` | manifest `repairDock` |
| `$AD58-$AD7B` | 36 B | slot | optional island recipe replacement bytes | `level` | manifest `repairDock` |
| `$AE00-$B43C` | 1,597 B | segment | `HYBRID_C_WINDOW` — Director link's half of the BASIC window | `resident` | build/encounter-director.map |
| `$B43D` | 1 B | segment | `HYBRID_ASM_WINDOW` — the boss entry's resident half (M5b-S3), last in the Director link's window half | `resident` | build/encounter-director.map |
| `$B43E-$B4B7` | 122 B | segment | `HYBRID_C_WINDOW_FLOW` — the Director's sector-flow verdicts (feat/sector-flow), placed after the boss entry so the Light C keeps its addresses | `resident` | build/encounter-director.map |
| `$B4B8-$B5B7` | 256 B | segment | `HYBRID_C_WINDOW_HEAVY` — M3-H appended C: H9 admission and wave metadata | `resident` | build/encounter-director.map |
| `$B5B8-$B5F2` | 59 B | segment | `HYBRID_C_WINDOW_HEAVY_RODATA` — M3-H H9 presentation/health tables and A2 profile-field table | `resident` | build/encounter-director.map |
| `$B5F3-$B74F` | 349 B | segment | `HYBRID_ASM_HEAVY_WINDOW` — M3-H appended armoured Raider executor, explicit kernel ABI | `resident` | build/encounter-director.map |
| `$B750-$B7A7` | 88 B | segment | `HYBRID_C_WINDOW_LOOK` — M3-H admission-only Heavy look colour policy | `resident` | build/encounter-director.map |
| `$B7A8-$B8FF` | 344 B | reserved | free tail of `HYBRID_C_WINDOW_RAM` | `resident` | cfg/encounter-director.cfg |
| `$B900-$BBFF` | 768 B | slot | the VOID LANCE run (M6, decision BD 6): the window's unclaimed tail from $BBFF down, read at every boss entry after slot E, the boss sector only; run `boss-lance` (6 sectors, 712-717); the build fails when the window's record reaches it | `overlay` | manifest `boss.lance`, scripts/lance-layout.mjs |
| `$B900-$BBF8` | 761 B | segment | `LANCE_CODE` — the VOID LANCE (M6): the tick (the meter, the readiness indicator - the ship green, its charge ramp - and its cue, the target under the ship, the reticle on P1 while a lance is ready - the crosshair over a target, the hollow mark over none - the charge's axis rule (journal §BL 4), the torpedo's flight - the hull and the exhaust on P1, homing (VS65-192: one plane) - and its discharge on channel 3, the kill through boss_hit or the miss that keeps the lance, journal §BL 5) and its C policy (src/c/lance.c); read at every boss entry after slot E into the window's unclaimed tail from $BBFF down, the boss sector only | `overlay` | build/boss.map |
| `$BBF9-$BBFD` | 5 B | segment | `LANCE_BSS` — the VOID LANCE's C state (the meter, the charge, the gesture, the target bit), inside the run: read as zeros at every boss entry - the meter resets (the rest of its state: LANCE_ZP) | `overlay` | build/boss.map |
| `$BC00-$BC14` | 21 B | segment | `READER_BSS` — sector reader state | `resident` | build/sector-reader.map |
| `$BC15-$BC19` | 5 B | reserved | free tail of `READER_BSS_RAM` | `resident` | cfg/sector-reader.cfg |
| `$BC1A-$BC1F` | 6 B | guard | `HYBRID_C_WINDOW_GUARD` / `READER_GUARD`: reserved, no segment | `resident` | cfg/encounter-director.cfg, cfg/sector-reader.cfg |
| `$BC20-$BFFF` | 992 B | machine | OS screen when BASIC is off at coldstart (`RAMTOP $C0`); with BASIC on it sits at `$9C20-$9FFF` instead (MEASURED, *The window at `$A000-$BFFF`*) | `boot` `resident` | boot smoke snapshots |
| `$C000-$CFFF` | 4,096 B | machine | OS ROM | `boot` `resident` | 65XE |
| `$D000-$D0FF` | 256 B | machine | GTIA | `boot` `resident` | src/main.s `HPOSP0` |
| `$D100-$D1FF` | 256 B | machine | unused I/O page (parallel bus) | `boot` `resident` | 65XE |
| `$D200-$D2FF` | 256 B | machine | POKEY | `boot` `resident` | src/main.s `AUDF1` |
| `$D300-$D3FF` | 256 B | machine | PIA | `boot` `resident` | src/main.s `STICK0` |
| `$D400-$D4FF` | 256 B | machine | ANTIC | `boot` `resident` | src/main.s `DMACTL` |
| `$D500-$D7FF` | 768 B | machine | cartridge control and unused I/O | `boot` `resident` | 65XE |
| `$D800-$FFFF` | 10,240 B | machine | OS ROM (floating point at `$D800-$DFFF`, `SIOV` `$E459`, vectors) | `boot` `resident` | 65XE, src/main.s `SIOV` |

### Unclaimed ranges

No linked segment, cfg reservation, equate block, manifest range or machine area claims these bytes. **Unclaimed is not safe**: only a measured-free range has runtime evidence that nothing writes it.

| Range | Size | Status | Evidence |
| --- | ---: | --- | --- |
| `$00C7-$00FF` | 57 B | not measured | none in the repository |
| `$9EB9-$9EFF` | 71 B | not measured | none in the repository |

Total: 128 B unclaimed, of which 0 B measured-free.

### Free after boot

Bytes only boot-phase rows (`boot`, `splash`, `loader`) use: no runtime row and no reservation claims them once stage 2 has handed over. Reusable at runtime by something that does not run during boot; not measured unless the evidence column says so.

| Range | Size | Used during boot by | Inside cfg area | Evidence |
| --- | ---: | --- | --- | --- |
| `$4FFA-$4FFF` | 6 B | initial boot block image, 97 sectors (code, data and packed sources); loader bitmap lines 0-101; boot splash blob in the initial block, copied to `$0500` | `GLUE_RAM` | not measured |
| `$5BEC-$5BFF` | 20 B | loader bitmap lines 102-191 (second LMS); ENTITY_CODE packed source after its backward staging copy | `STARFIELD_RAM` | not measured |
| `$5E0A` | 1 B | loader bitmap lines 102-191 (second LMS) | `STARFIELD_RAM` | not measured |
| `$85EE` | 1 B | DFMC record sector staging (largest record); packed resident-suffix staging (`PACKED_RESIDENT_STAGING`) | none | not measured |

Total: 28 B free after boot.

### Reservation free tails

Bytes a cfg area reserves past its own segments, up to the next byte another row claims outside boot. Reserved, therefore neither unclaimed nor free after boot; the figure is what that owner can still grow into.

| Range | Size | Area | Segments in it |
| --- | ---: | --- | --- |
| `$5A6E-$5A77` | 10 B | `STARFIELD_RAM` (atari-boot.cfg) | `STARFIELD` |
| `$5B4E-$5B4F` | 2 B | `WEAPON_ROLES_RAM` (weapon-roles.cfg) | `WEAPON_ROLES`, `WEAPON_ROLES_DATA` |
| `$5DE1` | 1 B | `CAMPAIGN_RAM` (campaign.cfg) | `CAMPAIGN_ABI`, `CAMPAIGN_CODE`, `CAMPAIGN_STATE` |
| `$780F` | 1 B | `BROADSIDE_RAM` (atari-boot.cfg) | `BROADSIDE` |
| `$7F0E-$7F0F` | 2 B | `HYBRID_C_ARENA_RAM` (encounter-director.cfg) | `HYBRID_ASM_ARENA`, `HYBRID_C_ARENA`, `HYBRID_C_ARENA_RODATA` |
| `$86F6-$86F9` | 4 B | `HYBRID_C_SECTOR_RAM` (encounter-director.cfg) | `HYBRID_C_SECTOR` |
| `$876B-$8775` | 11 B | `DIRECTOR_ABI_RAM` (encounter-director.cfg) | `DIRECTOR_ABI` |
| `$8B66` | 1 B | `PICKUP_CODE_RAM` (atari-boot.cfg) | `PICKUP_CODE` |
| `$8C75-$8C7C` | 8 B | `DIRECTOR_C_LOW_RAM` (encounter-director.cfg) | `DIRECTOR_C_LOW`, `REGION_VENEER` |
| `$8FEE-$8FFF` | 18 B | `HYBRID_C_EXT_RAM` (encounter-director.cfg) | `ENEMY_ARCHETYPE_DATA`, `HYBRID_C_EXT`, `LIGHT_CODE`, `HEAVY_CODE` |
| `$90ED-$90FF` | 19 B | `A2KERNEL_RAM` (atari-boot.cfg) | `A2_KERNEL` |
| `$9D5C-$9D5D` | 2 B | `ENTITY_CODE_RAM` (atari-boot.cfg) | `ENTITY_RUN_PAD`, `ENTITY_CODE` |
| `$9D73-$9D74` | 2 B | `DIRECTOR_C_PRE_RAM` (encounter-director.cfg) | `DIRECTOR_C_PRE` |
| `$9F50-$9FDC` | 141 B | `DIRECTOR_RAM` (encounter-director.cfg) | `DIRECTOR_C_RODATA`, `DIRECTOR_C_CODE`, `PICKUP_MASKS` |
| `$A5F8-$A5FF` | 8 B | `SECTOR_READER_RAM` (sector-reader.cfg) | `SECTOR_READER` |
| `$A808-$A816` | 15 B | `GAMEPLAY_MUSIC_RAM` (gameplay-music.cfg (rewritten by build.mjs)) | `GAMEPLAY_MUSIC` |
| `$B7A8-$B8FF` | 344 B | `HYBRID_C_WINDOW_RAM` (encounter-director.cfg) | `HYBRID_C_WINDOW`, `HYBRID_ASM_WINDOW`, `HYBRID_C_WINDOW_FLOW`, `HYBRID_C_WINDOW_HEAVY`, `HYBRID_C_WINDOW_HEAVY_RODATA`, `HYBRID_ASM_HEAVY_WINDOW`, `HYBRID_C_WINDOW_LOOK` |
| `$BC15-$BC19` | 5 B | `READER_BSS_RAM` (sector-reader.cfg) | `READER_BSS` |

### Overlapping cfg areas

ld65 does not report overlaps between separate memory areas or separate links. Every overlap the cfg files declare, with the name `DECLARED_CFG_OVERLAPS` gives it; `tests/cfg-overlaps.test.mjs` fails on an undeclared one:

| Range | Size | Area | Area | Declared as |
| --- | ---: | --- | --- | --- |
| `$0500-$06FF` | 512 B | `LEVEL_SUMMARY_RAM` `$0500-$0BFF` (level-summary.cfg) | `SPLASH_RAM` `$0500-$06FF` (atari-boot.cfg) | summary over the splash |
| `$0C00-$117F` | 1,408 B | `MENU_OVERLAY_RAM` `$0C00-$117F` (atari-boot.cfg) | `REGION_RUN_RAM` `$0C00-$117F` (region-run.cfg) | region run over the menu window |
| `$1180-$18FF` | 1,920 B | `CONTENT_RAM` `$1180-$18FF` (encounter-director.cfg) | `MENU_CODE_RAM` `$1180-$1FFF` (atari-boot.cfg) | C1 menu code over inactive level/boss images |
| `$1E0A-$1EFF` | 246 B | `MENU_CODE_RAM` `$1180-$1FFF` (atari-boot.cfg) | `M3_L2_RAM` `$1E0A-$1EFF` (encounter-director.cfg) | C1 menu code over inactive level/boss images |
| `$21C1-$29C0` | 2,048 B | `MAIN` `$2000-$3FFF` (atari-boot.cfg) | `BOOT2_RAM` `$21C1-$29C0` (atari-boot.cfg) | stage 2 inside MAIN |
| `$5A78-$5B4F` | 216 B | `STARFIELD_RAM` `$54E4-$5E0F` (atari-boot.cfg) | `WEAPON_ROLES_RAM` `$5A78-$5B4F` (weapon-roles.cfg) | weapon roles in the STARFIELD tail |
| `$5B50-$5BEB` | 156 B | `STARFIELD_RAM` `$54E4-$5E0F` (atari-boot.cfg) | `ASTEROID_BONUS_RAM` `$5B50-$5BEB` (asteroid-bonus.cfg) | asteroid bonus in the STARFIELD tail |
| `$5C00-$5DE1` | 482 B | `STARFIELD_RAM` `$54E4-$5E0F` (atari-boot.cfg) | `CAMPAIGN_RAM` `$5C00-$5DE1` (campaign.cfg) | campaign in the STARFIELD tail |
| `$5DE2-$5DFF` | 30 B | `STARFIELD_RAM` `$54E4-$5E0F` (atari-boot.cfg) | `CAMPAIGN_NAMES_RAM` `$5DE2-$5DFF` (campaign.cfg) | Top Scores initials in the STARFIELD tail |
| `$7AF8-$7B8F` | 152 B | `ATTRACT_RAM` `$7810-$7B8F` (attract.cfg) | `SUMMARY_REGION_RAM` `$7AF8-$7B8F` (summary-region.cfg) | region loader in the art run's tail |
| `$80F4-$80FF` | 12 B | `ENTITY_STATE_RAM` `$8000-$80FF` (atari-boot.cfg) | `DIRECTOR_BSS` `$80F4-$80FF` (encounter-director.cfg) | Director state in the entity page |
| `$9000-$90FF` | 256 B | `A2KERNEL_RAM` `$9000-$90FF` (atari-boot.cfg) | `ENTITY_CODE_RAM` `$9000-$9FFF` (atari-boot.cfg) | A2 kernel page |
| `$9D5E-$9D74` | 23 B | `ENTITY_CODE_RAM` `$9000-$9FFF` (atari-boot.cfg) | `DIRECTOR_C_PRE_RAM` `$9D5E-$9D74` (encounter-director.cfg) | Director RNG in the entity run |
| `$9D75-$9FDC` | 616 B | `ENTITY_CODE_RAM` `$9000-$9FFF` (atari-boot.cfg) | `DIRECTOR_RAM` `$9D75-$9FDC` (encounter-director.cfg) | Director in the entity run |
| `$9FDD` | 1 B | `ENTITY_CODE_RAM` `$9000-$9FFF` (atari-boot.cfg) | `HYBRID_LIGHT_ESCORT_RAM` `$9FDD` (encounter-director.cfg) | deferred escort in the entity run |
| `$9FDE-$9FF9` | 28 B | `ENTITY_CODE_RAM` `$9000-$9FFF` (atari-boot.cfg) | `HYBRID_LIGHT_ROWS_RAM` `$9FDE-$9FF9` (encounter-director.cfg) | Light rows in the entity run |
| `$9FFA-$9FFF` | 6 B | `ENTITY_CODE_RAM` `$9000-$9FFF` (atari-boot.cfg) | `DIRECTOR_GUARD` `$9FFA-$9FFF` (encounter-director.cfg) | Director guard |
| `$A608-$A87F` | 632 B | `LEVEL_BUFFER_RAM` `$A600-$ADFF` (sector-reader.cfg) | `GAMEPLAY_MUSIC_RAM` `$A608-$A87F` (gameplay-music.cfg (rewritten by build.mjs)) | music in the level image |
| `$AA00-$AAFF` | 256 B | `LEVEL_BUFFER_RAM` `$A600-$ADFF` (sector-reader.cfg) | `LEVEL_CORE_RAM` `$AA00-$AAFF` (encounter-director.cfg) | LevelDef core page |
| `$AB30-$AB8F` | 96 B | `LEVEL_BUFFER_RAM` `$A600-$ADFF` (sector-reader.cfg) | `LEVEL_PATHS_RAM` `$AB30-$AB8F` (encounter-director.cfg) | M3 paths in the existing level payload |
| `$AC00-$AC07` | 8 B | `LEVEL_BUFFER_RAM` `$A600-$ADFF` (sector-reader.cfg) | `LEVEL_GEOMETRY_RAM` `$AC00-$AC07` (encounter-director.cfg) | HullGeometry header |
| `$BC1A-$BC1F` | 6 B | `HYBRID_C_WINDOW_GUARD` `$BC1A-$BC1F` (encounter-director.cfg) | `READER_GUARD` `$BC1A-$BC1F` (sector-reader.cfg) | one window guard |

### Ranges reused across phases

**`$0500-$0BFF` — the boot splash RAM / the summary module**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$0500-$0BFF` | `session` | `LEVEL_SUMMARY` — level-summary module (read at the first START GAME) |
| `$0500-$0BFF` | `session` | level-summary claim (owner decision 2026-10-03): no other link, cfg area or boot range may reach it |
| `$0500-$06FF` | `splash` | `BOOT_SPLASH` — boot splash blob (ADR-003 hold, cassette sound, fade, loader_dli) |

**`$0C00-$1FFF` — the boss's low-RAM claim (charset, slot C, scratch, slot D)**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$0C00-$1FFF` | `overlay` | phase-exclusive low RAM: checked C1 menu data/code at $0C00-$1FFF in menus; the checked region run at $0C00-$117F (VS65-157) and checked L2 at $1900-$1FFF during fighter/capital play; boss charset, C/scratch/D and death image in their installed phases; no unrelated link or boot allocation |
| `$0C00-$117F` | `level` | per-level region run (VS65-157, VS65-174; owner decisions 2026-11-30, 2026-12-03): one per level, read whole (11 sectors; levels 1-4 from sector 752, 5-12 from 836) and checked at every START GAME behind the summary; arm byte at $0C04, entry JMP at $117D; entered only through `region_run_call` while L2 is valid and the run armed; free for content per level: 1: 1387 B, 2: 248 B, 3: 151 B, 4: 146 B, 5: 13 B, 6: 36 B, 7: 34 B, 8: 33 B, 9: 131 B, 10: 141 B, 11: 33 B, 12: 248 B |
| `$0C00-$116F` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$115B` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$115B` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$115A` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$1158` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$1117` | `menu` | `MENU_OVERLAY` — checked L1 menu data run; refilled on every menu entry |
| `$0C00-$10F9` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$10EF` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$10EA` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$10E5` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$1084` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$1084` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$0C00-$0FFF` | `overlay` | boss region charset (CHBASE `$0C` under the band), read at every boss entry; codes 0-6 the divider's, copied by the install; each region's run: R1 93 codes / 6 sectors, R2 108 codes / 7 sectors, R3 122 codes / 8 sectors, R4 100 codes / 7 sectors (region 2's two nozzle codes, never drawn, at 126-127 outside its run: the engine writes them unseen) |
| `$0C00-$0C11` | `level` | `REGION_RUN` — per-level region run (VS65-157; format 2, VS65-166; one per level and format 3, VS65-174): header (the level byte), arm byte, look count, hooks byte, look table, dispatcher; the kit's content follows |
| `$1000-$1A16` | `boss` `death` | boss breakup B: disk-only post-defeat C policy, ASM executor and region palettes; replaces dead fight C/D storage |
| `$1000-$17FF` | `overlay` | boss slot C: the C controller, run `boss-slot-c` (15 sectors) |
| `$1000-$1524` | `overlay` | `BOSS_C_CODE` — boss slot C: the C controller (cover and exposure, stages, tier, defeat, fire countdown, the finale, chain, bonus, clock) |
| `$1000-$14F0` | `boss-entry` | boss banner run (the largest region's), landed in slot C's area before slot C is read |
| `$1000-$11EB` | `boss` `death` | `DEATH_HEAD` — boss breakup: post-load setup and private animation loop |
| `$1000-$10CF` | `boss-entry` | `BOSS_BANNER` — boss banner screen (feat/boss-banners): the frontend screen cleared, the list, the title (VS65-123: the gauge lands with the picture), shown on a frame edge, then the run's other sectors read and checked; first in each region's banner run (its first 2 sectors with the head), landed in slot C's area before slot C is read |
| `$10D0-$10FF` | `boss-entry` | `BOSS_BANNER_HEAD` — boss banner region head (feat/boss-banners): the region, the bar's step, the name's line, the run's other sectors and their fold, the title's records; written by the build into each region's banner run, in the screen's 2 sectors |
| `$1100-$1210` | `boss-entry` | `BOSS_BANNER_LATE` — boss banner rest of the set-up (feat/boss-banners): the reads copied out, the bar's state, the VOID LANCE's line under INCOMING and its '+' glyph (M6 journal §BI 1), the bar's empty gauge (VS65-123), the picture unpacked and mirrored into its lines under the shown screen |
| `$1118-$117F` | `menu,` `attract` | `ATTRACT_MENU` — SPACE poll, checked run load and menu repaint |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$117D-$117F` | `level` | `REGION_RUN_TAIL` — per-level region run's entry JMP at the window's tail (VS65-157) |
| `$1180-$18FF` | `level` | checked content module; retained through pause/death, executable only in valid gameplay |
| `$1180-$1751` | `menu` | `MENU_CODE` — checked C1 menu/frontend executable run; reread after attract and gameplay |
| `$1180` | `level` | `CONTENT_HEADER` — checked content entry header |
| `$1181-$18B8` | `level` | `CONTENT_CODE` — phase-exclusive content C policy |
| `$11EC-$1967` | `boss` `death` | `DEATH_CODE` — boss breakup: C decisions, character copies and PMG/DLI publication |
| `$1500-$17FF` | `boss-entry` | boss banner picture's stored half, unpacked (12 B a line), mirrored into the screen |
| `$1525-$1575` | `overlay` | `BOSS_DEATH_PREP` — post-defeat takeover in the former chain/hold tail; no fight work, no new resident bytes |
| `$1577-$1580` | `overlay` | `BOSS_C_RODATA` — boss slot C: C read-only data |
| `$1581-$174D` | `overlay` | `BOSS_C_ASM` — boss slot C: the overlay's once-per-entry ASM (boss_prepare) |
| `$174E-$17FC` | `overlay` | `BOSS_C_BSS` — boss slot C: the controller's state (after its code, never read from disk) |
| `$1800-$18FF` | `overlay` | boss scratch page: the column map, the ring, slot A's state; set by the install |
| `$1800-$1897` | `overlay` | `BOSS_SCRATCH` — boss scratch page: the column map, the cell-flash ring, the draw queue, a rebuild's candidates |
| `$1898-$18F4` | `overlay` | `BOSS_BSS` — boss scratch page: slot A's band, collision, feedback, queue and nozzle state |
| `$18B9-$18F1` | `level` | `CONTENT_DATA` — checked content state, reset on level load |
| `$18FB-$18FF` | `overlay` | `BOSS_HUD_BACKUP` — the HUD's five booster cells across the boss entry (S5-1; five since journal §BL 2), the scratch page's last five bytes |
| `$1900-$1FFF` | `overlay` | boss slot D: the lasers and the boss's shots in the band, run `boss-slot-d` (14 sectors) |
| `$1900-$1F99` | `overlay` | `BOSS_D_CODE` — boss slot D: the lasers (B2: M1 / M2, the column, the warning, the beam, the hit test; the twin cannons' turn, feat/boss-r1-twin-lasers; the gravity renderer's phase-0 publication and cold setup, S5-4), the boss's shots in the band (QA1) and the band's shown rows, measured once at the install |
| `$1900-$1EFF` | `level` | `L2` — checked fighter/capital phase module; overwritten by boss D/death |
| `$1968-$1A16` | `boss` `death` | `DEATH_DATA` — boss breakup: all four regions' source-row palettes and glyph codes |
| `$1E00-$1FFF` | `boss` `death` | `DEATH_BUFFER` — boss breakup: offscreen wing buffer over dead slot D |
| `$1E00-$1FFF` | `boss` `death` | boss breakup: second wing buffer, published after the fence; reuses dead boss claim |
| `$1E0A-$1EB0` | `level` | `M3_L2` — fighter-only volley snapshot + appearance HP admission, checked L2 tail; disarmed before boss/death |
| `$1F9A-$1FFF` | `overlay` | `BOSS_D_BSS` — boss slot D: the lasers' state and the boss shots' band cells (after its code, never read from disk) |

**`$2000-$37FF` — the initial block over `MAIN` (stage 2 and its suffix)**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$2000-$37FF` | `boot` | initial boot block image, 97 sectors (code, data and packed sources) |
| `$2000-$316F` | `resident` | `CODE` — main: resident code |
| `$21C1-$27B3` | `boot` | `BOOT_STAGE2` — stage-2 loader; the resident suffix is unpacked over it |
| `$3170-$37FF` | `resident` | `RODATA` — main: resident read-only data (its tail is boot-only, see reuse) |
| `$3643-$37FF` | `boot` | packed loader bitmap (in `RODATA`) |
| `$3643-$37FF` | `resident` | `LIGHT_KERNEL` — Light composite in MAIN; carries the capital vector table |
| `$3652-$3675` | `resident` | capital vector table, 12 entries (inside `LIGHT_KERNEL`) |

**`$3800-$3FFF` — the PMG window**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$3800-$3FFF` | `boot` | initial boot block image, 97 sectors (code, data and packed sources) |
| `$3800-$3E0F` | `resident` | `RODATA` — main: resident read-only data (its tail is boot-only, see reuse) |
| `$3800-$3DB9` | `boot` | packed loader bitmap (in `RODATA`) |
| `$3800-$3978` | `resident` | `LIGHT_KERNEL` — Light composite in MAIN; carries the capital vector table |
| `$3979-$39D9` | `resident` | `DISK_GUARD` — the disk guard (audit-hardening): the run fold and check, every directory run's expected value, the disk's identity block; behind the Light kernel in its record |
| `$39DA-$39FD` | `resident` | `CAPITAL_VECTOR_IMAGE` — the capital vector table's boot image, which the reader's capital restore copies back (moved from the reader by audit-hardening) |
| `$39FE-$3A07` | `resident` | `PAUSE_FRONTEND` — five pause and pause-quit marker positions, read while boss owns menu RAM |
| `$3A08-$3A90` | `resident` | `LIGHT_KERNEL_TAIL` — the Light composite's last segment (VS65-33): the Light kill path, light_top and the column rule |
| `$3A91-$3AE2` | `resident` | `PAIRSHOT_MAP` — the pre-fence PairShot map (VS65-254): a slot's screen code and cell, the Light kernel link's last segment |
| `$3B00-$3FFF` | `resident` | PMG DMA: missiles `MISSILES` and players `PLAYER0`-`PLAYER3` (single-line, `PMG_BASE` + `$300`) |
| `$3B16-$3C05` | `boss-entry` | boss banner picture: mode F lines 26 B apart, lines 0-8 in the missiles' page (VS65-246: around P0's page) |
| `$3C00-$3CFF` | `boss-entry` | P0's page through the banner: the ship (`draw_player`), shown with single-line player DMA (VS65-246) |
| `$3C00-$3CC9` | `loader` | expanded loader display list (202 B) |
| `$3D00-$3FF7` | `boss-entry` | boss banner picture: mode F lines 26 B apart, lines 9-37 in P1-P3's pages (VS65-246: around P0's page) |

**`$4010-$5E0F` — the screen, charsets and hull maps under the loader bitmap**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$4010-$5052` | `boot` | initial boot block image, 97 sectors (code, data and packed sources) |
| `$4010-$43FF` | `resident` | screen: HUD prefix, divider, frontend screen RAM |
| `$4010-$43A1` | `boot` | packed STARFIELD stream A |
| `$4010-$418B` | `boss-entry` | boss banner picture: mode F lines 26 B apart, lines 38-52 over the text screen's rows 0-9 (VS65-246: around P0's page) |
| `$4010-$4FFF` | `loader` | loader bitmap lines 0-101 |
| `$41B8-$426F` | `boss-entry` | boss banner text and bar rows: WARNING and the name (ANTIC 7), INCOMING (ANTIC 6), the bar's two mode F rows, the VOID LANCE's line (ANTIC 2, M6 journal §BI 1), the gauge's sides row (VS65-123) |
| `$4286-$43A9` | `boss-entry` | boss banner picture: mode F lines 26 B apart, lines 53-63 behind the text and bar rows (VS65-246: around P0's page) |
| `$43A2-$4435` | `boot` | packed STARFIELD stream B |
| `$4400-$47FF` | `resident` | gameplay charset (the Citadel prototype uses ring glyph 9 for the gravity column) |
| `$4436-$4522` | `boot` | A2 kernel image in the initial block |
| `$4523-$4E4E` | `boot` | packed ENTITY_CODE source |
| `$4800-$4BFF` | `resident` | frontend charset |
| `$4801-$4CC0` | `boot` | packed pickup/collision + window streams held in the frontend charset |
| `$4C00-$4E3F` | `boss` `death` | boss breakup: row list, palettes and state over dead pickup/laser slot E; player's P0 and bottom HUD preserved |
| `$4C00-$4E3F` | `overlay` | boss slot E: read at the boss entry over the expanded hull maps (the capital's, rebuilt at every gameplay start), the boss sector only; run `boss-slot-e` (4 sectors) |
| `$4C00-$4DFF` | `overlay` | `BOSS_E_CODE` — boss slot E (M5b-S4b.5): the capsule from a destroyed module (none on the defeat), the laser warning's flicker colour, the module hit flash's frame step, guards and bit-7 toggle (fix/boss-polish), the lasers' admission and the twin cannons' index and gate (feat/boss-r1-twin-lasers, a build with twins), the gravity column's HPOSM0 publish and its position byte (S5-4, a build with the well); read at the boss entry over the expanded hull maps, the boss sector only |
| `$4C00-$4D1F` | `resident` | expanded Allied hull map: built at every gameplay start, read by the capital's draw_hull_row; the boss's slot E holds this RAM in the boss sector |
| `$4D20-$4E3F` | `resident` | expanded Hostile hull map: built at every gameplay start, read by the capital's draw_hull_row; the boss's slot E holds this RAM in the boss sector |
| `$4D20-$4D36` | `boss` `death` | `DEATH_STATE` — boss breakup: C policy state over dead slot E |
| `$4E00-$4E3F` | `overlay` | `BOSS_E_BSS` — boss slot E: its state - the boss shots' band cells, the hit flash's timer, module and request (fix/boss-polish), the twin flag (feat/boss-r1-twin-lasers); the controller's crack/break thresholds and hidden list (2026-11-19 boss tiers) - after its code, never read from disk |
| `$4E40-$4E6F` | `resident` | broadside slot state |
| `$4E4F-$504E` | `boot` | boot splash blob in the initial block, copied to `$0500` |
| `$4E70-$4ED0` | `resident` | difficulty, hull scroll, final-raster bolt tops, flash backing, capital SIZEM shadow ($4E78), sector, player lifecycle, capital explosion, engine and Raider state |
| `$4ED1-$4ED6` | `resident` | star RNG, near-star phase, PAL frame ids |
| `$4ED7-$4ED8` | `resident` | muzzle row-domain state |
| `$4ED9-$4EE9` | `resident` | music and tracked-muzzle state |
| `$4EEA-$4EFD` | `resident` | TOP SCORES table (packed BCD) |
| `$4EFE-$4FF7` | `resident` | `GLUE` — late-published integration glue |
| `$4FF8-$4FF9` | `resident` | 16-bit active-gameplay frame counter |
| `$5000-$5E0F` | `loader` | loader bitmap lines 102-191 (second LMS) |
| `$5000-$53FF` | `resident` | gameplay HUD charset |
| `$504F-$5052` | `boot` | boot payload trailer `DFB1` |
| `$5200-$53FF` | `boss` `death` | boss breakup: checked disk bootstrap over dead region slot F; reads the engine while the A-only DLI retains boss, player and HUD |
| `$5200-$53FF` | `overlay` | boss slot F (S5-1, owner decision Q9): the HUD charset's unused upper half (codes 64-127, never shown); the region's block, read at every boss entry as the region's fourth run; no restore |
| `$5200-$53FF` | `overlay` | checked repair dock and recipe installer over upper HUD RAM, reclaimed by boss F and death |
| `$5200-$53D4` | `level` | `REPAIR_DOCK` — checked allied hull recess, traversal, repair and island recipe install |
| `$5200-$526D` | `overlay` | boss region look tail (open looks, nozzle phases, hull stops; owner decision E4 (b)): the region block, first in slot F (S5-1; slot D's head until then) |
| `$5233-$526C` | `overlay` | `BOSS_R_DATA` — region 2's cannons' lens cells, the rails' scratch and the frame hook (S5-5, "B - the window"; the owner's look at 110c274): the locked bays' laser countdown, the warning's heat on each lens, the missile plane's armour row - no beam behind a locked bay's armour; in region 2's block between its look tail and BOSS_F_HOOK; read with that block at region 2's boss entry only |
| `$526E-$53FC` | `overlay` | `BOSS_R_CODE` — region 2's sliding rails and hangar (S5-5): a front gun's kill slides its rail one pitch inward and opens its bay (the stop lines up to the muzzle row), the cover, the warning pulse, the doors' escort cue, the doors' and the bays' unlock cue, the core's armoured flank; the rails' tables and state after the code; its code in region 2's block (slot F, after the look tail's 110 B, at the field's and the well's address - one region's block is in memory at a time); read with that block at region 2's boss entry only |
| `$526E-$53A1` | `overlay` | `BOSS_G_CODE` — the Void Citadel's gravity well (S5-4): the pull, lens pulse, and the prototype ANTIC 4 gravity column, stored in slot F behind the 110 B look-tail reservation |
| `$526E-$5361` | `overlay` | `BOSS_F_CODE` — region 3's force field (S5-3): its code, tables and state in region 3's block (slot F, after the look tail's 110 B); read with that block at region 3's boss entry only |
| `$5318-$5C43` | `boot` | ENTITY_CODE packed source after its backward staging copy |
| `$5400-$54E3` | `resident` | `PROJECTILES` — PairShot pool, burst controllers, fighter explosions, Raider records, menu music voice state, M3-H damaged-body reservation |
| `$549E-$54BD` | `resident` | M3-H 32-B damaged-body buffer; admission invalidates its lazy copy |
| `$54BE-$54C5` | `resident` | M3-H render metadata: body indices, stages, retry, profile/copy flags and scratch; initialized at admission |
| `$54E4-$5A6D` | `resident` | `STARFIELD` — relocated STARFIELD segment (see contents) |
| `$58F4-$593E` | `resident` | region core (VS65-166): each region Light slot's kill score, the hooks' undo list and its replay, `region_hooks_restore`; head of C1's STARFIELD hole |
| `$5A6E-$5A77` | `resident` | free tail of `STARFIELD_RAM` |
| `$5A78-$5B43` | `level` | `WEAPON_ROLES` — checked fighter extension, retained through the boss for fire and HUD calls |
| `$5B44-$5B4D` | `level` | `WEAPON_ROLES_DATA` — cc65 booster tags and matchup policy |
| `$5B4E-$5B4F` | `level` | free tail of `WEAPON_ROLES_RAM` |
| `$5B50-$5BEB` | `level` | `ASTEROID_BONUS` — checked score capsule scheduler, publication veneers and state |
| `$5C00-$5D4C` | `session` | `CAMPAIGN_ABI` — checked campaign transition and publication veneers, Top Scores placement and initials editor |
| `$5D4D-$5DD4` | `session` | `CAMPAIGN_CODE` — cc65 campaign classification, carry and install |
| `$5DD5-$5DE0` | `session` | `CAMPAIGN_STATE` — campaign ID, pending ID/result, entering BCD score, lives, death count, timed boost, initials cursor and cell |
| `$5DE1` | `session` | free tail of `CAMPAIGN_RAM` |
| `$5DE2-$5DFF` | `session` | `CAMPAIGN_NAMES` — Top Scores initials: three ten-byte letter columns parallel to the score records, cleared by the session's one checked load |
| `$5E00-$5E09` | `resident` | TOP SCORES leading digits |
| `$5E0B-$5E0F` | `resident` | BOOST HUD-cell backing |

**`$7810-$8081` — the pause / summary / staging window**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$7810-$7BCF` | `pause` | pause-screen backup (`PAUSE_SCREEN_BACKUP`) |
| `$7810-$7BB1` | `boot` | STARFIELD stream A staging |
| `$7810-$7B8F` | `attract` | seven-sector checked demo overlay in idle pause backing |
| `$7810-$7B8F` | `summary` | summary art run (largest region run) read for the summary screen |
| `$7810-$7B03` | `boot` | packed C extension record landing (`HYBRID_C_EXT_STAGING`) |
| `$7810-$7A82` | `attract` | `ATTRACT` — checked attract playback, state and hook restoration over idle pause backing |
| `$7810-$798D` | `boss-entry` | `BOSS_INSTALL` — boss install run at $7810, run once in place per boss entry; builds the band's list down to its last row with a cell (feat/boss-r1-twin-lasers) |
| `$7810-$788F` | `summary` | save-record sector buffer |
| `$7990-$7A81` | `boss-entry` | boss banner display list (40 blank lines, 64 LMS lines, the text, the VOID LANCE's line, the bar) |
| `$7A48-$7A89` | `boss-entry` | `BOSS_ENTRY_COLD` — the boss entry's cold tail (feat/interceptor-armour): the theme's start, then (feat/boss-banners) the banner screen's registers and the region's banner run's 2 screen sectors read and checked against the theme run's spec; copied into every region's theme run at $7A48, run once per entry |
| `$7A90-$7B8C` | `boss-entry` | `BOSS_BANNER_KEEP` — boss banner reads (feat/boss-banners): the boss code and the head's eight runs one sector a call, the bar's step, the hand-over; copied from the banner run behind the banner's display list |
| `$7AF8-$7B8F` | `summary` | region run loader (VS65-157; VS65-174: picks one of its region's three level runs by the level image's id): the summary art run's tail, 134 of 152 B, run once per START GAME between L2 and L2_INIT |
| `$7AF8-$7B7D` | `summary` | `SUMMARY_REGION` — region run loader in the summary art run's tail (VS65-157), run once per START GAME; picks its region's level run by the level image's id (VS65-174); replays the region hooks' undo list and asks a run with hooks to INSTALL (VS65-166) |
| `$7AF8-$7B7D` | `summary` | `SUMMARY_REGION` — region run loader in the summary art run's tail (VS65-157), run once per START GAME; picks its region's level run by the level image's id (VS65-174); replays the region hooks' undo list and asks a run with hooks to INSTALL (VS65-166) |
| `$7AF8-$7B7D` | `summary` | `SUMMARY_REGION` — region run loader in the summary art run's tail (VS65-157), run once per START GAME; picks its region's level run by the level image's id (VS65-174); replays the region hooks' undo list and asks a run with hooks to INSTALL (VS65-166) |
| `$7AF8-$7B7D` | `summary` | `SUMMARY_REGION` — region run loader in the summary art run's tail (VS65-157), run once per START GAME; picks its region's level run by the level image's id (VS65-174); replays the region hooks' undo list and asks a run with hooks to INSTALL (VS65-166) |
| `$7B8D-$7B9C` | `boss-entry` | `BOSS_BANNER_KEEP_BSS` — boss banner state (feat/boss-banners): the run spec, the bar's position and step, the region; behind the reads, never read from disk |
| `$7BD0-$7C71` | `resident` | `HYBRID_ASM_ARENA` — arena: assigned ca65 helpers |
| `$7C72-$7EF5` | `resident` | `HYBRID_C_ARENA` — arena: cc65 code (Heavy, recycle, drain) |
| `$7EF6-$7F0D` | `resident` | `HYBRID_C_ARENA_RODATA` — arena: cc65 read-only data |
| `$7F0E-$7F0F` | `resident` | free tail of `HYBRID_C_ARENA_RAM` |
| `$7F10` | `resident` | the gameplay display lists' shared header ($E0: 7 blank lines after a list's JMP, the first DLI on line 15) |
| `$7F11-$7F6A` | `resident` | gameplay display list A (the divider, 27 ring rows, the HUD's line, the JMP to the header) |
| `$7F2B-$8017` | `boot` | A2 kernel staging (`BOOT_A2_STAGING`) |
| `$7F6B-$7FC4` | `resident` | gameplay display list B |
| `$7FC5-$7FFF` | `resident` | `HYBRID_LIGHT_SLOTS` — Light per-slot SoA state |
| `$8000-$8081` | `resident` | `ENTITY_STATE` — entity/effect slots and Encounter Director state |
| `$8018-$8081` | `boot` | ABI record landing (`DIRECTOR_ABI_STAGING`) |

**`$8100-$9D31` — boot staging over the high resident runtime**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$8100-$97E4` | `boot` | packed resident-suffix staging (`PACKED_RESIDENT_STAGING`) |
| `$8100-$96FF` | `boot` | DFMC record sector staging (largest record) |
| `$8100-$81F9` | `boot` | GLUE hold until `layout_d_publish_glue` |
| `$8100-$810F` | `resident` | `HYBRID_LIGHT_STATE` — Light record and render cache |
| `$8110-$8118` | `resident` | `HYBRID_C_STATE` — derived Raider profile cache |
| `$8119-$811A` | `resident` | `HYBRID_ENCOUNTER_STATE` — Encounter state |
| `$811B-$8125` | `resident` | `HYBRID_HEAVY_STATE` — Heavy state |
| `$8126` | `resident` | `HYBRID_LIGHT_SCREEN` — Light published-slot bound |
| `$8127` | `resident` | `HYBRID_LIGHT_ROTATE` — ring-rotate marker |
| `$8128` | `resident` | `HYBRID_HEAVY_BREAKUP` — Heavy break-up deferred bit |
| `$8129-$812D` | `resident` | `DIRECTOR_SECTOR_STATE` — Director sector row clock and call holds |
| `$812E-$813A` | `resident` | `HYBRID_LIGHT_LOOK` — Light appearance keys |
| `$813B-$813F` | `resident` | `HYBRID_HEAVY_PACKAGE` — M3-H formation motion, rate, kind, hold row and damage request |
| `$8140-$8577` | `resident` | physical gameplay ring, 40 B per row |
| `$81FA-$828D` | `boot` | STARFIELD stream B staging |
| `$8578-$85B6` | `resident` | ring row tables and A2 publication state |
| `$85B7` | `resident` | fresh allied boundary cell (row 0 of the retired left boundary cache) |
| `$85B8-$85B9` | `resident` | allied/enemy tracked-muzzle backing |
| `$85BA-$85E1` | `resident` | prepared COMBAT hull row (centre byte `CORRIDOR_BOUNDARY_RIGHT` aliases the fresh enemy boundary cell) |
| `$85E2-$85E5` | `resident` | prepared-row key |
| `$85E6-$85ED` | `resident` | `HYBRID_HEAVY_MEMBERS` — M3-H pending hold metadata and per-member hold, last HP and dodge state |
| `$85EF-$85F1` | `resident` | corridor phase, hull draw row |
| `$85F2-$8601` | `resident` | near-star tables |
| `$8602-$86F5` | `resident` | `HYBRID_C_SECTOR` — cc65 sector functions (the resident window) |
| `$86F6-$86F9` | `resident` | free tail of `HYBRID_C_SECTOR_RAM` |
| `$86FA-$8700` | `resident` | `DIRECTOR_C_BSS` — cc65 Director mailbox and scratch |
| `$8701-$876A` | `resident` | `DIRECTOR_ABI` — C/ASM ABI veneer and startup publishers |
| `$876B-$8775` | `resident` | free tail of `DIRECTOR_ABI_RAM` |
| `$8776-$8B65` | `resident` | `PICKUP_CODE` — pickup/collision stream: PMG pickup, publication scaffold, backing resolver, admission helpers |
| `$8880-$8887` | `resident` | region core (VS65-166): the wave-arm hook (the stock M3 arm, then the run's FN_WAVE_ARM); head of C1's 12-B PICKUP_CODE hole |
| `$888D-$88D4` | `resident` | region core (VS65-166): the look, tick and score hooks and `region_disarm`; C1's 73-B PICKUP_CODE hole |
| `$8B66` | `resident` | free tail of `PICKUP_CODE_RAM` |
| `$8B67-$8B87` | `resident` | `COLLISION` — capital-bolt / Player Fighter collision module |
| `$8B88-$8C63` | `resident` | `DIRECTOR_C_LOW` — low cc65 Director code |
| `$8C64-$8C74` | `resident` | `REGION_VENEER` — the one guarded entry into the per-region behaviour run at $0C00 (VS65-157): L2 valid and the run's arm byte, else C=1 |
| `$8C75-$8C7C` | `resident` | free tail of `DIRECTOR_C_LOW_RAM` |
| `$8C7D-$8CAC` | `resident` | `ENEMY_ARCHETYPE_DATA` — C EnemyArchetype table |
| `$8C80-$913F` | `boot` | pickup/collision + window record landing (`WEAPON_PICKUP_PACKED_STAGING`) |
| `$8CAD-$8F6A` | `resident` | `HYBRID_C_EXT` — cc65 extension: sector, lifecycle, Light |
| `$8F6B-$8FAD` | `resident` | `LIGHT_CODE` — Light late-publication kernel (tail of the C extension composite) |
| `$8FAE-$8FED` | `resident` | `HEAVY_CODE` — Heavy late-publication helper (tail of the C extension composite) |
| `$8FEE-$8FFF` | `resident` | free tail of `HYBRID_C_EXT_RAM` |
| `$9000-$90EC` | `resident` | `A2_KERNEL` — A2 display/ring kernel |
| `$9000` | `resident` | `ENTITY_RUN_PAD` — 1-B bss link pad that aligns ENTITY_CODE; nothing writes it |
| `$90ED-$90FF` | `resident` | free tail of `A2KERNEL_RAM` |
| `$9100-$9D31` | `resident` | `ENTITY_CODE` — relocated ENTITY_CODE segment (see contents) |
| `$9B40-$9D31` | `boot` | merged low-C/GLUE record landing |

**`$6DE8-$75E7` — overlay slot A inside `BROADSIDE`**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$6DE8-$75E7` | `resident` | `BROADSIDE` — relocated BROADSIDE segment (see contents); holds overlay slot A |
| `$6DE8-$75E7` | `overlay` | overlay slot A (`update_broadside` onward; run `capital-slot-a`) |
| `$6DE8-$6E0E` | `overlay` | `BOSS_HEAD` — boss overlay: head JMP and the capital vector table's boss image |
| `$6E0F-$75BB` | `overlay` | `BOSS_CODE` — boss overlay: band, boss DLI, motion, the column map, shot-versus-module, hit feedback, fire, the draw queue, nozzles, drawing, hand-off |
| `$75BC-$75DF` | `overlay` | `BOSS_HEAD_CHECK` — boss overlay: the head's run check and module-count bound (audit-hardening), last in slot A |

**`$A600-$ADFF` — the level buffer**

| Range | Phases | Occupant |
| --- | --- | --- |
| `$A600-$ADFF` | `level` | `LEVEL_BUFFER`, 16 sectors: the level image |
| `$A600-$A607` | `level` | level image header (byte 7: LevelDef's first sector) |
| `$A608-$A807` | `level` | `GAMEPLAY_MUSIC` — gameplay music player (in the level image) |
| `$A808-$A816` | `level` | free tail of `GAMEPLAY_MUSIC_RAM` |
| `$A817-$A86E` | `level` | `LIFE_LEVEL_A` — M6 stage 2 LIFE state, colour, collect and ordinary-rotation veneers in every level image, behind the boss theme's copy, reached in fighter and boss play (VS65-33); policy lives in DIRECTOR_C_LOW |
| `$A86F-$A87D` | `level` | `LIGHT_LEVEL_A` — light_hit_landed in every level image, behind LIFE in hole A (VS65-33) |
| `$A880-$A997` | `level` | level hull block (style, packed map, codebook, glyphs, collision boundaries) |
| `$A998-$A9C4` | `level` | `LIFE_LEVEL_B` — M6 stage 2 LIFE pick and sector-entry veneers in every level image, behind the hull block; fighter play only, every boss's band A lands over it (VS65-33) |
| `$A9C5-$A9FE` | `level` | `LIGHT_LEVEL_B` — the boss entry's region read and the startup level look hook in every level image, behind LIFE in hole B; boss band A overwrites both |
| `$AA00-$AAFF` | `level` | `LEVEL_CORE` — LevelDef core page (bss inside the level buffer) |
| `$AB00-$ABFF` | `level` | LevelDef payload page |
| `$AB30-$AB8F` | `level` | `LEVEL_PATHS` — M3 path records: alias of the existing level payload path block |
| `$AC00-$ADFF` | `level` | HullGeometry page (after its linked 8-B header) |
| `$AC00-$AC07` | `level` | `LEVEL_GEOMETRY` — HullGeometry header (bss inside the level buffer) |
| `$AD46-$AD51` | `level` | checked asteroid sector pickup records in the island page |
| `$AD52-$AD57` | `level` | repair dock descriptor and optional island recipe selector |
| `$AD58-$AD7B` | `level` | optional island recipe replacement bytes |

### Segment contents (segments over 512 B)

Items are label spans from the listings, placed with the link map's per-module offsets (ca65 global labels checked against the link's `.lbl`; cc65 `.proc` names, so static C functions count). Every item of 1% of the segment or more is listed; the rest are summed. Topics are a keyword heuristic over the label names, first match wins.

#### `ATTRACT` `$7810-$7A82`, 627 B (build/attract.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `attract_load_game` | `$7863` | 98 B | 15.6% | unclassified |
| `attract_start` | `$7810` | 75 B | 12.0% | unclassified |
| `attract_frame` | `$7913` | 72 B | 11.5% | unclassified |
| `attract_live_input` | `$78D0` | 52 B | 8.3% | player, input and weapons |
| `attract_patch_game` | `$7993` | 48 B | 7.7% | unclassified |
| `attract_patch_serial` | `$79C3` | 48 B | 7.7% | unclassified |
| `attract_restore_state` | `$7968` | 43 B | 6.9% | unclassified |
| `game_values` | `$7A03` | 32 B | 5.1% | unclassified |
| `attract_stream` | `$7A66` | 29 B | 4.6% | unclassified |
| `state_locations` | `$7A2F` | 26 B | 4.1% | unclassified |
| `game_locations` | `$79F3` | 16 B | 2.6% | unclassified |
| `attract_init_screen` | `$7904` | 15 B | 2.4% | unclassified |
| `attract_exit` | `$795B` | 13 B | 2.1% | frontend and HUD |
| `attract_saved_state` | `$7A49` | 13 B | 2.1% | unclassified |
| `attract_serial_tick` | `$78C5` | 11 B | 1.8% | unclassified |
| `serial_values` | `$7A27` | 8 B | 1.3% | unclassified |
| `attract_cancel_failed` | `$785C` | 7 B | 1.1% | unclassified |
| 14 smaller items | — | 21 B | 3.3% | — |

By topic: unclassified 89%, player, input and weapons 8%, frontend and HUD 2%, display, PMG and raster 0%.

#### `DEATH_CODE` `$11EC-$1967`, 1,916 B (build/boss-death.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of boss-death-engine.o) | `$11EC` | 1,386 B | 72.3% | capital ship |
| (unlabelled head of boss-death-c.o) | `$1756` | 530 B | 27.7% | unclassified |

By topic: capital ship 72%, unclassified 28%.

#### `BOSS_C_CODE` `$1000-$1524`, 1,317 B (build/boss.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `_boss_c_init` | `$1126` | 381 B | 28.9% | unclassified |
| `_boss_c_hit` | `$12A3` | 372 B | 28.2% | unclassified |
| `_boss_expose` | `$107A` | 172 B | 13.1% | unclassified |
| `_boss_c_tick` | `$149D` | 136 B | 10.3% | unclassified |
| `_boss_fire_next` | `$1417` | 134 B | 10.2% | player, input and weapons |
| `_boss_scale` | `$1035` | 69 B | 5.2% | unclassified |
| `_boss_bit_of` | `$1000` | 36 B | 2.7% | unclassified |
| `_boss_record_of` | `$1024` | 17 B | 1.3% | unclassified |

By topic: unclassified 90%, player, input and weapons 10%.

#### `BOSS_D_CODE` `$1900-$1F99`, 1,690 B (build/boss.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `laser_prepare` | `$1915` | 246 B | 14.6% | unclassified |
| `laser_publish` | `$1EA0` | 189 B | 11.2% | unclassified |
| `laser_frame` | `$1B80` | 167 B | 9.9% | unclassified |
| `laser_hostile_shots` | `$1DE6` | 155 B | 9.2% | Heavy, Raider and Interceptor |
| `laser_collide` | `$1D5A` | 84 B | 5.0% | unclassified |
| `laser_rearm` | `$1A0B` | 76 B | 4.5% | unclassified |
| `laser_place` | `$1C6E` | 76 B | 4.5% | unclassified |
| `laser_warn` | `$1C27` | 71 B | 4.2% | unclassified |
| `laser_cool` | `$1D1D` | 61 B | 3.6% | unclassified |
| `laser_first_shot` | `$1AB7` | 54 B | 3.2% | player, input and weapons |
| `laser_twin_off` | `$1A57` | 51 B | 3.0% | unclassified |
| `laser_off` | `$1CE1` | 46 B | 2.7% | unclassified |
| `b2_prepare` | `$1B02` | 41 B | 2.4% | unclassified |
| `boss_module_scored` | `$1F5D` | 40 B | 2.4% | frontend and HUD |
| `laser_begin` | `$1A8A` | 37 B | 2.2% | unclassified |
| `b2_take` | `$1B43` | 35 B | 2.1% | unclassified |
| `boss_band_measure` | `$1E81` | 31 B | 1.8% | unclassified |
| `laser_erase_step` | `$1DCA` | 28 B | 1.7% | unclassified |
| `boss_shot_admit` | `$1DAE` | 25 B | 1.5% | player, input and weapons |
| `b2_restore` | `$1B2B` | 24 B | 1.4% | unclassified |
| `b2_free` | `$1B66` | 22 B | 1.3% | unclassified |
| `boss_nozzle_operand` | `$1CBA` | 22 B | 1.3% | unclassified |
| `laser_tier` | `$1900` | 21 B | 1.2% | unclassified |
| `laser_exposed_module` | `$1AF0` | 18 B | 1.1% | unclassified |
| `laser_killed` | `$1CD0` | 17 B | 1.0% | unclassified |
| 8 smaller items | — | 53 B | 3.1% | — |

By topic: unclassified 84%, Heavy, Raider and Interceptor 9%, player, input and weapons 5%, frontend and HUD 2%.

#### `BOSS_CODE` `$6E0F-$75BB`, 1,965 B (build/boss.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `boss_draw_module` | `$7400` | 161 B | 8.2% | unclassified |
| `boss_enqueue` | `$72C1` | 140 B | 7.1% | unclassified |
| `boss_fire` | `$7131` | 126 B | 6.4% | player, input and weapons |
| `boss_rebuild_module` | `$7508` | 126 B | 6.4% | unclassified |
| `boss_ring_set` | `$71F7` | 120 B | 6.1% | display, PMG and raster |
| `boss_dli` | `$6EEF` | 111 B | 5.6% | display, PMG and raster |
| `boss_runs` | `$6E81` | 110 B | 5.6% | unclassified |
| `boss_hit` | `$706C` | 98 B | 5.0% | unclassified |
| `boss_motion` | `$6F9B` | 79 B | 4.0% | unclassified |
| `boss_update` | `$6FEA` | 78 B | 4.0% | unclassified |
| `boss_ring_rebase` | `$7282` | 63 B | 3.2% | display, PMG and raster |
| `boss_column_base` | `$74CA` | 62 B | 3.2% | unclassified |
| `boss_apply_pos` | `$6F5E` | 61 B | 3.1% | unclassified |
| `boss_open_looks` | `$70F7` | 58 B | 3.0% | unclassified |
| `boss_queue_draw` | `$734D` | 56 B | 2.8% | unclassified |
| `boss_nozzles` | `$7385` | 48 B | 2.4% | unclassified |
| `boss_frame_timers` | `$71AF` | 43 B | 2.2% | unclassified |
| `boss_death_read` | `$7038` | 38 B | 1.9% | unclassified |
| `boss_nozzle_darken` | `$73C8` | 38 B | 1.9% | unclassified |
| `boss_read_run` | `$6E53` | 36 B | 1.8% | unclassified |
| `boss_column_from` | `$74A7` | 35 B | 1.8% | unclassified |
| `boss_tick_sound` | `$71DA` | 29 B | 1.5% | music and audio |
| `boss_completion` | `$7586` | 21 B | 1.1% | unclassified |
| 32 smaller items | — | 228 B | 11.6% | — |

By topic: unclassified 74%, display, PMG and raster 16%, player, input and weapons 6%, music and audio 2%, frontend and HUD 1%, boot, loader and transport 1%.

#### `LANCE_CODE` `$B900-$BBF8`, 761 B (build/boss.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `lance_aim` | `$B948` | 221 B | 29.0% | unclassified |
| (unlabelled head of boss-lance-c.o) | `$BB52` | 167 B | 21.9% | unclassified |
| `torpedo_flight` | `$BA2B` | 89 B | 11.7% | Light enemies |
| `torpedo_arrive` | `$BA93` | 80 B | 10.5% | unclassified |
| `lance_meter` | `$B916` | 50 B | 6.6% | unclassified |
| `lance_indicate` | `$BAE3` | 41 B | 5.4% | unclassified |
| `lance_tick` | `$B900` | 22 B | 2.9% | unclassified |
| `torpedo_clear_p1` | `$BA84` | 15 B | 2.0% | unclassified |
| `lance_centre` | `$BB0C` | 15 B | 2.0% | unclassified |
| `boss_cell_at` | `$BB1B` | 14 B | 1.8% | unclassified |
| `lance_warn_dim` | `$BB34` | 14 B | 1.8% | unclassified |
| `lance_sound` | `$BB29` | 11 B | 1.4% | music and audio |
| `lance_shape` | `$BB42` | 8 B | 1.1% | unclassified |
| `lance_ramp` | `$BB4A` | 8 B | 1.1% | unclassified |
| 1 smaller item | — | 6 B | 0.8% | — |

By topic: unclassified 87%, Light enemies 12%, music and audio 1%.

#### `CONTENT_CODE` `$1181-$18B8`, 1,848 B (build/encounter-director.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `_m3_path_tick` | `$16E9` | 464 B | 25.1% | unclassified |
| `_cc2_world_row_tick` | `$1367` | 304 B | 16.5% | unclassified |
| `_enemy_c_heavy_visual_claim` | `$14F8` | 206 B | 11.1% | Heavy, Raider and Interceptor |
| `heavy_damage_stamp` | `$1181` | 187 B | 10.1% | Heavy, Raider and Interceptor |
| `_m3_admit` | `$161C` | 111 B | 6.0% | unclassified |
| `_cc2_heavy_tick` | `$1497` | 97 B | 5.2% | Heavy, Raider and Interceptor |
| `_cc2_enter` | `$1286` | 89 B | 4.8% | unclassified |
| `_cc2_request` | `$1316` | 81 B | 4.4% | unclassified |
| `_heavy_entry_ready` | `$1248` | 62 B | 3.4% | Heavy, Raider and Interceptor |
| `_m3_ready` | `$16AB` | 62 B | 3.4% | unclassified |
| `_cc2_advance` | `$12DF` | 55 B | 3.0% | unclassified |
| `_m3_reset` | `$15C6` | 42 B | 2.3% | unclassified |
| `_m3_target` | `$168B` | 32 B | 1.7% | unclassified |
| `_m3_escort` | `$1605` | 23 B | 1.2% | unclassified |
| `_m3_wave_arm` | `$15F0` | 21 B | 1.1% | Director, sectors and waves |
| 1 smaller item | — | 12 B | 0.6% | — |

By topic: unclassified 68%, Heavy, Raider and Interceptor 31%, Director, sectors and waves 1%.

#### `HYBRID_C_ARENA` `$7C72-$7EF5`, 644 B (build/encounter-director.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `_enemy_c_heavy_tick_original` | `$7DCE` | 296 B | 46.0% | Heavy, Raider and Interceptor |
| `_bomber_colour` | `$7D2D` | 125 B | 19.4% | Heavy, Raider and Interceptor |
| `_heavy_publish_profile` | `$7CEB` | 66 B | 10.2% | Heavy, Raider and Interceptor |
| `_sector_c_drain_clear` | `$7C87` | 48 B | 7.5% | Director, sectors and waves |
| `_bomber_may_fire` | `$7DAA` | 36 B | 5.6% | Heavy, Raider and Interceptor |
| `_enemy_c_heavy_breakup_claim` | `$7CB7` | 33 B | 5.1% | Heavy, Raider and Interceptor |
| `_director_c_arm_wave` | `$7C72` | 21 B | 3.3% | Director, sectors and waves |
| `_bomber_turn` | `$7CD8` | 19 B | 3.0% | Heavy, Raider and Interceptor |

By topic: Heavy, Raider and Interceptor 89%, Director, sectors and waves 11%.

#### `HYBRID_C_EXT` `$8CAD-$8F6A`, 702 B (build/encounter-director.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `_light_admit` | `$8E8A` | 225 B | 32.1% | Light enemies |
| `_lifecycle_c_init` | `$8CAD` | 165 B | 23.5% | Director, sectors and waves |
| `_light_pair_for_record` | `$8E0E` | 124 B | 17.7% | Light enemies |
| `_enemy_c_apply_pending_damage` | `$8D6A` | 105 B | 15.0% | Heavy, Raider and Interceptor |
| `_light_free_slot` | `$8DEC` | 34 B | 4.8% | Light enemies |
| `_enemy_c_retire_member` | `$8D52` | 24 B | 3.4% | Heavy, Raider and Interceptor |
| `_light_ceiling` | `$8DDE` | 14 B | 2.0% | Light enemies |
| `_enemy_c_recycle` | `$8DD3` | 11 B | 1.6% | Heavy, Raider and Interceptor |

By topic: Light enemies 57%, Director, sectors and waves 24%, Heavy, Raider and Interceptor 20%.

#### `HYBRID_C_WINDOW` `$AE00-$B43C`, 1,597 B (build/encounter-director.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `_light_tick_body` | `$B1E4` | 601 B | 37.6% | Light enemies |
| `_director_c_try_event` | `$AE21` | 180 B | 11.3% | Director, sectors and waves |
| `_enter_sector` | `$AF88` | 114 B | 7.1% | Director, sectors and waves |
| `_enemy_c_light_tick` | `$B031` | 85 B | 5.3% | Light enemies |
| `_enemy_c_light_wave` | `$B0F1` | 67 B | 4.2% | Light enemies |
| `_light_wave_step` | `$B1A1` | 67 B | 4.2% | Light enemies |
| `_enemy_c_light_hit` | `$B086` | 59 B | 3.7% | Light enemies |
| `_archetype_allowed` | `$AFFA` | 55 B | 3.4% | Heavy, Raider and Interceptor |
| `_compute_ceiling_row` | `$AF01` | 54 B | 3.4% | unclassified |
| `_encounter_light_admit` | `$B134` | 47 B | 2.9% | Light enemies |
| `_heavy_ceiling` | `$AF37` | 46 B | 2.9% | Heavy, Raider and Interceptor |
| `_director_c_light_ceiling` | `$AED5` | 44 B | 2.8% | Light enemies |
| (after _compute_wave_end) | `$AF65` | 35 B | 2.2% | Director, sectors and waves |
| `_light_live_count` | `$B0CF` | 34 B | 2.1% | Light enemies |
| `_director_c_release` | `$AE00` | 33 B | 2.1% | Director, sectors and waves |
| `_light_take_token` | `$B163` | 33 B | 2.1% | Light enemies |
| `_light_reload` | `$B184` | 29 B | 1.8% | Light enemies |
| 1 smaller item | — | 14 B | 0.9% | — |

By topic: Light enemies 68%, Director, sectors and waves 23%, Heavy, Raider and Interceptor 6%, unclassified 3%.

#### `L2` `$1900-$1EFF`, 1,536 B (build/l2.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of l2.o) | `$1900` | 1,536 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `LEVEL_SUMMARY` `$0500-$0BFF`, 1,792 B (build/level-summary.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `summary_draw_stats` | `$067B` | 123 B | 6.9% | level summary |
| `summary_start_game` | `$0509` | 121 B | 6.8% | level summary |
| `summary_art` | `$079D` | 120 B | 6.7% | level summary |
| `summary_write_save` | `$08C3` | 115 B | 6.4% | level summary |
| `summary_update_record` | `$0854` | 111 B | 6.2% | level summary |
| `summary_accuracy` | `$097E` | 85 B | 4.7% | level summary |
| (after summary_level_end) | `$059B` | 83 B | 4.6% | level summary |
| `summary_bonus` | `$0AB2` | 72 B | 4.0% | level summary |
| `summary_grade` | `$0A71` | 65 B | 3.6% | level summary |
| `summary_print` | `$073F` | 63 B | 3.5% | level summary |
| `summary_publish` | `$0647` | 52 B | 2.9% | level summary |
| `summary_draw_best` | `$06F6` | 51 B | 2.8% | level summary |
| `summary_read_record` | `$081F` | 50 B | 2.8% | level summary |
| `summary_time` | `$0A2E` | 39 B | 2.2% | level summary |
| `summary_own_disk` | `$0939` | 37 B | 2.1% | level summary |
| `summary_display_list` | `$0B58` | 36 B | 2.0% | level summary |
| `summary_dli` | `$0B1B` | 34 B | 1.9% | level summary |
| `summary_start_display_list` | `$0B82` | 33 B | 1.8% | level summary |
| `summary_ready` | `$05FA` | 31 B | 1.7% | level summary |
| `summary_divmod` | `$0A55` | 28 B | 1.6% | level summary |
| `summary_animate` | `$0B3D` | 27 B | 1.5% | level summary |
| `summary_two_digits` | `$077E` | 24 B | 1.3% | level summary |
| `summary_prepare` | `$0630` | 23 B | 1.3% | level summary |
| `summary_boss_restore` | `$09D8` | 23 B | 1.3% | level summary |
| `summary_row` | `$0729` | 22 B | 1.2% | level summary |
| `boss_restore_lo` | `$09EF` | 21 B | 1.2% | unclassified |
| `boss_restore_hi` | `$0A04` | 21 B | 1.2% | unclassified |
| `boss_restore_value` | `$0A19` | 21 B | 1.2% | unclassified |
| `summary_record_slot` | `$095E` | 18 B | 1.0% | level summary |
| `summary_load_l2` | `$0BE9` | 18 B | 1.0% | level summary |
| 42 smaller items | — | 225 B | 12.6% | — |

By topic: level summary 96%, unclassified 4%.

#### `LIGHT_KERNEL` `$3643-$3978`, 822 B (build/light-kernel.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `light_publish` | `$36DC` | 288 B | 35.0% | Light enemies |
| `light_update` | `$37FC` | 258 B | 31.4% | Light enemies |
| `light_cell_resolve` | `$3917` | 98 B | 11.9% | Light enemies |
| `light_shot` | `$3676` | 76 B | 9.2% | Light enemies |
| `capital_vector_table` | `$3652` | 36 B | 4.4% | capital ship |
| `region_site_hit` | `$36C2` | 26 B | 3.2% | unclassified |
| `region_site_look` | `$38FE` | 16 B | 1.9% | unclassified |
| `light_kernel_vectors` | `$3643` | 15 B | 1.8% | Light enemies |
| 2 smaller items | — | 9 B | 1.1% | — |

By topic: Light enemies 90%, unclassified 5%, capital ship 4%.

#### `REGION_RUN` `$0C00-$10EF`, 1,264 B (build/region-run-l10.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l10.o) | `$0C00` | 1,264 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$115B`, 1,372 B (build/region-run-l11.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l11.o) | `$0C00` | 1,372 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$1084`, 1,157 B (build/region-run-l12.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l12.o) | `$0C00` | 1,157 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$1084`, 1,157 B (build/region-run-l2.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l2.o) | `$0C00` | 1,157 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$10E5`, 1,254 B (build/region-run-l3.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l3.o) | `$0C00` | 1,254 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$10EA`, 1,259 B (build/region-run-l4.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l4.o) | `$0C00` | 1,259 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$116F`, 1,392 B (build/region-run-l5.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l5.o) | `$0C00` | 1,392 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$1158`, 1,369 B (build/region-run-l6.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l6.o) | `$0C00` | 1,369 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$115A`, 1,371 B (build/region-run-l7.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l7.o) | `$0C00` | 1,371 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$115B`, 1,372 B (build/region-run-l8.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l8.o) | `$0C00` | 1,372 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `REGION_RUN` `$0C00-$10F9`, 1,274 B (build/region-run-l9.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| (unlabelled head of region-run-l9.o) | `$0C00` | 1,274 B | 100.0% | unclassified |

By topic: unclassified 100%.

#### `SECTOR_READER` `$A000-$A5F7`, 1,528 B (build/sector-reader.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `sector_reader_load` | `$A14E` | 98 B | 6.4% | boot, loader and transport |
| `sector_reader_read_sectors` | `$A1B1` | 96 B | 6.3% | boot, loader and transport |
| `overlay_directory` | `$A59A` | 70 B | 4.6% | boot, loader and transport |
| `sector_reader_failure_screen` | `$A0D0` | 56 B | 3.7% | boot, loader and transport |
| `sector_reader_receive_byte` | `$A2E1` | 54 B | 3.5% | boot, loader and transport |
| `sector_reader_lookup` | `$A483` | 49 B | 3.2% | boot, loader and transport |
| `sector_reader_read_run_inline` | `$A11E` | 48 B | 3.1% | boot, loader and transport |
| `sector_reader_directory` | `$A56A` | 48 B | 3.1% | boot, loader and transport |
| `sector_reader_publish_screen` | `$A0A5` | 43 B | 2.8% | boot, loader and transport |
| `sector_reader_read_sector` | `$A21F` | 41 B | 2.7% | boot, loader and transport |
| `failure_reasons` | `$A540` | 40 B | 2.6% | boot, loader and transport |
| `stats_scan` | `$A387` | 39 B | 2.6% | level summary |
| `sector_reader_build_frame` | `$A45C` | 39 B | 2.6% | boot, loader and transport |
| `sector_reader_settle` | `$A423` | 38 B | 2.5% | boot, loader and transport |
| `stats_capital_frame` | `$A363` | 36 B | 2.4% | level summary |
| `sector_reader_pokey_setup` | `$A3ED` | 35 B | 2.3% | boot, loader and transport |
| `sector_reader_resident_hit` | `$A4B4` | 33 B | 2.2% | boot, loader and transport |
| `sector_reader_start_gameplay` | `$A01E` | 31 B | 2.0% | boot, loader and transport |
| `sector_reader_vectors` | `$A000` | 30 B | 2.0% | boot, loader and transport |
| (after sector_reader_level_end) | `$A04D` | 28 B | 1.8% | boot, loader and transport |
| `sector_reader_restore_capital` | `$A088` | 25 B | 1.6% | capital ship |
| `sr_engaging_record` | `$A527` | 25 B | 1.6% | unclassified |
| `sector_reader_ensure_summary` | `$A069` | 24 B | 1.6% | level summary |
| `failure_reason_slot` | `$A4FD` | 24 B | 1.6% | boot, loader and transport |
| `sector_reader_rx_loop` | `$A255` | 23 B | 1.5% | boot, loader and transport |
| `sector_reader_send_command` | `$A286` | 23 B | 1.5% | boot, loader and transport |
| `attract_sio_tick_first` | `$A328` | 22 B | 1.4% | boot, loader and transport |
| `sector_reader_tx_byte` | `$A2C5` | 21 B | 1.4% | boot, loader and transport |
| `failure_records` | `$A4E8` | 21 B | 1.4% | boot, loader and transport |
| (after sector_reader_tx_loop_end) | `$A2AA` | 20 B | 1.3% | boot, loader and transport |
| `sector_reader_frame_tick` | `$A34A` | 19 B | 1.2% | boot, loader and transport |
| `sector_reader_begin_receive` | `$A410` | 19 B | 1.2% | boot, loader and transport |
| `sector_reader_validate` | `$A4D5` | 19 B | 1.2% | boot, loader and transport |
| `sector_reader_quiesce` | `$A449` | 18 B | 1.2% | boot, loader and transport |
| `title_record` | `$A515` | 18 B | 1.2% | frontend and HUD |
| `sector_reader_wait_for_fire` | `$A108` | 17 B | 1.1% | player, input and weapons |
| `sector_reader_wait_serial` | `$A317` | 17 B | 1.1% | boot, loader and transport |
| `sector_reader_blank` | `$A03D` | 16 B | 1.0% | boot, loader and transport |
| 31 smaller items | — | 205 B | 13.4% | — |

By topic: boot, loader and transport 85%, level summary 10%, unclassified 2%, capital ship 2%, frontend and HUD 1%, player, input and weapons 1%.

#### `MENU_OVERLAY` `$0C00-$1117`, 1,304 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `frontend_h31_extended_glyphs` | `$1098` | 128 B | 9.8% | frontend and HUD |
| `frontend_screen_records` / `main_menu_screen_data` | `$0F3F` | 90 B | 6.9% | frontend and HUD |
| `game_over_screen_data` | `$1030` | 68 B | 5.2% | frontend and HUD |
| `main_menu_display_list` | `$0E33` | 62 B | 4.8% | frontend and HUD |
| `top_scores_display_list` | `$0ED8` | 60 B | 4.6% | frontend and HUD |
| `music_macro_page` | `$0C2B` | 51 B | 3.9% | music and audio |
| `ended_screen_data` | `$1001` | 47 B | 3.6% | frontend and HUD |
| `options_display_list` | `$0EAA` | 46 B | 3.5% | frontend and HUD |
| `music_data_start` / `music_pitches` | `$0C00` | 43 B | 3.3% | music and audio |
| `game_over_display_list` | `$0F14` | 43 B | 3.3% | frontend and HUD |
| `top_scores_screen_data` | `$0FBF` | 41 B | 3.1% | frontend and HUD |
| `options_screen_data` | `$0F99` | 38 B | 2.9% | frontend and HUD |
| `music_sequence` | `$0C7A` | 32 B | 2.5% | music and audio |
| `exit_screen_data` | `$0FE8` | 25 B | 1.9% | frontend and HUD |
| `music_column_lo` | `$0C9A` | 20 B | 1.5% | music and audio |
| `music_column_hi` | `$0CAE` | 20 B | 1.5% | music and audio |
| `top_score_row_template` | `$1084` | 20 B | 1.5% | frontend and HUD |
| `options_persistent_tables_start` / `difficulty_value_table` | `$0E74` | 18 B | 1.4% | frontend and HUD |
| `music_column_0` | `$0CC2` | 16 B | 1.2% | music and audio |
| `music_column_1` | `$0CD2` | 16 B | 1.2% | music and audio |
| `music_column_2` | `$0CE2` | 16 B | 1.2% | music and audio |
| `music_column_3` | `$0CF2` | 16 B | 1.2% | music and audio |
| `music_column_4` | `$0D02` | 16 B | 1.2% | music and audio |
| `music_column_5` | `$0D12` | 16 B | 1.2% | music and audio |
| `music_column_6` | `$0D22` | 16 B | 1.2% | music and audio |
| `music_column_7` | `$0D32` | 16 B | 1.2% | music and audio |
| `music_column_8` | `$0D42` | 16 B | 1.2% | music and audio |
| `music_column_9` | `$0D52` | 16 B | 1.2% | music and audio |
| `music_column_10` | `$0D62` | 16 B | 1.2% | music and audio |
| `music_column_11` | `$0D72` | 16 B | 1.2% | music and audio |
| `music_column_12` | `$0D82` | 16 B | 1.2% | music and audio |
| `music_column_13` | `$0D92` | 16 B | 1.2% | music and audio |
| `music_column_14` | `$0DA2` | 16 B | 1.2% | music and audio |
| `music_column_15` | `$0DB2` | 16 B | 1.2% | music and audio |
| `music_column_16` | `$0DC2` | 16 B | 1.2% | music and audio |
| `music_column_17` | `$0DD2` | 16 B | 1.2% | music and audio |
| `music_column_18` | `$0DE2` | 16 B | 1.2% | music and audio |
| `music_column_19` | `$0DF2` | 16 B | 1.2% | music and audio |
| `menu_star_screen_low` | `$0E02` | 16 B | 1.2% | starfield |
| `menu_star_glyph` | `$0E12` | 16 B | 1.2% | starfield |
| `frontend_marker_positions` | `$1074` | 16 B | 1.2% | frontend and HUD |
| 11 smaller items | — | 84 B | 6.4% | — |

By topic: frontend and HUD 56%, music and audio 41%, starfield 4%.

#### `MENU_CODE` `$1180-$1751`, 1,490 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `draw_top_score_rows` | `$14FA` | 113 B | 7.6% | frontend and HUD |
| `draw_options_labels` | `$141F` | 108 B | 7.2% | frontend and HUD |
| `handle_options_input_resident` | `$121C` | 93 B | 6.2% | frontend and HUD |
| `music_voice_frame` | `$1674` | 72 B | 4.8% | music and audio |
| `menu_star_tick` | `$16CB` | 70 B | 4.7% | starfield |
| `music_apply_token` | `$160C` | 57 B | 3.8% | music and audio |
| `handle_main_menu_input` | `$11E1` | 56 B | 3.8% | frontend and HUD |
| `music_tick` | `$1588` | 52 B | 3.5% | music and audio |
| `draw_top_scores_structure` | `$13F2` | 45 B | 3.0% | frontend and HUD |
| `draw_main_menu_scene` | `$138B` | 42 B | 2.8% | frontend and HUD |
| `draw_menu_game_music_value` | `$14B7` | 41 B | 2.8% | music and audio |
| `draw_sound_value` | `$148F` | 40 B | 2.7% | music and audio |
| `handle_exit_input` | `$1282` | 38 B | 2.6% | frontend and HUD |
| `enter_exited_state` | `$12E3` | 38 B | 2.6% | frontend and HUD |
| `render_menu_state` | `$1365` | 38 B | 2.6% | frontend and HUD |
| `frontend_input_poll` | `$1199` | 37 B | 2.5% | frontend and HUD |
| `music_render_row` | `$15E7` | 37 B | 2.5% | music and audio |
| `dispatch_frontend_input` | `$11BE` | 35 B | 2.3% | frontend and HUD |
| `music_load_bar` | `$15C5` | 34 B | 2.3% | music and audio |
| `draw_options_structure` | `$13C3` | 33 B | 2.2% | frontend and HUD |
| `draw_menu_stars` | `$1725` | 32 B | 2.1% | starfield |
| `music_start_menu` | `$156B` | 29 B | 1.9% | music and audio |
| `draw_difficulty_value` | `$14E0` | 26 B | 1.7% | frontend and HUD |
| `frontend_loop` | `$1180` | 25 B | 1.7% | frontend and HUD |
| `music_voice_drum` | `$165C` | 24 B | 1.6% | music and audio |
| `select_menu_main` | `$1318` | 23 B | 1.5% | frontend and HUD |
| `select_menu_options` | `$132F` | 23 B | 1.5% | frontend and HUD |
| `build_menu_star_glyphs` | `$1711` | 20 B | 1.3% | starfield |
| `frontend_hint_dli` | `$1353` | 18 B | 1.2% | frontend and HUD |
| `select_menu_display` | `$1309` | 15 B | 1.0% | frontend and HUD |
| 19 smaller items | — | 176 B | 11.8% | — |

By topic: frontend and HUD 60%, music and audio 29%, starfield 9%, capital ship 1%.

#### `CODE` `$2000-$316F`, 4,464 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `start_gameplay` | `$2664` | 193 B | 4.3% | unclassified |
| `render_transient_effect_overlays` | `$305A` | 173 B | 3.9% | debris and effects |
| `update_sound` | `$2E87` | 152 B | 3.4% | music and audio |
| `c1_free_frontend_loop` | `$21F7` | 141 B | 3.2% | frontend and HUD |
| `read_input` | `$29BA` | 132 B | 3.0% | player, input and weapons |
| `c1_free_draw_top_score_rows` | `$25F3` | 107 B | 2.4% | frontend and HUD |
| `update_transient_effects` | `$2FD9` | 102 B | 2.3% | debris and effects |
| `update_fighter_projectiles` | `$2B59` | 99 B | 2.2% | player, input and weapons |
| `update_enemy_slot_motion_loaded` | `$2DAB` | 95 B | 2.1% | Heavy, Raider and Interceptor |
| `enter_frontend_state` | `$230D` | 90 B | 2.0% | frontend and HUD |
| `spawn_breakup_effects_at` | `$2F7F` | 86 B | 1.9% | debris and effects |
| `player_fighter_projectile_hits_enemy` | `$2BFE` | 85 B | 1.9% | Heavy, Raider and Interceptor |
| `update_frontend_marker` | `$24FE` | 76 B | 1.7% | frontend and HUD |
| `copy_frontend_charset` | `$28DA` | 74 B | 1.7% | frontend and HUD |
| `init_state` | `$27E9` | 73 B | 1.6% | unclassified |
| `init_screen` | `$2973` | 71 B | 1.6% | unclassified |
| `broadside_unpack_command` | `$205C` | 69 B | 1.5% | capital ship |
| `profile_interceptor_projectile_update_begin` | `$2BBC` | 66 B | 1.5% | Heavy, Raider and Interceptor |
| `unpack_capital_hull_map` | `$289A` | 64 B | 1.4% | capital ship |
| `c1_free_select_frontend_display` | `$23CE` | 63 B | 1.4% | frontend and HUD |
| `encode_frontend_character` | `$24B5` | 62 B | 1.4% | frontend and HUD |
| `stage_boot_stream_record` | `$210A` | 52 B | 1.2% | boot, loader and transport |
| `c1_free_handle_top_scores_input` | `$228A` | 52 B | 1.2% | frontend and HUD |
| `show_loader` | `$2774` | 52 B | 1.2% | boot, loader and transport |
| `unpack_capital_hull_maps` | `$2867` | 51 B | 1.1% | capital ship |
| `render_frontend_state` | `$2439` | 49 B | 1.1% | frontend and HUD |
| `unpack_loader_bitmap` | `$27B8` | 49 B | 1.1% | boot, loader and transport |
| `allocate_player_fighter_projectile_at_slot` | `$2CFF` | 48 B | 1.1% | player, input and weapons |
| `init_playfield_row_table` | `$2946` | 45 B | 1.0% | display, PMG and raster |
| 144 smaller items | — | 1,993 B | 44.6% | — |

By topic: frontend and HUD 25%, player, input and weapons 18%, unclassified 11%, debris and effects 11%, Heavy, Raider and Interceptor 10%, music and audio 8%, boot, loader and transport 6%, capital ship 6%, display, PMG and raster 2%, starfield 2%, Director, sectors and waves 2%, padding and slack 0%, pickups and boosters 0%.

#### `BOOT_STAGE2` `$21C1-$27B3`, 1,523 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `boot_stage2_validate_manifest` | `$237B` | 270 B | 17.7% | boot, loader and transport |
| `boot_stage2_validate_record` | `$2489` | 245 B | 16.1% | boot, loader and transport |
| `boot_chunk_manifest` | `$26F6` | 190 B | 12.5% | boot, loader and transport |
| `boot_stage2_crc16` | `$2640` | 118 B | 7.7% | boot, loader and transport |
| `stage2_read_sector` | `$225E` | 89 B | 5.8% | boot, loader and transport |
| `l1_stage2_hold_validate_start` | `$257E` | 74 B | 4.9% | boot, loader and transport |
| `copy_boot_stream_backward` | `$21C1` | 66 B | 4.3% | boot, loader and transport |
| `stage2_load_chunk` | `$2223` | 59 B | 3.9% | boot, loader and transport |
| `stage2_validate_record_broad` | `$25F4` | 54 B | 3.5% | capital ship |
| `stage2_validate_record_extension` | `$25C8` | 41 B | 2.7% | boot, loader and transport |
| `l1_stage2_hold_copy_start` | `$22B7` | 40 B | 2.6% | boot, loader and transport |
| `stage2_publish_raw` | `$232C` | 32 B | 2.1% | boot, loader and transport |
| `stage2_publish_normal` | `$22DF` | 29 B | 1.9% | boot, loader and transport |
| `stage2_chunk_published` | `$234C` | 29 B | 1.9% | boot, loader and transport |
| (after layout_d_expected_end_path_end) | `$2310` | 28 B | 1.8% | unclassified |
| `stage2_validate_record_staging` | `$262A` | 22 B | 1.4% | boot, loader and transport |
| `layout_d_expected_end_path` | `$22FC` | 20 B | 1.3% | unclassified |
| `boot_stage2_atr_entry` | `$2203` | 18 B | 1.2% | boot, loader and transport |
| `boot_stage2_error` | `$26D6` | 17 B | 1.1% | boot, loader and transport |
| `stage2_crc_table_lo` | `$26B6` | 16 B | 1.1% | boot, loader and transport |
| `stage2_crc_table_hi` | `$26C6` | 16 B | 1.1% | boot, loader and transport |
| 20 smaller items | — | 50 B | 3.3% | — |

By topic: boot, loader and transport 93%, capital ship 4%, unclassified 3%.

#### `RODATA` `$3170-$3E0F`, 3,232 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `loader_bitmap_lzss` / `erase_fighter_projectile_overlays_with_light` | `$3643` | 1,911 B | 59.1% | Light enemies |
| `frontend_glyph_source` / `frontend_glyph_rows` | `$34E5` | 301 B | 9.3% | frontend and HUD |
| (after charset_fixed_frontend_end) | `$3295` | 248 B | 7.7% | frontend and HUD |
| `capital_hull_glyphs` | `$33ED` | 248 B | 7.7% | capital ship |
| `charset_data` | `$3215` | 128 B | 4.0% | display, PMG and raster |
| (after loader_bitmap_lzss_end) | `$3DBA` | 86 B | 2.7% | boot, loader and transport |
| `shared_fighter_explosion_masks` | `$31BF` | 48 B | 1.5% | debris and effects |
| `player_fighter_projectile_glyph_head` | `$338D` | 40 B | 1.2% | player, input and weapons |
| `loader_display_list_lzss` | `$33B5` | 35 B | 1.1% | boot, loader and transport |
| 20 smaller items | — | 187 B | 5.8% | — |

By topic: Light enemies 59%, frontend and HUD 19%, capital ship 9%, display, PMG and raster 4%, boot, loader and transport 4%, player, input and weapons 3%, debris and effects 2%, music and audio 0%, unclassified 0%, padding and slack 0%.

#### `STARFIELD` `$54E4-$5A6D`, 1,418 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `c1_free_music_tick` | `$5950` | 216 B | 15.2% | music and audio |
| `render_dynamic_near_star_overlays` | `$57FB` | 195 B | 13.8% | starfield |
| `reset_enemy` | `$54FE` | 86 B | 6.1% | Heavy, Raider and Interceptor |
| `resolve_enemy_damage` | `$5585` | 81 B | 5.7% | Heavy, Raider and Interceptor |
| `l2_rate_selection_start` | `$564E` | 69 B | 4.9% | unclassified |
| `scroll_world_columns` | `$56AB` | 50 B | 3.5% | display, PMG and raster |
| `update_score_display` | `$5606` | 48 B | 3.4% | frontend and HUD |
| `draw_top_score_initials` | `$55D9` | 45 B | 3.2% | frontend and HUD |
| `near_star_step_load` | `$577C` | 41 B | 2.9% | starfield |
| `init_starfield_state` | `$5738` | 37 B | 2.6% | starfield |
| `publish_player_thrust` | `$57A5` | 37 B | 2.6% | player, input and weapons |
| `region_hooks_restore` | `$5920` | 31 B | 2.2% | unclassified |
| `rotate_playfield_rows` | `$56EF` | 30 B | 2.1% | display, PMG and raster |
| `erase_dynamic_near_star_overlays` | `$57CA` | 28 B | 2.0% | starfield |
| `rotate_playfield_table_shift` | `$570D` | 25 B | 1.8% | display, PMG and raster |
| `set_gameplay_row_ptr` | `$54E4` | 24 B | 1.7% | unclassified |
| `update_starfield` | `$5636` | 24 B | 1.7% | starfield |
| `starfield_layout_d2_cadence_pad` / `advance_starfield_layers` | `$5693` | 24 B | 1.7% | starfield |
| `c1_free_music_start_menu` | `$58D0` | 23 B | 1.6% | music and audio |
| `handle_collisions` | `$5554` | 20 B | 1.4% | unclassified |
| `weapon_pickup_release_active_mask` | `$5A40` | 20 B | 1.4% | player, input and weapons |
| `world_boundary_shift_compat_pad` / `init_playfield_display_lists` | `$56DD` | 18 B | 1.3% | padding and slack |
| (after rotate_playfield_table_shift_end) | `$5726` | 18 B | 1.3% | display, PMG and raster |
| `profile_after_fighter_projectile_update` | `$5568` | 17 B | 1.2% | player, input and weapons |
| 29 smaller items | — | 211 B | 14.9% | — |

By topic: starfield 29%, music and audio 18%, unclassified 16%, Heavy, Raider and Interceptor 13%, frontend and HUD 9%, display, PMG and raster 9%, player, input and weapons 5%, padding and slack 1%, capital ship 0%.

#### `BROADSIDE` `$5E10-$780E`, 6,655 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `schedule_broadside` | `$6EDF` | 337 B | 5.1% | capital ship |
| `update_broadside` / `capital_slot_a` | `$6DE8` | 247 B | 3.7% | capital ship |
| `draw_hull_row` | `$6730` | 191 B | 2.9% | capital ship |
| `render_capital_explosion` | `$7372` | 165 B | 2.5% | capital ship |
| `allied_hull_packed_map` | `$67FB` | 160 B | 2.4% | capital ship |
| `init_broadside` | `$6BBA` | 145 B | 2.2% | capital ship |
| (after capital_slot_a_end) | `$75E8` | 127 B | 1.9% | capital ship |
| `broadside_hits_opposite_hull` | `$74A5` | 126 B | 1.9% | capital ship |
| `update_interceptor_soft_pursuit` | `$63F6` | 115 B | 1.7% | Heavy, Raider and Interceptor |
| `scroll_broadside_scene` | `$708B` | 115 B | 1.7% | capital ship |
| `handle_player_hull_contact` | `$757A` | 110 B | 1.7% | capital ship |
| `render_shared_fighter_explosions` | `$629E` | 105 B | 1.6% | debris and effects |
| `allied_sector_module_sources` | `$6917` | 96 B | 1.4% | Director, sectors and waves |
| `enemy_sector_module_sources` | `$6977` | 96 B | 1.4% | Heavy, Raider and Interceptor |
| `render_broadside_warning` | `$7030` | 91 B | 1.4% | capital ship |
| `resume_gameplay_audio` | `$60A7` | 89 B | 1.3% | music and audio |
| `apply_player_damage` | `$6CF2` | 89 B | 1.3% | player, input and weapons |
| `visible_hull_sector_row` | `$7523` | 87 B | 1.3% | capital ship |
| `advance_tracked_muzzles` | `$6563` | 85 B | 1.3% | capital ship |
| `begin_capital_hull_explosion` | `$7252` | 85 B | 1.3% | capital ship |
| `capital_shell_hits_enemy` | `$7438` | 85 B | 1.3% | capital ship |
| `update_enemy` | `$6314` | 80 B | 1.2% | Heavy, Raider and Interceptor |
| `player_contacts_enemy` | `$64E7` | 80 B | 1.2% | Heavy, Raider and Interceptor |
| `track_top_muzzles` | `$65B8` | 79 B | 1.2% | capital ship |
| `copy_hud_charset` | `$619C` | 76 B | 1.1% | frontend and HUD |
| `restore_capital_explosion` | `$7317` | 72 B | 1.1% | capital ship |
| `draw_enemy_member` | `$6385` | 71 B | 1.1% | Heavy, Raider and Interceptor |
| `pause_screen_data` | `$6B4C` | 68 B | 1.0% | frontend and HUD |
| 181 smaller items | — | 3,383 B | 50.8% | — |

By topic: capital ship 53%, frontend and HUD 14%, Heavy, Raider and Interceptor 13%, player, input and weapons 5%, Director, sectors and waves 4%, unclassified 3%, music and audio 3%, debris and effects 3%, display, PMG and raster 2%, starfield 1%, pickups and boosters 0%, padding and slack 0%.

#### `PICKUP_CODE` `$8776-$8B65`, 1,008 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `turret_layout_pickup_compat_pad` / `capital_shell_collision_flags_shared` | `$88D5` | 129 B | 12.8% | padding and slack |
| `update_enemy_weapon_runtime` / `update_enemy_weapon` | `$8776` | 124 B | 12.3% | Heavy, Raider and Interceptor |
| `allocate_interceptor_projectile` | `$87F2` | 92 B | 9.1% | Heavy, Raider and Interceptor |
| `heavy_spawn_breakup` | `$8A9B` | 87 B | 8.6% | Heavy, Raider and Interceptor |
| `resolve_effect_backing_below_transient_effect_regular` | `$8A22` | 51 B | 5.1% | debris and effects |
| `select_enemy_weapon_member` | `$884E` | 50 B | 5.0% | Heavy, Raider and Interceptor |
| `render_fighter_pickup_pmg` | `$8994` | 45 B | 4.5% | pickups and boosters |
| `boss_enter_head` | `$8B2C` | 43 B | 4.3% | unclassified |
| `resolve_effect_pairshot_candidate` | `$89E8` | 40 B | 4.0% | player, input and weapons |
| `interceptor_admission_update` | `$8A5E` | 40 B | 4.0% | Heavy, Raider and Interceptor |
| `resolve_effect_backing_below_player_pairshot` | `$89C1` | 31 B | 3.1% | player, input and weapons |
| `region_hooks` / `region_look_hook` | `$888D` | 27 B | 2.7% | unclassified |
| `debris_shot_reward` | `$8B09` | 25 B | 2.5% | player, input and weapons |
| `region_tick_hook` | `$88A8` | 24 B | 2.4% | unclassified |
| `clear_fighter_pickup_pmg` | `$8972` | 23 B | 2.3% | pickups and boosters |
| `heavy_breakup_offsets` | `$8AF5` | 20 B | 2.0% | Heavy, Raider and Interceptor |
| `region_add_score` | `$88C0` | 15 B | 1.5% | frontend and HUD |
| `broadside_glue_accounting_pad` / `update_fighter_pickup_pmg` | `$8963` | 15 B | 1.5% | capital ship |
| `set_broadside_slot_quad` | `$8956` | 13 B | 1.3% | capital ship |
| `publish_fighter_pickup_pmg` | `$8989` | 11 B | 1.1% | pickups and boosters |
| 19 smaller items | — | 103 B | 10.2% | — |

By topic: Heavy, Raider and Interceptor 44%, padding and slack 13%, player, input and weapons 12%, unclassified 10%, pickups and boosters 9%, debris and effects 5%, capital ship 4%, frontend and HUD 1%, starfield 1%, Director, sectors and waves 1%.

#### `ENTITY_CODE` `$9100-$9D5B`, 3,164 B (build/void-strike-65.map)

| Item | Address | Size | Share | Topic |
| --- | --- | ---: | ---: | --- |
| `profile_after_pickup_booster_update` | `$9686` | 154 B | 4.9% | pickups and boosters |
| `c1_free_menu_draws` | `$9100` | 148 B | 4.7% | frontend and HUD |
| `c1_free_draw_options_labels` | `$91CA` | 145 B | 4.6% | frontend and HUD |
| `finish_startup_after_loader` | `$9BC1` | 133 B | 4.2% | boot, loader and transport |
| `render_interactive_entity_overlays` | `$99EC` | 128 B | 4.0% | debris and effects |
| (after c1_free_build_menu_star_glyphs_end) | `$93FE` | 122 B | 3.9% | starfield |
| `shift_top_score` | `$9523` | 116 B | 3.7% | frontend and HUD |
| `compose_player_fighter_projectile_glyph` | `$9C46` | 110 B | 3.5% | player, input and weapons |
| `entity_spawn_debris` | `$98A6` | 104 B | 3.3% | debris and effects |
| `weapon_pickup_collect_booster` | `$9775` | 77 B | 2.4% | player, input and weapons |
| `erase_transient_effect_overlays` | `$95FB` | 75 B | 2.4% | debris and effects |
| `scroll_hull_columns_advance_scene` | `$933A` | 67 B | 2.1% | capital ship |
| `commit_prepared_hull_row` | `$938A` | 64 B | 2.0% | capital ship |
| `entity_debris_glyph` | `$9B71` | 64 B | 2.0% | debris and effects |
| (after main_loop_resync_end) | `$9B25` | 60 B | 1.9% | unclassified |
| `draw_game_over_structure` | `$9194` | 54 B | 1.7% | frontend and HUD |
| `update_weapon_pickup_active` | `$9720` | 54 B | 1.7% | player, input and weapons |
| `update_shield_booster_hud` | `$9A98` | 54 B | 1.7% | frontend and HUD |
| `prepare_hull_cells` | `$94CB` | 53 B | 1.7% | capital ship |
| `c1_free_build_menu_star_glyphs` | `$93CA` | 52 B | 1.6% | starfield |
| `entity_player_fighter_projectile_target` | `$9923` | 48 B | 1.5% | player, input and weapons |
| `begin_enemy_fighter_explosion_body` | `$9CE1` | 48 B | 1.5% | Heavy, Raider and Interceptor |
| `publish_light_record` | `$9AE1` | 45 B | 1.4% | Light enemies |
| `erase_interactive_entity_overlays` | `$9646` | 42 B | 1.3% | debris and effects |
| `weapon_pickup_spawn_capsule_at` | `$9827` | 40 B | 1.3% | player, input and weapons |
| `region_site_shot` | `$92BB` | 36 B | 1.1% | player, input and weapons |
| `unpack_weapon_pickup_phase_runtime` | `$95CE` | 36 B | 1.1% | player, input and weapons |
| `entity_despawn_debris` | `$99C0` | 35 B | 1.1% | debris and effects |
| `frontend_text_display_list` | `$9597` | 32 B | 1.0% | frontend and HUD |
| `weapon_pickup_rapid_tick` | `$97CF` | 32 B | 1.0% | player, input and weapons |
| 87 smaller items | — | 936 B | 29.6% | — |

By topic: player, input and weapons 24%, debris and effects 20%, frontend and HUD 19%, capital ship 11%, pickups and boosters 7%, starfield 5%, boot, loader and transport 5%, unclassified 3%, Light enemies 3%, Heavy, Raider and Interceptor 2%, level summary 0%.

### Segment names against their contents

| Segment | Size | Name promises | Share of those topics | Dominant topic | Verdict |
| --- | ---: | --- | ---: | --- | --- |
| `ATTRACT` | 627 B | placement name | — | unclassified (89%) | not judged |
| `DEATH_CODE` | 1,916 B | placement name | — | capital ship (72%) | not judged |
| `BOSS_C_CODE` | 1,317 B | placement name | — | unclassified (90%) | not judged |
| `BOSS_D_CODE` | 1,690 B | placement name | — | unclassified (84%) | not judged |
| `BOSS_CODE` | 1,965 B | placement name | — | unclassified (74%) | not judged |
| `LANCE_CODE` | 761 B | placement name | — | unclassified (87%) | not judged |
| `CONTENT_CODE` | 1,848 B | placement name | — | unclassified (68%) | not judged |
| `HYBRID_C_ARENA` | 644 B | placement name | — | Heavy, Raider and Interceptor (89%) | not judged |
| `HYBRID_C_EXT` | 702 B | placement name | — | Light enemies (57%) | not judged |
| `HYBRID_C_WINDOW` | 1,597 B | placement name | — | Light enemies (68%) | not judged |
| `L2` | 1,536 B | placement name | — | unclassified (100%) | not judged |
| `LEVEL_SUMMARY` | 1,792 B | level summary | 96% | level summary (96%) | fits |
| `LIGHT_KERNEL` | 822 B | Light enemies | 90% | Light enemies (90%) | fits |
| `REGION_RUN` | 1,264 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,372 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,157 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,157 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,254 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,259 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,392 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,369 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,371 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,372 B | placement name | — | unclassified (100%) | not judged |
| `REGION_RUN` | 1,274 B | placement name | — | unclassified (100%) | not judged |
| `SECTOR_READER` | 1,528 B | boot, loader and transport, Director, sectors and waves | 85% | boot, loader and transport (85%) | fits |
| `MENU_OVERLAY` | 1,304 B | placement name | — | frontend and HUD (56%) | not judged |
| `MENU_CODE` | 1,490 B | placement name | — | frontend and HUD (60%) | not judged |
| `CODE` | 4,464 B | placement name | — | frontend and HUD (25%) | not judged |
| `BOOT_STAGE2` | 1,523 B | boot, loader and transport | 93% | boot, loader and transport (93%) | fits |
| `RODATA` | 3,232 B | placement name | — | Light enemies (59%) | not judged |
| `STARFIELD` | 1,418 B | starfield | 29% | starfield (29%) | **misleading name** |
| `BROADSIDE` | 6,655 B | capital ship | 53% | capital ship (53%) | fits |
| `PICKUP_CODE` | 1,008 B | pickups and boosters | 9% | Heavy, Raider and Interceptor (44%) | **misleading name** |
| `ENTITY_CODE` | 3,164 B | debris and effects, pickups and boosters, player, input and weapons | 51% | player, input and weapons (24%) | fits |

Nothing is renamed by this report; a rename is a source change with its own session.

<!-- END GENERATED MEMORY MAP -->

### Frame-peak split — unchanged reservations (2026-10-27)

The pre-wait statistics split changes operands only: MAIN Light remains
1,196/1,213 B (17 free), Reader 1,529/1,536 B (7 free). Four descending
30-byte C lookup-clear stripes grow `_l2_c_enter` by 10 B and consume 10 B
of existing alignment padding before the warning routine (22 → 12 B).
`_l2_brake_tick` moves `$1C85` → `$1C8F` with no added branch page crossing;
warning, following hot routines, tables, L2 state and segment bounds stay put.
L2 remains `$1900–$1DE1`, 1,250/1,536 usable B (286 free), with the full
256-B `$1F00–$1FFF` reserve intact. No new RAM or resident reservation.
[Audit](audits/2026-10-27-frame-peak-split.md).

### L2 audit fixes — OWNER-SMOKE CANDIDATE (2026-10-26)

L2-04 adds **32 B total code/state**: resident clear3 + load guard17 +
validity byte1, cold MAIN guard8 and L2 INIT3. Existing cold call sites and
8 non-executed MAIN bytes are reused. Validity is `$86B3`, rate `$86B4`;
**54 B** of the original C-phase pad remain reclaimable. No new reservation.

L2-02 adds **31 B total**: resident contact gate12 in old padding, cold L2
capital-entry14 + SPACE publication2, and resident C sector-exit3. Two BIT
reads replace four NOPs in the predictor at equal size, returning its CPU
cost to main; the contact BIT has no side effects and its flags are dead.
L2-05 capsule motion changes **0 B**; generated L2 ABI changes **0 B**.

Linked L2 is **1082/1792 B**, `$1900-$1D39`, **710 free**, including the intact
**256-B** reserve `$1F00-$1FFF`; **454 B** otherwise free. C sector244/248,
tail4; reader1529/1536, tail7; MAIN Light1196/1213, tail17; summary1792/1792,
tail0. All reservations and MAIN/LIFE addresses remain unchanged. The
per-frame page-cross table has zero new crossings. DYING and respawn retain
validity; real exits invalidate, every L2 run read passes the resident guard,
and unchecked START GAME enters the checked reader before gameplay.

### Capital slalom candidate — 2026-10-26

MEASURED normal build: L2 `$1900-$1DE1`, **1,250 B**, +58 versus §BY/main.
The **1,536-B** first-contents gate leaves **286 B**; `$1F00-$1FFF` remains
untouched. No reservation or resident segment changes. Three new scratch bytes
live in L2. The existing level extension header now uses `$AD03` for the offset
magnitude and `$AD04-$AD07` for four signed HPOS offsets. Lookup tags select an
offset with bits 6..7; `$AD80-$ADF7` remains exactly 120 bytes. Record/page and
transport sizes are unchanged. C and recipe-table addresses remain unchanged.
See [slalom audit](audits/2026-10-26-capital-slalom.md) for acceptance status.

### L2 Phase B — pre-audit snapshot (`b2b38ff`)

MEASURED ([resources](diagnostics/l2-phase-b/recovery/resources.json)):
L2 `$1900-$1D26` uses **1,063/1,792 B**, **729 B** free; reserve
`$1F00-$1FFF` **256 B**, otherwise **473 B**. Reader **1,529/1,536 B**, tail7;
summary **1,792/1,792 B**, display list `$0B58`; MAIN Light **1,196 B**, tail17,
MAIN/LIFE addresses unchanged. Director high **634 B**, tail11. C sector
**241/248 B**, tail7; lifetime helper `$8656` **19 B** and cached rate `$86B4`
**1 B** consume20 of its95 pinned padding bytes, leaving **75 B reclaimable**.
No protected reservation is reassigned. Summary's17-B helper fills its tail:
M4's next-level/grade work must find room or relocate.

Whole checked L2 run11 occupies sectors251-264, fold **$9876**; level image
**16 sectors /2,048 B** in `$A600-$ADFF`. Geometry `$AC00-$ACFF`, span data
`$AD00-$AD7F`, lookup `$AD80-$ADF7`. Initial content **12,807 B**, boot/chunk
transport211 sectors. Row renderer remains single and resident. Art108 B,
zero new glyphs. Lifetime disarm precedes boss reads; checked reload+INIT is
the only re-arm point. Native boss/death/summary/reload checks and the complete
480/960 difficulty matrix pass; owner hardware smoke is pending.

Future dock352 +bonus128 are **ESTIMATES**, a **7-B shortfall** against473;
reprice later. Do not consume the256-B reserve to hide it.

### L2 Phase A proposal (2026-10-25)

No linked range or reservation changes in Phase A. The
[L2 plan](plans/l2-phase-module.md) proves the proposed fighter/capital lifetime
at `$1900-$1FFF` against the existing boss/death ownership below and prices
checked reloads, level-buffer use and resident hooks. Its addresses and byte
budgets are ESTIMATE until Phase B links; the generated map remains current.

### Region behaviour run in the menu window (VS65-157, 2026-12-01)

Owner decision 2026-11-30 (item 1): `$0C00-$117F` is also the level phase's.
At every START GAME the summary reads the region's checked 11-sector run
there (sectors 752-795, one per region) between L2 and L2_INIT; it is entered
only through `region_run_call` (`$8C64`, the last 17 B of
`DIRECTOR_C_LOW_RAM`, which `director_publish_low` now copies whole, 245 B)
while L2 is valid and its arm byte `$0C04` holds `$A5`. The loader is not
resident: it is the tail (`$7AF8-$7B43`, 76 of 152 B) of each region's summary
art run at `$7810`. Menu, attract and boss phases own the window as before;
`L2_DISARM` disarms the run with L2. Details: `plans/overlays-v2.md` §10.

### L1 audit placement clarification (2026-10-24)

The checked menu run is reserved exactly at `$0C00-$117F` (11 sectors), with
1,304 B of live data at `$0C00-$1117`. Its linked bounds and CFG area stop at
`$1180`. `$1900-$1FFF` is available to L2 **during fighter/capital phases**,
not throughout the session: boss slot D and boss-death own it during boss
phases (`$1900-$1FFB`, `$1950-$19FE` and `$1E00-$1FFF` respectively). L2 must
be re-read at each level start after a boss overwrites it. Boot bitmap/splash
writes can reach `$549E-$54BD`; M3-H must initialise that gameplay buffer
after boot and must not expect it to survive RESET.

L1-02 retains ENTITY_CODE's original runtime addresses using compressed pads
and places the boot-only Light publisher in the former 128-B extended-glyph
slot. The pads and failure-path fixes cost **34 packed initial bytes** against
the pre-audit L1 candidate (12,795 -> 12,829 B); **823 B** remain to the 13,652-B
planning STOP. MAIN Light slack remains **17 B**, window use **1,656 B** and
M3-H's unreserved window space **1,155 B**. No gameplay state allocation grows. ENTITY_CODE gains **405 raw B**
against pre-audit L1, restoring clean main's **3,161 B** and **5-B** free tail
(pre-audit: 410 B).


## M3-H Option A + A2 — linked WIP STOP (2026-10-27)

The sixth continuation repairs the shared boss cost and keeps all original
Director-window bytes in their original locations. The generated map above
is current. This is still **WIP**, stopped by the registered native capital
ceiling (30,025 >29,756 on campaign EASY frame 1644), not a smoke candidate.
The global 31,500 target and 500 fence gates pass on all captured iterations.

| Owner /segment | Current linked allocation | Remaining |
| --- | --- | --- |
| `HYBRID_HEAVY_PACKAGE` | `$813B–$813F`, 5 B | 0 |
| `HYBRID_HEAVY_MEMBERS` | `$85E6–$85ED`, 8 B: pending row/duration, hold-left[2], last-HP[2], dodge-left[2] | `$85EE`, 1 B |
| Arena, record 7 | **827/832 B**, 162 ASM +641 C +24 RODATA | **5 B**, 6 sectors |
| A2 profile table | **9 B at `$B59E–$B5A6`**, appended window RODATA | moved out of arena |
| H2 appended ASM | **106 B at `$B5A7`** | inside record 8 |
| Director window, record 8 | **2,065/2,811 usable B** | **746 B**, ≥650 required; 14 sectors (+3) |
| BROADSIDE sequence pin | **79/120 B**, 17-B rotate helper +62-B H1 | **41 B** |

H4 now publishes at a successful Heavy request, after all admission gates,
by replacing the existing three-byte spacing load with a three-byte call in
record 11. Record 11 has **three changed runtime bytes, zero size/sector/packed
length delta**; record 9 remains byte-identical. The old 1,656-B window prefix
and all shared function entry addresses are unchanged. New work costs +64 per
successful Heavy request and zero on boss/Light wave arm. Every boss stress
composition has zero delta, with the original 27-cycle Bastion L10 margin.
A2 is still the only arena-to-window move. The 32-B damaged-body buffer
`$549E–$54BD` is untouched; H15 occupies 13 of 14 available state bytes and
claims no session-2 body-index state. Wave flags bit 5 selects armoured Raider
Heavy only, bit 4 retains `afterCleared`, bits 6–7 retain escort loops (`$88`
on shipped sector-4 Heavy). L2 remains 1,250 B and keeps its full reserve.
See the [sixth-continuation audit](audits/2026-10-27-m3h-step1.md#sixth-continuation--boss-deltas-fixed-native-capital-ceiling-stop).

## Capsule boss-stress recovery — OWNER-ACCEPTED (2026-10-22)

Relative to `36de308`: DIRECTOR_C_LOW **203 -> 214/245 B**, free tail
**42 -> 31 B** (11-B ASM install veneer, no state). Boss install **380 ->
383/384 B**, free **4 -> 1 B**. Summary **1,770 -> 1,775/1,792 B**, free
**22 -> 17 B**; move the 5-B grade-letter table after its display lists to
keep the display list at **$0B58** while adding two restore entries.
Initial content **13,572 -> 13,569 B**, planning slack **80 -> 83 B**.
Window end **$B8FB**, reserved tail **5 B**, DIRECTOR_RAM **643/645 B**,
lance **757/768 B**, page 4 **250/256 B**, and all reservations are unchanged.
The two asserted cross-link entries are the selector operand **$984F-$9850**
and the existing ordinary rotation **$B884**. The boss install retargets that
operand once; START GAME restores it. No new zero-page or state byte.
Plan: [capsule stress recovery](plans/m6-capsule-stress-fix.md).

## M5b-S3 — the boss (2026-10-04)

Design notes; the generated block above has every range. Plan §5.12.

- **Slot A `$6DE8-$75E7`** holds the boss overlay during a boss sector
  (`cfg/boss.cfg` `BOSS_SLOT_RAM`, declared over `BROADSIDE_RAM` by name in
  `scripts/memory-map-report.mjs`): 1,297 B, its state zero in the image.
  START GAME restores the capital code (reader) and every patched setting
  (`$0500` module, `build/boss-restore.inc`).
- **`$7810-$798F`**: the boss install run, run once in place per entry;
  **`$7990-$7B8F`**: the region's staging run (glyphs, theme). Both inside the
  pause backup / summary staging RAM, dead once the install has run.
  fix/boss-polish (decision AL 1): the theme run's bytes `$C0-$FF` (`$7A50-$7A8F`)
  hold the region's title records (the boss's name and INCOMING, at most
  64 B; the theme uses 176), drawn under WARNING by the kernel's
  `boss_enter_title` right after the run lands, then copied with the theme
  into the music block (unread there) and dead.
  **feat/interceptor-armour (decision AN pt 5, placement C):** `$7A48-$7A67`
  (run bytes `$B8-$D7`, 32 B) is now **the boss entry's cold tail**
  (`boss_entry_cold`, the boss link's `BOSS_ENTRY_COLD`, `cfg/boss.cfg`
  `BOSS_ENTRY_COLD_RAM`): the theme's start, the title, the boss code's read
  and the jump to slot A, copied by `scripts/build.mjs` into every region's
  theme run and entered by the kernel's `boss_enter_read` once the run has
  landed and the theme is copied. The title's records follow at `$7A68-$7A8F`
  (`BOSS_TITLE_OFFSET` `$D8`, at most 40 B: a boss name of at most 25
  characters, checked by the build; the laser fixture's is 22). The theme's
  limit falls `$C0` -> `$B8` (177 B used). The boss code's run lands in slot A, below, so the tail survives
  the read it starts. Dead once it has jumped to slot A.
  **feat/boss-banners (decision AY; the owner's smoke of 2026-10-18, §AY 8):**
  the cold tail (`$7A48-$7A89`, 66 of 67 B) sets CHBASE / HSCROL / COLPF2 and
  reads the region's banner run's first 2 sectors (the screen and the region's
  head, `$1000-$10EB`) into slot C's area, checked against the theme run's
  spec (`$7A8B-$7A8F`); the screen reads the run's other sectors behind them.
  The entry shows no text screen any more: the head leaves the display off
  (COLBK black), the banner's screen and the hand-over clear `$4000-$43FF`
  with `clear_screen`. The Light kernel's WARNING record (`$B82A-$B834`,
  11 B) is gone: the kernel link ends at `$B829`, the window's free tail
  971 -> 982 B. Plan `boss-banners` §9.2, §9.6.
  **M6 (journal §BI 1):** the VOID LANCE's onboarding line under INCOMING -
  an ANTIC 2 row at `$4230-$424F` (inside the cleared `$4000-$43FF`; the
  rows now `$41B8-$424F`), in INCOMING's 12 blank lines to the bar, so the
  picture, the title and the bar keep their lines; the list grows 239 -> 242 B
  (`$7990-$7A81`). The banner run's late part draws it and writes its '+'
  into the frontend charset's code 45 (`$4969-$496D`; codes 45-47 are cleared
  at boot and drawn by no one; the charset is rebuilt from source after the
  boss). The shared banner code grows 666 -> 725 B: the Spine's run (1,154 B)
  and the Bastion's (1,208 B, `$1000-$14B7`) take a 10th sector of their
  reservations; 0 resident bytes.
- **Slot B**: band rows 0-5 at `$A880-$A9FF` (over the level's hull block,
  dead after the capital sector; the entry clears the level's magic so the
  next START GAME re-reads it), rows 6-7 at `$AC80-$ACFF`, the region tables
  `$AD00-$AD7F` and the column map `$AD80-$ADBF` past every level image.
- **Patched while the boss runs, restored at START GAME:** the six scroll
  rates (`world_scroll_rates`, BROADSIDE), `resume_gameplay`'s two DLI
  operands, `read_input`'s Y-floor operand, charset codes 59-89 (put back by
  `publish_level_hull_style`), the capital vector table, display list A,
  HSCROL.
- **Window**: the boss entry's resident half is `HYBRID_ASM_WINDOW`, the last
  segment of the Director link's half (109 B); the window is 1,316 B free.
- **Disk**: boss code 528-543, install 544-546, region 1 547-555; regions 2-4
  556-582 (S5).
- **M6 — the VOID LANCE runs (owner decision BD 6, 2026-10-20; journal §BG, §BH, §BI, §BL):**
  since journal §BL (the owner's smoke of stage 1b: the torpedo, the HUD
  meter; the owner's answer of 2026-10-21) two runs, read at every boss entry
  after slot E (the banner's reads, six shared runs), the boss sector's only,
  both folded into the head's check:
  - **Slot G, the lance run:** `$B900-$BBFF`, 768 B (six sectors, the owner's
    limit), the top of the window's unclaimed tail, allocated from `$BBFF`
    down: the tick, the meter's and the charge's C policy, the readiness
    indicator, the aim and the marks, the axis rule, the torpedo's flight,
    arrival and kill, the ordinary fire's hold after a launch and (since the
    owner's smoke of `e76ddee`) slot A's `boss_cell_at`: 763 B,
    and the C policy's 5 B of BSS read as zeros - the meter resets at every
    entry (manifest `boss.lance`). Stage
    1's run was `$BA80-$BBFF` (384 B), §BG's `$BA00-$BBFF`, §BH's
    `$B980-$BBFF` (640 B), stage 1b's PMG gauges `$B880-$BBFF` (896 B).
  - **Slot H, page 4:** `$0400-$04FF`, 256 B (two sectors): the HUD meter (its
    glyphs, the four cells), the reticle's rows, the explosion (its table
    mirrored) and the torpedo's first-frame draw (the spindle's body, the
    short flame), 250 B. The OS's cassette buffer
    (`CASBUF` `$03FD-$047F`) and user RAM: no path of the game uses them -
    no cassette I/O, and SIOV's disk path uses the DCB at `$0300` and the
    buffer it names (MEASURED: the trace's `page_4` watch, see the plan
    `m6-gauges` §8).
  - **The lance's state in the zero page:** `$00B6-$00C3` (14 B; the
    reservation 16 B, its last two `$00C4-$00C5` slot D's `b2_colour` since
    VS65-194 - slot D's RAM is full and the band DLI reads them every frame;
    `b2_prepare` sets them at the install) since the owner's smoke of `e76ddee` - the zero page's
    unclaimed tail, MEASURED written by nothing but the OS's RAM clear at
    boot and at RESET (the trace's `zero_page_b6` watch over `$B6-$FF`); the
    boss install clears it at every entry, and the window-tail clause refuses
    any other writer.
  - **Disk:** sectors 712-719 (the lance run 712-717, page 4 718-719), the
    lance's own reservation at the disk's free tail (manifest
    `boss.reservedSectors.lance`).
  - **The window's room to grow:** `$B82A-$B8FF`, 214 B (the life capsule's
    125-160 B fit). `scripts/lance-layout.mjs` fails the build when the
    window's record (the Light kernel link's end) passes `$B900`.
  - **Runtime evidence:** the trace watches the tail from the window's end
    (the `window_tail` range, `windowTailWriteClause`), page 4 (the
    `page_4` range) and the zero page's `$B6-$FF` (`zero_page_b6`).
  - **The hooks:** the boss vector image's TICK_FLASHES entry, byte-neutral
    in slot A. Slot A: 2,038 of 2,048 B (the run table's 10 B; since the
    owner's smoke of `e76ddee` `boss_dli`'s HUD phase ahead of phase 1 with
    its COLPF2 store right after the WSYNC, and `boss_cell_at` moved to the
    lance run); the banner reads 250 B.

## Superseded rows — the measured values, in one place (2026-09-20)

MEASURED at HEAD `ac71df7` from `build/void-strike-65.map`,
`build/void-strike-65.lbl`, `build/encounter-director.map` and
`build/manifest.json`. Each row below replaces the one named in the left
column wherever it appears earlier or later in this file.

**[BUILD 2026-10-03]** The right-hand column is itself a 2026-09-20 snapshot,
and most of its rows have moved since. The current values are in the
generated map above.

| Row as written somewhere in this file | MEASURED at HEAD |
| --- | --- |
| `$8C7D-$8C94` 24 B `EnemyArchetype` table, "Raider + Light Wingman records" | `$8C7D-$8CAE` **50 B** — four 12 B records + a 2 B provisional Light schedule table |
| `$8C95-$8F69` 725 B C sector/lifecycle/Light | `HYBRID_C_EXT` `$8CAF-$8EE1` **563 B** |
| `$8F6A-$8FEE` 133 B `LIGHT_CODE` | `LIGHT_CODE` `$8EE2-$8FAC` **203 B**, plus `HEAVY_CODE` `$8FAD-$8FEC` **64 B**, which is absent from the old tables entirely |
| `$8FEF-$8FFF` 17 B free extension tail | `$8FED-$8FFF` **19 B** |
| `$9100-$9D51` 3,154 B `ENTITY_CODE`; `$9D52-$9D5D` 12 B free | `$9100-$9D5C` **3,165 B**; free **1 B** (`$9D5D`) |
| `$9D31-$9D5D` **45 B** free `ENTITY_CODE` tail (*Accepted placement* section) | **1 B** (`$9D5D`). **This is the pair that cost real work**: a 3-byte inline insert assembled cleanly against a reservation ceiling, ran `ENTITY_CODE` past `$9D5D` and crashed at runtime. |
| §4.4b "ENTITY_CODE free tail 45 → 13 B" | **1 B** at HEAD |
| `$9D73-$9D74` 2 B "free ENTITY_CODE reservation tail" | 2 B, but it is the gap between `DIRECTOR_C_PRE` and `LEVEL1_DATA` — **not** an `ENTITY_CODE` tail |
| `$8100-$810B` 12 B Light record; `$810C-$810F` 4 B unowned | `HYBRID_LIGHT_STATE` is **`$8100-$810F`, 16 B**; nothing there is unowned |
| `$8119-$813F` 39 B unowned | `HYBRID_ENCOUNTER_STATE` `$8119-$811A` and `HYBRID_HEAVY_STATE` `$811B-$8125` occupy 13 B of it; real free was **`$8126-$813F`, 26 B**, then 25 B after owner fix (a) put `HYBRID_LIGHT_SCREEN` at `$8126`, 24 B after the rotate gate put `HYBRID_LIGHT_ROTATE` at `$8127`, and is **23 B (`$8129-$813F`)** since the Heavy break-up put `HYBRID_HEAVY_BREAKUP` at `$8128`. Roadmap 4.6 step 2 takes five of those for `DIRECTOR_SECTOR_STATE` `$8129-$812D`, leaving `$812E-$813F`, 18 B; roadmap 4.6 step 5 takes five more for `HYBRID_LIGHT_LOOK` `$812E-$8132`, leaving `$8133-$813F`, 13 B; feat/interceptor-standoff grows `HYBRID_LIGHT_LOOK` by four (`light_loops`, `$8133-$8136`), leaving **`$8137-$813F`, 9 B** |
| `$5CF7-$5E05` 271 B free starfield tail | `STARFIELD` now ends `$5D93`; real free is **`$5D94-$5E05`, 114 B** |
| `$7F05-$7F0F` 11 B "unassigned after cold staging" | Inside the arena's 215 B free tail `$7E39-$7F0F`. **Double-counted** if both rows are summed |
| `$8600-$8601` near-star state (BSS table) **vs** `$85FE-$8601` 4 B `STAR_NEAR_SCREEN_HI` (*Accepted placement*) | **Both are wrong about the extent; neither is wrong about what it names.** Settled from the source — see the next section |

### Near-star state — settled from the source, 2026-09-20

The two sections of this file disagreed by 2 B and neither could be resolved
from a link map, because the near-star records are **hand-placed BSS, not a
linker segment**. Settled by reading the address chain and confirming it
against `build/void-strike-65.lbl`:

| Symbol | Source | Address, MEASURED |
| --- | --- | ---: |
| `STAR_NEAR_ROW` | `src/main.s:228` (`= HULL_DRAW_ROW_HI+$01`) | `$85F2-$85F5` |
| `STAR_NEAR_COLUMN` | `src/main.s:229` | `$85F6-$85F9` |
| `STAR_NEAR_SCREEN_LO` | `src/main.s:230` | `$85FA-$85FD` |
| `STAR_NEAR_SCREEN_HI` | `src/main.s:231` | `$85FE-$8601` |
| `STAR_NEAR_STATE_END` | `src/main.s:232` | `$8602` (= `RESIDENT_WINDOW`) |

Each table is `STAR_NEAR_CAPACITY` bytes; `STAR_NEAR_CAPACITY = 4`, generated
into `build/starfield.inc:7` from `near.population` by `scripts/starfield.mjs:110`.
The four `.lbl` addresses (`$85F2`, `$85F6`, `$85FA`, `$85FE`) confirm the
stride independently.

**The answer: the near-star state is `$85F2-$8601`, 16 B, four 4-byte tables.**

- The *Accepted placement* row `$85FE-$8601` 4 B is right about
  `STAR_NEAR_SCREEN_HI` and wrong only if read as the whole near-star state.
- The BSS row `$8600-$8601` "near-star state" is **wrong**: those two bytes are
  the tail of `STAR_NEAR_SCREEN_HI`, not the state.
- The BSS row `$85EF-$85FF` "17 B unowned after cold startup" is **wrong**:
  `CORRIDOR_PHASE_HI` (`$85EF`), `HULL_DRAW_ROW_LO`/`HI` (`$85F0-$85F1`) and
  the near-star tables own all of it.
- Consequently the free gap before the near-star state is **`$85E6-$85EE`,
  9 B** — not the 24 B (`$85E6-$85FD`) that `project-overview.md` §2.1 derived
  from the wrong start address. That row is corrected there too.

Asserts that bound it: `STAR_NEAR_STATE_END <= WEAPON_PICKUP_RUNTIME`
(`src/main.s:740`) and `STAR_NEAR_STATE_END <= RESIDENT_WINDOW`
(`src/main.s:741`), with `RESIDENT_WINDOW = $8602` (`src/main.s:727`). The
state therefore ends **exactly** where the resident window begins; it has zero
slack, and anything that raises `STAR_NEAR_CAPACITY` moves `HYBRID_C_SECTOR`.

This is one snapshot. Addresses and linked sizes come from
`build/void-strike-65.map`; packed sizes, staging ranges, artifacts, and reserves
come from `build/manifest.json`. Overlapping ranges below have different
lifetime phases and are not additive free memory.

**Note on the "ATR menu deadline" figures below.** Every `ATR menu deadline N`
in the transport paragraphs of this file was derived from the old
`190 + 2 × transport sectors` formula, which owner decision 22 (2026-09-18)
re-based and which the boot smoke no longer evaluates. Those figures stay as
written because they are historical measurements, but they state a limit that
no longer exists. The live gate, implemented 2026-09-19, is an absolute
ceiling of **3,000 PAL frames** (the owner's 60-second budget) plus a delta
against the committed baseline in
[boot-deadline-baseline.json](boot-deadline-baseline.json) — hard fail at
baseline + 50, warn at baseline + 10. A sector count in this file therefore no
longer implies a deadline; what it costs is **2 PAL frames per occupied
128-byte sector** of boot time, against 2,446 frames of headroom.

## Linked segments

| Range | Size | Current owner |
| --- | ---: | --- |
| `$0080-$009F` | 32 B | zero-page runtime variables |
| `$00A0-$00A1` | 2 B | `READER_ZP`: the sector reader's `(zp),y` destination pointer (its own link) |
| `$00A2-$00AB` | 10 B | menu music v2: four column pointers (`MUSIC_VOICE_COLUMN`) and a 2-B publication scratch (`MUSIC_VOICE_SCRATCH`). Equates in `main.s`, not a `ZEROPAGE` reservation — a grown `ZEROPAGE` segment would land on `READER_ZP`; `.assert __ZP_LAST__ <= $A0` is the guard |
| `$00AC-$00B5` | 10 B | **M5a-S2** level-summary stat block (`src/hybrid/level-summary-abi.inc`): `STATS_SHOTS` 2, `STATS_HITS` 2, `STATS_KILLS` 2 (binary), `STATS_END_HOLD` 1, `SUMMARY_FRAMES` 1, `STATS_BONUS` 2 (packed BCD). Equates, not a `ZEROPAGE` reservation; cleared at every START GAME |
| `$00B6-$00FF` | 74 B | claimed by no link |
| `$0100-$01FF` | 256 B | 6502 stack |
| `$0200-$03FF` | 512 B | OS workspace and vectors |
| `$2000-$3169` | 4,458 B | resident `CODE` — **[BUILD 2026-10-03, generated map: `CODE` is `$2000-$317D`, 4,478 B (build/void-strike-65.map)]** |
| `$316A-$3FEB` | 3,714 B | resident `RODATA` — **[BUILD 2026-10-03, generated map: `RODATA` is `$317E-$3FFF`, 3,714 B (build/void-strike-65.map)]** |
| `$5400-$5489` | 138 B | `PROJECTILES`: ten one-cell PairShot slots (five player + five enemy), burst controllers, two shared fighter explosions, and two independent Raider records — **[BUILD 2026-10-03, generated map: the `PROJECTILES` segment is `$5400-$549D`, 158 B: the 20-B menu music voice state of the next row is inside it]** |
| `$548A-$549D` | 20 B | menu music v2 voice state (5 arrays × 4 voices). `init_fighter_projectiles` clears exactly 138 B and never reaches here; gameplay never runs while the menu player does, and `music_start_menu` writes every byte before the first tick |
| `$549E-$54BD` | 32 B | **L1 current:** named M3-H damaged-body reservation; no current gameplay writer; initialize after boot-splash copy when M3-H consumes it |
| `$54BE-$54E3` | 38 B | **L1 current:** remaining `PROJECTILE_RAM` tail; the generated map above is authoritative |
| `$54E4-$5D63` | 2,176 B | relocated `STARFIELD` runtime; `$5D45-$5D63` is the 31-B Light Wingman lower-layer backing resolver; reserved through `$5E0F` — **[BUILD 2026-10-03, generated map: `STARFIELD` is `$54E4-$5CDA`, 2,039 B; `light_cell_resolve` is in `LIGHT_KERNEL` (`$B613`), no longer here; free reservation tail `$5CDB-$5E05`, 299 B]** |
| `$5E10-$7809` | 6,650 B | relocated `BROADSIDE`/frontend/enemy/weapon runtime plus debris-release wrapper; its retired 17-B entry pad `$77A1-$77B1` holds the Light BCD score add; reserved through `$780F` — **[BUILD 2026-10-03, generated map: `BROADSIDE` is `$5E10-$780C`, 6,653 B; `light_add_score` is still `$77A1-$77B1`]** |
| `$8000-$80F3` | 244 B | `ENTITY_STATE` BSS — **[BUILD 2026-10-03, generated map: the `ENTITY_STATE` segment is `$8000-$80FF`, 256 B; the next row's 12 B are its last bytes (`DIRECTOR_BSS` overlaps it by design)]** |
| `$80F4-$80FF` | 12 B | C-owned Encounter Director semantic state at its legacy addresses |
| `$86FA-$8700` | 7 B | hybrid ABI mailbox and cc65 Director scratch BSS; no C stack |
| `$8701-$8775` | 117 B | hybrid C/ASM Director/lifecycle ABI veneer and startup publishers — **[BUILD 2026-10-03, generated map: `DIRECTOR_ABI` is `$8701-$876A`, 106 B; `$876B-$8775`, 11 B, is its free tail]** |
| `$8100-$810B` | 12 B | C-owned Light Wingman record (`$8100-$8105`) plus ASM Light render cache/scratch (`$8106-$810B`); `$810C` free — **[SUPERSEDED 2026-09-20: `HYBRID_LIGHT_STATE` is `$8100-$810F`, 16 B; nothing there is unowned]** |
| `$8110-$8118` | 9 B | C-owned derived Raider profile cache read by the ASM kernel (moved from `$8776`) |
| `$8126` | 1 B | `HYBRID_LIGHT_SCREEN` — the Light kernel's published-slot bound (`light_screen_slot_limit`), owner fix (a) 2026-09-21. ASM-maintained by `light_publish` from `screen_hi`, ASM-read by `light_cell_resolve`, cleared once by `lifecycle_c_init`. It is here and not in `HYBRID_LIGHT_STATE` (16 of 16) or `HYBRID_LIGHT_SLOTS` (60 of 60) because both are exactly full; it takes the **first** byte of the unowned gap that starts where `HYBRID_HEAVY_STATE` ends, leaving `$8127-$813F`, **25 B**, unowned. `src/hybrid/c-asm-abi.s` asserts it against both neighbours at link time |
| `$8129-$812D` | 5 B | `DIRECTOR_SECTOR_STATE` — roadmap 4.6 step 2 (docs/plans/director-4.6.md §3.4). The sector's own row clock (`sector_row_lo/hi`), and three holds for cc65 call results that may not be returned into an expression (`wave_end`, `ceiling_row`, `sector_field`): cc65 widens a call's value to int, so a call used as an array subscript or as one side of a compare builds `ptr1` or pushes the C software stack, and the build's audit refuses the module either way. There is deliberately **no published copy of the SectorDef** here: `STATE_SECTOR` (`$80F6`) indexes the core page, so the sector index is the whole of the Director's sector state and a harness that pokes it selects a sector completely. Leaves `$812E-$813F`, 18 B, unowned |
| `$812E-$8132` | 5 B | `HYBRID_LIGHT_LOOK` — roadmap 4.6 step 5 (docs/plans/director-4.6.md §8.3), appearance variants: `light_wave_look` (the armed wave's look, published by `director_c_try_event`), `light_look_key` (the look one admission wants) and `light_pair_key[3]` (per appearance pair, the look it was admitted for; the tick installs when `light_appearance_installed` differs from it and the Light kernel's install reads its source from it). Bss, no file image; none of it is assumed zero (`src/c/lifecycle.c`). `src/hybrid/c-asm-abi.s` asserts it against `DIRECTOR_SECTOR_STATE` below and `$8140` above. Left `$8133-$813F`, 13 B, unowned, until the row below |
| `$8133-$8136` | 4 B | **Interceptor loop state** (`light_loops[4]`, inside `HYBRID_LIGHT_LOOK_RAM`, now `$812E-$8136`, 9 B) — feat/interceptor-standoff, the top-hold loop (decision AK points 9-10; docs/plans/interceptor-standoff.md §12-§13): per Light slot, the loops its Interceptor has left, in wave_flags units (bits 6-7, `$40` a loop). `light_admit` writes the armed wave's flags whole (`heavy_wave_flags`); the tick masks them in the top phase and subtracts `$40` per loop spent. Read only while the slot lives; bss, no file image, nothing assumes it zero. Leaves `$8137-$813F`, **9 B**, unowned |
| `$8137-$813A` | 4 B | **Interceptor hit flash** (`light_flash[4]`, inside `HYBRID_LIGHT_LOOK_RAM`, now `$812E-$813A`, 13 B) — feat/interceptor-armour (decision AN pts 1 and 6). Per Light slot, the survived hit's flash pattern: the Light kernel writes `%01110000` when `enemy_c_light_hit` returns 0, shifts it left once a frame in `light_update` and draws the slot's two cells with bit 7 cleared while its bit 7 is set (3 frames). `light_admit` clears it. ASM-read/written through `LIGHT_FLASH` (`build/director-abi.inc`), C-cleared. Leaves `$813B-$813F`, **5 B**, unowned. **M3's earmark of `$8133-$813A` for P8 (path state, 8 B, docs/plans/m3-waves-heavy.md) is gone** — half to `light_loops`, half to this — and P8 needs a new home in M3's session; M3-H's H15 (13 B) still fits in `$813B-$813F` (5 B) + `$85E6-$85EE` (9 B) |
| `$8127` | 1 B | `HYBRID_LIGHT_ROTATE` — the ring-rotate marker (`light_rotate_frame`), plan-light-multiplicity.md §4.6, owner 2026-09-21. ASM-written by `advance_starfield_layers`, which is reached exactly once per ring rotate and stores `frame_counter` there; C-read by `light_take_deferrable_token`, which denies the one-expensive-event token to a DEFERRABLE consumer when the marker equals `FRAME_COUNTER`. Cleared once by `lifecycle_c_init`. Here for the same reason as `$8126`: both Light RAM areas are exactly full. Leaves `$8128-$813F`, **24 B**, unowned. `src/hybrid/c-asm-abi.s` asserts it against `HYBRID_LIGHT_SCREEN` below and the gap's end above |
| `$8776-$8857` | 226 B | `LIGHT_RESIDENT` Light Wingman kernel (update, PairShot hit, kill, glyph) heading the pickup/collision stream — **[BUILD 2026-10-03, generated map: `LIGHT_RESIDENT` is empty (manifest `lightWingman.residentBytes` 0); `PICKUP_CODE` alone is `$8776-$8B25`, 944 B]** |
| `$8858-$8B60` | 777 B | fighter PMG pickup, projectile publication scaffold, narrow effect/PairShot backing resolver, and provisional active-gameplay admission policy (retired inert padding reclaimed) — **[BUILD 2026-10-03, generated map: part of `PICKUP_CODE` `$8776-$8B25`, 944 B]** |
| `$8B61-$8B66` | 6 B | zero fill of the pickup/collision stream image — **[BUILD 2026-10-03, generated map: the stream fill is `$8B26-$8B66`, 65 B]** |
| `$8B26-$8B52` | 45 B | **the boss entry's head** (`boss_enter_head`, `src/main.s`, the last of `PICKUP_CODE`) — feat/interceptor-standoff (decision AK point 10): moved out of the window's `HYBRID_ASM_WINDOW`, which is now a 4-B unexecuted pad (**1 B since fix/interceptor-speed, `$B3FD`**: the Interceptor tick's centred column took 3 B of the Director half, and the pad gives them back so the Light kernel stays at `$B478`; decision AS); the Director's C calls it by `pin_boss_enter_head` (`src/hybrid/boss-entry-pins.inc`). It runs once per boss entry and jumps to the region read in the Light kernel link's last segment. The pickup record carries it (1,137 → 1,180 of 1,259 B, 10 sectors); the stream's zero fill is now `$8B53-$8B66`, **20 B**. **feat/interceptor-armour (decision AN pt 5): `$8B26-$8B5D`, 56 B** — the HUD booster backup (S5-1, 14 B with its `jsr music_stop_gameplay`) is inlined at the head's start, out of the Light kernel link, whose record the hit flash needed; `pin_boss_enter_hud_backup` is gone. The pickup record packs 1,191 of 1,259 B; the zero fill is `$8B5E-$8B66`, **9 B** |
| `$8B67-$8B87` | 33 B | shared inclusive final-raster swept-AABB capital-bolt/Player Fighter collision module |
| `$8B88-$8C79` | 242 B | low cc65 Director code — **[BUILD 2026-10-03, generated map: `DIRECTOR_C_LOW` is `$8B88-$8BCB`, 68 B; free tail `$8BCC-$8C7C`, 177 B]** |
| `$8C7A-$8C7C` | 3 B | free gap — **[BUILD 2026-10-03, generated map: inside the 177-B tail `$8BCC-$8C7C`]** |
| `$8C7D-$8C94` | 24 B | C `EnemyArchetype` table (Raider + Light Wingman records) — **[SUPERSEDED 2026-09-20: `$8C7D-$8CAE`, 50 B, four records + a 2 B Light schedule table]** — **[BUILD 2026-10-03, generated map: `ENEMY_ARCHETYPE_DATA` `$8C7D-$8CAC`, 48 B]** |
| `$8C95-$8F69` | 725 B | C sector, high-level enemy lifecycle and Light Wingman code — **[SUPERSEDED 2026-09-20: `HYBRID_C_EXT` `$8CAF-$8EE1`, 563 B]** — **[BUILD 2026-10-03, generated map: `HYBRID_C_EXT` `$8CAD-$8F55`, 681 B]** |
| `$8F6A-$8FEE` | 133 B | `LIGHT_CODE` Light late-publication (erase + render) kernel, main-linked, carried at the tail of the extension stream — **[SUPERSEDED 2026-09-20: `LIGHT_CODE` `$8EE2-$8FAC`, 203 B, plus `HEAVY_CODE` `$8FAD-$8FEC`, 64 B, missing from this table]** — **[BUILD 2026-10-03, generated map: `LIGHT_CODE` `$8F56-$8F98`, 67 B; `HEAVY_CODE` `$8F99-$8FD8`, 64 B]** |
| `$8FEF-$8FFF` | 17 B | free extension tail — **[SUPERSEDED 2026-09-20: `$8FED-$8FFF`, 19 B]** — **[BUILD 2026-10-03, generated map: `$8FD9-$8FFF`, 39 B]** |
| `$9000-$90EC` | 237 B | relocated A2 kernel; 19 bytes reserved through `$90FF` are free |
| `$9100-$9D51` | 3,154 B | relocated `ENTITY_CODE`, including PMG pickup lifecycle, H3.1 display lists, and frontend helpers; `$9D52-$9D5D` (12 B) free — **[SUPERSEDED 2026-09-20: `$9100-$9D5C`, 3,165 B; free tail 1 B at `$9D5D`]** — **[BUILD 2026-10-03, generated map: `ENTITY_CODE` `$9100-$9D43`, 3,140 B; free tail `$9D44-$9D5D`, 26 B]** |
| `$9D5E-$9D72` | 21 B | cc65 Director `5*x+1` RNG routine |
| `$9D73-$9D74` | 2 B | free tail before Director tables — **[CLARIFIED 2026-09-20: correct as 2 B, but it is the gap between `DIRECTOR_C_PRE` and `LEVEL1_DATA`, not an `ENTITY_CODE` reservation tail]** |
| `$9D75-$9E12` | 158 B | C Director constants and Level 1 tables — **[BUILD 2026-10-03, generated map: `DIRECTOR_C_RODATA` is `$9D75-$9D88`, 20 B; the Level 1 tables are LevelDef data in the level buffer since roadmap 4.6]** |
| `$9E13-$9FF7` | 485 B | remaining cc65 Director code — **[BUILD 2026-10-03, generated map: `DIRECTOR_C_CODE` is `$9D89-$9FCE`, 582 B]** |
| `$9FF8-$9FF9` | 2 B | free Director reservation tail — **[BUILD 2026-10-03, generated map: the tail is `$9FCF-$9FF9`, 43 B]** |
| `$9FFA-$9FFF` | 6 B | untouched Director guard |
| `$21C1-$26F4` | 1,332 B | boot-only `BOOT_STAGE2` overlay; replaced by the resident suffix before runtime (since boot-loading-blank-screen, 2026-10-01: +9 B for the stage-2 display blanking; 1,323 B `$21C1-$26EB` after boot-xex-reclaim) |
| `$0500-$0BFF` | 1,792 B | **M5a-S2** (owner decision 2026-10-03): the level-summary module, its own link (`cfg/level-summary.cfg`), read from the disk once per session at the first START GAME and resident until RESET. 1,598 B used, 194 B free (1,489 / 303 before the owner review of 2026-10-03 added START GAME's own display list, the frame-edge publish and the reader's dotted-row step behind a third vector at `$0506`). Claimed: no other link or cfg area may reach it, and `tests/level-summary-build.test.mjs` fails if any segment, cfg area or boot-path range does. Before the first START GAME of a session `$0500-$06FF` still holds the boot splash (next row) |
| `$0C00-$18FF` | 3,328 B | **the boss's claim** (owner answer Q-B5, M5b-S4a-i): the region charset `$0C00-$0FFF`, slot C `$1000-$17FF` (the C controller), the scratch page `$1800-$18FF`; read or set at every boss entry, nothing survives a boss sector; no other link, cfg area or boot range may reach it (tests/boss-claim.test.mjs). Was the unclaimed lever of 2026-10-03, MEASURED never written after `start` in Atari800 ([diagnostics/low-ram-0700-1fff-2026-10-03.md](diagnostics/low-ram-0700-1fff-2026-10-03.md)); real hardware unproven until the owner's smoke |
| `$1900-$1FFF` | 1,792 B | **boss slot D** since M5b-S4b (owner decision Q7, 2026-10-06): the region's look tail first (98 B, owner decision E4 (b), 2026-10-07), then the lasers (B2: missiles M1 / M2; S4b.4's first shot on exposure) and the boss's shots in the band, the boss sector only (1,773 B since S4b.5's warning flicker; `$1FED-$1FFF`, 19 B, left; S4b.4: 1,714 B). Before S4b: the measured-free unclaimed lever recorded for M3/M6 (plan §6.1). feat/boss-r1-twin-lasers: code 1,661 B in 13 sectors (3 B to a 14th) - the twins' turn hand-over (`laser_twin_off`, 51 B) and the band's shown-rows measure (`boss_band_measure`, 31 B), the admission moved to slot E |
| `$4C00-$4E3F` | 576 B | **boss slot E** since M5b-S4b.5 (owner decision of 2026-10-07): read at the boss entry over the expanded hull maps, the boss sector only - the capsule from a destroyed module and the warning's flicker colour (102 B, 474 B free, 1 sector). Its contract: only the capital's `draw_hull_row` reads the maps and every gameplay start rebuilds them (`hull_maps_built`); the trace holds every replay to no reader between a boss entry and the next rebuild, the pause, the last death and RESET in the boss sector included. S5's candidate home for the per-region look tables. feat/boss-r1-twin-lasers: a build whose regions carry twin cannons (`BOSS_TWIN`) moves the lasers' admission and the twins' index and gate here from slot D - 496 B, 4 sectors (was 366 B, 3; the boss entry +1 sector, 65 with region 1's 7-sector charset). **feat/boss-order-scale (decision AX 12, MEASURED):** slot E holds 4 sectors, not 5 - the reader writes whole 128-B sectors and the area is 4.5 sectors, so a fifth sector writes `$4E40-$4E7F` (resident state, `BROAD_STATE` .. `DIFFICULTY_SETTING`; the game broke at the boss entry); `scripts/build.mjs` refuses any slot C / D / E run whose sectors overrun its area. The Bastion's L went to slots C (15 sectors of 2,048 B) and D (14 = its whole area) instead |
| `$0500-$06FF` | 512 B | boot-only ADR-003 splash blob: the 250-frame hold, the cassette-sound bit engine, the fade, the SPACE/FIRE skip and `loader_dli`. 499 B of code and tables, the rest zero padding **[BUILD 2026-10-03: 510 B of code and tables, 2 B padding — manifest `transportCapacity.bootSplash.codeBytes`]**. The stage-2 entry copies it here right after `disable_basic_rom`; nothing reads or writes it once the hold ends. OS RAM no segment claims: `$0500-$057D` and `$0600-$06FF` are free, `$057E-$05FF` is floating-point scratch this build never calls. **Zero resident bytes** — the 56 B the hold loop and DLI vacated in MAIN are held as the `LOADER_SPLASH_CODE_SLACK` layout pin so no later CODE or RODATA address moves; recoverable |

The linked metric is `CODE + STARFIELD + BROADSIDE + A2_KERNEL + ENTITY_CODE +
PICKUP_CODE = 17,452 B` (17,521 B at `2df89da`). The obsolete 1,152-byte
character-pickup phase bank is source-only and is not resident. With
late-published GLUE, the collision module, 1,543-byte complete hybrid C/ABI
payload and C state, simultaneous feature residency is 19,207 B and safe
residency is 2,980 B (18,914 B / 3,273 B at `2df89da`). BROADSIDE is 6,650 B;
the pickup/collision stream holds LIGHT_RESIDENT 226 B and PICKUP_CODE 777 B.
The PairShot pool uses 90 fewer persistent BSS bytes; its fixed glyphs reuse the
existing charset allocation.

**[BUILD 2026-10-03, generated map]** The same sum is now **17,491 B**
(`CODE` 4,478 + `STARFIELD` 2,039 + `BROADSIDE` 6,653 + `A2_KERNEL` 237 +
`ENTITY_CODE` 3,140 + `PICKUP_CODE` 944; manifest
`encounterDirector.linkedRuntimeBytes`). The manifest's simultaneous residency
is 21,379 B and its safe residency 808 B (`encounterDirector`); `BROADSIDE` is
6,653 B, and the pickup/collision stream holds `PICKUP_CODE` 944 B with an
empty `LIGHT_RESIDENT`.

## Declared-region overlap — do not double-count

`cfg/encounter-director.cfg` declares two adjacent areas that **overlap by three
bytes**:

| Area | Declared | Reaches |
| --- | --- | --- |
| `DIRECTOR_C_LOW_RAM` | `start = $8B88, size = $00F8` | `$8B88-$8C7F` |
| `HYBRID_C_EXT_RAM` | `start = $8C7D, size = $0383` | `$8C7D-$8FFF` |

`$8C7D-$8C7F` is claimed by both. `HYBRID_C_EXT_RAM` owns it in practice, so the
usable free tail of `DIRECTOR_C_LOW_RAM` is **3 B (`$8C7A-$8C7C`), not the 6 B
its declared size implies**. ld65 does not report this, because the two are
separate memory areas.

Tools and agents summing free space must count `$8C7A-$8C7C` once, under
`DIRECTOR_C_LOW_RAM`.

**[BUILD 2026-10-03, generated map]** `DIRECTOR_C_LOW` is 68 B now, so the
usable tail is `$8BCC-$8C7C`, **177 B**; the overlap itself is unchanged. The
generated block's *Overlapping cfg areas* table lists every declared overlap,
including one this section did not: `DIRECTOR_ABI_RAM` (`start = $8701, size =
$0076`) reaches `$8776`, the first byte of `PICKUP_CODE_RAM`, so the two
overlap by **1 B** at `$8776`. `DIRECTOR_ABI` ends at `$876A`, so neither link
writes it twice today.

Note also that `HYBRID_C_EXT_RAM` is not free down to `$8FFF`: `scripts/build.mjs`
appends the `LIGHT_CODE` tail to the same expanded composite, so at `b4b942e`
the free extension tail is `$8F45-$8FFF` = 187 B (203 B `LIGHT_CODE`).

## Accepted placement since `41ace65` — pickup fix, step 4.3 Stage 1, debris late publication (`b4b942e`)

Owner-accepted 2026-09-16. Measured from the `b4b942e` link maps; these rows
override the older tables in this file. The pickup raster fix also moved
resident `CODE` to `$2000-$3174` (4,469 B), `RODATA` to `$3175-$3FF6`, and
`STARFIELD` to `$54E4-$5D93` (2,224 B, `light_cell_resolve` at `$5D82`); packed
STARFIELD is 1,805 B.

| Range | Size | Accepted owner |
| --- | ---: | --- |
| `$85FE-$8601` | 4 B | `STAR_NEAR_SCREEN_HI` (the old "`$8600` window" never included these two bytes) — **[CLARIFIED 2026-09-20: right about `STAR_NEAR_SCREEN_HI`, but it is not the whole near-star state, which is `$85F2-$8601`, 16 B — see "Near-star state — settled from the source"]** |
| `$8602-$86F9` | 248 B | `HYBRID_C_SECTOR_RAM`: the five `sector_c_*` functions, 240 B at `$8602-$86F1`; 8 B free |
| `$8300-$83F9` | 250 B | boot-only GLUE hold (idle gameplay-ring RAM) until `layout_d_publish_glue`; `init_screen` rebuilds the ring before gameplay |
| `$8C7D-$8E79` | 509 B | C `EnemyArchetype` RODATA 24 B + lifecycle/Light C 485 B |
| `$8776-$8857` | 226 B | `LIGHT_RESIDENT` (unchanged) heading the pickup/collision stream |
| `$8858-$8B58` | 769 B | `PICKUP_CODE`; `$8B59-$8B66` 14 B zero fill of the stream image before the fixed `$8B67` collision module |
| `$8E7A-$8F44` | 203 B | `LIGHT_CODE` (moved with the shorter C composite): Light late publication 133 B plus the debris late-publication kernel 70 B (`entity_debris_publish`, capital hook `render_launch_flashes_with_capital_debris`, `restore_recycled_row_near_and_debris`) |
| `$8F45-$8FFF` | 187 B | free contiguous `HYBRID_C_EXT` tail; cc65 code or main-linked ASM appended after `LIGHT_CODE` (257 B before the debris kernel) |
| `$9100-$9D30` | 3,121 B | ENTITY_CODE (C1 −39 B, second-stream expansion +13 B, debris late publication −4 B); `$9D31-$9D5D` 45 B free — **[SUPERSEDED 2026-09-20: `$9100-$9D5C`, 3,165 B; free tail 1 B at `$9D5D`. This 45 B row is the one a 3-byte insert trusted before it overran `ENTITY_CODE` and crashed at runtime — do not plan against it]** |

Transport: the window's independent LZ stream (201 B packed) follows the
pickup/collision stream in the same raw DFMC record. The record is 1,158 of
1,277 B cold capacity and 10 sectors; there are still 8 records and a 142 B manifest.
`unpack_weapon_pickup_phase_runtime` expands stream 1 to `$8776` and then
stream 2 to `$8602`. The debris late publication changes only
`LIGHT_CODE`, the extension tail and `ENTITY_CODE` as tabled above; the A2
kernel keeps its 237 B and frozen entry points; the extension record is 712 B
raw / 636 B packed of 960. Slot-zero debris state: `ENTITY_BACKING0+0/+1` hold
the two cells' lower backing and `ENTITY_BACKING2+0/+1` the two published screen
codes (the slot-1 bytes are otherwise unused; the A2 resolver indexes them by
cell). Asserts: `STAR_NEAR_STATE_END <= RESIDENT_WINDOW`,
hold ≥ the `$81D0` starfield-staging end, hold inside the ring and below the
window, and `HYBRID_C_SECTOR` ≤ 248 B (build). Evidence:
[diagnostics/stage-2b2f-resident-capacity-glue-window.json](diagnostics/stage-2b2f-resident-capacity-glue-window.json).

## Roadmap 4.4 Interceptor placement — OWNER-SMOKE CANDIDATE (2026-09-16)

Measured from the candidate link maps and `build/manifest.json` on top of the
accepted `b4b942e`. Not accepted; these rows override the accepted rows above
only for the candidate build.

| Range | Size | Candidate owner |
| --- | ---: | --- |
| `$8100-$810B` | 12 B | unchanged: C Light record `$8100-$8105`, ASM render cache/scratch `$8106-$810B` |
| `$810C` | 1 B | `light_archetype_offset`: selected Light record, `12` Wingman or `24` Interceptor (C writes, ASM reads to score) |
| `$810D` | 1 B | `light_burst_left`: shots left in the current burst |
| `$810E` | 1 B | `light_target_x`: last pursuit target column |
| `$810F` | 1 B | `light_post_burst_slot`: archetype offset + difficulty, resolved at admission |
| `$8110-$8118` | 9 B | unchanged: derived Raider profile cache |
| `$8119-$811A` | 2 B | `HYBRID_ENCOUNTER_STATE`. **[SUPERSEDED 2026-09-23 by roadmap 4.6 step 2:** the two provisional schedule counters are retired and the same two bytes carry `heavy_escort_offset` and `heavy_wave_flags` — the armed WaveDef's Heavy half, written by `director_c_try_event` and consumed by `enemy_c_spawn_raiders`.**]** |
| `$811A-$813F` | 38 B | unowned |
| `$8776-$8856` | 225 B | `LIGHT_RESIDENT` (+3 B `ldx LIGHT_ARCHETYPE_OFFSET` in `light_destroyed`; 4.4b: −16 B Wingman art moved out, +12 B archetype art selection) |
| `$8857-$8B57` | 769 B | `PICKUP_CODE`, same size (`$885B-$8B5B` before 4.4b) |
| `$8B58-$8B66` | 15 B | zero fill of the pickup/collision stream image (14 B at `b4b942e`, 11 B before 4.4b) |
| `$8C7D-$8CA2` | 38 B | `ENEMY_ARCHETYPE_DATA`: Raider, Wingman and Interceptor records (36 B) plus the 2 B provisional schedule table |
| `$8CA3-$8F1D` | 635 B | `HYBRID_C_EXT`: lifecycle, Light and Interceptor C (+150 B) |
| `$8F1E-$8FE8` | 203 B | `LIGHT_CODE`, unchanged size, moved with the longer C composite |
| `$8FE9-$8FFF` | 23 B | free contiguous `HYBRID_C_EXT` tail — scarce (187 B at `b4b942e`; owner floor 16 B) |
| `$9100-$9D30` | 3,121 B | ENTITY_CODE, unchanged |
| `$9D31-$9D40` | 16 B | 4.4b `light_glyph`: Wingman art, moved from `LIGHT_RESIDENT`, bytes unchanged |
| `$9D41-$9D50` | 16 B | 4.4b `light_interceptor_glyph`: Interceptor art (one page with the Wingman table) |
| `$9D51-$9D5D` | 13 B | free ENTITY_CODE reservation tail — scarce (45 B before 4.4b) — **[SUPERSEDED 2026-09-20: 1 B at HEAD, `$9D5D`. Both this 13 B and the 45 B it came from are historical; neither is capacity]** |

Roadmap 4.4b (Interceptor visual identity) changes only the ENTITY_CODE,
`LIGHT_RESIDENT`, `PICKUP_CODE` and stream-fill rows above: ENTITY_CODE is
3,153 B raw / 2,733 B packed (2,701 B before), its staging-to-BROADSIDE margin
75 B (107 B) and its source/staging overlap 88 B (56 B); the pickup/collision
record is 1,157 B (1,161 B; stream 956 B packed); linked runtime 17,502 B,
simultaneous residency 19,491 B, safe 2,696 B. The initial boot block keeps its
sector count, but its envelope is 12 B — the 12 B minimum (44 B before), so the
next byte of initial boot content adds a sector.

Transport: the extension record is 876 B raw / 785 B packed of 960, staged at
`$7810-$7B20` and expanded to `$8C7D-$8FE8`; it grows from 6 to 7 ATR sectors
(166-172), so the RNG record moves from sector 172 to 173. The pickup/collision
stream is 960 B packed; the record is 1,161 of 1,277 B cold capacity. Linked
runtime 17,470 B and packed STARFIELD 1,805 B are unchanged; simultaneous
residency 19,459 B, safe 2,728 B. Evidence:
[diagnostics/stage-2b2h-light-interceptor.json](diagnostics/stage-2b2h-light-interceptor.json).

## Roadmap 4.4c hostile weapon visuals — OWNER-SMOKE CANDIDATE (2026-09-16)

Measured on top of the 4.4b candidate (`0c90d53`). These rows override the 4.4
rows above for this candidate only.

| Range | Size | Candidate owner |
| --- | ---: | --- |
| `$6264-$62A9` | 70 B | BROADSIDE builder slot, same size and address: `build_interceptor_projectile_glyphs` 19 B, `hostile_weapon_visual_glyphs` 16 B (8 B per `weapon_class`), `hostile_projectile_screen_code` 23 B, 12 B pad (room for one more class without moving `free_broadside_slot` `$76A7`) |
| `$8776-$885A` | 229 B | `LIGHT_RESIDENT` (+4 B: the Light emit shifts the returned `weapon_class` into ACTIVE) |
| `$885B-$8B5B` | 769 B | `PICKUP_CODE`, same size (range resolver and Raider class constants are size-neutral) |
| `$8B5C-$8B66` | 11 B | zero fill of the pickup/collision stream image |
| `$8CA3-$8F1F` | 637 B | `HYBRID_C_EXT` (+2 B: `enemy_c_light_tick` returns the record's weapon class) |
| `$8F20-$8FEA` | 203 B | `LIGHT_CODE`, unchanged size |
| `$8FEB-$8FFF` | 21 B | free contiguous `HYBRID_C_EXT` tail — scarce (owner floor 16 B) |

ENTITY_CODE keeps 3,153 B and its 13 B tail: the hostile screen code moved out
of the renderer (−11 B), and the saving sits in the `.align $100` pad before
`main_menu_display_list` `$9400`. ENTITY_CODE packs to 2,727 B (−6 B), its
staging-to-BROADSIDE margin is 81 B and the initial boot envelope 18 B (12 B).
BROADSIDE packs to 5,662 B (+3 B); the pickup/collision record is 1,161 of
1,277 B (stream 960 B); the extension record 878 B raw / 786 B packed of 960.
Linked runtime 17,502 B and packed STARFIELD 1,805 B are unchanged;
simultaneous residency 19,493 B, safe 2,694 B. RAM, zero page, PMG, DLI and
charset ranges are unchanged; a hostile PairShot's `weapon_class` lives in
ACTIVE bits 3-4 of its existing slot byte (bits 3-6 for the nine-class maximum).

## Roadmap 4.5a Heavy window — OWNER-SMOKE CANDIDATE (2026-09-17)

Measured on top of `3838c00`. Capacity only: no code or data is placed in the
window yet and gameplay is unchanged.

| Range | Size | Candidate owner |
| --- | ---: | --- |
| `$219D-$21AA` | 14 B | `hybrid_c_heavy_hold`: bootstrap-prefix padding, copies staging → hold |
| `$21AB-$21BB` | 17 B | `hybrid_c_heavy_publish`: bootstrap-prefix padding, expands the starfield, then copies hold → window |
| `$21BC-$21C0` | 5 B | remaining zero padding of the fixed `$01A3` bootstrap prefix (36 B before) |
| `$7D40-$7E37` | 248 B | low-C record image: 242 B low C plus 6 B zero pad to the full `$F8` reservation |
| `$7E38-$7F2A` | 243 B | cold Heavy staging: the linked `HYBRID_C_HEAVY` image (0 B in 4.5a) travels in the low-C record |
| `$8400-$84F2` | 243 B | boot-only Heavy hold (idle gameplay-ring RAM after the GLUE hold `$8300-$83F9`) |
| `$7E12-$7F04` | 243 B | `HYBRID_C_HEAVY_RAM` runtime window: 0 B used, **243 B free, C-reachable** |

Boot order: the loader expands the low-C record to `$7D40`;
`publish_director_abi` publishes low C and the extension, then tail-jumps to
`hybrid_c_heavy_hold` (the former `rts` + 2 B pad), which copies the full
243 B to the hold before `stage_starfield_stream` writes `$7810-$81CF`.
After `show_loader`, `hybrid_c_heavy_publish` expands the starfield and copies
the hold to `$7E12`. `init_screen` later rebuilds the ring; nothing writes the
window afterwards (native write-watch). Bytes past the linked image are
unspecified and never executed.

Transport: still 8 DFMC records and no new record. The low-C record is 248 B raw
/ 213 B packed in 2 sectors (242 / 210 B before); a full window of
incompressible bytes packs to 458 B in 4 sectors, and a real 239-B cc65 proof
payload to 435 B in 4 sectors. The chunk loader's reviewed cold range
`$7BD0-$7F0F` now ends at `$7F2A`: the A2 display lists at `$7F10` are built
only at gameplay init, and A2 cold staging begins at `$7F2B`.

Accounting (three separate metrics):

- **Physical resident code/data:** +0 B in the linked metrics (the 31 B of boot
  copies replace zero padding already counted in `CODE`). Linked runtime
  17,502 B, simultaneous residency 19,493 B, safe residency 2,694 B unchanged.
- **Reserved envelopes:** new `HYBRID_C_HEAVY_RAM` 243 B at `$7E12-$7F04`;
  boot-only hold 243 B at `$8400-$84F2`. All others unchanged: initial content
  13,166 B, envelope 18 B, 103 boot sectors, 178 transport sectors, extension
  record 786/960 B packed, pickup record 1,161/1,277 B.
- **Reusable free capacity:** +243 B contiguous C-reachable (`HYBRID_C_HEAVY`);
  bootstrap-prefix padding 36 → 5 B; `HYBRID_C_EXT` 21 B, `HYBRID_C_SECTOR`
  8 B, ENTITY_CODE 13 B, A2 18 B and pickup fill 11 B unchanged.

Asserts: hold inside the ring and after the GLUE hold; staging after the low-C
reservation and before A2 staging; window after the pause backup and before
the A2 display lists; `HYBRID_C_HEAVY` ≤ capacity and capacity ≥ 235 B
(`src/main.s`); ld65 rejects a larger segment. Evidence:
[diagnostics/stage-2b2i-heavy-window-placement.json](diagnostics/stage-2b2i-heavy-window-placement.json).

## Roadmap 4.5b BOMBER weapon class — OWNER-SMOKE CANDIDATE (2026-09-17)

Measured on top of `984f3ae`. These rows override the rows above for this
candidate only.

| Range | Size | Candidate owner |
| --- | ---: | --- |
| `$21BC-$21BE` | 3 B | `hostile_weapon_step_masks` (period − 1 per `weapon_class`) in raw bootstrap-prefix padding |
| `$21BF-$21C0` | 2 B | remaining zero padding of the fixed `$01A3` bootstrap prefix (5 B before) |
| `$2B5B-$2C54` | 0 B net | resident `CODE` `update_fighter_projectiles`: class step gate +11 B, loop −12 B, 1 B dead pad after `rts`; every later CODE address unchanged |
| `$6264-$62A9` | 70 B | BROADSIDE builder slot, same size and address: builder 19 B, `hostile_weapon_visual_glyphs` 24 B (3 classes), `hostile_projectile_screen_code` 23 B at `$628F`, 4 B pad; `free_broadside_slot` `$76A7` unchanged |

BROADSIDE packs to 5,666 B (+4 B); transport stays 178 sectors and the XEX
23,104 B. Linked runtime 17,502 B, simultaneous residency 19,493 B, safe
2,694 B, initial content 13,166 B and envelope 18 B are unchanged. RAM, zero
page, PMG, DLI and charset ranges are unchanged; hostile codes now span
`$DA-$E6`.

## Roadmap 4.5M-M1 starfield staging swap — OWNER-SMOKE CANDIDATE (2026-09-17)

Measured on top of `9547bf0` (the 4.5b candidate). Boot and lifetime change
only: no gameplay, runtime-map, PMG, DLI, collision, GLUE/ABI/low-C/extension/
A2/pickup or ENTITY-order change; linked runtime 17,502 B, simultaneous
residency 19,493 B and safe residency 2,694 B are unchanged. These rows
override the boot-time rows above for this candidate only.

| Range | Size | Candidate owner (boot time) |
| --- | ---: | --- |
| `$40C9-$445B` | 915 B | packed STARFIELD stream A (raw bytes 0-984) in the initial block; staged at `$7810` |
| `$445C-$47DB` | 896 B | packed STARFIELD stream B (raw bytes 985-2223) in the initial block; staged at `$81FA`; 37 B before the pickup cold copy at `$4801` |
| `$7810-$7BCF` | 960 B | starfield stream A staging window (one exact `copy_pause_screen` copy, 915 B used, 45 B margin); the consumed extension cold source; ends below the GLUE cold record at `$7BD0` |
| `$7BD0-$7F2A` | 859 B | **no longer touched by starfield staging**: GLUE/ABI/low-C cold records and the Heavy image stay in place until their own publication |
| `$7E38-$7F2A` | 243 B | cold `HYBRID_C_HEAVY` image (unchanged); published once by `hybrid_c_heavy_publish`, an ascending copy to `$7E12-$7F04` (destination below the overlapping source) at the end of `publish_director_abi` |
| `$8100-$81F9` | 250 B | boot-only GLUE hold (moved from `$8300`): the head of the consumed resident staging interval (C Light state, profile cache, unowned bytes and ring rows 0-2), idle until gameplay init rewrites it |
| `$81FA-$85B9` | 960 B | starfield stream B staging window (one exact `copy_pause_screen` copy, 896 B used, 64 B margin) in idle ring/table RAM behind the GLUE hold; the idle range continues to `$8601` |
| `$8400-$84F2` | — | former boot-only Heavy hold: **retired** |
| `$7F2B-$81CF` | — | former three-copy starfield spill past the Heavy staging, over A2 staging and the ring head: **gone** |
| `$217C-$2193` | 24 B | `stage_starfield_stream` in the bootstrap prefix (replaces the retired pre-DFMC `unpack_boot_broadside_runtime`, 27 B): stream A copy from the record `stage_boot_streams` prepared, stream B copy from `starfield_packed_source_b` |
| `$20B6-$20D9` | 36 B | `unpack_starfield_runtime`: expands stream A from `$7810`, then stream B from `$81FA`, into the one continuous `$54E4` destination |
| `$20DA-$20FD` | 36 B | `boot_stage_streams` table, six records (the two starfield records are the deferred ones) |
| `$21AD-$21BA` | 14 B | `hybrid_c_heavy_publish` (the former `hybrid_c_heavy_hold` copy retargeted); the 17 B post-loader publish copy is retired |
| `$21BE-$21C0` | 3 B | remaining zero padding of the fixed `$01A3` bootstrap prefix (2 B before) |
| `$9495-$94A3` | 15 B | `.res` in ENTITY_CODE where the three pause-screen copies stood; every later ENTITY entry point keeps its address |

Boot order (unchanged except where noted): `stage_boot_streams` copies A2,
ENTITY, pickup and resident and prepares the stream A record;
`unpack_resident_runtime`; `unpack_entity_runtime`; `publish_director_abi`
(ABI, low C, extension) now tail-jumps to the single Heavy publish copy;
`stage_a2_kernel`; `stage_glue_holding` (to `$8100`) tail-jumps to
`stage_starfield_stream` (two exact 960-B copies); `init_entity_effects`;
pickup unpack; loader bitmap; `show_loader`; `unpack_starfield_runtime` (A, then
B, one destination); `layout_d_publish_glue`. The table-driven boot copier
`copy_boot_stream_backward` is stage-2 overlay code at `$21C1` that the
resident suffix replaces at step 2, which is why the deferred copies use the
resident `copy_pause_screen` (HEAD used it too, three times with a spill to
`$81CF`).

Packed STARFIELD representation: single stream 1,805 B → two independent
LZ-10/5 streams 915 + 896 = **1,811 B** (raw split at offset 985, chosen by
`scripts/build.mjs` as the smallest packed total among 16-byte-step cuts below
the largest stream-A prefix that fits 960 B; +6 B split overhead). The build
enforces A ≤ 960 B and B ≤ 960 B (physical copy windows) and a separate
reviewed total: baseline 1,811 B, hard gate **1,825 B** (= 1,819 − 1,805 + 1,811,
the same 14 B content headroom the single stream had), correction gate 1,804 B
(the open owner decision on the 1,798 B gate carried over unchanged, still 7 B
over). The single-stream gates 1,798 / 1,819 B are **superseded**, not
deleted; the two 960-B windows are not a content budget. Manifest:
`starfieldRuntime.streams`, `starfieldRuntime.packedTotalGate`.

Transport: initial content 13,166 → **13,162 B**, envelope 18 → 22 B, still
103 boot sectors and 178 transport sectors (ATR menu deadline 546 unchanged);
the eight DFMC records are unchanged. XEX 23,104 B. Reusable free capacity:
bootstrap-prefix padding 2 → 3 B; `HYBRID_C_HEAVY` 243 B, `HYBRID_C_EXT` 21 B,
`HYBRID_C_SECTOR` 8 B, ENTITY_CODE 13 B, A2 18 B and pickup fill 11 B
unchanged. The cold `$7BD0-$7F0F` range is now free of every starfield write,
which is the precondition for M2/M3 (direct-landing arena).

Asserts (`src/main.s`): A ≥ BROADSIDE reservation end and A end ≤ `$7BD0`;
B ≥ GLUE hold end and B end ≤ `$8602`; both stream windows equal one
pause-screen copy; GLUE hold ≥ `$8100` and below stream B; Heavy window below
its staging (ascending copy) and above stream A; Heavy window and staging
limits as in 4.5a. Evidence:
[diagnostics/stage-2b2k-starfield-staging-swap.json](diagnostics/stage-2b2k-starfield-staging-swap.json).

## Roadmap 4.5M-M2 cold-record relocation — OWNER-SMOKE CANDIDATE (2026-09-17)

Measured on top of `58404c6` (the 4.5M-M1 candidate). Boot-transport and
cold-lifetime change only: no gameplay, runtime-map, PMG, DLI, collision or
ENTITY-order change; linked runtime 17,502 B, simultaneous residency 19,493 B,
safe residency 2,694 B, every CODE/BROADSIDE/STARFIELD/A2/ENTITY/PICKUP/C
address and the GLUE hold are unchanged (`.lbl` diff: one added label,
`layout_d_cold_publish_complete` `$2040`). The cold records that owned
`$7BD0-$7E11` left it; M3 turns `$7BD0-$7F0F` into the direct-landing arena.
These rows override the boot-time rows above for this candidate only.

| Range | Size | Candidate owner (boot time) |
| --- | ---: | --- |
| `$7BD0-$7E11` | 578 B | **no boot, cold or runtime owner** (was GLUE `$7BD0`, ABI `$7CCA`, guard `$7D3E`, low-C `$7D40`): no DFMC record, XEX segment, staging window or hold intersects it; native write-watch 0 writes from `start` through the full lifecycle |
| `$7E12-$7F04` | 243 B | `HYBRID_C_HEAVY_RAM` runtime window, unchanged; only its first 44 B are written by the boot copy (transport capacity below) |
| `$7E38-$7F2A` | — | former cold Heavy staging in the low-C record: **gone** (`$7E12-$7F2A` keeps no cold owner) |
| `$8018-$808C` | 117 B | **ABI cold record** (LZ, 116 B packed, 2 sectors): directly after A2 staging (`$7F2B` + 237 B), inside the entity-state page; consumed by `publish_director_abi` (copy to `$8701-$8775`) before `unpack_entity_runtime` and 255,216 cycles before `init_entity_effects` clears `$8000-$80FF` |
| `$9B40-$9D31` | 498 B | **merged low-C/GLUE/Heavy cold record** (one LZ record, 457 B packed, 4 sectors): low-C image `$9B40-$9C37` (242 B used, 6 B pad to the `$F8` reservation, published to `$8B88` by `DIRECTOR_PUBLISH_LOW`), GLUE image `$9C38-$9D31` (250 B, held at `$8100` by `stage_glue_holding`); above the packed resident staging end `$9B1E` (33 B margin, build enforced) and inside the later ENTITY expansion `$9100-$9D50` |
| `$9D32-$9D5D` | 44 B | Heavy window image tail of the merged record (0 B used): transport capacity bounded by `DIRECTOR_C_PRE` at `$9D5E`; `hybrid_c_heavy_publish` copies exactly 44 B to `$7E12` (disjoint copy) |
| `$8100-$81F9` | 250 B | boot-only GLUE hold, unchanged address; filled by the `publish_director_abi` tail instead of `stage_a2_kernel` |
| `$9B14-$9B1E` | 11 B | still packed resident staging: the planned `$9B14` landing collided with the measured staging end, hence `$9B40` |

Boot order (changed where noted): `stage_boot_streams`; `unpack_resident_runtime`;
**`publish_director_abi`** (ABI `$8018 → $8701`, low C `$9B40 → $8B88`,
extension `$7810 → $8C7D`, then `stage_glue_holding` `$9C38 → $8100` and
`hybrid_c_heavy_publish` `$9D32 → $7E12`) — moved before
`unpack_entity_runtime`, whose expansion covers the merged record;
`layout_d_cold_publish_complete`; `unpack_entity_runtime`; `stage_a2_kernel`
(now tail-jumps `stage_starfield_stream` directly); `init_entity_effects`;
pickup unpack; loader bitmap; `show_loader`; `unpack_starfield_runtime`;
`layout_d_publish_glue`. Nothing else was reordered. The resident suffix is
size-neutral (`stage_glue_holding` `jmp` → `jmp`, `publish_director_abi` `jmp`
→ `jmp`), the bootstrap prefix keeps its 3 B of padding and every suffix address.

Transport (measured): 8 → **7 DFMC records** (one slot free for M3), 178 →
**177 transport sectors** (ATR menu deadline 546 → 544), initial content
13,162 B, envelope 22 B and 103 boot sectors unchanged (the 142 → 126 B
manifest sits in the fixed stage-2 reservation). Before: GLUE 250 raw / 245
packed / 3 sectors (118 B padding) + low-C 248 / 213 / 2 (22 B) + ABI 117 /
116 / 2 (119 B). After: merged 498 raw / 457 packed / 4 sectors (34 B padding)
+ ABI 117 / 116 / 2 at `$8018` (119 B). Record order: BROADSIDE 104-148,
pickup 149-158, ABI 159-160, merged 161-164, extension 165-171, pre 172,
Director 173-177. XEX 23,104 → 23,100 B (the separate GLUE segment is gone;
its bytes ride the low-C transport segment at offset `$F8`).

Accounting (three separate metrics): **physical** resident code/data 0 B
(linked runtime, simultaneous and safe residency unchanged); **reserved
envelopes** — boot-only ABI cold record 117 B at `$8018` (entity-state page),
boot-only merged cold record 498 B at `$9B40` (ENTITY expansion region),
Heavy transport capacity 243 → 44 B (transitional until the M3 arena; the
runtime window stays 243 B; build enforces `HYBRID_C_HEAVY_BYTES` ≤ 44), cold
`$7BD0-$7E11` 578 B released; **reusable free** unchanged (`HYBRID_C_HEAVY`
243 B window, `HYBRID_C_EXT` 21 B, `HYBRID_C_SECTOR` 8 B, ENTITY_CODE 13 B, A2
18 B, pickup fill 11 B, bootstrap-prefix padding 3 B).

Asserts (`src/main.s`, `scripts/build.mjs`): merged record ≥ the stage-2 chunk
staging end and above the measured packed resident staging end; merged record
+ Heavy tail ≤ `$9D5E`; Heavy staging = GLUE staging + 250; Heavy image ≤ its
transport capacity ≤ the window; the Heavy window is disjoint from its staging;
ABI record ≥ A2 staging + A2 size and ≤ `$80FF`; the ABI veneer's
`DIRECTOR_LOW_STAGING` equals the build's record address; starfield stream A
ends ≤ `$7BD0`; no record, staging window or hold intersects `$7BD0-$7E11`
(`encounterDirector.coldRecordRelocation.freedColdRange.owners` is empty).
Evidence:
[diagnostics/stage-2b2l-cold-record-relocation.json](diagnostics/stage-2b2l-cold-record-relocation.json).

## Roadmap 4.5M-M3 HYBRID_C_ARENA — OWNER-SMOKE CANDIDATE (2026-09-17)

Measured on top of `cac8657` (the 4.5M-M2 candidate). Infrastructure only: no
gameplay, PMG, DLI/VBI, collision, renderer or ENTITY-order change; every
CODE/BROADSIDE/STARFIELD/A2/ENTITY/PICKUP/LIGHT/C/ABI/GLUE address is unchanged
(`.lbl` diff: `hybrid_c_heavy_publish` and its `@copy` removed, the arena
segment symbols and `hybrid_arena_anchor` `$7BD0` added; nothing moved). These
rows override the Heavy-window rows of the 4.5a, M1 and M2 sections.

**`$7BD0-$7F0F` = `HYBRID_C_ARENA`, 832 B.** It replaces the temporary 243-B
`HYBRID_C_HEAVY` window architecture (4.5a) and its 44-B M2 transport tail.

| Range | Size | Candidate owner |
| --- | ---: | --- |
| `$7BD0-$7F0F` | 832 B | **`HYBRID_C_ARENA_RAM`** (`cfg/encounter-director.cfg`): one contiguous reusable runtime arena, resident for the whole lifetime; segments in link order `HYBRID_ASM_ARENA` (ca65 helpers linked with the ABI veneer), `HYBRID_C_ARENA` (cc65 CODE), `HYBRID_C_ARENA_RODATA` (cc65 RODATA) |
| `$7BD0` | 1 B | `hybrid_arena_anchor` (`rts`, never called): the smallest non-empty record anchor, so the arena record exists whatever a later step places here |
| `$7BD1-$7F0F` | 831 B | arena free (no writer: native watch 0 writes from `start` through the full lifecycle) |
| `$7E12-$7F04` | — | former `HYBRID_C_HEAVY_RAM` window: **part of the arena**, no separate capacity |
| `$9D32-$9D5D` | — | former 44-B Heavy tail of the merged low-C/GLUE record: **retired** (the record is 498 B `$9B40-$9D31`, 44 B margin below `$9D5E`) |
| `$21AD-$21BA` | 14 B | former `hybrid_c_heavy_publish`: zero padding in place (`.res 14`), so `hostile_weapon_step_masks` stays at `$21BB`; prefix padding 3 B at the tail unchanged |
| `$21CC-$21CE` | 3 B | former `jmp hybrid_c_heavy_publish` tail of `stage_glue_holding`: now `rts` + 2 B padding (`$21CD-$21CE`), so `publish_director_abi` stays at `$21CF` |

Link and assembly contracts: ld65 (`src/hybrid/c-asm-abi.s`, `lderror`) asserts
arena start `$7BD0`, capacity 832 B, start + capacity ≤ `$7F10`, ASM + CODE +
RODATA ≤ capacity and a non-empty anchor; ld65 also rejects any memory-area
overflow (measured: an 833-B payload fails with "overflows memory area by 1
byte" and the arena assertion). `src/main.s` asserts arena end ≤
`PLAYFIELD_DLIST_A` (`$7F10`) and ≤ A2 staging (`$7F2B`), start ≥ starfield
stream A staging end and pause-screen backup end (`$7BD0`), image 1..832 B.
`scripts/build.mjs` rechecks the same contract and that the arena record is the
only record, staging window, hold or backup intersecting `$7BD0-$7F0F`
(`residentCapacity.arena.ownersInArena`).

Transport (measured): **8 DFMC records** (the M2 slot is used), 177 → **178
transport sectors** (ATR menu deadline 544 → 546 by the unchanged formula).
The arena record: LZ, staging `$8100`, final destination `$7BD0`, sector 173, 1
sector, 1 B raw / 3 B packed, 104 B sector padding; landing is direct (ATR
stage 2 decodes it to `$7BD0`; the XEX carries a 1-B segment at `$7BD0`). Record
order: BROADSIDE 104-148, pickup 149-158, ABI 159-160, merged low-C/GLUE
161-164, extension 165-171, pre 172, **arena 173**, Director 174-178. Initial
content 13,162 B, envelope 22 B, 103 boot sectors unchanged; manifest 126 →
142 B inside the fixed stage-2 reservation; XEX 23,100 → 23,105 B; boot image
22,656 → 22,784 B. Packed record bytes 8,751 → 8,754 B. Worst case: 832
pseudo-random bytes pack to 840 B in 7 sectors (fits the 50-sector stage-2
staging).

Accounting (separate metrics, measured): **physical** linked runtime 17,502 B
unchanged, simultaneous residency 19,493 → 19,494 B (+1, the anchor), safe
residency 2,694 → 2,693 B; **reserved** `HYBRID_C_ARENA` 832 B (replaces the
243-B Heavy window reservation; +589 B reserved, all in the range M2 freed);
**reusable** arena 831 B free (was `HYBRID_C_HEAVY` 243 B), `HYBRID_C_EXT` 21 B,
`HYBRID_C_SECTOR` 8 B, ENTITY_CODE 13 B, A2 18 B, pickup fill 11 B unchanged;
**arena** capacity 832 B, used 1 B (ASM 1, C CODE 0, RODATA 0), free 831 B;
**BSS** unchanged (C 16 B, C stack 0, new zero page 0). Arena capacity is a
segment-local limit, not machine exhaustion.

Capacity proof (throwaway scratch tree, not committed): 20 cc65 functions
(775 B CODE) + a 34-B cc65 RODATA table + a 22-B ca65 helper behind the anchor
filled the arena to exactly 832 B; the record packed to 363 B in 3 sectors (180
transport sectors). Native write-watch PASS 4/4 (XEX/ATR × `$00`/`$A5`): the
832-B arena equals `build/encounter-director-code-arena.bin` at `start`, 0
writes through the full lifecycle. Boot smoke on that proof: XEX menu 392
(deadline 502); ATR menu **551 against deadline 550** (one frame over: decoding
the full record costs more than the per-sector allowance). Evidence:
[diagnostics/stage-2b2m-hybrid-c-arena.json](diagnostics/stage-2b2m-hybrid-c-arena.json).

## Emitter-independent hostile shots — OWNER-SMOKE CANDIDATE (2026-09-17)

Measured on top of `2a67684`. Only ENTITY_CODE contents shrink (the 27-B
Raider-kill projectile cleanup is removed); no segment, reservation, record or
BSS range changes. These rows override the ENTITY_CODE rows above.

| Range | Size | Candidate owner |
| --- | ---: | --- |
| `$9100-$9D15` | 3,094 B | ENTITY_CODE code (−27 B) |
| `$9D16-$9D25` | 16 B | `light_glyph` (Wingman art, bytes unchanged) |
| `$9D26-$9D35` | 16 B | `light_interceptor_glyph` (one page with the Wingman table) |
| `$9D36-$9D5D` | 40 B | free ENTITY_CODE reservation tail (13 B before) |

ENTITY packed 2,717 → 2,692 B; initial boot content 13,162 → 13,137 B (103
sectors, envelope 22 → 47 B); 178 transport sectors unchanged. Linked runtime
17,475 B, simultaneous 19,467 B, safe 2,720 B. The merged low-C/GLUE record
`$9B40-$9D31` stays inside the later ENTITY expansion.

## Roadmap 4.5c Bomber — OWNER-SMOKE CANDIDATE (2026-09-17)

Measured on top of `67bfa73` (emitter-independent hostile shots). The
`experiment/bomber-4.5c-blocked-placement` design (`8e138a8`) is placed in the
M3 arena instead of the retired `HYBRID_C_HEAVY` window; no new reservation,
record or hold. These rows override the arena, EXT/LIGHT, pickup and
`$8119-$813F` rows above.

| Range | Size | Candidate owner |
| --- | ---: | --- |
| `$7BD0` | 1 B | `hybrid_arena_anchor` (`rts`), still first |
| `$7BD1-$7BE3` | 19 B | `HYBRID_ASM_ARENA` Heavy lifecycle veneers: `enemy_recycle`, `enemy_spawn_raiders`, `heavy_publish_hull_colour` (writes `COLPM1`/`COLPM2`) |
| `$7BE4-$7D39` | 342 B | `HYBRID_C_ARENA` cc65 CODE: `heavy_publish_profile`, `enemy_c_spawn_raiders` (formation admission), `bomber_turn`, `enemy_c_heavy_tick` (4.5d hull ramp: +3 B) |
| `$7D3A-$7D5A` | 33 B | `HYBRID_C_ARENA_RODATA`: TEMPORARY 4.5 HEAVY SMOKE SCHEDULER columns (archetype, roster shape, hull colour, Light escort), profile field map, lane-sweep start, lane bounds and entry depths |
| `$7D5B-$7F0F` | 437 B | arena free (no writer: native watch 0 writes through the full lifecycle) |
| `$8119` | 1 B | `encounter_heavy_index`: **temporary** Heavy smoke schedule counter (`HYBRID_ENCOUNTER_STATE`; cc65 emits the segment in reverse declaration order), reset in `lifecycle_c_init` |
| `$811A` | 1 B | `encounter_light_index`: provisional Light schedule counter (was `$8119`) |
| `$811B` | 1 B | `heavy_archetype_offset`: selected Heavy record (0 Raider, 36 Bomber) (`HYBRID_HEAVY_STATE`) |
| `$811C` | 1 B | `heavy_hull_colour`: `$44` Raider / `$C8` Bomber (hue C green since 2026-09-23, full-HP entry of the HP ramp; it was `$88` — the allied steel's own byte); ASM publishes it, recycle restores `$44` for the capital broadside missiles M1/M2 |
| `$811D-$8121` | 5 B | ticked member scalars X, Y, direction, fire timer, turn timer (marshalled from/to `$5478-$5481` by `heavy_member_update`) |
| `$8122-$8123` | 2 B | C scratch `heavy_scratch`, `heavy_index` |
| `$8124-$813F` | 28 B | unowned |
| `$8110-$8118` | 9 B | profile cache, now copied from the **selected** Heavy record (was hardcoded Raider) |
| `$885B-$8B5F` | 773 B | `PICKUP_CODE` (+4 B: generic `weapon_class` allocator `asl/asl/asl/ora`, burst runtime passes the profile class) |
| `$8B60-$8B66` | 7 B | pickup stream zero fill (11 B before) |
| `$8C7D-$8CAE` | 50 B | `ENEMY_ARCHETYPE_DATA`: four 12-B records (Bomber at offset 36) + 2-B Light schedule |
| `$8CAF-$8EE1` | 563 B | `HYBRID_C_EXT` C (was 637 B: formation admission and profile publication moved to the arena; the Light escort admission stays here as `encounter_light_admit`) |
| `$8EE2-$8FAC` | 203 B | `LIGHT_CODE`, unchanged size |
| `$8FAD-$8FE3` | 55 B | `HEAVY_CODE` `heavy_member_update` (member marshalling + class emission), main-linked after `LIGHT_CODE` in the extension stream |
| `$8FE4-$8FFF` | 28 B | free contiguous `HYBRID_C_EXT` tail (21 B before; owner floor 16 B) |

Transport (measured): 8 records, **180 transport sectors** (178 before; ATR
menu deadline 550). Arena record LZ 392 B raw / 355 B packed, sectors 173-175;
extension record 871 B raw / 778 B packed, 7 sectors; pickup record 1,170 B;
Director moves to sectors 176-180. Initial content 13,137 → 13,132 B, envelope
47 → 52 B, 103 sectors. XEX 23,105 → 23,497 B; boot image 22,784 → 23,040 B.

Accounting (separate metrics, measured): **physical** linked runtime 17,475 →
17,479 B (+4 pickup), simultaneous residency 19,467 → 19,855 B (+388), safe
residency 2,720 → 2,332 B; **reserved** unchanged (arena 832 B, EXT 899 B);
**reusable** arena 831 → 440 B free, `HYBRID_C_EXT` tail 21 → 28 B, pickup fill
11 → 7 B, `HYBRID_C_SECTOR` 8 B, ENTITY_CODE 40 B, A2 18 B unchanged; **BSS**
+10 B in previously unowned `$811A-$8123` (C stack 0, new zero page 0).
Evidence:
[diagnostics/stage-2b2o-bomber-arena.json](diagnostics/stage-2b2o-bomber-arena.json).

## Death-frame deferral — OWNER-SMOKE CANDIDATE (2026-09-17)

Measured on top of the 4.5d Enemy Identity Freeze WIP (`7b50bd6`, XEX
`838a9686…`). Only ENTITY_CODE grows (+18 B); no BROADSIDE, CODE, A2, STARFIELD,
BSS, reservation or record range changes, and the Light art tables keep their
addresses. These rows override the ENTITY_CODE tail rows above.

| Range | Size | Candidate owner |
| --- | ---: | --- |
| `$9D16-$9D35` | 32 B | `light_glyph`, `light_interceptor_glyph` (unchanged) |
| `$9D36-$9D47` | 18 B | `player_dying_tick`: first DYING tick begins the deferred player explosion, then counts `BROAD_DEATH_TIMER` (entered by `jmp` from `update_player_death`) |
| `$9D48-$9D5D` | 22 B | free ENTITY_CODE reservation tail (40 B before) |

BROADSIDE stays 6,650 B: `apply_player_damage` spends the former
`jsr begin_player_fighter_explosion` bytes on its own `jmp update_hud_status`
tail and `update_player_death` replaces its 10-B `@dying` body with
`jmp player_dying_tick` + 7 B of `$EA` padding, so `free_broadside_slot`
`$76A7` and every BROADSIDE/CODE label are unchanged (`.lbl` diff). 182
transport sectors, initial boot content 13,150 B (envelope 34 B), ATR menu 554
against deadline 554.

4.5d Heavy BSS correction (measured from `encounter-director.lbl` and the
lifecycle listing): `HYBRID_HEAVY_STATE` is `$811B-$8125` (11 B, was 9 B at
4.5c). `$8122` `heavy_member_aux` (hit-flash/HP latch), `$8123`
`heavy_member_colour` (published to `COLPM1`/`COLPM2`), `$8124-$8125` C
scratch `heavy_scratch`, `heavy_index` (moved from `$8122-$8123`); `$8126-$813F`
unowned. The 4.5c rows above (`$8122-$8123` scratch, `$8124-$813F` unowned)
describe the 4.5c candidate only.

## Segment free tails at the current checkpoint — OWNER-SMOKE CANDIDATE (2026-09-18)

**VS65-57 five-digit score candidate (2026-11-22).** The live leading
digit uses `$00C6`, just above the reserved `$00B6-$00C5` LANCE zero page.
The ten leading Top Scores digits use `$5E00-$5E09`, cleared on cold start
with the existing two columns at `$4EEA-$4EFD`. The checked campaign load
ends at `$5DFF` and BOOST backing starts at `$5E0B`. One byte remains at
`$5E0A`. The campaign state adds one byte for the entering score. The save
sector already has a three-byte BCD field for each level's best.

The current score code uses 54 B of the 151-B retired frontend-list pad in
`ENTITY_CODE`. `ENTITY_CODE` ends at `$9D54` (9 B free) and `BROADSIDE`
ends at `$780E` (1 B free). The 481-B campaign code and state leave 1 B
before the initials. Attract uses 627 B of its 896-B run, leaving 269 B.
Boss slot D uses 1,781 B, leaving 11 B. The summary is still 1,792 B with
its level-end display list at `$0B58`. The initial block uses 12,884 B
with 44 B of envelope including its 12-B footer and occupies 101 sectors. Extension records occupy
111 sectors. See the generated tables for placements and overlap lifetimes.

Measured from `build/void-strike-65.lbl`, `build/encounter-director.lbl` and
`build/manifest.json` at HEAD (destructible debris, `5b1b6d1`, the segment
neighbour guards, and the 4.5d Bomber identity: `HYBRID_C_ARENA` 614 → 617 B,
free tail 218 → **215 B**, every other segment size-neutral). **These rows
override every earlier free-tail row in this file**; earlier sections stay as
history of how each tail moved.

**[BUILD 2026-10-03]** This table is now history as well. The current tails
are in the generated block's *Reservation free tails* table. At the 2026-10-03
build: `HYBRID_C_ARENA` 35 B (`$7EED-$7F0F`), `DIRECTOR_ABI` 11 B
(`$876B-$8775`), `PICKUP_CODE` 65 B (`$8B26-$8B66`), `DIRECTOR_C_LOW` 177 B,
the `HYBRID_C_EXT` composite 39 B, `HYBRID_C_SECTOR` 33 B, `A2_KERNEL` 19 B,
`ENTITY_CODE` 26 B (`$9D44-$9D5D`).

| Segment | Used | Real neighbour | Free tail |
| --- | ---: | --- | ---: |
| `BROADSIDE` `$5E10-$780C` | 6,653 B | `BROADSIDE_RAM` end `$7810` | **3 B** (`$780D-$780F`) |
| `HYBRID_C_ARENA` `$7BD0-$7E38` | 617 B | A2 display lists `$7F10` | **215 B** |
| `DIRECTOR_ABI` `$8701-$8775` | 117 B | `PICKUP_CODE_RAM` `$8776` | **0 B** |
| `PICKUP_CODE` `$885B-$8B5F` | 773 B | window end `$8B67` | **7 B** stream fill |
| `DIRECTOR_C_LOW` `$8B88-$8C79` | 242 B | `HYBRID_C_EXT_RAM` `$8C7D` | **3 B** |
| `HYBRID_C_EXT` + `LIGHT_CODE`/`HEAVY_CODE` `$8C7D-$8FEC` | 880 B | `$9000` | **19 B** |
| `HYBRID_C_SECTOR` `$8602-$86F1` | 240 B | window end `$86FA` | **8 B** |
| `A2_KERNEL` `$9000-$90EC` | 237 B | `ENTITY_CODE` `$9100` | **19 B** |
| `ENTITY_CODE` `$9100-$9D5C` | 3,165 B | `DIRECTOR_C_PRE` `$9D5E` | **1 B** (`$9D5D`) |

ENTITY_CODE tail detail: Light art tables `light_glyph` /
`light_interceptor_glyph` `$9D2B-$9D4A` (32 B), `player_dying_tick`
`$9D4B-$9D5C` (18 B), free `$9D5D` (1 B).

### Update 2026-09-28 — the pickup capsule moves to `PLAYER3`

MEASURED from `build/void-strike-65.map` on this branch against a detached
`main` `2c4c193` worktree built the same way. The capsule left the GTIA fifth
player for one `PLAYER3` image (owner decision, `plans/pickup-colour.md` §7
item 2), which **returns** bytes: the four `HPOSM` writes become one `HPOSP3`,
the `SIZEM`/`PRIOR` toggling and its release go, and `draw_player`/
`erase_player` stop publishing a `P3` image the screen never showed.

| Segment | `main` `2c4c193` | this branch | Real neighbour | Free tail |
| --- | ---: | ---: | --- | ---: |
| `PICKUP_CODE` `$8776-…` | ends `$8B35`, 960 B | ends **`$8B1B`**, **934 B** | collision module `$8B67` | 49 B → **75 B** |
| `ENTITY_CODE` `$9100-…` | ends `$9D58`, 3,161 B | ends **`$9D43`**, **3,140 B** | `DIRECTOR_C_PRE` `$9D5E` | 5 B → **26 B** |

**No segment start moved and no other segment changed size**, `CODE`
(`$2000-$317D`) and `RODATA` (`$317E-$3FFF`) included: the `MAIN` bytes the
change returns are absorbed by `LOADER_SPLASH_CODE_SLACK` (56 → **57 B**) and
by `white_starfield_broadside_abi_pad` (`.res 0` → **`.res 1`**), so
`free_broadside_slot` stays at its fixed `$76A7` ABI address and `RODATA`
still starts at `$317E`. Transport falls with the packed size: initial block
content 13,634 → **13,626 B** against the 13,684 B ceiling, boot **107**
sectors, extension **101**, total **208**, all unmoved.

`ENTITY_CODE_RESERVED_BYTES = $F00` describes the `ENTITY_CODE_RAM` **area**
(`$9000-$9FFF`), not the first real neighbour. `DIRECTOR_C_PRE` starts at
`$9D5E`, so `$9D5E-$9FFF` (675 B) is phantom headroom that the ca65 asserts in
`src/main.s` cannot see; the same defect class applies to `DIRECTOR_ABI`
(1 B phantom) and `DIRECTOR_C_LOW` (3 B phantom). The link-time guards added at
this checkpoint are the ones that actually fire:

| Guard | Placed in | Link |
| --- | --- | --- |
| `__ENTITY_CODE_RAM_LAST__ <= $9D5E` | `src/main.s` | `void-strike-65` |
| `__PICKUP_CODE_RAM_LAST__ <= $8B67` | `src/main.s` | `void-strike-65` |
| `__DIRECTOR_ABI_RAM_LAST__ <= $8776` | `src/hybrid/c-asm-abi.s` | `encounter-director` |
| `__DIRECTOR_C_LOW_RAM_LAST__ <= $8C7D` | `src/hybrid/c-asm-abi.s` | `encounter-director` |

`__*_RAM_LAST__` is the address **after** the last byte used in the memory area,
so the comparison is against the neighbour's first byte. `HYBRID_C_EXT` has no
linker guard because its tail is shared between two link units; `scripts/build.mjs`
refuses it there instead, and `residentCapacity.tails` now throws on any negative
tail rather than shipping the overrun in the manifest.

**Option D — Bomber standing cost (`OWNER-SMOKE CANDIDATE`, 2026-09-18).**
**Exactly** size-neutral in every segment, by construction. The skip is paid
for out of three retirements, netting to zero bytes: the 5-byte executable
`.res` pad after `HYBRID_ENEMY_RETIRE_MEMBER` (-5), 1 of the 2 bytes at
`draw_enemy_offscreen_layout_pad` (-1), and the retired `ENEMY_TARGET_Y`
round-trip inside the body copy — `sta`/`ldy` replaced by `tay` (-3, +1) —
against the `cmp ENEMY_Y,x` / `php` compare carried across the HPOS arithmetic
(+4), the `plp` / `beq` that consumes it (+3), the caller's `pla` / `pha` (+2)
and the `lda #ENEMY_Y_NEVER` sentinel (+2). So every fixed BROADSIDE
integration target keeps its address and `free_broadside_slot = $76A7` still
asserts. Removing those two pads also satisfies the standing rule against
`.res $EA` padding on executed paths. **The
table above is unchanged: `BROADSIDE` 6,653 B used / free tail 3 B,
`ENTITY_CODE` 1 B, `HYBRID_C_ARENA` 617 / 832 B with 215 B free, and no other
segment moved.** Only compression shifts: the packed BROADSIDE transport goes
5,642 → 5,644 B (+2 B) in the same 45 sectors, total transport stays 182
sectors, and the ATR menu milestone stays **554**, which is the committed boot
baseline for the ATR medium (see the note at the top of this file: the old
554-frame identity deadline is superseded; 554 is 11.08 s against a
3,000-frame / 60-second budget, with 2,446 frames of headroom). Evidence: 0 distinct miss events across 69 audited replays, worst fence
margin 1,464 cycles, and 0 stale or torn `P1`/`P2` rows across 134,880 traced
frames.

**Standing rule.** Any commit that changes a segment's size must state the
resulting free tail in its commit message and update the table above.

**Standing rule.** Any commit that grows the transport on purpose must
re-record [boot-deadline-baseline.json](boot-deadline-baseline.json) in that
same commit and state the reason in the commit message. The baseline is data
under review, not an identity: it must never move on its own.

### Update 2026-09-30 — the all-or-nothing Spread volley

[plans/spread-volley-fix.md](plans/spread-volley-fix.md). MEASURED from
`build/void-strike-65.map`/`.lbl` and `build/manifest.json` against `main`
`1c3da14`.

| Segment | `main` `1c3da14` | this branch | Real neighbour | Free tail |
| --- | ---: | ---: | --- | ---: |
| `PICKUP_CODE` `$8776-…` | ends `$8B1B`, 934 B | ends **`$8B25`**, **944 B** | collision module `$8B67` | 75 B → **65 B** |
| `CODE` `$2000-$317D` | 4,478 B | **4,478 B** | `RODATA` `$317E` | unchanged, see below |

* **`PICKUP_CODE` +10 B**: `player_fighter_spread_volley_sides` (`$8B1C-$8B25`),
  the two side-shot allocations, appended after `debris_shot_reward`, so no
  earlier `PICKUP_CODE` address moves. Extension record 2 (pickup stream +
  `HYBRID_C_SECTOR`) goes 1,120 → **1,128 B**, still **9 sectors**; a record
  holds `sectors × 128 − 21` B (the chunk footer), so 3 B remain before a tenth.
* **`CODE` size-neutral.** The fire path (`update_player_fighter_weapon_post` to
  `play_player_fighter_projectile_sound`, `$2CD0-$2D64`) was reordered so that
  `allocate_player_fighter_projectile_one` comes first and the Spread routine
  falls through into the sound. The free-slot count and the admission live
  there. What that saves (−3 B) is held as `spread_volley_code_slack`
  (`.res 3, $00`, after an `rts`, never executed), so
  `play_player_fighter_projectile_sound` stays at **`$2D65`**, every later CODE
  label stays put, and `RODATA` still starts at `$317E`. Only labels inside
  `$2CD0-$2D64` moved (the burst tables by −2 B, still inside page `$2C`).
* **Initial block content 13,626 → 13,626 B** (owner cap 13,626). Boot 107 /
  extension 101 / total **208** sectors, unchanged.

## Blocked-experiment evidence — not part of this map

The 2026-09-16 Interceptor experiment (`BLOCKED_PLACEMENT`) measured additional
sizes for `ENEMY_ARCHETYPE_DATA`, `HYBRID_C_EXT` and `HYBRID_LIGHT_STATE`. Those
numbers describe an **unbuildable** tree on branch
`experiment/interceptor-blocked-placement`, on the obsolete pre-4.3 basis, and
are deliberately **not** merged into the tables above.

Byte accounting:
[diagnostics/stage-2b2c-interceptor-blocked-placement.json](diagnostics/stage-2b2c-interceptor-blocked-placement.json).
Summary with labelled figures: [STATUS.md](STATUS.md).

## Boot transport layout — earlier `2df89da`

Light M1: 22,400 B in 175 sectors, initial content 13,113 B; the
pickup/collision record is 964 B at sectors 149-156 publishing from `$8776`,
the extension record is 742 B at sectors 164-169 expanding to `$8C7D-$8FEE`,
and later records move three sectors. Exact values: `build/manifest.json`.

The hybrid transport is 22,016 bytes in 172 occupied sectors. BRCNT loads the
13,184-byte/103-sector initial block at `$2000-$537F`; the entry point remains
`$201E`. Initial content is 13,084 B and ends at `$531B`; the remaining bytes
are transport padding.

| Initial address / ATR sectors | Size | Stored form and startup destination |
| --- | ---: | --- |
| `$2000-$21C0` | 449 B | raw bootstrap prefix |
| `$21C1-$26A9` | 1,257 B | stage-2 SIO/CRC/per-record-end/manifest overlay |
| `$26AA-$40BD` | 6,676 B | packed resident suffix; staged at `$8100-$9B13` |
| `$40BE-$478C` | 1,743 B | packed 2,145-byte starfield/music runtime; deferred staging at `$7810`, then expansion to `$54E4-$5D44` |
| `$478D-$4879` | 237 B | A2 source; staged at `$7F2B`, then copied to `$9000-$90EC` before entity/effects clear |
| `$487A-$5317` | 2,718 B | packed 3,160-byte ENTITY_CODE; copied backward to `$5318-$5DB5`, then expanded to `$9100-$9D57` |
| `$532A-$5529` | 512 B | boot-only splash blob; copied to `$0500-$06FF` by both stage-2 entries before `start`. It rides at the **tail** of the initial block, behind every packed source, so the measured addresses of the resident, starfield, A2 and ENTITY streams — and the 91-byte margin the packed starfield keeps below the pickup cold staging at `$4801` — do not move |
| `$5318-$531B` | 4 B | source-owned `DFB1` trailer |
| ATR sectors 104-148 | 5,760 B | external BROADSIDE record: 5,653 B packed / 6,650 B raw to `$5E10` |
| ATR sectors 149-155 | 896 B | 788-B pickup/collision stream; publishes 904 B to `$8800-$8B87` |
| ATR sectors 156-158 | 384 B | GLUE: 245 B packed / 250 B raw to `$7BD0-$7CC9`, then held at `$8600-$86F9` |
| ATR sectors 159-160 | 256 B | 116-B packed / 117-B ABI veneer staged at `$7CCA`, then published to `$8701-$8775` |
| ATR sectors 161-162 | 256 B | 210-B packed / 242-B low C code staged at `$7D40`, then published to `$8B88-$8C79` after resident-suffix consumption |
| ATR sectors 163-166 | 512 B | already-packed lifecycle stream, 423 B packed / 520 B raw, staged at `$7810-$79B6`, then expanded to `$8C7D-$8E84` (current record: see the step 4.4 section) |
| ATR sector 167 | 128 B | 23-B packed / 21-B C RNG code to `$9D5E-$9D72` |
| ATR sectors 168-172 | 640 B | 542-B packed / 643-B tables and high C code to `$9D75-$9FF7` |

The `DFMC` v1 manifest is 142 B for eight records. The ATR has 548 free sectors
(70,144 B).
Runtime and transport budgets remain separate; the hybrid Director
simultaneous-residency accounting reports 3,273 B safe.

## Loader-time ownership

| Range | Size | Loader role |
| --- | ---: | --- |
| `$33AF-$33D1` | 35 B | packed 202-byte loader display-list source — **[BUILD 2026-10-03, generated map: `loader_display_list_lzss` is `$33C3-$33E5`]** |
| `$381F-$3FCD` | 1,967 B | packed loader-bitmap source; `$3FCE-$3FEB` preserves its fixed residency with zero padding — **[BUILD 2026-10-03, generated map: `loader_bitmap_lzss` is `$3833-$3FE1`; the padding is `$3FE2-$3FFF`, 30 B]** |
| `$3C00-$3CC9` | 202 B | expanded loader display list after its overlapping source has been consumed; PMG DMA is disabled for this boot-only lifetime and `clear_pmg` reclaims the range afterwards |
| `$4010-$4FFF` | 4,080 B | bitmap lines 0-101 |
| `$5000-$5E0F` | 3,600 B | bitmap lines 102-191 via second LMS at `$5000` |

The raw mixed ANTIC F/E bitmap is 7,680 B. PMG and PMG DMA are disabled during
this lifetime.

## Post-loader low and display memory

| Range | Size | Gameplay/frontend owner |
| --- | ---: | --- |
| `$3800-$3AFF` | 768 B | non-DMA resident/loader data in the PMG base window |
| `$3B00-$3FFF` | 1,280 B | active single-line PMG DMA pages |
| `$4000-$4027` | 40 B | fixed gameplay HUD / frontend screen prefix |
| `$4028-$404F` | 40 B | fixed gameplay divider; never a rotating/transient backing row |
| `$4050-$43FF` | 944 B | frontend screen RAM; not used by the expanded gameplay ring |
| `$4400-$47FF` | 1,024 B | gameplay charset |
| `$4800-$4BFF` | 1,024 B | frontend charset; before frontend construction, `$4801-$4AF2` temporarily preserves the 754-byte packed pickup/code/collision stream — **[BUILD 2026-10-03, generated map: the packed pickup/collision + window streams are 1,128 B, `$4801-$4C68` (manifest `residentCapacity.pickupRecordPackedBytes`)]** |
| `$4C00-$4D1F` | 288 B | expanded Allied hull map, 32x9 |
| `$4D20-$4E3F` | 288 B | expanded Hostile hull map, 32x9 |
| `$4E40-$4E70` | 49 B | persistent runtime state through difficulty setting |
| `$4E71-$4ECA` | 90 B | hull scroll, three cached final-raster bolt tops at `$4E72-$4E74`, backing, sector, lifecycle, music, muzzle, score, and two-phase engine state |
| `$4ECB-$4ED6` | 12 B | Raider archetype/active state (legacy `Interceptor` naming in source), damage, star RNG, one byte formerly used as the row-baked far-pattern phase (far stars retired), and three compatibility scalar bytes |
| `$4ED7-$4ED8` | 2 B | allied/enemy fixed-divider versus ring muzzle-domain state; consumes the former compatibility pad without shifting later state |
| `$4ED9-$4EE9` | 17 B | menu/gameplay music and tracked-muzzle state |
| `$4EEA-$4EFD` | 20 B | ten TOP SCORES records as parallel packed-BCD low/high arrays |
| `$4EFE-$4FF7` | 250 B | late-published integration glue, including physical shell-overlap detection, active-gameplay clock tick, and capital-local debris retry |
| `$4FF8-$4FF9` | 2 B | 16-bit active-gameplay frame counter |
| `$4FFA-$4FFF` | 6 B | unassigned after loader |
| `$5000-$53FF` | 1,024 B | dedicated gameplay HUD charset |
| `$5464-$5469` | 6 B | player/enemy PairShot burst controllers |
| `$546A-$546F` | 6 B | two shared fighter-explosion records |
| `$5470-$5471` | 2 B | C-owned Raider member-state array |
| `$5472-$5477` | 6 B | C-owned Raider HP plus ASM-owned pending damage/source mailboxes |
| `$5478-$547F` | 8 B | independent X, Y, signed velocity, and fractional movement accumulators |
| `$5480-$5485` | 6 B | independent manoeuvre state, timer, and behaviour phase |
| `$5486-$5489` | 4 B | ASM selected-slot/Y scratch and weapon cursor plus C-owned live count |
| `$5CF7-$5E05` | 271 B | free tail of the starfield reservation before BOOST backing — **[SUPERSEDED 2026-09-20: `STARFIELD` now ends `$5D93`; real free is `$5D94-$5E05`, 114 B]** — **[BUILD 2026-10-03, generated map: `STARFIELD` ends `$5CDA`; the free tail is `$5CDB-$5E05`, 299 B]** |
| `$5E06-$5E0F` | 10 B | exact prior-content backing for HUD cells `$401E-$4027` while BOOST is active |
| `$780D-$780F` | 3 B | free tail of the broadside reservation |
| `$7810-$7BCF` | 960 B | pause-screen backup after cold staging is consumed |
| `$7BD0-$7CC9` | 250 B | GLUE staging until its byte-exact copy to `$8600-$86F9`; overwritten only by the later packed-starfield staging write — **[BUILD 2026-10-03, generated map: `$7BD0-$7F0F` is the `HYBRID_C_ARENA_RAM` arena since 4.5M-M3 (`$7BD0-$7EEC` used, 35 B free); GLUE travels in the merged record and is held at `$8100-$81F9`. This row and the staging rows after it, down to `$7E12-$7F04`, predate 4.5M-M2/M3]** |
| `$7810-$79B6` | 423 B | `2df89da`: cold packed lifecycle source until expansion to `$8C7D-$8E84` (520 B raw); later reclaimed by starfield staging. 4.4 candidate: 785 B `$7810-$7B20` expanding to `$8C7D-$8FE8` |
| `$7CCA-$7D3D` | 116 B | cold packed ABI source until publication to `$8701-$8775` |
| `$7D3E-$7D3F` | 2 B | cold staging guard |
| `$7D40-$7E31` | 242 B | cold low-C staging, expanded by the loader from its 210-B LZ record, until publication to `$8B88-$8C79` (the reservation runs to `$7E37`) |
| `$7E38-$7F2A` | 243 B | 4.5a candidate: cold `HYBRID_C_HEAVY` staging (used bytes only travel in the low-C record) until the ring hold copy |
| `$7E12-$7F04` | 243 B | 4.5a candidate: `HYBRID_C_HEAVY` runtime window, published after starfield expansion (see the 4.5a section) |
| `$7F05-$7F0F` | 11 B | unassigned after cold staging — **[SUPERSEDED 2026-09-20: inside the `HYBRID_C_ARENA` free tail `$7E39-$7F0F` (215 B); double-counted if both rows are summed]** |
| `$7F10-$7F69` | 90 B | expanded A2 display list A |
| `$7F6A-$7FC3` | 90 B | expanded A2 display list B |
| `$7FC4-$7FFF` | 60 B | unassigned — **[BUILD 2026-10-03, generated map: `HYBRID_LIGHT_SLOTS` `$7FC4-$7FFE`, 59 B; `$7FFF` is its 1-B free tail]** |

During cold startup only, the packed starfield uses `$7810` after the lifecycle
stream there has been expanded, and the 237-byte A2 image occupies
`$7F2B-$8017`. Startup publishes the C extension first, then A2, held glue and
starfield, so all overlaps are lifetime-safe.

## BSS and high relocated runtime

| Range | Size | Current owner |
| --- | ---: | --- |
| `$8000-$805F` | 96 B | four physical interactive-entity slots plus global state; release active limit 2 |
| `$8060-$806A` | 11 B | projectile publication/ownership fit-proof state and lower-cell scratch |
| `$806B-$807F` | 21 B | initialized alignment reserve |
| `$8080-$80F3` | 116 B | six physical effect slots plus global state; release active limit 5 |
| `$80F4-$80FF` | 12 B | persistent Encounter Director state, initialized after the entity/effects clear |
| `$8100-$9B1E` | 6,687 B | cold-start resident-suffix staging only (measured packed size at the 4.5M candidates; grows and shrinks with the resident code) — **[BUILD 2026-10-03, generated map: the packed resident suffix stages at `$8100-$9AA6`, 6,567 B (manifest `coldRecordRelocation.mergedRecord.packedResidentStagingEndExclusive`)]** |
| `$8100-$810B` | 12 B | Light M1: C Light record `$8100-$8105`, ASM render cache/scratch `$8106-$810B` — **[SUPERSEDED 2026-09-20: `HYBRID_LIGHT_STATE` is `$8100-$810F`, 16 B]** |
| `$810C-$810F` | 4 B | unowned after cold startup — **[SUPERSEDED 2026-09-20: owned, inside `HYBRID_LIGHT_STATE` `$8100-$810F`]** |
| `$8110-$8118` | 9 B | C-owned derived archetype profile cache; ASM read-only (moved from `$8776`) |
| `$8119-$813F` | 39 B | unowned after cold startup — **[SUPERSEDED 2026-09-20: `HYBRID_ENCOUNTER_STATE` `$8119-$811A` and `HYBRID_HEAVY_STATE` `$811B-$8125` take 13 B; real free is `$8126-$813F`, 26 B]** |
| `$8140-$8577` | 1,080 B | 27-row physical gameplay ring, 40 bytes per row |
| `$8578-$8592` | 27 B | logical-to-physical row low-byte table |
| `$8593-$85AD` | 27 B | logical-to-physical row high-byte table |
| `$85AE-$85B6` | 9 B | A2 list/ring publication state |
| `$85B7` | 1 B | freshly generated allied boundary cell for new muzzle tracking |
| `$85B8-$85B9` | 2 B | allied/enemy tracked-muzzle backing |
| `$85BA-$85E1` | 40 B | prepared immutable COMBAT hull row; only side cells 0–8 and 31–39 are committed, leaving transient overlays authoritative |
| `$85E2-$85E5` | 4 B | prepared-row logical row, capital section, and physical ring-destination key |
| `$85D3` | 1 B | freshly generated enemy boundary cell, safely aliasing an unused centre byte of the prepared row |
| `$85E6-$85EE` | 9 B | unowned after cold startup |
| `$85EF-$85FF` | 17 B | unowned after cold startup; `$85F2-$85FF` was the head of the retired logical far-record pool — **[SUPERSEDED 2026-09-20: all of it is owned. `CORRIDOR_PHASE_HI` `$85EF`, `HULL_DRAW_ROW_LO`/`HI` `$85F0-$85F1`, near-star tables `$85F2-$8601`. The free gap is `$85E6-$85EE`, 9 B]** |
| `$8600-$86F9` | 250 B | `$8600-$8601` near-star state — **[SUPERSEDED 2026-09-20: those two bytes are the tail of `STAR_NEAR_SCREEN_HI`; the near-star state is `$85F2-$8601`, 16 B, and `$8602` is exactly where it ends]**; `$8602-$86F9` `HYBRID_C_SECTOR_RAM` (step 4.3, accepted `b4b942e`); the boot-only GLUE hold is at `$8300-$83F9` — **[BUILD 2026-10-03, generated map: `HYBRID_C_SECTOR` is `$8602-$86D8`, 215 B, free tail `$86D9-$86F9`, 33 B; the boot-only GLUE hold is `$8100-$81F9` (manifest `integrationGlue.holdingAddress`), not `$8300-$83F9`]** |
| `$86FA-$8700` | 7 B | hybrid C Director/lifecycle mailbox and scratch; software stack 0 B, new ZP 0 B |
| `$8701-$8775` | 117 B | hybrid C/ASM Director/lifecycle ABI veneer and startup publishers — **[BUILD 2026-10-03, generated map: `DIRECTOR_ABI` is `$8701-$876A`, 106 B; `$876B-$8775`, 11 B, is its free tail]** |
| `$8776-$8857` | 226 B | Light M1 `LIGHT_RESIDENT` kernel heading the pickup/collision stream — **[BUILD 2026-10-03, generated map: `LIGHT_RESIDENT` is empty; `PICKUP_CODE` alone is `$8776-$8B25`, 944 B]** |
| `$8858-$8B60` | 777 B | PMG pickup, single-window publication scaffold, narrow effect/PairShot backing resolver, and admission helpers — **[BUILD 2026-10-03, generated map: part of `PICKUP_CODE` `$8776-$8B25`, 944 B]** |
| `$8B61-$8B66` | 6 B | zero fill of the pickup/collision stream — **[BUILD 2026-10-03, generated map: the stream fill is `$8B26-$8B66`, 65 B]** |
| `$8B67-$8B87` | 33 B | inclusive 16x15-player versus final-raster swept-8x6-bolt AABB collision module |
| `$8B88-$8C79` | 242 B | low cc65 Director code — **[BUILD 2026-10-03, generated map: `DIRECTOR_C_LOW` is `$8B88-$8BCB`, 68 B; free tail `$8BCC-$8C7C`, 177 B]** |
| `$8C7A-$8C7C` | 3 B | free tail of `DIRECTOR_C_LOW_RAM` (see the overlap note below) — **[BUILD 2026-10-03, generated map: the tail is `$8BCC-$8C7C`, 177 B]** |
| `$8C7D-$8C94` | 24 B | C `EnemyArchetype` RODATA: Raider + Light records — **[SUPERSEDED 2026-09-20: `$8C7D-$8CAE`, 50 B]** — **[BUILD 2026-10-03, generated map: `ENEMY_ARCHETYPE_DATA` `$8C7D-$8CAC`, 48 B]** |
| `$8C95-$8F69` | 725 B | C sector/high-level enemy lifecycle and Light code — **[SUPERSEDED 2026-09-20: `HYBRID_C_EXT` `$8CAF-$8EE1`, 563 B]** — **[BUILD 2026-10-03, generated map: `HYBRID_C_EXT` `$8CAD-$8F55`, 681 B]** |
| `$8F6A-$8FEE` | 133 B | Light M1 `LIGHT_CODE` late-publication kernel (extension tail) — **[SUPERSEDED 2026-09-20: `LIGHT_CODE` `$8EE2-$8FAC`, 203 B, plus `HEAVY_CODE` `$8FAD-$8FEC`, 64 B]** — **[BUILD 2026-10-03, generated map: `LIGHT_CODE` `$8F56-$8F98`, 67 B; `HEAVY_CODE` `$8F99-$8FD8`, 64 B]** |
| `$8FEF-$8FFF` | 17 B | free extension tail — **[SUPERSEDED 2026-09-20: `$8FED-$8FFF`, 19 B]** — **[BUILD 2026-10-03, generated map: `$8FD9-$8FFF`, 39 B]** |
| `$9000-$90EC` | 237 B | A2 kernel |
| `$90ED-$90FF` | 19 B | free A2 reservation tail |
| `$9100-$9D51` | 3,154 B | entity/effect/booster/projectile and H3.1 frontend runtime — **[SUPERSEDED 2026-09-20: `$9100-$9D5C`, 3,165 B]** — **[BUILD 2026-10-03, generated map: `ENTITY_CODE` `$9100-$9D43`, 3,140 B]** |
| `$9D52-$9D5D` | 12 B | free ENTITY_CODE reservation tail — **[SUPERSEDED 2026-09-20: the free tail is 1 B, `$9D5D`]** — **[BUILD 2026-10-03, generated map: the tail is `$9D44-$9D5D`, 26 B]** |
| `$9D5E-$9D72` | 21 B | cc65 Director RNG code |
| `$9D73-$9D74` | 2 B | free ENTITY_CODE reservation tail — **[CLARIFIED 2026-09-20: 2 B is right, but it is the `DIRECTOR_C_PRE` → `LEVEL1_DATA` gap, not an `ENTITY_CODE` tail]** |
| `$9D75-$9FF7` | 643 B | C Director RODATA plus high CODE — **[BUILD 2026-10-03, generated map: `DIRECTOR_C_RODATA` + `DIRECTOR_C_CODE` are `$9D75-$9FCE`, 602 B]** |
| `$9FF8-$9FF9` | 2 B | free Director reservation tail — **[BUILD 2026-10-03, generated map: the tail is `$9FCF-$9FF9`, 43 B]** |
| `$9FFA-$9FFF` | 6 B | untouched guard; not available capacity |
| `$A000-$A5FF` | 1,536 B | `SECTOR_READER` (roadmap 4.3): reader and failure screen; since M5a-S1 also the overlay run read (`$A006`), the overlay directory and the capital vector table image; since M5a-S2 the stat hooks (`$A00C-$A01B`), the level-end exit and START GAME's interim screen (the loader display and its AI pool are gone) — 1,507 B used, **29 B free**, but its transport record 10 has **8 B** left before it buys a sector (see *M5a-S1* and *M5a-S2* below) |
| `$A600-$ADFF` | 2,048 B | `LEVEL_BUFFER`, **16 sectors** since Q-1 (owner, 2026-09-23); 32 since owner decision X (2026-09-21); was 44. Since 2026-09-22 the first five sectors carry the gameplay music player — see *Music v2 §1.4* below |
| `$AE00-$BBFF` | 3,584 B | `HYBRID_C_WINDOW` (owner decision X, re-sized by Q-1): the Director link's half of decision B's window, home of the Light kernel and of roadmap 4.6's Director. Reached by its own DFMC record |
| `$BC00-$BC19` | 26 B | `READER_BSS` — **[BUILD 2026-10-03, generated map: the `READER_BSS` segment is `$BC00-$BC14`, 21 B, in a 26-B area; `$BC15-$BC19` is free]** |
| `$BC1A-$BC1F` | 6 B | `HYBRID_C_WINDOW_GUARD`: reserved, no segment, in the same shape as the `$9FFA` Director guard |
| `$BC20-$BFFF` | 992 B | OS screen when BASIC is disabled at coldstart (`RAMTOP $C0`); never available to the build |
| `$C000-$FFFF` | 16,384 B | OS ROM and I/O; not gameplay RAM |

Cold startup initializes every byte of `$8000-$80FF`. No current code, state,
charset, loader data, or staging buffer uses `$A000-$BFFF` — but since owner
decision B the build *owns* `$A000-$BC1F`: see "Owner decision B plumbing"
below.

Owner decision A (2026-09-20) changed what that window *is*. Before it, whether
`$A000-$BFFF` held RAM or the BASIC ROM depended on how the player started the
machine. `disable_basic_rom` (14 B, inside the fixed bootstrap prefix, reusing
the retired 4.5M-M3 padding) now forces `PORTB` bit 1 — preserving bit 0, bit 7
and the bank-select bits — and writes `BASICF = $01` so a warm start does not
map the ROM back in. It is called from `boot_stage2_atr_entry` before the SIO
chunk load (and, until 2026-09-30, from the executable file's
`boot_stage2_xex_entry` before `jmp start`), i.e. earlier than every write the
medium makes. The XEX is no longer published (owner decision, 2026-09-30), and
`boot_stage2_xex_entry` (14 B, `$2338-$2345`, `BOOT_STAGE2`) was removed on
2026-10-01 — see "boot-xex-reclaim" below. The window is therefore unconditionally
RAM for the whole runtime: still unused, but now *reliably* unused rather than
avoided because its contents were unknowable.

## The window at `$A000-$BFFF` — measured top (2026-09-20)

**EMULATOR-MEASURED**, Atari800 7.1.2 PAL/XL, boot smoke 8/8 PASS. The boot
smoke observer (`scripts/atari800-wall-trace.h`) now records `SDLSTL`/`SDLSTH`
(`$0230`), `MEMTOP` (`$02E5`) and `RAMTOP` (`$6A`) in every snapshot. Until
this measurement the OS's occupation of the top of the window was an
**ESTIMATE** recorded nowhere in this repository.

| BASIC at coldstart | `RAMTOP` | `MEMTOP` | `SDLSTL`/`SDLSTH` | OS screen | Usable window |
| --- | ---: | ---: | ---: | --- | ---: |
| **disabled** (`-nobasic`), XEX and ATR | `$C0` | `$BC1F` | `$BC20` | `$BC20-$BFFF`, 992 B | `$A000-$BC1F` = **7,200 B** |
| **enabled** (`-basic`), XEX and ATR | `$A0` | `$9C1F` | `$9C20` | `$9C20-$9FFF`, 992 B | all `$A000-$BFFF` = 8,192 B |

Identical on both media and both cold RAM fills (`$A5`, `$5A`), and constant
across frames 250, 300, 3050 and 3300. The frame-1 snapshot reads zero on all
eight sessions — the OS has not yet initialised those cells that early.

**Plan against `$A000-$BC1F` = 7,200 B**, not 8,192 B: a machine cold-started
without BASIC has the OS screen at the top of the window, and the game cannot
choose how the player powers the machine on.

**The second result matters more, and nobody was looking for it.** Cold-started
**with** BASIC enabled, the OS puts `RAMTOP` at `$A0` and its screen at
`$9C20-$9FFF` — **not in the window, but inside the game's own resident RAM**.
That range is occupied today by the `ENTITY_CODE` tail (`$9C20-$9D5C`),
`DIRECTOR_C_PRE`, `LEVEL1_DATA` and `DIRECTOR_C_CODE` (`$9E13-$9FF7`): 992 B of
live C Director code and data. `disable_basic_rom` unmaps the ROM but **does
not move the OS's shadows**; `RAMTOP`, `MEMTOP` and `SDLSTL`/`SDLSTH` stay
wherever coldstart put them.

Nothing breaks today: the game takes the display over completely, and MEASURED
in the same snapshots `NMIEN = $80` from frame 250 onward, so the **OS VBI NMI
is disabled**. But this is exactly the hazard the between-levels reader (roadmap
4.3) has to handle: if the reader returns to OS SIO and revives the OS VBI, that
VBI restores the display-list pointer from `SDLSTL`/`SDLSTH`, and on a
BASIC-enabled cold boot that points at `$9C20`, into Director code.

**Carry into 4.3:** the loader-mode display state must **set the OS shadows to
its own values before handing control to SIO**, not merely restore the hardware
registers afterwards. Recorded here because it is a measurement, not a design.

Evidence: `build/runtime-wall-trace/boot-smoke/report.json`, per-session
`snapshots[].sdlst` / `.memtop` / `.ramtop`.

## Music v2 §1.4 — the gameplay music player lives in the level image (2026-09-22)

Owner answer **Q-P1 ACCEPTED** (`owner-decisions-2026-09-11.md` §AB). The
gameplay music player left `STARFIELD` and became the fifth independent link:
`src/hybrid/gameplay-music.s` + `cfg/gameplay-music.cfg`, built after main so
it can reach main through the generated `build/gameplay-music-main-abi.inc`.
Its bytes are spliced into every level image behind the eight-byte header, so
the ATR reads them over SIO at START GAME (the XEX, not published since
2026-09-30, carried them as a `$A600` block). **This commit is a pure move**: the v1 score, encoding
and POKEY write stream are unchanged, byte for byte
(`tests/gameplay-music-placement.test.mjs`).

| Range | Bytes | Owner | Notes |
| --- | ---: | --- | --- |
| `$A600-$A607` | 8 | level header | `sector_reader_validate`. **Byte 7 is no longer reserved**: it is the one-based sector where LevelDef starts — **9** since hull set v1 step 2 (was 6) |
| `$A608-$A610` | 9 | `GAMEPLAY_MUSIC` vectors | frozen: `GAMEPLAY_MUSIC_START`, `GAMEPLAY_MUSIC_TICK`, `GAMEPLAY_MUSIC_RESTORE`, three `JMP`s. `build/gameplay-music-abi.inc` gives main these three constants and nothing else |
| `$A611-$A716` | 262 | player code | the **format-2** player since step 2b (plan §1.2 estimated 286) |
| `$A717-$A807` | 241 | score data | "GRA-2": 22 deduplicated 8-byte columns, two 16-byte sequences, a 10- and a 9-entry divider map, two envelopes, two AUDC bases. **No pitch table** |
| `$A808-$A87F` | **120 free** | reserved | the reservation was sized for v2 in 2a and v2 came in under it, so the transport change was paid once and step 2b moved no sectors |
| `$A880-$A997` | 280 | **level hull style** | hull set v1 step 2, below |
| `$A998-$A9FF` | 104 | sector padding | the hull block is 280 B in three sectors |
| `$AA00-$AAFF` | 256 | **LevelDef core** | roadmap 4.6 step 1 below; **read by the Director since step 2** |
| `$AB00-$ABFF` | 256 | **LevelDef payload** | roadmap 4.6 step 1, below |
| `$AC00-$AC7F` | 128 | **HullGeometry** | roadmap 4.6 step 1, below |
| `$AC80-$ADFF` | **384 free** | reserved | 3 of the 16 buffer sectors, spare inside a 13-sector image |

**The block is strictly read-only at runtime**, because the boot smoke
checksums the whole level buffer at its gameplay snapshot (frame 3300, after
`start_gameplay`) and a block that modified itself would fail that
comparison. The v1 player needed a four-byte self-modified read tail
`game_music_read_token_tail` in `ENTITY_CODE` for its pattern pointer; the
format-2 encoding reaches a column through a one-byte offset and needs none,
so **step 2b deleted that tail** and `ENTITY_CODE`'s free tail went 1 → 5 B.

**Level image and transport.** Level 1 grows **2 → 7 sectors** (256 → 896 B),
all of it outside the boot transport — **0 boot sectors, 0 DFMC chunk slots,
the frame-300 loader checkpoint untouched**. The XEX-only block at `$A600`
grows by the same 640 B. On the ATR the START GAME read grows by five
sectors.

## Roadmap 4.6 step 1 — the LevelDef pages (2026-09-23)

`docs/plans/director-4.6.md` §2, compiled by `scripts/level-compiler.mjs` from
`assets/levels/level-NN.json`. **Nothing resident reads these pages yet**: the
Director starts on the core page at step 2, the hull geometry at step 4 and the
payload at step 5. The format is frozen at this step so no later step changes
the image layout. `docs/level-authoring.md` is the field-by-field vocabulary.

| Range | Bytes | Owner | Notes |
| --- | ---: | --- | --- |
Since roadmap 4.6 step 2 this page is the Director's schedule. `src/c/director.c`
declares one C array per column of it, in a `LEVEL_CORE` bss segment
`cfg/encounter-director.cfg` places at `$AA00` with `file = ""` — no byte is
emitted into any artifact and no transport byte is spent, because the sector
reader fills the level buffer from the level image on both media.
`src/hybrid/c-asm-abi.s` asserts at LINK time that all seventeen arrays landed
on the offsets `scripts/level-compiler.mjs` writes, so a reordered declaration
is a link error rather than a misread level.

| `$AA00-$AA0F` | 16 | core header | magic `$51` (`V` in the high nibble, format 1 in the low), level number, sector and wave counts, seed, star colour, nebula, boss id, hull length step, pickup policy, debris density, spacing scale, debug start sector, 3 reserved |
| `$AA10-$AA5F` | 80 | SectorDef SoA | 8 arrays × 10 sectors: `sector_kind`, `sector_len`, `sector_caps` (packed nibbles), `sector_archetypes` (the R3 mask), `sector_hazards`, `sector_wave_first`, `sector_wave_count`, `sector_look` |
| `$AA60-$AAFF` | 160 | WaveDef SoA | 8 arrays × 20 waves: `wave_row`, `wave_flags`, `wave_archetype`, `wave_path`, `wave_count`, `wave_spacing`, `wave_entry`, `wave_member_offset` (the escort archetype for a Heavy wave) |
| `$AB00-$AB2F` | 48 | `appearance[3]` | three 16-B Light bitmaps, left cell rows 0-7 then right cell; **read since step 5** by the Light kernel's install (payload slot s at `$AB00+16(s-1)`) |
| `$AB30-$AB8F` | 96 | `path[8]` | **zero until step 6** |
| `$AB90-$ABA1` | 18 | `weapon_glyph[2]` | two 9-B looks: eight glyph rows, then the TARGET class (1 `PULSE`, 2 `LASER`, 0 unused); **read since step 5** by `build_hostile_weapon_glyphs` at gameplay start |
| `$ABA2-$ABC1` | 32 | `hull_params` | 4.8a gondola/corridor parameters; **zero** |
| `$ABC2-$ABFF` | 62 | `boss_def` | 4.7; **zero** |
| `$AC00-$AC01` | 2 | `hull_rows` | 480 on level 1, 352 on level 2, lo/hi. One of 288 / 352 / 416 / 480. **Read since step 4**: capital entry starts the row clock at `480 - hull_rows` |
| `$AC02-$AC05` | 4 | phase starts | in ABSOLUTE 8-row modules on the 480-row coordinate (step 4: a short hull is right-aligned). Level 1: aft 4, combat 14, forward 46, prow 56; level 2: 20 / 30 / 46 / 56. Drain is module 61 for every length. **Read since step 4** by `sector_c_update_capital_phase` |
| `$AC06` | 1 | `turret_density_step` | 0-3, echo for diagnostics |
| `$AC07` | 1 | reserved | zero |
| `$AC08-$AC43` | 60 | `allied_sequence` | level 1: byte-for-byte `EMIT_ALLIED_SECTOR_SEQUENCE`. A shorter hull fills modules `0 .. 59-L/8` with the engine module and ends on module 59. **Read since step 4** by `resolve_allied_sector_row` |
| `$AC44-$AC7F` | 60 | `enemy_sequence` | the same in enemy orientation; **read since step 4** by `resolve_enemy_sector_row` |

**Level image and transport.** Level 1 grows **8 → 13 sectors** (1,024 →
1,664 B), all of it outside the boot transport — **0 boot sectors, 0 DFMC
chunk slots, no resident byte moved**. The XEX-only block at `$A600` grows by
the same 640 B; on the ATR the START GAME read grows by five sectors, behind
the loader screen and after the menu milestone. Sectors 1-8 are byte-identical
to the image that shipped at `2577352` apart from header bytes 4-6, which
state the image's own length (`tests/level-compiler.test.mjs` pins the hash).

## boot-xex-reclaim — the retired XEX entry leaves the initial block (2026-10-01)

[plans/boot-xex-reclaim.md](plans/boot-xex-reclaim.md). `boot_stage2_xex_entry`
(14 B, `$2338-$2345`) and its export are gone. `BOOT_STAGE2` rides **raw** in the
initial block, so the block returns exactly 14 B: content **13,626 → 13,612 B**
(envelope 70 → 84 B), still **107** boot sectors; extension 101, total 208. The
extension records are byte-identical; the ATR differs only in sectors 1-107.
**No runtime address moved**: every runtime image in `build/` is byte-identical
to `main` `97344ad`. MEASURED.

| Initial-block range | Bytes | Was (`97344ad`) |
| --- | ---: | --- |
| `$2000-$21C0` raw bootstrap prefix | 449 | same range; six operand bytes follow the move (below) |
| `$21C1-$26EB` `BOOT_STAGE2` | 1,323 | `$21C1-$26F9`, 1,337 |
| `$26EC-$4092` packed resident suffix | 6,567 | `$26FA-$40A0` |
| `$4093-$4442` packed STARFIELD stream A | 944 | `$40A1-$4450` |
| `$4443-$4768` packed STARFIELD stream B; **152 B** before the pickup cold staging at `$4801` | 806 | `$4451-$4776`, 138 B |
| `$4769-$4855` A2 source | 237 | `$4777-$4863` |
| `$4856-$5327` packed `ENTITY_CODE` | 2,770 | `$4864-$5335` |
| `$5328-$5527` splash blob (copied to `$0500-$06FF`) | 512 | `$5336-$5535` |
| `$5528-$552B` `DFB1` trailer | 4 | `$5536-$5539` |

Inside `BOOT_STAGE2` every label after the removed entry is 14 B lower:
`copy_boot_splash_blob` `$2338`, `boot_stage2_crc16` `$25C5`,
`boot_stage2_error` `$260E`, `boot_chunk_manifest` `$262E`. The prefix keeps its
size and every instruction; the six bytes that point into the moved region
change value by −14: `start`'s `jmp boot_stage2_error` operand (`$2038`) and the
five source addresses of the `boot_stage_streams` table (`$20DA`, `$20E0`,
`$20EC`, `$20F2`, `$20F8`). `boot_entry` (24 B), `start` `$201E`,
`boot_chunk_ready` `$21AC`, `disable_basic_rom` `$21AD` and
`resident_runtime_suffix` `$21C1` are unchanged.

## boot-loading-blank-screen — the display is blank during stage 2 (2026-10-01)

[plans/boot-loading-blank-screen.md](plans/boot-loading-blank-screen.md).
`boot_stage2_atr_entry` writes `SDMCTL` = 0 and `COLOR4` = `COLOR2` right after
`copy_boot_splash_blob`, before the first SIO read. It is the consequence of the
measurement in §"The window at `$A000-$BFFF` — measured top": with BASIC mapped
at the OS cold start the OS screen is `$9C20-$9FFF`, and stage-2 records 162
(`$9B40-$9D31`), 171 (`$9D5E-$9D72`) and 204 (`$9D75-$9FCE`) land on it while
the OS VBI still displays it. **A RESET always lands there**: the OS turns it
into a cold start (`COLDST` stays `$FF`) and, without OPTION held, maps BASIC.
MEASURED.

`BOOT_STAGE2` +9 B, **1,323 → 1,332 B** (`$21C1-$26F4`); initial block content
**13,612 → 13,621 B**, still **107** boot sectors (extension 101, total 208).
Inside `BOOT_STAGE2` every label after the insertion is 9 B higher:
`copy_boot_splash_blob` `$2341`, `boot_stage2_crc16` `$25CE`,
`boot_stage2_error` `$2617`, `boot_chunk_manifest` `$2637`; the packed sources
behind it sit 9 B higher (packed starfield → pickup cold staging margin
152 → **143 B**). The prefix keeps its size and every instruction; the same six
operand bytes the reclaim moved by −14 now move by +9 (`$2038`, `$20DA`,
`$20E0`, `$20EC`, `$20F2`, `$20F8`). Every other runtime image in `build/` is
byte-identical to `main` `55cc361`.

The CRC per-bit loop stays in page `$25` (per-bit `bne` at `$25FB`, next
instruction `$25FD`, **2 B before a crossing**); two link-time `.assert`s now
hold it there.

## M5a-S2 — the level-summary screen (2026-10-03)

`docs/plans/m5-loading-boss.md` §4.8, §4.10. MEASURED from the linked images.
**No segment of the initial block or of a full extension record changed size**:
the initial block is 13,621 B, transport 107 / 102 / 209 sectors, `BROADSIDE`
6,653 B, the Light kernel 771 B, the `$AE00` window 1,444 B free — all
unchanged. The hooks in `main.s` and the Light kernel are operand-only
re-points to the reader's fixed vectors.

| Range | Bytes | Was | Is |
| --- | ---: | --- | --- |
| `$00AC-$00B5` | 10 | unclaimed | the stat block (`level-summary-abi.inc`) |
| `$0500-$0BFF` | 1,792 | splash RAM `$0500-$06FF` (boot only), `$0700-$0BFF` unclaimed | the summary module `$0500-$0B3D` (1,598 B: three entries at `$0500`/`$0503`/`$0506`, the code, its record logic and write path, the per-sector dotted-row step, its data, the level-end display list at `$0ADD` and START GAME's at `$0B01`, its state); 194 B free |
| `$0C00-$1FFF` | 5,120 | unclaimed | still unclaimed; recorded as a lever |
| `$0C00-$18FF` | 3,328 | unclaimed (M5a-S2) | M5b-S4a-i: the boss's claim (Q-B5) - charset, slot C, scratch; `$1900-$1FFF` (1,792 B) stays unclaimed |
| `SECTOR_READER` `$A000-$A5E2` | 1,507 | 1,498 | the stat vectors `$A00C-$A01B` and their hooks, the level-end exit, the session's module read and its interim screen (`sr_engaging_record` at `$A51F`, START GAME's top line, also drawn by the module), the tail-first level read, the frame tick in `wait_serial`; the loader screen, its records, the 152-B AI pool and (owner review) the dotted-row step removed. **29 B free** in RAM, but record 10 holds 1,507 of its 1,515-B capacity (12 sectors): **8 B before the reader buys a transport sector** |
| `SECTOR_READER` `$A561` | 1 | — | `sr_summary_resident`, in the transported image (0 at every cold start) |
| `SECTOR_READER` `$A592-$A5BE` | 45 | 40 | `overlay_directory`, 9 × 5 B: entry 6 the summary art (region 1, regions follow at 7 sectors), 7 the save record, 8 the summary module |
| `$7810-$7B8F` | 896 | pause backup, free at a transition | the art run's staging, copied out at once; then `$7810-$788F` the save record and `$7890-$790F` its read-back |
| `$4000-$43FF` | 1,024 | frontend screen | the summary's rows 0–11 (`$4000-$41DF`) and its picture (`$41E0-$436F`) |
| frontend charset codes 72–95 (`$4A40-$4AFF`) | 192 | unused by the menu | the region's 24 art glyphs (code 95 is the `%` of the accuracy line); rewritten at every summary |
| `LEVEL_PAYLOAD` `$AB00+184` | 10 | `hull_params` reserve (32 B, unread) | the grade block: two accuracy tiers, two 16-bit time limits, two lives-lost bounds, the bonus per tier point; `hull_params` keeps 22 B |

Disk: the summary module, sectors **584–596** (13); the save record, sector
**599**, shipped all zero; the art, four regions × 7 sectors, **600–627**.
Sectors 528–583 stay empty for M5b.

## M5a-S1 — overlay slot A and the capital vector table (2026-10-03)

`docs/plans/m5-loading-boss.md` §4.1–4.2, §4.9. MEASURED from the linked
images. **The initial block did not grow** (13,621 B before and after), no
segment changed size except the window's Light kernel and the sector reader,
and transport is unchanged: boot 107, extension 102, total 209 sectors.

| Range | Bytes | Was | Is |
| --- | ---: | --- | --- |
| `BROADSIDE` `$6CF0-$6DE7` | 248 | `update_broadside` … `update_sector_completion` | `apply_broadside_player_damage`, `apply_player_damage`, `update_hud_status`, `update_weapon_booster_hud`, `show_weapon_booster_hud` — moved down from `$7136-$722D`, byte for byte |
| `BROADSIDE` `$6DE8-$722D` | 1,094 | the damage gate and HUD, then `begin_broadside_impact`'s predecessors | `update_broadside` … `update_sector_completion`, moved up by 248 B. From `begin_broadside_impact` (`$722E`) on, every address is unchanged; `free_broadside_slot` stays `$76A7` |
| **slot A** `$6DE8-$75E7` | **2,048** | — | the first 16 sectors of the now contiguous capital code, `update_broadside` to the head of `handle_player_hull_contact`. Code only, no data and no self-modified byte: its bytes are the restore run on the disk (sectors 512–527) and are byte-compared after START GAME in every boot-smoke session. `capital_slot_a` / `capital_slot_a_end` (exported equates) |
| `BROADSIDE` `$75E8-$7666` | 127 | — | the tail of `handle_player_hull_contact`, resident outside the slot, reached only from the routine's head |
| `BROADSIDE` total | 6,653 | 6,653 | unchanged, **free tail 3 B** (`$780D-$780F`). Extension record 1 packs 5,517 → 5,494 B (44 sectors, unchanged) |
| `LIGHT_KERNEL` `$B368-$B38B` | 36 | — | the capital vector table: 12 `jmp`s appended to the kernel's five frozen vectors (`CAPITAL_VECTOR_*` in `build/director-abi.inc`). Every resident call into the capital group goes through it |
| `LIGHT_KERNEL` `$B359-$B65B` | 771 | 735 | +36 B, the table. Record 9: 653 → 689 B packed, 6 sectors (58 B left) |
| `$B65C-$BBFF` | **1,444 free** | 1,480 | the window's tail |
| `SECTOR_READER` `$A000-$A5D9` | 1,498 | 1,473 | +25 B net: the run read and the shared sector loop, the restore at START GAME, the `$A009` vector; the AI pool 304 → 152 B. **38 B free** (`$A5DA-$A5FF`); record 10 is 1,498 of 1,515 B, 12 sectors |
| `SECTOR_READER` `$A4C5-$A55C` | 152 | 304 | `ai_line_pool`, 4 × 38 B, generated from `assets/text/loader-ai-lines.json` |
| `SECTOR_READER` `$A55D` | 1 | — | `sr_slot_a_overlaid`, in the transported image so it is 0 at every cold start |
| `SECTOR_READER` `$A58E-$A5B5` | 40 | — | `overlay_directory`, 8 × {sector lo/hi, count, destination lo/hi}; entry 0 the capital slot A run, 1–7 empty |
| `SECTOR_READER` `$A5B6-$A5D9` | 36 | — | `capital_vector_image`, the window table's bytes, put back after a restore |

Reader vectors: `$A000` START GAME, `$A003` level load, **`$A006` overlay run
read** (owner Q11; it was the reserved 4.9 drain), **`$A009`** the 4.9 drain
predicate, appended.

Disk: sectors **512–527** carry the capital restore run (the resident slot A
bytes); levels keep sectors 320–511.

## The rotate gate for Heavy break-ups (2026-10-02)

`docs/plans/m3-waves-heavy.md` §9. **No resident address moved, and the
initial block did not grow** (13,621 B before and after, MEASURED). The
`BROADSIDE` zero pin keeps its label and its 120-B length; its head is code.

| Range | Bytes | Was | Is |
| --- | ---: | --- | --- |
| `BROADSIDE` `$69D7-$69E7` | 17 | the head of `hull_sequence_reserve`, zero | `world_rotate_due` (A = 1 when this frame's `update_starfield` will rotate the ring). `WORLD_ROTATE_DUE` in `src/hybrid/c-asm-abi.s`; `src/main.s` asserts the two agree |
| `BROADSIDE` `$69E8-$6A4E` | 103 | the rest of `hull_sequence_reserve` | unchanged, zero. Extension record 1 packs 5,502 → 5,517 of 5,611 B (44 sectors, unchanged) |
| `HYBRID_C_ARENA` `$7BD0-$7EEC` | 797 of 832 | 790 | +7 B of C: `enemy_c_heavy_breakup_claim` calls `world_rotate_due`. **35 B free.** Record 7: 712 → 719 B packed, 6 sectors |

Transport: unchanged, boot 107, extension 102, total 209 sectors.

## Roadmap 4.6 step 5 — the payload is live (2026-10-01)

`docs/plans/director-4.6.md` §8.3. The payload page's appearance and weapon
blocks and the sector look are read. **No resident address moved, and the
initial block did not grow** (13,621 B before and after, MEASURED); `STARFIELD`
gained a label and a link-time assert, no byte.

| Range | Bytes | Was | Is |
| --- | ---: | --- | --- |
| `$812E-$8132` | 5 | unowned | `HYBRID_LIGHT_LOOK` (row above) |
| `STARFIELD` `$57FA` | 1 | the `#$10` of `publish_dynamic_near_star_phase` | the same byte, now `near_star_pixel_load`+1 and patched at sector entry by `_asm_publish_star_pixel` ($10 white, $20 allied steel, $30 yellow). `NEAR_STAR_PIXEL_OPERAND` in `src/hybrid/c-asm-abi.s`; `src/main.s` asserts the two agree |
| `HYBRID_C_ARENA` `$7BD0-$7EE5` | 790 of 832 | 718 | +72 B of ca65: the weapon-look tail of `build_hostile_weapon_glyphs` (57) and `_asm_publish_star_pixel` (15). **42 B free.** Record 7: 649 → 712 B packed, 6 sectors |
| `HYBRID_C_EXT` `$8C7D-$8FD8` | 860 | 874 | `light_admit` +26 B (the look key, the pair key), `encounter_light_admit` −40 B (moved to the window). **39 B tail.** Record 5: 747 → 735 of 747 B packed, 6 sectors |
| `HYBRID_C_WINDOW` `$AE00-$B358` | 1,369 | 1,283 | +86 B: `encounter_light_admit` (40), the wave's look at arm time, the sky call at sector entry, the per-pair install mark. Record 8: 997 → 1,067 B packed, **8 → 9 sectors** |
| `LIGHT_KERNEL` `$B359-$B637` | 735 | 708 | +27 B: the install reads its source from `light_pair_key` and copies a payload look from `$AB00` (+26); `light_cell_resolve`'s below-range exit returns in place (+1), because the kernel's move put its far branch across a page |
| `$B638-$BBFF` | **1,480 free** | 1,593 | the window's tail |
| `DIRECTOR_RAM` | 602 of 645 | 602 | unchanged |

Transport: 101 → **102 extension sectors**, 208 → **209 total**; boot 107.

## Roadmap 4.6 step 4 — the hull length is level data (2026-09-30)

`docs/plans/director-4.6.md` §2.4, §8.2. The capital code reads the level's
HullGeometry page (`$AC00-$AC7F`, table above) instead of resident constants.
**No resident address moved and the initial block did not grow** (13,626 B
before and after, MEASURED).

| Range | Bytes | Was | Is |
| --- | ---: | --- | --- |
| `BROADSIDE` `$69D7-$6A4E` | 120 | `allied_sector_sequence` + `enemy_sector_sequence` | `hull_sequence_reserve`, 120 B of zero. The resolvers read `$AC08`/`$AC44`. Extension record 1 packs 5,583 → 5,502 B (44 sectors, unchanged) |
| `$AC00-$AC07` | 8 | unread | the `LEVEL_GEOMETRY` bss segment of the Director link (`cfg/encounter-director.cfg`, `file = ""`), C array `level_hull[8]`; `src/hybrid/c-asm-abi.s` asserts it at `LEVEL_GEOMETRY_ADDRESS` |
| `HYBRID_C_SECTOR` `$8602-$86D8` | 215 of 248 | 187 B | +28 B: the phase machine reads four phase starts from the page, and capital entry stores the row-clock start. **33 B free** (`$86D9-$86F9`). Ships in extension record 2 (`$8C80`, 1,097 → 1,120 raw, 9 sectors, unchanged) |

## Capital hull set v1 step 2 — the enemy hull style is level data (2026-09-23)

`docs/plans/hull-set-v1.md` §3 and §13. The region's enemy style travels in the
level image and is published once per gameplay start; **no resident address
moved and the initial block did not grow**.

| Range | Bytes | Owner | Notes |
| --- | ---: | --- | --- |
| `$A880` | 1 | style id | 1-4, the region |
| `$A881` | 1 | block format version | 1 |
| `$A882` | 1 | **allied `GAMEPLAY_COLPF1`** | level data (owner decision 2): `$88` in the first half of the campaign, `$84` in the second. Patched into the gameplay DLI's immediate operand, so the DLI costs what it always cost |
| `$A883-$A88F` | 13 | reserved | zero; room for a `hull_params` echo (decision F) |
| `$A890-$A92F` | 160 | enemy packed map | what `enemy_hull_packed_map` used to hold in `RODATA` |
| `$A930-$A93F` | 16 | enemy codebook | what `enemy_hull_codebook` used to hold in `BROADSIDE` |
| `$A940-$A977` | 56 | enemy surface glyphs | charset codes 70-76, copied to `$4630-$4667` |
| `$A978-$A997` | 32 | enemy collision boundaries | copied into `enemy_collision_boundaries` |

**What moved in the resident image — nothing.** The two retired ranges are held
in place, exactly as `LOADER_SPLASH_CODE_SLACK` is:

| Resident range | Was | Is |
| --- | --- | --- |
| `RODATA` 160 B at the old `enemy_hull_packed_map` | the enemy packed map | `publish_level_hull_style` (31 B) + `hull_level_publish_slack` (129 B, zero) |
| `BROADSIDE` 16 B at the old `enemy_hull_codebook` | the enemy codebook | `enemy_hull_codebook_reserve`, 16 B of zero |

Deleting either slack slides every later CODE/RODATA/BROADSIDE address, which
has cost the heaviest frame 17 cycles before; spend them deliberately, against
a re-measured baseline.

**Level image and transport.** Level 1 grows **7 → 8 sectors** (896 → 1,024 B),
again entirely outside the boot transport — **0 boot sectors, 0 DFMC chunk
slots**. The XEX-only block at `$A600` grows by 128 B; on the ATR the START
GAME read grows by one sector. The initial block **shrank** 13,682 → 13,652 B
(the retired 160 B of map are replaced by 31 B of code and 129 zero bytes,
which pack better), boot stays at **107 sectors** and total transport at 209.

**What `STARFIELD` gained — reserved: starfield expansion.** MEASURED. The
"after menu v2" column is what is actually left, and it is the row to quote:

| | before (278199a) | after 2a | after menu v2 | reserved |
| --- | ---: | ---: | ---: | ---: |
| `STARFIELD` raw | 2,198 B | 1,852 B | **1,990 B** | |
| free run tail before `HUD_BOOSTER_BACKING` `$5E06` | 140 B | 486 B | **348 B** | **348 B raw** |
| packed | 1,785 B | 1,505 B | **1,701 B** | |
| margin to the 1,804 B correction gate | 19 B | 299 B | **103 B** | **103 B packed** |
| margin to the 1,825 B hard gate | 40 B | 320 B | **124 B** | |
| staging stream margins A / B | 44 / 91 B | 44 / 371 B | **16 / 203 B** | |
| boot transport | 205 sectors | 203 sectors | **204 sectors** | |

Owner decision 2026-09-22 (`owner-decisions-2026-09-11.md` §AB.4): **every one
of those bytes is reserved for the starfield expansion** (roadmap "STARFIELD
PER SECTOR": conditional thickening in `generate_starfield_row`, per-sector
star colour). Menu v2 spent +138 B raw / +196 B packed of it — the plan costed
it at +143 B raw, and it landed under. **What is left for the expansion is
348 B raw and 103 B packed against the correction gate** (124 B against the
hard gate). Nothing else may take it.

The packed figure is the binding one, as it always is here: the v2 score is
pitch and column tables, which pack worse than code, so 138 raw bytes cost
196 packed. Staging stream A is down to **16 B** of its 960-byte window; a
further raw growth in the first 1,017 bytes of `STARFIELD` is what would
break first, not the gate.

**Owner decision A′ (2026-09-23) — the main-menu star sky spends part of that
reservation.** MEASURED on the delivered build. The decision lifted the AB.4
restriction for this feature specifically and for nothing else; the amount left
is recorded here, and only another named owner decision may lower it.

The "slower twinkle" column is the owner smoke follow-up of 2026-09-23: the
cycle table is unchanged at twelve steps and the tick divides its frame counter
by four instead, so a step lasts four frames and a whole twinkle 48. It adds two
LSRs and two constants, no second counter byte and no table growth — a 48-entry
table would have been 36 packed bytes, which neither the 7-byte `ENTITY_CODE`
margin nor the 5-byte `PICKUP_CODE` fill could pay. The one packed byte it does
cost is not code: the phase array now holds the offsets pre-multiplied by four,
and the larger values pack one byte worse.

| | after menu v2 | after the star sky | slower twinkle | left for the expansion |
| --- | ---: | ---: | ---: | ---: |
| `STARFIELD` raw | 1,990 B | 2,039 B | **2,039 B** | **309 B raw** |
| packed | 1,701 B | 1,749 B | **1,750 B** | **75 B** to the 1,825 B hard gate |
| staging stream margins A / B | 16 / 203 B | 16 / 155 B | **16 / 154 B** | |
| `PICKUP_CODE` stream fill (`$8B59-$8B66` window) | 89 B | 5 B | **3 B** | |
| `ENTITY_CODE` → BROADSIDE staging margin | 84 B | 7 B | **7 B** | |
| boot / extension / total transport | 106 / 101 / 207 | 107 / 102 / 209 | **107 / 102 / 209** | |

The sky's 49 raw bytes are star addresses, glyph bytes, phases and the four dot
shapes, all incompressible, so they cost 48 packed bytes — very nearly 1:1, and
that is the whole reason the feature cost a boot sector at all
(`diagnostics/menu-stars-alternative-a-boot-sectors.md`). The 84 bytes in
`PICKUP_CODE` are the per-frame tick, its twelve-byte cycle table and its frame
counter; that part is fixed code and does not scale with the star count, and it
is what took the extension 101 → 102 sectors. The frame divider added two more,
89 → 5 → **3 B**: that window is now all but full.

**The scarcest number in the transport is now the 7-byte `ENTITY_CODE` →
BROADSIDE staging margin**, not the packed gate: it is measured against the
packed `STARFIELD` stream, so the next thing added to `STARFIELD` hits it — and
the 16-byte staging stream A margin — long before the 75 B to the hard gate.

**New exports.** main.s exports the equates the player's own link needs:
`MUSIC_ROW_TIMER`, `MUSIC_SEQUENCE_INDEX`, `MUSIC_PATTERN_ROW`,
`MUSIC_CHANNEL_MASK`, `MUSIC_TOKEN`, `GAME_MUSIC_CH1_FREQUENCY`,
`GAME_MUSIC_CH1_CONTROL`, `GAME_MUSIC_CH2_FREQUENCY`,
`GAME_MUSIC_CH2_CONTROL`, `GAME_MUSIC_ENABLED`, `PLAYER_DYING`. The music
state block at `$4ED9` is **byte-neutral**; nothing about `$4ED9-$4EE9`
changed.

## Music v2 §10.1 — the menu player is a per-frame renderer (2026-09-22)

The v1 menu player was a per-row one: it wrote AUDF/AUDC once every eight
frames and nothing in between. The v2 player publishes all four voices every
frontend frame, because envelopes, arpeggios and drum macros are per-frame
things. What that costs in RAM:

| Where | Bytes | What |
| --- | ---: | --- |
| `STARFIELD` | 353 | `music_player_start..music_player_end` (v1: 216) |
| `STARFIELD` | 514 | `music_data_start..music_data_end` (v1: 513) |
| `$4ED9-$4EDC` | 4 | the transport counters, unchanged and byte-neutral |
| `$548A-$549D` | 20 | voice state: `MUSIC_VOICE_BASE` / `_PITCH` / `_ENVELOPE` / `_ARP` / `_ARP_START`, four each |
| `$00A2-$00AB` | 10 | four column pointers and a publication scratch pair |

`MUSIC_CHANNEL_MASK` (`$4EDD`) and `MUSIC_TOKEN` (`$4EDE`) stay where they
are and keep their sizes; the v2 menu player reads neither. They now belong
entirely to the gameplay player, which still writes the mask and uses the
token byte as its row scratch.

The menu tick costs **383-492 cycles** on an ordinary frame and **515-920** on
a row frame, the peak being a bar-load frame (MEASURED,
`tests/music-v2-runtime.test.mjs`). There is no fence in the frontend, so this
is recorded, not gated.

## Music v2 §10.2 — the gameplay theme is "GRA-2" (2026-09-22)

Step 2b replaced the v1 player and score inside the block 2a had already
sized for it. **No new sectors, no transport change, nothing taken from the
`STARFIELD` reservation** — the gameplay music does not live there any more.

| Where | Bytes | What |
| --- | ---: | --- |
| `$A608-$A807` | 512 | vectors, player and score in the level image (632 reserved, **120 free**) |
| `$4ED9-$4EDC` | 4 | the transport counters, shared with the menu player |
| `$4EDD-$4EE2` | 6 | `GAME_MUSIC_COLUMN` (2), `GAME_MUSIC_DIVIDER` (2), `GAME_MUSIC_AGE` (2) |

The six state bytes are **byte-neutral**: they replace the v1 player's cached
`GAME_MUSIC_CH*_FREQUENCY` / `_CONTROL` pairs plus `MUSIC_CHANNEL_MASK` and
`MUSIC_TOKEN`, at the same addresses. Those four symbols are gone; nothing
else read them.

`ENTITY_CODE` gained 4 B: the v1 self-modified read tail at `$9D21` is
deleted (see above), so its free tail is **5 B**, not 1.

**Channel ownership after owner answer Q-S1** (`owner-decisions-2026-09-11.md`
§AB.2): channel 1 is the music bass and is never preempted; channel 2 is the
music lead and yields only to the hit SFX; channel 3 is the engine bed;
channel 4 carries **both** the Player Fighter shot and the capital-hull
explosion. The two owners of channel 4 need no arbitration state —
`update_sound` writes the shot first and the explosion second, so the
explosion wins while its timer runs, and the shot re-asserts its control byte
every frame so it takes the channel back when the explosion ends. Both write
`AUDCTL = 0`, the value gameplay already runs at, which is the condition the
owner attached to the move.

## Roadmap 4.3 — the window has an owner (2026-09-20)

The sector reader claims the whole window. It links on its own
(`src/hybrid/sector-reader.s` + `cfg/sector-reader.cfg`, plan §4 `[C5]`) and
travels as the ninth DFMC record, RAW, landing directly at `$A000`.

| Range | Bytes | Owner | Notes |
| --- | --- | --- | --- |
| `$A000-$A5FF` | 1,536 | `SECTOR_READER` | reader, loader-mode display, failure screen, 8-line AI text pool; **1,466 B used, 70 B free**. A sixteen-line pool does not fit — see plan §1.5 `[C6]`; packing the texts is the cheaper answer if it is ever wanted, not shrinking the level buffer |
| `$A600-$ADFF` | 2,048 | `LEVEL_BUFFER` | **16 sectors** (Q-1, owner 2026-09-23; 32 since owner decision X, 2026-09-21; 44 before it), page-aligned, `file = ""` — never in any artifact. The ATR reads the level image here over SIO at START GAME (the unpublished XEX carried an XEX-only block here until 2026-09-30). **Executable since 2026-09-22**: `$A608-$A807` is the gameplay music player (music v2 §1.4, owner answer Q-P1). **13 of the 16 sectors used since roadmap 4.6 step 1** (2026-09-23): the three LevelDef pages end the image at `$AC7F`, leaving `$AC80-$ADFF` spare |
| `$AE00-$BBFF` | 3,584 | `HYBRID_C_WINDOW` | owner decision X, re-sized by Q-1 (2026-09-23): the Director link's half of the window, `cfg/encounter-director.cfg`. `HYBRID_ASM_WINDOW` + `HYBRID_C_WINDOW` + `HYBRID_C_WINDOW_RODATA` |
| `$BC00-$BC14` | 21 | `READER_BSS` | reader state; **5 B** still free before `$BC1A` (re-measured 2026-09-21, finding F7) |
| `$BC1A-$BC1F` | 6 | `HYBRID_C_WINDOW_GUARD` | unchanged: reserved, no segment loads there |
| `$00A0-$00A1` | 2 | `READER_ZP` | the `(zp),y` destination pointer. `ZEROPAGE` ends at `$9F`, so this is the first free pair. Menu music v2 took the next ten bytes, `$A2-$AB`, on 2026-09-22 |

**Two links share the window, in disjoint halves (owner decision X,
2026-09-21; the halves re-cut by Q-1, 2026-09-23).** The reader owns
`$A000-$ADFF` and `$BC00-$BC19`; the Director link owns `$AE00-$BBFF` as
`HYBRID_C_WINDOW_RAM`. Before decision X the Director's declaration covered the
whole window and was harmless only while it stayed empty; `scripts/build.mjs`
now asserts the halves cannot meet — the window record must land at the window
base and the window base must be at or above the end of the level buffer the
reader fills. Neither address is written twice: both follow from
`levelBufferSectors` in `scripts/build.mjs`, which the two configs and
`MAX_LEVEL_SECTORS` mirror. A sixteen-line AI text pool still does not fit in
the reader's own 1,536 B: the freed bytes went to code, not to text.

**Level runs on the ATR.** Level images are placed at absolute sector numbers
from a fixed base (`levelBaseSector` = 320), outside the boot transport, by
`makeAtr(payload, dataRuns)`. The base is a constant on purpose: the reader's
directory holds absolute sector numbers, so deriving them from the transport
size would make the reader's data depend on the length of its own record.
`build/level-directory.inc` is generated from the runs the build actually
placed and assembled into the reader, so the two cannot drift.

**MEASURED transport cost:** 183 → **195 sectors** over steps 3-4. ATR boot
milestones move +22 in total (loader 297 → 319, menu 554 → 576), inside the
+50 fail band; XEX milestones do not move at all. Baseline re-recorded in
`boot-deadline-baseline.json`; boot smoke 8/8, and the image at `$A600` is
now verified byte-exact against `build/level-1.bin` on every session.

### Light multiplicity step 5 and owner fix (a) (2026-09-21) — the published-slot bound

The current Light layout. It supersedes the steps 3-4 table below.

| Range | Bytes | Owner |
| --- | ---: | --- |
| `$7FC4-$7FFF` | 60 | `HYBRID_LIGHT_SLOTS` — **0 free, exactly full**: ten four-byte per-slot arrays, the cell-major backing, `light_resolve_save`, `light_cell_end`, `light_appearance_installed[]`, the three ceiling bytes and the wave bytes |
| `$8100-$810F` | 16 | `HYBRID_LIGHT_STATE` — **0 free, exactly full**: the shared scratch, the three token bytes, the admission/pair statics and `light_slot_limit` |
| `$8126` | 1 | `HYBRID_LIGHT_SCREEN` — `light_screen_slot_limit`, the published-slot bound: maintained by `light_publish` from `screen_hi`, read by `light_cell_resolve` |
| `$8127` | 1 | `HYBRID_LIGHT_ROTATE` — `light_rotate_frame`, the ring-rotate marker: stored by `advance_starfield_layers`, read by `light_take_deferrable_token` |
| `$8128` | 1 | `HYBRID_HEAVY_BREAKUP` — `heavy_breakup_pending`, the Heavy break-up's deferred-once bit (plan-4.6-placement.md §7.4 variant 2, 2026-09-22): set by `enemy_c_heavy_breakup_claim` when the kill frame's deferrable claim is refused, cleared by `heavy_spawn_breakup` when the ungated retry spawns, cleared once by `lifecycle_c_init` |
| `$8129-$813F` | **23 free** | unowned, reserved for 4.6 Director state (was 26, then 25, then 24) |
| `$AE00-$B120` | 801 | `HYBRID_C_WINDOW` — the Light C, Director link (at `$B600-$B920` before Q-1) |
| `$B121-$B3E4` | 708 | `LIGHT_KERNEL` — the Light ASM kernel, its own link (at `$B921-$BBE4` before Q-1) |
| `$B3E5-$BBFF` | **2,075 free** | Q-1 (2026-09-23): the 2,048 B the level buffer gave back, plus the 27 B tail that was there before |

**What fix (a) moved.** 19 B into a kernel with a 17-B window tail, so the
coldest thing in the window — `encounter_light_schedule_advance`, at most once
per admission — went to `HYBRID_C_ARENA`, and the bound's byte, which fits
neither full Light RAM area, became its own segment at `$8126` with named ld65
asserts against `HYBRID_HEAVY_STATE` below and the gap's end above.

**Free tails (MEASURED at the candidate).** `HYBRID_C_EXT` **19**, pickup
stream fill 236, `HYBRID_C_ARENA` **114** (718 / 832), `ENTITY_CODE` 1, A2
kernel 19, `HYBRID_C_SECTOR` window 18, BROADSIDE 3, code window **27**,
`HYBRID_LIGHT_SLOTS` **0**, `HYBRID_LIGHT_STATE` **0**, unowned `$8128-$813F`
**24**. Extension composite 874 → 877 → **880 B**. Transport 203 → 204 →
**205 sectors**, eleven DFMC records. Packed `STARFIELD` 1,780 → **1,785 B**.

**What the Heavy break-up moved (2026-09-22, plan-4.6-placement.md §7.4
variant 2, both archetypes).** MEASURED at the default build: **122 B into the
pickup stream fill** `PICKUP_CODE` — `heavy_death_feedback`,
`heavy_breakup_retry`, `heavy_spawn_breakup` and the two 10-byte offset tables
with their 3-byte archetype index — taking that fill's tail **236 → 114 B**;
**26 B into `HYBRID_C_ARENA`** for `enemy_c_heavy_breakup_claim`, taking the
arena **718 → 744 of 832, tail 114 → 88 B**; **1 B of BSS at `$8128`**, its own
segment with named ld65 asserts against both neighbours; and **0 B net in the
resident `CODE` segment** — the three bytes of `jsr heavy_breakup_retry` come
out of the seven-byte `integration_update_enemy_pad`, which shrinks 7 → 4 B, so
every later `CODE` entry keeps the address it had. Plus **3 B** into the
`HYBRID_C_EXT` composite for `lifecycle_c_init`'s clear of the new byte
(880 → **883 B**, extension-window tail 19 → **16 B**). `HYBRID_C_WINDOW` is
**unchanged at 801 B**: dropping `static` from `light_take_deferrable_token` so
the arena can call it costs nothing, because the gate was already a real
function with two callers. Code window tail still **27 B**; BROADSIDE tail
still **3 B**; `ENTITY_CODE` tail still **5 B**.

**What the debris reward moved (2026-09-22, owner decision).** MEASURED at the
default build: **25 B into the pickup stream fill** `PICKUP_CODE` for
`debris_shot_reward` at `$8A84`, taking that fill's tail **114 → 89 B**.
`ENTITY_CODE` is **unchanged**: `weapon_pickup_spawn_capsule_at` (`$9827`) and
`weapon_pickup_count_incomplete` (`$9863`) are labels, not code, and
`entity_debris_destroyed`'s `jsr` is retargeted rather than added, so resident
`CODE` is size-neutral too. No new RAM: the capsule count is the existing
`ENTITY_HP + WEAPON_PICKUP_SLOT`.

**What the rotate gate moved (2026-09-21, plan §4.6).** 1 B of state to
`$8127`, its own segment with named ld65 asserts against both neighbours; 5 B
net into `HYBRID_C_WINDOW` (`light_take_deferrable_token`, 13 B, less the
8-byte token test the forcing rule removed from the deferred-breakup retry),
which takes the code window tail 32 → **27**; 3 B into `HYBRID_C_EXT` for
`lifecycle_c_init`'s clear, tail 22 → **19**; and 6 B into `STARFIELD` for the
marker store in `advance_starfield_layers`, which re-packs that stream and
costs one transport sector (204 → **205**). Both Light RAM areas are still
exactly full and neither grew.

### Light multiplicity steps 3-4 (2026-09-21) — multi-slot, appearance pairs, the token

| Range | Bytes | Owner |
| --- | ---: | --- |
| `$7FC4-$7FFA` | 55 | `HYBRID_LIGHT_SLOTS`: ten four-byte per-slot arrays, the cell-major backing, `light_resolve_save`, `light_cell_end`, `light_appearance_installed[3]`, three ceiling bytes and four wave bytes |
| `$7FFB-$7FFF` | **5 free** | — |
| `$8100-$810E` | 15 | `HYBRID_LIGHT_STATE`: the shared scratch, the three token bytes and the four admission/pair statics the C-stack contract forces |
| `$810F` | **1 free** | — |
| `$B600-$B92B` | 812 | `HYBRID_C_WINDOW` — the Light C, Director link |
| `$B92C-$BBC5` | 666 | `LIGHT_KERNEL` — the Light ASM kernel, its own link |
| `$BBC6-$BBFF` | **58 free** | — |

**Placement pressure moved twice, and the guards caught it both times.** Step
3's multi-slot ASM overran the 1,536-B window by **143 B**, so the cold
admission path went to the `HYBRID_C_EXT` tail decision X created. Step 4's
token then took that tail to **10 B — below the 16-B owner floor** — so the
token primitive, the ceiling and the live count moved back to the window with
the hot path that asks them. Settled: extension tail **70 B**, code window
**58 B**. The window is the scarce segment now, not the extension.

**Free tails (MEASURED).** `HYBRID_C_EXT` 70, pickup stream fill 236,
`HYBRID_C_ARENA` 165, `DIRECTOR_ABI` 11, `ENTITY_CODE` 1, A2 kernel 19,
`SECTOR_READER` 70, BROADSIDE 3, `HYBRID_LIGHT_SLOTS` 5,
`HYBRID_LIGHT_STATE` 1, code window 58. Extension record 448 → 829 B.
Transport 198 → **203 sectors**, eleven DFMC records.

### Light multiplicity step 2 (2026-09-21) — the glyph install is hoisted; ceilings

The 16-byte bitmap copy used to run on **every frame of a Light's life**,
because nothing tracked what the glyph pair held and `copy_charset` rebuilds
glyphs 120-125 at each new game. C now owns that bookkeeping
(`light_appearance_installed[3]`, reset to `$FF` by `lifecycle_c_init`) and
asks for the copy once, through the tick's exclusive return `$40`.

`enemy_c_light_tick` became a wrapper around `light_tick_body`: the body runs
in **full** on the admission frame — motion, retirement and fire cadence are
unchanged — and the install only replaces the RETURN, because the kernel can
perform one action per tick. Asking the tick consumes the decision (C marks the
pair as it returns), which is safe because nothing calls it twice in a frame.

**CPU, MEASURED (`measure-population-cost-deltas.mjs`, HARD, 700 frames,
n = 282 Light-alive frames), marginal cost of one Light, pre-fence:**

| | mean | min | max |
| --- | ---: | ---: | ---: |
| `82c155b`, before this work | 412 | 381 | 1,771 |
| after step 1c | 491 | 454 | 1,886 |
| **after step 2** | **257** | **221** | **1,652** |

So the hoist itself is **−234 mean**, and steps 1a-1c had added +79 (the SoA
indexing and the vector table). Net against `82c155b`: **−155 mean, −38 %**.
The plan expected ~147; the difference is the +79 its estimate did not carry.

**The worst frame moved the other way.** Native `2-sweep-fire4`, 920 frames:
worst pre-fence 19,222 → **19,294 (+72)**, margin 6,043 → **5,983**, max wall
29,455 → 29,456, 0 miss events. The install always ran on the admission frame
too, so that frame loses nothing and gains the new admission bookkeeping —
`light_ceiling()` and the four-slot `light_live_count()`, which
`encounter_light_admit` now asks on every `enemy_spawn_raiders`. The hoist
trades ~234 cycles off every standing Light frame for ~72 on the admission
frame, which in this replay is the binding one.

| Range | Bytes | Owner |
| --- | ---: | --- |
| `$7FC4-$7FFA` | 55 | `HYBRID_LIGHT_SLOTS`: the slot arrays, `light_resolve_save`, `light_appearance_installed[3]` and the three ceiling policy bytes |
| `$7FFB-$7FFF` | **5 free** | — |
| `$B600-$B8D9` | 730 | `HYBRID_C_WINDOW` — the Light C |
| `$B8DA-$BAAD` | 468 | `LIGHT_KERNEL` — the Light ASM kernel |
| `$BAAE-$BBFF` | **338 free** | — |

The ceilings are policy BYTES, not constants, so a harness test can poke one
without a build flag; `lifecycle_c_init` restores 3 / 1 / 0 (SWARM / ELITE /
CAPITAL). The shipped SWARM ceiling stays conditional on the native
three-Light measurement of plan §4.3.

**Free tails (MEASURED).** `DIRECTOR_ABI` **0 → 11 B**:
`_asm_director_can_allocate` moved to `HYBRID_ASM_ARENA`, which is where step 3
adds the wave lock and where there is room for it; the arena is 165 B free
(was 176). `HYBRID_C_EXT` 487 → **451 B** — `lifecycle_c_init` gained the
appearance and ceiling reset, the only Light-class code still in that
composite. Code window tail 485 → 338 B. Unchanged: pickup stream fill 236,
`ENTITY_CODE` 1, A2 19, `SECTOR_READER` 70, BROADSIDE 3,
`HYBRID_LIGHT_STATE` 8. Transport unchanged at 198 sectors and the boot
milestones do not move (XEX 134/391, ATR 325/582), so the baseline is not
re-recorded.

### Light multiplicity step 1c (2026-09-21) — the backing resolver is keyed by screen address

`light_cell_resolve` used to read the Light code as a cell index. That was
sound only while there was one Light whose two codes belonged to nobody else;
with several slots both supports are gone — slot count and code count are
independent, and two slots may carry the same code. The resolver now asks
**which slot's published address owns this cell**: `dst_ptr − light_screen[slot]`
∈ `{0, 1}` with `light_screen_hi[slot] != 0`, scanning the four slots.

The glyph range stays as a **fast-path filter only** — a cell outside
`$F8..$FD` leaves in the same few cycles as before, which is the common case
for every captured cell — and it covers all three appearance pairs now, even
though only pair 0 is written before step 3, because codes 122-125 are the
retired pickup bank that no runtime path puts on screen.

| Range | Bytes | Owner |
| --- | ---: | --- |
| `$B600-$B84D` | 590 | `HYBRID_C_WINDOW` — the Light C (Director link) |
| `$B84E-$BA1A` | 461 | `LIGHT_KERNEL` — the Light ASM kernel (its own link) |
| `$BA1B-$BBFF` | **485 free** | — |
| `$7FE8` | 1 | `light_resolve_save`, the resolver's hold for the caller's X |

The caller's Y and the captured byte go on the stack, so the 16-byte shared
area at `$8100` stays whole (8 B free) for the token and wave state of plan
§2.5 and §2.4. `HYBRID_LIGHT_SLOTS_RAM` is now declared as the whole 60 B
`$7FC4-$7FFF` rather than a chosen 48, so ld65's own overflow check and the
named assert in `c-asm-abi.s` bound it against its real neighbour: **49 B used,
11 B free.**

**MEASURED.** Kernel 411 → 461 B (the resolver replaced 31 B with 81);
transport unchanged at 198 sectors and the record still 4 sectors, so the boot
milestones do not move (XEX 134/391, ATR 325/582) and the baseline is not
re-recorded. Worst pre-fence `2-sweep-fire4` 19,220 → **19,222 (+2)**, margin
6,043, max wall 29,455 unchanged, 0 miss events — the slot scan only runs on a
cell that actually holds a Light code. Every other free tail unchanged.

### Light multiplicity step 1b (2026-09-21) — the Light ASM kernel is its own link

The code window is filled by **two links** whose boundary is not a constant.

| Range | Bytes | Owner | Link |
| --- | ---: | --- | --- |
| `$B600-$B84D` | 590 | `HYBRID_C_WINDOW` + `HYBRID_C_WINDOW_RODATA` — the Light C | Director link (built first) |
| `$B84E-$B9E8` | 411 | `LIGHT_KERNEL` — the Light ASM kernel | its own link, after main |
| `$B9E9-$BBFF` | **535 free** | — | — |

`build/director-abi.inc` carries `HYBRID_ASM_WINDOW_BASE`, which **is**
`__HYBRID_C_WINDOW_RAM_LAST__` from the same build — the address after the last
byte the C half used. `scripts/build.mjs` rewrites `cfg/light-kernel.cfg` from
it, `src/hybrid/light-kernel.s` asserts at link time that its run address
really is that value and that `__LIGHT_KERNEL_RAM_LAST__ <= $BC00`, and
`scripts/formats.mjs` re-checks both against the manifest. So the halves meet
exactly, no byte is lost to a boundary, and neither half is sized by an
estimate (owner decision 2026-09-21, rejecting a fixed split).

`main.s` binds to the kernel through a **frozen five-entry vector table** at
the kernel's base and to nothing else — the shape it uses for the sector
reader's `$A000` vectors. The kernel reaches `main.s` through
`build/light-kernel-abi.inc`, generated from the linked main image: 13 call
targets, 12 data symbols and 11 constants, nine of which `main.s` now exports
so ca65 emits them into the label file.

**Free tails (MEASURED).** `HYBRID_C_EXT` 351 → **487 B** (`light_publish` and
`light_top` left; `LIGHT_CODE` keeps only `entity_debris_publish` and its two
debris helpers, 131 B); pickup stream fill 7 → **236 B** (`LIGHT_RESIDENT`'s
229 B are gone); code window tail 535 B; `HYBRID_C_ARENA` 176 B, `ENTITY_CODE`
1 B, A2 kernel 19 B, `SECTOR_READER` 70 B, `DIRECTOR_ABI` 0 B, BROADSIDE 3 B,
`HYBRID_LIGHT_SLOTS` 12 B, `HYBRID_LIGHT_STATE` 8 B, all unchanged. Extension
record 548 → 412 B raw, 507 → 371 B packed. Transport 197 → **198 sectors**,
eleven DFMC records.

**`STARFIELD` packed 1,811 → 1,780 B.** The 31-byte resolver left it, and it is
now **24 B under** the 1,804-B two-stream correction gate it had been 7 B over.
`tests/light-wingman.test.mjs` "Light kernel placement…" passes again for the
first time since 4.5M-M1. Whether that closes the open owner decision is the
owner's call, not this change's; the number is reported, not acted on.

### Light multiplicity step 1a (2026-09-21) — SoA slot state, Light C in the window

| Range | Bytes | Owner | Notes |
| --- | ---: | --- | --- |
| `$7FC4-$7FF3` | 48 | `HYBRID_LIGHT_SLOTS` | ten four-byte per-slot arrays plus one cell-major eight-byte backing array (`LIGHT_SLOT_COUNT` 4 × `LIGHT_CELL_COUNT` 2). Was 60 B unassigned; **12 B free** |
| `$7FF4-$7FFF` | 12 | — | still unassigned |
| `$8100-$8107` | 8 | `HYBRID_LIGHT_STATE` | the SHARED Light scalars only: `light_slot`, `light_scratch`, `light_slot_save`, `light_target_x` and three C-private temporaries. Was 16 per-Light scalars |
| `$8108-$810F` | 8 | — | free inside the same 16-B area, for the token (plan §2.5) and wave (§2.4) bytes |

The backing is **one cell-major array**, not the two per-slot arrays plan §2.1
spells out: the erase and render loops index backing by CELL (`lda
LIGHT_BACKING0,y`, y = 0..1), so two four-byte arrays would put slot 1's cell 0
where cell 1 belongs. Same eight bytes; the slot selects the base, the cell the
index. `light_leaderless` and `light_post_burst_slot` are gone — the first is
now the `light_state` value (1 escort, 2 free), the second one add at reload.

**Free tails (MEASURED).** `HYBRID_C_EXT` **19 → 351 B** — the Light C left it
for the window, and this is the largest resident hole since 4.3 Stage 1;
`HYBRID_C_WINDOW` 946 of 1,536 B free (590 used); `HYBRID_C_ARENA` 187 → 176 B
(`sector_c_drain_clear` gained the slot indexing); `HYBRID_LIGHT_SLOTS` 12 B;
`HYBRID_LIGHT_STATE` 8 B; `SECTOR_READER` 70 B, `ENTITY_CODE` 1 B, pickup
stream fill 7 B, A2 kernel 19 B, `DIRECTOR_ABI` 0 B, BROADSIDE 3 B, all
unchanged. Extension record 880 → 548 B raw, 787 → 507 B packed. Transport
195 → **197 sectors**, ten DFMC records. `STARFIELD` is untouched at 1,811 B
packed: the resolver has not moved yet (step 1c).

### Owner decision X (2026-09-21) — buffer 44 → 32 sectors, window at `$B600`

`MAX_LEVEL_SECTORS` 44 → 32, `LEVEL_BUFFER_RAM` `$1600` → `$1000`,
`BASIC_WINDOW_RAM` `$A000/$1C1A` → `HYBRID_C_WINDOW_RAM` `$B600/$0600`,
`MAX_CHUNKS` / `CHUNK_MAX_COUNT` 9 → 10.

**Free tails at this checkpoint (MEASURED, window still empty).**
`HYBRID_C_WINDOW` 1,536 of 1,536 B free; `LEVEL_BUFFER` 32 sectors against a
2-sector level-1 image; `BOOT_STAGE2` 751 B free (767 before: the tenth
manifest slot costs 16 B, as the 8 → 9 step measured). Every other tail
unchanged and measured: `HYBRID_C_EXT` 19 B, `ENTITY_CODE` 1 B, pickup stream
fill 7 B, A2 kernel 19 B, `DIRECTOR_ABI` 0 B, `HYBRID_C_SECTOR` 18 B,
`HYBRID_C_ARENA` 187 B, BROADSIDE 3 B, `SECTOR_READER` 70 B.

**Below `$A000` this step is not byte-identical, and cannot be.** The tenth
manifest slot grows the stage-2 reservation by 16 B, which moves five address
operands in the boot copier (`$20DB-$20F9`, each +16) — the only other change.
Every resident gameplay image is byte-identical: MAIN `CODE`/`RODATA`,
`STARFIELD`, `BROADSIDE`, `ENTITY_CODE`, `PICKUP_CODE`, the A2 kernel and
every Director image. The reader image changes by exactly one byte, the
`cmp #MAX_LEVEL_SECTORS+1` operand at reader offset 865 (45 → 33).

### Q-1 (owner decision 2026-09-23) — buffer 32 → 16 sectors, window at `$AE00`

Roadmap 4.6 step 1 (`docs/plans/director-4.6.md` §3.1, §11 item 2). The same
four constants as decision X, in the same direction: `levelBufferSectors`
32 → **16** (`scripts/build.mjs`), `MAX_LEVEL_SECTORS` 32 → **16**
(`src/hybrid/sector-reader.s`), `LEVEL_BUFFER_RAM` `$1000` → **`$0800`**
(`cfg/sector-reader.cfg`) and `HYBRID_C_WINDOW_RAM` `$B600/$0600` →
**`$AE00/$0E00`** (`cfg/encounter-director.cfg`). One more edit decision X did
not need: the Light kernel's own `lderror` floor in `src/hybrid/light-kernel.s`,
`__LIGHT_KERNEL_RUN__ >= $B600` → **`>= $AE00`**, because the kernel's link
follows the Director half down.

**Why 16.** A 4.6 level image is 13 sectors at its worst — header and gameplay
music 5, hull block 3, LevelDef core page 2, payload page 2, HullGeometry page
1 — so 16 sectors carry every level with **3 spare**, and the 2,048 B released
go where roadmap 4.6's code has to live. The Director's net need is ~400 B
(ESTIMATE) and the 4.7 boss controller 300-500 B (ESTIMATE); the window's free
tail is **2,075 B**.

**Free tails at this checkpoint (MEASURED).** `HYBRID_C_WINDOW` **2,075** of
3,584 B free — 1,509 used, unchanged: the Light C half is the same 801 B and
the Light ASM kernel the same 708 B, at addresses 2,048 B lower.
`LEVEL_BUFFER` 16 sectors against an 8-sector level-1 image. Every other tail
is unchanged: the step moves two links and no bytes.

**Transport is untouched**, which is the point of doing it first: boot **107**
sectors, extension **102**, total **209**, initial block content **13,652 B** of
13,684, ATR menu **603** frames (+7 on the 596 baseline, 3 warn frames left),
XEX 28,390 B and ATR 92,176 B — every figure identical to `3da3dc9`. The window
record carries the same 801 raw / 629 packed bytes to a different address, so
only its destination field and the reader's `cmp #MAX_LEVEL_SECTORS+1` operand
change in the artifacts, plus the addresses inside the two relocated links.

---

## Owner decision B plumbing — the window is open (2026-09-20)

The window is now part of the build's address space. **Superseded in part by
roadmap 4.3 above, which put the reader in it**; the plumbing below is still
the mechanism, and the "nothing has moved into it" note now reads as the state
this section was written in.

| Piece | Where | What it does |
| --- | --- | --- |
| `HYBRID_C_WINDOW_RAM` | `cfg/encounter-director.cfg` | `start = $AE00, size = $0E00, type = ro, file = %O` — the Director link's half (Q-1, 2026-09-23; `$B600, size = $0600` under owner decision X; `$A000, size = $1C1A` before it) |
| `HYBRID_C_WINDOW_GUARD` | same | `start = $BC1A, size = $0006, type = ro, file = ""` — reserved, no segment loads there |
| `HYBRID_ASM_WINDOW`, `HYBRID_C_WINDOW`, `HYBRID_C_WINDOW_RODATA` | same | `load = HYBRID_C_WINDOW_RAM, type = ro` — the last MEMORY area in the config, so their bytes close `encounter-director-combined.bin` |
| ld65 assert | `src/hybrid/c-asm-abi.s` | `__HYBRID_C_WINDOW_RAM_LAST__ <= $BC00`, `lderror`, `"HYBRID_C_WINDOW reaches the sector reader BSS at $BC00"` — the real upper neighbour, plus `__HYBRID_C_WINDOW_GUARD_START__ = $BC1A` |
| Chunk loader (host) | `scripts/chunk-loader.mjs` | destinations up to `$BC1F` accepted; `$BC20` upwards refused as `"chunk destination enters the OS screen above $BC1F"`. `MAX_CHUNKS` 8 → 9 → **10** (owner decision X) |
| Chunk loader (guest) | `src/main.s` `BOOT_STAGE2` | the same bound, twice: record end `<= $BC20` and destination page `< $BD`. `CHUNK_MAX_COUNT` 8 → 9 → **10** |
| XEX (retired 2026-09-30) | `scripts/build.mjs` | emitted a 2-B `INITAD` record between the first block and every later one **whenever a block landed at or above `$A000`**, so the binary loader called `disable_basic_rom` before placing it. The XEX is no longer published, so no such record exists |

**Why the XEX needed the INITAD record (history).** The ATR is safe by construction:
`boot_stage2_atr_entry` calls `disable_basic_rom` before the first SIO read, so
every record is published into RAM. The XEX is not: its blocks are placed by the
binary loader, and `RUNAD` (`boot_stage2_xex_entry`) only runs *after* the whole
file is loaded. A block at `$A000` in a XEX started with BASIC enabled would be
written into the ROM and lost. `INITAD` (`$02E2`) is called by the loader as
soon as the record that writes it has been placed, and `disable_basic_rom`
already lives in the fixed bootstrap prefix at `$21AD`, inside the first block.

**MEASURED cost of `MAX_CHUNKS` 8 → 9:** `BOOT_STAGE2` `$4EF` → `$4FF` B, +16 B
exactly (the extra manifest record), inside its `$800` reservation — 767 B
still free. The boot payload stays 104 sectors, so the ATR menu frames do not
move.

**MEASURED proof that the window is real.** An inert 16-byte record
(`"VS65WINDOW" $A0 $00 $BC $1F $DE $AD`) was landed at `$A000` as the ninth DFMC
record and read back **byte-exact at frames 3050 and 3300 on all eight cold boot
sessions** — XEX and ATR, cold RAM fills `$A5` and `$5A`, BASIC enabled and
disabled — with `PORTB` bit 1 set in every snapshot. The two BASIC-enabled XEX
sessions are the interesting ones: they prove both that the ROM is unmapped and
that the `INITAD` record works. The probe was then removed, because its own DFMC
record costs one ATR transport sector (183 → 184, ATR menu 554 → 556 of a +50
band) and that sector pushes the `-nobasic` ATR loader raster past the boot
smoke's **fixed frame-300** observation — the margin there is only 3 frames
(loader milestone 297 → 299). The first real window record pays that sector and
must deal with the frame-300 checkpoint; the boot smoke keeps a standing
`PORTB` bit 1 assertion and reads the window back automatically as soon as it
carries content again. Evidence:
[diagnostics/owner-decision-b-basic-window.json](diagnostics/owner-decision-b-basic-window.json).

**Free tails after this change (measured, size-neutral below `$A000`).**
`BASIC_WINDOW` 7,194 of 7,194 B free; `BOOT_STAGE2` 767 B free (785 before);
every other tail unchanged: BROADSIDE 3 B, `HYBRID_C_ARENA` 440 B,
`DIRECTOR_ABI` 0 B, `HYBRID_C_SECTOR` 8 B, pickup stream fill 7 B,
`DIRECTOR_C_LOW` 3 B, `HYBRID_C_EXT` 28 B, A2 kernel 19 B, `ENTITY_CODE` 22 B.

## Boot-only ENTITY_CODE staging lifecycle — earlier `2df89da`

The packed ENTITY_CODE source is `$487A-$5317`. Its backward copy to
`$5318-$5DB5` is 2,718 B and begins exactly after the source. The staging end is
90 B below BROADSIDE at `$5E10`. After expansion to `$9100-$9D57`, the staging
range is released. The later starfield destination `$54E4-$5D44` overlaps that
released range over 2,145 B; both lifetimes are ordered and never coexist.
Loader-resident RAM after startup remains 0 B.

## PMG ownership

| Range | Owner after loader |
| --- | --- |
| `$3B00-$3BFF` | missiles: **M1-M3 capital broadside warning/impact only** since 2026-09-28. The fighter pickup left this plane with the GTIA fifth player (`plans/pickup-colour.md` §7 item 2), so the broadside is now its sole writer and a non-empty row in an `OPEN` frame is residue by definition — the runtime trace watches it as `missile_plane_rows` |
| `$3C00-$3CFF` | P0 Player Fighter hull |
| `$3D00-$3DFF` | P1 monochrome body of Raider slot 0; in the boss sector the VOID LANCE reticle (M6; off from the launch to the torpedo's end) and the torpedo's hull while it flies (journal §BL 5; `COLPM1` the lasers') |
| `$3E00-$3EFF` | P2 monochrome body of Raider slot 1; in the boss sector the VOID LANCE torpedo's exhaust and its explosion (journal §BL 5; `HPOSP2` the torpedo's while it flies or explodes, 0 otherwise; `COLPM2` the lasers') |
| `$3F00-$3FFF` | P3 **fighter pickup capsule** in `COLPM3` (the boost colour in `OPEN`, `$28` in capital states), and the player explosion's outer mask. The Player Fighter engine image left this plane on 2026-09-28: no plume bit ever reached a pixel, every one lay under a hull bit |

Current fighter projectiles are ANTIC 4 PairShot overlays. Five Player Fighter
slots and five enemy slots share one movement/erase/render foundation. Each
logical record owns one screen cell whose fixed glyph depicts two pulses; the
enemy controller admits at most five shots across the formation. Broadside
owns a separate three-slot pool.

## Gameplay charset allocation

Glyphs 126-127 are the left/right halves of the connected BROADSIDE bolt.

| Glyphs | Owner |
| --- | --- |
| 0 | blank |
| 1-6 | far/near stars |
| 7-10 | Player Fighter body helpers |
| 11-46 | Player Fighter PairShot compatibility glyphs |
| 47-56 | Spread Shot overlap-composite scratch |
| 57-58 | gameplay helpers |
| 59-89 | capital hulls |
| 90-109 | hostile weapon visuals: `weapon_class` c at 89+c (left phase) and 99+c (right phase); 90/100 `PULSE`, 91/101 `LASER`, 92/102 reserved `BOMBER`; the rest are never published. Since roadmap 4.6 step 5 a level's payload may replace the `PULSE`/`LASER` glyphs at gameplay start |
| 110-117 | debris |
| 118-119 | transient fragments |
| 120-125 | Light appearance pairs 0-2 (120/121, 122/123, 124/125): each holds the bitmap of the look its pair was admitted for - the Wingman or Interceptor art, or since roadmap 4.6 step 5 a payload look |
| 126-127 | connected BROADSIDE bolt (left/right halves; bit 7 selects the Hostile colour bank) |

Build-time range assertions, linker overlap checks, payload parity tests, and
cold-RAM tests are the enforcement mechanism for this snapshot.


## Boss death breakup B — shake candidate phase reuse (2026-10-23)

After combat: bootstrap over dead F $5200–$53FF (157 useful / 512 disk B),
engine over dead C/D $1000–$1DFF (2559 useful / 2560 disk B, 1025 B code
capacity free). The 512-B buffer $1E00–$1FFF now also holds the crown's two
rows, with an independent front flag. No resident/display-list slot grows.

E stays within $4C00–$4E3F: private active header/list $4CA0–$4CFB (92 B),
existing shadow $4C40–$4C99, RNG save/copy temporaries $4D1D–$4D1F, C policy
state $4D20–$4D36 (23 B), crown-front flag $4D60, zero row $4DA0–$4DDF (64 B).
Used span ends at $4DE0: 480 B, 96 B above it within the unchanged 576-B cap.
These aliases are phase-exclusive with combat. Entity RNG is restored before
summary. VSCROL returns to zero and the normal 90-B A layout before handoff.

The read-time 46-B safe DLI still occupies the former 47-B card slot in A;
its whole C preparation stays 81 B. The existing glyph guard/restore, PMG P0
and HUD storage are unchanged. Post-read top DLI uses a direct vector; no
read-time or fight DLI instruction changes. No new permanent allocation.

Breakup disk 720–743 occupies 24 of 32 sectors; 744–751 are the eight left.
Campaign total unplaced space is 558 of 1040. Install remains 383 B; entry
runs, window end $B8FB, start, DIRECTOR_RAM/C_LOW, lance and page 4 unchanged.
[Candidate proof](diagnostics/boss-death-shake-2026-10-23/README.md).

The checked boss-death bootstrap's existing four-sector reservation
(`$5200-$53FF`) holds the two 8×10 PMG spark masks at `$53E0-$53F3`.
This range belongs to the death effect from bootstrap load through breakup.
