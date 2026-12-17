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

test("melee pushing transfers physical momentum through three barricade components", () => {
    const scenario =
        createBarricadeChain();

    const initial =
        snapshotBarricade(scenario);

    const [
        first,

        second,

        third,
    ] = scenario.components;

    let weaponContact = false;

    let firstSecondContact = false;

    let secondThirdContact = false;

    for (
        let tick = 0;

        tick < 200;

        tick++
    ) {
        advanceBarricadeWorld(
            scenario,

            [
                [BARRICADE_PUSH_SPEED, 0],
            ],
        );

        weaponContact =
            weaponContact ||
            hasWeaponDebrisContact({
                human: scenario.humans[0],

                debris: first.body,
            });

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
        weaponContact,

        true,

        "The weapon never contacted the first object",
    );

    assert.equal(
        firstSecondContact,

        true,

        "Momentum never reached the second object",
    );

    assert.equal(
        secondThirdContact,

        true,

        "Momentum never reached the third object",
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

            `Component ${index} was not pushed forward`,
        );
    }
});

function createBarricadeConstruction() {
    const scenario =
        createBarricadeWorld();

    const targetX = 30;

    let topEdge = 20;

    for (
        let index = 0;

        index < scenario.components.length;

        index++
    ) {
        const component =
            scenario.components[index];

        const halfHeight =
            component.geometry.height / 2;

        component.body.setTransform(
            scenario.pl.Vec2(
                targetX -
                    2 -
                    index * 0.75,

                topEdge + halfHeight,
            ),

            0,
        );

        topEdge +=
            component.geometry.height +
            Math.min(
                BARRICADE_GAP,

                HUMAN_RADIUS / 4,
            );
    }

    return {
        ...scenario,

        targetX,
    };
}

function addBarricadeWorker(
    scenario,

    component,

    {
        weaponId = BARRICADE_WEAPON_ID,

        heightBonus =
            BARRICADE_HEIGHT_BONUS,

        direction = 1,

        spawnSlot = 0,
    } = {},
) {
    const position =
        component.body.getPosition();

    const human =
        createArmedHuman(
            scenario.world,

            scenario.pl,

            {
                weaponId,

                heightBonus,

                spawnSlot,

                x:
                    position.x -
                    direction *
                    (
                        component.geometry.width / 2 +
                        7
                    ),

                y: position.y,

                aim:
                    direction === 1
                        ? 0
                        : 32768,
            },
        );

    scenario.humans.push(human);

    return human;
}

function pushBarricadeComponent(
    scenario,

    component,

    targetX,
) {
    assert.equal(
        scenario.humans.length,

        0,

        "Expected an isolated construction worker",
    );

    const initialX =
        component.body.getPosition().x;

    const direction =
        targetX >= initialX
            ? 1
            : -1;

    const worker =
        addBarricadeWorker(
            scenario,

            component,

            {
                direction,
            },
        );

    let contactObserved = false;

    let targetReached = false;

    for (
        let tick = 0;

        tick < 600;

        tick++
    ) {
        const remaining =
            Math.abs(
                targetX -
                component.body.getPosition().x,
            );

        const speed =
            remaining > 1
                ? BARRICADE_PUSH_SPEED
                : 0.5;

        advanceBarricadeWorld(
            scenario,

            [
                [direction * speed, 0],
            ],
        );

        contactObserved =
            contactObserved ||
            hasWeaponDebrisContact({
                human: worker,

                debris: component.body,
            });

        const position =
            component.body.getPosition();

        if (
            direction *
                (position.x - targetX) >= 0
        ) {
            targetReached = true;

            break;
        }
    }

    assert.equal(
        contactObserved,

        true,

        `No weapon contact with ${component.id}`,
    );

    assert.equal(
        targetReached,

        true,

        `Component ${component.id} did not reach its target`,
    );

    // Release the object by retreating.
    advanceBarricadeTicks(
        scenario,

        40,

        [
            [-direction * 2, 0],
        ],
    );

    // End this isolated worker's participation.
    scenario.world.destroyBody(
        worker.body,
    );

    scenario.humans =
        scenario.humans.filter(
            human => human !== worker,
        );

    // Allow physical momentum to dissipate.
    advanceBarricadeTicks(
        scenario,

        BARRICADE_SETTLING_TICKS,
    );
}

