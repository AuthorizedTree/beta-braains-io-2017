import { test } from "node:test";

import assert from "node:assert/strict";

import {
    assertFiniteDebrisPose,

    calculateDebrisDisplacement,

    calculateDebrisRotation,

    assertDebrisMoved,

    assertDebrisMovedOrRotated,

    assertMatchingDebrisSnapshots,

    assertDebrisMovedInDirection,
} from "./multiplayer-physics-assertions.mjs";


function createSnapshot(
    tick = 100,

    x = 100,

    y = 200,

    angle = 0,
) {
    return {
        tick,

        mapId: "fortress-v1",

        objectId: "fortress-v1:900001",

        pose: {
            x,

            y,

            angle,
        },
    };
}


test("valid debris poses are accepted", () => {
    assert.doesNotThrow(
        () =>
            assertFiniteDebrisPose({
                x: 100,

                y: 200,

                angle: 0,
            }),
    );
});


test("invalid debris poses are rejected", () => {
    for (const value of [
        NaN,

        Infinity,

        -Infinity,
    ]) {
        assert.throws(
            () =>
                assertFiniteDebrisPose({
                    x: value,

                    y: 200,

                    angle: 0,
                }),
        );
    }
});


test("debris displacement is calculated correctly", () => {
    assert.equal(
        calculateDebrisDisplacement(
            { x: 0, y: 0, angle: 0 },

            { x: 3, y: 4, angle: 0 },
        ),

        5,
    );
});


test("debris rotation handles angle wrapping", () => {
    const rotation =
        calculateDebrisRotation(
            {
                x: 0,
                y: 0,
                angle: Math.PI * 2 - 0.1,
            },

            {
                x: 0,
                y: 0,
                angle: 0.1,
            },
        );

    assert.ok(
        Math.abs(rotation - 0.2) < 1e-8,
    );
});


test("debris translation is detected", () => {
    assert.equal(
        assertDebrisMoved(
            { x: 0, y: 0, angle: 0 },

            { x: 10, y: 0, angle: 0 },
        ),

        10,
    );
});


test("stationary debris fails movement verification", () => {
    const pose = {
        x: 100,

        y: 200,

        angle: 0,
    };

    assert.throws(
        () =>
            assertDebrisMoved(
                pose,

                pose,
            ),
    );
});


test("rotational debris movement is detected", () => {
    const result =
        assertDebrisMovedOrRotated(
            { x: 100, y: 200, angle: 0 },

            { x: 100, y: 200, angle: 0.5 },
        );

    assert.equal(
        result.displacement,

        0,
    );

    assert.ok(
        result.rotation > 0,
    );
});


test("matching multiplayer debris snapshots pass", () => {
    assert.doesNotThrow(
        () =>
            assertMatchingDebrisSnapshots(
                createSnapshot(),

                createSnapshot(),
            ),
    );
});


test("different simulation ticks cannot be compared", () => {
    assert.throws(
        () =>
            assertMatchingDebrisSnapshots(
                createSnapshot(100),

                createSnapshot(101),
            ),
    );
});


test("multiplayer debris position mismatches are detected", () => {
    assert.throws(
        () =>
            assertMatchingDebrisSnapshots(
                createSnapshot(100, 100),

                createSnapshot(100, 101),
            ),
    );
});


test("multiplayer debris rotation mismatches are detected", () => {
    assert.throws(
        () =>
            assertMatchingDebrisSnapshots(
                createSnapshot(100, 100, 200, 0),

                createSnapshot(100, 100, 200, 0.5),
            ),
    );
});


test("different environmental objects cannot be compared", () => {
    const playerA =
        createSnapshot();

    const playerB = {
        ...createSnapshot(),

        objectId: "fortress-v1:900002",
    };

    assert.throws(
        () =>
            assertMatchingDebrisSnapshots(
                playerA,

                playerB,
            ),
    );
});


test("different maps cannot be compared", () => {
    const playerA =
        createSnapshot();

    const playerB = {
        ...createSnapshot(),

        mapId: "two-houses",
    };

    assert.throws(
        () =>
            assertMatchingDebrisSnapshots(
                playerA,

                playerB,
            ),
    );
});

test("northward debris movement is detected", () => {
    const distance =
        assertDebrisMovedInDirection(
            { x: 100, y: 200, angle: 0 },

            { x: 100, y: 180, angle: 0 },

            0,

            -1,
        );

    assert.equal(distance, 20);
});


test("southward debris movement is detected", () => {
    const distance =
        assertDebrisMovedInDirection(
            { x: 100, y: 200, angle: 0 },

            { x: 100, y: 220, angle: 0 },

            0,

            1,
        );

    assert.equal(distance, 20);
});


test("eastward debris movement is detected", () => {
    const distance =
        assertDebrisMovedInDirection(
            { x: 100, y: 200, angle: 0 },

            { x: 125, y: 200, angle: 0 },

            1,

            0,
        );

    assert.equal(distance, 25);
});


test("westward debris movement is detected", () => {
    const distance =
        assertDebrisMovedInDirection(
            { x: 100, y: 200, angle: 0 },

            { x: 75, y: 200, angle: 0 },

            -1,

            0,
        );

    assert.equal(distance, 25);
});


test("movement opposite to expected direction is rejected", () => {
    assert.throws(
        () =>
            assertDebrisMovedInDirection(
                { x: 100, y: 200, angle: 0 },

                { x: 100, y: 220, angle: 0 },

                0,

                -1,
            ),
    );
});


test("perpendicular movement fails directional verification", () => {
    assert.throws(
        () =>
            assertDebrisMovedInDirection(
                { x: 100, y: 200, angle: 0 },

                { x: 120, y: 200, angle: 0 },

                0,

                -1,
            ),
    );
});


test("movement below minimum distance is rejected", () => {
    assert.throws(
        () =>
            assertDebrisMovedInDirection(
                { x: 100, y: 200, angle: 0 },

                { x: 100, y: 199, angle: 0 },

                0,

                -1,

                5,
            ),
    );
});