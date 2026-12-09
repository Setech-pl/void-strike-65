; ============================================================================
; Void Strike 65 - one level's behaviour run (VS65-157 P1, VS65-166 P2, VS65-174)
; ============================================================================
;
; Assembled once per level with -D REGION_RUN_LEVEL=1..12 (VS65-174, campaign
; enemies v2 T2; once per region before) and linked to the menu window at
; $0C00 (cfg/region-run.cfg). P1 built the plumbing - a header,
; the identity query and the window-tail entry. P2 (format 2) adds the look
; count and the fixed look table to the header and, for a run that defines
; REGION_RUN_HOOKS, the three hook functions the resident core calls
; (src/hybrid/region-run-abi.inc, docs/plans/overlays-v2.md §12). A run without
; REGION_RUN_HOOKS - every run v0.5.1's campaign ships - answers only the
; identity query: its INSTALL refuses, no resident site is patched and the
; game plays exactly as without a run. The run is read whole, so its load time
; does not change as it fills.
;
; Nothing resident jumps here except region_run_call (src/hybrid/c-asm-abi.s),
; which enters only while L2 is valid and this header's arm byte holds
; REGION_RUN_ARMED - a byte the disk holds as 0 and only the loader
; (src/hybrid/summary-region.s) sets, after the whole run has checked.
;
; -D REGION_RUN_KIT (VS65-167 P3, VS65-169 T1) is a run that ships region
; enemies - today levels 1-3's Lockbolt: the region phase kit, whose behaviour
; is C (the build compiles src/c/region-kit.c into the run) driven by the data
; of the types the level binds (assets/regions/types/, assets/regions/
; bindings.json; VS65-174). -D REGION_RUN_PROBE builds the test-only probe (src/hybrid/region-probe.s,
; build/region-run-probe.bin, never on the disk): the hooks plus one minimal
; region Light, which the harness tests fly on stock waves.
; -D REGION_RUN_HIT (VS65-202, campaign enemies v2 T4) is a kit run whose types
; block or cap shots (a shield phase, a Spread cap): it also patches the hit
; site (light_shot's JSR WEAPON_ROLES_LIGHT_HIT operand -> the resident
; region_hit_hook) and answers REGION_RUN_FN_HIT (region-kit.s region_hit).
; VS65-212 (T7): the Shutter's runs (L5, L6, L9) do, as does the test-only hit
; probe (assets/regions/hit-probe.json).

.setcpu "6502"
.include "region-run-abi.inc"

.ifndef REGION_RUN_LEVEL
        .error "region-run.s needs -D REGION_RUN_LEVEL=1..12"
.endif
.ifdef REGION_RUN_PROBE
REGION_RUN_HOOKS = 1
.endif
; VS65-167 (P3), VS65-169 (T1): a run with region enemies carries the phase kit
; (src/hybrid/region-kit.s, src/c/region-kit.c, assets/regions/region-N.json).
.ifdef REGION_RUN_KIT
REGION_RUN_HOOKS = 1
.endif
.ifdef REGION_RUN_HOOKS
; The resident sites and hooks, as linked (scripts/build.mjs).
.include "region-run-imports.inc"
.endif

.segment "REGION_RUN"
region_run_header:
        .byte REGION_RUN_MAGIC_0, REGION_RUN_MAGIC_1
        .byte REGION_RUN_FORMAT
region_run_level:
        .byte REGION_RUN_LEVEL          ; VS65-174: the loader checks it against the level's id
region_run_arm:
        .byte $00                       ; never armed on the disk
region_run_look_count:
        .byte (region_run_looks_end - region_run_looks) / REGION_RUN_LOOK_BYTES
.ifdef REGION_RUN_HOOKS
        .byte REGION_RUN_HAS_HOOKS      ; the loader asks this run to INSTALL
.else
        .byte $00                       ; empty: the loader never executes it
.endif
        .byte $00                       ; reserved
region_run_looks:
.ifdef REGION_RUN_PROBE
        .include "region-probe-looks.inc"
.endif
.ifdef REGION_RUN_KIT
        .include "region-kit-looks.inc"
.endif
region_run_looks_end:
.ifdef REGION_RUN_KIT
; VS65-212 (kit trim): the kit's telegraph groups, indexed from the look table
; (region-kit.s _region_kit_tip; the plain group is the look itself).
region_run_tips:
        .include "region-kit-tip-tables.inc"
.endif

