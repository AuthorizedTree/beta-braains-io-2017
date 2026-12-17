import {
    calculateRangedSpreadOffset,

    getRangedSpreadDegrees

} from "../../src/weapons/ranged-accuracy-definitions.ts";

import {
    tryStartRangedReload,

    completeRangedReload,

    getRangedReloadTicks

} from "../../src/weapons/ranged-reload.ts";

import {
    GAME_CONFIG
} from "../../src/config/game-config.ts";

import {
    getGameplayRules
} from "../../src/game/gameplay-rules.ts";

import {
    createRangedAmmunitionState,
    synchronizeRangedAmmunition,
    replenishRangedAmmunitionForMatch,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    getRangedAmmunitionProfile
} from "../../src/weapons/ranged-ammunition-definitions.ts";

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
    getKnockbackVelocity,
    calculatePlayerVelocityWithKnockback,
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

    walls = [],

    crateY = 100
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
            crateY / SCALE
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

            impulseStrength,

            impactPoint
        ) => {
            applyDebrisKnockback(
                world.bodyOf(bodyId),

                geometry,

                directionX,

                directionY,

                impulseStrength,

                impactPoint
                    ? {
                        x: impactPoint.x / SCALE,

                        y: impactPoint.y / SCALE
                    }
                    : undefined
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
    
};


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

/**
 * Create a traveling weapon test
 * with authoritative ammunition enabled.
 */
function createAmmunitionWeaponContext(
    weaponId
) {
    const context =
        createTravelingWeaponContext(
            weaponId
        );

    context.ammunition =
        createRangedAmmunitionState();

    synchronizeRangedAmmunition(
        context.ammunition,

        context.players.human,

        true,

        weaponId
    );

    return context;
}

function createAutomaticReloadContext(
    weaponId
) {
    const context =
        createAmmunitionWeaponContext(
            weaponId
        );

    context.automaticReload = true;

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

    const initialHealth =
        context.players.zombie.health;

    // Fire a single potato.
    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.projectiles.active.length,
        1
    );

    const initialProjectile =
        context.projectiles.active[0];

    const initialX =
        initialProjectile.x;

    // The potato must not be bouncing yet.
    assert.equal(
        initialProjectile.bounceUntilTick,
        undefined
    );

    // No instantaneous knockback.
    assert.deepEqual(
        context.knockbackEffects,
        {}
    );

    let impactTick = null;

    // Advance until the potato reaches
    // the zombie and begins bouncing.
    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(context);

        assert.equal(
            context.projectiles.active.length,
            1,
            "Potato disappeared before its bounce lifetime expired"
        );

        const projectile =
            context.projectiles.active[0];

        if (projectile.bounceUntilTick !== undefined) {
            impactTick = tick;

            break;
        }

        // Before impact, the potato must
        // continue traveling toward the zombie.
        assert.ok(
            projectile.x > initialX,
            "Potato did not travel forward"
        );

        assert.deepEqual(
            context.knockbackEffects,
            {}
        );
    }

    // The potato must eventually collide.
    assert.notEqual(
        impactTick,
        null,
        "Potato never collided with the zombie"
    );

    const potato =
        context.projectiles.active[0];

    // Verify the 1.5-second bounce lifetime.
    assert.equal(
        potato.bounceUntilTick,
        impactTick + 30
    );

    // Verify that the potato reflected
    // away from the zombie.
    assert.ok(
        Math.cos(potato.angle) < -0.99,
        "Potato did not bounce backward"
    );

    // The zombie receives the full impact.
    assert.equal(
        getKnockbackVelocity(
            context.knockbackEffects,
            context.players.zombie.body
        ).x,
        900
    );

    // Knockback must not cause health damage.
    assert.equal(
        context.players.zombie.health,
        initialHealth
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
        1
    );

    assert.ok(
        Number.isFinite(
            context.projectiles.active[0]
                .bounceUntilTick
        )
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

    assert.equal(impacts.length, 1);

    assert.deepEqual(
        impacts[0].slice(0, 4),
        [42, 1, 0, 120]
    );

    assert.ok(
        Math.abs(impacts[0][4].x - 210) < 1e-8
    );

    assert.ok(
        Math.abs(impacts[0][4].y - 100) < 1e-8
    );

    assert.equal(
        context.projectiles.active.length,
        1
    );

    assert.ok(
        Number.isFinite(
            context.projectiles.active[0]
                .bounceUntilTick
        )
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
test("assigns individual firing intervals to all seven ranged weapons", () => {
    const expected = {
        glock: 3,

        shotgun: 19,

        ak47: 2,

        uzi: 1,

        minigun: 1,

        sniper: 38,

        "potato-gun": 28
    };

    for (
        const [weaponId, ticks]
        of Object.entries(expected)
    ) {
        assert.equal(
            getRangedCooldownTicks(
                weaponId,
                20
            ),

            ticks,

            `Incorrect isolated cooldown for ${weaponId}`
        );
    }
});

// 24
test("prevents rapid clicking from bypassing the sniper firing interval", () => {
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

    const cooldownTicks =
        getRangedCooldownTicks("sniper", 20);

    assert.equal(cooldownTicks, 38);

    assert.equal(
        context.cooldowns[human.body],
        cooldownTicks
    );

    for (
        let tick = 1;
        tick < cooldownTicks;
        tick++
    ) {
        context.tick = tick;

        human.firePress =
            (human.firePress + 1) % 256;

        assert.equal(
            processDevelopmentRangedFire(context),
            0,

            `Sniper fired too early at tick ${tick}`
        );
    }

    context.tick = cooldownTicks;

    // A rejected press must not be queued.
    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    // Accept a fresh mouse press.
    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );
});

// 25
test("prevents rapid clicking from bypassing the potato gun firing interval", () => {
    const context = createPotatoContext();

    const human = context.players.human;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    const cooldownTicks =
        getRangedCooldownTicks(
            "potato-gun",
            20
        );

    assert.equal(cooldownTicks, 28);

    assert.equal(
        context.cooldowns[human.body],
        cooldownTicks
    );

    for (
        let tick = 1;
        tick < cooldownTicks;
        tick++
    ) {
        context.tick = tick;

        human.firePress =
            (human.firePress + 1) % 256;

        assert.equal(
            processDevelopmentRangedFire(context),
            0,

            `Potato gun fired too early at tick ${tick}`
        );
    }

    assert.equal(
        context.projectiles.nextId,
        2
    );

    context.tick = cooldownTicks;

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
            120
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
        600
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

    assert.equal(impacts.length, 1);

    assert.deepEqual(
        impacts[0].slice(0, 4),
        [42, 1, 0, 12]
    );

    assert.ok(
        Math.abs(impacts[0][4].x - 210) < 1e-8
    );

    assert.ok(
        Math.abs(impacts[0][4].y - 100) < 1e-8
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

    // Remove eligible targets and obstacles.
    context.players.zombie.alive = false;

    context.blockers = [];

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.projectiles.active.length,
        1
    );

    const projectile =
        context.projectiles.active[0];

    const initialX =
        projectile.x;

    const initialRemainingRange =
        projectile.remainingRange;

    const distancePerTick =
        projectile.speed /
        context.tickRate;

    // The Glock's historical maximum
    // range is 700 world pixels.
    const muzzleDistance =
        initialX - 100;

    assert.ok(
        Math.abs(
            initialRemainingRange +
            muzzleDistance -
            700
        ) < 1e-8
    );

    const expectedLifetimeTicks =
        Math.ceil(
            initialRemainingRange /
            distancePerTick
        );

    // Verify the first movement tick.
    context.tick = 1;

    processDevelopmentRangedFire(context);

    assert.equal(
        context.projectiles.active[0].x,
        initialX + distancePerTick
    );

    // Verify that the projectile remains
    // active until its range is exhausted.
    for (
        let tick = 2;
        tick < expectedLifetimeTicks;
        tick++
    ) {
        context.tick = tick;

        processDevelopmentRangedFire(context);

        assert.equal(
            context.projectiles.active.length,
            1,

            `Projectile expired early at tick ${tick}`
        );
    }

    // Advance the final travel tick.
    context.tick =
        expectedLifetimeTicks;

    processDevelopmentRangedFire(context);

    assert.equal(
        context.projectiles.active.length,
        0
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );
});
// 32
test("potato projectiles travel at the increased configured speed", () => {
    const context =
        createTravelingWeaponContext(
            "potato-gun"
        );

    // Remove targets and obstacles so
    // we can measure uninterrupted travel.
    context.players.zombie.alive = false;

    context.blockers = [];

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.projectiles.active.length,
        1
    );

    const projectile =
        context.projectiles.active[0];

    assert.equal(
        projectile.speed,
        800
    );

    const initialX = projectile.x;
    const initialY = projectile.y;

    // Advance one simulation tick.
    context.tick = 1;

    processDevelopmentRangedFire(context);

    assert.equal(
        context.projectiles.active.length,
        1
    );

    assert.ok(
        Math.abs(
            context.projectiles.active[0].x -
            initialX -
            40
        ) < 1e-8
    );

    assert.ok(
        Math.abs(
            context.projectiles.active[0].y -
            initialY
        ) < 1e-8
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );
});

