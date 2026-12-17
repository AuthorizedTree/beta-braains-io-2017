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

const HUMAN_DEFINITION =
    getCharacterDefinition("human");

const HUMAN_RADIUS =
    HUMAN_DEFINITION.collisionRadius / SCALE;


const MELEE_WEAPON_IDS = [
    "stick",

    "drumstick",

    "crowbar",

    "bat",

    "katana",

    "swordfish",
];

function createArmedHuman(
    world,

    pl,

    {
        bodyId,

        x,

        y,

        aim = 0,

        weaponId = "katana",

        heightBonus = 0,

        equipped = true,
    },
) {
    const angle =
        aim * Math.PI * 2 / 65536;

    const body =
        world.createBody({
            type: "dynamic",

            position: pl.Vec2(x, y),

            angle,

            fixedRotation: true,

            linearDamping: 0,

            bullet: false,
        });

    const player =
        createCharacterPlayerState(
            world.idOf(body),

            bodyId - 1,

            "human",
        );

    player.aim = aim;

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

    synchronizeMeleePhysics(
        body,

        pl,

        player,

        equipped,

        weaponId,

        heightBonus,

        SCALE,

        TICK_RATE,
    );

    return {
        player,

        body,

        pl,

        weaponId,

        heightBonus,

        equipped,
    };
}


function createScenario({
    firstWeaponId = "katana",

    secondWeaponId = "katana",

    firstHeightBonus = 0,

    secondHeightBonus = 0,

    firstEquipped = true,

    secondEquipped = true,

    firstX = 10,

    firstY = 10,

    secondX = 22,

    secondY = 10,

    firstAim = 0,

    secondAim = 32768,
} = {}) {
    const {
        world,

        geometry: pl,
    } = createTestPhysicsWorld();

    const first =
        createArmedHuman(
            world,

            pl,

            {
                bodyId: 1,

                x: firstX,

                y: firstY,

                aim: firstAim,

                weaponId: firstWeaponId,

                heightBonus:
                    firstHeightBonus,

                equipped:
                    firstEquipped,
            },
        );

    const second =
        createArmedHuman(
            world,

            pl,

            {
                bodyId: 2,

                x: secondX,

                y: secondY,

                aim: secondAim,

                weaponId: secondWeaponId,

                heightBonus:
                    secondHeightBonus,

                equipped:
                    secondEquipped,
            },
        );

    return {
        world,

        pl,

        first,

        second,
    };
}



function getTouchingContacts(
    scenario,
) {
    const contacts = [];

    for (
        let edge =
            scenario.first.body.getContactList();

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

        const bodyA =
            fixtureA.getBody();

        const bodyB =
            fixtureB.getBody();

        const matchesBodies =
            (
                bodyA === scenario.first.body &&

                bodyB === scenario.second.body
            ) ||

            (
                bodyA === scenario.second.body &&

                bodyB === scenario.first.body
            );

        if (!matchesBodies) {
            continue;
        }

        if (
            fixtureA.isSensor() ||

            fixtureB.isSensor()
        ) {
            continue;
        }

        contacts.push({
            categoryA:
                fixtureA.getFilterCategoryBits(),

            categoryB:
                fixtureB.getFilterCategoryBits(),
        });
    }

    return contacts;
}

function hasContactBetween(
    scenario,

    categoryA,

    categoryB,
) {
    return getTouchingContacts(
        scenario,
    ).some(contact =>
        (
            contact.categoryA === categoryA &&

            contact.categoryB === categoryB
        ) ||

        (
            contact.categoryA === categoryB &&

            contact.categoryB === categoryA
        )
    );
}


function hasWeaponWeaponContact(
    scenario,
) {
    return hasContactBetween(
        scenario,

        COLLISION_BITS.MELEE_WEAPON,

        COLLISION_BITS.MELEE_WEAPON,
    );
}


function hasWeaponHumanContact(
    scenario,
) {
    return hasContactBetween(
        scenario,

        COLLISION_BITS.MELEE_WEAPON,

        COLLISION_BITS.PLAYER,
    );
}


