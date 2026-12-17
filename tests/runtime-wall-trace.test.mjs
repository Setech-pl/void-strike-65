import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const report = JSON.parse(fs.readFileSync(
  path.join(root, "docs", "runtime-wall-trace.json"), "utf8"));
const manifest = JSON.parse(fs.readFileSync(path.join(root, "build", "manifest.json"), "utf8"));
const bootDeadline = JSON.parse(fs.readFileSync(
  path.join(root, "docs", "boot-deadline-baseline.json"), "utf8"));
// 12d35c1 / §BR: historical evidence remains testable, but pending normal builds
// must not copy its measured values into the current manifest.
const pendingEvidence = manifest.runtimeEvidence.status === "normal-awaiting-trace";
// Fixed observation budgets; exclude each checked boss-read transaction.
const integrityBudgets = new Map([
  ["memory-integrity-atr-2-evasive-fire4", 4000],
  ["memory-integrity-atr-2-hunt-fire5", 4900],
  ["memory-integrity-atr-2-hunt-fire6", 5000],
  ["memory-integrity-atr-2-hunt-fire7", 4000],
  ["memory-integrity-atr-0-hunt-fire5", 5100],
]);
const integrityFramesFor = (id) => integrityBudgets.get(id) -
  report.coverage.boss_entry_hud.sessions.filter((session) => session === id).length;
const expectedIntegrityFrames = () => [...integrityBudgets.keys()]
  .reduce((sum, id) => sum + integrityFramesFor(id), 0);

function currentMeasurement(value) {
  if (!pendingEvidence) return value;
  assert.equal(manifest.runtimeEvidence.phase, "normal");
  assert.equal(manifest.runtimeEvidence.reportSha256, null);
  assert.equal(manifest.runtimeTiming.wallTrace, null);
  assert.match(manifest.runtimeEvidence.warning, /release build will fail/);
  return null;
}
const observerSource = fs.readFileSync(
  path.join(root, "scripts", "atari800-wall-trace.h"), "utf8");
const traceGeneratorSource = fs.readFileSync(
  path.join(root, "scripts", "runtime-wall-trace.mjs"), "utf8");

test("observer preparation replaces stale Raider instrumentation with current bindings", () => {
  assert.doesNotMatch(observerSource, /DFTRACE_PC_RAIDER_UPDATE_START|dftrace_pc_raider/);
  assert.match(observerSource, /DFTRACE_PC_INTERCEPTOR_UPDATE_START/);
  assert.match(traceGeneratorSource,
    /DFTRACE_PC_INTERCEPTOR_UPDATE_START: "profile_interceptor_projectile_update_begin"/);
  assert.match(traceGeneratorSource,
    /replace\(\/\^#include "darkfighter_trace\\\.h"/);
  assert.match(traceGeneratorSource, /--trace-preflight-only/);
});

test("wall trace uses the unambiguous current coverage schema", () => {
  assert.equal(report.schema_version, 2);
});

test("wall-trace frontend driver can select non-default difficulty through OPTIONS", () => {
  const gate = observerSource.slice(
    observerSource.indexOf("BOOT_STAGE2 deliberately overlays"),
    observerSource.indexOf("if (dftrace_dli_integrity_enabled"),
  );
  assert.match(gate, /dftrace_game_state\] == 1u/);
  assert.match(gate, /dftrace_game_state\] == 2u/);
  assert.match(gate, /dftrace_game_state\] == 7u/);
  assert.match(gate, /dftrace_set_frontend_input\(\)/);
});

test("wall trace keeps CPU comparison, measured wall time and additive estimate distinct", () => {
  const values = report.semantics;
  assert.equal(values.cpu_comparison_headroom,
    report.gate.pal_frame_cycles - values.cpu_cycles_dma_off);
  assert.equal(values.measured_physical_headroom,
    report.gate.pal_frame_cycles - values.measured_wall_cycles_dma_on);
  assert.equal(report.gate.measured_wall_cycles_dma_on,
    values.measured_wall_cycles_dma_on);
  // Owner decision 2026-09-21. This used to compare the timing conjunction to
  // gate.passed, which is only true while NO behavioural clause fails; the
  // timing-and-DLI half is published separately for exactly this reason. The
  // timing terms are a necessary condition of that half, and gate.passed keeps
  // its meaning: both halves, together.
  if (report.gate.timing_and_dli_passed) {
    assert.ok(values.measured_wall_cycles_dma_on <= report.gate.maximum_wall_cycles);
    // Item 5 (chore/evidence-integrity): these three counters derive from
    // Atari800_nframes and cannot see a fence overrun (scripts/pal-timing-
    // audit.mjs header), so 0 here does not prove the frame budget; the PAL
    // audit does, over a non-empty replay set, bound into
    // timing_and_dli_passed (AUD-06).
    assert.equal(report.gate.deadline_overrun_frames, 0);
    assert.equal(report.gate.missed_frames, 0);
    assert.equal(report.gate.extra_vbi_boundaries, 0);
  }
  assert.equal(report.gate.passed, report.gate.behavioural_clause_failure_count === 0 &&
    report.gate.timing_and_dli_passed);
  assert.notEqual(values.estimated_additive_cycles, values.measured_wall_cycles_dma_on);
});

test("wall trace is artifact-bound and adds no guest timing work", () => {
  assert.equal(report.evidence.status, "complete");
  assert.equal(report.evidence.partial, false);
  assert.equal(report.evidence.required_sessions, report.evidence.completed_sessions);
  for (const name of ["void-strike-65-boot.bin", "void-strike-65.atr"]) {
    if (pendingEvidence && manifest.runtimeEvidence.staleFiles.includes(name)) {
      assert.notEqual(report.artifacts[name].sha256, manifest.artifacts[name].sha256,
        "the stale-file entry must identify an actual binding mismatch");
      assert.equal(manifest.runtimeEvidence.reportPath, null);
      assert.equal(manifest.runtimeTiming.wallTrace, null);
    } else {
    assert.deepEqual(report.artifacts[name], {
      path: `dist/${name}`,
      bytes: manifest.artifacts[name].bytes,
      sha256: manifest.artifacts[name].sha256,
    })
    };
  }
  assert.equal(report.artifact.sha256, report.artifacts["void-strike-65.atr"].sha256);
  assert.equal(report.instrumentation.start_label, "main_loop_option_poll");
  assert.equal(report.instrumentation.end_label, "main_loop");
  assert.equal(report.instrumentation.guest_instructions_added, 0);
  assert.equal(report.instrumentation.guest_cycles_added, 0);
  assert.equal(report.instrumentation.logging_during_measured_path, false);
  assert.equal(report.instrumentation.production_dma_ctl, 0x3e);
  assert.equal(report.instrumentation.production_nmi_en, 0x80);
});

test("real Atari800 ATR cold boots reach visible gameplay inside the boot horizon", () => {
  const smoke = report.boot_smoke;
  assert.equal(smoke.emulator, "Atari800 7.1.2 PAL/XL");
  // The horizon must stay above the owner's 3,000-frame (60 s PAL) ceiling,
  // or a slow-but-legal boot is unobservable and the gate is nominal only.
  assert.equal(smoke.menu_snapshot_frame, 3050);
  // VS65-159 extended the gameplay proof to cover the campaign's START GAME
  // reads and its summary delay, including the forced-restore smoke case.
  assert.equal(smoke.gameplay_snapshot_frame, 3500);
  assert.ok(smoke.deadline.absolute_ceiling_frames < smoke.menu_snapshot_frame);
  assert.equal(smoke.frames_observed, smoke.gameplay_snapshot_frame);
  assert.equal(smoke.duration_seconds_pal, smoke.gameplay_snapshot_frame / 50);
  assert.equal(smoke.guest_instrumentation_bytes, 0);
  assert.equal(smoke.cold_ram_range, "$8000-$9FFF");
  const bootMatrix = [["ATR", 0xa5], ["ATR", 0x5a]];
  const bootStates = [...new Set(smoke.sessions.map(({ basic_enabled }) =>
    basic_enabled === true))];
  assert.deepEqual(bootStates, [false, true]);
  for (const basicEnabled of bootStates) {
    assert.deepEqual(smoke.sessions
      .filter(({ basic_enabled }) => (basic_enabled === true) === basicEnabled)
      .map(({ medium, cold_ram_fill }) => [medium, cold_ram_fill]), bootMatrix);
  }
  assert.equal(smoke.sessions.length, bootMatrix.length * bootStates.length);
  for (const session of smoke.sessions) {
    assert.equal(session.passed, true);
    // Re-based 2026-09-20 in the shape of owner decision 22. The two loader
    // snapshots used to be pinned at frames 250 and 300; the loader raster
    // arrives at `start + stage-2 decode`, so that pair tracked the transport
    // and frame 300 sat 3 frames above the measured ATR milestone. Both points
    // are now taken relative to the measured milestone, which also means both
    // are inside the loader hold on both media — the old frame-250 snapshot
    // fell before the ATR raster and its countdown check was skipped there.
    const { offset_frames: offset, span_frames: span } = smoke.loader_observation;
    const loaderNearFrame = session.milestones.loader + offset;
    const loaderFarFrame = loaderNearFrame + span;
    assert.deepEqual(session.snapshots.map(({ frame }) => frame),
      [1, loaderNearFrame, loaderFarFrame,
        smoke.menu_snapshot_frame, smoke.gameplay_snapshot_frame]);
    assert.ok(offset + span < smoke.loader_observation.loader_hold_frames);
    const byFrame = new Map(session.snapshots.map((snapshot) => [snapshot.frame, snapshot]));
    const loaderNear = byFrame.get(loaderNearFrame);
    const loaderFar = byFrame.get(loaderFarFrame);
    for (const snapshot of [loaderNear, loaderFar]) {
      assert.deepEqual([snapshot.game_state, snapshot.dma_ctl, snapshot.nmi_en,
        snapshot.charset_address, snapshot.vdslst],
      [0, 0x22, 0x80, 0xe000, smoke.expected_addresses.loader_dli]);
    }
    assert.ok(loaderFar.loader_timer > 0);
    assert.equal(loaderNear.loader_timer - loaderFar.loader_timer, span);
    const menuSnapshot = byFrame.get(smoke.menu_snapshot_frame);
    const gameplaySnapshot = byFrame.get(smoke.gameplay_snapshot_frame);
    assert.deepEqual([
      menuSnapshot.loader_timer,
      menuSnapshot.game_state,
      menuSnapshot.dlist,
      menuSnapshot.charset_address,
      menuSnapshot.dma_ctl,
      menuSnapshot.nmi_en,
    ], [0, 1, smoke.expected_addresses.main_menu_dlist, 0x4800, 0x22, 0x80]);
    assert.deepEqual([
      gameplaySnapshot.game_state,
      gameplaySnapshot.charset_address,
      gameplaySnapshot.dma_ctl,
      gameplaySnapshot.nmi_en,
      gameplaySnapshot.vdslst,
    ], [6, 0x5000, 0x3e, 0x80, smoke.expected_addresses.gameplay_dli]);
    assert.ok(session.milestones.start < session.milestones.loader);
    assert.ok(session.milestones.loader < session.milestones.menu);
    assert.ok(session.milestones.menu <= session.milestones.frontend_poll);
    assert.ok(session.milestones.frontend_poll < session.milestones.gameplay_init);
    assert.ok(session.milestones.gameplay_init <= session.milestones.main_loop);
    assert.ok(session.milestones.main_loop < smoke.gameplay_snapshot_frame);
    // Owner decision 22: an absolute ceiling plus a committed baseline delta,
    // not the old `190 + 2 x transport sectors` identity.
    const deadline = session.boot_deadline;
    assert.equal(deadline.menu_frame, session.milestones.menu);
    assert.equal(deadline.baseline_frames,
      smoke.deadline.baseline[`${deadline.medium.toLowerCase()}_menu_frames`]);
    assert.equal(deadline.delta_frames, deadline.menu_frame - deadline.baseline_frames);
    assert.ok(deadline.menu_frame <= smoke.deadline.absolute_ceiling_frames);
    assert.ok(deadline.frontend_poll_frame <= bootDeadline.frontend_poll_ceiling_frames);
    assert.ok(deadline.delta_frames <= smoke.deadline.delta_fail_frames);
    assert.equal(deadline.warned, deadline.delta_frames > smoke.deadline.delta_warn_frames);
    // The loader milestone now carries the same two numbers instead of being
    // gated by accident through a hard-coded observation frame.
    assert.equal(deadline.loader_frame, session.milestones.loader);
    assert.equal(deadline.loader_baseline_frames,
      smoke.deadline.baseline[`${deadline.medium.toLowerCase()}_loader_frames`]);
    assert.equal(deadline.loader_delta_frames,
      deadline.loader_frame - deadline.loader_baseline_frames);
    assert.ok(deadline.loader_frame <= smoke.deadline.absolute_ceiling_frames);
    assert.ok(deadline.loader_delta_frames <= smoke.deadline.delta_fail_frames);
    assert.equal(deadline.loader_warned,
      deadline.loader_delta_frames > smoke.deadline.delta_warn_frames);
    assert.deepEqual(deadline.loader_observation_frames, [loaderNearFrame, loaderFarFrame]);
    assert.equal(session.screenshots.length, 5);
    assert.ok(session.screenshots.every(({ bytes, sha256 }) =>
      bytes > 0 && /^[0-9a-f]{64}$/.test(sha256)));
  }
  assert.deepEqual([...new Set(smoke.sessions.map(({ medium }) => medium))], ["ATR"]);
  assert.equal(new Set(smoke.sessions.map(({ artifact }) => artifact.sha256)).size, 1);
  assert.equal(smoke.passed, true);
});

