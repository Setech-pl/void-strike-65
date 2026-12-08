# VS65-229 (T9) · Barb Mine: run bytes on L7, L8 and L10, and the flown placements

**Result:** the Barb Mine fits every planned level with no new kit verb.

| Level | Run bytes | Free |
| --- | ---: | ---: |
| L7 (beside the Spire and the Lockbolt) | 1,371 of 1,405 B | 34 B |
| L8 (alone) | 1,152 B | 253 B |
| L10 (alone) | 1,152 B | 253 B |

The type and its tests are committed **unbound**. The normal build is
byte-identical to the base (the ATR and all 12 shipped runs). The bindings
are the owner's decision (section 5).

- **Base:** `fix/vs65-227-bracket-final` `0c39859`.
- **Branch:** `docs/vs65-229-barb-mine-l7-bytes`.
- **Measured** on the linker output (`__REGION_RUN_SIZE__`) and on natural
  native routes unless marked ESTIMATE.
- **Comparison data:** VS65-227's gauntlet metrics (the base ATR), and play
  review round 3 for the P8 limits.

## 1. The type

[`assets/regions/types/barb-mine.json`](../../assets/regions/types/barb-mine.json)
is pure kit data. Its source is the design in `docs/plans/region-enemies-v1.md`
(branch `docs/vs65-165-region-enemy-proposals`): "anchors in one lane, fires
once, expires".

| Phase | What it does |
| --- | --- |
| `enter` | Drifts down 2 lines a frame and moves one cell toward its lane every fourth frame, from ten cells outside the lane. It anchors at row 88, deeper than any other region Light. |
| `warn` | The difficulty's warning (48 / 40 / 32 frames, the run's shared triple). |
| `fire` | One PULSE down the lane, using the frame's token. If no token comes within 16 frames, it does not fire. |
| `spent` | Stays anchored for 24 frames with the rest look: a contact hazard and a last target. |
| `exit` | Expires in place on the next tick. |

- **Expiry without a verb:** the `exit` phase is a top exit with `dy 0` and
  `arg 255`. The kit's top exit retires a member "before the move when
  `y < arg`", so the member retires where it stands, and the kernel's erase
  loop clears its cells (a slot retired this frame is still erased). The
  name `exit` lets the gauntlet count an escape.
