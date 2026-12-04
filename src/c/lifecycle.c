#include "lifecycle.h"
#include "director.h"
#include "enemy-archetype.h"
#include "level-def.h"

extern uint8_t level_paths[96];
extern uint8_t wave_path[20];

#pragma code-name ("HYBRID_C_EXT")
#pragma rodata-name ("ENEMY_ARCHETYPE_DATA")

#define U8_AT(address) (*(volatile uint8_t*)(address))

#define DIFFICULTY_SETTING       U8_AT(0x4E70u)
#define CAPITAL_SECTOR_STATE     U8_AT(0x4EA5u)
#define ACTIVE_GAMEPLAY_FRAME_LO U8_AT(0x4FF8u)
#define ACTIVE_GAMEPLAY_FRAME_HI U8_AT(0x4FF9u)
#define CORRIDOR_PHASE_LO        U8_AT(0x008Cu)
#define CORRIDOR_PHASE_HI        U8_AT(0x85EFu)
/* feat/sector-flow (owner smoke 2026-10-09): bit 0 is the debris slot. */
#define ENTITY_ACTIVE_MASK       U8_AT(0x8000u)
#define ENTITY_DEBRIS_ACTIVE     0x01u
#define ENTITY_SPAWN_TIMER_LO    U8_AT(0x8003u)
#define ENTITY_SPAWN_TIMER_HI    U8_AT(0x8004u)
#define DIRECTOR_STATE_FLAGS     U8_AT(0x80FEu)
#define FRAME_COUNTER            U8_AT(0x0086u)

#define ENEMY_ARCHETYPE          U8_AT(0x4ECBu)
#define ENEMY_ACTIVE             U8_AT(0x4ECDu)
#define ENEMY_MEMBER_STATE_0     U8_AT(0x5470u)
#define ENEMY_MEMBER_STATE_1     U8_AT(0x5471u)
#define ENEMY_HP_0               U8_AT(0x5472u)
#define ENEMY_HP_1               U8_AT(0x5473u)
#define ENEMY_HP_0_ADDRESS       ((volatile uint8_t*)0x5472u)
#define ENEMY_PENDING_DAMAGE_0   U8_AT(0x5474u)
#define ENEMY_PENDING_DAMAGE_1   U8_AT(0x5475u)
#define ENEMY_TARGET_SLOT        U8_AT(0x5486u)
#define ENEMY_LIVE_COUNT         U8_AT(0x5489u)
#define ENEMY_X_0                U8_AT(0x5478u)
#define ENEMY_Y_0                U8_AT(0x547Au)
/* The Heavy member being ticked; ASM sets it before each member update. */
#define HEAVY_SLOT               ENEMY_TARGET_SLOT
/* First of the twelve per-slot Heavy bytes $5478-$5483 (X, Y, VELOCITY_X,
 * MOVE_ACCUMULATOR, MANEUVER_STATE, MANEUVER_TIMER; two slots each). */
#define HEAVY_SLOT_STATE         (&ENEMY_X_0)
#define PLAYER_LIFECYCLE         U8_AT(0x4EAAu)
#define PLAYER_X                 U8_AT(0x0080u)

/* Light Wingman formation (owner smoke 2026-09-15): centred behind Heavy
 * slot 0 at a fixed offset, never switching sides. The Heavy is 16 HPOS wide
 * with no left inset and 14 lines tall; the Light is 8 x 8. Its left edge is
 * (16 - 8) / 2 past the leader X, rounded to the nearest 4-HPOS ANTIC cell,
 * and clamped to the last two-cell start, 48 + (40 - 2) * 4. It trails 8 + 4
 * lines above (enemies fly down). It retires before the recycled bottom ring
 * row, which the late-published Light must never occupy. */
/* The selected Light record: a constant field base indexed by the C-owned
 * record offset. Keeping the offset a plain lvalue is what makes cc65 emit
 * `lda enemy_archetypes+field,y` instead of building a runtime pointer. */
#define LIGHT_FIELD(field) \
    ((&enemy_archetypes.byte[field])[light_record])
#define HEAVY_FIELD(field) \
    ((&enemy_archetypes.byte[field])[heavy_archetype_offset])
#define HEAVY_OFFSET_RAIDER      ENEMY_ARCHETYPE_OFFSET(ENEMY_ARCHETYPE_RAIDER)
#define HEAVY_OFFSET_BOMBER      ENEMY_ARCHETYPE_OFFSET(ENEMY_ARCHETYPE_BOMBER)
#define LIGHT_OFFSET_WINGMAN     ENEMY_ARCHETYPE_OFFSET(ENEMY_ARCHETYPE_LIGHT_WINGMAN)
#define LIGHT_OFFSET_INTERCEPTOR ENEMY_ARCHETYPE_OFFSET(ENEMY_ARCHETYPE_INTERCEPTOR)
#define LIGHT_CENTRE_OFFSET      4u
#define LIGHT_ROUND              2u
#define LIGHT_X_FIRST            48u
#define LIGHT_X_LAST             200u
#define LIGHT_LAG_Y              12u
#define LIGHT_FIRE_TOP           24u
#define LIGHT_FIRE_BOTTOM        224u
#define LIGHT_RETIRE_Y           232u
/* Interceptor: no leader, no formation. It tracks the player's column one
 * four-HPOS cell on every other frame, which averages the player's own maximum
 * horizontal speed (the standoff below). Both bounds and the entry column are
 * four-aligned, so stepping can never leave the ring. */
#define LIGHT_X_FIRST            48u
#define LIGHT_X_ENTRY            124u
/* WaveDef `wave_member_offset` for a Heavy wave with no Light escort. */
#define NO_ESCORT                0xFFu
/* VS65-38: light_escort_next's Heavy-admission-frame bit. Escort offsets are
 * below ENEMY_ARCHETYPE_COUNT * ENEMY_ARCHETYPE_RECORD_BYTES = 48, so offset + 1
 * never reaches it. */
#define LIGHT_ESCORT_HEAVY_FRAME 0x80u
#define LIGHT_X_STEP             4u
/* The Interceptor's standoff (feat/interceptor-standoff, owner answers Q1/Q2
 * of 2026-10-11, docs/plans/interceptor-standoff.md): no kamikaze runs. It
 * dives until the player is 7 rows below it (each Light slot holds 2 rows
 * higher, so a swarm stacks instead of merging into one cell), holds, backs
 * off upward 2 lines a frame while the player is closer than 6 rows, fires
 * its laser only in the player's column, and after its hover climbs out and
 * retires when y wraps past the top into the retire test. light_burst_left
 * holds its age: every Light record fires single shots, so the burst count is
 * free. Distances are lines, top to top.
 *
 * Its speeds (fix/interceptor-speed, owner answers Q1-Q3 of 2026-10-14,
 * docs/plans/interceptor-speed.md): a player shot (6 lines a frame) catches
 * it in every phase. The climbs on screen are 3 lines a frame, so a shot from
 * below closes at 3 (they were 8 and outran it). The column it tracks is the
 * ship's centre, where the ship's shot leaves - see light_target_x below. The
 * slower climb lengthens the exit, so the hover is 64 frames and the dive 4
 * lines a frame: the worst life stays 121 frames (the ship on the bottom row),
 * under the boss escort clock's 128-frame floor (scripts/boss-assets.mjs) -
 * what keeps an escort from pending past the boss's defeat. */
#define INTERCEPTOR_LIFE_FRAMES  64u
#define INTERCEPTOR_STANDOFF_FAR 56u    /* descends while the player is >= 7 rows below */
#define INTERCEPTOR_STANDOFF_NEAR 48u   /* backs off while the player is < 6 rows below */
#define INTERCEPTOR_SLOT_SHIFT   4u     /* slot << 4: 2 rows a slot */
#define INTERCEPTOR_DIVE         4u
#define INTERCEPTOR_CLIMB        3u
#define INTERCEPTOR_BACKOFF      2u
#define INTERCEPTOR_TRACK_DIVE   1u     /* FRAME_COUNTER mask: one cell every 2nd frame */
#define INTERCEPTOR_DEAD_ZONE    8u     /* holds while x - player_x - 1 < 8: the shot's line on it */
/* The top-hold loop (the owner's smoke of 2026-10-11, plan
 * interceptor-standoff §12): an Interceptor whose wave authors loops does not
 * leave after its hover. It climbs at the same 3 lines a frame to the
 * top-hold row - the playfield's second row for slot 0, two rows lower per
 * slot, on screen (a Light is drawn from y 24) - holds there, then descends
 * to its standoff and flies it again. The top phase is the age running on
 * from 64 in steps of 3 until it wraps to 0: 64 frames, the climb and then
 * the hold (16 / 27 / 37 frames for slots 0 / 1 / 2 over a ship on the bottom
 * row); the wrap restarts the standoff with its descent, and spends a loop.
 * (256 - INTERCEPTOR_LIFE_FRAMES) must be a multiple of the step. With none
 * left it climbs out as before - always up (owner answer E1 of 2026-10-12,
 * §13: a downward exit clear of the player's column never opens, because the
 * standoff tracks that column). The count is wave_flags bits 6-7
 * (scripts/level-compiler.mjs), kept per slot in the same units ($40 a loop). */
#define INTERCEPTOR_LOOP_MASK    0xC0u
#define INTERCEPTOR_LOOP_UNIT    0x40u
#define INTERCEPTOR_TOP_HOLD     32u
#define INTERCEPTOR_TOP_STEP     3u
#define PLAYER_Y                 U8_AT(0x0081u)
/* Light multiplicity (plan-light-multiplicity.md §2.1). Four SoA slots is the
 * declared format; how many of them a sector may fill is a separate ceiling
 * that steps 2-3 introduce. Step 1a fills slot 0 only, so every loop below is
 * still written against light_slot rather than over a range. */
#define LIGHT_SLOT_COUNT         LIGHT_SLOT_COUNT_ABI
#define LIGHT_CELL_COUNT         LIGHT_CELL_COUNT_ABI
/* light_state values. 0 is ENEMY_INACTIVE. ESCORT follows Heavy slot 0;
 * FREE is pass-through (the Interceptor's pursuit, or a Wingman that outlived
 * its leader). This replaces the derived light_leaderless byte: ASM tests only
 * "non-zero is alive", so both values read as alive without an ASM change. */
#define LIGHT_ACTIVE_ESCORT      1u
#define LIGHT_ACTIVE_FREE        2u
/* Erased, scored and sounded, waiting only for a free token to spawn its
 * breakup (plan §2.5). Deliberately the HIGHEST state value: the kernel's
 * hittable test is `>= LIGHT_BREAKUP_PENDING means no`, one compare. */
#define LIGHT_BREAKUP_PENDING    3u
/* The slot's left screen code: LIGHT_GLYPH (120) | the hostile attribute bit,
 * spelled LIGHT_SCREEN_CODE in src/hybrid/light-wingman.s. Step 3 gives the
 * three appearance pairs 120/121, 122/123 and 124/125; until then every slot
 * carries pair 0 and the ASM uses its own constant. */
#define LIGHT_SCREEN_CODE        0xF8u
/* Three appearance pairs share the six retired pickup codes (120/121,
 * 122/123, 124/125). Step 2 only ever uses pair 0; step 3 allocates them. */
#define LIGHT_APPEARANCE_PAIRS   3u
/* No bitmap has been written into a pair yet. copy_charset rebuilds glyphs
 * 120-125 from the frontend source at every new game, so this is the value
 * lifecycle_c_init must restore - not zero, which is a real archetype offset. */
#define LIGHT_APPEARANCE_NONE    0xFFu
/* How many slots a sector may fill is level data now (plan §2.2
 * `sector_caps`), clamped by the runtime's own subtype_ceiling_light table in
 * src/c/director.c. A harness test pokes sector_caps_published, which is the
 * requested half, or the ceiling table, which is the runtime half. */
/* enemy_c_light_tick's return byte is exclusive: one action per tick.
 * 0 nothing; 1-3 fire, the record's weapon_class; $40 install the appearance.
 * $80 (spawn the deferred breakup) arrives with the token at step 4. */
#define LIGHT_RETURN_INSTALL     0x40u
#define LIGHT_RETURN_BREAKUP     0x80u
/* enemy_c_light_hit's return: 0 not lethal, 1 lethal and the breakup spawns
 * now, 2 lethal with the breakup deferred (ASM scores and sounds, nothing
 * spawns). */
#define LIGHT_HIT_LETHAL_NOW     1u
#define LIGHT_HIT_LETHAL_DEFER   2u
/* One expensive event per frame (plan §2.5). The budget is a policy BYTE so a
 * harness test can poke it and watch the same frame overrun without the
 * token - the negative control M2's proof rests on ([C5]). */
#define LIGHT_TOKEN_BUDGET       1u
/* Roadmap 4.6 step 2: the standalone Light wave is a WaveDef now. Its count,
 * its archetype, its entry column and its spacing are level data, armed by
 * director_c_try_event; the provisional three-member table, its entry-column
 * cycle and its per-difficulty spacing table are retired. */

/* Heavy formation presentation: the roster shape is the ASM PMG art index
 * (build/enemy-roster.inc): 0 is the Raider art, 2 SCYTHE_BOMBER (QUAD). */
#define ROSTER_SHAPE_RAIDER      0u
#define ROSTER_SHAPE_BOMBER      2u
#define HULL_COLOUR_RAIDER       0x44u
#define BROADSIDE_WARNING_COLOUR 0x1cu
/* 4.5d identity: the Bomber leaves the Raider's red family, and its luminance
 * is its remaining HP: the hull visibly darkens as it is worn down, which is
 * also the non-lethal Heavy hit feedback STATUS lists as a gap. No new
 * per-slot state: HP is already ENEMY_HP_n.
 *
 * The hue is GREEN (owner decision, 2026-09-23). 4.5d shipped hue 8 and the
 * owner's hardware smoke rejected it: $88 is not merely near the allied steel,
 * it is the SAME BYTE as GAMEPLAY_COLPF1, so a hostile Heavy wore the colour
 * of the allied capital hull, the Light steel arms and the hostile shell
 * trails, and read as friendly. Red was the fallback and was not taken: the
 * enemy capital hull is burgundy ($44 / COLPF3 $46), so a red Bomber would
 * blend into the hull it flies over in capital sectors. Gameplay uses no hue C
 * at all, so green separates from burgundy, from steel and from the amber
 * allied faction colour on both hull styles. The frontend/loader greens ($D8,
 * $D0) are hue D on screens gameplay never shares.
 *   HP 5/4/3 -> $C8   HP 2 -> $C6   HP 1 -> orange-red $28 (owner 2026-10-31)
 *
 * VS65-185 (owner smoke 2026-12-04: "the green Bomber colour fits nothing";
 * the friend/foe rule - every enemy in the hostile hue family): the ramp is
 * LEVEL data, the look block's bytes 2-7 (LEVEL_BOMBER_RAMP_ADDRESS, indexed
 * by HP 0-5 exactly as the table here was), compiled from the region's
 * campaign.json `bomber` colour by scripts/level-compiler.mjs, which also
 * proves what the assertion below proved for the green ramp: full luminance
 * <= 8, so the +4 flash/charge stays in its hue, and the critical orange-red
 * $28 at HP 1. Breaker purple $58, Citadel dark magenta $46, Spine dark
 * violet $66, Bastion magenta $48 - each apart from its region's Lights,
 * Raiders and capital hull, and none in the pickup capsule's gold hue.
 * enemy_c_heavy_look_colour publishes the full-HP entry at admission. The 6-B
 * table left the window (-6 B); the reads are the same indexed loads. */
