import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    synchronizeMeleePhysics,
} from "../../src/weapons/held-melee-physics.ts";

import {
    createTestPhysicsWorld,
} from "../../scripts/lib/test-physics-world.mjs";

import {
    createEnvironmentBodies,
} from "../../src/physics/object-physics.ts";

import {
    COLLISION_BITS,
    getPlayerCollisionFilter,
} from "../../src/physics/collision-filters.ts";

import {
    getCharacterDefinition,
} from "../../src/players/character-registry.ts";

import test from "node:test";
import assert from "node:assert/strict";

import {
    HIDDEN_ITEM_RADIUS,
    createHiddenItemSlots,
    objectCoversItemSlot,
    isHiddenItemCovered,
    updateHiddenItemCoverage,
    getExposedHiddenItemSlots
} from "../../src/loot/hidden-item-slots.ts";

import {
    getObjectDefinition
} from "../../src/environment/object-registry.ts";

import {
    createEnvironmentRenderObjects
} from "../../src/environment/object-render-state.ts";

import {
    createSyncTestEnvironment,
    getSyncTestDefinition
} from "../../src/environment/environment-sync-fixture.ts";

import {
    createPushingLab
} from "../../scripts/lib/pushing-lab.mjs";

import {
    createEnvironmentInteractionDiagnostics,

    createHiddenLootCoverageDiagnostics,
} from "../../src/environment/environment-interaction-diagnostics.ts";

const SCALE = 30;

// Explicitly mark synthetic laboratory objects
// as eligible for controlled coverage tests.
function resolveEligibleDefinition(mapId, gid) {
    const definition =
        getObjectDefinition(mapId, gid);

    if (!definition) {
        return undefined;
    }

    return {
        ...definition,

        lootEligible: true
    };
}

function createContext() {
    const lab = createPushingLab();

    const slots = createHiddenItemSlots(
        lab.environment,
        resolveEligibleDefinition
    );

    const slot = Object.values(slots)[0];

    function readObjects() {
        return createEnvironmentRenderObjects(
            lab.environment,
            lab.world,
            SCALE
        );
    }

    return {
        lab,
        slots,
        slot,
        readObjects
    };
}

const HIDDEN_ITEM_TEST_MELEE_WEAPONS = [
    "stick",
    "drumstick",
    "crowbar",
    "bat",
    "katana",
    "swordfish",
];

const HIDDEN_ITEM_TEST_HEIGHT_BONUSES = [
    0,
    30,
];

const HIDDEN_ITEM_TEST_TICK_RATE = 20;

const HIDDEN_ITEM_TEST_PUSH_SPEED = 2;

const HIDDEN_ITEM_TEST_MAX_TICKS = 300;

const HIDDEN_ITEM_TEST_ZOMBIE_TYPES = [
    "red-zombie",
    "green-zombie",
    "purple-zombie",
];

const HIDDEN_ITEM_TEST_HUMAN_DEFINITION =
    getCharacterDefinition("human");

const HIDDEN_ITEM_TEST_HUMAN_RADIUS =
    HIDDEN_ITEM_TEST_HUMAN_DEFINITION
        .collisionRadius / SCALE;

