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

const WEAPON_ID = "katana";

const AIM_UNITS = 65536;

const FULL_ROTATION = Math.PI * 2;

const HUMAN_RADIUS =
    getCharacterDefinition("human")
        .collisionRadius / SCALE;

const KATANA_LENGTH = 72 / SCALE;

function normalizeAim(
    aim,
) {
    return (
        (aim % AIM_UNITS) +
        AIM_UNITS
    ) % AIM_UNITS;
}


function aimToRadians(
    aim,
) {
    return normalizeAim(aim) *
        FULL_ROTATION / AIM_UNITS;
}


function shortestAngleDifference(
    target,

    current,
) {
    return Math.atan2(
        Math.sin(target - current),

        Math.cos(target - current),
    );
}


function getAimError(
    human,
) {
    return Math.abs(
        shortestAngleDifference(
            aimToRadians(
                human.player.aim,
            ),

            human.body.getAngle(),
        ),
    );
}

function createPlayer(
    world,

    pl,

    {
        x,

        y,

        spawnSlot = 0,

        characterType = "human",

        aim = 0,

        equipped = false,

        heightBonus = 0,

        weaponId = WEAPON_ID,
    },
) {
    const body =
        world.createBody({
            type: "dynamic",

            position: pl.Vec2(x, y),

            angle: aimToRadians(aim),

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

    player.aim =
        normalizeAim(aim);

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
            density:
                definition.density,

            friction: 0.2,

            restitution: 0,

            ...getPlayerCollisionFilter(
                player.faction,

                true,
            ),
        },
    );

    const entry = {
        pl,

        player,

        body,

        equipped,

        heightBonus,

        weaponId,
    };

    synchronizePlayerWeapon(entry);

    return entry;
}


function synchronizePlayerWeapon(
    entry,
) {
    synchronizeMeleePhysics(
        entry.body,

        entry.pl,

        entry.player,

        entry.equipped,

        entry.weaponId,

        entry.heightBonus,

        SCALE,

        TICK_RATE,
    );
}

function createDebris(
    world,

    pl,

    x,

    y,
) {
    const body =
        world.createBody({
            type: "dynamic",

            position: pl.Vec2(x, y),

            fixedRotation: false,

            linearDamping: 0,
        });

    body.createFixture(
        pl.Box(
            0.4,

            0.4,
        ),

        {
            density: 1,

            friction: 0.2,

            restitution: 0,

            filterCategoryBits:
                COLLISION_BITS.ENVIRONMENT_OBJECT,

            filterMaskBits:
                COLLISION_BITS.WALL |
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.ENVIRONMENT_OBJECT |
                COLLISION_BITS.MELEE_WEAPON,
        },
    );

    return body;
}

function createScenario({
    targetType = "none",

    initialAim = 49152,

    heightBonus = 0,
} = {}) {
    const {
        world,

        geometry: pl,
    } = createTestPhysicsWorld();

    const attacker =
        createPlayer(
            world,

            pl,

            {
                x: 10,

                y: 10,

                aim: initialAim,

                equipped: true,

                heightBonus,
            },
        );

    const targetX =
        10 +
        HUMAN_RADIUS +
        KATANA_LENGTH / 2;

    const targetY = 10.65;

    let target = null;

    let targetBody = null;

    let targetCategory = null;

    if (
        targetType === "human" ||

        targetType === "zombie"
    ) {
        target =
            createPlayer(
                world,

                pl,

                {
                    x: targetX,

                    y: targetY,

                    spawnSlot: 1,

                    characterType:
                        targetType === "human"
                            ? "human"
                            : "green-zombie",
                },
            );

        targetBody =
            target.body;

        targetCategory =
            targetType === "human"
                ? COLLISION_BITS.PLAYER
                : COLLISION_BITS.PLAYER |
                    COLLISION_BITS.ZOMBIE;
    }

    if (targetType === "weapon") {
        const estimatedReach =
            HUMAN_RADIUS +
            KATANA_LENGTH +
            0.1;

        target =
            createPlayer(
                world,

                pl,

                {
                    x:
                        10 +
                        estimatedReach * 2 -
                        1.5,

                    y: 10.65,

                    spawnSlot: 1,

                    aim: 32768,

                    equipped: true,
                },
            );

        targetBody =
            target.body;

        targetCategory =
            COLLISION_BITS.MELEE_WEAPON;
    }


    if (targetType === "debris") {
        targetBody =
            createDebris(
                world,

                pl,

                targetX,

                targetY,
            );

        targetCategory =
            COLLISION_BITS.ENVIRONMENT_OBJECT;
    }

    return {
        world,

        pl,

        attacker,

        target,

        targetBody,

        targetCategory,
    };
}

