.setcpu "6502"
.include "weapon-roles-abi.inc"
.include "weapon-roles-main.inc"
.include "director-abi.inc"
.include "l2-abi.inc"
.include "level-summary-abi.inc"
.include "weapon-roles-policy.inc"

.segment "WEAPON_ROLES"
roles_start:
.assert roles_start = WEAPON_ROLES_FIRE, lderror, "fighter extension moved"

; Y is the booster state of a non-Spread launch. Allocation overwrites the
; entire active byte, and every retire path clears it. The tag stays with
; this shot through booster replacement and expiry.
weapon_roles_fire:
    lda _weapon_roles_shot_by_booster,y
    jmp allocate_player_fighter_projectile_one
    .res WEAPON_ROLES_HEAVY_HIT-WEAPON_ROLES_FIRE-(*-roles_start),0

; X is the confirmed projectile, kept by the ordinary damage queue. Only
; armoured Raiders and Bombers match Rapid. Other sources call the queue
; directly and keep their own amount and source.
weapon_roles_heavy_hit:
    bmi @rapid
    lda #1
    bne @queue
@rapid:
    ldy ENEMY_ARCHETYPE
    lda HEAVY_ARMOURED
    beq :+
    ldy #2                      ; the armoured entry, also Bomber's shape ID
:
    lda _weapon_roles_rapid_damage,y
@queue:
    ldy #0                      ; DAMAGE_PLAYER_PROJECTILE
    jmp queue_enemy_damage
; Light smoothing R1, in the pad before the pinned Light hit: per pair, the
; address of its quad's first cell (indexed by 2 * pair).
light_quad_cells:
    .word CHARSET+LIGHT_QUAD_CODE_PAIR0*8, CHARSET+LIGHT_QUAD_CODE_PAIR1*8, CHARSET+LIGHT_QUAD_CODE_PAIR2*8
    .res WEAPON_ROLES_LIGHT_HIT-WEAPON_ROLES_FIRE-(*-roles_start),0

; Y is the confirmed Light slot. A contains only the Spread pattern bits.
; Leave one point for the ordinary hit routine, which owns the sole hit
; stat and all kill, score and feedback publication. During the boss the
; L2 guard is clear and its optional escort gets that original unit alone.
weapon_roles_light_hit:
    beq @ordinary
    lda L2_VALID
    beq @ordinary
    lda light_hp,y
    cmp #2
    bcc @ordinary
    sbc _weapon_roles_spread_light_bonus
    sta light_hp,y
@ordinary:
    lda #0
    sta FIGHTER_PROJECTILE_ACTIVE,x
    jmp stats_light_hit
; Light smoothing R1, in the pad before the pinned HUD entry: per quad cell,
; its last source line in the pair's 16 bytes - the upper cells take lines
; 0-3 of the pair's cell, the lower cells lines 4-7.
light_quad_source:
    .byte 3, 8+3, 7, 8+7
    .res WEAPON_ROLES_HUD_HIGH-WEAPON_ROLES_FIRE-(*-roles_start),0

; A holds the nonzero timer high byte. Both 450 and 300 belong to page 1.
weapon_roles_hud_high:
    cmp #1
    bne @done
    lda WEAPON_ROLES_TIMER_LO
    cmp #<(HUD_BOOSTER_FOUR_SEGMENT_MIN-1)
    beq @three
    cmp #<(HUD_BOOSTER_THREE_SEGMENT_MIN-1)
    bne @done
    jmp weapon_hud_two_segments
@three:
    jmp weapon_hud_three_segments
@done:
    rts
    .res WEAPON_ROLES_SHIELD_HUD-WEAPON_ROLES_FIRE-(*-roles_start),0
weapon_roles_shield_hud:
    lda WEAPON_ROLES_TIMER_HI
    bne @done
    jmp update_shield_booster_hud
@done:
    rts

