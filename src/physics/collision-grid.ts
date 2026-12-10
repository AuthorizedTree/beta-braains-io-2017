
import {
    isSolidFortressTile
} from "./fortress-collision-rules.ts";

export interface CollisionRectangle {
    x: number;
    y: number;
    width: number;
    height: number;
}

interface CollisionLayer {
    name: string;
    type: string;
    width?: number;
    height?: number;
    data?: number[];
}

interface CollisionMap {
    width: number;
    height: number;
    tilewidth: number;
    tileheight: number;
    layers: CollisionLayer[];
}

export function buildCollisionGrid(
    map: CollisionMap
): boolean[] {
    if (
        !Number.isInteger(map.width) ||
        !Number.isInteger(map.height) ||
        map.width <= 0 ||
        map.height <= 0
    ) {
        throw new Error("Invalid map dimensions");
    }

    const grid = Array<boolean>(
        map.width * map.height
    ).fill(false);

    for (const layerName of ["walls", "trees"]) {
        const layer = map.layers.find(
            candidate =>
                candidate.name === layerName &&
                candidate.type === "tilelayer"
        );

        if (
            !layer ||
            !Array.isArray(layer.data) ||
            layer.width !== map.width ||
            layer.height !== map.height ||
            layer.data.length !== grid.length
        ) {
            throw new Error(
                `Invalid collision layer: ${layerName}`
            );
        }

        for (
            let index = 0;
            index < layer.data.length;
            index++
        ) {
            const column = index % map.width;

            const row = Math.floor(
                index / map.width
            );

            if (
                isSolidFortressTile(
                    layerName,
                    layer.data[index],
                    column,
                    row
                )
            ) {
                grid[index] = true;
            }
        }
    }

    return grid;
}

export function mergeCollisionGrid(
    grid: readonly boolean[],
    columns: number,
    rows: number,
    tileWidth: number,
    tileHeight: number
): CollisionRectangle[] {
    if (
        !Number.isInteger(columns) ||
        !Number.isInteger(rows) ||
        columns <= 0 ||
        rows <= 0 ||
        !Number.isFinite(tileWidth) ||
        !Number.isFinite(tileHeight) ||
        tileWidth <= 0 ||
        tileHeight <= 0 ||
        grid.length !== columns * rows
    ) {
        throw new Error(
            "Invalid collision grid dimensions"
        );
    }

    const rectangles: CollisionRectangle[] = [];

    for (let row = 0; row < rows; row++) {
        let column = 0;

        while (column < columns) {
            const index = row * columns + column;

            if (!grid[index]) {
                column++;
                continue;
            }

            const startColumn = column;

            while (
                column < columns &&
                grid[row * columns + column]
            ) {
                column++;
            }

            rectangles.push({
                x: startColumn * tileWidth,
                y: row * tileHeight,

                width:
                    (column - startColumn) * tileWidth,

                height: tileHeight
            });
        }
    }

    return rectangles;
}

export function circleIntersectsRectangle(
    x: number,
    y: number,
    radius: number,
    rectangle: CollisionRectangle
): boolean {
    const closestX = Math.max(
        rectangle.x,
        Math.min(
            x,
            rectangle.x + rectangle.width
        )
    );

    const closestY = Math.max(
        rectangle.y,
        Math.min(
            y,
            rectangle.y + rectangle.height
        )
    );

    const dx = x - closestX;
    const dy = y - closestY;

    return (
        dx * dx + dy * dy <= radius * radius
    );
}
