
export interface WorldPoint {
    readonly x: number;
    readonly y: number;
}

export interface WorldSize {
    readonly width: number;
    readonly height: number;
    readonly tileSize: number;
}

export const FORTRESS_LAYOUT = {
    mapId: "fortress-v1",

    world: {
        width: 3200,
        height: 3200,
        tileSize: 64
    },

    // Provisional development spawn positions.
    playerSpawns: [
        { x: 1568, y: 1952 },
        { x: 1632, y: 1952 },
        { x: 1568, y: 2016 },
        { x: 1632, y: 2016 }
    ],

    transportation: {
        truckStop: {
            x: 689,
            y: 2207
        },

        // Temporary interaction radius in world pixels.
        interactionRadius: 96,

        // Truck should not be permanently present.
        dynamic: true
    }
} as const;

export function isInsideWorld(
    point: WorldPoint,
    world: WorldSize = FORTRESS_LAYOUT.world
): boolean {
    return (
        Number.isFinite(point.x) &&
        Number.isFinite(point.y) &&
        point.x >= 0 &&
        point.y >= 0 &&
        point.x < world.width &&
        point.y < world.height
    );
}

export function worldToTile(
    point: WorldPoint,
    tileSize = FORTRESS_LAYOUT.world.tileSize
): WorldPoint {
    return {
        x: Math.floor(point.x / tileSize),
        y: Math.floor(point.y / tileSize)
    };
}

export function tileToWorldCenter(
    column: number,
    row: number,
    tileSize = FORTRESS_LAYOUT.world.tileSize
): WorldPoint {
    return {
        x: column * tileSize + tileSize / 2,
        y: row * tileSize + tileSize / 2
    };
}

export interface FortressLayout {
    readonly mapId: string;
    readonly world: WorldSize;
    readonly playerSpawns: readonly WorldPoint[];

    readonly transportation: {
        readonly truckStop: WorldPoint;
        readonly interactionRadius: number;
        readonly dynamic: boolean;
    };
}

export interface LayoutMap {
    width: number;
    height: number;
    tilewidth: number;
    tileheight: number;
    orientation: string;

    layers: readonly {
        name: string;
        type: string;
        width?: number;
        height?: number;
        data?: readonly number[];
    }[];
}

export function validateFortressLayout(
    map: LayoutMap,
    layout: FortressLayout = FORTRESS_LAYOUT
): void {
    const { world } = layout;

    if (
        map.orientation !== "orthogonal" ||
        map.width * map.tilewidth !== world.width ||
        map.height * map.tileheight !== world.height ||
        map.tilewidth !== world.tileSize ||
        map.tileheight !== world.tileSize
    ) {
        throw new Error("Fortress world dimensions mismatch");
    }

    function getLayerData(name: string): readonly number[] {
        const layer = map.layers.find(
            candidate =>
                candidate.name === name &&
                candidate.type === "tilelayer"
        );

        if (
            !layer ||
            !Array.isArray(layer.data) ||
            layer.width !== map.width ||
            layer.height !== map.height ||
            layer.data.length !== map.width * map.height
        ) {
            throw new Error(`Invalid map layer: ${name}`);
        }

        return layer.data;
    }

    const floor = getLayerData("floor");
    const walls = getLayerData("walls");
    const trees = getLayerData("trees");

    function validatePoint(
        label: string,
        point: WorldPoint
    ): void {
        if (!isInsideWorld(point, world)) {
            throw new Error(`${label}: outside world bounds`);
        }

        const column = Math.floor(point.x / map.tilewidth);
        const row = Math.floor(point.y / map.tileheight);

        const index = row * map.width + column;

        if (floor[index] === 0) {
            throw new Error(`${label}: missing floor`);
        }

        if (walls[index] !== 0) {
            throw new Error(`${label}: intersects wall tile`);
        }

        if (trees[index] !== 0) {
            throw new Error(`${label}: intersects tree tile`);
        }
    }

    if (layout.playerSpawns.length === 0) {
        throw new Error("No player spawn positions");
    }

    const occupiedSpawns = new Set<string>();

    layout.playerSpawns.forEach((point, index) => {
        validatePoint(`Spawn ${index + 1}`, point);

        const key = `${point.x},${point.y}`;

        if (occupiedSpawns.has(key)) {
            throw new Error("Duplicate spawn position");
        }

        occupiedSpawns.add(key);
    });

    validatePoint(
        "Truck stop",
        layout.transportation.truckStop
    );

    const radius =
        layout.transportation.interactionRadius;

    if (!Number.isFinite(radius) || radius <= 0) {
        throw new Error("Invalid truck interaction radius");
    }
}
