; ============================================================================
; Void Strike 65 — resident direct-SIO sector reader (roadmap 4.3)
; ============================================================================
;
; Owner decision W: the between-levels reader is DIRECT SIO. It calls no OS
; routine and takes no vector. `sei` is already set for the life of the
; runtime and NMIEN is 0 while this runs, so the whole reader is polled.
;
; Implemented from the Altirra Hardware Reference Manual 2026-01-02 edition,
; chapter 9 (SIO bus) and section 5.6 (POKEY serial port). No third-party SIO
; source was transcribed. The protocol facts this file depends on, each with
; its citation, are recorded in docs/diagnostics/sio-protocol-facts.md; the
; register contract is plan-4.3-sector-reader.md §1.1 as corrected by [C1],
; [C2] and [C3] there, which were measured, not assumed — see
; docs/diagnostics/sio-register-probe-2026-09-20.json.
;
; One device (D1:), standard speed, whole sectors into the page-aligned level
; buffer or, since M5a-S1, into an overlay run's destination (slot A is not
; page-aligned: (sr_dst),y pays one cycle on a page crossing against a
; ~900-cycle byte margin). Runs only at a level boundary with gameplay torn
; down. Since M5a-S2 it names the one sector the game ever writes, the save
; record (SAVE_RECORD_SECTOR, docs/plans/m5-loading-boss.md §4.8.4, owner
; answer Q16; the write itself is the $0500 module's, built on the primitives
; exported below), and it is the resident half of the level-summary screen: the stat hooks the
; gameplay frame reaches through the fixed vectors below, the two transitions
; that hand the screen to the $0500 module, and the music and the summary's
; clock ticking inside the one timing primitive.

; Main-link entry points, generated after main.s links (plan 4 [C5]).
.include "main-abi.inc"
; M5a-S1: the capital vector table's window address and entry count.
.include "director-abi.inc"
; M5a-S2: the stat block, the summary module's entries and its layout.
.include "level-summary-abi.inc"
.include "campaign-abi.inc"
.include "campaign-labels.inc"
; The Light kernel's linked entries and cold guard (it links before the reader).
.include "light-kernel-labels.inc"
.include "life-capsule-layout.inc"
; PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT; CAPITAL_HULL_STATE_COMPLETE.
.include "fighter-weapons.inc"
.include "capital-hulls.inc"
; GAMEPLAY_MUSIC_TICK: the per-level music player, ticked inside the serial wait.
.include "gameplay-music-abi.inc"

; ---------------------------------------------------------------------------
; Hardware. The game defines none of these: it has never written IRQEN, SKCTL,
; SEROUT or PBCTL, so the equates live here rather than costing MAIN anything.
; ---------------------------------------------------------------------------
TRIG0           = $D010
COLPF1          = $D017
COLPF2          = $D018
COLBK           = $D01A
GRACTL          = $D01D
DMACTL          = $D400
DLISTL          = $D402
DLISTH          = $D403
CHBASE          = $D409
NMIEN           = $D40E

SCREEN           = $4000
FRONTEND_CHARSET = $4800
CH_FRONT_SPACE   = 0
CH_FRONT_DASH    = 37

; Failure- and title-screen rows (ANTIC 2, 40 columns).
LOADER_TITLE_ROW  = SCREEN + 2 * 40 + 13
LOADER_STATUS_ROW = SCREEN + 5 * 40 + 12    ; centres the 16-char failure line
LOADER_TEXT_ROW   = SCREEN + 8 * 40 + 1
LOADER_PROMPT_ROW = SCREEN + 20 * 40 + 15
; M5a-S2: the per-sector animation draws on the summary layout's own row; on
; the plain title screen of a session's first read it is the same cells.
LOADER_ANIM_ROW   = SUMMARY_ANIMATION_ROW

DIRECTOR_STATE_FLAGS = $80FE
DIRECTOR_FLAG_COMPLETE = $01
DAMAGE_PLAYER_PROJECTILE = 0
RAIDER_SLOT_COUNT = 2

PBCTL           = $D303         ; PIA port B control; CB2 is the command line
AUDF3           = $D204
AUDC3           = $D205
AUDF4           = $D206
AUDC4           = $D207
AUDCTL          = $D208
SKRES           = $D20A         ; write: clears SKSTAT bits 5-7
SEROUT          = $D20D         ; write
SERIN           = $D20D         ; read
IRQEN           = $D20E         ; write
IRQST           = $D20E         ; read; an asserted bit reads 0
SKCTL           = $D20F         ; write
SKSTAT          = $D20F         ; read
WSYNC           = $D40A
VCOUNT          = $D40B

; ---------------------------------------------------------------------------
; Protocol constants (HRM ch.9 pp.217-219)
; ---------------------------------------------------------------------------
SIO_DEVICE_D1   = $31           ; disk drives are $31-$3F; D1: is $31
SIO_CMD_READ    = $52           ; 'R'
SIO_ACK         = $41           ; 'A'
SIO_NAK         = $4E           ; 'N'
SIO_COMPLETE    = $43           ; 'C'
SIO_ERROR       = $45           ; 'E'

; SKCTL clock modes. [C1] The plan specified a single $13 for both directions.
; $13 is mode %001, whose OUTPUT clock is the external clock — a line nothing
; on a standard SIO bus drives — so a command frame written to SEROUT in that
; mode never reaches the wire. HRM §5.6 Table 10 gives the modes and Figure 9
; captures both values by name. Measured: with $13 a mounted ATR answers
; silence, byte-identical to having no disk at all.
SKCTL_TRANSMIT  = $23           ; mode %010 + keyboard scan/debounce
SKCTL_RECEIVE   = $33           ; mode %011, asynchronous receive
SKCTL_RESET     = $00           ; full serial reset (HRM §5.6 p.117)
; fix/hardware-audio: the rest value was $13 until 2026-10-10. Bit 4
; (asynchronous receive) holds timers 3 and 4 in reset on a real POKEY while no
; start bit arrives, which silenced every channel-3/4 voice after a load. Every
; operation above writes its own mode before it uses the port, so the rest value
; serves only the audio: $03, keyboard scan and debounce, serial mode %000.
SKCTL_REST      = $03           ; what the reader leaves behind; bit 4 clear

IRQ_SERIN       = $20           ; bit 5, latched: a byte is in SERIN
IRQ_SEROUT_RDY  = $10           ; bit 4, latched: SEROUT free for the next byte
IRQ_XMTDONE     = $08           ; bit 3, NOT latched: shift register idle

; [C2] Bit 7 is the serial framing error and bit 5 the serial overrun; both
; read 0 when the error is present. Bit 6 is the KEYBOARD overrun — the plan's
; $C0 mask watched the keyboard, not the wire. HRM §5.6 n.21 footnotes this
; exact confusion.
SKSTAT_OK_MASK  = $A0

