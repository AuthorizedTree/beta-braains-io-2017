import type {
    WeaponRarityId,
} from "./weapon-rarity.ts";

import type {
    WeaponModifierId,
} from "./weapon-modifier-eligibility.ts";

/**
 * Rarities supporting randomized modifiers.
 */
export type ModifiedWeaponRarityId = Exclude<
    WeaponRarityId,
    "normal"
>;

/**
 * Supported modifier measurement units.
 */
export type WeaponModifierUnit =
    | "percent"
    | "chancePercent"
    | "flat";

/**
 * Inclusive rarity-specific modifier range.
 *
 * Bounds are stored as scaled integers.
 */
export interface WeaponModifierRange {
    readonly unit: WeaponModifierUnit;

    readonly scale: number;

    readonly min: number;

    readonly max: number;
}

/**
 * Each rarity owns its measurement unit,
 * numerical scale, and inclusive bounds.
 */
export interface WeaponModifierRangeDefinition {
    readonly ranges: Readonly<
        Record<
            ModifiedWeaponRarityId,
            WeaponModifierRange
        >
    >;
}

/**
 * Creates an immutable rarity-specific range.
 */
function createRange(
    unit: WeaponModifierUnit,
    scale: number,
    min: number,
    max: number,
): WeaponModifierRange {
    if (
        !Number.isSafeInteger(scale) ||
        scale <= 0
    ) {
        throw new RangeError(
            "Modifier scale must be a positive safe integer",
        );
    }

    if (
        !Number.isSafeInteger(min) ||
        !Number.isSafeInteger(max)
    ) {
        throw new RangeError(
            "Modifier bounds must be safe integers",
        );
    }

    if (min > max) {
        throw new RangeError(
            "Modifier minimum exceeds maximum",
        );
    }

    if (
        unit === "chancePercent" &&
        (min < 0 || max > 100 * scale)
    ) {
        throw new RangeError(
            "Modifier chance must be between 0 and 100 percent",
        );
    }

    return Object.freeze({
        unit,
        scale,
        min,
        max,
    });
}

/**
 * Creates an immutable modifier definition.
 */
function createDefinition(
    special: WeaponModifierRange,
    rare: WeaponModifierRange,
    legendary: WeaponModifierRange,
): WeaponModifierRangeDefinition {
    return Object.freeze({
        ranges: Object.freeze({
            special,
            rare,
            legendary,
        }),
    });
}

/**
 * Provisional historical reconstruction ranges.
 *
 * Units and scales are defined independently
 * for each rarity.
 */
export const WEAPON_MODIFIER_RANGE_DEFINITIONS:
    Readonly<
        Record<
            WeaponModifierId,
            WeaponModifierRangeDefinition
        >
    > = Object.freeze({
        height: createDefinition(
            createRange("percent", 1, 5, 10),
            createRange("percent", 1, 8, 20),
            createRange("percent", 1, 12, 30),
        ),

        bulletForce: createDefinition(
            createRange("percent", 1, 3, 8),
            createRange("percent", 1, 6, 15),
            createRange("percent", 1, 7, 25),
        ),

        magazine: createDefinition(
            createRange("percent", 1, 5, 10),
            createRange("flat", 1, 1, 6),
            createRange("percent", 1, 7, 35),
        ),

        ammoTotal: createDefinition(
            createRange("percent", 1, 3, 8),
            createRange("percent", 1, 6, 15),
            createRange("percent", 1, -36, 30),
        ),

        reload: createDefinition(
            createRange("percent", 1, -8, -3),
            createRange("flat", 1, -250, -50),
            createRange("percent", 1, -25, -7),
        ),

        fireRate: createDefinition(
            createRange("percent", 1, 3, 8),
            createRange("percent", 1, 6, 15),
            createRange("percent", 1, 10, 25),
        ),

        range: createDefinition(
            createRange("percent", 1, 3, 8),
            createRange("flat", 1, 100, 500),
            createRange("percent", 1, 10, 25),
        ),

        recoil: createDefinition(
            createRange("percent", 1, 100, 300),
            createRange("percent", 1, 300, 600),
            createRange("percent", 1, 600, 1000),
        ),

        // UPDATED: Individual stun activation chance.
        //
        // Special:   3–9%
        // Rare:      6–18%
        // Legendary: 9–30%
        //
        // Weapons without this modifier have
        // zero effective stun chance.
        stunChance: createDefinition(
            createRange("chancePercent", 1, 3, 9),
            createRange("chancePercent", 1, 6, 18),
            createRange("chancePercent", 1, 9, 30),
        ),

        // UPDATED: Individual slow activation chance.
        //
        // Special:   3–9%
        // Rare:      6–18%
        // Legendary: 12–30%
        //
        // Weapons without this modifier have
        // zero effective slow chance.
        slowChance: createDefinition(
            createRange("chancePercent", 1, 3, 9),
            createRange("chancePercent", 1, 6, 18),
            createRange("chancePercent", 1, 12, 30),
        ),

        // Individual movement speed bonus.
        //
        // Special:   +2.0 to +14.0
        // Rare:      +8.0 to +24.0
        // Legendary: +12.0 to +30.0
        //
        // Preserve one decimal place of precision.
        speed: createDefinition(
            createRange("flat", 10, 20, 140),
            createRange("flat", 10, 80, 240),
            createRange("flat", 10, 120, 300),
        ),

        stamina: createDefinition(
            createRange("flat", 1, 3, 8),
            createRange("flat", 1, 6, 16),
            createRange("flat", 1, 10, 30),
        ),

        // Individual stun duration in milliseconds.
        stunDuration: createDefinition(
            createRange(
                "flat",
                1,
                500,
                750,
            ),

            createRange(
                "flat",
                1,
                750,
                1000,
            ),

            createRange(
                "flat",
                1,
                1000,
                1500,
            ),
        ),

        // Individual slow duration in milliseconds.
        slowDuration: createDefinition(
            createRange(
                "flat",
                1,
                1000,
                1500,
            ),

            createRange(
                "flat",
                1,
                1500,
                2000,
            ),

            createRange(
                "flat",
                1,
                2000,
                3000,
            ),
        ),
    });

/**
 * Returns every rarity-specific configuration
 * belonging to a modifier.
 */
export function getWeaponModifierRangeDefinition(
    modifierId: WeaponModifierId,
): WeaponModifierRangeDefinition {
    return WEAPON_MODIFIER_RANGE_DEFINITIONS[
        modifierId
    ];
}

/**
 * Returns the rarity-specific unit, scale,
 * and inclusive integer bounds.
 *
 * Normal weapons have no modifier ranges.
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
 * Determines whether a stored value is valid
 * for the given modifier and rarity.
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
 * Converts a scaled integer into its
 * human-readable modifier value.
 *
 * Rarity is required because numerical scales
 * can now differ between rarities.
 */
export function decodeWeaponModifierValue(
    modifierId: WeaponModifierId,
    scaledValue: number,
    rarity: WeaponRarityId,
): number {
    if (!Number.isSafeInteger(scaledValue)) {
        throw new RangeError(
            "Stored modifier value must be a safe integer",
        );
    }

    const range = getWeaponModifierRange(
        modifierId,
        rarity,
    );

    if (range === null) {
        throw new Error(
            "Normal weapons cannot decode modifiers",
        );
    }

    return scaledValue / range.scale;
}