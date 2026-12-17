**English** · [Polski](how-to-play.pl.md)

# Void Strike 65 — how to play

Void Strike 65 is a vertical space shooter for the Atari 65XE. You fly a single
fighter through contested space, alone, against everything that is already
there.

This page is for players. It describes the rules of the game, not the code.

## Status

The current pre-release, **v0.7.0**, gives every level from 2 to 12 a region
enemy of its own (eight new ones join the Lockbolt and the Scuttle of
v0.6.0) and keeps white for your ship alone. Like v0.5.1 and v0.6.0, it was
published without a hardware test; v0.5.0 was tested on a real Atari 65XE.
It includes the full campaign across twelve levels, four regions and four
bosses. The last level summary is followed by VICTORY and GAME OVER.
If your result makes the TOP SCORES table, you can enter three initials.

Press SPACE in the main menu for a short flight demo. Any key, joystick
movement or FIRE returns to the menu. Use a fresh FIRE press on START GAME
to play.

## What it is

You fly a fighter. Each level is a run of sectors, and every level ends with a
boss. There are twelve levels, in four regions of three. A new region means a
new enemy fleet to fly against, with its own ships. The four bosses take turns,
a different one every level, and each comes back tougher.

There are three kinds of sector.

**Open space.** Enemies come in waves, or singly but heavily. Two flavours: a
swarm of light fighters, or one or two heavies that cannot be bypassed.

**The capital run.** Two capital ships are fighting each other and you fly the
corridor between them. The one on the left is yours. Its fire kills you too.
That is not a bug — it is a battlefield. The one on the right shoots at you on
purpose. Both hurt the same.

Large detached ship fragments block the corridor in both faction colours. Fly
around them, weaving between alternating left and right fragments. Short
capital runs begin with a side fragment; longer runs begin with one in the
centre. Contact removes 20% HULL (10% on ROOKIE) and pushes you to the nearer side. Your
shots end when they enter a fragment or either capital hull. Turrets work from
either hull.

In levels 1, 2, 5, 8 and 11, look for the recessed repair bay on the allied hull at the left:
amber service stripes light the back wall and the top and bottom edges of the opening.
Fly your whole fighter into the recess and back out into the corridor while
it is alongside you. The first complete pass restores 20% HULL, up to full.

At the bottom edge, hold DOWN to brake the capital scroll to half speed; release
to return smoothly to normal speed. Turrets give a longer warning while you are
near the bottom. Losing a life or leaving the capital immediately restores
full speed; releasing DOWN while alive ramps back smoothly. Pickup capsules
slow with the braked world.

The ship's twin exhaust shows what the stick does: a small flicker when you
coast, a wider flame while you hold UP, and none while you hold DOWN.

**Boss.** At the end of every level: a structure of repeating modules with guns
and weak points.

Small falling debris appears in open space; capital corridors use large ship
fragments instead. Pickup capsules can appear in open space and capital runs.

## Controls

| Input | Action |
| --- | --- |
| Joystick, port 1 | Move |
| Fire | Shoot |
| Fire + joystick forward, held 1 s, in a boss fight | VOID LANCE, once it is ready |
| Space | Pause |
| Space or Fire, during the boot splash | Skip the title screen |

## The ship

Your fighter has 100 hull points. The HULL bar shows 100%, 75%, 50% and 25%;
its last plate stays until the hull is gone.

Hull is the same on every difficulty, and so is most of what hits it: an
enemy shot costs a tenth of your hull on every difficulty. What changes is what
debris, a light fighter, capital fire and a boss's laser cost — not how much
you can take.

You start with three lives, and earn one more after completing levels 3, 5, 7,
9 and 11 — five extra, **eight in all** across the campaign.
The bottom HUD shows them at its left end as a small ship and a digit.
When the hull is gone, your fighter burns where it was hit: it stays white
inside the flames, then breaks in two; half a second after the hit the next
one arrives at the bottom of the screen.

Colliding with a heavy fighter (Raider, Bomber) kills you. Brushing a light
fighter (Wingman, Interceptor) costs three, five or seven tenths of your hull
on ROOKIE, PILOT or ACE and destroys a Wingman. Survival is about not being
hit.

## Difficulty

| Difficulty | For |
| --- | --- |
| ROOKIE | Anyone should be able to finish it |
| PILOT | The default |
| ACE | People who know the patterns |

