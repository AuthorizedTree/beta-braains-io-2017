
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    createShooterRecoilState,

    applyShooterRecoil,

    getShooterRecoilVelocity,

    advanceShooterRecoil,

    maintainShooterRecoil,

    clearShooterRecoil,
} from "../../src/combat/shooter-recoil.ts";


function createHuman() {
    return createCharacterPlayerState(
        1,
        0,
        "human",
    );
}


function createZombie() {
    return createCharacterPlayerState(
        2,
        1,
        "green-zombie",
    );
}


function assertApproximatelyEqual(
    actual,

    expected,
) {
    assert.ok(
        Math.abs(actual - expected) < 1e-8,

        `Expected ${actual} to approximately equal ${expected}`,
    );
}


function getMagnitude(
    state,

    player,
) {
    const velocity =
        getShooterRecoilVelocity(
            state,

            player.body,
        );

    return Math.hypot(
        velocity.x,

        velocity.y,
    );
}


test("new players have no shooter recoil", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    assert.deepEqual(
        getShooterRecoilVelocity(
            state,

            player.body,
        ),

        {
            x: 0,
            y: 0,
        },
    );
});


test("firing right applies recoil toward the left", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        state,

        player,

        0,

        100,

        true,
    );

    const velocity =
        getShooterRecoilVelocity(
            state,

            player.body,
        );

    assert.ok(
        velocity.x < 0,
    );

    assertApproximatelyEqual(
        velocity.y,

        0,
    );
});


test("firing left applies recoil toward the right", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        state,

        player,

        Math.PI,

        100,

        true,
    );

    const velocity =
        getShooterRecoilVelocity(
            state,

            player.body,
        );

    assert.ok(
        velocity.x > 0,
    );

    assertApproximatelyEqual(
        velocity.y,

        0,
    );
});


test("firing downward applies recoil upward", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        state,

        player,

        Math.PI / 2,

        100,

        true,
    );

    const velocity =
        getShooterRecoilVelocity(
            state,

            player.body,
        );

    assertApproximatelyEqual(
        velocity.x,

        0,
    );

    assert.ok(
        velocity.y < 0,
    );
});


test("higher individual recoil produces stronger movement", () => {
    const lowState =
        createShooterRecoilState();

    const highState =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        lowState,

        player,

        0,

        100,

        true,
    );

    applyShooterRecoil(
        highState,

        player,

        0,

        1000,

        true,
    );

    assert.ok(
        getMagnitude(
            highState,

            player,
        ) >

        getMagnitude(
            lowState,

            player,
        ),
    );
});


test("zombies cannot receive shooter recoil", () => {
    const state =
        createShooterRecoilState();

    const player =
        createZombie();

    applyShooterRecoil(
        state,

        player,

        0,

        100,

        true,
    );

    assert.equal(
        getMagnitude(
            state,

            player,
        ),

        0,
    );
});


test("dead humans cannot receive shooter recoil", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    player.alive = false;

    applyShooterRecoil(
        state,

        player,

        0,

        100,

        true,
    );

    assert.equal(
        getMagnitude(
            state,

            player,
        ),

        0,
    );
});


test("disabled recoil permissions prevent shooter movement effects", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        state,

        player,

        0,

        100,

        false,
    );

    assert.equal(
        getMagnitude(
            state,

            player,
        ),

        0,
    );
});


test("shooter recoil decays after a simulation tick", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        state,

        player,

        0,

        100,

        true,
    );

    const before =
        getMagnitude(
            state,

            player,
        );

    advanceShooterRecoil(
        state,
    );

    const after =
        getMagnitude(
            state,

            player,
        );

    assert.ok(
        after < before,
    );
});


test("clearing shooter recoil removes residual velocity", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        state,

        player,

        0,

        100,

        true,
    );

    clearShooterRecoil(
        state,

        player.body,
    );

    assert.equal(
        getMagnitude(
            state,

            player,
        ),

        0,
    );
});


test("recoil maintenance clears effects belonging to dead players", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        state,

        player,

        0,

        100,

        true,
    );

    player.alive = false;

    maintainShooterRecoil(
        state,

        {
            human: player,
        },

        true,
    );

    assert.equal(
        getMagnitude(
            state,

            player,
        ),

        0,
    );
});


test("recoil maintenance clears effects when weapons are disabled", () => {
    const state =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        state,

        player,

        0,

        100,

        true,
    );

    maintainShooterRecoil(
        state,

        {
            human: player,
        },

        false,
    );

    assert.equal(
        getMagnitude(
            state,

            player,
        ),

        0,
    );
});


test("shooter recoil state supports deterministic replay", () => {
    const original =
        createShooterRecoilState();

    const player =
        createHuman();

    applyShooterRecoil(
        original,

        player,

        0,

        300,

        true,
    );

    const restored =
        JSON.parse(
            JSON.stringify(
                original,
            ),
        );

    for (let tick = 0; tick < 100; tick++) {
        if (tick % 5 === 0) {
            const angle =
                tick * Math.PI / 32;

            applyShooterRecoil(
                original,

                player,

                angle,

                300,

                true,
            );

            applyShooterRecoil(
                restored,

                player,

                angle,

                300,

                true,
            );
        }

        advanceShooterRecoil(
            original,
        );

        advanceShooterRecoil(
            restored,
        );

        assert.deepEqual(
            original,

            restored,
        );
    }
});
