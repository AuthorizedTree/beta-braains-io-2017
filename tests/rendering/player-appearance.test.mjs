
import test from "node:test";
import assert from "node:assert/strict";

import {
    calculateFacingAngle
} from "../../client/rendering/player-appearance.ts";

test("faces right when moving right", () => {
    assert.equal(
        calculateFacingAngle([1, 0]),
        0
    );
});

test("faces left when moving left", () => {
    assert.equal(
        calculateFacingAngle([-1, 0]),
        Math.PI
    );
});

test("faces up when moving up", () => {
    assert.equal(
        calculateFacingAngle([0, -1]),
        -Math.PI / 2
    );
});

test("faces down when moving down", () => {
    assert.equal(
        calculateFacingAngle([0, 1]),
        Math.PI / 2
    );
});

test("supports diagonal facing directions", () => {
    assert.equal(
        calculateFacingAngle([1, 1]),
        Math.PI / 4
    );
});

test("preserves the previous stationary direction", () => {
    assert.equal(
        calculateFacingAngle([0, 0], Math.PI),
        Math.PI
    );
});

test("handles invalid movement values", () => {
    assert.equal(
        calculateFacingAngle(
            [NaN, Infinity],
            Math.PI / 2
        ),
        Math.PI / 2
    );
});

test("handles invalid previous angles", () => {
    assert.equal(
        calculateFacingAngle([0, 0], NaN),
        0
    );
});
