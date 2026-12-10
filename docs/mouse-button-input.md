# Mouse Button Input System

## Objective

Establish independent mouse button input tracking for future combat and weapon mechanics.

## Supported Inputs

- Left mouse button: Primary attack input.
- Right mouse button: Reserved secondary action.
- Mouse movement: Independent aiming.
- Keyboard movement: Independent player movement.

## Input Architecture

The mouse button tracker stores held button states and unsigned 8-bit press sequence counters.

Held states indicate whether a mouse button is currently pressed.

Press sequence counters increment on new button presses and wrap after 255.

Sequence counters allow short clicks to remain observable between input samples.

## Focus Management

Held buttons are cleared when the browser loses focus, the document becomes hidden or the cursor leaves the gameplay canvas.

Press sequence counters are preserved during focus-loss resets.

The browser context menu is disabled inside the gameplay canvas.

## Multiplayer Protocol

- Simulation version: 3
- Movement: Two signed 8-bit values
- Aiming: One unsigned 16-bit value
- Mouse press sequences: Two unsigned 8-bit values
- Button flags: Boost, fire and secondary
- Expected encoded input size: 7 bytes

## Implementation Files

- `client/input/mouse-buttons.ts`
- `client/template-main.ts`
- `src/players/player-state.ts`
- `sim.ts`
- `tests/input/mouse-buttons.test.mjs`

## Future Weapon Integration

Automatic weapons can use the synchronized held state.

Semi-automatic weapons and melee attacks can use changes in press sequence counters.

Future attack processing must handle counter wrapping, reconnects, respawns, weapon cooldowns and input validation.

Sequence counters represent input intent rather than confirmed weapon attacks.

Exact click-time aiming and guaranteed delivery of every individual click are not implemented by this input system alone.

All actual combat calculations must occur in the authoritative simulation.

## Current Limitations

Weapons, projectiles, melee attacks, ammunition, damage and firing animations are not implemented yet.