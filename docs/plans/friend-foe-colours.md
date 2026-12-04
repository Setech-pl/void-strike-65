# VS65-185 · Friend/foe colours

The owner's rule of 2026-12-04 ([decision](../decisions/2026-12-04-friend-foe-colours.md)):
the player ship, friendly objects and the player's shots keep the friendly
family, and every enemy wears a hostile hue family on every level palette.
This document says how the palette meets the rule, how it is measured and
what is left. Status: OWNER-SMOKE CANDIDATE.

## 1. Families

A colour's family is its Atari hue nibble, shown in the Atari800 PAL palette
(`scripts/atari800-pal-palette.mjs`):

| Hues | Family | Who |
| --- | --- | --- |
| 0 | neutral | the player's white ship, highlights `$0E`/`$0C`, black |
| 1 (and F) | amber | the pickup capsule's gold `$1C` only (owner decision 2026-09-28); the boss laser's warning |
| 2-6 | **hostile** | orange-red, red, magenta, purple, violet: every enemy |
| 7-B | **friendly** | blue-violet, the allied steel (hue 8), azure, the player's mint `$AE`, sea green |
| C-E | green/olive | nobody in the battle (the VOID LANCE's ready green `$CA` on the player, owner decision) |

The boss art keeps its own rule (`scripts/boss-art-rules.mjs`: no colour within
45° of the allied steel's hue).

## 2. What draws what

The ANTIC 4 gameplay field has four colour registers. The friendly side owns
`COLPF1` (the allied steel, hue 8, per level `$86`/`$88`/`$8A`; the stars) and
`COLPF2` (the player's mint). The enemy side owns `COLPF3`, the region's
hostile hue, published once per gameplay start. `COLPF0` is the level's
highlight, which both sides use: never a friendly hue.

| Object | Before (VS65-184) | After |
| --- | --- | --- |
| Stock Wingman | `COLPF3` | unchanged |
| Stock Interceptor | `COLPF1` steel arms, `COLPF3` pods, `COLPF0` hub | `COLPF3` X, `COLPF0` rotor tips and hub |
| Level Light looks (`payload.appearances`) | `S` pixels in `COLPF1` | `S` drawn in `COLPF3` by the compiler (`LIGHT_LOOK_PIXEL`); L2 escort, L3 split-wing markings in `COLPF0` |
| Lockbolt (rest) | Split recipe: `COLPF1` body, `COLPF0` tips/core | `COLPF3` body (20 px), `COLPF0` tips and cockpit (6 px) |
| Lockbolt (armed) | `COLPF3` stripe through a `COLPF1` body | `COLPF0` X (26 px) over `COLPF3` (8 px): the brightest look |
| Hostile shots | `COLPF0` head, `COLPF1` tail (white-first, VS65-50) | `COLPF3` body, `COLPF0` on each pulse's leading row only (compiler) |
| BROADSIDE shell | `COLPF1` body, `COLPF0` head (both hulls) | `%11` body: enemy hull `COLPF3`, allied hull `COLPF2`; `COLPF0` head |
| Raider, Heavy Interceptor | region hue (`COLPM1/2`) | the new region hues |
| Bomber | green ramp `$C8/$C6`, critical `$28` | region ramp, critical `$28` |
| Enemy capital | `COLPF3` mass, two `COLPF1` seam pixels | unchanged (1 % of its pixels) |
| Boss laser | warning white `$0E` / gold `$1C`, beam `$4A` | warning `$16` / `$1A`, beam `$4C` |
| Citadel gravity guide | `$D7` glyph: `COLPF0` white core, `COLPF3` edges, 8 rows | `$3C`: `COLPF3` centre, rows 0 and 4 only |
| Player death flash | `$1E`, `$3C`, `$82`, `$80` on consecutive frames | `$34`, `$34`, `$32`, `$32` |

## 3. The palette

| Region (levels) | `COLPF3` | Bomber full / HP 2 / HP 1 | Highlights `COLPF0` |
| --- | --- | --- | --- |
| Breaker (1-3) | rose `$3A` | purple `$58` / `$56` / `$28` | `$0E`, `$1E`, `$3E` |
| Citadel (4-6) | violet `$6A` | dark magenta `$46` / `$44` / `$28` | `$0E`, `$5E` (was `$7E`), `$6E` |
| Spine (7-9) | magenta `$4A` (was teal `$9A`) | dark violet `$66` / `$64` / `$28` | `$0E`, `$2E` (was `$9E`), `$0C` |
| Bastion (10-12) | rust `$2A` (was olive `$EA`) | magenta `$48` / `$46` / `$28` | `$0E`, `$3E` (was `$EE`), `$0C` |

- campaign.json `regions[].hue` and `regions[].bomber` are the sources;
  `applyCampaignLevel` writes them into each level (the hue replaces the level
  file's heavy-look colour; the Bomber ramp fills look bytes 2-7). L7's file
  still says `$9A`; the region hue overrides it.
- The Bombers: each 66-130 (Atari800 RGB distance) from its region's hue,
  61-114 from the critical `$28`, 60-62 from the neighbouring regions'
  Bombers, at least 33 from any other; none in hue 1 (the capsule), hue 8 (the
  ally) or hue C (the old green). The search over hues 3-6 at luminance 6-8
  could not keep all four 40+ apart at full luminance 8: hues 4-6 are only
  27-59 apart there, so two Bombers (Citadel, Spine) take luminance 6.
- Validators: the heavy-look colour (`scripts/enemy-roster.mjs`) and
  `look.bomber` (`scripts/level-compiler.mjs`) accept hostile hues 2-6 only
  (the Bomber 3-6: hue 2 is the critical's).

## 4. Measures

`node scripts/friend-foe-colours.mjs --base=<commit> --out=DIR
[--captures=DIR --base-captures=DIR]` writes `L01..L12.png` (each enemy and
friendly sprite before and after on the level's palette, and the boss band
from a gauntlet critic pack), `region-types.png`, `boss-lasers.png`,
`measures.json` and `measures.md`. The VS65-185 run against `cb01c51` (the
base):

| | Before | After |
| --- | --- | --- |
| Largest share of an enemy sprite's pixels in the friendly family, per level | 50-100 % | 1 % (the enemy capital's two seam pixels); 0 % on every Light, Heavy and shot |
| Hostile-hue share of enemy bolts | 0-80 % | 67-100 % |
| Bolt mean colour to the player's mint (RGB) | 58-112 | 100-143 |
| Boss laser on black (contrast) | warning 13.7 / 9.1, beam 5.6 | warning 2.7 / 6.0, beam 8.5 |

`tests/friend-foe-colours.test.mjs` holds the rule: no enemy Light, region
type, Heavy or hostile shot pixel in a friendly or green hue; every enemy at
least 50 % hostile (the armed Lockbolt, a 4-frame blink, excepted); the
Bombers apart; the bolts hostile and 60+ from the mint.

**Same-level Light looks** now differ by silhouette and by where the
highlight sits. With `COLPF1` gone an enemy has two colours, so the
mean-colour distance between two looks on one level is 0-29 (it was 0-20
before: colour mixture was never what told the stock looks apart). The two
looks that differed only by their steel pixels (L2 escort, L3 split-wing) keep
those pixels in the highlight.

## 5. The planned region types

VS65-177 proposed four recipes for the eleven region types, three of them
using `COLPF1`. Under the rule only `COLPF0` and `COLPF3` remain, so a recipe
maps the grid's highlight / structure / hostile digits onto W or R, and every
recipe keeps the hostile hue at 50 % or more. `planRegionTypes()` searches the
mappings for the levels' pools (VS65-177's schedule without L1):

| Type | Recipe (1-2-3) | `COLPF3` share |
| --- | --- | ---: |
| Lockbolt (built) | - | 77 % |
| Scuttle | WRW | 81 % |
| Spire | RWW | 81 % |
| Shutter | WWR | 73 % |
| Bracket | RWR | 94 % (lamps W) |
| Barb Mine | WRR | 100 % |
| Sever | WRW | 56 % |
| Harpoon | RWW | 79 % (lamps W) |
| Rail Jack | WRW | 83 % |
| Gatekeeper | WRR | 100 % |
| Sledge | RWW | 63 % (lamps W) |

Every same-level pair differs in at least 36 % of its silhouette; where the
silhouettes differ least (under 60 %) the colour mixtures are at least 9 apart.
VS65-177's colour-only floor of 30 depended on the allied steel and cannot be
met with two registers. The wave lock admits one region wave at a time, so two
region types never share the screen today. If the owner wants a colour floor
as well, the options are a tinted highlight on L4/L7/L9/L10/L12 (the white
levels), or holding back one region type per level. Both are owner choices,
not part of this task.

## 6. Left as it is

- The enemy capital's accent glyph keeps two steel seam pixels and the enemy
  turret its steel barrel (VS65-58 art): 1 % of the hull, below the rule's
  dominance.
- The armed Lockbolt is highlight-dominant for its 4-frame blinks: the warning
  must be its brightest look (critic round 3 m1).
- The boss laser's warning shares hue 1 with the pickup capsule, at different
  luminance (`$16`/`$1A` against `$1C`); it was gold `$1C` itself.
- The Lockbolt's hit flash: a survived hit clears bit 7 for 3 frames and turns
  `COLPF3` pixels to `COLPF2` (mint). With a `COLPF3` body the flash shows on
  every pose; VS65-178's Split body had no `COLPF3` pixel at rest, so 8 of 9
  hit frames showed nothing (critic round 3 M3).
