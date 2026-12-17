import {
    calculateIndividualRecoilSpeed,
} from "./individual-recoil-statistics.ts";

import {
    validateWeaponModifierDependencies,
} from "./weapon-modifier-dependencies.ts";

import {
    WEAPON_EFFECT_DURATIONS,
} from "./weapon-effect-durations.ts";

import {
    getNormalWeaponStatistics,
    type NormalMeleeWeaponStatistics,
    type NormalRangedWeaponStatistics,
} from "./weapon-base-statistics.ts";

import {
    isWeaponModifierEligible,
    type WeaponModifierId,
} from "./weapon-modifier-eligibility.ts";

import {
    getWeaponModifierRange,
    isWeaponModifierValueInRange,
    decodeWeaponModifierValue,
} from "./weapon-modifier-ranges.ts";

import {
    WEAPON_GENERATION_VERSION,
    isWeaponModifierCountValid,
} from "./weapon-modifier-generation.ts";

import {
    isWeaponInstanceId,
    type WeaponInstance,
} from "./weapon-instance.ts";

/**
 * Measurement units used for statistical adjustments.
 */
export type WeaponStatAdjustmentUnit =
    | "percent"
    | "flat";

/**
 * Shared effective statistics for all weapon categories.
 *
 * Chance values are expressed as percentages,
 * not probabilities between zero and one.
 */
export interface EffectiveWeaponCommonStatistics {
    readonly instanceId:
        WeaponInstance["instanceId"];

    readonly rarity:
        WeaponInstance["rarity"];

    readonly speedBonus: number;

    readonly staminaBonus: number;

    readonly stunChancePercent: number;

    readonly slowChancePercent: number;

    readonly stunDurationSeconds: number;

    readonly slowDurationSeconds: number;
}

/**
 * Effective melee weapon statistics.
 *
 * The original length is preserved separately from
 * the effective collision length.
 */
export type EffectiveMeleeWeaponStatistics =
    Omit<
        NormalMeleeWeaponStatistics,
        "rarity" | "heightBonus"
    > &
    EffectiveWeaponCommonStatistics & {
        readonly heightBonus: number;

        readonly effectiveLength: number;
    };

/**
 * Effective ranged weapon statistics.
 */
export type EffectiveRangedWeaponStatistics =
    Omit<
        NormalRangedWeaponStatistics,
        "rarity"
    > &
    EffectiveWeaponCommonStatistics & {
        readonly fireRateRoundsPerSecond: number;
    };

export type EffectiveWeaponStatistics =
    | EffectiveMeleeWeaponStatistics
    | EffectiveRangedWeaponStatistics;

/**
 * Applies either a percentage or flat adjustment.
 *
 * This function also supports historical numerical
 * examples independently of generated weapon rolls.
 */
export function applyWeaponStatAdjustment(
    baseValue: number,
    modifierValue: number,
    unit: WeaponStatAdjustmentUnit,
): number {
    if (
        !Number.isFinite(baseValue) ||
        !Number.isFinite(modifierValue)
    ) {
        throw new RangeError(
            "Weapon statistics must be finite",
        );
    }

    let result: number;

    switch (unit) {
        case "percent":
            result =
                baseValue *
                (1 + modifierValue / 100);
            break;

        case "flat":
            result =
                baseValue + modifierValue;
            break;

        default:
            throw new Error(
                `Unsupported adjustment unit: ${unit}`,
            );
    }

    if (!Number.isFinite(result)) {
        throw new RangeError(
            "Effective statistic must be finite",
        );
    }

    return result;
}

/**
 * Calculates reload time in seconds.
 *
 * Flat reload adjustments are interpreted as
 * milliseconds, based on historical evidence.
 */
export function calculateAdjustedReloadSeconds(
    baseSeconds: number,
    modifierValue: number,
    unit: WeaponStatAdjustmentUnit,
): number {
    const result =
        unit === "flat"
            ? applyWeaponStatAdjustment(
                baseSeconds,
                modifierValue / 1000,
                "flat",
            )
            : applyWeaponStatAdjustment(
                baseSeconds,
                modifierValue,
                unit,
            );

    return requirePositive(
        result,
        "Reload duration",
    );
}

/**
 * Calculates firing interval in milliseconds by
 * adjusting the actual firing frequency.
 *
 * Flat fire rate adjustments provisionally represent
 * rounds per second.
 */
