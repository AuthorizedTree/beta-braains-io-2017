# Simulation Performance Baselines

## Phase 5 — Advanced Player Controls

Development milestone: v0.5.0

### Configuration

- Simulation version: 3
- Simulation frequency: 20 Hz
- Encoded input size: 7 bytes
- Configured maximum players: 32

### Step 5.11 Measurements

| Metric | Result |
|---|---:|
| Compared frame hashes | 18,182 |
| Frame hash mismatches | 0 |
| Simulation cost per tick with 16 players | 0.043 ms |
| Rollback cost | 0.509 ms |
| Simulation state size | 73,216 bytes |
| Join snapshot size | 69,848 bytes |
| Upload bandwidth per client with 8 players | 39 B/s |
| Download bandwidth per client with 8 players | 311 B/s |

### Browser Verification

- Independent browser clients: 2
- Multiplayer input checks passed: 10
- Uncaught browser errors: 0

### Future Comparisons

These measurements provide a baseline for evaluating additional physics bodies, movable objects, zombie entities, weapons, projectiles and inventory systems.

Performance measurements may vary between executions and hardware configurations.

The current results do not establish maximum production server capacity.