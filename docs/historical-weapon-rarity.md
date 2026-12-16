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
## Additional Historical Evidence — Legendary Modifier Counts

A recovered historical gameplay screenshot displays a Legendary weapon with six modifier entries:

- Knock-back force: +7%
- Reload time: -7%
- Magazine size: +7%
- Ammo total: approximately -36%
- Stun target chance: 3%
- Stamina bonus: +23

This confirms that Legendary weapons could possess six modifiers and that some historical modifiers could negatively affect weapon statistics.

### Revised rarity modifier count policy

| Rarity | Probability | Minimum | Maximum |
|---|---|---|---|
| Normal | 50% | 0 | 0 |
| Special | 25% | 1 | 2 |
| Rare | 15% | 3 | 4 |
| Legendary | 10% | 5 | 6 |

The weapon generation algorithm version has been increased to 3.

### Weapon-specific capacity restrictions

Legendary modifier counts are temporarily restricted by the available weapon-specific eligibility pool.

Weapons supporting six or more eligible modifiers can receive five or six modifiers.

Weapons supporting five eligible modifiers receive five.

Weapons supporting fewer than five eligible modifiers temporarily receive all available eligible modifiers.

Reduced Legendary modifier counts are a provisional reconstruction exception, not confirmed historical behavior.

Special and Rare weapons retain their complete modifier count ranges.

### Additional historical findings

The screenshot provides evidence of unfavorable modifiers and mixed numerical units.

The existing provisional modifier ranges must be reviewed before implementing effective weapon statistics.

The simulation version remains v35.

## 7.14.7 — Individual Weapon Instances

### Additional historical evidence

A recovered gameplay screenshot shows a Rare Uzi containing four modifier entries:

- Reload time: -149
- Range: 495
- Magazine size: 3
- slowChance: appears to be 0, although the value is slightly unclear

The displayed weapon statistics are:

- Magazine size: 35
- Ammo total: 96
- Reload time: 2.35 seconds
- Fire rate: 22.22 rounds per second
- Range: 995
- Knock-back force: 10

This confirms that Rare weapons could possess four modifier entries.

The displayed modifier magnitudes also suggest that certain historical modifiers may have used absolute numerical adjustments rather than relative percentages. This requires further investigation before effective weapon statistic calculations are implemented.

### Revised modifier count policy

This policy supersedes the fixed modifier counts documented in Step 7.14.6.

| Rarity | Probability | Minimum modifiers | Maximum modifiers |
|---|---|---|---|
| Normal | 50% | 0 | 0 |
| Special | 25% | 1 | 2 |
| Rare | 15% | 3 | 4 |
| Legendary | 10% | 5 | 5 |

Variable modifier counts are selected using deterministic uniform integer sampling.

Special and Rare weapons consume an additional random draw to determine their modifier count. Normal and Legendary weapons retain their previous random draw sequences.

The weapon generation algorithm version has been increased from 1 to 2.

The rarity probabilities remain unchanged.

### Individual weapon instances

Individual weapon instances are implemented in `src/weapons/weapon-instance.ts`.

Each instance contains:

- Individual instance identifier.
- Weapon generation algorithm version.
- Weapon type identifier.
- Weapon rarity.
- Original deterministic generation seed.
- Immutable generated modifiers.

Weapon instance identifiers are positive unsigned 32-bit integers.

Instance identifiers are supplied by the caller. The instance factory does not own a global counter or generate random identifiers.

The authoritative simulation will eventually be responsible for allocating unique instance identifiers and preserving allocator state during rollback.

### Instance persistence

A weapon's identity, rarity, seed, and generated modifiers must remain unchanged when the weapon changes ownership, is equipped, is dropped, or is picked up.

Weapons must not reroll their rarity or modifiers during inventory transfers.

Different individual weapons may possess identical randomized attributes while retaining separate instance identifiers.

### Implementation boundaries

- Individual weapon creation is deterministic.
- Weapon instances and generated modifiers are immutable.
- No global weapon instance registry is introduced.
- Authoritative instance ID allocation is not yet integrated.
- Actual inventory ownership and transfer operations are not yet integrated.
- Ammunition and cooldown state remain separate.
- Effective weapon statistics are not yet calculated.
- Historical modifier units require further investigation.
- Combat, physics, networking, and rendering remain unchanged.
- Weapon generation version: 2.
- Simulation version: v35.
## 7.14.8 — Effective Weapon Statistics

Effective weapon statistics are calculated in `src/weapons/weapon-effective-statistics.ts`.

The calculator combines immutable Normal weapon base statistics with the persistent modifiers belonging to an individual weapon instance.

### Calculation rules

