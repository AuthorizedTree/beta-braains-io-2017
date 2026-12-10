
/**
 * Calculates the player's facing direction.
 *
 * 0 = right
 * PI / 2 = down
 * PI = left
 * -PI / 2 = up
 */

export function calculateFacingAngle(
    movement: readonly [number, number],
    previousAngle = 0
): number {
    const fallback = Number.isFinite(previousAngle)
        ? previousAngle
        : 0;

    const [x, y] = movement;

    if (
        !Number.isFinite(x) ||
        !Number.isFinite(y)
    ) {
        return fallback;
    }

    // Preserve direction when stationary.
    if (x === 0 && y === 0) {
        return fallback;
    }

    return Math.atan2(y, x);
}
