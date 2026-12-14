/**
 * Supported weapon rarity identifiers.
 *
 * Ordered from lowest to highest rarity.
 */
export const WEAPON_RARITY_IDS =
    Object.freeze([
        "normal",
        "special",
        "rare",
        "legendary"
    ] as const);

/**
 * Supported weapon rarity identifier.
 */
export type WeaponRarityId =
    typeof WEAPON_RARITY_IDS[number];

/**
 * Immutable weapon rarity configuration.
 */
export interface WeaponRarityDefinition {
    readonly id: WeaponRarityId;

    readonly name: string;

    readonly rank: number;

    readonly probability: number;

    readonly color: string;
}

/**
 * Shared immutable weapon rarity definitions.
 *
 * Probabilities use decimal values between
 * zero and one.
 */
export const WEAPON_RARITY_DEFINITIONS:
    Readonly<
        Record<
            WeaponRarityId,
            WeaponRarityDefinition
        >
    > = Object.freeze({

        normal: Object.freeze({
            id: "normal",

            name: "Normal",

            rank: 1,

            probability: 0.50,

            color: "#B0B0B0"
        }),

        special: Object.freeze({
            id: "special",

            name: "Special",

            rank: 2,

            probability: 0.25,

            color: "#63BF70"
        }),

        rare: Object.freeze({
            id: "rare",

            name: "Rare",

            rank: 3,

            probability: 0.15,

            color: "#E5C341"
        }),

        legendary: Object.freeze({
            id: "legendary",

            name: "Legendary",

            rank: 4,

            probability: 0.10,

            color: "#E89439"
        })
    });

    /**
 * Determine whether a value is a supported
 * weapon rarity identifier.
 */
export function isWeaponRarityId(
    value: unknown

): value is WeaponRarityId {

    return (
        typeof value === "string" &&

        Object.hasOwn(
            WEAPON_RARITY_DEFINITIONS,
            value
        )
    );
}

/**
 * Retrieve an immutable weapon rarity definition.
 */
export function getWeaponRarityDefinition(
    rarityId: unknown

): WeaponRarityDefinition {

    if (!isWeaponRarityId(rarityId)) {
        throw new Error(
            `Unsupported weapon rarity: ${String(rarityId)}`
        );
    }

    return WEAPON_RARITY_DEFINITIONS[
        rarityId
    ];
}

/**
 * Compare two weapon rarities.
 *
 * Negative: first rarity is lower.
 * Zero: both rarities are equal.
 * Positive: first rarity is higher.
 */
export function compareWeaponRarities(
    first: WeaponRarityId,

    second: WeaponRarityId

): number {

    const firstDefinition =
        getWeaponRarityDefinition(first);

    const secondDefinition =
        getWeaponRarityDefinition(second);

    return (
        firstDefinition.rank -
        secondDefinition.rank
    );
}

/**
 * Select a rarity using a normalized roll.
 *
 * The roll must be greater than or equal to
 * zero and strictly less than one.
 *
 * This function does not generate random numbers.
 */
export function selectWeaponRarity(
    roll: number

): WeaponRarityId {

    if (
        !Number.isFinite(roll) ||

        roll < 0 ||

        roll >= 1
    ) {
        throw new Error(
            "Invalid weapon rarity roll"
        );
    }

    let cumulativeProbability = 0;

    for (
        const rarityId of
        WEAPON_RARITY_IDS
    ) {

        cumulativeProbability +=
            WEAPON_RARITY_DEFINITIONS[
                rarityId
            ].probability;

        if (roll < cumulativeProbability) {
            return rarityId;
        }
    }

    throw new Error(
        "Invalid weapon rarity distribution"
    );
}