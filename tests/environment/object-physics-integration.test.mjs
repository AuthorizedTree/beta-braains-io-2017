import {
    objectCoversItemSlot
} from "../../src/loot/hidden-item-slots.ts";

import test from "node:test";
import assert from "node:assert/strict";

import {
    createPushingLab
} from "../../scripts/lib/pushing-lab.mjs";

import {
    createEnvironmentRenderObjects
} from "../../src/environment/object-render-state.ts";

const SCALE = 30;

const WORLD_WIDTH = 900;
const WORLD_HEIGHT = 600;

const WALL_LEFT = 640;

const BOUNDARY_TOLERANCE = 5;

const RIGHT = [127, 0];
const LEFT = [-127, 0];
const UP = [0, -127];
const DOWN = [0, 127];
const NEUTRAL = [0, 0];

/**
 * Advance the laboratory by a fixed
 * number of simulation ticks.
 */
function advance(lab, ticks, inputs) {
    for (let i = 0; i < ticks; i++) {
        lab.step(inputs);
    }

    return lab.snapshot();
}

/**
 * Retrieve current physical object transforms.
 */
function readObjects(lab) {
    return createEnvironmentRenderObjects(
        lab.environment,
        lab.world,
        SCALE
    );
}

/**
 * Calculate the axis-aligned bounds of
 * a rotated rectangular collision fixture.
 */
function getBounds(object) {
    const halfWidth =
        object.collisionWidth / 2;

    const halfHeight =
        object.collisionHeight / 2;

    const extentX =
        Math.abs(object.rotationCos) * halfWidth +
        Math.abs(object.rotationSin) * halfHeight;

    const extentY =
        Math.abs(object.rotationSin) * halfWidth +
        Math.abs(object.rotationCos) * halfHeight;

    return {
        left: object.x - extentX,

        right: object.x + extentX,

        top: object.y - extentY,

        bottom: object.y + extentY
    };
}

/**
 * Assert valid numerical transforms.
 */
function assertValidTransform(object) {
    for (
        const key of [
            "x",
            "y",
            "rotationCos",
            "rotationSin",
            "width",
            "height",
            "collisionWidth",
            "collisionHeight"
        ]
    ) {
        assert.ok(
            Number.isFinite(object[key]),

            `${object.id}: invalid ${key}`
        );
    }

    assert.ok(object.collisionWidth > 0);
    assert.ok(object.collisionHeight > 0);

    const rotationLength = Math.hypot(
        object.rotationCos,

        object.rotationSin
    );

    assert.ok(
        Math.abs(rotationLength - 1) < 0.000001,

        `${object.id}: invalid rotation vector`
    );
}

/**
 * Verify that an object's entire rotated
 * collision rectangle stays inside the arena.
 */
function assertInsideWorld(object) {
    assertValidTransform(object);

    const bounds = getBounds(object);

    assert.ok(
        bounds.left >= -BOUNDARY_TOLERANCE,

        `${object.id}: crossed left boundary`
    );

    assert.ok(
        bounds.right <=
            WORLD_WIDTH + BOUNDARY_TOLERANCE,

        `${object.id}: crossed right boundary`
    );

    assert.ok(
        bounds.top >= -BOUNDARY_TOLERANCE,

        `${object.id}: crossed top boundary`
    );

    assert.ok(
        bounds.bottom <=
            WORLD_HEIGHT + BOUNDARY_TOLERANCE,

        `${object.id}: crossed bottom boundary`
    );
}

/**
 * Retrieve a hidden item location from
 * the laboratory snapshot.
 */
function findSlot(snapshot, sourceObjectId) {
    const slot = snapshot.hiddenItemSlots.find(
        slot =>
            slot.sourceObjectId === sourceObjectId
    );

    assert.ok(
        slot,

        `Missing hidden item slot: ${sourceObjectId}`
    );

    return slot;
}

