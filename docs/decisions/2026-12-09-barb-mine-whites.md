# Barb Mine bindings, hostile whites, L10 vanishing — owner decisions of 2026-12-09 ~07:50

Findings: VS65-229 (`docs/vs65-229-barb-mine-l7-bytes`, the Barb Mine type
unbound, [measurements and options](../diagnostics/vs65-229-barb-mine-bytes.md));
graphics review VS65-228 (`docs/vs65-228-verify-graphics`, G1 and G2) on
VS65-227 (`0c39859`).

| # | Decision | Source |
| --- | --- | --- |
| 1 | **Bind the Barb Mine on L7 (s5 w2) and L10 (s5 w2)** - option A of VS65-229. L8's run stays empty (reserved for the Sever). Keep HP 2 and the lanes as flown unless the gauntlet shows P2 outside 25-90 % | Owner, 2026-12-09 ~07:50 (VS65-230 brief) |
| 2a | **Hostile whites** (VS65-228 G1, major): stock hostile fighters and hostile shots show parts in exactly the player's white on white-highlight levels (L1 / L4 / L7 / L10; grey on L9 / L12). Player white is reserved for the player: move hostile pixels to the hostile hue at the source and check all 12 levels | Owner, 2026-12-09 ~07:50 |
| 2b | **The L10 player vanishing** (VS65-228 G2, major): the ship disappears for at least 4 consecutive frames in combat. Find the cause, fix it, add a regression test or capture check that the ship is visible in every frame | Owner, 2026-12-09 ~07:50 |

As built (VS65-230, [overlays v2 §27](../plans/overlays-v2.md#27-barb-mine-bound-hostile-whites-respawn-pulse-vs65-230)):
an **OWNER-SMOKE CANDIDATE**; values MEASURED.

- **#1.** `assets/regions/bindings.json` carries the two VS65-229
  candidates; `assets/regions/candidates.json` is empty (the L8 candidate is
  withdrawn). The shipped runs are byte-identical to the VS65-229 candidate
  runs: L7 1,371 B (Spire $C0, Lockbolt $C1, Barb Mine $C2), L10 1,152 B
  (Barb Mine $C0). HP 2, lanes 96 / 156.
- **#2a - three sources, all COLPF0.** COLPF0 is the level's highlight on the
  road, and `$0E` in every boss fight's ring (the boss DLI loads
  `GAMEPLAY_COLPF0` below the band on every level):
  - the stock Interceptor's six W pixels (rotor tips and hub; resident art,
    and every boss escort is this stock Interceptor);
  - the shot compiler's leading tip (`%01` kept on the last row of each run,
    VS65-185's "bright head") - every stock shot class and every level
    weapon look;
  - the level appearances' W pixels (L10's trident / visor / mantlet, L1's
    flight-lead, ...);
  - the debris bank's highlight field (selector 1): VS65-228's L10 "salmon
    oval" is the tumbling debris, not a fighter.
  Fixes, 0 B of code: the shared art draws no highlight on any level (the
  Interceptor's W are R; a shot's `%01` compiles to `%11`; the build emits
  the debris bank's selector 1 as the hostile selector 3, the authored
  two-tone phases kept); a level look's W draws the hostile hue on a level
  whose highlight has hue 0 (the region types' `onWhiteHighlight` and the
  capital's `hostileHullTrim` rule), and keeps its pale trim on the six
  coloured-highlight levels. Coloured-highlight levels lose the pale tint on
  the stock Interceptor, the shots and the debris (shared art has no level
  palette).
- **#2b - the cause is the respawn protection's blink.** On the L10 PILOT
  natural route the bot died at host 4055 and respawned at 4080; for five
  seconds `draw_player_for_lifecycle` left the ship erased on every other
  eight-frame phase - the four (and more) frames VS65-228 saw. No PMG,
  priority, DLI or colour fault: the lives counter stayed 3 because the
  harness holds the life floor. Now the ship is drawn on every frame and the
  phase is its colour: the hull's white `$0E` and a dim grey `$06`; the
  protection starts dim and ends white (asserted). CODE byte-neutral.
  `tests/respawn-visibility.test.mjs` flies the whole protection on the
  harness (five stick patterns, every frame drawn).

## Left as they are (owner's call)

- ~~The kill sparks (the break-up's fragment glyphs) keep their white core for
  their few frames~~ - superseded 2026-12-09 ~10:30: hostile break-ups are
  the hostile hue ([decisions](2026-12-09-hostile-sparks.md), VS65-233). The
  allied torpedo's white core and its impact flash on the hostile hull
  (VS65-227) stay.
- The boss ring's COLPF0 stays `$0E` on every level: no hostile art draws it
  any more (every boss escort is the stock Interceptor).
