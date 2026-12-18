
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    WEAPON_GENERATION_VERSION,
    WEAPON_MODIFIER_COUNT_RANGES,
    MAX_WEAPON_GENERATION_SEED,
    getWeaponModifierCountRange,
    getWeaponModifierCountRangeForWeapon,
    isWeaponModifierCountValid,
    generateWeaponModifiers,
    generateWeaponRoll,
} from "../../src/weapons/weapon-modifier-generation.ts";


import {
    WEAPON_RARITY_IDS,
} from "../../src/weapons/weapon-rarity.ts";

import {
    WEAPON_MODIFIER_ELIGIBILITY,
    getEligibleWeaponModifiers,
    isWeaponModifierEligible,
} from "../../src/weapons/weapon-modifier-eligibility.ts";

import {
    isWeaponModifierValueInRange,
} from "../../src/weapons/weapon-modifier-ranges.ts";

const weaponIds = Object.keys(
    WEAPON_MODIFIER_ELIGIBILITY,
);


test("defines modifier count ranges for every weapon rarity", () => {
    assert.deepEqual(
        WEAPON_MODIFIER_COUNT_RANGES,
        {
            normal: { min: 0, max: 0 },
            special: { min: 1, max: 2 },
            rare: { min: 3, max: 4 },
            legendary: { min: 5, max: 7 },
        },
    );

    assert.ok(
        Object.isFrozen(
            WEAPON_MODIFIER_COUNT_RANGES,
        ),
    );

    for (const rarity of WEAPON_RARITY_IDS) {
        const range =
            getWeaponModifierCountRange(rarity);

        assert.deepEqual(
            range,
            WEAPON_MODIFIER_COUNT_RANGES[rarity],
        );

        assert.ok(Object.isFrozen(range));
    }
});


test("normal weapons never receive randomized modifiers", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 32; seed++) {
            const modifiers =
                generateWeaponModifiers(
                    weaponId,
                    "normal",
                    seed,
                );

            assert.deepEqual(modifiers, []);
            assert.ok(Object.isFrozen(modifiers));
        }
    }
});

test("fixed seed produces the expected reference weapon", () => {
    assert.equal(
        WEAPON_GENERATION_VERSION,
        10,
    );

    const result = generateWeaponRoll(
        "katana",
        0,
    );

    assert.deepEqual(result, {
        generationVersion: 10,
        weaponId: "katana",
        rarity: "normal",
        seed: 0,
        modifiers: [],
    });
});



test("all weapons and rarities produce valid unique modifiers", () => {
    for (const weaponId of weaponIds) {
        for (const rarity of WEAPON_RARITY_IDS) {
            for (let seed = 0; seed < 64; seed++) {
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
                    `Invalid modifier count for ${weaponId} at ${rarity}`,
                );

                const selectedIds = modifiers.map(
                    (modifier) =>
                        modifier.modifierId,
                );

                assert.equal(
                    new Set(selectedIds).size,
                    modifiers.length,
                    `Duplicate modifier for ${weaponId}`,
                );

                for (const modifier of modifiers) {
                    assert.equal(
                        isWeaponModifierEligible(
                            weaponId,
                            modifier.modifierId,
                        ),
                        true,
                    );

                    assert.ok(
                        Number.isSafeInteger(
                            modifier.scaledValue,
                        ),
                    );

                    assert.equal(
                        isWeaponModifierValueInRange(
                            modifier.modifierId,
                            rarity,
                            modifier.scaledValue,
                        ),
                        true,
                    );
                }
            }
        }
    }
});

test("identical seeds remain deterministic across repeated calls", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 64; seed++) {
            const first = generateWeaponRoll(
                weaponId,
                seed,
            );

            // Generate unrelated weapons between calls.
            generateWeaponRoll("sniper", 987654);
            generateWeaponRoll("bat", 543210);

            const second = generateWeaponRoll(
                weaponId,
                seed,
            );

            assert.deepEqual(first, second);

            assert.notStrictEqual(
                first,
                second,
            );
        }
    }
});

