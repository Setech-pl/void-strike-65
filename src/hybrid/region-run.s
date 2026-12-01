; ============================================================================
; Void Strike 65 - one region's behaviour run (VS65-157, overlays v2 P1)
; ============================================================================
;
; Assembled once per region with -D REGION_RUN_REGION=1..4 and linked to the
; menu window at $0C00 (cfg/region-run.cfg). P1 is the plumbing only: a
; header, the identity query and the window-tail entry. P2/P3 put the region's
; enemy behaviour between the dispatcher and the tail (docs/plans/overlays-v2.md
; §8); the run is read whole, so its load time does not change as it fills.
;
; Nothing resident jumps here except region_run_call (src/hybrid/c-asm-abi.s),
; which enters only while L2 is valid and this header's arm byte holds
; REGION_RUN_ARMED - a byte the disk holds as 0 and only the loader
; (src/hybrid/summary-region.s) sets, after the whole run has checked.

.setcpu "6502"
.include "region-run-abi.inc"

.ifndef REGION_RUN_REGION
        .error "region-run.s needs -D REGION_RUN_REGION=1..4"
.endif

.segment "REGION_RUN"
region_run_header:
        .byte REGION_RUN_MAGIC_0, REGION_RUN_MAGIC_1
        .byte REGION_RUN_FORMAT
        .byte REGION_RUN_REGION
region_run_arm:
        .byte $00                       ; never armed on the disk

; X = the function code. C=1: this run does not implement it.
region_run_dispatch:
        cpx #REGION_RUN_FN_IDENTIFY
        bne @none
        lda #REGION_RUN_REGION
        clc
        rts
@none:
        sec
        rts

.segment "REGION_RUN_TAIL"
region_run_entry:
        jmp region_run_dispatch

.assert region_run_header = REGION_RUN_ADDRESS, error, "the region run is not at the window's start"
.assert region_run_arm = REGION_RUN_ARM, error, "the region run's arm byte moved"
.assert region_run_entry = REGION_RUN_DISPATCH, error, "the region run's entry is not the window's tail"
.assert REGION_RUN_REGION >= 1 && REGION_RUN_REGION <= REGION_RUN_COUNT, error, "no such region"
.export region_run_header, region_run_dispatch, region_run_entry
