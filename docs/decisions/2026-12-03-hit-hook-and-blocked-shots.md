# Hit-disposition hook and blocked shots — owner decisions of 2026-12-03 (VS65-202)

Answers to [campaign enemies v2](../plans/campaign-enemies-v2.md) §7 item 4
(VS65-165 question 3), given by the owner on 2026-12-03 and built by VS65-202
(task T4) on `feat/vs65-202-hit-disposition-hook`.

| # | Decision | As built |
| --- | --- | --- |
| 1 | Shutter, Sever and Gatekeeper get the hit-disposition hook (not the cheaper Strobe, Hook and Mantlet) | One more install-only site in the Light hit path: light_shot's `JSR WEAPON_ROLES_LIGHT_HIT` operand, patched by a run whose types need it and restored by the undo list. The resident `region_hit_hook` (27 B) asks the run (`REGION_RUN_FN_HIT`); the kit decides in C. [Overlays v2 §18](../plans/overlays-v2.md#18-t4-as-built-vs65-202--the-hit-disposition-hook) |
| 2 | A shot blocked by a shield counts as a **miss** for accuracy | An absorbed shot is spent without the hit stat (`stats_light_hit` is not reached), so the summary's accuracy (hits / shots) counts it as a shot that missed. It does no damage and shows the survived-hit flash |

No shipped enemy type uses the hook yet: the Shutter (T7), Sever (T10) and
Gatekeeper (T13) will. Until then every level keeps light_shot's stock bytes.
