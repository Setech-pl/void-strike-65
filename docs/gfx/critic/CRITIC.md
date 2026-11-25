# Graphics critic - protocol (VS65-43)

Owner request 2026-11-21: polish the game's graphics in rounds, often a few
pixels at a time. The loop is adapted from HEMS-2-GFX-CRITIC-1 (HEMS
`docs/gfx/critic/CRITIC.md`, ADR-0050): ideas only, no code copied.

A graphics round is **done when an independent critic, who sees nothing but
the images, reports nothing above `minor`**. The critic never sees code,
diffs, commit messages, task specs, reports, earlier critic tables or the
implementer's reasoning, so it cannot be talked into a verdict: it judges what
a player sees. Task templates: [critic-spec.md](critic-spec.md).

Lessons carried over from HEMS:

1. The critic gets the image folder and nothing else.
2. Poses are fixed and deterministic: the same build gives byte-identical PNGs.
3. A frame is taken only when its scene is really there (a state of the game,
   never a frame number or a timeout).
4. The critic names the part of the picture, never a code fix.
5. Intentional choices are listed below ("leave as is") so they are not
   reported round after round.
6. A new critic each round, with no memory of the last one.

## 1. The image set

[`poses.json`](poses.json) (`vs65-critic/1`) holds the routes and poses;
[`scripts/critic/capture.mjs`](../../../scripts/critic/capture.mjs) captures
them. 29 poses in 16 scenes (VS65-49 changed poses 03, 05, 07, 09, 11, 14 and 18 and added 26-29):

| scene | poses | route (campaign start, bot) | ready when |
|---|---|---|---|
| title | `title` | L1 s1, menu held | the boot splash's hold loop has started (+2 frames: the first frame at full brightness) |
| main menu | `main-menu` (12 frames, every 4th) | same | the menu polls input with the menu state and input armed (+1); must end before START |
| HUD | `hud` | L1 s5, the level's natural replay | in the boss fight (the VOID LANCE meter is drawn only there) with a weapon booster running, the ship alive and not blinking for 25 frames |
| explosion | `explosion` (14, every 2nd) | L1 s1, sweep bot | the first frame of the first enemy explosion (-1) |
| region looks x4 | `breaker-heavy`, `citadel-heavy`, `spine-heavy`, `bastion-heavy` | L3 s2, L5 s3, L8 s3, L11 s2 (elite sectors whose armoured pair arrives whole; on L2, L7 and L10 the sweep bot kills one member at the top edge, and without fire the first wave never clears), sweep bot firing | the region colour on a Heavy pair identified by HP at admission, both members alive and the higher at y >= 24 (fully under the top) for 4 frames; of those, the frame where the two bodies are farthest apart |
| region Lights x4 | `breaker-lights`, `citadel-lights`, `spine-lights`, `bastion-lights` (12, every 2nd) | L2 s2, L5 s1, L7 s1, L10 s1 (swarm sectors) | the most Lights alive at once on the route, held 8 frames |
| Light looks x4 | `breaker-light-looks`, `citadel-light-looks`, `spine-light-looks`, `bastion-light-looks` (one frame per look) | same | for each look, the first frame where a Light wearing it has been on screen for 8 frames (the Light kernel's pair bytes `light_code`, `light_screen_hi`, `light_pair_key`) |
| capital | `capital` (12, every 2nd), `broadside` (27, every 4th) | L1 s3 | the most capital-hull cells on screen; the first live BROADSIDE (-1, its warning), through the first enemy shell's impact |
| asteroid and score capsule | `asteroid-bonus` (12, every 2nd) | L2 s1 (the asteroid opener) | an asteroid-bonus capsule live and past y 120 |
| bosses x4 | `banner-*`, `boss-*` | L1 s5, L2 s6, L3 s5, L4 s7 | banner: the frame before the hand-over (picture and bar complete); boss: in the fight, intact, the ship steady, 25 frames after the entry |
| boss death | `boss-death` (68, every 4th) | L1 s5, the level's natural replay | from 2 frames after the last gameplay frame (the phase that samples the break-up's two-frame opening flash), through the break-up engine's last frame (`death_frame_begin`) |
| summary | `summary` | same | the summary's FIRE poll has started (+2: PRESS FIRE drawn) |

