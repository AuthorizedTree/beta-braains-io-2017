import test from "node:test";

import assert from "node:assert/strict";

import {
    RANGED_WEAPON_IDS
} from "../../src/weapons/ranged-definitions.ts";

import {
    getRangedAmmunitionProfile
} from "../../src/weapons/ranged-ammunition-definitions.ts";

import {
    createRangedAmmunitionState,
    createPlayerRangedAmmunition,
    getPlayerRangedAmmunition,
    clearPlayerRangedAmmunition,
    synchronizeRangedAmmunition,
    createRangedAmmunitionSnapshot,
    replenishRangedAmmunitionForMatch,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    createGameState
} from "../../src/game/game-state.ts";

function createHuman(bodyId = 1) {
    return createCharacterPlayerState(
        bodyId,
        0,
        "human"
    );
}

// 1
test("initializes an empty ammunition collection", () => {
    assert.deepEqual(
        createRangedAmmunitionState(),
        {}
    );
});

// 2
test("initializes correct ammunition for all seven ranged weapons", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const profile =
            getRangedAmmunitionProfile(weaponId);

        const ammunition =
            createPlayerRangedAmmunition(weaponId);

        assert.equal(
            ammunition.weaponId,
            weaponId
        );

        assert.equal(
            ammunition.magazineCapacity,
            profile.magazineCapacity
        );

        assert.equal(
            ammunition.loadedAmmo,
            profile.magazineCapacity
        );

        assert.equal(
            ammunition.reserveAmmo,
            profile.startingReserveAmmo
        );

        assert.equal(
            ammunition.reloadStartedTick,
            null
        );

        assert.equal(
            ammunition.reloadUntilTick,
            null
        );
    }
});

// 3
test("creates independent mutable ammunition objects", () => {
    const first =
        createPlayerRangedAmmunition("ak47");

    const second =
        createPlayerRangedAmmunition("ak47");

    assert.notEqual(first, second);

    first.loadedAmmo = 20;
    first.reserveAmmo = 50;

    assert.equal(second.loadedAmmo, 30);

    assert.equal(second.reserveAmmo, 90);

    const profile =
        getRangedAmmunitionProfile("ak47");

    assert.equal(profile.magazineCapacity, 30);

    assert.equal(profile.startingReserveAmmo, 90);
});

// 4
test("preserves existing ammunition during repeated synchronization", () => {
    const state =
        createRangedAmmunitionState();

    const human = createHuman();

    synchronizeRangedAmmunition(
        state,
        human,
        true,
        "glock"
    );

    const ammunition = state[human.body];

    ammunition.loadedAmmo = 0;
    ammunition.reserveAmmo = 20;
    ammunition.reloadStartedTick = 10;
    ammunition.reloadUntilTick = 40;

    // Simulate repeated synchronization.
    for (let tick = 0; tick < 100; tick++) {
        synchronizeRangedAmmunition(
            state,
            human,
            true,
            "glock"
        );
    }

    assert.equal(
        state[human.body],
        ammunition
    );

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 20);

    assert.equal(ammunition.reloadStartedTick, 10);

    assert.equal(ammunition.reloadUntilTick, 40);
});

// 5
test("maintains independent ammunition for multiple humans", () => {
    const state =
        createRangedAmmunitionState();

    const first = createHuman(1);

    const second = createHuman(2);

    synchronizeRangedAmmunition(
        state,
        first,
        true,
        "ak47"
    );

    synchronizeRangedAmmunition(
        state,
        second,
        true,
        "ak47"
    );

    state[first.body].loadedAmmo = 15;

    state[first.body].reserveAmmo = 60;

    assert.equal(
        state[second.body].loadedAmmo,
        30
    );

    assert.equal(
        state[second.body].reserveAmmo,
        90
    );
});

// 6
test("removes ammunition from inactive or ineligible players", () => {
    const state =
        createRangedAmmunitionState();

    const human = createHuman();

    synchronizeRangedAmmunition(
        state,
        human,
        true,
        "potato-gun"
    );

    assert.ok(state[human.body]);

    // Disabled ranged gameplay.
    synchronizeRangedAmmunition(
        state,
        human,
        false,
        "potato-gun"
    );

    assert.equal(
        state[human.body],
        undefined
    );

    // Reinitialize for the next scenario.
    synchronizeRangedAmmunition(
        state,
        human,
        true,
        "potato-gun"
    );

    human.alive = false;

    synchronizeRangedAmmunition(
        state,
        human,
        true,
        "potato-gun"
    );

    assert.equal(
        state[human.body],
        undefined
    );

    // Verify infection-related removal.
    const infectedHuman = createHuman(2);

    synchronizeRangedAmmunition(
        state,
        infectedHuman,
        true,
        "ak47"
    );

    const zombie =
        createCharacterPlayerState(
            2,
            0,
            "green-zombie"
        );

    synchronizeRangedAmmunition(
        state,
        zombie,
        true,
        "ak47"
    );

    assert.equal(
        state[zombie.body],
        undefined
    );
});

