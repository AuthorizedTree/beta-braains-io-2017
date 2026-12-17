
import test from "node:test";
import assert from "node:assert/strict";

import {
    MELEE_WEAPON_IDS,
    MELEE_WEAPON_DEFINITIONS,
    getMeleeWeaponDefinition,
    calculateMeleeLength
} from "../../src/weapons/melee-definitions.ts";

import {
    MELEE_PUSH_CONFIG,
    rectanglesOverlap,
    createHeldMeleePoses,
    collectMeleeDebrisPushes,
    calculateMeleePushVelocity
} from "../../src/weapons/held-melee.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

const SCALE = 30;

const CROWBAR_DEFINITION =
    getMeleeWeaponDefinition("crowbar");

const CROWBAR_LENGTH =
    CROWBAR_DEFINITION.length;

const CROWBAR_THICKNESS =
    CROWBAR_DEFINITION.width;

const PLAYER_RADIUS = 20;

const HOLD_GAP =
    MELEE_PUSH_CONFIG.holdGap;

const HOLD_DISTANCE =
    PLAYER_RADIUS +
    HOLD_GAP +
    CROWBAR_LENGTH / 2;

const SETTINGS = {
    enabled: true,

    weaponId: "crowbar",

    heightBonus: 0,

    scale: SCALE,

    worldWidth: 900,

    worldHeight: 600,

    walls: []
};

function createHuman(bodyId = 1) {
    const player =
        createCharacterPlayerState(
            bodyId,
            0,
            "human"
        );

    player.move = [1, 0];

    player.aim = 0;

    return player;
}

function createMockWorld(
    x = 100,
    y = 100
) {
    return {
        bodyOf() {
            return {
                getPosition() {
                    return {
                        x: x / SCALE,
                        y: y / SCALE
                    };
                }
            };
        }
    };
}

function createPose(
    overrides = {},
    player = createHuman(),
    world = createMockWorld()
) {
    return createHeldMeleePoses(
        { human: player },

        world,

        {
            ...SETTINGS,
            ...overrides
        }
    )[0];
}

function createDebris(overrides = {}) {
    return {
        id: "debris-1",

        bodyId: 10,

        definitionId: "two-houses-129",

        mapId: "two-houses",

        gid: 129,

        x: 150,
        y: 100,

        width: 40,
        height: 40,

        collisionWidth: 40,
        collisionHeight: 40,

        rotationCos: 1,

        rotationSin: 0,

        ...overrides
    };
}

function approximatelyEqual(
    actual,
    expected,
    tolerance = 0.000001
) {
    assert.ok(
        Math.abs(actual - expected) <= tolerance,

        `Expected ${actual} to be close to ${expected}`
    );
}

// 1
test("registers all six immutable melee weapon definitions", () => {
    assert.deepEqual(
        MELEE_WEAPON_IDS,
        [
            "stick",
            "drumstick",
            "crowbar",
            "bat",
            "katana",
            "swordfish"
        ]
    );

    assert.ok(
        Object.isFrozen(MELEE_WEAPON_DEFINITIONS)
    );

    for (const id of MELEE_WEAPON_IDS) {
        const definition =
            getMeleeWeaponDefinition(id);

        assert.equal(definition.id, id);

        assert.equal(
            definition.category,
            "melee"
        );

        assert.ok(definition.length > 0);

        assert.ok(definition.width > 0);

        assert.ok(definition.pushingSpeed > 0);

        assert.ok(
            Object.isFrozen(definition)
        );
    }
});

// 2
test("rejects unsupported melee weapon identifiers", () => {
    for (const id of [
        "uzi",
        "shotgun",
        "unknown",
        "__proto__",
        "constructor",
        null
    ]) {
        assert.throws(
            () => getMeleeWeaponDefinition(id),

            /Invalid melee weapon ID/
        );
    }
});

// 3
test("calculates percentage-based melee height bonuses", () => {
    assert.equal(
        calculateMeleeLength(64, 0),
        64
    );

    assert.equal(
        calculateMeleeLength(64, 25),
        80
    );

    assert.equal(
        calculateMeleeLength(64, 50),
        96
    );

    assert.equal(
        calculateMeleeLength(64, 100),
        128
    );
});

// 4
test("rejects invalid melee dimensions and bonuses", () => {
    for (const values of [
        [0, 0],
        [-64, 0],
        [64, -1],
        [NaN, 10],
        [64, Infinity]
    ]) {
        assert.throws(
            () => calculateMeleeLength(...values),

            /Invalid melee weapon dimensions/
        );
    }
});

