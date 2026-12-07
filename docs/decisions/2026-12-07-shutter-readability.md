# Shutter readability — owner decisions of 2026-12-07 ~19:15

| # | Decision | Source |
| --- | --- | --- |
| 1 | **Accept the L6 Citadel tier-2 ROOKIE boss fight at 71.6 s** (band 73.4-89.8 s; option A of the VS65-213 report: the L6 Shutter's arrival state decides it, and every L6 binding that keeps the curve in band adds gauntlet cells on L6). Recorded in the accepted-cells record ([2026-12-07 Shutter recurrences](2026-12-07-shutter-recurrences.md#accepted-cells-current-values)) and in `tests/boss-order-scale.test.mjs`, which passes that cell alone at 71.6 s or nearer the band | Owner, 2026-12-07 ~19:15 (VS65-216 brief; VS65-213 report) |
| 2 | **Fix the Shutter's readability, graphics only** (graphics gauntlet VS65-214 FAIL): the blocked-shot reaction gets its own look that cannot be confused with the open lens or its attack (G1, major, L6 and L9); on L9 the lens centre stays readable through the whole pulse (G2); on L5 both halves of the silhouette stay right before a block (G3). Hostile hue only; the Lockbolt, the Scuttle and the Spire unchanged; gameplay identical | Owner, 2026-12-07 ~19:15 (VS65-216 brief; critic VS65-214, play tester VS65-215 PASS) |

As built (VS65-216, [overlays v2 §23](../plans/overlays-v2.md#23-shutter-readability-vs65-216)):

- **G1:** a blocked shot shows the Shutter's own block frame - the shut
  louvres and brackets, the struck bottom slat split at the centre with
  sparks above and below it, hostile hue only - for three frames on the shut
  box (tip state 4), never the common streak; the frame the lens opens it
  ends, and the open frame shows the clean lens (it had shown the open-lens
  hit frame).
- **G2:** the pulse frame swells the lens to a band across the casing; the
  lens's centre is lit in every open frame, so on one-colour L9 the warning
  never reads as thin bars like the shut louvres.
- **G3:** the Shutter's runs patch the PairShot render's solid test with a
  hook: a bolt over a cell of the Shutter's pair publishes nothing on the
  frame before the contact registers (the tick moves the Shutter after the
  hit scan), so both halves stay; the bolt is live and the next frame's scan
  blocks or hits it as before.
- **Gameplay identical:** the 36 natural, 36 aggressive, 13 alternate and 2
  quick routes equal VS65-213's in every gameplay field; the Lockbolt's,
  Scuttle's and Spire's waves are RAM-identical to `8bc63bc`, charset
  included; the boss curve re-measured identical in every cell.