function hasHumanBodyContact(
    scenario,
) {
    return hasContactBetween(
        scenario,

        COLLISION_BITS.PLAYER,

        COLLISION_BITS.PLAYER,
    );
}


function synchronizeArmedHuman(
    armedHuman,
) {
    synchronizeMeleePhysics(
        armedHuman.body,

        armedHuman.pl,

        armedHuman.player,

        armedHuman.equipped,

        armedHuman.weaponId,

        armedHuman.heightBonus,

        SCALE,

        TICK_RATE,
    );
}

function getWeaponFixtures(
    armedHuman,
) {
    const fixtures = [];

    for (
        let fixture =
            armedHuman.body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        if (
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.MELEE_WEAPON
        ) {
            fixtures.push(
                fixture,
            );
        }
    }

    return fixtures;
}

function advanceScenario(
    scenario,

    firstMovementX = 0,

    firstMovementY = 0,

    secondMovementX = 0,

    secondMovementY = 0,
) {
    const pl =
        scenario.pl;

    synchronizeArmedHuman(
        scenario.first,
    );

    synchronizeArmedHuman(
        scenario.second,
    );

    scenario.first.body.setLinearVelocity(
        pl.Vec2(
            firstMovementX,

            firstMovementY,
        ),
    );

    scenario.second.body.setLinearVelocity(
        pl.Vec2(
            secondMovementX,

            secondMovementY,
        ),
    );

    // Advance physics exactly once per tick.
    scenario.world.step(
        1 / TICK_RATE,

        8,

        3,
    );
}

function advanceUntil(
    scenario,

    condition,

    movement = [2, 0, -2, 0],

    maximumTicks = 200,
) {
    for (
        let tick = 0;

        tick < maximumTicks;

        tick++
    ) {
        advanceScenario(
            scenario,

            movement[0],

            movement[1],

            movement[2],

            movement[3],
        );

        if (condition(scenario)) {
            return true;
        }
    }

    return false;
}

function getPlayerDistance(
    scenario,
) {
    const firstPosition =
        scenario.first.body.getPosition();

    const secondPosition =
        scenario.second.body.getPosition();

    return Math.hypot(
        secondPosition.x -
            firstPosition.x,

        secondPosition.y -
            firstPosition.y,
    );
}
function assertFinitePhysicsState(
    body,
) {
    const position =
        body.getPosition();

    const velocity =
        body.getLinearVelocity();

    const values = {
        positionX: position.x,

        positionY: position.y,

        velocityX: velocity.x,

        velocityY: velocity.y,

        angle: body.getAngle(),

        angularVelocity:
            body.getAngularVelocity(),
    };

    for (
        const [name, value] of
            Object.entries(values)
    ) {
        assert.ok(
            Number.isFinite(value),

            `Invalid physics state: ${name} = ${value}`,
        );
    }
}
function getPositionSnapshot(body) {
    const position =
        body.getPosition();

    return {
        x: position.x,

        y: position.y,
    };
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


function getBodySpeed(body) {
    const velocity =
        body.getLinearVelocity();

    return Math.hypot(
        velocity.x,

        velocity.y,
    );
}

function hasSolidContact(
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


function hasAnyPlayerContact(
    scenario,
) {
    return hasSolidContact(
        scenario.first.body,

        scenario.second.body,
    );
}

function advanceMultipleTicks(
    scenario,

    ticks,

    movements = [0, 0, 0, 0],
) {
    for (let tick = 0; tick < ticks; tick++) {
        advanceScenario(
            scenario,

            ...movements,
        );

        assertFinitePhysicsState(
            scenario.first.body,
        );

        assertFinitePhysicsState(
            scenario.second.body,
        );
    }
}

function assertWeaponIntegrity(
    human,
) {
    const fixtures =
        getWeaponFixtures(human);

    assert.equal(
        fixtures.length,

        human.equipped ? 1 : 0,

        "Unexpected number of attached weapon fixtures",
    );

    for (const fixture of fixtures) {
        assert.equal(
            fixture.getBody(),

            human.body,
        );

        assert.equal(
            fixture.isSensor(),

            false,
        );

        assert.equal(
            fixture.getFilterCategoryBits(),

            COLLISION_BITS.MELEE_WEAPON,
        );

        assert.equal(
            fixture.getFilterMaskBits(),

            COLLISION_BITS.PLAYER |
            COLLISION_BITS.ZOMBIE |
            COLLISION_BITS.MELEE_WEAPON |
            COLLISION_BITS.ENVIRONMENT_OBJECT,
        );
    }
}

test("players can disengage after sustained weapon contact", () => {
    const scenario =
        createScenario({
            firstWeaponId: "katana",

            secondWeaponId: "katana",
        });

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponWeaponContact,
        ),

        true,
    );

    // Continue pushing against each other.
    advanceMultipleTicks(
        scenario,

        60,

        [2, 0, -2, 0],
    );

    const contactDistance =
        getPlayerDistance(scenario);

    // Both players now move away.
    advanceMultipleTicks(
        scenario,

        40,

        [-2, 0, 2, 0],
    );

    assert.equal(
        hasAnyPlayerContact(scenario),

        false,

        "Players remained trapped after moving apart",
    );

    assert.ok(
        getPlayerDistance(scenario) >
            contactDistance + 1,

        "Players failed to increase their separation",
    );

    assertWeaponIntegrity(
        scenario.first,
    );

    assertWeaponIntegrity(
        scenario.second,
    );
});

