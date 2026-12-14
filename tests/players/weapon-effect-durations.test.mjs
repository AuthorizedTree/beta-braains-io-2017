import {
    MELEE_WEAPON_IDS,
} from "../../src/weapons/melee-definitions.ts";

import {
    RANGED_WEAPON_IDS,
} from "../../src/weapons/ranged-definitions.ts";

import {
    validateWeaponModifierDependencies,
} from "../../src/weapons/weapon-modifier-dependencies.ts";

import { test } from "node:test";
import assert from "node:assert/strict";

import {
    WEAPON_EFFECT_DURATIONS,
} from "../../src/weapons/weapon-effect-durations.ts";

import {
    getWeaponModifierRange,

    decodeWeaponModifierValue,
} from "../../src/weapons/weapon-modifier-ranges.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

function findWeapon(predicate) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                1,

                "katana",

                seed,
            );

        if (predicate(weapon)) {
            return weapon;
        }
    }

    throw new Error(
        "Required weapon configuration not found",
    );
}

test("stun has a default duration of zero", () => {
    assert.equal(
        WEAPON_EFFECT_DURATIONS.stun.defaultSeconds,
        0,
    );

    assert.equal(
        WEAPON_EFFECT_DURATIONS.stun.fallbackSeconds,
        0.5,
    );
});

test("slow has a default duration of zero", () => {
    assert.equal(
        WEAPON_EFFECT_DURATIONS.slow.defaultSeconds,
        0,
    );

    assert.equal(
        WEAPON_EFFECT_DURATIONS.slow.fallbackSeconds,
        1,
    );
});

test("all modified rarities support individual durations", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        for (const modifierId of [
            "stunDuration",
            "slowDuration",
        ]) {
            const range =
                getWeaponModifierRange(
                    modifierId,

                    rarity,
                );

            assert.ok(range);

            assert.equal(range.unit, "flat");

            assert.equal(range.scale, 1);
        }
    }
});

test("duration values decode as integer milliseconds", () => {
    assert.equal(
        decodeWeaponModifierValue(
            "stunDuration",
            1250,
            "legendary",
        ),
        1250,
    );

    assert.equal(
        decodeWeaponModifierValue(
            "slowDuration",
            2500,
            "legendary",
        ),
        2500,
    );
});


test("normal weapons have zero effect chances and durations", () => {
    const weapon =
        findWeapon(
            weapon => weapon.rarity === "normal",
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.equal(
        statistics.stunDurationSeconds,
        0,
    );

    assert.equal(
        statistics.slowDurationSeconds,
        0,
    );

    assert.equal(
        statistics.stunChancePercent,
        0,
    );

    assert.equal(
        statistics.slowChancePercent,
        0,
    );
});


test("individual stun duration matches the stored modifier", () => {
    const weapon =
        findWeapon(
            weapon =>
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "stunDuration",
                ),
        );

    const modifier =
        weapon.modifiers.find(
            modifier =>
                modifier.modifierId ===
                "stunDuration",
        );

    const chanceModifier =
        weapon.modifiers.find(
            modifier =>
                modifier.modifierId ===
                "stunChance",
        );

    assert.ok(modifier);

    assert.ok(chanceModifier);

    assert.ok(
        chanceModifier.scaledValue > 0,
    );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.ok(
        statistics.stunChancePercent > 0,
    );

    assert.equal(
        statistics.stunDurationSeconds,

        modifier.scaledValue / 1000,
    );
});



test("individual slow duration matches the stored modifier", () => {
    const weapon =
        findWeapon(
            weapon =>
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "slowDuration",
                ),
        );

    const modifier =
        weapon.modifiers.find(
            modifier =>
                modifier.modifierId ===
                "slowDuration",
        );

    const chanceModifier =
        weapon.modifiers.find(
            modifier =>
                modifier.modifierId ===
                "slowChance",
        );

    assert.ok(modifier);

    assert.ok(chanceModifier);

    assert.ok(
        chanceModifier.scaledValue > 0,
    );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.ok(
        statistics.slowChancePercent > 0,
    );

    assert.equal(
        statistics.slowDurationSeconds,

        modifier.scaledValue / 1000,
    );
});


