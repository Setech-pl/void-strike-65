import fs from "node:fs";
import assert from "node:assert/strict";

// The checked death engine never returns to the fighter's frame-end hook.
// Its handoff is a boundary observation, not a synthetic timed CSV frame.
export function bossDefeat(rows, records = []) {
  const inline = rows.find((row) => row.boss_state >= 3);
  if (inline) return inline;
  const event = records.find((row) => row.kind === "boss-transition" && row.stage === "defeat");
  if (!event) return undefined;
  assert.equal(event.phase, 2, "death handoff requires the defeated boss phase");
  assert.ok(Number.isInteger(event.trace_frame) && event.trace_frame > 0);
  assert.ok(Number.isInteger(event.active_gameplay_frame));
  const engaged = rows.find((row) => row.boss_state >= 1);
  if (engaged && event.fight_clock !== undefined) {
    assert.ok(Math.abs(event.active_gameplay_frame - engaged.active_gameplay_frame - event.fight_clock) <= 1,
      "defeat clock must agree with the independently sampled fight interval");
  }
  return { frame: event.trace_frame, active_gameplay_frame: event.active_gameplay_frame,
    host_frame: event.host_frame, source: "checked-death-handoff" };
}

export function readBossTransitions(csvFile) {
  const file = csvFile.replace(/\.csv$/, "-summary.jsonl");
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8").trim().split(/\r?\n/)
    .filter(Boolean).map((line) => JSON.parse(line)) : [];
}
