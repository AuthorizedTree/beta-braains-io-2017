# Player Factions and Character Definitions

## Objective

Establish reusable faction definitions and character configuration interfaces for the human and zombie gameplay systems.

## Supported Factions

The project supports two playable factions:

- human
- zombie

Faction identifiers are lowercase strings and remain stable for synchronized multiplayer state.

The faction collection is immutable.

Newly connected players default to the human faction.

## Faction Validation

The player faction module provides:

- PLAYER_FACTIONS
- PlayerFaction
- DEFAULT_PLAYER_FACTION
- isPlayerFaction
- assertPlayerFaction

Unsupported faction values are rejected rather than silently converted into valid values.

Faction identity is independent of player lifecycle status.

An active zombie may have alive set to true.

## Character Definition Interface

The shared CharacterDefinition interface contains:

- faction
- maxHealth
- maxStamina
- movementSpeed
- collisionRadius
- density
- canSprint

Character configuration is separate from mutable player state.

Individual player records retain their current health, stamina, faction, movement, aim and physical body associations.

## Runtime Configuration Validation

Character definitions require:

- A supported faction.
- Finite positive maximum health.
- Finite nonnegative maximum stamina.
- Finite positive movement speed.
- Finite positive collision radius.
- Finite positive physical density.
- Boolean sprint capability.

Additional gameplay-specific validation will be introduced as the corresponding systems are implemented.

## Measurement Units

Movement speed is expressed in world pixels per second.

Collision radius is expressed in world pixels.

Physical density uses the physics engine's fixture density units.

## Player State Integration

PlayerState now references the centralized PlayerFaction type.

Player initialization uses DEFAULT_PLAYER_FACTION.

The existing player initialization function signature and serialized state structure remain unchanged.

## Automated Testing

Twelve new unit tests verify faction validation, configuration validation and compatibility with existing player initialization.

The expected total unit test count is 297.

## Simulation Compatibility

- Simulation version: 6
- Tick rate: 20 Hz
- Network input size: 7 bytes
- Existing movement and aiming behavior unchanged
- Existing environmental physics unchanged
- Existing hidden item coverage unchanged

## Implementation Files

- src/players/player-faction.ts
- src/players/character-definition.ts
- src/players/player-state.ts
- tests/players/character-definition.test.mjs

## Limitations

Step 7.2 establishes faction and character configuration infrastructure.

Actual human and zombie character configurations will be implemented in Steps 7.3 and 7.4.

Faction-specific movement, combat, sprinting, infection, rendering and transformation behavior are not yet implemented.

Historical character attributes remain subject to verification.