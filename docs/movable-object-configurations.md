# Movable Environmental Object Configurations

## Objective

Establish reusable movable environmental object definitions and reconstruct their original historical placements.

## Historical Reference

The Two Houses map contains 44 explicitly dynamic historical object placements referencing 15 distinct global tile IDs.

Two Houses is the primary reference for the initial movable environmental object system.

## Tileset Configuration

- Image: `assets/tilesets/two-houses.png`
- Image dimensions: 1728 × 1280 pixels
- Columns: 27
- Rows: 20
- Source tile dimensions: 64 × 64 pixels
- Tile count: 540
- First GID: 1
- Margin: 0
- Spacing: 0

## Object Definitions

Definitions contain reusable sprite coordinates, collision geometry and physical properties.

Definition identifiers combine the map identifier and historical GID.

Example: `two-houses-129`

GID 129 has historical box metadata. Other object names remain provisional until graphical inspection.

## Object Placements

Placements preserve historical object identifiers, original coordinates, individual dimensions and rotations.

Instance identifiers combine the map identifier and historical object ID.

Example: `two-houses:120`

Historical tile object origins are converted from bottom-left alignment to rotated center coordinates.

Coordinates and dimensions remain in world pixels until physics body initialization.

## Provisional Physics Configuration

- Collision shape: Rectangle
- Collision width scale: 1.0
- Collision height scale: 1.0
- Density: 1.0
- Friction: 0.3
- Restitution: 0.0
- Linear damping: 6.0
- Angular damping: 8.0
- Fixed rotation: False

These values are provisional engineering defaults, not recovered historical physics settings.

## Static Collision Policy

Existing full-grid wall and fence collision geometry remains unchanged.

Dynamic environmental objects will use independent physical shapes and are not restricted to grid-aligned movement.

## Implementation Files

- `src/environment/object-definition.ts`
- `src/environment/object-registry.ts`
- `src/environment/object-placement.ts`
- `scripts/prepare-environment-objects.mjs`
- `scripts/preview-environment-objects.mjs`
- `tests/environment/object-configuration.test.mjs`

## Development Commands

`npm run prepare:environment`

`npm run preview:environment`

`npm run test:environment`

## Generated Artifacts

- `.moddio/two-houses-movable-objects.json`
- `.moddio/environment-object-catalog.html`

Generated artifacts remain excluded from version control.

## Current Limitations

Physical parameters require gameplay testing.

Graphical identification is incomplete.

The current preparation pipeline supports the recovered Two Houses tileset and debris layer configuration.

Unexpected tile transformations, nonzero layer offsets and unsupported object alignments require additional implementation.

Halloween objects remain excluded from the active movable object registry.

No authoritative dynamic physics bodies have been created yet.

No permanent movable debris placements have been added to Fortress.

Loot generation remains disabled until the appropriate later development phase.