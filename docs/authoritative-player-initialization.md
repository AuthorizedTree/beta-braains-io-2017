# Authoritative Faction-Aware Player Initialization

## Objective

Integrate the human and zombie character registry into authoritative multiplayer player initialization.

## Character Attributes

| Property | Human | Zombie |
|---|---:|---:|
| Starting health | 100 | 150 |
| Starting stamina | 100 | 0 |
| Configured movement speed | 180 | 190 |
| Collision radius | 20 | 20 |
| Fixture density | 2 | 2 |
| Sprint capability | true | false |

The character attributes remain provisional development values.

## Player State Initialization

The createFactionPlayerState function retrieves registered character definitions and initializes the corresponding player resources.

The existing createPlayerState function remains available for compatibility.

The serialized player state structure remains unchanged.

An active zombie has alive set to true.

## Development Faction Fixture

The ENABLE_FACTION_TEST flag enables deterministic faction assignment during development.

Even-numbered spawn slots initialize humans.

Odd-numbered spawn slots initialize zombies.

Ordinary gameplay initializes every player as human.

The fixture must remain disabled during normal Fortress gameplay and public deployment.

## Physical Initialization

Player collision radius and fixture density are retrieved from the registered character definition.

Existing friction, restitution, spawn positions and physical body settings remain unchanged.

## Prediction Fingerprint

The player prediction fingerprint now includes faction, health, stamina and alive status in addition to the existing movement and input information.

## Multiplayer Diagnostics

The development input diagnostics expose:

- Player body identifier
- Spawn slot
- Faction
- Current health
- Current stamina
- Alive status

The development HUD displays the local player's faction.

## Automated Testing

Twelve additional tests verify faction-aware initialization, serialized state compatibility, deterministic faction assignment and existing input compatibility.

The expected total unit test count is 333.

## Simulation Compatibility

- Simulation version: 7
- Tick rate: 20 Hz
- Network input size: 7 bytes
- Fortress player capacity: 32
- Existing environmental physics preserved

## Current Limitations

Faction-specific sprites will be implemented in Step 7.6.

Both factions currently use the existing effective movement speed of 180 pixels per second.

Faction-specific movement will be implemented in Step 7.7.

Damage, melee combat, infection, transformation and sprinting are not yet active.

The development fixture is not the final destination-match faction selection system.