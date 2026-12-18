import test from "node:test";

import assert from "node:assert/strict";

import {
    createPlayerLifecycleDiagnosticSection

} from "../../client/debugging/player-lifecycle-diagnostics.ts";


function createTestDiagnostics() {
    return {
        tick: 100.5,

        respawnAllowed: false,

        visiblePlayerBodyIds: [1],

        players: {
            "player-b": {
                bodyId: 2,

                spawnSlot: 1,

                faction: "zombie",

                characterType: "green-zombie",

                alive: false,

                health: 0,

                bodyPresent: true,

                bodyEnabled: false,

                respawnEligible: false
            },

            "player-a": {
                bodyId: 1,

                spawnSlot: 0,

                faction: "human",

                characterType: "human",

                alive: true,

                health: 100,

                bodyPresent: true,

                bodyEnabled: true,

                respawnEligible: false
            }
        },

        deathHistory: [
            {
                tick: 90,

                playerId: "player-b",

                bodyId: 2,

                faction: "zombie",

                characterType: "green-zombie"
            }
        ],

        deathBodyPresence: [
            {
                playerId: "player-b",

                bodyId: 2,

                bodyPresent: true
            }
        ]
    };
}


function collect(
    source = createTestDiagnostics()
) {
    return createPlayerLifecycleDiagnosticSection(
        source,

        "player-a",

        true
    );
}


test("disables lifecycle diagnostics when not requested", () => {
    const section =
        createPlayerLifecycleDiagnosticSection(
            createTestDiagnostics(),

            "player-a",

            false
        );

    assert.equal(section.status, "disabled");

    assert.equal(section.data, null);
});


test("reports unavailable simulation lifecycle data", () => {
    const section =
        createPlayerLifecycleDiagnosticSection(
            null,

            "player-a",

            true
        );

    assert.equal(
        section.status,

        "unavailable"
    );
});


test("counts living and dead players", () => {
    const { data } = collect();

    assert.equal(data.playerCount, 2);

    assert.equal(data.aliveCount, 1);

    assert.equal(data.deadCount, 1);
});


test("preserves deterministic player ordering", () => {
    const { data } = collect();

    assert.deepEqual(
        data.players.map(
            player => player.playerId
        ),

        ["player-a", "player-b"]
    );
});


test("identifies the local player", () => {
    const { data } = collect();

    assert.equal(
        data.players[0].isLocal,

        true
    );

    assert.equal(
        data.players[1].isLocal,

        false
    );
});


test("preserves body presence and activation", () => {
    const { data } = collect();

    assert.equal(
        data.players[0].bodyPresent,

        true
    );

    assert.equal(
        data.players[0].bodyEnabled,

        true
    );

    assert.equal(
        data.players[1].bodyPresent,

        true
    );

    assert.equal(
        data.players[1].bodyEnabled,

        false
    );
});


test("identifies visible and hidden players", () => {
    const { data } = collect();

    assert.equal(
        data.players[0].visible,

        true
    );

    assert.equal(
        data.players[1].visible,

        false
    );
});


test("preserves synchronized death history", () => {
    const { data } = collect();

    assert.equal(
        data.deathEventCount,

        1
    );

    assert.equal(
        data.deathHistory[0].tick,

        90
    );

    assert.equal(
        data.deathHistory[0].playerId,

        "player-b"
    );
});


test("identifies disconnected death records", () => {
    const source =
        createTestDiagnostics();

    delete source.players["player-b"];

    source.deathBodyPresence[0].bodyPresent =
        false;

    const { data } = collect(source);

    assert.equal(
        data.disconnectedDeathRecordCount,

        1
    );

    assert.deepEqual(
        data.disconnectedPlayerIds,

        ["player-b"]
    );

    assert.equal(
        data.deathHistory[0].playerRecordPresent,

        false
    );

    assert.equal(
        data.deathHistory[0]
            .bodyIdCurrentlyPresent,

        false
    );
});


test("distinguishes reused body identifiers from old owners", () => {
    const source =
        createTestDiagnostics();

    delete source.players["player-b"];

    source.players["player-c"] = {
        bodyId: 2,

        spawnSlot: 1,

        faction: "human",

        characterType: "human",

        alive: true,

        health: 100,

        bodyPresent: true,

        bodyEnabled: true,

        respawnEligible: false
    };

    const { data } = collect(source);

    const deathEvent =
        data.deathHistory[0];

    assert.equal(
        deathEvent.playerRecordPresent,

        false
    );

    assert.equal(
        deathEvent.bodyIdCurrentlyPresent,

        true
    );

    assert.equal(
        deathEvent.bodyIdCurrentlyAssignedTo,

        "player-c"
    );
});


test("preserves current respawn restrictions", () => {
    const { data } = collect();

    assert.equal(
        data.respawnAllowed,

        false
    );

    assert.equal(
        data.players[0].respawnEligible,

        false
    );

    assert.equal(
        data.players[1].respawnEligible,

        false
    );
});


test("does not modify synchronized lifecycle data", () => {
    const source =
        createTestDiagnostics();

    const before =
        structuredClone(source);

    collect(source);

    assert.deepEqual(
        source,

        before
    );
});


test("preserves fractional render ticks", () => {
    const { data } = collect();

    assert.equal(
        data.observedTick,

        100.5
    );
});


test("creates independent death event diagnostic records", () => {
    const source =
        createTestDiagnostics();

    const { data } = collect(source);

    source.deathHistory[0].tick = 200;

    assert.equal(
        data.deathHistory[0].tick,

        90
    );
});