- Percentage adjustments multiply the base statistic by `1 + modifier / 100`.
- Flat adjustments add directly to the base statistic.
- Magazine capacity and starting reserve ammunition use nearest-integer rounding.
- Magazine capacity has a minimum of one.
- Starting reserve ammunition has a minimum of zero.
- Flat reload adjustments represent milliseconds and are converted to seconds.
- Fire rate modifiers adjust rounds per second rather than directly adjusting the firing interval.
- Flat fire rate modifiers provisionally represent rounds per second.
- Stun and slow chances are represented as direct percentages.
- Speed and stamina bonuses use decoded flat modifier values.

### Melee statistics

The height modifier increases effective weapon length by a percentage.

The original weapon length is preserved separately from the calculated effective length.

Weapon width and pushing speed remain unchanged.

The future physics integration must avoid applying the height bonus twice.

### Ranged statistics

The calculator supports modifiers affecting:

- Magazine capacity.
- Starting reserve ammunition.
- Reload duration.
- Fire rate.
- Projectile range.
- Projectile knockback speed.
- Recoil speed.

Accuracy spread and projectile debris impulse remain unchanged.

### Historical numerical evidence

A historical Rare Uzi displayed a magazine size of 35, range of 995, and reload duration of 2.35 seconds.

These values are consistent with provisional Normal statistics of 32 magazine capacity, 500 range, and 2.50 seconds reload duration, adjusted by flat modifiers of +3, +495, and -149 milliseconds.

A historical Legendary weapon displayed percentage-based modifiers including approximately -36% ammunition capacity and +7% magazine capacity.

The calculation layer supports both adjustment formats, but historical mixed-unit generation rules have not yet been implemented.

### Determinism and validation

Effective statistic calculation does not consume random numbers, reroll modifiers, or mutate weapon instances.

The calculator validates instance identifiers, generation versions, modifier counts, eligibility, duplicate modifier identifiers, and modifier value ranges.

Effective statistics are immutable.

### Unresolved historical behavior

- Exact rules determining whether generated modifiers are flat or percentage-based.
- Historical negative modifier probabilities and ranges.
- Exact historical ammunition rounding rules.
- Whether Ammo total represents reserve ammunition or combined ammunition.
- Exact relationship between bullet force and debris impulse.
- Apparent ranged stun modifiers conflicting with earlier eligibility assumptions.
- Exact interpretation and limits of recoil bonuses.

### Implementation boundaries

- Weapon generation version remains v3.
- Simulation version remains v35.
- Rarity probabilities remain unchanged.
- Existing modifier generation ranges remain unchanged.
- Actual combat, physics, inventory, and networking integration remain unchanged.
## 7.14.8A — Historical Modifier Configuration Corrections

### Historical evidence

Recovered footage shows a Rare Uzi with four modifier entries, including:

- Reload time: -149
- Range: +495
- Magazine size: +3
- Slow chance: possibly zero

Additional footage shows a Legendary weapon with six modifier entries, including:

- Knock-back force: +7%
- Reload time: -7%
- Magazine size: +7%
- Ammo total: approximately -36%
- Stun chance: 3%
- Stamina bonus: +23

These observations support mixed modifier measurement units and the existence of unfavorable modifiers.

### Rarity-specific modifier configuration

Each modifier rarity now defines its own:

- Measurement unit.
- Numerical scale.
- Inclusive minimum.
- Inclusive maximum.

Rare range, magazine, and reload modifiers provisionally use flat numerical adjustments.

Legendary range, magazine, reload, ammunition, and knock-back force modifiers retain percentage-based adjustments.

Speed and stamina bonuses remain flat adjustments. Effect chances remain direct percentages.

The exact historical rules determining modifier measurement units remain unverified.

### Revised modifier ranges

| Modifier | Special | Rare | Legendary |
|---|---|---|---|
| Height | 5–10% | 8–20% | 12–30% |
| Bullet force | 3–8% | 6–15% | 7–25% |
| Magazine | 5–10% | 1–6 rounds | 7–35% |
| Ammo total | 3–8% | 6–15% | -36 to +30% |
| Reload | -8 to -3% | -250 to -50 ms | -25 to -7% |
| Fire rate | 3–8% | 6–15% | 10–25% |
| Range | 3–8% | 100–500 units | 10–25% |
| Recoil | -8 to -3% | -10 to -6% | -10 to -8% |
| Stun chance | 1–3% | 2–6% | 3–10% |
| Slow chance | 1–3% | 0–6% | 4–10% |
| Speed | 1–7 | 4–12 | 6–15 |
| Stamina | 3–8 | 6–16 | 10–30 |

All ranges are provisional reconstruction values.

### Unfavorable modifiers

