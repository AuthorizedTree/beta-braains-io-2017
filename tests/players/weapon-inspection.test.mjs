
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    NORMAL_MELEE_WEAPON_STATISTICS,
    NORMAL_RANGED_WEAPON_STATISTICS,
} from "../../src/weapons/weapon-base-statistics.ts";

import {
    createWeaponInspectionSnapshot,
    formatWeaponInspectionModifier,
} from "../../src/weapons/weapon-inspection.ts";

import {
    getWeaponInspectionTitle,
    formatWeaponInspectionValue,
} from "../../client/rendering/weapon-inspection-renderer.ts";


const meleeWeaponIds =
    Object.keys(
        NORMAL_MELEE_WEAPON_STATISTICS,
    );

const rangedWeaponIds =
    Object.keys(
        NORMAL_RANGED_WEAPON_STATISTICS,
    );

const allWeaponIds = [
    ...meleeWeaponIds,

    ...rangedWeaponIds,
];


function findWeapon(
    weaponId,

    predicate,
) {
    for (
        let seed = 0;

        seed < 10000;

        seed++
    ) {
        const weapon =
            createWeaponInstance(
                1,

                weaponId,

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
        `Required weapon not found: ${weaponId}`,
    );
}


function getRow(
    snapshot,

    id,
) {
    const row =
        snapshot.rows.find(
            entry =>
                entry.id === id,
        );

    assert.ok(
        row,

        `Missing statistic row: ${id}`,
    );

    return row;
}


test("inspection preserves individual weapon identity and rarity", () => {
    const weapon =
        createWeaponInstance(
            42,

            "minigun",

            12345,
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    assert.equal(
        snapshot.instanceId,

        weapon.instanceId,
    );

    assert.equal(
        snapshot.weaponId,

        weapon.weaponId,
    );

    assert.equal(
        snapshot.rarity,

        weapon.rarity,
    );

    assert.equal(
        snapshot.modifierCount,

        weapon.modifiers.length,
    );
});


test("all registered melee weapons produce ten inspection rows", () => {
    for (const weaponId of meleeWeaponIds) {
        const weapon =
            createWeaponInstance(
                1,

                weaponId,

                12345,
            );

        const snapshot =
            createWeaponInspectionSnapshot(
                weapon,
            );

        assert.equal(
            snapshot.category,

            "melee",
        );

        assert.equal(
            snapshot.rows.length,

            10,
        );
    }
});


test("all registered ranged weapons produce thirteen inspection rows", () => {
    for (const weaponId of rangedWeaponIds) {
        const weapon =
            createWeaponInstance(
                1,

                weaponId,

                12345,
            );

        const snapshot =
            createWeaponInspectionSnapshot(
                weapon,
            );

        assert.equal(
            snapshot.category,

            "ranged",
        );

        assert.equal(
            snapshot.rows.length,

            13,
        );
    }
});


test("normal weapons do not display generated modifiers", () => {
    for (const weaponId of allWeaponIds) {
        const weapon =
            findWeapon(
                weaponId,

                weapon =>
                    weapon.rarity === "normal",
            );

        const snapshot =
            createWeaponInspectionSnapshot(
                weapon,
            );

        assert.equal(
            snapshot.modifierCount,

            0,
        );

        for (const row of snapshot.rows) {
            assert.equal(
                row.modified,

                false,
            );

            assert.equal(
                row.modifierText,

                null,
            );
        }
    }
});


test("melee inspection preserves effective weapon length", () => {
    const weapon =
        findWeapon(
            "katana",

            (weapon, statistics) =>
                statistics.heightBonus > 0,
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    assert.equal(
        getRow(
            snapshot,
            "height",
        ).value,

        statistics.heightBonus,
    );

    assert.equal(
        getRow(
            snapshot,
            "effectiveLength",
        ).value,

        statistics.effectiveLength,
    );
});


test("ranged inspection preserves individual effective statistics", () => {
    const weapon =
        createWeaponInstance(
            1,

            "minigun",

            12345,
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    const expected = {
        bulletForce:
            statistics.knockbackSpeed,

        magazine:
            statistics.magazineCapacity,

        ammoTotal:
            statistics.startingReserveAmmo,

        reload:
            statistics.reloadSeconds,

        fireRate:
            statistics.fireRateRoundsPerSecond,

        range:
            statistics.range,

        recoil:
            statistics.recoilSpeed,
    };

    for (
        const [id, value] of
            Object.entries(expected)
    ) {
        assert.equal(
            getRow(snapshot, id).value,

            value,
        );
    }
});


test("recoil inspection distinguishes effective speed from modifier percentage", () => {
    const weapon =
        findWeapon(
            "uzi",

            weapon =>
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId === "recoil",
                ),
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    const row =
        getRow(
            snapshot,

            "recoil",
        );

    assert.equal(
        row.modified,

        true,
    );

    assert.match(
        row.modifierText,

        /^\+\d+(\.\d+)?%$/,
    );

    const modifierPercent =
        Number(
            row.modifierText
                .replace("+", "")
                .replace("%", ""),
        );

    assert.ok(
        modifierPercent >= 100,
    );

    assert.ok(
        modifierPercent <= 1000,
    );
});


test("positive stun chance without duration displays the default duration", () => {
    const weapon =
        findWeapon(
            "uzi",

            (weapon, statistics) =>
                statistics.stunChancePercent > 0 &&

                !weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "stunDuration",
                ),
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    const row =
        getRow(
            snapshot,

            "stunDuration",
        );

    assert.equal(
        row.value,

        0.5,
    );

    assert.equal(
        row.modified,

        false,
    );

    assert.equal(
        row.modifierText,

        "Default",
    );
});


test("positive slow chance without duration displays the default duration", () => {
    const weapon =
        findWeapon(
            "katana",

            (weapon, statistics) =>
                statistics.slowChancePercent > 0 &&

                !weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "slowDuration",
                ),
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    const row =
        getRow(
            snapshot,

            "slowDuration",
        );

    assert.equal(
        row.value,

        1,
    );

    assert.equal(
        row.modified,

        false,
    );

    assert.equal(
        row.modifierText,

        "Default",
    );
});


test("explicit duration modifiers display seconds rather than milliseconds", () => {
    const weapon =
        findWeapon(
            "minigun",

            weapon =>
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                        "stunDuration",
                ),
        );

    const modifierText =
        formatWeaponInspectionModifier(
            weapon,

            "stunDuration",
        );

    assert.match(
        modifierText,

        /^\d+(\.\d+)?s$/,
    );

    const duration =
        Number(
            modifierText.replace("s", ""),
        );

    assert.ok(
        duration >= 0.5,
    );

    assert.ok(
        duration <= 1.5,
    );
});


test("inspection highlights exactly the generated modifier count", () => {
    for (const weaponId of allWeaponIds) {
        for (
            let seed = 0;

            seed < 100;

            seed++
        ) {
            const weapon =
                createWeaponInstance(
                    1,

                    weaponId,

                    seed,
                );

            const snapshot =
                createWeaponInspectionSnapshot(
                    weapon,
                );

            const modifiedRows =
                snapshot.rows.filter(
                    row =>
                        row.modified,
                );

            assert.equal(
                modifiedRows.length,

                weapon.modifiers.length,
            );
        }
    }
});


test("inspection snapshots survive JSON serialization", () => {
    const weapon =
        createWeaponInstance(
            1,

            "sniper",

            12345,
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    const restored =
        JSON.parse(
            JSON.stringify(snapshot),
        );

    assert.deepEqual(
        restored,

        snapshot,
    );
});


test("inspection does not mutate individual weapon instances", () => {
    const weapon =
        createWeaponInstance(
            1,

            "katana",

            12345,
        );

    const original =
        JSON.stringify(weapon);

    for (
        let index = 0;

        index < 100;

        index++
    ) {
        createWeaponInspectionSnapshot(
            weapon,
        );
    }

    assert.equal(
        JSON.stringify(weapon),

        original,
    );
});


test("inspection title uses the correct rarity and weapon name", () => {
    const weapon =
        findWeapon(
            "ak47",

            weapon =>
                weapon.rarity === "legendary",
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    assert.equal(
        getWeaponInspectionTitle(
            snapshot,
        ),

        "Legendary AK-47",
    );
});


test("inspection formats effect duration and percentages correctly", () => {
    assert.equal(
        formatWeaponInspectionValue({
            value: 1.5,

            unit: "s",
        }),

        "1.50s",
    );

    assert.equal(
        formatWeaponInspectionValue({
            value: 6,

            unit: "%",
        }),

        "6%",
    );

    assert.equal(
        formatWeaponInspectionValue({
            value: 14.285714,

            unit: "/s",
        }),

        "14.29/s",
    );
});
