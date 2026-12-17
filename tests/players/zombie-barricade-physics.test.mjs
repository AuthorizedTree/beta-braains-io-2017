import {
    collectPlayerContacts,

    collectInfectionContacts,
} from "../../src/players/player-contact.ts";

import {
    GAME_CONFIG,
} from "../../src/config/game-config.ts";

import {
    createSyncTestEnvironment,

    getSyncTestDefinition,
} from "../../src/environment/environment-sync-fixture.ts";

import {
    createEnvironmentBodies,
} from "../../src/physics/object-physics.ts";

import {
    createEnvironmentRenderObjects,
} from "../../src/environment/object-render-state.ts";

import {
    FORTRESS_COLLISIONS,
} from "../../src/world/generated/fortress-collisions.ts";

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

function createRegisteredEnvironment() {
    const {
        world,

        geometry: pl,
    } = createTestPhysicsWorld();

    const environment =
        createSyncTestEnvironment(
            "fortress-v1",

            FORTRESS_COLLISIONS,
        );

    createEnvironmentBodies(
        world,

        pl,

        environment,

        SCALE,

        getSyncTestDefinition,
    );

    const objects =
        createEnvironmentRenderObjects(
            environment,

            world,

            SCALE,
        );

    assert.ok(
        objects.length > 0,

        "No registered environmental objects were created",
    );

    return {
        world,

        pl,

        environment,

        objects,
    };
}

function getEnvironmentBody(
    scenario,

    object,
) {
    const body =
        scenario.world.bodyOf(
            object.bodyId,
        );

    assert.ok(
        body,

        `Missing physics body for ${object.id}`,
    );

    return body;
}


function getEnvironmentFixture(
    body,
) {
    for (
        let fixture =
            body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        if (
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.ENVIRONMENT_OBJECT
        ) {
            return fixture;
        }
    }

    assert.fail(
        "Environmental fixture was not found",
    );
}


function getEnvironmentMeasurements(
    body,
) {
    const fixture =
        getEnvironmentFixture(body);

    return {
        mass:
            body.getMass(),

        density:
            fixture.getDensity(),

        friction:
            fixture.getFriction(),

        restitution:
            fixture.getRestitution(),

        linearDamping:
            body.getLinearDamping(),

        angularDamping:
            body.getAngularDamping(),

        category:
            fixture.getFilterCategoryBits(),

        mask:
            fixture.getFilterMaskBits(),
    };
}

const BARRICADE_OBJECT_COUNT = 3;

const BARRICADE_HEIGHT_BONUS = 30;

const BARRICADE_WEAPON_ID = "katana";

const BARRICADE_PUSH_SPEED = 2;

const BARRICADE_GAP = 0.1;

const BARRICADE_SETTLING_TICKS = 200;

function getDebrisGeometry(body) {
    const fixture =
        getEnvironmentFixture(body);

    const shape =
        fixture.getShape();

    const vertices =
        getPolygonVertices(shape);

    const xValues =
        vertices.map(vertex => vertex.x);

    const yValues =
        vertices.map(vertex => vertex.y);

    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);

    const minY = Math.min(...yValues);
    const maxY = Math.max(...yValues);

    return {
        width: maxX - minX,

        height: maxY - minY,

        centerX: (minX + maxX) / 2,

        centerY: (minY + maxY) / 2,

        boundingRadius:
            Math.max(
                ...vertices.map(vertex =>
                    Math.hypot(
                        vertex.x,
                        vertex.y,
                    ),
                ),
            ),
    };
}

function cloneBarricadeComponent(
    scenario,

    source,

    index,
) {
    const sourceBody =
        source.body;

    const geometry =
        getDebrisGeometry(sourceBody);

    const properties =
        getEnvironmentMeasurements(
            sourceBody,
        );

    const sourcePosition =
        sourceBody.getPosition();

    const body =
        scenario.world.createBody({
            type: "dynamic",

            position:
                scenario.pl.Vec2(
                    sourcePosition.x +
                        20 * (index + 1),

                    sourcePosition.y,
                ),

            angle:
                sourceBody.getAngle(),

            fixedRotation: false,

            linearDamping:
                properties.linearDamping,

            angularDamping:
                properties.angularDamping,
        });

    body.createFixture(
        scenario.pl.Box(
            geometry.width / 2,

            geometry.height / 2,

            scenario.pl.Vec2(
                geometry.centerX,

                geometry.centerY,
            ),

            0,
        ),

        {
            density:
                properties.density,

            friction:
                properties.friction,

            restitution:
                properties.restitution,

            filterCategoryBits:
                properties.category,

            filterMaskBits:
                properties.mask,
        },
    );

    const component = {
        id:
            `barricade-test-${index}`,

        bodyId:
            scenario.world.idOf(body),

        body,

        geometry:
            getDebrisGeometry(body),

        mass:
            body.getMass(),
    };

    assertApproximatelyEqual(
        component.mass,

        sourceBody.getMass(),

        "Cloned barricade component mass",
    );

    return component;
}

