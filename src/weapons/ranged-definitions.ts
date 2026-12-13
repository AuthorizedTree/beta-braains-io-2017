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

    readonly spriteThicknessScale: number;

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
    spriteRotationDegrees: 0 | 90 | 180 | 270,
    spriteThicknessScale: number = 1
): RangedWeaponDefinition {
    return Object.freeze({
        id,
        name,

        category: "ranged",

        fireMode,
        projectileType,

        visualLength,
        fallbackThickness,
        spriteThicknessScale,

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
            24,
            8,
            90,
            1.3
        ),

        shotgun: defineWeapon(
            "shotgun",
            "Shotgun",
            "semi-automatic",
            "pellet",
            44,
            13,
            90,
            1.75
        ),

        ak47: defineWeapon(
            "ak47",
            "AK-47",
            "automatic",
            "bullet",
            46,
            8,
            90,
            2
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
export interface RangedImpactProfile {
    readonly knockbackSpeed: number;

    readonly debrisImpulse: number;
}

export const RANGED_IMPACT_PROFILES:
    Readonly<Record<RangedWeaponId, RangedImpactProfile>> =
    Object.freeze({
        glock: Object.freeze({
            knockbackSpeed: 240,
            debrisImpulse: 12
        }),

        shotgun: Object.freeze({
            knockbackSpeed: 600,
            debrisImpulse: 12
        }),

        ak47: Object.freeze({
            knockbackSpeed: 180,
            debrisImpulse: 12
        }),

        uzi: Object.freeze({
            knockbackSpeed: 180,
            debrisImpulse: 12
        }),

        minigun: Object.freeze({
            knockbackSpeed: 180,
            debrisImpulse: 12
        }),

        sniper: Object.freeze({
            knockbackSpeed: 750,
            debrisImpulse: 30
        }),

        "potato-gun": Object.freeze({
            knockbackSpeed: 900,
            debrisImpulse: 120
        })
    });

export function getRangedImpactProfile(
    weaponId: RangedWeaponId
): RangedImpactProfile {
    return RANGED_IMPACT_PROFILES[weaponId];
}
/**
 * Minimum time between accepted shots,
 * expressed in seconds.
 *
 * Heavy single-shot weapons automatically
 * reload after each shot.
 */
export const RANGED_RELOAD_SECONDS:
    Readonly<Record<RangedWeaponId, number>> =
    Object.freeze({
        glock: 0.2,

        shotgun: 1,

        ak47: 0.2,

        uzi: 0.2,

        minigun: 0.2,

        sniper: 1.5,

        "potato-gun": 2
    });