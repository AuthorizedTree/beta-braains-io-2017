# Historical Beta Braains.io Gameplay Rules

## Character Types

- Human: uninfected survivor.
- Red zombie: initial human-to-zombie transformation.
- Green zombie: human infected by another zombie.
- Purple zombie: special faster zombie obtained through infection.

All zombie variants belong to the same faction.

The exact initial red zombie selection mechanism and purple zombie selection criteria remain to be established.

## Infection

A single valid physical contact between a zombie and a human causes infection.

Infection does not require health depletion or a manually activated zombie melee attack.

Ordinary Fortress gameplay does not permit infection.

## Weapons

Weapons do not damage zombies.

Successful weapon hits produce physical knockback.

Both melee and ranged weapons can spawn with varying statistics.

Certain weapon statistics are restricted to specific weapon categories.

Exact historical stat names, possible values, rarity probabilities and modifier restrictions remain to be established.

## Gameplay Architecture

Faction identity and character type are represented separately.

The simulation resolves contact infection and knockback deterministically.

The existing health and stamina fields are temporarily retained for implementation compatibility rather than used as the basis of infection gameplay.

## Outstanding Historical Questions

- Initial zombie selection and transformation timing.
- Purple zombie selection conditions and movement speed.
- Relative movement speeds of the other character types.
- Historical weapon statistics and category restrictions.
- Weapon rarity and randomized attribute generation.
- Sprinting or stamina behavior, if applicable.