PBCTL_COMMAND   = $34           ; CB2 low  — command line asserted
PBCTL_IDLE      = $3C           ; CB2 high — command line released

; ---------------------------------------------------------------------------
; Status codes returned in A
; ---------------------------------------------------------------------------
SR_OK             = 0
SR_NO_DEVICE      = 1           ; no ACK, twice: absent, off or busy drive
SR_WIRE_EXHAUSTED = 2           ; three failed attempts on one sector
SR_DEVICE_ERROR   = 3           ; $45 at the C/E position; no retry
SR_BAD_IMAGE      = 4           ; clean read, wrong header

; ---------------------------------------------------------------------------
; Budgets, in PAL frames. VCOUNT edges are the only clock (plan §2): 20 ms
; resolution, independent of DMA, IRQ and audio. A budget of N guarantees at
; least (N-1) x 20 ms and at most N x 20 ms.
; ---------------------------------------------------------------------------
BUDGET_TX         = 2           ; each transmit step
BUDGET_ACK        = 3           ; >= 40 ms against a 16 ms device deadline
BUDGET_COMPLETE   = 200         ; 4.0 s: a 1050 retries internally for 2-3 s
BUDGET_DATA       = 2           ; each received data byte
; fix/hardware-boot R7 (docs/diagnostics/hardware-boot.md §3.2): after a failed
; attempt the drive may still be sending the rest of a data frame - 129 bytes,
; 67.8 ms at 19040 baud. A retry's command sent into it goes unheard, reads as
; silence and spends one of the load's two device probes. 5 frames guarantee
; 80 ms of quiet (was 2: 20 ms).
BUDGET_SETTLE     = 5           ; after a failed attempt

SECTOR_BYTES      = 128
MAX_LEVEL_SECTORS = 16          ; the level buffer is 2,048 B (Q-1, 2026-09-23)
; M5a-S2: the image's first five sectors are the header and the gameplay music
; block; the level read lands them last (§4.8.1, the tail-first order).
LEVEL_HEAD_SECTORS = 5
; The record's one sector (§4.8.4, Q16). The write path that uses it lives in
; the $0500 summary module (src/hybrid/level-summary.s, owner 2026-10-03: the
; reader has no room); it takes the sector from here and nowhere else.
SAVE_RECORD_SECTOR = 599
SAVE_RECORD_ENTRY  = 7                      ; = OVERLAY_SAVE_RECORD, asserted below
; audit-hardening (AUD-01): the disk's identity sector, the one before the
; record. The build writes it; the game only reads it (directory entry 9).
IDENTITY_SECTOR    = 598
WIRE_ATTEMPTS     = 3
DEVICE_PROBES     = 2

LEVEL_BUFFER         = $A600
LEVEL_MAGIC_0        = 'V'
LEVEL_MAGIC_1        = 'S'
LEVEL_FORMAT_VERSION = 1
LEVEL_MAX_ID         = 16

; ---------------------------------------------------------------------------
; State
; ---------------------------------------------------------------------------
.segment "READER_ZP": zeropage
sr_dst:             .res 2      ; destination pointer, (zp),y into the buffer

.segment "READER_BSS"
sr_requested_id:    .res 1
sr_attempts:        .res 1      ; wire attempts left on this sector
sr_probes:          .res 1      ; no-device probes left for the whole load
sr_frames_left:     .res 1
sr_vcount_last:     .res 1
sr_mask:            .res 1
sr_sector_lo:       .res 1
sr_sector_hi:       .res 1
sr_sectors_left:    .res 1
sr_sector_total:    .res 1
sr_status:          .res 1
sr_checksum:        .res 1
sr_rx_byte:         .res 1
sr_rx_status:       .res 1
sr_scratch:         .res 1
sr_anim:            .res 1      ; animation phase / small multiply scratch
sr_frame:           .res 5      ; the five-byte command frame

.segment "SECTOR_READER"

; ===========================================================================
; Fixed entry vectors at $A000. main.s reaches the reader through these
; addresses alone, so the two links need no generated include in that
; direction and the START GAME hook stays an operand-only change: the
; `jmp start_gameplay` at main.s:1544 becomes `jmp SECTOR_READER_ENTRY`,
; three bytes either way. The order is frozen; append, never reorder.
; ===========================================================================
sector_reader_vectors:
        jmp sector_reader_start_gameplay        ; $A000 — the START GAME hook
        jmp sector_reader_load                  ; $A003 — A = level id (4.9)
        jmp sector_reader_read_run              ; $A006 — X = overlay run (M5a, Q11)
        jmp sector_reader_drain_ready           ; $A009 — reserved for 4.9
        ; M5a-S2: the stat hooks (§4.8.2). Every caller is an operand-only
        ; re-point in a full segment (main's pre-wait fighter call, the Light
        ; PairShot hit and kill refresh; LIGHT_CODE, BROADSIDE and PICKUP_CODE in
        ; main), so the hooks live here, behind fixed addresses, and nothing in
        ; those segments or in the hot kernel moved.
        jmp stats_fighter_frame                 ; $A00C — pre-wait, fighter frames
        jmp stats_capital_frame                 ; $A00F — capital frames; the level's end
        jmp stats_kill                          ; $A012 — a kill's HUD refresh
        jmp stats_debris_shot                   ; $A015 — a debris destroyed by a shot
        jmp stats_debris_contact                ; $A018 — a debris destroyed by contact
        jmp stats_light_hit                     ; $A01B — a Light hit by a PairShot

.assert sector_reader_vectors = $A000, error, "the sector reader vectors must sit at $A000"
.assert sector_reader_vectors + 12 = SECTOR_READER_STATS_FIGHTER && sector_reader_vectors + 27 = SECTOR_READER_STATS_LIGHT_HIT, error, "the stat vectors moved off their ABI addresses"

; ===========================================================================
; The START GAME boundary (plan 5). Entered from the frontend, so the state
; being torn down is the menu's. Nothing here needs to survive: start_gameplay
; rebuilds display lists, charset base, PMG, palette, DLI vector and NMIEN
; from scratch, which is why the reader can own POKEY outright and why the
; loader-mode display can be DLI-free.
; ===========================================================================
sector_reader_start_gameplay:
.assert sector_reader_start_gameplay = CAMPAIGN_START_READER, error, "Campaign reader start moved"
        jsr sector_reader_blank
        jsr music_stop                  ; the menu theme off, every channel silent
        ; The stat block starts every level at zero (§4.8.2).
        lda #$00
        ldx #(STATS_BLOCK_END - STATS_SHOTS - 1)
