# Void Strike 65 art direction

Void Strike 65 is worn military science fiction rendered within stock Atari
65XE constraints. It is unofficial and non-commercial, and must not imply
official affiliation or endorsement.

## Visual language

- Space is black, with restrained star density and clear combat silhouettes.
- Allied machinery uses cold steel, pale highlights and dark seams. "Warm
  engine accents" for the player ship is RETIRED (owner decision, 2026-09-28,
  `plans/pickup-colour.md` §7 item 6): the amber `P3` plume the phrase
  described never reached a pixel, because every plume bit lay under a hull
  bit, and `PLAYER3` belongs to the pickup capsule now. `COLPM3`'s warm `$28`
  remains the idle `COLPM3` value in capital. The player explosion uses the
  register for its warm outer mask.
- **Friend and foe (owner rule of 2026-12-04, VS65-185,
  [decision](decisions/2026-12-04-friend-foe-colours.md),
  [plan and measures](plans/friend-foe-colours.md)).** The player ship (white
  `COLPM0`), friendly objects (the allied steel `COLPF1`, blue hue 8; the stars)
  and the player's shots (mint `COLPF2`) keep the friendly family. Every enemy
  uses a hostile hue family - Atari hues 2-6, orange-red to violet - on every
  level palette; two enemy types may differ in shade, never fall into the
  friendly blue. Hue 1 is the pickup capsule's gold and no enemy wears it.
  `tests/friend-foe-colours.test.mjs` holds the rule on the shipped data.
- Hostile machinery uses dark metal and its **region's hue** (critic round 0
  row 9, owner decision 2026-11-22, option (a); `OWNER-SMOKE CANDIDATE`; in the
  Citadel fight the ring's `COLPF3` is forced to violet `$6A` by the owner's
  decision of 2026-11-25, which overrides row 9 there): one
  hue per region - R1 Breaker (levels 1-3) rose-red `$3A`, R2 Citadel (4-6)
  violet `$6A`, R3 Spine (7-9) magenta `$4A`, R4 Bastion (10-12) rust `$2A`
  (VS65-185: R3 was teal `$9A`, between the allied steel and the mint, and R4
  olive `$EA`, in no enemy family). campaign.json `regions[].hue` is the
  source and the compiler writes it into each level's heavy-look colour byte;
  every non-Bomber Heavy (plain and armoured Raider, Heavy Interceptor) wears
  it in `COLPM1`/`COLPM2`, and `director_init` publishes it as the gameplay
  DLI's `COLPF3` (the Lights, the enemy capital hull and its rotor pods, enemy
  shots, the boss ring under the band). The Bomber wears its region's own ramp
  (below). Until then the hull accents were burgundy/red (`$44`/`$46`) in
  every region. Hostile weapon visuals belong to the weapon class, not to the
  hull colour (owner decision 19); their body is the level's hostile hue
  (VS65-185).
- **Enemy art never draws `COLPF1`.** An enemy Light look has two colours:
  `R` (`COLPF3`, the region's hue) and `W` (`COLPF0`, the level's highlight,
  white or a warm tint, never the ally's hue: L5 `$5E`, L8 `$2E`, L11 `$3E`
  since VS65-185). The level compiler draws a look's `S` pixel - steel until
  VS65-185 - in the hostile register like `R`, so no level file can bring the
  ally's blue back.
- Damage uses short, local flashes and fragments; it must not repaint the global
  palette or obscure the HUD.
- Pixel shapes favor readable mass, panel rhythm, and negative space over tiny
  lettering or decorative noise.

The loader preserves the owner-approved capital-ship profile, three engine
groups, title, and studio footer. It uses mixed ANTIC F/E with two
palette-zone DLIs. Gameplay does not add another DLI or PMG multiplexing merely
for a local colour effect.

The production frontend follows the accepted H3.1 Showcase Tactical Lite
system. `VOID STRIKE 65`, section headings, and score values use amber `$1E`;
ordinary data uses white `$0E`; structural accents use steel `$84`; active
actions use green `$DE` (`$D8` until VS65-50: the critic's round 0 read the
olive `$D8` as a disabled entry; `$DE` keeps the hue at white's luminance,
OWNER-SMOKE CANDIDATE); and the Game Over alert replaces steel with `$46`.
No screen uses a fifth foreground colour. The custom angular font and 3x2 menu
Player Fighter share one `$4800` charset and remain readable at native Atari scale.

