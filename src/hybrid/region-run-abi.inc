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

; The run's header (offsets from REGION_RUN_ADDRESS). Format 2 (VS65-166,
; overlays v2 P2) adds the look count and the fixed look table; the dispatcher
; follows the table.
REGION_RUN_HDR_MAGIC   = 0              ; "RG"
REGION_RUN_HDR_FORMAT  = 2              ; REGION_RUN_FORMAT
REGION_RUN_HDR_REGION  = 3              ; 1..4
REGION_RUN_HDR_ARM     = 4              ; 0 on the disk; REGION_RUN_ARMED once checked
REGION_RUN_HDR_LOOKS   = 5              ; how many 16-B looks REGION_RUN_LOOKS holds (0..15)
REGION_RUN_HDR_HOOKS   = 6              ; REGION_RUN_HAS_HOOKS: the loader asks it to INSTALL
REGION_RUN_HDR_BYTES   = 8              ; byte 7 reserved (0)
REGION_RUN_MAGIC_0     = 'R'
REGION_RUN_MAGIC_1     = 'G'
REGION_RUN_FORMAT      = 2
REGION_RUN_ARM         = REGION_RUN_ADDRESS + REGION_RUN_HDR_ARM
REGION_RUN_ARMED       = $A5
REGION_RUN_LOOK_COUNT  = REGION_RUN_ADDRESS + REGION_RUN_HDR_LOOKS
REGION_RUN_HOOKS_FLAG  = REGION_RUN_ADDRESS + REGION_RUN_HDR_HOOKS
REGION_RUN_HAS_HOOKS   = 1              ; 0: an empty run, never executed at START GAME
; Look n is the 16 bytes REGION_RUN_LOOKS + 16n .. +16n+15, in the kernel's
; install order: the pair's left glyph's 8 rows, then its right glyph's.
REGION_RUN_LOOKS       = REGION_RUN_ADDRESS + REGION_RUN_HDR_BYTES   ; $0C08
REGION_RUN_LOOK_BYTES  = 16
REGION_RUN_LOOK_MAX    = 15

; The window tail: the run's one entry, a JMP to its dispatcher. The resident
; veneer (region_run_call, Director link) is the only way in during play; the
; loader calls the dispatcher's install function through the same veneer once
; L2 is valid.
REGION_RUN_DISPATCH  = REGION_RUN_ADDRESS + REGION_RUN_BYTES - 3   ; $117D

; Dispatcher function codes (X). A run answers C=1 for any code it does not
; implement; an empty run implements only the identity query.
REGION_RUN_FN_IDENTIFY  = 0             ; C=0, A = the region (1..4)
; VS65-166 (P2), the region-Light hooks. A run that implements them sets the
; header's hooks byte and answers INSTALL (once per START GAME, after L2_INIT,
; through region_run_call; the loader never calls a run whose byte is 0) by
; patching the resident hook sites and recording what it overwrote in the
; resident undo list (region_hook_count/_sites_lo/_sites_hi/_saved); every
; disarm replays that list (region_disarm, region_hooks_restore).
REGION_RUN_FN_INSTALL   = 1             ; C=0 installed; C=1 nothing to install
; The patched site bytes: the wave arm's and the tick's JMP operands (2 + 2),
; the kernel install's EOR / TAY (3, becomes JSR region_look_hook) and the kill
; score's JSR operand (2). region_look_hook moves its return address this far
; past the JSR's, onto the install's JMP (asserted in src/hybrid/light-kernel.s).
REGION_HOOK_SITE_BYTES  = 9
REGION_KERNEL_LOOK_SKIP = 13
; From the wave-arm hook, after the stock M3 arm, for every LIGHT wave the
; Director arms while installed: the wave's index is REGION_WAVE_INDEX (the
; Director's cursor, advanced only after this call), the level REGION_LEVEL_ID.
; To claim the wave the run sets light_wave_archetype to REGION_LIGHT_RECORD
; and light_wave_look to REGION_LOOK_KEY | look; it may also change
; light_wave_spacing_frames. Entry column and member count are written by the
; Director after this call and stay the WaveDef's.
REGION_RUN_FN_WAVE_ARM  = 2
REGION_WAVE_INDEX       = $80F7         ; src/c/director.c STATE_WAVE_CURSOR
REGION_LEVEL_ID         = $A603         ; the level image's id byte (src/c/campaign.c LEVEL_ID)
; VS65-167 (P3): the claim may also set the wave's member count. The Director
; loads it into the stepper (light_wave_remaining) only after this call
; (src/c/director.c director_c_try_event, STATE_WAVE_REMAINING); M3's armed
; path (m3_armed_path, written by the stock arm just before) may be dropped
; to M3_NO_PATH ($FF), so a pathed WaveDef admits pathless region Lights.
REGION_WAVE_REMAINING   = $80FC         ; src/c/director.c STATE_WAVE_REMAINING
; From the tick hook, for a live slot whose record is REGION_LIGHT_RECORD
; (light_slot names it): A = the tick's action - 0 nothing, 1-3 fire that
; weapon class - exactly what m3_path_tick returns. The run retires a slot by
; clearing light_state[slot] and returning 0. It must write
; region_light_score[slot] (BCD) no later than the slot's first tick, and owns
; the slot's light_x, light_y, light_hp, light_fire_timer, light_burst_left
; (0 on the admission frame: the run's "fresh" mark) and light_loops.
REGION_RUN_FN_TICK      = 3
; From the look hook, when the kernel installs a pair whose key is a region
; look (REGION_LOOK_KEY | n): Y = the pair's last byte past REGION_LIGHT_GLYPHS
; (16k + 15). The run copies its look n there, 16 bytes down to 16k, and
; answers C=0; C=1 (no such look) copies nothing. Either way the hook then
; skips the kernel's payload copy.
REGION_RUN_FN_LOOK      = 4
REGION_LIGHT_GLYPHS     = $4400 + 120 * 8   ; CHARSET + the Light pairs' first glyph (asserted in main)

; A region Light's record: the slot's light_archetype is the Raider's offset,
; which no stock Light can carry (the level compiler admits only Light-class
; records into Light slots; boss escorts are Light records too). Admission,
; the token, the pair and the pool are the stock light_admit's.
REGION_LIGHT_RECORD     = 0
; A region look's key: $C0 | n. Bit 7 takes the kernel's payload-look branch,
; where the resident look hook resolves it; bits 4-5 are 0, so the M3 skin
; reads the "own art" HP byte (always 0: inherit) - the run sets the HP.
REGION_LOOK_KEY         = $C0

; The loader rides in the tail of each region's summary art run, which the
; summary reads to $7810 earlier in the same START GAME (SUMMARY_STAGING).
; SUMMARY_ART_TAIL_OFFSET is the art run's fixed layout length (744 B); the
; build checks it against the art layout and the 896-B run.
SUMMARY_ART_TAIL_OFFSET = 744
SUMMARY_REGION_LOAD     = $7810 + SUMMARY_ART_TAIL_OFFSET          ; $7AF8
SUMMARY_REGION_BYTES    = 7 * 128 - SUMMARY_ART_TAIL_OFFSET        ; 152
