
import test from "node:test";
import assert from "node:assert/strict";

import {
    createPlayerState,
    decodeMovement
} from "../../src/players/player-state.ts";

test("creates a human player", () => {
    const player = createPlayerState(
        10,
        0,
        100,
        100
    );

    assert.equal(player.body, 10);
    assert.equal(player.spawnSlot, 0);
    assert.equal(player.health, 100);
    assert.equal(player.stamina, 100);
    assert.equal(player.faction, "human");
    assert.equal(player.alive, true);

    assert.deepEqual(player.move, [0, 0]);
});

test("decodes stationary movement", () => {
    assert.deepEqual(
        decodeMovement(0, 0),
        [0, 0]
    );
});

test("decodes horizontal movement", () => {
    assert.deepEqual(
        decodeMovement(127, 0),
        [1, 0]
    );
});

test("decodes negative movement", () => {
    assert.deepEqual(
        decodeMovement(-127, 0),
        [-1, 0]
    );
});

test("normalizes diagonal movement", () => {
    const [x, y] = decodeMovement(
        127,
        127
    );

    const magnitude = Math.sqrt(
        x * x + y * y
    );

    assert.ok(
        Math.abs(magnitude - 1) < 0.000001
    );
});

test("clamps the signed byte minimum", () => {
    assert.deepEqual(
        decodeMovement(-128, 0),
        [-1, 0]
    );
});
