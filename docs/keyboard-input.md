# Keyboard Input System

## Objective

Provide independent, reliable keyboard movement controls for Beta Braains.io 2017.

## Supported Controls

- W and Arrow Up: Move upward
- A and Arrow Left: Move left
- S and Arrow Down: Move downward
- D and Arrow Right: Move right

## Architecture

The keyboard input system separates browser event handling from keyboard state calculations.

The keyboard state stores pressed movement keys in a Set and produces a two-dimensional movement vector.

The browser keyboard tracker processes keydown, keyup, blur, visibility change and focus events.

KeyboardEvent.code is used to identify physical key positions.

## Movement Behavior

- Simultaneous key presses are supported.
- Opposing movement inputs cancel each other.
- Equivalent WASD and arrow key inputs are supported.
- Repeated key presses do not create duplicate state.
- Diagonal movement is normalized by the authoritative simulation.
- Keyboard movement does not determine avatar orientation.

## Focus Management

Pressed keys are cleared when the browser loses focus, the document becomes hidden or an editable interface control receives focus.

Browser shortcuts remain available.

Keyboard movement is suppressed while typing into supported interface fields.

## Multiplayer Integration

Movement is transmitted as two signed 8-bit values.

Mouse aiming remains an independent unsigned 16-bit value.

No changes to the multiplayer input protocol are required.

## Implementation Files

- `client/input/keyboard.ts`
- `client/template-main.ts`
- `tests/input/keyboard.test.mjs`

## Future Extensions

The input system will eventually support interaction, sprinting, reloading, weapon selection and inventory controls.

Gamepad and touchscreen movement are not currently implemented by the dedicated keyboard tracker.