Legendary ammunition modifiers can reduce or increase the effective ammunition capacity.

The current implementation uses uniform sampling across the inclusive integer range. Zero-valued modifiers are provisionally permitted.

The historical probability of unfavorable modifiers remains unknown.

### Numerical limits

The generated speed bonus remains limited to 15.

Recoil modifier magnitude is provisionally limited to 10, pending confirmation of its historical measurement unit.

### Deterministic compatibility

Weapon generation version has increased from 3 to 4.

Modifier decoding now requires the weapon rarity.

The effective statistics calculator retrieves its measurement units from the rarity-specific modifier configuration.

Version-3 generated weapon configurations are not automatically reinterpreted using version-4 modifier definitions.

### Preserved behavior

- Rarity probabilities remain unchanged.
- Normal weapons receive zero modifiers.
- Special weapons receive one or two modifiers.
- Rare weapons receive three or four modifiers.
- Legendary weapons receive five or six modifiers, subject to weapon-specific eligibility.
- Weapon-specific eligibility remains unchanged.
- Individual weapon identities remain unchanged.
- Combat and physics integration remain unchanged.

### Unresolved historical behavior

- Exact historical modifier minimums and maximums.
- Whether a single rarity can receive both flat and percentage variants of the same modifier.
- Negative modifier selection probabilities.
- Whether zero-valued modifiers were intentionally generated.
- Exact interpretation of the historical recoil limit.
- The ranged stun modifier observed in footage, which conflicts with the earlier melee-only stun rule.
- Exact historical ammunition rounding and reserve ammunition semantics.

Weapon generation version: 4.

Simulation version: v35.

## 7.14.9 — Melee Modifier Integration: Equipment and Physical Height

### Authoritative equipment state

Individual melee equipment is managed in `src/weapons/melee-equipment-state.ts`.

The authoritative game state contains an equipped weapon collection and a deterministic instance ID allocator.

Weapons are allocated in stable player identifier order. Existing equipped weapons retain their identity and generated modifiers across simulation ticks.

The development seed is derived deterministically from the allocated instance ID. This is a temporary development policy rather than the final world loot generation policy.

### Physical melee height

The effective height modifier is supplied to the existing physical melee fixture synchronization system.

The existing melee geometry calculation applies the percentage-based height bonus exactly once.

Modified weapon length affects physical collision reach. Weapon width, holding gap, player collision radius, and existing collision permissions remain unchanged.

Existing sideways pushing, rotational pushing, debris collision, and infection restrictions are preserved.

### Equipment lifecycle

Inactive players, zombies, disconnected players, and players outside the permitted development mode cannot retain equipped development melee weapons.

Removed development weapon identifiers are not reused.

Actual inventory transfer, item dropping, and pickup operations remain unimplemented.

### Implementation boundaries

- Individual melee equipment state is integrated.
- Deterministic instance allocation is integrated.
- Generated melee height modifiers are connected to physics.
- Modified melee sprite rendering remains pending.
- Movement speed bonuses remain pending.
- Stamina bonuses remain pending.
- Stun effects remain pending.
- Slow effects remain pending.
- Final world loot allocation remains pending.

Weapon generation version: 4.

Simulation version: 36.

Tick rate: 20 Hz.

Synchronized input size: 8 bytes.

## 7.14.9.11 — Individual Melee Weapon Rendering

### Equipment-aware rendering

Individual melee rendering poses are generated through `src/weapons/melee-equipment-render-state.ts`.

The rendering system retrieves the effective statistics of each player's authoritative equipped weapon.

The existing held melee pose generator is reused to preserve weapon positioning, orientation, and geometry conventions.

### Height synchronization

Both physical melee fixture synchronization and melee rendering consume the same individual weapon height modifier.

The rendered weapon dimensions reflect the calculated effective weapon length.

The height modifier must not be applied again by the browser renderer.

Weapon thickness and the established sprite orientation remain unchanged.

### Rendering permissions

Randomized melee rendering requires an eligible living human with an equipped weapon instance.

Unarmed players, zombies, inactive players, and players without physical bodies do not receive randomized melee poses.

The original fixed-height development fixture remains supported.

### Determinism

Rendering does not allocate weapon instances, advance the instance allocator, regenerate modifiers, or mutate authoritative player state.

Player iteration occurs in stable identifier order.

### Implementation boundaries

- Individual melee rendering is synchronized with equipped weapon statistics.
- Physical melee collision behavior remains unchanged.
- Movement speed bonuses remain pending.
- Stamina bonuses remain pending.
- Stun effects remain pending.
- Slow effects remain pending.

Weapon generation version: 4.

Simulation version: 36.

Tick rate: 20 Hz.

