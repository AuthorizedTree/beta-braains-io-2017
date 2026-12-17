# Fortress V2 Integration

## 1. Overview

Fortress V2 replaces Fortress V1 as the default lobby of the Beta Braains.io 2017 restoration project.

The recovered historical map and tilesheet are preserved while generated collision geometry and multiplayer spawn locations provide the foundation for future transportation and quest systems.

## 2. Map configuration

| Property | Fortress V1 | Fortress V2 |
|---|---|---|
| Map ID | fortress-v1 | fortress-v2 |
| World width | 3200 | 3200 |
| World height | 3200 | 3200 |
| Tile size | 64 | 64 |
| Map dimensions | 50 × 50 | 50 × 50 |
| Solid collision tiles | 567 | 626 |
| Merged collision rectangles | 172 | 61 |
| Multiplayer spawn slots | 32 | 32 |
| Default movable debris | 0 | 0 |
| Default hidden loot | 0 | 0 |
| Default lobby | No | Yes |

## 3. Recovered Fortress V2 assets

Original map:

`maps/original/Fortess_mapver2.json`

Recovered original tilesheet:

`maps/original/fortress_Tilesheet_fixed.png`

Runtime tilesheet:

`assets/tilesets/fortress-v2/tilesheet.png`

Processed map:

`maps/processed/fortress-v2.json`

The recovered tilesheet uses 40 columns and 77 rows of 64-pixel tiles, producing an image measuring 2560 × 4928 pixels.

## 4. Map layers

The recovered Fortress V2 map contains four tile layers:

- floor
- walls
- floor2
- trees

Historical artwork is preserved. The presence of environmental artwork does not automatically create movable physics objects.

## 5. Static collision geometry

Fortress V2 uses full-tile static collision coverage for selected wall, fence and gate tiles.

Each classified solid tile occupies a 64 × 64 pixel collision area.

Adjacent solid tiles are merged into larger rectangles without altering the total collision area.

| Property | Value |
|---|---|
| Solid tiles | 626 |
| Merged rectangles | 61 |
| Collision area | 2,564,096 square pixels |

The current classification is a reconstructed collision configuration and is not represented as a recovered original historical hitbox definition.

## 6. Player spawn layout

Fortress V2 provides 32 generated multiplayer spawn positions.

The proposed spawn region consists of eight columns and four rows with 64-pixel spacing.

- First spawn: (1376, 1696)
- Last spawn: (1824, 1888)

Spawn positions are validated for static collision clearance and player body separation.

## 7. Transportation layout

The current transportation reference coordinates are:

- Truck artwork center: (576, 2208)
- Player interaction point: (800, 2208)
- Provisional interaction radius: 96 pixels

These coordinates establish the spatial foundation for Phase 8.

Truck scheduling, departure, destination selection and transportation UI behavior remain pending.

## 8. Environmental policy

Fortress V2 is a protected lobby.

Default movable debris is disabled.

Crates and furniture appearing in the historical map remain part of the recovered artwork. They do not automatically become movable physics entities or hidden loot sources.

The same default environmental policy applies to Fortress V1.

## 9. Development synchronization fixtures

Separate development fixtures preserve compatibility with both Fortress versions.

| Property | Fortress V1 | Fortress V2 |
|---|---|---|
| Instance ID | fortress-v1:900001 | fortress-v2:900001 |
| X | 1568 | 1760 |
| Y | 1760 | 2080 |
| Sprite dimensions | 64 × 64 | 64 × 64 |
| Collision dimensions | 54 × 54 | 54 × 54 |
| Hidden loot eligible | No | No |

These fixtures exist exclusively during explicit development testing.

## 10. Layout selection

The active Fortress map is selected through the game configuration and shared spatial layout selector.

The client renderer, authoritative simulation, collision visualization and spawn allocation must use geometry belonging to the same selected map.

Original Fortress V1 regression tests retain their historical map references.

## 11. Generation commands

```powershell
npm run convert:maps
npm run prepare:maps
npm run generate:collisions
npm run generate:collisions:v2
npm run refine:collisions:v2
npm run prepare:game
```

## 12. Verification

Fortress V2 verification includes:

- Historical map and tilesheet preservation.
- Static collision generation.
- Multiplayer spawn clearance.
- Protected lobby permissions.
- Empty default environmental state.
- Development fixture compatibility.
- Multiplayer movement and input synchronization.
- Environmental synchronization.
- Deterministic simulation rollback.

Actual verification results are maintained separately in `docs/fortress-v2-verification.md`.

## 13. Future development

Fortress V2 will serve as the central lobby for transportation, quest selection, shopping, trading and arcade systems.

Historical placement, visual presentation and transportation behavior may receive additional refinement during their respective implementation phases.