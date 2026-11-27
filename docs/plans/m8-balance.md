# M8 — Balance on hardware

OWNER REVIEW CANDIDATE. Docs only: no `src/`, level, asset or test change.
The owner approves this plan before any M8 implementation. Planning base:
`docs/plan-m8` at `b75022e` (VS65-39 on `integration/m7` `8b86334`).

Labels: **M** measured, with its report named; **M-R1** measured on the R1
integration (`integration/m7`, VS65-37), which VS65-38 will change;
**EST** estimate, with its basis; **§AH** fight seconds by the owner's rule
(the aiming bot's frames × main's plain sweep / main's aiming bot, per
difficulty, / 50; `scripts/measure-boss-danger.mjs` `PLAIN_MAIN` /
`AIM_MAIN` = 2.08 / 2.07 / 2.24 on EASY / MEDIUM / HARD). Raw seconds are the
bot's own fight frames / 50.

**Re-measured (VS65-47, T1).** §3 now holds the integrated tree
(`integration/m7-final` `b01e178`, VS65-38 in). Its source is
[docs/m8-baseline.json](../m8-baseline.json) and the
[baseline report](../diagnostics/m8-baseline/README.md): 36 natural routes,
L1–L12 on E/M/H, 0 misses, nothing over 32,568. No **M-R1** figure remains in
§3.

## 1. Goals

