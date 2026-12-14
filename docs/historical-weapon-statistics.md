# Historical Weapon Statistics

## Historical Reference

A recovered Beta Braains.io gameplay screenshot displays a Legendary Minigun and its associated weapon statistics.

## Legendary Minigun Example

| Statistic | Observed value |
|---|---:|
| Magazine size | 100 |
| Ammo total | 291 |
| Reload time | 4.50 seconds |
| Recoil | 8 |
| Knock-back force | 12 |
| Fire rate | 20 rounds per second |
| Range | 1300 |
| Stamina bonus | 33 |
| Rarity | Legendary |

These values describe one observed weapon instance. They are not necessarily the default Minigun statistics or maximum possible values.

## Additional Confirmed Statistics

The historical weapon system also includes speed bonus and stun.

Confirmed limits:

- Maximum speed bonus: 15
- Maximum recoil: 10
- Stun is exclusive to melee weapons.

Other maximum values remain unknown.

## Weapon Categories

Ranged weapons support ammunition, magazine capacity, reload time, firing rate, recoil, range and knockback.

Melee weapons are held in front of players and are primarily useful for moving environmental debris and constructing defensive barricades.

Melee weapons can support stun.

The complete historical stat eligibility matrix remains subject to verification.

## Weapon Modifiers

The historical screenshot distinguishes effective weapon statistics from individual rolled modifiers.

The future weapon architecture should separate base weapon definitions, randomized modifiers and calculated effective statistics.

Exact modifier ranges and rarity distributions remain unknown.

## Combat Behavior

Weapons do not reduce zombie health.

Ranged weapon hits push zombies away.

Melee weapons assist with physical separation and environmental manipulation.

The precise historical recoil, knockback and stun formulas remain unverified.

## Additional Historical HUD Evidence

The supplied screenshot displays an outbreak countdown, zombie and survivor counts, DNA points, speed, immunity, inventory slots and a survivor victory reward of one DNA point.

The historical meaning of immunity and stamina bonuses requires further investigation.

No immunity mechanic is currently implemented.

## Planned Integration

- Step 7.11: Authoritative knockback infrastructure.
- Step 7.12: Held melee weapons and debris manipulation.
- Step 7.13: Ranged knockback prototype.
- Step 7.14: Weapon statistics and category restrictions.
- Phase 11: Complete weapon system.
- Phase 12: Randomized weapon modifiers and loot.
- Phase 13: DNA rewards and player progression.

## Historical Uzi Example

A second recovered gameplay screenshot displays an Uzi with the following effective statistics.

| Statistic | Observed value |
|---|---:|
| Speed bonus | 5.0 |
| Knock-back force | 10 |
| Range | 500 |
| Fire rate | 14.29 rounds per second |
| Reload time | 2.50 seconds |
| Ammo total | 120 |
| Magazine size | 40 |

These statistics describe one observed weapon instance rather than confirmed base statistics or maximum values.

## Melee Height Bonus

Melee weapons support an additional statistic called height bonus.

The height bonus increases the length of the weapon by a percentage.

The proposed calculation is:

Effective length = Base length × (1 + Height bonus / 100)

The maximum possible height bonus remains unknown.

Both rendered weapon dimensions and physical interaction geometry should reflect this modifier.

Height bonus is separate from weapon width and the distance at which the weapon is held in front of the player.

## Confirmed Weapon Stat Restrictions

- Maximum speed bonus: 15.
- Maximum recoil: 10.
- Stun is exclusive to melee weapons.
- Height bonus is a melee weapon statistic.

Other historical statistic limits remain unverified.

## Integration

Height bonus will be considered during Step 7.12 when implementing held melee weapon geometry.

The complete weapon statistic registry and validation system will be introduced in Step 7.14.

Randomized weapon modifiers will be integrated with the loot system in Phase 12.

## Proposed Additional Weapon Statistics

These statistics are proposed gameplay additions rather than confirmed historical weapon modifiers.

| Statistic | Category | Purpose |
|---|---|---|
| Pushing power | Melee | Environmental debris manipulation |
| Grip stability | Melee | Stability during physical manipulation |
| Width bonus | Melee | Increases weapon interaction thickness |
| Stun cooldown | Melee | Limits repeated stun effects |
| Rotation speed | Melee | Controls held weapon turning speed |
| Accuracy | Ranged | Controls projectile spread |
| Projectile speed | Ranged | Controls projectile travel time |
| Pellet count | Ranged | Supports multiple projectiles |
| Projectile size | Ranged | Determines projectile collision dimensions |
| Equip time | Both | Controls weapon switching duration |

Priority additions are pushing power, stun cooldown, accuracy and projectile speed.

Fixed weapon properties and randomized weapon modifiers should be maintained separately.

Weapons must not introduce zombie health damage.

Confirmed historical restrictions remain:

- Maximum speed bonus: 15.
- Maximum recoil: 10.
- Stun is exclusive to melee weapons.
- Height bonus increases melee weapon length by a percentage.

Unconfirmed historical limits and proposed statistic ranges will be finalized during weapon balancing.
## Additional recovered historical item statistics

### Potato Gun — Special

- Magazine size: 8
- Ammo total: 34
- Reload time: 3.00 seconds
- Fire rate: 0.71 rounds per second
- Knockback force: 18000
- Speed bonus: 10.5
- Ammo total modifier: 13%
- Displayed speed bonus modifier: 11

Historical gameplay observations:

- Particularly effective against movable barricades.
- Fires a visible potato projectile.
- Does not display ordinary gunfire.
- Can move debris with exceptionally strong impacts.
- Firing interval is separate from magazine reload time.

