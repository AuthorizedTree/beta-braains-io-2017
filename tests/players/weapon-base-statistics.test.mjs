import test from "node:test";

import assert from "node:assert/strict";

import {
    MELEE_WEAPON_IDS,
    getMeleeWeaponDefinition
} from "../../src/weapons/melee-definitions.ts";

import {
    RANGED_WEAPON_IDS,
    getRangedImpactProfile
} from "../../src/weapons/ranged-definitions.ts";

import {
    getRangedSpreadDegrees
} from "../../src/weapons/ranged-accuracy-definitions.ts";

import {
    NORMAL_MELEE_WEAPON_STATISTICS,

    NORMAL_RANGED_WEAPON_STATISTICS,

    isWeaponId,

    getNormalMeleeWeaponStatistics,

    getNormalRangedWeaponStatistics,

    getNormalWeaponStatistics

} from "../../src/weapons/weapon-base-statistics.ts";

test("registers Normal statistics for all thirteen weapons", () => {

    assert.equal(
        Object.keys(
            NORMAL_MELEE_WEAPON_STATISTICS
        ).length,
        6
    );

    assert.equal(
        Object.keys(
            NORMAL_RANGED_WEAPON_STATISTICS
        ).length,
        7
    );

    for (
        const id of [
            ...MELEE_WEAPON_IDS,
            ...RANGED_WEAPON_IDS
        ]
    ) {

        const statistics =
            getNormalWeaponStatistics(id);

        assert.equal(
            statistics.weaponId,
            id
        );

        assert.equal(
            statistics.rarity,
            "normal"
        );
    }
});

test("preserves immutable Normal weapon statistics", () => {

    assert.ok(
        Object.isFrozen(
            NORMAL_MELEE_WEAPON_STATISTICS
        )
    );

    assert.ok(
        Object.isFrozen(
            NORMAL_RANGED_WEAPON_STATISTICS
        )
    );

    for (
        const id of [
            ...MELEE_WEAPON_IDS,
            ...RANGED_WEAPON_IDS
        ]
    ) {

        assert.ok(
            Object.isFrozen(
                getNormalWeaponStatistics(id)
            )
        );
    }
});

test("Normal melee statistics preserve calibrated weapon geometry", () => {

    for (
        const id of MELEE_WEAPON_IDS
    ) {

        const definition =
            getMeleeWeaponDefinition(id);

        const statistics =
            getNormalMeleeWeaponStatistics(id);

        assert.equal(
            statistics.category,
            "melee"
        );

        assert.equal(
            statistics.length,
            definition.length
        );

        assert.equal(
            statistics.width,
            definition.width
        );

        assert.equal(
            statistics.pushingSpeed,
            definition.pushingSpeed
        );

        assert.ok(
            statistics.length > 0
        );

        assert.ok(
            statistics.width > 0
        );
    }
});

test("Normal melee weapons have zero height bonus", () => {

    for (
        const id of MELEE_WEAPON_IDS
    ) {

        assert.equal(
            getNormalMeleeWeaponStatistics(id)
                .heightBonus,

            0
        );
    }

    const katana =
        getNormalMeleeWeaponStatistics(
            "katana"
        );

    const swordfish =
        getNormalMeleeWeaponStatistics(
            "swordfish"
        );

    assert.ok(
        katana.length < swordfish.length
    );
});

test("Normal ranged weapons contain valid statistical properties", () => {

    for (
        const id of RANGED_WEAPON_IDS
    ) {

        const statistics =
            getNormalRangedWeaponStatistics(id);

        assert.equal(
            statistics.category,
            "ranged"
        );

        assert.ok(
            Number.isSafeInteger(
                statistics.magazineCapacity
            )
        );

        assert.ok(
            statistics.magazineCapacity > 0
        );

        assert.ok(
            Number.isSafeInteger(
                statistics.startingReserveAmmo
            )
        );

        assert.ok(
            statistics.startingReserveAmmo >= 0
        );

        for (
            const value of [
                statistics.reloadSeconds,
                statistics.fireIntervalMs,
                statistics.range,
                statistics.knockbackSpeed,
                statistics.debrisImpulse
            ]
        ) {

            assert.ok(
                Number.isFinite(value)
            );

            assert.ok(value > 0);
        }

        for (
            const value of [
                statistics.recoilSpeed,
                statistics.accuracySpreadDegrees
            ]
        ) {

            assert.ok(
                Number.isFinite(value)
            );

            assert.ok(value >= 0);
        }
    }
});

