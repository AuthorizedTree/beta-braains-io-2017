
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

import {
    COLLISION_BITS,
} from "../../src/physics/collision-filters.ts";

import {
    collectMeleeStunContacts,
} from "../../src/combat/melee-stun-contacts.ts";

import {
    createMeleeEquipmentState,

    getEquippedMeleeStatistics,
} from "../../src/weapons/melee-equipment-state.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

function createFixture(options = {}) {
    const settings = {
        touching: true,

        sensor: false,

        weaponFixture: true,

        targetFaction: "zombie",

        targetAlive: true,

        attackerAlive: true,

        equipped: true,

        ...options,
    };

    const {
        world: physics,

        geometry: pl
    } = createTestPhysicsWorld();

    const attacker =
        physics.createBody({
            type: "dynamic",

            position: pl.Vec2(0, 0),

            fixedRotation: true,
        });

    // Ordinary human body.
    attacker.createFixture(
        pl.Circle(0.5),

        {
            density: 1,

            filterCategoryBits:
                COLLISION_BITS.PLAYER,

            filterMaskBits:
                COLLISION_BITS.PLAYER,
        },
    );

    if (settings.weaponFixture) {
        attacker.createFixture(
            pl.Box(
                0.75,

                0.15,

                pl.Vec2(1.5, 0),

                0,
            ),

            {
                density: 1,

                isSensor:
                    settings.sensor,

                filterCategoryBits:
                    COLLISION_BITS.MELEE_WEAPON,

                filterMaskBits:
                    COLLISION_BITS.PLAYER |
                    COLLISION_BITS.ZOMBIE |
                    COLLISION_BITS.ENVIRONMENT_OBJECT,
            },
        );
    }

    const target =
        physics.createBody({
            type: "dynamic",

            position: settings.touching
                ? pl.Vec2(
                    settings.weaponFixture
                        ? 2.15
                        : 0.8,

                    0,
                )
                : pl.Vec2(10, 0),

            fixedRotation: true,
        });

    const targetCategory =
        settings.targetFaction === "zombie"
            ? COLLISION_BITS.PLAYER |
                COLLISION_BITS.ZOMBIE
            : COLLISION_BITS.PLAYER;

    target.createFixture(
        pl.Circle(0.5),

        {
            density: 1,

            filterCategoryBits:
                targetCategory,

            filterMaskBits:
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.MELEE_WEAPON,
        },
    );

    const players = {
        alice: {
            body: physics.idOf(attacker),

            faction: "human",

            alive:
                settings.attackerAlive,
        },

        bob: {
            body: physics.idOf(target),

            faction:
                settings.targetFaction,

            alive:
                settings.targetAlive,
        },
    };

    const equipment =
        createMeleeEquipmentState();

    if (settings.equipped) {
        equipment.equipped["player:alice"] =
            createWeaponInstance(
                1,

                "katana",

                12345,
            );

        equipment.nextInstanceId = 2;
    }

    const world = physics;

    // Establish actual Planck contacts.
    physics.step(
        1 / 20,

        8,

        3,
    );

    return {
        players,

        world,

        equipment,
    };
}

function collect(
    fixture,

    enabled = true,
) {
    return collectMeleeStunContacts(
        fixture.players,

        fixture.world,

        fixture.equipment,

        enabled,
    );
}

test("physical weapon-to-zombie contact is collected", () => {
    const fixture =
        createFixture();

    const contacts =
        collect(fixture);

    assert.equal(
        contacts.length,

        1,
    );

    assert.equal(
        contacts[0].attackerId,

        "alice",
    );

    assert.equal(
        contacts[0].targetId,

        "bob",
    );

    assert.equal(
        contacts[0].instanceId,

        1,
    );
});

test("physical contact retrieves individual weapon stun chance", () => {
    const fixture =
        createFixture();

    const statistics =
        getEquippedMeleeStatistics(
            fixture.equipment,

            "alice",
        );

    const contacts =
        collect(fixture);

    assert.equal(
        contacts.length,

        1,
    );

    assert.equal(
        contacts[0].chancePercent,

        statistics.stunChancePercent,
    );

    assert.equal(
        contacts[0].durationSeconds,

        statistics.stunDurationSeconds,
    );

    assert.equal(
        contacts[0].slowChancePercent,

        statistics.slowChancePercent,
    );

    assert.equal(
        contacts[0].slowDurationSeconds,

        statistics.slowDurationSeconds,
    );

    assert.equal(
        contacts[0].durationSeconds,

        statistics.stunDurationSeconds,
    );

    assert.equal(
        contacts[0].slowChancePercent,

        statistics.slowChancePercent,
    );

    assert.equal(
        contacts[0].slowDurationSeconds,

        statistics.slowDurationSeconds,
    );
});

test("separated physical bodies produce no stun contact", () => {
    assert.deepEqual(
        collect(
            createFixture({
                touching: false,
            }),
        ),

        [],
    );
});

test("ordinary player body contact does not count as melee contact", () => {
    assert.deepEqual(
        collect(
            createFixture({
                weaponFixture: false,
            }),
        ),

        [],
    );
});

test("sensor overlaps do not count as physical melee contact", () => {
    assert.deepEqual(
        collect(
            createFixture({
                sensor: true,
            }),
        ),

        [],
    );
});

test("human targets are excluded from stun contacts", () => {
    assert.deepEqual(
        collect(
            createFixture({
                targetFaction: "human",
            }),
        ),

        [],
    );
});

test("inactive targets are excluded", () => {
    assert.deepEqual(
        collect(
            createFixture({
                targetAlive: false,
            }),
        ),

        [],
    );
});

test("inactive attackers are excluded", () => {
    assert.deepEqual(
        collect(
            createFixture({
                attackerAlive: false,
            }),
        ),

        [],
    );
});

test("unarmed attackers cannot produce stun contacts", () => {
    assert.deepEqual(
        collect(
            createFixture({
                equipped: false,
            }),
        ),

        [],
    );
});

test("disabled stun processing collects no contacts", () => {
    assert.deepEqual(
        collect(
            createFixture(),

            false,
        ),

        [],
    );
});