@clear:
        sta STATS_SHOTS,x
        dex
        bpl @clear
        jsr sector_reader_ensure_summary
        bcs @failed

        ; Roadmap 4.6 step 2, the debug route (plan §7). A review build made
        ; with --level=N[:sector=M] assembles this file with -D LEVEL_DEBUG_ID
        ; Legacy debug disks start at their effective ID. A campaign-start
        ; diagnostic selects its first ID with the same vector.
.ifdef LEVEL_DEBUG_ID
        lda #LEVEL_DEBUG_ID
.else
        lda #$01                        ; cold retail NEW GAME
.endif
        ; The summary screen (§4.8.1, Q17): the level's best and an empty panel
        ; while the art, the capital restore (variant (b), Q6), the save record
        ; and the level image land behind it. New Game waits for fresh FIRE
        ; after the minimum. Carry uses the FIRE already accepted at results.
        jsr campaign_start
        jmp start_gameplay
@failed:
        jmp sector_reader_failure_screen

; Display, DLIs and PMG off; NMIEN = 0. Both transitions start here.
sector_reader_blank:
        lda #$00
        sta DMACTL
        sta GRACTL
        ; Every caller hands the machine over - START GAME, the level's end,
        ; the boss entry - so the hit SFX gives channel 2 back here: nothing
        ; advances its timer until gameplay runs again, and gm_publish leaves
        ; channel 2 to a live hit (fix/audit-m5, M5-03: a hit a frame before
        ; the boss entry muted the theme's lead through the banner and the
        ; load). The level's end cleared it itself until now.
        sta hit_timer
        jsr clear_pmg_graphics_latches  ; also stores NMIEN = 0
        jmp clear_pmg

; ===========================================================================
; M5a-S2: the level's end (§4.8.5, decision 30). Reached from the capital-frame
; hook once the Director has completed the level and the terminal COMPLETE has
; been held LEVEL_END_HOLD_FRAMES, or by the boss destruction handoff. The
; checked campaign module then transfers control to the next screen.
; ===========================================================================
sector_reader_level_end:
        ldx #$FF                        ; nothing below the main loop returns
        txs
        jsr $8656                       ; L2_DISARM: actual gameplay exit
        ; The SFX and the engine bed stop; the finished level's music (channels
        ; 1 and 2) keeps playing through the summary, on its own clock again.
        lda #$00
        sta AUDC3
        sta AUDC4
        sta AUDCTL                      ; channel 2 is the music's: blank took the hit's
        jsr sector_reader_ensure_summary
        bcs @failed
        jsr campaign_end                ; transfers to START, GAME OVER or menu
@failed:
        jmp sector_reader_failure_screen

; The summary and campaign modules, once per session. RESET reloads the
; reader image with the flag clear. Mark the pair resident after both folds
; pass. C=0 resident; C=1, A=status.
; Owner review (2026-10-03): while the module lands, the screen shows the
; START GAME summary's top line alone, at its scanline (row 0 of the frontend
; text list, scanline 32), column and luminance, so the summary arriving reads
; as its picture and panel filling in. The dotted row waits for the module.
sector_reader_ensure_summary:
        lda sr_summary_resident
        bne @resident
        lda #<sr_engaging_record
        ldx #>sr_engaging_record
        jsr sector_reader_show_records
        ldx #OVERLAY_SUMMARY_CODE
        jsr CAMPAIGN_LOAD_GUARD
        bcs @done
        inc sr_summary_resident
@resident:
        clc
@done:
        rts

; ===========================================================================
; M5a-S1: put the capital group back into slot A, then its vector table back
; into the window. C=0 done and the flag cleared; C=1, A=status otherwise.
; ===========================================================================
; M5a-S2: the summary's call, in its read order (§4.8.1): art, then this.
sector_reader_restore_if_overlaid:
        lda sr_slot_a_overlaid
        bne sector_reader_restore_capital
        clc
        rts

sector_reader_restore_capital:
        ldx #OVERLAY_CAPITAL_SLOT_A
        jsr sector_reader_read_run
        bcs @done
        ldx #(CAPITAL_VECTOR_COUNT * 3 - 1)
@table:
        lda capital_vector_image,x
        sta CAPITAL_VECTOR_TABLE,x
        dex
        bpl @table
        lda #$00
        sta sr_slot_a_overlaid
        clc
@done:
        rts

; ===========================================================================
; The plain screens (owner decision O, plan 6): the title while a session's
; first read lands the summary module, and the failure screen.
;
; No new display path: frontend_text_display_list is the ANTIC 2 screen the
; confirmation and pause screens already use, FRONTEND_CHARSET survives
; gameplay, and the text goes through render_frontend_data. NMIEN stays 0.
; ===========================================================================
; Shared by the interim and failure screens: A/X = the record list; render,
; then bring the display up on a frame boundary.
sector_reader_show_records:
        sta frontend_data_ptr
        stx frontend_data_ptr+1
sector_reader_publish_screen:
        lda #>FRONTEND_CHARSET
        sta CHBASE
        lda #<frontend_text_display_list
        sta DLISTL
        lda #>frontend_text_display_list
        sta DLISTH
        lda #$0C                        ; the summary's text luminance (owner review; $xC, VS65-123)
        sta COLPF1
        lda #$00                        ; black hue/background
        sta COLPF2
        sta COLBK
        sta NMIEN                       ; DLI-free: nothing to service
        jsr render_frontend_data        ; clears the screen, then draws
        jsr wait_frame_start
        lda #$22                        ; normal playfield DMA, no PMG
        sta DMACTL
        rts

; ===========================================================================
; The failure screen (plan 3 and 6).
;
; Built before the animation on purpose: a reader that exhausts its retries
; and leaves the player on a frozen loader screen is worse than one that never
; existed. This is the way out, so it is the part that does not get trimmed.
; A is the status code on entry; it never returns.
; ===========================================================================
sector_reader_failure_screen:
        sta sr_status
        ; VS65-73 (owner fix F1): blank GTIA/PMG before drawing. The two
        ; post-kill boss reads (720-, 724-) fail with GRACTL $03 and the ship's
        ; GRAFP0 latched and reached here without sector_reader_blank: a
        ; full-height P0 column beside the text. The wire needs nothing more:
        ; every failure arrives from sector_reader_read_sectors, which has
        ; already quiesced on both exits, or from a check or a missing-region
        ; branch with no command since that quiesce. Same 3 bytes as the old
        ; jsr sector_reader_quiesce, so no address and no record sector moves.
        jsr sector_reader_blank          ; DMACTL, GRACTL, NMIEN, GRAF*, PMG = 0

        ; Replace the AI line with the two-word reason for this status.
        lda sr_status
        cmp #SR_BAD_IMAGE + 1
        bcc :+
        lda #SR_WIRE_EXHAUSTED           ; an unknown code reads as a wire fault
:
        sec
        sbc #$01                         ; status 1..4 -> reason 0..3
        ; index x 10
        asl
        sta sr_anim
        asl
        asl
        clc
        adc sr_anim
        tay
        ldx #$00