"L2 s3" is level 2, sector 3 counted from 1 (the build's `--campaign-start=2:sector=2`).
Routes are debug-route builds of the same art and code (`build/campaign-start-N-sM/`,
never `dist/`). A condition that never holds fails the capture and names the
pose; nothing falls back to a fixed frame.

Changing a pose, a route or the scale makes old sets incomparable. Record it
in the round label (`round-N-<poses-sha8>`) and say so in the critic spec.

## 2. Capture

```sh
npm run build                                          # once, for the toolchain
node scripts/runtime-wall-trace.mjs --prepare --trace-preflight-only \
  --atari800-source=build/atari800-trace               # after any trace-header change
node scripts/critic/capture.mjs --out=~/Projects/cache/vs65/gfx-critic/round-N
```

- `--routes=a,b` captures a subset; `--jobs=N` (default 3) runs routes in
  parallel; `--no-build` reuses the route builds; `--assemble` only writes the
  output from captured routes; `--keep-raw` keeps every frame of a run (for
  calibrating a pose); `--fresh` ignores kept runs.
- A route's run is kept in `build/critic/<route>/` and reused while its build,
  route settings and the trace header are unchanged; a pose edit only chooses
  frames again. Each run must stay under the 595-s command limit: split with
  `--routes` when the machine is loaded.
- One emulator run per route. The trace header's `dfcritic` observer (opt-in,
  `DFCRITIC_*`, host-side only) logs every host frame at its vertical blank (line
  248, the picture finished) and saves that picture; the trace CSV gives the
  gameplay state. Frames are chosen afterwards from those records.
