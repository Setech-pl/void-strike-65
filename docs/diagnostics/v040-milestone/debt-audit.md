# v0.4.0 debt investigation

No gameplay, enemy data, HP, cadence, speed or pickup-rate changes were made.
All changes below affect host tooling, fixtures or documentation.

## Preview canvas — fixed tool defect

The accepted full-height playfield placed the initial fighter below the old
192-source-row canvas. Gameplay previews now allocate the canonical 240 source
rows (640×480 output), keep the gameplay charset in ANTIC 4, switch to the HUD
charset in ANTIC 2, and bound PMG drawing by the actual canvas. Menu and loader
previews retain their own sizes. The original mutation check now sees a changed
fighter shape; the preview and capital suites pass 34/34. The loader integration
expectation was also updated to 640×480 and its affected file passes.

## HUD / VOID LANCE contract — stale documentation

The accepted M6 contract (§BL/§BO), `src/c/lance.c` and the linked tests agree:
50-frame charge, half forward speed, full sideways speed, no ordinary shots
while aiming, one-second recovery after launch, release-to-rearm after a
cancelled hold, wait over an invalid/empty lock, and stock spent on a successful
kill. The English and Polish player guide still described the former 1.5-second
charge and ordinary firing during charge. Both guides now describe the accepted
behavior. No lance or HUD game code changed.

## NMOS collision / raster disagreement — fixed oracle

The original binary bracket (`5bc8d51`, accepted HUD relocation) identified a
change in the comparison, not a confirmed game collision bug. The oracle walked
only the active continuation and omitted the wrapped list's JMP and seven-line
blank header, giving an eight-scanline origin error. It also prebuilt the next
rotation while leaving the active continuation on the old rotation. The fixture
now decodes the actual blank opcode and wrapping header, verifies the JMP, and
initializes the rotated active lists before reconstructing the raster. Expected
hit/miss answers remain unchanged. All 210 owner/slot/rotation/Y combinations
pass; production collision code is untouched. The independently captured native
capital/player geometry report is regenerated separately.

## No-kill elite (b) admission — remains open

The exact original failing assertion remains in
`tests/level-one-waves.test.mjs:223`. Reproduction:

```sh
node --test --test-name-pattern='sector flow: with no kills' tests/level-one-waves.test.mjs
```

The linked NMOS timeline uses its existing fixed kill policy before sector 2,
then real Light ticks and no kill policy. EASY enters elite (b) at 3923 and leaves
at 4423, with no new Heavy formation; NORMAL 3794–4238 also has none. HARD
3714–4114 admits Raiders at 3736. Preceding Bombers are admitted at 3810 on EASY
and 3740 on NORMAL. Their lifetime/capacity spans the following sector's
admission window. The Director cancels unspent requests at the sector cut.
[Exact timeline data](no-kill-nmos.json).

Native follow-up uses the real level-1 sector-0 route, neutral joystick, fire
delayed beyond the 5000-frame run and diagnostic lives held at three. NORMAL's
elite (b) spans trace 3611–4078 with `enemy_state=1` throughout and zero formation
admissions; EASY admits one at 4339 inside 3972–4471. Neither native run fires a
fighter shot. These are no-fire observations, not a claim that contact never
kills an enemy; they do not duplicate the NMOS probe's pre-sector-2 kill policy.
[Native result, raw CSV hashes and command](no-kill-native.json).

This establishes a reproducible content/admission omission on NORMAL. Its exact
historical introduction and owner intent remain unconfirmed; the earlier Heavy
policy bracket is not presented as a bisect of this separate observation. A
wave-window/lifetime change would be gameplay/balance work. The assertion stays
open for a separate owner-authorized content fix; no expectation was weakened.

## Other repaired infrastructure

- The SIO diagnostic preparation used L2 CPU read wrappers after removing their
  header. Private diagnostic copies now restore ordinary memory accessors.
  Two baseline setup failures and all eight affected tests clear.
- Exit observers now generate ownership images after their fresh route builds.
- Checked boss death bypasses the former fighter frame-end hook. Real defeat,
  death-engine entry and handoff PCs are journaled, with an independently
  sampled pre-reset active clock. No synthetic timed frame is added. Missing
  defeat and inconsistent-clock negative controls fail as intended.
- Focused replay success now includes behavioral clauses, and curve resume
  rejects failed or differently bound cached replays.
- Engine screenshot generations were counted at every matching startup PC,
  including OS execution and the checked-read re-entry. They now count completed
  initialization after a real start-summary transaction. The 150-frame probe
  reports generation 1 and saves all 150 consecutive images.
- The menu audit uses the separately linked display-list ranges, starts each
  generation at its first published input poll, ignores OS startup lookalikes,
  and disables the emulator disk LED in its private config. The accepted raster
  hash is unchanged. Its longer observation timeout accommodates checked menu
  reloads; the real-SIO frontend gate remains 1402.
- The arena transport total is repinned from 214 to 213 sectors after the
  measured reader packing. Both occupied-sector assertions retain exact checks.


## Fresh trace follow-up: pickup and contact fixtures

