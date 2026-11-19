; Cold transition only, in the old C-phase body's pinned padding.
; The display/interrupt publication is stopped before changing any hook.
; No interrupt, audio or shared-spawn path calls L2. Capital admission has
; already consumed BOSS_DUE in fighter state; boss install replaces its vectors.
.export l2_disarm, l2_cached_rate, l2_valid, l2_load_guard
l2_disarm:
    jsr $A03D                       ; sector_reader_blank, cross-link checked
l2_invalidate:
    lda #<$3114                     ; integration_update_enemy
    sta $5EF0                       ; profile_after_player + 1 (JSR operand)
    lda #>$3114
    sta $5EF1
    lda #0
    sta $86B4                       ; resident cached scroll numerator
    jmp l2_drop_dock
    .byte 0                         ; retain the checked reader's guard pin
.assert l2_disarm = $8656, lderror, "L2 disarm pin moved"
l2_load_guard:
    cpx #11                         ; OVERLAY_L2, cross-link checked
    bne @read
    jsr l2_invalidate               ; preserves X and the summary display
@read:
    cpx #14                        ; displaced directory bound, cross-link checked
    bcs @bad
    jmp $A124                      ; sector_reader_read_run_inline, checked
@bad:
    jmp $A21E                      ; sector_reader_report_bad_image, checked
.assert l2_load_guard = $866C, lderror, "L2 load guard pin moved"
; A5: cold dispatch uses existing pinned padding, leaving the transported
; LIFE extent unchanged. No frame caller. Builder checks all cross-link pins.
l2_checksum_dispatch:
    lda $39D7                       ; guard_entry
    cmp #11
    bcc @inline
    bne @content
    jmp $A5E6                       ; reader owns the expected L2 fold
@inline:
    jmp $3996                       ; guard_check_inline
@content:
    cmp #13
    beq @campaign
    jmp $1E03                       ; l2_content_fold, checked L2 installed
@campaign:
    jmp $A5ED                       ; reader owns the expected campaign fold
.assert l2_checksum_dispatch = $867D, lderror, "Cold checksum dispatch moved"
.export l2_checksum_dispatch
.export campaign_load_guard
campaign_load_guard:
    jsr $A006                       ; X = summary, still in the reader
    bcs @failed
    ldx #13                         ; OVERLAY_CAMPAIGN
    jmp $A006
@failed:
    rts
.assert campaign_load_guard = $8696, lderror, "Campaign load guard moved"
; Both the ordinary vector and boss vectors use other pages. Keep A=0 for
; the boss entry and preserve X for the checked reader's directory selector.
l2_drop_dock:
    sta $86B3                       ; invalid until the checked run's INIT
    lda $3663                       ; CAPITAL_VECTOR_HULL_CONTACT + 2
    cmp #$52                        ; DOCK_CONTACT page
    bne :+
    lda #$75                        ; handle_player_hull_contact page
    sta $3663
:
    lda #0
    rts
.export l2_drop_dock
    .res 96-(*-l2_pin_start),0
l2_valid: .byte 0
.assert l2_valid = $86B3, lderror, "L2 validity pin moved"
l2_cached_rate: .byte 0
.assert l2_cached_rate = $86B4, lderror, "L2 resident rate pin moved"