#ifndef BOMBER_HULL_HUE_OVERRIDE
#define BOMBER_RAMP_ENTRY(hp)    U8_AT(LEVEL_BOMBER_RAMP_ADDRESS + (hp))
#else
/* --bomber-hull=red review variant only. Never reaches dist/, no gate consults
 * it; it exists so the owner can hold the rejected fallback against the
 * level ramp on real hardware, over the enemy capital hull, in one sitting. */
#define BOMBER_HULL_HUE          BOMBER_HULL_HUE_OVERRIDE
#pragma rodata-name (push, "HYBRID_C_WINDOW_LOOK")
/* Critical hue is a table entry, with the same +4 flash/charge priority. */
#define BOMBER_CRITICAL_COLOUR  0x28u
static const uint8_t bomber_hull_ramp[6] = {
    BOMBER_HULL_HUE, BOMBER_CRITICAL_COLOUR, BOMBER_HULL_HUE | 6u,
    BOMBER_HULL_HUE | 8u, BOMBER_HULL_HUE | 8u, BOMBER_HULL_HUE | 8u
};
#pragma rodata-name (pop)
#define BOMBER_RAMP_ENTRY(hp)    bomber_hull_ramp[hp]
#define HULL_COLOUR_BOMBER       (BOMBER_HULL_HUE | 0x08u)
#endif
#ifndef HULL_COLOUR_BOMBER
/* The admission record's value; enemy_c_heavy_look_colour replaces it with
 * the level ramp's full-HP entry before ASM publishes it. */
#define HULL_COLOUR_BOMBER       0x00u
#endif
#define HEAVY_PROFILE_BYTES      9u
#define HEAVY_SLOT_STATE_LAST    11u
/* Bomber lane sweep (owner decision 20). X is the left edge of a 32-HPOS QUAD
 * hull; the lanes keep an 8-HPOS gap at their closest (92 + 32 = 124 < 132)
 * and the right lane ends flush with the playfield (176 + 32 = 208). */
#define BOMBER_TURN_FLIP         0xFEu
#define BOMBER_TURN_MIN          24u
#define BOMBER_TURN_SPREAD       0x1Fu
#define BOMBER_FIRE_TOP          24u
#define BOMBER_FIRE_BOTTOM       200u
/* Roadmap 4.5d attack run: when its reload expires inside the fire band a
 * Bomber brakes (X and Y freeze), charges for BOMBER_AIM_FRAMES with its hull
 * brightened, fires the record's burst_count shells burst_interval frames
 * apart from the same column, then resumes the sweep in a fresh direction.
 * The phase needs no extra byte: an odd direction (1 / $FF) is the sweep, 0
 * is the attack; during the attack the turn timer counts down to the next
 * shell and the fire timer holds the shells left. */
#define BOMBER_ATTACK            0u
#define BOMBER_AIM_FRAMES        20u
#define BOMBER_CHARGE_LUMA       4u
/* Hit flash: the sixth per-slot byte packs the last seen HP (low nibble) and
 * the flash frames left (high nibble); a lower HP restarts the flash. */
#define BOMBER_FLASH_FRAMES      6u
#define BOMBER_FLASH_STEP        0x10u
#define BOMBER_FLASH_LUMA        4u
#define BOMBER_HP_MASK           0x0Fu

#define ENEMY_INACTIVE           0u
#define ENEMY_ACTIVE_STATE       1u
#define ENEMY_EXPLODING_STATE    2u
#define RAIDER_SLOT_COUNT        2u
#define PLAYFIELD_RING_ROWS      27u
#define ENTITY_INITIAL_DELAY     32u
#define DIRECTOR_FLAG_COMPLETE   0x01u
#define DIRECTOR_FLAG_CAPITAL_ADMITTED 0x40u
#define DIRECTOR_FLAG_CAPITAL_DUE      0x80u
/* M5b-S3 (docs/plans/m5-loading-boss.md §4.4): director.c raises it on
 * entering the BOSS sector. */
#define DIRECTOR_FLAG_BOSS_DUE         0x20u
#define PLAYER_DYING_OR_OVER     0x01u

extern uint8_t asm_sector_pressure_active(void);
/* 1 when this frame's update_starfield will rotate the ring (src/main.s). */
extern uint8_t asm_world_rotate_due(void);
/* M5b-S3: the boss entry's resident half (src/hybrid/c-asm-abi.s). It shows
 * the WARNING screen, reads the boss in and runs its install, which re-enters
 * the main loop; it never returns here. */
extern void asm_boss_enter(void);

const EnemyArchetypeTable enemy_archetypes = { {
    {
        1u,
        ENEMY_MOVEMENT_RAIDER_CROSS_PURSUIT,
        ENEMY_FIRE_RAIDER_PAIR_BURST,
        5u, 15u,
        60u, 50u, 40u,
        ENEMY_RENDERER_TWO_HEAVY_PMG,
        ENEMY_WEAPON_PULSE,
        0x10u,
        1u
    },
    {
        1u,
        ENEMY_MOVEMENT_WINGMAN_FOLLOW,
        ENEMY_FIRE_SINGLE_SHOT,
        1u, 0u,
        96u, 80u, 64u,
        ENEMY_RENDERER_CHARACTER_2X1,
        ENEMY_WEAPON_PULSE,
        0x05u,
        1u
    },
    {
        /* feat/interceptor-armour (owner answer of 2026-10-12, H3): three
         * hits in every wave - the swarm, elite (a)'s companion and the boss
         * escort; the kernel flashes the two it lives through.
         * fix/interceptor-speed (owner answers Q3, Q5 of 2026-10-14): the
         * reload 40 / 31 / 20 keeps 1 / 2 / 3 lasers a visit inside the
         * 64-frame hover; EASY's 40 (was 56) fires before a ship parked under
         * it can shoot it down, so no screen edge is a refuge on EASY. */
        3u,
        ENEMY_MOVEMENT_INTERCEPTOR_PURSUIT,
        ENEMY_FIRE_LIGHT_DOUBLE_TAP,
        1u, 0u,
        40u, 31u, 20u,
        ENEMY_RENDERER_CHARACTER_2X1,
        ENEMY_WEAPON_LASER,
        0x15u,
        1u
    },
    {
        4u,
        ENEMY_MOVEMENT_BOMBER_LANE_SWEEP,
        ENEMY_FIRE_HEAVY_SALVO,
        2u, 8u,
        64u, 52u, 40u,
        ENEMY_RENDERER_TWO_HEAVY_PMG,
        ENEMY_WEAPON_BOMBER,
        0x50u,
        1u
    }
} };

typedef char enemy_archetype_must_remain_twelve_bytes[
    sizeof(EnemyArchetype) == 12u ? 1 : -1
];

/* The Bomber ramp is added to without clamping. The level compiler proves
 * the level ramp (look.bomber, VS65-185); the review variant's table here. */
#ifdef BOMBER_HULL_HUE_OVERRIDE
typedef char bomber_hull_ramp_must_stay_inside_its_hue[
    ((BOMBER_HULL_HUE | 8u) + BOMBER_FLASH_LUMA) < (BOMBER_HULL_HUE + 0x10u) &&
    ((BOMBER_HULL_HUE | 8u) + BOMBER_CHARGE_LUMA) < (BOMBER_HULL_HUE + 0x10u) &&
    (BOMBER_CRITICAL_COLOUR & 0x0Fu) <= 8u &&
    ((BOMBER_CRITICAL_COLOUR + BOMBER_FLASH_LUMA) & 0xF0u) == 0x20u &&
    ((BOMBER_CRITICAL_COLOUR + BOMBER_CHARGE_LUMA) & 0xF0u) == 0x20u ? 1 : -1
];
#endif

/* Roadmap 4.6 step 2: the escort schedule, the entry-column cycle and the
 * per-difficulty spacing table are all WaveDef fields now. The two counters
 * that drove them have left HYBRID_ENCOUNTER_STATE, whose two bytes now carry
 * the armed wave's Heavy half (src/c/director.c heavy_escort_offset,
 * heavy_wave_flags). */

#pragma bss-name ("HYBRID_HEAVY_STATE")
volatile uint8_t heavy_archetype_offset;
volatile uint8_t heavy_hull_colour;
/* The ticked member, marshalled by ASM from and back to its slot's bytes in
 * $5478-$5481 around enemy_c_heavy_tick (same order as those arrays). */
volatile uint8_t heavy_member_x;
volatile uint8_t heavy_member_y;
volatile uint8_t heavy_member_direction;
volatile uint8_t heavy_member_fire_timer;
volatile uint8_t heavy_member_turn_timer;
volatile uint8_t heavy_member_aux;
/* cc65 stores an indexed lvalue with `sta abs,y` only when the value is a
 * plain load; arithmetic in place builds a runtime pointer (ptr1). */
static uint8_t heavy_scratch;
static uint8_t heavy_index;
/* GTIA colour of the ticked member; ASM writes it to COLPM1+slot. */
volatile uint8_t heavy_member_colour;
/* H15, Option A. Formation admission initializes every field after boot. */
#pragma bss-name ("HYBRID_HEAVY_PACKAGE")
uint8_t heavy_descent_mask;
uint8_t heavy_armoured;
uint8_t heavy_hold_row;
uint8_t heavy_damage_pending; /* former H15 queue: reserved; shared bits live at $8128 */
#pragma bss-name ("HYBRID_HEAVY_MEMBERS")
uint8_t heavy_hold_left[2];
uint8_t heavy_last_hp[2];
uint8_t heavy_dodge_left[2];
uint8_t heavy_wave_hold_row; /* pending WaveDef metadata, latched at admission */
uint8_t heavy_wave_hold_frames;
#pragma bss-name ("HYBRID_HEAVY_STATE")
/* Roadmap 4.6 step 4 (plan §2.4, §8.2): the HullGeometry page's header - hull
 * rows lo/hi, the four phase starts in absolute modules, the density echo and
 * a reserved byte - at $AC00, inside the level buffer, the way LEVEL_CORE is.
 * file = "" in the link config: no artifact byte, no transport byte. The two
 * 60-B sequences behind it are read by the ASM resolvers, not by C.
 * src/hybrid/c-asm-abi.s asserts the address at link time. */
#pragma bss-name ("LEVEL_GEOMETRY")
uint8_t level_hull[LEVEL_GEOMETRY_HEADER_BYTES];
#pragma bss-name ("HYBRID_C_STATE")
volatile uint8_t enemy_profile_movement_id;
volatile uint8_t enemy_profile_fire_policy_id;
volatile uint8_t enemy_profile_burst_count;
volatile uint8_t enemy_profile_burst_interval;
volatile uint8_t enemy_profile_post_burst_frames;
volatile uint8_t enemy_profile_renderer_class;
volatile uint8_t enemy_profile_weapon_class;
volatile uint8_t enemy_profile_score_bcd;
volatile uint8_t enemy_profile_director_value;
/* Per-slot Light state, structure of arrays, at $7FC4-$7FF3 (48 B of the 60
 * unassigned bytes above the A2 display lists; 12 B spare). Boot-only A2
 * staging passes through this range, which is safe for the same reason the
 * $8100 GLUE hold is: lifecycle_c_init clears what it owns at gameplay init.
 *
 * ASM indexes these by the C-owned light_slot. Two consequences the layout is
 * chosen for: light_state is the base of the array, so the existing absolute
 * `lda LIGHT_STATE` still reads slot 0; and the backing is ONE cell-major
 * array, not the two per-slot arrays plan §2.1 spells out, because the erase
 * and render loops index it by CELL (`lda LIGHT_BACKING0,y`, y = 0..1). Two
 * four-byte arrays would put slot 1's cell 0 where cell 1 belongs. Same eight
 * bytes; the slot selects the base, the cell the index.
 *
 * NOT volatile, deliberately: cc65 compiles a volatile INDEXED store into a
 * runtime pointer (`sta ptr1 / stx ptr1+1 / sta (ptr1),y`), which the C-stack
 * audit refuses and which would cost a third of the tick in code size. Nothing
 * here needs it - no C function below calls into ASM while holding Light state,
 * and cc65 reloads a global across any call anyway.
 */
#pragma bss-name ("HYBRID_LIGHT_SLOTS")
uint8_t light_state[LIGHT_SLOT_COUNT];
uint8_t light_hp[LIGHT_SLOT_COUNT];
uint8_t light_x[LIGHT_SLOT_COUNT];
uint8_t light_y[LIGHT_SLOT_COUNT];
uint8_t light_fire_timer[LIGHT_SLOT_COUNT];
uint8_t light_burst_left[LIGHT_SLOT_COUNT];
/* Byte offset into enemy_archetypes (12 / 24), per slot. */
uint8_t light_archetype[LIGHT_SLOT_COUNT];
/* The slot's left screen code. Written at admission and kept consistent from
 * step 1a on; the ASM still uses the LIGHT_SCREEN_CODE constant until step 3
 * gives the appearance pairs more than one value to choose between. */
uint8_t light_code[LIGHT_SLOT_COUNT];
/* Light smoothing R1: one entry per published ROW. Slot s's upper row is s;
 * a slot straddling two ring rows publishes its lower row at s +
 * LIGHT_SLOT_COUNT. Entry s alone says whether the slot is on screen. The
 * eight backing bytes these took are now the ASM kernel's (c-asm-abi.s). */
