.include "attract-abi.inc"
.include "attract-links.inc"
.include "attract-fold.inc"

.segment "ATTRACT_MENU"

; Repaint the checked menu that remained resident. This also works if the
; demo read failed because the drive no longer has our disk mounted.
attract_menu_return:
    ror a                       ; C=1 from either failed check: suppress this visit
attract_menu_resume:
    ; A=$00 waits for SPACE to be released. A=$80 suppresses this visit.
    ldx #$FF
    txs
    pha
    jsr enter_main_menu
    pla
    sta attract_menu_key
    jmp frontend_loop


; A fresh menu load restores the initial zero. Wait for release after the
; splash or a demo exit before accepting SPACE. Other pages ignore it.
attract_menu_poll:
    ldx game_state
    cpx #STATE_MAIN_MENU
    bne @stick
    bit attract_menu_key
    bmi @stick
    lda SKSTAT
    and #4
    beq @pressed
    sta attract_menu_key
    bne @stick
@pressed:
    lda KBCODE
    and #$3F
    cmp #ATTRACT_SPACE
    bne @stick
    lda attract_menu_key
    beq @stick

    jsr sector_reader_blank
    jsr music_stop
    jsr guard_reset
    sta sr_sector_hi
    lda #ATTRACT_SECTOR
    sta sr_sector_lo
    lda #ATTRACT_SECTORS
    sta sr_sectors_left
    lda #<ATTRACT_RUN
    sta sr_dst
    lda #>ATTRACT_RUN
    sta sr_dst+1
    jsr sector_reader_read_sectors
    bcs attract_menu_return
    lda #<ATTRACT_FOLD
    ldy #>ATTRACT_FOLD
    jsr guard_compare
    bcs attract_menu_return
    jmp ATTRACT_RUN
@stick:
    lda STICK0
    rts

attract_menu_key:
    .byte 0
.assert attract_menu_poll = ATTRACT_MENU, lderror, "Attract menu poll moved"
.assert attract_menu_return = ATTRACT_MENU_RETURN, lderror, "Attract menu return moved"
.assert attract_menu_resume = ATTRACT_MENU_RESUME, lderror, "Attract menu resume moved"
.assert * - attract_menu_return <= ATTRACT_MENU_BUDGET, error, "Attract menu tail overflow"
.export attract_menu_return, attract_menu_key
