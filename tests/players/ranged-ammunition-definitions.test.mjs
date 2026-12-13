import test from "node:test";

import assert from "node:assert/strict";

import {
    RANGED_WEAPON_IDS

} from "../../src/weapons/ranged-definitions.ts";

import {
    RANGED_AMMUNITION_PROFILES,

    getRangedAmmunitionProfile

} from "../../src/weapons/ranged-ammunition-definitions.ts";

import {
    getRangedCooldownTicks

} from "../../src/weapons/ranged-prototype.ts";

// 1
test("registers ammunition profiles for all seven ranged weapons", () => {
    assert.equal(
        Object.keys(
            RANGED_AMMUNITION_PROFILES
        ).length,
        7
    );

    assert.deepEqual(
        Object.keys(
            RANGED_AMMUNITION_PROFILES
        ).sort(),

        [...RANGED_WEAPON_IDS].sort()
    );

    for (const id of RANGED_WEAPON_IDS) {
        assert.ok(
            getRangedAmmunitionProfile(id)
        );
    }
});

// 2
test("preserves immutable ammunition profiles", () => {
    assert.ok(
        Object.isFrozen(
            RANGED_AMMUNITION_PROFILES
        )
    );

    for (const id of RANGED_WEAPON_IDS) {
        const profile =
            getRangedAmmunitionProfile(id);

        assert.ok(
            Object.isFrozen(profile)
        );

        assert.throws(
            () => {
                profile.magazineCapacity = 999;
            },
            TypeError
        );
    }
});

// 3
test("defines valid magazine capacities and reserve ammunition", () => {
    for (const id of RANGED_WEAPON_IDS) {
        const profile =
            getRangedAmmunitionProfile(id);

        assert.ok(
            Number.isSafeInteger(
                profile.magazineCapacity
            )
        );

        assert.ok(
            profile.magazineCapacity > 0
        );

        assert.ok(
            Number.isSafeInteger(
                profile.startingReserveAmmo
            )
        );

        assert.ok(
            profile.startingReserveAmmo >= 0
        );

        assert.ok(
            Number.isFinite(
                profile.reloadSeconds
            )
        );

        assert.ok(
            profile.reloadSeconds > 0
        );
    }
});

// 4
test("preserves the configured default ammunition statistics", () => {
    const expected = {
        glock: [20, 60, 2],

        shotgun: [8, 28, 2.5],

        ak47: [30, 90, 2.8],

        uzi: [35, 96, 2.35],

        minigun: [100, 300, 4.5],

        sniper: [15, 40, 3.17],

        "potato-gun": [8, 34, 3]
    };

    for (const id of RANGED_WEAPON_IDS) {
        const profile =
            getRangedAmmunitionProfile(id);

        assert.deepEqual(
            [
                profile.magazineCapacity,

                profile.startingReserveAmmo,

                profile.reloadSeconds
            ],

            expected[id],

            `Incorrect ammunition profile for ${id}`
        );
    }
});

// 5
test("rejects unsupported ammunition profile identifiers", () => {
    const invalidIds = [
        null,

        undefined,

        "",

        "unknown",

        "stick",

        "crowbar",

        "__proto__",

        "constructor",

        123
    ];

    for (const id of invalidIds) {
        assert.throws(
            () => getRangedAmmunitionProfile(id)
        );
    }
});

// 6
test("keeps magazine reload durations independent of firing cooldowns", () => {
    const potato =
        getRangedAmmunitionProfile(
            "potato-gun"
        );

    assert.equal(
        potato.reloadSeconds,
        3
    );

    assert.equal(
        getRangedCooldownTicks(
            "potato-gun",
            20
        ),
        28
    );

    const minigun =
        getRangedAmmunitionProfile(
            "minigun"
        );

    assert.equal(
        minigun.reloadSeconds,
        4.5
    );

    assert.equal(
        getRangedCooldownTicks(
            "minigun",
            20
        ),
        1
    );

    assert.equal(
        getRangedCooldownTicks(
            "shotgun",
            20
        ),
        19
    );

    assert.equal(
        getRangedCooldownTicks(
            "sniper",
            20
        ),
        38
    );
});

// 7
test("retrieves independent configuration objects for each weapon", () => {
    const profiles =
        RANGED_WEAPON_IDS.map(
            id => getRangedAmmunitionProfile(id)
        );

    assert.equal(
        new Set(profiles).size,
        7
    );
});