
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createEquippedMeleePoses,
} from "../../src/weapons/melee-equipment-render-state.ts";

import {
    createHeldMeleePoses,
} from "../../src/weapons/held-melee.ts";

import {
    createMeleeEquipmentState,
    getEquippedMeleeStatistics,
    clearEquippedMeleeWeapon,
} from "../../src/weapons/melee-equipment-state.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    getMeleeWeaponDefinition,
    calculateMeleeLength,
} from "../../src/weapons/melee-definitions.ts";

const settings = Object.freeze({
    enabled: true,

    weaponId: "katana",

    heightBonus: 0,

    scale: 30,

    worldWidth: 10000,

    worldHeight: 10000,

    walls: Object.freeze([]),

    physicalFixture: false,
});

function createPlayer(
    body,
    faction = "human",
    alive = true,
) {
    return {
        body,

        faction,

        alive,

        aim: 0,

        move: [0, 0],

        fireHeld: false,

        secondaryHeld: false,
    };
}

function createTestWorld() {
    return {
        bodyOf(bodyId) {
            if (bodyId === 999) {
                return undefined;
            }

            return {
                getPosition() {
                    return {
                        x: 20 + bodyId * 5,
                        y: 20,
                    };
                },

                getAngle() {
                    return 0;
                },
            };
        },
    };
}

function createTestEquipment() {
    const equipment =
        createMeleeEquipmentState();

    // Seed zero produces a Normal weapon.
    equipment.equipped["player:alice"] =
        createWeaponInstance(
            1,
            "katana",
            0,
        );

    // Seed 12345 produces a Legendary weapon.
    equipment.equipped["player:bob"] =
        createWeaponInstance(
            2,
            "katana",
            12345,
        );

    equipment.nextInstanceId = 3;

    return equipment;
}

function assertApproximatelyEqual(
    actual,
    expected,
    tolerance = 1e-9,
) {
    assert.ok(
        Math.abs(actual - expected) <=
            tolerance,

        `Expected ${expected}, received ${actual}`,
    );
}

test("disabled melee rendering produces no poses", () => {
    const equipment =
        createTestEquipment();

    const poses =
        createEquippedMeleePoses(
            {
                alice: createPlayer(1),
                bob: createPlayer(2),
            },

            createTestWorld(),

            equipment,

            {
                ...settings,
                enabled: false,
            },

            true,
        );

    assert.deepEqual(poses, []);
});

test("fixed-height rendering preserves the original pose generator", () => {
    const players = {
        alice: createPlayer(1),
        bob: createPlayer(2),
    };

    const world = createTestWorld();

    const fixedSettings = {
        ...settings,
        heightBonus: 20,
    };

    const expected =
        createHeldMeleePoses(
            players,
            world,
            fixedSettings,
        );

    const actual =
        createEquippedMeleePoses(
            players,
            world,
            createMeleeEquipmentState(),
            fixedSettings,
            false,
        );

    assert.deepEqual(
        actual,
        expected,
    );
});

test("Normal melee weapons preserve their original dimensions", () => {
    const equipment =
        createTestEquipment();

    const poses =
        createEquippedMeleePoses(
            {
                alice: createPlayer(1),
            },

            createTestWorld(),

            equipment,

            settings,

            true,
        );

    assert.equal(poses.length, 1);

    const pose = poses[0];

    const definition =
        getMeleeWeaponDefinition(
            "katana",
        );

    assert.equal(pose.ownerId, "alice");
    assert.equal(pose.weaponId, "katana");
    assert.equal(pose.heightBonus, 0);

    assert.deepEqual(
        [pose.width, pose.height].sort(
            (a, b) => a - b,
        ),

        [
            definition.width,
            definition.length,
        ].sort((a, b) => a - b),
    );
});

test("Legendary melee poses use individual effective dimensions", () => {
    const equipment =
        createTestEquipment();

    const statistics =
        getEquippedMeleeStatistics(
            equipment,
            "bob",
        );

    assert.ok(statistics);
    assert.ok(statistics.heightBonus > 0);

    const poses =
        createEquippedMeleePoses(
            {
                bob: createPlayer(2),
            },

            createTestWorld(),

            equipment,

            settings,

            true,
        );

    assert.equal(poses.length, 1);

    const pose = poses[0];

    const definition =
        getMeleeWeaponDefinition(
            "katana",
        );

    const expectedLength =
        calculateMeleeLength(
            definition.length,
            statistics.heightBonus,
        );

    const actualDimensions = [
        pose.width,
        pose.height,
    ].sort((a, b) => a - b);

    const expectedDimensions = [
        definition.width,
        expectedLength,
    ].sort((a, b) => a - b);

    assert.equal(
        pose.heightBonus,
        statistics.heightBonus,
    );

    assertApproximatelyEqual(
        actualDimensions[0],
        expectedDimensions[0],
    );

    assertApproximatelyEqual(
        actualDimensions[1],
        expectedDimensions[1],
    );
});

