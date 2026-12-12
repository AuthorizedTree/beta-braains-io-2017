import type {
    InfectionResult
} from "./player-infection.ts";

/**
 * Limit retained infection events so
 * development rooms cannot grow indefinitely.
 */
export const MAX_RECENT_INFECTIONS = 64;

export interface InfectionHistory {
    total: number;

    recent: InfectionResult[];
}

/**
 * Initialize independent infection history.
 */
export function createInfectionHistory():
    InfectionHistory {
    return {
        total: 0,

        recent: []
    };
}

/**
 * Record successful authoritative infections.
 *
 * Call once per resolved infection batch.
 */
export function recordInfectionResults(
    history: InfectionHistory,

    results: readonly InfectionResult[]
): void {
    if (results.length === 0) {
        return;
    }

    history.total += results.length;

    for (const result of results) {
        history.recent.push({
            ...result
        });
    }

    const excess =
        history.recent.length -
        MAX_RECENT_INFECTIONS;

    if (excess > 0) {
        history.recent.splice(
            0,
            excess
        );
    }
}

/**
 * Create an independent read-only observation
 * of the current infection history.
 */
export function createInfectionHistorySnapshot(
    history: InfectionHistory
): InfectionHistory {
    return {
        total: history.total,

        recent: history.recent.map(
            result => ({
                ...result
            })
        )
    };
}