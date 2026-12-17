import assert from "node:assert/strict";

import {
    readFileSync,
    mkdirSync,
    writeFileSync,
} from "node:fs";

import {
    dirname,
} from "node:path";


// Run from the project root.
// Optional arguments:
// 1. Source JSON path
// 2. Player clearance radius in pixels

const source =
    process.argv[2] ??
    "maps/original/Fortess_mapver2.json";

const radius =
    Number(process.argv[3] ?? 30);

assert.ok(
    Number.isFinite(radius) &&
    radius > 0 &&
    radius < 32,

    "Expected clearance radius > 0 and < 32 px; " +
    "larger players need wider spawn spacing",
);


// --------------------------------------------------
// Load and validate the original Fortress V2 map
// --------------------------------------------------

const map = JSON.parse(
    readFileSync(
        source,
        "utf8",
    ).replace(/^\uFEFF/, ""),
);

const {
    width: W,
    height: H,
    tilewidth: T,
} = map;

assert.equal(W, 50);
assert.equal(H, 50);

assert.equal(T, 64);
assert.equal(map.tileheight, T);

assert.equal(
    map.orientation,
    "orthogonal",
);

assert.equal(
    map.tilesets.length,
    1,
);

const atlas = map.tilesets[0];

assert.equal(atlas.firstgid, 1);
assert.equal(atlas.columns, 40);

assert.equal(atlas.tilecount, 3080);

assert.equal(atlas.imagewidth, 2560);
assert.equal(atlas.imageheight, 4928);


// --------------------------------------------------
// Load and validate map layers
// --------------------------------------------------

const layers = {};

for (const name of [
    "floor",
    "walls",
    "floor2",
    "trees",
]) {
    const layer =
        map.layers.find(
            layer =>
                layer.name.toLowerCase() === name,
        );

    assert.ok(
        layer && Array.isArray(layer.data),

        `Missing layer: ${name}`,
    );

    assert.equal(
        layer.data.length,
        W * H,
    );

    for (const gid of layer.data) {
        assert.ok(
            Number.isInteger(gid) &&
            gid >= 0 &&
            gid <= atlas.tilecount,

            `Unexpected GID in ${name}: ${gid}; ` +
            `review flip flags or atlas`,
        );
    }

    layers[name] = layer.data;
}


// --------------------------------------------------
// Fortress V2 provisional collision classification
// --------------------------------------------------

// First-pass full-cell collision candidates,
// manually classified from the Fortress V2 atlas.
//
// These are NOT verified historical hitboxes.
// Do not activate in sim.ts yet.

const WALL_GIDS = new Set([
    2, 3, 41, 42, 43, 46, 47, 127,

    241, 242, 243, 244, 245, 246,

    281, 282, 283, 284, 285, 287, 328,

    481, 482, 483, 484, 485, 487,

    521, 522, 523, 524, 525, 526,

    721, 722, 723, 726, 727, 728, 729,

    761, 762, 763, 766, 767, 768, 769,

    801, 802, 805, 806,

    841, 842, 845, 846,

    883, 884, 923, 924,

    961, 962, 963,

    1001, 1002, 1003, 1006,

    1201, 1202, 1203, 1206,

    1241, 1242, 1243, 1247,
]);


const FENCE_GIDS = new Set([
    574,
    575,
    576,
    577,
    578,

    614,
    615,
    616,
    618,

    697,
    698,
]);


// Provisional closed transportation gate.
// Truck passage will be refined later.

const GATE_GIDS = new Set([
    971,
]);


// Construct the static collision grid.

const solid =
    layers.walls.map(
        (gid, index) =>
            WALL_GIDS.has(gid) ||

            FENCE_GIDS.has(gid) ||

            GATE_GIDS.has(gid) ||

            FENCE_GIDS.has(
                layers.trees[index],
            ),
    );


// --------------------------------------------------
// Deterministic collision rectangle merging
// --------------------------------------------------

// Merge neighboring solid tiles into larger
// rectangular physics fixtures.
//
// Coordinates are expressed in world pixels.

const used =
    Array(W * H).fill(false);

const rectangles = [];