test("wall trace covers legal short replays and long ATR integrity runs", () => {
  assert.equal(report.replay.baseline_measured_frames, 9_040);
  assert.equal(report.replay.targeted_measured_frames, 920);
  assert.equal(report.replay.parallax_cadence_measured_frames, 1_200);
  assert.equal(report.replay.fighter_flash_measured_frames, 1_600);
  // RE-POINTED 2026-10-07 (M5b-S4b.4, owner decision W1): the debris-effects
  // replay now reaches the boss inside its 5,000 frames; the boss-entry frame
  // is emitted and set aside as a transition (M5b-S3 correction 10).
  // RE-POINTED (feat/sector-flow, the owner's chained Light wave of
  // 2026-10-08): the sweep bot at fire 4 loses its first game in the swarm's
  // third wave (game over at frame 2,406, MEASURED) and restarts twice, so the
  // replay no longer reaches the boss inside 5,000 frames and sets no entry
  // frame aside. Its debris clauses passed with their subjects; the boss is
  // covered by the director-complete, slot-e and integrity replays.
  // RE-POINTED (feat/interceptor-standoff, owner approval of 2026-10-11): with
  // the Interceptor's standoff the fire-4 sweep bot reaches and beats the boss
  // inside 5,000 frames again; its boss-entry frame is set aside (MEASURED,
  // 4,999).
  // RE-POINTED (feat/interceptor-armour, owner answer H3 of 2026-10-12): with
  // three-hit Interceptors the fire-4 sweep bot (lives not held) loses its
  // last life before the boss (game over at frame 4,141, MEASURED) and sets no
  // boss-entry frame aside: 5,000. Its debris clauses pass with their
  // subjects; the boss is covered by the director-complete, slot-e,
  // integrity, laser-contact and edge-guard replays.
  // RE-PINNED (fix/interceptor-speed, owner approval of 2026-10-14): with
  // Interceptors a shot can catch, the HARD fire-4 sweep bot shoots them down
  // and reaches the boss again (debris-effects-2-sweep-fire4, boss entry at
  // frame 3,169, MEASURED); its boss-entry frame is set aside: 4,999.
  // RE-COUNTED (fix/audit-m5, audit addendum M3): the figure counts measured
  // gameplay rows, not debris events or host frames - the replay's 5,000 CSV
  // rows minus its one boss_entry row (scripts/runtime-wall-trace.mjs sets
  // entry rows aside however many host frames they span). The entry row moves
  // with the bot's run (frame 2,808 at fix/audit-m5, MEASURED; the 3,169 above
  // is historical); the count does not.
  assert.equal(report.replay.debris_effects_measured_frames, 4_999);
  // RE-POINTED 2026-10-03 (M5a-S2): the director-complete replays end at the
  // level-end summary inside their 10,500-frame budgets (they used to fly on
  // in the terminal COMPLETE), and each records that summary.
  const directorSessions = report.replay.sessions
    .filter((session) => session.kind === "director-level-complete");
  assert.equal(directorSessions.length, 3);
  assert.equal(report.replay.director_completion_measured_frames,
    directorSessions.reduce((sum, session) => sum + session.measured_frames, 0));
  // RE-POINTED 2026-10-04 (M5b-S3, class (a)): level 1 now ends in its boss,
  // so these replays fight it and their budget is 15,000 frames
  // (DIRECTOR_COMPLETION_FRAMES in scripts/runtime-wall-trace.mjs); each must
  // still reach its level-end summary inside it.
  for (const session of directorSessions) {
    assert.ok(session.measured_frames <= 15_000 &&
      session.level_summary?.level_end_summary !== undefined, session.id);
  }
  // RE-POINTED 2026-10-07 (M5b-S4b.4, owner decision W1): four integrity
  // replays (hunt fire 7 joined, class (a)); the three hunt replays reach the
  // boss and set its entry frame aside.
  // RE-POINTED (fix/smoke-2026-10-07 P2, class (a)): five integrity replays
  // (memory-integrity-atr-0-hunt-fire5 joined to keep the booster-cycle
  // clause's >= 10), and all five now reach the boss and set its entry frame
  // aside: 5 x 3,999.
  // RE-POINTED (data/w2-lights, the planned data change): the boss is 408 rows
  // later (the swarm and elite (a)/(b)), so inside their unchanged 4,000-frame
  // budgets only HARD's hunt replays at fire delays 5 and 6 reach it (boss
  // entry 3,574); the evasive one, HARD's hunt at 7 and EASY's hunt at 5 end
  // before it: 2 x 3,999 + 3 x 4,000. The integrity clauses are unchanged (the
  // booster cycles, the pause, the DLI phase - next test); the boss itself is
  // covered by the director-complete, slot-e and debris-effects replays.
  // RE-POINTED (chore/evidence-integrity, item 7, class (a)): the budgets grow
  // so three of the five reach the boss again (scripts/runtime-wall-trace.mjs
  // MEMORY_INTEGRITY_FRAMES_*): HARD hunt 5 4,700 and hunt 6 4,821, EASY hunt 5
  // 5,100, each with its entry set aside; evasive 4 and hunt 7 lose every life
  // before the boss and keep 4,000: 4,000 + 4,699 + 4,820 + 4,000 + 5,099.
  // RE-POINTED (feat/sector-flow, class (a), docs/plans/sector-flow.md §2.7):
  // the budgets re-derived on the sector-flow build - HARD hunt 5 4,900, hunt 6
  // 5,000, EASY hunt 5 5,100, all three reaching the lasers; evasive 4 and hunt
  // 7 still never reach the boss and keep 4,000:
  // 4,000 + 4,899 + 4,999 + 4,000 + 5,099.
  // RE-POINTED (feat/interceptor-standoff, owner approval of 2026-10-11): hunt
  // 7 now reaches the boss and sets its entry aside (the next test):
  // 4,000 + 4,899 + 4,999 + 3,999 + 5,099.
  assert.equal(report.replay.memory_integrity_measured_frames, expectedIntegrityFrames());
  assert.equal(report.replay.engine_startup_measured_frames, 1_800);
  assert.equal(report.replay.sessions
    .filter((session) => session.kind === "baseline-9040")
    .reduce((sum, session) => sum + session.measured_frames, 0), 9_040);
  assert.equal(report.replay.sessions
    .filter((session) => session.kind === "targeted-heavy-coincidence")
    .reduce((sum, session) => sum + session.measured_frames, 0), 920);
  assert.equal(report.replay.sessions
    .filter((session) => session.kind === "parallax-cadence")
    .reduce((sum, session) => sum + session.measured_frames, 0), 1_200);
  const integrity = report.replay.sessions
    .filter((session) => session.kind === "memory-integrity-160s");
  assert.deepEqual(integrity.map(({ id }) => id), [...integrityBudgets.keys()]);
  assert.deepEqual(integrity.map(({ medium, policy, measured_frames }) =>
    [medium, policy, measured_frames]), [
    // RE-POINTED (fix/smoke-2026-10-07 P2): the evasive replay now reaches the
    // boss too (frame 2,740, after the shorter post-capital waves) and sets its
    // entry frame aside; EASY's hunt at delay 5 joined (class (a)).
    // RE-POINTED (data/w2-lights): as above, only hunt 5 and 6 reach the boss.
    // RE-POINTED (chore/evidence-integrity, item 7): the budgets above.
    // RE-POINTED (feat/sector-flow): the re-derived budgets above.
    // RE-POINTED (feat/interceptor-standoff): hunt 7 reaches the boss (above).
    ...[...integrityBudgets.keys()].map((id) =>
      ["ATR", id.includes("evasive") ? "evasive" : "hunt", integrityFramesFor(id)]),
  ]);
  assert.equal(report.replay.sessions
    .filter((session) => session.kind === "fighter-flash-coverage")
    .reduce((sum, session) => sum + session.measured_frames, 0), 1_600);
  assert.equal(report.replay.sessions
    .filter((session) => session.kind === "debris-effects-coverage")
    // RE-POINTED (feat/sector-flow): no boss entry inside the budget any more
    // (the reason is at debris_effects_measured_frames above).
    // RE-POINTED (feat/interceptor-standoff): the boss entry is back (above).
    // RE-POINTED (feat/interceptor-armour): gone again (above), 5,000.
    // RE-PINNED (fix/interceptor-speed): back again (above), 4,999.
    .reduce((sum, session) => sum + session.measured_frames, 0), 4_999);
  assert.equal(report.ten_heaviest_frames_in_9040_replay.length, 10);
  assert.equal(report.five_heaviest_frames.length, 5);
  assert.equal(report.five_heaviest_frames_scope, "all measured legal runtime replays");
  assert.equal(report.five_heaviest_frames[0].wall_cycles,
    report.gate.measured_wall_cycles_dma_on);
  assert.equal(report.replay.targeted_heaviest.frame,
    report.replay.targeted_reference_heaviest.frame);
  assert.equal(report.replay.targeted_heaviest.wall_cycles,
    report.replay.targeted_reference_heaviest.wall_cycles);
  assert.deepEqual(report.replay.targeted_heaviest.start,
    report.replay.targeted_reference_heaviest.start);
  assert.deepEqual(report.replay.targeted_heaviest.end,
    report.replay.targeted_reference_heaviest.end);
  assert.deepEqual(report.replay.targeted_heaviest.state,
    report.replay.targeted_reference_heaviest.state);
});

