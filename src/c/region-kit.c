/* VS65-169 (campaign enemies v2 T1, docs/plans/campaign-enemies-v2.md §2.1):
 * the region phase kit. One interpreter shared by every region Light of a
 * run; each enemy type is data - a short phase script plus a type record -
 * generated from assets/regions/region-N.json by scripts/region-content.mjs
 * (build/region-kit.h). The first type is the Lockbolt (VS65-167), whose
 * flight this kit reproduces frame for frame.
 *
 * The run's ASM half (src/hybrid/region-kit.s) aliases the resident state and
 * holds the generic telegraph write; the resident P2 core calls the two
 * functions below through the run's dispatcher only while L2 is valid and the
 * run is armed (docs/plans/overlays-v2.md §12-§14).
 *
 * C owns the decisions (which wave a type claims, HP and score, the flight,
 * the telegraph's on/off, the fire and the retirement); ASM publishes the
 * telegraph (glyph bytes) and the kernel the rest (pair, contact, hits, kill,
 * shot). A region Light is a Light: Light contact, its weapon class's shot,
 * the P2 per-slot score.
 *
 * A phase p is one entry of five structure-of-arrays tables (the level core's
 * layout: cc65 indexes them with a plain `ldy` and never builds a pointer):
 *   ph_dy[p]   added to y every frame (two's complement: $FE climbs 2);
 *   ph_lat[p]  bits 0-1 cadence mask M and bits 2-3 match V: one 4-HPOS cell
 *              toward the target on frames whose timer t has (t & M) == V;
 *              bits 4-5 the target: 0 none, 1 the binding's lane for this
 *              member's flank, 2 the flank's playfield edge, 3 the player's
 *              column; bit 6 the telegraph blinks (4 frames on, 4 off, steady
 *              for the last KIT_STEADY_FRAMES of a timed phase); bit 7 the
 *              telegraph is steady;
 *   ph_end[p]  bits 0-2 how the phase ends: 0 after arg frames, 1 once y >=
 *              arg, 2 hold: y clamps at arg and the phase ends on the target,
 *              3 fire weapon class bits 3-4 with the frame's token, giving up
 *              after arg frames, 4 retire before moving when y < arg (top
 *              exit), 5 retire before moving when y >= arg (bottom exit);
 *              bit 5 arg indexes kit_diff_arg[arg + difficulty]; bit 6 the
 *              timer keeps counting into the next phase;
 *   ph_arg[p]  frames, a row, or a kit_diff_arg triple;
 *   ph_next[p] the next phase.
 * The telegraph is evaluated after a transition, on the new phase: the tip
 * goes out on the shot's frame. Two verbs are compiled only into a run whose
 * scripts use them (the generator's KIT_HAS_PLAYER, KIT_HAS_BOTTOM): the
 * player-column target and the bottom exit; region 1's run has neither. The
 * test-only kit probe run (assets/regions/kit-probe.json) uses both.
 *
 * Per-slot state lives in the slot's own fields: light_burst_left = the
 * phase + 1 (0 on the admission frame, written by light_admit),
 * light_fire_timer = the phase's frame count, light_loops = the flank (0 left,
 * 1 right; written once, on the admission frame). The wave's type is a run
 * static: the wave lock admits one Light wave at a time and holds until its
 * members are gone.
 *
 * No parameters, no locals, no software stack: the build refuses any cc65
 * stack or helper use, as for every resident C module. */
#include "region-kit.h"

/* The Light slots and the wave bytes (src/c/lifecycle.c), the P2 score, the
 * Director's cursor and count (src/c/director.c), M3's armed path, the
 * player's column: named by the generated build/region-run-imports.inc,
 * aliased in region-kit.s. */
extern unsigned char light_slot;
extern unsigned char light_state[4];
extern unsigned char light_hp[4];
extern unsigned char light_x[4];
extern unsigned char light_y[4];
extern unsigned char light_fire_timer[4];
extern unsigned char light_burst_left[4];
extern unsigned char light_loops[4];
extern unsigned char region_light_score[4];
extern unsigned char light_wave_archetype;
extern unsigned char light_wave_look;
extern unsigned char light_wave_spacing_frames;
extern unsigned char region_wave_remaining;
extern unsigned char region_wave_index;
extern unsigned char region_level_id;
extern unsigned char region_difficulty;
extern unsigned char m3_armed_path;
extern unsigned char player_x;
extern unsigned char light_take_token(void);
/* ASM (region-kit.s): the type's telegraph rows, armed (A != 0) or as its
 * look has them, into the ticked slot's pair. */
extern void __fastcall__ region_kit_tip(unsigned char on);

#define LAT_CADENCE   0x03u
#define LAT_TARGET    0x30u
#define LAT_TO_LANE   0x10u
#define LAT_TO_FLANK  0x20u
#define LAT_TO_PLAYER 0x30u
#define LAT_BLINK     0x40u
#define LAT_STEADY    0x80u

