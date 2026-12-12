# Character-Specific Movement

## Objective

Implement authoritative movement characteristics for human, red zombie, green zombie and purple zombie characters.

## Character Movement Configuration

| Character | Base movement speed |
|---|---:|
| Human | 180 pixels per second |
| Red zombie | 190 pixels per second |
| Green zombie | 190 pixels per second |
| Purple zombie | 230 pixels per second |

These speeds are provisional development values.

The historical gameplay requirement is that purple zombies move faster than ordinary zombies. Exact historical movement speeds remain unverified.

## Movement Architecture

The player-movement module provides:

- PURPLE_ZOMBIE_MOVEMENT_SPEED
- getCharacterMovementSpeed
- calculatePlayerMovementVelocity

Human and ordinary zombie movement speeds are retrieved from the existing character registry.

Purple zombies use a dedicated movement speed override.

The synchronized characterType property determines movement characteristics.

## Physical Movement

Movement input is normalized by the existing decodeMovement function.

The movement system converts configured world-pixel velocities into physics-space velocities using the existing physics scale.

Diagonal movement does not exceed the configured base movement speed.

Inactive characters receive zero movement velocity.

Physical collisions continue to be resolved by Planck physics.

## Character Transformation Compatibility

Movement calculations use the player's current character type.

Future infection transitions can modify characterType and faction while preserving the player's body identity.

Movement calculations do not modify authoritative player state.

## Multiplayer Diagnostics

Input debugging provides the baseMovementSpeed and requestedVelocity properties.

Requested velocity represents the movement command before physical collision resolution.

## Automated Testing

Twelve new movement tests verify character speed selection, direction handling, diagonal normalization, physical movement, invalid state handling and character transition compatibility.

Expected total unit tests: 367.

## Simulation Configuration

- Simulation version: 9
- Simulation frequency: 20 Hz
- Input protocol size: 7 bytes
- Physics scale: 30 pixels per metre
- Existing player state structure unchanged

## Gameplay Restrictions

Ordinary Fortress remains human-only.

Development character fixtures must remain disabled during normal gameplay.

Contact infection is not yet implemented.

Weapons will eventually apply knockback rather than health damage.

The current movement calculation does not yet incorporate knockback or other temporary movement effects.

## Next Step

Step 7.8 — Gameplay Permissions and Physical Contact Detection.