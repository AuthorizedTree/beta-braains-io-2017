
import test from "node:test";
import assert from "node:assert/strict";

import {
    getObjectDefinition
} from "../../src/environment/object-registry.ts";

import {
    createObjectPlacement
} from "../../src/environment/object-placement.ts";

import {
    createEnvironmentState
} from "../../src/environment/object-state.ts";

import {
    createEnvironmentBodies
} from "../../src/physics/object-physics.ts";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

const SCALE = 30;

function createPlacement(
    id = 120,
    overrides = {}
) {
    const definition = getObjectDefinition(
        "two-houses",
        129
    );

    return createObjectPlacement(
        {
            id,
            name: "box",
            type: "dynamic",
            gid: 129,

            x: 100,
            y: 200,

            width: 80,
            height: 40,

            rotation: 0,

            visible: true,

            ...overrides
        },
        definition
    );
}

function createContext(
    placements = [createPlacement()]
) {
    const physics = createTestPhysicsWorld();

    const environment = createEnvironmentState(
        "two-houses",
        placements
    );

    function initialize(scale = SCALE) {
        return createEnvironmentBodies(
            physics.world,
            physics.geometry,
            environment,
            scale
        );
    }

    function getBody(id = 120) {
        const object =
            environment[`two-houses:${id}`];

        return physics.world.bodyOf(
            object.body
        );
    }

    return {
        ...physics,
        environment,
        initialize,
        getBody
    };
}

function approximatelyEqual(
    actual,
    expected,
    tolerance = 0.000001
) {
    assert.ok(
        Math.abs(actual - expected) < tolerance,
        `Expected ${expected}, received ${actual}`
    );
}

// 1
test("creates no physics bodies for an empty environment", () => {
    const context = createTestPhysicsWorld();

    const environment = createEnvironmentState(
        "fortress-v1"
    );

    const count = createEnvironmentBodies(
        context.world,
        context.geometry,
        environment,
        SCALE
    );

    assert.equal(count, 0);
    assert.equal(context.world.getBodyCount(), 0);
});

// 2
test("creates an independent dynamic physics body", () => {
    const context = createContext();

    assert.equal(context.initialize(), 1);

    const body = context.getBody();

    assert.ok(body);
    assert.equal(body.getType(), "dynamic");
    assert.equal(context.world.getBodyCount(), 1);

    assert.ok(
        Number.isInteger(
            context.environment["two-houses:120"].body
        )
    );
});

// 3
test("converts historical pixel positions into physics metres", () => {
    const context = createContext();

    context.initialize();

    const position =
        context.getBody().getPosition();

    approximatelyEqual(
        position.x,
        140 / SCALE
    );

    approximatelyEqual(
        position.y,
        180 / SCALE
    );
});

// 4
test("preserves the historical object rotation", () => {
    const context = createContext([
        createPlacement(120, {
            rotation: 90
        })
    ]);

    context.initialize();

    const body = context.getBody();

    approximatelyEqual(
        body.getAngle(),
        Math.PI / 2
    );

    approximatelyEqual(
        body.getPosition().x,
        120 / SCALE
    );

    approximatelyEqual(
        body.getPosition().y,
        240 / SCALE
    );
});

// 5
test("calculates object mass from its physical dimensions", () => {
    const context = createContext();

    context.initialize();

    const expectedMass =
        (80 / SCALE) *
        (40 / SCALE) *
        1;

    approximatelyEqual(
        context.getBody().getMass(),
        expectedMass
    );
});

// 6
test("applies configured fixture and body properties", () => {
    const context = createContext();

    context.initialize();

    const body = context.getBody();

    const fixture =
        body.getFixtureList();

    assert.ok(fixture);

    approximatelyEqual(
        fixture.getDensity(),
        1
    );

    approximatelyEqual(
        fixture.getFriction(),
        0.3
    );

    approximatelyEqual(
        fixture.getRestitution(),
        0
    );

    approximatelyEqual(
        body.getLinearDamping(),
        6
    );

    approximatelyEqual(
        body.getAngularDamping(),
        8
    );

    assert.equal(
        body.isFixedRotation(),
        false
    );

    assert.equal(
        fixture.getNext(),
        null
    );
});

