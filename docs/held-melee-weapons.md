# Held Melee Weapons and Debris Manipulation

## Objective

Implement continuously held melee weapons that assist humans with moving environmental debris and constructing defensive barricades.

## Supported Melee Weapons

- Stick
- Drumstick
- Crowbar
- Bat
- Katana
- Swordfish

## Planned Ranged Weapons

- Shotgun
- AK-47
- Crowbar
- Minigun
- Uzi
- Glock pistol
- Potato gun

The crowbar appears in both supplied weapon categories. Its potential ranged behavior remains unconfirmed.

## Held Melee Geometry

Weapons are positioned in front of active humans and oriented perpendicular to their aiming direction.

Weapon interaction geometry is represented by an oriented rectangle.

The geometry is derived from synchronized player state rather than stored as a separate physics body.

## Height Bonus

Height bonus increases weapon length by a percentage.

Effective length = Base length × (1 + Height bonus / 100)

The bonus affects both visual dimensions and debris interaction coverage.

The historical maximum height bonus remains unknown.

## Debris Manipulation

Moving forward while a held weapon overlaps movable debris applies a bounded additional physical velocity to that debris.

Planck resolves subsequent environmental collisions.

Obstructed interaction areas do not apply pushing commands.

The current implementation supports forward pushing but does not yet support rotational pushing or full physical weapon constraints.

## Provisional Weapon Configurations

| Weapon | Length | Width | Pushing speed |
|---|---:|---:|---:|
| Stick | 48 | 8 | 80 |
| Drumstick | 36 | 10 | 75 |
| Crowbar | 64 | 10 | 150 |
| Bat | 60 | 12 | 130 |
| Katana | 82 | 8 | 110 |
| Swordfish | 90 | 14 | 140 |

Dimensions are expressed in world pixels.

Pushing speeds are expressed in world pixels per second.

These are development values rather than verified historical statistics.

## Infection Compatibility

Only active humans receive development melee weapons.

Weapons disappear automatically when their owners become zombies.

Melee interaction geometry does not generate player infection contacts.

## Recovered Artwork

Recovered melee sprites are stored locally under assets/sprites/weapons/melee/.

Original recovered artwork remains preserved in the reference collection.

Recovered artwork is excluded from public version control pending redistribution permission verification.

## Development Controls

ENABLE_MELEE_TEST enables the temporary held weapon fixture.

DEVELOPMENT_MELEE_WEAPON_ID selects the weapon.

DEVELOPMENT_MELEE_HEIGHT_BONUS controls its percentage length modifier.

The fixture must remain disabled during ordinary Fortress gameplay.

## Diagnostics

The melee debugging dataset is available using inputDebug=1 and meleeDebug=1.

Yellow outlines indicate available interaction geometry.

Red outlines indicate obstructed interaction geometry.

## Simulation Compatibility

- Simulation version: 13
- Tick rate: 20 Hz
- Input size: 7 bytes
- New melee tests: 14
- Expected total unit tests: 437

## Limitations

The current implementation is a development prototype rather than the complete equipment system.

Weapon geometry does not yet act as a solid barrier against zombies.

Mass-dependent pushing strength, rotational manipulation, stun, weapon knockback, equipment switching and randomized modifiers remain future work.

## Next Step

Step 7.13 — Ranged Weapon Knockback Prototype.