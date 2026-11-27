.include "campaign-abi.inc"
.include "campaign-main-abi.inc"
.include "level-summary-abi.inc"
.include "campaign-layout.inc"

.export campaign_death, campaign_init_screen, campaign_start, campaign_end
.export campaign_minigame, campaign_final_records
.export campaign_rank_entry, campaign_game_over_input, campaign_finale
.export _campaign_cursor, _campaign_cell

TRIG0 = $D010
TOP_COUNT = 10
NAME_CELLS = 3
NAME_OPENING = NAME_CELLS + 1           ; placed; the table opens on FIRE
CH_FRONT_A = 11
STATE_GAME_OVER = 7

.segment "CAMPAIGN_ABI"
campaign_death:
        dec PLAYER_LIVES
        inc _campaign_deaths
        rts

campaign_init_screen:
        jsr init_screen
        jsr _campaign_install
        lda BOOST_STATE
        beq @done
        jsr restore_weapon_booster_hud  ; copy precisely the carried meter cells
        ldx #HUD_BOOSTER_CELLS - 1
        lda #0                         ; the new fighter HUD's inactive BOOST cells
@clear_backing:
        sta HUD_BOOSTER_BACKING,x
        dex
        bpl @clear_backing
        lda BOOST_STATE
        cmp #SHIELD_STATE
        bne @done
        jmp update_shield_player_fighter_colors
@done:
        rts

; M4-B initials. Main's insert_top_score lands here at a last death and at a
; terminal result, once per run. From the bottom, each record the score beats
; moves down one, letters with it (the tenth falls off); equal scores keep
; arrival order and zero beats nothing. A placed score starts as "A" plus two
; blank cells, edited in place on the TOP SCORES screen.
campaign_rank_entry:
        ldx #TOP_COUNT
@up:
        ; Binary borrow compares all three packed BCD bytes in score order.
        lda TOP_SCORE_TABLE_LO - 1,x
        cmp score_bcd_lo
        lda TOP_SCORE_TABLE_HI - 1,x
        sbc score_bcd_hi
        lda TOP_SCORE_TABLE_TOP - 1,x
        sbc score_bcd_top
        bcs @stop
        cpx #TOP_COUNT
        beq @next
        jsr shift_top_score
        lda CAMPAIGN_NAMES - 1,x
        sta CAMPAIGN_NAMES,x
        lda CAMPAIGN_NAMES + TOP_COUNT - 1,x
        sta CAMPAIGN_NAMES + TOP_COUNT,x
        lda CAMPAIGN_NAMES + 2 * TOP_COUNT - 1,x
        sta CAMPAIGN_NAMES + 2 * TOP_COUNT,x
@next:
        dex
        bne @up
@stop:
        lda #NAME_CELLS                ; unranked: nothing to name
        cpx #TOP_COUNT
        beq @open
        stx _campaign_cell
        lda score_bcd_lo
        sta TOP_SCORE_TABLE_LO,x
        lda score_bcd_hi
        sta TOP_SCORE_TABLE_HI,x
        lda score_bcd_top
        sta TOP_SCORE_TABLE_TOP,x
        lda #CH_FRONT_A
        sta CAMPAIGN_NAMES,x
        lda #0
        sta CAMPAIGN_NAMES + TOP_COUNT,x
        sta CAMPAIGN_NAMES + 2 * TOP_COUNT,x
        lda #NAME_OPENING
@open:
        sta _campaign_cursor
        rts
        .res CAMPAIGN_GAME_OVER_INPUT - CAMPAIGN_RANK_ENTRY - (* - campaign_rank_entry), $EA

; GAME OVER input, one call per armed frontend event (a full release first).
; FIRE on GAME OVER opens a placed score's name; UP/DOWN step its open letter
; A-Z with wrap and FIRE confirms it; after the third, FIRE leaves as before.
campaign_game_over_input:
        ldx _campaign_cursor
        cpx #NAME_CELLS
        bcc @edit
        bne @opening
        jmp handle_top_scores_input    ; named or unranked: FIRE to the menu
