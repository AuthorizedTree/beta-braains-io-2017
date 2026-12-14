
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    WEAPON_GENERATION_VERSION,
    WEAPON_MODIFIER_COUNTS,
    MAX_WEAPON_GENERATION_SEED,
    getWeaponModifierCount,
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

test("defines modifier counts for every weapon rarity", () => {
    assert.deepEqual(
        WEAPON_MODIFIER_COUNTS,
        {
            normal: 0,
            special: 1,
            rare: 3,
            legendary: 5,
        },
    );

    assert.ok(
        Object.isFrozen(
            WEAPON_MODIFIER_COUNTS,
        ),
    );

    for (const rarity of WEAPON_RARITY_IDS) {
        assert.equal(
            getWeaponModifierCount(rarity),
            WEAPON_MODIFIER_COUNTS[rarity],
        );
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
        1,
    );

    const result = generateWeaponRoll(
        "katana",
        12345,
    );

    assert.deepEqual(result, {
        generationVersion: 1,
        weaponId: "katana",
        rarity: "legendary",
        seed: 12345,
        modifiers: [
            {
                modifierId: "stamina",
                scaledValue: 17,
            },
            {
                modifierId: "height",
                scaledValue: 24,
            },
            {
                modifierId: "slowChance",
                scaledValue: 9,
            },
            {
                modifierId: "speed",
                scaledValue: 139,
            },
            {
                modifierId: "stunChance",
                scaledValue: 8,
            },
        ],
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
                    modifiers.length,
                    getWeaponModifierCount(rarity),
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
