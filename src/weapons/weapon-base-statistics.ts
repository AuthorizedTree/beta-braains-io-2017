import {
    getMeleeWeaponDefinition,
    isMeleeWeaponId,
    type MeleeWeaponId
} from "./melee-definitions.ts";

import {
    getRangedWeaponDefinition,
    getRangedImpactProfile,
    isRangedWeaponId,
    type RangedWeaponId
} from "./ranged-definitions.ts";

import {
    getRangedSpreadDegrees
} from "./ranged-accuracy-definitions.ts";

/**
 * Every currently supported weapon.
 */
export type WeaponId =
    | MeleeWeaponId
    | RangedWeaponId;

/**
 * Supported weapon categories.
 */
export type WeaponCategory =
    | "melee"
    | "ranged";

/**
 * Unmodified melee weapon statistics.
 */
export interface NormalMeleeWeaponStatistics {
    readonly weaponId: MeleeWeaponId;

    readonly category: "melee";

    readonly rarity: "normal";

    readonly length: number;

    readonly width: number;

    readonly pushingSpeed: number;

    readonly heightBonus: 0;
}

/**
 * Unmodified ranged weapon statistics.
 *
 * Timing uses seconds for reloading
 * and milliseconds for firing intervals.
 */
export interface NormalRangedWeaponStatistics {
    readonly weaponId: RangedWeaponId;

    readonly category: "ranged";

    readonly rarity: "normal";

    readonly magazineCapacity: number;

    readonly startingReserveAmmo: number;

    readonly reloadSeconds: number;

    readonly fireIntervalMs: number;

    readonly range: number;

    readonly knockbackSpeed: number;

    readonly debrisImpulse: number;

    readonly recoilSpeed: number;

    readonly accuracySpreadDegrees: number;
}

/**
 * Normal statistics for any supported weapon.
 */
export type NormalWeaponStatistics =
    | NormalMeleeWeaponStatistics
    | NormalRangedWeaponStatistics;

/**
 * Create Normal melee statistics from the
 * existing calibrated weapon definition.
 */
function defineNormalMeleeStatistics(
    weaponId: MeleeWeaponId

): NormalMeleeWeaponStatistics {

    const definition =
        getMeleeWeaponDefinition(
            weaponId
        );

    return Object.freeze({
        weaponId,

        category: "melee",

        rarity: "normal",

        length:
            definition.length,

        width:
            definition.width,

        pushingSpeed:
            definition.pushingSpeed,

        heightBonus: 0
    });
}


/**
 * Immutable Normal melee weapon registry.
 */
export const NORMAL_MELEE_WEAPON_STATISTICS:
    Readonly<
        Record<
            MeleeWeaponId,
            NormalMeleeWeaponStatistics
        >
    > = Object.freeze({

        stick:
            defineNormalMeleeStatistics(
                "stick"
            ),

        drumstick:
            defineNormalMeleeStatistics(
                "drumstick"
            ),

        crowbar:
            defineNormalMeleeStatistics(
                "crowbar"
            ),

        bat:
            defineNormalMeleeStatistics(
                "bat"
            ),

        katana:
            defineNormalMeleeStatistics(
                "katana"
            ),

        swordfish:
            defineNormalMeleeStatistics(
                "swordfish"
            )
    });

/**
 * Create an immutable Normal ranged profile.
 */
function defineNormalRangedStatistics(
    weaponId: RangedWeaponId,

    magazineCapacity: number,

    startingReserveAmmo: number,

    reloadSeconds: number,

    fireIntervalMs: number,

    range: number,

    recoilSpeed: number

): NormalRangedWeaponStatistics {

    const impact =
        getRangedImpactProfile(
            weaponId
        );

    return Object.freeze({
        weaponId,

        category: "ranged",

        rarity: "normal",

        magazineCapacity,

        startingReserveAmmo,

        reloadSeconds,

        fireIntervalMs,

        range,

        knockbackSpeed:
            impact.knockbackSpeed,

        debrisImpulse:
            impact.debrisImpulse,

        recoilSpeed,

        accuracySpreadDegrees:
            getRangedSpreadDegrees(
                weaponId
            )
    });
}

/**
 * Immutable Normal ranged weapon statistics.
 *
 * Historical values are used where available.
 * Unconfirmed values remain provisional.
 */
export const NORMAL_RANGED_WEAPON_STATISTICS:
    Readonly<
        Record<
            RangedWeaponId,
            NormalRangedWeaponStatistics
        >
    > = Object.freeze({

        glock:
            defineNormalRangedStatistics(
                "glock",

                20,     // Magazine
                60,     // Reserve
                2.00,   // Reload seconds
                140,    // Fire interval ms
                700,    // Range
                0       // Recoil
            ),

        shotgun:
            defineNormalRangedStatistics(
                "shotgun",

                8,
                24,
                2.50,
                1200,
                300,
                30
            ),

        ak47:
            defineNormalRangedStatistics(
                "ak47",

                30,
                90,
                2.80,
                70,
                1300,
                0
            ),

        uzi:
            defineNormalRangedStatistics(
                "uzi",

                32,
                96,
                2.50,
                45,
                500,
                0
            ),

        minigun:
            defineNormalRangedStatistics(
                "minigun",

                100,
                300,
                4.50,
                100,
                1300,
                8
            ),

        sniper:
            defineNormalRangedStatistics(
                "sniper",

                12,
                36,
                3.70,
                1900,
                1800,
                0
            ),

        "potato-gun":
            defineNormalRangedStatistics(
                "potato-gun",

                8,
                30,
                3.00,
                1400,
                3000,
                0
            )
    });

/**
 * Validate a melee or ranged weapon ID.
 */
export function isWeaponId(
    value: unknown

): value is WeaponId {

    return (
        isMeleeWeaponId(value) ||

        isRangedWeaponId(value)
    );
}

/**
 * Retrieve immutable Normal melee statistics.
 */
export function getNormalMeleeWeaponStatistics(
    weaponId: unknown

): NormalMeleeWeaponStatistics {

    if (!isMeleeWeaponId(weaponId)) {
        throw new Error(
            `Unsupported melee weapon: ${String(weaponId)}`
        );
    }

    return NORMAL_MELEE_WEAPON_STATISTICS[
        weaponId
    ];
}

/**
 * Retrieve immutable Normal ranged statistics.
 */
export function getNormalRangedWeaponStatistics(
    weaponId: unknown

): NormalRangedWeaponStatistics {

    const definition =
        getRangedWeaponDefinition(
            weaponId
        );

    return NORMAL_RANGED_WEAPON_STATISTICS[
        definition.id
    ];
}

/**
 * Retrieve Normal statistics for any
 * supported weapon.
 */
export function getNormalWeaponStatistics(
    weaponId: unknown

): NormalWeaponStatistics {

    if (isMeleeWeaponId(weaponId)) {
        return getNormalMeleeWeaponStatistics(
            weaponId
        );
    }

    if (isRangedWeaponId(weaponId)) {
        return getNormalRangedWeaponStatistics(
            weaponId
        );
    }

    throw new Error(
        `Unsupported weapon: ${String(weaponId)}`
    );
}