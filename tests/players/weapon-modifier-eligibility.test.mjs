
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    WEAPON_MODIFIER_IDS,
    WEAPON_MODIFIER_ELIGIBILITY,
    getEligibleWeaponModifiers,
    isWeaponModifierEligible,
} from "../../src/weapons/weapon-modifier-eligibility.ts";

import {
    NORMAL_MELEE_WEAPON_STATISTICS,
    NORMAL_RANGED_WEAPON_STATISTICS,
} from "../../src/weapons/weapon-base-statistics.ts";

const meleeWeaponIds = Object.keys(
    NORMAL_MELEE_WEAPON_STATISTICS,
);

const rangedWeaponIds = Object.keys(
    NORMAL_RANGED_WEAPON_STATISTICS,
);

const allWeaponIds = [
    ...meleeWeaponIds,
    ...rangedWeaponIds,
];

const rangedOnlyModifiers = [
    "bulletForce",
    "magazine",
    "ammoTotal",
    "reload",
    "fireRate",
    "range",
    "recoil",
];

const sharedModifiers = [
    "stunChance",
    "stunDuration",
    "slowChance",
    "slowDuration",
    "speed",
    "stamina",
];

test("registers all fourteen weapon modifier identifiers", () => {
    assert.equal(WEAPON_MODIFIER_IDS.length, 14);

    assert.equal(
        new Set(WEAPON_MODIFIER_IDS).size,
        14,
    );
});

test("registers all thirteen weapons", () => {
    assert.equal(meleeWeaponIds.length, 6);
    assert.equal(rangedWeaponIds.length, 7);

    assert.equal(
        Object.keys(WEAPON_MODIFIER_ELIGIBILITY).length,
        13,
    );
});

test("eligibility registry matches the base weapon registry", () => {
    assert.deepEqual(
        Object.keys(WEAPON_MODIFIER_ELIGIBILITY).sort(),
        [...allWeaponIds].sort(),
    );
});

test("all melee weapons are eligible for height modifiers", () => {
    for (const weaponId of meleeWeaponIds) {
        assert.equal(
            isWeaponModifierEligible(weaponId, "height"),
            true,
            `${weaponId} should support height`,
        );
    }
});

test("ranged weapons cannot receive melee height modifiers", () => {
    for (const weaponId of rangedWeaponIds) {
        assert.equal(
            isWeaponModifierEligible(weaponId, "height"),
            false,
            `${weaponId} should not support height`,
        );
    }
});

test("melee weapons cannot receive ranged-only modifiers", () => {
    for (const weaponId of meleeWeaponIds) {
        for (const modifierId of rangedOnlyModifiers) {
            assert.equal(
                isWeaponModifierEligible(
                    weaponId,
                    modifierId,
                ),
                false,
                `${weaponId} should not support ${modifierId}`,
            );
        }
    }
});

test("ranged weapons support provisional ranged modifiers", () => {
    for (const weaponId of rangedWeaponIds) {
        for (const modifierId of rangedOnlyModifiers) {
            assert.equal(
                isWeaponModifierEligible(
                    weaponId,
                    modifierId,
                ),
                true,
                `${weaponId} should support ${modifierId}`,
            );
        }
    }
});

test("all weapons support provisional shared modifiers", () => {
    for (const weaponId of allWeaponIds) {
        for (const modifierId of sharedModifiers) {
            assert.equal(
                isWeaponModifierEligible(
                    weaponId,
                    modifierId,
                ),
                true,
            );
        }
    }
});

test("every melee weapon has seven eligible modifiers", () => {
    for (const weaponId of meleeWeaponIds) {
        assert.equal(
            getEligibleWeaponModifiers(weaponId).length,
            7,
        );
    }
});

test("every ranged weapon has thirteen eligible modifiers", () => {
    for (const weaponId of rangedWeaponIds) {
        assert.equal(
            getEligibleWeaponModifiers(weaponId).length,
            13,
            `${weaponId} should have thirteen eligible modifiers`,
        );
    }
});

test("all historically observed sniper modifiers are eligible", () => {
    const observedSniperModifiers = [
        "bulletForce",
        "reload",
        "magazine",
        "ammoTotal",
        "slowChance",
    ];

    for (const modifierId of observedSniperModifiers) {
        assert.equal(
            isWeaponModifierEligible("sniper", modifierId),
            true,
        );
    }
});

test("eligibility lists contain only registered modifiers", () => {
    for (const weaponId of allWeaponIds) {
        for (const modifierId of getEligibleWeaponModifiers(
            weaponId,
        )) {
            assert.ok(
                WEAPON_MODIFIER_IDS.includes(modifierId),
            );
        }
    }
});

test("eligibility lists contain no duplicate modifiers", () => {
    for (const weaponId of allWeaponIds) {
        const modifiers = getEligibleWeaponModifiers(
            weaponId,
        );

        assert.equal(
            new Set(modifiers).size,
            modifiers.length,
        );
    }
});

test("modifier eligibility registry is immutable", () => {
    assert.equal(
        Object.isFrozen(WEAPON_MODIFIER_ELIGIBILITY),
        true,
    );

    assert.equal(
        Object.isFrozen(WEAPON_MODIFIER_IDS),
        true,
    );
});

test("individual weapon eligibility lists are immutable", () => {
    for (const weaponId of allWeaponIds) {
        const modifiers = getEligibleWeaponModifiers(
            weaponId,
        );

        assert.equal(
            Object.isFrozen(modifiers),
            true,
        );

        assert.throws(() => {
            modifiers.push("height");
        }, TypeError);
    }
});

test("every weapon owns an independent eligibility list", () => {
    const eligibilityLists = allWeaponIds.map(
        getEligibleWeaponModifiers,
    );

    assert.equal(
        new Set(eligibilityLists).size,
        allWeaponIds.length,
    );
});
test("ranged weapons can receive stun modifiers", () => {
    for (const weaponId of rangedWeaponIds) {
        const modifiers =
            getEligibleWeaponModifiers(weaponId);

        assert.equal(
            modifiers.includes("stunChance"),
            true,
        );

        assert.equal(
            modifiers.includes("stunDuration"),
            true,
        );
    }
});


test("melee weapons retain stun eligibility", () => {
    for (const weaponId of meleeWeaponIds) {
        const modifiers =
            getEligibleWeaponModifiers(weaponId);

        assert.equal(
            modifiers.includes("stunChance"),
            true,
            `${weaponId} should support stunChance`,
        );

        assert.equal(
            modifiers.includes("stunDuration"),
            true,
            `${weaponId} should support stunDuration`,
        );
    }
});


test("ranged weapons retain slow modifier eligibility", () => {
    for (const weaponId of rangedWeaponIds) {
        const modifiers =
            getEligibleWeaponModifiers(weaponId);

        assert.equal(
            modifiers.includes("slowChance"),
            true,
            `${weaponId} should support slowChance`,
        );

        assert.equal(
            modifiers.includes("slowDuration"),
            true,
            `${weaponId} should support slowDuration`,
        );
    }
});