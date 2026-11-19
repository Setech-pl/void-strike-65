# Smooth Wingman Lights — analysis

**Branch:** `docs/light-smoothing-study` from `codex/smoke-fixes-1119` `80035a3`
(normal build ATR `32e555f9…a000`, boot `a0465166…b935`).
**Status:** analysis only (owner chose "investigate", 2026-11-19 11:59). No game
byte changed. Implementation needs the owner decisions in §6.

**The finding (VS65-19):** free Wingmen on L1–6 jump eight scanlines at a time.
`src/c/lifecycle.c:1219` adds one line to `light_y` every frame, and
`light_top` (`src/hybrid/light-kernel.s:523`) publishes `light_y & $F8`, so the
logical Y 97–112 shows as 96 → 104 → 112.

Labels: **M** measured. Here that means the 6502 harness
(`scripts/nmos6502.mjs` on the linked `build/` images): CPU cycles without
ANTIC DMA. The natural runs drive `start_gameplay` after boot's `copy_charset`,
with a scripted stick, fire and a held hull, NORMAL unless noted.
**M-route** is the trace of the named native route. **IC** is an instruction
count. **AN** is an analogy, with its source. **EST** is an estimate with its
basis; unmeasured cycle figures carry +20 %. The probes are listed in §8. None is
committed.

---

## 0. Recommendation

1. **Zero-capture fast path in the Light cell loop** (do first, separately
   measurable). The render cell calls four backing resolvers on every cell.
   Under a Light that capture is space in **100 %** of 22,108 sampled cells
   (M). On a space byte the four calls do nothing and cost 100 of the cell's
   145 cycles (M). Skipping them saves **166 cycles per live Light** (M,
   upper-bound prototype). This pays for the extra cells below.
2. **Phase-quad atlas, 4-line steps, for all three appearance pairs (R1).**
   A Light whose drawn top is not on a cell boundary straddles two rows and
   uses four cells from a pre-shifted glyph quad. The three quads live in
   charset codes that are never displayed: **52–55, 96–99 and 104–107**. A
   quad is generated at runtime from the pair's installed glyphs, so it costs
   0 level-image bytes. Free Wingmen then move every 4 frames instead of every
   8, and escorts every 8 instead of 16.
3. **2-line steps (R2)** use the same renderer and the same 12 codes. All three
   quads go to one "smooth pair" (phases 2/4/6), so only one look at a time is
   smooth. On L1–12 one look is live at a time (M), so in practice every Light
   is smooth: it moves every 2 frames, as the Interceptor does. Its cost is
   more code (lazy 3-quad generation and pair ownership). It is an upgrade on
   top of R1, chosen by the owner after smoking R1 (§6 D1).

PMG, dynamic per-frame glyph redraw, hull-code time sharing and fine scroll
are rejected (§1, §2.4, §4). The decision is not architectural: every viable
option is the existing character renderer plus pre-shifted glyphs, the same
technique PairShots already use (8 vertical phases, codes 11–46). The open
choices are visual and are the owner's (§6). No multi-model consultation is
needed.

---

## 1. Why some Lights look smooth (Q1)

Every Light uses the same character renderer and the same `and #$F8`. No Light
has a smooth path. The difference is speed: how many frames a Light sits in
one 8-line cell.

| Light (archetype/state) | dy per frame (M) | frames per 8-line row (M) |
| --- | --- | --- |
| Wingman, free (`$FF` movement) | +1 in 1,368/1,368 samples (L1 s2) | **8** (161/161) |
| Wingman, escort under a PMG Heavy | 0 / +1 (leader about ½ line) | **16** (5 rows) |
| Interceptor | +4 dive, −3 climb, 0 hold | **2–3** (120× 2, 31× 3), plus holds |
| M3 path Light (L2 paths) | −2…+2 per `level_paths` (IC) | ≥ 4 (IC) |

At 2–3 frames per cell (40–60 ms) the step reads as motion. At 8 frames
(160 ms) it reads as a jump, and at 16 frames it shows as a lag under the
smoothly moving PMG leader.