### Main-menu background stars (owner decision A', 2026-09-23)

The MAIN MENU sits in front of a sky of sixteen small single dots. Sixteen and
not the thirty-odd the mockup drew: the sky is paid for in packed bytes of the
boot transport, and sixteen is the largest one that fits the single boot sector
the owner spent on it (`diagnostics/menu-stars-alternative-a-boot-sectors.md`).
It is a thin sky on purpose. OPTIONS,
TOP SCORES, GAME OVER and PAUSE have none: the menu is the one screen the player
looks at with nothing happening, so it is the one screen that earns the motion.
The layout is otherwise untouched - same title, same items, same blue bars with
the small fighter, same hint line.

The dots fill the empty areas only: above the title, both sides of the bars and
the fighter, the band between EXIT and the hint line, and below the hint. Every
star keeps at least one empty character cell from any text, bar or fighter cell,
measured in the display grid rather than in screen RAM, because the menu is a
mixed-mode display list whose rows are not laid out in display order.

Two tones, both already in the list above: white `$0E` for ten of them and
structural steel `$84` for six, so roughly 60/40. Five twinkle on a twelve-step
cycle - bright, dim, off, dim, bright - each with its own phase offset, so the
sky never blinks in unison. The remaining eleven are steady.

The first owner smoke (2026-09-23) accepted the sky and rejected the speed: one
step per frame made a whole twinkle 0.24 s, which read as a flicker. A step now
holds for four frames, so the cycle is 48 frames - bright 24, dim 16, off 8 -
and lands a little under a second. The shape and the per-star phase spread are
unchanged; only the clock is slower.

**The dim step is steel, not a dim white, and only white stars twinkle.** The
menu already spends all four playfield registers (`$0E` white, `$1E` amber title,
`$84` steel, green active option) and the rule above stands: no fifth foreground
colour, and no second DLI for a local colour effect. So a twinkling star's dim
step is the menu's own steel, which is luminance 4 against white's 14 and reads
as a star fading rather than as a star changing hue. Steel stars have nothing
dimmer to fade to, so they are the steady ones. This is a deliberate compromise,
not an oversight; `tests/menu-stars.test.mjs` pins it.

Positions, tones, shapes and phases are chosen once at build time from the seed
in `assets/graphics/frontend-h31.json`, so the sky is the same on every boot and
reproducible from Git. It is never re-randomised per boot.

## Gameplay palette ownership

The fixed HUD remains legible and visually separate from the ANTIC 4 gameplay
field. Stars, hulls, Player Fighter weapon pixels, Hostile weapon pixels, pickups, and
effects use existing playfield banks and PMG registers. A local object must not
change the global palette in a way that recolours other objects.

**`COLPM3` is the pickup capsule's in `OPEN`, and it holds the boost colour
gold `$1C`** (owner decision, 2026-09-28, `plans/pickup-colour.md` §7 items 1-2
and 7-8; the colour itself decided 2026-09-29 after the hardware smoke of gold
`$1C`, cyan `$AC` and orange `$2C`). It is the one register a
gameplay object holds alone, and it exists because the alternative — sharing
`COLPF3` with the Light Wingman and the Interceptor — made a booster mark read
as an enemy, which no palette choice could undo. Nothing else may write it
while a capsule can be on screen: not the shield pulse (§7 item 8), not a
per-frame effect. The player explosion's `P3` outer mask wears whatever
`COLPM3` holds in the state it dies in, by design and without switching.

Player Fighter weapon colours are:

- normal projectile: mint (`$AE`);
- Spread Shot centre, left, and right projectiles: the same mint Player Fighter colour;
- Rapid Fire projectile: the established Player Fighter mint (`$AE`).

**Mint `$AE` reverses decision U's yellow `$1E`** (owner, 2026-10-06, plasma FX,
`docs/plans/plasma-fx.md` §14) for the whole of `COLPF2` at once: the shots, the
allied hull details, the capital explosion core and the stars of each level's
yellow-sky sector (now mint). The rule below stands with the new byte.

