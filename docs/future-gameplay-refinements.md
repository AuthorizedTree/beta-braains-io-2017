# Future Gameplay Refinements

## Inventory weapon inspection

The inventory system must allow players to hover over individual weapons to inspect their statistics.

Weapon tooltips should display:

- Weapon name and rarity.
- Effective weapon statistics.
- Individual randomized modifiers.
- Positive and negative adjustments.
- Correct percentage and flat measurement units.
- Current ammunition and ammunition capacity for ranged weapons.
- Effective melee height and weapon length.
- Speed and stamina bonuses.
- Eligible stun and slow chances.

Tooltips must consume the existing authoritative weapon instances and effective statistics calculator.

Weapon statistics must remain consistent when weapons are equipped, unequipped, dropped, or transferred between players.

The visual appearance should be based on recovered Beta Braains.io 2017 footage.

## Physics system refinement

A dedicated development phase should refine the existing Planck physics implementation.

Areas to review include:

- Player movement and collision response.
- Player sliding along walls.
- Melee weapon rotation and longitudinal stretching.
- Physical melee contact with debris.
- Sideways and rotational debris movement.
- Environmental object mass, friction, density, and damping.
- Object stacking and collision stability.
- Projectile interaction with walls and environmental objects.
- Collision filtering.
- Deterministic multiplayer synchronization and rollback.

## Map collision refinement

Collision geometry should be reviewed and refined for:

- Fortress.
- Two Houses.
- Lab Escape.
- Halloween.
- Christmas Town.

Physical collision boundaries should accurately correspond to visible map geometry.

Walls, doors, narrow passages, buildings, gates, and map boundaries must be individually validated.

A development collision visualization mode should support identifying inaccurate or missing collision fixtures.

Map-specific collision regression tests should be introduced.

These refinements must preserve the recovered historical map layouts and established gameplay behavior.

## Future weapon status effect refinements

- Display separate chance and duration statistics in
  individual weapon tooltips.
- Integrate eligible ranged weapon status effects.
- Recover historically accurate stun and slow visuals.
- Refine status effect balancing using historical evidence.
- Verify status effects during destination survival matches.
- Implement deterministic fractional firing cadence
  to reproduce historical firing rates more accurately
  without increasing the global simulation tick rate.
- Investigate the historical relationship between
  randomized bullet force and physical debris impulse.

## Ranged status effect balancing

Review ranged stun and slow recovery cooldowns
during multiplayer gameplay balancing.

Current provisional recovery durations:

- Ranged stun: 2 seconds.
- Ranged slow: 1 second.

Evaluate automatic weapons, Shotgun pellet
probabilities, multiple simultaneous attackers,
and combined stun and slow effects.

Preserve deterministic effect processing and
prevent indefinite status effect locking.

## Future arcade-style physics overhaul

Evaluate replacing or substantially refining
the current Planck-based physics implementation.

Reference:
https://phaser.io/oss/docs/phaser/concepts/physics/arcade

### Desired melee behavior

- Held melee weapons remain locked to mouse aim.
- Eliminate unwanted angular resistance and lag.
- Reduce dependency on weapon mass and density.
- Allow melee weapons to push debris sideways.
- Allow melee weapons to physically push humans.
- Preserve melee pushing against zombies.
- Preserve individual weapon height modifiers.
- Prevent wall penetration and collision tunneling.
- Preserve deterministic multiplayer rollback.

### Candidate implementations

1. Refined Planck physics with aim-controlled
   melee collision geometry.
2. Custom deterministic arcade-style physics.
3. Phaser Arcade Physics with custom rotating
   melee collision detection.

Phaser Arcade Physics does not provide rotating
rectangular collision bodies by default.

Evaluate all approaches before committing to
a complete physics engine replacement.