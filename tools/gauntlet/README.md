# Region enemy gauntlet

Use a source checkout with its npm dependencies installed and a prepared
Atari800 7.1.2 trace tree for this revision. Both commands build the checkout
in a private workspace under `.cache/`. With `--atr`, the build must match
the supplied disk byte for byte. Each replay boots a fresh copy. The harness
selects the requested level at the first campaign start and retains the
existing campaign-win life floor and joystick policies.

```sh
node tools/gauntlet.mjs capture --source=/path/to/candidate --atr=/path/to/candidate.atr \
  --atari800-source=/path/to/atari800-trace --out=/path/to/new/critic --verify-repeat

node tools/gauntlet.mjs metrics --source=/path/to/candidate --atr=/path/to/candidate.atr \
  --atari800-source=/path/to/atari800-trace --out=/path/to/new/metrics \
  --round=2 --previous=/path/to/previous/metrics.json --critic=PASS
```

Omit `--source` to build this checkout, or `--atr` to use the disk the command
builds. Choose a new output directory for each run. Metrics flies all 36
natural routes, and the same 36 cells with the aggressive bot
(`boss-aim-careless-aggressive`: the road sweep at HPOS 78-170, 56 frames a
side, the ship held at mid-screen Y 146-153 on the road and in the fight, the
rail guns first). P1 times the aggressive routes with the natural and quick
ones: VS65-183 found this profile over the PAL gate on capital sectors (the
island contact), and VS65-184 registered it so the gate cannot regress. Capture flies all three difficulties on levels with region
enemies, using the build's bindings, plus every other level's PILOT route for
its boss, and sweeps all 36 if the bindings are unavailable. Set `--jobs` to
control concurrency.

## Graphics critic

Give the fresh critic only the output directory. Filenames identify the type,
level, difficulty, admission, phase, and host frame. The capture samples the
visible entry, armed telegraph, emitted shot, exit, hit flash, and the first
breakup frame. PNGs show the 336 × 240 PAL viewport at 3× nearest neighbour.
Context frames show the lead-in, aftermath, and the type with a
Heavy when the route actually overlaps them. A separate Heavy context frame
shows the nearest formation when there is no overlap. A Heavy frame needs a
drawn member (PMG rows published, left edge at HPOS 64-176), not just a live
formation: VS65-178 found that the formation's first frame (nothing drawn yet)
and last (off the playfield) read as a missing Heavy, and a debris rock as one.
Every flown route also gets its boss fight as `L<n>-D<d>-boss-<pose>-h<host>.png`:
the entry banner, the fight 40 frames in, the first laser warning and beam, the
first part destroyed, the first hull hit, the midpoint and the last frame
before the defeat. The command exits nonzero when a boss pose is missing. The command reports
missing phases on stdout and exits nonzero when an encountered type has an
unobserved phase. `--verify-repeat` independently renders the same host frames
again and compares their PNG hashes. Round 3 adds the existing stock critic
poses.

VS65-239 (owner decision 2026-12-09 ~21:50, 4): on every level whose run binds
a capped type (`spreadCap`, the Sever), capture also flies the **Spread
fixture** on each difficulty: the natural route again, with the Spread booster
staged by RAM pokes 60 frames before the type's first admission (booster slot
2, state 4, its 600-frame timer). Its pictures are named
`<type>-spread-L<n>-D<d>-enc<k>-<pose>-h<host>.png` (staged, diagnostic): the
warning, the hits, the death and the three frames from each deflect on
(`deflect-f0..f2`), and one `...-enc<k>-sheet.png` per encounter with a deflect
puts them side by side with the warning. The command exits nonzero when no
Spread fixture route shows a deflect.

## Play tester

Give the independent tester the ATRs, this usage, and the route tooling.
`metrics.json` includes the 36 cells, branch-independent disk SHA-256, quick
timings, region stats, and P1–P10 outcomes. `metrics.md` provides the tables.
The same input shape accepts Round 3's original `route-results.json` for
comparison. The rate uses boss deaths divided by elapsed fight minutes and
recomputes the previous rate from raw counts. Progression uses the active
gameplay clock at boss defeat, as in length pass A. Drought includes the entire
road between start and the last sector, including the opening and tail.
Interior gap measures only gaps between weapon drops. Boss-entry hull is
sampled before the handoff. The PAL timing audit treats the boss-entry load
as a transition, outside the per-frame cycle gate.

VS65-239: metrics also flies the Spread fixture (above) on each capped level
and difficulty and reports, outside P1-P10, every hit on the capped type in
order with its frame: `capped` (a Spread hit at full HP the plate took - the
member survives, with the deflect frame it showed: 4 in transit, 5 the armed
deflect), `passed` (a Spread hit that dealt the stock damage) or `basic`; and
the route's peak, frames over 32,568 and misses (any of those, or a failed
route, makes the command exit nonzero). The native observer writes a
`deflect` event on every deflect-frame write. The accepted-cells record also
takes P4 cells (deaths, at most) and P6 cells (boss-entry hull, at least).

Region admission uses record 0 and the installed look key. Kills use the
Light hit return code, and escapes require an observed exit before the slot
clears. Unfinished and reset encounters count as unresolved. Projectile
attribution follows the emitting look through the hostile slot until release,
including damage after the emitter dies. Hull damage comes from the shared
damage gate's actual health write, including a lethal hit's remaining hull.
Contact damage is attributed to the Light slot that called the gate. Dock
use and healing come from the dock routine, so a traversal at full hull
counts as use with zero healing.

P2 asks that a type's reveal level (the first level whose run flies it: L2
for the Lockbolt since VS65-185) meets it on every difficulty; its kill share
(25-90 %, with at least one escape) counts from the reveal level on (owner
decision of 2026-12-04: "P2 counts from L2"; VS65-181 had counted from the
level after L1's tuned reveal). P5 fails a cell
whose boss death rate rises by more than 0.5 a minute or whose beam hits rise;
fewer beam hits pass (VS65-181; the gate wanted the same count before).

The built-in registry describes Lockbolt. Pass `--types` to name additional
look keys and declare which ones P2 should assess. For example, contents
`{"192":{"name":"Lockbolt","reveal":2}}` register one new type at level 2.
The image selector reads kit phase names from the build manifest, with a
fallback for the original Lockbolt encoding. Source builds with mismatched
native observer anchors fail early.

A fresh critic and tester run each round independently. Rounds 2 and 3 add
pickup hunts, beam dodges, and scripted dock traversals. Both PASS outcomes
permit owner smoke. Otherwise apply one focused fix before the next round.
Send the evidence to the owner after round 3. A PAL hard failure stops the
loop. Missing comparison evidence is reported as SKIP and cannot grant
owner smoke.
