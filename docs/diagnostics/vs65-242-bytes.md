# VS65-242 (T11, T12, T14) · Harpoon, Rail Jack, Sledge: run bytes and flown placements

**Result:** all three types are built and committed **unbound**; each has a
candidate run that links on its debut level. Two of the three have a
placement that keeps every flown gate.

| Type | Debut run (of 1,405 B) | Free | New kit verb | Best debut placement | Gates (natural PILOT / ACE) |
| --- | ---: | ---: | --- | --- | --- |
| Harpoon | L9 beside the Shutter: **1,401** | 4 | none (the player-column target, trimmed) | L9 s5 w2 talon Interceptors | ROOKIE clean; PILOT P7 L9→L10 7.8 s; ACE P7 L9→L10 0.8 s; P2 6/6 kills (over 90 %) |
| Rail Jack | L10 beside the Barb Mine: **1,264** | 141 | none | **L10 s1 w2 fork Interceptors, lanes 96/152** | **clean** (R / P / A); P2 3/6 kills |
| Sledge | L12 alone: **1,157** | 248 | `KIT_HAS_ENTRY_ROW` (10 B) | **L12 s1 w1 recall Wingmen, lanes 200/48** | **clean** (R / P / A); P2 0/6 kills at HP 3, **3/6 with a 0-B HP 1 tune** (also clean) |

- **The type files are committed unbound.** The normal build is
  byte-identical to the base: the ATR, the boot image, all 12 shipped runs,
  the hit probe and the region probe. Only the test-only kit probe run
  changes: it compiles the trimmed player-column target.
- **The bindings are the owner's** (section 5).
- **Context:**
  - **Base:** `feat/vs65-236-sever-gfx` `4256fe2` (ATR `454bce5e…`), the
    Sever bound on L8 / L11.
  - **Branch:** `docs/vs65-242-harpoon-railjack-sledge-bytes`.
  - **Measured** on the linker output (`__REGION_RUN_SIZE__`), on the 6502
    harness and on native routes, unless marked ESTIMATE.
  - **Comparison data:** VS65-236's gauntlet metrics for the base ATR
    (`454bce5e…`, 36 natural + 36 aggressive routes) and the accepted-cells
    record (`tools/gauntlet/accepted-cells.json`). A control flight of the
    base reproduced every L9, L10 and L12 cell exactly.

## 1. The types

### 1.1 Harpoon (`assets/regions/types/harpoon.json`, T11)

**Source:** `docs/plans/new-enemy-mockups.md` "L9 Harpoon", art A (barbed
spike, owner-approved), branch `docs/vs65-171-new-enemy-mockups`.

