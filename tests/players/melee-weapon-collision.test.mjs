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


test("two held melee weapons physically collide", () => {
    const scenario =
        createScenario();

    const contacted =
        advanceUntil(
            scenario,

            hasWeaponWeaponContact,
        );

    assert.equal(
        contacted,

        true,

        "The two held melee weapons never contacted each other",
    );

    assert.equal(
        hasHumanBodyContact(scenario),

        false,

        "Player circles should remain separated at first weapon contact",
    );

    assert.ok(
        getPlayerDistance(scenario) >
            HUMAN_RADIUS * 2,
    );
});

test("weapon collisions physically push stationary weapon owners", () => {
    const scenario =
        createScenario();

    const initialX =
        scenario.second.body.getPosition().x;

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponWeaponContact,

            [2, 0, 0, 0],

            200,
        ),

        true,
    );

    for (let tick = 0; tick < 20; tick++) {
        advanceScenario(
            scenario,

            2,

            0,

            0,

            0,
        );
    }

    const finalX =
        scenario.second.body.getPosition().x;

    assert.ok(
        finalX > initialX + 0.01,

        "Weapon contact did not physically displace the other human",
    );
});

test("perpendicular melee weapons physically contact each other", () => {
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
        });

    const contacted =
        advanceUntil(
            scenario,

            hasWeaponWeaponContact,

            [0, 0, 0, 2],

            150,
        );

    assert.equal(
        contacted,

        true,

        "The perpendicular weapon never contacted the other weapon",
    );

    assert.equal(
        hasHumanBodyContact(scenario),

        false,
    );
});

test("individual height bonuses increase weapon collision reach", () => {
    const normal =
        createScenario({
            firstHeightBonus: 0,

            secondHeightBonus: 0,
        });

    const extended =
        createScenario({
            firstHeightBonus: 30,

            secondHeightBonus: 0,
        });

    assert.equal(
        advanceUntil(
            normal,

            hasWeaponWeaponContact,

            [1, 0, -1, 0],

            250,
        ),

        true,
    );

    assert.equal(
        advanceUntil(
            extended,

            hasWeaponWeaponContact,

            [1, 0, -1, 0],

            250,
        ),

        true,
    );

    const normalDistance =
        getPlayerDistance(normal);

    const extendedDistance =
        getPlayerDistance(extended);

    assert.ok(
        extendedDistance > normalDistance,

        `Extended contact distance ${extendedDistance} must exceed normal contact distance ${normalDistance}`,
    );
});

test("all six melee weapon types support weapon collisions", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const scenario =
            createScenario({
                firstWeaponId: weaponId,

                secondWeaponId: weaponId,
            });

        assert.equal(
            getWeaponFixtures(
                scenario.first,
            ).length,

            1,

            `${weaponId} must have one physical weapon fixture`,
        );

        assert.equal(
            getWeaponFixtures(
                scenario.second,
            ).length,

            1,
        );

        assert.equal(
            advanceUntil(
                scenario,

                hasWeaponWeaponContact,
            ),

            true,

            `${weaponId} failed to collide with another ${weaponId}`,
        );
    }
});

test("different melee weapon types physically collide", () => {
    for (const firstWeaponId of MELEE_WEAPON_IDS) {
        for (const secondWeaponId of MELEE_WEAPON_IDS) {
            if (
                firstWeaponId === secondWeaponId
            ) {
                continue;
            }

            const scenario =
                createScenario({
                    firstWeaponId,

                    secondWeaponId,
                });

            assert.equal(
                advanceUntil(
                    scenario,

                    hasWeaponWeaponContact,
                ),

                true,

                `${firstWeaponId} failed to collide with ${secondWeaponId}`,
            );
        }
    }
});

test("removing a held weapon ends weapon collision without removing the player", () => {
    const scenario =
        createScenario();

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponWeaponContact,
        ),

        true,
    );

    scenario.second.equipped = false;

    synchronizeArmedHuman(
        scenario.second,
    );

    assert.equal(
        getWeaponFixtures(
            scenario.second,
        ).length,

        0,
    );

    advanceScenario(
        scenario,

        0,

        0,

        0,

        0,
    );

    assert.equal(
        hasWeaponWeaponContact(scenario),

        false,
    );

    let playerFixtureFound = false;

    for (
        let fixture =
            scenario.second.body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        if (
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.PLAYER
        ) {
            playerFixtureFound = true;
        }
    }

    assert.equal(
        playerFixtureFound,

        true,

        "Removing the weapon must preserve the human body fixture",
    );
});

test("melee weapon collisions reproduce deterministic physics results", () => {
    const first =
        createScenario({
            firstWeaponId: "katana",

            secondWeaponId: "swordfish",

            firstHeightBonus: 20,

            secondHeightBonus: 10,
        });

    const second =
        createScenario({
            firstWeaponId: "katana",

            secondWeaponId: "swordfish",

            firstHeightBonus: 20,

            secondHeightBonus: 10,
        });

    let weaponContactObserved = false;

    for (let tick = 0; tick < 150; tick++) {
        const movementX =
            tick < 100 ? 2 : 0;

        advanceScenario(
            first,

            movementX,

            0,

            -movementX,

            0,
        );

        advanceScenario(
            second,

            movementX,

            0,

            -movementX,

            0,
        );

        if (
            hasWeaponWeaponContact(first)
        ) {
            weaponContactObserved = true;
        }

        for (
            const role of ["first", "second"]
        ) {
            const firstBody =
                first[role].body;

            const secondBody =
                second[role].body;

            const firstPosition =
                firstBody.getPosition();

            const secondPosition =
                secondBody.getPosition();

            assert.ok(
                Math.abs(
                    firstPosition.x -
                        secondPosition.x,
                ) < 1e-8,
            );

            assert.ok(
                Math.abs(
                    firstPosition.y -
                        secondPosition.y,
                ) < 1e-8,
            );

            assert.ok(
                Math.abs(
                    firstBody.getAngle() -
                        secondBody.getAngle(),
                ) < 1e-8,
            );

            const firstVelocity =
                firstBody.getLinearVelocity();

            const secondVelocity =
                secondBody.getLinearVelocity();

            assert.ok(
                Math.abs(
                    firstVelocity.x -
                        secondVelocity.x,
                ) < 1e-8,
            );

            assert.ok(
                Math.abs(
                    firstVelocity.y -
                        secondVelocity.y,
                ) < 1e-8,
            );
        }

        assert.equal(
            hasWeaponWeaponContact(first),

            hasWeaponWeaponContact(second),
        );
    }

    assert.equal(
        weaponContactObserved,

        true,

        "The replay must contain at least one actual weapon collision",
    );
});