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
function createTestWall(
    scenario,

    {
        x,

        y,

        width,

        height,
    },
) {
    const wall =
        scenario.world.createBody({
            type: "static",

            position:
                scenario.pl.Vec2(x, y),
        });

    wall.createFixture(
        scenario.pl.Box(
            width / 2,

            height / 2,
        ),

        {
            friction: 0,

            restitution: 0,

            filterCategoryBits:
                COLLISION_BITS.WALL,

            filterMaskBits:
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.ENVIRONMENT_OBJECT,
        },
    );

    return wall;
}

function createWallPressureScenario({
    weaponId = "katana",

    heightBonus = 30,

    equipped = true,

    includeDebris = true,
} = {}) {
    const scenario =
        createBarricadeWorld();

    const component =
        scenario.components[0];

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

    const wallLeft = 30;

    const wall =
        createTestWall(
            scenario,

            {
                x: wallLeft + 0.25,

                y: 20,

                width: 0.5,

                height: 40,
            },
        );

    if (includeDebris) {
        component.body.setTransform(
            scenario.pl.Vec2(
                wallLeft -
                component.geometry.width / 2 -
                1,

                20,
            ),

            0,
        );
    } else {
        scenario.world.destroyBody(
            component.body,
        );

        scenario.components = [];
    }

    const human =
        createArmedHuman(
            scenario.world,

            scenario.pl,

            {
                x:
                    wallLeft -
                    component.geometry.width -
                    10,

                y: 20,

                weaponId,

                heightBonus,

                equipped,

                aim: 0,
            },
        );

    return {
        ...scenario,

        human,

        component:
            includeDebris
                ? component
                : null,

        wall,

        wallLeft,
    };
}

function advanceWallPressure(
    scenario,

    movementX = 0,

    movementY = 0,

    aim = scenario.human.player.aim,
) {
    scenario.human.player.aim =
        ((aim % 65536) + 65536) %
            65536;

    synchronizeWeapon(
        scenario.human,
    );

    scenario.human.body.setLinearVelocity(
        scenario.pl.Vec2(
            movementX,

            movementY,
        ),
    );

    scenario.world.step(
        1 / TICK_RATE,

        8,

        3,
    );

    assertBarricadeIntegrity(
        scenario,
    );
}

function getComponentWorldVertices(
    component,
) {
    const fixture =
        getEnvironmentFixture(
            component.body,
        );

    const shape =
        fixture.getShape();

    const vertices =
        getPolygonVertices(shape);

    const position =
        component.body.getPosition();

    const angle =
        component.body.getAngle();

    const cosine =
        Math.cos(angle);

    const sine =
        Math.sin(angle);

    return vertices.map(vertex => ({
        x:
            position.x +
            vertex.x * cosine -
            vertex.y * sine,

        y:
            position.y +
            vertex.x * sine +
            vertex.y * cosine,
    }));
}

function getComponentBounds(
    component,
) {
    const vertices =
        getComponentWorldVertices(
            component,
        );

    return {
        minX:
            Math.min(
                ...vertices.map(
                    vertex => vertex.x,
                ),
            ),

        maxX:
            Math.max(
                ...vertices.map(
                    vertex => vertex.x,
                ),
            ),

        minY:
            Math.min(
                ...vertices.map(
                    vertex => vertex.y,
                ),
            ),

        maxY:
            Math.max(
                ...vertices.map(
                    vertex => vertex.y,
                ),
            ),
    };
}

test("humans holding any melee weapon remain blocked by static walls", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const scenario =
            createWallPressureScenario({
                weaponId,

                heightBonus: 30,

                includeDebris: false,
            });

        let wallContact = false;

        for (
            let tick = 0;

            tick < 300;

            tick++
        ) {
            advanceWallPressure(
                scenario,

                2,

                0,
            );

            wallContact =
                wallContact ||
                hasBarricadeContact(
                    scenario.human.body,

                    scenario.wall,
                );

            const position =
                scenario.human.body
                    .getPosition();

            assert.ok(
                position.x +
                    HUMAN_RADIUS <=
                        scenario.wallLeft + 0.1,

                `${weaponId} allowed the player through the wall`,
            );
        }

        assert.equal(
            wallContact,

            true,
        );

        assert.equal(
            getWeaponFixtures(
                scenario.human,
            ).length,

            1,
        );
    }
});

