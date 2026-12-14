
import type {
    WeaponRarityId,
} from "./weapon-rarity.js";

import type {
    WeaponModifierId,
} from "./weapon-modifier-eligibility.js";

/**
 * Rarities that can receive randomized modifiers.
 */
export type ModifiedWeaponRarityId = Exclude<
    WeaponRarityId,
    "normal"
>;

/**
 * Measurement units used by weapon modifiers.
 */
export type WeaponModifierUnit =
    | "percent"
    | "chancePercent"
    | "flat";

/**
 * Inclusive integer modifier range.
 *
 * Values are stored in scaled integer units.
 */
export interface WeaponModifierRange {
    readonly min: number;
    readonly max: number;
}

/**
 * Defines the measurement unit, numerical scale,
 * and rarity-dependent ranges of a modifier.
 */
export interface WeaponModifierRangeDefinition {
    readonly unit: WeaponModifierUnit;

    readonly scale: number;

    readonly ranges: Readonly<
        Record<
            ModifiedWeaponRarityId,
            WeaponModifierRange
        >
    >;
}

/**
 * Creates and validates an immutable modifier range.
 */
function createRange(
    min: number,
    max: number,
): WeaponModifierRange {
    if (
        !Number.isSafeInteger(min) ||
        !Number.isSafeInteger(max)
    ) {
        throw new Error(
            "Modifier range values must be safe integers",
        );
    }

    if (min > max) {
        throw new Error(
            "Modifier range minimum exceeds maximum",
        );
    }

    return Object.freeze({
        min,
        max,
    });
}

/**
 * Creates an immutable modifier range definition.
 */
function createDefinition(
    unit: WeaponModifierUnit,
    scale: number,
    special: readonly [number, number],
    rare: readonly [number, number],
    legendary: readonly [number, number],
): WeaponModifierRangeDefinition {
    if (
        !Number.isSafeInteger(scale) ||
        scale <= 0
    ) {
        throw new Error(
            "Modifier scale must be a positive safe integer",
        );
    }

    return Object.freeze({
        unit,
        scale,

        ranges: Object.freeze({
            special: createRange(...special),
            rare: createRange(...rare),
            legendary: createRange(...legendary),
        }),
    });
}

/**
 * Provisional rarity-dependent modifier ranges.
 *
 * These are reconstruction values, not confirmed
 * historical minimum and maximum values.
 *
 * Normal weapons do not receive modifier ranges.
 */
export const WEAPON_MODIFIER_RANGE_DEFINITIONS:
    Readonly<
        Record<
            WeaponModifierId,
            WeaponModifierRangeDefinition
        >
    > = Object.freeze({
        height: createDefinition(
            "percent",
            1,
            [5, 10],
            [8, 20],
            [12, 30],
        ),

        bulletForce: createDefinition(
            "percent",
            1,
            [3, 8],
            [6, 15],
            [10, 25],
        ),

        magazine: createDefinition(
            "percent",
            1,
            [5, 10],
            [8, 20],
            [10, 35],
        ),

        ammoTotal: createDefinition(
            "percent",
            1,
            [3, 8],
            [6, 15],
            [10, 30],
        ),

        reload: createDefinition(
            "percent",
            1,
            [-8, -3],
            [-15, -6],
            [-25, -10],
        ),

        fireRate: createDefinition(
            "percent",
            1,
            [3, 8],
            [6, 15],
            [10, 25],
        ),

        range: createDefinition(
            "percent",
            1,
            [3, 8],
            [6, 15],
            [10, 25],
        ),

        recoil: createDefinition(
            "percent",
            1,
            [-8, -3],
            [-15, -6],
            [-25, -10],
        ),

        stunChance: createDefinition(
            "chancePercent",
            1,
            [1, 3],
            [2, 6],
            [4, 10],
        ),

        slowChance: createDefinition(
            "chancePercent",
            1,
            [1, 3],
            [2, 6],
            [4, 10],
        ),

        speed: createDefinition(
            "flat",
            10,
            [10, 70],
            [40, 120],
            [60, 150],
        ),

        stamina: createDefinition(
            "flat",
            1,
            [3, 8],
            [6, 16],
            [10, 30],
        ),
    });

/**
 * Returns the complete definition of a modifier.
 */
export function getWeaponModifierRangeDefinition(
    modifierId: WeaponModifierId,
): WeaponModifierRangeDefinition {
    return WEAPON_MODIFIER_RANGE_DEFINITIONS[
        modifierId
    ];
}

/**
 * Returns the inclusive scaled integer range for
 * a modifier at a given rarity.
 *
 * Normal weapons return null.
 */
export function getWeaponModifierRange(
    modifierId: WeaponModifierId,
    rarity: WeaponRarityId,
): WeaponModifierRange | null {
    if (rarity === "normal") {
        return null;
    }

    return getWeaponModifierRangeDefinition(
        modifierId,
    ).ranges[rarity];
}

/**
 * Determines whether a scaled integer value is
 * within the inclusive range of a modifier.
 */
export function isWeaponModifierValueInRange(
    modifierId: WeaponModifierId,
    rarity: WeaponRarityId,
    scaledValue: number,
): boolean {
    if (!Number.isSafeInteger(scaledValue)) {
        return false;
    }

    const range = getWeaponModifierRange(
        modifierId,
        rarity,
    );

    if (range === null) {
        return false;
    }

    return (
        scaledValue >= range.min &&
        scaledValue <= range.max
    );
}

/**
 * Converts a stored scaled integer into its
 * human-readable numerical value.
 */
export function decodeWeaponModifierValue(
    modifierId: WeaponModifierId,
    scaledValue: number,
): number {
    if (!Number.isSafeInteger(scaledValue)) {
        throw new Error(
            "Stored modifier value must be a safe integer",
        );
    }

    const definition =
        getWeaponModifierRangeDefinition(
            modifierId,
        );

    return scaledValue / definition.scale;
}