#define END_KIND      0x07u
#define END_FRAMES    0u
#define END_PASS_Y    1u
#define END_HOLD      2u
#define END_FIRE      3u
#define END_TOP       4u
#define END_BOTTOM    5u
#define END_BY_DIFFICULTY 0x20u
#define END_KEEP_TIMER    0x40u

#define CELL_HPOS     4u
#define M3_NO_PATH    255u

#pragma code-name ("REGION_RUN")
#pragma rodata-name ("REGION_RUN")
#pragma data-name ("REGION_RUN")
#pragma bss-name ("REGION_RUN")

/* Generated (build/region-kit.h): types, bindings, phases. */
static const unsigned char type_hp[KIT_TYPES] = { KIT_TYPE_HP };
static const unsigned char type_score[KIT_TYPES] = { KIT_TYPE_SCORE };
static const unsigned char type_look[KIT_TYPES] = { KIT_TYPE_LOOK };
static const unsigned char type_count[KIT_TYPES] = { KIT_TYPE_COUNT };
static const unsigned char type_spacing[KIT_TYPES] = { KIT_TYPE_SPACING };
static const unsigned char type_entry[KIT_TYPES] = { KIT_TYPE_ENTRY };
static const unsigned char type_first[KIT_TYPES] = { KIT_TYPE_FIRST };
static const unsigned char bind_level[KIT_BINDINGS] = { KIT_BIND_LEVEL };
static const unsigned char bind_wave[KIT_BINDINGS] = { KIT_BIND_WAVE };
static const unsigned char bind_type[KIT_BINDINGS] = { KIT_BIND_TYPE };
/* Two lanes per binding: [2b] the left member's, [2b+1] the right one's. */
static const unsigned char bind_lane[KIT_BINDINGS * 2u] = { KIT_BIND_LANE };
static const unsigned char kit_diff_arg[KIT_DIFF_ARGS] = { KIT_DIFF_ARG };
static const unsigned char ph_dy[KIT_PHASES] = { KIT_PH_DY };
static const unsigned char ph_lat[KIT_PHASES] = { KIT_PH_LAT };
static const unsigned char ph_end[KIT_PHASES] = { KIT_PH_END };
static const unsigned char ph_arg[KIT_PHASES] = { KIT_PH_ARG };
static const unsigned char ph_next[KIT_PHASES] = { KIT_PH_NEXT };

/* The claimed wave's type: region_kit_tip (ASM) reads it too. */
unsigned char rk_type;
static unsigned char rk_i;
static unsigned char rk_bind;       /* 2 x the claimed binding */
static unsigned char rk_flank;      /* the next member's flank */
static unsigned char rk_tip;        /* the telegraph is on screen */
static unsigned char rk_want;       /* tip()'s argument: a static, not the C stack */
/* The ticked slot's fields: the ASM veneer (region-kit.s region_tick) copies
 * them in before the C tick and back after it, with one slot index (cc65
 * reloads it for every indexed access); rk_fire is its return value. */
unsigned char rk_phase;
unsigned char rk_x;
unsigned char rk_y;
unsigned char rk_timer;
unsigned char rk_side;
unsigned char rk_fire;
/* The phase's bytes (load()) and its target column. */
static unsigned char rk_lat;
static unsigned char rk_end;
static unsigned char rk_arg;
static unsigned char rk_target;
static unsigned char rk_kind;

/* REGION_RUN_FN_WAVE_ARM: claim the wave the Director is arming if a binding
 * names it: the region record, the type's look, member count and spacing; the
 * armed M3 path is dropped (a pathed WaveDef admits pathless region Lights
 * and stays the stock wave when the run is absent). */
void region_c_wave_arm(void)
{
    rk_i = 0u;
    do {
        if (bind_level[rk_i] == region_level_id &&
            bind_wave[rk_i] == region_wave_index) {
            rk_type = bind_type[rk_i];
            light_wave_archetype = KIT_RECORD;
            light_wave_look = type_look[rk_type];
            light_wave_spacing_frames = type_spacing[rk_type];
            region_wave_remaining = type_count[rk_type];
            m3_armed_path = M3_NO_PATH;
            rk_bind = (unsigned char)(rk_i + rk_i);
            rk_flank = 0u;
            return;
        }
        ++rk_i;
    } while (rk_i != KIT_BINDINGS);
}

/* Publish rk_want only when it changes. */
static void tip(void)
{
    if (rk_tip != rk_want) {
        rk_tip = rk_want;
        region_kit_tip(rk_want);
    }
}

/* The phase's bytes; a difficulty-indexed argument through its triple. */
static void load(void)
{
    rk_lat = ph_lat[rk_phase];
    rk_end = ph_end[rk_phase];
    rk_arg = ph_arg[rk_phase];
    if ((rk_end & END_BY_DIFFICULTY) != 0u) {
        rk_i = (unsigned char)(rk_arg + region_difficulty);
        rk_arg = kit_diff_arg[rk_i];
    }
}

