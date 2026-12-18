
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    WEAPON_MODIFIER_IDS,
} from "../../src/weapons/weapon-modifier-eligibility.ts";

import {
    WEAPON_MODIFIER_RANGE_DEFINITIONS,
    getWeaponModifierRangeDefinition,
    getWeaponModifierRange,
    isWeaponModifierValueInRange,
    decodeWeaponModifierValue,
} from "../../src/weapons/weapon-modifier-ranges.ts";

const modifiedRarities = [
    "special",
    "rare",
    "legendary",
];

test("registers ranges for every known modifier", () => {
    assert.deepEqual(
        Object.keys(
            WEAPON_MODIFIER_RANGE_DEFINITIONS,
        ).sort(),
        [...WEAPON_MODIFIER_IDS].sort(),
    );
});

test("Normal weapons have no modifier ranges", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        assert.equal(
            getWeaponModifierRange(
                modifierId,
                "normal",
            ),
            null,
        );

        assert.equal(
            isWeaponModifierValueInRange(
                modifierId,
                "normal",
                0,
            ),
            false,
        );
    }
});

test("every modifier defines all modified rarities", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        const definition =
            getWeaponModifierRangeDefinition(
                modifierId,
            );

        assert.deepEqual(
            Object.keys(definition.ranges).sort(),
            [...modifiedRarities].sort(),
        );

        for (const rarity of modifiedRarities) {
            assert.strictEqual(
                getWeaponModifierRange(
                    modifierId,
                    rarity,
                ),
                definition.ranges[rarity],
            );
        }
    }
});

test("every rarity-specific range has valid bounds, scale and unit", () => {
    const validUnits = [
        "percent",
        "flat",
        "chancePercent",
    ];

    for (const modifierId of WEAPON_MODIFIER_IDS) {
        for (const rarity of modifiedRarities) {
            const range = getWeaponModifierRange(
                modifierId,
                rarity,
            );

            assert.ok(
                Number.isSafeInteger(range.min),
            );

            assert.ok(
                Number.isSafeInteger(range.max),
            );

            assert.ok(range.min <= range.max);

            assert.ok(
                Number.isSafeInteger(range.scale),
            );

            assert.ok(range.scale > 0);

            assert.ok(
                validUnits.includes(range.unit),
            );
        }
    }
});

test("modifier range boundaries are inclusive", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        for (const rarity of modifiedRarities) {
            const range = getWeaponModifierRange(
                modifierId,
                rarity,
            );

            for (const boundary of [
                range.min,
                range.max,
            ]) {
                assert.equal(
                    isWeaponModifierValueInRange(
                        modifierId,
                        rarity,
                        boundary,
                    ),
                    true,
                );
            }

            for (const invalidValue of [
                range.min - 1,
                range.max + 1,
            ]) {
                assert.equal(
                    isWeaponModifierValueInRange(
                        modifierId,
                        rarity,
                        invalidValue,
                    ),
                    false,
                );
            }
        }
    }
});

test("invalid stored modifier values are rejected", () => {
    for (const value of [
        NaN,
        Infinity,
        -Infinity,
        1.5,
        Number.MAX_SAFE_INTEGER + 1,
    ]) {
        assert.equal(
            isWeaponModifierValueInRange(
                "range",
                "rare",
                value,
            ),
            false,
        );

        assert.throws(
            () => decodeWeaponModifierValue(
                "range",
                value,
                "rare",
            ),
            /safe integer/,
        );
    }
});

test("Normal weapons cannot decode modifiers", () => {
    assert.throws(
        () => decodeWeaponModifierValue(
            "speed",
            50,
            "normal",
        ),
        /Normal weapons cannot decode modifiers/,
    );
});

test("Rare range magazine and reload use flat adjustments", () => {
    for (const modifierId of [
        "range",
        "magazine",
        "reload",
    ]) {
        const rare = getWeaponModifierRange(
            modifierId,
            "rare",
        );

        const legendary = getWeaponModifierRange(
            modifierId,
            "legendary",
        );

        assert.equal(rare.unit, "flat");

        assert.equal(
            legendary.unit,
            "percent",
        );
    }
});

