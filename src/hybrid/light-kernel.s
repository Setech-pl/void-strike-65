; Light-class ASM kernel: two ring cells, their backing, the glyph install,
; and the hot PairShot/contact tests. C owns lifecycle, HP, formation motion,
; fire policy and the archetype record; this file only executes and publishes.
;
; Its own link, built like the sector reader with buildResidentModule.
; L1 places the composite in MAIN at $3643, following 46 retained bytes,
; instead of above the Director C half in the BASIC window. Record 9 waits
; packed at $0C00 until bitmap unpack, then publishes the resident composite.
; Generated build/light-kernel-abi.inc binds main through the vector table.
;
; Late publication (owner smoke 2026-09-15: the frame-start erase left the
; Light blank while ANTIC scanned the upper playfield, so it flickered). The
; Light is now erased and republished only inside the post-playfield PairShot
; window (after wait_frame_at_line $77), between the PairShot erase and render:
;   debris (window, below) < effects (mid-frame) < Light < PairShots < near
; Since 2026-09-16 the debris is published in this window too, between the
; Light erase and the Light render (entity_debris_publish), so the Light
; captures the debris glyph exactly. Effects still render mid-frame while the
; previous Light image is visible; light_cell_resolve gives them the Light's
; lower backing, and the late Light erase leaves a cell alone once such a
; lower layer has overwritten it.

.setcpu "6502"

.include "fighter-weapons.inc"
.include "weapon-roles-abi.inc"
.include "entity-effects.inc"
.include "capital-hulls.inc"
.include "starfield.inc"
.include "director-abi.inc"
.include "light-kernel-abi.inc"
; Roadmap 4.6 step 5: LEVEL_PAYLOAD_APPEARANCE, the level page's three looks.
.include "level-def.inc"
; M5a-S2: the reader's fixed stat vectors (SECTOR_READER_STATS_*).
.include "level-summary-abi.inc"

.import __LIGHT_KERNEL_RUN__, __LIGHT_KERNEL_RAM_LAST__
; The MAIN landing cannot overlap the retained data or the PMG DMA pages.
.assert __LIGHT_KERNEL_RUN__ = $3643, lderror, "L1 Light kernel must follow the 46 resident MAIN bytes"
.assert __LIGHT_KERNEL_RAM_LAST__ <= $3B00, lderror, "L1 Light composite reaches PMG RAM"

LIGHT_WIDTH_HPOS = 8
LIGHT_HEIGHT_SCANLINES = 8
LIGHT_CELL_COUNT = 2          ; cells in one published row
; Four SoA slots (the declared format) and three appearance pairs, so the
; resolver's fast-path filter spans codes $F8..$FD. Both are contracts shared
; with src/c/lifecycle.c; tests/source-contracts.test.mjs cross-checks them.
LIGHT_SLOT_COUNT = 4
LIGHT_APPEARANCE_PAIRS = 3
LIGHT_CODE_COUNT = LIGHT_APPEARANCE_PAIRS*LIGHT_CELL_COUNT
; The tick's exclusive return byte; src/c/lifecycle.c holds the same value.
LIGHT_RETURN_INSTALL = $40
LIGHT_RETURN_BREAKUP = $80
; feat/interceptor-armour (owner answer F1 of 2026-10-12): a survived hit's
; flash, LIGHT_FLASH's start value. The update shifts it left once a frame
; before the render, which reads bit 7: set on the three frames after the hit.
LIGHT_FLASH_PATTERN = %01110000
; light_state values C owns. BREAKUP_PENDING is the highest on purpose: a slot
; is hittable only below it, which is one compare.
LIGHT_BREAKUP_PENDING = 3
; enemy_light_hit's return: 1 lethal, spawn now; 2 lethal, breakup deferred.
LIGHT_HIT_LETHAL_DEFER = 2
LIGHT_GLYPH_BYTES = LIGHT_HEIGHT_SCANLINES*LIGHT_CELL_COUNT
; VS65-38: the install's mark for light_update_end (bit 7 only).
LIGHT_QUAD_INSTALLED = $80
; Light smoothing R1 (docs/plans/light-smoothing.md §5.1, owner decisions
; 2026-11-19): a slot whose top is 4 lines into a ring row straddles two rows
; and draws four cells from its pair's quad - the pair's art shifted down 4
; lines, generated in the weapon-roles extension (WEAPON_ROLES_LIGHT_QUAD).
; Its lower row is row slot s+LIGHT_SLOT_COUNT, so eight rows can be on screen.
LIGHT_ROW_SLOTS = LIGHT_SLOT_COUNT*2
.assert LIGHT_SLOT_COUNT = 4, error, "the render steps to the lower row with three iny"
LIGHT_STRADDLE_CAP = 3                          ; owner D4
; The last ring row a Light may use; a straddle's lower row must not pass it.
LIGHT_LAST_ROW = (LIGHT_RENDER_BOTTOM-ENTITY_GAMEPLAY_TOP)/8-1
; ENEMY_ARCHETYPE_OFFSET(ENEMY_ARCHETYPE_INTERCEPTOR) in src/c/enemy-archetype.h;
; tests/source-contracts.test.mjs cross-checks the two.
LIGHT_OFFSET_INTERCEPTOR = 24
LIGHT_GLYPH = WEAPON_PICKUP_GLYPH_BASE          ; 120/121: retired pickup bank
LIGHT_SCREEN_CODE = LIGHT_GLYPH|CAPITAL_PROJECTILE_HOSTILE_ATTRIBUTE
LIGHT_PROJECTILE_OWNER = FIGHTER_PROJECTILE_INTERCEPTOR|$04
LIGHT_SCORE_BCD = ENEMY_ARCHETYPE_TABLE+10      ; indexed by LIGHT_ARCHETYPE_OFFSET
; The bottom ring row is recycled (overwritten by the divider copy) by
; rotate_playfield_rows while the late-published Light is still visible; the
; footprint therefore never enters it, so the late erase never writes into a
; recycled row.
LIGHT_RENDER_BOTTOM = ENTITY_GAMEPLAY_BOTTOM-8
; Light multiplicity (plan §2.1): the per-slot state is a structure of arrays
; and the backing is one CELL-MAJOR array, so LIGHT_BACKING0/1 name the two
; cells of the slot ASM has selected. The generated include gives the base;
; cell 1 is the byte after it, exactly as the two scalars were adjacent.
LIGHT_BACKING1 = LIGHT_BACKING0+1

