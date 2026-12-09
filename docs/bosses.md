**English** · [Polski](bosses.pl.md)

# Bosses

Every level of the campaign ends on a boss. There are twelve levels, in four
regions of three, and a different boss ends every level: the four take turns
in order - Blockade Breaker, Void Citadel, Siege Spine, Bastion - so you meet
each of them three times, tougher every time (see *Three appearances* below).

> **Release v0.3.0 ships level 1, which ends on the Blockade Breaker.** The
> Void Citadel, the Siege Spine and the Bastion come with the campaign, when
> the levels that lead to them are added. Their pictures here are from review
> builds that start at the boss. They are marked
> <img src="media/badges/coming-soon.svg" height="16" alt="COMING SOON">.

Difficulty is **ROOKIE / PILOT / ACE**, in that order wherever three numbers
are given. Fight lengths were measured with the game's aiming test bot on
every campaign level (see *Every level's boss* below). The
[enemies](enemies.md) have a page of their own.

| Boss | Levels | Signature | Fight on PILOT, by level |
| --- | ---: | --- | ---: |
| [Blockade Breaker](#blockade-breaker) | 1, 5, 9 | twin laser cannons that take turns | 61 / 92 / 98 s |
| [Void Citadel](#void-citadel-) <img src="media/badges/coming-soon.svg" height="14" alt="COMING SOON"> | 2, 6, 10 | a gravity well | 71 / 98 / 111 s |
| [Siege Spine](#siege-spine-) <img src="media/badges/coming-soon.svg" height="14" alt="COMING SOON"> | 3, 7, 11 | a force field | 73 / 118 / 120 s |
| [Bastion](#bastion-) <img src="media/badges/coming-soon.svg" height="14" alt="COMING SOON"> | 4, 8, 12 | sliding gun rails and armoured bays | 78 / 123 / 148 s |

---

## How every boss works

<img src="media/bosses/breaker-banner.gif" width="640" alt="Nine seconds from level 1: the playfield clears, the screen goes black, the Blockade Breaker's banner appears with WARNING, its name, INCOMING and a loading bar, then the boss arrives">

In the current candidate build, destroying the last weapon makes the wreck's
insets pulse through the shades of the boss's own hull colour in the fight
view. Secondary explosions build up, then its crown flies
up and its wings fly apart at different, randomly chosen speeds. The playfield
shakes hard and then settles while the HUD and player ship stay steady. The
destruction lasts about 3.5 seconds, with a final warm flash before the summary.

- **Arrival.** When the level's last sector is clear, the screen goes black
  for a third of a second. The boss's banner follows: its picture, WARNING,
  its name and INCOMING, over a bar that fills while the boss loads from the
  disk. Then the boss appears as a band across the top of the screen.
- **Modules.** A boss is built from modules: armour plates, guns, laser
  cannons, and on some bosses a core.
  - Armour in front of a weapon must fall before that weapon can be hit.
  - The hull between the modules cannot be destroyed, and your shots stop
    on it.
  - A module flashes on a hit it survives. A destroyed module leaves a wreck.
- **Guns** fire pulse shots straight down. Each costs a tenth of your hull.
- **Laser cannons warn before they fire.** The cannon's muzzle heats, a thin
  line flickers in two shades of amber (only the brighter one while your
  ship's hit flash lights the screen) and a rising tone plays, by default
  for 0.8 / 0.64 / 0.5 s. Then the beam burns straight down for one second, a
  solid pink column, brighter than the warning. A beam costs half your hull on ROOKIE and the
  whole hull on PILOT and ACE. A cannon reloads, by default, for 6 / 4.5 / 3 s.
  Some levels change these (see *Every level's boss* below). Leave the column
  while it warns.
- **The escort.** From the first gun or cannon you destroy, an Interceptor
  arrives every three to four seconds, one at a time, until the boss falls
  ([the boss escort](enemies.md#the-boss-escort)).
- **The last stand.** On the Void Citadel, the Siege Spine and the Bastion,
  each surviving weapon fires three-shot volleys at half its reload once the
  last armour falls. The Blockade Breaker has no last stand.
- **Difficulty and level** scale the bosses' modules: each level sets how
  many hits they take on ROOKIE, PILOT and ACE, as a multiple of the counts in
  each boss's table (see *Every level's boss* below).
- **Three appearances.** Each boss comes back every fourth level, tougher
  each time:
  - **First (levels 1-4):** its outermost pair of guns is already wrecked when
    it arrives.
  - **Second (levels 5-8):** as described below.
  - **Third (levels 9-12):** its modules take the most hits.
  - Laser cannons join by appearance as each boss's section says.
- **Points.** Every module scores when destroyed. Defeating the boss adds a
  bonus of **1,000 points** on its first appearance, **2,000** on its second and
  **3,000** on its third, paid on the level summary.
- **The VOID LANCE.** 25 s into every fight your ship dims slightly: hold Fire and
  the joystick forward for 1 s and its beam destroys the module above you
  (never the core, nor what your shots cannot hurt); a miss keeps the lance.
  The banner's last line says how: `VOID LANCE - HOLD FIRE+FORWARD`
  ([how to play](how-to-play.md#the-void-lance)).

### Every level's boss

Hits are a multiple of the counts in each boss's table, ROOKIE / PILOT / ACE.
The laser columns are PILOT's; the ROOKIE and ACE changes are listed under
the table. Fights are the aiming test bot's.

| Level | Boss | Appearance | Hits | Laser warning (PILOT) | Reload (PILOT) | Fight |
| ---: | --- | --- | --- | ---: | ---: | --- |
| 1 | Blockade Breaker | first | 0.75 / 1.25 / 1.25× | 1.7 s | 7.2 s | 48 / 61 / 71 s |
| 2 | Void Citadel | first | 0.5 / 0.75 / 0.75× | 0.64 s | 6 s | 53 / 73 / 76 s |
| 3 | Siege Spine | first | 0.75 / 1 / 1.25× | 0.64 s | 1.2 s | 63 / 74 / 97 s |
| 4 | Bastion | first | 0.5 / 0.75 / 1× | 0.64 s | 6 s | 66 / 79 / 107 s |
| 5 | Blockade Breaker | second | 0.75 / 1 / 1.25× | 0.64 s | 4.5 s | 80 / 96 / 115 s |
| 6 | Void Citadel | second | 0.5 / 0.75 / 1× | 0.64 s | 3 s | 76 / 97 / 125 s |
| 7 | Siege Spine | second | 0.75 / 1 / 1× | 1.7 s | 7.2 s | 96 / 112 / 142 s |
| 8 | Bastion | second | 0.75 / 1 / 1.25× | 0.64 s | 5.3 s | 97 / 123 / 164 s |
| 9 | Blockade Breaker | third | 1 / 1 / 1.5× | 1.7 s | 6 s | 90 / 104 / 136 s |
| 10 | Void Citadel | third | 0.5 / 0.75 / 1× | 0.64 s | 4.5 s | 88 / 110 / 149 s |
| 11 | Siege Spine | third | 0.75 / 1 / 1.25× | 0.64 s | 3 s | 101 / 124 / 150 s |
| 12 | Bastion | third | 1 / 1.25 / 1.25× | 0.64 s | 4.5 s | 116 / 145 / 189 s |

- **ROOKIE:** cannons warn for 1.7 s on level 1; they reload in 1.2 s on
  level 4, in 3 s on level 6, in 5 s on level 7 and in 6.6 s on level 9.
- **PILOT:** a beam costs half your hull on level 10.
- **ACE:** cannons reload in 3.6 s on level 1 and in 2.7 s on level 7; a beam
  costs half your hull on level 12.

---

## Blockade Breaker

<img src="media/bosses/breaker.png" width="100%" alt="The Blockade Breaker: a long rust-and-steel warship band with guns and two laser cannons hanging under an armoured spine, a belt of grey armour plates beneath">

**Levels 1, 5 and 9; the first and gentlest boss.** A damaged warship that
drifts slowly across the screen and back.

- **Signature: twin lasers.** Two laser cannons, one left and one right of
  the centre, take turns: never two beams at once. Destroy one and the other
  keeps firing alone, in the same rhythm.
- **Modules:**
  - Six guns hang under an armoured spine that no shot breaks. One sits in an
    open bay and fires from the start; the others open fire as the plates in
    front of them fall.
  - Under them runs a belt of eight armour plates. A plate must fall before
    the weapon above it can be hit.
- **No last stand:** when the armour is gone, the guns keep their pace.
- **Fight:** on PILOT about 61 s on level 1, 96 s on level 5 and 99 s on
  level 9 (48-90 s on ROOKIE, 71-144 s on ACE).

| Module | Count | Hits (1×) | Points |
| --- | ---: | ---: | ---: |
| Gun | 6 | 9 | 50 |
| Laser cannon | 2 | 14 | 60 |
| Armour plate | 8 | 4-7 | 20-30 |

<img src="media/bosses/breaker-laser.png" width="640" alt="The Blockade Breaker firing one laser beam straight down past the fighter">

<img src="media/bosses/breaker-twin-lasers.gif" width="640" alt="Nine seconds of the fight: a laser cannon warms up and fires its beam, then the other cannon warms">

*The destruction, from the fight's start to its last blast:*

<img src="media/bosses/breaker-stage-2.png" width="100%" alt="The Blockade Breaker with four armour plates left">
<img src="media/bosses/breaker-stage-3.png" width="100%" alt="The Blockade Breaker with two armour plates left">
<img src="media/bosses/breaker-stage-4.png" width="100%" alt="The Blockade Breaker with all armour gone">
<img src="media/bosses/breaker-stage-5.png" width="100%" alt="The Blockade Breaker breaking up in a chain of blasts">

---

## Void Citadel <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

<img src="media/bosses/citadel.png" width="100%" alt="The Void Citadel: a still violet-and-gold fortress with a black core at its centre and a spire at each end">

**Levels 2, 6 and 10.** A fortress that hangs still in the middle of the
screen, the whole ship in view, with a black void core at its centre.

- **Signature: the gravity well.** While either of the two spires at its
  ends stands, your ship is pulled sideways toward the dotted violet line
  under the core. The core pulses while it pulls. You are faster than the pull, but you
  must keep steering against it.
- **The line is no refuge.** The core's lens fires its own laser straight
  down it, and the line flickers while the shot warms up. The lens fires
  even while the spires protect it.
- **Destroy both spires** and the pull, the pulse and the line stop at once.
  Then the lens and the core can be hit.
- **From its second appearance (level 6)** the laser cannon left of the core
  fires too. It stands so close that its beam meets the lens's, leaving no gap
  beside the core.
  - On level 2 both cannons stand as slatted armour.
  - The right cannon joins on level 10.
- **Last stand:** volleys from every surviving weapon once the last armour
  falls.
- **Fight:** on PILOT about 73 s on level 2, 97 s on level 6 and 110 s on
  level 10 (53-88 s on ROOKIE, 76-149 s on ACE).

| Module | Count | Hits (1×) | Points |
| --- | ---: | ---: | ---: |
| Spire (volleys) | 2 | 12 | 80 |
| Gun | 6 | 11 | 50 |
| Laser cannon | 2 | 16 | 80 |
| Core lens (laser) | 1 | 27 | 99 |
| Core | 1 | 29 | 99 |
| Armour plate | 4 | 11 | 20-30 |

> The gravity column is a dim dotted violet line (VS65-185, the owner's
> round-3 rule that the warning and the beam are the brightest states). It
> was a still beam with a white core and violet edges (owner decision
> 2026-11-25, beam variant A), brighter than the laser's own warning. The two
> images below were captured earlier still and show the white S-wave; they
> are regenerated with the next media refresh.

<img src="media/bosses/citadel-gravity.png" width="640" alt="The Void Citadel with the white gravity column hanging from its core down toward the fighter (earlier look)">

<img src="media/bosses/citadel-gravity-well.gif" width="640" alt="Eight seconds of the fight (earlier look): the gravity column waves under the core, the fighter is pulled toward it, the column flares and gives way to the core's beam">

*The destruction:*

<img src="media/bosses/citadel-stage-2.png" width="100%" alt="The Void Citadel with both spires destroyed">
<img src="media/bosses/citadel-stage-3.png" width="100%" alt="The Void Citadel late in the fight, most of its guns gone">
<img src="media/bosses/citadel-stage-4.png" width="100%" alt="The Void Citadel breaking up in a chain of blasts">

---

## Siege Spine <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

<img src="media/bosses/spine.png" width="100%" alt="The Siege Spine: a long segmented violet spine with dorsal spikes, a generator sphere at each end and a shimmering field line beneath">

**Levels 3, 7 and 11.** A long segmented spine with dorsal spikes and a
domed siege cannon at its centre. It drifts across the screen and back.

- **Signature: the force field.** A shimmering line runs under the spine in
  two halves, and your shots stop on it and do nothing. Each half is fed by
  the generator sphere at its end of the ship. Break a generator and its half
  collapses, column by column from the generator's side.
- **Behind the field:** the guns and lasers keep firing through it the whole
  time.
- **Lasers:**
  - The central siege cannon fires from the start.
  - On level 7 one more laser emitter joins it, and on level 11 both do.
  - At most two lasers warm up or fire at once.
- **Last stand:** volleys from every surviving weapon once the last armour
  falls.
- **Fight:** on PILOT about 74 s on level 3, 119 s on level 7 and 124 s on
  level 11 (63-101 s on ROOKIE, 97-150 s on ACE).

| Module | Count | Hits (1×) | Points |
| --- | ---: | ---: | ---: |
| Generator sphere | 2 | 13 | 50 |
| Gun | 4 | 9 | 50 |
| Siege cannon (laser) | 1 | 16 | 80 |
| Laser emitter | 2 | 14 | 60 |
| Armour plate | 4 | 7 | 20 |

<img src="media/bosses/spine-field.png" width="640" alt="The Siege Spine with its force field line under the spine and the siege cannon's beam falling through it">

<img src="media/bosses/spine-force-field.gif" width="640" alt="Eight seconds of the fight: shots stop on the field, the siege cannon fires, and one half of the field collapses with its generator">

*The destruction:*

<img src="media/bosses/spine-stage-2.png" width="100%" alt="The Siege Spine with one generator and its half of the field gone">
<img src="media/bosses/spine-stage-3.png" width="100%" alt="The Siege Spine with the whole field down">
<img src="media/bosses/spine-stage-4.png" width="100%" alt="The Siege Spine in its last stand, armour gone">
<img src="media/bosses/spine-stage-5.png" width="100%" alt="The Siege Spine breaking up in a chain of blasts">

---

## Bastion <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

<img src="media/bosses/bastion.png" width="100%" alt="The Bastion: an orange-and-red fortress with a round hangar and a red-and-yellow reactor core at its centre, armoured cannon bays beside it and gun rails running off both edges">

**Levels 4, 8 and 12; the last of the four.** It hangs still. At its centre is a
round hangar with the reactor core inside it, and the escort launches from the
gate at its foot.

- **Signature: the rails and the bays.** Beside the hangar stand two laser
  cannons, each in an armoured bay. Your shots bounce off a bay's armour, and
  the cannon fires through under it all the same. Outside each cannon a rail
  of guns runs off the edge of the screen.
- **The rails slide.**
  - Destroy a rail's front gun and the whole rail slides one step inward.
  - The **first slide** opens that side's bay: the cannon turns yellow and can
    now be hit.
  - The **second slide** pushes the rail's armoured foot in front of the
    cannon. A covered cannon cannot be hurt any more, and it keeps firing
    from under the foot until the end of the fight.
  - While a bay is open, the gun whose fall would cover it blinks.
  - **Open a cannon's armour, then destroy it before the rail closes in.**
- **The gate** stays locked until every cannon and every rail gun is destroyed
  or covered. Then it opens with a flash and a chime. Break it, and the
  escort stops and the core behind it is yours. The rails never cover the
  hangar.
- **Lasers:** both cannons fire, each on its own.
- **Last stand:** once the gate falls, the core fires volleys.
- **Fight:** on PILOT about 79 s on level 4, 123 s on level 8 and 148 s on
  level 12 (66-118 s on ROOKIE, 107-166 s on ACE).

| Module | Count | Hits (1×) | Points |
| --- | ---: | ---: | ---: |
| Rail gun | 6 | 16 | 40 |
| Laser cannon (in a bay) | 2 | 8 | 80 |
| Hangar gate | 1 | 24 | 60 |
| Reactor core (volleys) | 1 | 79 | 99 |

<img src="media/bosses/bastion-beams.png" width="640" alt="The Bastion with both laser cannons firing beams straight down">

<img src="media/bosses/bastion-rails.gif" width="640" alt="Ten seconds of the fight: a rail gun falls and the rail slides inward, opening a bay; both cannons fire; the rail slides again">

*The destruction:*

<img src="media/bosses/bastion-stage-2.png" width="100%" alt="The Bastion after its right rail's first slide">
<img src="media/bosses/bastion-stage-3.png" width="100%" alt="The Bastion with both rails slid all the way in">
<img src="media/bosses/bastion-stage-4.png" width="100%" alt="The Bastion with its gate down and the core exposed">
<img src="media/bosses/bastion-stage-5.png" width="100%" alt="The Bastion breaking up in a chain of blasts">

---

*How the pictures were made:*

- Every picture is a frame of the game running in Atari800 (PAL, PILOT):
  - the Blockade Breaker in level 1, before the three appearances (all six
    guns standing);
  - the other three bosses in review builds that start at the boss.
- The frames are enlarged eight times, with the Atari's PAL pixel shape kept,
  and shown through a CRT filter.
- The tools are in `scripts/pages/`; which frame each picture comes from is
  in `scripts/pages/stills.json`.
