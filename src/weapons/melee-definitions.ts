export const MELEE_WEAPON_IDS = Object.freeze([
    "stick",
    "drumstick",
    "crowbar",
    "bat",
    "katana",
    "swordfish"
] as const);

export type MeleeWeaponId =
    typeof MELEE_WEAPON_IDS[number];

export interface MeleeWeaponDefinition {
    readonly id: MeleeWeaponId;

    readonly name: string;

    readonly category: "melee";

    readonly length: number;

    readonly width: number;

    readonly pushingSpeed: number;

    readonly spritePath: string;
}

function defineWeapon(
    id: MeleeWeaponId,
    name: string,
    length: number,
    width: number,
    pushingSpeed: number
): MeleeWeaponDefinition {
    return Object.freeze({
        id,
        name,

        category: "melee",

        length,
        width,
        pushingSpeed,

        spritePath:
            `assets/sprites/weapons/melee/${id}.png`
    });
}

/**
 * Provisional development values.
 *
 * Dimensions are world pixels.
 * Pushing speed is world pixels per second.
 */
export const MELEE_WEAPON_DEFINITIONS:
    Readonly<
        Record<MeleeWeaponId, MeleeWeaponDefinition>
    > = Object.freeze({
        stick:
            defineWeapon(
                "stick", "Stick", 48, 8, 80
            ),

        drumstick:
            defineWeapon(
                "drumstick", "Drumstick", 36, 10, 75
            ),

        crowbar:
            defineWeapon(
                "crowbar", "Crowbar", 64, 10, 150
            ),

        bat:
            defineWeapon(
                "bat", "Bat", 60, 12, 130
            ),

        katana:
            defineWeapon(
                "katana", "Katana", 82, 8, 110
            ),

        swordfish:
            defineWeapon(
                "swordfish", "Swordfish", 90, 14, 140
            )
    });

export function isMeleeWeaponId(
    value: unknown
): value is MeleeWeaponId {
    return (
        typeof value === "string" &&
        Object.hasOwn(
            MELEE_WEAPON_DEFINITIONS,
            value
        )
    );
}

export function getMeleeWeaponDefinition(
    id: unknown
): MeleeWeaponDefinition {
    if (!isMeleeWeaponId(id)) {
        throw new Error(
            "Invalid melee weapon ID"
        );
    }

    return MELEE_WEAPON_DEFINITIONS[id];
}

/**
 * Calculate the effective weapon length.
 *
 * No historical maximum height bonus
 * has been established yet.
 */
export function calculateMeleeLength(
    baseLength: number,
    heightBonus: number = 0
): number {
    if (
        !Number.isFinite(baseLength) ||
        baseLength <= 0 ||
        !Number.isFinite(heightBonus) ||
        heightBonus < 0
    ) {
        throw new Error(
            "Invalid melee weapon dimensions"
        );
    }

    const length =
        baseLength * (1 + heightBonus / 100);

    if (!Number.isFinite(length)) {
        throw new Error(
            "Invalid effective melee length"
        );
    }

    return length;
}