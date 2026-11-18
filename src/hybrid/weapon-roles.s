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

.export weapon_roles_shield_hud
.export weapon_roles_fire, weapon_roles_heavy_hit
.export weapon_roles_light_hit, weapon_roles_hud_high
