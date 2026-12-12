# Authoritative Weapon Knockback Infrastructure

## Objective

Implement deterministic, temporary physical knockback without reducing zombie health.

## Development Configuration

| Property | Value |
|---|---:|
| Development knockback velocity | 240 pixels per second |
| Maximum accumulated knockback | 300 pixels per second |
| Decay multiplier per tick | 0.75 |
| Minimum retained velocity | 1 pixel per second |
| Simulation frequency | 20 Hz |

These are provisional development values, not verified historical weapon statistics.

## Authoritative State

Temporary knockback effects are stored in the GameState knockbackEffects collection.

Effects are indexed by physical body ID.

The collection contains only bodies with active knockback.

The collection is serialized as part of deterministic simulation state.

## Movement Composition

Final requested velocity combines ordinary character movement and temporary knockback velocity.

The knockback component is converted from world pixels per second into physics-space units.

Physics collisions are resolved normally by Planck.

## Knockback Rules

- Knockback can affect active zombies.
- Normal Fortress gameplay prohibits knockback.
- Knockback does not reduce health or stamina.
- Multiple impacts accumulate within the configured maximum.
- Opposing impacts may cancel.
- Temporary effects decay after every simulation tick.
- Removed player bodies have their effects cleared.

## Development Controls

ENABLE_KNOCKBACK_TEST enables a temporary zombie right-click control.

The control generates knockback in the character's aiming direction.

It is not a final weapon mechanic and must remain disabled during ordinary gameplay.

## Diagnostics

The input debugging dataset exposes knockbackVelocity in world pixels per second.

Requested ordinary movement remains expressed in physics units.

Actual physical velocity may differ because of collisions.

## Automated Testing

Thirteen additional tests cover knockback initialization, permissions, direction normalization, accumulation, decay, replay, physical movement and static wall collisions.

Expected total unit tests: 423.

## Simulation Configuration

- Simulation version: 12
- Tick rate: 20 Hz
- Input size: 7 bytes
- Purple zombie infection probability: 5%
- Weapon health damage: zero

## Limitations

The current knockback implementation uses a temporary commanded velocity rather than a historically verified weapon force formula.

Collision resolution does not yet modify the stored knockback vector.

Very high future movement speeds and upgraded weapon impacts will require additional collision stress tests.

Weapon hit detection, recoil, stun, ammunition, firing rates and equipped weapon geometry are not yet implemented.

## Next Step

Step 7.12 — Held Melee Weapons and Environmental Debris Manipulation.