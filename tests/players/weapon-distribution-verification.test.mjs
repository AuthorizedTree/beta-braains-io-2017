import {
    calculateIndividualRecoilSpeed,
} from "../../src/weapons/individual-recoil-statistics.ts";

import { test } from "node:test";
import assert from "node:assert/strict";

import {
    NORMAL_MELEE_WEAPON_STATISTICS,
    NORMAL_RANGED_WEAPON_STATISTICS,
    getNormalWeaponStatistics,
} from "../../src/weapons/weapon-base-statistics.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    getEligibleWeaponModifiers,
    isWeaponModifierEligible,
} from "../../src/weapons/weapon-modifier-eligibility.ts";

import {
    isWeaponModifierValueInRange,
    getWeaponModifierRange,
    decodeWeaponModifierValue,
} from "../../src/weapons/weapon-modifier-ranges.ts";

import {
    WEAPON_GENERATION_VERSION,
    generateWeaponModifiers,
    isWeaponModifierCountValid,
} from "../../src/weapons/weapon-modifier-generation.ts";

const SAMPLES_PER_WEAPON = 10000;

const RARITY_TOLERANCE = 0.02;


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


const EXPECTED_RARITIES = {
    normal: 0.50,

    special: 0.25,

    rare: 0.15,

    legendary: 0.10,
};

const RECOIL_RANGES = {
    special: [100, 300],

    rare: [300, 600],

    legendary: [600, 1000],
};

function createSampleSeed(
    weaponIndex,

    sampleIndex,
) {
    const index =
        weaponIndex *
        SAMPLES_PER_WEAPON +
        sampleIndex;

    return (
        Math.imul(
            index + 1,

            0x9e3779b1,
        ) ^ 0x85ebca6b
    ) >>> 0;
}


function assertEffectDependency(
    weapon,

    statistics,

    effect,

    context,
) {
    const chanceId =
        `${effect}Chance`;

    const durationId =
        `${effect}Duration`;


    const chanceModifier =
        weapon.modifiers.find(
            modifier =>
                modifier.modifierId === chanceId,
        );

    const durationModifier =
        weapon.modifiers.find(
            modifier =>
                modifier.modifierId === durationId,
        );


    const chance =
        statistics[
            `${effect}ChancePercent`
        ];

    const duration =
        statistics[
            `${effect}DurationSeconds`
        ];


    assert.ok(
        Number.isFinite(chance) &&

        chance >= 0 &&

        chance <= 30,

        `${context}: invalid ${effect} chance`,
    );


    if (durationModifier) {
        assert.ok(
            chanceModifier,

            `${context}: orphan ${effect} duration`,
        );

        assert.ok(
            chanceModifier.scaledValue > 0,

            `${context}: duration requires positive chance`,
        );

        const expectedDuration =
            decodeWeaponModifierValue(
                durationId,

                durationModifier.scaledValue,

                weapon.rarity,
            ) / 1000;

        assert.equal(
            duration,

            expectedDuration,

            `${context}: incorrect effective duration`,
        );
    }


    if (chance === 0) {
        assert.equal(
            duration,

            0,

            `${context}: zero chance must have zero duration`,
        );
    } else if (!durationModifier) {
        assert.equal(
            duration,

            effect === "stun"
                ? 0.5
                : 1,

            `${context}: incorrect default duration`,
        );
    }


    assert.ok(
        duration >= 0 &&

        duration <= (
            effect === "stun"
                ? 1.5
                : 3
        ),

        `${context}: duration outside supported bounds`,
    );
}


