import {
    getRangedWeaponDefinition,

    type RangedWeaponId

} from "./ranged-definitions.ts";

/**
 * Time between accepted shots, expressed
 * in milliseconds.
 *
 * These are firing intervals, not magazine
 * reload durations.
 */
export const RANGED_FIRE_INTERVAL_MS:
    Readonly<Record<RangedWeaponId, number>> =
    Object.freeze({
        glock: 200,

        shotgun: 1000,

        ak47: 70,

        uzi: 70,

        minigun: 50,

        sniper: 1500,

        "potato-gun": 2000
    });

/**
 * Retrieve the selected weapon's
 * firing interval in milliseconds.
 */
export function getRangedFireIntervalMs(
    weaponId: unknown
): number {
    const definition =
        getRangedWeaponDefinition(
            weaponId
        );

    return RANGED_FIRE_INTERVAL_MS[
        definition.id
    ];
}

/**
 * Calculate the nominal number of
 * accepted shots per second.
 */
export function getRangedRoundsPerSecond(
    weaponId: unknown
): number {
    return (
        1000 /
        getRangedFireIntervalMs(weaponId)
    );
}