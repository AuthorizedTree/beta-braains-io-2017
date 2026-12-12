# Gameplay Permissions and Physical Contact Detection

## Objective

Establish centralized gameplay permissions and physical player contact detection in preparation for instant human-to-zombie infection.

## Gameplay Modes

Lobby mode prohibits zombie assignment, infection and weapon knockback.

Development mode permits controlled human and zombie testing.

Survival mode defines permissions for future active destination-map matches.

Destination match integration is not yet implemented.

## Physical Contact Detection

The player contact system inspects actual Planck physics contact edges.

Only touching, enabled, non-sensor contacts between active player bodies are included.

Static walls and environmental debris are excluded.

Player contact pairs are deduplicated and sorted deterministically.

## Infection Candidates

A contact between a human and a zombie can produce an infection candidate when gameplay permissions permit infection.

All registered zombie variants can act as infection sources.

Human-to-human and zombie-to-zombie contacts do not produce infection candidates.

Health depletion is not required.

Contact detection does not modify player state.

## Development Diagnostics

The client exposes contact diagnostics through:

`?inputDebug=1&contactDebug=1`

Diagnostics include:

- Current render tick.
- Gameplay mode.
- Physical player contact pairs.
- Potential infection contacts.

These are read-only render-time observations and may miss transient contacts.

## Historical Infection Rules

One valid zombie-to-human touch causes infection.

The actual infection transition will be implemented in Step 7.9.

Normal Fortress gameplay must remain protected.

## Future Held Weapon Integration

Melee weapons are intended to be held in front of the player and used to manipulate debris and construct barricades.

Weapon fixtures or contact shapes must not automatically count as direct player body contact.

Weapon-specific collision filtering will be introduced during weapon implementation.

## Automated Testing

Five gameplay permission tests and twelve contact detection tests are introduced.

Expected total unit tests: 384.

## Simulation Configuration

- Simulation version: 9
- Tick rate: 20 Hz
- Input packet size: 7 bytes
- Authoritative player state unchanged

## Next Step

Step 7.9 — Instant Human-to-Zombie Infection.