
import test from "node:test";
import assert from "node:assert/strict";

import {
    KNOCKBACK_CONFIG,
    createKnockbackState,
    getKnockbackVelocity,
    applyZombieKnockback,
    calculatePlayerVelocityWithKnockback,
    advanceKnockback,
    clearPlayerKnockback,
    createKnockbackSnapshot
} from "../../src/combat/player-knockback.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    createGameState
} from "../../src/game/game-state.ts";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

const SCALE = 30;

const TICK_RATE = 20;

function createZombie(bodyId = 42) {
    return createCharacterPlayerState(
        bodyId,
        0,
        "green-zombie"
    );
}

function assertApproximatelyEqual(
    actual,
    expected,
    tolerance = 0.000001
) {
    assert.ok(
        Math.abs(actual - expected) <= tolerance,

        `Expected ${actual} to be close to ${expected}`
    );
}

function createKnockbackWorld(
    includeWall = false
) {
    const { world, geometry } =
        createTestPhysicsWorld();

    const body = world.createBody({
        type: "dynamic",

        position: geometry.Vec2(
            100 / SCALE,
            100 / SCALE
        ),

        fixedRotation: true,

        linearDamping: 0,

        bullet: false
    });

    body.createFixture(
        geometry.Circle(20 / SCALE),
        {
            density: 2,

            friction: 0.2,

            restitution: 0
        }
    );

    const player =
        createZombie(
            world.idOf(body)
        );

    const effects =
        createKnockbackState();

    if (includeWall) {
        const wall = world.createBody({
            type: "static",

            position: geometry.Vec2(
                150 / SCALE,
                100 / SCALE
            )
        });

        wall.createFixture(
            geometry.Box(
                5 / SCALE,
                100 / SCALE
            )
        );
    }

    function step() {
        const velocity =
            calculatePlayerVelocityWithKnockback(
                player,
                SCALE,
                effects,
                true
            );

        body.setLinearVelocity(
            geometry.Vec2(
                velocity.x,
                velocity.y
            )
        );

        world.step(
            1 / TICK_RATE,
            8,
            3
        );

        advanceKnockback(effects);
    }

    return {
        world,

        body,

        player,

        effects,

        step
    };
}

// 1
test("initializes independent authoritative knockback collections", () => {
    const first =
        createGameState("fortress-v1");

    const second =
        createGameState("fortress-v1");

    assert.deepEqual(
        first.knockbackEffects,
        {}
    );

    assert.notStrictEqual(
        first.knockbackEffects,
        second.knockbackEffects
    );

    applyZombieKnockback(
        first.knockbackEffects,

        createZombie(),

        1,
        0,
        240,

        true
    );

    assert.deepEqual(
        second.knockbackEffects,
        {}
    );
});

// 2
test("applies knockback without modifying zombie health or player state", () => {
    const effects =
        createKnockbackState();

    for (const type of [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ]) {
        const player =
            createCharacterPlayerState(
                42,
                0,
                type
            );

        const before =
            structuredClone(player);

        assert.equal(
            applyZombieKnockback(
                effects,
                player,
                1,
                0,
                240,
                true
            ),
            true
        );

        assert.deepEqual(
            getKnockbackVelocity(
                effects,
                player.body
            ),
            {
                x: 240,
                y: 0
            }
        );

        assert.deepEqual(player, before);

        clearPlayerKnockback(
            effects,
            player.body
        );
    }
});

// 3
test("rejects knockback against humans inactive zombies and protected gameplay", () => {
    const effects =
        createKnockbackState();

    const human =
        createCharacterPlayerState(
            1,
            0,
            "human"
        );

    const zombie =
        createZombie(2);

    assert.equal(
        applyZombieKnockback(
            effects,
            human,
            1,
            0,
            240,
            true
        ),
        false
    );

    assert.equal(
        applyZombieKnockback(
            effects,
            zombie,
            1,
            0,
            240,
            false
        ),
        false
    );

    zombie.alive = false;

    assert.equal(
        applyZombieKnockback(
            effects,
            zombie,
            1,
            0,
            240,
            true
        ),
        false
    );

    assert.deepEqual(effects, {});
});

// 4
test("rejects invalid knockback parameters and ignores zero-strength impacts", () => {
    const effects =
        createKnockbackState();

    const player =
        createZombie();

    for (const values of [
        [NaN, 0, 240],

        [1, Infinity, 240],

        [1, 0, -1],

        [1, 0, Infinity],

        [1, 0, NaN]
    ]) {
        assert.throws(
            () => applyZombieKnockback(
                effects,
                player,
                ...values,
                true
            ),

            /Invalid knockback parameters/
        );
    }

    assert.equal(
        applyZombieKnockback(
            effects,
            player,
            0,
            0,
            240,
            true
        ),
        false
    );

    assert.equal(
        applyZombieKnockback(
            effects,
            player,
            1,
            0,
            0,
            true
        ),
        false
    );

    assert.deepEqual(effects, {});
});

// 5
test("normalizes diagonal knockback direction", () => {
    const effects =
        createKnockbackState();

    const player =
        createZombie();

    applyZombieKnockback(
        effects,
        player,
        3,
        4,
        240,
        true
    );

    const velocity =
        getKnockbackVelocity(
            effects,
            player.body
        );

    assertApproximatelyEqual(
        velocity.x,
        144
    );

    assertApproximatelyEqual(
        velocity.y,
        192
    );

    assertApproximatelyEqual(
        Math.hypot(
            velocity.x,
            velocity.y
        ),
        240
    );
});

