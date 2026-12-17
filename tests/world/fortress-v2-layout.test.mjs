import { test } from "node:test";

import assert from "node:assert/strict";

import {
    FORTRESS_LAYOUT,
} from "../../src/world/fortress-layout.ts";

import {
    FORTRESS_V2_LAYOUT,
} from "../../src/world/fortress-v2-layout.ts";

import {
    FORTRESS_COLLISIONS,
} from "../../src/world/generated/fortress-collisions.ts";

import {
    FORTRESS_V2_COLLISIONS,
    FORTRESS_V2_SPAWNS,
} from "../../src/world/generated/fortress-v2-collisions.ts";

import {
    getFortressSpatialLayout,
    isFortressMap,
} from "../../src/world/fortress-layout-selector.ts";

import {
    getFortressV2TruckDistance,
    isWithinFortressV2TruckRange,
} from "../../src/world/fortress-v2-transportation.ts";

import {
    getCharacterDefinition,
} from "../../src/players/character-registry.ts";

import {
    buildFortressSpawnSlots,
} from "../../src/players/spawn-slots.ts";


const LAYOUT =
    FORTRESS_V2_LAYOUT;


const CLEARANCE_RADIUS = Math.max(
    30,

    getCharacterDefinition("human")
        .collisionRadius,

    getCharacterDefinition("zombie")
        .collisionRadius,
);


function circleIntersectsRectangle(
    point,

    radius,

    rectangle,
) {
    const closestX = Math.max(
        rectangle.x,

        Math.min(
            point.x,

            rectangle.x +
                rectangle.width,
        ),
    );

    const closestY = Math.max(
        rectangle.y,

        Math.min(
            point.y,

            rectangle.y +
                rectangle.height,
        ),
    );

    return Math.hypot(
        point.x - closestX,

        point.y - closestY,
    ) <= radius;
}


function assertClearPosition(
    point,

    radius = CLEARANCE_RADIUS,
) {
    assert.ok(
        point.x - radius >= 0,

        "Position exceeds left world boundary",
    );

    assert.ok(
        point.y - radius >= 0,

        "Position exceeds top world boundary",
    );

    assert.ok(
        point.x + radius <=
            LAYOUT.world.width,

        "Position exceeds right world boundary",
    );

    assert.ok(
        point.y + radius <=
            LAYOUT.world.height,

        "Position exceeds bottom world boundary",
    );

    for (const rectangle of LAYOUT.collisions) {
        assert.equal(
            circleIntersectsRectangle(
                point,

                radius,

                rectangle,
            ),

            false,

            `Position ${point.x},${point.y} intersects static geometry`,
        );
    }
}

test("recognizes both Fortress map versions", () => {
    assert.equal(
        isFortressMap("fortress-v1"),

        true,
    );

    assert.equal(
        isFortressMap("fortress-v2"),

        true,
    );

    assert.equal(
        isFortressMap("two-houses"),

        false,
    );

    assert.equal(
        isFortressMap("lab-escape"),

        false,
    );
});


test("Fortress selector preserves the original V1 layout", () => {
    const layout =
        getFortressSpatialLayout(
            "fortress-v1",
        );

    assert.equal(
        layout.mapId,

        "fortress-v1",
    );

    assert.deepEqual(
        layout.world,

        FORTRESS_LAYOUT.world,
    );

    assert.deepEqual(
        layout.collisions,

        FORTRESS_COLLISIONS,
    );

    assert.deepEqual(
        layout.spawnSlots,

        buildFortressSpawnSlots(
            FORTRESS_LAYOUT.playerSpawns,

            FORTRESS_LAYOUT.world.tileSize,
        ),
    );
});


test("Fortress selector returns the correct V2 geometry", () => {
    const layout =
        getFortressSpatialLayout(
            "fortress-v2",
        );

    assert.equal(
        layout.mapId,

        "fortress-v2",
    );

    assert.deepEqual(
        layout.world,

        LAYOUT.world,
    );

    assert.deepEqual(
        layout.collisions,

        LAYOUT.collisions,
    );

    assert.deepEqual(
        layout.spawnSlots,

        FORTRESS_V2_SPAWNS,
    );
});


test("Fortress selector rejects unsupported map IDs", () => {
    for (const mapId of [
        "unknown",

        "two-houses",

        "fortress-v3",

        "",
    ]) {
        assert.throws(
            () => getFortressSpatialLayout(mapId),

            /Unsupported Fortress map/,
        );
    }
});

test("Fortress V2 preserves historical world dimensions", () => {
    assert.equal(
        LAYOUT.world.width,
        3200,
    );

    assert.equal(
        LAYOUT.world.height,
        3200,
    );

    assert.equal(
        LAYOUT.world.tileSize,
        64,
    );

    assert.equal(
        LAYOUT.world.columns *
            LAYOUT.world.tileSize,

        LAYOUT.world.width,
    );

    assert.equal(
        LAYOUT.world.rows *
            LAYOUT.world.tileSize,

        LAYOUT.world.height,
    );
});


