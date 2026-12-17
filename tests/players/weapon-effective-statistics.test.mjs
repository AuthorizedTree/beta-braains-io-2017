import {
    calculateIndividualRecoilSpeed,
} from "../../src/weapons/individual-recoil-statistics.ts";

import { test } from "node:test";
import assert from "node:assert/strict";

import {
    applyWeaponStatAdjustment,
    calculateAdjustedReloadSeconds,
    calculateAdjustedFireIntervalMs,
    roundWeaponAmmoCapacity,
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    getNormalWeaponStatistics,
} from "../../src/weapons/weapon-base-statistics.ts";

import {
    WEAPON_MODIFIER_ELIGIBILITY,
} from "../../src/weapons/weapon-modifier-eligibility.ts";

import {
    decodeWeaponModifierValue,
    getWeaponModifierRange,
} from "../../src/weapons/weapon-modifier-ranges.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

const weaponIds = Object.keys(
    WEAPON_MODIFIER_ELIGIBILITY,
);

function assertApproximatelyEqual(
    actual,
    expected,
    tolerance = 1e-9,
) {
    assert.ok(
        Number.isFinite(actual) &&
        Math.abs(actual - expected) <= tolerance,
        `Expected ${expected}, received ${actual}`,
    );
}

function readModifier(
    instance,
    modifierId,
) {
    const modifier = instance.modifiers.find(
        entry =>
            entry.modifierId === modifierId,
    );

    if (modifier === undefined) {
        return 0;
    }

    return decodeWeaponModifierValue(
        modifierId,
        modifier.scaledValue,
        instance.rarity,
    );
}

function expectedAdjustment(
    baseValue,
    instance,
    modifierId,
) {
    const modifier = instance.modifiers.find(
        entry =>
            entry.modifierId === modifierId,
    );

    if (modifier === undefined) {
        return baseValue;
    }

    const range = getWeaponModifierRange(
        modifierId,
        instance.rarity,
    );

    assert.ok(
        range,
        "Expected a rarity-specific modifier range",
    );

    const value = readModifier(
        instance,
        modifierId,
    );

    if (range.unit === "percent") {
        return baseValue * (1 + value / 100);
    }

    if (range.unit === "flat") {
        return baseValue + value;
    }

    throw new Error(
        `Unexpected adjustment unit: ${range.unit}`,
    );
}


test("positive percentage modifiers increase statistics", () => {
    assertApproximatelyEqual(
        applyWeaponStatAdjustment(
            100,
            25,
            "percent",
        ),
        125,
    );
});

test("negative percentage modifiers reduce statistics", () => {
    assertApproximatelyEqual(
        applyWeaponStatAdjustment(
            100,
            -36,
            "percent",
        ),
        64,
    );
});

test("flat modifiers support positive and negative adjustments", () => {
    assert.equal(
        applyWeaponStatAdjustment(
            500,
            495,
            "flat",
        ),
        995,
    );

    assert.equal(
        applyWeaponStatAdjustment(
            2500,
            -149,
            "flat",
        ),
        2351,
    );
});

test("zero adjustments preserve base statistics", () => {
    for (const unit of [
        "percent",
        "flat",
    ]) {
        assert.equal(
            applyWeaponStatAdjustment(
                123,
                0,
                unit,
            ),
            123,
        );
    }
});

test("invalid numerical adjustments are rejected", () => {
    for (const value of [
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () => applyWeaponStatAdjustment(
                100,
                value,
                "percent",
            ),
            /finite/,
        );

        assert.throws(
            () => applyWeaponStatAdjustment(
                value,
                10,
                "flat",
            ),
            /finite/,
        );
    }

    assert.throws(
        () => applyWeaponStatAdjustment(
            100,
            10,
            "unknown",
        ),
        /Unsupported adjustment unit/,
    );
});

test("percentage reload adjustments operate on duration", () => {
    assertApproximatelyEqual(
        calculateAdjustedReloadSeconds(
            2.8,
            -7,
            "percent",
        ),
        2.604,
    );
});

test("flat reload adjustments use milliseconds", () => {
    assertApproximatelyEqual(
        calculateAdjustedReloadSeconds(
            2.5,
            -149,
            "flat",
        ),
        2.351,
    );
});

