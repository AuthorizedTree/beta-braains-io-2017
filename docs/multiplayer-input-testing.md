# Multiplayer Input Synchronization Testing

## Objective

Verify actual multiplayer synchronization of keyboard movement, independent mouse aiming, remote avatar orientation and mouse button input.

## Testing Architecture

The browser test launches two independent Chromium browser contexts using Playwright.

Both clients connect to the same local Modd.io Fortress room.

One client performs gameplay input actions while the other observes the resulting synchronized player state.

## Developer Inspection Mode

Enable local input inspection using:

`http://127.0.0.1:8787/?inputDebug=1`

The inspection snapshot exposes player movement, position, synchronized aim, visual aim, mouse button held states and press sequences.

Inspection mode is restricted to localhost and 127.0.0.1 and is disabled during normal gameplay.

## Automated Browser Checks

1. Independent multiplayer connections
2. Stationary mouse aiming
3. Independent keyboard movement and aiming
4. Remote visual rotation convergence
5. Rotation boundary synchronization
6. Primary mouse button synchronization
7. Independent secondary mouse button input
8. Quick-click preservation
9. Blur-event input reset
10. Player disconnection

## Execution

Start the development server in one terminal:

`npm run dev`

Run the multiplayer browser test in another terminal:

`npm run test:multiplayer-input`

Browser artifacts are written to:

`.moddio/input-test/`

## Existing Testing Systems

The existing unit tests, deterministic simulation tests and Modd.io browser movement scenarios remain unchanged.

## Limitations

- Automated tests verify client-observed synchronized state rather than directly inspecting the authoritative server.
- Remote visual rotation convergence does not independently prove shortest-path rotation.
- Synthetic blur testing supplements manual operating-system focus-loss testing.
- Quick-click testing does not guarantee that every individual input event is delivered under all network conditions.
- Actual weapon mechanics, attack cooldowns, projectiles and damage remain outside Phase 5.

## Multiplayer Configuration

- Simulation version: 3
- Simulation frequency: 20 Hz
- Encoded input size: 7 bytes
- Configured room capacity: 32 players

The browser test uses two clients and does not constitute a full-capacity multiplayer load test.