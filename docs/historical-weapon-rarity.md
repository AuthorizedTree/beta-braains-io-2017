# Historical Weapon Rarity System

## Objective

Recreate the randomized weapon rarity and modifier
system from the 2017 beta.braains.io.

## Recovered rarity tiers

- Normal
- Special
- Rare
- Legendary

Additional rarity tiers have not been confirmed.

## Configured rarity probabilities

| Rarity | Probability |
| --- | ---: |
| Normal | 50% |
| Special | 25% |
| Rare | 15% |
| Legendary | 10% |

These probabilities are intentional recreation
settings selected for the project.

They apply to newly generated melee and ranged
weapon instances.

They do not represent verified historical
beta.braains.io rarity probabilities.

## Historical weapon observations

| Weapon | Rarity | Magazine | Ammo total | Reload |
| --- | --- | ---: | ---: | ---: |
| AK-47 | Normal | 30 | 90 | 2.80s |
| AK-47 | Legendary | 32 | 102 | 2.60s |
| Glock | Special | 20 | 60 | 2.00s |
| Shotgun | Rare | 8 | 28 | 2.50s |
| Uzi | Rare | 35 | 96 | 2.35s |
| Minigun | Rare | 100 | Unknown | 4.50s |
| Sniper | Legendary | 15 | 40 | 3.17s |
| Potato Gun | Special | 8 | 34 | 3.00s |

These values are based on previously recorded
historical screenshot transcriptions.

The interpretation of historical Ammo total as
reserve ammunition remains unconfirmed.

## Proposed supported modifiers

- Height
- Bullet force
- Magazine capacity
- Total ammunition
- Reload duration
- Fire rate
- Range
- Recoil
- Stun chance
- Slow chance
- Movement speed
- Stamina

Modifier eligibility must be defined separately
for each weapon.

## Architectural requirements

- Immutable base weapon definitions.
- Unique weapon instance identifiers.
- Persistent instance-specific rarity.
- Persistent instance-specific modifiers.
- Deterministic randomized generation.
- Independent effective weapon statistics.
- No Math.random() inside authoritative simulation.
- No modifier regeneration during ordinary use.
- Multiplayer rollback compatibility.
- Compatibility with future persistent inventories.

## Existing mechanics to preserve

- Physical melee collision geometry.
- Melee height bonuses.
- Ranged projectile accuracy.
- Individual maximum projectile ranges.
- Weapon knockback and debris physics.
- Ammunition and reloading.
- Shooter recoil.
- Fortress lobby protection.

## Outstanding historical questions

- Complete rarity tier list.
- Original rarity colors.
- Exact generation probabilities.
- Number of modifiers allowed per rarity.
- Minimum and maximum modifier values.
- Additive versus percentage modifiers.
- Historical rounding rules.
- Normal rarity statistics for every weapon.
- Weapon-specific modifier eligibility.
- Whether negative modifiers were possible.
- Original ammunition total semantics.

## Historical references

https://www.youtube.com/watch?v=I0hEmwXnjUY

See also:
- docs/historical-weapon-statistics.md
- docs/weapon-integration.md

## Normal Weapon Base Statistics

The Normal weapon statistics registry is located at:

`src/weapons/weapon-base-statistics.ts`

### Normal ranged profiles

| Weapon | Magazine | Reserve | Reload (s) | Fire interval (ms) | Range |
| --- | ---: | ---: | ---: | ---: | ---: |
| Glock | 20 | 60 | 2.00 | 140 | 700 |
| Shotgun | 8 | 24 | 2.50 | 1200 | 300 |
| AK-47 | 30 | 90 | 2.80 | 70 | 1300 |
| Uzi | 32 | 96 | 2.50 | 45 | 500 |
| Minigun | 100 | 300 | 4.50 | 100 | 1300 |
| Sniper Rifle | 12 | 36 | 3.70 | 1900 | 1800 |
| Potato Gun | 8 | 30 | 3.00 | 1400 | 3000 |

The AK-47 profile is supported by previously recorded
Normal rarity observations.

Several other values were reconstructed by reversing
observed rarity modifiers. Unconfirmed values are
provisional and subject to historical correction.

The Glock, Shotgun and Minigun firing intervals are
particularly dependent on unconfirmed modifier units.

The historical Ammo total field has not been
conclusively identified as reserve ammunition.

### Normal melee profiles

All six melee weapons inherit their calibrated
physical dimensions from the existing definitions.

Normal weapons have zero height bonus.

### Physics preservation

Existing projectile knockback, debris impulse,
recoil and weapon accuracy configurations are retained
as provisional recreation baselines.

Sniper Rifle and Potato Gun projectiles retain zero
initial angular deviation.

### Architecture

Normal statistics are immutable shared configurations.

Randomized modifiers belong to individual weapon
instances and must not modify shared base statistics.

The Normal statistics registry is not yet connected
to the authoritative combat simulation.

Gameplay integration will occur in later steps.
## 7.14.4 — Weapon-Specific Modifier Eligibility

Weapon modifier eligibility is defined independently of weapon rarity, modifier probability, modifier magnitude, and gameplay effects.

The centralized eligibility registry is implemented in `src/weapons/weapon-modifier-eligibility.ts`.

### Melee modifier eligibility

- Height
- Stun chance
- Slow chance
- Speed
- Stamina

### Ranged modifier eligibility

- Bullet force
- Magazine capacity
- Total ammunition
- Reload
- Fire rate
- Range
- Recoil
- Stun chance
- Slow chance
- Speed
- Stamina

### Historical accuracy

The initial eligibility rules are provisional reconstruction policies. They do not establish that every listed modifier historically appeared on every eligible weapon.

Historically observed Legendary Sniper modifiers include bullet force, reload, magazine capacity, total ammunition, and slow chance.

Each of the thirteen registered weapons owns an independent, immutable eligibility list. Weapon-specific restrictions can therefore be introduced when additional historical evidence becomes available.

### Implementation boundaries

- Normal weapon base statistics remain unchanged.
- Rarity probabilities remain unchanged.
- Normal: 50%.
- Special: 25%.
- Rare: 15%.
- Legendary: 10%.
- Modifier generation is not yet implemented.
- Modifier magnitudes and formulas are not yet implemented.
- Existing combat and weapon behavior remain unchanged.
- Simulation version remains v35.
