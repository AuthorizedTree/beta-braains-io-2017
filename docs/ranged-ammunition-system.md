# Ranged Ammunition System

## Purpose

Introduce deterministic magazine capacity, reserve
ammunition, ammunition consumption and reloading
for all seven ranged weapons.

## Default ammunition profiles

| Weapon | Magazine | Starting reserve | Reload seconds |
|---|---:|---:|---:|
| Glock | 20 | 60 | 2.00 |
| Shotgun | 8 | 28 | 2.50 |
| AK-47 | 30 | 90 | 2.80 |
| Uzi | 35 | 96 | 2.35 |
| Minigun | 100 | 300 | 4.50 |
| Sniper Rifle | 15 | 40 | 3.17 |
| Potato Gun | 8 | 34 | 3.00 |

## Design rules

- Weapon definitions are immutable.
- Player ammunition state is independent.
- Ammunition quantities are nonnegative integers.
- Loaded ammunition cannot exceed magazine capacity.
- Each accepted shot consumes one round.
- A shotgun blast consumes one shell.
- Rejected shots do not consume ammunition.
- Projectile impacts do not consume ammunition.
- Reloading transfers reserve ammunition into the magazine.
- Reloading cannot create ammunition.
- Partial reloads are supported.
- Firing intervals and reload durations are independent.
- All gameplay timers use authoritative simulation ticks.

## Historical accuracy

The ammunition profiles are provisional defaults
informed by recovered historical weapon statistics.

Historical item statistics may include randomized
rarity modifiers and are not confirmed base values.

## Implementation status

- Ammunition definitions: implemented.
- Authoritative ammunition state: upcoming.
- Ammunition consumption: implemented.
- Empty magazine restrictions: implemented.
- Individual firing rates: upcoming.
- Manual reloading: implemented.
- Automatic reloading: implemented.
- Reload progress indicators: implemented.
- Historical ammunition HUD: implemented.
- Comprehensive regression tests: upcoming.
- Multiplayer verification: upcoming.
## Authoritative ammunition state

Ammunition is stored in GameState.rangedAmmunition,
indexed by physical player body ID.

Each entry contains:

- Weapon ID
- Magazine capacity
- Loaded ammunition
- Reserve ammunition
- Reload start tick
- Reload completion tick

Ammunition is initialized for eligible armed humans.

Repeated synchronization preserves existing ammunition
quantities and reload timers.

Ammunition is removed when a player disconnects,
becomes infected, dies, or loses ranged eligibility.

The ammunition state participates in deterministic
prediction fingerprint verification.

Independent snapshots are exported to the renderer.

## Historical ammunition HUD

The recovered original interface displays ammunition
in the bottom-right corner of the screen.

Example:

AK-47 30 / 90

Our recreation interprets these quantities as loaded
ammunition and reserve ammunition.

The historical Normal AK-47 has a magazine size of 30,
Ammo total of 90, and reload duration of 2.80 seconds.

The permanent ammunition HUD will be implemented
during Step 7.13D.9.
## Ammunition consumption

Every accepted ranged weapon shot consumes exactly
one loaded round.

A shotgun blast consumes one shell regardless of
the number of generated pellets.

A potato consumes one round when fired. Subsequent
impacts and bouncing do not consume ammunition.

Ammunition consumption occurs after gameplay,
input, cooldown and physical body validation,
but before projectile creation.

Shots rejected because of an empty magazine
do not generate projectiles, muzzle flashes,
knockback effects or new firing cooldowns.

Rejected semi-automatic firing attempts are
not queued for later.

Existing projectiles continue traveling after
the firing weapon's magazine becomes empty.

Reserve ammunition remains unchanged during firing.

Magazine reloading is implemented separately
from ammunition consumption.

## Individual weapon firing rates

| Weapon | Firing interval | Nominal rounds/second |
|---|---:|---:|
| Glock | 104 ms | 9.62 |
| Shotgun | 910 ms | 1.10 |
| AK-47 | 70 ms | 14.29 |
| Uzi | 45 ms | 22.22 |
| Minigun | 50 ms | 20.00 |
| Sniper Rifle | 1900 ms | 0.53 |
| Potato Gun | 1400 ms | 0.71 |

Firing intervals are independent of magazine
reload durations.

Fractional firing deadlines preserve automatic
weapon firing rates at the 20 Hz simulation rate.

Missed firing opportunities do not accumulate
into delayed firing bursts.

## Fortress lobby restrictions

Normal Fortress gameplay does not permit
weapon firing, weapon knockback or infection.

