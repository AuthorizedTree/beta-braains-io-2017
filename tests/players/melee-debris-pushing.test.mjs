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

test("registered environmental objects expose valid physical pushing properties", () => {
    const scenario =
        createRegisteredEnvironment();

    const measurements = [];

    for (const object of scenario.objects) {
        const body =
            getEnvironmentBody(
                scenario,

                object,
            );

        const properties =
            getEnvironmentMeasurements(
                body,
            );

        assert.ok(
            Number.isFinite(
                properties.mass,
            ),
        );

        assert.ok(
            properties.mass > 0,
        );

        assert.ok(
            properties.density > 0,
        );

        assert.ok(
            properties.friction >= 0,
        );

        assert.ok(
            properties.linearDamping >= 0,
        );

        assert.ok(
            properties.angularDamping >= 0,
        );

        assert.ok(
            properties.mask &
                COLLISION_BITS.MELEE_WEAPON,

            `${object.id} rejects melee collision`,
        );

        assert.equal(
            getEnvironmentFixture(body)
                .isSensor(),

            false,
        );

        measurements.push({
            id: object.id,

            ...properties,
        });
    }

    console.table(measurements);
});

function getDebrisGeometry(
    body,
) {
    const fixture =
        getEnvironmentFixture(body);

    const shape =
        fixture.getShape();

    const vertices =
        getPolygonVertices(shape);

    const xValues =
        vertices.map(
            vertex => vertex.x,
        );

    const yValues =
        vertices.map(
            vertex => vertex.y,
        );

    return {
        width:
            Math.max(...xValues) -
            Math.min(...xValues),

        height:
            Math.max(...yValues) -
            Math.min(...yValues),

        boundingRadius:
            Math.max(
                ...vertices.map(
                    vertex =>
                        Math.hypot(
                            vertex.x,

                            vertex.y,
                        ),
                ),
            ),
    };
}

function createDebrisScenario({
    weaponId = "katana",

    heightBonus = 0,

    objectIndex = 0,

    equipped = true,

    offCenterFraction = 0,
} = {}) {
    const scenario =
        createRegisteredEnvironment();

    const objects =
        [...scenario.objects].sort(
            (first, second) =>
                String(first.id).localeCompare(
                    String(second.id),
                ),
        );

    const object =
        objects[objectIndex];

    assert.ok(
        object,

        `Invalid object index: ${objectIndex}`,
    );

    const debris =
        getEnvironmentBody(
            scenario,

            object,
        );

    // Remove unrelated bodies from this
    // isolated physics test.
    for (const other of objects) {
        if (other.id === object.id) {
            continue;
        }

        const body =
            getEnvironmentBody(
                scenario,

                other,
            );

        scenario.world.destroyBody(body);
    }

    const geometry =
        getDebrisGeometry(debris);

    const position =
        debris.getPosition();

    const human =
        createArmedHuman(
            scenario.world,

            scenario.pl,

            {
                weaponId,

                heightBonus,

                equipped,

                x:
                    position.x -
                    geometry.boundingRadius -
                    HUMAN_RADIUS -
                    6,

                y:
                    position.y +
                    geometry.height *
                        offCenterFraction,

                aim: 0,
            },
        );

    return {
        ...scenario,

        human,

        debris,

        object,

        geometry,
    };
}

function hasWeaponDebrisContact(
    scenario,
) {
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
                scenario.debris &&

            fixtureA.getFilterCategoryBits() ===
                COLLISION_BITS.MELEE_WEAPON &&

            (
                fixtureB.getFilterCategoryBits() &
                    COLLISION_BITS.ENVIRONMENT_OBJECT
            ) !== 0;

        const reverse =
            fixtureB.getBody() ===
                scenario.human.body &&

            fixtureA.getBody() ===
                scenario.debris &&

            fixtureB.getFilterCategoryBits() ===
                COLLISION_BITS.MELEE_WEAPON &&

            (
                fixtureA.getFilterCategoryBits() &
                    COLLISION_BITS.ENVIRONMENT_OBJECT
            ) !== 0;

        if (forward || reverse) {
            return true;
        }
    }

    return false;
}

function advanceDebrisScenario(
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
}

function snapshotDebris(
    scenario,
) {
    const position =
        scenario.debris.getPosition();

    const velocity =
        scenario.debris
            .getLinearVelocity();

    return {
        x: position.x,

        y: position.y,

        angle:
            scenario.debris.getAngle(),

        velocityX: velocity.x,

        velocityY: velocity.y,

        angularVelocity:
            scenario.debris
                .getAngularVelocity(),
    };
}


function measureDisplacement(
    before,

    after,
) {
    return Math.hypot(
        after.x - before.x,

        after.y - before.y,
    );
}


function measureRotation(
    before,

    after,
) {
    const difference =
        after.angle -
        before.angle;

    return Math.abs(
        Math.atan2(
            Math.sin(difference),

            Math.cos(difference),
        ),
    );
}


function assertFiniteDebrisState(
    scenario,
) {
    const state =
        snapshotDebris(scenario);

    for (
        const [key, value] of
            Object.entries(state)
    ) {
        assert.ok(
            Number.isFinite(value),

            `Invalid debris state: ${key} = ${value}`,
        );
    }
}

