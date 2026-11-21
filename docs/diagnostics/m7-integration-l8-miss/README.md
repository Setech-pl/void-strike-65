# M7 integration: the level 8 missed frame (VS65-37)

Branch `integration/m7`. It holds `feat/m7-region4` (VS65-35) with
`fix/m7-review-tooling` (VS65-36) and `feat/light-quads-columns` (VS65-33,
light smoothing R1 with the column rule) merged in.

## Finding

The natural NORMAL route `campaign-win-8` (`--campaign-start=8`, Atari800 7.1.2 PAL,
DMA on) misses one frame. It is the only miss across levels 1-12.

```
PAL timing audit campaign-win-8 frames 11096 misses 1 preWait 25066 margin 357
  maxWall 65807 >target 49 >hard 1 FAIL
MISS row 3799 (frame 3799, host frame 4710, fighter): wall 65807 cycles,
  pre-wait 25066, margin 357
```

The audit's arithmetic fence margin is still +357. The measured release,
though, comes one physical frame late, so the real slack on this frame is
smaller than 357. The next worst frames are in the same sector: 32,401,
32,222 and 32,186 (frames 3842-3844).

## What the frame does

Frame 3799 is in sector 2 (elite). Three things happen on it:
- a Heavy formation is admitted (`enemy_state` 0 -> 1);
- Light slot 0 is admitted with look 24 (`light_archetype0` 12 -> 24);
- the capsule is falling (`pickup_state` 2).

No other Light is live. The profile segments (`scripts/runtime-wall-trace.mjs`
`traceProfileLabels`) compare as follows with the same admission on the
pre-merge base `cd67d15` (frame 3754 there; the routes diverge from frame
516 on, because R1 moves hit timing):

| Segment | Base `cd67d15` | Integration | Change |
|---|--:|--:|--:|
| after_player -> after_enemy (Heavy admission) | 7,533 | 7,528 | -5 |
| after_enemy -> after_fighter_projectile_update | 3,390 | 4,686 | +1,296 |
| after_interceptor_weapon -> after_world (Light tick) | 3,319 | 5,319 | +2,000 |
| after_capsule -> after_frame_visuals | 374 | 844 | +470 |
| pre-fence total (`profile_clock19`) | 21,081 | 25,034 | +3,953 |

On the base, the same admission frame fits: wall 29,241. On the integration
it crosses the line-238 fence and waits a whole frame. The base L8 natural
route (VS65-32) peaked at 31,477 with no frame over 31,500. Its first 4,000
frames, re-run here, peak at 31,477 too.

## Recovery (owner decision)

The GO rule asks for a fence margin of 500 or more. By the arithmetic model,
that needs at least 143 cycles less pre-fence work on this frame. The
measured overrun shows the real deadline is tighter. ESTIMATE: take about
1,000 cycles off this composition to leave margin.

1. **Content (L8 elite).** Move the escort Light's admission off the Heavy
   admission frame, for example by changing its row or spacing. It is a data
   change only, but it fixes only this instance.
2. **Admission policy (C).** Never admit a Light on the frame a Heavy
   formation is admitted; defer it one frame. This is general and stays a
   C/Director decision. It shifts admission frames, so expect schedule pins
   to move (capsule cadence and Light fire share the token).
3. **R1 Light-tick cost (ASM, hardware-critical).** Trim the +2,000 in the
   world segment on admission frames: skip `light_columns` on a slot's
   admission frame, or apply VS65-33's resolver-filter reorder. This needs
   proof and measurement.
4. **Hold R1 out of M7.** The region line without R1 measured clean on L8.

## Evidence

The evidence is in `~/Projects/cache/vs65/m7-integration/logs/`:
- `pal-win-8.log` and `pal-win-8-audit.json`;
- `campaign-win-8.csv.gz`, the full trace;
- `win8-head.csv` (integration) and `base-pal-win8-head.log` (base), the
  4,000/7,000-frame heads used for the comparison.

The head method (an observer session with the `campaign-win` policy) matches
`campaign-win-5` row for row over 2,500 frames.

## Resolution (VS65-38): options (b) and (c)

Owner decision 2026-11-21: options (b) and (c) together. Branch
`fix/m7-r1-budget` on `integration/m7` `8b86334`.

### What the frame really carried

The same route re-run with the profile clocks, frame for frame against
`8b86334`, attributes the miss differently from the cross-route comparison
above:
- The escort's own admission runs inside `enemy_c_spawn_raiders`, in the
  `after_player -> after_enemy` segment. Deferring it takes that segment from
  7,528 to 5,028 cycles on frame 3799: about 2,500 of the frame are the C
  admission (`light_admit`, the pair search, the M3 escort set-up).
- Its first tick and look install cost 1,257 more in the Light update
  (`after_hull_contact -> after_entity_update`, 2,702 -> 1,445).
- `after_interceptor_weapon -> after_world` is `update_starfield`; its 5,319
  on frame 3799 is a ring-rotate frame (3,321 on the frame before, 5,246 two
  frames before), not the Light tick.

### (b) admission policy

`enemy_c_spawn_raiders` latches the escort (offset + 1, bit 7 marks the
frame) in `light_escort_next` (`$9FDD`); `enemy_c_light_wave` clears the mark
on that frame without stepping and admits the escort on the next. A Light
wave armed after the Heavy admission on the same frame waits one frame too.

| L8 head (3,900 frames, `campaign-win` inputs) | `8b86334` | (b) |
|---|--:|--:|
| frame 3799 pre-fence | 25,066 | 20,620 |
| frame 3799 wall | 65,807 (miss) | 30,167 |
| frame 3800 pre-fence (the escort's frame now) | 16,600 | 17,668 |
| misses / fence margin | 1 / 357 | 0 / 3,855 |

### (c) R1's Light tick

- The resolver's code filter tests bit 5 after the below-range exit: every
  Light code has it, the capital hull and the hostile shots do not. Harness:
  38 -> 18 cycles per captured hull cell, +6 for other codes with bit 5 set.
  On Spread and capital-960 the capital frames' segments do not move (mean
  -1.8 cycles, inside the DMA jitter): those routes capture few hull cells
  through the Light resolver, so VS65-33's ~700-cycle estimate does not show.
- The quad shifter runs after the ticks and skips a frame whose tick installed
  a look: 308 cycles (harness) on such a frame when another quad is pending;
  Spread frame 175 measures 2,089 -> 1,789 in the Light update. It costs 8
  cycles a Light frame.

Natural NORMAL L1-L12 and the fixed routes: see `docs/STATUS.md` and the
VS65-38 report.
