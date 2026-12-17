## Development Status

The Beta Braains.io 2017 restoration project currently includes the foundational multiplayer simulation, historical map restoration, environmental physics, weapon systems and deterministic regression infrastructure.

### Implemented Systems

- Historical map processing and runtime loading.
- Fortress V2 default multiplayer lobby.
- Fortress V1 historical compatibility.
- Player movement and mouse aiming.
- Human and zombie character systems.
- Infection and character transformation.
- Static collision geometry.
- Movable environmental physics.
- Physical barricade interactions.
- Melee and ranged weapon systems.
- Weapon rarity and modifier generation.
- Ammunition and reloading.
- Stun, slow, knockback and recoil.
- Hidden loot exposure and re-covering.
- Multiplayer synchronization and rollback verification infrastructure.

### Current Milestone

Milestone 7.15 — Environmental Physics, Barricades and Multiplayer Regression.

### Architecture Documentation

- [Physics System Integration](docs/physics-system-integration.md)
- [Fortress V2 Integration](docs/fortress-v2-integration.md)
- [Physics Known Limitations](docs/physics-known-limitations.md)
- [Final Physics Regression Report](reports/physics/7.15.14-final-regression.md)

### Local Development

```powershell
npm install
npm run dev
```

### Verification

```powershell
npm run prepare:game
npm run typecheck
npm run test:unit
npm run test:simulation
```

Fortress is a protected lobby with combat, infection, movable debris and hidden loot disabled by default.

Development fixtures may be explicitly enabled for physics and multiplayer testing.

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

### Historical Assets

Recovered historical game assets and generated files may be excluded from the repository.

A fresh repository checkout requires the appropriate local assets before game preparation and development commands can succeed.