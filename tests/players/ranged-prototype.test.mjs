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
    processDevelopmentRangedFire,
    hasRecentRangedShot,
    createRangedProjectileState,
    getRangedCooldownTicks,
    getRangedProjectileProfile,
} from "../../src/weapons/ranged-prototype.ts";

import {
    getRangedWeaponDefinition
} from "../../src/weapons/ranged-definitions.ts";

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

        consumedPresses: {},

        fireMode: "automatic",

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
// 15
test("fires a semi-automatic weapon only once per mouse press", () => {
    const context = createContext();

    context.fireMode = "semi-automatic";

    const human = context.players.human;

    human.fireHeld = true;
    human.firePress = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    // Continue holding without another click.
    for (let tick = 1; tick <= 20; tick++) {
        context.tick = tick;

        assert.equal(
            processDevelopmentRangedFire(context),
            0
        );
    }

    // Releasing the mouse does not fire.
    human.fireHeld = false;

    context.tick = 21;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    // A new mouse-down event fires again.
    human.fireHeld = true;
    human.firePress = 2;

    context.tick = 22;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );
});

// 16
test("detects brief clicks and discards presses made during cooldown", () => {
    const context = createContext();

    context.fireMode = "semi-automatic";

    const human = context.players.human;

    // A click that was released before
    // the next simulation tick.
    human.fireHeld = false;
    human.firePress = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    // Attempt another shot during cooldown.
    context.tick = 1;

    human.firePress = 2;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    // The rejected click must not fire later.
    context.tick = 4;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    // A fresh click is accepted.
    context.tick = 5;

    human.firePress = 3;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );
});

// 17
test("recognizes mouse presses when the unsigned press counter wraps", () => {
    const context = createContext();

    context.fireMode = "semi-automatic";

    const human = context.players.human;

    context.consumedPresses[human.body] = 255;

    human.firePress = 0;
    human.fireHeld = true;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.consumedPresses[human.body],
        0
    );
});

// 18
test("displays muzzle flashes only during the configured firing interval", () => {
    const context = createContext();

    context.fireMode = "semi-automatic";

    const human = context.players.human;

    human.fireHeld = false;
    human.firePress = 0;

    assert.equal(
        hasRecentRangedShot(
            context.cooldowns,
            human.body,
            0
        ),
        false
    );

    // Accept a new shot.
    context.tick = 10;

    human.firePress = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    for (const tick of [11, 12, 13]) {
        assert.equal(
            hasRecentRangedShot(
                context.cooldowns,
                human.body,
                tick
            ),
            true
        );
    }

    // The flash must disappear.
    for (const tick of [14, 15, 20]) {
        assert.equal(
            hasRecentRangedShot(
                context.cooldowns,
                human.body,
                tick
            ),
            false
        );
    }
});

function createTravelingWeaponContext(
    weaponId
) {
    const context = createContext();

    context.weaponId = weaponId;

    context.fireMode =
        getRangedWeaponDefinition(
            weaponId
        ).fireMode;

    context.projectiles =
        createRangedProjectileState();

    context.tickRate = 20;

    context.players.human.firePress = 1;

    context.players.human.fireHeld = false;

    return context;
}

function createPotatoContext() {
    const context = createContext();

    context.weaponId = "potato-gun";

    context.fireMode = "semi-automatic";

    context.projectiles =
        createRangedProjectileState();

    context.tickRate = 20;

    context.players.human.firePress = 1;

    context.players.human.fireHeld = false;

    return context;
}

// 19
test("potato projectiles travel before applying zombie knockback", () => {
    const context = createPotatoContext();

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.projectiles.active.length,
        1
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );

    const initialX =
        context.projectiles.active[0].x;

    context.tick = 1;

    processDevelopmentRangedFire(context);

    assert.ok(
        context.projectiles.active[0].x >
        initialX
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );

    for (let tick = 2; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(context);
    }

    assert.equal(
        context.projectiles.active.length,
        0
    );

    assert.equal(
        getKnockbackVelocity(
            context.knockbackEffects,
            context.players.zombie.body
        ).x,

        900
    );
});

// 20
test("prevents potato projectiles from spawning through walls", () => {
    const context = createPotatoContext();

    context.blockers = [
        {
            x: 150,
            y: 100,

            width: 10,
            height: 80,

            angle: 0
        }
    ];

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.projectiles.active.length,
        0
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );
});

// 21
test("traveling potatoes apply debris impulse instead of hitting a protected zombie", () => {
    const context = createPotatoContext();

    const impacts = [];

    context.blockers = [
        {
            bodyId: 42,

            x: 220,
            y: 100,

            width: 20,
            height: 40,

            angle: 0
        }
    ];

    context.applyDebrisKnockback =
        (...args) => {
            impacts.push(args);
        };

    processDevelopmentRangedFire(context);

    assert.equal(
        impacts.length,
        0
    );

    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(context);
    }

    assert.deepEqual(
        impacts,
        [
            [42, 1, 0, 36]
        ]
    );

    assert.equal(
        context.projectiles.active.length,
        0
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );
});