test("positive fire rate modifiers reduce firing intervals", () => {
    assertApproximatelyEqual(
        calculateAdjustedFireIntervalMs(
            100,
            20,
            "percent",
        ),
        1000 / 12,
    );
});

test("negative fire rate modifiers increase firing intervals", () => {
    assertApproximatelyEqual(
        calculateAdjustedFireIntervalMs(
            100,
            -20,
            "percent",
        ),
        125,
    );
});

test("flat fire rate modifiers adjust rounds per second", () => {
    assertApproximatelyEqual(
        calculateAdjustedFireIntervalMs(
            100,
            2,
            "flat",
        ),
        1000 / 12,
    );
});

test("invalid reload and firing durations are rejected", () => {
    assert.throws(
        () => calculateAdjustedReloadSeconds(
            2.5,
            -2500,
            "flat",
        ),
        /positive/,
    );

    assert.throws(
        () => calculateAdjustedFireIntervalMs(
            100,
            -100,
            "percent",
        ),
        /positive/,
    );

    assert.throws(
        () => calculateAdjustedFireIntervalMs(
            0,
            20,
            "percent",
        ),
        /positive/,
    );
});

test("ammunition capacities use integer rounding", () => {
    assert.equal(
        roundWeaponAmmoCapacity(32.1),
        32,
    );

    assert.equal(
        roundWeaponAmmoCapacity(57.6),
        58,
    );

    assert.equal(
        roundWeaponAmmoCapacity(0.4, 1),
        1,
    );

    assert.equal(
        roundWeaponAmmoCapacity(0.4),
        0,
    );
});

test("invalid ammunition capacities are rejected", () => {
    for (const value of [
        -1,
        NaN,
        Infinity,
    ]) {
        assert.throws(
            () => roundWeaponAmmoCapacity(
                value,
            ),
            /nonnegative/,
        );
    }
});

test("historical Rare Uzi flat adjustments are reproducible", () => {
    const magazine =
        roundWeaponAmmoCapacity(
            applyWeaponStatAdjustment(
                32,
                3,
                "flat",
            ),
        );

    const range =
        applyWeaponStatAdjustment(
            500,
            495,
            "flat",
        );

    const reload =
        calculateAdjustedReloadSeconds(
            2.5,
            -149,
            "flat",
        );

    assert.equal(magazine, 35);
    assert.equal(range, 995);
    assert.equal(reload.toFixed(2), "2.35");
});

test("historical Legendary percentage adjustments are reproducible", () => {
    const magazine =
        roundWeaponAmmoCapacity(
            applyWeaponStatAdjustment(
                30,
                7,
                "percent",
            ),
        );

    const ammunition =
        roundWeaponAmmoCapacity(
            applyWeaponStatAdjustment(
                90,
                -36,
                "percent",
            ),
        );

    const reload =
        calculateAdjustedReloadSeconds(
            2.8,
            -7,
            "percent",
        );

    assert.equal(magazine, 32);
    assert.equal(ammunition, 58);
    assert.equal(reload.toFixed(2), "2.60");
});

test("Normal weapon instances preserve every base statistic", () => {
    for (const weaponId of weaponIds) {
        const instance =
            createWeaponInstance(
                101,
                weaponId,
                0,
            );

        assert.equal(
            instance.rarity,
            "normal",
        );

        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        const effective =
            calculateEffectiveWeaponStatistics(
                instance,
            );

        for (const key of Object.keys(base)) {
            assert.equal(
                effective[key],
                base[key],
                `${weaponId}: ${key} changed`,
            );
        }

        assert.equal(
            effective.speedBonus,
            0,
        );

        assert.equal(
            effective.staminaBonus,
            0,
        );

        assert.equal(
            effective.stunChancePercent,
            0,
        );

        assert.equal(
            effective.slowChancePercent,
            0,
        );
    }
});

test("effective statistics preserve individual weapon identity", () => {
    const instance =
        createWeaponInstance(
            451,
            "uzi",
            41,
        );

    const effective =
        calculateEffectiveWeaponStatistics(
            instance,
        );

    assert.equal(
        effective.instanceId,
        instance.instanceId,
    );

    assert.equal(
        effective.weaponId,
        instance.weaponId,
    );

    assert.equal(
        effective.rarity,
        instance.rarity,
    );
});