Input packet size: 8 bytes.

## 7.14.9.12 — Melee Movement Speed Bonuses and Sprite Stretching

### Movement speed bonuses

Individual melee weapon speed modifiers are integrated into authoritative player movement.

The current implementation interprets weapon speed bonuses as flat additions to character movement speed in world pixels per second.

Effective movement speed is calculated as the character's base movement speed plus the equipped weapon speed bonus.

The exact historical conversion between displayed speed modifiers and world movement units remains unverified.

Weapon speed bonuses are restricted to a minimum of zero and a maximum of fifteen. Fractional values remain supported.

### Movement integration

The existing player movement calculation accepts an optional weapon speed bonus.

The existing player knockback calculation forwards the weapon bonus to the voluntary movement calculation without modifying temporary knockback velocity.

Only eligible living humans with equipped randomized melee weapons receive movement speed bonuses.

Weapon removal, infection, and disabled development equipment remove the applicable bonus from subsequent movement calculations.

Movement calculations do not accumulate speed bonuses or modify shared character definitions.

### Visible melee weapon stretching

The melee height modifier stretches the actual weapon sprite along its longitudinal axis.

The original weapon thickness, source image, sprite crop, and established orientation remain unchanged.

Physical collision length and visible weapon length use the same individual height modifier.

The browser renderer consumes effective pose dimensions directly and does not apply the height bonus a second time.

Uniform sprite scaling is not used for individual height modifiers.

### Determinism

Movement speed modifiers are derived from existing authoritative equipped weapon instances.

No additional random numbers or synchronized inputs are required.

### Implementation boundaries

- Individual melee equipment is integrated.
- Physical weapon height modifiers are integrated.
- Individual melee rendering is synchronized.
- Visible longitudinal sprite stretching is supported.
- Individual melee movement speed bonuses are integrated.
- Stamina bonuses remain pending.
- Stun effects remain pending.
- Slow effects remain pending.

Weapon generation version: 4.

Simulation version: 37.

Tick rate: 20 Hz.

Input packet size: 8 bytes.

## 7.14.9.13 — Individual Melee Stamina Bonuses

### Stamina capacity

Individual weapon stamina modifiers increase the maximum stamina capacity of eligible living humans.

Effective maximum stamina is calculated by adding the individual weapon stamina bonus to the character's original configured stamina capacity.

The current reconstruction limits weapon stamina bonuses to a maximum of 30.

This limit and the capacity-based interpretation are provisional historical reconstruction policies.

### Current stamina synchronization

Current stamina and maximum stamina capacity are distinct statistics.

Equipping a stamina-modified weapon does not automatically replenish current stamina.

Removing a weapon clamps current stamina to the remaining available capacity.

Repeated equipment changes must not generate free stamina.

Inactive players and zombies receive no weapon stamina modifiers.

Infection removes the previous human weapon stamina bonus.

### Rendering

The authoritative simulation exports current stamina, base stamina capacity, individual stamina bonus, and effective maximum stamina.

The development HUD displays current stamina relative to maximum stamina.

The browser exposes stamina statistics through `canvas.dataset.staminaDebug`.

Rendering does not modify authoritative player resources.

### Implementation boundaries

- Individual melee stamina capacity bonuses are integrated.
- Current stamina capacity synchronization is integrated.
- Stamina regeneration and consumption mechanics remain pending.
- Deterministic stun effects remain pending.
- Deterministic slow effects remain pending.

Weapon generation version: 4.

Simulation version: 38.

Tick rate: 20 Hz.

Input packet size: 8 bytes.
## 7.14.9.14 — Deterministic Melee Stun Effects

### Stun eligibility

Melee stun effects are triggered by actual physical contact between an equipped living human's melee weapon fixture and a living zombie body.

Ordinary human-body contact, sensor overlaps, debris contact, wall contact, and visual sprite overlap do not trigger melee stun effects.

Stun chance is retrieved from the individual equipped weapon's effective statistics.

### Stun configuration

- Stun duration: 0.5 seconds.
- Stun duration at 20 Hz: 10 ticks.
- Recovery immunity: 0.5 seconds.
- Recovery immunity at 20 Hz: 10 ticks.
- Damage: none.
- Trigger: newly established physical contact.

Duration and immunity settings are provisional historical reconstruction values.

### Deterministic probability

Stun probability is calculated using a deterministic integer hash incorporating the weapon generation seed, weapon instance identifier, attacker identifier, target identifier, and simulation tick.

Math.random(), wall-clock time, and browser rendering do not determine stun outcomes.

### Contact protection

Active attacker-target contact pairs are stored in authoritative simulation state.

Continuous physical contact does not produce repeated probability rolls.

