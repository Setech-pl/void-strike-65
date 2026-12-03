; ============================================================================
; Void Strike 65 - the region run's loader (VS65-157, overlays v2 P1)
; ============================================================================
;
; Cold START GAME code with no resident home: it rides in the 152-B tail of
; each region's summary art run (7 sectors, 744 B of art), which the summary
; reads to SUMMARY_STAGING ($7810) and checks (summary_art_sums) earlier in
; the same START GAME. Assembled once per region with that region's number
; and - VS65-174, one run per level - its three levels' runs (first sector
; and expected fold each), so the chain of trust is the summary's own: boot
; CRC -> reader -> summary module (directory entry 8) -> art run (its
; region's sum) -> this level's run (the fold below).
;
; VS65-174 (campaign enemies v2 T2): the level is the level image's id byte
; (REGION_LEVEL_ID, $A603), which the summary read and checked before it
; calls here - the same byte the run's bindings are compiled for. A level this
; art run does not name (a debug image's id outside the region's three) reads
; no run and plays as with the run absent.
;
; The summary's L2 step calls it in place of L2_INIT (level-summary.s
; summary_load_l2), after the level image and L2 have checked:
;
;   C=0                the run is absent (no behaviour, the game as before) or
;                      it checked and is armed - either way L2_INIT has run
;                      and succeeded, and (VS65-166) the run was asked to
;                      install its hooks through the guarded veneer
;   C=1, A=status      the run did not read or check; L2_INIT has not run, so
;                      L2 stays invalid and the summary takes its failure path
;                      (the reader's failure screen, then the menu)
;
; The stale-run rule (lesson L2): the arm byte is cleared first, so a run that
; an earlier START GAME armed - and that no boss overwrote, e.g. a level that
; ended without one - is never entered while this one is read or after it
; fails; the read itself lands the disk's 0 there before any other byte.
; Its overwrite after the START GAME (pause backup, attract, boss install)
; does not matter: nothing calls it again until the next START GAME, which
; reads the art run first.
;
; VS65-166 (overlays v2 P2): the hooks follow the same rule. Before anything
; else the loader replays the resident undo list (region_hooks_restore), so a
; level that ended without a disarm (the reader's level end) leaves no hook
; patched into the next START GAME; after L2_INIT has made L2 valid, it asks
; a run whose header says it has hooks - through region_run_call, the one
; guarded way in - to INSTALL. An empty run (hooks byte 0) is never executed,
; and an absent one (arm byte 0) is refused by the veneer: nothing is patched.

.setcpu "6502"
.include "region-run-abi.inc"
; The reader's and the guard's entries and state, as linked (scripts/build.mjs).
.include "summary-region-imports.inc"

.ifndef REGION_RUN_REGION
        .error "summary-region.s needs -D REGION_RUN_REGION=1..4"
.endif
; VS65-174: the region's three levels' runs, levels 3R-2, 3R-1, 3R in order.
.ifndef REGION_RUN_START_0
        .error "summary-region.s needs -D REGION_RUN_START_0..2=<each level's first sector>"
.endif
.ifndef REGION_RUN_FOLD_0
        .error "summary-region.s needs -D REGION_RUN_FOLD_0..2=<each level's run's expected fold>"
.endif
.ifndef REGION_RUN_LENGTH
        .error "summary-region.s needs -D REGION_RUN_LENGTH=<sectors, 0 = not on this disk>"
.endif

SR_BAD_IMAGE = 4                        ; the failure screen's WRONG DISK
REGION_FIRST_LEVEL = (REGION_RUN_REGION - 1) * REGION_RUN_LEVELS_PER_REGION + 1

.segment "SUMMARY_REGION"
summary_region_load:
        lda #$00
        sta REGION_RUN_ARM              ; whatever is in the window is not armed
        jsr region_hooks_restore        ; and no earlier START GAME's hook stays
        jsr region_load_level           ; X = this level's row; C=1: not this region's
        bcs region_load_init
region_run_length = * + 1               ; the harness pokes 0 for "absent"
        lda #REGION_RUN_LENGTH          ; 0: no runs on this disk
        beq region_load_init
        sta sr_sectors_left
        lda region_start_lo,x
        sta sr_sector_lo
        lda region_start_hi,x
        sta sr_sector_hi
        lda #<REGION_RUN_ADDRESS
        sta sr_dst
        lda #>REGION_RUN_ADDRESS
        sta sr_dst+1
        jsr guard_reset                 ; AUD-02: the run, folded as it lands
        jsr sector_reader_read_sectors  ; the summary's row animates per sector
        bcs region_load_failed
        jsr region_load_level           ; the row again (the reader keeps no X)
        lda region_fold_lo,x
        ldy region_fold_hi,x
        jsr guard_compare               ; another disk, or a damaged run
        bcs region_load_failed
        ; The marker: the fold proves the bytes are the ones the build placed
        ; under this level; the header proves the build placed this level's run.
        ldx #(region_marker_end - region_marker - 1)
region_load_marker:
        lda REGION_RUN_ADDRESS,x
        cmp region_marker,x
        bne region_load_bad
        dex
        bpl region_load_marker
        lda REGION_RUN_ADDRESS + REGION_RUN_HDR_LEVEL
        cmp REGION_LEVEL_ID
        bne region_load_bad
        lda #REGION_RUN_ARMED
        sta REGION_RUN_ARM
region_load_init:
        jsr L2_INIT                     ; content, roles, dock; L2 valid
        bcs region_load_failed          ; A = the reader's status
        lda REGION_RUN_HOOKS_FLAG       ; an empty run is never executed
        beq region_load_done
        ldx #REGION_RUN_FN_INSTALL      ; through the veneer: absent -> C=1, nothing
        jsr region_run_call
region_load_done:
        clc
        rts
region_load_bad:
        lda #SR_BAD_IMAGE
        sec
region_load_failed:
        rts

; X = the level's row in the tables below, C=0; C=1 for a level this region's
; art run does not name.
region_load_level:
        lda REGION_LEVEL_ID
        sec
        sbc #REGION_FIRST_LEVEL
        tax
        cmp #REGION_RUN_LEVELS_PER_REGION
        rts

region_marker:
        .byte REGION_RUN_MAGIC_0, REGION_RUN_MAGIC_1, REGION_RUN_FORMAT
region_marker_end:
region_start_lo:
        .byte <REGION_RUN_START_0, <REGION_RUN_START_1, <REGION_RUN_START_2
region_start_hi:
        .byte >REGION_RUN_START_0, >REGION_RUN_START_1, >REGION_RUN_START_2
region_fold_lo:                         ; the marker test pokes a row here
        .byte <REGION_RUN_FOLD_0, <REGION_RUN_FOLD_1, <REGION_RUN_FOLD_2
region_fold_hi:
        .byte >REGION_RUN_FOLD_0, >REGION_RUN_FOLD_1, >REGION_RUN_FOLD_2

.assert summary_region_load = SUMMARY_REGION_LOAD, error, "the loader is not at the art run's tail"
.assert region_marker_end - region_marker = REGION_RUN_HDR_LEVEL, error, "the marker is not the header before the level byte"
.assert REGION_RUN_HDR_LEVEL + 1 = REGION_RUN_HDR_ARM, error, "the level byte is not the one before the arm byte"
.assert region_start_hi - region_start_lo = REGION_RUN_LEVELS_PER_REGION, error, "one row per level of the region"
.assert * <= SUMMARY_REGION_LOAD + SUMMARY_REGION_BYTES, error, "the loader outgrew the art run's tail"
.assert REGION_RUN_LENGTH <= REGION_RUN_SECTORS, error, "the run is longer than the window"
.export summary_region_load, region_run_length, region_fold_lo, region_fold_hi, region_start_lo, region_start_hi
