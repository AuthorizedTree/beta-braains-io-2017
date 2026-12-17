
# Finalized Individual Ranged Weapon Integration

## Milestone

Step 7.14.10.16

## Purpose

Establish a stable randomized ranged weapon
integration checkpoint before proceeding to
general weapon statistics and inventory interfaces.

## Configuration

- Weapon generation version: 7
- Simulation version: 50
- Simulation frequency: 20 Hz
- Input packet size: 8 bytes
- Registered ranged weapons: 7
- Eligible ranged modifiers: 13
- Global modifier identifiers: 14

## Supported weapons

- Glock
- Shotgun
- AK-47
- Uzi
- Minigun
- Sniper
- Potato Gun

## Individual weapon attributes

Every randomized weapon possesses:

- Unique instance identifier.
- Weapon type identifier.
- Deterministic generation seed.
- Rarity.
- Individual modifier collection.
- Calculated effective statistics.

Weapon attributes remain stable throughout
the lifetime of the individual weapon instance.

## Rarity configuration

| Rarity | Probability | Modifiers |
| --- | --- | --- |
| Normal | 50% | 0 |
| Special | 25% | 1-2 |
| Rare | 15% | 3-4 |
| Legendary | 10% | 5-6 |

These values remain provisional historical
reconstruction and balancing values.

## Integrated ranged statistics

- Individual magazine capacity.
- Individual starting reserve ammunition.
- Individual reload duration.
- Individual firing interval.
- Individual projectile range.
- Individual bullet force.
- Individual shooter recoil.
- Individual speed bonus.
- Individual stamina bonus.
- Individual stun chance and duration.
- Individual slow chance and duration.

## Recoil configuration

Individual recoil modifiers:

- Special: +100% to +300%.
- Rare: +300% to +600%.
- Legendary: +600% to +1000%.

Effective recoil must act opposite to the
synchronized aiming direction.

Recoil is applied once per accepted shot,
including Shotgun shots containing multiple pellets.

## Status effects

Both melee and ranged weapons support
stun and slow effects.

Duration modifiers require a corresponding
positive chance modifier.

Default stun duration: 0.5 seconds.
Default slow duration: 1 second.

Maximum stun duration: 1.5 seconds.
Maximum slow duration: 3 seconds.

Current provisional ranged recovery periods:

- Stun: 2 seconds.
- Slow: 1 second.

Recovery is target-based.

Melee and ranged sources share the recovery
window for each corresponding effect type.

Existing active effects cannot stack or refresh.

## Ammunition lifecycle

Accepted shots consume one round or shell.

Reloading transfers ammunition from the
reserve into the magazine.

Reloading does not create ammunition.

Synchronizing an unchanged individual weapon
instance must not replenish its ammunition.

## Projectile lifecycle

Projectiles preserve their originating
weapon's individual range, impact profile
and status effect configuration.

Changing or removing the equipped weapon
does not regenerate existing projectile statistics.

## HUD

The individual ranged HUD displays:

- Weapon identity.
- Rarity.
- Loaded ammunition.
- Reserve ammunition.
- Magazine capacity.
- Reload progress.
- Remaining reload duration.

HUD state is read-only and derived from
authoritative equipment and ammunition state.

## Multiplayer determinism

Weapon generation and combat processing
must produce consistent results for identical
simulation states and synchronized inputs.

Authoritative projectile statistics participate
in simulation fingerprint comparisons.

## Regression results

| Verification | Actual result |
| --- | --- |
| TypeScript compilation | Pending |
| Modifier eligibility | Pending |
| Ranged status effects | Pending |
| Individual ranged HUD | Pending |
| Combined ranged integration | Pending |
| Complete unit suite | Pending |
| Environmental suite | Pending |
| Simulation hash mismatches | Pending |

## Performance baseline

| Metric | Actual result |
| --- | --- |
| Simulation sessions | Pending |
| Simulated ticks | Pending |
| Compared hashes | Pending |
| Average tick processing time | Pending |
| Average rollback processing time | Pending |
| Serialized state size | Pending |

## Deferred physics refinements

- Aim-locked melee weapon movement.
- Human-to-human melee pushing.
- Improved debris pushing.
- Reduced reliance on mass and density.
- Evaluation of Phaser Arcade Physics.
- Custom rotating weapon collision geometry.
- Review of recoil velocity limitations.
- Preservation of deterministic rollback.

## Deferred weapon and inventory systems

- Complete individual weapon statistics.
- Weapon hover tooltips.
- Permanent inventory.
- Permanent equipment switching.
- Persistent ownership transfer.
- Randomized loot collection.
- Match-based ammunition replenishment.
- Historical weapon interface restoration.

## Next milestone

Step 7.14.11:

Individual weapon statistic display.