// 7
test("initializes the correct ammunition when the development weapon changes", () => {
    const state =
        createRangedAmmunitionState();

    const human = createHuman();

    synchronizeRangedAmmunition(
        state,
        human,
        true,
        "glock"
    );

    state[human.body].loadedAmmo = 3;

    synchronizeRangedAmmunition(
        state,
        human,
        true,
        "potato-gun"
    );

    const ammunition =
        state[human.body];

    assert.equal(
        ammunition.weaponId,
        "potato-gun"
    );

    assert.equal(ammunition.loadedAmmo, 8);

    assert.equal(ammunition.reserveAmmo, 32);

    assert.equal(
        ammunition.reloadStartedTick,
        null
    );

    assert.equal(
        ammunition.reloadUntilTick,
        null
    );
});

// 8
test("clears ammunition when a player disconnects", () => {
    const state =
        createRangedAmmunitionState();

    const first = createHuman(1);

    const second = createHuman(2);

    synchronizeRangedAmmunition(
        state,
        first,
        true,
        "glock"
    );

    synchronizeRangedAmmunition(
        state,
        second,
        true,
        "glock"
    );

    assert.ok(
        getPlayerRangedAmmunition(state, 1)
    );

    clearPlayerRangedAmmunition(
        state,
        1
    );

    assert.equal(
        getPlayerRangedAmmunition(state, 1),
        undefined
    );

    assert.ok(
        getPlayerRangedAmmunition(state, 2)
    );

    // Repeated cleanup is harmless.
    clearPlayerRangedAmmunition(
        state,
        1
    );
});

// 9
test("creates independent serializable ammunition snapshots", () => {
    const state =
        createRangedAmmunitionState();

    const human = createHuman();

    synchronizeRangedAmmunition(
        state,
        human,
        true,
        "minigun"
    );

    const snapshot =
        createRangedAmmunitionSnapshot(
            state
        );

    assert.deepEqual(
        snapshot,
        state
    );

    assert.notEqual(
        snapshot,
        state
    );

    assert.notEqual(
        snapshot[human.body],
        state[human.body]
    );

    snapshot[human.body].loadedAmmo = 50;

    assert.equal(
        state[human.body].loadedAmmo,
        100
    );

    assert.deepEqual(
        JSON.parse(JSON.stringify(state)),
        state
    );
});

// 10
test("initializes independent ammunition collections in authoritative game state", () => {
    const first =
        createGameState("fortress-v1");

    const second =
        createGameState("fortress-v1");

    assert.deepEqual(
        first.rangedAmmunition,
        {}
    );

    assert.deepEqual(
        second.rangedAmmunition,
        {}
    );

    synchronizeRangedAmmunition(
        first.rangedAmmunition,
        createHuman(),
        true,
        "ak47"
    );

    assert.equal(
        first.rangedAmmunition[1].loadedAmmo,
        30
    );

    assert.deepEqual(
        second.rangedAmmunition,
        {}
    );
});

// 11
test("restores full starting ammunition for every weapon at match start", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const ammunition =
            createPlayerRangedAmmunition(
                weaponId
            );

        const profile =
            getRangedAmmunitionProfile(
                weaponId
            );

        // Simulate ammunition remaining
        // from a previous match.
        ammunition.loadedAmmo = 0;
        ammunition.reserveAmmo = 0;

        ammunition.reloadStartedTick = 100;
        ammunition.reloadUntilTick = 160;

        replenishRangedAmmunitionForMatch(
            ammunition
        );

        assert.equal(
            ammunition.loadedAmmo,
            profile.magazineCapacity
        );

        assert.equal(
            ammunition.reserveAmmo,
            profile.startingReserveAmmo
        );

        assert.equal(
            ammunition.reloadStartedTick,
            null
        );

        assert.equal(
            ammunition.reloadUntilTick,
            null
        );

        assert.equal(
            ammunition.weaponId,
            weaponId
        );
    }
});

// 12
test("match ammunition replenishment preserves independent weapon state", () => {
    const first =
        createPlayerRangedAmmunition("ak47");

    const second =
        createPlayerRangedAmmunition("ak47");

    first.loadedAmmo = 7;
    first.reserveAmmo = 23;

    second.loadedAmmo = 4;
    second.reserveAmmo = 12;

    replenishRangedAmmunitionForMatch(
        first
    );

    assert.equal(first.loadedAmmo, 30);

    assert.equal(first.reserveAmmo, 90);

    assert.equal(second.loadedAmmo, 4);

    assert.equal(second.reserveAmmo, 12);
});