
import test from "node:test";
import assert from "node:assert/strict";

import {
    OBJECT_PHYSICS_PROFILES,
    getTwoHousesPhysicsProfile
} from "../../src/environment/object-physics-profiles.ts";

import {
    TWO_HOUSES_DYNAMIC_GIDS,
    getObjectDefinition
} from "../../src/environment/object-registry.ts";

import {
    createPushingLab
} from "../../scripts/lib/pushing-lab.mjs";

function createLab(gid) {
    return createPushingLab({
        cratePositions: [
            { x: 360, y: 300, gid }
        ],

        includeWall: false
    });
}

function advance(lab, ticks, move = [0, 0]) {
    for (let i = 0; i < ticks; i++) {
        lab.step([move]);
    }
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
test("assigns physics profiles to every historical dynamic GID", () => {
    assert.equal(
        TWO_HOUSES_DYNAMIC_GIDS.length,
        15
    );

    for (const gid of TWO_HOUSES_DYNAMIC_GIDS) {
        const profile =
            getTwoHousesPhysicsProfile(gid);

        assert.ok(
            profile,
            `Missing profile for GID ${gid}`
        );

        assert.ok(
            Object.hasOwn(
                OBJECT_PHYSICS_PROFILES,
                profile
            )
        );
    }

    assert.equal(
        getTwoHousesPhysicsProfile(999),
        undefined
    );
});

// 2
test("preserves the original wooden crate physics configuration", () => {
    const definition = getObjectDefinition(
        "two-houses",
        129
    );

    assert.deepEqual(
        definition.physics,
        {
            density: 1,
            friction: 0.3,
            restitution: 0,
            linearDamping: 6,
            angularDamping: 8,
            fixedRotation: false
        }
    );
});

// 3
test("contains six valid provisional physics profiles", () => {
    const profiles =
        Object.values(OBJECT_PHYSICS_PROFILES);

    assert.equal(profiles.length, 6);

    for (const profile of profiles) {
        assert.ok(
            Number.isFinite(profile.density) &&
            profile.density > 0
        );

        assert.ok(
            Number.isFinite(profile.friction) &&
            profile.friction >= 0
        );

        assert.equal(profile.restitution, 0);

        assert.ok(
            Number.isFinite(profile.linearDamping) &&
            profile.linearDamping >= 0
        );

        assert.ok(
            Number.isFinite(profile.angularDamping) &&
            profile.angularDamping >= 0
        );

        assert.equal(profile.fixedRotation, false);
    }
});

// 4
test("applies assigned physics profiles to object definitions", () => {
    for (const gid of TWO_HOUSES_DYNAMIC_GIDS) {
        const profile =
            getTwoHousesPhysicsProfile(gid);

        const definition =
            getObjectDefinition("two-houses", gid);

        assert.deepEqual(
            definition.physics,
            OBJECT_PHYSICS_PROFILES[profile]
        );

        assert.equal(
            definition.configurationStatus,
            "provisional"
        );
    }
});

// 5
test("keeps physics configuration objects independent", () => {
    const greenBush =
        getObjectDefinition("two-houses", 183);

    const orangeBush =
        getObjectDefinition("two-houses", 186);

    assert.deepEqual(
        greenBush.physics,
        orangeBush.physics
    );

    assert.notStrictEqual(
        greenBush.physics,
        orangeBush.physics
    );

    assert.notStrictEqual(
        greenBush.physics,
        OBJECT_PHYSICS_PROFILES.vegetation
    );
});

// 6
test("applies profile properties to actual physics bodies", () => {
    for (const gid of TWO_HOUSES_DYNAMIC_GIDS) {
        const lab = createLab(gid);

        const object = lab.objects[0];

        const body = object.body;

        const fixture =
            body.getFixtureList();

        const definition =
            getObjectDefinition("two-houses", gid);

        const physics = definition.physics;

        approximatelyEqual(
            fixture.getDensity(),
            physics.density
        );

        approximatelyEqual(
            fixture.getFriction(),
            physics.friction
        );

        approximatelyEqual(
            fixture.getRestitution(),
            physics.restitution
        );

        approximatelyEqual(
            body.getLinearDamping(),
            physics.linearDamping
        );

        approximatelyEqual(
            body.getAngularDamping(),
            physics.angularDamping
        );

        assert.equal(
            body.isFixedRotation(),
            false
        );
    }
});

// 7
test("produces different masses for equal-sized objects", () => {
    const vegetation =
        createLab(183).snapshot().objects[0];

    const chair =
        createLab(529).snapshot().objects[0];

    const crate =
        createLab(129).snapshot().objects[0];

    const furniture =
        createLab(456).snapshot().objects[0];

    const fixture =
        createLab(296).snapshot().objects[0];

    const stone =
        createLab(513).snapshot().objects[0];

    assert.ok(vegetation.mass < chair.mass);
    assert.ok(chair.mass < crate.mass);
    assert.ok(crate.mass < furniture.mass);
    assert.ok(furniture.mass < fixture.mass);
    assert.ok(fixture.mass < stone.mass);

    approximatelyEqual(
        fixture.mass / crate.mass,
        2
    );
});

// 8
test("pushes vegetation farther than stone under identical player input", () => {
    const light = createLab(183);
    const heavy = createLab(513);

    advance(light, 20, [127, 0]);
    advance(heavy, 20, [127, 0]);

    const lightObject =
        light.snapshot().objects[0];

    const heavyObject =
        heavy.snapshot().objects[0];

    assert.ok(
        lightObject.displacement >
        heavyObject.displacement,

        `Light: ${lightObject.displacement}, ` +
        `heavy: ${heavyObject.displacement}`
    );

    assert.ok(
        heavyObject.displacement > 0,
        "Heavy object must remain movable"
    );
});

// 9
test("higher linear damping reduces continued movement", () => {
    const light = createLab(183);
    const heavy = createLab(513);

    for (const lab of [light, heavy]) {
        const body = lab.objects[0].body;

        body.setLinearVelocity(
            lab.geometry.Vec2(3, 0)
        );

        advance(lab, 10);
    }

    const lightSpeed =
        light.snapshot().objects[0].speed;

    const heavySpeed =
        heavy.snapshot().objects[0].speed;

    assert.ok(
        heavySpeed < lightSpeed,

        `Light: ${lightSpeed}, heavy: ${heavySpeed}`
    );

    assert.ok(lightSpeed < 90);
});

// 10
test("higher angular damping reduces continued rotation", () => {
    const light = createLab(183);
    const heavy = createLab(513);

    for (const lab of [light, heavy]) {
        lab.objects[0].body.setAngularVelocity(2);

        advance(lab, 10);
    }

    const lightSpeed = Math.abs(
        light.objects[0].body.getAngularVelocity()
    );

    const heavySpeed = Math.abs(
        heavy.objects[0].body.getAngularVelocity()
    );

    assert.ok(
        heavySpeed < lightSpeed,

        `Light: ${lightSpeed}, heavy: ${heavySpeed}`
    );

    assert.ok(lightSpeed < 2);
});
