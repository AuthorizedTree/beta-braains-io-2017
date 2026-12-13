import {
    getRangedWeaponDefinition,

    type RangedWeaponId

} from "./ranged-definitions.ts";

/**
 * Default ammunition configuration
 * for an individual ranged weapon.
 */
export interface RangedAmmunitionProfile {
    readonly magazineCapacity: number;

    readonly startingReserveAmmo: number;

    readonly reloadSeconds: number;
}

/**
 * Create an immutable and validated
 * ammunition configuration.
 */
function defineAmmunitionProfile(
    magazineCapacity: number,

    startingReserveAmmo: number,

    reloadSeconds: number

): RangedAmmunitionProfile {
    if (
        !Number.isSafeInteger(magazineCapacity) ||
        magazineCapacity <= 0
    ) {
        throw new Error(
            "Invalid weapon magazine capacity"
        );
    }

    if (
        !Number.isSafeInteger(startingReserveAmmo) ||
        startingReserveAmmo < 0
    ) {
        throw new Error(
            "Invalid starting reserve ammunition"
        );
    }

    if (
        !Number.isFinite(reloadSeconds) ||
        reloadSeconds <= 0
    ) {
        throw new Error(
            "Invalid weapon reload duration"
        );
    }

    return Object.freeze({
        magazineCapacity,

        startingReserveAmmo,

        reloadSeconds
    });
}

/**
 * Provisional default ammunition profiles.
 *
 * Historical item statistics are documented
 * separately from these development defaults.
 */
export const RANGED_AMMUNITION_PROFILES:
    Readonly<
        Record<
            RangedWeaponId,
            RangedAmmunitionProfile
        >
    > = Object.freeze({
        glock:
            defineAmmunitionProfile(
                20,
                60,
                2
            ),

        shotgun:
            defineAmmunitionProfile(
                8,
                28,
                2.5
            ),

        ak47:
            defineAmmunitionProfile(
                30,
                90,
                2.8
            ),

        uzi:
            defineAmmunitionProfile(
                35,
                96,
                2.35
            ),

        minigun:
            defineAmmunitionProfile(
                100,
                300,
                4.5
            ),

        sniper:
            defineAmmunitionProfile(
                15,
                40,
                3.17
            ),

        "potato-gun":
            defineAmmunitionProfile(
                8,
                34,
                3
            )
    });

/**
 * Retrieve the default ammunition profile
 * for a supported ranged weapon.
 */
export function getRangedAmmunitionProfile(
    weaponId: unknown

): RangedAmmunitionProfile {
    const definition =
        getRangedWeaponDefinition(
            weaponId
        );

    return RANGED_AMMUNITION_PROFILES[
        definition.id
    ];
}