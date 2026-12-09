# Balance backlog — M8

Owner observations for hardware balance tuning. These are observations, not
authorization to change gameplay during feature or bug tasks.

- Lights are small and hard to hit. The hit area has already been raised by
  one line above and below.
- Light tempo after the M3 tuning: judge on hardware.
- Level 2 waves are still too fast for the owner (2026-11-02).
- Tracking Lights converge; visible gaps occur at wave entry. See
  [M3 endings evidence](diagnostics/m3-endings/report.md).

Milestone observation (2026-11-02, agent measurement): on a native NORMAL
level-1 no-fire route, carried Heavies fill elite (b)'s window and no new
formation is admitted. The corresponding linked no-kill assertion remains
open. Review the authored window versus the preceding Bomber lifetime in M8;
no tuning was made. [Reproduction and limits](diagnostics/v040-milestone/debt-audit.md).

Fresh milestone curve (2026-11-02): Siege Spine EASY at levels 7–8 measures
104.3 calibrated seconds against the retained 89.6 ± 8 target (6.7 above the
upper bound). This is the existing §AH bot-calibrated metric, not measured
hardware play time. The same assertion fails on the unchanged main export with
the fresh curve. Review in M8; no HP, cadence, speed or target tuning was made.

M4 campaign check (2026-11-18) exercised the four-digit wrap and the modular
BEST for a synthetic score crossing 10,000. Check how early real runs wrap on
the M7 level set when tuning campaign scoring in M8.

M6 weapon roles (2026-11-18): assess how often the Rapid armour bonus and
Spread's extra damage to multi-HP Lights change the pickup choice on the M7
waves. Review the 12/12/6-second durations during hardware play.

M7 region 1 (VS65-28, 2026-11-20, agent measurement): levels 1–3 now run their
own routes. No-kill durations from the level-timeline probe (Lights fly their
own paths, Heavies killed on entry): level 1 about 74 s, level 2 about 94 s,
level 3 about 111 s before the boss. Judge whether level 3's two long swarms
(36 s and 48 s with no kills) read as an exam or as padding. Durability
choices to check on hardware: hunter 2 HP and lancer 3 HP on level 2; needle
2 HP and lancer 4 HP on level 3; the armoured Raider (2/2/3) debuts on level 2.
Region 1 swarms stay at three Lights: four path Lights measured 32,280 cycles
on level 3's natural NORMAL route (288 under the hard gate), so a four-Light
composition needs its own timing budget in a later region. Path lateral speeds
are 1–2 HPOS per frame throughout; the wide X sweep is the fastest.

M7 region 2 (VS65-30, 2026-11-20, agent measurement): levels 4–6 run their own
routes. No-kill durations before the boss (same probe; the elite is a timed
stretch that cuts its later Heavy waves when nothing is killed, as in region 1):
level 4 about 146 s, level 5 about 165 s, level 6 about 168 s. The bot's
natural NORMAL routes to the summary take 149 / 187 / 217 s. Durability choices
to check on hardware: sentry 2 HP and warden 3 HP on level 4; sentry 2 and
guard 3 on level 5; guard 2, warden 3 and bulwark 4 on level 6. The armoured
Raider's keep look is on levels 5–6. Level 6's post-capital swarm (five waves,
25 Lights) is the longest in the game so far. Judge whether it reads as an exam
or as padding. Swarms stay at three Lights. Every hot frame was three Lights
with the full five enemy shots and four player shots, at 31,500–31,800 cycles.

M7 region 3 (VS65-32, 2026-11-20, agent measurement): levels 7–9 run their own
routes with 19 / 20 / 20 waves. No-kill time before the boss (probe sectors
plus the kill-policy capital) is about 185 / 197 / 199 s, against region 2's
146–168 s; the bot's natural NORMAL routes to the summary take 218 / 220 /
224 s. Level 8's post-capital SPACE is a five-wave Heavy sector and level 9
has two Heavy sectors back to back before an 832-row capital: judge whether
they read as pressure or as length. Durability choices to check on hardware:
rib 2 / barb 3 (level 7), spur 2 / rib 3 (level 8), spur 2 / barb 3 /
carapace 4 (level 9). Tracking paths (stalk, talon) aim at the ship for up to
40 frames; check that they read as hunting rather than as columns. The hot
frames are still three Lights with the full shot load (31,500–31,750).

M7 region 4 (VS65-35, 2026-11-20, agent measurement): levels 10–12 run their
own routes with 19 / 19 / 20 waves and one, two and three Heavy sectors. No-kill
time before the boss (probe sectors plus the kill-policy capital) is about
179 / 191 / 212 s, against region 3's 185–199 s; the bot's natural NORMAL
routes reach the boss's defeat at 234 / 245 / 264 s, and its tier-3 fights
take 75 / 67 / 69 s (Citadel / Spine / Bastion). Level 12 has a single
seven-wave swarm and three Heavy sectors: judge whether the finale reads as a
siege or as a Heavy grind. Durability choices to check on hardware: visor 2 /
mantlet 3 (level 10), visor 2 / halberd 3 / tower 3 (level 11), trident 2 /
halberd 3 / tower 4 (level 12). The unmirrored flank sweeps cross the whole
field along one line: check that they read as a flanking line rather than a
conga. The hot frames are three Lights with the full shot load (31,300–31,400
after the level 11 fix).

M8 T5a level pacing, levels 1–6 (VS65-54, 2026-11-22, agent measurement).
Owner decision (2026-11-22, this task): follow plan §4.3's absolute no-kill
targets. Re-measured on the real-runtime probe, L2 and L3 were 119 and 144 s,
not 94 and 111 s: VS65-28's probe ran `level-01.json`'s reference route. The
probe is EASY, with swarms and elites ticking Lights without kills and the
capital under the kill policy. Swarm content only changed (members and waves,
three lancer gates, rows). Elites, capitals and level 1 are unchanged.

