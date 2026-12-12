
import test from "node:test";
import assert from "node:assert/strict";

import {
    PLAYER_FACTIONS,
    DEFAULT_PLAYER_FACTION,
    isPlayerFaction,
    assertPlayerFaction
} from "../../src/players/player-faction.ts";

import {
    isCharacterDefinition,
    assertCharacterDefinition
} from "../../src/players/character-definition.ts";

import {
    createPlayerState
} from "../../src/players/player-state.ts";

/**
 * Create a synthetic character definition
 * for configuration validation tests.
 *
 * These are test values, not finalized
 * human or zombie gameplay configurations.
 */
function createDefinition(overrides = {}) {
    return {
        faction: "human",

        maxHealth: 100,
        maxStamina: 100,

        movementSpeed: 180,
        collisionRadius: 20,

        density: 2,

        canSprint: true,

        ...overrides
    };
}

// 1
test("registers exactly two immutable player factions", () => {
    assert.deepEqual(
        PLAYER_FACTIONS,

        ["human", "zombie"]
    );

    assert.equal(
        new Set(PLAYER_FACTIONS).size,

        2
    );

    assert.equal(
        Object.isFrozen(PLAYER_FACTIONS),

        true
    );
});

// 2
test("recognizes human and zombie faction values", () => {
    assert.equal(
        isPlayerFaction("human"),

        true
    );

    assert.equal(
        isPlayerFaction("zombie"),

        true
    );
});

// 3
test("rejects unsupported player faction values", () => {
    const invalidValues = [
        "",
        "Human",
        "Zombie",
        "spectator",
        "unknown",
        null,
        undefined,
        0,
        1,
        true,
        {},
        ["human"]
    ];

    for (const value of invalidValues) {
        assert.equal(
            isPlayerFaction(value),

            false
        );
    }
});

// 4
test("accepts valid factions through assertion validation", () => {
    for (const faction of PLAYER_FACTIONS) {
        assert.doesNotThrow(
            () => assertPlayerFaction(faction)
        );
    }
});

// 5
test("throws when asserting an invalid player faction", () => {
    for (
        const value of [
            "unknown",
            "spectator",
            null,
            10
        ]
    ) {
        assert.throws(
            () => assertPlayerFaction(value),

            /Invalid player faction/
        );
    }
});

// 6
test("preserves human initialization and existing player attributes", () => {
    assert.equal(
        DEFAULT_PLAYER_FACTION,

        "human"
    );

    const player = createPlayerState(
        42,
        3,
        100,
        100
    );

    assert.deepEqual(
        player,

        {
            body: 42,

            spawnSlot: 3,

            move: [0, 0],

            aim: 0,

            fireHeld: false,
            secondaryHeld: false,

            firePress: 0,
            secondaryPress: 0,

            health: 100,
            stamina: 100,

            faction: "human",

            characterType: "human",

            alive: true
        }
    );
});

// 7
test("accepts valid character definitions for both factions", () => {
    for (const faction of PLAYER_FACTIONS) {
        const definition = createDefinition({
            faction
        });

        assert.equal(
            isCharacterDefinition(definition),

            true
        );

        assert.doesNotThrow(
            () => assertCharacterDefinition(
                definition
            )
        );

        assert.deepEqual(
            JSON.parse(
                JSON.stringify(definition)
            ),

            definition
        );
    }
});

// 8
test("rejects missing or unsupported character definition structures", () => {
    const invalidDefinitions = [
        null,
        undefined,
        100,
        true,
        "human",
        [],
        {},
        {
            faction: "human"
        }
    ];

    for (const value of invalidDefinitions) {
        assert.equal(
            isCharacterDefinition(value),

            false
        );
    }
});

// 9
test("rejects character definitions with unsupported factions", () => {
    for (
        const faction of [
            "spectator",
            "unknown",
            "Human",
            null
        ]
    ) {
        const definition = createDefinition({
            faction
        });

        assert.equal(
            isCharacterDefinition(definition),

            false
        );

        assert.throws(
            () => assertCharacterDefinition(
                definition
            ),

            /Invalid character definition/
        );
    }
});

// 10
test("rejects invalid positive character attributes", () => {
    const positiveFields = [
        "maxHealth",
        "movementSpeed",
        "collisionRadius",
        "density"
    ];

    const invalidValues = [
        0,
        -1,
        NaN,
        Infinity,
        -Infinity,
        "100",
        null,
        undefined
    ];

    for (const field of positiveFields) {
        for (const value of invalidValues) {
            const definition =
                createDefinition({
                    [field]: value
                });

            assert.equal(
                isCharacterDefinition(
                    definition
                ),

                false,

                `Expected invalid ${field}: ${
                    String(value)
                }`
            );
        }
    }
});

// 11
test("supports nonnegative finite stamina limits", () => {
    const noStamina = createDefinition({
        maxStamina: 0,

        canSprint: false
    });

    assert.equal(
        isCharacterDefinition(noStamina),

        true
    );

    const invalidValues = [
        -1,
        NaN,
        Infinity,
        -Infinity,
        "100",
        null,
        undefined
    ];

    for (const maxStamina of invalidValues) {
        assert.equal(
            isCharacterDefinition(
                createDefinition({
                    maxStamina
                })
            ),

            false
        );
    }
});

// 12
test("requires boolean sprint capability without modifying configuration", () => {
    for (const canSprint of [true, false]) {
        const definition = createDefinition({
            canSprint
        });

        const before =
            structuredClone(definition);

        assert.equal(
            isCharacterDefinition(definition),

            true
        );

        assertCharacterDefinition(definition);

        assert.deepEqual(
            definition,

            before
        );
    }

    for (
        const canSprint of [
            "true",
            "false",
            1,
            0,
            null,
            undefined
        ]
    ) {
        assert.equal(
            isCharacterDefinition(
                createDefinition({
                    canSprint
                })
            ),

            false
        );
    }
});
