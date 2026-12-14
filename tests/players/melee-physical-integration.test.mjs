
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
    collectPlayerContacts,
} from "../../src/players/player-contact.ts";

import {
    synchronizeMeleePhysics,
} from "../../src/weapons/held-melee-physics.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    createMeleeEquipmentState,
} from "../../src/weapons/melee-equipment-state.ts";

import {
    collectMeleeStunContacts,
} from "../../src/combat/melee-stun-contacts.ts";

import {
    createMeleeStunState,

    processMeleeStunContacts,

    calculateDeterministicStunRoll,
} from "../../src/combat/melee-stun-state.ts";

import {
    createMeleeSlowState,

    processMeleeSlowContacts,

    isPlayerSlowed,
} from "../../src/combat/melee-slow-state.ts";


const SCALE = 30;

const TICK_RATE = 20;


/**
 * Finds a deterministic generated weapon
 * satisfying the required test conditions.
 */
function findWeapon(predicate) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                1,

                "katana",

                seed,
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        if (predicate(weapon, statistics)) {
            return {
                weapon,

                statistics,
            };
        }
    }

    throw new Error(
        "Required melee test weapon not found",
    );
}


/**
 * Creates a real physical human player
 * holding an individually generated weapon.
 */
function createArmedHuman(predicate) {
    const {
        world,

        geometry: pl,
    } = createTestPhysicsWorld();

    const {
        weapon,

        statistics,
    } = findWeapon(predicate);

    const definition =
        getCharacterDefinition("human");

    const radius =
        definition.collisionRadius / SCALE;

    const body = world.createBody({
        type: "dynamic",

        position: pl.Vec2(0, 0),

        fixedRotation: true,

        linearDamping: 0,
    });

    body.createFixture(
        pl.Circle(radius),

        {
            density: definition.density,

            friction: 0.2,

            restitution: 0,

            ...getPlayerCollisionFilter(
                "human",

                true,
            ),
        },
    );

    const human =
        createCharacterPlayerState(
            world.idOf(body),

            0,

            "human",
        );

    human.aim = 0;

    human.move = [0, 0];

    const equipment =
        createMeleeEquipmentState();

    equipment.equipped["player:alice"] =
        weapon;

    equipment.nextInstanceId = 2;

    // Use the actual production melee fixture.
    synchronizeMeleePhysics(
        body,

        pl,

        human,

        true,

        weapon.weaponId,

        statistics.heightBonus,

        SCALE,

        TICK_RATE,
    );

    world.step(
        1 / TICK_RATE,

        8,

        3,
    );

    return {
        world,

        pl,

        body,

        human,

        weapon,

        statistics,

        equipment,

        players: {
            alice: human,
        },
    };
}


/**
 * Finds the actual attached melee fixture.
 */
function getWeaponFixture(body) {
    let fixture = body.getFixtureList();

    while (fixture) {
        if (
            fixture.getFilterCategoryBits() ===
            COLLISION_BITS.MELEE_WEAPON
        ) {
            return fixture;
        }

        fixture = fixture.getNext();
    }

    throw new Error(
        "Physical melee fixture not found",
    );
}


/**
 * Places a zombie in contact with the
 * outer end of the physical melee weapon.
 */
function addZombieAtWeaponTip(context) {
    const {
        world,

        pl,

        body,

        players,
    } = context;

    const fixture =
        getWeaponFixture(body);

    const bounds =
        fixture.getAABB(0);

    const definition =
        getCharacterDefinition("zombie");

    const radius =
        definition.collisionRadius / SCALE;

    const targetX =
        bounds.upperBound.x +
        radius - 0.1;

    const targetY =
        (
            bounds.lowerBound.y +
            bounds.upperBound.y
        ) / 2;

    const zombieBody =
        world.createBody({
            type: "dynamic",

            position: pl.Vec2(
                targetX,

                targetY,
            ),

            fixedRotation: true,
        });

    zombieBody.createFixture(
        pl.Circle(radius),

        {
            density: definition.density,

            friction: 0.2,

            restitution: 0,

            ...getPlayerCollisionFilter(
                "zombie",

                true,
            ),
        },
    );

    players.bob =
        createCharacterPlayerState(
            world.idOf(zombieBody),

            1,

            "green-zombie",
        );

    world.step(
        1 / TICK_RATE,

        8,

        3,
    );

    return zombieBody;
}


function collectEffects(context) {
    return collectMeleeStunContacts(
        context.players,

        context.world,

        context.equipment,

        true,
    );
}

test("randomized melee fixtures produce weapon-only status effect contacts", () => {
    const context =
        createArmedHuman(
            (weapon, statistics) =>
                statistics.heightBonus > 0 &&

                (
                    statistics.stunChancePercent > 0 ||

                    statistics.slowChancePercent > 0
                ),
        );

    addZombieAtWeaponTip(context);

    const contacts =
        collectEffects(context);

    assert.equal(
        contacts.length,

        1,
    );

    const contact = contacts[0];

    assert.equal(
        contact.attackerId,

        "alice",
    );

    assert.equal(
        contact.targetId,

        "bob",
    );

    assert.equal(
        contact.instanceId,

        context.weapon.instanceId,
    );

    assert.equal(
        contact.seed,

        context.weapon.seed,
    );

    assert.equal(
        contact.chancePercent,

        context.statistics.stunChancePercent,
    );

    assert.equal(
        contact.durationSeconds,

        context.statistics.stunDurationSeconds,
    );

    assert.equal(
        contact.slowChancePercent,

        context.statistics.slowChancePercent,
    );

    assert.equal(
        contact.slowDurationSeconds,

        context.statistics.slowDurationSeconds,
    );

    // The weapon fixture must not be treated
    // as direct human-to-zombie body contact.
    const bodyContacts =
        collectPlayerContacts(
            context.players,

            context.world,
        );

    assert.equal(
        bodyContacts.length,

        0,
    );
});

