# Player-to-Object Pushing

## Objective

Reproduce the original Beta Braains.io contact-based environmental object pushing mechanic.

## Physical Interaction

Players and movable environmental objects use dynamic Planck.js physics bodies.

Player movement applies velocity to the player body. The physics contact solver transfers momentum between colliding bodies.

Objects are not manually repositioned when a player approaches them.

Centered contact should primarily translate objects. Off-center contact can also produce rotation.

Movable objects can collide with other movable objects and permanent static structures.

## Player Configuration

- Movement speed: 180 pixels per second
- Collision radius: 20 pixels
- Fixture density: 2
- Fixture friction: 0.2
- Fixed rotation: True
- Physics scale: 30 pixels per metre
- Simulation frequency: 20 Hz

## Environmental Object Configuration

The existing provisional object physics parameters remain unchanged.

Objects use rectangular collision fixtures and support independent movement and rotation.

## Standalone Physics Laboratory

The laboratory provides an isolated 900 × 600 pixel testing arena containing a player, movable crates and static collision boundaries.

It reuses the production object registry, placement converter, authoritative object state, dynamic body factory and movement decoder.

Laboratory placements are synthetic and do not modify historical maps.

The browser submits movement input to a local Node.js server, which advances the physics simulation.

The laboratory is a single-user development tool, not a multiplayer simulation.

## Development Commands

`npm run dev:physics-lab`

Laboratory URL: `http://127.0.0.1:8790/`

`node --test tests/environment/object-pushing.test.mjs`

`npm run test:environment`

## Automated Tests

Ten pushing tests cover stationary objects, centered pushing, off-center rotation, damping, wall containment, object-to-object contact, multiple players, opposite-direction pushing and repeatable physical behavior.

## Implementation Files

- `scripts/lib/pushing-lab.mjs`
- `scripts/lib/pushing-lab.html`
- `scripts/run-pushing-lab.mjs`
- `tests/environment/object-pushing.test.mjs`

## Historical Map Policy

Fortress remains the default multiplayer lobby.

Permanent Fortress collisions retain their existing grid-based geometry.

No synthetic laboratory crates are permanently added to Fortress.

The 44 historical Two Houses placements remain unchanged.

## Current Limitations

Physical mass, friction and damping require further gameplay tuning.

Player velocity is reapplied each simulation tick, which may influence effective pushing strength.

The laboratory uses temporary debug graphics and does not reproduce Modd.io multiplayer rollback.

Actual destination-map integration, synchronized object rendering and hidden loot remain future development tasks.