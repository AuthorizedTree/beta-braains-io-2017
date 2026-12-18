# Player Death and Lifecycle Management

## 1. Overview

Milestone 7.16 introduces deterministic player lifecycle
management for the multiplayer simulation.

The lifecycle system separates:

- Living human players.
- Living zombie players.
- Dead players.
- Disconnected players.
- Future respawn initialization.

Authoritative state transitions are controlled by the
simulation rather than the browser renderer.

## 2. Player Lifecycle States

Supported lifecycle classifications:

- alive-human
- alive-zombie
- dead

Lifecycle classifications are derived from the authoritative
player's alive property and faction.

Disconnected players are removed from the active player
registry rather than represented as another lifecycle state.

## 3. Deterministic Death Transitions

A death transition changes a living player into a dead player.

The transition:

- Sets alive to false.
- Sets health to zero.
- Clears movement input.
- Clears held attack button states.
- Preserves the player identity.
- Preserves the assigned physics body.
- Preserves the assigned spawn slot.
- Preserves the faction and character type.

Repeated death requests must not create additional death
transitions for an already dead player.

## 4. Death History

Death events are stored in the authoritative GameState.

Each death event records:

- Simulation tick.
- Player identifier.
- Physics body identifier.
- Player faction.
- Player character type.

Death history is retained after player disconnection.

Events preserve authoritative recording order.

The system does not use wall-clock timestamps or
nondeterministic random values to record deaths.

## 5. Dead Player Input Restrictions

Dead players cannot participate in ordinary gameplay.

The authoritative simulation rejects movement, aiming
updates, weapon actions and reload requests from dead
players.

Client input may continue to be transmitted, but it must
not restore dead-player gameplay participation.

## 6. Physics Body Lifecycle

Living players use active physics bodies.

Dead players retain allocated but disabled physics bodies
until disconnection or a future authorized respawn.

Disabled player bodies must not obstruct living players or
participate in ordinary physical contact detection.

The simulation synchronizes body activation with the
authoritative alive property.

Restoring an earlier living state must permit the
corresponding physics body to become active again.

Disconnection destroys the player's allocated physics body.

## 7. Melee Equipment Cleanup

Dead players must not retain active development melee
equipment or held melee collision fixtures.

The simulation removes dead-player melee equipment and
prevents automatic development equipment allocation from
re-equipping dead players.

Dead players cannot generate melee weapon poses or
participate in melee combat.

## 8. Ranged Equipment Cleanup

Dead-player ranged cleanup includes:

- Equipped development ranged weapon state.
- Ammunition state.
- Firing cooldown state.
- Consumed mouse press state.
- Reload request state.

Dead players cannot fire, reload or receive replacement
development ranged equipment.

Previously emitted projectiles remain separate from the
player's equipment cleanup.

Their ordinary projectile lifecycle is not intentionally
terminated solely because their owner dies or disconnects.

## 9. Temporary Combat Effects

Dead players must not retain active temporary combat
effects.

Cleanup includes:

- Weapon knockback.
- Shooter recoil.
- Melee stun.
- Melee slow.
- Associated player-specific effect records.

Future combat effects must respect player lifecycle
eligibility.

## 10. Infection and Death Separation

Infection is not an ordinary death transition.

A living human who becomes infected changes faction and
character type without automatically entering the dead state.

Dead players cannot cause or receive ordinary infection
contact interactions.

Faction conversion and death history remain separate
authoritative systems.

## 11. Rendering

Only living players with available physical transforms
are eligible for ordinary character rendering.

Dead-player rendering restrictions include:

- Character sprites.
- Player labels.
- Held melee weapons.
- Held ranged weapons.
- Associated character status indicators.

Dead player records remain available for synchronization
and applicable camera behavior.

Rendering does not modify authoritative lifecycle state.

## 12. Respawn Foundations

The respawn foundation provides eligibility checking and
player state initialization.

Respawn preparation requires explicit permission and a
valid dead-player state.

Preparation includes:

- Character selection.
- Spawn slot selection input.
- Character health initialization.
- Character stamina initialization.
- Input sequence baseline initialization.

Automatic respawning is not implemented.

Future respawn integration must coordinate spawn
allocation, physical placement, body activation,
equipment rules and input sequence consumption.

## 13. Disconnection

Player disconnection is separate from death.

Disconnection cleanup includes:

- Destroying the player's physics body.
- Removing allocated weapon state.
- Removing transient combat effects.
- Removing ammunition and reload state.
- Removing the authoritative player record.
- Releasing the assigned spawn slot.

Recorded death history is preserved.

Previously released projectiles are not intentionally
removed solely because their owner disconnects.

## 14. Development Death Fixture

The controlled death fixture is governed by:

ENABLE_LIFECYCLE_DEATH_TEST

When explicitly enabled during development gameplay,
a new secondary mouse press triggers controlled self-death.

This fixture exists exclusively for regression testing.

It must remain disabled during ordinary gameplay.

## 15. Multiplayer Verification

The multiplayer lifecycle browser test verifies:

1. Independent multiplayer connections.
2. Living-player initialization.
3. Synchronized death transitions.
4. Dead-player physical and combat cleanup.
5. Visibility eligibility.
6. Dead-player input rejection.
7. Late-joining synchronization.
8. Disconnection and body destruction.
9. Released spawn slot reuse.
10. Uncaught browser error detection.

The test supports ranged and melee development
equipment configurations.

Background multiplayer clients may occupy or release
spawn slots during testing.

Replacement clients are connected until the original
dead player's released spawn slot can be reused.

## 16. Deterministic Rollback

Lifecycle state must produce identical results when an
earlier checkpoint is restored and the same transitions
are replayed.

Verification requirements include:

- Identical death event recording.
- Identical player state.
- Identical body activation.
- No duplicate death events.
- Identical lifecycle fingerprints.
- Consistent restoration of living states.

State-transition unit tests use mock physics bodies.

Actual multiplayer engine rollback coverage must be
verified separately.

## 17. Fortress Lobby

Fortress V2 remains the default lobby.

Ordinary safe-lobby gameplay must not enable development
combat or controlled death fixtures.

The lobby does not contain movable environmental debris
by default.

Static collision geometry remains based on the
64-by-64 tile collision configuration.

## 18. Deferred Features

The following systems are outside the scope of
milestone 7.16:

- Automatic respawn execution.
- Match elimination rules.
- Spectator controls.
- Death animations.
- Respawn timers.
- Permanent inventory management.
- Equipment dropping.
- Item recovery.
- Round-dependent death permissions.
- Final combat damage balancing.

Future implementation must preserve deterministic
multiplayer state and rollback compatibility.

## 19. Future Equipment Architecture

The planned permanent inventory architecture includes:

- 36 inventory storage slots arranged in a 6-by-6 grid.
- 5 separate simultaneous equipment slots.
- Passive player-stat bonuses from equipped items.
- Separate active weapon usage permissions.

Zombies must not actively use weapons but may retain
applicable passive bonuses from equipped items.

Development equipment cleanup introduced in this
milestone must be reviewed when permanent inventory
and equipment retention rules are implemented.