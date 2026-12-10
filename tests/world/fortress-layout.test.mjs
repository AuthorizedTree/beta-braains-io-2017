
import test from "node:test";
import assert from "node:assert/strict";

import {
    FORTRESS_LAYOUT,
    isInsideWorld,
    worldToTile,
    tileToWorldCenter,
    validateFortressLayout
} from "../../src/world/fortress-layout.ts";

function createMap() {
    return {
        width: 50,
        height: 50,
        tilewidth: 64,
        tileheight: 64,
        orientation: "orthogonal",

        layers: [
            {
                name: "floor",
                type: "tilelayer",
                width: 50,
                height: 50,
                data: Array(2500).fill(1)
            },
            {
                name: "walls",
                type: "tilelayer",
                width: 50,
                height: 50,
                data: Array(2500).fill(0)
            },
            {
                name: "trees",
                type: "tilelayer",
                width: 50,
                height: 50,
                data: Array(2500).fill(0)
            }
        ]
    };
}

test("accepts coordinates inside Fortress", () => {
    assert.equal(
        isInsideWorld({ x: 1600, y: 1600 }),
        true
    );

    assert.equal(
        isInsideWorld({ x: 0, y: 0 }),
        true
    );
});

test("rejects coordinates outside Fortress", () => {
    const invalidPoints = [
        { x: -1, y: 100 },
        { x: 3200, y: 100 },
        { x: 100, y: -1 },
        { x: 100, y: 3200 },
        { x: NaN, y: 100 }
    ];

    for (const point of invalidPoints) {
        assert.equal(isInsideWorld(point), false);
    }
});

test("converts world coordinates to tile coordinates", () => {
    assert.deepEqual(
        worldToTile({ x: 689, y: 2207 }),
        { x: 10, y: 34 }
    );
});

test("converts tile coordinates to world centers", () => {
    assert.deepEqual(
        tileToWorldCenter(24, 30),
        { x: 1568, y: 1952 }
    );
});

test("accepts a valid Fortress layout", () => {
    assert.doesNotThrow(() => {
        validateFortressLayout(createMap());
    });
});

test("rejects incorrect map dimensions", () => {
    const map = createMap();

    map.width = 49;

    assert.throws(
        () => validateFortressLayout(map),
        /dimensions mismatch/
    );
});

test("rejects a spawn positioned on a wall", () => {
    const map = createMap();

    map.layers[1].data[30 * 50 + 24] = 100;

    assert.throws(
        () => validateFortressLayout(map),
        /intersects wall tile/
    );
});

test("rejects a spawn positioned on a tree", () => {
    const map = createMap();

    map.layers[2].data[30 * 50 + 24] = 100;

    assert.throws(
        () => validateFortressLayout(map),
        /intersects tree tile/
    );
});

test("rejects a spawn without a floor", () => {
    const map = createMap();

    map.layers[0].data[30 * 50 + 24] = 0;

    assert.throws(
        () => validateFortressLayout(map),
        /missing floor/
    );
});

test("rejects duplicate player spawn positions", () => {
    const layout = structuredClone(FORTRESS_LAYOUT);

    layout.playerSpawns.push(
        layout.playerSpawns[0]
    );

    assert.throws(
        () => validateFortressLayout(createMap(), layout),
        /Duplicate spawn position/
    );
});

test("rejects a truck stop outside the world", () => {
    const layout = structuredClone(FORTRESS_LAYOUT);

    layout.transportation.truckStop.x = 4000;

    assert.throws(
        () => validateFortressLayout(createMap(), layout),
        /Truck stop: outside world bounds/
    );
});

test("rejects an invalid interaction radius", () => {
    const layout = structuredClone(FORTRESS_LAYOUT);

    layout.transportation.interactionRadius = -10;

    assert.throws(
        () => validateFortressLayout(createMap(), layout),
        /Invalid truck interaction radius/
    );
});
