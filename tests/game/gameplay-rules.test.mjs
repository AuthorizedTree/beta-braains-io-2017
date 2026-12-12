
import test from "node:test";
import assert from "node:assert/strict";

import {
    GAME_CONFIG
} from "../../src/config/game-config.ts";

import {
    SAFE_LOBBY_RULES,
    DEVELOPMENT_TEST_RULES,
    INACTIVE_RULES,
    getGameplayRules
} from "../../src/game/gameplay-rules.ts";

const FORTRESS_MAP_ID =
    GAME_CONFIG.world.initialMapId;

// 1
test("protects ordinary Fortress gameplay from infection", () => {
    assert.deepEqual(
        SAFE_LOBBY_RULES,
        {
            mode: "safe-lobby",

            allowZombieCharacters: false,

            allowInfectionContactDetection: false,

            allowInfection: false,

            allowWeaponKnockback: false
        }
    );

    assert.strictEqual(
        getGameplayRules(FORTRESS_MAP_ID, false),

        SAFE_LOBBY_RULES
    );
});

// 2
test("permits controlled development contact detection, infection and knockback", () => {
    assert.deepEqual(
        DEVELOPMENT_TEST_RULES,
        {
            mode: "development-test",

            allowZombieCharacters: true,

            allowInfectionContactDetection: true,

            allowInfection: true,

            allowWeaponKnockback: true
        }
    );

    assert.strictEqual(
        getGameplayRules(
            FORTRESS_MAP_ID,
            true
        ),

        DEVELOPMENT_TEST_RULES
    );
});

// 3
test("keeps destination and unknown maps inactive until match gameplay is implemented", () => {
    assert.deepEqual(
        INACTIVE_RULES,
        {
            mode: "inactive",

            allowZombieCharacters: false,

            allowInfectionContactDetection: false,

            allowInfection: false,

            allowWeaponKnockback: false
        }
    );

    const inactiveMaps = [
        "two-houses",
        "lab-escape",
        "halloween",
        "christmas-town",
        "unknown-map",
        ""
    ];

    for (const mapId of inactiveMaps) {
        assert.strictEqual(
            getGameplayRules(mapId, false),

            INACTIVE_RULES
        );

        assert.strictEqual(
            getGameplayRules(mapId, true),

            INACTIVE_RULES
        );
    }
});


// 4
test("requires explicit development fixture activation", () => {
    assert.strictEqual(
        getGameplayRules(FORTRESS_MAP_ID),

        SAFE_LOBBY_RULES
    );

    for (const value of [
        false,
        null,
        undefined,
        1,
        "true"
    ]) {
        assert.strictEqual(
            getGameplayRules(
                FORTRESS_MAP_ID,
                value
            ),

            SAFE_LOBBY_RULES
        );
    }

    assert.strictEqual(
        getGameplayRules(
            FORTRESS_MAP_ID,
            true
        ),

        DEVELOPMENT_TEST_RULES
    );
});

// 5
test("preserves immutable gameplay permissions", () => {
    for (const rules of [
        SAFE_LOBBY_RULES,
        DEVELOPMENT_TEST_RULES,
        INACTIVE_RULES
    ]) {
        assert.ok(
            Object.isFrozen(rules)
        );

        const before =
            structuredClone(rules);

        const permissions = [
            "allowZombieCharacters",
            "allowInfectionContactDetection",
            "allowInfection",
            "allowWeaponKnockback"
        ];

        for (const permission of permissions) {
            assert.equal(
                Reflect.set(
                    rules,
                    permission,
                    !rules[permission]
                ),

                false
            );
        }

        assert.deepEqual(
            rules,
            before
        );
    }
});