@reason:
        lda failure_reasons,y
        sta failure_reason_slot,x
        iny
        inx
        cpx #10
        bne @reason

        lda #<failure_records
        ldx #>failure_records
        jsr sector_reader_show_records

        jsr sector_reader_wait_for_fire
        jmp quit_gameplay_to_menu

; Wait for a clean press: release first, so the FIRE that started the game
; cannot dismiss the screen it just produced.
sector_reader_wait_for_fire:
@release:
        jsr wait_frame_start
        lda TRIG0
        beq @release
@press:
        jsr wait_frame_start
        lda TRIG0
        bne @press
        rts

; The per-sector animation step lives in the summary module since the owner
; review (SUMMARY_ANIMATE, level-summary.s): it draws on the summary's row,
; and the module is resident whenever a read should show it.

; Reserved for roadmap 4.9: the level-to-level boundary predicate. The drain
; clause itself is sector_c_drain_clear in the arena (step 5); this vector
; exists so 4.9 can reach it at a fixed address without relinking.
sector_reader_drain_ready:
        rts

; ===========================================================================
; sector_reader_read_run(X = overlay directory index) — vector $A006
;
;   C=0, A=SR_OK        the run's sectors are at its destination and the run
;                       checks against its expected value
;   C=1, A=status       a wire, device or directory failure, or SR_BAD_IMAGE
;                       for a run that does not check (another disk, a damaged
;                       one); the destination may hold part or all of the run,
;                       so the caller must not run or use it
;
; The same sector loop as a level read, with the start, count and destination
; taken from the build-generated overlay directory instead of LEVEL_BUFFER.
; Each sector's frame checksum is the wire's check; audit-hardening (AUD-02,
; owner Q1): the run as a whole is the disk guard's (src/hybrid/disk-guard.s),
; except the record (entry 7), which the game writes.
; ===========================================================================
sector_reader_read_run:
        jmp $866C                       ; L2_LOAD_GUARD, checks displaced bound
        nop                             ; retain all subsequent reader addresses
sector_reader_read_run_inline:
        txa                             ; index x 5
        asl
        asl
        sta sr_scratch
        txa
        clc
        adc sr_scratch
        tay
        lda overlay_directory+2,y       ; sector count; 0 = not on this disk
        beq @bad
        sta sr_sectors_left
        lda overlay_directory,y
        sta sr_sector_lo
        lda overlay_directory+1,y
        sta sr_sector_hi
        lda overlay_directory+3,y
        sta sr_dst
        lda overlay_directory+4,y
        sta sr_dst+1
        jmp sector_reader_run_checked   ; X = the entry, kept above
@bad:
        jmp sector_reader_report_bad_image

; ===========================================================================
; sector_reader_load(A = level id, 1..LEVEL_MAX_ID)
;
;   C=0, A=SR_OK        the buffer holds the requested image
;   C=1, A=status       nothing usable in the buffer
;
; The reader owns POKEY from entry until it returns and leaves AUDCTL = 0,
; IRQEN = 0, SKCTL = $03, PBCTL = $3C behind it. Audio must already be silent.
; ===========================================================================
.export sector_reader_load
sector_reader_load:
        sta sr_requested_id

        ; Medium-agnostic resident skip (owner decision 1): if the buffer
        ; already holds this image — the XEX carries level 1 as an XEX-only
        ; block — no command frame is ever sent.
        jsr sector_reader_lookup
        bcc @known
        jmp sector_reader_report_bad_image
@known:
        jsr sector_reader_resident_hit
        bcs @have_directory
        jmp sector_reader_report_ok
@have_directory:
        ; M5a-S2 (§4.8.1, §4.8.6): the tail first - sectors 6..N, the hull block,
        ; the LevelDef pages and the geometry - while the music block in sectors
        ; 1-5 may still be playing; then the head. The header is in the head, so
        ; a load cut short never validates.
        lda #0
        jsr sector_reader_begin_level_tail
        nop
        beq @head                       ; five sectors or fewer: no tail
        bcc @head
        sta sr_sectors_left
        lda sr_sector_lo
        clc
        adc #LEVEL_HEAD_SECTORS
        sta sr_sector_lo
        bcc :+
        inc sr_sector_hi
:
        lda #<(LEVEL_BUFFER + LEVEL_HEAD_SECTORS * SECTOR_BYTES)
        sta sr_dst
        lda #>(LEVEL_BUFFER + LEVEL_HEAD_SECTORS * SECTOR_BYTES)
        sta sr_dst+1
        jsr sector_reader_read_sectors
        bcs sector_reader_load_done
        ; The music block is about to be overwritten: stop the player first
        ; (the summary restarts it once the new block has landed).
        lda MUSIC_ACTIVE
        beq :+
        jsr music_stop_gameplay
:
        jsr sector_reader_lookup        ; the head's start and the total again
@head:
        lda sr_sector_total
        cmp #LEVEL_HEAD_SECTORS
        bcc :+
        lda #LEVEL_HEAD_SECTORS
:
        sta sr_sectors_left
        lda #<LEVEL_BUFFER
        sta sr_dst
        lda #>LEVEL_BUFFER
        sta sr_dst+1
        jsr sector_reader_read_sectors
        bcs sector_reader_load_done
        jmp sector_reader_validate
sector_reader_load_done:
        rts

; sr_sectors_left sectors from sr_sector_lo/hi into (sr_dst), retries and the
; no-device probes included. C=0, A=SR_OK; C=1, A=status. Shared by the level
; read and the overlay run read (M5a-S1).
sector_reader_read_sectors:
        lda #DEVICE_PROBES
        sta sr_probes

@sector:
        lda #WIRE_ATTEMPTS
        sta sr_attempts
@attempt:
        jsr sector_reader_read_sector
        bcc @sector_done

        cmp #SR_DEVICE_ERROR
        beq @fail                       ; no retry: owner decision 3
        cmp #SR_NO_DEVICE
        beq @silence

        ; Wire class: the link lost a byte and a retry usually succeeds.
        jsr sector_reader_settle
        dec sr_attempts
        bne @attempt
        lda #SR_WIRE_EXHAUSTED
        jmp @fail

        ; A drive that never answers is its own class with its own budget: a
        ; probe does not consume one of the sector's wire attempts.
@silence:
        jsr sector_reader_settle
        dec sr_probes
        bne @attempt
        lda #SR_NO_DEVICE
@fail:
        sta sr_status
        jsr sector_reader_quiesce
        lda sr_status
        sec
        rts

@sector_done:
        clc
        lda sr_dst
        adc #SECTOR_BYTES
        sta sr_dst
        bcc :+
        inc sr_dst+1
:
        jsr sector_reader_next_sector   ; audit-hardening: the fold, then inc sr_sector_lo
        bne :+
        inc sr_sector_hi
