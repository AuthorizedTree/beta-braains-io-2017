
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

test("registers ranges for all twelve modifiers", () => {
    assert.equal(
        Object.keys(
            WEAPON_MODIFIER_RANGE_DEFINITIONS,
        ).length,
        12,
    );

    assert.deepEqual(
        Object.keys(
            WEAPON_MODIFIER_RANGE_DEFINITIONS,
        ).sort(),
        [...WEAPON_MODIFIER_IDS].sort(),
    );
});

test("normal weapons have no modifier ranges", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        assert.equal(
            getWeaponModifierRange(
                modifierId,
                "normal",
            ),
            null,
        );
    }
});

test("every modifier defines all three modified rarities", () => {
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
            assert.ok(
                getWeaponModifierRange(
                    modifierId,
                    rarity,
                ),
            );
        }
    }
});

test("every range contains valid inclusive integer bounds", () => {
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
        }
    }
});

test("every modifier has a positive integer scale", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        const definition =
            getWeaponModifierRangeDefinition(
                modifierId,
            );

        assert.ok(
            Number.isSafeInteger(definition.scale),
        );

        assert.ok(definition.scale > 0);
    }
});

test("every modifier has the expected measurement unit", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        const definition =
            getWeaponModifierRangeDefinition(
                modifierId,
            );

        let expectedUnit = "percent";

        if (
            modifierId === "stunChance" ||
            modifierId === "slowChance"
        ) {
            expectedUnit = "chancePercent";
        }

        if (
            modifierId === "speed" ||
            modifierId === "stamina"
        ) {
            expectedUnit = "flat";
        }

        assert.equal(
            definition.unit,
            expectedUnit,
        );
    }
});

test("range boundary values are accepted", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        for (const rarity of modifiedRarities) {
            const range = getWeaponModifierRange(
                modifierId,
                rarity,
            );

            assert.equal(
                isWeaponModifierValueInRange(
                    modifierId,
                    rarity,
                    range.min,
                ),
                true,
            );

            assert.equal(
                isWeaponModifierValueInRange(
                    modifierId,
                    rarity,
                    range.max,
                ),
                true,
            );
        }
    }
});

test("values outside modifier ranges are rejected", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        for (const rarity of modifiedRarities) {
            const range = getWeaponModifierRange(
                modifierId,
                rarity,
            );

            assert.equal(
                isWeaponModifierValueInRange(
                    modifierId,
                    rarity,
                    range.min - 1,
                ),
                false,
            );

            assert.equal(
                isWeaponModifierValueInRange(
                    modifierId,
                    rarity,
                    range.max + 1,
                ),
                false,
            );
        }
    }
});

test("normal rarity rejects every modifier value", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        for (const value of [-10, 0, 10]) {
            assert.equal(
                isWeaponModifierValueInRange(
                    modifierId,
                    "normal",
                    value,
                ),
                false,
            );
        }
    }
});

test("noninteger and nonfinite modifier values are rejected", () => {
    const invalidValues = [
        10.5,
        NaN,
        Infinity,
        -Infinity,
        Number.MAX_SAFE_INTEGER + 1,
    ];

    for (const value of invalidValues) {
        assert.equal(
            isWeaponModifierValueInRange(
                "magazine",
                "legendary",
                value,
            ),
            false,
        );
    }
});

test("speed supports one decimal place using integer storage", () => {
    const definition =
        getWeaponModifierRangeDefinition("speed");

    assert.equal(definition.scale, 10);

    assert.equal(
        decodeWeaponModifierValue("speed", 66),
        6.6,
    );

    assert.equal(
        decodeWeaponModifierValue("speed", 105),
        10.5,
    );
});

test("percentage and stamina modifiers use scale one", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        if (modifierId === "speed") {
            continue;
        }

        assert.equal(
            getWeaponModifierRangeDefinition(
                modifierId,
            ).scale,
            1,
        );
    }

    assert.equal(
        decodeWeaponModifierValue("stamina", 23),
        23,
    );

    assert.equal(
        decodeWeaponModifierValue("reload", -14),
        -14,
    );
});

test("decoding rejects invalid stored values", () => {
    for (const value of [1.5, NaN, Infinity]) {
        assert.throws(
            () => decodeWeaponModifierValue(
                "speed",
                value,
            ),
            /safe integer/,
        );
    }
});

test("reload and recoil ranges are negative", () => {
    for (const modifierId of ["reload", "recoil"]) {
        for (const rarity of modifiedRarities) {
            const range = getWeaponModifierRange(
                modifierId,
                rarity,
            );

            assert.ok(range.min < 0);
            assert.ok(range.max < 0);
            assert.ok(range.min > -100);
        }
    }
});

test("chance modifiers remain valid percentages", () => {
    for (
        const modifierId of [
            "stunChance",
            "slowChance",
        ]
    ) {
        for (const rarity of modifiedRarities) {
            const range = getWeaponModifierRange(
                modifierId,
                rarity,
            );

            assert.ok(range.min >= 0);
            assert.ok(range.max <= 100);
        }
    }
});

test("higher rarities support stronger modifier bounds", () => {
    for (const modifierId of WEAPON_MODIFIER_IDS) {
        const special = getWeaponModifierRange(
            modifierId,
            "special",
        );

        const rare = getWeaponModifierRange(
            modifierId,
            "rare",
        );

        const legendary = getWeaponModifierRange(
            modifierId,
            "legendary",
        );

        const isReduction =
            modifierId === "reload" ||
            modifierId === "recoil";

        if (isReduction) {
            assert.ok(special.min >= rare.min);
            assert.ok(rare.min >= legendary.min);

            assert.ok(special.max >= rare.max);
            assert.ok(rare.max >= legendary.max);
        } else {
            assert.ok(special.min <= rare.min);
            assert.ok(rare.min <= legendary.min);

            assert.ok(special.max <= rare.max);
            assert.ok(rare.max <= legendary.max);
        }
    }
});

test("all observed Legendary Sniper values are supported", () => {
    const historicalModifiers = [
        ["bulletForce", 13],
        ["reload", -14],
        ["magazine", 25],
        ["ammoTotal", 11],
        ["slowChance", 6],
    ];

    for (const [modifierId, value] of historicalModifiers) {
        assert.equal(
            isWeaponModifierValueInRange(
                modifierId,
                "legendary",
                value,
            ),
            true,
        );
    }
});

test("observed Legendary AK stamina is supported", () => {
    assert.equal(
        isWeaponModifierValueInRange(
            "stamina",
            "legendary",
            23,
        ),
        true,
    );
});

test("observed Potato Gun and Drumstick values are representable", () => {
    const observedModifiers = [
        ["speed", 105],
        ["ammoTotal", 13],
        ["speed", 66],
    ];

    for (const [modifierId, value] of observedModifiers) {
        assert.ok(
            modifiedRarities.some(
                (rarity) =>
                    isWeaponModifierValueInRange(
                        modifierId,
                        rarity,
                        value,
                    ),
            ),
        );
    }
});

test("modifier range registry is deeply immutable", () => {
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
        assert.ok(Object.isFrozen(definition.ranges));

        for (const rarity of modifiedRarities) {
            const range = definition.ranges[rarity];

            assert.ok(Object.isFrozen(range));

            assert.throws(() => {
                range.min = 999999;
            }, TypeError);
        }
    }
});