// Owner decision 2026-09-21. This test used to pin the exact frames 7445 /
// 7446 / 7447 / 10499. Those are DATA about one build -- they move whenever the
// replay does, for reasons that have nothing to do with the Director, and
// re-pinning them after every regeneration is how the evidence went stale in
// the first place. What the gate actually owns is the RELATION, asserted here
// on all three difficulties. The exact frames stay in
// docs/runtime-wall-trace.json as evidence, and are printed by any failure.
//
// Owner decision 9, 2026-09-28: the relation is re-pointed with the clause in
// scripts/runtime-wall-trace.mjs (alternative 1 of
// docs/diagnostics/boss-handoff-clause-2026-09-28.md). Step 2 retired the phase
// machine that dispatched BOSS_HANDOFF, so the anchor is the mechanism that
// ends a level now: the LAST SECTOR's row clock. DRAIN follows it on the very
// next frame, COMPLETE on the frame after that, and COMPLETE is terminal.
// RE-POINTED 2026-10-04 (M5b-S3, class (a)): level 1's last sector is now its
// BOSS, so the level no longer ends on the row clock with a forced DRAIN and a
// terminal COMPLETE (nothing raises FLAG_COMPLETE any more): it ends at the
// boss's death, through the chain, on the level-end summary. The relations
// are kept on that mechanism: the row clock enters the last sector, the
// drained entry happens there once, the boss's phases follow in order and
// never go back, and the end is terminal.
// data/w2-lights (docs/plans/w2-lights.md §5, owner answers Q3 and addition 2
// of 2026-10-08): over every measured legal replay, L1 a live Interceptor
// Light, L2 two or more Lights live at once, L3 no Heavy live in a swarm
// sector, L4 never more than one live Light in an elite sector, L5 a variant
// (a) formation flies with its Interceptor - each with a non-empty subject.
test("PAL replays carry the Light archetypes: L1-L5 held, every subject non-empty", () => {
  const evidence = report.coverage.light_archetypes;
  assert.ok(evidence, "the evidence has no coverage.light_archetypes");
  assert.equal(evidence.held, true, (evidence.failures ?? []).join("; "));
  for (const id of ["L1", "L2", "L3", "L4", "L5"]) {
    const clause = evidence.clauses[id];
    assert.ok(clause && clause.held === true, `${id} did not hold`);
    assert.ok(Number.isInteger(clause.subject) && clause.subject > 0, `${id}'s subject is empty`);
  }
  assert.ok(evidence.clauses.L1.frames > 0 && evidence.clauses.L2.frames > 0 && evidence.clauses.L5.frames > 0);
  assert.equal(evidence.clauses.L3.violations, 0);
  assert.equal(evidence.clauses.L4.violations, 0);
  assert.ok(evidence.maximum_live_lights >= 2 && evidence.maximum_live_lights <= 3,
    `maximum live Lights ${evidence.maximum_live_lights}`);
});

// feat/boss-art (the owner's variant B, decision AV; docs/plans/boss-art.md):
// the row-switch clause's record. Every replay that reached the boss showed,
// in every band frame, exactly its region's row switches (manifest
// boss.regions[].rowSwitches), each landing on its row's first line with its
// two colour stores done by the measured cycle. The campaign escort replay
// checks consecutive installs on the release ATR.
test("each installed boss uses its campaign region's row-palette switches on time", () => {
  const evidence = report.coverage.boss_row_switches;
  assert.ok(evidence, "the evidence has no coverage.boss_row_switches");
  assert.equal(evidence.landing_max_cycle_bound, 14);
  assert.ok(evidence.sessions.length > 0, "no replay reached the boss");
  const expected = manifest.boss.regions.map((region) => region.rowSwitches);
  for (const session of evidence.sessions) {
    const level = manifest.campaign.levels.find(({ id }) => id === session.level);
    assert.equal(session.region, level?.bossRun, `${session.session}: level ${session.level}`);
    assert.deepEqual(session.switches, expected[session.region - 1], `${session.session}: region ${session.region}`);
    assert.ok(session.frames > 0, `${session.session}: no band frame`);
    assert.ok(Number.isInteger(session.cut_frames), `${session.session}: no count of frames cut before the band's end`);
    assert.ok(session.landing_max_cycle <= evidence.landing_max_cycle_bound,
      `${session.session}: the stores were done at cycle ${session.landing_max_cycle}`);
  }
  assert.ok(evidence.sessions.some((session) => session.region === 1 && session.switches.length === 2),
    "no replay met region 1's two switches");
  assert.deepEqual(evidence.sessions.filter(({ session }) => session === "campaign-escort-level-3")
    .map(({ level }) => level), [1, 2]);
});

// RE-POINTED M5b-S4a-i (plan §5.13.7, class (a)): the layered engine has no
// core phase - fight, chain at the last weapon's death, hold - and every boss
// row shows one of those states (S3's retired core state 2 never).
test("PAL replay ends the level in its boss: drained entry, fight, chain, hold, terminal", () => {
  const evidence = report.coverage.director_level_complete;
  const sessions = evidence.natural_difficulty_sessions;
  assert.equal(evidence.observed, true);
  assert.deepEqual(sessions.map(({ difficulty }) => difficulty), [0, 1, 2],
    "all three natural difficulties must contribute a completion");
  const headline = sessions.find(({ session }) => session === evidence.session);
  assert.ok(headline, `headline session ${evidence.session} is not among the measured sessions`);
  for (const key of ["boss_sector", "boss_entry_frame", "boss_entry_host_frames",
    "boss_engaged_frame", "boss_defeated_frame", "boss_hold_frame",
    "boss_terminal_through_frame"])
    assert.equal(evidence[key], headline[key], `headline ${key} disagrees with ${headline.session}`);

  for (const entry of sessions) {
    const where = `${entry.session} (sector ${entry.boss_sector} entered ` +
      `${entry.boss_sector_entered_frame}, entry ${entry.boss_entry_frame}, engaged ` +
      `${entry.boss_engaged_frame}, chain ${entry.boss_defeated_frame}, hold ` +
      `${entry.boss_hold_frame}, last ` +
      `${entry.last_measured_frame})`;
    // The level ends in its last sector, which is its boss: read back from the
    // record the clause measured it in, not pinned.
    assert.ok(Number.isInteger(entry.boss_sector) && entry.boss_sector > 0, `${where}: no boss sector`);
    assert.ok(entry.boss_sector_entered_frame < entry.boss_entry_frame,
      `${where}: the entry must wait in the boss sector for the drain`);
    assert.equal(entry.boss_engaged_frame, entry.boss_entry_frame + 1,
      `${where}: the first boss frame must follow the entry`);
    assert.ok(entry.boss_engaged_frame < entry.boss_defeated_frame);
    if (entry.boss_death_transition) {
      const death = entry.boss_death_transition;
      assert.equal(entry.boss_hold_frame, null, "the disk engine has no inline hold row");
      assert.equal(entry.boss_defeated_frame, entry.last_measured_frame + 1);
      assert.ok(death.defeat_host <= death.engine_host && death.engine_host < death.handoff_host &&
        death.handoff_host <= death.summary_host && death.summary_host < death.summary_accept_host,
      `${where}: defeated boss -> checked engine -> handoff -> summary`);
    } else {
      assert.ok(entry.boss_defeated_frame < entry.boss_hold_frame &&
        entry.boss_hold_frame <= entry.last_measured_frame,
      `${where}: the historical phases must run fight, chain, hold`);
    }
    assert.ok(entry.boss_states_seen.every((state) => [1, 3, 4, 5].includes(state)),
      `${where}: a boss state outside the engine's phases (${entry.boss_states_seen})`);
    assert.equal(entry.boss_phases_monotonic, true, `${where}: a boss phase went backwards`);
    assert.equal(entry.boss_terminal_through_frame, entry.last_measured_frame,
      `${where}: the boss must hold to the last measured frame`);
    assert.ok(entry.boss_fight_frames > 0, `${where}: no fight time`);
    // RE-GATED fix/boss-polish (owner decision AM, 2026-10-12): the boss
    // entry's limit is 280 host frames in every task (was < 250) - the loading
    // screen shows the title and the loader bar, the banner will load first
    // later, and S5-3 / S5-4 and the M6 torpedo need the room. A gate change
    // the owner approved, not a pin.
    // RE-GATED feat/boss-art (owner decision AV, 2026-10-16): 300 host
    // frames, the standing limit in every task from now (was 280), so the
    // loading banner fits later. A gate change the owner approved, not a pin.
    // RE-GATED feat/boss-banners (owner decision AY, 2026-10-18): 350 host
    // frames (7.0 s PAL) for every boss entry, which shows the banner (was
    // 300). A gate change the owner approved, not a pin.
    assert.ok(entry.boss_entry_host_frames > 0 && entry.boss_entry_host_frames <= 350,
      `${where}: the boss entry took ${entry.boss_entry_host_frames} host frames`);
  }
});