/* One frame of a flying member. */
static void flight(void)
{
    ++rk_timer;
    load();
    rk_kind = (unsigned char)(rk_end & END_KIND);
    if (rk_kind >= END_TOP) {
        /* the exits: retire before the move, never advance */
#if KIT_HAS_BOTTOM
        if (rk_kind == END_BOTTOM) {
            if (rk_y >= rk_arg) goto retire;
        } else
#endif
        if (rk_y < rk_arg) goto retire;
    }
    rk_y += ph_dy[rk_phase];
    rk_target = rk_x;
    rk_i = (unsigned char)(rk_lat & LAT_TARGET);
    if (rk_i != 0u) {
        /* the phase's target column, then one cell toward it on the
         * phase's cadence */
        if (rk_i == LAT_TO_LANE) {
            rk_i = (unsigned char)(rk_bind + rk_side);
            rk_target = bind_lane[rk_i];
#if KIT_HAS_PLAYER
        } else if (rk_i == LAT_TO_PLAYER) {
            /* the column a stock path aims at (lifecycle.c m3_target) */
            rk_target = (unsigned char)((unsigned char)(player_x + 6u) & 0xFCu);
            if (rk_target > KIT_X_LAST) rk_target = KIT_X_LAST;
            if (rk_target < KIT_X_FIRST) rk_target = KIT_X_FIRST;
#endif
        } else {
            rk_target = KIT_X_FIRST;
            if (rk_side != 0u) {
                rk_target = KIT_X_LAST;
            }
        }
        rk_i = (unsigned char)(rk_lat >> 2);
        rk_i ^= rk_timer;
        if ((unsigned char)(rk_i & rk_lat & LAT_CADENCE) == 0u) {
            if (rk_x < rk_target) {
                rk_x += CELL_HPOS;
            } else if (rk_x != rk_target) {
                rk_x -= CELL_HPOS;
            }
        }
    }
    if (rk_kind < END_TOP) {
        /* frames and a token-less fire compare the timer, the rest y */
        rk_i = rk_y;
        if (rk_kind == END_FRAMES) {
            rk_i = rk_timer;
        } else if (rk_kind == END_FIRE) {
            /* The fire takes the frame's expensive-event token, as a stock
             * Light's does; without one within arg frames, no shot. */
            rk_i = rk_timer;
            rk_fire = light_take_token();
            if (rk_fire != 0u) {
                rk_fire = (unsigned char)((rk_end >> 3) & 3u);
                rk_i = 255u;
            }
        }
        if (rk_i >= rk_arg) {
            if (rk_kind == END_HOLD) {
                rk_y = rk_arg;
                if (rk_x != rk_target) goto telegraph;
            }
            if ((rk_end & END_KEEP_TIMER) == 0u) {
                rk_timer = 0u;
            }
            /* The next phase. Its telegraph is evaluated below; only a
             * blinking one needs the phase's argument. */
            rk_phase = ph_next[rk_phase];
            rk_lat = ph_lat[rk_phase];
            if ((rk_lat & LAT_BLINK) != 0u) {
                load();
            }
        }
    }
telegraph:
    /* The telegraph's state for the (possibly new) phase: steady, or
     * blinking 4 on / 4 off with the last KIT_STEADY_FRAMES steady; nothing
     * to do for a phase without one while the tip is off. */
    if ((rk_lat & (LAT_BLINK | LAT_STEADY)) == 0u) {
        if (rk_tip == 0u) return;
        rk_want = 0u;
    } else if ((rk_lat & LAT_STEADY) != 0u) {
        rk_want = 1u;
    } else {
        rk_i = (unsigned char)(rk_arg - rk_timer);
        rk_want = 1u;
        if (rk_i >= KIT_STEADY_FRAMES) {
            rk_want = (unsigned char)((rk_i >> 2) & 1u);
        }
    }
    tip();
    return;
retire:
    light_state[light_slot] = 0u;
}

/* REGION_RUN_FN_TICK, behind the ASM veneer (region-kit.s region_tick), which
 * copies the ticked slot's phase, column, row and timer into rk_* before and
 * back after, and returns rk_fire: 0 or the weapon class to fire. Retires by
 * clearing light_state. */
void region_c_tick(void)
{
    rk_fire = 0u;
    if (rk_phase == 0u) {
        /* The admission frame (light_admit wrote 0): HP and score before any
         * hit can land, the flank, the start column; the telegraph is
         * cleared in case the pair still shows the last member's.
         * (cc65 builds a zero-page pointer for an indexed store whose value
         * is itself an indexed load: through rk_i each time.) */
        rk_i = type_hp[rk_type];
        light_hp[light_slot] = rk_i;
        rk_i = type_score[rk_type];
        region_light_score[light_slot] = rk_i;
        rk_side = rk_flank;
        light_loops[light_slot] = rk_side;
        rk_i = (unsigned char)(rk_bind + rk_side);
        rk_x = bind_lane[rk_i];
        if (rk_side == 0u) {
            rk_x -= type_entry[rk_type];
        } else {
            rk_x += type_entry[rk_type];
        }
        rk_flank ^= 1u;
        rk_phase = (unsigned char)(type_first[rk_type] + 1u);
        rk_timer = 0u;
        rk_tip = 1u;
        rk_want = 0u;
        tip();
    } else {
        --rk_phase;
        flight();
        ++rk_phase;
    }
}
