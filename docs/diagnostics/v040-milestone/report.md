# v0.4.0 milestone verification

2026-11-02; worktree `dark-fighter-v040`; branch `codex/v0.4.0-milestone`;
HEAD/main `094eeabe550a5edca26cbd8c3612b933705cac5d`.

**Verification and release preparation complete, with two baseline debts open.**
Strict release passes. The files are uncommitted because Git metadata writes
are sandbox-blocked (`index.lock: Operation not permitted`). Owner commit and
SIO2SD smoke are pending. Owner acceptance remains pending. No tag, push,
merge, GitHub release or change in the primary `dark-fighter` worktree occurred.

## Gates

| Gate | Result and evidence |
| --- | --- |
| Normal/computed byte, memory, disk and startup gates | PASS; strict build includes all computed gates |
| Registered native matrix | **16/16 PASS**, 60,648 ordinary frames; worst 31,484 cycles; [results](native-matrix.json) |
| Capital Spread NORMAL / capital-960 NORMAL | PASS: 30,465 / 31,161 brake, 31,156 flight |
| Path vocabulary, actual four-Light pilot, four-Light volley | **9/9 PASS** on E/N/H, 24,000 frames; [results](four-light.json) |
| Global ordinary-frame hard gate | **PASS: 32,224 ≤ 32,568**, margin 344; target 31,500 exceeded by 724, report-only |
| Home observer | **28 mandatory + 9 extended routes PASS**; zero invalid content executions; 12,290,042 content and 4,238,832 boss-owned fetches; [results](home-observer.json) |
| Home exits / checked boss death | PASS: eight exit routes, all four boss death/menu/restart routes; each 175 death frames, no misses/HUD/ship/DLI errors; dedicated DMA-on peak 29,537 |
| Boot frontend | **7/7 PASS**, maximum **1,401 ≤ 1,402** host frames; BASIC-enabled 1,392; [final boot](boot-final.json) |
| Boss entry | PASS; registered routes 325 host frames, all-region curve maximum 344 ≤350 |
| Boss CPU stress | PASS; 30 baseline/task summary rows match; reachable lance maximum 8478 instruction cycles, distinct from DMA-on frame timing; [results](boss-stress.json) |
| Boss curve measurement | **108/108 valid finished replays**, 18 cells × 3; max wall 31,327; one retained balance-target failure below; [proof](boss-curve-verification.json) |
| Menu raster | PASS: four cold fills, 500 frames and three pause/quit returns each; accepted raster hash unchanged; [canonical report](../../menu-raster-trace.json) |
| Independent capital/player geometry | **16/16 PASS**, NORMAL/HARD, both factions, top/middle/bottom/one-line-miss; [canonical report](../../capital-player-collision-trace.json) |
| Complete release trace | **62/62 PASS**, complete current-ATR binding, zero behavioral failures, misses, overruns or DLI anomalies; worst 31,484; [canonical report](../../runtime-wall-trace.json) |
| Strict release build | **PASS**, version 0.4.0, evidence `final-bound`; [log](logs/strict-release-final.log) |
| Release binding / external gate / media | **PASS** after cleanup; nine PAL images and 523-frame/10.46s GIF refreshed; historical timing chart regenerated with 14 verified Git-backed points; [proof](release-binding.json) |
| Unit debt reconciliation | **PASS**, A2/B0/C12 after audited repairs; final focused 106 PASS/2 shared FAIL; [audit](tests-ab.json), [reconciliation](logs/reconciliation-final.log) |
| Owner hardware smoke | **PENDING**; [checklist](hardware-smoke.md) |

No measured ordinary frame exceeded the hard gate, so no frame-failure merge
bisect was required. The initial boot failure was attributed separately to the
M3 merge; its bounded recovery is below. Component and target overruns remain report-only under AGENTS.md; balance
was not changed.

## Global worst frames

The scan covers **683,271 ordinary frames in 211 raw replay files**: registered
native routes, extended Lights, all 108 curve replays, all 16 geometry cases and
all 62 release replays. The dedicated four-boss death observer adds 700 frames;
its peak 29,537 is below the top ten. Checked multi-frame SIO and RESET
transactions use their own startup/read gates and are excluded from ordinary
main-loop timing. [Source hashes, counts, exclusions and all top-frame fields](global-frames.json).