test("held melee weapons preserve the current wall passthrough policy", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const scenario =
            createWallPressureScenario({
                weaponId,

                heightBonus: 30,

                includeDebris: false,
            });

        const fixture =
            getWeaponFixtures(
                scenario.human,
            )[0];

        assert.equal(
            fixture.getFilterMaskBits() &
                COLLISION_BITS.WALL,

            0,
        );

        assert.equal(
            fixture.isSensor(),

            false,
        );
    }
});

test("all six melee weapons keep registered debris behind static walls", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const scenario =
            createWallPressureScenario({
                weaponId,

                heightBonus: 30,
            });

        let weaponContact = false;

        let wallContact = false;

        for (
            let tick = 0;

            tick < 400;

            tick++
        ) {
            advanceWallPressure(
                scenario,

                2,

                0,
            );

            weaponContact =
                weaponContact ||
                hasWeaponDebrisContact({
                    human: scenario.human,

                    debris:
                        scenario.component.body,
                });

            wallContact =
                wallContact ||
                hasBarricadeContact(
                    scenario.component.body,

                    scenario.wall,
                );

            const bounds =
                getComponentBounds(
                    scenario.component,
                );

            assert.ok(
                bounds.maxX <=
                    scenario.wallLeft + 0.1,

                `${weaponId} pushed debris through the wall`,
            );
        }

        assert.equal(
            weaponContact,

            true,
        );

        assert.equal(
            wallContact,

            true,
        );
    }
});

test("rotated debris remains inside static wall corners", () => {
    const scenario =
        createWallPressureScenario({
            weaponId: "swordfish",

            heightBonus: 30,
        });

    const bottomWallTop =
        20 +
        scenario.component.geometry
            .boundingRadius +
        2;

    const bottomWall =
        createTestWall(
            scenario,

            {
                x: 15,

                y:
                    bottomWallTop + 0.25,

                width: 30,

                height: 0.5,
            },
        );

    const position =
        scenario.component.body
            .getPosition();

    scenario.component.body.setTransform(
        scenario.pl.Vec2(
            scenario.wallLeft -
                scenario.component.geometry
                    .boundingRadius -
                1,

            position.y,
        ),

        Math.PI / 8,
    );

    let weaponContact = false;

    let sideContact = false;

    let bottomContact = false;

    // Establish forward pressure first.
    for (
        let tick = 0;

        tick < 240;

        tick++
    ) {
        advanceWallPressure(
            scenario,

            2,

            0,
        );

        weaponContact =
            weaponContact ||
            hasWeaponDebrisContact({
                human: scenario.human,

                debris:
                    scenario.component.body,
            });

        sideContact =
            sideContact ||
            hasBarricadeContact(
                scenario.component.body,

                scenario.wall,
            );
    }

    // Measure the debris after the first
    // phase of horizontal pushing.
    const debrisPosition =
        scenario.component.body.getPosition();

    const debrisBounds =
        getComponentBounds(
            scenario.component,
        );

    const weaponGeometry =
        getWeaponGeometry(
            scenario.human,
        );

    // Convert weapon reach from world pixels
    // into physics units.
    const weaponReach =
        weaponGeometry.forwardReach / SCALE;

    // Keep the human's body clear of
    // the right-hand static wall.
    const workerX =
        Math.min(
            debrisPosition.x,

            scenario.wallLeft -
                HUMAN_RADIUS -
                0.2,
        );

    const workerY =
        debrisBounds.minY -
        weaponReach -
        1;

    // Verify that the downward weapon path
    // intersects the debris's horizontal bounds.
    assert.ok(
        workerX > debrisBounds.minX &&

        workerX < debrisBounds.maxX,

        "Unable to establish a clear downward pushing path",
    );

    // Reposition only the test worker.
    // Preserve the debris position and rotation.
    scenario.human.body.setTransform(
        scenario.pl.Vec2(
            workerX,

            workerY,
        ),

        Math.PI / 2,
    );

    scenario.human.player.aim =
        16384;

    scenario.human.body.setLinearVelocity(
        scenario.pl.Vec2(0, 0),
    );

    scenario.human.body.setAngularVelocity(
        0,
    );

    synchronizeWeapon(
        scenario.human,
    );

    let downwardWeaponContact = false;

    // Apply controlled downward pressure.
    for (
        let tick = 0;

        tick < 240;

        tick++
    ) {
        advanceWallPressure(
            scenario,

            0,

            2,

            16384,
        );

        downwardWeaponContact =
            downwardWeaponContact ||
            hasWeaponDebrisContact({
                human: scenario.human,

                debris:
                    scenario.component.body,
            });

        bottomContact =
            bottomContact ||
            hasBarricadeContact(
                scenario.component.body,

                bottomWall,
            );

        const bounds =
            getComponentBounds(
                scenario.component,
            );

        assert.ok(
            bounds.maxX <=
                scenario.wallLeft + 0.1,

            `Debris crossed the right wall at tick ${tick}`,
        );

        assert.ok(
            bounds.maxY <=
                bottomWallTop + 0.1,

            `Debris crossed the bottom wall at tick ${tick}`,
        );
    }

    assert.equal(
        downwardWeaponContact,

        true,

        "The weapon failed to establish downward debris contact",
    );

    assert.equal(
        weaponContact,

        true,
    );

    assert.equal(
        sideContact,

        true,
    );

    assert.equal(
        bottomContact,

        true,

        "The scenario did not establish corner contact",
    );
});