function advanceToDebrisContact(
    scenario,

    maximumTicks = 240,
) {
    for (
        let tick = 0;

        tick < maximumTicks;

        tick++
    ) {
        advanceDebrisScenario(
            scenario,

            2,

            0,
        );

        if (
            hasWeaponDebrisContact(
                scenario,
            )
        ) {
            return true;
        }
    }

    return false;
}

test("all six melee weapons physically push registered environmental debris", () => {
    for (
        const weaponId of
            MELEE_WEAPON_IDS
    ) {
        const scenario =
            createDebrisScenario({
                weaponId,
            });

        const initial =
            snapshotDebris(scenario);

        assert.equal(
            advanceToDebrisContact(
                scenario,
            ),

            true,

            `${weaponId} failed to contact registered debris`,
        );

        for (
            let tick = 0;

            tick < 40;

            tick++
        ) {
            advanceDebrisScenario(
                scenario,

                2,

                0,
            );

            assertFiniteDebrisState(
                scenario,
            );
        }

        const final =
            snapshotDebris(scenario);

        assert.ok(
            final.x >
                initial.x + 0.01,

            `${weaponId} failed to push registered debris`,
        );
    }
});

test("registered movable debris objects respond to melee pushing", () => {
    const environment =
        createRegisteredEnvironment();

    const count =
        environment.objects.length;

    for (
        let objectIndex = 0;

        objectIndex < count;

        objectIndex++
    ) {
        const scenario =
            createDebrisScenario({
                weaponId: "katana",

                objectIndex,
            });

        const initial =
            snapshotDebris(scenario);

        assert.equal(
            advanceToDebrisContact(
                scenario,
            ),

            true,

            `Weapon did not contact ${scenario.object.id}`,
        );

        for (
            let tick = 0;

            tick < 60;

            tick++
        ) {
            advanceDebrisScenario(
                scenario,

                2,

                0,
            );
        }

        assertFiniteDebrisState(
            scenario,
        );

        const final =
            snapshotDebris(scenario);

        assert.ok(
            measureDisplacement(
                initial,

                final,
            ) > 0.01,

            `${scenario.object.id} did not respond to melee pushing`,
        );
    }
});

test("off-center melee contact rotates registered environmental debris", () => {
    const scenario =
        createDebrisScenario({
            weaponId: "katana",

            heightBonus: 30,

            offCenterFraction: 0.25,
        });

    const initial =
        snapshotDebris(scenario);

    assert.equal(
        advanceToDebrisContact(
            scenario,
        ),

        true,
    );

    let maximumRotation = 0;

    for (
        let tick = 0;

        tick < 60;

        tick++
    ) {
        advanceDebrisScenario(
            scenario,

            2,

            0,
        );

        maximumRotation =
            Math.max(
                maximumRotation,

                measureRotation(
                    initial,

                    snapshotDebris(
                        scenario,
                    ),
                ),
            );
    }

    assert.ok(
        maximumRotation > 0.01,

        "Off-center weapon contact did not rotate the debris",
    );
});

test("melee weapons support sideways pushing of registered debris", () => {
    const scenario =
        createDebrisScenario({
            weaponId: "swordfish",

            heightBonus: 30,
        });

    const weaponGeometry =
        getWeaponGeometry(
            scenario.human,
        );

    const position =
        scenario.debris.getPosition();

    const weaponCenterX =
        (
            weaponGeometry.minX +
            weaponGeometry.maxX
        ) / 2;

    scenario.human.body.setTransform(
        scenario.pl.Vec2(
            position.x -
                weaponCenterX,

            position.y -
                scenario.geometry
                    .boundingRadius -
                2,
        ),

        0,
    );

    const initial =
        snapshotDebris(scenario);

    let contactObserved = false;

    for (
        let tick = 0;

        tick < 100;

        tick++
    ) {
        advanceDebrisScenario(
            scenario,

            0,

            2,

            0,
        );

        contactObserved =
            contactObserved ||
            hasWeaponDebrisContact(
                scenario,
            );
    }

    const final =
        snapshotDebris(scenario);

    assert.equal(
        contactObserved,

        true,

        "No sideways weapon contact occurred",
    );

    assert.ok(
        final.y >
            initial.y + 0.01,

        "The debris did not move sideways",
    );
});

