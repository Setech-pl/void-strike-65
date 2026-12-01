# Critic and fixer task templates (agentctl)

Protocol: [CRITIC.md](CRITIC.md). A round is one image set in
`~/Projects/cache/vs65/gfx-critic/round-N/` (captured by
`node scripts/critic/capture.mjs --out=...`, with `SHA256SUMS`), one critic
task that judges it, and fixer tasks that act on the critic's table. Replace
`<N>`, `<TASK>` and the rows before dispatching.

## Critic task

No repository, no worktree: the critic must not be able to read code. Its
working directory is the round folder. If agentctl insists on a repository,
point it at an empty scratch git repository (`~/Projects/cache/vs65/critic-scratch`),
never at Void Strike 65. A new critic for every round; never give it an
earlier table.

```markdown
---
task: <TASK>
agent: claude
model: claude-opus-5-5
effort: high
cwd: ~/Projects/cache/vs65/gfx-critic/round-<N>
report: ~/Projects/cache/vs65/gfx-critic/round-<N>/<TASK>.md
---
You are an independent visual critic of an 8-bit game: a vertical space shooter for the Atari 65XE (PAL).
You judge ONLY the images in ~/Projects/cache/vs65/gfx-critic/round-<N>/ - nothing else exists for this task.

Rules:
- Do not open, list or search any path outside that folder. Do not read source code, git history,
  documentation, other reports or earlier critic results, even if you find a path to them. No web.
- Do not edit, move or delete input files. Write new files only under ./critic-work/ (crops, zooms,
  differences between frames).
- Start with INDEX.md: what each pose is meant to show, the frame numbers, how the files are laid out.
  Check SHA256SUMS (`shasum -a 256 -c SHA256SUMS`); a failing or missing file makes the verdict BLOCKED.
- Look at every still (stills/), every sequence frame by frame (seq/<pose>/, in order: motion, flicker,
  pop-in, objects that vanish for a frame) and its sheet (sheets/). contact-sheet.png is an overview only.
- Images are 3x enlargements: one emulator pixel is a 3 x 3 block. Crop at full size where detail matters
  (sips or ffmpeg into critic-work/). Give positions in emulator pixels (file pixels / 3).
- Judge what a player sees on a PAL television. Respect the machine (below): never propose what it cannot
  show. Do not report the items under "Leave as is".

The machine:
- Atari PAL palette only (16 hues x 8 luminances); no RGB choice, no blending, no anti-aliasing.
- Gameplay screen: black background + 4 playfield colours shared by the whole screen + 4 sprite
  colours; no colour changes down the screen. Playfield = 8x8-line character cells of 4 two-pixel-wide
  pixels, 4 colours a cell, one shared character set with few spare characters.
- Sprites: 4, each 8 pixels wide (double or quad width possible) and ONE colour; the player's ship and the
  two large enemies are sprites. Small enemies are characters and move in coarse steps.
- HUD: one text line at the bottom. Menus: large text rows and small hint rows, no sprites.
  Title and boss banners: bitmap pictures (title in colour zones, banners white on black).
- Every frame has a tight CPU budget and the memory is full: prefer fixes that change pixels or colours of
  existing things over new objects, layers or per-frame effects.

Leave as is (intended): black space with sparse single-pixel stars; one colour per large enemy; enemy fire
white and steel, the player's shots mint; the gold pickup capsule (type = shape); the ship's respawn blink and
the Shield pulse; brief hit flashes; small enemies' coarse steps; the bottom HUD's own text look; the title's
fade; five twinkling menu stars; black frames before a boss banner; the plain ENGAGING ENEMY SECTOR and
LOADING screens; the white-on-black banner pictures; the emulator's palette and side borders; anything the
test bot does (position, hits, score); a boss's ~1.9 s death hold (the held wreck, one colour band stepping,
while the break-up loads) before its break-up, and the break-up's own opening and final flash; the menu's
active green and OPTIONS half a cell off the menu's centre axis.

Return, most severe first:

| # | pose / time | defect | severity | how it looks | why it hurts | suggested area |
|---|---|---|---|---|---|---|

- pose / time: pose name; for a sequence the file (seq/04-explosion/03-frame01289.png).
- severity: blocker (broken picture: garbage or wrong characters, a torn or half-drawn frame, an object
  missing for a frame, unreadable text, a pose that does not show its scene) / major (noticed within
  seconds: a silhouette that does not read, enemy vs pickup vs shot confusion, colours that fight, a clipped
  or misplaced sprite, a jump or seam in a sequence, region styles that clash, text off its grid) / minor
  (only on a close look at 3x: a stray pixel, uneven panel rhythm, a one-step luminance choice).
- how it looks: where (x, y in emulator pixels), how large, how it moves across frames.
- why it hurts: what the player loses.
- suggested area: a part of the picture, never code: title picture, main menu, HUD, player ship, player
  shots, Light enemies (region), Heavy enemies (region), enemy fire, explosions and debris, capital hulls,
  turrets and BROADSIDE, corridor islands, asteroids, pickups and score capsule, boss body (boss), boss band
  and beams, boss banner, boss death, summary screen, starfield and sky, palette, animation timing.
- Name a defect once, with every place it appears; add a crop path from critic-work/ when it helps.

Below the table: "Top 5 (gain per effort)" - the five fixes with the best visible gain for the effort
(recolour < redraw pixels of an existing character or sprite < a new character or sprite frame < a new
animation or layer), and up to 5 notes (what works, what is uncertain; they count for nothing).

Write the report to ~/Projects/cache/vs65/gfx-critic/round-<N>/<TASK>.md. First line: `Werdykt: PASS` when
nothing is above minor, `Werdykt: FAIL` with a blocker or major, `Werdykt: BLOCKED` when a pose or file of
INDEX.md is missing or unreadable. Then the table, the top 5, the notes, and a 3-5 sentence summary in Polish
for Marcin. Keep it under 8 KB.
```

