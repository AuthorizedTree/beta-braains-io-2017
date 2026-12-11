# Human Character Configuration

## Objective

Establish the initial human character definition and centralized character registry for the human and zombie gameplay systems.

## Human Attributes

| Property | Value |
|---|---|
| Faction | human |
| Maximum health | 100 |
| Maximum stamina | 100 |
| Movement speed | 180 pixels per second |
| Collision radius | 20 pixels |
| Physical fixture density | 2 |
| Sprint capability | true |

These are provisional development attributes based on the existing Fortress gameplay implementation.

They are not verified historical 2017 character statistics.

## Configuration Architecture

The human definition conforms to the shared CharacterDefinition interface.

The definition references existing GAME_CONFIG values where applicable.

The human definition is immutable and validated when its module is initialized.

Character configuration remains separate from individual mutable player state.

## Character Registry

The character registry provides:

- CHARACTER_DEFINITIONS
- hasCharacterDefinition
- getCharacterDefinition

The human definition is currently registered.

The zombie faction is recognized but does not yet have a registered character definition.

Invalid faction values are rejected.

Retrieving a supported but unregistered character definition produces an explicit error.

## Physical Characteristics

The current human movement speed corresponds to:

- 180 world pixels per second.
- 9 world pixels per simulation tick.
- 6 physics metres per second.

The current circular collision fixture has a radius of approximately 0.6667 physics metres.

Its calculated mass is approximately 2.7925 physics mass units.

## Immutability

The character definition and registry are frozen at runtime.

Individual player health and stamina can change without modifying shared character attributes.

## Gameplay Integration

Step 7.3 introduces configuration infrastructure only.

The existing player initialization and simulation movement systems continue to use their current configuration.

Character definition integration will occur during subsequent implementation steps.

The sprint capability property does not activate sprinting.

## Automated Testing

Twelve new tests verify:

- Human definition validity.
- Preservation of existing attributes.
- Compatibility with GAME_CONFIG.
- Configuration and registry immutability.
- Character definition retrieval.
- Registration availability.
- Invalid and unavailable faction handling.
- Independent mutable player attributes.
- Configuration serialization.
- Compatibility with existing human initialization.

The expected total unit test count is 309.

## Simulation Compatibility

- Simulation version: 6
- Tick rate: 20 Hz
- Network input size: 7 bytes
- Fortress player capacity: 32
- Existing environmental physics unchanged
- Existing hidden item coverage unchanged
- Existing player state schema unchanged

## Implementation Files

- src/players/human-definition.ts
- src/players/character-registry.ts
- tests/players/human-definition.test.mjs

## Limitations

Zombie character configuration is not yet implemented.

The character registry is temporarily partial.

Faction-specific movement, combat, stamina consumption, sprinting, infection and character transformation remain outstanding.

Historical character attributes require further verification.

## Next Step

Step 7.4 — Zombie Gameplay Configurations.