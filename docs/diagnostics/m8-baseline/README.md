# M8 baseline: the campaign on the integrated tree (VS65-47)

M8 task T1 ([plan](../../plans/m8-balance.md) §6). Branch `chore/m8-baseline`
holds `integration/m7-final` (`b01e178`) with `test/split-citadel-lance`
(VS65-46) and `chore/m8-boss-curve` (VS65-42) merged in. Neither merge
touches `src/`, assets or level data, so the play ATR is the M7 one
(`97d006fe…`, byte-identical). All figures here are **M** (measured) unless
labelled. The machine-readable copy is [m8-baseline.json](../../m8-baseline.json).

## Method

- **Route.** `campaign-win-N`: the natural route from sector 0 of level N
  to its summary, on the `--campaign-start=N` build (`build/campaign-start-N-s0`).
  It runs in Atari800 7.1.2 PAL with DMA on and a 20,000-frame budget. The
  bot is held at 3 lives, so deaths never end a run. The boss policy is
  `boss-aim`, or `boss-aim-careful` on the Spine levels (L3, L7, L11).
- **Difficulty.** NORMAL is the session default. EASY and HARD fly the same
  session with `VS65_CAMPAIGN_WIN_DIFFICULTY=0|2`, an override added to
  `scripts/runtime-wall-trace.mjs` by this task. The id and every other
  setting are unchanged.
- **Measurement.** [`scripts/measure-campaign-balance.mjs`](../../../scripts/measure-campaign-balance.mjs)
  reads the CSV and the focused-run report. It uses the harness's own PAL
  audit (`auditSession` / `auditSamples`) and the boss transitions the
  harness checked (`bossDefeat`). The boss-entry row is a transition, which
  the harness sets aside, and the script sets it aside too. The test is
  `tests/measure-campaign-balance.test.mjs` on a saved L1 MEDIUM replay.
- **Command:**

  ```text
  node scripts/build.mjs --campaign-start=N
  VS65_CAMPAIGN_WIN_DIFFICULTY=D timeout 595 node scripts/runtime-wall-trace.mjs \
    --atari800-source=build/atari800-trace --artifacts=build/campaign-start-N-s0 \
    --only-session=campaign-win-N
  node scripts/measure-campaign-balance.mjs --write=docs/m8-baseline.json <36 route dirs>
  ```

- **Columns.**
  - *Route s*: rows to the summary / 50.
  - *To boss s*: the boss-entry row / 50.
  - *Fight*: from the engaged row (`boss_state` 1) to the checked defeat.
    Raw s = rows / 50. §AH s = raw × `PLAIN_MAIN` / `AIM_MAIN` (2.08 / 2.07 / 2.24).
  - *Deaths*: lives lost, with the boss fight's share in brackets.
  - *Score*: the summary's score, including the 2,000 boss bonus.
  - *Peak*, *> 31,500*, *fence margin*: the PAL audit.
- **Provenance.**
  - Each route records its ATR SHA-256.
  - L12 NORMAL is VS65-40's run, reused (`source` in the JSON). Its variant
    ATR `857bd7e1…` is identical to this branch's `campaign-start-12-s0`
    build.
  - The NORMAL reruns of L1–L11 match VS65-40 frame for frame: frames, peak,
    margin and boss load.
- **What a route is not.** It is one replay by a bot, not a player. A
  bot-route difference of under about 10 % between neighbouring cells is
  within replay spread. VS65-42's three-start curve has ranges up to ±20 %
  (Spine tier 3).

## Results: 36 routes, L1–L12 × EASY / MEDIUM / HARD

All 36 routes finish (the summary is reached, and the boss is defeated in
each). The PAL audit gives **0 misses and 0 frames over 32,568** on every
route. No route has a VBI, DLI or shifted-frame anomaly.

