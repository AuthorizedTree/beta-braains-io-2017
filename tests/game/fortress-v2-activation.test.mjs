import { test } from "node:test";

import assert from "node:assert/strict";

import {
    GAME_CONFIG,
} from "../../src/config/game-config.ts";

import {
    createGameState,
} from "../../src/game/game-state.ts";

import {
    getGameplayRules,
} from "../../src/game/gameplay-rules.ts";

import {
    getDevelopmentWeaponPermissions,
} from "../../src/weapons/weapon-permissions.ts";

import {
    getFortressSpatialLayout,
} from "../../src/world/fortress-layout-selector.ts";

import {
    FORTRESS_V2_LAYOUT,
} from "../../src/world/fortress-v2-layout.ts";

import {
    FORTRESS_V2_SPAWNS,

    FORTRESS_V2_COLLISIONS,
} from "../../src/world/generated/fortress-v2-collisions.ts";

import {
    FORTRESS_COLLISIONS,
} from "../../src/world/generated/fortress-collisions.ts";


const ACTIVE_MAP_ID =
    GAME_CONFIG.world.initialMapId;


// --------------------------------------------------
// Test 1: Active lobby
// --------------------------------------------------

test("Fortress V2 is the default lobby", () => {
    assert.equal(
        ACTIVE_MAP_ID,

        "fortress-v2",
    );
});


// --------------------------------------------------
// Test 2: Active world dimensions
// --------------------------------------------------

test("active Fortress uses the recovered V2 world dimensions", () => {
    const layout =
        getFortressSpatialLayout(
            ACTIVE_MAP_ID,
        );

    assert.equal(
        layout.world.width,
        3200,
    );

    assert.equal(
        layout.world.height,
        3200,
    );

    assert.equal(
        layout.world.tileSize,
        64,
    );
});


// --------------------------------------------------
// Test 3: Active static collision geometry
// --------------------------------------------------

test("active Fortress uses V2 static collision geometry", () => {
    const layout =
        getFortressSpatialLayout(
            ACTIVE_MAP_ID,
        );

    assert.deepEqual(
        layout.collisions,

        FORTRESS_V2_COLLISIONS,
    );

    assert.equal(
        layout.collisions.length,

        61,
    );

    const area =
        layout.collisions.reduce(
            (sum, rectangle) =>
                sum +

                rectangle.width *
                rectangle.height,

            0,
        );

    assert.equal(
        area,

        626 * 64 * 64,
    );
});


// --------------------------------------------------
// Test 4: Active multiplayer spawns
// --------------------------------------------------

test("active Fortress uses all 32 generated V2 spawn positions", () => {
    const layout =
        getFortressSpatialLayout(
            ACTIVE_MAP_ID,
        );

    assert.deepEqual(
        layout.spawnSlots,

        FORTRESS_V2_SPAWNS,
    );

    assert.equal(
        layout.spawnSlots.length,

        32,
    );
});


// --------------------------------------------------
// Test 5: Spawn positions
// --------------------------------------------------

test("active Fortress preserves the V2 spawn region", () => {
    const layout =
        getFortressSpatialLayout(
            ACTIVE_MAP_ID,
        );

    assert.deepEqual(
        layout.spawnSlots[0],

        {
            x: 1376,

            y: 1696,
        },
    );

    assert.deepEqual(
        layout.spawnSlots[31],

        {
            x: 1824,

            y: 1888,
        },
    );
});


// --------------------------------------------------
// Test 6: Protected lobby permissions
// --------------------------------------------------

test("active Fortress is a protected lobby", () => {
    const rules =
        getGameplayRules(
            ACTIVE_MAP_ID,
        );

    assert.equal(
        rules.mode,

        "safe-lobby",
    );

    assert.equal(
        rules.allowZombieCharacters,

        false,
    );

    assert.equal(
        rules.allowInfectionContactDetection,

        false,
    );

    assert.equal(
        rules.allowInfection,

        false,
    );

    assert.equal(
        rules.allowWeaponKnockback,

        false,
    );
});


// --------------------------------------------------
// Test 7: No default weapon permissions
// --------------------------------------------------

test("safe Fortress blocks weapons even when weapon test flags are enabled", () => {
    const rules =
        getGameplayRules(
            ACTIVE_MAP_ID,

            false,
        );

    const permissions =
        getDevelopmentWeaponPermissions(
            rules,

            {
                meleeEnabled: true,

                rangedEnabled: true,
            },
        );

    assert.deepEqual(
        permissions,

        {
            meleeEnabled: false,

            rangedEnabled: false,
        },
    );
});


// --------------------------------------------------
// Test 8: Empty default dynamic environment
// --------------------------------------------------

test("active Fortress initializes without movable debris or hidden loot", () => {
    const state =
        createGameState(
            ACTIVE_MAP_ID,
        );

    assert.equal(
        state.mapId,

        "fortress-v2",
    );

    assert.deepEqual(
        state.environment,

        {},
    );

    assert.deepEqual(
        state.hiddenItemSlots,

        {},
    );
});


// --------------------------------------------------
// Test 9: Transportation coordinates
// --------------------------------------------------

test("Fortress V2 retains its generated transportation layout", () => {
    assert.deepEqual(
        FORTRESS_V2_LAYOUT.transportation.truck,

        {
            x: 576,

            y: 2208,
        },
    );

    assert.deepEqual(
        FORTRESS_V2_LAYOUT.transportation
            .interactionPoint,

        {
            x: 800,

            y: 2208,
        },
    );

    assert.equal(
        FORTRESS_V2_LAYOUT.transportation
            .interactionRadius,

        96,
    );
});


// --------------------------------------------------
// Test 10: Fortress V1 fallback
// --------------------------------------------------

test("Fortress V1 remains available with its original collision geometry", () => {
    const layout =
        getFortressSpatialLayout(
            "fortress-v1",
        );

    assert.equal(
        layout.mapId,

        "fortress-v1",
    );

    assert.deepEqual(
        layout.collisions,

        FORTRESS_COLLISIONS,
    );

    assert.notDeepEqual(
        layout.collisions,

        FORTRESS_V2_COLLISIONS,
    );

    assert.equal(
        layout.spawnSlots.length,

        32,
    );
});