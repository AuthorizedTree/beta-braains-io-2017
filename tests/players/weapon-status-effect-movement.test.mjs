
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    calculatePlayerVelocityWithKnockback,

    applyZombieKnockback,
} from "../../src/combat/player-knockback.ts";


const SCALE = 30;


function createZombie() {
    const player =
        createCharacterPlayerState(
            42,

            0,

            "green-zombie",
        );

    player.move = [1, 0];

    return player;
}


function calculateVelocity(
    player,

    effects = {},

    multiplier = 1,
) {
    return calculatePlayerVelocityWithKnockback(
        player,

        SCALE,

        effects,

        true,

        0,

        multiplier,
    );
}


function assertApproximatelyEqual(
    actual,

    expected,
) {
    assert.ok(
        Math.abs(actual - expected) < 1e-9,

        `Expected ${actual} to approximately equal ${expected}`,
    );
}


test("slow reduces voluntary movement by fifty percent", () => {
    const player = createZombie();

    const normal =
        calculateVelocity(player);

    const slowed =
        calculateVelocity(
            player,

            {},

            0.5,
        );

    assert.ok(normal.x > 0);

    assertApproximatelyEqual(
        slowed.x,

        normal.x * 0.5,
    );

    assertApproximatelyEqual(
        slowed.y,

        normal.y * 0.5,
    );
});


test("stun completely disables voluntary movement", () => {
    const player = createZombie();

    const stunned =
        calculateVelocity(
            player,

            {},

            0,
        );

    assertApproximatelyEqual(
        stunned.x,

        0,
    );

    assertApproximatelyEqual(
        stunned.y,

        0,
    );
});


test("stun and slow preserve external knockback", () => {
    const player = createZombie();

    const effects = {};

    applyZombieKnockback(
        effects,

        player,

        1,

        0,

        10,

        true,
    );

    const voluntary =
        calculateVelocity(player);

    const normal =
        calculateVelocity(
            player,

            effects,

            1,
        );

    const slowed =
        calculateVelocity(
            player,

            effects,

            0.5,
        );

    const stunned =
        calculateVelocity(
            player,

            effects,

            0,
        );

    const knockbackX =
        normal.x - voluntary.x;

    const knockbackY =
        normal.y - voluntary.y;

    assert.ok(knockbackX > 0);

    assertApproximatelyEqual(
        stunned.x,

        knockbackX,
    );

    assertApproximatelyEqual(
        stunned.y,

        knockbackY,
    );

    assertApproximatelyEqual(
        slowed.x,

        voluntary.x * 0.5 +
            knockbackX,
    );

    assertApproximatelyEqual(
        slowed.y,

        voluntary.y * 0.5 +
            knockbackY,
    );
});


test("status effects do not modify synchronized movement input", () => {
    const player = createZombie();

    const originalInput = [
        ...player.move,
    ];

    calculateVelocity(
        player,

        {},

        0,
    );

    calculateVelocity(
        player,

        {},

        0.5,
    );

    assert.deepEqual(
        player.move,

        originalInput,
    );
});



test("invalid voluntary movement multipliers are rejected", () => {
    const player = createZombie();

    for (const multiplier of [
        -1,

        2,

        NaN,

        Infinity,

        -Infinity,
    ]) {
        assert.throws(
            () =>
                calculateVelocity(
                    player,

                    {},

                    multiplier,
                ),

            {
                name: "RangeError",

                message:
                    "Voluntary movement multiplier must be between zero and one",
            },
        );
    }
});