uint8_t light_screen_lo[LIGHT_SLOT_COUNT * 2u];
uint8_t light_screen_hi[LIGHT_SLOT_COUNT * 2u];
/* ASM-owned, C never reads or writes it: the backing resolver's hold for the
 * caller's X while it scans the slots. It lives here rather than in the 16-B
 * shared area so that area stays whole for the token and wave bytes of plan
 * §2.5 and §2.4. */
uint8_t light_resolve_save;
/* ASM-owned, C never touches it: the kernel's loop bound for the two-cell
 * render and for the sixteen-byte glyph copy, both of which need an index
 * register for the destination and cannot spare one for the count. */
uint8_t light_cell_end;
/* The look whose bitmap each appearance pair currently holds, or
 * LIGHT_APPEARANCE_NONE. A look is the archetype offset for appearance 0 and
 * $90/$A0/$B0 for payload slots 1-3 (roadmap 4.6 step 5, light_pair_key). This is what makes the glyph install run ONCE per
 * admission instead of on every frame of a Light's life. Policy and
 * bookkeeping rather than hot scratch, so they live here beside the slots and
 * leave the 16-byte shared area for the token and wave state. */
uint8_t light_appearance_installed[LIGHT_APPEARANCE_PAIRS];
/* The armed wave's Light half (plan §2.2). director_c_try_event fills these
 * from the WaveDef the cursor names; the stepper below spends them. They take
 * the three bytes the retired light_ceiling_swarm/elite/capital policy bytes
 * used to hold, so the 60-byte area is still exactly full and no address moved.
 * light_wave_lock is read by ASM through _asm_director_can_allocate: a Heavy
 * formation is refused while a Light wave is live, which is how Heavy and
 * swarm are kept from ever coexisting. */
volatile uint8_t light_wave_lock;
uint8_t light_wave_remaining;
uint8_t light_wave_timer;
/* The wave's entry COLUMN, not an index into a table of them (step 2). */
uint8_t light_wave_entry;
uint8_t light_wave_archetype;
uint8_t light_wave_spacing_frames;
#pragma bss-name ("HYBRID_LIGHT_STATE")
/* Shared scalars. light_slot is the slot ASM is ticking and C is indexing;
 * everything else is per-tick scratch. The rest of the 16-byte area is free
 * for the token and wave bytes of plan §2.5 and §2.4. */
volatile uint8_t light_slot;
volatile uint8_t light_scratch;
volatile uint8_t light_slot_save;
volatile uint8_t light_target_x;
/* cc65 stores an indexed lvalue with `sta abs,y` only when the value is a
 * plain load; arithmetic in place builds a runtime pointer (ptr1). These hold
 * the load-compute-store intermediate, as heavy_scratch does for the Heavy. */
static uint8_t light_work;
/* The ticked slot's archetype offset, hoisted once per entry so LIGHT_FIELD
 * stays a plain lvalue index and cc65 keeps emitting `lda enemy_archetypes+f,y`
 * instead of building a pointer. */
static uint8_t light_record;
/* Second load-compute-store temporary: the tick needs one for the Y/X motion
 * and one for the fire cadence at the same time. Deliberately NOT the volatile
 * light_scratch, which ASM owns inside light_update and light_shot. */
static uint8_t light_fire_work;
/* The tick body's own return, held while the appearance install decides
 * whether it outranks it. */
static uint8_t light_tick_result;
/* Set while a candidate appearance pair is checked against every slot. A flag
 * rather than a negated compound test: cc65 links bnega for the latter. */
static uint8_t light_pair_free;
/* light_admit's inputs. Statics, not parameters: cc65 passes a second argument
 * on the C software stack and the audit requires zero. */
static uint8_t light_admit_entry;
static uint8_t light_admit_state;
/* The one-expensive-event token (plan §2.5), in the shared 16-byte area the
 * plan reserved for it. No frame-start hook and no ASM write: every consumer
 * resets it when it sees a new FRAME_COUNTER, so the kill path
 * (handle_collisions, which runs BEFORE the tick loop) and the tick share one
 * budget. The budget is not static - the harness pokes it by label to run the
 * negative control. */
/* How many slots the kernel's per-frame loops must walk; see
 * enemy_c_light_wave. ASM-read, C-derived, never incrementally maintained. */
uint8_t light_slot_limit;
uint8_t light_token;
uint8_t light_token_frame;
uint8_t light_token_budget;
/* The post-burst column: archetype offset + difficulty, resolved at admission
 * and, like light_record, kept a plain index. */
static uint8_t light_post_burst_slot;
#pragma bss-name ("HYBRID_LIGHT_SCREEN")
/* ASM-owned, C only clears it at gameplay init: the highest Light slot the
 * kernel has PUBLISHED plus one, 0 when nothing is on screen. light_publish
 * maintains it from screen_hi - it zeroes it as the full-width erase loop
 * clears each slot's screen_hi, and raises it as the render loop sets one -
 * so it describes exactly the slots light_cell_resolve can find, at every
 * point in the frame including inside the render loop itself.
 *
 * It is NOT light_slot_limit. That one is state-derived and is the bound the
 * ERASE loop may not use, because a slot that retired this frame has state 0
 * with its cells still on screen. This one is derived from the very fact the
 * erase loop keys on, so it covers that slot for as long as its cells exist.
 *
 * Stale HIGH is safe by the same argument as light_slot_limit - it scans a
 * spare slot rather than skipping a published one - but an UNINITIALISED
 * value is not: the kernel would index screen_hi past the slot array. Hence
 * the clear in lifecycle_c_init: this is a bss segment with no file image, in
 * a range nothing else zeroes, so it may not be assumed zero at gameplay
 * init. After that it is bounded 0..LIGHT_SLOT_COUNT by construction. */
uint8_t light_screen_slot_limit;
#pragma bss-name ("HYBRID_LIGHT_ROTATE")
/* The rotate-frame gate (plan §4.6). ASM-owned, C only reads it and clears it
 * at gameplay init: advance_starfield_layers stores FRAME_COUNTER here, which
 * it reaches exactly once per ring rotate, so `light_rotate_frame ==
 * FRAME_COUNTER` is the whole test and costs one absolute load and one
 * compare. ENTITY_FRAME_EVENTS cannot serve: entity_effects_update lsrs it and
 * light_update calls that first, so the bit is gone before the tick asks.
 *
 * It is here and not in HYBRID_LIGHT_STATE (16 of 16) or HYBRID_LIGHT_SLOTS
 * (60 of 60) for the same reason light_screen_slot_limit is: both are exactly
 * full. It takes the byte above it in the same unowned gap.
 *
 * WHAT IT MEANS WHERE IT IS READ. update_starfield runs after
 * handle_collisions and update_player_fighter_weapon but BEFORE
 * entity_effects_update_with_light, so:
 *   - inside light_update (the contact kill, the tick, the install) the marker
 *     describes THIS frame exactly - the rotate has already happened;
 *   - inside the PairShot path it is one frame stale. That is conservative in
 *     the only direction that matters: a stale marker names frame N-1, and
 *     because rotate frames are never consecutive frame N cannot rotate
 *     either, so the compare answers "not a rotate frame", which is the right
 *     answer. It can miss a saving; it can never deny on a frame that does not
 *     rotate.
 * Also a bss segment with no file image: lifecycle_c_init clears it so a
 * garbage value cannot match FRAME_COUNTER once at startup. */
uint8_t light_rotate_frame;
#pragma bss-name ("HYBRID_HEAVY_BREAKUP")
/* Heavy break-up (plan-4.6-placement.md §7.4 variant 2, owner smoke
 * 2026-09-21). H14 shares this byte: bit7 is deferred death fragments,
 * bits0/1 are member damage requests. No additional per-frame test. It is the Heavy's equivalent of the Light's
 * LIGHT_BREAKUP_PENDING state, which the Light gets for free because it has a
 * per-slot state byte; HYBRID_HEAVY_STATE is 11 of 11, so this takes the next
 * byte of the same unowned gap light_screen_slot_limit and light_rotate_frame
 * took ($8126, $8127), leaving $8129-$813F, 23 B.
 *
 * It carries no position: begin_enemy_fighter_explosion_tail already writes
 * FIGHTER_EXPLOSION_X/Y + ENEMY_SLOT on the kill frame, before anything can
 * move, which is the enqueue the owner's effect-scheduling decision requires
 * and costs 0 new bytes. It carries no archetype either: ENEMY_ARCHETYPE
 * stands until the formation recycles, which cannot happen inside the two
 * frames this bit lives.
 *
 * Also a bss segment with no file image, so lifecycle_c_init clears it: a
 * garbage value here would make the first gameplay frame spawn a breakup
 * nobody killed. */
uint8_t heavy_breakup_pending;
#pragma bss-name ("HYBRID_LIGHT_LOOK")
/* Roadmap 4.6 step 5 (docs/plans/director-4.6.md §8.3): appearance variants
 * (decision AD - a re-skin chosen by level data, never new enemy code). Five
 * bytes of the unowned gap DIRECTOR_SECTOR_STATE left at $812E-$813F; both
 * Light areas are still exactly full. Bss with no file image, and none of it
 * is assumed zero:
 *   - light_wave_look is published by director_c_try_event before any
 *     admission of the wave that wears it can happen;
 *   - light_look_key is written by light_admit before it is read;
 *   - light_pair_key may hold garbage at gameplay start. A garbage key can at
 *     worst make rule 1 hand out a pair no slot shows, and the tick then
 *     installs that pair because light_appearance_installed was reset to
 *     NONE - one copy more, never a wrong bitmap. */
uint8_t light_wave_look;
/* The loops each slot's Interceptor has left, in wave_flags units ($40 a
 * loop, bits 6-7): the armed wave's flags written whole at admission, masked
 * where they are read; read only while the slot lives. */
uint8_t light_loops[LIGHT_SLOT_COUNT];
/* The look THIS admission wants: the published look, or - for appearance 0 -
 * the record's own offset, so a level without variants keys every pair on
 * the archetype exactly as before. */
static uint8_t light_look_key;
/* Per PAIR, the look it is wanted for. Written once at admission; the tick
 * installs whenever the pair's bitmap (light_appearance_installed) is not
 * that look, and the ASM install reads its source from here. Per pair rather
 * than per slot so that the tick's per-frame test stays one indexed compare
 * of two arrays under the same index - the shape of the compare it replaces. */
uint8_t light_pair_key[LIGHT_APPEARANCE_PAIRS];
/* VS65-38 (owner decision 2026-11-21, option b): no Light is admitted, and
 * no Light look installed, on the frame a Heavy formation is admitted.
 * enemy_c_spawn_raiders writes the formation's escort offset + 1 here (0: no
 * escort) with bit 7 set; enemy_c_light_wave clears bit 7 on that frame
 * without stepping, and admits the escort on the next. Its own byte under the
 * Light rows ($9FDD): every area here is full. director_c_init clears it
 * (HYBRID_C_EXT, lifecycle_c_init's home, is at its 16-B floor). */
#pragma bss-name (push, "HYBRID_LIGHT_ESCORT")
uint8_t light_escort_next;
#pragma bss-name (pop)
/* feat/interceptor-armour (owner answer F1 of 2026-10-12): the survived
 * hit's flash, per slot - a bit pattern the Light kernel writes when
 * enemy_c_light_hit returns 0 (the hit taken, the Light alive) and shifts left
 * once a frame; while its bit 7 is set the render draws the slot's two cells
 * with bit 7 cleared, so their colour-3 pixels show COLPF2. light_admit clears
 * it, so a slot never inherits its last occupant's flash. */
uint8_t light_flash[LIGHT_SLOT_COUNT];
#pragma bss-name ("BSS")

/* Keep the profile copy loop within one page without changing its bytes. */
static void bomber_turn(void);
static void encounter_light_admit(void);
static void heavy_publish_profile(void);

/* Reload the selected Light archetype's post-burst pause for this difficulty.
 * The three per-difficulty fields are adjacent, so one 8-bit index reaches
 * both the archetype record and the difficulty column. */
/* Light-class C in the code window $AE00-$BBFF (owner decision X, re-sized by
   Q-1 on 2026-09-23). It left
 * HYBRID_C_EXT because the SoA indexing grew it past the extension's tail:
 * MEASURED +242 B for the slot indexing alone, against 613 B of extension
 * before, which overflowed LIGHT_CODE's run window by 175 B. The window is
 * where plan §3.1 puts it; only the timing is earlier than §6 expected. */
#pragma code-name (push, "HYBRID_C_WINDOW")
#pragma rodata-name (push, "HYBRID_C_WINDOW_RODATA")

/* Claim this frame's expensive-event token. Returns 1 when the caller may go
 * ahead. The reset is lazy - whoever asks first on a new frame refills it -
 * which is what lets the kill path and the tick share one budget with no
 * frame-start hook and no ASM write (plan §2.5). */
static uint8_t light_take_token(void)
{
    if (light_token_frame != FRAME_COUNTER) {
        light_token_frame = FRAME_COUNTER;
        light_token = light_token_budget;
    }
    if (light_token == 0u) {
        return 0u;
    }
    --light_token;
    return 1u;
}
/* VS65-166: a region run's fire takes the same budget. scripts/build.mjs
 * exports this label from the generated assembly: dropping `static` makes
 * cc65 emit the body 33 B earlier in the window, which moved the per-frame
 * Light C (MEASURED). */

/* Claim the token for a DEFERRABLE (visual-only) event on its FIRST attempt.
 * Plan §4.6, owner 2026-09-21: a ring rotate is the single most expensive
 * thing the frame does that the Light class cannot influence, and MEASURED the
 * binding frames of the whole replay set are rotate frames, so a deferrable
 * event that lands on one stacks ~1,000 cycles onto the worst frame there is.
 * It is refused here WITHOUT burning a token - the frame's token stays
 * available to a consumer that is not deferrable.
 *
 * The delay this can add is exactly one frame, and that is a property of the
 * scroll cadence rather than of this code: rotate frames are never
 * consecutive (src/main.s asserts it - WORLD_SCROLL_RATE_HARD*2 <=
 * WORLD_SCROLL_RATE_DENOMINATOR, the largest rate over the shared
 * denominator, so the accumulator can never carry twice in a row), so the
 * frame after a denial is never a rotate frame.
 *
 * The forcing rule that BOUNDS the wait is not here, it is at the retry: see
 * the BREAKUP_PENDING branch of light_tick_body. */
uint8_t light_take_deferrable_token(void)
{
    if (light_rotate_frame == FRAME_COUNTER) {
        return 0u;
    }
    return light_take_token();
}

