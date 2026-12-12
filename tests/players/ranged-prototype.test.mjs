import test from "node:test";
import assert from "node:assert/strict";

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

        tick: 0,

        scale: SCALE,

        enabled: true,

        allowKnockback: true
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

    const hit = traceRangedShot(
        ORIGIN,
        0,
        500,
        [createTarget("zombie", 200)],
        blockers
    );

    assert.equal(hit.kind, "blocked");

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