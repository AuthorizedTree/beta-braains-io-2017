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