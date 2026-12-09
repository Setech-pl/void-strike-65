; ============================================================================
; Void Strike 65 - the per-region behaviour run's ABI (VS65-157, overlays v2 P1)
; ============================================================================
;
; docs/plans/overlays-v2.md §6.1 Option A with fix (a), owner decisions of
; 2026-11-30 (VS65-157 brief): one checked run per region, read into the menu
; window $0C00-$117F at every START GAME behind the summary screen. VS65-174
; (campaign enemies v2 T2, owner decision 2026-12-03): one run per LEVEL, so a
; region type can come back on any later level. Every link
; that touches the run includes this file: the run itself (region-run.s), its
; loader in the summary art run's tail (summary-region.s), the guarded
; veneer in the Director link (c-asm-abi.s) and the summary module.

; The window. $0C00-$117F is the menu data's and the attract menu tail's in the
; menu phase and the boss charset's and slot C's in the boss phase; in the
; level phase it is this run's (boss-claim ledger, owner decision 1).
REGION_RUN_ADDRESS   = $0C00
REGION_RUN_BYTES     = $0580            ; 1,408 B: up to the content module at $1180
REGION_RUN_SECTORS   = REGION_RUN_BYTES / 128   ; 11, read whole every START GAME

; One run per level (VS65-174; VS65-157 had one per region, owner decision 2):
; levels 1-4 on the disk from sector 752, after the boss death's reservation
; (720-751), levels 5-12 from sector 836, after the menu code's reservation
; (796-835). The loader in each region's art run names its three levels' runs
; (start sector and fold, a table indexed by the level image's id): the
; design's level-directory ids would cost the reader's record a boot sector
; (VS65-157, MEASURED: +9 packed bytes for four ids against 3 B of slack).
REGION_RUN_COUNT     = 12
REGION_RUN_LEVELS_PER_REGION = 3        ; one art run's loader names three levels

; The run's header (offsets from REGION_RUN_ADDRESS). Format 2 (VS65-166,
; overlays v2 P2) adds the look count and the fixed look table; the dispatcher
; follows the table. Format 3 (VS65-174): byte 3 names the level (1..12) the
; run belongs to, not the region; the loader checks it against the level
; image's id.
REGION_RUN_HDR_MAGIC   = 0              ; "RG"
REGION_RUN_HDR_FORMAT  = 2              ; REGION_RUN_FORMAT
REGION_RUN_HDR_LEVEL   = 3              ; 1..12
REGION_RUN_HDR_ARM     = 4              ; 0 on the disk; REGION_RUN_ARMED once checked
REGION_RUN_HDR_LOOKS   = 5              ; how many 16-B looks REGION_RUN_LOOKS holds (0..15)
REGION_RUN_HDR_HOOKS   = 6              ; REGION_RUN_HAS_HOOKS: the loader asks it to INSTALL
REGION_RUN_HDR_BYTES   = 8              ; byte 7 reserved (0)
REGION_RUN_MAGIC_0     = 'R'
REGION_RUN_MAGIC_1     = 'G'
REGION_RUN_FORMAT      = 3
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
REGION_RUN_FN_IDENTIFY  = 0             ; C=0, A = the level (1..12; VS65-174)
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
; VS65-202 (campaign enemies v2 T4): a run whose types block or cap shots
; (REGION_RUN_FN_HIT) patches two more - light_shot's JSR WEAPON_ROLES_LIGHT_HIT
; operand. The resident undo list holds REGION_HOOK_SITE_BYTES; a run records
; REGION_HOOK_BASE_SITE_BYTES, or those and the hit site's.
; VS65-216 (critic VS65-214 G3): a run whose type blocks shots with a block
; frame (REGION_RUN_SHOT, the Shutter's) patches two more - the PairShot
; render's JSR player_projectile_solid_backing operand (region_site_shot, to
; region_shot_hook) - and writes its type's look key to region_shot_guard (no
; undo: the hook is unreachable once the site is restored). VS65-235: a capped
; type's deflect frame (the Sever's) is a block frame too (REGION_RUN_BLOCK,
; the kit's tables) but its shot is a hit, so a run whose block frames are all
; deflects installs no shot site.
REGION_HOOK_BASE_SITE_BYTES = 9
REGION_HOOK_HIT_SITE_BYTES  = 2
REGION_HOOK_SHOT_SITE_BYTES = 2
REGION_HOOK_SITE_BYTES  = REGION_HOOK_BASE_SITE_BYTES + REGION_HOOK_HIT_SITE_BYTES + REGION_HOOK_SHOT_SITE_BYTES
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
; VS65-202 (T4): the hit disposition. From the resident hit hook
; (region_hit_hook, which a run with REGION_RUN_HIT installs over light_shot's
; JSR WEAPON_ROLES_LIGHT_HIT), when a player PairShot hits a live slot whose
; record is REGION_LIGHT_RECORD: LIGHT_SLOT = the slot, LIGHT_SLOT_SAVE = the
; shot's slot. The run disposes of the shot - the stock hit
; (WEAPON_ROLES_LIGHT_HIT with X = the shot, Y = the slot and A = the Spread
; tags it allows: 0 makes a Spread hit a plain one) or an absorbed one (the
; shot's FIGHTER_PROJECTILE_ACTIVE cleared, no hit stat, HP unchanged) - and
; answers C=0 with A = enemy_light_hit's return (0 for an absorbed shot: the
; kernel shows its survived-hit flash). A refused call is the stock hit with
; no Spread bonus.
REGION_RUN_FN_HIT       = 5
REGION_SPREAD_TAGS      = $70           ; light_shot's AND: the three Spread launch tags
REGION_LIGHT_GLYPHS     = $4400 + 120 * 8   ; CHARSET + the Light pairs' first glyph (asserted in main)
; VS65-239 (KIT_HAS_SINK): the charset and the three pairs' quad codes, for
; the telegraph's quad refresh (src/hybrid/weapon-roles-abi.inc; asserted in main).
REGION_CHARSET          = $4400
REGION_QUAD_CODE_PAIR0  = 96
REGION_QUAD_CODE_PAIR1  = 104
REGION_QUAD_CODE_PAIR2  = 52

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
; VS65-174: it picks its level's run by the level image's id (REGION_LEVEL_ID,
; read and checked before the loader runs).
; SUMMARY_ART_TAIL_OFFSET is the art run's fixed layout length (744 B); the
; build checks it against the art layout and the 896-B run.
SUMMARY_ART_TAIL_OFFSET = 744
SUMMARY_REGION_LOAD     = $7810 + SUMMARY_ART_TAIL_OFFSET          ; $7AF8
SUMMARY_REGION_BYTES    = 7 * 128 - SUMMARY_ART_TAIL_OFFSET        ; 152
