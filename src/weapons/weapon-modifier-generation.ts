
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
export const WEAPON_GENERATION_VERSION = 1;

/**
 * Number of modifiers assigned to each rarity.
 *
 * These counts are provisional reconstruction values.
 */
export const WEAPON_MODIFIER_COUNTS: Readonly<
    Record<WeaponRarityId, number>
> = Object.freeze({
    normal: 0,
    special: 1,
    rare: 3,
    legendary: 5,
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
 * Returns the configured modifier count for a rarity.
 */
export function getWeaponModifierCount(
    rarity: WeaponRarityId,
): number {
    validateRarity(rarity);

    return WEAPON_MODIFIER_COUNTS[rarity];
}

/**
 * Internal modifier generation implementation.
 *
 * Modifiers are sampled uniformly without replacement.
 */
function generateModifiers(
    weaponId: WeaponId,
    rarity: WeaponRarityId,
    random: WeaponRandomSource,
): readonly GeneratedWeaponModifier[] {
    const modifierCount =
        getWeaponModifierCount(rarity);

    if (modifierCount === 0) {
        return Object.freeze([]);
    }

    // Copy the immutable eligibility registry.
    const availableModifiers = [
        ...getEligibleWeaponModifiers(weaponId),
    ];

    if (
        modifierCount > availableModifiers.length
    ) {
        throw new Error(
            `Not enough eligible modifiers for ${weaponId} at ${rarity} rarity`,
        );
    }

    const generatedModifiers:
        GeneratedWeaponModifier[] = [];

    for (
        let index = 0;
        index < modifierCount;
        index++
    ) {
        // Select one currently available modifier.
        const selectedIndex = randomInteger(
            random,
            0,
            availableModifiers.length - 1,
        );

        // Remove the selected modifier to prevent
        // duplicate modifiers on the same weapon.
        const [modifierId] =
            availableModifiers.splice(
                selectedIndex,
                1,
            );

        if (modifierId === undefined) {
            throw new Error(
                "Failed to select an eligible modifier",
            );
        }

        const range = getWeaponModifierRange(
            modifierId,
            rarity,
        );

        if (range === null) {
            throw new Error(
                `Missing modifier range for ${modifierId}`,
            );
        }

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

    return Object.freeze(generatedModifiers);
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
 * 2. Select an eligible modifier.
 * 3. Generate that modifier's magnitude.
 * 4. Repeat until the rarity's modifier count is reached.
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
