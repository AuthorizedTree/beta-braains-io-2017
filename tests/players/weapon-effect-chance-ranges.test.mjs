import { test } from "node:test";
import assert from "node:assert/strict";

import {
    getWeaponModifierRange,
    decodeWeaponModifierValue,
    isWeaponModifierValueInRange,
} from "../../src/weapons/weapon-modifier-ranges.ts";

import {
    generateWeaponModifiers,
    isWeaponModifierCountValid,
} from "../../src/weapons/weapon-modifier-generation.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    MELEE_WEAPON_IDS,
} from "../../src/weapons/melee-definitions.ts";

import {
    RANGED_WEAPON_IDS,
} from "../../src/weapons/ranged-definitions.ts";


const EXPECTED_RANGES = {
    stunChance: {
        special: [3, 9],

        rare: [6, 18],

        legendary: [9, 30],
    },

    slowChance: {
        special: [3, 9],

        rare: [6, 18],

        legendary: [12, 30],
    },
};


const RARITIES = [
    "special",
    "rare",
    "legendary",
];


const WEAPON_IDS = [
    ...MELEE_WEAPON_IDS,

    ...RANGED_WEAPON_IDS,
];


const EFFECT_IDS = [
    "stunChance",

    "slowChance",
];

test("stun and slow chances use the updated rarity ranges", () => {
    for (const modifierId of EFFECT_IDS) {
        for (const rarity of RARITIES) {
            const range =
                getWeaponModifierRange(
                    modifierId,

                    rarity,
                );

            assert.ok(range);

            const [
                expectedMin,

                expectedMax,
            ] = EXPECTED_RANGES[
                modifierId
            ][rarity];

            assert.equal(
                decodeWeaponModifierValue(
                    modifierId,

                    range.min,

                    rarity,
                ),

                expectedMin,
            );

            assert.equal(
                decodeWeaponModifierValue(
                    modifierId,

                    range.max,

                    rarity,
                ),

                expectedMax,
            );
        }
    }
});

test("Legendary effect chances support thirty percent but reject higher values", () => {
    for (const modifierId of EFFECT_IDS) {
        const range =
            getWeaponModifierRange(
                modifierId,

                "legendary",
            );

        assert.ok(range);

        assert.equal(
            decodeWeaponModifierValue(
                modifierId,

                range.max,

                "legendary",
            ),

            30,
        );

        assert.equal(
            isWeaponModifierValueInRange(
                modifierId,

                "legendary",

                range.max,
            ),

            true,
        );

        assert.equal(
            isWeaponModifierValueInRange(
                modifierId,

                "legendary",

                range.max + 1,
            ),

            false,
        );
    }
});

test("every modified rarity can generate weapons with neither either or both status effects", () => {
    const results = [];

    for (const weaponId of WEAPON_IDS) {
        for (const rarity of RARITIES) {
            const outcomes = {
                neither: 0,

                stunOnly: 0,

                slowOnly: 0,

                both: 0,
            };

            for (
                let seed = 0;

                seed < 10000;

                seed++
            ) {
                const modifiers =
                    generateWeaponModifiers(
                        weaponId,

                        rarity,

                        seed,
                    );

                const hasStun =
                    modifiers.some(
                        modifier =>
                            modifier.modifierId ===
                                "stunChance",
                    );

                const hasSlow =
                    modifiers.some(
                        modifier =>
                            modifier.modifierId ===
                                "slowChance",
                    );

                if (hasStun && hasSlow) {
                    outcomes.both++;
                } else if (hasStun) {
                    outcomes.stunOnly++;
                } else if (hasSlow) {
                    outcomes.slowOnly++;
                } else {
                    outcomes.neither++;
                }
            }

            for (
                const [outcome, count] of
                    Object.entries(outcomes)
            ) {
                assert.ok(
                    count > 0,

                    `${weaponId} ${rarity} cannot generate ${outcome}`,
                );
            }

            results.push({
                weaponId,

                rarity,

                ...outcomes,
            });
        }
    }

    console.table(results);
});

test("optional status effects preserve weapon-specific modifier count rules", () => {
    for (const weaponId of WEAPON_IDS) {
        for (const rarity of RARITIES) {
            for (
                let seed = 0;

                seed < 500;

                seed++
            ) {
                const modifiers =
                    generateWeaponModifiers(
                        weaponId,

                        rarity,

                        seed,
                    );

                assert.equal(
                    isWeaponModifierCountValid(
                        rarity,

                        modifiers.length,

                        weaponId,
                    ),

                    true,
                );

                const uniqueIds =
                    new Set(
                        modifiers.map(
                            modifier =>
                                modifier.modifierId,
                        ),
                    );

                assert.equal(
                    uniqueIds.size,

                    modifiers.length,
                );
            }
        }
    }
});

test("unrolled effects have zero effective chance and duration", () => {
    for (
        const weaponId of [
            "katana",

            "uzi",
        ]
    ) {
        for (
            let seed = 0;

            seed < 2000;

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

            const hasStun =
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                            "stunChance",
                );

            const hasSlow =
                weapon.modifiers.some(
                    modifier =>
                        modifier.modifierId ===
                            "slowChance",
                );

            if (!hasStun) {
                assert.equal(
                    statistics.stunChancePercent,

                    0,
                );

                assert.equal(
                    statistics.stunDurationSeconds,

                    0,
                );

                assert.equal(
                    weapon.modifiers.some(
                        modifier =>
                            modifier.modifierId ===
                                "stunDuration",
                    ),

                    false,
                );
            }

            if (!hasSlow) {
                assert.equal(
                    statistics.slowChancePercent,

                    0,
                );

                assert.equal(
                    statistics.slowDurationSeconds,

                    0,
                );

                assert.equal(
                    weapon.modifiers.some(
                        modifier =>
                            modifier.modifierId ===
                                "slowDuration",
                    ),

                    false,
                );
            }
        }
    }
});

test("generated weapon effect chances never exceed thirty percent", () => {
    for (
        const weaponId of [
            "katana",

            "uzi",
        ]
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

            assert.ok(
                statistics.stunChancePercent >= 0 &&

                statistics.stunChancePercent <= 30,
            );

            assert.ok(
                statistics.slowChancePercent >= 0 &&

                statistics.slowChancePercent <= 30,
            );
        }
    }
});