test("explicit rarity generation matches complete weapon rolls", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 64; seed++) {
            const roll = generateWeaponRoll(
                weaponId,
                seed,
            );

            const explicitModifiers =
                generateWeaponModifiers(
                    weaponId,
                    roll.rarity,
                    seed,
                );

            assert.deepEqual(
                roll.modifiers,
                explicitModifiers,
            );
        }
    }
});

test("different seeds produce varied weapon configurations", () => {
    const configurations = new Set();

    for (let seed = 0; seed < 128; seed++) {
        const modifiers =
            generateWeaponModifiers(
                "sniper",
                "legendary",
                seed,
            );

        // Sort by modifier identifier so that
        // order alone cannot create uniqueness.
        const sortedModifiers = [
            ...modifiers,
        ].sort((a, b) => {
            if (a.modifierId < b.modifierId) {
                return -1;
            }

            if (a.modifierId > b.modifierId) {
                return 1;
            }

            return 0;
        });

        configurations.add(
            JSON.stringify(sortedModifiers),
        );
    }

    assert.ok(
        configurations.size > 100,
    );
});

test("minimum and maximum unsigned seeds are supported", () => {
    for (const seed of [
        0,
        MAX_WEAPON_GENERATION_SEED,
    ]) {
        const first = generateWeaponRoll(
            "katana",
            seed,
        );

        const second = generateWeaponRoll(
            "katana",
            seed,
        );

        assert.equal(first.seed, seed);

        assert.deepEqual(first, second);
    }
});

test("invalid generation seeds are rejected", () => {
    const invalidSeeds = [
        -1,
        0.5,
        NaN,
        Infinity,
        -Infinity,
        MAX_WEAPON_GENERATION_SEED + 1,
        Number.MAX_SAFE_INTEGER,
        "12345",
        null,
        undefined,
    ];

    for (const seed of invalidSeeds) {
        assert.throws(
            () => generateWeaponRoll(
                "katana",
                seed,
            ),
            /unsigned 32-bit integer/,
        );

        assert.throws(
            () => generateWeaponModifiers(
                "katana",
                "normal",
                seed,
            ),
            /unsigned 32-bit integer/,
        );
    }
});

test("unknown weapon and rarity identifiers are rejected", () => {
    for (const weaponId of [
        "unknown-weapon",
        "constructor",
        "__proto__",
    ]) {
        assert.throws(
            () => generateWeaponRoll(
                weaponId,
                12345,
            ),
            /Unknown weapon identifier/,
        );
    }

    assert.throws(
        () => generateWeaponModifiers(
            "katana",
            "mythical",
            12345,
        ),
        /Unknown weapon rarity/,
    );
});

test("generated weapon rolls are deeply immutable", () => {
    const roll = generateWeaponRoll(
        "katana",
        12345,
    );

    assert.equal(
        roll.rarity,
        "legendary",
    );

    assert.ok(Object.isFrozen(roll));
    assert.ok(Object.isFrozen(roll.modifiers));

    assert.throws(() => {
        roll.rarity = "normal";
    }, TypeError);

    assert.throws(() => {
        roll.modifiers.push({
            modifierId: "speed",
            scaledValue: 150,
        });
    }, TypeError);

    for (const modifier of roll.modifiers) {
        assert.ok(Object.isFrozen(modifier));

        assert.throws(() => {
            modifier.scaledValue = 999999;
        }, TypeError);
    }
});

test("generation does not mutate the eligibility registry", () => {
    for (const weaponId of weaponIds) {
        const eligibility =
            getEligibleWeaponModifiers(
                weaponId,
            );

        const original = [...eligibility];

        for (let seed = 0; seed < 64; seed++) {
            generateWeaponModifiers(
                weaponId,
                "legendary",
                seed,
            );
        }

        assert.deepEqual(
            eligibility,
            original,
        );

        assert.strictEqual(
            getEligibleWeaponModifiers(
                weaponId,
            ),
            eligibility,
        );

        assert.ok(
            Object.isFrozen(eligibility),
        );
    }
});