// 6
test("caps accumulated knockback from repeated impacts", () => {
    const effects =
        createKnockbackState();

    const player =
        createZombie();

    for (let i = 0; i < 10; i++) {
        applyZombieKnockback(
            effects,
            player,
            1,
            0,
            240,
            true
        );
    }

    assert.deepEqual(
        getKnockbackVelocity(
            effects,
            player.body
        ),
        {
            x: KNOCKBACK_CONFIG.maximumSpeed,

            y: 0
        }
    );
});

// 7
test("allows opposing knockback effects to cancel", () => {
    const effects =
        createKnockbackState();

    const player =
        createZombie();

    applyZombieKnockback(
        effects,
        player,
        1,
        0,
        240,
        true
    );

    applyZombieKnockback(
        effects,
        player,
        -1,
        0,
        240,
        true
    );

    assert.deepEqual(effects, {});
});

// 8
test("combines ordinary movement with temporary knockback velocity", () => {
    const effects =
        createKnockbackState();

    const player =
        createZombie();

    player.move = [-1, 0];

    applyZombieKnockback(
        effects,
        player,
        1,
        0,
        240,
        true
    );

    const combined =
        calculatePlayerVelocityWithKnockback(
            player,
            SCALE,
            effects,
            true
        );

    // -190 + 240 = 50 px/s.
    assertApproximatelyEqual(
        combined.x * SCALE,
        50
    );

    assert.equal(combined.y, 0);

    const ordinary =
        calculatePlayerVelocityWithKnockback(
            player,
            SCALE,
            effects,
            false
        );

    assertApproximatelyEqual(
        ordinary.x * SCALE,
        -190
    );
});

// 9
test("decays knockback deterministically and removes expired effects", () => {
    const effects =
        createKnockbackState();

    const player =
        createZombie();

    applyZombieKnockback(
        effects,
        player,
        1,
        0,
        240,
        true
    );

    advanceKnockback(effects);

    assert.equal(
        getKnockbackVelocity(
            effects,
            player.body
        ).x,
        180
    );

    advanceKnockback(effects);

    assert.equal(
        getKnockbackVelocity(
            effects,
            player.body
        ).x,
        135
    );

    for (let i = 0; i < 100; i++) {
        advanceKnockback(effects);
    }

    assert.deepEqual(effects, {});
});

// 10
test("preserves independent diagnostic snapshots and cleans up removed bodies", () => {
    const effects =
        createKnockbackState();

    const player =
        createZombie();

    applyZombieKnockback(
        effects,
        player,
        1,
        0,
        240,
        true
    );

    const snapshot =
        createKnockbackSnapshot(
            effects
        );

    assert.deepEqual(
        snapshot,
        effects
    );

    assert.notStrictEqual(
        snapshot[player.body],
        effects[player.body]
    );

    advanceKnockback(effects);

    clearPlayerKnockback(
        effects,
        player.body
    );

    assert.deepEqual(effects, {});

    assert.equal(
        snapshot[player.body].x,
        240
    );
});

// 11
test("reproduces identical knockback results during deterministic replay", () => {
    const player =
        createZombie();

    function replay(initial) {
        const effects =
            structuredClone(initial);

        applyZombieKnockback(
            effects,
            player,
            1,
            0,
            240,
            true
        );

        advanceKnockback(effects);

        applyZombieKnockback(
            effects,
            player,
            0,
            1,
            120,
            true
        );

        for (let i = 0; i < 5; i++) {
            advanceKnockback(effects);
        }

        return effects;
    }

    const initial =
        createKnockbackState();

    const first = replay(initial);

    const second = replay(initial);

    assert.deepEqual(first, second);

    assert.deepEqual(
        JSON.parse(
            JSON.stringify(first)
        ),
        first
    );

    assert.deepEqual(initial, {});
});

// 12
test("physically moves a stationary zombie across multiple simulation ticks", () => {
    const context =
        createKnockbackWorld();

    const initialHealth =
        context.player.health;

    applyZombieKnockback(
        context.effects,
        context.player,
        1,
        0,
        240,
        true
    );

    context.step();

    assertApproximatelyEqual(
        context.body.getPosition().x *
            SCALE,

        112,

        0.0001
    );

    context.step();

    assertApproximatelyEqual(
        context.body.getPosition().x *
            SCALE,

        121,

        0.0001
    );

    for (let i = 0; i < 40; i++) {
        context.step();
    }

    const displacement =
        context.body.getPosition().x *
            SCALE - 100;

    assert.ok(
        displacement > 47 &&
        displacement < 49
    );

    assert.deepEqual(
        context.effects,
        {}
    );

    assert.equal(
        context.player.health,
        initialHealth
    );
});

// 13
test("respects static wall collisions during sustained knockback", () => {
    const context =
        createKnockbackWorld(true);

    applyZombieKnockback(
        context.effects,
        context.player,
        1,
        0,
        300,
        true
    );

    for (let i = 0; i < 40; i++) {
        context.step();
    }

    const x =
        context.body.getPosition().x *
            SCALE;

    // The wall begins at x = 145.
    // The zombie has a radius of 20 px.
    assert.ok(
        x <= 126.5,

        `Zombie penetrated the wall: ${x}`
    );

    assert.ok(x > 100);

    assert.deepEqual(
        context.effects,
        {}
    );
});