function createBarricadeWorld() {
    const scenario =
        createRegisteredEnvironment();

    const objects =
        [...scenario.objects].sort(
            (first, second) =>
                String(first.id).localeCompare(
                    String(second.id),
                ),
        );

    assert.ok(
        objects.length > 0,

        "At least one registered debris object is required",
    );

    const selected =
        objects.slice(
            0,

            BARRICADE_OBJECT_COUNT,
        );

    const selectedIds =
        new Set(
            selected.map(
                object => object.id,
            ),
        );

    // Remove unrelated environmental bodies.
    for (const object of objects) {
        if (
            selectedIds.has(object.id)
        ) {
            continue;
        }

        const body =
            getEnvironmentBody(
                scenario,

                object,
            );

        scenario.world.destroyBody(body);
    }

    // Preserve the existing registered bodies.
    const components =
        selected.map(object => {
            const body =
                getEnvironmentBody(
                    scenario,

                    object,
                );

            return {
                id: object.id,

                bodyId: object.bodyId,

                body,

                geometry:
                    getDebrisGeometry(body),

                mass:
                    body.getMass(),
            };
        });

    // Preserve the original source components.
    const sourceComponents =
        [...components];

    // Create additional test bodies when necessary.
    while (
        components.length <
            BARRICADE_OBJECT_COUNT
    ) {
        const index =
            components.length;

        const source =
            sourceComponents[
                index %
                    sourceComponents.length
            ];

        const component =
            cloneBarricadeComponent(
                scenario,

                source,

                index,
            );

        components.push(component);
    }

    assert.equal(
        components.length,

        BARRICADE_OBJECT_COUNT,
    );

    assert.equal(
        new Set(
            components.map(
                component =>
                    component.bodyId,
            ),
        ).size,

        BARRICADE_OBJECT_COUNT,

        "Barricade bodies must have unique IDs",
    );

    return {
        ...scenario,

        components,

        humans: [],
    };
}

function snapshotBarricadeComponent(
    component,
) {
    const position =
        component.body.getPosition();

    const velocity =
        component.body.getLinearVelocity();

    return {
        id: component.id,

        bodyId: component.bodyId,

        x: position.x,

        y: position.y,

        angle:
            component.body.getAngle(),

        velocityX:
            velocity.x,

        velocityY:
            velocity.y,

        angularVelocity:
            component.body
                .getAngularVelocity(),
    };
}


function snapshotBarricade(
    scenario,
) {
    return scenario.components.map(
        snapshotBarricadeComponent,
    );
}


function getBarricadeDisplacement(
    before,

    after,
) {
    return Math.hypot(
        after.x - before.x,

        after.y - before.y,
    );
}


function getBarricadeComponentSpeed(
    component,
) {
    const velocity =
        component.body.getLinearVelocity();

    return Math.hypot(
        velocity.x,

        velocity.y,
    );
}

function assertBarricadeIntegrity(
    scenario,
) {
    const ids = new Set();

    for (
        const component of
            scenario.components
    ) {
        assert.equal(
            ids.has(component.id),

            false,

            "Duplicate barricade component",
        );

        ids.add(component.id);

        assert.equal(
            scenario.world.bodyOf(
                component.bodyId,
            ),

            component.body,
        );

        assertApproximatelyEqual(
            component.body.getMass(),

            component.mass,

            "Barricade component mass changed",
        );

        const fixture =
            getEnvironmentFixture(
                component.body,
            );

        assert.equal(
            fixture.isSensor(),

            false,
        );

        assert.ok(
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.ENVIRONMENT_OBJECT,
        );

        const snapshot =
            snapshotBarricadeComponent(
                component,
            );

        for (
            const key of [
                "x",
                "y",
                "angle",
                "velocityX",
                "velocityY",
                "angularVelocity",
            ]
        ) {
            assert.ok(
                Number.isFinite(
                    snapshot[key],
                ),

                `Invalid barricade state: ${key}`,
            );
        }
    }
}

