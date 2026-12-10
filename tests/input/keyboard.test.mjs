
import test from "node:test";
import assert from "node:assert/strict";

import {
    createKeyboardState,
    isMovementKey
} from "../../client/input/keyboard.ts";

import {
    decodeMovement
} from "../../src/players/player-state.ts";

test("initial keyboard movement is stationary", () => {
    const keyboard = createKeyboardState();

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );
});

test("supports all WASD movement directions", () => {
    const keyboard = createKeyboardState();

    const cases = [
        ["KeyW", [0, -1]],
        ["KeyA", [-1, 0]],
        ["KeyS", [0, 1]],
        ["KeyD", [1, 0]]
    ];

    for (const [key, expected] of cases) {
        keyboard.clear();
        keyboard.press(key);

        assert.deepEqual(
            keyboard.move(),
            expected
        );
    }
});

test("supports arrow key movement", () => {
    const keyboard = createKeyboardState();

    const cases = [
        ["ArrowUp", [0, -1]],
        ["ArrowLeft", [-1, 0]],
        ["ArrowDown", [0, 1]],
        ["ArrowRight", [1, 0]]
    ];

    for (const [key, expected] of cases) {
        keyboard.clear();
        keyboard.press(key);

        assert.deepEqual(
            keyboard.move(),
            expected
        );
    }
});

test("supports diagonal movement and simulation normalization", () => {
    const keyboard = createKeyboardState();

    keyboard.press("KeyW");
    keyboard.press("KeyD");

    const [x, y] = keyboard.move();

    assert.deepEqual(
        [x, y],
        [1, -1]
    );

    const normalized = decodeMovement(
        x * 127,
        y * 127
    );

    assert.ok(
        Math.abs(
            Math.hypot(...normalized) - 1
        ) < 0.000001
    );
});

test("cancels opposing horizontal inputs", () => {
    const keyboard = createKeyboardState();

    keyboard.press("KeyA");
    keyboard.press("KeyD");

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );
});

test("cancels opposing vertical inputs", () => {
    const keyboard = createKeyboardState();

    keyboard.press("KeyW");
    keyboard.press("KeyS");

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );
});

test("resumes movement when an opposing key is released", () => {
    const keyboard = createKeyboardState();

    keyboard.press("KeyA");
    keyboard.press("KeyD");

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );

    keyboard.release("KeyA");

    assert.deepEqual(
        keyboard.move(),
        [1, 0]
    );

    keyboard.release("KeyD");

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );
});

test("preserves movement when one equivalent key is released", () => {
    const keyboard = createKeyboardState();

    keyboard.press("KeyW");
    keyboard.press("ArrowUp");

    keyboard.release("KeyW");

    assert.deepEqual(
        keyboard.move(),
        [0, -1]
    );

    keyboard.release("ArrowUp");

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );
});

test("handles repeated key presses without duplicate state", () => {
    const keyboard = createKeyboardState();

    keyboard.press("KeyD");
    keyboard.press("KeyD");
    keyboard.press("KeyD");

    assert.equal(
        keyboard.isPressed("KeyD"),
        true
    );

    assert.deepEqual(
        keyboard.move(),
        [1, 0]
    );

    keyboard.release("KeyD");

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );
});

test("ignores unsupported movement keys", () => {
    const keyboard = createKeyboardState();

    keyboard.press("KeyR");
    keyboard.press("Space");
    keyboard.press("ShiftLeft");

    assert.equal(
        isMovementKey("KeyR"),
        false
    );

    assert.equal(
        keyboard.isPressed("KeyR"),
        false
    );

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );
});

test("clears all movement keys on reset", () => {
    const keyboard = createKeyboardState();

    keyboard.press("KeyW");
    keyboard.press("KeyD");
    keyboard.press("ArrowRight");

    keyboard.clear();

    assert.deepEqual(
        keyboard.move(),
        [0, 0]
    );

    assert.equal(
        keyboard.isPressed("KeyW"),
        false
    );

    assert.equal(
        keyboard.isPressed("KeyD"),
        false
    );

    assert.equal(
        keyboard.isPressed("ArrowRight"),
        false
    );
});

test("keeps separate keyboard states independent", () => {
    const first = createKeyboardState();
    const second = createKeyboardState();

    first.press("KeyW");

    assert.deepEqual(
        first.move(),
        [0, -1]
    );

    assert.deepEqual(
        second.move(),
        [0, 0]
    );
});