test("humans can disengage after pressing debris against walls", () => {
    const scenario =
        createWallPressureScenario({
            weaponId: "katana",

            heightBonus: 30,
        });

    for (
        let tick = 0;

        tick < 300;

        tick++
    ) {
        advanceWallPressure(
            scenario,

            2,

            0,
        );
    }

    assert.equal(
        hasBarricadeContact(
            scenario.component.body,

            scenario.wall,
        ),

        true,
    );

    const initialX =
        scenario.human.body
            .getPosition().x;

    for (
        let tick = 0;

        tick < 60;

        tick++
    ) {
        advanceWallPressure(
            scenario,

            -2,

            0,
        );
    }

    assert.ok(
        scenario.human.body
            .getPosition().x <
                initialX - 1,
    );

    assert.equal(
        hasBarricadeContact(
            scenario.human.body,

            scenario.component.body,
        ),

        false,
    );

    assert.equal(
        getWeaponFixtures(
            scenario.human,
        ).length,

        1,
    );
});

test("red green and purple zombies remain blocked by static walls", () => {
    for (
        const characterType of [
            "red-zombie",

            "green-zombie",

            "purple-zombie",
        ]
    ) {
        const scenario =
            createBarricadeWorld();

        for (
            const component of
                scenario.components
        ) {
            scenario.world.destroyBody(
                component.body,
            );
        }

        scenario.components = [];

        const wallLeft = 20;

        const wall =
            createTestWall(
                scenario,

                {
                    x: 20.25,

                    y: 20,

                    width: 0.5,

                    height: 40,
                },
            );

        const zombie =
            createBarricadeZombie(
                scenario,

                {
                    x: 10,

                    y: 20,

                    characterType,
                },
            );

        const zombieRadius =
            getCharacterDefinition(
                "zombie",
            ).collisionRadius / SCALE;

        let wallContact = false;

        for (
            let tick = 0;

            tick < 240;

            tick++
        ) {
            zombie.body.setLinearVelocity(
                scenario.pl.Vec2(2, 0),
            );

            scenario.world.step(
                1 / TICK_RATE,

                8,

                3,
            );

            wallContact =
                wallContact ||
                hasBarricadeContact(
                    zombie.body,

                    wall,
                );

            assert.ok(
                zombie.body
                    .getPosition().x +
                        zombieRadius <=
                            wallLeft + 0.1,
            );
        }

        assert.equal(
            wallContact,

            true,
        );

        assert.equal(
            getWeaponFixtures(
                zombie,
            ).length,

            0,
        );
    }
});

test("wall and debris collisions reproduce deterministic results", () => {
    const options = {
        weaponId: "crowbar",

        heightBonus: 30,
    };

    const first =
        createWallPressureScenario(
            options,
        );

    const second =
        createWallPressureScenario(
            options,
        );

    let wallContactObserved = false;

    for (
        let tick = 0;

        tick < 400;

        tick++
    ) {
        const movementX =
            tick < 300
                ? 2
                : -2;

        advanceWallPressure(
            first,

            movementX,

            0,
        );

        advanceWallPressure(
            second,

            movementX,

            0,
        );

        const stateA =
            snapshotBarricade(first)[0];

        const stateB =
            snapshotBarricade(second)[0];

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
                stateA[key],

                stateB[key],

                `Tick ${tick}: ${key}`,
            );
        }

        const contactA =
            hasBarricadeContact(
                first.component.body,

                first.wall,
            );

        const contactB =
            hasBarricadeContact(
                second.component.body,

                second.wall,
            );

        assert.equal(
            contactA,

            contactB,
        );

        wallContactObserved =
            wallContactObserved ||
            contactA;
    }

    assert.equal(
        wallContactObserved,

        true,
    );
});
