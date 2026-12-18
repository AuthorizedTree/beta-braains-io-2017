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
    getPlayerLifecycleState,

    getLivingInfectionPlayers
} from "../../src/players/player-lifecycle.ts";

import {
    recordPlayerDeath
} from "../../src/players/player-death.ts";

import {
    applyInfectionContacts
} from "../../src/combat/player-infection.ts";

import {
    recordInfectionResults
} from "../../src/combat/infection-history.ts";


function createState() {
    const state = createGameState(
        GAME_CONFIG.world.initialMapId
    );

    state.players["human-a"] =
        createCharacterPlayerState(
            42,
            0,
            "human"
        );

    state.players["zombie-a"] =
        createCharacterPlayerState(
            43,
            1,
            "red-zombie"
        );

    state.tick = 120;

    return state;
}


function processInfection(
    state,

    enabled = true
) {
    const contacts = [
        {
            humanId: "human-a",

            zombieId: "zombie-a"
        }
    ];

    const results =
        applyInfectionContacts(
            state.players,

            contacts,

            state.mapId,

            state.tick,

            enabled
        );

    recordInfectionResults(
        state.infectionHistory,

        results
    );

    return results;
}


test("living infection player selection includes humans and zombies", () => {
    const state = createState();

    const living =
        getLivingInfectionPlayers(
            state.players
        );

    assert.deepEqual(
        Object.keys(living),
        ["human-a", "zombie-a"]
    );
});


test("living infection player selection excludes dead players", () => {
    const state = createState();

    recordPlayerDeath(
        state,
        "human-a"
    );

    const living =
        getLivingInfectionPlayers(
            state.players
        );

    assert.deepEqual(
        Object.keys(living),
        ["zombie-a"]
    );

    assert.ok(
        state.players["human-a"]
    );
});


test("infection player selection preserves original authoritative player references", () => {
    const state = createState();

    const living =
        getLivingInfectionPlayers(
            state.players
        );

    assert.strictEqual(
        living["human-a"],

        state.players["human-a"]
    );

    assert.strictEqual(
        living["zombie-a"],

        state.players["zombie-a"]
    );
});


test("ordinary infection changes a living human into a living zombie", () => {
    const state = createState();

    const originalBody =
        state.players["human-a"].body;

    const originalSpawnSlot =
        state.players["human-a"].spawnSlot;

    const results =
        processInfection(state);

    assert.equal(
        results.length,
        1
    );

    const player =
        state.players["human-a"];

    assert.equal(
        player.faction,
        "zombie"
    );

    assert.equal(
        player.alive,
        true
    );

    assert.equal(
        player.body,
        originalBody
    );

    assert.equal(
        player.spawnSlot,
        originalSpawnSlot
    );

    assert.equal(
        getPlayerLifecycleState(player),
        "alive-zombie"
    );
});


test("infection records infection history without recording a death", () => {
    const state = createState();

    const previousHistory =
        structuredClone(
            state.infectionHistory
        );

    const results =
        processInfection(state);

    assert.equal(
        results.length,
        1
    );

    assert.notDeepEqual(
        state.infectionHistory,
        previousHistory
    );

    assert.deepEqual(
        state.deathHistory,
        []
    );
});


test("dead humans cannot be infected or resurrected through contact", () => {
    const state = createState();

    recordPlayerDeath(
        state,
        "human-a"
    );

    const original =
        structuredClone(
            state.players["human-a"]
        );

    const results =
        processInfection(state);

    assert.equal(
        results.length,
        0
    );

    assert.deepEqual(
        state.players["human-a"],
        original
    );

    assert.equal(
        state.deathHistory.length,
        1
    );
});


test("dead zombies cannot initiate infection", () => {
    const state = createState();

    recordPlayerDeath(
        state,
        "zombie-a"
    );

    const original =
        structuredClone(
            state.players["human-a"]
        );

    const results =
        processInfection(state);

    assert.equal(
        results.length,
        0
    );

    assert.deepEqual(
        state.players["human-a"],
        original
    );
});


test("disabling infection preserves the existing player lifecycle", () => {
    const state = createState();

    const original =
        structuredClone(state);

    const results =
        processInfection(
            state,
            false
        );

    assert.equal(
        results.length,
        0
    );

    assert.deepEqual(
        state,
        original
    );
});


test("a previously infected living zombie can subsequently die", () => {
    const state = createState();

    const results =
        processInfection(state);

    assert.equal(
        results.length,
        1
    );

    assert.equal(
        state.players["human-a"].alive,
        true
    );

    const infectionSnapshot =
        structuredClone(
            state.infectionHistory
        );

    state.tick = 200;

    const death =
        recordPlayerDeath(
            state,
            "human-a"
        );

    assert.ok(death);

    assert.equal(
        death.faction,
        "zombie"
    );

    assert.equal(
        death.tick,
        200
    );

    assert.equal(
        state.players["human-a"].alive,
        false
    );

    assert.equal(
        state.deathHistory.length,
        1
    );

    assert.deepEqual(
        state.infectionHistory,
        infectionSnapshot
    );
});


test("rollback replay reproduces the same infection and death lifecycle", () => {
    const state = createState();

    const initialSnapshot =
        structuredClone(state);

    const firstResults =
        processInfection(state);

    assert.equal(
        firstResults.length,
        1
    );

    state.tick = 200;

    recordPlayerDeath(
        state,
        "human-a"
    );

    const expected =
        structuredClone(state);

    const restored =
        structuredClone(initialSnapshot);

    const replayResults =
        processInfection(restored);

    assert.deepEqual(
        replayResults,
        firstResults
    );

    restored.tick = 200;

    recordPlayerDeath(
        restored,
        "human-a"
    );

    assert.deepEqual(
        restored,
        expected
    );
});