test("unarmed humans can disengage from held melee weapons", () => {
    const scenario =
        createScenario({
            firstWeaponId: "swordfish",

            firstHeightBonus: 30,

            secondEquipped: false,
        });

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponHumanContact,

            [2, 0, 0, 0],

            200,
        ),

        true,
    );

    advanceMultipleTicks(
        scenario,

        40,

        [2, 0, 0, 0],
    );

    const initialTargetX =
        scenario.second.body
            .getPosition().x;

    // The armed human stops.
    // The unarmed human walks away.
    advanceMultipleTicks(
        scenario,

        40,

        [0, 0, 2, 0],
    );

    assert.equal(
        hasAnyPlayerContact(scenario),

        false,
    );

    assert.ok(
        scenario.second.body
            .getPosition().x >
                initialTargetX + 1,

        "The unarmed human could not escape the weapon",
    );

    assertWeaponIntegrity(
        scenario.first,
    );
});

test("maximum height melee weapons remain stable during sustained collision", () => {
    const scenario =
        createScenario({
            firstWeaponId: "swordfish",

            secondWeaponId: "swordfish",

            firstHeightBonus: 30,

            secondHeightBonus: 30,
        });

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponWeaponContact,
        ),

        true,
    );

    // Maintain collision pressure for 10 seconds.
    for (let tick = 0; tick < 200; tick++) {
        advanceScenario(
            scenario,

            2,

            0,

            -2,

            0,
        );

        assertFinitePhysicsState(
            scenario.first.body,
        );

        assertFinitePhysicsState(
            scenario.second.body,
        );

        assertWeaponIntegrity(
            scenario.first,
        );

        assertWeaponIntegrity(
            scenario.second,
        );
    }

    // Confirm that both players can still disengage.
    advanceMultipleTicks(
        scenario,

        40,

        [-2, 0, 2, 0],
    );

    assert.equal(
        hasAnyPlayerContact(scenario),

        false,
    );
});

