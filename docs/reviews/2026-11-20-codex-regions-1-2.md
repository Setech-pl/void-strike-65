Verdict: PASS with findings

# M7 regions 1–2 review

Reviewed `feat/m7-line` (`f3528cf`) through `feat/m7-region2` (`9f138fa`), including region 1 (`4bd67c2`), boss-mask hardening (`c9d8179`) and region 2. The reviewed build passed its normal gates. Owner smoke and the region 2 subtype decision are pending.

## Findings

### REV-M7-01 · Medium · A retail level can load another level’s authored route

Location [scripts/level-compiler.mjs:381](../../scripts/level-compiler.mjs#L381).

**Problem.** Source validation compares the JSON’s `level` to the source filename. It does not compare a dedicated `campaign-NN.json` to the destination ID. In a scratch compiler probe, assigning `campaign-04.json` to L5 compiled successfully, with 4 in the core and valid Breaker escort pairing. The build would stamp ID 5 in the image header and apply L5’s boss tier to L4’s route. Sequence and escort checks alone would accept the mix-up because these two routes use the same sector kinds and both bosses use one Interceptor.

**Suggested fix.** Require a dedicated campaign source’s filename, declared ID, and destination ID to agree. Keep explicit shared `level-NN.json` transforms for placeholders and debug routes. Assert the core ID against the image ID for all 12 retail images and add the L5/L4 swap as the rejection case.

### REV-M7-02 · Medium · W2 checks source order before campaign composition

Location [tests/level-one-waves.test.mjs:136](../../tests/level-one-waves.test.mjs#L136), [scripts/level-compiler.mjs:1301](../../scripts/level-compiler.mjs#L1301).

**Problem.** Adding `campaign-NN.json` to source discovery extends W2 to the new files. The test still compiles the raw sources. Campaign sector lists and templates can assemble a forbidden elite-to-swarm boundary while every file passes the raw check. A scratch edit of L7’s placeholder indices to `[0, 2, 3, 1, 4, "asteroid", 6]` passed level compilation, terminal-boss validation and escort pairing, and created this boundary at sectors 0→1. C1 holds over-cap carryover, and the owner explicitly retained W2 as a content rule alongside it.

**Suggested fix.** Check W2 on the resolved retail sectors as well as the standalone sources. Use the L7 mutation to prove the resolved check fails. Validate the three-Light retail cap in the same check if the owner extends it to later regions. The M3 pilot has its own four-Light budget.

### REV-M7-03 · Medium · Campaign boss validation accepts a missing BossDef, and debug compilation accepts a raw mask

Location [scripts/level-compiler.mjs:388](../../scripts/level-compiler.mjs#L388), [scripts/level-compiler.mjs:415](../../scripts/level-compiler.mjs#L415), [scripts/level-compiler.mjs:771](../../scripts/level-compiler.mjs#L771).

**Problem.** The new mechanic protections correctly validate named campaign-tier masks against the canonical boss table. Two older entry points still bypass that contract. Removing both `boss` and `bossDef` from a copy of L4 produces a terminal boss and passes escort pairing, but emits an empty BossDef, losing the tier, bonus and laser scalars. In standalone compilation, `bossDef.gunMask: 65535` packs unchanged even though the authoring guide reserves that field for the tier compiler. That value can turn every module off in boss practice, including mechanic switches and the last weapon.

**Suggested fix.** Require a BossDef on every resolved retail boss level. Reject an authored numeric `gunMask` at source ingress and pass the checked mask internally when compiling the selected boss. If the `--boss-variant` workflow changes module order, resolve mask names against the actual compiled variant table in the same step. Add rejection cases at the retail and standalone inputs. These host checks require no 6502 bytes.

### REV-M7-04 · Medium · The slot-F negative test depends on L7 still being a placeholder

Location [tests/m6-repair-dock.test.mjs:212](../../tests/m6-repair-dock.test.mjs#L212).

**Problem.** The L2 recipe-only case now correctly expects a read, and the test passes at this HEAD. The no-read case moved from L2 to a later placeholder as authored recipes landed and now hard-codes L7. Giving L7 a valid recipe will break this assertion even if slot F behaves correctly. Once every level has a recipe or a dock, shifting the level again loses the no-read coverage.

**Suggested fix.** Give the negative test a checked level fixture with both features absent, and keep a recipe-only case that asserts installation without arming the dock. Keep the L1 corruption case. Verify a real recipe transition separately at each new band boundary.

### REV-M7-05 · Low · The quiet peel can pin at the left edge

Location [assets/levels/campaign-04.json:221](../../assets/levels/campaign-04.json#L221), [assets/levels/campaign-06.json:281](../../assets/levels/campaign-06.json#L281), [docs/level-authoring.md:709](../level-authoring.md#L709).

**Problem.** A host replay of the runtime movement rules contradicts the “no pinned edge” claim. It starts the second, mirrored member at HPOS 120. For each of the four frame phases, the peel reaches HPOS 48 and rejects another two or three leftward moves before retiring. The blocked moves start at Y 210–216, so this is a late tail issue. The preview draws nominal starts for slots 0 and 1 and one frame phase. Later tracking waves can also converge on a moving player regardless of the mirror flag.

**Suggested fix.** A byte-neutral peel edit is to extend the third, straight `dy: 2` segment from 24 to 40 frames. The vertical path stays the same and the last steering segment starts 16 frames later. Check all reachable slot offsets, phase alignments and the last two live members in a real replay. Treat the browser preview as a single-member sketch.

### REV-M7-06 · Medium · Region 2 leaves the requested swarm-only subtype order

Location [assets/levels/campaign-04.json:362](../../assets/levels/campaign-04.json#L362), [assets/levels/campaign-05.json:415](../../assets/levels/campaign-05.json#L415), [assets/levels/campaign-06.json:437](../../assets/levels/campaign-06.json#L437), [docs/plans/m7-content.md:440](../plans/m7-content.md#L440).

**Problem.** The checked-in 2026-11-19 owner amendment says three **SPACE** sectors before capital, and the sequence test deliberately treats both swarms and elites as SPACE. On that reading, `S S E C S A B` complies. The owner’s swarm-specific `S S S C S A B` cited in the review brief would require a content change or a sign-off. W2 required fixing the earlier elite→swarm seam. It does not require keeping the elite encounter.

**Suggested fix.** Ask Marcin to ratify the elite immediately before capital after smoke. It preserves Raider and Bomber variety, uses the existing capital drain, and keeps the post-capital recovery swarm. If the four swarm slots are mandatory, replace the elite with a distinct Light-only sector and remeasure all three difficulties. `S S S C E A B` would move the Heavy pressure into the recovery slot and would still require owner approval.

### REV-M7-07 · Medium · The reduced timeline probe can silently test L1 for a later campaign start

Location [scripts/sio-fixture.mjs:164](../../scripts/sio-fixture.mjs#L164), [scripts/level-timeline.mjs:137](../../scripts/level-timeline.mjs#L137).

**Problem.** `captureTimeline` installs checked L2 through a helper that reads `manifest.sectorReader.levels[0].id`. With `--campaign-start=4`, the manifest start ID is 4 and the first disk directory entry is still 1. A targeted L4 sector-1 probe therefore measured the L1 elite and recorded zero Lights. After making the scratch fixture load level 4 explicitly, the same probe admitted all 19 Lights. The native Atari800 replay uses the campaign start path correctly. VS65-30’s archived wrapper takes a build directory without checking the loaded ID, so its earlier reduced-loop evidence needs a fixture binding to support the per-level claims.

**Suggested fix.** Select the requested level explicitly and assert the loaded header/core IDs before the reduced loop. Keep the L1 reference route as an explicit opt-in. Add a direct later campaign-start test that pins sector kind and Light admissions. Apply the same fixture identity check before accepting no-kill timing for regions 3–4.

## Content and runtime checks

| Level | Resolved sequence | Boss and tier | Waves / distinct paths | Swarm ceiling |
| --- | --- | --- | --- | --- |
| 1 | E E C S B | Breaker 1 | 8 / 3 | 3 |
| 2 | A S E C S B | Citadel 1 | 12 / 7 | 3 |
| 3 | S E C S B | Spine 1 | 15 / 8 | 3 |
| 4 | S S E C S A B | Bastion 1 | 16 / 6 | 3 |
| 5 | S S E C S A B | Breaker 2 | 18 / 7 | 3 |
| 6 | S S E C S A B | Citadel 2 | 19 / 8 | 3 |

Here S is a swarm and E is an elite SPACE sector. L1’s teaching encounters and dock stay with the 480-row capital, and the compiler’s L1 CPU reference image is byte-identical to the base. L2 keeps its opening asteroid tutorial. All six levels have 480-row capitals and exactly one terminal boss, with no Heavy in a swarm and one count-1 Interceptor wave for the actual rotating boss. All four boss tables currently arm that wave after the first weapon kill. All six resolved routes satisfy W2. L4–L6 use the existing late-asteroid path, including the occupied-P3 guard, with three score records each.

The slot-D loop reaches module zero by incrementing the reset loop’s final X of `$FF`. It checks HP before reading the uninitialized kind of a masked module. The existing gone-look and exposure paths already test HP or consume a live module selection. The name-based mask check protects the Citadel gravity switches, Spine generators, Bastion rail-slide triggers and hangar controls. Bastion’s two rear guns remain legal tier-1 masks. The build passed the footprint gate with slot D at 1,791/1,792 B, up 3 B. Slot C is 2,045/2,048 B and slot E 575/576 B. The guard adds up to approximately 96 install cycles for 16 live module checks and executes only at install.

## PAL and regions 3–4

| Route | Maximum wall cycles | Above 31,500 | Margin to 32,568 |
| --- | ---: | ---: | ---: |
| L4 NORMAL, rerun in review | 31,796 | 4 | 772 |
| L5 NORMAL, VS65-30 | 31,734 | 2 | 834 |
| L6 NORMAL, VS65-30 | 31,627 | 1 | 941 |
| Spread NORMAL, VS65-30 | 30,806 | 0 | 1,762 |
| Capital-960 brake, VS65-30 | 31,166 | 0 | 1,402 |

The L4 rerun replicated all 7,465 measured frames and showed no fence miss or reported VBI/DLI anomaly. All four over-target frames had three Interceptors, five enemy shots and four player shots, with the pickup slot idle. The worst also had four active effects. Overages came from both the second swarm (sector 1) and the post-capital swarm (sector 4). A quiet first segment still helps the earlier pickup overlap seen in VS65-30. The remaining workload calls for shaping the hot Interceptors’ fire rather than shortening the sector or changing the pickup policy.

**Measured content trial.** In a scratch copy, adding `"fire": "column"` to L4’s hook-climb and switchback waves in sector 1 and sentry-hold and yo-yo waves in sector 4 changed exactly four WaveDef flag bytes. The same NORMAL replay peaked at **31,536 cycles** (−260), with one frame over target (−3), zero fence misses and no reported VBI/DLI anomaly. It reached summary in 7,289 frames. The remaining peak was in the second swarm at sector row 336 with the shot pools full. With the reduced probe bound to L4 explicitly, both trial swarms admitted 19/19 Lights and kept a peak of three on E/N/H.

**Suggested follow-up.** Use column fire selectively where that behavior suits the wave. To pursue the last 36 cycles on L4, shorten a firing window or clear `0x10` during one switchback segment, then rerun the same replay and E/H. These content edits cost zero guest bytes and preserve the flight path. Profile L5’s post-capital overage and L6’s second-swarm overage in their own replays. Limiting a measured swarm to two Lights is another one-field option, with less on-screen pressure and potentially slower admissions. The recorded target is advisory, so retain the current content if the lower shot pressure plays worse.

**Later regions.** Preserve the quiet post-capital opening and measure the handoff with a live pickup, rolling debris or effects, and a saturated shot pool. Profile Heavy escorts in their own encounters. L3 and L6 already use all eight path records. L6 has one free WaveDef. A 20-wave budget includes the boss escort, and the 36-B replacement recipe is a fixed slot distinct from the 42-B span block. Keep the owner’s 704/768/832/864/912/960-row progression, check actual substitute silhouettes and the seven-span ceiling, and repeat the native clearance checks. Confirm 6→7, 9→10 and L12→finale on the actual authored images. VS65-28’s four-Light trial on L3 hit 32,280 cycles, 288 under the hard gate. Keep three as the default until a specific later composition demonstrates headroom.

## Regression evidence

- Normal builds at both refs passed the computed gates with 101 + 111 = 212 occupied boot sectors and 2,048 B per level image. The build’s reference replay stayed at 17,939 DMA-off CPU cycles. The reviewed normal ATR reproduced VS65-30’s SHA-256 `ddd6e4da3ecfe8279c8d47c2a253aef417ea2229a8005c51fbb38c9cc75c98e6`. Release trace evidence remains pending.
- Against `f3528cf`, the current focused tests rejected two real baseline behaviors. The compiler accepted `spire-l` where the test expected a gravity-well diagnostic. The seeded stale-emitter test observed stores at `$20A4/$20B0/$20C0/$20C4` outside slot D’s owned state. Both passed at `9f138fa`. The compiler test stops at its first baseline error. Independent probes confirmed that the base accepted both spires and rail-slide triggers. It already rejected field generators as armour, and the new diagnostic identifies the force-field dependency. The same-RAM test passed both builds and adds lifecycle coverage. A future test can seed the second install or add a higher-tier→masked-tier case.
- Current `boss-rotation-tiers` passed 9/9, including all twelve bosses through the defeatability harness. The W2 test passed its eight sources plus parent. Applying its predicate to the pre-`f6e4480` L4–L6 content reproduces the forbidden boundary on each level. The L1 packed-image test and checked dock SIO test passed individually. Their edits follow the new authored paths and recipe usage.
- VS65-30’s saved batch log hashes match the handoff. Its completed tests show the same two assertion failures as the supplied `f3528cf` log, `boss-order-scale.test.mjs:86` and `level-one-waves.test.mjs:223`. One Spine VOID LANCE test was cancelled at 595 seconds. This supports the observed A2/B0/C0 comparison for completed checks. A complete exact-HEAD full-suite result remains open. No full suite, release trace or hardware smoke was run in this review.

Marcin, najcięższa powtórzona ramka L4 ma 31 796 cykli przy limicie 32 568, a próbna zmiana trybu ognia obniżyła ją do 31 536. Rekomenduję zachować elitę tuż przed kapitałem po Twojej akceptacji, bo utrzymuje urozmaicenie i respektuje W2. Przed tworzeniem kolejnych poziomów warto sprawdzać W2 na złożonych trasach, przypiąć źródła kampanii do numerów poziomów i poprawić próbnik, który przy starcie od L4 potrafi zmierzyć L1. Dwa testy masek faktycznie wykrywają błędy na bazie. Akceptacja gry na sprzęcie pozostaje po Twojej stronie.
