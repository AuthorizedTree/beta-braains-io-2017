
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createMeleeEquipmentState,
    createDevelopmentMeleeSeed,
    getEquippedMeleeWeapon,
    clearEquippedMeleeWeapon,
    synchronizeDevelopmentMeleeEquipment,
    synchronizeAllDevelopmentMeleeEquipment,
    getEquippedMeleeStatistics,
} from "../../src/weapons/melee-equipment-state.ts";

import {
    createWeaponInstance,
    MAX_WEAPON_INSTANCE_ID,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

const human = Object.freeze({
    alive: true,
    faction: "human",
});

const zombie = Object.freeze({
    alive: true,
    faction: "zombie",
});

const inactiveHuman = Object.freeze({
    alive: false,
    faction: "human",
});

const meleeWeaponIds = [
    "stick",
    "drumstick",
    "crowbar",
    "bat",
    "katana",
    "swordfish",
];

test("initializes independent melee equipment states", () => {
    const first =
        createMeleeEquipmentState();

    const second =
        createMeleeEquipmentState();

    assert.deepEqual(first, {
        nextInstanceId: 1,
        equipped: {},
    });

    assert.deepEqual(first, second);

    assert.notStrictEqual(
        first.equipped,
        second.equipped,
    );
});

test("equips all six individual melee weapon types", () => {
    for (const weaponId of meleeWeaponIds) {
        const state =
            createMeleeEquipmentState();

        const instance =
            synchronizeDevelopmentMeleeEquipment(
                state,
                "player-a",
                human,
                true,
                weaponId,
            );

        assert.ok(instance);

        assert.equal(
            instance.weaponId,
            weaponId,
        );

        assert.equal(
            instance.instanceId,
            1,
        );

        assert.equal(
            state.nextInstanceId,
            2,
        );
    }
});

test("equipped weapons match deterministic generation", () => {
    const state =
        createMeleeEquipmentState();

    const actual =
        synchronizeDevelopmentMeleeEquipment(
            state,
            "player-a",
            human,
            true,
            "crowbar",
        );

    const expected =
        createWeaponInstance(
            1,
            "crowbar",
            createDevelopmentMeleeSeed(1),
        );

    assert.deepEqual(actual, expected);
});

test("repeated synchronization preserves the same weapon instance", () => {
    const state =
        createMeleeEquipmentState();

    const first =
        synchronizeDevelopmentMeleeEquipment(
            state,
            "player-a",
            human,
            true,
            "katana",
        );

    for (let tick = 0; tick < 1000; tick++) {
        const current =
            synchronizeDevelopmentMeleeEquipment(
                state,
                "player-a",
                human,
                true,
                "katana",
            );

        assert.strictEqual(
            current,
            first,
        );
    }

    assert.equal(
        state.nextInstanceId,
        2,
    );
});

test("different players receive unique instance identifiers", () => {
    const state =
        createMeleeEquipmentState();

    synchronizeAllDevelopmentMeleeEquipment(
        state,
        {
            alice: human,
            bob: human,
            charlie: human,
        },
        true,
        "bat",
    );

    const ids = Object.values(
        state.equipped,
    ).map(
        instance => instance.instanceId,
    );

    assert.deepEqual(
        ids,
        [1, 2, 3],
    );

    assert.equal(
        new Set(ids).size,
        3,
    );

    assert.equal(
        state.nextInstanceId,
        4,
    );
});

test("equipment allocation is independent of player insertion order", () => {
    const first =
        createMeleeEquipmentState();

    const second =
        createMeleeEquipmentState();

    synchronizeAllDevelopmentMeleeEquipment(
        first,
        {
            alice: human,
            bob: human,
            charlie: human,
        },
        true,
        "stick",
    );

    synchronizeAllDevelopmentMeleeEquipment(
        second,
        {
            charlie: human,
            alice: human,
            bob: human,
        },
        true,
        "stick",
    );

    assert.deepEqual(first, second);
});

test("does not equip zombies or inactive humans", () => {
    const state =
        createMeleeEquipmentState();

    synchronizeAllDevelopmentMeleeEquipment(
        state,
        {
            alice: zombie,
            bob: inactiveHuman,
        },
        true,
        "crowbar",
    );

    assert.deepEqual(
        state.equipped,
        {},
    );

    assert.equal(
        state.nextInstanceId,
        1,
    );
});

test("disabled gameplay removes existing equipment", () => {
    const state =
        createMeleeEquipmentState();

    synchronizeDevelopmentMeleeEquipment(
        state,
        "player-a",
        human,
        true,
        "crowbar",
    );

    synchronizeDevelopmentMeleeEquipment(
        state,
        "player-a",
        human,
        false,
        "crowbar",
    );

    assert.equal(
        getEquippedMeleeWeapon(
            state,
            "player-a",
        ),
        undefined,
    );
});

test("infection removes the equipped individual weapon", () => {
    const state =
        createMeleeEquipmentState();

    synchronizeDevelopmentMeleeEquipment(
        state,
        "player-a",
        human,
        true,
        "crowbar",
    );

    synchronizeDevelopmentMeleeEquipment(
        state,
        "player-a",
        zombie,
        true,
        "crowbar",
    );

    assert.equal(
        getEquippedMeleeWeapon(
            state,
            "player-a",
        ),
        undefined,
    );
});

test("changing the development weapon creates a new instance", () => {
    const state =
        createMeleeEquipmentState();

    const first =
        synchronizeDevelopmentMeleeEquipment(
            state,
            "player-a",
            human,
            true,
            "stick",
        );

    const second =
        synchronizeDevelopmentMeleeEquipment(
            state,
            "player-a",
            human,
            true,
            "katana",
        );

    assert.equal(
        first.instanceId,
        1,
    );

    assert.equal(
        second.instanceId,
        2,
    );

    assert.equal(
        second.weaponId,
        "katana",
    );

    assert.equal(
        state.nextInstanceId,
        3,
    );
});

test("disconnect cleanup does not reuse allocated instance IDs", () => {
    const state =
        createMeleeEquipmentState();

    const first =
        synchronizeDevelopmentMeleeEquipment(
            state,
            "player-a",
            human,
            true,
            "stick",
        );

    clearEquippedMeleeWeapon(
        state,
        "player-a",
    );

    const second =
        synchronizeDevelopmentMeleeEquipment(
            state,
            "player-a",
            human,
            true,
            "stick",
        );

    assert.equal(first.instanceId, 1);
    assert.equal(second.instanceId, 2);
});

test("removes equipment for players no longer present", () => {
    const state =
        createMeleeEquipmentState();

    synchronizeAllDevelopmentMeleeEquipment(
        state,
        {
            alice: human,
            bob: human,
        },
        true,
        "bat",
    );

    synchronizeAllDevelopmentMeleeEquipment(
        state,
        {
            alice: human,
        },
        true,
        "bat",
    );

    assert.ok(
        getEquippedMeleeWeapon(
            state,
            "alice",
        ),
    );

    assert.equal(
        getEquippedMeleeWeapon(
            state,
            "bob",
        ),
        undefined,
    );
});

test("equipped melee statistics match the effective statistics calculator", () => {
    const state =
        createMeleeEquipmentState();

    for (const weaponId of meleeWeaponIds) {
        const instance =
            synchronizeDevelopmentMeleeEquipment(
                state,
                "player-a",
                human,
                true,
                weaponId,
            );

        const actual =
            getEquippedMeleeStatistics(
                state,
                "player-a",
            );

        const expected =
            calculateEffectiveWeaponStatistics(
                instance,
            );

        assert.deepEqual(
            actual,
            expected,
        );
    }
});

test("unarmed players have no effective melee statistics", () => {
    const state =
        createMeleeEquipmentState();

    assert.equal(
        getEquippedMeleeStatistics(
            state,
            "player-a",
        ),
        undefined,
    );
});

test("equipment state preserves allocator position through serialization", () => {
    const state =
        createMeleeEquipmentState();

    synchronizeAllDevelopmentMeleeEquipment(
        state,
        {
            alice: human,
            bob: human,
        },
        true,
        "swordfish",
    );

    const restored =
        JSON.parse(JSON.stringify(state));

    assert.deepEqual(
        restored,
        state,
    );

    const nextOriginal =
        synchronizeDevelopmentMeleeEquipment(
            state,
            "charlie",
            human,
            true,
            "katana",
        );

    const nextRestored =
        synchronizeDevelopmentMeleeEquipment(
            restored,
            "charlie",
            human,
            true,
            "katana",
        );

    assert.deepEqual(
        nextOriginal,
        nextRestored,
    );

    assert.deepEqual(
        restored,
        state,
    );
});

test("development equipment can produce modified physical weapon lengths", () => {
    const state =
        createMeleeEquipmentState();

    let modifiedWeapons = 0;

    for (let index = 0; index < 128; index++) {
        const playerId =
            `player-${index}`;

        synchronizeDevelopmentMeleeEquipment(
            state,
            playerId,
            human,
            true,
            "crowbar",
        );

        const statistics =
            getEquippedMeleeStatistics(
                state,
                playerId,
            );

        assert.ok(statistics);

        if (statistics.heightBonus > 0) {
            modifiedWeapons++;
        }

        assert.ok(
            Math.abs(
                statistics.effectiveLength -
                statistics.length *
                    (
                        1 +
                        statistics.heightBonus / 100
                    )
            ) <= 1e-9,
        );
    }

    assert.ok(
        modifiedWeapons > 0,
        "Expected height-modified melee weapons",
    );
});

test("rejects exhausted weapon instance allocators", () => {
    const state =
        createMeleeEquipmentState();

    state.nextInstanceId =
        MAX_WEAPON_INSTANCE_ID + 1;

    assert.throws(
        () =>
            synchronizeDevelopmentMeleeEquipment(
                state,
                "player-a",
                human,
                true,
                "stick",
            ),
        /allocator exhausted or invalid/,
    );

    assert.deepEqual(
        state.equipped,
        {},
    );
});
