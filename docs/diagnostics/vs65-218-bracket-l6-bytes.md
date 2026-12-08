# VS65-218 (T8) · the Bracket does not fit L6's run beside both recurrences

**Result: `BLOCKED_L6_RUN_BYTES`.** L6's run with the Scuttle, the Shutter and
the Bracket links at **1,579 B of 1,405 B (174 B over)**. The owner chooses
the recovery (section 5).

> **Resolved 2026-12-08:** the owner chose option A; VS65-221 applied the
> patch, dropped the Shutter's L6 binding and bound the Bracket on L6 and L8
> ([decision](../decisions/2026-12-08-bracket.md),
> [as built](../plans/overlays-v2.md#24-t8-as-built-vs65-221--the-bracket-on-l6-and-l8)).

- **Base:** `fix/vs65-216-shutter-readability` `6478da0`. Branch
  `feat/vs65-218-bracket`.
- **Measured** on the normal build's linker output (`__REGION_RUN_SIZE__`, the
  `REGION_RUN` segment) unless marked ESTIMATE.
- **Not changed:** production code, data and bindings. The base tree builds the
  ATR VS65-216 delivered (SHA-256 `107f01e4…3da260`).

## 1. What was measured

The Bracket was built as the mockup specifies:

- [docs/plans/new-enemy-mockups.md](../plans/new-enemy-mockups.md) (branch
  `docs/vs65-171-new-enemy-mockups`), variant A "Split jaws";
- a kit type plus one new verb;
- bound on L6 s2 w1 (the hook-climb Interceptors, WaveDef 3), after the
  Scuttle's and the Shutter's L6 bindings, so those two keep looks `$C0` / `$C1`
  and their phase numbers.

The implementation is [vs65-218-bracket.patch](vs65-218-bracket.patch). It
applies to `6478da0`.

- **Type** `assets/regions/types/bracket.json`:
  - HP 3, 20 points, 2 members, spacing 176;
  - lanes 48 / 200: the edges the members start from;
  - look, armed, pulse and hit frames, hostile hue only. The mockup's COLPF1
    shading is the allied steel, so it is drawn in R; the lamps are W, with
    `onWhiteHighlight` R.
  - Seven phases:

    | Phase | What it does |
    | --- | --- |
    | approach | drops onto the top rail and holds row 24 |
    | mark | blinks for the warning triple |
    | release | fires one PULSE, waiting at most 8 f for the token |
    | cross | moves to the opposite stop |
    | mark2 | as mark |
    | release2 | as release |
    | climb | top exit |

- **Verb** `KIT_HAS_STOP` (`src/c/region-kit.c`, `scripts/region-content.mjs`):
  - At admission it samples `P = (player_x + 6) & $FC`, as stock paths aim, and
    keeps `P − 16`.
  - Target code 3, shared with `KIT_HAS_PLAYER`: the generator refuses a run
    that uses both.
  - The stop is 16 HPOS beside P on the member's flank side, or on the other
    side when the cadence match bit (bit 2) is set, which is free at every-frame
    cadence.
  - A stop outside 48-200 skips that phase and the two after it (its mark and
    its shot). The generator checks that the chain is consecutive and that the
    skip target does not blink.
  - The reference model (`simulateKitFlight`) has the same rule.
- **Model figures** (the build's own simulation; `bracket-model.log` in the task
  cache):
  - The longest life is 138 / 122 / 106 f, under the 176-f spacing, so one
    member is live at a time.
  - Stops are at P ± 16. Near a wall the outward stop is skipped and the inward
    stop fires: P 48 → one shot at 64; P 208 → one shot at 192.
  - Every column stays within 48-200.
- **Dormant cost:** with the type unbound, every run compiles `KIT_HAS_STOP 0`
  and the ATR is byte-identical to the base.

## 2. Run bytes (of 1,405)

| Level | Types | Base | With the Bracket |
| --- | --- | ---: | ---: |
| L2 | Lockbolt | 1,157 | 1,157 |
| L3 | Lockbolt, Scuttle | 1,254 | 1,254 |
| L4 | Scuttle, Spire | 1,259 | 1,259 |
| L5 | Spire, Shutter | 1,392 | 1,392 |
| **L6** | **Scuttle, Shutter (+ Bracket)** | **1,377** (28 free) | **1,579** (**174 over**) |
| L7 | Spire, Lockbolt | 1,269 | 1,269 |
| L9 | Shutter | 1,280 | 1,280 |
| L1, L8, L10-L12 | none | 18 | 18 |

Where the +202 B go (label differences, base vs Bracket L6 listings):

| Part | Bytes |
| --- | ---: |
| Look + armed, pulse, hit cells (4 × 16) | +64 |
| Type record 6 + binding 6 + phases 7 × 5 | +47 |
| `kit_tip_group` entry, `rk_stop` | +2 |
| Stop target and skip in `flight()` (incl. one `beq` → `jeq` widening) | +76 |
| The sample at admission (`region_c_tick`) | +13 |
| **Total** | **+202** |

The mockup's estimate was 106-128 B. It left out the three telegraph cells the
trimmed kit needs for every type of a `KIT_ALL_FRAMES` run (48 B), and the verb
costs about twice its 30-52 B allowance.

## 3. Variants (same patch, bindings or type changed)

The window was enlarged for measurement only
([vs65-218-measure-window.patch](vs65-218-measure-window.patch): run window
$0800, tail $13FD, the build's and the ABI's run size). Option A was also built
in the real window by the normal build.

| L6 run content | Bytes | vs 1,405 |
| --- | ---: | ---: |
| Scuttle + Shutter + Bracket | 1,579 | 174 over |
| Scuttle + Shutter + one-stop Bracket (approach, mark, release, climb) | 1,564 | 159 over |
| Shutter + Bracket (Scuttle's L6 recurrence dropped) | 1,482 | 77 over |
| **Scuttle + Bracket (Shutter's L6 recurrence dropped)** | **1,349** | **56 free**. Normal build, real window: PASS, boot 208 sectors unchanged |
| Bracket alone | 1,252 | 153 free |

## 4. Trims that keep the other types RAM-identical

The base L6 run is:

- header 8 B;
- looks and telegraph cells 144 B;
- P2 dispatch, INSTALL and site tables 181 B;
- the ASM half (tables, veneers, hit, `region_kit_tip`) 206 B;
- C data and statics 91 B;
- C code 747 B: `wave_arm` + `tip` + `load` + `flight` 564 B, `tick` 155 B,
  `hit` 28 B.

VS65-212 already took 94-113 B out of the kit. The trims left are small (all
ESTIMATE):

- **A tighter stop verb:** skip without reloading the phase, and test the range
  with one compare: −10 to −15 B.
- **A constant member count** when every type of a run has the same one (all
  are 2): −3 to −5 B.
- **Nothing bigger in data:** the telegraph cells cannot shrink without a
  sparse format. Every current type changes most rows in its armed frames, so
  the gain is small.

Together about **−15 to −25 B against 174 B needed**. Closing the gap would
mean taking about a quarter of the interpreter out. Moving decisions out of C
into hand ASM would do that, but AGENTS.md's C/ASM ownership forbids it. No
trim was committed.

## 5. Options for the owner

| Option | L6 run | Effect | Risk / follow-up |
| --- | ---: | --- | --- |
| **A. Drop the Shutter's L6 recurrence** (it stays on L5 and L9) | **1,349 (56 free)**, MEASURED | L6 = Scuttle (post-capital) + Bracket reveal (s2 w1, before the capital) | The accepted L6 tier-2 ROOKIE boss cell (71.6 s) was set by the Shutter's L6 lanes; the curve must be re-measured (VS65-212, without the L6 Shutter, had 73.7 s, in band). L6's P7 relaxation was granted with the Shutter recurrence; L6's length changes (−1 Shutter wave, +1 Bracket wave). VS65-213 found that waves in L6's first two sectors leave the boss curve alone but added P5 L6 cells: the Bracket's s2 w1 needs the gauntlet |
| B. Drop the Scuttle's L6 recurrence | 1,482 (77 over), MEASURED | Does not fit alone | Would still need 77 B |
| C. A smaller Bracket beside both | ≥ 1,564 (≥ 159 over), MEASURED one-stop | Does not fit | A data-only single stop without the verb is still ~1,470 B (ESTIMATE) |
| D. Reveal the Bracket on L8 instead (its planned recurrence level; L8's run is empty) | L8 ~1,252 (ESTIMATE, as Bracket alone) | L6 keeps both recurrences and gets no reveal | A plan change: campaign-enemies-v2 §3 names the Sever as L8's reveal |

**Recommendation: A.** It is the only measured option that keeps the Bracket
as designed on L6 with room left (56 B). It also keeps every other type's
run, data and code unchanged: only L6's binding list changes. The Shutter is
still revealed on L5 and recurs on L9.

## 6. Reproduce

```text
git apply docs/diagnostics/vs65-218-bracket.patch
git apply docs/diagnostics/vs65-218-measure-window.patch   # measurement only: never commit
node scripts/build.mjs        # fails at the disk layout after the runs link; the L6 run is linked
grep __REGION_RUN_SIZE__ build/region-run-l6.lbl            # 00062B = 1,579
git apply -R docs/diagnostics/vs65-218-measure-window.patch
git apply -R docs/diagnostics/vs65-218-bracket.patch
```

For option A, apply only the Bracket patch, drop the `"shutter", "level": 6`
binding from `assets/regions/bindings.json` and run the normal build.
