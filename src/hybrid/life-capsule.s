; M6 stage 2's LIFE veneers. VS65-33 (owner decision 2026-11-20): they left
; the Light composite's boot record for the level image, so the kernel has room
; for the column rule and the record gets its eighth sector back. Every level
; image carries the same bytes in two holes its own layout leaves. The image is
; a checked run read at START GAME and at every level change (the boss entry
; clears its magic, so a level after a boss is always read again); the fold is
; taken as the sectors land, so the two state bytes may change in place.
;   LIFE_LEVEL_A, $A817-$A87F: behind the boss theme's 256-B copy over the
;     music data ($A717-$A816). No boss run lands here, so it holds what boss
;     play calls too: the colour hook (every frame), collect, the ordinary
;     rotation the boss install selects, and the kernel's light_hit_landed.
;   LIFE_LEVEL_B, $A998-$A9FF: behind the hull block. Every boss's band A run
;     ($A880-$A9FF) lands over it, so it holds only what fighter play calls:
;     the C-policy pick (the boss install patches the spawn's JMP past it) and
;     the sector-entry hook (enter_sector never runs after the boss entry).
.include "life-capsule-layout.inc"
.include "asteroid-bonus-abi.inc"
_life_c_pick = LIFE_C_PICK
_life_c_collect = LIFE_C_COLLECT
_life_c_enter = LIFE_C_ENTER
.segment "LIFE_LEVEL_A"
life_capsule_start:
_life_spawned: .byte 0
_life_forced: .byte 0

_life_lives = PLAYER_LIFECYCLE+1
_life_sector = $80F6
_life_kind = LEVEL_CORE_SECTOR_KIND_ADDRESS
_life_rng = DIRECTOR_RNG_ADVANCE
.export _life_spawned, _life_forced, _life_lives, _life_sector, _life_kind, _life_rng

; Replaces the existing immediate COLPM3 publication byte-neutrally. The
; death colour immediate is patched by the existing explosion publisher.
life_colour:
    lda #PICKUP_BOOST_COLOUR
life_colour_operand = *-1
    ldx FIGHTER_EXPLOSION_TIMER+FIGHTER_EXPLOSION_PLAYER_FIGHTER_SLOT
    bne @publish
    ldx ENTITY_TYPE+WEAPON_PICKUP_SLOT
    jmp ASTEROID_BONUS_COLOUR
@publish:
    sta $D015
    rts
; The entry the reader's fighter-frame hook calls; the name predates the
; move, when it was a JMP in the LIFE vector table.
life_colour_vector = life_colour

life_collect:
    lda ENTITY_TYPE+WEAPON_PICKUP_SLOT
    cmp #WEAPON_PICKUP_TYPE_LIFE
    beq @life
    jsr weapon_pickup_release_active_mask
    jmp weapon_pickup_collect_booster
@life:
    jsr _life_c_collect
    beq :+
    jsr update_hud_status
:
    jsr weapon_pickup_release
    jsr play_hit_sound
    ; The existing effect renderer assumes all four fragments are allocated
    ; together. Reuse that whole pool only when empty; do not make a partial
    ; allocation or erase somebody else's effects.
    lda EFFECT_ACTIVE_MASK
    bne @done
    lda ENTITY_X+WEAPON_PICKUP_SLOT
    ldy ENTITY_Y+WEAPON_PICKUP_SLOT
    jsr spawn_breakup_effects_at
    lda #EFFECT_GROWTH_GLYPH_BASE
    sta EFFECT_RENDER_ID
@done:
    rts

life_pick_ordinary:
    lda ENTITY_TYPE+WEAPON_PICKUP_NEXT_TYPE_SLOT
    sta ENTITY_TYPE+WEAPON_PICKUP_SLOT
    inc ENTITY_TYPE+WEAPON_PICKUP_NEXT_TYPE_SLOT
    lda ENTITY_TYPE+WEAPON_PICKUP_NEXT_TYPE_SLOT
    cmp #WEAPON_PICKUP_TYPE_COUNT
    bcc @done
    lda #WEAPON_PICKUP_TYPE_RAPID
    sta ENTITY_TYPE+WEAPON_PICKUP_NEXT_TYPE_SLOT
@done:
    rts

.segment "LIFE_LEVEL_B"
; A is zero at the original spawn's type-pick site. Keep the existing rotation
; only for ordinary boosters. A LIFE never consumes its next booster.
life_pick:
    sta _life_forced
    jsr _life_c_pick
    bne :+
    jmp life_pick_ordinary
:
    sta ENTITY_TYPE+WEAPON_PICKUP_SLOT
    rts

life_enter:
    jsr _life_c_enter
    beq @done
    ; The C decision has set the once-per-level latch. Preserve the ordinary
    ; rotation across the shared spawn, then replace its selected type.
    lda ENTITY_TYPE+WEAPON_PICKUP_NEXT_TYPE_SLOT
    pha
    jsr weapon_pickup_release
    lda #124
    jsr weapon_pickup_spawn_capsule_at
    pla
    sta ENTITY_TYPE+WEAPON_PICKUP_NEXT_TYPE_SLOT
    lda #WEAPON_PICKUP_TYPE_LIFE
    sta ENTITY_TYPE+WEAPON_PICKUP_SLOT
    jmp integration_pickup_reveal_body
@done:
    rts
life_level_b_end:

; The links that call in (main, the Director, the window, the reader, the
; asteroid bonus) know these by life-capsule-layout.inc; each is checked here.
.assert life_capsule_start = LIFE_CAPSULE_BASE, lderror, "LIFE does not start at its level-image pin"
.assert _life_spawned = LIFE_CAPSULE_SPAWNED, lderror, "LIFE spawned-state ABI moved"
.assert _life_forced = LIFE_CAPSULE_FORCED, lderror, "LIFE forced-state ABI moved"
.assert life_colour = LIFE_CAPSULE_COLOUR, lderror, "LIFE colour entry moved"
.assert life_colour_operand = LIFE_CAPSULE_COLOUR_OPERAND, lderror, "LIFE colour patch operand moved"
.assert life_collect = LIFE_CAPSULE_COLLECT, lderror, "LIFE collect entry moved"
.assert life_pick_ordinary = LIFE_CAPSULE_ORDINARY, lderror, "LIFE ordinary rotation entry moved"
.assert life_pick = LIFE_CAPSULE_PICK, lderror, "LIFE pick entry moved"
.assert life_enter = LIFE_CAPSULE_ENTER, lderror, "LIFE sector-entry entry moved"
.assert life_level_b_end <= LIFE_LEVEL_B_END, lderror, "LIFE_LEVEL_B reaches the level image's core page"
.export life_capsule_start, life_colour_vector
.export life_pick_ordinary
