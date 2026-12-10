# Player Input Integration

## Objective

Establish a testable input pipeline connecting keyboard movement, mouse aiming, mouse button tracking and authoritative multiplayer player state.

## Client Input Systems

- `client/input/keyboard.ts`
- `client/input/mouse-tracker.ts`
- `client/input/mouse-buttons.ts`

These systems independently track keyboard movement, mouse position and mouse button state.

## Input Construction

The `buildPlayerInput()` function combines the independent input systems into a single multiplayer input object.

Implementation:

`client/input/player-input.ts`

## Authoritative Input Processing

The `applyPlayerInput()` function updates the authoritative player state.

Implementation:

`src/players/player-state.ts`

The simulation delegates incoming player input to this function through its `onInput()` handler.

## Multiplayer Protocol

- Simulation version: 3
- Simulation frequency: 20 Hz
- Movement: Two signed 8-bit values
- Aiming: One unsigned 16-bit value
- Mouse press sequences: Two unsigned 8-bit values
- Button flags: Boost, fire and secondary
- Encoded input size: 7 bytes

## Integration Testing

The integration test suite covers:

- Neutral input initialization
- Movement encoding and normalization
- Independent mouse aiming
- Mouse button held states
- Short click preservation
- Combined input processing
- Repeated input processing
- Press counter wrapping
- Input reset behavior
- Inactive player protection
- Independent player states
- Camera-aware aiming

Test file:

`tests/input/player-input-integration.test.mjs`

## Verification Commands

`npm run test:input`

`npm run test:unit`

`npm run typecheck`

`npm run test:simulation`

`npm run test:browser`

## Limitations

Integration tests verify shared input construction and processing logic.

Browser event delivery, actual network transport and multiplayer visual behavior require additional browser and simulation testing.

Mouse press sequences represent input intent rather than confirmed attacks. Weapon processing must handle sequence changes, wrapping, reconnects, cooldowns and validation.

Actual weapons, projectiles, ammunition and damage remain outside the current implementation.