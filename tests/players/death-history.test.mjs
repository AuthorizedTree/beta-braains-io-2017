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
    recordPlayerDeath
} from "../../src/players/player-death.ts";

import {
    createDeathHistory
} from "../../src/players/death-history.ts";


function createState() {
    return createGameState(
        GAME_CONFIG.world.initialMapId
    );
}


function addPlayer(
    state,
    playerId = "player-a",
    characterType = "human",
    bodyId = 42,
    spawnSlot = 0
) {
    const player =
        createCharacterPlayerState(
            bodyId,
            spawnSlot,
            characterType
        );

    state.players[playerId] = player;

    return player;
}


test("initializes an empty death history", () => {
    const state = createState();

    assert.deepEqual(
        state.deathHistory,
        []
    );

    assert.deepEqual(
        createDeathHistory(),
        []
    );
});


test("keeps death histories independent between game states", () => {
    const first = createState();

    const second = createState();

    assert.notStrictEqual(
        first.deathHistory,
        second.deathHistory
    );

    addPlayer(first);

    recordPlayerDeath(
        first,
        "player-a"
    );

    assert.equal(
        first.deathHistory.length,
        1
    );

    assert.equal(
        second.deathHistory.length,
        0
    );
});


test("records a successful human death transition", () => {
    const state = createState();

    const player = addPlayer(state);

    state.tick = 240;

    const event =
        recordPlayerDeath(
            state,
            "player-a"
        );

    assert.deepEqual(
        event,
        {
            tick: 240,

            playerId: "player-a",

            bodyId: 42,

            faction: "human",

            characterType: "human"
        }
    );

    assert.equal(
        player.alive,
        false
    );

    assert.equal(
        player.health,
        0
    );

    assert.deepEqual(
        state.deathHistory,
        [event]
    );
});


test("records every zombie character type", () => {
    const characterTypes = [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ];

    for (const characterType of characterTypes) {
        const state = createState();

        const player = addPlayer(
            state,
            "player-a",
            characterType
        );

        const event =
            recordPlayerDeath(
                state,
                "player-a"
            );

        assert.ok(event);

        assert.equal(
            event.faction,
            "zombie"
        );

        assert.equal(
            event.characterType,
            characterType
        );

        assert.equal(
            player.alive,
            false
        );

        assert.equal(
            state.deathHistory.length,
            1
        );
    }
});


test("prevents duplicate death history events", () => {
    const state = createState();

    addPlayer(state);

    state.tick = 100;

    const first =
        recordPlayerDeath(
            state,
            "player-a"
        );

    assert.ok(first);

    state.tick = 101;

    const second =
        recordPlayerDeath(
            state,
            "player-a"
        );

    assert.equal(
        second,
        undefined
    );

    assert.equal(
        state.deathHistory.length,
        1
    );

    assert.equal(
        state.deathHistory[0].tick,
        100
    );
});


test("does not record deaths for missing players", () => {
    const state = createState();

    assert.equal(
        recordPlayerDeath(
            state,
            "missing-player"
        ),
        undefined
    );

    assert.equal(
        recordPlayerDeath(
            state,
            "toString"
        ),
        undefined
    );

    assert.deepEqual(
        state.deathHistory,
        []
    );
});


test("supports multiple player deaths during the same tick", () => {
    const state = createState();

    addPlayer(
        state,
        "player-a",
        "human",
        42,
        0
    );

    addPlayer(
        state,
        "player-b",
        "green-zombie",
        43,
        1
    );

    state.tick = 500;

    recordPlayerDeath(
        state,
        "player-a"
    );

    recordPlayerDeath(
        state,
        "player-b"
    );

    assert.equal(
        state.deathHistory.length,
        2
    );

    assert.deepEqual(
        state.deathHistory.map(
            event => event.tick
        ),
        [500, 500]
    );

    assert.deepEqual(
        state.deathHistory.map(
            event => event.playerId
        ),
        ["player-a", "player-b"]
    );
});


test("preserves chronological death processing order", () => {
    const state = createState();

    addPlayer(
        state,
        "player-a",
        "human",
        42,
        0
    );

    addPlayer(
        state,
        "player-b",
        "red-zombie",
        43,
        1
    );

    state.tick = 120;

    recordPlayerDeath(
        state,
        "player-a"
    );

    state.tick = 180;

    recordPlayerDeath(
        state,
        "player-b"
    );

    assert.deepEqual(
        state.deathHistory.map(
            event => event.tick
        ),
        [120, 180]
    );
});


test("preserves death history after player removal", () => {
    const state = createState();

    addPlayer(state);

    recordPlayerDeath(
        state,
        "player-a"
    );

    const original =
        structuredClone(
            state.deathHistory
        );

    delete state.players["player-a"];

    assert.deepEqual(
        state.deathHistory,
        original
    );

    assert.equal(
        state.deathHistory.length,
        1
    );
});


test("keeps death events separate from infection history", () => {
    const state = createState();

    addPlayer(state);

    const originalInfections =
        structuredClone(
            state.infectionHistory
        );

    recordPlayerDeath(
        state,
        "player-a"
    );

    assert.deepEqual(
        state.infectionHistory,
        originalInfections
    );

    assert.equal(
        state.deathHistory.length,
        1
    );
});


test("death history survives JSON serialization", () => {
    const state = createState();

    addPlayer(
        state,
        "player-a",
        "purple-zombie"
    );

    state.tick = 350;

    recordPlayerDeath(
        state,
        "player-a"
    );

    const serialized =
        JSON.stringify(
            state.deathHistory
        );

    const restored =
        JSON.parse(serialized);

    assert.deepEqual(
        restored,
        state.deathHistory
    );
});


test("rollback restoration reproduces identical death events", () => {
    const state = createState();

    addPlayer(
        state,
        "player-a",
        "human",
        42,
        0
    );

    addPlayer(
        state,
        "player-b",
        "green-zombie",
        43,
        1
    );

    state.tick = 100;

    recordPlayerDeath(
        state,
        "player-a"
    );

    state.tick = 200;

    const snapshot =
        structuredClone(state);

    const firstEvent =
        recordPlayerDeath(
            state,
            "player-b"
        );

    const expected =
        structuredClone(
            state.deathHistory
        );

    const restored =
        structuredClone(snapshot);

    assert.equal(
        restored.players["player-b"].alive,
        true
    );

    assert.equal(
        restored.deathHistory.length,
        1
    );

    const replayedEvent =
        recordPlayerDeath(
            restored,
            "player-b"
        );

    assert.deepEqual(
        replayedEvent,
        firstEvent
    );

    assert.deepEqual(
        restored.deathHistory,
        expected
    );

    assert.deepEqual(
        restored.players,
        state.players
    );

    assert.equal(
        restored.deathHistory.length,
        2
    );
});