
import test from "node:test";
import assert from "node:assert/strict";

import {
    createEnvironmentPhysicsDiagnostics
} from "../../src/environment/object-physics-diagnostics.ts";

import {
    createEnvironmentRenderObjects
} from "../../src/environment/object-render-state.ts";

import {
    getObjectDefinition
} from "../../src/environment/object-registry.ts";

import {
    createPushingLab
} from "../../scripts/lib/pushing-lab.mjs";

const SCALE = 30;

function createContext() {
    const lab = createPushingLab();

    function readObjects() {
        return createEnvironmentRenderObjects(
            lab.environment,

            lab.world,

            SCALE
        );
    }

    function inspect(
        objects = readObjects(),

        world = lab.world
    ) {
        return createEnvironmentPhysicsDiagnostics(
            lab.environment,

            objects,

            world,

            SCALE
        );
    }

    function mockWorld(methods = {}) {
        return {
            bodyOf() {
                return {
                    getPosition() {
                        return {
                            x: 12,
                            y: 10
                        };
                    },

                    getAngle() {
                        return 0;
                    },

                    ...methods
                };
            }
        };
    }

    return {
        lab,
        readObjects,
        inspect,
        mockWorld
    };
}

// 1
test("supports an empty environmental diagnostic collection", () => {
    assert.deepEqual(
        createEnvironmentPhysicsDiagnostics(
            {},
            [],
            {
                bodyOf() {
                    throw new Error(
                        "Unexpected body lookup"
                    );
                }
            },
            SCALE
        ),

        []
    );
});

// 2
test("rejects invalid diagnostic physics scales", () => {
    const {
        lab,
        readObjects
    } = createContext();

    for (const scale of [0, -1, NaN, Infinity]) {
        assert.throws(
            () => createEnvironmentPhysicsDiagnostics(
                lab.environment,

                readObjects(),

                lab.world,

                scale
            ),

            /Invalid diagnostic physics scale/
        );
    }
});

// 3
test("preserves stable environmental object identity", () => {
    const {
        inspect,
        readObjects
    } = createContext();

    const object = readObjects()[0];

    const diagnostic = inspect()[0];

    assert.equal(
        diagnostic.id,
        object.id
    );

    assert.equal(
        diagnostic.bodyId,
        object.bodyId
    );

    assert.equal(
        diagnostic.definitionId,
        object.definitionId
    );

    assert.equal(diagnostic.gid, 129);

    assert.equal(
        diagnostic.mapId,
        "two-houses"
    );
});

// 4
test("calculates displacement from the original object position", () => {
    const {
        inspect,
        readObjects
    } = createContext();

    const object = readObjects()[0];

    const initial = inspect()[0];

    assert.ok(
        initial.displacement < 0.000001
    );

    const diagnostic = inspect([
        {
            ...object,

            x: initial.initialX + 30,

            y: initial.initialY + 40
        }
    ])[0];

    assert.equal(
        diagnostic.displacement,
        50
    );
});

// 5
test("converts linear velocity into world pixels per second", () => {
    const {
        inspect,
        readObjects,
        mockWorld
    } = createContext();

    const diagnostic = inspect(
        readObjects(),

        mockWorld({
            getLinearVelocity() {
                return {
                    x: 3,
                    y: -4
                };
            }
        })
    )[0];

    assert.equal(
        diagnostic.velocityX,
        90
    );

    assert.equal(
        diagnostic.velocityY,
        -120
    );

    assert.equal(
        diagnostic.speed,
        150
    );
});

// 6
test("converts rotation and angular velocity into degrees", () => {
    const {
        inspect,
        readObjects,
        mockWorld
    } = createContext();

    const object = {
        ...readObjects()[0],

        rotationCos: 0,

        rotationSin: 1
    };

    const diagnostic = inspect(
        [object],

        mockWorld({
            getAngularVelocity() {
                return Math.PI;
            }
        })
    )[0];

    assert.equal(
        diagnostic.angleDegrees,
        90
    );

    assert.equal(
        diagnostic.angularVelocity,
        180
    );
});

