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

; The generic telegraph: KIT_TIP_ROWS glyph rows of both glyphs of the ticked
; slot's pair, from the claimed type's row, armed (A != 0) or as the type's
; look has them (A = 0). Each type has two KIT_TIP_GROUP-byte groups in
; kit_tip_bytes (build/region-kit-looks.inc): armed, then plain; a group is
; the glyph row, the left glyph's rows, the right glyph's rows. The slot's
; left screen code is LIGHT_SCREEN_CODE + 2k (light_code, src/c/lifecycle.c),
; whose low three bits are 2k (the kernel asserts LIGHT_SCREEN_CODE & 7 = 0),
; so pair k's glyphs start 16k bytes past REGION_LIGHT_GLYPHS. Only this slot
; wears the pair: the kernel hands a pair to one look, and one member of a
; region wave is live at a time. Called only when the state changes (C's
; tip()).
_region_kit_tip:
        ldx _rk_type
        ldy kit_tip_group,x             ; the type's armed group
        cmp #$00
        bne :+
        tya
        clc
        adc #KIT_TIP_GROUP              ; the plain group follows it
        tay
:       sty kit_tip_at
        ldy LIGHT_SLOT
        lda LIGHT_CODE,y
        and #$07
        asl
        asl
        asl                             ; 16k
        ldx kit_tip_at
        clc
        adc kit_tip_bytes,x             ; + the type's first telegraph row
        tay
        lda kit_tip_bytes+1,x           ; unrolled: KIT_TIP_ROWS = 5
        sta REGION_LIGHT_GLYPHS,y       ; (VS65-178: 3 -> 5, a stripe through
        lda kit_tip_bytes+2,x           ; the body and the barrel, not a tip)
        sta REGION_LIGHT_GLYPHS+1,y
        lda kit_tip_bytes+3,x
        sta REGION_LIGHT_GLYPHS+2,y
        lda kit_tip_bytes+4,x
        sta REGION_LIGHT_GLYPHS+3,y
        lda kit_tip_bytes+5,x
        sta REGION_LIGHT_GLYPHS+4,y
        lda kit_tip_bytes+6,x
        sta REGION_LIGHT_GLYPHS+8,y
        lda kit_tip_bytes+7,x
        sta REGION_LIGHT_GLYPHS+9,y
        lda kit_tip_bytes+8,x
        sta REGION_LIGHT_GLYPHS+10,y
        lda kit_tip_bytes+9,x
        sta REGION_LIGHT_GLYPHS+11,y
        lda kit_tip_bytes+10,x
        sta REGION_LIGHT_GLYPHS+12,y
        rts
kit_tip_at:
        .byte $00
.assert KIT_TIP_ROWS = 5, error, "the telegraph write is unrolled for five rows"
.assert KIT_TIP_GROUP = 1 + 2 * KIT_TIP_ROWS, error, "a telegraph group is the row and both glyphs' rows"

region_kit_c:
        .include "region-kit-c.inc"
region_kit_end:
.export region_kit_asm, region_kit_c, region_kit_end
