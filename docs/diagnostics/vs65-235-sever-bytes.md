# VS65-235 (T10) · Sever: run bytes on L8, L9 and L11, and the flown placements

**Result:** the Sever fits L8 and L11 alone; L9, beside the Shutter, overflows by 38 B.

| Level | Run bytes (of 1,405) | Free |
| --- | ---: | ---: |
| L8 (alone) | 1,286 | 119 |
| L11 (alone) | 1,286 | 119 |
| L9 (beside the Shutter) | **1,443** | **-38** (does not link) |

- **No clean L8 placement:** L8 hits the same walls as the Bracket and the
  Barb Mine.
- **The type is committed unbound.** The normal build is byte-identical to the
  base (the ATR, the boot image, all 12 shipped runs and both probes).
- **The bindings are the owner's** (section 5).

**Context:**

- **Base:** `fix/vs65-233-hostile-sparks` `ef75d81`.
- **Branch:** `docs/vs65-235-sever-bytes`.
- **Measured** on the linker output (`__REGION_RUN_SIZE__`), on the 6502
  harness and on natural native routes, unless marked ESTIMATE.
- **Comparison data:**
  - VS65-233's gauntlet metrics for the base ATR `5cdaa197…`, equal to
    VS65-230's field for field;
  - play review round 3 for the P8 limits;
  - `docs/boss-curve.json` for the boss curve.

## 1. The type

[`assets/regions/types/sever.json`](../../assets/regions/types/sever.json).

**Source:** the design in `docs/plans/region-enemies-v1.md` (branch
`docs/vs65-165-region-enemy-proposals`): "crosses on a shallow hook, fires one
LASER bolt on the turn, the plate caps Spread at one damage on the first
hit".

### Flight

Pure kit data, the first type that never brakes for its warning:

| Phase | What it does |
| --- | --- |
| `dive` | Straight down its flank column, 4 lines a frame (twice a stock Light's pace), to row 56. Its flank column is the lane minus or plus the entry offset (40). No telegraph. |
| `warn` | The hook, while it warns. It slows to a line a frame and swings one cell every second frame onto its lane: ten cells in the first 20 frames. Then it sinks along the lane. The claw and its pulse frame blink 4 / 4 for the difficulty's warning (48 / 40 / 32 frames, the run's shared triple). The last 8 frames are steady and always on the lane. |
| `fire` | One LASER bolt (the Interceptor's and the Lockbolt's) straight down the lane, still sinking. It uses the frame's token; with no token within 16 frames, no shot. |
| `exit` | The hook's return: the sickle climbs 4 lines a frame and swings one cell a frame back toward the side it came from. |

**Numbers:**

- HP 2, 25 points (the Shutter's: above the 20-point region Lights for the
  plate), 2 members, spacing 128.
- Longest life 104 frames, so one Sever is live at a time.
- Lanes must be 88-160, so that the dive column stays on the playfield. The
  generator refuses other lanes (test-enforced).

### The plate (Spread cap) and the deflect

- **`spreadCap`** (VS65-202's verb, first used here): a Spread hit on a
  member at full HP deals one point instead of 1 + the Spread bonus (1).
  - Elsewhere one Spread volley kills any 2-HP Light. The Sever takes two
    Spread hits, or two basic hits.
  - A capped hit is a hit for accuracy.
  - After any first hit the plate is gone, and the stock rules apply.
  - Two pellets of one volley on the same frame still kill: the second is no
    longer at full HP.
- **The deflect**, so the resistance is readable rather than a silent hit
  that does not kill. This is the one new kit verb, `KIT_HAS_DEFLECT`.
  - A Spread hit that the cap takes shows the type's deflect frame (its
    `look.block`, tip state 4) for three frames instead of the common streak.
  - If the warning comes on while the deflect shows, the deflect ends in the
    type's hit frame once, so the warning's shape stays (the VS65-194 rule).
  - A deflect on the dive's last frame shows one deflect frame, then the hit
    frame, then the warning: the cue never drops (test-enforced).
  - A basic hit at full HP is the stock hit (the streak); it strips the plate.
