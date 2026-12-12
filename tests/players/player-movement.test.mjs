
import test from "node:test";
import assert from "node:assert/strict";

import {
    GAME_CONFIG
} from "../../src/config/game-config.ts";

import {
    PLAYER_CHARACTER_TYPES
} from "../../src/players/character-type.ts";

import {
    createCharacterPlayerState,
    decodeMovement
} from "../../src/players/player-state.ts";

import {
    getCharacterMovementSpeed,
    calculatePlayerMovementVelocity,
    PURPLE_ZOMBIE_MOVEMENT_SPEED
} from "../../src/players/player-movement.ts";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

const SCALE = GAME_CONFIG.world.physicsScale;

const TICK_RATE = GAME_CONFIG.simulation.tickRate;

const EXPECTED_SPEEDS = {
    human: 180,

    "red-zombie": 190,

    "green-zombie": 190,

    "purple-zombie": 230
};

function createPlayer(
    characterType = "human",
    movement = [127, 0]
) {
    const player =
        createCharacterPlayerState(
            42,
            0,
            characterType
        );

    player.move = decodeMovement(
        movement[0],
        movement[1]
    );

    return player;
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

/**
 * Create an unobstructed physical
 * environment for movement testing.
 */
function createMovementWorld() {
    const { world, geometry } =
        createTestPhysicsWorld();

    const body = world.createBody({
        type: "dynamic",

        position: geometry.Vec2(0, 0),

        fixedRotation: true,

        linearDamping: 0,

        bullet: false
    });

    body.createFixture(
        geometry.Circle(
            GAME_CONFIG.player.radius / SCALE
        ),
        {
            density: 2,
            friction: 0.2,
            restitution: 0
        }
    );

    return {
        world,
        geometry,
        body
    };
}

function advanceMovement(
    context,
    player,
    ticks
) {
    const {
        world,
        geometry,
        body
    } = context;

    for (let tick = 0; tick < ticks; tick++) {
        const velocity =
            calculatePlayerMovementVelocity(
                player,
                SCALE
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
    }
}

// 1
test("resolves the configured movement speed of every character type", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        assert.equal(
            getCharacterMovementSpeed(type),

            EXPECTED_SPEEDS[type]
        );
    }
});

// 2
test("makes purple zombies faster than every ordinary character", () => {
    assert.equal(
        getCharacterMovementSpeed("purple-zombie"),

        PURPLE_ZOMBIE_MOVEMENT_SPEED
    );

    for (const type of [
        "human",
        "red-zombie",
        "green-zombie"
    ]) {
        assert.ok(
            getCharacterMovementSpeed("purple-zombie") >
            getCharacterMovementSpeed(type)
        );
    }
});

// 3
test("rejects unsupported character movement types", () => {
    for (const type of [
        "zombie",
        "unknown",
        "",
        null,
        undefined,
        123
    ]) {
        assert.throws(
            () => getCharacterMovementSpeed(type),

            /Invalid player character type/
        );
    }
});

// 4
test("converts character movement speeds into physics-space velocities", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const player = createPlayer(type);

        const velocity =
            calculatePlayerMovementVelocity(
                player,
                SCALE
            );

        assertApproximatelyEqual(
            velocity.x,

            EXPECTED_SPEEDS[type] / SCALE
        );

        assert.equal(velocity.y, 0);
    }
});

// 5
test("supports movement in all four cardinal directions", () => {
    const directions = [
        { input: [127, 0], x: 1, y: 0 },
        { input: [-127, 0], x: -1, y: 0 },
        { input: [0, 127], x: 0, y: 1 },
        { input: [0, -127], x: 0, y: -1 }
    ];

    for (const type of PLAYER_CHARACTER_TYPES) {
        const speed =
            EXPECTED_SPEEDS[type] / SCALE;

        for (const direction of directions) {
            const player =
                createPlayer(
                    type,
                    direction.input
                );

            const velocity =
                calculatePlayerMovementVelocity(
                    player,
                    SCALE
                );

            assertApproximatelyEqual(
                velocity.x,

                direction.x * speed
            );

            assertApproximatelyEqual(
                velocity.y,

                direction.y * speed
            );
        }
    }
});

