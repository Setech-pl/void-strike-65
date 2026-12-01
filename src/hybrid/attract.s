.include "attract-abi.inc"
.include "attract-links.inc"

.segment "ATTRACT"

attract_start:
    ldx #state_count-1
    ldy #0
@save:
    lda state_locations,y
    sta src_ptr
    lda state_locations+1,y
    sta src_ptr+1
    sty attract_state_index
    ldy #0
    lda (src_ptr),y
    sta attract_saved_state,x
    ldy attract_state_index
    iny
    iny
    dex
    bpl @save

    ; L2 init caches the scroll rate from this option, before gameplay.
    lda #DIFFICULTY_MEDIUM
    sta DIFFICULTY_SETTING

    ; Allow the launch key to remain held until its first release. A different
    ; key, console button, joystick direction or FIRE is immediately live.
    jsr attract_live_input
    bne attract_cancel
    ldx #0
    jsr attract_patch_serial
    jsr attract_load_game
    php
    ldx #2
    jsr attract_patch_serial
    plp
    bcs attract_cancel_failed
    jsr attract_live_input
    ora attract_interrupted
    bne attract_cancel

    ldx #0
    jsr attract_patch_game
    jmp start_gameplay

attract_cancel:
    clc
attract_cancel_failed:
    php
    jsr L2_DISARM
    jmp attract_restore_state

; Reuse the checked START GAME components with DMA and sound off. A cold
; summary install publishes the same flag as START GAME. Warm entry preserves
; its RAM and restores the boss's external operands before restoring slot A.
attract_load_game:
    lda sr_summary_resident
    bne @restore
    ldx #8                      ; OVERLAY_SUMMARY_CODE
    jsr CAMPAIGN_LOAD_GUARD
    bcs @done
    inc sr_summary_resident
@restore:
    lda attract_interrupted
    bne @interrupted
    lda sr_slot_a_overlaid
    beq @level
    jsr summary_boss_restore
    jsr sector_reader_restore_if_overlaid
    bcs @done
@level:
    lda attract_interrupted
    bne @interrupted
    jsr guard_reset
    sta LEVEL_BUFFER            ; force a fresh checked level 1 for playback
    lda #1
    jsr sector_reader_load
    bcs @bad_level
    lda #<ATTRACT_LEVEL_FOLD
    ldy #>ATTRACT_LEVEL_FOLD
    jsr guard_compare
    bcs @bad_level
    lda attract_interrupted
    bne @interrupted
    ldx #11                     ; OVERLAY_L2
    jsr sector_reader_read_run
    bcs @done
    ; The demo exits from SPACE. Keep the checked descriptor for a real
    ; START GAME, with the optional capital run skipped during this install.
    lda DOCK_DATA
    pha
    lda #0
    sta DOCK_DATA
    jsr $1900                   ; standard checked content and roles install
    pla
    sta DOCK_DATA
    rts
@bad_level:
    lda #0
    sta LEVEL_BUFFER
    sec
@done:
    rts
@interrupted:
    clc
    rts

attract_serial_tick:
    jsr attract_live_input
    beq :+
    sta attract_interrupted
:
    jmp sector_reader_frame_tick

; Returns Z=1 for neutral live controls. Stays neutral while the entry SPACE
; is down, until a scan with the keyboard released. Keeps X and Y for SIO.
attract_live_input:
    lda STICK0
    and #$0F
    cmp #$0F
    bne @active
    lda TRIG0
    beq @active
    lda CONSOL
    and #7
    cmp #7
    bne @active
    lda SKSTAT
    and #4
    beq @key
    sta attract_key_released
    lda #0
    rts
@key:
    lda KBCODE
    and #$3F
    cmp #ATTRACT_SPACE
    bne @active
    lda attract_key_released
    rts
@active:
    lda #1
    rts

attract_init_screen:
    jsr init_screen              ; skip campaign carry and ID publication
    ldx #3
@label:
    lda attract_label,x
    sta SCREEN+22,x
    dex
    bpl @label
    rts

; Runs just after the PAL token, before the ordinary OPTION branch. Input
; values feed the existing movement and two FIRE reads via patched operands.
attract_frame:
    jsr attract_live_input
    bne attract_exit
    lda PLAYER_LIFECYCLE
    and #1                      ; DYING and GAME OVER
    bne attract_exit
    lda attract_deadline
    bne :+
    dec attract_deadline+1
    bmi attract_exit
:
    dec attract_deadline
    lda attract_delay
    bne @apply
    ldx attract_cursor
    cpx #(attract_stream_end-attract_stream-1)
    bcs attract_exit
    lda attract_stream,x
    beq attract_exit
    sta attract_delay
    lda attract_stream+1,x
    and #$0F
    sta attract_stick
    lda attract_stream+1,x
    and #$10                    ; zero means held, just like TRIG0
    sta attract_fire
    inx
    inx
    stx attract_cursor