| Level | No-kill to boss, before → after (s) | Step | Swarm Lights | Bot route MEDIUM, before → after (s) | Bot at boss (s) |
| --: | --- | --: | --- | --- | --- |
| 1 | 76.8 → 76.8 | — | 14 → 14 | 77.3 (unchanged) | 59.1 |
| 2 | 119.4 → 88.0 | +14.6 % | 36 → 15 | 124.0 → 104.8 | 97.0 → 76.3 |
| 3 | 143.7 → 100.2 | +13.9 % | 51 → 24 | 139.3 → 113.1 | 117.5 → 90.6 |
| 4 | 147.1 → 114.7 | +14.5 % | 53 → 29 | 151.2 → 125.9 | 124.6 → 97.7 |
| 5 | 165.7 → 129.8 | +13.2 % | 58 → 35 | 192.7 → 155.8 | 143.1 → 111.3 |
| 6 | 169.2 → 140.0 | +7.9 % | 64 → 42 | 212.4 → 186.5 | 154.8 → 124.7 |

Each step stays within +15 %, so L2 and L3 sit 2 % and 5 % under the table's
90 / 105 s, and L4 4 % under 120 s. With no kills, each swarm still drains
inside its rows: 17–18 % row reserve on the HARD clock for L2–L3 and 30 % for
L4–L6, as before. Elite Heavy admissions are unchanged on E/M/H. The natural
NORMAL routes and the densest swarms on EASY and HARD stay under 32,568 with no
miss (worst 32,202, L3's opening swarm on HARD). For hardware: L2 now has two
short swarms (8 and 7 Lights) around its elite. Judge whether region 1 still
teaches the paths it dropped (snake-weave, scatter-dive, cross-weave,
rise-release on L2; crossfire-hold and bracket on L3). L4 and L5 keep every
path they flew. L6 drops the peel, and L4 drops its sentry switchbacks and
warden yo-yos, though both paths still fly with other looks.

## T5b late-campaign pacing (VS65-55)

Measured with the level timeline on each campaign image. The NORMAL
no-kill estimate joins the pre- and post-capital sections of the probe
with its kill-policy capital traversal. Swarm reserve is measured on
EASY, NORMAL and HARD after the last Light leaves. Each remaining swarm
wave admits all its members.

| Level | Swarm rows before → after | Waves before → after | No-kill seconds before → after | No-kill change | Swarm reserve after |
| --: | --- | --- | --- | ---: | ---: |
| 7 | 1,064 / 1,080 / 728 → 928 / 480 / 456 | 19 → 15 | 184.66 → 149.62 | −19.0% | 29.8–30.5% |
| 8 | 1,088 / 864 → 648 / 240 | 20 → 15 | 196.96 → 159.66 | −18.9% | 29.9–31.3% |
| 9 | 1,272 / 840 → 744 / 456 | 20 → 15 | 200.56 → 168.96 | −15.8% | 29.6–30.0% |
| 10 | 832 / 960 / 720 | 19 | 179.96 → 179.96 | 0% | 30.2–30.7% |
| 11 | 1,096 / 688 | 19 | 193.16 → 193.16 | 0% | 30.1–30.2% |
| 12 | 1,288 → 736 | 20 → 17 | 219.36 → 200.02 | −8.8% | 30.2% |

The no-kill route to L10's boss is 11.00 s longer than L9's. The largest
step within L7–L12 is 7.3% at L10 → L11. L12's base on this probe is
219.36 s, including 51.2 s for the 960-row capital and 41.06 s for the
post-capital elite. On hardware, check whether the shorter swarm approach
still gives the finale enough contrast with its three Heavy sectors.

## M8 integration: the boss curve after pacing (VS65-59)

Measured on `feat/m8-integration` (2026-11-22, agent measurement, 216
replays per build). The T3 boss data (VS65-52) was tuned on levels before
the T5a/T5b swarm trims. On the M8-only merge `0875292` (T3 + T5a + T5b, no
graphics line) and on the integration `39f6fc5` the curve is the same, and
six cells leave §4.1's ±10 %: L2 Citadel M 74.7 s (+12.7 %), L3 Spine E /
M / H 64.6 / 65.2 / 81.4 s (+10.9 / −10.4 / −10.5 %), L4 Bastion E 56.2 s
(−11.4 %), L7 Spine H 172.4 s (+23.1 %). Order breaks: t1 E Bastion < Spine,
t1 M Spine < Citadel, t2 H Bastion < Spine, Spine H t3 < t2, and the t2
MEDIUM danger order (Spine 6.8 < Citadel 7.7 boss fire a minute). L1, L8,
L10 and L12 are unchanged; the graphics line moves only L11 M (120.4 →
123.5 s). The cause is the arrival state: the curve starts from the
capital, the SPACE sector after it and the sector before the boss, and on
L2-L7 and L9 that SPACE sector is a trimmed swarm; on L8 and L12 it is an
elite and on L10-L11 the swarm was not trimmed, and those cells hold. The curve's
input hash leaves the sectors out, so `boss-order-scale` still reads
VS65-52's committed curve and stays green. A T3 re-tune on the paced levels
(or a re-key of the hash) is an owner decision.

## The boss re-tune on the paced levels (VS65-62 / VS65-65)

Measured on `feat/m8-boss-retune` (2026-11-23, agent measurement, 216
replays). The curve's input hash now covers every sector a cell's replays
fly, so a pacing change stales `docs/boss-curve.json`. Data-only re-tune
(bossDef only; `bossTiers` and pacing untouched):

| Level | Cell | Change | Before → after (§AH s) |
| --- | --- | --- | --- |
| L2 Citadel t1 | M | `laserReload` 90 → 300 | 74.7 → 72.5 |
| L3 Spine t1 | E | `laserReload` 200 → 300 | 64.6 → 62.5 |
| L3 Spine t1 | M | `hpScale` 1 → 1.25 (effective 0.75 → 1.0), `laserReload` 90 → 60 | 65.2 → 73.5 |
| L3 Spine t1 | H | `hpScale` 1.25 → 1.5 (effective 1.0 → 1.25) | 81.4 → 97.2 |
| L4 Bastion t1 | E | `laserReload` 150 → 60, `laserWarning` 40 → 20 | 56.2 → 62.1 |
| L7 Spine t2 | M | `laserReload` 225 → 150 (danger: boss fire 6.8 → 8.3) | 104.7 → 119.0 |
| L7 Spine t2 | H | `hpScale` 1.25 → 1, `laserReload` 150 → 135 | 172.4 → 143.3 |

All 36 cells are within ±10 % (worst 9.4 %), and every length and order
rule holds. The t2 and t3 MEDIUM danger orders hold. **One rule breaks:
t1 MEDIUM danger, Citadel 4.0 against Breaker 4.1 boss fire a minute.**

VS65-62 found no L2 MEDIUM data setting that met both its band and the
strict danger rule in about 30 variants (hpScale, reload 30–600, warning
4–85, damage 3–10). Its explanation at the time was:
- The quarter HP steps give 58–59 s at effective 0.5, which is under the
  band and under L1's 61.2 s, and 71.7–77 s at effective 0.75.
- At 0.75 the outcome is discrete, set by whether the emitter's second
  beam fires inside the fight:
  - it fires: 74.0–74.6 s (+12 %), boss fire 5.0;
  - it does not: 71.7–72.5 s, boss fire 3.4–4.0.
- Damage does not decouple the two, because the beam itself lengthens the
  fight.
- L1's 4.1 is the Breaker's pulse guns alone (no L1 MEDIUM beam fires at
  reload ≥ 1,200), and a shorter or longer L1 fight raises it (effective
  1.0: 5.2; effective 1.5 via a tier-1 hpPercent ≥ 92: 5.1 at 73.1 s).

**Owner decision (a), 2026-11-23 (VS65-65).** Keep the boss data from
`9f53fdd`. On PILOT the tier-1 Void Citadel may deliver at least 0.95× the
Blockade Breaker's boss-attributed damaging hits per minute (4.0 vs 4.1
measured). The other danger comparisons still require a strict rise.
VS65-64 observed beam starts in all three L1 PILOT aiming replays and found
that the sampled L2 variants did not establish data-only impossibility.