export function calculateAdjustedFireIntervalMs(
    baseIntervalMs: number,
    modifierValue: number,
    unit: WeaponStatAdjustmentUnit,
): number {
    requirePositive(
        baseIntervalMs,
        "Base firing interval",
    );

    const baseFireRate =
        1000 / baseIntervalMs;

    const effectiveFireRate =
        applyWeaponStatAdjustment(
            baseFireRate,
            modifierValue,
            unit,
        );

    requirePositive(
        effectiveFireRate,
        "Effective fire rate",
    );

    return requirePositive(
        1000 / effectiveFireRate,
        "Effective firing interval",
    );
}

/**
 * Rejects invalid positive-only statistics.
 */
function requirePositive(
    value: number,
    name: string,
): number {
    if (
        !Number.isFinite(value) ||
        value <= 0
    ) {
        throw new RangeError(
            `${name} must be positive and finite`,
        );
    }

    return value;
}

/**
 * Rejects invalid nonnegative statistics.
 */
function requireNonnegative(
    value: number,
    name: string,
): number {
    if (
        !Number.isFinite(value) ||
        value < 0
    ) {
        throw new RangeError(
            `${name} must be nonnegative and finite`,
        );
    }

    return value;
}

/**
 * Ammunition capacities use nearest-integer rounding.
 *
 * The historical rounding rule is not fully verified.
 */
export function roundWeaponAmmoCapacity(
    value: number,
    minimum: number = 0,
): number {
    requireNonnegative(
        value,
        "Ammunition capacity",
    );

    if (
        !Number.isSafeInteger(minimum) ||
        minimum < 0
    ) {
        throw new RangeError(
            "Minimum ammunition must be a nonnegative integer",
        );
    }

    const result = Math.max(
        minimum,
        Math.round(value),
    );

    if (!Number.isSafeInteger(result)) {
        throw new RangeError(
            "Ammunition capacity exceeds safe integer bounds",
        );
    }

    return result;
}

/**
 * A decoded modifier and its measurement unit.
 */
interface DecodedWeaponModifier {
    readonly value: number;

    readonly unit:
        | "percent"
        | "flat"
        | "chancePercent";
}

/**
 * Validates instance modifiers and constructs
 * a temporary modifier lookup.
 *
 * The original instance remains untouched.
 */
function buildModifierLookup(
    instance: WeaponInstance,
): ReadonlyMap<
    WeaponModifierId,
    DecodedWeaponModifier
> {
    if (!isWeaponInstanceId(instance.instanceId)) {
        throw new Error(
            "Invalid weapon instance identifier",
        );
    }

    if (
        instance.generationVersion !==
        WEAPON_GENERATION_VERSION
    ) {
        throw new Error(
            "Unsupported weapon generation version",
        );
    }

    if (
        !isWeaponModifierCountValid(
            instance.rarity,
            instance.modifiers.length,
            instance.weaponId,
        )
    ) {
        throw new Error(
            "Invalid weapon modifier count",
        );
    }

    const lookup = new Map<
        WeaponModifierId,
        DecodedWeaponModifier
    >();

    for (const modifier of instance.modifiers) {
        const id = modifier.modifierId;

        if (lookup.has(id)) {
            throw new Error(
                `Duplicate weapon modifier: ${id}`,
            );
        }

        if (
            !isWeaponModifierEligible(
                instance.weaponId,
                id,
            )
        ) {
            throw new Error(
                `Ineligible weapon modifier: ${id}`,
            );
        }

        if (
            !isWeaponModifierValueInRange(
                id,
                instance.rarity,
                modifier.scaledValue,
            )
        ) {
            throw new Error(
                `Weapon modifier value out of range: ${id}`,
            );
        }

        const range = getWeaponModifierRange(
            id,
            instance.rarity,
        );

        if (range === null) {
            throw new Error(
                `Missing rarity-specific modifier range: ${id}`,
            );
        }

        
        const value =
            decodeWeaponModifierValue(
                id,
                modifier.scaledValue,
                instance.rarity,
            );

        lookup.set(id, {
            value,
            unit: range.unit,
        });
    }

    // Validate dependencies between individual
    // weapon modifiers.
    validateWeaponModifierDependencies(
        instance.modifiers,
    );

    return lookup;
}


