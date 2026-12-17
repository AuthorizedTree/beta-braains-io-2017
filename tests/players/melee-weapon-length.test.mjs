import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createTestPhysicsWorld,
} from "../../scripts/lib/test-physics-world.mjs";

import {
    COLLISION_BITS,
    getPlayerCollisionFilter,
} from "../../src/physics/collision-filters.ts";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    getCharacterDefinition,
} from "../../src/players/character-registry.ts";

import {
    synchronizeMeleePhysics,
} from "../../src/weapons/held-melee-physics.ts";


const SCALE = 30;

const TICK_RATE = 20;

const EPSILON = 1e-6;

const MELEE_WEAPON_IDS = [
    "stick",
    "drumstick",
    "crowbar",
    "bat",
    "katana",
    "swordfish",
];

const HEIGHT_BONUSES = [
    0,
    5,
    10,
    15,
    20,
    25,
    30,
];

const HUMAN_DEFINITION =
    getCharacterDefinition("human");

const HUMAN_RADIUS =
    HUMAN_DEFINITION.collisionRadius / SCALE;

function createArmedHuman(
    world,
    pl,
    {
        weaponId = "katana",
        heightBonus = 0,
        x = 10,
        y = 10,
        aim = 0,
        equipped = true,
        spawnSlot = 0,
        characterType = "human",
    } = {},
) {
    const body =
        world.createBody({
            type: "dynamic",

            position: pl.Vec2(x, y),

            angle:
                aim * Math.PI * 2 / 65536,

            fixedRotation: true,

            linearDamping: 0,

            bullet: false,
        });

    const player =
        createCharacterPlayerState(
            world.idOf(body),

            spawnSlot,

            characterType,
        );

    player.aim = aim;

    const definition =
        getCharacterDefinition(
            player.faction,
        );

    body.createFixture(
        pl.Circle(
            definition.collisionRadius /
                SCALE,
        ),

        {
            density: definition.density,

            friction: 0.2,

            restitution: 0,

            ...getPlayerCollisionFilter(
                player.faction,
                true,
            ),
        },
    );

    const human = {
        world,
        pl,
        player,
        body,
        weaponId,
        heightBonus,
        equipped,
    };

    synchronizeWeapon(human);

    return human;
}


function synchronizeWeapon(human) {
    synchronizeMeleePhysics(
        human.body,

        human.pl,

        human.player,

        human.equipped,

        human.weaponId,

        human.heightBonus,

        SCALE,

        TICK_RATE,
    );
}


function createScenario(options = {}) {
    const {
        world,
        geometry: pl,
    } = createTestPhysicsWorld();

    const human =
        createArmedHuman(
            world,
            pl,
            options,
        );

    return {
        world,
        pl,
        human,
    };
}

function getWeaponFixtures(human) {
    const fixtures = [];

    for (
        let fixture =
            human.body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        if (
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.MELEE_WEAPON
        ) {
            fixtures.push(fixture);
        }
    }

    return fixtures;
}


function getWeaponFixture(human) {
    const fixtures =
        getWeaponFixtures(human);

    assert.equal(
        fixtures.length,
        1,

        "Expected exactly one melee weapon fixture",
    );

    return fixtures[0];
}


function getPlayerFixture(human) {
    for (
        let fixture =
            human.body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        if (
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.PLAYER
        ) {
            return fixture;
        }
    }

    assert.fail(
        "Player body fixture was not found",
    );
}

function getPolygonVertices(shape) {
    // Standard Planck polygon representation.
    if (Array.isArray(shape.m_vertices)) {
        return shape.m_vertices.slice(
            0,
            shape.m_count ??
                shape.m_vertices.length,
        );
    }

    // Support geometry implementations exposing
    // public vertex accessors.
    if (
        typeof shape.getVertexCount === "function" &&

        typeof shape.getVertex === "function"
    ) {
        return Array.from(
            {
                length:
                    shape.getVertexCount(),
            },

            (_, index) =>
                shape.getVertex(index),
        );
    }

    assert.fail(
        "The physics polygon does not expose its vertices",
    );
}