function hasWeaponContact(
    scenario,
) {
    if (!scenario.targetBody) {
        return false;
    }

    for (
        let edge =
            scenario.attacker.body.getContactList();

        edge;

        edge = edge.next
    ) {
        const contact = edge.contact;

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

        const forwardMatch =
            fixtureA.getBody() ===
                scenario.attacker.body &&

            fixtureB.getBody() ===
                scenario.targetBody &&

            categoryA ===
                COLLISION_BITS.MELEE_WEAPON &&

            categoryB ===
                scenario.targetCategory;

        const reverseMatch =
            fixtureB.getBody() ===
                scenario.attacker.body &&

            fixtureA.getBody() ===
                scenario.targetBody &&

            categoryB ===
                COLLISION_BITS.MELEE_WEAPON &&

            categoryA ===
                scenario.targetCategory;

        if (
            forwardMatch ||

            reverseMatch
        ) {
            return true;
        }
    }

    return false;
}

function advanceScenario(
    scenario,

    aim,
) {
    scenario.attacker.player.aim =
        normalizeAim(aim);

    synchronizePlayerWeapon(
        scenario.attacker,
    );

    // No voluntary movement from the attacker.
    scenario.attacker.body.setLinearVelocity(
        scenario.pl.Vec2(0, 0),
    );

    if (scenario.target) {
        synchronizePlayerWeapon(
            scenario.target,
        );

        // No voluntary movement from the target.
        scenario.target.body.setLinearVelocity(
            scenario.pl.Vec2(0, 0),
        );
    }

    scenario.world.step(
        1 / TICK_RATE,

        8,

        3,
    );
}


function getDisplacement(
    initial,

    current,
) {
    return Math.hypot(
        current.x - initial.x,

        current.y - initial.y,
    );
}


function getPositionSnapshot(
    body,
) {
    const position =
        body.getPosition();

    return {
        x: position.x,

        y: position.y,
    };
}


function assertFiniteBodyState(
    body,
) {
    const position =
        body.getPosition();

    const velocity =
        body.getLinearVelocity();

    const values = [
        position.x,

        position.y,

        velocity.x,

        velocity.y,

        body.getAngle(),

        body.getAngularVelocity(),
    ];

    for (const value of values) {
        assert.ok(
            Number.isFinite(value),

            `Invalid physics value: ${value}`,
        );
    }
}

function performRotationSweep(
    scenario,
) {
    const initialTargetPosition =
        scenario.targetBody
            ? getPositionSnapshot(
                scenario.targetBody,
            )
            : null;

    let contactObserved = false;

    let maximumDisplacement = 0;

    // Rotate clockwise through 180 degrees.
    for (let tick = 0; tick <= 64; tick++) {
        const aim =
            49152 +
            tick * 512;

        advanceScenario(
            scenario,

            aim,
        );

        if (
            hasWeaponContact(scenario)
        ) {
            contactObserved = true;
        }

        assertFiniteBodyState(
            scenario.attacker.body,
        );

        if (scenario.targetBody) {
            assertFiniteBodyState(
                scenario.targetBody,
            );

            const displacement =
                getDisplacement(
                    initialTargetPosition,

                    scenario.targetBody
                        .getPosition(),
                );

            maximumDisplacement =
                Math.max(
                    maximumDisplacement,

                    displacement,
                );
        }
    }

    return {
        contactObserved,

        maximumDisplacement,
    };
}

test("held melee weapons follow all four cardinal aiming directions", () => {
    const scenario =
        createScenario({
            initialAim: 0,
        });

    const directions = [
        0,

        16384,

        32768,

        49152,

        0,
    ];

    for (const aim of directions) {
        for (let tick = 0; tick < 60; tick++) {
            advanceScenario(
                scenario,

                aim,
            );

            assertFiniteBodyState(
                scenario.attacker.body,
            );
        }

        const error =
            getAimError(
                scenario.attacker,
            );

        assert.ok(
            error < 0.05,

            `Weapon failed to follow aim ${aim}; angular error: ${error}`,
        );
    }
});

test("melee aim crosses the rotation boundary using the shortest path", () => {
    const scenario =
        createScenario({
            initialAim: 65000,
        });

    let previousAngle =
        scenario.attacker.body.getAngle();

    let totalRotation = 0;

    for (let tick = 0; tick < 60; tick++) {
        advanceScenario(
            scenario,

            500,
        );

        const currentAngle =
            scenario.attacker.body.getAngle();

        totalRotation +=
            Math.abs(
                shortestAngleDifference(
                    currentAngle,

                    previousAngle,
                ),
            );

        previousAngle =
            currentAngle;
    }

    assert.ok(
        getAimError(
            scenario.attacker,
        ) < 0.05,

        "The weapon did not settle toward its new aim",
    );

    assert.ok(
        totalRotation < 0.5,

        `Unexpected long rotation: ${totalRotation} radians`,
    );
});