/* Live slots, counted rather than kept: a four-byte scan, at admission and
 * at a sector's row-count end (director_c_sector_cut). */
uint8_t light_live_count(void)
{
    light_work = 0u;
    light_slot = LIGHT_SLOT_COUNT;
    do {
        --light_slot;
        if (light_state[light_slot] != ENEMY_INACTIVE) {
            ++light_work;
        }
    } while (light_slot != 0u);
    return light_work;
}

static void light_reload(void)
{
    /* Difficulty is fixed for a game and the archetype for a slot's life, but
     * the column is now resolved per reload rather than held per slot: one
     * add against a byte of per-slot state (plan §2.1, "derived and dropped").
     * light_record is the ticked slot's offset, hoisted by the caller. */
    light_post_burst_slot = (uint8_t)(light_record + DIFFICULTY_SETTING);
    /* Through a scalar, not straight into the array: cc65 cannot hold two
     * indices at once and builds a ptr1 pointer for the destination if the
     * value is itself an indexed load. Same reason everywhere below. */
    light_fire_work =
        (&enemy_archetypes.byte[ENEMY_ARCHETYPE_FIELD_POST_BURST])[light_post_burst_slot];
    light_fire_timer[light_slot] = light_fire_work;
}

#pragma code-name (pop)
#pragma rodata-name (pop)

void lifecycle_c_init(void)
{
    CAPITAL_SECTOR_STATE = SECTOR_FIGHTER;
    ENEMY_ACTIVE = ENEMY_INACTIVE;
    ENEMY_MEMBER_STATE_0 = ENEMY_INACTIVE;
    ENEMY_MEMBER_STATE_1 = ENEMY_INACTIVE;
    ENEMY_HP_0 = 0u;
    ENEMY_HP_1 = 0u;
    ENEMY_LIVE_COUNT = 0u;
    /* Every slot, not only the one in use: the range is boot-time A2 staging
     * before gameplay init, so nothing here may be assumed zero. */
    light_slot = LIGHT_SLOT_COUNT;
    do {
        --light_slot;
        light_state[light_slot] = ENEMY_INACTIVE;
        light_burst_left[light_slot] = 0u;
        /* the rebuilt playfield has no Light backing, in either row */
        light_screen_hi[light_slot] = 0u;
        (&light_screen_hi[LIGHT_SLOT_COUNT])[light_slot] = 0u;
        light_code[light_slot] = LIGHT_SCREEN_CODE;
        light_archetype[light_slot] = LIGHT_OFFSET_WINGMAN;
    } while (light_slot != 0u);
    /* copy_charset has just rebuilt glyphs 120-125 from the frontend source,
     * so no pair holds a Light bitmap however this game was reached. */
    light_slot = LIGHT_APPEARANCE_PAIRS;
    do {
        --light_slot;
        light_appearance_installed[light_slot] = LIGHT_APPEARANCE_NONE;
    } while (light_slot != 0u);
    light_screen_slot_limit = 0u;
    light_rotate_frame = 0u;
    heavy_breakup_pending = 0u;
    light_token_budget = LIGHT_TOKEN_BUDGET;
    light_token = LIGHT_TOKEN_BUDGET;
    light_token_frame = FRAME_COUNTER;
    light_wave_lock = 0u;
    light_wave_remaining = 0u;
    light_wave_timer = 0u;
    light_wave_entry = 0u;
    light_wave_archetype = LIGHT_OFFSET_WINGMAN;
    light_wave_spacing_frames = 0u;
    heavy_escort_offset = NO_ESCORT;
    heavy_wave_flags = 0u;
    ENEMY_ARCHETYPE = ROSTER_SHAPE_RAIDER;
    heavy_archetype_offset = HEAVY_OFFSET_RAIDER;
    heavy_hull_colour = BROADSIDE_WARNING_COLOUR;
    heavy_publish_profile();
}

/* Sector-state transitions run from the reusable resident window $8602-$86F9
 * (step 4.3), which frees the contiguous HYBRID_C_EXT tail for Light-class
 * growth. The code itself is unchanged; only its placement moved. */
extern void l2_c_enter(void);
extern void l2_c_phase(void);
extern void l2_space(void);
#pragma code-name (push, "HYBRID_C_SECTOR")
uint8_t sector_c_update_first_capital(void)
{
    /* Roadmap 4.6 step 2: the frame gate is gone. CAPITAL_DUE is raised by the
     * Director when its row clock enters a CAPITAL sector (plan §4, owner
     * decision 3), so this routine is only the ENTRY half of the test now -
     * and the entry half is unchanged, which is why the capital still waits
     * for a drained playfield exactly as it did. */
    /* M5b-S3: one mask for both entries, so a frame with neither flag pays
     * nothing new (spike, plan §5.11.1: HYBRID_C_SECTOR +14 B, 0 cycles). */
    if ((DIRECTOR_STATE_FLAGS &
        (DIRECTOR_FLAG_CAPITAL_DUE | DIRECTOR_FLAG_BOSS_DUE)) == 0u) {
        return 0u;
    }
    /* Capital frames skip the fighter publication window, so the Light must
     * also be unpublished (its late erase done) before the sector leaves.
     * The drain half of that test is sector_c_drain_clear (roadmap 4.3 step
     * 5); the sector-state half stays here because each caller wants a
     * different state. */
    if (sector_c_drain_clear() == 0u || CAPITAL_SECTOR_STATE != SECTOR_FIGHTER) {
        return 0u;
    }
    /* M5b-S3: the boss enters on the same drained playfield the capital
     * waits for (plan §4.4). The flag is consumed first: the entry never
     * returns, and nothing must see it again in this game. */
    if ((DIRECTOR_STATE_FLAGS & DIRECTOR_FLAG_BOSS_DUE) != 0u) {
        /* feat/sector-flow, the owner's smoke of 2026-10-09: the world stops
         * at the entry and nothing moves a debris cell again, so a piece live
         * now would stay frozen on screen for the whole fight. Wait for it:
         * the world still scrolls until the entry, it falls off the bottom as
         * it always does, and the boss sector admits no new debris. The
         * capital does not wait: carried SPACE debris clears before its first
         * island; the capital sector itself admits no small debris (§BW). */
        if ((ENTITY_ACTIVE_MASK & ENTITY_DEBRIS_ACTIVE) != 0u) {
            return 0u;
        }
        DIRECTOR_STATE_FLAGS &= (uint8_t)~DIRECTOR_FLAG_BOSS_DUE;
        asm_boss_enter();
    }
    CAPITAL_SECTOR_STATE = SECTOR_CAPITAL_ENGINES;
    l2_c_enter();
    DIRECTOR_STATE_FLAGS >>= 1;
    return 1u;
}

/* Roadmap 4.6 step 4: the phase starts come from the level's HullGeometry
 * page instead of constants. Module = row / 8. Because every hull is
 * right-aligned, the prow ends on module 119 and DRAIN starts on module 121
 * for every length. L2 reads both bytes of the row clock and owns its module
 * scratch; the runtime never assumes the high byte is zero. */
void sector_c_update_capital_phase(void)
{
    l2_c_phase();
}

void sector_c_begin_complete(void)
{
    ENTITY_SPAWN_TIMER_HI = PLAYFIELD_RING_ROWS;
    CAPITAL_SECTOR_STATE = SECTOR_CAPITAL_COMPLETE;
}

void sector_c_complete_scroll_tick(void)
{
    if ((DIRECTOR_STATE_FLAGS & DIRECTOR_FLAG_COMPLETE) != 0u) {
        return;
    }
    --ENTITY_SPAWN_TIMER_HI;
    if (ENTITY_SPAWN_TIMER_HI == 0u) {
        CAPITAL_SECTOR_STATE = SECTOR_FIGHTER;
        ENTITY_SPAWN_TIMER_LO = ENTITY_INITIAL_DELAY;
        l2_space();                /* capital ends: restore SPACE rate/unhook */
    }
}

uint8_t sector_c_force_final_drain(void)
{
    if ((DIRECTOR_STATE_FLAGS & DIRECTOR_FLAG_COMPLETE) == 0u ||
        CAPITAL_SECTOR_STATE == SECTOR_CAPITAL_COMPLETE) {
        return 0u;
    }
    CAPITAL_SECTOR_STATE = SECTOR_CAPITAL_DRAIN;
    return 1u;
}
#pragma code-name (pop)

/* The Light escort admission of a Heavy formation. A Light still descending
 * from an earlier formation keeps its lifecycle. */
/* Light-class ADMISSION is cold: it runs on an admission attempt, not on
 * every frame, so it stays in the resident extension rather than competing
 * with the hot tick and the ASM kernel for the 1,536-B code window. That
 * tail is the one owner decision X created: 451 B free before this block.
 * Cross-segment calls cost nothing - every call here is already a jsr. */
#pragma code-name (push, "HYBRID_C_EXT")
#pragma rodata-name (push, "RODATA")

/* How many slots this sector may hold live at once. Roadmap 4.6 step 2: the
 * number is min(the SectorDef's requested Light cap, the runtime ceiling for
 * the sector's kind and subtype), computed once in director_c_light_ceiling.
 * The three-way test this replaced said the same thing about the level the
 * runtime happened to carry - CAPITAL zero, ELITE one, SWARM three - and says
 * it now about whichever level is loaded.
 *
 * The one rule that is NOT level data stays here: a capital sector is
 * fighter-only whatever its SectorDef asks for, because the Light publication
 * belongs to the fighter window that capital frames never run (plan §5.1,
 * owner decision 1). The CAPITAL row of the ceiling table is zero as well, so
 * this is belt and braces on a sector-state transition the level cannot see. */
static uint8_t light_ceiling(void)
{
    if (CAPITAL_SECTOR_STATE != SECTOR_FIGHTER) {
        return 0u;
    }
    return director_c_light_ceiling();
}

/* The first free slot, or LIGHT_SLOT_COUNT when every slot is taken. */
static uint8_t light_free_slot(void)
{
    light_slot = 0u;
    while (light_slot != LIGHT_SLOT_COUNT) {
        if (light_state[light_slot] == ENEMY_INACTIVE) {
            return light_slot;
        }
        ++light_slot;
    }
    return LIGHT_SLOT_COUNT;
}

/* Which appearance pair an admission of `light_record` may use, or
 * LIGHT_APPEARANCE_PAIRS when none may be taken (plan §2.3):
 *   1. a pair already wanted for this look - share it, no install. Roadmap 4.6
 *      step 5: the look is light_look_key, not the archetype, so a plain and
 *      a re-skinned Wingman never share. Two operands changed and nothing
 *      else: this function stays 124 B in HYBRID_C_EXT, whose record is full;
 *   2. else a pair no live slot still has on screen - take it and rewrite;
 *   3. else refuse; the caller retries next frame.
 * Rule 2's screen test is what stops a freshly freed pair from being
 * rewritten while its last user's cells are still published: the erase
 * happens in the kill frame's late window, so the next frame sees hi = 0. */
static uint8_t light_pair_for_record(void)
{
    light_work = 0u;
    while (light_work != LIGHT_APPEARANCE_PAIRS) {
        if (light_pair_key[light_work] == light_look_key) {
            return light_work;
        }
        ++light_work;
    }
    light_work = 0u;
    while (light_work != LIGHT_APPEARANCE_PAIRS) {
        light_fire_work = (uint8_t)(LIGHT_SCREEN_CODE + light_work + light_work);
        light_pair_free = 1u;
        light_slot = LIGHT_SLOT_COUNT;
        do {
            --light_slot;
            if (light_code[light_slot] == light_fire_work &&
                light_screen_hi[light_slot] != 0u) {
                light_pair_free = 0u;   /* still on screen: the pair is in use */
            }
        } while (light_slot != 0u);
        if (light_pair_free != 0u) {
            return light_work;
        }
        ++light_work;
    }
    return LIGHT_APPEARANCE_PAIRS;
}

/* THE one place a slot is filled. Both admission paths - the Heavy escort and
 * the provisional wave - come through here, which is what lets plan §2.5 [C3]
 * make admission a token consumer at step 4 in a single edit. Returns 1 when
 * a slot was taken.
 *
 * Its three inputs are statics, not parameters: cc65 passes a second argument
 * on the C software stack, and the C-stack audit requires zero. light_record
 * names the archetype; the entry column is ignored by an escort, which takes
 * its leader's on its first tick. */
static uint8_t light_admit(void)
{
    light_fire_work = light_ceiling();
    if (light_fire_work == 0u) {
        return 0u;                  /* CAPITAL is fighter-only */
    }
    if (light_live_count() >= light_fire_work) {
        return 0u;
    }
    if (light_free_slot() == LIGHT_SLOT_COUNT) {
        return 0u;
    }
    /* Plan §2.5 [C3]: admission is the fourth consumer. M1 MEASURED the
     * admission frame as the binding row of the whole replay set - +1,629
     * cycles over a standing frame - so an admission that would land on a
     * frame whose token is spent slips one frame, which nobody sees, rather
     * than stacking two expensive events. Claimed LAST, after every cheap
     * refusal above, so a refused admission never burns a token. */
    if (light_take_token() == 0u) {
        return 0u;
    }
    light_slot_save = light_slot;   /* light_pair_for_record walks the slots */
    /* Roadmap 4.6 step 5: the look this slot wears - the wave's payload look,
     * or the record itself for appearance 0. */
    light_look_key = light_wave_look;
    if (light_look_key == 0u) {
        light_look_key = light_record;
    }
    light_work = light_pair_for_record();
    if (light_work == LIGHT_APPEARANCE_PAIRS) {
        return 0u;                  /* rule 3: retry next frame */
    }
    light_pair_key[light_work] = light_look_key;
    light_scratch = (uint8_t)(LIGHT_SCREEN_CODE + light_work + light_work);
    light_slot = light_slot_save;
    /* RAISE the limit as the slot is filled (owner decision 2026-09-21). The
     * limit is derived once per frame in enemy_c_light_wave, which runs at the
     * top of light_update - after handle_collisions, and after the Director's
     * own admission in integration_update_enemy. Without this, light_shot
     * would read a limit computed before this slot existed and the slot would
     * be unhittable for a frame. Raising here makes the limit at least the
     * highest occupied slot for every reader at every point in the frame, so
     * it can only ever be stale-HIGH, which walks a spare slot rather than
     * skipping a live one. The alternative was to rely on admission setting
     * y = 0 and on light_shot's gameplay-top test rejecting it - an implicit
     * chain, and the wrong kind. */
    light_work = (uint8_t)(light_slot + 1u);
    if (light_work > light_slot_limit) {
        light_slot_limit = light_work;
    }
    light_code[light_slot] = light_scratch;
    light_archetype[light_slot] = light_record;
    light_work = LIGHT_FIELD(ENEMY_ARCHETYPE_FIELD_HIT_POINTS);
    light_hp[light_slot] = light_work;
    asm_m3_skin();
    light_burst_left[light_slot] = 0u;
    light_y[light_slot] = 0u;
    light_flash[light_slot] = 0u;
    light_x[light_slot] = light_admit_entry;
    /* The armed wave's flags whole: the mask waits for the top phase, so
     * the admission frame - the binding row of the fence (MEASURED) - pays
     * one load and one store. After the two zero stores, which share one
     * load. */
    light_loops[light_slot] = heavy_wave_flags;
    light_state[light_slot] = light_admit_state;
    light_reload();
    return 1u;
}