- **Look:** a spiked ring, four barbs on the diagonals around the generator
  core (18 R / 2 W). The mockup's solid thorn was two pixels from the L7/L8
  stock "thorn" Wingman skin. The ring's shape distance from every Light is
  62-73 % on L7 and L8 and 54-70 % on L10 (the visor 54 %); the rule is at
  least 50 %.
  - No COLPF1 pixel. `onWhiteHighlight: "R"`, so on L7 and L10 the core is
    the hostile hue.
  - **Warning:** the ring closes into a disc and a needle drops to the bottom
    row (the shot's column). It blinks with a frame in which the barbs flare
    and the core goes dark.
  - **Hit frame:** the disc cracks.
  - Every warning frame differs from the rest look by at least 8 pixels.
- **Numbers:** HP 2, 20 points, 2 members, spacing 144.
  - Longest life 134 frames (EASY, token refused), so one mine is live at a
    time.
  - Lanes must be 88-160 so the drift's start is on the playfield. The
    generator refuses others (it refused one flown variant, lanes 88/164).
- **Tick (harness, worst per phase):**

  | Phase | Cycles |
  | --- | ---: |
  | `enter` | 719 |
  | `warn` | 743 |
  | `fire` | 784 |
  | `spent` | 481 |
  | `exit` | 349 |

  All are under the kit's 860 bound.

## 2. Run bytes (of 1,405)

The build links each candidate level's run in the real window: its shipped
bindings plus the candidate (section 4). These are test-only files,
`build/region-run-candidate-l<N>.bin` and `build/region-run-candidates.json`.
They are never on the disk.

| Level | Types | Shipped | With the Barb Mine | Free |
| --- | --- | ---: | ---: | ---: |
| L7 | Spire, Lockbolt + Barb Mine ($C2) | 1,269 | **1,371** | 34 |
| L7, two Barb bindings (s5 w2 + s5 w1) | as above | 1,269 | 1,377 | 28 |
| L8 | Barb Mine alone ($C0) | 18 (empty) | **1,152** | 253 |
| L10 | Barb Mine alone ($C0) | 18 (empty) | **1,152** | 253 |

The two-binding L7 run was built in an isolated copy; the pair was not flown
together.

Where L7's +102 B go (the shipped L7 run against the candidate):

| Part | Bytes |
| --- | ---: |
| Look (the run's look table) | 16 |
| Armed, pulse and hit cells (`KIT_ALL_FRAMES`: every type of the run has all three) | 48 |
| Type record | 6 |
| Binding | 6 |
| Five phases × 5 | 25 |
| `kit_tip_group` entry | 1 |
| Kit code (C 780 → 817 B is exactly the 37 B of tables; the ASM half +1 is the group byte) | **0** |
| **Total** | **102** |

- The warning triple is shared with the Spire and the Lockbolt, so it costs
  no byte.
- A second binding costs 6 B.
- **Against the estimates:**
  - VS65-165 estimated 186-262 B for the run, with code. No code was needed.
  - campaign-enemies-v2 §2.1 estimated 45-63 B per type plus 7 B per binding.
    It omitted the 48 B of telegraph cells, as with the Bracket (VS65-218).
  - The plan's L7 ESTIMATE was ~1,230 B; measured 1,371 B.

## 3. Placements flown

Method:

- **Routes:** the 3 natural routes of the bound level (ROOKIE / PILOT / ACE),
  on a full build of the variant bindings. Every other level's run and image
  is unchanged, so their routes are VS65-227's.
- **Columns:** length change against VS65-227 per cell; flags for:
  - P7: the +8 s step to the base neighbours;
  - P8: the whole-road drought over the round-3 limit and above the base, so
    an accepted cell may not get worse;
  - P6: boss-entry hull under 3 where the base had 3 or more.
- **Barb Mine:** natural kills / encounters, and hull lost to it.
- **Lanes:** 100/148 for the first pass of each wave, 96/156 after that,
  unless shown.

**L7** (12 flown; free: s1 w1-w3, s2 w1, s2 w3, s5 w1-w3):

| Wave | Lanes | R / P / A length | Flags | Barb kills |
| --- | --- | --- | --- | ---: |
| s1 w1 stalk Wingmen | 100/148 | -5.8 / 0.0 / +16.4 | A: P7 L7 -> L8 2.1 s, P6 | 0/6 |
| s1 w2 pincer Interceptors | 100/148 | -5.7 / 0.0 / +20.4 | A: P7 -1.9 s, P8 77.8 s | 1/6 |
| s1 w3 glide Wingmen | 100/148 | 0.0 / -14.0 / +3.4 | A: P8 79.3 s (base 73.0) | 3/6 |
| s2 w1 stinger Interceptors | 100/148 | 0.0 / -5.5 / +3.4 | A: P8 79.3 s | 2/6 |
| s2 w3 talon Interceptors | 100/148 | -9.1 / -2.3 / +20.5 | A: P7 -1.9 s | 1/6 |
| s5 w1 glide Wingmen | 100/148 | +1.2 / +0.2 / -0.4 | clean | 1/6 |
| s5 w1 | 96/156 | -0.1 / 0.0 / -0.4 | clean | 3/6 |
| s5 w1 | 100/160 | -5.7 / 0.0 / -0.4 | clean | 3/6 |
| **s5 w2 talon Interceptors** | 100/148 | -0.1 / +0.2 / -0.4 | clean | 2/6 |
| **s5 w2** | **96/156** | **-0.1 / +0.2 / -0.4** | **clean** | **4/6** |
| s5 w2 | 100/160 | -0.1 / +0.2 / -0.4 | clean | 4/6 |
| s5 w3 pincer Wingmen | 100/148 | +2.5 / +6.8 / +4.8 | R: P7 7.5 s, P8 84.1 s; P: P7 2.8 s | 0/6 |

- Every pre-capital wave breaks L7 ACE: its step to L8 (P7) or its accepted
  drought cell (P8, 73.0 s). L7 PILOT's step to L8 is only 9.6 s.
- **Boss curve (tier-2 Spine, 18 replays each):**

  | Binding | EASY | MEDIUM | HARD |
  | --- | ---: | ---: | ---: |
  | s5 w2 96/156 | 96.0 | 115.4 | 141.5 |
  | s5 w1 96/156 | 92.6 | 115.4 | 141.1 |
  | Band | 80.6-98.6 | 100.8-123.2 | 126-154 |

  s5 w2 is identical to the base to the decimal. The boss order holds
  against L6 and L8.

**L8** (11 flown, plus 1 refused by the generator; free: s1 w1-w3, s2 w1-w2):

| Wave | Lanes | R / P / A length | Flags | Barb kills |
| --- | --- | --- | --- | ---: |
| s1 w1 lash Wingmen | 96/156 | +6.0 / -2.7 / -4.9 | R: P7 L8 -> L9 6.1 s; P: P7 L7 -> L8 6.9 s; A: P8 60.4 s | 3/6 |
| s1 w2 coil Interceptors | 96/156 | -3.7 / -16.4 / -2.0 | R: P7 6.2 s, P6; P: P7 -6.8 s | 5/6 |
| s1 w2 | 100/148 | -3.7 / -16.4 / -5.5 | as above, A: P8 67.5 s | 5/6 |
| s1 w3 stalk Wingmen | 96/156 | -5.1 / -1.1 / -1.5 | R: P7 4.9 s; A: P8 77.1 s | 3/6 |
| s2 w1 rake Wingmen | 96/156 | -10.4 / -3.5 / +8.8 | R/P: P7; A: P8 63.1 s | 3/6 |
| **s2 w2 fan-climb Interceptors** | **96/156** | **+2.7 / -2.3 / +1.0** | **P: P7 L7 -> L8 7.3 s** | **6/6** |
| s2 w2 | 100/148 | -9.5 / +0.2 / +1.7 | R: P7 0.4 s; A: P8 63.4 s | 3/6 |
| s2 w2 | 104/144 | -2.1 / -1.5 / +1.7 | R: P7 7.8 s; A: P8 63.4 s | 0/6 |
| s2 w2 | 156/96 | -7.2 / -0.6 / -1.3 | R: P7 2.7 s; A: P8 66.0 s | 6/6 |
| s2 w2 | 92/160 | -5.0 / -2.3 / +1.0 | R/P: P7 5.0 / 7.3 s | 3/6 |
| s2 w2, HP 3 (tune) | 96/156 | -4.7 / -7.2 / +1.0 | R/P: P7 5.2 / 2.4 s | 2/6 |

- **No L8 placement keeps every gate.** L8 sits between a 9.6 s step from L7
  (PILOT) and P8 L8 ACE (50.6 s, limit 55.7 s). The Bracket met the same
  walls (VS65-221/224).
- The closest is s2 w2 96/156. It keeps P8 (ACE 53.4 s), P6 and the boss curve
  (it is before the capital, so it is no curve input). It shortens L8 PILOT
  by 2.3 s, so the L7 -> L8 PILOT step is 7.3 s; with the L7 candidate
  (+0.18 s) it is 7.1 s.

**L10** (14 flown, lanes 96/156; free: s1 w1-w5, s2 w1-w5, s5 w1-w4):

| Wave | R / P / A length | Flags | Barb kills |
| --- | --- | --- | ---: |
| s1 w1 recall Wingmen | +6.6 / -4.6 / +4.8 | P: P6 | 3/6 |
| s1 w2 fork Interceptors | +6.6 / 0.0 / -2.0 | clean (A drought 76.7 s, base 70.9, limit 81.5) | 3/6 |
| s1 w3 hairpin Wingmen | +16.7 / -1.1 / +2.6 | R: P6 | 5/6 |
| s1 w4 boomerang Interceptors | +2.2 / -4.1 / +2.1 | R: P8 112.4 s | 3/6 |
| s1 w5 disperse Wingmen | +6.6 / -0.6 / +8.9 | A: P7 6.0 s, P8 106.6 s | 6/6 |
| s2 w1 flank-east Wingmen | +3.7 / -5.1 / -0.9 | R: P8 113.8 s | 5/6 |
| s2 w2 hairpin Interceptors | +7.8 / -3.8 / +2.7 | R/A: P8 | 3/6 |
| s2 w3 flank-west Wingmen | +7.4 / -5.5 / +4.1 | R: P8, P6; P: P7 7.6 s; A: P8 | 4/6 |
| s2 w4 piston Interceptors | +2.4 / +3.7 / +0.5 | R/A: P8 | 3/6 |
| s2 w5 fork Wingmen | +2.4 / -6.2 / +2.3 | R/A: P8; P: P7 6.9 s | 4/6 |
| s5 w1 disperse Wingmen | +2.8 / -0.1 / 0.0 | clean (R: one death to the mine) | 4/6 |
| **s5 w2 recall Interceptors** | **0.0 / 0.0 / 0.0** | **clean** | **5/6** |
| s5 w3 flank-east Wingmen | 0.0 / +0.3 / +4.3 | A: P8 101.1 s | 4/6 |
| s5 w4 hairpin Interceptors | 0.0 / -0.1 / +0.6 | clean | 3/6 |

- **Boss curve (tier-3 Citadel):**

  | Binding | EASY | MEDIUM | HARD |
  | --- | ---: | ---: | ---: |
  | Base | 88.8 | 108.5 | 146.7 |
  | s5 w2 | 88.5 | 108.1 | 146.1 |
  | s5 w4 | 89.4 | 110.2 | 149.4 |
  | s5 w1 | 88.5 | 108.5 | 146.7 |
  | Band | 84.5-103.2 | 105.6-129.0 | 132.0-161.3 |

  All three are in band, and the boss order holds against L9 and L11.
- s1 w2 is before the capital, so it is no curve input.

**PAL** (natural routes, the recommended bindings):

- 0 frames over the hard gate, 0 misses.
- Route peaks against the base:

  | Route | ROOKIE | PILOT | ACE |
  | --- | --- | --- | --- |
  | L7 | 31,639 / 31,639 | 31,848 / 31,848 | 31,735 / 31,751 |
  | L10 | 31,542 / 31,539 | 31,535 / 31,534 | 31,608 / 31,599 |
  | L8 s2 w2 | 32,103 / 32,106 | 32,172 / 32,136 | 32,214 / 31,961 |

- The worst frame with a Barb Mine live is 29,610 cycles.

## 4. Proposed placement per level

[`assets/regions/candidates.json`](../../assets/regions/candidates.json)
holds the three candidates. The build links them, and
`tests/region-barb-mine.test.mjs` flies them.

| Level | Candidate | Run | Gates | P2 |
| --- | --- | ---: | --- | --- |
| **L7 (reveal)** | s5 w2 talon Interceptors, lanes 96/156, look $C2 | 1,371 (34 free) | clean: length -0.14 / +0.18 / -0.42 s; droughts, deaths and boss curve as base | 4/6 |
| **L8** | s2 w2 fan-climb Interceptors, 96/156 | 1,152 (253 free) | **P7 L7 -> L8 PILOT 7.3 s** (7.1 s with the L7 candidate); every other gate clean | 6/6 |
| **L10** | s5 w2 recall Interceptors, 96/156 | 1,152 (253 free) | clean: every length, drought and death count as base; boss curve in band | 5/6 |

**P2 natural kill share:**

- L7 + L10 = 9 of 12 (75 %, band 25-90 %, with escapes).
- With L8 = 15 of 18 (83 %).

The aggressive bot was not flown for the candidates. The gauntlet does
that once the owner binds them.

## 5. Options for the owner

L7 fits, so no recurrence has to leave L7. The open choice is L8.

| Option | Effect | Risk / follow-up |
| --- | --- | --- |
| **A. L7 + L10 only; L8's run stays empty** (recommended) | Reveal on L7 (s5 w2) and recurrence on L10 (s5 w2); both clean | The plan's L8 recurrence is dropped; L8 keeps no region type, as after VS65-227 |
| B. L7 + L8 + L10 | As A, plus L8 s2 w2 | P7 L7 -> L8 PILOT 7.1 s, under the +8 s rule; needs the owner's acceptance of that cell |
| C. A second L7 binding (the plan's "2 claims for a reveal": s5 w2 + s5 w1) | L7 1,377 B (28 free), MEASURED | Not flown as a pair; L7's ACE drought and the boss curve must be re-flown |
| D. L10 at s1 w2 (before the capital) instead of s5 w2 | Clean, no boss-curve input | L10 ROOKIE +6.6 s; ACE drought 76.7 s (limit 81.5); 3/6 kills |

Not needed:

- Moving the reveal to L8 (the task's fallback if L7 did not fit). L8 has
  no clean wave anyway.
- Dropping the Spire or the Lockbolt from L7.

## 6. Reproduce

```text
node scripts/build.mjs                       # links build/region-run-candidate-l{7,8,10}.bin
cat build/region-run-candidates.json         # payloadBytes / freeBytes / shippedPayloadBytes
node --test tests/region-barb-mine.test.mjs
```

To bind a candidate, move its entry from `assets/regions/candidates.json` to
`assets/regions/bindings.json`, after the level's other bindings so their
look keys stay. Then run the gauntlet and the boss curve.