test("Fortress V2 preserves full-tile static collision coverage", () => {
    assert.deepEqual(
        LAYOUT.collisions,

        FORTRESS_V2_COLLISIONS,
    );

    assert.equal(
        LAYOUT.collisions.length,

        61,
    );

    let totalArea = 0;

    for (const rectangle of LAYOUT.collisions) {
        for (const value of [
            rectangle.x,

            rectangle.y,

            rectangle.width,

            rectangle.height,
        ]) {
            assert.equal(
                value % 64,

                0,
            );
        }

        totalArea +=
            rectangle.width *
            rectangle.height;
    }

    assert.equal(
        totalArea,

        626 * 64 * 64,
    );
});

test("Fortress V2 provides exactly 32 unique player spawn positions", () => {
    const spawns =
        LAYOUT.spawnSlots;

    assert.equal(
        LAYOUT.maxPlayers,
        32,
    );

    assert.equal(
        spawns.length,
        32,
    );

    const unique = new Set(
        spawns.map(
            spawn =>
                `${spawn.x}:${spawn.y}`,
        ),
    );

    assert.equal(
        unique.size,
        32,
    );

    assert.deepEqual(
        spawns[0],

        {
            x: 1376,

            y: 1696,
        },
    );

    assert.deepEqual(
        spawns[31],

        {
            x: 1824,

            y: 1888,
        },
    );
});


test("Fortress V2 player spawns remain clear of static collisions", () => {
    for (const spawn of LAYOUT.spawnSlots) {
        assertClearPosition(spawn);
    }
});


test("Fortress V2 spawn spacing prevents player body overlaps", () => {
    const spawns =
        LAYOUT.spawnSlots;

    for (let i = 0; i < spawns.length; i++) {
        for (let j = i + 1; j < spawns.length; j++) {
            const distance = Math.hypot(
                spawns[i].x -
                    spawns[j].x,

                spawns[i].y -
                    spawns[j].y,
            );

            assert.ok(
                distance >
                    CLEARANCE_RADIUS * 2,

                `Spawn ${i} overlaps spawn ${j}`,
            );
        }
    }
});

test("Fortress V2 truck and approach coordinates remain correct", () => {
    assert.deepEqual(
        LAYOUT.transportation.truck,

        {
            x: 576,

            y: 2208,
        },
    );

    assert.deepEqual(
        LAYOUT.transportation.interactionPoint,

        {
            x: 800,

            y: 2208,
        },
    );

    assertClearPosition(
        LAYOUT.transportation.interactionPoint,
    );

    assert.equal(
        getFortressV2TruckDistance(
            800,
            2208,
        ),

        0,
    );

    assert.equal(
        getFortressV2TruckDistance(
            576,
            2208,
        ),

        224,
    );
});


test("Fortress V2 transportation validates interaction boundaries", () => {
    const point =
        LAYOUT.transportation.interactionPoint;

    const radius =
        LAYOUT.transportation.interactionRadius;

    assert.ok(
        Number.isFinite(radius) &&
        radius > 0,
    );

    for (const [dx, dy] of [
        [0, 0],

        [radius, 0],

        [-radius, 0],

        [0, radius],

        [0, -radius],

        [radius - 1, 0],
    ]) {
        assert.equal(
            isWithinFortressV2TruckRange(
                "fortress-v2",

                point.x + dx,

                point.y + dy,
            ),

            true,
        );
    }

    for (const [dx, dy] of [
        [radius + 1, 0],

        [-radius - 1, 0],

        [0, radius + 1],

        [radius, radius],
    ]) {
        assert.equal(
            isWithinFortressV2TruckRange(
                "fortress-v2",

                point.x + dx,

                point.y + dy,
            ),

            false,
        );
    }
});


test("Fortress V2 transportation rejects foreign maps and invalid positions", () => {
    const point =
        LAYOUT.transportation.interactionPoint;

    for (const mapId of [
        "fortress-v1",

        "two-houses",

        "lab-escape",
    ]) {
        assert.equal(
            isWithinFortressV2TruckRange(
                mapId,

                point.x,

                point.y,
            ),

            false,
        );
    }

    for (const invalid of [
        NaN,

        Infinity,

        -Infinity,
    ]) {
        assert.equal(
            isWithinFortressV2TruckRange(
                "fortress-v2",

                invalid,

                point.y,
            ),

            false,
        );

        assert.equal(
            isWithinFortressV2TruckRange(
                "fortress-v2",

                point.x,

                invalid,
            ),

            false,
        );
    }
});