test("long real-artifact replay preserves the exact two-DLI HUD/gameplay phase", () => {
  const integrity = report.gate.memory_integrity;
  // RE-POINTED 2026-10-07 (M5b-S4b.4, owner decision W1): four 4,000-frame
  // replays now (memory-integrity-atr-2-hunt-fire7 joined, class (a)), three of
  // which reach the boss and set its entry frame aside: 16,000 - 3 measured.
  assert.deepEqual([
    integrity.atr_frames,
    integrity.duration_seconds_pal_per_artifact,
    integrity.dli_sequence_violations,
    integrity.maximum_dlis_per_host_frame,
    integrity.passed,
  // RE-POINTED (fix/smoke-2026-10-07 P2, class (a)): five replays, each
  // reaching the boss: 20,000 - 5 measured, 399.9 s.
  // RE-POINTED (data/w2-lights): two of the five reach the boss now (the
  // previous test says why): 20,000 - 2 measured, 399.96 s.
  // RE-POINTED (chore/evidence-integrity, item 7): the budgets of the
  // previous test, 22,618 measured, 452.36 s.
  // RE-POINTED (feat/sector-flow): the re-derived budgets, 22,997 measured,
  // 459.94 s.
  // RE-POINTED (feat/interceptor-standoff, owner approval of 2026-10-11):
  // memory-integrity-atr-2-hunt-fire7 now reaches the boss inside its 4,000
  // frames and sets the entry frame aside: 22,996 measured, 459.92 s.
  ], [expectedIntegrityFrames(), expectedIntegrityFrames() / 50, 0, 2, true]);
  assert.ok(integrity.pickup_rf_cycles >= 10);
  assert.equal(integrity.pause_sessions.length, 1);
  assert.ok(integrity.pause_sessions.every(({ timer_before, timer_after }) =>
    timer_before === timer_after && timer_before >= 100 && timer_before <= 450));
  assert.ok(integrity.pause_sessions.every((session) =>
    session.engine_timer_before === session.engine_timer_after &&
      session.engine_phase_before === session.engine_phase_after));
  assert.ok(integrity.pause_sessions.every(({ paused_host_frames }) =>
    paused_host_frames >= 25));
});

test("real ATR startup traces keep one atomic two-phase engine pulse", () => {
  const engines = report.gate.capital_engine_regression;
  assert.deepEqual([
    engines.measured_frames,
    engines.restart_measured_frames,
    engines.active_frames_per_phase,
    engines.full_cycle_frames,
    engines.full_cycle_hz_pal,
    engines.startup_phase,
    engines.phase_count,
    engines.first_dli_selects_active_list_offset,
    engines.screenshots_per_session,
    engines.passed,
  ], [1_800, 3_200, 8, 16, 3.125, 0, 2, 3, 150, true]);
  assert.equal(engines.sessions.length, 12);
  assert.deepEqual(new Set(engines.sessions.map(({ medium }) => medium)), new Set(["ATR"]));
  assert.deepEqual(new Set(engines.sessions.map(({ cold_ram_fill }) => cold_ram_fill)),
    new Set([0xa5, 0x5a]));
  assert.deepEqual(new Set(engines.sessions.map(({ difficulty }) => difficulty)),
    new Set([0, 1, 2]));
  assert.deepEqual(new Set(engines.sessions.map(({ start_mode }) => start_mode)),
    new Set(["immediate", "delayed-menu"]));
  // Owner decision 2026-09-21. The contact-sheet width and height used to be
  // pinned at 2,688 x 960 — the emulator's own PAL screenshot size times the
  // sheet layout, which is not a gate this file owns and moved the moment the
  // traced Atari800 build changed its screenshot geometry. They are now
  // asserted as the relation to their inputs: a sheet is exactly its frames
  // laid out `columns` wide, and both sheets are cut from the same frame size.
  // The measured pixel sizes stay in docs/runtime-wall-trace.json as data.
  assert.equal(engines.evidence.source_session, "engine-atr-a5-0-immediate");
  assert.equal(engines.evidence.compact_trace.rows, engines.screenshots_per_session);
  const contactTiles = [engines.evidence.first_32_contact,
    engines.evidence.two_cycles_contact].map((sheet) => {
    // Two full engine cycles at 16 frames each, and the sheet layout is 8 wide.
    assert.equal(sheet.frames, 2 * engines.full_cycle_frames);
    assert.equal(sheet.columns, 8);
    const rows = Math.ceil(sheet.frames / sheet.columns);
    assert.equal(sheet.width % sheet.columns, 0);
    assert.equal(sheet.height % rows, 0);
    const tile = { width: sheet.width / sheet.columns, height: sheet.height / rows };
    assert.ok(tile.width > 0 && tile.height > 0,
      `contact sheet ${sheet.path} is ${sheet.width}x${sheet.height} for ` +
      `${sheet.frames} frames in ${sheet.columns} columns`);
    return tile;
  });
  assert.deepEqual(contactTiles[0], contactTiles[1]);
  for (const artifact of [
    engines.evidence.first_32_contact,
    engines.evidence.two_cycles_contact,
    engines.evidence.compact_trace,
  ]) {
    assert.ok(artifact.bytes > 0);
    assert.match(artifact.sha256, /^[0-9a-f]{64}$/);
  }
  for (const session of engines.sessions) {
    assert.deepEqual(session.phase_values, [0, 1]);
    assert.equal(session.first_transition_frame, 7);
    assert.ok(session.transition_frames.length >= 18);
    assert.ok(session.transition_frames.every((frame, index, frames) =>
      index === 0 || frame - frames[index - 1] === 8));
    assert.equal(session.charset_hashes.length, 2);
    // RE-PINNED 2026-10-01 (recorded failures review, A22): the ring is 27 rows
    // (PLAYFIELD_RING_ROWS); it was 22.
    assert.equal(session.a2_heads.length, 27);
    assert.equal(session.screenshots, 150);
  }
  assert.equal(engines.restart_sessions.length, 1);
  assert.deepEqual(new Set(engines.restart_sessions.map(({ medium }) => medium)), new Set(["ATR"]));
  for (const session of engines.restart_sessions) {
    assert.ok(session.gameplay_generations.includes(2));
    assert.ok(session.first_restarted_row >= 0);
    assert.equal(session.restarted_frames_checked, 150);
    assert.equal(session.restarted_first_phase, 0);
    assert.equal(session.restarted_first_timer, 7);
    assert.equal(session.screenshots, 150);
    assert.ok(session.transition_frames.length >= 18);
    assert.ok(session.transition_frames.every((frame, index, frames) =>
      index === 0 || frame - frames[index - 1] === 8));
    assert.match(session.screenshot_sequence_sha256, /^[0-9a-f]{64}$/);
  }
});

test("real Atari800 pickup trace retains one phased footprint through native A2 motion", () => {
  const pickup = report.gate.weapon_pickup_rapid_fire;
  const colour = report.coverage.weapon_pickup_rapid_fire.yellow_projectiles;
  // Owner decision 2026-09-21, the class rule: maximum_pickup_glyph_cells was
  // deleted with the character-renderer clause that produced it, and the
  // footprint aggregate now counts contiguous missile-row blocks -- one capsule,
  // not a trail. The remaining three figures are unchanged.
  assert.equal(pickup.maximum_pickup_glyph_cells, undefined);
  // RE-POINTED 2026-09-29 (owner decision, docs/plans/pickup-colour.md §7 item
  // 2): the capsule left the GTIA fifth player for PLAYER3, so the aggregate
  // that counts its contiguous plane blocks is named for the plane it now
  // measures -- maximum_simultaneous_plane_blocks. Same measurement, same value
  // of 1 (one capsule, not a trail); only the word "missile" left it, with the
  // column it was named after. The old key must be GONE, on the
  // maximum_pickup_glyph_cells precedent above: an evidence field that silently
  // reappears would let a stale trace satisfy this pin.
  assert.equal(pickup.maximum_simultaneous_missile_blocks, undefined);
  assert.deepEqual([
    pickup.maximum_simultaneous_plane_blocks,
    pickup.layer_fences_per_active_frame,
    pickup.maximum_stationary_active_frames,
    pickup.logical_step_scanlines,
    pickup.boss_logical_step_scanlines,
  ], [1, 1, 0, 2, 1]);
  assert.ok(pickup.boss_motion_frames > 0);
  assert.ok(pickup.physical_address_changes_during_native_motion > 0);
  assert.ok(pickup.release_frames > 0);
  assert.equal(colour.colour_register, "COLPF2");
  // RE-PINNED 2026-10-06, $1E -> $AE: plasma FX B2 (docs/plans/plasma-fx.md
  // §14, owner decision 2026-10-06), the player side is mint, reversing
  // decision U. RE-PINNED VS65-201, $AE -> $9E: VS65-190 (owner friend/foe
  // rule) made the player side cyan.
  assert.equal(colour.colour_value, 0x9e);
  assert.equal(colour.all_screen_codes_select_colpf2, true);
  assert.ok(colour.screen_code_minimum >= 11);
  assert.ok(colour.screen_code_maximum < 47);
});