Development-only combat fixtures may temporarily
override these restrictions for testing.

Development fixture flags must be disabled
during ordinary gameplay.

## Match ammunition replenishment

At the beginning of each new destination match:

- Restore equipped and eligible carried weapons
  to their configured starting ammunition.
- Restore full magazines.
- Restore starting reserve ammunition.
- Clear reload timers.
- Clear previous firing cooldowns.
- Remove projectiles remaining from earlier matches.

This applies to Two Houses, Halloween, Lab Escape,
Christmas Town and future destination maps.

Ammunition is replenished once per new match,
not continuously during gameplay.

The replenishment function is implemented.
Match-start integration is scheduled for Phase 9.
## Manual reloading

Players can press R to manually reload
their equipped ranged weapon.

Reload requests use a synchronized unsigned
8-bit key press sequence.

Reloading is permitted when:

- The player is an active human.
- Ranged gameplay is enabled.
- The magazine is not full.
- Reserve ammunition is available.
- The weapon is not already reloading.

Reload durations are measured using
authoritative simulation ticks.

Ammunition is transferred only when the
reload deadline is reached.

Existing loaded ammunition is preserved.
Partial reloads are supported.

Weapons cannot fire during reloading.

Rejected reload requests are not queued.

Previously fired projectiles continue moving
while their owner reloads.

Normal Fortress gameplay does not permit
firing or reloading.

Automatic reloading and visual reload
progress indicators are implemented separately.
## Automatic reloading

An equipped ranged weapon automatically begins
reloading when its magazine becomes empty and
reserve ammunition is available.

Automatic reloading begins immediately after
the final accepted shot.

Manual and automatic reloading share the same
authoritative validation and completion logic.

Repeated reload requests cannot restart an
active reload timer.

Automatic weapons resume firing after reloading
when the primary mouse button remains held.

Semi-automatic weapons require another mouse press.

Partial reloads are supported.

Previously fired projectiles continue moving
while their owner reloads.

Normal Fortress gameplay prohibits weapon
firing and reloading.

## Reload progress indicators

The browser displays a reload progress bar
above the local player's character.

Reload progress is derived from the
authoritative reload start and completion ticks.

The renderer does not modify ammunition,
reload timers or gameplay state.

Both manual and automatic reloads use
the same progress indicator.

The indicator disappears when reloading
completes or the player loses eligibility.

## Firing rate limitations

The simulation currently runs at 20 Hz.

At most one shot per player may be accepted
during each simulation tick.

The historical Uzi interval is 45 milliseconds,
but its current effective firing rate is capped
at 20 rounds per second.

## Historical weapon configurations

Development weapon profiles temporarily use
observed historical item statistics.

Confirmed Normal rarity values are preferred
when available.

Base statistics and item-specific bonuses
will be separated during the rarity system
implementation.
## Historical ammunition HUD

The equipped ranged weapon's name,
loaded ammunition and reserve ammunition
are displayed in the bottom-right corner.

Example:

AK-47 30 / 90

The HUD uses white, right-aligned text
against a translucent black background.

Ammunition is retrieved from synchronized
state using the local player's body ID.

The HUD is rendered in screen space
and does not move with the world camera.

The HUD remains visible when ammunition
is completely exhausted.

The ammunition HUD does not appear
for zombies, inactive players or players
without an equipped ranged weapon.

## Local reload progress indicator

The reload progress indicator remains
visible only to the owning human player.

Other players do not see the indicator
above the reloading character.

The indicator displays remaining reload
time and completion progress.

Fractional client rendering ticks are
supported for smooth progress updates.

Reload completion and ammunition transfers
remain authoritative simulation operations.

Both the ammunition HUD and reload indicator
are read-only client-side visual components.
## Ammunition HUD interpolation

The client may receive interpolated numerical
ammunition values between simulation ticks.

The ammunition HUD accepts valid fractional
render values and rounds them for display.

This prevents the HUD from disappearing
during continuous automatic firing.

Authoritative ammunition quantities remain
nonnegative integers.

Rendering never modifies ammunition state.

## Comprehensive ranged combat regression tests

Regression coverage includes:

- Complete ammunition lifecycles for all
  seven ranged weapons.
- Manual and automatic reloading.
- Ammunition conservation.
- Partial reloads.
- Complete ammunition exhaustion.
- Match-start ammunition reset operations.
- Deterministic firing and reload sequences.
- Fractional ammunition HUD rendering.
- Fractional reload progress rendering.
- Fortress gameplay restrictions.