- **Implementation:**
  - `region-kit.c`:
    - `region_c_hit` sets the deflect when the cap fires on a Spread hit;
    - the block-frame code ends a deflect on the warning in the hit frame,
      for a capped type only, so the Shutter's block keeps its VS65-216
      behaviour.
  - Generator:
    - a capped type's `look.block` is its deflect;
    - one shield block type per run, which the shot-render hook guards;
    - `KIT_HAS_DEFLECT`;
    - `verbs.deflect` and `verbs.guard` only in a run that has a deflect.
  - The shot-render hook's site moved to a new define, `REGION_RUN_SHOT`.
    `REGION_RUN_BLOCK` stays the kit's tables and the two-pass tip copy. A
    deflect-only run has no shot site: its shot is a hit, not a block.
  - Every shipped run is unchanged, byte for byte.

### Look

A sickle: a hooked blade curling from a head at the top right, round a
hollow, to a barb at the bottom right. Pale ribs on the inner curve.

- **Colours:** 19 R / 4 W.
  - The mockup's COLPF1 pixels (the allied steel) are gone.
  - `onWhiteHighlight: "R"`, so on L9 (grey $0C) the ribs are the hostile
    hue. L8's ($2E) and L11's ($3E) highlights are hostile tints.
  - The deflect frame is R only.
- **The only asymmetric region look** (test-enforced: no lit row is its own
  mirror).
- **Shape distance** (friend/foe measure; the rule is at least 50 %, the
  test asks 60 %):

  | Level | Range | Closest |
  | --- | --- | --- |
  | L8 | 69-79 % | |
  | L9 | 63-79 % | carapace 63 %, Shutter 74 % |
  | L11 | 69-79 % | |
- **Warning:** the sickle turns into a symmetric claw facing down with a
  needle between its tips, the LASER's column.
  - The pulse frame closes the tips on the needle and widens the emitter.
  - The hit frame cracks the claw.
  - Every armed frame differs from the sickle by at least 8 pixels.
- **Deflect:** the sickle stays, its ribs go dark and four sparks fly off its
  back.

### Cycles (harness, no DMA)

**Tick, worst per phase:**

| Phase | Cycles |
| --- | ---: |
| `dive` | 635 |
| `warn` | 838 |
| `fire` | 831 |
| `exit` | 477 |

All are under the kit's 860 bound.

**Hit, `light_shot` entry to RTS:**

| Hit | Cycles | Against a survived stock basic hit (241) |
| --- | ---: | ---: |
| Sever, basic | 411 | +170 |
| Sever, capped Spread (with the deflect) | 417 | +176 |

- Paid on hit frames only, within the hook's 200-cycle bound.
- While the hit site is installed (a level that binds the Sever), a stock
  Light's hit pays +16 (VS65-202).

## 2. Run bytes (of 1,405)

**Method:**

- The build links each candidate level's run in the real window as a
  test-only file: `build/region-run-candidate-l<N>.bin`, with its bytes in
  `build/region-run-candidates.json`.
- L9 does not link with the deflect. It and the variants below were measured
  in a copy with the window widened (the VS65-218 method,
  `docs/diagnostics/vs65-218-measure-window.patch`, never committed).

