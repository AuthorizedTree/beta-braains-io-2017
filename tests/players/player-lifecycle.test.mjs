import { test } from "node:test";

import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    getPlayerLifecycleState,

    isPlayerAlive,

    isPlayerDead,

    isLivingHuman,

    isLivingZombie,

    canPlayerParticipate,
} from "../../src/players/player-lifecycle.ts";


const ZOMBIE_TYPES = [
    "red-zombie",

    "green-zombie",

    "purple-zombie",
];


function createHuman() {
    return createCharacterPlayerState(
        1,

        0,

        "human",
    );
}


function createZombie(characterType) {
    return createCharacterPlayerState(
        2,

        1,

        characterType,
    );
}


// --------------------------------------------------
// Test 1: Living human classification
// --------------------------------------------------

test("new humans have the alive-human lifecycle state", () => {
    const player = createHuman();

    assert.equal(
        getPlayerLifecycleState(player),

        "alive-human",
    );

    assert.equal(isPlayerAlive(player), true);

    assert.equal(isPlayerDead(player), false);

    assert.equal(isLivingHuman(player), true);

    assert.equal(isLivingZombie(player), false);

    assert.equal(canPlayerParticipate(player), true);
});


// --------------------------------------------------
// Test 2: Living zombie classification
// --------------------------------------------------

test("all zombie types have the alive-zombie lifecycle state", () => {
    for (const characterType of ZOMBIE_TYPES) {
        const player =
            createZombie(characterType);

        assert.equal(
            getPlayerLifecycleState(player),

            "alive-zombie",
        );

        assert.equal(isPlayerAlive(player), true);

        assert.equal(isPlayerDead(player), false);

        assert.equal(isLivingHuman(player), false);

        assert.equal(isLivingZombie(player), true);

        assert.equal(
            canPlayerParticipate(player),

            true,
        );
    }
});


// --------------------------------------------------
// Test 3: Dead human classification
// --------------------------------------------------

test("dead humans cannot participate in active gameplay", () => {
    const player = createHuman();

    player.alive = false;

    assert.equal(
        getPlayerLifecycleState(player),

        "dead",
    );

    assert.equal(isPlayerAlive(player), false);

    assert.equal(isPlayerDead(player), true);

    assert.equal(isLivingHuman(player), false);

    assert.equal(isLivingZombie(player), false);

    assert.equal(canPlayerParticipate(player), false);
});


// --------------------------------------------------
// Test 4: Dead zombie classification
// --------------------------------------------------

test("dead zombies cannot participate in active gameplay", () => {
    for (const characterType of ZOMBIE_TYPES) {
        const player =
            createZombie(characterType);

        player.alive = false;

        assert.equal(
            getPlayerLifecycleState(player),

            "dead",
        );

        assert.equal(isPlayerAlive(player), false);

        assert.equal(isPlayerDead(player), true);

        assert.equal(isLivingHuman(player), false);

        assert.equal(isLivingZombie(player), false);

        assert.equal(
            canPlayerParticipate(player),

            false,
        );
    }
});


// --------------------------------------------------
// Test 5: Missing players
// --------------------------------------------------

test("missing player records are neither alive nor dead", () => {
    assert.equal(isPlayerAlive(undefined), false);

    assert.equal(isPlayerDead(undefined), false);

    assert.equal(isLivingHuman(undefined), false);

    assert.equal(isLivingZombie(undefined), false);

    assert.equal(
        canPlayerParticipate(undefined),

        false,
    );
});


// --------------------------------------------------
// Test 6: Living status remains authoritative
// --------------------------------------------------

test("lifecycle classification does not independently infer death from health", () => {
    const player = createHuman();

    player.health = 0;

    assert.equal(
        getPlayerLifecycleState(player),

        "alive-human",
    );

    assert.equal(isPlayerAlive(player), true);

    player.alive = false;

    player.health = 100;

    assert.equal(
        getPlayerLifecycleState(player),

        "dead",
    );

    assert.equal(isPlayerDead(player), true);
});


// --------------------------------------------------
// Test 7: Infection classification
// --------------------------------------------------

test("human-to-zombie classification preserves living status", () => {
    const player = createHuman();

    assert.equal(
        getPlayerLifecycleState(player),

        "alive-human",
    );

    // Represent the state after a successful
    // infection transition.
    player.faction = "zombie";

    player.characterType = "green-zombie";

    assert.equal(
        getPlayerLifecycleState(player),

        "alive-zombie",
    );

    assert.equal(isPlayerAlive(player), true);

    assert.equal(isPlayerDead(player), false);
});


// --------------------------------------------------
// Test 8: Non-mutating lifecycle queries
// --------------------------------------------------

test("lifecycle classification does not mutate authoritative player state", () => {
    const player = createHuman();

    const before = structuredClone(player);

    Object.freeze(player.move);

    Object.freeze(player);

    getPlayerLifecycleState(player);

    isPlayerAlive(player);

    isPlayerDead(player);

    isLivingHuman(player);

    isLivingZombie(player);

    canPlayerParticipate(player);

    assert.deepEqual(
        player,

        before,
    );
});


// --------------------------------------------------
// Test 9: Serialization compatibility
// --------------------------------------------------

test("lifecycle classification survives state serialization", () => {
    const human = createHuman();

    const zombie =
        createZombie("purple-zombie");

    const dead = createHuman();

    dead.alive = false;

    for (const player of [
        human,

        zombie,

        dead,
    ]) {
        const restored =
            JSON.parse(
                JSON.stringify(player),
            );

        assert.equal(
            getPlayerLifecycleState(restored),

            getPlayerLifecycleState(player),
        );

        assert.equal(
            canPlayerParticipate(restored),

            canPlayerParticipate(player),
        );
    }
});