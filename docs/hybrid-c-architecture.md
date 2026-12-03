# Hybrid C/cc65 architecture

Status: **Hybrid C Director is owner-accepted and is now the project
foundation.** Branch `experiment/hybrid-c-director` contains the accepted
Director plus the first follow-on increment: C owns the sector/high-level enemy
lifecycle boundary and describes the current Raider through a compact
`EnemyArchetype` (accepted at `2df89da`). The Light Wingman (record 1,
`ed72e25`/`5f2f3ae`) is owner-accepted; see [STATUS.md](STATUS.md).

Evidence is recorded in
`docs/diagnostics/hybrid-c-director-behavior-ab.json`,
`docs/diagnostics/hybrid-c-director-native-control-flow-fix.json`,
`docs/diagnostics/hybrid-c-director-pal-ab.json`, and
`docs/diagnostics/hybrid-c-lifecycle-enemy-archetype-foundation.json`.

## Purpose

The hybrid model assigns high-level, extensible game policy to cc65 C while
retaining the deterministic Atari hardware kernel in ca65. Migrations preserve
existing behavior first. Hardware-sensitive execution and publication remain
in ASM; C decides what high-level transition or action should occur.

## C responsibilities

`src/c/director.c` owns the existing Encounter Director:

- its twelve-byte semantic state, phases and timers;
- Level 1 scheduling, deferral, completion and difficulty tables;
- admission/intensity accounting and its private `5*x+1` RNG;
- existing event, pickup-policy and variant decisions.

`src/c/lifecycle.c` now owns:

- authoritative high-level sector state at `$4EA5`;
- fighter state and the existing capital entry, phase and exit transitions;
- the explicit future boss-state handoff contract;
- authoritative Raider archetype, active/member-state, HP and live-count fields;
- existing two-Raider admission, retirement, damage and recycle decisions;
- a compact ASM-readable cache derived from the selected archetype.

The current `EnemyArchetype` contract is deliberately 8-bit-oriented and is
not a speculative entity framework:

```c
typedef struct EnemyArchetype {
    uint8_t hit_points;
    uint8_t movement_behavior_id;
    uint8_t fire_policy_id;
    uint8_t burst_count;
    uint8_t burst_interval_frames;
    uint8_t post_burst_easy_frames;
    uint8_t post_burst_medium_frames;
    uint8_t post_burst_hard_frames;
    uint8_t renderer_class;
    uint8_t weapon_class;
    uint8_t score_bcd;
    uint8_t director_value;
} EnemyArchetype;
```

Record 0 is Raider: HP 1, Raider cross/pursuit behavior 0, PairShot
burst policy 1, 5 shots at 15-frame intervals, post-burst pauses 60/50/40,
two-Heavy-PMG renderer class 1, red PairShot weapon class 1, BCD score `$10`,
and Director value 1. Both current Heavy slots select that record.

Record 1 is the Light Wingman (owner-accepted M1): HP 1 (the
Heavy is already at the one-hit minimum, so "lower HP" is equal HP),
wingman-follow behavior 1, single-shot policy 2, burst count 1 with no
interval, pauses 96/80/64 frames for EASY/MEDIUM/HARD, character 2x1 renderer
class 2, red PairShot weapon class 1, BCD score `$05`, Director value 1. The
Light is admitted together with each Raider formation, so it consumes no extra
Director request; its Director value is recorded for later wave budgeting.

Record 2 is the Interceptor (`OWNER-SMOKE CANDIDATE`, roadmap 4.4, full
pursuit): HP 1, pursuit behavior 2, double-tap policy 3 (burst 2 at a 10-frame
interval), post-burst pauses 56/44/32, character 2x1 renderer class 2, red
PairShot weapon class 1, BCD score `$15`, Director value 1. It has no leader:
it enters at X 124, descends 2 lines per frame and every other frame steps one
4-HPOS cell toward `player_x & $FC`, clamped to 48-200.

C additionally owns the single Light record in `$8100-$8105`: state, HP, X
(four-aligned HPOS), Y, fire timer and leaderless latch; the formation is a
fixed centred offset behind Heavy slot 0. The ASM kernel owns only the render cache (screen pointer, two backing
bytes) and two scratch bytes of that block; C writes the render cache solely
at game initialization, when the playfield is rebuilt.

## Enemy classes and Light slot ownership

Normative, owner-fixed (owner decision 15, 2026-09-16). Do not reopen without a
new owner decision.