| Lv | Boss, tier | D | Route s | To boss s | Fight raw → §AH s | Deaths (boss) | Score | Peak | > 31,500 | Fence margin | Boss-phase peak |
| --: | --- | --- | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| 1 | Breaker 1 | E | 85.6 | 67.8 | 17.8 → 37.0 | 3 (0) | 2,655 | 31,790 | 11 | 4,093 | 29,616 |
|  |  | M | 77.3 | 59.1 | 18.2 → 37.7 | 2 (0) | 2,700 | 31,361 | 0 | 3,247 | 30,011 |
|  |  | H | 83.2 | 57.7 | 25.5 → 57.1 | 3 (1) | 2,675 | 31,645 | 1 | 4,223 | 29,805 |
| 2 | Citadel 1 | E | 121.2 | 94.8 | 26.4 → 54.8 | 5 (0) | 3,293 | 31,633 | 7 | 2,967 | 29,723 |
|  |  | M | 124.0 | 97.0 | 27.0 → 55.7 | 3 (1) | 3,148 | 32,120 | 39 | 3,186 | 30,068 |
|  |  | H | 128.5 | 94.9 | 33.6 → 75.2 | 6 (1) | 3,108 | 31,882 | 43 | 3,858 | 30,189 |
| 3 | Spine 1 | E | 147.0 | 125.1 | 21.9 → 45.4 | 6 (1) | 3,040 | 31,656 | 9 | 3,441 | 29,658 |
|  |  | M | 139.3 | 117.5 | 21.8 → 45.0 | 6 (0) | 3,095 | 31,852 | 42 | 2,065 | 30,122 |
|  |  | H | 139.5 | 110.9 | 28.6 → 64.0 | 7 (1) | 3,050 | 32,184 | 53 | 3,511 | 29,804 |
| 4 | Bastion 1 | E | 158.6 | 131.6 | 27.0 → 56.0 | 5 (1) | 3,199 | 31,941 | 18 | 4,887 | 29,659 |
|  |  | M | 151.2 | 124.6 | 26.6 → 55.0 | 4 (1) | 3,104 | 32,054 | 30 | 3,974 | 29,761 |
|  |  | H | 149.8 | 110.8 | 38.9 → 87.2 | 4 (2) | 3,019 | 32,054 | 48 | 3,285 | 29,689 |
| 5 | Breaker 2 | E | 185.8 | 148.9 | 36.9 → 76.7 | 4 (0) | 3,490 | 31,879 | 22 | 4,114 | 29,760 |
|  |  | M | 192.7 | 143.1 | 49.6 → 102.5 | 8 (1) | 3,335 | 31,731 | 12 | 4,114 | 30,065 |
|  |  | H | 186.3 | 132.0 | 54.3 → 121.6 | 6 (1) | 3,390 | 32,101 | 42 | 3,639 | 30,380 |
| 6 | Citadel 2 | E | 204.7 | 157.9 | 46.8 → 97.1 | 6 (1) | 3,628 | 31,884 | 18 | 4,432 | 29,686 |
|  |  | M | 212.4 | 154.8 | 57.6 → 119.0 | 8 (3) | 3,538 | 31,976 | 21 | 4,209 | 30,265 |
|  |  | H | 216.0 | 144.8 | 71.2 → 159.5 | 10 (3) | 3,568 | 31,956 | 18 | 4,277 | 30,664 |
| 7 | Spine 2 | E | 202.3 | 163.5 | 38.8 → 80.5 | 8 (1) | 3,480 | 31,942 | 12 | 2,861 | 30,819 |
|  |  | M | 214.4 | 155.3 | 59.1 → 122.2 | 5 (0) | 3,400 | 32,171 | 59 | 3,119 | 31,003 |
|  |  | H | 220.8 | 147.7 | 73.1 → 163.8 | 7 (2) | 3,180 | 32,207 | 87 | 2,828 | 30,729 |
| 8 | Bastion 2 | E | 232.8 | 187.0 | 45.8 → 95.2 | 8 (1) | 3,854 | 32,106 | 43 | 4,538 | 29,299 |
|  |  | M | 221.9 | 161.7 | 60.2 → 124.5 | 9 (3) | 3,919 | 32,400 | 50 | 3,860 | 29,533 |
|  |  | H | 225.0 | 152.8 | 72.3 → 161.8 | 13 (4) | 3,514 | 31,963 | 40 | 2,599 | 29,870 |
| 9 | Breaker 3 | E | 236.3 | 189.2 | 47.1 → 97.7 | 8 (1) | 3,700 | 31,760 | 14 | 4,763 | 29,812 |
|  |  | M | 235.5 | 178.0 | 57.5 → 118.9 | 9 (1) | 3,765 | 32,389 | 54 | 4,115 | 29,922 |
|  |  | H | 231.0 | 166.0 | 64.9 → 145.4 | 12 (2) | 3,450 | 31,883 | 43 | 3,127 | 30,636 |
| 10 | Citadel 3 | E | 225.4 | 158.5 | 66.9 → 139.0 | 8 (2) | 3,818 | 31,675 | 2 | 1,643 | 30,342 |
|  |  | M | 234.4 | 157.2 | 77.2 → 159.7 | 11 (4) | 3,813 | 31,657 | 6 | 3,457 | 30,617 |
|  |  | H | 247.2 | 150.4 | 96.8 → 216.9 | 15 (6) | 3,668 | 31,607 | 5 | 3,980 | 30,283 |
| 11 | Spine 3 | E | 250.7 | 192.3 | 58.5 → 121.4 | 7 (1) | 3,650 | 31,898 | 13 | 4,045 | 30,873 |
|  |  | M | 235.3 | 177.2 | 58.1 → 120.1 | 13 (3) | 3,600 | 31,607 | 7 | 4,403 | 30,224 |
|  |  | H | 267.5 | 164.2 | 103.4 → 231.5 | 14 (6) | 3,525 | 31,614 | 5 | 4,261 | 30,791 |
| 12 | Bastion 3 | E | 279.2 | 222.9 | 56.3 → 116.9 | 7 (1) | 4,209 | 31,637 | 4 | 4,469 | 29,618 |
|  |  | M | 260.4 | 189.0 | 71.3 → 147.4 | 11 (3) | 4,204 | 31,584 | 4 | 3,982 | 29,880 |
|  |  | H | 261.6 | 178.3 | 83.2 → 186.4 | 16 (4) | 3,714 | 32,155 | 14 | 2,991 | 30,204 |

