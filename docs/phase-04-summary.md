# Phase 4 — Core Multiplayer Game Engine

## Objective

Transform the restored Fortress map into a functional multiplayer environment using the Modd.io SDK.

## Implemented Systems

### Multiplayer Simulation

- Authoritative deterministic game state
- Player connection and disconnection
- Player physics body creation and removal
- 32 deterministic player spawn slots
- Normalized directional movement
- Multiplayer synchronization
- Client-side prediction
- Simulation rollback

### World Rendering

- Historical Fortress map rendering
- Runtime map loading
- Cached Canvas map rendering
- Player-following camera
- Camera boundary clamping
- Configurable camera zoom
- World-to-screen and screen-to-world coordinate conversion

### Physics

- Planck.js integration
- Circular player collision bodies
- Outer world boundaries
- Static environmental collision generation
- 567 classified solid tile cells
- 172 merged collision rectangles
- Spawn clearance validation
- Developer collision overlay

### Character Rendering

- Historical-style human avatar sprite
- Centralized asset registry
- Cached image loading
- Asset preloading
- Sprite-based character rendering
- Temporary player labels
- Client-side character orientation

### Automated Testing

- Map processing and repair tests
- Tile transformation tests
- World metadata tests
- Game timing tests
- Player state tests
- Spawn allocation tests
- Camera tests
- Collision geometry tests
- Character orientation tests
- Fortress regression tests
- Automated multiplayer browser scenarios

## Technical Configuration

- Modd.io SDK: 0.13.4
- Physics engine: Planck.js
- Language: TypeScript
- Rendering: Canvas 2D
- Simulation frequency: 20 Hz
- Configured maximum players: 32
- World dimensions: 3200 × 3200 pixels
- Physics scale: 30 pixels per metre

## Known Limitations

- Avatar rotation temporarily follows keyboard movement.
- Independent mouse-controlled aiming is not yet implemented.
- Player names are temporary.
- Environmental collisions use provisional tile-based rectangles.
- Furniture, rocks and movable debris require dedicated physics bodies.
- Truck transportation and matchmaking are not implemented.
- Weapons, inventory and loot generation are not implemented.
- Persistent player accounts are not implemented.
- Halloween contains unresolved debris graphics.
- Fortress V2 is missing its original tilesheet.
- Historical asset redistribution permissions remain unconfirmed.

## Next Phase

Phase 5 will implement independent player movement and mouse-controlled aiming.

The avatar must always face the mouse cursor regardless of keyboard movement direction.

Aiming direction must be synchronized between multiplayer clients and serve as the foundation for future weapon mechanics.