import test from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
    applyPlayerInput
} from "../../src/players/player-state.ts";

import {
    transitionPlayerToDead
} from "../../src/players/player-death.ts";


const CHARACTER_TYPES = [
    "human",
    "red-zombie",
    "green-zombie",
    "purple-zombie"
];


function createPlayer(
    characterType = "human"
) {
    return createCharacterPlayerState(
        42,
        0,
        characterType
    );
}


function createActiveInput() {
    return {
        move: [127, 0],

        aim: 32000,

        mousePress: [15, 25],

        buttons: {
            boost: true,
            fire: true,
            secondary: true
        }
    };
}


test("living humans continue accepting movement input", () => {
    const player = createPlayer();

    applyPlayerInput(
        player,
        createActiveInput()
    );

    assert.deepEqual(
        player.move,
        [1, 0]
    );

    assert.equal(
        player.aim,
        32000
    );
});


test("living human input preserves combat button processing", () => {
    const player = createPlayer();

    applyPlayerInput(
        player,
        createActiveInput()
    );

    assert.equal(
        player.fireHeld,
        true
    );

    assert.equal(
        player.secondaryHeld,
        true
    );

    assert.equal(
        player.firePress,
        15
    );

    assert.equal(
        player.secondaryPress,
        25
    );
});


test("living zombies continue accepting movement and aiming input", () => {
    for (const characterType of CHARACTER_TYPES) {
        if (characterType === "human") {
            continue;
        }

        const player =
            createPlayer(characterType);

        applyPlayerInput(
            player,
            createActiveInput()
        );

        assert.deepEqual(
            player.move,
            [1, 0]
        );

        assert.equal(
            player.aim,
            32000
        );
    }
});


test("dead players cannot initiate movement", () => {
    const player = createPlayer();

    transitionPlayerToDead(player);

    applyPlayerInput(
        player,
        createActiveInput()
    );

    assert.deepEqual(
        player.move,
        [0, 0]
    );
});


test("dead players cannot change their aiming direction", () => {
    const player = createPlayer();

    player.aim = 8000;

    transitionPlayerToDead(player);

    applyPlayerInput(
        player,
        createActiveInput()
    );

    assert.equal(
        player.aim,
        8000
    );
});


test("dead players cannot reactivate combat buttons", () => {
    const player = createPlayer();

    player.fireHeld = true;

    player.secondaryHeld = true;

    transitionPlayerToDead(player);

    applyPlayerInput(
        player,
        createActiveInput()
    );

    assert.equal(
        player.fireHeld,
        false
    );

    assert.equal(
        player.secondaryHeld,
        false
    );
});


test("dead players cannot advance mouse press counters", () => {
    const player = createPlayer();

    player.firePress = 3;

    player.secondaryPress = 7;

    transitionPlayerToDead(player);

    applyPlayerInput(
        player,
        createActiveInput()
    );

    assert.equal(
        player.firePress,
        3
    );

    assert.equal(
        player.secondaryPress,
        7
    );
});


test("every dead character type rejects new player input", () => {
    for (const characterType of CHARACTER_TYPES) {
        const player =
            createPlayer(characterType);

        transitionPlayerToDead(player);

        const snapshot =
            structuredClone(player);

        applyPlayerInput(
            player,
            createActiveInput()
        );

        assert.deepEqual(
            player,
            snapshot
        );
    }
});


test("repeated multiplayer inputs cannot reactivate a dead player", () => {
    const player = createPlayer();

    transitionPlayerToDead(player);

    const snapshot =
        structuredClone(player);

    for (let i = 0; i < 100; i++) {
        const input =
            createActiveInput();

        input.aim = i * 100;

        input.mousePress = [
            i + 1,
            i + 2
        ];

        applyPlayerInput(
            player,
            input
        );
    }

    assert.deepEqual(
        player,
        snapshot
    );
});


test("ignores inputs targeting missing players", () => {
    assert.doesNotThrow(() => {
        applyPlayerInput(
            undefined,
            createActiveInput()
        );
    });
});


test("dead player input rejection does not affect living players", () => {
    const deadPlayer =
        createPlayer();

    const livingPlayer =
        createCharacterPlayerState(
            43,
            1,
            "human"
        );

    transitionPlayerToDead(
        deadPlayer
    );

    const input =
        createActiveInput();

    applyPlayerInput(
        deadPlayer,
        input
    );

    applyPlayerInput(
        livingPlayer,
        input
    );

    assert.deepEqual(
        deadPlayer.move,
        [0, 0]
    );

    assert.deepEqual(
        livingPlayer.move,
        [1, 0]
    );

    assert.equal(
        deadPlayer.fireHeld,
        false
    );

    assert.equal(
        livingPlayer.fireHeld,
        true
    );
});