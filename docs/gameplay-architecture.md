# Gameplay Architecture

## Fortress Lobby

Fortress serves as the central player spawn location.

Players use the Fortress lobby to select a destination through an interactive truck asset.

## Transportation System

The truck provides transportation from Fortress to the available gameplay maps.

The exact transportation conditions, player requirements and destination selection interface require historical verification.

## Gameplay Destinations

Recovered destination maps include:

- Two Houses (Old)
- Lab Escape
- Halloween
- Christmas Town

## Debris and Loot

Weapons of assorted rarity are randomly generated and hidden underneath environmental debris.

The debris system must support movable objects and the discovery of hidden equipment.

Loot generation must be synchronized across multiplayer clients.

## Weapon Generation

Weapons may have different rarity levels, statistics and modifiers.

The exact rarity probabilities and original weapon-generation algorithm remain unconfirmed.

## Player Inventory

Players require an inventory for storing and equipping discovered weapons.

Inventory persistence and equipment transfer rules require further historical verification.

## Development Principles

- Fortress is the primary lobby rather than a normal gameplay destination.
- Preserve the original map layouts.
- Separate map geometry from gameplay entities.
- Keep multiplayer gameplay state synchronized.
- Recreate historical mechanics before introducing new features.
- Document assumptions separately from confirmed mechanics.

## Historical Departure and Matchmaking System

The Fortress lobby includes a transportation area with a roadway, a black-and-yellow gate and a yellow-bordered paved area.

Players can select scheduled departures to destination maps.

The original departure interface displays the following columns:

- ID
- Location
- Volunteers
- Region
- Departing In

Multiple departures to the same destination can exist simultaneously.

Historical screenshots show sessions with capacities of 64 and 80 players.

The interface displays departure countdown values and a Departed status.

A separate on-screen countdown displays the message "Quest begins in 9".

## Planned Transportation Architecture

- Server-managed departure registry
- Unique departure identifiers
- Destination map selection
- Volunteer registration
- Session capacity limits
- Departure countdowns
- Region metadata
- Group transportation
- Separate gameplay session state

Exact countdown durations, departure requirements, cancellation rules and server-region behavior require further historical verification.

## Fortress Truck Transportation Area

The transportation area is located in the lower-left section of the Fortress map, near the western entrance and roadway.

The truck is not permanently present. It appears at certain times to provide transportation to destination maps.

The truck must therefore be implemented as a dynamic gameplay entity rather than a static map tile.

### Approximate Location

- Tile columns: 1–17
- Tile rows: 28–44
- World X: 64–1088 pixels
- World Y: 1792–2816 pixels

These coordinates describe an approximate search region derived from the annotated historical map reference. The exact truck stopping position remains unconfirmed.

### Future Implementation

- Truck arrival and departure states
- Truck interaction zone
- Destination departure selection
- Volunteer registration
- Departure countdown
- Group transportation
- Destination session management
## Player Movement and Mouse Aiming

Player movement and avatar orientation are independent systems.

### Movement

- W moves the player upward.
- A moves the player left.
- S moves the player downward.
- D moves the player right.
- Diagonal movement is normalized.

### Avatar Orientation

- The avatar always faces the mouse cursor.
- Moving the mouse rotates the avatar even while stationary.
- Keyboard movement must not determine the avatar's facing direction.
- Players can move backward or sideways while aiming independently.
- Aiming must account for the current camera position and zoom.
- The aiming direction must be synchronized across multiplayer clients.

### Future Weapon Integration

Equipped weapons, projectiles and melee attacks will use the synchronized aiming direction.

The current movement-based character orientation is temporary and will be replaced during Phase 5.