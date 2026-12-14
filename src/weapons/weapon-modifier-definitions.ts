/**
 * Supported randomized weapon modifiers.
 */
export const WEAPON_MODIFIER_IDS =
    Object.freeze([
        "height",
        "bulletForce",
        "magazine",
        "ammoTotal",
        "reload",
        "fireRate",
        "range",
        "recoil",
        "stunChance",
        "slowChance",
        "speed",
        "stamina"
    ] as const);


/**
 * Supported weapon modifier identifier.
 */
export type WeaponModifierId =
    typeof WEAPON_MODIFIER_IDS[number];

/**
 * Shared immutable modifier metadata.
 */
export interface WeaponModifierDefinition {
    readonly id: WeaponModifierId;

    readonly name: string;

    readonly description: string;
}

function defineModifier(
    id: WeaponModifierId,

    name: string,

    description: string

): WeaponModifierDefinition {

    return Object.freeze({
        id,

        name,

        description
    });
}

/**
 * Immutable modifier metadata registry.
 */
export const WEAPON_MODIFIER_DEFINITIONS:
    Readonly<
        Record<
            WeaponModifierId,
            WeaponModifierDefinition
        >
    > = Object.freeze({

        height:
            defineModifier(
                "height",
                "Height",
                "Modifies physical melee weapon length"
            ),

        bulletForce:
            defineModifier(
                "bulletForce",
                "Bullet Force",
                "Modifies projectile knockback strength"
            ),

        magazine:
            defineModifier(
                "magazine",
                "Magazine",
                "Modifies magazine capacity"
            ),

        ammoTotal:
            defineModifier(
                "ammoTotal",
                "Ammo Total",
                "Modifies starting ammunition reserves"
            ),

        reload:
            defineModifier(
                "reload",
                "Reload",
                "Modifies magazine reload duration"
            ),

        fireRate:
            defineModifier(
                "fireRate",
                "Fire Rate",
                "Modifies the interval between shots"
            ),

        range:
            defineModifier(
                "range",
                "Range",
                "Modifies maximum projectile distance"
            ),

        recoil:
            defineModifier(
                "recoil",
                "Recoil",
                "Modifies shooter recoil strength"
            ),

        stunChance:
            defineModifier(
                "stunChance",
                "Stun Chance",
                "Chance to stun an eligible target"
            ),

        slowChance:
            defineModifier(
                "slowChance",
                "Slow Chance",
                "Chance to slow an eligible target"
            ),

        speed:
            defineModifier(
                "speed",
                "Speed",
                "Modifies player movement speed"
            ),

        stamina:
            defineModifier(
                "stamina",
                "Stamina",
                "Modifies player stamina capacity"
            )
    });

/**
 * Determine whether a value is a supported
 * weapon modifier identifier.
 */
export function isWeaponModifierId(
    value: unknown

): value is WeaponModifierId {

    return (
        typeof value === "string" &&

        Object.hasOwn(
            WEAPON_MODIFIER_DEFINITIONS,
            value
        )
    );
}


/**
 * Retrieve immutable modifier metadata.
 */
export function getWeaponModifierDefinition(
    modifierId: unknown

): WeaponModifierDefinition {

    if (!isWeaponModifierId(modifierId)) {
        throw new Error(
            `Unsupported weapon modifier: ${String(modifierId)}`
        );
    }

    return WEAPON_MODIFIER_DEFINITIONS[
        modifierId
    ];
}