test("supports sustained cooperative pushing by two players", () => {
    const lab = createPushingLab({
        includeWall: false,

        playerPositions: [
            { x: 240, y: 279 },
            { x: 240, y: 321 }
        ],

        cratePositions: [
            { x: 360, y: 300, gid: 129 }
        ]
    });

    const initial = readObjects(lab)[0];

    advance(lab, 40, [RIGHT, RIGHT]);

    const object = readObjects(lab)[0];

    assert.ok(
        object.x > initial.x + 50,

        `Insufficient cooperative displacement: ${
            object.x - initial.x
        }`
    );

    assertInsideWorld(object);
});

test("remains stable under sustained opposing player forces", () => {
    const lab = createPushingLab({
        includeWall: false,

        playerPositions: [
            { x: 240, y: 300 },
            { x: 480, y: 300 }
        ],

        cratePositions: [
            { x: 360, y: 300, gid: 129 }
        ]
    });

    const initial = readObjects(lab)[0];

    let maximumDisplacement = 0;

    for (let i = 0; i < 200; i++) {
        lab.step([RIGHT, LEFT]);

        const object = readObjects(lab)[0];

        assertInsideWorld(object);

        const displacement = Math.hypot(
            object.x - initial.x,

            object.y - initial.y
        );

        maximumDisplacement = Math.max(
            maximumDisplacement,

            displacement
        );
    }

    assert.ok(
        maximumDisplacement < 25,

        `Excessive opposing-force displacement: ${
            maximumDisplacement
        }`
    );
});

test("transfers pushing momentum through three environmental objects", () => {
    const lab = createPushingLab({
        includeWall: false,

        playerPositions: [
            { x: 230, y: 300 }
        ],

        cratePositions: [
            { x: 350, y: 300, gid: 129 },
            { x: 425, y: 300, gid: 129 },
            { x: 500, y: 300, gid: 129 }
        ]
    });

    const before = readObjects(lab);

    assert.equal(before.length, 3);

    advance(lab, 60, [RIGHT]);

    const after = readObjects(lab);

    for (let i = 0; i < after.length; i++) {
        assert.ok(
            after[i].x > before[i].x + 10,

            `${after[i].id}: no transferred movement`
        );

        assertInsideWorld(after[i]);
    }

    assert.ok(after[0].x < after[1].x);

    assert.ok(after[1].x < after[2].x);
});

test("prevents sustained player pushing from forcing debris through a wall", () => {
    const lab = createPushingLab({
        includeWall: true,

        playerPositions: [
            { x: 240, y: 300 }
        ],

        cratePositions: [
            { x: 360, y: 300, gid: 129 }
        ]
    });

    const initial = readObjects(lab)[0];

    for (let i = 0; i < 400; i++) {
        lab.step([RIGHT]);

        const object = readObjects(lab)[0];

        const bounds = getBounds(object);

        assert.ok(
            bounds.right <=
                WALL_LEFT + BOUNDARY_TOLERANCE,

            `Crate penetrated wall at tick ${i + 1}: ${
                bounds.right
            }`
        );

        assertInsideWorld(object);
    }

    const final = readObjects(lab)[0];

    // Confirm that the crate actually reached
    // the vicinity of the wall.
    assert.ok(final.x > initial.x + 100);

    assert.ok(
        getBounds(final).right >
            WALL_LEFT - 10
    );
});

test("keeps movable objects inside all four world boundaries", () => {
    const scenarios = [
        {
            name: "left",

            player: { x: 220, y: 300 },

            crate: { x: 100, y: 300 },

            input: LEFT
        },

        {
            name: "right",

            player: { x: 680, y: 300 },

            crate: { x: 800, y: 300 },

            input: RIGHT
        },

        {
            name: "top",

            player: { x: 450, y: 220 },

            crate: { x: 450, y: 100 },

            input: UP
        },

        {
            name: "bottom",

            player: { x: 450, y: 380 },

            crate: { x: 450, y: 500 },

            input: DOWN
        }
    ];

    for (const scenario of scenarios) {
        const lab = createPushingLab({
            includeWall: false,

            playerPositions: [
                scenario.player
            ],

            cratePositions: [
                {
                    ...scenario.crate,

                    gid: 129
                }
            ]
        });

        const initial = readObjects(lab)[0];

        for (let i = 0; i < 100; i++) {
            lab.step([scenario.input]);

            assertInsideWorld(
                readObjects(lab)[0]
            );
        }

        const final = readObjects(lab)[0];

        const displacement = Math.hypot(
            final.x - initial.x,

            final.y - initial.y
        );

        assert.ok(
            displacement > 25,

            `${scenario.name}: object was not sufficiently pushed`
        );
    }
});