### AK-47 — Legendary

- Magazine size: 32
- Ammo total: 102
- Reload time: 2.60 seconds
- Knockback force: 15
- Fire rate: 14.29 rounds per second
- Range: 1300
- Stamina bonus: 23

### Minigun — Legendary

- Magazine size: 100
- Ammo total: 10
- Reload time: 4.50 seconds
- Recoil: 8
- Knockback force: 12
- Fire rate: 20.00 rounds per second
- Range: 1300
- Stamina bonus: 33

### Drumstick — Special

- Speed bonus: 6.6
- Displayed speed bonus modifier: 7
- slowChance: 0

### Historical data limitations

These values describe specific recovered items.
They are not necessarily the default weapon statistics.

Historical force units have not been mapped directly
to the current physics engine.

The meaning of Ammo total, including whether it
represents reserve or combined ammunition, requires
additional historical verification.

Current projectile range remains provisionally set
to 3000 world pixels.

## Sniper Rifle — Legendary

Source: Recovered historical gameplay footage,
timestamp 2:06.

### Observed statistics

| Statistic | Value |
|---|---:|
| Magazine size | 15 |
| Ammo total | 40 |
| Reload time | 3.17 seconds |
| Fire rate | 0.53 rounds/second |
| Range | 1800 |
| Push-back Force | 225 |

### Observed rarity modifiers

| Modifier | Value |
|---|---:|
| bulletForce | +13% |
| Reload time | -14% |
| Magazine size | +25% |
| Ammo total | +11% |
| slowChance | 6% |

### Estimated Normal rarity statistics

- Magazine size: 12
- Ammo total: approximately 36
- Reload time: approximately 3.7 seconds
- Fire rate: approximately 0.53 rounds/second
- Range: 1800
- Push-back Force: potentially 200

These base values are inferred from the displayed
Legendary modifiers and are not independently confirmed.

### Recreation implementation

The current development Sniper temporarily uses
the observed Legendary ammunition statistics.

Historical push-back force units are not directly
equivalent to the recreation's knockback velocities.

Existing calibrated projectile speed, player
knockback speed and debris impulse remain unchanged.

Randomized rarity modifiers will be implemented
during Step 7.14.

## Additional recovered weapon statistics

| Weapon | Rarity | Magazine | Ammo total | Reload | Rounds/s | Range |
|---|---|---:|---:|---:|---:|---:|
| Glock | Special | 20 | 60 | 2.00 | 9.62 | 700 |
| Shotgun | Rare | 8 | 28 | 2.50 | 1.10 | 300 |
| AK-47 | Legendary | 32 | 102 | 2.60 | 14.29 | 1300 |
| Uzi | Rare | 35 | 96 | 2.35 | 22.22 | 995 |
| Minigun | Rare | 100 | Not shown | 4.50 | 20.00 | 1300 |
| Potato Gun | Special | 8 | 34 | 3.00 | 0.71 | Not shown |

## Recovered additional combat statistics

| Weapon | Knockback force | Recoil | Other |
|---|---:|---:|---|
| Glock | 20 | Not shown | |
| Shotgun | 30 | 30 | Stun target chance 9% |
| AK-47 | 15 | Not shown | Stamina bonus 23 |
| Uzi | 10 | Not shown | |
| Minigun | 12 | 8 | Stamina bonus 33 |
| Potato Gun | 18000 | Not shown | Speed bonus 10.5 |

## Historical modifier observations

The recovered screenshots display both additive
and percentage-based rarity modifiers.

Uzi:
- Reload time: -149
- Range: +495
- Magazine size: +3
- slowChance: 0

AK-47:
- Reload time: -201
- Magazine size: +2
- Ammo total: +12
- slowChance: 0
- Stamina bonus: +23

Shotgun:
- Fire rate modifier: -24%
- Ammo total: +17%
- Stun target chance: 9%

Potato Gun:
- Ammo total: +13%
- Speed bonus: 10.5 displayed

These modified values must not be confused
with confirmed Normal rarity base statistics.

Randomized rarity modifiers will be
implemented during Step 7.14.

## Weapon recoil and accuracy

Recovered historical recoil statistics:

- Shotgun: 30
- Minigun: 8

Recoil and target knockback are separate
weapon properties.

The recreation provisionally interprets recoil
as backward shooter velocity.

The exact original recoil units and physical
behavior have not been confirmed.

Recoil is applied once per accepted shot,
regardless of projectile count.

Rejected firing attempts do not apply recoil.

Recoil does not modify synchronized aiming.

The existing deterministic Shotgun spread
uses five pellets at angular offsets of
-12, -6, 0, +6 and +12 degrees.

Other ranged weapons currently fire directly
along the synchronized aiming direction.

Additional recoil and accuracy modifiers
require further historical evidence.
## Deterministic ranged weapon accuracy

The following provisional additional angular
spread values are used:

- Glock: +/- 2 degrees
- Shotgun: +/- 2 degrees per pellet
- AK-47: +/- 3 degrees
- Uzi: +/- 5 degrees
- Minigun: +/- 4 degrees
- Sniper Rifle: 0 degrees
- Potato Gun: 0 degrees

The Shotgun retains its original five-pellet
spread pattern with additional individual
pellet deviation.

Spread is calculated deterministically using
the simulation tick and projectile ID.

Accuracy does not modify player aim,
weapon orientation, ammunition consumption,
reload duration, projectile speed or range.

The original historical accuracy values
have not been confirmed.