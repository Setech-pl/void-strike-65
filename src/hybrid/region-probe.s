; ============================================================================
; VS65-166 (overlays v2 P2): the test-only probe's region Light
; ============================================================================
;
; Included by region-run.s under -D REGION_RUN_PROBE into
; build/region-run-probe.bin, which no disk carries: the harness tests install
; it in the window (directly, or through the real loader by serving its
; sectors) and fly it on stock waves. It exercises every hook of the resident
; core and nothing else - it is not an enemy design.
;
; Claim: a LIGHT wave whose level is REGION_PROBE_LEVEL (0 = any) and whose
; index is REGION_PROBE_WAVE ($FF = any) becomes region Lights wearing look 0.
; Tick: the first tick sets HP 2 and the kill score $25; then 2 lines a frame
; down, one LASER bolt once past REGION_PROBE_FIRE_Y when the frame's token is
; free, retired at the bottom like a stock Light.

.ifndef REGION_PROBE_LEVEL
REGION_PROBE_LEVEL = 0
.endif
.ifndef REGION_PROBE_WAVE
REGION_PROBE_WAVE = $FF
.endif
REGION_PROBE_HP     = 2
REGION_PROBE_SCORE  = $25
REGION_PROBE_FIRE_Y = 64
REGION_PROBE_STEP   = 2
REGION_PROBE_LASER  = 2             ; ENEMY_WEAPON_LASER
REGION_PROBE_RETIRE = 232           ; LIGHT_RETIRE_Y
PROBE_PHASE_FLYING  = 1
PROBE_PHASE_FIRED   = 2

region_wave_arm:
.if REGION_PROBE_LEVEL <> 0
        lda REGION_LEVEL_ID
        cmp #REGION_PROBE_LEVEL
        bne @stock
.endif
.if REGION_PROBE_WAVE <> $FF
        lda REGION_WAVE_INDEX
        cmp #REGION_PROBE_WAVE
        bne @stock
.endif
        lda #REGION_LIGHT_RECORD
        sta LIGHT_WAVE_ARCHETYPE
        lda #(REGION_LOOK_KEY | 0)
        sta LIGHT_WAVE_LOOK
@stock:
        rts

region_tick:
        ldy LIGHT_SLOT
        lda LIGHT_BURST_LEFT,y          ; 0 on the admission frame
        bne @flying
        lda #REGION_PROBE_HP
        sta LIGHT_HP,y
        lda #REGION_PROBE_SCORE
        sta REGION_LIGHT_SCORE,y
        lda #PROBE_PHASE_FLYING
        sta LIGHT_BURST_LEFT,y
@flying:
        lda LIGHT_Y,y
        clc
        adc #REGION_PROBE_STEP
        cmp #REGION_PROBE_RETIRE
        bcc @move
        lda #$00                        ; retired: the wave's lock lifts with it
        sta LIGHT_STATE,y
        rts
@move:
        sta LIGHT_Y,y
        cmp #REGION_PROBE_FIRE_Y
        bcc @quiet
        lda LIGHT_BURST_LEFT,y
        cmp #PROBE_PHASE_FLYING
        bne @quiet
        jsr LIGHT_TAKE_TOKEN            ; the stock fire's one-event budget
        tax
        beq @quiet
        ldy LIGHT_SLOT
        lda #PROBE_PHASE_FIRED
        sta LIGHT_BURST_LEFT,y
        lda #REGION_PROBE_LASER
        rts
@quiet:
        lda #$00
        rts
