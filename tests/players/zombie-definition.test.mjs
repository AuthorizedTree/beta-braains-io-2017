
import test from "node:test";
import assert from "node:assert/strict";

import {
    GAME_CONFIG
} from "../../src/config/game-config.ts";

import {
    PLAYER_FACTIONS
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
test("registers a valid zombie character definition", () => {
    assert.equal(
        isCharacterDefinition(
            ZOMBIE_CHARACTER_DEFINITION
        ),
        true
    );

    assert.doesNotThrow(
        () => assertCharacterDefinition(
            ZOMBIE_CHARACTER_DEFINITION
        )
    );
});

// 2
test("preserves the provisional zombie attributes", () => {
    assert.deepEqual(
        ZOMBIE_CHARACTER_DEFINITION,
        {
            faction: "zombie",

            maxHealth: 150,
            maxStamina: 0,

            movementSpeed: 190,
            collisionRadius: 20,

            density: 2,

            canSprint: false
        }
    );
});

// 3
test("preserves the existing human character attributes", () => {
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

// 4
test("prevents runtime modification of the zombie definition", () => {
    const definition =
        ZOMBIE_CHARACTER_DEFINITION;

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
        150
    );

    assert.equal(
        definition.movementSpeed,
        190
    );
});

// 5
test("registers a character definition for every supported faction", () => {
    assert.deepEqual(
        Object.keys(CHARACTER_DEFINITIONS),

        [...PLAYER_FACTIONS]
    );

    for (const faction of PLAYER_FACTIONS) {
        assert.equal(
            hasCharacterDefinition(faction),
            true
        );

        const definition =
            getCharacterDefinition(faction);

        assert.equal(
            definition.faction,
            faction
        );

        assert.equal(
            isCharacterDefinition(definition),
            true
        );
    }
});

// 6
test("retrieves independent immutable character definitions", () => {
    const human =
        getCharacterDefinition("human");

    const zombie =
        getCharacterDefinition("zombie");

    assert.strictEqual(
        human,
        HUMAN_CHARACTER_DEFINITION
    );

    assert.strictEqual(
        zombie,
        ZOMBIE_CHARACTER_DEFINITION
    );

    assert.notStrictEqual(
        human,
        zombie
    );

    assert.ok(
        Object.isFrozen(human)
    );

    assert.ok(
        Object.isFrozen(zombie)
    );
});

// 7
test("preserves the complete immutable character registry", () => {
    assert.ok(
        Object.isFrozen(
            CHARACTER_DEFINITIONS
        )
    );

    assert.equal(
        Reflect.deleteProperty(
            CHARACTER_DEFINITIONS,
            "zombie"
        ),
        false
    );

    assert.equal(
        Reflect.set(
            CHARACTER_DEFINITIONS,
            "zombie",
            HUMAN_CHARACTER_DEFINITION
        ),
        false
    );

    assert.strictEqual(
        CHARACTER_DEFINITIONS.zombie,
        ZOMBIE_CHARACTER_DEFINITION
    );
});

// 8
test("rejects invalid factions in the completed registry", () => {
    const invalidFactions = [
        "Zombie",
        "zombie_king",
        "spectator",
        "unknown",
        "constructor",
        "__proto__",
        null,
        undefined
    ];

    for (const faction of invalidFactions) {
        assert.throws(
            () => getCharacterDefinition(faction),
            /Invalid player faction/
        );

        assert.throws(
            () => hasCharacterDefinition(faction),
            /Invalid player faction/
        );
    }
});

// 9
test("defines distinct human and zombie resource capabilities", () => {
    const human =
        getCharacterDefinition("human");

    const zombie =
        getCharacterDefinition("zombie");

    assert.ok(
        zombie.maxHealth > human.maxHealth
    );

    assert.equal(
        human.maxStamina,
        100
    );

    assert.equal(
        zombie.maxStamina,
        0
    );

    assert.equal(
        human.canSprint,
        true
    );

    assert.equal(
        zombie.canSprint,
        false
    );
});

// 10
test("preserves compatible human and zombie collision geometry", () => {
    const human =
        getCharacterDefinition("human");

    const zombie =
        getCharacterDefinition("zombie");

    assert.equal(
        zombie.collisionRadius,
        GAME_CONFIG.player.radius
    );

    assert.equal(
        human.collisionRadius,
        zombie.collisionRadius
    );

    assert.equal(
        human.density,
        zombie.density
    );

    const radius =
        zombie.collisionRadius /
        GAME_CONFIG.world.physicsScale;

    const mass =
        Math.PI *
        radius *
        radius *
        zombie.density;

    assert.ok(
        Math.abs(mass - 2.7925268) < 0.000001
    );
});

// 11
test("preserves zombie configuration through serialization", () => {
    const restored = JSON.parse(
        JSON.stringify(
            ZOMBIE_CHARACTER_DEFINITION
        )
    );

    assert.deepEqual(
        restored,
        ZOMBIE_CHARACTER_DEFINITION
    );

    assert.notStrictEqual(
        restored,
        ZOMBIE_CHARACTER_DEFINITION
    );

    assert.equal(
        isCharacterDefinition(restored),
        true
    );
});

// 12
test("preserves human initialization after zombie registration", () => {
    const player = createPlayerState(
        42,
        3,
        GAME_CONFIG.player.startingHealth,
        GAME_CONFIG.player.startingStamina
    );

    const definition =
        getCharacterDefinition(player.faction);

    assert.equal(player.faction, "human");

    assert.equal(player.alive, true);

    assert.equal(
        player.health,
        definition.maxHealth
    );

    assert.equal(
        player.stamina,
        definition.maxStamina
    );

    assert.equal(player.body, 42);

    assert.equal(player.spawnSlot, 3);

    assert.deepEqual(
        player.move,
        [0, 0]
    );
});
