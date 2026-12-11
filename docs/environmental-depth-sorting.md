# Environmental Object Depth Sorting

## Objective

Implement shared vertical depth sorting for players and movable environmental objects.

## Rendering Architecture

Players and environmental objects are registered in a shared rendering queue during each rendering frame.

Every queue entry contains a stable identifier, physics body identifier, entity type, vertical world position and drawing operation.

Entities are drawn in ascending world Y order.

## Depth Sorting Rules

- Entities farther north are drawn first.
- Entities farther south are drawn later.
- Environmental objects are drawn before players at identical depth.
- Physics body identifiers resolve equal-depth ties within the same entity type.
- Stable entity identifiers provide the final tie breaker.
- Invalid depth coordinates and body identifiers are excluded.

## Coordinate Systems

Player physics coordinates are converted from metres to world pixels before sorting.

Environmental render-state coordinates are already expressed in world pixels.

Depth sorting uses entity center coordinates.

## Rendering Layers

1. Cached historical map.
2. Optional static collision overlay.
3. Shared depth-sorted players and movable environmental objects.
4. Environmental debug overlays.
5. Screen-space HUD.

## Compatibility

Existing historical sprites, environmental physics profiles, player aiming interpolation and static collision geometry remain unchanged.

The simulation version remains 5.

The network input protocol remains seven bytes.

Depth sorting is a client-side rendering operation and does not modify authoritative game state.

## Development Diagnostics

The environmentDebug query parameter exposes the current rendering order through canvas.dataset.depthDebug.

## Implementation Files

- `client/rendering/depth-sorting.ts`
- `client/template-main.ts`
- `tests/rendering/depth-sorting.test.mjs`

## Current Limitations

Center-based sorting is a provisional rendering policy.

Static map structures remain part of the cached map background.

Separate foreground map layers, custom depth anchors and independently rendered player labels may be introduced later if necessary.

Historical destination maps require further gameplay integration and visual verification.