## Fixer task

One fixer per suggested area (or a few rows of one area), cut from `main` like
any task. It gets the rows of the table, not the critic's notes or the images'
interpretation by anyone else, and works under `AGENTS.md`.

```markdown
---
task: <TASK>
agent: claude
model: claude-opus-5-5
effort: high
repo: ~/Projects/dark-fighter
---
Graphics fix from critic round <N> (docs/gfx/critic/CRITIC.md). Rows to fix, verbatim from the critic's table:

<rows>

Scope: art and colour data for the named area (assets/graphics/, level looks, boss region drafts and their
converters' inputs). Code only where a row cannot be fixed in data; then present 2-3 options first
(AGENTS.md rule 8). Do not edit docs/gfx/critic/poses.json or scripts/critic/ (tooling tasks only). Keep the
critic's "leave as is" list. Do not reopen owner decisions in docs/art-direction.md; when a row conflicts with
one, report OWNER_DECISION_REQUIRED for that row and fix the others.

Hard gates (STOP on failure):
- byte ledger: `npm run build` passes its computed gates with no image, slot or block over its limit;
  boot stays 101 + 111 = 212 sectors; every level image 2,048 / 2,048 B; report every size that moved.
- frames: when rendering, sprites, characters drawn per frame or colours per frame change, the quick check
  on capital Spread NORMAL and capital-960 (AGENTS.md "Gate policy"): worst frame <= 32,568 cycles (hard
  gate), report against the 31,500 target.
- tests: focused tests for the changed art (pins in tests/gfx-pins.test.mjs and the area's own tests,
  updated only as stale expectations of this change, one justification line each), then the full
  `npm test` saved from the final HEAD and audited A/B/C against main; B must be empty.
- the critic set: `node scripts/critic/capture.mjs --out=~/Projects/cache/vs65/gfx-critic/round-<N+1>-<TASK>`
  on the final HEAD; the poses of the fixed area show the change and every other pose's PNGs are
  byte-identical to round <N> unless the change explains it (compare SHA256SUMS, list each difference).

Deliver: commits `[codex] ...` on the task branch, play ATR under build/play/<TASK>/, the new set's path and
SHA256SUMS, before/after crops of each fixed row, the report with `Werdykt: ...` first and a Polish summary.
OWNER-SMOKE CANDIDATE until the owner smokes it.
```

After the fixers of a round are merged, capture `round-<N+1>` on `main` and
start a new critic task for it. Done when the critic reports nothing above
`minor`.
