
import test from "node:test";
import assert from "node:assert/strict";

import {
    normalizeAngle,
    shortestAngleDelta,
    smoothAimAngle
} from "../../client/rendering/angle-interpolation.ts";

const radians = degrees =>
    degrees * Math.PI / 180;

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

test("normalizes negative angles", () => {
    approximatelyEqual(
        normalizeAngle(radians(-90)),
        radians(270)
    );
});

test("normalizes angles beyond a full rotation", () => {
    approximatelyEqual(
        normalizeAngle(radians(450)),
        radians(90)
    );
});

test("calculates the shortest clockwise rotation", () => {
    approximatelyEqual(
        shortestAngleDelta(
            radians(350),
            radians(10)
        ),
        radians(20)
    );
});

test("calculates the shortest counterclockwise rotation", () => {
    approximatelyEqual(
        shortestAngleDelta(
            radians(10),
            radians(350)
        ),
        radians(-20)
    );
});

test("calculates zero difference for identical angles", () => {
    approximatelyEqual(
        shortestAngleDelta(
            radians(90),
            radians(90)
        ),
        0
    );
});

test("preserves orientation when no time has elapsed", () => {
    approximatelyEqual(
        smoothAimAngle(
            radians(45),
            radians(90),
            0
        ),
        radians(45)
    );
});

test("approaches the target without overshooting", () => {
    const result = smoothAimAngle(
        radians(0),
        radians(90),
        1 / 60
    );

    assert.ok(result > 0);
    assert.ok(result < radians(90));
});

test("smooths correctly across the rotation boundary", () => {
    const start = radians(350);
    const target = radians(10);

    const result = smoothAimAngle(
        start,
        target,
        1 / 60
    );

    const movement = shortestAngleDelta(
        start,
        result
    );

    assert.ok(movement > 0);
    assert.ok(movement < radians(20));
});

test("produces equivalent smoothing at different frame rates", () => {
    function simulate(fps) {
        let angle = 0;

        for (let frame = 0; frame < fps; frame++) {
            angle = smoothAimAngle(
                angle,
                radians(90),
                1 / fps
            );
        }

        return angle;
    }

    const at60 = simulate(60);
    const at120 = simulate(120);
    const at240 = simulate(240);

    approximatelyEqual(at60, at120);
    approximatelyEqual(at60, at240);
    approximatelyEqual(at60, radians(90));
});

test("handles invalid smoothing inputs", () => {
    const angle = radians(45);

    approximatelyEqual(
        smoothAimAngle(angle, NaN, 0.016),
        angle
    );

    approximatelyEqual(
        smoothAimAngle(angle, radians(90), -1),
        angle
    );

    approximatelyEqual(
        smoothAimAngle(angle, radians(90), NaN),
        angle
    );

    approximatelyEqual(
        smoothAimAngle(NaN, radians(90), 0.016),
        radians(90)
    );
});
