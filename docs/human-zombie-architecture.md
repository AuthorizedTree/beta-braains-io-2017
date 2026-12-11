# Phase 7 — Human and Zombie Gameplay Architecture

## Objective

Establish the gameplay architecture required to support human and zombie characters in the recreation of the historical 2017 Beta Braains.io experience.

The implementation builds upon the existing deterministic multiplayer simulation, player movement, environmental physics and synchronized rendering systems.

## Historical Gameplay Structure

Fortress serves as the initial safe lobby.

Players will eventually use the transportation system to enter destination maps.

Human-versus-zombie survival gameplay will occur within permitted destination-map sessions rather than ordinary Fortress gameplay.

Transportation, round management and actual randomized weapon generation will be implemented in subsequent phases.

## Player Factions

The gameplay architecture supports two initial factions:

- Human
- Zombie

Both factions reuse a common player state and physical body architecture.

Faction identity is separate from player lifecycle status.

An active zombie remains a living gameplay entity capable of movement and interactions.

## Character Definitions

Character definitions will contain shared configuration data, including maximum health, maximum stamina, movement speed, collision dimensions and physical properties.

Mutable player state will contain current health, current stamina, faction identity, body associations, input state and lifecycle information.

Exact historical character attributes remain subject to additional historical verification.

## Gameplay Permissions

Gameplay permissions will be centrally controlled.

Ordinary Fortress gameplay must not permit combat or infection.

Destination gameplay permissions will depend on the active session and round state.

Controlled development environments may enable otherwise unavailable gameplay systems for testing purposes.

## Authoritative Gameplay

Damage, infection, movement restrictions and lifecycle transitions must be resolved by deterministic simulation logic.

Clients submit input requests and render synchronized results.

Client-side rendering must not independently modify authoritative gameplay state.

## Proposed Simulation Sequence

1. Process synchronized player input.
2. Resolve gameplay permissions.
3. Update movement and stamina.
4. Apply physical movement.
5. Advance the physics world.
6. Resolve gameplay interactions.
7. Process lifecycle transitions.
8. Update hidden item coverage.
9. Advance the simulation tick.

The precise interaction order will be refined as individual gameplay systems are implemented.

## Character Transformation

Human-to-zombie transformation must preserve multiplayer player identity and connection.

The transformation system should preserve valid physical positioning, aiming and camera tracking.

Faction configuration, appearance, resource values and physics fixtures may be updated as required.

The historical infection trigger and exact transformation rules remain to be established.

## Determinism Requirements

Gameplay timers and cooldowns must use simulation ticks.

Player processing and interaction resolution must follow stable ordering rules.

Random decisions must use controlled deterministic randomness.

Authoritative gameplay state must remain serializable and compatible with simulation rollback.

Wall-clock timers and uncontrolled randomness must not influence deterministic gameplay decisions.

## Network Input Compatibility

The existing seven-byte player input protocol remains unchanged during Step 7.1.

Existing movement, aiming, mouse press counters and button flags will be reused where suitable.

Future gameplay behavior will interpret these inputs according to faction and gameplay permissions.

## Environmental Compatibility

Phase 7 must preserve the existing environmental object definitions, physical body associations, synchronized transforms, hidden item coverage and shared depth-sorting architecture.

Human and zombie environmental interaction differences will be implemented only after their gameplay requirements are established.

## Phase 6 Regression Baseline

- Total unit tests: 285
- Environmental unit tests: 116
- Rendering unit tests: 51
- Multiplayer input checks: 10
- Multiplayer environmental checks: 10
- Historical movable objects: 44
- Historical hidden item locations: 44
- Environmental physics profiles: 6
- Fortress static collision rectangles: 172
- Synchronization mismatches: 0

## Current Simulation Configuration

- Simulation version: 6
- Simulation frequency: 20 Hz
- Network input size: 7 bytes
- Physics scale: 30 pixels per metre
- Fortress player capacity: 32

## Phase 7 Development Milestones

- 7.1 Human and zombie gameplay architecture
- 7.2 Player faction and character type definitions
- 7.3 Human gameplay configurations
- 7.4 Zombie gameplay configurations
- 7.5 Authoritative player state expansion
- 7.6 Human and zombie character rendering
- 7.7 Faction-specific movement characteristics
- 7.8 Health management
- 7.9 Stamina management
- 7.10 Sprinting and stamina regeneration
- 7.11 Authoritative damage infrastructure
- 7.12 Zombie melee interactions
- 7.13 Human-to-zombie infection
- 7.14 Character transformation
- 7.15 Environmental interaction differences
- 7.16 Player death and lifecycle management
- 7.17 Human and zombie debugging tools
- 7.18 Comprehensive gameplay tests
- 7.19 Multiplayer faction synchronization
- 7.20 Performance and regression testing
- 7.21 Phase 7 completion

## Historical Uncertainties

Exact historical character movement speeds, zombie health, stamina behavior, attack range, attack cooldowns, infection conditions and transformation behavior remain unverified.

New gameplay configurations must be identified as provisional until historical evidence supports their values.

## Step 7.1 Scope

Step 7.1 establishes architectural requirements and development organization.

No production gameplay behavior, authoritative state schema, physics configurations or network input formats are modified during this step.