**`COLPF2` is shared, so Player Fighter weapon colour is fixed**
(owner decision U, 2026-09-20; the byte is `$AE` since 2026-10-06). In the gameplay field `COLPF2` is the register
for pixel value `%11` in a positive screen code, and three live objects besides
player projectiles render in it: the debris-destruction effect in its yellow
flicker phase, the allied capital-hull glyphs `allied_service`,
`allied_turret_housing` and `allied_turret_muzzle`, and the capital explosion
core in its `pf2`-banked cells. The declared-but-unemitted allied capital shell
would be a fourth. Recolouring `COLPF2` for a local effect therefore repaints
other objects, which the rule above forbids. Consequently the **permanent
booster level (decision N) is signalled by shape and sound, never by colour**:
a thicker or doubled bolt per level out of the player projectile glyph bank,
and a different firing sound per level. Shape reads when the player watches his
shot and sound when he does not, so both are kept; neither is redundant.

Hostile projectile colour and shape are properties of the EnemyArchetype
`weapon_class`, independent of the emitter's hull colour (owner decision 19,
`OWNER-SMOKE CANDIDATE` roadmap 4.4c). Each class is one authored one-cell
glyph in `assets/graphics/fighter-weapons.json` (`hostileWeaponVisuals`).
**VS65-185 (the friend/foe rule; critic round 3 M2: L1's white bolts read
1.12:1 against the player's mint):** a hostile shot is always published with
the hostile attribute, so its `%11` pixels show `COLPF3` - the level's hostile
hue - and its `%01` pixels `COLPF0`, the highlight. The body is `%11` and the
highlight is only the leading tip: the compiler keeps `%01` on the last row of
each run of drawn rows and draws the rest `%11`, and draws a `%10` (`COLPF1`,
the allied steel) as `%11`. The shape stays the class's:

- `PULSE` (Raider, Light Wingman): the two-pulse 2-HPOS tracer, each pulse
  two hostile rows led by a highlight row;
- `LASER` (Interceptor): a single thin 1-HPOS bolt, a six-row hostile body and
  a highlight head;
- `BOMBER` (Bomber, roadmap 4.5b candidate): a heavy shell, 2 HPOS wide, a
  flickering hostile exhaust and hull and a highlight nose; it falls at half
  the speed of the other classes.

A level's own shot marks (`payload.weapons`) obey the same rule (VS65-50's
white-first marks compile to hostile bodies with a bright head). The capital
BROADSIDE shell (glyphs 126/127) is a `%11` body and tail and a white head
(VS65-185): the enemy hull's shells show `COLPF3`, the allied hull's `COLPF2`,
the player's mint (both still hurt the player). VS65-50 had made the body
steel, so the enemy's shells wore the allied blue on levels 1-6; before that
it was `%11`, as now.

Spread Shot side projectiles must be identified by their symmetric fan geometry,
not by borrowing a Hostile weapon look.

## Capital ships and engines

### Allied steel changes at the halfway point (owner decision AC, 2026-09-22)

The allied hull body is pixel value 2 = `COLPF1` in the gameplay field,
written every frame by `gameplay_dli` from `GAMEPLAY_COLPF1` (`src/main.s:525`).
It is **not one value for the campaign**: levels **1-6** carry the brighter
steel **`$88`**, levels **7-12** a **darker step — `$84` or `$86`**, settled at
a later owner smoke. The **enemy colour is unchanged**, and the four enemy hull
styles still change once per region of three levels (1-3, 4-6, 7-9, 10-12).

Read it as the campaign's one long lighting cue: the allied fleet is further
from home in the second half and lit worse, while the enemy stays exactly as
bright as it always was.

`COLPF1` is **shared** in the gameplay field — enemy accents, the hostile
`PULSE`/`LASER`/`BOMBER` projectile trails and the Light steel arms ride on it
too, so a change to the allied steel recolours all of them. The session that
picks the darker step must show them together; see
[plans/hull-set-v1.md](plans/hull-set-v1.md) §8. The frontend's own steel
`$84` of "Visual language" above is a **different** register and is untouched.