// 7
test("reads actual body mass and configured material properties", () => {
    const {
        lab,
        inspect
    } = createContext();

    const diagnostic = inspect()[0];

    const body = lab.world.bodyOf(
        diagnostic.bodyId
    );

    const definition =
        getObjectDefinition(
            diagnostic.mapId,
            diagnostic.gid
        );

    assert.ok(diagnostic.mass > 0);

    assert.equal(
        diagnostic.mass,
        body.getMass()
    );

    assert.equal(
        diagnostic.density,
        definition.physics.density
    );

    assert.equal(
        diagnostic.friction,
        definition.physics.friction
    );

    assert.equal(
        diagnostic.linearDamping,
        definition.physics.linearDamping
    );

    assert.equal(
        diagnostic.angularDamping,
        definition.physics.angularDamping
    );

    assert.equal(
        diagnostic.lootEligible,
        true
    );
});

// 8
test("distinguishes awake and sleeping physical bodies", () => {
    const {
        inspect,
        readObjects,
        mockWorld
    } = createContext();

    for (const awake of [true, false]) {
        const diagnostic = inspect(
            readObjects(),

            mockWorld({
                isAwake() {
                    return awake;
                }
            })
        )[0];

        assert.equal(
            diagnostic.awake,
            awake
        );
    }
});

// 9
test("represents unavailable diagnostic methods as null", () => {
    const {
        inspect,
        readObjects,
        mockWorld
    } = createContext();

    const diagnostic = inspect(
        readObjects(),

        mockWorld()
    )[0];

    assert.equal(diagnostic.mass, null);

    assert.equal(diagnostic.velocityX, null);

    assert.equal(diagnostic.velocityY, null);

    assert.equal(diagnostic.speed, null);

    assert.equal(diagnostic.angularVelocity, null);

    assert.equal(diagnostic.awake, null);
});

// 10
test("does not export non-finite physical measurements", () => {
    const {
        inspect,
        readObjects,
        mockWorld
    } = createContext();

    const diagnostic = inspect(
        readObjects(),

        mockWorld({
            getMass() {
                return NaN;
            },

            getLinearVelocity() {
                return {
                    x: NaN,
                    y: Infinity
                };
            },

            getAngularVelocity() {
                return Infinity;
            }
        })
    )[0];

    assert.equal(diagnostic.mass, null);

    assert.equal(diagnostic.velocityX, null);

    assert.equal(diagnostic.velocityY, null);

    assert.equal(diagnostic.speed, null);

    assert.equal(diagnostic.angularVelocity, null);
});

// 11
test("rejects missing bodies and inconsistent environmental identities", () => {
    const {
        inspect,
        readObjects
    } = createContext();

    const object = readObjects()[0];

    assert.throws(
        () => inspect(
            [object],

            {
                bodyOf() {
                    return null;
                }
            }
        ),

        /Missing diagnostic body/
    );

    assert.throws(
        () => inspect([
            {
                ...object,

                id: "unknown-object"
            }
        ]),

        /Invalid diagnostic object/
    );
});

// 12
test("inspects actual pushing without modifying authoritative state", () => {
    const {
        lab,
        inspect,
        readObjects
    } = createContext();

    for (let i = 0; i < 20; i++) {
        lab.step([[127, 0]]);
    }

    const beforeState =
        structuredClone(lab.environment);

    const beforeObjects =
        readObjects();

    const diagnostics =
        inspect();

    assert.ok(
        diagnostics[0].displacement > 0
    );

    assert.deepEqual(
        lab.environment,
        beforeState
    );

    assert.deepEqual(
        readObjects(),
        beforeObjects
    );

    const serialized =
        JSON.stringify(diagnostics);

    assert.equal(
        JSON.stringify(
            JSON.parse(serialized)
        ),

        serialized
    );
});