| Rank | Cycles | Trace frame | Host frame | Scene |
| --- | ---: | ---: | ---: | --- |
| 1 | 32,224 | 924 | 1851 | SPACE: four-Light volley, EASY |
| 2 | 32,193 | 912 | 1839 | SPACE: four-Light volley, EASY |
| 3 | 32,184 | 924 | 1795 | SPACE: four-Light volley, NORMAL |
| 4 | 32,132 | 906 | 1777 | SPACE: four-Light volley, NORMAL |
| 5 | 32,033 | 913 | 1840 | SPACE: four-Light volley, HARD |
| 6 | 32,021 | 926 | 1797 | SPACE: four-Light volley, NORMAL |
| 7 | 32,015 | 925 | 1852 | SPACE: four-Light volley, HARD |
| 8 | 32,015 | 913 | 1784 | SPACE: four-Light volley, NORMAL |
| 9 | 32,012 | 917 | 1844 | SPACE: four-Light volley, HARD |
| 10 | 32,009 | 917 | 1788 | SPACE: four-Light volley, NORMAL |

All ten frames contain four active Lights, five hostile shots and zero player
shots. Ties at the cutoff use the scan's deterministic ordering. The worst
frame has 344 cycles to the hard gate and 3344 to the physical 35,568-cycle PAL
frame. A 31,500 target overrun alone does not fail this milestone.

## Bounded boot recovery

The one authorized packing attempt succeeded; the conditional 1410 fallback was
**not activated**. The existing 1402 frontend deadline remains in force.
The unchanged 1512-byte linked reader is packed to 1329 bytes with the existing
stage-2 LZ decoder, saving one transport sector. No new guest decoder, runtime
code path, gameplay policy, reserved address or resident allocation was added.

| Record | Final destination | Before sectors | After sectors |
| --- | --- | ---: | ---: |
| 0 | `0x5e10` | 44 | 44 |
| 1 | `0x8c80` | 10 | 10 |
| 2 | `0x8018` | 1 | 1 |
| 3 | `0x9b40` | 4 | 4 |
| 4 | `0x7810` | 7 | 7 |
| 5 | `0x9d5e` | 1 | 1 |
| 6 | `0x7bd0` | 6 | 6 |
| 7 | `0xae00` | 16 | 16 |
| 8 | `0x3643` | 9 | 9 |
| 9 | `0xa000` | 12 | 11 |
| 10 | `0x9d75` | 3 | 3 |

Initial boot: **101→101** sectors. Extension: **113→112**. Total occupied
transport: **214→213**. Frontend: **1406→1401** host frames, one frame below the
retained limit. Boot smoke comprises four cold ATR cases, RESET, 130XE
compatibility and forced capital restore. These are Atari800 real-SIO model
measurements, not hardware acceptance. [Per-record bytes and linked hashes](boot-packing.json).

The initial M3 attribution is preserved: parent 8da7c66=1400, merge 1d6143e=1406,
revert=1400, reapply=1406; v0.3.0=1353. The added M3 window sector explains the
initial failure. [Attribution](boot-attribution.json), [initial stop](initial-boot-stop.md).

## Debt and scope

**Native ledger: 32→0. Eight evidence-bound unit failures: 8→0.** Preview clipping,
NMOS collision oracle and HUD/lance documentation are resolved. The preview
includes the full PAL image and bottom HUD; the independent collision oracle
passes all 210 tuples and 16 native geometry cases. HUD/lance guides now match
the accepted 50-frame charge/recovery contract in both languages. The former
collision first-bad bracket identified a fixture comparison error, not a
confirmed production collision defect.

Two baseline unit debts remain, with unchanged failing assertions:

1. `tests/level-one-waves.test.mjs:223`: EASY's linked no-kill probe admits no
   elite-(b) Raiders; NORMAL also omits them in that probe. A native NORMAL
   no-fire route independently admits no new Heavy during elite(b). Carried
   Bomber lifetime/capacity spans the admission window. Exact historical
   introduction and owner intent remain unconfirmed. [Reproduction](debt-audit.md).
