
/**
 * Converts an individual weapon's reload
 * duration into authoritative simulation ticks.
 */
export function calculateIndividualReloadTicks(
    reloadSeconds: number,

    tickRate: number,
): number {
    if (
        !Number.isFinite(reloadSeconds) ||

        reloadSeconds <= 0
    ) {
        throw new RangeError(
            "Invalid individual reload duration",
        );
    }

    if (
        !Number.isSafeInteger(tickRate) ||

        tickRate <= 0
    ) {
        throw new RangeError(
            "Invalid reload tick rate",
        );
    }

    const durationTicks =
        Math.max(
            1,

            Math.ceil(
                reloadSeconds * tickRate,
            ),
        );

    if (
        !Number.isSafeInteger(durationTicks)
    ) {
        throw new RangeError(
            "Invalid individual reload tick duration",
        );
    }

    return durationTicks;
}