Difficulty changes how often enemies fire, how fast the world scrolls, what a
collision with debris costs (two, five or seven tenths of your hull), what a
light fighter's touch costs (three, five or seven tenths), what capital-ship
fire and fragments cost (one tenth on ROOKIE, two on PILOT and ACE), and the
bosses: how many hits their modules take (0.75×, 1×, 1.25×) and how hard
their lasers hit. It does not change the damage you do: every hit of yours
counts the same. Armoured Raiders and Bombers take one extra hit on ACE;
assault Raiders still take one hit and Interceptors three.

## Progress

START GAME begins at level 1. Press FIRE on the level summary to continue to
the next level. The TOP SCORES table stays in memory until power off.

The HUD shows your five-digit campaign score. It stops at **99,999**.
The level summary shows the points credited on that level, up to the
campaign limit. Your best credited score for each level is saved to disk.

The summary grades each level S, A, B or C. Accuracy of at least 25% or 50%
earns one or two points, respectively (a shot an enemy's shield blocks is a
miss). Losing at most one life earns one
point, and losing none earns two. The timer runs from the start of the boss
fight until the last required module is destroyed. The table gives the time limits in seconds.

| Level | 1 point | 2 points |
| --- | ---: | ---: |
| 1 | 32 | 22 |
| 2 | 35 | 25 |
| 3 | 32 | 27 |
| 4 | 38 | 27 |
| 5 | 41 | 31 |
| 6 | 50 | 35 |
| 7 | 56 | 43 |
| 8 | 57 | 45 |
| 9 | 44 | 41 |
| 10 | 54 | 39 |
| 11 | 62 | 61 |
| 12 | 68 | 56 |

Six points earn S, four or five A, two or three B, and zero or one C.
Each point adds 99 to the bonus.

## Enemies

| Enemy | Class | Behaviour | Score |
| --- | --- | --- | ---: |
| Raider | Heavy | Descends on alternate frames, hunts sideways and fires in bursts; one hit | 10 |
| Armoured Raider | Heavy | Stops to shoot, dodges surviving hits; 2/2/3 hits on ROOKIE/PILOT/ACE | 10 |
| Bomber | Heavy | Catamaran silhouette; sweeps its lane, stops, aims, looses torpedoes; 4/4/5 hits on ROOKIE/PILOT/ACE | 50 |
| Wingman | Light | Flies in formation | 5 |
| Interceptor | Light | Dives to a firing position above you, follows your column, fires its laser straight down when it is over you, backs off if you close in. In some waves it then climbs to the top of the screen, holds there and dives back for another pass (in level 1, twice) before it climbs away. Takes three hits | 15 |
| Lockbolt | Light | Levels 2, 3 and 7: brakes onto a lane, opens into a fork with two prongs down the lane and beats its wings, fires one laser bolt there and climbs away; two per wave, one at a time. Leave its column while it warns, or shoot first. Dies to two hits | 20 |
| Scuttle | Light | Levels 3, 4 and 6: a small twin-hulled ship that dips in from a flank, hovers while its body flips into three long prongs (two claws and a bright lance), fires one pulse straight down and backs away steeply toward the same edge; two per wave, one at a time. Step out of its column, or shoot it during the hover or the withdrawal. Dies to two hits | 20 |
| Spire | Light | Levels 4, 5 and 7: a small tower that slides diagonally across the middle to a lane off the centre, opens a lens with a bright needle pointing down the lane, fires a pulse, opens it again for as long as the first warning and fires a second pulse down the same lane, then climbs straight away; two per wave, one at a time. Keep out of its lane until the second pulse, or shoot it while it stands. Dies to two hits | 20 |
| Shutter | Light | Level 5, after the capital run: three shut slats that step in sideways across the middle to a lane, then open into a square casing with a bright lens (the warning), fire one pulse down the lane, stay open a moment and shut again as they climb away; two per wave, one at a time. Shut, it blocks every shot - the shot sparks on the slats (a blocked shot is a miss for accuracy); hit the open lens. Dies to two hits | 25 |
| Bracket | Light | Level 6: a clamp that slides along a rail near the top of the screen, following your column, and brakes over one of your wingtips, just outside your gun's line; it clamps its jaws and lights two lamps and a muzzle (the warning) and fires one pulse onto that wingtip, crosses slowly over your gun to your other wingtip, warns and fires again, then climbs away; two per wave, one at a time. Once braked it holds its column: when its lamps light, move a ship's width aside - twice. Dies to one hit - shoot it as it crosses over your gun | 20 |
| Barb Mine | Light | Levels 7 and 10, after the capital run: a spiked ring that drifts in on a slow diagonal and anchors over a lane, lower down the screen than any other light fighter stops; it closes into a disc with a needle pointing down the lane (the warning), fires one pulse down the lane, stays anchored for half a second and then burns out where it is - it never climbs away; two per wave, one at a time. Take the next lane, or shoot it while it is anchored. Dies to two hits | 20 |
| Sever | Light | Levels 8 and 11: a sickle-shaped hook that dives fast down a flank, then swings onto a lane on a shallow hook without braking - the only light fighter that warns on the move: it opens into a claw with a needle pointing down the lane (the warning), fires one laser bolt down the lane and climbs back out toward its side; two per wave, one at a time. Step out of the lane it hooks into before the claw stops blinking. Its plate turns the first Spread hit (one point, and sparks instead of the hit flash; while it shows the claw, the claw flashes bright with sparks and keeps its needle); after any first hit, the next hit of any weapon kills it. Dies to two hits | 25 |
| Harpoon | Light | Level 9, after the capital run: a barbed spike that drops to a rail under the top of the screen and follows your column there, its head cocked and blinking (the warning); then it locks - stops dead, barbs folded flat, a shape of its own - and dives straight down the column it locked, through the bottom of the screen. It never shoots; contact is the light fighter's ram. Two per wave, one at a time. Shoot it while it hangs over your gun, or sidestep when it locks. Dies to two hits | 15 |
| Rail Jack | Light | Level 10, in the first swarm: a turret on two rails that stops high on an outer column, runs a barrel down through its lower rail (the warning) and fires a pulse, slides six cells inward to its lane, warns and fires again, then climbs away; two per wave, one at a time. Slip through the gap after the first shot, or shoot it at the inner station. Dies to two hits | 20 |
| Sledge | Light | Level 12, in the opening swarm: a flat ram block that appears at a screen edge in your ship's band, rests there a moment, raises its rams and blinks (the warning), then rakes the whole row to the far edge and is gone; it never shoots. Two per wave, first from the right, one at a time, about 3.5 s apart. Leave its row before it starts, or shoot it from below. Dies to one hit | 20 |
| Boss | — | End of every level | each module 20-99; 1,000 / 2,000 / 3,000 for defeating it (levels 1-4 / 5-8 / 9-12) |