test("maintains collision stability during a full-speed player approach", () => {
    const lab = createPushingLab({
        includeWall: false,

        playerPositions: [
            { x: 80, y: 300 }
        ],

        cratePositions: [
            { x: 360, y: 300, gid: 129 }
        ]
    });

    const initial = lab.snapshot();

    // Allow the player to approach at
    // maximum configured movement input.
    const approach = advance(
        lab,
        10,
        [RIGHT]
    );

    const approachDistance =
        approach.players[0].x -
        initial.players[0].x;

    assert.ok(
        approachDistance > 70,

        "Player did not approach at expected speed"
    );

    for (let i = 0; i < 55; i++) {
        lab.step([RIGHT]);

        const snapshot = lab.snapshot();

        const object = readObjects(lab)[0];

        assertInsideWorld(object);

        // In this centered scenario, the player
        // must not pass through the crate.
        assert.ok(
            snapshot.players[0].x < object.x,

            `Player crossed crate at tick ${i + 11}`
        );
    }

    const final = readObjects(lab)[0];

    assert.ok(
        final.x > initial.objects[0].x + 40,

        "Full-speed contact did not move the crate"
    );
});

test("maintains valid rotations during repeated off-center interactions", () => {
    const lab = createPushingLab({
        includeWall: false,

        playerPositions: [
            { x: 240, y: 276 }
        ],

        cratePositions: [
            { x: 360, y: 300, gid: 129 }
        ]
    });

    const initial = readObjects(lab)[0];

    const initialAngle = Math.atan2(
        initial.rotationSin,

        initial.rotationCos
    );

    let maximumRotation = 0;

    const phases = [
        { ticks: 30, input: RIGHT },
        { ticks: 15, input: LEFT },
        { ticks: 10, input: UP },
        { ticks: 20, input: RIGHT },
        { ticks: 10, input: DOWN },
        { ticks: 40, input: NEUTRAL }
    ];

    for (const phase of phases) {
        for (let i = 0; i < phase.ticks; i++) {
            lab.step([phase.input]);

            const object = readObjects(lab)[0];

            assertInsideWorld(object);

            const angle = Math.atan2(
                object.rotationSin,

                object.rotationCos
            );

            const difference = angle - initialAngle;

            // Normalize across the
            // negative/positive PI boundary.
            const rotation = Math.abs(
                Math.atan2(
                    Math.sin(difference),

                    Math.cos(difference)
                )
            );

            maximumRotation = Math.max(
                maximumRotation,

                rotation
            );
        }
    }

    assert.ok(
        maximumRotation > 0.05,

        "Expected measurable off-center rotation"
    );
});

test("allows moving environmental objects to settle after pushing stops", () => {
    const lab = createPushingLab({
        includeWall: false,

        playerPositions: [
            { x: 240, y: 300 }
        ],

        cratePositions: [
            { x: 360, y: 300, gid: 129 }
        ]
    });

    const moving = advance(
        lab,
        20,
        [RIGHT]
    );

    const movingSpeed =
        moving.physicsDiagnostics[0].speed;

    assert.ok(
        Number.isFinite(movingSpeed)
    );

    assert.ok(
        movingSpeed > 1,

        "Crate must be moving before settling"
    );

    const settled = advance(
        lab,
        100,
        [NEUTRAL]
    );

    const settledSpeed =
        settled.physicsDiagnostics[0].speed;

    assert.ok(
        Number.isFinite(settledSpeed)
    );

    assert.ok(
        settledSpeed < movingSpeed * 0.1,

        `Crate did not sufficiently slow: ${
            settledSpeed
        }`
    );

    assert.ok(
        settledSpeed < 1,

        "Crate did not settle below 1 px/s"
    );

    assertInsideWorld(
        readObjects(lab)[0]
    );
});