function assertWeaponInvariants(
    weapon,

    statistics,
) {
    const context =
        `${weapon.weaponId} ` +
        `${weapon.rarity} ` +
        `seed=${weapon.seed}`;


    assert.equal(
        weapon.generationVersion,

        WEAPON_GENERATION_VERSION,

        context,
    );


    assert.ok(
        isWeaponModifierCountValid(
            weapon.rarity,

            weapon.modifiers.length,

            weapon.weaponId,
        ),

        `${context}: invalid modifier count`,
    );


    const modifierIds =
        weapon.modifiers.map(
            modifier =>
                modifier.modifierId,
        );

    assert.equal(
        new Set(modifierIds).size,

        modifierIds.length,

        `${context}: duplicate modifiers`,
    );


    for (const modifier of weapon.modifiers) {
        assert.ok(
            isWeaponModifierEligible(
                weapon.weaponId,

                modifier.modifierId,
            ),

            `${context}: ineligible modifier`,
        );

        assert.ok(
            Number.isSafeInteger(
                modifier.scaledValue,
            ),

            `${context}: non-integer modifier value`,
        );

        assert.ok(
            isWeaponModifierValueInRange(
                modifier.modifierId,

                weapon.rarity,

                modifier.scaledValue,
            ),

            `${context}: modifier outside its range`,
        );
    }


    // Validate the shared individual bonuses.
    assert.ok(
        Number.isFinite(
            statistics.speedBonus,
        ),

        context,
    );

    assert.ok(
        statistics.speedBonus >= 0 &&

        statistics.speedBonus <= 15,

        `${context}: invalid speed bonus`,
    );


    assert.ok(
        Number.isSafeInteger(
            statistics.staminaBonus,
        ),

        context,
    );

    assert.ok(
        statistics.staminaBonus >= 0 &&

        statistics.staminaBonus <= 30,

        `${context}: invalid stamina bonus`,
    );


    assertEffectDependency(
        weapon,

        statistics,

        "stun",

        context,
    );

    assertEffectDependency(
        weapon,

        statistics,

        "slow",

        context,
    );


    // Normal weapons have no individual effects
    // or additional player resource bonuses.
    if (weapon.rarity === "normal") {
        assert.equal(
            weapon.modifiers.length,

            0,

            context,
        );

        for (const key of [
            "speedBonus",

            "staminaBonus",

            "stunChancePercent",

            "stunDurationSeconds",

            "slowChancePercent",

            "slowDurationSeconds",
        ]) {
            assert.equal(
                statistics[key],

                0,

                `${context}: invalid Normal ${key}`,
            );
        }
    }
}


function assertMeleeStatistics(
    weapon,

    statistics,
) {
    const base =
        getNormalWeaponStatistics(
            weapon.weaponId,
        );

    const context =
        `${weapon.weaponId} seed=${weapon.seed}`;


    assert.equal(
        statistics.category,

        "melee",

        context,
    );


    assert.ok(
        statistics.heightBonus >= 0 &&

        statistics.heightBonus <= 30,

        `${context}: invalid height bonus`,
    );


    const expectedLength =
        base.length *
        (
            1 +
            statistics.heightBonus / 100
        );


    assert.ok(
        Math.abs(
            statistics.effectiveLength -
            expectedLength,
        ) < 1e-9,

        `${context}: incorrect effective melee length`,
    );


    assert.equal(
        statistics.width,

        base.width,

        context,
    );


    assert.equal(
        statistics.pushingSpeed,

        base.pushingSpeed,

        context,
    );


    if (weapon.rarity === "normal") {
        assert.equal(
            statistics.effectiveLength,

            base.length,

            context,
        );
    }
}


function assertRangedStatistics(
    weapon,

    statistics,
) {
    const base =
        getNormalWeaponStatistics(
            weapon.weaponId,
        );

    const context =
        `${weapon.weaponId} seed=${weapon.seed}`;


    assert.equal(
        statistics.category,

        "ranged",

        context,
    );


    assert.ok(
        Number.isSafeInteger(
            statistics.magazineCapacity,
        ) &&

        statistics.magazineCapacity >= 1,

        context,
    );


    assert.ok(
        Number.isSafeInteger(
            statistics.startingReserveAmmo,
        ) &&

        statistics.startingReserveAmmo >= 0,

        context,
    );


    for (const key of [
        "reloadSeconds",

        "fireIntervalMs",

        "fireRateRoundsPerSecond",

        "range",
    ]) {
        assert.ok(
            Number.isFinite(
                statistics[key],
            ) &&

            statistics[key] > 0,

            `${context}: invalid ${key}`,
        );
    }


    assert.ok(
        Number.isFinite(
            statistics.knockbackSpeed,
        ) &&

        statistics.knockbackSpeed >= 0,

        context,
    );


    assert.ok(
        Number.isFinite(
            statistics.recoilSpeed,
        ) &&

        statistics.recoilSpeed >= 0,

        context,
    );


    assert.ok(
        Math.abs(
            statistics.fireRateRoundsPerSecond -

            1000 /
            statistics.fireIntervalMs,
        ) < 1e-9,

        `${context}: incorrect firing rate`,
    );


    // Verify the increased recoil modifier policy.
    const recoilModifier =
        weapon.modifiers.find(
            modifier =>
                modifier.modifierId === "recoil",
        );


    if (recoilModifier) {
        const percentage =
            decodeWeaponModifierValue(
                "recoil",

                recoilModifier.scaledValue,

                weapon.rarity,
            );

        const [minimum, maximum] =
            RECOIL_RANGES[weapon.rarity];


        assert.ok(
            percentage >= minimum &&

            percentage <= maximum,

            `${context}: invalid recoil percentage`,
        );


        const expectedRecoil =
            calculateIndividualRecoilSpeed(
                base.recoilSpeed,

                percentage,
            );


        assert.ok(
            Math.abs(
                statistics.recoilSpeed -
                expectedRecoil,
            ) < 1e-9,

            `${context}: incorrect recoil multiplier`,
        );
    } else {
        assert.equal(
            statistics.recoilSpeed,

            base.recoilSpeed,

            context,
        );
    }


    // Verify all Normal ranged base statistics.
    if (weapon.rarity === "normal") {
        for (const key of [
            "magazineCapacity",

            "startingReserveAmmo",

            "reloadSeconds",

            "fireIntervalMs",

            "range",

            "knockbackSpeed",

            "recoilSpeed",
        ]) {
            assert.equal(
                statistics[key],

                base[key],

                `${context}: modified Normal ${key}`,
            );
        }
    }
}


