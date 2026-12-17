
/**
 * Reference speed used by positive recoil modifiers
 * on weapons that have no inherent base recoil.
 *
 * Expressed in world pixels per second.
 */

export const MAX_RECOIL_BONUS_PERCENT = 1000;

export const MAX_ADDITIONAL_RECOIL_SPEED = 100;

/**
 * Calculate the effective recoil speed of an
 * individual ranged weapon.
 */
/**
 * Calculate the effective recoil speed of an
 * individual ranged weapon.
 *
 * Every ranged weapon receives the same absolute
 * recoil bonus for an identical modifier percentage,
 * regardless of its original base recoil speed.
 *
 * A maximum modifier of 1000% grants an additional
 * 100 recoil speed.
 */
export function calculateIndividualRecoilSpeed(
    baseRecoilSpeed: number,

    recoilBonusPercent: number,
): number {
    if (
        !Number.isFinite(baseRecoilSpeed) ||

        baseRecoilSpeed < 0
    ) {
        throw new RangeError(
            "Invalid base recoil speed",
        );
    }

    if (
        !Number.isFinite(recoilBonusPercent) ||

        recoilBonusPercent < 0
    ) {
        throw new RangeError(
            "Invalid recoil bonus percentage",
        );
    }

    // Preserve original recoil for weapons
    // without a recoil modifier.
    if (recoilBonusPercent === 0) {
        return baseRecoilSpeed;
    }

    // Prevent modifiers from exceeding the
    // maximum supported recoil bonus.
    const boundedBonusPercent =
        Math.min(
            recoilBonusPercent,

            MAX_RECOIL_BONUS_PERCENT,
        );

    // Convert the modifier percentage into
    // a universal additive recoil bonus.
    const additionalRecoilSpeed =
        (
            boundedBonusPercent /
            MAX_RECOIL_BONUS_PERCENT
        ) *
        MAX_ADDITIONAL_RECOIL_SPEED;

    return (
        baseRecoilSpeed +
        additionalRecoilSpeed
    );
}
