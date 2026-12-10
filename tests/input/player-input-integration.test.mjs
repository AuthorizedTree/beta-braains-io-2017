
import test from "node:test";
import assert from "node:assert/strict";

import {
    createKeyboardState
} from "../../client/input/keyboard.ts";

import {
    createMouseButtonState
} from "../../client/input/mouse-buttons.ts";

import {
    buildPlayerInput
} from "../../client/input/player-input.ts";

import {
    calculateAimAngle,
    encodeAimAngle,
    decodeAimAngle
} from "../../src/input/aim.ts";

import {
    createPlayerState,
    applyPlayerInput
} from "../../src/players/player-state.ts";

import {
    calculateCamera,
    screenToWorld
} from "../../client/rendering/camera.ts";

/**
 * Create independent input systems and
 * an authoritative test player.
 */
function createTestContext() {
    const keyboard = createKeyboardState();
    const mouse = createMouseButtonState();

    const player = createPlayerState(
        1,
        0,
        100,
        100
    );

    function sampleInput(aim = 0) {
        return buildPlayerInput(
            keyboard.move(),
            aim,
            mouse.snapshot()
        );
    }

    function applyInput(aim = 0) {
        const input = sampleInput(aim);

        applyPlayerInput(player, input);

        return input;
    }

    return {
        keyboard,
        mouse,
        player,
        sampleInput,
        applyInput
    };
}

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

// 1. Initial input.
test("builds a neutral multiplayer input", () => {
    const context = createTestContext();

    assert.deepEqual(context.sampleInput(), {
        move: [0, 0],

        aim: 0,

        mousePress: [0, 0],

        buttons: {
            boost: false,
            fire: false,
            secondary: false
        }
    });
});

// 2. Cardinal movement encoding.
test("encodes keyboard movement as signed bytes", () => {
    const context = createTestContext();

    context.keyboard.press("KeyW");

    assert.deepEqual(
        context.sampleInput().move,
        [0, -127]
    );

    context.keyboard.clear();
    context.keyboard.press("KeyA");

    assert.deepEqual(
        context.sampleInput().move,
        [-127, 0]
    );
});

// 3. Diagonal movement.
test("normalizes diagonal movement in player state", () => {
    const context = createTestContext();

    context.keyboard.press("KeyW");
    context.keyboard.press("KeyD");

    const input = context.applyInput();

    assert.deepEqual(
        input.move,
        [127, -127]
    );

    approximatelyEqual(
        context.player.move[0],
        Math.SQRT1_2
    );

    approximatelyEqual(
        context.player.move[1],
        -Math.SQRT1_2
    );

    approximatelyEqual(
        Math.hypot(...context.player.move),
        1
    );
});

// 4. Independent aiming.
test("preserves aiming opposite to keyboard movement", () => {
    const context = createTestContext();

    context.keyboard.press("KeyD");

    const aim = encodeAimAngle(Math.PI);

    context.applyInput(aim);

    assert.deepEqual(
        context.player.move,
        [1, 0]
    );

    approximatelyEqual(
        decodeAimAngle(context.player.aim),
        Math.PI
    );
});

// 5. Stationary aiming.
test("updates aiming while the player is stationary", () => {
    const context = createTestContext();

    const aim = encodeAimAngle(Math.PI / 2);

    context.applyInput(aim);

    assert.deepEqual(
        context.player.move,
        [0, 0]
    );

    assert.equal(
        context.player.aim,
        16384
    );
});

// 6. Independent keyboard changes.
test("changing movement does not change the aiming angle", () => {
    const context = createTestContext();

    const aim = encodeAimAngle(Math.PI);

    context.keyboard.press("KeyW");
    context.applyInput(aim);

    context.keyboard.clear();
    context.keyboard.press("KeyS");
    context.applyInput(aim);

    assert.deepEqual(
        context.player.move,
        [0, 1]
    );

    assert.equal(
        context.player.aim,
        aim
    );
});

// 7. Primary button synchronization.
test("applies the primary held button to player state", () => {
    const context = createTestContext();

    context.mouse.press(0);

    context.applyInput();

    assert.equal(
        context.player.fireHeld,
        true
    );

    assert.equal(
        context.player.firePress,
        1
    );

    assert.equal(
        context.player.secondaryHeld,
        false
    );
});

// 8. Independent mouse buttons.
test("applies simultaneous mouse button inputs independently", () => {
    const context = createTestContext();

    context.mouse.press(0);
    context.mouse.press(2);

    context.applyInput();

    assert.equal(
        context.player.fireHeld,
        true
    );

    assert.equal(
        context.player.secondaryHeld,
        true
    );

    assert.equal(
        context.player.firePress,
        1
    );

    assert.equal(
        context.player.secondaryPress,
        1
    );

    context.mouse.release(0);
    context.applyInput();

    assert.equal(
        context.player.fireHeld,
        false
    );

    assert.equal(
        context.player.secondaryHeld,
        true
    );
});