; X = the function code. C=1: this run does not implement it.
region_run_dispatch:
.ifdef REGION_RUN_HOOKS
        cpx #REGION_RUN_FN_TICK         ; the per-frame one first
        bne @not_tick
        jsr region_tick
        clc
        rts
@not_tick:
        cpx #REGION_RUN_FN_WAVE_ARM
        bne @not_arm
        jsr region_wave_arm
        clc
        rts
@not_arm:
.ifdef REGION_RUN_HIT
        cpx #REGION_RUN_FN_HIT          ; VS65-202: on a hit frame only
        bne @not_hit
        jmp region_hit                  ; C=0, A = the hit's return
@not_hit:
.endif
        cpx #REGION_RUN_FN_LOOK
        beq region_look
        cpx #REGION_RUN_FN_INSTALL
        beq region_install
.endif
        cpx #REGION_RUN_FN_IDENTIFY
        bne @none
        lda #REGION_RUN_LEVEL
        clc
        rts
@none:
        sec
        rts

.ifdef REGION_RUN_HOOKS
; LOOK, from the resident look hook when the kernel installs a pair whose key
; is a region look: Y = the pair's last byte past REGION_LIGHT_GLYPHS (16k +
; 15). Copies look n of the pair's key ($C0 | n) there, 16 bytes down to 16k:
; C=0. A look this run does not have copies nothing: C=1.
region_look:
        tya
        lsr
        lsr
        lsr
        lsr
        tax                             ; k, the pair
        lda LIGHT_PAIR_KEY,x
        and #REGION_RUN_LOOK_MAX
        cmp region_run_look_count
        bcs @none
        asl
        asl
        asl
        asl
        ora #(REGION_RUN_LOOK_BYTES-1)
        tax                             ; the look's last byte
        lda #REGION_RUN_LOOK_BYTES
        sta region_look_left
@copy:
        lda region_run_looks,x
        sta REGION_LIGHT_GLYPHS,y
        dex
        dey
        dec region_look_left
        bne @copy
        clc
        rts
@none:
        sec
        rts
region_look_left:
        .byte $00

; INSTALL, once per START GAME from the loader through region_run_call (L2
; valid, the run armed), after the loader replayed the undo list - so every
; site holds its stock bytes here. Each site byte is recorded in the resident
; undo list before it is written, which is what lets region_disarm put the
; game back without this run (it may be gone by then: the boss and the menu
; overwrite the window, after the disarm).
region_install:
        ldx #$00
@site:
        lda region_site_lo,x
        sta REGION_HOOK_SITES_LO,x
        sta @read+1
        sta @write+1
        lda region_site_hi,x
        sta REGION_HOOK_SITES_HI,x
        sta @read+2
        sta @write+2
@read:
        lda $FFFF
        sta REGION_HOOK_SAVED,x
        lda region_site_new,x
@write:
        sta $FFFF
        inx
        cpx #(region_site_hi - region_site_lo)
        bne @site
        stx REGION_HOOK_COUNT
.ifdef REGION_RUN_SHOT
        lda #KIT_BLOCK_LOOK             ; VS65-216: the shot hook's guarded look
        sta REGION_SHOT_GUARD
.endif
        clc
        rts

; The nine site bytes and what the run writes there; VS65-202: two more - the
; hit site - in a run whose types block or cap shots (REGION_RUN_HIT), so a
; level without one keeps light_shot's stock bytes (0 cycles).
region_site_lo:
        .byte <REGION_SITE_WAVE_ARM, <(REGION_SITE_WAVE_ARM+1)
        .byte <REGION_SITE_TICK, <(REGION_SITE_TICK+1)
        .byte <REGION_SITE_LOOK, <(REGION_SITE_LOOK+1), <(REGION_SITE_LOOK+2)
        .byte <REGION_SITE_SCORE, <(REGION_SITE_SCORE+1)
.ifdef REGION_RUN_HIT
        .byte <REGION_SITE_HIT, <(REGION_SITE_HIT+1)
.endif
.ifdef REGION_RUN_SHOT
        .byte <REGION_SITE_SHOT, <(REGION_SITE_SHOT+1)
.endif
region_site_hi:
        .byte >REGION_SITE_WAVE_ARM, >(REGION_SITE_WAVE_ARM+1)
        .byte >REGION_SITE_TICK, >(REGION_SITE_TICK+1)
        .byte >REGION_SITE_LOOK, >(REGION_SITE_LOOK+1), >(REGION_SITE_LOOK+2)
        .byte >REGION_SITE_SCORE, >(REGION_SITE_SCORE+1)
