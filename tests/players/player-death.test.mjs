import test from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    getPlayerLifecycleState
} from "../../src/players/player-lifecycle.ts";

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


test("transitions a living human into the dead state", () => {
    const player = createPlayer();

    const transitioned =
        transitionPlayerToDead(player);

    assert.equal(transitioned, true);

    assert.equal(player.alive, false);

    assert.equal(player.health, 0);

    assert.equal(
        getPlayerLifecycleState(player),
        "dead"
    );
});


test("supports death transitions for every zombie character type", () => {
    for (const characterType of CHARACTER_TYPES) {
        if (characterType === "human") {
            continue;
        }

        const player =
            createPlayer(characterType);

        assert.equal(
            transitionPlayerToDead(player),
            true
        );

        assert.equal(player.alive, false);

        assert.equal(player.health, 0);

        assert.equal(
            getPlayerLifecycleState(player),
            "dead"
        );
    }
});


test("clears active movement upon death", () => {
    const player = createPlayer();

    player.move = [0.5, -0.5];

    transitionPlayerToDead(player);

    assert.deepEqual(
        player.move,
        [0, 0]
    );
});


test("releases held combat buttons upon death", () => {
    const player = createPlayer();

    player.fireHeld = true;

    player.secondaryHeld = true;

    transitionPlayerToDead(player);

    assert.equal(
        player.fireHeld,
        false
    );

    assert.equal(
        player.secondaryHeld,
        false
    );
});


test("preserves mouse press sequence counters", () => {
    const player = createPlayer();

    player.firePress = 17;

    player.secondaryPress = 24;

    transitionPlayerToDead(player);

    assert.equal(player.firePress, 17);

    assert.equal(player.secondaryPress, 24);
});


test("preserves player identity and character information", () => {
    for (const characterType of CHARACTER_TYPES) {
        const player =
            createPlayer(characterType);

        player.aim = 32000;

        const original = {
            body: player.body,
            spawnSlot: player.spawnSlot,
            faction: player.faction,
            characterType: player.characterType,
            aim: player.aim,
            stamina: player.stamina
        };

        transitionPlayerToDead(player);

        assert.equal(
            player.body,
            original.body
        );

        assert.equal(
            player.spawnSlot,
            original.spawnSlot
        );

        assert.equal(
            player.faction,
            original.faction
        );

        assert.equal(
            player.characterType,
            original.characterType
        );

        assert.equal(
            player.aim,
            original.aim
        );

        assert.equal(
            player.stamina,
            original.stamina
        );
    }
});


test("prevents duplicate death transitions", () => {
    const player = createPlayer();

    assert.equal(
        transitionPlayerToDead(player),
        true
    );

    const snapshot =
        structuredClone(player);

    assert.equal(
        transitionPlayerToDead(player),
        false
    );

    assert.deepEqual(
        player,
        snapshot
    );
});


test("ignores missing players", () => {
    assert.equal(
        transitionPlayerToDead(undefined),
        false
    );
});


test("identical player states produce identical death transitions", () => {
    for (const characterType of CHARACTER_TYPES) {
        const first =
            createPlayer(characterType);

        first.move = [1, 0];

        first.fireHeld = true;

        first.firePress = 12;

        const second =
            structuredClone(first);

        const firstResult =
            transitionPlayerToDead(first);

        const secondResult =
            transitionPlayerToDead(second);

        assert.equal(
            firstResult,
            secondResult
        );

        assert.deepEqual(
            first,
            second
        );
    }
});


test("death transitions do not modify unrelated players", () => {
    const first = createPlayer();

    const second =
        createCharacterPlayerState(
            43,
            1,
            "green-zombie"
        );

    const snapshot =
        structuredClone(second);

    transitionPlayerToDead(first);

    assert.equal(first.alive, false);

    assert.equal(second.alive, true);

    assert.deepEqual(
        second,
        snapshot
    );
});


test("death transitions survive state serialization", () => {
    const player =
        createPlayer("purple-zombie");

    transitionPlayerToDead(player);

    const serialized =
        JSON.stringify(player);

    const restored =
        JSON.parse(serialized);

    assert.deepEqual(
        restored,
        player
    );

    assert.equal(
        getPlayerLifecycleState(restored),
        "dead"
    );

    assert.equal(
        transitionPlayerToDead(restored),
        false
    );
});


test("restoring a living snapshot reproduces the death transition", () => {
    const player = createPlayer();

    player.move = [1, 0];

    player.fireHeld = true;

    const snapshot =
        structuredClone(player);

    transitionPlayerToDead(player);

    const firstDeathState =
        structuredClone(player);

    const restored =
        structuredClone(snapshot);

    assert.equal(
        restored.alive,
        true
    );

    assert.equal(
        transitionPlayerToDead(restored),
        true
    );

    assert.deepEqual(
        restored,
        firstDeathState
    );
});