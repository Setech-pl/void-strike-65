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
end = (columns) * 2 + 3
label_length = .strlen(":- *")
`);
  assert.equal(constants.get("columns"), 24);
  assert.equal(constants.get("end"), 51);
  assert.equal(constants.get("label_length"), 4);
  assert.equal(constants.size, 3);
});