test("generated rarity distribution approximates configured probabilities", () => {
    const sampleSize = 10000;

    const observed = {
        normal: 0,
        special: 0,
        rare: 0,
        legendary: 0,
    };

    const expected = {
        normal: 0.50,
        special: 0.25,
        rare: 0.15,
        legendary: 0.10,
    };

    for (
        let seed = 0;
        seed < sampleSize;
        seed++
    ) {
        const roll = generateWeaponRoll(
            "sniper",
            seed,
        );

        observed[roll.rarity]++;
    }

    // Allow two percentage points of deviation.
    const tolerance = 0.02;

    for (const rarity of WEAPON_RARITY_IDS) {
        const actualProbability =
            observed[rarity] / sampleSize;

        const difference = Math.abs(
            actualProbability -
            expected[rarity],
        );

        assert.ok(
            difference <= tolerance,
            `${rarity}: expected ${
                expected[rarity]
            }, received ${
                actualProbability
            }`,
        );
    }
});

test("Special weapons can receive one or two modifiers", () => {
    for (const weaponId of weaponIds) {
        const observedCounts = new Set();

        for (let seed = 0; seed < 128; seed++) {
            const modifiers =
                generateWeaponModifiers(
                    weaponId,
                    "special",
                    seed,
                );

            assert.ok(
                modifiers.length === 1 ||
                modifiers.length === 2,
            );

            observedCounts.add(
                modifiers.length,
            );
        }

        assert.deepEqual(
            [...observedCounts].sort(),
            [1, 2],
        );
    }
});

test("Rare weapons can receive three or four modifiers", () => {
    for (const weaponId of weaponIds) {
        const observedCounts = new Set();

        for (let seed = 0; seed < 128; seed++) {
            const modifiers =
                generateWeaponModifiers(
                    weaponId,
                    "rare",
                    seed,
                );

            assert.ok(
                modifiers.length === 3 ||
                modifiers.length === 4,
            );

            observedCounts.add(
                modifiers.length,
            );
        }

        assert.deepEqual(
            [...observedCounts].sort(),
            [3, 4],
        );
    }
});


test("Legendary weapons respect their effective modifier count ranges", () => {
    for (const weaponId of weaponIds) {
        const range =
            getWeaponModifierCountRangeForWeapon(
                weaponId,
                "legendary",
            );

        const observedCounts = new Set();

        for (let seed = 0; seed < 128; seed++) {
            const modifiers =
                generateWeaponModifiers(
                    weaponId,
                    "legendary",
                    seed,
                );

            assert.ok(
                modifiers.length >= range.min,
                `${weaponId} generated too few modifiers`,
            );

            assert.ok(
                modifiers.length <= range.max,
                `${weaponId} generated too many modifiers`,
            );

            assert.equal(
                isWeaponModifierCountValid(
                    "legendary",
                    modifiers.length,
                    weaponId,
                ),
                true,
            );

            observedCounts.add(
                modifiers.length,
            );
        }

        const expectedCounts = [];

        for (
            let count = range.min;
            count <= range.max;
            count++
        ) {
            expectedCounts.push(count);
        }

        assert.deepEqual(
            [...observedCounts].sort(
                (a, b) => a - b,
            ),
            expectedCounts,
            `Unexpected counts for ${weaponId}`,
        );
    }
});


test("invalid modifier counts are rejected", () => {
    for (const rarity of WEAPON_RARITY_IDS) {
        const range =
            getWeaponModifierCountRange(rarity);

        for (const invalidCount of [
            range.min - 1,
            range.max + 1,
            1.5,
            NaN,
            Infinity,
        ]) {
            assert.equal(
                isWeaponModifierCountValid(
                    rarity,
                    invalidCount,
                ),
                false,
            );
        }
    }
});

test("variable modifier counts are approximately equally distributed", () => {
    const sampleSize = 10000;

    for (const rarity of ["special", "rare"]) {
        const range =
            getWeaponModifierCountRange(rarity);

        let minimumCountOccurrences = 0;

        for (
            let seed = 0;
            seed < sampleSize;
            seed++
        ) {
            const modifiers =
                generateWeaponModifiers(
                    "uzi",
                    rarity,
                    seed,
                );

            assert.ok(
                isWeaponModifierCountValid(
                    rarity,
                    modifiers.length,
                ),
            );

            if (
                modifiers.length === range.min
            ) {
                minimumCountOccurrences++;
            }
        }

        const probability =
            minimumCountOccurrences / sampleSize;

        assert.ok(
            Math.abs(probability - 0.5) <= 0.02,
            `${rarity} count distribution: ${probability}`,
        );
    }
});

