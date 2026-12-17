
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

import {
    GAME_CONFIG
} from "../../src/config/game-config.ts";

import {
    createGameState
} from "../../src/game/game-state.ts";

import {
    createPlayerState,
    decodeMovement
} from "../../src/players/player-state.ts";

import {
    buildFortressSpawnSlots
} from "../../src/players/spawn-slots.ts";

import {
    FORTRESS_LAYOUT
} from "../../src/world/fortress-layout.ts";

import {
    FORTRESS_COLLISIONS
} from "../../src/world/generated/fortress-collisions.ts";

import {
    buildCollisionGrid,
    mergeCollisionGrid,
    circleIntersectsRectangle
} from "../../src/physics/collision-grid.ts";

// Historical Fortress V1 map.
//
// These geometry regression tests intentionally
// preserve the original V1 collision system.

const map = JSON.parse(
    fs.readFileSync(
        new URL(
            "../../maps/processed/fortress-v1.json",
            import.meta.url
        ),
        "utf8"
    )
);

const slots = buildFortressSpawnSlots(
    FORTRESS_LAYOUT.playerSpawns,
    FORTRESS_LAYOUT.world.tileSize
);

const radius = GAME_CONFIG.player.radius;

test("initializes an empty Fortress game state", () => {
    const state = createGameState(
        GAME_CONFIG.world.initialMapId
    );

    assert.deepEqual(
        state.hiddenItemSlots,
        {}
    );
    assert.deepEqual(state.environment, {});
    assert.equal(state.mapId, "fortress-v2");
    assert.equal(state.tick, 0);
    assert.deepEqual(state.players, {});
});

test("keeps separate game states independent", () => {
    const first = createGameState("fortress-v2");
    const second = createGameState("fortress-v2");
    assert.notStrictEqual(
        first.hiddenItemSlots,
        second.hiddenItemSlots
    );
    assert.notStrictEqual(
        first.environment,
        second.environment
    );

    first.players["player-a"] = createPlayerState(
        1, 0, 100, 100
    );

    assert.equal(
        Object.keys(second.players).length,
        0
    );
});

test("keeps player movement arrays independent", () => {
    const first = createPlayerState(
        1, 0, 100, 100
    );

    const second = createPlayerState(
        2, 1, 100, 100
    );

    first.move[0] = 1;

    assert.deepEqual(second.move, [0, 0]);
});

test("generated collisions match the current map", () => {
    const grid = buildCollisionGrid(map);

    const expected = mergeCollisionGrid(
        grid,
        map.width,
        map.height,
        map.tilewidth,
        map.tileheight
    );

    assert.deepEqual(
        FORTRESS_COLLISIONS,
        expected
    );
});

test("collision rectangles remain within world bounds", () => {
    for (const rectangle of FORTRESS_COLLISIONS) {
        assert.ok(rectangle.x >= 0);
        assert.ok(rectangle.y >= 0);

        assert.ok(rectangle.width > 0);
        assert.ok(rectangle.height > 0);

        assert.ok(
            rectangle.x + rectangle.width <=
            FORTRESS_LAYOUT.world.width
        );

        assert.ok(
            rectangle.y + rectangle.height <=
            FORTRESS_LAYOUT.world.height
        );
    }
});

test("merged collisions preserve solid tile area", () => {
    const grid = buildCollisionGrid(map);

    const expectedArea =
        grid.filter(Boolean).length *
        map.tilewidth *
        map.tileheight;

    const actualArea = FORTRESS_COLLISIONS.reduce(
        (total, rectangle) =>
            total + rectangle.width * rectangle.height,
        0
    );

    assert.equal(actualArea, expectedArea);
});

test("all multiplayer spawn slots avoid static collisions", () => {
    assert.equal(
        slots.length,
        GAME_CONFIG.simulation.maxPlayers
    );

    for (const point of slots) {
        const blocked = FORTRESS_COLLISIONS.some(
            rectangle => circleIntersectsRectangle(
                point.x,
                point.y,
                radius,
                rectangle
            )
        );

        assert.equal(blocked, false);
    }
});

test("initial player spawn bodies do not overlap", () => {
    for (let i = 0; i < slots.length; i++) {
        for (let j = i + 1; j < slots.length; j++) {
            const distance = Math.hypot(
                slots[i].x - slots[j].x,
                slots[i].y - slots[j].y
            );

            assert.ok(distance >= radius * 2);
        }
    }
});

test("truck reference point remains accessible", () => {
    const truck =
        FORTRESS_LAYOUT.transportation.truckStop;

    const blocked = FORTRESS_COLLISIONS.some(
        rectangle => circleIntersectsRectangle(
            truck.x,
            truck.y,
            radius,
            rectangle
        )
    );

    assert.equal(blocked, false);
});

test("diagonal input preserves configured movement speed", () => {
    const speed = GAME_CONFIG.player.movementSpeed;

    const [x, y] = decodeMovement(127, 127);

    const diagonalSpeed = Math.hypot(
        x * speed,
        y * speed
    );

    assert.ok(
        Math.abs(diagonalSpeed - speed) < 0.000001
    );
});
