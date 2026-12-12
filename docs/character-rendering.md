# Human and Zombie Character Rendering

## Objective

Integrate recovered human, red zombie, green zombie and purple zombie artwork into synchronized multiplayer gameplay.

## Recovered Sprite Sources

| Character | Original file | Runtime file |
|---|---|---|
| Human | man.png | human.png |
| Red zombie | 1737913796039_red_zombie.png | red-zombie.png |
| Green zombie | 1737913774842_green_zombie.png | green-zombie.png |
| Purple zombie | 1737913754794_tonic_zombie.png | purple-zombie.png |

The purple zombie sprite was identified through visual inspection of the recovered asset collection.

The selected zombie sprites measure 54 by 43 pixels.

The human sprite measures 44 by 34 pixels.

## Runtime Storage

Character images are stored locally under:

`assets/sprites/characters/`

The original recovered files remain preserved under:

`references/braains-assets/assets/png/`

Recovered assets are excluded from public version control pending verification of redistribution permissions.

## Character Rendering Architecture

The synchronized characterType property determines the appropriate character sprite.

All four character sprites are preloaded before multiplayer connection.

The renderer reuses loaded images for all characters.

Missing images produce character-specific colored fallback rendering.

## Character Geometry

The initial rendered sprite width is 2.2 times the physical collision radius.

Original image aspect ratios are preserved.

Visual dimensions do not modify authoritative collision geometry.

Sprite orientation uses an initial quarter-turn correction, subject to in-game visual verification.

Player labels remain upright.

## Multiplayer Compatibility

The character renderer preserves:

- Local mouse aiming.
- Remote rotation interpolation.
- Camera tracking.
- Shared environmental depth sorting.
- Synchronized character identity.
- Existing physical body associations.

## Development Testing

The ENABLE_FACTION_TEST flag assigns alternating humans and zombie variants.

Spawn slots 0 through 5 provide humans, red zombies, green zombies and purple zombies.

The fixture must remain disabled during ordinary Fortress gameplay.

## Historical Gameplay Rules

Red zombies represent the initial human-to-zombie transformation.

Green zombies represent humans infected by existing zombies.

Purple zombies represent a special faster infected zombie variant.

Character appearance is separate from faction membership.

A future authoritative infection transition can update characterType without rebuilding the client renderer.

## Automated Testing

Twelve additional character rendering tests verify sprite registration, loading, aspect ratios, rotation, fallback rendering and character appearance transitions.

Expected total unit tests: 355.

Expected rendering unit tests: 63.

## Simulation Compatibility

- Simulation version: 8
- Tick rate: 20 Hz
- Network input size: 7 bytes
- Existing authoritative physics unchanged
- Existing environmental synchronization unchanged

## Limitations

The selected artwork's exact historical provenance remains subject to verification.

Initial sprite scale and rotation corrections require visual confirmation.

Faction-specific movement speeds and contact infection are not yet implemented.

The older player renderer is retained during migration.

## Next Step

Step 7.7 — Character-specific movement and faster purple zombies.