2. `tests/boss-order-scale.test.mjs:86`: fresh Spine EASY at levels 7–8 measures
   **104.3 calibrated seconds versus 89.6 ±8**, 6.7 above the upper bound.
   Unchanged main with only the fresh curve copied reproduces the same name,
   first assertion and message. This is a bot-calibrated metric, not hardware
   play time. The target and gameplay are retained for M8.

No gameplay, HP, speed, cadence or pickup-rate tuning was performed. Game
sources, assets, levels and configuration have no diff against main. Main-loop
CPU delta **0**; reserved RAM/residency delta **0**. Boot transport saves 128
bytes/one sector; linked reader bytes and destination remain unchanged.
Balance owner notes and both new observations are in
[the M8 backlog](../../balance-backlog.md).

Full raw runs were baseline **1672 PASS/13 FAIL/3 SKIP** and task
**1678 PASS/11 FAIL/3 SKIP**. Raw A9/B2/C4 was reconciled by test name, first
assertion and message. Focused repairs, all eight fresh evidence checks and
unchanged-main fresh-curve reproduction yield audited **A2/B0/C12**. The final
108-test evidence/validator run is 106 PASS/2 shared FAIL. No second full-suite
or all-green full-suite claim is made. The interrupted redundant exhaustive
rerun is explicitly not counted. [Exact tuples](tests-ab.json),
[unit resolutions](unit-debt-resolution.json), [native resolutions](native-debt-resolution.json),
[fixture fixes and each stale-expectation justification](debt-audit.md).

## Release handoff

Release disk: [`dist/void-strike-65.atr`](../../../dist/void-strike-65.atr),
**133136 bytes**, version **0.4.0**.

```text
SHA-256 9d120d0d0a58c5be16c2bb025d7deb61baa9ef6ba7b26541bf0f6351ef2bdfd5
```

Changelog since v0.3.0: [English](../../releases/v0.4.0.md),
[Polish](../../releases/v0.4.0.pl.md). They group capital content home, Heavy
damage/looks, shot impacts, partial missed-frame resync, Spine B3, wave paths,
chains/endings, Light skins/HP and the four-Light ceiling, plus engineering
changes and the M6/HUD additions.

Seven debug disks remain in `build/play/v040-debug/`: level 2, capital 480/960,
and all four bosses. [Hashes and descriptions](debug-delivery.json). The release
campaign still plays level 1 through boss/summary/menu; level 2 and the other
bosses are exposed by those debug disks. No twelve-level campaign is claimed.

Owner SIO2SD smoke: cold boot with BASIC on/off; levels 1–2; capital including
Spread; all four debug bosses and Spine B3; pause/resume/quit; GAME OVER and new
game; RESET from gameplay/boss; check graphics, audio and disk transitions.
[Detailed checklist](hardware-smoke.md). Only the owner records acceptance.

## Cleanup and next action

| Storage | Before cleanup | After cleanup |
| --- | ---: | ---: |
| Task `.cache/v040-milestone` | 1.3G | 0B |
| Entire worktree `.cache` | 1.3G | 0B |
| Own `build/` | 2.5G | 1.1M |
| Data volume free (`df -h /System/Volumes/Data`) | 217Gi | 221Gi |

Own exports, emulator copies/builds, variant builds, raw profiles/CSVs, working
screenshots, archive downloads and scratch packages were removed. Root
`node_modules` remains. Retained task proof occupies 1.9M, below the 200MB limit. The seven
requested debug ATRs total 931952 bytes and are deliberately retained for owner
smoke, alongside the release disk. No other worktree/cache or asset archive was
touched. All tracked CLI sessions are finished or interrupted/closed; no task
server, browser, worker or listening port was started. [Measurements](cleanup.json).

**NEXT TASK: owner commits the prepared chunks and performs SIO2SD smoke.**
No automatic M8 work, tag, push or publication follows.

Git writes remain sandbox-blocked. The exact five commit messages and complete
path lists are in [the owner commit plan](commit-plan.md): balance policy;
reader boot packing; preview/collision/lance contracts; milestone host tooling;
0.4.0 release evidence and delivery. All messages begin `[codex] `.