## Campaign sums (12 routes per difficulty)

| | EASY | MEDIUM (PILOT) | HARD |
| --- | --: | --: | --: |
| Routes, s (min) | 2,329.6 (38.8) | 2,298.8 (38.3) | 2,356.4 (39.3) |
| Boss fights, raw s | 490.2 | 584.2 | 745.8 |
| Deaths | 75 | 89 | 113 |
| Peak frame | 32,106 (L8) | 32,400 (L8) | 32,207 (L7) |
| Worst fence margin | 1,643 (L10) | 2,065 (L3) | 2,599 (L8) |
| Score, sum of levels | 42,016 | **41,621** | 39,861 |
| Shown on the 4-digit score | 2,016 | 1,621 | 9,861 |
| Passes 9,999 at | L4 | L4 | L4 |

**Score wrap (plan §4.4, Q7).** The full PILOT campaign scores **41,621**.
The four BCD digits wrap four times, and the total passes 9,999 during L4
(cumulative 12,047). The boss bonuses make up 24,000 of it, 2,000 × 12. With
**no** boss bonus at all the campaign still scores 17,621 and still wraps.
§4.4's tier bonus (1,000 / 2,000 / 3,000) also sums to 24,000. Scaling the
bonuses therefore cannot keep the score under 10,000. The other options
both need an owner decision for T7:
- a fifth score digit, which is code (HUD, summary, high-score table);
- lower enemy values, which are in the player docs, EN and PL.

The sum is EST for one continuous campaign. Each campaign-start route starts
from score 0 and holds lives. A real run carries its score over, and a player
who loses all lives ends sooner.

