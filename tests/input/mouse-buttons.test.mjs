
import test from "node:test";
import assert from "node:assert/strict";

import {
    createMouseButtonState
} from "../../client/input/mouse-buttons.ts";

test("initial mouse button state is inactive", () => {
    const mouse = createMouseButtonState();

    assert.deepEqual(mouse.snapshot(), {
        fire: false,
        secondary: false,
        presses: [0, 0]
    });
});

test("tracks left mouse button press and release", () => {
    const mouse = createMouseButtonState();

    mouse.press(0);

    assert.equal(mouse.snapshot().fire, true);
    assert.equal(mouse.snapshot().presses[0], 1);

    mouse.release(0);

    assert.equal(mouse.snapshot().fire, false);
    assert.equal(mouse.snapshot().presses[0], 1);
});

test("tracks right mouse button press and release", () => {
    const mouse = createMouseButtonState();

    mouse.press(2);

    assert.equal(mouse.snapshot().secondary, true);
    assert.equal(mouse.snapshot().presses[1], 1);

    mouse.release(2);

    assert.equal(mouse.snapshot().secondary, false);
    assert.equal(mouse.snapshot().presses[1], 1);
});

test("tracks both mouse buttons independently", () => {
    const mouse = createMouseButtonState();

    mouse.press(0);
    mouse.press(2);

    assert.deepEqual(mouse.snapshot(), {
        fire: true,
        secondary: true,
        presses: [1, 1]
    });

    mouse.release(0);

    assert.equal(mouse.snapshot().fire, false);
    assert.equal(mouse.snapshot().secondary, true);
});

test("does not duplicate a held button press", () => {
    const mouse = createMouseButtonState();

    mouse.press(0);
    mouse.press(0);
    mouse.press(0);

    assert.equal(mouse.snapshot().presses[0], 1);
    assert.equal(mouse.snapshot().fire, true);
});

test("preserves a quick click between input samples", () => {
    const mouse = createMouseButtonState();

    mouse.press(0);
    mouse.release(0);

    const input = mouse.snapshot();

    assert.equal(input.fire, false);
    assert.equal(input.presses[0], 1);
});

test("counts successive mouse button presses", () => {
    const mouse = createMouseButtonState();

    for (let i = 0; i < 3; i++) {
        mouse.press(0);
        mouse.release(0);
    }

    assert.equal(mouse.snapshot().presses[0], 3);
});

test("ignores unsupported mouse buttons", () => {
    const mouse = createMouseButtonState();

    mouse.press(1);
    mouse.press(3);
    mouse.press(4);

    assert.deepEqual(mouse.snapshot(), {
        fire: false,
        secondary: false,
        presses: [0, 0]
    });
});

test("clears held buttons without resetting counters", () => {
    const mouse = createMouseButtonState();

    mouse.press(0);
    mouse.press(2);

    mouse.clearHeld();

    assert.deepEqual(mouse.snapshot(), {
        fire: false,
        secondary: false,
        presses: [1, 1]
    });
});

test("wraps mouse press counters after 255", () => {
    const mouse = createMouseButtonState();

    for (let i = 0; i < 255; i++) {
        mouse.press(0);
        mouse.release(0);
    }

    assert.equal(mouse.snapshot().presses[0], 255);

    mouse.press(0);

    assert.equal(mouse.snapshot().presses[0], 0);
});

test("returns independent input snapshots", () => {
    const mouse = createMouseButtonState();

    const first = mouse.snapshot();

    mouse.press(0);

    const second = mouse.snapshot();

    assert.equal(first.fire, false);
    assert.equal(first.presses[0], 0);

    assert.equal(second.fire, true);
    assert.equal(second.presses[0], 1);

    second.presses[0] = 99;

    assert.equal(mouse.snapshot().presses[0], 1);
});

test("keeps separate mouse input states independent", () => {
    const first = createMouseButtonState();
    const second = createMouseButtonState();

    first.press(0);

    assert.equal(first.snapshot().fire, true);
    assert.equal(second.snapshot().fire, false);

    assert.deepEqual(
        second.snapshot().presses,
        [0, 0]
    );
});