.ifdef REGION_RUN_HIT
        .byte >REGION_SITE_HIT, >(REGION_SITE_HIT+1)
.endif
.ifdef REGION_RUN_SHOT
        .byte >REGION_SITE_SHOT, >(REGION_SITE_SHOT+1)
.endif
region_site_new:
        .byte <REGION_WAVE_ARM_HOOK, >REGION_WAVE_ARM_HOOK
        .byte <REGION_TICK_HOOK, >REGION_TICK_HOOK
        .byte $20, <REGION_LOOK_HOOK, >REGION_LOOK_HOOK     ; JSR
        .byte <REGION_ADD_SCORE, >REGION_ADD_SCORE
.ifdef REGION_RUN_HIT
        .byte <REGION_HIT_HOOK, >REGION_HIT_HOOK
.endif
.ifdef REGION_RUN_SHOT
        .byte <REGION_SHOT_HOOK, >REGION_SHOT_HOOK
.endif
region_site_end:
.if .defined(REGION_RUN_SHOT)
REGION_RUN_SITE_BYTES = REGION_HOOK_SITE_BYTES
.elseif .defined(REGION_RUN_HIT)
REGION_RUN_SITE_BYTES = REGION_HOOK_BASE_SITE_BYTES + REGION_HOOK_HIT_SITE_BYTES
.else
REGION_RUN_SITE_BYTES = REGION_HOOK_BASE_SITE_BYTES
.endif
.assert region_site_hi - region_site_lo = REGION_RUN_SITE_BYTES, error, "the run's site table and the resident undo list disagree"
.assert region_site_end - region_site_new = REGION_RUN_SITE_BYTES, error, "the run's site table and the resident undo list disagree"
.assert REGION_RUN_SITE_BYTES <= REGION_HOOK_SITE_BYTES, error, "the run patches more bytes than the undo list holds"
.endif
.if .defined(REGION_RUN_HIT) && !.defined(REGION_RUN_KIT)
        .error "REGION_RUN_HIT is the kit's (region-kit.s region_hit)"
.endif
.if .defined(REGION_RUN_BLOCK) && !.defined(REGION_RUN_HIT)
        .error "REGION_RUN_BLOCK is a shield or capped run's (it blocks or caps shots: REGION_RUN_HIT)"
.endif
; VS65-235: the shot-render hook (REGION_RUN_SHOT) guards a shield type's
; block frame only; a capped type's deflect frame (the Sever's) is a block
; frame without it - its shot is a hit, not a block.
.if .defined(REGION_RUN_SHOT) && !.defined(REGION_RUN_BLOCK)
        .error "REGION_RUN_SHOT guards a block frame (REGION_RUN_BLOCK)"
.endif

.ifdef REGION_RUN_PROBE
        .include "region-probe.s"
.endif
.ifdef REGION_RUN_KIT
        .include "region-kit.s"
.endif

.segment "REGION_RUN_TAIL"
region_run_entry:
        jmp region_run_dispatch

.assert region_run_header = REGION_RUN_ADDRESS, error, "the region run is not at the window's start"
.assert region_run_arm = REGION_RUN_ARM, error, "the region run's arm byte moved"
.assert region_run_look_count = REGION_RUN_LOOK_COUNT, error, "the region run's look count moved"
.assert region_run_look_count + 1 = REGION_RUN_HOOKS_FLAG, error, "the region run's hooks byte moved"
.assert region_run_looks = REGION_RUN_LOOKS, error, "the region run's look table moved"
.assert region_run_looks_end - region_run_looks <= REGION_RUN_LOOK_MAX * REGION_RUN_LOOK_BYTES, error, "more region looks than keys"
.assert (region_run_looks_end - region_run_looks) .mod REGION_RUN_LOOK_BYTES = 0, error, "a region look is 16 B"
.assert region_run_entry = REGION_RUN_DISPATCH, error, "the region run's entry is not the window's tail"
.assert region_run_level = REGION_RUN_ADDRESS + REGION_RUN_HDR_LEVEL, error, "the region run's level byte moved"
.assert REGION_RUN_LEVEL >= 1 && REGION_RUN_LEVEL <= REGION_RUN_COUNT, error, "no such level"
.if .defined(REGION_RUN_KIT) && .defined(REGION_RUN_PROBE)
        .error "the probe and the kit are separate runs"
.endif
.export region_run_header, region_run_dispatch, region_run_entry, region_run_looks
