import {
    COLLISION_BITS
} from "../../src/physics/collision-filters.ts";

import test from "node:test";
import assert from "node:assert/strict";

import {
    MELEE_WEAPON_IDS,
    getMeleeWeaponDefinition
} from "../../src/weapons/melee-definitions.ts";

import {
    MELEE_PUSH_CONFIG
} from "../../src/weapons/held-melee.ts";

import {
    attachMeleeFixture,
    removeMeleeFixture,
    findMeleeFixture,
    updateMeleeRotation
} from "../../src/weapons/held-melee-physics.ts";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    collectPlayerContacts
} from "../../src/players/player-contact.ts";

const SCALE = 30;
const TICK_RATE = 20;

const CROWBAR_DEFINITION =
    getMeleeWeaponDefinition("crowbar");

const CROWBAR_LENGTH =
    CROWBAR_DEFINITION.length;

const CROWBAR_THICKNESS =
    CROWBAR_DEFINITION.width;

const PLAYER_RADIUS = 20;

const HOLD_GAP =
    MELEE_PUSH_CONFIG.holdGap;

const WEAPON_START =
    PLAYER_RADIUS + HOLD_GAP;

const NORMAL_REACH =
    WEAPON_START + CROWBAR_LENGTH;

const EXTENDED_REACH =
    WEAPON_START + CROWBAR_LENGTH * 1.5;

function createContext(
    crateX = 205,
    crateY = 100
) {
    const { world, geometry } =
        createTestPhysicsWorld();

    const human = world.createBody({
        type: "dynamic",

        position: geometry.Vec2(
            100 / SCALE,
            100 / SCALE
        ),

        fixedRotation: true
    });

    human.createFixture(
        geometry.Circle(20 / SCALE),
        {
            density: 2,

            friction: 0.2,

            filterCategoryBits:
                COLLISION_BITS.PLAYER,

            filterMaskBits:
                COLLISION_BITS.WALL |
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.ENVIRONMENT_OBJECT
        }
    );

    const crate = world.createBody({
        type: "dynamic",

        position: geometry.Vec2(
            crateX / SCALE,
            crateY / SCALE
        ),

        linearDamping: 6,
        angularDamping: 8
    });

    crate.createFixture(
        geometry.Box(
            15 / SCALE,
            15 / SCALE
        ),
        {
            density: 1,

            friction: 0.3,

            filterCategoryBits:
                COLLISION_BITS.ENVIRONMENT_OBJECT,

            filterMaskBits:
                COLLISION_BITS.WALL |
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.MELEE_WEAPON |
                COLLISION_BITS.ENVIRONMENT_OBJECT
        }
    );

    function step(
        moveX = 0,
        moveY = 0,
        aim = 0
    ) {
        updateMeleeRotation(
            human,
            aim,
            TICK_RATE
        );

        human.setLinearVelocity(
            geometry.Vec2(
                moveX * 180 / SCALE,
                moveY * 180 / SCALE
            )
        );

        world.step(
            1 / TICK_RATE,
            8,
            3
        );
    }

    return {
        world,
        geometry,
        human,
        crate,
        step
    };
}

// 1
test("attaches solid collision fixtures for all six melee weapons", () => {
    for (const weaponId of MELEE_WEAPON_IDS) {
        const context = createContext();

        const initialMass =
            context.human.getMass();

        attachMeleeFixture(
            context.human,
            context.geometry,
            weaponId,
            0,
            SCALE
        );

        findMeleeFixture(context.human)
            .setFilterMaskBits(
                COLLISION_BITS.ENVIRONMENT_OBJECT |
                COLLISION_BITS.PLAYER
            );

        const fixture =
            findMeleeFixture(
                context.human
            );

        assert.ok(fixture);

        assert.equal(
            fixture.isSensor(),
            false
        );

        assert.equal(
            fixture.getShape().getType(),
            "polygon"
        );

        assert.ok(
            Math.abs(
                context.human.getMass() -
                initialMass
            ) < 0.000001
        );
    }
});

