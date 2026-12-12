# Character Transformation and Infection History

## Objective

Provide reusable human-to-zombie transformation infrastructure and deterministic infection attribution.

## Transformation Types

- Red zombie: initial outbreak transformation.
- Green zombie: ordinary contact infection.
- Purple zombie: rare contact infection.

Contact infection produces green zombies with a probability of 95% and purple zombies with a probability of 5%.

## Character Transformation

The transformHumanToZombie function transforms an active human without replacing their physical body.

The function preserves player identity, movement, aiming, physical body association and input counters.

Inactive humans and existing zombies cannot be transformed by this function.

Gameplay permissions must be validated by the calling gameplay system.

## Infection History

Authoritative game state includes an infectionHistory property.

The history records the total infection count and the most recent 64 successful infection events.

Each event contains the infecting zombie ID, infected human ID, resulting character type and simulation tick.

## Deterministic Replay

Infection history is part of authoritative simulation state.

Rollback restores the corresponding infection history along with player states.

Infection results are recorded once per resolved simulation batch.

The history is not a persistent DNA transaction ledger.

## Future DNA Integration

Infection attribution can support future match statistics and DNA rewards.

Persistent rewards must be validated and finalized by the server.

Client prediction and rollback must not directly award persistent currency.

## Development Diagnostics

Infection history is available through the contact debugging dataset.

Late-joining players receive the existing synchronized infection history.

## Simulation Configuration

- Simulation version: 11
- Tick rate: 20 Hz
- Input size: 7 bytes
- Purple zombie infection probability: 5%
- Maximum retained recent infection events: 64
- Expected total unit tests: 410

## Limitations

The initial red zombie selection system remains part of future round management.

Production infection randomness should incorporate an authoritative match seed.

Permanent infection statistics and DNA rewards are not yet implemented.

The history is bounded and intended for current development and diagnostics.

## Next Step

Step 7.11 — Authoritative Weapon Knockback Infrastructure.