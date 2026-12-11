# Environmental Object Synchronization

## Objective

Expose authoritative environmental physics transforms through the existing Modd.io multiplayer rendering system.

## Architecture

EnvironmentalObjectState stores stable object identifiers, definition references, original placement information and physics body identifiers.

Current object positions and rotations are obtained directly from the associated Planck.js physics bodies.

The simulation exports plain environmental render objects containing stable identities, current pixel-space positions, orientation vectors and graphical and collision dimensions.

No duplicate mutable physical transforms are stored in GameState.

## Rotation Representation

Environmental rendering uses cosine and sine components of the physical rotation.

The client reconstructs the displayed angle using atan2.

This avoids incorrect direct angle interpolation across the positive and negative 180-degree boundary during ordinary frame-to-frame rotation.

## Simulation Configuration

- Simulation version: 5
- Tick rate: 20 Hz
- Player input size: 7 bytes
- Physics scale: 30 pixels per metre
- Existing player input protocol unchanged
- Existing static collision geometry unchanged

The existing prediction mode is retained.

## Development Synchronization Fixture

A temporary Fortress crate can be enabled through ENABLE_ENVIRONMENT_SYNC_TEST in sim.ts.

The fixture uses an isolated development definition and does not modify the historical object registry or map files.

Its initial center is (1568, 1760), with 64 by 64 pixel dimensions.

The development fixture must be disabled during normal gameplay and before publishing.

## Rendering Diagnostics

The local environmentDebug query parameter enables temporary environmental body rendering and exposes synchronized object snapshots through canvas.dataset.environmentDebug.

The temporary renderer uses collision rectangles and rotation indicators rather than final historical sprites.

## Verification

Automated tests cover render data generation, transform extraction, stable identifiers, deterministic ordering, orientation handling, serialization and development fixture initialization.

The populated Modd.io simulation must also be tested for deterministic synchronization.

Manual multiplayer checks compare environmental transforms after pushing, rotation, late joining and player disconnection.

## Current Limitations

Final environmental sprite rendering has not yet been implemented.

Depth sorting remains a future development task.

Shared object pushing responsiveness under different prediction modes requires further evaluation.

More extensive automated multiplayer browser testing will be introduced in Step 6.16.