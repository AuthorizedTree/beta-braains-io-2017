import {
    isWeaponModifierCountValid,
} from "../../src/weapons/weapon-modifier-generation.ts";

import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    validateWeaponModifierDependencies,
} from "../../src/weapons/weapon-modifier-dependencies.ts";

import {
    WEAPON_GENERATION_VERSION,
} from "../../src/weapons/weapon-modifier-generation.ts";


const WEAPON_IDS = [
    "stick",
    "drumstick",
    "crowbar",
    "bat",
    "katana",
    "swordfish",
];


const RARITY_COUNTS = {
    normal: [0, 0],

    special: [1, 2],

    rare: [3, 4],

    legendary: [5, 6],
};


const ALLOWED_MELEE_MODIFIERS = new Set([
    "height",

    "speed",

    "stamina",

    "stunChance",

    "stunDuration",

    "slowChance",

    "slowDuration",
]);


function forEachGeneratedWeapon(callback) {
    for (const weaponId of WEAPON_IDS) {
        for (let seed = 0; seed < 1000; seed++) {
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

            callback(
                weapon,
                statistics,
            );
        }
    }
}


test("all finalized melee weapons use generation version nine", () => {
    assert.equal(
        WEAPON_GENERATION_VERSION,
        10,
    );

    forEachGeneratedWeapon(weapon => {
        assert.equal(
            weapon.generationVersion,
            10,
        );
    });
});


test("all finalized melee weapons respect rarity modifier counts", () => {
    forEachGeneratedWeapon(weapon => {
        const [
            minimum,
            maximum,
        ] = RARITY_COUNTS[weapon.rarity];

        assert.ok(
            isWeaponModifierCountValid(
                weapon.rarity,

                weapon.modifiers.length,

                weapon.weaponId,
            ),

            `Invalid modifier count for ${weapon.weaponId} ${weapon.rarity}`,
        );
    });
});


test("all finalized melee modifiers are unique and eligible", () => {
    forEachGeneratedWeapon(weapon => {
        const ids = weapon.modifiers.map(
            modifier => modifier.modifierId,
        );

        assert.equal(
            new Set(ids).size,
            ids.length,
        );

        for (const id of ids) {
            assert.ok(
                ALLOWED_MELEE_MODIFIERS.has(id),

                `Unexpected melee modifier: ${id}`,
            );
        }

        validateWeaponModifierDependencies(
            weapon.modifiers,
        );
    });
});


test("all finalized melee statistics remain within global limits", () => {
    forEachGeneratedWeapon(
        (weapon, statistics) => {
            assert.ok(
                Number.isFinite(
                    statistics.effectiveLength,
                ),

                "Invalid effective melee length",
            );

            assert.ok(
                statistics.effectiveLength > 0,
            );

            assert.ok(
                statistics.heightBonus >= 0 &&
                statistics.heightBonus <= 30,
            );

            assert.ok(
                statistics.speedBonus >= 0 &&
                statistics.speedBonus <= 30,
            );

            assert.ok(
                statistics.staminaBonus >= 0 &&
                statistics.staminaBonus <= 30,
            );

            assert.ok(
                statistics.stunChancePercent >= 0 &&
                statistics.stunChancePercent <= 30,
            );

            assert.ok(
                statistics.slowChancePercent >= 0 &&
                statistics.slowChancePercent <= 30,
            );

            assert.ok(
                statistics.stunDurationSeconds >= 0 &&
                statistics.stunDurationSeconds <= 1.5,
            );

            assert.ok(
                statistics.slowDurationSeconds >= 0 &&
                statistics.slowDurationSeconds <= 3,
            );
        },
    );
});


test("all Normal melee weapons preserve zero bonus statistics", () => {
    let normalCount = 0;

    forEachGeneratedWeapon(
        (weapon, statistics) => {
            if (weapon.rarity !== "normal") {
                return;
            }

            normalCount++;

            assert.equal(
                weapon.modifiers.length,
                0,
            );

            for (const value of [
                statistics.heightBonus,

                statistics.speedBonus,

                statistics.staminaBonus,

                statistics.stunChancePercent,

                statistics.stunDurationSeconds,

                statistics.slowChancePercent,

                statistics.slowDurationSeconds,
            ]) {
                assert.equal(value, 0);
            }
        },
    );

    assert.ok(normalCount > 0);
});


test("all finalized melee effect durations require positive chances", () => {
    forEachGeneratedWeapon(
        (weapon, statistics) => {
            if (statistics.stunChancePercent === 0) {
                assert.equal(
                    statistics.stunDurationSeconds,
                    0,
                );
            } else {
                assert.ok(
                    statistics.stunDurationSeconds > 0,
                );
            }

            if (statistics.slowChancePercent === 0) {
                assert.equal(
                    statistics.slowDurationSeconds,
                    0,
                );
            } else {
                assert.ok(
                    statistics.slowDurationSeconds > 0,
                );
            }
        },
    );
});


test("finalized melee instances preserve statistics through serialization", () => {
    forEachGeneratedWeapon(
        (weapon, statistics) => {
            const restored =
                JSON.parse(
                    JSON.stringify(weapon),
                );

            assert.deepEqual(
                restored,
                weapon,
            );

            assert.deepEqual(
                calculateEffectiveWeaponStatistics(
                    restored,
                ),

                statistics,
            );
        },
    );
});
