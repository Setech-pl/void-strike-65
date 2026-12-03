/* VS65-167 (overlays v2 P3, docs/plans/region-enemies-v1.md "Lockbolt"): the
 * Breaker region's Lockbolt, the first region enemy. Region 1's run (levels
 * 1-3) links this file into the menu window $0C00-$117F
 * (src/hybrid/region-lockbolt.s, which also holds the glyph write); the
 * resident P2 core calls it through the run's dispatcher only while L2 is
 * valid and the run is armed (docs/plans/overlays-v2.md §12).
 *
 * Owner decision of 2026-12-03 14:39: it brakes and fires one LASER bolt into
 * one committed, telegraphed lane; at most one is live; it replaces one stock
 * space wave per level; the basic weapon can beat it.
 *
 * C owns the decisions: which wave it claims, its HP and kill score, its
 * flight, the telegraph's on/off, the moment it fires and its retirement. The
 * ASM half publishes the telegraph (two glyph bytes) and the kernel the rest:
 * the pair, contact, hits, the kill, the shot.
 *
 * A Lockbolt is a Light (owner rule: reuse an existing class): contact costs
 * the Light contact damage, its bolt is the Interceptor's LASER weapon class
 * (one tenth of the hull, like every enemy shot), a kill scores through the
 * P2 per-slot score.
 *
 * The flight, per member (one wave = LOCKBOLT_COUNT members, alternating
 * flanks; spacing is longer than the longest life, so one is live at a time):
 *   ENTER   from LOCKBOLT_ENTRY_OFFSET HPOS outside its lane, on its flank,
 *           3 lines a frame, braking to 1 line a frame from LOCKBOLT_BRAKE_Y,
 *           one 4-HPOS cell toward the lane every 4th frame, until it stands
 *           on the lane at LOCKBOLT_HOLD_Y (a whole ring row: drawn from its
 *           pair, never from the shifted quad);
 *   WARN    holds for the difficulty's warning: its barrel turns into a thin
 *           white needle in the bolt's column (4 frames armed, 4 not), then
 *           stays armed for the last STEADY_FRAMES;
 *   FIRE    one LASER bolt when the frame's token is free (at most
 *           LOCKBOLT_FIRE_WAIT frames, else no shot); the needle goes in;
 *   RECOIL  holds LOCKBOLT_RECOIL frames;
 *   EXIT    climbs 2 lines a frame and slides one cell back toward its
 *           flank every other frame; retired once it leaves the top.
 * Per-slot state lives in the slot's own fields: light_burst_left = the phase
 * (0 on the admission frame, written by light_admit), light_fire_timer = the
 * phase's frame count, light_loops = the flank (0 left, 1 right).
 *
 * No parameters, no locals, no software stack: the build refuses any cc65
 * stack or helper use, as for every resident C module. */
#include "region-lockbolt.h"

/* The Light slots and the wave bytes (src/c/lifecycle.c), the P2 score, the
 * Director's cursor and count (src/c/director.c), M3's armed path: named by
 * the generated build/region-run-imports.inc, aliased in region-lockbolt.s. */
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
extern unsigned char light_take_token(void);
/* ASM (region-lockbolt.s): draws the telegraph (A != 0) or the plain barrel
 * in the ticked slot's pair. */
extern void __fastcall__ lockbolt_tip(unsigned char on);

#define PHASE_ENTER   1u
#define PHASE_WARN    2u
#define PHASE_FIRE    3u
#define PHASE_RECOIL  4u
#define PHASE_EXIT    5u

#define ENTER_FAST    3u
#define ENTER_SLOW    1u
#define EXIT_CLIMB    2u
#define CELL_HPOS     4u
#define STEADY_FRAMES 8u
#define DRAWN_TOP     24u   /* ENTITY_GAMEPLAY_TOP: a Light is drawn from here */
#define WEAPON_LASER  2u    /* ENEMY_WEAPON_LASER, src/c/enemy-archetype.h */
#define M3_NO_PATH    255u

#pragma code-name ("REGION_RUN")
#pragma rodata-name ("REGION_RUN")
#pragma data-name ("REGION_RUN")
#pragma bss-name ("REGION_RUN")

/* The bound waves and their lanes, from assets/regions/region-1.json through
 * the build (each binding is checked against the compiled level there). */
static const unsigned char binding_level[LOCKBOLT_BINDINGS] = { LOCKBOLT_BINDING_LEVELS };
static const unsigned char binding_wave[LOCKBOLT_BINDINGS] = { LOCKBOLT_BINDING_WAVES };
/* Two lanes per binding: [2b] the left member's, [2b+1] the right one's. */
static const unsigned char binding_lane[LOCKBOLT_BINDINGS * 2u] = { LOCKBOLT_BINDING_LANES };
static const unsigned char warn_frames[3] = { LOCKBOLT_WARN_FRAMES };

static unsigned char lb_search;
static unsigned char lb_lane_base;   /* 2 x the claimed binding */
static unsigned char lb_flank;       /* the next member's flank */
static unsigned char lb_tip;         /* the tip is on screen */
static unsigned char lb_want;        /* tip()'s argument: a static, not the C stack */
/* The ticked slot's fields, copied in at the tick's head and back at its end:
 * cc65 reloads the slot index for every indexed access, so working on copies
 * is both smaller and faster. */
static unsigned char lb_phase;
static unsigned char lb_x;
static unsigned char lb_y;
static unsigned char lb_timer;
static unsigned char lb_side;
static unsigned char lb_lane;
static unsigned char lb_fire;

