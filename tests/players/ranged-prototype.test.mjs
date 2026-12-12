import test from "node:test";
import assert from "node:assert/strict";

import {
    applyDebrisKnockback
} from "../../src/combat/debris-knockback.ts";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

import {
    RANGED_TEST_CONFIG,
    createRangedFireState,
    traceRangedShot,
    createRangedBlockers,
    processDevelopmentRangedFire
} from "../../src/weapons/ranged-prototype.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    createKnockbackState,
    getKnockbackVelocity
} from "../../src/combat/player-knockback.ts";

const SCALE = 30;

const ORIGIN = {
    x: 0,
    y: 0
};

function createTarget(
    id = "zombie",
    x = 100,
    y = 0
) {
    return {
        id,
        x,
        y,
        radius: 20
    };
}

function createContext() {
    const human =
        createCharacterPlayerState(
            1,
            0,
            "human"
        );

    const zombie =
        createCharacterPlayerState(
            2,
            1,
            "green-zombie"
        );

    human.fireHeld = true;
    human.aim = 0;

    const positions = {
        1: { x: 100, y: 100 },

        2: { x: 250, y: 100 }
    };

    const world = {
        bodyOf(id) {
            const position = positions[id];

            if (!position) {
                return undefined;
            }

            return {
                getPosition() {
                    return {
                        x: position.x / SCALE,

                        y: position.y / SCALE
                    };
                }
            };
        }
    };

    return {
        players: {
            human,
            zombie
        },

        world,

        cooldowns: createRangedFireState(),

        knockbackEffects:
            createKnockbackState(),

        blockers: [],

        applyDebrisKnockback() {
            throw new Error(
                "Unexpected debris impact in this test"
            );
        },

        tick: 0,

        scale: SCALE,

        enabled: true,

        allowKnockback: true
    };
}

function createDebrisShotContext(
    density = 1,

    walls = []
) {
    const {
        world,
        geometry
    } = createTestPhysicsWorld();

    const context = createContext();

    // Create actual player physics bodies.
    const human = world.createBody({
        type: "dynamic",

        position: geometry.Vec2(
            100 / SCALE,
            100 / SCALE
        ),

        fixedRotation: true
    });

    const zombie = world.createBody({
        type: "dynamic",

        position: geometry.Vec2(
            250 / SCALE,
            100 / SCALE
        ),

        fixedRotation: true
    });

    human.createFixture(
        geometry.Circle(20 / SCALE),
        { density: 2 }
    );

    zombie.createFixture(
        geometry.Circle(20 / SCALE),
        { density: 2 }
    );

    context.players.human.body =
        world.idOf(human);

    context.players.zombie.body =
        world.idOf(zombie);

    // Place a movable crate between both players.
    const crate = world.createBody({
        type: "dynamic",

        position: geometry.Vec2(
            175 / SCALE,
            100 / SCALE
        ),

        linearDamping: 6,

        angularDamping: 8
    });

    crate.createFixture(
        geometry.Box(
            32 / SCALE,
            32 / SCALE
        ),
        {
            density,

            friction: 0.3,

            restitution: 0
        }
    );

    const crateId = world.idOf(crate);

    // Create optional physical walls.
    for (const wall of walls) {
        const body = world.createBody({
            type: "static",

            position: geometry.Vec2(
                (wall.x + wall.width / 2) /
                    SCALE,

                (wall.y + wall.height / 2) /
                    SCALE
            )
        });

        body.createFixture(
            geometry.Box(
                wall.width / (2 * SCALE),

                wall.height / (2 * SCALE)
            ),
            {
                friction: 0,

                restitution: 0
            }
        );
    }

    context.world = world;

    context.applyDebrisKnockback = (
        bodyId,
        directionX,
        directionY,
        impulseStrength
    ) => {
        applyDebrisKnockback(
            world.bodyOf(bodyId),

            geometry,

            directionX,

            directionY,

            impulseStrength
        );
    };

    function updateBlockers() {
        const position =
            crate.getPosition();

        const angle =
            crate.getAngle();

        context.blockers =
            createRangedBlockers(
                walls,
                [
                    {
                        bodyId: crateId,

                        x: position.x * SCALE,

                        y: position.y * SCALE,

                        collisionWidth: 64,

                        collisionHeight: 64,

                        rotationCos:
                            Math.cos(angle),

                        rotationSin:
                            Math.sin(angle)
                    }
                ]
            );
    }

    updateBlockers();

    return {
        context,

        world,

        crate,

        updateBlockers
    };
}

