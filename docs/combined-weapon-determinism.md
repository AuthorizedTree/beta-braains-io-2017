
# Combined Weapon Multiplayer Determinism

## Milestone

Step 7.14.13

## Purpose

Verify interactions between individual melee
and ranged weapon systems before establishing
the final weapon integration checkpoint.

## Shared weapon allocation

Melee and ranged equipment use a common
authoritative weapon instance allocator.

Individual instance identifiers must remain
unique across both weapon categories.

Repeated equipment synchronization must not
regenerate existing instances or replenish
consumed ammunition.

## Shared player resources

Individual melee and ranged weapons can
provide speed and stamina bonuses.

Simultaneous ambiguous equipment must not
produce stacked resource bonuses.

Ineligible players receive no weapon bonuses.

## Shared status effects

Both melee and ranged weapons support stun
and slow effects.

Each effect type has a shared authoritative
window independent of its originating weapon.

Active effects cannot stack or refresh.

Recovery immunity cannot be bypassed by
switching weapon categories or attackers.

Current recovery configuration:

- Melee stun: 0.5 seconds.
- Melee slow: 0.5 seconds.
- Ranged stun: 2 seconds.
- Ranged slow: 1 second.

Stun takes priority over slow when resolving
voluntary movement restrictions.

## Deterministic event order

1. Physics simulation.
2. Infection processing.
3. Melee contact collection.
4. Melee stun processing.
5. Melee slow processing.
6. Ranged status effect processing.
7. Tick advancement.

Melee receives processing priority when
both weapon categories successfully apply
the same effect on the same simulation tick.

This remains a provisional implementation
decision rather than confirmed historical behavior.

## Interfaces

Individual melee and ranged HUDs display
information derived from authoritative
individual weapon instances.

The weapon inspection panel supports both
weapon categories.

## Regression verification

The combined regression suite covers:

- Shared instance allocation.
- Equipment synchronization stability.
- Independent weapon resource bonuses.
- Cross-category status effect recovery.
- Same-tick effect processing priority.
- Combined movement restrictions.
- Shared effect maintenance.
- Infection cleanup.
- Disconnect cleanup.
- Inspection and HUD consistency.
- Serialization and deterministic replay.
- Player insertion order independence.

## Results

| Verification | Actual result |
| --- | --- |
| Combined regression tests | Pending |
| TypeScript compilation | Pending |
| Complete unit tests | Pending |
| Environmental tests | Pending |
| Melee simulation hash mismatches | Pending |
| Ranged simulation hash mismatches | Pending |

## Verification limitations

Combined weapon tests use controlled contact
and projectile impact events.

Full simulation verification is performed
under separate melee and ranged development
configurations.

Mixed-category network gameplay must receive
additional verification when permanent
per-player equipment selection is available.

## Future physics refinement

The existing physics engine remains unchanged.

Deferred requirements include:

- Aim-locked melee weapon rotation.
- Human-to-human melee pushing.
- Predictable debris pushing.
- Reduced reliance on density and mass.
- Evaluation of Phaser Arcade Physics.
- Custom rotating collision geometry.
- Deterministic physics rollback.

## Next milestone

Step 7.14.14:

Final weapon integration checkpoint.