test("historical Rare Uzi modifier values are supported", () => {
    const historicalModifiers = [
        ["reload", -149],
        ["range", 495],
        ["magazine", 3],
    ];

    for (
        const [modifierId, scaledValue]
        of historicalModifiers
    ) {
        assert.equal(
            isWeaponModifierValueInRange(
                modifierId,
                "rare",
                scaledValue,
            ),
            true,
        );

        assert.equal(
            decodeWeaponModifierValue(
                modifierId,
                scaledValue,
                "rare",
            ),
            scaledValue,
        );
    }
});

test("historical Legendary six-modifier values are preserved under the updated generation policy", () => {
    const historicalModifiers = [
        ["bulletForce", 7],
        ["reload", -7],
        ["magazine", 7],
        ["ammoTotal", -36],
        ["stunChance", 3],
        ["stamina", 23],
    ];

    for (
        const [modifierId, scaledValue]
        of historicalModifiers
    ) {
        // Historical stun chance is preserved,
        // but is below the current generation minimum.
        const expectedInRange =
            modifierId !== "stunChance";

        assert.equal(
            isWeaponModifierValueInRange(
                modifierId,

                "legendary",

                scaledValue,
            ),

            expectedInRange,

            `Unexpected historical range validation: ${modifierId} = ${scaledValue}`,
        );
    }

    assert.equal(
        getWeaponModifierRange(
            "stunChance",

            "legendary",
        ).min,

        9,
    );
});

test("historical Legendary Sniper values are preserved under the updated generation policy", () => {
    const historicalModifiers = [
        ["bulletForce", 13],
        ["reload", -14],
        ["magazine", 25],
        ["ammoTotal", 11],
        ["slowChance", 6],
    ];

    for (
        const [modifierId, scaledValue]
        of historicalModifiers
    ) {
        // Historical slow chance is preserved,
        // but is below the current generation minimum.
        const expectedInRange =
            modifierId !== "slowChance";

        assert.equal(
            isWeaponModifierValueInRange(
                modifierId,

                "legendary",

                scaledValue,
            ),

            expectedInRange,

            `Unexpected historical range validation: ${modifierId} = ${scaledValue}`,
        );
    }

    assert.equal(
        getWeaponModifierRange(
            "slowChance",

            "legendary",
        ).min,

        12,
    );
});

test("Legendary ammunition can receive negative or positive modifiers", () => {
    const range = getWeaponModifierRange(
        "ammoTotal",
        "legendary",
    );

    assert.equal(range.min, -36);
    assert.equal(range.max, 30);
    assert.equal(range.unit, "percent");

    for (const value of [-36, -1, 0, 1, 30]) {
        assert.equal(
            isWeaponModifierValueInRange(
                "ammoTotal",
                "legendary",
                value,
            ),
            true,
        );
    }
});

test(
    "speed modifiers retain decimal precision and maximum bonus",

    () => {
        const expectedRanges = {
            special: {
                min: 20,
                max: 140
            },

            rare: {
                min: 80,
                max: 240
            },

            legendary: {
                min: 120,
                max: 300
            }
        };

        for (
            const [rarity, expected] of
            Object.entries(expectedRanges)
        ) {
            const range =
                getWeaponModifierRange(
                    "speed",

                    rarity
                );

            assert.ok(range);

            assert.equal(
                range.unit,
                "flat"
            );

            assert.equal(
                range.scale,
                10
            );

            assert.equal(
                range.min,
                expected.min
            );

            assert.equal(
                range.max,
                expected.max
            );

            // Both inclusive boundaries are valid.
            assert.equal(
                isWeaponModifierValueInRange(
                    "speed",
                    rarity,
                    expected.min
                ),

                true
            );

            assert.equal(
                isWeaponModifierValueInRange(
                    "speed",
                    rarity,
                    expected.max
                ),

                true
            );

            // Values outside the range are invalid.
            assert.equal(
                isWeaponModifierValueInRange(
                    "speed",
                    rarity,
                    expected.min - 1
                ),

                false
            );

            assert.equal(
                isWeaponModifierValueInRange(
                    "speed",
                    rarity,
                    expected.max + 1
                ),

                false
            );

            // Preserve one decimal place of precision.
            assert.equal(
                decodeWeaponModifierValue(
                    "speed",

                    expected.min + 1,

                    rarity
                ),

                (expected.min + 1) / 10
            );
        }

        // Legendary weapons can provide a maximum
        // additive movement speed bonus of 30.
        assert.equal(
            decodeWeaponModifierValue(
                "speed",

                300,

                "legendary"
            ),

            30
        );
    }
);


