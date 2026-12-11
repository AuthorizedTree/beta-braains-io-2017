# Environmental Physics Profiles

## Objective

Provide differentiated physical behavior for recovered environmental objects while preserving the existing contact-based pushing system.

## Physics Profiles

| Profile | Density | Friction | Linear Damping | Angular Damping |
|---|---:|---:|---:|---:|
| Vegetation | 0.35 | 0.25 | 4 | 6 |
| Light Furniture | 0.65 | 0.30 | 5 | 7 |
| Crate | 1.00 | 0.30 | 6 | 8 |
| Furniture | 1.25 | 0.40 | 7 | 9 |
| Heavy Fixture | 2.00 | 0.45 | 8 | 10 |
| Stone Debris | 2.50 | 0.50 | 9 | 12 |

All profiles use zero restitution and permit free rotation.

These configurations are provisional gameplay values rather than verified historical coefficients.

## Historical Object Assignments

- Vegetation: GIDs 183, 186
- Light furniture: GIDs 450, 529, 530, 531
- Wooden crate: GID 129
- Furniture: GIDs 456, 534, 538
- Heavy fixtures: GIDs 296, 321, 323, 539
- Stone debris: GID 513

Visual object classifications remain provisional.

## Compatibility

The original wooden crate configuration remains unchanged.

Historical definition identifiers, object placements, dimensions and rotations are preserved.

The existing dynamic physics body factory consumes the assigned profile properties without additional changes.

Permanent environmental collision geometry remains grid-based.

## Physics Laboratory

The standalone laboratory includes a profile selector that allows developers to compare six representative object types against a standard crate.

All laboratory objects use equal-sized 64 × 64 pixel collision dimensions to support controlled comparisons.

## Automated Verification

Tests validate profile coverage, object configuration independence, actual body properties, mass differentiation, pushing resistance, linear damping and angular damping.

## Development Commands

`npm run dev:physics-lab`

`npm run compare:object-physics`

`npm run validate:environment-physics`

`npm run test:environment`

## Generated Report

`.moddio/object-physics-comparison.json`

The comparison report records physical mass, input-driven displacement, movement speed and remaining speed after input is released.

## Current Limitations

The historical physics coefficients have not been recovered.

Further gameplay balancing may be required.

The standalone laboratory does not verify multiplayer rollback of populated dynamic environments.

Fortress remains unchanged, and destination-map integration will occur during later development steps.