function createDistribution(
    weaponId,
) {
    const eligibleModifiers =
        getEligibleWeaponModifiers(
            weaponId,
        );

    return {
        rarityCounts: {
            normal: 0,

            special: 0,

            rare: 0,

            legendary: 0,
        },

        modifierCounts: {
            0: 0,

            1: 0,

            2: 0,

            3: 0,

            4: 0,

            5: 0,

            6: 0,
        },

        modifiers:
            Object.fromEntries(
                eligibleModifiers.map(
                    modifierId => [
                        modifierId,

                        {
                            occurrences: 0,

                            byRarity: {
                                special: 0,

                                rare: 0,

                                legendary: 0,
                            },

                            observedRanges: {},
                        },
                    ],
                ),
            ),
    };
}


function recordWeapon(
    distribution,

    weapon,
) {
    distribution.rarityCounts[
        weapon.rarity
    ]++;


    distribution.modifierCounts[
        weapon.modifiers.length
    ]++;


    for (const modifier of weapon.modifiers) {
        const entry =
            distribution.modifiers[
                modifier.modifierId
            ];

        assert.ok(entry);


        entry.occurrences++;

        entry.byRarity[
            weapon.rarity
        ]++;


        const value =
            decodeWeaponModifierValue(
                modifier.modifierId,

                modifier.scaledValue,

                weapon.rarity,
            );


        const observed =
            entry.observedRanges[
                weapon.rarity
            ];


        if (!observed) {
            entry.observedRanges[
                weapon.rarity
            ] = {
                minimum: value,

                maximum: value,
            };
        } else {
            observed.minimum =
                Math.min(
                    observed.minimum,

                    value,
                );

            observed.maximum =
                Math.max(
                    observed.maximum,

                    value,
                );
        }
    }
}

function assertRarityDistribution(
    weaponId,

    distribution,
) {
    for (
        const [rarity, expected] of
            Object.entries(EXPECTED_RARITIES)
    ) {
        const observed =
            distribution.rarityCounts[rarity] /
            SAMPLES_PER_WEAPON;


        assert.ok(
            Math.abs(
                observed - expected,
            ) <= RARITY_TOLERANCE,

            `${weaponId}: ${rarity} ` +
            `expected ${(expected * 100).toFixed(2)}%, ` +
            `observed ${(observed * 100).toFixed(2)}%`,
        );
    }
}