test("recoil modifiers respect the updated rarity-specific percentage ranges", () => {
    const expectedRanges = {
        special: [100, 300],

        rare: [300, 600],

        legendary: [600, 1000],
    };

    for (const [rarity, bounds] of
        Object.entries(expectedRanges)
    ) {
        const range =
            getWeaponModifierRange(
                "recoil",

                rarity,
            );

        assert.ok(
            range,

            `Missing recoil range: ${rarity}`,
        );

        assert.equal(
            range.unit,

            "percent",
        );

        assert.equal(
            range.scale,

            1,
        );

        assert.equal(
            range.min,

            bounds[0],

            `Incorrect recoil minimum: ${rarity}`,
        );

        assert.equal(
            range.max,

            bounds[1],

            `Incorrect recoil maximum: ${rarity}`,
        );

        assert.ok(
            range.min > 0,
        );

        assert.ok(
            range.max <= 1000,
        );

        assert.equal(
            decodeWeaponModifierValue(
                "recoil",

                range.min,

                rarity,
            ),

            bounds[0],
        );

        assert.equal(
            decodeWeaponModifierValue(
                "recoil",

                range.max,

                rarity,
            ),

            bounds[1],
        );
    }
});


test("effect chance modifiers remain valid percentages", () => {
    for (const modifierId of [
        "stunChance",
        "slowChance",
    ]) {
        for (const rarity of modifiedRarities) {
            const range = getWeaponModifierRange(
                modifierId,
                rarity,
            );

            assert.equal(
                range.unit,
                "chancePercent",
            );

            assert.ok(
                range.min / range.scale >= 0,
            );

            assert.ok(
                range.max / range.scale <= 100,
            );
        }
    }
});

test("Rare slow chance must be positive when generated", () => {
    const range =
        getWeaponModifierRange(
            "slowChance",

            "rare",
        );

    assert.ok(range);

    assert.equal(
        range.unit,

        "chancePercent",
    );

    assert.equal(
        range.scale,

        1,
    );

    assert.equal(
        range.min,

        6,
    );

    assert.equal(
        range.max,

        18,
    );

    assert.equal(
        isWeaponModifierValueInRange(
            "slowChance",

            "rare",

            0,
        ),

        false,
    );

    assert.equal(
        isWeaponModifierValueInRange(
            "slowChance",

            "rare",

            5,
        ),

        false,
    );

    assert.equal(
        isWeaponModifierValueInRange(
            "slowChance",

            "rare",

            6,
        ),

        true,
    );

    assert.equal(
        isWeaponModifierValueInRange(
            "slowChance",

            "rare",

            18,
        ),

        true,
    );

    assert.equal(
        isWeaponModifierValueInRange(
            "slowChance",

            "rare",

            19,
        ),

        false,
    );
});

test("all rarity-specific reload adjustments reduce duration", () => {
    for (const rarity of modifiedRarities) {
        const range = getWeaponModifierRange(
            "reload",
            rarity,
        );

        assert.ok(range.min < 0);
        assert.ok(range.max < 0);

        if (range.unit === "percent") {
            assert.ok(range.min > -100);
        }
    }
});

test("modifier range configuration is deeply immutable", () => {
    assert.ok(
        Object.isFrozen(
            WEAPON_MODIFIER_RANGE_DEFINITIONS,
        ),
    );

    for (const modifierId of WEAPON_MODIFIER_IDS) {
        const definition =
            getWeaponModifierRangeDefinition(
                modifierId,
            );

        assert.ok(Object.isFrozen(definition));

        assert.ok(
            Object.isFrozen(definition.ranges),
        );

        for (const rarity of modifiedRarities) {
            const range = getWeaponModifierRange(
                modifierId,
                rarity,
            );

            assert.ok(Object.isFrozen(range));

            assert.throws(() => {
                range.min = 999999;
            }, TypeError);
        }
    }
});