Raiders keep tracking your column every frame while their vertical movement
runs on alternate frames. Some formations use the armoured profile: they
pause at a fixed height to fire and dodge sideways when they survive a hit.
Armoured Raiders have broader plated wings and their own violet hull colour.
Level 2 mixes them with the original assault silhouette.
Armoured Raiders and Bombers lose a visible piece of one wing or side at 2 and 1 HP. An armoured
Raider starting with 2 HP jumps straight to the last damage look after a hit.
Holes stay visible through flight, stops and dodges; hit boxes stay the same.
A surviving hit can add holes during departure, too.

The Bomber's hull darkens at 2 HP and turns orange-red at 1 HP; its colour depends on the region (purple, dark magenta, dark violet or magenta) and never matches the other enemies of that region. It brightens when braking to aim and dims when its sweep
resumes. A surviving hit makes it dodge sideways for six frames; its height
stays fixed during the dodge. A hit during an authored stop does not shorten
that stop. A standard Interceptor takes three hits: when one of your shots hits it
and it survives, its red pods flash for a moment.

Some waves send Wingmen or Interceptors with different markings or a different
shape. Their weapon and points stay the same, but some variants take more
hits than others. In the level 2 pilot, hunter takes two hits and lancer four.
The stars are a dim steel blue in every sector, so a small bright dot or dash is always a shot.
Your fighter is white. Player fire, allied broadside shells and the allied turrets' charging glow are cyan; an enemy turret charges in gold. Enemies never wear blue: every enemy, enemy shots included, wears its region's colour (rose-red, violet, magenta or rust). White is yours alone: on levels whose highlight is white or grey (1, 4, 7, 9, 10 and 12) no enemy shows white or grey, and elsewhere an enemy's bright details are a pale tint, never white. An enemy shot is a short dash in its region's colour.
The near stars also speed up within each group of three levels: the first level
of a group scrolls them slowest, the third fastest.

**Heavy waves block the sector handoff.** A sector waits for its active Heavy
formation to clear before moving on. Raiders and Bombers cross the playfield
vertically while their formations keep you under fire.
Before a capital run, remaining Bombers stop firing and fly sideways toward
the nearer screen edge, at an average of three raster pixels per frame.
Raiders keep descending.
You can still damage or destroy a departing Heavy; the corridor starts after
the Heavy formation has cleared.