test("Spread Shot passes PAL wall budget with a legal capsule and projectile-heavy frame", () => {
  const feature = report.gate.weapon_pickup_spread_shot;
  assert.deepEqual([
    feature.baseline_wall_cycles,
    feature.baseline_physical_headroom,
    feature.target_delta_cycles,
    feature.hard_delta_cycles,
    feature.target_wall_cycles,
    feature.maximum_wall_cycles,
    feature.minimum_physical_headroom,
  ], [32_040, 3_528, 200, 500, 32_240, 32_540, 3_028]);
  assert.deepEqual([
    feature.measured_wall_cycles,
    feature.measured_physical_headroom,
    feature.actual_delta_cycles,
    feature.remaining_target_cycles,
    feature.remaining_hard_cycles,
  ], [32_072, 3_496, 32, 168, 468]);
  // Owner decision 2026-09-21, the class rule: created_capsule_render_ids read
  // the dead character glyph base. The evidence now records the booster mode each
  // collection granted -- Rapid 3, Spread 4, Shield 5 -- and the rotation is
  // asserted as "all valid, none repeating the previous", not as a fixed list.
  assert.equal(feature.created_capsule_render_ids, undefined);
  assert.ok(feature.life_capsule_collections.length > 0, "accepted LIFE collections are observed separately");
  assert.equal(feature.pickup_events,
    feature.granted_booster_modes.length + feature.life_capsule_collections.length);
  assert.ok(feature.granted_booster_modes.length >= 3);
  assert.ok(feature.granted_booster_modes.every((mode) => [3, 4, 5].includes(mode)));
  // RE-POINTED 2026-10-07 (M5b-S4b.4, class (b) in the trace's clause): the
  // grants are several replays' laid end to end and every replay starts its
  // rotation on Rapid, so "none repeating the previous" is asserted inside each
  // replay - the evidence now records them replay by replay, and together they
  // are exactly the list above. Before W1 no replay happened to end on Rapid.
  const byReplay = feature.granted_booster_modes_by_replay;
  assert.ok(byReplay.length >= 1);
  assert.deepEqual(byReplay.flatMap(({ modes }) => modes), feature.granted_booster_modes);
  for (const { session, modes } of byReplay) {
    assert.ok(modes.every((mode, index) => index === 0 || mode !== modes[index - 1]),
      `${session}: a capsule repeats the previous one (${modes.join(" ")})`);
  }
  assert.ok(feature.spread_frames > 0);
  assert.ok(feature.spread_volley_frames > 0);
  assert.ok(feature.active_capsule_three_projectile_frames > 0);
  assert.ok(feature.active_capsule_during_booster_frames > 0);
  assert.ok(feature.worst_legal_capsule_three_projectiles.state.player_fighter_projectiles >= 3);
  assert.equal(feature.worst_legal_capsule_three_projectiles.state.weapon_pickup.state, 2);
  // RECORDED AS VACUOUS (chore/evidence-integrity, item 5): target/hard
  // overruns and passed are literals in the harness (weapon_pickup_spread_shot,
  // a frozen accepted checkpoint) and the three gate counters are
  // nframes-derived; the live gates are weapon_pickup_shield and the PAL audit
  // in gate.timing_and_dli_passed (AUD-06). The frame counts above are live.
  assert.deepEqual([
    feature.target_overrun_frames,
    feature.hard_overrun_frames,
    report.gate.missed_frames,
    report.gate.deadline_overrun_frames,
    report.gate.extra_vbi_boundaries,
    feature.passed,
  ], [0, 0, 0, 0, 0, true]);
  assert.equal(report.coverage.weapon_pickup_spread_shot.logical_three_projectile_volley.observed,
    true);
  assert.equal(report.coverage.weapon_pickup_spread_shot
    .active_capsule_with_three_player_fighter_projectiles.observed, true);
  assert.equal(report.coverage.weapon_pickup_spread_shot
    .active_capsule_during_booster.observed, true);
  assert.deepEqual(manifest.entityEffects.runtimeBudget.weaponPickupSpreadShot, {
    baselineWallCycles: 32_040,
    baselinePhysicalHeadroomCycles: 3_528,
    targetDeltaCycles: 200,
    hardDeltaCycles: 500,
    targetWallLimitCycles: 32_240,
    hardWallLimitCycles: 32_540,
    minimumPhysicalHeadroomCycles: 3_028,
    measuredWallCycles: currentMeasurement(32_072),
    actualDeltaCycles: currentMeasurement(32),
    missedSynchronization: currentMeasurement(0),
    deadlineOverruns: currentMeasurement(0),
  });
});

test("wall trace records the required legal runtime coverage without incoherent RAM seeding", () => {
  for (const name of [
    "world_near_with_far_erase",
    "hull_event",
    "active_muzzles",
    "live_heavy_formation",
    "fighter_explosion",
    "broadside_projectiles",
    "capital_explosion",
    "music_with_sfx_preemption",
    "director_world_row",
    "director_request",
    "director_sparse_event",
  ]) {
    assert.equal(report.coverage[name].observed, true, `${name} was not observed`);
  }
  const pool = report.coverage.maximum_projectile_pool;
  assert.equal(pool.scope,
    "combined active PlayerFighter and Interceptor fighter-projectile slots in legal Atari800 replays");
  // REWRITTEN 2026-10-01 (recorded failures review, B17; owner-approved). The
  // pool was 10 + 9 slots and the evidence said a full pool had NOT been seen
  // ("does not claim a full state"). Since the PairShot foundation it is 5 + 5,
  // and a legal replay fills it, so the evidence now carries the heaviest such
  // frame instead of a disclaimer.
  assert.deepEqual([pool.combined_physical_capacity, pool.maximum_combined_active_observed,
    pool.full_combined_capacity_observed], [10, 10, true]);
  assert.ok(pool.full_combined_capacity_matching_frames > 0);
  assert.equal(pool.heaviest_at_full_combined_capacity.state.projectiles, 10);
  assert.deepEqual(pool.component_physical_capacities, { player_fighter: 5, interceptor: 5 });
  assert.match(pool.evidence_note, /reached by a legal replay/);
  assert.equal(report.coverage.broadside_projectiles.pool_capacity, 3);
  assert.equal(report.coverage.broadside_projectiles.release_source_turrets, 2);
  assert.match(report.coverage.broadside_projectiles.classification,
    /no manual RAM fixture|production scheduler/);
  for (const name of [
    "debris_empty_path",
    "debris_one_active",
    "debris_spawn",
    "debris_contact",
    "debris_despawn",
    "debris_bottom_despawn",
    "debris_shot",
    "debris_shot_post_capital",
    "debris_post_capital_sector",
  ]) {
    assert.equal(report.coverage[name].observed, true, `${name} was not observed`);
  }
  assert.deepEqual(report.coverage.debris_visual_variants,
    { observed: true, values: [0, 1] });
  assert.deepEqual(report.coverage.debris_tumbling_phases,
    { observed: true, values: [0, 1] });
  assert.deepEqual(report.coverage.debris_trajectories,
    { observed: true, vx_signed_hpos: [-4, 0, 4] });
  assert.equal(report.coverage.debris_vertical_cadence.observed, true);
  assert.equal(report.coverage.debris_vertical_cadence.invalid_transitions, 0);
  assert.ok(report.coverage.debris_vertical_cadence.vertical_steps > 0);
  assert.ok(report.coverage.debris_vertical_cadence.held_events > 0);
  assert.deepEqual({
    observed: report.coverage.debris_destruction_effects.observed,
    activeMask: report.coverage.debris_destruction_effects.active_mask,
    activeCount: report.coverage.debris_destruction_effects.active_count,
    spawnUpdatedRendered:
      report.coverage.debris_destruction_effects.spawn_updated_and_rendered,
    eraseObserved: report.coverage.debris_destruction_effects.following_frame_erase_observed,
    postCapital: report.coverage.debris_destruction_effects.post_capital_spawn_observed,
  }, {
    observed: true,
    activeMask: 0x1f,
    activeCount: 5,
    spawnUpdatedRendered: true,
    eraseObserved: true,
    postCapital: true,
  });
  // REWRITTEN 2026-10-01 (same action). Exact frames and a far-star rate of
  // 5 / 5.625 / 6.25 rows per second were pinned here. Frame numbers are data
  // about one build (owner decision 2026-09-21, report section 14.12: pins
  // become the relation the gate owns), and the far layer is no longer a
  // quarter-speed scroll.
  const cadence = report.coverage.parallax_cadence.map((entry) => entry.measured_rows_per_second);
  assert.deepEqual(cadence.map(({ world }) => world), [20, 22.5, 25]);
  for (const rates of cadence) {
    assert.equal(rates.near, rates.world, "the near layer moves with the world");
    assert.equal(rates.debris, rates.world * 3 / 5, "debris keeps the 3/5 vertical cadence");
    assert.equal(rates.far, cadence[0].far, "the far layer does not depend on difficulty");
  }
  const flights = report.coverage.parallax_cadence.map((entry) =>
    [...new Set(entry.full_debris_flight_frames)]);
  for (let index = 1; index < flights.length; index += 1) {
    if (flights[index].length === 0 || flights[index - 1].length === 0) continue;
    assert.ok(Math.max(...flights[index]) < Math.min(...flights[index - 1]),
      "a full debris flight is shorter on a harder difficulty");
  }
  const transition = report.coverage.post_capital_transition;
  assert.ok(report.replay.sessions.some(({ id }) => id === transition.session),
    `${transition.session} is not a session of this run`);
  assert.ok(transition.open_gameplay_frame < transition.drain_frame &&
    transition.drain_frame < transition.complete_frame &&
    transition.complete_frame < transition.next_open_frame &&
    transition.next_open_frame < transition.post_capital_spawn_frame,
  "OPEN, DRAIN, COMPLETE, OPEN again, then the first post-capital debris");
  assert.equal(transition.post_capital_spawn_active_frame,
    transition.post_capital_spawn_frame + 1);
  assert.equal(transition.observable_open_to_spawn_frame_delta,
    transition.post_capital_spawn_frame - transition.next_open_frame);
  assert.equal(transition.configured_spawn_delay_scheduler_ticks, 32);
});

test("debris visual polish preserves foundation history and passes its +256 PAL gate", () => {
  const historical = report.gate.historical_runtime_headroom_gate;
  const foundation = report.gate.entity_effects_foundation;
  const feature = report.gate.debris_visual_polish;
  assert.deepEqual([
    historical.maximum_wall_cycles,
    historical.preserved_for_history,
    historical.replaced,
  ], [31_568, true, false]);
  assert.deepEqual([
    foundation.baseline_wall_cycles,
    foundation.baseline_physical_headroom,
    foundation.approved_delta_cycles,
    foundation.maximum_wall_cycles,
    foundation.minimum_physical_headroom,
  ], [31_440, 4_128, 600, 32_040, 3_528]);
  assert.deepEqual([
    foundation.measured_wall_cycles,
    foundation.measured_physical_headroom,
    foundation.actual_delta_cycles,
    foundation.remaining_approved_cycles,
    foundation.passed,
  ], [32_025, 3_543, 585, 15, true]);
  assert.deepEqual([
    feature.baseline_wall_cycles,
    feature.baseline_physical_headroom,
    feature.approved_delta_cycles,
    feature.maximum_wall_cycles,
    feature.minimum_physical_headroom,
  ], [32_025, 3_543, 256, 32_281, 3_287]);
  assert.equal(feature.actual_delta_cycles,
    feature.measured_wall_cycles - feature.baseline_wall_cycles);
  assert.equal(feature.remaining_approved_cycles,
    feature.maximum_wall_cycles - feature.measured_wall_cycles);
  assert.deepEqual([
    feature.measured_wall_cycles,
    feature.measured_physical_headroom,
  ], [32_081, 3_487]);
  assert.deepEqual([
    feature.empty_path.delta_from_baseline,
    feature.one_active_debris.delta_from_baseline,
    feature.spawn_path.delta_from_baseline,
    feature.contact_path.delta_from_baseline,
  ], [-917, 56, -3_813, -5_896]);
  assert.ok(feature.actual_delta_cycles <= feature.approved_delta_cycles);
  assert.ok(feature.measured_physical_headroom >= feature.minimum_physical_headroom);
  // RECORDED AS VACUOUS (chore/evidence-integrity, item 5): a frozen accepted
  // checkpoint. The harness writes these fields as literals (scripts/runtime-wall-trace.mjs debris_visual_polish budget_overrun_frames: 0),
  // so this assertion measures nothing on the current build. The live per-frame
  // gates are gate.weapon_pickup_shield (32,568, from the rows) and the PAL
  // audit bound into gate.timing_and_dli_passed (AUD-06).
  assert.equal(feature.budget_overrun_frames, 0);
  assert.equal(manifest.runtimeTiming.entityEffects.emptyPathCpuCycles <= 124, true);
  assert.equal(manifest.entityEffects.runtimeBudget.debrisVisualPolish.actualDeltaCycles,
    currentMeasurement(feature.actual_delta_cycles));
});

