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
## 7.14.5 — Rarity-Dependent Modifier Ranges

Rarity-dependent modifier ranges are implemented in `src/weapons/weapon-modifier-ranges.ts`.

### Reconstruction policy

Normal weapons do not receive randomized modifiers. Special, Rare, and Legendary weapons have independently configured inclusive modifier ranges.

Higher rarities generally support stronger modifiers. Ranges may overlap between rarities.

The configured ranges are provisional reconstruction values and must not be represented as historically verified constants.

### Modifier ranges

| Modifier | Special | Rare | Legendary |
|---|---|---|---|
| Height (%) | 5–10 | 8–20 | 12–30 |
| Bullet force (%) | 3–8 | 6–15 | 10–25 |
| Magazine (%) | 5–10 | 8–20 | 10–35 |
| Total ammunition (%) | 3–8 | 6–15 | 10–30 |
| Reload (%) | −8 to −3 | −15 to −6 | −25 to −10 |
| Fire rate (%) | 3–8 | 6–15 | 10–25 |
| Range (%) | 3–8 | 6–15 | 10–25 |
| Recoil (%) | −8 to −3 | −15 to −6 | −25 to −10 |
| Stun chance (%) | 1–3 | 2–6 | 4–10 |
| Slow chance (%) | 1–3 | 2–6 | 4–10 |
| Speed (flat) | 1–7 | 4–12 | 6–15 |
| Stamina (flat) | 3–8 | 6–16 | 10–30 |

### Deterministic numerical representation

Modifier values are stored as scaled integers.

- Speed uses scale 10, supporting one decimal place.
- All other currently registered modifiers use scale 1.
- Chance modifiers use percentages rather than relative percentage adjustments.
- Reload and recoil use signed negative values.
- All range boundaries are inclusive.
- All modifier definitions and range objects are immutable.

### Historical compatibility

The configured ranges support the observed Legendary Sniper modifiers, including bullet force +13%, reload −14%, magazine +25%, total ammunition +11%, and slow chance 6%.

The observed Legendary AK-47 stamina modifier of +23 is also supported.

Observed Potato Gun and Drumstick values are representable without losing their recorded numerical precision.

### Unresolved historical behavior

- Exact historical minimum and maximum modifier values.
- Historical modifier selection probabilities.
- Number of modifiers assigned to each rarity.
- Whether individual modifiers were sampled uniformly.
- Historical rounding rules.
- Whether unfavorable modifiers existed.
- Exact effective statistic formulas.

### Implementation boundaries

- Normal base statistics remain unchanged.
- Weapon-specific modifier eligibility remains unchanged.
- Rarity probabilities remain unchanged.
- Deterministic modifier generation is not yet implemented.
- Effective statistics are not yet calculated.
- Combat, physics, networking, and rendering remain unchanged.
- Simulation version remains v35.
## 7.14.6 — Deterministic Weapon Modifier Generation

Deterministic weapon modifier generation is implemented in `src/weapons/weapon-modifier-generation.ts`.

### Generation algorithm

- Generation algorithm version: 1.
- Pseudorandom number generator: Mulberry32.
- Seeds are unsigned 32-bit integers.
- Supported seed range: 0 through 4,294,967,295.
- Every generation operation owns an independent random state.
- Generation does not depend on system time, global randomness, or external mutable state.
- Integer values are generated using inclusive ranges and rejection sampling.

### Modifier counts

| Rarity | Probability | Modifier count |
|---|---|---|
| Normal | 50% | 0 |
| Special | 25% | 1 |
| Rare | 15% | 3 |
| Legendary | 10% | 5 |

Modifier counts are provisional reconstruction values. The historically observed Legendary Sniper contained five modifiers, but this does not establish that every historical Legendary weapon received exactly five modifiers.

### Modifier selection

Eligible modifiers are sampled uniformly without replacement.

The selected modifier is removed from the temporary candidate pool before another modifier is selected. Duplicate modifier identifiers are therefore prevented.

Modifier magnitudes are generated within their configured rarity-dependent inclusive integer ranges.

All five currently eligible melee modifiers are assigned to Legendary melee weapons. Legendary ranged weapons receive five modifiers from their larger eligibility pools.

If a future eligibility configuration contains fewer modifiers than required by the rarity, generation rejects the incompatible configuration.

### Generation order

1. Initialize the local random generator using the supplied seed.
2. Consume the first random draw for rarity selection.
3. Select an eligible modifier.
4. Generate the selected modifier's magnitude.
5. Remove the modifier from the candidate pool.
6. Repeat until the required modifier count is reached.

The explicit-rarity generation API reserves the first random draw so that it produces the same modifier sequence as complete weapon generation when their rarities match.

### Deterministic output

Generated weapon rolls contain:

- Generation algorithm version.
- Weapon identifier.
- Weapon rarity.
- Original generation seed.
- Immutable array of generated modifiers.

Every generated modifier contains its modifier identifier and scaled integer value.

Identical generation inputs and configuration versions produce identical outputs. Changes to the generation algorithm, candidate ordering, modifier counts, or range configuration may change results produced by existing seeds.

### Unresolved historical behavior

The original random number generator, seed assignment method, exact modifier counts, and modifier selection weights remain unverified.

The current implementation is a deterministic reconstruction rather than a confirmed reproduction of the original game's random generation algorithm.

### Implementation boundaries

- Normal weapon base statistics remain unchanged.
- Weapon rarity probabilities remain unchanged.
- Weapon-specific modifier eligibility remains unchanged.
- Modifier range definitions remain unchanged.
- Generated weapon configurations are immutable.
- Weapon instance identities are not yet implemented.
- Gameplay weapon creation is not yet integrated.
- Effective weapon statistics are not yet calculated.
- Combat, physics, networking, rendering, and rollback state remain unchanged.
- Simulation version remains v35.
