**English** · [Polski](enemies.pl.md)

# Enemies

Everything that shoots at you in Void Strike 65, as it plays in release
**v0.3.0**, which is level 1 ending on its boss. The numbers come from the
game's code and data. The pictures are frames of the game itself, captured in
Atari800 (PAL), enlarged and shown through a CRT filter. Nothing is redrawn.

There are two classes of enemy:

- **Heavy** ships are drawn with the Atari's hardware sprites. They come in
  pairs and stay until destroyed.
- **Light** fighters are drawn in characters. They fly their path and leave,
  so killing them is a choice between points and safety.

Difficulty is chosen in the menu as **ROOKIE**, **PILOT** or **ACE**. Where a
number below has three values, they are for those three in that order. An
enemy keeps the listed durability unless a profile gives three values;
difficulty also changes how often it fires.

<img src="media/badges/coming-soon.svg" height="16" alt="COMING SOON">
marks what is built but not in v0.3.0. It arrives with the campaign.

The bosses have [a page of their own](bosses.md).

| Enemy | Class | Hits to kill | Points | Weapon | Where in level 1 |
| --- | --- | ---: | ---: | --- | --- |
| [Raider](#raider) | Heavy | 1 | 10 | pulse bursts | the first sector, after the capital run |
| [Bomber](#bomber) | Heavy | 4 | 50 | shells | the first sector, after the capital run |
| [Wingman](#wingman) | Light | 1 | 5 | single pulse | escorting Raiders, in the swarm |
| [Interceptor](#interceptor) | Light | 3 | 15 | laser bolt | the swarm, with Raiders, the boss escort |
| [Lockbolt](#lockbolt) | Light | 2 | 20 | laser bolt | a swarm on levels 2, 3 and 7 |
| [Scuttle](#scuttle) | Light | 2 | 20 | single pulse | a swarm on levels 3, 4 and 6 |
| [Spire](#spire) | Light | 2 | 20 | two pulses | a swarm on levels 4, 5 and 7 |
| [Shutter](#shutter) | Light | 2 | 25 | single pulse | a swarm on level 5 |
| [Bracket](#bracket) | Light | 1 | 20 | two pulses, beside you | a swarm on level 6 |
| [Barb Mine](#barb-mine) | Light | 2 | 20 | single pulse | a swarm on levels 7 and 10 |
| [Sever](#sever) | Light | 2 | 25 | laser bolt | a swarm on levels 8 and 11 |
| [Harpoon](#harpoon) | Light | 2 | 15 | none - it dives on your column | a swarm on level 9 |
| [Rail Jack](#rail-jack) | Light | 2 | 20 | two pulses | a swarm on level 10 |
| [Sledge](#sledge) | Light | 1 | 20 | none - it rakes a row | a swarm on level 12 |

Every enemy shot costs you one tenth of your hull. Flying into a heavy enemy
costs the whole hull; brushing a light one costs 3 / 5 / 7 tenths on ROOKIE /
PILOT / ACE. Neither hurts while the Shield is up or you are still pulsing
grey after a respawn.

**Friend and foe colours.** Your side is blue and white: your ship, the
allied capital hull and the stars, with your shots in cyan. No enemy wears
blue. Every enemy except the Bomber wears its region's colour: rose-red on
levels 1–3 (the Breaker region), violet on 4–6 (the Citadel), magenta on 7–9
(the Spine) and rust on 10–12 (the Bastion). That covers the Raiders, the
light fighters, the enemy capital hull and enemy shots. White is yours alone:
on the levels whose highlight is white or grey (1, 4, 7, 9, 10 and 12) no
enemy shows white or grey - its bright details (wingtips, cockpits) are its
region's colour there - and on the other levels they are the level's pale
warm tint. Enemy shots, the Interceptor and debris have no bright parts on
any level, and neither do the sparks and fragments of an enemy you destroy:
they burst in the enemy's own colour.
The Bomber has its own colour in each
region (below). The pictures on this page were captured before these colours:
in them the light fighters still have steel-blue parts, and the Bomber is
green.

---

## Heavy

### Raider

<img src="media/enemies/raider.png" width="480" alt="The Raider: a dark red swept-wing fighter, enlarged from a frame of the game">

The standard enemy fighter, flying as a pair.

Level 2 also uses an armoured profile: broader plated wings, the
region's colour, 2 /2 /3 hits to kill, an authored firing stop and a sideways dodge after
a surviving hit. Assault Raiders keep their original silhouette and one-hit
health. Both profiles share the Raider's weapons, score and renderer.
Armour loses a visible piece of one wing at 2 and 1 HP; a 2-HP Raider jumps straight to the
last damage look after its first surviving hit.

- **Hits to kill:** 1. **Points:** 10.
- **Weapon:** the pair shares one gun rhythm. It fires five pulse shots 15
  frames apart, then pauses for 60 / 50 / 40 frames (1.2 / 1.0 / 0.8 s). A
  shot falls two lines a frame and keeps flying after its Raider is destroyed.
- **Movement:** both enter from above the screen and descend to their places.
  Then they pursue you sideways with a readable weave, at 80% of your top
  speed. Each turns on its own timer, so the pair never mirrors.
- **Contact:** costs your whole hull; the Raider takes one hit.
- **Where:** level 1's first sector (four pairs, each with a Wingman). After
  the capital run, a pair with an Interceptor, and the last pair alone before
  the boss.
- **Drops:** a Raider you shoot down counts toward the next pickup capsule.

### Bomber

<img src="media/enemies/bomber.png" width="480" alt="The Bomber: a catamaran with two hulls joined by a bridge (captured in its old green)">

<img src="media/enemies/bomber-attack-run.gif" width="640" alt="Six seconds of level 1: a Bomber pair sweeping their lanes, braking and firing shells">

A heavy bomber with a catamaran silhouette (two hulls, one bridge), so it never
reads as a big Raider. Each region gives it its own colour, never the one its
Raiders and light fighters wear: purple on levels 1–3, dark magenta on 4–6,
dark violet on 7–9 and magenta on 10–12.

- **Hits to kill:** 4 / 4 / 5. At 2 HP the hull gets darker; at 1 HP it
  turns orange-red. It flashes on a surviving hit and loses a visible piece
  of one side at 2 and 1 HP.
- **Points:** 50.
- **Weapon:** an attack run. The Bomber stops, its hull brightens for 20
  frames while it aims, then it fires two shells 8 frames apart from the same
  spot. The reload before the next run is 64 / 52 / 40 frames. A shell falls
  one line a frame, half as fast as a pulse.
- **Movement:** each of the pair sweeps its own lane, one on the left and one
  on the right. It turns at the lane's edge or after half a second to a
  second, and sinks one line every other frame.
- **Before a capital run:** it stops firing and flies sideways toward the
  nearer screen edge, at an average of three raster pixels per frame.
  It disappears when fully off screen. You can still damage or destroy it while it leaves.
- **Contact:** costs your whole hull.
- **Where:** level 1's first sector (four pairs), and one pair after the
  capital run.
- **Drops:** a Bomber you shoot down counts toward the next capsule.

---

## Light

### Wingman

<img src="media/enemies/wingman.png" width="360" alt="The Wingman: a small red V-shaped fighter">

A small escort fighter.

- **Hits to kill:** 1. **Points:** 5.
- **Weapon:** one pulse shot every 96 / 80 / 64 frames, and only while it is
  fully on screen.
- **Movement:** as an escort it sits centred above its Raider and follows it.
  If its Raider is destroyed, or when it flies in a swarm column, it drifts
  straight down and leaves the screen.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE.
- **Where:** escorting the Raider pairs of level 1's first sector, and in two
  columns of three in the swarm after the capital run.
- **Drops:** nothing. Light fighters never count toward a capsule.

### Interceptor

<img src="media/enemies/interceptor.png" width="360" alt="The Interceptor: a small X-shaped fighter (captured with its old steel arms)">

The fastest thing on the screen, and the only enemy that flies upward. It does
not ram you: it holds above you and fires down. It is a solid X in the
region's colour.

- **Hits to kill:** 3. When it survives a hit, it flashes for a moment.
- **Points:** 15.
- **Weapon:** a thin laser bolt, fired straight down and only when it is in
  your column. Between bolts it waits 40 / 31 / 20 frames, which comes to one,
  two or three bolts per visit.
- **Movement:**
  - It dives four lines a frame until it is seven rows above you, then holds
    there and follows the centre of your ship sideways.
  - If you come closer than six rows, it backs off upward.
  - While your shot is crossing its column it stops moving sideways: it holds
    its place and fires.
  - After 64 frames (about 1.3 s) of hovering it climbs out of the top of
    the screen at three lines a frame. That is slower than your shots, so it
    can be caught in every phase of its flight.
  - In some waves it climbs only to the top of the screen, holds there and
    dives back for another pass. In level 1 that happens twice before it
    leaves.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE.
- **Where:** three in the swarm after the capital run, stacking above one
  another, two rows apart. One flies with the Raider pair that follows. During
  the boss fight they are the [boss escort](#the-boss-escort).
- **Drops:** nothing.

### Lockbolt <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

The Blockade Breaker's lane gunner, the first enemy of its own region. It
first appears on level 2; level 1 has only the standard enemies. It is a
crossbow in the region's colour: one straight bar across the full width with
bright tips, a bright sight, and a long stock pointing down with a bright
muzzle. It is the only light fighter with a straight bar for wings. It does not chase you. It picks a lane, warns you, and fires down
it once.

- **Hits to kill:** 2. When it survives a hit while armed, its wings break
  into shards for one frame while the two prongs stay, so its warning never
  drops out; otherwise it flashes like every light fighter.
- **Points:** 20.
- **Weapon:** one thin laser bolt, straight down its lane - the Interceptor's
  bolt, one tenth of your hull.
- **Movement:**
  - It comes in from above on one flank, sliding sideways into its lane, and
    brakes hard just before it stops: three lines a frame, then one.
  - On the lane it holds still and arms. The straight bar opens into a
    wide fork and the stock splits into two prongs with a dark channel
    between them. For 48 / 40 / 32 frames (about 1.0 / 0.8 / 0.6 s) on
    ROOKIE / PILOT / ACE its wing ends beat down and up while the two prongs
    stay, and it holds the open fork for the last 8 frames. The bright barrel points exactly down
    the column the bolt will take.
  - Then it fires, holds still for 28 frames (about 0.6 s) and climbs away
    diagonally back toward its flank.
  - They come in twos, one from the left and one from the right, and never
    two at once.
- **How to beat it:** leave its column while it beats its wings and come back once
  the bolt has passed - or stay under it and shoot first: the standard gun
  lands its hits during the warning, or while it holds after the shot.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE,
  like every light fighter.
- **Where:** once a level on levels 2, 3 and 7, in a swarm, instead of an
  Interceptor wave: levels 2 and 7 in the opening swarm, level 3 after the
  capital run. On level 7, whose highlight is white, it is drawn in the
  region's colour alone.
- **Drops:** nothing.

### Scuttle <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

A Blockade Breaker service ship, the second enemy of the region's own. It
first appears on level 3 and comes back on levels 4 and 6. It is a small
catamaran: two hulls in the region's colour joined by a bridge, with a hollow
middle and bright engine ports. It is the only light fighter with a gap down
its centre. (On level 4, whose highlight is white, it is drawn in the region's
colour alone - an enemy never wears your white.) It dips in, fires once and
backs away.

- **Hits to kill:** 2. When it survives a hit, it flashes. While it is armed
  the flash keeps the armed shape - its shoulders flare for one frame and the
  lance and claws stay - so its warning never drops out.
- **Points:** 20.
- **Weapon:** one pulse, the Wingman's shot - one tenth of your hull.
- **Movement:**
  - It dips in diagonally from above on one flank, two lines a frame, and
    stops short of its lane.
  - Then it hovers and arms, and its whole body flips: the wide hulls swing
    forward into three long prongs - two claws and a bright centre lance -
    reaching down to its lowest line, with only a narrow spine left on top.
    Top-heavy at rest, bottom-heavy armed. For 48 / 40 / 32 frames (about
    1.0 / 0.8 / 0.6 s) on ROOKIE / PILOT / ACE the claws snap in and out and
    the lance's muzzle flares while it sidles the last two cells into its
    lane; it holds still, fully armed, for the last 8 frames.
  - Then it fires straight down and at once backs off toward the edge it came
    from: one line a frame, drifting sideways only one cell every fourth
    frame, so it stays close to its lane as it climbs out of the top.
  - They come in twos, one from the left and one from the right, and never two
    at once.
- **How to beat it:** step out of its column while it is armed - or line up
  under it and shoot: the standard gun lands both hits during the hover, and
  the slow, steep withdrawal is the moment to punish it.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE,
  like every light fighter.
- **Where:** once a level, in a swarm: level 3 in the opening swarm (instead of
  the loop-back Interceptors), level 4 in the second swarm (instead of the
  hook-climb Interceptors), level 6 after the capital run (instead of the
  breach-recoil Interceptors).
- **Drops:** nothing.

### Spire <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

A Void Citadel lane turret, the first enemy of the Citadel's own. It first
appears on level 4 and comes back on levels 5 and 7; on level 7 the Lockbolt
returns too. At rest it is a small tower: a narrow mast with a bright tip on
a wide, split base - the only light fighter taller than it is wide, with its
weight at the bottom. (On levels 4 and 7, whose highlight is white, it is
drawn in the region's colour alone.) It takes a lane away from you for two
shots.

- **Hits to kill:** 2. When it survives a hit while armed, its lens flies
  apart into four shards for one frame while the needle stays, so its warning
  never drops out; otherwise it flashes like every light fighter.
- **Points:** 20.
- **Weapon:** two pulses, the Wingman's shot, down the same lane - one tenth
  of your hull each.
- **Movement:**
  - It comes in from above on the far side of the middle and slides
    diagonally across the centre, two lines a frame, to its lane a few cells
    off the centre - the only region enemy that crosses the middle on its
    way in.
  - On the lane it plants and arms: the tower folds into an open lens with a
    bright needle through it, reaching down to its lowest line - the column
    it is about to fire into. For 48 / 40 / 32 frames (about 1.0 / 0.8 /
    0.6 s) on ROOKIE / PILOT / ACE the lens's rim pulses - thick, then thin
    again - while the needle and its tip stay exactly where they are, so the
    lane it names never drops out; it holds the open lens for the last 8
    frames.
  - It fires one pulse, shows the tower for a moment, opens the lens again
    for as long as the first warning - 48 / 40 / 32 frames - and fires a
    second pulse down the same lane.
  - Then it climbs straight up out of its lane.
  - They come in twos, first on the right and then on the left, and never two
    at once.
- **How to beat it:** keep out of its lane until the second pulse has gone -
  or line up under it from the side and shoot: it stands still
  for over a second, long enough for the standard gun's two hits.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE,
  like every light fighter.
- **Where:** once a level, in a swarm, instead of a Wingman wave: level 4
  after the capital run, just before the boss; levels 5 and 7 in the second
  swarm.
- **Drops:** nothing.

### Shutter <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

A Void Citadel sentry behind an armoured shutter, the Citadel's second enemy
of its own and the first with a shield. It appears on level 5. Shut, it is
three horizontal slats between four corner brackets - the only light fighter
drawn as separate bars - in the region's colour alone; the open lens is the
level's highlight. While it is shut, your shots cannot hurt it; it opens only
to fire.

- **Hits to kill:** 2, and only while it is open. A shot that hits the shut
  slats is blocked: it vanishes in a spark on the struck bottom slat - the
  slats stay shut, in the region's colour - but the Shutter takes no damage,
  and the shot counts as a miss in your accuracy. The spark never carries on
  into the open lens: the moment it opens, you see the clean lens. When it survives a
  hit while open, its lens cracks into shards for one frame while the casing
  stays open, so you can see the hit landed.
- **Points:** 25.
- **Weapon:** one pulse, the Wingman's shot, straight down its lane - one
  tenth of your hull.
- **Movement:**
  - It drops in shut from above, two lines a frame, stepping one cell toward
    its lane every fourth frame - across the middle, to a lane on the other
    side - and once it reaches its row it keeps stepping sideways along it
    until it stands on its lane: about a second of shut, deliberate steps.
  - On the lane it brakes and opens: the slats fold back into a square casing
    and a bright lens fills it. That is the warning. For 48 / 40 / 32 frames
    (about 1.0 / 0.8 / 0.6 s) on ROOKIE / PILOT / ACE the lens swells to fill
    the casing and shrinks back again - its centre stays lit throughout - and
    it holds the open lens for the last 8 frames.
  - It fires one pulse down its lane and stays open for 48 more frames
    (about 1 s).
  - Then it shuts and climbs out of the top, drifting back toward the side it
    came from.
  - They come in twos, first on the right and then on the left, and never two
    at once.
- **How to beat it:** don't waste shots on the shut slats. Wait for it to
  stop, slide under it while it opens and shoot - the open window (the
  warning, the shot and the pause after it, about 1.6 to 2 seconds) is long
  enough for the standard gun's two hits, and one Spread hit is enough. Step
  out of its lane before the pulse, or take it.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE,
  like every light fighter. The shield does not stop a ram.
- **Where:** level 5, in the swarm after the capital run, on the way to the
  boss, instead of the breach-recoil Interceptors (after the Spire's second
  swarm).
- **Drops:** nothing.

### Bracket <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

A Void Citadel flank emitter, the Citadel's third enemy of its own. It
appears on level 6. At rest it is a clamp: two
jaws flared at the top, joined below by a bridge and a keel, with an open
notch between them - the only light fighter open at the top and closed at
the bottom. It never shoots into your gun's line: it shoots at your
wingtips, one on each side.

- **Hits to kill:** 1 - it is fragile, but it never waits where your gun
  points.
- **Points:** 20.
- **Weapon:** two pulses, the Wingman's shot, straight down - one tenth of
  your hull each.
- **Movement:**
  - It drops onto a rail a little below the top of the screen at one edge
    and slides along it, a cell a frame, following the column you are in -
    and brakes over your wingtip, just outside your gun's line: the first
    one (from the left) over your left wingtip, the second (from the right)
    over your right one. Once braked it keeps that column; it does not
    follow you any more.
  - Braked, it arms: the jaws clamp shut, their teeth meeting across the
    notch, two lamps light in the level's highlight colour and a muzzle
    drops under the bridge - the column it is about to fire into. For
    48 / 40 / 32 frames (about 1.0 / 0.8 / 0.6 s) on ROOKIE / PILOT / ACE the
    lamps, teeth and muzzle blink - dark, the muzzle split, the jaws still
    shut - and it holds them lit for the last 8 frames.
  - It fires one pulse straight down onto that wingtip: if you have not
    moved, it hits.
  - Then it crosses slowly over your gun's line, one cell every fourth frame
    (about 0.2 s), to your other wingtip - the column it braked beside, not
    where you are now - arms again for as long and fires a second pulse.
  - Then it climbs straight up and out.
  - If you are near the right wall, the stop that would be off the screen
    is skipped with its warning and its pulse: it fires only on the inner
    side.
  - They come in twos, first from the left and then from the right, and
    never two at once.
- **How to beat it:** when its lamps light, move - about a ship's width
  away from the wingtip it is over, and again before its second pulse. It
  dies to one hit: shoot it as it crosses slowly over your gun, or slide
  under it between its two pulses - but not while its lamps are lit.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE,
  like every light fighter.
- **Where:** level 6, in the swarm after the capital run, instead of the
  rampart-sweep Wingmen, just before the Scuttle.
- **Drops:** nothing.

---

### Barb Mine <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

An anchored mine. It appears on levels 7 and 10. At rest it is a spiked
ring: four barbs at its corners around a hollow ring with a core in the
middle. It does not chase you and it never leaves: it takes a lane, fires
once and burns out there.

- **Hits to kill:** 2.
- **Points:** 20.
- **Weapon:** one pulse, the Wingman's shot, straight down its lane - one
  tenth of your hull.
- **Movement:**
  - It drifts in from above on a slow diagonal, ten cells outside its lane
    and closing on it, and anchors over the lane lower down the screen than
    any other light fighter stops - inside the space you climb into.
  - Anchored, it arms: the barbs fold in, the ring closes into a disc and a
    needle drops under it - the column it is about to fire into. For
    48 / 40 / 32 frames (about 1.0 / 0.8 / 0.6 s) on ROOKIE / PILOT / ACE the
    disc and the needle blink with the barbs flared, and it holds them lit
    for the last 8 frames.
  - It fires one pulse straight down the lane.
  - It stays anchored for 24 frames (about half a second) - still a target,
    and still in your way - and then burns out where it is.
  - They come in twos, one on each side of the centre, and never two at
    once.
- **How to beat it:** take the next lane before it fires, or shoot it while
  it is anchored: it holds still, and two hits kill it. A hit while it warns
  cracks the disc.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE,
  like every light fighter.
- **Where:** level 7, in the swarm after the capital run, instead of the
  talon Interceptors; level 10, in the swarm after the capital run, instead
  of the recall Interceptors.
- **Drops:** nothing.

---

### Sever <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

A plated hook. It appears on levels 8 and 11. At rest it is a sickle: a
curved blade with pale ribs, the only light fighter that is not symmetric.
It is the only one that warns while it is still moving: it swings onto its
lane on the way in, fires once and climbs back out.

- **Hits to kill:** 2.
- **Points:** 25.
- **Weapon:** one laser bolt straight down its lane - one tenth of your
  hull.
- **Armour:** its plate turns the first Spread hit. A Spread hit on an
  undamaged Sever deals one point instead of two, and sparks fly off the
  sickle for a moment instead of the usual hit flash. If it is already
  showing its claw, the whole claw flashes bright with sparks off its
  corners, the needle still under it. After any first hit
  the plate is gone: the second hit of any weapon kills it - two basic
  shots, or two Spread volleys.
- **Movement:**
  - It dives straight down a flank, ten cells outside its lane, at twice a
    light fighter's usual pace.
  - Without braking it swings in on a shallow hook onto its lane and arms
    on the way: the sickle opens into a claw with a needle under it - the
    column it is about to fire into. For 48 / 40 / 32 frames (about
    1.0 / 0.8 / 0.6 s) on ROOKIE / PILOT / ACE the claw blinks while it
    closes on the lane, and it holds it lit for the last 8 frames, on the
    lane. A hit while it warns cracks the claw's top for a frame; the claw,
    its two tips and the needle stay.
  - It fires one laser bolt straight down the lane.
  - It climbs back out fast toward the side it came from.
  - They come in twos, one on each side of the centre, and never two at
    once.
- **How to beat it:** watch which flank it dives down - it hooks in toward
  the centre from there - and step out of that lane before the claw stops
  blinking. Shoot it with the basic gun, or give it two Spread volleys.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE,
  like every light fighter.
- **Where:** level 8, in the second swarm, instead of the fan-climb
  Interceptors, before the heavy sector and the capital run; level 11, in
  the swarm after the capital run, instead of the boomerang Wingmen.
- **Drops:** nothing.

### Harpoon <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

A barbed spike that hunts your column. It appears on level 9, the Spine's
own region enemy. At rest it is a slim shaft with two barbs swept back from
the head and a point at the bottom, all in the region's colour (level 9's
highlight is grey, so nothing on it is white). It never shoots: the spike
itself is the weapon.

- **Hits to kill:** 2. A hit while it warns or is locked cracks the shaft
  for one frame; the warning or the lock stays on screen.
- **Points:** 15.
- **Weapon:** none - it rams. Contact costs 3 / 5 / 7 tenths of your hull on
  ROOKIE / PILOT / ACE, like every light fighter.
- **Movement:**
  - It drops to a rail just under the top of the screen, already sliding
    toward your column.
  - On the rail it follows your column, twice as fast as you can move, so it
    stays over your gun. That is the warning: its head is cocked - the barbs
    climb the shaft, a second pair opens and the point widens - and it
    blinks for 48 / 40 / 32 frames (about 1.0 / 0.8 / 0.6 s) on ROOKIE /
    PILOT / ACE, the last 8 lit without a break.
  - Then it locks: it stops dead over the column it reached and folds its
    barbs flat along a thickened shaft, tail fins spread - a shape of its
    own, held still for 16 / 12 / 8 frames (about 0.3 / 0.25 / 0.15 s). It
    will dive down that column, wherever you go now.
  - It snaps back to its rest shape and dives straight down that column,
    four lines a frame, through the bottom of the screen. It does not steer.
  - They come in twos, one at a time.
- **How to beat it:** it hangs over your gun while it tracks - two shots
  break it before it locks. If it survives, sidestep the moment it locks:
  the dive cannot follow you.
- **Where:** level 9, in the swarm after the capital run, instead of the
  pincer Wingmen (the Shutter's place there until now).
- **Drops:** nothing.

### Rail Jack <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

A Bastion turret riding two guide rails. It appears on level 10. At rest it
is a small chassis with a core between a rail above and a rail below, in
the region's colour (level 10's highlight is white, so its core is the
region's colour too). It fires twice, from two known places.

- **Hits to kill:** 2. A hit while it warns cracks the chassis for one
  frame; the barrel stays.
- **Points:** 20.
- **Weapon:** two pulses, the Wingman's shot, each straight down - one
  tenth of your hull each.
- **Movement:**
  - It drops in down an outer column, six cells outside its lane, and stops
    on its rail high on the screen.
  - It warns: the clamps drop off the upper rail, the chassis sinks and a
    barrel runs down through the lower rail - the column the shot will take.
    It blinks for 48 / 40 / 32 frames (about 1.0 / 0.8 / 0.6 s) on ROOKIE /
    PILOT / ACE, the last 8 lit without a break.
  - It fires one pulse down that column.
  - It slides six cells inward along the rail to its lane (the rest shape
    while it moves), warns again the same way and fires its second pulse.
  - Then it climbs out of the top.
  - They come in twos, first on the left and then on the right, never two at
    once.
- **How to beat it:** you know both stations before it fires: slip through
  the gap after the first shot, or shoot it at the inner station before its
  second.
- **Contact:** costs 3 / 5 / 7 tenths of your hull on ROOKIE / PILOT / ACE,
  like every light fighter.
- **Where:** level 10, in the first swarm, instead of the fork Interceptors,
  before the capital run.
- **Drops:** nothing.

### Sledge <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

A ram block that sweeps a whole row. It appears on level 12. At rest it is a
flat beam three rows high with open ports, in the region's colour (level
12's highlight is grey, so nothing on it is white). It never shoots: the
block itself is the weapon.

- **Hits to kill:** 1 on level 12.
- **Points:** 20.
- **Weapon:** none - it rams. Contact costs 3 / 5 / 7 tenths of your hull on
  ROOKIE / PILOT / ACE, like every light fighter.
- **Movement:**
  - It appears at the edge of the screen in the lower part of the
    playfield, the band your ship flies in - first on the right edge, then
    on the left - and rests there in its flat shape for about 0.7 s.
  - Then it warns where it stands: both ends grow tall rams, the full
    height of the block. It blinks for 48 / 40 / 32 frames (about 1.0 /
    0.8 / 0.6 s) on ROOKIE / PILOT / ACE, the last 8 lit without a break.
  - Then it rakes the whole row to the far edge, a cell a frame (about
    0.8 s), back in its rest shape, and is gone.
  - They come in twos, one at a time, about 3.5 s apart.
- **How to beat it:** leave its row - up or down - before it starts, or put
  one shot into it from below as it crosses.
- **Where:** level 12, in the first wave of the opening swarm, instead of
  the recall Wingmen.
- **Drops:** nothing.

---

## Markings

Some waves send a Wingman or an Interceptor with different markings, or with a
different shape. Its weapon and score stay the same; its flight may follow a
fixed wave route. Hit counts above describe standard appearances. In the
level 2 pilot, hunter takes two hits and lancer four; other looks keep their
standard durability. The level 2 pilot uses wide crossing routes and quick
groups of up to four Lights; different markings still use the same weapons
and award the same points.

In the campaign, level 2 sends hunters (two hits), escorts and lancers (three
hits), and level 3 adds two new looks: the split-wing Wingman, a V split
down the middle, and the needle Interceptor, a narrow dart with solid fins
(two hits); its lancers take four. Both levels fly fanning, crossing and
climbing routes with at most three Lights at once. Levels 2 and 3 also give
the armoured Raider its own plated and forked looks, and their shots their own
marks.

Levels 4–6, the Citadel region, change to blocky, plated markings. The
sentry is a square box with a white core (two hits). The picket is a forked
escort. The warden is a hollow diamond keep (three hits). The guard is an
H-shaped wall (two or three hits). The bulwark is a crenellated rampart (four
hits). The waves fly new routes. Some make a flat firing pass across the top
of the screen, some stop and fire, then climb away. Others step down in square
switchbacks, dash sideways, or dive out and snap back across the screen. There
are still at most three Lights at once. Some groups fire together in a volley.
Shots carry twin-bolt and zigzag marks. On levels 5 and 6 the armoured Raider
looks like a keep.

Levels 7–9, the Spine region, carry thorned, ribbed markings. The thorn is a
Wingman with spikes on every side. The rib is a column of white ribs (two or
three hits). The barb is a hooked arrowhead (three hits). The spur has
spurs at its wingtips and trailing legs (two hits). The carapace is a broad
armoured shell (four hits). Some groups lock onto your ship for a moment before
they fan out. Others coil down in loops, hover and fire before they plunge,
dash out flat and dive back across the screen, or snap sideways and drift
back while firing. Groups come in from the left, the centre and the right.
There are still at most three Lights at once. Shots carry chevron and
vertebra marks. The armoured Raider has a ridged back.

Levels 10–12, the Bastion region, carry heavy, shouldered markings. The
trident has three prongs with white tips. The visor is a block with a white
visor slit (two hits). The mantlet is an open shield (three hits). The
halberd has an axe-head with a white core (three hits). The tower is a narrow
keep on a wide base (three or four hits). Some groups dive, then climb back
after your ship. Others descend slowly firing and fork apart, dive across and
climb back in a hairpin, hover and fire like pistons, or curve out and return
across the top. Whole lines sweep the field from the far left or the far
right. There are still at most three Lights at once. Shots carry doubled-slug
and double-rail marks. The armoured Raider is a crenellated tower.

### Wingman: flight-lead

<img src="media/enemies/wingman-flight-lead.png" width="360" alt="The flight-lead Wingman: the red V with white wingtips and a white nose">

The V with white wingtips and a white nose. It leads the swarm after
level 1's capital run: the first column of three Wingmen wears it.

### Wingman: escort <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

<img src="media/enemies/wingman-escort.png" width="360" alt="The escort Wingman: the red V (captured with its old steel inner edge)">

The V with a solid inner edge in the region's colour. It escorts the Bombers
of level 2.

### Interceptor: hunter <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

<img src="media/enemies/interceptor-hunter.png" width="360" alt="The hunter Interceptor: red arms and white rotor pods (captured with its old steel hub)">

The Interceptor recoloured: arms and hub in the region's colour, bright rotor
pods. It flies in level 2's swarms.

### Interceptor: lancer <img src="media/badges/coming-soon.svg" height="18" alt="COMING SOON">

<img src="media/enemies/interceptor-lancer.png" width="360" alt="The lancer Interceptor: a kite-shaped dart with a red outline and white core (captured with its old steel body)">

A different shape: a kite-shaped dart in the region's colour with a bright
core. It flies in level 2's swarms.

<img src="media/enemies/swarm.gif" width="640" alt="Seven seconds of level 1's swarm: a column of flight-lead Wingmen, then three Interceptors stacking above the fighter and looping to the top of the screen">

*Level 1's swarm, after the capital run. A column of flight-lead Wingmen comes
first, then three Interceptors that stack above you and loop.*

---

## Other threats

### Capital ships

<img src="media/enemies/capital.png" width="640" alt="The capital run: the blue allied hull on the left, the purple hostile hull on the right with a turret, the fighter between them">

Two capital ships fighting each other, and you fly the corridor between them.
The blue one on the left is yours; the one on the right, in the region's
colour, is the enemy's.

- **Neither can be destroyed**, and nor can their turrets. Fly around them.
- **Both fire `BROADSIDE` shells, and both hit you.** Your own side's fire is
  as dangerous as the enemy's. A shell has its side's colour with a white
  head: the enemy's in the region's colour, your own side's in cyan. A turret warns for half a second (25 frames)
  and flashes for 4 frames before it fires.
- A shell, or flying into a hull, costs **two tenths** of your hull.
- Level 1's hull has 10 / 15 / 20 turret stations, depending on difficulty.
- **Where:** level 1's second sector. No enemy fighter enters the corridor
  while you fly it.

### Debris

Tumbling wreckage, all through the level, all in the region's enemy colour:
it hurts you, so it wears the enemy's colour.

- **Hits to kill:** 3. **Points:** 25, whether you shoot it or ram it.
- **Contact:** costs 2 / 5 / 7 tenths of your hull.
- **Drops:** debris you shoot down counts toward the next capsule; debris you
  ram does not.

### The boss escort

<img src="media/enemies/boss-escort.png" width="480" alt="An Interceptor flying under the boss's band of armour">

During a boss fight, Interceptors come one at a time. The first arrives when
you destroy the boss's first gun or laser cannon (armour does not count).
After that one comes every three to four seconds, until the boss falls. There
is never more than one at once, and none after the boss is destroyed.

An escort Interceptor makes one pass and climbs away; it does not loop. On
the Bastion it launches from the hangar gate, and the escort stops once the
gate is destroyed.

---

## Capsules

Every third qualifying kill releases a pickup capsule: Rapid Fire, then Spread
Shot, then Shield, then round again. A kill qualifies when your shot destroys
a **Heavy** (a Raider or a Bomber) or a piece of **debris**. Light fighters,
rams and kills by capital-ship fire do not count.

---

*How the pictures were made:*

- Every picture is a frame of the game running in Atari800 (PAL, PILOT):
  - level 1 for everything in release v0.3.0;
  - a review build of level 2 for the escort, hunter and lancer markings.
- The frames are enlarged eight times, with the Atari's PAL pixel shape kept,
  and shown through a CRT filter.
- The tools are in `scripts/pages/`; which frame each picture comes from is
  in `scripts/pages/stills.json`.