function createMeleeHiddenItemContext(
    weaponId,

    heightBonus = 0,

    characterType = "human",
) {
    // Reuse the existing laboratory's
    // environmental object configuration.
    const original = createContext();

    const environment =
        structuredClone(
            original.lab.environment,
        );

    // Remove associations with the original
    // laboratory's physics world.
    for (
        const object of
            Object.values(environment)
    ) {
        object.body = null;
    }

    // Create an isolated physics world.
    const {
        world,

        geometry: pl,
    } = createTestPhysicsWorld();

    // Recreate the registered environmental bodies.
    createEnvironmentBodies(
        world,

        pl,

        environment,

        SCALE,

        resolveEligibleDefinition,
    );

    // Generate fixed hidden item locations.
    const slots =
        createHiddenItemSlots(
            environment,

            resolveEligibleDefinition,
        );

    const slot =
        Object.values(slots)[0];

    assert.ok(
        slot,

        "No hidden item slot was created",
    );

    function readObjects() {
        return createEnvironmentRenderObjects(
            environment,

            world,

            SCALE,
        );
    }

    const sourceObject =
        readObjects().find(
            object =>
                object.id ===
                slot.sourceObjectId,
        );

    assert.ok(
        sourceObject,

        "The hidden item source object was not found",
    );

    const debris =
        world.bodyOf(
            sourceObject.bodyId,
        );

    assert.ok(
        debris,

        "The hidden item source has no physics body",
    );

    // Place the human to the left of the
    // environmental object's collision boundary.
    const body =
        world.createBody({
            type: "dynamic",

            position:
                pl.Vec2(
                    sourceObject.x / SCALE -
                        sourceObject.collisionWidth /
                            (2 * SCALE) -
                        6,

                    sourceObject.y / SCALE,
                ),

            angle: 0,

            fixedRotation: true,

            linearDamping: 0,

            bullet: false,
        });

    const player =
        createCharacterPlayerState(
            world.idOf(body),

            0,

            characterType,
        );

    player.aim = 0;

    const characterDefinition =
        getCharacterDefinition(
            player.faction,
        );

    const characterRadius =
        characterDefinition.collisionRadius /
        SCALE;

    const equipped =
        player.faction === "human";

    body.createFixture(
        pl.Circle(
            characterRadius,
        ),

        {
            density:
                characterDefinition.density,

            friction: 0.2,

            restitution: 0,

            ...getPlayerCollisionFilter(
                player.faction,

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

        HIDDEN_ITEM_TEST_TICK_RATE,
    );

    // Establish the initial coverage state.
    updateHiddenItemCoverage(
        slots,

        readObjects(),
    );

    assert.equal(
        slot.covered,

        true,

        "The loot location must initially be covered",
    );

    return {
        world,

        pl,

        environment,

        slots,

        slot,

        readObjects,

        sourceObject,

        debris,

        body,

        player,

        weaponId,

        heightBonus,

        characterType,

        equipped,
    };
}

function hasHiddenItemWeaponContact(
    context,

    requiredCategory =
        COLLISION_BITS.MELEE_WEAPON,
) {
    for (
        let edge =
            context.body.getContactList();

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
                context.body &&

            fixtureB.getBody() ===
                context.debris &&

            (
                categoryA &
                    requiredCategory
            ) !== 0 &&

            (
                categoryB &
                    COLLISION_BITS.ENVIRONMENT_OBJECT
            ) !== 0;

        const reverse =
            fixtureB.getBody() ===
                context.body &&

            fixtureA.getBody() ===
                context.debris &&

            (
                categoryB &
                    requiredCategory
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

function advanceMeleeHiddenItemContext(
    context,

    movementX =
        HIDDEN_ITEM_TEST_PUSH_SPEED,

    movementY = 0,
) {
    synchronizeMeleePhysics(
        context.body,

        context.pl,

        context.player,

        context.equipped,

        context.weaponId,

        context.heightBonus,

        SCALE,

        HIDDEN_ITEM_TEST_TICK_RATE,
    );

    context.body.setLinearVelocity(
        context.pl.Vec2(
            movementX,

            movementY,
        ),
    );

    // Advance the physical simulation once.
    context.world.step(
        1 / HIDDEN_ITEM_TEST_TICK_RATE,

        8,

        3,
    );

    // Read the latest authoritative transforms.
    const objects =
        context.readObjects();

    // Recalculate hidden item coverage
    // after the environmental bodies move.
    const transitions =
        updateHiddenItemCoverage(
            context.slots,

            objects,
        );

    return {
        transitions,

        weaponContact:
            hasHiddenItemWeaponContact(
                context,
            ),

        covered:
            context.slot.covered,
    };
}

function countHiddenItemWeaponFixtures(
    context,
) {
    let count = 0;

    for (
        let fixture =
            context.body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        if (
            (
                fixture.getFilterCategoryBits() &
                    COLLISION_BITS.MELEE_WEAPON
            ) !== 0
        ) {
            count++;
        }
    }

    return count;
}

function runMeleeHiddenItemExposure(
    weaponId,

    heightBonus = 0,
) {
    const context =
        createMeleeHiddenItemContext(
            weaponId,

            heightBonus,
        );

    const initialSlot = {
        id: context.slot.id,

        sourceObjectId:
            context.slot.sourceObjectId,

        mapId: context.slot.mapId,

        x: context.slot.x,

        y: context.slot.y,

        radius: context.slot.radius,
    };

    const initialPosition =
        context.debris.getPosition();

    const initialX =
        initialPosition.x;

    const initialY =
        initialPosition.y;

    let weaponContactObserved = false;

    let exposureTick = null;

    const history = [];

    for (
        let tick = 0;

        tick < HIDDEN_ITEM_TEST_MAX_TICKS;

        tick++
    ) {
        const result =
            advanceMeleeHiddenItemContext(
                context,
            );

        weaponContactObserved =
            weaponContactObserved ||
            result.weaponContact;

        const position =
            context.debris.getPosition();

        history.push({
            tick,

            x: position.x,

            y: position.y,

            angle:
                context.debris.getAngle(),

            covered:
                context.slot.covered,

            transitions:
                result.transitions,

            weaponContact:
                result.weaponContact,
        });

        if (!context.slot.covered) {
            exposureTick = tick + 1;

            break;
        }
    }

    const finalPosition =
        context.debris.getPosition();

    const displacement =
        Math.hypot(
            finalPosition.x - initialX,

            finalPosition.y - initialY,
        ) * SCALE;

    assert.equal(
        weaponContactObserved,

        true,

        `${weaponId}: no physical melee contact was observed`,
    );

    assert.notEqual(
        exposureTick,

        null,

        `${weaponId}: hidden loot was not exposed`,
    );

    assert.equal(
        context.slot.covered,

        false,
    );

    assert.ok(
        displacement > 0,

        `${weaponId}: debris did not physically move`,
    );

    return {
        context,

        initialSlot,

        history,

        exposureTick,

        displacement,

        weaponContactObserved,
    };
}

// 1
test("creates no hidden item slots for an empty environment", () => {
    assert.deepEqual(
        createHiddenItemSlots({}),
        {}
    );
});

// 2
test("creates fixed hidden item locations from eligible objects", () => {
    const { slot } = createContext();

    assert.equal(
        slot.id,
        "loot:two-houses:1"
    );

    assert.equal(
        slot.sourceObjectId,
        "two-houses:1"
    );

    assert.equal(slot.mapId, "two-houses");

    assert.equal(slot.x, 360);

    assert.equal(slot.y, 300);

    assert.equal(slot.radius, HIDDEN_ITEM_RADIUS);

    assert.equal(slot.covered, true);
});

test("all zombie types can expose hidden loot through physical body pushing", () => {
    const results = [];

    for (
        const characterType of
            HIDDEN_ITEM_TEST_ZOMBIE_TYPES
    ) {
        const context =
            createMeleeHiddenItemContext(
                "katana",

                0,

                characterType,
            );

        assert.equal(
            context.player.faction,

            "zombie",
        );

        assert.equal(
            context.player.characterType,

            characterType,
        );

        assert.equal(
            context.equipped,

            false,
        );

        assert.equal(
            countHiddenItemWeaponFixtures(
                context,
            ),

            0,
        );

        assert.equal(
            context.slot.covered,

            true,
        );

        const initialSlot = {
            id: context.slot.id,

            sourceObjectId:
                context.slot.sourceObjectId,

            mapId: context.slot.mapId,

            x: context.slot.x,

            y: context.slot.y,

            radius: context.slot.radius,
        };

        const initialPosition =
            context.debris.getPosition();

        const initialX =
            initialPosition.x;

        const initialY =
            initialPosition.y;

        let contactTick = null;

        let exposureTick = null;

        for (
            let tick = 1;

            tick <= HIDDEN_ITEM_TEST_MAX_TICKS;

            tick++
        ) {
            advanceMeleeHiddenItemContext(
                context,

                HIDDEN_ITEM_TEST_PUSH_SPEED,

                0,
            );

            const bodyContact =
                hasHiddenItemWeaponContact(
                    context,

                    COLLISION_BITS.PLAYER,
                );

            if (
                bodyContact &&
                contactTick === null
            ) {
                contactTick = tick;
            }

            assert.equal(
                countHiddenItemWeaponFixtures(
                    context,
                ),

                0,

                `${characterType}: unauthorized melee fixture`,
            );

            assert.deepEqual(
                {
                    id: context.slot.id,

                    sourceObjectId:
                        context.slot.sourceObjectId,

                    mapId:
                        context.slot.mapId,

                    x: context.slot.x,

                    y: context.slot.y,

                    radius:
                        context.slot.radius,
                },

                initialSlot,

                `${characterType}: loot identity changed`,
            );

            if (!context.slot.covered) {
                exposureTick = tick;

                break;
            }
        }

        assert.notEqual(
            contactTick,

            null,

            `${characterType}: no physical body contact was observed`,
        );

        assert.notEqual(
            exposureTick,

            null,

            `${characterType}: hidden loot was not exposed`,
        );

        assert.ok(
            contactTick <= exposureTick,

            "Loot was exposed before physical contact",
        );

        assert.equal(
            context.slot.covered,

            false,
        );

        assert.ok(
            getExposedHiddenItemSlots(
                context.slots,
            ).some(
                slot =>
                    slot.id ===
                    initialSlot.id,
            ),
        );

        const finalPosition =
            context.debris.getPosition();

        const displacement =
            Math.hypot(
                finalPosition.x - initialX,

                finalPosition.y - initialY,
            ) * SCALE;

        assert.ok(
            displacement > 0,

            `${characterType}: debris did not physically move`,
        );

        results.push({
            characterType,

            contactTick,

            exposureTick,

            exposureSeconds:
                exposureTick /
                HIDDEN_ITEM_TEST_TICK_RATE,

            displacementPx:
                Number(
                    displacement.toFixed(2),
                ),

            weaponFixtures:
                countHiddenItemWeaponFixtures(
                    context,
                ),
        });
    }

    console.table(results);
});
// 3
test("does not create loot slots for the Fortress development fixture", () => {
    const environment =
        createSyncTestEnvironment(
            "fortress-v1",
            []
        );

    const slots = createHiddenItemSlots(
        environment,
        getSyncTestDefinition
    );

    assert.deepEqual(slots, {});
});

test("stationary debris preserves hidden loot coverage despite nearby armed players", () => {
    const context =
        createMeleeHiddenItemContext(
            "swordfish",

            30,

            "human",
        );

    const EPSILON = 1e-6;

    const STATIONARY_TICKS = 100;

    assert.equal(
        context.player.faction,

        "human",
    );

    assert.equal(
        context.equipped,

        true,
    );

    assert.equal(
        countHiddenItemWeaponFixtures(
            context,
        ),

        1,
    );

    assert.equal(
        context.slot.covered,

        true,

        "Loot must initially be covered",
    );

    // Preserve the original hidden loot state.
    const initialSlots =
        structuredClone(
            context.slots,
        );

    // Preserve the original debris position.
    const initialPosition =
        context.debris.getPosition();

    const initialX =
        initialPosition.x;

    const initialY =
        initialPosition.y;

    const initialAngle =
        context.debris.getAngle();

    for (
        let tick = 0;

        tick < STATIONARY_TICKS;

        tick++
    ) {
        // Keep the armed human stationary.
        const result =
            advanceMeleeHiddenItemContext(
                context,

                0,

                0,
            );

        assert.equal(
            context.slot.covered,

            true,

            `Tick ${tick}: stationary debris incorrectly exposed its loot`,
        );

        assert.equal(
            result.transitions,

            0,

            `Tick ${tick}: unexpected coverage transition`,
        );

        assert.equal(
            result.weaponContact,

            false,

            `Tick ${tick}: unexpected melee contact`,
        );

        assert.equal(
            hasHiddenItemWeaponContact(
                context,

                COLLISION_BITS.PLAYER,
            ),

            false,

            `Tick ${tick}: unexpected player body contact`,
        );

        assert.equal(
            countHiddenItemWeaponFixtures(
                context,
            ),

            1,

            "The equipped melee fixture was lost or duplicated",
        );

        assert.deepEqual(
            context.slots,

            initialSlots,

            `Tick ${tick}: hidden loot state changed`,
        );
    }

    const finalPosition =
        context.debris.getPosition();

    const displacement =
        Math.hypot(
            finalPosition.x - initialX,

            finalPosition.y - initialY,
        );

    const angularDisplacement =
        Math.abs(
            context.debris.getAngle() -
                initialAngle,
        );

    assert.ok(
        displacement < EPSILON,

        `Stationary covering debris unexpectedly moved: ${displacement}`,
    );

    assert.ok(
        angularDisplacement < EPSILON,

        `Stationary covering debris unexpectedly rotated: ${angularDisplacement}`,
    );

    assert.deepEqual(
        getExposedHiddenItemSlots(
            context.slots,
        ),

        [],
    );

    console.table([
        {
            weaponId:
                context.weaponId,

            heightBonus:
                context.heightBonus,

            stationaryTicks:
                STATIONARY_TICKS,

            durationSeconds:
                STATIONARY_TICKS /
                HIDDEN_ITEM_TEST_TICK_RATE,

            debrisDisplacementPx:
                displacement * SCALE,

            angularDisplacement,

            lootCovered:
                context.slot.covered,

            weaponFixtures:
                countHiddenItemWeaponFixtures(
                    context,
                ),
        },
    ]);
});

// 4
test("rejects missing definitions and uninitialized loot sources", () => {
    const { lab } = createContext();

    assert.throws(
        () => createHiddenItemSlots(
            lab.environment,
            () => undefined
        ),

        /Missing loot object definition/
    );

    const environment =
        structuredClone(lab.environment);

    Object.values(environment)[0].body = null;

    assert.throws(
        () => createHiddenItemSlots(
            environment,
            resolveEligibleDefinition
        ),

        /Loot source has no physics body/
    );
});

// 5
test("detects covered locations and exact clearance boundaries", () => {
    const {
        slot,
        readObjects
    } = createContext();

    const object = readObjects()[0];

    assert.equal(
        objectCoversItemSlot(slot, object),
        true
    );

    // A 64 px rectangle has a half-width of 32.
    // The additional 8 px accounts for clearance.
    const boundaryObject = {
        ...object,

        x: slot.x + 40
    };

    assert.equal(
        objectCoversItemSlot(
            slot,
            boundaryObject
        ),

        true
    );

    assert.equal(
        objectCoversItemSlot(
            slot,

            {
                ...boundaryObject,

                x: slot.x + 40.01
            }
        ),

        false
    );
});

// 6
test("accurately checks circular clearance near rectangle corners", () => {
    const {
        slot,
        readObjects
    } = createContext();

    const object = readObjects()[0];

    assert.equal(
        objectCoversItemSlot(
            slot,

            {
                ...object,

                x: slot.x + 37,
                y: slot.y + 37
            }
        ),

        true
    );

    assert.equal(
        objectCoversItemSlot(
            slot,

            {
                ...object,

                x: slot.x + 38,
                y: slot.y + 38
            }
        ),

        false
    );
});

// 7
test("accounts for rotated rectangular collision geometry", () => {
    const {
        slot,
        readObjects
    } = createContext();

    const object = {
        ...readObjects()[0],

        x: slot.x + 35,

        collisionWidth: 80,

        collisionHeight: 20
    };

    assert.equal(
        objectCoversItemSlot(slot, object),
        true
    );

    const rotated = {
        ...object,

        rotationCos: 0,

        rotationSin: 1
    };

    assert.equal(
        objectCoversItemSlot(slot, rotated),
        false
    );
});

// 8
test("allows other objects on the same map to cover a loot location", () => {
    const {
        slot,
        readObjects
    } = createContext();

    const original = readObjects()[0];

    const moved = {
        ...original,

        x: slot.x + 150
    };

    const otherObject = {
        ...original,

        id: "two-houses:2",

        bodyId: original.bodyId + 1
    };

    assert.equal(
        isHiddenItemCovered(slot, [moved]),
        false
    );

    assert.equal(
        isHiddenItemCovered(
            slot,
            [moved, otherObject]
        ),

        true
    );

    assert.equal(
        isHiddenItemCovered(
            slot,
            [
                moved,

                {
                    ...otherObject,

                    mapId: "fortress-v1"
                }
            ]
        ),

        false
    );
});

// 9
test("updates exposure and re-covering without duplicate transitions", () => {
    const {
        slots,
        slot,
        readObjects
    } = createContext();

    const original = readObjects()[0];

    const moved = {
        ...original,

        x: slot.x + 150
    };

    assert.equal(
        updateHiddenItemCoverage(
            slots,
            [original]
        ),

        0
    );

    assert.equal(
        updateHiddenItemCoverage(
            slots,
            [moved]
        ),

        1
    );

    assert.equal(slot.covered, false);

    assert.equal(
        updateHiddenItemCoverage(
            slots,
            [moved]
        ),

        0
    );

    assert.equal(
        updateHiddenItemCoverage(
            slots,
            [original]
        ),

        1
    );

    assert.equal(slot.covered, true);
});

// 10
test("exposes a fixed loot location through actual player pushing", () => {
    const {
        lab,
        slots,
        slot,
        readObjects
    } = createContext();

    for (let i = 0; i < 40; i++) {
        lab.step([[127, 0]]);

        updateHiddenItemCoverage(
            slots,
            readObjects()
        );
    }

    assert.equal(slot.covered, false);

    assert.equal(slot.x, 360);

    assert.equal(slot.y, 300);

    const object = readObjects()[0];

    assert.ok(
        object.x > slot.x + 40
    );
});

// 11
test("keeps hidden item states independent without mutating environmental state", () => {
    const {
        lab,
        slots,
        slot,
        readObjects
    } = createContext();

    const before =
        structuredClone(lab.environment);

    const second = createHiddenItemSlots(
        lab.environment,
        resolveEligibleDefinition
    );

    updateHiddenItemCoverage(
        slots,

        readObjects().map(object => ({
            ...object,

            x: object.x + 150
        }))
    );

    assert.equal(slot.covered, false);

    assert.equal(
        second[slot.id].covered,
        true
    );

    assert.deepEqual(
        lab.environment,
        before
    );
});

// 12
test("returns exposed locations and preserves serializable state", () => {
    const {
        slots,
        slot,
        readObjects
    } = createContext();

    assert.deepEqual(
        getExposedHiddenItemSlots(slots),
        []
    );

    updateHiddenItemCoverage(
        slots,

        readObjects().map(object => ({
            ...object,

            x: object.x + 150
        }))
    );

    const exposed =
        getExposedHiddenItemSlots(slots);

    assert.equal(exposed.length, 1);

    assert.equal(exposed[0].id, slot.id);

    assert.deepEqual(
        JSON.parse(JSON.stringify(slots)),
        slots
    );
});

// 13
test("all six Normal melee weapons expose hidden loot through physical pushing", () => {
    const results = [];

    for (
        const weaponId of
            HIDDEN_ITEM_TEST_MELEE_WEAPONS
    ) {
        const result =
            runMeleeHiddenItemExposure(
                weaponId,

                0,
            );

        const {
            context,
        } = result;

        const exposed =
            getExposedHiddenItemSlots(
                context.slots,
            );

        assert.ok(
            exposed.some(
                slot =>
                    slot.id ===
                    context.slot.id,
            ),

            `${weaponId}: exposed loot was not returned`,
        );

        results.push({
            weaponId,

            heightBonus: 0,

            exposureTick:
                result.exposureTick,

            exposureSeconds:
                result.exposureTick /
                HIDDEN_ITEM_TEST_TICK_RATE,

            displacementPx:
                Number(
                    result.displacement
                        .toFixed(2),
                ),
        });
    }

    console.table(results);
});

// 14
test("all six maximum-height melee weapons expose hidden loot through physical pushing", () => {
    const results = [];

    const heightBonus =
        Math.max(
            ...HIDDEN_ITEM_TEST_HEIGHT_BONUSES,
        );

    for (
        const weaponId of
            HIDDEN_ITEM_TEST_MELEE_WEAPONS
    ) {
        const result =
            runMeleeHiddenItemExposure(
                weaponId,

                heightBonus,
            );

        const {
            context,
        } = result;

        assert.equal(
            context.slot.covered,

            false,
        );

        assert.ok(
            getExposedHiddenItemSlots(
                context.slots,
            ).some(
                slot =>
                    slot.id ===
                    context.slot.id,
            ),
        );

        results.push({
            weaponId,

            heightBonus,

            exposureTick:
                result.exposureTick,

            exposureSeconds:
                result.exposureTick /
                HIDDEN_ITEM_TEST_TICK_RATE,

            displacementPx:
                Number(
                    result.displacement
                        .toFixed(2),
                ),
        });
    }

    console.table(results);
});

// 15
test("partial debris displacement keeps hidden loot covered until sufficient clearance exists", () => {
    const {
        slots,

        slot,

        readObjects,
    } = createContext();

    const original =
        readObjects()[0];

    const requiredClearance =
        original.collisionWidth / 2 +
        slot.radius;

    // The object moves away from its original
    // position but still obstructs the loot.
    const partiallyMoved = {
        ...original,

        x:
            slot.x +
            requiredClearance -
            1,
    };

    assert.equal(
        objectCoversItemSlot(
            slot,

            partiallyMoved,
        ),

        true,
    );

    assert.equal(
        updateHiddenItemCoverage(
            slots,

            [partiallyMoved],
        ),

        0,
    );

    assert.equal(
        slot.covered,

        true,
    );

    assert.deepEqual(
        getExposedHiddenItemSlots(slots),

        [],
    );

    // The exact clearance boundary
    // must remain covered.
    const boundaryObject = {
        ...original,

        x:
            slot.x +
            requiredClearance,
    };

    assert.equal(
        objectCoversItemSlot(
            slot,

            boundaryObject,
        ),

        true,
    );

    assert.equal(
        updateHiddenItemCoverage(
            slots,

            [boundaryObject],
        ),

        0,
    );

    // Move beyond the clearance boundary.
    const fullyMoved = {
        ...original,

        x:
            slot.x +
            requiredClearance +
            0.01,
    };

    assert.equal(
        objectCoversItemSlot(
            slot,

            fullyMoved,
        ),

        false,
    );

    assert.equal(
        updateHiddenItemCoverage(
            slots,

            [fullyMoved],
        ),

        1,
    );

    assert.equal(
        slot.covered,

        false,
    );

    // Repeated updates must not produce
    // duplicate exposure transitions.
    assert.equal(
        updateHiddenItemCoverage(
            slots,

            [fullyMoved],
        ),

        0,
    );
});

// 16
test("melee debris pushing preserves fixed hidden loot identity and coordinates", () => {
    for (
        const weaponId of
            HIDDEN_ITEM_TEST_MELEE_WEAPONS
    ) {
        for (
            const heightBonus of
                HIDDEN_ITEM_TEST_HEIGHT_BONUSES
        ) {
            const result =
                runMeleeHiddenItemExposure(
                    weaponId,

                    heightBonus,
                );

            const {
                context,

                initialSlot,
            } = result;

            const finalSlot = {
                id: context.slot.id,

                sourceObjectId:
                    context.slot.sourceObjectId,

                mapId:
                    context.slot.mapId,

                x:
                    context.slot.x,

                y:
                    context.slot.y,

                radius:
                    context.slot.radius,
            };

            assert.deepEqual(
                finalSlot,

                initialSlot,

                `${weaponId}: hidden loot location changed`,
            );

            assert.equal(
                context.slot.x,

                360,
            );

            assert.equal(
                context.slot.y,

                300,
            );

            assert.equal(
                context.slot.covered,

                false,
            );

            assert.ok(
                result.displacement > 0,
            );
        }
    }
});

// 17
test("hidden loot remains covered until every overlapping environmental object is removed", () => {
    const {
        slots,

        slot,

        readObjects,
    } = createContext();

    const original =
        readObjects()[0];

    // Simulate another environmental object
    // covering the same fixed loot location.
    const secondObject = {
        ...original,

        id: "two-houses:2",

        bodyId:
            original.bodyId + 1,

        x: slot.x,

        y: slot.y,
    };

    assert.equal(
        updateHiddenItemCoverage(
            slots,

            [
                original,

                secondObject,
            ],
        ),

        0,
    );

    assert.equal(
        slot.covered,

        true,
    );

    // Move the original source away.
    const movedOriginal = {
        ...original,

        x:
            slot.x + 150,
    };

    assert.equal(
        objectCoversItemSlot(
            slot,

            movedOriginal,
        ),

        false,
    );

    // The second object still obstructs loot.
    assert.equal(
        updateHiddenItemCoverage(
            slots,

            [
                movedOriginal,

                secondObject,
            ],
        ),

        0,
    );

    assert.equal(
        slot.covered,

        true,
    );

    assert.deepEqual(
        getExposedHiddenItemSlots(slots),

        [],
    );

    // Clear the remaining obstruction.
    const movedSecond = {
        ...secondObject,

        x:
            slot.x - 150,
    };

    assert.equal(
        updateHiddenItemCoverage(
            slots,

            [
                movedOriginal,

                movedSecond,
            ],
        ),

        1,
    );

    assert.equal(
        slot.covered,

        false,
    );

    const exposed =
        getExposedHiddenItemSlots(
            slots,
        );

    assert.equal(
        exposed.length,

        1,
    );

    assert.equal(
        exposed[0].id,

        slot.id,
    );

    // Prevent duplicate exposure transitions.
    assert.equal(
        updateHiddenItemCoverage(
            slots,

            [
                movedOriginal,

                movedSecond,
            ],
        ),

        0,
    );
});

// 18
test("physical melee loot exposure reproduces deterministic results", () => {
    for (
        const weaponId of
            HIDDEN_ITEM_TEST_MELEE_WEAPONS
    ) {
        for (
            const heightBonus of
                HIDDEN_ITEM_TEST_HEIGHT_BONUSES
        ) {
            const first =
                runMeleeHiddenItemExposure(
                    weaponId,

                    heightBonus,
                );

            const second =
                runMeleeHiddenItemExposure(
                    weaponId,

                    heightBonus,
                );

            assert.equal(
                first.exposureTick,

                second.exposureTick,

                `${weaponId}: inconsistent exposure tick`,
            );

            assert.equal(
                first.displacement,

                second.displacement,

                `${weaponId}: inconsistent debris displacement`,
            );

            assert.deepEqual(
                first.history,

                second.history,

                `${weaponId}: inconsistent physical history`,
            );

            assert.deepEqual(
                first.context.slots,

                second.context.slots,

                `${weaponId}: inconsistent hidden item state`,
            );

            assert.deepEqual(
                getExposedHiddenItemSlots(
                    first.context.slots,
                ),

                getExposedHiddenItemSlots(
                    second.context.slots,
                ),
            );
        }
    }
});

test("environmental diagnostics report stationary debris accurately", () => {
    const context =
        createMeleeHiddenItemContext(
            "katana",
            30,
            "human",
        );

    const diagnostics =
        createEnvironmentInteractionDiagnostics(
            context.readObjects(),

            context.world,

            SCALE,
        );

    const object =
        diagnostics.find(
            entry =>
                entry.id ===
                context.sourceObject.id,
        );

    assert.ok(object);

    assert.equal(
        object.missingBody,
        false,
    );

    assert.equal(
        object.linearSpeed,
        0,
    );

    assert.equal(
        object.angularSpeedDegrees,
        0,
    );

    assert.equal(
        object.moving,
        false,
    );

    assert.equal(
        object.rotating,
        false,
    );

    assert.equal(
        object.mass,
        context.debris.getMass(),
    );

    assert.equal(
        object.contacts.total,
        0,
    );
});

test("environmental diagnostics detect melee pushing and debris movement", () => {
    const context =
        createMeleeHiddenItemContext(
            "swordfish",
            30,
            "human",
        );

    let meleeContactObserved = false;

    let movementObserved = false;

    let maximumSpeed = 0;

    for (
        let tick = 0;
        tick < HIDDEN_ITEM_TEST_MAX_TICKS;
        tick++
    ) {
        advanceMeleeHiddenItemContext(
            context,

            HIDDEN_ITEM_TEST_PUSH_SPEED,

            0,
        );

        const diagnostics =
            createEnvironmentInteractionDiagnostics(
                context.readObjects(),

                context.world,

                SCALE,
            );

        const object =
            diagnostics.find(
                entry =>
                    entry.id ===
                    context.sourceObject.id,
            );

        assert.ok(object);

        meleeContactObserved =
            meleeContactObserved ||
            object.contacts.melee > 0;

        movementObserved =
            movementObserved ||
            object.moving;

        maximumSpeed =
            Math.max(
                maximumSpeed,

                object.linearSpeed,
            );

        if (
            meleeContactObserved &&
            movementObserved
        ) {
            break;
        }
    }

    assert.equal(
        meleeContactObserved,
        true,
    );

    assert.equal(
        movementObserved,
        true,
    );

    assert.ok(
        maximumSpeed > 0,
    );

    console.table([
        {
            weaponId: context.weaponId,

            heightBonus: context.heightBonus,

            meleeContactObserved,

            movementObserved,

            maximumSpeedPx:
                maximumSpeed,
        },
    ]);
});

test("environmental diagnostics distinguish zombie body contacts from human and melee contacts", () => {
    for (
        const characterType of
            HIDDEN_ITEM_TEST_ZOMBIE_TYPES
    ) {
        const context =
            createMeleeHiddenItemContext(
                "katana",

                0,

                characterType,
            );

        let zombieContactObserved =
            false;

        for (
            let tick = 0;
            tick < HIDDEN_ITEM_TEST_MAX_TICKS;
            tick++
        ) {
            advanceMeleeHiddenItemContext(
                context,

                HIDDEN_ITEM_TEST_PUSH_SPEED,

                0,
            );

            const diagnostics =
                createEnvironmentInteractionDiagnostics(
                    context.readObjects(),

                    context.world,

                    SCALE,
                );

            const object =
                diagnostics.find(
                    entry =>
                        entry.id ===
                        context.sourceObject.id,
                );

            assert.ok(object);

            assert.equal(
                object.contacts.human,
                0,
            );

            assert.equal(
                object.contacts.melee,
                0,
            );

            if (
                object.contacts.zombie > 0
            ) {
                zombieContactObserved =
                    true;

                break;
            }
        }

        assert.equal(
            zombieContactObserved,

            true,

            `${characterType}: zombie contact was not detected`,
        );
    }
});

test("environmental diagnostics detect debris pressed against a wall", () => {
    const context =
        createMeleeHiddenItemContext(
            "katana",

            30,

            "human",
        );

    const wallWidth = 0.5;

    const wallLeft =
        context.sourceObject.x / SCALE +

        context.sourceObject.collisionWidth /
            (2 * SCALE) +

        0.25;

    const wall =
        context.world.createBody({
            type: "static",

            position:
                context.pl.Vec2(
                    wallLeft + wallWidth / 2,

                    context.sourceObject.y /
                        SCALE,
                ),
        });

    wall.createFixture(
        context.pl.Box(
            wallWidth / 2,

            5,
        ),

        {
            friction: 0,

            restitution: 0,

            filterCategoryBits:
                COLLISION_BITS.WALL,

            filterMaskBits:
                COLLISION_BITS.PLAYER |

                COLLISION_BITS.ENVIRONMENT_OBJECT,
        },
    );

    let wallContactObserved = false;

    for (
        let tick = 0;
        tick < HIDDEN_ITEM_TEST_MAX_TICKS;
        tick++
    ) {
        advanceMeleeHiddenItemContext(
            context,

            HIDDEN_ITEM_TEST_PUSH_SPEED,

            0,
        );

        const diagnostics =
            createEnvironmentInteractionDiagnostics(
                context.readObjects(),

                context.world,

                SCALE,
            );

        const object =
            diagnostics.find(
                entry =>
                    entry.id ===
                    context.sourceObject.id,
            );

        assert.ok(object);

        if (
            object.contacts.wall > 0
        ) {
            wallContactObserved = true;

            break;
        }
    }

    assert.equal(
        wallContactObserved,

        true,

        "Debris-wall contact was not detected",
    );
});

test("loot diagnostics identify the original covering debris", () => {
    const context =
        createContext();

    const diagnostics =
        createHiddenLootCoverageDiagnostics(
            context.slots,

            context.readObjects(),
        );

    const slot =
        diagnostics.find(
            entry =>
                entry.id ===
                context.slot.id,
        );

    assert.ok(slot);

    assert.equal(
        slot.covered,
        true,
    );

    assert.equal(
        slot.geometryCovered,
        true,
    );

    assert.equal(
        slot.coverageConsistent,
        true,
    );

    assert.equal(
        slot.coveredBySourceObject,
        true,
    );

    assert.ok(
        slot.coveringObjectIds.includes(
            context.slot.sourceObjectId,
        ),
    );
});

test("loot diagnostics identify multiple overlapping covering objects", () => {
    const context =
        createContext();

    const original =
        context.readObjects()[0];

    const secondObject = {
        ...original,

        id: "two-houses:diagnostic-second",

        bodyId:
            original.bodyId + 10000,
    };

    const diagnostics =
        createHiddenLootCoverageDiagnostics(
            context.slots,

            [
                original,

                secondObject,
            ],
        );

    const slot =
        diagnostics.find(
            entry =>
                entry.id ===
                context.slot.id,
        );

    assert.ok(slot);

    assert.equal(
        slot.coveringObjectCount,
        2,
    );

    assert.deepEqual(
        slot.coveringObjectIds,

        [
            original.id,

            secondObject.id,
        ].sort(),
    );

    assert.equal(
        slot.coverageConsistent,
        true,
    );
});

test("loot diagnostics distinguish original and alternative covering debris", () => {
    const context =
        createContext();

    const original =
        context.readObjects()[0];

    const movedOriginal = {
        ...original,

        x: context.slot.x + 150,
    };

    const secondObject = {
        ...original,

        id: "two-houses:diagnostic-second",

        bodyId:
            original.bodyId + 10000,
    };

    const objects = [
        movedOriginal,

        secondObject,
    ];

    updateHiddenItemCoverage(
        context.slots,

        objects,
    );

    const diagnostics =
        createHiddenLootCoverageDiagnostics(
            context.slots,

            objects,
        );

    const slot =
        diagnostics.find(
            entry =>
                entry.id ===
                context.slot.id,
        );

    assert.ok(slot);

    assert.equal(
        slot.covered,
        true,
    );

    assert.equal(
        slot.coveredBySourceObject,
        false,
    );

    assert.deepEqual(
        slot.coveringObjectIds,

        [secondObject.id],
    );

    assert.equal(
        slot.coverageConsistent,
        true,
    );
});

test("loot diagnostics detect stale coverage without modifying hidden item state", () => {
    const context =
        createContext();

    const originalSlots =
        structuredClone(
            context.slots,
        );

    const movedObjects =
        context.readObjects().map(
            object => ({
                ...object,

                x: object.x + 150,
            }),
        );

    // Deliberately do not update coverage.
    const diagnostics =
        createHiddenLootCoverageDiagnostics(
            context.slots,

            movedObjects,
        );

    const slot =
        diagnostics.find(
            entry =>
                entry.id ===
                context.slot.id,
        );

    assert.ok(slot);

    assert.equal(
        slot.covered,
        true,
    );

    assert.equal(
        slot.geometryCovered,
        false,
    );

    assert.equal(
        slot.coverageConsistent,
        false,
    );

    assert.deepEqual(
        context.slots,

        originalSlots,

        "Diagnostics modified authoritative loot state",
    );

    // Now perform the actual coverage update.
    updateHiddenItemCoverage(
        context.slots,

        movedObjects,
    );

    const corrected =
        createHiddenLootCoverageDiagnostics(
            context.slots,

            movedObjects,
        ).find(
            entry =>
                entry.id ===
                context.slot.id,
        );

    assert.ok(corrected);

    assert.equal(
        corrected.covered,
        false,
    );

    assert.equal(
        corrected.coverageConsistent,
        true,
    );
});

test("environmental diagnostic snapshots are deterministic and read-only", () => {
    const context =
        createMeleeHiddenItemContext(
            "crowbar",

            30,

            "human",
        );

    const originalEnvironment =
        structuredClone(
            context.environment,
        );

    const originalSlots =
        structuredClone(
            context.slots,
        );

    const position =
        context.debris.getPosition();

    const initialX = position.x;

    const initialY = position.y;

    const objects =
        context.readObjects();

    const first =
        createEnvironmentInteractionDiagnostics(
            objects,

            context.world,

            SCALE,
        );

    const second =
        createEnvironmentInteractionDiagnostics(
            [...objects].reverse(),

            context.world,

            SCALE,
        );

    assert.deepEqual(
        first,

        second,
    );

    assert.deepEqual(
        createHiddenLootCoverageDiagnostics(
            context.slots,

            objects,
        ),

        createHiddenLootCoverageDiagnostics(
            context.slots,

            [...objects].reverse(),
        ),
    );

    assert.deepEqual(
        context.environment,

        originalEnvironment,
    );

    assert.deepEqual(
        context.slots,

        originalSlots,
    );

    assert.equal(
        context.debris.getPosition().x,

        initialX,
    );

    assert.equal(
        context.debris.getPosition().y,

        initialY,
    );
});