; Light smoothing R1 (docs/plans/light-smoothing.md §5.1, owner decisions of
; 2026-11-19). A Light whose top is 4 lines into a ring row draws four cells
; from its pair's quad: the pair's 2x8 art shifted down 4 lines, in charset
; codes no screen showed before (owner D3). The quad's cells are upper-left,
; upper-right, lower-left, lower-right, so each row's two codes start on an
; even code, as a pair's do:
;   upper cell: lines 0-3 blank, lines 4-7 = the pair cell's lines 0-3
;   lower cell: lines 0-3 = the pair cell's lines 4-7, lines 4-7 blank
; It is shifted here from the glyphs the kernel installed, so it costs no
; level-image byte. light_update calls this once a frame BEFORE the frame's
; install, so nothing is shifted on an admission frame (plan §4.3): one cell a
; frame, four frames a quad, while the Light is still above the playfield;
; until then its pair draws on cell boundaries. The install clears the pair's
; quad and the idle flag. Every level load re-reads this record, so every quad
; starts over; a pair that holds no look yet is shifted too, harmlessly, as
; no slot draws it until its install starts it again.
LIGHT_QUAD_PAIR_GLYPHS = CHARSET+LIGHT_GLYPH_FIRST*8
; The render's straddle countdown is free while light_update runs: the
; render sets it before it reads it.
light_quad_line = light_straddle_left
    .res WEAPON_ROLES_LIGHT_QUAD-WEAPON_ROLES_FIRE-(*-roles_start),0
weapon_roles_light_quad:
    lda light_quad_idle
    bne @done
    ldx #((LIGHT_QUAD_PAIRS-1)*2)
@pair:
    lda light_quad,x
    bpl @cell                    ; not ready: this cell is the next to shift
    dex
    dex
    bpl @pair
    inc light_quad_idle          ; nothing to do until the next install
@done:
    rts
@cell:
    ; X = 2 * pair; A = the cells shifted so far, so this cell's index.
    tay
    txa
    pha
    tya
    asl
    asl
    asl                          ; C = 0
    adc light_quad_cells,x
    sta dst_ptr
    lda light_quad_cells+1,x
    adc #$00
    sta dst_ptr+1
    txa
    asl
    asl
    asl                          ; 16 * pair: the pair's 16 glyph bytes
    ora light_quad_source,y      ; this cell's last source line
    sta light_quad_line
    tax
    ldy #(8-1)
@line:
    tya
    eor light_quad_line          ; bit 2 differs: a line with data
    and #$04
    beq @blank
    lda LIGHT_QUAD_PAIR_GLYPHS,x
    dex
    .byte $2C                    ; BIT abs: skips the blank
@blank:
    lda #$00
    sta (dst_ptr),y
    dey
    bpl @line
    pla
    tax
    inc light_quad,x
    lda light_quad,x
    cmp #$04
    bne @done
    lda light_quad_code,x
    sta light_quad,x             ; ready: the render may straddle with it
    rts

; The state the kernel reads, indexed by the pair's code - LIGHT_SCREEN_CODE
; (0, 2, 4): bit 7 set is the ready quad's screen code; clear, the cells
; shifted so far. The odd bytes are the render's straddle countdown (owner D4)
; and the idle flag (0: look for work).
light_quad:            .byte 0
light_straddle_left:   .byte 0
                       .byte 0
light_quad_idle:       .byte 0
                       .byte 0
; Per pair (indexed as above), the quad's screen code, hostile bit set; the
; odd bytes are free.
light_quad_code:       .byte LIGHT_QUAD_CODE_PAIR0|$80, 0, LIGHT_QUAD_CODE_PAIR1|$80, 0, LIGHT_QUAD_CODE_PAIR2|$80
.assert light_quad = LIGHT_QUAD, lderror, "the Light quad state moved"
.assert light_straddle_left = LIGHT_STRADDLE_LEFT && light_quad_idle = LIGHT_QUAD_IDLE, lderror, "the Light quad bytes moved"
.export weapon_roles_shield_hud
.export weapon_roles_fire, weapon_roles_heavy_hit
.export weapon_roles_light_hit, weapon_roles_hud_high
.export weapon_roles_light_quad, light_quad
