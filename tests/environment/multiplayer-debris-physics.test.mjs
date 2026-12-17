import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createTestPhysicsWorld,
} from "../../scripts/lib/test-physics-world.mjs";

import {
    createPushingLab,
} from "../../scripts/lib/pushing-lab.mjs";

import {
    createEnvironmentBodies,
} from "../../src/physics/object-physics.ts";

import {
    getObjectDefinition,
} from "../../src/environment/object-registry.ts";

import {
    createEnvironmentRenderObjects,
} from "../../src/environment/object-render-state.ts";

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

import {
    createHiddenItemSlots,

    isHiddenItemCovered,

    updateHiddenItemCoverage,

    getExposedHiddenItemSlots,
} from "../../src/loot/hidden-item-slots.ts";

import {
    assertFiniteDebrisPose,

    assertDebrisMovedInDirection,

    assertMatchingDebrisPoses,
} from "../browser/helpers/multiplayer-physics-assertions.mjs";


const SCALE = 30;

const TICK_RATE = 20;

const PUSH_SPEED = 2;

const MAX_TICKS = 300;

const WEAPON_ID = "katana";

const HEIGHT_BONUS = 30;

const HUMAN_DEFINITION =
    getCharacterDefinition("human");

const HUMAN_RADIUS =
    HUMAN_DEFINITION.collisionRadius / SCALE;

const ROTATIONAL_AIM_UNITS = 65536;

const ROTATIONAL_INITIAL_AIM = 49152;

const ROTATIONAL_AIM_INCREMENT = 512;

const ROTATIONAL_SWEEP_TICKS = 64;

const ROTATIONAL_SETTLING_TICKS = 20;

const ROTATIONAL_KATANA_BASE_LENGTH =
    72 / SCALE;

const ROTATIONAL_POSITION_EPSILON = 0.01;

const ROTATIONAL_ANGLE_EPSILON = 0.01;

const RELEASE_SINGLE_PLAYER_TICKS = 120;

const RELEASE_RETREAT_TICKS = 60;

const RELEASE_MAX_SETTLING_TICKS = 600;

const RELEASE_REQUIRED_STABLE_TICKS = 20;

const RELEASE_POST_SETTLING_TICKS = 60;

const RELEASE_LINEAR_SPEED_EPSILON = 0.01;

const RELEASE_ANGULAR_SPEED_EPSILON = 0.01;

const RELEASE_POSITION_EPSILON = 0.01;

const RELEASE_ANGLE_EPSILON = 0.01;

const MULTIPLAYER_LOOT_MAX_TICKS = 300;

const MULTIPLAYER_LOOT_STABLE_TICKS = 30;

const MULTIPLAYER_LOOT_CLEARANCE = 20;

const MULTIPLAYER_LOOT_EPSILON = 1e-6;

function readDebrisSettlingState(
    scenario,
) {
    const pose =
        readDebrisPose(
            scenario,
        );

    const velocity =
        scenario.debris
            .getLinearVelocity();

    const linearSpeed =
        Math.hypot(
            velocity.x,

            velocity.y,
        );

    const angularSpeed =
        Math.abs(
            scenario.debris
                .getAngularVelocity(),
        );

    assert.ok(
        Number.isFinite(linearSpeed),

        "Invalid debris linear speed",
    );

    assert.ok(
        Number.isFinite(angularSpeed),

        "Invalid debris angular speed",
    );

    const firstContact =
        hasMeleeDebrisContact(
            scenario.first,

            scenario.debris,
        );

    const secondContact =
        hasMeleeDebrisContact(
            scenario.second,

            scenario.debris,
        );

    const released =
        !firstContact &&
        !secondContact;

    const settled =
        released &&

        linearSpeed <=
            RELEASE_LINEAR_SPEED_EPSILON &&

        angularSpeed <=
            RELEASE_ANGULAR_SPEED_EPSILON;

    return {
        pose,

        linearSpeed,

        angularSpeed,

        firstContact,

        secondContact,

        released,

        settled,
    };
}

function normalizeRotationalAim(
    aim,
) {
    return (
        (
            aim %
            ROTATIONAL_AIM_UNITS
        ) +
        ROTATIONAL_AIM_UNITS
    ) %
    ROTATIONAL_AIM_UNITS;
}


function calculateRotationalDifference(
    firstAngle,

    secondAngle,
) {
    const difference =
        secondAngle -
        firstAngle;

    return Math.abs(
        Math.atan2(
            Math.sin(difference),

            Math.cos(difference),
        ),
    );
}


function readPhysicalBodyState(
    body,
) {
    const position =
        body.getPosition();

    const velocity =
        body.getLinearVelocity();

    const result = {
        x: position.x,

        y: position.y,

        angle: body.getAngle(),

        velocityX: velocity.x,

        velocityY: velocity.y,

        angularVelocity:
            body.getAngularVelocity(),
    };

    for (
        const [property, value] of
            Object.entries(result)
    ) {
        assert.ok(
            Number.isFinite(value),

            `Invalid physical ${property}: ${value}`,
        );
    }

    return result;
}

function resolveEligibleDefinition(
    mapId,

    gid,
) {
    const definition =
        getObjectDefinition(
            mapId,

            gid,
        );

    if (!definition) {
        return undefined;
    }

    return {
        ...definition,

        lootEligible: true,
    };
}


function createSharedDebrisFixture() {
    const lab =
        createPushingLab();

    const slots =
        createHiddenItemSlots(
            lab.environment,

            resolveEligibleDefinition,
        );

    const slot =
        Object.values(slots)[0];

    assert.ok(
        slot,

        "No environmental test object found",
    );

    const environment =
        structuredClone(
            lab.environment,
        );

    // Keep only the shared environmental object
    // so other debris cannot affect the test.
    for (const [key, object] of
        Object.entries(environment)
    ) {
        if (
            key !== slot.sourceObjectId &&

            object.id !== slot.sourceObjectId
        ) {
            delete environment[key];

            continue;
        }

        object.body = null;
    }

    assert.equal(
        Object.keys(environment).length,

        1,
    );

    const {
        world,

        geometry: pl,
    } = createTestPhysicsWorld();

    createEnvironmentBodies(
        world,

        pl,

        environment,

        SCALE,

        resolveEligibleDefinition,
    );

    const objects =
        createEnvironmentRenderObjects(
            environment,

            world,

            SCALE,
        );

    const sourceObject =
        objects.find(
            object =>
                object.id ===
                slot.sourceObjectId,
        );

    assert.ok(
        sourceObject,

        "Shared debris render state missing",
    );

    const debris =
        world.bodyOf(
            sourceObject.bodyId,
        );

    assert.ok(
        debris,

        "Shared debris physics body missing",
    );

    return {
        world,

        pl,

        environment,

        sourceObject,

        debris,
    };
}

function createArmedHuman(
    scenario,

    {
        x,

        y,

        spawnSlot,

        aim = 49152,

        weaponId = WEAPON_ID,

        heightBonus = HEIGHT_BONUS,
    },
) {
    const {
        world,

        pl,
    } = scenario;

    const body =
        world.createBody({
            type: "dynamic",

            position:
                pl.Vec2(x, y),

            angle:
                aim * Math.PI * 2 / 65536,

            fixedRotation: true,

            linearDamping: 0,

            bullet: false,
        });

    body.createFixture(
        pl.Circle(HUMAN_RADIUS),

        {
            density:
                HUMAN_DEFINITION.density,

            friction: 0.2,

            restitution: 0,

            ...getPlayerCollisionFilter(
                "human",

                true,
            ),
        },
    );

    const player =
        createCharacterPlayerState(
            world.idOf(body),

            spawnSlot,

            "human",
        );

    player.aim = aim;

    synchronizeMeleePhysics(
        body,

        pl,

        player,

        true,

        weaponId,

        heightBonus,

        SCALE,

        TICK_RATE,
    );

    return {
        body,

        player,

        weaponId,

        heightBonus,
    };
}

function createCombinedPushingScenario({
    includeFirst = true,

    includeSecond = true,
} = {}) {
    const scenario =
        createSharedDebrisFixture();

    const center =
        scenario.debris.getPosition();

    const halfHeight =
        scenario.sourceObject.collisionHeight /
        (2 * SCALE);

    const horizontalOffset =
        HUMAN_RADIUS + 0.05;

    const startY =
        center.y +
        halfHeight +
        6;

    const first =
        includeFirst
            ? createArmedHuman(
                scenario,

                {
                    x:
                        center.x -
                        horizontalOffset,

                    y: startY,

                    spawnSlot: 0,
                },
            )
            : null;

    const second =
        includeSecond
            ? createArmedHuman(
                scenario,

                {
                    x:
                        center.x +
                        horizontalOffset,

                    y: startY,

                    spawnSlot: 1,
                },
            )
            : null;

    return {
        ...scenario,

        first,

        second,
    };
}

