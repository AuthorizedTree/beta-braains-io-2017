
/**
 * Provisional collision classifications for Fortress V1.
 *
 * Tile IDs are based on the recovered Fortress map
 * and visual inspection of its tilesheet.
 */

const SOLID_WALL_GIDS = new Set<number>([
    6,
    163, 164, 165, 166, 167, 168,
    190, 191, 192, 193, 194, 196,
    224,
    325, 326, 327, 328, 329, 331,
    352, 353, 354, 355, 357,
    493, 494, 495,
    519, 521, 522,
    649, 650, 651, 655,
    676, 677, 678, 681,
    811, 812, 813, 816,
    838, 839, 840, 844
]);

const SOLID_FENCE_GIDS = new Set<number>([
    394, 395, 396,
    420, 421, 423,
    476, 477
]);

export function isSolidFortressTile(
    layerName: string,
    rawGid: number,
    column: number,
    row: number
): boolean {
    // Remove Tiled transformation flags.
    const gid = rawGid & 0x0FFFFFFF;

    if (gid === 0) {
        return false;
    }

    // Temporarily leave the western transport
    // gate open until gate mechanics are added.
    if (
        column >= 5 &&
        column <= 7 &&
        row >= 32 &&
        row <= 36
    ) {
        return false;
    }

    if (layerName === "walls") {
        return (
            SOLID_WALL_GIDS.has(gid) ||
            SOLID_FENCE_GIDS.has(gid)
        );
    }

    if (layerName === "trees") {
        return SOLID_FENCE_GIDS.has(gid);
    }

    return false;
}