:
        ; Owner review: nothing until the module is in - the interim screen of
        ; a session's first START GAME shows its top line alone.
        lda sr_summary_resident
        beq :+
        jsr SUMMARY_ANIMATE
:
        dec sr_sectors_left
        bne @sector

        jsr sector_reader_quiesce
        lda #SR_OK
        clc
        rts

sector_reader_report_ok:
        lda #SR_OK
        sta sr_status
        clc
        rts

sector_reader_report_bad_image:
        lda #SR_BAD_IMAGE
        sta sr_status
        sec
        rts

; ===========================================================================
; One sector into (sr_dst).
;   C=0                 128 bytes landed and the frame checksum matched
;   C=1, A=status       SR_NO_DEVICE / SR_DEVICE_ERROR / SR_WIRE_EXHAUSTED
;                       (the last as a wire-class marker; the caller counts)
; ===========================================================================
sector_reader_read_sector:
        jsr sector_reader_pokey_setup
        lda #SIO_CMD_READ
        jsr sector_reader_send_command
        bcs sector_reader_rs_wire
        jsr sector_reader_begin_receive

        ; --- command acknowledgement (HRM ch.9 step 2) ---
        lda #BUDGET_ACK
        jsr sector_reader_receive_byte
        bcs sector_reader_rs_ack_failed
        cmp #SIO_ACK
        bne sector_reader_rs_wire                       ; NAK, or anything that is not an ACK
        ; --- command result (HRM ch.9 step 5) ---
        lda #BUDGET_COMPLETE
        jsr sector_reader_receive_byte
        bcs sector_reader_rs_wire
        cmp #SIO_COMPLETE
        beq sector_reader_rs_data
        cmp #SIO_ERROR
        beq sector_reader_rs_device
        bne sector_reader_rs_wire

sector_reader_rs_ack_failed:
        ; A=0 silence, A=1 framing or overrun. Only silence is "no device":
        ; a garbled ACK means the drive is there and the link is bad.
        cmp #$00
        beq sector_reader_rs_no_device
        bne sector_reader_rs_wire

        ; --- data frame (HRM ch.9 step 6) ---
        ;
        ; The protocol specifies a minimum gap before the result byte but none
        ; between the result byte and the first data byte, and the emulator
        ; sends them back to back. sector_reader_receive_byte re-arms the
        ; input latch before it returns, so the receiver is armed ahead of the
        ; wire and never decides anything between two bytes.
sector_reader_rs_data:
        lda #$00
        sta sr_checksum
        ldy #$00
sector_reader_rx_loop:
        lda #BUDGET_DATA
        jsr sector_reader_receive_byte
        bcs sector_reader_rs_wire
        sta (sr_dst),y
        clc
        adc sr_checksum
        adc #$00                        ; carry wrap-around (HRM ch.9 p.217)
        sta sr_checksum
        iny
        cpy #SECTOR_BYTES
        bne sector_reader_rx_loop
sector_reader_rx_loop_end:

        lda #BUDGET_DATA
        jsr sector_reader_receive_byte
        bcs sector_reader_rs_wire
        cmp sr_checksum
        bne sector_reader_rs_wire
        clc
        rts

sector_reader_rs_wire:
        lda #SR_WIRE_EXHAUSTED
        sec
        rts
sector_reader_rs_device:
        lda #SR_DEVICE_ERROR
        sec
        rts
sector_reader_rs_no_device:
        lda #SR_NO_DEVICE
        sec
        rts

; ===========================================================================
; Send the five-byte command frame for the command in A. C=1 if a transmit
; step timed out. The command line is released on both paths.
; ===========================================================================
sector_reader_send_command:
        jsr sector_reader_build_frame

        lda #SKCTL_TRANSMIT             ; [C1] $23, not $13
        sta SKCTL
        lda #PBCTL_COMMAND
        sta PBCTL

        ; [C3] HRM ch.9 step 1, first delay: 750-1600 us for the peripheral to
        ; notice the command line before the first byte. The plan omitted this
        ; window entirely. WSYNC rather than counted cycles because ANTIC DMA
        ; stretches a counted loop by up to ~35% under a live display; 16 PAL
        ; lines ~ 1028 us sits inside the window with margin at both ends.
        ldx #16
@pre:
        sta WSYNC
        dex
        bne @pre

        ldy #$00
sector_reader_tx_loop:
        lda sr_frame,y
        jsr sector_reader_tx_byte
        bcs sector_reader_tx_failed
        iny
        cpy #$05
        bne sector_reader_tx_loop
sector_reader_tx_loop_end:

        jsr sector_reader_tx_done
        bcs sector_reader_tx_failed

        ; HRM ch.9 step 1, second delay: 650-950 us before the line is raised.
        ; 12 stores = 11-12 full PAL lines = 707-771 us.
        ldx #12
@post:
        sta WSYNC
        dex
        bne @post

        lda #PBCTL_IDLE
        sta PBCTL
        clc
        rts
sector_reader_tx_failed:
        lda #PBCTL_IDLE
        sta PBCTL
        sec
        rts

; One byte out: drop the out-ready latch, re-arm it, so the wait observes THIS
; byte and not the previous one (bits 5 and 4 are latched); the first write
; primes and does not wait. C=1 on timeout. Y is preserved.
sector_reader_tx_byte:
        tax
        lda #IRQ_SERIN
        sta IRQEN
        lda #IRQ_SERIN|IRQ_SEROUT_RDY
        sta IRQEN
        stx SEROUT
        ldx #IRQ_SEROUT_RDY
        lda #BUDGET_TX
        jmp sector_reader_wait_serial

; HRM §5.6 warning: wait for output READY before output COMPLETE, or a
; momentarily idle shift register reports complete after SEROUT has already
; been reloaded. tx_byte has waited READY; this waits COMPLETE.
sector_reader_tx_done:
        ldx #IRQ_XMTDONE
        lda #BUDGET_TX
        jmp sector_reader_wait_serial


; ===========================================================================
; Receive one byte.  A = frame budget on entry.
;   C=0, A = the byte
;   C=1, A = 0 timeout (silence) | 1 framing or overrun
; ===========================================================================
sector_reader_receive_byte:
        ldx #IRQ_SERIN
        jsr sector_reader_wait_serial
        bcs @timeout

        lda SKSTAT
        sta sr_rx_status
        lda SERIN
        sta sr_rx_byte

        ; Resetting the IRQST bit-5 latch IS the acknowledgement of the byte,
        ; and an overrun is not detected at all while the interrupt is
        ; unarmed (HRM §5.6 "Overrun errors"). Do it before deciding anything.
        lda #$00
        sta IRQEN
        lda #IRQ_SERIN
        sta IRQEN
        sta SKRES                       ; the overrun bit is sticky until this

        lda sr_rx_status
        and #SKSTAT_OK_MASK             ; [C2] $A0: bit 7 framing, bit 5 overrun
        cmp #SKSTAT_OK_MASK
        bne @bad
        lda sr_rx_byte
        clc
        rts