A new roll requires separation followed by another eligible contact.

Active stun and recovery immunity prevent immediate repeated stun applications.

### Movement restrictions

Stunned zombies temporarily lose voluntary movement control.

Their physical bodies, collision fixtures, external knockback effects, and susceptibility to physical debris interactions remain active.

Stun does not directly modify health, stamina, character type, or infection eligibility.

### Rendering

The simulation exports synchronized stun status and remaining duration.

A temporary star indicator appears above stunned characters.

The historical appearance of the original stun effect remains unverified.

### Determinism

Active contacts and stun windows are stored in authoritative state and included in the prediction fingerprint.

Expired effects and invalid player references are removed.

The browser does not generate stun outcomes.

### Implementation boundaries

- Melee stun effects are integrated.
- Ranged stun integration remains pending.
- Slow effects remain pending.
- Historical stun duration and visual effects remain subject to refinement.

Weapon generation version: 4.

Simulation version: 39.

Tick rate: 20 Hz.

Input packet size: 8 bytes.

## 7.14.9.15 — Individual Effect Durations and Deterministic Slow Effects

### Weapon generation version 5

The weapon modifier registry now contains fourteen modifier identifiers.

Melee weapons have seven eligible modifiers. Ranged weapons have thirteen eligible modifiers.

The new modifier identifiers are stunDuration and slowDuration.

Existing rarity probabilities and modifier count ranges remain unchanged.

Individual Legendary melee weapons may receive five or six modifiers from seven eligible modifiers.

### Individual effect duration statistics

Stun chance and stun duration are separate weapon statistics.

Slow chance and slow duration are separate weapon statistics.

Duration modifiers are stored in integer milliseconds and converted into seconds for effective weapon statistics.

Weapons without a duration modifier use the configured default duration.

Weapons without an effect chance cannot activate that effect, even if they contain a duration modifier.

Default stun duration: 0.5 seconds.

Maximum generated stun duration: 1.5 seconds.

Default slow duration: 1 second.

Maximum generated slow duration: 3 seconds.

### Deterministic slow effects

Slow effects use authoritative weapon-to-zombie physical contacts.

Continuous physical contact does not repeatedly activate effect probability rolls.

Stun and slow use separate deterministic probability streams and independent serialized state.

Successful slow effects reduce voluntary movement speed by 50%.

External knockback and physical collisions remain unaffected.

Recovery immunity lasts 0.5 seconds.

### Interaction between effects

Stun takes priority over slow while both are active.

Both effect timers continue independently.

Slow can remain active after stun expires.

### Rendering and future inventory integration

The browser exposes individual weapon effect chances and durations.

Temporary visual indicators represent active stun and slow effects.

The future inventory system must display stun chance, stun duration, slow chance, and slow duration as separate statistics.

The current ranges, slow strength, recovery immunity, and visual indicators are provisional reconstruction decisions.

Weapon generation version: 5.

Simulation version: 40.

Tick rate: 20 Hz.

Input packet size: 8 bytes.

## Individual Weapon Status Effects

Weapons support four separate status effect statistics:

- Stun chance
- Stun duration
- Slow chance
- Slow duration

Normal weapons have zero values for all four statistics.

Duration modifiers require a corresponding chance modifier with a strictly positive value. A positive chance without an explicit duration modifier receives the corresponding fallback duration.

### Effect configuration

| Property | Stun | Slow |
|---|---:|---:|
| Default duration | 0 seconds | 0 seconds |
| Fallback duration | 0.5 seconds | 1 second |
| Maximum duration | 1.5 seconds | 3 seconds |
| Recovery immunity | 0.5 seconds | 0.5 seconds |
| Voluntary movement multiplier | 0 | 0.5 |

### Runtime behavior

- Effects activate through eligible new physical melee contacts.
- Stun and slow use separate deterministic probability rolls.
- Stun and slow maintain independent authoritative state.
- Continuous physical contact does not repeatedly roll for effects.
- Stun takes priority over slow when both effects are active.
- External knockback is preserved independently of voluntary movement.
- Effect durations are converted into authoritative simulation ticks.
- Status effect state participates in deterministic simulation fingerprints.

### Version information

- Weapon generation version: 6
- Simulation version: 40
- Simulation frequency: 20 Hz
- Input packet size: 8 bytes

### Historical accuracy

The exact duration ranges, slow movement penalty, recovery immunity periods, and temporary visual indicators are provisional reconstruction values. These may be refined when additional historical evidence becomes available.
## Randomized melee multiplayer determinism

Individual melee weapons are represented by
authoritative, serializable weapon instances.

Each weapon preserves:

- Instance identifier.
- Generation version.
- Weapon identifier.
- Generation seed.
- Rarity.
- Ordered modifier identifiers and scaled values.