test("players settle after sustained melee collision pressure stops", () => {
    const scenario =
        createScenario({
            firstWeaponId: "katana",

            secondWeaponId: "swordfish",

            firstHeightBonus: 20,

            secondHeightBonus: 30,
        });

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponWeaponContact,
        ),

        true,
    );

    advanceMultipleTicks(
        scenario,

        60,

        [2, 0, -2, 0],
    );

    // Allow contact penetration and rotation
    // to settle after stopping movement.
    advanceMultipleTicks(
        scenario,

        60,

        [0, 0, 0, 0],
    );

    const firstPosition =
        getPositionSnapshot(
            scenario.first.body,
        );

    const secondPosition =
        getPositionSnapshot(
            scenario.second.body,
        );

    let maximumSpeed = 0;

    for (let tick = 0; tick < 40; tick++) {
        advanceScenario(
            scenario,
        );

        assertFinitePhysicsState(
            scenario.first.body,
        );

        assertFinitePhysicsState(
            scenario.second.body,
        );

        maximumSpeed =
            Math.max(
                maximumSpeed,

                getBodySpeed(
                    scenario.first.body,
                ),

                getBodySpeed(
                    scenario.second.body,
                ),
            );
    }

    const firstDisplacement =
        getDisplacement(
            firstPosition,

            scenario.first.body
                .getPosition(),
        );

    const secondDisplacement =
        getDisplacement(
            secondPosition,

            scenario.second.body
                .getPosition(),
        );

    assert.ok(
        firstDisplacement < 0.1,

        `First player continued drifting: ${firstDisplacement}`,
    );

    assert.ok(
        secondDisplacement < 0.1,

        `Second player continued drifting: ${secondDisplacement}`,
    );

    assert.ok(
        maximumSpeed < 0.25,

        `Unexpected residual speed: ${maximumSpeed}`,
    );
});


function getDirectionBetweenPlayers(
    scenario,
) {
    const first =
        scenario.first.body.getPosition();

    const second =
        scenario.second.body.getPosition();

    const dx =
        second.x - first.x;

    const dy =
        second.y - first.y;

    const distance =
        Math.hypot(dx, dy);

    assert.ok(
        distance > 1e-8,

        "Player positions unexpectedly coincide",
    );

    return {
        x: dx / distance,

        y: dy / distance,

        distance,
    };
}


function directionToSynchronizedAim(
    x,

    y,
) {
    const angle =
        Math.atan2(y, x);

    const normalizedAngle =
        (
            angle + Math.PI * 2
        ) % (Math.PI * 2);

    return Math.round(
        normalizedAngle /
            (Math.PI * 2) *
            65536,
    ) % 65536;
}


function aimPlayersAtEachOther(
    scenario,
) {
    const direction =
        getDirectionBetweenPlayers(
            scenario,
        );

    scenario.first.player.aim =
        directionToSynchronizedAim(
            direction.x,

            direction.y,
        );

    scenario.second.player.aim =
        directionToSynchronizedAim(
            -direction.x,

            -direction.y,
        );

    return direction;
}


function advancePlayersTowardEachOther(
    scenario,

    speed = 2,
) {
    const direction =
        aimPlayersAtEachOther(
            scenario,
        );

    advanceScenario(
        scenario,

        direction.x * speed,

        direction.y * speed,

        -direction.x * speed,

        -direction.y * speed,
    );

    assertFinitePhysicsState(
        scenario.first.body,
    );

    assertFinitePhysicsState(
        scenario.second.body,
    );
}


function approachUntilWeaponContact(
    scenario,

    maximumTicks = 200,
) {
    for (
        let tick = 0;

        tick < maximumTicks;

        tick++
    ) {
        advancePlayersTowardEachOther(
            scenario,
        );

        if (
            hasWeaponWeaponContact(
                scenario,
            )
        ) {
            return true;
        }
    }

    return false;
}


