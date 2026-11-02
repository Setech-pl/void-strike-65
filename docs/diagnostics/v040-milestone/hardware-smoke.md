# Owner hardware smoke — v0.4.0

Use a stock 65XE PAL, joystick port 1 and SIO2SD. Record the ATR SHA-256,
SIO2SD/firmware, BASIC state, display connection and result. Only the owner
records hardware acceptance. No release tag or publication is authorized here.

Use `dist/void-strike-65.atr` for release behavior. Its final identity is in
[the milestone report](report.md). The separate debug disks in
`build/play/v040-debug/` and [their hashes](debug-delivery.json) expose level 2,
capital and the other bosses; they are not release media.

- [ ] Cold boot the release disk with BASIC enabled, without holding OPTION;
      repeat with BASIC disabled. Loader, menu and first input appear cleanly.
- [ ] Change difficulty, sound and music; return through OPTIONS and start.
- [ ] Play level 1 through Heavy and Light waves, capital, boss, summary and
      return to the menu. Check damage feedback, holes/skins, shot impacts on
      islands/hulls, pickups including LIFE, bottom HUD and respawn.
- [ ] Play `level-2.atr` from sector 0 through its waves and capital. Look for
      strips at capital entry, four-Light readability, distinct paths/endings,
      tracking convergence and visible entry gaps. Record tempo observations
      for M8; the diagnostic does not imply balance acceptance.
- [ ] Use `capital-480.atr` and `capital-960.atr`: steer and brake through the
      corridor, take allied/hostile bolt and island contact, and exercise Spread
      fire against islands and hulls. Check edges and transitions for residue.
- [ ] Play all four direct boss disks: `boss-r1.atr` (Blockade Breaker),
      `boss-r2.atr` (Void Citadel), `boss-r3.atr` (Siege Spine), `boss-r4.atr`
      (Bastion). Exercise weapons, fields/lasers and escort, VOID LANCE charge,
      cancellation, empty/invalid lock and successful launch. Destroy each boss
      and observe breakup, summary and menu return. On Spine, destroy both
      nacelles in each order and inspect the B3 links and lower-third wrecks.
- [ ] Pause during fighter, capital and boss play; resume, then pause/quit.
      Verify a clean menu and a clean new game, with no PMG or audio residue.
- [ ] Reach GAME OVER; start again and verify score, hull/lives, pickups and
      engine animation reset correctly.
- [ ] Press RESET from gameplay (also from a boss), confirm BASIC stays out,
      reboot to the frontend and start a clean game.
- [ ] Watch and listen throughout for flicker, missed-frame artifacts, slowdown,
      stuck sound, stale shots, wrong colours and SIO stalls. Preserve a photo
      or video plus disk identity and reproduction for any failure.

Release handling after smoke remains the owner's: commit the prepared chunks
if needed, review the final gates/debt list, then decide on tag, push and GitHub
release. No emulator result substitutes for this checklist.
