import {
    canSelectWeaponModifier,

    validateWeaponModifierDependencies,
} from "./weapon-modifier-dependencies.ts";

import type {
    WeaponId,
} from "./weapon-base-statistics.ts";

import {
    isWeaponRarityId,
    selectWeaponRarity,
    type WeaponRarityId,
} from "./weapon-rarity.ts";

import {
    WEAPON_MODIFIER_ELIGIBILITY,
    getEligibleWeaponModifiers,
    type WeaponModifierId,
} from "./weapon-modifier-eligibility.ts";

import {
    getWeaponModifierRange,
} from "./weapon-modifier-ranges.ts";

/**
 * Identifies the deterministic generation algorithm.
 *
 * Changing the algorithm, draw order, or generation
 * policy may change the results produced by old seeds.
 */
export const WEAPON_GENERATION_VERSION = 10;

/**
 * Number of modifiers assigned to each rarity.
 *
 * These counts are provisional reconstruction values.
 */

/**
 * Inclusive range of modifier counts for a rarity.
 */
export interface WeaponModifierCountRange {
    readonly min: number;
    readonly max: number;
}

/**
 * Supported modifier counts by weapon rarity.
 */
export const WEAPON_MODIFIER_COUNT_RANGES: Readonly<
    Record<WeaponRarityId, WeaponModifierCountRange>
> = Object.freeze({
    normal: Object.freeze({
        min: 0,
        max: 0,
    }),

    special: Object.freeze({
        min: 1,
        max: 2,
    }),

    rare: Object.freeze({
        min: 3,
        max: 4,
    }),

    legendary: Object.freeze({
        min: 5,
        max: 7,
    }),
});



/**
 * Maximum supported unsigned 32-bit seed.
 */
export const MAX_WEAPON_GENERATION_SEED =
    0xffffffff;

const UINT32_RANGE = 0x100000000;

/**
 * An individually generated weapon modifier.
 *
 * Values remain stored as scaled integers.
 */
export interface GeneratedWeaponModifier {
    readonly modifierId: WeaponModifierId;

    readonly scaledValue: number;
}

/**
 * Complete generated weapon configuration.
 *
 * This is not yet a gameplay weapon instance.
 */
export interface GeneratedWeaponRoll {
    readonly generationVersion: number;

    readonly weaponId: WeaponId;

    readonly rarity: WeaponRarityId;

    readonly seed: number;

    readonly modifiers:
        readonly GeneratedWeaponModifier[];
}

/**
 * Local deterministic random number source.
 */
interface WeaponRandomSource {
    nextUint32(): number;
}

/**
 * Validates an unsigned 32-bit generation seed.
 */
function validateSeed(seed: number): void {
    if (
        !Number.isSafeInteger(seed) ||
        seed < 0 ||
        seed > MAX_WEAPON_GENERATION_SEED
    ) {
        throw new RangeError(
            "Weapon generation seed must be an unsigned 32-bit integer",
        );
    }
}

/**
 * Validates a weapon identifier at runtime.
 */
function validateWeaponId(
    weaponId: WeaponId,
): void {
    if (
        !Object.prototype.hasOwnProperty.call(
            WEAPON_MODIFIER_ELIGIBILITY,
            weaponId,
        )
    ) {
        throw new Error(
            `Unknown weapon identifier: ${weaponId}`,
        );
    }
}

/**
 * Validates a weapon rarity at runtime.
 */
function validateRarity(
    rarity: WeaponRarityId,
): void {
    if (!isWeaponRarityId(rarity)) {
        throw new Error(
            `Unknown weapon rarity: ${rarity}`,
        );
    }
}

/**
 * Creates a local Mulberry32 deterministic PRNG.
 *
 * All internal state is restricted to unsigned
 * 32-bit arithmetic.
 *
 * Seed zero is supported.
 */
function createSeededRandom(
    seed: number,
): WeaponRandomSource {
    validateSeed(seed);

    let state = seed >>> 0;

    return {
        nextUint32(): number {
            state = (
                state + 0x6d2b79f5
            ) >>> 0;

            let value = state;

            value = Math.imul(
                value ^ (value >>> 15),
                value | 1,
            );

            value ^= value + Math.imul(
                value ^ (value >>> 7),
                value | 61,
            );

            return (
                value ^ (value >>> 14)
            ) >>> 0;
        },
    };
}

