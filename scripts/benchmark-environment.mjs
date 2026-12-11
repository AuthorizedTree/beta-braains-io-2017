
import assert from "node:assert/strict";

import {
    readFileSync,
    writeFileSync,
    mkdirSync
} from "node:fs";

import { performance } from "node:perf_hooks";

import os from "node:os";

import {
    createTestPhysicsWorld
} from "./lib/test-physics-world.mjs";

import {
    createEnvironmentState
} from "../src/environment/object-state.ts";

import {
    createEnvironmentBodies
} from "../src/physics/object-physics.ts";

import {
    createEnvironmentRenderObjects
} from "../src/environment/object-render-state.ts";

import {
    createHiddenItemSlots,
    updateHiddenItemCoverage
} from "../src/loot/hidden-item-slots.ts";



const SCALE = 30;

const TICK_RATE = 20;

const TICK_BUDGET_MS = 1000 / TICK_RATE;

const PLAYER_RADIUS = 20;

const PLAYER_SPEED = 180;

const WORLD_WIDTH = 3904;
const WORLD_HEIGHT = 3648;

const QUICK = process.argv.includes("--quick");

const WARMUP_TICKS = QUICK ? 40 : 120;

const MEASURED_TICKS = QUICK ? 120 : 600;

const REPETITIONS = QUICK ? 1 : 3;

const INPUT_FILE =
    ".moddio/two-houses-movable-objects.json";

const OUTPUT_FILE = QUICK
    ? ".moddio/environment-benchmark-quick.json"
    : ".moddio/environment-benchmark.json";

const SCENARIOS = [
    {
        name: "baseline-16",
        players: 16,
        objects: 0
    },

    {
        name: "small-8",
        players: 8,
        objects: 44
    },

    {
        name: "standard-32",
        players: 32,
        objects: 44
    },

    {
        name: "large-64",
        players: 64,
        objects: 44
    },

    {
        name: "maximum-80",
        players: 80,
        objects: 44
    },

    {
        name: "extended-100",
        players: 80,
        objects: 100
    },

    {
        name: "extreme-200",
        players: 80,
        objects: 200
    },

    {
        name: "historical-32",
        players: 32,
        objects: 44,
        historical: true
    },

    {
        name: "historical-80",
        players: 80,
        objects: 44,
        historical: true
    }
];

function loadHistoricalPlacements() {
    const report = JSON.parse(
        readFileSync(INPUT_FILE, "utf8")
    );

    assert.equal(
        report.mapId,
        "two-houses"
    );

    assert.ok(
        Array.isArray(report.placements)
    );

    assert.equal(
        report.placements.length,
        44
    );

    return report.placements;
}

const historicalPlacements =
    loadHistoricalPlacements();

function createBenchmarkPlacements(scenario) {
    if (scenario.historical) {
        return structuredClone(
            historicalPlacements
        );
    }

    const placements = [];

    for (let i = 0; i < scenario.objects; i++) {
        // Reuse real recovered object configurations.
        const original = historicalPlacements[
            i % historicalPlacements.length
        ];

        // Controlled, evenly spaced test layout.
        const column = i % 16;

        const row = Math.floor(i / 16);

        const centerX = 240 + column * 224;

        const centerY = 240 + row * 224;

        const angle = original.angle;

        const cos = Math.cos(angle);

        const sin = Math.sin(angle);

        // Preserve the original Tiled bottom-left
        // origin convention.
        const originX =
            centerX -
            original.width / 2 * cos -
            original.height / 2 * sin;

        const originY =
            centerY -
            original.width / 2 * sin +
            original.height / 2 * cos;

        placements.push({
            ...original,

            instanceId: `two-houses:${i + 1}`,

            historicalId: i + 1,

            originX,
            originY,

            centerX,
            centerY
        });
    }

    return placements;
}

function createBoundaries(world, geometry) {
    const boundaries = world.createBody({
        type: "static"
    });

    const thickness = 64;

    const rectangles = [
        // Left.
        {
            x: -thickness,
            y: 0,
            width: thickness,
            height: WORLD_HEIGHT
        },

        // Right.
        {
            x: WORLD_WIDTH,
            y: 0,
            width: thickness,
            height: WORLD_HEIGHT
        },

        // Top.
        {
            x: -thickness,
            y: -thickness,
            width: WORLD_WIDTH + thickness * 2,
            height: thickness
        },

        // Bottom.
        {
            x: -thickness,
            y: WORLD_HEIGHT,
            width: WORLD_WIDTH + thickness * 2,
            height: thickness
        }
    ];

    for (const rectangle of rectangles) {
        boundaries.createFixture(
            geometry.Box(
                rectangle.width / 2 / SCALE,

                rectangle.height / 2 / SCALE,

                geometry.Vec2(
                    (
                        rectangle.x +
                        rectangle.width / 2
                    ) / SCALE,

                    (
                        rectangle.y +
                        rectangle.height / 2
                    ) / SCALE
                ),

                0
            ),

            {
                friction: 0,
                restitution: 0
            }
        );
    }
}

