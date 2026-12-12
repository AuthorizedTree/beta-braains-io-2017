import test from "node:test";
import assert from "node:assert/strict";

import {
    transformHumanToZombie
} from "../../src/players/character-transformation.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    getCharacterMovementSpeed
} from "../../src/players/player-movement.ts";

function createHuman() {
    return createCharacterPlayerState(
        42,
        0,
        "human"
    );
}

// 1
test("supports initial red zombie transformation", () => {
    const player = createHuman();

    assert.equal(
        transformHumanToZombie(
            player,
            "red-zombie"
        ),
        true
    );

    assert.equal(
        player.faction,
        "zombie"
    );

    assert.equal(
        player.characterType,
        "red-zombie"
    );

    assert.equal(player.alive, true);
});

// 2
test("supports green and purple zombie transformations", () => {
    for (const type of [
        "green-zombie",
        "purple-zombie"
    ]) {
        const player = createHuman();

        assert.equal(
            transformHumanToZombie(
                player,
                type
            ),
            true
        );

        assert.equal(
            player.characterType,
            type
        );

        assert.equal(
            player.faction,
            "zombie"
        );

        assert.equal(
            getCharacterMovementSpeed(type),

            type === "purple-zombie"
                ? 230
                : 190
        );
    }
});

// 3
test("rejects unsupported transformation targets", () => {
    for (const type of [
        "human",
        "unknown",
        "zombie",
        null,
        undefined
    ]) {
        const player = createHuman();

        const before =
            structuredClone(player);

        assert.throws(
            () => transformHumanToZombie(
                player,
                type
            )
        );

        assert.deepEqual(
            player,
            before
        );
    }
});

// 4
test("does not transform inactive humans", () => {
    const player = createHuman();

    player.alive = false;

    const before =
        structuredClone(player);

    assert.equal(
        transformHumanToZombie(
            player,
            "green-zombie"
        ),
        false
    );

    assert.deepEqual(
        player,
        before
    );
});

// 5
test("prevents existing zombies from changing variants through repeated transformation", () => {
    for (const type of [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ]) {
        const player =
            createCharacterPlayerState(
                42,
                0,
                type
            );

        const before =
            structuredClone(player);

        assert.equal(
            transformHumanToZombie(
                player,
                "purple-zombie"
            ),
            false
        );

        assert.deepEqual(
            player,
            before
        );
    }
});

// 6
test("preserves identity physical body movement and aiming during transformation", () => {
    const player = createHuman();

    player.move = [1, 0];

    player.aim = 16384;

    player.fireHeld = true;

    player.firePress = 10;

    player.secondaryPress = 3;

    const before =
        structuredClone(player);

    assert.equal(
        transformHumanToZombie(
            player,
            "purple-zombie"
        ),
        true
    );

    assert.deepEqual(
        player,
        {
            ...before,

            faction: "zombie",

            characterType:
                "purple-zombie",

            health: 150,

            stamina: 0
        }
    );
});