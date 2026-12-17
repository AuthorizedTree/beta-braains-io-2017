
/**
 * Shared attachment geometry for held weapons.
 *
 * All distances are expressed in world pixels.
 */
export const WEAPON_ATTACHMENT_CONFIG =
    Object.freeze({
        holdGap: 0,

        rearInset: 6,
    });


/**
 * Distance between the player's center
 * and the rear edge of the held weapon.
 */
export function calculateWeaponAttachmentDistance(
    ownerRadius: number,
): number {
    if (
        !Number.isFinite(ownerRadius) ||
        ownerRadius <= 0
    ) {
        throw new RangeError(
            "Invalid weapon owner radius",
        );
    }

    return Math.max(
        0,

        ownerRadius +
            WEAPON_ATTACHMENT_CONFIG.holdGap -
            WEAPON_ATTACHMENT_CONFIG.rearInset,
    );
}


/**
 * Distance between the player's center
 * and the center of the held weapon.
 */
export function calculateWeaponCenterDistance(
    ownerRadius: number,

    weaponLength: number,
): number {
    if (
        !Number.isFinite(weaponLength) ||
        weaponLength <= 0
    ) {
        throw new RangeError(
            "Invalid weapon length",
        );
    }

    return (
        calculateWeaponAttachmentDistance(
            ownerRadius,
        ) +

        weaponLength / 2
    );
}


/**
 * Distance between the player's center
 * and the forward tip of the held weapon.
 */
export function calculateWeaponTipDistance(
    ownerRadius: number,

    weaponLength: number,
): number {
    if (
        !Number.isFinite(weaponLength) ||
        weaponLength <= 0
    ) {
        throw new RangeError(
            "Invalid weapon length",
        );
    }

    return (
        calculateWeaponAttachmentDistance(
            ownerRadius,
        ) +

        weaponLength
    );
}