// 1
test("detects a zombie directly in the aiming direction", () => {
    const hit = traceRangedShot(
        ORIGIN,
        0,
        500,
        [createTarget()],
        []
    );

    assert.deepEqual(hit, {
        kind: "zombie",

        targetId: "zombie",

        distance: 80
    });
});

// 2
test("selects the nearest zombie regardless of target ordering", () => {
    const targets = [
        createTarget("far", 300),

        createTarget("near", 100)
    ];

    const hit = traceRangedShot(
        ORIGIN,
        0,
        500,
        targets,
        []
    );

    assert.equal(
        hit.targetId,
        "near"
    );

    assert.deepEqual(
        traceRangedShot(
            ORIGIN,
            0,
            500,
            [...targets].reverse(),
            []
        ),
        hit
    );
});

// 3
test("misses targets behind the shooter and outside the aiming ray", () => {
    const hit = traceRangedShot(
        ORIGIN,
        0,
        500,
        [
            createTarget("behind", -100),

            createTarget("side", 100, 50)
        ],
        []
    );

    assert.equal(hit.kind, "miss");
});

// 4
test("respects the configured maximum weapon range", () => {
    const hit = traceRangedShot(
        ORIGIN,
        0,
        500,
        [createTarget("far", 550)],
        []
    );

    assert.equal(hit.kind, "miss");
});

// 5
test("prevents shots from reaching zombies behind static walls", () => {
    const blockers = createRangedBlockers(
        [
            {
                x: 90,
                y: -40,

                width: 20,
                height: 80
            }
        ],
        []
    );

    const hit = traceRangedShot(
        ORIGIN,
        0,
        500,
        [createTarget("zombie", 200)],
        blockers
    );

    assert.deepEqual(hit, {
        kind: "blocked",

        distance: 90
    });
});

// 6
test("prevents shots from passing through rotated debris", () => {
    const blockers = createRangedBlockers(
        [],
        [
            {
                bodyId: 42,

                x: 100,
                y: 0,

                collisionWidth: 40,

                collisionHeight: 40,

                rotationCos:
                    Math.cos(Math.PI / 4),

                rotationSin:
                    Math.sin(Math.PI / 4)
            }
        ]
    );

    // Verify that the blocker retains
    // its physical body ID.
    assert.equal(
        blockers[0].bodyId,
        42
    );

    const hit = traceRangedShot(
        ORIGIN,

        0,

        500,

        [createTarget("zombie", 200)],

        blockers
    );

    // The rotated debris intercepts the shot.
    assert.equal(
        hit.kind,
        "blocked"
    );

    // The shot identifies the correct debris.
    assert.equal(
        hit.bodyId,
        42
    );

    // Verify the rotated collision geometry.
    assert.ok(
        hit.distance > 70 &&
        hit.distance < 80
    );
});

// 7
test("allows zombies in front of blocking geometry to receive hits", () => {
    const hit = traceRangedShot(
        ORIGIN,
        0,
        500,
        [createTarget("zombie", 100)],
        [
            {
                x: 200,
                y: 0,

                width: 20,
                height: 80,

                angle: 0
            }
        ]
    );

    assert.equal(hit.kind, "zombie");
});

// 8
test("applies ranged knockback without reducing zombie health", () => {
    const context = createContext();

    const before =
        structuredClone(
            context.players.zombie
        );

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        1
    );

    assert.deepEqual(
        getKnockbackVelocity(
            context.knockbackEffects,
            2
        ),
        {
            x: RANGED_TEST_CONFIG.knockbackSpeed,

            y: 0
        }
    );

    assert.deepEqual(
        context.players.zombie,
        before
    );
});

