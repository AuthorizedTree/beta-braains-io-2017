
export function secondsToTicks(
    seconds: number,
    tickRate = 20
): number {
    if (!Number.isFinite(seconds) || seconds < 0) {
        throw new Error("Invalid duration");
    }

    if (!Number.isInteger(tickRate) || tickRate <= 0) {
        throw new Error("Invalid tick rate");
    }

    return Math.ceil(seconds * tickRate);
}

export function ticksToSeconds(
    ticks: number,
    tickRate = 20
): number {
    if (!Number.isInteger(ticks) || ticks < 0) {
        throw new Error("Invalid tick count");
    }

    if (!Number.isInteger(tickRate) || tickRate <= 0) {
        throw new Error("Invalid tick rate");
    }

    return ticks / tickRate;
}

export function remainingTicks(
    currentTick: number,
    targetTick: number
): number {
    return Math.max(0, targetTick - currentTick);
}
