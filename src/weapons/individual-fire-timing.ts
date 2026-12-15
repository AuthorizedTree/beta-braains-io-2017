
/**
 * Converts an individual weapon's firing
 * interval into authoritative simulation ticks.
 */
export function calculateIndividualFireIntervalTicks(
    fireIntervalMs: number,

    tickRate: number,
): number {
    if (
        !Number.isFinite(fireIntervalMs) ||

        fireIntervalMs <= 0
    ) {
        throw new RangeError(
            "Invalid individual firing interval",
        );
    }

    if (
        !Number.isSafeInteger(tickRate) ||

        tickRate <= 0
    ) {
        throw new RangeError(
            "Invalid firing interval tick rate",
        );
    }

    const intervalTicks =
        Math.max(
            1,

            Math.ceil(
                fireIntervalMs * tickRate / 1000,
            ),
        );

    if (
        !Number.isSafeInteger(intervalTicks)
    ) {
        throw new RangeError(
            "Invalid individual firing interval ticks",
        );
    }

    return intervalTicks;
}
