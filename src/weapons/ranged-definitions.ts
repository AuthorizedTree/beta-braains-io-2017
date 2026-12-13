export const RANGED_WEAPON_IDS = Object.freeze([
    "glock",
    "shotgun",
    "ak47",
    "uzi",
    "minigun",
    "potato-gun",
    "sniper"
] as const);

export type RangedWeaponId =
    typeof RANGED_WEAPON_IDS[number];

export type RangedFireMode =
    | "semi-automatic"
    | "automatic";

export type RangedProjectileType =
    | "bullet"
    | "pellet"
    | "potato";

export interface RangedWeaponDefinition {
    readonly id: RangedWeaponId;

    readonly name: string;

    readonly category: "ranged";

    readonly fireMode: RangedFireMode;

    readonly projectileType:
        RangedProjectileType;

    readonly visualLength: number;

    readonly fallbackThickness: number;

    readonly spriteRotationDegrees:
        0 | 90 | 180 | 270;

    readonly spritePath: string;
}

/**
 * Register recovered ranged weapon effects
 * and projectile artwork.
 */
export const RANGED_ASSET_PATHS = Object.freeze({
    gunfire:
        "assets/sprites/weapons/effects/gunfire.png",

    potato:
        "assets/sprites/weapons/projectiles/potato.png"
});

function defineWeapon(
    id: RangedWeaponId,

    name: string,

    fireMode: RangedFireMode,

    projectileType: RangedProjectileType,

    visualLength: number,

    fallbackThickness: number,

    spriteRotationDegrees:
        0 | 90 | 180 | 270

): RangedWeaponDefinition {
    return Object.freeze({
        id,

        name,

        category: "ranged",

        fireMode,

        projectileType,

        visualLength,

        fallbackThickness,

        spriteRotationDegrees,

        spritePath:
            `assets/sprites/weapons/ranged/${id}.png`
    });
}

/**
 * Provisional development definitions.
 *
 * Visual dimensions are expressed
 * in world pixels.
 *
 * Individual combat statistics will
 * be implemented separately.
 */
export const RANGED_WEAPON_DEFINITIONS:
    Readonly<
        Record<
            RangedWeaponId,
            RangedWeaponDefinition
        >
    > = Object.freeze({
        glock: defineWeapon(
            "glock",
            "Glock",
            "semi-automatic",
            "bullet",
            30,
            8,
            90
        ),

        shotgun: defineWeapon(
            "shotgun",
            "Shotgun",
            "semi-automatic",
            "pellet",
            56,
            10,
            90
        ),

        ak47: defineWeapon(
            "ak47",
            "AK-47",
            "automatic",
            "bullet",
            58,
            12,
            90
        ),

        uzi: defineWeapon(
            "uzi",
            "Uzi",
            "automatic",
            "bullet",
            36,
            12,
            90
        ),

        minigun: defineWeapon(
            "minigun",
            "Minigun",
            "automatic",
            "bullet",
            68,
            20,
            90
        ),

        "potato-gun": defineWeapon(
            "potato-gun",
            "Potato Gun",
            "semi-automatic",
            "potato",
            58,
            18,
            90
        ),

        sniper: defineWeapon(
            "sniper",
            "Sniper",
            "semi-automatic",
            "bullet",
            76,
            12,
            90
        )
    });

/**
 * Determine whether a value is a
 * registered ranged weapon ID.
 */
export function isRangedWeaponId(
    value: unknown
): value is RangedWeaponId {
    return (
        typeof value === "string" &&
        Object.hasOwn(
            RANGED_WEAPON_DEFINITIONS,
            value
        )
    );
}

/**
 * Retrieve an immutable ranged
 * weapon definition.
 */
export function getRangedWeaponDefinition(
    id: unknown
): RangedWeaponDefinition {
    if (!isRangedWeaponId(id)) {
        throw new Error(
            "Invalid ranged weapon ID"
        );
    }

    return RANGED_WEAPON_DEFINITIONS[id];
}