// 9. Short click preservation.
test("preserves a completed click in synchronized player state", () => {
    const context = createTestContext();

    context.mouse.press(0);
    context.mouse.release(0);

    context.applyInput();

    assert.equal(
        context.player.fireHeld,
        false
    );

    assert.equal(
        context.player.firePress,
        1
    );
});

// 10. Combined input.
test("applies movement aiming and mouse buttons together", () => {
    const context = createTestContext();

    context.keyboard.press("KeyW");
    context.mouse.press(0);

    const aim = encodeAimAngle(Math.PI / 2);

    context.applyInput(aim);

    assert.deepEqual(
        context.player.move,
        [0, -1]
    );

    assert.equal(
        context.player.aim,
        16384
    );

    assert.equal(
        context.player.fireHeld,
        true
    );

    assert.equal(
        context.player.firePress,
        1
    );

    assert.equal(context.player.health, 100);
    assert.equal(context.player.stamina, 100);
});

// 11. Repeated input samples.
test("reapplying identical input does not create additional presses", () => {
    const context = createTestContext();

    context.mouse.press(0);

    const input = context.sampleInput();

    for (let i = 0; i < 20; i++) {
        applyPlayerInput(
            context.player,
            input
        );
    }

    assert.equal(
        context.player.firePress,
        1
    );

    assert.equal(
        context.player.fireHeld,
        true
    );
});

// 12. Counter wrapping.
test("preserves mouse press counter wrapping", () => {
    const context = createTestContext();

    for (let i = 0; i < 255; i++) {
        context.mouse.press(0);
        context.mouse.release(0);
    }

    context.applyInput();

    assert.equal(
        context.player.firePress,
        255
    );

    context.mouse.press(0);

    context.applyInput();

    assert.equal(
        context.player.firePress,
        0
    );

    assert.equal(
        context.player.fireHeld,
        true
    );
});

// 13. Combined focus reset.
test("clears movement and held buttons while preserving aim and counters", () => {
    const context = createTestContext();

    const aim = encodeAimAngle(Math.PI);

    context.keyboard.press("KeyW");
    context.mouse.press(0);

    context.applyInput(aim);

    // Simulate input-state clearing.
    context.keyboard.clear();
    context.mouse.clearHeld();

    context.applyInput(aim);

    assert.deepEqual(
        context.player.move,
        [0, 0]
    );

    assert.equal(
        context.player.fireHeld,
        false
    );

    assert.equal(
        context.player.secondaryHeld,
        false
    );

    assert.equal(
        context.player.firePress,
        1
    );

    assert.equal(
        context.player.aim,
        aim
    );
});

// 14. Inactive and missing players.
test("ignores input for missing or inactive players", () => {
    const context = createTestContext();

    context.player.alive = false;

    context.keyboard.press("KeyW");
    context.mouse.press(0);

    const previousState =
        structuredClone(context.player);

    const input = context.sampleInput(16384);

    assert.doesNotThrow(() => {
        applyPlayerInput(undefined, input);
    });

    applyPlayerInput(
        context.player,
        input
    );

    assert.deepEqual(
        context.player,
        previousState
    );
});

// 15. Independent input objects and players.
test("keeps sampled inputs and separate players independent", () => {
    const first = createTestContext();
    const second = createTestContext();

    first.keyboard.press("KeyD");
    first.mouse.press(0);

    const input = first.sampleInput(16384);

    // Mutating a sample must not mutate
    // the underlying input trackers.
    input.move[0] = 0;
    input.mousePress[0] = 99;
    input.buttons.fire = false;

    first.applyInput(16384);
    second.applyInput();

    assert.deepEqual(
        first.player.move,
        [1, 0]
    );

    assert.equal(first.player.firePress, 1);
    assert.equal(first.player.fireHeld, true);

    assert.deepEqual(
        second.player.move,
        [0, 0]
    );

    assert.equal(second.player.firePress, 0);
    assert.equal(second.player.fireHeld, false);
    assert.equal(second.player.aim, 0);
});

// 16. Complete camera-to-aim pipeline.
test("converts camera-aware cursor aiming into authoritative player state", () => {
    const context = createTestContext();

    const playerPosition = {
        x: 100,
        y: 100
    };

    const camera = calculateCamera(
        playerPosition,
        {
            width: 1280,
            height: 720
        },
        {
            width: 3200,
            height: 3200
        },
        1
    );

    const mouseWorldPosition = screenToWorld(
        {
            x: 100,
            y: 200
        },
        camera
    );

    const angle = calculateAimAngle(
        playerPosition,
        mouseWorldPosition
    );

    const encodedAim = encodeAimAngle(angle);

    context.keyboard.press("KeyW");

    context.applyInput(encodedAim);

    // Moving up while aiming down.
    assert.deepEqual(
        context.player.move,
        [0, -1]
    );

    assert.equal(
        context.player.aim,
        16384
    );

    approximatelyEqual(
        decodeAimAngle(context.player.aim),
        Math.PI / 2
    );
});