/* The armed LIGHT wave, one admission attempt per frame from the kernel.
 * Roadmap 4.6 step 2: every number it spends is a WaveDef field that
 * director_c_try_event published - the archetype, the entry column, the member
 * count and the spacing - so this stepper holds no schedule of its own. It is
 * no longer armed by enemy_c_recycle and no longer needs a build flag: a level
 * that authors a Light wave gets one.
 *
 * The lock is what keeps Heavy and swarm from ever coexisting: ASM's Heavy
 * retry asks _asm_director_can_allocate, which refuses while it is set. The
 * Director will not advance its cursor past this wave until the lock lifts.
 *
 * The stepper runs EVERY frame, unlike the admission it calls, so it belongs
 * in the window with the rest of the per-frame path. */
#pragma code-name (push, "HYBRID_C_WINDOW")
static void light_wave_step(void)
{
    if (light_wave_lock == 0u) {
        return;
    }
    if (light_wave_remaining != 0u) {
        if (light_wave_timer != 0u) {
            --light_wave_timer;
            return;                 /* spacing-limited: no admission attempt */
        }
        light_record = light_wave_archetype;
        light_admit_entry = light_wave_entry;
        light_admit_state = LIGHT_ACTIVE_FREE;
        if (light_admit() == 0u) {
            return;                 /* refused: retry next frame */
        }
        asm_m3_admit();
        --light_wave_remaining;
        light_wave_timer = light_wave_spacing_frames;
        return;
    }
    /* The wave is spent; the lock lifts once its last member has gone. */
    if (light_live_count() == 0u) {
        light_wave_lock = 0u;
    }
}

/* Once per frame, before the kernel's slot loops (owner decision 2026-09-21,
 * fix (a) for the step-5 regression). The multi-slot loops were costing +246
 * cycles on frames with NO Light alive - four empty-slot rejects in each of
 * three loops, every frame - which the marginal population delta could not
 * see because that cost sits in both of its arms.
 *
 * light_slot_limit is the number of slots the kernel must walk: the highest
 * occupied slot plus one, and 0 when the sector holds none. It is DERIVED by
 * a scan here, not maintained incrementally, so it cannot desync from the
 * states it describes.
 *
 * It is computed AFTER the wave's own admission and is safe to use for the
 * rest of the frame: the only other admission path, enemy_c_spawn_raiders,
 * runs earlier in the frame, so occupancy cannot grow between here and
 * light_publish. It can only SHRINK - a retire or a kill - which leaves the
 * limit stale-high, and a stale-high limit walks a spare slot rather than
 * skipping a live one.
 *
 * WHERE IT LOWERS, and why that is safe. This is the only place it drops, and
 * it drops at the top of light_update - which is AFTER handle_collisions, so a
 * slot killed this frame can fall outside the limit while its cells are still
 * published. The invariant is therefore NOT "nothing above the limit carries
 * screen_hi"; that is briefly false by construction. The invariant that holds
 * is the one the kernel depends on:
 *
 *   no LIMIT-GATED consumer ever needs a slot above the limit.
 *
 * All three gated consumers - light_update's tick loop, light_publish's render
 * loop and light_shot's target scan - key on STATE, and a slot above the limit
 * has state 0: nothing to tick, nothing to draw, nothing to hit. The one
 * consumer that keys on screen_hi is light_publish's ERASE loop, and it is
 * deliberately NOT gated: it stays full-width so a slot that died above the
 * limit still has its cells restored in the same late window.
 * tests/light-wingman.test.mjs pins that directly. */
void enemy_c_light_wave(void)
{
    /* VS65-38 (option b): a Heavy formation was admitted this frame. Its
     * escort and any Light wave armed after it wait one frame. The stepper
     * has nothing else to do here: the Heavy was admitted with the lock clear,
     * so a wave can only have been armed since, with its timer at 0. One
     * load and a taken branch on every other frame. */
    if (light_escort_next == 0u) {
        light_wave_step();
    } else if ((light_escort_next & LIGHT_ESCORT_HEAVY_FRAME) != 0u) {
        light_escort_next &= (uint8_t)~LIGHT_ESCORT_HEAVY_FRAME;
    } else {
        encounter_light_admit();
        light_wave_step();
    }
    /* Unrolled, and on purpose: this runs on EVERY frame, so a loop over the
     * volatile light_slot would re-read it per iteration and cost more than
     * the three ASM loops it exists to skip - MEASURED, that was the first
     * attempt. Constant indices compile to four `lda _light_state+k`. */
    if (light_state[3] != ENEMY_INACTIVE) {
        light_slot_limit = 4u;
    } else if (light_state[2] != ENEMY_INACTIVE) {
        light_slot_limit = 3u;
    } else if (light_state[1] != ENEMY_INACTIVE) {
        light_slot_limit = 2u;
    } else if (light_state[0] != ENEMY_INACTIVE) {
        light_slot_limit = 1u;
    } else {
        light_slot_limit = 0u;
    }
}
#pragma code-name (pop)

#pragma code-name (pop)
#pragma rodata-name (pop)

uint8_t enemy_c_retire_member(void)
{
    if (ENEMY_TARGET_SLOT == 0u) {
        ENEMY_MEMBER_STATE_0 = ENEMY_INACTIVE;
    } else {
        ENEMY_MEMBER_STATE_1 = ENEMY_INACTIVE;
    }
    --ENEMY_LIVE_COUNT;
    return ENEMY_LIVE_COUNT;
}

/* Owner-approved recovery A: the cutoff bypasses motion HP watches. This
 * resident C decision queues only a visual notice on surviving departure hits.
 * Tail calls replace existing nonlethal returns; no idle/row/frame polling. */
extern uint8_t heavy_departure;
#pragma code-name (push, "HYBRID_C_WINDOW_LOOK")
uint8_t enemy_c_heavy_departure_notice(void)
{
    /* departure is checked-home data too: never inspect it after disarm. */
    if (U8_AT(0x86B3u) != 0u && U8_AT(0x009Au) == 6u && heavy_departure != 0u) {
        heavy_breakup_pending |= (uint8_t)(ENEMY_TARGET_SLOT + 1u);
    }
    return 0u;
}
#pragma code-name (pop)

uint8_t enemy_c_apply_pending_damage(void)
{
    if (ENEMY_TARGET_SLOT == 0u) {
        if (ENEMY_MEMBER_STATE_0 != ENEMY_ACTIVE_STATE) {
            return 0u;
        }
        if (ENEMY_HP_0 > ENEMY_PENDING_DAMAGE_0) {
            ENEMY_HP_0 = (uint8_t)(ENEMY_HP_0 - ENEMY_PENDING_DAMAGE_0);
            return enemy_c_heavy_departure_notice();
        }
        ENEMY_MEMBER_STATE_0 = ENEMY_INACTIVE;
        ENEMY_HP_0 = 0u;
    } else {
        if (ENEMY_MEMBER_STATE_1 != ENEMY_ACTIVE_STATE) {
            return 0u;
        }
        if (ENEMY_HP_1 > ENEMY_PENDING_DAMAGE_1) {
            ENEMY_HP_1 = (uint8_t)(ENEMY_HP_1 - ENEMY_PENDING_DAMAGE_1);
            return enemy_c_heavy_departure_notice();
        }
        ENEMY_MEMBER_STATE_1 = ENEMY_INACTIVE;
        ENEMY_HP_1 = 0u;
    }
    --ENEMY_LIVE_COUNT;
    if (ENEMY_LIVE_COUNT == 0u) {
        ENEMY_ACTIVE = ENEMY_EXPLODING_STATE;
    }
    return 1u;
}

void enemy_c_recycle(void)
{
    ENEMY_ACTIVE = ENEMY_INACTIVE;
    /* Empty P1/P2 lend their registers to capital's M1/M2 (PRIOR 0).
     * Heavy admission publishes a hull colour before drawing either player. */
    heavy_hull_colour = BROADSIDE_WARNING_COLOUR;
    /* Roadmap 4.6 step 2: nothing is armed here any more. A swarm follows a
     * Heavy formation because the LEVEL authored a Light wave on the next row,
     * not because a recycle poked a measurement counter. The
     * --force-light-population scaffolding that stood in for a WaveDef while
     * the format was being designed goes with it. */
}

/* Once per gameplay frame, per slot. Returns the selected record's weapon
 * class (never zero) when the Light fires, 0 otherwise; ASM tags the shot
 * with it. enemy_c_light_tick below wraps this to apply the appearance
 * install, which is the one return that outranks a fire. */
#pragma code-name (push, "HYBRID_C_WINDOW")
#pragma rodata-name (push, "HYBRID_C_WINDOW_RODATA")