| Run | No cap, no deflect (the plan's "Hook") | Cap, no deflect (the streak) | **Cap + deflect (as committed)** |
| --- | ---: | ---: | ---: |
| L8 alone (empty: 18) | 1,147 | 1,232 | **1,286** (119 free) |
| L11 alone (empty: 18) | 1,147 | 1,232 | **1,286** (119 free) |
| L9 beside the Shutter (shipped: 1,280) | 1,377 (28 free) | 1,404 (1 free) | **1,443 (38 over)** |

### L8 / L11 (Sever alone): where the 1,286 B go

| Part | Bytes |
| --- | ---: |
| The kit run with the Sever's data and no hit hook (the data: look 16, armed / pulse / hit cells 48, type 6, binding 6, four phases 20, group 1, warning triple 3) | 1,147 |
| **Hit-hook install and the cap** | **+85** |
| – the veneer `region_hit` (ASM) | 44 |
| – `region_c_hit` with the cap, `rk_spread`, `type_cap` (C) | 28 |
| – dispatcher entry `REGION_RUN_FN_HIT` | 7 |
| – site table: the hit site's two patched bytes (lo / hi / new) | 6 |
| **The deflect** | **+54** |
| – the block-frame C (the Shutter's machinery: counter, frame, column mark) | 49 |
| – the deflect's own C (the cap's set, the end in the hit frame) | 23 |
| – the deflect cell | 16 |
| – `REGION_RUN_BLOCK`'s two-pass tip copy (VS65-216's room saver) | −34 |
| **Total** | **1,286** |

**Notes:**