// 22
test("sniper shots apply greater knockback than automatic weapons", () => {
    const sniperContext =
        createTravelingWeaponContext(
            "sniper"
        );

    const automaticContext =
        createTravelingWeaponContext(
            "ak47"
        );

    assert.equal(
        processDevelopmentRangedFire(
            sniperContext
        ),

        1
    );

    assert.equal(
        processDevelopmentRangedFire(
            automaticContext
        ),

        1
    );

    // Neither shot applies immediate
    // knockback at the moment of firing.
    assert.deepEqual(
        sniperContext.knockbackEffects,

        {}
    );

    assert.deepEqual(
        automaticContext.knockbackEffects,

        {}
    );

    // Advance the traveling bullets.
    for (let tick = 1; tick <= 10; tick++) {
        sniperContext.tick = tick;

        automaticContext.tick = tick;

        processDevelopmentRangedFire(
            sniperContext
        );

        processDevelopmentRangedFire(
            automaticContext
        );
    }

    const sniperVelocity =
        getKnockbackVelocity(
            sniperContext.knockbackEffects,

            sniperContext.players.zombie.body
        );

    const automaticVelocity =
        getKnockbackVelocity(
            automaticContext.knockbackEffects,

            automaticContext.players.zombie.body
        );

    assert.equal(
        sniperVelocity.x,

        750
    );

    assert.equal(
        automaticVelocity.x,

        180
    );

    assert.ok(
        sniperVelocity.x >
        automaticVelocity.x
    );

    assert.equal(
        sniperContext.projectiles.active.length,

        0
    );

    assert.equal(
        automaticContext.projectiles.active.length,

        0
    );
});

// 23
test("assigns longer reload delays to sniper and potato weapons", () => {
    assert.equal(
        getRangedCooldownTicks("glock", 20),
        4
    );

    assert.equal(
        getRangedCooldownTicks("ak47", 20),
        4
    );

    assert.equal(
        getRangedCooldownTicks("sniper", 20),
        30
    );

    assert.equal(
        getRangedCooldownTicks("potato-gun", 20),
        40
    );
});

// 24
test("prevents rapid clicking from bypassing the sniper reload", () => {
    const context =
    createTravelingWeaponContext(
        "sniper"
    );

    const human = context.players.human;

    human.fireHeld = false;
    human.firePress = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.cooldowns[human.body],
        30
    );

    // Attempt to fire during every reload tick.
    for (let tick = 1; tick < 30; tick++) {
        context.tick = tick;

        human.firePress =
            (human.firePress + 1) % 256;

        assert.equal(
            processDevelopmentRangedFire(context),
            0,

            `Sniper fired during reload at tick ${tick}`
        );
    }

    // Finishing the reload must not release
    // a previously rejected mouse press.
    context.tick = 30;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    // A fresh click is accepted.
    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );
});

// 25
test("prevents rapid clicking from bypassing the potato gun reload", () => {
    const context = createPotatoContext();

    const human = context.players.human;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.cooldowns[human.body],
        40
    );

    // Repeated clicks must not spawn
    // additional potatoes during reload.
    for (let tick = 1; tick < 40; tick++) {
        context.tick = tick;

        human.firePress =
            (human.firePress + 1) % 256;

        assert.equal(
            processDevelopmentRangedFire(context),
            0,

            `Potato gun fired during reload at tick ${tick}`
        );
    }

    assert.equal(
        context.projectiles.nextId,
        2
    );

    context.tick = 40;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.projectiles.nextId,
        3
    );
});

// 26
test("displays sniper gunfire immediately after shooting rather than after reloading", () => {
    const context =
    createTravelingWeaponContext(
        "sniper"
    );

    context.tick = 10;

    const human = context.players.human;

    human.firePress = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    for (const tick of [11, 12, 13]) {
        assert.equal(
            hasRecentRangedShot(
                context.cooldowns,

                human.body,

                tick,

                "sniper",

                20
            ),

            true
        );
    }

    for (const tick of [14, 20, 30, 39, 40]) {
        assert.equal(
            hasRecentRangedShot(
                context.cooldowns,

                human.body,

                tick,

                "sniper",

                20
            ),

            false
        );
    }

    // Potato guns must never show gunfire.
    assert.equal(
        hasRecentRangedShot(
            context.cooldowns,

            human.body,

            11,

            "potato-gun",

            20
        ),

        false
    );
});
// 27
test("all single-bullet weapons launch traveling projectiles before applying knockback", () => {
    const weapons = [
        ["glock", 240],
        ["ak47", 180],
        ["uzi", 180],
        ["minigun", 180],
        ["sniper", 750]
    ];

    for (
        const [weaponId, expectedKnockback]
        of weapons
    ) {
        const context =
            createTravelingWeaponContext(
                weaponId
            );

        const initialHealth =
            context.players.zombie.health;

        assert.equal(
            processDevelopmentRangedFire(
                context
            ),

            1
        );

        assert.equal(
            context.projectiles.active.length,

            1
        );

        const projectile =
            context.projectiles.active[0];

        assert.equal(
            projectile.weaponId,

            weaponId
        );

        assert.equal(
            projectile.speed,

            getRangedProjectileProfile(
                weaponId
            ).speed
        );

        // No damage or instantaneous
        // knockback at the time of firing.
        assert.deepEqual(
            context.knockbackEffects,

            {}
        );

        for (let tick = 1; tick <= 20; tick++) {
            context.tick = tick;

            processDevelopmentRangedFire(
                context
            );
        }

        const velocity =
            getKnockbackVelocity(
                context.knockbackEffects,

                context.players.zombie.body
            );

        assert.equal(
            velocity.x,

            expectedKnockback,

            `Incorrect impact for ${weaponId}`
        );

        assert.equal(
            context.players.zombie.health,

            initialHealth
        );

        assert.equal(
            context.projectiles.active.length,

            0
        );
    }
});