test("melee rotation moves registered debris without walking input", () => {
    const scenario =
        createDebrisScenario({
            weaponId: "swordfish",

            heightBonus: 30,
        });

    const geometry =
        getWeaponGeometry(
            scenario.human,
        );

    const position =
        scenario.debris.getPosition();

    const weaponCenterX =
        (
            geometry.minX +
            geometry.maxX
        ) / 2;

    scenario.human.body.setTransform(
        scenario.pl.Vec2(
            position.x -
                weaponCenterX,

            position.y -
                scenario.geometry.height *
                    0.25,
        ),

        Math.PI * 1.5,
    );

    scenario.human.player.aim =
        49152;

    synchronizeWeapon(
        scenario.human,
    );

    const initial =
        snapshotDebris(scenario);

    let contactObserved = false;

    let maximumDisplacement = 0;

    for (
        let tick = 0;

        tick <= 64;

        tick++
    ) {
        advanceDebrisScenario(
            scenario,

            0,

            0,

            49152 + tick * 512,
        );

        contactObserved =
            contactObserved ||
            hasWeaponDebrisContact(
                scenario,
            );

        maximumDisplacement =
            Math.max(
                maximumDisplacement,

                measureDisplacement(
                    initial,

                    snapshotDebris(
                        scenario,
                    ),
                ),
            );
    }

    assert.equal(
        contactObserved,

        true,

        "No rotational weapon contact occurred",
    );

    assert.ok(
        maximumDisplacement > 0.01,

        "Rotation did not physically displace the debris",
    );
});

test("registered debris settles after melee pushing stops", () => {
    const scenario =
        createDebrisScenario({
            weaponId: "katana",
        });

    assert.equal(
        advanceToDebrisContact(
            scenario,
        ),

        true,
    );

    for (
        let tick = 0;

        tick < 60;

        tick++
    ) {
        advanceDebrisScenario(
            scenario,

            2,

            0,
        );
    }

    const moving =
        snapshotDebris(scenario);

    const movingSpeed =
        Math.hypot(
            moving.velocityX,

            moving.velocityY,
        );

    assert.ok(
        movingSpeed > 0.01,

        "Debris must be moving before the settling test",
    );

    // Retreat and release the debris.
    for (
        let tick = 0;

        tick < 40;

        tick++
    ) {
        advanceDebrisScenario(
            scenario,

            -2,

            0,
        );
    }

    // Allow the object to settle.
    for (
        let tick = 0;

        tick < 200;

        tick++
    ) {
        advanceDebrisScenario(
            scenario,
        );
    }

    const settled =
        snapshotDebris(scenario);

    const settledSpeed =
        Math.hypot(
            settled.velocityX,

            settled.velocityY,
        );

    assert.ok(
        settledSpeed < movingSpeed,

        "Debris failed to slow after pushing stopped",
    );

    assertFiniteDebrisState(
        scenario,
    );
});

test("melee weapons produce measurable debris pushing results", () => {
    const results = [];

    for (
        const weaponId of
            MELEE_WEAPON_IDS
    ) {
        for (
            const heightBonus of [0, 30]
        ) {
            const scenario =
                createDebrisScenario({
                    weaponId,

                    heightBonus,
                });

            assert.equal(
                advanceToDebrisContact(
                    scenario,
                ),

                true,
            );

            const initial =
                snapshotDebris(scenario);

            let maximumSpeed = 0;

            for (
                let tick = 0;

                tick < 60;

                tick++
            ) {
                advanceDebrisScenario(
                    scenario,

                    2,

                    0,
                );

                const state =
                    snapshotDebris(
                        scenario,
                    );

                maximumSpeed =
                    Math.max(
                        maximumSpeed,

                        Math.hypot(
                            state.velocityX,

                            state.velocityY,
                        ),
                    );

                assertFiniteDebrisState(
                    scenario,
                );
            }

            const final =
                snapshotDebris(scenario);

            const displacement =
                measureDisplacement(
                    initial,

                    final,
                ) * SCALE;

            assert.ok(
                displacement > 0,
            );

            results.push({
                weapon: weaponId,

                heightBonus,

                debris:
                    scenario.object.id,

                mass:
                    scenario.debris.getMass(),

                displacementPx:
                    Number(
                        displacement.toFixed(3),
                    ),

                maximumSpeedPx:
                    Number(
                        (
                            maximumSpeed *
                            SCALE
                        ).toFixed(3),
                    ),
            });
        }
    }

    console.table(results);
});

test("registered debris pushing reproduces deterministic physics results", () => {
    const options = {
        weaponId: "crowbar",

        heightBonus: 30,

        offCenterFraction: 0.2,
    };

    const first =
        createDebrisScenario(options);

    const second =
        createDebrisScenario(options);

    let contactObserved = false;

    for (
        let tick = 0;

        tick < 300;

        tick++
    ) {
        const movementX =
            tick < 180
                ? 2
                : tick < 220
                    ? -2
                    : 0;

        advanceDebrisScenario(
            first,

            movementX,

            0,
        );

        advanceDebrisScenario(
            second,

            movementX,

            0,
        );

        const firstState =
            snapshotDebris(first);

        const secondState =
            snapshotDebris(second);

        for (
            const key of
                Object.keys(firstState)
        ) {
            assertApproximatelyEqual(
                firstState[key],

                secondState[key],

                `Tick ${tick}: ${key}`,
            );
        }

        const firstContact =
            hasWeaponDebrisContact(
                first,
            );

        const secondContact =
            hasWeaponDebrisContact(
                second,
            );

        assert.equal(
            firstContact,

            secondContact,
        );

        contactObserved =
            contactObserved ||
            firstContact;
    }

    assert.equal(
        contactObserved,

        true,

        "No physical debris contact occurred during replay",
    );
});