**Heavy class.** PMG players `P1`/`P2` belong to the Heavy enemy class. They are
never allocated to a Light-class enemy. A Light-class enemy must not be
implemented as a smaller PMG Raider.

**Light class.** Light-class enemies use the character renderer
(`ENEMY_RENDERER_CHARACTER_2X1`) and allocate no PMG player. The capacity is:

```text
LIGHT_SLOT_COUNT = 4        ; the declared FORMAT: four SoA slots
LIGHT_CEILING_SWARM = 4     ; how many a SPACE/SWARM sector may fill
LIGHT_CEILING_ELITE = 1     ; with a Heavy formation on screen: its escort
LIGHT_CEILING_CAPITAL = 0   ; CAPITAL is fighter-only
```

Format and ceiling are separate on purpose (roadmap4.6, owner decision23).
The current runtime uses C's `subtype_ceiling_light={4,1,0,1}` and takes the
minimum of the subtype and each authored sector's cap. M3 final tuning raises
only SWARM3→4; level1 still authors3. The existing59-B HYBRID_LIGHT_SLOTS at
$7FC5-$7FFF, state/cache arrays and four-slot ASM loops are unchanged. Three
appearance pairs are shared by matching look keys; a fourth distinct live
look is not promised, and admission still refuses unsafe pair replacement.
Four path Lights with volley are native PAL measured at32224 cycles worst
across E/M/H (target31500, hard32568). No PMG player, slot/state byte or new
frame scan is allocated. [Combined handoff](diagnostics/m3/final/report.md).

#### Superseded: capacity before roadmap 4.6

`LIGHT_ACTIVE_MAX = 1` was the capacity from owner decision 15 until roadmap
4.6's Light multiplicity. The accepted runtime at `b4b942e` went further back
still: it hardcoded `Light == Wingman == enemy_archetypes[1]` and had no
`light_archetype_offset` at all.

#### Light slot selection contract — `OWNER-SMOKE CANDIDATE` (roadmap 4.4)

Owner decision 18. The single Light slot is **explicitly
archetype-selectable** — `Wingman OR Interceptor`, never both. No code
hardcodes "Light == archetype index 1".

- **Selection byte.** `light_archetype_offset` (`$810C`, C-owned) holds the
  byte offset of the selected record in `enemy_archetypes[]` (`12` = Wingman,
  `24` = Interceptor). C reads fields as a constant field base indexed by that
  plain lvalue; ASM scores a kill with `ldx LIGHT_ARCHETYPE_OFFSET` and
  `adc LIGHT_SCORE_BCD,x`, which keeps the 17-byte BROADSIDE pad exact.
- **The Light lifecycle holds no ordering logic.** The Light admission inside
  `enemy_c_spawn_raiders` and `enemy_c_light_tick` only read the selection. The
  admission admits exactly the archetype it is given; it has no memory of
  earlier archetypes and no per-admission toggle (the `32f2c20` alternation is
  rejected). A Light still active keeps its archetype and lifecycle.
- **Selection is a separate, provisional concern.**
  `encounter_light_schedule_advance()` is the only writer of the byte. It reads
  the data table `{WINGMAN, INTERCEPTOR}` at `encounter_light_index` (`$8119`,
  `HYBRID_ENCOUNTER_STATE`, reset in `lifecycle_c_init`) and advances it,
  wrapping. It runs only when the slot is free. This is **smoke scheduling, not
  a gameplay contract**; roadmap 4.6 (Director-owned wave composition) replaces
  the table and its counter, and nothing may depend on its order. No existing
  state could index it: `STATE_EVENT_INDEX` advances per Director event, not
  per Light admission.
- **Per-archetype Light state.** `light_burst_left` (`$810D`),
  `light_target_x` (`$810E`) and `light_post_burst_slot` (`$810F`, archetype
  offset + difficulty, resolved once at admission). No C parameters are passed;
  the C stack stays 0 B.

The 2026-09-16 `BLOCKED_PLACEMENT` experiment
([diagnostics/stage-2b2c-interceptor-blocked-placement.json](diagnostics/stage-2b2c-interceptor-blocked-placement.json))
proved the offset design; its byte basis is obsolete. Candidate accounting:
[diagnostics/stage-2b2h-light-interceptor.json](diagnostics/stage-2b2h-light-interceptor.json).

