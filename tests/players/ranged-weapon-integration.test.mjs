import test from "node:test";

import assert from "node:assert/strict";

import {
    RANGED_WEAPON_IDS,

    getRangedWeaponDefinition

} from "../../src/weapons/ranged-definitions.ts";

import {
    getRangedAmmunitionProfile
} from "../../src/weapons/ranged-ammunition-definitions.ts";

import {
    getRangedFireIntervalMs
} from "../../src/weapons/ranged-fire-rates.ts";

import {
    getRangedWeaponRange
} from "../../src/weapons/ranged-range-definitions.ts";

import {
    getRangedRecoilSpeed
} from "../../src/weapons/ranged-recoil-definitions.ts";

import {
    createPlayerRangedAmmunition
} from "../../src/weapons/ranged-ammunition-state.ts";

test("all seven ranged weapons have consistent integrated development profiles", () => {
    const expected = {
        glock: {
            magazine: 20,
            reserve: 60,
            reload: 2,
            interval: 104,
            range: 700,
            recoil: 0
        },

        shotgun: {
            magazine: 8,
            reserve: 28,
            reload: 2.5,
            interval: 910,
            range: 300,
            recoil: 30
        },

        ak47: {
            magazine: 30,
            reserve: 90,
            reload: 2.8,
            interval: 70,
            range: 1300,
            recoil: 0
        },

        uzi: {
            magazine: 35,
            reserve: 96,
            reload: 2.35,
            interval: 45,
            range: 995,
            recoil: 0
        },

        minigun: {
            magazine: 100,
            reserve: 300,
            reload: 4.5,
            interval: 50,
            range: 1300,
            recoil: 8
        },

        sniper: {
            magazine: 15,
            reserve: 40,
            reload: 3.17,
            interval: 1900,
            range: 1800,
            recoil: 0
        },

        "potato-gun": {
            magazine: 8,
            reserve: 34,
            reload: 3,
            interval: 1400,
            range: 3000,
            recoil: 0
        }
    };

    assert.equal(
        RANGED_WEAPON_IDS.length,
        7
    );

    for (const weaponId of RANGED_WEAPON_IDS) {
        const values =
            expected[weaponId];

        assert.ok(
            values,
            `Missing integration profile: ${weaponId}`
        );

        const definition =
            getRangedWeaponDefinition(
                weaponId
            );

        const ammunitionProfile =
            getRangedAmmunitionProfile(
                weaponId
            );

        const ammunition =
            createPlayerRangedAmmunition(
                weaponId
            );

        assert.equal(
            definition.id,
            weaponId
        );

        assert.equal(
            ammunitionProfile.magazineCapacity,
            values.magazine
        );

        assert.equal(
            ammunitionProfile.startingReserveAmmo,
            values.reserve
        );

        assert.equal(
            ammunitionProfile.reloadSeconds,
            values.reload
        );

        assert.equal(
            getRangedFireIntervalMs(weaponId),
            values.interval
        );

        assert.equal(
            getRangedWeaponRange(weaponId),
            values.range
        );

        assert.equal(
            getRangedRecoilSpeed(weaponId),
            values.recoil
        );

        assert.equal(
            ammunition.loadedAmmo,
            values.magazine
        );

        assert.equal(
            ammunition.reserveAmmo,
            values.reserve
        );

        assert.equal(
            ammunition.reloadStartedTick,
            null
        );

        assert.equal(
            ammunition.reloadUntilTick,
            null
        );
    }
});