function createOpposingPushingScenario({
    includeFirst = true,

    includeSecond = true,
} = {}) {
    const scenario =
        createSharedDebrisFixture();

    const center =
        scenario.debris.getPosition();

    const halfWidth =
        scenario.sourceObject.collisionWidth /
        (2 * SCALE);

    const horizontalDistance =
        halfWidth + 6;

    const first =
        includeFirst
            ? createArmedHuman(
                scenario,

                {
                    x:
                        center.x -
                        horizontalDistance,

                    y: center.y,

                    spawnSlot: 0,

                    aim: 0,
                },
            )
            : null;

    const second =
        includeSecond
            ? createArmedHuman(
                scenario,

                {
                    x:
                        center.x +
                        horizontalDistance,

                    y: center.y,

                    spawnSlot: 1,

                    aim: 32768,
                },
            )
            : null;

    return {
        ...scenario,

        first,

        second,
    };
}

function createPerpendicularPushingScenario({
    includeFirst = true,

    includeSecond = true,
} = {}) {
    const scenario =
        createSharedDebrisFixture();

    const center =
        scenario.debris.getPosition();

    const halfWidth =
        scenario.sourceObject.collisionWidth /
        (2 * SCALE);

    const halfHeight =
        scenario.sourceObject.collisionHeight /
        (2 * SCALE);

    const horizontalDistance =
        halfWidth + 6;

    const verticalDistance =
        halfHeight + 6;

    // Player A approaches from the left.
    const first =
        includeFirst
            ? createArmedHuman(
                scenario,

                {
                    x:
                        center.x -
                        horizontalDistance,

                    y: center.y,

                    spawnSlot: 0,

                    aim: 0,
                },
            )
            : null;

    // Player B approaches from below.
    const second =
        includeSecond
            ? createArmedHuman(
                scenario,

                {
                    x: center.x,

                    y:
                        center.y +
                        verticalDistance,

                    spawnSlot: 1,

                    aim: 49152,
                },
            )
            : null;

    return {
        ...scenario,

        first,

        second,
    };
}

function createRotationalPushingScenario({
    includeFirst = true,

    includeSecond = true,

    heightBonus = HEIGHT_BONUS,
} = {}) {
    const scenario =
        createSharedDebrisFixture();

    const center =
        scenario.debris.getPosition();

    const halfWidth =
        scenario.sourceObject.collisionWidth /
        (2 * SCALE);

    const horizontalDistance =
        halfWidth +
        HUMAN_RADIUS +
        ROTATIONAL_KATANA_BASE_LENGTH / 2;

    // Position the players slightly above
    // the debris center so their weapons
    // sweep across its upper corners.
    const startY =
        center.y - 0.65;

    const first =
        includeFirst
            ? createArmedHuman(
                scenario,

                {
                    x:
                        center.x -
                        horizontalDistance,

                    y: startY,

                    spawnSlot: 0,

                    aim:
                        ROTATIONAL_INITIAL_AIM,

                    heightBonus,
                },
            )
            : null;

    const second =
        includeSecond
            ? createArmedHuman(
                scenario,

                {
                    x:
                        center.x +
                        horizontalDistance,

                    y: startY,

                    spawnSlot: 1,

                    aim:
                        ROTATIONAL_INITIAL_AIM,

                    heightBonus,
                },
            )
            : null;

    return {
        ...scenario,

        first,

        second,
    };
}

