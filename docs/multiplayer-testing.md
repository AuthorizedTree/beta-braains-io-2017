# Multiplayer Gameplay Testing

## Environment

- Modd.io SDK: 0.13.4
- Physics engine: Planck.js
- Simulation frequency: 20 Hz
- Maximum configured players: 32
- Initial map: Fortress V1
- World dimensions: 3200 × 3200 pixels
- Physics scale: 30 pixels per metre
- Player collision radius: 20 pixels

## Manual Test Checklist

- [ ] Multiple independent browser clients can connect.
- [ ] Players spawn at distinct locations.
- [ ] Human sprites render correctly.
- [ ] Player labels are visible.
- [ ] Player movement synchronizes between clients.
- [ ] Diagonal movement is normalized.
- [ ] Characters rotate according to movement.
- [ ] Stationary characters retain their facing direction.
- [ ] Each camera follows its local player.
- [ ] Player-to-player collisions work.
- [ ] Environmental collisions work.
- [ ] Building entrances remain accessible.
- [ ] Transportation roadway remains accessible.
- [ ] Disconnected players are removed.
- [ ] Players can reconnect.
- [ ] Spawn slots become available after disconnection.
- [ ] No recurring browser console errors.
- [ ] Static sprite assets load successfully.
- [ ] Developer map preview remains functional.

## Known Limitations

- Mouse aiming is not implemented.
- Player usernames are temporary identifiers.
- Character orientation is currently client-side visual state.
- Environmental collision geometry is provisional.
- Dynamic furniture and debris physics are not implemented.
- Truck transportation and matchmaking are not implemented.
- Persistent player accounts and inventory are not implemented.
- Configured room capacity has not yet been fully load-tested.

## Automated Verification

Run:

`npm run test:unit`

`npm run validate:fortress`

`npx tsc --noEmit`

`npx moddio test`

Record actual test results after completing verification.