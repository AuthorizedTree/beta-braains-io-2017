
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

function velocity(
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

test("slow halves voluntary zombie movement", () => {
    const player =
        createZombie();

    const normal =
        velocity(player);

    const slowed =
        velocity(player, {}, 0.5);

    assert.ok(normal.x > 0);

    assert.equal(
        slowed.x,

        normal.x * 0.5,
    );

    assert.equal(
        slowed.y,

        normal.y * 0.5,
    );
});

test("stun removes voluntary movement", () => {
    const player =
        createZombie();

    const stunned =
        velocity(player, {}, 0);

    assert.ok(stunned.x === 0);

    assert.ok(stunned.y === 0);
});

test("slow and stun preserve external knockback", () => {
    const player =
        createZombie();

    const effects = {};

    applyZombieKnockback(
        effects,

        player,

        1,

        0,

        10,

        true,
    );

    const normal =
        velocity(player, {}, 1);

    const knockedBack =
        velocity(player, effects, 0);

    const slowed =
        velocity(player, effects, 0.5);

    assert.ok(
        knockedBack.x > 0,
    );

    assert.ok(
        Math.abs(
            slowed.x -
            (
                normal.x * 0.5 +
                knockedBack.x
            )
        ) < 1e-9,
    );
});

test("status effects preserve synchronized movement input", () => {
    const player =
        createZombie();

    const original =
        JSON.stringify(player);

    velocity(player, {}, 0);

    velocity(player, {}, 0.5);

    assert.equal(
        JSON.stringify(player),

        original,
    );
});

test("invalid movement multipliers are rejected", () => {
    const player =
        createZombie();

    for (const multiplier of [
        -1,

        2,

        NaN,

        Infinity,
    ]) {
        assert.throws(
            () =>
                velocity(
                    player,

                    {},

                    multiplier,
                ),

            /Voluntary movement multiplier/,
        );
    }
});