test("maintains six mixed physics profiles during a 1200-tick stress simulation", () => {
    const lab = createPushingLab({
        includeWall: true,

        playerPositions: [
            { x: 180, y: 220 },
            { x: 180, y: 380 }
        ],

        cratePositions: [
            // Vegetation.
            { x: 320, y: 220, gid: 183 },

            // Light furniture.
            { x: 430, y: 220, gid: 529 },

            // Standard wooden crate.
            { x: 540, y: 220, gid: 129 },

            // Furniture.
            { x: 320, y: 380, gid: 456 },

            // Heavy fixture.
            { x: 430, y: 380, gid: 296 },

            // Stone debris.
            { x: 540, y: 380, gid: 513 }
        ]
    });

    const initial = readObjects(lab);

    assert.equal(initial.length, 6);

    const phases = [
        [RIGHT, RIGHT],
        [LEFT, LEFT],
        [DOWN, UP],
        [RIGHT, RIGHT],
        [UP, DOWN],
        [LEFT, LEFT],
        [NEUTRAL, NEUTRAL]
    ];

    let maximumDisplacement = 0;

    for (let tick = 0; tick < 1200; tick++) {
        const phase = Math.floor(
            tick / 40
        ) % phases.length;

        lab.step(phases[phase]);

        const objects = readObjects(lab);

        assert.equal(objects.length, 6);

        for (let i = 0; i < objects.length; i++) {
            assertInsideWorld(objects[i]);

            const displacement = Math.hypot(
                objects[i].x - initial[i].x,

                objects[i].y - initial[i].y
            );

            maximumDisplacement = Math.max(
                maximumDisplacement,

                displacement
            );
        }

        // Periodically inspect diagnostic
        // measurements and hidden item state.
        if (tick % 20 === 0) {
            const snapshot = lab.snapshot();

            assert.equal(
                snapshot.physicsDiagnostics.length,

                6
            );

            assert.equal(
                snapshot.hiddenItemSlots.length,

                6
            );

            for (
                const diagnostic of
                snapshot.physicsDiagnostics
            ) {
                assert.ok(
                    Number.isFinite(diagnostic.mass)
                );

                assert.ok(diagnostic.mass > 0);

                assert.ok(
                    Number.isFinite(diagnostic.speed)
                );

                assert.ok(
                    Number.isFinite(
                        diagnostic.angularVelocity
                    )
                );
            }
        }
    }

    assert.equal(
        lab.snapshot().tick,

        1200
    );

    assert.ok(
        maximumDisplacement > 25,

        "Stress test did not produce sufficient interaction"
    );
});

test("updates hidden item coverage throughout a physical collision chain", () => {
    const lab = createPushingLab({
        includeWall: false,

        playerPositions: [
            { x: 240, y: 300 }
        ],

        cratePositions: [
            { x: 360, y: 300, gid: 129 },

            { x: 445, y: 300, gid: 129 }
        ]
    });

    const initial = lab.snapshot();

    const originalObjects = readObjects(lab);

    const firstId = originalObjects[0].id;

    const secondId = originalObjects[1].id;

    const firstSlot = findSlot(
        initial,
        firstId
    );

    const secondSlot = findSlot(
        initial,
        secondId
    );

    assert.equal(firstSlot.covered, true);
    assert.equal(secondSlot.covered, true);

    let observedReplacementCoverage = false;

    for (let i = 0; i < 70; i++) {
        lab.step([RIGHT]);

        const snapshot = lab.snapshot();

        const objects = readObjects(lab);

        const currentFirst = findSlot(
            snapshot,
            firstId
        );

        const currentSecond = findSlot(
            snapshot,
            secondId
        );

        // Hidden item positions must never move.
        assert.equal(
            currentFirst.x,
            firstSlot.x
        );

        assert.equal(
            currentFirst.y,
            firstSlot.y
        );

        assert.equal(
            currentSecond.x,
            secondSlot.x
        );

        assert.equal(
            currentSecond.y,
            secondSlot.y
        );

        const coveredByFirst =
            objectCoversItemSlot(
                currentSecond,

                objects[0]
            );

        const coveredBySource =
            objectCoversItemSlot(
                currentSecond,

                objects[1]
            );

        // Detect the first crate covering the
        // second crate's original loot location.
        if (
            coveredByFirst &&
            !coveredBySource
        ) {
            observedReplacementCoverage = true;

            assert.equal(
                currentSecond.covered,

                true
            );
        }
    }

    const final = lab.snapshot();

    assert.equal(
        findSlot(final, firstId).covered,

        false
    );

    assert.equal(
        findSlot(final, secondId).covered,

        false
    );

    assert.ok(
        observedReplacementCoverage,

        "Expected another crate to temporarily cover the second loot location"
    );
});