test("explosion colour flash passes its +64 PAL gate with exact GTIA traces", () => {
  const feature = report.gate.explosion_colour_flash;
  assert.deepEqual([
    feature.baseline_wall_cycles,
    feature.baseline_physical_headroom,
    feature.approved_delta_cycles,
    feature.maximum_wall_cycles,
    feature.delta_limited_minimum_physical_headroom,
    feature.absolute_minimum_physical_headroom,
  ], [32_081, 3_487, 64, 32_145, 3_423, 3_200]);
  assert.equal(feature.actual_delta_cycles,
    feature.measured_wall_cycles - feature.baseline_wall_cycles);
  assert.equal(feature.remaining_approved_cycles,
    feature.maximum_wall_cycles - feature.measured_wall_cycles);
  assert.ok(feature.actual_delta_cycles <= feature.approved_delta_cycles);
  assert.ok(feature.measured_physical_headroom >=
    feature.delta_limited_minimum_physical_headroom);
  // RECORDED AS VACUOUS (chore/evidence-integrity, item 5): a frozen accepted
  // checkpoint. The harness writes these fields as literals (explosion_colour_flash budget_overrun_frames: 0),
  // so this assertion measures nothing on the current build. The live per-frame
  // gates are gate.weapon_pickup_shield (32,568, from the rows) and the PAL
  // audit bound into gate.timing_and_dli_passed (AUD-06).
  assert.equal(feature.budget_overrun_frames, 0);
  assert.deepEqual([feature.measured_wall_cycles, feature.measured_physical_headroom],
    [32_122, 3_446]);
  // VS65-51 keeps the background black during the enemy explosion. The
  // player death still follows the plasma FX profile.
  assert.deepEqual(report.coverage.fighter_colour_flash.enemy_fighter.colbk_values,
    [0, 0, 0, 0, 0, 0]);
  assert.deepEqual(report.coverage.fighter_colour_flash.enemy_fighter.timer_values,
    [24, 23, 22, 21, 20, 19]);
  // RE-PINNED VS65-201: VS65-185's dark ember fade (critic round 3 m4).
  assert.deepEqual(report.coverage.fighter_colour_flash.player_death.colbk_values,
    [0x34, 0x34, 0x32, 0x32, 0x00, 0x00]);
  // The shipped campaign opens with the fighter colours and animation
  // phases observed on P1/P2 below. P3 still carries the capsule and plume.
  assert.deepEqual(report.coverage.fighter_colour_flash.colpm_values, {
    colpm0: [0x0a, 0x0e], // RE-PINNED VS65-258: + the respawn pulse's grey $0A (VS65-230/236, owner-accepted)
    // RE-PINNED VS65-201: the Bomber's green $C6-$CC is region 1's purple
    // ramp $56-$5C (VS65-185 friend/foe colours), and an allied broadside
    // warning missile wears the allied cyan $9E (VS65-198).
    colpm1: [0x1c, 0x3a, 0x56, 0x58, 0x5c, 0x9e],
    colpm2: [0x1c, 0x3a, 0x56, 0x58, 0x5a, 0x5c, 0x9e],
    // RE-PINNED 2026-10-06, plasma FX decision 3 (docs/plans/plasma-fx.md
    // §10-11): the player's death draws its fire cycle on COLPM3
    // ($1E $1C $2A $28 $26 $34, one colour a 4-frame phase), so the flash
    // rows add $1E, $26, $2A and $34 to the capsule's $1C and the plume's $28.
    colpm3: [0x1c, 0x1e, 0x26, 0x28, 0x2a, 0x34],
  });
  assert.deepEqual(manifest.entityEffects.runtimeBudget.explosionColourFlash, {
    baselineWallCycles: 32_081,
    baselinePhysicalHeadroomCycles: 3_487,
    approvedFeatureDeltaCycles: 64,
    featureWallLimitCycles: 32_145,
    deltaLimitedMinimumPhysicalHeadroomCycles: 3_423,
    absoluteMinimumPhysicalHeadroomCycles: 3_200,
    measuredWallCycles: currentMeasurement(feature.measured_wall_cycles),
    actualDeltaCycles: currentMeasurement(feature.actual_delta_cycles),
    remainingApprovedCycles: currentMeasurement(feature.remaining_approved_cycles),
    missedSynchronization: currentMeasurement(0),
    deadlineOverruns: currentMeasurement(0),
  });
});

test("destructible debris passes PAL, inactive-path and linked-code budgets", () => {
  const feature = report.gate.destructible_debris;
  assert.deepEqual([
    feature.baseline_wall_cycles,
    feature.baseline_physical_headroom,
    feature.target_delta_cycles,
    feature.hard_delta_cycles,
    feature.target_wall_cycles,
    feature.maximum_wall_cycles,
    feature.minimum_physical_headroom,
  ], [32_122, 3_446, 640, 768, 32_762, 32_890, 2_800]);
  assert.deepEqual([feature.measured_wall_cycles, feature.measured_physical_headroom],
    [32_719, 2_849], "the accepted destructible-debris checkpoint must remain frozen");
  assert.equal(feature.actual_delta_cycles,
    feature.measured_wall_cycles - feature.baseline_wall_cycles);
  assert.ok(feature.measured_wall_cycles <= feature.maximum_wall_cycles);
  assert.ok(feature.measured_physical_headroom >= feature.minimum_physical_headroom);
  // RECORDED AS VACUOUS (chore/evidence-integrity, item 5): a frozen accepted
  // checkpoint. The harness writes these fields as literals (destructible_debris target/hard_overrun_frames: 0, passed: true),
  // so this assertion measures nothing on the current build. The live per-frame
  // gates are gate.weapon_pickup_shield (32,568, from the rows) and the PAL
  // audit bound into gate.timing_and_dli_passed (AUD-06).
  assert.equal(feature.target_overrun_frames, 0);
  assert.equal(feature.hard_overrun_frames, 0);
  assert.ok(feature.no_active_debris_path_delta_cpu_cycles <= 32);
  assert.equal(feature.no_active_player_fighter_projectile_path_delta_cpu_cycles, 0);
  assert.equal(feature.passed, true);
  assert.ok(feature.debris_shot_path.events.includes("debris-shot"));
  assert.deepEqual(manifest.entityEffects.runtimeBudget.destructibleDebris, {
    baselineWallCycles: 32_122,
    baselinePhysicalHeadroomCycles: 3_446,
    targetDeltaCycles: 640,
    hardDeltaCycles: 768,
    targetWallLimitCycles: 32_762,
    hardWallLimitCycles: 32_890,
    minimumPhysicalHeadroomCycles: 2_800,
    measuredWallCycles: currentMeasurement(feature.measured_wall_cycles),
    actualDeltaCycles: currentMeasurement(feature.actual_delta_cycles),
    remainingTargetCycles: currentMeasurement(feature.remaining_target_cycles),
    remainingHardCycles: currentMeasurement(feature.remaining_hard_cycles),
    missedSynchronization: currentMeasurement(0),
    deadlineOverruns: currentMeasurement(0),
  });
  assert.equal(manifest.runtimeCodeBudget.baselineBytes, 13_697);
  assert.equal(manifest.runtimeCodeBudget.approvedDeltaBytes, 768);
  assert.equal(manifest.runtimeCodeBudget.runtimePayloadCompaction.newGameplayBytes, 0);
  assert.equal(manifest.runtimeCodeBudget.weaponPickupRapidFire.actualBytes,
    manifest.runtimeCodeBudget.actualBytes);
});