Equipment synchronization does not reroll existing
weapons during ordinary simulation updates.

### Rollback behavior

Restoring equipment state also restores the weapon
instance allocator.

Stun and slow effects preserve independent contact
histories, active effect windows, and immunity periods.

Replaying identical contact events produces identical
deterministic probability rolls and effect durations.

### Verification

- Equipment allocation ordering.
- Persistent weapon identity.
- Join and disconnect lifecycle replay.
- Faction change cleanup.
- Generated effect replay from serialized checkpoints.
- Simultaneous contact ordering.
- Protected gameplay cleanup.
- Physical melee interaction regression tests.
- Modd.io multiplayer simulation verification.

### Version information

Weapon generation version: 6
Simulation version: 40
Simulation frequency: 20 Hz
Input packet size: 8 bytes

## Finalized Randomized Melee Weapon Integration

### Supported weapons

- Stick
- Drumstick
- Crowbar
- Bat
- Katana
- Swordfish

### Individual weapon modifiers

Melee weapons support seven randomized modifier types:

- Height bonus
- Speed bonus
- Stamina bonus
- Stun chance
- Stun duration
- Slow chance
- Slow duration

Modifier eligibility, rarity-dependent ranges, and positive chance dependencies are enforced during generation and effective statistic calculation.

### Physical behavior

Held melee weapons use solid attached physical fixtures.

Individual height bonuses modify weapon length while preserving the player's body dimensions.

Weapons support forward, sideways, and rotational debris interactions. Normal weapons retain the same underlying physical capabilities without randomized bonus statistics.

Weapon-only contact does not constitute direct player body contact for infection purposes.

### Multiplayer behavior

Individual equipment instances, allocation counters, modifier values, active contacts, stun windows, and slow windows are represented using authoritative serializable state.

Deterministic generation and contact probability calculations support synchronized multiplayer prediction and rollback.

### Development versions

- Weapon generation version: 6
- Simulation version: 40
- Simulation frequency: 20 Hz
- Input packet size: 8 bytes

### Remaining work

Permanent inventory-based equipment, historically accurate weapon balancing, ranged modifier integration, item tooltips, and destination-specific physics refinements remain separate development milestones.

## Individual ranged weapon ammunition

Individual ranged weapons initialize ammunition using
their effective weapon statistics.

The magazine modifier changes magazine capacity.

The ammoTotal modifier changes starting reserve
ammunition under the current reconstruction rules.

### Ammunition ownership

Each randomized ammunition record preserves:

- Weapon instance identifier.
- Individual magazine capacity.
- Current loaded ammunition.
- Current reserve ammunition.
- Individual starting reserve ammunition.
- Reload timing state.

Repeated equipment synchronization does not refill
ammunition or reset reload timing.

A new development weapon instance receives an
independent starting ammunition allocation.

Reload completion transfers reserve ammunition
into the individual magazine without generating
additional ammunition.

Permanent inventory ammunition persistence will
be implemented during the inventory and equipment
development phases.

### Versions

Weapon generation version: 6
Simulation version: 42
Simulation frequency: 20 Hz
Input packet size: 8 bytes

## Individual ranged weapon reload duration

Each individual ranged ammunition record preserves
the effective reload duration of its equipped weapon.

The authoritative reload system converts this
duration into simulation ticks when reloading begins.

### Reload modifier ranges

- Normal: Base reload duration.
- Special: -8% to -3%.
- Rare: -250 to -50 milliseconds.
- Legendary: -25% to -7%.

### Runtime behavior

- Manual and automatic reloads use individual timing.
- Normal weapons preserve their base reload duration.
- Active reload deadlines remain unchanged during
  ordinary equipment synchronization.
- Repeated reload requests do not restart an active
  reload.
- Reload completion transfers existing reserve
  ammunition into the individual magazine.
- Reload duration and deadlines participate in
  synchronized simulation state.
- Existing reload progress rendering derives its
  timing from synchronized reload deadlines.

### Versions

Weapon generation version: 6
Simulation version: 43
Simulation frequency: 20 Hz
Input packet size: 8 bytes

## Individual ranged weapon firing intervals

Individual ranged weapons preserve their effective
firing interval in authoritative ammunition state.

Fire rate modifiers increase rounds per second.
The effective interval is calculated by dividing
the base interval by the fire rate multiplier.

### Fire rate modifier ranges

- Normal: No bonus.
- Special: +3% to +8%.
- Rare: +6% to +15%.
- Legendary: +10% to +25%.

### Runtime behavior

