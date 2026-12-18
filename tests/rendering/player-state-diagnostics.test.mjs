import test from "node:test";

import assert from "node:assert/strict";

import {
    createCharacterPlayerState

} from "../../src/players/player-state.ts";

import {
    createPlayerStateDiagnosticSection

} from "../../client/debugging/player-state-diagnostics.ts";


function createTestPlayers() {
    return {
        "player-b":
            createCharacterPlayerState(
                2,
                1,
                "green-zombie"
            ),

        "player-a":
            createCharacterPlayerState(
                1,
                0,
                "human"
            )
    };
}


test("disables player diagnostics when not enabled", () => {
    const section =
        createPlayerStateDiagnosticSection(
            createTestPlayers(),

            "player-a",

            false
        );

    assert.equal(
        section.status,
        "disabled"
    );

    assert.equal(
        section.data,
        null
    );
});


test("reports unavailable synchronized player state", () => {
    const section =
        createPlayerStateDiagnosticSection(
            undefined,

            "player-a",

            true
        );

    assert.equal(
        section.status,
        "unavailable"
    );
});


test("supports an empty player registry", () => {
    const section =
        createPlayerStateDiagnosticSection(
            {},

            null,

            true
        );

    assert.equal(
        section.status,
        "available"
    );

    assert.equal(
        section.data.playerCount,
        0
    );

    assert.deepEqual(
        section.data.players,
        []
    );
});


test("reports the total number of players", () => {
    const section =
        createPlayerStateDiagnosticSection(
            createTestPlayers(),

            "player-a",

            true
        );

    assert.equal(
        section.data.playerCount,
        2
    );

    assert.equal(
        section.data.aliveCount,
        2
    );
});


test("preserves deterministic player ordering", () => {
    const section =
        createPlayerStateDiagnosticSection(
            createTestPlayers(),

            "player-a",

            true
        );

    assert.deepEqual(
        section.data.players.map(
            player => player.playerId
        ),

        ["player-a", "player-b"]
    );
});


test("identifies the local player", () => {
    const section =
        createPlayerStateDiagnosticSection(
            createTestPlayers(),

            "player-a",

            true
        );

    assert.equal(
        section.data.localPlayerPresent,
        true
    );

    assert.equal(
        section.data.players[0].isLocal,
        true
    );

    assert.equal(
        section.data.players[1].isLocal,
        false
    );
});


test("reports missing local player identity", () => {
    const section =
        createPlayerStateDiagnosticSection(
            createTestPlayers(),

            "missing-player",

            true
        );

    assert.equal(
        section.data.localPlayerPresent,
        false
    );
});


test("preserves player body and spawn information", () => {
    const section =
        createPlayerStateDiagnosticSection(
            createTestPlayers(),

            "player-a",

            true
        );

    const player =
        section.data.players[0];

    assert.equal(
        player.bodyId,
        1
    );

    assert.equal(
        player.spawnSlot,
        0
    );
});


test("preserves player health and stamina", () => {
    const players =
        createTestPlayers();

    players["player-a"].health = 75;

    players["player-a"].stamina = 60;

    const section =
        createPlayerStateDiagnosticSection(
            players,

            "player-a",

            true
        );

    assert.equal(
        section.data.players[0].health,
        75
    );

    assert.equal(
        section.data.players[0].stamina,
        60
    );
});


test("counts living humans and zombies", () => {
    const section =
        createPlayerStateDiagnosticSection(
            createTestPlayers(),

            "player-a",

            true
        );

    assert.equal(
        section.data.livingHumanCount,
        1
    );

    assert.equal(
        section.data.livingZombieCount,
        1
    );
});


test("includes dead players separately from living players", () => {
    const players =
        createTestPlayers();

    players["player-a"].alive = false;

    players["player-a"].health = 0;

    const section =
        createPlayerStateDiagnosticSection(
            players,

            "player-a",

            true
        );

    assert.equal(
        section.data.playerCount,
        2
    );

    assert.equal(
        section.data.aliveCount,
        1
    );

    assert.equal(
        section.data.deadCount,
        1
    );

    assert.equal(
        section.data.livingHumanCount,
        0
    );

    assert.equal(
        section.data.livingZombieCount,
        1
    );
});


test("does not modify synchronized player state", () => {
    const players =
        createTestPlayers();

    const before =
        structuredClone(players);

    createPlayerStateDiagnosticSection(
        players,

        "player-a",

        true
    );

    assert.deepEqual(
        players,

        before
    );
});


test("creates detached player diagnostic records", () => {
    const players =
        createTestPlayers();

    const section =
        createPlayerStateDiagnosticSection(
            players,

            "player-a",

            true
        );

    players["player-a"].health = 0;

    assert.equal(
        section.data.players[0].health,

        100
    );
});