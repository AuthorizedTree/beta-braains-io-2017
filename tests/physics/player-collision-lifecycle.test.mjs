import test from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    transitionPlayerToDead
} from "../../src/players/player-death.ts";

import {
    synchronizePlayerCollisionBody,
    synchronizePlayerCollisionBodies
} from "../../src/physics/player-collision-lifecycle.ts";


function createPlayer(
    bodyId = 42,
    characterType = "human"
) {
    return createCharacterPlayerState(
        bodyId,
        0,
        characterType
    );
}


function createEnabledBody(
    initialEnabled = true
) {
    let enabled = initialEnabled;

    const changes = [];

    return {
        changes,

        isEnabled() {
            return enabled;
        },

        setEnabled(value) {
            enabled = value;

            changes.push(value);
        }
    };
}


function createActiveBody(
    initialActive = true
) {
    let active = initialActive;

    const changes = [];

    return {
        changes,

        isActive() {
            return active;
        },

        setActive(value) {
            active = value;

            changes.push(value);
        }
    };
}


test("living players retain enabled physics bodies", () => {
    const player = createPlayer();

    const body = createEnabledBody();

    const changed =
        synchronizePlayerCollisionBody(
            player,
            body
        );

    assert.equal(changed, false);

    assert.equal(
        body.isEnabled(),
        true
    );

    assert.deepEqual(
        body.changes,
        []
    );
});


test("dead human players have their physics bodies disabled", () => {
    const player = createPlayer();

    const body = createEnabledBody();

    transitionPlayerToDead(player);

    const changed =
        synchronizePlayerCollisionBody(
            player,
            body
        );

    assert.equal(changed, true);

    assert.equal(
        body.isEnabled(),
        false
    );
});


test("dead zombie characters have their physics bodies disabled", () => {
    const characterTypes = [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ];

    for (const characterType of characterTypes) {
        const player = createPlayer(
            42,
            characterType
        );

        const body =
            createEnabledBody();

        transitionPlayerToDead(player);

        synchronizePlayerCollisionBody(
            player,
            body
        );

        assert.equal(
            body.isEnabled(),
            false
        );
    }
});


test("repeated synchronization does not disable a body twice", () => {
    const player = createPlayer();

    const body = createEnabledBody();

    transitionPlayerToDead(player);

    assert.equal(
        synchronizePlayerCollisionBody(
            player,
            body
        ),
        true
    );

    assert.equal(
        synchronizePlayerCollisionBody(
            player,
            body
        ),
        false
    );

    assert.deepEqual(
        body.changes,
        [false]
    );
});


test("restoring a living player snapshot re-enables collision participation", () => {
    const player = createPlayer();

    const body = createEnabledBody();

    const livingSnapshot =
        structuredClone(player);

    transitionPlayerToDead(player);

    synchronizePlayerCollisionBody(
        player,
        body
    );

    assert.equal(
        body.isEnabled(),
        false
    );

    synchronizePlayerCollisionBody(
        livingSnapshot,
        body
    );

    assert.equal(
        body.isEnabled(),
        true
    );

    assert.deepEqual(
        body.changes,
        [false, true]
    );
});


test("supports physics bodies exposing the active-state API", () => {
    const player = createPlayer();

    const body = createActiveBody();

    transitionPlayerToDead(player);

    const changed =
        synchronizePlayerCollisionBody(
            player,
            body
        );

    assert.equal(changed, true);

    assert.equal(
        body.isActive(),
        false
    );
});


test("supports reactivation through the active-state API", () => {
    const player = createPlayer();

    const body =
        createActiveBody(false);

    const changed =
        synchronizePlayerCollisionBody(
            player,
            body
        );

    assert.equal(changed, true);

    assert.equal(
        body.isActive(),
        true
    );
});


test("safely ignores missing physics bodies", () => {
    const player = createPlayer();

    transitionPlayerToDead(player);

    assert.equal(
        synchronizePlayerCollisionBody(
            player,
            undefined
        ),
        false
    );

    assert.equal(
        synchronizePlayerCollisionBody(
            player,
            null
        ),
        false
    );
});


test("collision synchronization preserves authoritative player state", () => {
    const player = createPlayer();

    const body = createEnabledBody();

    transitionPlayerToDead(player);

    const snapshot =
        structuredClone(player);

    synchronizePlayerCollisionBody(
        player,
        body
    );

    assert.deepEqual(
        player,
        snapshot
    );

    assert.equal(
        player.body,
        42
    );
});


test("synchronizes living and dead players independently", () => {
    const livingPlayer =
        createPlayer(42);

    const deadPlayer =
        createPlayer(
            43,
            "green-zombie"
        );

    transitionPlayerToDead(
        deadPlayer
    );

    const livingBody =
        createEnabledBody();

    const deadBody =
        createEnabledBody();

    const players = {
        "player-a": livingPlayer,
        "player-b": deadPlayer
    };

    const bodies = {
        42: livingBody,
        43: deadBody
    };

    const changed =
        synchronizePlayerCollisionBodies(
            players,

            bodyId => bodies[bodyId]
        );

    assert.equal(changed, 1);

    assert.equal(
        livingBody.isEnabled(),
        true
    );

    assert.equal(
        deadBody.isEnabled(),
        false
    );
});


test("synchronizes physics bodies in deterministic player order", () => {
    const first =
        createPlayer(42);

    const second =
        createPlayer(43);

    const third =
        createPlayer(44);

    const players = {
        "player-c": third,

        "player-a": first,

        "player-b": second
    };

    const visitedBodyIds = [];

    synchronizePlayerCollisionBodies(
        players,

        bodyId => {
            visitedBodyIds.push(
                bodyId
            );

            return createEnabledBody();
        }
    );

    assert.deepEqual(
        visitedBodyIds,
        [42, 43, 44]
    );
});


test("empty player collections require no physics changes", () => {
    const changed =
        synchronizePlayerCollisionBodies(
            {},

            () => {
                assert.fail(
                    "Unexpected physics body lookup"
                );
            }
        );

    assert.equal(
        changed,
        0
    );
});