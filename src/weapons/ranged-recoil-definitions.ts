import {
    getRangedWeaponDefinition,

    type RangedWeaponId

} from "./ranged-definitions.ts";

/**
 * Backward velocity added to the shooter
 * after each accepted ranged shot.
 *
 * Shotgun and Minigun values are based
 * on recovered historical item statistics.
 *
 * Exact original recoil units are unknown.
 */
export const RANGED_RECOIL_SPEEDS:
    Readonly<Record<RangedWeaponId, number>> =
    Object.freeze({
        glock: 0,

        shotgun: 30,

        ak47: 0,

        uzi: 0,

        minigun: 8,

        sniper: 0,

        "potato-gun": 0
    });

/**
 * Retrieve the configured recoil velocity.
 */
export function getRangedRecoilSpeed(
    weaponId: unknown
): number {
    const definition =
        getRangedWeaponDefinition(
            weaponId
        );

    return RANGED_RECOIL_SPEEDS[
        definition.id
    ];
}