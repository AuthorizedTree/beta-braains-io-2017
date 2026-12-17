import { test } from "node:test";

import assert from "node:assert/strict";

import {
    getGameplayRules,
} from "../../src/game/gameplay-rules.ts";

import {
    getDevelopmentWeaponPermissions,
} from "../../src/weapons/weapon-permissions.ts";

import {
    createGameState,
} from "../../src/game/game-state.ts";

import {
    isFortressMap,
} from "../../src/world/fortress-layout-selector.ts";


const FORTRESS_MAP_IDS = [
    "fortress-v1",

    "fortress-v2",
];


const DESTINATION_MAP_IDS = [
    "two-houses",

    "lab-escape",

    "halloween",

    "christmas-town",
];


const WEAPONS_DISABLED = {
    meleeEnabled: false,

    rangedEnabled: false,
};


const WEAPONS_ENABLED = {
    meleeEnabled: true,

    rangedEnabled: true,
};


// Compare permissions without requiring the
// two maps to have identical map identifiers.

function comparableRules(rules) {
    const result = {
        ...rules,
    };

    delete result.mapId;

    return result;
}


// --------------------------------------------------
// Test 1: Fortress map identification
// --------------------------------------------------

test("both Fortress versions are recognized as lobby maps", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        assert.equal(
            isFortressMap(mapId),

            true,
        );
    }
});


// --------------------------------------------------
// Test 2: Identical normal gameplay permissions
// --------------------------------------------------

test("Fortress V2 inherits normal Fortress V1 gameplay permissions", () => {
    const first =
        getGameplayRules(
            "fortress-v1",

            false,
        );

    const second =
        getGameplayRules(
            "fortress-v2",

            false,
        );

    assert.deepEqual(
        comparableRules(second),

        comparableRules(first),
    );
});


// --------------------------------------------------
// Test 3: Identical development permissions
// --------------------------------------------------

test("Fortress V2 inherits Fortress V1 development permissions", () => {
    const first =
        getGameplayRules(
            "fortress-v1",

            true,
        );

    const second =
        getGameplayRules(
            "fortress-v2",

            true,
        );

    assert.deepEqual(
        comparableRules(second),

        comparableRules(first),
    );

    assert.equal(
        second.mode,

        "development-test",
    );
});


// --------------------------------------------------
// Test 4: Normal Fortress prevents infection
// --------------------------------------------------

test("normal Fortress gameplay prevents infection", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const rules =
            getGameplayRules(
                mapId,

                false,
            );

        assert.equal(
            rules.allowInfection,

            false,

            `${mapId} permits infection`,
        );

        assert.equal(
            rules.allowInfectionContactDetection,

            false,

            `${mapId} permits infection contact detection`,
        );
    }
});


// --------------------------------------------------
// Test 5: Normal Fortress prevents zombie spawning
// --------------------------------------------------

test("normal Fortress gameplay prevents zombie characters", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const rules =
            getGameplayRules(
                mapId,

                false,
            );

        assert.equal(
            rules.allowZombieCharacters,

            false,
        );
    }
});


// --------------------------------------------------
// Test 6: Normal Fortress prevents weapon knockback
// --------------------------------------------------

test("normal Fortress gameplay prevents weapon knockback", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const rules =
            getGameplayRules(
                mapId,

                false,
            );

        assert.equal(
            rules.allowWeaponKnockback,

            false,
        );
    }
});


// --------------------------------------------------
// Test 7: Default weapon permissions remain disabled
// --------------------------------------------------

test("normal Fortress gameplay disables development weapons", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const rules =
            getGameplayRules(
                mapId,

                false,
            );

        const permissions =
            getDevelopmentWeaponPermissions(
                rules,

                WEAPONS_DISABLED,
            );

        assert.equal(
            permissions.meleeEnabled,

            false,
        );

        assert.equal(
            permissions.rangedEnabled,

            false,
        );
    }
});


// --------------------------------------------------
// Test 8: Development weapon permissions remain
// identical across both Fortress versions
// --------------------------------------------------

test("Fortress V2 preserves existing development weapon overrides", () => {
    const configurations = [
        WEAPONS_DISABLED,

        WEAPONS_ENABLED,

        {
            meleeEnabled: true,

            rangedEnabled: false,
        },

        {
            meleeEnabled: false,

            rangedEnabled: true,
        },
    ];

    for (const flags of configurations) {
        for (const development of [
            false,

            true,
        ]) {
            const firstRules =
                getGameplayRules(
                    "fortress-v1",

                    development,
                );

            const secondRules =
                getGameplayRules(
                    "fortress-v2",

                    development,
                );

            const first =
                getDevelopmentWeaponPermissions(
                    firstRules,

                    flags,
                );

            const second =
                getDevelopmentWeaponPermissions(
                    secondRules,

                    flags,
                );

            assert.deepEqual(
                second,

                first,
            );
        }
    }
});


// --------------------------------------------------
// Test 9: Fortress remains free of default debris
// and hidden loot
// --------------------------------------------------

test("both Fortress versions initialize without default debris or hidden loot", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const state =
            createGameState(mapId);

        assert.equal(
            state.mapId,

            mapId,
        );

        assert.deepEqual(
            state.environment,

            {},
        );

        assert.deepEqual(
            state.hiddenItemSlots,

            {},
        );
    }
});


// --------------------------------------------------
// Test 10: Destination maps remain distinct
// --------------------------------------------------

test("destination maps are not classified as Fortress lobbies", () => {
    for (const mapId of DESTINATION_MAP_IDS) {
        assert.equal(
            isFortressMap(mapId),

            false,

            `${mapId} was incorrectly classified as Fortress`,
        );
    }
});