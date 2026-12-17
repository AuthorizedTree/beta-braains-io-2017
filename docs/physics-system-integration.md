# Physics System Integration

## 1. Overview

This document describes the physics, environmental interaction, combat, and multiplayer synchronization systems developed through milestone 7.15 of the Beta Braains.io 2017 restoration project.

The objective is to reproduce historical gameplay while maintaining authoritative and deterministic multiplayer simulation.

## 2. Simulation architecture

| Property | Configuration |
|---|---|
| Physics engine | Planck.js |
| Simulation tick rate | 20 Hz |
| Tick interval | 50 milliseconds |
| Physics scale | 30 world pixels per physics metre |
| Synchronized input size | 8 bytes |
| Maximum players | 32 |
| Default lobby | Fortress V2 |

Authoritative physics and combat calculations are performed through the synchronized simulation. Client rendering presents synchronized state without determining gameplay outcomes.

## 3. Player physics

The player physics system supports:

- Independent keyboard movement and mouse aiming.
- Normalized diagonal movement.
- Human and zombie physical bodies.
- Faction-aware collision filtering.
- Static wall obstruction.
- Physical contact with movable debris.
- External knockback velocity.
- Temporary stun and slow effects.
- Deterministic player initialization and removal.

Voluntary movement is calculated separately from externally applied physical effects.

## 4. Environmental physics

Environmental objects support independently configured visual and physical dimensions.

Physical properties include:

- Mass and density.
- Friction.
- Restitution.
- Linear damping.
- Angular damping.
- Position and rotation.
- Stable object and physics body identifiers.

Environmental objects may be pushed by players and permitted melee weapons. Physical interactions support rotation, momentum transfer and settling after applied forces stop.

Environmental collision behavior must be explicitly configured rather than inferred solely from the presence of artwork in a map layer.

## 5. Barricade physics

The barricade system supports:

- Moving individual debris components.
- Constructing physical barricades.
- Cooperative pushing by multiple humans.
- Opposing pressure from multiple players.
- Zombie pressure against barricades.
- Momentum transfer between components.
- Reinforcement through melee contact.
- Dismantling barricades.
- Obstruction through narrow openings.

Barricades consist of individual physical environmental objects rather than a separate artificial barricade entity.

## 6. Collision permissions

| Interaction | Current behavior |
|---|---|
| Human body and static wall | Physical obstruction |
| Zombie body and static wall | Physical obstruction |
| Debris and static wall | Physical obstruction |
| Human body and debris | Physical contact |
| Zombie body and debris | Physical contact |
| Held melee weapon and debris | Physical contact |
| Held melee weapon and human | Physical contact |
| Held melee weapon and zombie | Physical contact |
| Held melee weapon and another melee weapon | Physical contact |
| Held melee weapon and static wall | Weapon passthrough |

The current wall-passthrough policy applies to held melee weapon fixtures, not the player's physical body.

## 7. Melee physics

The registered melee weapons are:

- Stick
- Drumstick
- Crowbar
- Bat
- Katana
- Swordfish

The melee system supports synchronized aiming, attached physical weapon fixtures, individual weapon geometry, effective length modifiers and physical interactions with players and environmental objects.

Height modifiers affect physical weapon length as well as visual rendering.

Permanent melee equipment and weapon switching remain deferred.

## 8. Ranged combat

The registered ranged weapons are:

- Glock
- Shotgun
- AK-47
- Uzi
- Minigun
- Sniper
- Potato Gun

The ranged system supports:

- Individual projectile configurations.
- Weapon-specific range and accuracy.
- Ammunition magazines and reserve ammunition.
- Automatic and manual reloading.
- Weapon-specific firing intervals.
- Projectile impact and knockback.
- Shooter recoil.
- Deterministic projectile processing.
- Ranged stun and slow effects.

Weapon-specific statistics are maintained independently of the environmental physics system.

## 9. Weapon modifiers

The weapon generation system supports four rarities:

- Normal
- Special
- Rare
- Legendary

There are thirteen registered weapon identities and fourteen global modifier identifiers.

Melee weapons support seven eligible modifiers. Ranged weapons support thirteen eligible modifiers.

Modifier generation is deterministic and preserves weapon-specific eligibility, rarity restrictions, modifier count rules and dependent status effect modifiers.

Current maximum bonuses include:

| Modifier | Maximum |
|---|---|
| Movement speed | +15 |
| Stamina | +30 |
| Stun chance | 30% |
| Slow chance | 30% |

Permanent inventory-based modifier stacking remains deferred.

## 10. Status effects

Melee and ranged weapons support individually generated stun and slow chances.

Effect duration modifiers require a matching positive effect chance.

When a positive chance exists without an explicit duration modifier, the current fallback durations are:

- Stun: 0.5 seconds.
- Slow: 1.0 second.

Normal weapons have zero generated stun and slow chances and durations.

Stun disables voluntary movement. Slow reduces voluntary movement by fifty percent.

External knockback remains independent of voluntary movement restrictions.

Effect cooldowns, recovery protection and synchronized status state prevent unintended repeated applications.

## 11. Infection and transformation

The infection system distinguishes direct player contact from weapon-only and environmental contact.

Supported character types include humans and red, green and purple zombies.

Physical environmental contact does not independently transmit infection.

Character transformation updates the applicable movement, collision and weapon-use permissions.

Normal Fortress gameplay prohibits infection and zombie initialization. Development testing provides an explicit exception.

## 12. Hidden loot exposure

Eligible environmental objects may conceal fixed hidden item locations.

The hidden loot system supports:

- Initial covered locations.
- Exposure through physical debris displacement.
- Re-covering through subsequent debris movement.
- Deterministic state transitions.
- Rotated environmental collision geometry.
- Independent synchronized hidden item states.

The system does not yet implement the complete permanent loot collection and inventory lifecycle.

Fortress scenery and development synchronization crates are not eligible for default hidden loot.

## 13. Multiplayer synchronization

The multiplayer system synchronizes environmental identity, position, rotation and authoritative physics state.

Regression coverage includes:

- Simultaneous player interactions.
- Cooperative and opposing debris pushing.
- Physical object rotation.
- Settled transform convergence.
- Late-joining players.
- Player disconnection.
- Replacement connections.
- Deterministic simulation replay.
- Rollback consistency.

Environmental object identity must remain stable throughout these operations.

## 14. Fortress integration

Fortress V2 is the default lobby. Fortress V1 is preserved for historical compatibility and regression testing.

Normal Fortress gameplay contains no default movable debris, hidden loot, active combat or infection.

Development synchronization fixtures are explicitly enabled only during testing.

## 15. Verification

The final measured regression results are maintained in:

`reports/physics/7.15.14-final-regression.md`

Additional Fortress-specific results are maintained in:

`docs/fortress-v2-verification.md`

Expected test counts and performance measurements must not be represented as verified results until confirmed by actual execution.

## 16. Completion status

Milestone 7.15 establishes the environmental interaction, barricade, combat physics and multiplayer regression foundation required for subsequent development.

Final historical balancing, permanent inventory, equipment, transportation and match lifecycle systems remain outside the scope of this milestone.