
import test from "node:test";
import assert from "node:assert/strict";

import {
    isSolidFortressTile
} from "../../src/physics/fortress-collision-rules.ts";

import {
    buildCollisionGrid,
    mergeCollisionGrid,
    circleIntersectsRectangle
} from "../../src/physics/collision-grid.ts";

test("classifies structural wall tiles as solid", () => {
    assert.equal(
        isSolidFortressTile("walls", 192, 20, 20),
        true
    );

    assert.equal(
        isSolidFortressTile("walls", 327, 20, 20),
        true
    );
});

test("keeps floors and decorative rocks walkable", () => {
    assert.equal(
        isSolidFortressTile("floor", 192, 20, 20),
        false
    );

    assert.equal(
        isSolidFortressTile("walls", 255, 20, 20),
        false
    );

    assert.equal(
        isSolidFortressTile("walls", 0, 20, 20),
        false
    );
});

test("classifies fence tiles as solid", () => {
    assert.equal(
        isSolidFortressTile("trees", 394, 20, 20),
        true
    );
});

test("supports transformed wall GIDs", () => {
    const transformedGid = 0x80000000 + 192;

    assert.equal(
        isSolidFortressTile(
            "walls",
            transformedGid,
            20,
            20
        ),
        true
    );
});

test("leaves the western transportation gate open", () => {
    assert.equal(
        isSolidFortressTile("walls", 678, 5, 34),
        false
    );

    assert.equal(
        isSolidFortressTile("walls", 678, 5, 40),
        true
    );
});

test("combines wall and fence collision layers", () => {
    const map = {
        width: 3,
        height: 1,
        tilewidth: 64,
        tileheight: 64,

        layers: [
            {
                name: "walls",
                type: "tilelayer",
                width: 3,
                height: 1,
                data: [192, 0, 255]
            },
            {
                name: "trees",
                type: "tilelayer",
                width: 3,
                height: 1,
                data: [0, 394, 0]
            }
        ]
    };

    assert.deepEqual(
        buildCollisionGrid(map),
        [true, true, false]
    );
});

test("merges horizontally adjacent solid cells", () => {
    const rectangles = mergeCollisionGrid(
        [
            true, true, false,
            false, true, true
        ],
        3,
        2,
        64,
        64
    );

    assert.deepEqual(rectangles, [
        {
            x: 0,
            y: 0,
            width: 128,
            height: 64
        },
        {
            x: 64,
            y: 64,
            width: 128,
            height: 64
        }
    ]);
});

test("detects player overlap with collision rectangles", () => {
    const rectangle = {
        x: 64,
        y: 64,
        width: 64,
        height: 64
    };

    assert.equal(
        circleIntersectsRectangle(
            50, 96, 20, rectangle
        ),
        true
    );

    assert.equal(
        circleIntersectsRectangle(
            20, 96, 20, rectangle
        ),
        false
    );
});