The long-term target is `2 Heavy + up to 4 Light` active threats, reached
incrementally (`1 -> 2 -> up to 4` Light slots). Do not implement that capacity
before a task requires it.

**Shared renderer.** Wingman and Interceptor share one renderer class and one
ASM kernel. Per-archetype art is data only: two 16-byte glyph tables at the
ENTITY_CODE tail, of which `light_update` copies the one named by
`light_archetype_offset` into glyphs 120/121 (`LIGHT_OFFSET_INTERCEPTOR = 24`,
cross-checked against `ENEMY_ARCHETYPE_OFFSET(ENEMY_ARCHETYPE_INTERCEPTOR)`);
codes, erase, render, backing and collision are shared. Adding a Light-class archetype must not introduce PMG allocation,
PMG multiplexing, another renderer architecture, a global compositor, or a new
raster-ownership architecture.

**Ownership split for the Light slot.** C owns archetype selection, lifecycle,
movement behavior, fire policy, HP, score and admission/recycle. ASM owns
character publication, backing/restore, PairShot publication, hot collision and
hardware-sensitive execution.

## ASM responsibilities

ca65 remains authoritative for VBI/DLI, ANTIC/display-list/raster work, PMG P0
through P3, Heavy sprite and PairShot publication, character-ring
backing/restore, hot collisions, coordinate integration/manoeuvre execution,
audio hot paths, hardware writes, low-level rendering, loader, and ATR entry.
ASM also owns damage-source mailboxes; C consumes them at one coarse lifecycle
boundary.

M3-H session 2 caches the formation's PMG body base, two member indices and
height at admission. The existing ASM spawn veneer calls C first, then
`heavy_look_install`, before either forced plane draw. The draw routine keeps
its stationary-body skip and clipping; no movement or HP policy moves to ASM.
Eight bytes at `$54BE–$54C5` hold render metadata; the existing 32-B damage
buffer stays `$549E–$54BD`. Admission resets metadata after boot staging and
before reading any cached index. The body copy remains lazy/invalid until the
content-home damage publisher installs it. A new formation always
reinstalls a whole body. Fixed cross-link operand/data bindings have linker
assertions at their actual main-link instructions and tables.

The admission-only C helper selects the armoured profile's payload colour;
ASM installs its body pointer and indices without copying a body at admission.
Render flags at `$54C3` latch appearance in bit5 independently of the runway
cutoff's movement flag; bit0 records lazy damage-copy validity.
The native plane observer derives expected rows from this appearance and the
payload plus generated clear masks, not from the cached draw operand or RAM copy.
Checkpoint2 is owner-accepted; checkpoints3–6 await final owner smoke.
The owner approved recovery A after the departure-notification byte blocker:
a resident C helper in `HYBRID_C_WINDOW_LOOK`, reached by tail calls from the
two nonlethal HP branches. Its validity/phase checks precede the read of
`heavy_departure`, which is checked-home data. A 105-byte pin preserves the
existing damage entry and all later extension/ASM addresses (two bytes pad).
No frame/row poll or movement policy changes; killed and retired members are
pruned by the existing C stage decision and ASM executor before drawing. H12 ASM, H13
24-byte tables and H14 C stage/claim policy live in checked home `$1180–$18FF`.
The resident entry shares `cc2_valid` (valid `$86B3` and gameplay `$9A=6`)
before entering any home instruction/data. Invalid requests clear safely.
This extends the plan's home placement to the new H14 C helper to stay within
250 B of total window growth, without moving an existing hot entry.

H14 uses the existing polled `heavy_breakup_pending` byte: bits0/1 request
member damage, bit7 requests death fragments. `$813F`'s former damage byte
remains reserved. No-pending LDY/BNE/RTS is unchanged. Death forcing retains
priority and clears only bit7. C derives stage from live HP, prunes requests,
then claims the shared event token. Retries may ignore exhaustion but never
rotate prediction; dual requests coalesce. Admission resets copy/stage/retry
and pending damage. H16 bodies are copied lazily once, independently stamped,
and forced through the existing current-Y renderer even during a hold.

The fixed 33-byte arena death-claim entry is a 3-byte tail call plus 30-byte
pad; masked policy sits after existing hot window code. H14 spends six of seven
pickup-tail bytes. Cold boss-head and LIFE continuation bindings move by six
bytes and remain explicitly checked; protected reservations and main hot entries
are unchanged. Neither renderer class nor collision bounds changes.

