
import test from "node:test";
import assert from "node:assert/strict";

import {
    GAME_CONFIG
} from "../../src/config/game-config.ts";

import {
    DEFAULT_PLAYER_FACTION
} from "../../src/players/player-faction.ts";

import {
    isCharacterDefinition,
    assertCharacterDefinition
} from "../../src/players/character-definition.ts";

import {
    HUMAN_CHARACTER_DEFINITION
} from "../../src/players/human-definition.ts";

import {
    ZOMBIE_CHARACTER_DEFINITION
} from "../../src/players/zombie-definition.ts";

import {
    CHARACTER_DEFINITIONS,
    hasCharacterDefinition,
    getCharacterDefinition
} from "../../src/players/character-registry.ts";

import {
    createPlayerState
} from "../../src/players/player-state.ts";

// 1
test("registers a valid human character definition", () => {
    assert.equal(
        isCharacterDefinition(
            HUMAN_CHARACTER_DEFINITION
        ),

        true
    );

    assert.doesNotThrow(
        () => assertCharacterDefinition(
            HUMAN_CHARACTER_DEFINITION
        )
    );
});

// 2
test("preserves the existing provisional human attributes", () => {
    assert.deepEqual(
        HUMAN_CHARACTER_DEFINITION,

        {
            faction: "human",

            maxHealth: 100,
            maxStamina: 100,

            movementSpeed: 180,
            collisionRadius: 20,

            density: 2,

            canSprint: true
        }
    );
});

// 3
test("keeps human attributes aligned with the existing game configuration", () => {
    const definition =
        HUMAN_CHARACTER_DEFINITION;

    assert.equal(
        definition.maxHealth,

        GAME_CONFIG.player.startingHealth
    );

    assert.equal(
        definition.maxStamina,

        GAME_CONFIG.player.startingStamina
    );

    assert.equal(
        definition.movementSpeed,

        GAME_CONFIG.player.movementSpeed
    );

    assert.equal(
        definition.collisionRadius,

        GAME_CONFIG.player.radius
    );
});

// 4
test("prevents runtime modification of the human configuration", () => {
    const definition =
        HUMAN_CHARACTER_DEFINITION;

    assert.equal(
        Object.isFrozen(definition),

        true
    );

    assert.equal(
        Reflect.set(
            definition,
            "maxHealth",
            500
        ),

        false
    );

    assert.equal(
        Reflect.set(
            definition,
            "movementSpeed",
            999
        ),

        false
    );

    assert.equal(
        definition.maxHealth,

        100
    );

    assert.equal(
        definition.movementSpeed,

        180
    );
});

// 5
test("preserves an immutable character registry", () => {
    assert.equal(
        Object.isFrozen(
            CHARACTER_DEFINITIONS
        ),

        true
    );

    assert.deepEqual(
        Object.keys(
            CHARACTER_DEFINITIONS
        ),

        ["human", "zombie"]
    );

    assert.equal(
        Reflect.deleteProperty(
            CHARACTER_DEFINITIONS,
            "human"
        ),

        false
    );
});

// 6
test("retrieves the shared registered human definition", () => {
    const definition =
        getCharacterDefinition("human");

    assert.strictEqual(
        definition,

        HUMAN_CHARACTER_DEFINITION
    );

    assert.strictEqual(
        CHARACTER_DEFINITIONS.human,

        HUMAN_CHARACTER_DEFINITION
    );
});

// 7
test("recognizes registered character configurations", () => {
    assert.equal(
        hasCharacterDefinition("human"),

        true
    );

    assert.equal(
        hasCharacterDefinition("zombie"),

        true
    );
});

// 8
test("retrieves the shared registered zombie definition", () => {
    assert.strictEqual(
        getCharacterDefinition("zombie"),

        ZOMBIE_CHARACTER_DEFINITION
    );

    assert.strictEqual(
        CHARACTER_DEFINITIONS.zombie,

        ZOMBIE_CHARACTER_DEFINITION
    );
});

// 9
test("rejects invalid faction values during character lookup", () => {
    const invalidFactions = [
        "",
        "Human",
        "spectator",
        "unknown",
        "constructor",
        "__proto__",
        null,
        undefined,
        1
    ];

    for (const faction of invalidFactions) {
        assert.throws(
            () => getCharacterDefinition(
                faction
            ),

            /Invalid player faction/
        );

        assert.throws(
            () => hasCharacterDefinition(
                faction
            ),

            /Invalid player faction/
        );
    }
});

// 10
test("keeps mutable human player attributes independent of shared configuration", () => {
    const definition =
        getCharacterDefinition("human");

    const first = createPlayerState(
        1,
        0,
        definition.maxHealth,
        definition.maxStamina
    );

    const second = createPlayerState(
        2,
        1,
        definition.maxHealth,
        definition.maxStamina
    );

    first.health = 25;
    first.stamina = 40;

    assert.equal(first.health, 25);

    assert.equal(first.stamina, 40);

    assert.equal(second.health, 100);

    assert.equal(second.stamina, 100);

    assert.equal(
        definition.maxHealth,

        100
    );

    assert.equal(
        definition.maxStamina,

        100
    );
});

// 11
test("preserves human configuration through JSON serialization", () => {
    const serialized = JSON.stringify(
        HUMAN_CHARACTER_DEFINITION
    );

    const restored = JSON.parse(
        serialized
    );

    assert.deepEqual(
        restored,

        HUMAN_CHARACTER_DEFINITION
    );

    assert.equal(
        isCharacterDefinition(restored),

        true
    );

    assert.notStrictEqual(
        restored,

        HUMAN_CHARACTER_DEFINITION
    );
});

// 12
test("keeps default human initialization compatible with the registered definition", () => {
    const definition =
        getCharacterDefinition(
            DEFAULT_PLAYER_FACTION
        );

    const player = createPlayerState(
        42,
        3,
        GAME_CONFIG.player.startingHealth,
        GAME_CONFIG.player.startingStamina
    );

    assert.equal(
        player.faction,

        definition.faction
    );

    assert.equal(
        player.health,

        definition.maxHealth
    );

    assert.equal(
        player.stamina,

        definition.maxStamina
    );

    assert.equal(player.alive, true);

    assert.equal(player.body, 42);

    assert.equal(player.spawnSlot, 3);

    assert.deepEqual(
        player.move,

        [0, 0]
    );
});