/**
 * Generates an integer inside an inclusive range.
 *
 * Rejection sampling avoids modulo bias.
 */
function randomInteger(
    random: WeaponRandomSource,
    min: number,
    max: number,
): number {
    if (
        !Number.isSafeInteger(min) ||
        !Number.isSafeInteger(max) ||
        min > max
    ) {
        throw new RangeError(
            "Invalid deterministic integer range",
        );
    }

    const span = max - min + 1;

    if (
        !Number.isSafeInteger(span) ||
        span <= 0 ||
        span > UINT32_RANGE
    ) {
        throw new RangeError(
            "Deterministic integer range is too large",
        );
    }

    const limit =
        UINT32_RANGE -
        (UINT32_RANGE % span);

    let value: number;

    do {
        value = random.nextUint32();
    } while (value >= limit);

    return min + (value % span);
}

/**
 * Generates a deterministic rarity roll in [0, 1).
 */
function generateRarityRoll(
    random: WeaponRandomSource,
): WeaponRarityId {
    const roll =
        random.nextUint32() / UINT32_RANGE;

    return selectWeaponRarity(roll);
}


/**
 * Returns the permitted modifier count range.
 */
export function getWeaponModifierCountRange(
    rarity: WeaponRarityId,
): WeaponModifierCountRange {
    validateRarity(rarity);

    return WEAPON_MODIFIER_COUNT_RANGES[rarity];
}


/**
 * Returns the effective modifier count range
 * supported by an individual weapon type.
 *
 * Legendary weapons with insufficient eligible
 * modifiers temporarily use a reduced count.
 */
export function getWeaponModifierCountRangeForWeapon(
    weaponId: WeaponId,

    rarity: WeaponRarityId,
): WeaponModifierCountRange {
    validateWeaponId(weaponId);

    const rarityRange =
        getWeaponModifierCountRange(rarity);

    if (rarity === "normal") {
        return rarityRange;
    }

    const eligibleModifiers =
        getEligibleWeaponModifiers(
            weaponId,
        );

    const eligibleCount =
        eligibleModifiers.length;

    if (eligibleCount === 0) {
        throw new Error(
            `No eligible modifiers for ${weaponId}`,
        );
    }

    // Melee weapons support the height modifier.
    const isMeleeWeapon =
        eligibleModifiers.includes(
            "height",
        );

    // Legendary melee weapons must be able to
    // generate without stun and slow modifiers.
    if (
        rarity === "legendary" &&
        isMeleeWeapon
    ) {
        return Object.freeze({
            min: 3,

            max: Math.min(
                7,

                eligibleCount,
            ),
        });
    }

    // Preserve existing Legendary ranged policy.
    if (rarity === "legendary") {
        return Object.freeze({
            min: Math.min(
                rarityRange.min,

                eligibleCount,
            ),

            max: Math.min(
                rarityRange.max,

                eligibleCount,
            ),
        });
    }

    if (eligibleCount < rarityRange.max) {
        throw new Error(
            `Not enough eligible modifiers for ${weaponId} at ${rarity} rarity`,
        );
    }

    return rarityRange;
}



/**
 * Validates a modifier count against either the
 * general rarity policy or a weapon-specific range.
 */
export function isWeaponModifierCountValid(
    rarity: WeaponRarityId,
    count: number,
    weaponId?: WeaponId,
): boolean {
    if (!Number.isSafeInteger(count)) {
        return false;
    }

    const range =
        weaponId === undefined
            ? getWeaponModifierCountRange(rarity)
            : getWeaponModifierCountRangeForWeapon(
                weaponId,
                rarity,
            );

    return (
        count >= range.min &&
        count <= range.max
    );
}


/**
 * Deterministically selects the number of modifiers.
 *
 * Fixed counts do not consume additional random draws.
 */

/**
 * Selects a deterministic modifier count from the
 * effective weapon-specific range.
 *
 * Fixed counts do not consume random draws.
 */
function generateModifierCount(
    weaponId: WeaponId,
    rarity: WeaponRarityId,
    random: WeaponRandomSource,
): number {
    const range =
        getWeaponModifierCountRangeForWeapon(
            weaponId,
            rarity,
        );

    if (range.min === range.max) {
        return range.min;
    }

    return randomInteger(
        random,
        range.min,
        range.max,
    );
}




/**
 * Generates unique weapon-specific modifiers.
 *
 * Modifier counts respect both weapon rarity
 * and the available eligibility pool.
 */