@bad:
        lda #$01
        sec
        rts
@timeout:
        lda #$00
        sec
        rts

; ===========================================================================
; wait_serial — the one timing primitive.
;   X = IRQST mask, A = frame budget.  C=0 when the bit goes low, C=1 on
;   timeout.  Y is preserved; the receive and transmit loops rely on that.
;
; VCOUNT decreases exactly once per PAL frame, at the wrap past line 312, so
; "new < last" is a frame edge whatever the display is doing. This is the
; project's only timing primitive and the whole PAL gate already rests on it.
; ===========================================================================
sector_reader_wait_serial:
        stx sr_mask
        sta sr_frames_left
        ; M5a-S2: sr_vcount_last still holds what the previous wait saw last. A
        ; wrap since then fell between two waits - between bytes, between
        ; sectors - and is ticked here, so the music and the summary's clock
        ; lose no frame to the gaps; the budget starts fresh either way.
        lda VCOUNT
        cmp sr_vcount_last
        sta sr_vcount_last
        bcs @poll
@attract_sio_tick_first:
        jsr sector_reader_frame_tick
@poll:
        lda IRQST
        and sr_mask
        beq @asserted
        lda VCOUNT
        cmp sr_vcount_last
        sta sr_vcount_last              ; STA does not disturb the compare
        bcs @poll                       ; rose or held: still the same frame
@attract_sio_tick_poll:
        jsr sector_reader_frame_tick    ; it wrapped: one frame gone
        dec sr_frames_left
        bne @poll
        sec
        rts
@asserted:
        clc
        rts
.assert @attract_sio_tick_poll - @attract_sio_tick_first = $16, error, "Attract SIO poll pin moved"
attract_sio_tick_first = @attract_sio_tick_first
attract_sio_tick_poll = attract_sio_tick_first + $16
.export attract_sio_tick_first, attract_sio_tick_poll

; M5a-S2 (§4.8.6 (a)): every frame edge the reader waits through advances the
; summary's clock and ticks the gameplay music if it is playing - the finished
; level's block, still in the buffer. The reader's POKEY clock is channels 3+4
; at volume 0; the music owns 1 and 2 and never touches AUDCTL, whose $28
; leaves their 64 kHz base alone. The worst tick (336 cycles, GRA-2) is under
; the ~900-cycle gap between bytes, and the edge falls in the vertical blank,
; where ANTIC steals nothing. Y is preserved for the transmit and receive loops.
sector_reader_frame_tick:
        inc SUMMARY_FRAMES
        bne :+
        dec SUMMARY_FRAMES              ; saturate at 255
:
        lda MUSIC_ACTIVE
        beq @done
        tya
        pha
        jsr GAMEPLAY_MUSIC_TICK
        pla
        tay
@done:
        rts