- **Resident cost: 0 B.** `region_hit_hook` (27 B in BROADSIDE's hole) and
  the 11-byte undo list are resident since VS65-202. The boot stays 208
  sectors.
- **Against the estimates:**
  - VS65-165: 214-294 B run plus the shared hit extension.
  - campaign-enemies-v2 §3.4: L8 ~1,333 B. Measured 1,286 B.

### L9 beside the Shutter: +163 B

- The Shutter's run already has the hit veneer, the block machinery and the
  two-pass copy.
- The increment is:
  - the Sever's data: 97 B;
  - the cap: 27 B (`type_cap` 2, its C 25);
  - the deflect: 39 B (its cell 16, its C 23).
- 1,280 + 163 = 1,443, so **38 B over**.

**Without the deflect it links with 1 B free** (1,404 B). That would be the
same type with the common streak in place of the deflect on L9 alone, which
breaks the "readable resistance" rule there, and the kit has no per-level
switch for it today. No kit trim of 38 B in a run with a shield and a deflect
was found that leaves every shipped run byte-identical. A trim that changes
L5's and L9's shipped runs is a separate task: ESTIMATE 38 B or more,
candidates not costed.

## 3. Placements flown

39 variants, 117 natural routes.

**Method** (as VS65-229):

- A full build of the variant bindings, then the bound level's 3 natural
  routes (ROOKIE / PILOT / ACE) against VS65-233.
- Flags:
  - **P7:** the +8 s step to the base neighbours;
  - **P8:** the whole-road drought over the round-3 limit and above the base;
  - **P6:** boss-entry hull under 3 where the base had 3 or more.
- **Lanes do not change a route's length:** every lane pair of one wave gives
  the same deltas. The length change is the wave swap itself; lanes only
  move kills.
- **Flight / fight** in the notes is the road time vs the boss fight time,
  against the base.

### L8

13 flown. Free waves: s1 w1-w3, s2 w1-w2, all before the capital.

| Wave | Lanes | R / P / A length (s) | Flags | Sever kills |
| --- | --- | --- | --- | ---: |
| s1 w1 lash Wingmen | 96/156 | +9.0 / -9.9 / -7.3 | R: P7 L8→L9 3.1, P6; P: P7 L7→L8 -0.5 | 0/6 |
| s1 w1 | 100/148 | -4.4 / -9.9 / -7.3 | R: P7 5.7; P: P7 -0.5 | 1/6 |
| s1 w1 | 92/160 | +9.0 / -9.9 / -7.3 | as 96/156 | 0/6 |
| s1 w2 coil Interceptors | 96/156 | -3.7 / -16.4 / -5.4 | R: P7 6.3, P6; P: P7 -7.0; A: P8 66.6 | 2/6 |
| s1 w3 stalk Wingmen | 96/156 | -5.1 / +1.4 / +4.2 | R: P7 5.0; P: P8 68.7 (limit 67.4) | 0/6 |
| s2 w1 rake Wingmen | 96/156 | +2.5 / -2.1 / +2.4 | R: P6; P: P7 7.4; A: P8 68.7 | 0/6 |
| s2 w2 fan-climb Interceptors | 96/156 | +0.6 / -3.6 / +6.9 | P: P7 5.8; A: P8 58.8, P6 | 3/6 |
| s2 w2 | 100/148 | as 96/156 | as 96/156 | 3/6 |
| s2 w2 | 92/160 | as 96/156 | as 96/156 | 0/6 |
| s2 w2 | 104/144 | as 96/156 | as 96/156 | 0/6 |
| **s2 w2** | **156/96** | **+3.9 / -3.1 / +5.2** | **P: P7 L7→L8 6.3; A: P8 57.2 (limit 55.7)** | **3/6** |
| s2 w2, spacing 192 (type tune) | 156/96 | -2.1 / -1.3 / +0.9 | R: P7 8.0; A: P8 59.5 | 0/6 |
| s2 w2, count 3 (type tune) | 156/96 | +4.4 / -0.2 / +1.5 | R: P7 L8→L9 7.7; A: P8 60.9 | 4/8 |

**No L8 placement keeps every gate.**

- L8 sits between two limits:
  - the 9.4 s L7 → L8 PILOT step: L8 PILOT's road shortens by 1.6-15 s on
    every wave except s1 w3;
  - L8 ACE's drop chain: a whole-road drought of 50.6 s against a limit of
    55.7 s. Region Lights give no capsule credit.
- Only s1 w1 and s1 w3 keep ACE's chain, and both break ROOKIE or PILOT.
- The Bracket (VS65-221/224) and the Barb Mine (VS65-229) met the same walls.
- The closest is s2 w2 156/96: two cells open (PILOT P7 6.3 s, ACE P8 57.2 s),
  3 of 6 killed. The candidate uses it.

### L11

18 flown. Free waves: s1 w1-w6 (before the capital) and s5 w1-w4 (after it).

| Wave | Lanes | R / P / A length (s) | Flags | Sever kills |
| --- | --- | --- | --- | ---: |
| s1 w1 flank-east Wingmen | 96/156 | -9.8 / -14.6 / +1.1 | P: P7 7.0; A: P6 | 0/6 |
| s1 w2 flank-west Wingmen | 96/156 | -9.8 / -19.4 / -6.5 | P: P7 2.2; A: P6 | 2/6 |
| s1 w3 piston Wingmen | 96/156 | -9.8 / -27.7 / +1.9 | P: P7 -6.1 | 0/6 |
| s1 w4 hairpin Interceptors | 96/156 | +0.5 / -27.7 / -2.0 | P: P7 -6.1; A: P8 97.6 | 3/6 |
| s1 w5 fork Wingmen | 96/156 | -0.3 / -18.8 / -4.7 | P: P7 2.8 | 3/6 |
| s1 w6 recall Interceptors | 96/156 | +10.8 / -4.0 / +0.9 | A: P8 103.8 (limit 86.0), P6 | 3/6 |
| s1 w6 | 100/148 | -0.5 / -4.0 / +0.9 | as 96/156 | 3/6 |
| s1 w6 | 92/160 | +10.8 / -4.0 / +0.9 | as 96/156 | 0/6 |
| s1 w6 | 104/144 | -0.5 / -4.0 / +0.9 | as 96/156 | 0/6 |
| s5 w1 disperse Wingmen | 96/156 | -3.6 / -28.3 / -11.5 | P: P7 -6.7, P6; A: P7 3.4, P6 | 1/6 |
| s5 w2 boomerang Wingmen | 96/156 | 0.0 / -13.7 / +11.8 | P: P7 7.9; A: P6 | 2/6 |
| **s5 w2** | **100/148** | **0.0 / -13.7 / +11.8** | **P: P7 L10→L11 7.9; A: P6** | **3/6** |
| s5 w2 | 92/160 | as 96/156 | as 96/156 | 0/6 |
| s5 w2, spacing 192 (type tune) | 100/148 | 0.0 / -14.8 / -3.9 | P: P7 6.8; A: P6 | 2/6 |
| s5 w2, count 3 (type tune) | 100/148 | +5.5 / -28.6 / -5.1 | R: P6; P: P7 -7.0 | 3/9 |
| s5 w3 hairpin Interceptors | 96/156 | -1.5 / -29.1 / -10.7 | P: P7 -7.5; A: P7 4.2 | 3/6 |
| s5 w3 | 100/148 | -1.5 / -15.3 / -10.2 | P: P7 6.3; A: P7 4.7 | 1/6 |
| s5 w4 disperse Wingmen | 96/156 | +9.3 / -28.3 / -11.4 | P: P7 -6.7; A: P7 3.5 | 3/6 |

**L11 PILOT is fragile on its own** (pre-existing):

- Its base road is 183.0 s, shorter than L10 PILOT's 187.1 s.
- Its 21.6 s step over L10 comes from a 78 s boss fight: the base arrives with
  hull 3 and dies in the fight.
- Every Sever wave lengthens the road (+2 to +10 s) or keeps it, but leaves
  the bot more hull, so the fight is 14-30 s shorter and P7 L10 → L11 fails.
  - Only s1 w6 keeps PILOT, at the cost of an ACE drought of 103.8 s.
- This is a length-pass item for L11, whatever the region type.

**The candidate, s5 w2 100/148:**

- ROOKIE identical.
- PILOT 0.1 s short of the step: the road is +2.5 s, the fight -16.2 s.
- ACE P6: boss-entry hull 1 (base 10), with no Sever hit on the ship.
- 3 of 6 killed.
- Tier-3 Spine boss curve:

  | Binding | EASY | MEDIUM | HARD |
  | --- | ---: | ---: | ---: |
  | Base | 104.7 | 118.0 | 161.8 |
  | s5 w2 100/148 | 104.7 | 118.0 | 165.7 |
  | Band | 92.7-113.3 | 115.9-141.7 | 144.9-177.1 |

  The curve copy reproduces the base cells exactly.

### L9

8 flown.

- **Beside the Shutter**, flown with the cap-only copy: the one that links.
  The deflect is visual only, so these flights stand for the Shutter + Sever
  options.
- **Instead of the Shutter**, with the deflect (L9 run 1,286 B).

| Variant | Wave | R / P / A length (s) | Flags | Sever kills |
| --- | --- | --- | --- | ---: |
| beside the Shutter | s1 w1 stalk Wingmen | +20.3 / -12.9 / +3.5 | R: P7 L9→L10 -4.6; A: P7 7.6 | 0/6 |
| beside the Shutter | s1 w2 coil Interceptors | +16.1 / -4.5 / +4.3 | R: P7 -0.4; A: P7 6.9 | 3/6 |
| beside the Shutter | s1 w3 pincer Wingmen | -4.2 / -1.9 / -2.8 | R: P7 L8→L9 7.9 | 3/6 |
| beside the Shutter | s5 w2 talon Interceptors | +4.0 / 0.0 / +3.9 | A: P7 L9→L10 7.2 | 2/6 |
| **beside the Shutter** | **s5 w3 rake Interceptors** | **-0.2 / -2.4 / 0.0** | **clean** (one PILOT death to the Sever; deaths as base) | **1/6** |
| instead of the Shutter | s5 w1 pincer Wingmen (the Shutter's wave) | -0.2 / 0.0 / -5.6 | **clean** | 1/6 |
| instead of the Shutter | s5 w2 | +4.0 / -3.1 / +4.1 | A: P7 7.1 | 2/6 |
| instead of the Shutter | s5 w3 | -0.2 / +3.4 / +11.8 | A: P7 L9→L10 -0.7 | 2/6 |

All lanes are 96/156.

**Tier-3 Breaker boss curve:**

| Binding | EASY | MEDIUM | HARD |
| --- | ---: | ---: | ---: |
| Base | 90.0 | 106.6 | 141.9 |
| Beside the Shutter, s5 w3 | 89.8 | 103.6 | 135.6 |
| Instead of the Shutter, s5 w1 | 91.4 | 109.4 | 134.0 |
| Band | 76.2-93.1 | 95.2-116.4 | 119.0-145.5 |

**PAL** (every flown route):

- 0 frames over the hard gate, 0 misses.
- Worst route peak 32,217 cycles (L11 s1 w6 ACE; base 31,986).
- Candidate peaks vs base:

  | Candidate | ROOKIE | PILOT | ACE |
  | --- | --- | --- | --- |
  | L8 s2 w2 | 32,103 / 32,106 | 32,025 / 32,136 | 31,964 / 31,961 |
  | L11 s5 w2 | 31,765 / 31,753 | 31,790 / 31,790 | 31,986 / 31,986 |

## 4. Proposed placements

[`assets/regions/candidates.json`](../../assets/regions/candidates.json) holds
two candidates. The build links them, and `tests/region-sever.test.mjs` flies
them (12 tests).

| Level | Candidate | Run | Gates | P2 |
| --- | --- | ---: | --- | --- |
| **L8 (reveal)** | s2 w2 fan-climb Interceptors, lanes 156/96, look $C0 | 1,286 (119 free) | **P: P7 L7→L8 6.3 s; A: P8 57.2 s** (limit 55.7); R clean | 3/6 |
| **L11** | s5 w2 boomerang Wingmen, lanes 100/148, look $C0 | 1,286 (119 free) | **P: P7 L10→L11 7.9 s** (the boss fight); A: P6; R clean; boss curve in band | 3/6 |
| L9 | none: 38 B over beside the Shutter (section 5) | — | — | — |

- **P2 natural kill share:** L8 + L11 = 6 of 12 (50 %, band 25-90 %).
- The Sever hit the ship once from 7 shots (1 tenth of hull) and caused no
  death on these routes.
- The aggressive bot and the critic were not run for the candidates. The
  gauntlet runs them after binding.

## 5. Options for the owner

### L8 and L11

| Option | Effect | Risk / follow-up |
| --- | --- | --- |
| **A (recommended)** | Bind both candidates. Accept L8 PILOT's P7 (6.3 s) and L8 ACE's P8 (57.2 s), and L11 PILOT's P7 (7.9 s) as cells. | Three open cells; L8 and L11 length pass later (P7 / P8 are structural there) |
| B | L8 length pass first: more road, or a drop in sector 2. Then re-fly L8. | Delays the reveal; the plan's L8 reveal is otherwise blocked by its walls for every region type |
| C | Reveal on L11 only (s5 w2), L8's run empty | One open cell; the plan's L8 reveal moves |

### L9

| Option | Bytes | Effect | Note |
| --- | ---: | --- | --- |
| **L9-1 (recommended)** | 1,280 (as shipped) | L9 stays the Shutter's alone; the Sever recurs on L11 only | No work; L9's recurrence goes (the plan's L9 = Harpoon reveal + Sever, Shutter) |
| L9-2 | 1,286 | The Sever instead of the Shutter on L9 (s5 w1, the Shutter's wave): clean, curve in band, 1/6 kills | The Shutter is then L5's only (its L6 recurrence went in VS65-221) |
| L9-3 | 1,404 (1 free) | The Shutter + the Sever without its deflect on L9 (the streak): s5 w3 clean, curve in band, 1/6 kills | Breaks "the resistance is readable" on L9; needs a generator option (a level's copy drops `look.block`), 0 runtime B |
| L9-4 | needs ≥38 B | The Shutter + the Sever with the deflect | A kit trim of L5 / L9's shipped runs first (its own task, owner smoke of the Shutter levels) |

**To bind:**

1. Move the chosen entries from `candidates.json` to `bindings.json`.
2. Update `tests/region-sever.test.mjs` from candidate to bound, as
   VS65-230 did for the Barb Mine.
3. Add the player-facing docs (`enemies`, `how-to-play`, EN + PL).
4. Run the gauntlet (incl. the aggressive bot and the critic), the boss curve
   (`--write`) and owner smoke.
