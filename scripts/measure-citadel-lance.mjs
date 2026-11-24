import { parseArgs } from "node:util";

import { bossLevel, label } from "../tests/boss-harness.mjs";
import { LANCE_MODES, lanceStress } from "../tests/lance-states.mjs";
import { regionFourStress } from "./measure-boss-stress-r4.mjs";

export function measureCitadelLance({ level = bossLevel(4) + 8, modes = LANCE_MODES } = {}) {
  label("boss", "gravity_on");
  return lanceStress((lance) => regionFourStress({ level, maxMeetings: 2, lance }), modes);
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    level: { type: "string" },
    mode: { type: "string", multiple: true },
  } });
  if (values.mode?.some((mode) => !LANCE_MODES.includes(mode))) {
    throw new Error(`Expected Lance modes from: ${LANCE_MODES.join(", ")}`);
  }
  const level = values.level === undefined ? bossLevel(4) + 8 : Number(values.level);
  for (const mode of values.mode ?? LANCE_MODES) {
    const { [mode]: { worst, clashes } } = measureCitadelLance({ level, modes: [mode] });
    console.log(JSON.stringify({ level, mode, cycles: worst.cycles, laser: worst.laserMode,
      k: worst.k, kind: worst.mode, clashes }));
  }
}
