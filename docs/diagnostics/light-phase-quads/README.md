# Light phase quads (R1): implementation stop — VS65-27

Branch `feat/light-phase-quads` from `feat/m7-line` (`f3528cf`). Plan:
[docs/plans/light-smoothing.md](../../plans/light-smoothing.md) §5.1 on
`docs/light-smoothing-study` `97f6a02`, with the owner decisions of
2026-11-19 (D1 R1 for all looks, D2 hit box on the drawn top, D3 codes 52-55,
96-99, 104-107, D4 cap of 3).

**Result: hard STOP.** The required L1 sector-2 Wingman route exceeds the
32,568-cycle gate (NORMAL 32,771, HARD 32,584). The cause is a case the plan
did not cover: vertical columns of Lights 8 lines apart. The code is
committed for the owner's decision and is not an owner-smoke candidate.

Labels: **M** is measured (Atari800 7.1.2 PAL, DMA on, or the 6502 harness
where noted). Base values are `f3528cf`, measured on the same machine unless
marked VS65-25.

## What was built

* Step 1 (`1f92338`): space fast path in the cell loop. Harness, steady
  `light_publish` with 0-4 Lights: 291 / 676 / 1,047 / 1,418 / 1,789 against
  base 287 / 849 / 1,401 / 1,953 / 2,505 (M). That is −180 cycles per Light.
* Step 2 (`636aec3`): R1 as specified. `light_top` = y & $FC. A Light 4 lines
  into a ring row draws its pair's quad over two rows (pair 0 → 96, 1 → 104,
  2 → 52). The kernel publishes rows: a straddling slot's lower row is row
  slot s+4. Backing and first code per row are in `HYBRID_LIGHT_ROWS` ($9FE2,
  24 B bss). The quad shifter is in the weapon-roles extension and shifts one
  cell a frame, never on an admission frame. The cap is 3. The Light kill
  routines moved into the LIFE tail's retired 64-B art slot. The new tests
  are in `tests/light-phase-quads.test.mjs`: 9/9 pass, and 8 fail on
  `f3528cf`.

## Gates

| Route | Base | R1 | Gate |
|---|--:|--:|---|
| four-Light EASY (`m3-four-easy`, level-2-s0, park-176) | 31,397 | 31,855 | pass, 66 frames > 31,500 |
| Spread NORMAL (`campaign-1-spread-capital`) | 30,806 | 31,545 | pass, 1 frame > 31,500 |
| capital-960 brake (`l2-960-1-brake`) | 31,166 (VS65-25) | 31,899 | pass, 11 frames > 31,500 |
| boss entry L1 (`campaign-win-1`, campaign-start-1-s4) | 29,958 / 325 (VS65-25) | 30,668 / 325 | pass |
| L1 s2 Wingman NORMAL (park-176, no fire, lives held) | 30,712 | **32,771** | **STOP** |
| L1 s2 Wingman HARD | 30,540 | **32,584** | **STOP** |
| same, NORMAL, experiment with cap 1 (not committed) | — | 31,082 | pass |

Each run had 0 misses and 0 VBI/DLI anomalies. Real-SIO cold frontend
(`--boot-frontend-only`): base 1,397, step 1 alone 1,402, R1 1,402 against a
1,402 deadline.

The four-Light EASY and L1 s2 Wingman routes are `observer-smoke` sessions on
debug builds:

```
node scripts/build.mjs --level=2:sector=0
VS65_L2_SESSION=m3-four-easy VS65_L2_POLICY=park-176 VS65_SMOKE_FIRE_DELAY=10000 DFTRACE_HOLD_PLAYER_LIVES=3 \
  node scripts/runtime-wall-trace.mjs --atari800-source=build/atari800-trace --artifacts=build/level-2-s0 \
  --smoke-frames=2200 --smoke-difficulty=0 --only-session=m3-four-easy
node scripts/build.mjs --level=1:sector=2
VS65_L2_SESSION=l1-s2-wingman-d1 VS65_L2_POLICY=park-176 VS65_SMOKE_FIRE_DELAY=10000 DFTRACE_HOLD_PLAYER_LIVES=3 \
  node scripts/runtime-wall-trace.mjs --atari800-source=build/atari800-trace --artifacts=build/level-1-s2 \
  --smoke-frames=2200 --smoke-difficulty=1 --only-session=l1-s2-wingman-d1
```

## Why the L1 s2 route fails

On L1 s2 the Wingmen fly a vertical column: same x (128) and tops 8 lines
apart (140, 148, 156) (M, harness). In base each one is in its own ring row.
When they straddle, every Light covers two rows, and its lower row is the
upper row of the Light below it.

* **Cost.** Every captured cell then holds another Light's code, so all four
  resolvers and the row scan run. In the harness, `light_publish` on that
  frame is 4,557 CPU cycles against 2,412 in base (M). That is about +715 per
  straddling Light, against +343 over an empty background. The publish runs
  right after the line-238 fence, during the bottom HUD's DMA lines, so the
  wall cost is higher still.
* **Picture.** A character cell holds one code, so where one Light's lower
  half meets the next Light's upper half, the Light drawn later overwrites the
  other's half. Four frames out of eight, one Light in the column is missing
  half its hull.

