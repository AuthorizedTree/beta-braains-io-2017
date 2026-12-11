# Environmental Physics Debugging

## Objective

Provide read-only diagnostic tools for inspecting environmental physical bodies during development.

## Diagnostic Measurements

- Stable environmental object identifiers
- Physics body identifiers
- Original and current positions
- Displacement
- Linear velocity and speed
- Rotation and angular velocity
- Physical body mass
- Awake and sleeping status
- Configured material properties
- Loot eligibility

## Measurement Units

Positions and displacement are expressed in world pixels.

Linear velocity is expressed in pixels per second.

Rotation is expressed in degrees.

Angular velocity is expressed in degrees per second.

Unavailable physical inspection methods return null.

## Debug Rendering

The detailed physics overlay displays original object placements, displacement lines, velocity vectors and physical activity indicators.

The existing environmental collision renderer remains available independently.

## Multiplayer Diagnostics

Detailed measurements are exported only when the development synchronization fixture is enabled.

The environmentDebug and physicsDebug query parameters enable client-side inspection.

Diagnostic records are available through canvas.dataset.physicsDebug.

## Standalone Physics Laboratory

The laboratory supports detailed inspection of all six environmental physics profiles.

The laboratory continues to display hidden item coverage and exposed candidate locations.

## Simulation Compatibility

- Simulation version: 6
- Tick rate: 20 Hz
- Network input size: 7 bytes
- Authoritative game state unchanged
- Physical collision geometry unchanged
- Hidden item coverage rules unchanged

## Implementation Files

- src/environment/object-physics-diagnostics.ts
- client/rendering/environment-physics-overlay.ts
- client/template-main.ts
- scripts/lib/pushing-lab.mjs
- scripts/lib/pushing-lab.html
- tests/environment/object-physics-diagnostics.test.mjs
- sim.ts

## Limitations

Material properties reported by the diagnostics module represent the registered configuration.

Physical measurements depend on the inspection methods exposed by the physics adapter.

Debug render samples are not a substitute for authoritative multiplayer determinism tests.

The development synchronization fixture must remain disabled during normal Fortress gameplay.