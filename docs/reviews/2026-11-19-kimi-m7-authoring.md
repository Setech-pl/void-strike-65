# Independent review — M7 authoring session 1 + smoke fixes (Kimi)

- Date: 2026-11-19
- Reviewer: Kimi (k3), independent reading review; no fix work
- Scope: `git diff codex/integration-v050..HEAD` — M7 authoring `0ed023a..1753347`, smoke fixes `958a2f0`, `c55d3af`, `80035a3`
- Reviewed HEAD: `80035a3` on `review/vs65-22-kimi-m7-authoring`
- Context documents: `docs/plans/m7-content.md`, dispatcher reports `VS65-18.md` (M7 authoring delivery), `VS65-19.md` (smoke fixes delivery)
- Method: reading review of the full diff (31 files) plus focused lookups in unchanged surrounding code. Independent normal build (deterministic; ATR SHA-256 `32e555f9…` reproduces VS65-19's reported artifact exactly) and focused runs of the 13 changed test files. No full `npm test`, no wall-trace matrices, no native routes.

## Key findings

1. **REV-M7A-01 (S4, R4):** stale comment at `src/main.s:10653` still says the score tag "retains the LIFE mask in its low nibble" — true of the old `$83`, false of `$84` (low nibble 4 = diamond). Comment only; code is correct.
2. **REV-M7A-02 (S2, R1):** `scripts/build.mjs:3015` emits the bonus module's `pickup_x/y/type/state` as `ENTITY_* + 1`, hardcoding pickup slot 1, while the canonical `WEAPON_PICKUP_SLOT` is data-driven (`scripts/entity-effects.mjs:501`). The tests mirror the same `+1`. If the slot ever moves, the occupied-P3 guard silently checks the wrong slot — exactly the corruption the guard exists to prevent. Nothing asserts the two agree.
3. **REV-M7A-03 (S3, R6):** `tests/sio-patch-policy.test.mjs:88-91` now derives extension sectors from the *recorded* boot artifact when `dist/` no longer matches the committed evidence, so stale dist passes this test silently. Mitigated by the normal-build WARNING and `tests/runtime-evidence-binding.test.mjs`.
4. **REV-M7A-04 (S4, R5):** the preview ledger in `scripts/level-preview.mjs` hardcodes record sizes and capacities (8 B sector/wave records, 12 B paths, 6 B spans, 96/240/42 capacities) that duplicate compiler layout internals. Advisory-only drift risk; compiled content itself comes from the same compiler entry points, so there is no data-path drift.
5. **REV-M7A-05 (S4, R2):** `scripts/level-compiler.mjs` `main()` dropped the `instanceof LevelValidationError` rethrow, so a compiler programming error now prints as a `REJECTED` data line. Exit code still fails; debuggability only.

## Findings table

| ID | Severity | Area | Title | Location | Confidence |
| --- | --- | --- | --- | --- | --- |
| REV-M7A-01 | S4 | R4 | Stale "LIFE mask in low nibble" comment after `$84` | src/main.s:10653 | High |
| REV-M7A-02 | S2 | R1 | Bonus pickup equates hardcode slot 1 instead of `WEAPON_PICKUP_SLOT` | scripts/build.mjs:3015 | High (coupling exists; impact only if slot data changes) |
| REV-M7A-03 | S3 | R6 | Evidence-binding test falls back to recorded artifact on stale dist | tests/sio-patch-policy.test.mjs:88 | High |
| REV-M7A-04 | S4 | R5 | Preview ledger duplicates layout constants as literals | scripts/level-preview.mjs:51-67 | High |
| REV-M7A-05 | S4 | R2 | Compiler `main()` catch-all masks programming errors as rejections | scripts/level-compiler.mjs:1182 | Medium |

## Findings

### REV-M7A-01 — stale comment claims the score tag keeps the LIFE mask (S4, R4)

**Evidence.** `src/main.s:10653-10654`:

```
; The score tag retains the LIFE mask in its low nibble for the existing
; renderer. The high bit selects the distinct award rule.
```

**Reasoning.** This comment was written for the old `$83` encoding (low nibble 3 = LIFE silhouette). `c55d3af` changed the compiler to emit `$84` (`scripts/level-compiler.mjs:72`), whose low nibble 4 selects the new fifth (diamond) mask. The code around the comment (`pickup_collect_dispatch`, `src/main.s:10655`) keys only on the high bit and is correct; the renderer comment at `src/main.s:11370` was updated but this one was missed. Player-facing docs (`docs/level-authoring.md`) are fine.

**Smallest fix.** Reword to "The score tag carries its own silhouette index in the low nibble; the high bit selects the distinct award rule."

**Catching test.** None needed for a comment; the shape contract is already pinned by the new colour/shape test in `tests/m6-asteroid-bonus.test.mjs` and by `tests/pickup-pmg-raster-visibility.test.mjs`.

### REV-M7A-02 — bonus pickup equates hardcode slot 1 (S2, R1)

**Evidence.** `scripts/build.mjs:3015` (bonus data include):

```js
["x", "y", "type", "state"].map(field => `pickup_${field} = ${labels.get(`ENTITY_${field.toUpperCase()}`) + 1}\n`)
```

The canonical slot is `WEAPON_PICKUP_SLOT = ${pickup.slot}` generated in `scripts/entity-effects.mjs:501` from asset data (currently 1). The R1 guard in `src/hybrid/asteroid-bonus.s:69` (`lda pickup_state / bne @done`) therefore checks slot 1 by hardcoded convention, not by the shared constant.

**Reasoning.** Today `pickup.slot === 1`, so the guard, the reveal path (`integration_pickup_reveal_body`, `src/main.s:10586`), and the LIFE capsule (`WEAPON_PICKUP_SLOT`) all agree, and the behaviour is correct. The risk is latent: if the pickup slot ever moves, the bonus module's guard would read the wrong slot's state and could publish over an occupied P3 — re-introducing the `ENTITY_ACTIVE_COUNT` corruption the guard was added to prevent (`src/main.s:10598` increments the count unconditionally on reveal). The harness tests use the same `main("ENTITY_STATE") + 1` pattern (`tests/m6-asteroid-bonus.test.mjs`, `tests/level-summary.test.mjs`), so no test would catch the divergence either. The build already parses `WEAPON_PICKUP_SLOT` out of `entity-effects.inc` for the boss imports (`scripts/build.mjs:3737-3740`), so the pattern for a cheap assertion exists.

**Smallest fix.** In `scripts/build.mjs`, parse `WEAPON_PICKUP_SLOT` from the generated entity-effects include (as the boss imports already do) and either use it in place of `+ 1` or throw unless it equals 1.

**Catching test.** The build-time throw is the check; optionally derive the slot in `tests/m6-asteroid-bonus.test.mjs` from `build/entity-effects.inc` rather than `+ 1`.

### REV-M7A-03 — evidence-binding test self-consistency fallback (S3, R6)

**Evidence.** `tests/sio-patch-policy.test.mjs:88-91` (commit `80035a3`):

```js
const extensionSectors = manifest.artifacts[bootName].sha256 === recordedBoot.sha256
  ? manifest.transportCapacity.extensionSectors
  : recordedBoot.bytes / 128 - 101;
```

**Reasoning.** Before `80035a3` the test read `extensionSectors` from the live `dist/` manifest; a dist that had drifted from the committed trace evidence failed the assertion `stage2.siov_reads === runs * extensionSectors`. With the fallback, when dist is stale the expected read count is derived from the recorded boot artifact itself, so the committed evidence is checked only for internal self-consistency and a stale dist passes silently. This matches the repository's evidence policy (normal build marks evidence pending with a WARNING; strict release refuses), and `tests/runtime-evidence-binding.test.mjs` pins that behaviour, so the practical hole is small — but this test no longer detects "dist moved on from the recorded evidence" on its own. The `bytes / 128 - 101` constant (101-sector initial block) is asserted nowhere; if the initial block ever changes size, the historical check computes a wrong expectation against old evidence. Low likelihood, weak-evidence class.

**Smallest fix.** None required. Optionally assert the 101-sector initial block against `report` data (or a named constant with a comment source) so the fallback cannot silently miscount.

**Catching test.** Existing `tests/runtime-evidence-binding.test.mjs` covers the policy-level behaviour.

### REV-M7A-04 — preview ledger duplicates layout constants (S4, R5)

**Evidence.** `scripts/level-preview.mjs:51-67` (`ledger()`): literals `8 * (sectors.length + waves.length)`, `paths.size * 12`, `pages.islands[2] * 6`, capacities `256, 96, 48, 18, 240, 42, …`.

**Reasoning.** The core's record sizes come from `SECTOR_ARRAYS.length`/`WAVE_ARRAYS.length` (both 8 today) and island records from `ISLAND_RECORD_BYTES` (6, exported and already imported by the preview elsewhere). Capacities mirror `docs/plans/m7-content.md` §3. If the layout gains an array or a record changes size, the advisory ledger undercounts silently. This does not affect the compiled content: the preview compiles through the same `compileLevel`/`applyCampaignLevel`/`loadCampaign`/`requireCampaignBoss` entry points and reads the same packed pages the build emits, and its island decode uses the shared `islandSpans`/`islandBounds` from `scripts/l2-islands.mjs` — I verified there is no second data path. Impact is confined to a preview summary table.

**Smallest fix.** Reuse exported constants where they exist (`ISLAND_RECORD_BYTES`) and export/derive the record strides (`SECTOR_ARRAYS.length`, `WAVE_ARRAYS.length`, path record bytes) from `level-compiler.mjs`.

**Catching test.** A preview-constants-style unit test comparing the ledger row for a known level against compiled page sizes.

### REV-M7A-05 — compiler `main()` catch-all (S4, R2)

**Evidence.** `scripts/level-compiler.mjs:1182-1186`: the `if (!(error instanceof LevelValidationError)) throw error;` guard was removed; every error is printed as `REJECTED <name>: <message>` and counted.

**Reasoning.** A TypeError or other programming fault inside the compiler now surfaces as if it were authored-data rejection, which can send a developer hunting in level JSON for a toolchain bug. The exit code still becomes 1 (`main()` tail), so CI and `levels:check` remain safe; and reporting all levels in one pass is presumably the intent. Medium confidence this trade-off was deliberate.

**Smallest fix.** Restore the rethrow for non-`LevelValidationError` errors, or print a distinct `ERROR` prefix for them.

**Catching test.** A unit test feeding a compiler stub that throws a TypeError, expecting a non-`REJECTED` surface.

## Open questions

1. REV-M7A-02: is the `+1` pickup-slot convention acceptable as long as `pickup.slot` is pinned in `entity-effects.mjs`, or should the build assert it now? (Owner call; no behaviour change today.)
2. The late-asteroid fixture splices two short quiet SPACE sectors (8+16 rows) ahead of the diagnostic sector, replacing the authored sector 6 of the placeholder route. VS65-18 records this as a deliberate deviation to keep LIFE live at the first due row. Confirm the placeholder route itself stays the production data for M7 session 2 (i.e., the fixture is not expected to become the authored route).

## Checked and sound

**R1 — late-asteroid hook and occupied-P3 guard.**

- `enter` (`src/hybrid/asteroid-bonus.s:37-49`) now reads `LEVEL_CORE_SECTOR_KIND_ADDRESS,y` with `ldy _life_sector`; `_life_sector` is `$80F6`, the Director's current sector index (`src/c/director.c:65`). The mask `#ASTEROID_BONUS_SUBTYPE` is `SECTOR_SUBTYPE.asteroid << 4` = `$20`, matching the compiler's kind byte `kind | subtype << 4 | terminal | lastSpace` (`scripts/level-compiler.mjs:1084-1086`). Kind/subtype/flag encoding verified against the test's `[0x40, 0x20, 0x82]` expectation.
- The kind array is SoA with stride 1 over 10 sectors (`SECTOR_ARRAY_OFFSET.kind`), so Y-indexing is in range and single-byte.
- Record reads: C policy `bonus_c_due` (`src/c/asteroid-bonus.c`) bounds the cursor (`>= 12` stop) and advances by 3 only on a hit; the ASM reads `_bonus_records-2,x` and `-1,x` with x ≤ 12 → offsets ≤ 10/11 of the 12-byte block. No read or write past the end of the 156 B share; `bonusCapacity = 156` is a build gate (`scripts/build.mjs:3026-3029`) and the memory map was updated (`docs/memory-map.md`, 155→156 B).
- Guard correctness: `pickup_state` = `ENTITY_STATE+1` = the weapon-pickup slot (`WEAPON_PICKUP_SLOT = 1`), which the LIFE capsule also uses (`src/hybrid/life-capsule.s:53,57`), so a pending (1) or active (2) ordinary/LIFE capsule blocks publication; the cursor has already advanced in `_bonus_c_due`, so the scripted opportunity is consumed without retry, exactly as the plan requires. The corruption scenario is real and pre-checked: `integration_pickup_reveal_body` (`src/main.s:10586-10599`) sets state ACTIVE and increments `ENTITY_ACTIVE_COUNT` unconditionally, so publishing on an occupied slot would double-count and discard the existing award.
- Compiler side: asteroid still rejected on level 1 and as the terminal sector; the one-asteroid rule is enforced unconditionally because `compileBonusPickups` runs for every asteroid sector and `bonusBytes` is therefore always set when a second asteroid appears (`scripts/level-compiler.mjs:746-751, 848-856`). Bonus records are range-checked (row multiple of 8 within the sector, ≥64 apart, increasing; HPOS 84–164; type enum), so nothing unvalidated reaches the 6502 record block.
- Tick gating: `l2_asteroid_row` (`src/hybrid/l2.s:490-500`) calls `ASTEROID_BONUS_ROW` only when the bonus is active and re-checks after the Director tick because the Director may have advanced the sector mid-row.
- Cycle cost of the guard: one absolute `lda` (4) + `bne` (2 clear / 3 taken) = 6/7 cycles per due record, inside the plan's budget of 9. The `enter` rewrite matches the plan's 12→8 B estimate.
- The `enter` clearing of a leftover score capsule (`bpl` on type, negative = `$8x` score tag) is pre-existing and unchanged; positive ordinary/LIFE types survive sector entry, which is what makes the inherited-capsule case possible and the guard necessary.

**R2 — compiler validation.**

- REV-M6-01 is addressed: `islandRecipe.slot` is validated as an integer 1–3 on a level with a capital at compile time (`scripts/l2-islands.mjs:51-56`), with exactly one of `parts`/`template` and a known template id. The runtime indexes `recipe_destination-1,x` (`src/hybrid/repair-dock.s:12`) and now provably receives only 1–3 from `_dock_recipe` (`FLAGS >> 4`, `src/c/repair-dock.c:19-22`); slot 0 (no recipe) branches around the copy.
- New campaign validation: `loadCampaign` shape checks (3×4 regions, ids, steel values), `applyCampaignLevel` source-id resolution, `requireCampaignBoss` (exactly one terminal boss), boss-order permutation, escort pairing, and the late-fixture precondition (SPACE at the splice point, boss following) are all fail-fast at compile time.
- Other index-carrying data checked: bonus type enum, wave archetype/escort names against the sector mask, look/variant ranges, dock sector/row and turret-clearance, boss-order permutation. Nothing unvalidated reaches 6502 code as an index in the reviewed diff.

**R3 — capital explosion fix.**

- The erase-before-update invariant holds: `update_broadside` (`src/main.s:8588-8592`) restores every slot's saved footprint before any state transition, so the two ANTIC shell cells are always restored (from `BROAD_PREV_Y` and the dual-purpose `BROAD_COLLISION` backing byte, `src/integration-glue.s:168-174`) before the collision flag overwrites that byte the same frame.
- Hull path: `dec BROAD_COLLISION,x` provably turns `$00` into the `$FF` hull marker (both fighter bits were branched on as clear), and `@impact`'s `bne @next` then permanently skips the missile blink for `$01` (player) and `$FF` (hull) while the quiet timer runs down to `@free`.
- The `$02` hostile-fighter path still draws its span via `begin_broadside_impact` — the intended remaining block-drawing path — and its blink is preserved: the erase pass clears `BROAD_COLLISION` to `$00` (`src/main.s:10126-10130`) before `@impact` reads it, so the old `lsr/bcs` and new `bne` behave identically there. No other path draws the block for hull impacts; warning spans are unrelated charge telegraphs.
- The ANTIC explosion owns its own backing (`CAPITAL_EXPLOSION_BACKUP`, restore at `src/main.s:9349-9382`); the linked test in `tests/broadside-fire.test.mjs` proves byte-exact restoration before publication and on every expiry frame, for both hulls, plus zero painted missile rows.
- A freed slot can retain a stale `$FF` in `BROAD_COLLISION`, but every reader (flags routine, overlay render) writes it before use; verified no read-before-write path.

**R4 — score-pickup `$84` vs LIFE `$83`/`$AC`.**

- Only one place ever keyed on the score value: the compiler constant, now `$84`. A full-tree sweep for `$83`/`0x83` finds no other keying in `src/`, `scripts/`, or level JSON.
- Collection dispatch (`pickup_collect_dispatch`, `src/main.s:10655-10660`) keys on the sign bit only; colour dispatch (`asteroid_bonus_colour`, `src/hybrid/asteroid-bonus.s:23-33`) maps `$84` → `$28` amber and 3 → `$AC` green via `cpx #3 / beq`; the render index is `type << 4` with the high bit shifted out after four `asl`, selecting mask 4 of the new 80-byte `PICKUP_MASKS` table (`$9F00`, page assert in `src/hybrid/c-asm-abi.s`). The build validates the 5×16-byte art source.
- Test pins (`0x84` in records and entity type) updated consistently in `m6-asteroid-bonus` and `level-summary`; the new colour/shape test's hardcoded masks match `assets/graphics/life-capsule.json` masks 3 (LIFE cross) and 4 (diamond) byte for byte (verified independently).

**R5 — preview tooling.**

- The preview compiles through the same modules the build uses (`level-compiler.mjs`, `l2-islands.mjs`, `boss-assets.mjs`, `wave-chains.mjs`); there is no parallel data path. `npm run levels:check` passes at HEAD: 12 campaign images, both standalone sources, and the late fixture all `ok`.
- The `parseConstants` deferral (`scripts/preview.mjs:563-577`) skips ca65 position aliases (`:+-` labels, bare `*` after an operator or at start, string-aware) and drops unresolvable aliases instead of fabricating values; arithmetic constants still resolve. Covered by `tests/preview-constants.test.mjs` including the wrapped `<(:+ + 1)` and `(* - $2000)` cases from the M7 plan's audit.
- The boot smoke now reads the focused build directory and the manifest's campaign start level instead of hardcoded level 1 (`scripts/runtime-wall-trace.mjs`), which the late-fixture frontend check needs.
- The wave-path sketch is explicitly labelled a centred-player parity-zero model, not runtime truth; `pathLifetime` is shared with the compiler.

**R6 — test integrity.**

- All 13 changed/new test files reviewed line by line. Re-pins carry justification comments and match the accepted changes: director high 324→475 (`heavy-damage`), transport 213→212 (`hybrid-c-arena`, `heavy-package` record 8 sectors 9→8), `$83`→`$84` (`m6-asteroid-bonus`, `level-summary`), shape-table location move to `c-asm-abi.s` (`weapon-pickup-*`), evidence fallback (`sio-patch-policy`, see REV-M7A-03).
- New tests are behaviour tests, not pin relaxations: the R1 guard test drives the real compiled core through the 6502 harness for both occupied states and asserts consumption-without-retry; the R3 test asserts byte-exact backing restoration per frame; the R4 test derives expectations from the art asset and the live label files.
- Independent focused runs at HEAD (after a deterministic rebuild whose ATR matches VS-19's hash): `m6-asteroid-bonus` + `m6-repair-dock` 16/16 pass; the other 11 changed files 197/198 pass with 1 pre-existing skip, 0 failures.
- `npm run levels:check` passes: 12 campaign images, standalone levels, late fixture (9 sectors, 8 waves) all `ok`.

## Coverage and limits

- Reviewed: the complete `codex/integration-v050..80035a3` diff (31 files) and the surrounding runtime code for the pickup, broadside, LIFE capsule, repair dock, L2 veneer, Director and level-compiler paths; `docs/plans/m7-content.md`; dispatcher reports VS65-18/VS65-19.
- Executed independently: `npm run levels:check` (pass); normal `node scripts/build.mjs --quiet` (pass; ATR SHA-256 `32e555f9747965fb846228afe2663c3f93e0e632dfc19c3a1ca12910e32da000` matches VS65-19 byte for byte; the stale-evidence WARNING is the expected pending state); focused `node --test` over the 13 changed test files (results above; the earlier "checked L2 fixture ATR" failures in my first run were my own dist/build inconsistency after restoring `dist/`, not a product defect — they pass once the build and dist are consistent).
- Not covered: full `npm test` and A/B/C reconciliation; wall-trace, native routes, real-SIO frontend, owner smoke. Cycle costs were verified by instruction counting against the plan budget, not measured. The `dist/` directory was restored to its tracked state after verification (`git checkout -- dist/`); `docs/media/` was not touched.