function hasWeaponDebrisContact(
    scenario,
) {
    const human =
        scenario.human;

    const debris =
        scenario.debris;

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

        const categoryA =
            fixtureA.getFilterCategoryBits();

        const categoryB =
            fixtureB.getFilterCategoryBits();

        const forward =
            fixtureA.getBody() ===
                human.body &&

            fixtureB.getBody() ===
                debris &&

            (
                categoryA &
                    COLLISION_BITS.MELEE_WEAPON
            ) !== 0 &&

            (
                categoryB &
                    COLLISION_BITS.ENVIRONMENT_OBJECT
            ) !== 0;

        const reverse =
            fixtureB.getBody() ===
                human.body &&

            fixtureA.getBody() ===
                debris &&

            (
                categoryB &
                    COLLISION_BITS.MELEE_WEAPON
            ) !== 0 &&

            (
                categoryA &
                    COLLISION_BITS.ENVIRONMENT_OBJECT
            ) !== 0;

        if (forward || reverse) {
            return true;
        }
    }

    return false;
}

function hasBarricadeContact(
    bodyA,

    bodyB,
) {
    for (
        let edge =
            bodyA.getContactList();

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

        const matches =
            (
                fixtureA.getBody() === bodyA &&

                fixtureB.getBody() === bodyB
            ) ||

            (
                fixtureA.getBody() === bodyB &&

                fixtureB.getBody() === bodyA
            );

        if (matches) {
            return true;
        }
    }

    return false;
}

function advanceBarricadeWorld(
    scenario,

    movements = [],
) {
    for (
        let index = 0;

        index < scenario.humans.length;

        index++
    ) {
        const human =
            scenario.humans[index];

        const movement =
            movements[index] ??
                [0, 0];

        synchronizeWeapon(human);

        human.body.setLinearVelocity(
            scenario.pl.Vec2(
                movement[0],

                movement[1],
            ),
        );
    }

    scenario.world.step(
        1 / TICK_RATE,

        8,

        3,
    );

    assertBarricadeIntegrity(
        scenario,
    );
}


function advanceBarricadeTicks(
    scenario,

    ticks,

    movements = [],
) {
    for (
        let tick = 0;

        tick < ticks;

        tick++
    ) {
        advanceBarricadeWorld(
            scenario,

            movements,
        );
    }
}

function createBarricadeChain() {
    const scenario =
        createBarricadeWorld();

    let leftEdge = 20;

    for (
        const component of
            scenario.components
    ) {
        const halfWidth =
            component.geometry.width / 2;

        component.body.setTransform(
            scenario.pl.Vec2(
                leftEdge + halfWidth,

                20,
            ),

            0,
        );

        leftEdge +=
            component.geometry.width +
            BARRICADE_GAP;
    }

    const first =
        scenario.components[0];

    const firstPosition =
        first.body.getPosition();

    const human =
        createArmedHuman(
            scenario.world,

            scenario.pl,

            {
                weaponId:
                    BARRICADE_WEAPON_ID,

                heightBonus:
                    BARRICADE_HEIGHT_BONUS,

                x:
                    firstPosition.x -
                    first.geometry.width / 2 -
                    7,

                y: 20,

                aim: 0,
            },
        );

    scenario.humans.push(human);

    return scenario;
}

const ZOMBIE_PUSH_SPEED = 2;

const ZOMBIE_APPROACH_TICKS = 240;

const ZOMBIE_PRESSURE_TICKS = 100;

const ZOMBIE_SETTLING_TICKS = 200;

const ZOMBIE_TEST_CHARACTER_TYPES = [
    "red-zombie",

    "green-zombie",

    "purple-zombie",
];

function createBarricadeZombie(
    scenario,

    {
        x,

        y,

        aim = 0,

        spawnSlot = 1,

        characterType = "green-zombie",
    },
) {
    const zombie =
        createArmedHuman(
            scenario.world,

            scenario.pl,

            {
                x,

                y,

                aim,

                spawnSlot,

                characterType,

                equipped: false,

                heightBonus: 0,
            },
        );

    assert.equal(
        zombie.player.faction,

        "zombie",
    );

    assert.equal(
        getWeaponFixtures(zombie).length,

        0,

        "Zombie must not possess a held melee fixture",
    );

    return zombie;
}

function addBarricadeActor(
    scenario,

    actor,

    id,
) {
    assert.ok(
        !scenario.actors.some(
            entry =>
                entry.id === id,
        ),

        `Duplicate actor ID: ${id}`,
    );

    scenario.actors.push({
        id,

        actor,
    });

    return actor;
}


function getBarricadePlayers(
    scenario,
) {
    return Object.fromEntries(
        scenario.actors.map(
            entry => [
                entry.id,

                entry.actor.player,
            ],
        ),
    );
}

function getBarricadeInfectionContacts(
    scenario,
) {
    const players =
        getBarricadePlayers(
            scenario,
        );

    const playerContacts =
        collectPlayerContacts(
            players,

            scenario.world,
        );

    return collectInfectionContacts(
        players,

        playerContacts,

        true,
    );
}