test("repeated melee collisions allow reliable separation", () => {
    const scenario =
        createScenario({
            firstWeaponId: "katana",

            secondWeaponId: "katana",

            firstHeightBonus: 30,

            secondHeightBonus: 30,
        });

    for (let cycle = 0; cycle < 20; cycle++) {
        // Recalculate aim and movement using
        // the actual player positions.
        const contacted =
            approachUntilWeaponContact(
                scenario,

                200,
            );

        assert.equal(
            contacted,

            true,

            `Cycle ${cycle}: failed to establish collision. ` +
            JSON.stringify({
                firstPosition:
                    getPositionSnapshot(
                        scenario.first.body,
                    ),

                secondPosition:
                    getPositionSnapshot(
                        scenario.second.body,
                    ),

                firstAngle:
                    scenario.first.body
                        .getAngle(),

                secondAngle:
                    scenario.second.body
                        .getAngle(),

                distance:
                    getPlayerDistance(
                        scenario,
                    ),
            }),
        );

        // Maintain physical pressure.
        for (let tick = 0; tick < 10; tick++) {
            advancePlayersTowardEachOther(
                scenario,
            );
        }

        const contactDistance =
            getPlayerDistance(
                scenario,
            );

        // Calculate the actual separation axis.
        const direction =
            getDirectionBetweenPlayers(
                scenario,
            );

        // Retreat along the opposite direction.
        advanceMultipleTicks(
            scenario,

            20,

            [
                -direction.x * 2,

                -direction.y * 2,

                direction.x * 2,

                direction.y * 2,
            ],
        );

        assert.equal(
            hasAnyPlayerContact(
                scenario,
            ),

            false,

            `Cycle ${cycle}: players failed to disengage`,
        );

        assert.ok(
            getPlayerDistance(
                scenario,
            ) > contactDistance + 0.5,

            `Cycle ${cycle}: players failed to increase separation`,
        );

        assertWeaponIntegrity(
            scenario.first,
        );

        assertWeaponIntegrity(
            scenario.second,
        );
    }
});

test("perpendicular melee weapons separate without becoming trapped", () => {
    const scenario =
        createScenario({
            firstX: 10,

            firstY: 10,

            firstAim: 0,

            secondX:
                10 +
                HUMAN_RADIUS +
                72 / (2 * SCALE),

            secondY: 3,

            secondAim: 16384,

            firstHeightBonus: 30,

            secondHeightBonus: 30,
        });

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponWeaponContact,

            [0, 0, 0, 2],

            150,
        ),

        true,
    );

    advanceMultipleTicks(
        scenario,

        30,

        [0, 0, 0, 2],
    );

    // Move away along both available axes.
    advanceMultipleTicks(
        scenario,

        40,

        [-2, 0, 0, -2],
    );

    assert.equal(
        hasAnyPlayerContact(scenario),

        false,

        "Perpendicular weapons remained trapped",
    );

    assertWeaponIntegrity(
        scenario.first,
    );

    assertWeaponIntegrity(
        scenario.second,
    );
});

function createStaticWall(
    scenario,

    x,

    y,

    halfWidth = 0.25,

    halfHeight = 10,
) {
    const body =
        scenario.world.createBody({
            type: "static",

            position:
                scenario.pl.Vec2(x, y),
        });

    body.createFixture(
        scenario.pl.Box(
            halfWidth,

            halfHeight,
        ),

        {
            friction: 0.2,

            restitution: 0,

            filterCategoryBits:
                COLLISION_BITS.WALL,

            filterMaskBits:
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.ENVIRONMENT_OBJECT,
        },
    );

    return body;
}

test("weapon pressure against a wall can be released by retreating", () => {
    const scenario =
        createScenario({
            firstWeaponId: "swordfish",

            secondWeaponId: "katana",

            firstHeightBonus: 30,

            secondHeightBonus: 30,
        });

    const wall =
        createStaticWall(
            scenario,

            24,

            10,
        );

    const reachedWall =
        advanceUntil(
            scenario,

            current =>
                hasWeaponWeaponContact(current) &&

                hasSolidContact(
                    current.second.body,

                    wall,
                ),

            [2, 0, 0, 0],

            240,
        );

    assert.equal(
        reachedWall,

        true,

        "The test failed to establish sustained wall pressure",
    );

    advanceMultipleTicks(
        scenario,

        60,

        [2, 0, 0, 0],
    );

    const initialAttackerX =
        scenario.first.body
            .getPosition().x;

    // Release the pressure.
    advanceMultipleTicks(
        scenario,

        40,

        [-2, 0, 0, 0],
    );

    assert.equal(
        hasAnyPlayerContact(scenario),

        false,

        "The attacker remained trapped against the target",
    );

    assert.ok(
        scenario.first.body
            .getPosition().x <
                initialAttackerX - 1,
    );

    // The second player can now move away
    // from the wall along the free vertical axis.
    const initialTargetY =
        scenario.second.body
            .getPosition().y;

    advanceMultipleTicks(
        scenario,

        40,

        [0, 0, 0, 2],
    );

    assert.ok(
        scenario.second.body
            .getPosition().y >
                initialTargetY + 1,

        "The target failed to escape along an unobstructed axis",
    );

    assertWeaponIntegrity(
        scenario.first,
    );

    assertWeaponIntegrity(
        scenario.second,
    );
});