for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
        const index =
            y * W + x;

        if (
            !solid[index] ||
            used[index]
        ) {
            continue;
        }

        // Extend horizontally.

        let width = 1;

        while (
            x + width < W &&

            solid[index + width] &&

            !used[index + width]
        ) {
            width++;
        }

        // Extend vertically while every tile
        // in the horizontal run remains available.

        let height = 1;

        while (
            y + height < H &&

            Array.from(
                {
                    length: width,
                },

                (_, dx) =>
                    (y + height) * W +
                    x +
                    dx,
            ).every(
                cell =>
                    solid[cell] &&
                    !used[cell],
            )
        ) {
            height++;
        }

        // Mark all merged tiles as processed.

        for (
            let dy = 0;
            dy < height;
            dy++
        ) {
            for (
                let dx = 0;
                dx < width;
                dx++
            ) {
                used[
                    (y + dy) * W +
                    x +
                    dx
                ] = true;
            }
        }

        rectangles.push({
            x: x * T,

            y: y * T,

            width: width * T,

            height: height * T,
        });
    }
}


// Confirm that rectangle merging preserves
// the original selected solid collision cells.

assert.deepEqual(
    used,
    solid,

    "Rectangle coverage mismatch",
);


// --------------------------------------------------
// Coordinate and collision clearance helpers
// --------------------------------------------------

function center(
    tileX,
    tileY,
) {
    return {
        x: (tileX + 0.5) * T,

        y: (tileY + 0.5) * T,
    };
}


function circleClear(
    point,
    r,
    boxes,
) {
    // Ensure the entire player collision circle
    // remains within the world boundaries.

    if (
        point.x - r < 0 ||

        point.y - r < 0 ||

        point.x + r > W * T ||

        point.y + r > H * T
    ) {
        return false;
    }

    // Circle-versus-rectangle collision detection.

    return boxes.every(box => {
        const closestX =
            Math.max(
                box.x,

                Math.min(
                    point.x,

                    box.x + box.width,
                ),
            );

        const closestY =
            Math.max(
                box.y,

                Math.min(
                    point.y,

                    box.y + box.height,
                ),
            );

        return Math.hypot(
            point.x - closestX,

            point.y - closestY,
        ) > r;
    });
}


// --------------------------------------------------
// Conservative environmental occupancy grid
// --------------------------------------------------

// Unclassified overlay objects are treated as
// occupied for spawn validation.
//
// This does NOT make those objects permanent
// static walls in the runtime simulation.

const occupied = [];

for (
    let index = 0;
    index < W * H;
    index++
) {
    if (
        layers.walls[index] ||

        layers.floor2[index] ||

        layers.trees[index]
    ) {
        occupied.push({
            x:
                (index % W) * T,

            y:
                Math.floor(index / W) * T,

            width: T,

            height: T,
        });
    }
}


// --------------------------------------------------
// Generate 32 multiplayer spawn locations
// --------------------------------------------------

// Spawn region:
//
// Tile X: 21 through 28
// Tile Y: 26 through 29
//
// 8 columns × 4 rows = 32 players

const spawns = [];

for (
    let y = 26;
    y <= 29;
    y++
) {
    for (
        let x = 21;
        x <= 28;
        x++
    ) {
        const point =
            center(x, y);

        // Ensure the spawn has a valid floor.

        assert.ok(
            layers.floor[y * W + x] !== 0,

            `Missing spawn floor at ${x},${y}`,
        );

        // Check static wall clearance.

        assert.ok(
            circleClear(
                point,
                radius,
                rectangles,
            ),

            `Spawn intersects wall: ${x},${y}`,
        );

        // Check all environmental overlays.

        assert.ok(
            circleClear(
                point,
                radius,
                occupied,
            ),

            `Spawn intersects overlay: ${x},${y}`,
        );

        // Check that players do not overlap
        // neighboring spawn positions.

        assert.ok(
            spawns.every(
                previous =>
                    Math.hypot(
                        previous.x - point.x,

                        previous.y - point.y,
                    ) > 2 * radius,
            ),

            `Spawn overlaps another player: ${x},${y}`,
        );

        spawns.push(point);
    }
}

assert.equal(
    spawns.length,
    32,
);


// --------------------------------------------------
// Fortress V2 truck coordinates
// --------------------------------------------------

// The truck artwork occupies approximately
// columns 7 through 10 and rows 33 through 35.
//
// The artwork center is not a player spawn.

const truck = {
    x: 9 * T,

    y: 34.5 * T,
};


// Accessible player approach position.

const truckApproach =
    center(12, 34);


// Validate the approach position.

assert.ok(
    circleClear(
        truckApproach,
        radius,
        occupied,
    ),

    "Truck approach obstructed",
);

assert.ok(
    circleClear(
        truckApproach,
        radius,
        rectangles,
    ),

    "Truck approach intersects wall",
);


// --------------------------------------------------
// Validate paths between spawns and truck
// --------------------------------------------------