Both capital hulls must remain continuous through prow, forward modules, combat
modules, aft modules, and engines. Overlays may not leave blank segments,
vertical lines, stale glyphs, or wrap artifacts.

The accepted gameplay set keeps the existing PMG and character footprints: the
Player Fighter reads as a narrow top-down fighter, the Heavy Raider is a
monochrome double-width PMG body with a crescent silhouette and a single hostile
colour, and capital armour uses the fixed glyph range 59-89. H4.1 debris remains two characters by eight scanlines in glyphs
110-117, with four asymmetric white/steel silhouettes. Fighter and capital
explosions retain exactly six phases and their existing timing.

Heavy kills use the staggered character effect pool. The four fragments start
with the hot core glyph for four gameplay ticks, then switch to their smaller
fragment shapes and sparks. The hot glyph uses the active `COLPF3` accent and
the `COLPF0` centre colour.

The accepted H4.2 C INDUSTRIAL capital set keeps CLEAN's stable mass plates but
adds bounded construction detail: horizontal allied ribs, service seams and
hatches, plus deeper enemy channels and apertures. Detail must form connected
ship structure across neighbouring glyphs; checkerboards, dithering, and
singleton surface noise remain prohibited.

Engine banks have exactly two phases: `dim` and `bright`. Each phase lasts eight
active PAL frames, producing a 16-frame loop. The phases change only the engine
pixels while preserving the established hull silhouette and backing behavior.
Both phases draw two vertical nozzle streaks per cell. The allied bank uses
steel|mint|mint|steel and mint|white|white|mint. The enemy bank keeps its white
streaks in both phases and alternates the sides between steel and the hull's
regional colour. This softens the enemy bank's flicker while preserving its
two eight-frame phases and the half-white bright phase.

## Enemy visual roles

- **Heavy Raider** — monochrome PMG body on `P1`/`P2`, double-width, one hostile
  colour, no second overlaid colour layer. The M3-H armoured profile uses
  broader plated wings and its own violet `$68`; assault keeps its original crescent
  and `$44`. Both use the same 14-row frame, collision bounds and PMG slots.
  Source: `enemy-roster.json` → `heavyLooks.armouredRaider`, or a level's
  `payload.heavyLook`; `node scripts/heavy-look-preview.mjs` rebuilds the sheet.
  Damage variant C removes a connected notch from one wing/side at 2/1 HP:
  15 then 19 cumulative bitmap pixels. Collision bounds stay unchanged.
  The source triples are `heavyDamage` in the same JSON;
  `node scripts/heavy-damage-preview.mjs` renders intact/stage1/stage2.
  Bomber HP1..5 colours are the region's ramp (VS65-185; level look bytes
  2-7 from campaign.json `regions[].bomber`): orange-red `$28` at 1 HP, the
  full colour two luminance steps darker at 2 HP, the full colour at 3-5 HP -
  Breaker purple `$58`, Citadel dark magenta `$46`, Spine dark violet `$66`,
  Bastion magenta `$48`; never its region's hue, the capsule's gold or the
  ally's. The mutually exclusive +4 flash/charge stays. Base luminance never
  exceeds 8; flash/charge never exceeds 12 or spills hue (the compiler checks
  it). Until VS65-185 the ramp was green `$C6/$C8` in every region.
- **Light Wingman** — small 2x1 character enemy in the gameplay charset, glyphs
  120-121, installed at runtime in colour 3 with the hostile bit. It allocates
  no PMG player.
- **Interceptor** (`OWNER-SMOKE CANDIDATE`, roadmap 4.4b visual identity) —
  Light renderer class, so a character enemy with no PMG player, sharing glyphs
  120-121 with the Wingman; `light_update` installs the art of the selected
  archetype. It is an X/quad silhouette in the region's hue (`COLPF3`) with
  highlight (`COLPF0`) rotor tips and hub (VS65-185: the arms were steel
  `COLPF1`, the allied blue). The Wingman stays a one-colour swept wing in the
  region's hue, so the two read apart by silhouette and by the X's highlights. Since roadmap 4.4c
  the Interceptor fires the thin `LASER` bolt and the Wingman the `PULSE`
  tracer (see the weapon colours above).

