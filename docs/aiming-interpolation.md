# Remote Player Aiming Interpolation

## Objective

Improve the visual smoothness of remote player avatar rotation while preserving immediate local mouse aiming.

## Architecture

The authoritative simulation stores aiming directions as unsigned 16-bit integers.

The local client decodes its current mouse aiming direction and renders it immediately.

Remote clients decode synchronized aiming directions and apply frame-rate-independent exponential angular smoothing.

## Configuration

- Simulation frequency: 20 Hz
- Aiming resolution: 65,536 directions
- Default smoothing response: 35
- Maximum rendering delta: 0.1 seconds
- Angular interpolation: Shortest signed angular path

## Implementation

- `client/rendering/angle-interpolation.ts`
- `client/template-main.ts`
- `tests/rendering/angle-interpolation.test.mjs`

## Player Lifecycle

Newly connected remote players initialize their displayed orientation using their synchronized aiming direction.

Disconnected and inactive players are removed from the visual orientation cache.

## Authoritative Gameplay

Visual smoothing must not modify authoritative player state, physics calculations, weapon firing directions or projectile trajectories.

Future remote weapon graphics may use the same smoothed visual orientation as the avatar.

## Testing

Automated tests cover angle normalization, rotation boundary handling, frame-rate independence, convergence, overshooting and invalid input handling.

Manual multiplayer testing verifies the visual quality of remote character rotation.

The smoothing response is provisional and can be adjusted to better match the original Beta Braains.io gameplay.