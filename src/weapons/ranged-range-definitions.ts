import {
    getRangedWeaponDefinition,

    type RangedWeaponId

} from "./ranged-definitions.ts";

/**
 * Maximum weapon range measured
 * in world pixels.
 */
export const RANGED_WEAPON_RANGES:
    Readonly<Record<RangedWeaponId, number>> =
    Object.freeze({
        glock: 3000,

        shotgun: 3000,

        ak47: 3000,

        uzi: 3000,

        minigun: 3000,

        sniper: 1800,

        "potato-gun": 3000
    });

export function getRangedWeaponRange(
    weaponId: unknown
): number {
    const definition =
        getRangedWeaponDefinition(
            weaponId
        );

    return RANGED_WEAPON_RANGES[
        definition.id
    ];
}