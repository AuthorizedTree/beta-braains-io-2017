# Asset Inventory

## Maps

| Asset | Status |
|---|---|
| Two Houses JSON | Recovered; structurally valid |
| Lab Escape JSON | Recovered; structurally valid |
| Halloween JSON | Recovered; invalid debris tile IDs |
| Fortress V1 JSON | Recovered; multiple tilesets |
| Fortress V2 JSON | Recovered; structurally valid |
| Christmas Town JSON | Recovered; excess tile entries |

## Tilesheets

| Asset | Status |
|---|---|
| Two Houses | Recovered and validated |
| Lab Escape | Recovered and validated |
| Halloween | Recovered and validated |
| Christmas Town | Recovered and validated |
| Fortress V1 primary tilesheet | Provisional replacement |
| Fortress V1 1x8 | Downloaded |
| Fortress V1 2x3 | Downloaded |
| Fortress V1 3x4 | Downloaded |
| Fortress V1 1x3 | Downloaded |
| Fortress V2 primary tilesheet | Missing |

## Shared Tilesheet Discovery

The recovered Halloween and Christmas Town tilesheets are identical.

Both tilesheets contain 1404 tiles arranged in 27 columns and 52 rows, with 64x64 pixel tiles.

The same specifications are declared by the original Fortress V1 primary tileset.

A copy of the shared tilesheet is being used provisionally for Fortress V1. Matching dimensions and tile counts do not establish historical visual compatibility.

## Known Map Issues

### Halloween

17 debris objects reference tile IDs outside the declared tileset range.

The original object definitions must be preserved while the corresponding graphics are investigated.

### Christmas Town

Four tile layers each contain 385 excess entries.

All excess entries are zeros. The original map remains unmodified until the map conversion phase.

### Fortress V1

The primary tilesheet is a provisional replacement and requires visual verification.

The four supplemental tilesets have been downloaded.

### Fortress V2

The original 2560x4928 tilesheet is missing.

Its tile ID mapping differs from the other recovered maps.

## Player Sprites

- [ ] Original human sprite
- [ ] Original zombie sprite
- [ ] Player accessories
- [ ] Player animations

## Weapon Sprites

- [ ] Firearm sprites
- [ ] Melee weapon sprites
- [ ] Projectile sprites
- [ ] Weapon inventory icons

## Environmental Assets

- [ ] Movable furniture
- [ ] Crates
- [ ] Barricades
- [ ] Doors
- [ ] Environmental hazards

## User Interface

- [ ] Inventory slots
- [ ] Weapon statistics tooltips
- [ ] Item rarity labels
- [ ] Round countdown
- [ ] Shop interface
- [ ] Scoreboard
- [ ] Stamina indicator

## Audio

- [ ] Weapon sounds
- [ ] Reload sounds
- [ ] Zombie sounds
- [ ] Infection sounds
- [ ] Round notification sounds
- [ ] Item pickup sounds

## Asset Permissions

Permissions for redistributing original third-party assets have not yet been established.

Recovered assets must remain local until their permitted uses are confirmed.