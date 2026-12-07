#ifndef VOIDSTRIKE65_TRACE_H
#define VOIDSTRIKE65_TRACE_H

#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include "gtia.h"
#include "input.h"
#include "pia.h"
#include "pokey.h"
#include "screen.h"

#define DFTRACE_PAL_FRAME_CYCLES 35568u
#define DFTRACE_GAMEPLAY_TOP 24u
#define DFTRACE_GAMEPLAY_BOTTOM 240u
#define DFTRACE_PLAYER_MIN_Y 32u
#define DFTRACE_PLAYER_MAX_Y 225u
#define DFTRACE_RING_ROWS 27u
#define DFTRACE_RING_SCREEN 0x8140u
#define DFTRACE_RING_END 0x8578u
#define DFTRACE_PICKUP_GLYPH_BASE 120u
#define DFTRACE_ENGINE_ALLIED_GLYPH 83u
#define DFTRACE_ENGINE_ENEMY_GLYPH 84u
#define DFTRACE_ENGINE_ALLIED_CODE 0x53u
#define DFTRACE_ENGINE_ENEMY_CODE 0xd4u
#define DFTRACE_CAPITAL_GLYPH_FIRST 59u
#define DFTRACE_CAPITAL_GLYPH_LAST 89u
#define DFTRACE_ALLIED_MUZZLE_CODE 0x45u
/* Visible PMG window for the enemy stale-body gate; GAMEPLAY_TOP/BOTTOM. */
#define DFTRACE_ENEMY_PMG_TOP 16u
#define DFTRACE_ENEMY_PMG_BOTTOM 240u
#define DFTRACE_ENEMY_PMG_NO_ROW 256u
#define DFTRACE_ENEMY_MUZZLE_CODE 0xd0u
#define DFTRACE_ALLIED_FLASH_CODE 0x51u
#define DFTRACE_ENEMY_FLASH_CODE 0xd2u
#define DFTRACE_DIVIDER_SCREEN 0x4028u
#define DFTRACE_CHARSET 0x4400u
#define DFTRACE_PROFILE_COUNT 22u
#define DFTRACE_PROFILE_DLI_COUNT 2u
#define DFTRACE_CAPTURE_DMA_Y_OFFSET 8u
/* src/main.s PMG_Y_SHIFT (VS65-16): since VS65-8 S every playfield and HUD
 * line is one scanline above the game's logical Y, and the PMG planes moved
 * with it - a logical line's plane byte is Y - 1. Plane observers index the
 * physical page and convert the game's logical rows with this shift. */
#define DFTRACE_PMG_Y_SHIFT 1u
#define DFTRACE_NEAR_COUNT 4u
#define DFTRACE_NEAR_CODE 1u
/* The weapon capsule's entity slot and the height of the window it publishes
 * into the $3F00 PLAYER3 plane: src/main.s WEAPON_PICKUP_SLOT (1, from
 * build/entity-effects.inc) and WEAPON_PICKUP_HEIGHT_SCANLINES (16, asserted
 * one-silhouette-per-booster-type at fighter_pickup_pmg_shape). Read by
 * dftrace_measure_pickup_plane, which counts the capsule's own rows.
 *
 * Re-pointed 2026-09-28 (owner decision, docs/plans/pickup-colour.md §7 item
 * 2): the capsule is one PLAYER3 image with COLPM3 dedicated to it, so every
 * observer here reads $3F00 where it read $3B00, and PRIOR is $00 for the
 * whole of gameplay. */
#define DFTRACE_WEAPON_PICKUP_SLOT 1u
#define DFTRACE_WEAPON_PICKUP_HEIGHT_SCANLINES 16u
#define DFTRACE_PICKUP_PLANE 0x3f00u

typedef struct {
	uint64_t start_clock;
	uint64_t end_clock;
	uint64_t next_start_clock;
	unsigned start_host_frame;
	unsigned end_host_frame;
	unsigned next_start_host_frame;
	int start_y;
	int start_x;
	int end_y;
	int end_x;
	unsigned dli_nmis;
	unsigned events;
	unsigned dma_ctl;
	unsigned nmi_en;
	unsigned projectiles;
	unsigned broadside;
	unsigned far_rendered;
	unsigned live_heavy_formation;
	unsigned fighter_explosion;
	unsigned capital_explosion;
	unsigned music_active;
	unsigned fire_sfx;
	unsigned fire_timer_value;
	unsigned player_burst_state;
	unsigned player_burst_remaining;
	unsigned player_burst_timer;
	unsigned audf1;
	unsigned audc1;
	unsigned fire_accept_calls;
	unsigned update_sound_calls;
	uint64_t fire_accept_clock;
	uint64_t update_sound_clock;
	unsigned fire_accept_scanline;
	unsigned fire_accept_cycle;
	unsigned update_sound_scanline;
	unsigned update_sound_cycle;
	unsigned hit_sfx;
	unsigned capital_sfx;
	unsigned sound_enabled;
	unsigned player_lifecycle;
	unsigned player_x;
	unsigned player_y;
	unsigned player_health;
	unsigned player_lives;
	unsigned player_invulnerability;
	unsigned player_damage_cooldown;
	unsigned player_damage_applied;
	unsigned player_lifecycle_after;
	unsigned player_x_after;
	unsigned player_y_after;
	unsigned player_health_after;
	unsigned player_lives_after;
	unsigned player_invulnerability_after;
	unsigned player_damage_cooldown_after;
	unsigned prior;
	unsigned player_erase_calls;
	unsigned player_draw_calls;
	unsigned player_erase_scanline;
	unsigned player_draw_scanline;
	unsigned sector_state;
	unsigned gameplay_frame;
	unsigned active_gameplay_frame;
	unsigned enemy_state;
	unsigned enemy_y;
	unsigned enemy_slot_x[2];
	unsigned enemy_slot_y[2];
	unsigned enemy_hpos[2];
	unsigned enemy_pmg_rows[2];
	unsigned enemy_pmg_mismatch[2];
	unsigned enemy_pmg_mismatch_row[2];
	unsigned enemy_pmg_mismatch_writer[2];
	unsigned enemy_member_state[3];
	unsigned enemy_member_hp[3];
	unsigned enemy_live_count;
	unsigned enemy_projectiles;
	unsigned director_phase;
	unsigned director_rng;
	unsigned director_intensity;
	unsigned director_reaction;
	unsigned director_recovery;
	unsigned difficulty;
	unsigned active_muzzles;
	unsigned muzzle_domain[2];
	unsigned muzzle_row[2];
	unsigned muzzle_pointer[2];
	unsigned muzzle_cell[2];
	/* Diagnostic-only: the PC that last wrote the tracked muzzle's own cell,
	 * read straight out of dftrace_character_last_writer[] at snapshot time.
	 * 0 when the slot is inactive or nothing has ever written that cell.
	 * This names the writer that left the cell in the state muzzle_cell[]
	 * reports — in particular the one that erased a tracked muzzle glyph
	 * after redraw_tracked_muzzles published it. */
	unsigned muzzle_cell_writer_pc[2];
	/* Writer 4 of the hull-transient ownership model: 1 while a live, rendered
	 * fighter projectile stands on this tracked muzzle's own cell, 0 otherwise.
	 * Presence, never history — see dftrace_projectile_occludes. */
	unsigned muzzle_projectile_occlusion[2];
	/* WRITER 5 of the hull-transient ownership model (2026-09-22): a live
	 * break-up cell from the generic collisionless effect pool standing on the
	 * tracked muzzle's own cell. It is the same shape as writer 4, the live
	 * fighter projectile: the effect slot saves the covered cell into
	 * EFFECT_BACKING before it draws and restores it when the cell expires, so
	 * the muzzle glyph is occluded for those frames, not lost.
	 *
	 * The model did not need this term until the Heavy break-up
	 * (plan-4.6-placement.md §7.4 variant 2) put a five-cell cluster on screen
	 * wherever a Heavy dies, which in a capital sector can be on a tracked
	 * muzzle. MEASURED: capital-muzzle-ring-2-sweep-fire4 frames 3,811-3,812,
	 * muzzle 1's cell holding $F7 - the inverse fragment glyph
	 * EFFECT_FRAGMENT_GLYPH_BASE|$80 the dark fade uses.
	 *
	 * Presence, never history, exactly like writer 4: it is 1 only while some
	 * effect slot's OWN published screen pointer still equals that muzzle
	 * pointer. It cannot forgive a muzzle or launch-flash code, because the
	 * cell must also still hold that slot's own glyph. */
	unsigned muzzle_effect_occlusion[2];
	unsigned muzzle_code_cells;
	unsigned muzzle_illegal_cells;
	/* Diagnostic-only: address and character code of the FIRST orphan cell
	 * counted into muzzle_illegal_cells this frame, 0 when there is none.
	 * The counter alone cannot say which writer put the code there. */
	unsigned muzzle_illegal_address;
	unsigned muzzle_illegal_code;
	unsigned muzzle_pointer_errors;
	unsigned muzzle_divider_allied;
	unsigned muzzle_divider_enemy;
	unsigned broad_state[3];
	unsigned broad_owner[3];
	unsigned broad_x[3];
	unsigned broad_y[3];
	unsigned broad_collision[3];
	unsigned broad_raster_x[3];
	unsigned broad_raster_row[3];
	/* BROAD_RASTER_TOP: the final-raster bolt top the production collision
	 * reads (src/capital-player-collision.s). */
	unsigned broad_raster_top[3];
	unsigned broad_flash[3];
	unsigned broad_turret[3];
	unsigned broad_row[3];
	unsigned broad_pointer[3];
	unsigned broad_pointer_errors;
	unsigned broad_screen_orphan_cells;
	unsigned broad_screen_first_address;
	unsigned broad_screen_first_code;
	unsigned broad_screen_missing_cells;
	unsigned broad_pmg_orphan_rows[3];
	unsigned broad_pmg_missing_rows[3];
	unsigned broad_pmg_first_slot;
	unsigned broad_pmg_first_row;
	unsigned broad_pmg_first_value;
	unsigned broad_pmg_first_writer_pc;
	unsigned broad_pre_rotate_screen_transients;
	unsigned capital_collision_calls;
	unsigned capital_player_damage_calls;
	unsigned entity_active;
	unsigned entity_x;
	unsigned entity_y;
	unsigned entity_vx;
	unsigned entity_move_accumulator;
	unsigned entity_vertical_accumulator;
	unsigned entity_render_id;
	unsigned entity_active_mask;
	unsigned pickup_state;
	unsigned pickup_booster_state;
	unsigned pickup_counter;
	unsigned pickup_x;
	unsigned pickup_y;
	unsigned pickup_timer_lo;
	unsigned pickup_timer_hi;
	unsigned pickup_animation;
	unsigned pickup_render_id;
	unsigned pickup_drawn_mask;
	unsigned pickup_admission_requests;
	unsigned pickup_attempt_sector;
	unsigned pickup_attempt_active_mask;
	unsigned pickup_attempt_active_count;
	unsigned pickup_attempt_x;
	unsigned pickup_attempt_y;
	unsigned pickup_attempt_timer;
	unsigned pickup_attempt_type[4];
	unsigned pickup_attempt_state[4];
	unsigned pickup_attempt_director_phase;
	unsigned pickup_attempt_director_intensity;
	unsigned pickup_attempt_director_reaction;
	unsigned pickup_attempt_director_recovery;
	unsigned pickup_attempt_director_rng;
	unsigned pickup_attempt_director_flags;
	unsigned pickup_attempt_admission_frame;
	unsigned pickup_attempt_gameplay_frame;
	unsigned pickup_attempt_player_lifecycle;
	/* Every non-empty row of the capsule's plane, whoever wrote it. The old
	 * `& 0xf0` mask over the missile plane saw only two of the four missiles
	 * and agreed with the encoding bug it should have caught; a player object
	 * is one byte per scanline, so no mask is needed or wanted. */
	unsigned pickup_pmg_rows;
	/* The capsule's own rows, separated from the other writer of its plane.
	 * Owner decision 2026-09-21: the traversal invariants measure the capsule
	 * where it lives. */
	unsigned pickup_plane_rows;
	unsigned pickup_plane_union;
	unsigned pickup_plane_blocks;
	unsigned pickup_hposp3;
	unsigned pickup_sizep3;
	/* Broadside residue watch. The capsule no longer writes the $3B00 missile
	 * plane at all, so on an OPEN frame every non-empty missile row is a
	 * BROADSIDE warning mark that outlived its capital sector -- and PRIOR is
	 * $00 there, so M1/M2 would show in the Heavy hull colour and M3 in the
	 * capsule's boost colour. Host-side only. */
	unsigned missile_plane_rows;
	unsigned pickup_screen_lo;
	unsigned pickup_screen_hi;
	unsigned pickup_pmg_byte_top;
	unsigned pickup_pmg_byte_middle;
	unsigned pickup_pmg_byte_bottom;
	unsigned pickup_gractl;
	unsigned entity_type[4];
	unsigned entity_state[4];
	unsigned score_lo;
	unsigned score_hi, score_top;
	unsigned colbk;
	unsigned colpm0;
	unsigned colpm1;
	unsigned colpm2;
	unsigned colpm3;
	unsigned colpf0;
	unsigned colpf1;
	unsigned colpf2;
	unsigned colpf3;
	unsigned player_fighter_explosion_timer;
	unsigned enemy_explosion_timer;
	unsigned effect_active_mask;
	unsigned effect_active_count;
	unsigned effect_rendered_mask;
	unsigned transient_effect_orphan_cells;
	unsigned transient_effect_first_address;
	unsigned transient_effect_first_code;
	unsigned transient_effect_first_writer_pc;
	unsigned transient_effect_first_writer_x;
	unsigned stale_debris_projectile_restores;
	unsigned transient_effect_coordinate_wraps;
	unsigned interceptor_breakup_request_slot0;
	unsigned interceptor_breakup_request_slot1;
	unsigned raider_character_writes;
	unsigned raider_transient_allocations;
	unsigned raider_slot0_activations;
	unsigned raider_kills_with_emitter_projectile_active;
	unsigned emitter_owned_projectiles_at_kill;
	unsigned emitter_owned_projectiles_removed;
	unsigned foreign_projectiles_preserved;
	unsigned foreign_projectiles_incorrectly_removed;
	unsigned post_kill_emitter_projectile_continuations;
	unsigned emitter_owned_physical_slot0_at_kill;
	unsigned enemy_projectile_stale_cells;
	unsigned rapid_projectiles;
	unsigned player_fighter_projectiles;
	unsigned player_projectile_recycled_checks;
	unsigned player_projectile_stale_cells;
	unsigned player_projectile_orphan_cells;
	unsigned rapid_projectile_slot;
	unsigned rapid_projectile_address;
	unsigned rapid_projectile_screen_code;
	unsigned rapid_projectile_backing;
	unsigned dli_sequence_violations;
	unsigned maximum_dlis_per_host_frame;
	unsigned pause_test_completed;
	unsigned pause_timer_before;
	unsigned pause_timer_after;
	unsigned pause_engine_timer_before;
	unsigned pause_engine_timer_after;
	unsigned pause_engine_phase_before;
	unsigned pause_engine_phase_after;
	unsigned pause_host_frames;
	unsigned pickup_prev_x;
	unsigned pickup_prev_y;
	unsigned pickup_prev_render_row;
	unsigned pickup_prev_render_phase;
	unsigned pickup_render_row;
	unsigned pickup_render_phase;
	unsigned pickup_vscroll;
	unsigned pickup_a2_head;
	unsigned pickup_erase_calls;
	/* Entries to the capsule erase that find the capsule published
	 * (ENTITY_SCREEN_HI of the pickup slot non-zero), i.e. the entries that
	 * zero its sixteen rows. pickup_erase_calls counts every entry, including
	 * the per-frame publication's call that returns at once on an empty plane.
	 * Additive, 2026-10-01 (trace-clause-repairs). */
	unsigned pickup_erase_writes;
	/* M5b-S3 (docs/plans/m5-loading-boss.md §5.11.4 item 10, correction 10):
	 * the frame in which the boss entry ran (its 28-sector read is a
	 * transition, exempt from the overrun check as the START GAME read is);
	 * the boss's state, 0 outside the boss, else 1 + the controller's phase
	 * (0 guns, 1 core, 2 chain, 3 hold, 4 done); the most DLIs one host frame
	 * saw inside the boss sector (decision 9: three). Additive. */
	unsigned boss_entry;
	unsigned boss_entry_level;
	unsigned boss_entry_generation;
	unsigned boss_state;
	unsigned maximum_boss_dlis_per_host_frame;
	/* M5b-S4b (docs/plans/boss-lasers.md §7): the four lasers' states packed two
	 * bits each (0 off, 1 warning, 2 beam; laser 0 in bits 0-1), the HPOS each
	 * showed this frame (0 off screen), the entries into the laser's damage call
	 * site (the laser's source id), and POKEY channel 3 (the warning's tone).
	 * Additive. */
	unsigned laser_states;
	unsigned laser_hpos[4];
	unsigned laser_damage_calls;
	unsigned boss_shown_pos;
	unsigned director_sector;
	unsigned sector_row;
	/* data/w2-lights: each Light slot's state and archetype offset. */
	unsigned light_state[4];
	unsigned light_archetype[4];
	/* S5-2 (docs/plans/s5-boss-regions.md §4.2): the controller's finale floor
	 * (0 before the finale and in a region without one) and the boss shots
	 * born this frame in the hostile pool (a slot newly holding a boss shot,
	 * or holding a newer one: higher on screen or with more lifetime left).
	 * Additive: the CSV's last two columns. */
	unsigned boss_finale;
	unsigned boss_spawns;
	unsigned boss_armour_left;
	/* S5-3: region 3's force field (0 without one): the halves' states
	 * (half 0 | half 1 << 2; 0 powered, 1 collapsing, 2 down; 15 = no field),
	 * the field cells of a powered half showing the deflection, the module
	 * hit points lost behind a field half that was powered (cumulative), the
	 * cells of a half that is down still showing the field glyph (a shot
	 * drawn there is not one). Additive. */
	unsigned field_state;
	unsigned field_deflections;
	unsigned field_violations;
	unsigned field_cells_down;
	/* S5-4: region 4's gravity well (0 without one): 1 on a frame the pull is
	 * on (the well's own byte), the steps it has taken (its counter). */
	unsigned gravity_on;
	unsigned gravity_steps;
	unsigned gravity_column;    /* the column's HPOS the band DLI publishes (0: off) */
	/* S5-5: region 2's rails (0 without them): the slides done (left | right
	 * << 4), the guns destroyed (left | right << 4), a slide under way (bit 0
	 * left, bit 1 right). */
	unsigned rail_k;
	unsigned rail_dead;
	unsigned rail_sliding;
	/* S5-5 Phase B: the boss modules alive (the controller's 16-bit mask; 0
	 * outside the boss) - the rails' and the hangar's clauses read a cannon's,
	 * the doors' and the core's bits. */
	unsigned boss_alive;
	/* S5-5 Phase B (the owner's looks of 2026-10-15): region 2's bays (0
	 * without them) - the exposure mask (the controller's), the armour-row
	 * cells (left | right << 8 | the doors' cell << 16), the stop lines of
	 * the bays' left columns (left | right << 8), the column map at the four
	 * bay columns (a byte each, left first), each laser's missile (laser 0 |
	 * laser 1 << 4: 1 M1, 2 M2, 0 none), the missile plane's bits - OR of the
	 * cannons' rows' lines, the armour row's first | last line << 8, the
	 * line under it - and the column map at the core's armoured flank. */
	unsigned boss_exposed;
	unsigned bay_cells;
	unsigned bay_stops;
	unsigned bay_maps;
	unsigned laser_missiles;
	unsigned beam_rows;
	unsigned beam_armour;
	unsigned beam_below;
	unsigned jamb_map;
	/* feat/boss-art (docs/plans/boss-art.md): the row palette's switch DLIs,
	 * per fight - the host frames whose band DLI ran phase 0, the fewest
	 * and the most switches such a frame saw, and at every switch's landing
	 * (both its colour stores done) the 8-line rows (1 << (scanline >> 3),
	 * ORed), the lines inside a row (scanline & 7, ORed) and the latest cycle. */
	unsigned row_switch_frames;
	unsigned row_switch_min;
	unsigned row_switch_max;
	unsigned row_switch_rows;
	unsigned row_switch_line_bits;
	unsigned row_switch_max_cycle;
	unsigned row_switch_cut_frames;
	unsigned lance_reticle;
	unsigned lance_charge;
	unsigned lance_beam;
	unsigned lance_ready;
	unsigned hull_map_draws;
	unsigned hull_map_stale_draws;
	unsigned hull_map_dirty_reads;
	unsigned hull_map_rebuilds_after_boss;
	unsigned boss_path_stage;
	unsigned audf3;
	unsigned audc3;
	unsigned pickup_draw_calls;
	unsigned pickup_erase_scanline;
	unsigned pickup_erase_cycle;
	unsigned pickup_draw_scanline;
	unsigned pickup_draw_cycle;
	unsigned pickup_old_address[6];
	unsigned pickup_old_backing[6];
	unsigned pickup_old_before_erase[6];
	unsigned pickup_old_after_erase[6];
	unsigned pickup_new_address[6];
	unsigned pickup_new_backing[6];
	unsigned pickup_new_after_draw[6];
	unsigned pickup_glyph_cells_before;
	unsigned pickup_glyph_cells_after;
	unsigned pickup_footprints_before;
	unsigned pickup_footprints_after;
	unsigned pickup_first_overwrite_pc;
	unsigned pickup_first_overwrite_address;
	unsigned pickup_first_overwrite_value;
	unsigned pickup_first_overwrite_scanline;
	unsigned engine_timer;
	unsigned engine_phase;
	unsigned corridor_phase;
	unsigned ring_flags;
	unsigned engine_vscroll;
	unsigned engine_a2_head;
	unsigned engine_allied_cells;
	unsigned engine_enemy_cells;
	unsigned capital_visible_allied_cells;
	unsigned capital_visible_enemy_cells;
	unsigned engine_copy_calls;
	unsigned engine_copy_scanline;
	unsigned engine_copy_cycle;
	unsigned engine_first_write_pc;
	unsigned engine_first_write_address;
	unsigned engine_first_write_old;
	unsigned engine_first_write_new;
	unsigned engine_first_write_scanline;
	unsigned engine_first_write_cycle;
	unsigned engine_charset_hash;
	unsigned engine_displayed_dlist_lo;
	unsigned engine_published_dlist_lo;
	unsigned engine_active_dlist_lo;
	unsigned engine_next_dlist_lo;
	unsigned engine_row0_address;
	unsigned engine_displayed_row0_address;
	unsigned engine_active_row0_address;
	unsigned engine_divider[8];
	unsigned engine_recycled[8];
	unsigned engine_first_dlist_write_pc;
	unsigned engine_first_dlist_write_address;
	unsigned engine_first_dlist_write_old;
	unsigned engine_first_dlist_write_new;
	unsigned engine_first_dlist_write_scanline;
	unsigned engine_first_dlist_write_cycle;
	unsigned engine_first_recycled_write_pc;
	unsigned engine_first_recycled_write_address;
	unsigned engine_first_recycled_write_old;
	unsigned engine_first_recycled_write_new;
	unsigned engine_first_recycled_write_scanline;
	unsigned engine_first_recycled_write_cycle;
	unsigned engine_playfield_select_calls;
	unsigned engine_playfield_select_scanline;
	unsigned engine_playfield_select_cycle;
	unsigned engine_playfield_select_dlist;
	unsigned engine_playfield_select_active_lo;
	/* The same first-DLI selection, seen after this frame's end hook and before
	 * the next frame's active hook: the wait the measured window leaves out.
	 * Additive, 2026-10-01 (trace-clause-repairs): on a light frame the main
	 * loop is already waiting when the first DLI fires, so the window above
	 * sees no selection at all. */
	unsigned engine_playfield_select_idle_calls;
	unsigned engine_playfield_select_idle_dlist;
	unsigned engine_playfield_select_idle_active_lo;
	unsigned gameplay_generation;
	uint64_t profile_clock[DFTRACE_PROFILE_COUNT];
	uint64_t profile_dli_start[DFTRACE_PROFILE_DLI_COUNT];
	uint64_t profile_dli_end[DFTRACE_PROFILE_DLI_COUNT];
	unsigned profile_dli_segment[DFTRACE_PROFILE_DLI_COUNT];
	unsigned profile_next;
	unsigned profile_dli_count;
	unsigned profile_compose_calls;
	unsigned profile_compose_cycles;
	unsigned profile_pointer_calls;
	unsigned profile_pointer_cycles;
	uint64_t profile_publication_begin;
	uint64_t profile_erase_player_fighter_start;
	uint64_t profile_interceptor_update_start;
	uint64_t profile_interceptor_render_start;
	uint64_t profile_entity_erase_start;
	uint64_t profile_effect_update_end;
	uint64_t profile_pickup_update_end;
	uint64_t profile_pickup_render_start;
	uint64_t profile_effect_render_start;
} DFTraceFrame;

enum {
	DFTRACE_EVENT_WORLD = 1u << 0,
	DFTRACE_EVENT_FAR_ERASE = 1u << 1,
	DFTRACE_EVENT_HULL = 1u << 2,
	DFTRACE_EVENT_BROADSIDE = 1u << 3,
	DFTRACE_EVENT_FIGHTER_EXPLOSION = 1u << 4,
	DFTRACE_EVENT_CAPITAL_EXPLOSION = 1u << 5,
	DFTRACE_EVENT_MUSIC_TICK = 1u << 6,
	DFTRACE_EVENT_ENTITY_SPAWN = 1u << 7,
	DFTRACE_EVENT_ENTITY_CONTACT = 1u << 8,
	DFTRACE_EVENT_ENTITY_DESPAWN = 1u << 9,
	DFTRACE_EVENT_NEAR_STEP = 1u << 10,
	DFTRACE_EVENT_FAR_STEP = 1u << 11,
	DFTRACE_EVENT_ENTITY_SHOT = 1u << 12,
	DFTRACE_EVENT_EFFECT_SPAWN = 1u << 13,
	DFTRACE_EVENT_EFFECT_ERASE = 1u << 14,
	DFTRACE_EVENT_EFFECT_UPDATE = 1u << 15,
	DFTRACE_EVENT_EFFECT_RENDER = 1u << 16,
	DFTRACE_EVENT_INTERCEPTOR_BREAKUP_SPAWN = 1u << 17,
	DFTRACE_EVENT_PICKUP_QUALIFIED_KILL = 1u << 18,
	DFTRACE_EVENT_PICKUP_COLLECT = 1u << 19,
	DFTRACE_EVENT_DIRECTOR_WORLD = 1u << 20,
	DFTRACE_EVENT_DIRECTOR_REQUEST = 1u << 21,
	DFTRACE_EVENT_DIRECTOR_EVENT = 1u << 22
};

static int dftrace_initialised;
static int dftrace_active;
static unsigned dftrace_count;
static unsigned dftrace_limit;
static unsigned dftrace_active_limit;
static unsigned dftrace_fire_delay;
/* Owner decision 2026-09-21, step 1: the discriminator for the
 * director-complete clause. When set, the observer holds PLAYER_LIVES at this
 * value every gameplay frame, so the fighter still dies and respawns but the
 * run never reaches GAME OVER and never restarts the Director. Trace-only and
 * env-gated: zero means off, and no release byte is patched. The precedent is
 * the "restart" policy below, which pokes the same byte in the other
 * direction. */
static unsigned dftrace_hold_player_lives;
/* M5b-S4b.4 (owner decision 8, 2026-10-07): the lower-contact-laser policy
 * parks the fighter under the emitter's lens from the boss's entry until the
 * first laser hit - the lens's centre colour clock in the band, from the
 * region's data - firing up into the lens's shield; the emitter warns the
 * frame after the shield falls (decision 4) and the beam meets a whole fighter
 * there, away from the guns' recesses where the boss's shots fall. 0 = off. */
static unsigned dftrace_contact_lens_clock;
static unsigned dftrace_laser_contact_seen;
/* feat/boss-escort-flow (class (a): the scenario moves, no clause weakens;
 * STATUS backlog item 6): lower-contact-laser plays the rest of the boss with
 * the aiming bot once its laser contact is over - the frame of the first
 * contact latched here, the switch 300 frames on (the beam's 50, the death,
 * the respawn). After the contact it swept the plain 94-154, which never meets
 * the far-end guns (feat/boss-r1-tuning), so the fight never ended and the
 * replay lost its post-boss summary and hull rebuild. */
static unsigned dftrace_laser_contact_frame;
/* VS65-150 (diagnostic, env-gated; 0/unset = off, every replay unchanged):
 * DFTRACE_LASER_HOLD_ANY makes lower-contact-laser seek every warned beam at
 * any hull and never hand over to the aiming bot; its value is the ship's
 * offset left of the beam's edge (2 = the old park, 6 = the beam centred on
 * the drawn ship). */
static int dftrace_laser_hold_any = -1;
static int dftrace_laser_hold_offset(void)
{
	if (dftrace_laser_hold_any < 0) {
		const char *value = getenv("DFTRACE_LASER_HOLD_ANY");
		dftrace_laser_hold_any = value == NULL ? 0 : atoi(value);
	}
	return dftrace_laser_hold_any;
}
static int dftrace_laser_after_contact(unsigned frame)
{
	if (dftrace_laser_hold_offset() != 0)
		return 0;
	if (dftrace_laser_contact_seen == 0u)
		return 0;
	if (dftrace_laser_contact_frame == 0u)
		dftrace_laser_contact_frame = frame;
	return frame >= dftrace_laser_contact_frame + 300u;
}
/* chore/contact-scenario-redesign: the PMG row the fighter-phase preamble of
 * the contact sessions holds (dftrace_contact_preamble). Zero means off. */
static unsigned dftrace_contact_preamble_row;
static int dftrace_contact_preamble_until_boss;
static unsigned dftrace_difficulty;
static const char *dftrace_policy;
static const char *dftrace_pmg_lab_screenshot;
static unsigned dftrace_pmg_lab_presentations;
static unsigned dftrace_pmg_lab_screenshot_frame = 0xffffffffu;
static const char *dftrace_session;
static const char *dftrace_output;
static const char *dftrace_interceptor_projectile_output;
/* feat/interceptor-standoff: DFTRACE_INTERCEPTOR_PROJECTILE_QUIET logs the
 * hostile-shot rows without the anomaly stop, so a diagnostic run can count
 * which shots hit the player over a whole replay (boss band shots included). */
static int dftrace_interceptor_projectile_quiet;
static const char *dftrace_sector_clock_output;
static const char *dftrace_player_pairshot_output;
static const char *dftrace_light_output;
static unsigned dftrace_light_base;
/* Light multiplicity step 3 (plan §4.3 [C2]/[C3]). The kernel's five entry
 * vectors, and one counter each for the frame: main.s reaches the kernel only
 * through them, so the vector overhead of a frame is exactly 3 cycles times
 * the sum of these - a `jmp abs` per entry. Counting the entries is what lets
 * the overhead be reported separately at 1, 3 and 4 live Lights instead of
 * folded into the standing cost. */
#define DFTRACE_LIGHT_VECTORS 5u
static unsigned dftrace_light_vector[DFTRACE_LIGHT_VECTORS];
static unsigned dftrace_light_vector_hits[DFTRACE_LIGHT_VECTORS];
/* Diagnostic-only ceiling override (plan §4.3 [C3]): the shipped SWARM ceiling
 * is 3, so a four-Light frame cannot occur naturally and the owner asked for
 * the cost at four. DFTRACE_LIGHT_CEILING names the policy byte's address and
 * DFTRACE_LIGHT_CEILING_VALUE the value to hold it at. It is a POLICY byte,
 * written every tick rather than injected once, and it changes no lifecycle
 * rule - the wave, the pairs and the slots behave exactly as they do at 3. */
static unsigned dftrace_light_ceiling;
static unsigned dftrace_light_ceiling_value;
static unsigned dftrace_light_output_initialised;
static DFTraceFrame *dftrace_frames;
static DFTraceFrame dftrace_current;

#define DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT 5u
#define DFTRACE_PLAYER_GLYPH_FIRST 11u
#define DFTRACE_PLAYER_GLYPH_COUNT 36u
#define DFTRACE_INTERCEPTOR_SLOT_BASE 5u
#define DFTRACE_INTERCEPTOR_SLOT_COUNT 5u
#define DFTRACE_PROJECTILE_SLOT_COUNT 10u
#define DFTRACE_PROJECTILE_ARRAY_STRIDE 10u
#define DFTRACE_INTERCEPTOR_GLYPH_FIRST 0xdau
#define DFTRACE_INTERCEPTOR_GLYPH_LAST 0xe7u /* last published hostile weapon code: BOMBER animation phase, right */
/* The generic collisionless effect pool's glyph banks, as src/main.s lays them
 * out: EFFECT_GLYPH_RANGE_BASE = EFFECT_GROWTH_GLYPH_BASE = 108, two codes
 * (plasma FX, docs/plans/plasma-fx.md), ENTITY_DEBRIS_GLYPH_BASE = 110, eight
 * codes, which a break-up core borrows, and EFFECT_FRAGMENT_GLYPH_BASE = 118,
 * two codes. The renderer publishes the inverse form (|$80) - every break-up
 * code since plasma FX B1.2 - so the family test masks bit 7 off. */
#define DFTRACE_EFFECT_GLYPH_FIRST 108u
#define DFTRACE_EFFECT_GLYPH_LAST 119u

static unsigned dftrace_interceptor_observed_active[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_previous_active[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_previous_x[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_previous_y[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_previous_lifetime[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_last_active_writer[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_watched_address[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_watched_value[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_last_screen_writer[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_interceptor_output_initialised;
static unsigned dftrace_interceptor_first_anomaly;
static unsigned dftrace_sector_clock_output_initialised;
static unsigned dftrace_player_pairshot_output_initialised;
static unsigned dftrace_player_pairshot_before_active[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_before_y[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_before_lifetime[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_active_shadow[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_update_count[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_render_count[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_write_count[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_allocations[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_releases[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_allocation_frame[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_release_frame[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_glyph_writes;
static unsigned dftrace_player_pairshot_glyph_last_writer;
static unsigned dftrace_player_pairshot_selected_code[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_published_code[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_publication_writer[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_player_pairshot_gameplay_chbase_writes;
static unsigned dftrace_player_pairshot_gameplay_chbase_writer;
static unsigned dftrace_player_pairshot_gameplay_chbase_host;
static unsigned dftrace_player_pairshot_hud_chbase_writes;
static unsigned dftrace_player_pairshot_hud_chbase_writer;
static unsigned dftrace_player_pairshot_hud_chbase_host;
static unsigned dftrace_pairshot_recycled_count;
static unsigned dftrace_pairshot_recycled_address[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
static unsigned dftrace_pairshot_recycled_expected[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];

static unsigned dftrace_pc_active;
static unsigned dftrace_pc_end;
static unsigned dftrace_pc_player_shot_sound;
static unsigned dftrace_pc_update_sound;
static unsigned dftrace_pc_profile[DFTRACE_PROFILE_COUNT];
static unsigned dftrace_pc_dli_end;
static unsigned dftrace_pc_dli_hud_end;
static unsigned dftrace_pc_compose_start;
static unsigned dftrace_pc_compose_end;
static unsigned dftrace_pc_pointer_start;
static unsigned dftrace_pc_pointer_end;
static unsigned dftrace_pc_publication_begin;
static unsigned dftrace_pc_erase_slot;
static unsigned dftrace_pc_projectile_restore;
static unsigned dftrace_pc_projectile_update_start;
static unsigned dftrace_pc_interceptor_update_start;
static unsigned dftrace_pc_render_slot;
static unsigned dftrace_pc_render_end;
static unsigned dftrace_pc_claim_projectile;
static unsigned dftrace_pc_entity_erase_start;
static unsigned dftrace_pc_effect_update_end;
static unsigned dftrace_pc_pickup_update_end;
static uint64_t dftrace_compose_start_clock;
static uint64_t dftrace_pointer_start_clock;
static unsigned dftrace_pc_frontend_poll;
static unsigned dftrace_pc_dli;
static unsigned dftrace_pc_world;
static unsigned dftrace_pc_near;
static unsigned dftrace_pc_far_erase;
static unsigned dftrace_pc_far_step;
static unsigned dftrace_pc_hull;
static unsigned dftrace_pc_broadside;
static unsigned dftrace_pc_fighter_explosion;
static unsigned dftrace_pc_capital_explosion;
static unsigned dftrace_pc_music_tick;
static unsigned dftrace_pc_entity_spawn;
static unsigned dftrace_pc_entity_contact;
static unsigned dftrace_pc_entity_despawn;
static unsigned dftrace_pc_entity_shot;
static unsigned dftrace_pc_effect_spawn;
static unsigned dftrace_pc_effect_erase;
static unsigned dftrace_pc_effect_update;
static unsigned dftrace_pc_effect_render;
static unsigned dftrace_pc_interceptor_breakup_request;
static unsigned dftrace_pc_interceptor_breakup_spawn;
static unsigned dftrace_pc_emitter_cleanup;
static unsigned dftrace_pc_emitter_cleanup_end;
static unsigned dftrace_pc_pickup_qualified_kill;
static unsigned dftrace_pc_pickup_collect;
static unsigned dftrace_pc_director_world;
static unsigned dftrace_pc_director_request;
static unsigned dftrace_pc_director_event;
static unsigned dftrace_pc_entity_erase;
static unsigned dftrace_pc_after_entity_erase;
static unsigned dftrace_pc_entity_draw;
static unsigned dftrace_pc_player_erase;
static unsigned dftrace_pc_player_draw;
static unsigned dftrace_pc_engine_update;
static unsigned dftrace_pc_engine_copy;
static unsigned dftrace_pc_capital_collision;
static unsigned dftrace_pc_capital_player_damage;
static unsigned dftrace_pc_capital_player_aabb_hit;
static unsigned dftrace_pc_capital_player_aabb_miss;
static unsigned dftrace_pc_broad_erase_begin;
static unsigned dftrace_pc_broad_erase_restored;
static unsigned dftrace_pc_broad_erase_end;
static unsigned dftrace_pc_broad_draw_begin;
static unsigned dftrace_pc_broad_backing_captured;
static unsigned dftrace_pc_broad_draw_end;
static unsigned dftrace_pc_broad_impact;
static unsigned dftrace_pc_gameplay_init;
static unsigned dftrace_pc_dlist_publish;
static unsigned dftrace_pc_rotate_start;
static unsigned dftrace_pc_rotate_end;
static unsigned dftrace_pc_near_erase;
static unsigned dftrace_pc_near_render;
static unsigned dftrace_dli_phase;

static unsigned dftrace_player_x;
static unsigned dftrace_player_y;
static unsigned dftrace_projectile_active;
static unsigned dftrace_projectile_x;
static unsigned dftrace_projectile_y;
static unsigned dftrace_projectile_lifetime;
static unsigned dftrace_projectile_rendered;
static unsigned dftrace_projectile_screen_lo;
static unsigned dftrace_projectile_screen_hi;
static unsigned dftrace_projectile_backing_top;
static unsigned dftrace_broad_state;
static unsigned dftrace_broad_schedule_timer;
static unsigned dftrace_broad_schedule_index;
static unsigned dftrace_broad_visible_scrolls;
static unsigned dftrace_broad_turret_fired;
static unsigned dftrace_corridor_phase;
static unsigned dftrace_corridor_phase_hi;
static unsigned dftrace_loader_repeat_value;
static unsigned dftrace_capital_drain_rows;
static int dftrace_broadside_proof_admitted;
static int dftrace_broadside_proof_sector_started;
static unsigned dftrace_far_active;
static unsigned dftrace_enemy_active;
static unsigned dftrace_enemy_x;
static unsigned dftrace_enemy_member_state;
static unsigned dftrace_enemy_hp;
static unsigned dftrace_enemy_live_count;
static unsigned dftrace_fighter_explosion_timer;
static unsigned dftrace_capital_explosion_timer;
static unsigned dftrace_music_active;
static unsigned dftrace_fire_timer;
static unsigned dftrace_player_burst_state;
static unsigned dftrace_hit_timer;
static unsigned dftrace_capital_sound_timer;
static unsigned dftrace_sound_enabled;
static unsigned dftrace_player_lifecycle;
static unsigned dftrace_sector_state;
static unsigned dftrace_game_state;
static unsigned dftrace_frontend_selection;
static unsigned dftrace_frontend_input_armed;
static unsigned dftrace_difficulty_setting;
static unsigned dftrace_gameplay_frame;
static unsigned dftrace_active_gameplay_frame_lo;
static unsigned dftrace_enemy_y;
static unsigned dftrace_director_state;
static unsigned dftrace_muzzle_screen_hi;
static unsigned dftrace_muzzle_screen_lo;
static unsigned dftrace_muzzle_row_domain;
static unsigned dftrace_muzzle_visible_row;
static unsigned dftrace_broad_turret;
static unsigned dftrace_broad_row_lo;
static unsigned dftrace_broad_row_hi;
static unsigned dftrace_broad_flash_timer;
static unsigned dftrace_playfield_broad_row;
static unsigned dftrace_broad_raster_top;
static FILE *dftrace_broad_compositor_file;
static unsigned dftrace_entity_active_count;
static unsigned dftrace_entity_x;
static unsigned dftrace_entity_y;
static unsigned dftrace_entity_vx;
static unsigned dftrace_entity_vy;
static unsigned dftrace_entity_move_accumulator;
static unsigned dftrace_entity_vertical_accumulator;
static unsigned dftrace_entity_render_id;
static unsigned dftrace_entity_active_mask;
static unsigned dftrace_entity_type;
static unsigned dftrace_entity_state;
static unsigned dftrace_entity_hp;
static unsigned dftrace_entity_timer;
static unsigned dftrace_entity_owner;
static unsigned dftrace_entity_drawn_mask;
static unsigned dftrace_entity_screen_lo;
static unsigned dftrace_entity_screen_hi;
static unsigned dftrace_entity_backing0;
static unsigned dftrace_entity_backing1;
static unsigned dftrace_entity_backing2;
static unsigned dftrace_entity_backing3;
static unsigned dftrace_playfield_row_lo;
static unsigned dftrace_playfield_row_hi;
static unsigned dftrace_score_lo;
static unsigned dftrace_score_hi, dftrace_score_top;
static unsigned dftrace_effect_active_mask;
static unsigned dftrace_effect_active_count;
static unsigned dftrace_effect_rendered_mask;
static unsigned dftrace_effect_y;
static unsigned dftrace_effect_screen_lo;
static unsigned dftrace_effect_screen_hi;
static unsigned dftrace_enemy_target_slot;
static unsigned dftrace_previous_effect_active_mask;
static unsigned dftrace_previous_effect_y[5];
static unsigned dftrace_raider_effect_generation_active;
static unsigned dftrace_raider_slot0_seen;
static unsigned dftrace_emitter_cleanup_same[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_emitter_cleanup_foreign[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned dftrace_engine_timer;
static unsigned dftrace_engine_phase;
static unsigned dftrace_corridor_phase;
static unsigned dftrace_ring_flags;
static unsigned dftrace_active_dlist_lo;
static unsigned dftrace_next_dlist_lo;
static unsigned dftrace_near_row;
static unsigned dftrace_near_column;
static unsigned dftrace_near_screen_lo;
static unsigned dftrace_near_screen_hi;
static unsigned dftrace_dst_ptr;
static FILE *dftrace_near_file;
static unsigned dftrace_near_host_frame = 0xffffffffu;
static unsigned dftrace_near_fetch_logged[DFTRACE_NEAR_COUNT];
static unsigned dftrace_near_force_address;
static unsigned dftrace_near_mode;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
#include "videomode.h"
#endif

/* A full PAL capture is independent of the dummy driver's centre crop.
 * Save/restore host viewport fields only; no emulated state is changed. */
static int dftrace_save_full_screenshot(const char *path)
{
    int x1 = Screen_visible_x1, x2 = Screen_visible_x2;
    int y1 = Screen_visible_y1, y2 = Screen_visible_y2;
    int saved;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
    unsigned int left = VIDEOMODE_src_offset_left, width = VIDEOMODE_src_width;
    VIDEOMODE_src_offset_left = 0; VIDEOMODE_src_width = Screen_WIDTH;
#endif
    Screen_visible_x1 = 0; Screen_visible_x2 = Screen_WIDTH;
    Screen_visible_y1 = 0; Screen_visible_y2 = Screen_HEIGHT;
    saved = Screen_SaveScreenshot(path, 0);
    Screen_visible_x1 = x1; Screen_visible_x2 = x2;
    Screen_visible_y1 = y1; Screen_visible_y2 = y2;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
    VIDEOMODE_src_offset_left = left; VIDEOMODE_src_width = width;
#endif
    return saved;
}


/* Headless showcase viewport, matching desktop's native 336x240 capture.
 * This changes host image cropping only; menu raster audits keep their crop. */
static int dftrace_save_screenshot(const char *path, int interlaced)
{
    int x1, x2, y1, y2, saved;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
    unsigned int left, width;
#endif
    if (getenv("DFTRACE_FULL_PAL_SCREENSHOTS") == NULL)
        return Screen_SaveScreenshot(path, interlaced);
    x1 = Screen_visible_x1; x2 = Screen_visible_x2;
    y1 = Screen_visible_y1; y2 = Screen_visible_y2;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
    left = VIDEOMODE_src_offset_left; width = VIDEOMODE_src_width;
    VIDEOMODE_src_offset_left = 24; VIDEOMODE_src_width = 336;
#endif
    Screen_visible_x1 = 24; Screen_visible_x2 = 360;
    Screen_visible_y1 = 0; Screen_visible_y2 = 240;
    saved = Screen_SaveScreenshot(path, interlaced);
    Screen_visible_x1 = x1; Screen_visible_x2 = x2;
    Screen_visible_y1 = y1; Screen_visible_y2 = y2;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
    VIDEOMODE_src_offset_left = left; VIDEOMODE_src_width = width;
#endif
    return saved;
}


static const char *dftrace_engine_screenshot_prefix;
static unsigned dftrace_engine_screenshot_count;
static unsigned dftrace_engine_screenshot_generation;
static unsigned dftrace_engine_screenshot_limit;
static unsigned dftrace_gameplay_generation;
static unsigned dftrace_pairshot_reentry_cycles;
static unsigned dftrace_pairshot_reentry_open_frame;
static unsigned dftrace_pairshot_reentry_prior_sector;
static int dftrace_pairshot_reentry_initialised;
static int dftrace_restart_game_over_seeded;
static unsigned dftrace_previous_pc;
static unsigned dftrace_pmg_last_writer[256];
/* Last producer of every P1/P2 body byte, so a stale-body gate failure names
 * the instruction that left the row behind instead of only the row. */
static unsigned dftrace_enemy_pmg_last_writer[2][256];
static unsigned dftrace_enemy_archetype;
static unsigned dftrace_enemy_body_data;
static unsigned dftrace_enemy_frame_heights;
static unsigned dftrace_heavy_look_flags;
static unsigned dftrace_heavy_look_body;
static unsigned dftrace_heavy_damage_stages;
static unsigned dftrace_heavy_damage_holes;
static unsigned dftrace_character_last_writer[65536];
static unsigned dftrace_character_last_writer_x[65536];
static const char *dftrace_first_writer_output;
/* fix/smoke-2026-10-07 (P1): DFTRACE_FIRST_WRITER_BAND also logs the boss
 * band's cells (rows 0-5 at $A880, rows 6-7 at $AC80), with the scanline of
 * each write; off unless set, so no other session's log changes. */
static int dftrace_first_writer_band;
static FILE *dftrace_first_writer_file;
static unsigned char dftrace_first_writer_shadow[65536];
static unsigned dftrace_first_writer_old[65536];
static unsigned dftrace_first_writer_new[65536];
static unsigned dftrace_first_writer_pc[65536];
static unsigned dftrace_first_writer_frame[65536];
static uint64_t dftrace_first_writer_clock[65536];
static unsigned dftrace_first_writer_scanline[65536];
static unsigned dftrace_first_writer_cycle[65536];
static uint64_t dftrace_clock(void);
static unsigned dftrace_engine_previous[16];
static int dftrace_engine_previous_valid;
static unsigned dftrace_frontend_delay;
static unsigned dftrace_published_dlist_lo;
static unsigned dftrace_displayed_dlist_lo;
static unsigned dftrace_display_host_frame = 0xffffffffu;
static unsigned dftrace_display_list_previous[75];
static int dftrace_display_list_previous_valid;
static unsigned dftrace_recycled_previous[40];
static int dftrace_recycled_previous_valid;
static const char *dftrace_pickup_screenshot;
static unsigned dftrace_pickup_screenshot_frame = 0xffffffffu;
static unsigned dftrace_pickup_visible_passes;
/* The live drawn state of the capsule: sixteen non-empty missile rows whose
 * union covers the whole M0-M3 quartet, measured on the completed raster. */
static int dftrace_pickup_plane_complete;
static const char *dftrace_pickup_sequence_prefix;
static unsigned dftrace_pickup_sequence_count;
static unsigned dftrace_pickup_sequence_primed;
static const char *dftrace_pickup_traversal_prefix;
static unsigned dftrace_pickup_traversal_count;
static unsigned dftrace_pickup_traversal_last_y = 0xffffffffu;
static unsigned dftrace_pickup_hunt_active_frames;
static unsigned dftrace_raider_observed_live_count;
static unsigned dftrace_raider_resume_fire_frame;
static unsigned dftrace_raider_fired_live_count;
static const char *dftrace_pickup_contact_prefix;
static unsigned dftrace_pickup_contact_count;
static unsigned dftrace_pickup_contact_after_collect;
static const char *dftrace_muzzle_screenshot_prefix;
static unsigned dftrace_muzzle_screenshot_count;
static int dftrace_muzzle_screenshot_primed;
static const char *dftrace_capital_contact_prefix;
static unsigned dftrace_capital_contact_owner;
static unsigned dftrace_capital_contact_mode;
static unsigned dftrace_capital_contact_count;
/* Rasters per contact window: 32 for the geometry sessions (4753399), 16 for
 * the contact sessions whose clause asserts 16 (DFTRACE_CAPITAL_CONTACT_LIMIT). */
static unsigned dftrace_capital_contact_limit = 32u;
static int dftrace_capital_contact_primed;
static const char *dftrace_rapid_screenshot;
static unsigned dftrace_rapid_screenshot_frame = 0xffffffffu;
static const char *dftrace_spread_screenshot;
static unsigned dftrace_spread_screenshot_frame = 0xffffffffu;
static int dftrace_dli_integrity_enabled;
static unsigned dftrace_dli_integrity_host_frame = 0xffffffffu;
static unsigned dftrace_dli_integrity_count;
static int dftrace_dli_integrity_complete_frame_seen;
static unsigned dftrace_dli_sequence_violations;
static unsigned dftrace_maximum_dlis_per_host_frame;
/* M5b-S3: the boss DLI sits in overlay slot A, so it is counted only while
 * the reader's slot-A flag says the boss is there (capital code holds the
 * same addresses otherwise). All four are optional: 0 disables them. */
static unsigned dftrace_boss_flag;
static unsigned dftrace_boss_phase;
static unsigned dftrace_pc_boss_dli;
static unsigned dftrace_pc_boss_enter;
static unsigned dftrace_maximum_boss_dlis_per_host_frame;
/* feat/boss-art: the row palette's switch handler and its landing (optional:
 * 0 disables them) and the per-fight record (DFTraceFrame row_switch_*). */
static unsigned dftrace_pc_boss_pal_dli;
static unsigned dftrace_pc_boss_pal_landed;
static unsigned dftrace_row_switch_host_frame = 0xffffffffu;
static int dftrace_row_switch_phase0;
static int dftrace_row_switch_phase1;
static unsigned dftrace_row_switch_count;
static unsigned dftrace_row_switch_frames;
static unsigned dftrace_row_switch_min = 0xffu;
static unsigned dftrace_row_switch_max;
static unsigned dftrace_row_switch_rows;
static unsigned dftrace_row_switch_line_bits;
static unsigned dftrace_row_switch_max_cycle;
static unsigned dftrace_row_switch_cut_frames;
/* M5b-S4b: the lasers' state and shown HPOS arrays and the damage call site
 * (all optional: 0 disables them). */
static unsigned dftrace_laser_state;
static unsigned dftrace_laser_hpos;
static unsigned dftrace_boss_shown_pos;
/* S5-2: the finale's byte (optional: 0 disables it) and the hostile pool's
 * last snapshot, for the spawn count. */
static unsigned dftrace_boss_finale;
static unsigned dftrace_boss_armour_left;
/* M6 stage 1 (docs/plans/m6-void-lance.md §7): the VOID LANCE's reticle -
 * its first line (lance_y, 0 until drawn) and its 8-row shape, both in the
 * lance run (optional: 0 disables them). In the boss sector P1 holds the
 * reticle's rows: the Heavy body model expects them; on any frame the
 * reticle's rows show in P1 at a visible HPOS, lance_reticle is 1. */
static unsigned dftrace_lance_y;
static unsigned dftrace_lance_shape;
/* M6 stage 1 (the owner's brief of 2026-10-20, §BF): the lance's charge, beam
 * and readiness (the lance_charge / lance_beam / lance_ready columns - journal
 * §BG: the meter's lance, 1 while the indicator shows it; 0 outside a
 * live fight) - the lance frames of a route's evidence - and the ordinary
 * fire's gate, which the boss-aim bots open (main's gameplay_fire_gate).
 * Optional: 0 disables each. */
static unsigned dftrace_lance_charge;
static unsigned dftrace_lance_beam;
static unsigned dftrace_lance_ready;
static unsigned dftrace_fire_gate;
/* The "-lance" boss-aim bots: the one gesture's state - 0 not yet, 1 charging
 * (from the line dftrace_lance_bot_y), 2 fired (back down to that line). */
static unsigned dftrace_lance_bot_state;
static unsigned dftrace_lance_bot_y;
static unsigned dftrace_lance_bot_frames;
static unsigned dftrace_lance_module;
/* The shape as the build linked it (read once, at the first boss frame, from
 * the lance run's bytes; the run is not in memory outside the boss sector). */
static unsigned char dftrace_lance_shape_bytes[8];
static int dftrace_lance_shape_known;
/* 1 from a boss entry's arrival in the main loop (the lance run read) until
 * the next entry starts: lance_y is the current fight's. */
static int dftrace_lance_live;
/* M6 (the owner's smoke of 97e1e6f, 2026-10-20): the "lance-script-X-MODE"
 * diagnostic bots and the per-frame lance journal (DFTRACE_LANCE_JOURNAL:
 * the meter, the gesture's input and byte, the target, the charge). */
static unsigned dftrace_lance_meter_lo;
static unsigned dftrace_lance_meter_hi;
static unsigned dftrace_lance_trig;
/* Journal §BH 2: the mark drawn (lance_hollow: 0 the crosshair, the run's
 * lance_shape; else the hollow mark below), optional. */
static unsigned dftrace_lance_hollow;
static const unsigned char dftrace_lance_hollow_bytes[8] = { 0x00, 0x18, 0x00, 0x42, 0x42, 0x00, 0x18, 0x00 };
static unsigned dftrace_lance_script_ready;
static unsigned dftrace_lance_script_up;
static unsigned dftrace_lance_script_last;
static unsigned dftrace_lance_script_lock = 0xffu;
static unsigned dftrace_lance_script_phase;
static unsigned dftrace_input_stick = 0x0fu;
static unsigned dftrace_input_trigger = 1u;
static FILE *dftrace_lance_journal;
/* feat/boss-r1-tuning: the boss-aim policy's view of the controller. */
static unsigned dftrace_boss_hp;
static unsigned dftrace_boss_kind;
static unsigned dftrace_boss_alive;
static unsigned dftrace_boss_exposed;
static unsigned dftrace_boss_count;
static unsigned dftrace_boss_module_table;
/* S5-3: the band's column map (boss_column_map, scratch page; optional): a
 * column whose value is ARMOUR ($FE) at a live module's centre is a force
 * field's - the boss-aim policy does not shoot into it and, while a weapon
 * is behind it, takes the field's generators (armour that guards nothing). */
static unsigned dftrace_boss_column_map;
/* S5-3: the field's state bytes and tables (boss link labels; optional) and
 * its row's cells; a frame watches the field only while the region block's
 * hook ($526E) is a JMP (region 3's code is in slot F). */
static unsigned dftrace_field_half;
/* S5-4: the level image's id byte (the region: (id - 1) / 3, 3 at most) and
 * region 4's gravity well's state (gravity_on; gravity_steps at +3). The
 * field's and the well's code share BOSS_F_HOOK ($526E): each is watched only
 * in its own region (optional: 0 disables). */
static unsigned dftrace_boss_level_id;
/* The boss run a level's boss is read from: (id - 1) % 4 + 1, as
 * boss_enter_head picks it (src/main.s; owner decision 2026-11-19, a
 * different boss every level). */
static unsigned dftrace_level_region(void)
{
	unsigned id = MEMORY_mem[dftrace_boss_level_id];
	return id == 0u ? 1u : ((id - 1u) & 3u) + 1u;
}
/* fix/r4-immobile: the region's motion table byte (frames per colour clock;
 * 0 = a still band) - the boss-aim policy leads its aim only for a drifting
 * band (optional: 0 keeps the lead, the drifting regions' path). */
static unsigned dftrace_boss_motion_step;
static unsigned dftrace_gravity_on;
/* feat/boss-order-scale: which region (1-4) holds the rails, the field and
 * the well - the boss order is data (assets/graphics/boss-regions/order.json),
 * so the observers follow the manifest (DFTRACE_*_REGION) instead of the
 * level ranges 4-6 / 7-9 / 10-12; the defaults are today's order. */
static unsigned dftrace_rail_region = 2u, dftrace_field_region = 3u, dftrace_gravity_region = 4u;
/* S5-5: region 2's rails' state (rail_k, rail_front: two bytes each) and
 * scratch (rail_step, rail_timer, rail_dead: two bytes each), boss link
 * labels; optional. */
static unsigned dftrace_rail_state;
static unsigned dftrace_rail_scratch;
/* S5-5 Phase B: region 2's bays (optional): the armour-row cells of the two
 * bays' left columns and the doors' first cell, the two bays' left columns,
 * the stop lines' and the column map's labels, the plane's line under the
 * band's row 0 (the cannons' first line), the armour row's first line, the
 * lasers' missiles, the column map's entry at the core's flank (0: none). */
static unsigned dftrace_bay_l_cell, dftrace_bay_r_cell, dftrace_bay_doors_cell;
static unsigned dftrace_bay_l_column, dftrace_bay_r_column, dftrace_boss_stop_y;
static unsigned dftrace_bay_plane_cannon, dftrace_bay_plane_armour, dftrace_b2_missile, dftrace_rail_jamb_map;
static unsigned dftrace_gravity_column;
static unsigned dftrace_field_from;
static unsigned dftrace_field_end;
static unsigned dftrace_field_row_cells;
static unsigned dftrace_field_code;
static unsigned dftrace_field_violations;
static unsigned char dftrace_field_hp[16];
static int dftrace_field_hp_valid;
static int dftrace_aim_target = -1;
static unsigned dftrace_aim_last_p;
static int dftrace_aim_dir = 1;
static unsigned char dftrace_boss_shot_active[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned char dftrace_boss_shot_y[DFTRACE_INTERCEPTOR_SLOT_COUNT];
static unsigned char dftrace_boss_shot_lifetime[DFTRACE_INTERCEPTOR_SLOT_COUNT];
/* S4b.4 (W1): the Director's sector index and the sector's row clock, so a
 * session can list when each wave starts (a wave starts when its sector's row
 * clock reaches the wave's row). */
static unsigned dftrace_director_sector;
static unsigned dftrace_sector_row;
static unsigned dftrace_light_state_base;
static unsigned dftrace_light_archetype_base;
/* M5b-S4b.5 (owner decision of 2026-10-07, slot E): the boss's slot E lives in
 * the expanded hull maps ($4C00-$4E3F). The maps are snapshotted where every
 * gameplay start has just rebuilt them (main's hull_maps_built), and every
 * draw_hull_row must find them unchanged since: a path from the boss sector
 * into a capital row that skipped the rebuild is a stale draw. */
static unsigned dftrace_pc_hull_maps_built;
static unsigned dftrace_pc_draw_hull_row;
static UBYTE dftrace_hull_snapshot[0x240];
static int dftrace_hull_snapshot_valid;
static unsigned dftrace_hull_pending_draws;
static unsigned dftrace_hull_pending_stale;
/* M5b-S4b.5 (owner decision 4): from the boss's entry (its head runs, slot E is
 * about to be read over the maps) the maps are dirty until the next rebuild.
 * Any reader of them while dirty is a violation, in every replay; a rebuild
 * while dirty is the way back, counted. */
static unsigned dftrace_pc_boss_head;
static unsigned dftrace_pc_set_allied_hull_source;
static unsigned dftrace_pc_set_enemy_hull_source;
static int dftrace_hull_dirty;
static unsigned dftrace_hull_dirty_frame;  /* the trace frame (row) of the boss head */
static unsigned dftrace_hull_pending_dirty_reads;
static unsigned dftrace_hull_pending_rebuilds;
/* ... and the ways out of the boss sector, driven 300 frames into its fight:
 * DFTRACE_BOSS_PATH = pause (OPTION, 25 paused frames, OPTION), game-over (the
 * last life lost, as the restart policy seeds it, then the frontend's next
 * game) or reset (the emulator's warm start: the reboot, then the next game). */
static const char *dftrace_boss_path;
static unsigned dftrace_boss_path_stage;
static unsigned dftrace_boss_path_host;
/* AUD-04 (owner addendum 2026-10-06): a debug session's memory pokes, applied
 * as the frame's input is set: "F:aaaa=vv,aaaa=vv;F:..." (F decimal, address
 * and value hex). The default sessions set none. */
static const char *dftrace_pokes;
static unsigned dftrace_pc_laser_damage;
static unsigned dftrace_dli_integrity_expected = 2u;
static unsigned dftrace_env_optional(const char *name)
{
	const char *value = getenv(name);
	return value == NULL || *value == '\0' ? 0u : (unsigned) strtoul(value, NULL, 0) & 0xffffu;
}
static int dftrace_boss_active(void)
{
	return dftrace_boss_flag != 0u && MEMORY_mem[dftrace_boss_flag] != 0u;
}
static int dftrace_pause_test_enabled;
static int dftrace_light_dodge;
static unsigned dftrace_pause_stage;
static unsigned dftrace_pause_press_host;
static unsigned dftrace_pause_enter_host = 0xffffffffu;
static unsigned dftrace_pause_timer_before;
static unsigned dftrace_pause_timer_after;
static unsigned dftrace_pause_engine_timer_before;
static unsigned dftrace_pause_engine_timer_after;
static unsigned dftrace_pause_engine_phase_before;
static unsigned dftrace_pause_engine_phase_after;
static unsigned dftrace_pause_host_frames;
static unsigned dftrace_pause_test_completed;

typedef struct {
	unsigned valid;
	unsigned left;
	unsigned right;
	unsigned top;
	unsigned bottom;
	unsigned dma_top;
	unsigned dma_bottom;
	unsigned physical_pointer;
	unsigned display_list;
	unsigned display_instruction;
	unsigned screen_column;
	unsigned code_left;
	unsigned code_right;
	unsigned glyph_first_row;
	unsigned glyph_last_row;
	unsigned cache_top;
} DFTracePhysicalBounds;

static DFTracePhysicalBounds dftrace_last_player_physical;
static DFTracePhysicalBounds dftrace_last_bolt_physical[3];
static unsigned dftrace_last_physical_frame[3];

typedef struct {
	unsigned frame;
	unsigned pc;
	int scanline;
	int cycle;
	unsigned loader_timer;
	unsigned game_state;
	unsigned dlist;
	unsigned charset_address;
	unsigned pm_base;
	unsigned dma_ctl;
	unsigned nmi_en;
	unsigned vdslst;
	/* OS-owned top-of-window state. The game takes the display over
	 * completely, so these have never mattered to the gate; they are captured
	 * because the $A000-$BFFF window is about to carry level data and the OS
	 * VBI restores the display-list pointer from SDLSTL/SDLSTH during SIO.
	 * SDLSTL/SDLSTH ($0230) say where the OS display list is, MEMTOP ($02E5)
	 * the OS's last free RAM byte below its screen, RAMTOP ($6A) the page
	 * above which the OS considers memory its own. Together they bound the
	 * usable top of the window. */
	unsigned sdlst;
	unsigned memtop;
	unsigned ramtop;
	unsigned runad;
	unsigned initad;
	unsigned dosvec;
	unsigned screen_checksum;
	unsigned frontend_dlist_checksum;
	unsigned loader_dli_count;
	/* Owner decision B (2026-09-20): the first sixteen bytes of the RAM under
	 * the BASIC ROM, where the inert BASIC_WINDOW probe record lands. Captured
	 * raw rather than checksummed so that a wrong value is readable: if the ROM
	 * were still mapped these would be the BASIC cartridge's own bytes. */
	UBYTE window[16];
	/* Roadmap 4.3: the level image the reader is supposed to have put at
	 * LEVEL_BUFFER. The header is captured raw so a wrong value is readable,
	 * and the checksum covers the whole image so the gate can compare it
	 * against build/level-1.bin byte for byte rather than inferring the read
	 * happened from a frame delta. */
	UBYTE level_header[8];
	unsigned level_checksum;
    unsigned l2_checksum;
	unsigned slot_checksum;
	unsigned table_checksum;
	unsigned portb;
	/* ADR-003 boot splash (2026-09-22). The blob is copied to $0500-$06FF by
	 * both stage-2 entries, before the first SIO read on the ATR and before
	 * `jmp start` on the XEX, and nothing may write there until the hold ends.
	 * Checksumming the range at `start` and at both loader milestones is the
	 * intactness proof: the chunk load and the resident unpack sit between
	 * them. */
	unsigned splash_checksum;
} DFBootSnapshot;

static int dfboot_initialised;
static FILE *dfboot_file;
static const char *dfboot_artifact;
static const char *dfboot_screenshot_prefix;
static unsigned dfboot_fill;
static unsigned dfboot_last_frame = 0xffffffffu;
static unsigned dfboot_seen_start = 0xffffffffu;
static unsigned dfboot_seen_loader = 0xffffffffu;
static unsigned dfboot_seen_menu = 0xffffffffu;
static unsigned dfboot_seen_frontend = 0xffffffffu;
static unsigned dfboot_seen_gameplay = 0xffffffffu;
static unsigned dfboot_seen_main = 0xffffffffu;
static unsigned dfboot_pc_start;
static unsigned dfboot_pc_loader;
static unsigned dfboot_pc_menu;
static unsigned dfboot_pc_frontend;
static unsigned dfboot_pc_gameplay;
static unsigned dfboot_pc_main;
static unsigned dfboot_loader_timer;
static unsigned dfboot_game_state;
static unsigned dfboot_main_menu_dlist;
static unsigned dfboot_frontend_dlist_end;
static unsigned dfboot_window_address;
/* Roadmap 4.3 SIO observation. The counters are driven off the reader's own
 * PCs rather than off bus traffic: the observer sees one instruction at a
 * time, and a PC hit at a known label is exactly as good a signal while
 * costing nothing. */
static unsigned dfboot_level_address;
static unsigned dfboot_level_bytes;
static unsigned dfboot_pc_sio_frame;
static unsigned dfboot_pc_sio_retry;
static unsigned dfboot_pc_level_load;
static unsigned dfboot_sio_command_frames;
/* fix/hardware-boot (docs/diagnostics/hardware-boot.md): stage 2's OS SIOV
 * reads, from boot_stage2_atr_entry to `start` (a RESET's reboot included).
 * Every one must be a read armed for receive (DSTATS bit 6, the direction the
 * OS's own SIO honours), and boot_stage2_error must never execute. */
static unsigned dfboot_pc_stage2_entry;
static unsigned dfboot_pc_boot_entry;
static unsigned dfboot_pc_stage2_error;
static int dfboot_stage2_live;
static unsigned dfboot_stage2_runs;
static unsigned dfboot_stage2_siov_reads;
static unsigned dfboot_stage2_siov_reads_armed;
static unsigned dfboot_stage2_error_frame = 0xffffffffu;
static unsigned dfboot_sio_wire_retries;
static unsigned dfboot_level_load_begin = 0xffffffffu;
static unsigned dfboot_level_load_end = 0xffffffffu;
/* M5a-S1 overlay slot A (docs/plans/m5-loading-boss.md §4.7). The slot and the
 * window's capital vector table are checksummed in every snapshot, so the
 * gameplay snapshot proves both still hold the bytes the restore run would put
 * back. The overlay read window runs from the first sector_reader_read_run to
 * the level read that follows it. */
static unsigned dfboot_slot_address;
static unsigned dfboot_slot_bytes;
static unsigned dfboot_table_address;
static unsigned dfboot_table_bytes;
static unsigned dfboot_pc_overlay_read;
static unsigned dfboot_pc_run_read;
static unsigned dfboot_pc_level_loaded;
static unsigned dfboot_overlay_read_begin = 0xffffffffu;
static unsigned dfboot_overlay_read_end = 0xffffffffu;
static unsigned dfboot_overlay_command_frames;

/* M5a-S1, harness only: DF{BOOT,TRACE}_FORCE_OVERLAY_RESTORE =
 * "flag:entry:slot:slot_bytes:table:table_bytes". At the first instruction of
 * the reader's START GAME entry the observer does what a boss transition will:
 * it marks slot A overlaid and leaves other bytes ($00, BRK) in the slot and
 * the table, so gameplay can only run if the restore run really put them back. */
static unsigned dfoverlay_force[6];
static int dfoverlay_force_armed = -1;
static int dfoverlay_forced;

static void dfoverlay_force_observe(const char *variable, unsigned pc)
{
	unsigned index;
	if (dfoverlay_force_armed < 0) {
		const char *value = getenv(variable);
		dfoverlay_force_armed = value != NULL && sscanf(value, "%x:%x:%x:%x:%x:%x",
			&dfoverlay_force[0], &dfoverlay_force[1], &dfoverlay_force[2],
			&dfoverlay_force[3], &dfoverlay_force[4], &dfoverlay_force[5]) == 6;
	}
	if (!dfoverlay_force_armed || dfoverlay_forced || pc != dfoverlay_force[1])
		return;
	dfoverlay_forced = 1;
	MEMORY_mem[dfoverlay_force[0] & 0xffffu] = 1u;
	for (index = 0; index < dfoverlay_force[3]; ++index)
		MEMORY_mem[(dfoverlay_force[2] + index) & 0xffffu] = 0u;
	for (index = 0; index < dfoverlay_force[5]; ++index)
		MEMORY_mem[(dfoverlay_force[4] + index) & 0xffffu] = 0u;
}
/* Boot-smoke observation horizon. Owner decision 22 re-bases the ATR menu
 * deadline on a 60-second budget (3,000 PAL frames), so the session must stay
 * alive past that ceiling for a slow-but-legal boot to be observable at all.
 * The menu proof snapshot therefore sits just above the ceiling, FIRE is
 * pressed after it, and the gameplay proof snapshot keeps the same 250-frame
 * handoff window the frame-500/750 pair used to provide. */
#define DFBOOT_MENU_FRAME 3050u
#define DFBOOT_GAMEPLAY_FRAME 3500u
/* Loader-raster observation, re-based 2026-09-20 in the shape of owner
 * decision 22. The old fixed pair (frames 250 and 300) was a second constant
 * that silently tracked the transport: the loader raster comes up at
 * `start + stage-2 decode`, so every added sector moves it later, and the
 * frame-300 checkpoint sat 3 frames above the measured ATR loader milestone
 * (297) with no margin left. The two observation points are now taken
 * relative to the measured `loader` milestone, so they are inside the
 * LOADER_DURATION_FRAMES = 250 hold window by construction and never need
 * re-pinning. This is a STATE proof, not a deadline — the load-time budget it
 * used to carry by accident now lives in the explicit loader ceiling/baseline
 * gate in scripts/runtime-wall-trace.mjs.
 * OFFSET is 3 because the loader countdown is armed 2 frames after the
 * `show_loader` milestone on both media (measured: XEX loader 135, timer 250
 * at frame 137; ATR loader 297, timer 249 at frame 300). SPAN keeps the
 * 50-frame countdown-advance gap the frame-250/300 pair provided; both stay
 * far below the 250-frame hold. */
#define DFBOOT_LOADER_OBSERVE_OFFSET 3u
#define DFBOOT_LOADER_OBSERVE_SPAN 50u

/* ADR-003 boot splash observations. The DLI-entry log samples POKEY and the
 * playfield twice per hold frame, at the two scanlines the display list marks:
 * the first entry of a frame still holds the title zone, the second the ship
 * zone the first DLI wrote. Two entries per frame also land in two different
 * bit cells, which is what makes per-bit switching observable natively. */
#define DFBOOT_SPLASH_DLI_LOG 520u
typedef struct {
	unsigned frame;
	int scanline;
	UBYTE audf1;
	UBYTE audc1;
	UBYTE colpf1;
	UBYTE colpf2;
	UBYTE colbk;
} DFBootSplashDli;
static unsigned dfboot_splash_address;
static unsigned dfboot_splash_bytes;
/* The blob's tables and code. The variables below them are the hold's own
 * state and change every frame, so only this part can be compared across the
 * chunk load and the resident unpack. */
static unsigned dfboot_splash_code_address;
static unsigned dfboot_splash_code_bytes;
static unsigned dfboot_splash_checksum_start = 0xffffffffu;
/* AUDC1 at the instant the splash teardown has blanked the display and the
 * frontend has not yet run. The plan's original observation point was the first
 * frontend frame, but music v2 gives the menu theme POKEY channel 1 within that
 * same frame, so the teardown itself is where "the deck is cut" is observable.
 * The frontend value is still reported, as an observation rather than a gate. */
static unsigned dfboot_teardown_audc1 = 0xffffffffu;
static unsigned dfboot_first_frontend_audc1 = 0xffffffffu;
static unsigned dfboot_splash_dli_count;
static DFBootSplashDli dfboot_splash_dli[DFBOOT_SPLASH_DLI_LOG];

static unsigned dfboot_snapshots_count;
static unsigned dfboot_loader_dli_count;
static uint64_t dfboot_same_frame_instructions;
static unsigned dfboot_instruction_frame = 0xffffffffu;
static DFBootSnapshot dfboot_snapshots[5];
static unsigned dfboot_trace_pc[64];
static unsigned dfboot_trace_a[64];
static unsigned dfboot_trace_x[64];
static unsigned dfboot_trace_y[64];
static unsigned dfboot_trace_s[64];
static unsigned dfboot_trace_head;


/* M5a-S2 level-summary observer (docs/plans/m5-loading-boss.md §4.8). Active
 * in the boot smoke and in every replay when DFSUMMARY_OUTPUT is set. It
 *   - drives FIRE only while the summary polls for it, with a press every
 *     eight frames, so a replay passes the screen the way a player would;
 *   - records each summary: the entry (and, for START GAME, the screen, list
 *     and colours on at that moment: a session's first START GAME shows the
 *     interim screen while the module loads), the first displayed frame (and
 *     that frame's screen rows) - dated by the scanline its list goes on at,
 *     since ANTIC starts a list at scanline 8 -, the frame PRESS FIRE appears, the frame FIRE is
 *     accepted, every command frame on the wire with its command and sector,
 *     the gameplay music's ticks while the screen is up, the stat block at the
 *     level-end entry, and two counters kept by the observer itself, from
 *     the START GAME before it: kills (PC hits at the three score routines)
 *     and PlayerFighter shots (FREE -> ACTIVE writes to the five slots);
 *   - with DFSUMMARY_END_SESSION, ends a replay once the level-end summary
 *     hands back to the menu;
 *   - VS65-39, with DFSUMMARY_FINALE: level 12's summary (the campaign's final
 *     result, target $FF) hands over to campaign_finale, where its record
 *     closes. A "finale" record then follows the frontend - the ranking,
 *     GAME OVER and TOP SCORES for a placed score, the main menu - and closes
 *     on the menu's first frontend frame, where DFSUMMARY_END_SESSION ends
 *     the replay (the bot would otherwise start a new game).
 * One JSON object per summary, appended to DFSUMMARY_OUTPUT. */
#define DFSUMMARY_ROWS 12u
#define DFSUMMARY_MAX_FRAMES 96u
static void dftrace_write(void);
static FILE *dfsummary_file;
static int dfsummary_enabled = -1;
static int dfsummary_end_session;
static unsigned dfsummary_dlist, dfsummary_dlist_end, dfsummary_fire_release, dfsummary_fire_press;
static unsigned dfsummary_start_entry, dfsummary_end_entry, dfsummary_exit_start;
static unsigned dfsummary_exit_end, dfsummary_tick, dfsummary_tx_done, dfsummary_frame_bytes;
static unsigned dfsummary_score_pc[4], dfsummary_projectile_active, dfsummary_failure;
/* M5b-S3: a boss module destroyed for score is a kill too; its routine is in
 * overlay slot A, so it counts only while the reader's slot-A flag is set. */
static unsigned dfsummary_score_boss, dfsummary_boss_flag;
static unsigned dfsummary_defeat_pc, dfsummary_defeat_phase, dfsummary_death_engine, dfsummary_death_handoff;
static unsigned dfsummary_death_stage;
static unsigned dfsummary_level_loaded, dfsummary_resident_flag;
static unsigned dfsummary_campaign_next, dfsummary_entering_score_lo, dfsummary_entering_score_hi;
static unsigned dfsummary_entering_score_top;
static unsigned dfsummary_target, dfsummary_entering_score, dfsummary_deaths, dfsummary_death_counter;
static int dfsummary_open, dfsummary_after_install;
static uint64_t dfsummary_first_frame_start;
static unsigned dfsummary_kind, dfsummary_entry_frame, dfsummary_display_frame;
static unsigned dfsummary_ready_frame, dfsummary_loaded_frame, dfsummary_ticks;
static unsigned dfsummary_tick_frames, dfsummary_last_tick_frame;
static unsigned dfsummary_frame_count, dfsummary_frame_cmd[DFSUMMARY_MAX_FRAMES];
static unsigned dfsummary_frame_sector[DFSUMMARY_MAX_FRAMES], dfsummary_frame_at[DFSUMMARY_MAX_FRAMES];
static unsigned dfsummary_stats[12], dfsummary_kills, dfsummary_shots, dfsummary_count;
static unsigned dfsummary_entry_kills, dfsummary_entry_shots, dfsummary_failures;
static UBYTE dfsummary_slots[5];
static unsigned dfsummary_slot_frame[5], dfsummary_frame_counter, dfsummary_cancelled;
static unsigned dfsummary_slot_scanned[5];
static FILE *dfsummary_projectile_edges;
/* fix/interceptor-speed (the owner's answer Q6a of 2026-10-14): the level-end
 * summary's shots are counted where the game counts them - the game's
 * stats_scan, once a frame on the publication path (src/hybrid/sector-reader.s).
 * The observer still counts every allocation itself, and snapshots its counters
 * at each stats_scan entry; the level-end record takes the snapshot. A shot
 * allocated on the boss's hand-off frame after the frame's scan was counted
 * here and never by the game (MEASURED: director-complete-1, 627 against 626). */
static unsigned dfsummary_stats_scan, dfsummary_scan_shots, dfsummary_scan_cancelled;
static unsigned dfsummary_entry_cancelled;
static UBYTE dfsummary_first_screen[DFSUMMARY_ROWS * 40u];
#define DFSUMMARY_ENTRY_ROWS 24u
static UBYTE dfsummary_entry_screen[DFSUMMARY_ENTRY_ROWS * 40u];
static unsigned dfsummary_entry_dlist, dfsummary_entry_dma, dfsummary_entry_colpf1;
static unsigned dfsummary_entry_colpf2, dfsummary_entry_colbk, dfsummary_entry_chbase;
/* VS65-39: the finale after level 12's summary (all 0 without DFSUMMARY_FINALE). */
static unsigned dfsummary_finale, dfsummary_game_over, dfsummary_top_scores, dfsummary_main_menu;
static unsigned dfsummary_frontend_loop, dfsummary_game_state, dfsummary_cursor, dfsummary_cell;
static unsigned dfsummary_top_lo, dfsummary_top_hi, dfsummary_top_top, dfsummary_names, dfsummary_score_lo;
static int dfsummary_finale_open;
static unsigned dfsummary_finale_entry, dfsummary_finale_score, dfsummary_finale_ranked_at;
static unsigned dfsummary_finale_cursor, dfsummary_finale_cell;
static unsigned dfsummary_finale_game_over, dfsummary_finale_top_scores, dfsummary_finale_menu;

static unsigned dfsummary_env(const char *name)
{
	const char *value = getenv(name);
	if (value == NULL || *value == '\0') {
		fprintf(stderr, "voidstrike65 summary observer: missing %s\n", name);
		exit(2);
	}
	return (unsigned) strtoul(value, NULL, 0);
}

static void dfsummary_init(void)
{
	const char *path = getenv("DFSUMMARY_OUTPUT");
	dfsummary_enabled = path != NULL && *path != '\0';
	if (!dfsummary_enabled)
		return;
	dfsummary_file = fopen(path, "w");
	if (dfsummary_file == NULL) {
		fprintf(stderr, "voidstrike65 summary observer: cannot open %s\n", path);
		exit(2);
	}
	dfsummary_end_session = getenv("DFSUMMARY_END_SESSION") != NULL;
	dfsummary_dlist = dfsummary_env("DFSUMMARY_DLIST");
	dfsummary_dlist_end = dfsummary_env("DFSUMMARY_DLIST_END");
	dfsummary_fire_release = dfsummary_env("DFSUMMARY_FIRE_RELEASE");
	dfsummary_fire_press = dfsummary_env("DFSUMMARY_FIRE_PRESS");
	dfsummary_start_entry = dfsummary_env("DFSUMMARY_START_ENTRY");
	dfsummary_end_entry = dfsummary_env("DFSUMMARY_END_ENTRY");
	dfsummary_exit_start = dfsummary_env("DFSUMMARY_EXIT_START");
	dfsummary_exit_end = dfsummary_env("DFSUMMARY_EXIT_END");
	dfsummary_failure = dfsummary_env("DFSUMMARY_FAILURE");
	dfsummary_tick = dfsummary_env("DFSUMMARY_TICK");
	dfsummary_tx_done = dfsummary_env("DFSUMMARY_TX_DONE");
	dfsummary_frame_bytes = dfsummary_env("DFSUMMARY_FRAME_BYTES");
	dfsummary_level_loaded = dfsummary_env("DFSUMMARY_LEVEL_LOADED");
	dfsummary_resident_flag = dfsummary_env("DFSUMMARY_RESIDENT_FLAG");
	dfsummary_campaign_next = dfsummary_env("DFSUMMARY_CAMPAIGN_NEXT");
	dfsummary_death_counter = dfsummary_env("DFSUMMARY_DEATH_COUNTER");
	dfsummary_entering_score_lo = dfsummary_env("DFSUMMARY_ENTERING_SCORE_LO");
	dfsummary_entering_score_hi = dfsummary_env("DFSUMMARY_ENTERING_SCORE_HI");
	dfsummary_entering_score_top = dfsummary_env("DFSUMMARY_ENTERING_SCORE_TOP");
	dfsummary_score_lo = dfsummary_env("DFSUMMARY_SCORE_BCD_LO");
	dfsummary_score_pc[0] = dfsummary_env("DFSUMMARY_SCORE_HEAVY");
	dfsummary_score_pc[1] = dfsummary_env("DFSUMMARY_SCORE_LIGHT");
	dfsummary_score_pc[2] = dfsummary_env("DFSUMMARY_SCORE_DEBRIS");
	/* VS65-167: a region Light's kill scores through region_add_score's region
	 * branch, which skips light_add_score (0: not counted). */
	dfsummary_score_pc[3] = getenv("DFSUMMARY_SCORE_REGION") == NULL ? 0u :
		dfsummary_env("DFSUMMARY_SCORE_REGION");
	dfsummary_score_boss = getenv("DFSUMMARY_SCORE_BOSS") == NULL ? 0u :
		dfsummary_env("DFSUMMARY_SCORE_BOSS");
	dfsummary_boss_flag = getenv("DFTRACE_BOSS_FLAG") == NULL ? 0u :
		dfsummary_env("DFTRACE_BOSS_FLAG");
	dfsummary_defeat_pc = getenv("DFSUMMARY_DEFEAT_PC") ? dfsummary_env("DFSUMMARY_DEFEAT_PC") : 0u;
	dfsummary_defeat_phase = getenv("DFSUMMARY_DEFEAT_PHASE") ? dfsummary_env("DFSUMMARY_DEFEAT_PHASE") : 0u;
	dfsummary_death_engine = getenv("DFSUMMARY_DEATH_ENGINE") ? dfsummary_env("DFSUMMARY_DEATH_ENGINE") : 0u;
	dfsummary_death_handoff = getenv("DFSUMMARY_DEATH_HANDOFF") ? dfsummary_env("DFSUMMARY_DEATH_HANDOFF") : 0u;
	dfsummary_projectile_active = dfsummary_env("DFSUMMARY_PROJECTILE_ACTIVE");
	dfsummary_frame_counter = dfsummary_env("DFSUMMARY_FRAME_COUNTER");
	dfsummary_stats_scan = dfsummary_env("DFSUMMARY_STATS_SCAN");
	if (getenv("DFSUMMARY_FINALE") != NULL) {
		dfsummary_finale = dfsummary_env("DFSUMMARY_FINALE");
		dfsummary_game_over = dfsummary_env("DFSUMMARY_GAME_OVER");
		dfsummary_top_scores = dfsummary_env("DFSUMMARY_TOP_SCORES");
		dfsummary_main_menu = dfsummary_env("DFSUMMARY_MAIN_MENU");
		dfsummary_frontend_loop = dfsummary_env("DFSUMMARY_FRONTEND_LOOP");
		dfsummary_game_state = dfsummary_env("DFSUMMARY_GAME_STATE");
		dfsummary_cursor = dfsummary_env("DFSUMMARY_CAMPAIGN_CURSOR");
		dfsummary_cell = dfsummary_env("DFSUMMARY_CAMPAIGN_CELL");
		dfsummary_top_lo = dfsummary_env("DFSUMMARY_TOP_SCORE_LO");
		dfsummary_top_hi = dfsummary_env("DFSUMMARY_TOP_SCORE_HI");
		dfsummary_names = dfsummary_env("DFSUMMARY_CAMPAIGN_NAMES");
		dfsummary_top_top = dfsummary_env("DFSUMMARY_TOP_SCORE_TOP");
	}
}

static void dfsummary_hex(const UBYTE *bytes, unsigned length)
{
	unsigned index;
	fputc('"', dfsummary_file);
	for (index = 0; index < length; ++index)
		fprintf(dfsummary_file, "%02x", bytes[index]);
	fputc('"', dfsummary_file);
}

static void dfsummary_close(unsigned frame, int failed)
{
	unsigned index;
	fprintf(dfsummary_file, "{\"kind\":\"%s\",\"failed\":%d,\"entry\":%u,\"display\":%d,"
		"\"loaded\":%d,\"ready\":%d,\"accept\":%u,\"music_ticks\":%u,\"tick_frames\":%u,"
		"\"stats\":[", dfsummary_kind == 0u ? "start" : "end", failed,
		dfsummary_entry_frame,
		dfsummary_display_frame == 0xffffffffu ? -1 : (int) dfsummary_display_frame,
		dfsummary_loaded_frame == 0xffffffffu ? -1 : (int) dfsummary_loaded_frame,
		dfsummary_ready_frame == 0xffffffffu ? -1 : (int) dfsummary_ready_frame, frame,
		dfsummary_ticks, dfsummary_tick_frames);
	for (index = 0; index < 12u; ++index)
		fprintf(dfsummary_file, "%s%u", index ? "," : "", dfsummary_stats[index]);
	fprintf(dfsummary_file, "],\"observer_kills\":%u,\"observer_shots\":%u,"
		"\"observer_cancelled\":%u,\"frames\":[",
		dfsummary_entry_kills, dfsummary_entry_shots, dfsummary_entry_cancelled);
	for (index = 0; index < dfsummary_frame_count; ++index)
		fprintf(dfsummary_file, "%s[%u,%u,%u]", index ? "," : "", dfsummary_frame_cmd[index],
			dfsummary_frame_sector[index], dfsummary_frame_at[index]);
	fprintf(dfsummary_file, "],\"first_screen\":");
	dfsummary_hex(dfsummary_first_screen, sizeof(dfsummary_first_screen));
	fprintf(dfsummary_file, ",\"final_screen\":");
	dfsummary_hex(&MEMORY_mem[0x4000u], DFSUMMARY_ROWS * 40u);
	fprintf(dfsummary_file, ",\"entry_screen\":");
	dfsummary_hex(dfsummary_entry_screen, sizeof(dfsummary_entry_screen));
	fprintf(dfsummary_file, ",\"entry_dlist\":%u,\"entry_dma\":%u,\"entry_colpf1\":%u,"
		"\"entry_colpf2\":%u,\"entry_colbk\":%u,\"entry_chbase\":%u",
		dfsummary_entry_dlist, dfsummary_entry_dma, dfsummary_entry_colpf1,
		dfsummary_entry_colpf2, dfsummary_entry_colbk, dfsummary_entry_chbase);
	fprintf(dfsummary_file, ",\"level\":%u,\"target\":%u,\"entering_score\":%u,\"deaths\":%u",
		MEMORY_mem[0xA603u], dfsummary_target, dfsummary_entering_score, dfsummary_deaths);
	fprintf(dfsummary_file, ",\"record\":");
	dfsummary_hex(&MEMORY_mem[0x7810u], 128u);
	fprintf(dfsummary_file, "}\n");
	fflush(dfsummary_file);
	dfsummary_open = 0;
	++dfsummary_count;
}

/* VS65-39: the finale record. `cursor`/`cell` are campaign_rank_entry's result
 * (3 unranked, 4 a placed score opening; cell its TOP SCORES row), read as the
 * frontend is first entered; the table, the letters and the score as the
 * menu's first frontend frame sees them. */
static void dfsummary_finale_close(unsigned frame, int failed)
{
	unsigned index;
	UBYTE table[30];
	for (index = 0; index < 10u; ++index) {
		table[index] = MEMORY_mem[(dfsummary_top_lo + index) & 0xffffu];
		table[10u + index] = MEMORY_mem[(dfsummary_top_hi + index) & 0xffffu];
		table[20u + index] = MEMORY_mem[(dfsummary_top_top + index) & 0xffffu];
	}
	fprintf(dfsummary_file, "{\"kind\":\"finale\",\"failed\":%d,\"entry\":%u,\"close\":%u,"
		"\"score\":%u,\"cursor\":%d,\"cell\":%d,\"game_over\":%d,\"top_scores\":%d,"
		"\"menu\":%d,\"game_state\":%u,\"frames\":[", failed, dfsummary_finale_entry, frame,
		dfsummary_finale_score,
		dfsummary_finale_ranked_at == 0xffffffffu ? -1 : (int) dfsummary_finale_cursor,
		dfsummary_finale_ranked_at == 0xffffffffu ? -1 : (int) dfsummary_finale_cell,
		dfsummary_finale_game_over == 0xffffffffu ? -1 : (int) dfsummary_finale_game_over,
		dfsummary_finale_top_scores == 0xffffffffu ? -1 : (int) dfsummary_finale_top_scores,
		dfsummary_finale_menu == 0xffffffffu ? -1 : (int) dfsummary_finale_menu,
		MEMORY_mem[dfsummary_game_state & 0xffffu]);
	for (index = 0; index < dfsummary_frame_count; ++index)
		fprintf(dfsummary_file, "%s[%u,%u,%u]", index ? "," : "", dfsummary_frame_cmd[index],
			dfsummary_frame_sector[index], dfsummary_frame_at[index]);
	fprintf(dfsummary_file, "],\"table\":");
	dfsummary_hex(table, sizeof(table));
	fprintf(dfsummary_file, ",\"names\":");
	dfsummary_hex(&MEMORY_mem[dfsummary_names & 0xffffu], 30u);
	fprintf(dfsummary_file, "}\n");
	fflush(dfsummary_file);
	dfsummary_finale_open = 0;
}

static void dfsummary_finale_observe(unsigned pc, unsigned frame)
{
	if (pc == dfsummary_tx_done && dfsummary_frame_count < DFSUMMARY_MAX_FRAMES) {
		dfsummary_frame_cmd[dfsummary_frame_count] = MEMORY_mem[(dfsummary_frame_bytes + 1u) & 0xffffu];
		dfsummary_frame_sector[dfsummary_frame_count] =
			MEMORY_mem[(dfsummary_frame_bytes + 2u) & 0xffffu] |
			((unsigned) MEMORY_mem[(dfsummary_frame_bytes + 3u) & 0xffffu] << 8);
		dfsummary_frame_at[dfsummary_frame_count] = frame;
		++dfsummary_frame_count;
	}
	if ((pc == dfsummary_game_over || pc == dfsummary_main_menu) &&
		dfsummary_finale_ranked_at == 0xffffffffu) {
		dfsummary_finale_ranked_at = frame;
		dfsummary_finale_cursor = MEMORY_mem[dfsummary_cursor & 0xffffu];
		dfsummary_finale_cell = MEMORY_mem[dfsummary_cell & 0xffffu];
	}
	if (pc == dfsummary_game_over && dfsummary_finale_game_over == 0xffffffffu)
		dfsummary_finale_game_over = frame;
	if (pc == dfsummary_top_scores && dfsummary_finale_top_scores == 0xffffffffu)
		dfsummary_finale_top_scores = frame;
	if (pc == dfsummary_main_menu && dfsummary_finale_menu == 0xffffffffu)
		dfsummary_finale_menu = frame;
	if (pc == dfsummary_failure) {
		++dfsummary_failures;
		dfsummary_finale_close(frame, 1);
		return;
	}
	/* The menu is up once its entry (and its read) returned to the loop. */
	if (pc == dfsummary_frontend_loop && dfsummary_finale_menu != 0xffffffffu &&
		MEMORY_mem[dfsummary_game_state & 0xffffu] == 1u) {
		dfsummary_finale_close(frame, 0);
		if (dfsummary_end_session) {
			dftrace_write();
			fflush(NULL);
			exit(0);
		}
	}
}

static void dfsummary_observe(unsigned pc)
{
	unsigned frame = (unsigned) Atari800_nframes;
	unsigned slot;
	int resident;
	if (dfsummary_enabled < 0)
		dfsummary_init();
	if (!dfsummary_enabled)
		return;
	if (dfsummary_after_install) {
		if (pc == dftrace_pc_active)
			dfsummary_first_frame_start = dftrace_clock();
		if (pc == dftrace_pc_end && dfsummary_first_frame_start != 0u) {
			fprintf(dfsummary_file, "{\"kind\":\"first-frame\",\"failed\":0,"
				"\"level\":%u,\"pending\":%u,\"dma\":%u,\"l2_valid\":%u,\"cycles\":%llu}\n",
				MEMORY_mem[0xA603u], MEMORY_mem[dfsummary_campaign_next], ANTIC_DMACTL,
				MEMORY_mem[0x86B3u], (unsigned long long)(dftrace_clock() - dfsummary_first_frame_start));
			dftrace_write();
			fflush(NULL);
			exit(0);
		}
	}
	/* The checked death engine bypasses the fighter's frame-end hook. Observe
	 * actual transition PCs; never infer defeat merely from a summary. */
	{
		const char *stage = NULL;
		if (dftrace_active && dfsummary_defeat_pc && pc == dfsummary_defeat_pc &&
			dfsummary_boss_flag && MEMORY_mem[dfsummary_boss_flag] &&
			MEMORY_mem[dfsummary_defeat_phase] == 2u && !dfsummary_death_stage) {
			stage = "defeat"; dfsummary_death_stage = 1u;
			/* This real boundary replaces the ordinary boss DLI with the
			 * checked death strobe/read. Its dedicated observer owns that phase. */
			dftrace_dli_integrity_enabled = 0;
			dftrace_dli_integrity_complete_frame_seen = 0;
			dftrace_row_switch_phase0 = dftrace_row_switch_phase1 = 0;
		} else if (dfsummary_death_stage == 1u && dfsummary_death_engine && pc == dfsummary_death_engine) {
			stage = "engine"; dfsummary_death_stage = 2u;
		} else if (dfsummary_death_stage == 2u && dfsummary_death_handoff && pc == dfsummary_death_handoff) {
			stage = "handoff"; dfsummary_death_stage = 3u;
		}
		if (stage) {
			fprintf(dfsummary_file, "{\"kind\":\"boss-transition\",\"stage\":\"%s\",\"failed\":0,"
				"\"host_frame\":%u,\"trace_frame\":%u,\"active_gameplay_frame\":%u,\"fight_clock\":%u,\"phase\":%u}\n",
				stage, frame, dftrace_count, dftrace_current.active_gameplay_frame,
				MEMORY_mem[0x4ff8u] | ((unsigned)MEMORY_mem[0x4ff9u] << 8),
				strcmp(stage,"defeat") == 0 ? MEMORY_mem[dfsummary_defeat_phase] : 0u);
			fflush(dfsummary_file);
		}
	}
	/* The observer's own counters, every instruction. */
	for (slot = 0; slot < 4u; ++slot)
		if (dfsummary_score_pc[slot] != 0u && pc == dfsummary_score_pc[slot])
			++dfsummary_kills;
	if (dfsummary_score_boss != 0u && pc == dfsummary_score_boss &&
		dfsummary_boss_flag != 0u && MEMORY_mem[dfsummary_boss_flag] != 0u)
		++dfsummary_kills;
	for (slot = 0; slot < 5u; ++slot) {
		UBYTE active = MEMORY_mem[(dfsummary_projectile_active + slot) & 0xffffu];
		unsigned now = MEMORY_mem[dfsummary_frame_counter & 0xffffu];
		if (dfsummary_slots[slot] == 0u && active != 0u) {
			++dfsummary_shots;
			dfsummary_slot_frame[slot] = now;
			dfsummary_slot_scanned[slot] = 0u;
		}
		/* Only a same-iteration retirement BEFORE the real stats boundary
		 * cancels the allocation. B1 adds solid retirement after that scan;
		 * the existing guest scan has already counted such a fired shot. */
		else if (dfsummary_slots[slot] != 0u && active == 0u &&
			dfsummary_slot_frame[slot] == now) {
            if (!dfsummary_slot_scanned[slot]) ++dfsummary_cancelled;
            if (getenv("DFSUMMARY_PROJECTILE_EDGES") != NULL) {
                if (!dfsummary_projectile_edges) dfsummary_projectile_edges=fopen(getenv("DFSUMMARY_PROJECTILE_EDGES"),"w");
                if (!dfsummary_projectile_edges) exit(2);
                fprintf(dfsummary_projectile_edges,"{\"host\":%u,\"iteration\":%u,\"pc\":%u,\"slot\":%u,\"afterStatsScan\":%u}\n",
                    frame,now,pc,slot,dfsummary_slot_scanned[slot]);
                fflush(dfsummary_projectile_edges);
            }
        }
		dfsummary_slots[slot] = active;
	}
	if (pc == dfsummary_stats_scan) {
        for (slot=0u;slot<5u;slot++) if (dfsummary_slots[slot] != 0u &&
            dfsummary_slot_frame[slot] == MEMORY_mem[dfsummary_frame_counter & 0xffffu])
            dfsummary_slot_scanned[slot]=1u;
		dfsummary_scan_shots = dfsummary_shots;
		dfsummary_scan_cancelled = dfsummary_cancelled;
	}
	/* The module's own addresses count only once the reader has read it in:
	 * before that, $0500-$06FF is the boot splash's code. */
	resident = MEMORY_mem[dfsummary_resident_flag & 0xffffu] != 0u;
	if (resident && (pc == dfsummary_start_entry || pc == dfsummary_end_entry)) {
		unsigned index;
		if (dfsummary_open && dfsummary_kind && pc == dfsummary_start_entry) {
			dfsummary_close(frame, 0);
			/* The defeated boss tail-jumped out of its last iteration.
			 * Discard that unfinished iteration before the new DMA-on frame. */
			dftrace_active = 0;
		}
		dfsummary_open = 1;
		dfsummary_target = MEMORY_mem[dfsummary_campaign_next];
		dfsummary_entering_score = MEMORY_mem[dfsummary_entering_score_lo] |
			((unsigned) MEMORY_mem[dfsummary_entering_score_hi] << 8) |
			((unsigned) MEMORY_mem[dfsummary_entering_score_top] << 16);
		dfsummary_deaths = MEMORY_mem[dfsummary_death_counter];
		dfsummary_kind = pc == dfsummary_end_entry;
		dfsummary_entry_frame = frame;
		dfsummary_display_frame = dfsummary_ready_frame = dfsummary_loaded_frame = 0xffffffffu;
		dfsummary_ticks = dfsummary_tick_frames = 0u;
		dfsummary_last_tick_frame = 0xffffffffu;
		dfsummary_frame_count = 0u;
		for (index = 0; index < 10u; ++index)
			dfsummary_stats[index] = MEMORY_mem[0xacu + index];
		dfsummary_stats[10] = MEMORY_mem[0x4ff8u] | ((unsigned) MEMORY_mem[0x4ff9u] << 8);
		dfsummary_stats[11] = MEMORY_mem[dfsummary_score_lo] |
			((unsigned) MEMORY_mem[dfsummary_score_lo + 1u] << 8) |
			((unsigned) MEMORY_mem[dftrace_score_top] << 16);
		dfsummary_entry_kills = dfsummary_kills;
		dfsummary_entry_shots = dfsummary_kind ? dfsummary_scan_shots : dfsummary_shots;
		dfsummary_entry_cancelled = dfsummary_kind ? dfsummary_scan_cancelled : dfsummary_cancelled;
		memset(dfsummary_first_screen, 0, sizeof(dfsummary_first_screen));
		memcpy(dfsummary_entry_screen, &MEMORY_mem[0x4000u], sizeof(dfsummary_entry_screen));
		dfsummary_entry_dlist = ANTIC_dlist;
		dfsummary_entry_dma = ANTIC_DMACTL;
		dfsummary_entry_colpf1 = GTIA_COLPF1;
		dfsummary_entry_colpf2 = GTIA_COLPF2;
		dfsummary_entry_colbk = GTIA_COLBK;
		dfsummary_entry_chbase = ANTIC_CHBASE;
		if (dfsummary_kind == 0u) {
			/* A new game: the observer's counters start with it. */
			dfsummary_kills = dfsummary_shots = dfsummary_cancelled = 0u;
			dfsummary_death_stage = 0u;
			dfsummary_scan_shots = dfsummary_scan_cancelled = 0u;
		}
	}
	/* VS65-39: FIRE on the campaign's final summary reaches campaign_finale
	 * (src/hybrid/campaign.s); the summary's record ends there. */
	if (dfsummary_finale != 0u && pc == dfsummary_finale && dfsummary_open &&
		dfsummary_kind == 1u && dfsummary_target == 0xffu) {
		dfsummary_close(frame, 0);
		dfsummary_finale_open = 1;
		dfsummary_finale_entry = frame;
		dfsummary_finale_score = MEMORY_mem[dfsummary_score_lo & 0xffffu] |
			((unsigned) MEMORY_mem[(dfsummary_score_lo + 1u) & 0xffffu] << 8) |
			((unsigned) MEMORY_mem[dftrace_score_top] << 16);
		dfsummary_finale_ranked_at = dfsummary_finale_game_over = 0xffffffffu;
		dfsummary_finale_top_scores = dfsummary_finale_menu = 0xffffffffu;
		dfsummary_frame_count = 0u;
		return;
	}
	if (dfsummary_finale_open) {
		dfsummary_finale_observe(pc, frame);
		return;
	}
	if (!dfsummary_open)
		return;
	/* Owner review of M5a-S2, item 1: the first displayed frame is dated by the
	 * scanline the summary's list goes on at, checked every instruction - not
	 * by the next host-frame boundary, which put a list switched on at
	 * scanline ~3 one frame late. ANTIC starts a list at scanline 8 (antic.c:
	 * eight blank lines, then the list), so a list on before 8 shows this
	 * frame. The screen is the one ANTIC is about to show. */
	if (dfsummary_display_frame == 0xffffffffu && (ANTIC_DMACTL & 0x20u) != 0u &&
		ANTIC_dlist >= dfsummary_dlist && ANTIC_dlist < dfsummary_dlist_end) {
		dfsummary_display_frame = ANTIC_ypos < 8 ? frame : frame + 1u;
		memcpy(dfsummary_first_screen, &MEMORY_mem[0x4000u], sizeof(dfsummary_first_screen));
	}
	if (pc == dfsummary_tick && dfsummary_display_frame != 0xffffffffu) {
		++dfsummary_ticks;
		if (frame != dfsummary_last_tick_frame) {
			++dfsummary_tick_frames;
			dfsummary_last_tick_frame = frame;
		}
	}
	if (pc == dfsummary_tx_done && dfsummary_frame_count < DFSUMMARY_MAX_FRAMES) {
		dfsummary_frame_cmd[dfsummary_frame_count] = MEMORY_mem[(dfsummary_frame_bytes + 1u) & 0xffffu];
		dfsummary_frame_sector[dfsummary_frame_count] =
			MEMORY_mem[(dfsummary_frame_bytes + 2u) & 0xffffu] |
			((unsigned) MEMORY_mem[(dfsummary_frame_bytes + 3u) & 0xffffu] << 8);
		dfsummary_frame_at[dfsummary_frame_count] = frame;
		++dfsummary_frame_count;
	}
	if (resident && pc == dfsummary_level_loaded && dfsummary_loaded_frame == 0xffffffffu)
		dfsummary_loaded_frame = frame;
	if (resident && (pc == dfsummary_fire_release || pc == dfsummary_fire_press)) {
		if (dfsummary_ready_frame == 0xffffffffu)
			dfsummary_ready_frame = frame;
		GTIA_TRIG[0] = (UBYTE) (((frame >> 2) & 1u) ? 0u : 1u);
	}
	if (pc == dfsummary_failure) {
		++dfsummary_failures;
		dfsummary_close(frame, 1);
		return;
	}
	if (pc == (dfsummary_kind == 0u ? dfsummary_exit_start : dfsummary_exit_end)) {
		int ended = dfsummary_kind == 1u || dfsummary_target != 0u;
		if (!dfsummary_kind && dfsummary_target)
			dfsummary_ready_frame = frame;  /* continued load skips a second FIRE wait */
		dfsummary_close(frame, 0);
		if (ended && dfsummary_end_session) {
			if (!dfsummary_kind) {
				dfsummary_after_install = 1;
				return;
			}
			dftrace_write();
			fflush(NULL);
			exit(0);
		}
	}
}

static unsigned dfboot_env_u(const char *name)
{
	const char *value = getenv(name);
	char *end;
	unsigned long parsed;
	if (value == NULL || *value == '\0') {
		fprintf(stderr, "voidstrike65 boot smoke: missing %s\n", name);
		exit(2);
	}
	parsed = strtoul(value, &end, 0);
	if (*end != '\0' || parsed > 0xffffu) {
		fprintf(stderr, "voidstrike65 boot smoke: invalid %s=%s\n", name, value);
		exit(2);
	}
	return (unsigned) parsed;
}

static unsigned dfboot_word(unsigned address)
{
	return MEMORY_mem[address] | ((unsigned) MEMORY_mem[address + 1u] << 8);
}

static unsigned dfboot_checksum(unsigned address, unsigned length)
{
	unsigned index;
	unsigned value = 0;
	for (index = 0; index < length; ++index)
		value = value * 33u + MEMORY_mem[(address + index) & 0xffffu];
	return value;
}

/* boot-loading-blank-screen (2026-10-01): from power-on, and from the first
 * frame drawn after a RESET (window 1), until the splash turns its display on
 * after `start`, a drawn frame may show at most one 8x8 cell (the OS cursor of
 * the clean -nobasic boot) outside its two most frequent colours. */
typedef struct { unsigned from, frames, dirty, first_dirty, worst, start; } DFBootBlank;
static DFBootBlank dfboot_blank[2] = {{1u, 0u, 0u, 0u, 0u, 0xffffffffu}};
static unsigned dfboot_blank_phase, dfboot_blank_closed, dfboot_reset_frame;
int voidstrike65_warmstart_request; /* the prepared atari.c reads it */

static void dfboot_blank_observe(unsigned frame)
{
	DFBootBlank *w = &dfboot_blank[dfboot_blank_phase];
	unsigned counts[256] = {0}, first = 0u, second, stray = 0u, i;
	int x, y;
	char name[FILENAME_MAX];
	if (dfboot_blank_closed || frame < w->from)
		return;
	if ((dfboot_blank_closed = w->start != 0xffffffffu && ANTIC_DMACTL != 0u))
		return;
	for (y = Screen_visible_y1; y < Screen_visible_y2; ++y)
		for (x = Screen_visible_x1; x < Screen_visible_x2; ++x)
			++counts[((const UBYTE *) Screen_atari)[(size_t) y * Screen_WIDTH + x]];
	for (i = 0u; i < 256u; ++i) if (counts[i] > counts[first]) first = i;
	for (second = first == 0u, i = 0u; i < 256u; ++i)
		if (i != first && counts[i] > counts[second]) second = i;
	for (i = 0u; i < 256u; ++i) if (i != first && i != second) stray += counts[i];
	++w->frames;
	w->worst = stray > w->worst ? stray : w->worst;
	if (stray > 64u && w->dirty++ == 0u) {
		w->first_dirty = frame - 1u;
		snprintf(name, sizeof(name), "%s-dirty%u-frame%04u.png",
			dfboot_screenshot_prefix, dfboot_blank_phase, frame - 1u);
		dftrace_save_screenshot(name, 0);
	}
}

static int dfboot_target_frame(unsigned frame)
{
	if (dfboot_seen_loader != 0xffffffffu &&
		(frame == dfboot_seen_loader + DFBOOT_LOADER_OBSERVE_OFFSET ||
		frame == dfboot_seen_loader + DFBOOT_LOADER_OBSERVE_OFFSET +
			DFBOOT_LOADER_OBSERVE_SPAN))
		return 1;
	return frame == 1u ||
		frame == DFBOOT_MENU_FRAME || frame == DFBOOT_GAMEPLAY_FRAME;
}

static void dfboot_capture(unsigned frame, unsigned pc)
{
	DFBootSnapshot *snapshot;
	unsigned index_window;
	char screenshot[FILENAME_MAX];
	if (dfboot_snapshots_count >= 5u) {
		fprintf(stderr, "voidstrike65 boot smoke: too many target frames\n");
		exit(2);
	}
	snapshot = &dfboot_snapshots[dfboot_snapshots_count++];
	memset(snapshot, 0, sizeof(*snapshot));
	snapshot->frame = frame;
	snapshot->pc = pc;
	snapshot->scanline = ANTIC_ypos;
	snapshot->cycle = ANTIC_XPOS;
	snapshot->loader_timer = MEMORY_mem[dfboot_loader_timer];
	snapshot->game_state = MEMORY_mem[dfboot_game_state];
	snapshot->dlist = ANTIC_dlist;
	snapshot->charset_address = (unsigned) ANTIC_CHBASE << 8;
	snapshot->pm_base = (unsigned) ANTIC_PMBASE << 8;
	snapshot->dma_ctl = ANTIC_DMACTL;
	snapshot->nmi_en = ANTIC_NMIEN;
	snapshot->vdslst = dfboot_word(0x0200u);
	snapshot->sdlst = dfboot_word(0x0230u);
	snapshot->memtop = dfboot_word(0x02e5u);
	snapshot->ramtop = MEMORY_mem[0x006au];
	snapshot->runad = dfboot_word(0x02e0u);
	snapshot->initad = dfboot_word(0x02e2u);
	snapshot->dosvec = dfboot_word(0x000au);
	snapshot->screen_checksum = dfboot_checksum(0x4000u, 0x0400u);
	snapshot->frontend_dlist_checksum = dfboot_checksum(dfboot_main_menu_dlist,
		dfboot_frontend_dlist_end - dfboot_main_menu_dlist);
	snapshot->loader_dli_count = dfboot_loader_dli_count;
	for (index_window = 0; index_window < 16u; ++index_window)
		snapshot->window[index_window] =
			MEMORY_mem[(dfboot_window_address + index_window) & 0xffffu];
	for (index_window = 0; index_window < 8u; ++index_window)
		snapshot->level_header[index_window] =
			MEMORY_mem[(dfboot_level_address + index_window) & 0xffffu];
	snapshot->level_checksum = dfboot_checksum(dfboot_level_address, dfboot_level_bytes);
    snapshot->l2_checksum = dfboot_checksum(0x1900u,0x700u);
	snapshot->slot_checksum = dfboot_checksum(dfboot_slot_address, dfboot_slot_bytes);
	snapshot->table_checksum = dfboot_checksum(dfboot_table_address, dfboot_table_bytes);
	snapshot->splash_checksum =
		dfboot_checksum(dfboot_splash_code_address, dfboot_splash_code_bytes);
	snapshot->portb = PIA_PORTB;
	if (dfboot_screenshot_prefix != NULL && *dfboot_screenshot_prefix != '\0') {
		snprintf(screenshot, sizeof(screenshot), "%s-frame%03u.png",
			dfboot_screenshot_prefix, frame);
		if (!dftrace_save_screenshot(screenshot, 0)) {
			fprintf(stderr, "voidstrike65 boot smoke: screenshot failed: %s\n", screenshot);
			exit(2);
		}
	}
}

static void dfboot_write(void)
{
	unsigned index;
	fprintf(dfboot_file,
		"{\n  \"artifact\": \"%s\",\n  \"cold_ram_fill\": %u,\n  \"snapshots\": [\n",
		dfboot_artifact, dfboot_fill);
	for (index = 0; index < dfboot_snapshots_count; ++index) {
		DFBootSnapshot *snapshot = &dfboot_snapshots[index];
		fprintf(dfboot_file,
			"    {\"frame\":%u,\"pc\":%u,\"scanline\":%d,\"cycle\":%d,"
			"\"loader_timer\":%u,\"game_state\":%u,\"dlist\":%u,"
			"\"charset_address\":%u,\"pm_base\":%u,\"dma_ctl\":%u,"
			"\"nmi_en\":%u,\"vdslst\":%u,\"sdlst\":%u,\"memtop\":%u,"
			"\"ramtop\":%u,\"runad\":%u,\"initad\":%u,"
			"\"dosvec\":%u,\"screen_checksum\":%u,"
			"\"frontend_dlist_checksum\":%u,\"loader_dli_count\":%u,"
			"\"portb\":%u,\"window\":\"%02x%02x%02x%02x%02x%02x%02x%02x"
			"%02x%02x%02x%02x%02x%02x%02x%02x\","
			"\"level_header\":\"%02x%02x%02x%02x%02x%02x%02x%02x\","
			"\"level_checksum\":%u,\"slot_checksum\":%u,\"table_checksum\":%u,"
			"\"splash_checksum\":%u,\"l2_checksum\":%u}%s\n",
			snapshot->frame, snapshot->pc, snapshot->scanline, snapshot->cycle,
			snapshot->loader_timer, snapshot->game_state, snapshot->dlist,
			snapshot->charset_address, snapshot->pm_base, snapshot->dma_ctl,
			snapshot->nmi_en, snapshot->vdslst, snapshot->sdlst, snapshot->memtop,
			snapshot->ramtop, snapshot->runad, snapshot->initad,
			snapshot->dosvec, snapshot->screen_checksum,
			snapshot->frontend_dlist_checksum, snapshot->loader_dli_count,
			snapshot->portb,
			snapshot->window[0], snapshot->window[1], snapshot->window[2],
			snapshot->window[3], snapshot->window[4], snapshot->window[5],
			snapshot->window[6], snapshot->window[7], snapshot->window[8],
			snapshot->window[9], snapshot->window[10], snapshot->window[11],
			snapshot->window[12], snapshot->window[13], snapshot->window[14],
			snapshot->window[15],
			snapshot->level_header[0], snapshot->level_header[1],
			snapshot->level_header[2], snapshot->level_header[3],
			snapshot->level_header[4], snapshot->level_header[5],
			snapshot->level_header[6], snapshot->level_header[7],
			snapshot->level_checksum, snapshot->slot_checksum, snapshot->table_checksum,
			snapshot->splash_checksum, snapshot->l2_checksum,
			index + 1u == dfboot_snapshots_count ? "" : ",");
	}
	fprintf(dfboot_file,
		"  ],\n  \"sio\": {\"command_frames\":%u,\"wire_retries\":%u,"
		"\"level_load_begin\":%d,\"level_load_end\":%d},\n",
		dfboot_sio_command_frames, dfboot_sio_wire_retries,
		dfboot_level_load_begin == 0xffffffffu ? -1 : (int) dfboot_level_load_begin,
		dfboot_level_load_end == 0xffffffffu ? -1 : (int) dfboot_level_load_end);
	fprintf(dfboot_file,
		"  \"stage2\": {\"runs\":%u,\"siov_reads\":%u,\"siov_reads_armed\":%u,"
		"\"error_frame\":%d},\n",
		dfboot_stage2_runs, dfboot_stage2_siov_reads, dfboot_stage2_siov_reads_armed,
		dfboot_stage2_error_frame == 0xffffffffu ? -1 : (int) dfboot_stage2_error_frame);
	fprintf(dfboot_file,
		"  \"overlay\": {\"forced\":%d,\"read_begin\":%d,\"read_end\":%d,"
		"\"command_frames\":%u},\n", dfoverlay_forced,
		dfboot_overlay_read_begin == 0xffffffffu ? -1 : (int) dfboot_overlay_read_begin,
		dfboot_overlay_read_end == 0xffffffffu ? -1 : (int) dfboot_overlay_read_end,
		dfboot_overlay_command_frames);
	fprintf(dfboot_file, "  \"splash\": {\"address\":%u,\"bytes\":%u,"
		"\"code_address\":%u,\"code_bytes\":%u,"
		"\"checksum_at_start\":%u,\"teardown_audc1\":%d,"
		"\"first_frontend_audc1\":%d,\"dli\": [",
		dfboot_splash_address, dfboot_splash_bytes,
		dfboot_splash_code_address, dfboot_splash_code_bytes,
		dfboot_splash_checksum_start,
		dfboot_teardown_audc1 == 0xffffffffu ? -1 : (int) dfboot_teardown_audc1,
		dfboot_first_frontend_audc1 == 0xffffffffu ? -1 :
			(int) dfboot_first_frontend_audc1);
	for (index = 0; index < dfboot_splash_dli_count; ++index) {
		DFBootSplashDli *entry = &dfboot_splash_dli[index];
		fprintf(dfboot_file, "%s[%u,%d,%u,%u,%u,%u,%u]", index == 0u ? "" : ",",
			entry->frame, entry->scanline, entry->audf1, entry->audc1,
			entry->colpf1, entry->colpf2, entry->colbk);
	}
	fprintf(dfboot_file, "]},\n  \"blank_windows\": [");
	for (index = 0; index <= dfboot_blank_phase; ++index)
		fprintf(dfboot_file, "%s{\"from\":%u,\"frames\":%u,\"dirty_frames\":%u,"
			"\"first_dirty\":%d,\"worst_stray_pixels\":%u,\"start\":%d}",
			index == 0u ? "" : ",", dfboot_blank[index].from, dfboot_blank[index].frames,
			dfboot_blank[index].dirty, dfboot_blank[index].dirty == 0u ? -1 :
			(int) dfboot_blank[index].first_dirty, dfboot_blank[index].worst,
			(int) dfboot_blank[index].start);
	fprintf(dfboot_file, "],\n  \"reset_frame\": %d,\n  \"blank_closed\": %u,\n",
		dfboot_blank_phase == 0u ? -1 : (int) dfboot_reset_frame, dfboot_blank_closed);
	fprintf(dfboot_file,
		"  \"milestones\": {\"start\":%u,\"loader\":%u,\"menu\":%u,"
		"\"frontend_poll\":%u,\"gameplay_init\":%u,\"main_loop\":%u}\n}\n",
		dfboot_seen_start, dfboot_seen_loader, dfboot_seen_menu,
		dfboot_seen_frontend, dfboot_seen_gameplay, dfboot_seen_main);
	if (fclose(dfboot_file) != 0) {
		perror("voidstrike65 boot smoke close");
		exit(2);
	}
}

static void dfboot_init(void)
{
	unsigned address;
	dfboot_artifact = getenv("DFBOOT_ARTIFACT");
	dfboot_screenshot_prefix = getenv("DFBOOT_SCREENSHOT_PREFIX");
	if (dfboot_artifact == NULL || *dfboot_artifact == '\0') {
		fprintf(stderr, "voidstrike65 boot smoke: missing DFBOOT_ARTIFACT\n");
		exit(2);
	}
	dfboot_file = fopen(getenv("DFBOOT_OUTPUT"), "w");
	if (dfboot_file == NULL) {
		perror("voidstrike65 boot smoke output");
		exit(2);
	}
	dfboot_fill = dfboot_env_u("DFBOOT_RAM_FILL");
	if (dfboot_fill > 0xffu) {
		fprintf(stderr, "voidstrike65 boot smoke: RAM fill exceeds one byte\n");
		exit(2);
	}
	for (address = 0x8000u; address < 0xa000u; ++address)
		MEMORY_mem[address] = (UBYTE) dfboot_fill;
	dfboot_pc_start = dfboot_env_u("DFBOOT_PC_START");
	dfboot_pc_loader = dfboot_env_u("DFBOOT_PC_LOADER");
	dfboot_pc_menu = dfboot_env_u("DFBOOT_PC_MENU");
	dfboot_pc_frontend = dfboot_env_u("DFBOOT_PC_FRONTEND");
	dfboot_pc_gameplay = dfboot_env_u("DFBOOT_PC_GAMEPLAY");
	dfboot_pc_main = dfboot_env_u("DFBOOT_PC_MAIN");
	dfboot_loader_timer = dfboot_env_u("DFBOOT_LOADER_TIMER");
	dfboot_splash_address = dfboot_env_u("DFBOOT_SPLASH_ADDRESS");
	dfboot_splash_bytes = dfboot_env_u("DFBOOT_SPLASH_BYTES");
	dfboot_splash_code_address = dfboot_env_u("DFBOOT_SPLASH_CODE_ADDRESS");
	dfboot_splash_code_bytes = dfboot_env_u("DFBOOT_SPLASH_CODE_BYTES");
	dfboot_game_state = dfboot_env_u("DFBOOT_GAME_STATE");
	dfboot_main_menu_dlist = dfboot_env_u("DFBOOT_MAIN_MENU_DLIST");
	dfboot_frontend_dlist_end = dfboot_env_u("DFBOOT_FRONTEND_DLIST_END");
	dfboot_window_address = dfboot_env_u("DFBOOT_WINDOW_ADDRESS");
	dfboot_level_address = dfboot_env_u("DFBOOT_LEVEL_ADDRESS");
	dfboot_level_bytes = dfboot_env_u("DFBOOT_LEVEL_BYTES");
	dfboot_pc_sio_frame = dfboot_env_u("DFBOOT_PC_SIO_FRAME");
	dfboot_pc_sio_retry = dfboot_env_u("DFBOOT_PC_SIO_RETRY");
	dfboot_pc_level_load = dfboot_env_u("DFBOOT_PC_LEVEL_LOAD");
	dfboot_slot_address = dfboot_env_u("DFBOOT_SLOT_ADDRESS");
	dfboot_slot_bytes = dfboot_env_u("DFBOOT_SLOT_BYTES");
	dfboot_table_address = dfboot_env_u("DFBOOT_TABLE_ADDRESS");
	dfboot_table_bytes = dfboot_env_u("DFBOOT_TABLE_BYTES");
	dfboot_pc_overlay_read = dfboot_env_u("DFBOOT_PC_OVERLAY_READ");
	dfboot_pc_run_read = dfboot_env_u("DFBOOT_PC_RUN_READ");
	dfboot_pc_level_loaded = dfboot_env_u("DFBOOT_PC_LEVEL_LOADED");
	dfboot_pc_stage2_entry = dfboot_env_u("DFBOOT_PC_STAGE2_ENTRY");
	dfboot_pc_boot_entry = dfboot_env_u("DFBOOT_PC_BOOT_ENTRY");
	dfboot_pc_stage2_error = dfboot_env_u("DFBOOT_PC_STAGE2_ERROR");
	/* Host decoration drawn into the frame buffer, not Atari output. */
	Screen_show_disk_led = FALSE;
	dfboot_initialised = 1;
}

static void dfboot_observe(unsigned pc, unsigned a_register, unsigned x_register,
	unsigned y_register, unsigned s_register)
{
	unsigned frame;
	unsigned fire_start;
	unsigned trace_index;
	if (!dfboot_initialised)
		dfboot_init();
	frame = (unsigned) Atari800_nframes;
	dfboot_trace_pc[dfboot_trace_head & 63u] = pc;
	dfboot_trace_a[dfboot_trace_head & 63u] = a_register;
	dfboot_trace_x[dfboot_trace_head & 63u] = x_register;
	dfboot_trace_y[dfboot_trace_head & 63u] = y_register;
	dfboot_trace_s[dfboot_trace_head & 63u] = s_register;
	++dfboot_trace_head;
	/* Roadmap 4.3 SIO counters. One hit at begin_receive is one command frame
	 * that reached the wire; one hit at settle is one wire-class retry. The
	 * load window is the reader's own entry to the frame gameplay starts. */
	dfoverlay_force_observe("DFBOOT_FORCE_OVERLAY_RESTORE", pc);
	if (pc == dfboot_pc_overlay_read && dfboot_overlay_read_begin == 0xffffffffu)
		dfboot_overlay_read_begin = frame;
	/* M5a-S2: the restore is followed by the save record's read and then the
	 * level; either closes the window. */
	if ((pc == dfboot_pc_level_load || pc == dfboot_pc_run_read) &&
		dfboot_overlay_read_begin != 0xffffffffu && dfboot_overlay_read_begin != frame &&
		dfboot_overlay_read_end == 0xffffffffu)
		dfboot_overlay_read_end = frame;
	if (pc == dfboot_pc_sio_frame && dfboot_overlay_read_begin != 0xffffffffu &&
		dfboot_overlay_read_end == 0xffffffffu)
		++dfboot_overlay_command_frames;
	if (pc == dfboot_pc_sio_frame)
		++dfboot_sio_command_frames;
	if (pc == dfboot_pc_sio_retry)
		++dfboot_sio_wire_retries;
	if (pc == dfboot_pc_level_load && dfboot_level_load_begin == 0xffffffffu)
		dfboot_level_load_begin = frame;
	if (frame > 500u && MEMORY_mem[pc] == 0x00u) {
		fprintf(stderr, "voidstrike65 boot smoke: unexpected BRK frame=%u pc=$%04x "
			"state=%u glue=%02x,%02x,%02x,%02x,%02x,%02x,%02x,%02x\n", frame, pc,
			MEMORY_mem[dfboot_game_state], MEMORY_mem[0x4fe8u], MEMORY_mem[0x4febu],
			MEMORY_mem[0x4feeu], MEMORY_mem[0x4ff1u], MEMORY_mem[0x4ff3u],
			MEMORY_mem[0x4ff6u], MEMORY_mem[0x4ff8u], MEMORY_mem[0x4ff9u]);
		fprintf(stderr, "last instructions (oldest first):\n");
		for (trace_index = 0u; trace_index < 64u; ++trace_index) {
			unsigned slot = (dfboot_trace_head + trace_index) & 63u;
			fprintf(stderr, "$%04x op=%02x a=%02x x=%02x y=%02x s=%02x\n",
				dfboot_trace_pc[slot], MEMORY_mem[dfboot_trace_pc[slot]],
				dfboot_trace_a[slot], dfboot_trace_x[slot], dfboot_trace_y[slot],
				dfboot_trace_s[slot]);
		}
		fprintf(stderr, "stack $01f0-$01ff:");
		for (trace_index = 0u; trace_index < 16u; ++trace_index)
			fprintf(stderr, " %02x", MEMORY_mem[0x01f0u + trace_index]);
		fprintf(stderr, "\nextension $8d8e-$8d9d:");
		for (trace_index = 0u; trace_index < 16u; ++trace_index)
			fprintf(stderr, " %02x", MEMORY_mem[0x8d8eu + trace_index]);
		fprintf(stderr, "\n");
		exit(98);
	}
	if (frame != dfboot_instruction_frame) {
		dfboot_instruction_frame = frame;
		dfboot_same_frame_instructions = 0u;
	}
	else if (++dfboot_same_frame_instructions == 20000000u) {
		fprintf(stderr, "voidstrike65 boot smoke: stalled at frame %u pc=$%04x state=%u "
			"module=%02x,%02x,%02x,%02x\n", frame, pc,
			MEMORY_mem[dfboot_game_state], MEMORY_mem[0x8ebeu], MEMORY_mem[0x8ebfu],
			MEMORY_mem[0x8e63u], MEMORY_mem[0x8e64u]);
		exit(2);
	}
	/* Armed only by boot_entry's `jsr`: after the takeover both addresses
	 * are resident code. */
	if (pc == dfboot_pc_stage2_entry && !dfboot_stage2_live &&
		dfboot_trace_pc[(dfboot_trace_head - 2u) & 63u] == dfboot_pc_boot_entry) {
		dfboot_stage2_live = 1;
		++dfboot_stage2_runs;
	}
	if (dfboot_stage2_live) {
		if (pc == 0xe459u && MEMORY_mem[0x0302u] == 0x52u) {
			++dfboot_stage2_siov_reads;
			if ((MEMORY_mem[0x0303u] & 0xc0u) == 0x40u)
				++dfboot_stage2_siov_reads_armed;
		}
		if (pc == dfboot_pc_stage2_error && dfboot_stage2_error_frame == 0xffffffffu) {
			/* The halt never returns: report it now, by name. */
			dfboot_stage2_error_frame = frame;
			dfboot_write();
			fflush(NULL);
			exit(0);
		}
		if (pc == dfboot_pc_start)
			dfboot_stage2_live = 0;
	}
	if (pc == dfboot_pc_start && dfboot_blank[dfboot_blank_phase].start == 0xffffffffu)
		dfboot_blank[dfboot_blank_phase].start = frame;
	/* After the RESET only the blank window is observed: the reboot re-runs
	 * the OS and the splash, whose PCs and DLIs would pollute the counters. */
	if (dfboot_blank_phase == 1u) {
		if (frame != dfboot_last_frame) {
			dfboot_last_frame = frame;
			dfboot_blank_observe(frame);
			if (dfboot_blank_closed || frame > dfboot_reset_frame + DFBOOT_GAMEPLAY_FRAME) {
				dfboot_write();
				exit(0);
			}
		}
		return;
	}
	if (MEMORY_mem[dfboot_game_state] == 0u && pc == dfboot_word(0x0200u)) {
		++dfboot_loader_dli_count;
		if (dfboot_splash_dli_count < DFBOOT_SPLASH_DLI_LOG) {
			DFBootSplashDli *entry = &dfboot_splash_dli[dfboot_splash_dli_count++];
			entry->frame = frame;
			entry->scanline = ANTIC_ypos;
			entry->audf1 = POKEY_AUDF[0];
			entry->audc1 = POKEY_AUDC[0];
			entry->colpf1 = GTIA_COLPF1;
			entry->colpf2 = GTIA_COLPF2;
			entry->colbk = GTIA_COLBK;
		}
	}
	if (dfboot_seen_loader != 0xffffffffu && dfboot_teardown_audc1 == 0xffffffffu &&
		MEMORY_mem[dfboot_game_state] == 0u && ANTIC_DMACTL == 0u)
		dfboot_teardown_audc1 = POKEY_AUDC[0];
	if (pc == dfboot_pc_start && dfboot_seen_start == 0xffffffffu) {
		dfboot_seen_start = frame;
		dfboot_splash_checksum_start =
			dfboot_checksum(dfboot_splash_address, dfboot_splash_bytes);
	}
	if (pc == dfboot_pc_loader && dfboot_seen_loader == 0xffffffffu)
		dfboot_seen_loader = frame;
	if (pc == dfboot_pc_menu && dfboot_seen_menu == 0xffffffffu &&
		dfboot_seen_loader != 0xffffffffu && MEMORY_mem[dfboot_loader_timer] == 0u)
		dfboot_seen_menu = frame;
	if (pc == dfboot_pc_frontend && dfboot_seen_frontend == 0xffffffffu &&
		MEMORY_mem[dfboot_game_state] == 1u) {
		dfboot_seen_frontend = frame;
		/* The splash teardown clears AUDC1 before it blanks the display, so
		 * the deck must already be silent on the first frontend frame. */
		dfboot_first_frontend_audc1 = POKEY_AUDC[0];
	}
	/* L1 moved start_gameplay into stage 2's transient address range. A PC
	 * match while that overlay is live is not a gameplay entry. Keep the
	 * handoff assertion strict and admit milestones only in their phase. */
	if (pc == dfboot_pc_gameplay && dfboot_seen_gameplay == 0xffffffffu &&
		!dfboot_stage2_live && dfboot_seen_frontend != 0xffffffffu)
		dfboot_seen_gameplay = frame;
	/* M5a-S2: the level read closes when its last sector has landed and the
	 * summary resumes - not at gameplay, which now waits for the 3-second
	 * minimum and FIRE. */
	/* Only after the read began: the label lies in the summary module at
	 * $0500, which is the boot splash's RAM while the splash runs. */
	if (pc == dfboot_pc_level_loaded && dfboot_level_load_end == 0xffffffffu &&
		dfboot_level_load_begin != 0xffffffffu)
		dfboot_level_load_end = frame;
	if (pc == dfboot_pc_main && dfboot_seen_main == 0xffffffffu &&
		dfboot_seen_gameplay != 0xffffffffu)
		dfboot_seen_main = frame;

	/* Drive the production menu input path: neutral through the loader/menu,
	 * then a short FIRE press after the menu proof snapshot. */
	PIA_PORT_input[0] = (PIA_PORT_input[0] & 0xf0u) | 0x0fu;
	fire_start = dfboot_seen_frontend == 0xffffffffu ? 0xffffffffu :
		(dfboot_seen_frontend + 2u < DFBOOT_MENU_FRAME + 1u ?
			DFBOOT_MENU_FRAME + 1u : dfboot_seen_frontend + 2u);
	GTIA_TRIG[0] = (UBYTE) (frame >= fire_start && frame <= fire_start + 5u ? 0 : 1);
	/* M5a-S2: the summary's own FIRE poll overrides the menu press above. */
	dfsummary_observe(pc);
	if (frame != dfboot_last_frame) {
		dfboot_last_frame = frame;
		dfboot_blank_observe(frame);
		if (dfboot_target_frame(frame))
			dfboot_capture(frame, pc);
		if (frame > DFBOOT_GAMEPLAY_FRAME && getenv("DFBOOT_RESET") != NULL) {
			/* RESET during gameplay: the warm start runs before the next frame
			 * is drawn, so window 1 starts with the frame after it. */
			dfboot_reset_frame = frame;
			voidstrike65_warmstart_request = 1;
			dfboot_blank_closed = 0u;
			dfboot_blank_phase = 1u;
			dfboot_blank[1] = (DFBootBlank) {frame + 2u, 0u, 0u, 0u, 0u, 0xffffffffu};
			return;
		}
		if (frame > DFBOOT_GAMEPLAY_FRAME) {
			dfboot_write();
			fflush(NULL);
			exit(0);
		}
	}
}

/* Focused frontend-raster audit. This host-only observer drives the released
 * joystick/OPTION paths and records the exact machine state after complete
 * menu rasters. It never seeds guest state or patches guest memory. */
typedef struct {
	unsigned frame;
	unsigned generation;
	unsigned menu_age;
	unsigned pc;
	int scanline;
	int cycle;
	unsigned game_state;
	unsigned dlist;
	unsigned charset_address;
	unsigned pm_base;
	unsigned dma_ctl;
	unsigned nmi_en;
	unsigned vdslst;
	unsigned gractl;
	unsigned prior;
	unsigned grafp0;
	unsigned grafp1;
	unsigned grafp2;
	unsigned grafp3;
	unsigned grafm;
	unsigned hposp0;
	unsigned hposp1;
	unsigned hposp2;
	unsigned hposp3;
	unsigned sizep0;
	unsigned sizep1;
	unsigned sizep2;
	unsigned sizep3;
	unsigned vscroll;
	unsigned hscroll;
	unsigned colpm0;
	unsigned colpm1;
	unsigned colpm2;
	unsigned colpm3;
	unsigned colpf0;
	unsigned colpf1;
	unsigned colpf2;
	unsigned colpf3;
	unsigned colbk;
	unsigned pmg_nonzero;
	char screenshot[FILENAME_MAX];
	UBYTE screen[0x400];
	UBYTE charset[0x400];
	UBYTE dlist_bytes[0x200];
} DFMenuSnapshot;

typedef struct {
	unsigned pc;
	unsigned frame;
	int scanline;
	int cycle;
	unsigned old_value;
	unsigned new_value;
} DFMenuWrite;

static int dfmenu_initialised;
static FILE *dfmenu_file;
static const char *dfmenu_artifact;
static const char *dfmenu_screenshot_prefix;
static unsigned dfmenu_fill;
static unsigned dfmenu_game_state;
static unsigned dfmenu_frontend_selection;
static unsigned dfmenu_frontend_input_armed;
static unsigned dfmenu_pc_frontend_poll;
static unsigned dfmenu_pc_pause_loop;
static unsigned dfmenu_main_menu_dlist;
static unsigned dfmenu_frontend_dlist_end;
static unsigned dfmenu_pc_start;
static int dfmenu_started, dfmenu_ready, dfmenu_pending;
static unsigned dfmenu_cycles;
static unsigned dfmenu_generation = 0xffffffffu;
static unsigned dfmenu_menu_start_frame;
static unsigned dfmenu_gameplay_start_frame;
static unsigned dfmenu_last_state = 0xffffffffu;
static unsigned dfmenu_last_frame = 0xffffffffu;
static unsigned dfmenu_snapshots_count;
static unsigned dfmenu_watch_address = 0xffffffffu;
static unsigned dfmenu_watch_value;
static unsigned dfmenu_previous_pc;
static unsigned dfmenu_writes_count;
static unsigned dfmenu_pause_entries;
static unsigned dfmenu_pause_latch_failures;
static DFMenuSnapshot dfmenu_snapshots[32];
static DFMenuWrite dfmenu_writes[64];

static void dfmenu_set_input(unsigned stick, unsigned trigger);

static unsigned dfmenu_env_u(const char *name)
{
	const char *value = getenv(name);
	char *end;
	unsigned long parsed;
	if (value == NULL || *value == '\0') {
		fprintf(stderr, "voidstrike65 menu audit: missing %s\n", name);
		exit(2);
	}
	parsed = strtoul(value, &end, 0);
	if (*end != '\0' || parsed > 0xffffu) {
		fprintf(stderr, "voidstrike65 menu audit: invalid %s=%s\n", name, value);
		exit(2);
	}
	return (unsigned) parsed;
}

static void dfmenu_write_hex(FILE *file, const UBYTE *bytes, unsigned length)
{
	static const char digits[] = "0123456789abcdef";
	unsigned index;
	for (index = 0; index < length; ++index) {
		fputc(digits[bytes[index] >> 4], file);
		fputc(digits[bytes[index] & 0x0fu], file);
	}
}

static void dfmenu_capture(unsigned frame, unsigned pc)
{
	DFMenuSnapshot *snapshot;
	unsigned address;
	unsigned dlist_length = dfmenu_frontend_dlist_end - dfmenu_main_menu_dlist;
	if (dfmenu_snapshots_count >= sizeof(dfmenu_snapshots) / sizeof(dfmenu_snapshots[0]) ||
		dlist_length > sizeof(snapshot->dlist_bytes)) {
		fprintf(stderr, "voidstrike65 menu audit: snapshot capacity exceeded\n");
		exit(2);
	}
	snapshot = &dfmenu_snapshots[dfmenu_snapshots_count++];
	memset(snapshot, 0, sizeof(*snapshot));
	snapshot->frame = frame;
	snapshot->generation = dfmenu_generation;
	snapshot->menu_age = frame - dfmenu_menu_start_frame;
	snapshot->pc = pc;
	snapshot->scanline = ANTIC_ypos;
	snapshot->cycle = ANTIC_XPOS;
	snapshot->game_state = MEMORY_mem[dfmenu_game_state];
	snapshot->dlist = ANTIC_dlist;
	snapshot->charset_address = (unsigned) ANTIC_CHBASE << 8;
	snapshot->pm_base = (unsigned) ANTIC_PMBASE << 8;
	snapshot->dma_ctl = ANTIC_DMACTL;
	snapshot->nmi_en = ANTIC_NMIEN;
	snapshot->vdslst = MEMORY_mem[0x0200u] | ((unsigned) MEMORY_mem[0x0201u] << 8);
	snapshot->gractl = GTIA_GRACTL;
	snapshot->prior = GTIA_PRIOR;
	snapshot->grafp0 = GTIA_GRAFP0;
	snapshot->grafp1 = GTIA_GRAFP1;
	snapshot->grafp2 = GTIA_GRAFP2;
	snapshot->grafp3 = GTIA_GRAFP3;
	snapshot->grafm = GTIA_GRAFM;
	snapshot->hposp0 = GTIA_HPOSP0;
	snapshot->hposp1 = GTIA_HPOSP1;
	snapshot->hposp2 = GTIA_HPOSP2;
	snapshot->hposp3 = GTIA_HPOSP3;
	snapshot->sizep0 = GTIA_SIZEP0;
	snapshot->sizep1 = GTIA_SIZEP1;
	snapshot->sizep2 = GTIA_SIZEP2;
	snapshot->sizep3 = GTIA_SIZEP3;
	snapshot->vscroll = ANTIC_VSCROL;
	snapshot->hscroll = ANTIC_HSCROL;
	snapshot->colpm0 = GTIA_COLPM0;
	snapshot->colpm1 = GTIA_COLPM1;
	snapshot->colpm2 = GTIA_COLPM2;
	snapshot->colpm3 = GTIA_COLPM3;
	snapshot->colpf0 = GTIA_COLPF0;
	snapshot->colpf1 = GTIA_COLPF1;
	snapshot->colpf2 = GTIA_COLPF2;
	snapshot->colpf3 = GTIA_COLPF3;
	snapshot->colbk = GTIA_COLBK;
	memcpy(snapshot->screen, MEMORY_mem + 0x4000u, sizeof(snapshot->screen));
	memcpy(snapshot->charset, MEMORY_mem + 0x4800u, sizeof(snapshot->charset));
	memcpy(snapshot->dlist_bytes, MEMORY_mem + dfmenu_main_menu_dlist, dlist_length);
	for (address = 0x3b00u; address < 0x4000u; ++address)
		if (MEMORY_mem[address] != 0u)
			++snapshot->pmg_nonzero;
	if (dfmenu_screenshot_prefix != NULL && *dfmenu_screenshot_prefix != '\0') {
		snprintf(snapshot->screenshot, sizeof(snapshot->screenshot),
			"%s-menu%u-age%03u.png", dfmenu_screenshot_prefix,
			snapshot->generation, snapshot->menu_age);
		if (!dftrace_save_screenshot(snapshot->screenshot, 0)) {
			fprintf(stderr, "voidstrike65 menu audit: screenshot failed: %s\n",
				snapshot->screenshot);
			exit(2);
		}
	}
}

static void dfmenu_write(void)
{
	unsigned index;
	unsigned dlist_length = dfmenu_frontend_dlist_end - dfmenu_main_menu_dlist;
	fprintf(dfmenu_file,
		"{\n  \"artifact\":\"%s\",\n  \"cold_ram_fill\":%u,\n"
		"  \"completed_cycles\":%u,\n  \"pause_entries\":%u,\n"
		"  \"pause_latch_failures\":%u,\n  \"snapshots\":[\n",
		dfmenu_artifact, dfmenu_fill, dfmenu_generation,
		dfmenu_pause_entries, dfmenu_pause_latch_failures);
	for (index = 0; index < dfmenu_snapshots_count; ++index) {
		DFMenuSnapshot *snapshot = &dfmenu_snapshots[index];
		fprintf(dfmenu_file,
			"    {\"frame\":%u,\"generation\":%u,\"menu_age\":%u,"
			"\"pc\":%u,\"scanline\":%d,\"cycle\":%d,\"game_state\":%u,"
			"\"dlist\":%u,\"charset_address\":%u,\"pm_base\":%u,"
			"\"dma_ctl\":%u,\"nmi_en\":%u,\"vdslst\":%u,"
			"\"gractl\":%u,\"prior\":%u,"
			"\"grafp0\":%u,\"grafp1\":%u,\"grafp2\":%u,\"grafp3\":%u,"
			"\"grafm\":%u,\"hposp0\":%u,\"hposp1\":%u,"
			"\"hposp2\":%u,\"hposp3\":%u,\"sizep0\":%u,"
			"\"sizep1\":%u,\"sizep2\":%u,\"sizep3\":%u,"
			"\"vscroll\":%u,\"hscroll\":%u,"
			"\"colpm0\":%u,\"colpm1\":%u,\"colpm2\":%u,\"colpm3\":%u,"
			"\"colpf0\":%u,\"colpf1\":%u,\"colpf2\":%u,\"colpf3\":%u,"
			"\"colbk\":%u,\"pmg_nonzero\":%u,\"screenshot\":\"%s\","
			"\"screen_hex\":\"",
			snapshot->frame, snapshot->generation, snapshot->menu_age, snapshot->pc,
			snapshot->scanline, snapshot->cycle, snapshot->game_state,
			snapshot->dlist, snapshot->charset_address, snapshot->pm_base,
			snapshot->dma_ctl, snapshot->nmi_en, snapshot->vdslst,
			snapshot->gractl, snapshot->prior,
			snapshot->grafp0, snapshot->grafp1, snapshot->grafp2, snapshot->grafp3,
			snapshot->grafm, snapshot->hposp0, snapshot->hposp1,
			snapshot->hposp2, snapshot->hposp3, snapshot->sizep0,
			snapshot->sizep1, snapshot->sizep2, snapshot->sizep3,
			snapshot->vscroll, snapshot->hscroll,
			snapshot->colpm0, snapshot->colpm1, snapshot->colpm2, snapshot->colpm3,
			snapshot->colpf0, snapshot->colpf1, snapshot->colpf2, snapshot->colpf3,
			snapshot->colbk, snapshot->pmg_nonzero, snapshot->screenshot);
		dfmenu_write_hex(dfmenu_file, snapshot->screen, sizeof(snapshot->screen));
		fputs("\",\"charset_hex\":\"", dfmenu_file);
		dfmenu_write_hex(dfmenu_file, snapshot->charset, sizeof(snapshot->charset));
		fputs("\",\"dlist_hex\":\"", dfmenu_file);
		dfmenu_write_hex(dfmenu_file, snapshot->dlist_bytes, dlist_length);
		fprintf(dfmenu_file, "\"}%s\n",
			index + 1u == dfmenu_snapshots_count ? "" : ",");
	}
	fputs("  ],\n  \"watched_writes\":[\n", dfmenu_file);
	for (index = 0; index < dfmenu_writes_count; ++index) {
		DFMenuWrite *write = &dfmenu_writes[index];
		fprintf(dfmenu_file,
			"    {\"address\":%u,\"pc\":%u,\"frame\":%u,\"scanline\":%d,"
			"\"cycle\":%d,\"old\":%u,\"new\":%u}%s\n",
			dfmenu_watch_address, write->pc, write->frame, write->scanline,
			write->cycle, write->old_value, write->new_value,
			index + 1u == dfmenu_writes_count ? "" : ",");
	}
	fputs("  ]\n}\n", dfmenu_file);
	if (fclose(dfmenu_file) != 0) {
		perror("voidstrike65 menu audit close");
		exit(2);
	}
}

static void dfmenu_init(void)
{
	const char *watch = getenv("DFMENU_WATCH_ADDRESS");
	unsigned address;
	dfmenu_file = fopen(getenv("DFMENU_OUTPUT"), "w");
	if (dfmenu_file == NULL) {
		perror("voidstrike65 menu audit output");
		exit(2);
	}
	dfmenu_artifact = getenv("DFMENU_ARTIFACT");
	dfmenu_screenshot_prefix = getenv("DFMENU_SCREENSHOT_PREFIX");
	if (dfmenu_artifact == NULL || *dfmenu_artifact == '\0') {
		fprintf(stderr, "voidstrike65 menu audit: missing artifact\n");
		exit(2);
	}
	dfmenu_fill = dfmenu_env_u("DFMENU_RAM_FILL");
	dfmenu_cycles = dfmenu_env_u("DFMENU_CYCLES");
	if (dfmenu_fill > 0xffu || dfmenu_cycles == 0u || dfmenu_cycles > 3u) {
		fprintf(stderr, "voidstrike65 menu audit: invalid fill/cycle count\n");
		exit(2);
	}
	for (address = 0x8000u; address < 0xa000u; ++address)
		MEMORY_mem[address] = (UBYTE) dfmenu_fill;
	dfmenu_game_state = dfmenu_env_u("DFMENU_GAME_STATE");
	dfmenu_frontend_selection = dfmenu_env_u("DFMENU_FRONTEND_SELECTION");
	dfmenu_frontend_input_armed = dfmenu_env_u("DFMENU_FRONTEND_INPUT_ARMED");
	dfmenu_pc_start = dfmenu_env_u("DFMENU_PC_START");
	dfmenu_pc_frontend_poll = dfmenu_env_u("DFMENU_PC_FRONTEND_POLL");
	dfmenu_pc_pause_loop = dfmenu_env_u("DFMENU_PC_PAUSE_LOOP");
	dfmenu_main_menu_dlist = dfmenu_env_u("DFMENU_MAIN_MENU_DLIST");
	dfmenu_frontend_dlist_end = dfmenu_env_u("DFMENU_FRONTEND_DLIST_END");
	if (watch != NULL && *watch != '\0') {
		dfmenu_watch_address = dfmenu_env_u("DFMENU_WATCH_ADDRESS");
		dfmenu_watch_value = MEMORY_mem[dfmenu_watch_address];
	}
	dfmenu_set_input(0x0fu, 1u);
	dfmenu_initialised = 1;
}

static void dfmenu_track_watch(unsigned pc)
{
	unsigned value;
	if (dfmenu_watch_address == 0xffffffffu)
		return;
	value = MEMORY_mem[dfmenu_watch_address];
	if (value != dfmenu_watch_value) {
		if (dfmenu_writes_count < sizeof(dfmenu_writes) / sizeof(dfmenu_writes[0])) {
			DFMenuWrite *write = &dfmenu_writes[dfmenu_writes_count++];
			write->pc = dfmenu_previous_pc;
			write->frame = (unsigned) Atari800_nframes;
			write->scanline = ANTIC_ypos;
			write->cycle = ANTIC_XPOS;
			write->old_value = dfmenu_watch_value;
			write->new_value = value;
		}
		dfmenu_watch_value = value;
	}
	dfmenu_previous_pc = pc;
}

static void dfmenu_set_input(unsigned stick, unsigned trigger)
{
	PIA_PORT_input[0] = (PIA_PORT_input[0] & 0xf0u) | (stick & 0x0fu);
	GTIA_TRIG[0] = (UBYTE) (trigger != 0u);
}

static void dfmenu_observe(unsigned pc)
{
	unsigned frame;
	unsigned state;
	unsigned selection;
	unsigned armed;
	unsigned menu_age = 0u;
	unsigned stick;
	unsigned trigger;
	if (!dfmenu_initialised)
		dfmenu_init();
	dfmenu_track_watch(pc);
	/* OS startup can execute the same PC and leave a menu-like state byte.
	 * Arm only after the real entry and the first published menu input poll. */
	if (pc == dfmenu_pc_start) dfmenu_started = 1;
	if (!dfmenu_ready) {
		if (!dfmenu_started || pc != dfmenu_pc_frontend_poll ||
			MEMORY_mem[dfmenu_game_state] != 1u || ANTIC_NMIEN != 0x80u)
			return;
		dfmenu_ready = 1;
	}
	frame = (unsigned) Atari800_nframes;
	state = MEMORY_mem[dfmenu_game_state];
	selection = MEMORY_mem[dfmenu_frontend_selection];
	armed = MEMORY_mem[dfmenu_frontend_input_armed];
	INPUT_key_consol = INPUT_CONSOL_NONE;

	if (state == 1u && dfmenu_last_state != 1u) dfmenu_pending = 1;
	/* State changes before the checked disk reload. Date a complete menu
	 * from its first input poll, after publication, on every generation. */
	if (state == 1u && dfmenu_pending && pc == dfmenu_pc_frontend_poll) {
		++dfmenu_generation;
		dfmenu_menu_start_frame = frame;
		dfmenu_pending = 0;
	}
	if (state == 6u && dfmenu_last_state != 6u)
		dfmenu_gameplay_start_frame = frame;
	if (state == 8u && dfmenu_last_state != 8u) {
		++dfmenu_pause_entries;
		if (GTIA_GRAFP0 != 0u || GTIA_GRAFP1 != 0u || GTIA_GRAFP2 != 0u ||
			GTIA_GRAFP3 != 0u || GTIA_GRAFM != 0u)
			++dfmenu_pause_latch_failures;
	}
	if (state != dfmenu_last_state)
		dfmenu_set_input(0x0fu, 1u);
	dfmenu_last_state = state;
	if (state == 1u && dfmenu_pending) return;

	if (state == 1u) {
		menu_age = frame - dfmenu_menu_start_frame;
		if (pc == dfmenu_pc_frontend_poll) {
			stick = 0x0fu;
			trigger = 1u;
			if (dfmenu_generation < dfmenu_cycles &&
				menu_age >= (dfmenu_generation == 0u ? 505u : 25u) && armed != 0u)
				trigger = 0u;
			dfmenu_set_input(stick, trigger);
		}
	}
	else if (state == 6u && frame >= dfmenu_gameplay_start_frame + 50u &&
		frame <= dfmenu_gameplay_start_frame + 51u) {
		INPUT_key_consol &= ~INPUT_CONSOL_OPTION;
	}
	else if ((state == 8u || state == 9u) && pc == dfmenu_pc_pause_loop) {
		stick = 0x0fu;
		trigger = 1u;
		if (armed != 0u) {
			if (selection < (state == 8u ? 2u : 1u))
				stick = 0x0du;
			else
				trigger = 0u;
		}
		dfmenu_set_input(stick, trigger);
	}

	if (frame != dfmenu_last_frame) {
		dfmenu_last_frame = frame;
		if (state == 1u && ((menu_age >= 1u && menu_age <= 6u) ||
			menu_age == 20u || menu_age == 500u))
			dfmenu_capture(frame, pc);
		if (dfmenu_generation == dfmenu_cycles && state == 1u && menu_age > 500u) {
			dfmenu_write();
			fflush(NULL);
			exit(0);
		}
		/* Checked reloads add host frames; this is an observer timeout,
		 * separate from the real-SIO frontend deadline. */
		if (frame > 5000u) {
			dfmenu_write();
			fflush(NULL);
			exit(3);
		}
	}
}

static unsigned dftrace_env_u(const char *name)
{
	const char *value = getenv(name);
	char *end;
	unsigned long parsed;
	if (value == NULL || *value == '\0') {
		fprintf(stderr, "voidstrike65 trace: missing %s\n", name);
		exit(2);
	}
	parsed = strtoul(value, &end, 0);
	if (*end != '\0' || parsed > 0xffffu) {
		fprintf(stderr, "voidstrike65 trace: invalid %s=%s\n", name, value);
		exit(2);
	}
	return (unsigned) parsed;
}

static unsigned dftrace_count_nonzero(unsigned address, unsigned length)
{
	unsigned index;
	unsigned count = 0;
	for (index = 0; index < length; ++index)
		if (MEMORY_mem[(address + index) & 0xffffu] != 0)
			++count;
	return count;
}

static unsigned dftrace_count_far_rendered(void)
{
	/* `far_rendered` is a frozen CSV column name. It now carries the count of
	 * cached white-only overlay records; no blue population exists. */
	return dftrace_count_nonzero(dftrace_near_screen_hi, DFTRACE_NEAR_COUNT);
}

static int dftrace_is_ring_address(unsigned address)
{
	return address >= DFTRACE_RING_SCREEN && address < DFTRACE_RING_END;
}

static int dftrace_pickup_screen_address_valid(unsigned address)
{
	return dftrace_is_ring_address(address);
}

static unsigned dftrace_pickup_glyph_cells(void)
{
	unsigned address;
	unsigned count = 0;
	unsigned base = MEMORY_mem[dftrace_entity_render_id + 1u];
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address) {
		unsigned code = MEMORY_mem[address];
		unsigned index;
		for (index = 0; index < 6u; ++index)
			if (code == ((base + index) & 0xffu)) {
				++count;
				break;
			}
	}
	return count;
}

static unsigned dftrace_pickup_footprints(void)
{
	unsigned address;
	unsigned count = 0;
	unsigned base = MEMORY_mem[dftrace_entity_render_id + 1u];
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address)
		if (MEMORY_mem[address] == base)
			++count;
	return count;
}

static void dftrace_pickup_addresses(unsigned *addresses)
{
	unsigned top = MEMORY_mem[dftrace_entity_screen_lo + 1u] |
		((unsigned) MEMORY_mem[dftrace_entity_screen_hi + 1u] << 8);
	unsigned bottom = MEMORY_mem[dftrace_entity_vx + 1u] |
		((unsigned) MEMORY_mem[dftrace_entity_vy + 1u] << 8);
	addresses[0] = top;
	addresses[1] = (top + 1u) & 0xffffu;
	addresses[2] = bottom;
	addresses[3] = (bottom + 1u) & 0xffffu;
	if (MEMORY_mem[dftrace_entity_screen_hi + 3u] != 0u) {
		unsigned third = MEMORY_mem[dftrace_entity_screen_lo + 3u] |
			((unsigned) MEMORY_mem[dftrace_entity_screen_hi + 3u] << 8);
		addresses[4] = third;
		addresses[5] = (third + 1u) & 0xffffu;
	}
}

static unsigned dftrace_pickup_backing(unsigned index)
{
	static unsigned *const backing_addresses[] = {
		&dftrace_entity_backing0, &dftrace_entity_backing1,
		&dftrace_entity_backing2, &dftrace_entity_backing3,
		&dftrace_entity_backing0, &dftrace_entity_backing1
	};
	return MEMORY_mem[*backing_addresses[index] + (index < 4u ? 1u : 3u)];
}

static void dftrace_pickup_frame_begin(DFTraceFrame *frame)
{
	unsigned index;
	unsigned row_address = MEMORY_mem[dftrace_playfield_row_lo] |
		((unsigned) MEMORY_mem[dftrace_playfield_row_hi] << 8);
	frame->pickup_prev_x = MEMORY_mem[dftrace_entity_x + 1u];
	frame->pickup_prev_y = MEMORY_mem[dftrace_entity_y + 1u];
	if (frame->pickup_prev_y >= DFTRACE_GAMEPLAY_TOP) {
		frame->pickup_prev_render_row =
			(frame->pickup_prev_y - DFTRACE_GAMEPLAY_TOP) >> 3;
		frame->pickup_prev_render_phase =
			(frame->pickup_prev_y - DFTRACE_GAMEPLAY_TOP) & 7u;
	}
	frame->pickup_vscroll = ANTIC_VSCROL;
	if (row_address >= DFTRACE_RING_SCREEN && row_address < DFTRACE_RING_END)
		frame->pickup_a2_head = (row_address - DFTRACE_RING_SCREEN) / 40u;
	dftrace_pickup_addresses(frame->pickup_old_address);
	for (index = 0; index < 6u; ++index) {
		frame->pickup_old_backing[index] = dftrace_pickup_backing(index);
		if (dftrace_pickup_screen_address_valid(frame->pickup_old_address[index]))
			frame->pickup_old_before_erase[index] =
				MEMORY_mem[frame->pickup_old_address[index]];
	}
	frame->pickup_glyph_cells_before = dftrace_pickup_glyph_cells();
	frame->pickup_footprints_before = dftrace_pickup_footprints();
}

static void dftrace_pickup_after_erase(DFTraceFrame *frame)
{
	unsigned index;
	for (index = 0; index < 6u; ++index)
		if (dftrace_pickup_screen_address_valid(frame->pickup_old_address[index]))
			frame->pickup_old_after_erase[index] =
				MEMORY_mem[frame->pickup_old_address[index]];
}

static void dftrace_pickup_frame_end(DFTraceFrame *frame)
{
	unsigned index;
	unsigned y = MEMORY_mem[dftrace_entity_y + 1u];
	if (y >= DFTRACE_GAMEPLAY_TOP) {
		frame->pickup_render_row = (y - DFTRACE_GAMEPLAY_TOP) >> 3;
		frame->pickup_render_phase = (y - DFTRACE_GAMEPLAY_TOP) & 7u;
	}
	dftrace_pickup_addresses(frame->pickup_new_address);
	for (index = 0; index < 6u; ++index) {
		frame->pickup_new_backing[index] = dftrace_pickup_backing(index);
		if (dftrace_pickup_screen_address_valid(frame->pickup_new_address[index]))
			frame->pickup_new_after_draw[index] =
				MEMORY_mem[frame->pickup_new_address[index]];
	}
	frame->pickup_glyph_cells_after = dftrace_pickup_glyph_cells();
	frame->pickup_footprints_after = dftrace_pickup_footprints();
}

static void dftrace_pickup_watch(DFTraceFrame *frame, unsigned pc)
{
	unsigned index;
	unsigned base = MEMORY_mem[dftrace_entity_render_id + 1u];
	if (frame->pickup_first_overwrite_pc != 0u ||
		MEMORY_mem[dftrace_entity_state + 1u] != 2u ||
		(MEMORY_mem[dftrace_entity_drawn_mask + 1u] & 15u) != 15u)
		return;
	for (index = 0; index < 6u; ++index) {
		unsigned address = frame->pickup_old_address[index];
		if (dftrace_pickup_screen_address_valid(address) &&
			MEMORY_mem[address] != ((base + index) & 0xffu)) {
			frame->pickup_first_overwrite_pc = pc;
			frame->pickup_first_overwrite_address = address;
			frame->pickup_first_overwrite_value = MEMORY_mem[address];
			frame->pickup_first_overwrite_scanline = ANTIC_ypos;
			return;
		}
	}
}

static void dftrace_snapshot_rapid_projectile(DFTraceFrame *frame)
{
	unsigned slot;
	frame->rapid_projectile_slot = 0xffffffffu;
	for (slot = 0; slot < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++slot) {
		unsigned state = MEMORY_mem[dftrace_projectile_active + slot];
		if (state != 0u && MEMORY_mem[dftrace_projectile_rendered + slot] != 0u)
			frame->player_fighter_projectiles++;
		if ((state & 0x80u) != 0u && MEMORY_mem[dftrace_projectile_rendered + slot] != 0u &&
			MEMORY_mem[dftrace_entity_state + 2u] == 3u) {
			unsigned address = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
				(MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
			unsigned screen_code = MEMORY_mem[address];
			frame->rapid_projectiles++;
			/* Prefer either fixed yellow PairShot phase ($0b/$1d), not merely any
			 * positive code: a later base/broadside glyph may occupy the same cell. */
			if (frame->rapid_projectile_slot == 0xffffffffu ||
				(((frame->rapid_projectile_screen_code != 0x0bu &&
				   frame->rapid_projectile_screen_code != 0x1du) ||
				  !dftrace_is_ring_address(frame->rapid_projectile_address)) &&
				(screen_code == 0x0bu || screen_code == 0x1du) &&
				dftrace_is_ring_address(address))) {
				frame->rapid_projectile_slot = slot;
				frame->rapid_projectile_address = address;
				frame->rapid_projectile_screen_code = screen_code;
				frame->rapid_projectile_backing =
					MEMORY_mem[dftrace_projectile_backing_top + slot];
			}
		}
	}
}

static int dftrace_is_player_pairshot_code(unsigned value)
{
	return value == 0x0bu || value == 0x1du ||
		(value >= 0x2fu && value < 0x34u);
}

static int dftrace_player_pairshot_owns(unsigned address)
{
	unsigned slot;
	for (slot = 0u; slot < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++slot) {
		unsigned owned;
		if (MEMORY_mem[dftrace_projectile_rendered + slot] == 0u)
			continue;
		owned = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
		if (owned == address)
			return 1;
	}
	return 0;
}

static void dftrace_snapshot_player_pairshot_orphans(DFTraceFrame *frame)
{
	unsigned address;
	frame->player_projectile_orphan_cells = 0u;
	for (address = DFTRACE_DIVIDER_SCREEN;
		address < DFTRACE_DIVIDER_SCREEN + 40u; ++address)
		if (dftrace_is_player_pairshot_code(MEMORY_mem[address]) &&
			!dftrace_player_pairshot_owns(address))
			++frame->player_projectile_orphan_cells;
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address)
		if (dftrace_is_player_pairshot_code(MEMORY_mem[address]) &&
			!dftrace_player_pairshot_owns(address))
			++frame->player_projectile_orphan_cells;
}

static int dftrace_is_enemy_pairshot_code(unsigned value)
{
	return value >= DFTRACE_INTERCEPTOR_GLYPH_FIRST &&
		value <= DFTRACE_INTERCEPTOR_GLYPH_LAST;
}

static int dftrace_enemy_pairshot_owns(unsigned address)
{
	unsigned slot;
	for (slot = DFTRACE_INTERCEPTOR_SLOT_BASE;
		slot < DFTRACE_PROJECTILE_SLOT_COUNT; ++slot) {
		unsigned owned;
		if (MEMORY_mem[dftrace_projectile_active + slot] == 0u ||
			MEMORY_mem[dftrace_projectile_rendered + slot] == 0u)
			continue;
		owned = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
		if (owned == address)
			return 1;
	}
	return 0;
}

static void dftrace_snapshot_enemy_pairshot_orphans(DFTraceFrame *frame)
{
	unsigned address;
	frame->enemy_projectile_stale_cells = 0u;
	for (address = DFTRACE_DIVIDER_SCREEN;
		address < DFTRACE_DIVIDER_SCREEN + 40u; ++address)
		if (dftrace_is_enemy_pairshot_code(MEMORY_mem[address]) &&
			!dftrace_enemy_pairshot_owns(address))
			++frame->enemy_projectile_stale_cells;
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address)
		if (dftrace_is_enemy_pairshot_code(MEMORY_mem[address]) &&
			!dftrace_enemy_pairshot_owns(address))
			++frame->enemy_projectile_stale_cells;
}

/* Writer 4 of the hull-transient ownership model: a live, rendered fighter
 * projectile standing on a cell a tracked muzzle also claims. The projectile
 * slot saves the covered cell into FIGHTER_PROJECTILE_BACKUP_TOP before it
 * draws and erase_fighter_projectile_restore returns it when the shot leaves,
 * so the muzzle glyph is occluded for those frames, not lost.
 *
 * This reports PRESENCE, not history. It is 1 only while some projectile
 * slot's OWN screen pointer still equals this address AND the address still
 * holds that slot's glyph family. As soon as the shot advances, the slot's
 * pointer moves; as soon as it is released, its rendered flag clears; either
 * way this returns to 0 on the very next snapshot. A cell a projectile merely
 * passed over at some earlier point is therefore never forgiven, and neither
 * is a cell holding a muzzle or launch-flash code ($45/$D0/$51/$D2) — those
 * are disjoint from both projectile glyph families. */
static unsigned dftrace_projectile_occludes(unsigned address)
{
	unsigned code;
	if (address == 0u)
		return 0u;
	code = MEMORY_mem[address];
	if (dftrace_is_player_pairshot_code(code) && dftrace_player_pairshot_owns(address))
		return 1u;
	if (dftrace_is_enemy_pairshot_code(code) && dftrace_enemy_pairshot_owns(address))
		return 1u;
	return 0u;
}

/* Writer 5: a live effect-pool break-up cell standing on this address, holding
 * its own published glyph. dftrace_transient_character_owner already answers
 * "does some effect slot own this cell", so this narrows that to the effect
 * pool alone and re-checks the code, which is what makes it presence rather
 * than history. */
static unsigned dftrace_effect_occludes(unsigned address)
{
	unsigned slot;
	unsigned code;
	if (address == 0u)
		return 0u;
	for (slot = 0u; slot < 5u; ++slot) {
		unsigned owned;
		if ((MEMORY_mem[dftrace_effect_rendered_mask] & (1u << slot)) == 0u)
			continue;
		owned = MEMORY_mem[dftrace_effect_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_effect_screen_hi + slot] << 8);
		if (owned != address)
			continue;
		code = MEMORY_mem[address] & 0x7fu;
		if (code >= DFTRACE_EFFECT_GLYPH_FIRST && code <= DFTRACE_EFFECT_GLYPH_LAST)
			return 1u;
	}
	return 0u;
}

static void dftrace_emitter_cleanup_begin(DFTraceFrame *frame)
{
	unsigned index;
	unsigned target = MEMORY_mem[dftrace_enemy_target_slot] & 1u;
	unsigned owned = 0u;
	for (index = 0u; index < DFTRACE_INTERCEPTOR_SLOT_COUNT; ++index) {
		unsigned slot = DFTRACE_INTERCEPTOR_SLOT_BASE + index;
		unsigned active = MEMORY_mem[dftrace_projectile_active + slot];
		dftrace_emitter_cleanup_same[index] = 0u;
		dftrace_emitter_cleanup_foreign[index] = 0u;
		if (active == 0u)
			continue;
		if ((active & 1u) == target) {
			dftrace_emitter_cleanup_same[index] = active;
			++owned;
			if (index == 0u)
				++frame->emitter_owned_physical_slot0_at_kill;
		}
		else
			dftrace_emitter_cleanup_foreign[index] = active;
	}
	if (owned != 0u)
		++frame->raider_kills_with_emitter_projectile_active;
	frame->emitter_owned_projectiles_at_kill += owned;
}

static void dftrace_emitter_cleanup_end(DFTraceFrame *frame)
{
	unsigned index;
	for (index = 0u; index < DFTRACE_INTERCEPTOR_SLOT_COUNT; ++index) {
		unsigned slot = DFTRACE_INTERCEPTOR_SLOT_BASE + index;
		unsigned active = MEMORY_mem[dftrace_projectile_active + slot];
		if (dftrace_emitter_cleanup_same[index] != 0u) {
			if (active == 0u)
				++frame->emitter_owned_projectiles_removed;
			else
				++frame->post_kill_emitter_projectile_continuations;
		}
		if (dftrace_emitter_cleanup_foreign[index] != 0u) {
			if (active == dftrace_emitter_cleanup_foreign[index])
				++frame->foreign_projectiles_preserved;
			else
				++frame->foreign_projectiles_incorrectly_removed;
		}
		dftrace_emitter_cleanup_same[index] = 0u;
		dftrace_emitter_cleanup_foreign[index] = 0u;
	}
}

static int dftrace_is_transient_effect_code(unsigned value)
{
	unsigned code = value & 0x7fu;
	return (code >= DFTRACE_EFFECT_GLYPH_FIRST && code <= DFTRACE_EFFECT_GLYPH_LAST) ||
		code == 90u || code == 91u;
}

static void dftrace_track_character_screen_write(unsigned x_register, unsigned y_register)
{
	unsigned opcode;
	unsigned address;
	unsigned zp;
	if (dftrace_previous_pc == 0u)
		return;
	opcode = MEMORY_mem[dftrace_previous_pc];
	if (opcode == 0x91u) {
		zp = MEMORY_mem[(dftrace_previous_pc + 1u) & 0xffffu];
		address = MEMORY_mem[zp] |
			((unsigned) MEMORY_mem[(zp + 1u) & 0xffu] << 8);
		address = (address + y_register) & 0xffffu;
	}
	else if (opcode == 0x8du) {
		address = MEMORY_mem[(dftrace_previous_pc + 1u) & 0xffffu] |
			((unsigned) MEMORY_mem[(dftrace_previous_pc + 2u) & 0xffffu] << 8);
	}
	else
		return;
	if ((address >= DFTRACE_RING_SCREEN && address < DFTRACE_RING_END) ||
		(address >= DFTRACE_DIVIDER_SCREEN && address < DFTRACE_DIVIDER_SCREEN + 40u)) {
		dftrace_character_last_writer[address] = dftrace_previous_pc;
		dftrace_character_last_writer_x[address] = x_register;
		if (dftrace_raider_effect_generation_active)
			++dftrace_current.raider_character_writes;
	}
}

static int dftrace_near_visible_row(unsigned address)
{
	unsigned base;
	unsigned index;
	if (address == 0u)
		return -1;
	if (address >= DFTRACE_DIVIDER_SCREEN &&
		address < DFTRACE_DIVIDER_SCREEN + 40u)
		return 0;
	base = 0x7f00u + dftrace_displayed_dlist_lo;
	for (index = 0u; index < DFTRACE_RING_ROWS; ++index) {
		unsigned row = MEMORY_mem[base + 4u + index * 3u] |
			((unsigned) MEMORY_mem[base + 5u + index * 3u] << 8);
		if (address >= row && address < row + 40u)
			return (int) index + 1;
	}
	return -1;
}

static void dftrace_near_visible_counts(unsigned *visible, unsigned *orphan,
	unsigned *first_orphan, unsigned *first_orphan_writer)
{
	unsigned base = 0x7f00u + dftrace_displayed_dlist_lo;
	unsigned row;
	*visible = 0u;
	*orphan = 0u;
	*first_orphan = 0u;
	*first_orphan_writer = 0u;
	for (row = 0u; row <= DFTRACE_RING_ROWS; ++row) {
		unsigned column;
		unsigned address = row == 0u ? DFTRACE_DIVIDER_SCREEN :
			MEMORY_mem[base + 4u + (row - 1u) * 3u] |
			((unsigned) MEMORY_mem[base + 5u + (row - 1u) * 3u] << 8);
		for (column = 0u; column < 40u; ++column) {
			unsigned slot;
			int owned = 0;
			if (MEMORY_mem[address + column] != DFTRACE_NEAR_CODE)
				continue;
			(*visible)++;
			for (slot = 0u; slot < DFTRACE_NEAR_COUNT; ++slot) {
				unsigned cached = MEMORY_mem[dftrace_near_screen_lo + slot] |
					((unsigned) MEMORY_mem[dftrace_near_screen_hi + slot] << 8);
				if (cached == address + column) {
					owned = 1;
					break;
				}
			}
			if (!owned) {
				if (*first_orphan == 0u) {
					*first_orphan = address + column;
					*first_orphan_writer = dftrace_character_last_writer[address + column];
				}
				(*orphan)++;
			}
		}
	}
}

static void dftrace_near_event(const char *event, unsigned slot, unsigned pc)
{
	unsigned address = MEMORY_mem[dftrace_near_screen_lo + slot] |
		((unsigned) MEMORY_mem[dftrace_near_screen_hi + slot] << 8);
	unsigned pointer = MEMORY_mem[dftrace_dst_ptr] |
		((unsigned) MEMORY_mem[(dftrace_dst_ptr + 1u) & 0xffffu] << 8);
	int visible_row = dftrace_near_visible_row(address);
	unsigned physical_row = address >= DFTRACE_RING_SCREEN && address < DFTRACE_RING_END
		? (address - DFTRACE_RING_SCREEN) / 40u : 0xffffffffu;
	unsigned visible_near = 0u;
	unsigned orphan_near = 0u;
	unsigned first_orphan = 0u;
	unsigned first_orphan_writer = 0u;
	if (dftrace_near_file == NULL)
		return;
	if ((event[0] == 'p' && slot == 0u) ||
		(event[0] == 'r' && event[7] == 'e'))
		dftrace_near_visible_counts(&visible_near, &orphan_near,
			&first_orphan, &first_orphan_writer);
	fprintf(dftrace_near_file,
		"%u,%u,%u,%d,%d,%llu,%s,%u,%u,%u,%u,%u,%u,%u,%d,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u\n",
		dftrace_count, (unsigned) Atari800_nframes,
		MEMORY_mem[dftrace_gameplay_frame], ANTIC_ypos, ANTIC_XPOS,
		(unsigned long long) dftrace_clock(), event, slot, pc, dftrace_previous_pc,
		MEMORY_mem[dftrace_near_row + slot], MEMORY_mem[dftrace_near_column + slot],
		address, pointer, visible_row, physical_row,
		address == 0u ? 0u : MEMORY_mem[address],
		pointer == 0u ? 0u : MEMORY_mem[pointer],
		address == 0u ? 0u : dftrace_character_last_writer[address],
		MEMORY_mem[DFTRACE_CHARSET + DFTRACE_NEAR_CODE * 8u],
		ANTIC_CHBASE, GTIA_COLPF0, GTIA_COLPF1,
		MEMORY_mem[dftrace_sector_state], MEMORY_mem[dftrace_ring_flags],
		visible_near, orphan_near, first_orphan, first_orphan_writer);
	fflush(dftrace_near_file);
}

static unsigned dftrace_near_row_address(unsigned logical_row)
{
	unsigned base = 0x7f00u + dftrace_displayed_dlist_lo;
	if (logical_row == 0u)
		return DFTRACE_DIVIDER_SCREEN;
	return MEMORY_mem[base + 4u + (logical_row - 1u) * 3u] |
		((unsigned) MEMORY_mem[base + 5u + (logical_row - 1u) * 3u] << 8);
}

static void dftrace_near_observe(unsigned pc, unsigned x_register)
{
	unsigned host;
	unsigned slot;
	if (dftrace_near_file == NULL || MEMORY_mem[dftrace_game_state] != 6u)
		return;
	/* Diagnostic-only long OPEN run: keep the production XEX untouched while
	 * collecting more than one complete fighter sector of ANTIC observations. */
	if (getenv("DFTRACE_NEAR_HOLD_OPEN") != NULL)
		MEMORY_mem[dftrace_sector_state] = 7u;
	host = (unsigned) Atari800_nframes;
	if (host != dftrace_near_host_frame) {
		dftrace_near_host_frame = host;
		memset(dftrace_near_fetch_logged, 0, sizeof(dftrace_near_fetch_logged));
		if (getenv("DFTRACE_NEAR_FORCE") != NULL && dftrace_displayed_dlist_lo != 0u) {
			unsigned address = dftrace_near_row_address(14u) + 20u;
			if (dftrace_near_force_address != 0u &&
				MEMORY_mem[dftrace_near_force_address] == DFTRACE_NEAR_CODE)
				MEMORY_mem[dftrace_near_force_address] = 0u;
			dftrace_near_force_address = address;
			MEMORY_mem[address] = DFTRACE_NEAR_CODE;
		}
		for (slot = 0u; slot < DFTRACE_NEAR_COUNT; ++slot)
			dftrace_near_event("physical_frame_begin", slot, pc);
	}
	for (slot = 0u; slot < DFTRACE_NEAR_COUNT; ++slot) {
		unsigned address;
		int row;
		int glyph_scanline;
		if (dftrace_near_fetch_logged[slot])
			continue;
		address = MEMORY_mem[dftrace_near_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_near_screen_hi + slot] << 8);
		row = dftrace_near_visible_row(address);
		glyph_scanline = row < 0 ? -1 : 16 + row * 8;
		if (glyph_scanline >= 0 && ANTIC_ypos >= glyph_scanline) {
			dftrace_near_fetch_logged[slot] = 1u;
			dftrace_near_event("antic_glyph_scanline", slot, pc);
		}
	}
	if (pc == dftrace_pc_near_erase) {
		dftrace_near_mode = 1u;
		dftrace_near_event("erase_begin", 0u, pc);
	}
	else if (pc == dftrace_pc_near_render) {
		dftrace_near_mode = 2u;
		dftrace_near_event("render_begin", 0u, pc);
	}
	if (dftrace_near_mode != 0u && dftrace_previous_pc != 0u &&
		MEMORY_mem[dftrace_previous_pc] == 0xb1u &&
		MEMORY_mem[(dftrace_previous_pc + 1u) & 0xffffu] == (dftrace_dst_ptr & 0xffu))
		dftrace_near_event(dftrace_near_mode == 1u ? "erase_attempt" : "render_attempt",
			x_register, pc);
	if (dftrace_near_mode != 0u && dftrace_previous_pc != 0u &&
		MEMORY_mem[dftrace_previous_pc] == 0x91u &&
		MEMORY_mem[(dftrace_previous_pc + 1u) & 0xffffu] == (dftrace_dst_ptr & 0xffu))
		dftrace_near_event(dftrace_near_mode == 1u ? "erase_write_after" : "render_write_after",
			x_register, pc);
	if (dftrace_near_mode != 0u && dftrace_previous_pc != 0u &&
		MEMORY_mem[dftrace_previous_pc] == 0x60u) {
		dftrace_near_event(dftrace_near_mode == 1u ? "erase_end" : "render_end", 0u, pc);
		dftrace_near_mode = 0u;
	}
}

static int dftrace_transient_character_owner(unsigned address)
{
	unsigned slot;
	for (slot = 0u; slot < 5u; ++slot) {
		unsigned owned;
		if ((MEMORY_mem[dftrace_effect_rendered_mask] & (1u << slot)) == 0u)
			continue;
		owned = MEMORY_mem[dftrace_effect_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_effect_screen_hi + slot] << 8);
		if (owned == address)
			return 1;
	}
	if ((MEMORY_mem[dftrace_entity_active_mask] & 1u) != 0u &&
		MEMORY_mem[dftrace_entity_screen_hi] != 0u) {
		unsigned owned = MEMORY_mem[dftrace_entity_screen_lo] |
			((unsigned) MEMORY_mem[dftrace_entity_screen_hi] << 8);
		if (owned == address || owned + 1u == address)
			return 1;
	}
	for (slot = 0u; slot < DFTRACE_PROJECTILE_SLOT_COUNT; ++slot) {
		unsigned owned;
		if (MEMORY_mem[dftrace_projectile_rendered + slot] == 0u)
			continue;
		owned = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
		if (owned == address)
			return 1;
	}
	return 0;
}

static void dftrace_snapshot_transient_effect_orphans(DFTraceFrame *frame)
{
	unsigned address;
	frame->transient_effect_orphan_cells = 0u;
	frame->stale_debris_projectile_restores = 0u;
	frame->transient_effect_first_address = 0u;
	frame->transient_effect_first_code = 0u;
	frame->transient_effect_first_writer_pc = 0u;
	frame->transient_effect_first_writer_x = 0u;
	for (address = DFTRACE_DIVIDER_SCREEN;
		address < DFTRACE_DIVIDER_SCREEN + 40u; ++address)
		if (dftrace_is_transient_effect_code(MEMORY_mem[address]) &&
			!dftrace_transient_character_owner(address)) {
			if ((MEMORY_mem[address] & 0x7fu) >= 110u &&
				(MEMORY_mem[address] & 0x7fu) < 118u &&
				dftrace_character_last_writer[address] == dftrace_pc_projectile_restore)
				++frame->stale_debris_projectile_restores;
			if (frame->transient_effect_orphan_cells == 0u) {
				frame->transient_effect_first_address = address;
				frame->transient_effect_first_code = MEMORY_mem[address];
				frame->transient_effect_first_writer_pc =
					dftrace_character_last_writer[address];
				frame->transient_effect_first_writer_x =
					dftrace_character_last_writer_x[address];
			}
			++frame->transient_effect_orphan_cells;
		}
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address)
		if (dftrace_is_transient_effect_code(MEMORY_mem[address]) &&
			!dftrace_transient_character_owner(address)) {
			if ((MEMORY_mem[address] & 0x7fu) >= 110u &&
				(MEMORY_mem[address] & 0x7fu) < 118u &&
				dftrace_character_last_writer[address] == dftrace_pc_projectile_restore)
				++frame->stale_debris_projectile_restores;
			if (frame->transient_effect_orphan_cells == 0u) {
				frame->transient_effect_first_address = address;
				frame->transient_effect_first_code = MEMORY_mem[address];
				frame->transient_effect_first_writer_pc =
					dftrace_character_last_writer[address];
				frame->transient_effect_first_writer_x =
					dftrace_character_last_writer_x[address];
			}
			++frame->transient_effect_orphan_cells;
		}
}

static void dftrace_snapshot_transient_effect_coordinates(DFTraceFrame *frame)
{
	unsigned active = MEMORY_mem[dftrace_effect_active_mask];
	unsigned slot;
	frame->transient_effect_coordinate_wraps = 0u;
	for (slot = 0u; slot < 5u; ++slot) {
		unsigned bit = 1u << slot;
		unsigned y = MEMORY_mem[dftrace_effect_y + slot];
		if ((active & bit) != 0u &&
			(dftrace_previous_effect_active_mask & bit) != 0u &&
			((dftrace_previous_effect_y[slot] >= 240u && y < 4u) ||
			 (dftrace_previous_effect_y[slot] < 4u && y >= 240u)))
			++frame->transient_effect_coordinate_wraps;
		dftrace_previous_effect_y[slot] = y;
	}
	dftrace_previous_effect_active_mask = active;
}

static void dftrace_pairshot_rotate_begin(void)
{
	unsigned slot = DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT;
	unsigned recycled = MEMORY_mem[dftrace_playfield_row_lo + DFTRACE_RING_ROWS - 1u] |
		((unsigned) MEMORY_mem[dftrace_playfield_row_hi + DFTRACE_RING_ROWS - 1u] << 8);
	dftrace_pairshot_recycled_count = 0u;
	while (slot-- != 0u) {
		unsigned address;
		unsigned target;
		unsigned index;
		if (MEMORY_mem[dftrace_projectile_rendered + slot] == 0u)
			continue;
		address = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
		if (address < DFTRACE_DIVIDER_SCREEN ||
			address >= DFTRACE_DIVIDER_SCREEN + 40u)
			continue;
		target = recycled + address - DFTRACE_DIVIDER_SCREEN;
		for (index = 0u; index < dftrace_pairshot_recycled_count; ++index)
			if (dftrace_pairshot_recycled_address[index] == target)
				break;
		if (index == dftrace_pairshot_recycled_count) {
			dftrace_pairshot_recycled_address[index] = target;
			++dftrace_pairshot_recycled_count;
		}
		/* Production unwinds slots 4..0.  On overlap the lowest slot is the
		 * final writer, so descending capture intentionally replaces expected. */
		dftrace_pairshot_recycled_expected[index] =
			MEMORY_mem[dftrace_projectile_backing_top + slot];
	}
}

static void dftrace_pairshot_rotate_end(DFTraceFrame *frame)
{
	unsigned index;
	frame->player_projectile_recycled_checks += dftrace_pairshot_recycled_count;
	for (index = 0u; index < dftrace_pairshot_recycled_count; ++index)
		if (MEMORY_mem[dftrace_pairshot_recycled_address[index]] !=
			dftrace_pairshot_recycled_expected[index])
			++frame->player_projectile_stale_cells;
	dftrace_pairshot_recycled_count = 0u;
}

static void dftrace_set_input(unsigned stick, unsigned trigger)
{
	dftrace_input_stick = stick & 0x0fu;
	dftrace_input_trigger = trigger != 0u;
	PIA_PORT_input[0] = (PIA_PORT_input[0] & 0xf0u) | (stick & 0x0fu);
	GTIA_TRIG[0] = (UBYTE) (trigger != 0);
}

static DFTracePhysicalBounds dftrace_player_physical_bounds(void)
{
	DFTracePhysicalBounds result;
	unsigned row;
	unsigned first = 0xffffffffu;
	unsigned last = 0u;
	unsigned size;
	memset(&result, 0, sizeof(result));
	/* The PlayerFighter is P0 alone since 800322b (2026-09-29): P3 is the
	 * capsule's plane and the death explosion's outer mask, and the game no
	 * longer mirrors player_x into HPOSP3, so the former P0/P3 pair test made
	 * these bounds invalid on every frame (chore/contact-scenario-redesign). */
	for (row = 0u; row < 256u; ++row) {
		if (MEMORY_mem[0x3c00u + row] == 0u)
			continue;
		if (first == 0xffffffffu)
			first = row;
		last = row;
	}
	if (first == 0xffffffffu || first < DFTRACE_CAPTURE_DMA_Y_OFFSET)
		return result;
	size = GTIA_SIZEP0 & 3u;
	result.valid = 1u;
	result.left = GTIA_HPOSP0;
	result.right = result.left + 8u * (size == 1u ? 2u : size == 3u ? 4u : 1u) - 1u;
	result.dma_top = first;
	result.dma_bottom = last;
	result.top = first - DFTRACE_CAPTURE_DMA_Y_OFFSET;
	result.bottom = last - DFTRACE_CAPTURE_DMA_Y_OFFSET;
	return result;
}

static DFTracePhysicalBounds dftrace_bolt_physical_bounds(unsigned slot,
	unsigned display_list_lo)
{
	DFTracePhysicalBounds result;
	unsigned pointer;
	unsigned base;
	unsigned column;
	unsigned character_top = 0xffffffffu;
	unsigned instruction = 0u;
	unsigned row;
	memset(&result, 0, sizeof(result));
	if (slot >= 3u)
		return result;
	pointer = MEMORY_mem[dftrace_broad_row_lo + slot] |
		((unsigned) MEMORY_mem[dftrace_broad_row_hi + slot] << 8);
	/* M6 stage 1b (docs/plans/m6-gauges.md §2.2): a list is the divider (byte
	 * 0), the 27 ring rows (byte 3 on), the HUD's line (byte 84) and a JMP;
	 * the lists' 7-line header is shared, before list A. Since VS65-8 S the
	 * frame enters at the header (lines 8-14), so the divider is line 15 and
	 * the HUD 239-246: one scanline (DFTRACE_PMG_Y_SHIFT) above M6's. */
	base = 0x7f00u + display_list_lo;
	if ((MEMORY_mem[base + 85u] | ((unsigned) MEMORY_mem[base + 86u] << 8)) == pointer) {
		character_top = 232u - DFTRACE_PMG_Y_SHIFT;
		instruction = base + 84u;
	}
	else if ((MEMORY_mem[base + 1u] | ((unsigned) MEMORY_mem[base + 2u] << 8)) == pointer) {
		character_top = 8u - DFTRACE_PMG_Y_SHIFT;
		instruction = base;
	}
	else for (row = 0u; row < DFTRACE_RING_ROWS; ++row) {
		unsigned address = MEMORY_mem[base + 4u + row * 3u] |
			((unsigned) MEMORY_mem[base + 5u + row * 3u] << 8);
		if (address == pointer) {
			character_top = 16u - DFTRACE_PMG_Y_SHIFT + row * 8u;
			instruction = base + 3u + row * 3u;
			break;
		}
	}
	if (character_top == 0xffffffffu)
		return result;
	/* Multiple bolts can share a row. The renderer's published footprint
	 * token names this slot's pair; scanning the row picks a different bolt. */
	column = MEMORY_mem[dftrace_broad_state + 21u + slot];
	if (column == 0u || column > 39u) return result;
	--column;
	if ((MEMORY_mem[pointer + column] & 0x7fu) != 126u ||
		(MEMORY_mem[pointer + column + 1u] & 0x7fu) != 127u)
		return result;
	result.glyph_first_row = 0xffffffffu;
	for (row = 0u; row < 8u; ++row) {
		unsigned left = MEMORY_mem[DFTRACE_CHARSET + 126u * 8u + row];
		unsigned right = MEMORY_mem[DFTRACE_CHARSET + 127u * 8u + row];
		if (left == 0u && right == 0u)
			continue;
		if (result.glyph_first_row == 0xffffffffu)
			result.glyph_first_row = row;
		result.glyph_last_row = row;
	}
	if (result.glyph_first_row == 0xffffffffu)
		return result;
	result.valid = 1u;
	result.left = 48u + column * 4u;
	result.right = result.left + 7u;
	result.top = character_top + result.glyph_first_row;
	result.bottom = character_top + result.glyph_last_row;
	result.physical_pointer = pointer;
	result.display_list = base;
	result.display_instruction = instruction;
	result.screen_column = column;
	result.code_left = MEMORY_mem[pointer + column];
	result.code_right = MEMORY_mem[pointer + column + 1u];
	result.cache_top = MEMORY_mem[dftrace_broad_raster_top + slot];
	return result;
}

/* Re-enter the unmodified production capital traversal. Only the Director
 * admission boundary is accelerated: every hull state change, drain, COMPLETE
 * reconstruction and OPEN re-entry remains guest code. */
static int dftrace_reentry_policy(void)
{
	return strncmp(dftrace_policy, "pairshot-reentry-", 17u) == 0 ||
		strcmp(dftrace_policy, "booster-reentry") == 0;
}

/* Test-only PMG visibility laboratory. This deliberately runs after the
 * guest renderer, so the next complete ANTIC raster contains only this fixed
 * missile object. It never enters the production XEX. */
static int dftrace_pmg_lab_variant(void)
{
	return strcmp(dftrace_policy, "pmg-lab-fifth-player") == 0 ||
		strcmp(dftrace_policy, "pmg-lab-ordinary-missiles") == 0 ||
		strcmp(dftrace_policy, "pmg-lab-single-missile") == 0;
}

static void dftrace_publish_pmg_lab(void)
{
	unsigned row;
	unsigned value = 0xf0u;
	if (!dftrace_pmg_lab_variant())
		return;
	/* $3b00 is PMBASE+$300: the exact production missile DMA page. */
	for (row = 0u; row < 256u; ++row)
		MEMORY_mem[0x3b00u + row] = 0u;
	if (strcmp(dftrace_policy, "pmg-lab-single-missile") == 0)
		value = 0x10u;
	for (row = 0u; row < 16u; ++row)
		MEMORY_mem[0x3b00u + 120u + row] = (UBYTE) value;
	/* Use the emulator's real GTIA write path: direct cached-variable writes do
	 * not update its horizontal raster pointers and are not hardware-equivalent. */
	GTIA_PutByte(GTIA_OFFSET_HPOSM0, 94u);
	GTIA_PutByte(GTIA_OFFSET_HPOSM1, 96u);
	GTIA_PutByte(GTIA_OFFSET_HPOSM2, 98u);
	GTIA_PutByte(GTIA_OFFSET_HPOSM3, 100u);
	GTIA_PutByte(GTIA_OFFSET_GRACTL, 0x03u);
	if (strcmp(dftrace_policy, "pmg-lab-fifth-player") == 0) {
		GTIA_PutByte(GTIA_OFFSET_SIZEM, 0x00u);
		GTIA_PutByte(GTIA_OFFSET_PRIOR, 0x10u);
	}
	else if (strcmp(dftrace_policy, "pmg-lab-ordinary-missiles") == 0) {
		GTIA_PutByte(GTIA_OFFSET_SIZEM, 0x00u);
		GTIA_PutByte(GTIA_OFFSET_PRIOR, 0x00u);
	}
	else {
		/* M0 only, fourfold width; P0-P3 graphics and colours are untouched. */
		GTIA_PutByte(GTIA_OFFSET_SIZEM, 0x03u);
		GTIA_PutByte(GTIA_OFFSET_PRIOR, 0x00u);
	}
	++dftrace_pmg_lab_presentations;
}

static void dftrace_prepare_pairshot_reentry(unsigned frame)
{
	unsigned sector;
	unsigned target_cycles;
	unsigned fighter_frames;
	if (!dftrace_reentry_policy())
		return;
	target_cycles = strcmp(dftrace_policy, "booster-reentry") == 0 ? 3u : 5u;
	fighter_frames = strcmp(dftrace_policy, "booster-reentry") == 0 ? 480u : 180u;
	sector = MEMORY_mem[dftrace_sector_state];
	/* Keep one continuous gameplay generation alive for all requested traversals;
	 * collision/update/render code still executes, but cannot end the replay. */
	MEMORY_mem[dftrace_broad_state + 29u] = 10u;
	MEMORY_mem[dftrace_player_lifecycle + 2u] = 2u;
	if (!dftrace_pairshot_reentry_initialised) {
		dftrace_pairshot_reentry_prior_sector = sector;
		dftrace_pairshot_reentry_open_frame = frame;
		dftrace_pairshot_reentry_initialised = 1;
	}
	else if (dftrace_pairshot_reentry_prior_sector != 7u && sector == 7u) {
		++dftrace_pairshot_reentry_cycles;
		dftrace_pairshot_reentry_open_frame = frame;
	}
	if (sector == 7u)
		MEMORY_mem[dftrace_director_state + 8u] = 0x40u;
	if (sector == 7u && dftrace_pairshot_reentry_cycles < target_cycles &&
		frame - dftrace_pairshot_reentry_open_frame >= fighter_frames) {
		MEMORY_mem[dftrace_sector_state] = 0u;
		MEMORY_mem[dftrace_corridor_phase] = 0u;
		MEMORY_mem[dftrace_corridor_phase_hi] = 0u;
		MEMORY_mem[dftrace_broad_visible_scrolls] = 0u;
		MEMORY_mem[dftrace_capital_drain_rows] = 0u;
		/* The diagnostic is not the final-game terminal capital sector. */
		MEMORY_mem[dftrace_director_state + 8u] &= 0xfeu;
		sector = 0u;
	}
	dftrace_pairshot_reentry_prior_sector = sector;
}

/* chore/contact-scenario-redesign. Level 1 opens with its fighter phase, so a
 * contact session reaches its capital sector only after it. Until the sector
 * first leaves OPEN (7), sweep with FIRE held on the session's preamble row
 * while the observer holds the native respawn invulnerability
 * (PLAYER_LIFECYCLE 2, its timer at 2): a contact gate, not a survival gate.
 * Once the sector has opened nothing is written again; the held timer runs out
 * through tick_respawn_invulnerability two frames later, and the contact
 * clauses then assert the full hull, three lives and no invulnerability on the
 * hit frame. No release byte is patched. */
static int dftrace_contact_preamble(unsigned frame, unsigned x, unsigned y,
	unsigned *stick, unsigned *trigger)
{
	static int seen_open;
	static int sector_opened;
	unsigned sector = MEMORY_mem[dftrace_sector_state];
	if (dftrace_contact_preamble_row == 0u || sector_opened)
		return 0;
	if (dftrace_contact_preamble_until_boss) {
		/* Release the native respawn before the final OPEN tail enters the
         * checked boss read: the HUD must be stable during installation. */
        unsigned row = dftrace_sector_row == 0u ? 0u :
            MEMORY_mem[dftrace_sector_row] | ((unsigned) MEMORY_mem[dftrace_sector_row + 1u] << 8);
        if (dftrace_boss_active() || (dftrace_director_sector != 0u &&
            MEMORY_mem[dftrace_director_sector] == 6u && row >= 96u)) {
            sector_opened = 1; return 0;
        }
	}
	else if (sector == 7u)
		seen_open = 1;
	else if (seen_open) {
		sector_opened = 1;
		return 0;
	}
	MEMORY_mem[dftrace_player_lifecycle] = 2u;
	MEMORY_mem[dftrace_player_lifecycle + 2u] = 2u;
	/* Respawn requires FIRE release before its next accepted edge. */
    *trigger = dftrace_contact_preamble_until_boss ? 1u : 0u;
	*stick = ((frame / 72u) & 1u) == 0 ? (x < 154u ? 0x07u : 0x0fu) :
		(x > 94u ? 0x0bu : 0x0fu);
	if (y > dftrace_contact_preamble_row)
		*stick &= 0x0eu;
	else if (y < dftrace_contact_preamble_row)
		*stick &= 0x0du;
	return 1;
}

/* feat/boss-order-scale (decision AW): the beam escape on the drawn ship,
 * x .. x + 15 - shared by the damaged contact bot and the "-dodge" aiming
 * bots. A warned or running beam is near when its centre is within 20 HPOS of
 * the ship's centre (dx = hpos - x - 6; over the ship at -9..9). Beams on both
 * sides and none over the ship: hold in the gap. Otherwise the nearest beam
 * decides: away from it, if that way leaves the ship clear inside its limits
 * (48 / 200) with 12 HPOS to spare for the band's drift - regions 1 and 3
 * carry a beam 1 HPOS every 2 frames, onto a ship parked at the limit
 * (MEASURED: R1, warned at 71, at 63 three frames into the beam); if not, it
 * crosses the beam while the beam only warns (or is already over the ship),
 * else holds. Returns the stick, or 0 when no beam is near. */
#define DFTRACE_BEAM_DRIFT_SPARE 12
static unsigned dftrace_beam_escape(unsigned x)
{
	int left = 0, right = 0, near_dx = 0, near_hpos = 0, near_state = 0, near_abs = 99, dir, over;
	unsigned beam;
	for (beam = 0u; beam < 4u; ++beam) {
		unsigned state = MEMORY_mem[dftrace_laser_state + beam];
		unsigned hpos = MEMORY_mem[dftrace_laser_hpos + beam];
		int dx = (int) hpos - 6 - (int) x;
		int size = dx < 0 ? -dx : dx;
		if ((state != 1u && state != 2u) || hpos == 0u || size >= 20)
			continue;
		if (dx >= 0) left = 1; else right = 1;
		if (size < near_abs) {
			near_abs = size;
			near_dx = dx;
			near_hpos = (int) hpos;
			near_state = (int) state;
		}
	}
	if (!left && !right)
		return 0u;
	over = near_dx >= -9 && near_dx <= 9;
	if (left && right && !over)
		return 0x0fu;
	dir = near_dx >= 0 ? -1 : 1;
	if ((dir < 0 && near_hpos - 16 - DFTRACE_BEAM_DRIFT_SPARE < 48) ||
		(dir > 0 && near_hpos + 4 + DFTRACE_BEAM_DRIFT_SPARE > 200))
		dir = near_state == 1 || over ? -dir : 0;
	if ((dir < 0 && x <= 48u) || (dir > 0 && x >= 200u))
		dir = 0;
	return dir < 0 ? 0x0bu : dir > 0 ? 0x07u : 0x0fu;
}

static void dftrace_set_gameplay_input(unsigned frame)
{
	unsigned stick = 0x0f;
	unsigned trigger = frame <= dftrace_fire_delay ? 1 : 0;
	unsigned x = MEMORY_mem[dftrace_player_x];
	unsigned y = MEMORY_mem[dftrace_player_y];
	int pairshot_speed = strncmp(dftrace_policy, "pairshot-speed-", 15u) == 0;
	int pairshot_reentry = strncmp(dftrace_policy, "pairshot-reentry-", 17u) == 0;
	int booster_reentry = strcmp(dftrace_policy, "booster-reentry") == 0;
	/* DIAGNOSTIC ONLY: host RAM lives top-up; zero guest code instrumentation
     * does not mean zero guest state writes. Never release evidence. */
	if (dftrace_hold_player_lives != 0u &&
        (strncmp(dftrace_policy, "l2-", 3) != 0 ||
         MEMORY_mem[dftrace_player_lifecycle + 1u] < dftrace_hold_player_lives))
		MEMORY_mem[dftrace_player_lifecycle + 1u] =
			(UBYTE) dftrace_hold_player_lives;
	if (dftrace_pokes != NULL) {
		const char *cursor = dftrace_pokes;
		while (*cursor != '\0') {
			char *end;
			unsigned long at = strtoul(cursor, &end, 10);
			if (*end != ':') break;
			cursor = end + 1;
			while (*cursor != '\0' && *cursor != ';') {
				unsigned long address = strtoul(cursor, &end, 16);
				unsigned long value;
				if (*end != '=') break;
				value = strtoul(end + 1, &end, 16);
				if (at == frame) MEMORY_mem[address & 0xffffu] = (UBYTE) value;
				cursor = *end == ',' ? end + 1 : end;
			}
			if (*cursor == ';') ++cursor; else break;
		}
	}
	dftrace_prepare_pairshot_reentry(frame);
	if (pairshot_speed) {
		/* Eight isolated tap allocations, then >=1000 held frames, a 150-frame
		 * release, and a second long hold exercise pause/resume and pool reuse. */
		if (frame < 104u)
			trigger = frame >= 8u && frame < 104u && (frame - 8u) % 12u == 0u ? 0u : 1u;
		else if (frame < 1704u)
			trigger = 0u;
		else if (frame < 1854u)
			trigger = 1u;
		else
			trigger = 0u;
	}
	else if (pairshot_reentry) {
		/* Isolated taps establish a pre-capital baseline; held FIRE then spans
		 * every traversal and all five fighter re-entry windows. Each re-entry
		 * also gets a 30-frame release/resume interval after its first 60 frames. */
		unsigned open_age = frame - dftrace_pairshot_reentry_open_frame;
		if (MEMORY_mem[dftrace_sector_state] == 7u &&
			dftrace_pairshot_reentry_cycles != 0u && open_age >= 60u && open_age < 90u)
			trigger = 1u;
		else
			trigger = frame >= 8u && frame < 80u && (frame - 8u) % 12u == 0u ? 0u :
				frame >= 96u ? 0u : 1u;
	}
	/* PairShot timing fixtures keep all gameplay and enemy scheduling native;
	 * only the already-approved booster mode is held to isolate each weapon. */
	if (strcmp(dftrace_policy, "pairshot-normal") == 0 ||
		strcmp(dftrace_policy, "pairshot-speed-normal") == 0 ||
		strcmp(dftrace_policy, "pairshot-reentry-normal") == 0)
		MEMORY_mem[dftrace_entity_state + 2u] = 0u;
	else if (strcmp(dftrace_policy, "pairshot-rapid") == 0 ||
		strcmp(dftrace_policy, "pairshot-spread") == 0 ||
		strcmp(dftrace_policy, "pairshot-speed-rapid") == 0 ||
		strcmp(dftrace_policy, "pairshot-speed-spread") == 0 ||
		strcmp(dftrace_policy, "pairshot-reentry-rapid") == 0 ||
		strcmp(dftrace_policy, "pairshot-reentry-spread") == 0) {
		MEMORY_mem[dftrace_entity_state + 2u] =
			(strcmp(dftrace_policy, "pairshot-rapid") == 0 ||
			 strcmp(dftrace_policy, "pairshot-speed-rapid") == 0 ||
			 strcmp(dftrace_policy, "pairshot-reentry-rapid") == 0) ? 3u : 4u;
		MEMORY_mem[dftrace_entity_timer + 2u] = 0xf4u;
		MEMORY_mem[dftrace_entity_move_accumulator + 2u] = 1u;
		MEMORY_mem[dftrace_entity_owner + 2u] = 1u;
		MEMORY_mem[dftrace_entity_hp + 2u] = 17u;
	}
	if (dftrace_contact_preamble(frame, x, y, &stick, &trigger))
		;	/* the preamble owns this frame's input */
	else if (dftrace_pickup_sequence_prefix != NULL &&
        dftrace_pickup_sequence_count < 16u &&
        MEMORY_mem[dftrace_entity_state + 1u] != 0u) {
        /* This dedicated raster fixture must not chase/occlude its capsule.
         * Ordinary input only: release FIRE and park clear while it is queued
         * or drawn, then resume the collection bot after sixteen captures. */
        trigger = 1u;
        stick = x < 200u ? 0x07u : 0x0fu;
        if (y < DFTRACE_PLAYER_MAX_Y) stick &= 0x0du;
    }
    else if (strcmp(dftrace_policy, "capital-contact-allied") == 0 ||
		strcmp(dftrace_policy, "capital-contact-hostile") == 0) {
		unsigned slot;
		unsigned target_owner = strcmp(dftrace_policy, "capital-contact-hostile") == 0;
		/* The accepted slalom hulls can touch the old edge positions before
		 * the bolt. Isolate projectile geometry in the clear middle corridor. */
		unsigned target_x = 124u;
		/* NORMAL Allied already aligns on the original centre approach.
         * Hostile and HARD need staging before the faster encounter. */
        int exact_geometry = target_owner ||
            (dftrace_capital_contact_limit == 32u && dftrace_difficulty == 2u);
		/* Drive from reconstructed displayed PMG/screen bounds, never BROAD_Y or
		 * scenario names. player_y is the PMG DMA index + DFTRACE_PMG_Y_SHIFT
		 * (VS65-16), hence the final +8 and the shift on the displayed path. */
		int target_y = exact_geometry ? 112 : target_owner ? 102 : 112;
		for (slot = 0u; slot < 3u; ++slot) {
			unsigned state = MEMORY_mem[dftrace_broad_state + slot];
			if ((state == 1u || state == 2u) &&
				MEMORY_mem[dftrace_broad_state + 3u + slot] == target_owner) {
				if (!exact_geometry && state == 1u && MEMORY_mem[dftrace_broad_raster_top + slot] != 0u) {
					int bolt_top = MEMORY_mem[dftrace_broad_raster_top + slot];
					int player_top;
					if (dftrace_capital_contact_mode == 0u)
						player_top = bolt_top + 5;
					else if (dftrace_capital_contact_mode == 1u)
						player_top = bolt_top - 4;
					else if (dftrace_capital_contact_mode == 2u)
						player_top = bolt_top - 14;
					else
						player_top = bolt_top + 6;
					target_y = player_top + (int) DFTRACE_CAPTURE_DMA_Y_OFFSET;
				}
				else if (state == 2u) {
					DFTracePhysicalBounds bolt = dftrace_bolt_physical_bounds(slot,
						MEMORY_mem[dftrace_active_dlist_lo]);
					if (!bolt.valid)
						bolt = dftrace_bolt_physical_bounds(slot,
							dftrace_displayed_dlist_lo);
					if (bolt.valid) {
						int player_top;
						if (dftrace_capital_contact_mode == 0u)
							player_top = (int) bolt.bottom;
						else if (dftrace_capital_contact_mode == 1u)
							player_top = (int) bolt.top - 4;
						else if (dftrace_capital_contact_mode == 2u)
							player_top = (int) bolt.top - 14;
						else
							player_top = (int) bolt.bottom + 1;
						target_y = player_top + (int) DFTRACE_CAPTURE_DMA_Y_OFFSET +
							(int) DFTRACE_PMG_Y_SHIFT;
					}
				}
				break;
			}
		}
		/* The production schedule launches Allied first.  In Hostile sessions,
		 * evade that non-target bolt by the nearest exact vertical near-miss,
		 * then return to the requested physical row before the Hostile arrives.
		 * Only joystick input is changed; no guest state is seeded. */
		for (slot = 0u; slot < 3u; ++slot) {
			unsigned state = MEMORY_mem[dftrace_broad_state + slot];
			unsigned owner = MEMORY_mem[dftrace_broad_state + 3u + slot];
			DFTracePhysicalBounds bolt;
			unsigned approaching;
			int desired_top;
			int above;
			int below;
			if (owner == target_owner || state == 0u)
				continue;
			if (state == 1u) {
				/* The Hostile policy already starts on its safe pre-position row. */
				break;
			}
			if (state != 2u)
				continue;
			bolt = dftrace_bolt_physical_bounds(slot,
				MEMORY_mem[dftrace_active_dlist_lo]);
			if (!bolt.valid)
				continue;
			approaching = owner == 0u ?
				bolt.left <= target_x + 15u && bolt.right + 64u >= target_x :
				bolt.right >= target_x && bolt.left <= target_x + 15u + 64u;
			if (!approaching)
				continue;
			desired_top = target_y - (int) DFTRACE_CAPTURE_DMA_Y_OFFSET;
			if (desired_top + 14 < (int) bolt.top || desired_top > (int) bolt.bottom)
				continue;
			/* Leave two additional scanlines for the one-frame input/display
			 * publication latency; the qualified target still uses exact bounds. */
			above = (int) bolt.top - 17;
			below = (int) bolt.bottom + 3;
			if ((desired_top > above ? desired_top - above : above - desired_top) <=
				(desired_top > below ? desired_top - below : below - desired_top))
				target_y = above + (int) DFTRACE_CAPTURE_DMA_Y_OFFSET;
			else
				target_y = below + (int) DFTRACE_CAPTURE_DMA_Y_OFFSET;
			break;
		}
		if (target_y < 40) target_y = 40;
		if (target_y > (int) DFTRACE_PLAYER_MAX_Y)
			target_y = (int) DFTRACE_PLAYER_MAX_Y;
		/* Align vertically before entering the bolt's horizontal sweep.
		 * Warning rows scroll rapidly; wait at a neutral row until launch. */
		if (exact_geometry && (int) y != target_y)
			target_x = target_owner ? 84u : 164u;
		if (x < target_x)
			stick = 0x07u;
		else if (x > target_x)
			stick = 0x0bu;
		if ((int) y > target_y)
			stick &= 0x0eu;
		else if ((int) y < target_y)
			stick &= 0x0du;
	}
	else if (strcmp(dftrace_policy, "vertical-boundary") == 0) {
		static int reached_top;
		trigger = 1u;
		if (!reached_top) {
			if (y > DFTRACE_PLAYER_MIN_Y)
				stick = 0x0eu;
			else
				reached_top = 1;
		}
		if (reached_top && y < DFTRACE_PLAYER_MAX_Y)
			stick = 0x0du;
	}
	else if (strcmp(dftrace_policy, "lower-contact-hostile") == 0) {
		unsigned slot;
		unsigned target_y = DFTRACE_PLAYER_MAX_Y;
		trigger = 1u;
		for (slot = 0u; slot < 3u; ++slot) {
			unsigned state = MEMORY_mem[dftrace_broad_state + slot];
			unsigned owner = MEMORY_mem[dftrace_broad_state + 3u + slot];
			unsigned shell_y = MEMORY_mem[dftrace_broad_state + 12u + slot];
			if ((state == 1u || state == 2u) && owner == 1u && shell_y >= 191u) {
				target_y = shell_y - 7u;
				if (target_y > DFTRACE_PLAYER_MAX_Y)
					target_y = DFTRACE_PLAYER_MAX_Y;
				break;
			}
		}
		if (y > target_y + 1u)
			stick = 0x0eu;
		else if (y + 1u < target_y)
			stick = 0x0du;
	}
	else if (strcmp(dftrace_policy, "lower-contact-allied") == 0) {
		/* chore/contact-scenario-redesign: the lower-row contact against the
		 * Allied faction. Wait on the bottom clamp at x 124; once an Allied
		 * shell sits in the lower rows (BROAD_Y >= 191), steer to the mode-1
		 * raster geometry the production collision decides in: player top =
		 * BROAD_RASTER_TOP - 4, i.e. PMG index BROAD_RASTER_TOP + 4. */
		unsigned slot;
		unsigned target_y = DFTRACE_PLAYER_MAX_Y;
		trigger = 1u;
		stick = x < 124u ? 0x07u : x > 124u ? 0x0bu : 0x0fu;
		for (slot = 0u; slot < 3u; ++slot) {
			unsigned state = MEMORY_mem[dftrace_broad_state + slot];
			unsigned owner = MEMORY_mem[dftrace_broad_state + 3u + slot];
			unsigned shell_y = MEMORY_mem[dftrace_broad_state + 12u + slot];
			if ((state == 1u || state == 2u) && owner == 0u && shell_y >= 191u) {
				target_y = MEMORY_mem[dftrace_broad_raster_top + slot] + 4u;
				if (target_y > DFTRACE_PLAYER_MAX_Y)
					target_y = DFTRACE_PLAYER_MAX_Y;
				break;
			}
		}
		if (y > target_y)
			stick = (stick & 0x0cu) | 0x02u;
		else if (y < target_y)
			stick = (stick & 0x0cu) | 0x01u;
	}
	else if (strcmp(dftrace_policy, "laser-dodge") == 0) {
		/* M5b-S4b (owner decision Q10): the tier-4 fixture's worst case on the
		 * emulator - keep firing and stay clear of every laser on screen, so the
		 * four beams keep firing over a live player: steer to the x in 56-200
		 * farthest from each shown beam. */
		unsigned candidate;
		unsigned best = x;
		int best_distance = -1;
		for (candidate = 56u; candidate <= 200u; candidate += 4u) {
			int nearest = 255;
			unsigned laser;
			for (laser = 0u; laser < 4u && dftrace_laser_state != 0u; ++laser) {
				unsigned hpos = MEMORY_mem[dftrace_laser_hpos + laser];
				if (MEMORY_mem[dftrace_laser_state + laser] != 0u && hpos != 0u) {
					int distance = (int) candidate + 8 - (int) hpos - 2;
					if (distance < 0) distance = -distance;
					if (distance < nearest) nearest = distance;
				}
			}
			if (nearest > best_distance) {
				best_distance = nearest;
				best = candidate;
			}
		}
		stick = x < best ? 0x07u : x > best ? 0x0bu : 0x0fu;
	}
	else if (strcmp(dftrace_policy, "lower-contact-laser") == 0 && !dftrace_laser_after_contact(frame)) {
		/* M5b-S4b (docs/plans/boss-lasers.md §7): the sweep bot plays the level;
		 * in the boss sector, once a laser warns or fires on screen while the
		 * player is ALIVE with no damage cooldown, it steers under that beam on
		 * the bottom clamp - the beam's span inside the 8-HPOS envelope - and
		 * waits for the beam. */
		unsigned laser;
		int target = -1;
		/* feat/sector-flow (class (a), docs/plans/sector-flow.md): the bot
		 * seeks a beam - a running laser or the lens park below - only with a
		 * whole hull (health 10 of the canonical 0-10), and keeps clear of one
		 * while damaged, so its first laser contact meets ten units. The
		 * shorter road brought the fighter into the boss at health 3 after a
		 * Bomber hit (MEASURED: 10 -> 3 at 2,606, the beam at 3,166). */
		/* fix/interceptor-speed (class (a), the owner's answer Q6b of
		 * 2026-10-14): and no shield running (the pickup booster's state 5,
		 * WEAPON_PICKUP_STATE_SHIELD): a shield absorbs the beam's call, so a
		 * shielded first contact meets no ten units (MEASURED: a shield
		 * picked up in the boss sector at 3,811, the beam's call at 3,952,
		 * health 3 -> 3). */
		int hold_any = dftrace_laser_hold_offset();
		unsigned whole = hold_any != 0 || (MEMORY_mem[dftrace_broad_state + 29u] == 10u &&
			MEMORY_mem[dftrace_entity_state + 2u] != 5u);
		if (whole && dftrace_boss_active() && dftrace_laser_state != 0u && dftrace_laser_hpos != 0u &&
			MEMORY_mem[dftrace_player_lifecycle] == 0u &&
			(hold_any != 0 || MEMORY_mem[dftrace_broad_state + 30u] == 0u)) {
			for (laser = 0u; laser < 4u; ++laser) {
				unsigned state = MEMORY_mem[dftrace_laser_state + laser];
				unsigned hpos = MEMORY_mem[dftrace_laser_hpos + laser];
				if ((state == 1u || state == 2u) && hpos != 0u) {
					target = (int) hpos - (hold_any != 0 ? hold_any : 2);
					break;
				}
			}
		}
		/* S4b.4 (decision 8): before any laser is on and until the first
		 * laser hit, under the lens: its beam's left edge (centre - 2) at HPOS
		 * clock - position + 33 (MEASURED on the S4b.4 captures), the fighter
		 * two left of it, as for a running laser above. */
		int lens_park = 0;
		if (target < 0 && whole && dftrace_contact_lens_clock != 0u && dftrace_laser_contact_seen == 0u &&
			dftrace_boss_active() && dftrace_boss_shown_pos != 0u) {
			target = (int) dftrace_contact_lens_clock - 2 -
				(int) MEMORY_mem[dftrace_boss_shown_pos] + 33 - 2;
			lens_park = 1;
		}
		if (target < 0) {
			int target_right = ((frame / 72u) & 1u) == 0;
			int threat = 0;
			stick = target_right ? (x < 154u ? 0x07u : 0x0fu) :
				(x > 94u ? 0x0bu : 0x0fu);
			/* QA1 lets a boss shot fall down its gun's recess and leave the
			 * band in that column: until a laser warns, the bot steps away
			 * from a boss shot coming down on it, so it meets the beam whole
			 * (the clause's ten units from full health). Slots 5-9. */
			/* feat/boss-order-scale (the owner's decision AW, 2026-10-16:
			 * hostile shots and beams meet the ship as drawn, x .. x + 15):
			 * every bot here measures a threat from the drawn ship's centre,
			 * x + 8 - a shot (2 wide) is dx = shot_x - x - 7, hitting at
			 * -8..8; a beam (4 wide) dx = hpos - x - 6, hitting at -9..9 - and
			 * keeps its windows' old margins past the hit (16 / 28 for a
			 * shot, 20 for a beam; they were 12 / 24 and 16 round x + 4,
			 * when the hit box was the ship's left 8 HPOS). Honest: a player
			 * sees the whole ship. */
			if (dftrace_boss_active() && dftrace_projectile_x != 0u &&
				dftrace_projectile_y != 0u && dftrace_projectile_active != 0u) {
				unsigned slot;
				int block_right = 0, block_left = 0;
				for (slot = 5u; slot < 10u; ++slot) {
					unsigned sy = MEMORY_mem[dftrace_projectile_y + slot];
					int dx = (int) MEMORY_mem[dftrace_projectile_x + slot] - (int) x - 7;
					if (MEMORY_mem[dftrace_projectile_active + slot] == 0u ||
						sy >= y || sy + 120u <= y || dx <= -28 || dx >= 28)
						continue;
					/* Never towards a falling shot within 24 HPOS; away from
					 * one within 12. */
					if (dx >= 0) block_right = 1; else block_left = 1;
					if (dx > -16 && dx < 16) threat = dx >= 0 ? -1 : 1;
				}
				if (block_right && (stick & 0x08u) == 0u) stick |= 0x08u;
				if (block_left && (stick & 0x04u) == 0u) stick |= 0x04u;
			}
			/* feat/interceptor-armour (class (a), the owner's answer 4 of
			 * 2026-10-12): on the road to the boss, the HARD hunts' Light
			 * dodge (DFTRACE_LIGHT_DODGE, an Interceptor's laser bolt, $16),
			 * widened to the Bomber's shells (weapon class BOMBER (3) << 3,
			 * $18-$1F): never towards one falling within 24 HPOS above, away
			 * from one within 12. With three-hit Interceptors the sweep stays
			 * longer in the swarm, and a Bomber shell met it there (MEASURED:
			 * ACTIVE $1A at f3,169), so it came to the lasers damaged and never
			 * sought a beam. Every slot of the pool: a Heavy's emission takes
			 * any free one, and the player's own codes never carry bit 3.
			 * This policy only: no other replay moves. */
			if (!dftrace_boss_active() && dftrace_projectile_x != 0u &&
				dftrace_projectile_y != 0u && dftrace_projectile_active != 0u) {
				unsigned slot;
				int block_right = 0, block_left = 0;
				for (slot = 0u; slot < 10u; ++slot) {
					unsigned active = MEMORY_mem[dftrace_projectile_active + slot];
					unsigned sy = MEMORY_mem[dftrace_projectile_y + slot];
					int dx = (int) MEMORY_mem[dftrace_projectile_x + slot] - (int) x - 7;
					if ((active != 0x16u && (active & 0x38u) != 0x18u) ||
						sy >= y || sy + 120u <= y || dx <= -28 || dx >= 28)
						continue;
					if (dx >= 0) block_right = 1; else block_left = 1;
					if (dx > -16 && dx < 16) threat = dx >= 0 ? -1 : 1;
				}
				if (block_right && (stick & 0x08u) == 0u) stick |= 0x08u;
				if (block_left && (stick & 0x04u) == 0u) stick |= 0x04u;
			}
			/* feat/interceptor-standoff (class (a), the owner's answer of
			 * 2026-10-11): while the boss is due - the boss sector's run-in,
			 * the world still scrolling - a debris piece from the sector
			 * before may still be falling (the entry waits for it to go,
			 * sector-flow §4), and one HARD contact costs 7 units, so the bot
			 * met the lasers damaged and never sought a beam (MEASURED: 10 ->
			 * 3 at 2,827, the entry 2,828). The same step as for a boss shot:
			 * never towards a piece above within 24 HPOS, away from one within
			 * 16 (contact is within 11, the fighter 16 HPOS wide, debris 8).
			 * Debris is entity slot 0; the Director's STATE_FLAGS ($80FE,
			 * BOSS_DUE $20) is eight bytes after STATE_SECTOR
			 * (src/c/director.c). This policy only: no other replay moves. */
			/* fix/interceptor-speed (class (a), Q6b): on the whole road, not
			 * only while the boss is due - the quicker Interceptors moved the
			 * road, and a piece met the fighter in sector 4 (MEASURED: 10 -> 3
			 * at 2,743), so it came to the boss damaged. */
			if ((MEMORY_mem[dftrace_entity_active_mask] & 1u) != 0u &&
				MEMORY_mem[dftrace_entity_y] < y) {
				int dx = (int) MEMORY_mem[dftrace_entity_x] - (int) x - 4;
				if (dx > -24 && dx < 24) {
					if (dx >= 0 && (stick & 0x08u) == 0u) stick |= 0x08u;
					if (dx < 0 && (stick & 0x04u) == 0u) stick |= 0x04u;
					if (dx > -16 && dx < 16) threat = dx >= 0 ? -1 : 1;
				}
			}
			if (threat < 0)
				stick = x > 60u ? 0x0bu : 0x07u;
			else if (threat > 0)
				stick = x < 196u ? 0x07u : 0x0bu;
			/* Damaged: out from under any warning or running beam (its span
			 * against the drawn ship, x .. x + 15, since decision AW; the
			 * 8-HPOS envelope before).
			 * fix/interceptor-speed (class (a), Q6b): or shielded (`whole`
			 * above); and the escape runs to the ship's own limits (48 / 200,
			 * PLAYER_X_MIN / MAX) - at x 60 with the beam's span at 67 the old
			 * 60 / 196 margins sent the ship right, through the beam
			 * (MEASURED at 3,952). */
			if (!whole && dftrace_boss_active() && dftrace_laser_state != 0u &&
				dftrace_laser_hpos != 0u) {
				unsigned escape = dftrace_beam_escape(x);
				if (escape != 0u)
					stick = escape;
			}
		}
		else {
			stick = (int) x < target ? 0x07u : (int) x > target ? 0x0bu : 0x0fu;
			/* fix/smoke-2026-10-07 P2 (class (a)): parked under the lens before
			 * the first laser, the fighter still steps away from a boss shot
			 * coming down on it, and never steps towards one - the sweep's test
			 * above - so it
			 * meets the beam whole: after P2's shorter post-capital path the
			 * boss's entry state let a pulse shot reach it there (MEASURED:
			 * health 10 -> 9 at 3,159, the beam at 3,354). */
			if (lens_park && dftrace_projectile_x != 0u &&
				dftrace_projectile_y != 0u && dftrace_projectile_active != 0u) {
				unsigned slot;
				int threat = 0, block_right = 0, block_left = 0;
				for (slot = 5u; slot < 10u; ++slot) {
					unsigned sy = MEMORY_mem[dftrace_projectile_y + slot];
					int dx = (int) MEMORY_mem[dftrace_projectile_x + slot] - (int) x - 7;
					if (MEMORY_mem[dftrace_projectile_active + slot] == 0u ||
						sy >= y || sy + 120u <= y || dx <= -28 || dx >= 28)
						continue;
					if (dx >= 0) block_right = 1; else block_left = 1;
					if (dx > -16 && dx < 16) threat = dx >= 0 ? -1 : 1;
				}
				if (block_right && (stick & 0x08u) == 0u) stick |= 0x08u;
				if (block_left && (stick & 0x04u) == 0u) stick |= 0x04u;
				if (threat < 0)
					stick = x > 60u ? 0x0bu : 0x07u;
				else if (threat > 0)
					stick = x < 196u ? 0x07u : 0x0bu;
			}
			if (y < DFTRACE_PLAYER_MAX_Y)
				stick &= 0x0du;
		}
	}
	else if (strncmp(dftrace_policy, "lance-script-", 13) == 0 && dftrace_boss_active() &&
		dftrace_lance_live && dftrace_lance_ready != 0u) {
		/* M6 (the owner's smoke of 97e1e6f): scripted input for the lance's
		 * gesture, as the owner played it. FIRE held through the whole fight
		 * (the ordinary fire's gate shut from the first frame: the lance must
		 * not care); the ship held at HPOS X. MODE:
		 *   late    UP added 100 frames after the lance is ready, held 120
		 *   top     UP held from the entry (the ship at its upper limit when
		 *           the lance becomes ready)
		 *   upleft / upright  UP+LEFT / UP+RIGHT added as late, no hold at X
		 *   tour-X2 late at X, then to HPOS X2 and UP again 300 frames later
		 *   gif-X2  UP for 90 frames from the first frame 100+ after readiness
		 *           with no module under the ship at X (a charge started and
		 *           fired over an empty column); 60 frames after it, to HPOS
		 *           X2 until a target is under the ship, then following that
		 *           module as the band drifts, UP for 90 frames 30 later */
		const char *mode = strchr(dftrace_policy + 13, '-');
		unsigned target_x = (unsigned) atoi(dftrace_policy + 13);
		unsigned since;
		mode = mode == NULL ? "" : mode + 1;
		if (MEMORY_mem[dftrace_lance_ready] != 0u && dftrace_lance_script_ready == 0u)
			dftrace_lance_script_ready = frame;
		since = dftrace_lance_script_ready == 0u ? 0u : frame - dftrace_lance_script_ready;
		if (strncmp(mode, "tour-", 5) == 0 && since >= 250u)
			target_x = (unsigned) atoi(mode + 5);
		if (strncmp(mode, "gif-", 4) == 0) {
			unsigned under = MEMORY_mem[dftrace_lance_module];
			unsigned count = MEMORY_mem[dftrace_boss_count];
			int up = 0;
			if (dftrace_lance_script_phase == 0u && since >= 100u && under == 0xffu &&
				dftrace_lance_script_last != 0xffu) {
				dftrace_lance_script_phase = 1u;
				dftrace_lance_script_up = frame;
			}
			if (dftrace_lance_script_phase == 1u) {
				up = frame - dftrace_lance_script_up < 90u;
				if (frame - dftrace_lance_script_up >= 150u)
					dftrace_lance_script_phase = 2u;
			}
			if (dftrace_lance_script_phase >= 2u) {
				target_x = (unsigned) atoi(mode + 4);
				if (dftrace_lance_script_phase == 2u && x + 4u >= target_x && x <= target_x + 4u &&
					under < count && MEMORY_mem[dftrace_boss_kind + under] != 4u &&
					MEMORY_mem[dftrace_lance_beam] == 0u) {
					dftrace_lance_script_lock = under;
					dftrace_lance_script_phase = 3u;
					dftrace_lance_script_up = frame + 30u;
				}
				if (dftrace_lance_script_phase == 3u && dftrace_lance_script_lock < count) {
					unsigned record = dftrace_boss_module_table + 12u * dftrace_lance_script_lock;
					unsigned column = MEMORY_mem[record] + (MEMORY_mem[record + 2u] >> 1);
					int tx = ((int) (4u * column) + 26 - (int) MEMORY_mem[dftrace_boss_shown_pos]) & ~1;
					target_x = tx < 48 ? 48u : tx > 191 ? 191u : (unsigned) tx;
					up = frame >= dftrace_lance_script_up && frame - dftrace_lance_script_up < 90u;
				}
			}
			dftrace_lance_script_last = under;
			stick = x < target_x ? 0x07u : x > target_x ? 0x0bu : 0x0fu;
			if (up)
				stick &= 0x0eu;
			trigger = 0u;
			dftrace_set_input(stick, trigger);
			return;
		}
		stick = x < target_x ? 0x07u : x > target_x ? 0x0bu : 0x0fu;
		trigger = 0u;
		if (strcmp(mode, "top") == 0)
			stick &= 0x0eu;
		else if (dftrace_lance_script_ready != 0u &&
			((since >= 100u && since < 220u) ||
			(strncmp(mode, "tour-", 5) == 0 && since >= 400u && since < 520u))) {
			if (strcmp(mode, "upleft") == 0)
				stick = 0x0au;
			else if (strcmp(mode, "upright") == 0)
				stick = 0x06u;
			else
				stick &= 0x0eu;
		}
	}
	else if ((strncmp(dftrace_policy, "boss-aim", 8) == 0 ||
		(strcmp(dftrace_policy, "lower-contact-laser") == 0 && dftrace_laser_after_contact(frame))) &&
		dftrace_boss_active() &&
		dftrace_boss_hp != 0u && dftrace_boss_shown_pos != 0u) {
		/* feat/boss-r1-tuning: the boss sector played as a player aims - fly
		 * under a live, exposed module that is a weapon or covers a live
		 * weapon (the plates that guard nothing are left standing, as the
		 * defeat rule lets a player leave them), the nearest one that is in
		 * reach now, and hold it until it falls or drifts out of reach; with
		 * none in reach, the whole-reach sweep. A player's shot leaves the
		 * fighter's centre (x + 8) and meets band column (x + 8 - 32 + p) / 4
		 * at the band position p of its arrival, so the fighter stands at
		 * 4c + 26 - p under column c's centre. No
		 * dodging (the sweep bot never dodged; lives are held). */
		unsigned now_p = MEMORY_mem[dftrace_boss_shown_pos];
		unsigned count = MEMORY_mem[dftrace_boss_count];
		/* Lead the target: a shot climbs 6 lines a frame from the fighter to
		 * the band's foot (line 88), and the band drifts one colour clock every
		 * 2 frames meanwhile (region 1's motion), turning at 0 and 63 - so aim
		 * at where the band will be when the shot arrives. */
		int lead = y > 88u && (dftrace_boss_motion_step == 0u ||
			MEMORY_mem[dftrace_boss_motion_step] != 0u) ? (int) ((y - 88u) / 6u) / 2 : 0;
		int future, dir;
		unsigned p;
		if (now_p > dftrace_aim_last_p) dftrace_aim_dir = 1;
		else if (now_p < dftrace_aim_last_p) dftrace_aim_dir = -1;
		dftrace_aim_last_p = now_p;
		dir = dftrace_aim_dir;
		future = (int) now_p + dir * lead;
		if (future > 63) future = 126 - future;
		if (future < 0) future = -future;
		p = (unsigned) future;
		unsigned alive = MEMORY_mem[dftrace_boss_alive] | (MEMORY_mem[dftrace_boss_alive + 1u] << 8);
		unsigned exposed = MEMORY_mem[dftrace_boss_exposed] | (MEMORY_mem[dftrace_boss_exposed + 1u] << 8);
		unsigned guards = 0u, i;
		int best = -1, best_distance = 1000, best_tier = 9;
		/* S5-5 (feat/boss-region-2): two aiming players for the Bastion's
		 * order puzzle - "boss-aim-careful" takes the laser cannons (the
		 * emitters) first, "boss-aim-careless" the rail guns (the pulse guns)
		 * first; each is the plain aiming bot within its preference. */
		/* S5-5 Phase B: either one with "-dodge" (below) too. */
		/* feat/boss-order-scale: "boss-aim-plates" clears the armour first -
		 * every live, exposed plate, also one that guards nothing (a capped
		 * cannon on a lower laser tier) - the player the finale is for (it
		 * begins when the last armour falls with a weapon standing). */
		int prefer = strncmp(dftrace_policy, "boss-aim-careful", 16) == 0 ? 2
			: strncmp(dftrace_policy, "boss-aim-careless", 17) == 0 ? 1
			: strncmp(dftrace_policy, "boss-aim-plates", 15) == 0 ? 0 : -1;
		unsigned best_x = x;
		/* S5-5 Phase B (the owner's answer of 2026-10-15): "boss-aim-park-X"
		 * aims as the plain bot until a boss module has fallen (the escort's
		 * start, decision AI), then flies to HPOS X and stays there firing -
		 * the edge-hider who has started the escort. */
		int park_after_kill = -1;
		if (count > 16u) count = 16u;
		if (strncmp(dftrace_policy, "boss-aim-park-", 14) == 0) {
			unsigned dead = 0u;
			for (i = 0u; i < count; ++i)
				if (((alive >> i) & 1u) == 0u)
					dead = 1u;
			if (dead)
				park_after_kill = atoi(dftrace_policy + 14);
		}
		int field_blocked = 0;
		for (i = 0u; i < count; ++i) {
			unsigned record = dftrace_boss_module_table + 12u * i;
			if (((alive >> i) & 1u) != 0u && MEMORY_mem[dftrace_boss_kind + i] != 0u) {
				guards |= MEMORY_mem[record + 9u] | (MEMORY_mem[record + 10u] << 8);
				if (dftrace_boss_column_map != 0u && MEMORY_mem[dftrace_boss_column_map +
					((MEMORY_mem[record] + (MEMORY_mem[record + 2u] >> 1)) & 63u)] == 0xfeu)
					field_blocked = 1;
			}
		}
		for (i = 0u; i < count; ++i) {
			unsigned record = dftrace_boss_module_table + 12u * i;
			unsigned column = MEMORY_mem[record] + (MEMORY_mem[record + 2u] >> 1);
			int target = (int) (4u * column) + 26 - (int) p;
			int distance;
			if (((alive >> i) & 1u) == 0u || ((exposed >> i) & 1u) == 0u ||
				MEMORY_mem[dftrace_boss_hp + i] == 0u)
				continue;
			if (dftrace_boss_column_map != 0u &&
				MEMORY_mem[dftrace_boss_column_map + (column & 63u)] == 0xfeu)
				continue;
			if (MEMORY_mem[dftrace_boss_kind + i] == 0u && ((guards >> i) & 1u) == 0u && prefer != 0 &&
				!(field_blocked && MEMORY_mem[dftrace_boss_column_map + (column & 63u)] == i))
				continue;
			target &= ~1;
			if (target < 48 || target > 200)
				continue;
			distance = target > (int) x ? target - (int) x : (int) x - target;
			if ((int) i == dftrace_aim_target)
				distance = -1;
			{
				int tier = prefer < 0 || (int) MEMORY_mem[dftrace_boss_kind + i] == prefer ? 0 : 1;
				if (tier < best_tier || (tier == best_tier && distance < best_distance)) {
					best_tier = tier;
					best_distance = distance;
					best = (int) i;
					best_x = (unsigned) target;
				}
			}
		}
		dftrace_aim_target = best;
		if (park_after_kill >= 0)
			stick = (int) x < park_after_kill ? 0x07u : (int) x > park_after_kill ? 0x0bu : 0x0fu;
		else if (best >= 0)
			stick = x < best_x ? 0x07u : x > best_x ? 0x0bu : 0x0fu;
		else {
			int target_right = ((frame / 128u) & 1u) == 0;
			stick = target_right ? (x < 190u ? 0x07u : 0x0fu) :
				(x > 58u ? 0x0bu : 0x0fu);
		}
		/* S5-5 Phase B (the owner's answer of 2026-10-15: the honest
		 * difficulty is the hits on a bot that leaves a warned beam): the
		 * "-dodge" aiming bots leave every laser in its warning or beam with
		 * the laser-contact bot's escape (lower-contact-laser's damaged step
		 * above: out from under a beam whose centre is within 20 HPOS of the
		 * drawn ship's centre - decision AW; 16 of x + 4 before - to the
		 * ship's limits 48 / 200), and aim again once it is off. */
		if (strstr(dftrace_policy, "-dodge") != NULL && dftrace_laser_state != 0u && dftrace_laser_hpos != 0u) {
			unsigned escape = dftrace_beam_escape(x);
			if (escape != 0u)
				stick = escape;
		}
		/* M6 (the owner's briefs of 2026-10-20, §BF-§BG): the "-lance" aiming
		 * bots make the VOID LANCE's gesture with every lance the meter gives.
		 * As the plain bot aims, the first frame a target is under the ship
		 * with a lance ready (the crosshair: journal §BH shows the hollow mark
		 * over none, and a charge there would be a dry shot) it holds FIRE and the stick up -
		 * nothing else - until the lance fires (the beam starts; the charge
		 * advances the ship at the charge's speed, following the target; the
		 * charge carries on over no target since §BH, and a shot there keeps
		 * the lance). Fired, it flies back down to the
		 * line it charged from and plays on as the plain bot until the next
		 * lance is ready. No dodging meanwhile: the hits it takes during the
		 * charge are the measure. */
		if (strstr(dftrace_policy, "-lance") != NULL && dftrace_lance_live &&
			dftrace_lance_ready != 0u && dftrace_lance_charge != 0u && dftrace_lance_beam != 0u &&
			dftrace_lance_module != 0u) {
			unsigned ready = MEMORY_mem[dftrace_lance_ready];
			unsigned under = MEMORY_mem[dftrace_lance_module];
			if (dftrace_lance_bot_state == 0u && ready != 0u && MEMORY_mem[dftrace_lance_beam] == 0u &&
				GTIA_HPOSP1 != 0u && under < count && MEMORY_mem[dftrace_boss_kind + under] != 4u) {
				dftrace_lance_bot_state = 1u;
				dftrace_lance_bot_frames = 0u;
				if (dftrace_lance_bot_y == 0u)
					dftrace_lance_bot_y = y;	/* the first aim's line */
			}
			if (dftrace_lance_bot_state == 1u) {
				if (MEMORY_mem[dftrace_lance_beam] != 0u)
					dftrace_lance_bot_state = 2u;
				else if (ready == 0u || (MEMORY_mem[dftrace_lance_charge] == 0u && dftrace_lance_bot_frames >= 2u))
					dftrace_lance_bot_state = 0u;	/* cancelled: aim again */
				else {
					/* Under the reticle's module as the band shows it now
					 * (the lance's column: no lead), the stick up with it. */
					unsigned m = MEMORY_mem[dftrace_lance_module];
					stick = 0x0fu;
					if (m < count) {
						unsigned record = dftrace_boss_module_table + 12u * m;
						unsigned column = MEMORY_mem[record] + (MEMORY_mem[record + 2u] >> 1);
						int tx = ((int) (4u * column) + 26 - (int) now_p) & ~1;
						stick = (int) x < tx ? 0x07u : (int) x > tx ? 0x0bu : 0x0fu;
					}
					stick &= 0x0eu;
					trigger = 0u;
					++dftrace_lance_bot_frames;
				}
			}
			if (dftrace_lance_bot_state == 2u) {
				if (y < dftrace_lance_bot_y)
					stick = (stick & 0x0cu) | 0x01u;	/* down, the aim's horizontal kept */
				else
					dftrace_lance_bot_state = 0u;	/* back on its line: the next lance */
			}
		}
	}
	else if ((strcmp(dftrace_policy, "sweep-boss-wide") == 0 ||
		strncmp(dftrace_policy, "park-", 5) == 0) && dftrace_boss_active()) {
		/* feat/boss-r1-tuning (owner smoke 2026-10-09): in the boss sector,
		 * sweep-boss-wide sweeps the whole reach as sweep-wide does (HPOS
		 * 58-190), so guns at the boss's far ends come under fire; park-X
		 * flies to HPOS X and stays there (the edge-hiding player). Before
		 * the boss both are the plain sweep, frame for frame. */
		if (dftrace_policy[0] == 'p') {
			unsigned target_x = (unsigned) atoi(dftrace_policy + 5);
			stick = x < target_x ? 0x07u : x > target_x ? 0x0bu : 0x0fu;
		} else {
			int target_right = ((frame / 128u) & 1u) == 0;
			stick = target_right ? (x < 190u ? 0x07u : 0x0fu) :
				(x > 58u ? 0x0bu : 0x0fu);
		}
	}
	else if (strncmp(dftrace_policy, "l2-", 3) == 0) {
        unsigned phase = MEMORY_mem[dftrace_corridor_phase] |
            ((unsigned)MEMORY_mem[dftrace_corridor_phase_hi] << 8);
        unsigned capital = MEMORY_mem[dftrace_sector_state] < 7u;
        unsigned axis = getenv("DFTRACE_L2_AXIS") != NULL ? (unsigned)atoi(getenv("DFTRACE_L2_AXIS")) : 960u;
        unsigned local = phase - (axis - (MEMORY_mem[0xAC00u] | ((unsigned)MEMORY_mem[0xAC01u]<<8)));
        unsigned target = capital ? (((local / 112u) & 1u) ? 152u : 92u) : 124u;
        if (strcmp(dftrace_policy, "l2-contact") == 0 && capital) target = 124u;
        if (strcmp(dftrace_policy, "l2-spread-capital") == 0) target = 92u;
        if (strncmp(dftrace_policy,"l2-matrix",9)==0 && capital && local>=112u && local<208u) target=124u;
        /* Opt-in joystick replay for a live bay. Brush the uncut hull once
         * for damage, then enter and exit the bay at the braked bottom edge. */
        if (getenv("DFTRACE_DOCK_TRAVERSAL") != NULL && capital && (MEMORY_mem[0xad52u] & 15u) != 0u) {
            static unsigned dock_turn;
            unsigned first = MEMORY_mem[0xad53u] * 8u;
            unsigned end = MEMORY_mem[0xad54u] * 8u;
            unsigned top = phase - ((y - 8u) / 8u);
            unsigned bottom = phase - ((y + 14u - 8u) / 8u);
            if (local >= 112u && bottom < first)
                target = local < 150u && MEMORY_mem[dftrace_broad_state + 29u] == 10u ? 60u : 84u;
            else if (bottom >= first && top < end) {
                if (x <= 64u) dock_turn = 1u;
                target = dock_turn ? 88u : 64u;
            }
        }
        stick = x < target ? 0x07u : x > target ? 0x0bu : 0x0fu;
        /* Ordinary DOWN/release windows; no guest speed or coordinate writes. */
        if ((strcmp(dftrace_policy, "l2-brake") == 0 || strcmp(dftrace_policy,"l2-matrix-brake")==0) && capital &&
            (local < 256u || (local >= 384u && local < 640u))) stick &= ~2u;
    }
	else if (strncmp(dftrace_policy, "boss-aim", 8) == 0 &&
		strstr(dftrace_policy, "-aggressive") != NULL) {
		/* VS65-184: the VS65-183 play tester's aggressive profile - the road
		 * sweep wider (HPOS 78-170) and faster (56 frames a side) than the
		 * plain sweep; the ship is held at mid-screen below (Y 146-153). */
		int target_right = ((frame / 56u) & 1u) == 0;
		stick = target_right ? (x < 170u ? 0x07u : 0x0fu) :
			(x > 78u ? 0x0bu : 0x0fu);
		if (y > 153u)
			stick &= 0x0eu;
		else if (y < 146u)
			stick &= 0x0du;
	}
	else if (strcmp(dftrace_policy, "sweep") == 0 ||
		strcmp(dftrace_policy, "broadside-proof") == 0 ||
		strcmp(dftrace_policy, "sweep-boss-wide") == 0 ||
		strncmp(dftrace_policy, "boss-aim", 8) == 0 ||
		strncmp(dftrace_policy, "park-", 5) == 0) {
		int target_right = ((frame / 72u) & 1u) == 0;
		stick = target_right ? (x < 154u ? 0x07u : 0x0fu) :
			(x > 94u ? 0x0bu : 0x0fu);
	}
	else if (strcmp(dftrace_policy, "sweep-wide") == 0) {
		/* S5-2: the sweep across the whole reach (HPOS 58-190, the
		 * broadside-sides dwell points), so the boss's edge plates come
		 * under fire - the narrow sweep (94-154) never meets them. */
		int target_right = ((frame / 128u) & 1u) == 0;
		stick = target_right ? (x < 190u ? 0x07u : 0x0fu) :
			(x > 58u ? 0x0bu : 0x0fu);
	}
	else if (strcmp(dftrace_policy, "broadside-sides") == 0) {
		/* Long ordinary-joystick dwells expose both capital-side corridors while
		 * retaining natural scheduling, collision, release and slot reuse. */
		int target_right = ((frame / 640u) & 1u) == 0;
		unsigned target_x = target_right ? 190u : 58u;
		stick = x < target_x ? 0x07u : x > target_x ? 0x0bu : 0x0fu;
	}
	else if (strcmp(dftrace_policy, "evasive") == 0) {
		int target_right = ((frame / 48u) & 1u) == 0;
		stick = target_right ? (x < 150u ? 0x07u : 0x0fu) :
			(x > 98u ? 0x0bu : 0x0fu);
		if (frame % 128u < 48u && y > 142u)
			stick &= 0x0eu;
		else if (frame % 128u >= 80u && y < DFTRACE_PLAYER_MAX_Y)
			stick &= 0x0du;
	}
	else if (strcmp(dftrace_policy, "raider-proof") == 0) {
		/* Alternate the ordinary joystick target between the two independent
		 * Raider slots. FIRE follows the session delay and production burst
		 * controller; this movement-only build cannot damage either Raider. */
		if (MEMORY_mem[dftrace_enemy_active] == 1u) {
			unsigned slot = (frame / 48u) & 1u;
			unsigned target = MEMORY_mem[dftrace_enemy_x + slot];
			if (x + 3u < target)
				stick = 0x07u;
			else if (x > target + 3u)
				stick = 0x0bu;
		}
	}
	else if (strcmp(dftrace_policy, "hunt") == 0 ||
		strcmp(dftrace_policy, "early-hunt") == 0 ||
		strcmp(dftrace_policy, "pairshot-normal") == 0 ||
		strcmp(dftrace_policy, "pairshot-rapid") == 0 ||
		strcmp(dftrace_policy, "pairshot-spread") == 0 || pairshot_speed ||
		pairshot_reentry || booster_reentry) {
		/* Follow the live Interceptor's PMG origin using only ordinary joystick
		 * input. This remains a production gameplay replay: no guest state is
		 * seeded, and held FIRE enters the canonical burst controller. */
		if (strcmp(dftrace_policy, "early-hunt") == 0 &&
			MEMORY_mem[dftrace_entity_state + 2u] != 0u)
			trigger = 1u;
		if (MEMORY_mem[dftrace_entity_state + 1u] == 2u) {
			unsigned target = MEMORY_mem[dftrace_entity_x + 1u];
			++dftrace_pickup_hunt_active_frames;
			/* Keep one release pickup alive long enough to capture sixteen
			 * consecutive full ANTIC passes, using only ordinary joystick input.
			 * Afterwards resume the normal collection replay. */
			if (dftrace_pickup_hunt_active_frames <= 20u)
				stick = x <= target ? 0x0bu : 0x07u;
			else {
				if (x + 3u < target)
					stick = 0x07u;
				else if (x > target + 3u)
					stick = 0x0bu;
				if (y > MEMORY_mem[dftrace_entity_y + 1u] + 4u)
					stick &= 0x0eu;
				else if (y + 4u < MEMORY_mem[dftrace_entity_y + 1u])
					stick &= 0x0du;
			}
		}
		else {
			dftrace_pickup_hunt_active_frames = 0u;
			if (MEMORY_mem[dftrace_enemy_active] != 0) {
			unsigned target = MEMORY_mem[dftrace_enemy_x];
			if (x + 3u < target)
				stick = 0x07u;
			else if (x > target + 3u)
				stick = 0x0bu;
			}
		}
		/* feat/interceptor-standoff (class (a), the owner's answer L5 of
		 * 2026-10-12): the HARD integrity hunts only (DFTRACE_LIGHT_DODGE).
		 * The boss-shot step of the sweep policy, for an Interceptor's laser
		 * bolt only (active byte LASER (2) << 3 | the Light owner 6 = $16,
		 * slots 5-9; a Wingman's bolt is not dodged): never towards one
		 * falling within 24 HPOS above, away from one within 12. */
		if (dftrace_light_dodge && dftrace_projectile_active != 0u) {
			unsigned slot;
			for (slot = 5u; slot < 10u; ++slot) {
				unsigned sy = MEMORY_mem[dftrace_projectile_y + slot];
				int dx = (int) MEMORY_mem[dftrace_projectile_x + slot] - (int) x - 7;
				if (MEMORY_mem[dftrace_projectile_active + slot] != 0x16u ||
					sy >= y || sy + 120u <= y || dx <= -28 || dx >= 28)
					continue;
				stick |= dx >= 0 ? 0x08u : 0x04u;
				if (dx > -16 && dx < 16)
					stick = dx >= 0 ? (x > 60u ? 0x0bu : 0x07u) : (x < 196u ? 0x07u : 0x0bu);
			}
		}
	}
	else if (strcmp(dftrace_policy, "pickup-observe") == 0) {
		/* Earn the drop through normal play, then stay horizontally clear so
		 * one production capsule can traverse the complete visible playfield. */
		if (MEMORY_mem[dftrace_entity_state + 1u] != 0u)
			trigger = 1u;
		if (MEMORY_mem[dftrace_entity_state + 1u] == 2u) {
			unsigned target = MEMORY_mem[dftrace_entity_x + 1u];
			trigger = 1u;
			if (target < 128u)
				stick = x < 164u ? 0x07u : 0x0fu;
			else
				stick = x > 84u ? 0x0bu : 0x0fu;
			if (y < DFTRACE_PLAYER_MAX_Y)
				stick &= 0x0du;
		}
		else if (MEMORY_mem[dftrace_enemy_active] != 0) {
			unsigned target = MEMORY_mem[dftrace_enemy_x];
			if (x + 3u < target)
				stick = 0x07u;
			else if (x > target + 3u)
				stick = 0x0bu;
		}
		if (MEMORY_mem[dftrace_entity_state + 1u] != 2u) {
			if (y > 143u)
				stick &= 0x0eu;
			else if (y + 1u < 142u)
				stick &= 0x0du;
		}
	}
	else if (strcmp(dftrace_policy, "pickup-overlap") == 0) {
		/* Earn one production drop. Keep the PlayerFighter's visible double-width PMG
		 * edge over the capsule while its narrower collision envelope remains
		 * one HPOS beyond contact for four fine phases, then align and collect
		 * through the ordinary joystick/collision path. */
		if (MEMORY_mem[dftrace_entity_state + 1u] == 2u) {
			unsigned pickup_x = MEMORY_mem[dftrace_entity_x + 1u];
			unsigned target_y = MEMORY_mem[dftrace_entity_y + 1u];
			unsigned target_x = pickup_x - 8u;
			if (target_y + 16u >= y)
				++dftrace_pickup_hunt_active_frames;
			if (dftrace_pickup_hunt_active_frames > 5u)
				target_x = pickup_x;
			if (x + 3u < target_x)
				stick = 0x07u;
			else if (x > target_x + 3u)
				stick = 0x0bu;
		}
		else if (MEMORY_mem[dftrace_enemy_active] != 0u) {
			dftrace_pickup_hunt_active_frames = 0u;
			unsigned target = MEMORY_mem[dftrace_enemy_x];
			if (x + 3u < target)
				stick = 0x07u;
			else if (x > target + 3u)
				stick = 0x0bu;
		}
	}
	else if (strcmp(dftrace_policy, "pickup-contact") == 0) {
		/* Follow the complete production collision path into a nose-first
		 * collection. No guest state is seeded or held by this policy. */
		if (MEMORY_mem[dftrace_entity_state + 1u] == 2u) {
			unsigned target_x = MEMORY_mem[dftrace_entity_x + 1u];
			unsigned target_y = MEMORY_mem[dftrace_entity_y + 1u];
			if (x + 3u < target_x)
				stick = 0x07u;
			else if (x > target_x + 3u)
				stick = 0x0bu;
			if (y > target_y + 4u)
				stick &= 0x0eu;
			else if (y + 4u < target_y)
				stick &= 0x0du;
		}
		else if (MEMORY_mem[dftrace_enemy_active] != 0u) {
			unsigned target = MEMORY_mem[dftrace_enemy_x];
			if (x + 3u < target)
				stick = 0x07u;
			else if (x > target + 3u)
				stick = 0x0bu;
		}
	}
	else if (strcmp(dftrace_policy, "restart") == 0 &&
		dftrace_gameplay_generation == 1u) {
		/* The engine regression gate needs a same-process New Game, not another
		 * cold boot. Accelerate only that diagnostic setup after 160 release
		 * gameplay frames: PLAYER_LIVES follows PLAYER_LIFECYCLE, while
		 * BROAD_DEATH_TIMER is the fixed documented broadside-state byte at
		 * PLAYER_LIFECYCLE-$4b. Production update_player_death still performs the
		 * GAME OVER transition, and the normal frontend driver starts generation
		 * two. No release byte is patched. */
		if (!dftrace_restart_game_over_seeded && frame == 160u) {
			MEMORY_mem[dftrace_player_lifecycle + 1u] = 0u;
			MEMORY_mem[dftrace_player_lifecycle - 0x4bu] = 1u;
			MEMORY_mem[dftrace_player_lifecycle] = 1u;
			dftrace_restart_game_over_seeded = 1;
		}
	}
	/* M6 (the owner's brief of 2026-10-20: a bot defect, not the game's):
	 * the aiming bots release FIRE for a frame whenever the ordinary fire's
	 * gate is shut - START GAME shuts it and read_input opens it on a
	 * released FIRE, so a debug route entered with FIRE held never fired
	 * (MEASURED: 0 shots, the fight never progressed). */
	/* M6 stage 1b (the owner's rule after the smoke of e8d9488): the lance
	 * shuts the gate while it charges - the release would cancel the charge. */
	/* VS65-184: the aggressive profile holds the ship at mid-screen (Y
	 * 146-153) on the road and in the fight, whatever the branch above
	 * steered horizontally (MEASURED: this reproduces the VS65-183 tester's
	 * L2/L8 routes frame for frame). */
	if (strncmp(dftrace_policy, "boss-aim", 8) == 0 &&
		strstr(dftrace_policy, "-aggressive") != NULL) {
		stick |= 0x03u;
		if (y > 153u)
			stick &= 0x0eu;
		else if (y < 146u)
			stick &= 0x0du;
	}
	if (strncmp(dftrace_policy, "boss-aim", 8) == 0 && dftrace_fire_gate != 0u &&
		MEMORY_mem[dftrace_fire_gate] == 0u &&
		!(dftrace_lance_charge != 0u && MEMORY_mem[dftrace_lance_charge] != 0u))
		trigger = 1u;
	dftrace_set_input(stick, trigger);
}

static void dftrace_prepare_broadside_proof(void)
{
	unsigned slot;
	if (strcmp(dftrace_policy, "broadside-proof") != 0 ||
		dftrace_broadside_proof_admitted || dftrace_count < 3712u)
		return;
	/* Re-enter the production capital lifecycle once, at the frozen capital
	 * phase boundary. This is an explicit coverage fixture; all subsequent
	 * construction, muzzle publication, admission and projectile work is guest
	 * code from the exact release artifact. */
	if (!dftrace_broadside_proof_sector_started) {
		/* feat/sector-flow (class (a), docs/plans/sector-flow.md): the fixture
		 * re-enters the capital from an OPEN fighter frame with the player
		 * alive - what frame 3,712 always was until the sector-flow build put
		 * this replay's second game inside its own capital there (MEASURED:
		 * the poke zeroed two live tracked muzzles and orphaned their glyphs).
		 * It now waits for the first such frame from 3,712 on; on main's build
		 * that is 3,712 itself. */
		if (MEMORY_mem[dftrace_sector_state] != 7u ||
			MEMORY_mem[dftrace_player_lifecycle] != 0u)
			return;
		MEMORY_mem[dftrace_sector_state] = 0u;
		MEMORY_mem[dftrace_corridor_phase] = 0u;
		MEMORY_mem[dftrace_broad_visible_scrolls] = 0u;
		MEMORY_mem[dftrace_capital_drain_rows] = 0u;
		MEMORY_mem[dftrace_broad_schedule_index] = 0u;
		MEMORY_mem[dftrace_broad_turret_fired] = 0u;
		MEMORY_mem[dftrace_broad_turret_fired + 1u] = 0u;
		MEMORY_mem[dftrace_muzzle_screen_hi] = 0u;
		MEMORY_mem[dftrace_muzzle_screen_hi + 1u] = 0u;
		MEMORY_mem[dftrace_muzzle_screen_lo] = 0u;
		MEMORY_mem[dftrace_muzzle_screen_lo + 1u] = 0u;
		dftrace_broadside_proof_sector_started = 1;
	}
	if (
		MEMORY_mem[dftrace_sector_state] >= 5u ||
		(MEMORY_mem[dftrace_muzzle_screen_hi] == 0u &&
		 MEMORY_mem[dftrace_muzzle_screen_hi + 1u] == 0u))
		return;
	for (slot = 0; slot < 3u; ++slot) {
		if (MEMORY_mem[dftrace_broad_state + slot] != 0u) {
			dftrace_broadside_proof_admitted = 1;
			return;
		}
	}
	/* Align only the production scheduler's due tick with an already-live,
	 * source-published muzzle. The released admission, allocation, warning,
	 * projectile, impact and release paths remain unmodified and measured. */
	MEMORY_mem[dftrace_broad_schedule_timer] = 1u;
}

static void dftrace_set_frontend_input(void)
{
	unsigned state = MEMORY_mem[dftrace_game_state];
	unsigned selection = MEMORY_mem[dftrace_frontend_selection];
	unsigned armed = MEMORY_mem[dftrace_frontend_input_armed];
	unsigned difficulty = MEMORY_mem[dftrace_difficulty_setting];
	unsigned stick = 0x0f;
	unsigned trigger = 1;
	if ((unsigned) Atari800_nframes < dftrace_frontend_delay) {
		dftrace_set_input(stick, trigger);
		return;
	}

	/* Use the production release/arm/dispatch gate and the real menu/options
	 * handlers. No gameplay state is seeded directly by the tracer. */
	if (armed != 0) {
		if (state == 1) {
			if (difficulty == dftrace_difficulty) {
				if (selection == 0)
					trigger = 0;
				else
					stick = 0x0e; /* UP */
			}
			else if (selection < 1)
				stick = 0x0d; /* DOWN to OPTIONS */
			else if (selection > 1)
				stick = 0x0e;
			else
				trigger = 0;
		}
		else if (state == 2) {
			if (difficulty != dftrace_difficulty) {
				if (selection < 2)
					stick = 0x0d;
				else if (selection > 2)
					stick = 0x0e;
				else
					stick = difficulty < dftrace_difficulty ? 0x07 : 0x0b;
			}
			else if (selection < 3)
				stick = 0x0d; /* BACK */
			else if (selection > 3)
				stick = 0x0e;
			else
				trigger = 0;
		}
		else if (state == 7)
			trigger = 0; /* GAME OVER -> production return to main menu */
	}
	dftrace_set_input(stick, trigger);
}

static unsigned dftrace_pickup_timer(void)
{
	return MEMORY_mem[dftrace_entity_timer + 2u] |
		((unsigned) MEMORY_mem[dftrace_entity_move_accumulator + 2u] << 8);
}

static unsigned dftrace_hash_bytes(unsigned address, unsigned length)
{
	unsigned index;
	unsigned value = 2166136261u;
	for (index = 0; index < length; ++index) {
		value ^= MEMORY_mem[(address + index) & 0xffffu];
		value *= 16777619u;
	}
	return value;
}

static void dftrace_snapshot_engine(DFTraceFrame *frame)
{
	unsigned address;
	unsigned index;
	unsigned display_list_base = 0x7f00u + dftrace_displayed_dlist_lo;
	unsigned row_address = MEMORY_mem[dftrace_playfield_row_lo] |
		((unsigned) MEMORY_mem[dftrace_playfield_row_hi] << 8);
	frame->engine_timer = MEMORY_mem[dftrace_engine_timer];
	frame->engine_phase = MEMORY_mem[dftrace_engine_phase];
	frame->corridor_phase = MEMORY_mem[dftrace_corridor_phase];
	frame->ring_flags = MEMORY_mem[dftrace_ring_flags];
	frame->engine_vscroll = ANTIC_VSCROL;
	if (row_address >= DFTRACE_RING_SCREEN && row_address < DFTRACE_RING_END)
		frame->engine_a2_head = (row_address - DFTRACE_RING_SCREEN) / 40u;
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address) {
		if (MEMORY_mem[address] == DFTRACE_ENGINE_ALLIED_CODE)
			++frame->engine_allied_cells;
		else if (MEMORY_mem[address] == DFTRACE_ENGINE_ENEMY_CODE)
			++frame->engine_enemy_cells;
	}
	/* Count capital glyphs only in the physical rows selected by the list
	 * ANTIC is currently displaying. The complete-ring engine counts above
	 * intentionally include backing; these identify first final-raster hull
	 * visibility for each character-colour bank instead. */
	for (index = 0; index < DFTRACE_RING_ROWS; ++index) {
		unsigned row = MEMORY_mem[display_list_base + 4u + index * 3u] |
			((unsigned) MEMORY_mem[display_list_base + 5u + index * 3u] << 8);
		unsigned column;
		for (column = 0; column < 40u; ++column) {
			unsigned code = MEMORY_mem[row + column];
			unsigned glyph = code & 0x7fu;
			if (glyph >= DFTRACE_CAPITAL_GLYPH_FIRST &&
				glyph <= DFTRACE_CAPITAL_GLYPH_LAST) {
				if ((code & 0x80u) == 0u)
					++frame->capital_visible_allied_cells;
				else
					++frame->capital_visible_enemy_cells;
			}
		}
	}
	frame->engine_charset_hash = dftrace_hash_bytes(
		DFTRACE_CHARSET + DFTRACE_ENGINE_ALLIED_GLYPH * 8u, 16u);
	frame->engine_displayed_dlist_lo = dftrace_displayed_dlist_lo;
	frame->engine_published_dlist_lo = dftrace_published_dlist_lo;
	frame->engine_active_dlist_lo = MEMORY_mem[dftrace_active_dlist_lo];
	frame->engine_next_dlist_lo = MEMORY_mem[dftrace_next_dlist_lo];
	frame->engine_row0_address = row_address;
	frame->engine_displayed_row0_address =
		MEMORY_mem[0x7f00u + dftrace_displayed_dlist_lo + 4u] |
		((unsigned) MEMORY_mem[0x7f00u + dftrace_displayed_dlist_lo + 5u] << 8);
	frame->engine_active_row0_address =
		MEMORY_mem[0x7f00u + frame->engine_active_dlist_lo + 4u] |
		((unsigned) MEMORY_mem[0x7f00u + frame->engine_active_dlist_lo + 5u] << 8);
	for (index = 0; index < 8u; ++index) {
		frame->engine_divider[index] = MEMORY_mem[0x4028u + index];
		frame->engine_recycled[index] = MEMORY_mem[DFTRACE_RING_END - 40u + index];
	}
}

static void dftrace_watch_engine_write(DFTraceFrame *frame)
{
	unsigned index;
	unsigned base = DFTRACE_CHARSET + DFTRACE_ENGINE_ALLIED_GLYPH * 8u;
	if (!dftrace_engine_previous_valid) {
		for (index = 0; index < 16u; ++index)
			dftrace_engine_previous[index] = MEMORY_mem[base + index];
		dftrace_engine_previous_valid = 1;
		return;
	}
	for (index = 0; index < 16u; ++index) {
		unsigned value = MEMORY_mem[base + index];
		if (value != dftrace_engine_previous[index]) {
			if (frame->engine_first_write_pc == 0u) {
				frame->engine_first_write_pc = dftrace_previous_pc;
				frame->engine_first_write_address = base + index;
				frame->engine_first_write_old = dftrace_engine_previous[index];
				frame->engine_first_write_new = value;
				frame->engine_first_write_scanline = ANTIC_ypos;
				frame->engine_first_write_cycle = ANTIC_XPOS;
			}
			dftrace_engine_previous[index] = value;
		}
	}
}

static void dftrace_watch_display_list_write(DFTraceFrame *frame)
{
	unsigned index;
	unsigned base = 0x7f00u + dftrace_displayed_dlist_lo;
	if (!dftrace_display_list_previous_valid) {
		for (index = 0; index < 75u; ++index)
			dftrace_display_list_previous[index] = MEMORY_mem[base + index];
		dftrace_display_list_previous_valid = 1;
		return;
	}
	for (index = 0; index < 75u; ++index) {
		unsigned value = MEMORY_mem[base + index];
		if (value != dftrace_display_list_previous[index]) {
			if (frame->engine_first_dlist_write_pc == 0u) {
				frame->engine_first_dlist_write_pc = dftrace_previous_pc;
				frame->engine_first_dlist_write_address = base + index;
				frame->engine_first_dlist_write_old =
					dftrace_display_list_previous[index];
				frame->engine_first_dlist_write_new = value;
				frame->engine_first_dlist_write_scanline = ANTIC_ypos;
				frame->engine_first_dlist_write_cycle = ANTIC_XPOS;
			}
			dftrace_display_list_previous[index] = value;
		}
	}
}

static void dftrace_watch_recycled_write(DFTraceFrame *frame)
{
	unsigned index;
	if (!dftrace_recycled_previous_valid) {
		for (index = 0; index < 40u; ++index)
			dftrace_recycled_previous[index] = MEMORY_mem[DFTRACE_RING_END - 40u + index];
		dftrace_recycled_previous_valid = 1;
		return;
	}
	for (index = 0; index < 40u; ++index) {
		unsigned value = MEMORY_mem[DFTRACE_RING_END - 40u + index];
		if (value != dftrace_recycled_previous[index]) {
			/* The recycled physical row is written by rotate_playfield_rows before
			 * the logical table changes. Ignore unrelated overlays: the diagnostic
			 * wants the first base-layer copy, which is the only write reached from
			 * the exported rotation store label. */
			if (frame->engine_first_recycled_write_pc == 0u &&
				dftrace_previous_pc >= dftrace_pc_rotate_start &&
				dftrace_previous_pc < dftrace_pc_rotate_end && index < 8u) {
				frame->engine_first_recycled_write_pc = dftrace_previous_pc;
				frame->engine_first_recycled_write_address = DFTRACE_RING_END - 40u + index;
				frame->engine_first_recycled_write_old =
					dftrace_recycled_previous[index];
				frame->engine_first_recycled_write_new = value;
				frame->engine_first_recycled_write_scanline = ANTIC_ypos;
				frame->engine_first_recycled_write_cycle = ANTIC_XPOS;
			}
			dftrace_recycled_previous[index] = value;
		}
	}
}

/* The optional integrity replay presses the physical OPTION key through the
 * production latch while Spread Shot is active. Host-only observation records
 * the timer on both sides; no guest state is seeded or repaired. */
/* M5b-S4b.5: the boss-path driver (see dftrace_boss_path). Stages: 0 waiting,
 * 1-3 the pause in progress, 9 done (the path taken; production code does the
 * rest). */
static void dftrace_drive_boss_path(void)
{
	unsigned host_frame = (unsigned) Atari800_nframes;
	unsigned state = MEMORY_mem[dftrace_game_state];
	if (dftrace_boss_path == NULL || dftrace_boss_path_stage == 9u)
		return;
	INPUT_key_consol = INPUT_CONSOL_NONE;
	if (dftrace_boss_path_stage == 0u) {
		if (!dftrace_hull_dirty || !dftrace_boss_active() || state != 6u ||
			dftrace_count < dftrace_hull_dirty_frame + 300u)    /* 300 frames of fight: the entry's load is one row */
			return;
		dftrace_boss_path_host = host_frame;
		if (strcmp(dftrace_boss_path, "pause") == 0) {
			dftrace_boss_path_stage = 1u;
		}
		else if (strcmp(dftrace_boss_path, "game-over") == 0) {
			/* As the restart policy seeds it: lives 0, the broadside death
			 * timer (PLAYER_LIFECYCLE-$4b) 1, DYING; update_player_death does
			 * the GAME OVER transition. The lives are no longer held. */
			dftrace_hold_player_lives = 0u;
			MEMORY_mem[dftrace_player_lifecycle + 1u] = 0u;
			MEMORY_mem[dftrace_player_lifecycle - 0x4bu] = 1u;
			MEMORY_mem[dftrace_player_lifecycle] = 1u;
			dftrace_boss_path_stage = 9u;
		}
		else if (strcmp(dftrace_boss_path, "reset") == 0) {
			voidstrike65_warmstart_request = 1;
			dftrace_boss_path_stage = 9u;
		}
		return;
	}
	if (dftrace_boss_path_stage == 1u) {
		if (host_frame <= dftrace_boss_path_host + 1u)
			INPUT_key_consol &= ~INPUT_CONSOL_OPTION;
		else if (state == 8u) {
			dftrace_boss_path_host = host_frame;
			dftrace_boss_path_stage = 2u;
		}
		return;
	}
	if (dftrace_boss_path_stage == 2u && host_frame >= dftrace_boss_path_host + 25u) {
		dftrace_boss_path_host = host_frame;
		dftrace_boss_path_stage = 3u;
	}
	if (dftrace_boss_path_stage == 3u) {
		if (host_frame <= dftrace_boss_path_host + 1u)
			INPUT_key_consol &= ~INPUT_CONSOL_OPTION;
		else if (state == 6u)
			dftrace_boss_path_stage = 9u;
	}
}

static void dftrace_drive_pause_test(unsigned pc)
{
	unsigned host_frame;
	unsigned state;
	unsigned timer;
	if (!dftrace_pause_test_enabled || dftrace_pause_test_completed)
		return;
	host_frame = (unsigned) Atari800_nframes;
	state = MEMORY_mem[dftrace_game_state];
	timer = dftrace_pickup_timer();
	INPUT_key_consol = INPUT_CONSOL_NONE;
	/* Read the full countdown at the frame boundary, after both decrement
	 * stores. Sampling per opcode can see a torn $0200 -> $01FF rollover. */
	if (dftrace_pause_stage == 0u && pc == dftrace_pc_end && state == 6u &&
		MEMORY_mem[dftrace_entity_state + 2u] == 4u &&
		timer >= 100u && timer <= 450u) {
		dftrace_pause_timer_before = timer;
		dftrace_pause_engine_timer_before = MEMORY_mem[dftrace_engine_timer];
		dftrace_pause_engine_phase_before = MEMORY_mem[dftrace_engine_phase];
		dftrace_pause_press_host = host_frame;
		dftrace_pause_stage = 1u;
	}
	if (dftrace_pause_stage == 1u) {
		if (host_frame <= dftrace_pause_press_host + 1u)
			INPUT_key_consol &= ~INPUT_CONSOL_OPTION;
		else
			dftrace_pause_stage = 2u;
	}
	if (dftrace_pause_stage == 2u && state == 8u) {
		if (dftrace_pause_enter_host == 0xffffffffu) {
			dftrace_pause_enter_host = host_frame;
			/* The trigger can occur after the gameplay OPTION poll, allowing one
			 * final legal active tick. Measure the freeze from actual PAUSED entry,
			 * not from the earlier host-side request. */
			dftrace_pause_timer_before = timer;
			dftrace_pause_engine_timer_before = MEMORY_mem[dftrace_engine_timer];
			dftrace_pause_engine_phase_before = MEMORY_mem[dftrace_engine_phase];
		}
		if (host_frame >= dftrace_pause_enter_host + 25u) {
			dftrace_pause_press_host = host_frame;
			dftrace_pause_stage = 3u;
		}
	}
	if (dftrace_pause_stage == 3u) {
		if (host_frame <= dftrace_pause_press_host + 1u)
			INPUT_key_consol &= ~INPUT_CONSOL_OPTION;
		else
			dftrace_pause_stage = 4u;
	}
	if (dftrace_pause_stage == 4u && state == 6u) {
		dftrace_pause_timer_after = timer;
		dftrace_pause_engine_timer_after = MEMORY_mem[dftrace_engine_timer];
		dftrace_pause_engine_phase_after = MEMORY_mem[dftrace_engine_phase];
		dftrace_pause_host_frames = host_frame - dftrace_pause_enter_host;
		dftrace_pause_test_completed = 1u;
	}
}

static uint64_t dftrace_clock(void)
{
	return (uint64_t) ANTIC_CPU_CLOCK;
}

static int dftrace_is_capital_shell_code(unsigned value)
{
	value &= 0xffu;
	return value == 126u || value == 127u || value == 254u || value == 255u;
}

#define DFTRACE_MISSILES 0x3b00u

static unsigned dftrace_broad_pmg_orphan_rows_for_slot(unsigned slot)
{
	unsigned row;
	unsigned count = 0u;
	unsigned mask = 0x0cu << (slot * 2u);
	unsigned state = MEMORY_mem[dftrace_broad_state + slot];
	unsigned height = MEMORY_mem[dftrace_broad_state + 21u + slot];
	/* The logical first line's plane byte (VS65-16). */
	unsigned first = MEMORY_mem[dftrace_broad_state + 18u + slot] - DFTRACE_PMG_Y_SHIFT;
	for (row = 0u; row < 256u; ++row) {
		unsigned expected = state != 2u && height != 0u &&
			row >= first && row < first + height;
		if ((MEMORY_mem[DFTRACE_MISSILES + row] & mask) != 0u && !expected)
			++count;
	}
	return count;
}

static int dftrace_broad_live_owns_address(unsigned address)
{
	unsigned slot;
	for (slot = 0u; slot < 3u; ++slot) {
		unsigned pointer;
		unsigned token;
		unsigned first;
		if (MEMORY_mem[dftrace_broad_state + slot] != 2u)
			continue;
		token = MEMORY_mem[dftrace_broad_state + 21u + slot];
		if (token == 0u)
			continue;
		pointer = MEMORY_mem[dftrace_broad_row_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_broad_row_hi + slot] << 8);
		first = pointer + token - 1u;
		if (address == first || address == first + 1u)
			return 1;
	}
	return 0;
}

static unsigned dftrace_broad_orphan_codes(void)
{
	unsigned row;
	unsigned column;
	unsigned count = 0u;
	for (column = 8u; column < 32u; ++column) {
		unsigned address = DFTRACE_DIVIDER_SCREEN + column;
		if (dftrace_is_capital_shell_code(MEMORY_mem[address]) &&
			!dftrace_broad_live_owns_address(address))
			++count;
	}
	for (row = 0u; row < DFTRACE_RING_ROWS; ++row) {
		for (column = 8u; column < 32u; ++column) {
			unsigned address = DFTRACE_RING_SCREEN + row * 40u + column;
			if (dftrace_is_capital_shell_code(MEMORY_mem[address]) &&
				!dftrace_broad_live_owns_address(address))
				++count;
		}
	}
	return count;
}

static unsigned dftrace_broad_screen_transient_cells(void)
{
	unsigned address;
	unsigned count = 0u;
	for (address = DFTRACE_DIVIDER_SCREEN;
		address < DFTRACE_DIVIDER_SCREEN + 40u; ++address)
		if (dftrace_is_capital_shell_code(MEMORY_mem[address]))
			++count;
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address)
		if (dftrace_is_capital_shell_code(MEMORY_mem[address]))
			++count;
	return count;
}

static void dftrace_snapshot_broad_transients(DFTraceFrame *frame)
{
	unsigned address;
	unsigned slot;
	frame->broad_screen_orphan_cells = 0u;
	frame->broad_screen_first_address = 0u;
	frame->broad_screen_first_code = 0u;
	frame->broad_screen_missing_cells = 0u;
	for (address = DFTRACE_DIVIDER_SCREEN;
		address < DFTRACE_DIVIDER_SCREEN + 40u; ++address) {
		if (dftrace_is_capital_shell_code(MEMORY_mem[address]) &&
			!dftrace_broad_live_owns_address(address)) {
			if (frame->broad_screen_orphan_cells == 0u) {
				frame->broad_screen_first_address = address;
				frame->broad_screen_first_code = MEMORY_mem[address];
			}
			++frame->broad_screen_orphan_cells;
		}
	}
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address) {
		if (dftrace_is_capital_shell_code(MEMORY_mem[address]) &&
			!dftrace_broad_live_owns_address(address)) {
			if (frame->broad_screen_orphan_cells == 0u) {
				frame->broad_screen_first_address = address;
				frame->broad_screen_first_code = MEMORY_mem[address];
			}
			++frame->broad_screen_orphan_cells;
		}
	}
	for (slot = 0u; slot < 3u; ++slot) {
		unsigned pointer;
		unsigned token;
		unsigned first;
		unsigned cell;
		if (MEMORY_mem[dftrace_broad_state + slot] != 2u)
			continue;
		token = MEMORY_mem[dftrace_broad_state + 21u + slot];
		if (token == 0u)
			continue;
		pointer = MEMORY_mem[dftrace_broad_row_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_broad_row_hi + slot] << 8);
		first = pointer + token - 1u;
		for (cell = 0u; cell < 2u; ++cell)
			if (!dftrace_is_capital_shell_code(MEMORY_mem[first + cell]))
				++frame->broad_screen_missing_cells;
	}
	frame->broad_pmg_first_slot = 0xffffffffu;
	frame->broad_pmg_first_row = 0xffffffffu;
	frame->broad_pmg_first_value = 0u;
	frame->broad_pmg_first_writer_pc = 0u;
	for (slot = 0u; slot < 3u; ++slot) {
		unsigned row;
		unsigned mask = 0x0cu << (slot * 2u);
		unsigned state = MEMORY_mem[dftrace_broad_state + slot];
		unsigned height = MEMORY_mem[dftrace_broad_state + 21u + slot];
		unsigned first = MEMORY_mem[dftrace_broad_state + 18u + slot] - DFTRACE_PMG_Y_SHIFT;
		frame->broad_pmg_orphan_rows[slot] =
			dftrace_broad_pmg_orphan_rows_for_slot(slot);
		frame->broad_pmg_missing_rows[slot] = 0u;
		if (state != 2u && height != 0u)
			for (row = first; row < first + height && row < 256u; ++row)
				if ((MEMORY_mem[DFTRACE_MISSILES + row] & mask) == 0u)
					++frame->broad_pmg_missing_rows[slot];
		if (frame->broad_pmg_first_slot != 0xffffffffu ||
			frame->broad_pmg_orphan_rows[slot] == 0u)
			continue;
		for (row = 0u; row < 256u; ++row) {
			unsigned expected = state != 2u && height != 0u &&
				row >= first && row < first + height;
			if ((MEMORY_mem[DFTRACE_MISSILES + row] & mask) != 0u && !expected) {
				frame->broad_pmg_first_slot = slot;
				frame->broad_pmg_first_row = row;
				frame->broad_pmg_first_value = MEMORY_mem[DFTRACE_MISSILES + row];
				frame->broad_pmg_first_writer_pc = dftrace_pmg_last_writer[row];
				break;
			}
		}
	}
}

static void dftrace_broad_compositor_event(const char *event, unsigned slot)
{
	unsigned index;
	unsigned pointer = 0u;
	unsigned token = 0u;
	unsigned first = 0u;
	DFTracePhysicalBounds player = dftrace_player_physical_bounds();
	if (dftrace_broad_compositor_file == NULL)
		return;
	if (slot < 3u) {
		pointer = MEMORY_mem[dftrace_broad_row_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_broad_row_hi + slot] << 8);
		token = MEMORY_mem[dftrace_broad_state + 21u + slot];
		if (token != 0u)
			first = pointer + token - 1u;
		else {
			unsigned x = MEMORY_mem[dftrace_broad_state + 9u + slot];
			first = pointer + (((x - 48u) & 0xffu) >> 2);
		}
	}
	fprintf(dftrace_broad_compositor_file,
		"{\"frame\":%u,\"host_frame\":%u,\"clock\":%llu,\"event\":\"%s\","
		"\"slot\":%u,\"address\":[%u,%u],\"cell\":[%u,%u],\"orphan_codes\":%u,"
		"\"pmg_tables\":[%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u],"
		"\"player_physical\":{\"valid\":%u,\"hpos\":[%u,%u],\"size\":[%u,%u],"
		"\"pmg_dma\":[%u,%u],\"raster\":[%u,%u,%u,%u]},\"slots\":[",
		dftrace_count, (unsigned) Atari800_nframes,
		(unsigned long long) dftrace_clock(), event, slot, first, first + 1u,
		first == 0u ? 0u : MEMORY_mem[first],
		first == 0u ? 0u : MEMORY_mem[first + 1u], dftrace_broad_orphan_codes(),
		MEMORY_mem[0x37feu], MEMORY_mem[0x37ffu], MEMORY_mem[0x3800u],
		MEMORY_mem[0x3801u], MEMORY_mem[0x3802u], MEMORY_mem[0x3803u],
		MEMORY_mem[0x3804u], MEMORY_mem[0x3805u], MEMORY_mem[0x3806u],
		MEMORY_mem[0x3807u], MEMORY_mem[0x3808u], MEMORY_mem[0x3809u],
		player.valid, GTIA_HPOSP0, GTIA_HPOSP3, GTIA_SIZEP0, GTIA_SIZEP3,
		player.dma_top, player.dma_bottom, player.left, player.right,
		player.top, player.bottom);
	for (index = 0u; index < 3u; ++index) {
		unsigned row_pointer = MEMORY_mem[dftrace_broad_row_lo + index] |
			((unsigned) MEMORY_mem[dftrace_broad_row_hi + index] << 8);
		unsigned previous = MEMORY_mem[dftrace_broad_state + 21u + index];
		unsigned cell_address = previous == 0u ? 0u : row_pointer + previous - 1u;
		/* The main loop is building the raster selected by ACTIVE_DLIST.  The
		 * host framebuffer and displayed_dlist_lo still describe the preceding
		 * completed raster until the next ANTIC frame boundary. */
		DFTracePhysicalBounds bolt = dftrace_bolt_physical_bounds(index,
			MEMORY_mem[dftrace_active_dlist_lo]);
		if (index != 0u)
			fputc(',', dftrace_broad_compositor_file);
		fprintf(dftrace_broad_compositor_file,
			"{\"slot\":%u,\"owner\":%u,\"state\":%u,\"x\":%u,\"y\":%u,"
			"\"raster_x\":%u,\"raster_y\":%u,"
			"\"row_pointer\":%u,\"previous_token\":%u,\"backing\":[%u,%u],"
			"\"footprint_address\":[%u,%u],\"footprint_cell\":[%u,%u],"
			"\"physical\":{\"valid\":%u,\"display_list\":%u,"
			"\"display_instruction\":%u,\"screen_column\":%u,"
			"\"screen_codes\":[%u,%u],\"glyph_rows\":[%u,%u],"
			"\"raster\":[%u,%u,%u,%u],\"cache_top\":%u}}",
			index, MEMORY_mem[dftrace_broad_state + 3u + index],
			MEMORY_mem[dftrace_broad_state + index],
			MEMORY_mem[dftrace_broad_state + 9u + index],
			MEMORY_mem[dftrace_broad_state + 12u + index],
			MEMORY_mem[dftrace_broad_state + 9u + index] & 0xfcu,
			MEMORY_mem[dftrace_broad_state + 12u + index], row_pointer, previous,
			MEMORY_mem[dftrace_broad_state + 18u + index],
			MEMORY_mem[dftrace_broad_state + 24u + index], cell_address,
			cell_address == 0u ? 0u : cell_address + 1u,
			cell_address == 0u ? 0u : MEMORY_mem[cell_address],
			cell_address == 0u ? 0u : MEMORY_mem[cell_address + 1u],
			bolt.valid, bolt.display_list, bolt.display_instruction,
			bolt.screen_column, bolt.code_left, bolt.code_right,
			bolt.glyph_first_row, bolt.glyph_last_row,
			bolt.left, bolt.right, bolt.top, bolt.bottom, bolt.cache_top);
	}
	fprintf(dftrace_broad_compositor_file, "]}\n");
}

static void dftrace_capture_capital_contact_decision(unsigned pc, unsigned slot)
{
	char path[1024];
	DFTracePhysicalBounds *player;
	DFTracePhysicalBounds *bolt;
	unsigned current_left;
	unsigned current_right;
	unsigned sweep_left;
	unsigned sweep_right;
	int requested_geometry;
	if (strcmp(dftrace_policy, "lower-contact-laser") == 0 ||
		dftrace_capital_contact_prefix == NULL ||
		*dftrace_capital_contact_prefix == '\0' ||
		dftrace_capital_contact_count != 0u || slot >= 3u ||
		MEMORY_mem[dftrace_broad_state + 3u + slot] != dftrace_capital_contact_owner)
		return;
	if ((dftrace_capital_contact_mode == 3u &&
		 pc != dftrace_pc_capital_player_aabb_miss) ||
		(dftrace_capital_contact_mode != 3u &&
		 pc != dftrace_pc_capital_player_aabb_hit))
		return;
	if (dftrace_capital_contact_mode != 3u &&
		MEMORY_mem[dftrace_broad_state + 30u] != 0u)
		return;
	player = &dftrace_last_player_physical;
	bolt = &dftrace_last_bolt_physical[slot];
	if (dftrace_last_physical_frame[slot] != dftrace_count ||
		!player->valid || !bolt->valid)
		return;
	current_left = MEMORY_mem[dftrace_broad_state + 9u + slot] & 0xfcu;
	current_right = current_left + 7u;
	sweep_left = bolt->left < current_left ? bolt->left : current_left;
	sweep_right = bolt->right > current_right ? bolt->right : current_right;
	if (sweep_left > player->right || sweep_right < player->left)
		return;
	requested_geometry = dftrace_capital_contact_mode == 0u ?
		bolt->bottom == player->top :
		dftrace_capital_contact_mode == 1u ?
		bolt->top == player->top + 4u :
		dftrace_capital_contact_mode == 2u ?
		bolt->top == player->bottom :
		bolt->bottom + 1u == player->top;
	/* The 16-raster lifecycle fixture asks for a real hit, not one exact
	 * edge alignment. The 32-raster geometry fixtures retain exact modes. */
	if (!requested_geometry && dftrace_capital_contact_limit != 16u)
		return;
	/* At the branch PC, screen RAM still represents the completed preceding
	 * raster.  Retain it as frame zero; subsequent main-loop entries capture
	 * the raster produced by this decision and its successors. */
	dftrace_broad_compositor_event("screenshot_capture_begin", slot);
	snprintf(path, sizeof(path), "%s-%02u.png",
		dftrace_capital_contact_prefix, dftrace_capital_contact_count);
	if (!dftrace_save_full_screenshot(path)) {
		fprintf(stderr, "voidstrike65 trace: capital contact screenshot failed: %s\n",
			path);
		exit(2);
	}
	dftrace_capital_contact_count = 1u;
	dftrace_capital_contact_primed = 1;
}

static void dftrace_remember_capital_physical(unsigned slot)
{
	if (slot >= 3u)
		return;
	dftrace_last_player_physical = dftrace_player_physical_bounds();
	dftrace_last_bolt_physical[slot] = dftrace_bolt_physical_bounds(slot,
		MEMORY_mem[dftrace_active_dlist_lo]);
	dftrace_last_physical_frame[slot] = dftrace_count;
}

/* draw_enemy_member publishes a member's 16-row P1/P2 body only on frames where
 * its Y moved; the licence for the skip is the invariant "the plane already
 * holds the body at the member's current Y".  Verify it directly rather than
 * trusting it: rebuild the expected plane from ENEMY_MEMBER_STATE, ENEMY_Y,
 * ENEMY_ARCHETYPE and the archetype body table, and count the visible rows that
 * differ.  A correct build reads 0 on every traced frame. */
/* The capsule on its plane: how many rows carry any bit, which colour clocks
 * the silhouette uses anywhere, and how many contiguous runs those rows form.
 * One capsule is one run; a trail or a stale image left behind by a failed
 * erase is two or more. */
/* WHAT THIS COUNTS, and why it is the capsule's own rows and not the page.
 * Corrected 2026-09-28 at roadmap 4.6 step 2's closure (owner decision 12,
 * class (b): the clause's condition is untouched; the observer behind it is
 * corrected to count what the clause is about).
 *
 * It used to walk all 256 rows of the $3B00 missile plane and count every
 * non-zero byte. But that plane had TWO writers. The capsule was one: the GTIA
 * fifth player, all four missiles at PRIOR = $10. The other is the BROADSIDE
 * warning marks, which OR in missile_masks = $0C, $30, $C0 for slots 0-2. So
 * a broadside charge landed in a counter named `pickup_missile_*` and read as
 * a capsule: MEASURED on `weapon-pickup-2-hunt-fire4`, 181 of the 514 PENDING
 * rows read 2-10 rows with union $0C/$30/$3C -- exactly those masks and their
 * union -- and made "Pending weapon pickup became visible or interactive" fire
 * on frames where no capsule was on the plane at all.
 *
 * RE-POINTED 2026-09-28 to $3F00, PLAYER3 (owner decision,
 * docs/plans/pickup-colour.md §7 item 2: the capsule left the GTIA fifth
 * player, whose only possible colour register was COLPF3 -- the Wingman's wing
 * and the Interceptor's pods -- for PLAYER3 with COLPM3 dedicated to it). The
 * broadside is gone from the capsule's plane entirely, but PLAYER3 still has a
 * second writer: the PLAYER FIGHTER EXPLOSION publishes its outer mask there
 * for 24 frames. The two can never be on screen together -- apply_player_damage
 * sets PLAYER_DYING and calls clear_transient_effects, which releases the
 * capsule, a frame before player_dying_tick begins the explosion -- so the same
 * two facts still separate the writers, with the explosion taking the
 * broadside's place in fact 2.
 *
 *  1. THE PUBLISHED WINDOW. render_/clear_fighter_pickup_pmg own exactly
 *     WEAPON_PICKUP_HEIGHT_SCANLINES rows from ENTITY_SCREEN_LO +
 *     WEAPON_PICKUP_SLOT, and hold ENTITY_SCREEN_HI + WEAPON_PICKUP_SLOT
 *     non-zero for precisely as long as those rows are published: the clear is
 *     guarded by it and zeroes it. Whatever is in that window is the capsule's
 *     row. The publisher's `iny` wraps at 256, so the window wraps here too.
 *  2. ANY BYTE OUTSIDE IT, WHILE NO EXPLOSION OWNS THE PLANE. A non-zero byte
 *     in a row the capsule does not currently own is capsule RESIDUE -- an
 *     image it drew and failed to erase. Keeping it is what preserves the
 *     trail detection the whole-page scan used to give the traversal and
 *     release clauses: a suppressed erase leaves 16-row silhouettes behind, so
 *     `plane_rows === 16` and `plane_rows === 0` still fail on them. While the
 *     player explosion's timer is non-zero its own rows lie outside the
 *     capsule's window, so they are skipped -- exactly as broadside marks were.
 *
 * The published values are unchanged for an intact capsule: every row of all
 * three 16-row silhouettes is non-zero and each silhouette's union is $FF, so
 * an ACTIVE capsule still reads rows 16, union $FF, blocks 1 -- which is what
 * the six other clauses pinning those three values assert. */
static void dftrace_measure_pickup_plane(unsigned *rows, unsigned *row_union,
	unsigned *blocks)
{
	unsigned char owned[256];
	unsigned row;
	unsigned index;
	int inside = 0;
	int counted_first = 0;
	int counted_last = 0;
	int exploding = MEMORY_mem[dftrace_fighter_explosion_timer] != 0u;
	*rows = 0u;
	*row_union = 0u;
	*blocks = 0u;
	for (row = 0u; row < 256u; ++row)
		owned[row] = 0u;
	/* The window the runtime says it is publishing right now. */
	if (MEMORY_mem[dftrace_entity_screen_hi + DFTRACE_WEAPON_PICKUP_SLOT] != 0u) {
		/* PLAYER3 uses a shifted base with an 8-bit Y index. Mirror the
		 * actual store addresses, including the wrap onto $3EFF. */
		unsigned first = MEMORY_mem[dftrace_entity_screen_lo + DFTRACE_WEAPON_PICKUP_SLOT];
		for (index = 0u; index < DFTRACE_WEAPON_PICKUP_HEIGHT_SCANLINES; ++index)
			owned[(first + index) & 0xffu] = 1u;
	}
	for (row = 0u; row < 256u; ++row) {
		unsigned value = MEMORY_mem[DFTRACE_PICKUP_PLANE - DFTRACE_PMG_Y_SHIFT + row];
		/* Inside the window: whatever is there is the capsule's row. Outside it:
		 * residue the capsule failed to erase -- unless the player explosion
		 * owns the plane this frame, when those rows are the explosion's. */
		if (value == 0u || (!owned[row] && exploding)) {
			inside = 0;
			continue;
		}
		++*rows;
		*row_union |= value;
		if (row == 0u)
			counted_first = 1;
		if (row == 255u)
			counted_last = 1;
		if (!inside) {
			++*blocks;
			inside = 1;
		}
	}
	/* The bottom positions cross the end of the renderer's 8-bit Y range. Count the runs around the wrap: that is still one capsule. */
	if (*blocks > 1u && counted_first && counted_last)
		--*blocks;
}

/* M6: 1 when P1's plane holds the lance's 8-row reticle at some line and
 * P1 is on screen (HPOS 40-215) - wherever the game is, boss sector or not. */
static unsigned dftrace_lance_reticle_shown(void)
{
	unsigned row, k, mark;
	if (!dftrace_lance_shape_known || GTIA_HPOSP1 < 40u || GTIA_HPOSP1 > 215u)
		return 0u;
	/* Either mark (journal §BH 2): the crosshair or the hollow one. */
	for (mark = 0u; mark < 2u; ++mark) {
		const unsigned char *bytes = mark == 0u ? dftrace_lance_shape_bytes : dftrace_lance_hollow_bytes;
		for (row = DFTRACE_ENEMY_PMG_TOP; row + 8u <= DFTRACE_ENEMY_PMG_BOTTOM; ++row) {
			for (k = 0u; k < 8u; ++k)
				if (MEMORY_mem[0x3d00u + row + k] != bytes[k])
					break;
			if (k == 8u)
				return 1u;
		}
	}
	return 0u;
}

static void dftrace_snapshot_enemy_pmg_mismatch(DFTraceFrame *frame, int accumulate)
{
	unsigned slot;
	unsigned archetype = MEMORY_mem[dftrace_enemy_archetype];
	unsigned height = MEMORY_mem[(dftrace_enemy_frame_heights + archetype) & 0xffffu];
	unsigned body = (dftrace_enemy_body_data + archetype * 16u) & 0xffffu;
	/* H11: intended profile/payload, independently of SMOD/cache correctness. */
	if (archetype == 0u && dftrace_heavy_look_flags != 0u && dftrace_heavy_look_body != 0u &&
		(MEMORY_mem[dftrace_heavy_look_flags] & 0x20u) != 0u)
		body = dftrace_heavy_look_body;
	/* M6: in the boss sector, once drawn, P1 holds the lance's reticle. */
	unsigned reticle = dftrace_lance_y != 0u && dftrace_lance_live && dftrace_boss_active()
		? MEMORY_mem[dftrace_lance_y] : 0u;
	/* M6 stage 1b (journal §BL 5): in the boss sector the torpedo's flight
	 * holds P1 (the hull) and P2 (the exhaust), its explosion P2; a spent
	 * lance (a kill) leaves the reticle's rows empty until the next one. */
	unsigned torpedo = dftrace_lance_beam != 0u && dftrace_lance_live && dftrace_boss_active() &&
		MEMORY_mem[dftrace_lance_beam] != 0u;
	unsigned spent = reticle != 0u && dftrace_lance_ready != 0u && MEMORY_mem[dftrace_lance_ready] == 0u;
	for (slot = 0u; slot < 2u; ++slot) {
		/* Rows are the game's logical lines; a line's byte is one below the
		 * page's (DFTRACE_PMG_Y_SHIFT, VS65-16). */
		unsigned plane = 0x3d00u + slot * 0x100u - DFTRACE_PMG_Y_SHIFT;
		unsigned live = MEMORY_mem[dftrace_enemy_member_state + slot] != 0u;
		unsigned y = MEMORY_mem[dftrace_enemy_y + slot];
		unsigned mismatch = 0u;
		unsigned first = DFTRACE_ENEMY_PMG_NO_ROW;
		unsigned row;
		for (row = DFTRACE_ENEMY_PMG_TOP; row < DFTRACE_ENEMY_PMG_BOTTOM; ++row) {
			unsigned expected = 0u;
			if (live && row >= y && row < y + height)
				expected = MEMORY_mem[(body + (row - y)) & 0xffffu];
			/* Independent expected body: intact profile + generated clear masks,
             * never the RAM copy or the renderer's source operand. */
            if (live && row >= y && row < y + height && dftrace_heavy_damage_stages != 0u &&
                dftrace_heavy_damage_holes != 0u && !dftrace_boss_active()) {
                unsigned stage = MEMORY_mem[dftrace_heavy_damage_stages + slot];
                if (stage >= 1u && stage <= 2u) {
                    unsigned table = dftrace_heavy_damage_holes + (archetype == 2u ? 12u : 0u) + (stage - 1u) * 6u;
                    unsigned hole;
                    for (hole = 0u; hole < 6u; hole += 2u)
                        if (MEMORY_mem[table + hole] == row - y)
                            expected &= ~MEMORY_mem[table + hole + 1u];
                }
            }
            if (slot == 0u && reticle != 0u && row >= reticle && row < reticle + 8u)
				expected = dftrace_lance_hollow != 0u && MEMORY_mem[dftrace_lance_hollow] != 0u
					? dftrace_lance_hollow_bytes[row - reticle]
					: MEMORY_mem[(dftrace_lance_shape + (row - reticle)) & 0xffffu];
			if (torpedo)
				continue;
			if (slot == 0u && spent && row >= reticle && row < reticle + 8u &&
				MEMORY_mem[(plane + row) & 0xffffu] == 0u)
				continue;
			if (MEMORY_mem[(plane + row) & 0xffffu] == expected)
				continue;
			++mismatch;
			if (first == DFTRACE_ENEMY_PMG_NO_ROW)
				first = row;
		}
		if (accumulate && frame->enemy_pmg_mismatch[slot] >= mismatch)
			continue;
		frame->enemy_pmg_mismatch[slot] = mismatch;
		frame->enemy_pmg_mismatch_row[slot] = first;
		frame->enemy_pmg_mismatch_writer[slot] = first == DFTRACE_ENEMY_PMG_NO_ROW
			? 0u : dftrace_enemy_pmg_last_writer[slot][(first - DFTRACE_PMG_Y_SHIFT) & 0xffu];
	}
}

static void dftrace_snapshot(DFTraceFrame *frame)
{
	unsigned pickup_row;
	frame->dma_ctl = ANTIC_DMACTL;
	frame->nmi_en = ANTIC_NMIEN;
	frame->projectiles = dftrace_count_nonzero(dftrace_projectile_active,
		DFTRACE_PROJECTILE_ARRAY_STRIDE);
	frame->broadside = dftrace_count_nonzero(dftrace_broad_state, 3);
	frame->far_rendered = dftrace_count_far_rendered();
	/* The Heavy formation is ACTIVE (enemy_active == 1). Named live_interceptor
	 * until chore/evidence-integrity (Lights audit LA-7): it never read the
	 * Light archetype; light_archetype0-3 do. */
	frame->live_heavy_formation = MEMORY_mem[dftrace_enemy_active] == 1;
	frame->fighter_explosion = dftrace_count_nonzero(dftrace_fighter_explosion_timer, 2);
	frame->capital_explosion = dftrace_count_nonzero(dftrace_capital_explosion_timer, 2);
	frame->music_active = MEMORY_mem[dftrace_music_active] != 0;
	frame->fire_sfx = MEMORY_mem[dftrace_fire_timer] != 0;
	frame->hit_sfx = MEMORY_mem[dftrace_hit_timer] != 0;
	frame->capital_sfx = MEMORY_mem[dftrace_capital_sound_timer] != 0;
	frame->sound_enabled = MEMORY_mem[dftrace_sound_enabled] != 0;
	frame->player_lifecycle = MEMORY_mem[dftrace_player_lifecycle];
	frame->player_x = MEMORY_mem[dftrace_player_x];
	frame->player_y = MEMORY_mem[dftrace_player_y];
	frame->player_health = MEMORY_mem[dftrace_broad_state + 29u];
	frame->player_lives = MEMORY_mem[dftrace_player_lifecycle + 1u];
	frame->player_invulnerability = MEMORY_mem[dftrace_player_lifecycle + 2u];
	frame->player_damage_cooldown = MEMORY_mem[dftrace_broad_state + 30u];
	frame->player_damage_applied = MEMORY_mem[dftrace_broad_state + 37u];
	frame->prior = GTIA_PRIOR;
	frame->sector_state = MEMORY_mem[dftrace_sector_state];
	frame->gameplay_frame = MEMORY_mem[dftrace_gameplay_frame];
	frame->active_gameplay_frame = MEMORY_mem[dftrace_active_gameplay_frame_lo] |
		((unsigned) MEMORY_mem[dftrace_active_gameplay_frame_lo + 1u] << 8);
	frame->enemy_state = MEMORY_mem[dftrace_enemy_active];
	frame->enemy_y = MEMORY_mem[dftrace_enemy_y];
	for (unsigned slot = 0u; slot < 2u; ++slot) {
		frame->enemy_slot_x[slot] = MEMORY_mem[dftrace_enemy_x + slot];
		frame->enemy_slot_y[slot] = MEMORY_mem[dftrace_enemy_y + slot];
		frame->enemy_hpos[slot] = slot == 0u ? GTIA_HPOSP1 : GTIA_HPOSP2;
		frame->enemy_pmg_rows[slot] = dftrace_count_nonzero(0x3d00u + slot * 0x100u, 256u);
	}
	dftrace_snapshot_enemy_pmg_mismatch(frame, 0);
	for (unsigned member = 0u; member < 3u; ++member) {
		frame->enemy_member_state[member] = MEMORY_mem[dftrace_enemy_member_state + member];
		frame->enemy_member_hp[member] = MEMORY_mem[dftrace_enemy_hp + member];
	}
	frame->enemy_live_count = MEMORY_mem[dftrace_enemy_live_count];
	frame->enemy_projectiles = dftrace_count_nonzero(
		dftrace_projectile_active + DFTRACE_INTERCEPTOR_SLOT_BASE,
		DFTRACE_INTERCEPTOR_SLOT_COUNT);
	frame->director_phase = MEMORY_mem[dftrace_director_state];
	frame->director_rng = MEMORY_mem[dftrace_director_state + 5u];
	frame->director_intensity = MEMORY_mem[dftrace_director_state + 2u];
	frame->director_reaction = MEMORY_mem[dftrace_director_state + 3u];
	frame->director_recovery = MEMORY_mem[dftrace_director_state + 4u];
	frame->difficulty = MEMORY_mem[dftrace_difficulty_setting];
	frame->active_muzzles = dftrace_count_nonzero(dftrace_muzzle_screen_hi, 2);
	frame->entity_active = MEMORY_mem[dftrace_entity_active_count];
	frame->entity_x = MEMORY_mem[dftrace_entity_x];
	frame->entity_y = MEMORY_mem[dftrace_entity_y];
	frame->entity_vx = MEMORY_mem[dftrace_entity_vx];
	frame->entity_move_accumulator = MEMORY_mem[dftrace_entity_move_accumulator];
	frame->entity_vertical_accumulator = MEMORY_mem[dftrace_entity_vertical_accumulator];
	frame->entity_render_id = MEMORY_mem[dftrace_entity_render_id];
	frame->entity_active_mask = MEMORY_mem[dftrace_entity_active_mask];
	frame->pickup_booster_state = MEMORY_mem[dftrace_entity_state + 2u];
	frame->pickup_state = MEMORY_mem[dftrace_entity_state + 1u] != 0u ?
		MEMORY_mem[dftrace_entity_state + 1u] : frame->pickup_booster_state;
	frame->pickup_counter = MEMORY_mem[dftrace_entity_hp + 1u];
	frame->pickup_x = MEMORY_mem[dftrace_entity_x + 1u];
	frame->pickup_y = MEMORY_mem[dftrace_entity_y + 1u];
	frame->pickup_timer_lo = MEMORY_mem[dftrace_entity_timer +
		(frame->pickup_booster_state != 0u ? 2u : 1u)];
	frame->pickup_timer_hi = MEMORY_mem[dftrace_entity_move_accumulator +
		(frame->pickup_booster_state != 0u ? 2u : 1u)];
	frame->pickup_animation = MEMORY_mem[dftrace_entity_owner +
		(frame->pickup_booster_state != 0u ? 2u : 1u)];
	frame->pickup_render_id = MEMORY_mem[dftrace_entity_render_id + 1u];
	frame->pickup_drawn_mask = MEMORY_mem[dftrace_entity_drawn_mask + 1u];
	frame->pickup_pmg_rows = 0u;
	frame->missile_plane_rows = 0u;
	for (pickup_row = 0u; pickup_row < 256u; ++pickup_row) {
		if (MEMORY_mem[DFTRACE_PICKUP_PLANE + pickup_row] != 0u)
			++frame->pickup_pmg_rows;
		if (MEMORY_mem[0x3b00u + pickup_row] != 0u)
			++frame->missile_plane_rows;
	}
	dftrace_measure_pickup_plane(&frame->pickup_plane_rows,
		&frame->pickup_plane_union, &frame->pickup_plane_blocks);
	frame->pickup_hposp3 = GTIA_HPOSP3;
	frame->pickup_sizep3 = GTIA_SIZEP3;
	frame->pickup_screen_lo = MEMORY_mem[dftrace_entity_screen_lo + 1u];
	frame->pickup_screen_hi = MEMORY_mem[dftrace_entity_screen_hi + 1u];
	frame->pickup_pmg_byte_top = frame->pickup_screen_hi == 0u ? 0u :
		MEMORY_mem[DFTRACE_PICKUP_PLANE + frame->pickup_screen_lo];
	frame->pickup_pmg_byte_middle = frame->pickup_screen_hi == 0u ? 0u :
		MEMORY_mem[DFTRACE_PICKUP_PLANE + frame->pickup_screen_lo + 7u];
	frame->pickup_pmg_byte_bottom = frame->pickup_screen_hi == 0u ? 0u :
		MEMORY_mem[DFTRACE_PICKUP_PLANE + frame->pickup_screen_lo + 15u];
	frame->pickup_gractl = GTIA_GRACTL;
	for (unsigned slot = 0u; slot < 4u; ++slot) {
		frame->entity_type[slot] = MEMORY_mem[dftrace_entity_type + slot];
		frame->entity_state[slot] = MEMORY_mem[dftrace_entity_state + slot];
	}
	frame->score_lo = MEMORY_mem[dftrace_score_lo];
	frame->score_hi = MEMORY_mem[dftrace_score_hi];
	frame->score_top = MEMORY_mem[dftrace_score_top];
}

static unsigned dftrace_logical_row_address(unsigned row)
{
	if (row == 0u)
		return DFTRACE_DIVIDER_SCREEN;
	if (row > DFTRACE_RING_ROWS)
		return 0u;
	return MEMORY_mem[dftrace_playfield_row_lo + row - 1u] |
		(MEMORY_mem[dftrace_playfield_row_hi + row - 1u] << 8);
}

static int dftrace_interceptor_display_position(unsigned address,
	unsigned *raster_row, unsigned *raster_column)
{
	unsigned row;
	if (address >= DFTRACE_DIVIDER_SCREEN && address < DFTRACE_DIVIDER_SCREEN + 40u) {
		*raster_row = 0u;
		*raster_column = address - DFTRACE_DIVIDER_SCREEN;
		return 1;
	}
	for (row = 0u; row < DFTRACE_RING_ROWS; ++row) {
		unsigned base = 0x7f00u + dftrace_displayed_dlist_lo;
		unsigned pointer = MEMORY_mem[base + 4u + row * 3u] |
			((unsigned) MEMORY_mem[base + 5u + row * 3u] << 8);
		if (address >= pointer && address < pointer + 40u) {
			*raster_row = row + 1u;
			*raster_column = address - pointer;
			return 1;
		}
	}
	*raster_row = 0xffffffffu;
	*raster_column = 0xffffffffu;
	return 0;
}

/* Diagnostic-only first-writer journal. The observer runs immediately after
 * the previous instruction completed, so the previous PC plus the unchanged
 * X/Y registers identify the exact effective address of every production
 * store used by screen, ring and PMG publishers. No guest byte is modified. */
static int dftrace_first_writer_effective_address(unsigned pc,
	unsigned x_register, unsigned y_register, unsigned *address)
{
	unsigned opcode = MEMORY_mem[pc];
	unsigned operand = MEMORY_mem[(pc + 1u) & 0xffffu];
	unsigned base;
	switch (opcode) {
	case 0x81u: /* STA (zp,X) */
		operand = (operand + x_register) & 0xffu;
		*address = MEMORY_mem[operand] |
			((unsigned) MEMORY_mem[(operand + 1u) & 0xffu] << 8);
		return 1;
	case 0x91u: /* STA (zp),Y */
		base = MEMORY_mem[operand] |
			((unsigned) MEMORY_mem[(operand + 1u) & 0xffu] << 8);
		*address = (base + y_register) & 0xffffu;
		return 1;
	case 0x8du: /* STA abs */
	case 0x8eu: /* STX abs */
	case 0x8cu: /* STY abs */
	case 0xeeu: /* INC abs */
	case 0xceu: /* DEC abs */
	case 0x0eu: /* ASL abs */
	case 0x4eu: /* LSR abs */
	case 0x2eu: /* ROL abs */
	case 0x6eu: /* ROR abs */
		*address = operand |
			((unsigned) MEMORY_mem[(pc + 2u) & 0xffffu] << 8);
		return 1;
	case 0x9du: /* STA abs,X */
	case 0xfeu: /* INC abs,X */
	case 0xdeu: /* DEC abs,X */
	case 0x1eu: /* ASL abs,X */
	case 0x5eu: /* LSR abs,X */
	case 0x3eu: /* ROL abs,X */
	case 0x7eu: /* ROR abs,X */
		base = operand | ((unsigned) MEMORY_mem[(pc + 2u) & 0xffffu] << 8);
		*address = (base + x_register) & 0xffffu;
		return 1;
	case 0x99u: /* STA abs,Y */
		base = operand | ((unsigned) MEMORY_mem[(pc + 2u) & 0xffffu] << 8);
		*address = (base + y_register) & 0xffffu;
		return 1;
	/* M6 stage 1b: the zero page's stores (the lance's state at $B6 on, the
	 * zero_page_b6 watch). */
	case 0x85u: /* STA zp */
	case 0x86u: /* STX zp */
	case 0x84u: /* STY zp */
	case 0xe6u: /* INC zp */
	case 0xc6u: /* DEC zp */
	case 0x06u: /* ASL zp */
	case 0x46u: /* LSR zp */
	case 0x26u: /* ROL zp */
	case 0x66u: /* ROR zp */
		*address = operand;
		return 1;
	case 0x95u: /* STA zp,X */
	case 0x94u: /* STY zp,X */
	case 0xf6u: /* INC zp,X */
	case 0xd6u: /* DEC zp,X */
	case 0x16u: /* ASL zp,X */
	case 0x56u: /* LSR zp,X */
	case 0x36u: /* ROL zp,X */
	case 0x76u: /* ROR zp,X */
		*address = (operand + x_register) & 0xffu;
		return 1;
	case 0x96u: /* STX zp,Y */
		*address = (operand + y_register) & 0xffu;
		return 1;
	default:
		return 0;
	}
}

/* S5-1 (plan s5-boss-regions §2.7, §4.7): the writer inventory of two ranges
 * over a whole session, in every phase - slot F ($5200-$53FF, the HUD
 * charset's unused upper half the boss's region block is read into) and the
 * HUD row ($4000-$4027): each distinct writer PC, its count, its first and
 * last host frame and address. Decoded from the completed store's effective
 * address (the hook runs before the next opcode), as the first-writer journal
 * above; zero-page stores cannot reach either range. Written at exit to
 * DFWATCH_OUTPUT (JSON); off when it is unset. Observes, never writes. */
#define DFWATCH_RANGES 10u
#define DFWATCH_WRITERS 128u
typedef struct {
	unsigned pc, count, first_frame, last_frame, first_address, last_address;
	unsigned min_address, max_address;  /* S5-3: every address it wrote lies between */
	unsigned dock_owner; /* 0 ordinary, 1 dock disk run, 2 installed dock code */
	unsigned boss_owner; /* installed boss region, or 0 outside its gameplay phase */
} DFWatchWriter;
/* M6 stage 1: the window's unclaimed tail, from DFWATCH_TAIL_START (the
 * window's end, from the build's manifest) to $BC00 - the VOID LANCE's run
 * at its top (decision BD 6); empty when unset. */
/* M6 stage 1b (journal §BL, the owner's answer): page 4, $0400-$04FF - the
 * lance's second run (slot H) since the torpedo; the OS's cassette buffer. */
static unsigned dfwatch_start[DFWATCH_RANGES] = { 0x5200u, 0x4000u, 0xbc00u, 0x0400u, 0x00b6u, 0x0c00u, 0x0500u, 0x3615u, 0x549eu, 0xb8fbu };
static const unsigned dfwatch_end[DFWATCH_RANGES] = { 0x5400u, 0x4028u, 0xbc00u, 0x0500u, 0x0100u, 0x1180u, 0x0c00u, 0x3aefu, 0x54beu, 0xb900u };
static const char *const dfwatch_name[DFWATCH_RANGES] = { "slot_f", "hud_row", "window_tail", "page_4", "zero_page_b6", "menu", "summary", "main_l1", "m3h", "b8fb" };
static DFWatchWriter dfwatch_writers[DFWATCH_RANGES][DFWATCH_WRITERS];
static unsigned dfwatch_counts[DFWATCH_RANGES];
static unsigned dfwatch_overflow[DFWATCH_RANGES];
static int dfwatch_state = -1;
static const char *dfwatch_path;
static unsigned dfwatch_previous_pc;
static unsigned dfwatch_dock_sector, dfwatch_dock_sectors, dfwatch_dock_bytes, dfwatch_dock_installed;

static void dfwatch_write(void)
{
	FILE *file = fopen(dfwatch_path, "w");
	unsigned range, index;
	if (file == NULL)
		return;
	fputs("{", file);
	for (range = 0u; range < DFWATCH_RANGES; ++range) {
		fprintf(file, "%s\"%s\":{\"start\":%u,\"end\":%u,\"overflow\":%u,\"writers\":[",
			range == 0u ? "" : ",", dfwatch_name[range], dfwatch_start[range],
			dfwatch_end[range], dfwatch_overflow[range]);
		for (index = 0u; index < dfwatch_counts[range]; ++index) {
			const DFWatchWriter *writer = &dfwatch_writers[range][index];
			fprintf(file, "%s{\"pc\":%u,\"count\":%u,\"first_frame\":%u,\"last_frame\":%u,"
				"\"first_address\":%u,\"last_address\":%u,\"min_address\":%u,\"max_address\":%u,\"dock_owner\":%u,\"boss_owner\":%u}",
				index == 0u ? "" : ",",
				writer->pc, writer->count, writer->first_frame, writer->last_frame,
				writer->first_address, writer->last_address, writer->min_address, writer->max_address, writer->dock_owner,
				writer->boss_owner);
		}
		fputs("]}", file);
	}
	fputs("}\n", file);
	fclose(file);
}

static void dfwatch_track(unsigned pc, unsigned x_register, unsigned y_register)
{
	unsigned previous = dfwatch_previous_pc, address, range, index;
	dfwatch_previous_pc = pc;
	if (dfwatch_state < 0) {
		dfwatch_path = getenv("DFWATCH_OUTPUT");
		dfwatch_state = dfwatch_path != NULL && *dfwatch_path != '\0';
		{
			const char *tail = getenv("DFWATCH_TAIL_START");
			const char *sector = getenv("DFWATCH_DOCK_SECTOR"), *sectors = getenv("DFWATCH_DOCK_SECTORS");
			if (tail != NULL && *tail != '\0')
				dfwatch_start[2] = (unsigned) strtoul(tail, NULL, 0) & 0xffffu;
			if (sector != NULL && sectors != NULL) {
				dfwatch_dock_sector = (unsigned) strtoul(sector, NULL, 0);
				dfwatch_dock_sectors = (unsigned) strtoul(sectors, NULL, 0);
			}
		}
		if (dfwatch_state)
			atexit(dfwatch_write);
	}
	if (dfwatch_dock_sectors != 0u && pc == 0x5200u && MEMORY_mem[0x86b3u] == 0u &&
		dfwatch_dock_bytes == dfwatch_dock_sectors * 128u)
		dfwatch_dock_installed = 1u;
	if (!dfwatch_state || previous == 0u ||
		!dftrace_first_writer_effective_address(previous, x_register, y_register, &address))
		return;
	for (range = 0u; range < DFWATCH_RANGES; ++range) {
		DFWatchWriter *writer;
		unsigned dock_owner = 0u, boss_owner = 0u;
		if (address < dfwatch_start[range] || address >= dfwatch_end[range])
			continue;
		if (range == 0u && dfwatch_dock_sectors != 0u) {
			unsigned sector = MEMORY_mem[0xbc06u] | ((unsigned) MEMORY_mem[0xbc07u] << 8);
			if (previous >= 0xa000u && previous < 0xa600u) {
				dfwatch_dock_installed = 0u;
				if (sector >= dfwatch_dock_sector && sector < dfwatch_dock_sector + dfwatch_dock_sectors &&
					MEMORY_mem[0x86b3u] == 0u && (address - 0x5200u) / 128u == sector - dfwatch_dock_sector) {
					dock_owner = 1u;
					/* The next install must observe a complete ordered read. */
					if (address == 0x5200u) dfwatch_dock_bytes = 0u;
					if (address == 0x5200u + dfwatch_dock_bytes) ++dfwatch_dock_bytes;
				}
				else dfwatch_dock_bytes = 0u;
			}
			else if (dfwatch_dock_installed && previous >= 0x5200u && previous < 0x5400u)
				dock_owner = 2u;
			else {
				dfwatch_dock_installed = 0u;
				dfwatch_dock_bytes = 0u;
			}
		}
		/* Boss owners share the same PC range. Each writer's address bounds
		 * must describe one installed image throughout a campaign replay. */
		if (range == 0u && dock_owner == 0u && previous >= 0x5200u && previous < 0x5400u &&
			MEMORY_mem[dftrace_game_state] == 6u && dftrace_boss_active())
			boss_owner = dftrace_level_region();
		for (index = 0u; index < dfwatch_counts[range]; ++index)
			if (dfwatch_writers[range][index].pc == previous &&
				dfwatch_writers[range][index].dock_owner == dock_owner &&
				dfwatch_writers[range][index].boss_owner == boss_owner)
				break;
		if (index == dfwatch_counts[range]) {
			if (index == DFWATCH_WRITERS) {
				++dfwatch_overflow[range];
				return;
			}
			writer = &dfwatch_writers[range][dfwatch_counts[range]++];
			writer->pc = previous;
			writer->dock_owner = dock_owner;
			writer->boss_owner = boss_owner;
			writer->count = 0u;
			writer->first_frame = (unsigned) Atari800_nframes;
			writer->first_address = address;
			writer->min_address = writer->max_address = address;
		}
		writer = &dfwatch_writers[range][index];
		++writer->count;
		writer->last_frame = (unsigned) Atari800_nframes;
		writer->last_address = address;
		if (address < writer->min_address) writer->min_address = address;
		if (address > writer->max_address) writer->max_address = address;
	}
}

/* S5-1 (owner decision Q8): the HUD row as the boss entry began
 * (_asm_boss_enter) and as the install first reaches the main loop; printed
 * on the entry row as hex (coverage.boss_entry_hud). */
static UBYTE dfhud_entry_before[40], dfhud_entry_after[40];
static int dfhud_entry_state;              /* 0 none, 1 before taken, 2 both */
static unsigned dftrace_pc_main_loop;

/* Diagnostic-only Player PairShot lifecycle/publication journal. It observes
 * completed production stores and never writes guest state. */
static void dftrace_player_pairshot_frame_begin(void)
{
	unsigned slot;
	if (dftrace_player_pairshot_output == NULL)
		return;
	for (slot = 0u; slot < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++slot) {
		dftrace_player_pairshot_before_active[slot] =
			MEMORY_mem[dftrace_projectile_active + slot];
		dftrace_player_pairshot_before_y[slot] = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 2u + slot];
		dftrace_player_pairshot_before_lifetime[slot] = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 4u + slot];
		dftrace_player_pairshot_active_shadow[slot] =
			dftrace_player_pairshot_before_active[slot];
		dftrace_player_pairshot_update_count[slot] = 0u;
		dftrace_player_pairshot_render_count[slot] = 0u;
		dftrace_player_pairshot_write_count[slot] = 0u;
		dftrace_player_pairshot_allocations[slot] = 0u;
		dftrace_player_pairshot_releases[slot] = 0u;
		dftrace_player_pairshot_selected_code[slot] = 0xffffffffu;
		dftrace_player_pairshot_published_code[slot] = 0xffffffffu;
		dftrace_player_pairshot_publication_writer[slot] = 0u;
	}
	dftrace_player_pairshot_glyph_writes = 0u;
	dftrace_player_pairshot_glyph_last_writer = 0u;
	dftrace_player_pairshot_gameplay_chbase_writes = 0u;
	dftrace_player_pairshot_hud_chbase_writes = 0u;
}

static void dftrace_player_pairshot_track(unsigned pc,
	unsigned x_register, unsigned y_register)
{
	unsigned address;
	if (dftrace_player_pairshot_output == NULL)
		return;
	if (pc == dftrace_pc_claim_projectile &&
		x_register < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT)
		++dftrace_player_pairshot_render_count[x_register];
	if (pc == dftrace_pc_compose_start &&
		x_register < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT)
		dftrace_player_pairshot_selected_code[x_register] =
			MEMORY_mem[dftrace_loader_repeat_value] & 0x7fu;
	if (dftrace_previous_pc == 0u ||
		!dftrace_first_writer_effective_address(dftrace_previous_pc,
			x_register, y_register, &address))
		return;
	if (address >= DFTRACE_CHARSET + DFTRACE_PLAYER_GLYPH_FIRST * 8u &&
		address < DFTRACE_CHARSET +
			(DFTRACE_PLAYER_GLYPH_FIRST + DFTRACE_PLAYER_GLYPH_COUNT) * 8u) {
		++dftrace_player_pairshot_glyph_writes;
		dftrace_player_pairshot_glyph_last_writer = dftrace_previous_pc;
	}
	if (address == 0xd409u) {
		if (ANTIC_CHBASE == 0x44u) {
			++dftrace_player_pairshot_gameplay_chbase_writes;
			dftrace_player_pairshot_gameplay_chbase_writer = dftrace_previous_pc;
			dftrace_player_pairshot_gameplay_chbase_host =
				(unsigned) Atari800_nframes;
		}
		else if (ANTIC_CHBASE == 0x50u) {
			++dftrace_player_pairshot_hud_chbase_writes;
			dftrace_player_pairshot_hud_chbase_writer = dftrace_previous_pc;
			dftrace_player_pairshot_hud_chbase_host =
				(unsigned) Atari800_nframes;
		}
	}
	if (address >= dftrace_projectile_active &&
		address < dftrace_projectile_active + DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT) {
		unsigned slot = address - dftrace_projectile_active;
		unsigned prior = dftrace_player_pairshot_active_shadow[slot];
		unsigned active = MEMORY_mem[address];
		if (prior == 0u && active != 0u) {
			++dftrace_player_pairshot_allocations[slot];
			dftrace_player_pairshot_allocation_frame[slot] = dftrace_count;
		}
		else if (prior != 0u && active == 0u) {
			++dftrace_player_pairshot_releases[slot];
			dftrace_player_pairshot_release_frame[slot] = dftrace_count;
		}
		dftrace_player_pairshot_active_shadow[slot] = active;
	}
	if (address >= dftrace_projectile_active + DFTRACE_PROJECTILE_ARRAY_STRIDE * 2u &&
		address < dftrace_projectile_active + DFTRACE_PROJECTILE_ARRAY_STRIDE * 2u +
			DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT &&
		dftrace_previous_pc >= dftrace_pc_projectile_update_start &&
		dftrace_previous_pc < dftrace_pc_interceptor_update_start)
		++dftrace_player_pairshot_update_count[address -
			(dftrace_projectile_active + DFTRACE_PROJECTILE_ARRAY_STRIDE * 2u)];
	if (((address >= DFTRACE_DIVIDER_SCREEN &&
		address < DFTRACE_DIVIDER_SCREEN + 40u) ||
		(address >= DFTRACE_RING_SCREEN && address < DFTRACE_RING_END)) &&
		dftrace_previous_pc >= dftrace_pc_render_slot &&
		dftrace_previous_pc < dftrace_pc_render_end &&
		x_register < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT) {
		unsigned owned = MEMORY_mem[dftrace_projectile_screen_lo + x_register] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + x_register] << 8);
		if (address == owned)
		{
			++dftrace_player_pairshot_write_count[x_register];
			dftrace_player_pairshot_published_code[x_register] =
				MEMORY_mem[address] & 0x7fu;
			dftrace_player_pairshot_publication_writer[x_register] =
				dftrace_previous_pc;
			if (dftrace_player_pairshot_selected_code[x_register] == 0xffffffffu)
				dftrace_player_pairshot_selected_code[x_register] =
					dftrace_player_pairshot_published_code[x_register];
		}
	}
}

static void dftrace_write_player_pairshots(DFTraceFrame *frame)
{
	FILE *file;
	unsigned slot;
	if (dftrace_player_pairshot_output == NULL)
		return;
	file = fopen(dftrace_player_pairshot_output,
		dftrace_player_pairshot_output_initialised ? "a" : "w");
	if (file == NULL) {
		perror("voidstrike65 player PairShot trace");
		exit(2);
	}
	if (!dftrace_player_pairshot_output_initialised) {
		fputs("session,frame,host_frame,pal_frame,slot,active_before,active_after,weapon_mode,y_before,y_after,delta_y,update_count,render_count,character_write_count,lifetime_before,lifetime_after,allocation_count,release_count,allocation_frame,release_frame,rendered,screen_address,screen_code,screen_row,screen_top,render_phase,expected_phase,phase_match,visible_y,fire_input,fire_accepts,burst_state,burst_remaining,burst_timer,active_player_pairshots,active_enemy_pairshots,sector_state,world_event,effects_active,gameplay_frame,active_frame,chbase_end,charset_address,glyph_bank_address,glyph_bank_hash,horizontal_phase,vertical_phase,glyph_address,ring_head_address,ring_head_physical,glyph_write_count,glyph_last_writer,selected_code,published_code,publication_writer,gameplay_chbase_writes,gameplay_chbase_writer,gameplay_chbase_host,hud_chbase_writes,hud_chbase_writer,hud_chbase_host\n", file);
		dftrace_player_pairshot_output_initialised = 1u;
	}
	for (slot = 0u; slot < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++slot) {
		unsigned active = MEMORY_mem[dftrace_projectile_active + slot];
		unsigned y = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 2u + slot];
		unsigned lifetime = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 4u + slot];
		unsigned rendered = MEMORY_mem[dftrace_projectile_rendered + slot];
		unsigned address = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
		unsigned code = MEMORY_mem[address] & 0x7fu;
		unsigned phase_code = dftrace_player_pairshot_selected_code[slot] !=
			0xffffffffu ? dftrace_player_pairshot_selected_code[slot] : code;
		unsigned row = y >= 16u && y <= 240u ? (y - 16u) / 8u : 0xffffffffu;
		unsigned screen_top = y & 0xf8u;
		unsigned render_phase = phase_code >= 11u && phase_code < 47u ?
			(phase_code - 11u) % 9u :
			0xffffffffu;
		unsigned expected_phase = y & 7u;
		unsigned shot_mask = (MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE + slot] & 2u) != 0u ? 0x0cu : 0xc0u;
		unsigned phase_match = 1u;
		unsigned phase_row;
		for (phase_row = 0u; phase_row < 4u; ++phase_row) {
			unsigned row_offset = (expected_phase + (phase_row & 1u) +
				(phase_row >= 2u ? 4u : 0u)) & 7u;
			if ((MEMORY_mem[DFTRACE_CHARSET + phase_code * 8u + row_offset] & shot_mask) !=
				shot_mask)
				phase_match = 0u;
		}
		unsigned visible_y = render_phase != 0xffffffffu ?
			screen_top + render_phase : 0xffffffffu;
		unsigned delta_y = (dftrace_player_pairshot_before_y[slot] - y) & 0xffu;
		fprintf(file, "%s,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u",
			dftrace_session, dftrace_count, (unsigned) Atari800_nframes,
			MEMORY_mem[dftrace_gameplay_frame], slot,
			dftrace_player_pairshot_before_active[slot], active,
			MEMORY_mem[dftrace_entity_state + 2u],
			dftrace_player_pairshot_before_y[slot], y, delta_y,
			dftrace_player_pairshot_update_count[slot],
			dftrace_player_pairshot_render_count[slot],
			dftrace_player_pairshot_write_count[slot],
			dftrace_player_pairshot_before_lifetime[slot], lifetime,
			dftrace_player_pairshot_allocations[slot],
			dftrace_player_pairshot_releases[slot],
			dftrace_player_pairshot_allocation_frame[slot],
			dftrace_player_pairshot_release_frame[slot], rendered, address, code,
			row, screen_top, render_phase, expected_phase, phase_match, visible_y,
			GTIA_TRIG[0] == 0u, frame->fire_accept_calls,
			MEMORY_mem[dftrace_player_burst_state],
			MEMORY_mem[dftrace_player_burst_state + 1u],
			MEMORY_mem[dftrace_player_burst_state + 2u],
			dftrace_count_nonzero(dftrace_projectile_active,
				DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT),
			dftrace_count_nonzero(dftrace_projectile_active + DFTRACE_INTERCEPTOR_SLOT_BASE,
				DFTRACE_INTERCEPTOR_SLOT_COUNT), frame->sector_state,
			(frame->events & DFTRACE_EVENT_WORLD) != 0u,
			MEMORY_mem[dftrace_effect_active_mask], frame->gameplay_frame,
			frame->active_gameplay_frame);
		{
			unsigned ring_head = MEMORY_mem[dftrace_playfield_row_lo] |
				((unsigned) MEMORY_mem[dftrace_playfield_row_hi] << 8);
			unsigned ring_physical = ring_head >= DFTRACE_RING_SCREEN &&
				ring_head < DFTRACE_RING_END ? (ring_head - DFTRACE_RING_SCREEN) / 40u :
				0xffffffffu;
			unsigned horizontal_phase = (MEMORY_mem[dftrace_projectile_active +
				DFTRACE_PROJECTILE_ARRAY_STRIDE + slot] & 2u) != 0u ? 2u : 0u;
			fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u\n",
				ANTIC_CHBASE, (unsigned) ANTIC_CHBASE << 8, DFTRACE_CHARSET +
				DFTRACE_PLAYER_GLYPH_FIRST * 8u,
				dftrace_hash_bytes(DFTRACE_CHARSET + DFTRACE_PLAYER_GLYPH_FIRST * 8u,
					DFTRACE_PLAYER_GLYPH_COUNT * 8u), horizontal_phase, expected_phase,
				DFTRACE_CHARSET + code * 8u, ring_head, ring_physical,
				dftrace_player_pairshot_glyph_writes,
				dftrace_player_pairshot_glyph_last_writer,
				dftrace_player_pairshot_selected_code[slot],
				dftrace_player_pairshot_published_code[slot],
				dftrace_player_pairshot_publication_writer[slot],
				dftrace_player_pairshot_gameplay_chbase_writes,
				dftrace_player_pairshot_gameplay_chbase_writer,
				dftrace_player_pairshot_gameplay_chbase_host,
				dftrace_player_pairshot_hud_chbase_writes,
				dftrace_player_pairshot_hud_chbase_writer,
				dftrace_player_pairshot_hud_chbase_host);
		}
	}
	if (fclose(file) != 0) {
		perror("voidstrike65 player PairShot trace close");
		exit(2);
	}
}

static void dftrace_first_writer_position(unsigned address,
	unsigned *logical_row, unsigned *column, unsigned *physical_row)
{
	unsigned raster_row;
	unsigned raster_column;
	*logical_row = 0xffffffffu;
	*column = 0xffffffffu;
	*physical_row = 0xffffffffu;
	if (address >= DFTRACE_RING_SCREEN && address < DFTRACE_RING_END)
		*physical_row = (address - DFTRACE_RING_SCREEN) / 40u;
	if (dftrace_interceptor_display_position(address, &raster_row, &raster_column)) {
		*logical_row = raster_row;
		*column = raster_column;
	}
}

static void dftrace_first_writer_emit(const char *kind, unsigned address,
	unsigned old_value, unsigned new_value, unsigned writer_pc,
	unsigned x_register, unsigned y_register, unsigned owner_mask)
{
	unsigned logical_row;
	unsigned column;
	unsigned physical_row;
	unsigned ring_head = dftrace_logical_row_address(1u);
	unsigned target = MEMORY_mem[dftrace_enemy_target_slot];
	dftrace_first_writer_position(address, &logical_row, &column, &physical_row);
	fprintf(dftrace_first_writer_file,
		"%s,%s,%u,%u,%u,%llu,%d,%d,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%llu,%u,%u\n",
		dftrace_session, kind, dftrace_count,
		MEMORY_mem[dftrace_active_gameplay_frame_lo] |
			((unsigned) MEMORY_mem[dftrace_active_gameplay_frame_lo + 1u] << 8),
		(unsigned) Atari800_nframes, (unsigned long long) dftrace_clock(),
		ANTIC_ypos, ANTIC_XPOS, address, old_value, new_value, writer_pc,
		x_register, y_register, logical_row, column, physical_row, ring_head,
		owner_mask, target,
		MEMORY_mem[dftrace_enemy_member_state],
		MEMORY_mem[dftrace_enemy_member_state + 1u],
		MEMORY_mem[dftrace_enemy_x], MEMORY_mem[dftrace_enemy_x + 1u],
		MEMORY_mem[dftrace_enemy_y], MEMORY_mem[dftrace_enemy_y + 1u],
		MEMORY_mem[dftrace_entity_active_mask], MEMORY_mem[dftrace_entity_x],
		MEMORY_mem[dftrace_entity_y], MEMORY_mem[dftrace_effect_active_mask],
		dftrace_count_nonzero(dftrace_projectile_active,
			DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT),
		dftrace_count_nonzero(dftrace_projectile_active +
			DFTRACE_INTERCEPTOR_SLOT_BASE, DFTRACE_INTERCEPTOR_SLOT_COUNT),
		MEMORY_mem[dftrace_sector_state], MEMORY_mem[dftrace_ring_flags],
		MEMORY_mem[dftrace_gameplay_frame], dftrace_first_writer_frame[address],
		(unsigned long long) dftrace_first_writer_clock[address],
		dftrace_first_writer_scanline[address], dftrace_first_writer_cycle[address]);
}

/* M6 stage 1b (the owner's smoke of e76ddee, the HUD's top line): every
 * store to the colour registers, CHBASE, WSYNC or HSCROL on scanlines
 * 236-244, with the frame, the scanline and the cycle it completed on, to
 * DFTRACE_HUD_STORES (CSV); off when it is unset. Observes, never writes. */
static int dftrace_hud_stores_state = -1;
static FILE *dftrace_hud_stores_file;

static void dftrace_hud_stores_track(unsigned x_register, unsigned y_register)
{
	unsigned address;
	if (dftrace_hud_stores_state < 0) {
		const char *path = getenv("DFTRACE_HUD_STORES");
		dftrace_hud_stores_file = path != NULL && *path != '\0' ? fopen(path, "w") : NULL;
		dftrace_hud_stores_state = dftrace_hud_stores_file != NULL;
		if (dftrace_hud_stores_state)
			fputs("host_frame,frame,scanline,cycle,address,value,pc\n", dftrace_hud_stores_file);
	}
	if (dftrace_hud_stores_state && ANTIC_ypos >= 238 && ANTIC_ypos <= 240) {
		/* DFTRACE_HUD_TRACE_FRAMES "a,b": every instruction on lines 238-240 of
		 * those frames (kind "pc"). */
		const char *frames = getenv("DFTRACE_HUD_TRACE_FRAMES");
		if (frames != NULL) {
			char key[16];
			char list[256];
			snprintf(key, sizeof(key), ",%u,", dftrace_count);
			snprintf(list, sizeof(list), ",%s,", frames);
			if (strstr(list, key) != NULL) {
				fprintf(dftrace_hud_stores_file, "%u,%u,%d,%d,pc,0,%u\n", (unsigned) Atari800_nframes,
					dftrace_count, ANTIC_ypos, ANTIC_XPOS, dftrace_previous_pc);
				fflush(dftrace_hud_stores_file);
			}
		}
	}
	if (!dftrace_hud_stores_state || dftrace_previous_pc == 0u || ANTIC_ypos < 236 || ANTIC_ypos > 244 ||
		!dftrace_first_writer_effective_address(dftrace_previous_pc, x_register, y_register, &address))
		return;
	if ((address >= 0xd016u && address <= 0xd01au) || address == 0xd409u || address == 0xd40au ||
		address == 0xd404u)
	{
		fprintf(dftrace_hud_stores_file, "%u,%u,%d,%d,%u,%u,%u\n", (unsigned) Atari800_nframes, dftrace_count,
			ANTIC_ypos, ANTIC_XPOS, address, MEMORY_mem[address], dftrace_previous_pc);
		fflush(dftrace_hud_stores_file);
	}
}

static void dftrace_first_writer_track(unsigned x_register, unsigned y_register)
{
	unsigned address;
	unsigned old_value;
	unsigned new_value;
	if (dftrace_first_writer_file == NULL || dftrace_previous_pc == 0u ||
		!dftrace_first_writer_effective_address(dftrace_previous_pc,
			x_register, y_register, &address))
		return;
	if (!((address >= DFTRACE_DIVIDER_SCREEN &&
			address < DFTRACE_DIVIDER_SCREEN + 40u) ||
		  (address >= DFTRACE_RING_SCREEN && address < DFTRACE_RING_END) ||
		  (address >= 0x3b00u && address < 0x4000u) ||
		  (dftrace_first_writer_band &&
			((address >= 0xa880u && address < 0xaa00u) ||
			 (address >= 0xac80u && address < 0xad00u)))))
		return;
	old_value = dftrace_first_writer_shadow[address];
	new_value = MEMORY_mem[address];
	if (old_value == new_value)
		return;
	dftrace_first_writer_shadow[address] = (unsigned char) new_value;
	dftrace_first_writer_old[address] = old_value;
	dftrace_first_writer_new[address] = new_value;
	dftrace_first_writer_pc[address] = dftrace_previous_pc;
	dftrace_first_writer_frame[address] = dftrace_count;
	dftrace_first_writer_clock[address] = dftrace_clock();
	dftrace_first_writer_scanline[address] = ANTIC_ypos;
	dftrace_first_writer_cycle[address] = ANTIC_XPOS;
	dftrace_first_writer_emit(address >= 0x3b00u && address < 0x4000u
		? "pmg_write" : "character_write", address, old_value, new_value,
		dftrace_previous_pc, x_register, y_register, 0u);
}

static unsigned dftrace_first_writer_owner(unsigned address)
{
	unsigned slot;
	unsigned mask = 0u;
	for (slot = 0u; slot < DFTRACE_NEAR_COUNT; ++slot) {
		unsigned owned = MEMORY_mem[dftrace_near_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_near_screen_hi + slot] << 8);
		if (owned == address && MEMORY_mem[address] == DFTRACE_NEAR_CODE)
			mask |= 1u;
	}
	for (slot = 0u; slot < DFTRACE_PROJECTILE_SLOT_COUNT; ++slot) {
		unsigned owned;
		if (MEMORY_mem[dftrace_projectile_active + slot] == 0u ||
			MEMORY_mem[dftrace_projectile_rendered + slot] == 0u)
			continue;
		owned = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
		if (owned == address)
			mask |= slot < DFTRACE_INTERCEPTOR_SLOT_BASE ? 2u : 4u;
	}
	if ((MEMORY_mem[dftrace_entity_drawn_mask] & 1u) != 0u) {
		unsigned owned = MEMORY_mem[dftrace_entity_screen_lo] |
			((unsigned) MEMORY_mem[dftrace_entity_screen_hi] << 8);
		if (address == owned || address == owned + 1u)
			mask |= 8u;
	}
	for (slot = 0u; slot < 5u; ++slot) {
		unsigned owned;
		if ((MEMORY_mem[dftrace_effect_rendered_mask] & (1u << slot)) == 0u)
			continue;
		owned = MEMORY_mem[dftrace_effect_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_effect_screen_hi + slot] << 8);
		if (owned == address)
			mask |= 16u;
	}
	if (dftrace_broad_live_owns_address(address))
		mask |= 32u;
	for (slot = 0u; slot < 2u; ++slot) {
		unsigned owned = MEMORY_mem[dftrace_muzzle_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_muzzle_screen_hi + slot] << 8);
		if (MEMORY_mem[dftrace_muzzle_screen_hi + slot] != 0u && owned == address)
			mask |= 64u;
	}
	return mask;
}

static void dftrace_first_writer_kill(void)
{
	if (dftrace_first_writer_file == NULL)
		return;
	dftrace_first_writer_emit("raider_kill", 0u, 0u, 0u,
		dftrace_pc_emitter_cleanup, 0u, 0u, 0u);
}

static void dftrace_first_writer_frame_end(void)
{
	unsigned row;
	unsigned column;
	if (dftrace_first_writer_file == NULL)
		return;
	for (row = 0u; row <= DFTRACE_RING_ROWS; ++row) {
		unsigned base;
		if (row == 0u)
			base = DFTRACE_DIVIDER_SCREEN;
		else {
			unsigned dlist = 0x7f00u + dftrace_displayed_dlist_lo;
			base = MEMORY_mem[dlist + 4u + (row - 1u) * 3u] |
				((unsigned) MEMORY_mem[dlist + 5u + (row - 1u) * 3u] << 8);
		}
		if (base != DFTRACE_DIVIDER_SCREEN &&
			!(base >= DFTRACE_RING_SCREEN && base + 40u <= DFTRACE_RING_END))
			continue;
		for (column = 8u; column < 32u; ++column) {
			unsigned address = base + column;
			unsigned value = MEMORY_mem[address];
			if (value == 0u)
				continue;
			dftrace_first_writer_emit("character_visible", address,
				dftrace_first_writer_old[address], value,
				dftrace_first_writer_pc[address], 0u, 0u,
				dftrace_first_writer_owner(address));
		}
	}
	for (row = 0u; row < 256u; ++row) {
		unsigned missile_address = 0x3b00u + row;
		unsigned missile_value = MEMORY_mem[missile_address];
		unsigned missile_owner =
			(dftrace_count_nonzero(dftrace_broad_state, 3u) != 0u ||
			 MEMORY_mem[dftrace_entity_state + 2u] != 0u) ? 512u : 0u;
		if (missile_value != 0u)
			dftrace_first_writer_emit("missile_visible", missile_address,
				dftrace_first_writer_old[missile_address], missile_value,
				dftrace_first_writer_pc[missile_address], 4u, row, missile_owner);
		for (unsigned player = 0u; player < 4u; ++player) {
			unsigned address = 0x3c00u + player * 0x100u + row;
			unsigned value = MEMORY_mem[address];
			unsigned owner;
			if (player == 1u || player == 2u)
				owner = MEMORY_mem[dftrace_enemy_member_state + player - 1u] == 1u
					? 128u : 0u;
			else
				owner = (MEMORY_mem[dftrace_player_lifecycle] < 3u ||
					dftrace_count_nonzero(dftrace_fighter_explosion_timer, 2u) != 0u)
					? 256u : 0u;
			if (value != 0u)
				dftrace_first_writer_emit("pmg_visible", address,
					dftrace_first_writer_old[address], value,
					dftrace_first_writer_pc[address], player, row, owner);
		}
	}
}

static int dftrace_is_interceptor_projectile_code(unsigned code)
{
	return code >= DFTRACE_INTERCEPTOR_GLYPH_FIRST &&
		code <= DFTRACE_INTERCEPTOR_GLYPH_LAST;
}

static void dftrace_watch_interceptor_projectiles(void)
{
	unsigned index;
	if (dftrace_interceptor_projectile_output == NULL)
		return;
	for (index = 0u; index < DFTRACE_INTERCEPTOR_SLOT_COUNT; ++index) {
		unsigned slot = index + DFTRACE_INTERCEPTOR_SLOT_BASE;
		unsigned active = MEMORY_mem[dftrace_projectile_active + slot];
		unsigned address = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
		if (active != dftrace_interceptor_observed_active[index]) {
			dftrace_interceptor_observed_active[index] = active;
			dftrace_interceptor_last_active_writer[index] = dftrace_previous_pc;
		}
		if (address != dftrace_interceptor_watched_address[index]) {
			dftrace_interceptor_watched_address[index] = address;
			dftrace_interceptor_watched_value[index] = MEMORY_mem[address];
			dftrace_interceptor_last_screen_writer[index] = 0u;
		}
		else if (MEMORY_mem[address] != dftrace_interceptor_watched_value[index]) {
			dftrace_interceptor_watched_value[index] = MEMORY_mem[address];
			dftrace_interceptor_last_screen_writer[index] = dftrace_previous_pc;
		}
	}
}

static void dftrace_write_interceptor_projectiles(DFTraceFrame *frame)
{
	FILE *file;
	unsigned index;
	if (dftrace_interceptor_projectile_output == NULL)
		return;
	file = fopen(dftrace_interceptor_projectile_output,
		dftrace_interceptor_output_initialised ? "a" : "w");
	if (file == NULL) {
		perror("voidstrike65 interceptor projectile trace");
		exit(2);
	}
	if (!dftrace_interceptor_output_initialised) {
		fprintf(file, "frame,active_frame,slot,event,prior_active,active,prior_x,x,prior_y,y,prev_y,prior_lifetime,lifetime,rendered,address,screen_code,expected_code,visible,raster_row,raster_column,backing,parent_state,parent_x,parent_y,capital_state,ring_flags,ring_head,muzzle_overlap,broadside_overlap,projectile_overlap,last_active_writer_pc,last_screen_writer_pc,ttl_terminal,boundary_terminal,player_collision_terminal\n");
		dftrace_interceptor_output_initialised = 1u;
	}
	for (index = 0u; index < DFTRACE_INTERCEPTOR_SLOT_COUNT; ++index) {
		unsigned other;
		unsigned slot = index + DFTRACE_INTERCEPTOR_SLOT_BASE;
		unsigned active = MEMORY_mem[dftrace_projectile_active + slot];
		unsigned x = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE + slot];
		unsigned y = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 2u + slot];
		unsigned prev_y = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 3u + slot];
		unsigned lifetime = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 4u + slot];
		unsigned rendered = MEMORY_mem[dftrace_projectile_rendered + slot];
		unsigned address = MEMORY_mem[dftrace_projectile_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
		unsigned screen_code = MEMORY_mem[address];
		unsigned expected_code = 0x80u | (90u + ((x & 2u) ? 10u : 0u));
		unsigned raster_row;
		unsigned raster_column;
		unsigned displayed = dftrace_interceptor_display_position(address,
			&raster_row, &raster_column);
		unsigned visible = active != 0u && rendered != 0u && displayed &&
			dftrace_is_interceptor_projectile_code(screen_code);
		unsigned muzzle_overlap = address ==
			(MEMORY_mem[dftrace_muzzle_screen_lo] |
			 ((unsigned) MEMORY_mem[dftrace_muzzle_screen_hi] << 8)) ||
			address == (MEMORY_mem[dftrace_muzzle_screen_lo + 1u] |
			 ((unsigned) MEMORY_mem[dftrace_muzzle_screen_hi + 1u] << 8));
		unsigned projectile_overlap = 0u;
		unsigned next_y = (dftrace_interceptor_previous_y[index] + 5u) & 0xffu;
		unsigned delta_y = (dftrace_interceptor_previous_y[index] - frame->player_y) & 0xffu;
		unsigned delta_x = (dftrace_interceptor_previous_x[index] - frame->player_x) & 0xffu;
		unsigned ttl_terminal = dftrace_interceptor_previous_lifetime[index] == 1u;
		unsigned boundary_terminal = next_y + 3u >= 241u;
		unsigned player_collision_terminal =
			(delta_y < 15u || delta_y >= 249u) && (delta_x < 8u || delta_x >= 255u);
		unsigned emitter_death_terminal =
			dftrace_interceptor_previous_active[index] >= 2u &&
			MEMORY_mem[dftrace_enemy_member_state +
				(dftrace_interceptor_previous_active[index] & 1u)] == 0u;
		const char *event = active != 0u && dftrace_interceptor_previous_active[index] == 0u
			? "spawn" : active == 0u && dftrace_interceptor_previous_active[index] != 0u
			? "release" : "active";
		for (other = 0u; other < DFTRACE_INTERCEPTOR_SLOT_COUNT; ++other) {
			unsigned other_slot = other + DFTRACE_INTERCEPTOR_SLOT_BASE;
			unsigned other_address;
			if (other == index || MEMORY_mem[dftrace_projectile_active + other_slot] == 0u)
				continue;
			other_address = MEMORY_mem[dftrace_projectile_screen_lo + other_slot] |
				((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + other_slot] << 8);
			if (other_address == address)
				projectile_overlap = 1u;
		}
		if (active != 0u || dftrace_interceptor_previous_active[index] != 0u) {
			fprintf(file, "%u,%u,%u,%s,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u\n",
				dftrace_count, frame->active_gameplay_frame, slot, event,
				dftrace_interceptor_previous_active[index], active,
				dftrace_interceptor_previous_x[index], x,
				dftrace_interceptor_previous_y[index], y, prev_y,
				dftrace_interceptor_previous_lifetime[index], lifetime, rendered,
				address, screen_code, expected_code, visible, raster_row, raster_column,
				MEMORY_mem[dftrace_projectile_backing_top + slot], frame->enemy_state,
				MEMORY_mem[dftrace_enemy_x], frame->enemy_y, frame->sector_state,
				frame->ring_flags, dftrace_logical_row_address(1u), muzzle_overlap,
				dftrace_broad_live_owns_address(address), projectile_overlap,
				dftrace_interceptor_last_active_writer[index],
				dftrace_interceptor_last_screen_writer[index], ttl_terminal,
				boundary_terminal, player_collision_terminal);
		}
		/* A newly allocated shot is published after the displayed-list snapshot
		 * used by this observer. Start enforcing visibility on its next frame. */
		if (dftrace_interceptor_projectile_quiet)
			;
		else if (active != 0u && dftrace_interceptor_previous_active[index] != 0u && !visible)
			dftrace_interceptor_first_anomaly = 1u;
		else if (active == 0u && dftrace_interceptor_previous_active[index] != 0u &&
			!ttl_terminal && !boundary_terminal && !player_collision_terminal &&
			!emitter_death_terminal &&
			frame->player_lifecycle < 3u)
			dftrace_interceptor_first_anomaly = 1u;
		dftrace_interceptor_previous_active[index] = active;
		dftrace_interceptor_previous_x[index] = x;
		dftrace_interceptor_previous_y[index] = y;
		dftrace_interceptor_previous_lifetime[index] = lifetime;
	}
	if (fclose(file) != 0) {
		perror("voidstrike65 interceptor projectile trace close");
		exit(2);
	}
}

/* Diagnostic-only physical-frame snapshot for cross-sector clock proofs.
 * Keep this independent from the production XEX and from the already frozen
 * general observer CSV: one row is emitted at the end of each admitted PAL
 * simulation tick, with all five player PairShot records and all four white
 * star records sampled from Atari RAM. */
static void dftrace_write_sector_clock(DFTraceFrame *frame)
{
	FILE *file;
	unsigned slot;
	if (dftrace_sector_clock_output == NULL)
		return;
	file = fopen(dftrace_sector_clock_output,
		dftrace_sector_clock_output_initialised ? "a" : "w");
	if (file == NULL) {
		perror("voidstrike65 sector clock trace");
		exit(2);
	}
	if (!dftrace_sector_clock_output_initialised) {
		fprintf(file, "frame,host_frame,active_frame,sector,ring_event,star_phase");
		for (slot = 0u; slot < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++slot)
			fprintf(file, ",p%u_active,p%u_y,p%u_prev_y,p%u_lifetime",
				slot, slot, slot, slot);
		for (slot = 0u; slot < DFTRACE_NEAR_COUNT; ++slot)
			fprintf(file, ",star%u_row,star%u_address", slot, slot);
		fputc('\n', file);
		dftrace_sector_clock_output_initialised = 1u;
	}
	fprintf(file, "%u,%u,%u,%u,%u,%u", dftrace_count,
		(unsigned) Atari800_nframes, frame->active_gameplay_frame,
		frame->sector_state, (frame->events & DFTRACE_EVENT_WORLD) != 0u,
		MEMORY_mem[dftrace_far_active]);
	for (slot = 0u; slot < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++slot) {
		unsigned active = MEMORY_mem[dftrace_projectile_active + slot];
		unsigned y = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 2u + slot];
		unsigned previous_y = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 3u + slot];
		unsigned lifetime = MEMORY_mem[dftrace_projectile_active +
			DFTRACE_PROJECTILE_ARRAY_STRIDE * 4u + slot];
		fprintf(file, ",%u,%u,%u,%u", active, y, previous_y, lifetime);
	}
	for (slot = 0u; slot < DFTRACE_NEAR_COUNT; ++slot) {
		unsigned address = MEMORY_mem[dftrace_near_screen_lo + slot] |
			((unsigned) MEMORY_mem[dftrace_near_screen_hi + slot] << 8);
		fprintf(file, ",%u,%u", MEMORY_mem[dftrace_near_row + slot], address);
	}
	fputc('\n', file);
	if (fclose(file) != 0) {
		perror("voidstrike65 sector clock trace close");
		exit(2);
	}
}

/* Diagnostic-only Light-slot snapshot (roadmap 4.4 Interceptor evidence,
 * extended for Light multiplicity step 3 / plan §4.3).
 * Opt-in: DFTRACE_LIGHT_OUTPUT names the CSV, DFTRACE_LIGHT_BASE the C-owned
 * HYBRID_LIGHT_SLOTS block at $7FC4. One row per admitted PAL simulation tick,
 * sampled from Atari RAM; it adds no emulated cycles and leaves the frozen
 * general observer CSV untouched.
 *
 * The block is a structure of arrays, so slot k's state is base + k and its
 * x is base + 2*LIGHT_SLOT_COUNT + k. The row carries every slot's state, hp,
 * x and y, the live count, and the frame's five vector-entry counts, so the
 * §4.3 analysis can bucket frames by live count and separate the admission
 * and kill frames from the standing ones. */
static void dftrace_write_light(DFTraceFrame *frame)
{
	FILE *file;
	if (dftrace_light_output == NULL)
		return;
	file = fopen(dftrace_light_output, dftrace_light_output_initialised ? "a" : "w");
	if (file == NULL) {
		perror("voidstrike65 light trace");
		exit(2);
	}
	if (!dftrace_light_output_initialised) {
		fprintf(file, "frame,active_frame,sector,live,"
			"state0,state1,state2,state3,hp0,hp1,hp2,hp3,"
			"x0,x1,x2,x3,y0,y1,y2,y3,"
			"v_publish,v_update,v_shot,v_backing,v_resolve\n");
		dftrace_light_output_initialised = 1u;
	}
	{
		unsigned slot;
		unsigned live = 0u;
		if (dftrace_light_ceiling != 0u)
			MEMORY_mem[dftrace_light_ceiling] =
				(UBYTE) dftrace_light_ceiling_value;
		for (slot = 0u; slot < 4u; slot++) {
			if (MEMORY_mem[dftrace_light_base + slot] != 0u)
				live++;
		}
		fprintf(file, "%u,%u,%u,%u", dftrace_count,
			frame->active_gameplay_frame, frame->sector_state, live);
		for (slot = 0u; slot < 4u; slot++)
			fprintf(file, ",%u", MEMORY_mem[dftrace_light_base + slot]);
		for (slot = 0u; slot < 4u; slot++)
			fprintf(file, ",%u", MEMORY_mem[dftrace_light_base + 4u + slot]);
		for (slot = 0u; slot < 4u; slot++)
			fprintf(file, ",%u", MEMORY_mem[dftrace_light_base + 8u + slot]);
		for (slot = 0u; slot < 4u; slot++)
			fprintf(file, ",%u", MEMORY_mem[dftrace_light_base + 12u + slot]);
		for (slot = 0u; slot < DFTRACE_LIGHT_VECTORS; slot++) {
			fprintf(file, ",%u", dftrace_light_vector_hits[slot]);
			dftrace_light_vector_hits[slot] = 0u;
		}
		fprintf(file, "\n");
	}
	if (fclose(file) != 0) {
		perror("voidstrike65 light trace close");
		exit(2);
	}
}

static int dftrace_is_hull_transient(unsigned value)
{
	return value == DFTRACE_ALLIED_MUZZLE_CODE ||
		value == DFTRACE_ENEMY_MUZZLE_CODE ||
		value == DFTRACE_ALLIED_FLASH_CODE ||
		value == DFTRACE_ENEMY_FLASH_CODE;
}

static void dftrace_snapshot_muzzles(DFTraceFrame *frame)
{
	unsigned address;
	unsigned slot;
	frame->player_lifecycle_after = MEMORY_mem[dftrace_player_lifecycle];
	frame->player_x_after = MEMORY_mem[dftrace_player_x];
	frame->player_y_after = MEMORY_mem[dftrace_player_y];
	frame->player_health_after = MEMORY_mem[dftrace_broad_state + 29u];
	frame->player_lives_after = MEMORY_mem[dftrace_player_lifecycle + 1u];
	frame->player_invulnerability_after = MEMORY_mem[dftrace_player_lifecycle + 2u];
	frame->player_damage_cooldown_after = MEMORY_mem[dftrace_broad_state + 30u];
	frame->active_muzzles = 0u;
	frame->muzzle_code_cells = 0u;
	frame->muzzle_illegal_cells = 0u;
	frame->muzzle_illegal_address = 0u;
	frame->muzzle_illegal_code = 0u;
	frame->muzzle_pointer_errors = 0u;
	frame->broad_pointer_errors = 0u;
	for (slot = 0u; slot < 2u; ++slot) {
		unsigned pointer = MEMORY_mem[dftrace_muzzle_screen_lo + slot] |
			(MEMORY_mem[dftrace_muzzle_screen_hi + slot] << 8);
		unsigned row = MEMORY_mem[dftrace_muzzle_visible_row + slot];
		unsigned expected = dftrace_logical_row_address(row);
		if (expected != 0u)
			expected += slot == 0u ? 8u : 31u;
		frame->muzzle_domain[slot] = MEMORY_mem[dftrace_muzzle_row_domain + slot];
		frame->muzzle_row[slot] = row;
		frame->muzzle_pointer[slot] = pointer;
		frame->muzzle_cell[slot] = pointer == 0u ? 0u : MEMORY_mem[pointer];
		frame->muzzle_cell_writer_pc[slot] = pointer == 0u ? 0u :
			dftrace_character_last_writer[pointer];
		frame->muzzle_projectile_occlusion[slot] = dftrace_projectile_occludes(pointer);
		frame->muzzle_effect_occlusion[slot] = dftrace_effect_occludes(pointer);
		if (MEMORY_mem[dftrace_muzzle_screen_hi + slot] != 0u) {
			++frame->active_muzzles;
			if (pointer != expected || frame->muzzle_domain[slot] != (row == 0u ? 0u : 1u))
				++frame->muzzle_pointer_errors;
		}
		else if (pointer != 0u || row != 0u || frame->muzzle_domain[slot] != 0u)
			++frame->muzzle_pointer_errors;
	}
	for (address = DFTRACE_DIVIDER_SCREEN; address < DFTRACE_DIVIDER_SCREEN + 40u; ++address) {
		if (!dftrace_is_hull_transient(MEMORY_mem[address]))
			continue;
		++frame->muzzle_code_cells;
		if (address != frame->muzzle_pointer[0] && address != frame->muzzle_pointer[1]) {
			if (frame->muzzle_illegal_cells == 0u) {
				frame->muzzle_illegal_address = address;
				frame->muzzle_illegal_code = MEMORY_mem[address];
			}
			++frame->muzzle_illegal_cells;
		}
	}
	for (address = DFTRACE_RING_SCREEN; address < DFTRACE_RING_END; ++address) {
		if (!dftrace_is_hull_transient(MEMORY_mem[address]))
			continue;
		++frame->muzzle_code_cells;
		if (address != frame->muzzle_pointer[0] && address != frame->muzzle_pointer[1]) {
			if (frame->muzzle_illegal_cells == 0u) {
				frame->muzzle_illegal_address = address;
				frame->muzzle_illegal_code = MEMORY_mem[address];
			}
			++frame->muzzle_illegal_cells;
		}
	}
	frame->muzzle_divider_allied = MEMORY_mem[DFTRACE_DIVIDER_SCREEN + 8u];
	frame->muzzle_divider_enemy = MEMORY_mem[DFTRACE_DIVIDER_SCREEN + 31u];
	for (slot = 0u; slot < 3u; ++slot) {
		unsigned row = MEMORY_mem[dftrace_playfield_broad_row + slot];
		unsigned pointer = MEMORY_mem[dftrace_broad_row_lo + slot] |
			(MEMORY_mem[dftrace_broad_row_hi + slot] << 8);
		unsigned display_row;
		frame->broad_state[slot] = MEMORY_mem[dftrace_broad_state + slot];
		frame->broad_owner[slot] = MEMORY_mem[dftrace_broad_state + 3u + slot];
		frame->broad_x[slot] = MEMORY_mem[dftrace_broad_state + 9u + slot];
		frame->broad_y[slot] = MEMORY_mem[dftrace_broad_state + 12u + slot];
		frame->broad_collision[slot] = MEMORY_mem[dftrace_broad_state + 24u + slot];
		frame->broad_raster_x[slot] = frame->broad_x[slot] & 0xfcu;
		frame->broad_raster_top[slot] = MEMORY_mem[dftrace_broad_raster_top + slot];
		frame->broad_raster_row[slot] = 0xffffffffu;
		if (pointer == DFTRACE_DIVIDER_SCREEN)
			frame->broad_raster_row[slot] = 0u;
		else for (display_row = 0u; display_row < DFTRACE_RING_ROWS; ++display_row) {
			unsigned base = 0x7f00u + dftrace_displayed_dlist_lo;
			unsigned displayed_pointer = MEMORY_mem[base + 4u + display_row * 3u] |
				((unsigned) MEMORY_mem[base + 5u + display_row * 3u] << 8);
			if (pointer == displayed_pointer) {
				frame->broad_raster_row[slot] = display_row + 1u;
				break;
			}
		}
		frame->broad_flash[slot] = MEMORY_mem[dftrace_broad_flash_timer + slot];
		frame->broad_turret[slot] = MEMORY_mem[dftrace_broad_turret + slot];
		frame->broad_row[slot] = row;
		frame->broad_pointer[slot] = pointer;
		if ((frame->broad_state[slot] != 0u || frame->broad_flash[slot] != 0u) &&
			pointer != dftrace_logical_row_address(row))
			++frame->broad_pointer_errors;
	}
	dftrace_snapshot_broad_transients(frame);
}

static void dftrace_snapshot_flash(DFTraceFrame *frame)
{
	unsigned pickup_row;
	dftrace_snapshot_rapid_projectile(frame);
	dftrace_snapshot_player_pairshot_orphans(frame);
	dftrace_snapshot_enemy_pairshot_orphans(frame);
	dftrace_snapshot_transient_effect_orphans(frame);
	dftrace_snapshot_transient_effect_coordinates(frame);
	frame->colbk = GTIA_COLBK;
	frame->colpm0 = GTIA_COLPM0;
	frame->colpm1 = GTIA_COLPM1;
	frame->colpm2 = GTIA_COLPM2;
	frame->colpm3 = GTIA_COLPM3;
	frame->colpf0 = GTIA_COLPF0;
	frame->colpf1 = GTIA_COLPF1;
	frame->colpf2 = GTIA_COLPF2;
	frame->colpf3 = GTIA_COLPF3;
	frame->player_fighter_explosion_timer = MEMORY_mem[dftrace_fighter_explosion_timer];
	frame->enemy_explosion_timer = MEMORY_mem[dftrace_fighter_explosion_timer + 1u];
	frame->effect_active_mask = MEMORY_mem[dftrace_effect_active_mask];
	frame->effect_active_count = MEMORY_mem[dftrace_effect_active_count];
	frame->effect_rendered_mask = MEMORY_mem[dftrace_effect_rendered_mask];
	/* Pickup lifecycle is sampled after update/render so a qualifying kill,
	 * activation and collection belong to the frame that executed them. */
	frame->entity_active = MEMORY_mem[dftrace_entity_active_count];
	frame->entity_active_mask = MEMORY_mem[dftrace_entity_active_mask];
	frame->entity_x = MEMORY_mem[dftrace_entity_x];
	frame->entity_y = MEMORY_mem[dftrace_entity_y];
	frame->entity_vx = MEMORY_mem[dftrace_entity_vx];
	frame->entity_move_accumulator = MEMORY_mem[dftrace_entity_move_accumulator];
	frame->entity_vertical_accumulator = MEMORY_mem[dftrace_entity_vertical_accumulator];
	frame->entity_render_id = MEMORY_mem[dftrace_entity_render_id];
	frame->pickup_booster_state = MEMORY_mem[dftrace_entity_state + 2u];
	frame->pickup_state = MEMORY_mem[dftrace_entity_state + 1u] != 0u ?
		MEMORY_mem[dftrace_entity_state + 1u] : frame->pickup_booster_state;
	frame->pickup_counter = MEMORY_mem[dftrace_entity_hp + 1u];
	frame->pickup_x = MEMORY_mem[dftrace_entity_x + 1u];
	frame->pickup_y = MEMORY_mem[dftrace_entity_y + 1u];
	frame->pickup_timer_lo = MEMORY_mem[dftrace_entity_timer +
		(frame->pickup_booster_state != 0u ? 2u : 1u)];
	frame->pickup_timer_hi = MEMORY_mem[dftrace_entity_move_accumulator +
		(frame->pickup_booster_state != 0u ? 2u : 1u)];
	frame->pickup_animation = MEMORY_mem[dftrace_entity_owner +
		(frame->pickup_booster_state != 0u ? 2u : 1u)];
	frame->pickup_render_id = MEMORY_mem[dftrace_entity_render_id + 1u];
	frame->pickup_drawn_mask = MEMORY_mem[dftrace_entity_drawn_mask + 1u];
	frame->pickup_pmg_rows = 0u;
	frame->missile_plane_rows = 0u;
	for (pickup_row = 0u; pickup_row < 256u; ++pickup_row) {
		if (MEMORY_mem[DFTRACE_PICKUP_PLANE + pickup_row] != 0u)
			++frame->pickup_pmg_rows;
		if (MEMORY_mem[0x3b00u + pickup_row] != 0u)
			++frame->missile_plane_rows;
	}
	dftrace_measure_pickup_plane(&frame->pickup_plane_rows,
		&frame->pickup_plane_union, &frame->pickup_plane_blocks);
	frame->pickup_hposp3 = GTIA_HPOSP3;
	frame->pickup_sizep3 = GTIA_SIZEP3;
	frame->pickup_screen_lo = MEMORY_mem[dftrace_entity_screen_lo + 1u];
	frame->pickup_screen_hi = MEMORY_mem[dftrace_entity_screen_hi + 1u];
	frame->pickup_pmg_byte_top = frame->pickup_screen_hi == 0u ? 0u :
		MEMORY_mem[DFTRACE_PICKUP_PLANE + frame->pickup_screen_lo];
	frame->pickup_pmg_byte_middle = frame->pickup_screen_hi == 0u ? 0u :
		MEMORY_mem[DFTRACE_PICKUP_PLANE + frame->pickup_screen_lo + 7u];
	frame->pickup_pmg_byte_bottom = frame->pickup_screen_hi == 0u ? 0u :
		MEMORY_mem[DFTRACE_PICKUP_PLANE + frame->pickup_screen_lo + 15u];
	frame->pickup_gractl = GTIA_GRACTL;
	for (unsigned slot = 0u; slot < 4u; ++slot) {
		frame->entity_type[slot] = MEMORY_mem[dftrace_entity_type + slot];
		frame->entity_state[slot] = MEMORY_mem[dftrace_entity_state + slot];
	}
	frame->score_lo = MEMORY_mem[dftrace_score_lo];
	frame->score_hi = MEMORY_mem[dftrace_score_hi];
	frame->score_top = MEMORY_mem[dftrace_score_top];
	frame->active_gameplay_frame = MEMORY_mem[dftrace_active_gameplay_frame_lo] |
		((unsigned) MEMORY_mem[dftrace_active_gameplay_frame_lo + 1u] << 8);
	frame->enemy_state = MEMORY_mem[dftrace_enemy_active];
	frame->enemy_y = MEMORY_mem[dftrace_enemy_y];
	for (unsigned slot = 0u; slot < 2u; ++slot) {
		frame->enemy_slot_x[slot] = MEMORY_mem[dftrace_enemy_x + slot];
		frame->enemy_slot_y[slot] = MEMORY_mem[dftrace_enemy_y + slot];
		frame->enemy_hpos[slot] = slot == 0u ? GTIA_HPOSP1 : GTIA_HPOSP2;
		frame->enemy_pmg_rows[slot] = dftrace_count_nonzero(0x3d00u + slot * 0x100u, 256u);
	}
	dftrace_snapshot_enemy_pmg_mismatch(frame, 1);
	for (unsigned member = 0u; member < 3u; ++member) {
		frame->enemy_member_state[member] = MEMORY_mem[dftrace_enemy_member_state + member];
		frame->enemy_member_hp[member] = MEMORY_mem[dftrace_enemy_hp + member];
	}
	frame->enemy_live_count = MEMORY_mem[dftrace_enemy_live_count];
	frame->enemy_projectiles = dftrace_count_nonzero(
		dftrace_projectile_active + DFTRACE_INTERCEPTOR_SLOT_BASE,
		DFTRACE_INTERCEPTOR_SLOT_COUNT);
	frame->director_phase = MEMORY_mem[dftrace_director_state];
	frame->director_rng = MEMORY_mem[dftrace_director_state + 5u];
	frame->director_intensity = MEMORY_mem[dftrace_director_state + 2u];
	frame->director_reaction = MEMORY_mem[dftrace_director_state + 3u];
	frame->director_recovery = MEMORY_mem[dftrace_director_state + 4u];
	frame->dli_sequence_violations = dftrace_dli_sequence_violations;
	frame->maximum_dlis_per_host_frame = dftrace_maximum_dlis_per_host_frame;
	frame->maximum_boss_dlis_per_host_frame = dftrace_maximum_boss_dlis_per_host_frame;
	frame->row_switch_frames = dftrace_row_switch_frames;
	frame->row_switch_min = dftrace_row_switch_frames != 0u ? dftrace_row_switch_min : 0u;
	frame->row_switch_max = dftrace_row_switch_max;
	frame->row_switch_rows = dftrace_row_switch_rows;
	frame->row_switch_line_bits = dftrace_row_switch_line_bits;
	frame->row_switch_max_cycle = dftrace_row_switch_max_cycle;
	frame->row_switch_cut_frames = dftrace_row_switch_cut_frames;
	frame->lance_reticle = dftrace_lance_reticle_shown();
	{
		int live = dftrace_lance_live && dftrace_boss_active();
		frame->lance_charge = live && dftrace_lance_charge != 0u ? MEMORY_mem[dftrace_lance_charge] : 0u;
		frame->lance_beam = live && dftrace_lance_beam != 0u ? MEMORY_mem[dftrace_lance_beam] : 0u;
		frame->lance_ready = live && dftrace_lance_ready != 0u && MEMORY_mem[dftrace_lance_ready] != 0u ? 1u : 0u;
		if (live && dftrace_lance_journal != NULL)
			fprintf(dftrace_lance_journal,
				"%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,0x%02x\n",
				dftrace_count,
				dftrace_lance_meter_lo != 0u ? MEMORY_mem[dftrace_lance_meter_lo] |
					(MEMORY_mem[dftrace_lance_meter_hi] << 8) : 0u,
				frame->lance_ready, (dftrace_input_stick & 1u) == 0u, dftrace_input_trigger == 0u,
				dftrace_lance_trig != 0u ? MEMORY_mem[dftrace_lance_trig] : 0u,
				dftrace_lance_module != 0u ? MEMORY_mem[dftrace_lance_module] : 0u,
				frame->lance_charge, frame->lance_beam,
				MEMORY_mem[dftrace_player_x], MEMORY_mem[dftrace_player_y],
				GTIA_HPOSP1, dftrace_fire_gate != 0u ? MEMORY_mem[dftrace_fire_gate] : 0u,
				GTIA_COLPM0);
	}
	frame->boss_state = dftrace_boss_active() && dftrace_boss_phase != 0u
		? 1u + MEMORY_mem[dftrace_boss_phase] : 0u;
	frame->boss_finale = dftrace_boss_active() && dftrace_boss_finale != 0u
		? MEMORY_mem[dftrace_boss_finale] : 0u;
	frame->boss_armour_left = dftrace_boss_active() && dftrace_boss_armour_left != 0u
		? MEMORY_mem[dftrace_boss_armour_left] : 0u;
	frame->boss_alive = dftrace_boss_active() && dftrace_boss_alive != 0u
		? (MEMORY_mem[dftrace_boss_alive] | (MEMORY_mem[dftrace_boss_alive + 1u] << 8)) : 0u;
	frame->field_state = 15u;
	frame->field_deflections = 0u;
	frame->field_cells_down = 0u;
	frame->gravity_on = 0u;
	frame->gravity_steps = 0u;
	frame->gravity_column = 0u;
	frame->rail_k = 0u;
	frame->rail_dead = 0u;
	frame->rail_sliding = 0u;
	frame->boss_exposed = frame->bay_cells = frame->bay_stops = frame->bay_maps = 0u;
	frame->laser_missiles = frame->beam_rows = frame->beam_armour = frame->beam_below = frame->jamb_map = 0u;
	if (dftrace_boss_active() && dftrace_rail_state != 0u && MEMORY_mem[0x526eu] == 0x4cu &&
		dftrace_boss_level_id != 0u && dftrace_level_region() == dftrace_rail_region) {
		frame->rail_k = MEMORY_mem[dftrace_rail_state] | (MEMORY_mem[dftrace_rail_state + 1u] << 4);
		frame->rail_dead = MEMORY_mem[dftrace_rail_scratch + 4u] | (MEMORY_mem[dftrace_rail_scratch + 5u] << 4);
		frame->rail_sliding = (MEMORY_mem[dftrace_rail_scratch] != 0u ? 1u : 0u) |
			(MEMORY_mem[dftrace_rail_scratch + 1u] != 0u ? 2u : 0u);
		if (dftrace_bay_l_cell != 0u) {
			unsigned line, rows = 0u, l = dftrace_bay_l_column, r = dftrace_bay_r_column;
			frame->boss_exposed = MEMORY_mem[dftrace_boss_exposed] | (MEMORY_mem[dftrace_boss_exposed + 1u] << 8);
			frame->bay_cells = MEMORY_mem[dftrace_bay_l_cell] | (MEMORY_mem[dftrace_bay_r_cell] << 8) |
				(MEMORY_mem[dftrace_bay_doors_cell] << 16);
			frame->bay_stops = MEMORY_mem[dftrace_boss_stop_y + l] | (MEMORY_mem[dftrace_boss_stop_y + r] << 8);
			frame->bay_maps = MEMORY_mem[dftrace_boss_column_map + l] | (MEMORY_mem[dftrace_boss_column_map + l + 1u] << 8) |
				(MEMORY_mem[dftrace_boss_column_map + r] << 16) | ((unsigned) MEMORY_mem[dftrace_boss_column_map + r + 1u] << 24);
			frame->laser_missiles = MEMORY_mem[dftrace_b2_missile] | (MEMORY_mem[dftrace_b2_missile + 1u] << 4);
			for (line = dftrace_bay_plane_cannon; line < dftrace_bay_plane_armour; ++line) rows |= MEMORY_mem[line];
			frame->beam_rows = rows;
			frame->beam_armour = MEMORY_mem[dftrace_bay_plane_armour] | (MEMORY_mem[dftrace_bay_plane_armour + 7u] << 8);
			frame->beam_below = MEMORY_mem[dftrace_bay_plane_armour + 8u];
			frame->jamb_map = dftrace_rail_jamb_map != 0u ? MEMORY_mem[dftrace_rail_jamb_map] : 0u;
		}
	}
	if (dftrace_boss_active() && dftrace_gravity_on != 0u && MEMORY_mem[0x526eu] == 0x4cu &&
		dftrace_boss_level_id != 0u && dftrace_level_region() == dftrace_gravity_region) {
		frame->gravity_on = MEMORY_mem[dftrace_gravity_on];
		frame->gravity_steps = MEMORY_mem[dftrace_gravity_on + 3u] | (MEMORY_mem[dftrace_gravity_on + 4u] << 8);
		if (dftrace_gravity_column != 0u)
			frame->gravity_column = MEMORY_mem[dftrace_gravity_column];
	}
	if (dftrace_boss_active() && dftrace_field_half != 0u && MEMORY_mem[0x526eu] == 0x4cu &&
		(dftrace_boss_level_id == 0u || dftrace_level_region() == dftrace_field_region) &&
		dftrace_boss_hp != 0u && dftrace_boss_count != 0u) {
		unsigned half, column, module, count = MEMORY_mem[dftrace_boss_count];
		unsigned deflect = MEMORY_mem[0xad00u + 250u];
		if (count > 16u) count = 16u;
		frame->field_state = MEMORY_mem[dftrace_field_half] | (MEMORY_mem[dftrace_field_half + 1u] << 2);
		for (half = 0u; half < 2u; ++half) {
			unsigned state = MEMORY_mem[dftrace_field_half + half];
			for (column = MEMORY_mem[dftrace_field_from + half];
				column < MEMORY_mem[dftrace_field_end + half] && column < 64u; ++column) {
				unsigned code = MEMORY_mem[dftrace_field_row_cells + column];
				if (state == 0u && code == deflect) ++frame->field_deflections;
				if (state == 2u && code == dftrace_field_code) ++frame->field_cells_down;
			}
		}
		for (module = 0u; module < count; ++module) {
			unsigned hp = MEMORY_mem[dftrace_boss_hp + module];
			if (dftrace_field_hp_valid && hp < dftrace_field_hp[module]) {
				unsigned record = dftrace_boss_module_table + 12u * module;
				unsigned left = MEMORY_mem[record], right = left + MEMORY_mem[record + 2u];
				int shielded = 1, overlaps = 0;
				for (half = 0u; half < 2u; ++half) {
					unsigned from = MEMORY_mem[dftrace_field_from + half];
					unsigned end = MEMORY_mem[dftrace_field_end + half];
					if (left < end && from < right) {
						overlaps = 1;
						if (MEMORY_mem[dftrace_field_half + half] != 0u) shielded = 0;
					}
				}
				if (overlaps && shielded) ++dftrace_field_violations;
			}
			dftrace_field_hp[module] = (unsigned char) hp;
		}
		dftrace_field_hp_valid = 1;
	} else
		dftrace_field_hp_valid = 0;
	frame->field_violations = dftrace_field_violations;
	frame->boss_spawns = 0u;
	if (dftrace_projectile_active != 0u && dftrace_projectile_y != 0u &&
		dftrace_projectile_lifetime != 0u) {
		unsigned slot;
		for (slot = 0u; slot < DFTRACE_INTERCEPTOR_SLOT_COUNT; ++slot) {
			unsigned index = DFTRACE_INTERCEPTOR_SLOT_BASE + slot;
			unsigned char active = MEMORY_mem[dftrace_projectile_active + index];
			unsigned char y = MEMORY_mem[dftrace_projectile_y + index];
			unsigned char lifetime = MEMORY_mem[dftrace_projectile_lifetime + index];
			if (dftrace_boss_active() && active == 0x0eu &&
				(dftrace_boss_shot_active[slot] != 0x0eu || y < dftrace_boss_shot_y[slot] ||
				lifetime > dftrace_boss_shot_lifetime[slot]))
				++frame->boss_spawns;
			dftrace_boss_shot_active[slot] = active;
			dftrace_boss_shot_y[slot] = y;
			dftrace_boss_shot_lifetime[slot] = lifetime;
		}
	}
	frame->laser_states = 0u;
	if (dftrace_boss_active() && dftrace_laser_state != 0u && dftrace_laser_hpos != 0u) {
		unsigned laser;
		for (laser = 0u; laser < 4u; ++laser) {
			frame->laser_states |= (MEMORY_mem[dftrace_laser_state + laser] & 3u) << (2u * laser);
			frame->laser_hpos[laser] = MEMORY_mem[dftrace_laser_hpos + laser];
		}
	}
	frame->audf3 = POKEY_AUDF[POKEY_CHAN3];
	frame->audc3 = POKEY_AUDC[POKEY_CHAN3];
	frame->boss_shown_pos = dftrace_boss_active() && dftrace_boss_shown_pos != 0u
		? MEMORY_mem[dftrace_boss_shown_pos] : 0u;
	frame->director_sector = dftrace_director_sector != 0u ? MEMORY_mem[dftrace_director_sector] : 0u;
	frame->sector_row = dftrace_sector_row != 0u
		? MEMORY_mem[dftrace_sector_row] | ((unsigned) MEMORY_mem[dftrace_sector_row + 1u] << 8) : 0u;
	{
		unsigned light;
		for (light = 0u; light < 4u; ++light) {
			frame->light_state[light] = dftrace_light_state_base != 0u
				? MEMORY_mem[dftrace_light_state_base + light] : 0u;
			frame->light_archetype[light] = dftrace_light_archetype_base != 0u
				? MEMORY_mem[dftrace_light_archetype_base + light] : 0u;
		}
	}
	frame->pause_test_completed = dftrace_pause_test_completed;
	frame->pause_timer_before = dftrace_pause_timer_before;
	frame->pause_timer_after = dftrace_pause_timer_after;
	frame->pause_engine_timer_before = dftrace_pause_engine_timer_before;
	frame->pause_engine_timer_after = dftrace_pause_engine_timer_after;
	frame->pause_engine_phase_before = dftrace_pause_engine_phase_before;
	frame->pause_engine_phase_after = dftrace_pause_engine_phase_after;
	frame->pause_host_frames = dftrace_pause_host_frames;
}

static void dftrace_write(void)
{
	FILE *file;
	unsigned index;
	file = fopen(dftrace_output, "w");
	if (file == NULL) {
		perror("voidstrike65 trace output");
		exit(2);
	}
	fprintf(file, "session,frame,start_clock,end_clock,next_start_clock,wall_cycles,start_host_frame,end_host_frame,next_start_host_frame,start_scanline,start_cycle,end_scanline,end_cycle,host_vbi_boundaries,extra_vbi_boundaries,missed_frames,dli_nmis,dma_ctl,nmi_en,projectiles,broadside,far_rendered,live_heavy_formation,fighter_explosion,capital_explosion,music_active,fire_sfx,hit_sfx,capital_sfx,sound_enabled,player_lifecycle,sector_state,gameplay_frame,difficulty,active_muzzles,entity_active,entity_x,entity_y,entity_vx,entity_move_accumulator,entity_vertical_accumulator,entity_render_id,colbk,colpm0,colpm1,colpm2,colpm3,colpf0,colpf1,colpf2,colpf3,player_fighter_explosion_timer,enemy_explosion_timer,events,effect_active_mask,effect_active_count,effect_rendered_mask,entity_active_mask,pickup_state,pickup_counter,pickup_x,pickup_y,pickup_timer_lo,pickup_timer_hi,pickup_animation,pickup_render_id,pickup_drawn_mask,score_lo,score_hi,rapid_projectiles,rapid_projectile_slot,rapid_projectile_address,rapid_projectile_screen_code,rapid_projectile_backing,dli_sequence_violations,maximum_dlis_per_host_frame,pause_test_completed,pause_timer_before,pause_timer_after,pause_engine_timer_before,pause_engine_timer_after,pause_engine_phase_before,pause_engine_phase_after,pause_host_frames,player_fighter_projectiles,pickup_booster_state,pickup_prev_x,pickup_prev_y,pickup_prev_render_row,pickup_prev_render_phase,pickup_render_row,pickup_render_phase,pickup_vscroll,pickup_a2_head,pickup_erase_calls,pickup_draw_calls,pickup_erase_scanline,pickup_erase_cycle,pickup_draw_scanline,pickup_draw_cycle,pickup_old_address0,pickup_old_address1,pickup_old_address2,pickup_old_address3,pickup_old_address4,pickup_old_address5,pickup_old_backing0,pickup_old_backing1,pickup_old_backing2,pickup_old_backing3,pickup_old_backing4,pickup_old_backing5,pickup_old_before_erase0,pickup_old_before_erase1,pickup_old_before_erase2,pickup_old_before_erase3,pickup_old_before_erase4,pickup_old_before_erase5,pickup_old_after_erase0,pickup_old_after_erase1,pickup_old_after_erase2,pickup_old_after_erase3,pickup_old_after_erase4,pickup_old_after_erase5,pickup_new_address0,pickup_new_address1,pickup_new_address2,pickup_new_address3,pickup_new_address4,pickup_new_address5,pickup_new_backing0,pickup_new_backing1,pickup_new_backing2,pickup_new_backing3,pickup_new_backing4,pickup_new_backing5,pickup_new_after_draw0,pickup_new_after_draw1,pickup_new_after_draw2,pickup_new_after_draw3,pickup_new_after_draw4,pickup_new_after_draw5,pickup_glyph_cells_before,pickup_glyph_cells_after,pickup_footprints_before,pickup_footprints_after,pickup_first_overwrite_pc,pickup_first_overwrite_address,pickup_first_overwrite_value,pickup_first_overwrite_scanline,engine_timer,engine_phase,corridor_phase,ring_flags,engine_vscroll,engine_a2_head,engine_allied_cells,engine_enemy_cells,capital_visible_allied_cells,capital_visible_enemy_cells,engine_copy_calls,engine_copy_scanline,engine_copy_cycle,engine_first_write_pc,engine_first_write_address,engine_first_write_old,engine_first_write_new,engine_first_write_scanline,engine_first_write_cycle,engine_charset_hash,engine_displayed_dlist_lo,engine_published_dlist_lo,engine_active_dlist_lo,engine_next_dlist_lo,engine_row0_address,engine_displayed_row0_address,engine_active_row0_address,engine_divider0,engine_divider1,engine_divider2,engine_divider3,engine_divider4,engine_divider5,engine_divider6,engine_divider7,engine_recycled0,engine_recycled1,engine_recycled2,engine_recycled3,engine_recycled4,engine_recycled5,engine_recycled6,engine_recycled7,engine_first_dlist_write_pc,engine_first_dlist_write_address,engine_first_dlist_write_old,engine_first_dlist_write_new,engine_first_dlist_write_scanline,engine_first_dlist_write_cycle,engine_first_recycled_write_pc,engine_first_recycled_write_address,engine_first_recycled_write_old,engine_first_recycled_write_new,engine_first_recycled_write_scanline,engine_first_recycled_write_cycle,engine_playfield_select_calls,engine_playfield_select_scanline,engine_playfield_select_cycle,engine_playfield_select_dlist,engine_playfield_select_active_lo,gameplay_generation,score_top");
	for (index = 0; index < DFTRACE_PROFILE_COUNT; ++index)
		fprintf(file, ",profile_clock%u", index);
	for (index = 0; index < DFTRACE_PROFILE_DLI_COUNT; ++index)
		fprintf(file, ",profile_dli%u_start,profile_dli%u_end,profile_dli%u_segment",
			index, index, index);
	fprintf(file, ",profile_compose_calls,profile_compose_cycles"
		",profile_pointer_calls,profile_pointer_cycles"
		",profile_publication_begin"
		",profile_erase_player_fighter_start,profile_interceptor_update_start"
		",profile_interceptor_render_start,profile_entity_erase_start"
		",profile_effect_update_end,profile_pickup_update_end"
		",profile_pickup_render_start,profile_effect_render_start"
		",player_x,player_y,prior,player_erase_calls,player_draw_calls"
		",player_erase_scanline,player_draw_scanline");
	for (index = 0; index < 2u; ++index)
		fprintf(file, ",muzzle%u_domain,muzzle%u_row,muzzle%u_pointer,muzzle%u_cell"
			",muzzle%u_writer_pc,muzzle%u_projectile,muzzle%u_effect",
			index, index, index, index, index, index, index);
	fprintf(file, ",muzzle_code_cells,muzzle_illegal_cells"
		",muzzle_illegal_address,muzzle_illegal_code,muzzle_pointer_errors"
		",muzzle_divider_allied,muzzle_divider_enemy");
	for (index = 0; index < 3u; ++index)
		fprintf(file, ",broad%u_state,broad%u_flash,broad%u_turret,broad%u_row,broad%u_pointer"
			",broad%u_owner,broad%u_x,broad%u_y,broad%u_collision,broad%u_raster_x,broad%u_raster_row",
			index, index, index, index, index, index, index, index, index, index, index);
	fprintf(file, ",broad0_raster_top,broad1_raster_top,broad2_raster_top");
	fprintf(file, ",broad_pointer_errors,player_health,player_lives,player_invulnerability"
		",broad_screen_orphan_cells,broad_screen_first_address,broad_screen_first_code"
		",broad_screen_missing_cells"
		",broad_pmg_orphan_rows0,broad_pmg_orphan_rows1,broad_pmg_orphan_rows2"
		",broad_pmg_missing_rows0,broad_pmg_missing_rows1,broad_pmg_missing_rows2"
		",broad_pmg_first_slot,broad_pmg_first_row,broad_pmg_first_value,broad_pmg_first_writer_pc"
		",broad_pre_rotate_screen_transients"
		",player_damage_cooldown,player_damage_applied,capital_collision_calls"
		",capital_player_damage_calls,player_lifecycle_after,player_x_after,player_y_after"
		",player_health_after,player_lives_after,player_invulnerability_after"
		",player_damage_cooldown_after,active_gameplay_frame,enemy_state,enemy_y"
		",director_phase,director_rng,director_intensity,director_reaction,director_recovery"
		",enemy_member0_state,enemy_member1_state,enemy_member2_state"
		",enemy_member0_hp,enemy_member1_hp,enemy_member2_hp"
		",enemy_live_count,enemy_projectiles"
		",enemy_x0,enemy_x1,enemy_y0,enemy_y1,enemy_hpos1,enemy_hpos2"
		",enemy_pmg_rows1,enemy_pmg_rows2"
		",enemy_pmg_mismatch1,enemy_pmg_mismatch2"
		",enemy_pmg_mismatch_row1,enemy_pmg_mismatch_row2"
		",enemy_pmg_mismatch_writer1,enemy_pmg_mismatch_writer2"
		",player_projectile_recycled_checks"
		",player_projectile_stale_cells,player_projectile_orphan_cells"
		",transient_effect_orphan_cells,transient_effect_first_address"
		",transient_effect_first_code,transient_effect_first_writer_pc"
		",transient_effect_first_writer_x"
		",fire_timer_value,player_burst_state,player_burst_remaining,player_burst_timer"
		",audf1,audc1,fire_accept_calls,update_sound_calls"
		",fire_accept_clock,update_sound_clock"
		",fire_accept_scanline,fire_accept_cycle,update_sound_scanline,update_sound_cycle"
		",stale_debris_projectile_restores,transient_effect_coordinate_wraps,interceptor_breakup_request_slot0"
		",interceptor_breakup_request_slot1,raider_character_writes"
		",raider_transient_allocations,raider_slot0_activations"
		",raider_kills_with_emitter_projectile_active,emitter_owned_projectiles_at_kill"
		",emitter_owned_projectiles_removed,foreign_projectiles_preserved"
		",foreign_projectiles_incorrectly_removed,post_kill_emitter_projectile_continuations"
		",emitter_owned_physical_slot0_at_kill,enemy_projectile_stale_cells"
		",pickup_admission_requests,pickup_attempt_sector,pickup_attempt_active_mask"
		",pickup_attempt_active_count,pickup_attempt_x,pickup_attempt_y,pickup_attempt_timer"
		",pickup_attempt_slot0_type,pickup_attempt_slot0_state"
		",pickup_attempt_slot1_type,pickup_attempt_slot1_state"
		",pickup_attempt_slot2_type,pickup_attempt_slot2_state"
		",pickup_attempt_slot3_type,pickup_attempt_slot3_state"
		",pickup_attempt_director_phase,pickup_attempt_director_intensity"
		",pickup_attempt_director_reaction,pickup_attempt_director_recovery"
		",pickup_attempt_director_rng,pickup_attempt_director_flags"
		",pickup_attempt_admission_frame,pickup_attempt_gameplay_frame"
		",pickup_attempt_player_lifecycle"
		",pickup_pmg_rows,pickup_plane_rows,pickup_plane_union"
		",pickup_plane_blocks,missile_plane_rows"
		",pickup_hposp3"
		",pickup_sizep3,pickup_screen_lo,pickup_screen_hi,pickup_pmg_byte_top"
		",pickup_pmg_byte_middle,pickup_pmg_byte_bottom,pickup_gractl"
		",slot0_type,slot0_state,slot1_type,slot1_state"
		",slot2_type,slot2_state,slot3_type,slot3_state"
		",engine_playfield_select_idle_calls,engine_playfield_select_idle_dlist"
		",engine_playfield_select_idle_active_lo,pickup_erase_writes"
		",boss_entry,boss_entry_level,boss_entry_generation,boss_state,maximum_boss_dlis_per_host_frame"
		",laser_states,laser_hpos0,laser_hpos1,laser_hpos2,laser_hpos3"
		",laser_damage_calls,audf3,audc3,boss_shown_pos,director_sector,sector_row"
		",hull_map_draws,hull_map_stale_draws,hull_map_dirty_reads,hull_map_rebuilds_after_boss,boss_path_stage"
		",light_state0,light_state1,light_state2,light_state3"
		",light_archetype0,light_archetype1,light_archetype2,light_archetype3"
		",hud_entry_before,hud_entry_after,boss_finale,boss_spawns,boss_armour_left"
		",field_state,field_deflections,field_violations,field_cells_down,gravity_on,gravity_steps,gravity_column"
		",rail_k,rail_dead,rail_sliding,boss_alive"
		",boss_exposed,bay_cells,bay_stops,bay_maps,laser_missiles,beam_rows,beam_armour,beam_below,jamb_map"
		",row_switch_frames,row_switch_min,row_switch_max,row_switch_rows,row_switch_line_bits,row_switch_max_cycle,row_switch_cut_frames"
		",lance_reticle,lance_charge,lance_beam,lance_ready\n");
	for (index = 0; index < dftrace_count; ++index) {
		DFTraceFrame *frame = &dftrace_frames[index];
		uint64_t wall = frame->end_clock - frame->start_clock;
		unsigned host_boundaries = frame->end_host_frame - frame->start_host_frame;
		unsigned cadence_frames = frame->next_start_host_frame - frame->start_host_frame;
		unsigned extra_boundaries = host_boundaries > 1 ? host_boundaries - 1 : 0;
		unsigned missed_frames = cadence_frames > 1 ? cadence_frames - 1 : 0;
		fprintf(file,
			"%s,%u,%llu,%llu,%llu,%llu,%u,%u,%u,%d,%d,%d,%d,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u",
			dftrace_session, index,
			(unsigned long long) frame->start_clock,
			(unsigned long long) frame->end_clock,
			(unsigned long long) frame->next_start_clock,
			(unsigned long long) wall,
			frame->start_host_frame, frame->end_host_frame, frame->next_start_host_frame,
			frame->start_y, frame->start_x, frame->end_y, frame->end_x,
			host_boundaries, extra_boundaries, missed_frames, frame->dli_nmis,
			frame->dma_ctl, frame->nmi_en, frame->projectiles, frame->broadside,
			frame->far_rendered, frame->live_heavy_formation, frame->fighter_explosion,
			frame->capital_explosion, frame->music_active, frame->fire_sfx,
			frame->hit_sfx, frame->capital_sfx, frame->sound_enabled,
			frame->player_lifecycle, frame->sector_state, frame->gameplay_frame,
			frame->difficulty, frame->active_muzzles, frame->entity_active,
			frame->entity_x, frame->entity_y, frame->entity_vx,
			frame->entity_move_accumulator, frame->entity_vertical_accumulator,
			frame->entity_render_id, frame->colbk, frame->colpm0, frame->colpm1,
			frame->colpm2, frame->colpm3, frame->colpf0, frame->colpf1,
			frame->colpf2, frame->colpf3, frame->player_fighter_explosion_timer,
			frame->enemy_explosion_timer, frame->events, frame->effect_active_mask,
			frame->effect_active_count, frame->effect_rendered_mask,
			frame->entity_active_mask, frame->pickup_state, frame->pickup_counter,
			frame->pickup_x, frame->pickup_y, frame->pickup_timer_lo,
			frame->pickup_timer_hi, frame->pickup_animation, frame->pickup_render_id,
			frame->pickup_drawn_mask, frame->score_lo, frame->score_hi,
			frame->rapid_projectiles, frame->rapid_projectile_slot,
			frame->rapid_projectile_address, frame->rapid_projectile_screen_code,
			frame->rapid_projectile_backing, frame->dli_sequence_violations,
			frame->maximum_dlis_per_host_frame, frame->pause_test_completed,
			frame->pause_timer_before, frame->pause_timer_after,
			frame->pause_engine_timer_before, frame->pause_engine_timer_after,
			frame->pause_engine_phase_before, frame->pause_engine_phase_after,
			frame->pause_host_frames);
		fprintf(file, ",%u,%u", frame->player_fighter_projectiles, frame->pickup_booster_state);
		fprintf(file,
			",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u"
			",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u"
			",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u"
			",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u",
			frame->pickup_prev_x, frame->pickup_prev_y,
			frame->pickup_prev_render_row, frame->pickup_prev_render_phase,
			frame->pickup_render_row, frame->pickup_render_phase,
			frame->pickup_vscroll, frame->pickup_a2_head,
			frame->pickup_erase_calls, frame->pickup_draw_calls,
			frame->pickup_erase_scanline, frame->pickup_erase_cycle,
			frame->pickup_draw_scanline, frame->pickup_draw_cycle,
			frame->pickup_old_address[0], frame->pickup_old_address[1],
			frame->pickup_old_address[2], frame->pickup_old_address[3],
			frame->pickup_old_address[4], frame->pickup_old_address[5],
			frame->pickup_old_backing[0], frame->pickup_old_backing[1],
			frame->pickup_old_backing[2], frame->pickup_old_backing[3],
			frame->pickup_old_backing[4], frame->pickup_old_backing[5],
			frame->pickup_old_before_erase[0], frame->pickup_old_before_erase[1],
			frame->pickup_old_before_erase[2], frame->pickup_old_before_erase[3],
			frame->pickup_old_before_erase[4], frame->pickup_old_before_erase[5],
			frame->pickup_old_after_erase[0], frame->pickup_old_after_erase[1],
			frame->pickup_old_after_erase[2], frame->pickup_old_after_erase[3],
			frame->pickup_old_after_erase[4], frame->pickup_old_after_erase[5],
			frame->pickup_new_address[0], frame->pickup_new_address[1],
			frame->pickup_new_address[2], frame->pickup_new_address[3],
			frame->pickup_new_address[4], frame->pickup_new_address[5],
			frame->pickup_new_backing[0], frame->pickup_new_backing[1],
			frame->pickup_new_backing[2], frame->pickup_new_backing[3],
			frame->pickup_new_backing[4], frame->pickup_new_backing[5],
			frame->pickup_new_after_draw[0], frame->pickup_new_after_draw[1],
			frame->pickup_new_after_draw[2], frame->pickup_new_after_draw[3],
			frame->pickup_new_after_draw[4], frame->pickup_new_after_draw[5],
			frame->pickup_glyph_cells_before, frame->pickup_glyph_cells_after,
			frame->pickup_footprints_before, frame->pickup_footprints_after,
			frame->pickup_first_overwrite_pc, frame->pickup_first_overwrite_address,
			frame->pickup_first_overwrite_value, frame->pickup_first_overwrite_scanline);
		fprintf(file,
			",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u",
			frame->engine_timer, frame->engine_phase, frame->corridor_phase,
			frame->ring_flags, frame->engine_vscroll, frame->engine_a2_head,
			frame->engine_allied_cells, frame->engine_enemy_cells,
			frame->capital_visible_allied_cells, frame->capital_visible_enemy_cells,
			frame->engine_copy_calls, frame->engine_copy_scanline,
			frame->engine_copy_cycle, frame->engine_first_write_pc,
			frame->engine_first_write_address, frame->engine_first_write_old,
			frame->engine_first_write_new, frame->engine_first_write_scanline,
			frame->engine_first_write_cycle, frame->engine_charset_hash);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u",
			frame->engine_displayed_dlist_lo, frame->engine_published_dlist_lo,
			frame->engine_active_dlist_lo, frame->engine_next_dlist_lo,
			frame->engine_row0_address, frame->engine_displayed_row0_address,
			frame->engine_active_row0_address);
		for (unsigned cell = 0; cell < 8u; ++cell)
			fprintf(file, ",%u", frame->engine_divider[cell]);
		for (unsigned cell = 0; cell < 8u; ++cell)
			fprintf(file, ",%u", frame->engine_recycled[cell]);
		fprintf(file, ",%u,%u,%u,%u,%u,%u",
			frame->engine_first_dlist_write_pc,
			frame->engine_first_dlist_write_address,
			frame->engine_first_dlist_write_old,
			frame->engine_first_dlist_write_new,
			frame->engine_first_dlist_write_scanline,
			frame->engine_first_dlist_write_cycle);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u",
			frame->engine_first_recycled_write_pc,
			frame->engine_first_recycled_write_address,
			frame->engine_first_recycled_write_old,
			frame->engine_first_recycled_write_new,
			frame->engine_first_recycled_write_scanline,
			frame->engine_first_recycled_write_cycle,
			frame->engine_playfield_select_calls,
			frame->engine_playfield_select_scanline,
			frame->engine_playfield_select_cycle,
			frame->engine_playfield_select_dlist,
			frame->engine_playfield_select_active_lo,
			frame->gameplay_generation);
		fprintf(file, ",%u", frame->score_top);
		for (unsigned profile = 0; profile < DFTRACE_PROFILE_COUNT; ++profile)
			fprintf(file, ",%llu", (unsigned long long) frame->profile_clock[profile]);
		for (unsigned dli = 0; dli < DFTRACE_PROFILE_DLI_COUNT; ++dli)
			fprintf(file, ",%llu,%llu,%u",
				(unsigned long long) frame->profile_dli_start[dli],
				(unsigned long long) frame->profile_dli_end[dli],
				frame->profile_dli_segment[dli]);
		fprintf(file, ",%u,%u,%u,%u,%llu,%llu,%llu,%llu,%llu,%llu,%llu,%llu,%llu"
			",%u,%u,%u,%u,%u,%u,%u",
			frame->profile_compose_calls, frame->profile_compose_cycles,
			frame->profile_pointer_calls, frame->profile_pointer_cycles,
			(unsigned long long) frame->profile_publication_begin,
			(unsigned long long) frame->profile_erase_player_fighter_start,
			(unsigned long long) frame->profile_interceptor_update_start,
			(unsigned long long) frame->profile_interceptor_render_start,
			(unsigned long long) frame->profile_entity_erase_start,
			(unsigned long long) frame->profile_effect_update_end,
			(unsigned long long) frame->profile_pickup_update_end,
			(unsigned long long) frame->profile_pickup_render_start,
			(unsigned long long) frame->profile_effect_render_start,
			frame->player_x, frame->player_y, frame->prior,
			frame->player_erase_calls, frame->player_draw_calls,
			frame->player_erase_scanline, frame->player_draw_scanline);
		for (unsigned slot = 0; slot < 2u; ++slot)
			fprintf(file, ",%u,%u,%u,%u,%u,%u,%u", frame->muzzle_domain[slot],
				frame->muzzle_row[slot], frame->muzzle_pointer[slot],
				frame->muzzle_cell[slot], frame->muzzle_cell_writer_pc[slot],
				frame->muzzle_projectile_occlusion[slot],
				frame->muzzle_effect_occlusion[slot]);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u", frame->muzzle_code_cells,
			frame->muzzle_illegal_cells, frame->muzzle_illegal_address,
			frame->muzzle_illegal_code, frame->muzzle_pointer_errors,
			frame->muzzle_divider_allied, frame->muzzle_divider_enemy);
		for (unsigned slot = 0; slot < 3u; ++slot)
			fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u", frame->broad_state[slot],
				frame->broad_flash[slot], frame->broad_turret[slot],
				frame->broad_row[slot], frame->broad_pointer[slot],
				frame->broad_owner[slot], frame->broad_x[slot], frame->broad_y[slot],
				frame->broad_collision[slot], frame->broad_raster_x[slot],
				frame->broad_raster_row[slot]);
		fprintf(file, ",%u,%u,%u", frame->broad_raster_top[0],
			frame->broad_raster_top[1], frame->broad_raster_top[2]);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u"
			",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u"
			",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u"
			",%u,%u,%u,%u,%u,%u,%u,%u"
			",%u,%u,%u,%u,%u,%u,%u,%u",
			frame->broad_pointer_errors,
			frame->player_health, frame->player_lives, frame->player_invulnerability,
			frame->broad_screen_orphan_cells, frame->broad_screen_first_address,
			frame->broad_screen_first_code, frame->broad_screen_missing_cells,
			frame->broad_pmg_orphan_rows[0],
			frame->broad_pmg_orphan_rows[1], frame->broad_pmg_orphan_rows[2],
			frame->broad_pmg_missing_rows[0], frame->broad_pmg_missing_rows[1],
			frame->broad_pmg_missing_rows[2],
			frame->broad_pmg_first_slot, frame->broad_pmg_first_row,
			frame->broad_pmg_first_value, frame->broad_pmg_first_writer_pc,
			frame->broad_pre_rotate_screen_transients,
			frame->player_damage_cooldown, frame->player_damage_applied,
			frame->capital_collision_calls, frame->capital_player_damage_calls,
			frame->player_lifecycle_after, frame->player_x_after, frame->player_y_after,
			frame->player_health_after, frame->player_lives_after,
			frame->player_invulnerability_after, frame->player_damage_cooldown_after,
			frame->active_gameplay_frame, frame->enemy_state, frame->enemy_y,
			frame->director_phase, frame->director_rng, frame->director_intensity,
			frame->director_reaction, frame->director_recovery,
			frame->enemy_member_state[0], frame->enemy_member_state[1],
			frame->enemy_member_state[2], frame->enemy_member_hp[0],
			frame->enemy_member_hp[1], frame->enemy_member_hp[2],
			frame->enemy_live_count, frame->enemy_projectiles);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u",
			frame->enemy_slot_x[0], frame->enemy_slot_x[1],
			frame->enemy_slot_y[0], frame->enemy_slot_y[1],
			frame->enemy_hpos[0], frame->enemy_hpos[1],
			frame->enemy_pmg_rows[0], frame->enemy_pmg_rows[1],
			frame->enemy_pmg_mismatch[0], frame->enemy_pmg_mismatch[1],
			frame->enemy_pmg_mismatch_row[0], frame->enemy_pmg_mismatch_row[1],
			frame->enemy_pmg_mismatch_writer[0], frame->enemy_pmg_mismatch_writer[1],
			frame->player_projectile_recycled_checks,
			frame->player_projectile_stale_cells,
			frame->player_projectile_orphan_cells,
			frame->transient_effect_orphan_cells,
			frame->transient_effect_first_address,
			frame->transient_effect_first_code,
			frame->transient_effect_first_writer_pc,
			frame->transient_effect_first_writer_x);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%llu,%llu,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u",
			frame->fire_timer_value, frame->player_burst_state,
			frame->player_burst_remaining, frame->player_burst_timer,
			frame->audf1, frame->audc1, frame->fire_accept_calls,
			frame->update_sound_calls,
			(unsigned long long) frame->fire_accept_clock,
			(unsigned long long) frame->update_sound_clock,
			frame->fire_accept_scanline, frame->fire_accept_cycle,
			frame->update_sound_scanline, frame->update_sound_cycle,
			frame->stale_debris_projectile_restores,
			frame->transient_effect_coordinate_wraps,
			frame->interceptor_breakup_request_slot0,
			frame->interceptor_breakup_request_slot1,
			frame->raider_character_writes,
			frame->raider_transient_allocations,
			frame->raider_slot0_activations);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u",
			frame->raider_kills_with_emitter_projectile_active,
			frame->emitter_owned_projectiles_at_kill,
			frame->emitter_owned_projectiles_removed,
			frame->foreign_projectiles_preserved,
			frame->foreign_projectiles_incorrectly_removed,
			frame->post_kill_emitter_projectile_continuations,
			frame->emitter_owned_physical_slot0_at_kill,
			frame->enemy_projectile_stale_cells);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u", frame->pickup_admission_requests,
			frame->pickup_attempt_sector, frame->pickup_attempt_active_mask,
			frame->pickup_attempt_active_count, frame->pickup_attempt_x,
			frame->pickup_attempt_y, frame->pickup_attempt_timer);
		for (unsigned slot = 0u; slot < 4u; ++slot)
			fprintf(file, ",%u,%u", frame->pickup_attempt_type[slot],
				frame->pickup_attempt_state[slot]);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%u",
			frame->pickup_attempt_director_phase,
			frame->pickup_attempt_director_intensity,
			frame->pickup_attempt_director_reaction,
			frame->pickup_attempt_director_recovery,
			frame->pickup_attempt_director_rng,
			frame->pickup_attempt_director_flags,
			frame->pickup_attempt_admission_frame,
			frame->pickup_attempt_gameplay_frame,
			frame->pickup_attempt_player_lifecycle);
		fprintf(file, ",%u,%u,%u,%u,%u", frame->pickup_pmg_rows,
			frame->pickup_plane_rows, frame->pickup_plane_union,
			frame->pickup_plane_blocks, frame->missile_plane_rows);
		fprintf(file, ",%u,%u,%u,%u",
			frame->pickup_hposp3, frame->pickup_sizep3,
			frame->pickup_screen_lo, frame->pickup_screen_hi);
		fprintf(file, ",%u,%u,%u,%u", frame->pickup_pmg_byte_top,
			frame->pickup_pmg_byte_middle, frame->pickup_pmg_byte_bottom,
			frame->pickup_gractl);
		for (unsigned slot = 0u; slot < 4u; ++slot)
			fprintf(file, ",%u,%u", frame->entity_type[slot], frame->entity_state[slot]);
		fprintf(file, ",%u,%u,%u,%u", frame->engine_playfield_select_idle_calls,
			frame->engine_playfield_select_idle_dlist,
			frame->engine_playfield_select_idle_active_lo,
			frame->pickup_erase_writes);
		fprintf(file, ",%u,%u,%u,%u,%u", frame->boss_entry, frame->boss_entry_level,
			frame->boss_entry_generation, frame->boss_state,
			frame->maximum_boss_dlis_per_host_frame);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u", frame->laser_states,
			frame->laser_hpos[0], frame->laser_hpos[1], frame->laser_hpos[2],
			frame->laser_hpos[3], frame->laser_damage_calls, frame->audf3, frame->audc3);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u", frame->boss_shown_pos, frame->director_sector, frame->sector_row,
			frame->hull_map_draws, frame->hull_map_stale_draws, frame->hull_map_dirty_reads,
			frame->hull_map_rebuilds_after_boss, frame->boss_path_stage);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u", frame->light_state[0], frame->light_state[1],
			frame->light_state[2], frame->light_state[3], frame->light_archetype[0],
			frame->light_archetype[1], frame->light_archetype[2], frame->light_archetype[3]);
		/* S5-1: the HUD row across the boss entry, on the entry row only. */
		fputc(',', file);
		if (frame->boss_entry && dfhud_entry_state >= 1)
			for (unsigned cell = 0u; cell < 40u; ++cell)
				fprintf(file, "%02x", dfhud_entry_before[cell]);
		fputc(',', file);
		if (frame->boss_entry && dfhud_entry_state == 2)
			for (unsigned cell = 0u; cell < 40u; ++cell)
				fprintf(file, "%02x", dfhud_entry_after[cell]);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u", frame->boss_finale, frame->boss_spawns, frame->boss_armour_left,
			frame->field_state, frame->field_deflections, frame->field_violations, frame->field_cells_down,
			frame->gravity_on, frame->gravity_steps, frame->gravity_column,
			frame->rail_k, frame->rail_dead, frame->rail_sliding, frame->boss_alive);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u,%u,%u", frame->boss_exposed, frame->bay_cells, frame->bay_stops, frame->bay_maps,
			frame->laser_missiles, frame->beam_rows, frame->beam_armour, frame->beam_below, frame->jamb_map);
		fprintf(file, ",%u,%u,%u,%u,%u,%u,%u", frame->row_switch_frames, frame->row_switch_min, frame->row_switch_max,
			frame->row_switch_rows, frame->row_switch_line_bits, frame->row_switch_max_cycle, frame->row_switch_cut_frames);
		fprintf(file, ",%u,%u,%u,%u\n", frame->lance_reticle, frame->lance_charge, frame->lance_beam,
			frame->lance_ready);
	}
	if (fclose(file) != 0) {
		perror("voidstrike65 trace close");
		exit(2);
	}
	if (dftrace_first_writer_file != NULL) {
		if (fclose(dftrace_first_writer_file) != 0) {
			perror("voidstrike65 first-writer trace close");
			exit(2);
		}
		dftrace_first_writer_file = NULL;
	}
}



/* ------------------------------------------------------------------------
 * Debris bottom-row occupancy probe (2026-09-16).
 *
 * rotate_playfield_rows blindly overwrites the bottom ring row with the
 * divider, and dedicated restore helpers exist for PairShots and near stars
 * but NOT for debris. That is safe only while debris is erased at frame start,
 * before the rotation. Moving debris publication into the post-playfield
 * window removes that ordering guarantee, so we first measure how much debris
 * actually uses the recycled bottom row, and whether it can still collide
 * with the player there.
 * Enabled only by DFDEBRIS_ROW_OUTPUT.
 * ---------------------------------------------------------------------- */
static const char *dfdebris_path = NULL;
static unsigned dfdebris_prev_ypos = 0xffffffffu;
static unsigned dfdebris_active_frames = 0u;
static unsigned dfdebris_bottom_frames = 0u;
static unsigned dfdebris_bottom_overlap_frames = 0u;
static unsigned dfdebris_max_y = 0u;
static unsigned dfdebris_spawns = 0u;
static unsigned dfdebris_spawns_reaching_bottom = 0u;
static unsigned dfdebris_prev_active = 0u;
static unsigned dfdebris_this_life_bottom = 0u;
static unsigned dfdebris_beam_lit = 0u;
static unsigned dfdebris_beam_blank = 0u;
static unsigned dfdebris_scanned[312];
static unsigned dfdebris_row_addr = 0u;

#define DFDEBRIS_BOTTOM_ROW_TOP 232u   /* 24 + 26*8: the recycled ring row */

static void dfdebris_frame(void)
{
	unsigned active = MEMORY_mem[dftrace_entity_active_mask] & 1u;
	unsigned y, player_y;
	if (!active) {
		if (dfdebris_prev_active && dfdebris_this_life_bottom)
			++dfdebris_spawns_reaching_bottom;
		dfdebris_this_life_bottom = 0u;
		dfdebris_prev_active = 0u;
		return;
	}
	if (!dfdebris_prev_active)
		++dfdebris_spawns;
	dfdebris_prev_active = 1u;
	++dfdebris_active_frames;
	y = MEMORY_mem[dftrace_entity_y];
	if (y > dfdebris_max_y)
		dfdebris_max_y = y;
	/* Beam-time visibility: was the debris cell actually present in screen
	 * memory when ANTIC scanned its row? Sampled by dfdebris_scan below. */
	if (dfdebris_row_addr != 0u) {
		if (dfdebris_scanned[0])
			++dfdebris_beam_lit;
		else
			++dfdebris_beam_blank;
	}
	dfdebris_scanned[0] = 0u;
	dfdebris_row_addr = 0u;
	if (y >= DFDEBRIS_BOTTOM_ROW_TOP) {
		++dfdebris_bottom_frames;
		dfdebris_this_life_bottom = 1u;
		/* Debris is 8 scanlines tall; the player body spans
		 * PLAYER_COLLISION_LAST_ROW below player_y. */
		player_y = MEMORY_mem[dftrace_player_y];
		if (player_y + 14u >= y && y + 8u >= player_y)
			++dfdebris_bottom_overlap_frames;
	}
}

static void dfdebris_report(void);

static void dfdebris_observe(void)
{
	unsigned ypos;
	if (dfdebris_path == NULL)
		return;
	ypos = ANTIC_ypos;
	/* While the beam is inside the debris footprint, record whether the two
	 * ring cells still hold the debris glyph. Screen memory is what ANTIC
	 * fetches, so this is the beam-time truth rather than an end-of-frame view. */
	/* Sample once per frame just BEFORE the visible playfield begins
	 * (ENTITY_GAMEPLAY_TOP is 24). Publication is late, so whatever the cell
	 * holds here is exactly what ANTIC will fetch for the whole frame. Testing
	 * against the beam position instead would compare the screen with an
	 * ENTITY_Y that the mid-frame update mutates part-way down the pass, which
	 * reports false blanks for a late-published layer. */
	if (ypos == 20u && (MEMORY_mem[dftrace_entity_active_mask] & 1u) != 0u) {
		unsigned hi = MEMORY_mem[dftrace_entity_screen_hi];
		if (hi != 0u) {
			unsigned addr = (hi << 8) | MEMORY_mem[dftrace_entity_screen_lo];
			unsigned want = MEMORY_mem[dftrace_entity_render_id];
			dfdebris_row_addr = addr;
			if ((MEMORY_mem[addr] & 0x7eu) == (want & 0x7eu))
				dfdebris_scanned[0] = 1u;
		}
	}
	if (dfdebris_prev_ypos != 0xffffffffu && ypos < dfdebris_prev_ypos) {
		static unsigned flush;
		dfdebris_frame();
		if (++flush >= 64u) { flush = 0u; dfdebris_report(); }
	}
	dfdebris_prev_ypos = ypos;
}

static void dfdebris_report(void)
{
	FILE *f;
	if (dfdebris_path == NULL)
		return;
	f = fopen(dfdebris_path, "w");
	if (f == NULL)
		return;
	fprintf(f, "{\"debris_active_frames\":%u,\"bottom_row_frames\":%u,"
		"\"bottom_row_player_overlap_frames\":%u,\"max_y\":%u,"
		"\"spawns\":%u,\"spawns_reaching_bottom_row\":%u,"
		"\"beam_lit_frames\":%u,\"beam_blank_frames\":%u,"
		"\"bottom_row_top\":%u}\n",
		dfdebris_active_frames, dfdebris_bottom_frames,
		dfdebris_bottom_overlap_frames, dfdebris_max_y,
		dfdebris_spawns, dfdebris_spawns_reaching_bottom,
		dfdebris_beam_lit, dfdebris_beam_blank,
		DFDEBRIS_BOTTOM_ROW_TOP);
	fclose(f);
}

/* ------------------------------------------------------------------------
 * Debris visibility gate (2026-09-16): FINAL-FRAMEBUFFER evidence.
 *
 * Enabled by DFDEBRIS_GATE_OUTPUT (CSV path). One row per host-frame
 * boundary (ANTIC ypos wrap), when Screen_atari holds the frame that has just
 * been scanned. The image a frame shows is the debris publication that
 * executed last before that frame's playfield (fighter OPEN: the post-
 * playfield window of the previous frame; capital: after the entity update,
 * in the vertical blank), so the record is latched when the render entry
 * (DFDEBRIS_PC_RENDER) executes and cleared when the erase entry
 * (DFDEBRIS_PC_ERASE) executes, and the latch is frozen at ypos 24 (the first
 * ring scanline) of every host frame ("pub_*" columns); a new game
 * (DFTRACE_PC_GAMEPLAY_INIT) drops it. Screen code = RENDER_ID|cell (|$80 while
 * OWNER != 0); glyph bytes at CHARSET+(code&$7F)*8; ANTIC 4 pairs 00 COLBK,
 * 01 COLPF0, 10 COLPF1, 11 COLPF2 (COLPF3 when bit 7 is set); pixel
 * x = 2*(HPOS+clock)-64; screen row = scanline-8; expected top scanline
 * 24+8*((Y-24)>>3). Playfield colours are sampled at ypos 120 (the HUD DLI
 * changes them before the frame ends).
 *
 * Per cell (c0_*, c1_*): foreground clocks expected / matching the glyph
 * colour / showing COLBK / showing another colour. cell_holds (sampled when
 * the beam reaches the expected row, i.e. what ANTIC fetches, against the
 * latched codes and the record's captured backing):
 * bit0/1 the ring byte is the published code, bit2/3 the ring byte is
 * neither the code nor the lower backing (a higher layer owns the cell),
 * bit4 sampled, bit6/7 the render did not write the cell (ENTITY_DRAWN_MASK:
 * a rendered effect owned it, exact ownership). game_state 6 = gameplay.
 * ---------------------------------------------------------------------- */
#define DFGATE_CHARSET 0x4400u
#define DFGATE_TOP 24u
#define DFGATE_BOTTOM 240u

struct dfgate_pub {
	unsigned rendered, y, x, render_id, owner, sector, gameplay_frame, prebuild;
	unsigned backing0, backing1;
};

static const char *dfgate_path = NULL;
static FILE *dfgate_file = NULL;
static unsigned dfgate_prev_ypos = 0xffffffffu;
static unsigned dfgate_host_frame = 0u;
static unsigned dfgate_col[5];
static unsigned dfgate_col_seen = 0u;
static unsigned dfgate_prebuild_address = 0u;
static unsigned dfgate_pc_erase = 0u, dfgate_pc_render = 0u;
static unsigned dfgate_erase_line = 0u, dfgate_render_line = 0u;
static unsigned dfgate_erase_host = 0u, dfgate_render_host = 0u;
static struct dfgate_pub dfgate_pending, dfgate_latched;
static unsigned dfgate_holds = 0u;
static unsigned dfgate_latched_seen = 0u;

static unsigned dfgate_code(const struct dfgate_pub *s, unsigned cell)
{
	return ((s->render_id | cell) & 0xffu) | (s->owner != 0u ? 0x80u : 0u);
}

static void dfgate_capture_pending(void)
{
	unsigned y = MEMORY_mem[dftrace_entity_y];
	dfgate_pending.y = y;
	dfgate_pending.x = MEMORY_mem[dftrace_entity_x];
	dfgate_pending.render_id = MEMORY_mem[dftrace_entity_render_id];
	dfgate_pending.owner = MEMORY_mem[dftrace_entity_owner];
	dfgate_pending.sector = MEMORY_mem[dftrace_sector_state];
	dfgate_pending.gameplay_frame = MEMORY_mem[dftrace_active_gameplay_frame_lo] |
		((unsigned) MEMORY_mem[dftrace_active_gameplay_frame_lo + 1u] << 8);
	dfgate_pending.prebuild = dfgate_prebuild_address != 0u ?
		MEMORY_mem[dfgate_prebuild_address] : 0u;
	dfgate_pending.rendered = (MEMORY_mem[dftrace_entity_active_mask] & 1u) != 0u &&
		y >= DFGATE_TOP && y < DFGATE_BOTTOM;
}

static unsigned dfgate_screen = 0u;
static unsigned dfgate_holds_seen = 0u;
static unsigned dfgate_drawn = 0u;

static void dfgate_latch(void)
{
	dfgate_latched = dfgate_pending;
	/* Backing bytes and the cell address are captured by the render itself. */
	dfgate_latched.backing0 = MEMORY_mem[dftrace_entity_backing0];
	dfgate_latched.backing1 = MEMORY_mem[dftrace_entity_backing0 + 1u];
	dfgate_screen = MEMORY_mem[dftrace_entity_screen_lo] |
		((unsigned) MEMORY_mem[dftrace_entity_screen_hi] << 8);
	dfgate_drawn = MEMORY_mem[dftrace_entity_drawn_mask] & 3u;
	dfgate_holds = 0u;
	dfgate_holds_seen = 0u;
	dfgate_latched_seen = 1u;
}

/* Beam-time ownership: sampled on the first scanline of the debris row. */
static void dfgate_sample_holds(void)
{
	unsigned cell;
	dfgate_holds = 0x10u | ((~dfgate_drawn & 3u) << 6);
	if (dfgate_screen != 0u) {
		for (cell = 0u; cell < 2u; ++cell) {
			unsigned byte = MEMORY_mem[(dfgate_screen + cell) & 0xffffu];
			unsigned code = dfgate_code(&dfgate_latched, cell);
			unsigned backing = cell == 0u ? dfgate_latched.backing0 : dfgate_latched.backing1;
			if (byte == code)
				dfgate_holds |= 1u << cell;
			else if (byte != backing)
				dfgate_holds |= 4u << cell;
		}
	}
	dfgate_holds_seen = 1u;
}

static void dfgate_boundary(void)
{
	unsigned expected[2] = { 0u, 0u }, matched[2] = { 0u, 0u };
	unsigned background[2] = { 0u, 0u }, other[2] = { 0u, 0u };
	unsigned in_view = 0u, bottom = 0u, exp_row = 0u;
	const struct dfgate_pub *pub = &dfgate_latched;
	if (dfgate_latched_seen && pub->rendered && Screen_atari != NULL && dfgate_col_seen) {
		unsigned cell, r, cc;
		in_view = 1u;
		exp_row = DFGATE_TOP + 8u * ((pub->y - DFGATE_TOP) >> 3);
		bottom = pub->y >= 232u;
		for (cell = 0u; cell < 2u; ++cell) {
			unsigned code = dfgate_code(pub, cell);
			unsigned hpos = pub->x + 4u * cell;
			for (r = 0u; r < 8u; ++r) {
				unsigned glyph = MEMORY_mem[DFGATE_CHARSET + (code & 0x7fu) * 8u + r];
				unsigned line_index = exp_row + r;
				const UBYTE *line;
				if (line_index < DFTRACE_CAPTURE_DMA_Y_OFFSET ||
					line_index - DFTRACE_CAPTURE_DMA_Y_OFFSET >= (unsigned) Screen_HEIGHT)
					continue;
				line = (const UBYTE *) Screen_atari +
					(size_t) (line_index - DFTRACE_CAPTURE_DMA_Y_OFFSET) * Screen_WIDTH;
				for (cc = 0u; cc < 4u; ++cc) {
					unsigned v = (glyph >> (6u - 2u * cc)) & 3u;
					unsigned x = 2u * (hpos + cc);
					unsigned px, want;
					if (v == 0u || x < 64u || x - 64u >= (unsigned) Screen_WIDTH)
						continue;
					px = line[x - 64u];
					want = v == 1u ? dfgate_col[1] : v == 2u ? dfgate_col[2] :
						(code & 0x80u) != 0u ? dfgate_col[4] : dfgate_col[3];
					++expected[cell];
					if (px == want)
						++matched[cell];
					else if (px == dfgate_col[0])
						++background[cell];
					else
						++other[cell];
				}
			}
		}
	}
	if (dfgate_file != NULL) {
		fprintf(dfgate_file,
			"%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u,%u\n",
			dfgate_host_frame, MEMORY_mem[dftrace_game_state],
			MEMORY_mem[dftrace_active_gameplay_frame_lo] |
				((unsigned) MEMORY_mem[dftrace_active_gameplay_frame_lo + 1u] << 8),
			MEMORY_mem[dftrace_sector_state], MEMORY_mem[dftrace_entity_active_mask] & 1u,
			dfgate_latched_seen ? pub->rendered : 0u, pub->y, pub->x, pub->render_id,
			pub->owner, pub->sector, pub->gameplay_frame, pub->prebuild,
			in_view, bottom, exp_row,
			expected[0], matched[0], background[0], other[0],
			expected[1], matched[1], background[1], other[1],
			dfgate_holds, dfgate_erase_host != 0u ? dfgate_erase_line : 9999u,
			dfgate_render_host != 0u ? dfgate_render_line : 9999u);
	}
	dfgate_erase_host = dfgate_render_host = 0u;
	++dfgate_host_frame;
}

static void dfgate_observe(unsigned pc)
{
	unsigned ypos;
	if (dfgate_path == NULL)
		return;
	ypos = ANTIC_ypos;
	if (pc == dfgate_pc_erase && pc != 0u) {
		dfgate_erase_line = ypos;
		dfgate_erase_host = 1u;
		dfgate_pending.rendered = 0u;
	}
	if (pc == dfgate_pc_render && pc != 0u) {
		dfgate_render_line = ypos;
		dfgate_render_host = 1u;
		dfgate_capture_pending();
	}
	if (pc == dftrace_pc_gameplay_init && pc != 0u)
		dfgate_pending.rendered = 0u;      /* a new game rebuilds the ring */
	if (ypos == DFGATE_TOP && !dfgate_latched_seen)
		dfgate_latch();
	if (dfgate_latched_seen && !dfgate_holds_seen && dfgate_latched.rendered &&
		ypos == DFGATE_TOP + 8u * ((dfgate_latched.y - DFGATE_TOP) >> 3))
		dfgate_sample_holds();
	if (ypos == 120u && !dfgate_col_seen) {
		dfgate_col[0] = GTIA_COLBK;
		dfgate_col[1] = GTIA_COLPF0;
		dfgate_col[2] = GTIA_COLPF1;
		dfgate_col[3] = GTIA_COLPF2;
		dfgate_col[4] = GTIA_COLPF3;
		dfgate_col_seen = 1u;
	}
	if (dfgate_prev_ypos != 0xffffffffu && ypos < dfgate_prev_ypos) {
		if (dfgate_file == NULL) {
			dfgate_file = fopen(dfgate_path, "w");
			if (dfgate_file != NULL)
				fputs("host_frame,game_state,gameplay_frame,sector,active,pub_rendered,pub_y,pub_x,pub_render_id,pub_owner,pub_sector,pub_gameplay_frame,pub_prebuild,in_view,bottom_row,exp_row,c0_expected,c0_matched,c0_background,c0_other,c1_expected,c1_matched,c1_background,c1_other,cell_holds,erase_line,render_line\n", dfgate_file);
		}
		dfgate_boundary();
		dfgate_col_seen = 0u;
		dfgate_latched_seen = 0u;
		if (dfgate_file != NULL && (dfgate_host_frame & 63u) == 0u)
			fflush(dfgate_file);
	}
	dfgate_prev_ypos = ypos;
}

/* ------------------------------------------------------------------------
 * Spread projectile probe (2026-09-16).
 *
 * The owner reports that collecting Spread Shot leaves only the centre line
 * visible. Spread is implemented as a SEQUENCE (centre, left, right, centre at
 * a 28-frame interval), not a simultaneous fan, so this probe records for every
 * frame of a Spread burst which of the five player slots hold LEFT / CENTER /
 * RIGHT shots and what the FINAL framebuffer actually shows on their rows.
 * Screen-memory writes are deliberately not treated as evidence.
 * Enabled only by DFSPREAD_PROBE_OUTPUT.
 * ---------------------------------------------------------------------- */
static const char *dfspread_path = NULL;
static FILE *dfspread_file = NULL;
static unsigned dfspread_written = 0u;
static unsigned dfspread_limit = 200u;
static unsigned dfspread_prev_ypos = 0xffffffffu;

static void dfspread_frame_complete(void)
{
	unsigned slot, active_count = 0u, kinds = 0u;
	unsigned rows[DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT];
	unsigned rowcount = 0u;
	if (dfspread_file == NULL || dfspread_written >= dfspread_limit)
		return;
	/* WEAPON_PICKUP_STATE_SPREAD == 4 in the booster slot. */
	if (MEMORY_mem[dftrace_entity_state + 2u] != 4u)
		return;
	for (slot = 0u; slot < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++slot)
		if (MEMORY_mem[dftrace_projectile_active + slot] != 0u)
			++active_count;
	if (active_count == 0u)
		return;

	fprintf(dfspread_file, "%s\n{\"frame\":%u,\"player_x\":%u,\"shots\":[",
		dfspread_written == 0u ? "" : ",",
		(unsigned) Atari800_nframes, MEMORY_mem[dftrace_player_x]);
	for (slot = 0u; slot < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++slot) {
		unsigned a = MEMORY_mem[dftrace_projectile_active + slot];
		const char *kind;
		if (a == 0u)
			continue;
		/* $10 centre, $20 right, $40 left */
		if (a & 0x40u)      { kind = "LEFT";   kinds |= 1u; }
		else if (a & 0x20u) { kind = "RIGHT";  kinds |= 2u; }
		else if (a & 0x10u) { kind = "CENTER"; kinds |= 4u; }
		else                  kind = "PLAIN";
		fprintf(dfspread_file, "%s{\"slot\":%u,\"kind\":\"%s\",\"active\":%u,"
			"\"x\":%u,\"y\":%u,\"life\":%u}",
			rowcount ? "," : "", slot, kind, a,
			MEMORY_mem[dftrace_projectile_x + slot],
			MEMORY_mem[dftrace_projectile_y + slot],
			MEMORY_mem[dftrace_projectile_lifetime + slot]);
		if (rowcount < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT)
			rows[rowcount++] = MEMORY_mem[dftrace_projectile_y + slot];
	}
	fprintf(dfspread_file, "],\"kinds\":%u,\"fb\":[", kinds);
	/* Final framebuffer rows the shots occupy, run-length encoded. */
	{
		unsigned i;
		int first = 1;
		for (i = 0u; i < rowcount; ++i) {
			unsigned y = rows[i];
			unsigned band;
			for (band = 0u; band < 12u; ++band) {
			unsigned screen_row, x = 0u;
			const UBYTE *line;
			int firstrun = 1;
			unsigned sample = y + band;
			if (sample < DFTRACE_CAPTURE_DMA_Y_OFFSET + 6u || Screen_atari == NULL)
				continue;
			screen_row = sample - DFTRACE_CAPTURE_DMA_Y_OFFSET - 6u;
			if (screen_row >= (unsigned) Screen_HEIGHT)
				continue;
			line = (const UBYTE *) Screen_atari + (size_t) screen_row * Screen_WIDTH;
			fprintf(dfspread_file, "%s{\"y\":%u,\"row\":%u,\"runs\":[",
				first ? "" : ",", y, screen_row);
			first = 0;
			while (x < (unsigned) Screen_WIDTH) {
				unsigned start = x;
				UBYTE v = line[x];
				while (x < (unsigned) Screen_WIDTH && line[x] == v)
					++x;
				if (v != 0u) {
					fprintf(dfspread_file, "%s[%u,%u,%u]",
						firstrun ? "" : ",", start, x - start, (unsigned) v);
					firstrun = 0;
				}
			}
			fprintf(dfspread_file, "]}");
			}
		}
	}
	fprintf(dfspread_file, "]}");
	fflush(dfspread_file);
	++dfspread_written;
}

static void dfspread_observe(void)
{
	unsigned ypos;
	if (dfspread_path == NULL)
		return;
	if (dfspread_file == NULL) {
		dfspread_file = fopen(dfspread_path, "w");
		if (dfspread_file == NULL) {
			fprintf(stderr, "voidstrike65 spread probe: cannot open %s\n", dfspread_path);
			exit(2);
		}
		fprintf(dfspread_file, "[");
	}
	ypos = ANTIC_ypos;
	if (dfspread_prev_ypos != 0xffffffffu && ypos < dfspread_prev_ypos)
		dfspread_frame_complete();
	dfspread_prev_ypos = ypos;
}

/* ------------------------------------------------------------------------
 * Pickup visibility probe (2026-09-16).
 *
 * The pre-existing pickup "visibility" gate counts rows where
 * (MEMORY_mem[0x3b00+row] & 0xf0) != 0.  That mask encodes the same belief as
 * the guest comment at src/main.s ("GTIA consumes only M0-M3 bits 4-7"), so
 * the check can only ever confirm what the implementation already assumes and
 * it never inspects a rendered pixel.  This probe deliberately shares no
 * assumption with the guest:
 *
 *   - missile bytes are sampled AS THE BEAM CROSSES each scanline, not at the
 *     end of the frame, so an erase/late-render race is visible;
 *   - every missile is decoded separately (M0=bits0-1 .. M3=bits6-7);
 *   - the final framebuffer is dumped as run-length rows, so the pixel
 *     representation is observed empirically instead of being asserted to
 *     equal COLPF3.
 *
 * Enabled only by DFPICKUP_PROBE_OUTPUT; otherwise every hook is inert.
 * ---------------------------------------------------------------------- */
#define DFPROBE_SCANLINES 312u
#define DFPROBE_ROWS 16u

static FILE *dfprobe_file = NULL;
static const char *dfprobe_path = NULL;
static int dfprobe_ready = 0;
static unsigned dfprobe_prev_ypos = 0xffffffffu;
static unsigned char dfprobe_beam_missiles[DFPROBE_SCANLINES];
static unsigned char dfprobe_beam_seen[DFPROBE_SCANLINES];
static unsigned dfprobe_written = 0u;
static unsigned dfprobe_limit = 10u;
static unsigned dfprobe_frame_index = 0u;
static unsigned dfprobe_type_seen[4];
static unsigned dfprobe_type_limit = 3u;

static int dfprobe_emit_row(unsigned screen_row)
{
	const UBYTE *row;
	unsigned x = 0u;
	int first = 1;
	if (Screen_atari == NULL || screen_row >= (unsigned) Screen_HEIGHT)
		return 0;
	row = (const UBYTE *) Screen_atari + (size_t) screen_row * Screen_WIDTH;
	fprintf(dfprobe_file, "{\"screen_row\":%u,\"runs\":[", screen_row);
	while (x < (unsigned) Screen_WIDTH) {
		unsigned start = x;
		UBYTE value = row[x];
		while (x < (unsigned) Screen_WIDTH && row[x] == value)
			++x;
		fprintf(dfprobe_file, "%s[%u,%u,%u]", first ? "" : ",",
			start, x - start, (unsigned) value);
		first = 0;
	}
	fprintf(dfprobe_file, "]}");
	return 1;
}

static void dfprobe_frame_complete(void)
{
	unsigned state, pickup_x, pickup_y, top, row;
	if (!dfprobe_ready || dfprobe_written >= dfprobe_limit)
		return;
	state = MEMORY_mem[dftrace_entity_state + 1u];
	if (state != 2u)                      /* WEAPON_PICKUP_STATE_ACTIVE */
		return;
	/* Sample a few frames of EACH booster type instead of filling the log with
	 * the first capsule's whole descent; the type cycles once per spawn. */
	{
		unsigned t = MEMORY_mem[dftrace_entity_type + 1u] & 3u;
		if (dfprobe_type_seen[t] >= dfprobe_type_limit)
			return;
		++dfprobe_type_seen[t];
	}
	pickup_x = MEMORY_mem[dftrace_entity_x + 1u];
	pickup_y = MEMORY_mem[dftrace_entity_y + 1u];
	top = (pickup_y + DFTRACE_CAPTURE_DMA_Y_OFFSET) & 0xffu;

	fprintf(dfprobe_file, "%s\n{\"frame\":%u,\"host_frame\":%u,"
		"\"pickup_x\":%u,\"pickup_y\":%u,\"pmg_top\":%u,"
		"\"hposm\":[%u,%u,%u,%u],\"sizem\":%u,\"prior\":%u,"
		"\"gractl\":%u,\"dmactl\":%u,\"colpf3\":%u,\"colbk\":%u,\n \"rows\":[",
		dfprobe_written == 0u ? "" : ",",
		dfprobe_frame_index, (unsigned) Atari800_nframes,
		pickup_x, pickup_y, top,
		GTIA_HPOSM0, GTIA_HPOSM1, GTIA_HPOSM2, GTIA_HPOSM3,
		GTIA_SIZEM, GTIA_PRIOR,
		(unsigned) GTIA_GRACTL, (unsigned) ANTIC_DMACTL,
		GTIA_COLPF3, GTIA_COLBK);

	for (row = 0u; row < DFPROBE_ROWS; ++row) {
		unsigned y = (top + row) & 0xffu;
		unsigned beam = dfprobe_beam_seen[y] ? dfprobe_beam_missiles[y] : 0u;
		unsigned now = MEMORY_mem[0x3b00u + y];
		fprintf(dfprobe_file,
			"%s{\"y\":%u,\"beam\":%u,\"end\":%u,"
			"\"beam_m\":[%u,%u,%u,%u],\"end_m\":[%u,%u,%u,%u],\"sampled\":%u}",
			row == 0u ? "" : ",", y, beam, now,
			beam & 3u, (beam >> 2) & 3u, (beam >> 4) & 3u, (beam >> 6) & 3u,
			now & 3u, (now >> 2) & 3u, (now >> 4) & 3u, (now >> 6) & 3u,
			(unsigned) dfprobe_beam_seen[y]);
	}
	/* Row-by-row FINAL-FRAMEBUFFER signature: for each capsule scanline,
	 * sample the eight colour clocks the mark occupies and record which ones
	 * actually differ from the background this frame. This is the silhouette
	 * as displayed, independent of what the shape table claims. */
	fprintf(dfprobe_file, "],\n \"type\":%u,\"fb_rows\":[",
		MEMORY_mem[dftrace_entity_type + 1u]);
	for (row = 0u; row < DFPROBE_ROWS; ++row) {
		unsigned y = (top + row) & 0xffu;
		unsigned mask = 0u;
		unsigned cc;
		if (y >= DFTRACE_CAPTURE_DMA_Y_OFFSET &&
			(y - DFTRACE_CAPTURE_DMA_Y_OFFSET) < (unsigned) Screen_HEIGHT &&
			Screen_atari != NULL) {
			const UBYTE *line = (const UBYTE *) Screen_atari +
				(size_t) (y - DFTRACE_CAPTURE_DMA_Y_OFFSET) * Screen_WIDTH;
			unsigned base = 2u * GTIA_HPOSM0 - 64u;
			for (cc = 0u; cc < 8u; ++cc) {
				unsigned x = base + 2u * cc;
				if (x < (unsigned) Screen_WIDTH && line[x] == GTIA_COLPF3)
					mask |= 1u << (7u - cc);   /* bit7 = leftmost colour clock */
			}
		}
		fprintf(dfprobe_file, "%s%u", row == 0u ? "" : ",", mask);
	}
	fprintf(dfprobe_file, "],\n \"screen\":[");
	/* Capsule rows plus a few below, clipped rows simply omitted. A separator
	 * is written only after a row that actually emitted, so the array stays
	 * valid JSON when the capsule reaches the bottom of the screen. */
	{
		int emitted = 0;
		for (row = 0u; row < DFPROBE_ROWS + 4u; ++row) {
			unsigned y = (top + row) & 0xffu;
			if (y < DFTRACE_CAPTURE_DMA_Y_OFFSET)
				continue;
			if (emitted)
				fprintf(dfprobe_file, ",");
			if (!dfprobe_emit_row(y - DFTRACE_CAPTURE_DMA_Y_OFFSET)) {
				if (emitted)
					fseek(dfprobe_file, -1L, SEEK_CUR);
				continue;
			}
			emitted = 1;
		}
	}
	fprintf(dfprobe_file, "]}");
	fflush(dfprobe_file);
	++dfprobe_written;
}

static void dfprobe_observe(void)
{
	unsigned ypos;
	if (dfprobe_path == NULL)
		return;
	if (dfprobe_file == NULL) {
		dfprobe_file = fopen(dfprobe_path, "w");
		if (dfprobe_file == NULL) {
			fprintf(stderr, "voidstrike65 probe: cannot open %s\n", dfprobe_path);
			exit(2);
		}
		fprintf(dfprobe_file, "[");
		dfprobe_ready = 1;
	}
	ypos = ANTIC_ypos;
	if (ypos == dfprobe_prev_ypos)
		return;
	if (ypos < DFPROBE_SCANLINES) {
		dfprobe_beam_missiles[ypos] = MEMORY_mem[0x3b00u + ypos];
		dfprobe_beam_seen[ypos] = 1u;
	}
	if (dfprobe_prev_ypos != 0xffffffffu && ypos < dfprobe_prev_ypos) {
		dfprobe_frame_complete();
		++dfprobe_frame_index;
		memset(dfprobe_beam_seen, 0, sizeof(dfprobe_beam_seen));
	}
	dfprobe_prev_ypos = ypos;
}

static void dftrace_init(void)
{
	const char *ram_fill = getenv("DFTRACE_RAM_FILL");
	if (ram_fill != NULL) {
		unsigned address;
		unsigned fill = dftrace_env_u("DFTRACE_RAM_FILL");
		if (fill > 0xffu) {
			fprintf(stderr, "voidstrike65 trace: RAM fill exceeds one byte\n");
			exit(2);
		}
		for (address = 0x8000u; address < 0xa000u; ++address)
			MEMORY_mem[address] = (UBYTE) fill;
	}
	dftrace_limit = dftrace_env_u("DFTRACE_FRAMES");
    dftrace_active_limit = getenv("DFTRACE_ACTIVE_FRAMES") == NULL ? 0u :
        dftrace_env_u("DFTRACE_ACTIVE_FRAMES");
	dftrace_fire_delay = dftrace_env_u("DFTRACE_FIRE_DELAY");
	dftrace_contact_lens_clock = getenv("DFTRACE_CONTACT_LENS_CLOCK") == NULL ? 0u :
		dftrace_env_u("DFTRACE_CONTACT_LENS_CLOCK");
	dftrace_hold_player_lives = getenv("DFTRACE_HOLD_PLAYER_LIVES") == NULL ? 0u :
		dftrace_env_u("DFTRACE_HOLD_PLAYER_LIVES");
	dftrace_contact_preamble_row = getenv("DFTRACE_CONTACT_PREAMBLE_ROW") == NULL ? 0u :
		dftrace_env_u("DFTRACE_CONTACT_PREAMBLE_ROW");
	dftrace_contact_preamble_until_boss = getenv("DFTRACE_CONTACT_PREAMBLE_UNTIL_BOSS") != NULL;
	dftrace_difficulty = dftrace_env_u("DFTRACE_DIFFICULTY");
	dftrace_frontend_delay = getenv("DFTRACE_FRONTEND_DELAY") == NULL ? 0u :
		dftrace_env_u("DFTRACE_FRONTEND_DELAY");
	dftrace_engine_screenshot_generation =
		getenv("DFTRACE_ENGINE_SCREENSHOT_GENERATION") == NULL ? 1u :
		dftrace_env_u("DFTRACE_ENGINE_SCREENSHOT_GENERATION");
	dftrace_engine_screenshot_limit =
		getenv("DFTRACE_ENGINE_SCREENSHOT_LIMIT") == NULL ? 150u :
		dftrace_env_u("DFTRACE_ENGINE_SCREENSHOT_LIMIT");
	if (dftrace_difficulty > 2) {
		fprintf(stderr, "voidstrike65 trace: invalid difficulty %u\n", dftrace_difficulty);
		exit(2);
	}
	dftrace_policy = getenv("DFTRACE_POLICY");
	dftrace_pmg_lab_screenshot = getenv("DFTRACE_PMG_LAB_SCREENSHOT");
	dftrace_session = getenv("DFTRACE_SESSION");
	dftrace_output = getenv("DFTRACE_OUTPUT");
	dftrace_interceptor_projectile_output = getenv("DFTRACE_INTERCEPTOR_PROJECTILE_OUTPUT");
	dftrace_interceptor_projectile_quiet = getenv("DFTRACE_INTERCEPTOR_PROJECTILE_QUIET") != NULL;
	dftrace_sector_clock_output = getenv("DFTRACE_SECTOR_CLOCK_OUTPUT");
	dftrace_light_output = getenv("DFTRACE_LIGHT_OUTPUT");
	if (dftrace_light_output != NULL) {
		unsigned slot;
		dftrace_light_base = dftrace_env_u("DFTRACE_LIGHT_BASE");
		/* The kernel's vector table base; the five entries are 3 B apart. */
		dftrace_light_vector[0] = dftrace_env_u("DFTRACE_LIGHT_VECTOR_BASE");
		for (slot = 1u; slot < DFTRACE_LIGHT_VECTORS; slot++)
			dftrace_light_vector[slot] = dftrace_light_vector[0] + slot * 3u;
		if (getenv("DFTRACE_LIGHT_CEILING") != NULL) {
			dftrace_light_ceiling = dftrace_env_u("DFTRACE_LIGHT_CEILING");
			dftrace_light_ceiling_value =
				dftrace_env_u("DFTRACE_LIGHT_CEILING_VALUE");
		}
	}
	dftrace_player_pairshot_output = getenv("DFTRACE_PLAYER_PAIRSHOT_OUTPUT");
	dftrace_first_writer_output = getenv("DFTRACE_FIRST_WRITER_OUTPUT");
	dftrace_first_writer_band = getenv("DFTRACE_FIRST_WRITER_BAND") != NULL;
	if (dftrace_policy == NULL || dftrace_session == NULL || dftrace_output == NULL) {
		fprintf(stderr, "voidstrike65 trace: missing string environment\n");
		exit(2);
	}
	if (dftrace_first_writer_output != NULL && *dftrace_first_writer_output != '\0') {
		dftrace_first_writer_file = fopen(dftrace_first_writer_output, "w");
		if (dftrace_first_writer_file == NULL) {
			perror("voidstrike65 first-writer trace");
			exit(2);
		}
		fputs("session,kind,frame,active_frame,host_frame,clock,vcount,cycle,address,old_value,new_value,writer_pc,x_register,y_register,logical_row,column,physical_row,ring_head,owner_mask,target_slot,enemy_state0,enemy_state1,enemy_x0,enemy_x1,enemy_y0,enemy_y1,entity_active_mask,entity_x,entity_y,effect_active_mask,player_projectiles,enemy_projectiles,sector_state,ring_flags,gameplay_frame,origin_frame,origin_clock,origin_vcount,origin_cycle\n",
			dftrace_first_writer_file);
		memcpy(dftrace_first_writer_shadow, MEMORY_mem,
			sizeof(dftrace_first_writer_shadow));
	}
	dftrace_frames = (DFTraceFrame *) calloc(dftrace_limit, sizeof(*dftrace_frames));
	if (dftrace_frames == NULL) {
		fprintf(stderr, "voidstrike65 trace: allocation failed\n");
		exit(2);
	}
#define DFTRACE_ADDRESS(field, env) field = dftrace_env_u(env)
	DFTRACE_ADDRESS(dftrace_pc_active, "DFTRACE_PC_ACTIVE");
	DFTRACE_ADDRESS(dftrace_pc_end, "DFTRACE_PC_END");
	DFTRACE_ADDRESS(dftrace_pc_player_shot_sound, "DFTRACE_PC_PLAYER_SHOT_SOUND");
	DFTRACE_ADDRESS(dftrace_pc_update_sound, "DFTRACE_PC_UPDATE_SOUND");
	{
		unsigned profile_index;
		char profile_environment[32];
		for (profile_index = 0; profile_index < DFTRACE_PROFILE_COUNT; ++profile_index) {
			snprintf(profile_environment, sizeof(profile_environment),
				"DFTRACE_PC_PROFILE%u", profile_index);
			dftrace_pc_profile[profile_index] = dftrace_env_u(profile_environment);
		}
	}
	DFTRACE_ADDRESS(dftrace_pc_dli_end, "DFTRACE_PC_DLI_END");
	DFTRACE_ADDRESS(dftrace_pc_dli_hud_end, "DFTRACE_PC_DLI_HUD_END");
	DFTRACE_ADDRESS(dftrace_pc_compose_start, "DFTRACE_PC_COMPOSE_START");
	DFTRACE_ADDRESS(dftrace_pc_compose_end, "DFTRACE_PC_COMPOSE_END");
	DFTRACE_ADDRESS(dftrace_pc_pointer_start, "DFTRACE_PC_POINTER_START");
	DFTRACE_ADDRESS(dftrace_pc_pointer_end, "DFTRACE_PC_POINTER_END");
	DFTRACE_ADDRESS(dftrace_pc_publication_begin, "DFTRACE_PC_PUBLICATION_BEGIN");
	DFTRACE_ADDRESS(dftrace_pc_erase_slot, "DFTRACE_PC_ERASE_SLOT");
	DFTRACE_ADDRESS(dftrace_pc_projectile_restore, "DFTRACE_PC_PROJECTILE_RESTORE");
	DFTRACE_ADDRESS(dftrace_pc_projectile_update_start, "DFTRACE_PC_PROJECTILE_UPDATE_START");
	DFTRACE_ADDRESS(dftrace_pc_interceptor_update_start, "DFTRACE_PC_INTERCEPTOR_UPDATE_START");
	DFTRACE_ADDRESS(dftrace_pc_render_slot, "DFTRACE_PC_RENDER_SLOT");
	DFTRACE_ADDRESS(dftrace_pc_render_end, "DFTRACE_PC_RENDER_END");
	DFTRACE_ADDRESS(dftrace_pc_claim_projectile, "DFTRACE_PC_CLAIM_PROJECTILE");
	DFTRACE_ADDRESS(dftrace_pc_entity_erase_start, "DFTRACE_PC_ENTITY_ERASE_START");
	DFTRACE_ADDRESS(dftrace_pc_effect_update_end, "DFTRACE_PC_EFFECT_UPDATE_END");
	DFTRACE_ADDRESS(dftrace_pc_pickup_update_end, "DFTRACE_PC_PICKUP_UPDATE_END");
	DFTRACE_ADDRESS(dftrace_pc_frontend_poll, "DFTRACE_PC_FRONTEND_POLL");
	DFTRACE_ADDRESS(dftrace_pc_dli, "DFTRACE_PC_DLI");
	dftrace_boss_flag = dftrace_env_optional("DFTRACE_BOSS_FLAG");
	dftrace_boss_phase = dftrace_env_optional("DFTRACE_BOSS_PHASE");
	dftrace_pc_boss_dli = dftrace_env_optional("DFTRACE_PC_BOSS_DLI");
	dftrace_pc_boss_enter = dftrace_env_optional("DFTRACE_PC_BOSS_ENTER");
	dftrace_pc_boss_pal_dli = dftrace_env_optional("DFTRACE_PC_BOSS_PAL_DLI");
	dftrace_pc_boss_pal_landed = dftrace_env_optional("DFTRACE_PC_BOSS_PAL_LANDED");
	dftrace_pc_main_loop = dftrace_env_optional("DFTRACE_PC_MAIN_LOOP");
	dftrace_laser_state = dftrace_env_optional("DFTRACE_LASER_STATE");
	dftrace_laser_hpos = dftrace_env_optional("DFTRACE_LASER_HPOS");
	dftrace_pc_laser_damage = dftrace_env_optional("DFTRACE_PC_LASER_DAMAGE");
	dftrace_pc_hull_maps_built = dftrace_env_optional("DFTRACE_PC_HULL_MAPS_BUILT");
	dftrace_pc_draw_hull_row = dftrace_env_optional("DFTRACE_PC_DRAW_HULL_ROW");
	dftrace_pc_boss_head = dftrace_env_optional("DFTRACE_PC_BOSS_HEAD");
	dftrace_pc_set_allied_hull_source = dftrace_env_optional("DFTRACE_PC_SET_ALLIED_HULL_SOURCE");
	dftrace_pc_set_enemy_hull_source = dftrace_env_optional("DFTRACE_PC_SET_ENEMY_HULL_SOURCE");
	dftrace_boss_path = getenv("DFTRACE_BOSS_PATH");
	dftrace_boss_shown_pos = dftrace_env_optional("DFTRACE_BOSS_SHOWN_POS");
	dftrace_boss_finale = dftrace_env_optional("DFTRACE_BOSS_FINALE");
	dftrace_lance_y = dftrace_env_optional("DFTRACE_LANCE_Y");
	dftrace_lance_shape = dftrace_env_optional("DFTRACE_LANCE_SHAPE");
	dftrace_lance_charge = dftrace_env_optional("DFTRACE_LANCE_CHARGE");
	dftrace_lance_beam = dftrace_env_optional("DFTRACE_LANCE_BEAM");
	dftrace_lance_ready = dftrace_env_optional("DFTRACE_LANCE_READY");
	dftrace_lance_module = dftrace_env_optional("DFTRACE_LANCE_MODULE");
	dftrace_lance_meter_lo = dftrace_env_optional("DFTRACE_LANCE_METER_LO");
	dftrace_lance_meter_hi = dftrace_env_optional("DFTRACE_LANCE_METER_HI");
	dftrace_lance_trig = dftrace_env_optional("DFTRACE_LANCE_TRIG");
	dftrace_lance_hollow = dftrace_env_optional("DFTRACE_LANCE_HOLLOW");
	if (getenv("DFTRACE_LANCE_JOURNAL") != NULL && *getenv("DFTRACE_LANCE_JOURNAL") != '\0') {
		dftrace_lance_journal = fopen(getenv("DFTRACE_LANCE_JOURNAL"), "w");
		if (dftrace_lance_journal == NULL) {
			fprintf(stderr, "voidstrike65 trace: cannot write the lance journal\n");
			exit(2);
		}
		fprintf(dftrace_lance_journal, "frame,meter,ready,in_up,in_fire,lance_trig,lance_module,"
			"charge,beam,x,y,hposp1,fire_gate,colpm0\n");
	}
	dftrace_fire_gate = dftrace_env_optional("DFTRACE_FIRE_GATE");
	dftrace_boss_armour_left = dftrace_env_optional("DFTRACE_BOSS_ARMOUR_LEFT");
	dftrace_boss_hp = dftrace_env_optional("DFTRACE_BOSS_HP");
	dftrace_boss_kind = dftrace_env_optional("DFTRACE_BOSS_KIND");
	dftrace_boss_alive = dftrace_env_optional("DFTRACE_BOSS_ALIVE");
	dftrace_boss_exposed = dftrace_env_optional("DFTRACE_BOSS_EXPOSED");
	dftrace_boss_count = dftrace_env_optional("DFTRACE_BOSS_COUNT");
	dftrace_boss_module_table = dftrace_env_optional("DFTRACE_BOSS_MODULE_TABLE");
	dftrace_boss_column_map = dftrace_env_optional("DFTRACE_BOSS_COLUMN_MAP");
	dftrace_field_half = dftrace_env_optional("DFTRACE_FIELD_HALF");
	dftrace_field_from = dftrace_env_optional("DFTRACE_FIELD_FROM");
	dftrace_field_end = dftrace_env_optional("DFTRACE_FIELD_END");
	dftrace_field_row_cells = dftrace_env_optional("DFTRACE_FIELD_ROW_CELLS");
	dftrace_field_code = dftrace_env_optional("DFTRACE_FIELD_CODE");
	dftrace_boss_level_id = dftrace_env_optional("DFTRACE_BOSS_LEVEL_ID");
	dftrace_boss_motion_step = dftrace_env_optional("DFTRACE_BOSS_MOTION_STEP");
	dftrace_gravity_on = dftrace_env_optional("DFTRACE_GRAVITY_ON");
	if (dftrace_env_optional("DFTRACE_RAIL_REGION") != 0u) dftrace_rail_region = dftrace_env_optional("DFTRACE_RAIL_REGION");
	if (dftrace_env_optional("DFTRACE_FIELD_REGION") != 0u) dftrace_field_region = dftrace_env_optional("DFTRACE_FIELD_REGION");
	if (dftrace_env_optional("DFTRACE_GRAVITY_REGION") != 0u) dftrace_gravity_region = dftrace_env_optional("DFTRACE_GRAVITY_REGION");
	dftrace_gravity_column = dftrace_env_optional("DFTRACE_GRAVITY_COLUMN");
	dftrace_rail_state = dftrace_env_optional("DFTRACE_RAIL_STATE");
	dftrace_rail_scratch = dftrace_env_optional("DFTRACE_RAIL_SCRATCH");
	dftrace_bay_l_cell = dftrace_env_optional("DFTRACE_BAY_L_CELL");
	dftrace_bay_r_cell = dftrace_env_optional("DFTRACE_BAY_R_CELL");
	dftrace_bay_doors_cell = dftrace_env_optional("DFTRACE_BAY_DOORS_CELL");
	dftrace_bay_l_column = dftrace_env_optional("DFTRACE_BAY_L_COLUMN");
	dftrace_bay_r_column = dftrace_env_optional("DFTRACE_BAY_R_COLUMN");
	dftrace_boss_stop_y = dftrace_env_optional("DFTRACE_BOSS_STOP_Y");
	dftrace_bay_plane_cannon = dftrace_env_optional("DFTRACE_BAY_PLANE_CANNON");
	dftrace_bay_plane_armour = dftrace_env_optional("DFTRACE_BAY_PLANE_ARMOUR");
	dftrace_b2_missile = dftrace_env_optional("DFTRACE_B2_MISSILE");
	dftrace_rail_jamb_map = dftrace_env_optional("DFTRACE_RAIL_JAMB_MAP");
	dftrace_director_sector = dftrace_env_optional("DFTRACE_DIRECTOR_SECTOR");
	dftrace_sector_row = dftrace_env_optional("DFTRACE_SECTOR_ROW");
	dftrace_light_state_base = dftrace_env_optional("DFTRACE_LIGHT_STATE");
	dftrace_light_archetype_base = dftrace_env_optional("DFTRACE_LIGHT_ARCHETYPE");
	dftrace_pokes = getenv("DFTRACE_POKES");
	DFTRACE_ADDRESS(dftrace_pc_world, "DFTRACE_PC_WORLD");
	DFTRACE_ADDRESS(dftrace_pc_near, "DFTRACE_PC_NEAR");
	DFTRACE_ADDRESS(dftrace_pc_far_erase, "DFTRACE_PC_FAR_ERASE");
	DFTRACE_ADDRESS(dftrace_pc_far_step, "DFTRACE_PC_FAR_STEP");
	DFTRACE_ADDRESS(dftrace_pc_hull, "DFTRACE_PC_HULL");
	DFTRACE_ADDRESS(dftrace_pc_broadside, "DFTRACE_PC_BROADSIDE");
	DFTRACE_ADDRESS(dftrace_pc_fighter_explosion, "DFTRACE_PC_FIGHTER_EXPLOSION");
	DFTRACE_ADDRESS(dftrace_pc_capital_explosion, "DFTRACE_PC_CAPITAL_EXPLOSION");
	DFTRACE_ADDRESS(dftrace_pc_music_tick, "DFTRACE_PC_MUSIC_TICK");
	DFTRACE_ADDRESS(dftrace_pc_entity_spawn, "DFTRACE_PC_ENTITY_SPAWN");
	DFTRACE_ADDRESS(dftrace_pc_entity_contact, "DFTRACE_PC_ENTITY_CONTACT");
	DFTRACE_ADDRESS(dftrace_pc_entity_despawn, "DFTRACE_PC_ENTITY_DESPAWN");
	DFTRACE_ADDRESS(dftrace_pc_entity_shot, "DFTRACE_PC_ENTITY_SHOT");
	DFTRACE_ADDRESS(dftrace_pc_effect_spawn, "DFTRACE_PC_EFFECT_SPAWN");
	DFTRACE_ADDRESS(dftrace_pc_effect_erase, "DFTRACE_PC_EFFECT_ERASE");
	DFTRACE_ADDRESS(dftrace_pc_effect_update, "DFTRACE_PC_EFFECT_UPDATE");
	DFTRACE_ADDRESS(dftrace_pc_effect_render, "DFTRACE_PC_EFFECT_RENDER");
	DFTRACE_ADDRESS(dftrace_pc_interceptor_breakup_request,
		"DFTRACE_PC_INTERCEPTOR_BREAKUP_REQUEST");
	DFTRACE_ADDRESS(dftrace_pc_interceptor_breakup_spawn, "DFTRACE_PC_INTERCEPTOR_BREAKUP_SPAWN");
	DFTRACE_ADDRESS(dftrace_pc_emitter_cleanup, "DFTRACE_PC_EMITTER_CLEANUP");
	DFTRACE_ADDRESS(dftrace_pc_emitter_cleanup_end, "DFTRACE_PC_EMITTER_CLEANUP_END");
	DFTRACE_ADDRESS(dftrace_pc_pickup_qualified_kill, "DFTRACE_PC_PICKUP_QUALIFIED_KILL");
	DFTRACE_ADDRESS(dftrace_pc_pickup_collect, "DFTRACE_PC_PICKUP_COLLECT");
	DFTRACE_ADDRESS(dftrace_pc_director_world, "DFTRACE_PC_DIRECTOR_WORLD");
	DFTRACE_ADDRESS(dftrace_pc_director_request, "DFTRACE_PC_DIRECTOR_REQUEST");
	DFTRACE_ADDRESS(dftrace_pc_director_event, "DFTRACE_PC_DIRECTOR_EVENT");
	DFTRACE_ADDRESS(dftrace_pc_entity_erase, "DFTRACE_PC_ENTITY_ERASE");
	DFTRACE_ADDRESS(dftrace_pc_after_entity_erase, "DFTRACE_PC_AFTER_ENTITY_ERASE");
	DFTRACE_ADDRESS(dftrace_pc_entity_draw, "DFTRACE_PC_ENTITY_DRAW");
	DFTRACE_ADDRESS(dftrace_pc_player_erase, "DFTRACE_PC_PLAYER_ERASE");
	DFTRACE_ADDRESS(dftrace_pc_player_draw, "DFTRACE_PC_PLAYER_DRAW");
	DFTRACE_ADDRESS(dftrace_pc_engine_update, "DFTRACE_PC_ENGINE_UPDATE");
	DFTRACE_ADDRESS(dftrace_pc_engine_copy, "DFTRACE_PC_ENGINE_COPY");
	DFTRACE_ADDRESS(dftrace_pc_capital_collision, "DFTRACE_PC_CAPITAL_COLLISION");
	DFTRACE_ADDRESS(dftrace_pc_capital_player_damage, "DFTRACE_PC_CAPITAL_PLAYER_DAMAGE");
	DFTRACE_ADDRESS(dftrace_pc_capital_player_aabb_hit,
		"DFTRACE_PC_CAPITAL_PLAYER_AABB_HIT");
	DFTRACE_ADDRESS(dftrace_pc_capital_player_aabb_miss,
		"DFTRACE_PC_CAPITAL_PLAYER_AABB_MISS");
	DFTRACE_ADDRESS(dftrace_pc_broad_erase_begin, "DFTRACE_PC_BROAD_ERASE_BEGIN");
	DFTRACE_ADDRESS(dftrace_pc_broad_erase_restored, "DFTRACE_PC_BROAD_ERASE_RESTORED");
	DFTRACE_ADDRESS(dftrace_pc_broad_erase_end, "DFTRACE_PC_BROAD_ERASE_END");
	DFTRACE_ADDRESS(dftrace_pc_broad_draw_begin, "DFTRACE_PC_BROAD_DRAW_BEGIN");
	DFTRACE_ADDRESS(dftrace_pc_broad_backing_captured, "DFTRACE_PC_BROAD_BACKING_CAPTURED");
	DFTRACE_ADDRESS(dftrace_pc_broad_draw_end, "DFTRACE_PC_BROAD_DRAW_END");
	DFTRACE_ADDRESS(dftrace_pc_broad_impact, "DFTRACE_PC_BROAD_IMPACT");
	DFTRACE_ADDRESS(dftrace_pc_gameplay_init, "DFTRACE_PC_GAMEPLAY_INIT");
	DFTRACE_ADDRESS(dftrace_pc_rotate_start, "DFTRACE_PC_ROTATE_START");
	DFTRACE_ADDRESS(dftrace_pc_rotate_end, "DFTRACE_PC_ROTATE_END");
	DFTRACE_ADDRESS(dftrace_pc_near_erase, "DFTRACE_PC_NEAR_ERASE");
	DFTRACE_ADDRESS(dftrace_pc_near_render, "DFTRACE_PC_NEAR_RENDER");
	dftrace_pc_dlist_publish = dftrace_pc_dli;
	DFTRACE_ADDRESS(dftrace_dli_phase, "DFTRACE_DLI_PHASE");
	DFTRACE_ADDRESS(dftrace_player_x, "DFTRACE_PLAYER_X");
	DFTRACE_ADDRESS(dftrace_player_y, "DFTRACE_PLAYER_Y");
	DFTRACE_ADDRESS(dftrace_projectile_active, "DFTRACE_PROJECTILE_ACTIVE");
	DFTRACE_ADDRESS(dftrace_projectile_rendered, "DFTRACE_PROJECTILE_RENDERED");
	DFTRACE_ADDRESS(dftrace_projectile_screen_lo, "DFTRACE_PROJECTILE_SCREEN_LO");
	DFTRACE_ADDRESS(dftrace_projectile_screen_hi, "DFTRACE_PROJECTILE_SCREEN_HI");
	DFTRACE_ADDRESS(dftrace_projectile_backing_top, "DFTRACE_PROJECTILE_BACKING_TOP");
	DFTRACE_ADDRESS(dftrace_broad_state, "DFTRACE_BROAD_STATE");
	DFTRACE_ADDRESS(dftrace_broad_schedule_timer, "DFTRACE_BROAD_SCHEDULE_TIMER");
	DFTRACE_ADDRESS(dftrace_broad_schedule_index, "DFTRACE_BROAD_SCHEDULE_INDEX");
	DFTRACE_ADDRESS(dftrace_broad_visible_scrolls, "DFTRACE_BROAD_VISIBLE_SCROLLS");
	DFTRACE_ADDRESS(dftrace_broad_turret_fired, "DFTRACE_BROAD_TURRET_FIRED");
	DFTRACE_ADDRESS(dftrace_corridor_phase, "DFTRACE_CORRIDOR_PHASE");
	DFTRACE_ADDRESS(dftrace_corridor_phase_hi, "DFTRACE_CORRIDOR_PHASE_HI");
	DFTRACE_ADDRESS(dftrace_loader_repeat_value, "DFTRACE_LOADER_REPEAT_VALUE");
	DFTRACE_ADDRESS(dftrace_capital_drain_rows, "DFTRACE_CAPITAL_DRAIN_ROWS");
	DFTRACE_ADDRESS(dftrace_far_active, "DFTRACE_FAR_ACTIVE");
	DFTRACE_ADDRESS(dftrace_enemy_active, "DFTRACE_ENEMY_ACTIVE");
	DFTRACE_ADDRESS(dftrace_enemy_x, "DFTRACE_ENEMY_X");
	DFTRACE_ADDRESS(dftrace_enemy_member_state, "DFTRACE_ENEMY_MEMBER_STATE");
	DFTRACE_ADDRESS(dftrace_enemy_hp, "DFTRACE_ENEMY_HP");
	DFTRACE_ADDRESS(dftrace_enemy_live_count, "DFTRACE_ENEMY_LIVE_COUNT");
	DFTRACE_ADDRESS(dftrace_fighter_explosion_timer, "DFTRACE_FIGHTER_EXPLOSION_TIMER");
	DFTRACE_ADDRESS(dftrace_capital_explosion_timer, "DFTRACE_CAPITAL_EXPLOSION_TIMER");
	DFTRACE_ADDRESS(dftrace_music_active, "DFTRACE_MUSIC_ACTIVE");
	DFTRACE_ADDRESS(dftrace_fire_timer, "DFTRACE_FIRE_TIMER");
	DFTRACE_ADDRESS(dftrace_player_burst_state, "DFTRACE_PLAYER_BURST_STATE");
	DFTRACE_ADDRESS(dftrace_hit_timer, "DFTRACE_HIT_TIMER");
	DFTRACE_ADDRESS(dftrace_capital_sound_timer, "DFTRACE_CAPITAL_SOUND_TIMER");
	DFTRACE_ADDRESS(dftrace_sound_enabled, "DFTRACE_SOUND_ENABLED");
	DFTRACE_ADDRESS(dftrace_player_lifecycle, "DFTRACE_PLAYER_LIFECYCLE");
	DFTRACE_ADDRESS(dftrace_sector_state, "DFTRACE_SECTOR_STATE");
	DFTRACE_ADDRESS(dftrace_game_state, "DFTRACE_GAME_STATE");
	DFTRACE_ADDRESS(dftrace_frontend_selection, "DFTRACE_FRONTEND_SELECTION");
	DFTRACE_ADDRESS(dftrace_frontend_input_armed, "DFTRACE_FRONTEND_INPUT_ARMED");
	DFTRACE_ADDRESS(dftrace_difficulty_setting, "DFTRACE_DIFFICULTY_SETTING");
	DFTRACE_ADDRESS(dftrace_gameplay_frame, "DFTRACE_GAMEPLAY_FRAME");
	DFTRACE_ADDRESS(dftrace_active_gameplay_frame_lo, "DFTRACE_ACTIVE_GAMEPLAY_FRAME_LO");
	DFTRACE_ADDRESS(dftrace_enemy_y, "DFTRACE_ENEMY_Y");
	DFTRACE_ADDRESS(dftrace_enemy_archetype, "DFTRACE_ENEMY_ARCHETYPE");
	DFTRACE_ADDRESS(dftrace_enemy_body_data, "DFTRACE_ENEMY_BODY_DATA");
	DFTRACE_ADDRESS(dftrace_enemy_frame_heights, "DFTRACE_ENEMY_FRAME_HEIGHTS");
	DFTRACE_ADDRESS(dftrace_heavy_look_flags, "DFTRACE_HEAVY_LOOK_FLAGS");
	DFTRACE_ADDRESS(dftrace_heavy_look_body, "DFTRACE_HEAVY_LOOK_BODY");
	DFTRACE_ADDRESS(dftrace_heavy_damage_stages, "DFTRACE_HEAVY_DAMAGE_STAGES");
	DFTRACE_ADDRESS(dftrace_heavy_damage_holes, "DFTRACE_HEAVY_DAMAGE_HOLES");
	DFTRACE_ADDRESS(dftrace_director_state, "DFTRACE_DIRECTOR_STATE");
	DFTRACE_ADDRESS(dftrace_muzzle_screen_hi, "DFTRACE_MUZZLE_SCREEN_HI");
	DFTRACE_ADDRESS(dftrace_muzzle_screen_lo, "DFTRACE_MUZZLE_SCREEN_LO");
	DFTRACE_ADDRESS(dftrace_muzzle_row_domain, "DFTRACE_MUZZLE_ROW_DOMAIN");
	DFTRACE_ADDRESS(dftrace_muzzle_visible_row, "DFTRACE_MUZZLE_VISIBLE_ROW");
	DFTRACE_ADDRESS(dftrace_broad_turret, "DFTRACE_BROAD_TURRET");
	DFTRACE_ADDRESS(dftrace_broad_row_lo, "DFTRACE_BROAD_ROW_LO");
	DFTRACE_ADDRESS(dftrace_broad_row_hi, "DFTRACE_BROAD_ROW_HI");
	DFTRACE_ADDRESS(dftrace_broad_flash_timer, "DFTRACE_BROAD_FLASH_TIMER");
	DFTRACE_ADDRESS(dftrace_playfield_broad_row, "DFTRACE_PLAYFIELD_BROAD_ROW");
	DFTRACE_ADDRESS(dftrace_broad_raster_top, "DFTRACE_BROAD_RASTER_TOP");
	DFTRACE_ADDRESS(dftrace_entity_active_count, "DFTRACE_ENTITY_ACTIVE_COUNT");
	DFTRACE_ADDRESS(dftrace_entity_x, "DFTRACE_ENTITY_X");
	DFTRACE_ADDRESS(dftrace_entity_y, "DFTRACE_ENTITY_Y");
	DFTRACE_ADDRESS(dftrace_entity_vx, "DFTRACE_ENTITY_VX");
	DFTRACE_ADDRESS(dftrace_entity_vy, "DFTRACE_ENTITY_VY");
	DFTRACE_ADDRESS(dftrace_entity_move_accumulator, "DFTRACE_ENTITY_MOVE_ACCUMULATOR");
	DFTRACE_ADDRESS(dftrace_entity_vertical_accumulator, "DFTRACE_ENTITY_VERTICAL_ACCUMULATOR");
	DFTRACE_ADDRESS(dftrace_entity_render_id, "DFTRACE_ENTITY_RENDER_ID");
	DFTRACE_ADDRESS(dftrace_entity_active_mask, "DFTRACE_ENTITY_ACTIVE_MASK");
	DFTRACE_ADDRESS(dftrace_entity_type, "DFTRACE_ENTITY_TYPE");
	DFTRACE_ADDRESS(dftrace_entity_state, "DFTRACE_ENTITY_STATE");
	DFTRACE_ADDRESS(dftrace_entity_hp, "DFTRACE_ENTITY_HP");
	DFTRACE_ADDRESS(dftrace_entity_timer, "DFTRACE_ENTITY_TIMER");
	DFTRACE_ADDRESS(dftrace_entity_owner, "DFTRACE_ENTITY_OWNER");
	DFTRACE_ADDRESS(dftrace_entity_drawn_mask, "DFTRACE_ENTITY_DRAWN_MASK");
	DFTRACE_ADDRESS(dftrace_entity_screen_lo, "DFTRACE_ENTITY_SCREEN_LO");
	DFTRACE_ADDRESS(dftrace_entity_screen_hi, "DFTRACE_ENTITY_SCREEN_HI");
	DFTRACE_ADDRESS(dftrace_entity_backing0, "DFTRACE_ENTITY_BACKING0");
	DFTRACE_ADDRESS(dftrace_entity_backing1, "DFTRACE_ENTITY_BACKING1");
	DFTRACE_ADDRESS(dftrace_entity_backing2, "DFTRACE_ENTITY_BACKING2");
	DFTRACE_ADDRESS(dftrace_entity_backing3, "DFTRACE_ENTITY_BACKING3");
	DFTRACE_ADDRESS(dftrace_playfield_row_lo, "DFTRACE_PLAYFIELD_ROW_LO");
	DFTRACE_ADDRESS(dftrace_playfield_row_hi, "DFTRACE_PLAYFIELD_ROW_HI");
	DFTRACE_ADDRESS(dftrace_score_lo, "DFTRACE_SCORE_LO");
	DFTRACE_ADDRESS(dftrace_score_hi, "DFTRACE_SCORE_HI");
	DFTRACE_ADDRESS(dftrace_score_top, "DFTRACE_SCORE_TOP");
	DFTRACE_ADDRESS(dftrace_effect_active_mask, "DFTRACE_EFFECT_ACTIVE_MASK");
	DFTRACE_ADDRESS(dftrace_effect_active_count, "DFTRACE_EFFECT_ACTIVE_COUNT");
	DFTRACE_ADDRESS(dftrace_projectile_x, "DFTRACE_PROJECTILE_X");
	DFTRACE_ADDRESS(dftrace_projectile_y, "DFTRACE_PROJECTILE_Y");
	DFTRACE_ADDRESS(dftrace_projectile_lifetime, "DFTRACE_PROJECTILE_LIFETIME");
	DFTRACE_ADDRESS(dftrace_effect_rendered_mask, "DFTRACE_EFFECT_RENDERED_MASK");
	DFTRACE_ADDRESS(dftrace_effect_y, "DFTRACE_EFFECT_Y");
	DFTRACE_ADDRESS(dftrace_effect_screen_lo, "DFTRACE_EFFECT_SCREEN_LO");
	DFTRACE_ADDRESS(dftrace_effect_screen_hi, "DFTRACE_EFFECT_SCREEN_HI");
	DFTRACE_ADDRESS(dftrace_enemy_target_slot, "DFTRACE_ENEMY_TARGET_SLOT");
	DFTRACE_ADDRESS(dftrace_engine_timer, "DFTRACE_ENGINE_TIMER");
	DFTRACE_ADDRESS(dftrace_engine_phase, "DFTRACE_ENGINE_PHASE");
	DFTRACE_ADDRESS(dftrace_corridor_phase, "DFTRACE_CORRIDOR_PHASE");
	DFTRACE_ADDRESS(dftrace_ring_flags, "DFTRACE_RING_FLAGS");
	DFTRACE_ADDRESS(dftrace_active_dlist_lo, "DFTRACE_ACTIVE_DLIST_LO");
	DFTRACE_ADDRESS(dftrace_next_dlist_lo, "DFTRACE_NEXT_DLIST_LO");
	DFTRACE_ADDRESS(dftrace_near_row, "DFTRACE_NEAR_ROW");
	DFTRACE_ADDRESS(dftrace_near_column, "DFTRACE_NEAR_COLUMN");
	DFTRACE_ADDRESS(dftrace_near_screen_lo, "DFTRACE_NEAR_SCREEN_LO");
	DFTRACE_ADDRESS(dftrace_near_screen_hi, "DFTRACE_NEAR_SCREEN_HI");
	DFTRACE_ADDRESS(dftrace_dst_ptr, "DFTRACE_DST_PTR");
#undef DFTRACE_ADDRESS
	{
		const char *near_output = getenv("DFTRACE_NEAR_OUTPUT");
		if (near_output != NULL && *near_output != '\0') {
			dftrace_near_file = fopen(near_output, "w");
			if (dftrace_near_file == NULL) {
				perror("voidstrike65 near-star output");
				exit(2);
			}
			fputs("trace_frame,host_frame,gameplay_frame,scanline,cycle,clock,event,slot,pc,previous_pc,row,column,address,pointer,visible_row,physical_row,address_value,pointer_value,last_writer_pc,glyph_row0,chbase,colpf0,colpf1,sector_state,ring_flags,visible_near_cells,orphan_near_cells,first_orphan_address,first_orphan_writer_pc\n", dftrace_near_file);
		}
	}
	dfdebris_path = getenv("DFDEBRIS_ROW_OUTPUT");
	dfgate_path = getenv("DFDEBRIS_GATE_OUTPUT");
	if (getenv("DFDEBRIS_PC_ERASE") != NULL)
		dfgate_pc_erase = dftrace_env_u("DFDEBRIS_PC_ERASE");
	if (getenv("DFDEBRIS_PC_RENDER") != NULL)
		dfgate_pc_render = dftrace_env_u("DFDEBRIS_PC_RENDER");
	if (getenv("DFTRACE_PLAYFIELD_PREBUILD_PENDING") != NULL)
		dfgate_prebuild_address = dftrace_env_u("DFTRACE_PLAYFIELD_PREBUILD_PENDING");
	dfspread_path = getenv("DFSPREAD_PROBE_OUTPUT");
	dfprobe_path = getenv("DFPICKUP_PROBE_OUTPUT");
	if (getenv("DFPICKUP_PROBE_FRAMES") != NULL)
		dfprobe_limit = (unsigned) strtoul(getenv("DFPICKUP_PROBE_FRAMES"), NULL, 10);
	if (getenv("DFPICKUP_PROBE_PER_TYPE") != NULL)
		dfprobe_type_limit = (unsigned) strtoul(getenv("DFPICKUP_PROBE_PER_TYPE"), NULL, 10);
	dftrace_pickup_screenshot = getenv("DFTRACE_PICKUP_SCREENSHOT");
	dftrace_pickup_sequence_prefix = getenv("DFTRACE_PICKUP_SEQUENCE_PREFIX");
	dftrace_pickup_traversal_prefix = getenv("DFTRACE_PICKUP_TRAVERSAL_PREFIX");
	dftrace_pickup_contact_prefix = getenv("DFTRACE_PICKUP_CONTACT_PREFIX");
	dftrace_muzzle_screenshot_prefix = getenv("DFTRACE_MUZZLE_SCREENSHOT_PREFIX");
	dftrace_capital_contact_prefix = getenv("DFTRACE_CAPITAL_CONTACT_PREFIX");
	if (dftrace_capital_contact_prefix != NULL && *dftrace_capital_contact_prefix != '\0') {
		dftrace_capital_contact_owner = dftrace_env_u("DFTRACE_CAPITAL_CONTACT_OWNER");
		dftrace_capital_contact_mode = dftrace_env_u("DFTRACE_CAPITAL_CONTACT_MODE");
		if (getenv("DFTRACE_CAPITAL_CONTACT_LIMIT") != NULL)
			dftrace_capital_contact_limit = dftrace_env_u("DFTRACE_CAPITAL_CONTACT_LIMIT");
		if (dftrace_capital_contact_owner > 1u || dftrace_capital_contact_mode > 3u) {
			fprintf(stderr, "voidstrike65 trace: invalid capital contact owner %u\n",
				dftrace_capital_contact_owner);
			exit(2);
		}
	}
	dftrace_rapid_screenshot = getenv("DFTRACE_RAPID_SCREENSHOT");
	dftrace_spread_screenshot = getenv("DFTRACE_SPREAD_SCREENSHOT");
	dftrace_pause_test_enabled = getenv("DFTRACE_PAUSE_TEST") != NULL;
	dftrace_light_dodge = getenv("DFTRACE_LIGHT_DODGE") != NULL;
	dftrace_engine_screenshot_prefix = getenv("DFTRACE_ENGINE_SCREENSHOT_PREFIX");
	{
		unsigned index;
		for (index = 0u; index < DFTRACE_PLAYER_PROJECTILE_SLOT_COUNT; ++index) {
			dftrace_player_pairshot_allocation_frame[index] = 0xffffffffu;
			dftrace_player_pairshot_release_frame[index] = 0xffffffffu;
		}
		for (index = 0u; index < DFTRACE_INTERCEPTOR_SLOT_COUNT; ++index) {
			unsigned slot = index + DFTRACE_INTERCEPTOR_SLOT_BASE;
			dftrace_interceptor_observed_active[index] =
				MEMORY_mem[dftrace_projectile_active + slot];
			dftrace_interceptor_watched_address[index] =
				MEMORY_mem[dftrace_projectile_screen_lo + slot] |
				((unsigned) MEMORY_mem[dftrace_projectile_screen_hi + slot] << 8);
			dftrace_interceptor_watched_value[index] =
				MEMORY_mem[dftrace_interceptor_watched_address[index]];
		}
	}
	{
		const char *compositor_output = getenv("DFTRACE_BROAD_COMPOSITOR_OUTPUT");
		if (compositor_output != NULL && *compositor_output != '\0') {
			dftrace_broad_compositor_file = fopen(compositor_output, "w");
			if (dftrace_broad_compositor_file == NULL) {
				perror("voidstrike65 broadside compositor output");
				exit(2);
			}
		}
	}
	dftrace_initialised = 1;
}

/* Optional instruction-boundary fence audit. Host-only; no guest writes.
 * VBI counts physical scanline-248 boundaries, even with OS VBI disabled. */
static FILE *dffence_file;
static unsigned dffence_wait, dffence_loop, dffence_leave, dffence_return;
static unsigned dffence_host = 0xffffffffu, dffence_vbi = 0xffffffffu;
static unsigned dffence_state = 0xffffffffu, dffence_previous_pc;
static unsigned dffence_iterations, dffence_leave_iterations, dffence_selected;
static unsigned dffence_old_top, dffence_old_bottom;
static int dffence_waiting;
static int dffence_drawing;
static unsigned dffence_draw_depth;
static UBYTE dffence_pmg_before[0x500];

static void dffence_draw_end(unsigned pc)
{
	unsigned addresses[6] = {0}, i, address, inside = 0u, backing = 0u, pmg = 0u;
	unsigned base = MEMORY_mem[dftrace_entity_render_id + 1u], cells = 0u;
	dftrace_pickup_addresses(addresses);
	for (i = 0u; i < 6u; ++i) {
		if (!dftrace_pickup_screen_address_valid(addresses[i])) continue;
		++cells;
		if (MEMORY_mem[addresses[i]] == ((base + i) & 0xffu)) ++inside;
		if ((dftrace_pickup_backing(i) & 0x7fu) >= 120u &&
			(dftrace_pickup_backing(i) & 0x7fu) <= 125u) ++backing;
	}
	for (address = 0u; address < 0x500u; ++address)
		if (dffence_pmg_before[address] != MEMORY_mem[0x3b00u + address]) ++pmg;
	fprintf(dffence_file, "{\"event\":\"draw_audit\",\"host_frame\":%u,"
		"\"trace_index\":%u,\"pc\":%u,\"scanline\":%d,\"clock\":%llu,"
		"\"cells\":%u,\"matching_cells\":%u,\"orphan_glyphs\":%u,"
		"\"backing_contamination\":%u,\"additional_pmg_scanlines\":%u}\n",
		(unsigned) Atari800_nframes, dftrace_count, pc, ANTIC_ypos,
		(unsigned long long) dftrace_clock(), cells, inside,
		dftrace_pickup_glyph_cells() - inside, backing, pmg);
}

static void dffence_event(const char *event, unsigned pc)
{
	unsigned state = MEMORY_mem[dftrace_entity_state + 1u];
	unsigned y = MEMORY_mem[dftrace_entity_y + 1u];
	fprintf(dffence_file, "{\"event\":\"%s\",\"host_frame\":%u,\"clock\":%llu,"
		"\"vbi_counter\":%u,\"scanline\":%d,\"vcount\":%u,\"cycle\":%d,"
		"\"gameplay_counter\":%u,\"trace_index\":%u,\"pc\":%u,\"previous_pc\":%u,"
		"\"fence\":%u,\"source\":\"%s\",\"pickup_state\":%u,\"pickup_y\":%u,"
		"\"pending_timer\":%u,\"previous_top\":%u,\"previous_bottom\":%u,"
		"\"current_top\":%u,\"current_bottom\":%u,\"drawn\":%u,"
		"\"wait_iterations\":%u,\"leave_iterations\":%u}\n",
		event, (unsigned) Atari800_nframes, (unsigned long long) dftrace_clock(),
		dffence_vbi, ANTIC_ypos, (unsigned) ANTIC_GetByte(0xd40bu, TRUE), ANTIC_XPOS,
		MEMORY_mem[dftrace_gameplay_frame], dftrace_count, pc, dffence_previous_pc,
		dffence_selected, state == 0u ? "INACTIVE" : state == 1u ? "PENDING" : "ACTIVE",
		state, y, MEMORY_mem[dftrace_entity_timer + 1u], dffence_old_top,
		dffence_old_bottom, y, y + 16u, MEMORY_mem[dftrace_entity_drawn_mask + 1u],
		dffence_iterations, dffence_leave_iterations);
}

/* DFTITLE_OUTPUT enables the title observer. With DFTITLE_STORE, emit JSONL:
 * arming status, then the interval from DFTITLE_FROM to the instruction after
 * STA abs, including ANTIC state on both sides of the store. Manual two-PC
 * timing with DFTITLE_FROM and DFTITLE_TO still appends three-column CSV. */
static FILE *dftitle_file;
static unsigned dftitle_from_pc, dftitle_to_pc, dftitle_from_host;
static unsigned dftitle_store_pc, dftitle_store_a, dftitle_dma_before;
static int dftitle_store_seen;
static int dftitle_armed = -1;

static void dftitle_observe(unsigned pc, unsigned a_register)
{
	unsigned host;
	if (dftitle_armed < 0) {
		dftitle_armed = getenv("DFTITLE_OUTPUT") != NULL;
		if (!dftitle_armed) return;
		dftitle_file = fopen(getenv("DFTITLE_OUTPUT"), "a");
		if (dftitle_file == NULL) { perror("title timing"); exit(2); }
		dftitle_from_pc = dftrace_env_u("DFTITLE_FROM");
		dftitle_from_host = 0xffffffffu;
		if (getenv("DFTITLE_STORE") != NULL) {
			dftitle_store_pc = dftrace_env_u("DFTITLE_STORE");
			dftitle_to_pc = dftitle_store_pc + 3u; /* length of STA abs */
			fputs("{\"event\":\"armed\",\"armed\":true}\n", dftitle_file);
			fflush(dftitle_file);
		}
		else dftitle_to_pc = dftrace_env_u("DFTITLE_TO");
	}
	if (!dftitle_armed) return;
	host = (unsigned) Atari800_nframes;
	if (pc == dftitle_from_pc && (dftitle_store_pc == 0u || dftrace_active)) {
		dftitle_from_host = host;
		dftitle_store_seen = 0;
	}
	if (dftitle_from_host != 0xffffffffu && dftitle_store_pc != 0u && pc == dftitle_store_pc) {
		dftitle_store_a = a_register;
		dftitle_dma_before = ANTIC_DMACTL;
		dftitle_store_seen = 1;
	}
	if (pc == dftitle_to_pc && dftitle_from_host != 0xffffffffu) {
		if (dftitle_store_pc == 0u) {
			fprintf(dftitle_file, "%u,%u,%u\n", dftitle_from_host, host, host - dftitle_from_host);
		}
		else if (dftitle_store_seen) {
			fprintf(dftitle_file, "{\"event\":\"display_on\",\"from_host\":%u,\"to_host\":%u,"
				"\"host_frames\":%u,\"a\":%u,\"dmactl_before\":%u,\"dmactl\":%u,"
				"\"dlist\":%u,\"colbk\":%u}\n", dftitle_from_host, host, host - dftitle_from_host,
				dftitle_store_a, dftitle_dma_before, (unsigned) ANTIC_DMACTL,
				(unsigned) ANTIC_dlist, (unsigned) GTIA_COLBK);
		}
		fflush(dftitle_file);
		dftitle_from_host = 0xffffffffu;
	}
}

/* S5-3: DFTRACE_SHOT_PREFIX=<path> DFTRACE_SHOT_HOSTS=<n>[,<n>...] saves the
 * finished picture of each listed host frame (at the vertical blank, line 248)
 * as <path>-host<n>.png - the boss loading screen and the band for a review,
 * which the trace's gameplay-frame screenshots never see. Opt-in, debug runs. */
static void dfshot_observe(void)
{
	static unsigned last = 0xffffffffu;
	static int configured;
	static const char *prefix, *shot_hosts;
	const char *list;
	unsigned host = (unsigned) Atari800_nframes;
	char name[1024];
	if (!configured) {
		prefix = getenv("DFTRACE_SHOT_PREFIX");
		shot_hosts = getenv("DFTRACE_SHOT_HOSTS");
		configured = 1;
	}
	list = shot_hosts;
	if (prefix == NULL || list == NULL || ANTIC_ypos < 248 || host == last)
		return;
	while (*list != '\0') {
		if ((unsigned) strtoul(list, NULL, 10) == host) {
			last = host;
			snprintf(name, sizeof(name), "%s-host%u.png", prefix, host);
			if (!dftrace_save_screenshot(name, 0)) { perror("shot"); exit(2); }
			return;
		}
		while (*list != '\0' && *list != ',') ++list;
		if (*list == ',') ++list;
	}
}

/* VS65-43 (docs/gfx/critic/CRITIC.md): the graphics critic's capture, opt-in.
 * DFCRITIC_OUTPUT=<file> appends one line per host frame, written at its
 * vertical blank (line 248, the picture finished): the host frame, a mask of
 * the DFCRITIC_PCS (up to 16 comma-separated PCs) executed since the previous
 * line, and the bytes at the DFCRITIC_PEEKS (up to 16 addresses). With
 * DFCRITIC_SHOT_PREFIX the same blank also saves <prefix>-<host>.png for every
 * host frame from DFCRITIC_SHOT_FROM to DFCRITIC_SHOT_TO. Host-side only: no
 * emulated byte, register or input is touched. */
static FILE *dfcritic_file;
static int dfcritic_armed = -1;
static unsigned dfcritic_pcs[16], dfcritic_pc_count;
static unsigned dfcritic_peeks[16], dfcritic_peek_count;
static unsigned dfcritic_mask, dfcritic_last = 0xffffffffu;
static unsigned dfcritic_shot_from, dfcritic_shot_to;
static const char *dfcritic_shot_prefix;

static unsigned dfcritic_list(const char *name, unsigned *out)
{
	const char *list = getenv(name);
	char *end;
	unsigned count = 0u;
	while (list != NULL && *list != '\0' && count < 16u) {
		out[count++] = (unsigned) strtoul(list, &end, 0) & 0xffffu;
		if (end == list || (*end != ',' && *end != '\0')) {
			fprintf(stderr, "voidstrike65 trace: bad %s\n", name);
			exit(2);
		}
		list = *end == ',' ? end + 1 : end;
	}
	return count;
}

static void dfcritic_observe(unsigned pc)
{
	unsigned host, i;
	char name[1024];
	if (dfcritic_armed < 0) {
		dfcritic_armed = getenv("DFCRITIC_OUTPUT") != NULL;
		if (!dfcritic_armed) return;
		dfcritic_file = fopen(getenv("DFCRITIC_OUTPUT"), "w");
		if (dfcritic_file == NULL) { perror("critic log"); exit(2); }
		dfcritic_pc_count = dfcritic_list("DFCRITIC_PCS", dfcritic_pcs);
		dfcritic_peek_count = dfcritic_list("DFCRITIC_PEEKS", dfcritic_peeks);
		dfcritic_shot_prefix = getenv("DFCRITIC_SHOT_PREFIX");
		if (dfcritic_shot_prefix != NULL) {
			dfcritic_shot_from = dftrace_env_u("DFCRITIC_SHOT_FROM");
			dfcritic_shot_to = dftrace_env_u("DFCRITIC_SHOT_TO");
		}
	}
	if (!dfcritic_armed) return;
	for (i = 0u; i < dfcritic_pc_count; ++i)
		if (pc == dfcritic_pcs[i]) dfcritic_mask |= 1u << i;
	host = (unsigned) Atari800_nframes;
	if (ANTIC_ypos < 248 || host == dfcritic_last) return;
	dfcritic_last = host;
	fprintf(dfcritic_file, "%u,%u", host, dfcritic_mask);
	for (i = 0u; i < dfcritic_peek_count; ++i)
		fprintf(dfcritic_file, ",%u", MEMORY_mem[dfcritic_peeks[i]]);
	fputc('\n', dfcritic_file);
	fflush(dfcritic_file);
	dfcritic_mask = 0u;
	if (dfcritic_shot_prefix != NULL && host >= dfcritic_shot_from && host <= dfcritic_shot_to) {
		snprintf(name, sizeof(name), "%s-%05u.png", dfcritic_shot_prefix, host);
		if (!dftrace_save_screenshot(name, 0)) { perror("critic shot"); exit(2); }
	}
}

static void dffence_observe(unsigned pc, unsigned x_register)
{
	static int configured;
	static const char *output;
	unsigned state, host, vbi;
	if (!configured) {
		output = getenv("DFTRACE_FENCE_OUTPUT");
		configured = 1;
	}
	if (output == NULL) return;
	if (dffence_file == NULL) {
		dffence_file = fopen(output, "w");
		if (dffence_file == NULL) { perror("pickup fence trace"); exit(2); }
		dffence_wait = dftrace_env_u("DFTRACE_FENCE_WAIT");
		dffence_loop = dftrace_env_u("DFTRACE_FENCE_LOOP");
		dffence_leave = dffence_loop + 5u;
		dffence_return = dffence_loop + 10u;
	}
	if (MEMORY_mem[dftrace_game_state] != 6u) return;
	host = (unsigned) Atari800_nframes;
	vbi = host + (ANTIC_ypos >= 248 ? 1u : 0u);
	if (vbi != dffence_vbi) {
		dffence_vbi = vbi; dffence_event("vbi", pc);
		if (getenv("DFTRACE_FENCE_SCREENSHOTS") != NULL &&
			((MEMORY_mem[dftrace_entity_state + 1u] == 1u && MEMORY_mem[dftrace_entity_timer + 1u] <= 9u) ||
			 (MEMORY_mem[dftrace_entity_state + 1u] == 2u && MEMORY_mem[dftrace_entity_y + 1u] <= 44u))) {
			char screenshot[1024];
			snprintf(screenshot, sizeof(screenshot), "%s-host%u.png", output, host);
			if (!dftrace_save_screenshot(screenshot, 0)) { perror("fence screenshot"); exit(2); }
		}
	}
	if (host != dffence_host) { dffence_host = host; dffence_event("host_frame", pc); }
	state = MEMORY_mem[dftrace_entity_state + 1u];
	if (state != dffence_state) { dffence_event("state_change", pc); dffence_state = state; }
	if (pc == dffence_wait) {
		dffence_iterations = dffence_leave_iterations = 0u;
		dffence_selected = 0xffffffffu;
		dffence_waiting = 1;
		dffence_event("wait_enter", pc);
	}
	if (dffence_waiting && pc == dffence_loop) {
		if (dffence_iterations == 0u) { dffence_selected = x_register; dffence_event("fence_selected", pc); }
		++dffence_iterations;
	}
	if (dffence_waiting && pc == dffence_leave) ++dffence_leave_iterations;
	if (dffence_waiting && pc == dffence_return) { dffence_event("wait_exit", pc); dffence_waiting = 0; }
	if (pc == dftrace_pc_active) dffence_event("main_update", pc);
	if (pc == dftrace_pc_end) dffence_event("main_end", pc);
	if (pc == dftrace_pc_dli) dffence_event("dli", pc);
	if (pc == dftrace_pc_entity_erase) dffence_event("erase", pc);
	if (pc == dftrace_pc_after_entity_erase) { dffence_event("erase_end", pc); dffence_old_top = dffence_old_bottom = 0u; }
	if (pc == dftrace_pc_entity_draw) {
		dffence_event("draw", pc);
		dffence_drawing = 1; dffence_draw_depth = 0u;
		memcpy(dffence_pmg_before, MEMORY_mem + 0x3b00u, sizeof(dffence_pmg_before));
		dffence_old_top = MEMORY_mem[dftrace_entity_y + 1u];
		dffence_old_bottom = dffence_old_top + 16u;
	}
	if (dffence_drawing) {
		if (MEMORY_mem[pc] == 0x20u) ++dffence_draw_depth;
		if (MEMORY_mem[pc] == 0x60u) {
			if (dffence_draw_depth != 0u) --dffence_draw_depth;
			else {
				dffence_event("draw_end", pc);
				if (MEMORY_mem[dftrace_entity_state + 1u] == 2u) dffence_draw_end(pc);
				dffence_drawing = 0;
			}
		}
	}
	dffence_previous_pc = pc;
}


/* Phase-B-only observer: reads guest clocks at the frame publication fence. */
static void dftrace_l2_observe(void)
{
    static FILE *file;
    const char *output=getenv("DFTRACE_L2_OUTPUT");
    unsigned phase, world, hull, i;
    if(output==NULL) return;
    if(file==NULL) { file=fopen(output,"w"); if(file==NULL) {perror("L2 trace");exit(2);}
        fputs("frame,phase,state,rate,world,hull,x,y,cooldown,health,timer0,timer1,timer2,lookup\n",file); }
    phase=MEMORY_mem[dftrace_corridor_phase]|((unsigned)MEMORY_mem[dftrace_corridor_phase_hi]<<8);
    world=MEMORY_mem[strtoul(getenv("DFTRACE_L2_WORLD_ACC"),NULL,0)];
    hull=MEMORY_mem[strtoul(getenv("DFTRACE_L2_HULL_ACC"),NULL,0)];
    fprintf(file,"%u,%u,%u,%u,%u,%u,%u,%u,%u,%u",dftrace_count,phase,
        MEMORY_mem[dftrace_sector_state],MEMORY_mem[0x86B4u],world,hull,
        MEMORY_mem[dftrace_player_x],MEMORY_mem[dftrace_player_y],
        MEMORY_mem[dftrace_broad_state+30u],MEMORY_mem[dftrace_broad_state+29u]);
    for(i=0;i<3u;++i) fprintf(file,",%u",MEMORY_mem[dftrace_broad_state+15u+i]);
    fprintf(file,",%u\n",phase<960u?MEMORY_mem[0xAD80u+phase/8u]:0u);fflush(file);
}

/* Actual CPU access hooks; image/phase-aware ownership across all resident windows. */
#include "voidstrike65_l2.h"
#include "voidstrike65_l2_exits.h"

/* Read-only corridor write journal, enabled only for attribution runs. */
static void dfstrips_observe(unsigned pc, unsigned x, unsigned y)
{
    static FILE *out;
    static int init;
    static unsigned previous;
    unsigned address;
    if (!init) {
        const char *name = getenv("DFSTRIPS_OUTPUT");
        init = 1;
        if (name && *name) {
            out = fopen(name, "w");
            if (out) fputs("host,trace,pc,address,value,x,y,phase,sector\n", out);
        }
    }
    if (out && previous && dftrace_first_writer_effective_address(previous,x,y,&address) &&
        ((address >= DFTRACE_RING_SCREEN && address < DFTRACE_RING_END + 54u) || (address >= DFTRACE_DIVIDER_SCREEN && address < DFTRACE_DIVIDER_SCREEN + 40u))) {
        fprintf(out,"%u,%u,%u,%u,%u,%u,%u,%u,%u\n",(unsigned)Atari800_nframes,
            dftrace_count,previous,address,MEMORY_mem[address],x,y,MEMORY_mem[0x9a],MEMORY_mem[dftrace_sector_state]);
    }
    previous = pc;
}

static void DFTrace_Observe(unsigned pc, unsigned a_register, unsigned x_register,
	unsigned y_register, unsigned s_register)
{
	/* The harness sets these options at process launch. Looking them up for
	 * each guest instruction dominates host time on long captures. */
	static int menu_observer = -1, boot_observer = -1;
    dfstrips_observe(pc,x_register,y_register);
	/* M5b-S4b.5 (slot E): on every instruction, measured frame or not -
	 * start_gameplay rebuilds the hull maps outside the measured frames. A
	 * draw outside a measured frame is carried into the next frame's record. */
	/* boss_head's address is slot A's: the capital's code runs there until the
	 * boss overlay is read over it, so the overlay flag must be up too. */
	if (dftrace_pc_boss_head != 0u && pc == dftrace_pc_boss_head && !dftrace_hull_dirty &&
		dftrace_boss_active()) {
		dftrace_hull_dirty = 1;
		dftrace_hull_dirty_frame = dftrace_count;
	}
	if (dftrace_hull_dirty && ((dftrace_pc_draw_hull_row != 0u && pc == dftrace_pc_draw_hull_row) ||
		(dftrace_pc_set_allied_hull_source != 0u && pc == dftrace_pc_set_allied_hull_source) ||
		(dftrace_pc_set_enemy_hull_source != 0u && pc == dftrace_pc_set_enemy_hull_source)))
		++dftrace_hull_pending_dirty_reads;
	if (dftrace_pc_hull_maps_built != 0u && pc == dftrace_pc_hull_maps_built) {
		memcpy(dftrace_hull_snapshot, &MEMORY_mem[0x4C00], sizeof(dftrace_hull_snapshot));
		dftrace_hull_snapshot_valid = 1;
		if (dftrace_hull_dirty) {
			dftrace_hull_dirty = 0;
			++dftrace_hull_pending_rebuilds;
		}
	}
	if (dftrace_pc_draw_hull_row != 0u && pc == dftrace_pc_draw_hull_row) {
		int stale = !dftrace_hull_snapshot_valid ||
			memcmp(dftrace_hull_snapshot, &MEMORY_mem[0x4C00], sizeof(dftrace_hull_snapshot)) != 0;
		if (dftrace_active) {
			++dftrace_current.hull_map_draws;
			if (stale) ++dftrace_current.hull_map_stale_draws;
		} else {
			++dftrace_hull_pending_draws;
			if (stale) ++dftrace_hull_pending_stale;
		}
	}
	if (dftrace_light_output != NULL) {
		unsigned entry;
		for (entry = 0u; entry < DFTRACE_LIGHT_VECTORS; entry++) {
			if (pc == dftrace_light_vector[entry]) {
				dftrace_light_vector_hits[entry]++;
				break;
			}
		}
	}
	unsigned host_frame = (unsigned) Atari800_nframes;
	/* The hook runs immediately before PC.  A preceding STA $3B00,Y has
	 * therefore completed and Y is still the effective PMG row.  Retain the
	 * exact production writer for every missile byte without changing guest
	 * code or sampling only the final framebuffer. */
	/* VS65-16: the row bases are one byte below the pages (PMG_Y_SHIFT), so
	 * the writer is keyed by the effective address's plane byte. */
	if (dftrace_previous_pc != 0u && MEMORY_mem[dftrace_previous_pc] == 0x99u) {
		unsigned address = (MEMORY_mem[(dftrace_previous_pc + 1u) & 0xffffu] |
			((unsigned) MEMORY_mem[(dftrace_previous_pc + 2u) & 0xffffu] << 8)) +
			(y_register & 0xffu);
		unsigned page = (address >> 8) & 0xffu;
		if (page == 0x3bu)
			dftrace_pmg_last_writer[address & 0xffu] = dftrace_previous_pc;
		else if (page == 0x3du || page == 0x3eu)
			dftrace_enemy_pmg_last_writer[page - 0x3du][address & 0xffu] =
				dftrace_previous_pc;
	}
	dfwatch_track(pc, x_register, y_register);
	if (menu_observer < 0) {
		menu_observer = getenv("DFMENU_OUTPUT") != NULL;
		boot_observer = getenv("DFBOOT_OUTPUT") != NULL;
	}
	if (menu_observer) {
		dfmenu_observe(pc);
		/* M5a-S2: START GAME waits on the summary's FIRE. */
		dfsummary_observe(pc);
		return;
	}
	if (boot_observer) {
		dfboot_observe(pc, a_register, x_register, y_register, s_register);
		return;
	}
	if (!dftrace_initialised)
		dftrace_init();
	dftrace_l2_lifetime(pc, x_register, s_register);
	dfoverlay_force_observe("DFTRACE_FORCE_OVERLAY_RESTORE", pc);
	dfprobe_observe();
	dfspread_observe();
	dfdebris_observe();
	dfgate_observe(pc);
	dfsummary_observe(pc);
	dftrace_track_character_screen_write(x_register, y_register);
	dftrace_first_writer_track(x_register, y_register);
	dftrace_hud_stores_track(x_register, y_register);
	dftrace_player_pairshot_track(pc, x_register, y_register);
	dftrace_near_observe(pc, x_register);
	dftrace_watch_interceptor_projectiles();
	dffence_observe(pc, x_register);
	dftitle_observe(pc, a_register);
	dfshot_observe();
	dfcritic_observe(pc);
	if (dftrace_published_dlist_lo == 0u && MEMORY_mem[dftrace_game_state] == 6u)
		dftrace_published_dlist_lo = MEMORY_mem[dftrace_active_dlist_lo];
	if (host_frame != dftrace_display_host_frame) {
		dftrace_display_host_frame = host_frame;
		dftrace_displayed_dlist_lo = dftrace_published_dlist_lo;
	}
	if (pc == dftrace_pc_dlist_publish && MEMORY_mem[dftrace_dli_phase] == 0u)
		dftrace_published_dlist_lo = MEMORY_mem[dftrace_active_dlist_lo];
	/* start_gameplay can be visited by the OS before takeover and re-entered
	 * after the checked L2 read. Count completed gameplay initialization once,
	 * after a real checked start-summary transaction. */
	if (pc == dftrace_pc_hull_maps_built && MEMORY_mem[dftrace_game_state] == 6u &&
		dfsummary_enabled && dfsummary_count > 0u) {
		++dftrace_gameplay_generation;
		if (dftrace_gameplay_generation == dftrace_engine_screenshot_generation)
			dftrace_engine_screenshot_count = 0u;
	}
	dftrace_drive_pause_test(pc);
	dftrace_drive_boss_path();
    dfl2_drive_exit(pc);

	if (MEMORY_mem[dftrace_game_state] != 6u) {
		dftrace_active = 0;
		dftrace_dli_integrity_enabled = 0;
		dftrace_dli_integrity_complete_frame_seen = 0;
		dftrace_dli_integrity_host_frame = 0xffffffffu;
		dftrace_dli_integrity_count = 0u;
	}

	/* BOOT_STAGE2 deliberately overlays the later resident suffix, so its
	 * transient PC can alias frontend_input_poll before start has restored the
	 * runtime image. Drive only published frontend states; OPTIONS must remain
	 * reachable so non-default difficulties use the production input path. */
	if (!dftrace_active && pc == dftrace_pc_frontend_poll &&
		(MEMORY_mem[dftrace_game_state] == 1u ||
		 MEMORY_mem[dftrace_game_state] == 2u ||
		 MEMORY_mem[dftrace_game_state] == 7u)) {
		dftrace_set_frontend_input();
	}

	/* M5b-S3 (correction 10): in the boss sector the boss DLI is the gameplay
	 * DLI, three phases a frame (decision 9); everywhere else two, as before. */
	if (dftrace_active && dftrace_pc_boss_enter != 0u && pc == dftrace_pc_boss_enter) {
		/* The entry turns the DLIs off part-way through a frame: that frame's
		 * count is the transition's, not a sequence error. */
		dftrace_current.boss_entry = 1u;
		dftrace_current.boss_entry_level = MEMORY_mem[dftrace_boss_level_id];
		dftrace_current.boss_entry_generation = dftrace_gameplay_generation;
		dftrace_row_switch_host_frame = 0xffffffffu;
		dftrace_row_switch_phase0 = 0;
		dftrace_row_switch_phase1 = 0;
		dftrace_row_switch_count = 0u;
		dftrace_row_switch_frames = 0u;
		dftrace_row_switch_min = 0xffu;
		dftrace_row_switch_max = 0u;
		dftrace_row_switch_rows = 0u;
		dftrace_row_switch_line_bits = 0u;
		dftrace_row_switch_max_cycle = 0u;
		dftrace_row_switch_cut_frames = 0u;
		dftrace_dli_integrity_complete_frame_seen = 0;
		memcpy(dfhud_entry_before, &MEMORY_mem[0x4000], sizeof(dfhud_entry_before));
		dfhud_entry_state = 1;
		dftrace_lance_live = 0;
	}
	if (dfhud_entry_state == 1 && dftrace_pc_main_loop != 0u && pc == dftrace_pc_main_loop) {
		memcpy(dfhud_entry_after, &MEMORY_mem[0x4000], sizeof(dfhud_entry_after));
		dfhud_entry_state = 2;
		/* M6: the lance run is read: its shape, and lance_y is this fight's. */
		if (dftrace_lance_shape != 0u) {
			unsigned k;
			for (k = 0u; k < 8u; ++k)
				dftrace_lance_shape_bytes[k] = MEMORY_mem[(dftrace_lance_shape + k) & 0xffffu];
			dftrace_lance_shape_known = 1;
		}
		dftrace_lance_live = 1;
	}
	/* feat/boss-art: the row palette's switches, per host frame. A host
	 * frame's band DLI phase 0 (at the HUD's last line) arms it; its switches
	 * follow on the band's rows in the same host frame; the next host frame
	 * folds the count into the session's fewest and most - a band frame only
	 * when phase 1 (the band's last line) ran too: the pause's entry turns
	 * DMA off mid-frame, and a frame ANTIC never drew to the band's end is
	 * counted apart (cut). */
	if (MEMORY_mem[dftrace_game_state] == 6u && !dfsummary_death_stage && dftrace_pc_boss_pal_dli != 0u && dftrace_boss_active() &&
		(pc == dftrace_pc_boss_dli || pc == dftrace_pc_boss_pal_dli || pc == dftrace_pc_boss_pal_landed)) {
		unsigned host_frame = (unsigned) Atari800_nframes;
		if (host_frame != dftrace_row_switch_host_frame) {
			if (dftrace_row_switch_phase0 && !dftrace_row_switch_phase1) ++dftrace_row_switch_cut_frames;
			else if (dftrace_row_switch_phase0) {
				++dftrace_row_switch_frames;
				if (dftrace_row_switch_count < dftrace_row_switch_min) dftrace_row_switch_min = dftrace_row_switch_count;
				if (dftrace_row_switch_count > dftrace_row_switch_max) dftrace_row_switch_max = dftrace_row_switch_count;
			}
			dftrace_row_switch_host_frame = host_frame;
			dftrace_row_switch_phase0 = 0;
			dftrace_row_switch_phase1 = 0;
			dftrace_row_switch_count = 0u;
		}
		if (pc == dftrace_pc_boss_dli && MEMORY_mem[dftrace_dli_phase] == 0u) dftrace_row_switch_phase0 = 1;
		else if (pc == dftrace_pc_boss_dli && MEMORY_mem[dftrace_dli_phase] == 1u) dftrace_row_switch_phase1 = 1;
		else if (pc == dftrace_pc_boss_pal_dli) ++dftrace_row_switch_count;
		else if (pc == dftrace_pc_boss_pal_landed) {
			/* VS65-8 candidate S: the display list enters at its header, so every
			 * playfield row starts one scanline earlier (the band's first line is 23);
			 * the landing row and line are counted in the rows' own 8-line grid. */
			dftrace_row_switch_rows |= 1u << ((unsigned) ((ANTIC_ypos + 1) >> 3) & 31u);
			dftrace_row_switch_line_bits |= 1u << ((unsigned) (ANTIC_ypos + 1) & 7u);
			if ((unsigned) ANTIC_xpos > dftrace_row_switch_max_cycle) dftrace_row_switch_max_cycle = (unsigned) ANTIC_xpos;
		}
	}
	if (!dfsummary_death_stage && dftrace_dli_integrity_enabled && (pc == dftrace_pc_dli ||
		(dftrace_pc_boss_dli != 0u && pc == dftrace_pc_boss_dli && dftrace_boss_active()))) {
		unsigned host_frame = (unsigned) Atari800_nframes;
		unsigned phase = MEMORY_mem[dftrace_dli_phase];
		int boss = dftrace_boss_active() && pc == dftrace_pc_boss_dli;
		if (host_frame != dftrace_dli_integrity_host_frame) {
			if (dftrace_dli_integrity_complete_frame_seen &&
				dftrace_dli_integrity_count != dftrace_dli_integrity_expected)
				++dftrace_dli_sequence_violations;
			dftrace_dli_integrity_host_frame = host_frame;
			dftrace_dli_integrity_count = 0u;
			dftrace_dli_integrity_complete_frame_seen = 1;
			dftrace_dli_integrity_expected = boss ? 3u : 2u;
		}
		if (dftrace_dli_integrity_count >= dftrace_dli_integrity_expected ||
			phase != dftrace_dli_integrity_count)
			++dftrace_dli_sequence_violations;
		++dftrace_dli_integrity_count;
		if (boss) {
			if (dftrace_dli_integrity_count > dftrace_maximum_boss_dlis_per_host_frame)
				dftrace_maximum_boss_dlis_per_host_frame = dftrace_dli_integrity_count;
		} else if (dftrace_dli_integrity_count > dftrace_maximum_dlis_per_host_frame)
			dftrace_maximum_dlis_per_host_frame = dftrace_dli_integrity_count;
	}

	/* The first DLI's playfield selection (STA DLISTL with loader_dli_phase 0)
	 * while no frame is being measured belongs to the frame whose end hook
	 * ran last: its cadence period lasts until the next active hook. */
	if (!dftrace_active && dftrace_count != 0u &&
		MEMORY_mem[dftrace_game_state] == 6u && dftrace_previous_pc != 0u &&
		MEMORY_mem[dftrace_previous_pc] == 0x8du &&
		MEMORY_mem[(dftrace_previous_pc + 1u) & 0xffffu] == 0x02u &&
		MEMORY_mem[(dftrace_previous_pc + 2u) & 0xffffu] == 0xd4u &&
		MEMORY_mem[dftrace_dli_phase] == 0u) {
		DFTraceFrame *last = &dftrace_frames[dftrace_count - 1u];
		++last->engine_playfield_select_idle_calls;
		if (last->engine_playfield_select_idle_calls == 1u) {
			last->engine_playfield_select_idle_dlist = ANTIC_dlist;
			last->engine_playfield_select_idle_active_lo =
				MEMORY_mem[dftrace_active_dlist_lo];
		}
	}

	if (pc == dftrace_pc_active && !dftrace_active) {
		if (!dftrace_dli_integrity_enabled) {
			dftrace_dli_integrity_enabled = 1;
			dftrace_dli_integrity_host_frame = (unsigned) Atari800_nframes;
			dftrace_dli_integrity_count = MEMORY_mem[dftrace_dli_phase] != 0u ? 1u : 0u;
			/* M5b-S3: a trace that starts inside the boss sector (a debug
			 * route) counts the boss's three phases. */
			dftrace_dli_integrity_expected = dftrace_boss_active() ? 3u : 2u;
			if (dftrace_boss_active())
				dftrace_dli_integrity_count = MEMORY_mem[dftrace_dli_phase];
			dftrace_maximum_dlis_per_host_frame = dftrace_dli_integrity_count;
		}
		/* The previous end hook published the object before this completed ANTIC
		 * pass. Capture before the current guest frame can touch PMG state. */
		/* Prime several full frames: the first active hook still exposes the
		 * loader/playfield hand-off framebuffer, not a complete PMG lab raster. */
		if (dftrace_pmg_lab_variant() && dftrace_pmg_lab_presentations >= 5u &&
			dftrace_pmg_lab_screenshot != NULL && *dftrace_pmg_lab_screenshot != '\0' &&
			dftrace_pmg_lab_screenshot_frame == 0xffffffffu) {
			if (!dftrace_save_screenshot(dftrace_pmg_lab_screenshot, 0)) {
				fprintf(stderr, "voidstrike65 trace: PMG-lab screenshot failed: %s\n",
					dftrace_pmg_lab_screenshot);
				exit(2);
			}
			dftrace_pmg_lab_screenshot_frame = dftrace_count;
		}
		if (dftrace_rapid_screenshot != NULL && *dftrace_rapid_screenshot != '\0' &&
			dftrace_rapid_screenshot_frame == 0xffffffffu &&
			MEMORY_mem[dftrace_entity_state + 2u] == 3u) {
			DFTraceFrame rapid;
			memset(&rapid, 0, sizeof(rapid));
			dftrace_snapshot_rapid_projectile(&rapid);
			if (rapid.rapid_projectiles >= 3u &&
				MEMORY_mem[dftrace_effect_active_count] == 0u &&
				(rapid.rapid_projectile_screen_code & 0x80u) == 0u &&
				rapid.rapid_projectile_screen_code >= 11u &&
				rapid.rapid_projectile_screen_code < 47u &&
				dftrace_is_ring_address(rapid.rapid_projectile_address)) {
				if (!dftrace_save_screenshot(dftrace_rapid_screenshot, 0)) {
					fprintf(stderr, "voidstrike65 trace: Rapid Fire screenshot failed: %s\n",
						dftrace_rapid_screenshot);
					exit(2);
				}
				dftrace_rapid_screenshot_frame = dftrace_count;
			}
		}
		if (dftrace_spread_screenshot != NULL && *dftrace_spread_screenshot != '\0' &&
			dftrace_spread_screenshot_frame == 0xffffffffu &&
			MEMORY_mem[dftrace_entity_state + 2u] == 4u) {
			DFTraceFrame spread;
			memset(&spread, 0, sizeof(spread));
			dftrace_snapshot_rapid_projectile(&spread);
			if (spread.player_fighter_projectiles >= 3u &&
				MEMORY_mem[dftrace_effect_active_count] == 0u) {
				if (!dftrace_save_screenshot(dftrace_spread_screenshot, 0)) {
					fprintf(stderr, "voidstrike65 trace: Spread Shot screenshot failed: %s\n",
						dftrace_spread_screenshot);
					exit(2);
				}
				dftrace_spread_screenshot_frame = dftrace_count;
			}
		}
		/* Capture only after a complete ANTIC pass of the resident backed render
		 * and before this frame mutates lower layers. Screen_SaveScreenshot exports
		 * the existing framebuffer; the end-of-loop hook can run before the
		 * pickup's scanline and is therefore not visual evidence. */
		if (MEMORY_mem[dftrace_entity_state + 1u] == 2u &&
			(MEMORY_mem[dftrace_entity_active_mask] & 2u) != 0u &&
			MEMORY_mem[dftrace_entity_screen_hi + 1u] != 0u &&
			GTIA_PRIOR == 0x00u) {
			/* RE-POINTED 2026-09-28 with the rest of the pickup observers
			 * (owner decision, docs/plans/pickup-colour.md §7 item 2): the
			 * capsule is one PLAYER3 image, so this reads $3F00 and PRIOR is
			 * $00 -- the value gameplay now holds from cold start to game over.
			 * The former `& 0xf0` test inspected only two of the four missiles
			 * of the fifth player, so it reported a solid capsule while the
			 * other two were broken on fourteen of sixteen rows; a player
			 * object is one byte per scanline and needs no mask at all.
			 *
			 * The capsule carries a per-type silhouette, so rows are not
			 * uniformly $FF. What the harness can still assert cheaply is that
			 * the mark occupies its full sixteen rows and that the shape uses
			 * all eight colour clocks somewhere -- true of all three
			 * silhouettes in plain player bit order, exactly as it was of all
			 * three in the interleaved one. Row-by-row silhouette verification
			 * belongs to the framebuffer signature (fb_rows) and to
			 * tests/pickup-pmg-raster-visibility.test.mjs, which derives the
			 * expected shapes from the artwork source.
			 *
			 * The plane's other writer, the player explosion, cannot be on it
			 * here: this gate requires the capsule's own slot to be ACTIVE, and
			 * clear_transient_effects releases it when the player starts dying. */
			unsigned pickup_rows = 0u;
			unsigned pickup_union = 0u;
			unsigned row;
			for (row = 0u; row < 256u; ++row) {
				unsigned value = MEMORY_mem[DFTRACE_PICKUP_PLANE + row];
				if (value != 0u) {
					++pickup_rows;
					pickup_union |= value;
				}
			}
			/* VS65-213 (critic VS65-210 G2): the renderer stops at the
			 * HUD's first PMG line (GAMEPLAY_BOTTOM 240), so the capsule
			 * slides under the HUD: complete means its visible rows, and
			 * the $FF union only for a whole capsule
			 * (scripts/trace-clause-observers.mjs pickupCapsuleDrawn). */
			unsigned pickup_first =
				MEMORY_mem[dftrace_entity_screen_lo + 1u];
			unsigned pickup_visible = pickup_first >= 240u ? 0u :
				240u - pickup_first > 16u ? 16u : 240u - pickup_first;
			dftrace_pickup_plane_complete =
				pickup_rows == pickup_visible &&
				(pickup_visible < 16u || pickup_union == 0xffu);
			if (dftrace_pickup_plane_complete)
				++dftrace_pickup_visible_passes;
			else
				dftrace_pickup_visible_passes = 0u;
			if (dftrace_pickup_screenshot != NULL && *dftrace_pickup_screenshot != '\0' &&
				dftrace_pickup_screenshot_frame == 0xffffffffu &&
				dftrace_pickup_visible_passes == 5u &&
				!dftrace_save_screenshot(dftrace_pickup_screenshot, 0)) {
				fprintf(stderr, "voidstrike65 trace: pickup screenshot failed: %s\n",
					dftrace_pickup_screenshot);
				exit(2);
			}
			if (dftrace_pickup_screenshot_frame == 0xffffffffu &&
				dftrace_pickup_visible_passes == 5u)
				dftrace_pickup_screenshot_frame = dftrace_count;
		}
		else {
			dftrace_pickup_visible_passes = 0u;
			dftrace_pickup_plane_complete = 0;
		}
		/* The first active hook still exposes the preceding framebuffer. Prime
		 * once, then capture 16 uninterrupted completed rasters regardless of
		 * unrelated effect activity elsewhere on screen.
		 *
		 * Owner decision 2026-09-21, option (b): the drawn conjunct follows the
		 * capsule to its PMG plane -- the missile plane then, PLAYER3 since
		 * 2026-09-28. `f6eee5c` moved it off the character
		 * renderer, so slot 1's character drawn-mask (ENTITY_DRAWN_MASK + 1) has
		 * been dead memory - 0 on all 4,000 frames of the pickup replay - and
		 * `(mask & 15) == 15` was unsatisfiable by construction. The gate now
		 * uses the same live measurement as the static-capsule gate above. */
		if (dftrace_pickup_sequence_prefix != NULL &&
			*dftrace_pickup_sequence_prefix != '\0' &&
			MEMORY_mem[dftrace_entity_state + 1u] == 2u &&
			(MEMORY_mem[dftrace_entity_active_mask] & 2u) != 0u &&
			dftrace_pickup_plane_complete &&
			MEMORY_mem[dftrace_effect_active_count] == 0u &&
			dftrace_pickup_sequence_count < 16u) {
			if (dftrace_pickup_sequence_primed >= 2u) {
				char path[1024];
				snprintf(path, sizeof(path), "%s-%02u.png",
					dftrace_pickup_sequence_prefix, dftrace_pickup_sequence_count);
				if (!dftrace_save_full_screenshot(path)) {
					fprintf(stderr, "voidstrike65 trace: pickup sequence screenshot failed: %s\n",
						path);
					exit(2);
				}
				++dftrace_pickup_sequence_count;
			}
			else
				++dftrace_pickup_sequence_primed;
		}
		else if (dftrace_pickup_sequence_prefix != NULL &&
			*dftrace_pickup_sequence_prefix != '\0' &&
			dftrace_pickup_sequence_count < 16u) {
			dftrace_pickup_sequence_count = 0u;
			dftrace_pickup_sequence_primed = 0u;
		}
		/* Traversal evidence follows the production slot even when an unrelated
		 * explosion effect overlaps the same frame. Glyph-cell accounting still
		 * proves that only one capsule footprint is resident. */
		/* Owner decision 2026-09-21: option (b) extended to the traversal gate.
		 * The same dead ENTITY_DRAWN_MASK + 1 conjunct, repointed at the
		 * capsule's PMG plane exactly as the sequence gate above. */
		if (dftrace_pickup_traversal_prefix != NULL &&
			*dftrace_pickup_traversal_prefix != '\0' &&
			MEMORY_mem[dftrace_entity_state + 1u] == 2u &&
			(MEMORY_mem[dftrace_entity_active_mask] & 2u) != 0u &&
			dftrace_pickup_plane_complete &&
			dftrace_pickup_traversal_count < DFTRACE_RING_ROWS &&
			((MEMORY_mem[dftrace_entity_y + 1u] - DFTRACE_GAMEPLAY_TOP) & 7u) == 0u &&
			MEMORY_mem[dftrace_entity_y + 1u] != dftrace_pickup_traversal_last_y) {
			char path[1024];
			snprintf(path, sizeof(path), "%s-%02u.png",
				dftrace_pickup_traversal_prefix, dftrace_pickup_traversal_count);
			if (!dftrace_save_full_screenshot(path)) {
				fprintf(stderr, "voidstrike65 trace: pickup traversal screenshot failed: %s\n",
					path);
				exit(2);
			}
			dftrace_pickup_traversal_last_y = MEMORY_mem[dftrace_entity_y + 1u];
			++dftrace_pickup_traversal_count;
		}
		if (dftrace_pickup_contact_prefix != NULL &&
			*dftrace_pickup_contact_prefix != '\0' &&
			dftrace_pickup_contact_count < 24u) {
			unsigned pickup_state = MEMORY_mem[dftrace_entity_state + 1u];
			unsigned player_y = MEMORY_mem[dftrace_player_y];
			unsigned pickup_y = MEMORY_mem[dftrace_entity_y + 1u];
			unsigned player_x = MEMORY_mem[dftrace_player_x];
			unsigned pickup_x = MEMORY_mem[dftrace_entity_x + 1u];
			int near_contact = pickup_state == 2u && player_y >= pickup_y &&
				player_y - pickup_y <= 40u &&
				player_x + 12u >= pickup_x && pickup_x + 12u >= player_x;
			if (near_contact || (dftrace_pickup_contact_count != 0u &&
				dftrace_pickup_contact_after_collect < 3u)) {
				char path[1024];
				snprintf(path, sizeof(path), "%s-%02u.png",
					dftrace_pickup_contact_prefix, dftrace_pickup_contact_count);
				if (!dftrace_save_full_screenshot(path)) {
					fprintf(stderr, "voidstrike65 trace: pickup contact screenshot failed: %s\n",
						path);
					exit(2);
				}
				++dftrace_pickup_contact_count;
				if (pickup_state != 2u)
					++dftrace_pickup_contact_after_collect;
			}
		}
		if (dftrace_muzzle_screenshot_prefix != NULL &&
			*dftrace_muzzle_screenshot_prefix != '\0' &&
			dftrace_muzzle_screenshot_count < 64u) {
			if (!dftrace_muzzle_screenshot_primed &&
				(MEMORY_mem[dftrace_muzzle_screen_hi] != 0u ||
				 MEMORY_mem[dftrace_muzzle_screen_hi + 1u] != 0u))
				dftrace_muzzle_screenshot_primed = 1;
			if (dftrace_muzzle_screenshot_primed) {
				char path[1024];
				snprintf(path, sizeof(path), "%s-%02u.png",
					dftrace_muzzle_screenshot_prefix, dftrace_muzzle_screenshot_count);
				if (!dftrace_save_full_screenshot(path)) {
					fprintf(stderr, "voidstrike65 trace: muzzle screenshot failed: %s\n", path);
					exit(2);
				}
				++dftrace_muzzle_screenshot_count;
			}
		}
		if (dftrace_capital_contact_prefix != NULL &&
			*dftrace_capital_contact_prefix != '\0' &&
			dftrace_capital_contact_count < dftrace_capital_contact_limit &&
			dftrace_capital_contact_primed) {
				char path[1024];
				snprintf(path, sizeof(path), "%s-%02u.png",
					dftrace_capital_contact_prefix, dftrace_capital_contact_count);
				if (!dftrace_save_full_screenshot(path)) {
					fprintf(stderr, "voidstrike65 trace: capital contact screenshot failed: %s\n",
						path);
					exit(2);
				}
				++dftrace_capital_contact_count;
		}
		if (dftrace_count != 0 &&
			dftrace_frames[dftrace_count - 1].next_start_clock == 0u) {
			DFTraceFrame *previous = &dftrace_frames[dftrace_count - 1];
			previous->next_start_clock = dftrace_clock();
			previous->next_start_host_frame = (unsigned) Atari800_nframes;
		}
		if (dftrace_interceptor_first_anomaly || dftrace_count == dftrace_limit ||
			(dftrace_active_limit != 0u &&
            dftrace_count != 0u && dftrace_frames[dftrace_count - 1].active_gameplay_frame >=
                dftrace_active_limit)) {
			dftrace_write();
			fflush(NULL);
			exit(0);
		}
		if (MEMORY_mem[dftrace_difficulty_setting] != dftrace_difficulty) {
			fprintf(stderr, "voidstrike65 trace: production frontend selected difficulty %u, expected %u\n",
				MEMORY_mem[dftrace_difficulty_setting], dftrace_difficulty);
			exit(2);
		}
		memset(&dftrace_current, 0, sizeof(dftrace_current));
		dftrace_display_list_previous_valid = 0;
		dftrace_recycled_previous_valid = 0;
		dftrace_active = 1;
		dftrace_current.hull_map_draws = dftrace_hull_pending_draws;
		dftrace_current.hull_map_stale_draws = dftrace_hull_pending_stale;
		dftrace_hull_pending_draws = 0u;
		dftrace_hull_pending_stale = 0u;
		dftrace_current.hull_map_dirty_reads = dftrace_hull_pending_dirty_reads;
		dftrace_current.hull_map_rebuilds_after_boss = dftrace_hull_pending_rebuilds;
		dftrace_hull_pending_dirty_reads = 0u;
		dftrace_hull_pending_rebuilds = 0u;
		dftrace_current.boss_path_stage = dftrace_boss_path_stage;
        /* Registered Spread capital gate: named host fixture, no guest code
         * patch and no HP/invulnerability/projectile-state injection. */
        if (getenv("DFTRACE_FORCED_BOOSTER") != NULL) {
            MEMORY_mem[dftrace_entity_state + 2u] = (UBYTE)atoi(getenv("DFTRACE_FORCED_BOOSTER"));
            MEMORY_mem[dftrace_entity_timer + 2u] = 255u;
            MEMORY_mem[dftrace_entity_move_accumulator + 2u] = 255u;
        }
		dftrace_set_gameplay_input(dftrace_count);
		dftrace_player_pairshot_frame_begin();
		dftrace_prepare_broadside_proof();
		dftrace_current.start_clock = dftrace_clock();
		dftrace_current.start_host_frame = (unsigned) Atari800_nframes;
		dftrace_current.start_y = ANTIC_ypos;
		dftrace_current.start_x = ANTIC_XPOS;
		/* Publish without touching entity state: otherwise the production erase
		 * path quite correctly clears a fake slot before the scanline arrives. */
		dftrace_publish_pmg_lab();
		dftrace_snapshot(&dftrace_current);
		dftrace_snapshot_engine(&dftrace_current);
		dftrace_current.gameplay_generation = dftrace_gameplay_generation;
		if (dftrace_engine_screenshot_prefix != NULL &&
			*dftrace_engine_screenshot_prefix != '\0' &&
			dftrace_gameplay_generation == dftrace_engine_screenshot_generation &&
			dftrace_engine_screenshot_count < dftrace_engine_screenshot_limit) {
			char path[1024];
			/* DFTRACE_FULL_SCREENSHOT: the whole 384 x 240 buffer (scanlines
			 * 8-247) whatever the video driver shows (the dummy driver's
			 * visible area is 256 x 192). */
			int full = getenv("DFTRACE_FULL_SCREENSHOT") != NULL;
			int vx1 = Screen_visible_x1, vx2 = Screen_visible_x2;
			int vy1 = Screen_visible_y1, vy2 = Screen_visible_y2;
			int saved;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
			unsigned int sl = VIDEOMODE_src_offset_left, sw = VIDEOMODE_src_width;
#endif
			if (full) {
				Screen_visible_x1 = 0;
				Screen_visible_x2 = Screen_WIDTH;
				Screen_visible_y1 = 0;
				Screen_visible_y2 = Screen_HEIGHT;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
				VIDEOMODE_src_offset_left = 0;
				VIDEOMODE_src_width = Screen_WIDTH;
#endif
			}
			snprintf(path, sizeof(path), "%s-%03u.png",
				dftrace_engine_screenshot_prefix, dftrace_engine_screenshot_count);
			saved = dftrace_save_screenshot(path, 0);
			Screen_visible_x1 = vx1;
			Screen_visible_x2 = vx2;
			Screen_visible_y1 = vy1;
			Screen_visible_y2 = vy2;
#ifdef SUPPORTS_CHANGE_VIDEOMODE
			VIDEOMODE_src_offset_left = sl;
			VIDEOMODE_src_width = sw;
#endif
			if (!saved) {
				fprintf(stderr, "voidstrike65 trace: engine screenshot failed: %s\n", path);
				exit(2);
			}
			++dftrace_engine_screenshot_count;
		}
		dftrace_pickup_frame_begin(&dftrace_current);
		return;
	}

	if (!dftrace_active)
		goto observe_done;
	if (pc == dftrace_pc_rotate_start)
		dftrace_pairshot_rotate_begin();
	else if (pc == dftrace_pc_rotate_end)
		dftrace_pairshot_rotate_end(&dftrace_current);
	dftrace_watch_engine_write(&dftrace_current);
	dftrace_watch_display_list_write(&dftrace_current);
	dftrace_watch_recycled_write(&dftrace_current);
	dftrace_pickup_watch(&dftrace_current, pc);
	if (pc == dftrace_pc_player_erase) {
		++dftrace_current.player_erase_calls;
		dftrace_current.player_erase_scanline = ANTIC_ypos;
	}
	if (pc == dftrace_pc_player_draw) {
		++dftrace_current.player_draw_calls;
		dftrace_current.player_draw_scanline = ANTIC_ypos;
	}
	if (!dftrace_boss_active() && pc == dftrace_pc_capital_collision)
		++dftrace_current.capital_collision_calls;
	if (!dftrace_boss_active() && pc == dftrace_pc_capital_player_damage)
		++dftrace_current.capital_player_damage_calls;
	/* M5b-S4b: the laser's damage call site. The first entry that will apply
	 * damage (the player ALIVE, no cooldown) starts the contact capture: frame
	 * zero is the completed preceding raster, as for a capital contact. */
	if (dftrace_pc_laser_damage != 0u && pc == dftrace_pc_laser_damage &&
        dftrace_boss_active() && !dfsummary_death_stage) {
		int whole_contact = MEMORY_mem[dftrace_broad_state + 29u] == 10u &&
			MEMORY_mem[dftrace_player_lifecycle] == 0u &&
			MEMORY_mem[dftrace_player_lifecycle + 2u] == 0u &&
			MEMORY_mem[dftrace_broad_state + 30u] == 0u &&
			MEMORY_mem[dftrace_entity_state + 2u] != 5u;
		++dftrace_current.laser_damage_calls;
		/* Incidental damaged/shielded contacts are still counted. Only the
		 * whole-hull subject completes this diagnostic's requested setup. */
		if (whole_contact) dftrace_laser_contact_seen = 1u;
		if (whole_contact && dftrace_capital_contact_prefix != NULL &&
			*dftrace_capital_contact_prefix != '\0' && dftrace_capital_contact_count == 0u) {
			char path[1024];
			snprintf(path, sizeof(path), "%s-%02u.png", dftrace_capital_contact_prefix, 0u);
			if (!dftrace_save_full_screenshot(path)) {
				fprintf(stderr, "voidstrike65 trace: laser contact screenshot failed: %s\n", path);
				exit(2);
			}
			dftrace_capital_contact_count = 1u;
			dftrace_capital_contact_primed = 1;
		}
	}
	if (pc == dftrace_pc_capital_player_aabb_hit) {
		dftrace_capture_capital_contact_decision(pc,
			MEMORY_mem[dftrace_broad_state + 34u]);
		dftrace_broad_compositor_event("player_aabb_hit",
			MEMORY_mem[dftrace_broad_state + 34u]);
	}
	else if (pc == dftrace_pc_capital_player_aabb_miss) {
		dftrace_capture_capital_contact_decision(pc,
			MEMORY_mem[dftrace_broad_state + 34u]);
		dftrace_broad_compositor_event("player_aabb_miss",
			MEMORY_mem[dftrace_broad_state + 34u]);
	}
	if (pc == dftrace_pc_broad_erase_begin) {
		dftrace_remember_capital_physical(x_register);
		dftrace_broad_compositor_event("erase_begin", x_register);
	}
	else if (pc == dftrace_pc_broad_erase_restored)
		dftrace_broad_compositor_event("erase_cells_restored", x_register);
	else if (pc == dftrace_pc_broad_erase_end)
		dftrace_broad_compositor_event("erase_end", MEMORY_mem[dftrace_broad_state + 34u]);
	else if (pc == dftrace_pc_broad_draw_begin)
		dftrace_broad_compositor_event("draw_begin", x_register);
	else if (pc == dftrace_pc_broad_backing_captured)
		dftrace_broad_compositor_event("backing_captured", x_register);
	else if (pc == dftrace_pc_broad_draw_end)
		dftrace_broad_compositor_event("draw_end", x_register);
	else if (pc == dftrace_pc_broad_impact)
		dftrace_broad_compositor_event("impact_begin", x_register);
	if (pc == dftrace_pc_rotate_start) {
		dftrace_current.broad_pre_rotate_screen_transients =
			dftrace_broad_screen_transient_cells();
		dftrace_broad_compositor_event("before_rotate", 0xffffffffu);
	}
	if (pc == dftrace_pc_player_shot_sound) {
		++dftrace_current.fire_accept_calls;
		dftrace_current.fire_accept_clock = dftrace_clock();
		dftrace_current.fire_accept_scanline = ANTIC_ypos;
		dftrace_current.fire_accept_cycle = ANTIC_XPOS;
	}
	if (pc == dftrace_pc_update_sound) {
		++dftrace_current.update_sound_calls;
		dftrace_current.update_sound_clock = dftrace_clock();
		dftrace_current.update_sound_scanline = ANTIC_ypos;
		dftrace_current.update_sound_cycle = ANTIC_XPOS;
	}

	if (dftrace_current.profile_next < DFTRACE_PROFILE_COUNT &&
		pc == dftrace_pc_profile[dftrace_current.profile_next]) {
		dftrace_current.profile_clock[dftrace_current.profile_next] = dftrace_clock();
		/* Profile 2 follows the real active-clock tick, before boss damage can
		 * replace that clock with the frozen fight duration for the summary. */
		if (dftrace_current.profile_next == 2u)
			dftrace_current.active_gameplay_frame = MEMORY_mem[dftrace_active_gameplay_frame_lo] |
				((unsigned)MEMORY_mem[dftrace_active_gameplay_frame_lo + 1u] << 8);
		/* Profile 17 ends broadside rendering immediately before the final
		 * entity/effect pass. Discard the earlier resident-capsule call so the
		 * nested render markers describe only that final layer pass. */
		if (dftrace_current.profile_next == 17u) {
			dftrace_current.profile_pickup_render_start = 0u;
			dftrace_current.profile_effect_render_start = 0u;
		}
		if(dftrace_current.profile_next == 20u) dftrace_l2_observe();
		++dftrace_current.profile_next;
	}
	if (pc == dftrace_pc_compose_start) {
		dftrace_compose_start_clock = dftrace_clock();
		++dftrace_current.profile_compose_calls;
	}
	else if (pc == dftrace_pc_compose_end) {
		dftrace_current.profile_compose_cycles +=
			(unsigned) (dftrace_clock() + 6u - dftrace_compose_start_clock);
	}
	if (pc == dftrace_pc_pointer_start) {
		dftrace_pointer_start_clock = dftrace_clock();
		++dftrace_current.profile_pointer_calls;
	}
	else if (pc == dftrace_pc_pointer_end) {
		dftrace_current.profile_pointer_cycles +=
			(unsigned) (dftrace_clock() + 6u - dftrace_pointer_start_clock);
	}
	if (pc == dftrace_pc_publication_begin)
		dftrace_current.profile_publication_begin = dftrace_clock();
	if (pc == dftrace_pc_erase_slot && x_register == 4u &&
		dftrace_current.profile_erase_player_fighter_start == 0u)
		dftrace_current.profile_erase_player_fighter_start = dftrace_clock();
	if (pc == dftrace_pc_interceptor_update_start)
		dftrace_current.profile_interceptor_update_start = dftrace_clock();
	if (pc == dftrace_pc_render_slot && x_register == DFTRACE_INTERCEPTOR_SLOT_BASE &&
		dftrace_current.profile_interceptor_render_start == 0u)
		dftrace_current.profile_interceptor_render_start = dftrace_clock();
	if (pc == dftrace_pc_entity_erase_start)
		dftrace_current.profile_entity_erase_start = dftrace_clock();
	if (pc == dftrace_pc_effect_update_end)
		dftrace_current.profile_effect_update_end = dftrace_clock();
	if (pc == dftrace_pc_pickup_update_end)
		dftrace_current.profile_pickup_update_end = dftrace_clock();
	if (pc == dftrace_pc_entity_draw &&
		dftrace_current.profile_pickup_render_start == 0u)
		dftrace_current.profile_pickup_render_start = dftrace_clock();
	if (pc == dftrace_pc_effect_render &&
		dftrace_current.profile_effect_render_start == 0u)
		dftrace_current.profile_effect_render_start = dftrace_clock();
	if (pc == dftrace_pc_dli) {
		++dftrace_current.dli_nmis;
		if (dftrace_current.profile_dli_count < DFTRACE_PROFILE_DLI_COUNT) {
			unsigned dli_index = dftrace_current.profile_dli_count;
			dftrace_current.profile_dli_start[dli_index] = dftrace_clock();
			dftrace_current.profile_dli_segment[dli_index] =
				dftrace_current.profile_next;
		}
	}
	else if ((pc == dftrace_pc_dli_end || pc == dftrace_pc_dli_hud_end) &&
		dftrace_current.profile_dli_count < DFTRACE_PROFILE_DLI_COUNT) {
		unsigned dli_index = dftrace_current.profile_dli_count;
		/* The hook runs before RTI. Include its fixed six NMOS 6502 cycles. */
		dftrace_current.profile_dli_end[dli_index] = dftrace_clock() + 6u;
		++dftrace_current.profile_dli_count;
	}
	if (dftrace_previous_pc != 0u && MEMORY_mem[dftrace_previous_pc] == 0x8du &&
		MEMORY_mem[(dftrace_previous_pc + 1u) & 0xffffu] == 0x02u &&
		MEMORY_mem[(dftrace_previous_pc + 2u) & 0xffffu] == 0xd4u &&
		MEMORY_mem[dftrace_dli_phase] == 0u) {
		++dftrace_current.engine_playfield_select_calls;
		if (dftrace_current.engine_playfield_select_calls == 1u) {
			dftrace_current.engine_playfield_select_scanline = ANTIC_ypos;
			dftrace_current.engine_playfield_select_cycle = ANTIC_XPOS;
			dftrace_current.engine_playfield_select_dlist = ANTIC_dlist;
			dftrace_current.engine_playfield_select_active_lo =
				MEMORY_mem[dftrace_active_dlist_lo];
		}
	}
	if (pc == dftrace_pc_entity_erase) {
		++dftrace_current.pickup_erase_calls;
		if (MEMORY_mem[dftrace_entity_screen_hi + 1u] != 0u)
			++dftrace_current.pickup_erase_writes;
		if (dftrace_current.pickup_erase_calls == 1u) {
			dftrace_current.pickup_erase_scanline = ANTIC_ypos;
			dftrace_current.pickup_erase_cycle = ANTIC_XPOS;
		}
	}
	else if (pc == dftrace_pc_after_entity_erase)
		dftrace_pickup_after_erase(&dftrace_current);
	else if (pc == dftrace_pc_entity_draw) {
		++dftrace_current.pickup_draw_calls;
		if (dftrace_current.pickup_draw_calls == 1u) {
			dftrace_current.pickup_draw_scanline = ANTIC_ypos;
			dftrace_current.pickup_draw_cycle = ANTIC_XPOS;
		}
	}
	if (pc == dftrace_pc_engine_copy) {
		++dftrace_current.engine_copy_calls;
		if (dftrace_current.engine_copy_calls == 1u) {
			dftrace_current.engine_copy_scanline = ANTIC_ypos;
			dftrace_current.engine_copy_cycle = ANTIC_XPOS;
		}
	}
	if (pc == dftrace_pc_world)
		dftrace_current.events |= DFTRACE_EVENT_WORLD;
	else if (pc == dftrace_pc_near)
		dftrace_current.events |= DFTRACE_EVENT_NEAR_STEP;
	else if (pc == dftrace_pc_far_erase)
		dftrace_current.events |= DFTRACE_EVENT_FAR_ERASE;
	else if (pc == dftrace_pc_far_step)
		dftrace_current.events |= DFTRACE_EVENT_FAR_STEP;
	else if (pc == dftrace_pc_hull)
		dftrace_current.events |= DFTRACE_EVENT_HULL;
	else if (pc == dftrace_pc_broadside)
		dftrace_current.events |= DFTRACE_EVENT_BROADSIDE;
	else if (pc == dftrace_pc_fighter_explosion)
		dftrace_current.events |= DFTRACE_EVENT_FIGHTER_EXPLOSION;
	else if (pc == dftrace_pc_capital_explosion)
		dftrace_current.events |= DFTRACE_EVENT_CAPITAL_EXPLOSION;
	else if (pc == dftrace_pc_music_tick)
		dftrace_current.events |= DFTRACE_EVENT_MUSIC_TICK;
	else if (pc == dftrace_pc_entity_spawn)
		dftrace_current.events |= DFTRACE_EVENT_ENTITY_SPAWN;
	else if (pc == dftrace_pc_entity_contact)
		dftrace_current.events |= DFTRACE_EVENT_ENTITY_CONTACT;
	else if (pc == dftrace_pc_entity_despawn)
		dftrace_current.events |= DFTRACE_EVENT_ENTITY_DESPAWN;
	else if (pc == dftrace_pc_entity_shot)
		dftrace_current.events |= DFTRACE_EVENT_ENTITY_SHOT;
	else if (pc == dftrace_pc_effect_spawn)
		dftrace_current.events |= DFTRACE_EVENT_EFFECT_SPAWN;
	else if (pc == dftrace_pc_effect_erase)
		dftrace_current.events |= DFTRACE_EVENT_EFFECT_ERASE;
	else if (pc == dftrace_pc_effect_update)
		dftrace_current.events |= DFTRACE_EVENT_EFFECT_UPDATE;
	else if (pc == dftrace_pc_effect_render)
		dftrace_current.events |= DFTRACE_EVENT_EFFECT_RENDER;
	else if (pc == dftrace_pc_interceptor_breakup_request) {
		unsigned slot = MEMORY_mem[dftrace_enemy_target_slot];
		if (slot == 0u)
			++dftrace_current.interceptor_breakup_request_slot0;
		else if (slot == 1u)
			++dftrace_current.interceptor_breakup_request_slot1;
	}
	else if (pc == dftrace_pc_interceptor_breakup_spawn) {
		dftrace_current.events |= DFTRACE_EVENT_INTERCEPTOR_BREAKUP_SPAWN;
		++dftrace_current.raider_transient_allocations;
		dftrace_raider_effect_generation_active = 1u;
		dftrace_raider_slot0_seen = 0u;
	}
	else if (pc == dftrace_pc_emitter_cleanup) {
		dftrace_first_writer_kill();
		dftrace_emitter_cleanup_begin(&dftrace_current);
	}
	else if (pc == dftrace_pc_emitter_cleanup_end)
		dftrace_emitter_cleanup_end(&dftrace_current);
	else if (pc == dftrace_pc_pickup_qualified_kill)
		dftrace_current.events |= DFTRACE_EVENT_PICKUP_QUALIFIED_KILL;
	else if (pc == dftrace_pc_pickup_collect)
		dftrace_current.events |= DFTRACE_EVENT_PICKUP_COLLECT;
	else if (pc == dftrace_pc_director_world)
		dftrace_current.events |= DFTRACE_EVENT_DIRECTOR_WORLD;
	else if (pc == dftrace_pc_director_request) {
		dftrace_current.events |= DFTRACE_EVENT_DIRECTOR_REQUEST;
		if (x_register == 3u) {
			unsigned slot;
			++dftrace_current.pickup_admission_requests;
			dftrace_current.pickup_attempt_sector = MEMORY_mem[dftrace_sector_state];
			dftrace_current.pickup_attempt_active_mask =
				MEMORY_mem[dftrace_entity_active_mask];
			dftrace_current.pickup_attempt_active_count =
				MEMORY_mem[dftrace_entity_active_count];
			dftrace_current.pickup_attempt_x = MEMORY_mem[dftrace_entity_x + 1u];
			dftrace_current.pickup_attempt_y = MEMORY_mem[dftrace_entity_y + 1u];
			dftrace_current.pickup_attempt_timer = MEMORY_mem[dftrace_entity_timer + 1u];
			for (slot = 0u; slot < 4u; ++slot) {
				dftrace_current.pickup_attempt_type[slot] =
					MEMORY_mem[dftrace_entity_type + slot];
				dftrace_current.pickup_attempt_state[slot] =
					MEMORY_mem[dftrace_entity_state + slot];
			}
			dftrace_current.pickup_attempt_director_phase =
				MEMORY_mem[dftrace_director_state];
			dftrace_current.pickup_attempt_director_intensity =
				MEMORY_mem[dftrace_director_state + 2u];
			dftrace_current.pickup_attempt_director_reaction =
				MEMORY_mem[dftrace_director_state + 3u];
			dftrace_current.pickup_attempt_director_recovery =
				MEMORY_mem[dftrace_director_state + 4u];
			dftrace_current.pickup_attempt_director_rng =
				MEMORY_mem[dftrace_director_state + 5u];
			dftrace_current.pickup_attempt_director_flags =
				MEMORY_mem[dftrace_director_state + 8u];
			dftrace_current.pickup_attempt_admission_frame =
				MEMORY_mem[dftrace_director_state + 9u];
			dftrace_current.pickup_attempt_gameplay_frame =
				MEMORY_mem[dftrace_gameplay_frame];
			dftrace_current.pickup_attempt_player_lifecycle =
				MEMORY_mem[dftrace_player_lifecycle];
		}
	}
	else if (pc == dftrace_pc_director_event)
		dftrace_current.events |= DFTRACE_EVENT_DIRECTOR_EVENT;

	if (dftrace_raider_effect_generation_active && !dftrace_raider_slot0_seen &&
		(MEMORY_mem[dftrace_effect_active_mask] & 1u) != 0u) {
		++dftrace_current.raider_slot0_activations;
		dftrace_raider_slot0_seen = 1u;
	}
	if (dftrace_raider_effect_generation_active && dftrace_raider_slot0_seen &&
		MEMORY_mem[dftrace_effect_active_mask] == 0u) {
		dftrace_raider_effect_generation_active = 0u;
		dftrace_raider_slot0_seen = 0u;
	}

	if (pc == dftrace_pc_end) {
		dftrace_current.fire_timer_value = MEMORY_mem[dftrace_fire_timer];
		dftrace_current.player_burst_state = MEMORY_mem[dftrace_player_burst_state];
		dftrace_current.player_burst_remaining = MEMORY_mem[dftrace_player_burst_state + 1u];
		dftrace_current.player_burst_timer = MEMORY_mem[dftrace_player_burst_state + 2u];
		dftrace_current.audf1 = POKEY_AUDF[POKEY_CHAN1];
		dftrace_current.audc1 = POKEY_AUDC[POKEY_CHAN1];
		dftrace_broad_compositor_event("frame_end", 0xffffffffu);
		dftrace_snapshot_flash(&dftrace_current);
		dftrace_snapshot_engine(&dftrace_current);
		dftrace_snapshot_muzzles(&dftrace_current);
		dftrace_first_writer_frame_end();
		dftrace_pickup_frame_end(&dftrace_current);
		dftrace_write_interceptor_projectiles(&dftrace_current);
		dftrace_write_sector_clock(&dftrace_current);
		dftrace_write_light(&dftrace_current);
		dftrace_write_player_pairshots(&dftrace_current);
		dftrace_current.end_clock = dftrace_clock();
		dftrace_current.end_host_frame = (unsigned) Atari800_nframes;
		dftrace_current.end_y = ANTIC_ypos;
		dftrace_current.end_x = ANTIC_XPOS;
		dftrace_frames[dftrace_count++] = dftrace_current;
		dftrace_active = 0;
	}
observe_done:
	dftrace_previous_pc = pc;
}

#endif