// 5
test("holds weapons parallel to all four cardinal aiming directions", () => {
    const expectedHoldDistance =
        Math.max(
            0,
            PLAYER_RADIUS - 6
        ) +
        CROWBAR_LENGTH / 2;

    const directions = [
        {
            aim: 0,
            x: 100 + expectedHoldDistance,
            y: 100
        },
        {
            aim: 16384,
            x: 100,
            y: 100 + expectedHoldDistance
        },
        {
            aim: 32768,
            x: 100 - expectedHoldDistance,
            y: 100
        },
        {
            aim: 49152,
            x: 100,
            y: 100 - expectedHoldDistance
        }
    ];


    for (const direction of directions) {
        const player = createHuman();

        player.aim = direction.aim;

        const pose =
            createPose({}, player);

        approximatelyEqual(
            pose.x,
            direction.x
        );

        approximatelyEqual(
            pose.y,
            direction.y
        );

        approximatelyEqual(
            pose.width,
            CROWBAR_LENGTH
        );

        approximatelyEqual(
            pose.height,
            CROWBAR_THICKNESS
        );

        assert.equal(
            pose.blocked,
            false
        );
    }
});

// 6
test("increases forward reach while preserving weapon thickness and holding gap", () => {
    const normal =
        createPose();

    const modified =
        createPose({
            heightBonus: 50
        });

    const extendedLength =
        CROWBAR_LENGTH * 1.5;

    approximatelyEqual(
        normal.width,
        CROWBAR_LENGTH
    );

    approximatelyEqual(
        modified.width,
        extendedLength
    );

    approximatelyEqual(
        normal.height,
        CROWBAR_THICKNESS
    );

    approximatelyEqual(
        modified.height,
        CROWBAR_THICKNESS
    );

    // Both weapons must retain the same
    // rear attachment position regardless
    // of their effective weapon length.
    approximatelyEqual(
        normal.x - normal.width / 2,
        modified.x - modified.width / 2
    );

    const expectedRearPosition =
        100 +
        Math.max(
            0,
            PLAYER_RADIUS - 6
        );

    approximatelyEqual(
        normal.x - normal.width / 2,
        expectedRearPosition
    );

    approximatelyEqual(
        modified.x - modified.width / 2,
        expectedRearPosition
    );

    approximatelyEqual(
        normal.y,
        modified.y
    );

    // Calculate the tips of both weapons.
    const normalTip =
        normal.x + normal.width / 2;

    const extendedTip =
        modified.x + modified.width / 2;

    // Place debris between the normal
    // and extended weapon tips.
    const distantDebris = createDebris({
        x: (normalTip + extendedTip) / 2,

        y: 100,

        collisionWidth:
            CROWBAR_LENGTH * 0.2,

        collisionHeight: 20
    });

    // The ordinary weapon cannot reach.
    assert.equal(
        collectMeleeDebrisPushes(
            [normal],
            [distantDebris]
        ).length,
        0
    );

    // The extended weapon can reach.
    assert.equal(
        collectMeleeDebrisPushes(
            [modified],
            [distantDebris]
        ).length,
        1
    );
});

// 7
test("equips only active humans when the development fixture is enabled", () => {
    const human = createHuman(1);

    const zombie =
        createCharacterPlayerState(
            2,
            1,
            "red-zombie"
        );

    const inactive = createHuman(3);

    inactive.alive = false;

    const players = {
        human,
        zombie,
        inactive
    };

    const world =
        createMockWorld();

    const poses =
        createHeldMeleePoses(
            players,
            world,
            SETTINGS
        );

    assert.equal(poses.length, 1);

    assert.equal(
        poses[0].ownerId,
        "human"
    );

    assert.deepEqual(
        createHeldMeleePoses(
            players,
            world,
            {
                ...SETTINGS,
                enabled: false
            }
        ),
        []
    );

    // Simulate infection.
    human.faction = "zombie";

    human.characterType = "green-zombie";

    assert.deepEqual(
        createHeldMeleePoses(
            players,
            world,
            SETTINGS
        ),
        []
    );
});

// 8
test("prevents weapon-assisted pushing through static walls", () => {
    const pose =
        createPose({
            walls: [
                {
                    x: 120,

                    y: 60,

                    width: 4,

                    height: 80
                }
            ]
        });

    assert.equal(
        pose.blocked,
        true
    );

    assert.deepEqual(
        collectMeleeDebrisPushes(
            [pose],

            [createDebris()]
        ),
        []
    );
});

// 9
test("blocks held weapons extending outside map boundaries", () => {
    const player = createHuman();

    player.aim = 0;

    const pose =
        createPose(
            {},
            player,
            createMockWorld(880, 100)
        );

    assert.equal(
        pose.blocked,
        true
    );
});

// 10
test("supports rotated weapon and debris rectangles", () => {
    const first = {
        x: 100,
        y: 100,

        width: 10,
        height: 64,

        angle: Math.PI / 4
    };

    const second = {
        x: 115,
        y: 115,

        width: 40,
        height: 40,

        angle: Math.PI / 6
    };

    assert.equal(
        rectanglesOverlap(
            first,
            second
        ),
        true
    );

    assert.equal(
        rectanglesOverlap(
            first,

            {
                ...second,
                x: 250
            }
        ),
        false
    );
});

