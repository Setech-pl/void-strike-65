// VS65-39: the campaign harness knows the finale. After level 12's boss the
// level-end summary shows VICTORY and FIRE leaves it for campaign_finale
// (src/hybrid/campaign.s): insert_top_score ranks the run once; a placed score
// opens GAME OVER (the menu data read again), FIRE there opens TOP SCORES, the
// three letters are confirmed in place and FIRE returns to the main menu (the
// menu data read a second time); an unranked score goes straight to the menu.
// Until VS65-39 the `campaign-win-12` session expected a next level, so its
// level-end clause failed on the frontend reads and the bot started a new game
// (VS65-35 finding 1, VS65-37 "L12").
//
// The end-to-end test flies level 12 from its sector 5 (asteroid field, then
// the Bastion) on a campaign-start build, natural from there on, and reads the
// focused report: the finale's clause passed and the replay ended at the menu.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const traceSource = fs.readFileSync(path.join(root, "scripts", "runtime-wall-trace.mjs"), "utf8");
const emulatorSource = path.join(root, "build", "atari800-trace");
const emulatorMissing = !fs.existsSync(path.join(emulatorSource, "src", "atari800"));

// MEASURED (VS65-37, campaign-win-12 on --campaign-start=12): the natural
// NORMAL route shows level 12's summary at host frame 14,893, the longest of
// the twelve; a replay's rows are fewer than its host frames.
const L12_SUMMARY_HOST_FRAME = 14_893;

test("campaign-win replays have their own frame budget, a quarter above level 12's route", () => {
  const budget = /const CAMPAIGN_WIN_FRAMES = ([\d_]+);/.exec(traceSource);
  assert.ok(budget, "scripts/runtime-wall-trace.mjs has no CAMPAIGN_WIN_FRAMES");
  assert.ok(Number(budget[1].replaceAll("_", "")) >= 1.25 * L12_SUMMARY_HOST_FRAME,
    `CAMPAIGN_WIN_FRAMES ${budget[1]} leaves no margin over ${L12_SUMMARY_HOST_FRAME}`);
  const session = /kind: "campaign-win"[^}]*frames: (\w+)/s.exec(traceSource);
  assert.equal(session?.[1], "CAMPAIGN_WIN_FRAMES", "the campaign-win session uses its own budget");
  // The director-complete replays keep theirs: the committed evidence binds it.
  assert.match(traceSource, /const DIRECTOR_COMPLETION_FRAMES = 15_000;/);
});

test("level 12 to the finale: VICTORY, the ranking, GAME OVER and initials, then the menu - no new game",
  { skip: emulatorMissing && "the trace emulator is not prepared in build/atari800-trace", timeout: 590_000 },
  () => {
    // No other test builds this route, so the suite's parallel files never
    // race on its directory.
    const variant = "campaign-start-12-s5";
    const variantDirectory = path.join(root, "build", variant);
    fs.rmSync(variantDirectory, { recursive: true, force: true });
    execFileSync(process.execPath, ["scripts/build.mjs", "--campaign-start=12:sector=5", "--quiet"],
      { cwd: root, stdio: "pipe" });
    const run = spawnSync(process.execPath, ["scripts/runtime-wall-trace.mjs",
      `--artifacts=build/${variant}`, "--only-session=campaign-win-12",
      `--atari800-source=${emulatorSource}`], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const output = `${run.stdout}\n${run.stderr}`;
    const reportPath = path.join(variantDirectory, "runtime-wall-trace", "campaign-win-12-focused-run.json");
    assert.ok(fs.existsSync(reportPath), `no focused report:\n${output.slice(-4000)}`);
    const report = JSON.parse(fs.readFileSync(reportPath, "utf8"));
    assert.deepEqual(report.behavioural_clause_failures, [], output.slice(-4000));
    assert.equal(run.status, 0, output.slice(-4000));
    assert.equal(report.passed, true);

    const [session] = report.sessions;
    const summary = session.level_summary;
    assert.equal(summary.start_summaries.length, 1, "the bot started another game after the finale");
    const end = summary.level_end_summary;
    assert.equal(end.level, 12);
    assert.equal(end.target, 255, "level 12's result is the campaign's final one");
    assert.equal(end.outcome, "campaign-complete");
    const finale = end.finale;
    assert.ok(finale, "the level-end evidence carries no finale");
    // The summary's own reads end before FIRE; the finale's are its own.
    assert.ok(end.ready >= finale.summary_last_read,
      `summary ready ${end.ready}, last read ${finale.summary_last_read}`);
    assert.equal(finale.entry, end.accept, "the finale begins where the summary hands over");
    assert.equal(finale.writes, 0, "the finale writes nothing to the disk");
    assert.ok(finale.menu > finale.entry, `menu ${finale.menu}, finale ${finale.entry}`);
    if (finale.ranked) {
      assert.ok(finale.entry <= finale.game_over && finale.game_over <= finale.top_scores &&
        finale.top_scores <= finale.menu, JSON.stringify(finale));
      assert.equal(finale.menu_data_runs, 2, "GAME OVER and the menu each read the menu data");
      assert.equal(finale.name, "AAA", "FIRE confirms each letter as it opens on A");
      assert.ok(finale.rank >= 1 && finale.rank <= 10);
      assert.equal(finale.table_score, finale.score, "the TOP SCORES row holds the run's score");
    } else {
      assert.equal(finale.game_over, null);
      assert.equal(finale.menu_data_runs, 1);
    }
    // The replay ends at the menu, far inside its budget.
    const budget = Number(/const CAMPAIGN_WIN_FRAMES = ([\d_]+);/.exec(traceSource)[1].replaceAll("_", ""));
    assert.ok(session.measured_frames < budget, `${session.measured_frames} rows of ${budget}`);
  });
