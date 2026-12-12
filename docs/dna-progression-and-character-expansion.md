# DNA Progression and Character Expansion

## Additional Zombie Types

The game may support additional zombie character types beyond the original red, green and purple variants.

Existing zombie artwork may be recolored while preserving sprite dimensions, transparency, shading and visual orientation.

Gameplay character types must remain separate from cosmetic skins.

All zombie variants belong to the zombie faction.

## DNA Currency

DNA points will serve as persistent in-game currency.

Players will be able to spend DNA points on:

- Zombie character upgrades.
- Increased zombie movement speed.
- Cosmetic player skins.

Exact DNA reward values, upgrade prices, upgrade limits and progression rules remain undecided.

## Persistent Player Profiles

Player profiles should maintain currency balances, owned skins, equipped cosmetics and character-specific upgrade levels.

Currency changes and purchases must be validated by the server.

Validated character upgrades should be loaded into deterministic match state without requiring database queries during every simulation tick.

## Melee Weapons

Melee weapons are primarily useful for moving environmental debris and constructing defensive barricades.

Melee weapons are held vertically in front of the player.

Their exact orientation relative to player aiming requires further verification.

Weapons do not reduce zombie health.

Weapon interactions should support physical pushing, debris manipulation and knockback.

## Weapon Statistics

Melee and ranged weapons may spawn with varying statistics.

Certain statistics are restricted to specific weapon categories.

The exact historical statistic names and randomized value ranges remain to be established.

## Implementation Roadmap

- Step 7.12: Held melee weapon and debris manipulation prototype.
- Step 7.13: Ranged weapon knockback prototype.
- Step 7.14: Weapon statistic categories and restrictions.
- Step 7.15: Environmental interactions and barricades.
- Phase 10: Inventory and weapon equipment.
- Phase 11: Complete weapon system.
- Phase 12: Randomized loot and weapon statistics.
- Phase 13: DNA economy, zombie progression and skin purchases.
- Phase 14: Shop and progression interface.
- Phase 15: Additional character artwork, audio and visual effects.

## Design Status

These features represent planned additions to the restored game.

Specific new zombie variants, upgrade values, cosmetic prices and progression balancing will be established during their respective implementation phases.