test("generated stun duration requires positive stun chance", () => {
    let generatedDurationCount = 0;

    for (let seed = 0; seed < 5000; seed++) {
        const weapon =
            createWeaponInstance(
                1,

                "katana",

                seed,
            );

        const chanceModifier =
            weapon.modifiers.find(
                modifier =>
                    modifier.modifierId ===
                    "stunChance",
            );

        const durationModifier =
            weapon.modifiers.find(
                modifier =>
                    modifier.modifierId ===
                    "stunDuration",
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        if (durationModifier !== undefined) {
            generatedDurationCount++;

            assert.ok(
                chanceModifier !== undefined,
            );

            assert.ok(
                chanceModifier.scaledValue > 0,
            );
        }

        if (
            statistics.stunChancePercent === 0
        ) {
            assert.equal(
                durationModifier,

                undefined,
            );

            assert.equal(
                statistics.stunDurationSeconds,

                0,
            );
        } else {
            assert.ok(
                statistics.stunDurationSeconds > 0,
            );
        }
    }

    assert.ok(
        generatedDurationCount > 0,

        "No individual stun duration modifiers were generated",
    );
});



test("generated slow duration requires positive slow chance", () => {
    let generatedDurationCount = 0;

    for (let seed = 0; seed < 5000; seed++) {
        const weapon =
            createWeaponInstance(
                1,

                "katana",

                seed,
            );

        const chanceModifier =
            weapon.modifiers.find(
                modifier =>
                    modifier.modifierId ===
                    "slowChance",
            );

        const durationModifier =
            weapon.modifiers.find(
                modifier =>
                    modifier.modifierId ===
                    "slowDuration",
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        if (durationModifier !== undefined) {
            generatedDurationCount++;

            assert.ok(
                chanceModifier !== undefined,
            );

            assert.ok(
                chanceModifier.scaledValue > 0,
            );
        }

        if (
            statistics.slowChancePercent === 0
        ) {
            assert.equal(
                durationModifier,

                undefined,
            );

            assert.equal(
                statistics.slowDurationSeconds,

                0,
            );
        } else {
            assert.ok(
                statistics.slowDurationSeconds > 0,
            );
        }
    }

    assert.ok(
        generatedDurationCount > 0,

        "No individual slow duration modifiers were generated",
    );
});



test("effect durations remain bounded across generated weapons", () => {
    for (let seed = 0; seed < 500; seed++) {
        const weapon =
            createWeaponInstance(
                1,

                "katana",

                seed,
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        assert.ok(
            statistics.stunDurationSeconds === 0 ||

            (
                statistics.stunDurationSeconds >= 0.5 &&

                statistics.stunDurationSeconds <= 1.5
            ),
        );

        assert.ok(
            statistics.slowDurationSeconds === 0 ||

            (
                statistics.slowDurationSeconds >= 1 &&

                statistics.slowDurationSeconds <= 3
            ),
        );
    }
});

test("effect duration calculations remain deterministic", () => {
    const weapon =
        createWeaponInstance(
            1,

            "katana",

            12345,
        );

    assert.deepEqual(
        calculateEffectiveWeaponStatistics(weapon),

        calculateEffectiveWeaponStatistics(weapon),
    );
});

test("stun chance without duration uses the fallback duration", () => {
    const weapon =
        findWeapon(
            weapon =>
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId === "stunChance" &&

                        modifier.scaledValue > 0,
                ) &&

                !weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId === "stunDuration",
                ),
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.ok(
        statistics.stunChancePercent > 0,
    );

    assert.equal(
        statistics.stunDurationSeconds,
        0.5,
    );
});

test("slow chance without duration uses the fallback duration", () => {
    const weapon =
        findWeapon(
            weapon =>
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId === "slowChance" &&

                        modifier.scaledValue > 0,
                ) &&

                !weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId === "slowDuration",
                ),
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.ok(
        statistics.slowChancePercent > 0,
    );

    assert.equal(
        statistics.slowDurationSeconds,
        1,
    );
});

test("all generated weapons respect effect duration dependencies", () => {
    const weaponIds = [
        ...MELEE_WEAPON_IDS,

        ...RANGED_WEAPON_IDS,
    ];

    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 1000; seed++) {
            const weapon =
                createWeaponInstance(
                    1,

                    weaponId,

                    seed,
                );

            validateWeaponModifierDependencies(
                weapon.modifiers,
            );

            const statistics =
                calculateEffectiveWeaponStatistics(
                    weapon,
                );

            if (
                statistics.stunChancePercent === 0
            ) {
                assert.equal(
                    statistics.stunDurationSeconds,

                    0,
                );
            } else {
                assert.ok(
                    statistics.stunDurationSeconds > 0,
                );
            }

            if (
                statistics.slowChancePercent === 0
            ) {
                assert.equal(
                    statistics.slowDurationSeconds,

                    0,
                );
            } else {
                assert.ok(
                    statistics.slowDurationSeconds > 0,
                );
            }
        }
    }
});


test("modified weapons without effect chances have zero durations", () => {
    const weapon =
        findWeapon(
            weapon =>
                weapon.rarity !== "normal" &&

                !weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId === "stunChance" ||

                        modifier.modifierId === "slowChance",
                ),
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.notEqual(
        weapon.rarity,

        "normal",
    );

    assert.equal(
        statistics.stunChancePercent,

        0,
    );

    assert.equal(
        statistics.stunDurationSeconds,

        0,
    );

    assert.equal(
        statistics.slowChancePercent,

        0,
    );

    assert.equal(
        statistics.slowDurationSeconds,

        0,
    );
});

test("zero percent slow chance has no effective duration", () => {
    const weapon =
        findWeapon(
            weapon =>
                weapon.rarity === "rare" &&

                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId === "slowChance" &&

                        modifier.scaledValue === 0,
                ),
        );

    const durationModifier =
        weapon.modifiers.find(
            modifier =>
                modifier.modifierId ===
                "slowDuration",
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.equal(
        durationModifier,

        undefined,
    );

    assert.equal(
        statistics.slowChancePercent,

        0,
    );

    assert.equal(
        statistics.slowDurationSeconds,

        0,
    );
});
