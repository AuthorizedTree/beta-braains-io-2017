import test from "node:test";
import assert from "node:assert/strict";

import {
    GAME_CONFIG
} from "../../src/config/game-config.ts";

import {
    createGameState
} from "../../src/game/game-state.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    transitionPlayerToDead,

    recordPlayerDeath
} from "../../src/players/player-death.ts";

import {
    getPlayerLifecycleState
} from "../../src/players/player-lifecycle.ts";

import {
    canPlayerRespawn,

    preparePlayerRespawn
} from "../../src/players/player-respawn.ts";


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


function createDeadPlayer(
    characterType = "human"
) {
    const player =
        createPlayer(characterType);

    transitionPlayerToDead(player);

    return player;
}


function createRequest(
    overrides = {}
) {
    return {
        allowed: true,

        spawnSlot: 3,

        characterType: "human",

        inputBaseline: {
            firePress: 17,

            secondaryPress: 24,

            reloadPress: 8
        },

        ...overrides
    };
}


test("missing players cannot respawn", () => {
    assert.equal(
        canPlayerRespawn(
            undefined,
            true
        ),

        false
    );

    assert.equal(
        preparePlayerRespawn(
            undefined,
            createRequest()
        ),

        undefined
    );
});


test("living players cannot initiate another respawn", () => {
    for (const characterType of CHARACTER_TYPES) {
        const player =
            createPlayer(characterType);

        assert.equal(
            canPlayerRespawn(
                player,
                true
            ),

            false
        );

        assert.equal(
            preparePlayerRespawn(
                player,
                createRequest()
            ),

            undefined
        );
    }
});


test("dead players require explicit respawn permission", () => {
    const player =
        createDeadPlayer();

    assert.equal(
        canPlayerRespawn(player),
        false
    );

    assert.equal(
        canPlayerRespawn(
            player,
            false
        ),
        false
    );

    assert.equal(
        canPlayerRespawn(
            player,
            true
        ),
        true
    );

    assert.equal(
        preparePlayerRespawn(
            player,

            createRequest({
                allowed: false
            })
        ),

        undefined
    );
});


test("authorized human respawn restores a living player state", () => {
    const player =
        createDeadPlayer();

    const prepared =
        preparePlayerRespawn(
            player,
            createRequest()
        );

    assert.ok(prepared);

    assert.equal(
        prepared.player.alive,
        true
    );

    assert.equal(
        prepared.player.faction,
        "human"
    );

    assert.equal(
        prepared.player.body,
        42
    );

    assert.equal(
        prepared.player.spawnSlot,
        3
    );

    assert.equal(
        getPlayerLifecycleState(
            prepared.player
        ),

        "alive-human"
    );
});


test("respawn initialization supports every registered character type", () => {
    for (const characterType of CHARACTER_TYPES) {
        const player =
            createDeadPlayer();

        const prepared =
            preparePlayerRespawn(
                player,

                createRequest({
                    characterType
                })
            );

        assert.ok(prepared);

        const expected =
            createCharacterPlayerState(
                42,
                3,
                characterType
            );

        assert.equal(
            prepared.player.health,
            expected.health
        );

        assert.equal(
            prepared.player.stamina,
            expected.stamina
        );

        assert.equal(
            prepared.player.faction,
            expected.faction
        );

        assert.equal(
            prepared.player.characterType,
            characterType
        );

        assert.equal(
            prepared.player.alive,
            true
        );
    }
});


test("respawn initialization clears active movement and combat inputs", () => {
    const player =
        createDeadPlayer();

    // Represent a dead state containing stale
    // input data that must not be reused.
    player.move = [1, -1];

    player.aim = 18000;

    player.fireHeld = true;

    player.secondaryHeld = true;

    const prepared =
        preparePlayerRespawn(
            player,
            createRequest()
        );

    assert.ok(prepared);

    assert.deepEqual(
        prepared.player.move,
        [0, 0]
    );

    assert.equal(
        prepared.player.aim,
        0
    );

    assert.equal(
        prepared.player.fireHeld,
        false
    );

    assert.equal(
        prepared.player.secondaryHeld,
        false
    );
});


test("respawn preserves the supplied input sequence baseline", () => {
    const player =
        createDeadPlayer();

    const request =
        createRequest({
            inputBaseline: {
                firePress: 255,

                secondaryPress: 0,

                reloadPress: 128
            }
        });

    const prepared =
        preparePlayerRespawn(
            player,
            request
        );

    assert.ok(prepared);

    assert.equal(
        prepared.player.firePress,
        255
    );

    assert.equal(
        prepared.player.secondaryPress,
        0
    );

    assert.deepEqual(
        prepared.inputBaseline,
        request.inputBaseline
    );

    assert.notStrictEqual(
        prepared.inputBaseline,
        request.inputBaseline
    );
});


test("respawn preparation rejects invalid numerical spawn slots", () => {
    const player =
        createDeadPlayer();

    const invalidSlots = [
        -1,
        1.5,
        NaN,
        Infinity
    ];

    for (const spawnSlot of invalidSlots) {
        assert.equal(
            preparePlayerRespawn(
                player,

                createRequest({
                    spawnSlot
                })
            ),

            undefined
        );
    }
});


test("respawn preparation rejects invalid input sequence counters", () => {
    const player =
        createDeadPlayer();

    const counterFields = [
        "firePress",

        "secondaryPress",

        "reloadPress"
    ];

    const invalidCounters = [
        -1,
        256,
        1.5,
        NaN,
        Infinity
    ];

    for (const field of counterFields) {
        for (const value of invalidCounters) {
            const request =
                createRequest();

            request.inputBaseline[field] =
                value;

            assert.equal(
                preparePlayerRespawn(
                    player,
                    request
                ),

                undefined
            );
        }
    }
});


test("respawn preparation preserves the original dead player state", () => {
    const player =
        createDeadPlayer(
            "purple-zombie"
        );

    const original =
        structuredClone(player);

    const prepared =
        preparePlayerRespawn(
            player,
            createRequest()
        );

    assert.ok(prepared);

    assert.notStrictEqual(
        prepared.player,
        player
    );

    assert.deepEqual(
        player,
        original
    );

    assert.equal(
        player.alive,
        false
    );

    assert.equal(
        prepared.player.alive,
        true
    );
});


test("identical respawn requests produce identical preparation results", () => {
    const player =
        createDeadPlayer(
            "green-zombie"
        );

    const request =
        createRequest();

    const first =
        preparePlayerRespawn(
            player,
            request
        );

    const second =
        preparePlayerRespawn(
            structuredClone(player),

            structuredClone(request)
        );

    assert.ok(first);

    assert.ok(second);

    assert.deepEqual(
        first,
        second
    );

    assert.notStrictEqual(
        first.player.move,
        second.player.move
    );
});


test("respawn preparation preserves authoritative death and infection history", () => {
    const state =
        createGameState(
            GAME_CONFIG.world.initialMapId
        );

    state.players["player-a"] =
        createPlayer();

    state.tick = 250;

    recordPlayerDeath(
        state,
        "player-a"
    );

    const original =
        structuredClone(state);

    const prepared =
        preparePlayerRespawn(
            state.players["player-a"],

            createRequest()
        );

    assert.ok(prepared);

    assert.equal(
        prepared.player.alive,
        true
    );

    // Preparation does not commit a respawn.
    assert.equal(
        state.players["player-a"].alive,
        false
    );

    assert.deepEqual(
        state,
        original
    );

    assert.equal(
        state.deathHistory.length,
        1
    );
});