function getWeaponGeometry(human) {
    const fixture =
        getWeaponFixture(human);

    const shape =
        fixture.getShape();

    assert.equal(
        shape.getType(),
        "polygon",
    );

    const vertices =
        getPolygonVertices(shape);

    assert.equal(
        vertices.length,
        4,

        "Expected rectangular melee geometry",
    );

    const xValues =
        vertices.map(vertex => vertex.x);

    const yValues =
        vertices.map(vertex => vertex.y);

    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);

    const minY = Math.min(...yValues);
    const maxY = Math.max(...yValues);

    return {
        length:
            (maxX - minX) * SCALE,

        thickness:
            (maxY - minY) * SCALE,

        holdingGap:
            (minX - HUMAN_RADIUS) *
                SCALE,

        forwardReach:
            maxX * SCALE,

        minX,
        maxX,
        minY,
        maxY,
    };
}


function assertApproximatelyEqual(
    actual,
    expected,
    message = "",
) {
    assert.ok(
        Math.abs(actual - expected) <
            EPSILON,

        `${message}: expected ${expected}, received ${actual}`,
    );
}

test("all melee weapons have valid base collision geometry", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const { human } =
            createScenario({
                weaponId,
                heightBonus: 0,
            });

        const geometry =
            getWeaponGeometry(human);

        assert.ok(
            geometry.length > 0,
            `${weaponId} has invalid length`,
        );

        assert.ok(
            geometry.thickness > 0,
            `${weaponId} has invalid thickness`,
        );

        assert.ok(
            geometry.forwardReach >
                geometry.length,
        );

        assert.ok(
            Number.isFinite(
                geometry.holdingGap,
            ),
        );

        assert.equal(
            getWeaponFixture(human)
                .isSensor(),

            false,
        );
    }
});

test("individual height bonuses proportionally extend every melee weapon", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const normal =
            createScenario({
                weaponId,
                heightBonus: 0,
            });

        const base =
            getWeaponGeometry(
                normal.human,
            );

        for (const heightBonus of HEIGHT_BONUSES) {
            const modified =
                createScenario({
                    weaponId,
                    heightBonus,
                });

            const geometry =
                getWeaponGeometry(
                    modified.human,
                );

            const expectedLength =
                base.length *
                (1 + heightBonus / 100);

            assertApproximatelyEqual(
                geometry.length,

                expectedLength,

                `${weaponId} at ${heightBonus}%`,
            );
        }
    }
});

test("height bonuses preserve melee weapon collision thickness", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const normal =
            createScenario({
                weaponId,
                heightBonus: 0,
            });

        const extended =
            createScenario({
                weaponId,
                heightBonus: 30,
            });

        const normalGeometry =
            getWeaponGeometry(
                normal.human,
            );

        const extendedGeometry =
            getWeaponGeometry(
                extended.human,
            );

        assertApproximatelyEqual(
            extendedGeometry.thickness,

            normalGeometry.thickness,

            `${weaponId} thickness`,
        );
    }
});

test("height bonuses preserve the melee weapon holding gap", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const normal =
            createScenario({
                weaponId,
                heightBonus: 0,
            });

        const extended =
            createScenario({
                weaponId,
                heightBonus: 30,
            });

        const normalGeometry =
            getWeaponGeometry(
                normal.human,
            );

        const extendedGeometry =
            getWeaponGeometry(
                extended.human,
            );

        assertApproximatelyEqual(
            extendedGeometry.holdingGap,

            normalGeometry.holdingGap,

            `${weaponId} holding gap`,
        );
    }
});

test("additional melee length increases forward collision reach", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const normal =
            createScenario({
                weaponId,
                heightBonus: 0,
            });

        const extended =
            createScenario({
                weaponId,
                heightBonus: 30,
            });

        const base =
            getWeaponGeometry(
                normal.human,
            );

        const modified =
            getWeaponGeometry(
                extended.human,
            );

        const additionalLength =
            modified.length -
            base.length;

        const additionalReach =
            modified.forwardReach -
            base.forwardReach;

        assertApproximatelyEqual(
            additionalReach,

            additionalLength,

            `${weaponId} additional reach`,
        );
    }
});