function constructBarricade() {
    const scenario =
        createBarricadeConstruction();

    for (
        const component of
            scenario.components
    ) {
        pushBarricadeComponent(
            scenario,

            component,

            scenario.targetX,
        );
    }

    return scenario;
}

function getComponentWorldVertices(
    component,
) {
    const fixture =
        getEnvironmentFixture(
            component.body,
        );

    const vertices =
        getPolygonVertices(
            fixture.getShape(),
        );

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


function getComponentCrossSection(
    component,

    x,
) {
    const vertices =
        getComponentWorldVertices(
            component,
        );

    const intersections = [];

    for (
        let index = 0;

        index < vertices.length;

        index++
    ) {
        const first =
            vertices[index];

        const second =
            vertices[
                (index + 1) %
                vertices.length
            ];

        if (
            x <
                Math.min(first.x, second.x) ||

            x >
                Math.max(first.x, second.x)
        ) {
            continue;
        }

        const deltaX =
            second.x - first.x;

        if (
            Math.abs(deltaX) < EPSILON
        ) {
            intersections.push(
                first.y,

                second.y,
            );

            continue;
        }

        const fraction =
            (x - first.x) / deltaX;

        intersections.push(
            first.y +
            fraction *
            (second.y - first.y),
        );
    }

    assert.ok(
        intersections.length >= 2,

        "The alignment line does not intersect the component",
    );

    return {
        minY:
            Math.min(...intersections),

        maxY:
            Math.max(...intersections),
    };
}

function measureBarricadeAlignment(
    scenario,
) {
    const bounds =
        scenario.components.map(
            component => {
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
                };
            },
        );

    const commonMinX =
        Math.max(
            ...bounds.map(
                bound => bound.minX,
            ),
        );

    const commonMaxX =
        Math.min(
            ...bounds.map(
                bound => bound.maxX,
            ),
        );

    assert.ok(
        commonMaxX > commonMinX,

        "The barricade components have no shared alignment",
    );

    const alignmentX =
        (commonMinX + commonMaxX) / 2;

    const sections =
        scenario.components
            .map(component =>
                getComponentCrossSection(
                    component,

                    alignmentX,
                ),
            )
            .sort(
                (first, second) =>
                    first.minY -
                    second.minY,
            );

    let maximumGap = 0;

    let coveredUntil =
        sections[0].maxY;

    for (
        let index = 1;

        index < sections.length;

        index++
    ) {
        maximumGap =
            Math.max(
                maximumGap,

                sections[index].minY -
                    coveredUntil,
            );

        coveredUntil =
            Math.max(
                coveredUntil,

                sections[index].maxY,
            );
    }

    return {
        alignmentX,

        sharedDepth:
            commonMaxX -
            commonMinX,

        maximumGap,

        totalSpan:
            coveredUntil -
            sections[0].minY,
    };
}

test("humans physically arrange registered debris into a barricade", () => {
    const scenario =
        constructBarricade();

    const alignment =
        measureBarricadeAlignment(
            scenario,
        );

    assert.ok(
        alignment.sharedDepth > 0,
    );

    assert.ok(
        alignment.maximumGap <
            HUMAN_RADIUS * 2,

        "The constructed barricade contains a player-sized internal gap",
    );

    assertBarricadeIntegrity(
        scenario,
    );

    console.table({
        sharedDepthPx:
            alignment.sharedDepth * SCALE,

        maximumGapPx:
            alignment.maximumGap * SCALE,

        totalSpanPx:
            alignment.totalSpan * SCALE,
    });
});

