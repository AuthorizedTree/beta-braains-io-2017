# Contact-Based Human-to-Zombie Infection

## Objective

Implement instant human-to-zombie infection through valid physical player contact.

## Infection Rules

- A single valid zombie-to-human physical contact causes infection.
- Infection does not require health depletion or an attack button.
- Every active zombie variant can infect humans.
- Human-to-human and zombie-to-zombie contacts do not cause infection.
- Each human can be infected only once until their character state is reset.
- Normal Fortress gameplay prohibits infection.

## Infection Outcomes

| Character type | Probability |
|---|---:|
| Green zombie | 95% |
| Purple zombie | 5% |
| Red zombie | 0% |

The red zombie represents an initial zombie transformation rather than ordinary contact infection.

The purple zombie is a rare, faster infection outcome.

These probabilities are configurable development values rather than verified historical statistics.

## Configuration

The PURPLE_ZOMBIE_INFECTION_CHANCE constant controls the probability of becoming purple.

Its default value is 0.05.

## Deterministic Selection

Infection rolls are generated deterministically using the map identifier, simulation tick and infected player identifier.

Math.random and wall-clock time are not used.

Duplicate contacts cannot reroll an infection outcome.

Future match management should introduce a server-generated match seed.

## Authoritative Simulation

The simulation collects player contacts immediately after advancing physics.

Gameplay permissions determine whether infection is allowed.

Eligible infection targets are collected before any transformations occur.

Each target is processed in deterministic player-ID order.

Newly infected players can infect other humans on subsequent simulation ticks.

## Character Transformation

Infection changes faction and characterType without replacing the player or physical body.

Player identity, physical position, movement input, aiming and mouse press counters are preserved.

Legacy health and stamina fields are updated for compatibility but do not determine infection.

Character rendering automatically displays the appropriate recovered zombie sprite.

Character movement automatically uses the new character type.

## Development Testing

ENABLE_FACTION_TEST enables controlled human and zombie testing.

A temporary probability of 0 forces green infection.

A temporary probability of 1 forces purple infection.

The probability must be restored to 0.05 after testing.

## Automated Testing

Fourteen new tests verify infection probabilities, deterministic replay, physical contact, valid participants, duplicate prevention, chain infection and state preservation.

Expected total unit tests: 398.

## Simulation Configuration

- Simulation version: 10
- Tick rate: 20 Hz
- Input protocol size: 7 bytes
- Existing player state schema preserved
- Existing environmental physics preserved

## Future Integration

- Initial red zombie selection.
- Match infection and survival statistics.
- DNA rewards and progression.
- Additional zombie variants.
- Player skins.
- Held melee weapons and debris manipulation.
- Ranged weapon knockback.
- Automatic match completion.

## Limitations

The infection system currently evaluates touching physics contacts after each simulation step.

Transient contacts and interactions at future upgraded movement speeds require additional integration testing.

The provisional probability selection is deterministic but is not intended to provide unpredictable production randomness.

Full destination-map infection gameplay requires the transportation and round-management systems.

## Next Step

Step 7.10 — Zombie Variant Selection and Transformation Refinement.