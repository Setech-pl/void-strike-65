; ============================================================================
; VS65-169 (campaign enemies v2 T1): the region phase kit - the run's ASM half
; ============================================================================
;
; Included by region-run.s under -D REGION_RUN_KIT (a run that ships region
; enemies; today levels 1-3's, the Lockbolt). The behaviour is C
; (src/c/region-kit.c, compiled by the build into build/region-kit-c.inc,
; included below) driven by generated per-type data (build/region-kit.h, from
; the level's types and bindings, assets/regions/, via
; scripts/region-content.mjs). This half
; names the resident addresses the C reads and writes and publishes the
; telegraph, which is a glyph write and so ASM's (AGENTS.md, C/ASM ownership).
;
; The dispatcher (region-run.s) calls region_wave_arm and region_tick; both
; are the C functions. The C keeps no software stack and no zero page (the
; build refuses either), so the generated .importzp lines are dropped and the
; .import lines the aliases below answer are removed by the build.

; The C's view of the resident state, as linked (build/region-run-imports.inc).
_light_slot                 = LIGHT_SLOT
_light_state                = LIGHT_STATE
_light_hp                   = LIGHT_HP
_light_x                    = LIGHT_X
_light_y                    = LIGHT_Y
_light_fire_timer           = LIGHT_FIRE_TIMER
_light_burst_left           = LIGHT_BURST_LEFT
_light_loops                = LIGHT_LOOPS
_light_flash                = LIGHT_FLASH  ; VS65-194/198: the armed telegraph's hit streak or hit frame
_light_column               = LIGHT_COLUMN ; VS65-216: a block frame draws its pair on a cell boundary
_region_light_score         = REGION_LIGHT_SCORE
_light_wave_archetype       = LIGHT_WAVE_ARCHETYPE
_light_wave_look            = LIGHT_WAVE_LOOK
_light_wave_spacing_frames  = LIGHT_WAVE_SPACING
_region_wave_remaining      = REGION_WAVE_REMAINING
_region_wave_index          = REGION_WAVE_INDEX
_region_difficulty          = REGION_DIFFICULTY
_m3_armed_path              = M3_ARMED_PATH
_player_x                   = PLAYER_X
_light_take_token           = LIGHT_TAKE_TOKEN

.export _region_kit_tip         ; native gauntlet telegraph observer

region_kit_asm:
; The telegraph rows per type and KIT_TIP_* (scripts/region-content.mjs).
        .include "region-kit-tips.inc"
region_wave_arm = _region_c_wave_arm

; REGION_RUN_FN_TICK: the ABI veneer around the C tick. It copies the ticked
; slot's phase, column, row and timer (and its flank, read only) into the C's
; statics with one slot index, and back after; A = rk_fire, the tick's action
; (0 or a weapon class, as m3_path_tick returns it), X = 0.
region_tick:
        ldy LIGHT_SLOT
        lda LIGHT_BURST_LEFT,y
        sta _rk_phase
        lda LIGHT_X,y
        sta _rk_x
        lda LIGHT_Y,y
        sta _rk_y
        lda LIGHT_FIRE_TIMER,y
        sta _rk_timer
        lda LIGHT_LOOPS,y
        sta _rk_side
        jsr _region_c_tick
        ldy LIGHT_SLOT
        lda _rk_phase
        sta LIGHT_BURST_LEFT,y
        lda _rk_x
        sta LIGHT_X,y
        lda _rk_y
        sta LIGHT_Y,y
        lda _rk_timer
        sta LIGHT_FIRE_TIMER,y
        ldx #$00
        lda _rk_fire
        rts

; REGION_RUN_FN_HIT (VS65-202, campaign enemies v2 T4), in a run with a shield
; phase or a capped type (-D REGION_RUN_HIT; the C's KIT_HAS_HIT): from the
; resident hit hook for a player PairShot on a region slot - LIGHT_SLOT the
; slot (also in Y: region_run_call keeps it), LIGHT_SLOT_SAVE the shot. The C
; decides (region_c_hit); this executes it: rk_spread = $FF absorbs the shot -
; spent, no hit stat (a miss for accuracy), no damage, A = 0 so the kernel
; shows the survived-hit flash; any other value is the stock hit
; (weapon_roles_light_hit) with those Spread tags. C=0, A = the hit's return.
.ifdef REGION_RUN_HIT
region_hit:
        ldx LIGHT_SLOT_SAVE
        lda FIGHTER_PROJECTILE_ACTIVE,x
        and #REGION_SPREAD_TAGS
        sta _rk_spread
        ldx LIGHT_BURST_LEFT,y          ; the phase + 1; 0 before the first tick
        dex
        stx _rk_phase
        jsr _region_c_hit
        ldx LIGHT_SLOT_SAVE
        ldy LIGHT_SLOT
        lda _rk_spread                  ; Z from the tags it allows
        bmi @absorb                     ; KIT_ABSORB
        jsr WEAPON_ROLES_LIGHT_HIT
        clc
        rts
@absorb:
        lda #$00
        sta FIGHTER_PROJECTILE_ACTIVE,x ; the shot is spent
        clc                             ; A = 0: survived, the flash
        rts
.endif

; The generic telegraph: both glyphs of the ticked slot's pair, all
; KIT_TIP_ROWS rows, from the claimed type's cell for the tip state in A: 0 as
; the type's look has them, 1 armed, 2 the armed pulse frame, 3 the armed hit
; frame (VS65-198; C asks for 2 and 3 only of a type that has them); VS65-216:
; 4 the block frame (only of a type that has one: its table spans the block
; types alone); VS65-239: 5 the armed deflect; VS65-250: 6 the lock frame (a
; lock type's span; states 4 and 5 padded in a run without them).
; VS65-212 (kit trim): the cells are indexed from the run's look table
; (region-run.s): state s of type t is at kit_tip_state[s] + kit_tip_group[t]
; (16 x (types x s + t)), so state 0 is the type's look itself and the armed,
; pulse and hit tables follow it (region_run_tips) - no plain copy and no row
; byte (every telegraph writes the whole cell from row 0, VS65-181). A cell is
; the left glyph's rows, then the right glyph's. The slot's left screen code is
; LIGHT_SCREEN_CODE + 2k (light_code, src/c/lifecycle.c), whose low three bits
; are 2k (the kernel asserts LIGHT_SCREEN_CODE & 7 = 0), so pair k's glyphs
; start 16k bytes past REGION_LIGHT_GLYPHS. Only this slot wears the pair: the
; kernel hands a pair to one look, and one member of a region wave is live at a
; time. Called only when the state changes (C's tip()). VS65-181 (critic G1):
; all eight rows, so the armed look changes the silhouette. Unrolled (96 B;
; VS65-178's five rows were 60 B): a loop was 25 B but put the warn tick at 820
; cycles; unrolled it costs ~55 more than five rows did (ESTIMATE 16 x 9
; cycles for the stores, ~175 a call).
_region_kit_tip:
        tay                             ; the state
        lda kit_tip_state,y             ; its table's offset from the looks
        ldx _rk_type
        clc
        adc kit_tip_group,x             ; + the type's cell in it
        tax
        ldy LIGHT_SLOT
        lda LIGHT_CODE,y
        and #$07
        asl
        asl
        asl                             ; 16k
        tay
.ifdef REGION_RUN_BLOCK
; VS65-216: a run with the block frame (L5, L6, L9) needs the room - one glyph
; unrolled, run twice (the left glyph's rows, then the right one's): 34 B
; less, ~40 cycles more a call (ESTIMATE: two passes of the 15-cycle step).
; Every other run keeps the fully unrolled copy, byte for byte.
@glyph:
.repeat KIT_TIP_ROWS, row
        lda region_run_looks+row,x
        sta REGION_LIGHT_GLYPHS+row,y
.endrepeat
        txa
        clc
        adc #KIT_TIP_ROWS
        tax
        tya
        adc #KIT_TIP_ROWS               ; C = 0: 16k + 8 < 256
        tay
        and #KIT_TIP_ROWS               ; 16k + 8 after the left glyph, 16k + 16 after the right
        bne @glyph
.ifdef REGION_RUN_SINK
        ; falls into region_kit_quad
.else
        rts
.endif
.assert KIT_TIP_ROWS = 8, error, "the two-pass copy steps a glyph by bit 3"
.else
.repeat KIT_TIP_ROWS, row
        lda region_run_looks+row,x      ; the left glyph's rows
        sta REGION_LIGHT_GLYPHS+row,y
.endrepeat
.repeat KIT_TIP_ROWS, row
        lda region_run_looks+KIT_TIP_ROWS+row,x ; the right glyph's rows
        sta REGION_LIGHT_GLYPHS+8+row,y
.endrepeat
.ifdef REGION_RUN_SINK
        ; falls into region_kit_quad
.else
        rts
.endif
.endif
.ifdef REGION_RUN_SINK
; VS65-239 (critic VS65-237 G1: an L8 hit "erased" the Sever's warning): a
; Light 4 lines into a ring row draws its pair's QUAD (light-kernel.s; the
; pair's art shifted down 4 lines, which weapon-roles.s generates once after
; the install). A telegraph that changes only the pair is therefore seen on
; the cell-boundary frames alone; a type that warns while it sinks (the
; Sever, dy 1) straddles every other 4 frames, and there the installed rest
; sickle showed - the claw, its pulse and its hit frame alternated with it.
; So in a run with such a type (KIT_HAS_SINK) every telegraph write also
; copies the pair's 16 rows into the quad's data lines (the blank halves are
; the shifter's and stay): the same picture on every row phase, gameplay
; untouched (the drawn positions, the hit scan and the shot are the
; kernel's). A quad still being shifted is rewritten by the shifter from the
; same pair. ESTIMATE ~330 cycles a telegraph change (16 x 18 + set-up), the
; ticks that write a tip only.
region_kit_quad:
        ldy LIGHT_SLOT
        lda LIGHT_CODE,y
        and #$07                        ; 2k
        tay
        asl
        asl
        asl                             ; 16k; C = 0
        adc #<REGION_LIGHT_GLYPHS
        sta @get+1                      ; the pair's rows (same page: 16k + 15 < $40)
        lda kit_quad_cell,y
        sta @put+1
        lda kit_quad_cell+1,y
        sta @put+2                      ; the pair's quad
        ldx #(2*KIT_TIP_ROWS-1)
@line:
        ldy kit_quad_line,x
@get:
        lda REGION_LIGHT_GLYPHS,x
@put:
        sta $FFFF,y
        dex
        bpl @line
        rts
; Per pair (2k): its quad's first cell (weapon-roles.s light_quad_cells).
kit_quad_cell:
        .word REGION_CHARSET+REGION_QUAD_CODE_PAIR0*8, REGION_CHARSET+REGION_QUAD_CODE_PAIR1*8
        .word REGION_CHARSET+REGION_QUAD_CODE_PAIR2*8
; Per pair row (the left glyph's 8, then the right one's): its quad line -
; the upper cells take rows 0-3 on their lines 4-7, the lower ones rows 4-7
; on their lines 0-3 (cells upper-left, upper-right, lower-left, lower-right).
kit_quad_line:
        .byte 4, 5, 6, 7, 16, 17, 18, 19, 12, 13, 14, 15, 24, 25, 26, 27
.assert <REGION_LIGHT_GLYPHS + 2*16 + 15 < $100, error, "the quad copy reads the pairs in one page"
.endif
.assert KIT_TIP_GROUP = 2 * KIT_TIP_ROWS, error, "a telegraph cell is both glyphs' rows"
.assert KIT_TIP_GROUP = REGION_RUN_LOOK_BYTES, error, "a telegraph cell is a look's size: state 0 is the look"
.assert region_run_tips = region_run_looks_end, error, "the telegraph tables follow the look table"

region_kit_c:
        .include "region-kit-c.inc"
region_kit_end:
.export region_kit_asm, region_kit_c, region_kit_end