function hasDirectPlayerBodyContact(
    first,

    second,
) {
    for (
        let edge =
            first.body.getContactList();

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

        const firstIsPlayer =
            (
                fixtureA.getFilterCategoryBits() &
                    COLLISION_BITS.PLAYER
            ) !== 0;

        const secondIsPlayer =
            (
                fixtureB.getFilterCategoryBits() &
                    COLLISION_BITS.PLAYER
            ) !== 0;

        if (
            !firstIsPlayer ||

            !secondIsPlayer
        ) {
            continue;
        }

        const matchingBodies =
            (
                fixtureA.getBody() === first.body &&

                fixtureB.getBody() === second.body
            ) ||

            (
                fixtureA.getBody() === second.body &&

                fixtureB.getBody() === first.body
            );

        if (matchingBodies) {
            return true;
        }
    }

    return false;
}

function advanceZombieBarricadeWorld(
    scenario,

    movements = {},
) {
    for (
        const { id, actor } of
            scenario.actors
    ) {
        const movement =
            movements[id] ??
                [0, 0];

        synchronizeWeapon(actor);

        actor.body.setLinearVelocity(
            scenario.pl.Vec2(
                movement[0],

                movement[1],
            ),
        );
    }

    // Advance physics exactly once.
    scenario.world.step(
        1 / TICK_RATE,

        8,

        3,
    );

    assertBarricadeIntegrity(
        scenario,
    );

    for (
        const { actor } of
            scenario.actors
    ) {
        const position =
            actor.body.getPosition();

        const velocity =
            actor.body.getLinearVelocity();

        const values = [
            position.x,

            position.y,

            velocity.x,

            velocity.y,

            actor.body.getAngle(),

            actor.body.getAngularVelocity(),
        ];

        for (const value of values) {
            assert.ok(
                Number.isFinite(value),

                "Invalid actor physics state",
            );
        }

        if (
            actor.player.faction ===
                "zombie"
        ) {
            assert.equal(
                getWeaponFixtures(actor).length,

                0,

                "Zombie acquired an unauthorized melee fixture",
            );
        }
    }
}

function advanceZombieBarricadeTicks(
    scenario,

    ticks,

    movements = {},
) {
    for (
        let tick = 0;

        tick < ticks;

        tick++
    ) {
        advanceZombieBarricadeWorld(
            scenario,

            movements,
        );
    }
}


function advanceUntilZombieCondition(
    scenario,

    condition,

    movements,

    maximumTicks = ZOMBIE_APPROACH_TICKS,
) {
    for (
        let tick = 0;

        tick < maximumTicks;

        tick++
    ) {
        advanceZombieBarricadeWorld(
            scenario,

            movements,
        );

        if (condition(scenario)) {
            return true;
        }
    }

    return false;
}

function createZombieBarrierScenario({
    characterType = "green-zombie",

    defenderEquipped = false,

    defenderDistance = 10,
} = {}) {
    const scenario =
        createBarricadeWorld();

    scenario.actors = [];

    const component =
        scenario.components[0];

    // Retain one registered debris object.
    for (
        const other of
            scenario.components.slice(1)
    ) {
        scenario.world.destroyBody(
            other.body,
        );
    }

    scenario.components = [
        component,
    ];

    component.body.setTransform(
        scenario.pl.Vec2(20, 20),

        0,
    );

    const halfWidth =
        component.geometry.width / 2;

    const zombie =
        createBarricadeZombie(
            scenario,

            {
                x:
                    20 -
                    halfWidth -
                    5,

                y: 20,

                characterType,
            },
        );

    const human =
        createArmedHuman(
            scenario.world,

            scenario.pl,

            {
                x:
                    20 +
                    halfWidth +
                    defenderDistance,

                y: 20,

                aim: 32768,

                equipped:
                    defenderEquipped,

                weaponId: "swordfish",

                heightBonus:
                    defenderEquipped
                        ? 30
                        : 0,
            },
        );

    addBarricadeActor(
        scenario,

        zombie,

        "zombie-1",
    );

    addBarricadeActor(
        scenario,

        human,

        "human-1",
    );

    return {
        ...scenario,

        component,

        zombie,

        human,
    };
}

function approachZombieBarrier(
    scenario,
) {
    return advanceUntilZombieCondition(
        scenario,

        current =>
            hasBarricadeContact(
                current.zombie.body,

                current.component.body,
            ),

        {
            "zombie-1": [
                ZOMBIE_PUSH_SPEED,

                0,
            ],
        },
    );
}

test("all zombie types physically collide with barricade debris", () => {
    for (
        const characterType of
            ZOMBIE_TEST_CHARACTER_TYPES
    ) {
        const scenario =
            createZombieBarrierScenario({
                characterType,
            });

        assert.equal(
            approachZombieBarrier(
                scenario,
            ),

            true,

            `${characterType} did not contact the barricade`,
        );

        assert.equal(
            getWeaponFixtures(
                scenario.zombie,
            ).length,

            0,
        );

        assert.equal(
            hasDirectPlayerBodyContact(
                scenario.zombie,

                scenario.human,
            ),

            false,
        );

        assert.equal(
            getBarricadeInfectionContacts(
                scenario,
            ).length,

            0,
        );
    }
});

