# Environmental Collision System

## Overview

Fortress uses deterministic Planck.js physics for environmental collisions.

Collision geometry is generated from selected tile IDs in the recovered Fortress V1 walls and trees layers.

## Initial Collision Geometry

- Solid tile cells: 567
- Merged collision rectangles: 172
- Physics scale: 30 pixels per metre
- Static environmental body
- Validated multiplayer spawn slots: 32

## Generation

Run `npm run generate:collisions` to regenerate collision geometry.

The generated TypeScript file is located at `src/world/generated/fortress-collisions.ts`.

Run the generation command after preparing the processed maps and before compilation or local development on a fresh checkout.

## Debugging

Append `?collisions=1` to the normal gameplay URL to display collision rectangles.

## Current Limitations

Collision classifications are provisional and based on visual inspection.

Full-tile collision rectangles may be larger than the visible artwork.

The western transportation gate remains temporarily open.

Furniture, rocks, water, movable debris, gates and the transportation truck require additional collision classifications or dedicated physics bodies.

## Future Improvements

- Precise wall collision shapes
- Thin fence collision geometry
- Individual object collision shapes
- Dynamic gate behavior
- Dynamic furniture physics
- Truck collision and transportation
- Destination map collision generation