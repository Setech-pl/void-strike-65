# Independent review — M7 boss rotation, tiers, sector sequences

- Reviewer: Kimi (independent code review; reading review, not a test campaign)
- Branch reviewed: `feat/m7-boss-rotation` @ `67a8b7e`, range `codex/m7-authoring..HEAD`
  (`a12fce7` rotation+tiers+sequences · `6e00c34` tools/tests/docs · `cfe8509` plan §8 ·
  `967b3f0` boss test re-points · `fabdee5` harness route · `67a8b7e` plan note)
- Review date: 2026-11-20. Inputs: `docs/plans/m7-content.md` §8, the author session
  report `VS65-20.md`, full source diff, and a local default build of the branch
  (normal build, gates pass; `dist/` restored afterwards).
- Verification performed here: default `node scripts/build.mjs --quiet` (PASS);
  focused runs of `boss-rotation-tiers` (6/6), `boss-death`, `boss-escort-flow`,
  `boss-r1-twin-lasers`, `boss-banners`, `boss-polish`, `slot-f`, `level-compiler`,
  `m6-repair-dock` (97/97), `level-one-equivalence` + `level-one-waves` +
  `sector-flow` (29/30 — the one failure is the recorded A-class
  `level-one-waves.test.mjs:223`, matching the author's A/B/C); plus two ad-hoc
  harness probes (disk reads per level; masked-module state after real entries).

## Key findings

1. **REV-BR-01 (S2, latent, introduced here):** a tier-masked module's
   `_boss_kind` / `_boss_crack` / `_boss_break` are never written by
   `boss_c_init`, but `laser_prepare` reads `_boss_kind` for **every** module
   without an HP guard. The surviving bytes are whatever last used slot C's BSS
   page (measured through the real entry: the region banner picture's unpacked
   half; this build leaves 0, 0, 204, 0 at the masked slots — safe today). If
   such a byte ever reads `BOSS_KIND_EMITTER` (2), `laser_prepare` derives
   laser index `$FF` from a pulse gun's zero slot nibble and writes four bytes
   into resident main `CODE` ($20A4/$20B0/$20C0/$20C4 — demonstrated), plus
   phantom bits in the laser missile plane. M7's region sessions will author
   new banner art, which is exactly the data that lands there.
2. **REV-BR-02 (S3):** no test runs two boss installs in one machine or watches
   `laser_prepare`'s writes, so the REV-BR-01 class is invisible to the suite;
   the rotation tests run each entry on fresh zeroed memory, and
   `neutralBossTier` keeps the legacy boss tests on the identity tier (a
   deliberate, documented choice — but it means tier-1 masked installs are
   covered by exactly one test file).
3. **REV-BR-03 (S4):** the documented slot-C invariant "boss_c_init sets every
   byte it reads" (`cfg/boss.cfg`, echoed in `docs/memory-map.md`) is no longer
   true for masked modules.
4. **REV-BR-04 (S4/open):** the compiler refuses to mask non-guns and to mask
   every gun, but a `salvo` gun is maskable — masking the Citadel's spires
   would silently switch the gravity well off for good (its switch is
   `_boss_hp[spire-l] | _boss_hp[spire-r]`) and strip the lens's cover, with no
   build failure.

Everything else checked is sound (list below). The rotation mapping, tier
accounting, sequences, re-pointed tests and byte budgets all verify.

## Findings table

| ID | Severity | Area | Title | Location | Confidence |
| --- | --- | --- | --- | --- | --- |
| REV-BR-01 | S2 | R3 | Masked modules leave `_boss_kind` stale; `laser_prepare` reads it unguarded — an art/layout change away from wild writes into resident CODE | `src/c/boss.c:287-291`, `src/hybrid/boss.s:2034-2082` | High (mechanism demonstrated, current bytes measured safe) |
| REV-BR-02 | S3 | R6 | No test covers sequential boss installs in one RAM or bounds `laser_prepare`'s writes; masked-install coverage rests on one test file | `tests/boss-rotation-tiers.test.mjs`, `tests/boss-harness.mjs:334` | High |
| REV-BR-03 | S4 | R3/R5 | Slot-C invariant comment ("boss_c_init sets every byte it reads") now false for masked modules | `cfg/boss.cfg` (BOSS_SLOT_C_RAM comment) | High |
| REV-BR-04 | S4 | R3 | Compiler mask guard allows masking the Citadel's spires (salvo), which would silently kill the gravity well and the lens's cover | `scripts/level-compiler.mjs:297-310`, `src/hybrid/boss.s:4326-4328` | High |
| REV-BR-05 | S4 | R2 | Stale comment: laser tier "1 / 2 / 4 on levels 1-4 / 5-8 / 9-16" (12 levels; pre-existing, now load-bearing for the tier bands) | `src/hybrid/boss.s:1965` | High |

## Findings

### REV-BR-01 — masked modules leave `_boss_kind` stale; `laser_prepare` reads it unguarded (S2)

**Evidence.** `boss_c_init`'s masked branch (`src/c/boss.c:287-291`) sets
`boss_hp[n] = 0` and `continue`s before `boss_kind[n]`, `boss_crack[n]` and
`boss_break[n]` are assigned. Every other reader of those arrays is HP-gated
(`boss_c_hit` returns at `hp == 0`; `boss_expose` drops `hp == 0` before
reading kind; `boss_prepare` got the new `beq @gone` guard; the column map's
alive test is `_boss_hp`; `boss_fire` reads kind of armed modules only; the
lance's target comes from the column map). The one exception is
`laser_prepare` (`src/hybrid/boss.s:2034`): it loops all
`BOSS_T_MODULE_COUNT` modules on `_boss_kind,x` alone.

There is no BSS re-zeroing between boss installs (no zeroing loop exists; the
design rule is the cfg comment "boss_c_init sets every byte it reads"). The
boss runs do not carry BSS. Between boss sectors the same RAM
(`_boss_kind` = $17CD-$17DC inside BOSS_C_BSS $174E-$17FC) belongs to the
content module ($1180-$18FF, retained through gameplay) and then, at the
entry, to the banner picture's unpacked half ($1500-$17FF).

**Measured here** (default build of the branch, harness `runBossEntry` through
the real disk entry): after entering levels 1-4, the masked slots' surviving
kind bytes are 0,0 (L1 Breaker), 0,0 (L2 Citadel), 204,204 (L3 Spine), 0,0
(L4 Bastion) — none is `BOSS_KIND_EMITTER` (2), so this build is safe.

**Reproduction of the hazard.** Seed `_boss_kind[10] = 2` (what any banner-art
byte of 2 would mean) after a real Citadel entry, call `laser_prepare`, watch
writes: the CPU stores to $20A4, $20B0, $20C0, $20C4 —
`boss_laser_module/centre/cell_lo/cell_hi` with X=$FF (a pulse gun's slot
nibble is 0; `dec laser_i` wraps to $FF). Those addresses are inside main's
resident `CODE` ($2000-$316F, per `docs/memory-map.md`), so the effect is
corrupted resident code plus phantom bits OR-ed into the laser missile plane.
`laser_rearm`'s `hp == 0` check keeps the phantom laser from ever firing; the
damage is the wild install-time writes.

**Why this branch introduces it.** Before the mask, every module index got a
kind at every install, so `laser_prepare` never read an uninitialised byte.
Maskable indices that can hold a stale EMITTER in principle: Citadel's 10 and
Spine's 6 (the Breaker leaves its twin slot-1 emitters uncapped at every tier;
the Citadel leaves cannon-l uncapped from laser tier 2 up). In practice the
banner picture is the last writer, so the exposure is the region art — which
the M7 region sessions are about to author.

**Smallest fix.** Initialise `boss_kind[n] = BOSS_KIND_ARMOUR` (0) in the
masked branch — but note the byte margins this branch itself set: slot C has
3 B free, slot D 4 B, slot E RAM 1 B. The C-side fix (~4-6 B of slot-C code)
or the ASM guard (`lda _boss_hp,x` / `beq @next`, 5 B of slot-D code) both
exceed the current margins, so the fix needs a byte freed first. The cheapest
correct direction is the slot-D guard, since `laser_prepare` is the sole
unguarded reader.

**Catching test.** Two sequential real entries in one machine (Breaker then
Citadel), or a seeded `_boss_kind[masked] = 2` before `laser_prepare`,
asserting no writes outside the boss claim / that `boss_laser_module` holds
no masked module.

### REV-BR-02 — test-evidence gap behind REV-BR-01 (S3)

`tests/boss-rotation-tiers.test.mjs` is strong on what it covers (all 12
levels through the real entry, defeatability, once-only application, gone
look, column map, weapons/armour accounting), but every entry runs on a fresh
zeroed `bossGateMemory()` — cross-boss RAM staleness is structurally
invisible. Separately, `neutralBossTier` (`tests/boss-harness.mjs:334`) keeps
every legacy boss test on the identity tier, so the tier-1 masked
configuration is exercised only by the new file. A regression that only shows
with a masked install plus non-zero leftover RAM (REV-BR-01) has no net.

### REV-BR-03 — slot-C invariant comment now false (S4)

`cfg/boss.cfg` (BOSS_SLOT_C_RAM comment) and `docs/memory-map.md`'s BOSS_C_BSS
row say the controller's state is "never read from disk: boss_c_init sets
every byte it reads". For masked modules that is no longer true (REV-BR-01);
the comment now documents an invariant the code violates. Fix together with
REV-BR-01.

### REV-BR-04 — compiler mask guard doesn't protect semantic modules (S4, open question)

`campaignBossTier` (`scripts/level-compiler.mjs:297-310`) refuses non-guns and
an all-guns mask, and the runtime keeps a masked gun out of defeat accounting
— so no tier-1 boss can be undefeatable or end instantly (also tested). But
`salvo` is maskable, and the Citadel's spires are its gravity well's switch
(`src/hybrid/boss.s:4326-4328`: both spires' HP OR-ed; a masked spire reads
0 → well off for good) and its lens's cover. A future `disabledGuns` entry
naming the spires would build cleanly and ship a different Citadel. Consider a
compiler rule against masking a module that is named in another module's
cover or in a region block's switch. Open question for the owner: is the
current data-only discipline enough, or should the build enforce it?

### REV-BR-05 — stale laser-tier comment (S4, pre-existing)

`src/hybrid/boss.s:1965` says "1 / 2 / 4 on levels 1-4 / 5-8 / 9-16"; the
campaign has 12 levels. Pre-existing, but the rotation made these bands
load-bearing (they are the boss tier bands), so the comment now misleads in
both directions.

## Open questions

1. REV-BR-04: enforce "no masking a cover/switch module" in the compiler, or
   leave to authoring discipline?
2. The `--boss-region=N` debug routes ride levels 2 / 7 / 12 with no tier
   (raw level-01.json, verified) — intended and documented; noted here only
   because the level ids differ from the old 4 / 7 / 10, which outside
   tooling or docs referencing those ids would need to know. None found in
   the repo.

## Checked and sound

- **R1 mapping.** `boss_enter_head` computes `2 + ((id-1) & 3)`
  (`src/main.s:13567-13574`); `& 3` equals `% 4` for all non-negative ids and
  the campaign requires exactly four regions, so all 12 levels map 2,3,4,5
  cyclically; the old level-in-region remainder in A is unused by the reader
  (`sector_reader_read_run` takes X only). The `.res 9` filler exactly
  replaces the removed loop's 9 surplus bytes and the pinned
  `life_capsule_star_continuation` holds (`.assert`, build passes). Banner,
  head check and death overlay follow the loaded runs, not the level id.
  The wall-trace observer's region helper was updated to the same formula.
  Measured: drive reads per level are identical for levels sharing a boss
  (L1=L5, L2=L6 — 84/88/89/89 reads by boss), confirming per-boss load cost.
- **R2 tiers once.** HP scaling is compile-time (`campaignBossTier` composes
  `hpScale` × `hpPercent` into quarter deltas; table verified numerically:
  tier 1 → 0.5/0.5/0.75, tier 3 → 1/1.25/1.5 clamped, all exact binary
  quarters). The gun mask is applied idempotently from `boss_def` at each
  install; `boss_def` lives in the level image's payload page, stable across
  retries. Player death mid-boss holds the fight (no re-init); boss death and
  level advance re-read everything. The rotation test watches 40 fight frames
  and sees zero reads of the tier bytes. Debug routes skip
  `applyCampaignLevel` entirely (no tier) — verified in `build.mjs:2777`.
- **R3 mask semantics.** Masked modules: hp 0, never alive/armed/exposed, not
  in `weapons_left`, not in `armour_left` (the init accounting was reworked
  correctly), dropped from the hidden list by the install's `boss_expose`,
  unreachable through the column map, and drawn in their gone look by
  `boss_prepare` (the `.byte $2C` skip is correct — the GONE path doesn't use
  `boss_fill`). Undefeatable/instant-end is excluded by the compiler's
  at-least-one-gun rule and by the all-12-levels defeatability test. Citadel
  spires and the well switch are unaffected by the shipped masks.
- **R4 sequences.** `campaignSequence` + templates produce exactly the plan's
  routes (tested letter-by-letter against the built images); capital rows
  480×6 then 704-960 step 8, all within the validated 288..960 eight-row
  module bound; `lateAsteroidStart` {3,3} matches level 3's new
  SPACE-before-boss layout; level 2's opening asteroid tutorial is preserved;
  level 1's dock follows its capital to sector 2 (tested). The boss_def gun
  mask reuses two previously-zero block bytes; the level image stays 16
  sectors; boot is 213 sectors.
- **R5 byte margins.** Slot C: BSS moved to $174E-$17FC, 3 B free; slot E
  RAM: BOSS_E_BSS 16→64 B, 1 B free; both documented in `docs/memory-map.md`.
  The moved arrays (crack/break/hidden) live and die inside the boss sector:
  slot E is the dead hull maps, rebuilt only at gameplay start, claimed by the
  death overlay only post-defeat — no lifetime conflict. Overflow risk is
  gated by the build's byte checks (a failure would stop the build, not ship).
- **R6 test re-points.** All justified by the rotation, verified one by one:
  banners `[1,2,7,12]`, slot-f `level k ↔ run k`, escort boss sector 4
  (= `builtBossSector()` of campaign level 1), Spine stress 7/11 and Citadel
  2/6 (same boss, same laser tier as the old 7/9 and 4/5; the stress gate
  neutralises the tier so compositions are like-for-like), death-test pin
  updates matching the slot-C move, `level-one-*` on
  `build/level-1-reference.bin` (level-01.json's own route, as the CPU gate).
  The one failure observed in this review's focused runs is the recorded
  A-class `level-one-waves.test.mjs:223`, matching the author's A/B/C report.
  Focused evidence: rotation 6/6; re-pointed boss files 97/97.

## Coverage and limits

- Reading review plus one normal build and focused tests only; no full
  `npm test`, no wall-trace matrices, no Atari800 runs (the author's §8
  measurements were taken as reported, not re-measured).
- The long stress compositions in `boss-region-3/4` (up to 15-minute
  timeouts) were read, not re-run; their re-point logic was verified
  statically and via `bossLevel()`.
- REV-BR-01's wild-write demonstration used a seeded byte, not a naturally
  occurring one: in this build the naturally occurring bytes are safe
  (measured). The finding's premise is the mechanism plus the fragility, both
  demonstrated.
- `boss.cfg`'s comment claims about BSS initialisation predate the mask; the
  review checked every reader of the three affected arrays by grep + local
  context, not by exhaustive dynamic taint.
- Polish user docs were checked for EN/PL symmetry by diff shape and spot
  reads, not proofread in full.