// REWRITTEN 2026-10-01 (recorded failures review, B17; owner-approved). Two
// things here contradicted decisions in force. `report.gate.passed === true`:
// since 2026-09-21 that flag is false while any clause failure is recorded
// (docs/recorded-gate-failures.json), and gate.timing_and_dli_passed carries
// what this test means. And the "five-slot runtime path": a Raider kill no
// longer draws character fragments (docs/diagnostics/
// stage-2b2b-raider-character-effects-removal.json and
// -raider-transient-breakup-fragments-removal.json); the coverage must show
// that it draws none. The test was "enemy breakup passes the hard PAL gate and
// executes the five-slot runtime path".
test("enemy breakup passes the hard PAL gate and draws no character effect", () => {
  const feature = report.gate.enemy_breakup_effects;
  assert.deepEqual([
    feature.baseline_wall_cycles,
    feature.baseline_physical_headroom,
    feature.target_delta_cycles,
    feature.hard_delta_cycles,
    feature.target_wall_cycles,
    feature.maximum_wall_cycles,
    feature.minimum_physical_headroom,
  ], [32_719, 2_849, 128, 224, 32_847, 32_943, 2_600]);
  assert.deepEqual([
    feature.measured_wall_cycles,
    feature.measured_physical_headroom,
    feature.actual_delta_cycles,
    feature.remaining_target_cycles,
    feature.remaining_hard_cycles,
  ], [32_869, 2_699, 150, -22, 74]);
  // RECORDED AS VACUOUS (chore/evidence-integrity, item 5): a frozen accepted
  // checkpoint. The harness writes these fields as literals (enemy_breakup_effects target_overrun_frames: 4, hard_overrun_frames: 0, passed: true),
  // so this assertion measures nothing on the current build. The live per-frame
  // gates are gate.weapon_pickup_shield (32,568, from the rows) and the PAL
  // audit bound into gate.timing_and_dli_passed (AUD-06).
  assert.equal(feature.target_overrun_frames > 0, true);
  assert.equal(feature.hard_overrun_frames, 0);
  assert.equal(feature.passed, true);
  assert.equal(report.gate.timing_and_dli_passed, true);
  assert.equal(report.gate.missed_frames, 0);
  assert.equal(report.gate.deadline_overrun_frames, 0);
  assert.equal(report.gate.extra_vbi_boundaries, 0);
  const breakup = report.coverage.interceptor_breakup_effects;
  assert.deepEqual([
    breakup.observed, breakup.active_mask, breakup.active_count,
    breakup.character_materializer_frames, breakup.character_writes,
    breakup.transient_allocations, breakup.flying_fragment_count,
  ], [true, 0, 0, 0, 0, 0, 0]);
  assert.ok(breakup.kill_frames > 0);
  assert.ok(breakup.black_background_pairs > 0);
  assert.deepEqual(manifest.entityEffects.runtimeBudget.enemyBreakupEffects, {
    baselineWallCycles: 32_719,
    baselinePhysicalHeadroomCycles: 2_849,
    targetDeltaCycles: 128,
    hardDeltaCycles: 224,
    targetWallLimitCycles: 32_847,
    hardWallLimitCycles: 32_943,
    minimumPhysicalHeadroomCycles: 2_600,
    measuredWallCycles: currentMeasurement(32_869),
    actualDeltaCycles: currentMeasurement(150),
    remainingTargetCycles: currentMeasurement(-22),
    remainingHardCycles: currentMeasurement(74),
    missedSynchronization: currentMeasurement(0),
    deadlineOverruns: currentMeasurement(0),
  });
  const runtimeCode = manifest.runtimeCodeBudget.enemyBreakupEffects;
  assert.equal(runtimeCode.baselineBytes, 14_184);
  assert.equal(runtimeCode.approvedDeltaBytes, 512);
  assert.equal(runtimeCode.actualBytes, 14_316);
  assert.equal(runtimeCode.actualDeltaBytes,
    runtimeCode.actualBytes - runtimeCode.baselineBytes);
  assert.ok(runtimeCode.actualDeltaBytes <= runtimeCode.approvedDeltaBytes);
  assert.equal(runtimeCode.remainingBytes,
    runtimeCode.approvedDeltaBytes - runtimeCode.actualDeltaBytes);
  assert.deepEqual(manifest.runtimeCodeBudget.runtimePayloadCompaction, {
    baselineBytes: 14_192,
    actualBytes: 14_316,
    relocatedColdInitBytes: 124,
    newGameplayBytes: 0,
  });
});

test("ten heaviest frames retain exact clock positions, VBI IDs and state", () => {
  for (const frame of report.ten_heaviest_frames_in_9040_replay) {
    assert.ok(frame.end.clock > frame.start.clock);
    assert.equal(frame.end.clock - frame.start.clock, frame.wall_cycles);
    assert.ok(frame.next_start.clock > frame.end.clock);
    assert.ok(frame.end.host_frame >= frame.start.host_frame);
    assert.ok(frame.next_start.host_frame >= frame.end.host_frame);
    assert.equal(frame.dma_ctl, 0x3e);
    assert.equal(frame.nmi_en, 0x80);
    assert.equal(frame.state.music_active, true);
    assert.equal(frame.state.sound_enabled, true);
    if (frame.cpu_dma_off_reference !== null) {
      assert.ok(frame.cpu_dma_off_reference.main_loop_cycles > 0);
    }
  }
  // RE-POINTED (feat/sector-flow): the DMA-off reference is the build's top
  // 64 JS-model frames (scripts/runtime-cycles.mjs cpuReferenceFrames), and it
  // shares no frame with the ten heaviest WALL frames any more - those are
  // main's frames exactly, but the sector-flow early-end test and the moved
  // post-capital timelines reshuffled the model's top 64 and
  // 1-evasive-fire3:288 fell out of it. The linkage is checked in both
  // directions instead of by coincidence: a top-ten frame carries a reference
  // exactly when the build's list has that session and frame.
  const references = new Set((manifest.runtimeTiming.cpuReferenceFrames ?? [])
    .map((frame) => `${frame.session}:${frame.frame}`));
  assert.equal(references.size, 64, "the build's DMA-off reference list");
  for (const frame of report.ten_heaviest_frames_in_9040_replay) {
    const key = `${String(frame.session ?? "").replace(/^targeted-/, "")}:${frame.frame}`;
    assert.equal(frame.cpu_dma_off_reference !== null, references.has(key), key);
  }
});

test("current frontend maximum, subsystem profile and accepted PAL-recovery baseline are exact", () => {
  // Owner decision 2026-09-21. This clause used to pin the measured DMA-on
  // maximum and its physical headroom at 24,264 / 11,304 — data about one
  // build, re-pinned after every regeneration, which is how the evidence went
  // stale. It now asserts the budget the pair stands for, using only thresholds
  // the report already carries: the PAL frame (gate.pal_frame_cycles, 35,568),
  // the hard gate (gate.maximum_wall_cycles, 32,568) and the headroom floor the
  // shield gate owns. The two loose literals that went with the pins, 32,584
  // and 2,984, matched no documented threshold at all — 32,584 is 16 cycles
  // above the hard gate — so they are replaced, not re-pinned. The exact
  // numbers stay in docs/runtime-wall-trace.json as data.
  const maximum = report.five_heaviest_frames[0];
  const palFrameCycles = report.gate.pal_frame_cycles;
  const hardGateCycles = report.gate.maximum_wall_cycles;
  const headroomFloorCycles = report.gate.weapon_pickup_shield.minimum_physical_headroom;
  assert.equal(maximum.wall_cycles, report.semantics.measured_wall_cycles_dma_on);
  assert.equal(maximum.physical_headroom, report.semantics.measured_physical_headroom);
  // Headroom is the rest of the physical PAL frame, not an independent number.
  assert.equal(maximum.wall_cycles + maximum.physical_headroom, palFrameCycles);
  assert.ok(maximum.wall_cycles <= hardGateCycles,
    `heaviest frame ${maximum.session}:${maximum.frame} is ${maximum.wall_cycles} ` +
    `wall cycles, over the ${hardGateCycles} hard gate`);
  assert.ok(maximum.physical_headroom > 0,
    `heaviest frame ${maximum.session}:${maximum.frame} leaves ` +
    `${maximum.physical_headroom} cycles of physical headroom`);
  assert.ok(maximum.physical_headroom >= headroomFloorCycles,
    `heaviest frame leaves ${maximum.physical_headroom} cycles, under the ` +
    `${headroomFloorCycles} floor`);
  // The existing overrun rule: the maximum is legal only with no overrun and no
  // missed frame anywhere in the run.
  assert.equal(report.gate.deadline_overrun_frames, 0);
  assert.equal(report.gate.missed_frames, 0);
  assert.ok(report.five_heaviest_frames.every((frame, index, frames) =>
    index === 0 || frames[index - 1].wall_cycles >= frame.wall_cycles));

  const profile = report.heaviest_frame_cost_breakdown;
  assert.deepEqual([profile.session, profile.frame, profile.wall_cycles],
    [maximum.session, maximum.frame, maximum.wall_cycles]);
  assert.equal(Object.values(profile.subsystem_cycles)
    .reduce((sum, cycles) => sum + cycles, 0), profile.wall_cycles);
  for (const name of ["vbi_and_synchronization", "world_ring_playfield", "broadside",
    "player_fighter_projectiles", "interceptor_projectiles", "enemy_update_collision",
    "entity_debris", "effects", "capsule_interactive_entity", "music_sound",
    "remaining_runtime"]) assert.ok(Number.isInteger(profile.subsystem_cycles[name]));
  assert.equal(profile.synchronization_wait_cycles, 0);
  assert.equal(profile.sequential_segments.reduce((sum, segment) =>
    sum + segment.wall_cycles, 0), profile.wall_cycles);

  const gate = report.gate.shield_preimplementation_baseline;
  assert.deepEqual([gate.baseline_wall_cycles, gate.maximum_wall_cycles,
    gate.minimum_physical_headroom, gate.required_recovery_cycles,
    gate.measured_wall_cycles, gate.measured_physical_headroom,
    gate.recovered_cycles, gate.preserved_as_accepted_baseline, gate.passed],
  [33_020, 32_068, 3_500, 952, 32_040, 3_528, 980, true, true]);

  // Owner decision 2026-09-21. Same treatment: the measured half of this tuple
  // (24,264 / -7,808 / 11,304 / 8,158 / 8,304 / 500) was five numbers derived
  // from one measurement plus a coverage count, all re-pinned per regeneration.
  // The accepted PRE-implementation baseline stays pinned — it is a fixed input,
  // not a measurement of this build — and everything else is asserted as the
  // relation to its inputs or against the gate's own limits.
  const shield = report.gate.weapon_pickup_shield;
  assert.equal(shield.baseline_wall_cycles, 32_072);
  assert.equal(shield.target_wall_cycles,
    shield.baseline_wall_cycles + shield.target_delta_cycles);
  assert.equal(shield.maximum_wall_cycles,
    shield.baseline_wall_cycles + shield.hard_delta_cycles);
  assert.equal(shield.maximum_wall_cycles, hardGateCycles);
  assert.equal(shield.measured_wall_cycles, report.semantics.measured_wall_cycles_dma_on);
  assert.equal(shield.measured_physical_headroom, palFrameCycles - shield.measured_wall_cycles);
  assert.equal(shield.actual_delta_cycles,
    shield.measured_wall_cycles - shield.baseline_wall_cycles);
  assert.equal(shield.remaining_target_cycles,
    shield.target_wall_cycles - shield.measured_wall_cycles);
  assert.equal(shield.remaining_hard_cycles,
    shield.maximum_wall_cycles - shield.measured_wall_cycles);
  assert.ok(shield.measured_wall_cycles <= shield.maximum_wall_cycles);
  assert.ok(shield.measured_physical_headroom >= shield.minimum_physical_headroom);
  assert.equal(shield.target_overrun_frames, 0);
  assert.equal(shield.hard_overrun_frames, 0);
  // Coverage, not a budget: the run must actually contain an active Shield
  // booster, whose documented duration is 250 active PAL frames
  // (docs/game-design.md "Shield ... 250"), and at least one collection.
  assert.ok(shield.pickup_events > 0);
  assert.ok(shield.shield_frames >= 250,
    `only ${shield.shield_frames} Shield-active frames in the whole run`);
  assert.equal(shield.passed, true);
});

