# Multiplayer Input Protocol

## Current Version

Simulation version: 11

Simulation frequency: 20 Hz

Encoded input size: 7 bytes

## Input Fields

| Field | Encoding | Description |
|---|---|---|
| move[0] | i8 | Horizontal movement |
| move[1] | i8 | Vertical movement |
| aim | u16 | Encoded mouse aiming direction |
| mousePress[0] | u8 | Primary press sequence |
| mousePress[1] | u8 | Secondary press sequence |
| buttons | Bitfield | Boost, fire and secondary held states |

## Movement

Keyboard input produces directional components of -1, 0 or 1.

The client multiplies these components by 127.

The authoritative simulation decodes and normalizes movement before applying player velocity.

## Aiming

Aiming angles are represented by unsigned 16-bit integers.

The encoded angle wraps after 65,535.

Cardinal aiming values:

- Right: 0
- Down: 16,384
- Left: 32,768
- Up: 49,152

Local mouse aiming is rendered immediately.

Remote aiming is visually smoothed without modifying authoritative simulation state.

## Mouse Buttons

The fire and secondary flags represent held mouse button states.

The mousePress fields represent wrapping press sequence counters.

Each new button press increments its corresponding counter.

Button release and focus-loss resets clear held states without resetting press counters.

## Protocol History

| Version | Encoded Size | Major Changes |
|---|---|---|
| 1 | 3 bytes | Initial movement and boost input |
| 2 | 5 bytes | Independent mouse aiming |
| 3 | 7 bytes | Mouse button flags and press sequences |
| 4 | 7 bytes | Added authoritative environmental object state; player input unchanged |

## Future Protocol Changes

Changes to the input schema or incompatible simulation state structures should be accompanied by appropriate simulation version changes.

Future weapon mechanics must validate input intent against authoritative game rules, including ammunition, cooldowns, player state and weapon availability.