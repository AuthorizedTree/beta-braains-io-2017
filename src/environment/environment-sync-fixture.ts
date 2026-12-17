import {
    isFortressMap,
} from "../world/fortress-layout-selector.ts";

import {
    getObjectDefinition
} from "./object-registry.ts";

import {
    createObjectPlacement
} from "./object-placement.ts";

import {
    createEnvironmentState
} from "./object-state.ts";

import type {
    EnvironmentalObjectDefinition
} from "./object-definition.ts";

// Original Fortress V1 development fixture.
// Retained for historical physics regression tests.
export const SYNC_TEST_CRATE = {
    mapId: "fortress-v1",

    historicalId: 900001,
    gid: 129,

    x: 1568,
    y: 1760,

    width: 64,
    height: 64,

    collisionWidth: 54,
    collisionHeight: 54,
} as const;


// Fortress V2 development fixture.

export const SYNC_TEST_CRATE_V2 = {
    ...SYNC_TEST_CRATE,

    mapId: "fortress-v2",

    x: 1760,
    y: 2080,
} as const;

interface StaticRectangle {
    x: number;
    y: number;
    width: number;
    height: number;
}

/**
 * Development-only object definition.
 *
 * Reuses the verified Two Houses crate
 * without modifying the historical registry.
 */
export function getSyncTestDefinition(
    mapId: string,

    gid: number
): EnvironmentalObjectDefinition | undefined {
    if (
        !isFortressMap(mapId) ||
        gid !== SYNC_TEST_CRATE.gid
    ) {
        return undefined;
    }

    const source = getObjectDefinition(
        "two-houses",
        gid
    );

    if (!source) {
        throw new Error(
            "Missing source crate definition"
        );
    }

    return {
        ...source,

        id: "dev-fortress-crate-129",

        mapId,

        name: "Development synchronization crate",

        sprite: { ...source.sprite },

        collision: { ...source.collision },

        physics: { ...source.physics },

        lootEligible: false
    };
}

/**
 * Create a temporary environment for
 * multiplayer synchronization tests.
 */
export function createSyncTestEnvironment(
    mapId: string,

    staticRectangles: readonly StaticRectangle[]
) {
    if (!isFortressMap(mapId)) {
        throw new Error(
            "Synchronization fixture requires Fortress"
        );
    }

    const crate =
        mapId === "fortress-v2"
            ? SYNC_TEST_CRATE_V2
            : SYNC_TEST_CRATE;

    const halfWidth = crate.width / 2;

    const halfHeight = crate.height / 2;

    const margin = 2;

    const overlapsStaticGeometry =
        staticRectangles.some(rectangle =>
            crate.x + halfWidth + margin >
                rectangle.x &&

            crate.x - halfWidth - margin <
                rectangle.x + rectangle.width &&

            crate.y + halfHeight + margin >
                rectangle.y &&

            crate.y - halfHeight - margin <
                rectangle.y + rectangle.height
        );

    if (overlapsStaticGeometry) {
        throw new Error(
            "Synchronization crate overlaps static geometry"
        );
    }

    const definition = getSyncTestDefinition(
        mapId,
        crate.gid
    );

    if (!definition) {
        throw new Error(
            "Missing synchronization fixture definition"
        );
    }

    const placement = createObjectPlacement(
        {
            id: crate.historicalId,

            name: "development-sync-crate",

            type: "dynamic",

            gid: crate.gid,

            x: crate.x - halfWidth,

            y: crate.y + halfHeight,

            width: crate.width,

            height: crate.height,

            rotation: 0,

            visible: true
        },

        definition
    );

    const environment = createEnvironmentState(
        mapId,
        [placement]
    );

    const instanceId =
        `${mapId}:${crate.historicalId}`;

    const object = environment[instanceId];

    if (!object) {
        throw new Error(
            "Missing initialized synchronization crate"
        );
    }

    // Apply the measured physical dimensions
    // while preserving the original sprite size.
    environment[instanceId] = {
        ...object,

        collisionWidth:
            crate.collisionWidth,

        collisionHeight:
            crate.collisionHeight
    };

    return environment;
}