| Phase | What it does |
| --- | --- |
| `enter` | Down to the top rail (row 24) in 6 frames, already following the ship's column. |
| `track` | On the rail, following the ship's column (the stock aim: the cell of `player_x + 6`) at a cell a frame, while the warning blinks 4 / 4 (48 / 40 / 32 frames); steady for the last 8. |
| `dive` | Straight down the column it reached, 4 lines a frame (51 frames), the rest spike; no steering. |
| `exit` | Retired in place at row 228 (the Barb Mine's top exit that never moves). |

- **Numbers:** HP 2, 15 points, 2 members, spacing 136, longest life 107
  frames (one live at a time). No shot: stock Light contact (3 / 5 / 7
  tenths; a second contact frame kills it).
- **Changed from VS65-171:** its separate lock (16 / 12 / 8 frames, still and
  steady, before the dive) is folded into the warning's steady tail, which
  still tracks. With the lock the L9 run is **1,409 B (4 over)**; with a
  fixed 12-frame lock 1,406 (1 over); without it 1,401. The commitment is the
  dive's start, shown as a change of shape (cocked head → rest spike) and of
  motion. Option H-2 (section 5) restores the lock.
- **Look:** 12 R / 2 W. The point is W, the level's highlight, which is
  hostile on L9's grey `$0C` and L10's `$0E` (`onWhiteHighlight`). The
  warning is a cocked head: the barbs climb the shaft and a second pair and
  a wide point open. The pulse frame and the hit frame are both used.
  - **Shape distance:** 67-91 % from every L9 Light; 58-91 % from every L10
    Light.
- **No new verb.** It uses the player-column target (`KIT_HAS_PLAYER`, the
  VS65-169 kit probe's). This is its first level run. Its lower clamp was
  dead: `player_x` never goes below `PLAYER_X_MIN` 48, and the stock
  Interceptor's tracking clamps above only. Removing it saves 14 B; the model
  (`simulateKitFlight`) follows. Shipped runs do not compile the verb.
- **Natural bot:** it kills the Harpoon 6 of 6 on every L9 wave, at HP 2 or 3
  and with ship-speed tracking. The Harpoon hangs over the ship's guns for
  the whole warning. P2's band is 25-90 % (section 3.1).

### 1.2 Rail Jack (`assets/regions/types/rail-jack.json`, T12)

**Source:** `docs/plans/region-enemies-v1.md` "Rail Jack - stepped broadside"
(VS65-165).

| Phase | What it does |
| --- | --- |
| `enter` | Straight down its outer column (six cells outside its lane) to row 56, 2 lines a frame. |
| `warn` | At the outer station: the warning blinks (48 / 40 / 32), steady for the last 8. |
| `fire` | One PULSE with the frame's token (none within 16 frames: no shot). |
| `step` | Six cells inward along the rail to its lane, a cell a frame. |
| `rearm`, `fire2` | The same warning and PULSE at the inner station. |
| `exit` | Climbs straight out, 2 lines a frame. |

- **Numbers:** HP 2, 20 points, 2 members, spacing 184, longest life 177
  frames.
- **Look:** a turret on two rails, 26 R / 2 W. The mockup's filled chassis
  was only 25-45 % from the L10/L11 visor, tower and Wingman, so it is opened
  up.
  - **Warning:** the clamps drop, the chassis sinks a row and a barrel
    crosses the lower rail (the PULSE's column).
  - **Shape distance:** 54-82 % from every L9-L12 Light.
- **Pure data, no verb.** The outer station is the admission column
  (`entryOffset` 24) and the inner one is the lane, so the step is a `hold`
  that ends on the lane.

### 1.3 Sledge (`assets/regions/types/sledge.json`, T14)

**Source:** `docs/plans/new-enemy-mockups.md` "L12 Sledge", art B (ram block,
owner-approved).

| Phase | What it does |
| --- | --- |
| `appear` | Four frames at its edge on row 184, the rest beam, no telegraph. |
| `warn` | Still at its edge: the rams rise and blink (48 / 40 / 32), steady for the last 8. |
| `rake` | Across the whole row to the far edge, a cell a frame (38 frames). A `hold` on its row that ends on the flank's edge. |
| `exit` | One frame at the far edge, then retired in place. |

- **Numbers:** HP 3, 20 points, 2 members, spacing 112, longest life 93
  frames. No shot: stock Light contact.
- **Entry side:** the first member enters on the right edge and rakes left;
  the second the other way. VS65-171 had the left edge first. The kit's
  `flank` target is the member's own side.
- **Look:** a flat three-row beam, 22 R. On L12's grey highlight everything
  is hostile.
  - **Warning:** both ends grow jaws (rams).
  - **Symmetric:** the kit has one armed cell per type, so the cue cannot
    follow the side (VS65-171 lit the leading end only).
  - **Shape distance:** 55-81 % from every L12 Light.
- **One new verb, `KIT_HAS_ENTRY_ROW`.** A type's `entryRow` (a whole ring
  row) is the row its members are admitted on.
  - **Code:** `type_row[]` plus one store in the admission tick.
  - **Cost:** 10 B, compiled only into a run that has such a type.
  - **Without it:** the zero-verb alternative is a 23-frame fall down the edge
    column at 8 lines a frame. That fall is an unwarned contact hazard at the
    edge.
- **Why `appear`:** the member is visible from its admission frame. The
  admission spends the frame's token, so the pair's look install waits for
  the next deferrable one (`lifecycle.c enemy_c_light_tick`). The install
  then overwrote the warning's first armed frame with the rest beam (harness:
  frames 1-4). The 4-frame `appear` phase (+5 B) leaves room for the install.
  With a token drought longer than that, the warning's first frames show the
  rest beam until the blink's next change. This is visual only.
- **Its row is above the natural bot.**
  - The gauntlet's natural bot flies at `player_y` 225 (the bottom). A
    Light on row 184 never overlaps it, so there are 0 contacts and 0 kills.
  - Only the bottom ring row (224) overlaps a ship at the bottom. There,
    every pass would cost the bot 3 / 5 / 7 tenths of contact. P3 allows
    ROOKIE 2 and ACE 4 tenths of region damage per route.
  - Rows 208 and 216 fly the natural routes exactly like 184. The
    aggressive bot, which flies higher, met row 184 (3 / 5 / 7 tenths) but
    not rows 208 and 216.

### 1.4 Cycles (harness, no DMA)

Worst tick per phase, `_asm_m3_tick` entry to RTS, ROOKIE and ACE:

| Type | Phases (cycles) | Kit bound |
| --- | --- | ---: |
| Harpoon | enter 715, **track 859**, dive 435 | 860 |
| Rail Jack | enter 644, warn 742, fire 782, step 721, rearm 742, fire2 782, exit 406 | 860 |
| Sledge | appear 630, warn 743, rake 563, exit 349 | 860 |

The Harpoon's track tick is at the bound: a blink change plus a column step
in one frame. It is under it on every flown route (section 4).

## 2. Run bytes (of 1,405)

**Method:**

- The debut candidates link in the real window (`build/region-run-candidate-l<N>.bin`).
- Combinations that do not link were measured in a copy with the window
  widened (`docs/diagnostics/vs65-218-measure-window.patch`, never
  committed).

| Level | Run | Bytes | Free |
| --- | --- | ---: | ---: |
| L9 | Shutter (shipped) | 1,280 | 125 |
| **L9** | **Shutter + Harpoon (committed form)** | **1,401** | **4** |
| L9 | Shutter + Harpoon with VS65-171's lock (16 / 12 / 8) | 1,409 | −4 |
| L9 | Shutter + Harpoon with a fixed 12-frame lock | 1,406 | −1 |
| L9 | Harpoon with VS65-171's lock instead of the Shutter | 1,179 | 226 |
| L10 | Barb Mine (shipped) | 1,152 | 253 |
| **L10** | **Barb Mine + Rail Jack** | **1,264** | **141** |
| L10 | Barb Mine + Harpoon | 1,273 | 132 |
| L10 | Barb Mine + Rail Jack + Harpoon (the plan's L10) | 1,385 | 20 |
| L11 | Sever (shipped) | 1,286 | 119 |
| L11 | Sever + Rail Jack (the plan's L11 recurrence) | 1,399 | 6 |
| L11 | Sever + Harpoon | 1,408 | −3 |
| L11 | Sever + Rail Jack + Harpoon | 1,521 | −116 |
| L12 | empty (shipped) | 18 | — |
| **L12** | **Sledge** | **1,157** | **248** |
| L12 | Sledge + Rail Jack | 1,270 | 135 |
| L12 | Sledge + Harpoon | 1,279 | 126 |
| L12 | Sledge + Lockbolt (the plan's recurrence) | 1,265 | 140 |
| L12 | Sledge + Rail Jack + Harpoon | 1,392 | 13 |

### Where the bytes go

**Harpoon beside the Shutter: +121 B.**

| Part | Bytes |
| --- | ---: |
| Data | 97 |
| – look and armed / pulse / hit cells | 64 |
| – type record | 6 |
| – binding | 6 |
| – four phases | 20 |
| – the run's per-type byte | 1 |
| Player-column target (`KIT_HAS_PLAYER`) | 24 |
| **Total** | **121** |

- The player-column target was 38 B before its dead lower clamp went.
- VS65-171's lock adds a phase (5 B) and a difficulty triple (3 B).

**Rail Jack beside the Barb Mine: +112 B, all data.** Seven phases, 35 B.

**Sledge alone: 1,157 B.**

- **Its verb, 10 B:** the C store plus a per-type row byte.
- **The appear phase:** 5 B.

**Resident cost: 0 B for all three.** No resident hook. The boot stays 208
sectors.

**Against the estimates:**

- VS65-171: L9 ~1,308, L12 ~1,329. Measured: L9 1,401, L12 1,157.
- The plan's §3.4: L10 ~1,212. Measured: 1,264, or 1,385 with the Harpoon
  recurring.

## 3. Placements flown

**Method:** VS65-229/235's flier, extended to the aggressive bot.

- **Build:** a full build of the variant bindings. Every type is unbound on
  every other level.
- **Routes:** the bound level's 3 natural and 3 aggressive routes, against
  VS65-236's metrics, with the gauntlet's rules:
  - **P4:** deaths ≤ base + 1.
  - **P6:** boss-entry hull ≥ 3 unless the base was under 3.
  - **P7:** ≥ 8 s step to the base neighbours (L9 only longer than L8), or
    the accepted cell.
  - **P8:** whole-road drought ≤ base × 1.10, or the accepted cell.
  - **P3:** region damage ROOKIE ≤ 2, ACE ≤ 4 tenths, no ROOKIE death.
  - **P1:** no frame over 32,568, no miss.
- **Kills:** natural / aggressive kills of the type.
- **Scale:** 36 placement variants (216 routes), a control flight of the
  base (18 routes, every cell reproduced) and a final flight of the three
  committed candidates together (18 routes).

### 3.1 Harpoon on L9

L9 free waves: s1 w1-w3 (before the capital) and s5 w2-w3 (after it, beside
the Shutter's s5 w1). All lanes 96/152 (it tracks from its first frame, so
the lanes only choose where it appears).

| Variant | Wave | R / P / A length (s) | Flags | Kills nat / agg |
| --- | --- | --- | --- | ---: |
| committed (no lock) | s1 w1 stalk Wingmen | +20.1 / −12.9 / +1.5 | R P7 L9→L10 −4.4; P P4 (8 deaths, base 6) | 6/6 / 3/6 |
| committed | s1 w2 coil Interceptors | +16.1 / −4.5 / −3.7 | R P7 −0.4, P8 70.7, P4; **agg PILOT P1: 1 miss (63,216)**, section 4 | 6/6 / 3/6 |
| committed | s1 w3 pincer Wingmen | +16.0 / −1.7 / −4.3 | R P7 −0.3, P4; P P8 94.4; **agg PILOT P1: 1 miss**, section 4 | 5/6 / 4/6 |
| **committed** | **s5 w2 talon Interceptors** (VS65-171's wave) | **0.0 / +5.4 / +10.3** | **P P7 L9→L10 7.8; A P7 0.8** | 6/6 / 4/6 |
| committed | s5 w3 rake Interceptors | −0.8 / +8.1 / +3.9 | R P3 (3 tenths contact); P P7 5.0, P6; A P7 7.2 | 5/6 / 2/6 |
| HP 3 (binding tune, 0 B) | s5 w2 | 0.0 / +5.2 / −0.7 | P P7 8.0 (7.996), P6 (hull 1) | 6/6 / 1/6 |
| HP 3 | s1 w1 | +16.1 / −1.2 / +4.1 | R P7, P8, P4; P P8 72.3; A P7 7.1 | 6/6 / 3/6 |
| tracking at the ship's speed (every 2nd frame) | s5 w2 | 0.0 / +5.4 / +10.3 | as committed | 6/6 / 3/6 |
| tracking at the ship's speed | s5 w3 | +7.3 / +8.1 / +3.9 | R P3; P P7 5.0, P6; A P7 7.2 | 6/6 / 2/6 |
| tracking at the ship's speed | s1 w1 | +20.1 / −12.9 / +1.5 | as committed | 6/6 / 3/6 |
| **with VS65-171's lock, instead of the Shutter** (run 1,179 B) | **s5 w1 pincer Wingmen** (the Shutter's wave) | **0.0 / 0.0 / −5.6** | **clean** | 6/6 / 1/6 |

**What blocks L9:**

- **The L9 → L10 step.** The base has 13.2 s (PILOT) and 11.1 s (ACE). The
  post-capital waves add 5-10 s to L9, almost all of it in the Breaker's
  tier-3 boss fight, not on the road:
  - s5 w2 PILOT: road +2.2 s, fight +3.1 s;
  - s5 w2 ACE: road +0.0 s, fight +10.3 s.

  This is the fight variance VS65-235 met on L11. The pre-capital waves move
  ROOKIE by +16-20 s instead, which breaks the same step.
- **P2.** It is killed 5-6 of 6 by the natural bot on every wave, including
  HP 3 and ship-speed tracking. It hangs over the ship's guns for the whole
  warning: a constantly firing bot always kills it. To give it escapes it
  would have to sit off the ship's column, which is a different verb.

### 3.2 Rail Jack on L10

L10 free waves: s1 w1-w5, s2 w1-w5 (before the capital), s5 w1, w3, w4
(after it, beside the Barb Mine's s5 w2). All 13 were flown, lanes 96/152.

| Wave | R / P / A length (s) | Flags | Kills nat / agg |
| --- | --- | --- | ---: |
| s1 w1 recall Wingmen | +7.0 / +8.8 / +9.0 | R P8 117.3; P P7 L10→L11 −0.9, P8 155.9; A P8 107.1 | 0/6 / 0/6 |
| **s1 w2 fork Interceptors** | **+6.6 / 0.0 / +4.0** | **clean** | **3/6** / 0/6 |
| s1 w3 hairpin Wingmen | +2.2 / +5.0 / +4.3 | R P8 112.4; P P7 3.0 | 2/6 / 1/6 |
| s1 w4 boomerang Interceptors | +10.2 / +10.3 / +2.2 | R P8 118.8; P P7 −2.4 | 2/6 / 2/6 |
| s1 w5 disperse Wingmen | +2.2 / +0.9 / +4.3 | R P8 112.4; P P7 7.0 | 2/6 / 0/6 |
| s2 w1 flank-east Wingmen | +3.2 / +2.3 / +4.8 | P P7 5.7; A P6 | 2/6 / 0/6 |
| s2 w2 hairpin Interceptors | +7.6 / −1.6 / +10.0 | clean | 1/6 / 2/6 |
| s2 w3 flank-west Wingmen | +14.0 / +2.3 / +7.8 | P P7 5.6, P6; A P8 80.9, P4; **agg PILOT P1: 1 miss (64,179)**, see section 4 | 1/6 / 3/6 |
| s2 w4 piston Interceptors | −3.2 / −0.1 / +7.3 | A P6 | 0/6 / 1/6 |
| s2 w5 fork Wingmen | −2.7 / +3.1 / +7.4 | P P7 4.9; A P8 90.8 | 1/6 / 0/6 |
| s5 w1 disperse Wingmen | −0.3 / +2.4 / +2.8 | P P7 5.5; A P8 101.7; R P3 (a death) | 1/6 / 0/6 |
| s5 w3 flank-east Wingmen | +3.3 / +1.1 / +4.1 | P P7 6.8; A P6 | 2/6 / 1/6 |
| s5 w4 hairpin Interceptors | +6.7 / +2.0 / +5.4 | P P7 5.9; A P8 102.0 | 3/6 / 3/6 |

**What decides L10:**

- **L10 PILOT may not grow at all.** L11 PILOT's step over L10 is the
  accepted 7.9 s (VS65-236), so any L10 PILOT lengthening fails P7 L10 → L11.
- **The Wingman waves feed L10's weapon drops.** A region wave gives no
  capsule credit, so replacing one stretches the drought (P8).
- **s1 w2 keeps PILOT to the frame:** 239.44 s, drought 78.6 s, as the base.
  - The Rail Jack hits the ROOKIE ship once (1 tenth).
  - The natural bot kills 3 of 6.
  - The aggressive bot kills none and takes 1-2 tenths per route.

### 3.3 Sledge on L12

L12 free waves: s1 w1-w4 (the only space sector before the finale). Lanes
200/48 (the edges).

| Variant | Wave | R / P / A length (s) | Flags | Kills nat / agg |
| --- | --- | --- | --- | ---: |
| **row 184 (committed)** | **s1 w1 recall Wingmen** | **0.0 / −2.1 / +0.3** | **clean** | 0/6 / 3/6 |
| row 184 | s1 w2 fork Interceptors | −1.0 / −2.1 / −1.4 | R P6; A P8 73.2, P6 | 0/6 / 0/6 |
| row 184 | s1 w3 flank-east Wingmen | +15.2 / +2.3 / −4.0 | R P8 73.1, P4 | 0/6 / 0/6 |
| row 184 | s1 w4 piston Interceptors (VS65-171's wave) | +10.5 / +5.7 / +0.1 | R P8 82.0, P6 | 0/6 / 0/6 |
| rows 208 / 216 | s1 w1, s1 w3, s1 w4 | as row 184 | as row 184 | 0/6 / 0/6 |
| row 224 (the bottom ring row) | s1 w1 | +7.6 / +9.0 / −1.8 | R P8 78.2, P4, **P3 (6 tenths, 2 ROOKIE deaths)**; P P4 (13 deaths); A P3 (10 tenths) | 4/6 / 0/6 |
| **HP 1 (binding tune, 0 B)** | **s1 w1** | **0.0 / −2.1 / −2.2** | **clean** | **3/6** / 2/6 |
| rake every 2nd frame (2 HPOS a frame, spacing 160) | s1 w1 | −1.0 / −2.1 / +8.1 | R P6; A P8 72.1 | 0/6 / 2/6 |

**What decides L12:**

- s1 w1 is the first wave: replacing it moves nothing on PILOT / ACE beyond
  noise and nothing on ROOKIE.
- The later waves stretch ROOKIE (P8) or cost hull at the finale (P6).
- **P2 is open on every row and wave:** the natural bot never meets it
  (section 1.3).

## 4. Frame cost

- **Every flown route:** no frame over 32,568 except the two cases below.
- **Worst peaks of the recommended candidates** (natural / aggressive, base
  in brackets):

  | Candidate | ROOKIE | PILOT | ACE |
  | --- | --- | --- | --- |
  | Rail Jack L10 s1 w2 | 31,691 / 31,094 (31,542 / 31,271) | 31,535 / 31,643 (31,535 / 31,817) | 31,556 / 31,479 (31,608 / 31,297) |
  | Sledge L12 s1 w1 | 32,142 / 31,611 (32,142 / 31,635) | 31,509 / 31,606 (32,170 / 31,286) | 31,761 / 31,610 (32,091 / 31,587) |
  | Harpoon L9 s5 w2 | 31,719 / 31,949 (31,719 / 31,949) | 32,116 / 31,864 (32,116 / 31,864) | 31,914 / 31,948 (31,914 / 31,948) |

**Two misses: a capital-entry hot spot in the base (pre-existing).**

Three variants (Harpoon L9 s1 w2 and s1 w3, Rail Jack L10 s2 w3) show one
missed frame on the **aggressive PILOT** route (63,216 and 64,179 cycles).
Both were re-flown with their traces kept.

- **Where:** in both, the frame is the capital sector's entry frame
  (`sector_state` 7 → 0, `director_sector` 3).
  - L9: the ship's respawn landed on the same frame.
  - L10: the entry frame alone.
- **What runs:** no Light is live and no region-run code executes.
- **Pre-fence cycles:** 26,725 and 25,036.
- **Base:** the base's L10 aggressive PILOT route has the same frame as its
  binding frame: pre-fence 23,282, fence margin 2,141, wall 28,130.

A binding that moves the capital's arrival moment (and the ship's position
or lifecycle on that frame) adds about 1.7-3.4k pre-fence cycles and tips it
into a miss. This is a base fence-margin hot spot of the aggressive profile,
not a region-type cost. The recommended candidates do not trip it.
Follow-up: a kernel task to spread the capital-entry work (or defer a
respawn) off that frame.

## 5. Recommendations and options

### Rail Jack: L10 s1 w2, lanes 96/152 (recommended, clean)

| Option | Effect |
| --- | --- |
| **RJ-1 (recommended)** | Bind L10 s1 w2: every gate clean, 3/6 natural kills, run 1,264 B |
| RJ-2 | L10 s2 w2 hairpin Interceptors: clean, 1/6 kills (P2 needs 25 % over the window) |
| Recurrence | L11 beside the Sever: 1,399 B (6 free), fits; L12 beside the Sledge: 1,270 B |

### Sledge: L12 s1 w1, lanes 200/48 (recommended, clean but P2 open)

| Option | Effect |
| --- | --- |
| **S-1 (recommended)** | Bind L12 s1 w1 at row 184 (VS65-171's): all gates clean; P2 0/6 natural kills - the bot flies below its row. The threat is real only for a player who flies in the ship's band; record P2 as an accepted cell or measure it with a mid-screen bot |
| S-2 | Bottom row 224: it meets a ship at the bottom; every pass costs the bot 3 / 5 / 7 tenths (P3 fails ROOKIE / ACE unless the bot learns to leave the row) |
| **S-1b (recommended with S-1)** | The same binding with `"tune": { "hp": 1 }` (0 B): still clean, 3/6 natural kills - P2 in its band. One basic hit kills it, so it never shows its hit frame (a survived hit is impossible) |
| S-3 | A slower rake (2 HPOS a frame): fails P6 and P8, no natural kill |
| Recurrence | L12 is the last level; beside the Lockbolt 1,265 B, beside the Rail Jack 1,270 B, with the Rail Jack and the Harpoon 1,392 B |

### Harpoon: no clean L9 placement

Every wave beside the Shutter fails the L9 → L10 step (the boss fight) and
P2 (6/6 kills).

| Option | Bytes | Effect |
| --- | ---: | --- |
| **H-1 (recommended)** | 1,401 (4 free) | Bind L9 s5 w2 (VS65-171's wave) beside the Shutter and accept two cells: PILOT P7 L9→L10 7.8 s and ACE P7 L9→L10 0.8 s, both from the boss fight's length. P2 6/6 is open: accept it or measure P2 with a bot that does not fire constantly |
| H-1b | 1,401 | The same with `"tune": { "hp": 3 }` (0 B): ACE clean, PILOT 7.996 s (rounds to 8.0) and P6 (boss-entry hull 1) |
| **H-2 (clean on the flown gates)** | 1,179 | The Harpoon with VS65-171's lock **instead of the Shutter** on L9 (s5 w1): every gate but P2 clean. The Shutter is then L5's only (its L6 recurrence went in VS65-221); the committed type would get its lock back (one phase, one triple, +8 B) |
| H-3 | needs ≥ 4 B | The lock beside the Shutter: a kit trim of L5 / L9's shipped runs first (its own task) |
| H-4 | 1,273 / 1,385 | Reveal the Harpoon on L10 instead (beside the Barb Mine, or with the Rail Jack too); not flown |
| Recurrence | | L10 with the Barb Mine and the Rail Jack fits (1,385 B, 20 free); L11 beside the Sever does not (1,408 B, 3 over); L12 with the Sledge fits (1,279 B) |

## 6. Gates (committed tree)

- **Normal build:** byte-identical to the base (`4256fe2`, ATR `454bce5e…`).
  - The boot image, all 12 shipped runs, the hit probe and the region probe
    are byte-identical too.
  - The boot is 208 sectors.
  - Only the test-only kit probe run changes: it compiles the trimmed
    player-column target.
- **Candidate runs** (`build/region-run-candidates.json`):

  | Level | Bytes | Free |
  | --- | ---: | ---: |
  | L9 | 1,401 | 4 |
  | L10 | 1,264 | 141 |
  | L12 | 1,157 | 248 |

- **Focused tests:**
  - `tests/region-harpoon.test.mjs`, `region-rail-jack.test.mjs` and
    `region-sledge.test.mjs`: 30 / 30.
  - Every `region-*` test, `friend-foe-colours`, `gauntlet` and
    `memory-map-generated`, after two stale expectations:
    - `region-kit.test.mjs`: the kit probe's model case `player_x` 20 (below
      `PLAYER_X_MIN`, impossible in the game) became 48. The model clamps
      above only, as the kit does now.
    - `region-sever.test.mjs`: "no candidate is left" became "no Sever
      candidate is left". The file holds these three types' candidates.

  Both edits are line-neutral.
- **Full `npm test` A/B/C against the base:** in the task report
  (`~/Projects/cache/vs65/VS65-242.md`), bound to the raw log of this
  commit.