## Gameplay data package (VS65-133, 2026-11-27, agent measurement)

Data-only package from the round-1 play reviews (VS65-127/128/129), owner
approval 2026-11-27. Measured with the 216-replay curve and the 36 natural
`campaign-win-N` routes; details in the VS65-133 report.

- **Laser warnings.** ROOKIE >= PILOT >= ACE and >= 25 frames everywhere
  except **level 9** (ROOKIE 40 < PILOT 85, open). L1 ROOKIE 40 -> 85, L4 and
  L7 ROOKIE 20 -> 40, L10 PILOT 20 -> 32, L11 PILOT 12 -> 32 (reload 225 ->
  150 restores its fight: 124.3 s).
- **Level 9 has no data-only setting that is monotone and in band.** ROOKIE
  at the monotone 85 frames: `hpScale` 0.75 gives 70.6-72.7 s (target 84.6
  +-10 %, and the Breaker's t2 ROOKIE is 80.0 s), `hpScale` 1 gives 98.0-99.3
  s at any reload 150-600 or damage 2. PILOT at 40 frames (so ROOKIE 40 is
  monotone) gives 95.6 s, under L5's 95.9 s, with boss fire 6.1 over L10's
  6.0. Owner decision: accept one out-of-band cell, relax the t3 Breaker
  rules, or change a code lever (finer HP steps).
- **L4 ROOKIE reload stays 60.** At 80-150 frames the fight is 55.5-58.0 s,
  under the tier-1 ROOKIE order floor (0.95 x L3's 62.5 s); L3 ROOKIE does not
  go under 61.8 s at effective HP 0.75. With the 40-frame warning and reload
  60 the cell is 65.6 s.
- **L7 ROOKIE** reload 60 -> 150 with `hpScale` 0.5 -> 0.75: 97.8 s (+9.2 %).
- **L1 PILOT reload 1,200 -> 360.** Both cannons already fired once each on
  PILOT (their shield-fall first shot, S4b.4); 360 adds a re-fire when a
  cannon outlives 7.2 s (one of three curve replays). The bot's fight length
  and boss fire are unchanged (61.2 s, 4.1). L1 ACE reload 100 -> 180.
- **Repair bays** on levels 2, 5, 8 and 11. The sweep bot never reaches the
  bay (HPOS 94-154), so the routes cannot show the hull gain; check on
  hardware. The `DFTRACE_DOCK_TRAVERSAL` joystick replay grinds the hull at
  HPOS 84-88 and dies before L1's bay too on the campaign-start builds.
- **Scoring.** ACE still scores less than ROOKIE (42,656 vs 43,551 over the
  12 routes): the tiered boss bonus keeps the 24,000 sum. A difficulty
  multiplier is code (review P6).

## Contact fairness (VS65-134, 2026-11-27)

MEASURED on the 36 natural `campaign-win-N` routes (sweep / boss-aim bot,
lives held at 3), base `f328f32` -> VS65-134, ROOKIE / PILOT / ACE:

- One-touch swarm deaths (the VS65-127 metric) 21 / 20 / 23 -> 1 / 5 / 8;
  Light-contact deaths from a full hull 11 / 11 / 12 -> 0 / 0 / 0.
- Capital deaths per minute 3.44 / 3.73 / 3.80 -> 1.92 / 3.86 / 3.95. PILOT
  and ACE capital damage did not change: the bot now reaches more capitals
  alive but worn by the swarms before them. Judge on hardware whether PILOT
  needs more than Light contact relief.
- All deaths per campaign 66 / 87 / 95 -> 48 / 74 / 83.

## Integration 9 boss curve retune (VS65-137, 2026-11-27)

The fresh 216-replay curve places all 36 cells within their ±10% bands.
L3 Siege Spine ACE reaches the lower bound at 81.9 s with the tier-1
effective HP step 1.25 → 1. L10 Void Citadel PILOT reload 225 → 180
raises its boss hits to 6.9/min against L9's 5.5/min. L11 Siege Spine
PILOT reaches 141.6 s against a target of 128.8 s with HP 1 → 1.25,
warning 32 → 40 and reload 150 → 225 frames. Its warning now equals
ROOKIE's 40 frames. L1 and L10 ROOKIE remain at +9.7% and −9.8%
respectively. Owner smoke is pending.

## Boss curve band restore after VS65-150 (VS65-151, 2026-11-30)

The fresh 216-replay curve over `d38af58` confirmed the two cells VS65-150
saw drift out of the ±10% band: L3 Siege Spine ACE 80.8 s (target 91.0,
floor 81.9) and L7 Siege Spine PILOT 123.3 s (target 112.0, ceiling
123.2); the L7 cell also broke the tier-2 PILOT rise against L8's 123.0 s.
Part 2 frame timing moved them, not the laser fix. Data only: L3 ACE
laser reload 150 → 60 frames (87.7 s at −3.6%, the aim bot's deaths
1.3 → 3) and L7 PILOT laser reload 150 → 300 frames (109.9 s at −1.9%).
All 36 cells are back in band; L1 ROOKIE (+9.7%) and L10 ROOKIE (−9.8%)
stay the nearest edges. Owner smoke is pending.

## Boss fairness and pacing data after review round 3 (VS65-154, 2026-11-30)

Round 3 (VS65-152) named the L3 ACE beam lethality, the L7 ROOKIE
overage and the repeated elite sections. Data only, measured one value
at a time on the natural routes and the controlled cells:

- L3 Siege Spine ACE reload 60 → 75 frames: cell 87.7 → 89.1 s (−2.1%),
  natural fight 73.3 → 72.0 §AH, lethal beams 2 → 1 (the survivor kills
  from hull 8, no full-hull kill), deaths 6 → 5. Reload 90 was measured
  and rejected: both full-hull kills return (10 → 0 at f5402). The aim
  bot's response is not monotonic in the reload — 75 is the measured
  sweet spot of the suggested 75–90 range.
- L7 Siege Spine ROOKIE warning 40 → 56 frames: natural fight
  99.8 → 90.3 §AH (+11.4% → +0.8%), deaths 4 → 3, cell 94.4 → 95.1 s
  (+6.1%, ceiling 98.6). Reload 225 and warning 64 were measured and
  rejected: both push the cell out of band (103.8 s / 104.3 s). The
  remaining beam death is the 2/10 hull arrival catching a 5-damage
  beam — not warning-fixable, the route enters the fight nearly dead.
- L9 second elite wave 3/4 swap: longest quiet unchanged on all three
  difficulties; PILOT/ACE flights byte-identical; ROOKIE Heavy
  admissions 12 → 14 and the weapon drought 4,409 → 4,549 frames
  (88.2 → 91.0 s). L11 keeps its baseline schedule: the pacing-best
  Bomber swap (drought 5,222 → 2,552 f) fails the 0-miss gate on ACE
  (capital-handoff load, fence margin 361 < 500) and the four other
  compliant variations lengthen blank stretches. A road-side data
  change on L11 re-rolls the sector-load phase lottery on all three
  difficulties at once — the reason the best-paced variant cannot ship.

Owner smoke is pending.

## VS65-167 Lockbolt (region 1, L1-L3) - for M8 hardware tuning

First values, set to read well, not tuned (assets/regions/types/lockbolt.json
since VS65-174; assets/regions/region-1.json before):
HP 3 (the Interceptor's), 20 points, warning 48 / 40 / 32 frames on
ROOKIE / PILOT / ACE, hold row 64 (the ship's top), recoil 12 frames, two
members a wave 160 frames apart, lanes L1 100/144, L2 92/152, L3 108/140.
Observed on the natural routes: the sweep bot often kills the first
Lockbolt during its warning (three basic hits land while it holds). Open
questions for hardware: whether the warning is long enough on ACE to step
out of the lane and back, whether the lanes should follow the player's
column at the brake instead of being authored, whether 20 points is right
for a target this exposed.

## Gauntlet round 1 fixes (VS65-178, 2026-12-03) - open items for M8 hardware tuning

Measured with the gauntlet's natural routes (sweep bot, life floor); trials and
numbers in the VS65-178 report.
- **Lockbolt** (assets/regions/types/lockbolt.json, bindings.json): HP 2,
  recoil 20, lanes L1 112/136, L2 104/144, L3 108/140 (unchanged). 7 of 18
  natural encounters killed (was 1), 11 escapes, bolt damage 0. ROOKIE still
  kills none; L3 kills only on PILOT. Owner smoke decides whether HP 2 is too
  soft for a human (the bot aims late).
- **Capsule supply after the capital**: the natural routes never kill a
  rearguard Bomber (4-5 HP), so L9-L11's rearguard is three Raider pairs. L7
  has no rearguard (an elite sector cannot precede a swarm, and every L7 trial
  added ~15 s on ROOKIE, more than L8's +8 s allows without lengthening L8-L12):
  its ROOKIE/ACE droughts stay 78.4 / 68.7 s against 75.6 / 60.7.
- **Length**: asteroid runs L9 320, L10 752, L11 520, L12 560 rows keep the +8 s
  steps (min 8.6 s). Elite rows past the last wave and swarm rows past the last
  wave add no time; asteroid rows add 8-19 s per 200 rows and lie inside the
  drought window.
- **Open**: L7 PILOT 6 deaths, 2 lethal beams (round 3: 4, 0); L9 ACE 9 deaths
  (round 3: 7); L11 ACE enters its boss at 2/10 in every Raider-rearguard trial
  (round 3: 3/10) and its boss rate rose; L10 takes one more beam on ROOKIE and
  ACE. Candidates: the tester's laserWarning +8 frames on L7/L10 (a boss
  change), or an approach-side repair cue.

## Gauntlet round 2 fixes (VS65-181, 2026-12-04) - open items for M8 hardware tuning

Measured with the gauntlet's natural routes (sweep bot, life floor); trials in
the VS65-181 report.
- **Post-capital rams**: one Light contact costs 7 tenths on ACE. Right after a
  capital respawn the swarm's first wave fell through the centre lane on L9
  (spur pincers), L10 and L11 (the quiet scatter) and rammed the ship (10 -> 3).
  L9 and L10 openers enter at 100 instead of 124; L11's scatter has 5 members
  (was 6). The tester's proposed fix (the second opener to row 120) changed
  nothing: the Light lock already arms it after the first wave.
- **L9 rearguard**: the ACE death there was a debris rock (7 tenths), not the
  Raiders; the sector has no debris now and ACE gets its capsule.
- **L7 drought (F2) not fixed**: a swarm sector cannot carry Raiders, so the
  only rearguard is an elite sector cut from the swarm's last 160 rows. It
  fixes the droughts (62 / 52 / 58 s), but its extra road capsule shifts the
  boss sector's capsule cycle: the ROOKIE Spine fight grows 38.5 -> 47-53 s on
  the bot and the curve's L7 EASY 95.1 -> 108.4 s. No asteroid length (152-248
  rows, 8 tried) met L7 ROOKIE's +8 s window below L8 and the tier-2 curve
  together; lengthening L8 pushes L9 and L10 out of their windows. Reverted.
- **L1 Lockbolt** (owner default 1): HP 3, recoil 12 and lanes 80/168 on L1
  only (a binding tune); P2's kill share counts from L2. Every Lockbolt on L1
  moves the tier-1 curve out of band (owner decision pending).
- **Boss curve**: the curve committed at VS65-174/178 never covered the
  Lockbolt (its input hash ignored region content; fixed in VS65-181). The
  VS65-178 curve breaks nine bands (L1, L9 E, L11 E/H, L12 vs L11 and L8 H,
  the tier-1 danger); the test showed two. A boss re-tune is the lever.
- **Still open**: P5 on L3 ROOKIE, L9 ROOKIE and L10 (all difficulties): one
  beam hit more than round 3 on the non-dodging bot (the dodging fixture takes
  none). Citadel and Bastion cannot be finished without aiming (owner default 3,
  accepted). Repair bays: no natural route finds one (0/144); an entry cue does
  not fit (see the VS65-181 report).

## Friend/foe colours and the Lockbolt off L1 (VS65-185, 2026-12-04) - for M8

- **L1 Lockbolt removed** (owner decision 06:55): L1 flies stock enemies; its
  crossing weave is authored again. The L1 tier-1 curve is back in band
  (52.5 / 61.2 / 70.7 s, boss fire 4.1 a minute on MEDIUM). The Lockbolt's
  numbers on L2-L3 (HP 2, recoil 20, lanes 104/144 and 108/140) are
  VS65-178's; P2 counts its kill share from L2.
- **Boss curve, still out of band** (the same values as VS65-181, measured
  again): L9 M 94.2 s (target 105.8 +- 10.6, and not above L5's 95.6), L11 E
  114.7 / M 142.6 s (targets 103.0 / 128.8, +- 10 %), tier 3 HARD L12 164.8
  not above L11 168.3 and L8 165.4, tier 3 danger L11 6.9 below L10 7.2. A
  boss re-tune of L9, L11 and L12 (VS65-181 option (a)) is the lever.
- **P5 on L1 ROOKIE**: beam hits 1 -> 2, the pre-Lockbolt round-3 value; the
  boss rate 2.75 -> 2.67. The L1 roads differ from VS65-181 only by the
  Lockbolt's absence.
- **Colours** carry no balance change: the other 33 natural routes and the 33
  other curve cells are identical frame for frame to VS65-181 / VS65-184.

## Enemies integration r2 (VS65-187, 2026-12-04) - for M8

- **Boss curve back in band** (216 replays, every `boss-order-scale` clause):
  L9 MEDIUM hpScale 1.25 (104.3 s), L11 EASY laserReload 400 (104.7 s), L11
  MEDIUM hpScale 1 with laserReload 180 (127.7 s, boss fire 10.1/min), L12 HARD
  hpScale 1.5 (191.6 s, 1.3 s under the band top). L11 MEDIUM did not move with
  reload alone (180-225: 141.9-145.1 s), nor with warning 48 or beam damage 7.
- **Cost on the natural bot**: L12 ACE deaths 12 -> 14 (fight 74.1 -> 87.1 s,
  beams 1 -> 3), L11 PILOT 8 -> 9 (beams 3 -> 4). L12 HARD at HP 1.5 with beam
  damage 7 or warning 40 / reload 225 still gave 14 deaths. Shortening L11 HARD
  instead (reload 225, 160.2 s) with L12 HARD at HP 1.25 / reload 90 (166.2 s)
  passes the curve but raises L11 ACE deaths 7 -> 11 and breaks the +8 s step
  (L11 ACE 6.2 s past L10). Hardware smoke decides whether the final HARD fight
  is too long.


## Friend/foe final fixes and the last P5 cells (VS65-192, 2026-12-06) - for M8

- **Boss data for P5** (gauntlet round 3 reference, natural bot): L7 EASY
  laserReload 150 -> 250 (beams 3 -> 2), L7 MEDIUM laserWarning 32 -> 85 with
  laserReload 275 -> 360 (beams 1 -> 0), L9 EASY laserReload 300 -> 330 (beams
  2 -> 1), L12 HARD laserDamage 10 -> 5 (beams 3 -> 2, deaths 14 -> 13). Curve
  (216 replays): L7 E 98.4 -> 96.0 s, L7 M 108.2 -> 112.2 s (under L8 M's 120.1
  and L11 M's 118.0, which the order and the tier step need), L12 H 192.3 ->
  189.0 s.
- **What did not work**: L7 MEDIUM needs the 85-frame warning; warning 75-80,
  reload 250-500 or hpScale 0.75-0.9 alone left one beam hit. With warning 85
  the curve was 119.0-131.7 s at reload 225-300 (above L11 MEDIUM), hpScale
  0.85 put it in band but cost a beam hit, reload 340/350/375 cost one or two,
  and L11 MEDIUM hpScale jumps from 118.0 to 142.1 s (above its band). L7 EASY reload 200
  passed the replay but measured 107.3 s on the curve (band top 98.6). L12 HARD
  reload 175 measured 194.0 s (band top 192.9).
- **Sensitivity**: one extra cycle a frame in `laser_admit` moved L3 ROOKIE
  from 2 to 3 deaths and broke the +8 s step (L3 -> L4 6.3 s); the lance's
  laser limit is an immediate operand for that reason.
- **VS65-194 (L3 ROOKIE again)**: every gauntlet route is identical to
  VS65-192 except L3 ROOKIE natural, which gains one boss death (125.52 ->
  127.56 s; L3 -> L4 step 6.26 s, P7). Bisected: the step follows slot D's
  cycle layout (the band's drift step published a frame apart, trace row
  5395), not the fixes' logic. A per-ready-frame lock check, the inlined
  `b2_free` and `laser_cool`'s shorter tail each flipped it and were
  replaced with per-frame-neutral forms; the zero-page move of `b2_colour`
  (install and leave code only) still flips it, and it pays for the frozen
  warnings' 11 B. Base margin was 0.30 s: the cell flips on any slot D
  layout change. Owner options: accept, nudge L4 ROOKIE's boss, or give P7
  a tolerance for one bot death. Hardware smoke should
  judge L7 MEDIUM's long warning and L12 ACE's half-hull beam.
- **VS65-195 (Scuttle, L3 reveal, L4/L6 recurrence)**: HP 2, 20 points,
  warning 48 / 40 / 32 frames, one stock PULSE. Natural routes: 7 of 18
  killed (39 %), 2 hull tenths (L6), no death. P7 passes again (smallest
  step ROOKIE 9.36 s; the L3 ROOKIE knife-edge of VS65-194 moved with the
  route). Route divergence from the new wave, not the Scuttle's own damage
  (0 tenths on those cells), fails P6 and P8 on L3 PILOT (boss entry hull
  10 -> 2, no road weapon) and P5 on L3 ACE, L4 ROOKIE, L4 PILOT, L6 PILOT
  (beam hits +1 each; L4 ROOKIE had 0). Seven alternative placements were
  flown (L3 s1 w1/w3, s4 w1/w3; L4 s1 w2/w3, s2 w2, s5 w2; L6 s1 w2/w3,
  s2 w1/w3); none was clean on any level, and the only L3 option without the
  P6/P8 cell (s1 w3) had no PILOT kill. The Lockbolt's share fell to 3 of 12
  (25 %, the P2 floor; L3 PILOT/ACE take 3 bolt tenths). Judge on hardware:
  the hover length, the withdrawal's kill window and the L4 all-violet look.

## Scuttle gauntlet round 1 (VS65-198, 2026-12-06) - for M8

- **Applied play-tester proposals, measured**: the Scuttle's withdrawal
  drifts one cell every 4th frame (was every 2nd) and the Lockbolt's recoil
  is 28 frames (was 20). The natural bot's kills did not move (its Scuttle
  kills all land in the hover); the aggressive bot's did (Lockbolt 2 -> 4 of
  12, both in the longer recoil on L3 ROOKIE; Scuttle 3 -> 4 of 18).
- **Placements, 69 variants flown** (4 more refused by the build; VS65-198 report): L2 Lockbolt 104/144 ->
  108/140, L3 Lockbolt 108/140 -> 100/144, L4 and L6 Scuttle -> 92/156.
  Natural kill shares: Lockbolt 7 of 12 (58 %, off the P2 floor), Scuttle 8
  of 18 (44 %); region damage 2 + 1 hull tenths, no death.
- **Open cells, route divergence** (round 3 reference; no worse deaths, no
  region damage on the cell): L3 PILOT whole-road drought 63.0 s (limit
  62.6: one weapon capsule on the road, the wave offers two kills where the
  stock one offered three), L3 ACE boss beams 2 -> 3 (the careful-dodge bot
  takes none there: the L3 boss spike of VS65-197 F3), L4 ACE drought 50.5 s
  (limit 50.2: the third capsule spawn became the forced LIFE capsule).
- **Owner option, not applied**: a Raider pair at the start of L3's elite
  sector leaves one cell (L3 ACE drought 53.9 s) instead of the two L3 cells.
- Judge on hardware: the armed pose's readability at speed, the pulse rate
  (4 / 4 frames), the steeper withdrawal as a kill window.

## The Spire, T6 (VS65-204, 2026-12-07) - for M8

- **Kill share**: lanes 84/164 (the VS65-165 outer lane) gave the natural
  bot no Spire kill in 18; 152/96 gives 9 of 18 (50 %). The two pulses push
  the bot out of the lane, so most kills land during the slide across the
  centre or from the side. Judge on hardware whether 152/96 still reads as
  "lane denial".
- **Placements, 78 variants flown** (VS65-204 report): every Spire binding
  replaces a Wingman wave; the Interceptor waves of L4's opening swarm
  shortened L4 by 4 s (the +8 s step L3 -> L4 ROOKIE at 5.3 s). L7's Lockbolt
  is before the capital: after it the L7 tier-2 boss curve moved with the
  arrival state (PILOT over L8's or L11's, or HARD over its band) and one lane
  pair broke the +8 s step.
- **Open cells, route divergence** (VS65-202 reference; no region damage on
  L7 ROOKIE/ACE, 1 Spire tenth on L5 PILOT, 1 + 1 on L7 PILOT): P5 L5 PILOT
  and L7 PILOT (boss beams 0 -> 1), P6 L7 ROOKIE (boss-entry hull 10 -> 2),
  P8 L7 ROOKIE (69.3 -> 82.4 s) and L7 ACE (51.7 -> 73.0 s). Region Lights
  give no capsule credit: two Wingman waves fewer on L5 and L7.
- **Room**: L4's run has 9 B left, L5's and L7's 33 B - the plan's Shutter
  (L5) and Barb Mine (L7) reveals need kit trims or fewer recurrences.
- Judge on hardware: the lens at speed (41 % from L4's warden eye), the
  4-frame recoil between the pulses, the crossing slide.

VS65-203 broadside row-28 fix (2026-12-07, agent measurement): a capital
shell launched on the bottom row now flies on row 27, visible, instead of
off-screen. 15 of the 85 gauntlet replays met that case (871 frames before
the fix); each diverges from that frame on. Against play-review round 3 one
new cell fails P5: L9 PILOT, boss death rate 2.47 vs 1.32 per minute and two
beam hits vs one (its route diverges at f5408; it reaches the boss with hull 10, 5 in the prepared v0.6.0).
Route divergence, like the three cells accepted for v0.6.0; no tuning was
made. Five boss-curve cells moved (L7 M, L9 M, L10 M/H, L12 H) and still
meet boss-order-scale.

## Spire follow-up (VS65-208, 2026-12-07) - for M8

- **Owner decisions** ([2026-12-07](decisions/2026-12-07-spire-follow-up.md)):
  no Lockbolt on L5; the Spire's re-arm is 48 / 40 / 32 frames (was 24);
  the five Spire route-divergence cells (P5 L5/L7 PILOT, P8 L5 PILOT, P8 L7
  ROOKIE/ACE) and VS65-203's P5 L9 PILOT are accepted.
- **Lane-holder**: the aggressive L4 ROOKIE route now takes 1 Spire tenth
  (was 3); P3's ROOKIE limit (2) holds on that profile too.
- **Open on hardware**: the Lockbolt's wing beat (pulse frame) at speed on
  L7, where it is one colour; whether the longer Spire hold on ROOKIE makes
  it too easy a kill (natural kill share unchanged, 9 of 18).
- **Shutter room**: L5's run has 149 B; a measured Shutter sketch beside the
  Spire is 55 B over ([overlays v2 §20.2](plans/overlays-v2.md#202-run-bytes-measured-of-1405)).

## Shutter (VS65-212, 2026-12-07) - for M8 hardware tuning

- The Shutter (L5 reveal) is tuned against the natural road bot: HP 2, an
  open window of 97 / 89 / 81 frames (warning + shot + 48-frame recoil),
  lanes 148 / 100 under the bot's park columns. With HP 3 and a 53-69-frame
  window the bot never killed one (0 / 18). Judge on hardware whether a real
  player wants HP 3 or a shorter recoil once the shield is understood.
- L6 / L9 recurrences (plan v2 §3.4) fit the run bytes but lengthen L6 / L9
  past the +8 s step against L7 / L10 (ACE L6 -> L7 1.5-7.3 s, ROOKIE / ACE
  L9 -> L10 -0.4 / 6.5 s): they need either a shorter Shutter wave or a
  level-length budget decision.
- P6 L5 PILOT: boss-entry hull 9 (round 3) -> 1 with the Shutter wave in the
  opening swarm (route divergence; owner decision pending).


## Shutter placement and recurrences (VS65-213, 2026-12-07) - for M8

- **Owner decisions** ([2026-12-07 ~16:40](decisions/2026-12-07-shutter-recurrences.md)):
  P8 L4 ACE re-accepted at 52.8 s; the Shutter moved to L5's post-capital
  swarm (s5 w2) and recurs on L6 (s5 w1) and L9 (s5 w1); P7 relaxed for L6
  and L9 (not needed: every step is still at least 8 s).
- **L6's boss fight is the most route-sensitive cell**: every L6 Shutter
  binding flown that keeps the gauntlet clean puts the Citadel tier 2
  ROOKIE fight at 71.6 s (band 73.4-89.8, VS65-212 73.7 s); every binding
  that keeps the curve in band adds P5 L6 cells. Revisit L6's Citadel tier
  2 EASY tuning (or the curve's L6 arrival states) in M8. VS65-216: the owner
  accepted the cell at 71.6 s ([2026-12-07 ~19:15](decisions/2026-12-07-shutter-readability.md));
  `boss-order-scale` passes it at that value or nearer the band.
- Shutter kill share 6 / 18 (33 %), 7 blocked shots across L5, L6, L9; on
  L9 (white highlight) the open lens is the hostile hue - judge the warning
  on hardware. VS65-216 (graphics only, play unchanged): the warning's pulse
  is a full lens band now, and a blocked shot sparks on the shut slats.
- A respawn inside a capital redraws the hull map (one 63,169-cycle frame,
  one missed frame) - seen on a discarded L9 Shutter binding (ROOKIE, lanes
  144 / 156 on s1 w1), and on the base build with the same binding. No
  shipped route hits it.

## Barb Mine bound (VS65-230, 2026-12-09) - for M8

- **L7 s5 w2 and L10 s5 w2**, HP 2, lanes 96 / 156 (owner decision
  2026-12-09 ~07:50, option A): 12 natural encounters, 9 killed (75 %), 2 hull
  from 6 shots, 0 deaths. It anchors deeper than any other region Light (row
  88) and holds still: the bot kills it often. If hardware finds it too easy,
  HP 3 or a later anchor are the levers; P2's upper bound is 90 %.
- **The respawn protection now shows the ship** (a dim / white pulse instead
  of a blink): a player may find the 5-s protection easier to use. Judge on
  hardware; the length (250 frames) is unchanged.
- **PILOT boss-entry hull median 8 -> 5.5** (VS65-232 F3: L3 8 -> 3, L11
  10 -> 3, L12 9 -> 4; road divergence, no region hull). P6 stays measured
  overall (8 = 8, owner decision 2026-12-09 ~10:30, 2): an observation for
  M8, not a failure.

## Bracket final (VS65-227, 2026-12-08) - for M8

- **The Bracket is an L6-only type** (owner decision 2026-12-08 ~23:00, 1):
  6 natural encounters a campaign (two per difficulty), 3 killed, 3 hull from
  6 shots, 0 deaths. P2's kill share now rests on six encounters - one kill
  more or less moves it by 17 points; judge it on hardware, not on the bot.
- **L8's run is empty again** (1,387 B free): L8 droughts 76.4 / 63.5 /
  50.6 s, round 3's. The Sever's L8 binding will have to keep sector 2's drop
  chain (VS65-224: no Bracket binding on L8 did).

## The Bracket, gauntlet round 1 (VS65-224, 2026-12-08) - for M8

- **The gun-line aim is the threat now** (owner decision 2026-12-08 ~12:00,
  2): it brakes over a wingtip, just outside the gun's line, and follows the
  player's column until it brakes; rail row 56. The natural bot lost 5
  tenths to 14 shots (VS65-221: 0 to 18) and killed 6 of 12; 0 deaths. Judge
  on hardware whether the two-beat dodge (a ship's width aside, twice) is too
  busy on ACE's 32-frame warning; levers in data: the rail row, the stop
  offsets (`stop`), the warning triple.
- **The PULSE falls 2 rows a frame** (the stock Light shot): from a high rail
  any region shooter's shot is ~85 frames from the ship. A faster shot is a
  kernel change, not a tune.
- **P8 L8 ACE 63.4 s** again: no L8 binding keeps the drop chain (14 flown,
  57.6-69.5 s). Open for the owner (VS65-224).
- **L6 PILOT** reaches its boss at 1 tenth on the natural route (VS65-221: 9;
  P6 passes against round 3).

## The Bracket (VS65-221, 2026-12-08) - for M8

- **HP 1 is a gauntlet tune, not the mockup's 3.** The natural bot parks on
  two road columns and the Bracket's stops sit 16 HPOS from the column it
  samples, so at HP 3 and HP 2 the bot killed 0 of 6 L6 Brackets on every
  placement flown; with the slow cross (one cell every fourth frame) and HP 1
  it kills 5 of 12 (L6 + L8). A human player can step under a stop between
  the shots; judge on hardware whether HP 2 reads better (the slow cross
  stays either way).
- **P8 L8 ACE 63.4 s** (round 3 50.6 s, limit 55.7 s): every L8 binding
  flown that keeps the +8 s step from L7 (both second-swarm waves, three lane
  pairs) has it; the opening-swarm waves keep the drought but shorten L8
  under the step. Open for the owner (VS65-221).
- **L7 -> L8 PILOT** is the tightest step on the road (+9.4 s with the
  Bracket on s2 w2; +8.3 s on s2 w1).
- The Bracket never damaged the natural bot (it parks, both pulses fall
  beside it); the aggressive bot took at most 2 tenths a route (L6 ACE).

## The Sever bound (VS65-236, 2026-12-09) - for M8

- **L7 -> L8 PILOT +6.3 s** and **L10 -> L11 PILOT +7.9 s** (accepted cells,
  owner 2026-12-09 ~18:20): L8 and L11 need a length pass whatever the
  region type - L8's drop chain and the Bracket's / Barb Mine's walls, L11
  PILOT's step resting on the base's 78 s boss fight at hull 3.
- **P8 L8 ACE 57.2 s** (accepted; limit 55.7 s).
- **L11 ACE** (open, not accepted): 11 deaths (round 3: 8), boss-entry hull
  1, the fight 3.47 boss deaths a minute and 4 beam hits - with no Sever hit
  on the ship (road divergence after the boomerang wave).
- The Sever: 6 of 12 killed on the natural routes, 1 hull from 7 shots, 0
  deaths. Judge on hardware whether the hook warning (the only region Light
  that warns on the move) reads at ACE's 32 frames.

