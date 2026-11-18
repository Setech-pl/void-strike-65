.include "campaign-abi.inc"
.include "campaign-main-abi.inc"
.include "level-summary-abi.inc"
.include "campaign-layout.inc"

.export campaign_death, campaign_init_screen, campaign_start, campaign_end
.export campaign_minigame, campaign_final_records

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

campaign_start:
        ldx _campaign_next
        bne @continue
        stx _campaign_score_lo
        stx _campaign_score_hi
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
        beq @return
        bpl @advance
        inc _campaign_next             ; $FF final result -> 0 for New Game
@return:
        rts
@advance:
        jsr _campaign_capture
        ldx #$FF
        txs
        jmp CAMPAIGN_START_READER
campaign_minigame:
        rts

campaign_final_records:
        .byte <(SUMMARY_PROMPT_ROW + 13), >(SUMMARY_PROMPT_ROW + 13)
        .byte "VICTORY  FIRE", 0, $FF

.assert campaign_death = CAMPAIGN_DEATH, lderror, "Campaign death hook moved"
.assert campaign_init_screen = CAMPAIGN_INIT_SCREEN, lderror, "Campaign init hook moved"

.include "campaign-policy.inc"