1. **Boss fights per (boss, tier).** Since the 2026-11-19 rotation, every boss
   appears at every tier (plan [m7-content §8](m7-content.md#8-2026-11-19-owner-changes)).
   Set an owner-approved fight-length target for each of the 12 (boss, tier)
   cells on E/M/H. Then re-measure `docs/boss-curve.json` on the real campaign
   levels, re-point `tests/boss-order-scale.test.mjs` to those cells, and tune
   the HP tier numbers and per-level boss scalars until the test passes.
2. **Level pacing.** Give the campaign a smooth length ramp from level 1 to
   level 12. Today it jumps +32 % from L3 to L4, then flattens and dips at
   L10. Tune with data only: rows, wave counts and cadence in
   `assets/levels/campaign-NN.json`.
3. **Pay the two recorded M8 debts** (§5) so that the A-list on `main` is
   empty.
4. **Difficulty separation and feel on hardware.** Run owner smoke rounds on
   SIO2SD, then make data changes from the owner's notes: Light HP per look,
   tempo, pickup durations and allied steel.
5. **Scoring that matches the new lengths.** Set per-level summary time
   thresholds (today every level has `timeSeconds: [90, 60]`), a boss bonus
   per tier (today 2,000 everywhere, marked "Placeholder; M8 tunes it"), and
   check the four-digit wrap.
6. **No new code by default.** Budget-1.0 §2 M8 is "data only: 0 bytes, 0
   sectors". The three code levers parked for M8 (§7 Q5) need an explicit
   owner yes.

Every content change still moves CPU coincidences: "content is not free in
cycles" (budget-1.0 §2 M7). Each task that changes a level re-measures that
level's natural NORMAL route.

## 2. Precondition: M7 closed

M8 tasks branch from `main` after the owner integrates the M7 line:
`integration/m7` + `fix/harness-finale` (VS65-39, `b75022e`) + the
VS65-38 result, and smokes it. Until then `integration/m7` is
`BLOCKED_PAL_FENCE_L8` (L8 misses one frame, 65,807 cycles at frame 3799).
VS65-39 and VS65-38 share no file (VS65-39 trial merge). The stale
STATUS sentence on `campaign-win-12` is refreshed at that integration, not
in M8.

## 3. Measured baseline

### 3.1 Sectors and lengths, L1–L12

Sector letters: S swarm, E elite, C capital, A asteroid (200 rows), B boss.
Rows come from `assets/levels/campaign-NN.json` (M, at `b75022e`). L2 also
has the M6 opening asteroid tutorial in front. **No-kill** is the
level-timeline probe's time before the boss: Lights fly their own paths and
Heavies are killed on entry (M, VS65-28/30/32/35, pre-R1). **Bot route** is
`campaign-win-N` from sector 0, rows to the summary / 50, on EASY / MEDIUM /
HARD (M, VS65-47). **Bot at boss** is the same route's boss-entry row / 50
(M, VS65-47). Each is one replay of the bot, held at 3 lives.

| Lv | Boss, tier | Sectors (rows) | SPACE rows | Capital | Waves | No-kill to boss (s) | Bot at boss E / M / H (s) | Bot route E / M / H (s) |
| --: | --- | --- | --: | --: | --: | --: | --: | --: |
| 1 | Breaker 1 | E272 E120 C S896 B | 1,288 | 480 | 8 | 74 | 68 / 59 / 58 | 86 / 77 / 83 |
| 2 | Citadel 1 | (A) S704 E560 C S928 B | 2,192 | 480 | 12 | 94 | 95 / 97 / 95 | 121 / 124 / 128 |
| 3 | Spine 1 | S1096 E640 C S1448 B | 3,184 | 480 | 15 | 111 | 125 / 118 / 111 | 147 / 139 / 140 |
| 4 | Bastion 1 | S800 S1040 E600 C S1000 A B | 3,440 | 480 | 16 | 146 | 132 / 125 / 111 | 159 / 151 / 150 |
| 5 | Breaker 2 | S1056 S1072 E760 C S1056 A B | 3,944 | 480 | 18 | 165 | 149 / 143 / 132 | 186 / 193 / 186 |
| 6 | Citadel 2 | S1016 S1056 E760 C S1240 A B | 4,072 | 480 | 19 | 168 | 158 / 155 / 145 | 205 / 212 / 216 |
| 7 | Spine 2 | S1064 S1080 E720 C S728 A B | 3,592 | 704 | 19 | 185 | 164 / 155 / 148 | 202 / 214 / 221 |
| 8 | Bastion 2 | S1088 S864 E720 C E720 A B | 3,392 | 768 | 20 | 197 | 187 / 162 / 153 | 233 / 222 / 225 |
| 9 | Breaker 3 | S1272 E720 E720 C S840 A B | 3,552 | 832 | 20 | 199 | 189 / 178 / 166 | 236 / 236 / 231 |
| 10 | Citadel 3 | S832 S960 E720 C S720 A B | 3,232 | 864 | 19 | 179 | 158 / 157 / 150 | 225 / 234 / 247 |
| 11 | Spine 3 | S1096 E720 E720 C S688 A B | 3,224 | 912 | 19 | 191 | 192 / 177 / 164 | 251 / 235 / 268 |
| 12 | Bastion 3 | S1288 E720 E720 C E720 A B | 3,448 | 960 | 20 | 212 | 223 / 189 / 178 | 279 / 260 / 262 |

Swarms drain with about 30 % of their rows left when nothing is killed, on
E/N/H (M, region reports). Row clocks are 2.5 / 2.22 / 2.0 frames a row on
E/M/H (M, `level-N-timeline.json`). The bot's whole campaign is 38.8 /
38.3 / 39.3 min on E/M/H (sum of the bot routes, M, VS65-47). Its levels are
uneven: +32 % no-kill from L3 to L4, +13 % from L4 to L5, then 165–212 s for
L5–L12, with L10 shorter than L9. The bot route steps +60 % from L1 to L2 and
+27 % from L4 to L5, while L9, L10 and L11 are all about 235 s. The bot
reaches L10's boss 21 s before L9's, and the longer Citadel fight makes up
the difference.

### 3.2 Boss fight lengths per (boss, tier)

MEDIUM (PILOT). Raw seconds, then §AH seconds (raw × 2.07). The curve rows
are VS65-42's `docs/boss-curve.json` (now on this branch): the `boss-aim` bot,
the mean of three starts before the boss sector. The natural-route rows are
T1's single `campaign-win-N` replay. Its Spine cells (\*) fly
`boss-aim-careful`, so their §AH is approximate.

| Tier (levels) | HP E/M/H × module HP | Breaker | Citadel | Spine | Bastion | Source |
| --- | --- | --: | --: | --: | --: | --- |
| 1 (L1–4) | 0.5 / 0.5 / 0.75, outer gun pair off | 19.9 → **41.1** | 26.2 → **54.1** | 24 → **49.6** | 27.4 → **56.7** | M, VS65-42 curve (3 starts) |
| 1, natural route | as above | 18.2 → 37.7 | 27 → 55.7 | 21.8 → 45\* | 26.6 → 55 | M, VS65-47 (one replay) |
| 2 (L5–8) | 0.75 / 1 / 1.25 | 44.7 → **92.3** | 57.8 → **119.4** | 57.3 → **118.4** | 59.8 → **123.7** | M, VS65-42 curve (3 starts) |
| 2, natural route | as above | 49.6 → 102.5 | 57.6 → 119 | 59.1 → 122.2\* | 60.2 → 124.5 | M, VS65-47 (one replay) |
| 3 (L9–12) | 1 / 1.25 / 1.5 | 52.3 → **108.1** | 78.3 → **161.8** | 75.1 → **155.2** | 71.6 → **148.1** | M, VS65-42 curve (3 starts) |
| 3, natural route | as above | 57.5 → 118.9 | 77.2 → 159.7 | 58.1 → 120.1\* | 71.3 → 147.4 | M, VS65-47 (one replay) |

EASY and HARD, §AH seconds, curve (3 starts) / natural route (one replay):

| Tier | EASY Breaker | Citadel | Spine | Bastion | HARD Breaker | Citadel | Spine | Bastion |
| --- | --: | --: | --: | --: | --: | --: | --: | --: |
| 1 | 38.7 / 37 | 54.3 / 54.8 | 44.7 / 45.4 | 56.4 / 56 | 51.7 / 57.1 | 79.1 / 75.2 | 81.7 / 64 | 86.9 / 87.2 |
| 2 | 75.1 / 76.7 | 93.1 / 97.1 | 101.9 / 80.5 | 97 / 95.2 | 121.2 / 121.6 | 154.4 / 159.5 | 146.6 / 163.8 | 164.1 / 161.8 |
| 3 | 85.8 / 97.7 | 133.2 / 139 | 116.2 / 121.4 | 118.2 / 116.9 | 134.3 / 145.4 | 212.3 / 216.9 | 175.7 / 231.5 | 193.2 / 186.4 |

On the curve, H/M is 1.24–1.33 on tiers 2–3 except Spine tier 3 (1.13).
On tier 1 it is 1.26–1.65, because HARD's tier 1 HP is 0.75, which is
1.5 × MEDIUM's 0.5. E/M is 0.75–0.86 on tiers 2–3, and 0.90–1.00 on tier 1,
where EASY and MEDIUM share HP 0.5. In-tier boss order breaks twice on
MEDIUM: Spine tier 1 is shorter than Citadel tier 1, and Spine tier 3 is
longer than Bastion tier 3 (curve). STATUS's "HARD is far longer than
MEDIUM" holds most on tier 1, and on the natural route at L10 and L11
(217 and 232 §AH s).

Each boss gets the same bossDef on all 12 levels (bonus 2,000; `hpScale`
0.75 / 1 / 1.25; laser damage 5 / 10 / 10, warning 40 / 32 / 25 frames,
reload 300 / 225 / 150 frames). The tiers come only from
`campaign.json` `bossTiers` (`hpPercent` 60 / 100 / 130, `disabledGuns` on
tier 1), and the laser tier comes from the level number. Boss loads are
Breaker 325, Citadel 340, Spine 344 and Bastion 344 host frames, against a
bound of 350 (M).

### 3.3 Peak frames per level (DMA-on PAL, natural routes)

Natural routes from sector 0, M, VS65-47 (MEDIUM = VS65-40's figures, frame
for frame). The pre-R1 column is from the region branches (M,
VS65-28/30/32/35). E and H give peak / fence margin. All 36 routes have
0 misses and nothing over 32,568.

| Lv | Frames | Peak | > 31,500 | Fence margin | Boss-phase peak | Pre-R1 peak | E peak / margin | H peak / margin |
| --: | --: | --: | --: | --: | --: | --: | --: | --: |
| 1 | 3,866 | 31,361 | 0 | 3,247 | 30,011 | 30,681 | 31,790 / 4,093 | 31,645 / 4,223 |
| 2 | 6,200 | 32,120 | 39 | 3,186 | 30,068 | 31,629 | 31,633 / 2,967 | 31,882 / 3,858 |
| 3 | 6,965 | 31,852 | 42 | 2,065 | 30,122 | 31,641 | 31,656 / 3,441 | 32,184 / 3,511 |
| 4 | 7,560 | 32,054 | 30 | 3,974 | 29,761 | 31,796 | 31,941 / 4,887 | 32,054 / 3,285 |
| 5 | 9,636 | 31,731 | 12 | 4,114 | 30,065 | 31,734 | 31,879 / 4,114 | 32,101 / 3,639 |
| 6 | 10,618 | 31,976 | 21 | 4,209 | 30,265 | 31,627 | 31,884 / 4,432 | 31,956 / 4,277 |
| 7 | 10,719 | 32,171 | 59 | 3,119 | 31,003 | 31,746 | 31,942 / 2,861 | 32,207 / 2,828 |
| 8 | 11,096 | 32,400 | 50 | 3,860 | 29,533 | 31,477 | 32,106 / 4,538 | 31,963 / 2,599 |
| 9 | 11,775 | 32,389 | 54 | 4,115 | 29,922 | 31,639 | 31,760 / 4,763 | 31,883 / 3,127 |
| 10 | 11,722 | 31,657 | 6 | 3,457 | 30,617 | 31,172 | 31,675 / 1,643 | 31,607 / 3,980 |
| 11 | 11,764 | 31,607 | 7 | 4,403 | 30,224 | 31,307 | 31,898 / 4,045 | 31,614 / 4,261 |
| 12 | 13,018 | 31,584 | 4 | 3,982 | 29,880 | 31,058 | 31,637 / 4,469 | 32,155 / 2,991 |

L8's M-R1 miss (65,807, margin 357, VS65-37) is gone: VS65-38's (b) fixed it.
The lowest margins now are EASY L10 1,643 (capital entry, peak 28,957 there)
and MEDIUM L3 2,065. Route peaks sit in swarms or elites. The boss phase
tops out at 31,003 (L7 Spine tier 2). Quick-check routes (M, VS65-40, on
the same byte-identical play ATR): Spread NORMAL 31,551 and capital-960
brake 31,860.

**R1's cost** is +100 to +1,100 cycles on the natural peaks, and about +4,000
pre-fence cycles on L8's Heavy-plus-new-Light admission frame (VS65-37). Every
hot frame outside L8 is three Lights with the full shot load. M8 tuning must
not add a co-occurrence of that kind. A change to rows or cadence can create
one (VS65-30/32/35 each fixed one in data).

## 4. Proposed targets

### 4.1 Boss fight length per (boss, tier)

The unit stays §AH seconds on the `boss-aim` bot, the owner's rule. AX 2's
MEDIUM targets (92 / 102 / 112 / 122 s) were set on the full-HP boss, which
is now tier 2, so they stay the **tier 2 anchor**. Tier 1 is 0.65 × that
anchor: a first meeting, shorter but no longer trivial. Tier 3 is 1.15 × it:
harder, without making the last level a wall. EASY stays 0.8 × and HARD
1.25 × (AX 2). The tolerance is ±10 % of the target per cell. The three
replays spread about ±10 % (old curve ranges), so the fixed ±7–10 s does not
fit 60-s cells.

| MEDIUM target (§AH s) | Breaker | Citadel | Spine | Bastion | Measured now → change needed |
| --- | --: | --: | --: | --: | --- |
| Tier 1 (L1–4) | 60 | 66 | 73 | 79 | 41 / 54 / 50 / 57 → +46 / +22 / +47 / +39 % (VS65-42 curve) |
| Tier 2 (L5–8) | 92 | 102 | 112 | 122 | 92 / 119 / 118 / 124 → 0 / −15 / −5 / −1 % (VS65-42 curve) |
| Tier 3 (L9–12) | 106 | 117 | 129 | 140 | 108 / 162 / 155 / 148 → −2 / −28 / −17 / −5 % (VS65-42 curve) |

Ordering rules: within a tier, each boss is longer than the one before it on
MEDIUM and HARD, and on EASY it may dip by up to 5 % (today's rule). Each
boss is longer at every tier step. E < M < H in every cell. Boss-attributed
damaging hits per minute rise in boss order on MEDIUM, with the tier-1
Citadel exception in §8. The Bastion's 17–21 hits a minute is re-anchored
to tier 2 and re-measured on tiers 1 and 3 for the report only.

Including the boss, L12 on PILOT then takes about 195 + 68 raw s, which is
about the same as today (EST). Tier 3 gets shorter, and the level ramp in
§4.2 pays for the longer tier 1.

### 4.2 HP tier numbers (proposal, EST until the tier 2 cells are measured)

The compiler multiplies each difficulty's `hpScale` by `hpPercent` and rounds
to the nearest quarter (0.5–1.5). Finer steps need slot C code, and slot C
has 3 B free. Fight length rises less than HP, because the escort, reach
windows and laser cadence are fixed overhead (EST from the old curve's
generator note).

| Tier | `hpPercent` now → proposed | E / M / H now → proposed | Guns |
| --- | --- | --- | --- |
| 1 | 60 → **80** | 0.5 / 0.5 / 0.75 → 0.5 / **0.75** / **1.0** | outer pair stays off |
| 2 | 100 | 0.75 / 1 / 1.25 | all |
| 3 | 130 | 1 / 1.25 / 1.5 | all |

Per-cell corrections use the level's own bossDef, because each (boss, tier)
is exactly one level. Use them in this order: `hpScale` (one quarter step),
then `laserReload` / `laserWarning`, then laser damage. First candidates
(EST): L10 Citadel tier 3 `hpScale.medium` 1 → 0.75 (encodes 1.0 instead of
1.25); L11 Spine tier 3 reload +15 %; L1 Breaker tier 1 may stay short if the
owner wants the first boss to teach (Q2).

**T3 result (VS65-52, 2026-11-22, MEASURED, `docs/boss-curve.json`).**
- Tier 1 `hpPercent` is 80, as proposed.
- Tier 3 `hpPercent` is **100, not 130**. Each level 9-12 carries its own
  HP in its bossDef `hpScale`. At 130 a 0.5 base rounds up to 0.75, so L10
  EASY stayed at +13…+45 % over 15 laser variants.
- The move itself keeps tier 3's effective HP (the bossDefs were rebased
  first); the per-level tuning then lowered L9 PILOT, L11 and L12 ACE.
- All 36 cells are within ±10 %. The danger rule holds per tier on MEDIUM,
  paid with data: the longest PILOT warning the runtime allows (85 frames,
  1.7 s - `laser_place` takes the frames left x 3 in one byte) on the
  Breaker L1 and L9, with L1's PILOT HP x 1.25 and L9's reload 6 s; short
  warnings on the Citadel L10 (0.4 s) and the Spine L11 (0.24 s).
- The per-level values are in [bosses.md](../bosses.md#every-levels-boss).

### 4.3 Level length ramp

The target is the no-kill time before the boss on the probe, rising evenly
by no more than about +15 % per level:

| Lv | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 |
| --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| Now (s) | 74 | 94 | 111 | 146 | 165 | 168 | 185 | 197 | 199 | 179 | 191 | 212 |
| Target (s) | 75 | 90 | 105 | 120 | 130 | 140 | 150 | 160 | 170 | 180 | 190 | 200 |
| Change | 0 | −4 % | −5 % | −18 % | −21 % | −17 % | −19 % | −19 % | −15 % | 0 | 0 | −6 % |

Trim swarm rows and the last wave of the longest swarms. Do not trim elites
(720 rows, Heavy admission windows) or capitals (the span envelope). Keep
the ~30 % no-kill row reserve, W2, the three-Light cap and every wave's
path. Level 1's opening, dock and attract replay stay byte for byte. Level
2's "waves still too fast" note (2026-11-02) is a tempo question, not a
length question. Tempo is tuned in the hardware task. Total bot campaign
(EST): about 38 → 33 min, before the tier changes.

### 4.4 Scoring and summary

- **Summary time thresholds:** per level, A ≤ 1.0 × and B ≤ 1.3 × the
  re-measured bot route (today 90 / 60 s on every level, so L2–L12 always
  grade lowest on time).
- **Boss bonus by tier:** 1,000 / 2,000 / 3,000 (today 2,000 everywhere).
- **Wrap:** T1 measures the full-campaign score on PILOT. If it passes
  9,999, scale the bonuses, not enemy values (enemy values are in the
  player docs, EN and PL).
  - **Measured (VS65-47).** The sum of the 12 PILOT routes is **41,621**.
    The score passes 9,999 during L4 and wraps four times (EASY 42,016,
    HARD 39,861).
  - **Bonus scaling cannot prevent it.** The 12 boss bonuses are 24,000 of
    the total, and without them the campaign still scores 17,621. The
    tiered bonus above also sums to 24,000.
  - **Owner decision for T7.** Either a fifth digit (code: HUD, summary,
    high-score table) or lower enemy values (player docs, EN and PL).
  - **The summary time is the boss fight's clock** (`active_frames`), not
    the route. On L1 MEDIUM it is 0:18, against a 77-s route. Per-level
    time thresholds must come from the fight lengths, not the bot route.
- **As built (VS65-133, owner approval 2026-11-27).** Boss bonus 1,000 /
  2,000 / 3,000 by tier. Time tiers per level at 1.15× and 0.85× the
  measured PILOT fight in `docs/boss-curve.json` (§AH seconds, the owner's
  model of a player's fight; the aiming bot's raw clock is about half of
  it, so the bot always takes both time points). Accuracy tiers 25 / 50 %
  (the bot's measured route accuracy is 17-38 %). `bonusPerTier` is one
  packed-BCD byte (0-99, `scripts/level-compiler.mjs`): 99, not the
  proposed 150, without a summary-module change (the module is 1,792 /
  1,792 B). The PILOT bot now grades B on all 12 levels (C on L7 and on
  every HARD level from L6 up before). The score has five digits since
  VS65-57; `scripts/measure-campaign-balance.mjs` wraps at 100,000.

## 5. Known debts to pay

Both are A-list on every M7 audit (VS65-30 … VS65-39, A2 / B0 / C0) and are
recorded in [recorded-test-failures.json](../recorded-test-failures.json),
group M8, class C.

| Test:line | Message | Cause | Cleared by |
| --- | --- | --- | --- |
| `tests/boss-order-scale.test.mjs:86` | `region 3 L7-8 E: 104.3 s, target 90 +- 8` | The curve still uses the old per-region cells, measured on `level-01.json`'s road with debug flags. Its input hash does not cover `campaign-NN.json` bossDefs, `campaign.json` `bossTiers` or the gun masks | T2 re-keys the test and curve. Then T3 tunes the cells, and the entry leaves the record in T3's change |
| `tests/level-one-waves.test.mjs:223` | `difficulty 0: (b)'s Raiders never arrived with no kills` | On the reference route (`build/level-1-reference.bin`, `level-01.json`'s E C S E E E B) with no kills, the Bomber pair carried from the previous elite holds both Heavy slots through elite (b)'s window on EASY. The native NORMAL no-fire route also omits it ([debt audit](../diagnostics/v040-milestone/debt-audit.md)) | T4. No retail level flies the fixture's post-capital E E E order. T4 first runs the same no-kill admission check on every retail elite that directly follows an elite with Bombers: L1 (E120 after E272), L9, L11 and L12. It fixes retail data where the check fails, and settles the fixture clause per Q4 |

T2 moves the first failing assertion of `boss-order-scale` deliberately, so
reconcile would report MOVED. T2 updates the record entry (line, message)
in the same commit, with a justification line. Only T3 clears it.

Not M8 debts, and left as they are: boot smoke `atr-a5-force-restore`
(recorded pre-existing, m7-content §8), and the unexercised unranked finale
branch (VS65-39).

## 6. Tasks

Each task is one agent session, branched from `main` after §2, and commits
with `[codex] `. Every task runs the per-task gate policy (AGENTS.md):
normal build with byte gates, focused tests, full `npm test` with A/B/C
against `main` (B empty), and the quick frame check (capital Spread NORMAL,
capital-960) whenever level data or tier data changes. A task that changes a
level also reruns that level's natural NORMAL route (`campaign-win-N` on
`--campaign-start=N`). It hard-stops above 32,568 cycles, and the 31,500
target is report-only. Play ATRs go under `build/play/<task>/`.

### T1 — Baseline on the integrated tree · `chore/m8-baseline`

- **Do:** Write `scripts/measure-campaign-balance.mjs`. It reads the
  focused-run reports and CSVs of `campaign-win-N` and records per sector the
  entry frame, time to boss, the boss fight (raw and §AH), deaths, score and
  the PAL audit (peak, frames over 31,500, fence margin). Run all 12 levels
  on NORMAL, plus EASY and HARD from the sector-0 starts (36 routes).
  Measure the full-campaign score on PILOT for §4.4. Write
  `docs/m8-baseline.json` and `docs/diagnostics/m8-baseline/README.md`.
  These replace every **M-R1** and "not measured" cell in §3.
- **Files:** `scripts/`, `docs/`. No `src/`, asset or level change; the ATR is
  byte-identical to `main`.
- **Gates:** focused test for the script on a saved CSV fixture; full
  `npm test` A/B/C.
- **Risks:** run time. VS65-37 needed 12 NORMAL routes in many 595-s
  batches; 36 routes means about 3× that (EST). Split by level, in the
  foreground. Load above about 40 cancelled batches in VS65-39.
- **Order:** first. It can run in parallel with T2 (disjoint files), but both
  load the emulator heavily.

### T2 — Boss curve per (boss, tier) · `chore/m8-boss-curve`

- **Do:** Re-key `scripts/measure-boss-curve.mjs` `CELLS` to the 12 campaign
  levels (each is one (boss, tier)) through `--campaign-start=N:sector=M`.
  The starts are three arrival states before the boss sector: the capital,
  the post-capital SPACE sector and the sector before the boss. The bot
  never finishes from the boss sector itself. Hash only the extracted
  `bossDef` and `bossTiers` objects plus `order.json` and the modules, so a
  pacing change in T5 does not stale the curve. Re-point
  `tests/boss-order-scale.test.mjs` to §4.1's approved targets and rules.
  Regenerate `docs/boss-curve.json` on the unchanged data, and update the
  recorded entry (§5).
- **Files:** `scripts/measure-boss-curve.mjs`, `scripts/measure-boss-danger.mjs`
  (if the cell key leaks into it), `tests/boss-order-scale.test.mjs`,
  `docs/boss-curve.json`, `docs/recorded-test-failures.json`,
  `docs/plans/boss-order-scale.md` (a dated note).
- **Gates:** the test's static parts pass, and the length assertion fails at
  its new first assertion (recorded); entry ≤ 350 host frames on all 36
  cells; full `npm test` A/B/C.
- **Risks:** 12 × 3 × 3 × 2 = **216 sessions**, against 108 for the old
  curve. Two starts would give 144, but lose some of the spread. Late-level
  starts at the capital are long (960 rows on L12). `--run` resumes, so the
  session can split it.
- **Order:** after Q1. Parallel with T1 and T4.

### T3 — Boss tuning · `feat/m8-boss-tiers`

- **Do:** Tune `campaign.json` `bossTiers.hpPercent` (and `disabledGuns`
  only if Q2 says so). Then make per-level bossDef corrections (§4.2) until
  every (boss, tier) cell meets §4.1. Iterate on one level at MEDIUM with
  `--only`, then run the whole curve once at the end. Update `bosses.md` and
  `bosses.pl.md` (hit numbers per tier), because they are player docs.
- **Files:** `assets/levels/campaign.json`, the `bossDef` blocks of
  `assets/levels/campaign-NN.json`, `docs/boss-curve.json`,
  `docs/recorded-test-failures.json` (entry removed), `docs/bosses*.md`,
  STATUS.
- **Gates:** `boss-order-scale` GREEN; defeatability on all 12 levels
  (existing boss tests); boss-phase peaks of the 12 natural routes (the
  curve's trace gives them); quick check; full `npm test` A/B/C with C ⊇
  `boss-order-scale:86`.
- **Risks:** quarter-step granularity can overshoot a ±10 % cell. If it
  does, use the reload lever before asking for slot C code. More HP keeps
  the boss phase longer, and the boss-phase peaks sit at 29.5–31.0k, so the
  frame risk is low.
- **Order:** after T2. In parallel with T5a/T5b, both edit
  `campaign-NN.json`, but different keys (`bossDef` against `sectors`), so
  the merges are textual only. The owner merges T3 first.

### T4 — Elite (b) no-kill admission · `fix/m8-elite-b-admission`

- **Do:** Generalise the `level-one-waves:223` no-kill check into a probe
  over every retail elite that directly follows an elite with Bombers (L1,
  L9, L11, L12), on E/M/H. Fix any failing retail level in data: elite rows,
  the Bomber wave's position or hold within its sector. Level 1's opening,
  elite (a), dock and attract stay byte for byte. If L1's E120 fails, the
  fix is the owner's choice (Q4). Settle the reference-fixture clause per
  Q4.
- **Files:** `tests/level-one-waves.test.mjs` (or a new
  `tests/elite-admission.test.mjs`), affected `campaign-NN.json`,
  `assets/levels/level-01.json` only if Q4 says so,
  `docs/recorded-test-failures.json`.
- **Gates:** RED-first only for the new probe, as the owner's rule allows a
  new rule. Natural NORMAL route of every changed level; the CPU gate replay
  (reference route) if `level-01.json` changes; full `npm test` A/B/C with
  C ⊇ `level-one-waves:223`.
- **Risks:** the reference route binds the computed CPU gate. A row change
  there moves its binding row (memory: content moved the margin 991 → 727
  once). Prefer retail-only fixes.
- **Order:** after Q4. Independent of every other task.

### T5a / T5b — Level pacing · `feat/m8-pacing-l1-6`, `feat/m8-pacing-l7-12`

- **Do:** Bring each level to §4.3's target with row and last-wave trims.
  Re-run the timeline probe (no-kill time, reserve) and the level's natural
  NORMAL route. Densest sectors on EASY and HARD are re-measured where a
  trim moves a three-Light opening. Record per-level before and after in
  `docs/balance-backlog.md`.
- **Files:** `sectors` of `campaign-01..06.json` (T5a) or `campaign-07..12.json`
  (T5b); `docs/level-authoring.md` row tables; `docs/balance-backlog.md`;
  STATUS.
- **Gates:** `levels:check` (W2, caps, terminal boss); `level-one-waves` and
  the region tests; the reference route stays byte-identical; natural NORMAL
  per level; quick check; full `npm test` A/B/C.
- **Risks:** new Light/Heavy/pickup coincidences above 31,500, with L8 and L9
  closest before VS65-38. Now the lowest are EASY L10 1,643 (capital) and
  MEDIUM L3 2,065 (M, VS65-47). Level 1's attract
  and dock are out of bounds; L1 needs no trim. Changing L4–L9 ends also
  changes the bot's arrival state at the boss, but not the §AH curve, which
  starts in the late sectors.
- **Order:** after T1 and Q3. T5a and T5b run in parallel (disjoint level
  files; STATUS and backlog notes go in separate sections).

### T6 — Hardware rounds and feel data · `feat/m8-feel`

- **Do:** Before the session, the owner plays the T1 baseline ATR (and the
  god-start L4/L7/L10 ATRs) on SIO2SD with a checklist built from
  [balance-backlog.md](../balance-backlog.md): Light size and tempo, L2 speed,
  Light HP per look, tracking and flank readability, pickup durations
  12 / 12 / 6 s, allied steel `$84`/`$86` on L7–12 (Q6), and the HARD/MEDIUM
  gap. The session then turns the owner's notes into data changes: look HP,
  cadence, the steel byte. It delivers a second round of ATRs.
- **Files:** `campaign-NN.json` payload/looks, region style data for the
  steel, `docs/how-to-play*.md` and `docs/enemies*.md` if a player-visible
  number changes (EN + PL), `docs/balance-backlog.md`.
- **Gates:** as T5, per changed level.
- **Risks:** HP and cadence move hit timing and Light lifetimes, and so the
  three-Light hot frames. Re-measure each changed level.
- **Order:** after T3 and T5. The owner's round 1 can start as soon as T1
  delivers.

### T7 — Scoring and summary · `feat/m8-scoring`

- **Do:** Per-level `summary.timeSeconds` from the final routes, the tier
  boss bonus and `bonusPerTier` (§4.4), and a wrap check on a full PILOT
  campaign route.
- **Files:** `summary` and `bossDef.bonus` keys of `campaign-NN.json`;
  `docs/how-to-play*.md` (EN + PL) if grades are described there.
- **Gates:** summary tests, campaign-finale test, full `npm test` A/B/C. There
  is no frame risk, because the change is summary-time data only.
- **Order:** last before the milestone; it needs the final lengths.

### T8 — Boss-entry black-frames clause · `chore/m8-boss-entry-black-clause`

- **Do:** The §BB 2 backlog item (STATUS, about 2–3 h, EST): arm the DFTITLE
  observer per session, add a stable label at the banner's display-on store,
  log registers in the trace header (`--prepare`), add negative fixtures and
  rerun the trace.
- **Files:** `scripts/atari800-wall-trace.h`, `scripts/runtime-wall-trace.mjs`,
  a label in `src/` (no byte change, verified on the linked image), tests.
- **Order:** independent; any time. It is optional if the owner prefers to
  keep M8 to balance.

### T9 — M8 milestone pass · `chore/m8-milestone`

The full native route matrix, home observer, boot frontend ≤ 1,402 host
frames, boss stress, complete release trace, strict release and debt
reconciliation (gate policy, per milestone). If a frame gate fails, bisect
the M8 merges. Release notes go in EN and PL, if the owner tags (Q8).

### Order at a glance

```text
M7 closed (VS65-38 + integration + owner smoke)
  ├─ T1 baseline ─────────────┐                ┌─ T6 feel (after owner round 1)
  ├─ T2 curve (after Q1) ── T3 boss tiers ─────┤
  ├─ T4 elite (b) (after Q4)                   ├─ T7 scoring ── T9 milestone
  └─ T8 black clause (optional)   T5a ∥ T5b ───┘
                                   (after T1, Q3)
```

AGENTS.md says "Sessions run one at a time". The ∥ marks are only where the
files allow parallel work, if the owner chooses to run it.

## 7. Owner questions

1. **Fight-length targets.** Keep §AH seconds; tier 2 = AX 2 (92 / 102 /
   112 / 122 s MEDIUM), tier 1 0.65 ×, tier 3 1.15 ×, EASY 0.8 ×, HARD 1.25 ×,
   ±10 % a cell? **Recommended: yes**, as in §4.1.
2. **Tier 1 identity.** Keep the outer gun pair disabled and lengthen by HP
   (`hpPercent` 60 → 80)? May L1's Breaker stay below its 60-s target as the
   teaching boss? **Recommended: guns stay off, HP 80; L1 held to the
   target like the rest.**
3. **Level ramp.** Approve §4.3's no-kill ramp 75 → 200 s (≤ +15 % a level),
   trimming swarms on L4–L9 by 15–21 %? **Recommended: yes**. The
   alternative is to keep today's lengths and only lift L10 past L9.
4. **Elite (b) intent.** With no kills, must a following elite still admit
   its own Raiders? **Recommended: yes on retail levels (fix in data; on L1
   only if the attract replay stays identical). Retire the clause on
   the `level-01.json` reference fixture, whose post-capital E E E no shipped
   level flies, rather than change the CPU-gate route.**
5. **Code levers parked for M8** (budget-1.0 §5.2 items 14/14a and decision
   J): Raider HP P2 with dodge (48 B, +24 cycles), the PairShot pool 5 → 4,
   difficulty-scaled player damage. **Recommended: none in M8 unless
   hardware round 1 shows a need; M8 stays data-only.**
6. **Allied steel on L7–12**, `$84` or `$86` (open since AC)?
   **Recommended: decide by eye in hardware round 1; default `$84`.**
7. **Scoring.** Boss bonus 1,000 / 2,000 / 3,000 by tier, per-level time
   grades from the measured routes, and no wrap on a full PILOT campaign?
   **Recommended: yes; if T1 shows a wrap, scale bonuses, not enemy values.**
8. **Milestone.** Close M8 with T9 and a tag (`v0.5.0`)? **Recommended: yes**,
   so that M9 starts from a verified baseline.

## 8. As-built decisions

- **Tier-1 danger rule — decided (a), 2026-11-23 (VS65-65).** The owner
  kept the boss data from `9f53fdd` and approved a minimum of 0.95× the
  preceding boss's attributed damaging hits per minute for the L2 Void
  Citadel on PILOT. This is the L1 Blockade Breaker → L2 Void Citadel step
  (4.1 → 4.0 measured). All eight other MEDIUM steps remain strict.