// 6
test("preserves character movement speed during diagonal movement", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const player =
            createPlayer(
                type,
                [127, 127]
            );

        const velocity =
            calculatePlayerMovementVelocity(
                player,
                SCALE
            );

        const actualSpeed =
            Math.hypot(
                velocity.x,
                velocity.y
            ) * SCALE;

        assertApproximatelyEqual(
            actualSpeed,

            EXPECTED_SPEEDS[type]
        );
    }
});

// 7
test("supports partial movement input without increasing its magnitude", () => {
    const player =
        createPlayer(
            "purple-zombie",
            [64, 0]
        );

    const velocity =
        calculatePlayerMovementVelocity(
            player,
            SCALE
        );

    assertApproximatelyEqual(
        velocity.x * SCALE,

        230 * 64 / 127
    );

    assert.equal(velocity.y, 0);
});

// 8
test("keeps stationary and inactive characters motionless", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const player =
            createPlayer(
                type,
                [0, 0]
            );

        assert.deepEqual(
            calculatePlayerMovementVelocity(
                player,
                SCALE
            ),

            { x: 0, y: 0 }
        );

        player.move = [1, 0];

        player.alive = false;

        assert.deepEqual(
            calculatePlayerMovementVelocity(
                player,
                SCALE
            ),

            { x: 0, y: 0 }
        );
    }
});

// 9
test("rejects invalid scales and malformed movement state", () => {
    const player = createPlayer();

    for (const scale of [
        0,
        -1,
        NaN,
        Infinity,
        -Infinity
    ]) {
        assert.throws(
            () => calculatePlayerMovementVelocity(
                player,
                scale
            ),

            /Invalid player movement scale/
        );
    }

    const invalidFaction = {
        ...player,

        faction: "zombie"
    };

    assert.throws(
        () => calculatePlayerMovementVelocity(
            invalidFaction,
            SCALE
        ),

        /Inconsistent player character faction/
    );

    const invalidMovement = {
        ...player,

        move: [NaN, 0]
    };

    assert.throws(
        () => calculatePlayerMovementVelocity(
            invalidMovement,
            SCALE
        ),

        /Invalid normalized player movement/
    );
});

// 10
test("calculates movement without modifying authoritative player state", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const player =
            createPlayer(
                type,
                [127, -127]
            );

        const before =
            structuredClone(player);

        Object.freeze(player.move);

        Object.freeze(player);

        const first =
            calculatePlayerMovementVelocity(
                player,
                SCALE
            );

        const second =
            calculatePlayerMovementVelocity(
                player,
                SCALE
            );

        assert.deepEqual(first, second);

        assert.notStrictEqual(first, second);

        assert.deepEqual(player, before);
    }
});

// 11
test("moves each physical character the configured distance over one second", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const context =
            createMovementWorld();

        const player =
            createPlayer(type);

        advanceMovement(
            context,
            player,
            TICK_RATE
        );

        const position =
            context.body.getPosition();

        assertApproximatelyEqual(
            position.x * SCALE,

            EXPECTED_SPEEDS[type],

            0.0001
        );

        assertApproximatelyEqual(
            position.y * SCALE,

            0,

            0.0001
        );
    }
});

// 12
test("updates movement after a character changes without replacing its physical body", () => {
    const context =
        createMovementWorld();

    const player =
        createPlayer("human");

    const originalBody =
        context.body;

    // One second as a human.
    advanceMovement(
        context,
        player,
        TICK_RATE
    );

    assertApproximatelyEqual(
        context.body.getPosition().x * SCALE,

        180,

        0.0001
    );

    // Simulate a future authoritative
    // character transformation.
    player.faction = "zombie";

    player.characterType = "purple-zombie";

    // One additional second as a purple zombie.
    advanceMovement(
        context,
        player,
        TICK_RATE
    );

    assertApproximatelyEqual(
        context.body.getPosition().x * SCALE,

        410,

        0.0001
    );

    assert.strictEqual(
        context.body,
        originalBody
    );
});