## Calling convention and ABI

`src/hybrid/c-asm-abi.s` is the stable boundary. ASM calls coarse C routines at
existing lifecycle boundaries:

- `director_init`, `director_world_row_tick`, `director_request`,
  `director_release`, `director_rng_advance`;
- `lifecycle_init`, `sector_update_first_capital`,
  `sector_update_capital_phase`, `sector_begin_complete`,
  `sector_complete_scroll_tick`, `sector_force_final_drain`;
- `enemy_spawn_raiders`, `enemy_retire_member`,
  `enemy_apply_pending_damage`, `enemy_recycle`;
- `enemy_light_tick` (once per gameplay frame; returns the fire decision of
  the selected Light archetype) and `enemy_light_hit` (one damage unit;
  returns lethal).

The Light kernel calls both directly from its two wrappers; formation
admission and capital gating stay inside the existing `enemy_spawn_raiders`
and `sector_update_first_capital` calls.

C calls only three semantic ASM primitives:

- `_asm_director_can_allocate()`;
- `_asm_sector_pressure_active()`;
- `_asm_director_dispatch_event()` through the existing two-byte request
  mailbox.

There are no renderer-level C crossings. One-byte arguments and returns use the
cc65 register convention; wrappers preserve registers required by their C
callers. The frame path uses normal `JSR`/`RTS`; no C call returns through an
interrupt `RTI` path. The stock cc65 Atari startup and libc are not linked.

## Shared-state ownership

| State | Authoritative owner | Location |
| --- | --- | --- |
| Director row, phase, timers, RNG, pending event, flags | C | `$80F4-$80FF` |
| sector state | C lifecycle | `$4EA5` |
| enemy archetype, active/member state, HP, live count | C lifecycle | existing `$5470-$5489` fields |
| selected archetype's ASM-facing profile cache | C lifecycle | `$8110-$8118` (moved from `$8776`) |
| Light state, HP, position, fire timer, leaderless latch | C lifecycle | `$8100-$8105` |
| Light render cache and scratch | ASM Light kernel | `$8106-$810B` |
| selected Light archetype offset, burst-left, pursuit target, resolved post-burst slot (4.4 candidate) | C lifecycle | `$810C-$810F` |
| provisional Light schedule counter — smoke scheduling only, not a lifecycle field (4.4 candidate) | C provisional schedule | `$8119`; `$811A` in the 4.5c candidate |
| temporary Heavy smoke schedule counter — smoke scheduling only, replaced by 4.6 (4.5c candidate) | C temporary schedule | `$8119` |
| selected Heavy archetype offset, formation hull colour, ticked member scalars (X, Y, direction, fire timer, turn timer) and 2 B C scratch (4.5c candidate); 4.5d adds the member hit-flash/HP latch `$8122` and the published member colour `$8123`, moving the scratch to `$8124-$8125` | C lifecycle (ASM marshals the member scalars and writes the colour to `COLPM1`/`COLPM2`) | `$811B-$8123`; `$811B-$8125` in 4.5d |
| ABI opcode/argument and C scratch | C/ABI boundary | `$86FA-$8700` |
| pending enemy damage/source mailboxes | ASM kernel | existing `$5472-$5477` fields |
| enemy coordinates, velocity, manoeuvre and projectile slots | ASM kernel | existing fixed symbols |
| frame/player/render/raster state | ASM kernel | existing fixed symbols |

The C profile cache is derived state, not a second owner: C writes it when an
archetype is selected and ASM only reads it. Release code does not write any
C-owned lifecycle field.

## Memory, stack and placement

