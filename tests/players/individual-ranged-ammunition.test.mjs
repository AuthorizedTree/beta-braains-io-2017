import {
    getNormalWeaponStatistics,
} from "../../src/weapons/weapon-base-statistics.ts";

import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    RANGED_WEAPON_IDS,
} from "../../src/weapons/ranged-definitions.ts";

import {
    synchronizeIndividualRangedAmmunition,

    getPlayerRangedAmmunition,

    clearPlayerRangedAmmunition,

    createRangedAmmunitionSnapshot,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    completeRangedReload,
} from "../../src/weapons/ranged-reload.ts";


function createFixture() {
    return {
        state: {},

        player:
            createCharacterPlayerState(
                42,

                0,

                "human",
            ),
    };
}


function findWeapon(
    predicate,

    instanceId = 1,
) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                instanceId,

                "minigun",

                seed,
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        if (
            predicate(
                weapon,

                statistics,
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        "Required individual ranged weapon not found",
    );
}


function synchronize(
    fixture,

    weapon,

    enabled = true,
) {
    synchronizeIndividualRangedAmmunition(
        fixture.state,

        fixture.player,

        enabled,

        weapon,
    );
}


function getAmmo(fixture) {
    const ammunition =
        getPlayerRangedAmmunition(
            fixture.state,

            fixture.player.body,
        );

    assert.ok(ammunition);

    return ammunition;
}

test("individual ammunition initializes from effective weapon statistics", () => {
    const fixture = createFixture();

    const weapon = findWeapon(
        weapon =>
            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    "magazine",
            ) &&

            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    "ammoTotal",
            ),
    );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    synchronize(
        fixture,

        weapon,
    );

    const ammunition =
        getAmmo(fixture);

    assert.equal(
        ammunition.weaponInstanceId,

        weapon.instanceId,
    );

    assert.equal(
        ammunition.magazineCapacity,

        statistics.magazineCapacity,
    );

    assert.equal(
        ammunition.loadedAmmo,

        statistics.magazineCapacity,
    );

    assert.equal(
        ammunition.reserveAmmo,

        statistics.startingReserveAmmo,
    );

    assert.equal(
        ammunition.instanceStartingReserveAmmo,

        statistics.startingReserveAmmo,
    );
});


test("Normal ranged weapons preserve base ammunition capacities", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const individual =
            createFixture();

        const weapon =
            createWeaponInstance(
                1,

                weaponId,

                0,
            );

        assert.equal(
            weapon.rarity,

            "normal",
        );

        assert.equal(
            weapon.modifiers.length,

            0,
        );

        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        assert.ok(base);

        assert.equal(
            base.category,

            "ranged",
        );

        synchronize(
            individual,

            weapon,
        );

        const ammunition =
            getAmmo(individual);

        assert.equal(
            ammunition.magazineCapacity,

            base.magazineCapacity,

            `${weaponId}: magazine capacity mismatch`,
        );

        assert.equal(
            ammunition.reserveAmmo,

            base.startingReserveAmmo,

            `${weaponId}: reserve ammunition mismatch`,
        );

        assert.equal(
            ammunition.loadedAmmo,

            base.magazineCapacity,

            `${weaponId}: loaded ammunition mismatch`,
        );

        assert.equal(
            ammunition.instanceStartingReserveAmmo,

            base.startingReserveAmmo,

            `${weaponId}: starting reserve mismatch`,
        );

        assert.equal(
            ammunition.weaponInstanceId,

            weapon.instanceId,
        );
    }
});


test("repeated synchronization never refills consumed ammunition", () => {
    const fixture =
        createFixture();

    const weapon =
        createWeaponInstance(
            1,

            "minigun",

            12345,
        );

    synchronize(
        fixture,

        weapon,
    );

    const ammunition =
        getAmmo(fixture);

    // Simulate previously consumed ammunition.
    ammunition.loadedAmmo =
        Math.max(
            0,
            ammunition.loadedAmmo - 5,
        );

    ammunition.reserveAmmo =
        Math.max(
            0,
            ammunition.reserveAmmo - 10,
        );

    const expected =
        structuredClone(ammunition);

    for (
        let tick = 0;
        tick < 1000;
        tick++
    ) {
        synchronize(
            fixture,

            weapon,
        );

        assert.deepEqual(
            getAmmo(fixture),

            expected,
        );
    }
});

test("completely exhausted individual ammunition remains exhausted", () => {
    const fixture =
        createFixture();

    const weapon =
        createWeaponInstance(
            1,

            "minigun",

            12345,
        );

    synchronize(
        fixture,

        weapon,
    );

    const ammunition =
        getAmmo(fixture);

    ammunition.loadedAmmo = 0;

    ammunition.reserveAmmo = 0;

    for (
        let tick = 0;
        tick < 100;
        tick++
    ) {
        synchronize(
            fixture,

            weapon,
        );
    }

    assert.equal(
        getAmmo(fixture).loadedAmmo,

        0,
    );

    assert.equal(
        getAmmo(fixture).reserveAmmo,

        0,
    );
});

