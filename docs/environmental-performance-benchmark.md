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

## Environmental Benchmark Results

Pending local benchmark execution.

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