function createPlayerSpawns(count, objects) {
    const spawns = [];

    function trySpawn(x, y, direction) {
        const margin = PLAYER_RADIUS + 4;

        // Stay inside the benchmark world.
        if (
            x < margin ||
            x > WORLD_WIDTH - margin ||
            y < margin ||
            y > WORLD_HEIGHT - margin
        ) {
            return false;
        }

        // Avoid initial player-to-player overlap.
        if (
            spawns.some(spawn =>
                Math.hypot(
                    x - spawn.x,
                    y - spawn.y
                ) < PLAYER_RADIUS * 2 + 4
            )
        ) {
            return false;
        }

        // Use conservative bounding circles
        // to avoid initial object overlap.
        if (
            objects.some(object => {
                const objectRadius = Math.hypot(
                    object.collisionWidth,
                    object.collisionHeight
                ) / 2;

                return Math.hypot(
                    x - object.x,
                    y - object.y
                ) < objectRadius + margin;
            })
        ) {
            return false;
        }

        spawns.push({
            x,
            y,
            direction
        });

        return true;
    }

    // Place players near debris wherever possible.
    // They will initially move toward those objects.
    for (const object of objects) {
        if (spawns.length >= count) {
            break;
        }

        const objectRadius = Math.hypot(
            object.collisionWidth,
            object.collisionHeight
        ) / 2;

        const offset =
            objectRadius + PLAYER_RADIUS + 12;

        if (
            !trySpawn(
                object.x - offset,
                object.y,
                1
            )
        ) {
            trySpawn(
                object.x + offset,
                object.y,
                -1
            );
        }
    }

    // Allocate remaining players using a
    // deterministic grid of safe positions.
    for (
        let y = 100;
        y < WORLD_HEIGHT - 100 &&
        spawns.length < count;
        y += 80
    ) {
        for (
            let x = 100;
            x < WORLD_WIDTH - 100 &&
            spawns.length < count;
            x += 80
        ) {
            trySpawn(
                x,
                y,
                1
            );
        }
    }

    assert.equal(
        spawns.length,
        count,

        "Unable to allocate all benchmark players"
    );

    return spawns;
}

function createBenchmarkWorld(scenario) {
    const {
        world,
        geometry
    } = createTestPhysicsWorld();

    createBoundaries(world, geometry);

    const placements =
        createBenchmarkPlacements(scenario);

    const environment = createEnvironmentState(
        "two-houses",
        placements
    );

    const bodyCount = createEnvironmentBodies(
        world,

        geometry,

        environment,

        SCALE
    );

    assert.equal(
        bodyCount,
        scenario.objects
    );

    const initialObjects =
        createEnvironmentRenderObjects(
            environment,
            world,
            SCALE
        );

    const hiddenItemSlots =
        createHiddenItemSlots(environment);

    assert.equal(
        Object.keys(hiddenItemSlots).length,
        scenario.objects
    );

    updateHiddenItemCoverage(
        hiddenItemSlots,
        initialObjects
    );

    const spawns = createPlayerSpawns(
        scenario.players,
        initialObjects
    );

    const players = spawns.map(spawn => {
        const body = world.createBody({
            type: "dynamic",

            position: geometry.Vec2(
                spawn.x / SCALE,
                spawn.y / SCALE
            ),

            fixedRotation: true,

            linearDamping: 0,

            bullet: false
        });

        body.createFixture(
            geometry.Circle(
                PLAYER_RADIUS / SCALE
            ),

            {
                density: 2,

                friction: 0.2,

                restitution: 0
            }
        );

        return {
            body,

            id: world.idOf(body),

            direction: spawn.direction
        };
    });

    return {
        world,
        geometry,
        environment,
        hiddenItemSlots,
        initialObjects,
        players
    };
}

