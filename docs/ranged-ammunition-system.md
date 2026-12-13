# Ranged Ammunition System

## Purpose

Introduce deterministic magazine capacity, reserve
ammunition, ammunition consumption and reloading
for all seven ranged weapons.

## Default ammunition profiles

| Weapon | Magazine | Starting reserve | Reload seconds |
|---|---:|---:|---:|
| Glock | 12 | 48 | 1.5 |
| Shotgun | 6 | 24 | 1.0 |
| AK-47 | 30 | 90 | 2.6 |
| Uzi | 40 | 120 | 2.5 |
| Minigun | 100 | 300 | 4.5 |
| Sniper | 5 | 20 | 1.5 |
| Potato Gun | 8 | 32 | 3.0 |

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
- Ammunition consumption: upcoming.
- Individual firing rates: upcoming.
- Manual reloading: upcoming.
- Automatic reloading: upcoming.
- Reload progress indicators: upcoming.
- Ammunition HUD: upcoming.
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