test("zombie contact with barricade debris does not transmit infection", () => {
    const scenario =
        createZombieBarrierScenario({
            defenderDistance: 20,
        });

    assert.equal(
        approachZombieBarrier(
            scenario,
        ),

        true,
    );

    for (
        let tick = 0;

        tick < 60;

        tick++
    ) {
        advanceZombieBarricadeWorld(
            scenario,

            {
                "zombie-1": [
                    ZOMBIE_PUSH_SPEED,

                    0,
                ],
            },
        );

        assert.equal(
            hasDirectPlayerBodyContact(
                scenario.zombie,

                scenario.human,
            ),

            false,
        );

        assert.equal(
            getBarricadeInfectionContacts(
                scenario,
            ).length,

            0,

            "Debris incorrectly produced an infection contact",
        );

        assert.equal(
            scenario.human.player.faction,

            "human",
        );
    }
});

test("zombies physically push barricade debris without weapons", () => {
    const scenario =
        createZombieBarrierScenario({
            defenderDistance: 20,
        });

    const initialX =
        scenario.component.body
            .getPosition().x;

    assert.equal(
        approachZombieBarrier(
            scenario,
        ),

        true,
    );

    advanceZombieBarricadeTicks(
        scenario,

        ZOMBIE_PRESSURE_TICKS,

        {
            "zombie-1": [
                ZOMBIE_PUSH_SPEED,

                0,
            ],
        },
    );

    const finalX =
        scenario.component.body
            .getPosition().x;

    assert.ok(
        finalX > initialX + 0.01,

        "Zombie pressure did not displace the debris",
    );

    assert.equal(
        getWeaponFixtures(
            scenario.zombie,
        ).length,

        0,
    );

    assertBarricadeIntegrity(
        scenario,
    );
});

function createZombiePressureChain() {
    const scenario =
        createBarricadeWorld();

    scenario.actors = [];

    let leftEdge = 20;

    for (
        const component of
            scenario.components
    ) {
        const halfWidth =
            component.geometry.width / 2;

        component.body.setTransform(
            scenario.pl.Vec2(
                leftEdge + halfWidth,

                20,
            ),

            0,
        );

        leftEdge +=
            component.geometry.width +
            BARRICADE_GAP;
    }

    const zombieDefinition =
        getCharacterDefinition(
            "zombie",
        );

    const zombieRadius =
        zombieDefinition.collisionRadius /
        SCALE;

    const spacing =
        zombieRadius * 2 + 0.2;

    const zombies = [];

    for (
        let index = 0;

        index < 3;

        index++
    ) {
        const zombie =
            createBarricadeZombie(
                scenario,

                {
                    x:
                        15 -
                        index * spacing,

                    y: 20,

                    spawnSlot: index,

                    characterType:
                        ZOMBIE_TEST_CHARACTER_TYPES[
                            index
                        ],
                },
            );

        addBarricadeActor(
            scenario,

            zombie,

            `zombie-${index + 1}`,
        );

        zombies.push(zombie);
    }

    return {
        ...scenario,

        zombies,
    };
}

test("multiple zombies transfer pressure through barricade components", () => {
    const scenario =
        createZombiePressureChain();

    const initial =
        snapshotBarricade(scenario);

    const [
        first,

        second,

        third,
    ] = scenario.components;

    let zombieContactObserved = false;

    let firstSecondContact = false;

    let secondThirdContact = false;

    let zombieChainContact = false;

    for (
        let tick = 0;

        tick < 300;

        tick++
    ) {
        advanceZombieBarricadeWorld(
            scenario,

            {
                "zombie-1": [1.5, 0],

                "zombie-2": [2, 0],

                "zombie-3": [2, 0],
            },
        );

        zombieContactObserved =
            zombieContactObserved ||
            hasBarricadeContact(
                scenario.zombies[0].body,

                first.body,
            );

        zombieChainContact =
            zombieChainContact ||
            hasBarricadeContact(
                scenario.zombies[0].body,

                scenario.zombies[1].body,
            );

        firstSecondContact =
            firstSecondContact ||
            hasBarricadeContact(
                first.body,

                second.body,
            );

        secondThirdContact =
            secondThirdContact ||
            hasBarricadeContact(
                second.body,

                third.body,
            );
    }

    assert.equal(
        zombieContactObserved,

        true,
    );

    assert.equal(
        zombieChainContact,

        true,
    );

    assert.equal(
        firstSecondContact,

        true,
    );

    assert.equal(
        secondThirdContact,

        true,
    );

    const final =
        snapshotBarricade(scenario);

    for (
        let index = 0;

        index < final.length;

        index++
    ) {
        assert.ok(
            final[index].x >
                initial[index].x + 0.01,

            `Barricade component ${index} did not move`,
        );
    }
});