// 2
test("increases physical collision reach through the height bonus", () => {
    const context = createContext();

    // Select a point beyond the ordinary
    // weapon but inside the extended weapon.
    const testDistance =
        (NORMAL_REACH + EXTENDED_REACH) / 2;

    const point =
        context.geometry.Vec2(
            (100 + testDistance) / SCALE,
            100 / SCALE
        );

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        0,
        SCALE
    );

    const normalFixture =
        findMeleeFixture(context.human);

    assert.ok(normalFixture);

    // The ordinary weapon cannot reach.
    assert.equal(
        normalFixture.testPoint(point),
        false
    );

    removeMeleeFixture(
        context.human
    );

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        50,
        SCALE
    );

    const extendedFixture =
        findMeleeFixture(context.human);

    assert.ok(extendedFixture);

    // The extended weapon can reach.
    assert.equal(
        extendedFixture.testPoint(point),
        true
    );
});

// 3
test("physically pushes debris forward using the held weapon", () => {
    const context = createContext();

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        0,
        SCALE
    );

    const initialX =
        context.crate.getPosition().x;

    for (let i = 0; i < 15; i++) {
        context.step(1, 0, 0);
    }

    assert.ok(
        context.crate.getPosition().x >
        initialX + 0.05
    );
});

// 4
test("physically pushes debris sideways while strafing", () => {
    const context =
        createContext(155, 125);

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        0,
        SCALE
    );

    const initialY =
        context.crate.getPosition().y;

    // Aim right but move downward.
    for (let i = 0; i < 10; i++) {
        context.step(0, 1, 0);
    }

    assert.ok(
        context.crate.getPosition().y >
        initialY + 0.05
    );
});

// 5
test("physically moves debris by rotating without movement input", () => {
    // Place debris beside the calibrated
    // weapon's rotational path.
    const crateX =
        100 +
        WEAPON_START +
        CROWBAR_LENGTH * 0.55;

    const crateY = 128;

    const context =
        createContext(crateX, crateY);

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        0,
        SCALE
    );

    const initialY =
        context.crate.getPosition().y;

    // Rotate clockwise from right to down
    // without applying movement input.
    for (let i = 0; i < 15; i++) {
        context.step(
            0,
            0,
            16384
        );
    }

    const finalY =
        context.crate.getPosition().y;

    assert.ok(
        finalY > initialY + 0.01,

        `Expected rotational debris movement. ` +
        `Initial Y: ${initialY}, ` +
        `Final Y: ${finalY}`
    );
});

// 6
test("removes the physical weapon without removing the player circle", () => {
    const context = createContext();

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        0,
        SCALE
    );

    removeMeleeFixture(
        context.human
    );

    assert.equal(
        findMeleeFixture(
            context.human
        ),
        null
    );

    const remaining =
        context.human.getFixtureList();

    assert.equal(
        remaining.getShape().getType(),
        "circle"
    );

    assert.ok(!remaining.getNext());

    assert.equal(
        context.human.isFixedRotation(),
        true
    );
});