**Summary time is the boss fight.** The summary's "time" is the fight clock
(`active_frames` = the fight's frames, e.g. L1 MEDIUM 0:18 = 913 frames),
not the route. The time grade's 90 / 60-s thresholds are therefore compared
with 18–100-s boss fights, not 77–262-s levels. §4.4 and T7 key the
per-level thresholds to the route; they need to key them to the fight.

## Per sector (MEDIUM)

Each entry is *sector kind, entry s → length s, deaths*. Swarm sectors that
the bot clears early end before their rows run out. Capitals last 24 s on
L1–L6 (480 rows) and 34–46 s on L7–L12 (704–960 rows).

| Lv | Sectors |
| --: | --- |
| 1 | E 0 → 12, 0 · E 12 → 5, 0 · C 17 → 24, 2 · S 42 → 17, 0 · B 59 → 18, 0 |
| 2 | A 0 → 9, 0 · S 9 → 16, 0 · E 25 → 25, 0 · C 50 → 24, 2 · S 74 → 23, 0 · B 97 → 27, 1 |
| 3 | S 0 → 27, 2 · E 27 → 29, 1 · C 56 → 24, 1 · S 81 → 37, 2 · B 118 → 22, 0 |
| 4 | S 0 → 17, 0 · S 17 → 22, 0 · E 39 → 27, 1 · C 66 → 24, 1 · S 90 → 26, 1 · A 116 → 9, 0 · B 125 → 27, 1 |
| 5 | S 0 → 25, 2 · S 25 → 25, 2 · E 50 → 34, 1 · C 85 → 24, 1 · S 109 → 25, 1 · A 134 → 9, 0 · B 143 → 50, 1 |
| 6 | S 0 → 26, 1 · S 26 → 30, 0 · E 56 → 34, 1 · C 90 → 24, 1 · S 114 → 32, 2 · A 146 → 9, 0 · B 155 → 58, 3 |
| 7 | S 0 → 29, 1 · S 29 → 27, 0 · E 56 → 32, 0 · C 88 → 34, 2 · S 122 → 24, 2 · A 146 → 9, 0 · B 155 → 59, 0 |
| 8 | S 0 → 28, 2 · S 28 → 27, 0 · E 54 → 28, 1 · C 82 → 38, 2 · E 120 → 33, 1 · A 153 → 9, 0 · B 162 → 60, 3 |
| 9 | S 0 → 40, 2 · E 40 → 33, 1 · E 72 → 32, 0 · C 104 → 40, 3 · S 144 → 25, 2 · A 169 → 9, 0 · B 178 → 58, 1 |
| 10 | S 0 → 25, 1 · S 25 → 30, 3 · E 55 → 33, 1 · C 88 → 41, 2 · S 129 → 19, 0 · A 148 → 9, 0 · B 157 → 77, 4 |
| 11 | S 0 → 38, 1 · E 37 → 33, 1 · E 70 → 33, 2 · C 103 → 43, 3 · S 146 → 22, 3 · A 168 → 9, 0 · B 177 → 58, 3 |
| 12 | S 0 → 40, 3 · E 40 → 29, 1 · E 69 → 32, 0 · C 101 → 46, 3 · E 146 → 34, 1 · A 180 → 9, 0 · B 189 → 71, 3 |

**Where the frames are hot.** On MEDIUM the route peak lies in a swarm on
7 levels and in an elite on 5 (L2, L8, L9, L11, L12). No capital, asteroid or boss sector holds a route peak. Boss-phase
peaks stay at 29,299–31,003: the highest is Spine tier 2 (L7 MEDIUM 31,003),
and the fight never sets a route peak. The lowest fence margin is EASY L10,
1,643 at frame 4,102. It sits in the capital sector, 55 frames after entry,
where the peak is 28,957. Only the margin is low; the frame is not hot.
That figure is above the owner's capital floor of 1,350 and is report-only.
L8's M-R1 miss (65,807 cycles, margin 357, VS65-37) is gone since VS65-38.
L8 MEDIUM now peaks at 32,400 with margin 3,860.

**Deaths by sector kind** (all 36 routes, 277 in total): swarms 100,
capitals 71, boss sectors 63, elites 43, asteroid fields 0. These are the bot's deaths at 3 held lives.
They show where the routes hit, not where a player would.

## Gaps against the plan's targets

### Boss fight length (§4.1, MEDIUM §AH s)

"Route" is this task's natural route (one replay). "Curve" is VS65-42's
`docs/boss-curve.json`: three starts per cell, the `boss-aim` bot on every
boss. The gap is the route's.

| Lv | Boss, tier | Target | Route | Curve | Gap (route / curve) |
| --: | --- | --: | --: | --: | --- |
| 1 | Breaker 1 | 60 | 37.7 | 41.1 | −37 % / −31 % |
| 2 | Citadel 1 | 66 | 55.7 | 54.1 | −16 % / −18 % |
| 3 | Spine 1 | 73 | 45.0 | 49.6 | −38 % / −32 % |
| 4 | Bastion 1 | 79 | 55.0 | 56.7 | −30 % / −28 % |
| 5 | Breaker 2 | 92 | 102.5 | 92.3 | +11 % / 0 % |
| 6 | Citadel 2 | 102 | 119.0 | 119.4 | +17 % / +17 % |
| 7 | Spine 2 | 112 | 122.2 | 118.4 | +9 % / +6 % |
| 8 | Bastion 2 | 122 | 124.5 | 123.7 | +2 % / +1 % |
| 9 | Breaker 3 | 106 | 118.9 | 108.1 | +12 % / +2 % |
| 10 | Citadel 3 | 117 | 159.7 | 161.8 | **+36 % / +38 %** |
| 11 | Spine 3 | 129 | 120.1 | 155.2 | −7 % / +20 % |
| 12 | Bastion 3 | 140 | 147.4 | 148.1 | +5 % / +6 % |

- **Tier 1 is short.** Every tier 1 boss is 16–38 % under its target. Spine
  tier 1 (45–50 s) is shorter than Citadel tier 1 (54–56 s), which breaks the
  in-tier boss order. This is the case §4.2's `hpPercent` 60 → 80 is meant
  for.
- **Tier 2 is near the anchor.** Breaker, Spine and Bastion are within
  ±11 %. Citadel tier 2 is +17 %.
- **Tier 3:** Citadel L10 is the outlier at +36–38 %, as §4.2 expected. On
  the curve, Spine tier 3 (155) is longer than Bastion (148), another break
  in boss order. On the route the careful bot takes Spine in 120 s, and the
  curve's own range is 130–184 s.
- **EASY and HARD.** The target is 0.8 × MEDIUM on EASY and 1.25 × on HARD.
  - Tiers 2–3: E/M is 0.75–0.86 and H/M is 1.13–1.33 on the curve. The
    natural routes spread wider.
  - Tier 1: E/M is 0.90–1.00, because EASY and MEDIUM share `hpScale` 0.5.
    H/M is 1.26–1.65, because HARD is 0.75, or 1.5 × MEDIUM.
  - HARD L10 and L11 fights take 217 and 232 §AH s on the route, and the
    bot dies 6 times in each.
- **Spine routes use the careful bot.** The natural route flies
  `boss-aim-careful` on Spine (L3, L7, L11). The §AH ratio is the plain
  `boss-aim` one, so those route cells are approximate. The curve uses
  `boss-aim` on every boss.

### Level length (§4.3)

§4.3's targets are the **no-kill probe**'s time before the boss, not the
bot's. The bot's time to the boss is shown for comparison (MEDIUM):

| Lv | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| §4.3 target (no-kill, s) | 75 | 90 | 105 | 120 | 130 | 140 | 150 | 160 | 170 | 180 | 190 | 200 |
| Bot to boss (s) | 59 | 97 | 118 | 125 | 143 | 155 | 155 | 162 | 178 | 157 | 177 | 189 |
| Bot route (s) | 77 | 124 | 139 | 151 | 193 | 212 | 214 | 222 | 236 | 234 | 235 | 260 |
| Route step | — | +60 % | +12 % | +9 % | +27 % | +10 % | +1 % | +3 % | +6 % | 0 % | 0 % | +11 % |

- **L10 still arrives earlier than L9.** The bot reaches L10's boss 21 s
  sooner than L9's (157 s against 178 s). The longer Citadel fight makes up
  the difference, so L9, L10 and L11 routes are all about 235 s.
- **The steps are uneven.** L1 → L2 (+60 %) and L4 → L5 (+27 %) are the big
  steps. L6 → L11 adds only 23 s.
- **The bot is faster than the probe** on 10 of 12 levels. Its time to the
  boss is 7–20 % under the no-kill probe (§4.3 "Now"), because killed
  formations end swarms early. It is slower only on L2 (+3 %) and L3 (+6 %).
  Against §4.3's *targets* the bot's arrival is already within +12 % on
  L2–L9 and 6–21 % under on L1 and L10–L12. T5 still measures the probe.

### Quick-check routes

Not rerun: this task changes no rendering, shots, scrolling, capital or
scheduler path, and the play ATR is byte-identical. The current figures are
VS65-40's on that same ATR (M): Spread NORMAL **31,551** and capital-960
brake **31,860**.

## Files

- `docs/m8-baseline.json`: all 36 routes with their sectors, plus the
  campaign sums (`campaign[]`, with the cumulative score).
- `scripts/measure-campaign-balance.mjs`: the measurement script, with the
  test `tests/measure-campaign-balance.test.mjs` and the fixture
  `tests/fixtures/campaign-balance/`.
- The raw replays are not committed (CSV.gz, summary JSONL, focused reports
  and PAL logs). They are kept with the VS65-47 task report.