test("effective melee length follows the height modifier", () => {
    let modifiedWeapons = 0;

    for (const weaponId of weaponIds) {
        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        if (base.category !== "melee") {
            continue;
        }

        for (let seed = 0; seed < 128; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const effective =
                calculateEffectiveWeaponStatistics(
                    instance,
                );

            const heightBonus =
                readModifier(
                    instance,
                    "height",
                );

            if (heightBonus !== 0) {
                modifiedWeapons++;
            }

            assertApproximatelyEqual(
                effective.effectiveLength,
                base.length *
                    (1 + heightBonus / 100),
            );

            assert.equal(
                effective.heightBonus,
                heightBonus,
            );

            assert.equal(
                effective.length,
                base.length,
            );

            assert.equal(
                effective.width,
                base.width,
            );

            assert.equal(
                effective.pushingSpeed,
                base.pushingSpeed,
            );
        }
    }

    assert.ok(
        modifiedWeapons > 0,
        "Expected at least one height-modified weapon",
    );
});

test("ranged ammunition modifiers calculate integer capacities", () => {
    for (const weaponId of weaponIds) {
        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        if (base.category !== "ranged") {
            continue;
        }

        for (let seed = 0; seed < 128; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const effective =
                calculateEffectiveWeaponStatistics(
                    instance,
                );

            const expectedMagazine =
                Math.max(
                    1,
                    Math.round(
                        expectedAdjustment(
                            base.magazineCapacity,
                            instance,
                            "magazine",
                        ),
                    ),
                );

            const expectedReserve =
                Math.max(
                    0,
                    Math.round(
                        expectedAdjustment(
                            base.startingReserveAmmo,
                            instance,
                            "ammoTotal",
                        ),
                    ),
                );

            assert.equal(
                effective.magazineCapacity,
                expectedMagazine,
            );

            assert.equal(
                effective.startingReserveAmmo,
                expectedReserve,
            );

            assert.ok(
                Number.isSafeInteger(
                    effective.magazineCapacity,
                ),
            );

            assert.ok(
                Number.isSafeInteger(
                    effective.startingReserveAmmo,
                ),
            );
        }
    }
});

test("ranged reload and fire rate modifiers affect timing correctly", () => {
    for (const weaponId of weaponIds) {
        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        if (base.category !== "ranged") {
            continue;
        }

        for (let seed = 0; seed < 128; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const effective =
                calculateEffectiveWeaponStatistics(
                    instance,
                );

            const reloadModifier =
                readModifier(
                    instance,
                    "reload",
                );

            const reloadUnit =
                getWeaponModifierRange(
                    "reload",
                    instance.rarity,
                )?.unit ?? "percent";

            const expectedReload =
                reloadUnit === "percent"
                    ? base.reloadSeconds *
                        (1 + reloadModifier / 100)
                    : base.reloadSeconds +
                        reloadModifier / 1000;

            assertApproximatelyEqual(
                effective.reloadSeconds,
                expectedReload,
            );

            const baseRate =
                1000 / base.fireIntervalMs;

            const expectedRate =
                expectedAdjustment(
                    baseRate,
                    instance,
                    "fireRate",
                );

            assertApproximatelyEqual(
                effective.fireIntervalMs,
                1000 / expectedRate,
            );

            assertApproximatelyEqual(
                effective.fireRateRoundsPerSecond,
                expectedRate,
            );
        }
    }
});

test("range knockback and recoil adjustments are applied correctly", () => {
    for (const weaponId of weaponIds) {
        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        if (base.category !== "ranged") {
            continue;
        }

        for (let seed = 0; seed < 128; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const effective =
                calculateEffectiveWeaponStatistics(
                    instance,
                );

            for (const [field, modifierId] of [
                ["range", "range"],
                ["knockbackSpeed", "bulletForce"],
            ]) {
                assertApproximatelyEqual(
                    effective[field],

                    expectedAdjustment(
                        base[field],

                        instance,

                        modifierId,
                    ),
                );
            }

            // Recoil uses its dedicated individual
            // statistic calculation.
            const recoilModifier =
                instance.modifiers.find(
                    modifier =>
                        modifier.modifierId ===
                        "recoil",
                );

            const recoilBonusPercent =
                recoilModifier
                    ? decodeWeaponModifierValue(
                        "recoil",

                        recoilModifier.scaledValue,

                        instance.rarity,
                    )
                    : 0;

            const expectedRecoil =
                calculateIndividualRecoilSpeed(
                    base.recoilSpeed,

                    recoilBonusPercent,
                );

            assertApproximatelyEqual(
                effective.recoilSpeed,

                expectedRecoil,
            );


            assert.equal(
                effective.debrisImpulse,
                base.debrisImpulse,
            );

            assert.equal(
                effective.accuracySpreadDegrees,
                base.accuracySpreadDegrees,
            );
        }
    }
});