// 11
test("requires forward movement for weapon-assisted debris pushing", () => {
    const player = createHuman();

    for (const movement of [
        [0, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
    ]) {
        player.move = movement;

        const pose =
            createPose({}, player);

        assert.equal(
            pose.pushingSpeed,
            0
        );

        assert.deepEqual(
            collectMeleeDebrisPushes(
                [pose],

                [createDebris()]
            ),
            []
        );
    }

    player.move = [1, 0];

    const pose =
        createPose({}, player);

    assert.equal(
        pose.pushingSpeed,
        150
    );

    assert.equal(
        collectMeleeDebrisPushes(
            [pose],
            [createDebris()]
        ).length,
        1
    );
});

// 12
test("collects debris interactions in deterministic owner and body order", () => {
    const first =
        createPose();

    const second = {
        ...first,
        ownerId: "another-human"
    };

    const objects = [
        createDebris({
            bodyId: 20
        }),

        createDebris({
            bodyId: 10
        })
    ];

    const pushes =
        collectMeleeDebrisPushes(
            [first, second],
            objects
        );

    const reversed =
        collectMeleeDebrisPushes(
            [second, first],

            [...objects].reverse()
        );

    assert.deepEqual(
        pushes,
        reversed
    );

    assert.deepEqual(
        pushes.map(push => [
            push.ownerId,
            push.bodyId
        ]),
        [
            ["another-human", 10],
            ["another-human", 20],
            ["human", 10],
            ["human", 20]
        ]
    );
});

// 13
test("bounds additional pushing velocity without removing perpendicular movement", () => {
    const push = {
        ownerId: "human",

        bodyId: 10,

        directionX: 1,
        directionY: 0,

        speed: 150
    };

    const initial = {
        x: 0,

        y: 2
    };

    const first =
        calculateMeleePushVelocity(
            initial,
            push,
            SCALE
        );

    approximatelyEqual(
        first.x * SCALE,

        MELEE_PUSH_CONFIG.maximumVelocityChange
    );

    assert.equal(
        first.y,
        initial.y
    );

    let current = first;

    for (let i = 0; i < 10; i++) {
        current =
            calculateMeleePushVelocity(
                current,
                push,
                SCALE
            );
    }

    approximatelyEqual(
        current.x * SCALE,
        150
    );

    // Do not reduce existing faster motion.
    assert.deepEqual(
        calculateMeleePushVelocity(
            { x: 10, y: 2 },
            push,
            SCALE
        ),
        { x: 10, y: 2 }
    );

    assert.deepEqual(
        initial,
        { x: 0, y: 2 }
    );
});

// 14
test("physically pushes debris without modifying the human player state", () => {
    const { world, geometry } =
        createTestPhysicsWorld();

    const humanBody =
        world.createBody({
            type: "dynamic",

            position:
                geometry.Vec2(
                    100 / SCALE,
                    100 / SCALE
                ),

            fixedRotation: true
        });

    humanBody.createFixture(
        geometry.Circle(20 / SCALE),
        {
            density: 2
        }
    );

    const player =
        createHuman(
            world.idOf(humanBody)
        );

    const before =
        structuredClone(player);

    const debris =
        world.createBody({
            type: "dynamic",

            position:
                geometry.Vec2(
                    150 / SCALE,
                    100 / SCALE
                ),

            linearDamping: 6
        });

    debris.createFixture(
        geometry.Box(
            20 / SCALE,
            20 / SCALE
        ),
        {
            density: 1,

            friction: 0.3
        }
    );

    const bodyId =
        world.idOf(debris);

    const initialX =
        debris.getPosition().x;

    const poses =
        createHeldMeleePoses(
            { human: player },

            world,

            SETTINGS
        );

    const pushes =
        collectMeleeDebrisPushes(
            poses,

            [
                createDebris({
                    bodyId
                })
            ]
        );

    assert.equal(pushes.length, 1);

    const velocity =
        calculateMeleePushVelocity(
            debris.getLinearVelocity(),

            pushes[0],

            SCALE
        );

    debris.setLinearVelocity(
        geometry.Vec2(
            velocity.x,
            velocity.y
        )
    );

    world.step(
        1 / 20,
        8,
        3
    );

    assert.ok(
        debris.getPosition().x >
        initialX
    );

    assert.deepEqual(
        player,
        before
    );
});
// 15
test("keeps the stick shorter than the drumstick", () => {
    const stick =
        getMeleeWeaponDefinition("stick");

    const drumstick =
        getMeleeWeaponDefinition("drumstick");

    assert.ok(
        stick.length < drumstick.length,

        "The stick must be shorter than the drumstick"
    );
});