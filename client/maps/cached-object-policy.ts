
/**
 * Determine whether a historical map object
 * should be drawn into the cached map canvas.
 *
 * Only explicitly excluded historical object IDs
 * are omitted from the cached background.
 */
export function shouldDrawCachedMapObject(
    object: {
        id?: number;
    },

    excludedObjectIds: ReadonlySet<number>
): boolean {
    if (object.id === undefined) {
        return true;
    }

    return !excludedObjectIds.has(object.id);
}
