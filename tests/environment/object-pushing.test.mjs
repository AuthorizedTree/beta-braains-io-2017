
import test from "node:test";
import assert from "node:assert/strict";

import {
    createPushingLab,
    LAB_CONFIG
} from "../../scripts/lib/pushing-lab.mjs";

const RIGHT = [127, 0];

const LEFT = [-127, 0];

const NEUTRAL = [0, 0];

function advance(
    lab,
    ticks,
    inputs = [NEUTRAL]
) {
    for (let i = 0; i < ticks; i++) {
        lab.step(inputs);
    }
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

// 1
test("keeps environmental objects stationary without contact", () => {
    const lab = createPushingLab();

    const before = lab.snapshot().objects[0];

    advance(lab, 40);

    const after = lab.snapshot().objects[0];

    approximatelyEqual(after.x, before.x);
    approximatelyEqual(after.y, before.y);
    approximatelyEqual(after.angle, before.angle);
});

// 2
test("pushes an environmental object through player movement", () => {
    const lab = createPushingLab();

    const before = lab.snapshot().objects[0];

    advance(lab, 40, [RIGHT]);

    const after = lab.snapshot().objects[0];

    assert.ok(
        after.x > before.x + 20,

        `Object displacement: ${after.displacement}`
    );
});

// 3
test("preserves approximate alignment during centered pushing", () => {
    const lab = createPushingLab();

    advance(lab, 40, [RIGHT]);

    const object = lab.snapshot().objects[0];

    assert.ok(
        Math.abs(object.y - 300) < 2,

        `Unexpected vertical displacement: ${object.y}`
    );

    assert.ok(
        Math.abs(object.angle) < 0.05,

        `Unexpected rotation: ${object.angle}`
    );
});

// 4
test("rotates environmental objects during off-center pushing", () => {
    const lab = createPushingLab({
        playerPositions: [
            { x: 240, y: 278 }
        ]
    });

    let maximumRotation = 0;

    for (let i = 0; i < 40; i++) {
        lab.step([RIGHT]);

        const angle =
            lab.snapshot().objects[0].angle;

        maximumRotation = Math.max(
            maximumRotation,
            Math.abs(angle)
        );
    }

    assert.ok(
        maximumRotation > 0.05,

        `Maximum rotation: ${maximumRotation}`
    );
});

// 5
test("slows movable objects after player input stops", () => {
    const lab = createPushingLab();

    advance(lab, 20, [RIGHT]);

    const moving = lab.snapshot().objects[0];

    assert.ok(
        moving.speed > 1,

        "Object must be moving before release"
    );

    advance(lab, 40, [NEUTRAL]);

    const stopped = lab.snapshot().objects[0];

    assert.ok(
        stopped.speed < moving.speed
    );

    assert.ok(
        stopped.speed < 1,

        `Remaining object speed: ${stopped.speed}`
    );
});

// 6
test("prevents centered movable objects from passing through a static wall", () => {
    const lab = createPushingLab();

    advance(lab, 160, [RIGHT]);

    const object = lab.snapshot().objects[0];

    const projectedHalfWidth =
        Math.abs(Math.cos(object.angle)) *
            object.collisionWidth / 2 +
        Math.abs(Math.sin(object.angle)) *
            object.collisionHeight / 2;

    const rightEdge =
        object.x + projectedHalfWidth;

    // Small tolerance for physics contact slop.
    assert.ok(
        rightEdge <= LAB_CONFIG.wallLeft + 3,

        `Object right edge: ${rightEdge}`
    );

    assert.ok(
        object.x > 360 + 100,

        "Object must have been pushed toward the wall"
    );

    assert.ok(
        Math.abs(
            rightEdge - LAB_CONFIG.wallLeft
        ) < 5,

        "Object should reach the wall"
    );
});

// 7
test("transfers pushing momentum between multiple movable objects", () => {
    const lab = createPushingLab({
        cratePositions: [
            { x: 360, y: 300 },
            { x: 445, y: 300 }
        ]
    });

    advance(lab, 60, [RIGHT]);

    const [first, second] =
        lab.snapshot().objects;

    assert.ok(first.x > 370);

    assert.ok(
        second.x > 455,

        `Second object position: ${second.x}`
    );
});

// 8
test("supports multiple players pushing the same object", () => {
    const lab = createPushingLab({
        playerPositions: [
            { x: 240, y: 278 },
            { x: 240, y: 322 }
        ]
    });

    advance(
        lab,
        40,
        [RIGHT, RIGHT]
    );

    const state = lab.snapshot();

    assert.equal(state.players.length, 2);

    assert.ok(
        state.objects[0].x > 390,

        `Object position: ${state.objects[0].x}`
    );

    for (const player of state.players) {
        assert.ok(player.x > 240);
    }
});

// 9
test("supports pushing objects in the opposite direction", () => {
    const lab = createPushingLab({
        playerPositions: [
            { x: 480, y: 300 }
        ]
    });

    advance(lab, 40, [LEFT]);

    const object = lab.snapshot().objects[0];

    assert.ok(
        object.x < 340,

        `Object position: ${object.x}`
    );
});

// 10
test("produces repeatable pushing results without altering original placements", () => {
    const first = createPushingLab();
    const second = createPushingLab();

    for (const lab of [first, second]) {
        advance(lab, 30, [RIGHT]);
        advance(lab, 20, [NEUTRAL]);
    }

    const a = first.snapshot();
    const b = second.snapshot();

    approximatelyEqual(
        a.objects[0].x,
        b.objects[0].x
    );

    approximatelyEqual(
        a.objects[0].y,
        b.objects[0].y
    );

    approximatelyEqual(
        a.objects[0].angle,
        b.objects[0].angle
    );

    approximatelyEqual(
        a.players[0].x,
        b.players[0].x
    );

    const original =
        Object.values(first.environment)[0];

    assert.equal(original.initialX, 360);
    assert.equal(original.initialY, 300);
    assert.equal(original.initialAngle, 0);

    assert.ok(a.objects[0].displacement > 20);
});