**Can a Wingman use PMG instead?** No. The architecture invariant (AGENTS.md
"Enemy classes", owner-fixed) gives P1/P2 to the Heavy class only, and Light
enemies allocate no PMG player. P0 is the player and P3 the pickup capsule.
Four Lights plus two Heavies would need multiplexing with flicker on 4 players.
Reopening this needs an owner decision. It is not recommended.

**Can a Wingman use the Interceptor's renderer?** That renderer is the same
one. Running the Wingman faster (2 lines a frame → 4 frames per row) would
copy the Interceptor's look, but it is a balance change. It is out of scope and
recorded as option R6 only.

---

## 2. Where the glyphs live (Q2)

### 2.1 Gameplay charset ledger (`$4400`, 128 codes; bit 7 is colour 3)

On-screen codes come from a full scan of all 27 ring rows every frame (M, 6
natural runs: EASY/NORMAL/HARD from L1 s0 through the first capital, and the
`--level=1:sector=2` route). The divider row is all `$00`. Writers come from a
per-frame charset diff (M) plus a static grep of every `CHARSET` store.

| Codes | Owner | On screen, fighter (M) | On screen, capital states 0–6 (M) | Written at runtime |
| --- | --- | --- | --- | --- |
| 0, 1 | space, near-star point | yes | yes | 1 every frame (fine phase) |
| 2–10 | panel/HUD sources; 5–12 copied to the HUD charset, 0–6 copied by the boss install | no | no | boss-death guard, restore |
| 11–46 | player PairShot phases (4 columns × 9) | 12–18, 30–36 (default weapon) | same | no |
| 47–51 | PairShot composites | — | — | on composite |
| **52–58** | **runtime copy of the loader DL stream + flash/fragment tables** (source stays in `charset_data`) | **never** | **never** | no |
| 59–89 | capital hull (allied, level surface 77–83, engines 83/84) | **dock (L1 s1) and L2 islands draw hull codes in fighter state** (static: `repair-dock.s:152`, `l2.s:92`) | yes | 83/84 every frame, all states |
| 90–93, 100–103 | hostile shot visuals | 90, 92, 93, 100–103 | — | builder at start |
| **94–99, 104–107** | **stale frontend-font copy** (stride-10 growth room for hostile visuals; no M7 plan uses it) | **never** | **never** | no |
| 108–119 | plasma growth, debris, fragments | yes | — | no |
| 120–121 | Light pair 0 | yes | — | install per admission |
| 122–125 | Light pairs 1–2 | **never on L1** (every Light used `$F8`, M) | — | install per admission |
| 126–127 | capital shell L/R | — | yes | no |

No constant in `src/` or `build/*.inc` names a code in 52–58, 94–99 or 104–107.
The boss's `FIELD_CODE $63` belongs to the boss charset at `$0C00`. These 17
codes are free in fighter play (M + static). They hold 4-aligned quads
**52–55, 96–99, 104–107**, plus 5 loose codes (56–58, 94–95). The erase loop's
`ora` cell trick needs 4-aligned quads.

### 2.2 Code demand per option (art is 2 cells × 8 lines; row 7 is blank in all four looks)

| Option | Glyphs per look | Looks/pairs covered | New codes | Fits the 17 free codes? |
| --- | --- | --- | --- | --- |
| VS65-19 2-line atlas, two looks resident | 14 | 2 | 24 (+4 existing) | **no** (17) |
| **R1** 4-line (phases 0, 4) | 6 | all 3 pairs | **12** = the 3 quads | **yes**, 5 spare |
| **R2** 2-line (phases 0, 2, 4, 6) | 14 | 1 smooth pair; pairs 1/2 stay 8-line | **12** = the 3 quads | **yes**, 5 spare |
| 2-line for all 3 pairs | 14 | 3 | 36 | no: needs +19. Merging the 9 identical PairShot glyphs in 20–28 and in 38–46 would free 16; that is a hot PairShot renderer change and not recommended |
| Smooth only the lead Light (Q3) | 14 per slot | 1 slot | 12 | yes, but it mixes smooth and jumping members in one wave. R2 smooths every member of the look for the same 12 codes |
| Time-share hull 59–89 in fighter | — | — | 29 | **rejected**: the L1 dock and L2 islands draw hull codes in fighter state; the boss patches 59–89 |
| Per-region charset | — | — | 0 | n/a: fighter play has one charset; regions only change the boss charset and the hull style |
| Precomputed atlas in the level image | +32 B (R1) / +96 B (R2) per payload look | — | — | **rejected**: L1 image 2,048/2,048 B. Runtime generation from the installed pair costs 0 level bytes |