type ModifierLookup = ReadonlyMap<
    WeaponModifierId,
    DecodedWeaponModifier
>;

/**
 * Returns a modifier's statistical adjustment.
 */
function getAdjustment(
    modifiers: ModifierLookup,
    modifierId: WeaponModifierId,
): {
    readonly value: number;
    readonly unit: WeaponStatAdjustmentUnit;
} {
    const modifier =
        modifiers.get(modifierId);

    if (modifier === undefined) {
        return {
            value: 0,
            unit: "flat",
        };
    }

    if (
        modifier.unit !== "percent" &&
        modifier.unit !== "flat"
    ) {
        throw new Error(
            `Invalid statistic adjustment unit for ${modifierId}`,
        );
    }

    return {
        value: modifier.value,
        unit: modifier.unit,
    };
}

/**
 * Adjusts an ordinary numerical statistic.
 */
function adjustStatistic(
    baseValue: number,
    modifiers: ModifierLookup,
    modifierId: WeaponModifierId,
): number {
    const adjustment = getAdjustment(
        modifiers,
        modifierId,
    );

    return applyWeaponStatAdjustment(
        baseValue,
        adjustment.value,
        adjustment.unit,
    );
}

/**
 * Returns a modifier with an expected fixed unit.
 *
 * Missing modifiers contribute zero.
 */
function getModifierValue(
    modifiers: ModifierLookup,
    modifierId: WeaponModifierId,
    expectedUnit: DecodedWeaponModifier["unit"],
): number {
    const modifier =
        modifiers.get(modifierId);

    if (modifier === undefined) {
        return 0;
    }

    if (modifier.unit !== expectedUnit) {
        throw new Error(
            `Unexpected measurement unit for ${modifierId}`,
        );
    }

    return modifier.value;
}

/**
 * Returns an effect chance as a percentage.
 */
function getChancePercent(
    modifiers: ModifierLookup,
    modifierId:
        | "stunChance"
        | "slowChance",
): number {
    const value = getModifierValue(
        modifiers,
        modifierId,
        "chancePercent",
    );

    if (
        !Number.isFinite(value) ||
        value < 0 ||
        value > 100
    ) {
        throw new RangeError(
            `Invalid effect chance for ${modifierId}`,
        );
    }

    return value;
}

/**
 * Calculates the statistics shared by melee
 * and ranged weapon instances.
 */
function calculateCommonStatistics(
    instance: WeaponInstance,
    modifiers: ModifierLookup,
): EffectiveWeaponCommonStatistics {

    const stunChanceModifier =
        instance.modifiers.find(
            modifier =>
                modifier.modifierId === "stunChance",
        );

    const slowChanceModifier =
        instance.modifiers.find(
            modifier =>
                modifier.modifierId === "slowChance",
        );

    const stunDurationModifier =
        instance.modifiers.find(
            modifier =>
                modifier.modifierId === "stunDuration",
        );

    const slowDurationModifier =
        instance.modifiers.find(
            modifier =>
                modifier.modifierId === "slowDuration",
        );

    const hasPositiveStunChance =
        stunChanceModifier !== undefined &&

        stunChanceModifier.scaledValue > 0;

    const hasPositiveSlowChance =
        slowChanceModifier !== undefined &&

        slowChanceModifier.scaledValue > 0;

    const stunDurationSeconds =
        stunDurationModifier
            ? decodeWeaponModifierValue(
                stunDurationModifier.modifierId,

                stunDurationModifier.scaledValue,

                instance.rarity,
            ) / 1000

            : hasPositiveStunChance
                ? WEAPON_EFFECT_DURATIONS
                    .stun.fallbackSeconds

                : WEAPON_EFFECT_DURATIONS
                    .stun.defaultSeconds;

    const slowDurationSeconds =
        slowDurationModifier
            ? decodeWeaponModifierValue(
                slowDurationModifier.modifierId,

                slowDurationModifier.scaledValue,

                instance.rarity,
            ) / 1000

            : hasPositiveSlowChance
                ? WEAPON_EFFECT_DURATIONS
                    .slow.fallbackSeconds

                : WEAPON_EFFECT_DURATIONS
                    .slow.defaultSeconds;


    return {
        instanceId: instance.instanceId,

        rarity: instance.rarity,

        speedBonus: getModifierValue(
            modifiers,
            "speed",
            "flat",
        ),

        staminaBonus: getModifierValue(
            modifiers,
            "stamina",
            "flat",
        ),

        stunChancePercent: getChancePercent(
            modifiers,
            "stunChance",
        ),

        slowChancePercent: getChancePercent(
            modifiers,
            "slowChance",
        ),

        stunDurationSeconds,

        slowDurationSeconds,
    };
}