| Component | Bytes | Runtime placement |
| --- | ---: | --- |
| ca65 ABI veneer | 117 | `$8701-$8775` |
| C profile BSS | 9 | `$8110-$8118` |
| C Light BSS (incl. 6 B ASM render cache/scratch) | 12 | `$8100-$810B`; 16 B `$8100-$810F` in the 4.4 candidate |
| provisional Light schedule counter BSS (4.4 candidate) | 1 | `$8119`; `$811A` in the 4.5c candidate |
| Heavy BSS: temporary Heavy schedule counter + `HYBRID_HEAVY_STATE` (4.5c candidate; 12 B in 4.5d) | 10 | `$8119`, `$811B-$8123`; `$811B-$8125` in 4.5d |
| cc65 low CODE | 242 | `$8B88-$8C79` |
| `EnemyArchetype` RODATA (Raider + Light) | 24 | `$8C7D-$8C94`; 38 B `$8C7D-$8CA2` in the 4.4 candidate (Interceptor record + 2 B schedule table); 50 B `$8C7D-$8CAE` in the 4.5c candidate (Bomber record at offset 36) |
| lifecycle + Light CODE | 725 | `$8C95-$8F69` (`41ace65`); 485 B `$8C95-$8E79` at `b4b942e` after the sector C moved to the window below; 635 B `$8CA3-$8F1D` in the 4.4 candidate; 563 B `$8CAF-$8EE1` in the 4.5c candidate (formation admission and profile publication moved to the arena, Light escort admission stays) |
| sector transition C (`sector_c_*`, step 4.3) | 240 | `$8602-$86F1` (`HYBRID_C_SECTOR_RAM`, 8 B free) |
| reusable runtime arena `HYBRID_C_ARENA` (roadmap 4.5M-M3 candidate; replaces the 243-B 4.5a `HYBRID_C_HEAVY` window `$7E12-$7F04`) | 1 of 832 | `$7BD0-$7F0F`, one contiguous arena for cc65 CODE (`#pragma code-name ("HYBRID_C_ARENA")`), cc65 RODATA (`#pragma rodata-name ("HYBRID_C_ARENA_RODATA")`) and explicitly assigned ca65 helpers (`.segment "HYBRID_ASM_ARENA"`, linked with the ABI veneer); its linked image is its own DFMC record landing directly at `$7BD0` (no hold, no publish copy); the only content is the 1-B `rts` record anchor `hybrid_arena_anchor`; ld65 asserts start, 832-B capacity, contents ≤ capacity and end ≤ `$7F10` (A2 display lists). 4.5c candidate: 392 of 832 B — anchor first, 19 B Heavy lifecycle veneers (`enemy_recycle`, `enemy_spawn_raiders`, `heavy_publish_hull_colour`), 339 B Heavy formation C (`heavy_publish_profile`, `enemy_c_spawn_raiders`, `bomber_turn`, `enemy_c_heavy_tick`), 33 B RODATA (temporary Heavy smoke scheduler and lane-sweep data); 440 B free; record 355 B packed, 3 sectors |
| Light ASM `LIGHT_CODE` (late publication: erase, render) | 133 | `$8F6A-$8FEE` (`41ace65`); 203 B `$8E7A-$8F44` at `b4b942e` with the debris late-publication kernel; same 203 B at `$8F1E-$8FE8` in the 4.4 candidate, 23 B tail; `$8EE2-$8FAC` in the 4.5c candidate |
| Heavy ASM `HEAVY_CODE` `heavy_member_update` (member marshalling, class emission; 4.5c candidate) | 55 | `$8FAD-$8FE3`, after `LIGHT_CODE` in the extension stream; 28 B `HYBRID_C_EXT` tail |
| Light ASM `LIGHT_RESIDENT` (update, shot, kill, glyph) | 226 | `$8776-$8857`; 229 B `$8776-$885A` in the 4.4 candidate (`ldx LIGHT_ARCHETYPE_OFFSET`); 225 B `$8776-$8856` in the 4.4b candidate (art moved out, archetype art selection added) |
| Light ASM art tables (Wingman + Interceptor, ENTITY_CODE tail, 4.4b candidate) | 32 | `$9D31-$9D50`; `$9D16-$9D35` at the emitter-independent hostile shots candidate; **`$9D2B-$9D4A` at HEAD** (`5b1b6d1`), immediately below `player_dying_tick` `$9D4B-$9D5C` |
| Light ASM lower-layer backing resolver (STARFIELD tail) | 31 | `$5D45-$5D63` |
| Light ASM score add (retired BROADSIDE pad) | 17 | `$77A1-$77B1` |
| cc65 RNG CODE | 21 | `$9D5E-$9D72` |
| Director RODATA | 158 | `$9D75-$9E12` |
| cc65 high CODE | 485 | `$9E13-$9FF7` |
| C/ABI scratch BSS | 7 | `$86FA-$8700` |
| C software stack | 0 | none |
| new zero page | 0 | none |

