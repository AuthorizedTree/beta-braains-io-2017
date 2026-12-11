
import test from "node:test";
import assert from "node:assert/strict";

import {
    createEnvironmentRenderObjects,
    getEnvironmentRenderAngle
} from "../../src/environment/object-render-state.ts";

import {
    createEnvironmentState
} from "../../src/environment/object-state.ts";

import {
    createEnvironmentBodies
} from "../../src/physics/object-physics.ts";

import {
    getObjectDefinition
} from "../../src/environment/object-registry.ts";

import {
    createSyncTestEnvironment,
    getSyncTestDefinition
} from "../../src/environment/environment-sync-fixture.ts";

import {
    createPushingLab
} from "../../scripts/lib/pushing-lab.mjs";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

const SCALE = 30;

function readObjects(lab) {
    return createEnvironmentRenderObjects(
        lab.environment,
        lab.world,
        SCALE
    );
}

function approximatelyEqual(
    actual,
    expected,
    tolerance = 0.000001
) {
    assert.ok(
        Math.abs(actual - expected) < tolerance,

        `Expected ${expected}, received ${actual}`
    );
}

// 1
test("produces an empty environmental render collection for Fortress", () => {
    const physics = createTestPhysicsWorld();

    const environment = createEnvironmentState(
        "fortress-v1"
    );

    assert.deepEqual(
        createEnvironmentRenderObjects(
            environment,
            physics.world,
            SCALE
        ),

        []
    );
});

// 2
test("skips environmental objects without initialized physics bodies", () => {
    const lab = createPushingLab();

    const environment =
        structuredClone(lab.environment);

    Object.values(environment)[0].body = null;

    assert.deepEqual(
        createEnvironmentRenderObjects(
            environment,
            lab.world,
            SCALE
        ),

        []
    );
});

// 3
test("exports stable identity and pixel-space body transforms", () => {
    const lab = createPushingLab();

    const object = readObjects(lab)[0];

    assert.equal(
        object.id,
        "two-houses:1"
    );

    assert.equal(
        object.definitionId,
        "two-houses-129"
    );

    assert.equal(object.gid, 129);

    assert.equal(object.width, 64);

    assert.equal(object.height, 64);

    approximatelyEqual(object.x, 360);

    approximatelyEqual(object.y, 300);

    assert.equal(
        object.bodyId,
        lab.objects[0].state.body
    );
});

// 4
test("handles equivalent angles across the rotation boundary", () => {
    const first = 179 * Math.PI / 180;

    const second = -179 * Math.PI / 180;

    const interpolated = {
        rotationCos:
            (Math.cos(first) +
                Math.cos(second)) / 2,

        rotationSin:
            (Math.sin(first) +
                Math.sin(second)) / 2
    };

    const angle =
        getEnvironmentRenderAngle(interpolated);

    approximatelyEqual(
        Math.abs(angle),
        Math.PI
    );
});

// 5
test("exports updated physical transforms after player pushing", () => {
    const lab = createPushingLab({
        playerPositions: [
            { x: 240, y: 278 }
        ]
    });

    const before = readObjects(lab)[0];

    let maximumRotation = 0;

    for (let i = 0; i < 40; i++) {
        lab.step([[127, 0]]);

        const object = readObjects(lab)[0];

        maximumRotation = Math.max(
            maximumRotation,

            Math.abs(
                getEnvironmentRenderAngle(object)
            )
        );
    }

    const after = readObjects(lab)[0];

    assert.equal(after.id, before.id);

    assert.equal(after.bodyId, before.bodyId);

    assert.ok(
        Math.hypot(
            after.x - before.x,
            after.y - before.y
        ) > 20
    );

    assert.ok(maximumRotation > 0.05);

    const position =
        lab.objects[0].body.getPosition();

    approximatelyEqual(
        after.x,
        position.x * SCALE
    );

    approximatelyEqual(
        after.y,
        position.y * SCALE
    );
});