// 9
test("enforces deterministic firing cooldowns", () => {
    const context = createContext();

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        1
    );

    for (let tick = 1; tick < 4; tick++) {
        context.tick = tick;

        assert.equal(
            processDevelopmentRangedFire(
                context
            ),
            0
        );
    }

    context.tick = 4;

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        1
    );

    assert.equal(
        context.cooldowns[1],
        8
    );
});

// 10
test("prevents firing during protected gameplay and by zombies", () => {
    const context = createContext();

    context.enabled = false;

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        0
    );

    context.enabled = true;

    context.allowKnockback = false;

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        0
    );

    context.allowKnockback = true;

    context.players.human.fireHeld = false;

    context.players.zombie.fireHeld = true;

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        0
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );

    assert.deepEqual(
        context.cooldowns,
        {}
    );
});
// 11
test("physically pushes debris with ranged shots while protecting zombies behind it", () => {
    const lab =
        createDebrisShotContext();

    const initialX =
        lab.crate.getPosition().x;

    const initialHealth =
        lab.context.players.zombie.health;

    assert.equal(
        processDevelopmentRangedFire(
            lab.context
        ),
        1
    );

    // The crate receives a physical impulse.
    assert.ok(
        lab.crate.getLinearVelocity().x > 0
    );

    // The zombie behind the crate receives
    // no knockback or health damage.
    assert.deepEqual(
        lab.context.knockbackEffects,
        {}
    );

    assert.equal(
        lab.context.players.zombie.health,
        initialHealth
    );

    // Advance the actual physics world.
    lab.world.step(
        1 / 20,
        8,
        3
    );

    assert.ok(
        lab.crate.getPosition().x >
        initialX
    );
});

// 12
test("moves lighter debris faster than heavier debris under the same ranged impulse", () => {
    const light =
        createDebrisShotContext(0.35);

    const heavy =
        createDebrisShotContext(2.5);

    processDevelopmentRangedFire(
        light.context
    );

    processDevelopmentRangedFire(
        heavy.context
    );

    const lightVelocity =
        light.crate.getLinearVelocity().x;

    const heavyVelocity =
        heavy.crate.getLinearVelocity().x;

    assert.ok(heavyVelocity > 0);

    assert.ok(
        lightVelocity > heavyVelocity,

        "Lighter debris must receive a greater velocity increase"
    );
});

// 13
test("prevents ranged shots from moving debris behind static walls", () => {
    const lab = createDebrisShotContext(
        1,
        [
            {
                x: 130,

                y: 0,

                width: 10,

                height: 200
            }
        ]
    );

    assert.equal(
        processDevelopmentRangedFire(
            lab.context
        ),
        1
    );

    assert.equal(
        lab.crate.getLinearVelocity().x,
        0
    );

    assert.equal(
        lab.crate.getLinearVelocity().y,
        0
    );

    assert.deepEqual(
        lab.context.knockbackEffects,
        {}
    );
});

// 14
test("prevents repeated ranged shots from pushing debris through static walls", () => {
    const lab = createDebrisShotContext(
        1,
        [
            {
                x: 220,

                y: 0,

                width: 10,

                height: 200
            }
        ]
    );

    const initialX =
        lab.crate.getPosition().x * SCALE;

    // Simulate five seconds of sustained firing.
    for (let tick = 0; tick < 100; tick++) {
        lab.context.tick = tick;

        lab.updateBlockers();

        processDevelopmentRangedFire(
            lab.context
        );

        lab.world.step(
            1 / 20,
            8,
            3
        );

        const crateX =
            lab.crate.getPosition().x *
            SCALE;

        // Wall begins at x = 220.
        // Crate half-width is 32 pixels.
        // Allow minor physics solver tolerance.
        assert.ok(
            crateX <= 189.5,

            `Crate penetrated wall: ${crateX}`
        );
    }

    const finalX =
        lab.crate.getPosition().x * SCALE;

    assert.ok(
        finalX > initialX + 2,

        "Expected ranged shots to move the crate"
    );
});