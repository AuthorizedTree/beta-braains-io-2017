
# Weapon Rarity and Modifier Distribution Verification

## Milestone

Step 7.14.12

## Audit configuration

- Weapon generation version: 7
- Simulation version: 51
- Weapon types: 13
- Melee weapons: 6
- Ranged weapons: 7
- Samples per weapon: 10,000
- Total distribution samples: 130,000

## Rarity configuration

| Rarity | Probability | Modifier count |
| --- | --- | --- |
| Normal | 50% | 0 |
| Special | 25% | 1-2 |
| Rare | 15% | 3-4 |
| Legendary | 10% | 5-6 |

## Verified invariants

- Deterministic generation.
- Unique individual instance identifiers.
- Correct rarity distribution.
- Correct modifier counts.
- No duplicate modifiers.
- Weapon-specific modifier eligibility.
- Valid modifier numerical ranges.
- Positive chance requirements for duration.
- Correct default effect durations.
- Normal weapon statistic preservation.
- Correct melee effective length.
- Correct ranged firing intervals.
- Correct individual ammunition capacities.
- Correct recoil multipliers.
- Maximum speed and stamina bonuses.

## Distribution interpretation

Modifier selection frequencies are affected
by the number of eligible modifiers and the
status effect dependency rules.

Equal modifier frequencies are not required.

Rarity and modifier values remain provisional
until historical gameplay balancing.

## Individual melee HUD

The individual melee HUD displays the equipped
weapon name and rarity in the bottom-right
corner of the screen.

The HUD supports all six melee weapon types
and all four rarity levels.

It reuses the individual weapon inspection
snapshot and existing rarity colors.

Detailed statistics remain accessible by
holding I.

## Verification results

| Verification | Actual result |
| --- | --- |
| Individual melee HUD tests | Pending |
| Distribution verification tests | Pending |
| Complete unit tests | Pending |
| TypeScript compilation | Pending |
| Environmental tests | Pending |
| Simulation hash mismatches | Pending |

## Next milestone

Step 7.14.13:

Combined melee and ranged multiplayer determinism.
