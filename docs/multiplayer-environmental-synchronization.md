# Multiplayer Environmental Object Synchronization

## Objective

Verify that independently connected multiplayer clients observe consistent environmental object identities, positions, rotations and physical interactions.

## Test Architecture

The browser integration tests use Playwright and independent browser contexts connected to the same local Modd.io multiplayer room.

The existing Fortress synchronization fixture provides a controlled movable environmental object.

The tests use actual player keyboard movement and do not directly modify physical body positions.

## Test Fixture

- Map: fortress-v1
- Object identifier: fortress-v1:900001
- Definition: dev-fortress-crate-129
- Historical GID: 129
- Initial position: 1568, 1760
- Loot eligibility: false

The development fixture must remain disabled during ordinary Fortress gameplay.

## Diagnostic Interfaces

The test reads existing client-side diagnostic data from:

- canvas.dataset.environmentDebug
- canvas.dataset.inputDebug
- canvas.dataset.physicsDebug

## Synchronization Thresholds

- Settled position tolerance: 1 world pixel
- Settled angular tolerance: 1 degree
- Minimum pushing displacement: 25 world pixels
- Minimum measurable rotation: 3 degrees
- Maximum settled speed when available: 1 pixel per second

Angular comparisons account for equivalent orientations across the rotation boundary.

Multiple consecutive fresh render samples are required to verify stable convergence.

## Automated Test Scenarios

1. Independent multiplayer client connections.
2. Initial environmental transform synchronization.
3. Stable environmental object and body identities.
4. Physical object movement through player input.
5. Remote observation of environmental movement.
6. Remote observation of environmental rotation.
7. Settled transform convergence.
8. Late-joining player state synchronization.
9. Environmental persistence after player disconnection.
10. New client connection after disconnection and browser error verification.

## Development Commands

Enable the environment synchronization fixture before running:

`npm run dev`

In a separate terminal:

`npm run test:multiplayer-environment`

Restore the fixture to false after testing.

## Simulation Compatibility

- Simulation version: 6
- Tick rate: 20 Hz
- Network input size: 7 bytes
- Authoritative game state unchanged
- Historical environmental physics configurations unchanged
- Existing rendering and collision behavior preserved

## Implementation Files

- tests/browser/multiplayer-environment.test.mjs
- package.json

## Limitations

Browser render synchronization tests do not replace authoritative simulation determinism checks.

The fixture contains one movable object and no hidden item locations.

Populated destination-map synchronization remains subject to future verification.

A new client joining an existing room does not establish persistent player account or inventory reconnection.

The automated movement route and numerical thresholds require successful local verification.