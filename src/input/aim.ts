
/**
 * Shared deterministic aiming utilities.
 *
 * Angle conventions:
 *
 * 0       = right
 * PI / 2  = down
 * PI      = left
 * -PI / 2 = up
 */

export const FULL_ROTATION = Math.PI * 2;

export const AIM_RESOLUTION = 65536;

interface AimPoint {
    readonly x: number;
    readonly y: number;
}

export function calculateAimAngle(
    origin: AimPoint,
    target: AimPoint,
    previousAngle = 0
): number {
    const fallback = Number.isFinite(previousAngle)
        ? previousAngle
        : 0;

    const dx = target.x - origin.x;
    const dy = target.y - origin.y;

    if (
        !Number.isFinite(dx) ||
        !Number.isFinite(dy)
    ) {
        return fallback;
    }

    // Preserve orientation when the cursor
    // is directly over the player.
    if (dx === 0 && dy === 0) {
        return fallback;
    }

    return Math.atan2(dy, dx);
}

export function encodeAimAngle(
    angle: number
): number {
    if (!Number.isFinite(angle)) {
        return 0;
    }

    const normalized =
        ((angle % FULL_ROTATION) + FULL_ROTATION) %
        FULL_ROTATION;

    return Math.round(
        normalized /
        FULL_ROTATION *
        AIM_RESOLUTION
    ) % AIM_RESOLUTION;
}

export function decodeAimAngle(
    encoded: number
): number {
    if (
        !Number.isInteger(encoded) ||
        encoded < 0 ||
        encoded >= AIM_RESOLUTION
    ) {
        return 0;
    }

    return encoded /
        AIM_RESOLUTION *
        FULL_ROTATION;
}