- Output: `stills/NN-<pose>.png`, `seq/NN-<pose>/KK-frameNNNNN.png`
  (1,008 x 720: the 336 x 240 capture - HPOS 44-211, scan lines 8-247 - at 3x
  nearest neighbour, indexed, Atari800's PAL palette), `sheets/NN-<pose>.png`
  (a sequence on one sheet, 1x), `contact-sheet.png`, `INDEX.md` (for the
  critic: what each file shows, no code) and `SHA256SUMS`. `build/critic/capture.json`
  holds the build, frames and timings.
- Deterministic: the same build and poses give byte-identical PNGs
  (`tests/critic-capture.test.mjs` checks the pure parts; a round's report
  states the two-run hash comparison).

Out of view: horizontal positions below 44 or above 211 (the far borders) are
not in the capture; the normal playfield (HPOS 48-207) is. The headless
Atari800 saves at most this 336-pixel window (`DFTRACE_FULL_PAL_SCREENSHOTS`).

## 3. The critic task

Start a fresh task from [critic-spec.md](critic-spec.md). Input is only the
round folder. Output: a defect table, most severe first:

| # | pose / time | defect | severity | how it looks | why it hurts | suggested area |
|---|---|---|---|---|---|---|

- **pose / time**: the pose name, and for a sequence the frame file
  (`seq/05-explosion/03-frame01234.png`) or the frame number.
- **how it looks**: where in the frame (x, y in capture pixels, i.e. the file's
  pixels divided by 3), how large, how it moves across frames.
- **why it hurts**: what the player loses (reading a threat, telling enemies
  from pickups, the style, legibility).
- **suggested area**: a part of the picture, never code: title picture, main
  menu, HUD, player ship, player shots, Light enemies (region), Heavy enemies
  (region), enemy fire, explosions and debris, capital hulls, turrets and
  BROADSIDE, corridor islands, asteroids, pickups and score capsule, boss body
  (boss), boss band and beams, boss banner, boss death, summary screen,
  starfield and sky, palette, animation timing.

### Severity

- **blocker**: the picture is broken. Garbage or wrong characters, an object
  cut by a wrong colour band, a torn or half-drawn frame, a missing HUD, an
  object that blinks out for a frame, unreadable text, a pose that does not
  show its scene.
- **major**: a player notices it within seconds at normal distance. A
  silhouette that does not read (enemy vs pickup vs shot), colours that fight
  (two hostile things the same as allied ones), a clearly mis-aligned or
  clipped sprite, a visible seam or jump in a sequence, an inconsistent style
  between regions, text placed off its grid.
- **minor**: visible only on a close look at 3x: a stray pixel, a slightly
  uneven panel rhythm, a one-step luminance choice.

Observations and things that look good go below the table as notes (they
count for nothing).

### Verdict

`PASS` = no blocker and no major. `FAIL` = at least one. `BLOCKED` = a pose or
file listed in `INDEX.md` is missing or unreadable.

### Top five, gain per effort

Below the table the critic lists the five fixes with the best visible gain per
effort, cheapest first among equals. Effort in picture terms: recolour an
existing object < move or redraw pixels of an existing glyph or sprite < a new
glyph or sprite frame < a new animation or a new layer.

## 4. Atari constraints the critic must respect

The critic proposes only what the machine can show. These are facts of the
hardware and of the game's accepted design ([art direction](../../art-direction.md),
[architecture](../../architecture.md#display-scrolling-and-frame-publication)):

- **Palette**: the Atari PAL palette only, 16 hues x 8 luminances (even values
  `$00`-`$FE`). No custom RGB, no alpha, no blending, no anti-aliasing.
- **Colours per line**: gameplay draws background black (`COLBK`), four
  playfield colours (`COLPF0`-`COLPF3`) and four player colours (`COLPM0`-`COLPM3`).
  The whole playfield shares those registers; there is no colour change down
  the gameplay screen (two DLIs only: the top of the field and the HUD). No
  gradients except per-scan-line register changes, which gameplay does not add
  for a local effect.
- **Gameplay field**: ANTIC mode 4 characters, 27 rows. A cell is 4 pixels x 8
  lines, each pixel two hires pixels wide; four colours per cell, and the
  inverse bit swaps colour 3 to `COLPF3` (the hostile colour). One 128-glyph
  charset for the field: every new glyph costs one of a few spare slots.
- **Player-missile graphics**: four players, 8 pixels wide (single, double or
  quad width), one colour each, no multiplexing. P0 + P3 the player ship (P3
  the pickup capsule in open space), P1 and P2 the two Heavy enemies - each a
  single-colour double-width body. Missiles are 2 pixels wide (pickup,
  BROADSIDE warnings).
- **Light enemies** are characters: two cells side by side, drawn into the
  field. They move in coarse steps (cell columns with a few pre-shifted
  phases; whole or half character rows vertically).
- **HUD**: one ANTIC 2 text line (hires, two shades of one colour) at the
  bottom, under the field.
- **Frontend**: ANTIC 6/7 big text, ANTIC 4 rows, ANTIC 2 hints, one hint DLI,
  no PMG. Title: mixed ANTIC F/E bitmap with two colour zones. Boss banner:
  ANTIC F picture, white on black, ANTIC 7/6/2 text, a mode F bar.
- **Budget**: the frame target is 31,500 CPU cycles (gate 32,568) and the
  images are full to the byte. Prefer changing pixels or colours of existing
  objects over new objects, layers or per-frame effects.

## 5. Leave as is

Owner-accepted design, not defects (report only if it breaks, e.g. tears):

- Black space with sparse single-pixel stars; each level's star colour.
- One colour per Heavy enemy (monochrome PMG); the Bomber's green and its HP
  colours; the brief hit flash on enemies and bosses.
- Hostile fire in white and steel only; the player's shots mint.
- The pickup capsule is one gold shape; its type is the silhouette.
- The ship's respawn blink; the Shield pulse.
- Lights' coarse movement steps.
- The HUD's ANTIC 2 text at the bottom, its own look apart from the field.
- The title's fade over its last 75 frames; five twinkling stars on the menu.
- The black frames before a boss banner; the plain ENGAGING ENEMY SECTOR and
  LOADING screens; the banner's white-on-black picture.
- Atari800's palette rendering (a real PAL set differs a little); the left and
  right black borders of the capture.
- Anything the test bot does: its position, hits taken, score.
- A boss's death hold: after the last module, about 1.9 s (93 frames in the
  emulator, longer on a slow drive) of the held wreck with one colour band
  stepping (the read strobe) while the break-up engine loads from disk, then
  the 175-frame break-up (owner, 2026-11-21; round 0 #2); the boss death
  engine's own opening and final flash (owner, 2026-11-22).
- The main menu's active green `$DE`; OPTIONS (seven letters) half a cell off
  the menu's centre axis (owner, 2026-11-22; round 0 #10).

The owner adds to this list when a critic's finding is accepted as intended.

## 6. What the game does (round-0 triage, VS65-49)

For task cutters, not for the critic. Round 0 (VS65-45) raised three findings
that might have been capture artefacts. Checked against code and trace:

- **BROADSIDE without a bolt (round 0 #1): capture artefact, fixed.** A
  BROADSIDE warns (35 frames in the L1 s3 NORMAL replay) with a missile at
  the muzzle in that slot's player colour (`render_broadside_warning`,
  `src/main.s`: normal, then double, then a quad/double pulse), then flies as
  a field character pair at 2 HPOS per frame and impacts
  (`update_broadside`). Round 0's 24-frame window ended during the first
  warning. The first shot of the L1 s3 route is the allied (left) hull's,
  drawn white and steel; the next is the enemy (right) hull's, also in white and steel.
- **Boss death frozen (round 0 #2): capture artefact, fixed; the hold is the
  accepted design.** After the last module, `death_boot`
  (`src/hybrid/boss-death-boot.s`) reads the break-up engine from disk while
  the safe DLI `boss_death_strobe` (`src/hybrid/boss.s`) keeps the fight
  picture and steps COLPF3 (a new value every second frame in the capture):
  93 frames (1.9 s) in the emulator's L1 replay, longer on a slow drive. Then `death_frame_begin`
  (`src/hybrid/boss-death.s`) runs the accepted variant B break-up (§BQ:
  flash, crown and wings fly apart, secondary blasts, final flash), about 160
  frames in that replay, and hands over to the summary. Round 0's 60-frame window covered
  only the hold.
- **Hull panels blinking white (round 0 #11): the engine banks, by design.**
  `update_engine_animation` (`src/main.s`) rewrites glyphs 83 (allied) and 84
  (enemy) every 8 frames (`engineAnimationFrames`, 16-frame loop, two phases):
  round 0 used a solid white bright phase. The cells are the engine-bank overlay of
  `assets/graphics/capital-hulls.json` (`engineOverlay`: two 2-cell-wide
  blocks, six or seven rows), [art direction](../../art-direction.md)
  "Engine banks have exactly two phases". Whether it reads well is the
  critic's call; it is not a glitch.

## 6a. Done rule and the loop

1. Round 0 is the baseline on the current build: its table is the starting
   backlog, not a gate.
2. Each fixer task takes rows of the latest table (one area per task), changes
   art or colour data, passes its hard gates ([critic-spec.md](critic-spec.md)) and
   captures a new set with a new label.
3. A **new** critic judges the new set. Done = nothing above `minor`. The owner
   may accept a named major as known; it then goes to the leave-as-is list.
4. A minor that survives three rounds goes to the owner for a decision.
5. The owner smokes the ATR of every fixer task, as for any task.

## 7. Owner decisions on round 0

Owner, 2026-11-21 23:43 (all the recommended options; the fixer is VS65-51,
branch `gfx/r0-owner-decisions`):

| round-0 # | decision | state |
|---|---|---|
| 3 full-screen kill flash | **Remove.** The background stays black on every kill (a Heavy, a boss module); only the brief local hit flash stays (leave as is). The player's own death keeps its flash. | done: `enemy_fighter_flash_colors` all black |
| 8 score capsule reads as a hazard | **Pickup gold.** The asteroid run's score diamond wears the capsules' gold `$1C` (was rust `$28`); the diamond shape stays, it tells it from the life cross. | done: `asteroid_bonus_colour` operand |
| 9 regions look alike | **One distinct hue per region R1-R4** for Heavies and Lights, a brighter level-1 Heavy, each readable against black, enemy fire, the player's shots and pickups. | done (VS65-53, below) |
| 11 engine banks blink flat white | **Keep two phases, redraw them** so they read as engines: two vertical nozzle streaks per cell in both phases, half white in the bright one ([art-direction.md](../../art-direction.md)). | done: engine glyph art + the three fill operands |
| 2 boss death hold (1.9 s read strobe) | **Leave as is** (section 5). | listed |

Owner, 2026-11-22 06:26 (the options proposed in the VS65-50 and VS65-51
reports; the fixer is VS65-53, branch `gfx/r0-code-rows`):

| round-0 # | decision | state |
|---|---|---|
| 7 Citadel beam is a gold checkerboard | **SUPERSEDED 2026-11-25 by beam variant A (ANTIC 4 glyph, white core, violet edges; see the table below).** Option (a): back to missile M0 in the ship's white**; the column flashes with the ship (damage flash, Shield, respawn blink, lance-ready green). Supersedes the owner's 2026-10-14 / 2026-10-23 smoke choice of M3 in the capsule gold ([plans/citadel-gravity-color.md](../../plans/citadel-gravity-color.md)). | done: `gravity_late` M0 masks and `SIZEM` bits 0-1, the wave table, the Citadel entry trampoline removed (slot F block 2 -23 B) |
| 9 regions look alike | **Still in force except in the Citadel fight, where the ring's `COLPF3` is forced to `$6A` (2026-11-25).** Option (a): the level colour for every non-Bomber Heavy and for `COLPF3`; palette R1 `$3A`, R2 `$6A`, R3 `$9A`, R4 `$EA`; the enemy capital hull and rotor pods take the region hue too; the brighter L1 Heavy follows from R1. | done: level `heavyLook` colours, the C look policy (shape test), `director_init` patches the gameplay DLI's `COLPF3` immediate, the boss and death DLIs restore it under the band |
| 2 boss death opening / final flash | **Stays** (part of the break-up). | listed (section 5) |
| 10 menu active green `$DE`, OPTIONS half a cell off axis | **Accepted.** | listed (section 5) |

Owner, 2026-11-25 (Citadel beam variant A of the VS65-72 / VS65-74 prototypes):

| round-0 # | decision | state |
|---|---|---|
| 7 Citadel beam is a gold checkerboard | **Beam variant A: an ANTIC 4 glyph on the character layer, a 4-pixel white core (`COLPF0`) with 2-pixel violet edges (`COLPF3`).** Supersedes the 2026-11-22 option (a) (M0 in the ship's white): the beam no longer flashes with the ship. | done: `gravity_render_prepare` / `gravity_render` (`src/hybrid/boss.s`), integration 6 (VS65-79) |
| 9 regions look alike | **In the Citadel fight the ring's `COLPF3` is `$6A` whatever the level's hue** (the beam's edges and the ring's `COLPF3` objects share it). Everywhere else the 2026-11-22 palette stands. | done: `boss_citadel_ring_violet`, patched into `boss_ring_colpf3_load` at the install |