The fresh pickup-overlap failure reproduces with the former 256×192 native
screenshot crop. The capsule leaves that crop before collection at the accepted
lower fighter position. Sequence, traversal and contact captures now save the
full 384×240 PAL framebuffer, restoring the host viewport afterward. Raster
windows derive the horizontal crop from actual image width. The overlap clause
passes on the full capture with its completeness and post-collection thresholds
unchanged.

The appended `slotN_type/state` CSV columns were left as strings. The numeric
parser now decodes them, so the existing traversal predicate recognizes actual
slot-0 debris. Release checks the capsule slot and empty P3 while independently
validating any surviving debris; it no longer demands that unrelated slot 0 be
empty. Negative controls reject a remaining capsule, foreign slot, wrong slot-0
type and residual P3 rows.

The accepted fourth capsule, LIFE (type 3), can leave an existing weapon booster
running. Weapon rotation now reads the actual observed slot type, validates
ordinary type→mode mapping and non-repetition per replay, and records LIFE
collections separately. Negative controls retain wrong/repeated ordinary-grant
failures.

Capital geometry's former 450/600-frame budgets expired during the accepted
slower approach. Its 1200-frame windows reuse the existing contact preamble,
which protects only the approach, then releases all state holds before the real
damage pipeline. The steering target is the clear middle corridor (HPOS 124),
so island contact does not consume cooldown before the bolt. Exact top/middle/
bottom/one-scanline-miss geometry remains required. The lifecycle contact fixture
asks for a real hit and sixteen rasters; its capture no longer additionally
requires one exact edge alignment. Multiple moving shell slots can legitimately
query collision in one frame (1–3), while the canonical player damage call must
still occur exactly once. The allied window ends after its first 16-frame
contact sequence, before the next bolt; this changes the diagnostic observation
window, not the game's schedule.


## Fresh curve: retained target mismatch — remains open for M8

All 108 replays are valid, correctly bound and finished; all 18 cells have three
replays. The evidence-binding assertion now passes. A different assertion,
`tests/boss-order-scale.test.mjs:86`, first fails on Spine EASY (levels 7–8):
104.3 calibrated seconds versus the retained target 89.6 ± 8 (6.7 above the upper
bound). The calibrated seconds follow the existing §AH plain/aiming-bot ratio;
they are not hardware wall-clock play time. The full affected file is 4 PASS /
1 FAIL. Copying only the fresh curve into the isolated unchanged-main export
reproduces the exact same test and first assertion/message (4/1). The curve input
hash and all game sources/data match main. This is newly exposed baseline
balance debt, not a gameplay regression introduced here. The target and gameplay
are retained and the observation is recorded for M8. Only this first failure is
claimed as the unit result; later assertions in the same test were not reached.

## Checked-death DLI ownership — observer repair

The fresh lower-laser run first changes the cumulative DLI error count from 0
to 92 on the first restarted-game row, trace 5851 / host 7839. Every preceding
ordinary boss row has zero errors and exactly two palette row switches. The
real defeat PC is host 7102, the checked death-engine entry 7194 and handoff
7370. The 92 intervening strobe/read frames were being interpreted as ordinary
boss DLI phases while the boss overlay flag stayed set. The dedicated death
observer independently reports exactly 92 strobe frames, 275 read DLIs and zero
read-DLI errors (all four boss routes pass). [Before-repair boundary and
journal](death-dli-before.json).

The ordinary DLI and row-switch observers now stop at the actual defeated-boss
PC/phase boundary; checked death remains covered by its dedicated observer.
Only their incomplete-frame arming flags are cleared. The cumulative ordinary
error counter is not reset, so any error before defeat still fails the gate.
No session name, frame range or error count is exempted.

## Native overlapping-bolt oracle — observer repair

The old native walker scanned a whole row for the first glyph pair 126/127,
then assigned that pair to every bolt on the row. A captured example has allied
footprint token 20 and hostile token 30, yet reports both at screen column 19.
The hostile driver consequently follows the allied bolt. [Exact counterexample](collision-overlap-oracle-before.json). The walker now selects this slot's
published renderer footprint and verifies its actual screen codes and glyph
rows. The comparison still rejects disagreement between the independently
decoded physical Y and the production collision cache. Exact top/middle/bottom
hit and one-scanline-miss checks remain in force.

## Overlapping contacts during cooldown — validator repair

The lower contact run invokes the damage gate at trace 778 (10→8 hull), then at
789 with hull unchanged at 8 and cooldown 14. A second shell can reach the gate
while cooldown correctly rejects damage. The old validator treated an entry
as successful damage and also forbade later, separate legitimate contacts in
the whole 1000-frame run. The capture validator now checks the first contact's
16–25 observed frames: exact two-unit damage, three lives, 25-frame cooldown and
unchanged hull/lives with the exact decrement afterward. It records all pipeline
entries and later applied-contact frames. Negative controls reject repeated
hull damage, lost lives, wrong cooldown and an undersized observation window.


## Image-qualified laser PC — observer repair

