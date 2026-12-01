; ============================================================================
; Void Strike 65 - the per-region behaviour run's ABI (VS65-157, overlays v2 P1)
; ============================================================================
;
; docs/plans/overlays-v2.md §6.1 Option A with fix (a), owner decisions of
; 2026-11-30 (VS65-157 brief): one checked run per region, read into the menu
; window $0C00-$117F at every START GAME behind the summary screen. Every link
; that touches the run includes this file: the run itself (region-run.s), its
; loader in the summary art run's tail (summary-region.s), the guarded
; veneer in the Director link (c-asm-abi.s) and the summary module.

; The window. $0C00-$117F is the menu data's and the attract menu tail's in the
; menu phase and the boss charset's and slot C's in the boss phase; in the
; level phase it is this run's (boss-claim ledger, owner decision 1).
REGION_RUN_ADDRESS   = $0C00
REGION_RUN_BYTES     = $0580            ; 1,408 B: up to the content module at $1180
REGION_RUN_SECTORS   = REGION_RUN_BYTES / 128   ; 11, read whole every START GAME

; One run per region (owner decision 2), on the disk from sector 752, after the
; boss death's reservation (720-751). The loader in each region's art run names
; its run's start and length (-D REGION_RUN_START / REGION_RUN_LENGTH): the
; design's level-directory ids 13-16 would cost the reader's record a boot
; sector (VS65-157, MEASURED: +9 packed bytes against 3 B of slack).
REGION_RUN_COUNT     = 4

; The run's header (offsets from REGION_RUN_ADDRESS).
REGION_RUN_HDR_MAGIC   = 0              ; "RG"
REGION_RUN_HDR_FORMAT  = 2              ; REGION_RUN_FORMAT
REGION_RUN_HDR_REGION  = 3              ; 1..4
REGION_RUN_HDR_ARM     = 4              ; 0 on the disk; REGION_RUN_ARMED once checked
REGION_RUN_MAGIC_0     = 'R'
REGION_RUN_MAGIC_1     = 'G'
REGION_RUN_FORMAT      = 1
REGION_RUN_ARM         = REGION_RUN_ADDRESS + REGION_RUN_HDR_ARM
REGION_RUN_ARMED       = $A5

; The window tail: the run's one entry, a JMP to its dispatcher. The resident
; veneer (region_run_call, Director link) is the only way in.
REGION_RUN_DISPATCH  = REGION_RUN_ADDRESS + REGION_RUN_BYTES - 3   ; $117D

; Dispatcher function codes (X). P1 implements only the identity query.
REGION_RUN_FN_IDENTIFY = 0              ; C=0, A = the region (1..4)

; The loader rides in the tail of each region's summary art run, which the
; summary reads to $7810 earlier in the same START GAME (SUMMARY_STAGING).
; SUMMARY_ART_TAIL_OFFSET is the art run's fixed layout length (744 B); the
; build checks it against the art layout and the 896-B run.
SUMMARY_ART_TAIL_OFFSET = 744
SUMMARY_REGION_LOAD     = $7810 + SUMMARY_ART_TAIL_OFFSET          ; $7AF8
SUMMARY_REGION_BYTES    = 7 * 128 - SUMMARY_ART_TAIL_OFFSET        ; 152