function runBenchmarkTick(context, tick) {
    const {
        world,
        geometry,
        environment,
        hiddenItemSlots,
        players
    } = context;

    const start = performance.now();

    // ---------------------------------------
    // Stage 1: Player movement inputs.
    // ---------------------------------------

    const phase = Math.floor(tick / 40) % 6;

    for (const player of players) {
        let moveX = 0;
        let moveY = 0;

        switch (phase) {
            case 0:
                moveX = player.direction;
                break;

            case 1:
                moveX = -player.direction;
                break;

            case 2:
                moveY = 1;
                break;

            case 3:
                moveY = -1;
                break;

            case 4:
                moveX = player.direction;
                break;

            case 5:
                // Neutral input.
                break;
        }

        player.body.setLinearVelocity(
            geometry.Vec2(
                moveX * PLAYER_SPEED / SCALE,

                moveY * PLAYER_SPEED / SCALE
            )
        );
    }

    const afterInput = performance.now();

    // ---------------------------------------
    // Stage 2: Physical world advancement.
    // ---------------------------------------

    world.step(
        1 / TICK_RATE,
        8,
        3
    );

    const afterPhysics = performance.now();

    // ---------------------------------------
    // Stage 3: Authoritative object transforms.
    // ---------------------------------------

    const hasLoot =
        Object.keys(hiddenItemSlots).length > 0;

    const coverageObjects = hasLoot
        ? createEnvironmentRenderObjects(
            environment,
            world,
            SCALE
        )
        : [];

    const afterTransforms = performance.now();

    // ---------------------------------------
    // Stage 4: Hidden item coverage.
    // ---------------------------------------

    if (hasLoot) {
        updateHiddenItemCoverage(
            hiddenItemSlots,
            coverageObjects
        );
    }

    const afterCoverage = performance.now();

    // ---------------------------------------
    // Stage 5: Prepare a render-state payload.
    // ---------------------------------------

    const bodies = players.map(player => {
        const position =
            player.body.getPosition();

        return {
            id: player.id,

            x: position.x,

            y: position.y,

            a: player.body.getAngle()
        };
    });

    const environmentObjects =
        createEnvironmentRenderObjects(
            environment,

            world,

            SCALE
        );

    const renderPacket = {
        mapId: "two-houses",

        tick: tick + 1,

        bodies,

        environmentObjects
    };

    const end = performance.now();

    return {
        inputMs:
            afterInput - start,

        physicsMs:
            afterPhysics - afterInput,

        transformsMs:
            afterTransforms - afterPhysics,

        coverageMs:
            afterCoverage - afterTransforms,

        renderMs:
            end - afterCoverage,

        totalMs:
            end - start,

        renderPacket
    };
}

function summarize(samples) {
    assert.ok(samples.length > 0);

    for (const sample of samples) {
        assert.ok(
            Number.isFinite(sample) &&
            sample >= 0
        );
    }

    const sorted = [...samples].sort(
        (a, b) => a - b
    );

    function percentile(p) {
        const index = Math.max(
            0,

            Math.ceil(
                p / 100 * sorted.length
            ) - 1
        );

        return sorted[index];
    }

    const average =
        sorted.reduce(
            (sum, value) => sum + value,

            0
        ) / sorted.length;

    const middle = Math.floor(
        sorted.length / 2
    );

    const median =
        sorted.length % 2 === 0
            ? (
                sorted[middle - 1] +
                sorted[middle]
            ) / 2
            : sorted[middle];

    return {
        count: sorted.length,

        minimum: sorted[0],

        average,

        median,

        p95: percentile(95),

        p99: percentile(99),

        maximum: sorted.at(-1)
    };
}

function classifyPerformance(p95) {
    if (p95 <= 5) {
        return "EXCELLENT";
    }

    if (p95 <= 10) {
        return "GOOD";
    }

    if (p95 <= 25) {
        return "INVESTIGATE";
    }

    if (p95 <= 50) {
        return "LIMITED HEADROOM";
    }

    return "OVER BUDGET";
}

function inspectBenchmarkState(
    context,
    renderPacket,
    scenario
) {
    const objects =
        renderPacket.environmentObjects;

    assert.equal(
        objects.length,

        scenario.objects
    );

    assert.equal(
        renderPacket.bodies.length,

        scenario.players
    );

    let maximumDisplacement = 0;

    for (let i = 0; i < objects.length; i++) {
        const object = objects[i];

        const initial =
            context.initialObjects[i];

        assert.equal(
            object.id,

            initial.id
        );

        assert.equal(
            object.bodyId,

            initial.bodyId
        );

        for (
            const value of [
                object.x,
                object.y,
                object.rotationCos,
                object.rotationSin
            ]
        ) {
            assert.ok(
                Number.isFinite(value),

                `Invalid object transform: ${object.id}`
            );
        }

        const rotationLength = Math.hypot(
            object.rotationCos,

            object.rotationSin
        );

        assert.ok(
            Math.abs(rotationLength - 1) < 0.000001
        );

        const displacement = Math.hypot(
            object.x - initial.x,

            object.y - initial.y
        );

        maximumDisplacement = Math.max(
            maximumDisplacement,

            displacement
        );
    }

    for (const body of renderPacket.bodies) {
        assert.ok(Number.isFinite(body.x));

        assert.ok(Number.isFinite(body.y));

        assert.ok(Number.isFinite(body.a));
    }

    const slots = Object.values(
        context.hiddenItemSlots
    );

    assert.equal(
        slots.length,

        scenario.objects
    );

    for (const slot of slots) {
        const source =
            context.environment[slot.sourceObjectId];

        assert.ok(source);

        // Historical item positions must
        // remain independent of debris movement.
        assert.equal(slot.x, source.initialX);

        assert.equal(slot.y, source.initialY);

        assert.equal(
            typeof slot.covered,

            "boolean"
        );
    }

    const exposedCount = slots.filter(
        slot => !slot.covered
    ).length;

    return {
        maximumDisplacement,
        exposedCount
    };
}