test("physical melee contact supports slow without stun chance", () => {
    const context =
        createArmedHuman(
            (weapon, statistics) =>
                statistics.stunChancePercent === 0 &&

                statistics.slowChancePercent > 0,
        );

    addZombieAtWeaponTip(context);

    const contacts =
        collectEffects(context);

    assert.equal(
        contacts.length,

        1,
    );

    const contact = contacts[0];

    assert.equal(
        contact.chancePercent,

        0,
    );

    assert.ok(
        contact.slowChancePercent > 0,
    );

    assert.ok(
        contact.slowDurationSeconds > 0,
    );

    // Find a deterministic tick at which
    // the actual generated slow chance succeeds.
    let successfulTick = -1;

    for (let tick = 0; tick < 10000; tick++) {
        const roll =
            calculateDeterministicStunRoll(
                contact,

                tick,

                "slow",
            );

        if (
            roll <
            contact.slowChancePercent / 100
        ) {
            successfulTick = tick;

            break;
        }
    }

    assert.ok(
        successfulTick >= 0,
    );

    const stunState =
        createMeleeStunState();

    const slowState =
        createMeleeSlowState();

    const stuns =
        processMeleeStunContacts(
            stunState,

            contacts,

            context.players,

            successfulTick,

            TICK_RATE,

            true,
        );

    const slows =
        processMeleeSlowContacts(
            slowState,

            contacts,

            context.players,

            successfulTick,

            TICK_RATE,

            true,
        );

    assert.equal(
        stuns.length,

        0,
    );

    assert.equal(
        slows.length,

        1,
    );

    assert.equal(
        isPlayerSlowed(
            slowState,

            "bob",

            successfulTick + 1,
        ),

        true,
    );
});

test("Normal physical melee weapons cannot activate status effects", () => {
    const context =
        createArmedHuman(
            weapon =>
                weapon.rarity === "normal",
        );

    addZombieAtWeaponTip(context);

    assert.equal(
        context.statistics.stunChancePercent,

        0,
    );

    assert.equal(
        context.statistics.slowChancePercent,

        0,
    );

    assert.equal(
        context.statistics.stunDurationSeconds,

        0,
    );

    assert.equal(
        context.statistics.slowDurationSeconds,

        0,
    );

    // Normal weapons still have solid physics.
    const fixture =
        getWeaponFixture(
            context.body,
        );

    assert.equal(
        fixture.isSensor(),

        false,
    );

    const contacts =
        collectEffects(context);

    const stunState =
        createMeleeStunState();

    const slowState =
        createMeleeSlowState();

    const stuns =
        processMeleeStunContacts(
            stunState,

            contacts,

            context.players,

            100,

            TICK_RATE,

            true,
        );

    const slows =
        processMeleeSlowContacts(
            slowState,

            contacts,

            context.players,

            100,

            TICK_RATE,

            true,
        );

    assert.equal(
        stuns.length,

        0,
    );

    assert.equal(
        slows.length,

        0,
    );
});

test("Normal melee weapons physically push debris without status effects", () => {
    const context =
        createArmedHuman(
            weapon =>
                weapon.rarity === "normal",
        );

    const {
        world,

        pl,

        body,
    } = context;

    const fixture =
        getWeaponFixture(body);

    const bounds =
        fixture.getAABB(0);

    const debrisRadius = 0.25;

    const debrisX =
        bounds.upperBound.x +
        debrisRadius + 0.02;

    const debrisY =
        (
            bounds.lowerBound.y +
            bounds.upperBound.y
        ) / 2;

    const debris =
        world.createBody({
            type: "dynamic",

            position: pl.Vec2(
                debrisX,

                debrisY,
            ),

            linearDamping: 0,
        });

    debris.createFixture(
        pl.Circle(debrisRadius),

        {
            density: 1,

            friction: 0.2,

            restitution: 0,

            filterCategoryBits:
                COLLISION_BITS.ENVIRONMENT_OBJECT,

            filterMaskBits:
                COLLISION_BITS.PLAYER |

                COLLISION_BITS.MELEE_WEAPON |

                COLLISION_BITS.ENVIRONMENT_OBJECT |

                COLLISION_BITS.WALL,
        },
    );

    const originalX =
        debris.getPosition().x;

    // Move the attached weapon into the debris.
    for (let tick = 0; tick < 10; tick++) {
        body.setLinearVelocity(
            pl.Vec2(2, 0),
        );

        world.step(
            1 / TICK_RATE,

            8,

            3,
        );
    }

    assert.ok(
        debris.getPosition().x >
        originalX + 0.01,

        "Normal melee weapon did not move debris",
    );

    // Debris must not be classified as a
    // zombie status effect target.
    assert.equal(
        collectEffects(context).length,

        0,
    );
});
