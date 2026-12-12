import test from "node:test";
import assert from "node:assert/strict";

import {
    MAX_RECENT_INFECTIONS,
    createInfectionHistory,
    recordInfectionResults,
    createInfectionHistorySnapshot
} from "../../src/combat/infection-history.ts";

import {
    createGameState
} from "../../src/game/game-state.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    applyInfectionContacts
} from "../../src/combat/player-infection.ts";

function createResult(index) {
    return {
        zombieId: "zombie-A",

        humanId: `human-${index}`,

        characterType: "green-zombie",

        tick: index
    };
}

// 1
test("initializes independent infection histories in authoritative game state", () => {
    const first =
        createGameState("fortress-v1");

    const second =
        createGameState("fortress-v1");

    assert.deepEqual(
        first.infectionHistory,
        {
            total: 0,
            recent: []
        }
    );

    assert.notStrictEqual(
        first.infectionHistory,

        second.infectionHistory
    );

    recordInfectionResults(
        first.infectionHistory,
        [createResult(1)]
    );

    assert.equal(
        first.infectionHistory.total,
        1
    );

    assert.equal(
        second.infectionHistory.total,
        0
    );
});

// 2
test("records successful infection results without sharing mutable event objects", () => {
    const history =
        createInfectionHistory();

    const results = [
        createResult(1),
        createResult(2)
    ];

    recordInfectionResults(
        history,
        results
    );

    assert.equal(
        history.total,
        2
    );

    assert.deepEqual(
        history.recent,
        results
    );

    assert.notStrictEqual(
        history.recent[0],
        results[0]
    );

    results[0].humanId = "modified";

    assert.equal(
        history.recent[0].humanId,
        "human-1"
    );
});

// 3
test("does not modify infection history when no infections occur", () => {
    const history =
        createInfectionHistory();

    recordInfectionResults(
        history,
        [createResult(1)]
    );

    const before =
        structuredClone(history);

    recordInfectionResults(
        history,
        []
    );

    assert.deepEqual(
        history,
        before
    );
});

// 4
test("bounds recent infection history while preserving the total count", () => {
    const history =
        createInfectionHistory();

    const count =
        MAX_RECENT_INFECTIONS + 36;

    for (let index = 0; index < count; index++) {
        recordInfectionResults(
            history,
            [createResult(index)]
        );
    }

    assert.equal(
        history.total,
        count
    );

    assert.equal(
        history.recent.length,
        MAX_RECENT_INFECTIONS
    );

    assert.equal(
        history.recent[0].tick,
        36
    );

    assert.equal(
        history.recent.at(-1).tick,
        count - 1
    );
});

// 5
test("creates independent serializable infection snapshots", () => {
    const history =
        createInfectionHistory();

    recordInfectionResults(
        history,
        [createResult(1)]
    );

    const snapshot =
        createInfectionHistorySnapshot(
            history
        );

    assert.deepEqual(
        snapshot,
        history
    );

    assert.notStrictEqual(
        snapshot.recent,
        history.recent
    );

    assert.notStrictEqual(
        snapshot.recent[0],
        history.recent[0]
    );

    assert.deepEqual(
        JSON.parse(
            JSON.stringify(snapshot)
        ),

        snapshot
    );

    // Advancing authoritative history must
    // not modify a previous snapshot.
    recordInfectionResults(
        history,
        [createResult(2)]
    );

    assert.equal(snapshot.total, 1);

    assert.equal(snapshot.recent.length, 1);
});

// 6
test("records actual infection attribution once and reproduces it during replay", () => {
    const state =
        createGameState("fortress-v1");

    state.players.zombie =
        createCharacterPlayerState(
            1,
            0,
            "red-zombie"
        );

    state.players.human =
        createCharacterPlayerState(
            2,
            1,
            "human"
        );

    const initial =
        structuredClone(state);

    const contacts = [
        {
            zombieId: "zombie",
            humanId: "human"
        }
    ];

    function advance(current) {
        const results =
            applyInfectionContacts(
                current.players,
                contacts,
                current.mapId,
                100,
                true
            );

        recordInfectionResults(
            current.infectionHistory,
            results
        );

        return results;
    }

    const first = advance(state);

    assert.equal(first.length, 1);

    assert.equal(
        state.infectionHistory.total,
        1
    );

    assert.deepEqual(
        state.infectionHistory.recent,
        first
    );

    // Repeated contact cannot reinfect
    // an already transformed player.
    assert.deepEqual(
        advance(state),
        []
    );

    assert.equal(
        state.infectionHistory.total,
        1
    );

    // Simulate replay from an earlier state.
    const replay =
        structuredClone(initial);

    const repeated =
        advance(replay);

    assert.deepEqual(
        repeated,
        first
    );

    assert.deepEqual(
        replay.players,
        state.players
    );

    assert.deepEqual(
        replay.infectionHistory,
        state.infectionHistory
    );

    // History survives removal of a player.
    delete state.players.human;

    assert.equal(
        state.infectionHistory.total,
        1
    );

    assert.equal(
        state.infectionHistory.recent[0].humanId,

        "human"
    );
});