test("a Rare Uzi can receive four modifiers", () => {
    const roll = generateWeaponRoll(
        "uzi",
        41,
    );

    assert.equal(
        roll.rarity,
        "rare",
    );

    assert.equal(
        roll.modifiers.length,
        4,
    );

    assert.equal(
        new Set(
            roll.modifiers.map(
                modifier => modifier.modifierId,
            ),
        ).size,
        4,
    );
});

test("Legendary count ranges respect weapon-specific modifier policies", () => {
    const meleeWeaponIds = [
        "stick",
        "drumstick",
        "crowbar",
        "bat",
        "katana",
        "swordfish",
    ];

    const rangedWeaponIds = [
        "glock",
        "shotgun",
        "ak47",
        "uzi",
        "minigun",
        "sniper",
        "potato-gun",
    ];

    for (
        const weaponId of
            meleeWeaponIds
    ) {
        assert.deepEqual(
            getWeaponModifierCountRangeForWeapon(
                weaponId,

                "legendary",
            ),

            {
                min: 3,

                max: 7,
            },
        );
    }

    for (
        const weaponId of
            rangedWeaponIds
    ) {
        assert.deepEqual(
            getWeaponModifierCountRangeForWeapon(
                weaponId,

                "legendary",
            ),

            {
                min: 5,

                max: 7,
            },
        );
    }
});

test("Legendary weapons generate all supported weapon-specific modifier counts", () => {
    const meleeWeaponIds = [
        "stick",
        "drumstick",
        "crowbar",
        "bat",
        "katana",
        "swordfish",
    ];

    const rangedWeaponIds = [
        "glock",
        "shotgun",
        "ak47",
        "uzi",
        "minigun",
        "sniper",
        "potato-gun",
    ];

    const weaponIds = [
        ...meleeWeaponIds,

        ...rangedWeaponIds,
    ];

    for (const weaponId of weaponIds) {
        const observedCounts =
            new Set();

        for (
            let seed = 0;

            seed < 1000;

            seed++
        ) {
            const modifiers =
                generateWeaponModifiers(
                    weaponId,

                    "legendary",

                    seed,
                );

            assert.ok(
                isWeaponModifierCountValid(
                    "legendary",

                    modifiers.length,

                    weaponId,
                ),
            );

            observedCounts.add(
                modifiers.length,
            );
        }

        const expectedCounts =
            meleeWeaponIds.includes(weaponId)
                ? [3, 4, 5, 6, 7]
                : [5, 6, 7];

        assert.deepEqual(
            [...observedCounts].sort(
                (a, b) => a - b,
            ),

            expectedCounts,

            `Incorrect Legendary modifier counts for ${weaponId}`,
        );
    }
});


test("Legendary generation supports favorable and unfavorable ammunition modifiers", () => {
    let positiveOccurrences = 0;
    let negativeOccurrences = 0;
    let zeroOccurrences = 0;

    for (let seed = 0; seed < 4096; seed++) {
        const modifiers =
            generateWeaponModifiers(
                "uzi",
                "legendary",
                seed,
            );

        const ammoModifier =
            modifiers.find(
                modifier =>
                    modifier.modifierId === "ammoTotal",
            );

        if (ammoModifier === undefined) {
            continue;
        }

        const value = ammoModifier.scaledValue;

        assert.ok(value >= -36);
        assert.ok(value <= 30);

        if (value > 0) {
            positiveOccurrences++;
        } else if (value < 0) {
            negativeOccurrences++;
        } else {
            zeroOccurrences++;
        }
    }

    assert.ok(
        positiveOccurrences > 0,
        "Expected positive ammunition modifiers",
    );

    assert.ok(
        negativeOccurrences > 0,
        "Expected negative ammunition modifiers",
    );

    assert.ok(
        zeroOccurrences > 0,
        "Expected zero-valued ammunition modifiers",
    );
});
