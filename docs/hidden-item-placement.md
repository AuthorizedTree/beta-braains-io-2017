# Hidden Item Placement Infrastructure

## Objective

Establish the infrastructure required to reproduce the historical Beta Braains.io mechanic of discovering weapons and other items underneath movable environmental debris.

## Architecture

Hidden item slots are independent authoritative game-state records associated with eligible environmental object definitions.

Each slot stores a stable identifier, map identifier, source object identifier, fixed world coordinates, clearance radius and current coverage status.

The original object center determines the candidate item location.

Moving the environmental object does not move the associated loot location.

## Eligibility

Only environmental definitions marked lootEligible can generate candidate locations.

Each eligible historical placement generates one candidate location.

Candidate locations do not guarantee actual item generation.

The temporary Fortress synchronization fixture is not loot-eligible.

## Coverage Detection

Coverage is calculated using the current authoritative environmental object transforms.

Circular item clearance is tested against rotated rectangular collision fixtures.

Any environmental object on the same map can obstruct a candidate location.

Moving an object away can expose a location. Moving debris back over that location can cover it again.

The initial clearance radius is eight world pixels.

## Simulation Integration

Coverage is recalculated after each authoritative physics tick when hidden item slots exist.

- Simulation version: 6
- Tick rate: 20 Hz
- Player input size: 7 bytes
- Static collision geometry unchanged
- Environmental physics profiles unchanged

The ordinary Fortress lobby initializes with an empty hidden item collection.

## Physics Laboratory

The standalone laboratory renders golden markers for exposed candidate locations.

Covered locations remain invisible.

Laboratory diagnostics display fixed loot coordinates and coverage status.

The markers are development graphics and cannot be collected.

## Development Commands

`npm run validate:hidden-items`

`npm run test:environment`

`npm run test:simulation`

`npm run dev:physics-lab`

## Generated Report

`.moddio/two-houses-hidden-item-slots.json`

## Implementation Files

- `src/loot/hidden-item-slots.ts`
- `src/game/game-state.ts`
- `sim.ts`
- `scripts/validate-hidden-item-slots.mjs`
- `scripts/lib/pushing-lab.mjs`
- `scripts/lib/pushing-lab.html`
- `tests/environment/hidden-item-slots.test.mjs`

## Current Limitations

The geometric exposure rules and clearance radius are provisional rather than verified historical settings.

Actual weapon generation, random item selection, rarity distributions, item pickup and inventory integration have not yet been implemented.

Full multiplayer verification of populated hidden item states remains outstanding.

Hidden item state is not included in the gameplay render output, but this does not establish secrecy from multiplayer clients. Future item generation must consider the SDK's state replication model.

Static map coverage is not included in the current dynamic debris coverage checks.

Destination-map integration and validation remain future tasks.