At the earlier `2df89da` checkpoint, totals were 1,256 bytes of C CODE, 170 bytes of C RODATA, 0 bytes DATA,
16 bytes BSS, 0 bytes software stack and 0 bytes zero page. Linked runtime is
17,521 bytes. Simultaneous feature residency is 18,914 bytes, leaving 3,273
bytes of the feature-residency safety budget. The Light M1 runtime (`41ace65`)
measures 17,452 B linked, 19,207 B simultaneous and 2,980 B safe; the accepted
`b4b942e` runtime measures 17,470 B linked, 19,295 B simultaneous and 2,892 B
safe.

At HEAD (`5b1b6d1`, destructible debris) the runtime measures **17,521 B
linked, 20,128 B simultaneous and 2,059 B safe**. The reusable tails are
`HYBRID_C_EXT` 19 B, `HYBRID_C_SECTOR` 8 B, `HYBRID_C_ARENA` 218 of 832 B,
`DIRECTOR_ABI` 0 B, `DIRECTOR_C_LOW` 3 B, pickup stream fill 7 B, A2 kernel
19 B, BROADSIDE 3 B of 6,656 B (6,653 B used) and **`ENTITY_CODE` 1 B**. The
authoritative table is the current-checkpoint override section of
[memory-map.md](memory-map.md).

`ENTITY_CODE_RESERVED_BYTES = $F00` bounds the `$9000-$9FFF` memory area, not
the real neighbour: the `DIRECTOR_C_PRE` record starts at `$9D5E`. Since this
checkpoint each of `ENTITY_CODE`, `PICKUP_CODE`, `DIRECTOR_ABI` and
`DIRECTOR_C_LOW` carries an `lderror` guard on its `__*_RAM_LAST__` against the
neighbour's first byte (`src/main.s` for the main link, `src/hybrid/c-asm-abi.s`
for the encounter-director link), and `scripts/build.mjs` refuses a negative
free tail instead of publishing it. Any commit that changes a segment's size
must state the resulting free tail in its message and in the memory-map
override section.

Light Wingman placement (2026-09-15). The first attempt placed the Light
renderer in ENTITY_CODE and overflowed its packed staging by 176 B. The
accepted runtime adds nothing to ENTITY_CODE and uses only existing records
and expanders:

1. `LIGHT_CODE` is linked with the main image directly after the measured C
   extension and appended to the existing late-compressed extension stream:
   882 B raw / 742 B packed of 960, expanded to `$8C7D-$8FEE` by the unchanged
   boot call (17 B slack before A2). After step 4.3 the composite is 642 B with
   a 257 B tail; the debris late-publication kernel (accepted in `b4b942e`) adds
   70 B of main-linked ASM to `LIGHT_CODE` (712 B raw / 636 B packed, 187 B
   tail), the documented dual use of that tail.
2. `LIGHT_RESIDENT` heads the existing pickup/collision stream, whose runtime
   start moves from `$8800` to `$8776` into documented-unowned RAM; the retired
   92 B of inert PICKUP padding and the 2-byte unreachable accounting pad are
   reclaimed, and the zero-filled image still ends at the fixed `$8B67`
   collision module (6 B slack). The stream expands after the veneer is
   published and before the loader, so no lifetime overlaps.
3. The 31-byte lower-layer backing resolver (`light_cell_resolve`) uses the
   STARFIELD resident tail; packed starfield is 1,774 B against the 1,798 B
   correction gate and 1,819 B staging limit.
4. The 17-byte BCD score add exactly fills the retired BROADSIDE entry pad,
   so every following BROADSIDE entry address is unchanged.

All Light code is resident for the whole game; it does not depend on BASIC
RAM, runtime disk I/O or a new loader record. The cost is that the extension,
pickup stream and starfield gate are now within 17/6/24 B of their limits: a
further archetype requires a new placement decision. The owner-requested smooth
1-line vertical tracking (a 2x2 dynamic glyph compositor, about 75 B) is
deferred by the owner and would be `BLOCKED_PLACEMENT` for the same reason.

The old high-C reservation still ends at `$9FF7`; `$9FFA-$9FFF` remains the
protected guard. At `2df89da` the new 520-byte archetype/lifecycle composite
used the legal post-startup range `$8C7D-$8E84`. Its 423-byte deterministic LZ
stream was
transported boot-only at `$7810-$79B6`, expanded before that range is
reclaimed for starfield staging, and never coexists there with the starfield
source. The same record now carries the whole extension composite: 712 B raw /
636 B packed at `b4b942e`, 876 B raw / 785 B packed (`$7810-$7B20` →
`$8C7D-$8FE8`, ATR sectors 166-172) in the 4.4 candidate. BASIC RAM and loader
format are unchanged.