test("Normal AK-47 preserves recovered historical ammunition and timing statistics", () => {

    const statistics =
        getNormalRangedWeaponStatistics(
            "ak47"
        );

    assert.equal(
        statistics.magazineCapacity,
        30
    );

    assert.equal(
        statistics.startingReserveAmmo,
        90
    );

    assert.equal(
        statistics.reloadSeconds,
        2.8
    );

    assert.equal(
        statistics.fireIntervalMs,
        70
    );

    assert.equal(
        statistics.range,
        1300
    );
});

test("preserves the configured Normal ranged weapon baselines", () => {

    const expected = {
        glock: [20, 60, 2, 140, 700],

        shotgun: [8, 24, 2.5, 1200, 300],

        ak47: [30, 90, 2.8, 70, 1300],

        uzi: [32, 96, 2.5, 45, 500],

        minigun: [100, 300, 4.5, 100, 1300],

        sniper: [12, 36, 3.7, 1900, 1800],

        "potato-gun": [8, 30, 3, 1400, 3000]
    };

    for (
        const id of RANGED_WEAPON_IDS
    ) {

        const statistics =
            getNormalRangedWeaponStatistics(id);

        assert.deepEqual(
            [
                statistics.magazineCapacity,

                statistics.startingReserveAmmo,

                statistics.reloadSeconds,

                statistics.fireIntervalMs,

                statistics.range
            ],

            expected[id],

            `Incorrect Normal statistics for ${id}`
        );
    }
});

test("preserves calibrated weapon impact and accuracy configurations", () => {

    for (
        const id of RANGED_WEAPON_IDS
    ) {

        const statistics =
            getNormalRangedWeaponStatistics(id);

        const impact =
            getRangedImpactProfile(id);

        assert.equal(
            statistics.knockbackSpeed,
            impact.knockbackSpeed
        );

        assert.equal(
            statistics.debrisImpulse,
            impact.debrisImpulse
        );

        assert.equal(
            statistics.accuracySpreadDegrees,
            getRangedSpreadDegrees(id)
        );

        if (
            id === "sniper" ||
            id === "potato-gun"
        ) {

            assert.equal(
                statistics.accuracySpreadDegrees,
                0
            );

        } else {

            assert.ok(
                statistics.accuracySpreadDegrees > 0
            );
        }
    }

    assert.equal(
        getNormalRangedWeaponStatistics(
            "shotgun"
        ).recoilSpeed,
        30
    );

    assert.equal(
        getNormalRangedWeaponStatistics(
            "minigun"
        ).recoilSpeed,
        8
    );
});

test("validates weapon identities and rejects unsupported weapon statistics", () => {

    for (
        const id of [
            ...MELEE_WEAPON_IDS,
            ...RANGED_WEAPON_IDS
        ]
    ) {

        assert.equal(
            isWeaponId(id),
            true
        );
    }

    for (
        const invalid of [
            "",
            "unknown",
            "constructor",
            "__proto__",
            null,
            undefined,
            123
        ]
    ) {

        assert.equal(
            isWeaponId(invalid),
            false
        );

        assert.throws(
            () => getNormalWeaponStatistics(
                invalid
            ),

            /Unsupported weapon/
        );
    }

    assert.throws(
        () => getNormalMeleeWeaponStatistics(
            "sniper"
        )
    );

    assert.throws(
        () => getNormalRangedWeaponStatistics(
            "katana"
        )
    );
});

test("Normal weapon statistics preserve their values through serialization", () => {

    for (
        const id of [
            ...MELEE_WEAPON_IDS,
            ...RANGED_WEAPON_IDS
        ]
    ) {

        const original =
            getNormalWeaponStatistics(id);

        const restored =
            JSON.parse(
                JSON.stringify(original)
            );

        assert.deepEqual(
            restored,
            original
        );

        assert.equal(
            getNormalWeaponStatistics(id),
            original
        );
    }
});

