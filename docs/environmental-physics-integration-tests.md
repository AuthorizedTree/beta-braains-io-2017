# Environmental Physics Integration Tests

## Objective

Verify environmental physics, hidden item coverage and diagnostic behavior under complex and sustained physical interactions.

## Test Environment

The integration tests reuse the existing standalone Planck.js physics laboratory.

- World dimensions: 900 by 600 pixels
- Physics scale: 30 pixels per metre
- Simulation tick rate: 20 Hz
- Player movement speed: 180 pixels per second
- Standard environmental object dimensions: 64 by 64 pixels

No production physics configurations are modified.

## Test Scenarios

1. Sustained cooperative player pushing.
2. Sustained opposing player forces.
3. Momentum transfer through three environmental objects.
4. Continuous pushing against a static wall.
5. Collision stability at all four world boundaries.
6. Maximum configured player movement speed.
7. Rotational stability during repeated interactions.
8. Physical settling after player input stops.
9. A 1,200-tick mixed-profile stress simulation.
10. Hidden item coverage during physical collision chains.
11. Historical placement and physical body identity preservation.
12. Repeatable physical simulation input sequences.

## Collision Verification

Rotated rectangular collision fixtures are converted into axis-aligned bounds for world-boundary inspection.

A provisional five-pixel tolerance accommodates minor collision solver penetration.

The tolerance does not modify actual physical collision geometry.

## Stress Simulation

The long-running stress scenario simulates six environmental physics profiles and two player bodies for 1,200 ticks, equivalent to 60 simulated seconds.

Physical transforms, diagnostic measurements and hidden item collections are checked throughout the simulation.

## Hidden Item Verification

Candidate loot locations remain stationary when debris moves.

Different environmental objects can temporarily obstruct another object's original loot location.

Coverage changes must not modify the original loot coordinates.

## State Integrity

Historical placement records, object definition identifiers and physical body associations remain stable.

Previously returned snapshots remain independent of subsequent simulation updates.

## Deterministic Replay

Independent laboratory worlds receive identical initial conditions and movement sequences.

Complete physical and hidden item diagnostic traces are compared.

This verifies local repeatability and does not replace authoritative multiplayer rollback testing.

## Implementation

`tests/environment/object-physics-integration.test.mjs`

## Development Commands

`node --test tests/environment/object-physics-integration.test.mjs`

`npm run test:environment`

`npm run test:unit`

`npm run typecheck`

`npm run test:simulation`

## Compatibility

- Simulation version: 6
- Network input size: 7 bytes
- No additional dependencies
- No changes to historical map assets
- No changes to environmental physics profiles
- No changes to hidden item placement rules

## Limitations

The new regression thresholds are provisional and require successful local verification.

The laboratory stress scenarios do not reproduce all possible multiplayer interactions.

Cross-client environmental synchronization will be tested separately in Step 6.16.

Performance benchmarking will be performed in Step 6.17.