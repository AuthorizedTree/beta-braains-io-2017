# Map Restoration Status

## Restoration Strategy

Original map files must never be modified.

All repairs and compatibility conversions will be performed on separate copies under `maps/processed/`.

## Restoration Priority

| Priority | Map | Reason |
|---:|---|---|
| 1 | Two Houses (Old) | Valid map and available tilesheet |
| 2 | Lab Escape | Valid map and available tilesheet |
| 3 | Fortress V1 | Older map with available supplemental assets |
| 4 | Christmas Town | Recoverable tile layer inconsistencies |
| 5 | Halloween | Requires investigation of missing debris graphics |
| 6 | Fortress V2 | Original tilesheet is missing |

## Restoration Requirements

- [ ] Preserve original JSON files
- [ ] Define a unified TypeScript map model
- [ ] Support multiple tilesets
- [ ] Support nonuniform tileset tile dimensions
- [ ] Preserve tile transformation flags
- [ ] Resolve local tilesheet paths
- [ ] Convert original map files
- [ ] Repair Christmas Town layer lengths
- [ ] Investigate Halloween debris tile IDs
- [ ] Verify Fortress V1 tilesheet compatibility
- [ ] Implement map registry
- [ ] Implement tilemap rendering
- [ ] Implement map boundaries
- [ ] Implement wall collisions
- [ ] Implement dynamic debris objects
- [ ] Verify multiplayer compatibility

## Initial Playable Map

Two Houses (Old) will serve as the first map used for gameplay development.

Other maps will be integrated after the map loading and rendering foundation has been established.