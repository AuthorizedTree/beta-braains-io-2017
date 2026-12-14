import {
    getRangedWeaponDefinition,
    type RangedWeaponId
} from "./ranged-definitions.ts";

/**
 * Maximum additional angular deviation
 * from the intended projectile direction.
 *
 * All values are measured in degrees.
 */
export const RANGED_ACCURACY_SPREAD:
    Readonly<Record<RangedWeaponId, number>> =
    Object.freeze({
        glock: 2,

        shotgun: 2,

        ak47: 3,

        uzi: 5,

        minigun: 4,

        sniper: 0,

        "potato-gun": 0
    });

/**
 * Retrieve a weapon's maximum
 * additional angular deviation.
 */
export function getRangedSpreadDegrees(
    weaponId: unknown
): number {
    const definition =
        getRangedWeaponDefinition(
            weaponId
        );

    return RANGED_ACCURACY_SPREAD[
        definition.id
    ];
}

/**
 * Calculate deterministic projectile spread.
 *
 * Identical simulation ticks and projectile
 * IDs always produce identical offsets.
 */
export function calculateRangedSpreadOffset(
    weaponId: RangedWeaponId,

    tick: number,

    projectileId: number

): number {
    if (
        !Number.isSafeInteger(tick) ||
        tick < 0 ||
        !Number.isSafeInteger(projectileId) ||
        projectileId < 0
    ) {
        throw new Error(
            "Invalid projectile accuracy seed"
        );
    }

    const maximumSpread =
        getRangedSpreadDegrees(
            weaponId
        );

    // Precision weapons do not receive spread.
    if (maximumSpread === 0) {
        return 0;
    }

    // Combine synchronized simulation values
    // into a deterministic integer hash.
    let hash = (
        Math.imul(
            tick + 1,
            0x9e3779b1
        ) ^
        Math.imul(
            projectileId + 1,
            0x85ebca6b
        )
    ) >>> 0;

    // Mix the bits to produce varied offsets.
    hash = Math.imul(
        hash ^ (hash >>> 16),
        0x7feb352d
    ) >>> 0;

    hash = Math.imul(
        hash ^ (hash >>> 15),
        0x846ca68b
    ) >>> 0;

    hash = (
        hash ^ (hash >>> 16)
    ) >>> 0;

    // Convert to a value between -1 and +1.
    const normalized =
        ((hash + 0.5) / 4294967296) *
        2 - 1;

    return normalized * maximumSpread;
}