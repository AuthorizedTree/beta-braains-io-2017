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
        glock: 700,

        shotgun: 300,

        ak47: 1300,

        uzi: 995,

        minigun: 1300,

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