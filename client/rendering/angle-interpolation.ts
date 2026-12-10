
/**
 * Frame-rate-independent angular smoothing
 * for remote player rendering.
 */

const FULL_ROTATION = Math.PI * 2;

// Higher values produce faster rotation.
export const REMOTE_AIM_RESPONSE = 35;

/**
 * Normalize an angle to the range [0, 2PI).
 */
export function normalizeAngle(
    angle: number
): number {
    if (!Number.isFinite(angle)) {
        return 0;
    }

    return (
        (angle % FULL_ROTATION) + FULL_ROTATION
    ) % FULL_ROTATION;
}

/**
 * Calculate the shortest signed angular
 * difference between two directions.
 */
export function shortestAngleDelta(
    current: number,
    target: number
): number {
    const difference =
        normalizeAngle(target) -
        normalizeAngle(current);

    return normalizeAngle(
        difference + Math.PI
    ) - Math.PI;
}

/**
 * Smoothly approach a target angle.
 *
 * deltaSeconds is the elapsed rendering time
 * measured in seconds, not milliseconds.
 */
export function smoothAimAngle(
    current: number,
    target: number,
    deltaSeconds: number,
    response = REMOTE_AIM_RESPONSE
): number {
    if (!Number.isFinite(target)) {
        return normalizeAngle(current);
    }

    if (!Number.isFinite(current)) {
        return normalizeAngle(target);
    }

    if (
        !Number.isFinite(deltaSeconds) ||
        deltaSeconds <= 0 ||
        !Number.isFinite(response) ||
        response <= 0
    ) {
        return normalizeAngle(current);
    }

    const difference = shortestAngleDelta(
        current,
        target
    );

    // Frame-rate-independent smoothing factor.
    const alpha =
        1 - Math.exp(-response * deltaSeconds);

    return normalizeAngle(
        current + difference * alpha
    );
}
