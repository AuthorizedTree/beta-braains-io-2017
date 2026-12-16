
# Combined Individual Ranged Weapon Verification

## Milestone

Step 7.14.10.15

## Configuration

- Weapon generation version: 7
- Simulation version: 50
- Tick rate: 20 Hz
- Input packet size: 8 bytes
- Registered ranged weapons: 7
- Eligible ranged modifiers: 13

## Combined regression coverage

- Individual ammunition conservation.
- Automatic firing and reload cycles.
- Independent multiplayer weapon instances.
- Individual projectile status effect propagation.
- Deterministic player processing order.
- Serialization and replay.
- Individual resource bonus consistency.
- Infection cleanup.
- Individual HUD consistency.

## Regression results

Record actual results after execution.

| Verification | Result |
| --- | --- |
| Combined ranged tests | Pending |
| TypeScript compilation | Pending |
| Complete unit tests | Pending |
| Environmental tests | Pending |
| Simulation hash comparison | Pending |
| Manual multiplayer verification | Pending |

## Future physics requirements

The following changes are intentionally deferred
from this regression milestone:

- Aim-locked held melee weapons.
- Human-to-human melee pushing.
- Reduced reliance on mass and density.
- Evaluation of Phaser Arcade Physics.
- Custom rotating melee collision geometry.
- Improved debris pushing and barricade behavior.

Future physics changes must preserve deterministic
multiplayer synchronization and rollback.

## Remaining randomized ranged work

Step 7.14.10.16:

Finalize randomized ranged weapon integration.