/* REGION_RUN_FN_WAVE_ARM: claim the wave the Director is arming if a binding
 * names it. The claim is the region record and look, the member count and the
 * spacing; the armed M3 path is dropped, so a pathed WaveDef admits pathless
 * Lockbolts (and stays the stock wave when the run is absent). */
void region_c_wave_arm(void)
{
    lb_search = 0u;
    do {
        if (binding_level[lb_search] == region_level_id &&
            binding_wave[lb_search] == region_wave_index) {
            light_wave_archetype = LOCKBOLT_RECORD;
            light_wave_look = LOCKBOLT_LOOK_KEY;
            light_wave_spacing_frames = LOCKBOLT_SPACING;
            region_wave_remaining = LOCKBOLT_COUNT;
            m3_armed_path = M3_NO_PATH;
            lb_lane_base = (unsigned char)(lb_search + lb_search);
            lb_flank = 0u;
            return;
        }
        ++lb_search;
    } while (lb_search != LOCKBOLT_BINDINGS);
}

/* Publish lb_want only when it changes: six glyph bytes. */
static void tip(void)
{
    if (lb_tip != lb_want) {
        lb_tip = lb_want;
        lockbolt_tip(lb_want);
    }
}

/* One cell toward lb_lane. */
static void step_toward_lane(void)
{
    if (lb_x < lb_lane) {
        lb_x += CELL_HPOS;
    } else if (lb_x != lb_lane) {
        lb_x -= CELL_HPOS;
    }
}

static void flight(void)
{
    lb_lane = (unsigned char)(lb_lane_base + lb_side);
    lb_lane = binding_lane[lb_lane];
    if (lb_phase == 0u) {
        /* The admission frame (light_admit wrote 0): HP and score before any
         * hit can land, the flank, the start column. The telegraph is
         * cleared in case the pair still shows the last Lockbolt's. */
        light_hp[light_slot] = LOCKBOLT_HP;
        region_light_score[light_slot] = LOCKBOLT_SCORE;
        if (lb_flank == 0u) {
            lb_x = (unsigned char)(lb_lane - LOCKBOLT_ENTRY_OFFSET);
        } else {
            lb_x = (unsigned char)(lb_lane + LOCKBOLT_ENTRY_OFFSET);
        }
        lb_flank ^= 1u;
        lb_phase = PHASE_ENTER;
        lb_timer = 0u;
        lb_tip = 1u;
        lb_want = 0u;
        tip();
        return;
    }
    ++lb_timer;
    if (lb_phase == PHASE_ENTER) {
        if (lb_y < LOCKBOLT_BRAKE_Y) {
            lb_y += ENTER_FAST;
        } else {
            lb_y += ENTER_SLOW;
        }
        if (lb_y >= LOCKBOLT_HOLD_Y) {
            lb_y = LOCKBOLT_HOLD_Y;
        }
        if ((lb_timer & 3u) == 0u) {
            step_toward_lane();
        }
        if (lb_y == LOCKBOLT_HOLD_Y && lb_x == lb_lane) {
            lb_phase = PHASE_WARN;
            lb_timer = warn_frames[region_difficulty];
        }
        return;
    }
    if (lb_phase == PHASE_WARN) {
        /* Counts down from the difficulty's warning (the ++ above is undone
         * by -2): blinking, then steady for the last STEADY_FRAMES. */
        lb_timer -= 2u;
        lb_want = 1u;
        if (lb_timer == 0u) {
            lb_phase = PHASE_FIRE;
        } else if (lb_timer >= STEADY_FRAMES) {
            lb_want = (unsigned char)((lb_timer >> 2) & 1u);
        }
        tip();
        return;
    }
    if (lb_phase == PHASE_FIRE) {
        /* The fire takes the frame's expensive-event token, as a stock
         * Light's does; without one in LOCKBOLT_FIRE_WAIT frames, no shot. */
        lb_fire = light_take_token();
        if (lb_fire != 0u) {
            lb_fire = WEAPON_LASER;
        } else if (lb_timer < LOCKBOLT_FIRE_WAIT) {
            return;
        }
        lb_want = 0u;
        tip();
        lb_phase = PHASE_RECOIL;
        lb_timer = 0u;
        return;
    }
    if (lb_phase == PHASE_RECOIL) {
        if (lb_timer >= LOCKBOLT_RECOIL) {
            lb_phase = PHASE_EXIT;
        }
        return;
    }
    /* EXIT: up and back toward the flank it came from; retired at the top. */
    if (lb_y < (unsigned char)(DRAWN_TOP + EXIT_CLIMB)) {
        light_state[light_slot] = 0u;
        return;
    }
    lb_y -= EXIT_CLIMB;
    if ((lb_timer & 1u) != 0u) {
        lb_lane = LOCKBOLT_X_FIRST;
        if (lb_side != 0u) {
            lb_lane = LOCKBOLT_X_LAST;
        }
        step_toward_lane();
    }
}

/* REGION_RUN_FN_TICK: one frame of the ticked slot. Returns 0 or the weapon
 * class to fire; retires by clearing light_state. */
unsigned char region_c_tick(void)
{
    lb_phase = light_burst_left[light_slot];
    lb_x = light_x[light_slot];
    lb_y = light_y[light_slot];
    lb_timer = light_fire_timer[light_slot];
    lb_side = light_loops[light_slot];
    if (lb_phase == 0u) {
        lb_side = lb_flank;
    }
    lb_fire = 0u;
    flight();
    light_burst_left[light_slot] = lb_phase;
    light_x[light_slot] = lb_x;
    light_y[light_slot] = lb_y;
    light_fire_timer[light_slot] = lb_timer;
    light_loops[light_slot] = lb_side;
    return lb_fire;
}
