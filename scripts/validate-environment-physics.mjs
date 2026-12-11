
import assert from "node:assert/strict";

import {
    readFileSync,
    writeFileSync
} from "node:fs";

import {
    createEnvironmentState
} from "../src/environment/object-state.ts";

import {
    createEnvironmentBodies
} from "../src/physics/object-physics.ts";

import {
    createTestPhysicsWorld
} from "./lib/test-physics-world.mjs";

const SCALE = 30;

const INPUT_FILE =
    ".moddio/two-houses-movable-objects.json";

const OUTPUT_FILE =
    ".moddio/two-houses-physics-validation.json";

const report = JSON.parse(
    readFileSync(INPUT_FILE, "utf8")
);

const environment = createEnvironmentState(
    report.mapId,
    report.placements
);

const {
    world,
    geometry
} = createTestPhysicsWorld();

const created = createEnvironmentBodies(
    world,
    geometry,
    environment,
    SCALE
);

assert.equal(created, 44);

assert.equal(
    world.getBodyCount(),
    44
);

const objects = Object.values(environment);

assert.equal(
    new Set(
        objects.map(object => object.body)
    ).size,
    44
);

function approximatelyEqual(
    actual,
    expected,
    label = "Numerical comparison"
) {
    const difference = Math.abs(
        actual - expected
    );

    assert.ok(
        difference < 0.000001,

        `${label}: Expected ${expected}, ` +
        `received ${actual}, ` +
        `difference ${difference}`
    );
}

function approximatelyEqualAngle(
    actual,
    expected,
    label = "Rotation comparison"
) {
    const difference = actual - expected;

    const normalizedDifference = Math.atan2(
        Math.sin(difference),
        Math.cos(difference)
    );

    approximatelyEqual(
        normalizedDifference,
        0,
        `${label} (actual: ${actual}, expected: ${expected})`
    );
}

const bodyReport = objects.map(object => {
    const body = world.bodyOf(object.body);

    assert.ok(body);

    assert.equal(
        body.getType(),
        "dynamic"
    );

    const position = body.getPosition();

    const fixture = body.getFixtureList();

    assert.ok(fixture);

    approximatelyEqual(
        position.x * SCALE,
        object.initialX,
        `${object.instanceId}: Position X`
    );

    approximatelyEqual(
        position.y * SCALE,
        object.initialY,
        `${object.instanceId}: Position Y`
    );

    approximatelyEqualAngle(
        body.getAngle(),
        object.initialAngle,
        `${object.instanceId}: Rotation`
    );

    const expectedMass =
        (object.collisionWidth / SCALE) *
        (object.collisionHeight / SCALE) *
        fixture.getDensity();

    approximatelyEqual(
        body.getMass(),
        expectedMass,
        `${object.instanceId}: Mass`
    );

    return {
        instanceId: object.instanceId,

        bodyId: object.body,

        positionX: position.x,

        positionY: position.y,

        angle: body.getAngle(),

        mass: body.getMass(),

        collisionWidth:
            object.collisionWidth,

        collisionHeight:
            object.collisionHeight
    };
});

const totalMass = bodyReport.reduce(
    (sum, body) => sum + body.mass,
    0
);

const result = {
    mapId: report.mapId,

    bodyCount: created,

    definitionCount: new Set(
        objects.map(
            object => object.definitionId
        )
    ).size,

    rotatedObjects: objects.filter(
        object => object.initialAngle !== 0
    ).length,

    totalMass,

    minimumMass: Math.min(
        ...bodyReport.map(body => body.mass)
    ),

    maximumMass: Math.max(
        ...bodyReport.map(body => body.mass)
    ),

    bodies: bodyReport
};

writeFileSync(
    OUTPUT_FILE,

    JSON.stringify(
        result,
        null,
        2
    ),

    "utf8"
);

console.log("");
console.log("Historical Environment Physics");
console.log("------------------------------");

console.table({
    Map: result.mapId,

    DynamicBodies: result.bodyCount,

    Definitions: result.definitionCount,

    RotatedObjects: result.rotatedObjects,

    TotalMass: totalMass.toFixed(4),

    MinimumMass:
        result.minimumMass.toFixed(4),

    MaximumMass:
        result.maximumMass.toFixed(4)
});

console.table(
    bodyReport.map(body => ({
        Object: body.instanceId,

        BodyID: body.bodyId,

        X: body.positionX.toFixed(3),

        Y: body.positionY.toFixed(3),

        Angle: body.angle.toFixed(3),

        Mass: body.mass.toFixed(3)
    }))
);

console.log("");
console.log(`Report: ${OUTPUT_FILE}`);
console.log("PASS");