Every build audits generated assembly for references to cc65 `sp`, `sreg`,
`regsave`, `regbank`, `tmp1..4`, `ptr1..4`, `(sp)`, and compiler/runtime helper
calls. Neither C translation unit uses any of them, so the measured stack/ZP
requirements are genuinely zero; no generic runtime was added.

## Forbidden C operations

C must not access ANTIC, GTIA, POKEY, display-list, PMG DMA or raster registers;
publish visible sprites, PairShots or the character ring; perform
backing/restore; execute hot collision loops; call the OS after takeover;
allocate heap memory; or introduce unbounded visible-frame work. New ABI calls
must describe semantic actions, not renderer internals.

## Build pipeline

```text
src/c/director.c              src/c/lifecycle.c
       | cc65                       | cc65
       v                            v
generated .s -> ca65         generated .s -> ca65
       |                            |
       +----------- ld65 with cfg/encounter-director.cfg
                                |
                  split final runtime segments
                                |
                existing DFMC / ATR packaging
```

Generated compiler assembly and objects remain under `build/`; maintained C
and headers remain under `src/c/`. The ATR transport carries the late-compressed
lifecycle record in its packed form, and startup publishes C extension, A2
kernel, glue and starfield in that required order.

Useful commands:

```bash
npm run build:candidate
npm run boot:smoke
node --test tests/hybrid-lifecycle.test.mjs tests/formats.test.mjs tests/layout-d1.test.mjs
node scripts/hybrid-director-ab.mjs \
  --asm-build=/path/to/pre-increment/build --c-build=build
ATARI800_TRACE_SOURCE=/path/to/atari800-7.1.2 \
  node scripts/runtime-wall-trace.mjs --skip-boot-smoke \
  --only-session=2-evasive-fire3
```

## Debugging and equivalence

The deterministic harness compares the accepted hybrid foundation and current
candidate with identical bytes, inputs, RNG seeds and difficulties. It retains
the original Director frame and 3,712-row semantic replays and adds a
2,400-frame lifecycle replay per difficulty. The latter checks sector sequence,
Raider admission/member selection, lifecycle fields, capital entry/exit and RNG
progression. Across 12,488 compared frames the result is zero unexplained
divergences.

The unchanged native PAL replay `2-evasive-fire3` completes 920 frames. The
candidate maximum is 28,505 cycles versus 28,479 for the accepted baseline
(+26), leaving 2,695 cycles to the 31,200 target and 4,063 to the 32,568 hard
gate. It records zero missed frames, extra VBI boundaries, DLI anomalies and
deadline overruns.

## Subsequent migration process

For each later high-level module:

1. retain the accepted build as the deterministic baseline;
2. define one coarse semantic ABI and one owner for each shared byte;
3. add only the archetype record and required high-level behavior;
4. leave hardware-sensitive execution in ASM;
5. pass build, startup, memory-boundary and artifact validation;
6. run byte/decision A/B with identical replay and RNG state;
7. rebuild native instrumentation and run the same PAL replay;
8. record linked size, simultaneous residency and gate headroom.

The first Light Wingman was added this way as the second archetype, with a
small C behavior handler and a character renderer class, without changing the
core Director architecture, lifecycle model, PMG allocation or raster
architecture.

The 2026-09-16 Interceptor attempt repeated the process and confirmed it: the
third archetype again needed only data, a small C handler and the existing
Light renderer. Steps 1-5 passed and step 5 stopped it — the linked result did
not fit the resident placement, so steps 6-8 were not run. Step 4.3 Stage 1
has since recovered that capacity; the owner-approved implementation is
roadmap step 4.4.

## L2 fighter/capital lifetime (§BW, owner-smoke candidate)

The separately linked `$1900-$1FFF` image is checked at every level start,
including resident-level hits. C owns phase/entry/brake/warning decisions; ASM
owns shared row publication and bounded interval contact. Interrupt and audio callbacks stay resident. M3 uses explicitly guarded fighter-only
volley preparation and HP admission below. The hull renderer is not copied.