### 2.3 RAM and code bytes (EST, IC + 20 %)

| Item | Bytes | Candidate home (generated memory map, free tail) |
| --- | --- | --- |
| Backing 8 → 16 B (4 slots × 4 cells) | +8 RAM (BSS) | `$8C61–$8C7C` DIRECTOR_C_LOW tail 28 B; `$9F50–$9FF9` DIRECTOR_RAM tail |
| Quad map (pair × phase → code) + installed flags | +6…+12 RAM | same |
| Hot kernel: zero fast path, 2-row render and erase, 2-row resolver ownership, multi-range code filter, bottom clip | **+100…+140 code** | `LIGHT_KERNEL` composite: 17 B tail (`$3AEF–$3AFF`, M map) + 29-B page-cross pad. **Not enough.** It needs an offset: move a cold segment (`LIFE_CAPSULE` 209 B, `DISK_GUARD` 97 B) out of this boot-loaded record. Boot deadline 1,401/1,402 host frames: one more packed sector breaks it |
| Quad generator (cold, admission-time) | +40…+60 code | level-loaded tails, outside the boot deadline: WEAPON_ROLES `$5AE9–$5B4F` 103 B, GAMEPLAY_MUSIC `$A808–$A87F` 120 B; content home 14 B |
| C: pending-quad flag / smooth-pair rule (R2) | +10…+25 code | HYBRID_C_EXT tail 21 B (record full per comments). R2's pair rule is the tightest spot |

The renderer bytes and boot placement are the implementation's main risk, not
the codes.

### 2.4 The rejected redraw option

VS65-19 measured private per-slot glyphs redrawn on phase change at ≥ 512
store cycles for four slots. It needs 16 codes (fits) and gives 1-line steps.
Wave members share a Y phase, so all four redraw on the same frame (§4.3). That is about 4 × 300 CPU (IC), against 341
cycles of headroom. Rejected.

---

## 3. Smaller compromises (Q3)

* **4-line steps instead of 2:** this is R1. 4-frame steps at the free-drift
  speed match an M3 path Light at dy 2 (IC). The owner judges whether that
  reads as smooth (§6 D1).
* **Smooth only the lead Light:** free waves have no lead; three members drift
  in separate columns at the same speed. Escort waves already have a smooth
  lead, the PMG Heavy. Not recommended (§2.2).
* **Fine scroll:** not allowed (the playfield scroll is shared).
* **Straddle cap** (cycle guard, §4): in a four-Light frame at most three
  slots draw straddled. A fourth that would straddle draws at its cell-aligned
  phase for that frame (a one-frame 4-line hiccup on one Light). On L1 (M: at
  most 3 Lights live) it is never visible. It matters only on the L2 path
  waves.

---

## 4. Cycles (Q4)

### 4.1 Measured components (harness, empty background)

| Quantity | Cycles (M) |
| --- | --- |
| `light_publish`, 0 / 1 / 2 / 3 / 4 Lights, steady | 287 / 849 / 1,401 / 1,953 / 2,505 |
| per live Light (2 cells) | **554.5** |
| render cell, 2-cell Light | **145** |
| erase cell | **32** |
| the four resolvers on a space capture (JSR included) | 28 + 29 + 27 + 16 = **100** |
| same on a player PairShot cell / hostile shot cell | 268 / 308 |
| per live Light with the fast-path **prototype** (trampoline JSR/RTS + JMP, so an upper bound) | **388.5** (−166) |
| space under a published Light (backing byte) | 22,108 / 22,108 cells |
| space in the row below a Light at frame end (what a straddle adds) | 84–95 %; the rest is mostly hostile shots (100/101), which are erased before the Light renders, plus near stars |