function benchmarkScenario(scenario) {
    console.log("");
    console.log(`Benchmarking: ${scenario.name}`);
    console.log(
        `Players: ${scenario.players}, ` +
        `Objects: ${scenario.objects}`
    );

    const stageNames = [
        "inputMs",
        "physicsMs",
        "transformsMs",
        "coverageMs",
        "renderMs",
        "totalMs"
    ];

    const samples = Object.fromEntries(
        stageNames.map(name => [name, []])
    );

    const repetitions = [];

    let maximumDisplacement = 0;

    let peakExposedSlots = 0;

    let stateBytes = 0;

    let renderPayloadBytes = 0;

    // Warm up the physics and JavaScript
    // execution paths using a separate world.
    {
        const warmup =
            createBenchmarkWorld(scenario);

        for (let i = 0; i < WARMUP_TICKS; i++) {
            runBenchmarkTick(warmup, i);
        }
    }

    // Each repetition starts independently.
    for (
        let repetition = 0;
        repetition < REPETITIONS;
        repetition++
    ) {
        const context =
            createBenchmarkWorld(scenario);

        const repetitionTimes = [];

        let lastPacket;

        for (
            let tick = 0;
            tick < MEASURED_TICKS;
            tick++
        ) {
            const measurement =
                runBenchmarkTick(
                    context,

                    tick
                );

            for (const name of stageNames) {
                samples[name].push(
                    measurement[name]
                );
            }

            repetitionTimes.push(
                measurement.totalMs
            );

            lastPacket =
                measurement.renderPacket;

            // Sample physical integrity
            // once per simulated second.
            if (
                tick % TICK_RATE === 0 ||
                tick === MEASURED_TICKS - 1
            ) {
                const inspection =
                    inspectBenchmarkState(
                        context,

                        lastPacket,

                        scenario
                    );

                maximumDisplacement = Math.max(
                    maximumDisplacement,

                    inspection.maximumDisplacement
                );

                peakExposedSlots = Math.max(
                    peakExposedSlots,

                    inspection.exposedCount
                );
            }
        }

        // Measure environmental JSON state size.
        // Serialization is intentionally outside
        // the timed simulation processing interval.
        const serializedState = JSON.stringify({
            environment: context.environment,

            hiddenItemSlots:
                context.hiddenItemSlots
        });

        stateBytes = Math.max(
            stateBytes,

            Buffer.byteLength(
                serializedState,
                "utf8"
            )
        );

        renderPayloadBytes = Math.max(
            renderPayloadBytes,

            Buffer.byteLength(
                JSON.stringify(lastPacket),
                "utf8"
            )
        );

        const stats =
            summarize(repetitionTimes);

        repetitions.push({
            repetition: repetition + 1,

            ...stats
        });

        console.log(
            `  Repetition ${repetition + 1}: ` +
            `average=${stats.average.toFixed(4)} ms, ` +
            `p95=${stats.p95.toFixed(4)} ms`
        );
    }

    const timings = Object.fromEntries(
        stageNames.map(name => [
            name,
            summarize(samples[name])
        ])
    );

    const total = timings.totalMs;

    const overBudgetTicks = samples.totalMs
        .filter(value =>
            value > TICK_BUDGET_MS
        ).length;

    const result = {
        name: scenario.name,

        layout: scenario.historical
            ? "historical"
            : "synthetic",

        players: scenario.players,

        objects: scenario.objects,

        hiddenItemSlots: scenario.objects,

        maximumCoverageComparisons:
            scenario.objects * scenario.objects,

        timings,

        repetitions,

        overBudgetTicks,

        overBudgetPercentage:
            overBudgetTicks / total.count * 100,

        p95BudgetUtilization:
            total.p95 / TICK_BUDGET_MS * 100,

        sampledMaximumDisplacement:
            maximumDisplacement,

        sampledPeakExposedSlots:
            peakExposedSlots,

        environmentStateBytes:
            stateBytes,

        renderPayloadBytes,

        assessment:
            classifyPerformance(total.p95)
    };

    if (
        scenario.objects > 0 &&
        maximumDisplacement < 0.01
    ) {
        console.warn(
            "WARNING: No meaningful environmental " +
            "movement was observed in sampled ticks."
        );
    }

    return result;
}