function createReinforcedBarricade() {
    const scenario =
        createZombieBarrierScenario({
            defenderEquipped: true,

            defenderDistance: 7,
        });

    const zombiePosition =
        scenario.zombie.body
            .getPosition();

    const humanPosition =
        scenario.human.body
            .getPosition();

    const debrisPosition =
        scenario.component.body
            .getPosition();

    return {
        ...scenario,

        initialZombieX:
            zombiePosition.x,

        initialHumanX:
            humanPosition.x,

        initialDebrisX:
            debrisPosition.x,
    };
}

test("humans reinforce barricades through melee contact against zombie pressure", () => {
    const scenario =
        createReinforcedBarricade();

    let simultaneousContactObserved =
        false;

    let weaponContactObserved =
        false;

    for (
        let tick = 0;

        tick < 240;

        tick++
    ) {
        advanceZombieBarricadeWorld(
            scenario,

            {
                "zombie-1": [2, 0],

                "human-1": [-2, 0],
            },
        );

        const zombieContact =
            hasBarricadeContact(
                scenario.zombie.body,

                scenario.component.body,
            );

        const humanWeaponContact =
            hasWeaponDebrisContact({
                human: scenario.human,

                debris:
                    scenario.component.body,
            });

        weaponContactObserved =
            weaponContactObserved ||
            humanWeaponContact;

        if (
            zombieContact &&

            humanWeaponContact
        ) {
            simultaneousContactObserved =
                true;

            assert.equal(
                hasDirectPlayerBodyContact(
                    scenario.zombie,

                    scenario.human,
                ),

                false,
            );

            assert.equal(
                getBarricadeInfectionContacts(
                    scenario,
                ).length,

                0,
            );

            break;
        }
    }

    assert.equal(
        weaponContactObserved,

        true,

        "The defending weapon never contacted the debris",
    );

    assert.equal(
        simultaneousContactObserved,

        true,

        "Opposing barricade pressure was not established",
    );

    assertBarricadeIntegrity(
        scenario,
    );
});

function measureZombiePressure(
    reinforced,
) {
    const scenario =
        createReinforcedBarricade();

    let opposingContactObserved =
        false;

    let maximumDisplacement = 0;

    for (
        let tick = 0;

        tick < 240;

        tick++
    ) {
        advanceZombieBarricadeWorld(
            scenario,

            {
                "zombie-1": [2, 0],

                "human-1":
                    reinforced
                        ? [-2, 0]
                        : [0, 0],
            },
        );

        const position =
            scenario.component.body
                .getPosition();

        maximumDisplacement =
            Math.max(
                maximumDisplacement,

                position.x -
                    scenario.initialDebrisX,
            );

        const zombieContact =
            hasBarricadeContact(
                scenario.zombie.body,

                scenario.component.body,
            );

        const weaponContact =
            hasWeaponDebrisContact({
                human: scenario.human,

                debris:
                    scenario.component.body,
            });

        opposingContactObserved =
            opposingContactObserved ||
            (
                zombieContact &&
                weaponContact
            );
    }

    return {
        maximumDisplacement:
            maximumDisplacement * SCALE,

        opposingContactObserved,

        finalDebrisX:
            scenario.component.body
                .getPosition().x * SCALE,
    };
}

test("barricade reinforcement produces measurable opposing pressure", () => {
    const passive =
        measureZombiePressure(false);

    const reinforced =
        measureZombiePressure(true);

    assert.equal(
        reinforced.opposingContactObserved,

        true,
    );

    for (
        const result of [
            passive,

            reinforced,
        ]
    ) {
        assert.ok(
            Number.isFinite(
                result.maximumDisplacement,
            ),
        );

        assert.ok(
            Number.isFinite(
                result.finalDebrisX,
            ),
        );
    }

    console.table([
        {
            condition:
                "Passive defender",

            ...passive,
        },

        {
            condition:
                "Active reinforcement",

            ...reinforced,
        },
    ]);
});

