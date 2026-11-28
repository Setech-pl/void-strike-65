.setcpu "6502"
.include "repair-dock-abi.inc"
.include "repair-dock-main.inc"
.segment "REPAIR_DOCK"

; Entered from checked L2 only after the four wire sectors pass their fold.
; The linked L2 image supplies the default operands again on every level load.
dock_install:
    jsr _dock_recipe
    tax
    beq @dock
    ldy recipe_destination-1,x ; compiler constrains the one-based slot to 1–3
    ldx #0
@copy:
    lda DOCK_RECIPE,x
    sta l2_recipes,y
    iny
    inx
    cpx #36
    bcc @copy
@dock:
    lda DOCK_DATA
    and #15
    beq @ready
    lda #<dock_enter
    sta l2_enter_call+1
    lda #>dock_enter
    sta l2_enter_call+2
    lda #<dock_leave
    sta L2_SPACE+1
    lda #>dock_leave
    sta L2_SPACE+2
    lda #<dock_row
    sta l2_draw_call+1
    lda #>dock_row
    sta l2_draw_call+2
    lda #<dock_boundary
    sta l2_dock_boundary+1
    lda #>dock_boundary
    sta l2_dock_boundary+2
    lda #$4C
    sta l2_dock_boundary
@ready:
    clc
    rts

recipe_destination: .byte 0,36,72

dock_enter:
    jsr _l2_c_enter
    jsr _dock_matches_sector
    sta dock_armed
    beq @done
    lda #>DOCK_CONTACT
    sta CAPITAL_VECTOR_HULL_CONTACT+2
@done:
    rts

dock_leave:
    lda #0
    sta dock_armed
    lda #>handle_player_hull_contact
    sta CAPITAL_VECTOR_HULL_CONTACT+2
    jmp l2_space

dock_armed: .byte 0

; VS65-148: dock_row's second lip probe (row - 1), kept in the pad before
; the pinned contact entry. Entered with carry set by a failed bay test.
dock_lip_below:
    lda corridor_phase
    sbc #1
    jmp dock_in_bay

    .res (DOCK_CONTACT-DOCK_INSTALL)-(*-dock_install),0
dock_contact:
    ; Hull, shells and ordinary fighter collisions have already had their
    ; normal damage opportunity when the C policy sees this sample.
    lda player_x
    pha
    jsr handle_player_hull_contact
    pla
    cmp player_x
    bne @invalid
    lda _dock_state
    cmp #2
    beq @done
    lda player_x
    cmp DOCK_DATA+4
    bcc @sample
    lda _dock_state
    beq @done
@sample:
    lda player_y
    jsr dock_screen_module
    bcs @invalid
    lda player_y
    clc
    adc #PLAYER_COLLISION_LAST_ROW
    jsr dock_screen_module
    bcs @invalid
    lda #1
    bne @publish
@invalid:
    lda #0
@publish:
    sta _dock_aligned
    jsr _dock_repair
    cmp #0
    beq @done
    jmp update_hud_status
@done:
    rts

dock_screen_module:
    sec
    sbc #BROADSIDE_SCREEN_TOP
    lsr
    lsr
    lsr
    jsr visible_hull_sector_row
    bcs dock_outside
    tya
    ; Fall through for the same 16-bit world/module projection as the painter.
dock_in_bay:
    cpx #4
    bcs dock_outside
    lsr
    lsr
    lsr
    ora module_hi,x
    cmp DOCK_DATA+1
    bcc dock_outside
    cmp DOCK_DATA+2
    rts
dock_outside:
    sec
    rts

module_hi: .byte 0,32,64,96

dock_row:
    jsr l2_original_row
    lda dock_armed
    beq @done
    lda corridor_phase
    ldx CORRIDOR_PHASE_HI
    jsr dock_in_bay
    bcc @bay
    ; VS65-148 (critic 147 F2): the hull row next to the bay (row + 1 or
    ; row - 1 inside it) is the mouth's lintel or sill. Its plain allied
    ; surface cells (codes 59-65) take the service-stripe glyph, so the
    ; lips and the back wall form one lit frame. Space, turret and effect
    ; cells stay as drawn; every repainted cell was already solid hull.
    ; Bays never start or end on a 256-row page (scripts/l2-islands.mjs),
    ; so neither probe crosses CORRIDOR_PHASE_HI.
    lda corridor_phase
    adc #0                      ; carry set by the failed bay test: row + 1
    jsr dock_in_bay
    bcc @lip
    jsr dock_lip_below
    bcs @done
@lip:
    ldy #8
@frame:
    lda (dst_ptr),y
    sec
    sbc #CAPITAL_HULL_GLYPH_BASE
    cmp #7
    bcs @next
    lda #CAPITAL_HULL_ALLIED_ENGINE_CODE
    sta (dst_ptr),y
@next:
    dey
    cpy #2
    bcs @frame
    rts
@bay:
    ldy #8
    lda #CH_SPACE
@cut:
    sta (dst_ptr),y
    dey
    cpy DOCK_DATA+3
    bcs @cut
    ; VS65-145 (play review 141 #1): the bay's back wall is the allied engine
    ; glyph - the hull's amber service stripe, static since its animation
    ; is never called - so the mouth reads as a lit bay, not as plain hull.
    lda #CAPITAL_HULL_ALLIED_ENGINE_CODE
    sta (dst_ptr),y
@done:
    rts

dock_boundary:
    lda dock_armed
    beq @base
    ; Y is the original allied source row. Keep it for the normal boundary.
    lda HULL_DRAW_ROW_LO
    ldx HULL_DRAW_ROW_HI
    jsr dock_in_bay
    bcs @base
    lda DOCK_DATA+3
    asl
    asl
    adc #PLAYER_X_MIN           ; carry cleared by the shift of a column < 9
    rts
@base:
    lda allied_collision_boundaries,y
    rts

.include "repair-dock-c.inc"
dock_end:
.export dock_install, dock_enter, dock_leave, dock_contact, dock_row, dock_boundary, dock_end, dock_armed
.assert dock_install = DOCK_INSTALL, lderror, "Repair dock install entry moved"
.assert dock_contact = DOCK_CONTACT, lderror, "Repair dock contact entry moved"
.assert <dock_contact = <handle_player_hull_contact, lderror, "Repair dock vector requires a shared low byte"
.assert dock_end-dock_install <= DOCK_BUDGET, error, "Repair dock exceeds the planned 471 bytes"
