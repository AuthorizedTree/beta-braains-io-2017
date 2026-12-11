
import test from "node:test";
import assert from "node:assert/strict";

import {
    getObjectDefinition
} from "../../src/environment/object-registry.ts";

import {
    createObjectPlacement
} from "../../src/environment/object-placement.ts";

import {
    createEnvironmentalObjectState,
    createEnvironmentState
} from "../../src/environment/object-state.ts";

/**
 * Create a converted historical placement
 * using our existing production utilities.
 */
function createPlacement(id = 120, overrides = {}) {
    const definition = getObjectDefinition(
        "two-houses",
        129
    );

    return createObjectPlacement(
        {
            id,

            name: "box",

            type: "dynamic",

            gid: 129,

            x: 100,

            y: 200,

            width: 80,

            height: 40,

            rotation: 0,

            visible: true,

            ...overrides
        },
        definition
    );
}

// 1
test("initializes an empty Fortress environment", () => {
    const environment = createEnvironmentState(
        "fortress-v1"
    );

    assert.deepEqual(
        environment,
        {}
    );
});

// 2
test("creates an authoritative environmental object", () => {
    const placement = createPlacement();

    const state =
        createEnvironmentalObjectState(
            placement
        );

    assert.equal(
        state.instanceId,
        "two-houses:120"
    );

    assert.equal(
        state.definitionId,
        "two-houses-129"
    );

    assert.equal(
        state.mapId,
        "two-houses"
    );

    assert.equal(
        state.historicalId,
        120
    );

    assert.equal(state.gid, 129);
});

// 3
test("initializes objects without physics body references", () => {
    const state =
        createEnvironmentalObjectState(
            createPlacement()
        );

    assert.equal(state.body, null);
});

// 4
test("preserves initial position dimensions and rotation", () => {
    const placement = createPlacement(
        120,
        {
            rotation: 90
        }
    );

    const state =
        createEnvironmentalObjectState(
            placement
        );

    assert.equal(
        state.initialX,
        placement.centerX
    );

    assert.equal(
        state.initialY,
        placement.centerY
    );

    assert.equal(
        state.initialAngle,
        Math.PI / 2
    );

    assert.equal(state.width, 80);

    assert.equal(state.height, 40);

    assert.equal(
        state.collisionWidth,
        placement.collisionWidth
    );

    assert.equal(
        state.collisionHeight,
        placement.collisionHeight
    );
});

// 5
test("indexes environmental objects by stable instance ID", () => {
    const environment = createEnvironmentState(
        "two-houses",
        [
            createPlacement(120),
            createPlacement(121)
        ]
    );

    assert.equal(
        Object.keys(environment).length,
        2
    );

    assert.equal(
        environment["two-houses:120"].historicalId,
        120
    );

    assert.equal(
        environment["two-houses:121"].historicalId,
        121
    );
});

// 6
test("initializes environmental objects in deterministic order", () => {
    const environment = createEnvironmentState(
        "two-houses",
        [
            createPlacement(150),
            createPlacement(120),
            createPlacement(130)
        ]
    );

    assert.deepEqual(
        Object.keys(environment),
        [
            "two-houses:120",
            "two-houses:130",
            "two-houses:150"
        ]
    );
});

// 7
test("keeps separate environmental states independent", () => {
    const placements = [
        createPlacement()
    ];

    const first = createEnvironmentState(
        "two-houses",
        placements
    );

    const second = createEnvironmentState(
        "two-houses",
        placements
    );

    assert.notStrictEqual(first, second);

    first["two-houses:120"].body = 42;

    assert.equal(
        first["two-houses:120"].body,
        42
    );

    assert.equal(
        second["two-houses:120"].body,
        null
    );
});

// 8
test("rejects duplicate environmental instance identifiers", () => {
    assert.throws(
        () => createEnvironmentState(
            "two-houses",
            [
                createPlacement(120),
                createPlacement(120)
            ]
        ),
        /Duplicate environmental object/
    );
});

// 9
test("rejects objects belonging to a different map", () => {
    assert.throws(
        () => createEnvironmentState(
            "fortress-v1",
            [
                createPlacement()
            ]
        ),
        /does not belong to map/
    );
});

// 10
test("rejects invalid environmental identifiers and geometry", () => {
    const placement = createPlacement();

    const invalidCases = [
        { historicalId: 0 },

        { gid: 0 },

        { instanceId: "invalid" },

        { definitionId: "" },

        { centerX: NaN },

        { centerY: Infinity },

        { angle: Infinity },

        { width: 0 },

        { height: -10 },

        { collisionWidth: 0 },

        { collisionHeight: NaN }
    ];

    for (const overrides of invalidCases) {
        assert.throws(() => {
            createEnvironmentalObjectState({
                ...placement,
                ...overrides
            });
        });
    }
});

// 11
test("does not modify historical placement data", () => {
    const placements = [
        createPlacement(150),
        createPlacement(120)
    ];

    const before =
        structuredClone(placements);

    createEnvironmentState(
        "two-houses",
        placements
    );

    assert.deepEqual(
        placements,
        before
    );
});

// 12
test("preserves environmental state through serialization", () => {
    const environment = createEnvironmentState(
        "two-houses",
        [
            createPlacement(120),
            createPlacement(121)
        ]
    );

    const serialized =
        JSON.stringify(environment);

    const restored =
        JSON.parse(serialized);

    assert.deepEqual(
        restored,
        environment
    );

    assert.notStrictEqual(
        restored,
        environment
    );
});
