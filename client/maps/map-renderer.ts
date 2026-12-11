import {
    shouldDrawCachedMapObject
} from "./cached-object-policy.ts";

import type {
    LoadedMap,
    TileLayer,
    ObjectLayer
} from "./types";

import {
    resolveTile,
    type ResolvedTile
} from "./tile-resolver";

function drawTile(
    ctx: CanvasRenderingContext2D,
    tile: ResolvedTile,
    x: number,
    y: number,
    width: number,
    height: number
): void {
    ctx.save();

    ctx.translate(
        x + width / 2,
        y + height / 2
    );

    ctx.scale(
        width * (tile.flipHorizontal ? -1 : 1),
        height * (tile.flipVertical ? -1 : 1)
    );

    if (tile.flipDiagonal) {
        ctx.transform(0, 1, 1, 0, 0, 0);
    }

    ctx.drawImage(
        tile.tileset.texture,
        tile.sourceX,
        tile.sourceY,
        tile.sourceWidth,
        tile.sourceHeight,
        -0.5,
        -0.5,
        1,
        1
    );

    ctx.restore();
}

function drawTileLayer(
    ctx: CanvasRenderingContext2D,
    map: LoadedMap,
    layer: TileLayer
): void {
    const tileWidth = map.data.tilewidth;
    const tileHeight = map.data.tileheight;

    layer.data.forEach((rawGid, index) => {
        if (rawGid === 0) {
            return;
        }

        const tile = resolveTile(
            rawGid,
            map.tilesets
        );

        if (!tile) {
            return;
        }

        const column = index % layer.width;
        const row = Math.floor(index / layer.width);

        const width = tile.flipDiagonal
            ? tile.sourceHeight
            : tile.sourceWidth;

        const height = tile.flipDiagonal
            ? tile.sourceWidth
            : tile.sourceHeight;

        const x = column * tileWidth;
        const y = (row + 1) * tileHeight - height;

        drawTile(
            ctx,
            tile,
            x,
            y,
            width,
            height
        );
    });
}


function drawObjectLayer(
    ctx: CanvasRenderingContext2D,
    map: LoadedMap,
    layer: ObjectLayer,
    excludedObjectIds: ReadonlySet<number>
): void {
    const objects = [...layer.objects];

    if (layer.draworder !== "index") {
        objects.sort((a, b) => a.y - b.y);
    }

    for (const object of objects) {

        // NEW: Skip runtime-managed environmental objects.
        if (
            !shouldDrawCachedMapObject(
                object,
                excludedObjectIds
            )
        ) {
            continue;
        }

        if (
            object.visible === false ||
            !object.gid
        ) {
            continue;
        }

        const tile = resolveTile(
            object.gid,
            map.tilesets
        );

        if (!tile) {
            continue;
        }

        ctx.save();

        ctx.translate(object.x, object.y);

        ctx.rotate(
            (object.rotation ?? 0) *
            Math.PI / 180
        );

        drawTile(
            ctx,
            tile,
            0,
            -object.height,
            object.width,
            object.height
        );

        ctx.restore();
    }
}


export function renderMap(
    ctx: CanvasRenderingContext2D,
    map: LoadedMap,
    excludedObjectIds: ReadonlySet<number> = new Set()
): void {
    ctx.save();

    ctx.imageSmoothingEnabled = false;

    for (const layer of map.data.layers) {
        if (layer.visible === false) {
            continue;
        }

        ctx.save();

        ctx.globalAlpha = layer.opacity ?? 1;

        ctx.translate(
            (layer.x ?? 0) * map.data.tilewidth +
                (layer.offsetx ?? 0),

            (layer.y ?? 0) * map.data.tileheight +
                (layer.offsety ?? 0)
        );

        if (layer.type === "tilelayer") {
            drawTileLayer(ctx, map, layer);
        }

        if (layer.type === "objectgroup") {
            // UPDATED: Pass the excluded object IDs.
            drawObjectLayer(
                ctx,
                map,
                layer,
                excludedObjectIds
            );
        }

        ctx.restore();
    }

    ctx.restore();
}


export function createMapCanvas(
    map: LoadedMap,
    excludedObjectIds: ReadonlySet<number> = new Set()
): HTMLCanvasElement {
    const canvas = document.createElement("canvas");

    canvas.width = map.pixelWidth;
    canvas.height = map.pixelHeight;

    const ctx = canvas.getContext("2d");

    if (!ctx) {
        throw new Error(
            "Canvas rendering context unavailable"
        );
    }

    // UPDATED: Forward the excluded object IDs.
    renderMap(
        ctx,
        map,
        excludedObjectIds
    );

    return canvas;
}

