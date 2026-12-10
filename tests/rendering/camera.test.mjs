
import test from "node:test";
import assert from "node:assert/strict";

import {
    calculateCamera,
    worldToScreen,
    screenToWorld
} from "../../client/rendering/camera.ts";

const WORLD = {
    width: 3200,
    height: 3200
};

const VIEWPORT = {
    width: 1280,
    height: 720
};

test("centers the camera on the player", () => {
    const camera = calculateCamera(
        { x: 1568, y: 1952 },
        VIEWPORT,
        WORLD
    );

    assert.equal(camera.x, 928);
    assert.equal(camera.y, 1592);
});

test("clamps the camera at upper-left boundaries", () => {
    const camera = calculateCamera(
        { x: 20, y: 20 },
        VIEWPORT,
        WORLD
    );

    assert.equal(camera.x, 0);
    assert.equal(camera.y, 0);
});

test("clamps the camera at lower-right boundaries", () => {
    const camera = calculateCamera(
        { x: 3180, y: 3180 },
        VIEWPORT,
        WORLD
    );

    assert.equal(camera.x, 1920);
    assert.equal(camera.y, 2480);
});

test("supports camera zoom", () => {
    const camera = calculateCamera(
        { x: 1600, y: 1600 },
        VIEWPORT,
        WORLD,
        2
    );

    assert.equal(camera.visibleWidth, 640);
    assert.equal(camera.visibleHeight, 360);

    assert.equal(camera.x, 1280);
    assert.equal(camera.y, 1420);
});

test("centers the world inside a larger viewport", () => {
    const camera = calculateCamera(
        { x: 1600, y: 1600 },

        {
            width: 4000,
            height: 3600
        },

        WORLD
    );

    assert.equal(camera.x, 0);
    assert.equal(camera.y, 0);

    assert.equal(camera.offsetX, 400);
    assert.equal(camera.offsetY, 200);
});

test("converts between world and screen coordinates", () => {
    const point = {
        x: 1568,
        y: 1952
    };

    const camera = calculateCamera(
        point,
        VIEWPORT,
        WORLD,
        2
    );

    const screen = worldToScreen(
        point,
        camera
    );

    assert.deepEqual(screen, {
        x: 640,
        y: 360
    });

    assert.deepEqual(
        screenToWorld(screen, camera),
        point
    );
});

test("rejects invalid camera zoom", () => {
    for (const zoom of [0, -1, NaN, Infinity]) {
        assert.throws(
            () => calculateCamera(
                { x: 1600, y: 1600 },
                VIEWPORT,
                WORLD,
                zoom
            ),
            /Invalid camera zoom/
        );
    }
});

test("rejects invalid viewport dimensions", () => {
    assert.throws(
        () => calculateCamera(
            { x: 1600, y: 1600 },
            { width: 0, height: 720 },
            WORLD
        ),
        /Invalid camera dimensions/
    );
});

test("rejects invalid camera targets", () => {
    assert.throws(
        () => calculateCamera(
            { x: NaN, y: 1600 },
            VIEWPORT,
            WORLD
        ),
        /Invalid camera target/
    );
});
