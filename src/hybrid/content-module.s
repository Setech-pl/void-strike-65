; Checked home shares the Director link for scalar C references. Only this
; header/data/code are emitted to the separate level-start content image.
.segment "CONTENT_HEADER"
content_tick: rts
.import __CONTENT_HEADER_SIZE__, __CONTENT_CODE_SIZE__, __CONTENT_DATA_SIZE__
content_end = $1180 + __CONTENT_HEADER_SIZE__ + __CONTENT_CODE_SIZE__ + __CONTENT_DATA_SIZE__
.export content_tick, content_end
.assert content_tick = $1180, lderror, "Content entry moved"
.assert content_end <= $1900, lderror, "Content home overflow"
.import _cc2_enter, _cc2_advance, _cc2_request, _cc2_world_row_tick, _cc2_heavy_tick
.segment "DIRECTOR_C_CODE"
; These resident guards replace policy bodies moved out of this segment.
; No content byte is read on an invalid entry. Preserve original fallback for
; the shared Bomber entry; other retired policy entries return without work.
cc2_valid:
    lda $86B3
    beq @no
    lda $9A
    cmp #6
    bne @no
    sec
    rts
@no: clc
    rts
.macro cc2_void name, target
name:
    jsr cc2_valid
    bcc :+
    jmp target
:   rts
.endmacro
cc2_void _asm_cc2_enter, _cc2_enter
_asm_cc2_advance:
    jsr cc2_valid
    bcc :+
attract_advance_jump = *
    jmp _cc2_advance
:   rts
.export attract_advance_jump
; Amendment 6: inline the same guard on the row hot path. Saves the
; shared guard's JSR/RTS and carry result (16 CPU cycles on valid rows),
; at a cost of six resident bytes.
_director_c_world_row_tick:
    lda $86B3
    beq :+
    lda $9A
    cmp #6
    bne :+
    jmp _cc2_world_row_tick
:   rts
_asm_cc2_request:
    jsr cc2_valid
    bcc :+
    jmp _cc2_request
:   lda #0
    ldx #0
    rts
_enemy_c_heavy_tick:
    jsr cc2_valid
    bcc :+
    jmp _cc2_heavy_tick
:   jmp _enemy_c_heavy_tick_original
.export _asm_cc2_enter, _asm_cc2_advance, _asm_cc2_request
.export _director_c_world_row_tick, _enemy_c_heavy_tick

; H13 tables are transported only in the checked fighter/capital home.
.include "heavy-damage.inc"

; M3 policy/state is phase-exclusive. These entries remain safe when boss,
; menu or death owns $1180: guard BEFORE any instruction/table/state read.
.import _m3_reset, _m3_wave_arm, _m3_admit, _m3_escort, _m3_path_tick
.import _level_paths
.assert _level_paths = LEVEL_PAYLOAD_APPEARANCE + $30, lderror, "M3 path payload moved"
.segment "HYBRID_ASM_HEAVY_WINDOW"
cc2_void _asm_m3_reset, _m3_reset
.import _heavy_archetype_offset, _light_wave_archetype
_asm_m3_wave_arm:
    ; Replace the old 6-B C publication with a 3-B call, keeping the shared
    ; 180-B wave-arm entry fixed, including when boss owns the content home.
    lda _heavy_archetype_offset
    sta _light_wave_archetype
    jsr cc2_valid
    bcc :+
region_site_wave_arm = * + 1    ; VS65-166: a region run's INSTALL patches this operand
    jmp _m3_wave_arm
:   rts
cc2_void _asm_m3_admit, _m3_admit
cc2_void _asm_m3_escort, _m3_escort
_asm_m3_tick:
    jsr cc2_valid
    bcc :+
region_site_tick = * + 1        ; VS65-166: a region run's INSTALL patches this operand
    jmp _m3_path_tick
:   lda #$FF
    ldx #0
    rts
.export _asm_m3_reset, _asm_m3_wave_arm, _asm_m3_admit, _asm_m3_escort, _asm_m3_tick
.export region_site_wave_arm, region_site_tick

; Existing checked L2/content validity and gameplay guard precedes every
; access. Fighter-only; invalid returns0 for ordinary fire, never L2 data.
.import _m3_prepare_volley, _m3_pulse_frame
.assert _m3_prepare_volley = $1E0A, lderror, "M3 L2 entry moved"
_asm_m3_volley:
    jsr cc2_valid
    bcc @invalid
    lda $4EA5
    cmp #7
    bne @invalid
    lda $86
    and #63
    bne @valid
    lda _m3_pulse_frame
    cmp $86
    beq @valid
    jsr _m3_prepare_volley
@valid:
    lda #1
    ldx #0
    rts
@invalid:
    lda #0
    tax
    rts
.export _asm_m3_volley

; Admission-only HP policy is fighter-only, including Light Heavy escorts.
; Boss escorts retain archetype HP without reading either checked home.
.import _m3_skin_admit
_asm_m3_skin:
    jsr cc2_valid
    bcc :+
    lda $4EA5
    cmp #7
    bne :+
    jmp _m3_skin_admit
:   rts
.export _asm_m3_skin