function run() {
    console.log("");
    console.log("Environmental Performance Benchmark");
    console.log("-----------------------------------");

    console.log(
        `Mode: ${QUICK ? "QUICK" : "FULL"}`
    );

    console.log(
        `Node.js: ${process.version}`
    );

    console.log(
        `CPU: ${os.cpus()[0]?.model ?? "Unknown"}`
    );

    console.log(
        `Tick budget: ${TICK_BUDGET_MS} ms`
    );

    const results =
        SCENARIOS.map(benchmarkScenario);

    console.log("");
    console.log("Simulation Performance");
    console.log("----------------------");

    console.table(
        results.map(result => ({
            Scenario: result.name,

            Players: result.players,

            Objects: result.objects,

            AvgMs:
                result.timings.totalMs.average
                    .toFixed(4),

            MedianMs:
                result.timings.totalMs.median
                    .toFixed(4),

            P95Ms:
                result.timings.totalMs.p95
                    .toFixed(4),

            P99Ms:
                result.timings.totalMs.p99
                    .toFixed(4),

            MaxMs:
                result.timings.totalMs.maximum
                    .toFixed(4),

            OverBudget:
                result.overBudgetTicks,

            BudgetPct:
                result.p95BudgetUtilization
                    .toFixed(2),

            Assessment:
                result.assessment
        }))
    );

    console.log("");
    console.log("Processing Cost Breakdown");
    console.log("-------------------------");

    console.table(
        results.map(result => ({
            Scenario: result.name,

            InputMs:
                result.timings.inputMs.average
                    .toFixed(4),

            PhysicsMs:
                result.timings.physicsMs.average
                    .toFixed(4),

            TransformMs:
                result.timings.transformsMs.average
                    .toFixed(4),

            CoverageMs:
                result.timings.coverageMs.average
                    .toFixed(4),

            RenderMs:
                result.timings.renderMs.average
                    .toFixed(4)
        }))
    );

    console.log("");
    console.log("Environmental State and Activity");
    console.log("--------------------------------");

    console.table(
        results.map(result => ({
            Scenario: result.name,

            Slots: result.hiddenItemSlots,

            MaxComparisons:
                result.maximumCoverageComparisons,

            StateBytes:
                result.environmentStateBytes,

            RenderBytes:
                result.renderPayloadBytes,

            MaxDisplacement:
                result.sampledMaximumDisplacement
                    .toFixed(2),

            PeakExposed:
                result.sampledPeakExposedSlots
        }))
    );

    const report = {
        generatedAt: new Date().toISOString(),

        mode: QUICK ? "quick" : "full",

        system: {
            node: process.version,

            platform: os.platform(),

            architecture: os.arch(),

            cpu: os.cpus()[0]?.model ?? null,

            logicalProcessors:
                os.cpus().length,

            memoryBytes:
                os.totalmem()
        },

        configuration: {
            physicsScale: SCALE,

            tickRate: TICK_RATE,

            tickBudgetMs: TICK_BUDGET_MS,

            worldWidth: WORLD_WIDTH,

            worldHeight: WORLD_HEIGHT,

            warmupTicks: WARMUP_TICKS,

            measuredTicks: MEASURED_TICKS,

            repetitions: REPETITIONS
        },

        results
    };

    mkdirSync(".moddio", {
        recursive: true
    });

    writeFileSync(
        OUTPUT_FILE,

        JSON.stringify(report, null, 2),

        "utf8"
    );

    const budgetExceeded = results.filter(
        result =>
            result.timings.totalMs.p95 >
            TICK_BUDGET_MS
    );

    console.log("");
    console.log(`Report: ${OUTPUT_FILE}`);

    if (budgetExceeded.length > 0) {
        console.warn(
            "WARNING: P95 tick budget exceeded in:"
        );

        for (const result of budgetExceeded) {
            console.warn(`- ${result.name}`);
        }
    }

    console.log(
        "Benchmark completed. " +
        "Review timing results and warnings."
    );
}

run();
