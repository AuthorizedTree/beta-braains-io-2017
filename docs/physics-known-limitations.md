# Physics Known Limitations and Deferred Features

## 1. Physics engine

Planck.js remains the current authoritative physics engine.

A future evaluation may compare Planck.js against Phaser Arcade Physics or another suitable physics architecture.

No physics engine migration has been approved.

Any future migration must preserve multiplayer determinism, physical interaction behavior and rollback compatibility.

## 2. Melee physics refinement

Future refinement may include:

- Stronger attachment of held melee weapons to mouse aiming.
- More predictable physical pushing.
- Reduced dependence on undesirable density and mass interactions.
- Improved collision behavior near walls.
- Further calibration against recovered historical gameplay.

The current physical melee implementation remains the regression baseline.

## 3. Permanent inventory

The future inventory system will provide a 6 × 6 grid containing 36 storage slots.

Inventory storage is separate from five simultaneously equipped item slots.

A player may therefore occupy up to 41 item slots across inventory and equipment.

Items stored exclusively in inventory do not grant equipped passive bonuses.

## 4. Permanent equipment

The permanent equipment system must allow applicable passive player statistics from all five equipped items to contribute simultaneously.

The following policies remain to be finalized:

- Modifier stacking formulas.
- Combined statistic limits.
- Duplicate equipment restrictions.
- Active weapon selection.
- Weapon switching behavior.
- Ammunition ownership and persistence.

## 5. Zombie equipment policy

Zombies cannot actively use equipped weapons or items.

However, applicable passive player-stat modifiers from their equipped items must remain effective after transformation.

The future equipment system must distinguish active item-use permission from passive statistic eligibility.

The current human-only development weapon bonus implementation is temporary and does not represent the final equipment policy.

## 6. Item inspection

The future inventory interface must display individual weapon statistics when hovering over an item.

Inspection information should include:

- Weapon identity and rarity.
- Individual generated modifiers.
- Effective physical and combat statistics.
- Stun and slow chances.
- Stun and slow durations when applicable.

Absent status effects should not appear as generated modifier entries.

## 7. Player HUD

A future bottom-right HUD should display the player's effective movement speed.

The historical display scale and presentation require further verification.

## 8. Fortress transportation

Fortress V2 contains the recovered transportation area and preliminary interaction coordinates.

The following remain deferred:

- Truck registration.
- Destination selection.
- Volunteer tracking.
- Departure countdowns.
- Quest preparation.
- Map transitions.
- Return transportation.

## 9. Destination matches

Future destination matches must support appropriate environmental debris, loot exposure, infection and combat permissions.

Fortress remains protected and contains no default movable debris or hidden loot.

## 10. Zombie variety

Additional zombie types or visual variants may be introduced later.

Recovered original sprite artwork and transparency should be preserved when creating variants.

Visual skins must remain distinguishable from gameplay-affecting character types.

## 11. Historical balancing

Current weapon and physics configurations establish a functional recreation baseline.

Unverified historical statistics and physical parameters may require additional calibration using recovered gameplay footage and other historical evidence.

Future changes must preserve deterministic regression coverage.