The plan's per-straddle estimate (562-607) and its "≤ today with the cap of
3" assumed space under the Light. A column formation breaks that assumption.

Other findings:

* **Boot.** The Light record was exactly full: 1,003 B packed + 21 B footer
  = 8 sectors. Any growth costs a sector, and one sector costs 5 frames at the
  real-SIO frontend. Every boot record with RAM to spare is itself within 40 B
  of its sector boundary (window 40, merged low-C 47, DIRECTOR 12, reader 8).
  The weapon-roles extension, the only non-boot home resident in both fighter
  and boss play, is full with the quad shifter (214/216 B). Moving LIFE or the
  disk guard to another boot record therefore does not save a sector.
* **Bytes.** The Light record is 1,091 B packed (9 sectors, 213 in total).
  The kernel is at its LIFE-pinned size with 1 pad byte. The C extension tail
  is 18 B, above the 16-B floor.

## Options for the owner

1. **Columns keep 8-line steps.** A Light straddles only if no other live
   Light is within one cell column (|dx| < 8) and two rows (|dy| < 16). This
   needs about 45-70 B of resident code. The kernel has no room for it unless
   a cold block leaves the composite, for example LIFE to a level-time checked
   run, which is a separate task.
2. **Composite glyphs** for same-look Lights exactly 8 apart: 2 more codes
   per pair (beyond D3), plus erase and resolver handling. Large.
3. **Cap 1** (measured 31,082). It keeps the gate but not the picture: the
   one straddler in a column still overwrites half of its neighbour.
4. **Shelve R1 and keep step 1 only.** Step 1 alone also costs one boot
   sector (frontend 1,402), unless that sector is recovered elsewhere.

## Resolution: columns keep 8-line steps (VS65-33)

Owner decision 2026-11-20: option 1. A Light straddles only when no other
Light is within |dx| < 8 and |dy| < 16; otherwise it is drawn at its 8-line
step. D1-D4 stay. Branch `feat/light-quads-columns`, from `2ed7be9`.

* **Rule.** `light_columns` tests each pair once after every tick of the
  frame, before the fence, and raises `LIGHT_COLUMN` (4 B bss at `$9FDE`) for
  both Lights; `light_update` clears a live slot's flag on its turn; the
  render's straddle branch refuses a flagged slot (+5 B, about +6 cycles a
  straddle-phase slot after the fence). Pre-fence cost: about 25 cycles a pair
  (IC), six pairs with four Lights.
* **D2.** `light_top` is the top the last publication drew: 4 lines into the
  row only when the slot's lower row is on screen. The PairShot scan runs on
  the published positions, so the hit box is exact for a column Light and
  for every refused straddle (cap, bottom row, quad not shifted). The contact
  and the emit run after the tick and use the image still on screen.
* **Room and the boot sector.** LIFE left the Light record for two holes of
  the inert pattern every level image carries (a checked run read at START
  GAME and at each level). Hole A, `$A817-$A87F`, behind the boss theme's
  256-B copy: LIFE state, colour, collect, the ordinary rotation and
  `light_hit_landed`, all reached in boss play; no boss run lands there.
  Hole B, `$A998-$A9FF`, behind the hull block: `life_pick`, `life_enter` and
  the boss entry's region read, fighter play only, because every boss's
  band A run (`$A880-$A9FF`) lands over it and the head clears the level
  magic. A write watch over natural L1 runs to the boss entry saw only the
  two LIFE state bytes and the death colour patch; no other link places a
  symbol in either hole. The kill path, `light_top`, the sanitizing resolver
  and `light_columns` form the composite's new last segment.
* **Stage 2.** The boot loader checked the held record against a literal raw
  length of 1,196 B. The first native boot of the smaller record stopped on
  `boot_stage2_error`; the 6502 harnesses install records through the JS
  chunk loader and missed it. The length now follows `LIGHT_KERNEL_END`.

| Route (DMA-on, 0 misses, 0 VBI/DLI) | Base | R1 | VS65-33 |
|---|--:|--:|--:|
| L1 s2 Wingman NORMAL | 30,712 | 32,771 | **31,037** |
| L1 s2 Wingman HARD | 30,540 | 32,584 | **31,106** |
| four-Light EASY | 31,397 | 31,855 | 31,801 (45 > 31,500) |
| Spread NORMAL | 30,806 | 31,545 | 31,546 (1 > 31,500) |
| capital-960 brake | 31,166 | 31,899 | 31,863 (10 > 31,500) |
| boss entry L1, peak / host frames | 29,958 / 325 | 30,668 / 325 | 30,647 / 325 |
| real-SIO cold frontend | 1,397 | 1,402 | **1,396** |

Bytes: Light record 1,096 B raw, 998 B packed, 8 sectors (5 B slack);
transport 212 sectors. Holes 103/105 and 67/104 B. The composite ends at
`$3A8B`, 117 B before PMG RAM. The Spread and capital-960 rows stay where
R1 put them: the resolver's code filter starts at 52, so hull codes 59-89
take its slow path on capital frames (VS65-27). That is R1's cost, not the
column rule's.
