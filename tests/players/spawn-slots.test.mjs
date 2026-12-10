
import test from "node:test";
import assert from "node:assert/strict";

import {
    buildFortressSpawnSlots,
    findFreeSpawnSlot
} from "../../src/players/spawn-slots.ts";

import {
    FORTRESS_LAYOUT
} from "../../src/world/fortress-layout.ts";

const slots = buildFortressSpawnSlots(
    FORTRESS_LAYOUT.playerSpawns,
    FORTRESS_LAYOUT.world.tileSize
);

test("creates 32 Fortress spawn slots", () => {
    assert.equal(slots.length, 32);
});

test("preserves the original four spawn positions", () => {
    assert.deepEqual(
        slots.slice(0, 4),
        FORTRESS_LAYOUT.playerSpawns
    );
});

test("does not create duplicate spawn slots", () => {
    const unique = new Set(
        slots.map(
            point => `${point.x},${point.y}`
        )
    );

    assert.equal(unique.size, 32);
});

test("allocates the first available spawn slot", () => {
    assert.equal(
        findFreeSpawnSlot([], 32),
        0
    );
});

test("skips occupied spawn slots", () => {
    const players = [
        { spawnSlot: 0 },
        { spawnSlot: 1 },
        { spawnSlot: 2 }
    ];

    assert.equal(
        findFreeSpawnSlot(players, 32),
        3
    );
});

test("reuses released spawn slots", () => {
    const players = [
        { spawnSlot: 0 },
        { spawnSlot: 2 }
    ];

    assert.equal(
        findFreeSpawnSlot(players, 32),
        1
    );
});

test("detects full spawn capacity", () => {
    const players = Array.from(
        { length: 32 },
        (_, index) => ({
            spawnSlot: index
        })
    );

    assert.equal(
        findFreeSpawnSlot(players, 32),
        -1
    );
});
