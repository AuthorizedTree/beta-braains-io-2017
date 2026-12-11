# Environmental Physics Architecture

## Objective

Extend the existing Beta Braains.io 2017 multiplayer simulation with precise environmental collisions, movable furniture, debris and physical object interactions.

The system will provide the foundation for discovering hidden items underneath movable environmental objects.

## Existing Physics Configuration

- Physics engine: Planck.js
- Simulation frequency: 20 Hz
- Physics scale: 30 pixels per metre
- World gravity: Zero
- Player collision radius: 20 pixels
- Player movement speed: 180 pixels per second
- Configured room capacity: 32 players
- Simulation version: 3
- Encoded player input size: 7 bytes

## Environmental Object Categories

### Static Structures

Permanent walls, fences and world boundaries that prevent player movement through their collision geometry.

### Static Environmental Objects

Individual immovable objects with object-specific collision geometry.

### Dynamic Environmental Objects

Movable debris, crates and furniture that respond to physical collisions and player pushing.

### Decorative Objects

Visual environmental objects without physical collision bodies.

### Sensors and Interaction Zones

Non-blocking areas used for detecting overlaps, transportation, item interactions and future gameplay triggers.

## Object Architecture

Environmental objects will be separated into reusable object definitions, map-specific object placements and authoritative runtime object states.

Object definitions describe graphics, collision geometry and physical properties.

Object placements describe initial map positions, rotations and stable identifiers.

Runtime states associate object instances with their authoritative physics bodies and additional gameplay properties.

## Physics Configuration

Individual physical objects may define:

- Collision shape
- Collision dimensions
- Density
- Friction
- Restitution
- Linear damping
- Angular damping
- Rotation restrictions

Final numerical values will be established after analyzing recovered map objects and historical gameplay references.

## Player Interaction

Players should be able to push eligible movable objects through physical contact.

Objects must collide with permanent structures, other movable objects and players.

Object movement and rotation must be processed by the authoritative simulation.

The system must support multiple players interacting with the same object.

## Deterministic Multiplayer Requirements

- Stable environmental object identifiers
- Consistent physics body creation order
- Consistent initial object placements
- Deterministic simulation processing
- Compatible rollback behavior
- Synchronized object transforms
- Independent client rendering

## Rendering Requirements

Static map graphics should remain cached wherever possible.

Movable object graphics must not remain permanently baked into static map backgrounds.

Movable objects must be rendered using synchronized physics transforms.

Players and environmental objects should eventually participate in shared depth sorting.

Historical tile transformations and object coordinate origins must be accounted for during map processing.

## Hidden Loot Foundation

The environmental object architecture must preserve original

## Static Collision Geometry Decision

The existing grid-based static collision system will be retained.

### Configuration

- Tile dimensions: 64 × 64 pixels
- Solid Fortress tile cells: 567
- Merged static collision rectangles: 172
- Player collision radius: 20 pixels

### Design Decisions

- Solid environmental tiles occupy their entire grid cell.
- Horizontally adjacent solid cells continue to use merged collision rectangles.
- Existing wall and fence classification rules remain unchanged.
- Pixel-perfect static collision geometry is not required.
- Dynamic environmental objects will use independent collision dimensions.
- Dynamic environmental objects will not be restricted to grid-aligned movement.
- Existing spawn point and transportation clearance checks remain active.

### Rationale

The current static collision system provides acceptable gameplay behavior, simplifies environmental physics and has already passed multiplayer regression testing.

Development will prioritize movable furniture, debris, object synchronization and hidden loot infrastructure rather than refining individual static tile collision shapes.