function printDistribution(
    weaponId,

    distribution,
) {
    console.log(
        `\n===== ${weaponId.toUpperCase()} =====`,
    );


    console.table(
        Object.entries(
            distribution.rarityCounts,
        ).map(([rarity, count]) => ({
            rarity,

            count,

            observed:
                (
                    count /
                    SAMPLES_PER_WEAPON *
                    100
                ).toFixed(2) + "%",

            expected:
                (
                    EXPECTED_RARITIES[rarity] *
                    100
                ).toFixed(2) + "%",
        })),
    );


    console.table(
        Object.entries(
            distribution.modifierCounts,
        ).map(([count, occurrences]) => ({
            modifierCount:
                Number(count),

            occurrences,
        })),
    );


    console.table(
        Object.entries(
            distribution.modifiers,
        ).map(([modifierId, entry]) => {
            function percentage(rarity) {
                const denominator =
                    distribution.rarityCounts[
                        rarity
                    ];

                return denominator > 0
                    ? (
                        entry.byRarity[rarity] /
                        denominator *
                        100
                    ).toFixed(2) + "%"

                    : "N/A";
            }

            return {
                modifierId,

                occurrences:
                    entry.occurrences,

                special:
                    percentage("special"),

                rare:
                    percentage("rare"),

                legendary:
                    percentage("legendary"),
            };
        }),
    );


    if (
        process.env.WEAPON_AUDIT_RANGES === "1"
    ) {
        const rows = [];

        for (
            const [modifierId, entry] of
                Object.entries(
                    distribution.modifiers,
                )
        ) {
            for (
                const [rarity, observed] of
                    Object.entries(
                        entry.observedRanges,
                    )
            ) {
                const range =
                    getWeaponModifierRange(
                        modifierId,

                        rarity,
                    );

                assert.ok(range);

                rows.push({
                    modifierId,

                    rarity,

                    unit:
                        range.unit,

                    observedMin:
                        observed.minimum,

                    observedMax:
                        observed.maximum,

                    allowedMin:
                        decodeWeaponModifierValue(
                            modifierId,

                            range.min,

                            rarity,
                        ),

                    allowedMax:
                        decodeWeaponModifierValue(
                            modifierId,

                            range.max,

                            rarity,
                        ),
                });
            }
        }

        console.table(rows);
    }
}


for (
    const [weaponIndex, weaponId] of
        allWeaponIds.entries()
) {
    test(
        `${weaponId}: validates 10000 generated weapon instances`,

        () => {
            const distribution =
                createDistribution(
                    weaponId,
                );


            const eligible =
                getEligibleWeaponModifiers(
                    weaponId,
                );


            assert.equal(
                eligible.length,

                meleeWeaponIds.includes(
                    weaponId,
                )
                    ? 7
                    : 13,
            );


            for (
                let sampleIndex = 0;

                sampleIndex < SAMPLES_PER_WEAPON;

                sampleIndex++
            ) {
                const seed =
                    createSampleSeed(
                        weaponIndex,

                        sampleIndex,
                    );


                const instanceId =
                    weaponIndex *
                    SAMPLES_PER_WEAPON +
                    sampleIndex +
                    1;


                const weapon =
                    createWeaponInstance(
                        instanceId,

                        weaponId,

                        seed,
                    );


                const statistics =
                    calculateEffectiveWeaponStatistics(
                        weapon,
                    );


                assertWeaponInvariants(
                    weapon,

                    statistics,
                );


                if (
                    statistics.category === "melee"
                ) {
                    assertMeleeStatistics(
                        weapon,

                        statistics,
                    );
                } else {
                    assertRangedStatistics(
                        weapon,

                        statistics,
                    );
                }


                recordWeapon(
                    distribution,

                    weapon,
                );
            }


            if (
                process.env.WEAPON_AUDIT_REPORT === "1"
            ) {
                printDistribution(
                    weaponId,

                    distribution,
                );
            }


            assertRarityDistribution(
                weaponId,

                distribution,
            );


            // Every eligible modifier should appear
            // somewhere within the large sample.
            for (const modifierId of eligible) {
                assert.ok(
                    distribution.modifiers[
                        modifierId
                    ].occurrences > 0,

                    `${weaponId}: modifier never generated: ${modifierId}`,
                );
            }


            assert.equal(
                Object.values(
                    distribution.rarityCounts,
                ).reduce(
                    (sum, count) =>
                        sum + count,

                    0,
                ),

                SAMPLES_PER_WEAPON,
            );
        },
    );
}


test("weapon distribution samples remain deterministic", () => {
    for (
        const [weaponIndex, weaponId] of
            allWeaponIds.entries()
    ) {
        for (
            let sampleIndex = 0;

            sampleIndex < 100;

            sampleIndex++
        ) {
            const seed =
                createSampleSeed(
                    weaponIndex,

                    sampleIndex,
                );


            const first =
                createWeaponInstance(
                    1,

                    weaponId,

                    seed,
                );

            const second =
                createWeaponInstance(
                    1,

                    weaponId,

                    seed,
                );


            assert.deepEqual(
                first,

                second,
            );


            assert.deepEqual(
                calculateEffectiveWeaponStatistics(
                    first,
                ),

                calculateEffectiveWeaponStatistics(
                    second,
                ),
            );


            // Explicit rarity generation must match
            // the original generated modifier roll.
            const explicitModifiers =
                generateWeaponModifiers(
                    weaponId,

                    first.rarity,

                    seed,
                );


            assert.deepEqual(
                explicitModifiers,

                first.modifiers,
            );
        }
    }
});