.assert LIGHT_GLYPH = 120, error, "Light glyphs must reuse the retired pickup bank"
; VS65-38: the resolver's bit-5 test and the install's `and` rest on these.
.assert (LIGHT_SCREEN_CODE & $07) = 0 && LIGHT_CODE_COUNT <= 8, error, "the install masks 2k out of the pair's code"
.assert (LIGHT_SCREEN_CODE & LIGHT_QUAD_CODE_PAIR0 & LIGHT_QUAD_CODE_PAIR1 & LIGHT_QUAD_CODE_PAIR2 & $20) = $20, error, "every Light code must have bit 5 set"
.assert ((LIGHT_QUAD_CODE_PAIR0 | LIGHT_QUAD_CODE_PAIR1 | LIGHT_QUAD_CODE_PAIR2) & $03) = 0, error, "a quad's four codes must share bit 5"
.assert (LIGHT_SCREEN_CODE & (LIGHT_CELL_COUNT-1)) = 0, error, "an appearance pair must start on an even code"
.assert LIGHT_SCREEN_CODE+LIGHT_CODE_COUNT <= $100, error, "the Light code range must fit the screen-code space"
.assert (LIGHT_PROJECTILE_OWNER & FIGHTER_PROJECTILE_INTERCEPTOR_EMITTER_MASK) = 0, error, "Light shots are attributed to leader slot P1"
.assert FIGHTER_PROJECTILE_WEAPON_CLASS_SHIFT = 3 && LIGHT_PROJECTILE_OWNER < 8, error, "Light emit shifts weapon_class above the owner bits"

; Residency: the whole kernel is one contiguous LIGHT_KERNEL segment in the
; MAIN holes, resident for the whole game, no runtime I/O. What stays behind
; in the main link is what was never Light-only: entity_debris_publish and its
; two debris helpers (LIGHT_CODE), the 32-byte Wingman + Interceptor art
; tables (ENTITY_CODE tail) and light_add_score (BROADSIDE pad).

.segment "LIGHT_KERNEL"

; Frozen entry vector table: main.s binds to these five addresses by constant
; and to nothing else in this file. Order is a contract - build.mjs derives
; LIGHT_KERNEL_* from it by index - so entries are only ever APPENDED.
light_kernel_vectors:
    ; The reader scans finalized shot/hit state before the line-238 wait.
    ; This vector now owns only late publication; never scan a second time.
    jmp light_publish
    jmp light_update
    jmp light_shot
    jmp light_backing
    jmp light_cell_resolve_sanitized
.assert * - light_kernel_vectors = 5*3, error, "the Light kernel vector table must be five 3-byte entries"

; M5a-S1 (docs/plans/m5-loading-boss.md §4.1): the capital vector table, appended
; to the frozen block. main.s reaches the capital group only through these
; (CAPITAL_VECTOR_*), so the overlay slot A can hold other code - the boss -
; once a later overlay installs its own table image here. The jumps are
; generated from scripts/build.mjs CAPITAL_VECTORS and main's labels.
capital_vector_table:
.include "capital-vectors.inc"
.assert capital_vector_table = CAPITAL_VECTOR_TABLE, error, "the capital vector table moved off its constant"
.assert * - capital_vector_table = CAPITAL_VECTOR_COUNT*3, error, "the capital vector table is not CAPITAL_VECTOR_COUNT jumps"

; Replaces the PairShot erase operand in the fighter publication window.
; Step 3: erase every published slot, then render every live one. Erase order
; among slots does not matter (plan §2.2): if slot B rendered over slot A's
; cell, B's backing IS A's lower backing, because the render capture asks the
; address resolver; erasing B first restores it and A's erase then skips,
; erasing A first skips and B's erase restores it. Two live slots never both
; believe they own one cell.
; Player PairShot scan, X = projectile slot. Carry clear consumes the slot as
; the debris path does; otherwise defer to the existing debris/Raider target.
; A shot hits at most one Light: the first slot that owns the cell wins.
light_shot:
    stx LIGHT_SLOT_SAVE          ; the caller's projectile slot
    ; MEASURED: this is the frame's dominant Light cost on a shot-heavy
    ; session - ~70 cycles per projectile in flight, because it runs once per
    ; player PairShot and used to walk all four slots. The limit is safe here
    ; for the same reason as the other two gated loops: it keys on STATE, and
    ; a slot above the limit has none. light_admit raises the limit as it
    ; fills a slot, so a Light admitted earlier in this very frame is inside
    ; it even though the limit was last derived on the previous one.
    lda LIGHT_SLOT_LIMIT
    bne :+
    jmp @target                  ; no slot occupied: straight to the old path
:
    sec
    sbc #$01
    sta LIGHT_SLOT
@slot:
    ldx LIGHT_SLOT
    lda LIGHT_STATE,x
    beq @next
    cmp #LIGHT_BREAKUP_PENDING   ; already dead and erased: not a target
    bcs @next
    jsr light_top
    cmp #ENTITY_GAMEPLAY_TOP
    bcc @next
    sta LIGHT_SCRATCH
    ldx LIGHT_SLOT_SAVE
    lda FIGHTER_PROJECTILE_Y,x
    sbc LIGHT_SCRATCH            ; C=1
    ; Owner M3 tuning: one extra raster line at each vertical edge.
    cmp #(LIGHT_HEIGHT_SCANLINES+1)
    bcc @vertical
    cmp #(256-(PLAYER_FIGHTER_PROJECTILE_SPEED+PLAYER_FIGHTER_PROJECTILE_HEIGHT))
    bcc @next