**Lights pass through.** A wave flies its path and leaves. Killing it is a
choice between points and safety.

Some Light waves follow a fixed flight route instead of pursuing you.
Some hold fire during approach, fire only near your column, or attack on
shared volley beats. Their weapon and points stay the same.

The level 2 pilot sends quick groups of up to four Lights across the full
width. Watch both edges: mirrored fighters enter from opposite sides and
cross. The next group follows as the previous one clears, with a brief entry
cue rather than a long rest.

One exception: light fighters escorting a heavy stay with it.

## Upgrades

Pickup capsules appear as you fly. Ordinary weapon capsules are **gold**,
whatever they carry: one colour that means "upgrade", and one no enemy wears. What a capsule
carries is in its shape, not its colour.

- **Rapid Fire** fires faster and deals an extra point of damage per hit to armoured Raiders and Bombers. It lasts 12 seconds.
- **Spread Shot** fires a wide fan against evasive Light fighters. Its shots deal up to two damage to Lights outside boss fights. It lasts 12 seconds.
- **Shield** absorbs one hit per frame, including a collision with a Heavy fighter. It lasts 6 seconds. While it is active your ship pulses white and light blue.

The four HUD cells show the remaining charge. Collecting the same type refills
it, and a different type replaces it. The timer freezes during pause and
between levels. Surviving the level carries the remaining charge forward.
Losing a life clears the booster.

A **magenta rescue cross** gives one extra life, up to **eight**, without changing
an active booster. It appears only in open space: each ordinary capsule spawn
has a one-in-four chance of becoming LIFE until one has appeared that level.
If none has appeared, one arrives at the start of the last space sector.
There is at most one per level, even if you miss it or die. At eight lives,
LIFE is suppressed and ordinary capsules continue. The life count changes
immediately in the bottom HUD when you collect it.

After the first boss, level 2 opens with an asteroid run. Fly through the
gold diamond capsules for **25 points each**. You can skip a capsule and keep flying.
Any weapon charge you carried into the sector works as usual.

## The boss

A boss is a structure of repeating modules. Its guns are borrowed from ordinary
enemies. It also has a laser.

The laser cannot be dodged once fired — but it announces itself. The gun heats
with a rising tone for at least 0.8 s on ROOKIE, 0.64 s on PILOT and 0.5 s on
ACE (the Blockade Breaker warns for 1.7 s on PILOT), its line flickering in
two shades of amber. That is the time to leave the line. Then the solid pink beam, the brightest thing the laser shows, lights
for one second: it costs
half your hull on ROOKIE and all of it on PILOT and ACE. It strikes once per
firing: the moment it touches you, or, if another hit has just landed, as soon
as that hit's half second of grace runs out.

The bosses rotate level by level: the Blockade Breaker on levels 1, 5 and 9,
the Void Citadel on 2, 6 and 10, the Siege Spine on 3, 7 and 11 and the
Bastion on 4, 8 and 12.

The Blockade Breaker carries two laser cannons, one left and one
right of its centre. They take turns — never both at once — and when one is
destroyed the other keeps firing alone. Its guns and cannons hang under an
armoured spine that no shot breaks; the belt of armour plates below them must
fall before the weapon above a plate can be hit. The Siege Spine fires up to
two lasers at once.

The Void Citadel does not drift: it hangs still in
the middle of the screen, the whole ship in view. It has a gravity well. While
either of the two spires at its ends stands, your ship is pulled sideways
towards the dotted violet line under its black core — the core pulses while
it pulls. You are always faster than the pull, but you must keep steering
against it. The column is no place to rest: the core fires its own laser
straight down it (the line flickers as the shot warms up), and from level 6
the laser cannon left of the core fires too, so close that its beam meets the
core's: there is no gap beside the core to shoot it from. Destroy both spires
and the pull, the pulse and the column stop at once — then the core's lens and
the core itself can be hit.

The Siege Spine hides behind a force field — the
shimmering line under its spine. Your shots stop there and do nothing. Each
half of the field is fed by the generator sphere at its end of the ship: break
a generator and its half of the field collapses. Its guns keep firing through
the field the whole time.

