.setcpu "6502"
.include "l2-abi.inc"
.include "asteroid-bonus-abi.inc"
.include "attract-abi.inc"
.export PAUSE_SCREEN_BACKUP, PAUSE_SCREEN_BYTES, STATE_MAIN_MENU
.export SKSTAT, KBCODE, STICK0, TRIG0, CONSOL, DIFFICULTY_MEDIUM, SCREEN
.export CAMPAIGN_INIT_SCREEN, CAMPAIGN_DEATH, L2_DISARM
.export attract_begin_frame_call, attract_init_call, attract_fire_gate_read
.export attract_weapon_fire_read, attract_death_call, frontend_menu_ready
.include "campaign-layout.inc"
.include "level-summary-layout.inc"
.include "campaign-abi.inc"

; Void Strike 65 0.1 vertical slice
; Target: stock Atari 65XE PAL, 64 KB

.export start
.export boot_return
.import __BROADSIDE_LOAD__, __BROADSIDE_RUN__
.import __STARFIELD_RUN__
.import __ENTITY_CODE_RUN__, __ENTITY_CODE_SIZE__
.import __ENTITY_STATE_RUN__, __ENTITY_STATE_SIZE__

.include "starfield.inc"
.include "menu-music.inc"
.include "gameplay-music-abi.inc"
.include "level-hull-block.inc"
.include "entity-effects.inc"
.assert WEAPON_PICKUP_SLOT = 1, error, "Asteroid bonus pickup equates require slot 1"
.include "loader-display-list.inc"
.include "frontend-h31.inc"
.include "director-abi.inc"
.include "life-capsule-layout.inc"
fighter_pickup_pmg_shape = FIGHTER_PICKUP_PMG_SHAPE

DIRECTOR_STATE_REACTION = $80F9
DIRECTOR_STATE_RECOVERY = $80FA
DIRECTOR_STATE_INTENSITY = $80F8
; Roadmap 4.6 step 2: $80F6 is the Director's SECTOR INDEX now. No ASM reads
; it - the retired provisional request wrapper was its last reader - so the name is
; gone with it and the address is documented in src/c/director.c.
DIRECTOR_STATE_FLAGS = $80FE
DIRECTOR_STATE_ADMISSION_FRAME = $80FF
DIRECTOR_FLAG_COMPLETE = $01
DIRECTOR_FLAG_FIRST_CAPITAL_ADMITTED = $40
DIRECTOR_FLAG_FIRST_CAPITAL_DUE = $80
DIRECTOR_HAZARD_INTERCEPTOR = 0
DIRECTOR_HAZARD_DEBRIS = 1
DIRECTOR_HAZARD_BROADSIDE = 2
DIRECTOR_HAZARD_PICKUP = 3
DIRECTOR_RETRY_FRAMES = 8
ACTIVE_GAMEPLAY_FRAME_LO = $4FF8
ACTIVE_GAMEPLAY_FRAME_HI = $4FF9
PROVISIONAL_CAPITAL_BROADSIDE_REACTION_ROWS = 12
integration_director_world_row = $4EFE
integration_active_gameplay_tick = $4FE9
integration_debris_spawn = $4F0D
integration_apply_allied_prow = $4F26
integration_apply_enemy_prow = $4F29
CAPITAL_SHELL_GLYPH_SOURCE = $4F98
render_capital_shell_overlay = $4FA0
integration_broadside_release = $4FDD
CAPITAL_PLAYER_COLLISION = $8B67

.import __A2_KERNEL_RUN__, __A2_KERNEL_SIZE__
.import __BOOT_STAGE2_LOAD__, __BOOT_STAGE2_RUN__, __BOOT_STAGE2_SIZE__
.import __BOOT_SPLASH_RUN__, __BOOT_SPLASH_SIZE__

; -----------------------------------------------------------------------------
; OS workspace and vectors

DOSVEC      = $000A
APPMHI      = $0014
BASICF      = $03F8         ; OS BASIC flag: 0 = enabled, non-zero = disabled
SDMCTL      = $022F         ; OS shadow of DMACTL, copied by the OS VBI
COLOR2      = $02C6         ; OS shadow of COLPF2
COLOR4      = $02C8         ; OS shadow of COLBK
VDSLST      = $0200
MEMLO       = $02E7
SIOV        = $E459
DDEVIC      = $0300
DUNIT       = $0301
DCOMND      = $0302
DSTATS      = $0303
DBUFLO      = $0304
DBUFHI      = $0305
DTIMLO      = $0306
DBYTLO      = $0308
DBYTHI      = $0309
DAUX1       = $030A
DAUX2       = $030B

; -----------------------------------------------------------------------------
; GTIA (write/read aliases share addresses)

HPOSP0      = $D000
HPOSP1      = $D001
HPOSP2      = $D002
HPOSP3      = $D003
HPOSM0      = $D004
HPOSM1      = $D005
HPOSM2      = $D006
HPOSM3      = $D007
SIZEP0      = $D008
SIZEP1      = $D009
SIZEP2      = $D00A
SIZEP3      = $D00B
SIZEM       = $D00C
GRAFP0      = $D00D
M0PL        = $D008
M1PL        = $D009
M2PL        = $D00A
M3PL        = $D00B
P0PL        = $D00C
TRIG0       = $D010
COLPM0      = $D012
COLPM1      = $D013
COLPM2      = $D014
COLPM3      = $D015
COLPF0      = $D016
COLPF1      = $D017
COLPF2      = $D018
COLPF3      = $D019
COLBK       = $D01A
PRIOR       = $D01B
GRACTL      = $D01D
HITCLR      = $D01E
CONSOL      = $D01F

; -----------------------------------------------------------------------------
; POKEY

AUDF1       = $D200
AUDC1       = $D201
AUDF2       = $D202
AUDC2       = $D203
AUDF3       = $D204
AUDC3       = $D205
AUDF4       = $D206
AUDC4       = $D207
AUDCTL      = $D208
KBCODE      = $D209         ; last key code POKEY's own scan latched
RANDOM      = $D20A
SKSTAT      = $D20F         ; bit 2: 0 = a key is down
SKCTL       = $D20F         ; write; bit 4 (async receive) stops channels 3+4
; fix/hardware-audio (docs/diagnostics/hardware-audio.md): the OS's SIO and the
; sector reader once left SKCTL = $13. Bit 4 is asynchronous receive mode, which
; on a real POKEY holds timers 3 and 4 in reset while no start bit arrives, so
; channels 3 and 4 were silent on hardware (Atari800 does not model the hold).
; $03 is the OS's power-on value: keyboard scan and debounce, serial mode %000.
SKCTL_AUDIO = $03

; -----------------------------------------------------------------------------
; PIA and ANTIC

STICK0      = $D300
PORTB       = $D301         ; bit 1: 0 = BASIC ROM mapped at $A000-$BFFF
DMACTL      = $D400
DLISTL      = $D402
DLISTH      = $D403
PMBASE      = $D407
CHBASE      = $D409
WSYNC       = $D40A
VCOUNT      = $D40B
NMIEN       = $D40E

; -----------------------------------------------------------------------------
; Reserved RAM

PMG_BASE    = $3800
; Roadmap 4.5M-M1: the packed starfield is staged as two independent LZ
; streams. Stream A reuses the consumed extension cold source below
; HYBRID_C_ARENA ($7BD0, 4.5M-M3); stream B uses idle boot-time RAM after the GLUE hold, inside the
; resident staging interval that unpack_resident_runtime has consumed and that
; nothing writes before gameplay init. Neither stream touches $7BD0-$7F2A.
STARFIELD_STAGING = $7810
STARFIELD_STAGING_BYTES = $03C0
STARFIELD_STAGING_B = $81FA
STARFIELD_STAGING_B_BYTES = $03C0
BOOT_A2_STAGING = $7F2B
PACKED_RESIDENT_STAGING = $8100
PAUSE_SCREEN_BACKUP = STARFIELD_STAGING
PAUSE_SCREEN_BYTES = $03C0
; VS65-16 (owner decision 2026-11-19, "S everywhere + PMG"): since VS65-8 S
; the display lists start at their header, so every playfield and HUD line is
; one scanline higher than the logical Y the game keeps (the old scanline).
; Single-line PMG has no vertical delay, so a plane's row for logical Y is
; byte Y - PMG_Y_SHIFT: the row bases below carry the shift, so every
; `sta PLAYERn,y` follows the characters at 0 B and 0 cycles (a `lda
; MISSILES,y` now crosses a page: +1 cycle a line). Whole-plane loops and
; operands whose low byte is patched with a line use the page itself
; (PMG_BASE + $300 ... $700; the overlays' *_PAGE): $3800-$3AFF is code.
PMG_Y_SHIFT = 1
MISSILES    = PMG_BASE + $0300 - PMG_Y_SHIFT
PLAYER0     = PMG_BASE + $0400 - PMG_Y_SHIFT
PLAYER1     = PMG_BASE + $0500 - PMG_Y_SHIFT
PLAYER2     = PMG_BASE + $0600 - PMG_Y_SHIFT
PLAYER3     = PMG_BASE + $0700 - PMG_Y_SHIFT
SCREEN      = $4000
CHARSET     = $4400
FRONTEND_CHARSET = $4800

; Roadmap 4.3: the sector reader's fixed entry vectors at the base of the
; window. The reader is its own link (plan 4 [C5]), so main.s reaches it
; through these addresses rather than through a symbol; the reader asserts
; that its vector table really sits at $A000. Hooking START GAME here costs
; MAIN nothing: `jmp start_gameplay` and `jmp SECTOR_READER_ENTRY` are both
; three bytes.
SECTOR_READER_ENTRY = $A000     ; teardown, loader screen, read, start_gameplay
SECTOR_READER_LOAD  = $A003     ; A = level id (roadmap 4.9)
SECTOR_READER_READ_RUN = $A006  ; X = overlay run (M5a-S1, owner Q11)
SECTOR_READER_FAILURE_SCREEN = $A0D0
OVERLAY_MENU_DATA = 10
SECTOR_READER_DRAIN = $A009     ; reserved for roadmap 4.9
; M5a-S2 (docs/plans/m5-loading-boss.md §4.8.2): the level-summary stat hooks,
; behind the reader's fixed vectors. Every site below is an operand-only
; re-point, so no byte moves in a full segment and none lands in the initial
; block (owner decision 27, answer Q13).
SECTOR_READER_STATS_FIGHTER        = $A00C  ; pre-wait LIFE colour and shot/hit scan
SECTOR_READER_STATS_CAPITAL        = $A00F  ; capital frames; the level's end
SECTOR_READER_STATS_KILL           = $A012  ; a kill's HUD refresh
SECTOR_READER_STATS_DEBRIS_SHOT    = $A015  ; a debris destroyed by a shot (Q14)
SECTOR_READER_STATS_DEBRIS_CONTACT = $A018  ; a debris destroyed by contact
SECTOR_READER_STATS_LIGHT_HIT      = $A01B  ; a Light hit by a PairShot
.export ACTIVE_GAMEPLAY_FRAME_LO
HUD_CHARSET = $5000
CAPITAL_HULL_RUNTIME_ALLIED = $4C00
CAPITAL_HULL_RUNTIME_ENEMY  = $4D20
CAPITAL_HULL_RUNTIME_END    = $4E40
BROAD_STATE_BASE            = $4E40
BROAD_STATE                 = BROAD_STATE_BASE       ; 3 B
BROAD_OWNER                 = BROAD_STATE+$03        ; 3 B
BROAD_TURRET                = BROAD_OWNER+$03        ; 3 B
BROAD_X                     = BROAD_TURRET+$03       ; 3 B
BROAD_Y                     = BROAD_X+$03            ; 3 B
BROAD_TIMER                 = BROAD_Y+$03            ; 3 B
BROAD_PREV_Y                = BROAD_TIMER+$03        ; 3 B
BROAD_PREV_H                = BROAD_PREV_Y+$03       ; 3 B
BROAD_COLLISION             = BROAD_PREV_H+$03       ; 3 B
BROAD_SCHEDULE_TIMER        = BROAD_COLLISION+$03
BROAD_SCHEDULE_INDEX        = BROAD_SCHEDULE_TIMER+$01
BROAD_PLAYER_HEALTH         = BROAD_SCHEDULE_INDEX+$01
BROAD_DAMAGE_COOLDOWN       = BROAD_PLAYER_HEALTH+$01
BROAD_DEATH_TIMER           = BROAD_DAMAGE_COOLDOWN+$01
BROAD_ALLIED_HITS           = BROAD_DEATH_TIMER+$01
BROAD_ENEMY_HITS            = BROAD_ALLIED_HITS+$01
BROAD_WORK_SLOT             = BROAD_ENEMY_HITS+$01
BROAD_WORK_COUNT            = BROAD_WORK_SLOT+$01
BROAD_WORK_VALUE            = BROAD_WORK_COUNT+$01
BROAD_DAMAGE_APPLIED        = BROAD_WORK_VALUE+$01
BROAD_LAUNCH_USED           = BROAD_DAMAGE_APPLIED+$01
BROAD_M0_COLLISION          = BROAD_LAUNCH_USED+$01
BROAD_P0_COLLISION          = BROAD_M0_COLLISION+$01
BROAD_ROW_LO                = BROAD_P0_COLLISION+$01  ; 3 B
BROAD_ROW_HI                = BROAD_ROW_LO+$03        ; 3 B
BROAD_VISIBLE_SCROLLS       = BROAD_ROW_HI+$03
BROAD_STATE_END             = BROAD_VISIBLE_SCROLLS+$01
DIFFICULTY_SETTING          = BROAD_STATE_END        ; 1 B, persists across frontend states
FRONTEND_PERSISTENT_END     = DIFFICULTY_SETTING+$01
HULL_SCROLL_ACCUMULATOR     = FRONTEND_PERSISTENT_END
BROAD_RASTER_TOP            = HULL_SCROLL_ACCUMULATOR+$01 ; 3 B, final capture rows
; The launch flash overlays one turret-muzzle cell for four frames. Like the
; tracked-muzzle overlay it must return that cell's own prior content, not a
; per-turret constant, so each slot carries its own one-byte backing.
BROAD_FLASH_BACKING         = BROAD_RASTER_TOP+$03    ; 3 B, pre-flash cell content
BROAD_MISSILE_SIZES         = BROAD_FLASH_BACKING+$03 ; capital's write-only SIZEM shadow
CORRIDOR_BOUNDARY_ROWS      = CAPITAL_HULL_VISIBLE_ROWS
; The original 23+23 bytes remain a compatibility hole so every following
; resident-state address stays fixed. Expanded boundary backing lives beside
; the high-RAM ring tables after cold staging.
CORRIDOR_BOUNDARY_LEFT      = PLAYFIELD_RING_STATE_END
CORRIDOR_BOUNDARY_RIGHT     = CORRIDOR_BOUNDARY_LEFT+CORRIDOR_BOUNDARY_ROWS
; Rows one and two of the old boundary cache are no longer shifted in the hot
; path.  They retain two per-muzzle backing bytes while row zero remains the
; authoritative freshly generated boundary value for a newly tracked muzzle.
MUZZLE_BACKING              = CORRIDOR_BOUNDARY_LEFT+$01 ; 2 B, allied/enemy
; Reuse the retired boundary rows. Only side cells 0..8/31..39 are cached;
; the historical RIGHT row-zero byte aliases unused centre cell 25.
PREPARED_HULL_ROW           = CORRIDOR_BOUNDARY_LEFT+$03 ; 40 B
PREPARED_HULL_LO            = PREPARED_HULL_ROW+40
PREPARED_HULL_HI            = PREPARED_HULL_LO+1
PREPARED_HULL_SECTOR        = PREPARED_HULL_LO+2
PREPARED_HULL_RING_LO       = PREPARED_HULL_LO+3
.assert PREPARED_HULL_RING_LO < CORRIDOR_BOUNDARY_RIGHT+CORRIDOR_BOUNDARY_ROWS, error, "prepared hull exceeds retired backing"
.export PREPARED_HULL_ROW, PREPARED_HULL_SECTOR
.export STAR_RNG_STATE
CORRIDOR_PHASE_HI           = CORRIDOR_BOUNDARY_RIGHT+CORRIDOR_BOUNDARY_ROWS
HULL_DRAW_ROW_LO            = CORRIDOR_PHASE_HI+$01
HULL_DRAW_ROW_HI            = HULL_DRAW_ROW_LO+$01
; The sparse white near layer reuses the head of the retired 29-record far
; pool. Four fixed records keep row/column and the last rendered physical
; address. They claim blank cells, so CH_SPACE is their complete lower-layer
; contract and no per-record backing byte is needed.
STAR_NEAR_ROW               = HULL_DRAW_ROW_HI+$01
STAR_NEAR_COLUMN            = STAR_NEAR_ROW+STAR_NEAR_CAPACITY
STAR_NEAR_SCREEN_LO         = STAR_NEAR_COLUMN+STAR_NEAR_CAPACITY
STAR_NEAR_SCREEN_HI         = STAR_NEAR_SCREEN_LO+STAR_NEAR_CAPACITY
STAR_NEAR_STATE_END         = STAR_NEAR_SCREEN_HI+STAR_NEAR_CAPACITY
BROAD_TURRET_FIRED          = HULL_SCROLL_ACCUMULATOR+$2F
BROAD_FLASH_TIMER           = BROAD_TURRET_FIRED+CAPITAL_HULL_TURRET_COUNT ; 3 B
CAPITAL_SECTOR_STATE        = BROAD_FLASH_TIMER+$03
CAPITAL_SECTOR_DRAIN_ROWS   = CAPITAL_SECTOR_STATE+$01
PLAYER_CONTACT_ROWS         = CAPITAL_SECTOR_DRAIN_ROWS+$01
PLAYER_CONTACT_LEFT         = PLAYER_CONTACT_ROWS+$01
PLAYER_CONTACT_RIGHT        = PLAYER_CONTACT_LEFT+$01
PLAYER_LIFECYCLE            = PLAYER_CONTACT_RIGHT+$01
PLAYER_LIVES                = PLAYER_LIFECYCLE+$01
RESPAWN_INVULNERABLE_TIMER  = PLAYER_LIVES+$01
RESPAWN_BLINK_FRAME         = RESPAWN_INVULNERABLE_TIMER+$01
CAPITAL_EXPLOSION_TIMER     = RESPAWN_BLINK_FRAME+$01 ; 2 B, one per target hull
CAPITAL_EXPLOSION_ROW_LO    = CAPITAL_EXPLOSION_TIMER+$02 ; 2 B
CAPITAL_EXPLOSION_ROW_HI    = CAPITAL_EXPLOSION_ROW_LO+$02 ; 2 B
CAPITAL_EXPLOSION_COLUMN    = CAPITAL_EXPLOSION_ROW_HI+$02 ; 2 B
CAPITAL_EXPLOSION_BACKUP    = CAPITAL_EXPLOSION_COLUMN+$02 ; 2 * 3 * 3 B
CAPITAL_EXPLOSION_SOUND_TIMER = CAPITAL_EXPLOSION_BACKUP+$12
ENGINE_ANIMATION_TIMER      = CAPITAL_EXPLOSION_SOUND_TIMER+$01
ENGINE_ANIMATION_PHASE      = ENGINE_ANIMATION_TIMER+$01
ENEMY_ARCHETYPE             = ENGINE_ANIMATION_PHASE+$01
INTERCEPTOR_MOVE_ACCUMULATOR     = ENEMY_ARCHETYPE+$01
ENEMY_ACTIVE                = INTERCEPTOR_MOVE_ACCUMULATOR+$01
; Four legacy scalar bytes stay reserved so the following reviewed resident
; addresses do not move. Raider member state lives in the projectile BSS,
; where the former single-enemy fields can be indexed without consuming ZP.
ENEMY_LEGACY_STATE          = ENEMY_ACTIVE+$01
GAMEPLAY_RESIDENT_END       = ENEMY_LEGACY_STATE+$03

; The production starfield is four sparse white overlays only. The former
; 116-byte far pool and 58-byte address cache remain reclaimed. Two scalar
; bytes track the near fine-Y phase and whether its coarse row and the ring
; moved in the current iteration; downstream reviewed addresses stay fixed.
STAR_RNG_STATE               = GAMEPLAY_RESIDENT_END
STAR_NEAR_RING_ADVANCED      = STAR_RNG_STATE+$01
STAR_NEAR_FINE_PHASE         = STAR_NEAR_RING_ADVANCED+$01
STARFIELD_COMPAT_STATE       = STAR_NEAR_FINE_PHASE+$01
STARFIELD_STATE_END          = STARFIELD_COMPAT_STATE+$03
; The first gameplay DLI is the one event that occurs exactly once in every
; physical PAL display frame in both fighter and capital sectors. Two bytes
; from the already-reserved compatibility tail turn it into a token consumed
; once by the gameplay loop, independently of its later publication anchor.
PHYSICAL_PAL_FRAME_ID        = STARFIELD_COMPAT_STATE
GAMEPLAY_PAL_FRAME_CONSUMED  = STARFIELD_COMPAT_STATE+$01
SESSION_SCORE_COMPAT_BYTES   = 2
MUZZLE_ROW_DOMAIN            = STARFIELD_STATE_END          ; 2 B, fixed divider/ring
SESSION_SCORE_COMPAT_END     = MUZZLE_ROW_DOMAIN+SESSION_SCORE_COMPAT_BYTES
MUSIC_ACTIVE                 = SESSION_SCORE_COMPAT_END
MUSIC_ROW_TIMER              = MUSIC_ACTIVE+$01
MUSIC_SEQUENCE_INDEX         = MUSIC_ROW_TIMER+$01
MUSIC_PATTERN_ROW            = MUSIC_SEQUENCE_INDEX+$01
; The gameplay player's voice state, two bytes each, indexed by channel.
; Music v2 §10.2 replaced the v1 player's cached AUDF/AUDC pairs and its packed
; row scratch with these; the block is byte-for-byte the same size and the same
; addresses. GAME_MUSIC_AGE holds the envelope cursor, $FF while resting.
GAME_MUSIC_COLUMN            = MUSIC_PATTERN_ROW+$01        ; 2 B, column offset per channel
GAME_MUSIC_DIVIDER           = GAME_MUSIC_COLUMN+$02        ; 2 B, the note each voice holds
GAME_MUSIC_AGE               = GAME_MUSIC_DIVIDER+$02       ; 2 B, envelope cursor / $FF
MUSIC_TRANSIENT_STATE_END    = GAME_MUSIC_AGE+$02
GAME_MUSIC_ENABLED           = MUSIC_TRANSIENT_STATE_END
MUSIC_STATE_END              = GAME_MUSIC_ENABLED+$01
MUZZLE_VISIBLE_ROW           = MUSIC_STATE_END             ; 2 B, allied/enemy
MUZZLE_SCREEN_LO             = MUZZLE_VISIBLE_ROW+$02       ; 2 B exact overlay pointer
MUZZLE_SCREEN_HI             = MUZZLE_SCREEN_LO+$02         ; 2 B, zero means inactive
MUZZLE_TRACKING_STATE_END    = MUZZLE_SCREEN_HI+$02
TOP_SCORE_RECORD_COUNT       = 10
TOP_SCORE_RECORD_BYTES       = 3
TOP_SCORE_STORAGE_COUNT      = TOP_SCORE_RECORD_COUNT
TOP_SCORE_TABLE_BYTES        = TOP_SCORE_STORAGE_COUNT*TOP_SCORE_RECORD_BYTES
TOP_SCORE_TABLE              = MUZZLE_TRACKING_STATE_END
TOP_SCORE_TABLE_LO           = TOP_SCORE_TABLE
TOP_SCORE_TABLE_HI           = TOP_SCORE_TABLE_LO+TOP_SCORE_STORAGE_COUNT
; LO/HI abut integration glue. The third column lives between the checked
; campaign overlay and the BOOST HUD backing.
TOP_SCORE_TABLE_END          = TOP_SCORE_TABLE_HI+TOP_SCORE_STORAGE_COUNT
TOP_SCORE_TABLE_TOP          = $5E00
TOP_SCORE_TABLE_TOP_END      = TOP_SCORE_TABLE_TOP+TOP_SCORE_STORAGE_COUNT
SESSION_SCORE_STATE_END      = TOP_SCORE_TABLE_END

.export MUZZLE_ROW_DOMAIN, MUZZLE_VISIBLE_ROW, MUZZLE_SCREEN_LO, MUZZLE_SCREEN_HI
.export MUZZLE_BACKING
.export CORRIDOR_BOUNDARY_LEFT, CORRIDOR_BOUNDARY_RIGHT, BROAD_TURRET_FIRED
; Build/debug tooling reads these symbols from the linker label file. Exporting
; constants has no runtime footprint and avoids duplicating the resident-state
; layout in a host-side wall-clock tracer.
.export BROAD_STATE, BROAD_TURRET, BROAD_ROW_LO, BROAD_ROW_HI, BROAD_FLASH_TIMER
.export BROAD_RASTER_TOP, BROAD_FLASH_BACKING
.export BROAD_DAMAGE_COOLDOWN, BROAD_DAMAGE_APPLIED
.export BROAD_TIMER, BROAD_WORK_SLOT, BROADSIDE_SCREEN_TOP, PLAYER_COLLISION_WIDTH
.export PLAYER_X_MIN, CAPITAL_HULL_ALLIED_PROW_EDGE_CODE, CAPITAL_HULL_ALLIED_ENGINE_CODE, BROAD_VISIBLE_SCROLLS
.export CAPITAL_HULL_GLYPH_BASE, CAPITAL_HULL_ENEMY_SURFACE_BASE
.export CAPITAL_HULL_SECTOR_MODULE_COUNT, CAPITAL_HULL_SECTOR_ROWS
.export CORRIDOR_LEFT_HPOS, CORRIDOR_RIGHT_HPOS, PLAYER_Y_MAX
.export ENTITY_CORRIDOR_LEFT_HPOS, ENTITY_CORRIDOR_RIGHT_HPOS, WEAPON_PICKUP_WIDTH_HPOS
.export CAPITAL_HULL_STATE_DRAIN, CAPITAL_HULL_STATE_OPEN
.export DIFFICULTY_SETTING, CAPITAL_SECTOR_STATE, PLAYER_LIFECYCLE
.export CAPITAL_EXPLOSION_TIMER, CAPITAL_EXPLOSION_SOUND_TIMER, ENEMY_ACTIVE
.export ENEMY_ARCHETYPE, ENEMY_HP, ENEMY_PENDING_DAMAGE, ENEMY_PENDING_SOURCE
.export ENEMY_MEMBER_STATE, ENEMY_X, ENEMY_Y, ENEMY_VELOCITY_X
.export ENEMY_MOVE_ACCUMULATOR, ENEMY_MANEUVER_STATE, ENEMY_MANEUVER_TIMER
.export ENEMY_BEHAVIOUR_PHASE, ENEMY_LIVE_COUNT
.export WEAPON_PICKUP_COLD_STAGING
.export STAR_NEAR_RING_ADVANCED, STAR_NEAR_FINE_PHASE
.export PHYSICAL_PAL_FRAME_ID, GAMEPLAY_PAL_FRAME_CONSUMED
.export STAR_NEAR_ROW, STAR_NEAR_COLUMN, STAR_NEAR_SCREEN_LO, STAR_NEAR_SCREEN_HI
.export MUSIC_ACTIVE
.export TOP_SCORE_TABLE, TOP_SCORE_TABLE_LO, TOP_SCORE_TABLE_HI, TOP_SCORE_TABLE_END
.export TOP_SCORE_RECORD_COUNT, TOP_SCORE_RECORD_BYTES, TOP_SCORE_STORAGE_COUNT
.export TOP_SCORE_TABLE_BYTES
.export TOP_SCORE_TABLE_TOP, TOP_SCORE_TABLE_TOP_END

.assert SESSION_SCORE_STATE_END <= $5000, error, "score table, music and muzzle state exceed reclaimed loader RAM"

.include "fighter-weapons.inc"
.include "weapon-roles-abi.inc"

; A2 hybrid-ring runtime contract. HUD and divider LMS operands are immutable;
; only the rows below the divider participate in the ring. Both display lists
; remain together on page $7F for atomic DLISTL publication. The expanded
; physical ring and lookup/state bytes reuse post-loader RAM at $8140.
; M6 stage 1b (journal §BK 1, docs/plans/m6-gauges.md §2.2): a list is the
; divider, the 27 ring rows, the HUD's line after them (240-247) and a JMP to
; the lists' one shared header right before list A: 7 blank lines with the
; first DLI on line 15 ($E0), which falls into list A's divider (the boss
; sector's list) unless the DLI continues at the active list's. The HUD's
; last line is ANTIC's last (247): vertical blank begins at 248 before ANTIC
; can fetch another instruction, so a JVB there would only run at line 8 of
; the next frame and blank that whole frame. The JMP waits there instead and
; is line 8's one blank line (the 7 + 1 of the HUD's old place); every
; display install therefore enters at a list's JMP (PLAYFIELD_DLIST_ENTRY).
; The lists keep their 90 B; the header's byte moved list A and B one up and
; HYBRID_LIGHT_SLOTS with them, into its one free byte.
PLAYFIELD_RING_ROWS = GAMEPLAY_SCREEN_ROWS-1
PLAYFIELD_DLIST_RING_OFFSET = 3
PLAYFIELD_DLIST_HUD_OFFSET = PLAYFIELD_DLIST_RING_OFFSET+PLAYFIELD_RING_ROWS*3
PLAYFIELD_DLIST_BYTES = PLAYFIELD_DLIST_HUD_OFFSET+3+3
; The cold starfield stream may temporarily cross this address; the display
; lists are initialized only after the packed stream has been published.
PLAYFIELD_DLIST_HEADER = $7F10
PLAYFIELD_DLIST_A = PLAYFIELD_DLIST_HEADER+1
PLAYFIELD_DLIST_B = PLAYFIELD_DLIST_A+PLAYFIELD_DLIST_BYTES
PLAYFIELD_DLIST_END = PLAYFIELD_DLIST_B+PLAYFIELD_DLIST_BYTES
; A display install's DLISTL. VS65-8 candidate S (AHRM §4.6, "hi-res last
; scan line"): with the HUD's ANTIC 2 line on 240-247 and the playfield width
; on, real ANTIC sends a hi-res pattern instead of vertical sync and a PAL set
; rolls (Atari800 does not model it). An install now enters at the shared
; header itself, so ANTIC runs it on lines 8-14 (the first DLI on line 14),
; the divider on 15-22, the ring on 23-238 and the HUD on 239-246; the list's
; JMP is then fetched on line 247, a blank line, and the next frame starts at
; the header again. Every playfield line is one scanline higher; PMG is not
; moved. The first DLI continues at the active list's divider (in the boss
; sector A is the list, right after the header).
PLAYFIELD_DLIST_ENTRY = PLAYFIELD_DLIST_HEADER
PLAYFIELD_ROW_LO = GAMEPLAY_RING_SCREEN_END
PLAYFIELD_ROW_HI = PLAYFIELD_ROW_LO+PLAYFIELD_RING_ROWS
PLAYFIELD_ACTIVE_DLIST_LO = PLAYFIELD_ROW_HI+PLAYFIELD_RING_ROWS
PLAYFIELD_NEXT_DLIST_LO = PLAYFIELD_ACTIVE_DLIST_LO+$01
PLAYFIELD_RING_FLAGS = PLAYFIELD_NEXT_DLIST_LO+$01
PLAYFIELD_BROAD_ROW = PLAYFIELD_RING_FLAGS+$01
PLAYFIELD_CAPITAL_EXPLOSION_ROW = PLAYFIELD_BROAD_ROW+BROADSIDE_SLOT_COUNT
PLAYFIELD_PREBUILD_PENDING = PLAYFIELD_CAPITAL_EXPLOSION_ROW+$02
PLAYFIELD_RING_STATE_END = PLAYFIELD_PREBUILD_PENDING+$01

.assert GAMEPLAY_SCREEN_ROWS = 28, error, "display requires divider plus 27 gameplay rows"
.assert PLAYFIELD_RING_ROWS = 27, error, "hybrid ring must exclude the fixed divider"
.assert PLAYFIELD_DLIST_BYTES = 90, error, "expanded per-row LMS display list size changed"
.assert PLAYFIELD_DLIST_END = $7FC5, error, "the display lists must end where HYBRID_LIGHT_SLOTS begins"
.assert >PLAYFIELD_DLIST_ENTRY = >PLAYFIELD_DLIST_A, error, "the display install's entry must share the lists' page"
.assert >PLAYFIELD_DLIST_HEADER = >PLAYFIELD_DLIST_A, error, "the lists' header must share their page"
.assert >PLAYFIELD_DLIST_A = >PLAYFIELD_DLIST_B, error, "hybrid display lists must share one page"
.assert PLAYFIELD_DLIST_END <= $8000, error, "expanded display lists overlap entity/effects RAM"
.assert PLAYFIELD_RING_STATE_END <= WEAPON_PICKUP_RUNTIME, error, "expanded ring overlaps pickup runtime"
.assert HULL_DRAW_ROW_HI+$01 <= WEAPON_PICKUP_RUNTIME, error, "expanded hull coordinate state overlaps pickup runtime"
.export PLAYFIELD_DLIST_A, PLAYFIELD_DLIST_B, PLAYFIELD_ROW_LO, PLAYFIELD_ROW_HI, PLAYFIELD_DLIST_ENTRY
.export PLAYFIELD_DLIST_HEADER
.export PLAYFIELD_RING_ROWS
.export PLAYFIELD_ACTIVE_DLIST_LO, PLAYFIELD_NEXT_DLIST_LO, PLAYFIELD_RING_FLAGS
.export PLAYFIELD_BROAD_ROW, PLAYFIELD_CAPITAL_EXPLOSION_ROW
.export PLAYFIELD_PREBUILD_PENDING, PLAYFIELD_RING_STATE_END
.export CORRIDOR_PHASE_HI, HULL_DRAW_ROW_LO, HULL_DRAW_ROW_HI

BROAD_FREE    = 0
BROAD_WARNING = 1
BROAD_FLYING  = 2
BROAD_IMPACT  = 3
BROAD_INTERCEPTOR_PULSE = 4
MUZZLE_DOMAIN_FIXED = 0
MUZZLE_DOMAIN_RING  = 1
PLAYER_ALIVE                = 0
PLAYER_DYING                = 1
PLAYER_RESPAWN_INVULNERABLE = 2
PLAYER_GAME_OVER            = 3
OWNER_ALLIED  = 0
OWNER_ENEMY   = 1
OWNER_INTERCEPTOR  = 2
DAMAGE_PLAYER_PROJECTILE = 0
DAMAGE_PLAYER_CONTACT    = 1
DAMAGE_CAPITAL_HOSTILE     = 2
DAMAGE_CAPITAL_ALLIED  = 3
DAMAGE_ENEMY_PROJECTILE  = 4
DAMAGE_CLEANUP           = 5
FIGHTER_PROJECTILE_FREE   = 0
FIGHTER_PROJECTILE_PLAYER_FIGHTER  = 1
FIGHTER_PROJECTILE_INTERCEPTOR = 2
FIGHTER_PROJECTILE_INTERCEPTOR_EMITTER_MASK = $01
FIGHTER_PROJECTILE_INTERCEPTOR_P1 = FIGHTER_PROJECTILE_INTERCEPTOR
FIGHTER_PROJECTILE_INTERCEPTOR_P2 = FIGHTER_PROJECTILE_INTERCEPTOR|FIGHTER_PROJECTILE_INTERCEPTOR_EMITTER_MASK
FIGHTER_PROJECTILE_SPREAD_CENTER = $10
FIGHTER_PROJECTILE_SPREAD_RIGHT = $20
FIGHTER_PROJECTILE_SPREAD_LEFT = $40
FIGHTER_PROJECTILE_SPREAD_DIRECTION_MASK = FIGHTER_PROJECTILE_SPREAD_LEFT|FIGHTER_PROJECTILE_SPREAD_RIGHT
FIGHTER_PROJECTILE_SPREAD_TYPE_MASK = FIGHTER_PROJECTILE_SPREAD_CENTER|FIGHTER_PROJECTILE_SPREAD_DIRECTION_MASK
.assert WEAPON_ROLES_RAPID_TAG & (FIGHTER_PROJECTILE_SPREAD_TYPE_MASK | FIGHTER_PROJECTILE_PLAYER_FIGHTER) = 0, error, "Rapid tag must have its own player-shot bit"
FIGHTER_PROJECTILE_RENDER_ID_SPREAD_CENTER = FIGHTER_PROJECTILE_PLAYER_FIGHTER|FIGHTER_PROJECTILE_SPREAD_CENTER
FIGHTER_PROJECTILE_RENDER_ID_SPREAD_LEFT = FIGHTER_PROJECTILE_PLAYER_FIGHTER|FIGHTER_PROJECTILE_SPREAD_LEFT
FIGHTER_PROJECTILE_RENDER_ID_SPREAD_RIGHT = FIGHTER_PROJECTILE_PLAYER_FIGHTER|FIGHTER_PROJECTILE_SPREAD_RIGHT
DIFFICULTY_EASY   = 0
DIFFICULTY_MEDIUM = 1
DIFFICULTY_HARD   = 2
DIFFICULTY_DEFAULT = DIFFICULTY_MEDIUM

CONSOL_OPTION_MASK = $04

MISSILE_M0_MASK = $03
MISSILE_M0_CLEAR_MASK = $FC
BROADSIDE_DOUBLE_SIZES = $54
BROADSIDE_WARNING_COLOUR = $1C
BROADSIDE_WARNING_Y_MAX = GAMEPLAY_BOTTOM-9
; The display's first line (the HUD's until M6 stage 1b; the broadside's clip
; is the display's, not the HUD's).
BROADSIDE_SCREEN_TOP = 8
BROADSIDE_PLAYFIELD_TOP = GAMEPLAY_TOP
GAMEPLAY_FIRST_SCREEN_ROW = 1
GAMEPLAY_SCREEN = SCREEN+GAMEPLAY_FIRST_SCREEN_ROW*40
GAMEPLAY_DIVIDER_SCREEN = GAMEPLAY_SCREEN
GAMEPLAY_RING_SCREEN = $8140
GAMEPLAY_RING_SCREEN_END = GAMEPLAY_RING_SCREEN+PLAYFIELD_RING_ROWS*40
GAMEPLAY_SCREEN_END = GAMEPLAY_RING_SCREEN_END
BROADSIDE_SLOT_COUNT = 3
ENEMY_SLOT_COUNT = 1
ENEMY_SLOT_INDEX = 0
ENEMY_INACTIVE = 0
ENEMY_ACTIVE_STATE = 1
ENEMY_EXPLODING_STATE = 2
ENEMY_MOVEMENT_RAIDER_CROSS_PURSUIT = 0
ENEMY_FIRE_RAIDER_PAIR_BURST = 1
ENEMY_RENDERER_TWO_HEAVY_PMG = 1
; EnemyArchetype weapon_class ids, mirrored from src/c/enemy-archetype.h
; (tests/source-contracts.test.mjs cross-checks them). A hostile PairShot slot
; stores ACTIVE = owner bits 0-2 | (weapon_class << 3); the renderer publishes
; class c as glyph 89+c (left phase) or 99+c (right phase), so projectile
; colour and shape follow the weapon class, never the emitter hull colour.
; The class also owns its movement rate (hostile_weapon_step_masks).
ENEMY_WEAPON_PULSE = 1
ENEMY_WEAPON_LASER = 2
ENEMY_WEAPON_BOMBER = 3
FIGHTER_PROJECTILE_WEAPON_CLASS_SHIFT = 3
HOSTILE_WEAPON_GLYPH_BASE = INTERCEPTOR_PROJECTILE_GLYPH_BASE-1
RAIDER_PMG_SLOT_COUNT = 2
RAIDER_PMG_LAST_SLOT = RAIDER_PMG_SLOT_COUNT-1
RAIDER_PMG_CROSS_FRAMES = 48
RAIDER_PMG_START_X_0 = 88
RAIDER_PMG_START_X_1 = 152
RAIDER_PMG_SPAWN_Y = GAMEPLAY_TOP-ENEMY_RELEASE_FRAME_HEIGHT
RAIDER_PMG_START_Y_0 = 48
RAIDER_PMG_START_Y_1 = 96
; Sentinel "previous Y" handed to draw_enemy_member by the two full-draw
; callers to force the body copy. A drawn member's Y always lies in
; [0, GAMEPLAY_BOTTOM), so $FF never compares equal to a live member's Y.
ENEMY_Y_NEVER = $FF
FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT = 0
FIGHTER_EXPLOSION_ENEMY_SLOT = 1
PLAYER_HEALTH_UNITS = 10
CAPITAL_DAMAGE_UNITS = 2
ENEMY_PULSE_DAMAGE_UNITS = 1
DEBRIS_DAMAGE_EASY = 2
DEBRIS_DAMAGE_MEDIUM = 5
DEBRIS_DAMAGE_HARD = 7
; VS65-134: Light body contact and capital damage by difficulty. The values
; are computed in apply_light_contact_damage (ENTITY_CODE) and
; apply_broadside_player_damage (hole B); the asserts below bind the
; arithmetic to these numbers.
LIGHT_CONTACT_DAMAGE_EASY = 3
LIGHT_CONTACT_DAMAGE_MEDIUM = 5
LIGHT_CONTACT_DAMAGE_HARD = 7
CAPITAL_DAMAGE_EASY = 1
CAPITAL_DAMAGE_MEDIUM = 2
CAPITAL_DAMAGE_HARD = 2
; Capital damage runs only in fighter play, so it lives in the level image's
; hole B behind level_look_hook (src/hybrid/light-kernel.s, which asserts this
; pin). Every capital caller keeps the name: shells, hull and fragment contact
; (BROADSIDE) and L2 island contact (src/hybrid/l2.s).
apply_broadside_player_damage = $A9F5
.export apply_broadside_player_damage, apply_scaled_player_damage
; Packed BCD, difficulty-independent. Debris is an obstacle, not an enemy:
; the value stays an order below the Bomber's $50 so clearing debris cannot
; compete with killing enemies.
DEBRIS_SCORE = $25
ENEMY_VISIBLE_BOTTOM_EXCLUSIVE = GAMEPLAY_BOTTOM

PLAYER_H    = 16
PLAYER_COLLISION_WIDTH = 8
; The PlayerFighter's eight PMG bits are rendered double-width, so player/debris and
; capital-shell contact own the complete visible 16-HPOS horizontal envelope.
; Narrow legacy contracts retain PLAYER_COLLISION_WIDTH where explicitly used.
PLAYER_VISIBLE_WIDTH_HPOS = 16
PLAYER_COLLISION_LAST_ROW = 14
PLAYER_OPAQUE_HEIGHT = PLAYER_COLLISION_LAST_ROW+1
PMG_DMA_CAPTURE_Y_OFFSET = 8
CAPITAL_SHELL_FIRST_VISIBLE_GLYPH_ROW = 1
CAPITAL_SHELL_LAST_VISIBLE_GLYPH_ROW = 6
CAPITAL_SHELL_VISIBLE_SCANLINES = CAPITAL_SHELL_LAST_VISIBLE_GLYPH_ROW-CAPITAL_SHELL_FIRST_VISIBLE_GLYPH_ROW+1
PLAYER_X_MIN = 48
; VS65-246 (owner order 2026-12-10, critic VS65-240/244 G2): the ship's whole
; double-width silhouette (16 clocks) stays on screen at the right edge - its
; right edge at clock 207, the normal playfield's last, as its left edge sits
; on the first (48) at PLAYER_X_MIN: the limits are symmetric about the
; playfield's centre. Was 200 (the outer wing past the visible window).
PLAYER_X_MAX = 192
.assert PLAYER_X_MIN - 48 = 208 - (PLAYER_X_MAX + PLAYER_VISIBLE_WIDTH_HPOS), error, "the ship's X limits must stay symmetric about the playfield"
.assert (PLAYER_X_MAX - PLAYER_X_MIN) .mod 2 = 0, error, "read_input steps the ship two clocks: PLAYER_X_MAX must be reachable from PLAYER_X_MIN"
PLAYER_Y_MIN = GAMEPLAY_TOP+16
PLAYER_Y_MAX = GAMEPLAY_BOTTOM-PLAYER_OPAQUE_HEIGHT

; Atari screen-code values for the OS character set.
CH_SPACE    = 0
CH_PANEL_SOLID = 1
CH_PANEL_EDGE = 2
CH_PANEL_RIVET = 3
CH_PANEL_TRUSS = 4
CH_HUD_HULL_FULL = 5
CH_PANEL_FRAME = 6
CH_PANEL_STRIPE = 7
CH_HUD_BOOSTER_SHIELD = 8
CH_SEPARATOR = 9
CH_HUD_LIVES_SHIP = CH_SEPARATOR      ; VS65-145: HUD charset only (hud_lives_ship_glyph)
CH_STAR     = 10
CH_DASH     = 13
CH_DOT      = 14
CH_SLASH    = 15
CH_ZERO     = 16
CH_HUD_A    = 33
CH_COLON    = 26
CH_QUESTION = 31


; VS65-50 (critic round 0): the active option was $D8, Atari800 olive 687b06,
; darker than the white entries round it, so the chosen entry read as disabled.
; $DE keeps the hue at white's luminance (d3e672 against d3d3d3).
KAWASAKI_GREEN = $DE
GAMEPLAY_COLPF0 = $0E
; Owner decision 2 of 2026-09-23 (docs/plans/hull-set-v1.md §13): the allied
; steel is LEVEL data now. $88 — the brighter steel the owner chose at the
; step-1 smoke — is the release default and the value the previews render, and
; every gameplay start patches the DLI's immediate operand from the level
; block's colour byte, so the second half of the campaign flies colder.
; This constant is the pre-publication value; --allied-steel=88|8A overrides it
; and the level byte together, for a review build.
.ifndef GAMEPLAY_COLPF1_OVERRIDE
GAMEPLAY_COLPF1 = $88
.else
GAMEPLAY_COLPF1 = GAMEPLAY_COLPF1_OVERRIDE
.endif
; Plasma FX (docs/plans/plasma-fx.md §14, owner decision 2026-10-06): COLPF2
; is the player's side - the shots, the allied hull details, the capital core
; and the sector-4 sky's stars - in cyan $9E (assets/graphics/fighter-
; weapons.json), reversing decision U's yellow $1E. --player-colour=<hex>
; still builds $1E / $9E / $AE as review variants. The capsule, the band's
; in-band shot and COLPF3 (the S4b lasers) are not part of it.
.ifndef PLAYER_SIDE_COLOUR_OVERRIDE
PLAYER_SIDE_COLOUR = PLAYER_FIGHTER_PROJECTILE_COLOR
.else
PLAYER_SIDE_COLOUR = PLAYER_SIDE_COLOUR_OVERRIDE
.endif
GAMEPLAY_COLPF2 = PLAYER_SIDE_COLOUR
GAMEPLAY_COLPF3 = INTERCEPTOR_PROJECTILE_COLOR
GAMEPLAY_BACKGROUND_COLOR = $00
HUD_COLPF1 = $0E
HUD_COLPF2 = $00
PLAYER_DAMAGE_FLASH_COLOR = $42
PLAYER_NORMAL_HULL_COLOR = $0E
; COLPM3's capital-state byte. The player ship shows no amber pixel — every P3
; plume bit lies under a P0 hull bit (docs/plans/pickup-colour.md §1.4) — so
; this byte is visible only on the broadside missile M3 and on the player
; explosion's outer mask inside a capital sector.
PLAYER_NORMAL_ENGINE_COLOR = $28
; The Shield pulse uses a neutral luminance change on the white fighter.
PLAYER_SHIELD_HULL_COLOR = $0A
; VS65-230 (owner decision 2026-12-09, VS65-228 G2: the ship vanished for at
; least four frames in combat - the respawn blink erased it on every other
; eight-frame phase for five seconds): the respawn protection pulses the ship's
; luminance instead, the full white and this dim grey, every frame drawn.
; VS65-236 (critic VS65-234 G3): the dim phase is the light grey $0A (was the
; charcoal $06), so the ship reads as silver-white on both phases.
PLAYER_RESPAWN_DIM_HULL_COLOR = $0A
; Owner decision, 2026-09-28 (docs/plans/pickup-colour.md §7 items 1-2): the
; pickup capsule is one P3 image and owns COLPM3 for the whole of OPEN, so a
; booster mark can never wear an enemy's colour again. The colour is GOLD $1C,
; DECIDED by the owner on 2026-09-29 after the hardware smoke of the three
; review builds (§7 item 1); --pickup-colour=1C|AC|2C still builds each of the
; three candidates for a later comparison.
.ifndef PICKUP_BOOST_COLOUR_OVERRIDE
PICKUP_BOOST_COLOUR = $1C
.else
PICKUP_BOOST_COLOUR = PICKUP_BOOST_COLOUR_OVERRIDE
.endif
; VS65-185 (critic round 3 m4, owner: "full-screen flashes blinking too
; fast"): the death flash is one dark ember that fades - $34 for two frames,
; $32 for two, then black: one rise and one fall, no bright frame. It was
; yellow $1E, salmon $3C, navy $82, $80 on four consecutive frames: four
; full-field luminance changes in 80 ms, the strobe the critic saw on L1, L8
; and L12, and a navy (the ally's hue) on the player's own death.
FLASH_EMBER = $34
FLASH_EMBER_DIM = $32
; Plasma FX (decision 3, B1.1 item e, B1.2): the background flash of the
; player's death lasts 6 frames, stepped (VS65-185: a dark ember fade, above;
; was two strong frames and a short dark-blue fade), then black. VS65-51 (critic round 0 row 3, owner decision 2026-11-21):
; a Heavy kill (and a boss module, which shares it) no longer flashes the
; background - its 6-frame profile is all black, so the ship and enemy fire
; stay visible; the local hit flash and the break-up are the kill's feedback.
ENEMY_FIGHTER_FLASH_FRAMES = 6
PLAYER_DEATH_FLASH_FRAMES = 6
; Plasma FX decision 3: the player's death stays 24 frames (its respawn frame
; with it) and is drawn 16 lines tall - each mask row twice - with a fire cycle
; on COLPM3, one colour a 4-frame phase.
PLAYER_DEATH_EXPLOSION_LINES = 16
; The Player Fighter shot's POKEY control byte: pure tone, volume 8. It lives on
; channel 4 with the capital-hull explosion since owner answer Q-S1, and is
; re-asserted every frame of the shot because that explosion writes its own
; control byte to the same register.
PLAYER_FIGHTER_SHOT_AUDC = $A8
; M6 stage 1b (journal §BL 2, docs/plans/m6-gauges.md §7.1): the HUD's 40
; cells - L lives (0-1), H hull (3-7), B booster (9-13), the VOID LANCE's
; T and its meter (15, 16-19, the boss sector's - the T since the owner's
; smoke of e76ddee), cells 20-28 free, SCORE (29-39).
HUD_LIFE_DIGIT_OFFSET = 1
HUD_HULL_LABEL_OFFSET = 3
HUD_HULL_LABEL_CELLS = 1
HUD_HULL_SEGMENTS_OFFSET = HUD_HULL_LABEL_OFFSET+HUD_HULL_LABEL_CELLS
HUD_HULL_SEGMENTS = 4
HUD_HULL_BOOST_GAP_OFFSET = HUD_HULL_SEGMENTS_OFFSET+HUD_HULL_SEGMENTS
CH_HUD_HULL_DAMAGED = 12
HUD_BOOSTER_OFFSET = 9
HUD_BOOSTER_TEXT_CELLS = 1
HUD_BOOSTER_LABEL_CELLS = HUD_BOOSTER_TEXT_CELLS
HUD_BOOSTER_SEGMENTS_OFFSET = HUD_BOOSTER_OFFSET+HUD_BOOSTER_LABEL_CELLS
HUD_LANCE_LABEL_OFFSET = 15
HUD_LANCE_METER_OFFSET = HUD_LANCE_LABEL_OFFSET+1
HUD_LANCE_METER_CELLS = 4
HUD_SCORE_LABEL_OFFSET = 29
HUD_BOOSTER_SEGMENTS = 4
HUD_BOOSTER_CELLS = HUD_BOOSTER_LABEL_CELLS+HUD_BOOSTER_SEGMENTS
CH_HUD_BOOSTER_FULL = CH_PANEL_STRIPE
HUD_BOOSTER_BACKING = $5E0B           ; M6 stage 1b: 5 cells (10 at $5E06 before)
hud_booster_backing = HUD_BOOSTER_BACKING
HUD_BOOSTER_BLINK_HALF_PERIOD = 8
HUD_BOOSTER_QUARTER = PLAYER_FIGHTER_RAPID_FIRE_DURATION/4
HUD_BOOSTER_THREE_SEGMENT_MIN = HUD_BOOSTER_QUARTER*2+1
HUD_BOOSTER_FOUR_SEGMENT_MIN = HUD_BOOSTER_QUARTER*3+1
HUD_SHIELD_QUARTER = PLAYER_FIGHTER_SHIELD_DURATION/4
HUD_SHIELD_TWO_SEGMENT_MIN = HUD_SHIELD_QUARTER+1
HUD_SHIELD_THREE_SEGMENT_MIN = HUD_SHIELD_QUARTER*2+1
HUD_SHIELD_FOUR_SEGMENT_MIN = HUD_SHIELD_QUARTER*3+1
.assert PLAYER_FIGHTER_RAPID_FIRE_DURATION = PLAYER_FIGHTER_SPREAD_SHOT_DURATION, error, "weapon boosters must share one HUD duration"
.assert PLAYER_FIGHTER_SPREAD_COOLDOWN = 28, error, "Spread cooldown must retain the further-reduced player-fire cadence"
.assert PLAYER_FIGHTER_SPREAD_LATERAL_STEP = 1, error, "Spread side step must be one HPOS unit"
.assert PLAYER_FIGHTER_SPREAD_LATERAL_PERIOD = 2, error, "Spread side step must occur every two active frames"
.assert HUD_BOOSTER_QUARTER*4 = PLAYER_FIGHTER_RAPID_FIRE_DURATION, error, "weapon-booster duration must divide into four exact HUD quarters"
.assert HUD_HULL_SEGMENTS_OFFSET-HUD_HULL_LABEL_OFFSET = 1, error, "the H label is one cell"
.assert HUD_LIFE_DIGIT_OFFSET+2 = HUD_HULL_LABEL_OFFSET, error, "LIFE and HULL require one blank separator"
.assert HUD_BOOSTER_OFFSET-HUD_HULL_BOOST_GAP_OFFSET = 1, error, "HULL and BOOST require one blank separator"
.assert HUD_BOOSTER_SEGMENTS_OFFSET+HUD_BOOSTER_SEGMENTS+1 = HUD_LANCE_LABEL_OFFSET, error, "BOOST and the lance's T require one blank separator"
.assert HUD_LANCE_METER_OFFSET+HUD_LANCE_METER_CELLS < HUD_SCORE_LABEL_OFFSET, error, "the lance's meter runs into SCORE"
.assert HUD_SCORE_LABEL_OFFSET+11 = GAMEPLAY_SCREEN_COLUMNS, error, "SCORE 00000 must end at HUD column 39"
.assert HUD_BOOSTER_BACKING+HUD_BOOSTER_CELLS = __BROADSIDE_RUN__, error, "BOOST HUD backing must occupy the final STARFIELD-reservation bytes"
.assert HUD_BOOSTER_BLINK_HALF_PERIOD = 8, error, "weapon-booster warning must use an 8+8 PAL-frame phase"
.assert HUD_SHIELD_QUARTER*4 = PLAYER_FIGHTER_SHIELD_DURATION, error, "Shield must divide into four exact HUD quarters"
.assert >HUD_BOOSTER_QUARTER = 0 && >(HUD_BOOSTER_THREE_SEGMENT_MIN-1) = 1 && >(HUD_BOOSTER_FOUR_SEGMENT_MIN-1) = 1, error, "weapon-booster thresholds must use the two HUD timer paths"
.assert >(HUD_SHIELD_FOUR_SEGMENT_MIN-1) = 0, error, "Shield quarters must fit below rollover"
.assert CH_HUD_BOOSTER_SHIELD = CH_HUD_BOOSTER_FULL+1, error, "Shield HUD glyph must own the formally reserved code 8"
.assert CH_HUD_BOOSTER_SHIELD+1 = CH_SEPARATOR, error, "Shield HUD glyph must not overlap structural screen codes"
.export HUD_HULL_LABEL_OFFSET, HUD_HULL_SEGMENTS_OFFSET
.export HUD_HULL_SEGMENTS, HUD_HULL_BOOST_GAP_OFFSET, CH_HUD_HULL_FULL, CH_HUD_HULL_DAMAGED
.export HUD_BOOSTER_OFFSET, HUD_BOOSTER_CELLS, HUD_BOOSTER_SEGMENTS_OFFSET, HUD_LANCE_METER_OFFSET, HUD_LANCE_LABEL_OFFSET
.export HUD_BOOSTER_SEGMENTS, CH_HUD_BOOSTER_FULL, CH_HUD_BOOSTER_SHIELD
.export hud_booster_backing

.include "capital-hulls.inc"
.include "level-def.inc"
.include "enemy-roster.inc"

.assert CORRIDOR_BOUNDARY_ROWS = CAPITAL_HULL_VISIBLE_ROWS, error, "boundary backing must cover every gameplay row"
.assert HULL_DRAW_ROW_LO = $85F0, error, "integration prow glue low-row ABI moved"
.assert HULL_DRAW_ROW_HI = $85F1, error, "integration prow glue high-row ABI moved"
.assert BROAD_WORK_COUNT = $4E63, error, "integration prow glue scratch ABI moved"

; The final two gameplay glyphs form the left/right halves of one continuous
; 8x6 bolt. Bit 7 still selects the Hostile PF3 bank without changing its shape.
CAPITAL_SHELL_LEFT_GLYPH  = 126
CAPITAL_SHELL_RIGHT_GLYPH = 127

.ifndef ENEMY_REVIEW_HARNESS
ENEMY_REVIEW_HARNESS = 0
.endif
.ifndef ENEMY_COMBAT_REVIEW_HARNESS
ENEMY_COMBAT_REVIEW_HARNESS = 0
.endif
.ifndef ENEMY_BODY_COLOR_OVERRIDE
ENEMY_RUNTIME_BODY_COLOR = ENEMY_BODY_COLOR
.else
ENEMY_RUNTIME_BODY_COLOR = ENEMY_BODY_COLOR_OVERRIDE
.endif
ENEMY_EXPLOSION_CORE_COLOR = $84

; ANTIC 6/7 use bits 6-7 as a direct COLPF0-COLPF3 colour bank.
ANTIC67_COLOR_PF0 = $00
ANTIC67_COLOR_PF1 = $40
ANTIC67_COLOR_PF2 = $80
ANTIC67_COLOR_PF3 = $C0
MAIN_MENU_HIGHLIGHT_XOR = ANTIC67_COLOR_PF3

; Frontend high-resolution glyph indices, all below the ANTIC 6/7 limit 64.
CH_FRONT_SPACE    = 0
CH_FRONT_ZERO     = 1
CH_FRONT_A        = 11
CH_FRONT_DASH     = 37
CH_FRONT_DOT      = 38
CH_FRONT_SLASH    = 39
CH_FRONT_COLON    = 40
CH_FRONT_QUESTION = 41
CH_FRONT_MARKER   = 42
CH_FRONT_PIPE     = 43
CH_FRONT_GAP      = 44          ; explicitly blank, non-terminating screen code
FRONTEND_GLYPH_COUNT = 43
FRONTEND_GRAPHICS_BASE = 44
CH_FRONT_PANEL_SOLID = FRONTEND_GRAPHICS_BASE + CH_PANEL_SOLID
CH_FRONT_PANEL_EDGE = FRONTEND_GRAPHICS_BASE + CH_PANEL_EDGE
CH_FRONT_PANEL_FRAME = FRONTEND_GRAPHICS_BASE + CH_PANEL_FRAME
CH_FRONT_PANEL_TRUSS = FRONTEND_GRAPHICS_BASE + CH_PANEL_TRUSS
CH_FRONT_SEPARATOR = FRONTEND_GRAPHICS_BASE + CH_SEPARATOR
CH_FRONT_STAR = FRONTEND_GRAPHICS_BASE + CH_STAR
CH_FRONT_DOT_GRAPHIC = FRONTEND_GRAPHICS_BASE + CH_DOT

STATE_LOADER       = 0
STATE_MAIN_MENU    = 1
STATE_OPTIONS      = 2
STATE_TOP_SCORES   = 3
STATE_EXIT_CONFIRM = 4
STATE_EXITED       = 5
STATE_GAMEPLAY     = 6
STATE_GAME_OVER    = 7
STATE_PAUSED       = 8
STATE_PAUSE_QUIT_CONFIRM = 9

FRONTEND_DEFAULT_SELECTION = 0

MAIN_MENU_DMA = $22

; The main-menu title text lives here once, and both sides that colour it take
; their run from MAIN_MENU_TITLE_LENGTH: `style_main_menu_title` below and
; scripts/preview.mjs, which emits the expected screen. The 2026-09-04 rename
; to a 14-character title left a hard-coded `ldx #11` behind and highlighted
; twelve cells; deriving the figure is what stops that recurring.
.define MAIN_MENU_TITLE_TEXT "VOID STRIKE 65"
MAIN_MENU_TITLE_LENGTH = .strlen(MAIN_MENU_TITLE_TEXT)
; VS65-50 (critic round 0): one centre axis for the menu, the bars' (ANTIC 4
; columns 7-32, x 64-271 in the critic's capture). In the 20-cell ANTIC 6/7 rows
; an even-length entry centres exactly: the 14-cell title at column 3, START
; GAME and TOP SCORES at 5, EXIT at 8. OPTIONS has seven letters and stays at
; 6, half a cell left of the axis - a 16-pixel cell cannot split. Was 4 (the
; title overhung the bars by 22 px), 4, 6, 4, 8.
MAIN_MENU_TITLE_COLUMN = 3

; H3.1 mixed-mode screen bytes are sequential; blank display-list rows do not
; consume screen RAM. ANTIC 6/7 rows use 20 B and ANTIC 2/4 rows use 40 B.
MAIN_MENU_TITLE_OFFSET = 0
MAIN_MENU_LINE_TOP_OFFSET = 20
MAIN_MENU_PLAYER_FIGHTER_TOP_OFFSET = 60
MAIN_MENU_PLAYER_FIGHTER_BOTTOM_OFFSET = 100
MAIN_MENU_LINE_BOTTOM_OFFSET = 140
MAIN_MENU_OPTION_0_OFFSET = 180
MAIN_MENU_OPTION_1_OFFSET = 200
MAIN_MENU_OPTION_2_OFFSET = 220
MAIN_MENU_OPTION_3_OFFSET = 240
MAIN_MENU_DLI_OFFSET = 260
MAIN_MENU_HINT_OFFSET = 300
MAIN_MENU_SCREEN_BYTES = 340

; Menu background stars (owner decision A, 2026-09-22). Seven display-list
; lines that were blank-8 ($70) become ANTIC 4 LMS rows ($44) so they can carry
; star glyphs: two above the title, three in the band between EXIT and the hint
; and two below the hint. A blank-8 line and an ANTIC 4 row are both eight
; scanlines, so the menu's 216-scanline total does not move. Five rows that
; already exist carry the side stars with no display-list change at all - the
; two bar rows, the two PlayerFighter rows and the blank $C4 DLI row.
;
; These rows sit directly after the existing menu bytes, inside the frontend's
; own $4050-$43FF, and clear_screen already covers $4000-$43FF - which is why
; entering OPTIONS and coming back restores the sky for free.
MAIN_MENU_STAR_ROW_0 = 340      ; above the title
MAIN_MENU_STAR_ROW_1 = 380
MAIN_MENU_STAR_ROW_2 = 420      ; between EXIT and the hint line
MAIN_MENU_STAR_ROW_3 = 460
MAIN_MENU_STAR_ROW_4 = 500
MAIN_MENU_STAR_ROW_5 = 540      ; below the hint line
MAIN_MENU_STAR_ROW_6 = 580
MAIN_MENU_STAR_SCREEN_BYTES = MAIN_MENU_STAR_ROW_6 + 40

.include "menu-stars.inc"

; The generator computes every star address from $4000; the runtime only walks
; what it emitted, so a moved SCREEN would silently scatter the sky.
.assert SCREEN = $4000, error, "menu star addresses are generated against SCREEN = $4000"
; The frontend charset is one aligned 1 KiB bank, so ANTIC 4 reaches codes
; 0-127. 1-43 are the font, 48-63 the H3.1 graphics; 64-71 are the star dots.
.assert MENU_STAR_GLYPH_BASE > FRONTEND_GRAPHICS_BASE + 19, error, "star glyphs collide with the H3.1 extended glyphs"
.assert MENU_STAR_GLYPH_BASE + 8 <= 128, error, "star glyphs leave the ANTIC 4 charset"
.assert MENU_STAR_TWINKLE_COUNT < MENU_STAR_COUNT, error, "at least one menu star must stay steady"

OPTIONS_TITLE_OFFSET = 0
OPTIONS_LINE_TOP_OFFSET = 20
OPTIONS_SOUND_OFFSET = 60
OPTIONS_MUSIC_OFFSET = 80
OPTIONS_DIFFICULTY_OFFSET = 100
OPTIONS_BACK_OFFSET = 120
OPTIONS_LINE_BOTTOM_OFFSET = 140
OPTIONS_DLI_OFFSET = 180
OPTIONS_HINT_OFFSET = 220
OPTIONS_SCREEN_BYTES = 260
OPTIONS_TITLE_COLUMN = 7        ; VS65-121: on the HSCROL row, half a cell right

TOP_TITLE_OFFSET = 0
TOP_LINE_TOP_OFFSET = 20
TOP_HEADER_OFFSET = 60
TOP_ROW_0_OFFSET = 80
TOP_LINE_BOTTOM_OFFSET = 280
TOP_FOOTER_OFFSET = 320
TOP_SCREEN_BYTES = 340

GAME_OVER_TITLE_OFFSET = 0
GAME_OVER_SUBTITLE_OFFSET = 20
GAME_OVER_LINE_TOP_OFFSET = 40
GAME_OVER_SCORE_ROW_OFFSET = 80
GAME_OVER_TOP_ROW_OFFSET = 100
GAME_OVER_LINE_BOTTOM_OFFSET = 120
GAME_OVER_FOOTER_OFFSET = 160
GAME_OVER_SCREEN_BYTES = 180
GAME_OVER_SCORE_DIGITS = SCREEN+GAME_OVER_SCORE_ROW_OFFSET+13
GAME_OVER_TOP_DIGITS   = SCREEN+GAME_OVER_TOP_ROW_OFFSET+13

CH_FRONT_LINE = 48
; VS65-121 (critic round 6, #3/#19/B1/B2): four-line rules and a four-cell
; emblem. 49 = rule on lines 2-5 (the top rules of MAIN MENU and OPTIONS:
; two blank lines to what follows), 50 = rule on lines 1-4 (OPTIONS' bottom
; rule: with BACK's blank eighth line also two lines of air). The emblem is
; the old 3x2 PlayerFighter two pixels right in 4x2 cells (x 156-179 in the
; critic's capture, centre 167.5 like the rules): top row 52-55, bottom
; 56-59; the main menu's bottom rule row under it is 60-63 (rule on lines
; 4-7; 61/62 carry the two new flame lines, amber then a white tip) and 60
; is the plain bottom rule, so the emblem loop ends with A = $3C - the
; HSCROL value below (low four bits 12).
CH_FRONT_RULE_TOP = 49
CH_FRONT_RULE_OPTIONS_BOTTOM = 50
CH_FRONT_PLAYER_FIGHTER_TOP_LEFT = 52
CH_FRONT_RULE_BOTTOM = 60
; One HSCROL for both menus: rows with the HSCROL bit show byte k at colour
; clock 44 + 8k (wide fetch from 32, plus 12), so an LMS one byte before the
; row start puts every cell half a cell (4 colour clocks, 8 critic px) right
; of its unscrolled place. That centres the two seven-letter lines, the main
; menu's OPTIONS entry and the OPTIONS title, on the rules' axis.
HSCROL = $D404
MENU_HSCROL = 12
.assert (CH_FRONT_RULE_BOTTOM & $0F) = MENU_HSCROL, error, "the emblem loop's last code is the menu HSCROL"

CORRIDOR_ALLIED_COLUMNS = 8
CORRIDOR_CENTRAL_FIRST = 8
CORRIDOR_CENTRAL_END = 32
CORRIDOR_ENEMY_FIRST = 32
CORRIDOR_ENEMY_COLUMNS = 8
CORRIDOR_LEFT_HPOS = PLAYER_X_MIN + CORRIDOR_CENTRAL_FIRST*4
CORRIDOR_RIGHT_HPOS = PLAYER_X_MIN + CORRIDOR_CENTRAL_END*4
PLAYER_RESPAWN_X = CORRIDOR_LEFT_HPOS + (CORRIDOR_RIGHT_HPOS-CORRIDOR_LEFT_HPOS-PLAYER_COLLISION_WIDTH)/2
PLAYER_RESPAWN_Y = PLAYER_Y_MAX
ENEMY_X_MIN = CORRIDOR_LEFT_HPOS
ENEMY_X_MAX = CORRIDOR_RIGHT_HPOS-ENEMY_RELEASE_VISIBLE_WIDTH
ENEMY_VISIBLE_WIDTH = ENEMY_RELEASE_VISIBLE_WIDTH
ENEMY_X_RANGE = ENEMY_X_MAX-ENEMY_X_MIN
ENEMY_SPAWN_X = ENEMY_X_MIN+ENEMY_X_RANGE/2
ENTITY_CORRIDOR_FIRST_COLUMN = CORRIDOR_CENTRAL_FIRST+1
ENTITY_CORRIDOR_END_COLUMN = CORRIDOR_CENTRAL_END-1
ENTITY_CORRIDOR_COLUMNS = ENTITY_CORRIDOR_END_COLUMN-ENTITY_CORRIDOR_FIRST_COLUMN
ENTITY_CORRIDOR_LEFT_HPOS = GAMEPLAY_LEFT_HPOS+ENTITY_CORRIDOR_FIRST_COLUMN*4
ENTITY_CORRIDOR_RIGHT_HPOS = GAMEPLAY_LEFT_HPOS+ENTITY_CORRIDOR_END_COLUMN*4
ENTITY_SAFE_SPAWN_LEFT_HPOS = GAMEPLAY_LEFT_HPOS+ENTITY_SAFE_SPAWN_FIRST_COLUMN*4
ENTITY_SAFE_SPAWN_RIGHT_HPOS = GAMEPLAY_LEFT_HPOS+ENTITY_SAFE_SPAWN_END_COLUMN*4
ENTITY_DEBRIS_GLYPH_BASE = INTERCEPTOR_PROJECTILE_GLYPH_BASE+INTERCEPTOR_PROJECTILE_GLYPH_COUNT
EFFECT_FRAGMENT_GLYPH_BASE = ENTITY_DEBRIS_GLYPH_BASE+ENTITY_DEBRIS_GLYPH_COUNT
; Plasma FX: the break-up's two growth glyphs (a dot, a small burst) sit directly
; below the debris bank, in runtime codes 108-109 that held only a copy of the
; frontend font source (tests/plasma-fx.test.mjs: displayed by nothing before).
; One contiguous range 108-119 is then every effect glyph the backing resolvers
; must recognise.
EFFECT_GROWTH_GLYPH_BASE = ENTITY_DEBRIS_GLYPH_BASE-EFFECT_GROWTH_GLYPH_COUNT
EFFECT_GLYPH_RANGE_BASE = EFFECT_GROWTH_GLYPH_BASE
WEAPON_PICKUP_GLYPH_BASE = EFFECT_FRAGMENT_GLYPH_BASE+EFFECT_FRAGMENT_GLYPH_COUNT
WEAPON_PICKUP_SPREAD_GLYPH_BASE = WEAPON_PICKUP_GLYPH_BASE
WEAPON_PICKUP_SHIELD_GLYPH_BASE = WEAPON_PICKUP_SPREAD_GLYPH_BASE
; Runtime start of the pickup/collision stream. Its first segment is the
; LIGHT_RESIDENT kernel from $8776 (the C profile cache moved to $8110);
; PICKUP_CODE follows contiguously up to the fixed $8B67 collision module.
WEAPON_PICKUP_RUNTIME = $8776
; Reusable resident window (step 4.3): the former boot-only GLUE hold, after
; the near-star records and before the C scratch BSS at $86FA. HYBRID_C_SECTOR
; is linked there and expanded as the pickup record's second stream.
RESIDENT_WINDOW = $8602
RESIDENT_WINDOW_END = $86FA
WEAPON_PICKUP_PACKED_STAGING = $8C80
WEAPON_PICKUP_COLD_STAGING = $4801
PLAYER_FIGHTER_COMPOSITE_GLYPH_BASE = PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_GLYPH_COUNT

.assert BROAD_STATE_END <= $4E80, error, "broadside resident state exceeds 64 bytes"
.assert BROAD_RASTER_TOP+BROADSIDE_SLOT_COUNT <= BROAD_TURRET_FIRED, error, "capital-shell raster cache exceeds compatibility state hole"
.assert BROAD_MISSILE_SIZES+1 <= BROAD_TURRET_FIRED, error, "missile state exceeds compatibility state hole"
.assert CAPITAL_HULL_TURRET_COUNT = 2, error, "tracked muzzle records require exactly one turret per side"
.assert GAMEPLAY_RESIDENT_END <= $4F00, error, "gameplay resident state exceeds reclaimed RAM"
.assert STARFIELD_STATE_END <= $4F00, error, "starfield scalar state exceeds reclaimed RAM"
.assert HULL_DRAW_ROW_HI+$01 <= WEAPON_PICKUP_RUNTIME, error, "freed far-star record range overlaps pickup runtime"
.assert STAR_NEAR_STATE_END <= WEAPON_PICKUP_RUNTIME, error, "sparse near-star records overlap pickup runtime"
.assert STAR_NEAR_STATE_END <= RESIDENT_WINDOW, error, "sparse near-star records overlap the resident window"
.assert RESIDENT_WINDOW_END <= WEAPON_PICKUP_RUNTIME, error, "resident window overlaps pickup runtime"
.assert LAYOUT_D_GLUE_HOLDING+LAYOUT_D_GLUE_BYTES <= RESIDENT_WINDOW, error, "GLUE hold overlaps the resident window"
.assert STAR_NEAR_FIRST > CH_SPACE, error, "star codes must not alias blank space"
.assert GAMEPLAY_TOP & $07 = 0, error, "projectile row reduction requires an eight-scanline gameplay origin"
.assert STAR_NEAR_END <= PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE, error, "star glyphs overlap PlayerFighter projectile glyphs"
.assert PLAYER_RESPAWN_X = 124, error, "player respawn must center the eight-HPOS envelope in the 24-column corridor"
.assert PLAYER_VISIBLE_WIDTH_HPOS = 16, error, "double-width PlayerFighter must expose sixteen HPOS to debris contact"
.assert ENEMY_X_MIN = 80, error, "enemy left edge must begin at the central corridor"
.assert ENEMY_X_MAX = 160, error, "double-width enemy must end before the enemy hull"
.assert ENEMY_X_MAX+ENEMY_RELEASE_VISIBLE_WIDTH = CORRIDOR_RIGHT_HPOS, error, "enemy envelope must fit the corridor exactly"
.assert ENTITY_CORRIDOR_LEFT_HPOS = CORRIDOR_LEFT_HPOS+4, error, "entity corridor must exclude the allied boundary column"
.assert ENTITY_CORRIDOR_RIGHT_HPOS = CORRIDOR_RIGHT_HPOS-4, error, "entity corridor must exclude the Hostile boundary column"
.assert ENTITY_CORRIDOR_COLUMNS = CORRIDOR_CENTRAL_END-CORRIDOR_CENTRAL_FIRST-2, error, "entity spawn columns must derive from the central corridor"
.assert ENTITY_CORRIDOR_COLUMNS = 22, error, "debris RNG reduction assumes 22 interior corridor columns"
.assert ENTITY_CORRIDOR_FIRST_COLUMN = ENTITY_CORRIDOR_SOURCE_FIRST_COLUMN, error, "entity source corridor left edge diverged"
.assert ENTITY_CORRIDOR_END_COLUMN = ENTITY_CORRIDOR_SOURCE_END_COLUMN, error, "entity source corridor right edge diverged"
.assert ENTITY_SAFE_SPAWN_COLUMNS = 3, error, "two-cell debris RNG reduction assumes three safe spawn columns"
.assert ENTITY_SAFE_SPAWN_LEFT_HPOS-ENTITY_MAX_HORIZONTAL_STEPS*4 = ENTITY_CORRIDOR_LEFT_HPOS, error, "slight-left path exits the inner corridor"
.assert ENTITY_SAFE_SPAWN_RIGHT_HPOS+ENTITY_MAX_HORIZONTAL_STEPS*4+(ENTITY_DEBRIS_GLYPHS_PER_PHASE-1)*4 = ENTITY_CORRIDOR_RIGHT_HPOS, error, "two-cell slight-right path exits the inner corridor"
.assert ENTITY_VERTICAL_STEP_NUMERATOR = 3, error, "debris vertical cadence numerator changed"
.assert ENTITY_VERTICAL_STEP_DENOMINATOR = 5, error, "debris vertical cadence denominator changed"
.assert ENTITY_GAMEPLAY_TOP = GAMEPLAY_TOP+8, error, "entity gameplay must begin below the fixed divider"
.assert ENTITY_GAMEPLAY_BOTTOM = GAMEPLAY_BOTTOM, error, "entity gameplay bottom must match the visible viewport"
.assert ENTITY_LOGICAL_ROWS = PLAYFIELD_RING_ROWS, error, "entities must address exactly the rotating rows"
.assert ENTITY_DEBRIS_VARIANT_COUNT = 2, error, "debris must retain two visual variants"
.assert ENTITY_DEBRIS_PHASE_COUNT = 2, error, "debris must retain two tumbling phases"
.assert ENTITY_DEBRIS_GLYPHS_PER_PHASE = 2, error, "debris renderer must remain exactly 2x1"
.assert ENTITY_DEBRIS_GLYPH_COUNT = 8, error, "debris must use exactly eight glyphs"
.assert EFFECT_FRAGMENT_GLYPH_COUNT = 2, error, "debris fragments must use exactly two glyphs"
.assert EFFECT_FRAGMENT_GLYPH_BASE = 118, error, "debris fragment glyph indices must begin at 118"
.assert WEAPON_PICKUP_GLYPH_BASE = 120, error, "Rapid Fire glyph indices must begin at 120"
.assert WEAPON_PICKUP_PHASE_GLYPH_COUNT = 6, error, "pickup fine compositor must own a two-by-three glyph bank"
.assert WEAPON_PICKUP_GLYPH_BASE+WEAPON_PICKUP_PHASE_GLYPH_COUNT = 126, error, "pickup phase glyphs must occupy 120-125"
.assert CAPITAL_SHELL_LEFT_GLYPH = WEAPON_PICKUP_GLYPH_BASE+WEAPON_PICKUP_PHASE_GLYPH_COUNT, error, "capital shell left half must begin at free glyph 126"
.assert CAPITAL_SHELL_RIGHT_GLYPH = CAPITAL_SHELL_LEFT_GLYPH+1, error, "capital shell right half must end at glyph 127"
.assert WEAPON_PICKUP_SPREAD_GLYPH_BASE = 120, error, "all pickup types must share the phased glyph bank"
.assert WEAPON_PICKUP_SHIELD_GLYPH_BASE = WEAPON_PICKUP_SPREAD_GLYPH_BASE, error, "all pickup types must share the phased glyph bank"
.assert WEAPON_PICKUP_SHIELD_GLYPH_BYTES = WEAPON_PICKUP_SPREAD_GLYPH_BYTES, error, "Shared pickup glyph banks must have identical footprints"
.assert PLAYER_FIGHTER_COMPOSITE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT <= CAPITAL_HULL_GLYPH_BASE, error, "slot-owned PlayerFighter composite glyphs overlap capital hulls"
.assert ENTITY_ACTIVE_LIMIT = 2, error, "debris and the fixed weapon-pickup slot must coexist"
.assert EFFECT_ACTIVE_LIMIT = 5, error, "debris destruction requires one core and four fragments"
.assert GAMEPLAY_TOP = 16, error, "gameplay must begin after the 8 blank lines of the display's top"
.assert HUD_TOP = GAMEPLAY_BOTTOM, error, "the HUD must follow the ring's last line (M6 stage 1b)"
.assert HUD_BOTTOM = 248, error, "the HUD must end at ANTIC's last displayed line, 247"
.assert GAMEPLAY_BOTTOM-GAMEPLAY_TOP = CAPITAL_HULL_VISIBLE_ROWS*8, error, "gameplay viewport height changed"
.assert GAMEPLAY_BOTTOM = 240, error, "expanded gameplay must end before PAL overscan/VBI"
.assert GAMEPLAY_SCREEN_ROWS = 28, error, "PAL HUD must expose 28 gameplay rows"
.assert GAMEPLAY_DIVIDER_SCREEN = $4028, error, "divider LMS address changed"
.assert GAMEPLAY_RING_SCREEN = $8140, error, "expanded ring must reuse reviewed post-loader RAM"
.assert GAMEPLAY_RING_SCREEN+PLAYFIELD_RING_ROWS*40 = GAMEPLAY_RING_SCREEN_END, error, "27-row ring extent changed"
.assert PLAYER_RESPAWN_Y = 225, error, "respawn must place the final opaque PlayerFighter row at scanline 239"
.assert PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_GLYPH_COUNT <= CAPITAL_HULL_GLYPH_BASE, error, "PlayerFighter phase glyphs overlap capital hulls"
.assert INTERCEPTOR_PROJECTILE_GLYPH_BASE >= CAPITAL_HULL_GLYPH_BASE+CAPITAL_HULL_GLYPH_COUNT, error, "Interceptor phase glyphs overlap capital hulls"
.assert INTERCEPTOR_PROJECTILE_GLYPH_BASE+INTERCEPTOR_PROJECTILE_GLYPH_COUNT <= 128, error, "Interceptor phase glyphs exceed the charset"
.assert HOSTILE_WEAPON_CLASS_COUNT = ENEMY_WEAPON_BOMBER, error, "every C weapon_class needs exactly one authored hostile visual"
.assert HOSTILE_WEAPON_BOMBER_PHASE_VISUAL = ENEMY_WEAPON_BOMBER+1 && HOSTILE_WEAPON_VISUAL_COUNT = HOSTILE_WEAPON_BOMBER_PHASE_VISUAL, error, "the BOMBER animation phase must be the visual after the last weapon_class"
.assert HOSTILE_WEAPON_VISUAL_COUNT <= INTERCEPTOR_PROJECTILE_GLYPH_STRIDE-1, error, "hostile weapon classes must fit glyphs 90-99"
.assert (HOSTILE_WEAPON_VISUAL_COUNT << FIGHTER_PROJECTILE_WEAPON_CLASS_SHIFT) < $100, error, "ACTIVE >> 3 must equal weapon_class"
.assert ((INTERCEPTOR_PROJECTILE_GLYPH_BASE+INTERCEPTOR_PROJECTILE_GLYPH_STRIDE+HOSTILE_WEAPON_VISUAL_COUNT)|$80) <= (EFFECT_GLYPH_RANGE_BASE|$80), error, "hostile weapon codes must stay below the effect glyph range"
.assert EFFECT_GROWTH_GLYPH_BASE = 108, error, "the break-up's growth glyphs are codes 108-109"
.assert RESPAWN_INVULNERABLE_FRAMES = 250, error, "respawn invulnerability must be exactly five PAL seconds"
.assert RESPAWN_BLINK_HALF_PERIOD_FRAMES = 8, error, "respawn blink must toggle every eight PAL frames"
.assert (PLAYER_RESPAWN_DIM_HULL_COLOR | (RESPAWN_BLINK_HALF_PERIOD_FRAMES >> 1)) = PLAYER_NORMAL_HULL_COLOR && (PLAYER_RESPAWN_DIM_HULL_COLOR & (RESPAWN_BLINK_HALF_PERIOD_FRAMES >> 1)) = 0, error, "the respawn pulse is (blink-bit >> 1) | dim: the light grey and the hull's white"
.assert (RESPAWN_INVULNERABLE_FRAMES & RESPAWN_BLINK_HALF_PERIOD_FRAMES) <> 0, error, "the respawn protection must end on a white phase (tick_respawn_invulnerability's last draw writes no colour)"
.assert BROADSIDE_WARNING_PULSE_FRAMES = 2, error, "warning pulse routine requires two-frame groups"
.assert CAPITAL_HULL_CONTACT_DAMAGE = BROADSIDE_PLAYER_DAMAGE, error, "contact damage must use shared 20-point path"
.assert CAPITAL_HULL_CONTACT_COOLDOWN = BROADSIDE_DAMAGE_COOLDOWN, error, "contact cooldown must use shared damage gate"
.assert BROADSIDE_PLAYER_DAMAGE = 20, error, "capital and hull contact damage must remain 20"
.assert ENEMY_SINGLE_PULSE_DAMAGE = 10, error, "Interceptor single-pulse damage must remain 10"
.assert CAPITAL_DAMAGE_UNITS*10 = BROADSIDE_PLAYER_DAMAGE, error, "capital damage scale changed"
.assert ENEMY_PULSE_DAMAGE_UNITS*10 = ENEMY_SINGLE_PULSE_DAMAGE, error, "pulse damage scale changed"
.assert DEBRIS_DAMAGE_EASY = 2, error, "EASY debris contact must remove two HULL units"
.assert DEBRIS_DAMAGE_MEDIUM = 5, error, "MEDIUM debris contact must remove five HULL units"
.assert DEBRIS_DAMAGE_HARD = 7, error, "HARD debris contact must remove seven HULL units"
.assert LIGHT_CONTACT_DAMAGE_MEDIUM = LIGHT_CONTACT_DAMAGE_EASY+2 && LIGHT_CONTACT_DAMAGE_HARD = LIGHT_CONTACT_DAMAGE_EASY+4, error, "Light contact damage is 3 + 2*difficulty (apply_light_contact_damage)"
.assert LIGHT_CONTACT_DAMAGE_HARD < PLAYER_HEALTH_UNITS, error, "Light contact must not take a whole hull"
.assert CAPITAL_DAMAGE_MEDIUM = CAPITAL_DAMAGE_EASY+1 && CAPITAL_DAMAGE_HARD = CAPITAL_DAMAGE_MEDIUM, error, "capital damage is 1 + (difficulty >= 1) (apply_broadside_player_damage)"
.assert CAPITAL_DAMAGE_MEDIUM = CAPITAL_DAMAGE_UNITS, error, "PILOT/ACE capital damage stays the shared two units"
.assert DEBRIS_SCORE = $25, error, "interactive debris must award exactly $25"
.assert ENEMY_PULSE_POOL_SLOTS = INTERCEPTOR_PROJECTILE_SLOT_COUNT, error, "Interceptor pool definitions diverged"
.assert PLAYER_FIGHTER_PROJECTILE_ACTIVE_LIMIT <= PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT, error, "PlayerFighter active limit exceeds allocated slots"
.assert INTERCEPTOR_PROJECTILE_ACTIVE_LIMIT <= INTERCEPTOR_PROJECTILE_SLOT_COUNT, error, "Interceptor active limit exceeds allocated slots"
.assert ENEMY_PULSE_ACTIVE_LIMIT = INTERCEPTOR_PROJECTILE_ACTIVE_LIMIT, error, "Interceptor active-limit definitions diverged"
.assert ENEMY_PULSE_BURST_COUNT = INTERCEPTOR_BURST_COUNT, error, "Interceptor burst definitions diverged"
.assert ENEMY_PULSE_BURST_INTERVAL = INTERCEPTOR_BURST_INTERVAL, error, "Interceptor interval definitions diverged"
.assert ENEMY_PULSE_SPEED = INTERCEPTOR_PROJECTILE_SPEED, error, "Interceptor projectile speeds diverged"
.assert ENEMY_PULSE_COLOR = INTERCEPTOR_PROJECTILE_COLOR, error, "Interceptor playfield colours diverged"
.assert SHARED_FIGHTER_EXPLOSION_FRAME_COUNT = 6, error, "shared fighter explosion needs six phases"
.assert SHARED_FIGHTER_EXPLOSION_FRAME_DURATION = 4, error, "fighter explosion phase must last four PAL frames"
.assert SHARED_FIGHTER_EXPLOSION_TOTAL = 24, error, "fighter explosion must last exactly 24 PAL frames"
.assert INTERCEPTOR_HORIZONTAL_ACCELERATION = 1, error, "Interceptor acceleration hot path assumes one HPOS unit"
.assert INTERCEPTOR_MAX_HORIZONTAL_VELOCITY = 1, error, "Interceptor velocity state is bounded to -1/0/+1"
.assert PLAYER_FIGHTER_HORIZONTAL_STEP_HPOS = 2, error, "PlayerFighter lateral reference must remain two HPOS per PAL frame"
.assert INTERCEPTOR_HORIZONTAL_STEP_HPOS = PLAYER_FIGHTER_HORIZONTAL_STEP_HPOS, error, "fighter step units diverged"
.assert INTERCEPTOR_SPEED_NUMERATOR*5 = INTERCEPTOR_SPEED_DENOMINATOR*4, error, "Interceptor maximum speed must remain exactly 4/5 of PlayerFighter"
.assert INTERCEPTOR_SPEED_NUMERATOR < INTERCEPTOR_SPEED_DENOMINATOR, error, "Interceptor fractional rate must skip at least one frame"
.assert HULL_SCROLL_RATE_DENOMINATOR = WORLD_SCROLL_RATE_DENOMINATOR*2, error, "capital rate conversion assumes a doubled denominator"
.assert WORLD_SCROLL_RATE_EASY*2 = HULL_SCROLL_RATE_EASY, error, "capital EASY traversal must match the restored pre-tuning cadence"
.assert WORLD_SCROLL_RATE_MEDIUM*2 = HULL_SCROLL_RATE_MEDIUM, error, "capital MEDIUM traversal must match the restored pre-tuning cadence"
.assert WORLD_SCROLL_RATE_HARD*2 = HULL_SCROLL_RATE_HARD, error, "capital HARD traversal must match the restored pre-tuning cadence"
.assert WORLD_SCROLL_RATE_HARD*2 <= WORLD_SCROLL_RATE_DENOMINATOR, error, "hard cadence must leave one light frame for LMS prebuild"
; The same inequality, restated for the second thing that now depends on it:
; the Light class's rotate-frame token gate (plan-light-multiplicity.md §4.6)
; bounds its own delay at ONE frame purely because two ring rotates can never
; land on consecutive frames, and this is where that is true.
;
; PROOF, from update_starfield below. Both branches run the same fraction: the
; fighter branch takes world_scroll_rates*2 over HULL_SCROLL_RATE_DENOMINATOR
; (= WORLD_SCROLL_RATE_DENOMINATOR*2, asserted above) and the capital branch
; takes hull_scroll_rates over the same denominator, and hull = world*2 on
; every difficulty (the three asserts above). So the step is r/D with
; r <= D/2 by this assert, EASY and MEDIUM being below HARD by the ascending
; invariant scripts/capital-hulls.mjs enforces on the source data.
; scroll_accumulator is the residue, so it is always < D. A rotate leaves
; acc' = acc + r - D; the next frame rotates only if acc' + r >= D, i.e.
; acc + 2r >= 2D, i.e. acc >= 2D - 2r >= D. Impossible. Two rotates in a row
; cannot happen at any rate this assert admits.
.assert INTERCEPTOR_WEAVE_PERIOD_FRAMES = 32, error, "Interceptor weave hot path assumes a 32-frame period"
.assert INTERCEPTOR_ATTACK_ACTIVE_TOP = GAMEPLAY_TOP, error, "Interceptor pursuit begins at the gameplay viewport"
.assert INTERCEPTOR_ATTACK_ACTIVE_BOTTOM = GAMEPLAY_BOTTOM, error, "Interceptor pursuit ends at the gameplay viewport"

.segment "ZEROPAGE"

player_x:           .res 1
player_y:           .res 1
enemy_x:            .res 1
enemy_y:            .res 1
enemy_velocity_x:   .res 1
scanner_phase:      .res 1
frame_counter:      .res 1
scroll_accumulator: .res 1
fire_timer:         .res 1
hit_timer:          .res 1
damage_timer:       .res 1
rng_state:          .res 1
corridor_phase:     .res 1
score_bcd_lo:       .res 1
score_bcd_hi:       .res 1
row_counter:        .res 1
stick_value:        .res 1
loader_frame_count: .res 1
loader_dli_phase:   .res 1
loader_repeat_value:.res 1
src_ptr:            .res 2
dst_ptr:            .res 2
frontend_data_ptr:  .res 2
game_state:         .res 1
frontend_selection: .res 1
frontend_input_armed:.res 1
sound_enabled:      .res 1
gameplay_fire_gate: .res 1
.export gameplay_fire_gate             ; M6 stage 1b: the lance holds the ordinary fire after a launch
pause_option_latched:.res 1

; Loader, frontend and gameplay never run concurrently, so their DLI phase
; state safely reuses the same zero-page byte.
gameplay_dli_phase = loader_dli_phase

; Menu music v2 zero page (plan-music-v2.md §1.4, owner question Q-Z1 default
; applied). Four column pointers plus a scratch pair, at the first free bytes
; above READER_ZP ($A0-$A1). They are equates, not a ZEROPAGE reservation,
; because ld65 would place a grown ZEROPAGE segment straight over the reader's
; pair; the assert below is the guard that main's own zero page never reaches
; them.
MUSIC_VOICE_COLUMN  = $A2       ; 4 pointer pairs, indexed by channel*2
MUSIC_VOICE_SCRATCH = $AA       ; AUDC / AUDF held across the publication tail
MUSIC_ZEROPAGE_END  = $AC
score_bcd_top       = $C6       ; first byte after the reserved boss LANCE_ZP area
.export score_bcd_top
.import __ZP_LAST__
.assert __ZP_LAST__ <= $A0, lderror, "main's zero page reaches READER_ZP and the menu music pointers"

.segment "PROJECTILES"

FIGHTER_PROJECTILE_ACTIVE:        .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_X:             .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_Y:             .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_PREV_Y:        .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_LIFETIME:      .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_RENDERED:      .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_SCREEN_LO:     .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_SCREEN_HI:     .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_BACKUP_TOP:    .res FIGHTER_PROJECTILE_SLOT_COUNT
; VS65-254: the former BACKUP_BOTTOM array (never read). Bit 7: this slot's
; cell and code were mapped before the fence (FIGHTER_PROJECTILE_NEXT_*).
; init_fighter_projectiles clears it with this block, prepare_fighter_
; projectile_overlays sets it and the renderer's ASL clears it again, so it is
; never set outside one frame's prepare -> render span.
FIGHTER_PROJECTILE_PREPARED:      .res FIGHTER_PROJECTILE_SLOT_COUNT
PLAYER_FIGHTER_BURST_STATE:                .res 1
PLAYER_FIGHTER_BURST_REMAINING:            .res 1
PLAYER_FIGHTER_BURST_TIMER:                .res 1
INTERCEPTOR_BURST_STATE:               .res 1
INTERCEPTOR_BURST_REMAINING:           .res 1
INTERCEPTOR_BURST_TIMER:               .res 1
FIGHTER_EXPLOSION_TIMER:          .res SHARED_FIGHTER_EXPLOSION_SLOT_COUNT
FIGHTER_EXPLOSION_X:              .res SHARED_FIGHTER_EXPLOSION_SLOT_COUNT
FIGHTER_EXPLOSION_Y:              .res SHARED_FIGHTER_EXPLOSION_SLOT_COUNT
ENEMY_MEMBER_STATE:               .res RAIDER_PMG_SLOT_COUNT
ENEMY_HP:                         .res RAIDER_PMG_SLOT_COUNT
ENEMY_PENDING_DAMAGE:             .res RAIDER_PMG_SLOT_COUNT
ENEMY_PENDING_SOURCE:             .res RAIDER_PMG_SLOT_COUNT
ENEMY_X:                          .res RAIDER_PMG_SLOT_COUNT
ENEMY_Y:                          .res RAIDER_PMG_SLOT_COUNT
ENEMY_VELOCITY_X:                 .res RAIDER_PMG_SLOT_COUNT
ENEMY_MOVE_ACCUMULATOR:           .res RAIDER_PMG_SLOT_COUNT
ENEMY_MANEUVER_STATE:             .res RAIDER_PMG_SLOT_COUNT
ENEMY_MANEUVER_TIMER:             .res RAIDER_PMG_SLOT_COUNT
ENEMY_BEHAVIOUR_PHASE:            .res RAIDER_PMG_SLOT_COUNT
ENEMY_TARGET_SLOT:                .res 1
ENEMY_TARGET_Y:                   .res 1
ENEMY_WEAPON_CURSOR:              .res 1
ENEMY_LIVE_COUNT:                 .res 1
FIGHTER_PROJECTILE_STATE_END:

.assert FIGHTER_PROJECTILE_STATE_END-FIGHTER_PROJECTILE_ACTIVE = 138, error, "PairShot, explosion and two-Raider PMG state budget changed"

; Menu music v2 voice state. It lives in the unowned tail of the PairShot RAM
; area ($548A onward): init_fighter_projectiles clears exactly
; FIGHTER_PROJECTILE_STATE_END-FIGHTER_PROJECTILE_ACTIVE bytes and never
; reaches here, gameplay never runs while the menu player does, and
; music_start_menu writes every byte before the first tick.
MUSIC_VOICE_STATE_START:
MUSIC_VOICE_BASE:      .res MUSIC_CHANNELS  ; AUDC base; $00 a drum, $01 voice off
MUSIC_VOICE_PITCH:     .res MUSIC_CHANNELS  ; pitch-table index the note started on
MUSIC_VOICE_ENVELOPE:  .res MUSIC_CHANNELS  ; macro-page cursor: envelope, or drum macro
MUSIC_VOICE_ARP:       .res MUSIC_CHANNELS  ; macro-page cursor: arpeggio
MUSIC_VOICE_ARP_START:  .res MUSIC_CHANNELS  ; the offset that arpeggio wraps back to
MUSIC_VOICE_STATE_END:

.assert MUSIC_VOICE_STATE_END-MUSIC_VOICE_STATE_START = MUSIC_CHANNELS*5, error, "menu music voice state budget changed"
.assert MUSIC_VOICE_STATE_END = $549E, lderror, "M3-H damaged-body reserve no longer follows menu voice state"
; L1 reservation only: future M3-H owns these 32 bytes during gameplay. The
; menu voice state above ends before it, and STARFIELD begins at $54E4.
M3H_DAMAGED_BODY_BUFFER:
    .res 32
M3H_DAMAGED_BODY_BUFFER_END:
; Formation renderer cache. Admission initializes all eight bytes after boot
; staging; the body buffer itself is populated lazily by the damage publisher.
M3H_BODY_INDEX:       .res 2
M3H_DAMAGE_STAGE:     .res 2
M3H_DAMAGE_RETRY:     .res 1
M3H_BODY_FLAGS:       .res 1       ; bit5 latched armoured look; bit0 copy valid
M3H_DAMAGE_SCRATCH:   .res 2
M3H_RENDER_STATE_END:
.assert M3H_DAMAGED_BODY_BUFFER = $549E, lderror, "M3-H damaged-body buffer moved"
.assert M3H_DAMAGED_BODY_BUFFER_END = $54BE, lderror, "M3-H damaged-body buffer grew"
.assert ENEMY_MEMBER_STATE = HEAVY_DAMAGE_MEMBER_STATE, lderror, "Heavy damage state ABI moved"
.assert ENEMY_TARGET_SLOT = HEAVY_DAMAGE_TARGET_SLOT, lderror, "Heavy damage target ABI moved"
.assert M3H_BODY_INDEX = HEAVY_BODY_INDEX, lderror, "M3-H body-index ABI moved"
.assert M3H_BODY_FLAGS = HEAVY_BODY_FLAGS, lderror, "M3-H body-flags ABI moved"
.assert M3H_RENDER_STATE_END <= $54E4, lderror, "M3-H render state reaches STARFIELD"
; VS65-254 (F1, the Spread-carrier frame over the PAL gate): every active
; PairShot's screen code and cell are mapped before the line-238 fence
; (prepare_fighter_projectile_overlays) and only copied after it. Written for
; every active slot each frame before the renderer reads them; never cleared.
FIGHTER_PROJECTILE_NEXT_CODE:     .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_NEXT_LO:       .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_NEXT_HI:       .res FIGHTER_PROJECTILE_SLOT_COUNT
FIGHTER_PROJECTILE_NEXT_END:
.assert FIGHTER_PROJECTILE_NEXT_END <= $54E4, lderror, "the PairShot mapping arrays reach STARFIELD"
.assert MUSIC_VOICE_STATE_END <= __STARFIELD_RUN__, lderror, "menu music voice state overruns the PairShot RAM area"

; The complete page is explicit BSS, but no byte is trusted after cold boot.
; init_entity_effects clears all 256 bytes before installing deterministic
; seeds and timers on startup and on every new game.
.segment "ENTITY_STATE"

ENTITY_ACTIVE_MASK:          .res 1
ENTITY_RENDERED_MASK:        .res 1
ENTITY_ACTIVE_COUNT:         .res 1
ENTITY_SPAWN_TIMER_LO:       .res 1
ENTITY_SPAWN_TIMER_HI:       .res 1
ENTITY_SPAWN_PHASE:          .res 1
ENTITY_RNG_STATE:            .res 1
ENTITY_FRAME_EVENTS:         .res 1
ENTITY_PENDING_DAMAGE:       .res 1
ENTITY_PENDING_CATEGORY:     .res 1
ENTITY_COLLISION_SLOT:       .res 1
ENTITY_ALLOCATION_RESULT:    .res 1
ENTITY_SCRATCH_SLOT:         .res 1
ENTITY_SCRATCH0:             .res 1
ENTITY_SCRATCH1:             .res 1
ENTITY_SCRATCH2:             .res 1
ENTITY_TYPE:                 .res ENTITY_SLOT_COUNT
ENTITY_STATE:                .res ENTITY_SLOT_COUNT
ENTITY_FLAGS:                .res ENTITY_SLOT_COUNT
ENTITY_X:                    .res ENTITY_SLOT_COUNT
ENTITY_Y:                    .res ENTITY_SLOT_COUNT
ENTITY_VX:                   .res ENTITY_SLOT_COUNT
ENTITY_VY:                   .res ENTITY_SLOT_COUNT
ENTITY_MOVE_ACCUMULATOR:     .res ENTITY_SLOT_COUNT
ENTITY_TIMER:                .res ENTITY_SLOT_COUNT
ENTITY_RENDER_ID:            .res ENTITY_SLOT_COUNT
ENTITY_COLLISION_CATEGORY:   .res ENTITY_SLOT_COUNT
ENTITY_SCREEN_LO:            .res ENTITY_SLOT_COUNT
ENTITY_SCREEN_HI:            .res ENTITY_SLOT_COUNT
; Only slot zero (debris, 2x1) owns character cells; the PMG pickup owns none.
; Its two cells index the first two bytes of ENTITY_BACKING0 (lower backing)
; and ENTITY_BACKING2 (the published screen codes the guarded erase checks),
; i.e. cell 1 uses the otherwise unused slot-1 byte. The A2 debris resolver
; reads ENTITY_BACKING0,y with y = cell, so this is the resolver's contract.
ENTITY_BACKING0:             .res ENTITY_SLOT_COUNT
ENTITY_BACKING1:             .res ENTITY_SLOT_COUNT
ENTITY_BACKING2:             .res ENTITY_SLOT_COUNT
ENTITY_BACKING3:             .res ENTITY_SLOT_COUNT
ENTITY_DRAWN_MASK:           .res ENTITY_SLOT_COUNT
ENTITY_HP:                   .res ENTITY_SLOT_COUNT
ENTITY_OWNER:                .res ENTITY_SLOT_COUNT
ENTITY_INTERACTIVE_END:

.assert ENTITY_INTERACTIVE_END-ENTITY_ACTIVE_MASK = 96, error, "interactive entity state must remain 96 bytes"
; Reuse the existing alignment hole for the bounded projectile publication and
; lower-cell lookup scratch. init_entity_effects clears the complete page.
FIGHTER_PROJECTILE_PUBLICATION_FRAME: .res 1
FIGHTER_PROJECTILE_OWNED_COUNT:       .res 1
LOWER_CELL_ADDR_LO:                   .res 1
LOWER_CELL_ADDR_HI:                   .res 1
LOWER_CELL_SAVED_DST_LO:              .res 1
LOWER_CELL_SAVED_DST_HI:              .res 1
LOWER_CELL_SAVED_X:                   .res 1
LOWER_CELL_SAVED_Y:                   .res 1
LOWER_CELL_VALUE:                     .res 1
LOWER_CELL_OWNER_SLOT:                .res 1
LOWER_CELL_OWNER_PART:                .res 1
.res $15

EFFECT_ACTIVE_MASK:          .res 1
EFFECT_RENDERED_MASK:        .res 1
EFFECT_ACTIVE_COUNT:         .res 1
EFFECT_ALLOCATION_RESULT:    .res 1
EFFECT_STATE:                .res EFFECT_SLOT_COUNT
EFFECT_SCRATCH_SLOT:         .res 1
EFFECT_SCRATCH0:             .res 1
EFFECT_SCRATCH1:             .res 1
EFFECT_SCRATCH2:             .res 1
EFFECT_TYPE:                 .res EFFECT_SLOT_COUNT
EFFECT_FLAGS:                .res EFFECT_SLOT_COUNT
EFFECT_X:                    .res EFFECT_SLOT_COUNT
EFFECT_Y:                    .res EFFECT_SLOT_COUNT
EFFECT_VX:                   .res EFFECT_SLOT_COUNT
EFFECT_VY:                   .res EFFECT_SLOT_COUNT
EFFECT_MOVE_ACCUMULATOR:     .res EFFECT_SLOT_COUNT
EFFECT_TIMER:                .res EFFECT_SLOT_COUNT
EFFECT_RENDER_ID:            .res EFFECT_SLOT_COUNT
EFFECT_COLLISION_CATEGORY:   .res EFFECT_SLOT_COUNT
EFFECT_SCREEN_LO:            .res EFFECT_SLOT_COUNT
EFFECT_SCREEN_HI:            .res EFFECT_SLOT_COUNT
EFFECT_BACKING0:             .res EFFECT_SLOT_COUNT
EFFECT_BACKING1:             .res EFFECT_SLOT_COUNT
EFFECT_BACKING2:             .res EFFECT_SLOT_COUNT
EFFECT_BACKING3:             .res EFFECT_SLOT_COUNT
EFFECT_DRAWN_MASK:           .res EFFECT_SLOT_COUNT
ENTITY_EFFECT_USED_END:

.assert EFFECT_ACTIVE_MASK = ENTITY_ACTIVE_MASK+$80, error, "effect pool must remain page-aligned at $8080"
.assert ENTITY_EFFECT_USED_END-ENTITY_ACTIVE_MASK = 244, error, "entity/effect live state must remain 244 bytes including alignment"
.res ENTITY_STATE_BYTES-(ENTITY_EFFECT_USED_END-ENTITY_ACTIVE_MASK)
ENTITY_EFFECT_STATE_END:

.assert ENTITY_ACTIVE_MASK = ENTITY_STATE_ADDRESS, error, "entity state must begin at $8000"
.assert ENTITY_EFFECT_STATE_END = ENTITY_STATE_ADDRESS+ENTITY_STATE_BYTES, error, "entity state must end at $80FF"
.assert __ENTITY_STATE_SIZE__ = ENTITY_STATE_BYTES, error, "entity BSS reservation must be exactly one page"

.export ENTITY_ACTIVE_MASK, ENTITY_RENDERED_MASK, ENTITY_ACTIVE_COUNT
.export ENTITY_SPAWN_TIMER_LO, ENTITY_SPAWN_PHASE, ENTITY_RNG_STATE, ENTITY_FRAME_EVENTS
.export ENTITY_TYPE, ENTITY_STATE, ENTITY_FLAGS, ENTITY_X, ENTITY_Y
.export ENTITY_SCREEN_LO, ENTITY_SCREEN_HI, ENTITY_BACKING0, ENTITY_DRAWN_MASK
.export EFFECT_ACTIVE_MASK, EFFECT_RENDERED_MASK, EFFECT_ACTIVE_COUNT
.export ENTITY_EFFECT_STATE_END

.segment "CODE"

; The first six bytes are interpreted by the Atari OS disk boot routine.
; Byte 1 (sector count) is patched by scripts/build.mjs after linking.
boot_header:
    .byte $00
    .byte $00
    .word $2000
    .word boot_return

; The OS enters at BOOTAD+6 after loading the consecutive boot sectors.
boot_entry:
    jsr boot_stage2_atr_entry
    lda #<$3B00
    sta MEMLO
    sta APPMHI
    lda #>$3B00
    sta MEMLO+1
    sta APPMHI+1

    lda #<start
    sta DOSVEC

    ; Owner decision A (2026-09-20): do not hand control back to the OS here.
    ; Returning made the game depend on OS coldstart jumping through DOSVEC,
    ; which it only does when no cartridge is enabled. With BASIC enabled the
    ; OS started BASIC instead (measured: PC $A8AA at frame 223, menu never
    ; reached), so the disk required the player to hold OPTION. Enter the game
    ; directly; DOSVEC stays published for the
    ; boot-smoke entry-identity invariant. The OS boot routine's return
    ; addresses are abandoned on the stack.
    jmp start

; boot_entry is exactly 24 bytes, so `start` still begins at $201E. That address
; is not decorative: scripts/build.mjs requires resident_runtime_suffix at
; $21C1 = start + $01A3, which is also BOOT_STAGE2's reviewed run address. The
; three bytes of `jmp start` replace the `nop` that used to hold the alignment
; and the `clc`/`rts` pair that returned to the OS; `boot_return`, the init
; vector the OS JSRs once before entering here, now shares the `rts` of
; `disable_basic_rom` below and is still patched into the boot header from the
; link map.

; The disk boot is the only entry: boot_entry runs boot_stage2_atr_entry and
; then enters start directly. RESET performs an OS cold start and repeats
; stage 2. DOSVEC identifies the entry; jumping through it without reloading
; stage 2 is unsupported (the packed $0C00 hold may contain menu/boss data).
start:
    sei

layout_d_hold_glue:
layout_d_hold_glue_end:

    lda #$00
    sta NMIEN
    sta DMACTL
    sta GRACTL
    sta AUDCTL

    ; Only this bounded prefix is stored verbatim in the boot payload. Preserve
    ; every source that later expansion can overwrite, expand BROADSIDE, then
    ; restore the byte-exact resident suffix at its linked address.
    jsr stage_boot_streams
layout_d_stage_boot_streams_complete:
    lda boot_chunk_ready
    cmp #$02
    beq :+
    jmp boot_stage2_error
:
    jsr unpack_resident_runtime
    ; Roadmap 4.5M-M2: the cold records that land inside the future ENTITY
    ; expansion (the merged low-C/GLUE record at COLD_LOW_GLUE_RECORD)
    ; and inside the entity-state page (the ABI record at DIRECTOR_ABI_STAGING)
    ; are consumed here, after the resident staging has been decoded and
    ; before unpack_entity_runtime; init_entity_effects clears $8000-$80FF
    ; much later. $7BD0-$7F0F is HYBRID_C_ARENA (4.5M-M3): its own record
    ; landed it in place before `start`, so nothing here copies it.
    .if DIRECTOR_ABI_BYTES > 0
    jsr publish_director_abi
    .else
    jsr stage_glue_holding
    .endif
layout_d_cold_publish_complete:
    jsr unpack_entity_runtime
layout_d_entity_unpack_complete:
    jsr stage_a2_kernel
    jsr init_entity_effects
    jsr unpack_weapon_pickup_phase_runtime
layout_d_glue_holding_complete:

    lda #STATE_LOADER
    sta game_state
    jsr unpack_loader_bitmap
    jsr show_loader
    jsr unpack_starfield_runtime
    jmp layout_d_publish_glue

broadside_unpack_command:
    jsr broadside_read_source
    cmp #$00
    beq broadside_unpack_done
    tax
    bmi @match
@literal:
    jsr broadside_read_source
    jsr broadside_write_destination
    dex
    bne @literal
    jmp broadside_unpack_command
@match:
    sta row_counter
    and #$03
    sta loader_dli_phase
    jsr broadside_read_source
    clc
    adc #$01
    sta loader_repeat_value
    lda loader_dli_phase
    adc #$00
    sta loader_dli_phase
    lda broadside_destination+1
    sec
    sbc loader_repeat_value
    sta broadside_match_source+1
    lda broadside_destination+2
    sbc loader_dli_phase
    sta broadside_match_source+2
    lda row_counter
    and #$7C
    lsr
    lsr
    clc
    adc #$03
    tax
broadside_copy_match:
broadside_match_source:
    lda $FFFF
    jsr broadside_write_destination
    inc broadside_match_source+1
    bne :+
    inc broadside_match_source+2
:
    dex
    bne broadside_copy_match
    jmp broadside_unpack_command
broadside_unpack_done:
    rts

; Two independent LZ streams expand into one continuous destination: the
; decoder's write operand simply carries on after stream A's terminator, so the
; runtime image is byte-identical to the single-stream build/starfield-runtime.bin.
unpack_starfield_runtime:
    lda #<STARFIELD_STAGING
    sta broadside_read_source+1
    lda #>STARFIELD_STAGING
    sta broadside_read_source+2
    lda #<__STARFIELD_RUN__
    sta broadside_destination+1
    lda #>__STARFIELD_RUN__
    sta broadside_destination+2
    jsr broadside_unpack_command
    lda #<STARFIELD_STAGING_B
    sta broadside_read_source+1
    lda #>STARFIELD_STAGING_B
    sta broadside_read_source+2
    jmp broadside_unpack_command

; Patched by scripts/build.mjs. A2 and ENTITY_CODE are preserved before the
; pickup stream moves to $4801 and may overwrite the one-shot capital-map
; workspace through $4EFD; those maps are rebuilt after the loader. The
; pickup copy must precede resident staging at $8100, whose maximum write would
; otherwise destroy the temporary packed source at $8C80. The first four
; records run before resident/entity expansion. The two starfield records run
; only after A2 has been published from $7F2B; the GLUE hold at $8100 has been
; filled by publish_director_abi (4.5M-M2) before that.
boot_stage_streams:
a2_kernel_source:
    .word $FFFF
    .word BOOT_A2_STAGING
    .word __A2_KERNEL_SIZE__
entity_packed_source:
    .word $FFFF
entity_staged_source:
    .word $FFFF
entity_packed_size:
    .word $FFFF
pickup_packed_source:
    .word WEAPON_PICKUP_PACKED_STAGING
    .word WEAPON_PICKUP_COLD_STAGING
pickup_packed_size:
    .word $FFFF
resident_packed_source:
    .word $FFFF
    .word PACKED_RESIDENT_STAGING
resident_packed_size:
    .word $FFFF
starfield_packed_source:
    .word $FFFF
    .word STARFIELD_STAGING
starfield_packed_size:
    .word $FFFF
starfield_packed_source_b:
    .word $FFFF
    .word STARFIELD_STAGING_B
starfield_packed_size_b:
    .word $FFFF
boot_stage_streams_end:

stage_boot_streams:
    lda #<boot_stage_streams
    sta frontend_data_ptr
    lda #>boot_stage_streams
    sta frontend_data_ptr+1
    lda #$05
    sta loader_dli_phase
stage_boot_stream_record:
@record:
    ldy #$00
    lda (frontend_data_ptr),y
    sta src_ptr
    iny
    lda (frontend_data_ptr),y
    sta src_ptr+1
    iny
    lda (frontend_data_ptr),y
    sta dst_ptr
    iny
    lda (frontend_data_ptr),y
    sta dst_ptr+1
    iny
    lda (frontend_data_ptr),y
    sta loader_repeat_value
    iny
    lda (frontend_data_ptr),y
    sta row_counter
    lda loader_dli_phase
    cmp #$01
    beq @prepared_starfield
    jsr copy_boot_stream
    clc
    lda frontend_data_ptr
    adc #$06
    sta frontend_data_ptr
    dec loader_dli_phase
    bne @record
@prepared_starfield:
    rts

.assert >boot_stage_streams = >(boot_stage_streams_end-1), error, "boot staging records cross a page"

; All boot preservation copies run backwards. Most records are disjoint, but
; packed ENTITY_CODE moves upward into a staging interval which overlaps the
; unread tail of its source. Backward copy gives that record memmove semantics
; without adding a gameplay-time renderer or another permanent buffer.
copy_boot_stream = copy_boot_stream_backward

stage_a2_kernel:
    ldy #$00
@copy_a2:
    lda BOOT_A2_STAGING,y
    sta __A2_KERNEL_RUN__,y
    iny
    bne @copy_a2
    jmp stage_starfield_stream

unpack_resident_runtime:
    lda #<PACKED_RESIDENT_STAGING
    sta broadside_read_source+1
    lda #>PACKED_RESIDENT_STAGING
    sta broadside_read_source+2
    lda #<resident_runtime_suffix
    sta broadside_destination+1
    lda #>resident_runtime_suffix
    sta broadside_destination+2
    jmp broadside_unpack_command

; ENTITY_CODE uses the future loader-bitmap destination as cold staging. The
; table first preserves resident, starfield and A2 sources, then the entity
; copy may overwrite their consumed boot bytes above the packed broadside.
; Entity expansion precedes unpack_loader_bitmap, and MAIN ends at $3FFF.
unpack_entity_runtime:
    lda entity_staged_source
    sta broadside_read_source+1
    lda entity_staged_source+1
    sta broadside_read_source+2
    lda #<__ENTITY_CODE_RUN__
    sta broadside_destination+1
    lda #>__ENTITY_CODE_RUN__
    sta broadside_destination+2
    jmp broadside_unpack_command

; Deferred starfield staging (roadmap 4.5M-M1). The table-driven boot copier
; is stage-2 overlay code at $21C1 that the resident suffix replaces at
; unpack_resident_runtime, so the two deferred records use the resident 960-byte
; pause-screen copy instead: one exact-window copy per stream, no spill. Stream
; A copies from the record that stage_boot_streams prepared in src_ptr/dst_ptr
; (its source and $7810 destination); stream B reloads its patched source from
; the table and lands at $81FA behind the GLUE hold. Reached through
; stage_a2_kernel after A2 has been published (the GLUE hold was filled by
; publish_director_abi before ENTITY expansion, 4.5M-M2); this routine replaced
; the retired pre-DFMC boot BROADSIDE unpack, so the fixed bootstrap prefix
; keeps its size.
stage_starfield_stream:
    jsr copy_pause_screen
    lda starfield_packed_source_b
    sta src_ptr
    lda starfield_packed_source_b+1
    sta src_ptr+1
    lda #<STARFIELD_STAGING_B
    sta dst_ptr
    lda #>STARFIELD_STAGING_B
    sta dst_ptr+1
    jmp copy_pause_screen

.assert __A2_KERNEL_SIZE__ > 0, error, "A2 kernel must not be empty"
.assert __A2_KERNEL_SIZE__ < $0100, error, "A2 kernel copy loop is limited to 255 bytes"
.assert __ENTITY_CODE_SIZE__ > 0, error, "ENTITY_CODE must not be empty"
.assert __ENTITY_CODE_SIZE__ <= ENTITY_CODE_RESERVED_BYTES, error, "ENTITY_CODE exceeds $9100-$9FFF"

; ENTITY_CODE_RESERVED_BYTES describes the $9000-$9FFF ENTITY_CODE_RAM area, not
; the first real neighbour above it: the encounter-director link places the
; DIRECTOR_C_PRE record at $9D5E, so $9D5E-$9FFF is phantom headroom that the
; ca65 asserts above cannot see. The link-time guard below is the one that
; actually fires before ENTITY_CODE overwrites somebody else's memory.
; PICKUP_CODE_RAM ends at $8B67 (fill tail); DIRECTOR_C_LOW starts at $8B88.
; __*_RAM_LAST__ is the address after the last byte used in the memory area.
.import __ENTITY_CODE_RAM_LAST__, __PICKUP_CODE_RAM_LAST__
.assert __ENTITY_CODE_RAM_LAST__ <= $9D5E, lderror, "ENTITY_CODE reaches the DIRECTOR_C_PRE record at $9D5E"
.assert __PICKUP_CODE_RAM_LAST__ <= $8B67, lderror, "PICKUP_CODE reaches the end of its $8776-$8B66 window"

broadside_read_source:
@source:
    lda __BROADSIDE_LOAD__
    inc @source+1
    bne :+
    inc @source+2
:
    rts

broadside_write_destination:
broadside_destination:
    sta __BROADSIDE_RUN__
    inc broadside_destination+1
    bne :+
    inc broadside_destination+2
:
    rts

; -----------------------------------------------------------------------------
; Frontend state machine

; Runtime HUD tables occupy bytes that were already zero-filled inside the
; fixed raw bootstrap prefix. Keeping them here avoids consuming compressed
; payload while leaving the prefix size and every startup address unchanged.
boot_chunk_ready:
    .byte $00

; Roadmap 4.5M-M3 left 14 B of zero padding here (the retired
; hybrid_c_heavy_publish copy; the Heavy window became part of the
; direct-landing HYBRID_C_ARENA) so that hostile_weapon_step_masks and every
; later address keep theirs. Owner decision A (2026-09-20) spends it, exactly:
; the routine below is 14 B including the rts, so in the shipping configuration
; every later address is unchanged and the compressed boot payload does not
; grow. The padding only existed when DIRECTOR_ABI_BYTES > 0; the routine is
; unconditional, so a DIRECTOR_ABI_BYTES = 0 link would grow the fixed
; bootstrap prefix by 14 B and say so at assembly time.
disable_basic_rom:
    ; Read-modify-write, so bit 0 (OS ROM enable) and bit 7 (self-test disable)
    ; are preserved, as are the 130XE bank-select bits a stock 65XE leaves set;
    ; only bit 1 is forced to 1, which unmaps the BASIC ROM from $A000-$BFFF.
    lda PORTB
    ora #$02
    sta PORTB
    ; BASICF is the flag the OS warm start re-reads to decide PORTB bit 1.
    ; Non-zero means disabled, so RESET does not map the ROM back in.
    lda #$01
    sta BASICF
; The OS boot init vector (boot header word at $2004) shares this rts. The OS
; JSRs it once, before it enters boot_entry at $2006, and the game has nothing
; to do there; sharing the byte costs the fixed bootstrap prefix nothing, and
; boot_entry has no spare byte left - its 24 bytes are what keeps start at
; $201E, which scripts/build.mjs requires (resident_runtime_suffix = $21C1).
boot_return:
    rts

; Indexed by weapon_class-1 (roadmap 4.5b): the frame_counter mask that must be
; zero for a hostile shot of that class to step this frame (0 = every frame,
; 1 = every second frame). Like the HUD tables it sits in the raw prefix
; padding, so the compressed boot payload and its ATR decode time do not grow.
hostile_weapon_step_masks:
    EMIT_HOSTILE_WEAPON_STEP_MASKS

.assert *-start <= $01A3, error, "resident bootstrap prefix exceeds its fixed boundary"
.res $01A3-(*-start)
resident_runtime_suffix:
stage_glue_holding:
    ; 250 backward indices are equivalent to 250 forward indices offset by
    ; six. Since 4.5M-M2 the GLUE image travels in the merged low-C/GLUE cold
    ; record (LAYOUT_D_GLUE_STAGING) and is held at $8100 as soon as
    ; unpack_resident_runtime has consumed the resident staging: reached from
    ; publish_director_abi, before ENTITY expands over the record.
    ldy #$06
@hold_glue:
    lda LAYOUT_D_GLUE_STAGING-$06,y
    sta LAYOUT_D_GLUE_HOLDING-$06,y
    iny
    bne @hold_glue
    rts
    .if DIRECTOR_ABI_BYTES > 0
    ; 4.5M-M3: the retired Heavy publish tail-jump (3 B) leaves 2 B of padding
    ; so that the resident suffix keeps every later address.
    .res 2
    .endif

.if DIRECTOR_ABI_BYTES > 0
; The hybrid ABI cold record lands in the entity-state page directly after A2
; staging (DIRECTOR_ABI_STAGING, 4.5M-M2). Its final $8701 range lies inside
; the resident staging interval that unpack_resident_runtime has just consumed,
; and init_entity_effects clears $8000-$80FF later, so publish it here: after
; the resident unpack and before unpack_entity_runtime, whose expansion covers
; the merged low-C/GLUE record consumed by the calls below.
publish_director_abi:
    ldy #DIRECTOR_ABI_BYTES-1
@copy:
    lda DIRECTOR_ABI_STAGING,y
    sta DIRECTOR_ABI_RUNTIME,y
    dey
    bpl @copy
    ; The copied veneer owns the bounded low-C publisher (the head of the
    ; merged record at COLD_LOW_GLUE_RECORD). The lifecycle and archetype
    ; extension is held as a packed stream in the pause-backup range; expand
    ; it now, then hold GLUE from the merged record (stage_glue_holding)
    ; before ENTITY expands over it.
    jsr DIRECTOR_PUBLISH_LOW
    lda #<HYBRID_C_EXT_STAGING
    sta broadside_read_source+1
    lda #>HYBRID_C_EXT_STAGING
    sta broadside_read_source+2
    lda #<HYBRID_C_EXT_RUNTIME
    sta broadside_destination+1
    lda #>HYBRID_C_EXT_RUNTIME
    sta broadside_destination+2
    jsr broadside_unpack_command
    jmp stage_glue_holding      ; GLUE hold
    .assert HYBRID_C_EXT_BYTES > 0, error, "hybrid lifecycle extension must not be empty"
    .assert HYBRID_C_EXT_BYTES <= $383, error, "hybrid lifecycle extension exceeds $8C7D-$8FFF"
.endif

; C1: executable frontend code arrives with the checked menu image. The
; c1_free_* reservations below retain all gameplay/level-image call addresses;
; they contain no live code or data and are not spent by this task.
.segment "MENU_CODE"
frontend_loop:
    jsr wait_frame
    lda game_state
    cmp #STATE_MAIN_MENU
    beq @restore_palette
    cmp #STATE_OPTIONS
    bne :+
    jsr set_frontend_standard_palette
    jmp :+
@restore_palette:
    jsr music_tick
    jsr menu_star_frame_tick    ; restores the palette, then twinkles the sky
:
frontend_input_poll:
    jsr ATTRACT_MENU
    and #$0F
    sta stick_value
    cmp #$0F
    bne @active_input
    lda TRIG0
    beq @active_input

    lda #$01                    ; double-width ships at 160-color-clock scale
    sta frontend_input_armed
    jmp frontend_loop

@active_input:
    lda frontend_input_armed
    beq frontend_loop
    lda #$00
    sta frontend_input_armed
    jsr dispatch_frontend_input
    jmp frontend_loop

dispatch_frontend_input:
    lda game_state
    cmp #STATE_MAIN_MENU
    beq handle_main_menu_input
    cmp #STATE_OPTIONS
    bne :+
    jmp handle_options_input
:
    cmp #STATE_TOP_SCORES
    bne :+
    jmp handle_top_scores_input
:
    cmp #STATE_EXIT_CONFIRM
    bne :+
    jmp handle_exit_input
:
    cmp #STATE_GAME_OVER
    bne :+
    jmp handle_game_over_input
:
    rts

handle_main_menu_input:
    ldx #$03
    lda stick_value
    and #$01
    bne :+
    jsr toggle_main_menu_highlight
    jmp move_selection_up
:
    lda stick_value
    and #$02
    bne :+
    jsr toggle_main_menu_highlight
    jmp move_selection_down
:
    lda TRIG0
    bne @done

    lda frontend_selection
    bne :+
    jmp menu_start_flash        ; 4.3: loader screen + level read, then start_gameplay
:
    cmp #$01
    beq @options
    cmp #$02
    beq @top_scores
    jmp enter_exit_confirmation
@done:
    rts
@options:
    jmp enter_options
@top_scores:
    jmp enter_top_scores

.segment "CODE"
c1_free_frontend_loop:
    .res 141, $00
c1_free_frontend_loop_end:
.segment "MENU_CODE"
handle_options_input:
    jmp handle_options_input_resident

.segment "CODE"
c1_free_handle_options_input:
    .res 3, $00
c1_free_handle_options_input_end:
.segment "BROADSIDE"
.segment "MENU_CODE"
handle_options_input_resident:
    ldx #$03
    lda stick_value
    and #$01
    bne :+
    jmp move_selection_up
:
    lda stick_value
    and #$02
    bne :+
    jmp move_selection_down
:
    lda frontend_selection
    beq @sound_row
    cmp #$01
    beq @game_music_row
    cmp #$02
    beq @difficulty_row
@back_row:
    lda TRIG0
    bne @done
    jmp enter_main_menu
@sound_row:
    lda stick_value
    and #$0C
    cmp #$0C
    beq :+
    jmp toggle_sound
:
    lda TRIG0
    bne :+
    jmp toggle_sound
:
    rts
@game_music_row:
    lda stick_value
    and #$0C
    cmp #$0C
    beq :+
    jmp toggle_game_music
:
    lda TRIG0
    bne :+
    jmp toggle_game_music
:
    rts
@difficulty_row:
    lda stick_value
    and #$04
    beq select_previous_difficulty
    lda stick_value
    and #$08
    beq select_next_difficulty
@done:
    rts

; M4-B: GAME OVER is only reached after a game, so the checked overlay is
; resident and owns its input (initials, then FIRE to the menu). TOP SCORES can
; open before START and keeps the resident FIRE-back body.
.segment "BROADSIDE"
.ifdef ENEMY_LIGHT_TICK
; VS65-202 (campaign enemies v2 T4, owner decision 2026-12-03): the region
; core's hit hook, at the head of BROADSIDE's C1 hole - BROADSIDE ships in an
; extension record with sector room, so it costs no boot sector, and the hole
; is resident in every phase. A run whose types block or cap shots
; (REGION_RUN_FN_HIT) patches light_shot's JSR WEAPON_ROLES_LIGHT_HIT operand
; to here and records it in the undo list like the other hooks; no shipped
; run before T7 does, so light_shot keeps its stock bytes (0 cycles). JSR'd
; with A = the shot's Spread tags (Z from them), X = the shot, Y = the slot,
; exactly as WEAPON_ROLES_LIGHT_HIT is; returns enemy_light_hit's A. A stock
; slot pays a push, the record load, the untaken branch, a pull and the jump
; (+16 cycles per stock Light hit while installed). A region slot (record 0,
; as the tick hook's discriminator) asks the run, which disposes of the shot
; (REGION_RUN_FN_HIT): the stock hit, a Spread hit capped to a plain one, or
; the shot absorbed - spent with no hit stat (owner: a blocked shot is a miss
; for accuracy) and no damage, A = 0 for the survived-hit flash. A refused
; call (the run gone) is a plain stock hit.
region_hit_hook:
    pha
    lda LIGHT_ARCHETYPE_OFFSET,y
    beq @region
    pla                          ; Z from the tags again
    jmp WEAPON_ROLES_LIGHT_HIT
@region:
    pla
    ldx #REGION_RUN_FN_HIT
    jsr REGION_RUN_CALL          ; Y survives the veneer's refusal
    bcc @done                    ; A = the run's hit return
    ldx LIGHT_SLOT_SAVE          ; the shot
    lda #$00                     ; no Spread bonus
    jmp WEAPON_ROLES_LIGHT_HIT
@done:
    rts
region_hit_hook_end:
.export region_hit_hook, region_hit_hook_end
.assert REGION_LIGHT_RECORD = 0, error, "the hit hook's discriminator is a BEQ"
; VS65-216 (critic VS65-214 G3): the shot-render hook, in the same hole. The
; Light ticks run after the frame's hit scan, so a Shutter that steps sideways
; into a player bolt's column draws, and the bolt is then drawn over one of its
; two cells, for the one frame before next frame's scan registers the contact
; (the block): half the shut silhouette dropped out. A run whose type blocks
; shots (REGION_RUN_BLOCK: the Shutter's) patches
; render_fighter_projectile_overlays' JSR player_projectile_solid_backing
; operand to here (undo list) and writes that type's look key to
; region_shot_guard; disarmed, the site holds its stock bytes again and the
; guard is never read. A = the shot's backing (not space), X = the shot, Y = 0
; on entry and on return. A cell of a pair that wears the guarded look (its
; pair codes or its quad's) publishes nothing this frame - C=1, like solid
; art, but the shot stays live (the scan takes it next frame) - so the
; Shutter keeps both halves; every other cell takes the stock solid test.
; Render only. Cost while installed, per bolt over a non-space cell (MEASURED,
; tests/region-shutter.test.mjs): at most 108 cycles (three pairs, then the
; stock test of a hull cell); a bolt over space never calls it.
region_shot_hook:
    pha
    ldy #(LIGHT_APPEARANCE_PAIRS_ABI-1)
@pair:
    lda LIGHT_PAIR_KEY,y
    cmp region_shot_guard
    bne @next
    pla
    pha
    and #$7E                     ; the pair's glyph: no attribute, no cell bit
    cmp region_shot_pair_glyph,y
    beq @hide
    and #$7C                     ; the quad's four
    cmp region_shot_quad_glyph,y
    beq @hide
@next:
    dey
    bpl @pair
    pla
    iny                          ; Y = 0
    jmp player_projectile_solid_backing
@hide:
    pla
    ldy #$00
    sec
    rts
region_shot_pair_glyph:
    .byte WEAPON_PICKUP_GLYPH_BASE, WEAPON_PICKUP_GLYPH_BASE+2, WEAPON_PICKUP_GLYPH_BASE+4
region_shot_quad_glyph:
    .byte LIGHT_QUAD_CODE_PAIR0 & $7C, LIGHT_QUAD_CODE_PAIR1 & $7C, LIGHT_QUAD_CODE_PAIR2 & $7C
; The guarded look key (a region look, $C0 | n): the blocking run's INSTALL
; writes it. 0 while no such run was ever installed.
region_shot_guard:
    .byte $00
region_shot_hook_end:
.export region_shot_hook, region_shot_hook_end, region_shot_guard
LIGHT_APPEARANCE_PAIRS_ABI = 3   ; light-kernel.s LIGHT_APPEARANCE_PAIRS
.assert (LIGHT_QUAD_CODE_PAIR0 | LIGHT_QUAD_CODE_PAIR1 | LIGHT_QUAD_CODE_PAIR2) & $83 = 0, error, "a quad's base glyph is a multiple of 4 below 128"
.assert WEAPON_PICKUP_GLYPH_BASE = 120, error, "the Light pairs are glyphs 120-125"
c1_free_handle_options_input_resident:
    .res 93 - (region_shot_hook_end - region_hit_hook), $00
.else
c1_free_handle_options_input_resident:
    .res 93, $00
.endif
c1_free_handle_options_input_resident_end:
.segment "CODE"
handle_game_over_input:
    jmp CAMPAIGN_GAME_OVER_INPUT

.segment "MENU_CODE"
handle_top_scores_input:
    lda TRIG0
    bne @done
    jmp enter_main_menu
@done:
    rts

handle_exit_input:
    lda stick_value
    and #$05                    ; UP or LEFT selects NO
    cmp #$05
    bne @select_no
    lda stick_value
    and #$0A                    ; DOWN or RIGHT selects YES
    cmp #$0A
    bne @select_yes
    lda TRIG0
    bne @done
    lda frontend_selection
    beq @return_to_menu
    jmp enter_exited_state
@return_to_menu:
    jmp enter_main_menu
@done:
    rts
@select_no:
    lda #$00
    beq set_exit_selection
@select_yes:
    lda #$01
set_exit_selection:
    sta frontend_selection
    jmp update_frontend_marker

.segment "CODE"
c1_free_handle_top_scores_input:
    .res 52, $00
c1_free_handle_top_scores_input_end:
move_selection_up:
    lda frontend_selection
    bne :+
    stx frontend_selection
    jmp update_frontend_marker
:
    dec frontend_selection
    jmp update_frontend_marker

move_selection_down:
    lda frontend_selection
    cpx frontend_selection
    bne :+
    lda #$00
    sta frontend_selection
    jmp update_frontend_marker
:
    inc frontend_selection
    jmp update_frontend_marker

.segment "RODATA"
.segment "MENU_CODE"
toggle_sound:
    lda sound_enabled
    eor #$01
    sta sound_enabled
    bne :+
    jsr silence_audio
:
    jmp draw_sound_value

.segment "RODATA"
c1_free_toggle_sound:
    .res 14, $00
c1_free_toggle_sound_end:
.segment "CODE"
.segment "MENU_CODE"
toggle_game_music:
    jsr toggle_game_music_setting
    jmp draw_game_music_value

.segment "CODE"
c1_free_toggle_game_music:
    .res 6, $00
c1_free_toggle_game_music_end:
toggle_game_music_setting:
    lda GAME_MUSIC_ENABLED
    eor #$01
    sta GAME_MUSIC_ENABLED
    rts

.segment "BROADSIDE"
.segment "MENU_CODE"
select_previous_difficulty:
    lda DIFFICULTY_SETTING
    bne :+
    lda #DIFFICULTY_HARD
    bne set_difficulty
:
    sec
    sbc #$01
    bcs set_difficulty

select_next_difficulty:
    lda DIFFICULTY_SETTING
    cmp #DIFFICULTY_HARD
    bne :+
    lda #DIFFICULTY_EASY
    beq set_difficulty
:
    clc
    adc #$01
set_difficulty:
    sta DIFFICULTY_SETTING
    jmp draw_difficulty_value

.segment "BROADSIDE"
; VS65-246 (owner order 2026-12-10, item 2: the capital-entry fence hot spot,
; VS65-242). The capital's entry frame is a fence-bound fighter frame, and
; on it l2_c_enter built the island lookup (L2_LOOKUP: 120 entries cleared,
; then the sector's spans filled) - up to 3,526 CPU cycles, ~7,000 of fence
; margin under the playfield's DMA - before that frame's first hull row,
; whose draw reads it. The Director raises CAPITAL_DUE in a frame's world
; segment and tests the entry in a later frame's player segment, so the
; lookup is built here, in the sector segment of the frame the flag rose in,
; for the sector the Director has just entered: the same bytes the entry
; would write (the build reads only that index and the level's island page,
; and nothing reads or writes the lookup outside a capital). The lookup
; half's first opcode then becomes an RTS, so the entry's l2_c_enter
; (direct, or through the repair dock's dock_enter) sets the capital's phase
; and returns; once the flag is consumed (the entry, in the player segment),
; the next frame here puts the LDA back. Only while L2 is valid: its overlay
; is resident then (a boss slot holds $1C08 after L2_DISARM). A capital whose
; flag rose while the previous sector state still held builds at its entry
; as before. Gameplay identical; 22 cycles a frame with no capital due.
L2_C_ENTER_LOOKUP = $1C08       ; l2_c_enter + 27: LDA #CLEAR_STRIPE (scripts/build.mjs checks it)
L2_C_ENTER_LOOKUP_OPCODE = $A9  ; LDA #imm; bit 7 set (the RTS's, $60, clear)
.export L2_C_ENTER_LOOKUP
capital_lookup_prebuild:
    lda L2_VALID
    beq @drain
    bit DIRECTOR_STATE_FLAGS
    bpl @restore                ; no capital due (any more)
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_OPEN
    bne @drain                  ; the sector state the entry waits for
    bit L2_C_ENTER_LOOKUP
    bpl @drain                  ; the RTS: built already
    jsr L2_C_ENTER_LOOKUP       ; the lookup for the capital sector just entered
    lda #$60                    ; RTS: the entry's l2_c_enter stops after its phase
    bne @store                  ; always
@restore:
    lda #L2_C_ENTER_LOOKUP_OPCODE
@store:
    sta L2_C_ENTER_LOOKUP
@drain:
    jmp HYBRID_SECTOR_FORCE_FINAL_DRAIN
capital_prebuild_end:
; It takes C1's 34-B hole here and 3 B of the next one (c1_free_draw_difficulty_value),
; so every later BROADSIDE address stays put; BROADSIDE is its own boot
; record (packed slack 49 B), not the initial block.
.assert capital_prebuild_end - capital_lookup_prebuild = 34 + 3, error, "the capital lookup prebuild must fill C1's hole and 3 B of the next"
.segment "CODE"
enter_main_menu:
    lda #STATE_MAIN_MENU
    bne enter_frontend_state

enter_options:
    lda #STATE_OPTIONS
    bne enter_frontend_state

enter_top_scores:
    lda #STATE_TOP_SCORES
    bne enter_frontend_state

enter_exit_confirmation:
    lda #STATE_EXIT_CONFIRM
    bne enter_frontend_state

enter_game_over:
    lda #STATE_GAME_OVER
    bne enter_frontend_state

; Both frontend entry paths call this with A=$00 after display and PMG DMA are
; blanked. Disable NMI first, then clear the final DMA-fed GTIA graphics bytes;
; memory-only clear_pmg is not sufficient here.
clear_pmg_graphics_latches:
.export clear_pmg_graphics_latches
    sta NMIEN
    ldx #$04
@loop:
    sta GRAFP0,x
    dex
    bpl @loop
    rts

enter_frontend_state:
    sta game_state
    jsr music_stop
    lda #$00
    sta DMACTL
    sta GRACTL
    jsr region_disarm           ; GAME OVER/menu/quit: hooks back, blank, invalidate L2
    ldx game_state
    cpx #STATE_GAME_OVER
    beq @reload
    cpx #STATE_MAIN_MENU
    bne @ready
@reload:
    ldx #OVERLAY_MENU_DATA
    jsr SECTOR_READER_READ_RUN
    bcs @read_failed
    jsr copy_frontend_extended_glyphs
@ready:
    lda game_state
    cmp #STATE_MAIN_MENU
    bne :+
    jsr music_start_menu
:
    .assert FRONTEND_DEFAULT_SELECTION = 0, error, "frontend reset shares the default and input latch value"
    lda #FRONTEND_DEFAULT_SELECTION
    sta frontend_selection
    sta frontend_input_armed
    jsr select_frontend_display
    jsr render_frontend_state
    jsr wait_frame_start
    lda #$22                    ; normal playfield; frontend uses no PMG DMA
    ldx game_state
    cpx #STATE_OPTIONS
    beq @footer_dli
    cpx #STATE_MAIN_MENU
    bne :+
@footer_dli:
    lda #$80                    ; one DLI switches the ANTIC 2 hint palette
    sta NMIEN
    lda #MAIN_MENU_DMA
:
    sta DMACTL
    rts
@read_failed:
    ; The failure screen abandons this frontend call and retries via quit.
    ; Drop our caller's return address so each FIRE retry keeps the same SP.
    tax
    pla
    pla
    txa
    jmp SECTOR_READER_FAILURE_SCREEN
frontend_menu_ready = @ready

.segment "MENU_CODE"
enter_exited_state:
    lda #STATE_EXITED
    sta game_state
    lda #$00
    sta DMACTL
    sta GRACTL
    sta NMIEN
    jsr music_stop
    jsr select_frontend_display
    jsr render_frontend_state
    jsr wait_frame_start
    lda #$22
    sta DMACTL
@wait:
    jsr wait_frame
    jmp @wait

.segment "CODE"
c1_free_enter_exited_state:
    .res 38, $00
c1_free_enter_exited_state_end:

select_frontend_display:
    lda #>FRONTEND_CHARSET
    sta CHBASE
    lda game_state
    cmp #STATE_GAME_OVER
    beq @game_over
    cmp #STATE_PAUSED
    beq frontend_text_mode
    cmp #STATE_PAUSE_QUIT_CONFIRM
    beq frontend_text_mode
    jmp select_menu_display
@game_over:
    lda #<game_over_display_list
    sta DLISTL
    lda #>game_over_display_list
    sta DLISTH
    jsr set_frontend_standard_palette
    lda #$46
    sta COLPF2
    rts

frontend_text_mode:
    lda #<frontend_text_display_list
    sta DLISTL
    lda #>frontend_text_display_list
    sta DLISTH
    lda #$0E                    ; ANTIC 2 neutral-white luminance
    sta COLPF1
    lda #$00                    ; ANTIC 2 black hue/background
    sta COLPF2
    sta COLBK
    rts

c1_free_select_frontend_display:
    .res 128 - (* - select_frontend_display), $00
c1_free_select_frontend_display_end:
.segment "MENU_CODE"
select_menu_display:
    cmp #STATE_MAIN_MENU
    beq select_menu_main
    cmp #STATE_OPTIONS
    beq select_menu_options
    cmp #STATE_TOP_SCORES
    beq select_menu_top
    jmp frontend_text_mode
select_menu_main:
    lda #<main_menu_display_list
    sta DLISTL
    lda #>main_menu_display_list
    sta DLISTH
    lda #<frontend_hint_dli
    sta VDSLST
    lda #>frontend_hint_dli
    sta VDSLST+1
    jmp set_frontend_standard_palette

select_menu_options:
    lda #<options_display_list
    sta DLISTL
    lda #>options_display_list
    sta DLISTH
    lda #<frontend_hint_dli
    sta VDSLST
    lda #>frontend_hint_dli
    sta VDSLST+1
    jmp set_frontend_standard_palette

select_menu_top:
    lda #<top_scores_display_list
    sta DLISTL
    lda #>top_scores_display_list
    sta DLISTH
    jmp set_frontend_standard_palette

.segment "CODE"

set_frontend_standard_palette:
    lda #$0E                    ; ANTIC 6/7 bank 0: cold white
    sta COLPF0
    lda #$1E                    ; ANTIC 6/7 bank 1: amber title and values
    sta COLPF1
    lda #$84                    ; ANTIC 4 steel structure / bank 2
    sta COLPF2
    lda #KAWASAKI_GREEN        ; ANTIC 6/7 bank 3: active option
    sta COLPF3
    lda #$00
    sta COLBK
    rts

; The divider's DLI changes only the following ANTIC 2 hint row. The main
; frontend loop restores the scene palette after visible DMA on every frame.
.segment "MENU_CODE"
frontend_hint_dli:
    pha
    lda #$00
    sta WSYNC
    lda #$0E
    sta COLPF1
    lda #$00
    sta COLPF2
    pla
    rti

c1_frontend_hint_dli_end:
.segment "CODE"
c1_free_frontend_hint_dli:
    .res c1_frontend_hint_dli_end - frontend_hint_dli, $00
c1_free_frontend_hint_dli_end:
render_frontend_state:
    lda game_state
    sec
    sbc #STATE_MAIN_MENU
    asl
    tax
    lda frontend_screen_data,x
    sta frontend_data_ptr
    lda frontend_screen_data+1,x
    sta frontend_data_ptr+1
    jsr render_frontend_data
    lda game_state
    cmp #STATE_GAME_OVER
    bcs :+
    jmp render_menu_state
:
    cmp #STATE_GAME_OVER
    bne :+
    jsr draw_game_over_structure
    jmp draw_game_over_scores
:
    cmp #STATE_PAUSED
    bne :+
    jsr draw_game_music_value
:
    jmp update_frontend_marker
c1_free_render_frontend_state:
    .res 83 - (* - render_frontend_state), $00
c1_free_render_frontend_state_end:
.segment "MENU_CODE"
render_menu_state:
    lda game_state
    cmp #STATE_MAIN_MENU
    bne :+
    jsr draw_main_menu_scene
    jsr style_main_menu_title
    jmp update_frontend_marker
:
    cmp #STATE_OPTIONS
    bne :+
    jsr draw_options_structure
    jmp update_frontend_marker
:
    cmp #STATE_TOP_SCORES
    bne :+
    jsr draw_top_scores_structure
    jmp draw_top_score_rows
:
    jmp update_frontend_marker

.segment "CODE"

.segment "ENTITY_RUN_PAD"
    .res 1

.segment "ENTITY_CODE"

; Static H3.1 structure and six-glyph ANTIC 4 PlayerFighter. This runs once with DMA
; disabled and never enters the gameplay hot path.
.segment "MENU_CODE"
draw_main_menu_scene:
    ldx #25
@line:
    lda #CH_FRONT_RULE_TOP
    sta SCREEN+MAIN_MENU_LINE_TOP_OFFSET+7,x
    lda #CH_FRONT_RULE_BOTTOM
    sta SCREEN+MAIN_MENU_LINE_BOTTOM_OFFSET+7,x
    dex
    bpl @line
    ; VS65-121: four emblem columns, 18-21; the codes' bit patterns step
    ; 52+x -> 56+x -> 60+x with one EOR and one ORA.
    ldx #$03
@player_fighter:
    txa
    ora #CH_FRONT_PLAYER_FIGHTER_TOP_LEFT
    sta SCREEN+MAIN_MENU_PLAYER_FIGHTER_TOP_OFFSET+18,x
    eor #$0C
    sta SCREEN+MAIN_MENU_PLAYER_FIGHTER_BOTTOM_OFFSET+18,x
    ora #$04
    sta SCREEN+MAIN_MENU_LINE_BOTTOM_OFFSET+18,x
    dex
    bpl @player_fighter
    jsr menu_hscrol_store       ; A = CH_FRONT_RULE_BOTTOM: HSCROL 12
    jmp build_menu_star_glyphs
.assert CH_FRONT_PLAYER_FIGHTER_TOP_LEFT = $34, error, "the emblem loop's ORA/EOR steps assume codes 52-63"


style_main_menu_title:
    ldx #MAIN_MENU_TITLE_LENGTH-1
@title:
    lda SCREEN+MAIN_MENU_TITLE_OFFSET+MAIN_MENU_TITLE_COLUMN,x
    ora #ANTIC67_COLOR_PF1
    sta SCREEN+MAIN_MENU_TITLE_OFFSET+MAIN_MENU_TITLE_COLUMN,x
    dex
    bpl @title
    rts


; VS65-121 (critic round 6, #1/#3/#4): one axis, the rules' 167.5. The
; rules span ANTIC 4 columns 2-37 (x 24-311); the rows hold the marker in
; column 0, the labels from column 1 (the rules' left end) and the values
; flush right in column 18 (the rules' right end): DIFFICULTY and ROOKIE keep
; two empty cells between them. The side ticks are gone (column 0 is the
; marker's). The title is drawn at column 7 on an HSCROL row (half a cell
; right, centred).
draw_options_structure:
    ldx #6
@title:
    lda SCREEN+OPTIONS_TITLE_OFFSET+OPTIONS_TITLE_COLUMN,x
    ora #ANTIC67_COLOR_PF1
    sta SCREEN+OPTIONS_TITLE_OFFSET+OPTIONS_TITLE_COLUMN,x
    dex
    bpl @title
    ldx #35
@line:
    lda #CH_FRONT_RULE_OPTIONS_BOTTOM
    sta SCREEN+OPTIONS_LINE_BOTTOM_OFFSET+2,x
    lda #CH_FRONT_RULE_TOP
    sta SCREEN+OPTIONS_LINE_TOP_OFFSET+2,x
    dex
    bpl @line
    lda #MENU_HSCROL
    jmp menu_hscrol_store

; VS65-121 (critic round 6, #26/B17): FIRE on START GAME shows the row in the
; menu's white for two frames before the reader blanks the display (the lime
; $DE is already at the top luminance; recolour only, no new hue).
menu_start_flash:
    lda #$0E
    sta COLPF3
    jsr wait_frame
    jsr wait_frame
    jmp SECTOR_READER_ENTRY
    .res draw_main_menu_scene + 103 - *, $00   ; never executed
    .assert * = draw_main_menu_scene + 103, error, "the menu structure block must keep its 103 bytes"

draw_top_scores_structure:
    ldx #9
@title:
    lda SCREEN+TOP_TITLE_OFFSET+5,x
    ora #ANTIC67_COLOR_PF1
    sta SCREEN+TOP_TITLE_OFFSET+5,x
    dex
    bpl @title
    lda #CH_FRONT_LINE
    ldx #31
@line:
    sta SCREEN+TOP_LINE_TOP_OFFSET+4,x
    sta SCREEN+TOP_LINE_BOTTOM_OFFSET+4,x
    dex
    bpl @line
    lda #(CH_FRONT_PIPE|ANTIC67_COLOR_PF2)
    sta SCREEN+TOP_HEADER_OFFSET+8                ; VS65-145: the rows' divider cell
    ldx #8
@footer:
    lda SCREEN+TOP_FOOTER_OFFSET+6,x
    ora #ANTIC67_COLOR_PF3
    sta SCREEN+TOP_FOOTER_OFFSET+6,x
    dex
    bpl @footer
    rts

.segment "ENTITY_CODE"
c1_free_menu_draws:
    .res 148, $00
c1_free_menu_draws_end:
draw_game_over_structure:
    ldx #8
@title:
    lda SCREEN+GAME_OVER_TITLE_OFFSET+5,x
    ora #ANTIC67_COLOR_PF2
    sta SCREEN+GAME_OVER_TITLE_OFFSET+5,x
    dex
    bpl @title
    lda #CH_FRONT_LINE
    ldx #38                      ; VS65-145 (critic 144 M6): cells 0-38, x 8-319, under both ticks
@line:
    sta SCREEN+GAME_OVER_LINE_TOP_OFFSET,x
    sta SCREEN+GAME_OVER_LINE_BOTTOM_OFFSET,x
    dex
    bpl @line
    lda #(CH_FRONT_PIPE|ANTIC67_COLOR_PF2)
    sta SCREEN+GAME_OVER_SCORE_ROW_OFFSET
    sta SCREEN+GAME_OVER_SCORE_ROW_OFFSET+19
    sta SCREEN+GAME_OVER_TOP_ROW_OFFSET
    sta SCREEN+GAME_OVER_TOP_ROW_OFFSET+19
    ldx #15
@footer:
    lda SCREEN+GAME_OVER_FOOTER_OFFSET+1,x
    ora #ANTIC67_COLOR_PF3
    sta SCREEN+GAME_OVER_FOOTER_OFFSET+1,x
    dex
    bpl @footer
    rts

.segment "CODE"

render_frontend_data:
    jsr clear_screen
; fix/boss-polish: the records drawn over the screen as it is (the boss
; loading screen's title, under its WARNING - src/hybrid/light-kernel.s).
render_frontend_records:
    jsr read_frontend_data
    cmp #$FF
    beq @done
    sta dst_ptr
    jsr read_frontend_data
    sta dst_ptr+1
@text:
    jsr read_frontend_data
    cmp #$00
    beq render_frontend_records
    jsr encode_frontend_character
    ldy #$00
    sta (dst_ptr),y
    inc dst_ptr
    bne @text
    inc dst_ptr+1
    jmp @text
@done:
    rts

; Maps the limited frontend ASCII contract to compact glyph indices 0-42.
encode_frontend_character:
    cmp #' '
    bne :+
    lda #CH_FRONT_SPACE
    rts
:
    cmp #'0'
    bcc @punctuation
    cmp #'9'+1
    bcs @letters
    sec
    sbc #'0'-CH_FRONT_ZERO
    rts
@letters:
    cmp #'A'
    bcc @punctuation
    cmp #'Z'+1
    bcs @punctuation
    sec
    sbc #'A'-CH_FRONT_A
    rts
@punctuation:
    cmp #'-'
    bne :+
    lda #CH_FRONT_DASH
    rts
:
    cmp #'.'
    bne :+
    lda #CH_FRONT_DOT
    rts
:
    cmp #'/'
    bne :+
    lda #CH_FRONT_SLASH
    rts
:
    cmp #':'
    bne :+
    lda #CH_FRONT_COLON
    rts
:
    lda #CH_FRONT_QUESTION
    rts

read_frontend_data:
    ldy #$00
    lda (frontend_data_ptr),y
    inc frontend_data_ptr
    bne :+
    inc frontend_data_ptr+1
:
    rts

update_frontend_marker:
    lda game_state
    cmp #STATE_OPTIONS
    bne :+
    jmp draw_options_labels
:
    ldx #$00
    ldy #$04
    cmp #STATE_MAIN_MENU
    beq @clear
    ldx #$08
    ldy #$02
    cmp #STATE_EXIT_CONFIRM
    beq @clear
    cmp #STATE_PAUSE_QUIT_CONFIRM
    beq @clear
    ldx #$0A
    ldy #$03
    cmp #STATE_PAUSED
    bne @done
@clear:
    stx loader_dli_phase
    sty loader_repeat_value
@clear_next:
    lda #CH_SPACE
    jsr draw_frontend_marker
    inx
    dec loader_repeat_value
    bne @clear_next
    lda frontend_selection
    clc
    adc loader_dli_phase
    tax
    lda #CH_FRONT_MARKER
    cpx #$04
    bcs :+
    ora #ANTIC67_COLOR_PF3
:
    jsr draw_frontend_marker
    cpx #$04
    bcs @done
    jmp toggle_main_menu_highlight
@done:
    rts

; A is the screen code and X is the absolute marker-position index.
draw_frontend_marker:
    sta row_counter
    txa
    asl
    tay
    cpy #16                     ; entries 8-12: pause/quit, live during boss
    bcc @menu_marker
    tya
    sec
    sbc #16
    tay
    lda PAUSE_FRONTEND_MARKERS,y
    sta dst_ptr
    iny
    lda PAUSE_FRONTEND_MARKERS,y
    bne @marker_hi_ready         ; pause/quit markers are in screen RAM
@menu_marker:
    lda frontend_marker_positions,y
    sta dst_ptr
    iny
    lda frontend_marker_positions,y
@marker_hi_ready:
    sta dst_ptr+1
    ldy #$00
    lda row_counter
    sta (dst_ptr),y
    rts

; ANTIC 6/7 colour banks live in screen-code bits 6-7. EOR is reversible, so
; navigation restores the old row before highlighting the new one. The ten
; cells following each marker cover the longest label.
toggle_main_menu_highlight:
    ldy #10
@character:
    lda (dst_ptr),y
    beq @next
    eor #MAIN_MENU_HIGHLIGHT_XOR
    sta (dst_ptr),y
@next:
    dey
    bne @character
    rts

.segment "ENTITY_CODE"

.segment "MENU_CODE"
draw_options_labels:
    ldx #$00
@row:
    stx row_counter
    txa
    asl
    tax
    lda options_label_destinations,x
    sta dst_ptr
    lda options_label_destinations+1,x
    sta dst_ptr+1
    lda options_label_sources,x
    sta frontend_data_ptr
    lda options_label_sources+1,x
    sta frontend_data_ptr+1
    ldx row_counter
    ldy #11
    lda #CH_FRONT_SPACE
@clear:
    sta (dst_ptr),y
    dey
    bpl @clear
    lda frontend_selection
    cmp row_counter
    bne @plain
    ldy #$00
    lda #(CH_FRONT_MARKER|ANTIC67_COLOR_PF3)
    sta (dst_ptr),y             ; VS65-121: the marker in column 0 ...
@plain:
    ldy #$01                    ; ... and every label from column 1
@copy:
    sty loader_repeat_value
    ldx #$00
@character:
    lda (frontend_data_ptr,x)
    beq @next
    ldy loader_repeat_value
    cmp #CH_FRONT_SPACE
    beq @store
    lda frontend_selection
    cmp row_counter
    bne @plain_character
    lda (frontend_data_ptr,x)
    ora #ANTIC67_COLOR_PF3
    bne @store
@plain_character:
    lda (frontend_data_ptr,x)
@store:
    sta (dst_ptr),y
    inc loader_repeat_value
    inc frontend_data_ptr
    bne @character
    inc frontend_data_ptr+1
    bne @character
@next:
    ldx row_counter
    inx
    cpx #$04
    bne @row
    jsr draw_sound_value
    jsr draw_game_music_value
    jmp draw_difficulty_value

; VS65-121: the four bytes the label column freed above.
menu_hscrol_store:
    sta HSCROL
    rts

.segment "ENTITY_CODE"
C1_FREE_DRAW_OPTIONS_LABELS_BYTES = 58 ; 112 + 107 - 116 (the pre-fence pass) - 45 (the head); asserted below
c1_free_draw_options_labels:
    ; VS65-254: the hole gives prepare_fighter_projectile_overlays its bytes
    ; and takes back what the renderer's head lost, so the renderer's tail
    ; (profile_projectile_pointer_end onwards) keeps its address.
    .res C1_FREE_DRAW_OPTIONS_LABELS_BYTES, $00
c1_free_draw_options_labels_end:
.segment "CODE"
.segment "MENU_CODE"
draw_sound_value:
    lda #CH_FRONT_SPACE
    sta SCREEN+OPTIONS_SOUND_OFFSET+16
    sta SCREEN+OPTIONS_SOUND_OFFSET+17
    sta SCREEN+OPTIONS_SOUND_OFFSET+18
    lda sound_enabled
    beq @off
    lda #(CH_FRONT_A+14|ANTIC67_COLOR_PF1) ; O
    sta SCREEN+OPTIONS_SOUND_OFFSET+17
    lda #(CH_FRONT_A+13|ANTIC67_COLOR_PF1) ; N
    sta SCREEN+OPTIONS_SOUND_OFFSET+18
    rts
@off:
    lda #(CH_FRONT_A+14|ANTIC67_COLOR_PF1) ; O
    sta SCREEN+OPTIONS_SOUND_OFFSET+16
    lda #(CH_FRONT_A+5|ANTIC67_COLOR_PF1)  ; F
    sta SCREEN+OPTIONS_SOUND_OFFSET+17
    sta SCREEN+OPTIONS_SOUND_OFFSET+18
    rts

.segment "CODE"
c1_free_draw_sound_value:
    .res 40, $00
c1_free_draw_sound_value_end:
draw_game_music_value:
    lda game_state
    cmp #STATE_PAUSED
    bne @options
    lda GAME_MUSIC_ENABLED
    beq @paused_off
    lda #CH_FRONT_A+13
    sta SCREEN+12*40+25
    lda #CH_SPACE
    sta SCREEN+12*40+26
    rts
@paused_off:
    lda #CH_FRONT_A+5
    sta SCREEN+12*40+25
    sta SCREEN+12*40+26
    rts
@options:
    jmp draw_menu_game_music_value
c1_free_game_music_value:
    .res 72 - (* - draw_game_music_value), $00
c1_free_game_music_value_end:
.segment "MENU_CODE"
draw_menu_game_music_value:
    lda #CH_FRONT_SPACE
    sta SCREEN+OPTIONS_MUSIC_OFFSET+16
    sta SCREEN+OPTIONS_MUSIC_OFFSET+17
    sta SCREEN+OPTIONS_MUSIC_OFFSET+18
    lda GAME_MUSIC_ENABLED
    beq @off
    lda #(CH_FRONT_A+14|ANTIC67_COLOR_PF1)
    sta SCREEN+OPTIONS_MUSIC_OFFSET+17
    lda #(CH_FRONT_A+13|ANTIC67_COLOR_PF1)
    sta SCREEN+OPTIONS_MUSIC_OFFSET+18
    rts
@off:
    lda #(CH_FRONT_A+14|ANTIC67_COLOR_PF1)
    sta SCREEN+OPTIONS_MUSIC_OFFSET+16
    lda #(CH_FRONT_A+5|ANTIC67_COLOR_PF1)
    sta SCREEN+OPTIONS_MUSIC_OFFSET+17
    sta SCREEN+OPTIONS_MUSIC_OFFSET+18
    rts

.segment "CODE"
.segment "BROADSIDE"
.segment "MENU_CODE"
draw_difficulty_value:
    lda DIFFICULTY_SETTING
    asl
    sta row_counter
    asl
    clc
    adc row_counter             ; six encoded bytes per difficulty name
    tax
    ldy #$00
@copy:
    lda difficulty_value_table,x
    sta SCREEN+OPTIONS_DIFFICULTY_OFFSET+13,y  ; VS65-121: flush right in column 18
    inx
    iny
    cpy #$06
    bne @copy
    rts

.segment "BROADSIDE"
c1_free_draw_difficulty_value:
    .res 26 - 3, $00            ; VS65-246: 3 B to capital_lookup_prebuild above
c1_free_draw_difficulty_value_end:
.segment "CODE"
.segment "MENU_CODE"
draw_top_score_rows:
    lda #<(SCREEN+TOP_ROW_0_OFFSET)
    sta dst_ptr
    lda #>(SCREEN+TOP_ROW_0_OFFSET)
    sta dst_ptr+1
    ldx #$00
@row:
    ldy #19
@copy:
    lda top_score_row_template,y
    sta (dst_ptr),y
    dey
    bpl @copy

    ; The template already contains both zero digits. Rows 1-9 replace only
    ; the units digit; row 10 replaces only the tens digit.
    ldy #$02
    cpx #$09
    beq @ten
    iny
    txa
    ; CPX leaves carry clear for row indices 0-8.
    adc #CH_FRONT_ZERO+1
    sta (dst_ptr),y
    bne @next
@ten:
    lda #CH_FRONT_ZERO+1
    sta (dst_ptr),y
@next:
    jsr draw_top_score_initials     ; M4-B: letters in cells 5-7 (VS65-145), same width
    ldy #12
    jsr draw_ranked_score
    lda #ANTIC67_COLOR_PF0
    cpx #$00
    bne :+
    lda #ANTIC67_COLOR_PF1
    bne @color
:
    cpx #$02
    bne @color
    lda #ANTIC67_COLOR_PF2
@color:
    sta loader_repeat_value
    ldy #$02
@rank_color:                    ; rank digits and the letters after them
    lda (dst_ptr),y
    ora loader_repeat_value
    sta (dst_ptr),y
    iny
    cpy #$07
    bne @rank_color
    ldy #12
@score_color:
    lda (dst_ptr),y
    ora loader_repeat_value
    sta (dst_ptr),y
    iny
    cpy #17
    bne @score_color
    clc
    lda dst_ptr
    adc #20
    sta dst_ptr
    bcc :+
    inc dst_ptr+1
:
    inx
    cpx #10
    bne @row
    rts
    .res 6, $00                  ; shared score formatter keeps subsequent CODE pins

; One reset path owns all gameplay state, hardware latches, PMG and audio.
.segment "CODE"
c1_free_draw_top_score_rows:
    .res 107, $00
c1_free_draw_top_score_rows_end:
    .res 6, $00                  ; pre-existing formatter pad; not a C1 saving
start_gameplay:
    lda L2_VALID
    bne :+
    jmp SECTOR_READER_ENTRY     ; no unchecked start: checked load + INIT first
:
    lda #STATE_GAMEPLAY
    sta game_state
    lda #$00
    sta DMACTL
    sta GRACTL
    sta NMIEN
    sta gameplay_fire_gate
    sta pause_option_latched
    jsr music_stop
    jsr clear_pmg
    jsr clear_screen
    jsr init_playfield_row_table
    jsr init_playfield_display_lists
    jsr init_state
    jsr init_entity_effects
    lda DIFFICULTY_SETTING
    eor #$6D
    jsr DIRECTOR_INIT
    jsr install_entity_effects_glyph
    jsr publish_level_hull_style
; M5b-S4b.5: the hull maps ($4C00-$4E3F) are rebuilt; the boss's slot E may
; have held them since the last gameplay start. A label, no byte: the trace
; checks at every draw_hull_row that the maps are as they were here. An
; assignment, not "name:": scripts/preview.mjs ends a routine at a label alone
; on a line and reads start_gameplay's stores to its end.
hull_maps_built := *
    jsr CAPITAL_VECTOR_INIT
attract_init_call = *
    jsr CAMPAIGN_INIT_SCREEN
    lda player_x
    sta HPOSP0
    jsr draw_player
    jsr draw_enemy
    jsr update_score_display
    jsr update_hud_status
    sta HITCLR

    lda #<PLAYFIELD_DLIST_ENTRY ; M6 stage 1b: a list is entered at its JMP
    sta DLISTL
    lda #>PLAYFIELD_DLIST_A
    sta DLISTH
    lda #<gameplay_dli
    sta VDSLST
    lda #>gameplay_dli
    sta VDSLST+1
    lda #$00
    sta gameplay_dli_phase
    lda #>HUD_CHARSET
    sta CHBASE

    lda #$01                   ; undo the menu-only wide PMG craft
    sta SIZEP0
    lda #$00                   ; P3 is the capsule: one colour clock per pixel
    sta SIZEP3
    lda #HUD_COLPF1            ; neutral high-resolution HUD foreground
    sta COLPF1
    lda #HUD_COLPF2            ; black ANTIC 2 HUD background/hue
    sta COLPF2
    lda #GAMEPLAY_COLPF3       ; restore red structural accents for gameplay
    sta COLPF3
    lda #$00
    sta COLBK
    lda #BROADSIDE_WARNING_COLOUR ; Heavy admission installs its own palette
    sta COLPM1
    sta COLPM2

    lda sound_enabled
    beq @display
    lda #$68                    ; quiet, continuous engine bed
    sta AUDF3
    lda #$22
    sta AUDC3
@display:
    jsr GAMEPLAY_MUSIC_START
    jsr wait_frame_start
    lda #$80                    ; two bounded DLIs switch HUD/gameplay CHBASE
    sta NMIEN
    lda #$03                    ; enable players and missiles
    sta GRACTL
    lda #$3E                    ; normal playfield, single-line PMG DMA
    sta DMACTL
    jmp main_loop              ; BROADSIDE is non-contiguous: never fall through

start_gameplay_end:

.segment "BROADSIDE"

main_loop:
    jsr wait_for_master_pal_frame
    jsr begin_fighter_projectile_frame
    lda #CONSOL_OPTION_MASK
    bit CONSOL
    beq main_loop_option_pressed
    lda #$00
    sta pause_option_latched
main_loop_frame_active = *
    inc frame_counter
    ; Publication owns the old visual erase in fighter OPEN. Keep this operand-
    ; sized read so the frozen main-loop profiling entry points do not move.
    bit FIGHTER_PROJECTILE_ACTIVE
profile_after_projectile_erase = *
    jsr entity_effects_erase_with_white_starfield
profile_after_entity_erase = *
    jsr integration_active_gameplay_tick
profile_after_capsule = *
    jsr tick_shared_fighter_explosions
    jsr CAPITAL_VECTOR_TICK_EXPLOSIONS
    jsr CAPITAL_VECTOR_TICK_FLASHES
    jsr CAPITAL_VECTOR_ENGINE
profile_after_frame_visuals = *

    jsr integration_update_player_death
    bcc main_loop_lifecycle_ready
    jsr clear_pmg
    jsr silence_audio
    jsr enter_game_over
    jmp frontend_loop
main_loop_lifecycle_ready = *
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_DYING
    beq main_loop_simulation
    jsr integration_update_first_capital
    jsr read_input
main_loop_simulation = *
profile_after_player = *
    jsr integration_update_enemy ; cold/RESET default: no L2 until checked INIT
profile_after_enemy = *
    lda #$00
    sta BROAD_DAMAGE_APPLIED
    jsr handle_collisions
profile_after_collisions = *
    jsr update_player_fighter_weapon
profile_after_player_fighter_weapon = *
    jsr integration_update_enemy_weapon
profile_after_interceptor_weapon = *
    jsr update_starfield
profile_after_world = *
    jsr CAPITAL_VECTOR_HULL_CONTACT
profile_after_hull_contact = *
    jsr entity_effects_update_with_light
profile_after_entity_update = *
    jsr render_launch_flashes_with_capital_debris
    jsr CAPITAL_VECTOR_RENDER_EXPLOSIONS
    jsr render_shared_fighter_explosions
profile_after_effect_visuals = *
    jsr render_capital_shell_overlays
profile_after_broadside_render = *
    jsr entity_effects_render
profile_after_entity_render = *
    jsr integration_update_sector_completion
profile_after_sector = *
    jsr publish_fighter_projectile_overlays
profile_after_projectile_render = *
    jsr update_sound
    lda MUSIC_ACTIVE
    beq :+
    jsr GAMEPLAY_MUSIC_TICK
:
profile_after_audio = *
    jsr tick_respawn_invulnerability

    jmp main_loop_resync

main_loop_option_pressed = *
    lda pause_option_latched
    beq :+
    jmp fighter_projectile_option_debounce_wait
:
    inc pause_option_latched
    jmp enter_pause

attract_begin_frame_call = main_loop+3
main_loop_option_poll = main_loop+6
main_loop_active = main_loop+17
.export frontend_input_poll, main_loop_option_poll, main_loop_active
.export profile_after_entity_erase, profile_after_projectile_erase
.export profile_after_capsule, profile_after_frame_visuals, profile_after_player
.export profile_after_enemy, profile_after_collisions, profile_after_player_fighter_weapon
.export profile_after_interceptor_weapon, profile_after_world, profile_after_hull_contact
.export profile_after_entity_update, profile_after_effect_visuals
.export profile_after_broadside_render, profile_after_projectile_render
.export profile_after_entity_render, profile_after_sector, profile_after_audio

; -----------------------------------------------------------------------------
; Pause lifecycle. The gameplay screen is copied into the starfield stream's
; released staging buffer, so the existing frontend charset and text renderer
; can present pause states without advancing or rebuilding the world.

enter_pause:
    lda #$00
    sta DMACTL
    sta GRACTL
    jsr clear_pmg_graphics_latches
    jsr pause_silence_audio
    jsr backup_gameplay_screen
    jmp show_pause_menu

show_pause_menu:
    lda #STATE_PAUSED
    sta game_state
    lda #$00
    sta frontend_selection
    sta frontend_input_armed
    jmp render_pause_and_loop

show_pause_quit_confirmation:
    lda #STATE_PAUSE_QUIT_CONFIRM
    sta game_state
    lda #$00                    ; NO is always the safe default
    sta frontend_selection
    sta frontend_input_armed

render_pause_and_loop:
    lda #$00
    sta DMACTL
    jsr select_frontend_display
    jsr render_frontend_state
    jsr wait_frame_start
    lda #$22                    ; text playfield only; PMG remains hidden
    sta DMACTL

pause_loop:
    jsr wait_frame
    jsr poll_pause_option_edge
    bcc :+
    jmp resume_gameplay
:

pause_frontend_input_poll = *
.export pause_frontend_input_poll
    lda STICK0
    and #$0F
    sta stick_value
    cmp #$0F
    bne @active_input
    lda TRIG0
    beq @active_input
    lda #$01
    sta frontend_input_armed
    jmp pause_loop

@active_input:
    lda frontend_input_armed
    beq pause_loop
    lda #$00
    sta frontend_input_armed
    lda game_state
    cmp #STATE_PAUSE_QUIT_CONFIRM
    beq handle_pause_quit_input
    jmp handle_pause_menu_input

poll_pause_option_edge:
    lda CONSOL
    and #CONSOL_OPTION_MASK
    beq @pressed
    lda #$00
    sta pause_option_latched
    clc
    rts
@pressed:
    lda pause_option_latched
    bne @held
    inc pause_option_latched
    sec
    rts
@held:
    clc
    rts

handle_pause_menu_input:
    ldx #$02
    lda stick_value
    and #$01
    bne :+
    jsr move_selection_up
    jmp pause_loop
:
    lda stick_value
    and #$02
    bne :+
    jsr move_selection_down
    jmp pause_loop
:
    lda TRIG0
    bne pause_loop
    lda frontend_selection
    beq resume_gameplay
    cmp #$01
    beq toggle_pause_game_music
    jmp show_pause_quit_confirmation

handle_pause_quit_input:
    lda stick_value
    and #$01                    ; UP selects NO
    beq @select_no
    lda stick_value
    and #$02                    ; DOWN selects YES
    beq @select_yes
    lda TRIG0
    beq :+
    jmp pause_loop
:
    lda frontend_selection
    bne :+
    jmp show_pause_menu
:
    jmp quit_gameplay_to_menu
@select_no:
    lda #$00
    beq @set_selection
@select_yes:
    lda #$01
@set_selection:
    sta frontend_selection
    jsr update_frontend_marker
    jmp pause_loop

toggle_pause_game_music:
    jsr toggle_game_music_setting
    lda GAME_MUSIC_ENABLED
    bne @draw
    jsr music_stop_gameplay
@draw:
    jsr draw_game_music_value
    jmp pause_loop

resume_gameplay:
    lda #$00
    sta DMACTL
    sta GRACTL
    sta NMIEN
    jsr restore_gameplay_screen
    lda #STATE_GAMEPLAY
    sta game_state
    lda #<PLAYFIELD_DLIST_ENTRY ; M6 stage 1b: a list is entered at its JMP
    sta DLISTL
    lda #>PLAYFIELD_DLIST_A
    sta DLISTH
; M5b-S3: the boss install points these two operands at the boss DLI, so a
; pause inside the boss sector resumes into it; the $0500 module's START GAME
; restore puts them back (Q-S4). Equates, not labels: no routine is fenced.
resume_gameplay_dli_lo_operand = *+1
    lda #<gameplay_dli
    sta VDSLST
resume_gameplay_dli_hi_operand = *+1
    lda #>gameplay_dli
    sta VDSLST+1
    lda #$00
    sta gameplay_dli_phase
    lda #>HUD_CHARSET
    sta CHBASE
    lda #HUD_COLPF1
    sta COLPF1
    lda #HUD_COLPF2
    sta COLPF2
    lda #GAMEPLAY_COLPF3
    sta COLPF3
    lda #$00
    sta COLBK
    sta HITCLR
    jsr resume_gameplay_audio
    jsr wait_frame_start
    lda #$80
    sta NMIEN
    lda #$03
    sta GRACTL
    lda #$3E
    sta DMACTL
    jmp main_loop
    .byte $EA                   ; M6 stage 1b's size pad (the entry is an immediate): never executed

pause_silence_audio:
    lda #$00
    sta AUDF1
    sta AUDC1
    sta AUDF2
    sta AUDC2
    sta AUDF3
    sta AUDC3
    sta AUDF4
    sta AUDC4
    sta AUDCTL
    rts

resume_gameplay_audio:
    lda sound_enabled
    beq @done
    lda #$68
    sta AUDF3
    lda #$22
    sta AUDC3

    lda fire_timer
    beq @hit
    sta AUDF4
    lda #PLAYER_FIGHTER_SHOT_AUDC
    sta AUDC4                   ; the capital branch below overwrites it if the
                                ; explosion is also running, which outranks it
@hit:
    lda hit_timer
    beq @capital
    asl
    sta loader_repeat_value
    lda #$3C                    ; $20 + 2 * (14 - remaining hit frames)
    sec
    sbc loader_repeat_value
    sta AUDF2
    lda #$88
    sta AUDC2
@capital:
    lda CAPITAL_EXPLOSION_SOUND_TIMER
    beq @no_capital
    cmp #CAPITAL_EXPLOSION_DURATION
    beq @capital_control
    tax
    lda capital_explosion_sound_frequency,x
    sta AUDF4
    lda capital_explosion_sound_control,x
    sta AUDC4
@capital_control:
    lda #CAPITAL_EXPLOSION_SOUND_AUDCTL
    sta AUDCTL
@no_capital:
    lda GAME_MUSIC_ENABLED
    beq @done
    lda MUSIC_ACTIVE
    bne @restore_music
    jsr GAMEPLAY_MUSIC_START
@restore_music:
    jsr GAMEPLAY_MUSIC_RESTORE
@done:
resume_gameplay_audio_done:
    rts

music_stop_gameplay:
    lda #$00
    ldx #(MUSIC_TRANSIENT_STATE_END-MUSIC_ACTIVE)-1
@clear_state:
    sta MUSIC_ACTIVE,x
    dex
    bpl @clear_state
    ; Channel 1 carries the bass alone since owner answer Q-S1, so it is
    ; always ours to silence. Channel 2 still yields to a live hit SFX.
    lda #$00
    sta AUDF1
    sta AUDC1
    ldx hit_timer
    bne @done
    sta AUDF2
    sta AUDC2
@done:
    rts

quit_gameplay_to_menu:
    jsr music_stop_gameplay
    jsr init_fighter_projectiles
    lda #$00
    ldx #(BROAD_STATE_END-BROAD_STATE_BASE)-1
@clear_broadside:
    sta BROAD_STATE_BASE,x
    dex
    bpl @clear_broadside
    ldx #(MUZZLE_TRACKING_STATE_END-MUZZLE_VISIBLE_ROW)-1
@clear_muzzles:
    sta MUZZLE_VISIBLE_ROW,x
    dex
    bpl @clear_muzzles
    ldx #(GAMEPLAY_RESIDENT_END-HULL_SCROLL_ACCUMULATOR)-1
@clear_gameplay:
    sta HULL_SCROLL_ACCUMULATOR,x
    dex
    bpl @clear_gameplay
    ldx #(STARFIELD_STATE_END-STAR_RNG_STATE)-1
@clear_starfield:
    sta STAR_RNG_STATE,x
    dex
    bpl @clear_starfield
    sta fire_timer
    sta hit_timer
    sta damage_timer
    sta gameplay_fire_gate
    sta HITCLR
    jsr clear_pmg
    jsr clear_screen
    jsr enter_main_menu
    jmp frontend_loop

backup_gameplay_screen:
    lda #<SCREEN
    sta src_ptr
    lda #>SCREEN
    sta src_ptr+1
    lda #<PAUSE_SCREEN_BACKUP
    sta dst_ptr
    lda #>PAUSE_SCREEN_BACKUP
    sta dst_ptr+1
    bne copy_pause_screen

restore_gameplay_screen:
    lda #<PAUSE_SCREEN_BACKUP
    sta src_ptr
    lda #>PAUSE_SCREEN_BACKUP
    sta src_ptr+1
    lda #<SCREEN
    sta dst_ptr
    lda #>SCREEN
    sta dst_ptr+1

copy_pause_screen:
    ldx #$03
    ldy #$00
@page:
    lda (src_ptr),y
    sta (dst_ptr),y
    iny
    bne @page
    inc src_ptr+1
    inc dst_ptr+1
    dex
    bne @page
    ldx #$C0
@tail:
    lda (src_ptr),y
    sta (dst_ptr),y
    iny
    dex
    bne @tail
    rts

.assert PAUSE_SCREEN_BYTES = $03C0, error, "pause backup must preserve the complete gameplay screen"

.segment "CODE"

; -----------------------------------------------------------------------------
; Frame and initialization

; Capital traversal retains the reviewed Stage 2A start-of-frame cadence.
; Fighter OPEN bypasses this wait and publishes character projectiles in the
; single fixed post-playfield window below. Pickup state and Y are deliberately
; absent from both synchronization paths.
wait_gameplay_frame:
wait_frame:
    ldx #$70
wait_frame_at_line:
@wait_for_line:
    cpx VCOUNT
    bne @wait_for_line
@leave_line:
    cpx VCOUNT
    beq @leave_line
    rts

; VCOUNT $77 covers PAL scanlines 238-239, the final ANTIC 4 row of the
; gameplay ring. The wait exits on scanline 240. The ownership hooks are not
; part of this fit proof; this is the already measured publication scaffold.
publish_fighter_projectile_overlays:
    lda FIGHTER_PROJECTILE_PUBLICATION_FRAME
    beq @fighter_window
    ; COLPM3 belongs to whichever object owns P3/M3 in this sector state: the
    ; broadside missile M3 and the player explosion here, the pickup capsule in
    ; OPEN. Publishing it off the latch that is already read costs one immediate
    ; store per frame and needs no per-frame switching inside a frame; owner
    ; decision, 2026-09-28 (docs/plans/pickup-colour.md §7 items 2 and 7).
    lda #PLAYER_NORMAL_ENGINE_COLOR
    sta COLPM3
    ; Capital starts its frame at $70, but sparse white publication still runs
    ; here after active work, beyond the gameplay playfield. Commit OLD/phase
    ; before the shared render path; omitting this pair would clone every prior
    ; white point into the scrolling ring.
    jsr erase_dynamic_near_star_overlays
    jsr publish_dynamic_near_star_phase
    jmp fighter_projectile_publication_capital_render
@fighter_window:
    ; VS65-254: an operand-only re-point. fighter_frame_pre_wait (ENTITY_CODE)
    ; runs the reader's stats hook, then maps the frame's PairShots, so the
    ; post-fence renderer only copies their cells and codes.
    jsr fighter_frame_pre_wait ; LIFE colour, the finalized shot/hit scan, the PairShot map
    nop
    nop
    ldx #$77
    jsr wait_frame_at_line
fighter_projectile_publication_begin = *
    ; The previous sparse near image has now survived one complete ANTIC pass.
    ; Retire it inside the same safe post-playfield window as character shots.
    jsr erase_dynamic_near_star_overlays
    jsr publish_dynamic_near_star_phase
    ; Light Wingman: PairShot erase, then the Light unwinds and republishes
    ; inside this post-playfield window, below the PairShots rendered next.
    jsr erase_fighter_projectile_overlays_with_light
    ; The fighter pickup shares this window: its missile rows are republished
    ; after the playfield has been scanned, never mid-frame.
    jsr publish_fighter_pickup_pmg
fighter_projectile_publication_capital_render:
    jsr render_fighter_projectile_overlays
    ; Sparse near is logically below every character gameplay layer. Publishing
    ; it last is safe because it writes CH_SPACE cells only, so existing
    ; projectile/effect/debris foreground always wins without backing hooks.
    jmp render_dynamic_near_star_overlays
.export fighter_projectile_publication_begin
; Plasma FX: death fire patches the window LIFE colour immediate in OPEN
; and the original capital immediate. The window selector gives death priority.
; These equates preserve the surrounding @fighter_window scope;
; tests/plasma-fx.test.mjs reads both bytes at rest ($1C, $28) and mid-death.
publish_colpm3_open_operand = LIFE_CAPSULE_COLOUR_OPERAND
publish_colpm3_capital_operand = fighter_projectile_publication_begin-23
.export publish_colpm3_open_operand, publish_colpm3_capital_operand

fighter_projectile_option_debounce_wait:
    ldx #$77
    jsr wait_frame_at_line
    jmp main_loop

; Returns just after VCOUNT leaves zero, before the visible display begins.
wait_frame_start:
@wait_for_zero:
    lda VCOUNT
    bne @wait_for_zero
@leave_zero:
    lda VCOUNT
    beq @leave_zero
    rts


; The loader uses ANTIC F for lines 0-163 and ANTIC E for the studio footer.
; PMG remains disabled. Two DLIs switch colours at exact scanline boundaries.
show_loader:
    lda #<loader_display_list
    sta DLISTL
    lda #>loader_display_list
    sta DLISTH

    lda #$00                    ; normal CTIA/GTIA bitmap interpretation
    sta PRIOR
    jsr set_loader_title_palette

    lda #<loader_dli
    sta VDSLST
    lda #>loader_dli
    sta VDSLST+1
    lda #$00
    sta loader_dli_phase

    ; DMA starts before the first display-list line of a fresh PAL frame.
    jsr wait_frame_start
    lda #$80                    ; DLI only; OS VBI remains disabled
    sta NMIEN
    lda #$22                    ; normal playfield DMA, no PMG DMA
    sta DMACTL

    lda #LOADER_DURATION_FRAMES
    sta loader_frame_count
    ; The 250-frame hold, the cassette sound, the fade and the skip live in the
    ; boot-only splash blob at $0500 (src/boot-splash.s), which both stage-2
    ; entries copied there before start. Its exit path blanks the display and
    ; returns to this routine's caller.
    jmp splash_hold

set_loader_title_palette:
    lda #LOADER_TITLE_COLPF2
    sta COLPF2
    lda #LOADER_TITLE_COLPF1
    sta COLPF1
    lda #LOADER_TITLE_COLBK
    sta COLBK
    rts

; Layout pin, 2026-09-22. Moving the 250-frame hold and loader_dli into the
; boot-only splash blob freed exactly 56 B of CODE. Letting that slack close
; would slide every later CODE and RODATA address 56 bytes down, which changes
; which indexed reads cross a page: MEASURED, that cost the heaviest gameplay
; frame 17 cycles (31,200 -> 31,217, worst fence margin 1,985 -> 1,959) for no
; gain, and it moves frozen
; addresses that other tests pin. Pinned, CODE is $117E as before, RODATA
; starts at $317E as before, and build/broadside-runtime.bin and
; build/entity-code-runtime.bin come out byte-identical to the previous build,
; so the runtime evidence stays comparable. The pin costs nothing against that
; build - this is the space the splash gave back. Delete it deliberately, with
; a re-measured cycle baseline, when something needs the bytes.
; Never reached: the rts above is the only way out of this routine.
; 56 -> 57 on 2026-09-28: the pickup capsule's move to P3 returns one net byte
; of CODE (docs/plans/pickup-colour.md §7 item 2), and this pin is where a
; freed CODE byte goes, so CODE stays $117E and RODATA still starts at $317E.
; Checked record 9 waits at $0C00 until unpack_loader_bitmap consumes its
; source in MAIN. Publication lives in the former extended-glyph slot below.
.segment "CODE"
LOADER_SPLASH_CODE_SLACK = 0     ; 8-B cold validity guard uses 7 pad + 1 end pad
    .res LOADER_SPLASH_CODE_SLACK, $00

; The accepted loader pixels use the same bounded LZ-10/5 decoder as the
; resident broadside block. Resetting both self-modified endpoints makes the
; second decode independent of the already-expanded gameplay runtime.
unpack_loader_bitmap:
    lda #<loader_bitmap_lzss
    sta broadside_read_source+1
    lda #>loader_bitmap_lzss
    sta broadside_read_source+2
    lda #<LOADER_BITMAP_ADDRESS
    sta broadside_destination+1
    lda #>LOADER_BITMAP_ADDRESS
    sta broadside_destination+2
    jsr broadside_unpack_command
    lda #<loader_display_list_lzss
    sta broadside_read_source+1
    lda #>loader_display_list_lzss
    sta broadside_read_source+2
    lda #<loader_display_list
    sta broadside_destination+1
    lda #>loader_display_list
    sta broadside_destination+2
    jsr broadside_unpack_command
    jmp publish_light_record

init_state:
    lda #PLAYER_RESPAWN_X
    sta player_x
    lda #PLAYER_RESPAWN_Y
    sta player_y

    lda #ENEMY_SPAWN_X
    sta enemy_x
    lda #(GAMEPLAY_TOP-ENEMY_RELEASE_FRAME_HEIGHT) ; progressive entry below HUD
    sta enemy_y

    lda #$00
    sta enemy_velocity_x
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    lda #$A7
    sta rng_state
    lda #$00
    sta scanner_phase
    sta frame_counter
    sta ACTIVE_GAMEPLAY_FRAME_LO
    sta ACTIVE_GAMEPLAY_FRAME_HI
    sta fire_timer
    sta hit_timer
    sta damage_timer
    sta score_bcd_lo
    sta score_bcd_hi
    sta score_bcd_top
    sta ENEMY_PENDING_DAMAGE
    sta ENEMY_PENDING_SOURCE
    sta corridor_phase          ; finite flagship sector begins before its prows
    sta scroll_accumulator
    sta HULL_SCROLL_ACCUMULATOR
    jsr init_fighter_projectiles
    jsr init_starfield_state
    jmp reset_enemy_fire_cooldown

clear_pmg:
    lda #$00
    ldx #$00
@loop:
    ; In single-line mode ANTIC fetches missiles from $3B00 and players from
    ; $3C00-$3FFF. $3800-$3AFF contains the resident Light composite after
    ; boot consumes the loader source, so it must survive this clear.
    sta PMG_BASE+$300,x
    sta PMG_BASE+$400,x
    sta PMG_BASE+$500,x
    sta PMG_BASE+$600,x
    sta PMG_BASE+$700,x
    inx
    bne @loop
    rts

copy_charset:
    ldx #$00
@loop:
    lda charset_data+$000,x
    sta CHARSET+$000,x
    lda charset_data+$100,x
    sta CHARSET+$100,x
    lda charset_data+$200,x
    sta CHARSET+$200,x
    lda charset_data+$300,x
    sta CHARSET+$300,x
    inx
    bne @loop
    rts

; Expands the two packed 32x9 hull maps once after the loader has released
; $4C00-$4E3F. Runtime rows then use direct screen codes without per-row
; nibble decoding. Existing loader scratch variables are dead at this point.
unpack_capital_hull_maps:
    lda #<allied_hull_packed_map
    sta src_ptr
    lda #>allied_hull_packed_map
    sta src_ptr+1
    lda #<allied_hull_codebook
    sta frontend_data_ptr
    lda #>allied_hull_codebook
    sta frontend_data_ptr+1
    lda #<CAPITAL_HULL_RUNTIME_ALLIED
    sta dst_ptr
    lda #>CAPITAL_HULL_RUNTIME_ALLIED
    sta dst_ptr+1
    jsr unpack_capital_hull_map

    lda #<LEVEL_HULL_BLOCK_PACKED_MAP
    sta src_ptr
    lda #>LEVEL_HULL_BLOCK_PACKED_MAP
    sta src_ptr+1
    lda #<LEVEL_HULL_BLOCK_CODEBOOK
    sta frontend_data_ptr
    lda #>LEVEL_HULL_BLOCK_CODEBOOK
    sta frontend_data_ptr+1
    lda #<CAPITAL_HULL_RUNTIME_ENEMY
    sta dst_ptr
    lda #>CAPITAL_HULL_RUNTIME_ENEMY
    sta dst_ptr+1

unpack_capital_hull_map:
    lda #CAPITAL_HULL_SEGMENT_ROWS
    sta row_counter
@row:
    ldx #CAPITAL_HULL_PACKED_ROW_BYTES
@packed_byte:
    ldy #$00
    lda (src_ptr),y
    sta loader_repeat_value
    inc src_ptr
    bne :+
    inc src_ptr+1
:
    lsr
    lsr
    lsr
    lsr
    tay
    lda (frontend_data_ptr),y
    ldy #$00
    sta (dst_ptr),y
    inc dst_ptr
    bne :+
    inc dst_ptr+1
:
    cpx #$01                    ; fifth byte contains only column eight
    beq @next_byte
    lda loader_repeat_value
    and #$0F
    tay
    lda (frontend_data_ptr),y
    ldy #$00
    sta (dst_ptr),y
    inc dst_ptr
    bne :+
    inc dst_ptr+1
:
@next_byte:
    dex
    bne @packed_byte
    dec row_counter
    bne @row
    rts

; Builds the frontend-only 1-bit charset after the loader has released $4800.
; Glyph sources store seven visible rows; the pre-cleared eighth row preserves
; separation. H3.1 ANTIC 4 structures live in the relocated entity-code tail.
copy_frontend_charset:
    lda #$00
    ldx #$00
@clear:
    sta FRONTEND_CHARSET+$000,x
    sta FRONTEND_CHARSET+$100,x
    sta FRONTEND_CHARSET+$200,x
    sta FRONTEND_CHARSET+$300,x
    inx
    bne @clear

    lda #<frontend_glyph_rows
    sta src_ptr
    lda #>frontend_glyph_rows
    sta src_ptr+1
    lda #<(FRONTEND_CHARSET+CH_FRONT_ZERO*8)
    sta dst_ptr
    lda #>(FRONTEND_CHARSET+CH_FRONT_ZERO*8)
    sta dst_ptr+1
    ldx #FRONTEND_GLYPH_COUNT
@glyph:
    ldy #$00
@glyph_row:
    lda (src_ptr),y
    sta (dst_ptr),y
    iny
    cpy #$07
    bne @glyph_row

    clc
    lda src_ptr
    adc #$07
    sta src_ptr
    bcc :+
    inc src_ptr+1
:
    clc
    lda dst_ptr
    adc #$08
    sta dst_ptr
    bcc :+
    inc dst_ptr+1
:
    dex
    bne @glyph
    rts                         ; extended glyph source arrives with menu run

copy_frontend_extended_glyphs:
    ldx #$00
@graphics:
    lda frontend_h31_extended_glyphs,x
    sta FRONTEND_CHARSET+48*8,x
    inx
    cpx #16*8
    bne @graphics
    rts

.segment "BROADSIDE"
; Builds a dedicated ANTIC 2 HUD charset at $5000 after the loader releases
; that RAM. Digits and letters use the compact 6x7 source shared with the
; frontend, but are expanded into Atari screen-code positions 16-25 and
; 33-58. M6 stage 1b (journal §BL 1, docs/plans/m6-gauges.md §7.1): the HUD is
; the display's last line (240-247) and has no separator: every glyph's first
; scanline is blank, the seven glyph rows below it (241-247). A separator on
; that row touched the glyphs' tops (the owner's smoke saw it notched) and is
; where the last ring row's DLI hands COLPF1 / COLPF2 to the HUD.
copy_hud_charset:
    lda #$00
    ldx #$00
@clear:
    sta HUD_CHARSET+$000,x
    sta HUD_CHARSET+$100,x
    sta HUD_CHARSET+$200,x
    sta HUD_CHARSET+$300,x
    inx
    bne @clear

    lda #<frontend_glyph_rows
    sta src_ptr
    lda #>frontend_glyph_rows
    sta src_ptr+1
    lda #<(HUD_CHARSET+CH_ZERO*8)
    sta dst_ptr
    lda #>(HUD_CHARSET+CH_ZERO*8)
    sta dst_ptr+1
    ldx #10
    jsr copy_hud_glyphs

    lda #<(HUD_CHARSET+CH_HUD_A*8)
    sta dst_ptr
    lda #>(HUD_CHARSET+CH_HUD_A*8)
    sta dst_ptr+1
    ldx #26
    jsr copy_hud_glyphs

    ; Source glyphs 5-12 contain the low hull plate, the tall narrow BOOST
    ; cell, and the cracked hull plate before gameplay reuses these indices.
    ; Copying the compact range here keeps the two indicators shape-distinct
    ; without allocating gameplay glyphs or changing any colour register.
    ldx #(8*8-1)
@status_glyphs:
    lda CHARSET+CH_HUD_HULL_FULL*8,x
    sta HUD_CHARSET+CH_HUD_HULL_FULL*8,x
    dex
    bpl @status_glyphs
    lda #$00                    ; the first row blank (no separator)
    sta HUD_CHARSET+CH_SPACE*8
    sta HUD_CHARSET+CH_HUD_BOOSTER_FULL*8

    ; Screen code 8 is reserved exclusively for the Shield BOOST bar. Two
    ; solid edge rails and repeated cross-braces keep it continuous while
    ; remaining shape-distinct from the narrow energy cell at code 7.
    jsr install_shield_hud_glyph

    rts

copy_hud_glyphs:
@glyph:
    ldy #$00
    lda #$00                    ; the blank first scanline (no separator, §BL 1)
@row:
    sta (dst_ptr),y             ; row y: the blank row, then source row y-1
    lda (src_ptr),y
    iny
    cpy #$08
    bne @row
    clc
    lda src_ptr
    adc #$07
    sta src_ptr
    bcc :+
    inc src_ptr+1
:
    clc
    lda dst_ptr
    adc #$08
    sta dst_ptr
    bcc :+
    inc dst_ptr+1
:
    dex
    bne @glyph
    rts
    .res 2,$EA                  ; M6 stage 1b's size pad (the top separator's loop is 2 B shorter): never executed

; The HUD follows the ring (240-247); its first scanline is blank (M6 stage
; 1b, journal §BL 1: no separator). The first DLI, on the last of the
; 8 blank lines above the divider, installs the ANTIC 4 charset/palette before
; the first gameplay scanline. The final-row DLI installs the HUD state for
; the HUD's line right after it.
; A is the only modified register and is preserved; X and Y remain untouched.
; AUD-03 (docs/plans/audit-hardening.md §4): the NMI keeps the interrupted D,
; and the gameplay score adds run between SED and CLD with this DLI live, so
; the first thing after the PHA is CLD (the RTI restores D). The routine keeps
; its size - BROADSIDE holds slot A at a fixed address behind it: phase 0's
; dead `lda #$00` before its WSYNC went, and a pad byte follows its RTI.
gameplay_dli:
    pha
    cld
    ; Both display lists share one header (M6 stage 1b). Before ANTIC reaches
    ; the fixed divider, continue from the divider - the first byte - of the
    ; selector chosen by the latest A2 rotation. This publishes the
    ; row-table/list swap in the same frame without restarting the header and
    ; creating an odd third DLI.
    lda gameplay_dli_phase
    bne gameplay_dli_sync_hud
    ; Hardware PAL-frame source. The final-row DLI takes the branch above, so
    ; the display list produces exactly one token despite having two DLIs.
    inc PHYSICAL_PAL_FRAME_ID
    lda PLAYFIELD_ACTIVE_DLIST_LO
    clc
    adc #$00                    ; the divider's offset (it was the HUD's 3 bytes on)
    sta DLISTL
gameplay_dli_sync_gameplay = *
    sta WSYNC                   ; a strobe: A's value is not read

    lda #>CHARSET
    sta CHBASE
gameplay_dli_colpf0_load = *          ; operand patched by level_look_hook
    lda #GAMEPLAY_COLPF0
    sta COLPF0
; An equate, not a label: a column-zero label inside gameplay_dli would fence
; the routine for every source-reading harness (the preview's extractRoutine
; stops at one) and silently truncate the palette it reads.
gameplay_dli_allied_colpf1_load = *    ; operand patched per level by publish_level_hull_style
    lda #GAMEPLAY_COLPF1
    sta COLPF1
    lda #GAMEPLAY_COLPF2
    sta COLPF2
; Critic round 0 row 9 (owner decision 2026-11-22): the region's hue, patched
; once per gameplay start by level_look_hook from the level's
; heavy-look colour byte. An equate, as above.
gameplay_dli_colpf3_load = *
    lda #GAMEPLAY_COLPF3
    sta COLPF3
    inc gameplay_dli_phase
    pla
profile_gameplay_dli_end = *
    rti
    .byte $EA                   ; AUD-03's size pad: never executed

gameplay_dli_sync_hud = *
    lda #$00
    sta WSYNC
gameplay_dli_hud = *
    lda #>HUD_CHARSET
    sta CHBASE
    lda #HUD_COLPF1
    sta COLPF1
    lda #HUD_COLPF2
    sta COLPF2
    lda #$00
    sta gameplay_dli_phase
    ; The active list's own JVB follows this final mode line and publishes its
    ; base for the next frame; no visible-frame code writes DLISTL.
publish_playfield_display_list = gameplay_dli_hud
    pla
profile_gameplay_dli_hud_end = *
    rti

.export profile_gameplay_dli_end, profile_gameplay_dli_hud_end
.export gameplay_dli_allied_colpf1_load, gameplay_dli_colpf0_load, gameplay_dli_colpf3_load
.assert GAMEPLAY_COLPF0 = LEVEL_LOOK_DEFAULT_HIGHLIGHT, error, "the level look default must match the gameplay DLI's COLPF0"
.assert gameplay_dli_colpf3_load+1 = GAMEPLAY_DLI_COLPF3_OPERAND, lderror, "the gameplay DLI's COLPF3 operand moved: set GAMEPLAY_DLI_COLPF3_OPERAND in src/hybrid/c-asm-abi.s to its new address"
; M5b-S3: the boss DLI's third phase continues into the HUD restore (M6
; stage 1b: after its own WSYNC, at gameplay_dli_hud).
.export gameplay_dli_sync_hud, gameplay_dli_hud
.export charset_data, entity_next_rng
.export resume_gameplay_dli_lo_operand, resume_gameplay_dli_hi_operand
; M5b-S3: pure constants the boss overlay link reads from the label file.
.export SCREEN, GAMEPLAY_DIVIDER_SCREEN, HUD_CHARSET, HUD_COLPF1, HUD_COLPF2
.export GAMEPLAY_COLPF0, GAMEPLAY_COLPF2, GAMEPLAY_COLPF3, FIGHTER_EXPLOSION_ENEMY_SLOT
.export BROAD_DEATH_TIMER, PLAYER_DEATH_FLASH_FRAMES, SHARED_FIGHTER_EXPLOSION_TOTAL
.export STATE_GAMEPLAY, PLAYER_Y_MIN
; VS65-16: the PMG row bases (logical Y, one line above the page) for the
; boss, lance and boss-death links.
.export PMG_Y_SHIFT, MISSILES, PLAYER0, PLAYER1, PLAYER2, PLAYER3

.segment "CODE"

clear_screen:
    lda #CH_SPACE
    ldx #$00
@loop:
    sta SCREEN+$000,x
    sta SCREEN+$100,x
    sta SCREEN+$200,x
    sta SCREEN+$300,x
    inx
    bne @loop
    rts

; Build the logical-to-physical lookup for the 27 rows below the fixed divider.
; Logical row zero is always $4028 and is handled directly by the mapper.
init_playfield_row_table:
    lda #<GAMEPLAY_RING_SCREEN
    sta dst_ptr
    lda #>GAMEPLAY_RING_SCREEN
    sta dst_ptr+1
    ldx #$00
@row:
    lda dst_ptr
    sta PLAYFIELD_ROW_LO,x
    lda dst_ptr+1
    sta PLAYFIELD_ROW_HI,x
    clc
    lda dst_ptr
    adc #40
    sta dst_ptr
    bcc :+
    inc dst_ptr+1
:
    inx
    cpx #PLAYFIELD_RING_ROWS
    bne @row
    lda #$00
    sta PLAYFIELD_RING_FLAGS
    sta PLAYFIELD_PREBUILD_PENDING
    rts

.segment "STARFIELD"

; A is a zero-based visible row. Row zero is the immutable divider LMS; rows
; 1..22 resolve through the rotating table while preserving the linear head.
set_gameplay_row_ptr:
    tax
    beq @divider
    dex
    lda PLAYFIELD_ROW_LO,x
    sta dst_ptr
    lda PLAYFIELD_ROW_HI,x
    sta dst_ptr+1
    rts
@divider:
    lda #<GAMEPLAY_DIVIDER_SCREEN
    sta dst_ptr
    lda #>GAMEPLAY_DIVIDER_SCREEN
    sta dst_ptr+1
    rts

.segment "CODE"

init_screen:
    ldx #$00
@title_loop:
    lda hud_ascii,x
    beq @title_done
    sec
    sbc #$20
    sta SCREEN,x
    inx
    bne @title_loop
@title_done:
    lda #$00
    sta BROAD_WORK_COUNT
@corridor_rows:
    lda BROAD_WORK_COUNT
    jsr set_gameplay_row_ptr
    jsr generate_starfield_row  ; blank base; white stars publish separately
    ldx BROAD_WORK_COUNT
    ldy #CORRIDOR_CENTRAL_FIRST
    lda (dst_ptr),y
    jsr store_boundary_star
    sta CORRIDOR_BOUNDARY_LEFT,x
    ldy #(CORRIDOR_CENTRAL_END-1)
    lda (dst_ptr),y
    jsr store_boundary_star
    sta CORRIDOR_BOUNDARY_RIGHT,x
    inc BROAD_WORK_COUNT
    lda BROAD_WORK_COUNT
    cmp #GAMEPLAY_SCREEN_ROWS
    bne @corridor_rows
    lda #$FF                    ; invalidate any cold prepared hull row
    sta PREPARED_HULL_SECTOR
    jmp render_dynamic_near_star_overlays

; -----------------------------------------------------------------------------
; Player and input

read_input:
    lda STICK0
    sta stick_value

    and #$04                    ; left, active low
    bne @not_left
    lda player_x
    cmp #PLAYER_X_MIN
    beq @not_left
    dec player_x
    dec player_x
@not_left:
    lda stick_value
    and #$08                    ; right
    bne @not_right
    lda player_x
    cmp #PLAYER_X_MAX
    bcs @not_right              ; VS65-246: at or past the limit (a contact push)
    inc player_x
    inc player_x
@not_right:
    lda stick_value
    and #$03                    ; only vertical movement changes PMG bytes
    cmp #$03
    beq @stationary_y
    ; VS65-254 (critic VS65-252 G2, the L1 top-edge tear): the respawn
    ; protection no longer erases all sixteen rows here and redraws them later
    ; in the frame - near the top edge the beam met that gap (cockpit and
    ; wings as loose bands for one frame). It moves like the live ship below:
    ; the new rows are drawn over the old ones, then only the departing row is
    ; cleared. The ship is drawn on every protected frame since VS65-230, so
    ; the erase hid nothing any more.
    lda player_y
    sta row_counter
    lda stick_value
    and #$01                    ; up
    bne @not_up
    lda player_y
    ; M5b-S3: this operand is the boss sector's player Y floor (the band's
    ; bottom), patched by the boss install and restored at START GAME (Q-S4).
    ; scripts/build.mjs finds it by its bytes; no label may split this routine.
    cmp #PLAYER_Y_MIN
    beq @not_up
    dec player_y
@not_up:
    lda stick_value
    and #$02                    ; down
    bne @not_down
    lda player_y
    cmp #PLAYER_Y_MAX
    beq @not_down
    inc player_y
@not_down:
    lda player_y
    cmp row_counter
    beq @stationary_y            ; held at a stop: the stationary refresh below
    bcc @moved_up
    ldy row_counter              ; old top row leaves after a downward move
    bcs @save_departing
@moved_up:
    clc
    adc #PLAYER_H                ; old bottom row leaves after an upward move
    tay
@save_departing:
    sty row_counter
@draw_vertical:
    jsr draw_player_for_lifecycle ; the live hull, or the protection's pulse colour
    ldy row_counter
    lda #$00
    sta PLAYER0,y
    jmp @position
@stationary_y:
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_RESPAWN_INVULNERABLE
    bne @position
    ; Horizontal/stationary motion does not move PMG bytes. Refresh them only
    ; on the exact eight-frame blink boundary instead of erasing and redrawing
    ; the same image on the seven intervening frames.
    lda RESPAWN_BLINK_FRAME
    and #(RESPAWN_BLINK_HALF_PERIOD_FRAMES-1)
    bne @position
    ; VS65-251 (critic VS65-248 G2: near the top edge the beam met the rows
    ; between their erase and their redraw - the nose and a wing, the middle
    ; gone, for one frame): the same rows are rewritten in place, never
    ; cleared first (the pulse is the colour since VS65-230; the image does
    ; not change). The erase's 3 B are a pad behind this routine's RTS.
    jsr draw_player_for_lifecycle
@position:
    lda player_x
    jsr publish_player_thrust

    lda gameplay_fire_gate
    bne @fire_ready
@attract_fire_gate_read:
    lda TRIG0
    beq @done
    lda #$01
    sta gameplay_fire_gate
    rts
@fire_ready:
    ; The burst controller samples held FIRE after collision/movement updates.
    ; Released shots never inherit later PlayerFighter motion.
@done:
    rts
attract_fire_gate_read = @attract_fire_gate_read
    .res 3                      ; VS65-251: the respawn refresh's erase (never executed)
    .res 26                     ; VS65-254: the respawn move's erase and its branch (never executed)

; Owner decision, 2026-09-28 (docs/plans/pickup-colour.md §7 items 2-3 and 6):
; the ship is a PLAYER0 image only. The amber P3 "engine plume" it used to
; publish reached no pixel - every plume bit lay under a hull bit (§1.4) - and
; PLAYER3 now belongs to the pickup capsule, which is live in the same OPEN
; frames the ship flies in. Writing the ship's rows there would erase it.
erase_player:
    ldy player_y
    ldx #PLAYER_H
    lda #$00
@loop:
    sta PLAYER0,y
    iny
    dex
    bne @loop
    rts

; VS65-230 (VS65-228 G2): the ship is drawn on every frame of the respawn
; protection; its phase is the colour - the dim grey on the phases the blink
; used to hide the ship on, the hull's white on the others (the last phase is
; white, see the asserts). The phase's blink bit, halved, ORed into the dim
; grey gives the white. Falls through into draw_player (VS65-230: one byte
; shorter than the hide, the byte a pad after draw_player's rts; VS65-236: the
; LSR that halves the bit for the lighter dim grey takes that pad back, so
; CODE stays byte-neutral).
draw_player_for_lifecycle:
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_RESPAWN_INVULNERABLE
    bne draw_player
    lda RESPAWN_BLINK_FRAME
    and #RESPAWN_BLINK_HALF_PERIOD_FRAMES
    lsr
    ora #PLAYER_RESPAWN_DIM_HULL_COLOR
    sta COLPM0

draw_player:
    ldy player_y
    ldx #$00
@loop:
    lda player_shape,x
    sta PLAYER0,y
    iny
    inx
    cpx #PLAYER_H
    bne @loop
    rts

; P0/P3 and P1/P2 each form one fighter-class render pair. The two fixed
; The adapters capture a stable PMG origin from each craft's established
; collision centre. The radial mask never samples a moving live coordinate.
; VS65-243 (critic VS65-240 G1, the owner's rule: the ship is white and always
; visible): the ship is no longer erased - P0 keeps the drawn hull at its
; position (player_x) for the whole death, and the renderer only masks it per
; phase (the split). The fire on P3 is centred on the hull's 16 clocks, so it burns
; behind the white ship evenly (P0 has priority over P3).
begin_player_fighter_explosion:
    ; The outer mask is published to P3 at P0's double width and is aligned to
    ; it, so P3 leaves the capsule's one-clock size for the explosion's 24
    ; frames. The capsule is already released: apply_player_damage sets
    ; PLAYER_DYING and calls clear_transient_effects, which blanks the capsule's
    ; PLAYER3 rows a frame before player_dying_tick reaches this routine.
    lda #$01
    sta SIZEP3
    lda player_x
    .assert SHARED_FIGHTER_EXPLOSION_WIDTH_BITS*2 = PLAYER_VISIBLE_WIDTH_HPOS, error, "the fire is as wide as the drawn hull: its X is player_x"
    sta FIGHTER_EXPLOSION_X+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    lda player_y
    clc
    adc #((PLAYER_H-PLAYER_DEATH_EXPLOSION_LINES)/2)
    sta FIGHTER_EXPLOSION_Y+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    lda #SHARED_FIGHTER_EXPLOSION_TOTAL
    sta FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    rts
    ; VS65-243: the former erase_player call (3 B) and the -4 centring (3 B);
    ; never executed - CODE stays byte-neutral, every later address in place.
    .res 6

tick_shared_fighter_explosions:
    ldx #(SHARED_FIGHTER_EXPLOSION_SLOT_COUNT-1)
@slot:
    lda FIGHTER_EXPLOSION_TIMER,x
    beq @next
    cmp #$01
    bne @tick
    cpx #FIGHTER_EXPLOSION_ENEMY_SLOT
    beq @tick                  ; Raider breakup is playfield-only; never clear P1/P2
    jsr erase_shared_fighter_explosion_slot
@tick:
    dec FIGHTER_EXPLOSION_TIMER,x
@next:
    dex
    bpl @slot
    rts

fire_bullet = allocate_player_fighter_projectile
update_bullet = update_fighter_projectiles

erase_bullet:
    jmp clear_player_fighter_projectiles

; Ten fixed PairShot slots provide five PlayerFighter and five fighter-enemy
; launch positions without consuming M0 or the three capital-warning missiles.
; Each logical object owns one screen cell and one exact backing byte while its
; glyph supplies its silhouette. Collision remains one bounded swept event.
init_fighter_projectiles:
    ; All ten slot arrays, both burst controllers and both explosion records
    ; are one contiguous 112-byte owned block. A single cold/reset loop is
    ; byte-exact with the former field-by-field loops and saves resident code;
    ; its extra setup cycles never execute in the visible-frame hot path.
    lda #$00
    ldx #$00
@state:
    sta FIGHTER_PROJECTILE_ACTIVE,x
    inx
    cpx #(FIGHTER_PROJECTILE_STATE_END-FIGHTER_PROJECTILE_ACTIVE)
    bne @state
    ; Glyphs 16-46 already contain PlayerFighter phases 5-35 in the canonical charset
    ; image. Preserve frontend graphics 11-15 by copying their five replacement
    ; phases from otherwise unused source glyphs 47-51 after frontend setup.
    ldx #(5*8-1)
@player_fighter_glyph_head:
    lda player_fighter_projectile_glyph_head,x
    sta CHARSET+PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE*8,x
    dex
    bpl @player_fighter_glyph_head
    jsr HYBRID_BUILD_HOSTILE_GLYPHS ; init-only, in HYBRID_C_ARENA (roadmap 4.5d)
    jmp build_star_glyphs

clear_fighter_projectiles:
    ; Teardown composes the two owner-specific clears. The first reverse erase
    ; restores every backed slot; the second sees zero rendered latches, while
    ; both burst controllers retain their former byte-exact reset semantics.
    jsr clear_player_fighter_projectiles
    jsr clear_interceptor_projectiles
    lda #$00
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    rts

clear_player_fighter_projectiles:
    jsr erase_fighter_projectile_overlays
    lda #$00
    ldx #(PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT-1)
@slot:
    sta FIGHTER_PROJECTILE_ACTIVE,x
    sta FIGHTER_PROJECTILE_RENDERED,x
    dex
    bpl @slot
    sta PLAYER_FIGHTER_BURST_STATE
    sta PLAYER_FIGHTER_BURST_REMAINING
    sta PLAYER_FIGHTER_BURST_TIMER
    rts

clear_interceptor_projectiles:
    jsr erase_fighter_projectile_overlays
    lda #$00
    ldx #(FIGHTER_PROJECTILE_SLOT_COUNT-1)
@slot:
    sta FIGHTER_PROJECTILE_ACTIVE,x
    sta FIGHTER_PROJECTILE_RENDERED,x
    dex
    cpx #(INTERCEPTOR_PROJECTILE_SLOT_BASE-1)
    bne @slot
    sta INTERCEPTOR_BURST_STATE
    sta INTERCEPTOR_BURST_REMAINING
    sta INTERCEPTOR_BURST_TIMER
    rts

erase_fighter_projectile_overlays:
    ldx #(FIGHTER_PROJECTILE_SLOT_COUNT-1)
erase_fighter_projectile_slot = *
erase_fighter_projectile_slot_loop:
    lda FIGHTER_PROJECTILE_RENDERED,x
    beq erase_fighter_projectile_next
    lda FIGHTER_PROJECTILE_SCREEN_LO,x
    sta dst_ptr
    lda FIGHTER_PROJECTILE_SCREEN_HI,x
    sta dst_ptr+1
    ldy #$00
    lda FIGHTER_PROJECTILE_BACKUP_TOP,x
erase_fighter_projectile_restore = *
    sta (dst_ptr),y
    lda #$00
    sta FIGHTER_PROJECTILE_RENDERED,x
erase_fighter_projectile_next:
    dex
    bmi erase_fighter_projectile_done
    jmp erase_fighter_projectile_slot_loop
erase_fighter_projectile_done:
    lda #$00
    sta FIGHTER_PROJECTILE_OWNED_COUNT
    rts

.export erase_fighter_projectile_slot
.export erase_fighter_projectile_restore

update_fighter_projectiles:
    ldx #$00
@player_fighter_slot:
    lda FIGHTER_PROJECTILE_ACTIVE,x
    beq @player_fighter_next
    dec FIGHTER_PROJECTILE_LIFETIME,x
    beq @player_fighter_free
    lda FIGHTER_PROJECTILE_Y,x
    sta FIGHTER_PROJECTILE_PREV_Y,x
    cmp #(GAMEPLAY_TOP+PLAYER_FIGHTER_PROJECTILE_SPEED)
    bcc @player_fighter_free
    sec
    sbc #PLAYER_FIGHTER_PROJECTILE_SPEED
    sta FIGHTER_PROJECTILE_Y,x
    lda FIGHTER_PROJECTILE_ACTIVE,x
    and #FIGHTER_PROJECTILE_SPREAD_DIRECTION_MASK
    beq @player_fighter_target
    lda FIGHTER_PROJECTILE_LIFETIME,x
    and #(PLAYER_FIGHTER_SPREAD_LATERAL_PERIOD-1)
    bne @player_fighter_target
    lda FIGHTER_PROJECTILE_ACTIVE,x
    and #FIGHTER_PROJECTILE_SPREAD_DIRECTION_MASK
    cmp #FIGHTER_PROJECTILE_SPREAD_LEFT
    bne @player_fighter_spread_right
    lda FIGHTER_PROJECTILE_X,x
    cmp #(GAMEPLAY_LEFT_HPOS+PLAYER_FIGHTER_SPREAD_LATERAL_STEP)
    bcc @player_fighter_free
    sbc #PLAYER_FIGHTER_SPREAD_LATERAL_STEP
    sta FIGHTER_PROJECTILE_X,x
    bcs @player_fighter_target
@player_fighter_spread_right:
    lda FIGHTER_PROJECTILE_X,x
    cmp #(GAMEPLAY_LEFT_HPOS+GAMEPLAY_SCREEN_COLUMNS*4-PLAYER_FIGHTER_SPREAD_LATERAL_STEP)
    bcs @player_fighter_free
    adc #PLAYER_FIGHTER_SPREAD_LATERAL_STEP
    sta FIGHTER_PROJECTILE_X,x
@player_fighter_target:
    jsr entity_player_fighter_projectile_target_with_light
    bcc @player_fighter_next
    lda FIGHTER_PROJECTILE_ACTIVE,x
    jsr WEAPON_ROLES_HEAVY_HIT
    nop                          ; retains the fixed collision path addresses
@player_fighter_free:
    lda #FIGHTER_PROJECTILE_FREE
    sta FIGHTER_PROJECTILE_ACTIVE,x
@player_fighter_next:
    inx
    cpx #PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT
    bne @player_fighter_slot

profile_interceptor_projectile_update_begin = *
    ldx #INTERCEPTOR_PROJECTILE_SLOT_BASE
@interceptor_slot:
    lda FIGHTER_PROJECTILE_ACTIVE,x
    beq @interceptor_next
    ; Per-weapon_class movement rate: a class steps once every period frames
    ; (mask = period-1). A skipped frame leaves Y, PREV_Y and LIFETIME as they
    ; are and runs no collision sweep; the next step's sweep still starts at
    ; the resting Y, so the swept span stays contiguous.
    lsr
    lsr
    lsr
    tay                         ; ACTIVE >> 3 = weapon_class (1..N)
    lda frame_counter
    and hostile_weapon_step_masks-1,y
    bne @interceptor_next
    dec FIGHTER_PROJECTILE_LIFETIME,x
    beq @interceptor_free
    lda FIGHTER_PROJECTILE_Y,x
    sta FIGHTER_PROJECTILE_PREV_Y,x
    cmp #(GAMEPLAY_BOTTOM+1-INTERCEPTOR_PROJECTILE_SPEED-INTERCEPTOR_PROJECTILE_HEIGHT)
    bcs @interceptor_free       ; the step would reach past the viewport
    adc #INTERCEPTOR_PROJECTILE_SPEED ; C clear
    sta FIGHTER_PROJECTILE_Y,x
    jsr interceptor_projectile_hits_player
    bcc @interceptor_next
    lda #ENEMY_PULSE_DAMAGE_UNITS
    stx BROAD_WORK_SLOT
    jsr apply_player_damage     ; a lethal hit clears every hostile slot itself
    ldx BROAD_WORK_SLOT
@interceptor_free:
    lda #FIGHTER_PROJECTILE_FREE
    sta FIGHTER_PROJECTILE_ACTIVE,x
@interceptor_next:
    inx
    cpx #FIGHTER_PROJECTILE_SLOT_COUNT
    bne @interceptor_slot
    rts
    ; The class step gate (+11 B) is paid for by the shorter bottom test and
    ; the hit path falling into @interceptor_free (-12 B). This never-executed
    ; byte keeps every later resident CODE address where it was.
    .res 1

.export profile_interceptor_projectile_update_begin

player_fighter_projectile_hits_enemy:
    lda ENEMY_ACTIVE
    cmp #ENEMY_ACTIVE_STATE
    bne @early_miss
    stx BROAD_WORK_SLOT
    ldx #$00
@member:
    lda ENEMY_MEMBER_STATE,x
    cmp #ENEMY_ACTIVE_STATE
    bne @next
    stx ENEMY_TARGET_SLOT
    jsr enemy_member_screen_y
    bcc @next
    sta ENEMY_TARGET_Y
    ldx BROAD_WORK_SLOT
    ldy ENEMY_ARCHETYPE
    lda FIGHTER_PROJECTILE_Y,x
    sec
    sbc ENEMY_TARGET_Y
    cmp enemy_frame_heights,y
    bcc @vertical_overlap
    cmp #(256-(PLAYER_FIGHTER_PROJECTILE_SPEED+PLAYER_FIGHTER_PROJECTILE_HEIGHT-1))
    bcc @member_miss
@vertical_overlap:
    lda FIGHTER_PROJECTILE_X,x
    ldy ENEMY_TARGET_SLOT
    sec
    sbc ENEMY_X,y
    ldy ENEMY_ARCHETYPE
    cmp enemy_visible_widths,y
    bcs @member_miss
    sec
    rts
@member_miss:
    ldx ENEMY_TARGET_SLOT
@next:
    inx
    cpx #RAIDER_PMG_SLOT_COUNT
    bne @member
@miss:
    ldx BROAD_WORK_SLOT
@early_miss:
    clc
    rts

interceptor_projectile_hits_player:
    lda FIGHTER_PROJECTILE_PREV_Y,x
    sec
    sbc player_y
    cmp #(PLAYER_COLLISION_LAST_ROW+1)
    bcc @vertical_overlap
    cmp #(256-(INTERCEPTOR_PROJECTILE_SPEED+INTERCEPTOR_PROJECTILE_HEIGHT-1))
    bcc @miss
@vertical_overlap:
    lda FIGHTER_PROJECTILE_X,x
    sec
    sbc player_x
    ; Every hostile shot meets the ship as it is drawn (feat/boss-order-scale,
    ; the owner's decision of 2026-10-16): P0 double-width, its hull's widest
    ; rows (9-12 of player_shape since VS65-124) set all eight bits, so x .. x + 15. The legacy
    ; 8 left the right half of the ship untouchable.
    cmp #PLAYER_VISIBLE_WIDTH_HPOS
    bcc @hit
    cmp #(256-(INTERCEPTOR_PROJECTILE_WIDTH_HPOS-1))
    bcc @miss
@hit:
    sec
    rts
@miss:
    clc
    rts

update_player_fighter_weapon:
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_DYING
    beq update_player_fighter_weapon_released
    cmp #PLAYER_GAME_OVER
    beq update_player_fighter_weapon_released
    lda gameplay_fire_gate
    beq update_player_fighter_weapon_released
attract_weapon_fire_read = *
    lda TRIG0
    bne update_player_fighter_weapon_released
update_player_fighter_weapon_controller:
    lda PLAYER_FIGHTER_BURST_STATE
    cmp #WEAPON_BURST_FIRING
    beq update_player_fighter_weapon_firing
    cmp #WEAPON_BURST_POST
    beq update_player_fighter_weapon_post
update_player_fighter_weapon_begin:
    lda #WEAPON_BURST_FIRING
    sta PLAYER_FIGHTER_BURST_STATE
    ldy ENTITY_STATE+WEAPON_BOOSTER_SLOT
    lda player_fighter_pairshot_burst_counts,y
    sta PLAYER_FIGHTER_BURST_REMAINING
    lda #$00
    sta PLAYER_FIGHTER_BURST_TIMER
update_player_fighter_weapon_firing:
    lda PLAYER_FIGHTER_BURST_TIMER
    beq update_player_fighter_weapon_emit
    dec PLAYER_FIGHTER_BURST_TIMER
    bne update_player_fighter_weapon_done
update_player_fighter_weapon_emit:
    jsr allocate_player_fighter_projectile
    bcc update_player_fighter_weapon_done ; rejected allocation is retried, not counted
    dec PLAYER_FIGHTER_BURST_REMAINING
    beq update_player_fighter_weapon_finish
    ldy ENTITY_STATE+WEAPON_BOOSTER_SLOT
    lda player_fighter_fire_intervals,y
    sta PLAYER_FIGHTER_BURST_TIMER
    rts
update_player_fighter_weapon_finish:
    lda #WEAPON_BURST_POST
    sta PLAYER_FIGHTER_BURST_STATE
    lda #PLAYER_FIGHTER_POST_BURST_PAUSE
    sta PLAYER_FIGHTER_BURST_TIMER
    rts
update_player_fighter_weapon_post:
    dec PLAYER_FIGHTER_BURST_TIMER
    beq update_player_fighter_weapon_begin
    rts
update_player_fighter_weapon_released:
    lda #WEAPON_BURST_WAITING
    sta PLAYER_FIGHTER_BURST_STATE
    lda #$00
    sta PLAYER_FIGHTER_BURST_REMAINING
    sta PLAYER_FIGHTER_BURST_TIMER
update_player_fighter_weapon_done:
    rts

player_fighter_fire_intervals:
    .byte PLAYER_FIGHTER_BURST_INTERVAL,PLAYER_FIGHTER_BURST_INTERVAL,PLAYER_FIGHTER_BURST_INTERVAL
    .byte PLAYER_FIGHTER_RAPID_FIRE_INTERVAL,PLAYER_FIGHTER_SPREAD_COOLDOWN,PLAYER_FIGHTER_BURST_INTERVAL
player_fighter_pairshot_burst_counts:
    .byte PLAYER_FIGHTER_NORMAL_BURST_COUNT,PLAYER_FIGHTER_NORMAL_BURST_COUNT
    .byte PLAYER_FIGHTER_NORMAL_BURST_COUNT,PLAYER_FIGHTER_RAPID_FIRE_BURST_COUNT
    .byte PLAYER_FIGHTER_SPREAD_BURST_COUNT,PLAYER_FIGHTER_NORMAL_BURST_COUNT

; Last HPOS whose one-HPOS projectile still lies in ANTIC column
; GAMEPLAY_SCREEN_COLUMNS-1. The renderer maps (X-GAMEPLAY_LEFT_HPOS)/4 to a
; column without a bound, so X=LEFT+COLUMNS*4 would draw into column 0 of the
; next row. The silhouette centre player_x+PLAYER_VISIBLE_WIDTH_HPOS/2 reached
; that value at the old PLAYER_X_MAX (200; since VS65-246 it stops 8 short), and
; Spread's right offset reaches it earlier.
PLAYER_FIGHTER_PROJECTILE_X_LIMIT = GAMEPLAY_LEFT_HPOS+GAMEPLAY_SCREEN_COLUMNS*4-PLAYER_FIGHTER_PROJECTILE_WIDTH_HPOS
.assert PLAYER_X_MAX+PLAYER_VISIBLE_WIDTH_HPOS/2+PLAYER_FIGHTER_SPREAD_INITIAL_OFFSET < 256, error, "PlayerFighter emission X must not wrap before its playfield clamp"

allocate_player_fighter_projectile_one:
    pha                         ; projectile kind; the stack is three bytes
    ldx #$00                    ; smaller than ENTITY_SCRATCH0 save/restore
@find:
    lda FIGHTER_PROJECTILE_ACTIVE,x
    beq @allocate
    inx
    cpx #PLAYER_FIGHTER_PROJECTILE_ACTIVE_LIMIT
    bne @find
    pla
    clc
    rts
@allocate:
    pla
allocate_player_fighter_projectile_at_slot:
    sta FIGHTER_PROJECTILE_ACTIVE,x
    tay
    lda player_x
    clc
    adc #(PLAYER_VISIBLE_WIDTH_HPOS/2)
    cpy #FIGHTER_PROJECTILE_RENDER_ID_SPREAD_LEFT
    bne :+
    sbc #PLAYER_FIGHTER_SPREAD_INITIAL_OFFSET
:
    cpy #FIGHTER_PROJECTILE_RENDER_ID_SPREAD_RIGHT
    bne :+
    adc #(PLAYER_FIGHTER_SPREAD_INITIAL_OFFSET-1) ; CPY equality left C=1
:
    cmp #(PLAYER_FIGHTER_PROJECTILE_X_LIMIT+1)
    bcc :+
    lda #PLAYER_FIGHTER_PROJECTILE_X_LIMIT
:
    sta FIGHTER_PROJECTILE_X,x
    lda player_y
    sec
    sbc #PLAYER_FIGHTER_PROJECTILE_HEIGHT
    sta FIGHTER_PROJECTILE_Y,x
    sta FIGHTER_PROJECTILE_PREV_Y,x
    lda #$FF
    sta FIGHTER_PROJECTILE_LIFETIME,x
    sec
    rts
; Never reached: the rts above is the only way out. The fire path below was
; reordered for the all-or-nothing Spread volley (docs/plans/spread-volley-fix.md)
; and is one byte shorter; this byte keeps play_player_fighter_projectile_sound
; and every later CODE address, and RODATA at $317E, where they were.
spread_volley_code_slack:
    .res 5, $00                 ; init_state reuses A=0 for all its reset stores

allocate_player_fighter_projectile:
    ldy ENTITY_STATE+WEAPON_BOOSTER_SLOT
    cpy #WEAPON_PICKUP_STATE_SPREAD
    beq allocate_player_fighter_spread_projectiles
    jsr WEAPON_ROLES_FIRE
    nop
    nop
    bcs play_player_fighter_projectile_sound
allocate_player_fighter_projectile_rejected:
    rts                         ; C=0 on every path that reaches it

; The burst opens with a simultaneous left/centre/right volley so the fan is
; readable in one glance, then fires a single centre follow-up one interval
; later. Sequencing the three directions one per interval - the previous
; behaviour - meant a side shot was never on screen with the centre, so the
; weapon read as a slower plain shot. Two fire events still spend exactly four
; logical PairShots and eight visible pulses, and the volley leaves one pool
; slot free for the follow-up.
;
; The volley is all-or-nothing (owner decision 2026-09-30,
; docs/plans/spread-volley-fix.md). It is admitted only when three slots are
; free within the active limit; the count stops at the third. Then
; player_fighter_spread_volley_sides places the two side shots and the centre
; below cannot fail, so the burst advances and the sound starts in the same
; frame. With fewer than three free nothing is placed, and the controller
; retries the one pending fire event next frame: no side shot is kept without
; its centre, and nothing accumulates. Before this, the side shots were placed
; first and kept, the centre never fitted, and a volley that began with fewer
; than three free slots held the pool full with lone side shots and no sound
; until Spread expired (docs/diagnostics/spread-debug-route-2026-09-30.md).
; ESTIMATE: the count is <= 65 cycles, +43..+67 on a frame whose volley is
; admitted; a blocked frame runs the count instead of three failing scans.
allocate_player_fighter_spread_projectiles:
    ldy PLAYER_FIGHTER_BURST_REMAINING
    cpy #PLAYER_FIGHTER_SPREAD_BURST_COUNT
    bne @follow_up
    ldx #(PLAYER_FIGHTER_PROJECTILE_ACTIVE_LIMIT-1)
    ldy #PLAYER_FIGHTER_SPREAD_PROJECTILE_COUNT
@count:
    lda FIGHTER_PROJECTILE_ACTIVE,x
    bne @occupied
    dey
    beq @admit
@occupied:
    dex
    bpl @count
    clc                         ; fewer than three free: nothing placed
    rts
@admit:
    jsr player_fighter_spread_volley_sides
@follow_up:
    lda #FIGHTER_PROJECTILE_RENDER_ID_SPREAD_CENTER
    jsr allocate_player_fighter_projectile_one
    bcc allocate_player_fighter_projectile_rejected
    ; C=1: falls through into the shot sound

; Owner answer Q-S1 (owner-decisions-2026-09-11.md §AB.2): the shot moved from
; channel 1 to channel 4, so the music's bass on channel 1 is never preempted.
; Channel 4 is shared with the capital-hull explosion, which outranks the shot
; while its timer runs (update_sound); both write AUDCTL 0, so neither changes
; the other's clock.
play_player_fighter_projectile_sound:
    lda sound_enabled
    beq @accepted
    lda #$32
    sta AUDF4
    lda #PLAYER_FIGHTER_SHOT_AUDC
    sta AUDC4
    lda #$32                    ; software-owned phase; AUDF4 itself is write-only
    sta fire_timer
@accepted:
    sec
    rts

.segment "PICKUP_CODE"
update_enemy_weapon_runtime:
    jsr ordinary_wave_capital_blocked
    bmi @stop                    ; stop the parent weapon, not its released shots
@player_state:
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_DYING
    beq @stop
    cmp #PLAYER_GAME_OVER
    beq @stop
    lda ENEMY_ACTIVE
    cmp #ENEMY_ACTIVE_STATE
    bne @stop
    lda ENEMY_PROFILE_FIRE_POLICY_ID
    cmp #ENEMY_FIRE_RAIDER_PAIR_BURST
    bne @stop
    jsr select_enemy_weapon_member
    bcc @stop
    lda INTERCEPTOR_BURST_STATE
    cmp #WEAPON_BURST_FIRING
    beq @firing
    cmp #WEAPON_BURST_POST
    beq @post
@begin:
    lda #WEAPON_BURST_FIRING
    sta INTERCEPTOR_BURST_STATE
    lda ENEMY_PROFILE_BURST_COUNT
    sta INTERCEPTOR_BURST_REMAINING
    lda #$00
    sta INTERCEPTOR_BURST_TIMER
@firing:
    lda INTERCEPTOR_BURST_TIMER
    beq @emit
    dec INTERCEPTOR_BURST_TIMER
    bne @done
@emit:
    lda ENEMY_PROFILE_WEAPON_CLASS  ; the class C selected for this formation
    jsr allocate_interceptor_projectile
    bcc @done
    dec INTERCEPTOR_BURST_REMAINING
    beq @finish
    lda ENEMY_PROFILE_BURST_INTERVAL
    sta INTERCEPTOR_BURST_TIMER
    rts
@finish:
    lda #WEAPON_BURST_POST
    sta INTERCEPTOR_BURST_STATE
    lda ENEMY_PROFILE_POST_BURST_FRAMES
    sta INTERCEPTOR_BURST_TIMER
    rts
@post:
    dec INTERCEPTOR_BURST_TIMER
    bne @done
    jmp @begin
@stop:
    lda #$00
    sta INTERCEPTOR_BURST_TIMER
    sta INTERCEPTOR_BURST_STATE
    sta INTERCEPTOR_BURST_REMAINING
@done:
    rts

; A = weapon_class chosen by C (1-7). Heavy emission is generic: ACTIVE =
; owner bits | (weapon_class << 3), whatever class the caller passes.
allocate_interceptor_projectile:
    asl
    asl
    asl
    ora #FIGHTER_PROJECTILE_INTERCEPTOR ; (weapon_class << 3) | FIGHTER_PROJECTILE_INTERCEPTOR
    pha
    ldx #INTERCEPTOR_PROJECTILE_SLOT_BASE
@find:
    lda FIGHTER_PROJECTILE_ACTIVE,x
    beq @allocate
    inx
    cpx #(INTERCEPTOR_PROJECTILE_SLOT_BASE+INTERCEPTOR_PROJECTILE_ACTIVE_LIMIT)
    bne @find
    pla                         ; a full shared pool drops the shot
    clc
    rts
@allocate:
    stx BROAD_WORK_SLOT
    ldy ENEMY_ARCHETYPE
    lda enemy_visible_widths,y
    lsr
    clc
    ldx ENEMY_TARGET_SLOT
    adc ENEMY_X,x
    sec
    sbc #(INTERCEPTOR_PROJECTILE_WIDTH_HPOS/2)
    and #$FE                    ; two-pixel red core stays inside one ANTIC cell
    ldx BROAD_WORK_SLOT
    sta FIGHTER_PROJECTILE_X,x
    ldx ENEMY_TARGET_SLOT
    jsr enemy_member_screen_y
    ldx BROAD_WORK_SLOT
    ldy ENEMY_ARCHETYPE
    clc
    adc enemy_projectile_spawn_y_offsets,y
    sta FIGHTER_PROJECTILE_Y,x
    sta FIGHTER_PROJECTILE_PREV_Y,x
    lda #INTERCEPTOR_PROJECTILE_LIFETIME
    sta FIGHTER_PROJECTILE_LIFETIME,x
    pla
    ora ENEMY_TARGET_SLOT
    sta FIGHTER_PROJECTILE_ACTIVE,x
    and #FIGHTER_PROJECTILE_INTERCEPTOR_EMITTER_MASK
    eor #FIGHTER_PROJECTILE_INTERCEPTOR_EMITTER_MASK
                                  ; exactly two PMG owners alternate on acceptance
    sta ENEMY_WEAPON_CURSOR
    sec
    rts
.assert FIGHTER_PROJECTILE_INTERCEPTOR = 2 && FIGHTER_PROJECTILE_WEAPON_CLASS_SHIFT = 3, error, "generic Heavy emission encodes (class << 3) | 2 with asl/asl/asl/ora"
.assert FIGHTER_PROJECTILE_INTERCEPTOR_EMITTER_MASK = 1, error, "Heavy emitter owner is the member slot bit"


; Preserve the existing single burst controller and admit at most five active
; PairShots. Each due shot starts at the next living, fully visible Raider in bounded round-robin
; order, so formation size does not multiply projectile pressure.
select_enemy_weapon_member:
    lda #RAIDER_PMG_SLOT_COUNT
    sta row_counter
    ldx ENEMY_WEAPON_CURSOR
@member:
    lda ENEMY_MEMBER_STATE,x
    cmp #ENEMY_ACTIVE_STATE
    bne @next
    stx ENEMY_TARGET_SLOT
    jsr enemy_member_screen_y
    cmp #GAMEPLAY_TOP
    bcc @next
    sta ENEMY_TARGET_Y
    ldy ENEMY_ARCHETYPE
    clc
    adc enemy_frame_heights,y
    cmp #(GAMEPLAY_BOTTOM+1)
    bcc @found
@next:
    txa
    eor #$01                    ; bounded two-slot round robin
    tax
    dec row_counter
    bne @member
    clc
    rts
@found:
    sec
    rts

.segment "ENTITY_CODE"
; VS65-254 (F1: the Spread carrier's L7 frame, 32,684 cycles). The fighter
; frame's post-fence window is the frame's tail: everything after the line-238
; fence adds to the wall cycle for cycle. A PairShot's screen code and cell
; are pure arithmetic on X/Y/ACTIVE (and frame_counter), final once the
; simulation and the reader's stats scan have run, so they are mapped here
; BEFORE the fence (where the frame has thousands of idle cycles) and the
; renderer only copies them: ~100 post-fence cycles less per active shot.
; Main's pre-wait call reaches this through fighter_frame_pre_wait; every
; other caller (capital frames, tools) gets the same mapping from the
; renderer itself, so its output is unchanged on every path.
PREPARE_VCOUNT_LIMIT = $73       ; line 230: 8+ lines before the fence's $77 (line 238)
fighter_frame_pre_wait:
    jsr SECTOR_READER_STATS_FIGHTER ; LIFE colour, then the finalized shot/hit scan
; The fence (wait_frame_at_line) waits for VCOUNT to EQUAL $77: a pre-fence
; pass that ran past line 239 would lose the whole frame. So each slot is
; mapped only while VCOUNT is below PREPARE_VCOUNT_LIMIT - at least 8 lines
; (~450 CPU cycles under playfield DMA) before the fence, against ~110 native
; cycles for one slot's map - and a slot this pass did not reach is mapped by
; the renderer after the fence, exactly as before. Bounded: ten slots.
prepare_fighter_projectile_overlays:
    ldx #(FIGHTER_PROJECTILE_SLOT_COUNT-1)
@slot:
    lda VCOUNT
    cmp #PREPARE_VCOUNT_LIMIT
    bcs @done                   ; too near the fence: the renderer maps the rest
    lda FIGHTER_PROJECTILE_ACTIVE,x
    beq @next
    jsr map_fighter_projectile_slot
    lda #$80
    sta FIGHTER_PROJECTILE_PREPARED,x
@next:
    dex
    bpl @slot
@done:
    rts

; X = an active slot. Its screen code -> NEXT_CODE, its cell -> NEXT_LO/HI.
; Clobbers A, Y, loader_repeat_value and dst_ptr.
map_fighter_projectile_slot:
    cpx #INTERCEPTOR_PROJECTILE_SLOT_BASE
    bcs @interceptor_code
    lda FIGHTER_PROJECTILE_Y,x
    and #$07                    ; publish the exact logical scanline phase
    sta loader_repeat_value
    lda FIGHTER_PROJECTILE_X,x
    and #$02                    ; allocation and two-HPOS movement keep even X
    beq :+
    lda #(PLAYER_FIGHTER_PROJECTILE_GLYPH_STRIDE*2)
:
    clc
    adc loader_repeat_value
    adc #PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE
    bne @code_ready
@interceptor_code:
    jsr hostile_projectile_screen_code
@code_ready:
    sta FIGHTER_PROJECTILE_NEXT_CODE,x
    ; The renderer's former inline mapper, unchanged but for its two stores.
    lda FIGHTER_PROJECTILE_Y,x
    lsr
    lsr
    lsr
    tay
    .repeat (GAMEPLAY_TOP/8)
        dey
    .endrepeat
    bne @playfield
@divider:
    lda #<GAMEPLAY_DIVIDER_SCREEN
    sta dst_ptr
    lda #>GAMEPLAY_DIVIDER_SCREEN
    sta dst_ptr+1
    bne @column
@playfield:
    dey
    lda PLAYFIELD_ROW_LO,y
    sta dst_ptr
    lda PLAYFIELD_ROW_HI,y
    sta dst_ptr+1
@column:
    lda FIGHTER_PROJECTILE_X,x
    sec
    sbc #GAMEPLAY_LEFT_HPOS
    lsr
    lsr
    clc
    adc dst_ptr
    sta FIGHTER_PROJECTILE_NEXT_LO,x
    lda dst_ptr+1
    adc #$00
    sta FIGHTER_PROJECTILE_NEXT_HI,x
    rts
.export fighter_frame_pre_wait, prepare_fighter_projectile_overlays, map_fighter_projectile_slot

render_fighter_projectile_overlays:
    ldx #$00
render_fighter_projectile_slot = *
render_fighter_projectile_slot_loop:
    lda FIGHTER_PROJECTILE_ACTIVE,x
    bne :+
    jmp render_fighter_projectile_next
:
    ; Claim only after the backing test: a shot entering solid art publishes
    ; nothing. Existing enemy/debris/boss target handling has already run.
    asl FIGHTER_PROJECTILE_PREPARED,x ; C: mapped before the fence; clears it
    bcs :+
    jsr map_fighter_projectile_slot ; capital frames, tools, a slot the pass missed
:
    lda FIGHTER_PROJECTILE_Y,x
    sta FIGHTER_PROJECTILE_PREV_Y,x
    lda FIGHTER_PROJECTILE_NEXT_CODE,x
    sta loader_repeat_value
    ; The cell map_fighter_projectile_slot mapped (trace boundaries kept).
initialize_projectile_screen_pointer = *
    lda FIGHTER_PROJECTILE_NEXT_LO,x
    sta FIGHTER_PROJECTILE_SCREEN_LO,x
    sta dst_ptr
    lda FIGHTER_PROJECTILE_NEXT_HI,x
    sta FIGHTER_PROJECTILE_SCREEN_HI,x
    sta dst_ptr+1
profile_projectile_pointer_end = *
    ; The pointer helper now returns the saved cell in dst_ptr as well as in
    ; the slot arrays; only the composite helper below mutates it and reloads.
    ldy #$00
    lda (dst_ptr),y
    cmp #STAR_NEAR_POINT
    bne :+
    lda #CH_SPACE               ; near is transient visual state, not backing
:
enemy_projectile_effect_backing_resolve = *
    ; PairShots can cross a staggered Raider breakup cell. Saving that moving
    ; effect glyph would resurrect it when the projectile later erases.
    jsr store_projectile_backing_resolving_effect_core
    cpx #INTERCEPTOR_PROJECTILE_SLOT_BASE
    bcs @draw_top
    cmp #CH_SPACE
    beq @draw_top
@shot_site:
    ; VS65-216: a blocking region run patches this JSR's operand
    ; (region_site_shot, below: a global label here would fence this scope's
    ; cheap locals) to region_shot_hook in BROADSIDE.
    jsr player_projectile_solid_backing
    bcs render_fighter_projectile_next
    lda FIGHTER_PROJECTILE_ACTIVE,x
    and #FIGHTER_PROJECTILE_SPREAD_TYPE_MASK
    beq @draw_top
    lda FIGHTER_PROJECTILE_BACKUP_TOP,x
    jsr compose_player_fighter_projectile_glyph
    lda FIGHTER_PROJECTILE_SCREEN_LO,x
    sta dst_ptr
    lda FIGHTER_PROJECTILE_SCREEN_HI,x
    sta dst_ptr+1
    ldy #$00
@draw_top:
    jsr claim_fighter_projectile_visual
    lda loader_repeat_value
    sta (dst_ptr),y
@rendered:
REGION_SHOT_SITE_OFFSET = @shot_site - render_fighter_projectile_overlays   ; VS65-216
render_fighter_projectile_next:
    inx
    cpx #FIGHTER_PROJECTILE_SLOT_COUNT
    beq :+
    jmp render_fighter_projectile_slot_loop
:
    rts

render_fighter_projectile_overlays_end = *
region_site_shot = render_fighter_projectile_overlays + REGION_SHOT_SITE_OFFSET + 1   ; VS65-216: @shot_site's JSR operand
.export region_site_shot

.export render_fighter_projectile_slot
.export render_fighter_projectile_overlays_end
; VS65-254: the hole, the pre-fence mapper and the renderer's head fill the
; 219 B the hole (112) and the old head (107) took, so profile_projectile_
; pointer_end and every later ENTITY_CODE address stay where they were.
.assert profile_projectile_pointer_end - c1_free_draw_options_labels = 112 + 107, lderror, "the PairShot renderer's tail moved"
.export initialize_projectile_screen_pointer
.export profile_projectile_pointer_end
.export enemy_projectile_effect_backing_resolve

; -----------------------------------------------------------------------------
; Enemy

.segment "CODE"

.segment "BROADSIDE"

; Hostile PairShot visuals are authored per weapon_class in
; assets/graphics/fighter-weapons.json. Class c occupies glyph 89+c at the left
; horizontal phase and glyph 99+c, shifted right two ANTIC 4 pixels, at the
; right phase. Glyphs past the last visual are never published. Roadmap 4.5d:
; the init-only builder and its glyph table live in HYBRID_C_ARENA
; (HYBRID_BUILD_HOSTILE_GLYPHS, src/hybrid/c-asm-abi.s); this fixed 70-byte
; slot keeps only the per-frame screen-code helper.
hostile_weapon_visual_slot:

; X = hostile PairShot slot. Returns its screen code
; (89 + weapon_class + (X & 2 ? 10 : 0)) | $80; a BOMBER shell publishes its
; second authored phase (visual BOMBER+1) while frame_counter & 4 is set.
; Clobbers loader_repeat_value. Bit 7 is the hostile attribute the backing
; resolver matches; the authored glyphs use no %11 pixels, so it never changes
; their colours.
hostile_projectile_screen_code:
    lda FIGHTER_PROJECTILE_ACTIVE,x
    lsr
    lsr
    lsr
    sta loader_repeat_value
    cmp #ENEMY_WEAPON_BOMBER
    bne @phase_ready
    lda frame_counter
    and #HOSTILE_WEAPON_BOMBER_PHASE_MASK
    beq @phase_ready
    inc loader_repeat_value     ; visual BOMBER+1: the exhaust flicker phase
@phase_ready:
    lda FIGHTER_PROJECTILE_X,x
    and #$02                    ; hostile allocation explicitly masks bit zero
    beq :+
    lda #INTERCEPTOR_PROJECTILE_GLYPH_STRIDE
:
    clc
    adc #(HOSTILE_WEAPON_GLYPH_BASE|$80)
    adc loader_repeat_value
    rts
hostile_weapon_visual_layout_end:

.segment "BROADSIDE"
begin_enemy_fighter_explosion = begin_enemy_fighter_explosion_tail
; Explosion PMG bytes are stationary and each visual phase is held for four
; frames. Clear them once at expiry instead of restoring/redrawing every PAL
; frame; the phase renderer overwrites every line on each phase boundary.
; Only the player's slot is ever erased here: the enemy slot draws no PMG.
erase_shared_fighter_explosion_slot:
    lda #PLAYER_DEATH_EXPLOSION_LINES
    sta loader_repeat_value
    ldy FIGHTER_EXPLOSION_Y,x
@row:
    cpy #GAMEPLAY_TOP
    bcc @advance
    cpy #GAMEPLAY_BOTTOM
    bcs @advance
    lda #$00
    sta PLAYER0,y
    sta PLAYER3,y
@advance:
    iny
    dec loader_repeat_value
    bne @row
    rts

; Plasma FX decision 3 (docs/plans/plasma-fx.md): the player's death stays FIRE
; and 24 frames, drawn 16 lines tall - each mask row twice - and P3's outer
; mask cycles yellow, orange, red, dark red through COLPM3, one colour a phase.
; VS65-243 (critic VS65-240 G1): P0 is no longer a white core cut from the
; outer mask: it keeps the ship as drawn on the death frame, ANDed with the
; phase's mask (sharedFighterExplosion.coreMasks: whole, then the hull split
; down its spine), so the white silhouette stays readable over the fire.
; COLPM3 is published once a frame after the playfield (publish_fighter_
; projectile_overlays), so the cycle patches that store's two operands; every
; frame without a death explosion - a respawn, a new game after a QUIT while
; dying - puts the capsule's gold and the capital $28 back before the
; publication reads them.
render_shared_fighter_explosions:
    lda FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    bne @live
    lda #PICKUP_BOOST_COLOUR
    sta publish_colpm3_open_operand
    lda #PLAYER_NORMAL_ENGINE_COLOR
    sta publish_colpm3_capital_operand
    rts
@live:
    and #(SHARED_FIGHTER_EXPLOSION_FRAME_DURATION-1)
    bne @done
    lda #SHARED_FIGHTER_EXPLOSION_TOTAL
    sec
    sbc FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    lsr
    lsr
    tay
    lda player_death_fire_colours,y
    sta publish_colpm3_open_operand
    sta publish_colpm3_capital_operand
    lda shared_fighter_explosion_core_masks,y
    sta BROAD_WORK_COUNT
    tya
    asl
    asl
    asl
    tax
    lda FIGHTER_EXPLOSION_X+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    ; VS65-243: only P3 moves - P0 stays at player_x (the drawn hull's).
    sta HPOSP3
    lda FIGHTER_EXPLOSION_Y+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    sta row_counter
    lda #PLAYER_DEATH_EXPLOSION_LINES
    sta BROAD_WORK_VALUE
@row:
    lda shared_fighter_explosion_masks,x
    ldy row_counter
    cpy #GAMEPLAY_TOP
    bcc @row_done
    cpy #GAMEPLAY_BOTTOM
    bcs @row_done
    sta PLAYER3,y
    lda PLAYER0,y               ; VS65-243: the drawn hull, masked in place - white
    and BROAD_WORK_COUNT        ; on every frame of the death, split by the last phases
    sta PLAYER0,y
@row_done:
    inc row_counter
    lda BROAD_WORK_VALUE
    lsr                         ; the second line of a mask row: the next row
    bcc :+
    inx
:
    dec BROAD_WORK_VALUE
    bne @row
@done:
    rts

player_death_fire_colours:
    .byte $1E,$1C,$2A,$28,$26,$34
    .assert *-player_death_fire_colours = SHARED_FIGHTER_EXPLOSION_FRAME_COUNT, error, "one fire colour a death phase"
    .assert PLAYER_DEATH_EXPLOSION_LINES = 2*SHARED_FIGHTER_EXPLOSION_HEIGHT, error, "each mask row is drawn twice"

    ; The former 70-byte builder slot, the erase and the renderer keep their
    ; 182 bytes: every later BROADSIDE address (the fixed $76A7 integration
    ; release target included) stays put.
    .res 182-(*-hostile_weapon_visual_slot)
    .assert *-hostile_weapon_visual_slot = 182, error, "the explosion block moved a later BROADSIDE address"

update_enemy:
.if ENEMY_REVIEW_HARNESS
    jmp update_enemy_review_harness
.endif
    lda ENEMY_ACTIVE
    cmp #ENEMY_EXPLODING_STATE
    bne @active
    lda FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_ENEMY_SLOT
    beq @reset
    rts
@reset:
    jmp integration_interceptor_recycle
@active:
    cmp #ENEMY_ACTIVE_STATE
    beq @live
    rts
@live:
    ldx #$00
@move_member:
    lda ENEMY_MEMBER_STATE,x
    beq @move_next
    stx ENEMY_TARGET_SLOT
    lda ENEMY_Y,x
    pha
    jsr heavy_member_update     ; per member, after capturing its old Y
    ldx ENEMY_TARGET_SLOT
    lda ENEMY_Y,x
    cmp #GAMEPLAY_BOTTOM
    bcc @draw_member
    jsr HYBRID_ENEMY_RETIRE_MEMBER
    jmp @retire_departing_row
@draw_member:
    ; Publish each independent PMG page immediately after its motion update.
    ; Clearing both full bodies first left a long zero-filled interval which
    ; ANTIC could fetch as an intermittent black/missing Raider silhouette.
    pla                         ; the member's Y before this frame's motion;
    pha                         ; erase_enemy_departing_row still consumes it
    jsr draw_enemy_member
@retire_departing_row:
    pla
    jsr erase_enemy_departing_row
    ldx ENEMY_TARGET_SLOT
@move_next:
    inx
    cpx #RAIDER_PMG_SLOT_COUNT
    bne @move_member
    lda ENEMY_LIVE_COUNT
    bne @done
    jmp integration_interceptor_recycle
@done:
    rts

draw_enemy:
    ldx ENEMY_ARCHETYPE
    lda enemy_size_modes,x
    sta SIZEP1
    sta SIZEP2
    ldx #$00
@member:
    lda ENEMY_MEMBER_STATE,x
    beq @member_next
    lda #ENEMY_Y_NEVER          ; a full draw never skips the body copy
    jsr draw_enemy_member
    ldx ENEMY_TARGET_SLOT
@member_next:
    inx
    cpx #RAIDER_PMG_SLOT_COUNT
    bne @member
    rts

draw_enemy_member:
    .assert * = HEAVY_DAMAGE_DRAW, lderror, "Heavy damage draw ABI moved"
    ; Accepted motion already clamps every mutable slot before drawing. Avoid a
    ; second scratch round-trip here: it cannot change an in-bounds position.
    ; A = the Y this member's plane was last published at (ENEMY_Y_NEVER forces
    ; the copy). An unchanged Y means the plane already holds the body at that
    ; Y, so only the horizontal position has to be republished.
    stx ENEMY_TARGET_SLOT
    cmp ENEMY_Y,x
    php
    ldy ENEMY_ARCHETYPE
    lda ENEMY_X,x
    sec
    sbc enemy_visible_left_insets,y
    sta HPOSP1,x
    plp
    beq @body_done
    jsr enemy_member_screen_y   ; A = screen Y, and republishes ENEMY_TARGET_Y
    tay
    .assert *+1 = HEAVY_BODY_HEIGHT_OPERAND, lderror, "M3-H height operand moved"
    lda #14                       ; installed once at formation admission
    sta row_counter
    ldx ENEMY_TARGET_SLOT
    lda M3H_BODY_INDEX,x
    tax
    lda ENEMY_TARGET_SLOT
    clc
    adc #>PLAYER1
    sta @body_store+2
@body_loop:
    cpy #GAMEPLAY_TOP
    bcc @body_next
    .assert *+1 = HEAVY_BODY_BASE_OPERAND, lderror, "M3-H body operand moved"
    lda enemy_body_data,x
    cpy #GAMEPLAY_BOTTOM
    bcs @body_done
@body_store:
    sta PLAYER1,y              ; high operand byte selects P1 or P2 per slot
@body_next:
    iny
    inx
    dec row_counter
    bne @body_loop
@body_done:
    rts
    .res 3,$EA                    ; H10 saves 3 B; later labels stay fixed
draw_enemy_offscreen_layout_pad:
    .res 1,$EA                  ; preserve every following BROADSIDE integration ABI

.if ENEMY_REVIEW_HARNESS
.segment "STARFIELD"
erase_enemy:
    ldx #$00
@member:
    lda ENEMY_MEMBER_STATE,x
    beq @next
    stx ENEMY_TARGET_SLOT
    jsr erase_enemy_member
    ldx ENEMY_TARGET_SLOT
@next:
    inx
    cpx #RAIDER_PMG_SLOT_COUNT
    bne @member
    rts
.endif

.segment "CODE"
erase_enemy_member:
    .assert * = HEAVY_DEPARTURE_ERASE, lderror, "Heavy departure erase ABI moved"
    ldx ENEMY_TARGET_SLOT
    jsr enemy_member_screen_y
    lda ENEMY_TARGET_SLOT
    clc
    adc #>PLAYER1
    sta erase_enemy_rows_store+2
    ldx ENEMY_ARCHETYPE
    lda enemy_frame_heights,x
    tax
erase_enemy_rows:
    lda #$00
    ldy ENEMY_TARGET_Y
erase_enemy_rows_loop:
    cpy #GAMEPLAY_BOTTOM
    bcs erase_enemy_rows_done
erase_enemy_rows_store:
    sta PLAYER1,y
@erase_next:
    iny
    dex
    bne erase_enemy_rows_loop
erase_enemy_rows_done:
    rts

; Each prototype Raider owns an independent visible Y coordinate.
enemy_member_screen_y:
    lda ENEMY_Y,x
    sta ENEMY_TARGET_Y
    sec
    rts

; Load one Raider into the accepted single-machine pursuit scratch, execute the
; same 4/5-speed turn logic, then return every mutable field to that slot. The
; first 48 frames deliberately cross vertically: P1 descends while P2 climbs.
; Both then descend and release before the unchanged first-capital deadline.
update_enemy_slot_motion:
    ldx ENEMY_TARGET_SLOT
; The M3-H gate already holds X = ENEMY_TARGET_SLOT. A named entry skips only
; this redundant load; the original entry and every CODE byte stay unchanged.
update_enemy_slot_motion_loaded:
.assert update_enemy_slot_motion_loaded = update_enemy_slot_motion+3, error, "Raider loaded-X entry moved"
    lda ENEMY_X,x
    sta enemy_x
    lda ENEMY_VELOCITY_X,x
    sta enemy_velocity_x
    lda ENEMY_MOVE_ACCUMULATOR,x
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    jsr update_interceptor_soft_pursuit
    ldx ENEMY_TARGET_SLOT
    lda enemy_x
    sta ENEMY_X,x
    lda enemy_velocity_x
    sta ENEMY_VELOCITY_X,x
    lda INTERCEPTOR_MOVE_ACCUMULATOR
    sta ENEMY_MOVE_ACCUMULATOR,x

    ; Admission is a normal one-scanline descent from a wholly hidden Y. The
    ; unchanged 48-frame maneuver timer doubles as the cheap admission latch:
    ; after the crossing begins it is below 48, so P2 may climb below its old
    ; anchor without being mistaken for a new entry.
    lda ENEMY_MANEUVER_TIMER,x
    cmp #RAIDER_PMG_CROSS_FRAMES
    bcc @formation_motion
    lda ENEMY_Y,x
    cmp raider_pmg_entry_y,x
    bcs @accepted_motion
    inc ENEMY_Y,x
    rts
@accepted_motion:
    ; P1 reaches its old upper anchor first. Keep it there until P2 reaches
    ; the old lower anchor, then run the accepted crossing path unchanged.
    lda ENEMY_Y+1
    cmp #RAIDER_PMG_START_Y_1
    bcc @done
@formation_motion:
    lda ENEMY_MANEUVER_STATE,x
    bne @egress
    cpx #$00
    bne @cross_up
    inc ENEMY_Y,x
    jmp @cross_tick
@cross_up:
    dec ENEMY_Y,x
@cross_tick:
    dec ENEMY_MANEUVER_TIMER,x
    bne @done
    inc ENEMY_MANEUVER_STATE,x
    rts
@egress:
    inc ENEMY_Y,x
@done:
    rts

.segment "CODE"
; No release caller reaches this legacy single-Heavy random-X helper. Its old
; 21-byte footprint now absorbs 12 bytes of the bounded off-screen entry gate
; so every reviewed CODE entry which follows retains its established address.
reset_enemy_x:
    .res 9,$EA

.segment "STARFIELD"

raider_pmg_entry_y:
    .byte RAIDER_PMG_START_Y_0,RAIDER_PMG_START_Y_1

reset_enemy:
    lda #$00
    sta enemy_velocity_x
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    sta ENEMY_WEAPON_CURSOR
    ldx #RAIDER_PMG_LAST_SLOT
@member:
    lda #$00
    sta ENEMY_PENDING_DAMAGE,x
    sta ENEMY_PENDING_SOURCE,x
    sta ENEMY_MANEUVER_STATE,x
    lda #RAIDER_PMG_CROSS_FRAMES
    sta ENEMY_MANEUVER_TIMER,x
    dex
    bpl @member
    lda #RAIDER_PMG_START_X_0
    sta ENEMY_X
    lda #RAIDER_PMG_START_X_1
    sta ENEMY_X+1
    lda #RAIDER_PMG_SPAWN_Y
    sta ENEMY_Y
    sta ENEMY_Y+1
    lda #$01
    sta ENEMY_VELOCITY_X
    lda #$FF
    sta ENEMY_VELOCITY_X+1
    lda #$00
    sta ENEMY_MOVE_ACCUMULATOR
    sta ENEMY_BEHAVIOUR_PHASE
    lda #$02
    sta ENEMY_MOVE_ACCUMULATOR+1
    lda #12
    sta ENEMY_BEHAVIOUR_PHASE+1
    jsr HYBRID_ENEMY_SPAWN_RAIDERS
    jsr reset_enemy_fire_cooldown
    jmp draw_enemy

reset_enemy_fire_cooldown = reset_enemy_fire_cooldown_tail

.segment "BROADSIDE"
; Public lifecycle/tracing names are direct aliases; callers do not need a
; three-byte trampoline before the canonical implementations.
update_enemy_weapon = update_enemy_weapon_runtime
clear_interceptor_pulses = clear_interceptor_projectiles
.export update_enemy_weapon, clear_interceptor_pulses

; The logical coordinate is the first visible HPOS unit, not necessarily the
; PMG byte origin. Per-archetype insets and widths keep transparent padding
; non-colliding and prevent every animation phase from entering a hull band.
clamp_enemy_x:
    ldx ENEMY_ARCHETYPE
    lda enemy_x
    cmp #CORRIDOR_LEFT_HPOS
    bcs @right
    lda #CORRIDOR_LEFT_HPOS
    sta enemy_x
    lda #$00
    sta enemy_velocity_x
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    rts
@right:
    cmp enemy_logical_x_maxs,x
    bcc @done
    beq @done
    lda enemy_logical_x_maxs,x
    sta enemy_x
    lda #$00
    sta enemy_velocity_x
    sta INTERCEPTOR_MOVE_ACCUMULATOR
@done:
    rts

; The release Interceptor samples a PlayerFighter-centred target every eight PAL frames,
; retaining a small deterministic weave. Signed velocity is bounded to
; -1/0/+1 direction. Reversal passes through zero for one sample period. The
; fractional movement clock advances two HPOS on exactly four of five active
; frames, giving a maximum 8/10 = 4/5 of PlayerFighter lateral speed.
update_interceptor_soft_pursuit:
    ldx ENEMY_TARGET_SLOT
    lda frame_counter
    clc
    adc ENEMY_BEHAVIOUR_PHASE,x
    and #(INTERCEPTOR_TARGET_SAMPLE_INTERVAL-1)
    bne @move

    ; Signed target delta: PlayerFighter centre minus Interceptor centre, plus weave.
    lda frame_counter
    clc
    adc ENEMY_BEHAVIOUR_PHASE,x
    and #(INTERCEPTOR_WEAVE_PERIOD_FRAMES/2)
    beq @weave_left
    lda #INTERCEPTOR_WEAVE_AMPLITUDE
    bne @have_weave
@weave_left:
    lda #($100-INTERCEPTOR_WEAVE_AMPLITUDE)
@have_weave:
    clc
    adc player_x
    sec
    sbc enemy_x
    sbc #((ENEMY_RELEASE_VISIBLE_WIDTH-PLAYER_COLLISION_WIDTH)/2)
@classify:
    cmp #(INTERCEPTOR_TARGET_DEAD_ZONE+1)
    bcc @stop
    cmp #$80
    bcc @right
    cmp #($100-INTERCEPTOR_TARGET_DEAD_ZONE)
    bcs @stop
@left:
    lda enemy_velocity_x
    cmp #$01
    beq @stop
    lda #$FF
    bne @store
@right:
    lda enemy_velocity_x
    bmi @stop
    lda #$01
    bne @store
@stop:
    lda #$00
@store:
    sta enemy_velocity_x
@move:
    lda enemy_velocity_x
    bne @accumulate
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    rts
@accumulate:
    lda INTERCEPTOR_MOVE_ACCUMULATOR
    clc
    adc #INTERCEPTOR_SPEED_NUMERATOR
    cmp #INTERCEPTOR_SPEED_DENOMINATOR
    bcs @advance
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    rts
@advance:
    sbc #INTERCEPTOR_SPEED_DENOMINATOR
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    lda enemy_velocity_x
    bmi @move_left
    inc enemy_x
    inc enemy_x
    bne @clamp
@move_left:
    dec enemy_x
    dec enemy_x
@clamp:
    jmp clamp_enemy_x

.if ENEMY_REVIEW_HARNESS
update_enemy_animation:
    inc scanner_phase
    lda scanner_phase
    cmp #ENEMY_ANIMATION_CYCLE_FRAMES
    bcc @done
    lda #$00
    sta scanner_phase
@done:
    rts

; Carry clear selects one of the three implemented anchors. Invalid and future
; inventory IDs are rejected without touching the live renderer state.
set_enemy_archetype:
    cmp #ENEMY_IMPLEMENTED_COUNT
    bcs @invalid
    cmp ENEMY_ARCHETYPE
    beq @valid
    sta ENEMY_ARCHETYPE
    lda #$00
    sta scanner_phase
@valid:
    clc
    rts
@invalid:
    sec
    rts

; Compile-time-only deterministic review cycle. Normal release assembly omits
; this routine and always spawns ENEMY_RELEASE_ARCHETYPE through init_state.
update_enemy_review_harness:
    jsr erase_enemy
    lda #$78
    sta enemy_y
    lda frame_counter
    cmp #80
    bcc @interceptor
    cmp #160
    bcc @talon
    cmp #240
    bcc @bomber
    and #$03                    ; rapid, safely erased type changes
    cmp #ENEMY_IMPLEMENTED_COUNT
    bcc @select
@interceptor:
    lda #ENEMY_ARCHETYPE_INTERCEPTOR
    jmp @select
@talon:
    lda #ENEMY_ARCHETYPE_TALON
    bne @select
@bomber:
    lda #ENEMY_ARCHETYPE_SCYTHE_BOMBER
@select:
    jsr set_enemy_archetype
    jsr update_enemy_animation
    lda frame_counter
    and #$30
    cmp #$10
    beq @left
    cmp #$20
    beq @right
    ldx ENEMY_ARCHETYPE
    lda #CORRIDOR_LEFT_HPOS
    clc
    adc enemy_logical_x_maxs,x
    lsr
    jmp @position
@left:
    ldx ENEMY_ARCHETYPE
    lda #CORRIDOR_LEFT_HPOS
    bne @position
@right:
    ldx ENEMY_ARCHETYPE
    lda enemy_logical_x_maxs,x
@position:
    sta enemy_x
    jmp draw_enemy
.endif

.segment "STARFIELD"

; -----------------------------------------------------------------------------
; Collision and score

.segment "STARFIELD"

handle_collisions:
    lda #$00
    ldx #RAIDER_PMG_LAST_SLOT
@clear_enemy_damage:
    sta ENEMY_PENDING_DAMAGE,x
    lda #DAMAGE_CLEANUP
    sta ENEMY_PENDING_SOURCE,x
    lda #$00
    dex
    bpl @clear_enemy_damage

    jsr update_fighter_projectiles
profile_after_fighter_projectile_update = *

handle_collisions_player_collision = *
    jsr player_contacts_enemy   ; logical collision remains active while blinking
    beq handle_collisions_heavy_projectiles
    lda #$01
    ldy #DAMAGE_PLAYER_CONTACT
    jsr queue_enemy_damage
    lda #PLAYER_HEALTH_UNITS
    jsr apply_player_damage

handle_collisions_heavy_projectiles = *
profile_after_player_enemy_collision = *
    jsr CAPITAL_VECTOR_UPDATE
profile_after_broadside_update = *
    jsr resolve_enemy_damage
profile_after_enemy_damage_resolution = *
handle_collisions_clear_latches = *
    lda #$00
    sta HITCLR
    rts

.export profile_after_fighter_projectile_update
.export profile_after_player_enemy_collision, profile_after_broadside_update
.export profile_after_enemy_damage_resolution

.segment "BROADSIDE"

; A carries a bounded damage amount and Y an explicit credit source. Multiple
; hits in one PAL frame accumulate damage but retain the highest score-credit
; priority (the lowest source value). Destruction is resolved exactly once.
queue_enemy_damage:
    sta BROAD_WORK_VALUE
    txa
    pha
    ldx ENEMY_TARGET_SLOT
    lda ENEMY_MEMBER_STATE,x
    cmp #ENEMY_ACTIVE_STATE
    bne @done
    lda BROAD_WORK_VALUE
    clc
    adc ENEMY_PENDING_DAMAGE,x
    ; Physical pools cap a frame far below 255 damage units, so wrapping is
    ; impossible and a saturation branch would only consume resident bytes.
    sta ENEMY_PENDING_DAMAGE,x
    tya
    cmp ENEMY_PENDING_SOURCE,x
    bcs @done
    sta ENEMY_PENDING_SOURCE,x
@done:
    pla
    tax
    rts

.segment "STARFIELD"

resolve_enemy_damage:
    ldx #$00
@member:
    lda ENEMY_PENDING_DAMAGE,x
    beq @next
    stx ENEMY_TARGET_SLOT
    jsr HYBRID_ENEMY_APPLY_PENDING_DAMAGE
    beq @restore_next            ; includes nonlethal and already-dead members
    ldx ENEMY_TARGET_SLOT
    lda ENEMY_PENDING_SOURCE,x
    pha
    jsr erase_enemy_member
    lda ENEMY_ACTIVE
    cmp #ENEMY_EXPLODING_STATE
    bne @damage_feedback
    lda #$00
    sta enemy_velocity_x
    jsr reset_enemy_fire_cooldown
@damage_feedback:
    lda #$00
    sta HITCLR
    jsr spawn_interceptor_breakup_effects
    pla
    cmp #(DAMAGE_CAPITAL_HOSTILE+1)
    bcs @no_score
    pha
    jsr add_archetype_score
    pla
    cmp #DAMAGE_PLAYER_PROJECTILE
    bne @no_score
    lda ENTITY_STATE+WEAPON_PICKUP_SLOT
    bne @no_score
    jsr weapon_pickup_record_qualified_kill
@no_score:
    jsr play_hit_sound
@restore_next:
    ldx ENEMY_TARGET_SLOT
@next:
    inx
    cpx #RAIDER_PMG_SLOT_COUNT
    bne @member
@done:
    rts

; The score is descriptor data, not a Interceptor collision constant. A is the
; already-arbitrated lethal source; all score-awarding sources share this path.
add_archetype_score = add_archetype_score_tail

.segment "STARFIELD"

; M4-B: placement and the initials editor moved to the checked campaign
; overlay, loaded before any game can end. The old entry places a final score
; there; the freed bytes draw the letters, so STARFIELD keeps its size.
INSERT_TOP_SCORE_BYTES = 48
insert_top_score:
    jmp CAMPAIGN_RANK_ENTRY

; TOP SCORES row X: the record's three letters into cells 5-7. An empty
; record keeps the template's blanks, even before the overlay is loaded.
draw_top_score_initials:
    lda TOP_SCORE_TABLE_LO,x
    ora TOP_SCORE_TABLE_HI,x
    ora TOP_SCORE_TABLE_TOP,x
    beq @empty
    ldy #5                          ; VS65-145: cells 5-7, one blank after the rank
    lda CAMPAIGN_NAMES,x
    sta (dst_ptr),y
    iny
    lda CAMPAIGN_NAMES+TOP_SCORE_RECORD_COUNT,x
    sta (dst_ptr),y
    iny
    lda CAMPAIGN_NAMES+2*TOP_SCORE_RECORD_COUNT,x
    sta (dst_ptr),y
@empty:
    rts
    .res INSERT_TOP_SCORE_BYTES - (* - insert_top_score), $00

.segment "BROADSIDE"

; Right-align the five live digits in each Game Over row.
.assert >GAME_OVER_SCORE_DIGITS = >GAME_OVER_TOP_DIGITS, error, "Game Over score fields must share one page"
draw_game_over_scores:
    lda #<GAME_OVER_SCORE_DIGITS
    sta dst_ptr
    lda #>GAME_OVER_SCORE_DIGITS
    sta dst_ptr+1
    ldy #$00
    lda score_bcd_top
    jsr draw_top_score_digit
    lda score_bcd_hi
    jsr draw_top_score_bcd_byte
    lda score_bcd_lo
    jsr draw_top_score_bcd_byte
    jsr color_game_over_digits

    lda #<GAME_OVER_TOP_DIGITS
    sta dst_ptr
    ldx #0
    ldy #$00
    jsr draw_ranked_score
color_game_over_digits:
    ldy #$00
@color:
    lda (dst_ptr),y
    ora #ANTIC67_COLOR_PF1
    sta (dst_ptr),y
    iny
    cpy #$05
    bne @color
    rts

; X = rank index, Y = output column. Used by TOP SCORES and Game Over.
draw_ranked_score:
    lda TOP_SCORE_TABLE_TOP,x
    jsr draw_top_score_digit
    lda TOP_SCORE_TABLE_HI,x
    jsr draw_top_score_bcd_byte
    lda TOP_SCORE_TABLE_LO,x
    jmp draw_top_score_bcd_byte

draw_top_score_bcd_byte:
    pha
    lsr
    lsr
    lsr
    lsr
    jsr draw_top_score_digit
    pla
    and #$0F
draw_top_score_digit:
    clc
    adc #CH_FRONT_ZERO
    sta (dst_ptr),y
    iny
    rts
    .res 89 - (* - draw_game_over_scores), $EA ; retain subsequent BROADSIDE ABIs

.segment "BROADSIDE"

player_contacts_enemy:
    lda ENEMY_ACTIVE
    cmp #ENEMY_ACTIVE_STATE
    bne @miss
    ldx #$00
@member:
    lda ENEMY_MEMBER_STATE,x
    cmp #ENEMY_ACTIVE_STATE
    bne @next
    stx ENEMY_TARGET_SLOT
    jsr enemy_member_screen_y
    bcc @next
    sta ENEMY_TARGET_Y
    ldx ENEMY_ARCHETYPE
    lda player_x
    ldy ENEMY_TARGET_SLOT
    sec
    sbc ENEMY_X,y
    ldx ENEMY_ARCHETYPE
    cmp enemy_visible_widths,x
    bcc @horizontal_overlap
    cmp #(256-(PLAYER_COLLISION_WIDTH-1))
    bcc @member_miss
@horizontal_overlap:
    lda player_y
    sec
    sbc ENEMY_TARGET_Y
    cmp enemy_frame_heights,x
    bcc @hit
    cmp #(256-PLAYER_COLLISION_LAST_ROW)
    bcc @member_miss
@hit:
    lda #$01
    rts
@member_miss:
    ldx ENEMY_TARGET_SLOT
@next:
    inx
    cpx #RAIDER_PMG_SLOT_COUNT
    bne @member
@miss:
    lda #$00
    rts

.segment "STARFIELD"

; M6 stage 1b (journal §BL 2): the score's five digits at the HUD's right end.
update_score_display:
    lda score_bcd_top
    ora #CH_ZERO
    sta SCREEN+35

    lda score_bcd_hi
    lsr
    lsr
    lsr
    lsr
    ora #CH_ZERO
    sta SCREEN+36

    lda score_bcd_hi
    and #$0F
    ora #CH_ZERO
    sta SCREEN+37

    lda score_bcd_lo
    lsr
    lsr
    lsr
    lsr
    ora #CH_ZERO
    sta SCREEN+38

    lda score_bcd_lo
    and #$0F
    ora #CH_ZERO
    sta SCREEN+39
    rts

; -----------------------------------------------------------------------------
; Starfield. This separately relocated block occupies the otherwise unused
; gap between projectile state and BROADSIDE; neither constrained block grows.

.segment "STARFIELD"

update_starfield:
    lda PLAYFIELD_PREBUILD_PENDING
    beq :+
    jsr prebuild_next_playfield_display_list
:
    lda #$00
    sta PLAYFIELD_RING_FLAGS
    sta PLAYFIELD_PREBUILD_PENDING
    lda STAR_NEAR_RING_ADVANCED
    and #$02                    ; retain this frame's near coarse-row event
    sta STAR_NEAR_RING_ADVANCED
    ; Keep the owner-approved fighter world rates unchanged. During a capital
    ; traversal both the background ring and hull consume the restored capital
    ; numerator, so geometry remains phase-aligned without touching the PAL
    ; gameplay token or adding ad-hoc frame skips. The common working
    ; denominator is 40; the pre-tuning 8/9/10 over 20 is doubled exactly.
l2_rate_selection_start:
    lda L2_SCROLL_RATE
    jmp @rate_ready
    .res 19-(*-l2_rate_selection_start),$EA
@rate_ready:
    pha
    clc
    adc scroll_accumulator
    cmp #HULL_SCROLL_RATE_DENOMINATOR
    bcs @world_scroll
    sta scroll_accumulator
    jmp @hull_rate
@world_scroll:
    sbc #HULL_SCROLL_RATE_DENOMINATOR
    sta scroll_accumulator
    jsr advance_starfield_layers
@hull_rate:
    pla
    clc
    adc HULL_SCROLL_ACCUMULATOR
    cmp #HULL_SCROLL_RATE_DENOMINATOR
    bcs @hull_scroll
    sta HULL_SCROLL_ACCUMULATOR
    ; Preserve the legacy accumulator postcondition; both comparison outcomes
    ; returned through this same bounded no-hull path.
    jsr CAPITAL_VECTOR_PREPARE_ROW
    lda scroll_accumulator
    rts
@hull_scroll:
    sbc #HULL_SCROLL_RATE_DENOMINATOR
    sta HULL_SCROLL_ACCUMULATOR
    jsr CAPITAL_VECTOR_SCROLL_HULL
    lsr PLAYFIELD_RING_FLAGS
    rts

; Preserve every following STARFIELD entry point used by other relocated
; segments. These bytes replace the removed duplicate-return dispatch and are
; unreachable after update_starfield returns.
starfield_layout_d2_cadence_pad:

; One authoritative world event rotates the physical background exactly once.
; Bit zero records that mapping change for the sparse white cache; bit one was
; set earlier only if the 1-pixel near motion crossed a character boundary.
; Plan-light-multiplicity.md §4.6, owner 2026-09-21. This is the one place the
; ring rotate is decided and it is reached exactly once per rotate, so the
; marker the Light class reads is published at the head of it: 7 cycles on a
; rotate frame and 0 on every other. ENTITY_FRAME_EVENTS below cannot serve
; that purpose - entity_effects_update lsrs it and light_update calls that
; first, so the bit is gone before the Light tick asks.
advance_starfield_layers:
    lda frame_counter
    sta LIGHT_ROTATE_FRAME
    lda #ENTITY_EVENT_WORLD_ROW_ADVANCED
    sta ENTITY_FRAME_EVENTS
    lda STAR_NEAR_RING_ADVANCED
    ora #$01
    sta STAR_NEAR_RING_ADVANCED
    jsr integration_director_world_row
    jmp scroll_world_columns

; A ring step is selected from the same sector-local numerator as the hull,
; so the two mappings remain coincident at the restored pre-tuning cadence. Keep
; logical row zero at the fixed divider LMS, rotate the 27 rows below it, copy
; the prior divider into logical row one, then regenerate logical row zero.
; Hull generation follows; hull-only events retain their side-band copy path.
scroll_world_columns:
    ; Remove character transients before the fixed divider becomes a ring-copy
    ; source. The hull path observes PLAYFIELD_RING_FLAGS and therefore never
    ; performs this reverse restore twice in the same scroll event.
    jsr CAPITAL_VECTOR_RESTORE_MUZZLES
    lda #$01
    sta PLAYFIELD_RING_FLAGS
    jsr rotate_playfield_rows
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_COMPLETE
    bne :+
    jsr entity_complete_scroll_tick
:

    lda #$00
    jsr set_gameplay_row_ptr
    jsr generate_starfield_row
    ldy #CORRIDOR_CENTRAL_FIRST
    lda (dst_ptr),y
    sta CORRIDOR_BOUNDARY_LEFT
    sta MUZZLE_BACKING
    ldy #(CORRIDOR_CENTRAL_END-1)
    lda (dst_ptr),y
    sta CORRIDOR_BOUNDARY_RIGHT
    sta MUZZLE_BACKING+1
    rts

    ; Retain every following cross-segment entry point while removing the
    ; former 17-byte full boundary-table shift from the executed world path.
world_boundary_shift_compat_pad:

; Both runtime display lists keep HUD=$4000 and divider=$4028 immutable. Only
; the 27 ring LMS addresses between them differ after a rotation (M6 stage 1b:
; the HUD's instruction follows the ring). The inactive list is
; prepared in the guaranteed light frame following a common event; changing
; DLISTL here remains the sole publication point.
init_playfield_display_lists:
    ldx #$00
    lda #<PLAYFIELD_DLIST_A
    sta PLAYFIELD_ACTIVE_DLIST_LO
    jsr build_playfield_display_list
    lda #<PLAYFIELD_DLIST_B
    sta PLAYFIELD_NEXT_DLIST_LO
    jmp prebuild_next_playfield_display_list

.segment "A2_KERNEL"

prebuild_next_playfield_display_list:
    ldx #(PLAYFIELD_RING_ROWS-1)
    lda PLAYFIELD_NEXT_DLIST_LO
    jmp build_playfield_display_list

; Build either the current order (X=0) or the next right-rotated order (X=21).
; A is the page-local list address. Both lists reside on page $7F, allowing the
; active playfield continuation to be selected by the first gameplay DLI.
build_playfield_display_list:
    sta dst_ptr
    lda #>PLAYFIELD_DLIST_A
    sta dst_ptr+1
    lda #$E0                    ; the shared header: 7 blank lines after the JMP's line 8,
    sta PLAYFIELD_DLIST_HEADER  ; the first DLI on line 15
    ldy #$00
    lda #$44
    sta (dst_ptr),y
    iny
    lda #<GAMEPLAY_DIVIDER_SCREEN
    sta (dst_ptr),y
    iny
    lda #>GAMEPLAY_DIVIDER_SCREEN
    sta (dst_ptr),y
    iny
@lms:
    lda #$44
    cpy #(PLAYFIELD_DLIST_RING_OFFSET+(PLAYFIELD_RING_ROWS-1)*3)
    bne :+
    lda #$C4
:
    sta (dst_ptr),y
    iny
    lda PLAYFIELD_ROW_LO,x
    sta (dst_ptr),y
    iny
    lda PLAYFIELD_ROW_HI,x
    sta (dst_ptr),y
    iny
    inx
    cpx #PLAYFIELD_RING_ROWS
    bcc :+
    ldx #$00
:
    cpy #(PLAYFIELD_DLIST_BYTES-6)
    bne @lms
    lda #$42                    ; the HUD's line, 239-246 since VS65-8 S, after the ring's DLI
    sta (dst_ptr),y
    iny
    lda #<SCREEN
    sta (dst_ptr),y
    iny
    lda #>SCREEN
    sta (dst_ptr),y
    iny
    lda #$01                    ; JMP, not JVB: since VS65-8 S it is line 247, a blank line
    sta (dst_ptr),y
    iny
    lda #<PLAYFIELD_DLIST_HEADER
    sta (dst_ptr),y
    iny
    lda #>PLAYFIELD_DLIST_HEADER
    sta (dst_ptr),y
    rts

.segment "STARFIELD"

rotate_playfield_rows:
    ; Preserve exact visual scroll order while the divider LMS stays fixed:
    ; copy its prior contents into the physical row recycled from the bottom.
    ldx #(PLAYFIELD_RING_ROWS-1)
    lda PLAYFIELD_ROW_LO,x
    sta dst_ptr
    lda PLAYFIELD_ROW_HI,x
    sta dst_ptr+1
    ldy #39
@copy_divider:
    lda GAMEPLAY_DIVIDER_SCREEN,y
    sta (dst_ptr),y
    dey
    bpl @copy_divider
    ; Projectile publication is intentionally later in the OPEN frame. If a
    ; retiring PairShot still covers the fixed divider, the raw row copy above
    ; would otherwise clone its foreground glyph into the recycled ring row.
    ; Unwind only those cloned cells, in the same reverse slot order as the
    ; normal erase, while leaving the real divider ownership untouched.
    jsr restore_recycled_row_projectile_underlay
    jsr restore_recycled_row_near_and_debris
    ldx #(PLAYFIELD_RING_ROWS-1)

rotate_playfield_table_shift:
@row:
    lda PLAYFIELD_ROW_LO-1,x
    sta PLAYFIELD_ROW_LO,x
    lda PLAYFIELD_ROW_HI-1,x
    sta PLAYFIELD_ROW_HI,x
    dex
    bne @row
    lda dst_ptr
    sta PLAYFIELD_ROW_LO
    lda dst_ptr+1
    sta PLAYFIELD_ROW_HI
rotate_playfield_table_shift_end:

    lda PLAYFIELD_ACTIVE_DLIST_LO
    pha
    lda PLAYFIELD_NEXT_DLIST_LO
    sta PLAYFIELD_ACTIVE_DLIST_LO
    pla
    sta PLAYFIELD_NEXT_DLIST_LO
    inc PLAYFIELD_PREBUILD_PENDING
    rts

; Reset the white-only sparse overlay before initial publication.
init_starfield_state:
    lda #$00
    sta STAR_NEAR_FINE_PHASE
    sta STAR_NEAR_RING_ADVANCED
    sta PHYSICAL_PAL_FRAME_ID
    sta GAMEPLAY_PAL_FRAME_CONSUMED
    ldx #(STAR_NEAR_CAPACITY-1)
@near:
    lda near_star_initial_rows,x
    sta STAR_NEAR_ROW,x
    lda near_star_initial_columns,x
    sta STAR_NEAR_COLUMN,x
    lda #$00
    sta STAR_NEAR_SCREEN_HI,x
    dex
    bpl @near
    rts

build_star_glyphs:
    ldx #$00
@byte:
    lda star_glyph_bytes,x
    sta CHARSET+STAR_NEAR_FIRST*8,x
    inx
    cpx #((STAR_NEAR_END-STAR_NEAR_FIRST)*8)
    bne @byte
    rts

.segment "STARFIELD"
near_star_initial_rows:
    EMIT_NEAR_STAR_INITIAL_ROWS
near_star_initial_columns:
    EMIT_NEAR_STAR_INITIAL_COLUMNS
.segment "CODE"
entity_effects_erase_with_white_starfield:
    ; Advance the logical star state at 50 Hz. Sparse near remains resident
    ; until the following post-playfield window; erasing it here would remove
    ; the just-published glyph before ANTIC can fetch the next raster.
    jsr update_white_starfield_phase
    jmp entity_effects_erase

.segment "STARFIELD"
update_white_starfield_phase:
    ; Four small points move at the installed level step per PAL gameplay tick.
    ; Their state is sector-independent: capital geometry only occludes visual
    ; publication, so entry/exit cannot freeze, reset, or delay the layer.
    lda #$00
    sta STAR_NEAR_RING_ADVANCED
    lda STAR_NEAR_FINE_PHASE
    clc
near_star_step_load = *
    adc #STAR_NEAR_FINE_STEP
    cmp #STAR_FINE_SCANLINES
    bcc @fine_only
    sbc #STAR_FINE_SCANLINES
    sta STAR_NEAR_FINE_PHASE
    lda #$02
    sta STAR_NEAR_RING_ADVANCED
    ldx #(STAR_NEAR_CAPACITY-1)
@advance_row:
    inc STAR_NEAR_ROW,x
    lda STAR_NEAR_ROW,x
    cmp #GAMEPLAY_SCREEN_ROWS
    bcc :+
    lda #$00
    sta STAR_NEAR_ROW,x
:
    dex
    bpl @advance_row
    rts
@fine_only:
    sta STAR_NEAR_FINE_PHASE
    rts

.segment "A2_KERNEL"
; Capital no longer invalidates the four white-star address caches. Preserve
; the reviewed A2 entry-point ABI with inert bytes instead of retaining the
; obsolete freeze/invalidate routine as callable production code. M6 stage 1b
; took 5 of its 11 bytes: build_playfield_display_list, right before it, now
; also writes the HUD's instruction after the ring.
continuous_white_star_a2_layout_pad:
    .res 6, $EA

.segment "STARFIELD"
publish_player_thrust:
    sta HPOSP0
    ldx player_y
    ; VS65-246 (owner order 2026-12-10, critic VS65-237 G5): on the lowest row
    ; the exhaust (the ship's row 15) is the HUD's blank first scanline, right
    ; over the text - it is cut there, so one dark line always separates the
    ; ship from the HUD. The hull and its hit box are unchanged. +6 B, 7 cycles.
    lda #$00
    cpx #PLAYER_Y_MAX
    bcs @write
    lda stick_value
    lsr                         ; carry: UP released, bit 0: DOWN released
    and #$01
    beq @write                  ; braking cuts the exhaust
    lda frame_counter
    and #$02
    beq @write
    ; The prior row's twin nozzle bits are zero while the hull is hidden.
    lda PLAYER0+PLAYER_H-2,x
    beq @write
    bcs @write                  ; idle: narrow exhaust
    lda #%01100110              ; thrust: two wider tips
@write:
    sta PLAYER0+PLAYER_H-1,x
    rts

; Reverse the four sparse white overlays before ring reuse. The cached address
; is the exact physical OLD cell from the prior render, independent of a later
; logical-ring rotation. Near was published only into CH_SPACE after every
; higher layer, so a foreground glyph means this erase must leave it untouched.
erase_dynamic_near_star_overlays:
    ldx #(STAR_NEAR_CAPACITY-1)
    ldy #$00
@slot:
    lda STAR_NEAR_SCREEN_HI,x
    sta dst_ptr+1
    lda STAR_NEAR_SCREEN_LO,x
    sta dst_ptr
    lda (dst_ptr),y
    cmp #STAR_NEAR_POINT
    bne @next
    lda #CH_SPACE
    sta (dst_ptr),y
@next:
    dex
    bpl @slot
    rts

; After OLD cells are gone, move the one shared white pixel to the fine-Y
; phase selected by simulation. All four records use this glyph, so the cost
; is constant and no screen-cell address is resolved here.
publish_dynamic_near_star_phase:
    ldx STAR_NEAR_FINE_PHASE
    txa
    sec
near_star_clear_step_load = *
    sbc #STAR_NEAR_FINE_STEP
    and #(STAR_FINE_SCANLINES-1)
    tay
    lda #$00
    sta CHARSET+STAR_NEAR_POINT*8,y
.export near_star_step_load, near_star_clear_step_load
; Roadmap 4.6 step 5 (docs/plans/director-4.6.md §8.3): the sky. The star's
; pixel value is this immediate, patched at sector entry by the Director's
; _asm_publish_star_pixel - $10 white, $20 allied steel, $30 yellow. A label
; and an assert, no byte: STARFIELD is in the initial block. Named the way
; gameplay_dli_allied_colpf1_load is: the instruction, operand at +1.
near_star_pixel_load = *
    lda #$10
    sta CHARSET+STAR_NEAR_POINT*8,x
    rts
.export near_star_pixel_load
.assert near_star_pixel_load+1 = NEAR_STAR_PIXEL_OPERAND, lderror, "the near-star pixel operand moved: set NEAR_STAR_PIXEL_OPERAND in src/hybrid/c-asm-abi.s to its new address"

; Publish four small white points after the ring and all higher character
; layers have reached their new mapping. Only CH_SPACE is claimable, so the
; late physical write still implements the intended lowest dynamic priority.
.segment "STARFIELD"
render_dynamic_near_star_overlays:
    ldx #$00
@slot:
    ; Cached addresses change only when the shared fine phase crosses a row,
    ; the physical ring rotates, or both. Coarse+ring cancel; coarse-only moves
    ; +40 and ring-only moves -40. Divider crossings use the row table.
    lda STAR_NEAR_SCREEN_HI,x
    beq @resolve
    lda STAR_NEAR_ROW,x
    cmp #$02
    bcc @resolve
    lda STAR_NEAR_RING_ADVANCED
    bne :+
    jmp @cached_ready
:
    cmp #$03
    bne :+
    jmp @cached_ready
:
    cmp #$01
    beq @retreat_cached
    lda STAR_NEAR_SCREEN_HI,x
    cmp #>GAMEPLAY_RING_SCREEN_END
    bne @advance_cached
    lda STAR_NEAR_SCREEN_LO,x
    cmp #<(GAMEPLAY_RING_SCREEN_END-GAMEPLAY_SCREEN_COLUMNS)
    bcs @wrap_cached
@advance_cached:
    clc
    lda STAR_NEAR_SCREEN_LO,x
    adc #GAMEPLAY_SCREEN_COLUMNS
    sta STAR_NEAR_SCREEN_LO,x
    lda STAR_NEAR_SCREEN_HI,x
    adc #$00
    sta STAR_NEAR_SCREEN_HI,x
    bne @cached_ready
@retreat_cached:
    sec
    lda STAR_NEAR_SCREEN_LO,x
    sbc #GAMEPLAY_SCREEN_COLUMNS
    sta STAR_NEAR_SCREEN_LO,x
    lda STAR_NEAR_SCREEN_HI,x
    sbc #$00
    sta STAR_NEAR_SCREEN_HI,x
    cmp #>GAMEPLAY_RING_SCREEN
    bne @cached_ready
    lda STAR_NEAR_SCREEN_LO,x
    cmp #<GAMEPLAY_RING_SCREEN
    bcs @cached_ready
    clc
    adc #<(GAMEPLAY_RING_SCREEN_END-GAMEPLAY_RING_SCREEN)
    sta STAR_NEAR_SCREEN_LO,x
    lda #>GAMEPLAY_RING_SCREEN_END
    sta STAR_NEAR_SCREEN_HI,x
    bne @cached_ready
@wrap_cached:
    clc
    lda #<GAMEPLAY_RING_SCREEN
    adc STAR_NEAR_COLUMN,x
    sta STAR_NEAR_SCREEN_LO,x
    lda #>GAMEPLAY_RING_SCREEN
    sta STAR_NEAR_SCREEN_HI,x
    bne @cached_ready
@resolve:
    lda STAR_NEAR_ROW,x
    tay
    beq @divider
    dey
    lda PLAYFIELD_ROW_LO,y
    sta dst_ptr
    lda PLAYFIELD_ROW_HI,y
    bne @row_ready
@divider:
    lda #<GAMEPLAY_DIVIDER_SCREEN
    sta dst_ptr
    lda #>GAMEPLAY_DIVIDER_SCREEN
@row_ready:
    sta dst_ptr+1
    clc
    lda dst_ptr
    adc STAR_NEAR_COLUMN,x
    sta STAR_NEAR_SCREEN_LO,x
    bcc :+
    inc dst_ptr+1
:
    lda dst_ptr+1
    sta STAR_NEAR_SCREEN_HI,x
@cached_ready:
    lda STAR_NEAR_SCREEN_LO,x
    sta dst_ptr
    lda STAR_NEAR_SCREEN_HI,x
    sta dst_ptr+1
    ldy #$00
    lda (dst_ptr),y
    bne @next
    lda #STAR_NEAR_POINT
    sta (dst_ptr),y
@next:
    inx
    cpx #STAR_NEAR_CAPACITY
    beq @done
    jmp @slot
@done:
    rts

; Capital shells are a higher character layer and may capture a transient
; white point while crossing open space. Such a point has no persistent
; backing ownership; restoring it after the star moves would create an orphan
; that scrolls with the ring. Keep the sanitizer A-only so both shell cells can
; use it without disturbing the slot/index registers.
sanitize_dynamic_near_backing:
    cmp #STAR_NEAR_POINT
    bne :+
    lda #CH_SPACE
:
    rts

.segment "STARFIELD"
star_glyph_bytes:
    EMIT_STAR_GLYPHS

.assert * - star_glyph_bytes = (STAR_NEAR_END-STAR_NEAR_FIRST)*8, error, "star glyph byte count changed"

; -----------------------------------------------------------------------------
; Menu music player, score format v2 (docs/plan-music-v2.md §1.1). The menu
; owns all four POKEY voices; gameplay music is a separate player in the level
; image and channels 3-4 are SFX-only there.
;
; Unlike v1 this is a per-frame renderer, not a per-row one. A row supplies
; tokens; every frame afterwards advances each voice's envelope, arpeggio or
; drum macro and republishes AUDF/AUDC. The rules it implements are the
; reference renderer's, and they are pinned independently by
; scripts/music-oracle.mjs: a new token resets the macro cursors, HOLD keeps
; advancing them, REST silences the voice and forgets it, a zero volume
; publishes AUDC $00 rather than base|0, and AUDF is not written while a
; channel is silent.
;
; There is no fence in the frontend: the tick runs right after wait_frame,
; about ten scanlines of CPU before the input poll and far above the footer
; DLI. Its cost is recorded in docs/STATUS.md, not gated.

music_player_start:
music_init:
    jmp music_stop

.segment "MENU_CODE"
music_start_menu:
    jsr music_stop
    lda sound_enabled
    beq @done
    lda #MUSIC_VOICE_OFF
    ldx #MUSIC_CHANNELS-1
@silence_voice:
    sta MUSIC_VOICE_BASE,x
    dex
    bpl @silence_voice
    lda #$01
    sta MUSIC_ACTIVE
    sta MUSIC_ROW_TIMER          ; emit row zero on the next PAL frontend frame
    jsr music_load_bar
@done:
    rts

.segment "STARFIELD"
c1_free_music_start_menu:
    .res 29-6, $00                  ; VS65-246: 6 B to publish_player_thrust's exhaust cut
c1_free_music_start_menu_end:
music_stop:
    lda #$00
    ldx #(MUSIC_TRANSIENT_STATE_END-MUSIC_ACTIVE)-1
@clear_state:
    sta MUSIC_ACTIVE,x
    dex
    bpl @clear_state
    jmp silence_audio

; Called exactly once per frontend PAL frame while STATE_MAIN_MENU is active.
; Every frame publishes four voices; one frame in MUSIC_FRAMES_PER_ROW also
; applies a score row and, every MUSIC_PATTERN_ROWS rows, loads the next bar.
.segment "MENU_CODE"
music_tick:
    lda MUSIC_ACTIVE
    bne @live
    rts
@live:
    dec MUSIC_ROW_TIMER
    bne music_publish_voices
    lda #MUSIC_FRAMES_PER_ROW
    sta MUSIC_ROW_TIMER
    jsr music_render_row
    inc MUSIC_PATTERN_ROW
    lda MUSIC_PATTERN_ROW
    cmp #MUSIC_PATTERN_ROWS
    bcc music_publish_voices
    lda #$00
    sta MUSIC_PATTERN_ROW
    inc MUSIC_SEQUENCE_INDEX
    lda MUSIC_SEQUENCE_INDEX
    cmp #MUSIC_SEQUENCE_LENGTH
    bcc :+
    lda #$00
    sta MUSIC_SEQUENCE_INDEX
:
    jsr music_load_bar
music_publish_voices:
    ldx #MUSIC_CHANNELS-1
@voice:
    jsr music_voice_frame
    dex
    bpl @voice
    rts

; The four column pointers for the current bar. The sequence table holds one
; column id per channel per bar, in channel order.
music_load_bar:
    lda MUSIC_SEQUENCE_INDEX
    asl
    asl
    tay
    ldx #$00
@each:
    lda music_sequence,y
    sty MUSIC_VOICE_SCRATCH
    tay
    lda music_column_lo,y
    sta MUSIC_VOICE_COLUMN,x
    lda music_column_hi,y
    sta MUSIC_VOICE_COLUMN+1,x
    ldy MUSIC_VOICE_SCRATCH
    iny
    inx
    inx
    cpx #MUSIC_CHANNELS*2
    bne @each
    rts

; One score row. The four (zp),y reads are unrolled because the pointer pair
; is part of the instruction; the row index is reloaded because applying a
; token clobbers Y.
music_render_row:
    ldy MUSIC_PATTERN_ROW
    lda (MUSIC_VOICE_COLUMN+0),y
    ldx #$00
    jsr music_apply_token
    ldy MUSIC_PATTERN_ROW
    lda (MUSIC_VOICE_COLUMN+2),y
    ldx #$01
    jsr music_apply_token
    ldy MUSIC_PATTERN_ROW
    lda (MUSIC_VOICE_COLUMN+4),y
    ldx #$02
    jsr music_apply_token
    ldy MUSIC_PATTERN_ROW
    lda (MUSIC_VOICE_COLUMN+6),y
    ldx #$03
    ; fall through to the last apply

; A is the row token, X the channel. MUSIC_TOKEN_HOLD keeps the voice and its
; cursors, MUSIC_TOKEN_REST silences it, and anything else is
; select(2 bits) << 6 | (pitch index + MUSIC_TOKEN_PITCH_BIAS). The bias is
; what keeps a drum token with select 0 from reading as HOLD.
music_apply_token:
    cmp #MUSIC_TOKEN_HOLD
    beq @done
    cmp #MUSIC_TOKEN_REST
    bne @note
    lda #MUSIC_VOICE_OFF
    sta MUSIC_VOICE_BASE,x
    rts
@note:
    pha
    and #$3F
    sec
    sbc #MUSIC_TOKEN_PITCH_BIAS
    sta MUSIC_VOICE_PITCH,x
    pla
    lsr
    lsr
    lsr
    lsr
    lsr
    lsr                          ; the two select bits
    clc
    adc music_channel_base,x
    tay
    lda music_instrument_audc,y
    sta MUSIC_VOICE_BASE,x
    lda music_instrument_macro,y
    sta MUSIC_VOICE_ENVELOPE,x
    lda music_instrument_arp,y
    sta MUSIC_VOICE_ARP,x
    sta MUSIC_VOICE_ARP_START,x
@done:
    rts

music_voice_silent:
    txa
    asl
    tay
    lda #$00
    sta AUDC1,y                  ; AUDF is don't-care while a channel is silent
    rts

music_voice_publish:
    txa
    asl
    tay
    lda MUSIC_VOICE_SCRATCH+1
    sta AUDF1,y
    lda MUSIC_VOICE_SCRATCH
    sta AUDC1,y
    rts

; A drum voice consumes one (AUDC, AUDF) pair per frame and falls silent for
; good at the $00 terminator, which a real pair can never be: every drum frame
; carries a volume of at least 1.
music_voice_drum:
    ldy MUSIC_VOICE_ENVELOPE,x
    lda music_macro_page,y
    beq music_voice_silent
    sta MUSIC_VOICE_SCRATCH
    iny
    lda music_macro_page,y
    sta MUSIC_VOICE_SCRATCH+1
    iny
    tya
    sta MUSIC_VOICE_ENVELOPE,x
    jmp music_voice_publish

; X is the channel. One frame of one voice: volume from the envelope, pitch
; from the arpeggio offset applied to the note's table index. Both cursors
; stop or wrap on their MUSIC_MACRO_LAST_ENTRY bit, which is how
; "min(age, len-1)" and "age mod len" are done without keeping an age.
music_voice_frame:
    lda MUSIC_VOICE_BASE,x
    beq music_voice_drum         ; an AUDC base of $00 marks a drum macro
    cmp #MUSIC_VOICE_OFF
    beq music_voice_silent
    ldy MUSIC_VOICE_ENVELOPE,x
    lda music_macro_page,y
    tay
    and #MUSIC_MACRO_LAST_ENTRY
    bne :+                       ; the last entry holds until the next token
    inc MUSIC_VOICE_ENVELOPE,x
:
    tya
    and #$0F
    beq music_voice_silent       ; a zero volume publishes $00, not base|0
    ora MUSIC_VOICE_BASE,x
    sta MUSIC_VOICE_SCRATCH
    ldy MUSIC_VOICE_ARP,x
    lda music_macro_page,y
    tay
    and #MUSIC_MACRO_LAST_ENTRY
    beq :+
    lda MUSIC_VOICE_ARP_START,x  ; the last arpeggio entry wraps to the start
    sta MUSIC_VOICE_ARP,x
    jmp :++
:
    inc MUSIC_VOICE_ARP,x
:
    tya
    and #$7F
    clc
    adc MUSIC_VOICE_PITCH,x
    tay
    lda music_pitches,y
    sta MUSIC_VOICE_SCRATCH+1
    jmp music_voice_publish

; VS65-166 (overlays v2 P2, docs/plans/region-enemies-v1.md §P2): the shared
; resident core for region enemies, in three C1 holes. Its state and the
; undo list's replay take the head of the 308-B STARFIELD hole (the rest stays
; an empty c1_free_* reservation); the wave-arm hook takes PICKUP_CODE's 12-B
; hole, the look, tick and score hooks and region_disarm its 73-B hole - the
; pickup record is stored raw with sectors to spare, so they cost no transport
; (the initial block keeps its 97 sectors). Nothing here runs unless a region
; run's INSTALL patched its hook sites (REGION_RUN_FN_INSTALL): with an empty
; or absent run - every run v0.5.1 ships - no site is patched, no hook is
; reached, and every gameplay frame executes the v0.5.1 bytes (0 added
; cycles). The sites, and what each hook adds to the stock path while
; installed (MEASURED, tests/region-hooks.test.mjs):
;   wave arm  _asm_m3_wave_arm's JMP _m3_wave_arm operand -> region_wave_arm_hook
;             (behind cc2_valid: L2 valid, fighter/capital state)
;   tick      _asm_m3_tick's JMP _m3_path_tick operand -> region_tick_hook
;             (behind cc2_valid; +13 cycles per free stock Light tick)
;   look      the kernel install's payload branch, EOR #$8F / TAY ->
;             JSR region_look_hook (+16 cycles per payload-look install)
;   score     light_destroyed_score's JSR light_add_score operand ->
;             region_add_score (+8 cycles per stock Light kill)
; Every entry into the window goes through region_run_call (L2 valid and the
; run's arm byte, lesson L2). Lifetime: the run records every byte it patches
; in the undo list below; region_disarm replays it before L2_DISARM (boss
; entry, GAME OVER, menu, quit), and the loader replays it before every START
; GAME's region read.
.segment "STARFIELD"
.ifdef ENEMY_LIGHT_TICK
.include "region-run-abi.inc"
REGION_HOOK_SITES = REGION_HOOK_SITE_BYTES
REGION_LIGHT_SLOTS = 4          ; src/c/enemy-archetype.h LIGHT_SLOT_COUNT_ABI
.assert REGION_LIGHT_RECORD = 0, error, "the tick hook's discriminator is a BEQ"
.assert (REGION_LOOK_KEY & $3F) = 0 && REGION_RUN_LOOK_MAX = $0F, error, "a region look's key is $C0 | n, n < 16"
.assert REGION_LIGHT_GLYPHS = CHARSET + WEAPON_PICKUP_GLYPH_BASE*8, error, "the run's look copy names the wrong glyphs"
.assert REGION_CHARSET = CHARSET && REGION_QUAD_CODE_PAIR0 = LIGHT_QUAD_CODE_PAIR0 && REGION_QUAD_CODE_PAIR1 = LIGHT_QUAD_CODE_PAIR1 && REGION_QUAD_CODE_PAIR2 = LIGHT_QUAD_CODE_PAIR2, error, "VS65-239: the run's quad refresh names the wrong quads"
region_core:
; The kill score of each slot whose record is REGION_LIGHT_RECORD, BCD. The
; run writes it no later than the slot's first tick.
region_light_score:
    .res REGION_LIGHT_SLOTS, $00
; The undo list: how many site bytes are patched, where, and what they held.
region_hook_count:
    .byte $00
region_hook_sites_lo:
    .res REGION_HOOK_SITES, $00
region_hook_sites_hi:
    .res REGION_HOOK_SITES, $00
region_hook_saved:
    .res REGION_HOOK_SITES, $00

; Puts every patched byte back, newest first. Cold: the loader and
; region_disarm call it. With nothing installed it costs a load and a branch.
region_hooks_restore:
    ldx region_hook_count
    beq @done
@site:
    dex
    lda region_hook_sites_lo,x
    sta @write+1
    lda region_hook_sites_hi,x
    sta @write+2
    lda region_hook_saved,x
@write:
    sta $FFFF
    txa
    bne @site
    sta region_hook_count       ; A = 0: nothing installed
@done:
    rts
region_core_end:
.export region_core, region_core_end, region_light_score, region_hook_count
.export region_hook_sites_lo, region_hook_sites_hi, region_hook_saved
.export region_hooks_restore
.endif
; VS65-251 (critic VS65-248 G1, the owner's rule: the white ship is always
; visible): the boss entry's blank, in place of region_disarm in the entry's
; head (boss_enter_head), which calls it on line 240 (the HUD's first: every
; ship row behind the beam). It disarms and blanks as before (the reader's blank:
; the display off, NMIEN 0, the PMG area cleared), and puts the ship back in
; P0's page with P0's DMA on and the display list off: the clear and the
; redraw end by line ~5 (ESTIMATE ~8,100 cycles from line 240 with no DMA),
; above the ship's highest row (PLAYER_Y_MIN), so no frame shows it torn or
; missing, and the white ship stays on the black through the theme's and the
; banner screen's reads (16 frames) until the banner's list comes up with it
; (src/hybrid/boss.s boss_banner). ANTIC fetches the players with the list's
; DMA off (DMACTL bit 3 alone; width 0, so the list's last line is not
; repeated). boss_ship_on is the banner's hand-over's too. Cold: once an
; entry; the head's wait costs at most one frame. 17 B: the initial block's
; packed room was 18 (its 97 sectors keep).
BOSS_ENTRY_SHIP_DMACTL = $18    ; players (single line), no list, no playfield
BOSS_ENTRY_SYNC_VCOUNT = $77    ; wait_frame_at_line returns on line 240 (the HUD)
boss_entry_blank:               ; on line 240 (the head waits: boss_enter_head)
    jsr region_disarm
boss_ship_on:
    jsr draw_player
    lda #$02
    sta GRACTL                  ; the players, no missile
    lda #BOSS_ENTRY_SHIP_DMACTL
    sta DMACTL
    rts
boss_entry_blank_end:
.export boss_entry_blank, boss_ship_on
.assert (BOSS_ENTRY_SYNC_VCOUNT + 1) * 2 + 76 - 312 < PLAYER_Y_MIN, error, "the entry's blank must end above the ship"
.ifdef ENEMY_LIGHT_TICK
c1_free_music_tick:
    .res 308-(region_core_end-region_core)-(boss_entry_blank_end-boss_entry_blank), $00
.else
c1_free_music_tick:
    .res 308-(boss_entry_blank_end-boss_entry_blank), $00
.endif
c1_free_music_tick_end:
music_player_end:

; The gameplay music player used to live here. Music v2 §1.4 placement G1
; (owner answer Q-P1 ACCEPTED, 2026-09-22) moved its code and its score into
; the per-level image, where it executes from $A608 behind the three frozen
; vectors in build/gameplay-music-abi.inc. Its source is
; src/hybrid/gameplay-music.s, its link cfg/gameplay-music.cfg. Main keeps
; only the state block at $4ED9, music_stop_gameplay, and the four-byte
; self-modified read tail in ENTITY_CODE the player still calls.
; Exports below are how that separate link reaches this one.
.export sound_enabled, fire_timer, hit_timer
.export MUSIC_ROW_TIMER, MUSIC_SEQUENCE_INDEX, MUSIC_PATTERN_ROW
.export GAME_MUSIC_ENABLED
.export GAME_MUSIC_COLUMN, GAME_MUSIC_DIVIDER, GAME_MUSIC_AGE
.export PLAYER_DYING

.segment "MENU_OVERLAY"
EMIT_MENU_MUSIC_DATA

; Capital admission runs before enemy and projectile movement. Keep the hull
; out until the ordinary owner has completed its finite downward lifecycle and
; every released pulse has left naturally; the following update may admit it.
.segment "CODE"
ordinary_wave_pressure_active:
    lda ENEMY_ACTIVE
    bne @done
    ldx #(FIGHTER_PROJECTILE_SLOT_COUNT-INTERCEPTOR_PROJECTILE_SLOT_BASE-1)
@scan:
    lda FIGHTER_PROJECTILE_ACTIVE+INTERCEPTOR_PROJECTILE_SLOT_BASE,x
    bne @done
    dex
    bpl @scan
    inx                         ; exhausted scan returns Z=1 without state writes
@done:
    rts

; N=1 from first-capital DUE through the complete hull/drain/reconstruction
; lifecycle. The pre-sector OPEN and the post-sector OPEN both return N=0.
.segment "CODE"
ordinary_wave_capital_blocked:
    bit DIRECTOR_STATE_FLAGS
    bmi @done
    bvc @done
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_OPEN
@done:
    rts

; -----------------------------------------------------------------------------
; Main-menu background stars (owner decision A, 2026-09-22)
;
; Frontend only. The MAIN MENU is the single screen that draws them; OPTIONS,
; TOP SCORES, GAME OVER and PAUSE are untouched.
;
; The four parallel arrays are generated by scripts/frontend-h31-assets.mjs from
; the seed in assets/graphics/frontend-h31.json, so the sky is fixed at build
; time and identical on every boot. Twinkling stars occupy the head of the
; arrays, which is the whole reason the per-frame tick is cheap: it walks
; MENU_STAR_TWINKLE_COUNT records and stops, while the one-shot draw walks all
; MENU_STAR_COUNT.
;
; A twinkling star's dim step is its bright glyph | MENU_STAR_DIM_BIT, which
; turns bit pair 01 (COLPF0 $0E, white) into bit pair 11 (COLPF2 $84, steel).
; set_frontend_standard_palette spends all four playfield registers on the
; existing menu and the brief rules out a new DLI, so there is no fifth register
; for a dim white: the twinkling third is drawn from the white stars and steel
; is its dim step. Steel stars stay steady. The 60/40 tone mix is unaffected.
;
; Owner decision A pays for these bytes out of the gameplay starfield expansion
; reservation; see docs/memory-map.md.
.segment "MENU_OVERLAY"

menu_star_screen_low:
    EMIT_MENU_STAR_LOW
; Bright glyph in bits 0-2 and 6 (64-67 white, 68-71 steel; twinkling entries
; are always white) and the screen page in bits 3-4, so one array carries both
; and the packed starfield stream does without a high-address array.
menu_star_glyph:
    EMIT_MENU_STAR_GLYPH
; One phase offset per twinkling star, so the sky never blinks in unison. The
; offsets are emitted in DIVIDED frames - the cycle step times
; MENU_STAR_FRAME_DIVIDER - so the tick adds them straight to its 0..47 frame
; counter with no multiply and, more to the point, no second counter byte.
menu_star_phase:
    EMIT_MENU_STAR_PHASE
menu_star_phase_end:
; One dot per glyph, four positions. The offset is shape*8 + scanline inside the
; eight-byte glyph; the value is the bit pair placed at the dot's pixel column.
menu_star_shape_offset:
menu_star_shape_tables:
    EMIT_MENU_STAR_SHAPES
menu_star_shape_white = menu_star_shape_tables + 4
menu_star_shape_steel = menu_star_shape_tables + 8
menu_star_shape_tables_end:

.assert menu_star_phase_end - menu_star_phase = MENU_STAR_TWINKLE_COUNT, error, "one phase per twinkling star"
.assert menu_star_shape_tables_end - menu_star_shape_tables = 12, error, "four star shapes, three bytes each"
.segment "PICKUP_CODE"

; The cycle table and the frame counter live in the pickup window rather than in
; the starfield reservation: the packed starfield rides directly below the pickup
; cold staging at $4801 in the initial block, and that margin is the scarcer of
; the two.
;
; bright -> dim -> off -> dim -> bright over twelve cycle steps, as a glyph
; mask: $00 keeps the bright glyph, MENU_STAR_DIM_BIT dims it, $80 blanks the
; cell.
;
; Owner smoke feedback (2026-09-23): the twinkle was too fast at one step per
; frame. A step now lasts MENU_STAR_FRAME_DIVIDER frames, so the twelve-step
; cycle takes MENU_STAR_PHASE_FRAMES = 48 frames, a little under a second on
; PAL. It is a divider and NOT a longer table: a 48-entry table costs 36 bytes
; the ENTITY_CODE -> BROADSIDE staging margin has not got (7 B at HEAD). The
; divider also costs no second counter - menu_star_frame simply counts 0..47
; and the cycle index is that counter >> 2 - so the whole change is two LSRs and
; two constants, and each star keeps its own phase offset, emitted in the same
; divided frames.
.segment "MENU_CODE"
menu_star_cycle:
    EMIT_MENU_STAR_CYCLE
menu_star_cycle_end:

.assert menu_star_cycle_end - menu_star_cycle = MENU_STAR_CYCLE_FRAMES, error, "the twinkle cycle must be twelve frames"
.assert MENU_STAR_PHASE_FRAMES = MENU_STAR_CYCLE_FRAMES * MENU_STAR_FRAME_DIVIDER, error, "the star frame counter must span exactly one divided cycle"
.assert MENU_STAR_FRAME_DIVIDER = 4, error, "the cycle index is taken with two LSRs, so the divider is four"
.assert MENU_STAR_PHASE_FRAMES <= 128, error, "phase + frame must stay under 256 without a carry"

; The menu frame loop's palette restore and star tick, in one call so the loop
; itself does not grow. The frontend reaches this after wait_frame has left
; VCOUNT $70 (scanline 226), past the 216-scanline menu display, so no cell is
; written while ANTIC is fetching it.
menu_star_frame_tick:
    jsr set_frontend_standard_palette ; restore after the footer DLI
; Falls through. MEASURED cost is stated in docs/STATUS.md; it touches at most
; MENU_STAR_TWINKLE_COUNT cells and nothing else in the frame.
menu_star_tick:
    ldx menu_star_frame
    inx
    cpx #MENU_STAR_PHASE_FRAMES
    bcc :+
    ldx #$00
:
    stx menu_star_frame
    ldx #MENU_STAR_TWINKLE_COUNT-1
@star:
    ; The destination first, while the glyph byte's page bits are still needed;
    ; A then becomes the value to store.
    lda menu_star_glyph,x
    lsr
    lsr
    lsr
    and #$03
    ora #>SCREEN
    sta frontend_data_ptr+1     ; VS65-121: never dst_ptr, the menu cursor's
    lda menu_star_screen_low,x  ; pointer (toggle_main_menu_highlight)
    sta frontend_data_ptr
    lda menu_star_phase,x       ; the phase offset, already in divided frames
    clc
    adc menu_star_frame
    cmp #MENU_STAR_PHASE_FRAMES
    bcc :+
    sbc #MENU_STAR_PHASE_FRAMES ; carry is set on this path
:
    lsr                         ; frames -> cycle step: four frames per step
    lsr
    tay
    lda menu_star_cycle,y
    bmi @off
    ora menu_star_glyph,x       ; $00 keeps bright, $04 selects the steel dot
    and #MENU_STAR_GLYPH_MASK   ; drop the page bits
    bne @store                  ; a star glyph is never zero
@off:
    lda #CH_FRONT_SPACE
@store:
    ldy #$00
    sta (frontend_data_ptr),y
    dex
    bpl @star
    rts

c1_menu_star_cycle_end:
.segment "PICKUP_CODE"
.ifdef ENEMY_LIGHT_TICK
; VS65-166: the wave-arm hook (the overview is with the region core's state in
; STARFIELD): the stock M3 arm, then the run's look at the wave the Director
; is arming (REGION_RUN_FN_WAVE_ARM); a refused veneer is a stock wave.
region_wave_arm_hook:
    jsr M3_WAVE_ARM
    ldx #REGION_RUN_FN_WAVE_ARM
    jmp REGION_RUN_CALL
region_wave_arm_hook_end:
c1_free_menu_star_cycle:
    .res MENU_STAR_CYCLE_FRAMES - (region_wave_arm_hook_end - region_wave_arm_hook), $00
.else
region_disarm = L2_DISARM
c1_free_menu_star_cycle:
    .res MENU_STAR_CYCLE_FRAMES, $00
.endif
c1_free_menu_star_cycle_end:
; Persistent across menu generations, exactly as before C1. Reloading code
; must not reset the 48-frame twinkle phase.
menu_star_frame:
    .byte $00
.ifdef ENEMY_LIGHT_TICK
; VS65-166: the region core's look, tick and score hooks and region_disarm
; (the overview is with the core's state in STARFIELD).
region_hooks:
; The look hook, JSR'd from the kernel's install where a key with bit 7 set
; is resolved. A = the pair's key, X = its last CHARSET byte (16k + 15). A
; payload key ($90-$B0) gets the two instructions the JSR replaced and returns
; into the kernel's payload copy. For a region key ($C0 | n) the run copies its
; look n (REGION_RUN_FN_LOOK, Y = that byte) through the guarded veneer - a
; refused call copies nothing and the pair keeps its bytes - and the return
; address moves past the payload copy, onto the install's jump back.
region_look_hook:
    cmp #REGION_LOOK_KEY
    bcs @region
    eor #($80|(REGION_RUN_LOOK_BYTES-1))
    tay
    rts
@region:
    txa
    tay
    ldx #REGION_RUN_FN_LOOK
    jsr REGION_RUN_CALL
    pla
    clc
    adc #REGION_KERNEL_LOOK_SKIP
    tay
    pla
    adc #$00
    pha
    tya
    pha
    rts

; The tick hook, for every free Light's tick (light_slot set): a region
; Light's record is the Raider's offset 0, which no stock Light carries, so a
; stock slot pays the load, the untaken branch and the jump to the M3 path
; tick. A region slot whose run does not answer is retired. The caller reads
; A only (the M3 path tick's uint8_t).
region_tick_hook:
    ldy LIGHT_SLOT
    lda LIGHT_ARCHETYPE_OFFSET,y
    beq @region
    jmp M3_PATH_TICK
@region:
    ldx #REGION_RUN_FN_TICK
    jsr REGION_RUN_CALL          ; Y survives the veneer's refusal
    bcc @done                    ; A = the run's action
    lda #$00
    sta LIGHT_STATE,y
@done:
    rts

; The score hook, JSR'd from light_destroyed_score with X = the slot's
; record: a region Light scores its slot's BCD, any other Light its record's.
region_add_score:
    txa
    bne @stock
    ldx LIGHT_SLOT
    lda region_light_score,x
    jmp score_add_bcd_low
@stock:
    jmp light_add_score

; L2_DISARM with the region hooks restored first. The boss entry and every
; frontend entry (GAME OVER, menu, quit) call this instead.
region_disarm:
    jsr region_hooks_restore
    jmp L2_DISARM
region_hooks_end:
.export region_hooks, region_hooks_end, region_disarm, region_wave_arm_hook
.export region_tick_hook, region_look_hook, region_add_score
.assert region_hooks_end - region_hooks <= c1_menu_star_cycle_end - menu_star_cycle - MENU_STAR_CYCLE_FRAMES, error, "the region hooks outgrew PICKUP_CODE's C1 hole"
; VS65-246: the hole's last byte went to render_fighter_pickup_pmg's sliver
; cut (G6); its labels name only bytes still free.
.if region_hooks_end - region_hooks < c1_menu_star_cycle_end - menu_star_cycle - MENU_STAR_CYCLE_FRAMES - 1
c1_free_menu_star_tick:
    .res c1_menu_star_cycle_end - menu_star_cycle - MENU_STAR_CYCLE_FRAMES - (region_hooks_end - region_hooks) - 1, $00
c1_free_menu_star_tick_end:
.endif
.else
c1_free_menu_star_tick:
    .res c1_menu_star_cycle_end - menu_star_cycle - MENU_STAR_CYCLE_FRAMES - 1, $00   ; VS65-246: 1 B to G6
c1_free_menu_star_tick_end:
.endif
.segment "STARFIELD"

.assert * <= HUD_BOOSTER_BACKING, error, "starfield runtime overlaps BOOST HUD backing"
.assert * - __STARFIELD_RUN__ <= $092C, error, "starfield runtime exceeds the expanded pre-broadside gap"

.segment "BROADSIDE"

; The two eight-column hull masses advance at 100% of the legacy world clock.
; Muzzle projections are restored from source metadata after the bases move,
; and attached WARNING slots receive exactly the same eight-scanline step.
.segment "ENTITY_CODE"
scroll_hull_columns:
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_COMPLETE
    bcc scroll_hull_active
scroll_hull_complete_done:
    lsr PLAYFIELD_RING_FLAGS
    bcc scroll_hull_complete_scroll
    rts
scroll_hull_complete_scroll:
    jmp scroll_world_columns
scroll_hull_active:
    lda PLAYFIELD_RING_FLAGS
    beq :+
    jmp scroll_hull_columns_advance_scene
:
    jsr restore_active_muzzles

scroll_hull_columns_copy:
    ; The fixed divider is logical source row zero. Table indices 0..21 map
    ; logical rows 1..22, so the descending copy needs no general mapper calls.
    ldx #(PLAYFIELD_RING_ROWS-1)
scroll_hull_copy_row:
    stx row_counter
    lda PLAYFIELD_ROW_LO,x
    sta dst_ptr
    lda PLAYFIELD_ROW_HI,x
    sta dst_ptr+1
    dex
    bpl :+
    jmp scroll_hull_divider_source
:
    lda PLAYFIELD_ROW_LO,x
    sta src_ptr
    lda PLAYFIELD_ROW_HI,x
    sta src_ptr+1
scroll_hull_copy_source_ready:
    ldx row_counter
l2_copy_start:
    ldy #39
@copy_full:
    lda (src_ptr),y
    sta (dst_ptr),y
    dey
    bpl @copy_full
    jmp l2_copy_end
    .res 20-(*-l2_copy_start),0
l2_copy_end:

    dex
    bpl scroll_hull_copy_row

scroll_hull_columns_advance_scene:
    jsr advance_tracked_muzzles
    jsr scroll_broadside_scene
    lda #$00
    jsr set_gameplay_row_ptr
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_DRAIN
    bcs @drain_row
    jsr commit_prepared_hull_row
    jsr track_top_muzzles
    inc corridor_phase
    bne :+
    inc CORRIDOR_PHASE_HI
:
    lda BROAD_VISIBLE_SCROLLS
    cmp #CAPITAL_HULL_VISIBLE_ROWS
    bcs :+
    inc BROAD_VISIBLE_SCROLLS
:
    jsr update_sector_state
    jmp @redraw
@drain_row:
    jsr clear_top_hull_row
    lda CAPITAL_SECTOR_DRAIN_ROWS
    cmp #CAPITAL_HULL_VISIBLE_ROWS
    bcs @redraw
    inc CAPITAL_SECTOR_DRAIN_ROWS
@redraw:
    jsr redraw_tracked_muzzles
    jsr reset_exited_turret_lifecycles
    rts

scroll_hull_divider_source:
    lda #<GAMEPLAY_DIVIDER_SCREEN
    sta src_ptr
    lda #>GAMEPLAY_DIVIDER_SCREEN
    sta src_ptr+1
    jmp scroll_hull_copy_source_ready
scroll_hull_columns_end:
    ; Keep every following ENTITY_CODE entry point stable for the 39-byte
    ; integration glue ABI. These bytes replace the two removed tail bytes and
    ; are unreachable because the divider source jumps back into the copier.
    .byte $00,$00

.segment "BROADSIDE"
clear_top_hull_row:
    lda #CH_SPACE
    ldy #(CORRIDOR_ALLIED_COLUMNS-1)
@allied:
    sta (dst_ptr),y
    dey
    bpl @allied
    ldy #39
@enemy:
    sta (dst_ptr),y
    dey
    cpy #(CORRIDOR_ENEMY_FIRST-1)
    bne @enemy
    rts

.segment "CODE"

update_sector_state:
    jmp HYBRID_SECTOR_UPDATE_CAPITAL_PHASE
; M6 stage 1b (journal §BL 2, docs/plans/m6-gauges.md §7.1): the HUD's text,
; data in the inert tail after the jmp (it was RODATA's, which keeps its
; addresses with a pad): L lives . H hull . the booster field . the VOID
; LANCE's meter . SCORE at the right end. init_screen and the boss install
; copy it to cells 0-33; the digits, the hull, the booster and the meter are
; their writers'.
hud_ascii:
    .byte CH_HUD_LIVES_SHIP+$20, "  H                         SCORE" ; VS65-145: the lives ship, not "L"
    .byte $00
    .assert * - hud_ascii = 35, error, "hud_ascii: SCORE at cells 29-33"
; Hot cell collision, fed by the overlay's already-resolved backing byte.
; X is a player slot; Y/dst_ptr stay intact. Both island palettes reuse hull
; glyphs. ASL drops the inverse attribute; only codes 59..89 are solid.
; No extra screen read, state, score or effect. Space bypasses this call.
player_projectile_solid_backing:
    asl
    cmp #(CAPITAL_HULL_GLYPH_BASE*2)
    bcc @pass
    cmp #((CAPITAL_HULL_GLYPH_BASE+CAPITAL_HULL_GLYPH_COUNT)*2)
    bcs @pass
    lda #FIGHTER_PROJECTILE_FREE
    sta FIGHTER_PROJECTILE_ACTIVE,x
    sec
    rts
@pass:
    clc
    rts
player_projectile_solid_backing_end:
    .assert player_projectile_solid_backing_end-player_projectile_solid_backing <= 58-35, error, "solid shot test exceeds inert CODE tail"
    .res 58-35-(player_projectile_solid_backing_end-player_projectile_solid_backing),$EA
.export player_projectile_solid_backing, player_projectile_solid_backing_end

.segment "BROADSIDE"

; One scheduling/overlay record per side follows the newest legal station.
; Dense layouts may introduce that station while the previous record is still
; in the ring, so claiming row zero must reset the complete station lifecycle.
; Logical row plus explicit fixed-divider/ring domain are authoritative. The
; exact pointer is only a derived overlay address; its high byte also doubles
; as the active flag.
restore_active_muzzles:
    ldx #(CAPITAL_HULL_TURRET_COUNT-1)
@slot:
    lda MUZZLE_SCREEN_HI,x
    beq @next
    sta dst_ptr+1
    lda MUZZLE_SCREEN_LO,x
    sta dst_ptr
    lda MUZZLE_BACKING,x
    ldy #$00
    sta (dst_ptr),y
@next:
    dex
    bpl @slot
    rts

advance_tracked_muzzles:
    ldx #(CAPITAL_HULL_TURRET_COUNT-1)
@slot:
    lda MUZZLE_SCREEN_HI,x
    beq @next
    inc MUZZLE_VISIBLE_ROW,x
    lda MUZZLE_VISIBLE_ROW,x
    cmp #CAPITAL_HULL_VISIBLE_ROWS
    bcs @deactivate
    lda #MUZZLE_DOMAIN_RING
    sta MUZZLE_ROW_DOMAIN,x
    stx BROAD_WORK_SLOT
    lda MUZZLE_VISIBLE_ROW,x
    jsr set_gameplay_row_ptr
    ldx BROAD_WORK_SLOT
    cpx #$00
    bne @enemy_column
    lda #CORRIDOR_CENTRAL_FIRST
    bne @derive_pointer
@enemy_column:
    lda #(CORRIDOR_CENTRAL_END-1)
@derive_pointer:
    tay                          ; VS65-224: Y = the muzzle's column
    clc
    adc dst_ptr
    sta MUZZLE_SCREEN_LO,x
    lda dst_ptr+1
    adc #$00
    sta MUZZLE_SCREEN_HI,x
    ; The projection may advance on a hull-only event while the central stars
    ; remain stationary. Capture the exact new cell instead of maintaining and
    ; shifting two complete 28-byte logical backing tables every world event.
    ; VS65-224 (graphics gauntlet VS65-222 G1): the cell itself - dst_ptr is
    ; the row's column 0 (set_gameplay_row_ptr), and `ldy #0` saved the
    ; allied hull there ($3B, COLPF1 = the level's steel); a muzzle left
    ; untracked when a newer one was claimed was restored to that steel block.
    lda (dst_ptr),y
    sta MUZZLE_BACKING,x
    jmp @next
    .byte $00                    ; never executed: keeps @deactivate and every later BROADSIDE address
@deactivate:
    lda #$00
    sta MUZZLE_ROW_DOMAIN,x
    sta MUZZLE_VISIBLE_ROW,x
    sta MUZZLE_SCREEN_LO,x
    sta MUZZLE_SCREEN_HI,x
@next:
    dex
    bpl @slot
    rts

; draw_hull_row has just emitted the new top row, including source projection
; cells 8/31. Claim only a real generated muzzle; ordinary armour reuse can
; never create a tracked record.
track_top_muzzles:
    ldy #CORRIDOR_CENTRAL_FIRST
    lda (dst_ptr),y
    cmp #CAPITAL_HULL_ALLIED_MUZZLE_CODE
    bne @enemy
    lda #$00
    sta MUZZLE_VISIBLE_ROW
    sta MUZZLE_ROW_DOMAIN
    sta BROAD_TURRET_FIRED
    clc
    lda dst_ptr
    adc #CORRIDOR_CENTRAL_FIRST
    sta MUZZLE_SCREEN_LO
    lda dst_ptr+1
    adc #$00
    sta MUZZLE_SCREEN_HI
    lda #$01
    sta BROAD_SCHEDULE_TIMER     ; every new legal station gets a prompt turn
@enemy:
    ldy #(CORRIDOR_CENTRAL_END-1)
    lda (dst_ptr),y
    cmp #CAPITAL_HULL_ENEMY_MUZZLE_CODE
    bne @done
    lda #$00
    sta MUZZLE_VISIBLE_ROW+1
    sta MUZZLE_ROW_DOMAIN+1
    sta BROAD_TURRET_FIRED+1
    clc
    lda dst_ptr
    adc #(CORRIDOR_CENTRAL_END-1)
    sta MUZZLE_SCREEN_LO+1
    lda dst_ptr+1
    adc #$00
    sta MUZZLE_SCREEN_HI+1
    lda #$01
    sta BROAD_SCHEDULE_TIMER
@done:
    rts

redraw_tracked_muzzles:
    ldx #(CAPITAL_HULL_TURRET_COUNT-1)
@slot:
    lda MUZZLE_SCREEN_HI,x
    beq @next
    sta dst_ptr+1
    lda MUZZLE_SCREEN_LO,x
    sta dst_ptr
    cpx #$00
    bne @enemy
    lda #CAPITAL_HULL_ALLIED_MUZZLE_CODE
    bne @store
@enemy:
    lda #CAPITAL_HULL_ENEMY_MUZZLE_CODE
@store:
    ldy #$00
    sta (dst_ptr),y
@next:
    dex
    bpl @slot
    rts

; A fired/reserved bit belongs to one source turret lifecycle. It is cleared
; only after that turret's real muzzle has left all 23 visible hull rows, so a
; later repeat of the 32-row segment may participate again.
reset_exited_turret_lifecycles:
    ldx #$00
@turret:
    lda BROAD_TURRET_FIRED,x
    beq @next_turret
    lda MUZZLE_SCREEN_HI,x
    bne @next_turret
    lda #$00
    sta BROAD_TURRET_FIRED,x
@next_turret:
    inx
    cpx #CAPITAL_HULL_TURRET_COUNT
    bne @turret
    rts

; Generates one bounded 8+24+8 row. Static hull maps also contain one declared
; projection cell at columns 8/31, used only for turret muzzles. Stars inspect
; those boundary cells and therefore cannot overwrite a muzzle. This combined
; path is used only for the initial 28 rows; visible scrolling uses the split
; world and hull routines above.
generate_corridor_row:
    lda #CH_SPACE
    ldy #CORRIDOR_CENTRAL_FIRST
@clear_central:
    sta (dst_ptr),y
    iny
    cpy #CORRIDOR_CENTRAL_END
    bne @clear_central

    jsr draw_hull_row
    jmp fill_starfield_empty_cells

; Generates a star-only centre row. Hull rows are deliberately not consulted:
; the two streams are independent and source-derived muzzles are overlaid later.
generate_starfield_row:
    lda #CH_SPACE
    ldx CAPITAL_SECTOR_STATE
    cpx #CAPITAL_HULL_STATE_COMPLETE
    bcs @full
    ldy #CORRIDOR_CENTRAL_FIRST
@clear_central:
    sta (dst_ptr),y
    iny
    cpy #CORRIDOR_CENTRAL_END
    bne @clear_central
    rts
@full:
    ldy #$00
@clear_full:
    sta (dst_ptr),y
    iny
    cpy #40
    bne @clear_full
    rts

.segment "BROADSIDE"

; Resolve a finite 16-bit sector row (X:A) to one reusable eight-row source
; module. The selected module id and local row remain in
; BROAD_WORK_VALUE/COUNT so the engine overlay can be applied without a second
; lookup. The 480-row stream intentionally exceeds the old byte coordinate.
resolve_allied_sector_row:
    cpx #>CAPITAL_HULL_SECTOR_ROWS
    bcc @valid
    bne @invalid
    cmp #<CAPITAL_HULL_SECTOR_ROWS
    bcs @invalid
@valid:
    sta loader_repeat_value
    and #(CAPITAL_HULL_SECTOR_MODULE_ROWS-1)
    sta BROAD_WORK_COUNT
    lda loader_repeat_value
    lsr
    lsr
    lsr
    sta src_ptr
    txa
    asl
    asl
    asl
    asl
    asl
    ora src_ptr
    tay
    lda LEVEL_GEOMETRY_ALLIED_SEQUENCE,y ; the level's HullGeometry page (4.6 step 4)
    ldx #CAPITAL_HULL_ALLIED_TURRET_MODULE
    jsr select_sector_module
    lda BROAD_WORK_VALUE
    asl
    asl
    asl
    clc
    adc BROAD_WORK_COUNT
    tay
    lda allied_sector_module_sources,y
    clc
    rts
@invalid:
    sec
    rts

resolve_enemy_sector_row:
    cpx #>CAPITAL_HULL_SECTOR_ROWS
    bcc @valid
    bne @invalid
    cmp #<CAPITAL_HULL_SECTOR_ROWS
    bcs @invalid
@valid:
    sta loader_repeat_value
    and #(CAPITAL_HULL_SECTOR_MODULE_ROWS-1)
    sta BROAD_WORK_COUNT
    lda loader_repeat_value
    lsr
    lsr
    lsr
    sta src_ptr
    txa
    asl
    asl
    asl
    asl
    asl
    ora src_ptr
    tay
    lda LEVEL_GEOMETRY_ENEMY_SEQUENCE,y ; the level's HullGeometry page (4.6 step 4)
    ldx #CAPITAL_HULL_ENEMY_TURRET_MODULE
    jsr select_sector_module
    lda BROAD_WORK_VALUE
    asl
    asl
    asl
    clc
    adc BROAD_WORK_COUNT
    tay
    lda enemy_sector_module_sources,y
    clc
    rts
@invalid:
    sec
    rts

.segment "BROADSIDE"

; A packs a clean module id in its low nibble and the minimum enabled
; difficulty in bits 6-7 (HARD/MEDIUM/EASY = 1/2/3). X is the side's turret
; module. This keeps all three seeded layouts inside the original 60-byte
; sequence and never consumes runtime Director RNG state.
select_sector_module:
    sta loader_repeat_value
    and #$0F
    sta BROAD_WORK_VALUE
    lda loader_repeat_value
    and #$C0
    beq @ordinary
    lsr
    lsr
    lsr
    lsr
    lsr
    lsr
    clc
    adc DIFFICULTY_SETTING
    cmp #$03
    bcc @ordinary
    stx BROAD_WORK_VALUE
@ordinary:
    rts

.segment "PICKUP_CODE"
turret_layout_pickup_compat_pad:
    ; Retired: the 16-bit provisional capital gate consumes this old padding.

.segment "BROADSIDE"

; A contains a source row in the compact 32x9 combat map.
set_allied_hull_source:
    sta loader_repeat_value
    asl
    asl
    asl
    clc
    adc loader_repeat_value
    sta src_ptr
    lda #$00
    adc #>CAPITAL_HULL_RUNTIME_ALLIED
    sta src_ptr+1
    rts

set_enemy_hull_source:
    sta loader_repeat_value
    asl
    asl
    asl
    clc
    adc loader_repeat_value
    sta src_ptr
    lda #$00
    adc #$00
    sta src_ptr+1
    clc
    lda src_ptr
    adc #<CAPITAL_HULL_RUNTIME_ENEMY
    sta src_ptr
    lda src_ptr+1
    adc #>CAPITAL_HULL_RUNTIME_ENEMY
    sta src_ptr+1
    rts

.segment "BROADSIDE"

; Draws the next finite sector row without advancing its shared longitudinal
; coordinate. The right ship uses a fixed eight-row content offset only.
draw_hull_row:
    jmp L2_DRAW_ROW
    nop
    nop
    ldx CORRIDOR_PHASE_HI
    stx HULL_DRAW_ROW_HI
    jsr resolve_allied_sector_row
    bcs @blank_allied
    jsr set_allied_hull_source
    ldy #$00
@allied_hull:
    lda (src_ptr),y
    sta (dst_ptr),y
    iny
    cpy #CAPITAL_HULL_MAP_COLUMNS
    bne @allied_hull
    lda #<allied_prow_occupancy_masks
    sta src_ptr
    lda #>allied_prow_occupancy_masks
    sta src_ptr+1
    jsr integration_apply_allied_prow
    lda BROAD_WORK_VALUE
    cmp #CAPITAL_HULL_ALLIED_ENGINE_MODULE
    bne @enemy
    ldy BROAD_WORK_COUNT
    lda allied_engine_overlay_masks,y
    sta loader_repeat_value
    ldy #$00
@allied_engine:
    lsr loader_repeat_value
    bcc :+
    lda #CAPITAL_HULL_ALLIED_ENGINE_CODE
    sta (dst_ptr),y
:
    iny
    cpy #CORRIDOR_ALLIED_COLUMNS
    bne @allied_engine
    jmp @enemy
@blank_allied:
    lda #CH_SPACE
    ldy #(CORRIDOR_ALLIED_COLUMNS-1)
@clear_allied:
    sta (dst_ptr),y
    dey
    bpl @clear_allied

@enemy:
    lda corridor_phase
    sec
    sbc #CAPITAL_HULL_SIDE_PHASE_ROWS
    sta HULL_DRAW_ROW_LO
    lda CORRIDOR_PHASE_HI
    sbc #$00
    tax
    stx HULL_DRAW_ROW_HI
    bcc @blank_enemy
    lda HULL_DRAW_ROW_LO
    jsr resolve_enemy_sector_row
    bcs @blank_enemy
    jsr set_enemy_hull_source
    sec
    lda src_ptr
    sbc #31                       ; Y=31 addresses enemy runtime column zero
    sta src_ptr
    lda src_ptr+1
    sbc #$00
    sta src_ptr+1
    ldy #31
@enemy_hull:
    lda (src_ptr),y
    sta (dst_ptr),y
    iny
    cpy #40
    bne @enemy_hull
    lda #<enemy_prow_occupancy_masks
    sta src_ptr
    lda #>enemy_prow_occupancy_masks
    sta src_ptr+1
    jsr integration_apply_enemy_prow
    lda BROAD_WORK_VALUE
    cmp #CAPITAL_HULL_ENEMY_ENGINE_MODULE
    bne @done
    ldy BROAD_WORK_COUNT
    lda enemy_engine_overlay_masks,y
    sta loader_repeat_value
    ldy #CORRIDOR_ENEMY_FIRST
@enemy_engine:
    lsr loader_repeat_value
    bcc :+
    lda #CAPITAL_HULL_ENEMY_ENGINE_CODE
    sta (dst_ptr),y
:
    iny
    cpy #40
    bne @enemy_engine
    rts
@blank_enemy:
    lda #CH_SPACE
    ldy #39
@clear_enemy:
    sta (dst_ptr),y
    dey
    cpy #(CORRIDOR_ENEMY_FIRST-1)
    bne @clear_enemy
@done:
    rts

.segment "BROADSIDE"

fill_starfield_empty_cells:
    rts

; Initial rows preserve the historical RNG sequence: a hull projection stores
; black behind itself rather than leaking a capital-hull screen code into the
; independently scrolling star backing.
store_boundary_star:
    pha
    and #$7F
    cmp #(PLAYER_FIGHTER_COMPOSITE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT)
    pla
    bcc :+
    lda #CH_SPACE
:
    rts

.segment "RODATA"

random_byte:
    lda rng_state
    lsr
    bcc :+
    eor #$B8
:
    sta rng_state
    rts

.segment "CODE"

; -----------------------------------------------------------------------------
; POKEY sound

play_hit_sound:
    lda sound_enabled
    beq @done
    lda #$20
    sta AUDF2
    lda #$88
    sta AUDC2
    lda #$0E
    sta hit_timer
@done:
    rts

update_sound:
    lda sound_enabled
    bne @enabled
    jsr silence_audio
    jmp @damage
@enabled:
    lda fire_timer
    beq @hit
    ; AUDF4 is write-only: INC would read POT0 and turn paddle noise into the
    ; next frequency. Keep the $32..$38 phase in ordinary zero-page state.
    ; The accepted-shot frame advances to $33; Rapid's six-frame interval then
    ; leaves the $38 tail audible for one full PAL frame before the next shot.
    inc fire_timer
    lda fire_timer
    sta AUDF4                   ; $39 is silenced below before it can be heard
    ldy #PLAYER_FIGHTER_SHOT_AUDC
    sty AUDC4                   ; re-asserted every frame, so an explosion that
                                ; ended mid-shot cannot leave its control byte
                                ; here; while one IS running the @capital
                                ; branch below overwrites both registers from
                                ; its table in this same call, which is how the
                                ; explosion outranks the shot at zero cost
    cmp #$39
    bcc @hit
@fire_done:
    lda #$00
    sta fire_timer
    sta AUDC4                   ; @capital rewrites it if an explosion is live

@hit:
    lda hit_timer
    beq @capital
    ; AUDF2 is write-only too: two INC AUDF2 read POT2 on a real POKEY
    ; (fix/audit-m5, M5-01). The divider comes from the phase in RAM, as
    ; resume_gameplay_audio rebuilds it: $3C - 2 * (hit_timer - 1) before the
    ; decrement, so $22 on the frame after the hit's $20 and $3C on the last.
    asl                         ; C=0: hit_timer <= 14
    eor #$FF
    adc #$3F                    ; 255 - 2 * t + $3F = $3E - 2 * t (mod 256)
    sta AUDF2
    dec hit_timer
    bne @capital
    lda #$00
    sta AUDC2

@capital:
    lda CAPITAL_EXPLOSION_SOUND_TIMER
    beq @capital_silent
    tax
    dex
    lda capital_explosion_sound_frequency,x
    sta AUDF4
    lda capital_explosion_sound_control,x
    sta AUDC4
    dec CAPITAL_EXPLOSION_SOUND_TIMER
    jmp @damage
@capital_silent:
    lda fire_timer
    bne @damage                 ; between explosions the shot owns channel 4
    lda #$00
    sta AUDC4

@damage:
    ; The independent fighter explosion timers are also the colour-flash
    ; phases. PlayerFighter death wins deterministic same-frame arbitration; neither
    ; sequence can be restarted by the other while its craft remains exploding.
    lda FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    beq @enemy_fighter_flash
    cmp #(SHARED_FIGHTER_EXPLOSION_TOTAL-PLAYER_DEATH_FLASH_FRAMES+1)
    bcc @player_death_restore
    sbc #(SHARED_FIGHTER_EXPLOSION_TOTAL-PLAYER_DEATH_FLASH_FRAMES+1)
    tax
    lda #GAMEPLAY_BACKGROUND_COLOR
    sta damage_timer             ; suppress the superseded purple death flash
    lda player_death_flash_colors,x
    bne @store_background        ; every named fighter flash colour is nonzero
@player_death_restore:
    lda #GAMEPLAY_BACKGROUND_COLOR
    beq @store_background        ; PlayerFighter lifecycle suppresses a later enemy flash
@enemy_fighter_flash:
    lda FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_ENEMY_SLOT
    cmp #(SHARED_FIGHTER_EXPLOSION_TOTAL-ENEMY_FIGHTER_FLASH_FRAMES+1)
    bcc @player_damage_flash
    sbc #(SHARED_FIGHTER_EXPLOSION_TOTAL-ENEMY_FIGHTER_FLASH_FRAMES+1)
    tax
    lda #GAMEPLAY_BACKGROUND_COLOR
    sta damage_timer             ; fighter sequence owns COLBK through its restore
    lda enemy_fighter_flash_colors,x
    bne @store_background
@player_damage_flash:
    lda damage_timer
    beq @normal_background
    dec damage_timer
    lda #PLAYER_DAMAGE_FLASH_COLOR
    bne @store_background
@normal_background:
    lda #GAMEPLAY_BACKGROUND_COLOR
@store_background:
    sta COLBK
    rts

silence_audio:
    lda #$00
    sta AUDF1
    sta AUDC1
    sta AUDF2
    sta AUDC2
    sta AUDF3
    sta AUDC3
    sta AUDF4
    sta AUDC4
    sta AUDCTL
    sta CAPITAL_EXPLOSION_SOUND_TIMER
    rts

; -----------------------------------------------------------------------------
; Read-only data

.segment "RODATA"

.segment "RODATA"

hud_ascii_former_place:
    .res 18                      ; M6 stage 1b: hud_ascii moved into CODE's inert tail; RODATA keeps its addresses
                                 ; (VS65-145: the pad's last 8 B now hold the lives ship below)

; VS65-124 (critic round 6 B12): the Shield cell, code 8 - the two rails and
; the cross-braces one pixel right of the cell's left edge, so `B` stands
; alone and the four cells read as four ladder links.
hud_shield_booster_glyph:
    .byte $00,$63,$6B,$7F,$6B,$6B,$7F,$63     ; M6 stage 1b: the HUD's first row blank
hud_shield_booster_glyph_end:
; VS65-145 (critic 144 M3): the lives label, code 9 - a small ship, not "L"
; (which read as a level number). install_shield_hud_glyph copies it with the
; Shield cell; HUD code 9 (the separator's copy) has no other HUD writer.
hud_lives_ship_glyph:
    .byte $00,$10,$10,$38,$BA,$FE,$FE,$6C
    .assert hud_lives_ship_glyph = hud_shield_booster_glyph_end, error, "the lives ship must follow the Shield cell (one 16-B copy)"

frontend_screen_data:
    .word main_menu_screen_data, options_screen_data, top_scores_screen_data
    .word exit_screen_data, ended_screen_data
    .word ended_screen_data, game_over_screen_data ; gameplay is never rendered here
    .word pause_screen_data, pause_quit_screen_data

interceptor_post_burst_frames_legacy_pad:
    .res 3,$00
.segment "RODATA"
shared_fighter_explosion_masks:
    EMIT_SHARED_FIGHTER_EXPLOSION_MASKS
shared_fighter_explosion_core_masks:
    EMIT_SHARED_FIGHTER_EXPLOSION_CORE_MASKS

.segment "RODATA"

; VS65-124 (critic round 6 #10): a delta - a needle nose four lines long,
; the hull widening a column every two or three lines to the full eight at row
; 9, the wingtips trailing to row 12 and two exhaust nozzles under the body in
; place of the splayed legs; a canopy glint left of the spine and a panel cut
; on the right wing break the symmetry. The drawn columns still span all eight
; bits (rows 9-12), so the hit box x .. x + 15, rows 0-14, is unchanged; the
; island test reads player_island_mask, the old rows.
player_shape:
    .byte %00011000
    .byte %00011000
    .byte %00011000
    .byte %00011000
    .byte %00111100
    .byte %00101100
    .byte %00111100
    .byte %01111110
    .byte %01111110
    .byte %11111111
    .byte %11011011
    .byte %11111101
    .byte %10111101
    .byte %00100100
    .byte %00100100
    .byte %00000000

; VS65-124 (critic round 6 #10): the L2 island test's mask - the ship's
; collision rows 0-14 as drawn before the redraw - so the island contact, the
; only per-pixel test of the ship, stays bit-exact. It takes the bytes of the
; former player_engine_shape, a P3 plume no code drew since the ship
; publishes PLAYER0 alone (docs/plans/pickup-colour.md §7 items 2-3).
player_island_mask:
    .byte %00011000
    .byte %00011000
    .byte %00011000
    .byte %00111100
    .byte %01111110
    .byte %11011011
    .byte %11111111
    .byte %11011011
    .byte %11111111
    .byte %01111110
    .byte %00111100
    .byte %00100100
    .byte %01100110
    .byte %01000010
    .byte %01000010
    .byte $00
player_island_mask_end:
.assert player_island_mask_end - player_island_mask = PLAYER_H, error, "the island mask keeps the ship's sixteen rows"

.segment "ENTITY_CODE"

; Keep all frontend display lists in one ANTIC 1 KiB address window. ANTIC's
; display-list counter wraps at that boundary instead of carrying into the
; next kilobyte, so these bytes must move together as resident data grows.
; H3.1 display lists reproduce the accepted 216-scanline ANTIC contract.
; Commit at the original draw point; key changes invalidate stale preparation.
; 27 rows at a 40-byte stride have distinct low bytes (repeat period 32), so
; this low-byte identity binds the complete physical destination, including wrap.
commit_prepared_hull_row:
    lda CAPITAL_SECTOR_STATE
    cmp PREPARED_HULL_SECTOR
    bne @miss
    lda corridor_phase
    cmp PREPARED_HULL_LO
    bne @miss
    lda CORRIDOR_PHASE_HI
    cmp PREPARED_HULL_HI
    bne @miss
    lda PLAYFIELD_ROW_LO
    cmp PREPARED_HULL_RING_LO
    bne @miss
    ; The sole caller has resolved the fixed divider. The two static sides can
    ; share one index, with their last cells outside the loop. An unrotated
    ; hull-only path fails the physical-row key above, without a second flag.
    jsr L2_COMMIT_ROW
    nop
    nop
    nop
    lda PREPARED_HULL_ROW+39
    sta GAMEPLAY_DIVIDER_SCREEN+39
    ldy #7
@sides:
    lda PREPARED_HULL_ROW,y
    sta GAMEPLAY_DIVIDER_SCREEN,y
    lda PREPARED_HULL_ROW+31,y
    sta GAMEPLAY_DIVIDER_SCREEN+31,y
    dey
    bpl @sides
    rts
@miss:
    jmp draw_hull_row

; Main-menu background stars, the one-shot half. This pair and the two bytes
; draw_main_menu_scene spends reaching it fit inside the alignment padding that
; already precedes the display list below, and the fourteen bytes the list
; itself grew fit inside the padding in front of options_display_list - so
; ENTITY_CODE does not grow, no address past $9500 moves, and MAIN is
; byte-identical. Both run with display DMA off, once per menu entry.
.segment "MENU_CODE"
build_menu_star_glyphs:
    ; Eight one-dot glyphs over the cleared frontend charset codes 64-71: four
    ; dot positions in bit pair 01 (COLPF0 $0E white) and the same four in bit
    ; pair 11 (COLPF2 $84 steel), so steel sits exactly MENU_STAR_DIM_BIT above
    ; white and a twinkling star dims with one ORA.
    ldx #$03
@star_glyph:
    ldy menu_star_shape_offset,x
    lda menu_star_shape_white,x
    sta FRONTEND_CHARSET+MENU_STAR_GLYPH_BASE*8,y
    lda menu_star_shape_steel,x
    sta FRONTEND_CHARSET+(MENU_STAR_GLYPH_BASE+4)*8,y
    dex
    bpl @star_glyph
; Falls through. clear_screen has already blanked $4000-$43FF, so every cell
; that is not a star already holds the blank screen code.
draw_menu_stars:
    ldx #MENU_STAR_COUNT-1
@star:
    lda menu_star_glyph,x
    lsr
    lsr
    lsr
    and #$03                    ; the screen page, 0-2
    ora #>SCREEN
    sta dst_ptr+1
    lda menu_star_screen_low,x
    sta dst_ptr
    lda menu_star_glyph,x
    and #MENU_STAR_GLYPH_MASK   ; drop the page bits
    ldy #$00
    sta (dst_ptr),y
    dex
    bpl @star
    rts

c1_build_menu_star_glyphs_end:
.segment "ENTITY_CODE"
c1_free_build_menu_star_glyphs:
    .res c1_build_menu_star_glyphs_end - build_menu_star_glyphs, $00
c1_free_build_menu_star_glyphs_end:
; L1-02: retain the original per-frame ENTITY_CODE addresses. Empty menu
; slots compress cheaply; no CPU executes these reserved bytes.
.align $100
    .res 120, $00                ; 65-B main list + gap + 54-B options tables
.segment "MENU_OVERLAY"
main_menu_display_list:
    .byte $44,<(SCREEN+MAIN_MENU_STAR_ROW_0),>(SCREEN+MAIN_MENU_STAR_ROW_0)
    .byte $44,<(SCREEN+MAIN_MENU_STAR_ROW_1),>(SCREEN+MAIN_MENU_STAR_ROW_1)
    .byte $70                    ; clearance row above the title
    .byte $47,<SCREEN,>SCREEN
    .byte $44,<(SCREEN+20),>(SCREEN+20)
    .byte $44,<(SCREEN+60),>(SCREEN+60)
    .byte $44,<(SCREEN+100),>(SCREEN+100)
    .byte $44,<(SCREEN+140),>(SCREEN+140)
    .byte $70,$46,<(SCREEN+180),>(SCREEN+180),$70
    .byte $56,<(SCREEN+199),>(SCREEN+199),$70   ; VS65-121: OPTIONS, HSCROL half a cell
    .byte $46,<(SCREEN+220),>(SCREEN+220),$70
    .byte $46,<(SCREEN+240),>(SCREEN+240)
    .byte $70                    ; clearance row under EXIT
    .byte $44,<(SCREEN+MAIN_MENU_STAR_ROW_2),>(SCREEN+MAIN_MENU_STAR_ROW_2)
    .byte $44,<(SCREEN+MAIN_MENU_STAR_ROW_3),>(SCREEN+MAIN_MENU_STAR_ROW_3)
    .byte $44,<(SCREEN+MAIN_MENU_STAR_ROW_4),>(SCREEN+MAIN_MENU_STAR_ROW_4)
    .byte $C4,<(SCREEN+260),>(SCREEN+260)
    .byte $42,<(SCREEN+300),>(SCREEN+300)
    .byte $70                    ; clearance row under the hint
    .byte $44,<(SCREEN+MAIN_MENU_STAR_ROW_5),>(SCREEN+MAIN_MENU_STAR_ROW_5)
    .byte $44,<(SCREEN+MAIN_MENU_STAR_ROW_6),>(SCREEN+MAIN_MENU_STAR_ROW_6)
    .byte $70
main_menu_display_list_jvb:
    .byte $41
    .word main_menu_display_list
main_menu_display_list_end:

; OPTIONS tables are part of the checked menu run at $0C00-$117F.
; They are read only after MAIN MENU has reloaded that run.
options_persistent_tables_start:
; Owner names (how-to-play.md): ROOKIE / PILOT / ACE, easiest first. Six
; cells each, right-aligned; the internal DIFFICULTY_EASY/MEDIUM/HARD symbols
; and their order are unchanged.
difficulty_value_table:
    .byte CH_FRONT_A+17|ANTIC67_COLOR_PF1,CH_FRONT_A+14|ANTIC67_COLOR_PF1,CH_FRONT_A+14|ANTIC67_COLOR_PF1
    .byte CH_FRONT_A+10|ANTIC67_COLOR_PF1,CH_FRONT_A+8|ANTIC67_COLOR_PF1,CH_FRONT_A+4|ANTIC67_COLOR_PF1
    .byte CH_FRONT_SPACE,CH_FRONT_A+15|ANTIC67_COLOR_PF1,CH_FRONT_A+8|ANTIC67_COLOR_PF1
    .byte CH_FRONT_A+11|ANTIC67_COLOR_PF1,CH_FRONT_A+14|ANTIC67_COLOR_PF1,CH_FRONT_A+19|ANTIC67_COLOR_PF1
    .byte CH_FRONT_SPACE,CH_FRONT_SPACE,CH_FRONT_SPACE
    .byte CH_FRONT_A|ANTIC67_COLOR_PF1,CH_FRONT_A+2|ANTIC67_COLOR_PF1,CH_FRONT_A+4|ANTIC67_COLOR_PF1
difficulty_value_table_end:

options_label_sources:
    .word option_label_sound,option_label_music,option_label_difficulty,option_label_back

option_label_sound:
    .byte CH_FRONT_A+18,CH_FRONT_A+14,CH_FRONT_A+20,CH_FRONT_A+13,CH_FRONT_A+3,0
option_label_music:
    .byte CH_FRONT_A+6,CH_FRONT_A,CH_FRONT_A+12,CH_FRONT_A+4,CH_FRONT_GAP
    .byte CH_FRONT_A+12,CH_FRONT_A+20,CH_FRONT_A+18,CH_FRONT_A+8,CH_FRONT_A+2,0
option_label_difficulty:
    .byte CH_FRONT_A+3,CH_FRONT_A+8,CH_FRONT_A+5,CH_FRONT_A+5,CH_FRONT_A+8
    .byte CH_FRONT_A+2,CH_FRONT_A+20,CH_FRONT_A+11,CH_FRONT_A+19,CH_FRONT_A+24,0
options_persistent_tables_end:

    .assert options_persistent_tables_end <= $1180, error, "OPTIONS tables exceed menu overlay"

.segment "ENTITY_CODE"

integration_pickup_pending_tick:
    dec ENTITY_TIMER+WEAPON_PICKUP_SLOT
    bne @done
    ldx #DIRECTOR_HAZARD_PICKUP
    jsr DIRECTOR_REQUEST
    bcs @reveal
    lda #DIRECTOR_RETRY_FRAMES
    sta ENTITY_TIMER+WEAPON_PICKUP_SLOT
@done:
    rts
@reveal:
    jmp integration_pickup_reveal_body

; Roadmap 4.6 step 2 retired the Interceptor request's phase selector here.
; It wrote
; DIRECTOR_STATE_PHASE, which is the Director's SECTOR INDEX now: forcing a
; policy would have forced a different sector's caps and archetype mask on the
; request, which is exactly the coupling the level data exists to remove.

; The deferred starfield staging moved to the bootstrap prefix in roadmap
; 4.5M-M1 (stage_starfield_stream, two exact-window copies). These 15 bytes
; held the former three 960-byte screen copies and their pad; they stay
; reserved so every following reviewed ENTITY entry point keeps its address.
    .res 3                     ; 12 B reclaimed for the resident contact gate

; All module and prow boundaries leave this inner corridor open. Carry set is
; therefore a complete proof that the player cannot contact either capital
; hull; carry clear asks the exact source-row resolver to handle an edge case.
player_inside_universal_hull_corridor:
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_DRAIN
    bcs @base
    jmp L2_CONTACT             ; only valid capital states 0..4 reach L2
@base:
    bit scroll_accumulator    ; safe timing pad: SPACE cost vs main is -2
    lda player_x
    cmp #$54
    bcc @edge
    adc #6
    cmp #$AC
    bcs @edge
    sec
    rts
@edge:
    clc
    rts

; Only immutable source cells are prepared. Difficulty is immutable throughout
; gameplay (including pause); restart invalidates after init_screen. The key
; binds both capital owners' shared 16-bit row, section and recycled ring row.
prepare_next_hull_row:
    lda CAPITAL_SECTOR_STATE
    ; COMBAT is the measured peak and both source projections exist throughout
    ; it. Entry/exit edges retain the raw path, which can leave a boundary star
    ; untouched when one owner has no source row.
    cmp #CAPITAL_HULL_STATE_COMBAT
    bne @done
    sta PREPARED_HULL_SECTOR
    lda corridor_phase
    sta PREPARED_HULL_LO
    lda CORRIDOR_PHASE_HI
    sta PREPARED_HULL_HI
    lda PLAYFIELD_ROW_LO+PLAYFIELD_RING_ROWS-1
    sta PREPARED_HULL_RING_LO
    jmp prepare_hull_cells
@done:
    rts

prepare_hull_cells:
    lda #<PREPARED_HULL_ROW
    sta dst_ptr
    lda #>PREPARED_HULL_ROW
    sta dst_ptr+1
    jmp draw_hull_row

.segment "ENTITY_CODE"
.align $100
; A = low BCD award, Y = high BCD award for the summary's two-byte bonus.
; Keep X intact and return with decimal mode clear. Saturate on the carry
; out of a leading 9 so every consumer sees a valid five-digit score.
score_add_bcd_low:
    ldy #0
score_add_bcd:
    sed
    clc
    adc score_bcd_lo
    sta score_bcd_lo
    tya
    adc score_bcd_hi
    sta score_bcd_hi
    bcs @carry
    cld
    rts
@carry:
    jmp score_add_carry

; Y = leading digit, A = high BCD byte, X = low BCD byte.
draw_summary_bcd_score:
        pha
        tya
        ldy #(SUMMARY_VALUE_END - 4)
        jsr draw_top_score_digit
        pla
        jsr draw_top_score_bcd_byte
        txa
        jmp draw_top_score_bcd_byte

; Campaign rank insertion shifts the three score columns before its initials.
shift_top_score:
    lda TOP_SCORE_TABLE_LO - 1,x
    sta TOP_SCORE_TABLE_LO,x
    lda TOP_SCORE_TABLE_HI - 1,x
    sta TOP_SCORE_TABLE_HI,x
    lda TOP_SCORE_TABLE_TOP - 1,x
    sta TOP_SCORE_TABLE_TOP,x
    rts

    .res 151 - (* - score_add_bcd_low), $00 ; the retired frontend lists

.segment "MENU_OVERLAY"
options_display_list:
    ; VS65-121: the title row has the HSCROL bit (LMS SCREEN: column 7 shows
    ; half a cell right of column 6); BACK continues DIFFICULTY's scan
    ; without an LMS, the two bytes the main menu's longer hint needs.
    .byte $70,$70,$70,$57,<SCREEN,>SCREEN,$70
    .byte $44,<(SCREEN+20),>(SCREEN+20)
    .byte $46,<(SCREEN+60),>(SCREEN+60),$70
    .byte $46,<(SCREEN+80),>(SCREEN+80),$70
    .byte $46,<(SCREEN+100),>(SCREEN+100),$70
    .byte $06
    .byte $44,<(SCREEN+140),>(SCREEN+140)
    .repeat 8
        .byte $70
    .endrepeat
    .byte $C4,<(SCREEN+180),>(SCREEN+180)
    .byte $42,<(SCREEN+220),>(SCREEN+220),$70,$70,$70
    .byte $41
    .word options_display_list
options_display_list_end:

top_scores_display_list:
    .byte $70,$70,$70,$47,<SCREEN,>SCREEN
    .byte $44,<(SCREEN+20),>(SCREEN+20)
    .byte $46,<(SCREEN+60),>(SCREEN+60)
    .repeat 10, I
        .byte $46,<(SCREEN+80+I*20),>(SCREEN+80+I*20)
    .endrepeat
    .byte $44,<(SCREEN+280),>(SCREEN+280)
    .repeat 6
        .byte $70
    .endrepeat
    .byte $46,<(SCREEN+320),>(SCREEN+320),$70,$70,$70
    .byte $41
    .word top_scores_display_list
top_scores_display_list_end:

game_over_display_list:
    .byte $70,$70,$70,$47,<SCREEN,>SCREEN,$70
    .byte $46,<(SCREEN+20),>(SCREEN+20)
    .byte $44,<(SCREEN+40),>(SCREEN+40),$70
    .byte $46,<(SCREEN+80),>(SCREEN+80),$70
    .byte $46,<(SCREEN+100),>(SCREEN+100),$70
    .byte $44,<(SCREEN+120),>(SCREEN+120)
    .repeat 6
        .byte $70
    .endrepeat
    .byte $46,<(SCREEN+160),>(SCREEN+160)
    .repeat 6
        .byte $70
    .endrepeat
    .byte $41
    .word game_over_display_list
game_over_display_list_end:

; Legacy confirmation/pause screens remain in ANTIC 2.
.segment "ENTITY_CODE"
frontend_text_display_list:
    .byte $70,$70,$70
    .byte $42,<SCREEN,>SCREEN      ; ANTIC 2 + LMS
    .repeat 23
        .byte $02
    .endrepeat
    .byte $41
    .word frontend_text_display_list

frontend_display_lists_end:

    .assert (main_menu_display_list & $FC00) = ((main_menu_display_list_end-1) & $FC00), error, "main menu display list crosses an ANTIC 1 KiB boundary"
    .assert (options_display_list & $FC00) = ((options_display_list_end-1) & $FC00), error, "options display list crosses an ANTIC 1 KiB boundary"
    .assert (top_scores_display_list & $FC00) = ((top_scores_display_list_end-1) & $FC00), error, "TOP SCORES display list crosses an ANTIC 1 KiB boundary"
    .assert (game_over_display_list & $FC00) = ((game_over_display_list_end-1) & $FC00), error, "Game Over display list crosses an ANTIC 1 KiB boundary"

.segment "RODATA"

; ANTIC 4 character set. Each byte stores four two-bit pixels.
; Pixel values: 0=black, 1=white, 2=steel blue, 3=COLPF2 or COLPF3 when
; bit 7 of the screen code is set. The frontend sets COLPF3 to Kawasaki
; green; gameplay restores red before enabling DMA.
charset_data:
    ; 0: space
    .byte $00,$00,$00,$00,$00,$00,$00,$00
    ; 1-4: structural tiles; 5: low intact HULL plate
    .byte $AA,$AA,$AA,$AA,$AA,$AA,$AA,$AA
    .byte $A0,$80,$80,$80,$80,$80,$80,$A0
    .byte $AA,$82,$92,$82,$82,$92,$82,$AA
    .byte $82,$28,$28,$82,$82,$28,$28,$82
    .byte $00,$00,$00,$00,$3C,$7E,$FF,$7E   ; M6 stage 1b: the HUD's first row blank
    ; 6-8: structural tiles; glyph 7 becomes the BOOST cell in HUD. VS65-124
    ; (critic round 6 #8): a hollow 6x5 box on the letters' baseline (rows
    ; 3-7) in place of the 2x7 bar, so `B` and its cells stop reading "BIIII".
    ; Only the HUD shows code 7 (copy_hud_charset; no screen writes it).
    .byte $AA,$82,$82,$82,$82,$82,$82,$AA
    .byte $00,$00,$00,$7E,$42,$42,$42,$7E
    .byte $AA,$A8,$A8,$AA,$AA,$8A,$8A,$AA
    ; 9: HUD separator
    .byte $00,$00,$00,$00,$00,$00,$00,$AA
    ; 10: bright star
    .byte $00,$00,$10,$54,$10,$00,$00,$00
    ; 11: menu selection marker; 12: low cracked HULL plate
    .byte $C0,$F0,$FC,$FF,$FC,$F0,$C0,$00
    .byte $00,$00,$00,$3C,$42,$5A,$24,$FF
    ; 13: dash, 14: dim star, 15: slash
    .byte $00,$00,$00,$55,$00,$00,$00,$00
    .byte $00,$00,$00,$00,$00,$10,$00,$00
    .byte $01,$01,$04,$04,$10,$10,$40,$40
charset_fixed_frontend_end:

    ; 16-46: PlayerFighter projectile phases 5-35. Gameplay uses a dedicated HUD
    ; charset, so these former font cells can be canonical projectile storage.
    EMIT_PLAYER_FIGHTER_PROJECTILE_GLYPHS_TAIL
    ; 47-51: five preserved source phases copied over frontend graphics 11-15
    ; only after the frontend charset has captured those accepted glyphs.
player_fighter_projectile_glyph_head:
    EMIT_PLAYER_FIGHTER_PROJECTILE_GLYPHS_HEAD
player_fighter_projectile_glyph_head_end:
    .assert player_fighter_projectile_glyph_head_end-player_fighter_projectile_glyph_head = 5*8, error, "PlayerFighter projectile head source changed"
    ; 52-58: compact loader-display-list stream plus unused tail. It is decoded
    ; over the consumed bitmap source before loader DMA is enabled.
loader_display_list_lzss:
    EMIT_LOADER_DISPLAY_LIST_LZSS
    ; Gameplay-only tables share the fixed unused charset-source tail. The
    ; source remains resident below PMG RAM after the loader completes.
    ; Last frame first. A 0 (black) entry reaches the same black through
    ; update_sound's restore paths, after damage_timer has been cleared.
enemy_fighter_flash_colors:
    .byte GAMEPLAY_BACKGROUND_COLOR,GAMEPLAY_BACKGROUND_COLOR,GAMEPLAY_BACKGROUND_COLOR
    .byte GAMEPLAY_BACKGROUND_COLOR,GAMEPLAY_BACKGROUND_COLOR,GAMEPLAY_BACKGROUND_COLOR
player_death_flash_colors:
    .byte GAMEPLAY_BACKGROUND_COLOR,GAMEPLAY_BACKGROUND_COLOR,FLASH_EMBER_DIM
    .byte FLASH_EMBER_DIM,FLASH_EMBER,FLASH_EMBER
flash_color_tables_end:
    ; Plasma FX: update_transient_effects reads slots 1-4 only (the core never
    ; moves), so each table's slot-0 byte is the byte before it. That pays for
    ; the enemy flash's two new frames inside this fixed tail.
    ; B1.1 item b: an asymmetric spread (HPOS and lines a frame, slots 1-4),
    ; so the break-up no longer reads as a box around a point. The fastest
    ; step is EFFECT_FRAGMENT_LOCAL_X/Y_SPEED.
effect_fragment_vx = *-1
    .byte <-1,EFFECT_FRAGMENT_LOCAL_X_SPEED,<-EFFECT_FRAGMENT_LOCAL_X_SPEED,1
effect_fragment_vy = *-1
    .byte <-1,<-1,1,EFFECT_FRAGMENT_LOCAL_Y_SPEED
    ; All but one byte of the fixed cells 0-58 are occupied above. Keep the
    ; final source pad literal so the source-asset preview parser can reproduce
    ; the canonical charset; the following size assertion remains authoritative.
    .repeat $01
        .byte $00
    .endrepeat

    .assert * - charset_data = CAPITAL_HULL_GLYPH_BASE*8, error, "capital hull glyph base changed"
capital_hull_glyphs:
    EMIT_CAPITAL_HULL_GLYPHS
capital_hull_glyphs_end:
    .assert capital_hull_glyphs_end - capital_hull_glyphs = CAPITAL_HULL_GLYPH_COUNT*8, error, "capital hull glyph count changed"

; The compact frontend glyph source still resides in unused gameplay charset
; bytes after the capital-hull allocation. Runtime expands it to $4800.
frontend_glyph_source:
frontend_glyph_rows:
    EMIT_FRONTEND_H31_FONT_ROWS
frontend_glyph_rows_end:

    .assert frontend_glyph_rows_end - frontend_glyph_rows = FRONTEND_GLYPH_COUNT*7, error, "frontend glyph source size changed"
    .repeat $400-(*-charset_data)
        .byte $00
    .endrepeat
charset_data_end:
    .assert charset_data_end - charset_data = $400, error, "gameplay charset image must remain 1024 bytes"

; Screen stream: screen address, zero-terminated ASCII; $FF ends a screen.
.segment "MENU_OVERLAY"
frontend_screen_records:
main_menu_screen_data:
    .word SCREEN+MAIN_MENU_TITLE_OFFSET+MAIN_MENU_TITLE_COLUMN
    .byte MAIN_MENU_TITLE_TEXT,0
    .word SCREEN+MAIN_MENU_OPTION_0_OFFSET+5
    .byte "START GAME",0
    .word SCREEN+MAIN_MENU_OPTION_1_OFFSET+6
    .byte "OPTIONS",0
    .word SCREEN+MAIN_MENU_OPTION_2_OFFSET+5
    .byte "TOP SCORES",0
    .word SCREEN+MAIN_MENU_OPTION_3_OFFSET+8
    .byte "EXIT",0
    .word SCREEN+MAIN_MENU_HINT_OFFSET+7
    .byte "UP/DOWN MOVE   FIRE SELECT",0
    .byte $FF

options_screen_data:
    .word SCREEN+OPTIONS_TITLE_OFFSET+OPTIONS_TITLE_COLUMN
    .byte "OPTIONS",0
    .word SCREEN+OPTIONS_HINT_OFFSET+8
    .byte "L/R CHANGE   FIRE SELECT",0
    .byte $FF

top_scores_screen_data:
    .word SCREEN+TOP_TITLE_OFFSET+5
    .byte "TOP SCORES",0
    .word SCREEN+TOP_HEADER_OFFSET+2
    .byte "RANK",0
    .word SCREEN+TOP_HEADER_OFFSET+11
    .byte "SCORE",0
    .word SCREEN+TOP_FOOTER_OFFSET+6
    .byte "FIRE BACK",0
    .byte $FF

exit_screen_data:
    .word SCREEN+7*40+15
    .byte "EXIT GAME?",0
    .word SCREEN+13*40+14
    .byte "NO",0
    .word SCREEN+13*40+23
    .byte "YES",0
    .byte $FF

ended_screen_data:
    .word SCREEN+9*40+11
    .byte "VOID STRIKE 65 ENDED",0
    .word SCREEN+13*40+9
    .byte "PRESS RESET: RESTART",0
    .byte $FF

game_over_screen_data:
    .word SCREEN+GAME_OVER_TITLE_OFFSET+5
    .byte "GAME OVER",0
    .word SCREEN+GAME_OVER_SUBTITLE_OFFSET+3
    .byte "COMBAT RECORD",0
    .word SCREEN+GAME_OVER_SCORE_ROW_OFFSET+1
    .byte "SCORE",0
    .word SCREEN+GAME_OVER_TOP_ROW_OFFSET+1
    .byte "TOP SCORE",0
    .word SCREEN+GAME_OVER_FOOTER_OFFSET+1
    .byte "FIRE TO CONTINUE",0
    .byte $FF

; Main-menu ANTIC 6 rows, then ANTIC 2 options and exit choices.
frontend_marker_positions:
    .word SCREEN+MAIN_MENU_OPTION_0_OFFSET+4
    .word SCREEN+MAIN_MENU_OPTION_1_OFFSET+5
    .word SCREEN+MAIN_MENU_OPTION_2_OFFSET+4
    .word SCREEN+MAIN_MENU_OPTION_3_OFFSET+7
    .word SCREEN+OPTIONS_SOUND_OFFSET, SCREEN+OPTIONS_MUSIC_OFFSET
    .word SCREEN+OPTIONS_DIFFICULTY_OFFSET, SCREEN+OPTIONS_BACK_OFFSET

frontend_screen_records_end:
    .assert frontend_screen_records_end - frontend_screen_records < $0200, error, "frontend screen data exceeds compact budget"

; Hull set v1 step 2. The enemy half of the hull is LEVEL data: the region's
; packed map, codebook, seven surface glyphs and collision boundaries travel in
; the level image and are published here, once, at gameplay start on the loader
; screen. The 160 B the resident enemy packed map occupied are kept in place —
; this routine and its named slack — so no CODE, RODATA or BROADSIDE label
; moves and no indexed read changes which side of a page it lands on.
.segment "RODATA"
publish_level_hull_style:
    ldx #(CAPITAL_HULL_LEVEL_GLYPH_BYTES-1)
@glyph:
    lda LEVEL_HULL_BLOCK_GLYPHS,x
    sta CHARSET+CAPITAL_HULL_ENEMY_SURFACE_BASE*8,x
    dex
    bpl @glyph
    ldx #(CAPITAL_HULL_SEGMENT_ROWS-1)
@boundary:
    lda LEVEL_HULL_BLOCK_BOUNDARIES,x
    sta enemy_collision_boundaries,x
    dex
    bpl @boundary
    lda LEVEL_HULL_BLOCK_ALLIED_COLPF1
    sta gameplay_dli_allied_colpf1_load+1
    jmp unpack_capital_hull_maps
publish_level_hull_style_end:

; The rest of the retired map's range, held deliberately rather than closed:
; closing it slides every later CODE/RODATA address and has cost the heaviest
; frame 17 cycles before (docs/STATUS.md, "Zero resident bytes").
; L1 reclaims the old 129-byte address pin after menu data leaves MAIN.

; These runtime-live PMG masks end at $363F.  The boot-only loader display
; list lives in the later PMG page while PMG DMA is disabled, so publication
; cannot corrupt the renderer tables.
missile_masks:
    .byte $0C,$30,$C0
missile_clear_masks:
    .byte $F3,$CF,$3F
missile_double_size_bits:
    .byte $04,$10,$40
missile_quad_size_bits:
    .byte $0C,$30,$C0

.segment "BROADSIDE"

; This segment is loaded transiently at $4000 and copied to $5E10 before the
; loader bitmap is unpacked. Runtime labels therefore use their reclaimed-RAM
; addresses while XEX and ATR remain one consecutive boot payload.
allied_hull_packed_map:
    EMIT_ALLIED_HULL_PACKED_MAP
allied_hull_codebook:
    EMIT_ALLIED_HULL_CODEBOOK
; The enemy codebook is level data now (it travels in the hull block); its
; sixteen resident bytes are held as a BROADSIDE reserve so that no later
; BROADSIDE label moves.
enemy_hull_codebook_reserve:
    .res 16
capital_hull_turrets:
    EMIT_CAPITAL_HULL_TURRETS
capital_hull_turrets_end:
    .assert capital_hull_turrets_end - capital_hull_turrets = CAPITAL_HULL_TURRET_COUNT*CAPITAL_HULL_TURRET_RECORD_BYTES, error, "capital hull turret metadata changed"
broadside_schedule:
    EMIT_BROADSIDE_SCHEDULE
world_scroll_rates:
    EMIT_WORLD_SCROLL_RATES
hull_scroll_rates:
    EMIT_HULL_SCROLL_RATES

.segment "BROADSIDE"
allied_collision_boundaries:
    EMIT_ALLIED_COLLISION_BOUNDARIES
enemy_collision_boundaries:
    EMIT_ENEMY_COLLISION_BOUNDARIES

.segment "BROADSIDE"
allied_sector_module_sources:
    EMIT_ALLIED_SECTOR_MODULE_SOURCES
enemy_sector_module_sources:
    EMIT_ENEMY_SECTOR_MODULE_SOURCES
; Roadmap 4.6 step 4 (docs/plans/director-4.6.md §2.4): the two 60-B module
; sequences moved into each level's HullGeometry page at $AC08/$AC80, where the
; resolvers above read them. Their 120 resident bytes are held as a zero pin,
; as enemy_hull_codebook_reserve is, so that no later BROADSIDE label moves.
;
; The rotate gate for Heavy break-ups (docs/plans/m3-waves-heavy.md §9) spends
; the pin's head on world_rotate_due; the pin keeps its label and its length,
; so nothing after it moves.
hull_sequence_reserve:
; world_rotate_due - A = 1 when this frame's update_starfield will rotate the
; ring, 0 otherwise. The Heavy break-up claim asks it from inside
; handle_collisions, before update_starfield has run, where the rotate marker
; still names an earlier frame. It makes update_starfield's own sum early: the
; fighter branch takes world_scroll_rates*2, the capital branch
; hull_scroll_rates, and the asserts at the head of this file make the two
; equal on every difficulty; nothing between handle_collisions and
; update_starfield writes scroll_accumulator. 17 B, 33-34 cycles with the
; jsr. The carry goes into A through adc, not rol: no shipped path uses rol,
; and the JS NMOS core every build-time cycle measurement runs on has none.
; Gameplay runs with the decimal flag clear (add_archetype_score's sed is
; always closed by its cld).
world_rotate_due:
    lda L2_SCROLL_RATE
    bit scroll_accumulator    ; two 2-B/3-cycle reads retain the exact 7-B pin
    bit scroll_accumulator    ; flags overwritten below; no per-Light overhead
    clc
    adc scroll_accumulator
    cmp #HULL_SCROLL_RATE_DENOMINATOR
    lda #$00
    adc #$00
    rts
world_rotate_due_end:
.assert world_rotate_due = WORLD_ROTATE_DUE, lderror, "world_rotate_due moved: set WORLD_ROTATE_DUE in src/hybrid/c-asm-abi.s to its new address"
; H1: preserve pursuit on every normal/held frame, skip descent by C's mask.
; Opposite parity for P1/P2. No original CODE or STARFIELD entry grows.
raider_gate:
    lda HEAVY_ARMOURED
    beq @rate
    jsr HEAVY_ARMOURED_TICK
    bmi @done
    bne @pursue
@rate:
    txa
    eor frame_counter
    and HEAVY_DESCENT_MASK
    beq @move
@pursue:
    lda ENEMY_X,x
    sta enemy_x
    lda ENEMY_VELOCITY_X,x
    sta enemy_velocity_x
    lda ENEMY_MOVE_ACCUMULATOR,x
    sta INTERCEPTOR_MOVE_ACCUMULATOR
    jsr update_interceptor_soft_pursuit
    ldx ENEMY_TARGET_SLOT
    lda enemy_x
    sta ENEMY_X,x
    lda enemy_velocity_x
    sta ENEMY_VELOCITY_X,x
    lda INTERCEPTOR_MOVE_ACCUMULATOR
    sta ENEMY_MOVE_ACCUMULATOR,x
@done:
    rts
@move:
    jmp update_enemy_slot_motion_loaded
raider_gate_end:
.assert ENEMY_HP = HEAVY_ABI_HP, lderror, "M3-H HP ABI moved"
.assert ENEMY_X = HEAVY_ABI_X, lderror, "M3-H X ABI moved"
.assert ENEMY_Y = HEAVY_ABI_Y, lderror, "M3-H Y ABI moved"
.assert player_x = HEAVY_ABI_PLAYER_X, lderror, "M3-H player ABI moved"
.assert ENEMY_ARCHETYPE = HEAVY_ABI_SHAPE, lderror, "M3-H shape ABI moved"
.assert enemy_body_data = HEAVY_ABI_BODY_DATA, lderror, "M3-H body data ABI moved"
.assert enemy_frame_heights = HEAVY_ABI_FRAME_HEIGHTS, lderror, "M3-H height data ABI moved"
    .res 120-(*-hull_sequence_reserve), $00
.assert LEVEL_GEOMETRY_SEQUENCE_BYTES = CAPITAL_HULL_SECTOR_MODULE_COUNT, error, "the level page's sequences must cover the 960-row coordinate"

.segment "BROADSIDE"
allied_prow_occupancy_masks:
    EMIT_ALLIED_PROW_OCCUPANCY_MASKS
enemy_prow_occupancy_masks:
    EMIT_ENEMY_PROW_OCCUPANCY_MASKS
allied_prow_collision_boundaries:
    EMIT_ALLIED_PROW_COLLISION_BOUNDARIES
enemy_prow_collision_boundaries:
    EMIT_ENEMY_PROW_COLLISION_BOUNDARIES

.segment "BROADSIDE"
capital_explosion_phases:
    EMIT_CAPITAL_EXPLOSION_PHASES
capital_explosion_sound_frequency:
    EMIT_CAPITAL_EXPLOSION_SOUND_FREQUENCY
capital_explosion_sound_control:
    EMIT_CAPITAL_EXPLOSION_SOUND_CONTROL

.segment "BROADSIDE"
capital_explosion_phase_offsets:
    .byte 0,9,18,27,36,45
explosion_backup_offsets:
    .byte 0,9
turret_record_offsets:
    .byte $00,$07

.segment "RODATA"

.segment "MENU_OVERLAY"
top_score_row_template:
    .byte CH_FRONT_SPACE,CH_FRONT_SPACE,CH_FRONT_ZERO,CH_FRONT_ZERO
    .byte CH_FRONT_SPACE,CH_FRONT_SPACE,CH_FRONT_SPACE,CH_FRONT_SPACE
    .byte CH_FRONT_PIPE|ANTIC67_COLOR_PF2   ; VS65-145: cell 8, a space after the rank
    .byte CH_FRONT_SPACE,CH_FRONT_SPACE,CH_FRONT_SPACE
    .byte CH_FRONT_ZERO,CH_FRONT_ZERO
    .byte CH_FRONT_ZERO,CH_FRONT_ZERO,CH_FRONT_ZERO
    .byte CH_FRONT_SPACE,CH_FRONT_SPACE,CH_FRONT_SPACE

; Fixed HULL units derived from MAX HULL=10. Player/debris contact indexes
; this table once; no runtime percentage calculation or persistent state exists.
.segment "RODATA"
debris_contact_damage_by_difficulty:
    .byte DEBRIS_DAMAGE_EASY,DEBRIS_DAMAGE_MEDIUM,DEBRIS_DAMAGE_HARD

.segment "BROADSIDE"

.segment "MENU_CODE"
options_label_destinations:
    .word SCREEN+OPTIONS_SOUND_OFFSET,SCREEN+OPTIONS_MUSIC_OFFSET
    .word SCREEN+OPTIONS_DIFFICULTY_OFFSET,SCREEN+OPTIONS_BACK_OFFSET



option_label_back:
    .byte CH_FRONT_A+1,CH_FRONT_A,CH_FRONT_A+2,CH_FRONT_A+10,0



c1_options_data_end:
.segment "BROADSIDE"
c1_free_options_data:
    .res c1_options_data_end - options_label_destinations, $00
c1_free_options_data_end:
; Pause records stay in the relocated runtime block. They use the same compact
; ASCII stream and frontend charset as the existing text screens.
pause_screen_data:
    .word SCREEN+4*40+17
    .byte "PAUSED",0
    .word SCREEN+9*40+16
    .byte "RESUME",0
    .word SCREEN+12*40+12
    .byte "GAME MUSIC: OFF",0
    .word SCREEN+15*40+14
    .byte "QUIT TO MENU",0
    .word SCREEN+20*40+13
    .byte "OPTION RESUME",0
    .byte $FF

pause_quit_screen_data:
    .word SCREEN+7*40+13
    .byte "QUIT TO MENU?",0
    .word SCREEN+13*40+14
    .byte "NO",0
    .word SCREEN+13*40+23
    .byte "YES",0
    .word SCREEN+19*40+14
    .byte "FIRE SELECT",0
    .byte $FF

init_broadside:
    ldx #$07
@copy_shell_glyphs:
    lda CAPITAL_SHELL_GLYPH_SOURCE,x
    sta CHARSET+CAPITAL_SHELL_LEFT_GLYPH*8,x
    ; The nose keeps the body's faction selector when shifted left.
    and #$3F
    asl
    asl
    sta CHARSET+CAPITAL_SHELL_RIGHT_GLYPH*8,x
    dex
    bpl @copy_shell_glyphs
    lda #$00
    sta CORRIDOR_PHASE_HI
    sta HULL_DRAW_ROW_LO
    sta HULL_DRAW_ROW_HI
    ldx #(CAPITAL_HULL_TURRET_COUNT-1)
@clear_muzzles:
    sta MUZZLE_ROW_DOMAIN,x
    sta MUZZLE_VISIBLE_ROW,x
    sta MUZZLE_SCREEN_LO,x
    sta MUZZLE_SCREEN_HI,x
    sta BROAD_TURRET_FIRED,x    ; VS65-185: was its own loop (-5 B, the shell head's +3)
    dex
    bpl @clear_muzzles
    ldx #(BROAD_STATE_END-BROAD_STATE_BASE)-1
@clear_state:
    sta BROAD_STATE_BASE,x
    dex
    bpl @clear_state
    ldx #(BROADSIDE_SLOT_COUNT-1)
@clear_flash:
    sta BROAD_FLASH_TIMER,x
    sta PLAYFIELD_BROAD_ROW,x
    sta BROAD_RASTER_TOP,x
    dex
    bpl @clear_flash
    ldx #$01
@clear_ring_explosions:
    sta PLAYFIELD_CAPITAL_EXPLOSION_ROW,x
    dex
    bpl @clear_ring_explosions
    sta CAPITAL_SECTOR_DRAIN_ROWS
    sta PLAYER_CONTACT_ROWS
    sta PLAYER_CONTACT_LEFT
    sta PLAYER_CONTACT_RIGHT
    sta RESPAWN_INVULNERABLE_TIMER
    sta RESPAWN_BLINK_FRAME
    ldx #(ENEMY_ARCHETYPE-CAPITAL_EXPLOSION_TIMER)-1
@clear_explosion_state:
    sta CAPITAL_EXPLOSION_TIMER,x
    dex
    bpl @clear_explosion_state
    lda #PLAYER_ALIVE
    sta PLAYER_LIFECYCLE
    lda #PLAYER_STARTING_LIVES
    sta PLAYER_LIVES
    ; The accepted C lifecycle initialized the authoritative sector byte.
    bit CAPITAL_SECTOR_STATE
    nop
    nop
    lda #PLAYER_HEALTH_UNITS    ; ten 10-point units, directly deriving 100%
    sta BROAD_PLAYER_HEALTH
    lda #BROADSIDE_INITIAL_DELAY
    sta BROAD_SCHEDULE_TIMER
    lda #CAPITAL_HULL_ENGINE_ANIMATION_FRAMES
    sta ENGINE_ANIMATION_TIMER
    lda #$00
    sta ENGINE_ANIMATION_PHASE
    jsr copy_engine_animation_phase
    ; M0 is clear in capital; boss code publishes its own sizes on hand-over.
    lda #BROADSIDE_DOUBLE_SIZES
publish_broadside_missile_sizes:
    sta BROAD_MISSILE_SIZES
    sta SIZEM
    rts
; VS65-198: a broadside warning's missile colour by BROAD_OWNER (0 allied,
; 1 enemy), read by broadside_warning_colour; two of the four pad bytes.
broadside_cap_colours:
    .byte GAMEPLAY_COLPF2, BROADSIDE_WARNING_COLOUR
    .res 2,$00                 ; preserve the following resident addresses (VS65-185: +2)

.segment "BROADSIDE"
update_player_death:
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_DYING
    beq @dying
    cmp #PLAYER_GAME_OVER
    beq update_player_death_game_over_ready
    clc
    rts
@dying:
    ; The dying tick (deferred explosion begin, death timer) lives in the
    ; ENTITY_CODE tail; the seven unused bytes keep BROADSIDE size-neutral.
    jmp player_dying_tick
    .res 7,$EA
update_player_death_finished:
    lda PLAYER_LIVES
    beq @game_over
    jsr respawn_player
    clc
    rts
@game_over:
    lda #PLAYER_GAME_OVER
    sta PLAYER_LIFECYCLE
    jsr insert_top_score
update_player_death_game_over_ready:
    jsr clear_player_collision_latches
    sec
    rts

respawn_player:
    jsr erase_player
    jsr clear_fighter_projectiles
    lda #$00                    ; P3 returns to the capsule's one-clock size
    sta SIZEP3
    lda #PLAYER_RESPAWN_X
    sta player_x
    sta HPOSP0
    lda #PLAYER_RESPAWN_Y
    sta player_y
    lda #PLAYER_HEALTH_UNITS
    sta BROAD_PLAYER_HEALTH
    lda #$00
    sta BROAD_DEATH_TIMER
    sta BROAD_DAMAGE_COOLDOWN
    sta BROAD_DAMAGE_APPLIED
    sta damage_timer
    sta RESPAWN_BLINK_FRAME
    jsr update_hud_status
    jsr clear_player_collision_latches
    lda #RESPAWN_INVULNERABLE_FRAMES
    sta RESPAWN_INVULNERABLE_TIMER
    lda #PLAYER_RESPAWN_INVULNERABLE
    sta PLAYER_LIFECYCLE
    jsr draw_player_for_lifecycle ; VS65-230: the first phase's dim grey
    rts

tick_respawn_invulnerability:
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_RESPAWN_INVULNERABLE
    bne @done
    inc RESPAWN_BLINK_FRAME
    dec RESPAWN_INVULNERABLE_TIMER
    bne @done
    jsr clear_player_collision_latches
    ; VS65-251 (critic VS65-248 G2): the last pulse's rows rewritten in
    ; place (white since the last phase), never erased first - an erase the
    ; beam met before the redraw showed a torn ship for a frame. Its 3 B are
    ; a pad behind the RTS (never executed).
    jsr draw_player
    lda #PLAYER_ALIVE
    sta PLAYER_LIFECYCLE
@done:
    rts
    .res 3

clear_player_collision_latches:
    lda #$00
    sta BROAD_M0_COLLISION
    sta BROAD_P0_COLLISION
    sta BROAD_DAMAGE_APPLIED
    sta HITCLR
    rts

; VS65-134: the former apply_broadside_player_damage entry (lda #2, falling
; through) is now the last step of the difficulty-scaled damage, in the same
; two bytes, so apply_player_damage and every later BROADSIDE address
; (free_broadside_slot $76A7) stay in place. A = 2*difficulty with C=0 (Light
; contact, ENTITY_CODE) or $FE with C = difficulty >= 1 (capital damage, the
; level image's hole B).
apply_scaled_player_damage:
    adc #LIGHT_CONTACT_DAMAGE_EASY

; A is damage in ten-point units. Heavy contact passes the full ten; Light
; contact 3/5/7 and capital shells, hull and island contact 1/2/2 by
; difficulty (LIGHT_CODE); the ordinary hostile pulse passes one. Every damage
; source retains the same lifecycle, cooldown, one-event-per-frame, death and
; respawn gate.
apply_player_damage:
    sta BROAD_WORK_VALUE
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_ALIVE
    bne @done
    ; Shield is a booster-owned gate, not the post-hit cooldown or respawn
    ; lifecycle. The first later collision in this frame is consumed by the
    ; existing one-event latch without changing HULL, LIFE, SCORE or hit SFX.
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    cmp #WEAPON_PICKUP_STATE_SHIELD
.ifdef VS65_GOD_MODE
    bne :+                      ; same-width branch to the shield path
:
.else
    bne @ordinary_damage
.endif
    lda BROAD_DAMAGE_APPLIED
    bne @done
    lda #$01
    sta BROAD_DAMAGE_APPLIED
    rts
@ordinary_damage:
    lda BROAD_DAMAGE_COOLDOWN
    bne @done
    lda BROAD_DAMAGE_APPLIED
    bne @done
    lda #$01
    sta BROAD_DAMAGE_APPLIED
    lda #BROADSIDE_DAMAGE_COOLDOWN
    sta BROAD_DAMAGE_COOLDOWN
    lda BROAD_PLAYER_HEALTH
    beq @done
    sec
    sbc BROAD_WORK_VALUE
    bcs :+
    lda #$00
:
    sta BROAD_PLAYER_HEALTH
    lda #$12
    sta damage_timer
    jsr play_hit_sound
    lda BROAD_PLAYER_HEALTH
    bne @update_hud
    lda #PLAYER_DYING
    sta PLAYER_LIFECYCLE
    jsr clear_transient_effects
    lda PLAYER_LIVES
    beq :+
    jsr CAMPAIGN_DEATH
:
    ; DYING lasts one frame longer than the explosion: the PMG explosion begins
    ; on the first DYING tick (player_dying_tick), so the death frame pays no
    ; erase_player and no first explosion phase, and the explosion still erases
    ; itself in the frame of, and before, the respawn.
    lda #(SHARED_FIGHTER_EXPLOSION_TOTAL+1)
    sta BROAD_DEATH_TIMER
    jsr erase_bullet
    jsr clear_interceptor_pulses
    ; begin_player_fighter_explosion moved to player_dying_tick; this lethal
    ; tail takes the former call's three bytes, so every later BROADSIDE
    ; address (free_broadside_slot $76A7) stays in place.
    jmp update_hud_status
@update_hud:
    jmp update_hud_status
@done:
    rts
attract_death_call = :- - 3    ; JSR immediately before the no-lives target

.segment "BROADSIDE"
; LIFE retains its single numeric cell. HULL is four low plate glyphs while
; whole: an intact quarter is a plate, a spent one the HUD's blank (as BOOST).
; Stored health is still the canonical 0-10 value; this is presentation only.
update_hud_status:
    lda PLAYER_LIVES
    ora #CH_ZERO
    sta SCREEN+HUD_LIFE_DIGIT_OFFSET

    ldx #(HUD_HULL_SEGMENTS-1)
@hull_segment:
    lda BROAD_PLAYER_HEALTH
    cmp hud_hull_segment_thresholds,x
    bcc @damaged
    lda #CH_HUD_HULL_FULL
    bne @store_hull
@damaged:
    ; fix/boss-polish (owner request 2026-10-12): a spent quarter vanishes, as
    ; a spent BOOST cell does - the HUD's blank, its bottom rule kept.
    lda #CH_SPACE
@store_hull:
    sta SCREEN+HUD_HULL_SEGMENTS_OFFSET,x
    dex
    bpl @hull_segment
    rts

; HUD cells 9-13 are the only presentation bytes owned by an active weapon
; booster (journal §BL 2): the B label and four tall energy cells. The 16-bit
; 600-frame gameplay timer remains authoritative. Most frames take the short
; no-change path; only the energy cells change after activation.
update_weapon_booster_hud:
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    cmp #WEAPON_PICKUP_STATE_SHIELD
    bne :+
    jmp WEAPON_ROLES_SHIELD_HUD
:
    lda ENTITY_MOVE_ACCUMULATOR+WEAPON_BOOSTER_SLOT
    beq weapon_hud_low_byte
    jmp WEAPON_ROLES_HUD_HIGH
weapon_hud_three_segments = *
    lda #CH_SPACE
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET+3
    rts
    .res 4,0                    ; keep the HUD publication addresses pinned
weapon_hud_low_byte:
    lda ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    cmp #<(HUD_BOOSTER_QUARTER-1)
    beq weapon_hud_one_segment
    bcs @finished
    and #(HUD_BOOSTER_BLINK_HALF_PERIOD-1)
    cmp #(HUD_BOOSTER_BLINK_HALF_PERIOD-1)
    bne @finished
    lda ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    and #HUD_BOOSTER_BLINK_HALF_PERIOD
    beq @store_blink
    lda #CH_HUD_BOOSTER_FULL
@store_blink:
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET
@finished:
    rts
    .res 4,0                    ; midpoint now reached from the high-byte path
weapon_hud_two_segments = *
    lda #CH_SPACE
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET+2
    rts
weapon_hud_one_segment:
    lda #CH_SPACE
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET+1
    rts

show_weapon_booster_hud:
    ldx #(HUD_BOOSTER_LABEL_CELLS-1)
@label:
    lda hud_booster_label,x
    sta SCREEN+HUD_BOOSTER_OFFSET,x
    dex
    bpl @label
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    cmp #WEAPON_PICKUP_STATE_SHIELD
    beq :+
    lda #CH_HUD_BOOSTER_FULL
    bne @fill_segments
:
    lda #CH_HUD_BOOSTER_SHIELD
@fill_segments:
    ldx #(HUD_BOOSTER_SEGMENTS-1)
@segment:
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET,x
    dex
    bpl @segment
    rts

.segment "BROADSIDE"

; M5a-S1 (docs/plans/m5-loading-boss.md §4.1): overlay slot A. From here to
; handle_player_hull_contact the capital phase's code is contiguous - the
; player damage gate and the HUD above used to split it - and its first
; CAPITAL_SLOT_A_BYTES are the slot a later overlay (the boss) may occupy and
; the sector reader's capital restore run puts back. Nothing outside the
; capital group names a label in the slot: every resident call into the group
; goes through the window's vector table (CAPITAL_VECTOR_*, director-abi.inc).
; An equate, not a label, so the source-reading harnesses still slice the
; routine below from update_broadside.
capital_slot_a = *
.export capital_slot_a, capital_slot_a_end

update_broadside:
    lda #$00
    sta BROAD_LAUNCH_USED
    lda BROAD_DAMAGE_COOLDOWN
    beq :+
    dec BROAD_DAMAGE_COOLDOWN
:
    ; Late capital-shell rendering is a 0->2 painter's stack. Restore every
    ; saved footprint in the exact inverse order before any slot can move,
    ; transition state, or draw this frame's PMG warning/impact.
    ldx #(BROADSIDE_SLOT_COUNT-1)
@erase_slot:
    jsr erase_broadside_slot
    dex
    bpl @erase_slot
    ldx #$00
@slot:
    lda BROAD_STATE,x
    bne :+
    jmp @next
:
    cmp #BROAD_WARNING
    beq @warning
    cmp #BROAD_FLYING
    beq @flying
    jmp @impact

@warning:
    lda BROAD_TIMER,x
    beq @launch
    dec BROAD_TIMER,x
    bne @draw_warning
@launch:
    lda BROAD_LAUNCH_USED
    bne @draw_warning
    lda #$01
    sta BROAD_LAUNCH_USED
    lda #BROAD_FLYING
    sta BROAD_STATE,x
    jsr set_broadside_slot_double
    lda #CAPITAL_HULL_LAUNCH_FLASH_FRAMES
    sta BROAD_FLASH_TIMER,x
    jmp @next
@draw_warning:
    jsr render_broadside_warning
    jmp @next

@flying:
    lda BROAD_OWNER,x
    bne @move_left
    lda BROAD_X,x
    clc
    adc #BROADSIDE_PROJECTILE_SPEED
    sta BROAD_X,x
    jmp @targets
@move_left:
    lda BROAD_X,x
    sec
    sbc #BROADSIDE_PROJECTILE_SPEED
    sta BROAD_X,x
@targets:
    ; Opposite-owner capital shells share only the painter's z-order. They do
    ; not collide, change lifecycle, or suppress either slot's world targets.
    jmp @world_targets
; Player hits and hull hits already have their own visible feedback.
@quiet_impact:
    lda #BROAD_IMPACT
    sta BROAD_STATE,x
    lda #BROADSIDE_IMPACT_FRAMES
    sta BROAD_TIMER,x
    rts
@world_targets:
    jsr capital_shell_collision_flags
    lda BROAD_COLLISION,x
    and #$02                    ; first target is the ordinary Hostile fighter
    beq @player_target
    jsr begin_broadside_impact
    lda BROAD_OWNER,x
    eor #$01
    ora #DAMAGE_CAPITAL_HOSTILE
    tay
    lda #CAPITAL_DAMAGE_UNITS
    jsr queue_enemy_damage
    jmp @next
@player_target:
    lda BROAD_COLLISION,x
    and #$01                    ; Hostile shell reaches the PlayerFighter first
    beq @hull
    jsr @quiet_impact
    jsr apply_broadside_player_damage
    jmp @next
@hull:
    jsr broadside_hits_opposite_hull
    bcc @offscreen
    jsr count_broadside_hull_hit
    jsr begin_capital_hull_explosion
    jsr play_capital_explosion_sound
    ; No fighter collision was found, so $00 becomes the hull marker $FF.
    ; The ANTIC explosion owns the hit feedback, including its own backing.
    dec BROAD_COLLISION,x
    jsr @quiet_impact
    jmp @next
@offscreen:
    lda BROAD_X,x
    cmp #48
    bcc @free
    cmp #208
    bcs @free
    jmp @next
@free:
    jsr integration_broadside_release
    jmp @next

@impact:
    dec BROAD_TIMER,x
    beq @free
    lda BROAD_COLLISION,x        ; quiet hit has no PMG span for erase to clear
    bne @next                    ; player $01 or hull $FF
    lda BROAD_TIMER,x
    and #$01                    ; bounded blink reuses the same missile slot
    beq @next
    lda #BROADSIDE_IMPACT_HEIGHT
    jsr draw_broadside_span
@next:
    inx
    cpx #BROADSIDE_SLOT_COUNT
    beq :+
    jmp @slot
:
    jsr schedule_broadside
@done:
    rts
    nop                         ; preserve the fixed BROADSIDE layout

schedule_broadside:
    .assert BROADSIDE_ACTIVE_LIMIT <= BROADSIDE_SLOT_COUNT, error, "broadside active limit exceeds allocated slots"
    ; Production's two active slots use M1/M2. The third palette belongs to P3.
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_DRAIN
    bcc :+
    rts
:
    ldx #$00
@free_slot:
    lda BROAD_STATE,x
    beq @have_slot
    inx
    cpx #BROADSIDE_ACTIVE_LIMIT
    bne @free_slot
    jmp @retry
@have_slot:
    stx BROAD_WORK_SLOT
    lda BROAD_SCHEDULE_INDEX
    asl
    tay
    lda broadside_schedule,y
    ldx BROAD_WORK_SLOT
    sta BROAD_OWNER,x            ; schedule records a side, not a fixed cannon
    lda #$FF
    sta BROAD_TURRET,x           ; no eligible candidate yet
    lda #$00
    sta BROAD_Y,x                ; oldest candidate screen row
    ldy DIFFICULTY_SETTING
    lda turret_warning_last_safe_rows,y
    sta BROAD_TIMER,x
    lda #$00
    sta BROAD_WORK_COUNT         ; candidate turret index

@candidate:
    ldx BROAD_WORK_COUNT
    lda BROAD_TURRET_FIRED,x
    beq :+
    jmp @next_candidate
:
    lda turret_record_offsets,x
    sta BROAD_WORK_VALUE
    tay
    ldx BROAD_WORK_COUNT
    lda MUZZLE_SCREEN_HI,x
    bne :+
    jmp @next_candidate
:
    sta dst_ptr+1
    lda MUZZLE_SCREEN_LO,x
    sta dst_ptr
    lda MUZZLE_VISIBLE_ROW,x
    clc
    adc #GAMEPLAY_FIRST_SCREEN_ROW
    sta row_counter
    ldx BROAD_WORK_SLOT
    cmp BROAD_TIMER,x
    bcc :+
    beq :+
    bne @next_candidate
:
    lda row_counter
    asl
    asl
    asl
    ; Visible rows are below 32, so the third ASL leaves carry clear.
    adc #BROADSIDE_SCREEN_TOP
    ldx BROAD_WORK_SLOT
    ldy BROAD_WORK_VALUE
    adc capital_hull_turrets+CAPITAL_TURRET_SCANLINE_OFFSET,y
    sta BROAD_X,x                ; temporary candidate centre scanline

    ldy #$00
@separation:
    cpy BROAD_WORK_SLOT
    beq @separation_next
    lda BROAD_STATE,y
    beq @separation_next
    lda BROAD_Y,y
    sec
    sbc BROAD_X,x
    bcs :+
    eor #$FF
    adc #$01
:
    cmp #BROADSIDE_MIN_VERTICAL_SEPARATION
    bcc @next_candidate
@separation_next:
    iny
    cpy #BROADSIDE_SLOT_COUNT
    bne @separation

    ; Oldest means the greatest visible row: closest to leaving the safe region.
    ldx BROAD_WORK_SLOT
    lda BROAD_Y,x
    cmp row_counter
    bcs @next_candidate
    lda row_counter
    sta BROAD_Y,x
    sec
    sbc #GAMEPLAY_FIRST_SCREEN_ROW
    sta PLAYFIELD_BROAD_ROW,x
    lda BROAD_WORK_COUNT
    sta BROAD_TURRET,x
    jsr set_broadside_row_ptr

@next_candidate:
    inc BROAD_WORK_COUNT
    lda BROAD_WORK_COUNT
    cmp #CAPITAL_HULL_TURRET_COUNT
    beq :+
    jmp @candidate
:

    ldx BROAD_WORK_SLOT
    lda BROAD_TURRET,x
    cmp #$FF
    beq @retry
    ; Admission is the commit point: pool capacity and an actually visible,
    ; legal muzzle are proven first. A failed preflight cannot consume
    ; intensity, reaction, RNG, or a turret lifecycle.
    jsr integration_broadside_due
    bcc @done
    ldx BROAD_WORK_SLOT
    lda BROAD_TURRET,x
    tay
    lda turret_record_offsets,y
    sta BROAD_WORK_VALUE
    tay
    lda BROAD_Y,x
    asl
    asl
    asl
    ; Candidate rows are below 32; carry is clear after the third ASL.
    adc #BROADSIDE_SCREEN_TOP
    adc capital_hull_turrets+CAPITAL_TURRET_SCANLINE_OFFSET,y
    sta BROAD_Y,x

    lda capital_hull_turrets+CAPITAL_TURRET_SIDE_OFFSET,y
    sta BROAD_OWNER,x
    lda capital_hull_turrets+CAPITAL_TURRET_MUZZLE_COLUMN_OFFSET,y
    asl
    asl
    ; A source column times four plus 48 cannot overflow.
    adc #48
    ldy BROAD_OWNER,x
    bne :+
    clc
    adc #$04                    ; allied tip launches beyond column 8
:
    sta BROAD_X,x
    jsr L2_WARNING
    nop
    nop
    lda #BROAD_WARNING
    sta BROAD_STATE,x
    ldy BROAD_TURRET,x
    lda #$01
    sta BROAD_TURRET_FIRED,y
    jsr render_broadside_warning

    lda BROAD_SCHEDULE_INDEX
    asl
    tay
    lda broadside_schedule+1,y
    sta BROAD_SCHEDULE_TIMER
    inc BROAD_SCHEDULE_INDEX
    lda BROAD_SCHEDULE_INDEX
    cmp #BROADSIDE_SCHEDULE_COUNT
    bcc @done
    lda #$00
    sta BROAD_SCHEDULE_INDEX
@done:
    rts
@retry:
    lda #BROADSIDE_RETRY_DELAY
    sta BROAD_SCHEDULE_TIMER
    rts

render_broadside_warning:
    jsr broadside_warning_colour  ; VS65-198: the slot's missile by owner; A = BROAD_TIMER,x
    cmp #(BROADSIDE_WARNING_FRAMES-BROADSIDE_WARNING_EARLY_FRAMES+1)
    bcc @not_early
    jsr set_broadside_slot_normal
    lda BROAD_X,x
    ldy BROAD_OWNER,x
    beq @early_positioned
    sec
    sbc #$01                    ; put the compact enemy cue clear of the hull
@early_positioned:
    sta HPOSM1,x
    lda #BROADSIDE_WARNING_EARLY_HEIGHT
    jmp draw_broadside_span_at_hpos
@not_early:
    cmp #(BROADSIDE_WARNING_FRAMES-BROADSIDE_WARNING_EARLY_FRAMES-BROADSIDE_WARNING_MEDIUM_FRAMES+1)
    bcc @hot
@double:
    jsr set_broadside_slot_double
    lda BROAD_X,x
    sta HPOSM1,x
    lda #BROADSIDE_WARNING_MEDIUM_HEIGHT
    jmp draw_broadside_span_at_hpos
@hot:
    sec
    sbc #$01
    lsr                           ; two-frame pulse groups, never PAL flicker
    and #$01
    beq @hot_double
    jsr set_broadside_slot_quad
    lda BROAD_X,x
    ldy BROAD_OWNER,x
    beq @hot_positioned
    sec
    sbc #$02                    ; quad enemy charge grows left into corridor
@hot_positioned:
    sta HPOSM1,x
    lda #BROADSIDE_WARNING_HEIGHT
    jmp draw_broadside_span_at_hpos
@hot_double:
    jsr set_broadside_slot_double
    lda BROAD_X,x
    sta HPOSM1,x
    lda #BROADSIDE_WARNING_HEIGHT
    jmp draw_broadside_span_at_hpos

scroll_broadside_scene:
    ldx #$00
@warning:
    lda BROAD_STATE,x
    cmp #BROAD_WARNING
    bne @screen_fixed
    jsr erase_broadside_slot
    lda BROAD_Y,x
    clc
    adc #$08
    sta BROAD_Y,x
    cmp #(BROADSIDE_WARNING_Y_MAX+1)
    bcc :+
    jsr integration_broadside_release
    beq @next                    ; VS65-203: free_broadside_slot returns Z=1 (lda #BROAD_FREE), -1 B
:
    jsr advance_broadside_row
    jsr render_broadside_warning
    jmp @next
@screen_fixed:
    ; VS65-203: cmp #BROAD_WARNING left C=0 only for BROAD_FREE (0 < 1), so
    ; the state is not reloaded (-3 B, same outcome for every state).
    bcc @next
    lda PLAYFIELD_RING_FLAGS
    beq @next
    lda BROAD_FLASH_TIMER,x
    bne @next                    ; the attached flash advances in the next pass
    jsr set_broadside_row_ptr    ; flying/impact remains at its screen row
@next:
    inx
    cpx #BROADSIDE_SLOT_COUNT
    bne @warning
    ldx #$00
@flash:
    lda BROAD_FLASH_TIMER,x
    beq @next_flash
    jsr advance_broadside_row
@next_flash:
    inx
    cpx #BROADSIDE_SLOT_COUNT
    bne @flash
    ldx #$00
@explosion:
    lda CAPITAL_EXPLOSION_TIMER,x
    beq @next_explosion
    inc PLAYFIELD_CAPITAL_EXPLOSION_ROW,x
    lda PLAYFIELD_CAPITAL_EXPLOSION_ROW,x
    cmp #GAMEPLAY_SCREEN_ROWS
    bcc @next_explosion
@expire_explosion:
    lda #$00
    sta CAPITAL_EXPLOSION_TIMER,x   ; VS65-203: falls through (a dead beq, -2 B)
@next_explosion:
    lda CAPITAL_EXPLOSION_TIMER,x
    beq :+
    lda PLAYFIELD_RING_FLAGS
    bne :+
    jsr set_capital_explosion_row_ptr
:
    inx
    cpx #$02
    bne @explosion
    rts

; VS65-203: a shell launched on row 26 is carried by the launch-flash pass
; (up to two scrolls in its four flash frames) past the last gameplay row,
; and set_gameplay_row_ptr has no row 28: the pointer fell off the end of the
; ring table ($6B8x / $118x) and the shell's two-cell overlay saved, drew and
; restored through it into pause_screen_data and the menu code. The advance
; now holds GAMEPLAY_SCREEN_ROWS-1: the shell flies on along the bottom row,
; screen-fixed like every flying shell, and the flash's last frames draw on
; the cell scrolled into that row (saved and restored by render/restore as
; ever). Warnings never reach it (they release above BROADSIDE_WARNING_Y_MAX
; first, row 26), so the warning pass is unchanged. +7 B, paid in
; scroll_broadside_scene (-6) and launch_flash_layout_pad's last byte.
; +8 cycles a call (ESTIMATE), at most three calls a scroll.
advance_broadside_row:
    lda PLAYFIELD_BROAD_ROW,x
    cmp #(GAMEPLAY_SCREEN_ROWS-1)
    bcs set_broadside_row_ptr    ; hold the last gameplay row
    inc PLAYFIELD_BROAD_ROW,x
set_broadside_row_ptr:
    stx BROAD_WORK_SLOT
    lda PLAYFIELD_BROAD_ROW,x
    jsr set_gameplay_row_ptr
    ldx BROAD_WORK_SLOT
    lda dst_ptr
    sta BROAD_ROW_LO,x
    lda dst_ptr+1
    sta BROAD_ROW_HI,x
    ; This is the sole production mapping from a displayed capital-shell row
    ; to Atari800/owner-capture raster Y. The gameplay display list starts at
    ; capture row zero, and glyphs 126/127 occupy rows 1..6 of their ANTIC 4
    ; cell. Ring rotation changes the physical pointer, never this final row.
    lda PLAYFIELD_BROAD_ROW,x
    asl
    asl
    asl
    clc
    adc #(GAMEPLAY_FIRST_SCREEN_ROW*8+CAPITAL_SHELL_FIRST_VISIBLE_GLYPH_ROW)
    sta BROAD_RASTER_TOP,x
    rts

set_capital_explosion_row_ptr:
    stx BROAD_WORK_SLOT
    lda PLAYFIELD_CAPITAL_EXPLOSION_ROW,x
    jsr set_gameplay_row_ptr
    ldx BROAD_WORK_SLOT
    lda dst_ptr
    sta CAPITAL_EXPLOSION_ROW_LO,x
    lda dst_ptr+1
    sta CAPITAL_EXPLOSION_ROW_HI,x
    rts

; Launch flashes use a temporary character at the real muzzle cell. They are
; visual only: collision continues to come from the underlying source module.
; Timers are advanced before projectile updates, so a value of four is visible
; on the launch frame and the following three complete PAL frames.
tick_launch_flashes:
    ldx #$00
@slot:
    lda BROAD_FLASH_TIMER,x
    beq @next
    dec BROAD_FLASH_TIMER,x
    bne @next
    jsr restore_launch_flash_cell
@next:
    inx
    cpx #BROADSIDE_SLOT_COUNT
    bne @slot
    rts

; Bytes the shared prologue saves, returned to the segment as unreachable
; padding so no pinned BROADSIDE address moves.
LAUNCH_FLASH_LAYOUT_PAD_BYTES = 0   ; VS65-198: 13 of the 14 are broadside_warning_colour; VS65-203: the last one is advance_broadside_row's bound

; Both the flash write and its expiry address the same cell: the slot's own
; row pointer plus its turret's muzzle column. X (the slot) is preserved and
; Y returns the turret record offset for the caller's side test.
set_launch_flash_cell_ptr:
    stx BROAD_WORK_SLOT
    lda BROAD_ROW_LO,x
    sta dst_ptr
    lda BROAD_ROW_HI,x
    sta dst_ptr+1
    ldy BROAD_TURRET,x
    lda turret_record_offsets,y
    tay
    lda capital_hull_turrets+CAPITAL_TURRET_MUZZLE_COLUMN_OFFSET,y
    sta BROAD_WORK_VALUE
    rts

render_launch_flashes:
    ldx #$00
@slot:
    lda BROAD_FLASH_TIMER,x
    beq @next
    jsr set_launch_flash_cell_ptr
    lda capital_hull_turrets+CAPITAL_TURRET_SIDE_OFFSET,y
    beq @allied
    lda #CAPITAL_HULL_ENEMY_FLASH_CODE
    bne @draw
@allied:
    lda #CAPITAL_HULL_ALLIED_FLASH_CODE
@draw:
    ldy BROAD_WORK_VALUE
    ; Save what this overlay is about to destroy, exactly as the tracked-muzzle
    ; overlay saves MUZZLE_BACKING. The cell already holding this flash code is
    ; our own write from an earlier frame of the same flash: re-saving it there
    ; would make the flash its own backing and orphan the cell permanently.
    cmp (dst_ptr),y
    beq @write
    pha
    lda (dst_ptr),y
    sta BROAD_FLASH_BACKING,x
    pla
@write:
    sta (dst_ptr),y
@next:
    inx
    cpx #BROADSIDE_SLOT_COUNT
    bne @slot
    rts

; The expiry runs before the scroll that can move BROAD_ROW_LO/HI, so this is
; always the cell render_launch_flashes wrote last and BROAD_FLASH_BACKING is
; that cell's own prior content.
restore_launch_flash_cell:
    jsr set_launch_flash_cell_ptr
    lda BROAD_FLASH_BACKING,x
    ldy BROAD_WORK_VALUE
    sta (dst_ptr),y
    rts
; VS65-198 (critic VS65-196 G2: the allied turret's charging cap showed a
; wide amber block, the enemy's colour cue): a warning's missile wears its
; side's colour - the allied cap the allied shell's cyan (COLPF2's, the
; player-side colour), the enemy's the BROADSIDE_WARNING_COLOUR it had. M1-M3
; take COLPM1-COLPM3 (slot x's missile is COLPM1+x); a capital sector carries
; no Heavy (the level compiler's rule), so P1/P2's registers are the
; missiles' there, and production uses slots 0-1 (BROADSIDE_ACTIVE_LIMIT).
; render_broadside_warning's first load moved here. X = the slot; returns
; A = BROAD_TIMER,x. ~21 cycles a live warning a frame (ESTIMATE).
broadside_warning_colour:
    ldy BROAD_OWNER,x
    lda broadside_cap_colours,y
    sta COLPM1,x
    lda BROAD_TIMER,x
    rts
.assert BROADSIDE_ACTIVE_LIMIT <= 2, error, "broadside_warning_colour owns COLPM1-COLPM2 only (COLPM3 is P3's)"
launch_flash_layout_pad:
    ; Factoring the shared cell-pointer prologue out of the two flash routines
    ; freed BROADSIDE bytes. They are returned here, after an unconditional
    ; rts and with no entry point, so every pinned later BROADSIDE address
    ; (free_broadside_slot $76A7 and the integration release ABI) is unmoved.
    ; VS65-198: 13 of the 14 hold broadside_warning_colour, above.
    ; VS65-203: the 14th moved advance_broadside_row's bound; none are left.
.if LAUNCH_FLASH_LAYOUT_PAD_BYTES > 0
    .res LAUNCH_FLASH_LAYOUT_PAD_BYTES,$00
.endif

; Both engine banks share one bounded two-phase timer. Only their two
; dedicated charset glyphs change; PMG, palette, collision, and display-list
; state remain untouched.
update_engine_animation:
    dec ENGINE_ANIMATION_TIMER
    bne @done
    lda #CAPITAL_HULL_ENGINE_ANIMATION_FRAMES
    sta ENGINE_ANIMATION_TIMER
    inc ENGINE_ANIMATION_PHASE
    lda ENGINE_ANIMATION_PHASE
    cmp #CAPITAL_HULL_ENGINE_ANIMATION_PHASES
    bcc :+
    lda #$00
    sta ENGINE_ANIMATION_PHASE
:
    jsr copy_engine_animation_phase
@done:
    rts

copy_engine_animation_phase:
    lda ENGINE_ANIMATION_PHASE
    bne @bright
    ; VS65-192 (critic VS65-191 G2, owner friend/foe rule): the enemy's
    ; streaks drew steel COLPF1 ($96), the allied blue, and the allied pulse
    ; COLPF0, the hostile trim on six levels ($D7). Each side now keeps to its
    ; own registers (assets/graphics/capital-hulls.json animationFrames).
    ; VS65-227 (critic VS65-225 G1, owner decision 2026-12-08 ~23:00, 3): the
    ; highlight is the player's white on L1/L4/L7/L10 (grey on L9/L12), so the
    ; enemy's streaks are black vents cut in its hostile hull on every level.
    lda #$BE                    ; allied steel|cyan|cyan|steel nozzle streaks
    ldy #$C3                    ; enemy hostile|black|black|hostile
    bne @values
@bright:
    lda #$FF                    ; both: the side's own colour, solid (allied cyan, enemy hostile; no hole)
    tay
@values:
    sta BROAD_WORK_VALUE
    sty row_counter
    ldx #$00
@byte:
    lda BROAD_WORK_VALUE
    sta CHARSET+CAPITAL_HULL_ALLIED_ENGINE_GLYPH*8,x
    lda row_counter
    sta CHARSET+CAPITAL_HULL_ENEMY_ENGINE_GLYPH*8,x
    inx
    cpx #$08
    bne @byte
    rts

update_sector_completion:
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_DRAIN
    bne @done
    lda CAPITAL_SECTOR_DRAIN_ROWS
    cmp #CAPITAL_HULL_VISIBLE_ROWS
    bcc @done
    ldx #$00
@active:
    lda BROAD_STATE,x
    bne @done
    lda BROAD_FLASH_TIMER,x
    bne @done
    inx
    cpx #BROADSIDE_SLOT_COUNT
    bne @active
    lda CAPITAL_EXPLOSION_TIMER
    ora CAPITAL_EXPLOSION_TIMER+1
    bne @done
    lda FIGHTER_EXPLOSION_TIMER
    ora FIGHTER_EXPLOSION_TIMER+1
    bne @done
    jsr entity_begin_sector_complete
    ; Fighter fire remains ordinary gameplay state in ACTIVE, DRAIN and
    ; COMPLETE. Collision, expiry, death/respawn, and actual gameplay teardown
    ; own projectile release; a sector phase cannot reset the burst controller.
@done:
    rts

.segment "BROADSIDE"

begin_broadside_impact:
    lda #BROAD_IMPACT
    sta BROAD_STATE,x
    lda #BROADSIDE_IMPACT_FRAMES
    sta BROAD_TIMER,x
    jsr set_broadside_slot_double
    lda #BROADSIDE_IMPACT_HEIGHT
    jmp draw_broadside_span

.segment "BROADSIDE"
count_broadside_hull_hit:
    stx BROAD_WORK_SLOT
    lda BROAD_OWNER,x
    eor #$01
    tax
    lda BROAD_ALLIED_HITS,x
    cmp #$FF
    beq @done
    inc BROAD_ALLIED_HITS,x
@done:
    rts

.segment "BROADSIDE"
; One bounded 3x3 character overlay per target hull. The projectile row pointer
; selects the impact row; each active overlay then receives the same +40-byte
; step as its parent hull. The source collision boundaries remain authoritative.
begin_capital_hull_explosion:
    ldx BROAD_WORK_SLOT
    lda BROAD_OWNER,x
    beq @target_enemy
    ldx #$00                    ; enemy fire impacts the allied hull
    lda BROAD_WORK_VALUE
    sec
    sbc #48
    lsr
    lsr
    sec
    sbc #CAPITAL_EXPLOSION_WIDTH
    bcs :+
    lda #$00
:
    cmp #(CORRIDOR_ALLIED_COLUMNS-CAPITAL_EXPLOSION_WIDTH+1)
    bcc @store_column
    lda #(CORRIDOR_ALLIED_COLUMNS-CAPITAL_EXPLOSION_WIDTH)
    bne @store_column
@target_enemy:
    ldx #$01                    ; allied fire impacts the enemy hull
    lda BROAD_WORK_VALUE
    sec
    sbc #48
    lsr
    lsr
    cmp #CORRIDOR_ENEMY_FIRST
    bcs :+
    lda #CORRIDOR_ENEMY_FIRST
:
    cmp #(40-CAPITAL_EXPLOSION_WIDTH+1)
    bcc @store_column
    lda #(40-CAPITAL_EXPLOSION_WIDTH)
@store_column:
    sta CAPITAL_EXPLOSION_COLUMN,x
    ldy BROAD_WORK_SLOT
    lda PLAYFIELD_BROAD_ROW,y
    beq :+
    sec
    sbc #$01
:
    sta PLAYFIELD_CAPITAL_EXPLOSION_ROW,x
    tya
    pha
    jsr set_capital_explosion_row_ptr
    lda #CAPITAL_EXPLOSION_DURATION
    sta CAPITAL_EXPLOSION_TIMER,x
    pla
    tax
    rts

play_capital_explosion_sound:
    lda sound_enabled
    beq @done
    lda #CAPITAL_EXPLOSION_SOUND_AUDCTL
    sta AUDCTL
    lda #CAPITAL_EXPLOSION_DURATION
    sta CAPITAL_EXPLOSION_SOUND_TIMER
@done:
    rts

; Previous character backing is restored before any hull row movement or
; module animation is applied. This prevents stale pixels and makes recapture
; reflect launch flashes and the current engine animation phase exactly.
tick_capital_explosions:
    ldx #$00
@effect:
    lda CAPITAL_EXPLOSION_TIMER,x
    beq @next
    jsr restore_capital_explosion
    ldx BROAD_WORK_SLOT
    dec CAPITAL_EXPLOSION_TIMER,x
@next:
    inx
    cpx #$02
    bne @effect
    rts

restore_capital_explosions:
    ldx #$00
@effect:
    lda CAPITAL_EXPLOSION_TIMER,x
    beq @next
    jsr restore_capital_explosion
    ldx BROAD_WORK_SLOT
@next:
    inx
    cpx #$02
    bne @effect
    rts

; Move a physical gameplay pointer to the next logical row. The fixed divider
; enters the current ring head; within the physical ring only the last
; row wraps back to the current high-RAM ring head.
advance_dst_to_next_physical_row:
    lda dst_ptr
    cmp #<GAMEPLAY_DIVIDER_SCREEN
    bne advance_dst_to_next_ring_row
    lda PLAYFIELD_ROW_LO
    sta dst_ptr
    lda PLAYFIELD_ROW_HI
    sta dst_ptr+1
    rts
advance_dst_to_next_ring_row:
    clc
    lda dst_ptr
    adc #40
    sta dst_ptr
    bcc :+
    inc dst_ptr+1
:
    lda dst_ptr+1
    cmp #>GAMEPLAY_SCREEN_END
    bcc @done
    bne @wrap
    lda dst_ptr
    cmp #<GAMEPLAY_SCREEN_END
    bcc @done
@wrap:
    sec
    lda dst_ptr
    sbc #<(PLAYFIELD_RING_ROWS*40)
    sta dst_ptr
    lda dst_ptr+1
    sbc #>(PLAYFIELD_RING_ROWS*40)
    sta dst_ptr+1
@done:
    rts

restore_capital_explosion:
    stx BROAD_WORK_SLOT
    lda CAPITAL_EXPLOSION_ROW_LO,x
    sta dst_ptr
    lda CAPITAL_EXPLOSION_ROW_HI,x
    sta dst_ptr+1
    lda CAPITAL_EXPLOSION_COLUMN,x
    sta PLAYER_CONTACT_LEFT
    lda explosion_backup_offsets,x
    sta BROAD_WORK_VALUE
    lda #CAPITAL_EXPLOSION_HEIGHT
    sta row_counter
@row:
    ldx BROAD_WORK_VALUE
    ldy PLAYER_CONTACT_LEFT
    lda CAPITAL_EXPLOSION_BACKUP,x
    sta (dst_ptr),y
    inx
    iny
    lda CAPITAL_EXPLOSION_BACKUP,x
    sta (dst_ptr),y
    inx
    iny
    lda CAPITAL_EXPLOSION_BACKUP,x
    sta (dst_ptr),y
    inx
    stx BROAD_WORK_VALUE
    dec row_counter
    beq @done
    jsr advance_dst_to_next_physical_row
    jmp @row
@done:
    ldx BROAD_WORK_SLOT
    rts

render_capital_explosions:
    ldx #$00
@effect:
    lda CAPITAL_EXPLOSION_TIMER,x
    beq @next
    jsr render_capital_explosion
    ldx BROAD_WORK_SLOT
@next:
    inx
    cpx #$02
    bne @effect
    rts

render_capital_explosion:
    stx BROAD_WORK_SLOT
    lda CAPITAL_EXPLOSION_ROW_LO,x
    sta dst_ptr
    lda CAPITAL_EXPLOSION_ROW_HI,x
    sta dst_ptr+1
    lda CAPITAL_EXPLOSION_COLUMN,x
    sta PLAYER_CONTACT_LEFT
    lda explosion_backup_offsets,x
    sta BROAD_WORK_VALUE
    lda #CAPITAL_EXPLOSION_DURATION
    sec
    sbc CAPITAL_EXPLOSION_TIMER,x
    lsr
    lsr                           ; four PAL frames per visual phase
    tay
    lda capital_explosion_phase_offsets,y
    sta PLAYER_CONTACT_RIGHT
    lda #CAPITAL_EXPLOSION_HEIGHT
    sta row_counter
@row:
    ldy PLAYER_CONTACT_LEFT
    lda (dst_ptr),y
    ldx BROAD_WORK_VALUE
    sta CAPITAL_EXPLOSION_BACKUP,x
    and #$7F
    cmp #(PLAYER_FIGHTER_COMPOSITE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT)
    bcc @skip
    cmp #(CAPITAL_HULL_GLYPH_BASE+CAPITAL_HULL_GLYPH_COUNT)
    bcs @skip
    ldx PLAYER_CONTACT_RIGHT
    lda capital_explosion_phases,x
    beq @skip
    sta (dst_ptr),y
@skip:
    inc BROAD_WORK_VALUE
    inc PLAYER_CONTACT_RIGHT
    iny
    lda (dst_ptr),y
    ldx BROAD_WORK_VALUE
    sta CAPITAL_EXPLOSION_BACKUP,x
    and #$7F
    cmp #CAPITAL_HULL_GLYPH_BASE
    bcc @skip_second
    cmp #(CAPITAL_HULL_GLYPH_BASE+CAPITAL_HULL_GLYPH_COUNT)
    bcs @skip_second
    ldx PLAYER_CONTACT_RIGHT
    lda capital_explosion_phases,x
    beq @skip_second
    sta (dst_ptr),y
@skip_second:
    inc BROAD_WORK_VALUE
    inc PLAYER_CONTACT_RIGHT
    iny
    lda (dst_ptr),y
    ldx BROAD_WORK_VALUE
    sta CAPITAL_EXPLOSION_BACKUP,x
    and #$7F
    cmp #CAPITAL_HULL_GLYPH_BASE
    bcc @skip_third
    cmp #(CAPITAL_HULL_GLYPH_BASE+CAPITAL_HULL_GLYPH_COUNT)
    bcs @skip_third
    ldx PLAYER_CONTACT_RIGHT
    lda capital_explosion_phases,x
    beq @skip_third
    sta (dst_ptr),y
@skip_third:
    inc BROAD_WORK_VALUE
    inc PLAYER_CONTACT_RIGHT
    dec row_counter
    beq @done
    jsr advance_dst_to_next_physical_row
    jmp @row
@done:
    ldx BROAD_WORK_SLOT
    rts

; Returns one spatially first target flag in BROAD_COLLISION,x: bit 0 PlayerFighter,
; bit 1 Hostile fighter. The swept rectangle includes the previous and current
; positions and the full eight-HPOS by six-scanline visible playfield slug.
capital_shell_collision_flags:
    jmp capital_shell_collision_flags_shared

; Target helpers expand the target vertically by the shell half-height, then
; share four exclusive rectangle comparisons. src_ptr contains shell L/R;
; dst_ptr target L/R; frontend_data_ptr expanded target T/B.
capital_shell_hits_target:
    lda src_ptr+1
    cmp dst_ptr
    bcc @miss
    lda dst_ptr+1
    cmp src_ptr
    bcc @miss
    ldx BROAD_WORK_SLOT
    lda BROAD_Y,x
    cmp frontend_data_ptr
    bcc @miss
    cmp frontend_data_ptr+1
    bcs @miss
    sec
    rts
@miss:
    clc
    rts

capital_shell_hits_enemy:
    lda ENEMY_ACTIVE
    cmp #ENEMY_ACTIVE_STATE
    bne @miss
    ldx #$00
@member:
    lda ENEMY_MEMBER_STATE,x
    cmp #ENEMY_ACTIVE_STATE
    bne @next
    stx ENEMY_TARGET_SLOT
    lda ENEMY_X,x
    sta dst_ptr
    ldy ENEMY_ARCHETYPE
    clc
    adc enemy_visible_widths,y
    sec
    sbc #$01
    sta dst_ptr+1
    jsr enemy_member_screen_y
    bcc @next
    sta ENEMY_TARGET_Y
    sec
    sbc #(CAPITAL_PROJECTILE_VISIBLE_HEIGHT/2-1)
    sta frontend_data_ptr
    clc
    lda frontend_data_ptr
    ldy ENEMY_ARCHETYPE
    adc enemy_frame_heights,y
    adc #(CAPITAL_PROJECTILE_VISIBLE_HEIGHT-1)
    sta frontend_data_ptr+1
    jsr capital_shell_hits_target
    bcs @hit
    ldx ENEMY_TARGET_SLOT
@next:
    inx
    cpx #RAIDER_PMG_SLOT_COUNT
    bne @member
@miss:
    ldx BROAD_WORK_SLOT
    clc
    rts
@hit:
    ldx BROAD_WORK_SLOT
    sec
    rts

capital_shell_hits_player:
    lda player_x
    sta dst_ptr
    clc
    adc #(PLAYER_VISIBLE_WIDTH_HPOS-1)
    sta dst_ptr+1
    ; player_y is the single-line PMG DMA index. Atari800's 240-line capture
    ; begins eight DMA scanlines later, so publish the complete solid 16x15
    ; gameplay rectangle in final-raster coordinates for the shared module.
    lda player_y
    sec
    sbc #PMG_DMA_CAPTURE_Y_OFFSET
    sta frontend_data_ptr
    clc
    adc #PLAYER_COLLISION_LAST_ROW
    sta frontend_data_ptr+1
    jmp CAPITAL_PLAYER_COLLISION

.segment "PICKUP_CODE"
; Both capital factions share one final-raster collision compositor. The shell
; sweep is derived from the two character-aligned positions actually rendered,
; and the PlayerFighter target is its complete double-width PMG envelope. OWNER selects
; travel direction and spatial-first arbitration only; it never filters player
; friendly fire.
capital_shell_collision_flags_shared:
    stx BROAD_WORK_SLOT
    lda BROAD_X,x
    and #$FC
    sta src_ptr                  ; current rendered left edge
    clc
    adc #(CAPITAL_PROJECTILE_WIDTH_HPOS-1)
    sta src_ptr+1                ; current rendered right edge, inclusive
    lda BROAD_OWNER,x
    beq @right_sweep
    lda BROAD_X,x
    clc
    adc #BROADSIDE_PROJECTILE_SPEED
    and #$FC
    clc
    adc #(CAPITAL_PROJECTILE_WIDTH_HPOS-1)
    sta src_ptr+1                ; prior left-moving rendered right edge
    jmp @targets
@right_sweep:
    lda BROAD_X,x
    sec
    sbc #BROADSIDE_PROJECTILE_SPEED
    and #$FC
    sta src_ptr                  ; prior right-moving rendered left edge
@targets:
    lda #$00
    sta BROAD_COLLISION,x
    jsr capital_shell_hits_player
    ldx BROAD_WORK_SLOT
    bcc :+
    lda #$01
    sta BROAD_COLLISION,x
:
    jsr capital_shell_hits_enemy
    bcc @done
    ldx BROAD_WORK_SLOT
    lda BROAD_COLLISION,x
    beq @fighter_first
    lda BROAD_OWNER,x
    beq @right_order
    ; Left-moving: greatest target right edge is spatially first. A tie keeps
    ; the existing deterministic fighter precedence.
    ldy ENEMY_TARGET_SLOT
    lda ENEMY_X,y
    ldy ENEMY_ARCHETYPE
    clc
    adc enemy_visible_widths,y
    sta row_counter
    lda player_x
    clc
    adc #PLAYER_VISIBLE_WIDTH_HPOS
    cmp row_counter
    bcc @fighter_first
    beq @fighter_first
    bcs @done
@right_order:
    ; Right-moving: smallest target left edge is spatially first. Equal edges
    ; retain the same fighter precedence used by the opposite direction.
    lda player_x
    ldy ENEMY_TARGET_SLOT
    cmp ENEMY_X,y
    bcc @done
@fighter_first:
    lda #$02
    sta BROAD_COLLISION,x
@done:
    ldx BROAD_WORK_SLOT
    rts

.segment "BROADSIDE"

.segment "BROADSIDE"

; Keep this label adjacent to the shared test so disassembly and tests can
; prove that both factions use archetype envelopes rather than GTIA colour.
.if 0
capital_shell_overlaps_enemy_obsolete:
    ldx ENEMY_ARCHETYPE
    lda enemy_x
    clc
    adc enemy_visible_widths,x
    cmp BROAD_WORK_VALUE
    bcc @miss
    beq @miss
    ldx BROAD_WORK_SLOT
    lda BROAD_Y,x
    clc
    adc #(CAPITAL_PROJECTILE_VISIBLE_HEIGHT/2)
    cmp enemy_y
    bcc @miss
    beq @miss
    lda enemy_y
    ldx ENEMY_ARCHETYPE
    clc
    adc enemy_frame_heights,x
    ldx BROAD_WORK_SLOT
    sta row_counter
    lda BROAD_Y,x
    sec
    sbc #(CAPITAL_PROJECTILE_VISIBLE_HEIGHT/2)
    cmp row_counter
    bcs @miss
    sec
    rts
@miss:
    ldx BROAD_WORK_SLOT
    clc
    rts
capital_shell_overlaps_player_obsolete:
    ldx BROAD_WORK_SLOT
    lda BROAD_OWNER,x
    cmp #OWNER_ENEMY
    bne @miss
    lda BROAD_WORK_COUNT
    cmp player_x
    bcc @miss
    beq @miss
    lda player_x
    clc
    adc #PLAYER_COLLISION_WIDTH
    cmp BROAD_WORK_VALUE
    bcc @miss
    beq @miss
    lda BROAD_Y,x
    clc
    adc #(CAPITAL_PROJECTILE_VISIBLE_HEIGHT/2)
    cmp player_y
    bcc @miss
    beq @miss
    lda player_y
    clc
    adc #(PLAYER_COLLISION_LAST_ROW+1)
    sta row_counter
    lda BROAD_Y,x
    sec
    sbc #(CAPITAL_PROJECTILE_VISIBLE_HEIGHT/2)
    cmp row_counter
    bcs @miss
    sec
    rts
@miss:
    ldx BROAD_WORK_SLOT
    clc
    rts
.endif

broadside_hits_opposite_hull:
    stx BROAD_WORK_SLOT
    lda BROAD_Y,x
    sec
    sbc #BROADSIDE_SCREEN_TOP
    bcc @miss
    lsr
    lsr
    lsr
    cmp #(GAMEPLAY_FIRST_SCREEN_ROW+GAMEPLAY_SCREEN_ROWS)
    bcs @miss
    ldx BROAD_WORK_SLOT
    lda BROAD_ROW_LO,x
    sta src_ptr
    lda BROAD_ROW_HI,x
    sta src_ptr+1
    lda BROAD_OWNER,x
    bne @target_allied
    ldy #31
    ; The hull edge is the first HULL glyph on the row: codes 59-89 (D7 is the
    ; bank). The scan used to take any code >= 59, so a break-up effect, a
    ; debris, a Light or a hostile shot on the row before the hull stood in for
    ; its edge (plasma FX, docs/plans/plasma-fx.md §11). ASL drops D7 and
    ; doubles the bounds; one byte longer than AND/CMP/BCC/BCS.
@enemy_edge:
    lda (src_ptr),y
    asl
    cmp #(CAPITAL_HULL_GLYPH_BASE*2)
    bcc @enemy_next
    cmp #((CAPITAL_HULL_GLYPH_BASE+CAPITAL_HULL_GLYPH_COUNT)*2)
    bcc @enemy_found
@enemy_next:
    iny
    cpy #40
    bne @enemy_edge
    beq @miss
@enemy_found:
    tya
    asl
    asl
    clc
    adc #48
    sta BROAD_WORK_VALUE
    lda BROAD_X,x
    clc
    adc #CAPITAL_PROJECTILE_WIDTH_HPOS
    cmp BROAD_WORK_VALUE
    bcs @hit
    bcc @miss

@target_allied:
    ldy #$08
@allied_edge:
    lda (src_ptr),y
    asl
    cmp #(CAPITAL_HULL_GLYPH_BASE*2)
    bcc @allied_next
    cmp #((CAPITAL_HULL_GLYPH_BASE+CAPITAL_HULL_GLYPH_COUNT)*2)
    bcc @allied_found
@allied_next:
    dey
    bpl @allied_edge
    bmi @miss
@allied_found:
    iny
    tya
    asl
    asl
    clc
    adc #48
    sta BROAD_WORK_VALUE
    lda BROAD_X,x
    cmp BROAD_WORK_VALUE
    bcc @hit
    beq @hit
@miss:
    ldx BROAD_WORK_SLOT
    clc
    rts
@hit:
    ldx BROAD_WORK_SLOT
    sec
    rts

; Converts a visible gameplay row to the shared finite left-ship sector row.
; Carry is set for the initial approach, final drained blank rows, or terminal
; COMPLETE/OPEN states where no capital hull is visible.
visible_hull_sector_row:
    sec
    sbc #GAMEPLAY_FIRST_SCREEN_ROW
    sta loader_repeat_value
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_DRAIN
    beq @draining
    bcs @invalid
    lda loader_repeat_value
    cmp BROAD_VISIBLE_SCROLLS
    bcs @invalid
    lda corridor_phase
    sec
    sbc loader_repeat_value
    tay
    lda CORRIDOR_PHASE_HI
    sbc #$00
    tax
    tya
    sec
    sbc #$01
    tay
    txa
    sbc #$00
    tax
    clc
    rts
@draining:
    lda loader_repeat_value
    cmp CAPITAL_SECTOR_DRAIN_ROWS
    bcc @invalid
    lda #<(CAPITAL_HULL_STREAM_ROWS-1)
    sbc loader_repeat_value
    sta HULL_DRAW_ROW_LO
    lda #>(CAPITAL_HULL_STREAM_ROWS-1)
    sbc #$00
    sta HULL_DRAW_ROW_HI
    lda HULL_DRAW_ROW_LO
    clc
    adc CAPITAL_SECTOR_DRAIN_ROWS
    tay
    lda HULL_DRAW_ROW_HI
    adc #$00
    tax
    clc
    rts
@invalid:
    sec
    rts
    .byte $18,$60,$AD,$CD        ; retain the fixed BROADSIDE transport extent

; P0 and P3 share player_x. At most three visible finite-sector rows are
; resolved through their reusable modules. Stars are ignored because only the
; module-derived base collision boundaries participate.
handle_player_hull_contact:
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_DYING
    bne :+
    rts
:
    cmp #PLAYER_GAME_OVER
    bne :+
    rts
:
    jsr player_inside_universal_hull_corridor
    bcc @resolve_rows
    rts
@resolve_rows:
    lda player_y
    sec
    sbc #BROADSIDE_SCREEN_TOP
    lsr
    lsr
    lsr
    sta row_counter
    lda player_y
    clc
    adc #PLAYER_COLLISION_LAST_ROW
    sec
    sbc #BROADSIDE_SCREEN_TOP
    lsr
    lsr
    lsr
    sec
    sbc row_counter
    clc
    adc #$01
    sta PLAYER_CONTACT_ROWS
    lda #PLAYER_X_MIN
    sta PLAYER_CONTACT_LEFT       ; greatest allied safe boundary
    lda #208
    sta PLAYER_CONTACT_RIGHT      ; smallest enemy safe boundary
@row:
    lda row_counter
    jsr visible_hull_sector_row
    bcs @next_row
    sty HULL_DRAW_ROW_LO
    stx HULL_DRAW_ROW_HI
    cpx #>CAPITAL_HULL_SECTION_FORWARD_END
    bcc @allied_module
    bne :+
    cpy #<CAPITAL_HULL_SECTION_FORWARD_END
    bcc @allied_module
:
    cpx #>CAPITAL_HULL_SECTION_PROW_END
    bcc :+
    bne @enemy_row
    cpy #<CAPITAL_HULL_SECTION_PROW_END
    bcs @enemy_row
:
    tya
    sec
    sbc #<CAPITAL_HULL_SECTION_FORWARD_END
    tay
    lda allied_prow_collision_boundaries,y
    jmp @allied_boundary
@allied_module:
    lda HULL_DRAW_ROW_LO
    ldx HULL_DRAW_ROW_HI
    jsr resolve_allied_sector_row
    bcs @enemy_row
    tay
    jsr L2_DOCK_BOUNDARY
@allied_boundary:
    cmp PLAYER_CONTACT_LEFT
    bcc :+
    sta PLAYER_CONTACT_LEFT
:
@enemy_row:
    lda HULL_DRAW_ROW_LO
    sec
    sbc #CAPITAL_HULL_SIDE_PHASE_ROWS
    tay
    lda HULL_DRAW_ROW_HI
    sbc #$00
    tax
    bcc @next_row
    cpx #>CAPITAL_HULL_SECTION_FORWARD_END
    bcc @enemy_module
    bne :+
    cpy #<CAPITAL_HULL_SECTION_FORWARD_END
    bcc @enemy_module
:
    cpx #>CAPITAL_HULL_SECTION_PROW_END
    bcc :+
    bne @next_row
    cpy #<CAPITAL_HULL_SECTION_PROW_END
    bcs @next_row
:
    tya
    sec
    sbc #<CAPITAL_HULL_SECTION_FORWARD_END
    tay
    lda enemy_prow_collision_boundaries,y
    jmp @enemy_boundary
@enemy_module:
    tya
    jsr resolve_enemy_sector_row
    bcs @next_row
    tay
    lda enemy_collision_boundaries,y
@enemy_boundary:
    cmp PLAYER_CONTACT_RIGHT
    bcs :+
    sta PLAYER_CONTACT_RIGHT
:
@next_row:
    inc row_counter
    dec PLAYER_CONTACT_ROWS
    beq :+
    jmp @row
:

    lda player_x
    cmp PLAYER_CONTACT_LEFT
    bcc @allied_contact
    clc
    adc #(PLAYER_COLLISION_WIDTH-1)
    cmp PLAYER_CONTACT_RIGHT
    bcs @enemy_contact
@done:
    rts
@allied_contact:
    lda PLAYER_CONTACT_LEFT
    bne @clamp
@enemy_contact:
    lda PLAYER_CONTACT_RIGHT
    sec
    sbc #PLAYER_COLLISION_WIDTH
@clamp:
    sta player_x
    sta HPOSP0
    ldx #$00
    jmp apply_broadside_player_damage

; Preserve the reviewed integration-glue target after replacing the former
; periodic cannon-mask decoder with the smaller encoded-layout selector.
; The separately assembled integration glue calls free_broadside_slot at the
; fixed $76A7 ABI. Replacing the transition catch-ups with the common master
; gate retires this six-byte source pad while preserving that real boundary.
; One byte returned to it 2026-09-28, the net of two changes above it in this
; segment (docs/plans/pickup-colour.md §7 item 2): the broadside contact clamp
; no longer mirrors player_x into HPOSP3 (-3), because P3 is the pickup
; capsule's and a capital sector has no capsule to move, while respawn_player
; returns P3 to the capsule's one-clock size after the explosion (+2). Nothing
; executes here; the jmp above is the only way out of that routine.
white_starfield_broadside_abi_pad:
    .res 1

; Slot A is 16 whole sectors and ends inside handle_player_hull_contact. The
; routine's tail stays resident; only its own head, inside the slot, reaches it.
CAPITAL_SLOT_A_BYTES = 16 * 128
capital_slot_a_end = capital_slot_a + CAPITAL_SLOT_A_BYTES
.assert capital_slot_a = update_broadside, error, "slot A must start at update_broadside"
.assert capital_slot_a_end <= white_starfield_broadside_abi_pad, error, "slot A runs past the capital group"
.assert capital_slot_a_end > handle_player_hull_contact, error, "slot A no longer reaches the contact routine"
free_broadside_slot_layout_lead_pad:
projectile_recycle_broadside_layout_pad:
restore_recycled_row_projectile_underlay:
    ldx #(PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT-1)
@slot:
    lda FIGHTER_PROJECTILE_RENDERED,x
    beq @next
    lda FIGHTER_PROJECTILE_SCREEN_HI,x
    cmp #>GAMEPLAY_DIVIDER_SCREEN
    bne @next
    lda FIGHTER_PROJECTILE_SCREEN_LO,x
    sec
    sbc #<GAMEPLAY_DIVIDER_SCREEN
    cmp #GAMEPLAY_SCREEN_COLUMNS
    bcs @next
    tay
    lda FIGHTER_PROJECTILE_BACKUP_TOP,x
    sta (dst_ptr),y
@next:
    dex
    bpl @slot
    rts
restore_recycled_row_projectile_underlay_end:
; Wait for and atomically consume one token produced by the first gameplay DLI.
; A second sector-loop entry in the same physical frame stalls here; a changed
; token admits exactly one complete simulation/publication iteration.
wait_for_master_pal_frame:
@wait:
    lda PHYSICAL_PAL_FRAME_ID
    cmp GAMEPLAY_PAL_FRAME_CONSUMED
    beq @wait
    sta GAMEPLAY_PAL_FRAME_CONSUMED
    rts
wait_for_master_pal_frame_end:
; PairShot collision runs before the debris simulation tick. A newly admitted,
; wholly hidden slot must not enter geometry. This 11-byte tail replaces ABI
; padding rather than growing runtime or shifting the fixed $76A7 entry.
entity_player_fighter_projectile_hits_visible_debris:
    lda ENTITY_Y
    cmp #ENTITY_GAMEPLAY_TOP
    bcc @miss
    jmp entity_player_fighter_projectile_hits_debris
@miss:
    rts
debris_spawn_gate_broadside_layout_end:
    .res $3F-(debris_spawn_gate_broadside_layout_end-projectile_recycle_broadside_layout_pad)
                                ; consume the remaining fixed-slot ABI padding while
                                ; preserving the fixed integration release ABI.
                                ; $39 -> $3F in music v2 §10.2: music_stop_gameplay
                                ; lost the six bytes of its fire_timer test when
                                ; the shot SFX left channel 1 (owner answer Q-S1),
                                ; and this is the pad that exists to absorb exactly
                                ; that. Nothing executes here.
free_broadside_slot:
    jsr erase_broadside_slot
    lda #BROAD_FREE
    sta BROAD_STATE,x
    sta BROAD_TIMER,x
    sta HPOSM1,x
    sta BROAD_RASTER_TOP,x
    rts
free_broadside_slot_layout_pad:
                                ; former three-byte layout pad now resets Y
.assert free_broadside_slot = $76A7, lderror, "integration release target moved"
.export wait_for_master_pal_frame

.segment "BROADSIDE"

erase_broadside_slot:
broadside_erase_begin:
    stx BROAD_WORK_SLOT
    lda BROAD_PREV_H,x
    beq broadside_erase_end
    lda BROAD_STATE,x
    cmp #BROAD_FLYING
    bne broadside_erase_missile_span
    lda BROAD_ROW_LO,x
    sta dst_ptr
    lda BROAD_ROW_HI,x
    sta dst_ptr+1
    lda BROAD_PREV_H,x           ; stored as previous column + 1
    sec
    sbc #$01
    tay
    lda BROAD_PREV_Y,x
    jsr sanitize_dynamic_near_backing
    sta (dst_ptr),y
    iny
    lda BROAD_COLLISION,x
    jsr sanitize_dynamic_near_backing
    sta (dst_ptr),y
broadside_erase_cells_restored:
    jmp broadside_erase_clear_previous
broadside_erase_missile_span:
    lda BROAD_PREV_H,x
    sta BROAD_WORK_COUNT
    ldy BROAD_PREV_Y,x
broadside_erase_missile_line:
    ldx BROAD_WORK_SLOT
    lda MISSILES,y
    and missile_clear_masks,x
    sta MISSILES,y
    iny
    dec BROAD_WORK_COUNT
    bne broadside_erase_missile_line
broadside_erase_clear_previous:
    lda #$00
    sta BROAD_PREV_H,x
    sta BROAD_PREV_Y,x
    sta BROAD_COLLISION,x
broadside_erase_end:
    ldx BROAD_WORK_SLOT
    rts

; Capital shells are two-cell ANTIC 4 overlays using fixed runtime glyphs.
; Their amber/crimson bodies avoid every COLPM coupling while preserving
; P0-P3, M0, the Interceptor body/scanner, and simultaneous enemy capacity.
.segment "CODE"
render_capital_shell_overlays:
    ldx #$00
@capital:
    lda BROAD_STATE,x
    cmp #BROAD_FLYING
    bne @next
    jsr render_capital_shell_overlay
@next:
    inx
    cpx #BROADSIDE_SLOT_COUNT
    bne @capital
    rts

.segment "BROADSIDE"
draw_broadside_span:
    pha
    lda BROAD_X,x
    sta HPOSM1,x
    pla
draw_broadside_span_at_hpos:
    sta BROAD_WORK_COUNT
    sta BROAD_PREV_H,x
    lsr
    sta BROAD_WORK_VALUE
    lda BROAD_Y,x
    sec
    sbc BROAD_WORK_VALUE         ; BROAD_Y is the warned shell centreline
    sta BROAD_PREV_Y,x
    tay
    lda missile_masks,x
    sta BROAD_WORK_VALUE
@line:
    lda MISSILES,y
    ora BROAD_WORK_VALUE
    sta MISSILES,y
    iny
    dec BROAD_WORK_COUNT
    bne @line
    rts

.segment "ENTITY_CODE"
set_broadside_slot_normal:
    lda BROAD_MISSILE_SIZES     ; reading $D00C returns P0PL, not SIZEM
    and missile_clear_masks,x
    jmp publish_broadside_missile_sizes
    nop

.segment "ENTITY_CODE"
set_broadside_slot_double:
    lda BROAD_MISSILE_SIZES
    and missile_clear_masks,x
    ora missile_double_size_bits,x
    jmp publish_broadside_missile_sizes
    nop

.segment "PICKUP_CODE"
set_broadside_slot_quad:
    lda BROAD_MISSILE_SIZES
    and missile_clear_masks,x
    ora missile_quad_size_bits,x
    jmp publish_broadside_missile_sizes
    nop
; The former two-byte unreachable accounting pad is reclaimed by the Light
; Wingman kernel; the label is kept for existing trace references.
broadside_glue_accounting_pad:

.segment "BROADSIDE"
enemy_frame_heights:
    EMIT_ENEMY_FRAME_HEIGHTS
enemy_size_modes:
    EMIT_ENEMY_SIZE_MODES
enemy_visible_left_insets:
    EMIT_ENEMY_VISIBLE_LEFT_INSETS
enemy_visible_widths:
    EMIT_ENEMY_VISIBLE_WIDTHS
enemy_logical_x_maxs:
    EMIT_ENEMY_LOGICAL_X_MAXS
enemy_accent_rows:
    EMIT_ENEMY_ACCENT_ROWS
enemy_accent_offsets:
    EMIT_ENEMY_ACCENT_OFFSETS
.segment "CODE"
enemy_high_level_profile_legacy_pad:
    .res ENEMY_IMPLEMENTED_COUNT*2,$00
.segment "BROADSIDE"
enemy_weapon_profile_legacy_pad:
    .res ENEMY_IMPLEMENTED_COUNT,$00
enemy_projectile_spawn_y_offsets:
    EMIT_ENEMY_PROJECTILE_SPAWN_Y_OFFSETS
enemy_body_data:
    EMIT_ENEMY_BODY_DATA
enemy_accent_data:
    EMIT_ENEMY_ACCENT_DATA
enemy_runtime_data_end:

.assert enemy_runtime_data_end - enemy_frame_heights = 84, error, "enemy roster broadside tables changed"
.assert * - __BROADSIDE_RUN__ <= $1A00, error, "broadside/runtime pause block exceeds relocation reservation"

.segment "RODATA"

    .assert MAIN_MENU_SCREEN_BYTES <= $400, error, "main-menu screen data exceeds shared buffer"

.include "loader-screen.inc"

.segment "ENTITY_CODE"

; The external pickup record initially lands in its not-yet-unpacked runtime
; reservation. stage_boot_streams preserves it in not-yet-initialised frontend
; charset RAM before the final pickup-code/collision unpack overwrites that copy.
unpack_weapon_pickup_phase_runtime:
    ldx #>WEAPON_PICKUP_COLD_STAGING
    lda #<WEAPON_PICKUP_COLD_STAGING
    sta broadside_read_source+1
    stx broadside_read_source+2
    ldx #>WEAPON_PICKUP_RUNTIME
    lda #<WEAPON_PICKUP_RUNTIME
    sta broadside_destination+1
    stx broadside_destination+2
.if DIRECTOR_ABI_BYTES > 0
    ; The record carries a second, independent stream for the reusable resident
    ; window. The decoder's read operand already points past the first stream's
    ; terminator, so only the destination changes. The GLUE hold has left this
    ; window for idle ring RAM, and nothing writes the window after this.
    jsr broadside_unpack_command
    ldx #>RESIDENT_WINDOW
    lda #<RESIDENT_WINDOW
    sta broadside_destination+1
    stx broadside_destination+2
.endif
    jmp broadside_unpack_command

; Player projectiles form the top of the character stack and are restored by
; the caller first. Effects and interactive entities then unwind here before
; broadside shells are restored by their established routine.
entity_effects_erase:
    ; The pickup's missile plane is erased and republished in the
    ; post-playfield window instead; erasing it here blanked the capsule
    ; before ANTIC had fetched its rows.
    lda EFFECT_RENDERED_MASK
    beq profile_entity_erase_begin
    jsr erase_transient_effect_overlays
profile_entity_erase_begin = *
    ; The debris is no longer erased here. entity_debris_publish erases and
    ; redraws it adjacently: fighter OPEN inside the post-playfield window
    ; (after wait_frame_at_line $77, below the Light), capital frames right
    ; after the entity update, after every transient restore and before every
    ; transient capture. The old image therefore survives one complete ANTIC
    ; pass and no playfield row is ever scanned blank.
    rts

.export profile_entity_erase_begin

erase_transient_effect_overlays:
    ; Slot five is physical reserve and can never acquire valid backing while
    ; EFFECT_ACTIVE_LIMIT is five. Character effects publish at 25 Hz: one
    ; parity owns slots 0/1/2 and the other owns slots 3/4. The other parity
    ; remains visible for its second PAL frame, so preserve both its backing
    ; record and its rendered bit until the following frame.
    lda frame_counter
    and #$01
    tay
    lda effect_stagger_masks,y
    eor #$FF
    sta EFFECT_SCRATCH2
    lda effect_stagger_erase_start,y
    tax
    lda effect_stagger_render_start,y
    sta EFFECT_SCRATCH1
@slot:
    lda entity_slot_bit_masks,x
    and EFFECT_RENDERED_MASK
    beq @next
    lda EFFECT_SCREEN_LO,x
    sta dst_ptr
    lda EFFECT_SCREEN_HI,x
    sta dst_ptr+1
    ldy #$00
    lda EFFECT_BACKING0,x
    sta (dst_ptr),y
@clear_slot:
    lda #$00
    sta EFFECT_DRAWN_MASK,x
    sta EFFECT_SCREEN_HI,x
@next:
    cpx EFFECT_SCRATCH1
    beq @finished
    dex
    jmp @slot
@finished:
    lda EFFECT_RENDERED_MASK
    and EFFECT_SCRATCH2
    sta EFFECT_RENDERED_MASK
    rts

erase_interactive_entity_overlays:
    ; The character layer now contains debris only. Fighter pickup ownership is
    ; isolated in M0-M3. Exact ownership: a cell is restored only while it
    ; still holds the code this record published (ENTITY_BACKING2/3). A cell a
    ; higher layer has overwritten belongs to that layer, which saved the true
    ; lower backing through the debris resolver; the recycled bottom ring row
    ; already carries the divider copy and must not receive a stale byte.
    lda ENTITY_SCREEN_HI
    beq @done
    sta dst_ptr+1
    lda ENTITY_SCREEN_LO
    sta dst_ptr
    ldy #$01
@cell:
    lda ENTITY_BACKING2,y       ; the code this record published in cell Y
    cmp (dst_ptr),y
    bne :+
    lda ENTITY_BACKING0,y
    sta (dst_ptr),y
:
    dey
    bpl @cell
    iny
    sty ENTITY_DRAWN_MASK
    sty ENTITY_SCREEN_HI
@done:
    lda #$00
    sta ENTITY_RENDERED_MASK
    rts

; The only entity event bit is consumed in place on the active path. A
; non-zero spawn timer is the ordinary empty path and stays within the existing
; 123-cycle linked gate together with erase and render.
entity_effects_update:
    jsr update_transient_effects
profile_after_transient_effect_update = *
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    ora ENTITY_STATE+WEAPON_PICKUP_SLOT
    beq :+
    ldx ENTITY_STATE+WEAPON_BOOSTER_SLOT
    beq @pickup
    jsr update_weapon_booster_active
@pickup:
    jsr update_fighter_pickup_pmg
:
profile_after_pickup_booster_update = *
    lda ENTITY_ACTIVE_MASK
    and #$01
    bne @active
    lsr ENTITY_FRAME_EVENTS
    dec ENTITY_SPAWN_TIMER_LO
    bne @done
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_DRAIN
    bcc @spawn
    cmp #CAPITAL_HULL_STATE_OPEN
    bne @defer_spawn
@spawn:
    jmp integration_debris_spawn
@defer_spawn:
    lda #ENTITY_REPEAT_SPAWN_DELAY
    sta ENTITY_SPAWN_TIMER_LO
@done:
    rts

.export profile_after_transient_effect_update, profile_after_pickup_booster_update

@active:
    lda ENTITY_OWNER
    beq :+
    dec ENTITY_OWNER
:
    ; A nonlethal hit clears SHOOTABLE for the remainder of the ascending
    ; projectile scan. Projectile processing precedes this update, so restoring
    ; the canonical debris flags here admits exactly one hit again next frame.
    lda #ENTITY_DEBRIS_INITIAL_FLAGS
    sta ENTITY_FLAGS
    lsr ENTITY_FRAME_EVENTS
    bcc @collision
    lda ENTITY_TIMER
    clc
    adc #ENTITY_VERTICAL_STEP_NUMERATOR
    cmp #ENTITY_VERTICAL_STEP_DENOMINATOR
    bcc :+
    sbc #ENTITY_VERTICAL_STEP_DENOMINATOR
:
    sta ENTITY_TIMER
    bcc @tumble
    lda ENTITY_Y
    clc
    adc ENTITY_VY
    cmp #ENTITY_GAMEPLAY_BOTTOM
    bcc :+
    jmp integration_debris_release
:
    sta ENTITY_Y
@tumble:
    ; The left glyph bases are 110,112,114,116. With carry clear on both
    ; incoming paths, this toggles 110<->112 and 114<->116 without a table.
    lda ENTITY_RENDER_ID
    adc #$02
    eor #$02
    adc #$FE
    sta ENTITY_RENDER_ID
    lda ENTITY_VX
    beq @collision
    inc ENTITY_MOVE_ACCUMULATOR
    lda ENTITY_MOVE_ACCUMULATOR
    cmp #ENTITY_HORIZONTAL_STEP_WORLD_ROWS
    bcc @collision
    lda #$00
    sta ENTITY_MOVE_ACCUMULATOR
    lda ENTITY_X
    clc
    adc ENTITY_VX
    sta ENTITY_X
    cmp #ENTITY_CORRIDOR_LEFT_HPOS
    bcs @right_limit
    lda #ENTITY_CORRIDOR_LEFT_HPOS
    bne @stop_horizontal
@right_limit:
    cmp #(ENTITY_CORRIDOR_RIGHT_HPOS-ENTITY_DEBRIS_WIDTH_HPOS+1)
    bcc @collision
    lda #(ENTITY_CORRIDOR_RIGHT_HPOS-ENTITY_DEBRIS_WIDTH_HPOS)
@stop_horizontal:
    sta ENTITY_X
    lda #$00
    sta ENTITY_VX
@collision:
    ; Slot zero may now be active while its 2x1 cell remains wholly above the
    ; ring. Keep the public Y gate on the live path as well as direct tests.
    jmp entity_collide_player

; Slot one is never offered to the debris allocator. Its dormant fields own
; the qualified-kill counter and the pending/visible capsule. The non-rendered
; booster controller uses reserved slot-two fields, so one capsule may be
; earned and collected while the previous mutually exclusive booster runs.
update_weapon_pickup_active:
    cpx #WEAPON_PICKUP_STATE_PENDING
    bne @motion
    ; PENDING stays wholly above the display. Director retries may extend the
    ; hidden delay, but they can no longer consume any collectible screen path.
    jmp integration_pickup_pending_tick
@motion:
    ; Keep exactly one-half of the selected world speed, expressed directly in
    ; scanlines. The L2 numerator over ten gives 8/9/10 fifths at full speed and
    ; scales every intermediate brake step exactly; the bounded
    ; accumulator therefore advances by one or two scanlines without an
    ; eight-scanline character jump.
    ldx DIFFICULTY_SETTING
    lda ENTITY_TIMER+WEAPON_PICKUP_SLOT
    clc
    adc L2_SCROLL_RATE          ; numerator doubled; same half-world speed at all brake rates
    ldx #$00
@consume_scanline:
    cmp #(WEAPON_PICKUP_FINE_RATE_DENOMINATOR*2)
    bcc @store_fraction
    sbc #(WEAPON_PICKUP_FINE_RATE_DENOMINATOR*2)
    inx
    bne @consume_scanline
@store_fraction:
    sta ENTITY_TIMER+WEAPON_PICKUP_SLOT
    txa
    clc
    adc ENTITY_Y+WEAPON_PICKUP_SLOT
    sta ENTITY_Y+WEAPON_PICKUP_SLOT
    lda ENTITY_Y+WEAPON_PICKUP_SLOT
    cmp #WEAPON_PICKUP_RELEASE_TOP
    bcc weapon_pickup_collide_player
    lda #WEAPON_PICKUP_RELEASE_TOP
    sta ENTITY_Y+WEAPON_PICKUP_SLOT
    jmp weapon_pickup_release
weapon_pickup_collide_player:
    lda player_y
    sec
    sbc ENTITY_Y+WEAPON_PICKUP_SLOT
    cmp #WEAPON_PICKUP_HEIGHT_SCANLINES
    bcc @vertical_overlap
    cmp #(256-PLAYER_COLLISION_LAST_ROW)
    bcc weapon_pickup_collision_done
@vertical_overlap:
    lda player_x
    sec
    sbc ENTITY_X+WEAPON_PICKUP_SLOT
    cmp #WEAPON_PICKUP_WIDTH_HPOS
    bcc weapon_pickup_collect
    cmp #(256-(PLAYER_COLLISION_WIDTH-1))
    bcc weapon_pickup_collision_done
weapon_pickup_collect:
    jmp pickup_collect_dispatch
weapon_pickup_collect_booster:
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    bne @hud_backed_up
    jsr backup_weapon_booster_hud
@hud_backed_up:
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    cmp #WEAPON_PICKUP_STATE_SHIELD
    bne :+
    jsr restore_player_fighter_normal_colors
:
    lda ENTITY_TYPE+WEAPON_PICKUP_SLOT
    cmp #WEAPON_PICKUP_TYPE_SHIELD
    beq @shield_duration
    lda #<PLAYER_FIGHTER_SPREAD_SHOT_DURATION
    sta ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    lda #>PLAYER_FIGHTER_SPREAD_SHOT_DURATION
    sta ENTITY_MOVE_ACCUMULATOR+WEAPON_BOOSTER_SLOT
    bne @activate
@shield_duration:
    lda #<PLAYER_FIGHTER_SHIELD_DURATION
    sta ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    lda #>PLAYER_FIGHTER_SHIELD_DURATION
    sta ENTITY_MOVE_ACCUMULATOR+WEAPON_BOOSTER_SLOT
@activate:
    lda ENTITY_TYPE+WEAPON_PICKUP_SLOT
    clc
    adc #WEAPON_PICKUP_STATE_RAPID
    sta ENTITY_STATE+WEAPON_BOOSTER_SLOT
    lda #$00
    sta ENTITY_STATE+WEAPON_PICKUP_SLOT
    sta ENTITY_HP+WEAPON_PICKUP_SLOT
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    cmp #WEAPON_PICKUP_STATE_SHIELD
    bne :+
    jsr update_shield_player_fighter_colors
:
    jmp show_weapon_booster_hud
weapon_pickup_collision_done:
    rts
update_weapon_booster_active:
    cpx #WEAPON_PICKUP_STATE_RAPID
    beq weapon_pickup_rapid_tick
    cpx #WEAPON_PICKUP_STATE_SPREAD
    beq weapon_pickup_rapid_tick
    cpx #WEAPON_PICKUP_STATE_SHIELD
    bne weapon_pickup_collision_done
weapon_pickup_rapid_tick:
    lda ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    bne :+
    dec ENTITY_MOVE_ACCUMULATOR+WEAPON_BOOSTER_SLOT
:
    dec ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    lda ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    ora ENTITY_MOVE_ACCUMULATOR+WEAPON_BOOSTER_SLOT
    beq @expired
    cpx #WEAPON_PICKUP_STATE_SHIELD
    bne @hud
    jsr update_shield_player_fighter_colors
@hud:
    jmp update_weapon_booster_hud
@expired:
    jmp weapon_booster_release

integration_pickup_reveal_body:
    ; Activation has one canonical Y. Retain the original carry=1 contract;
    ; compressible padding below preserves every following ENTITY_CODE ABI.
    lda #WEAPON_PICKUP_ACTIVATION_TOP
    cmp #(WEAPON_PICKUP_ACTIVATION_TOP-1)
    sta ENTITY_Y+WEAPON_PICKUP_SLOT
    lda #$00
    sta ENTITY_TIMER+WEAPON_PICKUP_SLOT
    lda #WEAPON_PICKUP_STATE_ACTIVE
    sta ENTITY_STATE+WEAPON_PICKUP_SLOT
    ora ENTITY_ACTIVE_MASK
    sta ENTITY_ACTIVE_MASK
    inc ENTITY_ACTIVE_COUNT
    rts
; Zero is the OPEN frame latch; every non-OPEN state bypasses fighter
; publication and retains the reviewed capital frame start.
begin_fighter_projectile_frame:
    lda CAPITAL_SECTOR_STATE
    eor #CAPITAL_HULL_STATE_OPEN
    sta FIGHTER_PROJECTILE_PUBLICATION_FRAME
    bne @capital
    rts
@capital:
    jmp begin_capital_projectile_frame
    .byte $00,$00

; Called only after the authoritative score path has accepted a lethal PlayerFighter
; projectile source. Other deaths never reach this counter.
weapon_pickup_record_qualified_kill:
    inc ENTITY_HP+WEAPON_PICKUP_SLOT
    lda ENTITY_HP+WEAPON_PICKUP_SLOT
    cmp #WEAPON_PICKUP_QUALIFIED_KILLS
    bcc weapon_pickup_count_incomplete
    lda FIGHTER_EXPLOSION_X+FIGHTER_EXPLOSION_ENEMY_SLOT
; A = the kill's screen X. The capsule spawn, the corridor clamp, the type
; rotation and the pending timer are all below this label, so the debris entry
; in PICKUP_CODE reaches them by name rather than copying them (owner decision
; 2026-09-22). ENTITY_CODE has a one-byte free tail, so this is a label and
; nothing else: zero bytes.
weapon_pickup_spawn_capsule_at:
    clc
    adc #$04
    cmp #ENTITY_CORRIDOR_LEFT_HPOS
    bcs :+
    lda #ENTITY_CORRIDOR_LEFT_HPOS
:
    cmp #(ENTITY_CORRIDOR_RIGHT_HPOS-WEAPON_PICKUP_WIDTH_HPOS+1)
    bcc :+
    lda #(ENTITY_CORRIDOR_RIGHT_HPOS-WEAPON_PICKUP_WIDTH_HPOS)
:
    sta ENTITY_X+WEAPON_PICKUP_SLOT
    lda #WEAPON_PICKUP_SPAWN_TOP
    nop                         ; keep the reviewed packed layout stable
    sta ENTITY_Y+WEAPON_PICKUP_SLOT
    ; Publish the pending fields before tail-dispatching type selection. The
    ; selector's RTS now returns directly to this spawn's caller. At the boss
    ; install only, its JMP operand selects the ordinary rotation: LIFE is
    ; SPACE-only, so a boss spawn pays no C policy/RNG call.
    lda #WEAPON_PICKUP_PENDING_TIMER_LOAD
    sta ENTITY_TIMER+WEAPON_PICKUP_SLOT
    lda #WEAPON_PICKUP_STATE_PENDING
    sta ENTITY_STATE+WEAPON_PICKUP_SLOT
    lda #$00
    sta ENTITY_HP+WEAPON_PICKUP_SLOT
    jmp LIFE_CAPSULE_PICK
weapon_pickup_select_operand = *-2
    .assert weapon_pickup_select_operand = LIFE_CAPSULE_SELECT_OPERAND, lderror, "LIFE selector patch operand moved"
; The score tag carries the diamond mask index in its low nibble.
; The high bit selects the distinct award rule.
pickup_collect_dispatch:
    bit ENTITY_TYPE+WEAPON_PICKUP_SLOT
    bpl @ordinary
    jmp ASTEROID_BONUS_COLLECT
@ordinary:
    jmp LIFE_CAPSULE_COLLECT
pickup_debris_drop_gate:
    lda ENTITY_STATE+WEAPON_PICKUP_SLOT
    ora ASTEROID_BONUS_ACTIVE
    rts
; The count is not complete yet, so nothing is spawned. A global label because
; weapon_pickup_spawn_capsule_at above it fences the cheap @locals it used to
; share with the branch.
weapon_pickup_count_incomplete:
    rts
.export weapon_pickup_select_operand

.segment "STARFIELD"
; The relocated STARFIELD block is writable RAM. Its ten-byte backing record
; retains the exact pre-booster HUD cells across refresh and type replacement.
backup_weapon_booster_hud:
    ldx #(HUD_BOOSTER_CELLS-1)
@cell:
    lda SCREEN+HUD_BOOSTER_OFFSET,x
    sta hud_booster_backing,x
    dex
    bpl @cell
    rts

restore_weapon_booster_hud:
    ldx #(HUD_BOOSTER_CELLS-1)
@cell:
    lda hud_booster_backing,x
    sta SCREEN+HUD_BOOSTER_OFFSET,x
    dex
    bpl @cell
    rts

weapon_pickup_release_active_mask:
    lda ENTITY_ACTIVE_MASK
    and #WEAPON_PICKUP_ACTIVE_MASK
    beq @done
    eor ENTITY_ACTIVE_MASK
    sta ENTITY_ACTIVE_MASK
    dec ENTITY_ACTIVE_COUNT
    jmp release_fighter_pickup_pmg_hardware
@done:
    rts

.segment "ENTITY_CODE"
weapon_pickup_release:
    jsr weapon_pickup_release_active_mask
    lda #$00
    sta ENTITY_STATE+WEAPON_PICKUP_SLOT
    ; Pending/visible fields are never read in state zero. The separately
    ; reserved booster controller and its HUD remain untouched.
    sta ENTITY_HP+WEAPON_PICKUP_SLOT
    rts

; The capsule owns PLAYER3 alone now, so releasing it is exactly blanking its
; sixteen rows: PRIOR stays $00 for the whole of gameplay and the reviewed
; fighter/capital missile sizes are init_broadside's, set once per gameplay
; start and never disturbed by a pickup.
release_fighter_pickup_pmg_hardware:
    jmp clear_fighter_pickup_pmg

weapon_booster_release:
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    cmp #WEAPON_PICKUP_STATE_SHIELD
    bne :+
    jsr restore_player_fighter_normal_colors
:
    lda #$00
    sta ENTITY_STATE+WEAPON_BOOSTER_SLOT
    sta ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    sta ENTITY_MOVE_ACCUMULATOR+WEAPON_BOOSTER_SLOT
    jmp restore_weapon_booster_hud

; Life loss and gameplay teardown clear pending, visible and booster states,
; while an idle partial kill count remains owned until new-game page init.
weapon_pickup_clear_lifecycle:
    lda ENTITY_STATE+WEAPON_PICKUP_SLOT
    beq :+
    jsr weapon_pickup_release
:
    lda ENTITY_STATE+WEAPON_BOOSTER_SLOT
    bne weapon_booster_release
    rts

; An uncollected capsule is sector-local. The separate booster controller
; intentionally survives a live full-sector transition.
weapon_pickup_clear_sector:
    lda ENTITY_STATE+WEAPON_PICKUP_SLOT
    beq @done
    cmp #WEAPON_PICKUP_STATE_PENDING
    beq @done                    ; preserve and freeze pending across capital
    jmp weapon_pickup_release
@done:
    rts

; Debris allocation is intentionally fixed to slot zero even though the
; physical SoA reserves four slots and slot one can host a capsule independently.
; The entity LFSR cannot perturb Interceptor, starfield, broadside or weapon cadence.
entity_spawn_debris:
    lda ENTITY_ACTIVE_MASK
    and #$01
    bne @done
    jsr entity_next_rng
    and #$03
    asl
    adc #ENTITY_DEBRIS_GLYPH_BASE
    sta ENTITY_RENDER_ID
    lda ENTITY_RNG_STATE
    lsr
    lsr
    and #$03
    tax
    lda entity_trajectory_vx,x
    sta ENTITY_VX
    jsr entity_next_rng
    and #$03
    cmp #ENTITY_SAFE_SPAWN_COLUMNS
    bne :+
    lsr
:
    asl
    asl
    adc #ENTITY_SAFE_SPAWN_LEFT_HPOS
    sta ENTITY_X
    lda #(ENTITY_GAMEPLAY_TOP-ENTITY_DEBRIS_HEIGHT_SCANLINES)
    sta ENTITY_Y
    lda #ENTITY_DEBRIS_INITIAL_FLAGS
    sta ENTITY_FLAGS
    lda #ENTITY_DEBRIS_VY
    sta ENTITY_VY
    lda #$00
    sta ENTITY_MOVE_ACCUMULATOR
    sta ENTITY_TIMER
    sta ENTITY_OWNER
    lda #ENTITY_TYPE_DEBRIS       ; type, state, collision and slot-zero mask are one
    sta ENTITY_TYPE
    sta ENTITY_STATE
    sta ENTITY_COLLISION_CATEGORY
    sta ENTITY_ALLOCATION_RESULT
    ora ENTITY_ACTIVE_MASK
    sta ENTITY_ACTIVE_MASK
    inc ENTITY_ACTIVE_COUNT
    lda #ENTITY_DEBRIS_HP
    sta ENTITY_HP
@done:
    rts

entity_next_rng:
    lda ENTITY_RNG_STATE
    asl
    bcc :+
    eor #$1D
:
    sta ENTITY_RNG_STATE
    rts

; COMPLETE lasts for exactly one full ring reconstruction pass. No debris
; can spawn in DRAIN or COMPLETE. The post-pass OPEN state keeps the same
; full-width starfield and combat behavior, but gives the entity scheduler a
; deterministic legal boundary and restores the normal initial spawn delay.
entity_begin_sector_complete:
    jsr clear_transient_effects
    jsr weapon_pickup_clear_sector
    jmp HYBRID_SECTOR_BEGIN_COMPLETE

; COMPLETE receives exactly one full ring reconstruction pass. The
; following OPEN frame starts with the normal delayed entity scheduler. This
; helper is called only by the relocated hull/sector runtime and shares its
; remaining BROADSIDE reservation rather than expanding packed ENTITY_CODE.
.segment "BROADSIDE"
entity_complete_scroll_tick:
    jmp HYBRID_SECTOR_COMPLETE_SCROLL_TICK
.ifdef ENEMY_LIGHT_TICK
; X selects the Light archetype record. Keep the fixed BROADSIDE entry pad.
LIGHT_SCORE_BCD = ENEMY_ARCHETYPE_TABLE+10
light_add_score:
    lda LIGHT_SCORE_BCD,x
    jmp score_add_bcd_low
.else
    .res 6,$EA                  ; preserve fixed BROADSIDE entry addresses
.endif
; Reuse the rest of the 17-byte pad for the rare fifth-digit carry.
score_add_carry:
    inc score_bcd_top
    lda score_bcd_top
    cmp #10
    bcc score_add_carry_done
    jmp score_saturate
    .assert * - entity_complete_scroll_tick = 20, error, "score carry exceeds the BROADSIDE pad"

.segment "ENTITY_CODE"

; PlayerFighter projectiles remain the owners of their existing ascending slot scan.
; A destroyed debris keeps its coordinates until the end of the frame so a
; higher slot remains active after the lowest matching slot wins. Carry set is
; reserved for the existing enemy damage path; debris is consumed here and
; returns carry clear.
entity_player_fighter_projectile_target:
    lda ENTITY_ACTIVE_MASK
    and #$01
    bne @active
    lda ENTITY_SPAWN_TIMER_LO
    cmp #ENTITY_SHOT_RESPAWN_DELAY
    bne entity_player_fighter_projectile_enemy_target
    ; Once the lowest matching slot has destroyed debris, every higher slot
    ; stays active for the remainder of this deterministic ascending scan.
    clc
    rts
@active:
    jsr entity_player_fighter_projectile_hits_visible_debris
    bcc entity_player_fighter_projectile_enemy_target
    ; Consult the per-frame shootable latch only after the cheap swept
    ; geometry says this slot could hit. Ordinary misses therefore retain the
    ; bounded active-debris path without paying the category test repeatedly.
    lda ENTITY_FLAGS
    and #ENTITY_FLAG_SHOOTABLE
    beq entity_player_fighter_projectile_enemy_target
    jsr player_fighter_projectile_hits_enemy
    bcc entity_player_fighter_projectile_debris_target
    ; Both targets intersect the swept path. Upward fire meets the target with
    ; the greater bottom edge first; the BCS equality case gives debris the tie.
    ; Both targets intersect the same seven-scanline upward sweep, so the
    ; signed bottom-edge delta is bounded and cannot cross the sign boundary.
    lda ENTITY_Y
    sec
    sbc ENEMY_TARGET_Y
    bmi @enemy_first
    cmp #(ENEMY_RELEASE_FRAME_HEIGHT-ENTITY_DEBRIS_HEIGHT_SCANLINES)
    bcs entity_player_fighter_projectile_debris_target
@enemy_first:
    sec
    rts
entity_player_fighter_projectile_debris_target:
    lda #FIGHTER_PROJECTILE_FREE
    sta FIGHTER_PROJECTILE_ACTIVE,x
entity_debris_hit:
    dec ENTITY_HP
    beq entity_debris_destroyed
    lda #(ENTITY_DEBRIS_INITIAL_FLAGS-ENTITY_FLAG_SHOOTABLE)
    sta ENTITY_FLAGS
    lda #ENTITY_HIT_FLASH_TIMER_LOAD
    sta ENTITY_OWNER
    clc
    rts
entity_debris_destroyed:
    jsr spawn_debris_destruction_effects
    jsr integration_debris_release
    jsr debris_shot_reward
    ; The empty-pool update later in this frame consumes the extra count. The
    ; transient +1 also identifies the destroyed snapshot to higher shot slots.
    inc ENTITY_SPAWN_TIMER_LO
    clc
    rts
entity_player_fighter_projectile_enemy_target:
    jmp player_fighter_projectile_hits_enemy
entity_debris_shot = entity_player_fighter_projectile_debris_target

; Two callers, both player-caused destruction: debris_shot_reward, reached from
; entity_debris_destroyed (the lethal PlayerFighter shot), and
; debris_contact_destroyed (the lethal player contact through
; entity_player_debris_overlap). Owner rule: a kill scores
; whether or not the player survives it, so contact awards exactly what a shot
; awards. Debris released by the despawn path (entity_despawn_debris), by
; falling past ENTITY_GAMEPLAY_BOTTOM or by a sector DRAIN/COMPLETE boundary
; still never calls it. Same mechanism as light_add_score /
; add_archetype_score_tail: one packed BCD add and the shared HUD refresh.
add_debris_score:
    lda #DEBRIS_SCORE
add_score_bcd_low = *
    jsr score_add_bcd_low
    jmp update_score_display

; The projectile is one HPOS unit wide. Its two-scanline previous/current
; positions form the same inclusive swept interval already used for fighters.
.segment "CODE"
entity_player_fighter_projectile_hits_debris:
    lda FIGHTER_PROJECTILE_X,x
    sec
    sbc ENTITY_X
    cmp #ENTITY_DEBRIS_WIDTH_HPOS
    bcs @miss
    lda FIGHTER_PROJECTILE_Y,x
    sec
    sbc ENTITY_Y
    cmp #ENTITY_DEBRIS_HEIGHT_SCANLINES
    bcc @hit
    cmp #(256-(PLAYER_FIGHTER_PROJECTILE_SPEED+PLAYER_FIGHTER_PROJECTILE_HEIGHT-1))
    bcc @miss
@hit:
    sec
    rts
@miss:
    clc
    rts

; Half-open X and inclusive visible-row tests mirror the existing projectile
; collision contract. Coordinates outside 24..199 cannot reach this path.
.segment "ENTITY_CODE"
entity_collide_player:
    lda ENTITY_Y
    cmp #ENTITY_GAMEPLAY_TOP
    bcc entity_collision_miss
    cmp #ENTITY_GAMEPLAY_BOTTOM
    bcs entity_collision_miss
entity_collide_player_active:
    lda player_y
    sec
    sbc ENTITY_Y
    cmp #ENTITY_DEBRIS_HEIGHT_SCANLINES
    bcc @vertical_overlap
    cmp #(256-PLAYER_COLLISION_LAST_ROW)
    bcc entity_collision_miss
@vertical_overlap:
    lda player_x
    sec
    sbc ENTITY_X
    cmp #ENTITY_DEBRIS_WIDTH_HPOS
    bcc @overlap
    cmp #(256-(PLAYER_VISIBLE_WIDTH_HPOS-1))
    bcc entity_collision_miss
@overlap:
entity_player_debris_overlap = *
    lda BROAD_DAMAGE_APPLIED
    bne entity_collision_miss
    ldx DIFFICULTY_SETTING
    lda debris_contact_damage_by_difficulty,x
    jsr apply_player_damage
    lda BROAD_DAMAGE_APPLIED
    beq entity_collision_miss
entity_damage_applied:
    ; Owner rule: destroying something scores whether or not the player
    ; survives doing it, so a lethal contact awards the same DEBRIS_SCORE as a
    ; lethal shot. ENTITY_CODE has one free byte before the DIRECTOR_C_PRE
    ; record at $9D5E, so the award is the existing jmp retargeted at the
    ; three-byte BROADSIDE prologue that falls through into the release.
    jmp debris_contact_destroyed
entity_collision_miss:
    rts

entity_despawn_debris:
    lda ENTITY_ACTIVE_MASK
    and #$01
    beq :+
    dec ENTITY_ACTIVE_COUNT
:
    lda ENTITY_ACTIVE_MASK
    and #$FE
    sta ENTITY_ACTIVE_MASK
    lda #$00
    sta ENTITY_STATE
    sta ENTITY_ALLOCATION_RESULT
    sta ENTITY_OWNER
    lda #ENTITY_REPEAT_SPAWN_DELAY
    sta ENTITY_SPAWN_TIMER_LO
    rts

; Final debris destruction owns the complete five-slot active slice. Normal
; respawn delay is longer than every TTL, so destruction instances cannot
; overlap; the sixth physical slot remains reserved and inactive.
.segment "CODE"
spawn_debris_destruction_effects:
    ; A debris event later than a deferred Interceptor event wins. In the released
    ; frame order all old backing is already erased; clear its state before the
    ; five admitted slots are reused. The reset preserves projectile-slot X.
    jsr clear_transient_effects
    lda ENTITY_X
    ldy ENTITY_Y
spawn_breakup_effects_at:
    sta EFFECT_SCRATCH0
    sty EFFECT_SCRATCH1
    txa
    pha
    ldx #EFFECT_DEBRIS_FRAGMENT_COUNT
@fragment:
    lda #EFFECT_TYPE_DEBRIS_FRAGMENT
    sta EFFECT_TYPE,x
    lsr
    sta EFFECT_STATE,x
    lda #EFFECT_DEBRIS_FRAGMENT_TIMER_LOAD
    sta EFFECT_TIMER,x
    lda EFFECT_SCRATCH0
    clc
    adc #$04
    sta EFFECT_X,x
    lda EFFECT_SCRATCH1
    clc
    adc #$04
    sta EFFECT_Y,x
    lda #EFFECT_FRAGMENT_GLYPH_BASE
    sta EFFECT_RENDER_ID,x
    dex
    bpl @fragment

    ; Slot zero is a core by fixed pool role; all five cells share the generic
    ; collisionless renderer. Retag only its semantic type after the loop.
    lsr EFFECT_TYPE
    lda EFFECT_SCRATCH0
    sta EFFECT_X
    sty EFFECT_Y
    lda #EFFECT_DEBRIS_CORE_TIMER_LOAD
    sta EFFECT_TIMER
    lda ENTITY_RENDER_ID
    sta EFFECT_RENDER_ID
    lda #EFFECT_DEBRIS_FRAGMENT_COUNT+1
    sta EFFECT_ACTIVE_COUNT
    lda #EFFECT_DEBRIS_ACTIVE_MASK
    sta EFFECT_ACTIVE_MASK
    pla
    tax
    rts

; Keep the legacy entry point used by the lethal-hit dispatcher, but do not
; enter the generic debris allocator or clear any already-active effect.
.segment "CODE"
spawn_interceptor_breakup_effects:
    ; HEAVY BREAK-UP, owner smoke 2026-09-21. Until this task a Heavy of either
    ; archetype "vanished in a flash": render_shared_fighter_explosions reads
    ; FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT only, so the six-phase PMG
    ; explosion was never drawn for the enemy slot and the 24-frame timer was a
    ; lifecycle hold, not an animation. The only feedback was the four-frame
    ; COLBK flash. That was the literal implementation and not a regression;
    ; the owner reversed it here.
    ;
    ; Already-emitted hostile PairShots stay independent of their emitter
    ; (owner decision 2026-09-17): they keep their normal lifecycle after the
    ; kill, and nothing below touches them.
    ;
    ; The body is in PICKUP_CODE, so this resident site stays a three-byte jmp.
    jmp heavy_death_feedback

; Retain an unreachable instrumentation symbol so native traces positively
; prove that no delayed Raider character materialisation executes.
materialize_interceptor_breakup_effects:
    rts

; Only gameplay-debris destruction owns this generic five-slot path. All TTLs
; freeze while paused.
update_transient_effects:
    lda EFFECT_ACTIVE_MASK
    beq @done
    lda EFFECT_STATE
    beq @fragments
    dec EFFECT_TIMER
    bne @fragments
    dec EFFECT_ACTIVE_MASK
    dec EFFECT_ACTIVE_COUNT
    lsr EFFECT_STATE
@fragments:
    ; A non-zero pool mask always implies the four fixed fragment slots are
    ; alive: every production allocator creates all five slots atomically and
    ; only the core expires independently. Avoid a redundant slot-one probe.
    lda ENTITY_FRAME_EVENTS
    and #ENTITY_EVENT_WORLD_ROW_ADVANCED
    sta EFFECT_SCRATCH0
    lda frame_counter
    and #$01
    tay
    lda effect_stagger_masks,y
    sta EFFECT_SCRATCH1
    ldx #EFFECT_DEBRIS_FRAGMENT_COUNT
@slot:
    dec EFFECT_TIMER,x
    lda EFFECT_X,x
    clc
    adc effect_fragment_vx,x
    sta EFFECT_X,x
    ; The two fragment shapes remain part of the visual language, but advance
    ; only on this slot's 25 Hz publication tick. Toggling at 50 Hz would
    ; sample the same shape on every staggered draw.
    lda entity_slot_bit_masks,x
    and EFFECT_SCRATCH1
    beq :+
    lda EFFECT_RENDER_ID,x
    eor #$01
    sta EFFECT_RENDER_ID,x
:
    lda EFFECT_Y,x
    clc
    adc effect_fragment_vy,x
    clc
    adc EFFECT_SCRATCH0
    ; A local +/-2 step can approach either unsigned wrap only after leaving
    ; the playfield. Do not commit modulo results 0..3: retaining the previous
    ; off-screen Y keeps that fragment hidden until the common TTL expires.
    cmp #$04
    bcc @next
    sta EFFECT_Y,x
@next:
    dex
    bne @slot
    lda EFFECT_TIMER+1
    beq clear_transient_effects
@done:
    rts
    ; Preserve the reviewed entry points below this routine. The wrap guard
    ; replaces a five-byte redundant probe with four live bytes; one cold pad
    ; keeps every existing integration ABI address unchanged.
    .res 1,$EA

; Lifecycle reset releases collisionless effects but deliberately preserves
; a current frame's backing records. If called after rendering (sector COMPLETE),
; the next frame's reverse erase still restores the exact lower layers.
.segment "CODE"
clear_transient_effects:
    lda PLAYER_LIFECYCLE
    cmp #PLAYER_DYING
    bne :+
    jsr weapon_pickup_clear_lifecycle
:
    lda #$00
    sta EFFECT_ACTIVE_MASK
    sta EFFECT_ACTIVE_COUNT
    ; The six existing state bytes sit directly after the pending latch, so the
    ; replacement/reset path clears exactly those seven bytes. Scratch, type
    ; and timers are ignored while inactive and overwritten before publication.
    ldy #(EFFECT_STATE+EFFECT_SLOT_COUNT-1-EFFECT_ALLOCATION_RESULT)
@slot:
    sta EFFECT_ALLOCATION_RESULT,y
    dey
    bpl @slot
    rts

.segment "ENTITY_CODE"

; Render after scroll and shell publication but before PlayerFighter projectiles,
; which remain readable over debris and effects. Logical Y is authoritative.
; Ordinary entities cache the pointer until next-frame erase; the fixed pickup
; keeps its four physical A2 cells resident until release.
entity_effects_render:
    ; Effects only: the debris is published by entity_debris_publish (see
    ; entity_effects_erase). Effects render above it in both sector kinds.
    lda EFFECT_ACTIVE_MASK
    beq :+
    jmp render_transient_effect_overlays
:
    rts

.segment "ENTITY_CODE"
render_interactive_entity_overlays:
    ; Character ownership is now limited to the accepted slot-zero debris path.
    lda ENTITY_ACTIVE_MASK
    lsr
    bcc @done
    lda ENTITY_Y
    cmp #ENTITY_GAMEPLAY_TOP
    bcc @done
    cmp #ENTITY_GAMEPLAY_BOTTOM
    bcs @done
    sec
    sbc #ENTITY_GAMEPLAY_TOP
    lsr
    lsr
    lsr
    adc #$01                    ; mapper row zero is the fixed divider
    tax
    dex
    lda PLAYFIELD_ROW_LO,x
    sta dst_ptr
    lda PLAYFIELD_ROW_HI,x
    sta dst_ptr+1
    lda ENTITY_X
    sec
    sbc #GAMEPLAY_LEFT_HPOS
    lsr
    lsr
    adc dst_ptr
    sta dst_ptr
    sta ENTITY_SCREEN_LO
    lda dst_ptr+1
    adc #$00
    sta ENTITY_SCREEN_HI
    sta dst_ptr+1
    ; X = cell: ENTITY_BACKING0,x is the lower backing and ENTITY_BACKING2,x
    ; the published screen code (see the ENTITY_STATE layout). DRAWN_MASK
    ; records the cells actually written; a cell yielded to an effect stays 0.
    ldx #$00
    stx ENTITY_DRAWN_MASK
@cell:
    ldy #$00
    lda (dst_ptr),y
    jsr debris_capture_resolve  ; near owns no underlay; Light gives its own
    ; Effects are above debris but render mid-frame, so a retained 25 Hz
    ; effect cell may still be visible here: keep its lower backing and leave
    ; its glyph alone (cmp EFFECT_SCRATCH0 is the resolver's unchanged test).
    jsr resolve_effect_backing_below_transient_effect
    sta ENTITY_BACKING0,x
    cmp EFFECT_SCRATCH0
    php
    txa
    ora ENTITY_RENDER_ID        ; even base + cell bit
    ; VS65-192 (owner friend/foe rule): always the inverse code, so the bank's
    ; selector 3 is the region's hostile COLPF3 (it drew steel COLPF1, the
    ; allied blue). The 2-frame hit flash keeps its ENTITY_OWNER timer; the
    ; inverse it set had no visible pixel in the old white/steel art either.
    ora #$80
    sta ENTITY_BACKING2,x       ; the published code, checked by the erase
    ldy #$00
    plp
    bne :+
    sta (dst_ptr),y
    lda entity_slot_bit_masks,x
    ora ENTITY_DRAWN_MASK
    sta ENTITY_DRAWN_MASK
:
    inc dst_ptr
    bne :+
    inc dst_ptr+1
:
    inx
    cpx #ENTITY_DEBRIS_GLYPHS_PER_PHASE
    bne @cell
    inc ENTITY_RENDERED_MASK
@done:
    rts
    ; VS65-192: the five bytes the hit flash's inverse test took (ldy/beq/ora
    ; above), kept so every later ENTITY_CODE address stays where it was.
    ; Never executed.
    .res 5

; Effects render above the moving character debris. If an effect claims either
; currently-rendered debris cell, its backing must be the debris record's lower
; backing rather than the visible debris glyph. The 16-bit subtraction handles
; the legal row-end crossing and leaves A/Y in the form expected by the effect
; publisher. This is deliberately local to the one accepted debris record.
.segment "A2_KERNEL"
resolve_effect_backing_below_interactive_debris:
    sta EFFECT_SCRATCH0
    lda ENTITY_SCREEN_HI
    beq @unchanged
    lda dst_ptr
    sec
    sbc ENTITY_SCREEN_LO
    tay
    lda dst_ptr+1
    sbc ENTITY_SCREEN_HI
    bne @unchanged
    cpy #$02
    bcs @unchanged
    lda ENTITY_BACKING0,y       ; cell 0 / cell 1 backing (see ENTITY_BACKING0)
    ldy #$00
    rts
@unchanged:
    ldy #$00
    lda EFFECT_SCRATCH0
    rts

.export resolve_effect_backing_below_interactive_debris
.segment "PICKUP_CODE"
; Fighter-only pickup wrapper. PENDING is frozen outside OPEN; ACTIVE is
; updated and republished to PLAYER3 only in fighter OPEN. Movement, collection
; and booster policy only. The player plane is published separately in the
; post-playfield window by publish_fighter_pickup_pmg.
update_fighter_pickup_pmg:
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_OPEN
    bne pickup_pmg_rts          ; VS65-246: the clear's RTS (its own went to G6)
    ldx ENTITY_STATE+WEAPON_PICKUP_SLOT
    beq pickup_pmg_rts
    jmp update_weapon_pickup_active

clear_fighter_pickup_pmg:
    lda ENTITY_SCREEN_HI+WEAPON_PICKUP_SLOT
    beq @done
    ldy ENTITY_SCREEN_LO+WEAPON_PICKUP_SLOT
    ldx #WEAPON_PICKUP_HEIGHT_SCANLINES
    lda #$00
@line:
    sta PLAYER3,y
    iny
    dex
    bne @line
    sta ENTITY_SCREEN_HI+WEAPON_PICKUP_SLOT
@done:
    rts
pickup_pmg_rts = * - 1          ; VS65-246: the RTS above, for update_fighter_pickup_pmg

; ANTIC fetches one player byte per scanline, so the plane must already hold
; the capsule when the beam reaches its rows. Publishing here - inside the same
; post-playfield window as the character layers - leaves the image valid for
; the whole of the next frame's pass. Falls through into the renderer.
publish_fighter_pickup_pmg:
    jsr clear_fighter_pickup_pmg
    lda ENTITY_STATE+WEAPON_PICKUP_SLOT
    cmp #WEAPON_PICKUP_STATE_ACTIVE
    beq render_fighter_pickup_pmg
    rts

render_fighter_pickup_pmg:
    ; VS65-213 (critic VS65-210 G2): the drawn flag and the top row come from
    ; pickup_pmg_top, in the dead bytes after boss_enter_head's JMP, so the
    ; HUD clip below costs this routine no byte.
    jsr pickup_pmg_top
    ; VS65-246: C = 1 here - the only entry is publish_fighter_pickup_pmg's
    ; BEQ after its CMP (equal sets C), and pickup_pmg_top keeps it - so no
    ; CLC (its byte went to the cut below).
    adc #(PMG_DMA_CAPTURE_Y_OFFSET - 1)
    tay
    sta ENTITY_SCREEN_LO+WEAPON_PICKUP_SLOT
    ; VS65-246 (owner order 2026-12-10, critic VS65-237 G6): a capsule with 3
    ; rows or fewer left above the HUD draws none - its cap alone read as a
    ; stray bar on the playfield's last line. It still falls and is collected
    ; by coordinates, so play is unchanged. 4 cycles a frame (2 fewer: no CLC).
    cpy #(GAMEPLAY_BOTTOM - 3)
    bcs @done
    ; One player object at SIZEP3 = 0 spans the same eight colour clocks the
    ; four fifth-player missiles used to, from one HPOS instead of four.
    lda ENTITY_X+WEAPON_PICKUP_SLOT
    sta HPOSP3
    ; The low nibble selects a sixteen-row silhouette. The high bit marks
    ; score-only collection and shifts out of the source index.
    lda ENTITY_TYPE+WEAPON_PICKUP_SLOT
    asl
    asl
    asl
    asl
    tax
@line:
    ; VS65-213 (critic VS65-210 G2): the capsule's rows sit at PMG line
    ; ENTITY_Y + PMG_DMA_CAPTURE_Y_OFFSET and it falls until ENTITY_Y reaches
    ; GAMEPLAY_BOTTOM, so over its last 23 lines it drew rows on the HUD (amber on
    ; SCORE). No row at or below the HUD's first PMG line (GAMEPLAY_BOTTOM,
    ; where player_y's rows end) is drawn: the capsule slides under the HUD.
    ; Collision is by coordinates, so play is unchanged. +4 cycles a row.
    cpy #GAMEPLAY_BOTTOM
    bcs @done
    lda fighter_pickup_pmg_shape,x
    sta PLAYER3,y
    iny
    inx
    txa
    and #(WEAPON_PICKUP_HEIGHT_SCANLINES-1)
    bne @line
@done:
    rts
    ; VS65-246: the unexecuted pad that kept the following labels put went to
    ; the sliver cut above; the bytes before it pay the rest.

; Effects publish before the late projectile commit. When an effect lands on
; an OLD PairShot cell, the visible byte is still the projectile glyph even
; though effects are logically below projectiles. Resolve that transient case
; to the matching player or enemy slot's saved underlay so a later staggered
; effect erase cannot resurrect the projectile. Ordinary effect cells take the
; glyph-range fast path and never scan the shot pool.
.segment "PICKUP_CODE"
resolve_effect_backing_below_player_pairshot:
    cmp #STAR_NEAR_POINT
    bne :+
    lda #CH_SPACE               ; an expired higher layer must not revive near
    rts
:
    cmp #PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE
    bcc resolve_effect_backing_below_enemy_pairshot
    cmp #(PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_VERTICAL_PHASE_COUNT)
    bcc resolve_effect_pairshot_candidate
    cmp #(PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_GLYPH_STRIDE*2)
    bcc resolve_effect_backing_below_enemy_pairshot
    cmp #(PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_GLYPH_STRIDE*2+PLAYER_FIGHTER_PROJECTILE_VERTICAL_PHASE_COUNT)
    bcc resolve_effect_pairshot_candidate
    cmp #PLAYER_FIGHTER_COMPOSITE_GLYPH_BASE
    bcc resolve_effect_backing_below_enemy_pairshot
    cmp #(PLAYER_FIGHTER_COMPOSITE_GLYPH_BASE+PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT)
    bcc resolve_effect_pairshot_candidate
resolve_effect_backing_below_enemy_pairshot:
    ; Every published hostile weapon code, $DA (PULSE left) through the last
    ; class's right phase, may be a live PairShot cell.
    cmp #(INTERCEPTOR_PROJECTILE_GLYPH_BASE|$80)
    bcc resolve_effect_pairshot_unchanged
    cmp #((INTERCEPTOR_PROJECTILE_GLYPH_BASE+INTERCEPTOR_PROJECTILE_GLYPH_STRIDE+HOSTILE_WEAPON_VISUAL_COUNT)|$80)
    bcs resolve_effect_pairshot_unchanged
resolve_effect_pairshot_candidate:
    sta EFFECT_SCRATCH0
    ldy #$00
@projectile:
    lda FIGHTER_PROJECTILE_RENDERED,y
    beq @next
    lda FIGHTER_PROJECTILE_SCREEN_LO,y
    cmp dst_ptr
    bne @next
    lda FIGHTER_PROJECTILE_SCREEN_HI,y
    cmp dst_ptr+1
    bne @next
    lda FIGHTER_PROJECTILE_BACKUP_TOP,y
    ldy #$00
    rts
@next:
    iny
    cpy #FIGHTER_PROJECTILE_SLOT_COUNT
    bne @projectile
@restore_y:
    ldy #$00
    lda EFFECT_SCRATCH0
resolve_effect_pairshot_unchanged:
    rts

; Two stagger groups can briefly quantise different radial fragments into the
; same character cell. The later group must inherit the already-rendered
; effect's lower backing, not its visible glyph, or its later erase resurrects
; one detached fragment. The glyph fast path keeps ordinary effect draws out
; of the bounded five-slot address scan.
store_projectile_backing_resolving_effect_core:
    ; Most projectile cells contain blank/base/star codes below 90. Keep that
    ; legal ten-slot frame to +17 cycles/slot; only effect/debris glyph-range
    ; candidates pay the bounded address resolvers.
    cmp #EFFECT_GLYPH_RANGE_BASE
    bcc store_projectile_backing_resolving_effect_core_store
@resolve:
    ; Projectile and effect pools use independent indices, so every rendered
    ; effect slot must be considered even when its number equals X.
    jsr resolve_effect_backing_below_transient_effect
projectile_debris_backing_resolve = *
    ; Debris is erased and republished before the late projectile erase. If a
    ; PairShot saved either visible debris cell, restore the debris record's
    ; lower backing instead of reviving its old glyph after it moves. The
    ; Light is published just below the PairShots, so its glyph is a legal
    ; PairShot backing here and needs no substitution.
    jsr resolve_effect_backing_below_interactive_debris
store_projectile_backing_resolving_effect_core_store:
    sta FIGHTER_PROJECTILE_BACKUP_TOP,x
    rts
resolve_effect_backing_below_transient_effect:
    sta EFFECT_SCRATCH0
resolve_effect_backing_below_transient_effect_regular = *
    and #$7F
    cmp #EFFECT_GLYPH_RANGE_BASE
    bcc @restore
    cmp #(EFFECT_FRAGMENT_GLYPH_BASE+EFFECT_FRAGMENT_GLYPH_COUNT)
    bcs @restore
@candidate:
    ldy #$00
@slot:
    ; The current 25 Hz parity was erased before this render pass; therefore
    ; a rendered bit can only name a lower, retained effect from the opposite
    ; parity. No self-slot exclusion is needed, and omitting it also prevents
    ; independent projectile/effect slot indices from aliasing.
    lda entity_slot_bit_masks,y
    and EFFECT_RENDERED_MASK
    beq @next
    lda EFFECT_SCREEN_LO,y
    cmp dst_ptr
    bne @next
    lda EFFECT_SCREEN_HI,y
    cmp dst_ptr+1
    bne @next
    lda EFFECT_BACKING0,y
    ldy #$00
    rts
@next:
    iny
    cpy #EFFECT_ACTIVE_LIMIT
    bne @slot
@restore_y:
    ldy #$00
@restore:
    lda EFFECT_SCRATCH0
    rts
resolve_effect_backing_below_player_pairshot_end:
    ; The retired 187-byte primitive's inert remainder is reclaimed by the
    ; Light Wingman kernel. PICKUPFILE zero-fills to the fixed $8B67 collision
    ; boundary, so no internal pad is needed to keep that boundary exact.
.export resolve_effect_backing_below_player_pairshot
.export resolve_effect_backing_below_enemy_pairshot
.export resolve_effect_backing_below_transient_effect
.export resolve_effect_backing_below_transient_effect_regular
.export projectile_debris_backing_resolve

; Effects render after the interactive layer. Slot order is core then the four
; fragments; erase scans the physical pool in the exact opposite direction.
; Each cell's glyph and bank come from the stage lists below the routine: D7=0
; selects COLPF2 (the player's side), D7=1 the red COLPF3 bank.
.segment "CODE"
render_transient_effect_overlays:
    lda frame_counter
    and #$01
    tay
    lda effect_stagger_render_start,y
    tax
    lda effect_stagger_render_end,y
    sta EFFECT_SCRATCH2
    tya
    bne @slot
    lda EFFECT_ACTIVE_MASK
    lsr
    bcs @slot
    inx                         ; the core expired; slots 1/2 remain
@slot:
    ; Plasma FX (docs/plans/plasma-fx.md §10-12): the look first, from one
    ; stage list per pool role read by the slot's own TTL: the core, then its
    ; sparks; the fragments in main's two shapes (the 25 Hz render-id toggle is
    ; the code's bit 0), then sparks. A stage is (TTL floor, render-id mask,
    ; code). Inverse codes give the cells the region's COLPF3 hue and the
    ; hot glyph its COLPF0 centre.
    ldy #(effect_core_stage_ttl-effect_stage_ttl)
    txa
    beq @stage
    ldy #(effect_fragment_stage_ttl-effect_stage_ttl)
@stage:
    lda EFFECT_TIMER,x
    cmp effect_stage_ttl,y
    bcs @look
    iny
    bne @stage
@look:
    ; Only fresh Heavy fragments can reach this TTL. Borrow the core's hot
    ; glyph for four game ticks, then use the shared fragment and spark stages.
    cmp #EFFECT_HEAVY_BURST_FLOOR
    bcc @publish
    ldy #(effect_core_stage_ttl-effect_stage_ttl)
@publish:
    lda EFFECT_RENDER_ID,x
    and effect_stage_mask,y
    ora effect_stage_code,y
    sta EFFECT_SCRATCH1         ; the code to publish; no resolver touches it
    lda EFFECT_Y,x
    cmp #ENTITY_GAMEPLAY_TOP
    bcc @next_saved
    cmp #ENTITY_GAMEPLAY_BOTTOM
    bcs @next_saved
    sec
    sbc #ENTITY_GAMEPLAY_TOP
    lsr
    lsr
    lsr
    clc
    adc #$01
    ; Bounds above guarantee logical rows 1..22, so address the rotating row
    ; tables directly without replacing the live effect-slot index in X.
    tay
    dey
    lda PLAYFIELD_ROW_LO,y
    sta dst_ptr
    lda PLAYFIELD_ROW_HI,y
    sta dst_ptr+1
    lda EFFECT_X,x
    cmp #GAMEPLAY_LEFT_HPOS
    bcc @next_saved
    cmp #(GAMEPLAY_LEFT_HPOS+GAMEPLAY_SCREEN_COLUMNS*4)
    bcs @next_saved
    sec
    sbc #GAMEPLAY_LEFT_HPOS
    lsr
    lsr
    clc
    adc dst_ptr
    sta dst_ptr
    sta EFFECT_SCREEN_LO,x
    lda dst_ptr+1
    adc #$00
    sta dst_ptr+1
    sta EFFECT_SCREEN_HI,x
    ldy #$00
    lda (dst_ptr),y
    ; A blank cell is its own backing: none of the three resolvers below can
    ; answer anything but 0 for it (no shot, debris, Light or effect is drawn
    ; as code 0), so the common case skips them.
    beq @backing
    jsr resolve_effect_backing_below_player_pairshot
    jsr resolve_effect_backing_below_interactive_debris_and_light
    jsr resolve_effect_backing_below_transient_effect
@backing:
    sta EFFECT_BACKING0,x
    lda EFFECT_SCRATCH1
    sta (dst_ptr),y
    lda #$01
@mark_drawn:
    sta EFFECT_DRAWN_MASK,x
    lda EFFECT_RENDERED_MASK
    ora entity_slot_bit_masks,x
    sta EFFECT_RENDERED_MASK
@next_saved:
@next:
    inx
    cpx EFFECT_SCRATCH2
    beq :+
    jmp @slot
:
    rts

; The stage lists, in TTL order (the first stage whose floor the slot's TTL
; reaches). The core's slot-zero render id is a debris left-cell code or the
; bank base, both even, so its stages are never shifted by the toggle bit.
EFFECT_CORE_TTL0 = EFFECT_DEBRIS_CORE_TIMER_LOAD-1
EFFECT_HEAVY_BURST_FLOOR = EFFECT_HEAVY_FRAGMENT_TIMER_LOAD-4
.assert EFFECT_HEAVY_BURST_FLOOR > EFFECT_DEBRIS_FRAGMENT_TIMER_LOAD, error, "only Heavy fragments may show the opening burst"
; The codes (assets/graphics/entity-effects.json): 108 single sparks, 109 the
; core (a white centre in the enemy colour), 118-119 main's two fragment
; shapes, all published inverse. The core (main's 5 frames): itself for 3,
; sparks for 2. The fragments, by the TTL they have left (30 or 45 by class,
; so both burn out alike): their shapes, then sparks alone for the last 6.
.assert EFFECT_DEBRIS_CORE_FRAMES = 5, error, "the core's stages are drawn for main's 5-frame core"
effect_stage_ttl:
effect_core_stage_ttl:
    .byte EFFECT_CORE_TTL0-2, 0
effect_fragment_stage_ttl:
    .byte 6, 0
effect_stage_mask:
    .byte 0, 0
    .byte $01, 0
effect_stage_code:
    .byte (EFFECT_GROWTH_GLYPH_BASE+1)|$80, EFFECT_GROWTH_GLYPH_BASE|$80
    .byte EFFECT_FRAGMENT_GLYPH_BASE|$80, EFFECT_GROWTH_GLYPH_BASE|$80
    .res 1                      ; preserve the fixed MAIN landing addresses

.segment "ENTITY_CODE"

; Cold-boot RAM is undefined on real 65XE hardware. Clear the complete owned
; page, including every mask, slot field, backing byte and scratch byte, then
; install the deterministic first-spawn state. The absolute,Y loop writes
; exactly $8000-$80FF and cannot carry into the following page.
init_entity_effects:
    lda #$00
    tay
@clear_page:
    sta ENTITY_ACTIVE_MASK,y
    iny
    bne @clear_page
    lda #ENTITY_INITIAL_SPAWN_DELAY
    sta ENTITY_SPAWN_TIMER_LO
    lda #ENTITY_RNG_SEED
    sta ENTITY_RNG_STATE
    rts

; The editable glyph source is part of ENTITY_CODE, while the live charset is
; rebuilt after the loader. Keep this copy separate so state initialisation has
; the strict write footprint $8000-$80FF on startup, XEX and cold-boot ATR.
install_entity_effects_glyph:
    ldx #(EFFECT_GROWTH_GLYPH_BYTES+ENTITY_EFFECT_GLYPH_BYTES-1)
@copy_glyph:
    lda effect_growth_glyph,x
    sta CHARSET+EFFECT_GROWTH_GLYPH_BASE*8,x
    dex
    bpl @copy_glyph
    rts

install_shield_hud_glyph:
    ldx #$0F                     ; VS65-145: the Shield cell (code 8) and the lives ship (code 9)
@copy:
    lda hud_shield_booster_glyph,x
    sta HUD_CHARSET+CH_HUD_BOOSTER_SHIELD*8,x
    dex
    bpl @copy
    rts

update_shield_booster_hud:
    lda ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    cmp #(HUD_SHIELD_FOUR_SEGMENT_MIN-1)
    beq @three_segments
    cmp #(HUD_SHIELD_THREE_SEGMENT_MIN-1)
    beq @two_segments
    cmp #(HUD_SHIELD_TWO_SEGMENT_MIN-1)
    beq @one_segment
    bcs @finished
    and #(HUD_BOOSTER_BLINK_HALF_PERIOD-1)
    cmp #(HUD_BOOSTER_BLINK_HALF_PERIOD-1)
    bne @finished
    lda ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    and #HUD_BOOSTER_BLINK_HALF_PERIOD
    beq @store_blink
    lda #CH_HUD_BOOSTER_SHIELD
@store_blink:
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET
@finished:
    rts
@three_segments:
    lda #CH_SPACE
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET+3
    rts
@two_segments:
    lda #CH_SPACE
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET+2
    rts
@one_segment:
    lda #CH_SPACE
    sta SCREEN+HUD_BOOSTER_SEGMENTS_OFFSET+1
    rts

; Owner decision, 2026-09-28 (docs/plans/pickup-colour.md §7 item 8): the pulse
; writes COLPM0 only. Its COLPM3 flip reached no pixel of the ship (§1.4) and
; COLPM3 is the capsule's register now, so the flip would blink a booster mark
; in time with the shield.
restore_player_fighter_normal_colors:
    lda #PLAYER_NORMAL_HULL_COLOR
    sta COLPM0
    rts

; The authoritative Shield timer doubles as the 8+8 PAL-frame pulse phase.
; No phase advances while pause bypasses the active gameplay update.
update_shield_player_fighter_colors:
    lda ENTITY_TIMER+WEAPON_BOOSTER_SLOT
    and #HUD_BOOSTER_BLINK_HALF_PERIOD
    beq restore_player_fighter_normal_colors
    lda #PLAYER_SHIELD_HULL_COLOR
    sta COLPM0
    rts

; Checked menu-run source. Each MAIN MENU/GAME OVER entry copies these
; 128 bytes from MENU_OVERLAY to the frontend charset at $4800 before use.
.segment "MENU_OVERLAY"
frontend_h31_extended_glyphs:
    EMIT_FRONTEND_H31_EXTENDED_GLYPHS
frontend_h31_extended_glyphs_end:
    .assert frontend_h31_extended_glyphs_end-frontend_h31_extended_glyphs = 16*8, error, "H3.1 extended glyph source changed"

; The former 128-B extended-glyph slot holds boot-only publication plus pad.
; Keeping the slot restores every subsequent per-frame code/table address.
.segment "ENTITY_CODE"
publish_light_record:
    lda #<$0C00
    sta broadside_read_source+1
    lda #>$0C00
    sta broadside_read_source+2
    lda #<$3643
    sta broadside_destination+1
    lda #>$3643
    sta broadside_destination+2
    jsr broadside_unpack_command
    lda broadside_destination+1
    cmp #<LIGHT_KERNEL_END
    bne @bad
    lda broadside_destination+2
    cmp #>LIGHT_KERNEL_END
    bne @bad
    rts
@bad:
    ; Only RAM corruption after the CRC-checked read can reach this path.
    ; The frontend is not initialised and stage 2 has already been overwritten.
    ; Halt red here; a menu retry would enter an uninitialised machine (+2 B).
    lda #$34
    sta COLBK
    bne @bad
publish_light_record_end:

; Fighter-only token drain after publication/audio. Capital must retain its
; pending token: normal traversal intentionally crosses the next DLI token.
; Fighter adds 22 cycles (two 11-cycle master-poll periods); capital adds
; 14 (two 7-cycle VCOUNT-poll periods). Preserve normal polling phase. This 23-byte
; tail reuses boot publication padding: no residency/RAM or entry ABI change.
main_loop_resync = *
    lda FIGHTER_PROJECTILE_PUBLICATION_FRAME
    bne main_loop_resync_capital
    lda PHYSICAL_PAL_FRAME_ID
    sta GAMEPLAY_PAL_FRAME_CONSUMED
    bit stick_value             ; 3 + 2 cycles: fighter added cost 22
    nop
main_loop_resync_done = *
    jmp main_loop
main_loop_resync_capital = *
    bit FIGHTER_PROJECTILE_PUBLICATION_FRAME ; 4 cycles: capital added cost 14
    jmp main_loop
main_loop_resync_end = *
    .assert >(main_loop_resync+5) = >main_loop_resync_capital, error, "resync branch must stay on page"
    .res 128 - (main_loop_resync_end - publish_light_record), $00
.export main_loop_resync, main_loop_resync_done, main_loop_resync_end

; Plasma FX: the growth glyphs (108-109) lead the bank, so one copy installs
; 108-119 in order.
.segment "ENTITY_CODE"
effect_growth_glyph:
    EMIT_EFFECT_GROWTH_GLYPHS
entity_debris_glyph:
    EMIT_ENTITY_DEBRIS_GLYPHS
entity_debris_glyph_end:
effect_fragment_glyph:
    EMIT_EFFECT_FRAGMENT_GLYPHS
effect_fragment_glyph_end:
; The bootstrap restores the packed resident suffix before the loader display
; starts. Finish the byte-exact cold initialisation from ENTITY_CODE afterwards
; so the verbatim boot prefix stays small and stable.
.segment "STARFIELD"

hud_booster_label:
    .byte CH_HUD_A+1                     ; M6 stage 1b: "B" (it was "BOOST ")
    .res 5                               ; unused since then; the following addresses kept
hud_hull_segment_thresholds:
    .byte 1,5,8,10                       ; VS65-124 (critic #9): the last plate stays while any hull is left
layout_d_publish_glue:
    ldy #$00
@copy:
    lda LAYOUT_D_GLUE_HOLDING,y
    sta LAYOUT_D_GLUE_FINAL,y
    iny
    cpy #LAYOUT_D_GLUE_BYTES
    bne @copy
layout_d_publish_glue_end:
layout_d_glue_publish_complete:
    jmp finish_startup_after_loader

.segment "ENTITY_CODE"
finish_startup_after_loader:
    jsr clear_pmg
    jsr copy_charset
    jsr copy_frontend_charset
    jsr copy_hud_charset
    jsr clear_screen

    ; clear_screen returns A=CH_SPACE ($00), so reuse it for the cold table.
    ldx #(TOP_SCORE_STORAGE_COUNT-1)
@clear_top_scores:
    sta TOP_SCORE_TABLE_LO,x
    sta TOP_SCORE_TABLE_HI,x
    sta TOP_SCORE_TABLE_TOP,x
    dex
    bpl @clear_top_scores

    lda #>PMG_BASE
    sta PMBASE
    lda #>CHARSET
    sta CHBASE

    lda #$01
    sta SIZEP0
    sta SIZEP1
    sta SIZEP2
    sta SIZEP3
    lda #$00
    sta SIZEM
    sta PRIOR

    lda #$0E
    sta COLPM0
    lda #ENEMY_RUNTIME_BODY_COLOR
    sta COLPM1
    sta COLPM2
    lda #$28                    ; amber engine plume
    sta COLPM3
    lda #$0E
    sta COLPF0
    lda #$84
    sta COLPF1
    lda #$28
    sta COLPF2
    lda #KAWASAKI_GREEN
    sta COLPF3
    lda #$00
    sta COLBK

    ; The OS's last SIOV (stage 2) left SKCTL = $13; the menu's channels 3 and 4
    ; play only once bit 4 is clear. No OS call follows the takeover, and the
    ; sector reader leaves SKCTL_AUDIO behind after every load.
    lda #SKCTL_AUDIO
    sta SKCTL
    jsr silence_audio
    lda #$01
    sta sound_enabled           ; options default: SOUND ON
    sta GAME_MUSIC_ENABLED      ; options default: GAME MUSIC ON
    jsr music_init
    lda #DIFFICULTY_DEFAULT
    sta DIFFICULTY_SETTING      ; options default: MEDIUM
.if ENEMY_REVIEW_HARNESS
    jmp start_gameplay
.elseif ENEMY_COMBAT_REVIEW_HARNESS
    jmp start_gameplay
.else
    jsr enter_main_menu
    jmp frontend_loop
.endif

; If a PlayerFighter Spread PairShot meets a lower character layer, build one
; slot-owned glyph from that backing and merge the projectile phase into it.
; The pair is always contained in the same character cell.
compose_player_fighter_projectile_glyph:
    and #$7F
    sta ENTITY_SCRATCH0
    asl
    asl
    asl
    sta src_ptr
    lda ENTITY_SCRATCH0
    lsr
    lsr
    lsr
    lsr
    lsr
    clc
    adc #>CHARSET
    sta src_ptr+1

    txa
    clc
    adc #PLAYER_FIGHTER_COMPOSITE_GLYPH_BASE
    sta ENTITY_SCRATCH1
    asl
    asl
    asl
    sta dst_ptr
    lda #>(CHARSET+PLAYER_FIGHTER_COMPOSITE_GLYPH_BASE*8)
    sta dst_ptr+1

    lda FIGHTER_PROJECTILE_BACKUP_TOP,x
    bmi @copy_inverse
    ldy #$07
@copy_normal:
    lda (src_ptr),y
    sta (dst_ptr),y
    dey
    bpl @copy_normal
    bmi @copied
@copy_inverse:
    ; A positive screen code is required for the PlayerFighter's COLPF2 yellow. Hostile
    ; hull cells use D7/COLPF3, so retain every occupied 2-bit pixel while
    ; normalising selector 3 to selector 2; the merged selector-3 shot then
    ; remains yellow without punching a hole through the red hull silhouette.
    ldy #$07
@copy_inverse_row:
    lda (src_ptr),y
    sta ENTITY_SCRATCH2
    and #$AA                    ; selector high bits, shifted onto their lows
    lsr
    eor #$FF                    ; clear only low bits paired with a set high bit
    and ENTITY_SCRATCH2         ; 00/01/10 stay; selector 11 becomes yellow-safe 10
    sta (dst_ptr),y
    dey
    bpl @copy_inverse_row
@copied:

    ; Merge the already-selected horizontal/vertical phase into the slot-owned
    ; composite. This preserves the moving phase even over a nonblank underlay.
    lda loader_repeat_value
    asl
    asl
    asl
    sta src_ptr
    lda loader_repeat_value
    lsr
    lsr
    lsr
    lsr
    lsr
    clc
    adc #>CHARSET
    sta src_ptr+1
    ldy #$07
@merge_projectile_phase:
    lda (src_ptr),y
    ora (dst_ptr),y
    sta (dst_ptr),y
    dey
    bpl @merge_projectile_phase
    lda ENTITY_SCRATCH1
    sta loader_repeat_value
profile_projectile_compose_end = *
    rts

.export profile_projectile_compose_end

.segment "ENTITY_CODE"
entity_slot_bit_masks:
    .byte $01,$02,$04,$08,$10
effect_stagger_masks:
    ; Core and fragment one can share a cell during the first two logical
    ; frames. Keeping slots 0/1/2 in one publication group preserves their
    ; reverse backing order; slots 3/4 form the second group.
    .byte $07,$18
effect_stagger_render_start:
    .byte $00,$03
effect_stagger_render_end:
    .byte $03,$05
effect_stagger_erase_start:
    .byte $02,$04
entity_trajectory_vx:
    EMIT_ENTITY_TRAJECTORY_VX


; The C lifecycle owns the high-level sector transition. ASM performs only the
; sector-local pickup action requested by the returned semantic token.
.segment "PICKUP_CODE"
integration_update_first_capital:
retry_first_capital_admission:
    jsr HYBRID_SECTOR_UPDATE_FIRST_CAPITAL
    beq @done
    jmp weapon_pickup_clear_sector
@done:
    rts

.segment "CODE"
integration_update_enemy:
    lda ENEMY_ACTIVE
    beq integration_interceptor_retry
    ; THE HEAVY BREAK-UP FORCING RULE (plan-4.6-placement.md §7.3/§7.4, owner
    ; smoke 2026-09-21). A kill frame whose DEFERRABLE token claim was refused
    ; parked the event in HEAVY_BREAKUP_PENDING; this second attempt is not
    ; gated at all — it ignores the rotate marker and the token budget alike,
    ; exactly as the Light's BREAKUP_PENDING branch does. That is what bounds
    ; the wait at two frames with no counter and no deadline compare.
    ;
    ; It is HERE rather than inside update_enemy for two reasons. A Heavy
    ; formation is two members: the first member's death leaves ENEMY_ACTIVE in
    ; the ACTIVE state and only the last one reaches EXPLODING, so a retry
    ; inside update_enemy's state dispatch would have to be written twice. And
    ; this site has ALREADY established that a Heavy exists, so the frames that
    ; cannot have a pending breakup — every Light-swarm frame, which is where
    ; the whole audit's binding rows are — pay nothing at all for it.
    ; The test itself is in PICKUP_CODE with the rest of the break-up, so this
    ; resident site spends three bytes and the pad below gives them back: every
    ; later CODE entry keeps the address it has today.
    jsr heavy_breakup_retry
    ; Every Heavy archetype on P1/P2 shares the member loop; heavy_member_update
    ; dispatches its movement policy (Raider ASM motion or the C handler).
    lda ENEMY_PROFILE_RENDERER_CLASS
    cmp #ENEMY_RENDERER_TWO_HEAVY_PMG
    bne @done
    jmp update_enemy
@done:
    rts
integration_update_enemy_pad:
    .res 4,$EA                  ; retired movement gate; later CODE entries stay put

integration_interceptor_recycle:
    ldx #DIRECTOR_HAZARD_INTERCEPTOR
    jsr DIRECTOR_RELEASE
    jsr HYBRID_ENEMY_RECYCLE
    ldx DIFFICULTY_SETTING
    lda interceptor_admission_retry_frames,x
    sta INTERCEPTOR_BURST_TIMER
    rts
integration_interceptor_retry:
    jmp interceptor_admission_update

.segment "PICKUP_CODE"
interceptor_admission_update:
    ; Freeze the existing retry across the full capital lifecycle. It resumes
    ; after the reconstruction pass reaches post-sector OPEN, without catch-up.
    jsr ordinary_wave_capital_blocked
    bmi @blocked
    ; DYING/GAME OVER frames neither consume cadence nor attempt admission.
    ; ALIVE and respawn-invulnerable are the two even gameplay lifecycles.
    lda PLAYER_LIFECYCLE
    lsr
    bcs @blocked
    ; Capital presence is spatial pressure, not an ordinary-admission mask.
    ; The production Director budget remains the sole coexistence gate.
    lda INTERCEPTOR_BURST_TIMER
    beq @request
    dec INTERCEPTOR_BURST_TIMER
@blocked:
    rts
@request:
    ; Roadmap 4.6 step 2: the production request, with nothing wrapped around
    ; it. The provisional wrapper saved and restored the Director's reaction,
    ; recovery and phase bytes and forced a phase policy before asking; the
    ; Director now answers a Heavy request out of the armed WaveDef and the
    ; sector's own caps, so there is no phase to borrow and no clock to hide.
    ldx #DIRECTOR_HAZARD_INTERCEPTOR
    jsr DIRECTOR_REQUEST
    bcs @admitted
    ldx DIFFICULTY_SETTING
    lda interceptor_admission_retry_frames,x
    sta INTERCEPTOR_BURST_TIMER
    rts
@admitted:
    jmp reset_enemy

.segment "CODE"
integration_update_enemy_weapon:
    lda INTERCEPTOR_BURST_STATE
    cmp #WEAPON_BURST_FIRING
    beq @continue
    lda DIRECTOR_STATE_REACTION
    ora DIRECTOR_STATE_RECOVERY
    bne @blocked
@continue:
    jmp update_enemy_weapon
@blocked:
    rts

integration_update_player_death:
    jsr update_player_death
    php
    lda PLAYER_LIFECYCLE
    lsr                         ; ALIVE/RESPAWN may admit; DYING/GAME OVER may not
    bcc @restore
    lda frame_counter
    sta DIRECTOR_STATE_ADMISSION_FRAME
@restore:
    plp
    rts

integration_update_sector_completion:
    jsr CAPITAL_VECTOR_SECTOR_COMPLETION
    jsr capital_lookup_prebuild ; VS65-246: the capital's lookup, then HYBRID_SECTOR_FORCE_FINAL_DRAIN
    beq @done
    jmp weapon_pickup_clear_sector
@done:
    rts

.segment "A2_KERNEL"
integration_broadside_due:
    dec BROAD_SCHEDULE_TIMER
    bne @not_due
    ldx #DIRECTOR_HAZARD_BROADSIDE
    jsr provisional_capital_broadside_request
    bcs @done
    lda #BROADSIDE_RETRY_DELAY
    sta BROAD_SCHEDULE_TIMER
@not_due:
    clc
@done:
    rts

turret_layout_a2_compat_pad:
    .byte $00,$00,$00
turret_warning_last_safe_rows:
    EMIT_TURRET_WARNING_LAST_SAFE_ROWS
integration_broadside_glue_accounting_pad:
    .byte $00,$00

; A ring step copies the fixed divider before sparse near is retired in the
; post-playfield window. Remove only a copied near point from the recycled
; destination; the real divider cell remains owned until normal publication.
restore_recycled_row_near_underlay:
    ldx #(STAR_NEAR_CAPACITY-1)
@slot:
    ; The row copy can clone only an OLD point that was physically on the
    ; fixed divider. Test the exact cached OLD page rather than the already
    ; advanced logical row; this remains correct for coarse+ring frames.
    lda STAR_NEAR_SCREEN_HI,x
    cmp #>GAMEPLAY_DIVIDER_SCREEN
    bne @next
    ldy STAR_NEAR_COLUMN,x
    lda (dst_ptr),y
    cmp #STAR_NEAR_POINT
    bne @next
    lda #CH_SPACE
    sta (dst_ptr),y
@next:
    dex
    bpl @slot
    rts

; Motion changes a Raider's Y by at most one scanline per gameplay tick. The
; new body overwrites every shared row, so only the row which left the sprite
; footprint must be retired. Appending this local repair preserves every
; established A2 entry address used by the integration glue.
erase_enemy_departing_row:
    ldx ENEMY_TARGET_SLOT
    cmp ENEMY_Y,x
    beq @done
    bcc @down
    ldx ENEMY_ARCHETYPE          ; upward: retire old bottom row
    clc
    adc enemy_frame_heights,x
    sec
    sbc #$01
@down:                           ; downward: retire old top row
    cmp #GAMEPLAY_BOTTOM
    bcs @done
    tay
    lda #$00
    ldx ENEMY_TARGET_SLOT
    bne @player2
    sta PLAYER1,y
    rts
@player2:
    sta PLAYER2,y
@done:
    rts

.segment "BROADSIDE"
; The moved development encounter spans the ordinary phase-0/1 boundary.
; Admit only its legal ship-to-ship cycles locally so later phase policy,
; Interceptor/debris/pickup budgets and the Director event timetable stay frozen.
provisional_capital_broadside_request:
    bit DIRECTOR_STATE_FLAGS
    bvc @normal_policy
    lda CAPITAL_SECTOR_STATE
    cmp #CAPITAL_HULL_STATE_DRAIN
    bcs @normal_policy
    lda DIRECTOR_STATE_ADMISSION_FRAME
    cmp frame_counter
    beq @deny
    lda DIRECTOR_STATE_INTENSITY
    clc
    adc #$02                    ; frozen BROADSIDE Director hazard cost
    ldx DIFFICULTY_SETTING
    cmp provisional_capital_budgets,x
    beq @budget_ok
    bcs @deny
@budget_ok:
    sta DIRECTOR_STATE_INTENSITY
    lda frame_counter
    sta DIRECTOR_STATE_ADMISSION_FRAME
    lda #PROVISIONAL_CAPITAL_BROADSIDE_REACTION_ROWS
    sta DIRECTOR_STATE_REACTION
    jsr DIRECTOR_RNG_ADVANCE
    sec
    rts
@normal_policy:
    jmp DIRECTOR_REQUEST
@deny:
    clc
    rts

; The glue block uses its final byte while retaining every display and active-
; frame address. Keep the eight-byte release wrapper in BROADSIDE's existing
; reserved tail; debris still releases the same Director cost and slot state.
;
; Lethal player contact enters three bytes earlier and falls through: the award
; first, then the unchanged release. Only entity_damage_applied reaches this
; label, so every other caller of integration_debris_release (the despawn path,
; the fall past ENTITY_GAMEPLAY_BOTTOM and the sector DRAIN/COMPLETE release)
; still awards nothing. MEASURED-ESTIMATE +12 cycles for the jsr/rts pair plus
; add_debris_score's ~105, only on the frame a contact destroys the debris —
; a frame that already runs the release and the player-damage paths.
debris_contact_destroyed:
    jsr SECTOR_READER_STATS_DEBRIS_CONTACT ; M5a-S2: a kill, then the score
integration_debris_release:
    ldx #DIRECTOR_HAZARD_DEBRIS
    jsr DIRECTOR_RELEASE
    jmp entity_despawn_debris

; Reuse the established global intensity ceilings without changing any normal
; phase table: EASY 3, MEDIUM 4, HARD 5.
provisional_capital_budgets:
    .byte $03,$04,$05

add_archetype_score_tail:
    lda ENEMY_PROFILE_SCORE_BCD
    jsr score_add_bcd_low
    jmp SECTOR_READER_STATS_KILL ; M5a-S2: one kill, then update_score_display

score_saturate:
    lda #9
    sta score_bcd_top
    lda #$99
    sta score_bcd_lo
    sta score_bcd_hi
score_add_carry_done:
    cld
    rts

.segment "PICKUP_CODE"
; Roadmap 4.6 step 2 retired the provisional Interceptor request wrapper here.
; It existed to borrow a phase policy for the Heavy retry and to hide the
; Director's world-row clocks from it; the Director has no phases now, and its
; answer to a Heavy request is the armed WaveDef plus the sector's own caps.
; interceptor_admission_update calls DIRECTOR_REQUEST directly.

; Rejected admission and post-release cadence in active gameplay frames.
interceptor_admission_retry_frames:
    .byte 48,36,24

; ---------------------------------------------------------------------------
; HEAVY BREAK-UP — plan-4.6-placement.md §7.4 variant 2, owner smoke
; 2026-09-21, extended from the Bomber alone to BOTH Heavy archetypes.
;
; No new art, no new object type, no new pool and no new renderer: the existing
; five-slot collisionless effect pool, the existing debris core glyph, the
; existing fragment glyphs 118-119, the existing stagger renderer and the
; existing 45-frame Heavy fragment lifetime. The four fragments are placed
; around the core from a per-archetype offset table.
;
; COLLISIONLESS (owner decision Q-2, plan §7.6). Contact damage lives in
; entity_collide_player, which runs over the INTERACTIVE entity pool
; (ENTITY_*). These cells are in the EFFECT_* pool, whose own comment calls it
; the generic collisionless renderer and which no collision path reads. A
; dying Heavy's fragments therefore cannot hurt the player, exactly as a
; Light's have never been able to.
;
; This whole block is in PICKUP_CODE, the 236-byte stream fill §7.5 named: it
; is contiguous, already reserved, already transported and its neighbour is
; already asserted, and it costs the resident CODE segment nothing at all: the
; kill-frame entry is a retargeted jmp, and the three bytes of the retry's jsr
; come out of integration_update_enemy_pad.
heavy_death_feedback:
    jsr begin_enemy_fighter_explosion
    ; The enqueue the owner's effect-scheduling decision requires has just
    ; happened and cost 0 new bytes: begin_enemy_fighter_explosion_tail wrote
    ; FIGHTER_EXPLOSION_X/Y + ENEMY_SLOT from the member's live hull position,
    ; on the kill frame, before anything can move. C now says whether the
    ; expensive half may run on this frame. Kill, score, sound and the COLBK
    ; flash are NOT gated and are not here: resolve_enemy_damage does all four
    ; on the kill frame whichever way this answers.
    jsr HYBRID_ENEMY_HEAVY_BREAKUP_CLAIM
    bne heavy_spawn_breakup
    rts

; Shared pending test: identical idle bytes/cycles. The resident nonzero
; dispatcher preserves death forcing (bit7) and guards/claims damage (bits0/1).
; integration_update_enemy has already established that a Heavy exists.
heavy_breakup_retry:
    ldy HEAVY_BREAKUP_PENDING
    bne heavy_visual_pending
    rts

heavy_visual_pending:
    jmp HEAVY_VISUAL_RETRY

; The expensive half on its own, so the forcing rule's ungated retry above can
; reach it too. Registers are free: every caller reloads X from
; ENEMY_TARGET_SLOT and none reads Y across the call.
;
; MEASURED-ESTIMATE ~1,100 cycles on the frame it runs, against the 1,063 that
; light_spawn_breakup costs through the same call chain; the delta is the two
; extra indexed loads per cell. Per frame while the fragments live: +0 new —
; update_transient_effects and entity_effects_render already walk this pool for
; debris breakups, with the same slot count.
heavy_spawn_breakup:
    .assert * = HEAVY_BREAKUP_SPAWN, lderror, "Heavy breakup spawn ABI moved"
    lda HEAVY_BREAKUP_PENDING
    and #$7F
    sta HEAVY_BREAKUP_PENDING   ; spent, whichever attempt this is
    ; A debris breakup or an older Heavy breakup may still be live; the pool
    ; holds one, so the newer event wins, exactly as the debris path does.
    jsr clear_transient_effects
    ldx ENEMY_ARCHETYPE
    ldy heavy_breakup_offset_index,x
    ; Slots descend 4..0 while the table ascends, so the table's LAST pair is
    ; slot zero's — the core — and its first four are the fragments.
    ldx #EFFECT_DEBRIS_FRAGMENT_COUNT
@cell:
    lda #EFFECT_TYPE_DEBRIS_FRAGMENT
    sta EFFECT_TYPE,x
    lsr
    sta EFFECT_STATE,x
    lda #EFFECT_HEAVY_FRAGMENT_TIMER_LOAD   ; B1.1 item d: a Heavy's lives 45
    sta EFFECT_TIMER,x
    lda #EFFECT_FRAGMENT_GLYPH_BASE
    sta EFFECT_RENDER_ID,x
    lda FIGHTER_EXPLOSION_X+FIGHTER_EXPLOSION_ENEMY_SLOT
    clc
    adc heavy_breakup_offsets,y
    sta EFFECT_X,x
    iny
    lda FIGHTER_EXPLOSION_Y+FIGHTER_EXPLOSION_ENEMY_SLOT
    clc
    adc heavy_breakup_offsets,y
    sta EFFECT_Y,x
    iny
    dex
    bpl @cell
    ; Slot zero is a core by fixed pool role, as it is for debris: retag its
    ; semantic type, shorten its timer and give it the debris core glyph. The
    ; debris path reads ENTITY_RENDER_ID there because a live debris object
    ; owns one; a Heavy does not, so the bank's base glyph is named directly.
    lsr EFFECT_TYPE
    lda #EFFECT_DEBRIS_CORE_TIMER_LOAD
    sta EFFECT_TIMER
    lda #ENTITY_DEBRIS_GLYPH_BASE
    sta EFFECT_RENDER_ID
    lda #EFFECT_DEBRIS_FRAGMENT_COUNT+1
    sta EFFECT_ACTIVE_COUNT
    lda #EFFECT_DEBRIS_ACTIVE_MASK
    sta EFFECT_ACTIVE_MASK
    rts

; ONE implementation for both Heavy archetypes; they differ only by which ten
; bytes of offsets they read. Indexed by ENEMY_ARCHETYPE so a third Heavy
; shape needs a table row, not a code path.
heavy_breakup_offset_index:
    .byte 0                     ; Raider   (ENEMY_ARCHETYPE_INTERCEPTOR)
    .byte 0                     ; TALON, not a Heavy the game admits
    .byte HEAVY_BREAKUP_TABLE_STRIDE  ; Bomber (ENEMY_ARCHETYPE_SCYTHE_BOMBER)
.assert *-heavy_breakup_offset_index = ENEMY_IMPLEMENTED_COUNT, error, "the Heavy breakup index must cover every implemented archetype"

; (dx, dy) per cell, signed, from the anchor
; FIGHTER_EXPLOSION_X/Y + ENEMY_SLOT — the member's visible left edge and the
; vertical centre of its frame. Order is slot 4, 3, 2, 1, then 0 (the core).
; EFFECT_X is HPOS and the renderer divides it by four, so the two X offsets
; of a row must differ by at least four to land in different character cells.
;
; Each stagger group starts with a near and an outer fragment. The two groups
; share launch points, then their existing velocities fan them out.
; Both Heavy hulls use these launch points, with their own core centres.
HEAVY_BREAKUP_TABLE_STRIDE = 10
heavy_breakup_offsets:
    .byte 18,  7,  10,  7,  18,  7,  10,  7,   8,  3   ; Raider
    .byte 18,  7,  10,  7,  18,  7,  10,  7,  14,  4   ; Bomber
.assert *-heavy_breakup_offsets = 2*HEAVY_BREAKUP_TABLE_STRIDE, error, "each Heavy breakup table is five (dx,dy) pairs"
.assert HEAVY_BREAKUP_TABLE_STRIDE = 2*(EFFECT_DEBRIS_FRAGMENT_COUNT+1), error, "the Heavy breakup table must cover the whole five-slot pool"

; ---------------------------------------------------------------------------
; DEBRIS SHOT REWARD — owner decision 2026-09-22. Debris is hard to hit and
; tough, and that stays; the reward goes up. DEBRIS_SCORE is $05 -> $25 (25
; points, packed BCD) for a shot kill and a ram kill alike, under the existing
; owner rule that a contact awards what a shot awards — that half needs no code
; at all, because both paths already share add_debris_score.
;
; What is NEW is that a SHOT kill now counts toward the weapon-pickup capsule
; exactly like a qualified enemy kill, and a RAM kill does not. So the counter
; lives here, on the shot path, and debris_contact_destroyed is untouched.
;
; It repeats the four-instruction counter test rather than calling
; weapon_pickup_record_qualified_kill, because that entry reads the capsule's X
; from FIGHTER_EXPLOSION_X + ENEMY_SLOT — the Heavy's kill snapshot, which a
; debris kill must not write: a Heavy break-up parked in HEAVY_BREAKUP_PENDING
; would then spawn its fragments at the debris. Everything after the counter —
; the +4 centring, the corridor clamp, the type rotation, the pending timer —
; IS shared, by name, through weapon_pickup_spawn_capsule_at. ENTITY_CODE has a
; one-byte free tail, which is why the sharing goes that way round.
;
; ENTITY_X still holds the destroyed debris's left HPOS: entity_despawn_debris
; clears the state, the allocation result and the owner, never the position.
; Debris is two cells wide, so the shared +4 is its exact centre.
;
; The one-capsule-at-a-time rule is the same test resolve_enemy_damage makes
; before its own call: a live or pending capsule refuses the count.
; MEASURED-ESTIMATE ~30 cycles on a frame that has no capsule pending, only on
; the frame a shot destroys debris.
debris_shot_reward:
    jsr SECTOR_READER_STATS_DEBRIS_SHOT ; M5a-S2 (Q14): a kill, three hits, the score
    jsr pickup_debris_drop_gate
    bne @done
    inc ENTITY_HP+WEAPON_PICKUP_SLOT
    lda ENTITY_HP+WEAPON_PICKUP_SLOT
    cmp #WEAPON_PICKUP_QUALIFIED_KILLS
    bcc @done
    lda ENTITY_X
    jmp weapon_pickup_spawn_capsule_at
@done:
    rts

; ---------------------------------------------------------------------------
; SPREAD VOLLEY SIDES — owner decision 2026-09-30, docs/plans/spread-volley-fix.md.
; allocate_player_fighter_spread_projectiles calls this only after counting
; three free slots, so both allocations succeed and it returns C=1. It lives at
; the end of PICKUP_CODE (extension record 2) because MAIN is full and its LZ
; image is the capped initial block; no earlier PICKUP_CODE address moves.
player_fighter_spread_volley_sides:
    lda #FIGHTER_PROJECTILE_RENDER_ID_SPREAD_LEFT
    jsr allocate_player_fighter_projectile_one
    lda #FIGHTER_PROJECTILE_RENDER_ID_SPREAD_RIGHT
    jmp allocate_player_fighter_projectile_one

.segment "ENTITY_CODE"
allied_engine_overlay_masks:
    EMIT_ALLIED_ENGINE_OVERLAY_MASKS
enemy_engine_overlay_masks:
    EMIT_ENEMY_ENGINE_OVERLAY_MASKS

claim_fighter_projectile_visual:
    lda #$FF
    sta FIGHTER_PROJECTILE_RENDERED,x
    inc FIGHTER_PROJECTILE_OWNED_COUNT
    rts

; Tail placement consumes only the post-H3.1 ENTITY_CODE slack and therefore
; leaves the fixed frontend tables and their page-local pointers untouched.
begin_enemy_fighter_explosion_tail:
    ldx #FIGHTER_EXPLOSION_ENEMY_SLOT
begin_enemy_fighter_explosion_body:  ; trace-only boundary, no code
    ; The existing 24-frame timer owns the background flash and lifecycle.
    ; Raider destruction deliberately publishes no character-cell effect.
    ldy ENEMY_TARGET_SLOT
    lda ENEMY_X,y
    ldx ENEMY_ARCHETYPE
    sec
    sbc enemy_visible_left_insets,x
    sta FIGHTER_EXPLOSION_X+FIGHTER_EXPLOSION_ENEMY_SLOT
    ldx ENEMY_TARGET_SLOT
    jsr enemy_member_screen_y
    sta ENEMY_TARGET_Y
    ldx ENEMY_ARCHETYPE
    lda enemy_frame_heights,x
    sec
    sbc #SHARED_FIGHTER_EXPLOSION_HEIGHT
    lsr
    clc
    adc ENEMY_TARGET_Y
    sta FIGHTER_EXPLOSION_Y+FIGHTER_EXPLOSION_ENEMY_SLOT
    lda #SHARED_FIGHTER_EXPLOSION_TOTAL
    sta FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_ENEMY_SLOT
    rts

reset_enemy_fire_cooldown_tail:
    lda #WEAPON_BURST_WAITING
    sta INTERCEPTOR_BURST_STATE
    sta INTERCEPTOR_BURST_REMAINING
    sta INTERCEPTOR_BURST_TIMER
    rts

begin_capital_projectile_frame:
    jsr wait_gameplay_frame
    jmp erase_fighter_projectile_overlays

.export integration_update_enemy, integration_interceptor_recycle, integration_interceptor_retry
.export integration_update_enemy_weapon, integration_update_player_death
.export integration_update_sector_completion
.export integration_broadside_due, integration_broadside_release
.export integration_pickup_pending_tick, integration_pickup_reveal_body

.assert entity_debris_glyph_end-entity_debris_glyph = ENTITY_DEBRIS_GLYPH_BYTES, error, "debris glyph bank size changed"
.assert entity_debris_glyph-effect_growth_glyph = EFFECT_GROWTH_GLYPH_BYTES, error, "the growth glyphs must lead the debris bank"
.assert effect_fragment_glyph = entity_debris_glyph_end, error, "the fragment glyphs must follow the debris bank"
.assert effect_fragment_glyph_end-effect_fragment_glyph = EFFECT_FRAGMENT_GLYPH_BYTES, error, "fragment glyph bank size changed"
.assert *-__ENTITY_CODE_RUN__ <= ENTITY_CODE_RESERVED_BYTES, error, "ENTITY_CODE exceeds its unconditional RAM reservation"

.export init_entity_effects, install_entity_effects_glyph
.export unpack_weapon_pickup_phase_runtime
.export ENTITY_DEBRIS_GLYPH_BASE
.export WEAPON_PICKUP_GLYPH_BASE, WEAPON_PICKUP_SPREAD_GLYPH_BASE, WEAPON_PICKUP_SHIELD_GLYPH_BASE
.export WEAPON_PICKUP_RUNTIME
.export entity_effects_erase, entity_effects_update, entity_effects_render
.export entity_spawn_debris, entity_player_debris_overlap, entity_damage_applied, entity_despawn_debris
.export entity_begin_sector_complete, entity_complete_scroll_tick
WEAPON_ROLES_TIMER_LO = ENTITY_TIMER+WEAPON_BOOSTER_SLOT
WEAPON_ROLES_TIMER_HI = ENTITY_MOVE_ACCUMULATOR+WEAPON_BOOSTER_SLOT
.export WEAPON_ROLES_TIMER_HI
.export WEAPON_ROLES_TIMER_LO, HUD_BOOSTER_THREE_SEGMENT_MIN, HUD_BOOSTER_FOUR_SEGMENT_MIN
.export weapon_hud_two_segments, weapon_hud_three_segments
.export update_weapon_pickup_active, update_weapon_booster_active
.export weapon_pickup_collide_player, weapon_pickup_collect
.export weapon_pickup_record_qualified_kill, weapon_pickup_release, weapon_booster_release
.export weapon_pickup_clear_lifecycle, weapon_pickup_clear_sector
.export entity_player_fighter_projectile_target, entity_player_fighter_projectile_hits_debris
.export entity_debris_shot
.export entity_debris_hit, entity_debris_destroyed
.export clear_transient_effects, spawn_debris_destruction_effects
.export spawn_breakup_effects_at, spawn_interceptor_breakup_effects
.export heavy_death_feedback, heavy_spawn_breakup, heavy_breakup_retry
.export debris_shot_reward, weapon_pickup_spawn_capsule_at
.export materialize_interceptor_breakup_effects
.export update_transient_effects, render_transient_effect_overlays
.export erase_transient_effect_overlays, erase_interactive_entity_overlays
.export render_interactive_entity_overlays
.export update_fighter_pickup_pmg, clear_fighter_pickup_pmg
.export entity_debris_glyph, effect_fragment_glyph
.export entity_trajectory_vx

; -----------------------------------------------------------------------------
; Transient second-stage disk loader. The linker gives this segment the run
; address $21C1, where the resident suffix replaces it after all extension
; sectors have been validated and published. It executes only while the Atari
; OS and SIO remain live; no byte survives into the gameplay hot path.

.segment "BOOT_STAGE2"

CHUNK_MANIFEST_BYTES = 30
CHUNK_MANIFEST_MAX_BYTES = 12+CHUNK_MAX_COUNT*16+2
CHUNK_RECORD          = 12
; Owner decision B (2026-09-20) raised this to nine, so a landing in the window
; under the BASIC ROM needs no further loader change; owner decision X
; (2026-09-21) to eleven: the code window is filled by TWO links - the Director
; link's Light C and the Light ASM kernel's own link - and each travels as its
; own record.
; Mirrors MAX_CHUNKS in scripts/chunk-loader.mjs. Each extra record costs 16 B
; of the reservation below, inside the transient overlay. (The window's own
; addresses are spelled out in cfg/encounter-director.cfg and
; docs/memory-map.md, not here: the ENTITY_CODE reservation tests read this
; file textually from the first `.segment "ENTITY_CODE"` to its end and refuse
; the literals.)
CHUNK_MAX_COUNT       = 11
CHUNK_TYPE_LZ         = 1
CHUNK_STAGING_BROAD   = 1
CHUNK_STAGING_ADDRESS = $8100
CHUNK_FINAL_ADDRESS   = $5E10
CHUNK_STAGING_SECTORS_MAX = 50
L1_LIGHT_RECORD_REMAINING = 3
L1_LIGHT_PACKED_HOLD = $0C00
.assert L1_LIGHT_PACKED_HOLD+$0500 <= $1900, error, "L1 Light packed hold reaches future L2"
; Roadmap 4.5M-M2: the low-C image (its full $F8 reservation) and the GLUE
; image travel as one LZ record that lands at COLD_LOW_GLUE_RECORD, above the
; packed resident staging (build enforced) and below the direct-landing
; Director records at $9D5E. ENTITY_CODE expands over it afterwards, so every
; consumer runs before unpack_entity_runtime. Since 4.5M-M3 the only record in
; $7BD0-$7F0F is the direct-landing HYBRID_C_ARENA record.
COLD_LOW_GLUE_RECORD = $9B40
COLD_LOW_GLUE_RECORD_END = $9D5E
LAYOUT_D_GLUE_STAGING = COLD_LOW_GLUE_RECORD+$F8
LAYOUT_D_GLUE_FINAL = $4EFE
.assert COLD_LOW_GLUE_RECORD >= CHUNK_STAGING_ADDRESS+CHUNK_STAGING_SECTORS_MAX*$80, error, "merged cold record overlaps the stage-2 chunk staging"
.assert LAYOUT_D_GLUE_STAGING+LAYOUT_D_GLUE_BYTES <= COLD_LOW_GLUE_RECORD_END, error, "merged cold record reaches the Director records"
; Resident staging has been consumed before publish_director_abi reaches the
; GLUE hold (4.5M-M2: the hold is filled right after unpack_resident_runtime).
; The hold uses idle boot-time RAM at the start of the consumed resident
; staging interval (C Light state, profile cache and the first ring rows), which
; no boot step touches: gameplay init rewrites all of it before the first read.
; Since 4.5M-M1 it sits at $8100 so that starfield stream B can use the
; contiguous idle range $81FA-$8601 behind it. It survives ENTITY expansion,
; the loader bitmap, entity clear and starfield expansion until the final
; publication below $5000.
LAYOUT_D_GLUE_HOLDING = $8100
LAYOUT_D_GLUE_BYTES = 250
.assert LAYOUT_D_GLUE_HOLDING >= PACKED_RESIDENT_STAGING, error, "GLUE hold must use consumed resident staging RAM"
.assert LAYOUT_D_GLUE_HOLDING+LAYOUT_D_GLUE_BYTES <= STARFIELD_STAGING_B, error, "GLUE hold overlaps starfield stream B staging"
; Starfield staging streams (4.5M-M1): A below $7BD0 (HYBRID_C_ARENA since
; 4.5M-M3), B behind the GLUE hold and before the
; near-star state / HYBRID_C_SECTOR window, which the pickup record publishes
; at $8602 before the starfield expands.
.assert STARFIELD_STAGING >= __BROADSIDE_RUN__+$1A00, error, "starfield stream A overlaps the BROADSIDE reservation"
.assert STARFIELD_STAGING_BYTES = PAUSE_SCREEN_BYTES, error, "starfield stream A is staged by one pause-screen copy"
.assert STARFIELD_STAGING_B_BYTES = PAUSE_SCREEN_BYTES, error, "starfield stream B is staged by one pause-screen copy"
.assert STARFIELD_STAGING+STARFIELD_STAGING_BYTES <= $7BD0, error, "starfield stream A reaches $7BD0"
.assert STARFIELD_STAGING_B >= LAYOUT_D_GLUE_HOLDING+LAYOUT_D_GLUE_BYTES, error, "starfield stream B overlaps the GLUE hold"
.assert STARFIELD_STAGING_B+STARFIELD_STAGING_B_BYTES <= RESIDENT_WINDOW, error, "starfield stream B reaches the near-star state or HYBRID_C_SECTOR"
.assert STARFIELD_STAGING_B+STARFIELD_STAGING_B_BYTES <= $8602, error, "starfield stream B must end at or before $8601"
.if DIRECTOR_ABI_BYTES > 0
; ABI cold record (4.5M-M2): directly after A2 staging, inside the entity-state
; page, consumed by publish_director_abi before init_entity_effects clears it.
.assert DIRECTOR_ABI_STAGING >= BOOT_A2_STAGING+__A2_KERNEL_SIZE__, error, "ABI cold record overlaps A2 staging"
.assert DIRECTOR_ABI_STAGING+DIRECTOR_ABI_BYTES <= ENTITY_STATE_ADDRESS+ENTITY_STATE_BYTES, error, "ABI cold record leaves the entity-state page"
; HYBRID_C_ARENA (roadmap 4.5M-M3): one contiguous 832-B direct-landing arena
; $7BD0-$7F0F, above starfield stream A staging and the pause-screen backup,
; below the A2 display lists and A2 staging. It replaces the 243-B
; HYBRID_C_HEAVY window; the image is non-empty (the ca65 record anchor).
.assert HYBRID_C_ARENA_RUNTIME = $7BD0, error, "HYBRID_C_ARENA must start at $7BD0"
.assert HYBRID_C_ARENA_CAPACITY = 832, error, "HYBRID_C_ARENA capacity must be 832 B"
.assert HYBRID_C_ARENA_END = HYBRID_C_ARENA_RUNTIME+HYBRID_C_ARENA_CAPACITY, error, "HYBRID_C_ARENA end is inconsistent"
.assert HYBRID_C_ARENA_END <= PLAYFIELD_DLIST_A, error, "HYBRID_C_ARENA overlaps the A2 display lists"
.assert HYBRID_C_ARENA_END <= PLAYFIELD_DLIST_HEADER, error, "HYBRID_C_ARENA overlaps the A2 display lists' shared header"
.assert HYBRID_C_ARENA_END <= BOOT_A2_STAGING, error, "HYBRID_C_ARENA overlaps A2 staging"
.assert HYBRID_C_ARENA_RUNTIME >= STARFIELD_STAGING+STARFIELD_STAGING_BYTES, error, "HYBRID_C_ARENA overlaps starfield stream A staging"
.assert HYBRID_C_ARENA_RUNTIME >= PAUSE_SCREEN_BACKUP+$3C0, error, "HYBRID_C_ARENA overlaps the pause-screen backup"
.assert HYBRID_C_ARENA_BYTES >= 1 && HYBRID_C_ARENA_BYTES <= HYBRID_C_ARENA_CAPACITY, error, "HYBRID_C_ARENA image is empty or exceeds 832 B"
.endif

.macro STAGE2_FAIL_NE
    .local ok
    beq ok
    jmp boot_stage2_error
ok:
.endmacro
.macro STAGE2_FAIL_EQ
    .local ok
    bne ok
    jmp boot_stage2_error
ok:
.endmacro
.macro STAGE2_FAIL_CS
    .local ok
    bcc ok
    jmp boot_stage2_error
ok:
.endmacro
.macro STAGE2_FAIL_CC
    .local ok
    bcs ok
    jmp boot_stage2_error
ok:
.endmacro
.macro STAGE2_FAIL_MI
    .local ok
    bpl ok
    jmp boot_stage2_error
ok:
.endmacro

; Copy the 16-bit byte count in row_counter:loader_repeat_value from src_ptr
; to dst_ptr, starting at the last byte. This is boot-only code and permits a
; destination above the source even when the two intervals overlap.
copy_boot_stream_backward:
    clc
    lda src_ptr
    adc loader_repeat_value
    sta src_ptr
    lda src_ptr+1
    adc row_counter
    sta src_ptr+1
    clc
    lda dst_ptr
    adc loader_repeat_value
    sta dst_ptr
    lda dst_ptr+1
    adc row_counter
    sta dst_ptr+1
    ldy #$00
@byte:
    lda loader_repeat_value
    ora row_counter
    beq @done
    lda src_ptr
    bne :+
    dec src_ptr+1
:
    dec src_ptr
    lda dst_ptr
    bne :+
    dec dst_ptr+1
:
    dec dst_ptr
    lda (src_ptr),y
    sta (dst_ptr),y
    lda loader_repeat_value
    bne :+
    dec row_counter
:
    dec loader_repeat_value
    jmp @byte
@done:
    rts

boot_stage2_atr_entry:
    ; Owner decision A (2026-09-20): unmap the BASIC ROM as the first thing the
    ; disk path does with control, ahead of the SIO chunk load and therefore
    ; ahead of every write this build makes. The BASIC ROM window is RAM from
    ; here on, so no write into it can be swallowed by a mapped ROM. (Nothing
    ; targets that window today - the chunk staging buffer is $8100 and no
    ; segment in cfg/atari-boot.cfg loads above $9FFF - the ordering makes that
    ; structural instead of incidental.) The call site is here rather than in
    ; start because the fixed $01A3 bootstrap prefix has fewer than three bytes
    ; free; it is strictly earlier than start, and this overlay is not part of
    ; that prefix.
    jsr disable_basic_rom
    jsr copy_boot_splash_blob
    ; boot-loading-blank-screen (2026-10-01): blank the display before the
    ; first SIO read. The OS VBI is still live and still shows its own screen,
    ; whose display list sits at $9C20 whenever the OS cold start left BASIC
    ; mapped - every default boot and every RESET - and the records loaded
    ; below land on $9B40-$9FCE, so ANTIC used to display them as garbage. The
    ; VBI copies these shadows at the next vertical blank: DMA off, and the
    ; whole screen in the blue the OS was showing. X = 0 here: the splash copy
    ; loop only exits when X wraps. `start` keeps DMA off; the splash writes
    ; its own COLBK before it turns the display on.
    stx SDMCTL
    lda COLOR2
    sta COLOR4
    jsr boot_stage2_validate_manifest
layout_d_manifest_validation_complete:
    lda #<(boot_chunk_manifest+CHUNK_RECORD)
    sta frontend_data_ptr
    lda #>(boot_chunk_manifest+CHUNK_RECORD)
    sta frontend_data_ptr+1
    lda boot_chunk_manifest+6
    sta stage2_chunk_remaining
stage2_load_chunk:
    lda #$31
    sta DDEVIC
    lda #$01
    sta DUNIT
    lda #$52
    sta DCOMND
    lda #$0F
    sta DTIMLO
    lda #$80
    sta DBYTLO
    lda #$00
    sta DBYTHI
    lda #<CHUNK_STAGING_ADDRESS
    sta DBUFLO
    lda #>CHUNK_STAGING_ADDRESS
    sta DBUFHI
    ldy #$00
    lda (frontend_data_ptr),y
    sta DAUX1
    iny
    lda (frontend_data_ptr),y
    sta DAUX2
    iny
    lda (frontend_data_ptr),y
    sta stage2_sector_remaining
stage2_read_sector:
    ; fix/hardware-boot (docs/diagnostics/hardware-boot.md): SIOV writes its
    ; status into DSTATS, so the receive direction is armed before EVERY call.
    ; Armed once per chunk, it was $01 from a chunk's second sector on: SIOV
    ; sent the read, took ACK and COMPLETE and never read the data frame, the
    ; chunk CRC failed and every real machine stopped on boot_stage2_error.
    ; Atari800's SIO patch reads a sector whatever DSTATS says, which hid it.
    ; The same five bytes moved here from stage2_load_chunk: BOOT_STAGE2 0 B.
    lda #$40
    sta DSTATS
    jsr SIOV
    tya
    STAGE2_FAIL_MI
    clc
    lda DBUFLO
    adc #$80
    sta DBUFLO
    bcc :+
    inc DBUFHI
:
    inc DAUX1
    bne :+
    inc DAUX2
:
    dec stage2_sector_remaining
    bne stage2_read_sector

    lda #<CHUNK_STAGING_ADDRESS
    sta src_ptr
    lda #>CHUNK_STAGING_ADDRESS
    sta src_ptr+1
    ldy #$02
    lda (frontend_data_ptr),y
    lsr
    sta stage2_crc_length_hi
    lda #$00
    ror
    sta stage2_crc_length_lo
    jsr boot_stage2_crc16
    lda stage2_crc_lo
    ldy #$0A
    cmp (frontend_data_ptr),y
    STAGE2_FAIL_NE
    lda stage2_crc_hi
    iny
    cmp (frontend_data_ptr),y
    STAGE2_FAIL_NE

    ; Record 9's packed bytes must wait until MAIN's bitmap source is used.
l1_stage2_hold_copy_start:
    lda stage2_chunk_remaining
    cmp #L1_LIGHT_RECORD_REMAINING
    bne stage2_publish_normal
    lda #<CHUNK_STAGING_ADDRESS
    sta src_ptr
    lda #>CHUNK_STAGING_ADDRESS
    sta src_ptr+1
    lda #<L1_LIGHT_PACKED_HOLD
    sta dst_ptr
    lda #>L1_LIGHT_PACKED_HOLD
    sta dst_ptr+1
    ldy #$04
    lda (frontend_data_ptr),y
    sta loader_repeat_value
    iny
    lda (frontend_data_ptr),y
    sta row_counter
    jsr copy_boot_stream
    jmp stage2_chunk_published

l1_stage2_hold_copy_end:
stage2_publish_normal:
    lda #<CHUNK_STAGING_ADDRESS
    sta broadside_read_source+1
    lda #>CHUNK_STAGING_ADDRESS
    sta broadside_read_source+2
    ldy #$08
    lda (frontend_data_ptr),y
    sta broadside_destination+1
    iny
    lda (frontend_data_ptr),y
    sta broadside_destination+2
    ldy #$0C
    lda (frontend_data_ptr),y
    beq stage2_publish_raw
    ; Recompute the expected end from this record. Manifest validation may have
    ; already visited later records whose destinations are unordered.
layout_d_expected_end_path:
    ldy #$06
    clc
    lda (frontend_data_ptr),y
    adc broadside_destination+1
    sta stage2_final_end_lo
    iny
    lda (frontend_data_ptr),y
    adc broadside_destination+2
    sta stage2_final_end_hi
layout_d_expected_end_path_end:
    jsr broadside_unpack_command
    lda broadside_destination+1
    cmp stage2_final_end_lo
    STAGE2_FAIL_NE
    lda broadside_destination+2
    cmp stage2_final_end_hi
    STAGE2_FAIL_NE
    jmp stage2_chunk_published
stage2_publish_raw:
    lda #<CHUNK_STAGING_ADDRESS
    sta src_ptr
    lda #>CHUNK_STAGING_ADDRESS
    sta src_ptr+1
    lda broadside_destination+1
    sta dst_ptr
    lda broadside_destination+2
    sta dst_ptr+1
    ldy #$06
    lda (frontend_data_ptr),y
    sta loader_repeat_value
    iny
    lda (frontend_data_ptr),y
    sta row_counter
    jsr copy_boot_stream
stage2_chunk_published:
    clc
    lda frontend_data_ptr
    adc #$10
    sta frontend_data_ptr
    bcc :+
    inc frontend_data_ptr+1
:
    dec stage2_chunk_remaining
    beq :+
    jmp stage2_load_chunk
:
    lda #$02
    sta boot_chunk_ready
    lda #>start
    sta DOSVEC+1
    rts

; The ADR-003 splash blob runs at $0500-$06FF, the one range that is populated
; before the hold, untouched between `start` and `show_loader`, and dead
; afterwards (owner decision, 2026-09-22; plan §6.2 (a)).
; boot_stage2_atr_entry calls this immediately after disable_basic_rom, ahead of
; the first SIO read, so it is earlier than every other write the boot makes.
; The boot order itself is unchanged. Cost: 512 byte copies, about 4,000 cycles,
; roughly a tenth of a frame.
;
; The blob travels at the tail of the initial block, behind every packed source,
; so that the measured addresses of the packed resident, starfield, A2 and
; ENTITY streams - and the 91-byte margin the packed starfield keeps below the
; pickup cold staging at $4801 - do not move. Its address therefore follows the
; build's own layout, so scripts/build.mjs patches both operands the way it
; already patches the other packed-source reads.
copy_boot_splash_blob:
    ldx #$00
; A global label fences the cheap @locals, so the loop head is global too.
boot_splash_copy_page:
boot_splash_source:
    lda $FFFF,x
    sta __BOOT_SPLASH_RUN__,x
boot_splash_source_high:
    lda $FFFF,x
    sta __BOOT_SPLASH_RUN__+$0100,x
    inx
    bne boot_splash_copy_page
    ; Returns with X = 0, which boot_stage2_atr_entry stores into SDMCTL.
    rts

boot_stage2_validate_manifest:
    lda boot_chunk_manifest
    cmp #'D'
    STAGE2_FAIL_NE
    lda boot_chunk_manifest+1
    cmp #'F'
    STAGE2_FAIL_NE
    lda boot_chunk_manifest+2
    cmp #'M'
    STAGE2_FAIL_NE
    lda boot_chunk_manifest+3
    cmp #'C'
    STAGE2_FAIL_NE
    lda boot_chunk_manifest+4
    cmp #$01
    STAGE2_FAIL_NE
    lda boot_chunk_manifest+5
    cmp #$0C
    STAGE2_FAIL_NE
    lda boot_chunk_manifest+6
    STAGE2_FAIL_EQ
    cmp #(CHUNK_MAX_COUNT+1)
    STAGE2_FAIL_CS
    lda boot_chunk_manifest+7
    cmp #$10
    STAGE2_FAIL_NE
    lda boot_chunk_manifest+6
    asl
    asl
    asl
    asl
    clc
    adc #(CHUNK_RECORD+2)
    sta stage2_manifest_bytes
    lda boot_chunk_manifest+10
    cmp stage2_manifest_bytes
    STAGE2_FAIL_NE
    lda boot_chunk_manifest+11
    cmp #>CHUNK_MANIFEST_BYTES
    STAGE2_FAIL_NE

    lda #<boot_chunk_manifest
    sta src_ptr
    lda #>boot_chunk_manifest
    sta src_ptr+1
    lda stage2_manifest_bytes
    sec
    sbc #$02
    sta stage2_crc_length_lo
    lda #$00
    sta stage2_crc_length_hi
    jsr boot_stage2_crc16
    lda stage2_crc_lo
    ldy stage2_manifest_bytes
    dey
    dey
    cmp boot_chunk_manifest,y
    STAGE2_FAIL_NE
    lda stage2_crc_hi
    iny
    cmp boot_chunk_manifest,y
    STAGE2_FAIL_NE

    ; Validate every record before the first SIO read or destination write.
    lda #<(boot_chunk_manifest+CHUNK_RECORD)
    sta frontend_data_ptr
    lda #>(boot_chunk_manifest+CHUNK_RECORD)
    sta frontend_data_ptr+1
    lda boot_chunk_manifest+6
    sta stage2_chunk_remaining
    lda boot_header+1
    clc
    adc #$01
    sta stage2_expected_sector_lo
    lda #$00
    adc #$00
    sta stage2_expected_sector_hi
@record:
    jsr boot_stage2_validate_record
    clc
    lda frontend_data_ptr
    adc #$10
    sta frontend_data_ptr
    bcc :+
    inc frontend_data_ptr+1
:
    dec stage2_chunk_remaining
    bne @record
    sec
    lda stage2_expected_sector_lo
    sbc #$01
    cmp boot_chunk_manifest+8
    STAGE2_FAIL_NE
    lda stage2_expected_sector_hi
    sbc #$00
    cmp boot_chunk_manifest+9
    STAGE2_FAIL_NE
    cmp #$03
    STAGE2_FAIL_CS
    cmp #$02
    bne :+
    lda boot_chunk_manifest+8
    cmp #$D1
    STAGE2_FAIL_CS
:

    rts

boot_stage2_validate_record:
    ldy #$00
    lda (frontend_data_ptr),y
    cmp stage2_expected_sector_lo
    STAGE2_FAIL_NE
    iny
    lda (frontend_data_ptr),y
    cmp stage2_expected_sector_hi
    STAGE2_FAIL_NE
    ldy #$03
    lda (frontend_data_ptr),y
    STAGE2_FAIL_NE
    dey
    lda (frontend_data_ptr),y
    STAGE2_FAIL_EQ
    cmp #(CHUNK_STAGING_SECTORS_MAX+1)
    STAGE2_FAIL_CS
    clc
    adc stage2_expected_sector_lo
    sta stage2_expected_sector_lo
    bcc :+
    inc stage2_expected_sector_hi
:
    ldy #$02
    lda (frontend_data_ptr),y
    lsr
    sta stage2_capacity_hi
    lda #$00
    ror
    sta stage2_capacity_lo
    clc
    adc #<CHUNK_STAGING_ADDRESS
    sta stage2_staging_end_lo
    lda stage2_capacity_hi
    adc #>CHUNK_STAGING_ADDRESS
    sta stage2_staging_end_hi
    ldy #$05
    lda (frontend_data_ptr),y
    sta stage2_crc_length_hi
    dey
    lda (frontend_data_ptr),y
    ora stage2_crc_length_hi
    STAGE2_FAIL_EQ
    lda stage2_capacity_lo
    cmp (frontend_data_ptr),y
    iny
    lda stage2_capacity_hi
    sbc (frontend_data_ptr),y
    STAGE2_FAIL_CC
    iny
    lda (frontend_data_ptr),y
    iny
    ora (frontend_data_ptr),y
    STAGE2_FAIL_EQ
    ldy #$08
    lda (frontend_data_ptr),y
    sta stage2_capacity_lo
    iny
    lda (frontend_data_ptr),y
    sta stage2_capacity_hi
    ldy #$06
    clc
    lda (frontend_data_ptr),y
    adc stage2_capacity_lo
    sta stage2_final_end_lo
    iny
    lda (frontend_data_ptr),y
    adc stage2_capacity_hi
    STAGE2_FAIL_CS
    sta stage2_final_end_hi
    ; Owner decision B (2026-09-20): a record may end anywhere up to $BC20, the
    ; first byte of the OS screen once BASIC is disabled at coldstart (RAMTOP
    ; $C0). Everything below that and above the Director guard is plain RAM by
    ; the time any record is published - disable_basic_rom runs first, at the
    ; top of this entry. Mirrors BASIC_WINDOW_END_EXCLUSIVE in
    ; scripts/chunk-loader.mjs.
    cmp #$BD
    STAGE2_FAIL_CS
    cmp #$BC
    bne :+
    lda stage2_final_end_lo
    cmp #$21
    STAGE2_FAIL_CS
:
    ldy #$0C
    lda (frontend_data_ptr),y
    cmp #$02
    STAGE2_FAIL_CS
    bne :+
    ; RAW publication is a direct copy: packed and raw lengths must match.
    ldy #$04
    lda (frontend_data_ptr),y
    ldy #$06
    cmp (frontend_data_ptr),y
    STAGE2_FAIL_NE
    ldy #$05
    lda (frontend_data_ptr),y
    ldy #$07
    cmp (frontend_data_ptr),y
    STAGE2_FAIL_NE
:
    ldy #$0D
    lda (frontend_data_ptr),y
    cmp #CHUNK_STAGING_BROAD
    beq stage2_validate_record_broad
    cmp #$02
    STAGE2_FAIL_NE
l1_stage2_hold_validate_start:
    lda stage2_chunk_remaining
    cmp #L1_LIGHT_RECORD_REMAINING
    bne stage2_validate_record_extension
    ldy #$08
    lda (frontend_data_ptr),y
    cmp #<$3643
    STAGE2_FAIL_NE
    iny
    lda (frontend_data_ptr),y
    cmp #>$3643
    STAGE2_FAIL_NE
    ldy #$06
    ; VS65-33: the composite's raw length follows LIGHT_KERNEL_END, the pin
    ; the build checks the kernel link against (director-abi.inc).
    lda (frontend_data_ptr),y
    cmp #<(LIGHT_KERNEL_END-$3643)
    STAGE2_FAIL_NE
    iny
    lda (frontend_data_ptr),y
    cmp #>(LIGHT_KERNEL_END-$3643)
    STAGE2_FAIL_NE
    ldy #$0C
    lda (frontend_data_ptr),y
    cmp #CHUNK_TYPE_LZ
    STAGE2_FAIL_NE
    ldy #$05
    lda (frontend_data_ptr),y
    cmp #$05                    ; packed Light record may use $0C00-$10FF
    STAGE2_FAIL_CS
    jmp stage2_validate_record_staging
l1_stage2_hold_validate_end:
stage2_validate_record_extension:
    ldy #$09
    lda (frontend_data_ptr),y
    cmp #$4E
    STAGE2_FAIL_CC
    ; Owner decision B: destinations reach into the window under the BASIC ROM.
    ; The end test above is what bounds them at $BC20.
    cmp #$BD
    STAGE2_FAIL_CS
    ldy #$09
    lda (frontend_data_ptr),y
    cmp #>CHUNK_STAGING_ADDRESS
    bcc stage2_validate_record_staging
    cmp stage2_staging_end_hi
    bcc stage2_validate_record_overlap
    bne stage2_validate_record_staging
    dey
    lda (frontend_data_ptr),y
    cmp stage2_staging_end_lo
    bcs stage2_validate_record_staging
stage2_validate_record_overlap:
    jmp boot_stage2_error
stage2_validate_record_broad:
    ldy #$08
    lda (frontend_data_ptr),y
    cmp #<CHUNK_FINAL_ADDRESS
    STAGE2_FAIL_NE
    iny
    lda (frontend_data_ptr),y
    cmp #>CHUNK_FINAL_ADDRESS
    STAGE2_FAIL_NE
    ldy #$0C
    lda (frontend_data_ptr),y
    cmp #CHUNK_TYPE_LZ
    STAGE2_FAIL_NE
    lda stage2_final_end_hi
    cmp #>$7810
    bcc stage2_validate_record_staging
    STAGE2_FAIL_NE
    lda stage2_final_end_lo
    cmp #<$7811
    STAGE2_FAIL_CS
stage2_validate_record_staging:
    ldy #$0E
    lda (frontend_data_ptr),y
    cmp #<CHUNK_STAGING_ADDRESS
    STAGE2_FAIL_NE
    iny
    lda (frontend_data_ptr),y
    cmp #>CHUNK_STAGING_ADDRESS
    STAGE2_FAIL_NE
    rts

; CRC-16/CCITT ($1021), four bits per lookup. Both tables live in the
; transient boot overlay. A holds the high byte throughout each update.
.macro STAGE2_CRC_NIBBLE
    tay
    lsr a
    lsr a
    lsr a
    lsr a
    tax
    tya
    .repeat 4
        asl stage2_crc_lo
        rol a
    .endrepeat
    eor stage2_crc_table_hi,x
    tay
    lda stage2_crc_lo
    eor stage2_crc_table_lo,x
    sta stage2_crc_lo
    tya
.endmacro

boot_stage2_crc16:
    lda #$FF
    sta stage2_crc_lo
    sta stage2_crc_hi
@byte:
    ldy #$00
    lda (src_ptr),y
    eor stage2_crc_hi
    STAGE2_CRC_NIBBLE
    STAGE2_CRC_NIBBLE
    sta stage2_crc_hi
    inc src_ptr
    bne :+
    inc src_ptr+1
:
    lda stage2_crc_length_lo
    bne :+
    dec stage2_crc_length_hi
:
    dec stage2_crc_length_lo
    lda stage2_crc_length_lo
    ora stage2_crc_length_hi
    bne @byte
    rts

stage2_crc_table_lo:
    .repeat 16, nibble
        .byte <(nibble * $1021)
    .endrepeat
stage2_crc_table_hi:
    .repeat 16, nibble
        .byte >(nibble * $1021)
    .endrepeat

boot_stage2_error:
    sei
    lda #$00
    sta NMIEN
    sta DMACTL
    lda #$34
    sta COLBK
@halt:
    jmp @halt

stage2_sector_remaining: .byte $00
stage2_crc_length_lo:    .byte $00
stage2_crc_length_hi:    .byte $00
stage2_crc_lo:           .byte $00
stage2_crc_hi:           .byte $00
stage2_capacity_lo:      .byte $00
stage2_capacity_hi:      .byte $00
stage2_chunk_remaining:  .byte $00
stage2_manifest_bytes:   .byte $00
stage2_expected_sector_lo:.byte $00
stage2_expected_sector_hi:.byte $00
stage2_final_end_lo:      .byte $00
stage2_final_end_hi:      .byte $00
stage2_staging_end_lo:    .byte $00
stage2_staging_end_hi:    .byte $00

boot_chunk_manifest:
    .res CHUNK_MANIFEST_MAX_BYTES,$FF
boot_chunk_manifest_end:

.assert boot_chunk_manifest_end-boot_chunk_manifest = CHUNK_MANIFEST_MAX_BYTES, error, "stage-2 manifest capacity changed"
.assert *-__BOOT_STAGE2_RUN__ <= $0800, error, "stage-2 loader exceeds transient overlay"

.export boot_stage2_atr_entry, boot_stage2_error
.export copy_boot_splash_blob, boot_splash_source, boot_splash_source_high
.export boot_chunk_manifest, boot_chunk_manifest_end, stage2_chunk_published
.export layout_d_manifest_validation_complete
.export layout_d_expected_end_path, layout_d_expected_end_path_end
.export layout_d_stage_boot_streams_complete, layout_d_glue_holding_complete
.export layout_d_glue_publish_complete
.export layout_d_hold_glue, layout_d_hold_glue_end
.export layout_d_publish_glue, layout_d_publish_glue_end
.export layout_d_entity_unpack_complete, layout_d_cold_publish_complete

; Light class: the hooks below are operand-only redirections of existing JSRs.
; Each hook first performs the routine it is named after; the debris capture
; hook also keeps the near-star sanitising it replaces. Without the hybrid C
; Light ABI they resolve to the original targets.
;
; Step 1b: the Light ASM kernel is no longer included here - it is its own link
; (src/hybrid/light-kernel.s, cfg/light-kernel.cfg) landing in the code window,
; and the hooks below bind to its vector table by constant instead.
.ifdef ENEMY_LIGHT_TICK
.include "heavy-member.s"

; Light art: Wingman then Interceptor, 16 bytes each (left cell, right cell),
; contiguous at the ENTITY_CODE tail so the kernel's install reads both through
; one indexed operand without a page crossing. Codes stay 120|$80 / 121|$80, so
; bit pattern %11 is COLPF3 (the region's hostile hue); %01 COLPF0 (the level's
; highlight; since VS65-230 neither stock look draws it). %10 would be COLPF1,
; the allied steel: no enemy wears it (VS65-185, the owner's friend/foe rule of
; 2026-12-04).
; They stay in THIS link (step 1b): they are art, not kernel, and ENTITY_CODE
; is where the art tables of every other class live.
.segment "ENTITY_CODE"

; Wingman: downward swept-wing fighter, colour 3 only.
light_glyph:
    .byte $F0,$FC,$3F,$0F,$0F,$03,$03,$00
    .byte $0F,$3F,$FC,$F0,$F0,$C0,$C0,$00
; Interceptor: X/quad silhouette in the hostile hue (. black, R hostile
; COLPF3; left cell | right cell):
;   R R . . | . . R R
;   R R . . | . . R R
;   . R R . | . R R .
;   . . R R | R R . .
;   . R R . | . R R .
;   R R . . | . . R R
;   R R . . | . . R R
;   . . . . | . . . .
; VS65-185 (owner smoke 2026-12-04: "the enemy was meant to be purple and the
; friendly blue; now they are two shades of blue"): the arms were steel COLPF1,
; the allied capital's blue; they are the hostile hue now, so the whole X reads
; as the enemy. A survived hit uses the common hostile impact streak. The Wingman stays solid hostile; the
; Interceptor is told apart by its X.
; VS65-230 (owner decision 2026-12-09, VS65-228 G1: "player white is reserved
; for the player"): the six rotor-tip and hub pixels were W, COLPF0 - the
; level's highlight, the player's white on L1 / L4 / L7 / L10 and grey on L9 /
; L12, and white in every boss fight (the ring's COLPF0 is $0E; every boss
; escort is this stock Interceptor). This art is shared by every level, so
; they are the hostile hue (R) everywhere: solid tips and a closed hub.
light_interceptor_glyph:
    .byte $F0,$F0,$3C,$0F,$3C,$F0,$F0,$00
    .byte $0F,$0F,$3C,$F0,$3C,$0F,$0F,$00
light_glyph_end:
LIGHT_GLYPH_BYTES_MAIN = 16
.assert light_interceptor_glyph - light_glyph = LIGHT_GLYPH_BYTES_MAIN, error, "Light art tables must be contiguous"
.assert light_glyph_end - light_glyph = LIGHT_GLYPH_BYTES_MAIN*2, error, "Light art tables must be 32 bytes"
.assert >light_glyph = >(light_glyph_end-1), error, "Light art tables must not cross a page"


; Placed after the Light art tables so they keep their ENTITY_CODE addresses.
.segment "ENTITY_CODE"
; First DYING tick after a lethal hit: begin the deferred PMG explosion, then
; count the death timer down. Entered by jmp from update_player_death; returns
; with its carry contract.
;
; The finishing frame must leave before the idle-slot test, not after it:
; tick_shared_fighter_explosions runs earlier in the same frame and, at
; EXPL_TIMER 1, erases the player slot and decrements it to 0, so on that one
; frame an idle slot means "just finished", not "not yet begun". Testing it
; there restarted the explosion at the pre-death player_x/player_y one
; instruction before respawn_player and published a second image for 24 frames.
; apply_player_damage is the only entry into DYING and always sets
; BROAD_DEATH_TIMER to SHARED_FIGHTER_EXPLOSION_TOTAL+1 in the same unbranched
; lethal tail, so "not the finishing frame" is exactly "the explosion has not
; been begun yet, or is still running". No RAM and no size change: 18 bytes.
player_dying_tick:
    dec BROAD_DEATH_TIMER
    beq @finished
    lda FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    bne @running
    jsr begin_player_fighter_explosion
@running:
    clc
    rts
@finished:
    jmp update_player_death_finished

; VS65-134 (owner package C, 2026-11-27): Light body contact (Wingman,
; Interceptor) costs 2*difficulty + 3 = 3 / 5 / 7 HULL units instead of the
; whole hull. Resident here, in ENTITY_CODE's tail, because Light contact also
; happens in boss fights (the escort); apply_scaled_player_damage (BROADSIDE)
; adds the 3 and falls into the shared gate. Only A and the flags change, so
; the Light kernel's X/Y survive as they did with the former immediate load.
; Capital damage is the same arithmetic in the level image's hole B
; (apply_broadside_player_damage, src/hybrid/light-kernel.s). 7 B.
apply_light_contact_damage:
    lda DIFFICULTY_SETTING
    asl                         ; 0/2/4, C=0
    jmp apply_scaled_player_damage
.export apply_light_contact_damage
; Light multiplicity step 1b (plan §3.1 [C1]): the Light ASM kernel is its own
; link, landing in the code window above the Director link's C half. main.s
; reaches it through the frozen five-entry vector table at its base, exactly
; as it reaches the sector reader at its own fixed vectors - so these five
; aliases are the kernel's whole surface here, and no main-link symbol is
; bound to it. (No address literal above: the ENTITY_CODE reservation tests
; read this file textually to its end and refuse window addresses.)
erase_fighter_projectile_overlays_with_light = LIGHT_KERNEL_PUBLISH
.export erase_fighter_projectile_overlays_with_light
entity_effects_update_with_light = LIGHT_KERNEL_UPDATE
entity_player_fighter_projectile_target_with_light = LIGHT_KERNEL_SHOT
resolve_effect_backing_below_interactive_debris_and_light = LIGHT_KERNEL_BACKING
debris_capture_resolve = LIGHT_KERNEL_CELL_RESOLVE
; The kernel's own dependencies, in the other direction: build.mjs generates
; build/light-kernel-abi.inc from this link's labels, and ca65 emits an `=`
; constant into the label file only when it is exported.
.export CHARSET, CH_SPACE, PLAYER_HEALTH_UNITS, PLAYER_COLLISION_LAST_ROW
.export PLAYER_VISIBLE_WIDTH_HPOS, FIGHTER_PROJECTILE_FREE
.export FIGHTER_PROJECTILE_INTERCEPTOR, FIGHTER_PROJECTILE_INTERCEPTOR_EMITTER_MASK
.export FIGHTER_PROJECTILE_WEAPON_CLASS_SHIFT
.export light_glyph, light_add_score
.else
erase_fighter_projectile_overlays_with_light = entity_debris_publish_after_pairshot_erase
entity_effects_update_with_light = entity_effects_update
entity_player_fighter_projectile_target_with_light = entity_player_fighter_projectile_target
resolve_effect_backing_below_interactive_debris_and_light = resolve_effect_backing_below_interactive_debris
debris_capture_resolve = sanitize_dynamic_near_backing
.endif

; Debris late publication (exact ownership, 2026-09-16). Fighter OPEN stack
; inside the post-playfield window: debris < effects (mid-frame, resolver-
; backed) < Light < PairShots < sparse near. The debris is erased and redrawn
; here, between the Light erase and the Light render, never mid-frame. Resident
; in the HYBRID_C_EXT tail after LIGHT_CODE (dual-use tail, step 4.3).
.segment "LIGHT_CODE"
entity_debris_publish:
    lda ENTITY_RENDERED_MASK
    beq :+
    jsr erase_interactive_entity_overlays
:
    jmp render_interactive_entity_overlays

; Capital frames (VCOUNT $70 start, work spanning the vertical blank): the
; debris is erased and redrawn adjacently right after the entity update, so
; the bottom ring row is never scanned blank and the beam never separates the
; erase from the redraw. Every transient restore (capital explosion tick,
; launch flash, muzzle, broadside erase) precedes this point in the loop and
; every transient capture (launch flash, capital explosion, broadside span)
; follows it, so no transient backup can ever hold a debris glyph. Fighter
; OPEN frames publish in the window instead.
render_launch_flashes_with_capital_debris:
    lda FIGHTER_PROJECTILE_PUBLICATION_FRAME
    beq :+
    jsr SECTOR_READER_STATS_CAPITAL ; M5a-S2: the shot scan, then the debris publish
:
    jmp CAPITAL_VECTOR_RENDER_FLASHES

; rotate_playfield_rows has just copied the fixed divider into the physical
; row recycled from the bottom while the current frame still displays that
; row at the bottom. If the late-published debris image lives there, republish
; its two cells over the copy and re-capture their backing, so this frame's
; bottom row keeps the debris and the next guarded erase restores the copied
; content exactly. dst_ptr = the recycled row.
restore_recycled_row_near_and_debris:
    jsr restore_recycled_row_near_underlay
    lda ENTITY_SCREEN_HI
    beq @done
    lda ENTITY_SCREEN_LO
    sec
    sbc dst_ptr
    tay
    lda ENTITY_SCREEN_HI
    sbc dst_ptr+1
    bne @done
    cpy #GAMEPLAY_SCREEN_COLUMNS
    bcs @done
    ldx #$00
@cell:
    lda (dst_ptr),y
    sta ENTITY_BACKING0,x
    lda ENTITY_BACKING2,x
    sta (dst_ptr),y
    iny
    inx
    cpx #ENTITY_DEBRIS_GLYPHS_PER_PHASE
    bne @cell
@done:
    rts

.ifndef ENEMY_LIGHT_TICK
entity_debris_publish_after_pairshot_erase:
    jsr erase_fighter_projectile_overlays
    jmp entity_debris_publish
.endif
.export entity_debris_publish, render_launch_flashes_with_capital_debris
.export restore_recycled_row_near_and_debris

; -----------------------------------------------------------------------------
; The boss entry's head (M5b-S3; feat/interceptor-standoff, owner answers L1-L5
; of 2026-10-12). It ran in the window (src/hybrid/c-asm-abi.s) until the
; window's boot record ran out of bytes; it runs once per boss entry, so it
; moved here, into PICKUP_CODE's free tail, which the pickup record carries
; with room to spare. The Director's C calls it by its
; pin (src/hybrid/boss-entry-pins.inc, pin_boss_enter_head), and it names the
; reader's and the Light kernel's routines by theirs: both link after main.
; What it does and why in this order: docs/plans/m5-loading-boss.md §4.4.

.include "boss-entry-pins.inc"
.include "boss-layout.inc"

BOSS_ENTRY_LEVEL_BUFFER_MAGIC = $A600   ; the image header's first byte, 'V'
BOSS_ENTRY_LEVEL_ID           = $A603   ; the image header's level id
; The overlay directory's fixed order (scripts/build.mjs OVERLAY_DIRECTORY).
BOSS_ENTRY_REGION_ENTRY       = 2
BOSS_ENTRY_REGIONS            = 4

.segment "PICKUP_CODE"

boss_enter_head:
    ; S5-1 (owner decision Q8): the HUD's ten booster cells into the boss
    ; scratch page's last ten bytes before anything clears the row; the boss
    ; install puts them back after its HUD rewrite, so an active booster's
    ; label and energy survive the entry exactly. feat/interceptor-armour
    ; (owner answer of 2026-10-12): inlined here from the Light kernel link's
    ; last segment, whose record the hit flash needed.
    ldx #(BOSS_HUD_BOOSTER_CELLS - 1)
@hud_cell:
    lda BOSS_HUD_BOOSTER_SCREEN,x
    sta BOSS_HUD_BOOSTER_BACKUP,x
    dex
    bpl @hud_cell
    ; VS65-251: music_stop - the music's state cleared and every channel,
    ; AUDCTL and the capital explosion's sound timer silenced - in place of
    ; music_stop_gameplay and pause_silence_audio (the same, less that timer;
    ; 3 B shorter); it returns A = 0 (2 B more), for the sync below.
    jsr music_stop
    sta BOSS_ENTRY_LEVEL_BUFFER_MAGIC
    ; feat/boss-banners (the owner's smoke of 2026-10-18): no text screen any
    ; more - the screen stays black (the display off, the background black
    ; over whatever the band's DLIs left in it) until the region's banner
    ; screen comes up (src/hybrid/boss.s boss_banner).
    sta COLBK
    ; VS65-251 (critic VS65-248 G1): the blank from line 240 on, every ship
    ; row behind the beam (src/main.s boss_entry_blank).
    ldx #BOSS_ENTRY_SYNC_VCOUNT
    jsr wait_frame_at_line
    jsr boss_entry_blank       ; hooks back; blanks (the ship stays), disarms before any boss read
    ; The boss's runs from the level id (owner decision 2026-11-19): a
    ; different boss every level, cycling the four regions' bosses -
    ; (id - 1) % 4. The region (hull, summary art) stays (id - 1) / 3.
    lda BOSS_ENTRY_LEVEL_ID
    sec
    sbc #$01
    and #(BOSS_ENTRY_REGIONS - 1)
    clc
    adc #BOSS_ENTRY_REGION_ENTRY
    tax
    jmp pin_boss_enter_read
    ; The old region loop's nine bytes (life_capsule_star_continuation below is
    ; pinned). VS65-213: the capsule renderer's preamble, so its HUD clip
    ; stays byte-neutral. Returns A = the capsule's Y; carry untouched.
pickup_pmg_top:
    lda #$01
    sta ENTITY_SCREEN_HI+WEAPON_PICKUP_SLOT
    lda ENTITY_Y+WEAPON_PICKUP_SLOT
    rts
.assert * = life_capsule_star_continuation, lderror, "pickup_pmg_top must fill the nine dead bytes exactly"

; M6 stage 2 option A: retain the window's byte layout by extending the
; existing star-publication call through this six-byte PICKUP_CODE tail.
life_capsule_star_continuation:
    jsr DIRECTOR_STAR_PIXEL
    jmp ASTEROID_BONUS_ENTER
.assert life_capsule_star_continuation = LIFE_CAPSULE_STAR_CONTINUATION, lderror, "LIFE sector-entry continuation moved"

; -----------------------------------------------------------------------------
; ADR-003 boot splash (2026-09-22)
;
; The blob is a separate linked segment that loads into the BOOT_STAGE2 file
; area, directly after the stage-2 overlay, and runs at $0500-$06FF. The
; stage-2 entry copies it there (copy_boot_splash_blob) before anything else
; the boot writes. Padding it to the full window keeps that copy one fixed
; two-page loop and lets the boot smoke checksum $0500-$06FF against
; build/boot-splash.bin byte for byte.

SPLASH_BLOB_BYTES = $0200
SPLASH_SPACE_KEY = $21          ; POKEY key code for SPACE, KBCODE bits 0-5

.include "boot-splash.inc"
.include "boot-splash.s"

.assert __BOOT_SPLASH_RUN__ = $0500, error, "the boot splash blob must run at $0500"
.assert __BOOT_SPLASH_SIZE__ = SPLASH_BLOB_BYTES, error, "the boot splash blob must fill its $0200 window"
.assert __BOOT_STAGE2_SIZE__ + __BOOT_SPLASH_SIZE__ <= $0800, error, "stage-2 plus the splash blob exceed the BOOT2FILE area they share"

.export weapon_pickup_release_active_mask, weapon_pickup_collect_booster
.export add_score_bcd_low
.export integration_pickup_reveal_body, EFFECT_GROWTH_GLYPH_BASE, PICKUP_BOOST_COLOUR
.export FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT

; Cross-link names for the checked campaign overlay.
.export PLAYER_LIVES, init_screen, restore_weapon_booster_hud, backup_weapon_booster_hud
.export HUD_BOOSTER_BACKING, BROAD_PLAYER_HEALTH
.export update_shield_player_fighter_colors
BOOST_STATE = ENTITY_STATE+WEAPON_BOOSTER_SLOT
BOOST_TIMER_LO = ENTITY_TIMER+WEAPON_BOOSTER_SLOT
BOOST_TIMER_HI = ENTITY_MOVE_ACCUMULATOR+WEAPON_BOOSTER_SLOT
SHIELD_STATE = WEAPON_PICKUP_STATE_SHIELD
.export BOOST_STATE, BOOST_TIMER_LO, BOOST_TIMER_HI, SHIELD_STATE

.segment "MENU_CODE"
menu_code_end:
.assert menu_code_end <= $2000, lderror, "C1 menu code reaches resident MAIN"