test("speed and stamina bonuses match decoded modifier values", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 128; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const effective =
                calculateEffectiveWeaponStatistics(
                    instance,
                );

            assert.equal(
                effective.speedBonus,
                readModifier(
                    instance,
                    "speed",
                ),
            );

            assert.equal(
                effective.staminaBonus,
                readModifier(
                    instance,
                    "stamina",
                ),
            );
        }
    }
});

test("effect chance modifiers remain valid percentages", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 128; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const effective =
                calculateEffectiveWeaponStatistics(
                    instance,
                );

            assert.equal(
                effective.stunChancePercent,
                readModifier(
                    instance,
                    "stunChance",
                ),
            );

            assert.equal(
                effective.slowChancePercent,
                readModifier(
                    instance,
                    "slowChance",
                ),
            );

            for (const chance of [
                effective.stunChancePercent,
                effective.slowChancePercent,
            ]) {
                assert.ok(chance >= 0);
                assert.ok(chance <= 100);
            }
        }
    }
});

test("effective statistics are deterministic", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 64; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const first =
                calculateEffectiveWeaponStatistics(
                    instance,
                );

            const second =
                calculateEffectiveWeaponStatistics(
                    instance,
                );

            assert.deepEqual(first, second);

            assert.notStrictEqual(
                first,
                second,
            );
        }
    }
});

test("effective statistics are immutable", () => {
    const instance =
        createWeaponInstance(
            101,
            "uzi",
            41,
        );

    const effective =
        calculateEffectiveWeaponStatistics(
            instance,
        );

    assert.ok(Object.isFrozen(effective));

    assert.throws(() => {
        effective.range = 999999;
    }, TypeError);
});

test("calculation does not mutate instances or base statistics", () => {
    for (const weaponId of weaponIds) {
        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        const baseSnapshot =
            JSON.stringify(base);

        for (let seed = 0; seed < 64; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const instanceSnapshot =
                JSON.stringify(instance);

            calculateEffectiveWeaponStatistics(
                instance,
            );

            assert.equal(
                JSON.stringify(instance),
                instanceSnapshot,
            );
        }

        assert.equal(
            JSON.stringify(base),
            baseSnapshot,
        );
    }
});

test("unsupported weapon generation versions are rejected", () => {
    const instance =
        createWeaponInstance(
            101,
            "uzi",
            41,
        );

    const invalid = {
        ...instance,
        generationVersion: 999,
    };

    assert.throws(
        () =>
            calculateEffectiveWeaponStatistics(
                invalid,
            ),
        /Unsupported weapon generation version/,
    );
});

test("duplicate weapon modifiers are rejected", () => {
    const instance =
        createWeaponInstance(
            101,
            "uzi",
            41,
        );

    assert.ok(
        instance.modifiers.length >= 2,
    );

    const modifiers = [
        ...instance.modifiers,
    ];

    modifiers[1] = modifiers[0];

    const invalid = {
        ...instance,
        modifiers,
    };

    assert.throws(
        () =>
            calculateEffectiveWeaponStatistics(
                invalid,
            ),
        /Duplicate weapon modifier/,
    );
});

test("out of range modifier values are rejected", () => {
    const instance =
        createWeaponInstance(
            101,
            "uzi",
            41,
        );

    const modifiers = [
        ...instance.modifiers,
    ];

    modifiers[0] = {
        ...modifiers[0],
        scaledValue: 999999,
    };

    const invalid = {
        ...instance,
        modifiers,
    };

    assert.throws(
        () =>
            calculateEffectiveWeaponStatistics(
                invalid,
            ),
        /out of range/,
    );
});

