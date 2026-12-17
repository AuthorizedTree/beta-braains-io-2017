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

const HUMAN_DEFINITION =
    getCharacterDefinition("human");

const HUMAN_RADIUS =
    HUMAN_DEFINITION.collisionRadius / SCALE;


function createHuman(
    world,

    pl,

    bodyId,

    x,

    y,

    meleeEnabled = true,
) {
    const body =
        world.createBody({
            type: "dynamic",

            position: pl.Vec2(x, y),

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

    body.createFixture(
        pl.Circle(HUMAN_RADIUS),

        {
            density:
                HUMAN_DEFINITION.density,

            friction: 0.2,

            restitution: 0,

            ...getPlayerCollisionFilter(
                "human",

                meleeEnabled,
            ),
        },
    );

    return {
        player,

        body,
    };
}


function createScenario({
    heightBonus = 0,

    meleeEnabled = true,

    targetMeleeEnabled = true,

    targetX = 16,

    targetY = 10,
} = {}) {
    // Use the existing project physics test helper.
    const {
        world,

        geometry: pl,

        rawWorld,
    } = createTestPhysicsWorld();

    const attacker =
        createHuman(
            world,

            pl,

            1,

            10,

            10,

            meleeEnabled,
        );

    const target =
        createHuman(
            world,

            pl,

            2,

            targetX,

            targetY,

            targetMeleeEnabled,
        );

    // Aim the weapon directly toward the right.
    attacker.player.aim = 0;

    synchronizeMeleePhysics(
        attacker.body,

        pl,

        attacker.player,

        meleeEnabled,

        WEAPON_ID,

        heightBonus,

        SCALE,

        TICK_RATE,
    );

    return {
        world,

        rawWorld,

        pl,

        attacker,

        target,

        heightBonus,

        meleeEnabled,
    };
}

function getTouchingContacts(
    world,

    bodyA,

    bodyB,
) {
    const contacts = [];

    for (
        let contact = world.getContactList();

        contact;

        contact = contact.getNext()
    ) {
        if (!contact.isTouching()) {
            continue;
        }

        const fixtureA =
            contact.getFixtureA();

        const fixtureB =
            contact.getFixtureB();

        const matchesBodies =
            (
                fixtureA.getBody() === bodyA &&

                fixtureB.getBody() === bodyB
            ) ||

            (
                fixtureA.getBody() === bodyB &&

                fixtureB.getBody() === bodyA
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
        scenario.rawWorld,

        scenario.attacker.body,

        scenario.target.body,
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

function advanceScenario(
    scenario,

    movementX = 0,

    movementY = 0,
) {
    const pl = scenario.pl;

    synchronizeMeleePhysics(
        scenario.attacker.body,

        pl,

        scenario.attacker.player,

        scenario.meleeEnabled,

        WEAPON_ID,

        scenario.heightBonus,

        SCALE,

        TICK_RATE,
    );

    scenario.attacker.body.setLinearVelocity(
        pl.Vec2(
            movementX,

            movementY,
        ),
    );

    // The target is not providing movement input.
    scenario.target.body.setLinearVelocity(
        pl.Vec2(0, 0),
    );

    scenario.world.step(
        1 / TICK_RATE,

        8,

        3,
    );
}


function advanceUntil(
    scenario,

    condition,

    movementX,

    movementY,

    maximumTicks = 100,
) {
    for (
        let tick = 0;

        tick < maximumTicks;

        tick++
    ) {
        advanceScenario(
            scenario,

            movementX,

            movementY,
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
    const attackerPosition =
        scenario.attacker.body.getPosition();

    const targetPosition =
        scenario.target.body.getPosition();

    return Math.hypot(
        targetPosition.x -
            attackerPosition.x,

        targetPosition.y -
            attackerPosition.y,
    );
}

test("held melee weapons physically contact other humans", () => {
    const scenario =
        createScenario();

    const contacted =
        advanceUntil(
            scenario,

            hasWeaponHumanContact,

            2,

            0,
        );

    assert.equal(
        contacted,

        true,

        "The held weapon never contacted the human target",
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

test("held melee weapons physically push stationary humans forward", () => {
    const scenario =
        createScenario();

    const initialX =
        scenario.target.body.getPosition().x;

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponHumanContact,

            2,

            0,
        ),

        true,
    );

    for (let tick = 0; tick < 20; tick++) {
        advanceScenario(
            scenario,

            2,

            0,
        );
    }

    const finalX =
        scenario.target.body.getPosition().x;

    assert.ok(
        finalX > initialX + 0.01,

        "The target did not move forward after weapon contact",
    );
});

test("held melee weapons physically push humans sideways", () => {
    const scenario =
        createScenario({
            targetX:
                10 +
                HUMAN_RADIUS +
                72 / (2 * SCALE),

            targetY: 15,
        });

    const initialY =
        scenario.target.body.getPosition().y;

    assert.equal(
        advanceUntil(
            scenario,

            hasWeaponHumanContact,

            0,

            2,
        ),

        true,

        "The side of the weapon never contacted the target",
    );

    for (let tick = 0; tick < 15; tick++) {
        advanceScenario(
            scenario,

            0,

            2,
        );
    }

    const finalY =
        scenario.target.body.getPosition().y;

    assert.ok(
        finalY > initialY + 0.01,

        "The target was not displaced sideways",
    );
});

test("height bonuses increase physical melee reach against humans", () => {
    const normal =
        createScenario({
            heightBonus: 0,
        });

    const extended =
        createScenario({
            heightBonus: 30,
        });

    assert.equal(
        advanceUntil(
            normal,

            hasWeaponHumanContact,

            1,

            0,
        ),

        true,
    );

    assert.equal(
        advanceUntil(
            extended,

            hasWeaponHumanContact,

            1,

            0,
        ),

        true,
    );

    const normalDistance =
        getPlayerDistance(normal);

    const extendedDistance =
        getPlayerDistance(extended);

    assert.ok(
        extendedDistance > normalDistance,

        `Extended reach ${extendedDistance} must exceed normal reach ${normalDistance}`,
    );
});

test("disabled human melee permissions reject held weapon contact", () => {
    const scenario =
        createScenario({
            targetMeleeEnabled: false,
        });

    let weaponContact = false;

    let bodyContact = false;

    for (let tick = 0; tick < 100; tick++) {
        advanceScenario(
            scenario,

            2,

            0,
        );

        if (hasWeaponHumanContact(scenario)) {
            weaponContact = true;
        }

        if (hasHumanBodyContact(scenario)) {
            bodyContact = true;

            break;
        }
    }

    assert.equal(
        weaponContact,

        false,
    );

    assert.equal(
        bodyContact,

        true,

        "Ordinary human body collision must remain enabled",
    );
});

test("disabled melee gameplay creates no held weapon fixture", () => {
    const scenario =
        createScenario({
            meleeEnabled: false,
        });

    for (
        let fixture =
            scenario.attacker.body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        assert.equal(
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.MELEE_WEAPON,

            0,
        );
    }

    assert.equal(
        advanceUntil(
            scenario,

            hasHumanBodyContact,

            2,

            0,
        ),

        true,
    );

    assert.equal(
        hasWeaponHumanContact(scenario),

        false,
    );
});

test("held melee weapons do not collide with their owners", () => {
    const scenario =
        createScenario();

    for (let tick = 0; tick < 20; tick++) {
        advanceScenario(
            scenario,

            0,

            0,
        );
    }

    const selfContacts =
        getTouchingContacts(
            scenario.rawWorld,

            scenario.attacker.body,

            scenario.attacker.body,
        );

    assert.equal(
        selfContacts.length,

        0,
    );
});

test("human melee collisions reproduce deterministic physics results", () => {
    const first =
        createScenario();

    const second =
        createScenario();

    for (let tick = 0; tick < 100; tick++) {
        const movementX =
            tick < 60 ? 2 : 0;

        advanceScenario(
            first,

            movementX,

            0,
        );

        advanceScenario(
            second,

            movementX,

            0,
        );

        for (
            const role of ["attacker", "target"]
        ) {
            const firstPosition =
                first[role].body.getPosition();

            const secondPosition =
                second[role].body.getPosition();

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
        }

        assert.equal(
            hasWeaponHumanContact(first),

            hasWeaponHumanContact(second),
        );
    }
});