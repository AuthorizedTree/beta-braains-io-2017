
import type { LoadedTileset } from "./types";

export function resolveTile(
    rawGid: number,
    tilesets: LoadedTileset[]
) {
    const gid = rawGid & 0x0FFFFFFF;

    if (gid === 0) {
        return null;
    }

    const tileset = tilesets.find(candidate =>
        gid >= candidate.firstgid &&
        gid < candidate.firstgid + candidate.tilecount
    );

    if (!tileset) {
        throw new Error(`Unresolved tile GID: ${gid}`);
    }

    const localId = gid - tileset.firstgid;

    const column = localId % tileset.columns;
    const row = Math.floor(localId / tileset.columns);

    const margin = tileset.margin ?? 0;
    const spacing = tileset.spacing ?? 0;

    return {
        gid,
        tileset,

        sourceX:
            margin + column * (tileset.tilewidth + spacing),

        sourceY:
            margin + row * (tileset.tileheight + spacing),

        sourceWidth: tileset.tilewidth,
        sourceHeight: tileset.tileheight,

        flipHorizontal:
            (rawGid & 0x80000000) !== 0,

        flipVertical:
            (rawGid & 0x40000000) !== 0,

        flipDiagonal:
            (rawGid & 0x20000000) !== 0
    };
}

export type ResolvedTile = NonNullable<
    ReturnType<typeof resolveTile>
>;
