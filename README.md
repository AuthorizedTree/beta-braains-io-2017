## Current Development Status

Development version: v0.5.0

Phase 5 — Advanced Player Controls

The project currently contains a functional multiplayer Fortress lobby with historical map rendering, deterministic physics, player-following cameras, independent keyboard movement and mouse-controlled avatar orientation.

### Implemented Features

- Multiplayer player spawning and disconnection
- Fortress map restoration
- Static environmental collisions
- Historical-style human avatar rendering
- Independent keyboard movement
- Independent mouse-controlled aiming
- Smooth remote player rotation
- Synchronized mouse button inputs
- Input focus-loss protection
- Automated multiplayer verification

### Local Development

Install dependencies:

`npm install`

Prepare the required historical assets locally.

Start development:

`npm run dev`

### Testing

Run standard verification:

`npm run verify`

Run extended verification:

`npm run verify:extended`

Run multiplayer input testing while the development server is active:

`npm run test:multiplayer-input`

### Verified Testing Milestone

- 145 passing unit tests
- 10 passing multiplayer browser checks
- Zero TypeScript errors
- Zero deterministic simulation mismatches

### Upcoming Development

Phase 6 — Precise Physics and Movable Debris

The next development phase will improve environmental collision geometry and introduce movable furniture and debris as the foundation for hidden loot mechanics.

### Historical Assets

Recovered historical game assets and generated files may be excluded from the repository.

A fresh repository checkout requires the appropriate local assets before game preparation and development commands can succeed.