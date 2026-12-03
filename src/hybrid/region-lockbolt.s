; ============================================================================
; VS65-167 (overlays v2 P3): region 1's Lockbolt - the run's ASM half
; ============================================================================
;
; Included by region-run.s under -D REGION_RUN_LOCKBOLT (region 1's run, on
; the disk). The behaviour is C (src/c/region-lockbolt.c, compiled by the
; build into build/region-lockbolt-c.inc, included below); this half names
; the resident addresses the C reads and writes and publishes the telegraph,
; which is a glyph write and so ASM's (AGENTS.md, C/ASM ownership).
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
_region_level_id            = REGION_LEVEL_ID
_region_difficulty          = REGION_DIFFICULTY
_m3_armed_path              = M3_ARMED_PATH
_light_take_token           = LIGHT_TAKE_TOKEN

region_lockbolt_asm:
region_wave_arm = _region_c_wave_arm
region_tick     = _region_c_tick

; The telegraph: glyph rows LOCKBOLT_TIP_ROW .. +2 of both glyphs of the
; ticked slot's pair, armed (A != 0) or as the look has them (A = 0). The
; slot's left screen code is LIGHT_SCREEN_CODE + 2k (light_code,
; src/c/lifecycle.c), whose low three bits are 2k (the kernel asserts
; LIGHT_SCREEN_CODE & 7 = 0), so pair k's glyphs start 16k bytes past
; REGION_LIGHT_GLYPHS. Only this slot wears the pair: the kernel hands a pair
; to one look, and one Lockbolt is live at a time. Called only when the state
; changes (C's tip()): 130 cycles.
LOCKBOLT_TIP_ROWS = 3
_lockbolt_tip:
        ldx #$00                        ; armed: the table's first half
        cmp #$00
        bne :+
        ldx #(LOCKBOLT_TIP_ROWS*2)      ; off: the look's own rows
:       ldy LIGHT_SLOT
        lda LIGHT_CODE,y
        and #$07
        asl
        asl
        asl
        tay                             ; 16k
        lda #LOCKBOLT_TIP_ROWS
        sta lockbolt_tip_left
@row:
        lda lockbolt_tip_bytes,x
        sta REGION_LIGHT_GLYPHS+LOCKBOLT_TIP_ROW,y
        lda lockbolt_tip_bytes+LOCKBOLT_TIP_ROWS,x
        sta REGION_LIGHT_GLYPHS+8+LOCKBOLT_TIP_ROW,y
        inx
        iny
        dec lockbolt_tip_left
        bne @row
        rts
lockbolt_tip_left:
        .byte $00
lockbolt_tip_bytes:
        .byte LOCKBOLT_TIP_0, LOCKBOLT_TIP_1, LOCKBOLT_TIP_2, LOCKBOLT_TIP_3, LOCKBOLT_TIP_4, LOCKBOLT_TIP_5
        .byte LOCKBOLT_TIP_6, LOCKBOLT_TIP_7, LOCKBOLT_TIP_8, LOCKBOLT_TIP_9, LOCKBOLT_TIP_10, LOCKBOLT_TIP_11
.assert LOCKBOLT_TIP_ROW + LOCKBOLT_TIP_ROWS <= 8, error, "the telegraph rows leave the glyph"

region_lockbolt_c:
        .include "region-lockbolt-c.inc"
region_lockbolt_end:
.export region_lockbolt_asm, region_lockbolt_c, region_lockbolt_end
