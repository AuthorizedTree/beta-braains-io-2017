# Authoritative Environmental Object State

## Objective

Extend the authoritative game state to support independent runtime environmental objects without introducing dynamic physics bodies prematurely.

## Architecture

Environmental objects are separated into three components:

- EnvironmentalObjectDefinition
- EnvironmentalObjectPlacement
- EnvironmentalObjectState

Definitions contain reusable graphical and physical configuration.

Placements preserve historical map positions, dimensions and rotations.

Runtime states associate individual object instances with their authoritative simulation data and future physics bodies.

## Runtime State

Each environmental object stores:

- Stable instance identifier
- Definition identifier
- Historical object identifier
- Map identifier
- Historical tile GID
- Physics body identifier
- Original center coordinates
- Original rotation
- Graphical dimensions
- Collision dimensions

Physics body identifiers remain null until dynamic body initialization.

Current physical positions and rotations will eventually be obtained from the associated physics bodies.

## Deterministic Initialization

Environmental placements are processed in ascending historical object ID order.

Duplicate identifiers and objects belonging to another map are rejected.

Each environment receives independent runtime object states.

Historical placement data remains unchanged.

## Map Initialization

Fortress V1 initializes with an empty environmental collection.

Two Houses contains 44 historical dynamic placements referencing 15 reusable object definitions.

Historical Two Houses objects are not permanently inserted into Fortress.

## Simulation Configuration

- Simulation version: 4
- Simulation frequency: 20 Hz
- Player input size: 7 bytes
- Static collision geometry: Full grid cells
- Existing Fortress collision rectangles: 172

## Implementation Files

- `src/environment/object-state.ts`
- `src/game/game-state.ts`
- `sim.ts`
- `tests/environment/object-state.test.mjs`
- `scripts/validate-environment-state.mjs`

## Development Commands

`npm run prepare:environment`

`npm run validate:environment`

`npm run test:environment`

`npm run test:unit`

`npm run test:simulation`

## Current Limitations

Dynamic physics bodies have not yet been created.

Environmental object rendering has not yet been implemented.

Physical properties remain provisional.

Destination-map simulation support is not yet implemented.

Hidden loot and item pickup remain outside the current development stage.

## Next Step

Create dynamic Planck.js physics bodies and associate each runtime environmental object with its physics body identifier.