static uint8_t light_tick_body(void)
{
    /* ASM sets light_slot before the call. */
    if (light_state[light_slot] == ENEMY_INACTIVE) {
        return 0u;
    }
    if (light_state[light_slot] == LIGHT_BREAKUP_PENDING) {
        /* Erased, scored and sounded already. THE FORCING RULE (plan §4.6,
         * owner 2026-09-21): this state IS the one bit of per-slot history the
         * rule needs - a slot only reaches it by having been deferred once -
         * so this second attempt is not gated at all. It ignores the rotate
         * marker AND the token budget and spawns now.
         *
         * That is what bounds the wait at two frames by construction, with no
         * counter and no comparison against a deadline. Before the rule the
         * pending slot waited for "the first later frame with a free token",
         * which had no bound at all; a rotate gate on top of an unbounded wait
         * was the reason §4.6 stopped short of shipping. One frame of extra
         * work here is the price of that bound, and it is the cheap direction:
         * the frame it lands on is never a rotate frame when the deferral came
         * from the rotate gate. */
        light_state[light_slot] = ENEMY_INACTIVE;
        return LIGHT_RETURN_BREAKUP;
    }
    if (CAPITAL_SECTOR_STATE != SECTOR_FIGHTER) {
        /* fighter-only lifecycle */
        light_state[light_slot] = ENEMY_INACTIVE;
        return 0u;
    }
    light_record = light_archetype[light_slot];
    if (light_state[light_slot] == LIGHT_ACTIVE_ESCORT &&
        ENEMY_MEMBER_STATE_0 != ENEMY_ACTIVE_STATE) {
        light_state[light_slot] = LIGHT_ACTIVE_FREE;
    }
    if (light_state[light_slot] != LIGHT_ACTIVE_ESCORT) {
        light_fire_work = asm_m3_tick();
        if (light_fire_work != M3_NO_PATH) {
            return light_fire_work;
        }
        /* Free flight. A Wingman that lost its leader drifts straight down at
         * the Heavy descent rate; an Interceptor is born free-flying and flies
         * its standoff (the constants above). PLAYER_X_MIN equals
         * LIGHT_X_FIRST, so only the upper bound needs clamping, exactly as
         * the formation branch does. */
        light_work = light_y[light_slot];
        if (light_record == LIGHT_OFFSET_WINGMAN) {
            ++light_work;
        } else {
            /* No column while it leaves: the fire gate below compares
             * light_x with light_target_x, and no Light X is 0. */
            light_target_x = 0u;
            light_fire_work = light_burst_left[light_slot];
            if (light_fire_work >= INTERCEPTOR_LIFE_FRAMES) {
                /* The body's result byte is free until it returns. Tested
                 * without it: a store and a reload less (feat/boss-order-scale,
                 * the dead zone's bytes). */
                if ((uint8_t)(light_loops[light_slot] & INTERCEPTOR_LOOP_MASK) == 0u) {
                    light_work = (uint8_t)(light_work - INTERCEPTOR_CLIMB);
                } else {
                    /* Each slot holds 2 rows lower, as its standoff holds 2
                     * rows higher: a swarm at the top does not merge. */
                    light_tick_result = (uint8_t)((uint8_t)(light_slot << INTERCEPTOR_SLOT_SHIFT) +
                        INTERCEPTOR_TOP_HOLD);
                    /* y >= row + 3 as row + 2 < y: one branch, not two
                     * (fix/audit-m5, a byte toward M5-02's below). */
                    if ((uint8_t)(light_tick_result + (INTERCEPTOR_CLIMB - 1u)) < light_work) {
                        light_work = (uint8_t)(light_work - INTERCEPTOR_CLIMB);
                    } else {
                        light_work = light_tick_result;
                    }
                    light_fire_work = (uint8_t)(light_fire_work + INTERCEPTOR_TOP_STEP);
                    light_burst_left[light_slot] = light_fire_work;
                    if (light_fire_work == 0u) {
                        /* A loop spent: bits 6-7 are at least 1 here, so the
                         * flags' low bits ride along unborrowed. */
                        light_tick_result = (uint8_t)(light_loops[light_slot] - INTERCEPTOR_LOOP_UNIT);
                        light_loops[light_slot] = light_tick_result;
                    }
                }
            } else {
                ++light_fire_work;
                light_burst_left[light_slot] = light_fire_work;
                /* The player's distance below, top to top, against the
                 * standoff plus the slot's own rows (a swarm stacks instead
                 * of merging). It tracks at the player's speed (half speed
                 * while holding is 13 packed bytes, a twelfth window sector).
                 *
                 * fix/audit-m5 (M5-02): the distance less the slot's rows
                 * used to wrap when the player was nearer than those rows -
                 * slot 2 back from its hold at y 64 over a player at y 80 is
                 * -16, read as 240, a dive into the fighter. The slot's rows
                 * now go into the thresholds, so the distance itself never
                 * goes negative while the Light is above the player's top:
                 * nearer than the standoff, rows included, is a back-off.
                 * Above the Light's top (the byte wraps, as before) the
                 * player has passed it, and the dive takes it away. */
                light_target_x = (uint8_t)((uint8_t)(light_slot << INTERCEPTOR_SLOT_SHIFT) + INTERCEPTOR_STANDOFF_FAR);
                if ((light_tick_result = (uint8_t)(PLAYER_Y - light_work)) >= light_target_x) {
                    light_work = (uint8_t)(light_work + INTERCEPTOR_DIVE);
                } else if ((uint8_t)(light_tick_result + (INTERCEPTOR_STANDOFF_FAR - INTERCEPTOR_STANDOFF_NEAR)) < light_target_x &&
                           light_work >= INTERCEPTOR_BACKOFF) {
                    light_work = (uint8_t)(light_work - INTERCEPTOR_BACKOFF);
                }
                /* The ship's centre column, (player_x + 8 - 4 + 2) & $FC with
                 * the escort's rounding: the ship's shot leaves at player_x + 8
                 * and crosses the Light's [x, x + 8). Its left edge, player_x &
                 * $FC, held the Light one HPOS beside that line, out of every
                 * shot (fix/interceptor-speed §2.2). The laser at light_x + 2
                 * still lands on the fighter. */
                light_target_x = (uint8_t)((uint8_t)(PLAYER_X + (uint8_t)(LIGHT_CENTRE_OFFSET + LIGHT_ROUND)) & 0xFCu);
                if (light_target_x > LIGHT_X_LAST) {
                    light_target_x = LIGHT_X_LAST;
                }
                /* The dead zone (feat/boss-order-scale, the owner's decision
                 * of 2026-10-16 on the gfx-regression audit): it holds its
                 * column while the ship's centre is within 4 HPOS of its own -
                 * exactly while the ship's shot, player_x + 8, crosses its [x, x + 8)
                 * (the side where the shot would pass beside it is left out:
                 * the catch rule, plan interceptor-speed §2.2). There its
                 * column is the player's: it holds and fires. Outside it the
                 * tracking is unchanged. */
                light_fire_work = light_x[light_slot];
                if ((uint8_t)(light_fire_work - PLAYER_X - 1u) < INTERCEPTOR_DEAD_ZONE) {
                    light_target_x = light_fire_work;
                }
                /* One store for both steps - holding, it stores the byte it
                 * read: 5 B under the two stores it replaces. */
                if ((FRAME_COUNTER & INTERCEPTOR_TRACK_DIVE) == 0u) {
                    if (light_fire_work < light_target_x) {
                        light_fire_work = (uint8_t)(light_fire_work + LIGHT_X_STEP);
                    } else if (light_fire_work != light_target_x) {
                        light_fire_work = (uint8_t)(light_fire_work - LIGHT_X_STEP);
                    }
                    light_x[light_slot] = light_fire_work;
                }
            }
        }
        light_y[light_slot] = light_work;
        if (light_work >= LIGHT_RETIRE_Y) {
            light_state[light_slot] = ENEMY_INACTIVE;
            return 0u;
        }
    } else {
        /* The escort's column in one 8-bit add: cc65 promotes
         * ENEMY_X_0 + 4 + 2 to int and emits two; the byte is the same. */
        light_work = (uint8_t)((uint8_t)(ENEMY_X_0 + (uint8_t)(LIGHT_CENTRE_OFFSET + LIGHT_ROUND)) & 0xFCu);
        if (light_work > LIGHT_X_LAST) {
            light_work = LIGHT_X_LAST;
        }
        /* A sideways Heavy can leave left of the character playfield. The
         * escort must stay addressable, just as the upper clamp guarantees. */
        if (light_work < LIGHT_X_FIRST) {
            light_work = LIGHT_X_FIRST;
        }
        light_x[light_slot] = light_work;
        /* 0 above the lag: a leader under LIGHT_LAG_Y wraps the byte to
         * 244 or more, and nothing else reaches it (fix/audit-m5, 3 B
         * toward M5-02's standoff: one read and one branch fewer). */
        light_work = (uint8_t)(ENEMY_Y_0 - LIGHT_LAG_Y);
        if (light_work >= (uint8_t)(0u - LIGHT_LAG_Y)) {
            light_work = 0u;
        }
        light_y[light_slot] = light_work;
    }
    /* The assignment in the test: cc65 keeps the loaded byte (a reload less,
     * feat/boss-order-scale - the dead zone's last byte). */
    if ((light_fire_work = light_fire_timer[light_slot]) != 0u) {
        --light_fire_work;
        light_fire_timer[light_slot] = light_fire_work;
        return 0u;
    }
    if (light_work < LIGHT_FIRE_TOP || light_work >= LIGHT_FIRE_BOTTOM ||
        (PLAYER_LIFECYCLE & 1u) != 0u) {
        return 0u;
    }
    /* An Interceptor fires only in the player's column: straight down onto
     * the fighter, never an aimed shot. Out of it, the reload waits. */
    if (light_record != LIGHT_OFFSET_WINGMAN &&
        light_x[light_slot] != light_target_x) {
        return 0u;
    }
    /* Plan §2.5: a slot whose reload expires on a spent frame fires next
     * frame instead. The timer is simply not taken past zero, so no cadence
     * state moves and nothing is lost but one frame. */
    if (light_take_token() == 0u) {
        return 0u;
    }
    /* Every Light record fires single shots (burst 1), so a shot is a
     * reload; light_burst_left is the Interceptor's age. */
    light_reload();
    return LIGHT_FIELD(ENEMY_ARCHETYPE_FIELD_WEAPON);
}

/* The tick ASM calls. The body above runs in full - motion, retirement and
 * fire cadence all happen on the admission frame exactly as before - and the
 * appearance install only replaces the RETURN, because the tick's return byte
 * is exclusive (plan §2.2) and ASM can perform one action per tick.
 *
 * Dropping a fire to install is possible in principle and unreachable in
 * practice: an install is pending only on a slot's first tick, and admission
 * has just called light_reload, so its fire timer is 56-96 frames from zero.
 * The install wins if they ever did collide, because the bitmap has to be
 * right before the slot's first render, whereas a shot can wait a frame. */
uint8_t enemy_c_light_tick(void)
{
    light_tick_result = light_tick_body();
    if (light_state[light_slot] == ENEMY_INACTIVE) {
        return light_tick_result;      /* retired, or never admitted */
    }
    /* Which appearance pair this slot's code names. Narrowed before the shift:
     * on the promoted int cc65 links shrax1. One statement, so the store the
     * two-statement form spent pays for the second index load the compare
     * below costs: MEASURED in the listing, the per-frame path from the
     * subtraction to the branch is 24 cycles and 18 bytes, as it was when the
     * compare read light_record (roadmap 4.6 step 5). */
    light_work = (uint8_t)((uint8_t)(light_code[light_slot] - LIGHT_SCREEN_CODE) >> 1u);
    if (light_appearance_installed[light_work] != light_pair_key[light_work]) {
        /* A consumer too (plan §2.5): the 16-byte copy is expensive and the
         * admission frame is the binding one. If the token is spent the
         * install simply happens next frame - the slot renders one frame with
         * whatever the pair held, which cannot be a different Light's bitmap
         * because §2.3 rule 2 only reassigns a pair no live slot still shows.
         * DEFERRABLE (plan §4.6): visual-only, already has a pending state,
         * already tolerates a frame. The pending condition
         * (light_appearance_installed != light_pair_key) is per PAIR and carries
         * no deferred-once bit, so unlike the breakup this claim is gated on
         * every attempt - which still adds at most one frame, because the
         * frame after a rotate frame is never a rotate frame. What the budget
         * does beyond that is unchanged from before this gate. */
        if (light_take_deferrable_token() == 0u) {
            return light_tick_result;
        }
        /* Marked as it is returned: asking the tick CONSUMES the decision, and
         * the kernel is trusted to act on that same return. Nothing calls the
         * tick twice in a frame, and nothing may start. */
        light_fire_work = light_pair_key[light_work];
        light_appearance_installed[light_work] = light_fire_work;
        return LIGHT_RETURN_INSTALL;
    }
    return light_tick_result;
}

/* One damage unit from a player PairShot or contact. ASM calls this only for
 * an active Light, whose HP is therefore at least one. Returns 1 when lethal. */
uint8_t enemy_c_light_hit(void)
{
    light_work = (uint8_t)(light_hp[light_slot] - 1u);
    light_hp[light_slot] = light_work;
    if (light_work != 0u) {
        return 0u;
    }
    /* The slot's own erase happens in this frame's late window either way -
     * that is the cheap part. What defers is the breakup SPAWN, which is
     * MEASURED 1,063 cycles of effect allocation and the first stagger render.
     * The kill itself, its score and its sound are NOT gated: light_destroyed
     * does them unconditionally on this frame whichever return this is, so the
     * player sees and hears the kill when it lands (plan §4.6).
     *
     * This is the event's FIRST attempt, so it takes the rotate gate. Its
     * second attempt is the BREAKUP_PENDING branch of light_tick_body, which
     * is not gated at all - the forcing rule. */
    if (light_take_deferrable_token() != 0u) {
        light_state[light_slot] = ENEMY_INACTIVE;
        return LIGHT_HIT_LETHAL_NOW;
    }
    light_state[light_slot] = LIGHT_BREAKUP_PENDING;
    return LIGHT_HIT_LETHAL_DEFER;
}

/* The Light escort admission of a Heavy formation. Roadmap 4.6 step 2: WHICH
 * Light is the WaveDef's `wave_member_offset`, read as the escort archetype
 * for a Heavy wave (plan §2.2), not a two-entry schedule and a counter. A
 * Light still descending from an earlier formation keeps its lifecycle.
 *
 * Roadmap 4.6 step 5 moved it here from HYBRID_C_EXT, unchanged: light_admit
 * gained the look key, extension record 5 has no spare byte, and this
 * function's only caller is enemy_c_spawn_raiders in the arena, for which a
 * call into the window costs the same jsr (docs/plans/director-4.6.md §8.3).
 * It sits at the END of the window's lifecycle code on purpose: placed ahead of
 * light_tick_body it pushed a taken branch of that per-frame path across a
 * page, +1 cycle per live Light per frame (MEASURED natively). */
static void encounter_light_admit(void)
{
    /* VS65-38: one frame after its formation, from enemy_c_light_wave. The
     * old store into light_archetype[light_slot] is gone: light_admit writes
     * the slot it takes, and light_slot here is whatever the last walk left. */
    light_record = (uint8_t)(light_escort_next - 1u);
    light_escort_next = 0u;
    light_admit_entry = LIGHT_X_ENTRY;
    light_admit_state = light_record == LIGHT_OFFSET_WINGMAN
        ? LIGHT_ACTIVE_ESCORT       /* takes its leader's column and lag */
        : LIGHT_ACTIVE_FREE;        /* no leader, ever: free-flying hunter */
    if (light_admit() != 0u) {
        asm_m3_escort();
    }
}

#pragma code-name (pop)
#pragma rodata-name (pop)

/* Heavy formation data and policy (roadmap 4.5c), placed in the reusable
 * runtime arena $7BD0-$7F0F (4.5M-M3). */
#pragma code-name ("HYBRID_C_ARENA")
#pragma rodata-name ("HYBRID_C_ARENA_RODATA")

/* Roadmap 4.3 step 5, plan §5. "Is the playfield drained?" - no hostile
 * pressure, no live Light, no Light backing still published. It was written
 * inline inside sector_c_update_first_capital, where the whole gate set has
 * run it clean on every capital entry; extracting it by name lets roadmap
 * 4.9's level boundary reuse exactly the same test instead of writing a
 * second one that drifts.
 *
 * NOTE, deliberate deviation from the plan's literal wording: §5 quotes the
 * clause as including `CAPITAL_SECTOR_STATE != SECTOR_FIGHTER`, but §5 also
 * gives 4.9's predicate as `... && CAPITAL_SECTOR_STATE ==
 * SECTOR_CAPITAL_COMPLETE && sector_c_drain_clear() && ...`. Those two cannot
 * both hold. The sector-state test is therefore left at each call site and
 * only the drain itself is extracted, which is what the name means and what
 * makes it reusable at both boundaries. */
uint8_t sector_c_drain_clear(void)
{
    if (asm_sector_pressure_active() != 0u) {
        return 0u;
    }
    /* Step 3: every slot, live or still published. A slot that died in the
     * kill frame's late window has state 0 but a non-zero screen_hi until the
     * next window erases it, and the capital must not scroll over that cell. */
    light_slot = LIGHT_SLOT_COUNT;
    do {
        --light_slot;
        if (light_state[light_slot] != ENEMY_INACTIVE ||
            light_screen_hi[light_slot] != 0u) {
            return 0u;
        }
    } while (light_slot != 0u);
    return 1u;
}

/* Roadmap 4.6 step 2: the Heavy smoke scheduler is gone. WHICH formation is
 * admitted, and whether it brings an escort, is the armed WaveDef's business
 * (director_c_request writes heavy_archetype_offset and heavy_escort_offset);
 * what is left here is PRESENTATION, indexed by the record the wave named.
 *
 * Two columns, one row per roster record (ROSTER FREEZE, decision 21): the
 * PMG art index the renderer dispatches on, and the full-HP hull colour the
 * veneer publishes to COLPM1/COLPM2. The Light rows exist so the lookup needs
 * no range test - a Light never reaches this path, because a Light wave never
 * asks the Heavy admission - and carry the Raider's values. */
#pragma rodata-name (push, "HYBRID_C_WINDOW_HEAVY_RODATA")
static const uint8_t heavy_roster_shape[4] = {
    ROSTER_SHAPE_RAIDER, ROSTER_SHAPE_RAIDER,
    ROSTER_SHAPE_RAIDER, ROSTER_SHAPE_BOMBER
};
static const uint8_t heavy_record_hull_colour[4] = {
    HULL_COLOUR_RAIDER, HULL_COLOUR_RAIDER,
    HULL_COLOUR_RAIDER, HULL_COLOUR_BOMBER
};

/* Admission health is a data profile, not another archetype. heavy_scratch
 * already holds archetype byte offset + difficulty after profile publication. */
static const uint8_t heavy_spawn_hp[39] = {
    1u,1u,1u, 0u,0u,0u,0u,0u,0u,0u,0u,0u,
    0u,0u,0u,0u,0u,0u,0u,0u,0u,0u,0u,0u,
    0u,0u,0u,0u,0u,0u,0u,0u,0u,0u,0u,0u,
    4u,4u,5u
};
static const uint8_t heavy_armoured_hp[3] = {2u,2u,3u};

