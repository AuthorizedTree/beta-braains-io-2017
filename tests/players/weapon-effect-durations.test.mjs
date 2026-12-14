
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

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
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

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.equal(
        statistics.slowDurationSeconds,

        modifier.scaledValue / 1000,
    );
});

test("stun duration can exist independently of stun chance", () => {
    const weapon =
        findWeapon(
            weapon =>
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "stunDuration",
                ) &&

                !weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "stunChance",
                ),
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.ok(
        statistics.stunDurationSeconds > 0,
    );

    assert.equal(
        statistics.stunChancePercent,
        0,
    );
});

test("slow duration can exist independently of slow chance", () => {
    const weapon =
        findWeapon(
            weapon =>
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "slowDuration",
                ) &&

                !weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "slowChance",
                ),
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.ok(
        statistics.slowDurationSeconds > 0,
    );

    assert.equal(
        statistics.slowChancePercent,
        0,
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