test("weapon-only zombie contact does not produce an infection contact", () => {
    const scenario =
        createZombieBarrierScenario({
            defenderEquipped: true,
        });

    // Remove debris for this isolated
    // weapon-contact regression scenario.
    scenario.world.destroyBody(
        scenario.component.body,
    );

    scenario.components = [];

    scenario.zombie.body.setTransform(
        scenario.pl.Vec2(10, 20),

        0,
    );

    scenario.human.body.setTransform(
        scenario.pl.Vec2(20, 20),

        Math.PI,
    );

    scenario.human.player.aim =
        32768;

    synchronizeWeapon(
        scenario.human,
    );

    let weaponContactObserved =
        false;

    for (
        let tick = 0;

        tick < 240;

        tick++
    ) {
        advanceZombieBarricadeWorld(
            scenario,

            {
                "zombie-1": [2, 0],
            },
        );

        for (
            let edge =
                scenario.human.body
                    .getContactList();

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
                fixtureA.getBody() ===
                    scenario.human.body &&

                fixtureB.getBody() ===
                    scenario.zombie.body &&

                fixtureA.getFilterCategoryBits() ===
                    COLLISION_BITS.MELEE_WEAPON &&

                (
                    fixtureB.getFilterCategoryBits() &
                        COLLISION_BITS.ZOMBIE
                ) !== 0;

            const reverse =
                fixtureB.getBody() ===
                    scenario.human.body &&

                fixtureA.getBody() ===
                    scenario.zombie.body &&

                fixtureB.getFilterCategoryBits() ===
                    COLLISION_BITS.MELEE_WEAPON &&

                (
                    fixtureA.getFilterCategoryBits() &
                        COLLISION_BITS.ZOMBIE
                ) !== 0;

            if (
                forward ||

                reverse
            ) {
                weaponContactObserved =
                    true;

                break;
            }
        }

        if (weaponContactObserved) {
            break;
        }
    }

    assert.equal(
        weaponContactObserved,

        true,

        "No weapon-only zombie contact occurred",
    );

    assert.equal(
        hasDirectPlayerBodyContact(
            scenario.human,

            scenario.zombie,
        ),

        false,
    );

    assert.equal(
        getBarricadeInfectionContacts(
            scenario,
        ).length,

        0,
    );
});

function createBarricadeOpening(
    gapMultiplier = 1.5,
) {
    const scenario =
        createBarricadeWorld();

    scenario.actors = [];

    const [
        upper,

        lower,

        unused,
    ] = scenario.components;

    scenario.world.destroyBody(
        unused.body,
    );

    scenario.components = [
        upper,

        lower,
    ];

    const zombieDefinition =
        getCharacterDefinition(
            "zombie",
        );

    const zombieRadius =
        zombieDefinition.collisionRadius /
        SCALE;

    const zombieDiameter =
        zombieRadius * 2;

    const gap =
        zombieDiameter *
        gapMultiplier;

    upper.body.setTransform(
        scenario.pl.Vec2(
            20,

            20 -
                gap / 2 -
                upper.geometry.height / 2,
        ),

        0,
    );

    lower.body.setTransform(
        scenario.pl.Vec2(
            20,

            20 +
                gap / 2 +
                lower.geometry.height / 2,
        ),

        0,
    );

    const zombie =
        createBarricadeZombie(
            scenario,

            {
                x: 10,

                y: 20,
            },
        );

    const human =
        createArmedHuman(
            scenario.world,

            scenario.pl,

            {
                x: 30,

                y: 20,

                equipped: false,
            },
        );

    addBarricadeActor(
        scenario,

        zombie,

        "zombie-1",
    );

    addBarricadeActor(
        scenario,

        human,

        "human-1",
    );

    return {
        ...scenario,

        zombie,

        human,

        gap,

        zombieRadius,

        zombieDiameter,

        barrierX: 20,
    };
}

test("zombies pass through barricade openings wider than their collision body", () => {
    const scenario =
        createBarricadeOpening(
            1.5,
        );

    assert.ok(
        scenario.gap >
            scenario.zombieDiameter,
    );

    const crossed =
        advanceUntilZombieCondition(
            scenario,

            current =>
                current.zombie.body
                    .getPosition().x >
                        current.barrierX +
                        current.zombieRadius +
                        2,

            {
                "zombie-1": [2, 0],
            },

            300,
        );

    assert.equal(
        crossed,

        true,

        "Zombie failed to traverse an unobstructed barricade opening",
    );
});

test("openings narrower than zombie diameter cause physical obstruction", () => {
    const scenario =
        createBarricadeOpening(
            0.5,
        );

    assert.ok(
        scenario.gap <
            scenario.zombieDiameter,
    );

    const contacted =
        advanceUntilZombieCondition(
            scenario,

            current =>
                current.components.some(
                    component =>
                        hasBarricadeContact(
                            current.zombie.body,

                            component.body,
                        ),
                ),

            {
                "zombie-1": [2, 0],
            },

            300,
        );

    assert.equal(
        contacted,

        true,

        "Zombie passed toward a narrow opening without physical obstruction",
    );

    assert.ok(
        scenario.zombie.body
            .getPosition().x <
                scenario.barrierX,
    );

    assert.equal(
        getBarricadeInfectionContacts(
            scenario,
        ).length,

        0,
    );
});