// 33
test("prevents rapid clicking from bypassing the shotgun firing delay", () => {
    const context =
        createTravelingWeaponContext(
            "shotgun"
        );

    const human = context.players.human;

    human.fireHeld = false;
    human.firePress = 1;

    const cooldownTicks =
        getRangedCooldownTicks(
            "shotgun",
            20
        );

    assert.equal(cooldownTicks, 19);

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.cooldowns[human.body],
        18.2
    );
    
    assert.equal(
        context.projectiles.nextId,
        6
    );

    for (
        let tick = 1;
        tick < cooldownTicks;
        tick++
    ) {
        context.tick = tick;

        human.firePress =
            (human.firePress + 1) % 256;

        assert.equal(
            processDevelopmentRangedFire(context),
            0
        );
    }

    assert.equal(
        context.projectiles.nextId,
        6
    );

    context.tick = cooldownTicks;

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
        11
    );
});

// 34
test("potato projectiles apply substantially greater debris impulse than automatic weapons", () => {
    function measureDebrisImpulse(weaponId) {
        const context =
            createTravelingWeaponContext(
                weaponId
            );

        const impacts = [];

        context.players.zombie.alive = false;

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
            (
                bodyId,

                directionX,

                directionY,

                impulse,

                impactPoint
            ) => {
                impacts.push({
                    bodyId,

                    directionX,

                    directionY,

                    impulse,

                    impactPoint
                });
            };

        assert.equal(
            processDevelopmentRangedFire(context),
            1
        );

        // No immediate impact at firing time.
        assert.equal(
            impacts.length,
            0
        );

        // Advance the traveling projectile.
        for (let tick = 1; tick <= 10; tick++) {
            context.tick = tick;

            processDevelopmentRangedFire(context);
        }

        // Only one physical impact is allowed.
        assert.equal(
            impacts.length,
            1
        );

        assert.equal(
            impacts[0].bodyId,
            42
        );

        // Verify the actual collision point.
        assert.ok(
            Math.abs(
                impacts[0].impactPoint.x - 210
            ) < 1e-8
        );

        assert.ok(
            Math.abs(
                impacts[0].impactPoint.y - 100
            ) < 1e-8
        );

        // Potatoes remain active after impact.
        // Ordinary bullets disappear.
        assert.equal(
            context.projectiles.active.length,

            weaponId === "potato-gun" ? 1 : 0
        );

        // Verify that the potato has entered
        // its post-impact bouncing phase.
        if (weaponId === "potato-gun") {
            assert.ok(
                Number.isFinite(
                    context.projectiles.active[0]
                        .bounceUntilTick
                )
            );
        }

        return impacts[0].impulse;
    }

    const potatoImpulse =
        measureDebrisImpulse(
            "potato-gun"
        );

    const automaticImpulse =
        measureDebrisImpulse(
            "ak47"
        );

    assert.equal(
        potatoImpulse,
        120
    );

    assert.equal(
        automaticImpulse,
        12
    );

    assert.equal(
        potatoImpulse,
        automaticImpulse * 10
    );
});
// 35
test("off-center impacts from every ranged weapon rotate movable debris", () => {
    const weapons = [
        "glock",
        "shotgun",
        "ak47",
        "uzi",
        "minigun",
        "sniper",
        "potato-gun"
    ];

    function measureRotation(weaponId, crateY) {
        const lab =
            createDebrisShotContext(
                1,
                [],
                crateY
            );

        const context = lab.context;

        context.weaponId = weaponId;

        context.fireMode =
            getRangedWeaponDefinition(
                weaponId
            ).fireMode;

        context.projectiles =
            createRangedProjectileState();

        context.tickRate = 20;

        // Disable random accuracy spread so that
        // this test isolates physical impact geometry.
        context.accuracySpreadEnabled = false;

        context.players.human.fireHeld = false;

        context.players.human.firePress = 1;

        context.players.human.aim = 0;

        // Fire exactly one accepted shot.
        assert.equal(
            processDevelopmentRangedFire(
                context
            ),
            1
        );

        // NEW: Allow traveling projectiles to reach
        // their targets before measuring rotation.
        for (
            let tick = 0;

            tick < 200;

            tick++
        ) {
            const hasTravelingProjectiles =
                context.projectiles.active.some(
                    projectile =>
                        projectile.bounceUntilTick ===
                            undefined
                );

            if (!hasTravelingProjectiles) {
                break;
            }

            context.tick += 1;

            // Advance existing projectiles without
            // accepting another firing request.
            assert.equal(
                processDevelopmentRangedFire(
                    context
                ),
                0,

                `${weaponId}: unexpected additional shot`
            );
        }

        // Ensure every projectile has either impacted,
        // expired, or entered its post-impact bounce.
        assert.equal(
            context.projectiles.active.some(
                projectile =>
                    projectile.bounceUntilTick ===
                        undefined
            ),

            false,

            `${weaponId}: projectile did not finish traveling`
        );

        // Verify that the debris actually received
        // a physical impulse.
        assert.ok(
            lab.crate.getLinearVelocity().x > 0,

            `${weaponId}: projectile did not displace debris`
        );

        return lab.crate.getAngularVelocity();
    }


    for (const weaponId of weapons) {
        const centerRotation =
            measureRotation(
                weaponId,
                100
            );

        const upperRotation =
            measureRotation(
                weaponId,
                120
            );

        const lowerRotation =
            measureRotation(
                weaponId,
                80
            );

        assert.ok(
            Math.abs(centerRotation) < 1e-8,

            `${weaponId}: center hit caused rotation`
        );

        assert.ok(
            Math.abs(upperRotation) > 1e-6,

            `${weaponId}: upper impact did not rotate debris`
        );

        assert.ok(
            Math.abs(lowerRotation) > 1e-6,

            `${weaponId}: lower impact did not rotate debris`
        );

        assert.ok(
            upperRotation * lowerRotation < 0,

            `${weaponId}: opposite impacts must rotate in opposite directions`
        );
    }
});
// 36
test("potatoes knock back other humans without knocking back their shooter", () => {
    const context =
        createTravelingWeaponContext(
            "potato-gun"
        );

    // Replace the second player's zombie
    // character with a human character.
    context.players.zombie =
        createCharacterPlayerState(
            2,
            1,
            "human"
        );

    const target =
        context.players.zombie;

    const initialHealth = target.health;

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        1
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );

    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(
            context
        );
    }

    assert.equal(
        getKnockbackVelocity(
            context.knockbackEffects,
            target.body
        ).x,

        900
    );

    // Verify the human actually receives
    // physical movement from the effect.
    const velocity =
        calculatePlayerVelocityWithKnockback(
            target,

            SCALE,

            context.knockbackEffects,

            true
        );

    assert.ok(
        Math.abs(
            velocity.x - 900 / SCALE
        ) < 1e-8
    );

    assert.deepEqual(
        getKnockbackVelocity(
            context.knockbackEffects,

            context.players.human.body
        ),

        { x: 0, y: 0 }
    );

    assert.equal(
        target.health,

        initialHealth
    );

    assert.equal(
        target.faction,

        "human"
    );
});
// 37
test("potatoes bounce off walls and expire after their post-impact lifetime", () => {
    const context =
        createTravelingWeaponContext(
            "potato-gun"
        );

    context.players.zombie.alive = false;

    context.blockers = [
        {
            x: 220,

            y: 100,

            width: 10,

            height: 100,

            angle: 0
        }
    ];

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        1
    );

    // Advance until the first collision.
    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(
            context
        );

        if (
            context.projectiles.active[0]
                ?.bounceUntilTick !== undefined
        ) {
            break;
        }
    }

    assert.equal(
        context.projectiles.active.length,
        1
    );

    const potato =
        context.projectiles.active[0];

    assert.ok(
        Math.cos(potato.angle) < -0.99,

        "Expected the potato to reflect backward"
    );

    assert.ok(
        potato.x < 215,

        "Potato must remain outside the wall"
    );

    assert.equal(
        potato.bounceUntilTick,

        context.tick + 30
    );

    const expirationTick =
        potato.bounceUntilTick;

    for (
        let tick = context.tick + 1;
        tick < expirationTick;
        tick++
    ) {
        context.tick = tick;

        processDevelopmentRangedFire(
            context
        );

        assert.equal(
            context.projectiles.active.length,
            1
        );

        assert.ok(
            context.projectiles.active[0].x < 215
        );
    }

    context.tick = expirationTick;

    processDevelopmentRangedFire(
        context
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

// 38
test("ordinary ranged bullets continue ignoring friendly humans", () => {
    const context =
        createTravelingWeaponContext(
            "ak47"
        );

    context.players.zombie =
        createCharacterPlayerState(
            2,
            1,
            "human"
        );

    assert.equal(
        processDevelopmentRangedFire(
            context
        ),
        1
    );

    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(
            context
        );
    }

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );

    assert.equal(
        context.projectiles.active.length,
        1
    );
});
// 39
test("every ranged weapon consumes exactly one round per accepted shot", () => {
    const weapons = [
        "glock",
        "shotgun",
        "ak47",
        "uzi",
        "minigun",
        "sniper",
        "potato-gun"
    ];

    for (const weaponId of weapons) {
        const context =
            createAmmunitionWeaponContext(
                weaponId
            );

        const ammunition =
            context.ammunition[
                context.players.human.body
            ];

        const profile =
            getRangedAmmunitionProfile(
                weaponId
            );

        assert.equal(
            processDevelopmentRangedFire(context),
            1
        );

        assert.equal(
            ammunition.loadedAmmo,

            profile.magazineCapacity - 1,

            `Incorrect ammunition consumption for ${weaponId}`
        );

        assert.equal(
            ammunition.reserveAmmo,

            profile.startingReserveAmmo
        );
    }
});
// 40
test("a five-pellet shotgun blast consumes only one shell", () => {
    const context =
        createAmmunitionWeaponContext(
            "shotgun"
        );

    const ammunition =
        context.ammunition[
            context.players.human.body
        ];

    assert.equal(ammunition.loadedAmmo, 8);

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.projectiles.active.length,
        5
    );

    assert.equal(ammunition.loadedAmmo, 7);

    assert.equal(ammunition.reserveAmmo, 28);
});
// 41
test("automatic weapons stop firing when their magazine becomes empty", () => {
    const context =
        createAmmunitionWeaponContext(
            "ak47"
        );

    const human = context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    ammunition.loadedAmmo = 2;

    human.fireHeld = true;

    let totalShots = 0;

    const cooldownTicks =
        getRangedCooldownTicks(
            "ak47",
            20
        );

    for (
        let tick = 0;
        tick <= cooldownTicks * 3;
        tick++
    ) {
        context.tick = tick;

        totalShots +=
            processDevelopmentRangedFire(
                context
            );
    }

    assert.equal(totalShots, 2);

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 90);

    // Two accepted shots generated
    // exactly two projectile IDs.
    assert.equal(
        context.projectiles.nextId,
        3
    );

    // No additional cooldown was
    // created by rejected empty shots.
    assert.equal(
        context.cooldowns[human.body],

        2.8
    );

    assert.equal(
        hasRecentRangedShot(
            context.cooldowns,

            human.body,

            context.tick,

            "ak47",

            20
        ),
        false
    );
});
// 42
test("shots rejected during a firing cooldown do not consume ammunition", () => {
    const context =
        createAmmunitionWeaponContext(
            "shotgun"
        );

    const human = context.players.human;

    const ammunition =
        context.ammunition[human.body];

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 7);

    // Attempt to fire too early.
    context.tick = 1;

    human.firePress += 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assert.equal(ammunition.loadedAmmo, 7);

    // Reach the end of the cooldown.
    context.tick =
        getRangedCooldownTicks(
            "shotgun",
            20
        );

    // The previously rejected mouse press
    // must not be queued.
    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assert.equal(ammunition.loadedAmmo, 7);

    // A new mouse press is accepted.
    human.firePress += 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 6);

    assert.equal(ammunition.reserveAmmo, 28);
});
// 43
test("empty semi-automatic firing attempts are not queued for later", () => {
    const context =
        createAmmunitionWeaponContext(
            "potato-gun"
        );

    const human = context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    ammunition.loadedAmmo = 0;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assert.equal(
        context.projectiles.active.length,
        0
    );

    assert.equal(
        context.cooldowns[human.body],
        undefined
    );

    assert.equal(
        context.consumedPresses[human.body],
        human.firePress
    );

    // Simulate ammunition becoming available.
    // Actual reload mechanics are not yet implemented.
    ammunition.loadedAmmo = 1;

    context.tick = 1;

    // No new press: weapon must not fire.
    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assert.equal(ammunition.loadedAmmo, 1);

    // A fresh press may now fire.
    context.tick = 2;

    human.firePress += 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 34);
});
// 44
test("shots obstructed immediately at the muzzle still consume ammunition", () => {
    const context =
        createAmmunitionWeaponContext(
            "glock"
        );

    const ammunition =
        context.ammunition[
            context.players.human.body
        ];

    context.blockers = [
        {
            x: 140,

            y: 100,

            width: 10,

            height: 100,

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

    assert.equal(ammunition.loadedAmmo, 19);

    assert.equal(ammunition.reserveAmmo, 60);

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );
});
// 45
test("the final potato remains active and applies knockback after the magazine becomes empty", () => {
    const context =
        createAmmunitionWeaponContext(
            "potato-gun"
        );

    const ammunition =
        context.ammunition[
            context.players.human.body
        ];

    ammunition.loadedAmmo = 1;

    // Fire the final loaded potato.
    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(
        context.projectiles.active.length,
        1
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );

    // Continue advancing the projectile.
    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(context);
    }

    assert.equal(
        getKnockbackVelocity(
            context.knockbackEffects,

            context.players.zombie.body
        ).x,

        900
    );

    assert.equal(
        context.projectiles.active.length,
        1
    );

    assert.ok(
        Number.isFinite(
            context.projectiles.active[0]
                .bounceUntilTick
        )
    );

    // Projectile impacts and bouncing
    // must not consume additional ammunition.
    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 34);
});
// 46
test("multiple human players consume their ammunition independently", () => {
    const context =
        createAmmunitionWeaponContext(
            "ak47"
        );

    const first =
        context.players.human;

    // Replace the second test player's
    // zombie character with a human.
    context.players.zombie =
        createCharacterPlayerState(
            2,
            1,
            "human"
        );

    const second =
        context.players.zombie;

    second.fireHeld = false;
    second.firePress = 0;

    synchronizeRangedAmmunition(
        context.ammunition,

        second,

        true,

        "ak47"
    );

    const firstAmmo =
        context.ammunition[first.body];

    const secondAmmo =
        context.ammunition[second.body];

    // Only the first human fires.
    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(firstAmmo.loadedAmmo, 29);

    assert.equal(secondAmmo.loadedAmmo, 30);

    // Only the second human fires.
    context.tick = 1;

    first.fireHeld = false;

    second.firePress = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(firstAmmo.loadedAmmo, 29);

    assert.equal(secondAmmo.loadedAmmo, 29);

    assert.equal(firstAmmo.reserveAmmo, 90);

    assert.equal(secondAmmo.reserveAmmo, 90);
});
// 47
test("missing mismatched invalid or reloading ammunition prevents firing", () => {
    const scenarios = [
        {
            name: "missing ammunition",

            configure(context, bodyId) {
                delete context.ammunition[bodyId];
            }
        },

        {
            name: "mismatched equipped weapon",

            configure(context, bodyId) {
                synchronizeRangedAmmunition(
                    context.ammunition,

                    context.players.human,

                    true,

                    "shotgun"
                );
            }
        },

        {
            name: "active reload",

            configure(context, bodyId) {
                context.ammunition[bodyId]
                    .reloadStartedTick = 0;

                context.ammunition[bodyId]
                    .reloadUntilTick = 30;
            }
        },

        {
            name: "negative ammunition",

            configure(context, bodyId) {
                context.ammunition[bodyId]
                    .loadedAmmo = -1;
            }
        },

        {
            name: "fractional ammunition",

            configure(context, bodyId) {
                context.ammunition[bodyId]
                    .loadedAmmo = 1.5;
            }
        },

        {
            name: "overfilled magazine",

            configure(context, bodyId) {
                context.ammunition[bodyId]
                    .loadedAmmo = 999;
            }
        }
    ];

    for (const scenario of scenarios) {
        const context =
            createAmmunitionWeaponContext(
                "glock"
            );

        const bodyId =
            context.players.human.body;

        scenario.configure(
            context,
            bodyId
        );

        const before =
            JSON.stringify(context.ammunition);

        assert.equal(
            processDevelopmentRangedFire(context),

            0,

            `Weapon fired with ${scenario.name}`
        );

        assert.equal(
            context.projectiles.active.length,
            0
        );

        assert.equal(
            context.cooldowns[bodyId],
            undefined
        );

        assert.equal(
            JSON.stringify(context.ammunition),

            before
        );
    }
});
// 48
test("protected gameplay inactive shooters and missing bodies do not consume ammunition", () => {
    const scenarios = [
        context => {
            context.enabled = false;
        },

        context => {
            context.allowKnockback = false;
        },

        context => {
            context.players.human.alive = false;
        },

        context => {
            const originalWorld = context.world;

            context.world = {
                bodyOf(bodyId) {
                    if (
                        bodyId ===
                        context.players.human.body
                    ) {
                        return undefined;
                    }

                    return originalWorld.bodyOf(
                        bodyId
                    );
                }
            };
        }
    ];

    for (const configure of scenarios) {
        const context =
            createAmmunitionWeaponContext(
                "glock"
            );

        const ammunition =
            context.ammunition[
                context.players.human.body
            ];

        configure(context);

        assert.equal(
            processDevelopmentRangedFire(context),
            0
        );

        assert.equal(ammunition.loadedAmmo, 20);

        assert.equal(ammunition.reserveAmmo, 60);

        assert.equal(
            context.projectiles.active.length,
            0
        );
    }
});
// 49
test("AK-47 and Uzi maintain their configured automatic firing cadence", () => {
    const scenarios = [
        {
            weaponId: "ak47",

            expectedShots: 100,

            expectedFirstTicks:
                [0, 2, 3, 5, 6, 7, 9, 10, 12, 13, 14]
        },

        {
            weaponId: "uzi",

            expectedShots: 140,

            expectedFirstTicks:
                [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
        }
    ];

    for (const scenario of scenarios) {
        const context =
            createTravelingWeaponContext(
                scenario.weaponId
            );

        context.players.zombie.alive = false;

        context.players.human.fireHeld = true;

        const shotTicks = [];

        for (let tick = 0; tick < 140; tick++) {
            context.tick = tick;

            const accepted =
                processDevelopmentRangedFire(
                    context
                );

            assert.ok(accepted <= 1);

            if (accepted === 1) {
                shotTicks.push(tick);
            }
        }

        assert.equal(
            shotTicks.length,

            scenario.expectedShots
        );

        assert.deepEqual(
            shotTicks.slice(0, 11),

            scenario.expectedFirstTicks
        );
    }
});
// 50
test("Minigun fires once per tick until its 100-round magazine is empty", () => {
    const context =
        createAmmunitionWeaponContext(
            "minigun"
        );

    const human =
        context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    human.fireHeld = true;

    let totalShots = 0;

    for (let tick = 0; tick < 120; tick++) {
        context.tick = tick;

        const accepted =
            processDevelopmentRangedFire(
                context
            );

        assert.equal(
            accepted,

            tick < 100 ? 1 : 0
        );

        totalShots += accepted;
    }

    assert.equal(totalShots, 100);

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 300);

    assert.equal(
        context.projectiles.nextId,
        101
    );

    assert.equal(
        context.cooldowns[human.body],
        100
    );
});
// 51
test("interrupted automatic firing resumes without accumulated shots", () => {
    const context =
        createAmmunitionWeaponContext(
            "ak47"
        );

    const human =
        context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    human.fireHeld = true;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 29);

    // Release the firing button.
    human.fireHeld = false;

    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        assert.equal(
            processDevelopmentRangedFire(
                context
            ),
            0
        );
    }

    // Resume automatic fire.
    context.tick = 11;

    human.fireHeld = true;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 28);

    assert.equal(
        context.cooldowns[human.body],
        12.4
    );

    context.tick = 12;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    context.tick = 13;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 27);
});
// 52
test("fractional automatic firing deadlines preserve the correct muzzle flash duration", () => {
    const context =
        createTravelingWeaponContext(
            "ak47"
        );

    const human =
        context.players.human;

    human.fireHeld = true;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    context.tick = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    context.tick = 2;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.cooldowns[human.body],
        2.8
    );

    // The last accepted shot occurred at tick 2.
    for (const tick of [3, 4, 5]) {
        assert.equal(
            hasRecentRangedShot(
                context.cooldowns,
                human.body,
                tick,
                "ak47",
                20
            ),
            true
        );
    }

    for (const tick of [6, 7, 8]) {
        assert.equal(
            hasRecentRangedShot(
                context.cooldowns,
                human.body,
                tick,
                "ak47",
                20
            ),
            false
        );
    }
});
// 53
test("normal Fortress gameplay prevents firing even when ammunition is available", () => {
    const rules =
        getGameplayRules(
            GAME_CONFIG.world.initialMapId,
            false
        );

    assert.equal(
        rules.allowWeaponKnockback,
        false
    );

    const context =
        createAmmunitionWeaponContext(
            "ak47"
        );

    const human =
        context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.allowKnockback =
        rules.allowWeaponKnockback;

    human.fireHeld = true;

    for (let tick = 0; tick < 20; tick++) {
        context.tick = tick;

        assert.equal(
            processDevelopmentRangedFire(
                context
            ),
            0
        );
    }

    assert.equal(ammunition.loadedAmmo, 30);

    assert.equal(ammunition.reserveAmmo, 90);

    assert.equal(
        context.projectiles.active.length,
        0
    );

    assert.deepEqual(
        context.cooldowns,
        {}
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );
});
// 54
test("semi-automatic weapons cannot fire during reloading or queue rejected shots", () => {
    const context =
        createAmmunitionWeaponContext(
            "sniper"
        );

    const human =
        context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    // Fire one round.
    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 14);

    assert.equal(ammunition.reserveAmmo, 40);

    // Begin reloading at tick 1.
    context.tick = 1;

    assert.equal(
        tryStartRangedReload(
            ammunition,
            context.tick,
            20
        ),
        true
    );

    assert.equal(
        ammunition.reloadUntilTick,
        65
    );

    // Firing remains prohibited throughout
    // the complete reload duration.
    for (let tick = 2; tick < 65; tick++) {
        context.tick = tick;

        human.firePress =
            (human.firePress + 1) % 256;

        completeRangedReload(
            ammunition,
            tick
        );

        assert.equal(
            processDevelopmentRangedFire(
                context
            ),
            0
        );

        assert.equal(ammunition.loadedAmmo, 14);

        assert.equal(ammunition.reserveAmmo, 40);
    }

    assert.equal(
        context.projectiles.nextId,
        2
    );

    // Complete the reload.
    context.tick = 65;

    assert.equal(
        completeRangedReload(
            ammunition,
            65
        ),
        1
    );

    assert.equal(ammunition.loadedAmmo, 15);

    assert.equal(ammunition.reserveAmmo, 39);

    // Previously rejected clicks
    // must not be queued.
    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    // A fresh click is accepted.
    context.tick = 66;

    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 14);
});
// 55
test("held automatic fire resumes only after the reload finishes", () => {
    const context =
        createAmmunitionWeaponContext(
            "ak47"
        );

    const human = context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    ammunition.loadedAmmo = 1;

    human.fireHeld = true;

    // Consume the final loaded round.
    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 0);

    context.tick = 1;

    assert.equal(
        tryStartRangedReload(
            ammunition,
            1,
            20
        ),
        true
    );

    assert.equal(
        ammunition.reloadUntilTick,
        57
    );

    for (let tick = 1; tick < 57; tick++) {
        context.tick = tick;

        completeRangedReload(
            ammunition,
            tick
        );

        assert.equal(
            processDevelopmentRangedFire(context),
            0
        );

        assert.equal(ammunition.loadedAmmo, 0);
    }

    context.tick = 57;

    assert.equal(
        completeRangedReload(
            ammunition,
            57
        ),
        30
    );

    assert.equal(ammunition.loadedAmmo, 30);

    assert.equal(ammunition.reserveAmmo, 60);

    // The mouse is still held.
    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 29);

    assert.equal(
        context.projectiles.nextId,
        3
    );
});
// 56
test("a previously fired potato continues traveling and bouncing during reloading", () => {
    const context =
        createAmmunitionWeaponContext(
            "potato-gun"
        );

    const ammunition =
        context.ammunition[
            context.players.human.body
        ];

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 7);

    context.tick = 1;

    assert.equal(
        tryStartRangedReload(
            ammunition,
            1,
            20
        ),
        true
    );

    assert.equal(
        ammunition.reloadUntilTick,
        61
    );

    for (let tick = 1; tick <= 10; tick++) {
        context.tick = tick;

        completeRangedReload(
            ammunition,
            tick
        );

        assert.equal(
            processDevelopmentRangedFire(context),
            0
        );
    }

    assert.equal(
        getKnockbackVelocity(
            context.knockbackEffects,

            context.players.zombie.body
        ).x,

        900
    );

    assert.equal(
        context.projectiles.active.length,
        1
    );

    assert.ok(
        Number.isFinite(
            context.projectiles.active[0]
                .bounceUntilTick
        )
    );

    assert.equal(ammunition.loadedAmmo, 7);

    assert.equal(ammunition.reserveAmmo, 34);

    assert.equal(
        ammunition.reloadUntilTick,
        61
    );
});
// 57
test("automatically starts reloading immediately after the final loaded round", () => {
    const context =
        createAutomaticReloadContext("ak47");

    const human = context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    ammunition.loadedAmmo = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 90);

    assert.equal(ammunition.reloadStartedTick, 0);

    assert.equal(ammunition.reloadUntilTick, 56);

    assert.equal(
        context.projectiles.active.length,
        1
    );
});
// 58
test("automatic weapons resume held firing after an automatic reload completes", () => {
    const context =
        createAutomaticReloadContext("ak47");

    const human = context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    ammunition.loadedAmmo = 1;

    human.fireHeld = true;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.reloadUntilTick, 56);

    for (let tick = 1; tick < 56; tick++) {
        context.tick = tick;

        completeRangedReload(
            ammunition, tick
        );

        assert.equal(
            processDevelopmentRangedFire(context),
            0
        );

        assert.equal(
            ammunition.reloadUntilTick,
            56
        );

        assert.equal(ammunition.loadedAmmo, 0);

        assert.equal(ammunition.reserveAmmo, 90);
    }

    context.tick = 56;

    assert.equal(
        completeRangedReload(
            ammunition, 56
        ),
        30
    );

    assert.equal(ammunition.loadedAmmo, 30);

    assert.equal(ammunition.reserveAmmo, 60);

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 29);

    assert.equal(ammunition.reloadUntilTick, null);

    assert.equal(
        context.projectiles.nextId,
        3
    );
});
// 59
test("semi-automatic weapons do not replay rejected shots after automatic reloading", () => {
    const context =
        createAutomaticReloadContext("shotgun");

    const human = context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    ammunition.loadedAmmo = 1;

    // Fire the final loaded shell.
    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 28);

    // UPDATED: Reload now takes 50 ticks.
    assert.equal(
        ammunition.reloadUntilTick,
        50
    );

    // Attempt to fire throughout the reload.
    for (let tick = 1; tick < 50; tick++) {
        context.tick = tick;

        human.firePress =
            (human.firePress + 1) % 256;

        completeRangedReload(
            ammunition,
            tick
        );

        assert.equal(
            processDevelopmentRangedFire(context),
            0
        );

        assert.equal(ammunition.loadedAmmo, 0);

        assert.equal(ammunition.reserveAmmo, 28);
    }

    // UPDATED: Reload completes at tick 50.
    context.tick = 50;

    assert.equal(
        completeRangedReload(ammunition, 50),
        8
    );

    // UPDATED: Historical ammunition quantities.
    assert.equal(ammunition.loadedAmmo, 8);

    assert.equal(ammunition.reserveAmmo, 20);

    assert.equal(
        ammunition.reloadUntilTick,
        null
    );

    // Previously rejected clicks must not
    // automatically trigger a shot.
    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assert.equal(ammunition.loadedAmmo, 8);

    // UPDATED: Accept a fresh click at tick 51.
    context.tick = 51;

    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    // UPDATED: Eight shells minus one.
    assert.equal(ammunition.loadedAmmo, 7);

    assert.equal(ammunition.reserveAmmo, 20);
});
// 60
test("automatic reloading supports partial reserves and stops when ammunition is exhausted", () => {
    const context =
        createAutomaticReloadContext("glock");

    const human = context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    ammunition.loadedAmmo = 0;
    ammunition.reserveAmmo = 3;

    human.fireHeld = false;
    human.firePress = 0;

    context.tick = 5;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assert.equal(ammunition.reloadStartedTick, 5);

    assert.equal(ammunition.reloadUntilTick, 45);

    context.tick = 45;

    assert.equal(
        completeRangedReload(
            ammunition,
            45
        ),
        3
    );

    assert.equal(ammunition.loadedAmmo, 3);

    assert.equal(ammunition.reserveAmmo, 0);

    for (const tick of [46, 50, 54]) {
        context.tick = tick;

        human.firePress =
            (human.firePress + 1) % 256;

        assert.equal(
            processDevelopmentRangedFire(context),
            1
        );
    }

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 0);

    assert.equal(ammunition.reloadStartedTick, null);

    assert.equal(ammunition.reloadUntilTick, null);

    context.tick = 48;

    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assert.equal(
        context.projectiles.nextId,
        4
    );
});
// 61
test("automatic reloading preserves independent player ammunition", () => {
    const context =
        createAutomaticReloadContext("ak47");

    const first = context.players.human;

    context.players.zombie =
        createCharacterPlayerState(
            2,
            1,
            "human"
        );

    const second = context.players.zombie;

    second.fireHeld = false;
    second.firePress = 0;

    synchronizeRangedAmmunition(
        context.ammunition,
        second,
        true,
        "ak47"
    );

    const firstAmmo =
        context.ammunition[first.body];

    const secondAmmo =
        context.ammunition[second.body];

    firstAmmo.loadedAmmo = 1;

    secondAmmo.loadedAmmo = 17;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(firstAmmo.loadedAmmo, 0);

    assert.equal(firstAmmo.reloadUntilTick, 56);

    assert.equal(secondAmmo.loadedAmmo, 17);

    assert.equal(secondAmmo.reserveAmmo, 90);

    assert.equal(secondAmmo.reloadUntilTick, null);
});
// 62
test("automatic reloading cannot occur during protected gameplay or for inactive players", () => {
    const scenarios = [
        context => {
            context.enabled = false;
        },

        context => {
            context.allowKnockback = false;
        },

        context => {
            context.players.human.alive = false;
        },

        context => {
            context.players.human.faction =
                "zombie";
        }
    ];

    for (const configure of scenarios) {
        const context =
            createAutomaticReloadContext("ak47");

        const ammunition =
            context.ammunition[
                context.players.human.body
            ];

        ammunition.loadedAmmo = 0;

        configure(context);

        assert.equal(
            processDevelopmentRangedFire(context),
            0
        );

        assert.equal(ammunition.loadedAmmo, 0);

        assert.equal(ammunition.reserveAmmo, 90);

        assert.equal(
            ammunition.reloadStartedTick,
            null
        );

        assert.equal(
            ammunition.reloadUntilTick,
            null
        );
    }
});
// 63
test("sniper projectiles expire at their historical 1800-pixel maximum range", () => {
    const context =
        createTravelingWeaponContext(
            "sniper"
        );

    context.players.zombie.alive = false;

    const originX = 100;

    const maximumRange = 1800;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    const projectile =
        context.projectiles.active[0];

    const muzzleDistance =
        projectile.x - originX;

    assert.ok(
        Math.abs(
            projectile.remainingRange +
            muzzleDistance -
            maximumRange
        ) < 1e-8
    );

    const expectedTravelTicks =
        Math.ceil(
            projectile.remainingRange /
            (projectile.speed / 20)
        );

    for (
        let tick = 1;
        tick < expectedTravelTicks;
        tick++
    ) {
        context.tick = tick;

        processDevelopmentRangedFire(context);

        assert.equal(
            context.projectiles.active.length,
            1
        );

        assert.ok(
            context.projectiles.active[0].x <=
            originX + maximumRange
        );
    }

    context.tick = expectedTravelTicks;

    processDevelopmentRangedFire(context);

    assert.equal(
        context.projectiles.active.length,
        0
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );
});
// 64
test("all seven ranged weapons enforce their individual maximum ranges", () => {
    const expected = {
        glock: 700,

        shotgun: 300,

        ak47: 1300,

        uzi: 995,

        minigun: 1300,

        sniper: 1800,

        "potato-gun": 3000
    };

    for (const [weaponId, maximumRange] of
        Object.entries(expected)
    ) {
        const context =
            createTravelingWeaponContext(
                weaponId
            );

        context.players.zombie.alive = false;

        context.players.human.fireHeld = false;

        context.blockers = [];

        assert.equal(
            processDevelopmentRangedFire(context),
            1
        );

        const projectiles =
            context.projectiles.active;

        assert.ok(projectiles.length > 0);

        const expectedTravelTicks = Math.max(
            ...projectiles.map(
                projectile => Math.ceil(
                    projectile.remainingRange /
                    (projectile.speed / 20)
                )
            )
        );

        for (const projectile of projectiles) {
            const muzzleDistance =
                Math.hypot(
                    projectile.x - 100,

                    projectile.y - 100
                );

            assert.ok(
                Math.abs(
                    projectile.remainingRange +
                    muzzleDistance -
                    maximumRange
                ) < 1e-8,

                `Incorrect range for ${weaponId}`
            );
        }

        for (
            let tick = 1;
            tick < expectedTravelTicks;
            tick++
        ) {
            context.tick = tick;

            processDevelopmentRangedFire(
                context
            );

            assert.ok(
                context.projectiles.active.length > 0,

                `${weaponId} expired early`
            );
        }

        context.tick = expectedTravelTicks;

        processDevelopmentRangedFire(context);

        assert.equal(
            context.projectiles.active.length,
            0,

            `${weaponId} exceeded its maximum range`
        );
    }
});
// 65
test("shotgun pellets cannot apply knockback beyond their historical range", () => {
    const context =
        createTravelingWeaponContext(
            "shotgun"
        );

    context.players.zombie.alive = false;

    const impacts = [];

    context.blockers = [
        {
            bodyId: 42,

            x: 450,

            y: 100,

            width: 10,

            height: 300,

            angle: 0
        }
    ];

    context.applyDebrisKnockback =
        (...args) => {
            impacts.push(args);
        };

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        context.projectiles.active.length,
        5
    );

    for (let tick = 1; tick <= 20; tick++) {
        context.tick = tick;

        processDevelopmentRangedFire(context);
    }

    // The debris is outside the shotgun's
    // 300-pixel maximum range.
    assert.equal(impacts.length, 0);

    assert.equal(
        context.projectiles.active.length,
        0
    );

    assert.deepEqual(
        context.knockbackEffects,
        {}
    );
});
// 66
test("all seven ranged weapons conserve ammunition throughout their complete firing and reload lifecycle", () => {
    const weapons = [
        "glock",
        "shotgun",
        "ak47",
        "uzi",
        "minigun",
        "sniper",
        "potato-gun"
    ];

    for (const weaponId of weapons) {
        const context =
            createAutomaticReloadContext(
                weaponId
            );

        const human =
            context.players.human;

        const ammunition =
            context.ammunition[human.body];

        context.players.zombie.alive = false;

        context.blockers = [];

        human.fireHeld =
            context.fireMode === "automatic";

        const startingTotal =
            ammunition.loadedAmmo +
            ammunition.reserveAmmo;

        const expectedReloads =
            Math.ceil(
                ammunition.reserveAmmo /
                ammunition.magazineCapacity
            );

        let totalShots = 0;

        let totalReloads = 0;

        let exhaustedTick = null;

        for (
            let tick = 0;
            tick < 20000;
            tick++
        ) {
            context.tick = tick;

            // Complete reloads before firing,
            // matching the simulation order.
            completeRangedReload(
                ammunition,
                tick
            );

            // Provide fresh clicks for
            // semi-automatic weapons.
            if (
                context.fireMode !== "automatic"
            ) {
                human.firePress =
                    (human.firePress + 1) % 256;
            }

            const wasReloading =
                ammunition.reloadUntilTick !== null;

            const accepted =
                processDevelopmentRangedFire(
                    context
                );

            assert.ok(
                accepted === 0 ||
                accepted === 1
            );

            if (wasReloading) {
                assert.equal(
                    accepted,
                    0,

                    `${weaponId} fired during reload`
                );
            }

            totalShots += accepted;

            // Count newly initiated reloads.
            if (
                ammunition.reloadStartedTick === tick
            ) {
                totalReloads++;

                assert.equal(
                    ammunition.reloadUntilTick,

                    tick +
                        getRangedReloadTicks(
                            weaponId,
                            20
                        )
                );
            }

            // Authoritative ammunition must
            // remain a nonnegative integer.
            assert.ok(
                Number.isSafeInteger(
                    ammunition.loadedAmmo
                )
            );

            assert.ok(
                Number.isSafeInteger(
                    ammunition.reserveAmmo
                )
            );

            assert.ok(
                ammunition.loadedAmmo >= 0
            );

            assert.ok(
                ammunition.loadedAmmo <=
                    ammunition.magazineCapacity
            );

            assert.ok(
                ammunition.reserveAmmo >= 0
            );

            // Every accepted shot consumes
            // exactly one round.
            assert.equal(
                ammunition.loadedAmmo +
                    ammunition.reserveAmmo +
                    totalShots,

                startingTotal,

                `${weaponId} failed ammunition conservation`
            );

            if (
                ammunition.loadedAmmo === 0 &&
                ammunition.reserveAmmo === 0
            ) {
                exhaustedTick = tick;

                break;
            }
        }

        assert.notEqual(
            exhaustedTick,
            null,

            `${weaponId} failed to exhaust its ammunition`
        );

        assert.equal(
            totalShots,
            startingTotal
        );

        assert.equal(
            totalReloads,
            expectedReloads
        );

        assert.equal(
            ammunition.reloadStartedTick,
            null
        );

        assert.equal(
            ammunition.reloadUntilTick,
            null
        );

        // Continue attempting to fire
        // after all ammunition is exhausted.
        for (
            let offset = 1;
            offset <= 100;
            offset++
        ) {
            context.tick =
                exhaustedTick + offset;

            human.firePress =
                (human.firePress + 1) % 256;

            assert.equal(
                processDevelopmentRangedFire(
                    context
                ),
                0
            );

            assert.equal(
                ammunition.loadedAmmo,
                0
            );

            assert.equal(
                ammunition.reserveAmmo,
                0
            );
        }
    }
});
// 67
test("match ammunition replenishment cancels existing reloads and restores starting ammunition", () => {
    const context =
        createAutomaticReloadContext(
            "ak47"
        );

    const human =
        context.players.human;

    const ammunition =
        context.ammunition[human.body];

    context.players.zombie.alive = false;

    ammunition.loadedAmmo = 1;

    ammunition.reserveAmmo = 23;

    // Fire the final loaded round.
    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    assert.equal(
        ammunition.loadedAmmo,
        0
    );

    assert.equal(
        ammunition.reserveAmmo,
        23
    );

    assert.equal(
        ammunition.reloadUntilTick,
        56
    );

    // Simulate the ammunition reset
    // performed at a future match start.
    replenishRangedAmmunitionForMatch(
        ammunition
    );

    assert.equal(
        ammunition.loadedAmmo,
        30
    );

    assert.equal(
        ammunition.reserveAmmo,
        90
    );

    assert.equal(
        ammunition.reloadStartedTick,
        null
    );

    assert.equal(
        ammunition.reloadUntilTick,
        null
    );

    // An old reload deadline must not
    // transfer additional ammunition.
    assert.equal(
        completeRangedReload(
            ammunition,
            56
        ),
        0
    );

    assert.equal(
        ammunition.loadedAmmo,
        30
    );

    assert.equal(
        ammunition.reserveAmmo,
        90
    );
});
// 68
test("identical firing and reload sequences produce deterministic ranged combat state", () => {
    function runSequence() {
        const context =
            createAutomaticReloadContext(
                "ak47"
            );

        const human =
            context.players.human;

        const ammunition =
            context.ammunition[human.body];

        context.players.zombie.alive = false;

        context.blockers = [];

        const snapshots = [];

        for (
            let tick = 0;
            tick < 600;
            tick++
        ) {
            context.tick = tick;

            // Alternate between firing
            // and releasing the mouse.
            human.fireHeld =
                tick % 120 < 90;

            // Include manual reload requests
            // during the firing sequence.
            if (
                tick === 15 ||
                tick === 130 ||
                tick === 260
            ) {
                tryStartRangedReload(
                    ammunition,

                    tick,

                    20
                );
            }

            completeRangedReload(
                ammunition,

                tick
            );

            const acceptedShots =
                processDevelopmentRangedFire(
                    context
                );

            snapshots.push(
                structuredClone({
                    tick,

                    acceptedShots,

                    ammunition,

                    cooldowns:
                        context.cooldowns,

                    consumedPresses:
                        context.consumedPresses,

                    projectiles:
                        context.projectiles,

                    knockbackEffects:
                        context.knockbackEffects
                })
            );
        }

        return snapshots;
    }

    const first = runSequence();

    const second = runSequence();

    assert.deepEqual(
        first,
        second
    );
});
// 69
test("shotgun applies one backward recoil impulse per accepted shell", () => {
    const context =
        createAmmunitionWeaponContext(
            "shotgun"
        );

    context.recoilEnabled = true;

    context.players.zombie.alive = false;

    const human = context.players.human;

    human.aim = 0;

    const ammunition =
        context.ammunition[human.body];

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    const recoil =
        getKnockbackVelocity(
            context.knockbackEffects,
            human.body
        );

    // One recoil impulse, not five.
    assert.equal(recoil.x, -30);

    assert.ok(Math.abs(recoil.y) < 1e-9);

    assert.equal(ammunition.loadedAmmo, 7);

    assert.equal(ammunition.reserveAmmo, 28);

    assert.equal(
        context.projectiles.active.length,
        5
    );

    // Recoil does not change aim.
    assert.equal(human.aim, 0);
});
// 70
test("minigun applies repeated recoil opposite the synchronized aiming direction", () => {
    const context =
        createAmmunitionWeaponContext(
            "minigun"
        );

    context.recoilEnabled = true;

    context.players.zombie.alive = false;

    const human = context.players.human;

    // Aim 90 degrees.
    human.aim = 16384;

    human.fireHeld = true;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    let recoil =
        getKnockbackVelocity(
            context.knockbackEffects,
            human.body
        );

    assert.ok(Math.abs(recoil.x) < 1e-9);

    assert.ok(
        Math.abs(recoil.y + 8) < 1e-9
    );

    // Accept another automatic shot.
    context.tick = 1;

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    recoil =
        getKnockbackVelocity(
            context.knockbackEffects,
            human.body
        );

    // This isolated firing test does not
    // run the simulation's decay function.
    assert.ok(
        Math.abs(recoil.y + 16) < 1e-9
    );

    assert.equal(human.aim, 16384);

    assert.equal(
        context.ammunition[human.body].loadedAmmo,
        98
    );
});
// 71
test("cooldown empty magazine and reload restrictions prevent additional recoil", () => {
    const context =
        createAmmunitionWeaponContext(
            "shotgun"
        );

    context.recoilEnabled = true;

    context.players.zombie.alive = false;

    const human = context.players.human;

    human.aim = 0;

    const ammunition =
        context.ammunition[human.body];

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    function assertUnchangedRecoil() {
        const recoil =
            getKnockbackVelocity(
                context.knockbackEffects,
                human.body
            );

        assert.equal(recoil.x, -30);

        assert.ok(Math.abs(recoil.y) < 1e-9);
    }

    assertUnchangedRecoil();

    // Reject firing during cooldown.
    context.tick = 1;

    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assertUnchangedRecoil();

    // Reject firing with an empty magazine.
    context.tick = 19;

    ammunition.loadedAmmo = 0;

    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assertUnchangedRecoil();

    // Reject firing during reloading.
    context.tick = 20;

    ammunition.loadedAmmo = 3;

    assert.equal(
        tryStartRangedReload(
            ammunition,
            20,
            20
        ),
        true
    );

    human.firePress =
        (human.firePress + 1) % 256;

    assert.equal(
        processDevelopmentRangedFire(context),
        0
    );

    assertUnchangedRecoil();

    assert.equal(ammunition.loadedAmmo, 3);
});
// 72
test("accepted shots obstructed at the muzzle still apply shooter recoil", () => {
    const context =
        createAmmunitionWeaponContext(
            "shotgun"
        );

    context.recoilEnabled = true;

    context.players.zombie.alive = false;

    const human = context.players.human;

    human.aim = 0;

    // Wall immediately in front of shooter.
    context.blockers = [
        {
            x: 140,

            y: 100,

            width: 10,

            height: 200,

            angle: 0
        }
    ];

    assert.equal(
        processDevelopmentRangedFire(context),
        1
    );

    // The obstruction prevents projectiles
    // from traveling beyond the muzzle.
    assert.equal(
        context.projectiles.active.length,
        0
    );

    const recoil =
        getKnockbackVelocity(
            context.knockbackEffects,
            human.body
        );

    assert.equal(recoil.x, -30);

    assert.equal(
        context.ammunition[human.body].loadedAmmo,
        7
    );
});
// 73
test("ranged weapons preserve deterministic aiming and shotgun pellet spread when recoil is enabled", () => {
    const weapons = [
        "glock",
        "shotgun",
        "ak47",
        "uzi",
        "minigun",
        "sniper",
        "potato-gun"
    ];

    for (const weaponId of weapons) {
        const context =
            createAmmunitionWeaponContext(
                weaponId
            );

        context.recoilEnabled = true;

        context.players.zombie.alive = false;

        context.blockers = [];

        const human = context.players.human;

        human.aim = 0;

        assert.equal(
            processDevelopmentRangedFire(context),
            1
        );

        const expectedOffsets =
            weaponId === "shotgun"
                ? [-12, -6, 0, 6, 12]
                : [0];

        const projectiles =
            context.projectiles.active;

        assert.equal(
            projectiles.length,
            expectedOffsets.length
        );

        for (
            let i = 0;
            i < projectiles.length;
            i++
        ) {
            const expectedAngle =
                expectedOffsets[i] *
                Math.PI / 180;

            assert.ok(
                Math.abs(
                    projectiles[i].angle -
                    expectedAngle
                ) < 1e-9
            );
        }

        assert.equal(human.aim, 0);
    }
});
// 74
test("all seven ranged weapons respect their configured accuracy spread", () => {
    const expected = {
        glock: 2,
        shotgun: 2,
        ak47: 3,
        uzi: 5,
        minigun: 4,
        sniper: 0,
        "potato-gun": 0
    };

    for (
        const [weaponId, maximumSpread]
        of Object.entries(expected)
    ) {
        assert.equal(
            getRangedSpreadDegrees(weaponId),
            maximumSpread
        );

        for (
            let tick = 0;
            tick < 100;
            tick++
        ) {
            const offset =
                calculateRangedSpreadOffset(
                    weaponId,

                    tick,

                    tick + 1
                );

            assert.ok(
                Math.abs(offset) <= maximumSpread
            );

            if (maximumSpread === 0) {
                assert.equal(offset, 0);
            } else {
                assert.notEqual(offset, 0);
            }
        }
    }
});
// 75
test("weapon spread varies in both directions and remains deterministic", () => {
    const weapons = [
        "glock",
        "shotgun",
        "ak47",
        "uzi",
        "minigun"
    ];

    function generateOffsets(weaponId) {
        const offsets = [];

        for (
            let tick = 0;
            tick < 100;
            tick++
        ) {
            offsets.push(
                calculateRangedSpreadOffset(
                    weaponId,

                    tick,

                    tick + 1
                )
            );
        }

        return offsets;
    }

    for (const weaponId of weapons) {
        const first =
            generateOffsets(weaponId);

        const second =
            generateOffsets(weaponId);

        // Identical inputs must generate
        // identical projectile deviations.
        assert.deepEqual(first, second);

        // Verify spread in both directions.
        assert.ok(
            first.some(offset => offset > 0)
        );

        assert.ok(
            first.some(offset => offset < 0)
        );

        // Reject a constant spread pattern.
        assert.ok(
            new Set(first).size > 1
        );
    }
});
// 76
test("projectile accuracy preserves ammunition muzzle position and precision weapon trajectories", () => {
    const weapons = [
        "glock",
        "shotgun",
        "ak47",
        "uzi",
        "minigun",
        "sniper",
        "potato-gun"
    ];

    for (const weaponId of weapons) {
        function fireWeapon(spreadEnabled) {
            const context =
                createAmmunitionWeaponContext(
                    weaponId
                );

            context.accuracySpreadEnabled =
                spreadEnabled;

            context.players.zombie.alive =
                false;

            context.blockers = [];

            const human =
                context.players.human;

            human.aim = 0;

            const ammunition =
                context.ammunition[human.body];

            const startingAmmo =
                ammunition.loadedAmmo;

            assert.equal(
                processDevelopmentRangedFire(
                    context
                ),
                1
            );

            assert.equal(
                ammunition.loadedAmmo,
                startingAmmo - 1
            );

            // Accuracy must not change aim.
            assert.equal(human.aim, 0);

            return context.projectiles.active;
        }

        const straight =
            fireWeapon(false);

        const spread =
            fireWeapon(true);

        const repeated =
            fireWeapon(true);

        const expectedCount =
            weaponId === "shotgun" ? 5 : 1;

        assert.equal(
            straight.length,
            expectedCount
        );

        assert.equal(
            spread.length,
            expectedCount
        );

        // Verify deterministic projectile state.
        assert.deepEqual(spread, repeated);

        const maximumSpread =
            getRangedSpreadDegrees(
                weaponId
            );

        for (
            let i = 0;
            i < expectedCount;
            i++
        ) {
            const original = straight[i];

            const modified = spread[i];

            // Preserve physical muzzle position.
            assert.equal(
                modified.x,
                original.x
            );

            assert.equal(
                modified.y,
                original.y
            );

            // Preserve projectile properties.
            assert.equal(
                modified.speed,
                original.speed
            );

            assert.equal(
                modified.remainingRange,
                original.remainingRange
            );

            assert.deepEqual(
                modified.impact,
                original.impact
            );

            const deviation =
                (modified.angle -
                    original.angle) *
                180 / Math.PI;

            assert.ok(
                Math.abs(deviation) <=
                    maximumSpread + 1e-9
            );

            if (
                weaponId === "sniper" ||
                weaponId === "potato-gun"
            ) {
                assert.equal(
                    modified.angle,
                    original.angle
                );

                assert.equal(
                    modified.angle,
                    0
                );
            } else {
                assert.notEqual(
                    modified.angle,

                    original.angle,

                    `${weaponId} projectile ${i + 1} ` +
                    `did not receive its accuracy offset`
                );
            }
        }
    }
});