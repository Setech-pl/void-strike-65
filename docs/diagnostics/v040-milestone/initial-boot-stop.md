# v0.4.0 milestone verification — BLOCKED_BOOT_FRONTEND

2026-11-02; branch `codex/v0.4.0-milestone`, HEAD/main `094eeab`.
All work ran inside `dark-fighter-v040`, including historical source exports.
No work ran in the primary checkout. The requested branch already existed at
main with a clean worktree. Git metadata writes are sandbox-blocked:
`index.lock: Operation not permitted`; no commits, tag, push or release exist.

The required frontend deadline fails on current main: **1406 > 1402 host
frames**, a deficit of **4 host frames (80 ms PAL)**. Verification stopped
after attribution. This is the boot host-frame gate, not a 32,568-cycle PAL
overrun. No sampled ordinary frame exceeded the PAL hard gate.

## Attribution

MEASURED: real SIO (`-nopatch`), XL target, PAL, BASIC off, cold fill A5,
Atari800 7.1.2 and the repository's pinned config.

| Revision | Start | Loader | Menu | First frontend input | Budget |
| --- | ---: | ---: | ---: | ---: | --- |
| v0.3.0 `6e76e4d` | 1037 | 1094 | 1351 | 1353 | PASS |
| `8c0c2ed` | 1033 | 1091 | — | 1390 | PASS |
| `6046c0b` | 1043 | 1101 | — | 1400 | PASS |
| `8da7c66`, first parent of M3 merge | 1043 | 1101 | 1357 | 1400 | PASS |
| `1d6143e`, M3 merge | 1048 | 1107 | 1363 | 1406 | FAIL |
| `c0e7560`, revert M3 | 1043 | 1101 | 1357 | 1400 | PASS |
| `eaae85a`, reapply M3 | 1048 | 1107 | — | 1406 | FAIL |
| HEAD `094eeab` | 1048 | 1107 | 1363 | 1406 | FAIL |

The current failure is attributable to **M3 merge `1d6143e`**, restored by
`eaae85a`. This brackets the present failure and proves its revert/reapply
behavior. It does not claim every older merge was monotonic or that every
intermediate revision since v0.3.0 was measured. No content balance change or
game fix was attempted.

The full canonical boot observer on HEAD independently reports
start 1048/loader 1107/menu 1363/frontend 1406. The short historical probe agrees
exactly on HEAD. It uses the same opcode hook and cold fill, reads PCs, then
exits at the first frontend poll. It supplies no joystick or game-state pokes.
An early probe also saw the menu PC while the OS was running; those menu
figures are omitted above. The final probe guards milestones behind `start`.
Frontend timings, including the revert and adjacent-parent pair, are retained.
Historical builds used `--candidate`; HEAD's candidate ATR is byte-identical
to the normal build used by the canonical observer.

Git writes prevented `git bisect` metadata. The binary bracket search used
`git archive <revision>` exports under this task's cache, building and probing
each there. The probe source, driver, source-archive SHA, config, artifact
hashes and raw canonical boot observation are retained in
[boot-attribution.json](boot-attribution.json).

Canonical reproduction after building a local Atari800 7.1.2 with the repo
observer and PNG support:

```sh
npm run build
node scripts/runtime-wall-trace.mjs --boot-smoke-only --atari800-source=build/atari800-trace
```

It fails at runtime-wall-trace.mjs's boot deadline assertion; the assertion's
message names menu 1363 but the failing conjunct is frontend 1406 >
1351+50+1=1402. The deadline was not raised or rebaselined. The initial
emulator configuration accidentally found Intel libpng on ARM; configuring
with `CPPFLAGS=-I/opt/homebrew/include LDFLAGS=-L/opt/homebrew/lib` repaired
PNG capture before the measured run. This setup failure is separate from the
subsequent reproducible boot failure.

## Gate table

