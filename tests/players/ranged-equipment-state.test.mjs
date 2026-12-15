
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    RANGED_WEAPON_IDS,
} from "../../src/weapons/ranged-definitions.ts";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    createMeleeEquipmentState,

    synchronizeAllDevelopmentMeleeEquipment,

    getEquippedMeleeWeapon,
} from "../../src/weapons/melee-equipment-state.ts";

import {
    createRangedEquipmentState,

    synchronizeDevelopmentRangedEquipment,

    synchronizeAllDevelopmentRangedEquipment,

    getEquippedRangedWeapon,

    getEquippedRangedStatistics,

    clearEquippedRangedWeapon,

    createRangedEquipmentSnapshot,
} from "../../src/weapons/ranged-equipment-state.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";


function createFixture() {
    return {
        state:
            createRangedEquipmentState(),

        allocator: {
            nextInstanceId: 1,
        },

        players: {
            alice: createCharacterPlayerState(
                1,
                0,
                "human",
            ),

            bob: createCharacterPlayerState(
                2,
                1,
                "green-zombie",
            ),

            charlie: createCharacterPlayerState(
                3,
                2,
                "human",
            ),
        },
    };
}


function synchronize(
    fixture,

    enabled = true,

    weaponId = "minigun",
) {
    synchronizeAllDevelopmentRangedEquipment(
        fixture.state,

        fixture.allocator,

        fixture.players,

        enabled,

        weaponId,
    );
}


test("creates independent ranged equipment states", () => {
    const first =
        createRangedEquipmentState();

    const second =
        createRangedEquipmentState();

    assert.notEqual(first, second);

    assert.notEqual(
        first.equipped,
        second.equipped,
    );

    assert.deepEqual(
        first.equipped,
        {},
    );
});


test("equips every registered ranged weapon type", () => {
    assert.ok(
        RANGED_WEAPON_IDS.length > 0,
    );

    for (const weaponId of RANGED_WEAPON_IDS) {
        const fixture =
            createFixture();

        synchronize(
            fixture,
            true,
            weaponId,
        );

        const weapon =
            getEquippedRangedWeapon(
                fixture.state,
                "alice",
            );

        assert.ok(weapon);

        assert.equal(
            weapon.weaponId,
            weaponId,
        );

        const statistics =
            getEquippedRangedStatistics(
                fixture.state,
                "alice",
            );

        assert.equal(
            statistics.category,
            "ranged",
        );
    }
});


test("equipped ranged weapons match deterministic generation", () => {
    const fixture = createFixture();

    synchronize(fixture);

    const weapon =
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        );

    assert.ok(weapon);

    assert.deepEqual(
        weapon,

        createWeaponInstance(
            weapon.instanceId,

            weapon.weaponId,

            weapon.seed,
        ),
    );
});


test("repeated synchronization preserves individual ranged equipment", () => {
    const fixture = createFixture();

    synchronize(fixture);

    const original =
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        );

    const nextId =
        fixture.allocator.nextInstanceId;

    for (let tick = 0; tick < 1000; tick++) {
        fixture.players.alice.aim =
            tick * 97 % 65536;

        synchronize(fixture);

        assert.equal(
            getEquippedRangedWeapon(
                fixture.state,
                "alice",
            ),

            original,
        );
    }

    assert.equal(
        fixture.allocator.nextInstanceId,
        nextId,
    );
});


test("ranged equipment allocation uses deterministic player ordering", () => {
    const first = createFixture();

    const second = createFixture();

    second.players =
        Object.fromEntries(
            Object.entries(
                second.players,
            ).reverse(),
        );

    synchronize(first);

    synchronize(second);

    assert.deepEqual(
        first.state,
        second.state,
    );

    assert.deepEqual(
        first.allocator,
        second.allocator,
    );
});


test("zombies and inactive humans cannot receive ranged equipment", () => {
    const fixture = createFixture();

    fixture.players.charlie.alive =
        false;

    synchronize(fixture);

    assert.ok(
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        ),
    );

    for (const id of [
        "bob",
        "charlie",
    ]) {
        assert.equal(
            getEquippedRangedWeapon(
                fixture.state,
                id,
            ),

            undefined,
        );
    }
});


