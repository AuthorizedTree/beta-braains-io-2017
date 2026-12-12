import test from "node:test";
import assert from "node:assert/strict";

import {
    PLAYER_CHARACTER_TYPES,
    isPlayerCharacterType,
    getCharacterFaction
} from "../../src/players/character-type.ts";

import {
    createFactionPlayerState,
    createCharacterPlayerState,
    applyPlayerInput
} from "../../src/players/player-state.ts";

import {
    selectInitialCharacterType
} from "../../src/players/faction-test-fixture.ts";

// 1
test("registers four immutable character types", () => {
    assert.deepEqual(PLAYER_CHARACTER_TYPES, [
        "human",
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ]);

    assert.ok(
        Object.isFrozen(PLAYER_CHARACTER_TYPES)
    );
});

// 2
test("validates all supported character types", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        assert.equal(
            isPlayerCharacterType(type),
            true
        );
    }
});

// 3
test("rejects unsupported character types", () => {
    for (const value of [
        "zombie",
        "Red",
        "unknown",
        null,
        undefined,
        1
    ]) {
        assert.equal(
            isPlayerCharacterType(value),
            false
        );

        assert.throws(
            () => getCharacterFaction(value),
            /Invalid player character type/
        );
    }
});

// 4
test("maps every zombie variant to the zombie faction", () => {
    assert.equal(
        getCharacterFaction("human"),
        "human"
    );

    for (const type of [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ]) {
        assert.equal(
            getCharacterFaction(type),
            "zombie"
        );
    }
});

// 5
test("initializes all four character types consistently", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const player =
            createCharacterPlayerState(
                42,
                0,
                type
            );

        assert.equal(
            player.characterType,
            type
        );

        assert.equal(
            player.faction,
            getCharacterFaction(type)
        );

        assert.equal(player.alive, true);
        assert.equal(player.body, 42);
        assert.equal(player.spawnSlot, 0);
    }
});

// 6
test("preserves default faction initialization", () => {
    assert.equal(
        createFactionPlayerState(1, 0)
            .characterType,
        "human"
    );

    assert.equal(
        createFactionPlayerState(2, 1, "zombie")
            .characterType,
        "red-zombie"
    );
});

// 7
test("keeps ordinary Fortress gameplay human-only", () => {
    for (let slot = 0; slot < 32; slot++) {
        assert.equal(
            selectInitialCharacterType(slot),
            "human"
        );

        assert.equal(
            selectInitialCharacterType(slot, false),
            "human"
        );
    }
});

// 8
test("cycles through all zombie development variants", () => {
    const expected = [
        "human",
        "red-zombie",
        "human",
        "green-zombie",
        "human",
        "purple-zombie"
    ];

    for (let slot = 0; slot < 32; slot++) {
        assert.equal(
            selectInitialCharacterType(slot, true),
            expected[slot % 6]
        );
    }
});

// 9
test("preserves character variants through serialization", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const player =
            createCharacterPlayerState(42, 0, type);

        const restored =
            JSON.parse(JSON.stringify(player));

        assert.deepEqual(restored, player);
    }
});

// 10
test("preserves character identity during movement input", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const player =
            createCharacterPlayerState(42, 0, type);

        applyPlayerInput(player, {
            move: [127, 0],
            aim: 16384,
            mousePress: [0, 0],
            buttons: {
                boost: false,
                fire: false,
                secondary: false
            }
        });

        assert.deepEqual(player.move, [1, 0]);
        assert.equal(player.characterType, type);
        assert.equal(player.faction, getCharacterFaction(type));
    }
});