
import test from "node:test";
import assert from "node:assert/strict";

import {
    TWO_HOUSES_OBJECT_DEFINITIONS,
    getObjectDefinition,
    getMapObjectDefinitions
} from "../../src/environment/object-registry.ts";

import {
    bottomLeftToCenter,
    createObjectPlacement
} from "../../src/environment/object-placement.ts";

function createHistoricalObject(overrides = {}) {
    return {
        id: 120,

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
    };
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
test("registers all 15 historical Two Houses definitions", () => {
    assert.equal(
        TWO_HOUSES_OBJECT_DEFINITIONS.length,
        15
    );
});

// 2
test("uses unique definition identifiers and GIDs", () => {
    const definitions =
        TWO_HOUSES_OBJECT_DEFINITIONS;

    assert.equal(
        new Set(
            definitions.map(
                definition => definition.id
            )
        ).size,
        15
    );

    assert.equal(
        new Set(
            definitions.map(
                definition => definition.gid
            )
        ).size,
        15
    );
});

// 3
test("resolves historical object definitions by map and GID", () => {
    const definition = getObjectDefinition(
        "two-houses",
        129
    );

    assert.equal(
        definition.id,
        "two-houses-129"
    );

    assert.equal(
        definition.name,
        "Box"
    );

    assert.equal(
        getMapObjectDefinitions(
            "two-houses"
        ).length,
        15
    );

    assert.equal(
        getObjectDefinition(
            "halloween",
            129
        ),
        undefined
    );
});

// 4
test("rejects unknown object definitions", () => {
    assert.equal(
        getObjectDefinition(
            "two-houses",
            999
        ),
        undefined
    );

    assert.equal(
        getMapObjectDefinitions(
            "fortress-v1"
        ).length,
        0
    );
});

// 5
test("calculates historical sprite source rectangles", () => {
    const definition = getObjectDefinition(
        "two-houses",
        129
    );

    assert.deepEqual(
        definition.sprite,
        {
            imagePath:
                "assets/tilesets/two-houses.png",

            sourceX: 1280,

            sourceY: 256,

            sourceWidth: 64,

            sourceHeight: 64
        }
    );

    const last = getObjectDefinition(
        "two-houses",
        539
    );

    assert.equal(last.sprite.sourceX, 1600);

    assert.equal(last.sprite.sourceY, 1216);
});

// 6
test("keeps every sprite rectangle within the tilesheet", () => {
    for (
        const definition of
        TWO_HOUSES_OBJECT_DEFINITIONS
    ) {
        const sprite = definition.sprite;

        assert.ok(sprite.sourceX >= 0);

        assert.ok(sprite.sourceY >= 0);

        assert.ok(
            sprite.sourceX +
            sprite.sourceWidth <= 1728
        );

        assert.ok(
            sprite.sourceY +
            sprite.sourceHeight <= 1280
        );
    }
});

// 7
test("uses provisional valid physics configurations", () => {
    for (
        const definition of
        TWO_HOUSES_OBJECT_DEFINITIONS
    ) {
        const physics = definition.physics;

        assert.ok(
            Number.isFinite(physics.density) &&
            physics.density > 0
        );

        assert.ok(
            Number.isFinite(physics.friction) &&
            physics.friction >= 0
        );

        assert.ok(
            physics.restitution >= 0 &&
            physics.restitution <= 1
        );

        assert.ok(
            physics.linearDamping >= 0
        );

        assert.ok(
            physics.angularDamping >= 0
        );

        assert.equal(
            physics.fixedRotation,
            false
        );

        assert.equal(
            definition.configurationStatus,
            "provisional"
        );

        assert.equal(
            definition.lootEligible,
            false
        );
    }
});

// 8
test("converts unrotated bottom-left object coordinates", () => {
    const center = bottomLeftToCenter(
        100,
        200,
        80,
        40,
        0
    );

    approximatelyEqual(center.x, 140);

    approximatelyEqual(center.y, 180);
});

// 9
test("converts rotated object coordinates correctly", () => {
    const clockwise = bottomLeftToCenter(
        100,
        200,
        80,
        40,
        90
    );

    approximatelyEqual(clockwise.x, 120);

    approximatelyEqual(clockwise.y, 240);

    const counterclockwise =
        bottomLeftToCenter(
            100,
            200,
            80,
            40,
            -90
        );

    approximatelyEqual(
        counterclockwise.x,
        80
    );

    approximatelyEqual(
        counterclockwise.y,
        160
    );
});

// 10
test("creates stable independent object placements", () => {
    const definition = getObjectDefinition(
        "two-houses",
        129
    );

    const first = createObjectPlacement(
        createHistoricalObject(),
        definition
    );

    const second = createObjectPlacement(
        createHistoricalObject({
            id: 121,

            width: 60,

            height: 60
        }),
        definition
    );

    assert.equal(
        first.instanceId,
        "two-houses:120"
    );

    assert.equal(
        second.instanceId,
        "two-houses:121"
    );

    assert.equal(
        first.definitionId,
        second.definitionId
    );

    assert.equal(first.collisionWidth, 80);

    assert.equal(first.collisionHeight, 40);

    assert.equal(second.collisionWidth, 60);

    assert.equal(second.collisionHeight, 60);
});

// 11
test("preserves actual historical box placement coordinates", () => {
    const definition = getObjectDefinition(
        "two-houses",
        129
    );

    const placement = createObjectPlacement(
        createHistoricalObject({
            x: 1411.67159786715,

            y: 1916.06955417108,

            width: 91.7040127022282,

            height: 91.7040127022282
        }),
        definition
    );

    approximatelyEqual(
        placement.centerX,
        1457.5236042182642
    );

    approximatelyEqual(
        placement.centerY,
        1870.2175478199658
    );

    assert.equal(
        placement.rotationDegrees,
        0
    );

    assert.equal(
        placement.originX,
        1411.67159786715
    );
});

// 12
test("rejects invalid or unsupported historical placements", () => {
    const definition = getObjectDefinition(
        "two-houses",
        129
    );

    const cases = [
        { id: 0 },

        { width: 0 },

        { height: -10 },

        { x: NaN },

        { rotation: Infinity },

        { gid: 1426 },

        { gid: 2147483777 },

        { visible: false },

        { type: "static" }
    ];

    for (const overrides of cases) {
        assert.throws(() => {
            createObjectPlacement(
                createHistoricalObject(
                    overrides
                ),
                definition
            );
        });
    }
});
