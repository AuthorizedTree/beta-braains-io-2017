# Gameplay Architecture

## Fortress Lobby

Fortress serves as the central player spawn location.

Players use the Fortress lobby to select a destination through an interactive truck asset.

## Transportation System

The truck provides transportation from Fortress to the available gameplay maps.

The exact transportation conditions, player requirements and destination selection interface require historical verification.

## Gameplay Destinations

Recovered destination maps include:

- Two Houses (Old)
- Lab Escape
- Halloween
- Christmas Town

## Debris and Loot

Weapons of assorted rarity are randomly generated and hidden underneath environmental debris.

The debris system must support movable objects and the discovery of hidden equipment.

Loot generation must be synchronized across multiplayer clients.

## Weapon Generation

Weapons may have different rarity levels, statistics and modifiers.

The exact rarity probabilities and original weapon-generation algorithm remain unconfirmed.

## Player Inventory

Players require an inventory for storing and equipping discovered weapons.

Inventory persistence and equipment transfer rules require further historical verification.

## Development Principles

- Fortress is the primary lobby rather than a normal gameplay destination.
- Preserve the original map layouts.
- Separate map geometry from gameplay entities.
- Keep multiplayer gameplay state synchronized.
- Recreate historical mechanics before introducing new features.
- Document assumptions separately from confirmed mechanics.