// 7
test("does not treat weapon-only zombie contact as direct player contact", () => {
    const context =
        createContext(500, 500);

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        0,
        SCALE
    );

    // Retrieve the actual weapon fixture.
    const weaponFixture =
        findMeleeFixture(
            context.human
        );

    assert.ok(weaponFixture);

    // Explicitly enable weapon-to-player
    // collisions for this test only.
    weaponFixture.setFilterCategoryBits(
        COLLISION_BITS.MELEE_WEAPON
    );

    weaponFixture.setFilterMaskBits(
        COLLISION_BITS.ENVIRONMENT_OBJECT |
        COLLISION_BITS.PLAYER
    );

    const ZOMBIE_RADIUS = 20;

    // Account for the new six-pixel
    // rear weapon attachment inset.
    const adjustedNormalReach =
        NORMAL_REACH - 6;

    // Position the zombie so its circle
    // overlaps the weapon tip by two pixels.
    const zombieX =
        100 +
        adjustedNormalReach +
        ZOMBIE_RADIUS -
        2;

    const zombie =
        context.world.createBody({
            type: "dynamic",

            position:
                context.geometry.Vec2(
                    zombieX / SCALE,
                    100 / SCALE
                ),

            fixedRotation: true
        });

    zombie.createFixture(
        context.geometry.Circle(
            20 / SCALE
        ),
        {
            density: 2,

            filterCategoryBits:
                COLLISION_BITS.PLAYER,

            filterMaskBits:
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.MELEE_WEAPON
        }
    );

    const players = {
        human:
            createCharacterPlayerState(
                context.world.idOf(
                    context.human
                ),
                0,
                "human"
            ),

        zombie:
            createCharacterPlayerState(
                context.world.idOf(zombie),
                1,
                "red-zombie"
            )
    };

    let touching = false;

    // Allow physics contact processing
    // across several simulation ticks.
    for (let i = 0; i < 5; i++) {
        context.step(0, 0, 0);

        let edge =
            context.human.getContactList();

        while (edge) {
            const contact = edge.contact;

            if (
                edge.other === zombie &&
                contact.isTouching() &&
                (
                    contact.getFixtureA() ===
                        weaponFixture ||

                    contact.getFixtureB() ===
                        weaponFixture
                )
            ) {
                touching = true;
            }

            edge = edge.next;
        }

        // Weapon contact must never be
        // reported as direct body contact.
        assert.deepEqual(
            collectPlayerContacts(
                players,
                context.world
            ),

            []
        );
    }

    assert.equal(
        touching,
        true,
        "Expected actual weapon-to-zombie contact"
    );
});


// 8
test("allows melee weapons through walls while keeping the player blocked", () => {
    const context =
        createContext(500, 500);

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        0,
        SCALE
    );

    const wall =
        context.world.createBody({
            type: "static",

            position:
                context.geometry.Vec2(
                    150 / SCALE,
                    100 / SCALE
                )
        });

    wall.createFixture(
        context.geometry.Box(
            5 / SCALE,
            100 / SCALE
        ),
        {
            filterCategoryBits:
                COLLISION_BITS.WALL,

            filterMaskBits:
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.ENVIRONMENT_OBJECT
        }
    );

    // The weapon initially extends through
    // the wall, but the player does not.
    context.step(0, 0, 0);

    let edge =
        context.human.getContactList();

    while (edge) {
        if (edge.other === wall) {
            assert.equal(
                edge.contact.isTouching(),
                false
            );
        }

        edge = edge.next;
    }

    // Turn the weapon away from the wall.
    for (let i = 0; i < 10; i++) {
        context.step(0, 0, 16384);
    }

    assert.ok(
        Math.abs(
            context.human.getAngle() -
            Math.PI / 2
        ) < 0.01
    );

    // The player must still be blocked.
    for (let i = 0; i < 30; i++) {
        context.step(1, 0, 0);
    }

    assert.ok(
        context.human.getPosition().x *
            SCALE <= 126.5
    );
});

test("prevents melee weapons from pushing debris through walls", () => {
    const context = createContext(205, 100);

    attachMeleeFixture(
        context.human,
        context.geometry,
        "crowbar",
        0,
        SCALE
    );

    const wall = context.world.createBody({
        type: "static",

        position: context.geometry.Vec2(
            260 / SCALE,
            100 / SCALE
        )
    });

    wall.createFixture(
        context.geometry.Box(
            5 / SCALE,
            100 / SCALE
        ),
        {
            friction: 0,
            restitution: 0,

            filterCategoryBits:
                COLLISION_BITS.WALL,

            filterMaskBits:
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.ENVIRONMENT_OBJECT
        }
    );

    const initialX =
        context.crate.getPosition().x * SCALE;

    for (let i = 0; i < 40; i++) {
        context.step(1, 0, 0);

        const crateX =
            context.crate.getPosition().x * SCALE;

        // Wall begins at x = 255.
        // Crate half-width is 15 pixels.
        assert.ok(
            crateX <= 241.5,

            `Crate penetrated wall: ${crateX}`
        );
    }

    const finalX =
        context.crate.getPosition().x * SCALE;

    assert.ok(
        finalX > initialX + 2,
        "Expected weapon to move the crate"
    );
});
