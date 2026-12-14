import test from "node:test";

import assert from "node:assert/strict";

import {
    getDevelopmentWeaponPermissions
} from "../../src/weapons/weapon-permissions.ts";

import {
    getGameplayRules
} from "../../src/game/gameplay-rules.ts";

const developmentRules = {
    mode: "development-test",

    allowWeaponKnockback: true
};

const settingsCombinations = [
    {
        meleeEnabled: false,
        rangedEnabled: false
    },

    {
        meleeEnabled: true,
        rangedEnabled: false
    },

    {
        meleeEnabled: false,
        rangedEnabled: true
    },

    {
        meleeEnabled: true,
        rangedEnabled: true
    }
];

const disabled = {
    meleeEnabled: false,

    rangedEnabled: false
};

// 1
test("protected Fortress gameplay prohibits both weapon systems", () => {
    const rules =
        getGameplayRules(
            "fortress-v1",
            false
        );

    for (const settings of
        settingsCombinations
    ) {
        assert.deepEqual(
            getDevelopmentWeaponPermissions(
                rules,
                settings
            ),

            disabled
        );
    }
});

// 2
test("development weapon permissions resolve every fixture combination", () => {
    const expected = [
        {
            meleeEnabled: false,
            rangedEnabled: false
        },

        {
            meleeEnabled: true,
            rangedEnabled: false
        },

        {
            meleeEnabled: false,
            rangedEnabled: true
        },

        {
            meleeEnabled: true,
            rangedEnabled: false
        }
    ];

    for (
        let i = 0;
        i < settingsCombinations.length;
        i++
    ) {
        assert.deepEqual(
            getDevelopmentWeaponPermissions(
                developmentRules,

                settingsCombinations[i]
            ),

            expected[i]
        );
    }
});

// 3
test("non-development gameplay cannot activate development weapons", () => {
    const rules = {
        mode: "normal",

        allowWeaponKnockback: true
    };

    for (const settings of
        settingsCombinations
    ) {
        assert.deepEqual(
            getDevelopmentWeaponPermissions(
                rules,
                settings
            ),

            disabled
        );
    }
});

// 4
test("prohibited weapon knockback disables melee and ranged combat", () => {
    const rules = {
        mode: "development-test",

        allowWeaponKnockback: false
    };

    for (const settings of
        settingsCombinations
    ) {
        assert.deepEqual(
            getDevelopmentWeaponPermissions(
                rules,
                settings
            ),

            disabled
        );
    }
});

// 5
test("Fortress development gameplay permits the explicitly selected weapon fixture", () => {
    const rules =
        getGameplayRules(
            "fortress-v1",
            true
        );

    assert.deepEqual(
        getDevelopmentWeaponPermissions(
            rules,

            {
                meleeEnabled: true,
                rangedEnabled: false
            }
        ),

        {
            meleeEnabled: true,
            rangedEnabled: false
        }
    );

    assert.deepEqual(
        getDevelopmentWeaponPermissions(
            rules,

            {
                meleeEnabled: false,
                rangedEnabled: true
            }
        ),

        {
            meleeEnabled: false,
            rangedEnabled: true
        }
    );
});