Boss install returns to the shared main loop. Before its first disk read, cold
resident `l2_disarm` blanks interrupts, redirects the brake call to resident
enemy integration and zeros resident scroll state. Capital is drained to
FIGHTER; install replaces the capital vectors before re-entry. The cached rate
is `$86B4` in pinned C-sector padding, so the boss/death/summary paths never
read L2 state. Only successful whole-run validation followed by L2 INIT
re-arms the call. Failure cannot run partial L2. The permanent lifetime check
distinguishes installed boss/death code at the same addresses from stale L2
consumers. [Linked proof and measurements](diagnostics/l2-phase-b/recovery/).

## Region behaviour run (overlays v2 P1, VS65-157, owner-smoke candidate)

Each level (VS65-174, campaign enemies v2 T2; each region before) has a checked
11-sector run in `$0C00-$117F`, read at every START GAME between L2 and L2 INIT
([overlays-v2 §10](plans/overlays-v2.md#10-p1-as-built-vs65-157),
[§15](plans/overlays-v2.md#15-t2-as-built-vs65-174--one-region-run-per-level)).
It is where region enemy behaviour goes from P3 on: the phase kit's C
interpreter and the data of the types that level binds in the run, the
existing renderer classes resident. The ABI:

* resident code enters it only through `region_run_call` (ASM, the low
  Director record): X = the run's function code; C=1 means no run is armed
  (L2 invalid, or the window holds something else) and nothing ran;
* the run's one entry is the `JMP` at `$117D`, to its dispatcher; the
  dispatcher returns C=1 for a function the run does not implement;
* the run is valid exactly while L2 is: `L2_DISARM` disarms both, and the
  run's own arm byte (`$0C04`) keeps the window shut over the menu data and
  every boss image. P1 implements only the identity query (function 0; the
  run's level since VS65-174).

A new region archetype stays `EnemyArchetype data + small C behaviour
handler + existing renderer class`; its handler lives in the region run and is
reached through the veneer, never by a direct call into `$0C00-$117F`.

## M3 path policy (checkpoints 1–2)

Free Light SPACE waves may replace resident archetype motion with four bounded
`dy/frames/flags` segments. The compiler packs up to eight deduplicated records
into the existing96-B `LEVEL_PATHS` payload at `$AB30`; WaveDef's motion byte
is a byte offset, or `$FF` for the original policy. Heavy holds keep their
contextual motion encoding. Nonzero Interceptor `loops` with a path is refused.

C in the checked content home owns admission parity, segment/timer state,
quantized movement/tracking, fire permission and retirement. Eight slot bytes,
armed offset and scratch/parity/table occupy17 content B. Existing resident
ASM guards check validity `$86B3` and game state before any home read or entry;
shared wave arm still publishes the resident archetype even when disarmed.
No-path returns `$FF` internally to select resident motion; the kernel still
receives its original exclusive action. Escort admission clears path state;
failed free admission consumes no parity. Boss/menu/death never read path RAM.
Hardware publication, erase, shot admission, PMG and collision ownership stay
with the existing kernel. Checkpoint2 measures content1,800 B/window2,384 B/
L2 1,290 B; later C-skin placement is not decided until full M3 compiles.

### M3 guarded volley and appearance HP (2026-11-01)

M3_L2 is an alias of the existing checked L2 tail at$1E0A, assembled with
Director C references and emitted separately into the L2 image. Snapshot
preparation is131 B; appearance-HP admission36 B follows it. The builder and
link assert the append pin and L2≤1,536 B, retaining the256-B protected reserve.
Resident veneers test the shared checked-L2/content valid flag and gameplay/
fighter phase before any entry or home read. Invalid dispatch uses normal
resident fire/default archetype HP; boss never reads either checked home.
C still owns grouping/HP decisions; ASM guards and publishes existing actions.
HP reuses the existing slot HP field and four level payload bytes. Final
content1,863/window2,437/L2 1,457/extension878 B; extension's3-B shared admission
call leaves21 B. No new DFMC record, renderer, shot pool or PMG allocation.


### M3 endings-only admission spread (2026-11-02 candidate)

C `m3_admit` subtracts4 HPOS per physical slot index from a successfully
admitted path Light, wrapping a result below48 by16. This keeps all four
starts four-aligned and inside48..200, with no new state or per-tick policy.
No-path, escort and boss movement remain unchanged. Existing mirror parity,
tracking targets, HP, fire policy and body segment bytes are preserved.
The43-B CONTENT_CODE addition and59-cycle worst admission fit the owner's
48-B/+100-cycle allowance; native PAL measurement remains authoritative.
See [evidence and limits](diagnostics/m3-endings/report.md).