| Gate | Outcome at STOP |
| --- | --- |
| Normal build/computed byte, placement, DMA and startup gates | PASS; default build completed before tests |
| Boot frontend <=1402 host frames | **FAIL, 1406**, canonical A5 session; remaining cold/RESET cases not certified |
| Full registered native matrix | INCOMPLETE, 7/16 completed; native process interrupted after attribution |
| Spread capital route | Not reached before STOP |
| 4-Light path/volley routes | Not run |
| Home observer matrix | INCOMPLETE; compact access census retained, no 28-route acceptance |
| Boss stress | INCOMPLETE; unit stress output retained; remaining region3 worker interrupted |
| Full npm test and A/B/C | INVALID for acceptance; interrupted totals below |
| Complete release trace | Not run |
| Debt reconciliation with fresh release evidence | Not completed; no debt cleared |
| Fresh release-binding/evidence checks | Not certified |
| Strict release build | Not run after boot STOP |
| v0.4.0 version, release ATR, EN/PL changelog | Deferred by STOP; no release artifact or changelog prepared |
| Hardware smoke | Not performed; only owner records acceptance |

## Partial PAL evidence — no global milestone maximum

**Global worst frame is unknown.** Across 24468 sampled ordinary
rows, the worst observed was **31,460 cycles**, `l2-480-2-brake`, SPACE,
trace frame 2436 / host 3363. Hard margin 1108; target margin 40. No sampled row
was above 32,568. This does not certify unrun Spread/4-Light routes.

Top ten sampled frames (not top ten of a completed milestone):

| Rank | Route | Trace frame | Host frame | Scene | Cycles |
| --- | --- | ---: | ---: | --- | ---: |
| 1 | `l2-480-2-brake` | 2436 | 3363 | SPACE | 31460 |
| 2 | `l2-480-2-brake` | 2076 | 3003 | SPACE | 31443 |
| 3 | `l2-480-2-brake` | 2016 | 2943 | SPACE | 31424 |
| 4 | `l2-480-2-brake` | 2466 | 3393 | SPACE | 31422 |
| 5 | `l2-480-2-brake` | 2046 | 2973 | SPACE | 31410 |
| 6 | `l2-480-2-brake` | 2406 | 3333 | SPACE | 31363 |
| 7 | `l2-480-2-flight` | 1284 | 2211 | SPACE | 31356 |
| 8 | `l2-480-2-flight` | 1644 | 2571 | SPACE | 31335 |
| 9 | `l2-480-2-flight` | 1285 | 2212 | SPACE | 31332 |
| 10 | `l2-480-2-brake` | 2047 | 2974 | SPACE | 31331 |

All ten have three Lights, four player shots, four enemy shots, no Heavy
and no active effects. Boss-entry loading rows are excluded by the existing
harness's transition convention.
[Partial route summaries and acceptance objects](partial-native.json);
[partial home access census](partial-home.json). Interrupted CSV tails are
identified as incomplete. Raw transient captures were removed during cleanup.

## Debt and unit-run audit

The canonical **11 unit entries remain open**: eight artifact/evidence-bound
checks, preview clipping, NMOS collision comparison, and elite(b)'s no-kill
wave/fixture discrepancy. The canonical **32 historical native clause entries
remain unresolved**. The newly measured boot gate is recorded separately in
`recorded-gate-failures.json`; it is not inserted as a fictional behavioral
clause in the old trace. No measurement hash, gameplay expectation or timing
threshold was changed to clear a failure.

The previous HUD/lance stale-contract work is documented in test-debt part2;
the current ledger has collision and no-kill wave entries, not a separate
remaining HUD/lance entry. Step2's fresh attribution/reproduction and the
preview-tool fix were not performed after the boot STOP. No gameplay defect
is considered fixed by this task.

The baseline npm run was deliberately interrupted at STOP: **1611 pass,
12 fail, 2 cancelled, 3 skipped (1628 recorded)**. This is not a full suite.
Reconciliation matched 10 canonical first-assertion tuples, reported 2 setup
failures (`make clean`: no configured diagnostic emulator) and 2 cancelled
workers. The collision test's worker was cancelled, so its disappearance is
not clearance. I started the test run while preparing the emulator source;
this exposed the unconfigured copy to hardware-audio/hardware-boot fixtures.
Those setup failures require a prepared source and sequential affected-test
reruns on resumption. They are not added as new game debt. **No complete A/B/C
is claimed.** [Parsed interrupted run](interrupted-unit-run.json).