// 28
test("spawns five deterministic shotgun pellets with divided impact strength", () => {
    const context =
        createTravelingWeaponContext(
            "shotgun"
        );

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),

        1
    );

    const projectiles =
        context.projectiles.active;

    assert.equal(
        projectiles.length,

        5
    );

    assert.deepEqual(
        projectiles.map(p => p.id),

        [1, 2, 3, 4, 5]
    );

    const expectedAngles = [
        -12,
        -6,
        0,
        6,
        12
    ];

    for (
        let i = 0;
        i < projectiles.length;
        i++
    ) {
        const projectile =
            projectiles[i];

        const expectedAngle =
            expectedAngles[i] *
            Math.PI / 180;

        assert.ok(
            Math.abs(
                projectile.angle -
                expectedAngle
            ) < 1e-8
        );

        assert.equal(
            projectile.weaponId,

            "shotgun"
        );

        assert.equal(
            projectile.x,

            projectiles[0].x
        );

        assert.equal(
            projectile.y,

            projectiles[0].y
        );

        assert.equal(
            projectile.impact.knockbackSpeed,

            48
        );
    }

    const totalKnockback =
        projectiles.reduce(
            (sum, projectile) =>
                sum +
                projectile.impact.knockbackSpeed,

            0
        );

    const totalDebrisImpulse =
        projectiles.reduce(
            (sum, projectile) =>
                sum +
                projectile.impact.debrisImpulse,

            0
        );

    assert.equal(
        totalKnockback,

        240
    );

    assert.ok(
        Math.abs(
            totalDebrisImpulse - 12
        ) < 1e-8
    );

    assert.deepEqual(
        context.knockbackEffects,

        {}
    );
});

// 29
test("traveling bullets are intercepted by static walls", () => {
    const context =
        createTravelingWeaponContext(
            "glock"
        );

    // Place a wall beyond the muzzle
    // but before the zombie.
    context.blockers = [
        {
            x: 210,

            y: 100,

            width: 10,

            height: 80,

            angle: 0
        }
    ];

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),

        1
    );

    assert.equal(
        context.projectiles.active.length,

        1
    );

    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(
            context
        );
    }

    assert.equal(
        context.projectiles.active.length,

        0
    );

    assert.deepEqual(
        context.knockbackEffects,

        {}
    );
});

// 30
test("traveling bullets apply debris knockback only upon impact", () => {
    const context =
        createTravelingWeaponContext(
            "ak47"
        );

    const impacts = [];

    context.blockers = [
        {
            bodyId: 42,

            x: 220,

            y: 100,

            width: 20,

            height: 40,

            angle: 0
        }
    ];

    context.applyDebrisKnockback =
        (...args) => {
            impacts.push(args);
        };

    processDevelopmentRangedFire(
        context
    );

    assert.equal(
        impacts.length,

        0
    );

    assert.equal(
        context.projectiles.active.length,

        1
    );

    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(
            context
        );
    }

    assert.deepEqual(
        impacts,

        [
            [42, 1, 0, 12]
        ]
    );

    assert.equal(
        context.projectiles.active.length,

        0
    );

    assert.deepEqual(
        context.knockbackEffects,

        {}
    );
});

// 31
test("removes traveling projectiles after their maximum range expires", () => {
    const context =
        createTravelingWeaponContext(
            "glock"
        );

    // Remove all eligible targets.
    context.players.zombie.alive = false;

    context.blockers = [];

    processDevelopmentRangedFire(
        context
    );

    assert.equal(
        context.projectiles.active.length,

        1
    );

    // One simulation tick of travel.
    context.tick = 1;

    const initialX =
        context.projectiles.active[0].x;

    processDevelopmentRangedFire(
        context
    );

    assert.equal(
        context.projectiles.active[0].x,

        initialX + 40
    );

    // Continue beyond the maximum range.
    for (let tick = 2; tick <= 30; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(
            context
        );
    }

    assert.equal(
        context.projectiles.active.length,

        0
    );

    assert.deepEqual(
        context.knockbackEffects,

        {}
    );
});