@vertical:
    ldy LIGHT_SLOT
    lda FIGHTER_PROJECTILE_X,x
    sec
    sbc LIGHT_X,y
    cmp #LIGHT_WIDTH_HPOS
    bcs @next
    lda FIGHTER_PROJECTILE_ACTIVE,x
    and #$70                     ; all three existing Spread launch tags
    ; VS65-202 (T4): a run whose types block or cap shots patches this JSR's
    ; operand (region_site_hit, below light_shot: a global label here would
    ; fence this scope's cheap locals); region_hit_hook in main asks the run
    ; for a region slot (REGION_RUN_FN_HIT).
@hit_site:
    jsr WEAPON_ROLES_LIGHT_HIT   ; consumes the slot and tail-calls the hit stat
    jsr light_hit_landed
    ldx LIGHT_SLOT_SAVE
    clc
    rts
@next:
    dec LIGHT_SLOT
    bpl @slot
@target:
    ldx LIGHT_SLOT_SAVE          ; no slot owns the cell: the old target path
    ; A call, not a tail jump (interceptor-standoff Q4): its lethal debris
    ; branch loads X, and the PairShot loop goes on from X - a garbage slot
    ; skipped a higher shot's move and the summary counted it twice. LDX
    ; keeps the carry the target path returns.
    jsr entity_player_fighter_projectile_target
    ldx LIGHT_SLOT_SAVE
    rts
.assert @hit_site - light_shot = 75, error, "region_site_hit moved: fix its offset from light_shot"

; L1 page-cross placement: 29 bytes put the publish and update hot loops
; on the same branch-cross profile as the $B478 baseline. Light smoothing
; spent all but the byte that keeps the LIFE tail on its pin; the R1 loops
; are measured on their own profile (VS65-27).
    .res 1, $EA

light_publish:
    jsr erase_fighter_projectile_overlays
    ; Light smoothing R1 (docs/plans/light-smoothing.md): a slot publishes one
    ; row of two cells on a cell boundary, or two rows from its pair's quad
    ; when its top is 4 lines into a cell. Every published ROW is a row slot
    ; with its own address, first code and two backing cells: slot s's upper
    ; row is row slot s, a straddling slot's lower row is s+LIGHT_SLOT_COUNT.
    ; The erase walks all eight; X is the loop counter.
    ldx #(LIGHT_ROW_SLOTS-1)
@erase_slot:
    lda LIGHT_SCREEN_HI,x       ; hi = 0: this row published nothing
    beq @erase_next
    sta dst_ptr+1
    lda LIGHT_SCREEN_LO,x
    sta dst_ptr
    lda LIGHT_DRAWN,x           ; what this row drew: a pair or half a quad
    sta LIGHT_SLOT_SAVE
    txa
    pha                         ; the loop counter
    asl                         ; cell-major backing: row slot * LIGHT_CELL_COUNT
    tax
    inx                         ; the high cell first, as the cell loop counts down
    ldy #(LIGHT_CELL_COUNT-1)
@erase_cell:
    tya
    ora LIGHT_SLOT_SAVE         ; a row starts on an even code, so ora adds
    eor (dst_ptr),y             ; a lower layer that overwrote it owns it now;
    asl                         ; compare the glyph index independent of the bank
    bne :+
    lda LIGHT_BACKING0,x
    sta (dst_ptr),y
:
    dex
    dey
    bpl @erase_cell
    pla
    tax
    lda #$00
    sta LIGHT_SCREEN_HI,x
    ; Nothing this row published is on screen any more, and the loop is
    ; full-width and descending, so by the time it ends every screen_hi is 0
    ; and so is the published-row limit. The render loop below rebuilds it.
    sta LIGHT_SCREEN_SLOT_LIMIT
@erase_next:
    dex
    bpl @erase_slot

    jsr entity_debris_publish    ; debris below every Light, same window
    ; The RENDER loop may use the limit - a slot outside it holds no state, so
    ; it has nothing to draw. The ERASE loop above may NOT and does not: a slot
    ; that retired this frame has state 0 but screen_hi still set, and skipping
    ; it would leave its cells on screen.
    ; The loop closes at its head (light smoothing step 1): the body's exits
    ; branch back to @render_next, and its end jumps there.
    ldx LIGHT_SLOT_LIMIT
    beq @render_done             ; no slot occupied: nothing to render
    stx LIGHT_SLOT
    lda #LIGHT_STRADDLE_CAP      ; owner D4: at most three slots straddle a frame
    sta LIGHT_STRADDLE_LEFT
@render_next:
    dec LIGHT_SLOT
    bpl @render_slot
@render_done:
    rts
@render_slot:
    ldy LIGHT_SLOT
    lda LIGHT_STATE,y
    beq @render_next
    cmp #LIGHT_BREAKUP_PENDING   ; erased on its kill frame; never redrawn
    bcs @render_next
    ; The top this frame may draw, on its 4-line step. Not light_top: that
    ; reads the rows the erase above has just cleared.
    lda LIGHT_Y,y
    and #$FC
    cmp #ENTITY_GAMEPLAY_TOP
    bcc @render_next
    cmp #LIGHT_RENDER_BOTTOM
    bcs @render_next
    sbc #(ENTITY_GAMEPLAY_TOP-1) ; C=0
    lsr
    lsr
    lsr                          ; C = bit 2 of the top: 4 lines into the row
    pha                          ; the upper ring row
    ldx LIGHT_CODE,y             ; on a cell boundary: the pair, one row
    bcc @shape
    cmp #LIGHT_LAST_ROW          ; the lower row would be the recycled one
    bcs @shape
    lda LIGHT_COLUMN,y           ; VS65-33: a column keeps its 8-line steps
    bne @shape
    lda LIGHT_STRADDLE_LEFT
    beq @shape                   ; the cap: a fourth draws on its cell boundary
    lda LIGHT_QUAD-LIGHT_SCREEN_CODE,x
    bpl @shape                   ; its quad is not generated yet
    tax                          ; the pair's quad: two rows
    dec LIGHT_STRADDLE_LEFT
@shape:
    ; VS65-190: a survived hit draws a short impact streak using the existing
    ; hostile shell pair. The pose changes without borrowing friendly COLPF2.
    lda LIGHT_FLASH,y
    asl
    txa
    bcc :+
    lda #$FE                     ; shell pair 126/127 with the hostile attribute
:
    sta LIGHT_SLOT_SAVE          ; incremented per cell, on into the lower row
    lda LIGHT_X,y                ; Y = LIGHT_SLOT still: light_top loaded it
    sec
    sbc #GAMEPLAY_LEFT_HPOS
    lsr
    lsr
    sta LIGHT_SCRATCH            ; the column, for both rows
    pla
    tax                          ; X = ring row, Y = row slot
@row:
    lda LIGHT_SLOT_SAVE
    sta LIGHT_DRAWN,y
    lda LIGHT_SCRATCH
    clc
    adc PLAYFIELD_ROW_LO,x
    sta dst_ptr
    sta LIGHT_SCREEN_LO,y
    lda PLAYFIELD_ROW_HI,x
    adc #$00
    sta dst_ptr+1
    ; The row's own screen_hi stays 0 until its cells are captured: the
    ; resolver below keys on screen_hi, so publishing it first would make this
    ; row claim the very cell it is capturing and hand back its stale backing.
    pha
    txa
    pha                          ; the ring row, for a lower row
    tya
    asl
    tax                          ; X = row slot * LIGHT_CELL_COUNT
    adc #LIGHT_CELL_COUNT        ; C = 0: the row slot is at most 7
    sta LIGHT_CELL_END
@cell:
    ldy #$00
    lda (dst_ptr),y
    ; Light smoothing step 1 (docs/plans/light-smoothing.md §0): a space cell
    ; is the capture in practice (22,108 of 22,108 sampled cells), and none of
    ; the four resolvers below changes a $00 - except the address-keyed debris
    ; one, inside a published debris footprint. So a $00 with no debris on
    ; screen is its own backing and skips the 100-cycle chain. Y = 0 either way.
    bne @resolve
    ldy ENTITY_SCREEN_HI
    beq @store
@resolve:
    ; PairShots are already erased; save the true lower backing below any
    ; visible debris/effect cell, below ANOTHER LIGHT'S cell, and never a
    ; transient near-star point.
    jsr resolve_effect_backing_below_player_pairshot
    jsr resolve_effect_backing_below_interactive_debris
    jsr resolve_effect_backing_below_transient_effect
    jsr light_cell_resolve
@store:
    sta LIGHT_BACKING0,x
    lda LIGHT_SLOT_SAVE
    sta (dst_ptr),y
    inc LIGHT_SLOT_SAVE
    inc dst_ptr
    bne :+
    inc dst_ptr+1
:
    inx
    cpx LIGHT_CELL_END
    bne @cell
    txa
    lsr
    tay                          ; Y = row slot + 1
    pla
    tax                          ; X = ring row
    pla
    sta LIGHT_SCREEN_HI-1,y
    ; This row is now findable, so the resolver's bound must cover it BEFORE
    ; the next row captures its cells through light_cell_resolve. A max, not
    ; a store: the resolver's safety must not rest on the loop's direction.
    cpy LIGHT_SCREEN_SLOT_LIMIT
    bcc :+
    sty LIGHT_SCREEN_SLOT_LIMIT
:
    ; A quad's upper row goes on into its lower row: row slot +4, ring row +1.
    cpy #(LIGHT_SLOT_COUNT+1)
    bcs @slot_done               ; that was a lower row
    lda LIGHT_SLOT_SAVE          ; the next code: a pair's +2 is $7A-$7E,
    eor #$80                     ; impact pair wraps to $00, then sorts as $80
    cmp #((LIGHT_SCREEN_CODE+2)^$80)
    bcs @slot_done               ; a pair: one row
    iny
    iny
    iny                          ; row slot + LIGHT_SLOT_COUNT (Y was +1)
    inx
    bne @row                     ; always: a ring row
@slot_done:
    ; The body is past a relative branch's reach (fix (a)), so it ends in a
    ; jump to the loop head.
    jmp @render_next

; After entity/effect simulation, once per SLOT: C decides motion and fire,
; ASM performs the PairShot emission, the glyph install and the contact test.
; An empty slot costs two instructions.
;
; The tick's return byte is EXCLUSIVE - one action per tick (plan §2.2):
;   0        nothing
;   1-3      fire, the record's weapon_class
;   $40      install this slot's appearance (admission frame only)
; $80, the deferred breakup spawn, arrives with the token at step 4.
light_update:
    jsr entity_effects_update
    ; The wave stepper AND the frame's slot limit: C derives how many slots
    ; these loops must walk, so an empty sector pays nothing for four of them.
    jsr ENEMY_LIGHT_WAVE
    lda LIGHT_SLOT_LIMIT
    bne :+
    ; No slot occupied: the whole loop is skipped, and nothing installs.
    ; Light smoothing R1: one cell of a pending quad a frame. VS65-38 (owner
    ; decision 2026-11-21, option c): it runs after the ticks now
    ; (light_update_end), so it can skip a frame whose tick installed a look.
    jmp WEAPON_ROLES_LIGHT_QUAD
:
    sec
    sbc #$01
    sta LIGHT_SLOT
@slot:
    ldx LIGHT_SLOT
    lda LIGHT_STATE,x
    bne :+
    jmp @next                    ; an empty slot: two instructions and a jump
:
    lda #$00                     ; VS65-33: light_columns raises it again
    sta LIGHT_COLUMN,x
    ; feat/interceptor-armour: one frame of a survived hit's feedback. It is
    ; a bit pattern light_hit_landed writes, shifted left once a frame until
    ; it is 0; bit 7 is this frame's - the render reads only that bit. 0
    ; stays 0, so no test: 7 cycles, the cost of the test's untaken case.
    asl LIGHT_FLASH,x
    jsr ENEMY_LIGHT_TICK
    tay
    beq @alive
    cpy #LIGHT_RETURN_INSTALL
    bne :+
    jmp @install
:
    cpy #LIGHT_RETURN_BREAKUP
    bne :+
    jmp @breakup                 ; a deferred breakup finally got its token
:
    ldx #INTERCEPTOR_PROJECTILE_SLOT_BASE
@find:
    lda FIGHTER_PROJECTILE_ACTIVE,x
    beq @emit
    inx
    cpx #(INTERCEPTOR_PROJECTILE_SLOT_BASE+INTERCEPTOR_PROJECTILE_ACTIVE_LIMIT)
    bne @find
    beq @alive                   ; a full shared pool drops this slot's shot
@emit:
    tya                          ; C returned the record's weapon_class (1-9)
    asl
    asl
    asl
    ora #LIGHT_PROJECTILE_OWNER
    sta FIGHTER_PROJECTILE_ACTIVE,x
    lda #INTERCEPTOR_PROJECTILE_LIFETIME
    sta FIGHTER_PROJECTILE_LIFETIME,x
    ldy LIGHT_SLOT               ; C keeps X four-aligned: centre, even HPOS
    lda LIGHT_X,y
    ora #((LIGHT_WIDTH_HPOS/2-INTERCEPTOR_PROJECTILE_WIDTH_HPOS/2) & $FE)
    sta FIGHTER_PROJECTILE_X,x
    jsr light_top                ; uses Y; X stays the projectile slot
    adc #LIGHT_HEIGHT_SCANLINES
    sta FIGHTER_PROJECTILE_Y,x
    sta FIGHTER_PROJECTILE_PREV_Y,x
@alive:
    ldx LIGHT_SLOT
    lda LIGHT_STATE,x
    beq @next                    ; the tick may have retired it
    cmp #LIGHT_BREAKUP_PENDING   ; dead and erased: no contact either
    bcs @next
@contact:
    lda PLAYER_LIFECYCLE
    lsr                          ; DYING/GAME OVER are odd: no contact
    bcs @next
    jsr light_top
    cmp #ENTITY_GAMEPLAY_TOP
    bcc @next
    sta LIGHT_SCRATCH
    lda player_y
    sbc LIGHT_SCRATCH            ; C=1
    cmp #LIGHT_HEIGHT_SCANLINES
    bcc @vertical
    cmp #(256-PLAYER_COLLISION_LAST_ROW)
    bcc @next
@vertical:
    ldy LIGHT_SLOT
    lda player_x
    sec
    sbc LIGHT_X,y
    cmp #LIGHT_WIDTH_HPOS
    bcc @touch
    cmp #(256-(PLAYER_VISIBLE_WIDTH_HPOS-1))
    bcc @next
@touch:
    ; Light contact contract (VS65-134): 3/5/7 HULL units by difficulty through
    ; the shared gate (main's LIGHT_CODE), and one damage unit to the enemy
    ; regardless of the player outcome. Heavy contact stays lethal.
    ; The load is layout filler, not an argument: apply_light_contact_damage
    ; overwrites A. It keeps this call site at its former five bytes, so @next
    ; and every branch to it keep their operands and the Light record still
    ; packs to 1,003 B (a 2-B pad after jmp @slot packs to 1,006-1,008: one
    ; more boot sector). 2 cycles, contact frames only.
    lda #PLAYER_HEALTH_UNITS
    jsr apply_light_contact_damage
    jsr ENEMY_LIGHT_HIT
    jsr light_hit_landed
@next:
    dec LIGHT_SLOT
    bpl :+
    jmp light_update_end         ; every tick done: the quad cell, the column flags
:
    jmp @slot

; Plan §2.5: the deferred breakup. The slot was erased, scored and sounded on
; the frame it died; this is the MEASURED 1,063-cycle part - the effect
; allocation and the first stagger render - arriving exactly one frame later,
; which is 20 ms. C has already freed the slot, so nothing here may touch its
; state. Since plan §4.6 the arrival is not merely likely but guaranteed: the
; second attempt takes neither the rotate gate nor the token budget.
@breakup:
    jsr light_spawn_breakup
    jmp @next

; The 16-byte bitmap copy, hoisted out of every frame (plan §2.2). It used to
; run on every frame of a Light's life because nothing tracked what the glyph
; pair held - copy_charset rebuilds glyphs 120-125 from the frontend source at
; each new game, so the kernel simply rewrote them constantly. C now owns that
; bookkeeping (light_appearance_installed) and asks for the copy once, on the
; admission frame.
;
; C names the pair AND its look: the destination follows the slot's own
; screen code, so pair 1 (122/123) and pair 2 (124/125) need no second path.
; Code 120+2k carries bitmap bytes CHARSET+(120+2k)*8, i.e. 16k past pair 0.
;
; Roadmap 4.6 step 5 (docs/plans/director-4.6.md §8.3): the SOURCE is the look
; C admitted the pair for, LIGHT_PAIR_KEY[k], not the slot's archetype. A key
; below $80 is an archetype offset and selects its art here, exactly as the
; archetype did before; $90/$A0/$B0 is payload slot 1-3, copied from the level
; page. The archetype still decides behaviour, HP, fire and score.
@install:
    ldx LIGHT_SLOT
    lda LIGHT_CODE,x
    and #$07                     ; = 2k: LIGHT_SCREEN_CODE's low three bits are 0
    ; R1: the pair's quad shows the old look now. It draws on cell
    ; boundaries until the generator has shifted the new one, from next frame.
    tax
    lsr
    tay                          ; Y = k, the pair
    lda #$00
    sta LIGHT_QUAD,x
    ; VS65-38: wakes the shifter, which light_update_end skips this frame.
    lda #LIGHT_QUAD_INSTALLED
    sta LIGHT_QUAD_IDLE
    txa
    asl
    asl
    asl                          ; = 16k, the pair's offset past pair 0; C = 0
    sta LIGHT_CELL_END
    adc #(LIGHT_GLYPH_BYTES-1)
    tax                          ; X = the pair's last byte
    ; One BELOW the pair's first byte, so the test is bne and not bcs: at
    ; pair 0 the index wraps to $FF, which is >= 0 and would never terminate.
    dec LIGHT_CELL_END
    lda LIGHT_PAIR_KEY,y         ; the look this pair was admitted for
    bmi @level_look
    ldy #(LIGHT_GLYPH_BYTES-1)
    cmp #LIGHT_OFFSET_INTERCEPTOR
    bne @glyph
    ldy #(LIGHT_GLYPH_BYTES*2-1)
@glyph:
    lda light_glyph,y
    sta CHARSET+LIGHT_GLYPH*8,x
    dey
    dex
    cpx LIGHT_CELL_END
    bne @glyph
    jmp @alive
; A payload look: key $80 | slot << 4, so its last byte is the level page's
; byte 16*slot+15 counted from one look BELOW the page - slot 1 copies bytes
; 15..0, slot 2 31..16, slot 3 47..32.
; VS65-166 (overlays v2 P2): a region run's INSTALL replaces the EOR / TAY
; with JSR region_look_hook (main), which returns here for a payload key and
; past the copy, onto its JMP, for a region key ($C0 | n).
; The two addresses are named after light_backing (a label here would end
; this scope's cheap locals): region_site_look = @level_look, and
; region_look_done = the JMP below, 13 B past the JSR's return address.
@level_look:
    eor #($80|(LIGHT_GLYPH_BYTES-1)) ; = 16*slot + 15: the key's low nibble is 0
    tay
@level_glyph:
    lda LEVEL_PAYLOAD_APPEARANCE-LIGHT_GLYPH_BYTES,y
    sta CHARSET+LIGHT_GLYPH*8,x
    dey
    dex
    cpx LIGHT_CELL_END
    bne @level_glyph
    jmp @alive
.assert light_backing - @level_look = 19 && light_backing - @level_glyph = 16, error, "region_site_look / region_look_done moved: fix their offsets from light_backing and REGION_KERNEL_LOOK_SKIP in src/main.s"

; VS65-33: light_top and light_cell_resolve_sanitized moved to the
; composite's tail for the column rule's render bytes. VS65-38 spent the three
; pad bytes that followed, and the two the install above gave back, on the
; resolver's bit-5 test: every pinned segment behind the kernel stays put.

; Effects: the existing debris resolver, then the Light resolver below.
; VS65-38: its first byte, the JSR opcode $20, is also the resolver's bit-5
; mask (LIGHT_CODE_BIT5).
light_backing:
LIGHT_CODE_BIT5 = light_backing
region_site_look = light_backing - 19   ; VS65-166: @level_look's EOR / TAY
region_site_hit = light_shot + 75 + 1   ; VS65-202: @hit_site's JSR operand
region_look_done = light_backing - 3    ; the install's JMP back to the contact test
    jsr resolve_effect_backing_below_interactive_debris
    jmp light_cell_resolve

; A = captured cell byte, dst_ptr = the cell's own address. Returns that cell's
; lower backing so the lower layer's later erase cannot resurrect a Light
; glyph; returns A unchanged when no slot owns the cell. X and Y are preserved
; (debris captures its second cell with Y = 1).
;
; KEYED BY SCREEN ADDRESS, not by glyph code (plan §2.2). The code used to name
; the cell index directly, which was only sound while there was one Light and
; its two codes belonged to nobody else. With several slots the two facts that
; held it up are both gone: slot count and code count are independent, and two
; slots may carry the SAME code. So the code range is now only a fast-path
; filter - a cell outside $F8..$FD leaves in the same few cycles as before,
; which is the common case for every captured cell - and a cell inside it is
; resolved by asking which slot's published address owns it.
;
; The range covers all three appearance pairs (120/121, 122/123, 124/125)
; although only pair 0 is written before step 3. Codes 122-125 are the retired
; pickup bank and no runtime path puts them on screen, so widening the filter
; now changes nothing and cannot be forgotten later.
;
; Roadmap 4.6 step 5: the below-range exit returns in place rather than
; branching to @keep. Before L1 the kernel followed the window's C half;
; a far exit could cross by accident of layout. When step 5 moved the kernel
; up 112 B it did, +1 cycle on every captured cell
; (MEASURED natively). The local rts is layout-proof and one cycle under both.
light_cell_resolve:
    ; The hit streak uses the shell pair. As elsewhere, the owner is resolved
    ; by the screen address. Light smoothing R1: the quads (52-55, 96-99, 104-107) are Light codes
    ; too. Below the lowest is still the common case, one compare as before.
    cmp #LIGHT_QUAD_CODE_LOWEST
    bcs :+
@out:
    rts                          ; below the Light codes: the common case
:
    ; VS65-38 (owner decision 2026-11-21, option c): every Light code, pair or
    ; quad, flashing or not, has bit 5 set; the capital hull's ($40-$5F,
    ; $C0-$DF) and the hostile shots' $DA-$DF do not. They leave here in 18
    ; cycles, not 38 (tests/light-resolver-filter.test.mjs). A code with bit 5
    ; set pays 6 more on its way to the exact test below.
    bit LIGHT_CODE_BIT5
    beq @out
    pha
    and #$7F                     ; compare glyph indices
    cmp #(LIGHT_SCREEN_CODE & $7F)
    bcs @light                   ; the pairs (126/127 are the capital's shell)
    eor #LIGHT_QUAD_CODE_PAIR0   ; the three quads differ from it only in
    and #$FC                     ; bits 3, 4, 6 and the cell bits 0-1
    beq @light
    cmp #(LIGHT_QUAD_CODE_PAIR0 ^ LIGHT_QUAD_CODE_PAIR1)
    beq @light
    cmp #(LIGHT_QUAD_CODE_PAIR0 ^ LIGHT_QUAD_CODE_PAIR2)
    beq @light
    pla
    rts                          ; not a Light code
@light:
    pla
    ; It is a Light code. The caller's X goes to the one scratch byte the
    ; kernel owns; its Y and the captured byte go on the stack, so the 16-byte
    ; shared area stays whole for the token and wave state.
    stx LIGHT_RESOLVE_SAVE
    pha
    tya
    pha
    ; Fix (a), owner decision 2026-09-21. MEASURED: this scan is entered once
    ; per captured cell that carries a Light code - by effects and debris, so
    ; it follows EFFECT activity and not the Light count - and walking four
    ; slots where one is published cost +72 cycles per such cell on the
    ; binding frame of weapon-pickup-2-hunt-fire4 (docs/diagnostics/
    ; light-population-m1-2026-09-21.md). light_publish maintains the bound
    ; from screen_hi, so it can only be stale HIGH: it may walk a spare slot,
    ; it can never skip a published one.
    ldx LIGHT_SCREEN_SLOT_LIMIT
    dex
    bmi @restore
@slot:
    lda LIGHT_SCREEN_HI,x       ; hi = 0 means the slot is not on screen
    beq @next
    lda dst_ptr
    sec
    sbc LIGHT_SCREEN_LO,x
    tay
    lda dst_ptr+1
    sbc LIGHT_SCREEN_HI,x
    bne @next
    cpy #LIGHT_CELL_COUNT
    bcc @owned
@next:
    dex
    bpl @slot
@restore:
    pla
    tay
    pla                         ; no slot owns it: the capture stands
    ldx LIGHT_RESOLVE_SAVE
    rts
@owned:
    ; X = row slot, Y = cell. The backing is cell-major, so the byte wanted is
    ; light_backing[row*LIGHT_CELL_COUNT + cell]; the cell is 0 or 1, so the
    ; add is one conditional increment and needs no further scratch.
    txa
    asl                         ; C = 0: the row slot is at most 7
    tax
    tya
    beq :+
    inx
:
    lda LIGHT_BACKING0,x
    tax                         ; park the backing while the stack unwinds
    pla
    tay
    pla                         ; discard the captured byte
    txa
    ldx LIGHT_RESOLVE_SAVE
@keep:
    rts

light_kernel_end:
.export region_site_look, region_look_done, region_site_score, region_site_hit

; Light smoothing R1 moved the kill path below out of the kernel: it is cold
; - a hit, a kill, a deferred break-up. VS65-33 keeps it resident in the
; composite's last segment, and light_hit_landed in the level image's hole A
; (src/hybrid/life-capsule.s): Lights live in fighter and boss play - the boss
; escort - and hole A is resident in both.
.segment "LIGHT_LEVEL_A"
; feat/interceptor-armour: A = enemy_light_hit's return, for the slot in
; LIGHT_SLOT. 0 is a hit it lives through: C has taken the hit point, and the
; kernel starts that slot's flash. Anything else is the kill, below.
light_hit_landed:
    tay
    beq :+
    jmp light_destroyed
:
    ldy LIGHT_SLOT
    lda #LIGHT_FLASH_PATTERN
    sta LIGHT_FLASH,y
    rts
light_level_a_end:
.assert light_level_a_end <= LIFE_LEVEL_A_END, lderror, "LIGHT_LEVEL_A reaches the level image's hull block"

.segment "LIGHT_KERNEL_TAIL"
; Lethal hit, for the slot in LIGHT_SLOT. Already-emitted Light shots are
; independent of the Light and of the leader: they keep their lifecycle.
;
; Plan §2.5 splits this. Score and sound ALWAYS happen on the frame the Light
; dies - the player must see and hear the kill when it lands. The breakup
; spawn is the expensive half and happens now only if C could take this
; frame's token; otherwise C parked the slot in BREAKUP_PENDING and the NEXT
; frame's tick spawns it unconditionally - the forcing rule, plan §4.6, which
; is what bounds the wait at two frames. A = the hit return.
light_destroyed:
    cmp #LIGHT_HIT_LETHAL_DEFER
    beq light_destroyed_score    ; deferred: the cheap half only
    jsr light_spawn_breakup
light_destroyed_score:
    ldx LIGHT_SLOT
    lda LIGHT_ARCHETYPE_OFFSET,x ; C names the selected Light record
    tax
region_site_score = * + 1       ; VS65-166: a region run's INSTALL patches this operand
    jsr light_add_score          ; BROADSIDE pad; C-owned record value
    jsr SECTOR_READER_STATS_KILL ; M5a-S2: one kill, then update_score_display
    jmp play_hit_sound

; The expensive half on its own, so the deferred path can reach it.
light_spawn_breakup:
    jsr clear_transient_effects
    jsr light_top
    tay
    ldx LIGHT_SLOT
    lda LIGHT_X,x
    jmp spawn_breakup_effects_at

; Debris capture: near-star sanitising (as before), then the Light resolver.
; In the composite's tail since VS65-33; the vector table reaches it.
; VS65-38: the near star becomes space by one shift, and space resolves to
; itself (below LIGHT_QUAD_CODE_LOWEST): two bytes for light_update_end.
.assert STAR_NEAR_POINT = 1 && CH_SPACE = 0, error, "the sanitising shift turns the near star into space"
light_cell_resolve_sanitized:
    cmp #STAR_NEAR_POINT
    bne :+
    lsr
:
    jmp light_cell_resolve

; C=0 on return; A is the drawn top scanline of the slot in LIGHT_SLOT (owner
; D2): 4 lines into its upper row when the last publication drew its quad -
; its lower row is on screen - its cell boundary otherwise: a column Light, a
; straddle the render refused (the cap, the bottom row, a quad not shifted
; yet), a Light 0-3 lines into its row. Exact for the PairShot scan, which
; runs on the published positions; the contact and the emit, after the tick,
; use the image still on screen. Uses Y, never X: light_shot and the emit path
; hold the projectile slot in X across this call.
light_top:
    ldy LIGHT_SLOT
    lda LIGHT_SCREEN_HI+LIGHT_SLOT_COUNT,y
    beq :+
    lda #$04
:
    ora #$F8
    and LIGHT_Y,y
    clc
    rts

; VS65-33 (owner decision 2026-11-20): a Light straddles only when no other
; Light is within |dx| < 8 and |dy| < 16 of it. In a column each one is drawn
; on its 8-line step, so no Light's lower row is another's upper row: VS65-27
; measured the L1 s2 Wingman column losing half a hull while it straddled,
; and every captured cell taking the four resolvers. Each pair once, after
; every tick of the frame, so on the positions the render draws; before the
; fence, which keeps it off the frame's wall maximum. A slot with any state
; counts: a break-up pending is erased within a frame. light_update cleared
; each live slot's LIGHT_COLUMN on its turn; the render reads it. Entered from
; light_update with LIGHT_SLOT_LIMIT >= 1.
LIGHT_COLUMN_LINES = 16
; VS65-38 (owner decision 2026-11-21, option c): light_update's end, entered
; with LIGHT_SLOT_LIMIT >= 1 once every tick is done. The quad shifter runs
; here, after the ticks, and not on a frame whose tick installed a look: the
; install wrote LIGHT_QUAD_INSTALLED, which the shift turns back into 0 (look
; for work) for the next frame. It skipped only work a later frame does: the
; install's own pair waits for the next frame as before (plan §4.3), another
; pair's pending cell one frame longer. An idle shifter's 1 doubles each
; frame and comes round to 0 after eight: one empty rescan, nothing skipped
; that was due. Cost: 8 cycles a Light frame; a look-install frame saves a
; pending cell's 308.
light_update_end:
    asl LIGHT_QUAD_IDLE
    bcs light_columns            ; an install this frame
    jsr WEAPON_ROLES_LIGHT_QUAD
light_columns:
    ldx LIGHT_SLOT_LIMIT
@slot:
    dex
    beq @done                    ; slot 0 has met every pair
    lda LIGHT_STATE,x
    beq @slot
    lda LIGHT_X,x
    sec
    sbc #(LIGHT_WIDTH_HPOS-1)
    sta LIGHT_SCRATCH            ; a neighbour's x minus this is 0..14
    txa
    tay
@other:
    dey
    bmi @slot
    lda LIGHT_STATE,y
    beq @other
    lda LIGHT_X,y
    sec
    sbc LIGHT_SCRATCH
    cmp #(LIGHT_WIDTH_HPOS*2-1)
    bcs @other
    lda LIGHT_Y,y
    sec
    sbc LIGHT_Y,x
    clc
    adc #(LIGHT_COLUMN_LINES-1)
    cmp #(LIGHT_COLUMN_LINES*2-1)
    bcs @other
    txa                          ; X >= 1: any nonzero raises the flag
    sta LIGHT_COLUMN,x
    sta LIGHT_COLUMN,y
    bne @other                   ; always
@done:
    rts


; audit-hardening: the disk guard rides this link's record, in its own segment
; behind the kernel (cfg/light-kernel.cfg), so the kernel does not move.
.include "disk-guard.s"

; The capital vector table's boot image: what the reader's capital restore
; (sector_reader_restore_capital) copies back over capital_vector_table once
; slot A holds the capital code again. It lived in the reader until
; audit-hardening needed the reader's room (its record must stay 12 sectors);
; here it sits behind the guard, in a segment of its own, so nothing moves.
.segment "CAPITAL_VECTOR_IMAGE"
capital_vector_image:
.include "capital-vectors.inc"
capital_vector_image_end:
.assert capital_vector_image_end - capital_vector_image = CAPITAL_VECTOR_COUNT*3, error, "the capital vector image does not match the window table"
.export capital_vector_image

; S5-1 (owner decision Q8): the HUD booster backup lived in this record until
; feat/interceptor-armour (owner answer of 2026-10-12) inlined it into its one
; caller, the entry's head in main's PICKUP_CODE (src/main.s boss_enter_head).
.include "boss-layout.inc"
; VS65-33: the region read left the record for the level image's hole B, behind
; LIFE's fighter-only half (src/hybrid/life-capsule.s). Fighter play runs it
; once per boss entry, before the entry's band A run lands over the hole; a
; failed read quits to the menu, and the next START GAME reads the level again
; (the head cleared its magic).
.segment "LIGHT_LEVEL_B"

; feat/interceptor-standoff (the top-hold loop): the boss entry's resident half
; from the region read on (M5b-S3; its head and history in
; src/hybrid/c-asm-abi.s), and the WARNING screen's records, moved here from the
; window's Director half so the window's boot-loaded record keeps 11 sectors.
; The head jumps here by its pin with X = the region's directory entry.
.include "boss-entry-pins.inc"
BOSS_READ_RUN            = $A006

boss_enter_read:
    jsr BOSS_READ_RUN
    bcs @failed
    ldx #$00
@theme:
    lda BOSS_STAGING_THEME,x
    sta pin_game_music_data_start,x
    inx
    bne @theme
    ; feat/interceptor-armour (owner answer of 2026-10-12, placement C): the
    ; rest runs once per entry, so it is not resident. It came in with the
    ; theme: the boss link's BOSS_ENTRY_COLD, copied into every region's theme
    ; run at BOSS_ENTRY_COLD (src/hybrid/boss.s, boss_entry_cold) - the
    ; theme starts, the title, then the boss code's read and slot A.
    jmp BOSS_ENTRY_COLD
@failed:
    jmp pin_sector_reader_failure_screen

; VS65-106: start_gameplay -> director_init enters here once per gameplay
; start, with DMA and NMIs off, after the level image has loaded. Boss band A
; overwrites this code, but the boss entry clears the level buffer's magic
; (BOSS_ENTRY_LEVEL_BUFFER_MAGIC), so the next start always reads a fresh
; image. look[0] is stored XOR the default, so an all-zero block is white.
; VS65-149 also installs the level step in both halves of near-star publication.
.export level_look_hook
level_look_hook:
    lda LEVEL_PAYLOAD_HEAVY_LOOK_COLOUR
    sta gameplay_dli_colpf3_load+1
    lda LEVEL_PAYLOAD_LOOK_HIGHLIGHT
    eor #LEVEL_LOOK_DEFAULT_HIGHLIGHT
    sta gameplay_dli_colpf0_load+1
    lda LEVEL_PAYLOAD_LOOK_STAR_STEP
    sta near_star_step_load+1
    sta near_star_clear_step_load+1
    jmp DIRECTOR_C_INIT
.assert level_look_hook = LEVEL_LOOK_HOOK, lderror, "level look hook moved in hole B"

; VS65-134 (owner package C, 2026-11-27): capital damage - shells, hull and
; fragment contact, L2 island contact - costs $FE + 3 + (difficulty >= 1) =
; 1 / 2 / 2 HULL units (two on every difficulty until then). Fighter play
; only, so hole B holds it (0 boot sectors); main calls it by its pin,
; apply_broadside_player_damage, and apply_scaled_player_damage (BROADSIDE)
; adds the 3 and falls into the shared gate. Only A and the flags change, so
; the shell loop's X survives. 10 B.
capital_player_damage:
    lda DIFFICULTY_SETTING
    cmp #$01                    ; C=1 on PILOT and ACE
    lda #$FE                    ; CAPITAL_DAMAGE_EASY - LIGHT_CONTACT_DAMAGE_EASY
    jmp apply_scaled_player_damage
.assert capital_player_damage = apply_broadside_player_damage, lderror, "capital damage moved in hole B"
light_level_b_end:
.assert light_level_b_end <= LIFE_LEVEL_B_END, lderror, "LIGHT_LEVEL_B reaches the level image's core page"

.include "life-capsule.s"

; Pause and pause-quit can appear while a boss owns $0C00-$1FFF. Keep only
; their five marker positions in the MAIN tail after the Light composite.
.segment "PAUSE_FRONTEND"
pause_frontend_marker_positions:
    .word $4000+13*40+12, $4000+13*40+21
    .word $4000+9*40+14, $4000+12*40+10, $4000+15*40+12
pause_frontend_marker_positions_end:
.assert pause_frontend_marker_positions = PAUSE_FRONTEND_MARKERS, lderror, "L1 pause marker ABI moved"
.assert pause_frontend_marker_positions_end-pause_frontend_marker_positions = 10, error, "pause markers must be exactly ten bytes"

.export boss_enter_read
; feat/boss-banners (the owner's smoke of 2026-10-18): the WARNING text
; screen's records that ended this segment are gone - the boss entry shows no
; text screen any more; it stays black until the region's banner screen.

; VS65-254 (play review VS65-253 F1: the Spread carrier's L7 frame, 32,684
; cycles; owner decision 2026-12-11 17:33, option 1 - the map lives here, the
; boot block stays 97 sectors, this record may grow 8 -> 9 sectors). A fighter
; frame's wall is the line-238 fence plus everything after it, cycle for
; cycle, while the pre-fence side has thousands idle. A PairShot's screen code
; and cell are pure arithmetic on X/Y/ACTIVE (and frame_counter), final once
; the simulation and the reader's stats scan have run, so main's pre-wait call
; maps them here and the post-fence renderer only copies them. Main binds to
; the entry by constant (asserted below).
; The VCOUNT-bounded pass that calls it before the fence is main's
; prepare_fighter_projectile_overlays (ENTITY_CODE); the renderer calls it for
; a slot that pass did not reach. 82 B: the kernel keeps 29 B free (>= 16).
.segment "PAIRSHOT_MAP"
; X = an active slot. Its screen code -> NEXT_CODE, its cell -> NEXT_LO/HI.
; Clobbers A, Y and dst_ptr (a hostile code, loader_repeat_value too). The
; renderer's former code and mapper: same results, fewer bytes.
map_fighter_projectile_slot:
    cpx #INTERCEPTOR_PROJECTILE_SLOT_BASE
    bcs @interceptor_code
    lda FIGHTER_PROJECTILE_X,x
    lsr
    lsr                         ; C = X bit 1: the right horizontal phase
    lda FIGHTER_PROJECTILE_Y,x
    and #$07                    ; the exact logical scanline phase
    bcc :+
    adc #(PLAYER_FIGHTER_PROJECTILE_GLYPH_STRIDE*2-1) ; C = 1: + the stride pair
:
    adc #PLAYER_FIGHTER_PROJECTILE_GLYPH_BASE         ; C = 0 on both paths
    bne @code_ready
@interceptor_code:
    jsr hostile_projectile_screen_code
@code_ready:
    sta FIGHTER_PROJECTILE_NEXT_CODE,x
    lda FIGHTER_PROJECTILE_Y,x
    lsr
    lsr
    lsr
    tay
    .repeat (GAMEPLAY_TOP/8)
        dey
    .endrepeat
    bne @playfield
@divider:
    lda #<GAMEPLAY_DIVIDER_SCREEN
    sta dst_ptr
    lda #>GAMEPLAY_DIVIDER_SCREEN
    sta dst_ptr+1
    bne @column
@playfield:
    dey
    lda PLAYFIELD_ROW_LO,y
    sta dst_ptr
    lda PLAYFIELD_ROW_HI,y
    sta dst_ptr+1
@column:
    lda FIGHTER_PROJECTILE_X,x
    sec
    sbc #GAMEPLAY_LEFT_HPOS
    lsr
    lsr
    clc
    adc dst_ptr
    sta FIGHTER_PROJECTILE_NEXT_LO,x
    lda dst_ptr+1
    adc #$00
    sta FIGHTER_PROJECTILE_NEXT_HI,x
    rts

pairshot_map_end:
.assert map_fighter_projectile_slot = PAIRSHOT_MAP_BASE, lderror, "the PairShot map moved: set PAIRSHOT_MAP_BASE in src/main.s"
.assert pairshot_map_end <= $3B00, lderror, "the PairShot map reaches PMG RAM"
.export map_fighter_projectile_slot