/**
 * Calculates effective melee statistics.
 *
 * Width and pushing speed remain unchanged.
 */
function calculateMeleeStatistics(
    base: NormalMeleeWeaponStatistics,
    common: EffectiveWeaponCommonStatistics,
    modifiers: ModifierLookup,
): EffectiveMeleeWeaponStatistics {
    const heightBonus = getModifierValue(
        modifiers,
        "height",
        "percent",
    );

    const effectiveLength =
        applyWeaponStatAdjustment(
            base.length,
            heightBonus,
            "percent",
        );

    requirePositive(
        effectiveLength,
        "Effective melee length",
    );

    return Object.freeze({
        ...base,

        ...common,

        heightBonus,

        effectiveLength,
    });
}

/**
 * Calculates effective ranged statistics.
 */
function calculateRangedStatistics(
    base: NormalRangedWeaponStatistics,
    common: EffectiveWeaponCommonStatistics,
    modifiers: ModifierLookup,
): EffectiveRangedWeaponStatistics {
    const magazineCapacity =
        roundWeaponAmmoCapacity(
            adjustStatistic(
                base.magazineCapacity,
                modifiers,
                "magazine",
            ),
            1,
        );

    const startingReserveAmmo =
        roundWeaponAmmoCapacity(
            adjustStatistic(
                base.startingReserveAmmo,
                modifiers,
                "ammoTotal",
            ),
        );

    const reloadAdjustment =
        getAdjustment(
            modifiers,
            "reload",
        );

    const reloadSeconds =
        calculateAdjustedReloadSeconds(
            base.reloadSeconds,
            reloadAdjustment.value,
            reloadAdjustment.unit,
        );

    const fireRateAdjustment =
        getAdjustment(
            modifiers,
            "fireRate",
        );

    // Preserve the exact base interval if unmodified.
    const fireIntervalMs =
        fireRateAdjustment.value === 0
            ? base.fireIntervalMs
            : calculateAdjustedFireIntervalMs(
                base.fireIntervalMs,
                fireRateAdjustment.value,
                fireRateAdjustment.unit,
            );

    const range = requirePositive(
        adjustStatistic(
            base.range,
            modifiers,
            "range",
        ),
        "Projectile range",
    );

    const knockbackSpeed =
        requireNonnegative(
            adjustStatistic(
                base.knockbackSpeed,
                modifiers,
                "bulletForce",
            ),
            "Projectile knockback",
        );

    const recoilBonusPercent =
        getModifierValue(
            modifiers,

            "recoil",

            "percent",
        );

    const recoilSpeed =
        requireNonnegative(
            calculateIndividualRecoilSpeed(
                base.recoilSpeed,

                recoilBonusPercent,
            ),

            "Recoil speed",
        );

    return Object.freeze({
        ...base,

        ...common,

        magazineCapacity,

        startingReserveAmmo,

        reloadSeconds,

        fireIntervalMs,

        fireRateRoundsPerSecond:
            1000 / fireIntervalMs,

        range,

        knockbackSpeed,

        recoilSpeed,
    });
}

/**
 * Calculates the effective statistics of an
 * individual immutable weapon instance.
 *
 * This operation never generates new modifiers,
 * mutates base statistics, or changes simulation state.
 */
export function calculateEffectiveWeaponStatistics(
    instance: WeaponInstance,
): EffectiveWeaponStatistics {
    const base =
        getNormalWeaponStatistics(
            instance.weaponId,
        );

    if (!base) {
        throw new Error(
            `Missing base weapon statistics: ${instance.weaponId}`,
        );
    }

    const modifiers =
        buildModifierLookup(instance);

    const common =
        calculateCommonStatistics(
            instance,
            modifiers,
        );

    if (base.category === "melee") {
        return calculateMeleeStatistics(
            base,
            common,
            modifiers,
        );
    }

    if (base.category === "ranged") {
        return calculateRangedStatistics(
            base,
            common,
            modifiers,
        );
    }

    throw new Error(
        "Unsupported weapon category",
    );
}