// Re-pointed 2026-09-29 (owner decision, alternative 1 of
// docs/diagnostics/parallax-cadence-debris-clause-2026-09-29.md). The retired
// conjunct was `full_debris_flight_frames` === [] on all three difficulties: the
// measurement window held no debris at all, which is what "before debris
// admission" meant in the old name. Roadmap 4.6 step 2 made the Director read the
// level image, and level 1 sector 1 has carried `hazards.debris: 1` since
// `28bd1e7` UNCHANGED - so the Director now admits that debris on sector entry,
// at active gameplay frame 32, in a session that never fires. The owner smoked
// this candidate with debris in the opening seconds and accepts it, so the
// premise is gone for good and is not reproduced here.
//
// The clause's SUBJECT is kept, stated in the terms that now exist. The
// introductory parallax cadence still reaches the debris layer, and in a no-fire
// window the way to read it off is the FLIGHT LENGTH: a debris enters at the top
// of the gameplay band and falls at `measured_rows_per_second.debris`, so
// flight_seconds x that rate is the DISTANCE it crossed - and that distance is
// the same playfield on every difficulty while the rate is not. So the relation
// is asserted, not the three lengths:
//
//   - every flight crosses the 28-row gameplay band, to within one row. MEASURED
//     from the run's own CSVs: a flight occupies exactly 28 distinct rows, y 16
//     to y 232 in 8-scanline steps, which is the 224-scanline band / 8;
//   - all three difficulties agree on that distance to within one row, which is
//     the whole point - one playfield, three cadences;
//   - the lengths fall strictly as the rate rises: every EASY flight outlasts
//     every MEDIUM one, and every MEDIUM one outlasts every HARD one.
//
// A debris that does not complete its traversal fails the distance conjunct; a
// length that does not match its own difficulty's rate fails the distance
// conjunct and the ordering with it.
//
// The one-row tolerance is DERIVED, not fitted: both ends of a flight are sampled
// at frame granularity, worth 2/50 s x 15 rows/s = 0.6 rows on HARD, and the
// logged despawn row is the band's last full row rather than one past it.
test("every difficulty preserves exact introductory parallax cadence through the debris layer", () => {
  const cadence = report.coverage.parallax_cadence;
  assert.deepEqual(cadence.map(({ difficulty }) => difficulty), [0, 1, 2]);

  // 224 scanlines of gameplay band, 8 scanlines to the character row.
  const GAMEPLAY_BAND_ROWS = 224 / 8;
  const distances = [];
  for (const entry of cadence) {
    const rate = entry.measured_rows_per_second.debris;
    assert.ok(entry.full_debris_flight_frames.length > 0,
      `difficulty ${entry.difficulty} measured no complete debris flight`);
    assert.deepEqual(entry.full_debris_flight_frames.length,
      entry.full_debris_flight_seconds.length);
    for (const [index, frames] of entry.full_debris_flight_frames.entries()) {
      assert.ok(Math.abs(entry.full_debris_flight_seconds[index] - frames / 50) < 1e-9,
        `difficulty ${entry.difficulty} flight ${index}: seconds disagree with frames`);
      const rows = frames / 50 * rate;
      assert.ok(Math.abs(rows - GAMEPLAY_BAND_ROWS) <= 1,
        `difficulty ${entry.difficulty}: a ${frames}-frame flight at ${rate} rows/s ` +
        `crosses ${rows} rows, not the ${GAMEPLAY_BAND_ROWS}-row gameplay band`);
      distances.push(rows);
    }
  }
  assert.ok(Math.max(...distances) - Math.min(...distances) <= 1,
    `the difficulties disagree on the distance crossed: ${distances.join(", ")}`);

  // The cadence itself, read off the lengths: one band, crossed faster as the
  // world rate rises.
  const [easy, medium, hard] = cadence.map(({ full_debris_flight_frames }) =>
    full_debris_flight_frames);
  assert.ok(Math.min(...easy) > Math.max(...medium),
    `every EASY flight must outlast every MEDIUM one: [${easy}] vs [${medium}]`);
  assert.ok(Math.min(...medium) > Math.max(...hard),
    `every MEDIUM flight must outlast every HARD one: [${medium}] vs [${hard}]`);

  const sessions = report.replay.sessions.filter(({ kind }) => kind === "parallax-cadence");
  assert.deepEqual(sessions.map(({ id, fire_delay }) => [id, fire_delay]), [
    ["cadence-0-sweep-nofire", 4_000],
    ["cadence-1-sweep-nofire", 4_000],
    ["cadence-2-sweep-nofire", 4_000],
  ]);
});

test("the ATR legal hunt traces stay legal and have a reproducible fingerprint", () => {
  const sessions = report.replay.sessions.filter(({ kind, policy }) =>
    kind === "memory-integrity-160s" && policy === "hunt");
  // Owner decision 2026-09-21 unpinned the measured peak; the ATR is the only
  // medium since 2026-09-30, so the media-equality half went with the XEX. What
  // stays is the legality of the replay against the hard gate and the frame.
  // RE-POINTED 2026-10-07 (M5b-S4b.4): memory-integrity-atr-2-hunt-fire7
  // joined the hunt replays (the booster-cycle clause, class (a) after W1).
  // RE-POINTED (fix/smoke-2026-10-07 P2, class (a)):
  // memory-integrity-atr-0-hunt-fire5 joined the hunt replays (the booster-cycle
  // clause after the thinner post-capital waves).
  assert.deepEqual(sessions.map(({ medium }) => medium), ["ATR", "ATR", "ATR", "ATR"]);
  for (const session of sessions) {
    assert.ok(session.maximum_wall_cycles <= report.gate.maximum_wall_cycles,
      `${session.id} peaks at ${session.maximum_wall_cycles}, over the ` +
      `${report.gate.maximum_wall_cycles} hard gate`);
    assert.ok(report.gate.pal_frame_cycles - session.maximum_wall_cycles > 0);
    assert.equal(session.deadline_overrun_frames, 0);
    assert.equal(session.missed_frames, 0);
  }
  // The fingerprint itself had no threshold behind it — it is a digest of this
  // build's rows, and re-pinning it after every regeneration is the staleness
  // mechanism this session is removing. The anti-staleness gate that DOES exist
  // is the artifact binding (tests/runtime-evidence-binding.test.mjs), so what
  // stays here is the digest's shape and the relation that makes it meaningful:
  // it covers every ordered row of every required session, and nothing less.
  assert.match(report.determinism.replay_fingerprint_sha256, /^[0-9a-f]{64}$/);
  assert.equal(report.determinism.basis,
    "ordered decoded CSV rows from every required legal replay");
  assert.equal(report.replay.sessions.length, report.evidence.required_sessions);
  assert.equal(report.determinism.ordered_frames, report.replay.sessions
    .reduce((sum, session) => sum + session.measured_frames, 0));
  assert.ok(report.determinism.ordered_frames > 0);
});

// Owner smoke of 2026-10-09 (docs/plans/sector-flow.md §4): no debris live on
// any boss entry frame of the replays, over a non-empty subject.
test("no replay enters the boss with debris live, and every boss entry is checked", () => {
  const clause = report.coverage.boss_entry_debris;
  assert.ok(clause, "the evidence carries no boss-entry debris clause");
  assert.ok(clause.subject >= 6, `only ${clause.subject} boss entries checked`);
  assert.deepEqual(clause.violations, [], "a boss entry with debris live");
  assert.equal(clause.held, true);
});

// VS65-126: the boss-entry HUD clause sets aside the host lives hold's artefact
// (VS65-110): a life capsule raises the HUD to L4, the hold writes 3 back to RAM
// without a redraw, the install redraws it - cell 1 '4' -> '3'. Narrow on purpose.
test("boss-entry HUD clause sets aside only the lives-hold artefact on cell 1", async () => {
  const { bossEntryHudCells } = await import("../scripts/runtime-wall-trace.mjs");
  const row = (cells) => { const hud = Array(40).fill("00"); for (const [i, v] of Object.entries(cells)) hud[i] = v; return hud.join(""); };
  const entry = (before, after, extra = {}) => ({ hud_before: row(before), hud_after: row(after), lives: 3, lives_raised: 4, ...extra });
  const label = 15;
  // (i) held session, top-up before the entry, cell 1 $14 -> $13: passes
  assert.deepEqual(bossEntryHudCells(entry({ 1: "14" }, { 1: "13" }), true, label), []);
  // (ii) the same row without a hold: fails on cell 1
  assert.deepEqual(bossEntryHudCells(entry({ 1: "14" }, { 1: "13" }), false, label), [1]);
  // the same row with a hold but no top-up before the entry: fails
  assert.deepEqual(bossEntryHudCells(entry({ 1: "14" }, { 1: "13" }, { lives_raised: 0 }), true, label), [1]);
  // (iii) a hold, but another cell changed too, or the digit moved the wrong way: fails
  assert.deepEqual(bossEntryHudCells(entry({ 1: "14", 5: "2C" }, { 1: "13", 5: "2D" }), true, label), [5]);
  assert.deepEqual(bossEntryHudCells(entry({ 5: "2C" }, { 5: "2D" }), true, label), [5]);
  assert.deepEqual(bossEntryHudCells(entry({ 1: "13" }, { 1: "14" }, { lives: 4, lives_raised: 3 }), true, label), [1]);
  assert.deepEqual(bossEntryHudCells(entry({ 1: "15" }, { 1: "13" }), true, label), [1]);
  assert.deepEqual(bossEntryHudCells(entry({ 1: "14" }, { 1: "12" }), true, label), [1]);
  // the lance meter's T on its blank cell stays exempt
  assert.deepEqual(bossEntryHudCells(entry({ 15: "00" }, { 15: "34" }), false, label), []);
  // VS65-246 (G3): the install's four hollow meter cells on blank cells are exempt; another code is not
  const meter = { cells: [16, 17, 18, 19], hollow: 0x3c };
  const hollow = { 15: "34", 16: "3C", 17: "3C", 18: "3C", 19: "3C" };
  assert.deepEqual(bossEntryHudCells(entry({}, hollow), false, label, meter), []);
  assert.deepEqual(bossEntryHudCells(entry({}, hollow), false, label), [16, 17, 18, 19]);
  assert.deepEqual(bossEntryHudCells(entry({}, { ...hollow, 17: "3B" }), false, label, meter), [17]);
  assert.deepEqual(bossEntryHudCells(entry({ 18: "05" }, hollow), false, label, meter), [18]);
});
