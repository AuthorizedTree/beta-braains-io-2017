# Environmental Object Rendering

## Objective

Render recovered historical environmental sprites using synchronized authoritative physics transforms.

## Historical Graphics

The initial environmental renderer uses the recovered Two Houses tilesheet:

`assets/tilesets/two-houses.png`

The tilesheet contains 540 source tiles, including 15 registered dynamic environmental object graphics.

All source object tiles measure 64 by 64 pixels.

Individual graphical dimensions are determined by historical object placements.

## Rendering Architecture

Environmental objects are rendered using their synchronized world-pixel coordinates and orientation vectors.

The renderer resolves each object's definition and selects the appropriate source rectangle from the cached tilesheet.

Canvas translation and rotation align the sprite with the associated physical body.

Canvas state is saved and restored independently for every object.

## Asset Management

Environmental image paths are deduplicated.

The existing image loader caches tilesheet resources.

Images are preloaded before the multiplayer rendering loop begins.

Unavailable or invalid sprite assets use visible fallback graphics.

## Collision Diagnostics

The environmentDebug query parameter controls environmental collision outlines, body centers, rotation indicators and object identifiers.

Historical sprites remain visible when debugging is disabled.

Debug overlays do not replace the actual sprites.

## Cached Map Policy

Only explicitly identified runtime-managed historical object placements should be excluded from cached map graphics.

Historical map previews retain all original objects.

Destination maps without initialized dynamic bodies retain their existing graphics.

The original map files remain unchanged.

## Simulation Compatibility

- Simulation version: 5
- Tick rate: 20 Hz
- Input size: 7 bytes
- Physics scale: 30 pixels per metre
- Existing static collision geometry unchanged
- Existing environmental physics profiles unchanged

## Implementation Files

- `client/rendering/environment-renderer.ts`
- `client/rendering/environment-debug-renderer.ts`
- `client/maps/cached-object-policy.ts`
- `client/maps/map-renderer.ts`
- `client/template-main.ts`
- `tests/rendering/environment-renderer.test.mjs`

## Development Commands

`npm run test:rendering`

`npm run test:unit`

`npm run typecheck`

`npm run test:simulation`

`npm run dev`

## Current Limitations

Shared player and environmental object depth sorting has not yet been implemented.

The development synchronization crate must remain disabled during normal Fortress gameplay.

Full historical destination-map rendering and cached-object exclusion must be verified when those environments become playable.

Hidden loot and object interaction indicators remain future development tasks.