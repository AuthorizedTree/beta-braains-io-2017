
# Individual Weapon Inspection

## Milestone

Step 7.14.11

## Purpose

Provide a reusable individual weapon statistics
interface for both melee and ranged weapons.

## Supported information

- Weapon identity.
- Individual instance identifier.
- Weapon rarity.
- Modifier count.
- Effective weapon statistics.
- Individual modifier values.
- Default status effect durations.

## Architecture

The inspection snapshot is derived from the
existing effective weapon statistics calculator.

The inspection renderer does not recalculate
gameplay statistics or modify simulation state.

Individual modifier values are decoded using
the existing modifier range definitions.

## Melee inspection

Displays effective length, height bonus,
width, pushing speed, speed and stamina bonuses,
and stun and slow statistics.

## Ranged inspection

Displays bullet force, magazine capacity,
starting reserve ammunition, reload duration,
fire rate, range, recoil speed, speed and
stamina bonuses, and stun and slow statistics.

## Controls

Hold I to inspect the currently equipped weapon.

Release I to close the inspection panel.

The inspection key is client-side only.

## Future inventory integration

Reuse the inspection snapshot and renderer for:

- Inventory hover tooltips.
- Loot inspection.
- Weapon comparison.
- Equipment inspection.
- Individual weapon ownership transfers.

Each weapon instance retains its own statistics.

## Deferred improvements

- Historical interface styling.
- Small-viewport scrolling and scaling.
- Inventory slot interaction.
- Weapon comparison panels.
- Aim-locked melee physics refinement.
- Arcade-style collision evaluation.
- Human-to-human melee pushing.

## Configuration

Weapon generation version: 7
Simulation version: 51
Simulation frequency: 20 Hz
Input packet size: 8 bytes
## Individual melee HUD

The equipped melee weapon's name and rarity
are continuously displayed in the bottom-right
corner of the screen.

Examples:

- Normal Katana
- Special Katana
- Rare Katana
- Legendary Katana

All six melee weapons are supported.

The melee HUD uses the same rarity colors
as the individual ranged weapon HUD.

Detailed statistics are displayed separately
through the existing inspection panel.