/* Record field of each enemy_profile_* byte, in their declared order. */
static const uint8_t heavy_profile_fields[HEAVY_PROFILE_BYTES] = {
    ENEMY_ARCHETYPE_FIELD_MOVEMENT, ENEMY_ARCHETYPE_FIELD_FIRE_POLICY,
    ENEMY_ARCHETYPE_FIELD_BURST_COUNT, ENEMY_ARCHETYPE_FIELD_BURST_INTERVAL,
    ENEMY_ARCHETYPE_FIELD_POST_BURST, ENEMY_ARCHETYPE_FIELD_RENDERER,
    ENEMY_ARCHETYPE_FIELD_WEAPON, ENEMY_ARCHETYPE_FIELD_SCORE,
    ENEMY_ARCHETYPE_FIELD_DIRECTOR_VALUE
};
#pragma rodata-name (pop) /* A2: the 9-B profile-field table follows H9 data. */

/* Lane-sweep formation start, $5478-$5483 by slot: X, Y, direction, first
 * fire delay, first turn delay, hit-flash byte (last HP 4, no flash). Slot 0
 * starts left moving right, slot 1 mirrored right moving left; slot 1 also
 * fires 24 frames later. */
static const uint8_t bomber_formation_start[HEAVY_SLOT_STATE_LAST + 1u] = {
    48u, 176u,
    0u, 0u,
    1u, 0xFFu,
    48u, 72u,
    60u, 52u,
    4u, 4u
};
/* Per slot: lane bounds, and the depth to which the member enters at one line
 * per frame before cruising at one line every other frame. Slot 1 slows early,
 * so it trails slot 0 vertically and the pair is never phase-locked. */
static const uint8_t bomber_lane_first[RAIDER_SLOT_COUNT] = { 48u, 132u };
static const uint8_t bomber_lane_last[RAIDER_SLOT_COUNT] = { 92u, 176u };
static const uint8_t bomber_entry_depth[RAIDER_SLOT_COUNT] = { 40u, 16u };

/* Publish the derived profile of the selected Heavy record: the ASM kernel
 * reads its score, weapon cadence, movement and renderer. */
static void heavy_publish_profile(void)
{
    heavy_index = HEAVY_PROFILE_BYTES - 1u;
    do {
        heavy_scratch = (uint8_t)(heavy_profile_fields[heavy_index] + heavy_archetype_offset);
        heavy_scratch = enemy_archetypes.byte[heavy_scratch];
        (&enemy_profile_movement_id)[heavy_index] = heavy_scratch;
    } while (heavy_index-- != 0u);
    heavy_scratch = (uint8_t)(heavy_archetype_offset + DIFFICULTY_SETTING);
    enemy_profile_post_burst_frames =
        (&enemy_archetypes.byte[ENEMY_ARCHETYPE_FIELD_POST_BURST])[heavy_scratch];
}

/* Heavy formation admission: one archetype for both P1/P2 members. ASM has
 * already placed the Raider start state; a lane sweep replaces it. */
#pragma code-name (push, "HYBRID_C_WINDOW_HEAVY")
#pragma rodata-name (push, "HYBRID_C_WINDOW_HEAVY_RODATA")
void enemy_c_spawn_raiders(void)
{
    /* The record index inside the frozen roster, from the byte offset the
     * Director published. Four iterations at most; no division helper, which
     * cc65 would link as a runtime routine. */
    heavy_index = 0u;
    heavy_scratch = heavy_archetype_offset;
    while (heavy_scratch >= ENEMY_ARCHETYPE_RECORD_BYTES) {
        heavy_scratch = (uint8_t)(heavy_scratch - ENEMY_ARCHETYPE_RECORD_BYTES);
        ++heavy_index;
    }
    ENEMY_ARCHETYPE = heavy_roster_shape[heavy_index];
    heavy_hull_colour = heavy_record_hull_colour[heavy_index];
    heavy_publish_profile();
    /* C latches the pending wave profile at admission. No later wave arm can
     * alter a live formation's hold clock, row, kind or health. */
    heavy_descent_mask = 1u;
    if ((heavy_armoured = heavy_wave_flags & 0x20u) != 0u) {
        ENEMY_HP_0 = heavy_armoured_hp[DIFFICULTY_SETTING];
    } else {
        ENEMY_HP_0 = heavy_spawn_hp[heavy_scratch];
    }
    heavy_last_hp[1] = heavy_last_hp[0] = ENEMY_HP_1 = ENEMY_HP_0;
    heavy_hold_row = heavy_wave_hold_row;
    heavy_hold_left[0] = heavy_hold_left[1] = heavy_wave_hold_frames;
    heavy_damage_pending = heavy_dodge_left[0] = heavy_dodge_left[1] = 0u;
    heavy_breakup_pending &= 0x80u; /* admission drops every old visual request */
    ENEMY_MEMBER_STATE_0 = ENEMY_ACTIVE_STATE;
    ENEMY_MEMBER_STATE_1 = ENEMY_ACTIVE_STATE;
    ENEMY_LIVE_COUNT = RAIDER_SLOT_COUNT;
    ENEMY_ACTIVE = ENEMY_ACTIVE_STATE;
    if (enemy_profile_movement_id == ENEMY_MOVEMENT_BOMBER_LANE_SWEEP) {
        heavy_index = HEAVY_SLOT_STATE_LAST;
        do {
            heavy_scratch = bomber_formation_start[heavy_index];
            HEAVY_SLOT_STATE[heavy_index] = heavy_scratch;
        } while (heavy_index-- != 0u);
        HEAVY_SLOT_STATE[10] = ENEMY_HP_0;
        HEAVY_SLOT_STATE[11] = ENEMY_HP_0;
    }
    /* The wave's escort, or none: $FF is "no escort" (plan §2.2), which the
     * add makes 0. VS65-38 (option b): admitted one frame later, by
     * enemy_c_light_wave; bit 7 marks this frame for it. */
    light_escort_next = (uint8_t)(heavy_escort_offset + 1u + LIGHT_ESCORT_HEAVY_FRAME);
}

#pragma rodata-name (pop)
#pragma code-name (pop)

static void bomber_turn(void)
{
    heavy_member_direction ^= BOMBER_TURN_FLIP;
    heavy_member_turn_timer = (uint8_t)((FRAME_COUNTER & BOMBER_TURN_SPREAD) + BOMBER_TURN_MIN);
}

/* Readable HP base, then mutually exclusive flash/charge. Uses heavy_index
 * only: heavy_scratch carries the tick return value. Maximum luma 8+4=12. */
static void bomber_colour(void)
{
    heavy_index = ENEMY_HP_0_ADDRESS[HEAVY_SLOT];
    heavy_member_colour = BOMBER_RAMP_ENTRY(heavy_index);
    if (heavy_index != (heavy_member_aux & BOMBER_HP_MASK)) {
        heavy_member_aux = (uint8_t)(heavy_index | (BOMBER_FLASH_FRAMES << 4));
        if (heavy_index <= 2u) {
            heavy_breakup_pending |= (uint8_t)(HEAVY_SLOT + 1u);
        }
        heavy_index = 2u;
        if (heavy_member_x < PLAYER_X) {
            heavy_index = 254u;
        }
        heavy_dodge_left[HEAVY_SLOT] = heavy_index;
    }
    if (heavy_member_aux >= BOMBER_FLASH_STEP) {
        heavy_index = (uint8_t)(heavy_member_x + heavy_dodge_left[HEAVY_SLOT]);
        /* The PMG body stays inside the playable horizontal range. */
        if (heavy_index >= 48u && heavy_index <= 176u) {
            heavy_member_x = heavy_index;
        }
        heavy_member_colour += BOMBER_FLASH_LUMA;
    }
}

/* Fire gates shared by the attack start and every shell of the salvo. */
static uint8_t bomber_may_fire(void)
{
    return heavy_member_y >= BOMBER_FIRE_TOP && heavy_member_y <= BOMBER_FIRE_BOTTOM &&
        (PLAYER_LIFECYCLE & PLAYER_DYING_OR_OVER) == 0u &&
        (DIRECTOR_STATE_FLAGS & DIRECTOR_FLAG_CAPITAL_DUE) == 0u;
}

/* Heavy tick of one live Bomber member (HEAVY_SLOT), called by the ASM member
 * loop after it captured the member's old Y. Y grows by at most one line, as
 * erase_enemy_departing_row requires. Returns 0, or the record's weapon_class
 * when this member fires a shell; ASM emits exactly that class and publishes
 * heavy_member_colour for this member. */
uint8_t enemy_c_heavy_tick_original(void)
{
    heavy_scratch = 0u;
    bomber_colour(); /* observe the hit before deciding whether Y may move */
    if (heavy_member_direction == BOMBER_ATTACK) {
        if (--heavy_member_turn_timer == 0u) {
            if (bomber_may_fire() != 0u) {
                heavy_scratch = enemy_profile_weapon_class;
                if (--heavy_member_fire_timer != 0u) {
                    heavy_member_turn_timer = enemy_profile_burst_interval;
                    goto colour;
                }
            }
            /* Salvo done or aborted: reload and sweep off in a fresh direction. */
            heavy_member_fire_timer = enemy_profile_post_burst_frames;
            heavy_member_direction = 1u;
            if ((FRAME_COUNTER & 2u) != 0u) {
                heavy_member_direction = 0xFFu;
            }
            bomber_turn();
        }
        goto colour;
    }
    if ((heavy_member_y == heavy_hold_row && heavy_hold_left[HEAVY_SLOT] != 0u) ||
        heavy_member_aux >= BOMBER_FLASH_STEP) {
        goto fire;
    }
    if (heavy_member_y < bomber_entry_depth[HEAVY_SLOT] ||
        ((FRAME_COUNTER ^ HEAVY_SLOT) & 1u) == 0u) {
        ++heavy_member_y;
    }
    if (--heavy_member_turn_timer == 0u) {
        bomber_turn();
    }
    heavy_index = (uint8_t)(heavy_member_x + heavy_member_direction);
    if (heavy_index < bomber_lane_first[HEAVY_SLOT] ||
        heavy_index > bomber_lane_last[HEAVY_SLOT]) {
        bomber_turn();
    } else {
        heavy_member_x = heavy_index;
    }
fire:
    if (heavy_member_fire_timer != 0u) {
        --heavy_member_fire_timer;
    } else if (bomber_may_fire() != 0u) {
        /* Brake and charge; the salvo starts when the aim hold expires. */
        heavy_member_direction = BOMBER_ATTACK;
        heavy_member_turn_timer = BOMBER_AIM_FRAMES;
        heavy_member_fire_timer = enemy_profile_burst_count;
    }
colour:
    if (heavy_member_aux >= BOMBER_FLASH_STEP) {
        heavy_member_aux -= BOMBER_FLASH_STEP;
    } else if (heavy_member_direction == BOMBER_ATTACK) {
        /* Publish the new attack state on its transition frame, as before. */
        heavy_member_colour += BOMBER_CHARGE_LUMA;
    }
    if (heavy_member_y == heavy_hold_row && heavy_hold_left[HEAVY_SLOT] != 0u) {
        heavy_index = (uint8_t)(heavy_hold_left[HEAVY_SLOT] - 1u);
        heavy_hold_left[HEAVY_SLOT] = heavy_index;
        if (heavy_index == 0u) {
            heavy_member_direction = 1u;
            heavy_member_fire_timer = enemy_profile_post_burst_frames;
        }
    }
    return heavy_scratch;
}

/* THE HEAVY BREAK-UP CLAIM (plan-4.6-placement.md §7.4 variant 2, owner smoke
 * 2026-09-21). Called by ASM on a Heavy member's kill frame, AFTER
 * begin_enemy_fighter_explosion has captured the member's hull position, and
 * before anything decides whether to spawn fragments. Returns 1 when the
 * fragments may spawn on this very frame, 0 when they are deferred.
 *
 * It is a DEFERRABLE consumer of the one-expensive-event token in exactly the
 * sense plan-light-multiplicity.md §4.6 defines: visual only, its position is
 * already captured, and it is forced within two frames. So it claims through
 * light_take_deferrable_token, which is why that wrapper stopped being static
 * - the gate itself stays in the window with the Light's own two consumers,
 * and this third one reaches it by name rather than by a second copy.
 *
 * What is NOT gated, on either return: the kill, its score, its sound and the
 * COLBK flash. resolve_enemy_damage does all four on the kill frame whichever
 * way this answers, exactly as light_destroyed does for a Light.
 *
 * A break-up already pending is answered 0 without a claim. The effect pool
 * holds ONE break-up (EFFECT_ACTIVE_LIMIT 5 = one core + four fragments), so
 * a second Heavy member dying while the first is still pending cannot produce
 * a second cluster whatever this returns; spending a token to spawn one that
 * the pending retry would wipe a frame later is the worst of both. The
 * position the retry then uses is the SECOND member's, because
 * begin_enemy_fighter_explosion_tail has just overwritten the snapshot - the
 * truncation plan §7.6 records as owner question Q-3, resolved here in the
 * cheap direction. */
#pragma code-name (push, "HYBRID_C_WINDOW_LOOK")
uint8_t enemy_c_heavy_breakup_policy(void)
{
    if ((heavy_breakup_pending & 0x80u) != 0u) {
        return 0u;
    }
    /* THE ROTATE GATE (docs/plans/m3-waves-heavy.md §9). This claim runs
     * inside handle_collisions, BEFORE update_starfield decides whether the
     * frame rotates, so the marker light_take_deferrable_token tests still
     * names an earlier frame and its rotate test can never be true here. Ask
     * the question this point in the frame can answer: will this frame
     * rotate? A denial parks without touching the token, exactly as the
     * marker's denial does; the frame after a rotate frame never rotates. */
    if (asm_world_rotate_due() != 0u) {
        heavy_breakup_pending |= 0x80u;
        return 0u;
    }
    if (light_take_deferrable_token() != 0u) {
        return 1u;
    }
    /* Deferred once. THE FORCING RULE: the retry is in ASM, at the head of
     * update_enemy, and is not gated at all - it ignores the rotate marker and
     * the token budget alike. That is what bounds the wait at two frames with
     * no counter, exactly as the Light's BREAKUP_PENDING branch does. */
    heavy_breakup_pending |= 0x80u;
    return 0u;
}

#pragma code-name (pop)

