.setcpu "6502"
.include "asteroid-bonus-abi.inc"
.include "asteroid-bonus-main.inc"
.include "asteroid-bonus-data.inc"
.include "director-abi.inc"
.include "level-def.inc"
.include "life-capsule-layout.inc"

.segment "ASTEROID_BONUS"
asteroid_bonus_enter:   jmp enter
asteroid_bonus_row:     jmp tick
asteroid_bonus_collect:
    jsr weapon_pickup_release
    lda #$25
    jmp add_score_bcd_low

_bonus_active:         .byte 0
_bonus_cursor:         .byte 0
_bonus_world_module:   .byte 0

; A is the ordinary pickup colour. X is the capsule type. Death colour has
; already taken priority at the caller, before reaching this dispatch.
asteroid_bonus_colour:
    cpx #3
    bcc @publish
    beq @life
    lda #$1C                    ; VS65-51: the score diamond wears the pickup gold (was rust $28)
    bne @publish
@life:
    lda #$4C                    ; VS65-145: magenta, off every shot, capsule and level hue (was mint $AC)
@publish:
    sta $D015
    rts

; Called on checked level and sector entry. Death and pause leave the cursor
; alone. Clear the old capsule before ordinary LIFE admission can use P3.
enter:
    ldy _life_sector
    lda LEVEL_CORE_SECTOR_KIND_ADDRESS,y
    and #ASTEROID_BONUS_SUBTYPE
    sta _bonus_active
    lda #0
    sta _bonus_cursor
    ldx pickup_type
    bpl @life
    sta pickup_type
    jsr weapon_pickup_release
@life:
    jmp LIFE_CAPSULE_ENTER

tick:
    lda _sector_row_hi
    asl a
    asl a
    asl a
    asl a
    asl a
    sta _bonus_world_module
    lda _sector_row_lo
    lsr a
    lsr a
    lsr a
    ora _bonus_world_module
    sta _bonus_world_module
    jsr _bonus_c_due
    beq @done
    ; The policy has consumed this opportunity. P3 may still hold a capsule
    ; from the preceding SPACE sector, including the LIFE fallback.
    lda pickup_state
    bne @done
    ldx _bonus_cursor
    lda _bonus_records-2,x
    sta pickup_x
    lda _bonus_records-1,x
    sta pickup_type
    jsr integration_pickup_reveal_body
    ; Immediate publication and a shorter, bounded travel path.
    lda #ASTEROID_PICKUP_TOP
    sta pickup_y
@done:
    rts

.include "asteroid-bonus-policy.inc"

.export asteroid_bonus_enter, asteroid_bonus_row, asteroid_bonus_collect, asteroid_bonus_colour
.export _bonus_active, _bonus_cursor, _bonus_world_module
.assert asteroid_bonus_enter = ASTEROID_BONUS_ENTER, lderror, "bonus entry moved"
.assert asteroid_bonus_row = ASTEROID_BONUS_ROW, lderror, "bonus row entry moved"
.assert asteroid_bonus_collect = ASTEROID_BONUS_COLLECT, lderror, "bonus collect entry moved"
.assert asteroid_bonus_colour = ASTEROID_BONUS_COLOUR, lderror, "bonus colour entry moved"
.assert _bonus_active = ASTEROID_BONUS_ACTIVE, lderror, "bonus gate moved"