; ===========================================================================
; M5a-S2: the stat hooks (§4.8.2, owner answers Q13 and Q14).
;
; The shot count is the per-frame scan Q13 chose, not an allocation hook in
; CODE. It counts active slots whose lifetime is $FF: allocate_player_fighter_
; projectile_at_slot stores exactly that, and update_fighter_projectiles (in
; handle_collisions, before the allocation in the same frame) decrements it
; before the next scan can look, so each shot is seen on its allocation frame
; and never again. A FREE -> ACTIVE edge test would miss a slot that a hit
; frees and the next shot refills in the same frame. The ACTIVE test matters:
; clear_player_fighter_projectiles (the player's death) zeroes ACTIVE and
; leaves the lifetime, so a shot wiped on its own allocation frame would leave
; a frozen $FF that every later scan saw again (MEASURED: 24 extra counts in
; director-complete-1). Such a shot never left the gun and is not counted: a
; shot is a PairShot still in its slot when its frame publishes. The scan runs once per
; frame on whichever publication path the frame takes: fighter frames after
; the line-238 fence (the kernel's publish vector), capital frames from the
; debris publish; both are chosen by FIGHTER_PROJECTILE_PUBLICATION_FRAME,
; latched once at the frame's start. ~110 cycles on a fighter frame, none of
; them before the fence (IC).
;
; Heavy hits are read back from the damage mailboxes the same frame filled:
; handle_collisions resets every source to DAMAGE_CLEANUP before the shots
; move, so a source of DAMAGE_PLAYER_PROJECTILE means this frame's PairShots,
; and the pending damage is how many (one unit each).
; ===========================================================================
stats_fighter_frame:
        ; Same six bytes, now called before the fixed publication wait. No
        ; simulation writer changes shot lifetimes or damage after this point.
        jsr LIFE_CAPSULE_COLOUR
        jmp stats_scan

stats_capital_frame:
        jsr stats_scan
        ; The level's end (§4.8.5): the Director has completed the level and
        ; the terminal COMPLETE - which the capital path publishes - has been
        ; seen for LEVEL_END_HOLD_FRAMES frames with the player alive. A
        ; capital sector's own COMPLETE has no FLAG_COMPLETE behind it.
        lda DIRECTOR_STATE_FLAGS
        lsr                             ; FLAG_COMPLETE -> C
        bcc @publish
        lda CAPITAL_SECTOR_STATE
        cmp #CAPITAL_HULL_STATE_COMPLETE
        bne @publish
        lda PLAYER_LIFECYCLE
        lsr                             ; DYING and GAME OVER are odd: hold
        bcs @publish
        inc STATS_END_HOLD
        lda STATS_END_HOLD
        cmp #LEVEL_END_HOLD_FRAMES
        bcc @publish
        jmp sector_reader_level_end
@publish:
        jmp entity_debris_publish

stats_scan:
        ldx #(PLAYER_FIGHTER_PROJECTILE_SLOT_COUNT - 1)
@shot:
        ldy FIGHTER_PROJECTILE_LIFETIME,x
        iny                             ; $FF: allocated this frame
        bne @next_shot
        lda FIGHTER_PROJECTILE_ACTIVE,x ; and still in its slot: a shot the
        beq @next_shot                  ; player's death wiped keeps $FF, frozen
        inc STATS_SHOTS
        bne @next_shot
        inc STATS_SHOTS+1
@next_shot:
        dex
        bpl @shot
        ldx #(RAIDER_SLOT_COUNT - 1)
@heavy:
        lda ENEMY_PENDING_SOURCE,x
        bne @next_heavy                 ; DAMAGE_PLAYER_PROJECTILE = 0
        lda ENEMY_PENDING_DAMAGE,x
        jsr stats_add_hits
@next_heavy:
        dex
        bpl @heavy
        rts

; A Heavy's and a Light's kill share their HUD refresh: add_archetype_score_
; tail and light_destroyed reach update_score_display through this vector.
; Inline, not a subroutine: a Heavy kill on a rotate frame is pinned at 850
; cycles of resolve_enemy_damage (tests/heavy-breakup.test.mjs); this costs
; the kill 14 (the vector's jmp, the inc, the branch, the jmp on).
stats_kill:
        inc STATS_KILLS
        bne :+
        inc STATS_KILLS+1
:
        jmp update_score_display

; Q14: a debris destroyed by a shot is one kill and three hits (it takes three);
; one destroyed by contact is a kill and no hit.
stats_debris_shot:
        lda #3
        jsr stats_add_hits
stats_debris_contact:
        inc STATS_KILLS
        bne :+
        inc STATS_KILLS+1
:
        jmp add_debris_score

; The PairShot path of light_shot only; the contact path calls the C hit
; directly. A and the flags C returns are left for the kernel to branch on.
stats_light_hit:
        lda #1
        jsr stats_add_hits
        jmp ENEMY_LIGHT_HIT

stats_add_hits:
        clc
        adc STATS_HITS
        sta STATS_HITS
        bcc :+
        inc STATS_HITS+1
:
        rts


; ===========================================================================
; audit-hardening (AUD-02, docs/plans/audit-hardening.md §3): the disk guard's
; two steps in the reader. They sit here, after the stat hooks, so that the
; read paths above keep their sizes and nothing a gameplay frame reaches - the
; hooks above - moves: read_run's last JMP and @sector_done's `inc
; sr_sector_lo` are their only call sites, the same bytes either way.
; ===========================================================================

; The rest of sector_reader_read_run: X = the directory entry, the start,
; count and destination already set. The run is read, folded and checked.
sector_reader_run_checked:
        jsr guard_begin                 ; X kept; the fold starts
        jsr sector_reader_read_sectors
        bcs @failed
        jmp guard_check
@failed:
        rts

; @sector_done's next-sector step: the accepted sector into the run's fold,
; then the increment it replaces, whose Z the caller's BNE reads.
sector_reader_next_sector:
        lda sr_checksum
        jsr guard_fold
        inc sr_sector_lo
        rts

; ===========================================================================
; Support
; ===========================================================================

; POKEY for 19040-baud SIO, receiver armed before the command goes out.
sector_reader_pokey_setup:
        lda #SKCTL_RESET
        sta SKCTL
        lda #$28                        ; ch3 at 1.79 MHz, ch3+ch4 linked
        sta AUDCTL
        sta AUDF3                       ; divisor $0028 (HRM §5.6 p.115)
        lda #$00
        sta AUDF4
        sta IRQEN
        lda #$A0                        ; pure tone, volume 0: silent clock
        sta AUDC3
        sta AUDC4
        lda #IRQ_SERIN|IRQ_SEROUT_RDY
        sta IRQEN
        rts

; Turn the port around after the command line is released.
sector_reader_begin_receive:
        lda #SKCTL_RECEIVE              ; [C1] $33
        sta SKCTL
        lda #$00
        sta IRQEN
        lda #IRQ_SERIN
        sta IRQEN
        sta SKRES
        rts

; A full serial reset plus BUDGET_SETTLE frames of quiet. A late ACK or the
; rest of a data frame arrives here, where SKCTL = $00 discards it; the quiet
; outlasts a whole data frame, so the next attempt's command does not go out
; while a drive that does not listen as it transmits is still sending (R7).
sector_reader_settle:
        lda #SKCTL_RESET
        sta SKCTL
        lda #$00
        sta IRQEN
        lda #BUDGET_SETTLE
        sta sr_frames_left
        lda VCOUNT
        sta sr_vcount_last
@wait:
        lda VCOUNT
        cmp sr_vcount_last
        sta sr_vcount_last
        bcs @wait
        dec sr_frames_left
        bne @wait
        rts

; Hand POKEY and the PIA back in a known state. start_gameplay re-establishes
; everything else from scratch, so nothing here needs to survive.
sector_reader_quiesce:
        lda #$00
        sta IRQEN
        sta AUDCTL
        lda #SKCTL_REST
        sta SKCTL
        lda #PBCTL_IDLE
        sta PBCTL
sector_reader_quiesce_done:             ; the boot repro reads SKCTL here
        rts

; The five-byte frame for the command in A and its carry wrap-around checksum
; (HRM ch.9 p.217).
sector_reader_build_frame:
        sta sr_frame+1                  ; the command, from the caller
        lda #SIO_DEVICE_D1
        sta sr_frame
        lda sr_sector_lo
        sta sr_frame+2
        lda sr_sector_hi
        sta sr_frame+3
        lda #$00
        clc
        ldy #$00
@sum:
        adc sr_frame,y
        adc #$00                        ; fold the carry back in
        iny
        cpy #$04
        bne @sum
        sta sr_frame+4
        rts

; Directory lookup: sr_requested_id -> sr_sector_lo/hi, sr_sector_total.
; C=1 for an id out of range or a level the build never placed.
sector_reader_lookup:
        lda sr_requested_id
        beq @bad
        cmp #LEVEL_MAX_ID+1
        bcs @bad
        sec
        sbc #$01
        sta sr_scratch                  ; index x3
        asl
        clc
        adc sr_scratch
        tay
        lda sector_reader_directory,y
        sta sr_sector_lo
        lda sector_reader_directory+1,y
        sta sr_sector_hi
        lda sector_reader_directory+2,y
        beq @bad                        ; count 0: no such level on this disk
        cmp #MAX_LEVEL_SECTORS+1
        bcs @bad
        sta sr_sector_total
        clc
        rts
@bad:
        sec
        rts

; C=0 when the buffer already holds a well-formed image of the requested
; level. Used both for the resident skip and for post-read validation.
sector_reader_resident_hit:
        lda LEVEL_BUFFER+0
        cmp #LEVEL_MAGIC_0
        bne @miss
        lda LEVEL_BUFFER+1
        cmp #LEVEL_MAGIC_1
        bne @miss
        lda LEVEL_BUFFER+2
        cmp #LEVEL_FORMAT_VERSION
        bne @miss
        lda LEVEL_BUFFER+3
        cmp sr_requested_id
        bne @miss
        clc
        rts
@miss:
        sec
        rts

; After a clean read the header must also agree with the directory, which
; catches a right-shaped image at the wrong place on the disk.
sector_reader_validate:
        jsr sector_reader_resident_hit
        bcs @bad
        lda LEVEL_BUFFER+4
        cmp sr_sector_total
        bne @bad
        jmp sector_reader_report_ok
@bad:
        jmp sector_reader_report_bad_image


; ---------------------------------------------------------------------------
; Plain-screen content.
;
; Record lists are {dst_lo, dst_hi, text..., $00} repeated, terminated by $FF,
; exactly as render_frontend_data reads them. Only the frontend's own glyph
; contract is used: A-Z, 0-9, space and a little punctuation.
; M5a-S2: the loader's AI lines left with the loader screen; they travel in
; the summary's art runs (assets/text/loader-ai-lines.json, Q3).
; ---------------------------------------------------------------------------
failure_records:
        .byte <LOADER_STATUS_ROW, >LOADER_STATUS_ROW
        .byte "DISK READ FAILED", $00
        .byte <LOADER_TEXT_ROW, >LOADER_TEXT_ROW
failure_reason_slot:
        .res 10, $20                    ; filled from failure_reasons
        .byte $00
        .byte <LOADER_PROMPT_ROW, >LOADER_PROMPT_ROW
        .byte "PRESS FIRE", $00
title_record:
        .byte <LOADER_TITLE_ROW, >LOADER_TITLE_ROW
        .byte "VOID STRIKE 65", $00
        .byte $FF

; Owner review (2026-10-03): START GAME keeps the old loader's top line. One
; record, drawn by the interim screen here and by the summary module's START
; GAME screen: row 0, column 9 (21 characters, centred as the loader had it).
; The level number joins it in M4.
sr_engaging_record:
        .byte <(SCREEN + 9), >(SCREEN + 9)
        .byte "ENGAGING ENEMY SECTOR", $00
        .byte $FF

; Two words per status, in status order, ten characters each.
failure_reasons:
        .byte "NO DRIVE  "   ; status 1 NO_DEVICE
        .byte "READ ERROR"   ; status 2 WIRE_EXHAUSTED
        .byte "BAD DISK  "   ; status 3 DEVICE_ERROR
        .byte "WRONG DISK"   ; status 4 BAD_IMAGE

; M5a-S1: set by a transition that put another overlay into slot A (the boss,
; M5b), cleared once the capital restore run has landed. In the reader's own
; transported image, so it is 0 at every cold start (RESET is one).
sr_slot_a_overlaid:
        .byte $00
; M5a-S2: the $0500 module has been read this session. Same lifetime: 0 at
; every cold start, set once by sector_reader_ensure_summary.
sr_summary_resident:
        .byte $00

; ---------------------------------------------------------------------------
; Level directory, 16 x 3 B, generated by scripts/build.mjs from the runs it
; actually placed on the disk, so the sector numbers cannot drift from the
; image. Defines sector_reader_directory and sector_reader_directory_end.
; ---------------------------------------------------------------------------
.include "level-directory.inc"

; ---------------------------------------------------------------------------
; M5a-S1: the overlay directory (M5a-S2: 9 x 5 B; audit-hardening: 10, the
; disk identity) and slot A's bounds, generated by scripts/build.mjs from the
; linked main image and the runs it placed from sector 512. Defines
; overlay_directory. (The capital vector table's image, which the restore
; copies back, moved to the Light kernel's link: light-kernel-labels.inc.)
; ---------------------------------------------------------------------------
.include "overlay-directory.inc"

; ---------------------------------------------------------------------------
; Plan §1.7. Not load-bearing at 19040 baud — a page-crossing branch costs one
; cycle against a ~900-cycle margin — but enforced at zero cost so the loops'
; cycle counts stay constants the harness can pin.
; ---------------------------------------------------------------------------
.assert >sector_reader_rx_loop = >sector_reader_rx_loop_end, error, "sector reader receive loop crosses a page"
.assert >sector_reader_tx_loop = >sector_reader_tx_loop_end, error, "sector reader transmit loop crosses a page"
.assert (sector_reader_directory_end - sector_reader_directory) = LEVEL_MAX_ID * 3, error, "level directory is not 16 x 3 B"
.assert (overlay_directory_end - overlay_directory) = OVERLAY_DIRECTORY_ENTRIES * 5, error, "overlay directory is not OVERLAY_DIRECTORY_ENTRIES x 5 B"
.assert OVERLAY_SAVE_RECORD = 7 && OVERLAY_SUMMARY_CODE = 8, error, "the summary's directory entries moved"
.assert OVERLAY_IDENTITY = 9 && GUARD_ENTRIES = OVERLAY_DIRECTORY_ENTRIES && GUARD_RECORD_ENTRY = OVERLAY_SAVE_RECORD, error, "the disk guard's table is not the directory's"
.assert SAVE_RECORD_BUFFER + 2 * SECTOR_BYTES <= $7BD0, error, "the record and its read-back leave the pause backup"

.export sector_reader_directory, overlay_directory
.export sector_reader_read_run, sector_reader_read_sectors, sector_reader_restore_capital
.export sr_slot_a_overlaid, sr_summary_resident, sr_engaging_record, sr_vcount_last
.export SAVE_RECORD_SECTOR, SAVE_RECORD_ENTRY, sector_reader_restore_if_overlaid
.export IDENTITY_SECTOR
.export sector_reader_tx_done
.export sector_reader_level_end, sector_reader_ensure_summary, sector_reader_failure_screen
.export sector_reader_frame_tick, sector_reader_tx_byte
.export stats_fighter_frame, stats_capital_frame, stats_kill, stats_debris_shot
.export stats_debris_contact, stats_light_hit, stats_scan
.export sector_reader_wait_serial, sector_reader_receive_byte
.export sector_reader_send_command, sector_reader_read_sector
.export sector_reader_lookup, sector_reader_resident_hit, sector_reader_validate
.export sector_reader_build_frame, sector_reader_settle, sector_reader_quiesce
.export sector_reader_pokey_setup, sector_reader_begin_receive


; §BW option A: cold-only dispatch, preserving the MAIN/LIFE byte layout.
; Called only by guard_check after a complete transition run. No frame caller.
sector_reader_l2_guard:
        lda #<L2_EXPECTED_FOLD
        ldy #>L2_EXPECTED_FOLD
        jmp guard_compare
.assert sector_reader_l2_guard = $A5E0, lderror, "Checked-run fold pin moved"
.assert OVERLAY_L2 = 11 && OVERLAY_CAMPAIGN = 13 && OVERLAY_DIRECTORY_ENTRIES = 14, error, "Checked directory coverage changed"
.export sector_reader_l2_guard

sector_reader_campaign_guard:
        lda #<CAMPAIGN_EXPECTED_FOLD
        ldy #>CAMPAIGN_EXPECTED_FOLD
        jmp guard_compare
.assert sector_reader_campaign_guard = $A5E7, lderror, "Campaign fold pin moved"
.export sector_reader_campaign_guard

sector_reader_begin_level_tail:
        sta LEVEL_BUFFER                 ; old magic cannot survive a partial tail
        lda sr_sector_total
        sec
        sbc #LEVEL_HEAD_SECTORS
        rts