### 4.2 Per-slot model (fast path in place; inline numbers are IC + 20 %)

| Light state | Today | R1 / R2 |
| --- | --- | --- |
| cell-aligned (2 cells) | 554.5 (M) | 366 inline … 388.5 (M prototype) |
| straddling (4 cells over space) | — | 562 inline … 607 (M prototype + IC second row) |
| share of frames straddling at 1 line/frame | — | R1 50 %, R2 75 % |

### 4.3 Worst frames

| Frame | Today | Projected | Basis |
| --- | --- | --- | --- |
| four-Light EASY (`m3-four-easy`, `level-2-s0`, M3 path Lights, park-176) | **32,227** wall (M-route, VS65-19) | all four cell-aligned: about −1,400 wall. All four straddling: +67…+437 wall without a cap, **≤ today with the cap of 3** (3 × +52 − 166 CPU, upper bound) | CPU Δ (M/IC) × 2.0–2.2 DMA factor for work during the visible playfield (AN: memory note "native cycles vs fence margin"; IC: mode-4 DMA leaves about 55 of 114 cycles a line) |
| capital-960 brake | 31,158 (M-route) | Δ ≈ 0. Lights are fighter-only (M: no Light in states 0–6); the empty erase loop is unchanged (IC). Only layout/page-cross effects of kernel growth remain | must be checked |
| capital Spread NORMAL | 30,465 (M-route) | Δ ≈ 0, as above | must be checked |
| admission frame (the M1 binding row, +1,629) | — | the quad generator must **not** run here: 1 quad ≈ 350–420 CPU (IC), pre-fence, so ×2.0–2.2. Run it in the frames after admission, while the Light is still above `ENTITY_GAMEPLAY_TOP` (24). A free Wingman enters at Y 0, so it is invisible for 24 frames. Render at phase 0 until the quad is installed | IC |

Without the cap, an all-straddle four-Light frame could exceed the 32,568 hard
gate (upper bound +437 against 341 headroom). Wave members are admitted
`spacing` frames apart (16 on the L2 paths, 32 on the L1 free waves). At an
integer dy their Y differ by multiples of 8, so they share a phase and all
straddle on the same frames (IC). The cap makes the
bound deterministic. Each straddling cell over **non-space** (stars, debris)
adds about 2 × 179 CPU for the slot; the measured share in §4.1 makes that
rare, but the native route must confirm it.

The per-task quick check (capital Spread NORMAL, capital-960) **contains no
Light**. The implementation must also run the four-Light EASY route and an L1
sector-2 route.

---

## 5. Ranking (Q5)

| Rank | Option | Visual gain | Work | Cycles | Bytes / codes |
| --- | --- | --- | --- | --- | --- |
| 1 | Fast path alone | none | small | **−166 CPU per Light** (M upper bound) | +6…+8 kernel B; 0 codes |
| 2 | **R1** fast path + 4-line quads, all pairs, cap 3 | 8 → 4 frames (free), 16 → 8 (escort) | medium | ≤ today at four Lights (cap); lower on average | +8 RAM, +100…+140 hot B, +40…+60 cold B; codes 52–55, 96–99, 104–107 |
| 3 | **R2** = R1 + 2-line for one smooth pair | 8 → 2 frames (Interceptor feel) for the current look; others 8-line | R1 + medium | as R1, straddles 75 % of frames | R1 + ~20–40 B (3-quad lazy install, pair rule); same codes |
| — | R6 speed change (2 lines/frame) | 8 → 4 frames | trivial | none | balance change, out of scope (`docs/balance-backlog.md`) |
| rejected | PMG / dynamic redraw / hull time-share / fine scroll / 2-line for all pairs | | | | §1, §2.2, §2.4 |

### 5.1 Implementation session spec

* **Branch:** `feat/light-phase-quads` from `main` (after the owner merges
  `codex/smoke-fixes-1119`).
