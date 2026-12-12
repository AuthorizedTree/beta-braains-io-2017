# Zombie Character Configuration

## Objective

Establish the default zombie character definition and complete the human and zombie character registry.

## Zombie Attributes

| Property | Value |
|---|---|
| Faction | zombie |
| Maximum health | 150 |
| Maximum stamina | 0 |
| Movement speed | 190 pixels per second |
| Collision radius | 20 pixels |
| Physical fixture density | 2 |
| Sprint capability | false |

These are provisional development values and are not verified historical 2017 zombie statistics.

## Configuration Architecture

The zombie definition conforms to the shared CharacterDefinition interface.

The definition is immutable and validated during module initialization.

Both human and zombie configurations are available through the centralized character registry.

The registry requires a definition for every supported faction.

## Physical Compatibility

Human and zombie collision radii and fixture densities remain identical during initial development.

This simplifies future character transformation and preserves existing physical body assumptions.

Faction-specific environmental interaction behavior will be evaluated in Step 7.15.

## Character Variants

Recovered assets include zombie.png, zombie_king.png and several additional zombie appearances.

Special zombie characters may eventually be represented as variants of the existing zombie faction.

No additional faction is introduced during Step 7.4.

## Gameplay Integration

Step 7.4 establishes configuration infrastructure only.

Zombie registration does not activate zombie gameplay in Fortress.

The existing player initialization, movement and rendering systems remain unchanged.

Authoritative faction initialization will be implemented during Step 7.5.

## Automated Testing

Twelve new tests cover zombie configuration validity, immutability, registry completeness, resource capabilities, physical compatibility and serialization.

Three existing human configuration tests are updated to reflect the completed registry.

The expected total unit test count is 321.

## Simulation Compatibility

- Simulation version: 6
- Tick rate: 20 Hz
- Network input size: 7 bytes
- Existing authoritative player state unchanged
- Existing environmental physics unchanged
- Existing Fortress gameplay unchanged

## Implementation Files

- src/players/zombie-definition.ts
- src/players/character-registry.ts
- tests/players/zombie-definition.test.mjs
- tests/players/human-definition.test.mjs

## Next Step

Step 7.5 — Authoritative Player State Expansion.