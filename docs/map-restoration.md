# Map Restoration Status

## Restoration Strategy

Original map files must never be modified.

All repairs and compatibility conversions are performed on separate copies under `maps/processed/`.

Browser-accessible runtime map assets are generated under `assets/maps/`.

## Map Status

| Map | Role | Status |
|---|---|---|
| Fortress V1 | Lobby | Converted and visually inspected; provisional tilesheet |
| Two Houses (Old) | Destination | Converted |
| Lab Escape | Destination | Converted |
| Christmas Town | Destination | Repaired and converted |
| Halloween | Destination | 17 unresolved debris objects |
| Fortress V2 | Archive | Missing original tilesheet |

## Restoration Requirements

- [x] Preserve original JSON files
- [x] Define TypeScript map interfaces
- [x] Support multiple tilesets
- [x] Support nonuniform tileset tile dimensions
- [x] Preserve tile transformation flags
- [x] Resolve local tilesheet paths
- [x] Convert supported original map files
- [x] Repair Christmas Town layer lengths
- [x] Investigate Halloween debris tile IDs
- [x] Perform preliminary Fortress V1 visual inspection
- [x] Implement map registry
- [x] Implement runtime map loading
- [x] Implement initial tilemap rendering
- [ ] Verify all destination maps against historical references
- [ ] Fully resolve Halloween debris graphics
- [ ] Recover Fortress V2 tilesheet
- [ ] Implement physical map boundaries
- [ ] Implement wall collisions
- [ ] Implement dynamic debris objects
- [ ] Verify multiplayer map integration

## Fortress World Metadata

Fortress V1 is the primary multiplayer lobby.

World dimensions: 3200 × 3200 pixels.

Tile dimensions: 64 × 64 pixels.

Initial development spawn positions:

- (1568, 1952)
- (1632, 1952)
- (1568, 2016)
- (1632, 2016)

The provisional truck stopping position is (689, 2207), based on the annotated browser map preview.

The initial truck interaction radius is 96 world pixels.

Spawn positions and interaction radius are development defaults rather than historically confirmed values.

## Gameplay Architecture

Players initially spawn in Fortress.

A dynamic truck transportation system provides access to scheduled gameplay destinations.

Players select departures through a matchmaking interface and join volunteer queues.

Destination maps contain debris underneath which randomly generated weapons of assorted rarity may be discovered.

## Next Development Phase

Integrate the restored map foundation with the authoritative multiplayer simulation, including player spawning, map boundaries, camera movement and collision geometry.