- Accepted shots establish individual firing cooldowns.
- Premature firing attempts do not consume ammunition.
- Automatic and semi-automatic input behavior is preserved.
- Magazine reload duration remains independent.
- Muzzle flash timing uses the individual cooldown.
- Individual firing configuration participates in
  synchronized state and prediction fingerprints.

### Simulation timing limitation

Firing intervals currently round upward to whole
simulation ticks at 20 Hz.

Different effective firing intervals may therefore
produce identical simulated firing rates.

Fractional firing cadence is deferred to a later
gameplay balancing milestone.

### Versions

Weapon generation version: 6
Simulation version: 44
Simulation frequency: 20 Hz
Input packet size: 8 bytes

## Individual ranged weapon projectile range

Individual ranged weapons preserve their effective
projectile range in authoritative ammunition state.

### Range modifier ranges

- Normal: Base weapon range.
- Special: +3% to +8%.
- Rare: +100 to +500 world pixels.
- Legendary: +10% to +25%.

### Runtime behavior

The effective projectile range is captured when
an accepted shot creates its projectiles.

The initial remaining range subtracts the distance
between the firing origin and the weapon muzzle.

Every traveling projectile preserves its own
remaining range independently of subsequent
equipment changes.

Projectile movement decreases the remaining range
and removes projectiles when their range expires.

Shotgun pellets each receive the complete
individual weapon range budget.

Potato Gun range modifiers affect initial travel
before impact without changing the post-impact
bounce lifetime or damping behavior.

Projectile speed, recoil, accuracy, and impact
force remain unchanged by range modifiers.

### Versions

Weapon generation version: 6
Simulation version: 45
Simulation frequency: 20 Hz
Input packet size: 8 bytes
## Individual ranged weapon bullet force

Individual ranged weapons preserve their effective
projectile knockback speed in authoritative
ammunition state.

### Bullet force modifier ranges

- Normal: Base knockback speed.
- Special: +3% to +8%.
- Rare: +6% to +15%.
- Legendary: +7% to +25%.

### Runtime behavior

Each accepted shot resolves an individual impact
profile using the originating weapon's effective
knockback statistic.

Traveling projectiles preserve independent copies
of their impact profiles.

Subsequent equipment changes do not modify
existing projectile impact statistics.

Shotgun pellets distribute the total configured
weapon impact among the generated projectiles.

Potato Gun projectiles preserve their established
target eligibility and first-impact behavior.

Projectile range, speed, accuracy, and shooter
recoil remain independent of bullet force.

### Environmental behavior

Debris impulse remains governed by the existing
base weapon impact profile.

The historical relationship between bullet force
modifiers and debris impulses remains unresolved
and is deferred to environmental balancing.

### Versions

Weapon generation version: 6
Simulation version: 46
Simulation frequency: 20 Hz
Input packet size: 8 bytes
## Individual ranged weapon recoil

Individual ranged weapons preserve their effective
shooter recoil speed in authoritative ammunition state.

### Recoil modifier ranges

- Normal: Base recoil speed.
- Special: -8% to -3%.
- Rare: -10% to -6%.
- Legendary: -10% to -8%.

### Runtime behavior

Each accepted ranged shot resolves the equipped
individual weapon's effective recoil speed.

Recoil is applied opposite to the synchronized
aiming direction through the existing knockback
state system.

Normal weapons preserve their base recoil speed.

Weapons with zero effective recoil do not generate
a shooter movement effect.

Rejected firing attempts, empty magazines, and
active magazine reloads do not apply recoil.

Shotgun recoil is applied once per accepted shot,
independently of the number of generated pellets.

Projectile range, bullet force, speed, and accuracy
remain independent of shooter recoil.

Individual recoil statistics and resulting movement
effects participate in synchronized simulation state.

### Versions

Weapon generation version: 6
Simulation version: 47
Simulation frequency: 20 Hz
Input packet size: 8 bytes

## Recoil balance adjustment — Generation version 7

Randomized recoil now increases backward shooter
movement rather than reducing recoil.

### Recoil modifier ranges

- Normal: No modifier.
- Special: +100% to +300%.
- Rare: +300% to +600%.
- Legendary: +600% to +1000%.

The effective recoil is calculated by multiplying
base recoil by one plus the percentage bonus
divided by 100.

These values are an intentional gameplay balancing
change rather than confirmed historical values.

Existing physics movement limits remain in effect.

## Individual ranged speed and stamina

Randomized ranged weapons provide the same shared
movement and stamina modifiers as melee weapons.

- Maximum speed bonus: 15.
- Maximum stamina bonus: 30.

Only living humans with eligible equipped weapons
receive these bonuses.

Melee and ranged bonuses cannot stack.

Stamina modifiers increase maximum capacity without
automatically replenishing current stamina.

