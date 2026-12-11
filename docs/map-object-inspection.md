# Historical Map Object Inspection

## Objective

Analyze recovered Beta Braains.io 2017 map objects and debris placements before implementing environmental physics.

## Source Directories

- `maps/original/`
- `maps/processed/`

Original map documents must remain unchanged.

Processed maps may contain repaired layer data and updated tileset references.

## Inspection Command

`npm run inspect:objects`

Implementation:

`scripts/inspect-map-objects.mjs`

## Generated Report

`.moddio/map-object-inspection.json`

The report contains map dimensions, layer information, tilesets, object placements, decoded global tile IDs, transformation flags, image reference availability and unresolved object graphics.

## Object Inspection

Each object is inspected for:

- Historical object identifier
- Object layer
- Object name and class
- Object kind
- Original coordinates
- Width and height
- Rotation
- Visibility
- Tile GID
- Tileset reference
- Transformation flags
- Custom properties

## Coordinate Handling

Historical Tiled coordinates are preserved without conversion.

Physics body centers must be calculated later using object alignment, dimensions, rotation and applicable layer offsets.

## Classification

Objects in debris, furniture and prop layers are treated as potential environmental object candidates.

Candidate status does not establish that an object was movable in the original game.

Final environmental object classifications require further analysis.

## Asset Handling

Missing tileset images and unresolved GIDs must remain identifiable.

Historical graphics must not be replaced arbitrarily.

Generated reports containing recovered historical map data should remain excluded from version control.

## Inspection Limitations

Remote image references are not downloaded or verified.

External XML tilesets are not parsed.

Encoded tile layer data is reported but not decoded.

Image availability checks do not establish image authenticity, dimensions or visual correctness.

The report does not determine final collision shapes, object masses or gameplay behavior.

## Next Step

Use the inspection report and available historical graphics to establish environmental object classifications and reusable object definitions.