test("melee height bonuses do not enlarge the player body", () => {
    for (const heightBonus of HEIGHT_BONUSES) {
        const { human } =
            createScenario({
                weaponId: "katana",

                heightBonus,
            });

        const fixture =
            getPlayerFixture(human);

        const shape =
            fixture.getShape();

        assert.equal(
            shape.getType(),
            "circle",
        );

        assertApproximatelyEqual(
            shape.getRadius(),

            HUMAN_RADIUS,

            "Player collision radius",
        );
    }
});

test("changing individual height replaces outdated weapon geometry", () => {
    const { human } =
        createScenario({
            weaponId: "katana",

            heightBonus: 0,
        });

    const originalBodyId =
        human.player.body;

    const original =
        getWeaponGeometry(human);

    human.heightBonus = 30;

    synchronizeWeapon(human);

    const extended =
        getWeaponGeometry(human);

    assertApproximatelyEqual(
        extended.length,

        original.length * 1.3,

        "Extended weapon length",
    );

    assert.equal(
        getWeaponFixtures(human).length,
        1,
    );

    assert.equal(
        human.player.body,

        originalBodyId,
    );

    // Restore the original dimensions.
    human.heightBonus = 0;

    synchronizeWeapon(human);

    const restored =
        getWeaponGeometry(human);

    assertApproximatelyEqual(
        restored.length,

        original.length,

        "Restored weapon length",
    );

    assert.equal(
        getWeaponFixtures(human).length,
        1,
    );
});

test("repeated synchronization preserves individual weapon geometry and collision permissions", () => {
    const { human } =
        createScenario({
            weaponId: "swordfish",

            heightBonus: 30,
        });

    const original =
        getWeaponGeometry(human);

    const originalFixture =
        getWeaponFixture(human);

    const category =
        originalFixture
            .getFilterCategoryBits();

    const mask =
        originalFixture
            .getFilterMaskBits();

    assert.equal(
        category,

        COLLISION_BITS.MELEE_WEAPON,
    );

    assert.equal(
        mask,

        COLLISION_BITS.PLAYER |
        COLLISION_BITS.ZOMBIE |
        COLLISION_BITS.ENVIRONMENT_OBJECT |
        COLLISION_BITS.MELEE_WEAPON,
    );

    for (let tick = 0; tick < 100; tick++) {
        synchronizeWeapon(human);

        human.body.setLinearVelocity(
            human.pl.Vec2(0, 0),
        );

        human.world.step(
            1 / TICK_RATE,
            8,
            3,
        );

        const current =
            getWeaponGeometry(human);

        const fixture =
            getWeaponFixture(human);

        assert.equal(
            getWeaponFixtures(human).length,
            1,
        );

        assertApproximatelyEqual(
            current.length,
            original.length,
        );

        assertApproximatelyEqual(
            current.thickness,
            original.thickness,
        );

        assertApproximatelyEqual(
            current.holdingGap,
            original.holdingGap,
        );

        assert.equal(
            fixture.getFilterCategoryBits(),
            category,
        );

        assert.equal(
            fixture.getFilterMaskBits(),
            mask,
        );

        assert.equal(
            fixture.isSensor(),
            false,
        );
    }
}); 

