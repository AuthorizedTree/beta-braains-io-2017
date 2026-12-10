
export const FLIP_HORIZONTAL = 0x80000000;
export const FLIP_VERTICAL = 0x40000000;
export const FLIP_DIAGONAL = 0x20000000;
export const ROTATE_HEX_120 = 0x10000000;

export const GID_MASK = 0x0FFFFFFF;

export function decodeGid(rawGid) {
    if (
        !Number.isInteger(rawGid) ||
        rawGid < 0 ||
        rawGid > 0xFFFFFFFF
    ) {
        throw new Error(`Invalid raw GID: ${rawGid}`);
    }

    const value = rawGid >>> 0;

    return {
        rawGid: value,
        gid: value & GID_MASK,

        flipHorizontal:
            (value & FLIP_HORIZONTAL) !== 0,

        flipVertical:
            (value & FLIP_VERTICAL) !== 0,

        flipDiagonal:
            (value & FLIP_DIAGONAL) !== 0,

        rotateHex120:
            (value & ROTATE_HEX_120) !== 0
    };
}

export function resolveTileset(rawGid, tilesets) {
    const decoded = decodeGid(rawGid);

    if (decoded.gid === 0) {
        return null;
    }

    const tileset = tilesets.find(candidate =>
        decoded.gid >= candidate.firstgid &&
        decoded.gid <
            candidate.firstgid + candidate.tilecount
    );

    if (!tileset) {
        throw new Error(
            `No tileset contains GID ${decoded.gid}`
        );
    }

    const localId = decoded.gid - tileset.firstgid;

    return {
        ...decoded,
        tileset,
        localId
    };
}

export function getTileSourceRect(rawGid, tilesets) {
    const resolved = resolveTileset(rawGid, tilesets);

    if (!resolved) {
        return null;
    }

    const { tileset, localId } = resolved;

    const column = localId % tileset.columns;
    const row = Math.floor(localId / tileset.columns);

    const margin = tileset.margin ?? 0;
    const spacing = tileset.spacing ?? 0;

    return {
        ...resolved,

        sourceX:
            margin + column * (tileset.tilewidth + spacing),

        sourceY:
            margin + row * (tileset.tileheight + spacing),

        sourceWidth: tileset.tilewidth,
        sourceHeight: tileset.tileheight
    };
}
