import { test } from "node:test";

import assert from "node:assert/strict";

import {
    SYNC_TEST_CRATE,

    SYNC_TEST_CRATE_V2,

    createSyncTestEnvironment,

    getSyncTestDefinition,
} from "../../src/environment/environment-sync-fixture.ts";

import {
    getFortressSpatialLayout,
} from "../../src/world/fortress-layout-selector.ts";

import {
    createGameState,
} from "../../src/game/game-state.ts";

import {
    createHiddenItemSlots,
} from "../../src/loot/hidden-item-slots.ts";


const FIXTURES = [
    SYNC_TEST_CRATE,

    SYNC_TEST_CRATE_V2,
];


// --------------------------------------------------
// Test 1: Both Fortress fixtures initialize
// --------------------------------------------------

test("both Fortress maps support synchronization fixtures", () => {
    for (const crate of FIXTURES) {
        const layout =
            getFortressSpatialLayout(crate.mapId);

        const environment =
            createSyncTestEnvironment(
                crate.mapId,

                layout.collisions,
            );

        const instanceId =
            `${crate.mapId}:${crate.historicalId}`;

        assert.equal(
            Object.keys(environment).length,

            1,
        );

        assert.ok(
            environment[instanceId],

            `Missing fixture: ${instanceId}`,
        );
    }
});


// --------------------------------------------------
// Test 2: Fixture definitions use the correct map
// --------------------------------------------------

test("synchronization crate definitions preserve their requested map IDs", () => {
    for (const crate of FIXTURES) {
        const definition =
            getSyncTestDefinition(
                crate.mapId,

                crate.gid,
            );

        assert.ok(definition);

        assert.equal(
            definition.mapId,

            crate.mapId,
        );

        assert.equal(
            definition.lootEligible,

            false,
        );
    }
});


// --------------------------------------------------
// Test 3: Preserve physical dimensions
// --------------------------------------------------

test("both Fortress crates preserve calibrated collision dimensions", () => {
    for (const crate of FIXTURES) {
        const layout =
            getFortressSpatialLayout(crate.mapId);

        const environment =
            createSyncTestEnvironment(
                crate.mapId,

                layout.collisions,
            );

        const object =
            Object.values(environment)[0];

        assert.equal(
            object.collisionWidth,

            54,
        );

        assert.equal(
            object.collisionHeight,

            54,
        );
    }
});


// --------------------------------------------------
// Test 4: Reject destination maps
// --------------------------------------------------

test("Fortress synchronization fixtures reject destination maps", () => {
    for (const mapId of [
        "two-houses",

        "lab-escape",

        "halloween",

        "christmas-town",

        "unknown",
    ]) {
        assert.throws(
            () =>
                createSyncTestEnvironment(
                    mapId,

                    [],
                ),

            /Synchronization fixture requires Fortress/,
        );

        assert.equal(
            getSyncTestDefinition(
                mapId,

                129,
            ),

            undefined,
        );
    }
});


// --------------------------------------------------
// Test 5: Reject static geometry overlaps
// --------------------------------------------------

test("both Fortress fixtures reject overlapping static geometry", () => {
    for (const crate of FIXTURES) {
        assert.throws(
            () =>
                createSyncTestEnvironment(
                    crate.mapId,

                    [
                        {
                            x: crate.x - 32,

                            y: crate.y - 32,

                            width: 64,

                            height: 64,
                        },
                    ],
                ),

            /Synchronization crate overlaps static geometry/,
        );
    }
});


// --------------------------------------------------
// Test 6: Fortress V2 fixture avoids player spawns
// --------------------------------------------------

test("Fortress V2 synchronization crate avoids player spawn bodies", () => {
    const crate =
        SYNC_TEST_CRATE_V2;

    const layout =
        getFortressSpatialLayout(
            crate.mapId,
        );

    const radius = 30;

    const halfWidth =
        crate.collisionWidth / 2;

    const halfHeight =
        crate.collisionHeight / 2;

    for (const spawn of layout.spawnSlots) {
        const closestX =
            Math.max(
                crate.x - halfWidth,

                Math.min(
                    spawn.x,

                    crate.x + halfWidth,
                ),
            );

        const closestY =
            Math.max(
                crate.y - halfHeight,

                Math.min(
                    spawn.y,

                    crate.y + halfHeight,
                ),
            );

        const distance =
            Math.hypot(
                spawn.x - closestX,

                spawn.y - closestY,
            );

        assert.ok(
            distance > radius,

            `Spawn overlaps synchronization crate: ${spawn.x}, ${spawn.y}`,
        );
    }
});


// --------------------------------------------------
// Test 7: No hidden loot
// --------------------------------------------------

test("neither Fortress synchronization crate generates hidden loot", () => {
    for (const crate of FIXTURES) {
        const layout =
            getFortressSpatialLayout(crate.mapId);

        const environment =
            createSyncTestEnvironment(
                crate.mapId,

                layout.collisions,
            );

        const slots =
            createHiddenItemSlots(
                environment,

                getSyncTestDefinition,
            );

        assert.deepEqual(
            slots,

            {},
        );
    }
});


// --------------------------------------------------
// Test 8: Default environments remain empty
// --------------------------------------------------

test("development fixtures do not modify normal Fortress initialization", () => {
    for (const crate of FIXTURES) {
        const layout =
            getFortressSpatialLayout(crate.mapId);

        createSyncTestEnvironment(
            crate.mapId,

            layout.collisions,
        );

        const state =
            createGameState(crate.mapId);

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