Individual movement bonuses remain independent
of recoil, external knockback, and status effects.

### Versions

Weapon generation version: 7
Simulation version: 48
Simulation frequency: 20 Hz
Input packet size: 8 bytes

## Individual ranged status effects

Both melee and ranged weapons are eligible for
stun chance, stun duration, slow chance, and
slow duration modifiers.

### Modifier dependencies

- Stun duration requires positive stun chance.
- Slow duration requires positive slow chance.
- Positive stun chance without a duration
  modifier uses a default duration of 0.5 seconds.
- Positive slow chance without a duration
  modifier uses a default duration of 1 second.
- Normal weapons have zero status effect
  chance and duration statistics.

### Ranged projectile behavior

Each projectile captures the status effect
statistics of its originating weapon.

Projectile status effects use deterministic
probability rolls incorporating projectile IDs,
weapon instance IDs, generation seeds, target
identifiers, and simulation ticks.

Shotgun pellets receive independent rolls.

Potato Gun status effects are evaluated only
on the first impact.

Only living zombies are eligible for ranged
status effects.

### Recovery cooldowns

Ranged stun recovery: 2 seconds.
Ranged slow recovery: 1 second.

Cooldowns are target-based and begin after
the active effect expires.

Melee and ranged effects share recovery windows
for the corresponding effect type.

Stun and slow recovery windows remain independent.

Additional impacts cannot stack or refresh
an active effect.

### Movement effects

Stun prevents voluntary movement.
Slow reduces voluntary movement by 50%.

Stun takes priority when both effects are active.

External knockback remains independent of
voluntary movement restrictions.

### Versions

Weapon generation version: 7
Simulation version: 49
Simulation frequency: 20 Hz
Input packet size: 8 bytes

## Individual ranged weapon HUD

The individual ranged HUD displays:

- Equipped weapon identity.
- Weapon rarity.
- Individual magazine capacity.
- Loaded ammunition.
- Remaining reserve ammunition.
- Reload progress.
- Remaining reload duration.

HUD information is derived from authoritative
equipment and ammunition state.

The HUD validates that the ammunition instance
matches the equipped weapon instance.

Reload progress uses the authoritative reload
start and completion ticks.

The renderer does not modify gameplay state.

The legacy ranged ammunition HUD remains
available when randomized ranged equipment
is disabled.

Weapon generation version: 7
Simulation version: 50
Simulation frequency: 20 Hz
Input packet size: 8 bytes

Complete individual weapon statistics and
inventory hover tooltips are deferred to
the subsequent weapon interface milestones.

## Randomized ranged integration checkpoint

The individual ranged weapon integration
checkpoint is established in Step 7.14.10.16.

See:

- finalized-ranged-weapon-integration.md
- combined-ranged-verification.md

The next integration milestone focuses on
displaying complete individual weapon statistics
for both melee and ranged weapons.


## Final individual weapon integration checkpoint

### Independent shooter recoil

Shooter recoil is stored independently from ordinary
external player knockback.

This separation prevents the ordinary zombie knockback
limit from unnecessarily restricting individual
weapon recoil modifiers.

Generated recoil bonuses range from +100% to +1000%
according to rarity.

Effective recoil is calculated as:

baseRecoil * (1 + recoilBonus / 100)

Recoil is applied opposite to the synchronized
aiming direction once per accepted shot.

Rejected shots, empty magazines and active reloads
do not generate recoil.

Shooter recoil is combined with ordinary movement
and external knockback before advancing physics.

Recoil decays after each completed simulation tick.

Residual shooter recoil is cleared when a player:

- Dies.
- Becomes infected.
- Disconnects.
- Loses the required gameplay permissions.

Independent recoil state participates in simulation
fingerprinting and browser diagnostics.

### Individual weapon presentation

The individual ranged ammunition HUD displays the
currently equipped weapon's rarity and ammunition.

The weapon inspection panel displays individual
weapon statistics while the I key is held.

Weapon inspection is a client-only interaction and
does not modify synchronized input packets.

### Simulation configuration

- Weapon generation version: 8.
- Simulation version: 52.
- Simulation frequency: 20 Hz.
- Input packet size: 8 bytes.
- Physics scale: 30 world pixels per physics metre.

Physics advances exactly once per simulation tick,
regardless of the number of connected players.

### Verification

Record actual verification results:

- TypeScript errors:
- Total unit tests:
- Passing unit tests:
- Environment tests:
- Simulation hash mismatches:
- Average simulation tick duration:

### Deferred systems

Permanent inventory, weapon pickup, weapon switching
and persistent equipment are deferred to later phases.

Historical weapon balance may be refined after
additional original gameplay evidence is recovered.