## Pickups

The accepted fighter-sector pickup is a **solid 16-scanline PMG mark**: one
`PLAYER3` image, eight colour clocks wide at `SIZEP3 = 0`, drawn in `COLPM3`.
It is one solid shape, not a phased character capsule and not a per-type glyph.

**`COLPM3` is the capsule's own register in `OPEN`, and the capsule is the only
object that may wear it there** (owner decision, 2026-09-28,
`plans/pickup-colour.md` §7 items 1-2). It was the GTIA fifth player until
then — missiles `M0-M3` at `PRIOR=$10` — whose only possible colour register is
`COLPF3`, the register the Light Wingman's whole wing, the Interceptor's rotor
pods and the enemy capital mass already wear. **A pickup must never read as an
enemy**, and no palette choice could fix that while the register was shared. A
capsule appears only in open fighter space, never over a capital hull, so
`COLPM3` defaults to `$28` throughout capital and follows the explosion's
fire palette while the player is dying. `M3` is reserved in the three-slot
broadside pool. Production admits two slots, `M1` and `M2`, which use bright
gold `$1C` for the warning and the missile impact. Gameplay start and Heavy
recycle publish gold while the player planes are empty. Heavy spawn and boss entry
publish their respective palettes. `PRIOR` is `$00` for the whole of gameplay.

Exactly one footprint may be visible for each active logical slot; the image
must not hold for several frames and then jump by eight scanlines.

Because the mark is a single PMG colour, pickup **type** is communicated by
**silhouette**, not by casing colour or a letter symbol: Rapid Fire is a square
capsule with a window and a 2x4-clock core in it (VS65-124: the plain vertical
slot read as a letter O), Spread Shot a boxier casing carrying a three-shot fan, and
Shield a crest tapering to a point. These are the original capsule shapes from
`assets/graphics/entity-effects.json` reduced to one bit per colour clock; the
original also distinguished types by colour, which a one-register mark cannot
reproduce. All three wear the one **boost colour — gold `$1C`**, and so does
the asteroid run's **score diamond** (VS65-51, owner decision 2026-11-21: it
was rust `$28` and read as a hazard; its diamond silhouette tells it from the
weapon capsules and the life cross) (owner
decision, 2026-09-29, at the hardware smoke of the three review builds), which
is what the mark means. Hue 1 is the Player Fighter's own projectile hue, so the
mark reads as *player energy*: it is deliberately an allied hue, three steps
from the enemy accent's hue 4 and five from Bomber green, and its luminance C
sits one step below the `$0E`/`$1E` highlights so it reads as neither a star nor
a shot. Booster HUD state must make the active booster unambiguous, and the
Shield BOOST bar and its solid steel/white Player Fighter pulse must stay
distinguishable from both weapon boosters and respawn blinking.

When the Player Fighter overlaps the mark, its set `P0` hull bits remain in the
foreground: GTIA orders players `P0 > P1 > P2 > P3` whatever `PRIOR` holds, and
the ship is one `PLAYER0` image. Zero bits in the Player Fighter PMG mask are
transparent and must leave the mark visible; a restored black playfield
rectangle or a clipped edge is never an acceptable substitute for pixel-level
overlap.

Visual review covers empty space, both hulls, module boundaries, prow, engine
banks, and display-list wrap.

## Motion and effects

Spread Shot begins as a compact Player Fighter salvo and opens into an immediately
readable medium-width, symmetric fan. Side shots move smoothly by equal and
opposite horizontal increments while all three continue upward at the normal
weapon speed. Normal and Spread use the normal eight-event burst envelope;
Rapid uses a longer ten-shot burst as well as its faster in-burst cadence.

Breakups are brief and local. Debris uses two shapes and two tumble phases;
Raider breakup preserves the recognizable wings, central body, and red eye.
Transient effects are erased in reverse layer order and may not damage hulls,
stars, HUD characters, or the gameplay charset.

Editable declarative sources under `assets/graphics/` remain authoritative for
generated Atari art. Runtime captures are unenhanced emulator output and must
never be replaced by concept art or a hand-corrected mockup.