The Bastion does not drift. At its centre is a
round hangar with a yellow and red reactor core inside it; the escort fighters launch
from the gate at its foot. Beside the hangar stand two laser cannons, each in
an armoured bay: grey steel behind a barred shield that sits between the cannon
and you. Your shots bounce off the shield, and the cannon fires through under
it all the same. Both cannons fire, each on its own. Outside the cannons, left
and right, runs a rail of guns that reaches off the screen; the end of each
rail is an L, a foot of armour reaching inward along the shield's row. Shoot
the front gun of a rail and the whole rail slides one step inward, bringing
the next gun in from beyond the edge — and the shield of that side's cannon
falls away: the cannon turns yellow, and now you can hit it. The second slide
pushes the rail's foot in front of the cannon: a covered cannon turns back to
grey steel and cannot be hurt any more, and it keeps firing from under the foot
until the end of the fight. While a cannon's shield is open, the gun whose fall
would cover it blinks — that is your warning. **Open a cannon's armour, destroy
it before the rail closes in.** The gate stays locked — barred grey, your shots
bounce off — until every cannon and every rail gun is destroyed or covered.
Then it opens with a flash and a chime and turns yellow: break it, stop the
escort, and the core behind it is yours. The rails never cover the hangar.

### The VOID LANCE

Every boss fight gives you one heavy shot: the VOID LANCE. Every boss's loading
banner reminds you how to fire it: `VOID LANCE - HOLD FIRE+FORWARD`. Your
fighter stays on that screen where it was, and the fight opens with the lance
meter in the bottom HUD: a `T` and four empty markers that fill as the lance
charges.

- **Ready.** 25 s into the fight (about 19 s on ROOKIE, 31 s on ACE) your ship
  dims slightly and a tone sounds. A mark under the boss shows where the lance
  will strike: a full crosshair over a module it can destroy, a hollow mark
  over anything else.
- **Charge.** Hold Fire and push the joystick forward for 1 s (50 PAL frames).
  Forward movement slows to half speed; sideways movement stays at full speed.
  The ship brightens towards white. Releasing either input cancels the charge.
  Ordinary shots stop while aiming and return one second after launch. If you
  cancel while still holding Fire, release Fire before firing normally again.
- **The shot.** A locked torpedo flies to one module above your ship and
  destroys it, whatever hits it has left. It never targets the core, armour,
  a shield or a powered field that your ordinary shots cannot hurt. While the
  torpedo and its blast are on screen, the boss starts at most one laser at a
  time. While a second laser (one the boss started while another was on) is
  warning or firing, the mark stays hollow and a full charge waits; the torpedo
  launches as soon as that laser ends.
- **Wait for a lock.** Over empty space or an ineligible module, a full charge
  waits while you keep holding Fire and forward. Line up with a full crosshair
  to launch, or release to cancel. The lance meter stays full until a kill;
  if its locked target disappears in flight, you keep the lance.
- **One at a time.** After a kill the next lance is ready 25 s later. An unused
  lance does not carry over to the next boss.

The VOID LANCE replaced the Nova Missile planned earlier.

## Capital ships

The ship on your side is the same one all game — you get to know it. The
enemy's changes with the region: one hull for levels 1-3, another for 4-6,
another for 7-9, another for 10-12. Within a region, length, turret density
and how far the gondolas protrude still differ from level to level, so no two
runs down the corridor are quite the same.

Your own hull darkens in the second half of the campaign. You are further from
home and the light is worse.

They cannot be destroyed. Neither yours nor the enemy's — you have nothing that
would do it. Your job is to get through, not to win the battle.

Their turrets are indestructible too. Fly around them rather than shooting at
them.

Remember which side you are on. And remember that the shell does not care.

## Scoring

| Target | Points |
| --- | ---: |
| Wingman | 5 |
| Raider | 10 |
| Interceptor | 15 |
| Lockbolt | 20 |
| Scuttle | 20 |
| Spire | 20 |
| Shutter | 25 |
| Bracket | 20 |
| Barb Mine | 20 |
| Sever | 25 |
| Harpoon | 15 |
| Rail Jack | 20 |
| Sledge | 20 |
| Debris | 25 |
| Bomber | 50 |
| Boss module | 20-99 |
| Boss defeated | 1,000 on levels 1-4, 2,000 on 5-8, 3,000 on 9-12, added on the level summary |

Debris scores whether you shoot it or ram it.

Debris is hard to hit and takes three shots, which is why it pays what it pays.
Shooting it also counts toward the next weapon capsule; ramming it does not.

## Running it

The game boots from a disk or from an SIO2SD. Nothing needs to be held down at
power-on.