@edit:
        ldy _campaign_cell
        lda TRIG0
        bne @letter
        inx                            ; FIRE confirms this letter
        stx _campaign_cursor
        cpx #NAME_CELLS
        beq @redraw
        tya
        adc #TOP_COUNT                 ; C=0: the next letter's column
        sta _campaign_cell
        tay
        lda #CH_FRONT_A
        bne @store
@letter:
        lda CAMPAIGN_NAMES,y
        lsr stick_value                ; bit 0 low: UP
        bcs @down
        adc #1
        cmp #CH_FRONT_A + 26
        bcc @store
        lda #CH_FRONT_A
        bcs @store
@down:
        lsr stick_value                ; bit 1 low: DOWN
        bcs @store
        sbc #0
        cmp #CH_FRONT_A
        bcs @store
        lda #CH_FRONT_A + 25
@store:
        sta CAMPAIGN_NAMES,y
@redraw:
        jsr wait_frame_start           ; rows redraw above the beam
        jmp draw_top_score_rows
@opening:
        lda TRIG0
        bne @done
        lda #0
        sta _campaign_cursor
        jsr enter_top_scores           ; the real screen: rank, score, letters
        lda #STATE_GAME_OVER           ; its input stays here
        sta game_state
@done:
        rts

campaign_start:
        ldx _campaign_next
        bne @continue
        stx _campaign_score_lo
        stx _campaign_score_hi
        stx _campaign_score_top
        beq @start
@continue:
        txa
        cmp #1 + LEVELS_PER_REGION
        beq @minigame
        cmp #1 + 2 * LEVELS_PER_REGION
        beq @minigame
        cmp #1 + 3 * LEVELS_PER_REGION
        bne @start
@minigame:
        jsr campaign_minigame           ; reader already silenced audio and PMG
@start:
        jmp SUMMARY_START_GAME

campaign_end:
        jsr backup_weapon_booster_hud
        jsr _campaign_classify
        jsr SUMMARY_LEVEL_END
        lda _campaign_next
        beq campaign_finale            ; a debug route's terminal result
        bpl @advance
        inc _campaign_next             ; $FF final result -> 0 for New Game
        beq campaign_finale
@advance:
        jsr _campaign_capture
        ldx #$FF
        txs
        jmp CAMPAIGN_START_READER
campaign_minigame:
        rts

; A terminal result ranks once. A placed score goes to GAME OVER, which
; reloads the frontend data TOP SCORES needs, and names itself on its FIRE,
; as a last death does; an unranked one returns to the menu as before.
campaign_finale:
        jsr insert_top_score
        lda _campaign_cursor
        cmp #NAME_CELLS
        beq @menu
        jsr clear_pmg                  ; as the last death's path does
        jsr enter_game_over
        jmp frontend_loop
@menu:
        jmp quit_gameplay_to_menu

; VS65-123: no longer drawn - the finale's prompt (VICTORY - PRESS FIRE, 20
; glyphs) travels in the summary's art run (SUMMARY_ART_FINALE), as this
; module has one free byte. Kept so the module's state does not move.
campaign_final_records:
        .byte <(SUMMARY_PROMPT_ROW + 13), >(SUMMARY_PROMPT_ROW + 13)
        .byte "VICTORY  FIRE", 0, $FF

.assert campaign_death = CAMPAIGN_DEATH, lderror, "Campaign death hook moved"
.assert campaign_init_screen = CAMPAIGN_INIT_SCREEN, lderror, "Campaign init hook moved"
.assert campaign_rank_entry = CAMPAIGN_RANK_ENTRY, lderror, "Campaign rank entry moved"
.assert campaign_game_over_input = CAMPAIGN_GAME_OVER_INPUT, lderror, "Campaign GAME OVER input moved"

.segment "CAMPAIGN_STATE"
_campaign_cursor: .res 1                ; letters confirmed; 3 none/done, 4 opening
_campaign_cell: .res 1                  ; the open letter's index in CAMPAIGN_NAMES

.segment "CAMPAIGN_NAMES"
campaign_names: .res 3 * TOP_COUNT      ; columns: first, second, third letter
.assert campaign_names = CAMPAIGN_NAMES, lderror, "Campaign letter table moved"

.include "campaign-policy.inc"