test("preserves historical placements and physical body identities during interactions", () => {
    const lab = createPushingLab({
        includeWall: true,

        playerPositions: [
            { x: 240, y: 300 }
        ],

        cratePositions: [
            { x: 360, y: 300, gid: 129 },

            { x: 445, y: 300, gid: 129 }
        ]
    });

    const originalEnvironment =
        structuredClone(lab.environment);

    const originalSnapshot =
        lab.snapshot();

    const originalSnapshotCopy =
        structuredClone(originalSnapshot);

    const originalObjects =
        readObjects(lab);

    advance(lab, 100, [RIGHT]);

    advance(lab, 40, [NEUTRAL]);

    const finalObjects =
        readObjects(lab);

    // Original authoritative placement data
    // and body references must remain intact.
    assert.deepEqual(
        lab.environment,

        originalEnvironment
    );

    assert.equal(
        finalObjects.length,

        originalObjects.length
    );

    for (let i = 0; i < finalObjects.length; i++) {
        const before = originalObjects[i];

        const after = finalObjects[i];

        assert.equal(after.id, before.id);

        assert.equal(
            after.bodyId,

            before.bodyId
        );

        assert.equal(
            after.definitionId,

            before.definitionId
        );

        assert.equal(after.width, before.width);

        assert.equal(after.height, before.height);

        assert.ok(
            lab.world.bodyOf(after.bodyId),

            `Missing physical body: ${after.bodyId}`
        );
    }

    // Previously returned snapshots should
    // remain unchanged after later simulation ticks.
    assert.deepEqual(
        originalSnapshot,

        originalSnapshotCopy
    );

    assert.ok(
        finalObjects[0].x >
            originalObjects[0].x + 25
    );
});

test("produces identical physical and loot results from repeated input sequences", () => {
    function runScenario() {
        const lab = createPushingLab({
            includeWall: true,

            playerPositions: [
                { x: 240, y: 279 },

                { x: 240, y: 321 }
            ],

            cratePositions: [
                { x: 360, y: 300, gid: 129 },

                { x: 445, y: 300, gid: 529 },

                { x: 530, y: 300, gid: 513 }
            ]
        });

        const phases = [
            {
                ticks: 40,

                inputs: [RIGHT, RIGHT]
            },

            {
                ticks: 20,

                inputs: [UP, DOWN]
            },

            {
                ticks: 20,

                inputs: [LEFT, LEFT]
            },

            {
                ticks: 40,

                inputs: [RIGHT, RIGHT]
            },

            {
                ticks: 60,

                inputs: [NEUTRAL, NEUTRAL]
            }
        ];

        const trace = [];

        for (const phase of phases) {
            for (let i = 0; i < phase.ticks; i++) {
                lab.step(phase.inputs);

                const snapshot = lab.snapshot();

                trace.push({
                    tick: snapshot.tick,

                    players: snapshot.players,

                    objects: readObjects(lab),

                    hiddenItemSlots:
                        snapshot.hiddenItemSlots,

                    physicsDiagnostics:
                        snapshot.physicsDiagnostics
                });
            }
        }

        return trace;
    }

    const first = runScenario();

    const second = runScenario();

    assert.equal(first.length, 180);

    assert.equal(second.length, 180);

    // Compare the complete sequence, not only
    // the final positions.
    assert.deepEqual(first, second);
});