test("invalid individual weapon identifiers are rejected", () => {
    const instance =
        createWeaponInstance(
            101,
            "uzi",
            41,
        );

    const invalid = {
        ...instance,
        instanceId: 0,
    };

    assert.throws(
        () =>
            calculateEffectiveWeaponStatistics(
                invalid,
            ),
        /Invalid weapon instance identifier/,
    );
});

test("invalid weapon modifier counts are rejected", () => {
    const instance =
        createWeaponInstance(
            101,
            "uzi",
            0,
        );

    const invalid = {
        ...instance,
        modifiers: [
            {
                modifierId: "magazine",
                scaledValue: 10,
            },
        ],
    };

    assert.throws(
        () =>
            calculateEffectiveWeaponStatistics(
                invalid,
            ),
        /Invalid weapon modifier count/,
    );
});


test("Rare Uzi instances apply historical flat modifiers correctly", () => {
    const original = createWeaponInstance(
        101,
        "uzi",
        41,
    );

    // Construct a controlled calculation fixture.
    // This is not a claim that seed 41 generates
    // these exact historical modifier values.
    const instance = {
        ...original,

        rarity: "rare",

        modifiers: Object.freeze([
            Object.freeze({
                modifierId: "reload",
                scaledValue: -149,
            }),

            Object.freeze({
                modifierId: "range",
                scaledValue: 495,
            }),

            Object.freeze({
                modifierId: "magazine",
                scaledValue: 3,
            }),
        ]),
    };

    const base =
        getNormalWeaponStatistics("uzi");

    const effective =
        calculateEffectiveWeaponStatistics(
            instance,
        );

    assert.equal(
        effective.magazineCapacity,
        base.magazineCapacity + 3,
    );

    assertApproximatelyEqual(
        effective.range,
        base.range + 495,
    );

    assertApproximatelyEqual(
        effective.reloadSeconds,
        base.reloadSeconds - 0.149,
    );

    assert.equal(
        effective.startingReserveAmmo,
        base.startingReserveAmmo,
    );
});


test("Legendary negative ammunition modifiers reduce effective reserve ammo", () => {
    let selectedInstance;

    // Locate a genuinely generated Legendary
    // weapon with a negative ammunition modifier.
    for (let seed = 0; seed < 10000; seed++) {
        const instance =
            createWeaponInstance(
                seed + 1,
                "uzi",
                seed,
            );

        if (instance.rarity !== "legendary") {
            continue;
        }

        const modifier =
            instance.modifiers.find(
                entry =>
                    entry.modifierId === "ammoTotal" &&
                    entry.scaledValue < 0,
            );

        if (modifier !== undefined) {
            selectedInstance = instance;
            break;
        }
    }

    assert.ok(
        selectedInstance,
        "Expected a Legendary Uzi with negative ammo",
    );

    const base =
        getNormalWeaponStatistics("uzi");

    const effective =
        calculateEffectiveWeaponStatistics(
            selectedInstance,
        );

    const modifierValue = readModifier(
        selectedInstance,
        "ammoTotal",
    );

    assert.ok(modifierValue < 0);

    assert.equal(
        effective.startingReserveAmmo,
        Math.round(
            base.startingReserveAmmo *
            (1 + modifierValue / 100),
        ),
    );

    assert.ok(
        effective.startingReserveAmmo <=
        base.startingReserveAmmo,
    );
});


test("Rare and Legendary range modifiers use different calculation units", () => {
    const rareRange = getWeaponModifierRange(
        "range",
        "rare",
    );

    const legendaryRange = getWeaponModifierRange(
        "range",
        "legendary",
    );

    assert.equal(rareRange.unit, "flat");

    assert.equal(
        legendaryRange.unit,
        "percent",
    );

    const baseRange = 500;

    const rareEffective =
        applyWeaponStatAdjustment(
            baseRange,
            495,
            rareRange.unit,
        );

    const legendaryEffective =
        applyWeaponStatAdjustment(
            baseRange,
            20,
            legendaryRange.unit,
        );

    assert.equal(rareEffective, 995);

    assertApproximatelyEqual(
        legendaryEffective,
        600,
    );
});