@apply:
    dec attract_delay
    jmp begin_fighter_projectile_frame

; The death call and the Director's sector-advance jump use this same exit.
; Drop all return addresses before releasing the shared backing and repaint
; the checked menu through the existing frontend renderer.
attract_exit:
    ldx #$FF
    txs
    jsr L2_DISARM
    ldx #2
    jsr attract_patch_game
    clc
    php
attract_restore_state:
    ldx #state_count-1
    ldy #0
@restore:
    lda state_locations,y
    sta src_ptr
    lda state_locations+1,y
    sta src_ptr+1
    sty attract_state_index
    ldy #0
    lda attract_saved_state,x
    sta (src_ptr),y
    ldy attract_state_index
    iny
    iny
    dex
    bpl @restore
    lda #STATE_MAIN_MENU
    sta game_state
    plp
    lda #0
    ror a                       ; checked failure carry becomes suppress bit
    jmp ATTRACT_MENU_RESUME

; The four-byte tables give the demo then original operands. Both passes run
; with the display blanked. The group boundaries keep SIO usable on exit.
.macro patch_group name, locations, values, end
name:
    ldy #end-locations-2
@next:
    lda locations,y
    sta src_ptr
    lda locations+1,y
    sta src_ptr+1
    sty attract_patch_index
    tya
    asl
    stx attract_patch_mode
    clc
    adc attract_patch_mode
    tay
    lda values,y
    pha
    lda values+1,y
    ldy #1
    sta (src_ptr),y
    pla
    dey
    sta (src_ptr),y
    ldy attract_patch_index
    dey
    dey
    bpl @next
    rts
.endmacro

patch_group attract_patch_game, game_locations, game_values, game_locations_end
patch_group attract_patch_serial, serial_locations, serial_values, serial_locations_end

game_locations:
    .word attract_begin_frame_call+1, attract_init_call+1, read_input+1
    .word attract_fire_gate_read+1, attract_weapon_fire_read+1, attract_death_call+1
    .word main_loop_option_poll+3
    .word attract_advance_jump+1
game_locations_end:
game_values:
    .word attract_frame, begin_fighter_projectile_frame
    .word attract_init_screen, CAMPAIGN_INIT_SCREEN
    .word attract_stick, STICK0
    .word attract_fire, TRIG0
    .word attract_fire, TRIG0
    .word attract_exit, CAMPAIGN_DEATH
    .word attract_option_neutral, CONSOL
    .word attract_exit, _cc2_advance
serial_locations:
    .word attract_sio_tick_first+1, attract_sio_tick_poll+1
serial_locations_end:
serial_values:
    .word attract_serial_tick, sector_reader_frame_tick
    .word attract_serial_tick, sector_reader_frame_tick

; Snapshot only shared session values written by this run. The checked
; campaign, ranking and options writers remain outside the playback path.
state_locations:
    .word DIFFICULTY_SETTING, score_bcd_lo, score_bcd_hi, score_bcd_top, PLAYER_LIVES, BROAD_PLAYER_HEALTH
    .word BOOST_STATE, BOOST_TIMER_LO, BOOST_TIMER_HI
    .word rng_state, STAR_RNG_STATE, ENTITY_RNG_STATE, $80FB ; Director RNG
state_count = (*-state_locations)/2
attract_saved_state: .res state_count, 0
attract_state_index: .byte 0
attract_patch_index: .byte 0
attract_patch_mode: .byte 0
attract_interrupted: .byte 0
attract_key_released: .byte 0
attract_delay: .byte 0
attract_cursor: .byte 0
attract_stick: .byte $0F
attract_fire: .byte $10
attract_option_neutral: .byte 4
attract_deadline: .word 600
attract_label: .byte 'D'-32, 'E'-32, 'M'-32, 'O'-32

; Duration and active-low PIA directions / trigger. Start released, then
; sweep across the first formation with controlled bursts.
attract_stream:
    .byte 24, $1F, 12, $1B, 62, $0F, 20, $07, 62, $0F
    .byte 14, $1E, 17, $0B, 62, $0F, 16, $1D, 14, $07
    .byte 70, $0F, 19, $1B, 48, $0F, 32, $1F, 0
attract_stream_end:
.assert (attract_stream_end-attract_stream) <= 255, error, "Attract stream index overflows"
.assert attract_start = ATTRACT_RUN, lderror, "Attract run moved"
.assert * - attract_start <= ATTRACT_BUDGET, error, "Attract module exceeds plan"
.export attract_start, attract_frame, attract_exit, attract_stream, attract_stream_end
.export attract_deadline, attract_delay, attract_cursor, attract_stick, attract_fire