* **Scope:** `src/hybrid/light-kernel.s` (render, erase,
  `light_cell_resolve`, `light_top` per D2, bottom clip; LIGHT_CELL_COUNT 2 → 4
  with cell-major backing), a cold quad generator in a level-loaded tail, a
  pending-quad flag, the generated ABI/contracts (`tests/source-contracts`),
  and `docs/memory-map.md`. No C motion, balance or Director change. No PMG.
* **Order:** (1) fast path: own commit, measured alone. (2) quad renderer
  with R1 mapping. (3) Only after owner D1 = 2-line: the R2 mapping.
* **Correctness invariants:** fast path only when the capture is `$00` **and**
  `ENTITY_SCREEN_HI = 0`. The debris resolver is address-keyed, so a `$00`
  inside a published debris footprint must still take the slow path. Quads are
  4-aligned for the erase `ora`. A straddling Light never enters the recycled
  bottom row. Render at phase 0 until the pair's quad is installed. The flash
  (bit 7 clear) works per code unchanged.
* **Tests:** `light-wingman`, `light-multiplicity`, `light-interceptor`,
  `interceptor-*`, `light-shot-slot-restore`, `debris-visibility-gate`,
  `plasma-fx`, `source-contracts`, plus new focused tests: 2-row
  capture/erase/resolver ownership, fast-path equivalence over debris, quad
  bytes equal the shifted pair, the cap. Full `npm test` A/B/C vs `main`.
* **Gates:** byte gates; **boot ≤ 1,402 host frames** (boot payload must stay
  byte-neutral; see §2.3); quick check capital Spread NORMAL and capital-960;
  **also four-Light EASY ≤ 32,568** and an L1 sector-2 natural route.
* **Smoke (owner):** L1 s2 free Wingmen, both looks (`flight-lead` and
  default); escort Wingmen under the L1 Bomber; Interceptor climb and hold; L2
  path waves with four Lights; kill and hit flash on a straddling Wingman;
  breakup position; a Wingman over near stars and debris (no resurrected or
  stale glyph); a hostile shot leaving a straddling Wingman (the V tip may be
  clipped for 1–2 frames); bottom exit; capital entry after Lights; boss
  escorts; pause and resume.

---

## 6. Owner decisions

* **D1 — step size.** 4-line for every look (R1) vs 2-line for the current
  look with others 8-line (R2). Recommended: ship R1 and decide on R2 after
  smoke. R2 reuses R1's renderer.
* **D2 — hit box follows the drawn top.** `light_top` becomes `Y & $FC` (R1)
  or `& $FE` (R2) for PairShot hits, contact and hostile shot spawn, as the
  player's hit box follows the drawn hull (`1ce7efe`). Hits move by up to 4
  lines. Deterministic replays and trace pins become stale expectations of an
  accepted change. Recommended: yes.
* **D3 — consume the hostile-visual growth room 94–99/104–107.** No current
  plan uses it. Recommended: yes. If not, the free codes shrink to 52–58 and
  only one quad fits: R1 for pair 0 only.
* **D4 — straddle cap of 3** in four-Light frames (L2 paths only).
  Recommended: yes.

---

## 7. Open risks

* Boot-record bytes for the hot kernel growth (§2.3) need an offset or a move
  of a cold segment; the 1-frame boot margin allows no new sector.
* Harness cycles are CPU only; the wall projection uses the documented
  2.0–2.2 factor. The four-Light route must be measured natively.
* The free-code evidence covers L1 (all 12 campaign levels use
  `level-01.json`). Check the L2 phase module and the M7 recipes with the same
  scan before relying on 94–107.

## 8. Probes (not committed; under `build/vs65-23/`, removed at task end)

`probe-publish` (slot costs), `probe-cell` (per-cell render/erase),
`probe-resolvers`, `probe-fastpath` (in-memory trampoline, no game bytes),
`probe-run` + `probe-dwell` (natural runs: screen-code scan, charset diff, Light
trajectories; default build and `--level=1:sector=2`), `probe-under` (captured
bytes), `probe-charset`, `probe-art`. The harness needs `dist/` to match the
build, so `dist/` was temporarily overwritten with this branch's own build and
restored with `git checkout -- dist` before every commit.
