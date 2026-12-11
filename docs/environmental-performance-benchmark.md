# Environmental Simulation Performance Benchmark

## Objective

Measure environmental physics scalability under increasing player counts, movable object counts and hidden item coverage workloads.

## Benchmark Configuration

- Physics scale: 30 pixels per metre
- Simulation tick rate: 20 Hz
- Tick processing budget: 50 milliseconds
- Benchmark arena: 3904 by 3648 pixels
- Player movement speed: 180 pixels per second
- Player collision radius: 20 pixels

## Benchmark Scenarios

| Scenario | Players | Objects |
|---|---:|---:|
| Baseline | 16 | 0 |
| Small session | 8 | 44 |
| Standard session | 32 | 44 |
| Large session | 64 | 44 |
| Maximum-capacity scenario | 80 | 44 |
| Extended debris stress | 80 | 100 |
| Extreme debris stress | 80 | 200 |
| Historical layout | 32 | 44 |
| Historical layout | 80 | 44 |

Synthetic scenarios reuse recovered historical object definitions, dimensions and rotations.

Historical scenarios preserve the original recovered Two Houses object placements.

## Measurement Stages

1. Player movement input processing.
2. Planck.js physical world advancement.
3. Environmental transform extraction.
4. Hidden item coverage calculation.
5. Render-state preparation.

## Statistical Measurements

- Minimum processing time
- Average processing time
- Median processing time
- 95th-percentile processing time
- 99th-percentile processing time
- Maximum processing time
- Number of ticks exceeding the tick budget

## Benchmark Methodology

The full benchmark performs 120 warmup ticks per scenario and three independent repetitions of 600 measured ticks.

Warmup and measured repetitions use separate physics worlds.

Physical integrity and hidden item location checks are sampled throughout the measured simulation.

Validation assertions and JSON serialization are excluded from the measured tick processing intervals.

## Hidden Item Coverage Complexity

The existing coverage algorithm has worst-case complexity O(S × N), where S is the number of hidden item slots and N is the number of movable objects.

Spatial partitioning may be considered if profiling identifies coverage calculations as a significant bottleneck.

## Development Commands

`npm run benchmark:environment:quick`

`npm run benchmark:environment`

`npm run test:simulation`

## Generated Reports

- `.moddio/environment-benchmark-quick.json`
- `.moddio/environment-benchmark.json`

Generated benchmark reports include system information, timing statistics, environmental activity measurements and JSON payload sizes.

## Previous SDK Baseline

- Average tick cost: 0.043 ms at 16 players
- Rollback cost: 0.505 ms
- State size: 73,248 bytes
- Late-join snapshot: 69,880 bytes
- Deterministic synchronization mismatches: 0

## Phase 6 Final SDK Baseline

- Simulation version: 6
- Tick rate: 20 Hz
- Network input size: 7 bytes
- Average tick cost at 16 players: 0.047 ms
- Rollback cost: 0.534 ms
- State cloning cost: 0.399 ms
- State size: 73,248 bytes
- Late-join snapshot: 69,880 bytes
- Upload per client at 8 players: 39 B/s
- Download per client at 8 players: 311 B/s
- Client sessions tested: 11
- Simulation frames: 2,010
- Frame hashes compared: 18,182
- Synchronization mismatches: 0
- Node.js V8 determinism: PASS
- Additional JavaScript engines: Not yet tested

## Environmental Benchmark Results

Benchmark date: December 11, 2026

### Testing Hardware

- CPU: AMD Ryzen 7 9800X3D
- Node.js: v24.24.0
- Simulation frequency: 20 Hz
- Tick processing budget: 50 ms

### Full Benchmark Results

| Scenario | Players | Objects | Average (ms) | P95 (ms) | P99 (ms) |
|---|---:|---:|---:|---:|---:|
| baseline-16 | 16 | 0 | 0.0142 | 0.0373 | 0.1070 |
| small-8 | 8 | 44 | 0.0530 | 0.1179 | 0.2341 |
| standard-32 | 32 | 44 | 0.0947 | 0.1923 | 0.3272 |
| large-64 | 64 | 44 | 0.1253 | 0.2272 | 0.3222 |
| maximum-80 | 80 | 44 | 0.1439 | 0.2462 | 0.3742 |
| extended-100 | 80 | 100 | 0.2542 | 0.4403 | 0.6114 |
| extreme-200 | 80 | 200 | 0.3747 | 0.5342 | 0.6829 |
| historical-32 | 32 | 44 | 0.0621 | 0.1285 | 0.1689 |
| historical-80 | 80 | 44 | 0.1112 | 0.2153 | 0.3216 |

### Benchmark Summary

- Completed scenarios: 9
- Total measured ticks: 16,200
- Over-budget ticks: 0
- Highest observed P95 processing time: 0.5342 ms
- Highest observed individual tick cost: 1.3506 ms
- Maximum simulated player count: 80
- Maximum movable object count: 200
- All scenarios received the EXCELLENT assessment.

### Historical 80-Player Scenario

- Historical environmental objects: 44
- Hidden item locations: 44
- Average tick processing time: 0.1112 ms
- P95 processing time: 0.2153 ms
- P95 budget utilization: 0.43%
- Environmental JSON state size: 22,794 bytes
- Render JSON payload size: 19,375 bytes
- Sampled maximum displacement: 847.15 pixels
- Sampled peak exposed loot locations: 41

### Optimization Decision

No immediate environmental physics optimization is required for the tested workloads.

The existing hidden item coverage algorithm remains unchanged.

Spatial partitioning, transform caching and allocation reduction will be reconsidered after additional gameplay systems are introduced and production workloads are measured.

These results describe standalone environmental benchmarks and do not establish production multiplayer server capacity.

## Limitations

The standalone benchmark uses outer world boundaries rather than the complete historical destination-map collision geometry.

The benchmark does not include the full Modd.io multiplayer networking or rollback system.

Render-state preparation is measured, but browser Canvas rendering is not.

JSON payload measurements are not actual compressed network bandwidth measurements.

The 64-player and 80-player scenarios do not modify the existing Fortress player limit or establish production multiplayer capacity.

Performance thresholds are provisional development guidelines and are not hardware-independent unit test assertions.

## Implementation

- `scripts/benchmark-environment.mjs`
- `package.json`