## Changes, artifacts and recovery

Added the Balance rule to AGENTS.md and seeded
[balance-backlog.md](../../balance-backlog.md) with all four owner notes for
M8. README maps that backlog. STATUS records this blocker. Gameplay,
architecture, addresses, CPU and RAM/residency delta from main: **zero**.
Version remains the repository's 0.1.1 because release preparation was halted.

**No release ATR SHA-256 exists for v0.4.0.** The unchanged main reproduction
ATR (not a release candidate) is
`build/play/v040-blocked/void-strike-65.atr`, SHA-256
`e641482b7986c28c280a1c9913d119acec6338c364c141d96c4b6189b079dfb4`.
Its manifest is beside it. Tracked dist files are restored to their initial
HEAD bytes; they are not newly verified artifacts. EN/PL changelog paths
have not been created.

Smallest recovery: save at least 4 host frames before frontend input, preserve
the 1402 budget, then rerun this milestone from the resulting main. Two
compliant follow-up avenues, both **ESTIMATES requiring measurement**:

- Optimize startup/menu preparation: unchanged player-visible behavior,
  no intended steady-state CPU or RAM growth; exact code size and saved
  cycles require profiling. Risk: boot publication ordering.
- Reduce the boot transport/compressed resident input enough to cross a
  sector boundary: shorter SIO loading, no intended steady-state CPU/RAM
  growth; exact byte reduction and wire-frame saving are not yet measured.
  Risk: insufficient saving or altered placement. No balance cuts proposed.

Neither avenue is implemented or selected here.

## Owner hardware checklist after gates pass

Use the final release ATR's recorded SHA on a PAL 65XE through SIO2SD; play
a copy so score saves do not alter the verified master.

- [ ] Cold boot to menu, BASIC/OPTION behavior, music and START GAME.
- [ ] Levels 1–2 on appropriate OPTIONS difficulties; note Light tempo, small
      targets, tracking convergence, wave-entry gaps and level 2 speed for M8.
- [ ] Capital entry/traversal/exit, Spread, islands/hull shot impacts, Heavy
      damage stages and departures; no strips or stale projectile cells.
- [ ] All four bosses via separately built debug ATRs: banners, fight,
      Spine B3 link, death, summary and return. Debug ATRs are not release assets.
- [ ] Pause/resume and quit from play, with audio and input recovery.
- [ ] GAME OVER, menu, restart and score persistence.
- [ ] RESET during gameplay and clean reboot through SIO2SD.

No checkbox is checked and no OWNER-ACCEPTED status is inferred.

## Cleanup

Before cleanup (`du -sh`): task `.cache/v040-milestone` **246M**, whole
worktree `.cache` **246M**, build **142M**. After: task **324K**, whole
`.cache` **324K**, build **996K**. Only final logs remain in the cache;
proof JSON/report files are under this diagnostic directory, and the normal
main reproduction ATR/manifest are under build/play/v040-blocked. Combined
task evidence is under 2 MB. Worktree node_modules **13M** is retained.
Source exports, npm cache, archive, emulator source/binaries, profiling CSVs,
snapshots and variant builds were removed. No unrelated directory was removed.

`df -h /System/Volumes/Data` immediately before/after cleanup:
**926Gi total / 629Gi used / 272Gi available (70%)** →
**926Gi total / 629Gi used / 273Gi available (70%)**. At task start:
926Gi total / 617Gi used / 284Gi available (69%); whole-volume changes
are not attributed exclusively to this task.

Both owned process groups (npm tests 30566, native runner 42443) were stopped
through their execution sessions and verified absent; their known child
processes are absent too. No persistent server, browser or listening port was
started. Direct cross-session signalling was sandbox-denied; execution-session
interrupts successfully stopped the owned groups.
[Machine-readable cleanup record](cleanup.json).