// 6
test("does not mutate authoritative object state or previous render snapshots", () => {
    const lab = createPushingLab();

    const originalState =
        structuredClone(lab.environment);

    const first = readObjects(lab);

    const originalSnapshot =
        structuredClone(first);

    for (let i = 0; i < 40; i++) {
        lab.step([[127, 0]]);
    }

    const second = readObjects(lab);

    assert.deepEqual(
        lab.environment,
        originalState
    );

    assert.deepEqual(
        first,
        originalSnapshot
    );

    assert.notStrictEqual(
        first[0],
        second[0]
    );

    assert.notEqual(
        first[0].x,
        second[0].x
    );
});

// 7
test("exports environmental objects in deterministic order", () => {
    const lab = createPushingLab({
        cratePositions: [
            { x: 360, y: 300 },
            { x: 445, y: 300 }
        ]
    });

    const reversed = Object.fromEntries(
        Object.entries(lab.environment)
            .reverse()
    );

    const objects = createEnvironmentRenderObjects(
        reversed,
        lab.world,
        SCALE
    );

    assert.deepEqual(
        objects.map(object => object.id),

        [
            "two-houses:1",
            "two-houses:2"
        ]
    );
});

// 8
test("rejects missing initialized environmental bodies", () => {
    const lab = createPushingLab();

    assert.throws(
        () => createEnvironmentRenderObjects(
            lab.environment,

            {
                bodyOf() {
                    return undefined;
                }
            },

            SCALE
        ),

        /Missing environmental body/
    );
});

// 9
test("rejects duplicate environmental body associations", () => {
    const lab = createPushingLab({
        cratePositions: [
            { x: 360, y: 300 },
            { x: 445, y: 300 }
        ]
    });

    const environment =
        structuredClone(lab.environment);

    environment["two-houses:2"].body =
        environment["two-houses:1"].body;

    assert.throws(
        () => createEnvironmentRenderObjects(
            environment,
            lab.world,
            SCALE
        ),

        /Duplicate environmental body/
    );
});

// 10
test("rejects invalid scales and non-finite physical transforms", () => {
    const lab = createPushingLab();

    for (const scale of [0, -30, NaN, Infinity]) {
        assert.throws(
            () => createEnvironmentRenderObjects(
                lab.environment,
                lab.world,
                scale
            ),

            /Invalid environment rendering scale/
        );
    }

    assert.throws(
        () => createEnvironmentRenderObjects(
            lab.environment,

            {
                bodyOf() {
                    return {
                        getPosition() {
                            return {
                                x: NaN,
                                y: 0
                            };
                        },

                        getAngle() {
                            return 0;
                        }
                    };
                }
            },

            SCALE
        ),

        /Invalid environmental transform/
    );
});

// 11
test("creates the development fixture without changing the historical registry", () => {
    const physics = createTestPhysicsWorld();

    const environment =
        createSyncTestEnvironment(
            "fortress-v1",
            []
        );

    const count = createEnvironmentBodies(
        physics.world,
        physics.geometry,
        environment,
        SCALE,
        getSyncTestDefinition
    );

    assert.equal(count, 1);

    const objects = createEnvironmentRenderObjects(
        environment,
        physics.world,
        SCALE
    );

    assert.equal(objects.length, 1);

    assert.equal(
        objects[0].id,
        "fortress-v1:900001"
    );

    approximatelyEqual(objects[0].x, 1568);

    approximatelyEqual(objects[0].y, 1760);

    assert.equal(
        getObjectDefinition(
            "fortress-v1",
            129
        ),

        undefined
    );

    // Render snapshots remain plain data.
    assert.deepEqual(
        JSON.parse(JSON.stringify(objects)),
        objects
    );
});

// 12
test("rejects a development fixture overlapping static geometry", () => {
    assert.throws(
        () => createSyncTestEnvironment(
            "fortress-v1",

            [
                {
                    x: 1536,
                    y: 1728,
                    width: 64,
                    height: 64
                }
            ]
        ),

        /overlaps static geometry/
    );

    assert.throws(
        () => createSyncTestEnvironment(
            "two-houses",
            []
        ),

        /requires Fortress/
    );
});
