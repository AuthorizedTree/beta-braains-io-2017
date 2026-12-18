import test from "node:test";
import assert from "node:assert/strict";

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
    createPlayerLifecycleFingerprint
} from "../../src/players/player-lifecycle-fingerprint.ts";

import {
    synchronizePlayerCollisionBody,

    getPlayerCollisionBodyEnabled
} from "../../src/physics/player-collision-lifecycle.ts";


function createTestState() {
    const state = createGameState(
        "fortress-v2"
    );

    state.tick = 100;

    state.players["player-a"] =
        createCharacterPlayerState(
            42,
            0,
            "human"
        );

    state.players["player-b"] =
        createCharacterPlayerState(
            43,
            1,
            "green-zombie"
        );

    return state;
}


/**
 * Minimal physics body used for testing the
 * lifecycle activation interface.
 */
function createTestBody(initiallyEnabled = true) {
    let enabled = initiallyEnabled;

    return {
        isEnabled() {
            return enabled;
        },

        setEnabled(value) {
            enabled = value;
        }
    };
}


function fingerprint(
    state,
    body,
    playerId = "player-a"
) {
    return createPlayerLifecycleFingerprint(
        state,

        playerId,

        getPlayerCollisionBodyEnabled(body)
    );
}


/**
 * Execute the authoritative death transition
 * followed by physics body synchronization.
 */
function executeDeath(state, body) {
    recordPlayerDeath(
        state,
        "player-a"
    );

    synchronizePlayerCollisionBody(
        state.players["player-a"],
        body
    );
}


test(
    "identical lifecycle states produce identical fingerprints",
    () => {
        const first = createTestState();
        const second = createTestState();

        assert.equal(
            fingerprint(first, createTestBody()),

            fingerprint(second, createTestBody())
        );
    }
);


test(
    "fingerprint creation does not mutate authoritative state",
    () => {
        const state = createTestState();

        const before = structuredClone(state);

        fingerprint(
            state,
            createTestBody()
        );

        assert.deepEqual(state, before);
    }
);


test(
    "missing players produce an empty lifecycle fingerprint",
    () => {
        const state = createTestState();

        assert.equal(
            fingerprint(
                state,
                createTestBody(),
                "missing-player"
            ),

            "none"
        );
    }
);


test(
    "physics body activation changes the lifecycle fingerprint",
    () => {
        const state = createTestState();

        const body = createTestBody();

        const before = fingerprint(
            state,
            body
        );

        body.setEnabled(false);

        const after = fingerprint(
            state,
            body
        );

        assert.notEqual(before, after);
    }
);


test(
    "spawn slot changes affect the lifecycle fingerprint",
    () => {
        const state = createTestState();

        const body = createTestBody();

        const before = fingerprint(
            state,
            body
        );

        state.players["player-a"].spawnSlot = 2;

        assert.notEqual(
            fingerprint(state, body),
            before
        );
    }
);


test(
    "movement changes affect the lifecycle fingerprint",
    () => {
        const state = createTestState();

        const body = createTestBody();

        const before = fingerprint(
            state,
            body
        );

        state.players["player-a"].move = [1, 0];

        assert.notEqual(
            fingerprint(state, body),
            before
        );
    }
);


test(
    "death changes the lifecycle fingerprint",
    () => {
        const state = createTestState();

        const body = createTestBody();

        const before = fingerprint(
            state,
            body
        );

        executeDeath(state, body);

        assert.notEqual(
            fingerprint(state, body),
            before
        );

        assert.equal(
            state.players["player-a"].alive,
            false
        );

        assert.equal(
            body.isEnabled(),
            false
        );
    }
);


test(
    "death history contributes to the lifecycle fingerprint",
    () => {
        const state = createTestState();

        const body = createTestBody();

        executeDeath(state, body);

        const before = fingerprint(
            state,
            body
        );

        const incompleteState =
            structuredClone(state);

        incompleteState.deathHistory = [];

        assert.notEqual(
            fingerprint(incompleteState, body),
            before
        );
    }
);


test(
    "unrelated player deaths do not change local lifecycle fingerprints",
    () => {
        const state = createTestState();

        const body = createTestBody();

        const before = fingerprint(
            state,
            body
        );

        recordPlayerDeath(
            state,
            "player-b"
        );

        assert.equal(
            fingerprint(state, body),
            before
        );

        assert.equal(
            state.deathHistory.length,
            1
        );
    }
);


test(
    "restoring a pre-death state allows body reactivation",
    () => {
        const state = createTestState();

        const body = createTestBody();

        const checkpoint = structuredClone(state);

        executeDeath(state, body);

        assert.equal(
            body.isEnabled(),
            false
        );

        const restored =
            structuredClone(checkpoint);

        synchronizePlayerCollisionBody(
            restored.players["player-a"],
            body
        );

        assert.equal(
            restored.players["player-a"].alive,
            true
        );

        assert.equal(
            restored.deathHistory.length,
            0
        );

        assert.equal(
            body.isEnabled(),
            true
        );
    }
);


test(
    "restoring a dead player disables an active body",
    () => {
        const state = createTestState();

        const body = createTestBody();

        executeDeath(state, body);

        const checkpoint = structuredClone(state);

        const restoredBody = createTestBody(true);

        synchronizePlayerCollisionBody(
            checkpoint.players["player-a"],
            restoredBody
        );

        assert.equal(
            restoredBody.isEnabled(),
            false
        );
    }
);


test(
    "replaying death after restoration produces identical state",
    () => {
        const state = createTestState();

        const body = createTestBody();

        const checkpoint = structuredClone(state);

        executeDeath(state, body);

        const expectedState =
            structuredClone(state);

        const expectedFingerprint =
            fingerprint(state, body);

        // Restore a checkpoint from before death.
        const restored =
            structuredClone(checkpoint);

        synchronizePlayerCollisionBody(
            restored.players["player-a"],
            body
        );

        assert.equal(body.isEnabled(), true);

        // Replay the same authoritative transition.
        executeDeath(restored, body);

        assert.deepEqual(
            restored,
            expectedState
        );

        assert.equal(
            fingerprint(restored, body),
            expectedFingerprint
        );

        assert.equal(
            restored.deathHistory.length,
            1
        );
    }
);


test(
    "repeated death requests do not duplicate history after replay",
    () => {
        const state = createTestState();

        const body = createTestBody();

        executeDeath(state, body);

        const restored = structuredClone(state);

        restored.tick += 1;

        executeDeath(restored, body);

        executeDeath(restored, body);

        assert.equal(
            restored.deathHistory.length,
            1
        );

        assert.equal(
            restored.deathHistory[0].tick,
            100
        );

        assert.equal(
            restored.players["player-a"].alive,
            false
        );
    }
);


test(
    "multiple death events retain identical replay ordering",
    () => {
        const state = createTestState();

        const checkpoint = structuredClone(state);

        recordPlayerDeath(
            state,
            "player-a"
        );

        state.tick += 1;

        recordPlayerDeath(
            state,
            "player-b"
        );

        const restored =
            structuredClone(checkpoint);

        recordPlayerDeath(
            restored,
            "player-a"
        );

        restored.tick += 1;

        recordPlayerDeath(
            restored,
            "player-b"
        );

        assert.deepEqual(
            restored.deathHistory,
            state.deathHistory
        );

        assert.deepEqual(
            restored,
            state
        );

        assert.equal(
            restored.deathHistory.length,
            2
        );
    }
);