test("players holding the same weapon type can have different rendering lengths", () => {
    const poses =
        createEquippedMeleePoses(
            {
                alice: createPlayer(1),
                bob: createPlayer(2),
            },

            createTestWorld(),

            createTestEquipment(),

            settings,

            true,
        );

    assert.equal(poses.length, 2);

    const normal = poses.find(
        pose => pose.ownerId === "alice",
    );

    const legendary = poses.find(
        pose => pose.ownerId === "bob",
    );

    assert.ok(normal);
    assert.ok(legendary);

    assert.equal(
        normal.weaponId,
        legendary.weaponId,
    );

    assert.equal(normal.heightBonus, 0);

    assert.ok(
        legendary.heightBonus > 0,
    );

    const normalLength =
        Math.max(
            normal.width,
            normal.height,
        );

    const legendaryLength =
        Math.max(
            legendary.width,
            legendary.height,
        );

    assert.ok(
        legendaryLength > normalLength,
    );
});

test("unarmed players do not receive rendering poses", () => {
    const poses =
        createEquippedMeleePoses(
            {
                alice: createPlayer(1),
            },

            createTestWorld(),

            createMeleeEquipmentState(),

            settings,

            true,
        );

    assert.deepEqual(poses, []);
});

test("zombies and inactive humans do not display equipped weapons", () => {
    const poses =
        createEquippedMeleePoses(
            {
                alice: createPlayer(
                    1,
                    "zombie",
                    true,
                ),

                bob: createPlayer(
                    2,
                    "human",
                    false,
                ),
            },

            createTestWorld(),

            createTestEquipment(),

            settings,

            true,
        );

    assert.deepEqual(poses, []);
});

test("removed equipment immediately stops producing rendering poses", () => {
    const equipment =
        createTestEquipment();

    clearEquippedMeleeWeapon(
        equipment,
        "alice",
    );

    const poses =
        createEquippedMeleePoses(
            {
                alice: createPlayer(1),
                bob: createPlayer(2),
            },

            createTestWorld(),

            equipment,

            settings,

            true,
        );

    assert.deepEqual(
        poses.map(pose => pose.ownerId),
        ["bob"],
    );
});

test("players without physical bodies do not receive poses", () => {
    const poses =
        createEquippedMeleePoses(
            {
                alice: createPlayer(999),
            },

            createTestWorld(),

            createTestEquipment(),

            settings,

            true,
        );

    assert.deepEqual(poses, []);
});

test("rendering preserves deterministic player ordering", () => {
    const equipment =
        createTestEquipment();

    const world = createTestWorld();

    const first =
        createEquippedMeleePoses(
            {
                alice: createPlayer(1),
                bob: createPlayer(2),
            },

            world,

            equipment,

            settings,

            true,
        );

    const second =
        createEquippedMeleePoses(
            {
                bob: createPlayer(2),
                alice: createPlayer(1),
            },

            world,

            equipment,

            settings,

            true,
        );

    assert.deepEqual(first, second);

    assert.deepEqual(
        first.map(pose => pose.ownerId),
        ["alice", "bob"],
    );
});

test("rendering does not mutate equipment or advance instance allocation", () => {
    const equipment =
        createTestEquipment();

    const players = {
        alice: createPlayer(1),
        bob: createPlayer(2),
    };

    const world = createTestWorld();

    const equipmentSnapshot =
        JSON.stringify(equipment);

    const playerSnapshot =
        JSON.stringify(players);

    const first =
        createEquippedMeleePoses(
            players,
            world,
            equipment,
            settings,
            true,
        );

    for (let frame = 0; frame < 100; frame++) {
        const current =
            createEquippedMeleePoses(
                players,
                world,
                equipment,
                settings,
                true,
            );

        assert.deepEqual(current, first);
    }

    assert.equal(
        JSON.stringify(equipment),
        equipmentSnapshot,
    );

    assert.equal(
        JSON.stringify(players),
        playerSnapshot,
    );

    assert.equal(
        equipment.nextInstanceId,
        3,
    );
});

test("mismatched development weapon types do not produce incorrect sprites", () => {
    const poses =
        createEquippedMeleePoses(
            {
                alice: createPlayer(1),
                bob: createPlayer(2),
            },

            createTestWorld(),

            createTestEquipment(),

            {
                ...settings,
                weaponId: "crowbar",
            },

            true,
        );

    assert.deepEqual(poses, []);
});