// Construct a conservative walkability grid.
//
// Every clear tile must contain a floor and
// provide sufficient player collision clearance.

const clear =
    Array.from(
        {
            length: W * H,
        },

        (_, index) =>
            layers.floor[index] !== 0 &&

            circleClear(
                center(
                    index % W,

                    Math.floor(index / W),
                ),

                radius,

                occupied,
            ),
    );


// Breadth-first search from the truck approach.

const start =
    34 * W + 12;

const seen =
    new Set([start]);

const queue = [
    start,
];

for (
    let head = 0;
    head < queue.length;
    head++
) {
    const index =
        queue[head];

    const x =
        index % W;

    const y =
        Math.floor(index / W);

    const neighbors = [
        [x - 1, y],

        [x + 1, y],

        [x, y - 1],

        [x, y + 1],
    ];

    for (const [nx, ny] of neighbors) {
        // Reject out-of-bounds neighbors.

        if (
            nx < 0 ||

            ny < 0 ||

            nx >= W ||

            ny >= H
        ) {
            continue;
        }

        const neighbor =
            ny * W + nx;

        if (
            clear[neighbor] &&

            !seen.has(neighbor)
        ) {
            seen.add(neighbor);

            queue.push(neighbor);
        }
    }
}


// Ensure all 32 spawn positions are connected
// to the truck approach through clear tiles.

for (
    let y = 26;
    y <= 29;
    y++
) {
    for (
        let x = 21;
        x <= 28;
        x++
    ) {
        assert.ok(
            seen.has(y * W + x),

            `No clear tile route to truck from ${x},${y}`,
        );
    }
}


// --------------------------------------------------
// Generate the Fortress V2 layout audit report
// --------------------------------------------------

const report = {
    mapId: "fortress-v2",

    status: "provisional",

    source,

    clearanceRadius: radius,

    world: {
        width: W * T,

        height: H * T,

        tileSize: T,
    },

    solidTiles:
        solid.filter(Boolean).length,

    collisionRectangles:
        rectangles.length,

    rectangles,

    spawns,

    truck,

    truckApproach,

    // These GIDs still require classification
    // before the final runtime integration.

    unclassifiedWallLayerGids: [
        ...new Set(
            layers.walls.filter(
                gid =>
                    gid &&

                    !WALL_GIDS.has(gid) &&

                    !FENCE_GIDS.has(gid) &&

                    !GATE_GIDS.has(gid),
            ),
        ),
    ].sort(
        (a, b) => a - b,
    ),
};


// --------------------------------------------------
// Generate TypeScript collision configuration
// --------------------------------------------------

const output =
    "src/world/generated/fortress-v2-collisions.ts";

const reportPath =
    "reports/fortress-v2/layout-audit.json";

mkdirSync(
    dirname(output),

    {
        recursive: true,
    },
);

mkdirSync(
    dirname(reportPath),

    {
        recursive: true,
    },
);


writeFileSync(
    output,

    "// Generated candidate geometry. " +
    "Do not edit manually.\n" +

    `export const FORTRESS_V2_COLLISIONS = ${
        JSON.stringify(
            rectangles,
            null,
            4,
        )
    };\n\n` +

    `export const FORTRESS_V2_SPAWNS = ${
        JSON.stringify(
            spawns,
            null,
            4,
        )
    };\n\n` +

    `export const FORTRESS_V2_TRUCK = ${
        JSON.stringify(truck)
    };\n` +

    `export const FORTRESS_V2_TRUCK_APPROACH = ${
        JSON.stringify(truckApproach)
    };\n`,
);


// Write the complete JSON audit report.

writeFileSync(
    reportPath,

    JSON.stringify(
        report,
        null,
        2,
    ) + "\n",
);


// --------------------------------------------------
// Print generation results
// --------------------------------------------------

console.log(
    `Solid tiles: ${report.solidTiles}`,
);

console.log(
    `Collision rectangles: ${rectangles.length}`,
);

console.log(
    `[PASS] ${spawns.length} clear non-overlapping ` +
    `spawn slots (radius ${radius}px)`,
);

console.log(
    "[PASS] Clear tile routes from all spawn slots " +
    "to truck approach",
);

console.log(
    `Truck art center: ${truck.x}, ${truck.y}`,
);

console.log(
    `Truck approach: ${truckApproach.x}, ` +
    `${truckApproach.y}`,
);

console.log(
    `Generated: ${output}\nAudit: ${reportPath}`,
);

console.log(
    "PROVISIONAL: inspect wall thickness, openings, " +
    "gate behavior and unclassified debris before activation.",
);