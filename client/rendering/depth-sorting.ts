
/**
 * Beta Braains.io 2017
 *
 * Shared depth sorting for independently
 * rendered players and environmental objects.
 */

export type RenderEntityKind =
    | "environment"
    | "player";

/**
 * One entry in the shared rendering queue.
 */
export interface DepthRenderEntry {
    readonly id: string;

    readonly bodyId: number;

    readonly kind: RenderEntityKind;

    // Vertical position in world pixels.
    readonly y: number;

    // Drawing operation for this entity.
    readonly draw: () => void;
}

/**
 * Compare two entities using their
 * vertical world position.
 */
export function compareRenderDepth(
    a: DepthRenderEntry,
    b: DepthRenderEntry
): number {
    // Entities farther north are drawn first.
    if (a.y !== b.y) {
        return a.y - b.y;
    }

    // At equal depth, draw environmental
    // objects before players.
    if (a.kind !== b.kind) {
        return a.kind === "environment"
            ? -1
            : 1;
    }

    // Preserve deterministic ordering.
    if (a.bodyId !== b.bodyId) {
        return a.bodyId - b.bodyId;
    }

    // Final stable identifier comparison.
    if (a.id < b.id) {
        return -1;
    }

    if (a.id > b.id) {
        return 1;
    }

    return 0;
}

/**
 * Return a new depth-sorted collection.
 *
 * Invalid render positions are ignored.
 * The original collection remains unchanged.
 */
export function sortDepthEntries(
    entries: readonly DepthRenderEntry[]
): DepthRenderEntry[] {
    return entries
        .filter(entry =>
            Number.isFinite(entry.y) &&
            Number.isSafeInteger(entry.bodyId) &&
            entry.bodyId >= 0
        )
        .sort(compareRenderDepth);
}

/**
 * Draw every valid entity in depth order.
 */
export function drawDepthSorted(
    entries: readonly DepthRenderEntry[]
): void {
    const orderedEntries =
        sortDepthEntries(entries);

    for (const entry of orderedEntries) {
        entry.draw();
    }
}
