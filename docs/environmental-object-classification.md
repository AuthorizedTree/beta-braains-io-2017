# Environmental Object Classification

## Objective

Classify recovered historical environmental objects according to available evidence before introducing authoritative physics bodies.

## Historical Map Inspection Results

Six unique historical maps and four processed maps were inspected.

| Map | Debris Placements | Unresolved GIDs by Instance |
|---|---:|---:|
| Fortress V1 | 0 | 0 |
| Fortress V2 | 0 | 0 |
| Two Houses | 44 | 0 |
| Lab Escape | 0 | 0 |
| Halloween | 59 | 17 |
| Christmas Town | 0 | 0 |

There are 103 unique historical debris placements across the recovered maps.

Original and processed copies must not be counted separately.

## Two Houses

All 44 recovered debris objects explicitly use the historical dynamic class.

The objects reference 15 distinct GIDs.

GID 129 occurs 22 times.

One historical object, ID 120, is explicitly named box.

The processed Two Houses map references an available local tilesheet.

The historical placements preserve fractional coordinates, individual dimensions and arbitrary rotations.

Two Houses will be the primary historical reference for movable object development.

## Halloween

Halloween contains 59 historical debris objects without explicit dynamic class metadata.

42 objects have resolvable GIDs.

17 objects reference GIDs outside the declared tilesheet range.

Halloween objects require additional historical and visual investigation.

Missing graphics must not be replaced arbitrarily.

## Classification Categories

- Static structure
- Static object
- Dynamic object
- Decorative
- Sensor
- Unclassified

## Classification Readiness

### Ready for Configuration

The object has explicit dynamic classification, valid dimensions, a resolvable GID and an available local image reference.

### Review Required

The object requires additional historical, graphical or physical behavior investigation.

### Blocked

Essential graphical references or object metadata are unresolved or invalid.

## Stable Identifiers

Individual object placements use map-specific identifiers.

Example: `two-houses:120`

Future reusable object definitions use map-specific graphical identifiers.

Example: `two-houses-129`

## Implementation

- `src/environment/object-classification.ts`
- `scripts/classify-map-objects.mjs`
- `tests/environment/object-classification.test.mjs`

## Development Commands

`npm run inspect:objects`

`npm run classify:objects`

`npm run test:environment`

## Generated Report

`.moddio/environment-classification.json`

Generated reports containing historical map data must remain excluded from version control.

## Limitations

Historical object classes provide evidence of intended physical behavior but do not establish the original physics parameters.

Graphic dimensions do not necessarily equal collision dimensions.

Object names, mass properties, collision geometry, damping and rotation restrictions require further investigation.

No new physics bodies are created during the classification stage.

Existing Fortress static collision rules remain unchanged.