/* Fixed 33-byte arena entry: build pins the 3-byte tail-call + 30-byte pad. */
uint8_t enemy_c_heavy_breakup_claim(void)
{
    return enemy_c_heavy_breakup_policy();
}

#pragma code-name (push, "CONTENT_CODE")
extern void asm_heavy_departure_erase(void);
uint8_t cc2_heavy_tick(void)
{
    if (heavy_departure != 0u) {
        /* QUAD body is 32 HPOS wide; screen is [32,224). Its centre is
         * nearer the left edge below X112, right otherwise (ties right).
         * One/two HPOS steps give three raster pixels/frame on average.
         * Monotonic X keeps the chosen side stable without new state. */
        heavy_index = (uint8_t)(1u + (FRAME_COUNTER & 1u));
        if (heavy_member_x < 112u) {
            if (heavy_member_x > heavy_index) {
                heavy_member_x -= heavy_index;
                return 0u;
            }
            heavy_member_x = 0u;
        } else {
            if (heavy_member_x < (uint8_t)(224u - heavy_index)) {
                heavy_member_x += heavy_index;
                return 0u;
            }
            heavy_member_x = 224u;
        }
        /* Clear the old plane before the existing Y240 retirement dispatch;
         * its usual one-departing-row erase alone would leave stale bytes. */
        asm_heavy_departure_erase();
        heavy_member_y = 240u;
        return 0u;               /* never emit a departure shot */
    }
    return enemy_c_heavy_tick_original();
}

/* H14 policy runs only through the resident home/phase guard. Requests share
 * breakup's existing polled byte: bits0/1 damage, bit7 death. The obsolete
 * heavy_damage_pending byte remains reserved at its ABI address. */
#define HEAVY_VISUAL_APPLIED     ((volatile uint8_t*)0x54C0u)
#define HEAVY_VISUAL_RETRY       U8_AT(0x54C2u)
#define HEAVY_VISUAL_FLAGS       U8_AT(0x54C3u)
#define HEAVY_VISUAL_REQUEST     ((volatile uint8_t*)0x54C4u)
#define HEAVY_MEMBER_STATES      ((volatile uint8_t*)0x5470u)
uint8_t enemy_c_heavy_visual_claim(void)
{
    heavy_scratch = 0u;
    heavy_index = 1u;
    do {
        HEAVY_VISUAL_REQUEST[heavy_index] = 0u;
        if ((heavy_breakup_pending & (heavy_index + 1u)) != 0u &&
            HEAVY_MEMBER_STATES[heavy_index] == ENEMY_ACTIVE_STATE &&
            ENEMY_HP_0_ADDRESS[heavy_index] != 0u &&
            ENEMY_HP_0_ADDRESS[heavy_index] <= 2u &&
            ((HEAVY_VISUAL_FLAGS & 0x20u) != 0u || ENEMY_ARCHETYPE == 2u)) {
            heavy_scratch = (uint8_t)(3u - ENEMY_HP_0_ADDRESS[heavy_index]);
            HEAVY_VISUAL_REQUEST[heavy_index] = heavy_scratch;
            if (heavy_scratch <= HEAVY_VISUAL_APPLIED[heavy_index]) {
                HEAVY_VISUAL_REQUEST[heavy_index] = 0u;
            }
        }
    } while (heavy_index-- != 0u);
    /* Prune dead/retired/already-applied requests before any denial. Death
     * priority was consumed by ASM before this function could be entered. */
    heavy_scratch = 0u;
    if (HEAVY_VISUAL_REQUEST[0] != 0u) { heavy_scratch = 1u; }
    if (HEAVY_VISUAL_REQUEST[1] != 0u) { heavy_scratch |= 2u; }
    heavy_breakup_pending = heavy_scratch;
    if (heavy_scratch == 0u) {
        HEAVY_VISUAL_RETRY = 0u;
        return 0u;
    }
    /* Choice B: retries ignore the token, but NEVER the rotate prediction. */
    if (asm_world_rotate_due() != 0u ||
        (HEAVY_VISUAL_RETRY == 0u && light_take_deferrable_token() == 0u)) {
        HEAVY_VISUAL_RETRY = 1u;
        return 0u;
    }
    HEAVY_VISUAL_RETRY = heavy_breakup_pending = 0u;
    return 1u;
}

/* Admission-only visual profile policy. Kept after existing hot window code;
 * ASM consumes the selected profile and performs operand/PMG publication. */
#pragma code-name (push, "HYBRID_C_WINDOW_LOOK")
void enemy_c_heavy_look_colour(void)
{
    /* Critic round 0 row 9 (owner decision 2026-11-22, option (a)): one hue
     * per region. Every Heavy drawn with the Raider art - the plain and the
     * armoured Raider, the Heavy Interceptor - wears the level's colour, its
     * region's hue. Shape 0 is tested as zero: the same bytes and cycles as
     * the armour test it replaces. VS65-185: the Bomber (shape 2, the only
     * other Heavy art) wears its region's ramp from admission on. */
    if (ENEMY_ARCHETYPE == ROSTER_SHAPE_RAIDER) {
        heavy_hull_colour = U8_AT(LEVEL_HEAVY_LOOK_COLOUR_ADDRESS);
    } else {
        heavy_hull_colour = BOMBER_RAMP_ENTRY(5u);
    }
}
#pragma code-name (pop)
#pragma code-name (pop)

/* M3 path and fire policy stays in the checked fighter/capital home.
 * A segment255 marker makes its timer dead; admission initializes every live
 * timer before it is read. No C stack arguments or new resident policy. */
#pragma data-name (push, "CONTENT_DATA")
uint8_t m3_path_segment[4] = {255u,255u,255u,255u};
uint8_t m3_path_timer[4] = {0u,0u,0u,0u};
uint8_t m3_armed_path = 255u;
static uint8_t m3_index = 0u;
static uint8_t m3_flags = 0u;
static uint8_t m3_dy = 0u;
static uint8_t m3_mirror_phase = 0u;
uint8_t m3_pulse_frame = 255u;
static uint8_t m3_pulse_mask = 0u;
static uint8_t m3_volley_valid = 0u;
#pragma data-name (pop)
#pragma rodata-name (push, "CONTENT_DATA")
static const uint8_t m3_next_step[4] = {3u,253u,250u,247u};
static const uint8_t m3_slot_bit[4] = {1u,2u,4u,8u};
#pragma rodata-name (pop)
#pragma rodata-name (push, "CONTENT_DATA")
#pragma code-name (push, "CONTENT_CODE")
void m3_reset(void)
{
    m3_index = 4u;
    do {
        --m3_index;
        m3_path_segment[m3_index] = M3_NO_PATH;
    } while (m3_index != 0u);
    m3_armed_path = M3_NO_PATH;
    m3_mirror_phase = 0u;
    m3_pulse_frame = 255u;
    m3_pulse_mask = 0u;
}

void m3_wave_arm(void)
{
    m3_index = U8_AT(0x80F7u);
    m3_armed_path = wave_path[m3_index];
    m3_mirror_phase = 0u;
}

void m3_escort(void)
{
    m3_path_segment[light_slot] = M3_NO_PATH;
    m3_pulse_mask &= (uint8_t)~m3_slot_bit[light_slot];
}

void m3_admit(void)
{
    m3_escort();
    if (m3_armed_path != M3_NO_PATH) {
        m3_dy = (uint8_t)(m3_armed_path | m3_mirror_phase);
        m3_path_segment[light_slot] = m3_dy;
        if ((heavy_wave_flags & 4u) != 0u) m3_mirror_phase ^= 128u;
        m3_index = (uint8_t)(m3_armed_path + 1u);
        m3_dy = level_paths[m3_index];
        m3_path_timer[light_slot] = m3_dy;
        /* Separate time-offset members at admission without changing path
         * policy, mirror parity or tracking targets. Entries are four-aligned;
         * wrap the tiny lower-edge underflow into the first four cells. */
        m3_dy = (uint8_t)(light_slot << 2u);
        m3_dy = (uint8_t)(light_x[light_slot] - m3_dy);
        if (m3_dy < LIGHT_X_FIRST) m3_dy += 16u;
        light_x[light_slot] = m3_dy;
    }
}

/* One common player target for movement and fire eligibility. */
static void m3_target(void)
{
    light_target_x = (uint8_t)((uint8_t)(PLAYER_X + 6u) & 0xFCu);
    if (light_target_x > LIGHT_X_LAST) light_target_x = LIGHT_X_LAST;
    if (light_target_x < LIGHT_X_FIRST) light_target_x = LIGHT_X_FIRST;
}

/* Caller supplies this member's segment flags and current/snapshot Y.
 * Reload readiness is checked by the caller without advancing it here. */
static uint8_t m3_ready(void)
{
    if ((m3_flags & 16u) == 0u ||
        (uint8_t)(light_work - LIGHT_FIRE_TOP) >= (LIGHT_FIRE_BOTTOM - LIGHT_FIRE_TOP) ||
        (PLAYER_LIFECYCLE & 1u) != 0u) return 0u;
    if ((light_loops[light_slot] & 128u) != 0u &&
        (uint8_t)(light_x[light_slot] - light_target_x + 4u) >= 9u) return 0u;
    return 1u;
}

/* Only called at an opening, once. The existing Director lock admits one
 * free path wave at a time, so all live path members share the volley mode.
 * Snapshot before movement; each slot rechecks its post-motion eligibility.
 * Admission clears its mask bit, preventing reuse from joining a late pulse. */
#pragma code-name (push, "M3_L2")
void m3_prepare_volley(void)
{
    m3_pulse_frame = FRAME_COUNTER;
    m3_pulse_mask = 0u;
    light_slot_save = light_slot;
    light_slot = LIGHT_SLOT_COUNT;
    do {
        --light_slot;
        if (light_state[light_slot] == LIGHT_ACTIVE_FREE &&
            m3_path_segment[light_slot] != M3_NO_PATH &&
            light_fire_timer[light_slot] == 0u) {
            m3_index = (uint8_t)((m3_path_segment[light_slot] & 127u) + 2u);
            m3_flags = level_paths[m3_index];
            light_work = light_y[light_slot];
            if (m3_ready() != 0u) m3_pulse_mask |= m3_slot_bit[light_slot];
        }
    } while (light_slot != 0u);
    light_slot = light_slot_save;
    if (m3_pulse_mask != 0u && light_take_token() == 0u) m3_pulse_mask = 0u;
}
#pragma code-name (pop)

uint8_t m3_path_tick(void)
{
    m3_index = m3_path_segment[light_slot];
    if (m3_index == M3_NO_PATH) return M3_NO_PATH;
    m3_target();
    m3_volley_valid = 0u;
    if ((light_loops[light_slot] & 64u) != 0u) m3_volley_valid = asm_m3_volley();
    m3_index = m3_path_segment[light_slot] & 127u;
    m3_dy = level_paths[m3_index];
    m3_index = (uint8_t)(m3_index + 2u);
    m3_flags = level_paths[m3_index];
    /* Valid Y0..231 plus dy-2..2: either edge, including unsigned upward
     * wrap, gives a result>=232. Test before publishing, then share cleanup. */
    light_work = (uint8_t)(light_y[light_slot] + m3_dy);
    if (light_work >= LIGHT_RETIRE_Y) goto retire;
    light_y[light_slot] = light_work;
    if ((m3_flags & 12u) != 0u && (FRAME_COUNTER & (m3_flags & 3u)) == 0u) {
        m3_index = m3_flags & 12u;
        light_fire_work = light_x[light_slot];
        if (m3_index == 12u) {
            m3_dy = 4u;
            if (light_fire_work >= light_target_x) m3_dy = 252u;
            if (light_fire_work == light_target_x) m3_dy = 0u;
        } else {
            m3_dy = m3_index & 8u;
            m3_dy = (uint8_t)(4u - m3_dy);
            if ((m3_path_segment[light_slot] & 128u) != 0u) m3_dy = (uint8_t)(0u - m3_dy);
        }
        m3_dy = (uint8_t)(light_fire_work + m3_dy);
        if ((uint8_t)(m3_dy - LIGHT_X_FIRST) <= (LIGHT_X_LAST - LIGHT_X_FIRST))
            light_x[light_slot] = m3_dy;
    }
    m3_dy = m3_path_timer[light_slot];
    if (m3_dy != 0u) {
        --m3_dy;
        m3_path_timer[light_slot] = m3_dy;
        if (m3_dy == 0u) {
            if ((m3_flags & 128u) != 0u) goto retire;
            m3_dy = (uint8_t)((m3_flags >> 5u) & 3u);
            /* Compiled relative transitions stay inside one12-B record.
             * Their8-bit addition preserves the packed mirror bit directly. */
            m3_index = (uint8_t)(m3_path_segment[light_slot] + m3_next_step[m3_dy]);
            m3_path_segment[light_slot] = m3_index;
            m3_index = (uint8_t)((m3_index & 127u) + 1u);
            m3_dy = level_paths[m3_index];
            m3_path_timer[light_slot] = m3_dy;
        }
    }
    light_fire_work = light_fire_timer[light_slot];
    if (light_fire_work != 0u) {
        --light_fire_work;
        light_fire_timer[light_slot] = light_fire_work;
        return 0u;
    }
    if (m3_ready() == 0u) return 0u;
    if (m3_volley_valid != 0u) {
        if (m3_pulse_frame != FRAME_COUNTER ||
            (m3_pulse_mask & m3_slot_bit[light_slot]) == 0u) return 0u;
        m3_pulse_mask ^= m3_slot_bit[light_slot];
    } else if (light_take_token() == 0u) return 0u;
    light_reload();
    return LIGHT_FIELD(ENEMY_ARCHETYPE_FIELD_WEAPON);
retire:
    light_state[light_slot] = ENEMY_INACTIVE;
    m3_path_segment[light_slot] = M3_NO_PATH;
    return 0u;
}
#pragma code-name (pop)
#pragma rodata-name (pop)

/* C-skin: selected per-level appearance owns HP,0 inherits the archetype.
 * Separate L2 admission-only policy; resident guard precedes this entry. */
#pragma code-name (push, "M3_L2")
#pragma rodata-name (push, "M3_L2")
void m3_skin_admit(void)
{
    m3_index = (uint8_t)((light_wave_look >> 4u) & 3u);
    light_work = ((const uint8_t*)0xABB3u)[m3_index];
    if (light_work != 0u) light_hp[light_slot] = light_work;
}
#pragma rodata-name (pop)
#pragma code-name (pop)