function createCrowdedScenario() {
    const {
        world,

        geometry: pl,
    } = createTestPhysicsWorld();

    const first =
        createArmedHuman(
            world,

            pl,

            {
                bodyId: 1,

                x: 10,

                y: 10,

                aim: 0,

                weaponId: "swordfish",

                heightBonus: 30,
            },
        );

    const middle =
        createArmedHuman(
            world,

            pl,

            {
                bodyId: 2,

                x: 22,

                y: 10,

                aim: 16384,

                weaponId: "katana",

                heightBonus: 20,
            },
        );

    const last =
        createArmedHuman(
            world,

            pl,

            {
                bodyId: 3,

                x: 34,

                y: 10,

                aim: 32768,

                weaponId: "swordfish",

                heightBonus: 30,
            },
        );

    return {
        world,

        pl,

        first,

        middle,

        last,
    };
}


function advanceCrowdedScenario(
    scenario,

    firstMovement = [0, 0],

    middleMovement = [0, 0],

    lastMovement = [0, 0],
) {
    const entries = [
        [
            scenario.first,

            firstMovement,
        ],

        [
            scenario.middle,

            middleMovement,
        ],

        [
            scenario.last,

            lastMovement,
        ],
    ];

    for (const [human, movement] of entries) {
        synchronizeArmedHuman(human);

        human.body.setLinearVelocity(
            scenario.pl.Vec2(
                movement[0],

                movement[1],
            ),
        );
    }

    // Exactly one physics update per tick.
    scenario.world.step(
        1 / TICK_RATE,

        8,

        3,
    );

    for (const [human] of entries) {
        assertFinitePhysicsState(
            human.body,
        );

        assertWeaponIntegrity(
            human,
        );
    }
}

test("crowded melee collisions release when surrounding players retreat", () => {
    const scenario =
        createCrowdedScenario();

    let simultaneousContactObserved =
        false;

    // Both outside humans approach
    // the stationary middle human.
    for (let tick = 0; tick < 200; tick++) {
        advanceCrowdedScenario(
            scenario,

            [2, 0],

            [0, 0],

            [-2, 0],
        );

        const leftContact =
            hasSolidContact(
                scenario.first.body,

                scenario.middle.body,
            );

        const rightContact =
            hasSolidContact(
                scenario.last.body,

                scenario.middle.body,
            );

        if (
            leftContact &&

            rightContact
        ) {
            simultaneousContactObserved =
                true;

            break;
        }
    }

    assert.equal(
        simultaneousContactObserved,

        true,

        "The scenario failed to establish three-player collision pressure",
    );

    // Maintain simultaneous pressure.
    for (let tick = 0; tick < 60; tick++) {
        advanceCrowdedScenario(
            scenario,

            [2, 0],

            [0, 0],

            [-2, 0],
        );
    }

    // Both outside players retreat.
    for (let tick = 0; tick < 60; tick++) {
        advanceCrowdedScenario(
            scenario,

            [-2, 0],

            [0, 0],

            [2, 0],
        );
    }

    assert.equal(
        hasSolidContact(
            scenario.first.body,

            scenario.middle.body,
        ),

        false,
    );

    assert.equal(
        hasSolidContact(
            scenario.last.body,

            scenario.middle.body,
        ),

        false,
    );

    const initialMiddleY =
        scenario.middle.body
            .getPosition().y;

    // Verify that the middle human
    // can move again.
    for (let tick = 0; tick < 40; tick++) {
        advanceCrowdedScenario(
            scenario,

            [0, 0],

            [0, 2],

            [0, 0],
        );
    }

    const finalMiddleY =
        scenario.middle.body
            .getPosition().y;

    assert.ok(
        finalMiddleY >
            initialMiddleY + 1,

        "The middle player remained trapped after pressure was released",
    );
});