test("rotating melee weapons physically pushes other humans", () => {
    const scenario =
        createScenario({
            targetType: "human",
        });

    const result =
        performRotationSweep(
            scenario,
        );

    assert.equal(
        result.contactObserved,

        true,

        "No human melee contact was observed",
    );

    assert.ok(
        result.maximumDisplacement > 0.01,

        "The human was not displaced by weapon rotation",
    );
});

test("rotating melee weapons physically pushes zombies", () => {
    const scenario =
        createScenario({
            targetType: "zombie",
        });

    const result =
        performRotationSweep(
            scenario,
        );

    assert.equal(
        result.contactObserved,

        true,

        "No zombie melee contact was observed",
    );

    assert.ok(
        result.maximumDisplacement > 0.01,

        "The zombie was not displaced by weapon rotation",
    );
});

test("rotating melee weapons physically moves environmental debris", () => {
    const scenario =
        createScenario({
            targetType: "debris",
        });

    const result =
        performRotationSweep(
            scenario,
        );

    assert.equal(
        result.contactObserved,

        true,

        "No melee debris contact was observed",
    );

    assert.ok(
        result.maximumDisplacement > 0.01,

        "The debris did not move after rotational contact",
    );
});

test("rotating melee weapons physically pushes other equipped weapons", () => {
    const scenario =
        createScenario({
            targetType: "weapon",
        });

    const result =
        performRotationSweep(
            scenario,
        );

    assert.equal(
        result.contactObserved,

        true,

        "No weapon-to-weapon rotational contact was observed",
    );

    assert.ok(
        result.maximumDisplacement > 0.01,

        "The opposing weapon owner was not physically displaced",
    );
});

test("melee weapons settle toward aim after an obstruction is removed", () => {
    const scenario =
        createScenario({
            targetType: "human",
        });

    const result =
        performRotationSweep(
            scenario,
        );

    assert.equal(
        result.contactObserved,

        true,
    );

    // Remove the obstruction.
    scenario.world.destroyBody(
        scenario.targetBody,
    );

    scenario.target = null;

    scenario.targetBody = null;

    scenario.targetCategory = null;

    const finalAim = 16384;

    for (let tick = 0; tick < 100; tick++) {
        advanceScenario(
            scenario,

            finalAim,
        );

        assertFiniteBodyState(
            scenario.attacker.body,
        );
    }

    assert.ok(
        getAimError(
            scenario.attacker,
        ) < 0.05,

        "The weapon failed to settle toward its requested aim",
    );

    assert.ok(
        Math.abs(
            scenario.attacker.body
                .getAngularVelocity(),
        ) < 0.1,

        "The weapon continued rotating after settling",
    );

    let weaponFixtureCount = 0;

    for (
        let fixture =
            scenario.attacker.body
                .getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        if (
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.MELEE_WEAPON
        ) {
            weaponFixtureCount++;

            assert.equal(
                fixture.isSensor(),

                false,
            );
        }
    }

    assert.equal(
        weaponFixtureCount,

        1,

        "The player must retain exactly one solid weapon fixture",
    );
});

test("rotational melee collisions reproduce deterministic physics results", () => {
    const first =
        createScenario({
            targetType: "weapon",

            heightBonus: 30,
        });

    const second =
        createScenario({
            targetType: "weapon",

            heightBonus: 30,
        });

    let contactObserved = false;

    for (let tick = 0; tick <= 128; tick++) {
        const aim =
            49152 +
            tick * 512;

        advanceScenario(
            first,

            aim,
        );

        advanceScenario(
            second,

            aim,
        );

        for (
            const role of ["attacker", "target"]
        ) {
            const bodyA =
                first[role].body;

            const bodyB =
                second[role].body;

            const positionA =
                bodyA.getPosition();

            const positionB =
                bodyB.getPosition();

            const velocityA =
                bodyA.getLinearVelocity();

            const velocityB =
                bodyB.getLinearVelocity();

            const valuesA = [
                positionA.x,

                positionA.y,

                velocityA.x,

                velocityA.y,

                bodyA.getAngle(),

                bodyA.getAngularVelocity(),
            ];

            const valuesB = [
                positionB.x,

                positionB.y,

                velocityB.x,

                velocityB.y,

                bodyB.getAngle(),

                bodyB.getAngularVelocity(),
            ];

            assertFiniteBodyState(bodyA);

            assertFiniteBodyState(bodyB);

            for (
                let index = 0;

                index < valuesA.length;

                index++
            ) {
                assert.ok(
                    Math.abs(
                        valuesA[index] -
                            valuesB[index],
                    ) < 1e-8,

                    `Physics mismatch at tick ${tick}, role ${role}, value ${index}`,
                );
            }
        }

        const firstContact =
            hasWeaponContact(first);

        const secondContact =
            hasWeaponContact(second);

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

        "The deterministic replay did not exercise weapon collision",
    );
});