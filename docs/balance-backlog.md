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