function createContactTarget(
    scenario,

    targetType,
) {
    const {
        world,
        pl,
    } = scenario;

    if (targetType === "debris") {
        const body =
            world.createBody({
                type: "dynamic",

                position:
                    pl.Vec2(22, 10),

                fixedRotation: true,
            });

        body.createFixture(
            pl.Box(0.4, 0.4),

            {
                density: 1,

                friction: 0.2,

                restitution: 0,

                filterCategoryBits:
                    COLLISION_BITS.ENVIRONMENT_OBJECT,

                filterMaskBits:
                    COLLISION_BITS.PLAYER |
                    COLLISION_BITS.MELEE_WEAPON,
            },
        );

        return {
            body,

            category:
                COLLISION_BITS.ENVIRONMENT_OBJECT,

            character: null,
        };
    }

    const target =
        createArmedHuman(
            world,

            pl,

            {
                x: 22,
                y: 10,

                spawnSlot: 1,

                aim: 32768,

                equipped:
                    targetType === "weapon",

                characterType:
                    targetType === "zombie"
                        ? "green-zombie"
                        : "human",
            },
        );

    const category =
        targetType === "weapon"
            ? COLLISION_BITS.MELEE_WEAPON
            : targetType === "zombie"
                ? COLLISION_BITS.PLAYER |
                    COLLISION_BITS.ZOMBIE
                : COLLISION_BITS.PLAYER;

    return {
        body: target.body,

        category,

        character: target,
    };
}

function hasTargetContact(
    human,
    target,
) {
    for (
        let edge =
            human.body.getContactList();

        edge;

        edge = edge.next
    ) {
        const contact =
            edge.contact;

        if (!contact.isTouching()) {
            continue;
        }

        const fixtureA =
            contact.getFixtureA();

        const fixtureB =
            contact.getFixtureB();

        if (
            fixtureA.isSensor() ||
            fixtureB.isSensor()
        ) {
            continue;
        }

        const forward =
            fixtureA.getBody() === human.body &&

            fixtureB.getBody() === target.body &&

            fixtureA.getFilterCategoryBits() ===
                COLLISION_BITS.MELEE_WEAPON &&

            fixtureB.getFilterCategoryBits() ===
                target.category;

        const reverse =
            fixtureB.getBody() === human.body &&

            fixtureA.getBody() === target.body &&

            fixtureB.getFilterCategoryBits() ===
                COLLISION_BITS.MELEE_WEAPON &&

            fixtureA.getFilterCategoryBits() ===
                target.category;

        if (forward || reverse) {
            return true;
        }
    }

    return false;
}

function measureContactDistance(
    weaponId,

    heightBonus,

    targetType,
) {
    const scenario =
        createScenario({
            weaponId,
            heightBonus,
        });

    const {
        world,
        pl,
        human,
    } = scenario;

    const target =
        createContactTarget(
            scenario,

            targetType,
        );

    for (let tick = 0; tick < 300; tick++) {
        synchronizeWeapon(human);

        if (target.character) {
            synchronizeWeapon(
                target.character,
            );
        }

        human.body.setLinearVelocity(
            pl.Vec2(1, 0),
        );

        target.body.setLinearVelocity(
            pl.Vec2(0, 0),
        );

        world.step(
            1 / TICK_RATE,
            8,
            3,
        );

        if (
            hasTargetContact(
                human,
                target,
            )
        ) {
            const sourcePosition =
                human.body.getPosition();

            const targetPosition =
                target.body.getPosition();

            return Math.hypot(
                targetPosition.x -
                    sourcePosition.x,

                targetPosition.y -
                    sourcePosition.y,
            ) * SCALE;
        }
    }

    assert.fail(
        `${weaponId} with ${heightBonus}% height failed to contact ${targetType}`,
    );
}

for (
    const targetType of [
        "human",
        "zombie",
        "weapon",
        "debris",
    ]
) {
    test(
        `individual height increases physical contact reach against ${targetType}`,

        () => {
            for (
                const weaponId of
                    MELEE_WEAPON_IDS
            ) {
                const normalDistance =
                    measureContactDistance(
                        weaponId,

                        0,

                        targetType,
                    );

                const extendedDistance =
                    measureContactDistance(
                        weaponId,

                        30,

                        targetType,
                    );

                assert.ok(
                    extendedDistance >
                        normalDistance,

                    `${weaponId} against ${targetType}: extended reach ${extendedDistance} must exceed normal reach ${normalDistance}`,
                );
            }
        },
    );
}