test("constructed barricades settle and preserve their physical arrangement", () => {
    const scenario =
        constructBarricade();

    advanceBarricadeTicks(
        scenario,

        BARRICADE_SETTLING_TICKS,
    );

    const initial =
        snapshotBarricade(scenario);

    advanceBarricadeTicks(
        scenario,

        100,
    );

    const final =
        snapshotBarricade(scenario);

    for (
        let index = 0;

        index < final.length;

        index++
    ) {
        const displacement =
            getBarricadeDisplacement(
                initial[index],

                final[index],
            );

        assert.ok(
            displacement < 0.1,

            `Barricade component ${index} continued drifting: ${displacement}`,
        );

        assert.ok(
            getBarricadeComponentSpeed(
                scenario.components[index],
            ) < 0.05,

            `Barricade component ${index} did not settle`,
        );
    }

    const alignment =
        measureBarricadeAlignment(
            scenario,
        );

    assert.ok(
        alignment.maximumGap <
            HUMAN_RADIUS * 2,
    );

    assertBarricadeIntegrity(
        scenario,
    );
});

test("multiple humans cooperate to move registered barricade components", () => {
    const scenario =
        createBarricadeChain();

    const firstHuman =
        scenario.humans[0];

    const firstPosition =
        firstHuman.body.getPosition();

    const secondHuman =
        createArmedHuman(
            scenario.world,

            scenario.pl,

            {
                weaponId: "swordfish",

                heightBonus: 30,

                spawnSlot: 1,

                x:
                    firstPosition.x -
                    7,

                y: firstPosition.y,

                aim: 0,
            },
        );

    scenario.humans.push(
        secondHuman,
    );

    const initial =
        snapshotBarricade(scenario);

    let cooperativeContact = false;

    let debrisContact = false;

    for (
        let tick = 0;

        tick < 300;

        tick++
    ) {
        advanceBarricadeWorld(
            scenario,

            [
                [1, 0],

                [2, 0],
            ],
        );

        cooperativeContact =
            cooperativeContact ||
            hasBarricadeContact(
                firstHuman.body,

                secondHuman.body,
            );

        debrisContact =
            debrisContact ||
            hasWeaponDebrisContact({
                human: firstHuman,

                debris:
                    scenario.components[0].body,
            });
    }

    assert.equal(
        cooperativeContact,

        true,

        "No physical contact occurred between workers",
    );

    assert.equal(
        debrisContact,

        true,

        "No weapon contact with debris occurred",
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
        );
    }

    assertBarricadeIntegrity(
        scenario,
    );
});

test("completed barricades can be dismantled through physical weapon contact", () => {
    const scenario =
        constructBarricade();

    const component =
        scenario.components[1];

    const initial =
        snapshotBarricadeComponent(
            component,
        );

    const originalBodyId =
        component.bodyId;

    const originalMass =
        component.mass;

    const targetX =
        initial.x -
        component.geometry.width -
        2;

    pushBarricadeComponent(
        scenario,

        component,

        targetX,
    );

    const final =
        snapshotBarricadeComponent(
            component,
        );

    assert.ok(
        final.x <
            initial.x -
                component.geometry.width,

        "The barricade component could not be repositioned",
    );

    assert.equal(
        component.bodyId,

        originalBodyId,
    );

    assertApproximatelyEqual(
        component.body.getMass(),

        originalMass,
    );

    assert.equal(
        scenario.components.length,

        BARRICADE_OBJECT_COUNT,
    );

    assertBarricadeIntegrity(
        scenario,
    );
});

test("barricade construction reproduces deterministic physics results", () => {
    const first =
        constructBarricade();

    const second =
        constructBarricade();

    const firstSnapshot =
        snapshotBarricade(first);

    const secondSnapshot =
        snapshotBarricade(second);

    assert.equal(
        firstSnapshot.length,

        secondSnapshot.length,
    );

    for (
        let index = 0;

        index < firstSnapshot.length;

        index++
    ) {
        const firstComponent =
            firstSnapshot[index];

        const secondComponent =
            secondSnapshot[index];

        assert.equal(
            firstComponent.id,

            secondComponent.id,
        );

        assert.equal(
            firstComponent.bodyId,

            secondComponent.bodyId,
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
            assertApproximatelyEqual(
                firstComponent[key],

                secondComponent[key],

                `Component ${index}: ${key}`,
            );
        }
    }

    const firstAlignment =
        measureBarricadeAlignment(first);

    const secondAlignment =
        measureBarricadeAlignment(second);

    for (
        const key of
            Object.keys(firstAlignment)
    ) {
        assertApproximatelyEqual(
            firstAlignment[key],

            secondAlignment[key],

            `Alignment: ${key}`,
        );
    }
});