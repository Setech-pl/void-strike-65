# Owner commit plan

Git metadata writes are sandbox-blocked (`index.lock: Operation not permitted`).
All changes remain on `codex/v0.4.0-milestone`, based on main `094eeab`.
No commit, merge, tag, push or publication was performed. Commit only these
paths; do not stage unrelated work. Generated files below come from their
repository generators, not manual edits.

1. **`[codex] Reserve balance tuning for M8`**
   - `AGENTS.md`
   - `docs/README.md`
   - `docs/balance-backlog.md`
2. **`[codex] Pack the reader boot record with the existing LZ decoder`**
   - `scripts/build.mjs`
   - `docs/architecture.md`
   - `tests/hybrid-c-arena.test.mjs`
3. **`[codex] Repair preview clipping and align collision and lance contracts`**
   - `scripts/preview.mjs`
   - `tests/preview.test.mjs`
   - `tests/capital-hulls.test.mjs`
   - `tests/loader-screen.test.mjs`
   - `tests/broadside-fire.test.mjs`
   - `docs/how-to-play.md`
   - `docs/how-to-play.pl.md`
   - `docs/diagnostics/test-debt/part2/defects.md`
4. **`[codex] Repair milestone native observers and release fixtures`**
   - `scripts/atari800-wall-trace.h`
   - `scripts/boss-trace-completion.mjs`
   - `scripts/focused-pal-acceptance.mjs`
   - `scripts/github-showcase.mjs`
   - `scripts/l2-native-exits.mjs`
   - `scripts/measure-boss-curve.mjs`
   - `scripts/measure-boss-danger.mjs`
   - `scripts/measure-boss-fight.mjs`
   - `scripts/runtime-wall-trace.mjs`
   - `scripts/sio-boot-repro.mjs`
   - `scripts/trace-clause-observers.mjs`
   - `tests/boss-trace-completion.test.mjs`
   - `tests/focused-pal-acceptance.test.mjs`
   - `tests/gameplay-music-placement.test.mjs`
   - `tests/menu-raster.test.mjs`
   - `tests/runtime-wall-trace.test.mjs`
   - `tests/sio-patch-policy.test.mjs`
   - `tests/trace-clause-observers.test.mjs`
5. **`[codex] Prepare v0.4.0 release evidence and owner smoke bundle`**
   - `package.json`
   - `package-lock.json`
   - `dist/void-strike-65-boot.bin`
   - `dist/void-strike-65-manifest.json`
   - `dist/void-strike-65.atr`
   - `docs/STATUS.md`
   - `docs/runtime-wall-trace.json`
   - `docs/boss-curve.json`
   - `docs/capital-player-collision-trace.json`
   - `docs/menu-raster-trace.json`
   - `docs/recorded-gate-failures.json`
   - `docs/recorded-test-failures.json`
   - `docs/media/manifest.json`
   - `docs/media/gameplay/` (the nine refreshed captures)
   - `docs/media/assets/capital-ship-modules.png`
   - `docs/media/assets/debris-and-pickups.png`
   - `docs/media/assets/fighter-and-enemies.png`
   - `docs/media/assets/weapons-and-effects.png`
   - `docs/media/showcase/void-strike-65-level-1.gif`
   - `docs/releases/v0.4.0.md`
   - `docs/releases/v0.4.0.pl.md`
   - `docs/diagnostics/v040-milestone/` (all task reports, results and final PNGs,
     including this plan)

`build/play/v040-debug/` contains local owner smoke disks and their identities;
these are ignored diagnostic delivery artifacts, not release distribution or
an instruction to force-add generated play disks. Root `node_modules` stays.
The owner reviews the final debt list and performs the SIO2SD smoke before
choosing whether to tag, push or publish.