function generateModifiers(
    weaponId: WeaponId,
    rarity: WeaponRarityId,
    random: WeaponRandomSource,
): readonly GeneratedWeaponModifier[] {
    const modifierCount =
        generateModifierCount(
            weaponId,
            rarity,
            random,
        );

    // Normal weapons never receive modifiers.
    if (modifierCount === 0) {
        return Object.freeze([]);
    }

    const availableModifiers = [
        ...getEligibleWeaponModifiers(
            weaponId,
        ),
    ];

    // Defensive invariant check.
    if (
        modifierCount >
        availableModifiers.length
    ) {
        throw new Error(
            `Generated modifier count exceeds eligibility for ${weaponId}`,
        );
    }

    const generatedModifiers:
        GeneratedWeaponModifier[] = [];

    for (
        let index = 0;
        index < modifierCount;
        index++
    ) {
        // Only consider modifiers whose dependencies
        // are currently satisfied.
        const selectableModifiers =
            availableModifiers.filter(
                modifierId =>
                    canSelectWeaponModifier(
                        modifierId,

                        generatedModifiers,
                    ),
            );

        // Never silently reduce the modifier count.
        if (selectableModifiers.length === 0) {
            throw new Error(
                `No dependency-safe modifiers remain for ${weaponId}`,
            );
        }

        // Select from the dependency-safe pool
        // using the existing deterministic PRNG.
        const selectedIndex = randomInteger(
            random,

            0,

            selectableModifiers.length - 1,
        );

        const modifierId =
            selectableModifiers[selectedIndex];

        if (modifierId === undefined) {
            throw new Error(
                "Failed to select an eligible modifier",
            );
        }

        // Remove the selected modifier from the
        // complete availability pool.
        const availableIndex =
            availableModifiers.indexOf(
                modifierId,
            );

        if (availableIndex === -1) {
            throw new Error(
                `Selected modifier is unavailable: ${modifierId}`,
            );
        }

        availableModifiers.splice(
            availableIndex,

            1,
        );

        // Retrieve its rarity-specific value range.
        const range = getWeaponModifierRange(
            modifierId,

            rarity,
        );

        if (range === null) {
            throw new Error(
                `Missing modifier range for ${modifierId}`,
            );
        }

        // Generate the individual modifier value.
        const scaledValue = randomInteger(
            random,

            range.min,

            range.max,
        );

        generatedModifiers.push(
            Object.freeze({
                modifierId,

                scaledValue,
            }),
        );
    }

    // Final defensive validation of the completed
    // weapon modifier collection.
    validateWeaponModifierDependencies(
        generatedModifiers,
    );

    return Object.freeze(
        generatedModifiers,
    );
}


/**
 * Generates modifiers for an explicitly selected rarity.
 *
 * The first random draw is reserved for the rarity roll
 * so that this function produces the same modifiers as
 * generateWeaponRoll when their rarities match.
 */
export function generateWeaponModifiers(
    weaponId: WeaponId,
    rarity: WeaponRarityId,
    seed: number,
): readonly GeneratedWeaponModifier[] {
    validateWeaponId(weaponId);
    validateRarity(rarity);

    const random = createSeededRandom(seed);

    // Reserve the rarity draw.
    random.nextUint32();

    return generateModifiers(
        weaponId,
        rarity,
        random,
    );
}

/**
 * Generates a complete randomized weapon configuration.
 *
 * Draw order:
 *
 * 1. Roll the weapon rarity.
 * 2. Roll the modifier count if the count is variable.
 * 3. Filter modifiers by their satisfied dependencies.
 * 4. Select a dependency-safe modifier.
 * 5. Generate that modifier's magnitude.
 * 6. Remove the selected modifier from availability.
 * 7. Repeat until the selected count is reached.
 * 8. Validate the completed modifier dependencies.
 */
export function generateWeaponRoll(
    weaponId: WeaponId,
    seed: number,
): GeneratedWeaponRoll {
    validateWeaponId(weaponId);

    const random = createSeededRandom(seed);

    const rarity = generateRarityRoll(random);

    const modifiers = generateModifiers(
        weaponId,
        rarity,
        random,
    );

    return Object.freeze({
        generationVersion:
            WEAPON_GENERATION_VERSION,

        weaponId,
        rarity,
        seed,
        modifiers,
    });
}