test("a new individual instance initializes ammunition even when the weapon type is unchanged", () => {
    const fixture =
        createFixture();

    const first =
        createWeaponInstance(
            1,

            "minigun",

            0,
        );

    const second =
        createWeaponInstance(
            2,

            "minigun",

            12345,
        );

    synchronize(
        fixture,

        first,
    );

    getAmmo(fixture).loadedAmmo = 0;

    getAmmo(fixture).reserveAmmo = 0;

    synchronize(
        fixture,

        second,
    );

    const statistics =
        calculateEffectiveWeaponStatistics(
            second,
        );

    const ammunition =
        getAmmo(fixture);

    assert.equal(
        ammunition.weaponInstanceId,

        2,
    );

    assert.equal(
        ammunition.loadedAmmo,

        statistics.magazineCapacity,
    );

    assert.equal(
        ammunition.reserveAmmo,

        statistics.startingReserveAmmo,
    );
});

test("individual ammunition synchronization preserves active reload state", () => {
    const fixture =
        createFixture();

    const weapon =
        createWeaponInstance(
            1,

            "minigun",

            12345,
        );

    synchronize(
        fixture,

        weapon,
    );

    const ammunition =
        getAmmo(fixture);

    ammunition.loadedAmmo = 0;

    ammunition.reloadStartedTick = 100;

    ammunition.reloadUntilTick = 190;

    const expected =
        structuredClone(ammunition);

    synchronize(
        fixture,

        weapon,
    );

    assert.deepEqual(
        getAmmo(fixture),

        expected,
    );
});

test("reload completion respects the individual magazine capacity", () => {
    const fixture =
        createFixture();

    const weapon = findWeapon(
        weapon =>
            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    "magazine",
            ),
    );

    synchronize(
        fixture,

        weapon,
    );

    const ammunition =
        getAmmo(fixture);

    ammunition.loadedAmmo = 0;

    ammunition.reserveAmmo =
        ammunition.magazineCapacity + 10;

    ammunition.reloadStartedTick = 100;

    ammunition.reloadUntilTick = 190;

    const originalTotal =
        ammunition.loadedAmmo +
        ammunition.reserveAmmo;

    completeRangedReload(
        ammunition,

        190,
    );

    assert.equal(
        ammunition.loadedAmmo,

        ammunition.magazineCapacity,
    );

    assert.equal(
        ammunition.reserveAmmo,

        10,
    );

    assert.equal(
        ammunition.loadedAmmo +
        ammunition.reserveAmmo,

        originalTotal,
    );
});

test("individual ammunition is removed for infected or inactive players", () => {
    const weapon =
        createWeaponInstance(
            1,

            "minigun",

            12345,
        );

    for (const characterType of [
        "green-zombie",

        "human",
    ]) {
        const fixture =
            createFixture();

        synchronize(
            fixture,

            weapon,
        );

        fixture.player =
            createCharacterPlayerState(
                42,

                0,

                characterType,
            );

        if (
            characterType === "human"
        ) {
            fixture.player.alive = false;
        }

        synchronize(
            fixture,

            weapon,
        );

        assert.ok(
            !getPlayerRangedAmmunition(
                fixture.state,

                fixture.player.body,
            ),
        );
    }
});

test("disabled or missing ranged equipment removes individual ammunition", () => {
    const fixture =
        createFixture();

    const weapon =
        createWeaponInstance(
            1,

            "minigun",

            12345,
        );

    synchronize(
        fixture,

        weapon,
    );

    synchronize(
        fixture,

        weapon,

        false,
    );

    assert.ok(
        !getPlayerRangedAmmunition(
            fixture.state,

            fixture.player.body,
        ),
    );

    synchronize(
        fixture,

        weapon,
    );

    synchronize(
        fixture,

        undefined,
    );

    assert.ok(
        !getPlayerRangedAmmunition(
            fixture.state,

            fixture.player.body,
        ),
    );
});

test("individual ammunition survives serialization without refilling", () => {
    const fixture =
        createFixture();

    const weapon =
        createWeaponInstance(
            1,

            "minigun",

            12345,
        );

    synchronize(
        fixture,

        weapon,
    );

    const ammunition =
        getAmmo(fixture);

    ammunition.loadedAmmo = 0;

    ammunition.reserveAmmo = 5;

    ammunition.reloadStartedTick = 100;

    ammunition.reloadUntilTick = 190;

    const restored =
        JSON.parse(
            JSON.stringify(fixture),
        );

    synchronize(
        restored,

        weapon,
    );

    assert.deepEqual(
        restored.state,

        fixture.state,
    );

    const snapshot =
        createRangedAmmunitionSnapshot(
            restored.state,
        );

    const serialized =
        JSON.stringify(snapshot);

    assert.ok(
        serialized.includes(
            '"weaponInstanceId":1',
        ),
    );

    clearPlayerRangedAmmunition(
        restored.state,

        restored.player.body,
    );

    assert.ok(
        !getPlayerRangedAmmunition(
            restored.state,

            restored.player.body,
        ),
    );
});