function hasMeleeDebrisContact(
    armedHuman,

    debris,
) {
    if (!armedHuman) {
        return false;
    }

    for (
        let edge =
            armedHuman.body.getContactList();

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
                armedHuman.body &&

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
                armedHuman.body &&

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

function readDebrisPose(
    scenario,
) {
    const position =
        scenario.debris.getPosition();

    const pose = {
        x: position.x,

        y: position.y,

        angle:
            scenario.debris.getAngle(),
    };

    assertFiniteDebrisPose(pose);

    return pose;
}


function updateArmedHuman(
    scenario,

    armedHuman,

    movementX,

    movementY,
) {
    if (!armedHuman) {
        return;
    }

    synchronizeMeleePhysics(
        armedHuman.body,

        scenario.pl,

        armedHuman.player,

        true,

        armedHuman.weaponId,

        armedHuman.heightBonus,

        SCALE,

        TICK_RATE,
    );

    armedHuman.body.setLinearVelocity(
        scenario.pl.Vec2(
            movementX,

            movementY,
        ),
    );
}


function advanceScenario(
    scenario,

    firstMovement = [0, -PUSH_SPEED],

    secondMovement = [0, -PUSH_SPEED],
) {
    updateArmedHuman(
        scenario,

        scenario.first,

        firstMovement[0],

        firstMovement[1],
    );

    updateArmedHuman(
        scenario,

        scenario.second,

        secondMovement[0],

        secondMovement[1],
    );

    // Both players' movements are applied
    // before advancing the shared physics world.
    scenario.world.step(
        1 / TICK_RATE,

        8,

        3,
    );

    return {
        pose:
            readDebrisPose(
                scenario,
            ),

        firstContact:
            hasMeleeDebrisContact(
                scenario.first,

                scenario.debris,
            ),

        secondContact:
            hasMeleeDebrisContact(
                scenario.second,

                scenario.debris,
            ),
    };
}

function runCombinedPushing(
    options = {},
) {
    const scenario =
        createCombinedPushingScenario(
            options,
        );

    const initialPose =
        readDebrisPose(
            scenario,
        );

    let firstContactTicks = 0;

    let secondContactTicks = 0;

    let simultaneousContactTicks = 0;

    let simultaneousNorthwardMovement = 0;

    let previousPose = initialPose;

    const trace = [];

    for (
        let tick = 0;

        tick < MAX_TICKS;

        tick++
    ) {
        const result =
            advanceScenario(
                scenario,
            );

        if (result.firstContact) {
            firstContactTicks++;
        }

        if (result.secondContact) {
            secondContactTicks++;
        }

        if (
            result.firstContact &&

            result.secondContact
        ) {
            simultaneousContactTicks++;

            simultaneousNorthwardMovement +=
                previousPose.y -
                result.pose.y;
        }

        trace.push({
            tick,

            pose: result.pose,

            firstContact:
                result.firstContact,

            secondContact:
                result.secondContact,
        });

        previousPose =
            result.pose;
    }

    return {
        initialPose,

        finalPose:
            readDebrisPose(
                scenario,
            ),

        firstContactTicks,

        secondContactTicks,

        simultaneousContactTicks,

        simultaneousNorthwardMovement,

        trace,
    };
}

function runOpposingPushing(
    options = {},
) {
    const scenario =
        createOpposingPushingScenario(
            options,
        );

    const initialPose =
        readDebrisPose(
            scenario,
        );

    let firstContactTicks = 0;

    let secondContactTicks = 0;

    let simultaneousContactTicks = 0;

    let maximumDisplacement = 0;

    let maximumSpeed = 0;

    let maximumAngularSpeed = 0;

    const trace = [];

    for (
        let tick = 0;

        tick < MAX_TICKS;

        tick++
    ) {
        const result =
            advanceScenario(
                scenario,

                [PUSH_SPEED, 0],

                [-PUSH_SPEED, 0],
            );

        if (result.firstContact) {
            firstContactTicks++;
        }

        if (result.secondContact) {
            secondContactTicks++;
        }

        if (
            result.firstContact &&

            result.secondContact
        ) {
            simultaneousContactTicks++;
        }

        const displacement =
            Math.hypot(
                result.pose.x -
                    initialPose.x,

                result.pose.y -
                    initialPose.y,
            );

        const velocity =
            scenario.debris
                .getLinearVelocity();

        const speed =
            Math.hypot(
                velocity.x,

                velocity.y,
            );

        const angularSpeed =
            Math.abs(
                scenario.debris
                    .getAngularVelocity(),
            );

        assert.ok(
            Number.isFinite(displacement),

            `Invalid debris displacement at tick ${tick}`,
        );

        assert.ok(
            Number.isFinite(speed),

            `Invalid debris speed at tick ${tick}`,
        );

        assert.ok(
            Number.isFinite(angularSpeed),

            `Invalid debris angular speed at tick ${tick}`,
        );

        maximumDisplacement =
            Math.max(
                maximumDisplacement,

                displacement,
            );

        maximumSpeed =
            Math.max(
                maximumSpeed,

                speed,
            );

        maximumAngularSpeed =
            Math.max(
                maximumAngularSpeed,

                angularSpeed,
            );

        trace.push({
            tick,

            pose: result.pose,

            velocity: {
                x: velocity.x,

                y: velocity.y,
            },

            angularSpeed,

            firstContact:
                result.firstContact,

            secondContact:
                result.secondContact,
        });
    }

    const finalPose =
        readDebrisPose(
            scenario,
        );

    return {
        initialPose,

        finalPose,

        firstContactTicks,

        secondContactTicks,

        simultaneousContactTicks,

        maximumDisplacement,

        maximumSpeed,

        maximumAngularSpeed,

        netDisplacement:
            Math.hypot(
                finalPose.x -
                    initialPose.x,

                finalPose.y -
                    initialPose.y,
            ),

        trace,
    };
}

function runPerpendicularPushing(
    options = {},
) {
    const scenario =
        createPerpendicularPushingScenario(
            options,
        );

    const initialPose =
        readDebrisPose(
            scenario,
        );

    let previousPose =
        initialPose;

    let firstContactTicks = 0;

    let secondContactTicks = 0;

    let simultaneousContactTicks = 0;

    let simultaneousEastwardMovement = 0;

    let simultaneousNorthwardMovement = 0;

    let maximumDisplacement = 0;

    let maximumSpeed = 0;

    let maximumAngularSpeed = 0;

    const trace = [];

    for (
        let tick = 0;

        tick < MAX_TICKS;

        tick++
    ) {
        const result =
            advanceScenario(
                scenario,

                [PUSH_SPEED, 0],

                [0, -PUSH_SPEED],
            );

        if (result.firstContact) {
            firstContactTicks++;
        }

        if (result.secondContact) {
            secondContactTicks++;
        }

        const deltaX =
            result.pose.x -
            previousPose.x;

        const deltaY =
            result.pose.y -
            previousPose.y;

        if (
            result.firstContact &&

            result.secondContact
        ) {
            simultaneousContactTicks++;

            simultaneousEastwardMovement +=
                deltaX;

            simultaneousNorthwardMovement -=
                deltaY;
        }

        const displacement =
            Math.hypot(
                result.pose.x -
                    initialPose.x,

                result.pose.y -
                    initialPose.y,
            );

        const velocity =
            scenario.debris
                .getLinearVelocity();

        const speed =
            Math.hypot(
                velocity.x,

                velocity.y,
            );

        const angularSpeed =
            Math.abs(
                scenario.debris
                    .getAngularVelocity(),
            );

        assertFiniteDebrisPose(
            result.pose,
        );

        assert.ok(
            Number.isFinite(speed),

            `Invalid debris speed at tick ${tick}`,
        );

        assert.ok(
            Number.isFinite(angularSpeed),

            `Invalid debris angular speed at tick ${tick}`,
        );

        maximumDisplacement =
            Math.max(
                maximumDisplacement,

                displacement,
            );

        maximumSpeed =
            Math.max(
                maximumSpeed,

                speed,
            );

        maximumAngularSpeed =
            Math.max(
                maximumAngularSpeed,

                angularSpeed,
            );

        trace.push({
            tick,

            pose: result.pose,

            velocity: {
                x: velocity.x,

                y: velocity.y,
            },

            angularSpeed,

            firstContact:
                result.firstContact,

            secondContact:
                result.secondContact,
        });

        previousPose =
            result.pose;
    }

    const finalPose =
        readDebrisPose(
            scenario,
        );

    return {
        initialPose,

        finalPose,

        firstContactTicks,

        secondContactTicks,

        simultaneousContactTicks,

        simultaneousEastwardMovement,

        simultaneousNorthwardMovement,

        maximumDisplacement,

        maximumSpeed,

        maximumAngularSpeed,

        eastwardDisplacement:
            finalPose.x -
            initialPose.x,

        northwardDisplacement:
            initialPose.y -
            finalPose.y,

        netDisplacement:
            Math.hypot(
                finalPose.x -
                    initialPose.x,

                finalPose.y -
                    initialPose.y,
            ),

        trace,
    };
}

function runRotationalPushing({
    includeFirst = true,

    includeSecond = true,

    rotateFirst = true,

    rotateSecond = true,

    heightBonus = HEIGHT_BONUS,
} = {}) {
    const scenario =
        createRotationalPushingScenario({
            includeFirst,

            includeSecond,

            heightBonus,
        });

    const initialPose =
        readDebrisPose(
            scenario,
        );

    let previousPose =
        initialPose;

    let firstContactTicks = 0;

    let secondContactTicks = 0;

    let simultaneousContactTicks = 0;

    let simultaneousMotionTicks = 0;

    let maximumDisplacement = 0;

    let maximumRotation = 0;

    let maximumSpeed = 0;

    let maximumAngularSpeed = 0;

    const trace = [];

    const totalTicks =
        ROTATIONAL_SWEEP_TICKS +
        ROTATIONAL_SETTLING_TICKS;

    for (
        let tick = 1;

        tick <= totalTicks;

        tick++
    ) {
        const sweepTick =
            Math.min(
                tick,

                ROTATIONAL_SWEEP_TICKS,
            );

        const aimOffset =
            sweepTick *
            ROTATIONAL_AIM_INCREMENT;

        // Player A rotates clockwise.
        if (scenario.first) {
            scenario.first.player.aim =
                normalizeRotationalAim(
                    ROTATIONAL_INITIAL_AIM +
                    (
                        rotateFirst
                            ? aimOffset
                            : 0
                    ),
                );
        }

        // Player B rotates counterclockwise.
        if (scenario.second) {
            scenario.second.player.aim =
                normalizeRotationalAim(
                    ROTATIONAL_INITIAL_AIM -
                    (
                        rotateSecond
                            ? aimOffset
                            : 0
                    ),
                );
        }

        // Neither player receives voluntary
        // translational movement.
        const result =
            advanceScenario(
                scenario,

                [0, 0],

                [0, 0],
            );

        if (result.firstContact) {
            firstContactTicks++;
        }

        if (result.secondContact) {
            secondContactTicks++;
        }

        const stepDisplacement =
            Math.hypot(
                result.pose.x -
                    previousPose.x,

                result.pose.y -
                    previousPose.y,
            );

        const stepRotation =
            calculateRotationalDifference(
                previousPose.angle,

                result.pose.angle,
            );

        if (
            result.firstContact &&
            result.secondContact
        ) {
            simultaneousContactTicks++;

            if (
                stepDisplacement > 1e-6 ||

                stepRotation > 1e-6
            ) {
                simultaneousMotionTicks++;
            }
        }

        const displacement =
            Math.hypot(
                result.pose.x -
                    initialPose.x,

                result.pose.y -
                    initialPose.y,
            );

        const rotation =
            calculateRotationalDifference(
                initialPose.angle,

                result.pose.angle,
            );

        const debrisState =
            readPhysicalBodyState(
                scenario.debris,
            );

        const speed =
            Math.hypot(
                debrisState.velocityX,

                debrisState.velocityY,
            );

        maximumDisplacement =
            Math.max(
                maximumDisplacement,

                displacement,
            );

        maximumRotation =
            Math.max(
                maximumRotation,

                rotation,
            );

        maximumSpeed =
            Math.max(
                maximumSpeed,

                speed,
            );

        maximumAngularSpeed =
            Math.max(
                maximumAngularSpeed,

                Math.abs(
                    debrisState.angularVelocity,
                ),
            );

        const firstState =
            scenario.first
                ? readPhysicalBodyState(
                    scenario.first.body,
                )
                : null;

        const secondState =
            scenario.second
                ? readPhysicalBodyState(
                    scenario.second.body,
                )
                : null;

        trace.push({
            tick,

            firstAim:
                scenario.first?.player.aim ??
                null,

            secondAim:
                scenario.second?.player.aim ??
                null,

            firstMovement: [0, 0],

            secondMovement: [0, 0],

            firstContact:
                result.firstContact,

            secondContact:
                result.secondContact,

            debris:
                debrisState,

            first:
                firstState,

            second:
                secondState,
        });

        previousPose =
            result.pose;
    }

    return {
        initialPose,

        finalPose:
            readDebrisPose(
                scenario,
            ),

        firstContactTicks,

        secondContactTicks,

        simultaneousContactTicks,

        simultaneousMotionTicks,

        maximumDisplacement,

        maximumRotation,

        maximumSpeed,

        maximumAngularSpeed,

        trace,
    };
}

function runPlayerReleaseScenario({
    releaseFirst = true,
} = {}) {
    const scenario =
        createCombinedPushingScenario();

    const initialPose =
        readDebrisPose(
            scenario,
        );

    const trace = [];

    function advance(
        phase,

        firstMovement,

        secondMovement,
    ) {
        advanceScenario(
            scenario,

            firstMovement,

            secondMovement,
        );

        const state =
            readDebrisSettlingState(
                scenario,
            );

        trace.push({
            tick: trace.length + 1,

            phase,

            firstMovement:
                [...firstMovement],

            secondMovement:
                [...secondMovement],

            ...state,
        });

        return state;
    }

    const push =
        [0, -PUSH_SPEED];

    const retreat =
        [0, PUSH_SPEED];

    const idle =
        [0, 0];


    // PHASE 1:
    // Both players establish simultaneous contact.

    let combinedContactObserved = false;

    let combinedContactTicks = 0;

    for (
        let tick = 0;

        tick < MAX_TICKS;

        tick++
    ) {
        const state =
            advance(
                "combined-pushing",

                push,

                push,
            );

        if (
            state.firstContact &&
            state.secondContact
        ) {
            combinedContactObserved =
                true;

            combinedContactTicks++;
        }

        const northwardMovement =
            initialPose.y -
            state.pose.y;

        if (
            state.firstContact &&

            state.secondContact &&

            northwardMovement >
                RELEASE_POSITION_EPSILON
        ) {
            break;
        }
    }

    assert.ok(
        combinedContactObserved,

        "Both players failed to contact debris",
    );

    const combinedPose =
        readDebrisPose(
            scenario,
        );

    assertDebrisMovedInDirection(
        initialPose,

        combinedPose,

        0,

        -1,

        RELEASE_POSITION_EPSILON,
    );


    // PHASE 2:
    // One player retreats.
    // The other continues pushing.

    let releasedPlayerSeparated =
        false;

    let singlePlayerContactTicks = 0;

    let singlePlayerNorthwardMovement =
        0;

    let previousPose =
        combinedPose;

    for (
        let tick = 0;

        tick < RELEASE_SINGLE_PLAYER_TICKS;

        tick++
    ) {
        const releasedMovement =
            tick < RELEASE_RETREAT_TICKS
                ? retreat
                : idle;

        const state =
            advance(
                "single-player-pushing",

                releaseFirst
                    ? releasedMovement
                    : push,

                releaseFirst
                    ? push
                    : releasedMovement,
            );

        const releasedContact =
            releaseFirst
                ? state.firstContact
                : state.secondContact;

        const activeContact =
            releaseFirst
                ? state.secondContact
                : state.firstContact;

        if (!releasedContact) {
            releasedPlayerSeparated =
                true;
        }

        if (
            !releasedContact &&
            activeContact
        ) {
            singlePlayerContactTicks++;

            singlePlayerNorthwardMovement +=
                previousPose.y -
                state.pose.y;
        }

        previousPose =
            state.pose;
    }

    const singlePlayerPose =
        readDebrisPose(
            scenario,
        );


    // PHASE 3:
    // Both players retreat from the debris.

    for (
        let tick = 0;

        tick < RELEASE_RETREAT_TICKS;

        tick++
    ) {
        advance(
            "both-retreating",

            retreat,

            retreat,
        );
    }

    const releaseState =
        readDebrisSettlingState(
            scenario,
        );

    assert.ok(
        releaseState.released,

        "Both weapons must separate from debris",
    );


    // PHASE 4:
    // Both players remain idle.
    // Allow ordinary physics to settle debris.

    let stableTicks = 0;

    let settlingTicks = 0;

    let settled = false;

    let settledState = null;

    for (
        let tick = 0;

        tick < RELEASE_MAX_SETTLING_TICKS;

        tick++
    ) {
        const state =
            advance(
                "settling",

                idle,

                idle,
            );

        settlingTicks =
            tick + 1;

        if (state.settled) {
            stableTicks++;
        } else {
            stableTicks = 0;
        }

        if (
            stableTicks >=
                RELEASE_REQUIRED_STABLE_TICKS
        ) {
            settled = true;

            settledState = state;

            break;
        }
    }

    assert.ok(
        settled,

        `Debris failed to settle within ` +
        `${RELEASE_MAX_SETTLING_TICKS} ticks`,
    );


    // PHASE 5:
    // Verify that settled debris remains stable.

    let maximumPostSettlingDisplacement =
        0;

    let maximumPostSettlingRotation =
        0;

    let postSettlingStableTicks = 0;

    for (
        let tick = 0;

        tick < RELEASE_POST_SETTLING_TICKS;

        tick++
    ) {
        const state =
            advance(
                "post-settling",

                idle,

                idle,
            );

        const displacement =
            Math.hypot(
                state.pose.x -
                    settledState.pose.x,

                state.pose.y -
                    settledState.pose.y,
            );

        const rotation =
            calculateRotationalDifference(
                settledState.pose.angle,

                state.pose.angle,
            );

        maximumPostSettlingDisplacement =
            Math.max(
                maximumPostSettlingDisplacement,

                displacement,
            );

        maximumPostSettlingRotation =
            Math.max(
                maximumPostSettlingRotation,

                rotation,
            );

        if (state.settled) {
            postSettlingStableTicks++;
        }
    }

    const finalState =
        readDebrisSettlingState(
            scenario,
        );

    return {
        releaseFirst,

        initialPose,

        combinedPose,

        singlePlayerPose,

        combinedContactTicks,

        releasedPlayerSeparated,

        singlePlayerContactTicks,

        singlePlayerNorthwardMovement,

        releaseState,

        settlingTicks,

        settled,

        settledState,

        finalState,

        maximumPostSettlingDisplacement,

        maximumPostSettlingRotation,

        postSettlingStableTicks,

        trace,
    };
}

test("first human independently pushes shared debris north", () => {
    const result =
        runCombinedPushing({
            includeFirst: true,

            includeSecond: false,
        });

    assert.ok(
        result.firstContactTicks > 0,

        "Player A never made melee contact",
    );

    assert.equal(
        result.secondContactTicks,

        0,
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        0,

        -1,

        0.01,
    );
});

test("second human independently pushes shared debris north", () => {
    const result =
        runCombinedPushing({
            includeFirst: false,

            includeSecond: true,
        });

    assert.ok(
        result.secondContactTicks > 0,

        "Player B never made melee contact",
    );

    assert.equal(
        result.firstContactTicks,

        0,
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        0,

        -1,

        0.01,
    );
});

test("two humans make simultaneous melee contact with shared debris", () => {
    const result =
        runCombinedPushing();

    assert.ok(
        result.firstContactTicks > 0,

        "Player A never contacted debris",
    );

    assert.ok(
        result.secondContactTicks > 0,

        "Player B never contacted debris",
    );

    assert.ok(
        result.simultaneousContactTicks > 0,

        "Players never contacted debris during the same tick",
    );
});

test("simultaneous melee pushing moves shared debris northward", () => {
    const result =
        runCombinedPushing();

    assert.ok(
        result.simultaneousContactTicks > 0,
    );

    assert.ok(
        result.simultaneousNorthwardMovement >
            0.001,

        "Debris did not move north during simultaneous contact",
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        0,

        -1,

        0.01,
    );
});

test("shared debris remains stationary without player interaction", () => {
    const result =
        runCombinedPushing({
            includeFirst: false,

            includeSecond: false,
        });

    assert.equal(
        result.firstContactTicks,

        0,
    );

    assert.equal(
        result.secondContactTicks,

        0,
    );

    assert.equal(
        result.simultaneousContactTicks,

        0,
    );

    assertMatchingDebrisPoses(
        result.initialPose,

        result.finalPose,
    );
});

test("simultaneous debris pushing produces deterministic physics traces", () => {
    const first =
        runCombinedPushing();

    const second =
        runCombinedPushing();

    assert.ok(
        first.simultaneousContactTicks > 0,
    );

    assert.equal(
        first.trace.length,

        MAX_TICKS,
    );

    assert.equal(
        second.trace.length,

        MAX_TICKS,
    );

    assert.deepEqual(
        first.trace,

        second.trace,
    );

    assertMatchingDebrisPoses(
        first.finalPose,

        second.finalPose,
    );
});

test("first human independently pushes opposing debris east", () => {
    const result =
        runOpposingPushing({
            includeFirst: true,

            includeSecond: false,
        });

    assert.ok(
        result.firstContactTicks > 0,

        "Player A never contacted debris",
    );

    assert.equal(
        result.secondContactTicks,

        0,
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        1,

        0,

        0.01,
    );
});

test("second human independently pushes opposing debris west", () => {
    const result =
        runOpposingPushing({
            includeFirst: false,

            includeSecond: true,
        });

    assert.ok(
        result.secondContactTicks > 0,

        "Player B never contacted debris",
    );

    assert.equal(
        result.firstContactTicks,

        0,
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        -1,

        0,

        0.01,
    );
});

test("opposing humans simultaneously contact the same debris body", () => {
    const result =
        runOpposingPushing();

    assert.ok(
        result.firstContactTicks > 0,

        "Player A never made melee contact",
    );

    assert.ok(
        result.secondContactTicks > 0,

        "Player B never made melee contact",
    );

    assert.ok(
        result.simultaneousContactTicks > 0,

        "Opposing melee contacts never occurred simultaneously",
    );
});

test("opposing melee forces reduce net debris displacement", () => {
    const firstOnly =
        runOpposingPushing({
            includeFirst: true,

            includeSecond: false,
        });

    const secondOnly =
        runOpposingPushing({
            includeFirst: false,

            includeSecond: true,
        });

    const opposing =
        runOpposingPushing();

    assert.ok(
        firstOnly.firstContactTicks > 0,
    );

    assert.ok(
        secondOnly.secondContactTicks > 0,
    );

    assert.ok(
        opposing.simultaneousContactTicks > 0,
    );

    const referenceDisplacement =
        Math.min(
            firstOnly.netDisplacement,

            secondOnly.netDisplacement,
        );

    assert.ok(
        referenceDisplacement > 0.01,

        "Independent pushing controls did not move debris",
    );

    assert.ok(
        opposing.netDisplacement <
            referenceDisplacement,

        `Opposing forces failed to reduce displacement. ` +
        `First only: ${firstOnly.netDisplacement}, ` +
        `Second only: ${secondOnly.netDisplacement}, ` +
        `Opposing: ${opposing.netDisplacement}`,
    );
});test("opposing melee forces reduce net debris displacement", () => {
    const firstOnly =
        runOpposingPushing({
            includeFirst: true,

            includeSecond: false,
        });

    const secondOnly =
        runOpposingPushing({
            includeFirst: false,

            includeSecond: true,
        });

    const opposing =
        runOpposingPushing();

    assert.ok(
        firstOnly.firstContactTicks > 0,
    );

    assert.ok(
        secondOnly.secondContactTicks > 0,
    );

    assert.ok(
        opposing.simultaneousContactTicks > 0,
    );

    const referenceDisplacement =
        Math.min(
            firstOnly.netDisplacement,

            secondOnly.netDisplacement,
        );

    assert.ok(
        referenceDisplacement > 0.01,

        "Independent pushing controls did not move debris",
    );

    assert.ok(
        opposing.netDisplacement <
            referenceDisplacement,

        `Opposing forces failed to reduce displacement. ` +
        `First only: ${firstOnly.netDisplacement}, ` +
        `Second only: ${secondOnly.netDisplacement}, ` +
        `Opposing: ${opposing.netDisplacement}`,
    );
});

test("sustained opposing melee forces preserve finite physics values", () => {
    const result =
        runOpposingPushing();

    assert.ok(
        result.simultaneousContactTicks > 0,
    );

    assert.equal(
        result.trace.length,

        MAX_TICKS,
    );

    for (const frame of result.trace) {
        assertFiniteDebrisPose(
            frame.pose,
        );

        assert.ok(
            Number.isFinite(frame.velocity.x),
        );

        assert.ok(
            Number.isFinite(frame.velocity.y),
        );

        assert.ok(
            Number.isFinite(frame.angularSpeed),
        );
    }

    assert.ok(
        Number.isFinite(
            result.maximumDisplacement,
        ),
    );

    assert.ok(
        Number.isFinite(
            result.maximumSpeed,
        ),
    );

    assert.ok(
        Number.isFinite(
            result.maximumAngularSpeed,
        ),
    );
});

test("opposing melee forces produce deterministic physics traces", () => {
    const first =
        runOpposingPushing();

    const second =
        runOpposingPushing();

    assert.ok(
        first.simultaneousContactTicks > 0,
    );

    assert.ok(
        second.simultaneousContactTicks > 0,
    );

    assert.deepEqual(
        first.trace,

        second.trace,
    );

    assert.equal(
        first.maximumDisplacement,

        second.maximumDisplacement,
    );

    assert.equal(
        first.maximumSpeed,

        second.maximumSpeed,
    );

    assert.equal(
        first.maximumAngularSpeed,

        second.maximumAngularSpeed,
    );

    assertMatchingDebrisPoses(
        first.finalPose,

        second.finalPose,
    );
});

test("opposing debris fixture remains stationary without players", () => {
    const result =
        runOpposingPushing({
            includeFirst: false,

            includeSecond: false,
        });

    assert.equal(
        result.firstContactTicks,

        0,
    );

    assert.equal(
        result.secondContactTicks,

        0,
    );

    assert.equal(
        result.simultaneousContactTicks,

        0,
    );

    assertMatchingDebrisPoses(
        result.initialPose,

        result.finalPose,
    );

    assert.ok(
        result.maximumSpeed <= 1e-6,
    );

    assert.ok(
        result.maximumAngularSpeed <= 1e-6,
    );
});

test("report opposing melee force physics diagnostics", () => {
    const first =
        runOpposingPushing({
            includeFirst: true,

            includeSecond: false,
        });

    const second =
        runOpposingPushing({
            includeFirst: false,

            includeSecond: true,
        });

    const opposing =
        runOpposingPushing();

    const results = [
        ["Player A only", first],

        ["Player B only", second],

        ["Opposing players", opposing],
    ];

    console.table(
        results.map(([scenario, result]) => ({
            scenario,

            firstContactTicks:
                result.firstContactTicks,

            secondContactTicks:
                result.secondContactTicks,

            simultaneousTicks:
                result.simultaneousContactTicks,

            displacement:
                result.netDisplacement.toFixed(4),

            maxDisplacement:
                result.maximumDisplacement.toFixed(4),

            maxSpeed:
                result.maximumSpeed.toFixed(4),

            maxAngularSpeed:
                result.maximumAngularSpeed.toFixed(4),
        })),
    );

    assert.ok(
        opposing.simultaneousContactTicks > 0,
    );
});

test("perpendicular scenario first human independently pushes east", () => {
    const result =
        runPerpendicularPushing({
            includeFirst: true,

            includeSecond: false,
        });

    assert.ok(
        result.firstContactTicks > 0,

        "Player A never made melee contact",
    );

    assert.equal(
        result.secondContactTicks,

        0,
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        1,

        0,

        0.01,
    );
});

test("perpendicular scenario second human independently pushes north", () => {
    const result =
        runPerpendicularPushing({
            includeFirst: false,

            includeSecond: true,
        });

    assert.ok(
        result.secondContactTicks > 0,

        "Player B never made melee contact",
    );

    assert.equal(
        result.firstContactTicks,

        0,
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        0,

        -1,

        0.01,
    );
});

test("perpendicular humans simultaneously contact shared debris", () => {
    const result =
        runPerpendicularPushing();

    assert.ok(
        result.firstContactTicks > 0,

        "Player A never contacted debris",
    );

    assert.ok(
        result.secondContactTicks > 0,

        "Player B never contacted debris",
    );

    assert.ok(
        result.simultaneousContactTicks > 0,

        "No simultaneous perpendicular melee contacts",
    );
});

test("perpendicular melee forces move debris along both axes", () => {
    const result =
        runPerpendicularPushing();

    assert.ok(
        result.simultaneousContactTicks > 0,
    );

    assert.ok(
        result.eastwardDisplacement > 0.01,

        `Expected eastward movement, received ` +
        `${result.eastwardDisplacement}`,
    );

    assert.ok(
        result.northwardDisplacement > 0.01,

        `Expected northward movement, received ` +
        `${result.northwardDisplacement}`,
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        1,

        -1,

        0.01,
    );
});

test("perpendicular simultaneous melee contacts produce movement along both axes", () => {
    const result =
        runPerpendicularPushing();

    assert.ok(
        result.simultaneousContactTicks > 0,
    );

    assert.ok(
        result.simultaneousEastwardMovement >
            0.001,

        `Insufficient eastward movement during ` +
        `simultaneous contact: ` +
        `${result.simultaneousEastwardMovement}`,
    );

    assert.ok(
        result.simultaneousNorthwardMovement >
            0.001,

        `Insufficient northward movement during ` +
        `simultaneous contact: ` +
        `${result.simultaneousNorthwardMovement}`,
    );
});

test("perpendicular melee forces preserve finite physics values", () => {
    const result =
        runPerpendicularPushing();

    assert.ok(
        result.simultaneousContactTicks > 0,
    );

    assert.equal(
        result.trace.length,

        MAX_TICKS,
    );

    for (const frame of result.trace) {
        assertFiniteDebrisPose(
            frame.pose,
        );

        assert.ok(
            Number.isFinite(
                frame.velocity.x,
            ),
        );

        assert.ok(
            Number.isFinite(
                frame.velocity.y,
            ),
        );

        assert.ok(
            Number.isFinite(
                frame.angularSpeed,
            ),
        );
    }

    assert.ok(
        Number.isFinite(
            result.maximumDisplacement,
        ),
    );

    assert.ok(
        Number.isFinite(
            result.maximumSpeed,
        ),
    );

    assert.ok(
        Number.isFinite(
            result.maximumAngularSpeed,
        ),
    );
});

test("perpendicular melee forces produce deterministic physics traces", () => {
    const first =
        runPerpendicularPushing();

    const second =
        runPerpendicularPushing();

    assert.ok(
        first.simultaneousContactTicks > 0,
    );

    assert.ok(
        second.simultaneousContactTicks > 0,
    );

    assert.deepEqual(
        first.trace,

        second.trace,
    );

    assert.equal(
        first.eastwardDisplacement,

        second.eastwardDisplacement,
    );

    assert.equal(
        first.northwardDisplacement,

        second.northwardDisplacement,
    );

    assertMatchingDebrisPoses(
        first.finalPose,

        second.finalPose,
    );
});

test("report perpendicular melee force physics diagnostics", () => {
    const first =
        runPerpendicularPushing({
            includeFirst: true,

            includeSecond: false,
        });

    const second =
        runPerpendicularPushing({
            includeFirst: false,

            includeSecond: true,
        });

    const combined =
        runPerpendicularPushing();

    const results = [
        ["Player A only", first],

        ["Player B only", second],

        ["Perpendicular players", combined],
    ];

    console.table(
        results.map(([scenario, result]) => ({
            scenario,

            firstContactTicks:
                result.firstContactTicks,

            secondContactTicks:
                result.secondContactTicks,

            simultaneousTicks:
                result.simultaneousContactTicks,

            eastward:
                result.eastwardDisplacement
                    .toFixed(4),

            northward:
                result.northwardDisplacement
                    .toFixed(4),

            simultaneousEast:
                result.simultaneousEastwardMovement
                    .toFixed(4),

            simultaneousNorth:
                result.simultaneousNorthwardMovement
                    .toFixed(4),

            displacement:
                result.netDisplacement
                    .toFixed(4),

            maxSpeed:
                result.maximumSpeed
                    .toFixed(4),

            maxAngularSpeed:
                result.maximumAngularSpeed
                    .toFixed(4),
        })),
    );

    assert.ok(
        combined.simultaneousContactTicks > 0,
    );
});

test("rotational first human independently moves shared debris", () => {
    const result =
        runRotationalPushing({
            includeFirst: true,

            includeSecond: false,
        });

    assert.ok(
        result.firstContactTicks > 0,

        "Player A never made rotational melee contact",
    );

    assert.equal(
        result.secondContactTicks,

        0,
    );

    assert.ok(
        result.maximumDisplacement >
            ROTATIONAL_POSITION_EPSILON ||

        result.maximumRotation >
            ROTATIONAL_ANGLE_EPSILON,

        "Player A's rotation did not move debris",
    );
});

test("rotational second human independently moves shared debris", () => {
    const result =
        runRotationalPushing({
            includeFirst: false,

            includeSecond: true,
        });

    assert.ok(
        result.secondContactTicks > 0,

        "Player B never made rotational melee contact",
    );

    assert.equal(
        result.firstContactTicks,

        0,
    );

    assert.ok(
        result.maximumDisplacement >
            ROTATIONAL_POSITION_EPSILON ||

        result.maximumRotation >
            ROTATIONAL_ANGLE_EPSILON,

        "Player B's rotation did not move debris",
    );
});

test("rotational humans simultaneously contact shared debris", () => {
    const result =
        runRotationalPushing();

    assert.ok(
        result.firstContactTicks > 0,

        "Player A never contacted debris",
    );

    assert.ok(
        result.secondContactTicks > 0,

        "Player B never contacted debris",
    );

    assert.ok(
        result.simultaneousContactTicks > 0,

        "No simultaneous rotational contacts occurred",
    );
});

test("rotational simultaneous melee contacts physically move debris", () => {
    const result =
        runRotationalPushing();

    assert.ok(
        result.simultaneousContactTicks > 0,
    );

    assert.ok(
        result.simultaneousMotionTicks > 0,

        "Debris remained stationary during simultaneous contact",
    );

    assert.ok(
        result.maximumDisplacement >
            ROTATIONAL_POSITION_EPSILON ||

        result.maximumRotation >
            ROTATIONAL_ANGLE_EPSILON,

        `Insufficient physical response. ` +
        `Displacement: ${result.maximumDisplacement}, ` +
        `Rotation: ${result.maximumRotation}`,
    );
});

test("rotational melee interaction requires no translational movement input", () => {
    const result =
        runRotationalPushing();

    assert.ok(
        result.simultaneousContactTicks > 0,
    );

    for (const frame of result.trace) {
        assert.deepEqual(
            frame.firstMovement,

            [0, 0],
        );

        assert.deepEqual(
            frame.secondMovement,

            [0, 0],
        );
    }

    assert.ok(
        result.maximumDisplacement >
            ROTATIONAL_POSITION_EPSILON ||

        result.maximumRotation >
            ROTATIONAL_ANGLE_EPSILON,
    );
});

test("rotational fixture remains stationary without aim or movement changes", () => {
    const result =
        runRotationalPushing({
            rotateFirst: false,

            rotateSecond: false,
        });

    assert.equal(
        result.firstContactTicks,

        0,

        "Player A starts in contact with debris",
    );

    assert.equal(
        result.secondContactTicks,

        0,

        "Player B starts in contact with debris",
    );

    assert.ok(
        result.maximumDisplacement <= 1e-6,
    );

    assert.ok(
        result.maximumRotation <= 1e-6,
    );

    assertMatchingDebrisPoses(
        result.initialPose,

        result.finalPose,
    );
});

test("rotational simultaneous melee interaction produces deterministic physics traces", () => {
    const first =
        runRotationalPushing();

    const second =
        runRotationalPushing();

    assert.ok(
        first.simultaneousContactTicks > 0,
    );

    assert.ok(
        second.simultaneousContactTicks > 0,
    );

    assert.equal(
        first.trace.length,

        ROTATIONAL_SWEEP_TICKS +
        ROTATIONAL_SETTLING_TICKS,
    );

    assert.deepEqual(
        first.trace,

        second.trace,
    );

    assert.equal(
        first.maximumDisplacement,

        second.maximumDisplacement,
    );

    assert.equal(
        first.maximumRotation,

        second.maximumRotation,
    );

    assert.equal(
        first.maximumSpeed,

        second.maximumSpeed,
    );

    assertMatchingDebrisPoses(
        first.finalPose,

        second.finalPose,
    );
});

test("report rotational melee physics diagnostics", () => {
    const first =
        runRotationalPushing({
            includeFirst: true,

            includeSecond: false,
        });

    const second =
        runRotationalPushing({
            includeFirst: false,

            includeSecond: true,
        });

    const combined =
        runRotationalPushing();

    const stationary =
        runRotationalPushing({
            rotateFirst: false,

            rotateSecond: false,
        });

    const results = [
        ["Player A only", first],

        ["Player B only", second],

        ["Both rotating", combined],

        ["Neither rotating", stationary],
    ];

    console.table(
        results.map(([scenario, result]) => ({
            scenario,

            firstContactTicks:
                result.firstContactTicks,

            secondContactTicks:
                result.secondContactTicks,

            simultaneousTicks:
                result.simultaneousContactTicks,

            simultaneousMotion:
                result.simultaneousMotionTicks,

            maxDisplacement:
                result.maximumDisplacement
                    .toFixed(4),

            maxRotationDegrees:
                (
                    result.maximumRotation *
                    180 / Math.PI
                ).toFixed(4),

            maxSpeed:
                result.maximumSpeed
                    .toFixed(4),

            maxAngularSpeed:
                result.maximumAngularSpeed
                    .toFixed(4),
        })),
    );

    assert.ok(
        combined.simultaneousContactTicks > 0,
    );
});

test("release first human allows second human to continue pushing debris", () => {
    const result =
        runPlayerReleaseScenario({
            releaseFirst: true,
        });

    assert.ok(
        result.combinedContactTicks > 0,
    );

    assert.equal(
        result.releasedPlayerSeparated,

        true,
    );

    assert.ok(
        result.singlePlayerContactTicks > 0,

        "Player B stopped contacting debris",
    );

    assert.ok(
        result.singlePlayerNorthwardMovement >
            RELEASE_POSITION_EPSILON,

        "Player B failed to continue moving debris",
    );
});

test("release second human allows first human to continue pushing debris", () => {
    const result =
        runPlayerReleaseScenario({
            releaseFirst: false,
        });

    assert.ok(
        result.combinedContactTicks > 0,
    );

    assert.equal(
        result.releasedPlayerSeparated,

        true,
    );

    assert.ok(
        result.singlePlayerContactTicks > 0,

        "Player A stopped contacting debris",
    );

    assert.ok(
        result.singlePlayerNorthwardMovement >
            RELEASE_POSITION_EPSILON,

        "Player A failed to continue moving debris",
    );
});

test("release both humans removes all melee debris contacts", () => {
    for (const releaseFirst of [
        true,

        false,
    ]) {
        const result =
            runPlayerReleaseScenario({
                releaseFirst,
            });

        assert.equal(
            result.releaseState.firstContact,

            false,
        );

        assert.equal(
            result.releaseState.secondContact,

            false,
        );

        assert.equal(
            result.releaseState.released,

            true,
        );

        assert.equal(
            result.finalState.released,

            true,
        );
    }
});

test("release debris linear velocity settles after both humans withdraw", () => {
    const result =
        runPlayerReleaseScenario();

    assert.equal(
        result.settled,

        true,
    );

    assert.ok(
        result.settlingTicks <=
            RELEASE_MAX_SETTLING_TICKS,
    );

    assert.ok(
        result.settledState.linearSpeed <=
            RELEASE_LINEAR_SPEED_EPSILON,
    );

    assert.ok(
        result.finalState.linearSpeed <=
            RELEASE_LINEAR_SPEED_EPSILON,
    );
});

test("release debris angular velocity settles after both humans withdraw", () => {
    const result =
        runPlayerReleaseScenario();

    assert.equal(
        result.settled,

        true,
    );

    assert.ok(
        result.settledState.angularSpeed <=
            RELEASE_ANGULAR_SPEED_EPSILON,
    );

    assert.ok(
        result.finalState.angularSpeed <=
            RELEASE_ANGULAR_SPEED_EPSILON,
    );
});

test("release settled debris remains stable without further interaction", () => {
    for (const releaseFirst of [
        true,

        false,
    ]) {
        const result =
            runPlayerReleaseScenario({
                releaseFirst,
            });

        assert.equal(
            result.postSettlingStableTicks,

            RELEASE_POST_SETTLING_TICKS,

            "Debris became unstable after settling",
        );

        assert.ok(
            result.maximumPostSettlingDisplacement <=
                RELEASE_POSITION_EPSILON,

            `Unexpected post-settling movement: ` +
            `${result.maximumPostSettlingDisplacement}`,
        );

        assert.ok(
            result.maximumPostSettlingRotation <=
                RELEASE_ANGLE_EPSILON,

            `Unexpected post-settling rotation: ` +
            `${result.maximumPostSettlingRotation}`,
        );
    }
});

test("release and debris settling produce deterministic physics traces", () => {
    for (const releaseFirst of [
        true,

        false,
    ]) {
        const first =
            runPlayerReleaseScenario({
                releaseFirst,
            });

        const second =
            runPlayerReleaseScenario({
                releaseFirst,
            });

        assert.ok(
            first.combinedContactTicks > 0,
        );

        assert.ok(
            first.singlePlayerContactTicks > 0,
        );

        assert.ok(
            first.singlePlayerNorthwardMovement >
                RELEASE_POSITION_EPSILON,
        );

        assert.equal(
            first.settled,

            true,
        );

        assert.equal(
            second.settled,

            true,
        );

        assert.equal(
            first.settlingTicks,

            second.settlingTicks,
        );

        assert.deepEqual(
            first.trace,

            second.trace,
        );

        assertMatchingDebrisPoses(
            first.finalState.pose,

            second.finalState.pose,
        );
    }
});

test("report release and debris settling physics diagnostics", () => {
    const first =
        runPlayerReleaseScenario({
            releaseFirst: true,
        });

    const second =
        runPlayerReleaseScenario({
            releaseFirst: false,
        });

    const results = [
        ["Player A releases first", first],

        ["Player B releases first", second],
    ];

    console.table(
        results.map(([scenario, result]) => ({
            scenario,

            combinedContactTicks:
                result.combinedContactTicks,

            singlePlayerContactTicks:
                result.singlePlayerContactTicks,

            singlePlayerMovement:
                result.singlePlayerNorthwardMovement
                    .toFixed(4),

            releaseSpeed:
                result.releaseState.linearSpeed
                    .toFixed(6),

            releaseAngularSpeed:
                result.releaseState.angularSpeed
                    .toFixed(6),

            settlingTicks:
                result.settlingTicks,

            settlingSeconds:
                (
                    result.settlingTicks /
                    TICK_RATE
                ).toFixed(2),

            finalSpeed:
                result.finalState.linearSpeed
                    .toFixed(6),

            finalAngularSpeed:
                result.finalState.angularSpeed
                    .toFixed(6),

            postSettlingDisplacement:
                result.maximumPostSettlingDisplacement
                    .toFixed(6),

            postSettlingRotation:
                result.maximumPostSettlingRotation
                    .toFixed(6),

            stableTicks:
                result.postSettlingStableTicks,
        })),
    );

    assert.ok(first.settled);

    assert.ok(second.settled);
});

function readMultiplayerLootObjects(scenario) {
    return createEnvironmentRenderObjects(
        scenario.environment,

        scenario.world,

        SCALE,
    );
}


function readFixedLootIdentity(slot) {
    return {
        id: slot.id,

        sourceObjectId:
            slot.sourceObjectId,

        mapId: slot.mapId,

        x: slot.x,

        y: slot.y,

        radius: slot.radius,
    };
}


function assertFixedLootIdentity(
    slot,

    original,
) {
    assert.deepEqual(
        readFixedLootIdentity(slot),

        original,

        "Hidden loot identity or location changed",
    );
}


function createMultiplayerLootContext(
    options = {},
) {
    const scenario =
        createCombinedPushingScenario(
            options,
        );

    const slots =
        createHiddenItemSlots(
            scenario.environment,

            resolveEligibleDefinition,
        );

    assert.equal(
        Object.keys(slots).length,

        1,

        "Expected exactly one hidden loot slot",
    );

    const slot =
        Object.values(slots)[0];

    updateHiddenItemCoverage(
        slots,

        readMultiplayerLootObjects(
            scenario,
        ),
    );

    assert.equal(
        slot.covered,

        true,

        "Loot must initially be covered",
    );

    const original =
        readFixedLootIdentity(slot);

    return {
        scenario,

        slots,

        slot,

        original,
    };
}

function runMultiplayerLootExposure() {
    const context =
        createMultiplayerLootContext();

    const {
        scenario,
        slots,
        slot,
        original,
    } = context;

    const initialPose =
        readDebrisPose(scenario);

    let firstContactTicks = 0;

    let secondContactTicks = 0;

    let simultaneousContactTicks = 0;

    let exposureTick = null;

    let exposureTransitions = 0;

    let coveringTransitions = 0;

    let clearanceReached = false;

    const trace = [];

    for (
        let tick = 0;

        tick < MULTIPLAYER_LOOT_MAX_TICKS;

        tick++
    ) {
        const result =
            advanceScenario(
                scenario,

                [0, -PUSH_SPEED],

                [0, -PUSH_SPEED],
            );

        if (result.firstContact) {
            firstContactTicks++;
        }

        if (result.secondContact) {
            secondContactTicks++;
        }

        if (
            result.firstContact &&

            result.secondContact
        ) {
            simultaneousContactTicks++;
        }

        const wasCovered =
            slot.covered;

        const objects =
            readMultiplayerLootObjects(
                scenario,
            );

        const transitions =
            updateHiddenItemCoverage(
                slots,

                objects,
            );

        const expectedTransitions =
            wasCovered === slot.covered
                ? 0
                : 1;

        assert.equal(
            transitions,

            expectedTransitions,

            "Unexpected hidden loot transition count",
        );

        if (wasCovered && !slot.covered) {
            exposureTransitions++;

            if (exposureTick === null) {
                exposureTick = tick + 1;
            }
        }

        if (!wasCovered && slot.covered) {
            coveringTransitions++;
        }

        assertFixedLootIdentity(
            slot,

            original,
        );

        assert.equal(
            Object.keys(slots).length,

            1,
        );

        const exposed =
            getExposedHiddenItemSlots(
                slots,
            );

        assert.equal(
            exposed.length,

            slot.covered ? 0 : 1,
        );

        trace.push({
            tick,

            pose: result.pose,

            covered: slot.covered,

            transitions,

            firstContact:
                result.firstContact,

            secondContact:
                result.secondContact,

            exposedIds:
                exposed.map(item => item.id),
        });

        const source =
            objects.find(
                object =>
                    object.id ===
                    slot.sourceObjectId,
            );

        assert.ok(source);

        // Leave sufficient room for another
        // object to cover the loot later.
        const requiredClearance =
            Math.hypot(
                source.collisionWidth,

                source.collisionHeight,
            ) +
            slot.radius +
            MULTIPLAYER_LOOT_CLEARANCE;

        if (
            !slot.covered &&

            slot.y - source.y >
                requiredClearance &&

            simultaneousContactTicks > 0
        ) {
            clearanceReached = true;

            break;
        }
    }

    assert.notEqual(
        exposureTick,

        null,

        "Multiplayer pushing failed to expose loot",
    );

    assert.ok(
        firstContactTicks > 0,

        "Player A never contacted debris",
    );

    assert.ok(
        secondContactTicks > 0,

        "Player B never contacted debris",
    );

    assert.ok(
        simultaneousContactTicks > 0,

        "No simultaneous melee contact observed",
    );

    assert.equal(
        clearanceReached,

        true,

        "Debris did not move sufficiently clear of the loot",
    );

    assert.equal(slot.covered, false);

    return {
        ...context,

        initialPose,

        finalPose:
            readDebrisPose(scenario),

        firstContactTicks,

        secondContactTicks,

        simultaneousContactTicks,

        exposureTick,

        exposureTransitions,

        coveringTransitions,

        trace,
    };
}

test("multiplayer loot is exposed through simultaneous melee pushing", () => {
    const result =
        runMultiplayerLootExposure();

    assert.ok(
        result.simultaneousContactTicks > 0,
    );

    assert.equal(
        result.slot.covered,

        false,
    );

    assert.equal(
        result.exposureTransitions,

        1,
    );

    assert.equal(
        result.coveringTransitions,

        0,
    );
});


test("multiplayer loot preserves its original location and identity", () => {
    const result =
        runMultiplayerLootExposure();

    assertFixedLootIdentity(
        result.slot,

        result.original,
    );

    assertDebrisMovedInDirection(
        result.initialPose,

        result.finalPose,

        0,

        -1,

        0.01,
    );

    assert.equal(
        Object.keys(result.slots).length,

        1,
    );
});


test("multiplayer loot exposure returns exactly one exposed slot", () => {
    const result =
        runMultiplayerLootExposure();

    const exposed =
        getExposedHiddenItemSlots(
            result.slots,
        );

    assert.equal(
        exposed.length,

        1,
    );

    assert.equal(
        exposed[0].id,

        result.original.id,
    );

    assertFixedLootIdentity(
        exposed[0],

        result.original,
    );
});

function createSecondaryLootCover(
    scenario,

    slot,
) {
    const source =
        scenario.sourceObject;

    const halfWidth =
        source.collisionWidth /
        (2 * SCALE);

    const halfHeight =
        source.collisionHeight /
        (2 * SCALE);

    const body =
        scenario.world.createBody({
            type: "dynamic",

            position:
                scenario.pl.Vec2(
                    slot.x / SCALE - 6,

                    slot.y / SCALE,
                ),

            angle: 0,

            fixedRotation: false,

            linearDamping: 2,

            angularDamping: 2,
        });

    body.createFixture(
        scenario.pl.Box(
            halfWidth,

            halfHeight,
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
                COLLISION_BITS.ZOMBIE |
                COLLISION_BITS.MELEE_WEAPON |
                COLLISION_BITS.ENVIRONMENT_OBJECT,
        },
    );

    function readObject() {
        const position =
            body.getPosition();

        return {
            ...source,

            id: `${source.id}:secondary-cover`,

            bodyId:
                scenario.world.idOf(body),

            x: position.x * SCALE,

            y: position.y * SCALE,

            angle: body.getAngle(),
        };
    }

    return {
        body,

        readObject,

        halfWidth,

        halfHeight,
    };
}

function runMultiplayerLootRecovering() {
    const exposure =
        runMultiplayerLootExposure();

    const {
        scenario,
        slot,
        slots,
        original,
    } = exposure;

    const secondary =
        createSecondaryLootCover(
            scenario,

            slot,
        );

    const initialCover =
        secondary.readObject();

    assert.equal(
        isHiddenItemCovered(
            slot,

            [
                ...readMultiplayerLootObjects(
                    scenario,
                ),

                initialCover,
            ],
        ),

        false,

        "Secondary debris starts over the loot",
    );

    const center =
        secondary.body.getPosition();

    // Stage Player A away from the interaction.
    scenario.first.player.aim = 0;

    scenario.first.body.setTransform(
        scenario.pl.Vec2(
            slot.x / SCALE - 20,

            slot.y / SCALE + 20,
        ),

        0,
    );

    // Stage Player B to the left of
    // the secondary cover object.
    scenario.second.player.aim = 0;

    scenario.second.body.setTransform(
        scenario.pl.Vec2(
            center.x -
                secondary.halfWidth -
                6,

            center.y,
        ),

        0,
    );

    let secondContactTicks = 0;

    let recoveringTick = null;

    let coveringTransitions = 0;

    const trace = [];

    for (
        let tick = 0;

        tick < MULTIPLAYER_LOOT_MAX_TICKS;

        tick++
    ) {
        advanceScenario(
            scenario,

            [0, 0],

            [PUSH_SPEED, 0],
        );

        const contacted =
            hasMeleeDebrisContact(
                scenario.second,

                secondary.body,
            );

        if (contacted) {
            secondContactTicks++;
        }

        const originalObjects =
            readMultiplayerLootObjects(
                scenario,
            );

        // The original source must remain clear.
        assert.equal(
            isHiddenItemCovered(
                slot,

                originalObjects,
            ),

            false,

            "Original debris unexpectedly re-covered loot",
        );

        const secondaryObject =
            secondary.readObject();

        const objects = [
            ...originalObjects,

            secondaryObject,
        ];

        const wasCovered =
            slot.covered;

        const transitions =
            updateHiddenItemCoverage(
                slots,

                objects,
            );

        if (!wasCovered && slot.covered) {
            coveringTransitions++;

            recoveringTick = tick + 1;
        }

        assertFixedLootIdentity(
            slot,

            original,
        );

        trace.push({
            tick,

            covered:
                slot.covered,

            transitions,

            contacted,

            secondaryX:
                secondaryObject.x,

            secondaryY:
                secondaryObject.y,

            secondaryAngle:
                secondaryObject.angle,
        });

        if (slot.covered) {
            break;
        }
    }

    assert.ok(
        secondContactTicks > 0,

        "Player B never contacted the secondary debris",
    );

    assert.notEqual(
        recoveringTick,

        null,

        "Secondary debris failed to re-cover loot",
    );

    assert.equal(
        slot.covered,

        true,
    );

    return {
        exposure,

        scenario,

        slots,

        slot,

        original,

        secondary,

        initialCover,

        finalCover:
            secondary.readObject(),

        secondContactTicks,

        recoveringTick,

        coveringTransitions,

        trace,
    };
}

test("multiplayer secondary debris physically re-covers exposed loot", () => {
    const result =
        runMultiplayerLootRecovering();

    assert.ok(
        result.secondContactTicks > 0,
    );

    assert.equal(
        result.coveringTransitions,

        1,
    );

    assert.equal(
        result.slot.covered,

        true,
    );

    assert.ok(
        result.finalCover.x >
            result.initialCover.x,
    );

    assert.equal(
        result.original.sourceObjectId ===
            result.finalCover.id,

        false,
    );
});


test("multiplayer re-covered loot retains its original identity", () => {
    const result =
        runMultiplayerLootRecovering();

    assertFixedLootIdentity(
        result.slot,

        result.original,
    );

    assert.equal(
        Object.keys(result.slots).length,

        1,
    );

    assert.deepEqual(
        getExposedHiddenItemSlots(
            result.slots,
        ),

        [],
    );
});

test("multiplayer original debris can re-cover its fixed loot location", () => {
    const result =
        runMultiplayerLootExposure();

    const source =
        result.scenario.sourceObject;

    assert.equal(
        updateHiddenItemCoverage(
            result.slots,

            [source],
        ),

        1,
    );

    assert.equal(
        result.slot.covered,

        true,
    );

    assertFixedLootIdentity(
        result.slot,

        result.original,
    );
});

test("multiplayer repeated loot coverage updates remain idempotent", () => {
    const result =
        runMultiplayerLootRecovering();

    const objects = [
        ...readMultiplayerLootObjects(
            result.scenario,
        ),

        result.finalCover,
    ];

    for (
        let tick = 0;

        tick < MULTIPLAYER_LOOT_STABLE_TICKS;

        tick++
    ) {
        assert.equal(
            updateHiddenItemCoverage(
                result.slots,

                objects,
            ),

            0,

            "Duplicate coverage transition",
        );

        assert.equal(
            result.slot.covered,

            true,
        );

        assertFixedLootIdentity(
            result.slot,

            result.original,
        );
    }
});

test("multiplayer debris on other maps cannot cover a loot location", () => {
    const result =
        runMultiplayerLootExposure();

    const objects =
        readMultiplayerLootObjects(
            result.scenario,
        );

    const foreignObject = {
        ...result.scenario.sourceObject,

        id: "foreign-map-cover",

        mapId:
            `${result.slot.mapId}:other-map`,

        x: result.slot.x,

        y: result.slot.y,
    };

    assert.equal(
        updateHiddenItemCoverage(
            result.slots,

            [
                ...objects,

                foreignObject,
            ],
        ),

        0,
    );

    assert.equal(
        result.slot.covered,

        false,
    );
});

test("multiplayer loot exposure and re-covering produce deterministic traces", () => {
    const first =
        runMultiplayerLootRecovering();

    const second =
        runMultiplayerLootRecovering();

    assert.deepEqual(
        first.exposure.trace,

        second.exposure.trace,
    );

    assert.deepEqual(
        first.trace,

        second.trace,
    );

    assert.equal(
        first.exposure.exposureTick,

        second.exposure.exposureTick,
    );

    assert.equal(
        first.recoveringTick,

        second.recoveringTick,
    );

    assert.deepEqual(
        first.slots,

        second.slots,
    );
});

test("multiplayer hidden loot state survives serialization", () => {
    const result =
        runMultiplayerLootRecovering();

    const restored =
        JSON.parse(
            JSON.stringify(
                result.slots,
            ),
        );

    assert.deepEqual(
        restored,

        result.slots,
    );

    const restoredSlot =
        restored[result.original.id];

    assert.ok(restoredSlot);

    assert.equal(
        restoredSlot.covered,

        true,
    );

    assertFixedLootIdentity(
        restoredSlot,

        result.original,
    );

    assert.deepEqual(
        getExposedHiddenItemSlots(
            restored,
        ),

        [],
    );
});

test("report multiplayer hidden loot physics diagnostics", () => {
    const result =
        runMultiplayerLootRecovering();

    console.table([
        {
            phase: "Exposure",

            tick:
                result.exposure.exposureTick,

            firstContactTicks:
                result.exposure.firstContactTicks,

            secondContactTicks:
                result.exposure.secondContactTicks,

            transitions:
                result.exposure.exposureTransitions,

            covered: false,
        },

        {
            phase: "Re-covering",

            tick:
                result.recoveringTick,

            firstContactTicks: 0,

            secondContactTicks:
                result.secondContactTicks,

            transitions:
                result.coveringTransitions,

            covered:
                result.slot.covered,
        },
    ]);

    console.log(
        "Simultaneous exposure contacts:",

        result.exposure.simultaneousContactTicks,
    );

    console.log(
        "Original loot identity:",

        result.original,
    );

    assert.equal(
        result.exposure.exposureTransitions,

        1,
    );

    assert.equal(
        result.coveringTransitions,

        1,
    );

    assert.equal(
        result.slot.covered,

        true,
    );
});