The laser counter's first eligible entry was actually trace763 in the capital,
with boss state0, no laser state and hull10→10. The boss callback PC aliases
valid capital code while that overlay is unloaded. It also falsely latched
"laser contact seen", changing this diagnostic bot's later input. Live hooks
now require the loaded owning image; the raw CSV decoder uses the same ownership
rule when reading earlier captures. Timing fields are untouched. The affected
lower-laser route is rerun to regenerate both its input history and contact
screenshots. [Pre-repair counterexample](laser-pc-alias-before.json).

The lower Allied fixture retains its original input. Its first requested
Allied contact is 8→6 hull after a prior Hostile hit, with three lives and the
correct 25-frame cooldown. The validator selects an applied contact of the
requested owner and requires exactly two hull units, rather than assuming the
fighter must still have its initial ten units. Earlier other-faction contact
is visible in the raw trace and preceding hull value; it is not relabeled as
an Allied hit. No gameplay is changed.


The exact native geometry driver aligns vertically at a staging column before
entering the horizontal sweep. It waits at a neutral row during the scrolling
warning, then follows the launched slot's physical footprint. This avoids
accidentally testing a different edge while the ship is still moving vertically.
The top/middle/bottom/one-line-miss predicates themselves are unchanged.


The laser contact latch now requires the already-documented fixture premises:
whole hull, alive, no cooldown/invulnerability and no Shield. Incidental real
contacts still increment the source counter; they do not complete the requested
full-hull subject or stop the seeking bot. Its 9500-frame upper budget now ends
at the first level-end summary, using the existing endpoint, so a second game
cannot add an unrelated boss entry. The exact HARD ten-unit lethal-contact,
warning, beam-envelope and no-repeat-while-dying assertions are retained.


The native geometry suite now passes all 16 exact cases. The HARD Hostile middle
case reaches the requested edge with two hull units remaining and correctly
dies (2→0 hull, lives3→2, lifecycle1, cooldown25→24). The validator now checks
both canonical surviving and lethal outcomes; negative controls reject missing
life loss, a missing dying state, wrong damage and a second-frame life loss.
No collision answer or geometric tolerance was changed.

For the dedicated full-hull laser fixture, the existing native respawn-state
preamble now protects the approach up to checked boss entry, rather than hoping
the bot arrives undamaged. It releases before the fight and holds no fight HP
or invulnerability. The report explicitly records this diagnostic allowance.
Pure campaign timing is covered separately by the registered native routes.

An overlapping diagnostic invocation exposed capture cleanup shared across
unrelated routes: it removed the static pickup pictures after they were
measured. Cleanup now follows only the requested session kinds. The missing
static capsule/Rapid/Spread and sequence captures are regenerated; existing
raw frame timers are unaffected.

## Final release fixture audit

The lower-laser approach now uses the existing diagnostic respawn preamble only
until row 96 of the final OPEN sector. It releases FIRE during that preamble,
then releases all state holds before the boss read. This gives the native
respawn controller its required new FIRE edge and keeps the entry HUD stable.
At trace 4306 the first whole-hull subject takes HARD's 10→0 damage, after 25
warning frames, with one damage call and no repeat while dying. The full 9500
frame route retains ordinary timing and entry checks; boss defeat is not a
requirement of this contact fixture. The separate completion routes prove it.

The dedicated capsule sequence formerly chased the capsule into the fighter
before its sixteen effect-free rasters completed. P0 legitimately hid P3; its
grey pixels do not contain the capsule colour bits. Rather than weaken the
complete-silhouette check, that fixture now releases FIRE and parks clear using
ordinary joystick input while a capsule is queued/drawn, then resumes its hunt
after the sixteen captures. All existing completeness, uniqueness and two-line
motion assertions are retained.

Desktop SDL cannot connect to macOS GUI services in this sandbox. Showcase
capture now has an explicit host-only 336×240 PAL viewport option, used with
SDL's dummy driver. Contact and sequence evidence use the full 384×240 buffer.
Each helper restores the viewport after saving. The gallery is visually
re-inspected; the opening breakup capture moves to frame 40 and captions no
longer infer debris breakup or a bright engine phase from old frame pins.

The final evidence tests exposed four stale assertions in three test cases:

- START GAME command count: the old 38-sector expectation omitted the accepted
  11-sector menu, 14-sector L2 and 15-sector content runs. The independent
  manifest-based sum now expects 78 and still requires one command per sector,
  verified images and zero wire retries.
- Its old 51-frame level-read band described the former 13-sector image. The
  accepted image has 16 sectors and measures 60 frames; the same approximately
  four host frames per sector gives a 64-frame band.
- Integrity replay total: M3 moves HARD hunt-fire6's boss entry beyond its fixed
  5000-frame observation. The five fixed budgets now contain three checked
  entry transactions, giving 22997 ordinary frames. The test derives each exact
  count from its fixed budget and the independent entry-observer session list,
  and also checks the five replay identities.
- The DLI test derives duration from those same measured frames (459.94 s),
  retaining zero DLI violations, maximum two DLIs, pause invariants and pickup
  cycle minimums. No native frame is synthesized or dropped to match an old pin.