// 7
test("creates unique bodies for separate historical placements", () => {
    const context = createContext([
        createPlacement(120),

        createPlacement(121, {
            x: 400,
            y: 500,
            width: 60,
            height: 60
        })
    ]);

    assert.equal(context.initialize(), 2);

    assert.equal(
        context.world.getBodyCount(),
        2
    );

    assert.notStrictEqual(
        context.getBody(120),
        context.getBody(121)
    );

    assert.notEqual(
        context.environment["two-houses:120"].body,
        context.environment["two-houses:121"].body
    );
});

// 8
test("creates bodies in deterministic historical ID order", () => {
    const context = createContext([
        createPlacement(150),
        createPlacement(120),
        createPlacement(130)
    ]);

    // Deliberately change collection iteration order.
    const unordered = Object.fromEntries(
        Object.entries(context.environment)
            .reverse()
    );

    createEnvironmentBodies(
        context.world,
        context.geometry,
        unordered,
        SCALE
    );

    const first =
        unordered["two-houses:120"].body;

    const second =
        unordered["two-houses:130"].body;

    const third =
        unordered["two-houses:150"].body;

    assert.ok(first < second);
    assert.ok(second < third);
});

// 9
test("rejects invalid scale and object geometry before creating bodies", () => {
    const context = createContext();

    for (const scale of [0, -30, NaN, Infinity]) {
        assert.throws(
            () => context.initialize(scale),
            /Invalid environment physics scale/
        );
    }

    context.environment[
        "two-houses:120"
    ].collisionWidth = 0;

    assert.throws(
        () => context.initialize(),
        /Invalid object physics dimensions/
    );

    assert.equal(
        context.world.getBodyCount(),
        0
    );
});

// 10
test("rejects missing definitions and duplicate initialization", () => {
    const context = createContext();

    const object =
        context.environment["two-houses:120"];

    object.definitionId = "unknown-definition";

    assert.throws(
        () => context.initialize(),
        /Missing object definition/
    );

    assert.equal(
        context.world.getBodyCount(),
        0
    );

    object.definitionId = "two-houses-129";

    context.initialize();

    assert.throws(
        () => context.initialize(),
        /Physics body already exists/
    );

    assert.equal(
        context.world.getBodyCount(),
        1
    );
});

// 11
test("cleans up partial body creation after initialization failure", () => {
    const context = createContext([
        createPlacement(120),
        createPlacement(121)
    ]);

    let registrations = 0;

    const failingWorld = {
        ...context.world,

        idOf(body) {
            registrations++;

            if (registrations === 2) {
                throw new Error(
                    "Simulated body registration failure"
                );
            }

            return context.world.idOf(body);
        }
    };

    assert.throws(
        () => createEnvironmentBodies(
            failingWorld,
            context.geometry,
            context.environment,
            SCALE
        ),

        /Simulated body registration failure/
    );

    assert.equal(
        context.world.getBodyCount(),
        0
    );

    assert.ok(
        Object.values(context.environment)
            .every(
                object => object.body === null
            )
    );
});

// 12
test("allows environmental bodies to move and rotate", () => {
    const context = createContext();

    context.initialize();

    const body = context.getBody();

    const initialX =
        body.getPosition().x;

    const initialAngle =
        body.getAngle();

    body.setLinearVelocity(
        context.geometry.Vec2(2, 0)
    );

    body.setAngularVelocity(1);

    context.world.step();

    assert.ok(
        body.getPosition().x > initialX
    );

    assert.ok(
        body.getAngle() > initialAngle
    );

    // Original placement must remain unchanged.
    approximatelyEqual(
        context.environment[
            "two-houses:120"
        ].initialX,
        140
    );

    approximatelyEqual(
        context.environment[
            "two-houses:120"
        ].initialAngle,
        0
    );
});
