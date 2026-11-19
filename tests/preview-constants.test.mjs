import assert from "node:assert/strict";
import test from "node:test";
import { parseConstants } from "../scripts/preview.mjs";

test("graphics preview defers ca65 position aliases without losing arithmetic constants", () => {
  const constants = parseConstants(`
attract_death_call = :- - 3
wrapped_alias = <(:+ + 1)
offset_from_here = (* - $2000)
alias_of_alias = offset_from_here + 4
columns = (12 * 2)
end = columns + 3
`);
  assert.equal(constants.get("columns"), 24);
  assert.equal(constants.get("end"), 27);
  assert.equal(constants.size, 2);
});
