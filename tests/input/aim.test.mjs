
import test from "node:test";
import assert from "node:assert/strict";

import {
    calculateAimAngle,
    encodeAimAngle,
    decodeAimAngle
} from "../../src/input/aim.ts";

import {
    calculateCamera,
    screenToWorld
} from "../../client/rendering/camera.ts";

const origin = {
    x: 100,
    y: 100
};

test("calculates cardinal aiming directions", () => {
    assert.equal(
        calculateAimAngle(origin, { x: 200, y: 100 }),
        0
    );

    assert.equal(
        calculateAimAngle(origin, { x: 100, y: 200 }),
        Math.PI / 2
    );

    assert.equal(
        calculateAimAngle(origin, { x: 0, y: 100 }),
        Math.PI
    );

    assert.equal(
        calculateAimAngle(origin, { x: 100, y: 0 }),
        -Math.PI / 2
    );
});

test("calculates diagonal aiming", () => {
    assert.equal(
        calculateAimAngle(origin, { x: 200, y: 200 }),
        Math.PI / 4
    );
});

test("preserves angle when cursor overlaps player", () => {
    assert.equal(
        calculateAimAngle(origin, origin, Math.PI),
        Math.PI
    );
});

test("handles invalid cursor coordinates", () => {
    assert.equal(
        calculateAimAngle(
            origin,
            { x: NaN, y: Infinity },
            Math.PI
        ),
        Math.PI
    );
});

test("encodes cardinal aiming directions", () => {
    assert.equal(encodeAimAngle(0), 0);
    assert.equal(encodeAimAngle(Math.PI / 2), 16384);
    assert.equal(encodeAimAngle(Math.PI), 32768);
    assert.equal(encodeAimAngle(-Math.PI / 2), 49152);
});

test("wraps angles after a full rotation", () => {
    assert.equal(encodeAimAngle(Math.PI * 2), 0);
    assert.equal(encodeAimAngle(Math.PI * 4), 0);
});

test("handles invalid angles during encoding", () => {
    assert.equal(encodeAimAngle(NaN), 0);
    assert.equal(encodeAimAngle(Infinity), 0);
});

test("rejects invalid encoded aiming values", () => {
    assert.equal(decodeAimAngle(-1), 0);
    assert.equal(decodeAimAngle(65536), 0);
    assert.equal(decodeAimAngle(1.5), 0);
});

test("preserves angles through network encoding", () => {
    const original = 1.2345;

    const decoded = decodeAimAngle(
        encodeAimAngle(original)
    );

    assert.ok(
        Math.abs(decoded - original) < 0.0001
    );
});

test("calculates aiming with a clamped camera", () => {
    const player = { x: 100, y: 100 };

    const camera = calculateCamera(
        player,
        { width: 1280, height: 720 },
        { width: 3200, height: 3200 }
    );

    const cursor = screenToWorld(
        { x: 200, y: 100 },
        camera
    );

    assert.equal(
        calculateAimAngle(player, cursor),
        0
    );
});