test("direct human-zombie contact after crossing a barricade opening permits infection", () => {
    const scenario =
        createBarricadeOpening(
            1.5,
        );

    const reachedHuman =
        advanceUntilZombieCondition(
            scenario,

            current =>
                hasDirectPlayerBodyContact(
                    current.zombie,

                    current.human,
                ),

            {
                "zombie-1": [2, 0],
            },

            400,
        );

    assert.equal(
        reachedHuman,

        true,

        "Zombie failed to reach the human after crossing the opening",
    );

    const infectionContacts =
        getBarricadeInfectionContacts(
            scenario,
        );

    assert.ok(
        infectionContacts.length > 0,

        "Direct human-zombie contact did not produce an eligible infection contact",
    );
});

test("barricade components settle after zombies retreat", () => {
    const scenario =
        createZombieBarrierScenario();

    assert.equal(
        approachZombieBarrier(
            scenario,
        ),

        true,
    );

    advanceZombieBarricadeTicks(
        scenario,

        60,

        {
            "zombie-1": [2, 0],
        },
    );

    const movingSpeed =
        getBarricadeComponentSpeed(
            scenario.component,
        );

    assert.ok(
        movingSpeed > 0.01,
    );

    // Zombie retreats.
    advanceZombieBarricadeTicks(
        scenario,

        40,

        {
            "zombie-1": [-2, 0],
        },
    );

    assert.equal(
        hasBarricadeContact(
            scenario.zombie.body,

            scenario.component.body,
        ),

        false,
    );

    advanceZombieBarricadeTicks(
        scenario,

        ZOMBIE_SETTLING_TICKS,
    );

    const settledSpeed =
        getBarricadeComponentSpeed(
            scenario.component,
        );

    assert.ok(
        settledSpeed < movingSpeed,

        "Barricade debris failed to decelerate after pressure was released",
    );

    assertBarricadeIntegrity(
        scenario,
    );
});

test("zombie barricade interactions reproduce deterministic physics results", () => {
    const first =
        createZombiePressureChain();

    const second =
        createZombiePressureChain();

    let contactObserved = false;

    for (
        let tick = 0;

        tick < 400;

        tick++
    ) {
        const speed =
            tick < 250
                ? 2
                : tick < 300
                    ? -2
                    : 0;

        const movements = {
            "zombie-1": [
                speed * 0.75,

                0,
            ],

            "zombie-2": [
                speed,

                0,
            ],

            "zombie-3": [
                speed,

                0,
            ],
        };

        advanceZombieBarricadeWorld(
            first,

            movements,
        );

        advanceZombieBarricadeWorld(
            second,

            movements,
        );

        const firstDebris =
            snapshotBarricade(first);

        const secondDebris =
            snapshotBarricade(second);

        for (
            let index = 0;

            index < firstDebris.length;

            index++
        ) {
            for (
                const key of [
                    "x",

                    "y",

                    "angle",

                    "velocityX",

                    "velocityY",

                    "angularVelocity",
                ]
            ) {
                assertApproximatelyEqual(
                    firstDebris[index][key],

                    secondDebris[index][key],

                    `Tick ${tick}, debris ${index}, ${key}`,
                );
            }
        }

        for (
            let index = 0;

            index < first.zombies.length;

            index++
        ) {
            const bodyA =
                first.zombies[index].body;

            const bodyB =
                second.zombies[index].body;

            const positionA =
                bodyA.getPosition();

            const positionB =
                bodyB.getPosition();

            const velocityA =
                bodyA.getLinearVelocity();

            const velocityB =
                bodyB.getLinearVelocity();

            assertApproximatelyEqual(
                positionA.x,

                positionB.x,
            );

            assertApproximatelyEqual(
                positionA.y,

                positionB.y,
            );

            assertApproximatelyEqual(
                velocityA.x,

                velocityB.x,
            );

            assertApproximatelyEqual(
                velocityA.y,

                velocityB.y,
            );

            assertApproximatelyEqual(
                bodyA.getAngle(),

                bodyB.getAngle(),
            );

            assertApproximatelyEqual(
                bodyA.getAngularVelocity(),

                bodyB.getAngularVelocity(),
            );
        }

        const contactA =
            hasBarricadeContact(
                first.zombies[0].body,

                first.components[0].body,
            );

        const contactB =
            hasBarricadeContact(
                second.zombies[0].body,

                second.components[0].body,
            );

        assert.equal(
            contactA,

            contactB,
        );

        contactObserved =
            contactObserved ||
            contactA;
    }

    assert.equal(
        contactObserved,

        true,

        "Deterministic replay did not exercise barricade contact",
    );
});