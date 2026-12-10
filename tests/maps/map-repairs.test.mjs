
import test from "node:test";
import assert from "node:assert/strict";

import {
    repairChristmasTown
} from "../../scripts/map-repairs.mjs";

function createMap() {
    return {
        width: 35,
        height: 56,
        layers: [
            {
                name: "floor",
                type: "tilelayer",
                width: 35,
                height: 56,
                data: [
                    ...Array(1960).fill(1),
                    ...Array(385).fill(0)
                ]
            }
        ]
    };
}

test("removes Christmas Town's excess zeros", () => {
    const map = createMap();

    const repairs = repairChristmasTown(map);

    assert.equal(map.layers[0].data.length, 1960);
    assert.equal(repairs[0].removed, 385);

    assert.ok(
        map.layers[0].data.every(tile => tile === 1)
    );
});

test("rejects excess nonzero tiles", () => {
    const map = createMap();

    map.layers[0].data[2000] = 129;

    assert.throws(
        () => repairChristmasTown(map),
        /excess tiles contain map data/
    );
});

test("does not modify an already repaired layer", () => {
    const map = createMap();

    repairChristmasTown(map);

    const repairs = repairChristmasTown(map);

    assert.equal(repairs.length, 0);
    assert.equal(map.layers[0].data.length, 1960);
});

test("rejects unexpected tile counts", () => {
    const map = createMap();

    map.layers[0].data.pop();

    assert.throws(
        () => repairChristmasTown(map),
        /unexpected tile count/
    );
});