test("infection removes an equipped ranged weapon", () => {
    const fixture = createFixture();

    synchronize(fixture);

    assert.ok(
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        ),
    );

    fixture.players.alice =
        createCharacterPlayerState(
            1,
            0,
            "green-zombie",
        );

    synchronize(fixture);

    assert.equal(
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        ),

        undefined,
    );
});


test("disabling ranged gameplay removes equipped weapons", () => {
    const fixture = createFixture();

    synchronize(fixture);

    assert.ok(
        Object.keys(
            fixture.state.equipped,
        ).length > 0,
    );

    synchronize(
        fixture,
        false,
    );

    assert.deepEqual(
        fixture.state.equipped,
        {},
    );
});


test("changing ranged weapon types allocates a new instance", () => {
    const fixture = createFixture();

    synchronize(
        fixture,
        true,
        "minigun",
    );

    const original =
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        );

    synchronize(
        fixture,
        true,
        "glock",
    );

    const replacement =
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        );

    assert.ok(replacement);

    assert.equal(
        replacement.weaponId,
        "glock",
    );

    assert.ok(
        replacement.instanceId >
        original.instanceId,
    );
});


test("disconnected players do not retain ranged equipment", () => {
    const fixture = createFixture();

    synchronize(fixture);

    delete fixture.players.alice;

    synchronize(fixture);

    assert.equal(
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        ),

        undefined,
    );
});


test("ranged equipment cleanup does not reuse allocated instance IDs", () => {
    const fixture = createFixture();

    synchronize(fixture);

    const original =
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        );

    clearEquippedRangedWeapon(
        fixture.state,
        "alice",
    );

    synchronize(fixture);

    const replacement =
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        );

    assert.ok(
        replacement.instanceId >
        original.instanceId,
    );
});


test("equipped ranged statistics match the effective calculator", () => {
    const fixture = createFixture();

    synchronize(fixture);

    const weapon =
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        );

    assert.deepEqual(
        getEquippedRangedStatistics(
            fixture.state,
            "alice",
        ),

        calculateEffectiveWeaponStatistics(
            weapon,
        ),
    );
});


test("melee and ranged equipment share unique instance identifiers", () => {
    const fixture = createFixture();

    const melee =
        createMeleeEquipmentState();

    synchronizeAllDevelopmentMeleeEquipment(
        melee,

        fixture.players,

        true,

        "katana",
    );

    const meleeWeapon =
        getEquippedMeleeWeapon(
            melee,
            "alice",
        );

    assert.ok(meleeWeapon);

    synchronizeAllDevelopmentRangedEquipment(
        fixture.state,

        melee,

        fixture.players,

        true,

        "minigun",
    );

    const rangedWeapon =
        getEquippedRangedWeapon(
            fixture.state,
            "alice",
        );

    assert.ok(rangedWeapon);

    assert.notEqual(
        meleeWeapon.instanceId,

        rangedWeapon.instanceId,
    );

    assert.ok(
        rangedWeapon.instanceId >
        meleeWeapon.instanceId,
    );
});


test("ranged equipment and allocator survive serialization", () => {
    const fixture = createFixture();

    synchronize(fixture);

    const restored =
        JSON.parse(
            JSON.stringify(fixture),
        );

    synchronize(fixture);

    synchronize(restored);

    assert.deepEqual(
        createRangedEquipmentSnapshot(
            fixture.state,
        ),

        createRangedEquipmentSnapshot(
            restored.state,
        ),
    );

    assert.deepEqual(
        fixture.allocator,
        restored.allocator,
    );
});


test("rejects an exhausted ranged weapon allocator", () => {
    const fixture = createFixture();

    fixture.allocator.nextInstanceId =
        0x100000000;

    assert.throws(
        () =>
            synchronizeDevelopmentRangedEquipment(
                fixture.state,

                fixture.allocator,

                "alice",

                fixture.players.alice,

                true,

                "minigun",
            ),

        {
            name: "RangeError",

            message:
                "Weapon instance allocator exhausted",
        },
    );
});
