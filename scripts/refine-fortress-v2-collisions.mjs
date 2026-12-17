import assert from "node:assert/strict";

import {
    readFileSync,
    writeFileSync,
    mkdirSync,
} from "node:fs";


// --------------------------------------------------
// Load map and existing collision geometry
// --------------------------------------------------

function readJson(path) {
    return JSON.parse(
        readFileSync(path, "utf8")
            .replace(/^\uFEFF/, ""),
    );
}


const map = readJson(
    "maps/original/Fortess_mapver2.json",
);

const base = readJson(
    "reports/fortress-v2/layout-audit.json",
);


const W = 50;

const H = 50;

const T = 64;


// --------------------------------------------------
// Validate map configuration
// --------------------------------------------------

assert.equal(map.width, W);

assert.equal(map.height, H);

assert.equal(map.tilewidth, T);

assert.equal(map.tileheight, T);

assert.equal(
    map.orientation,
    "orthogonal",
);

assert.equal(
    base.mapId,
    "fortress-v2",
);

assert.equal(
    map.tilesets.length,
    1,
);

assert.equal(
    map.tilesets[0].firstgid,
    1,
);

assert.equal(
    map.tilesets[0].columns,
    40,
);

assert.equal(
    map.tilesets[0].tilecount,
    3080,
);

assert.equal(
    map.tilesets[0].imagewidth,
    2560,
);

assert.equal(
    map.tilesets[0].imageheight,
    4928,
);


// --------------------------------------------------
// Load map layers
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
            candidate =>
                candidate.name.toLowerCase() === name,
        );

    assert.ok(
        layer && Array.isArray(layer.data),

        `Missing layer: ${name}`,
    );

    assert.equal(
        layer.data.length,
        W * H,
    );

    assert.ok(
        layer.data.every(
            gid =>
                Number.isInteger(gid) &&

                gid >= 0 &&

                gid <= 3080,
        ),

        `Invalid tile IDs in layer: ${name}`,
    );

    layers[name] = layer.data;
}


// --------------------------------------------------
// Static wall classification
// --------------------------------------------------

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


// --------------------------------------------------
// Fence classification
// --------------------------------------------------

// All fences retain full 64 x 64 collision coverage.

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


// --------------------------------------------------
// Transportation gate classification
// --------------------------------------------------

const GATE_GIDS = new Set([
    971,
]);


// --------------------------------------------------
// Movable crate candidates
// --------------------------------------------------

// These dimensions are provisional object-specific
// collision sizes, not static wall collision sizes.

const CRATE_SIZES = {
    212: 54,

    213: 34,

    252: 54,

    253: 34,

    696: 54,
};


// --------------------------------------------------
// Additional environmental classifications
// --------------------------------------------------

const GROUPS = {
    sign: [
        27, 28, 29, 30,

        67, 68, 69, 70,
    ],

    truck: [
        2083, 2084, 2085, 2086,

        2123, 2124, 2125, 2126,

        2163, 2164, 2165, 2166,
    ],

    "surface-detail-review": [
        98, 136, 138, 139, 255,

        372, 373, 374, 375,

        410, 411, 412, 413, 414, 415,

        541,

        1699, 1702, 1703, 1742, 1743,
    ],

    "furniture-review": [
        107, 108, 109, 110,

        147, 148, 149, 150, 187,

        272, 274, 276,

        296, 299, 309, 312,

        343, 345, 376, 379,

        389, 392, 394, 396,

        463, 465,

        499, 500, 501, 506,

        543, 546, 586,

        583, 584, 623, 624,

        663, 664, 694, 695,

        1785, 1786, 1787,

        1865, 1866, 1867,

        2020, 2058,

        2093, 2094, 2095,

        2102, 2135, 2207,

        2248, 2250,

        2332, 2333, 2374,
    ],

    "vegetation-review": [
        290, 291, 330, 331,
    ],

    "feature-review": [
        581, 736, 776, 811, 851,

        1010, 1013,

        1101, 1104, 1142, 1143,

        1181, 1183,

        1219, 1221, 1222, 1259,

        2176,
    ],
};


// --------------------------------------------------
// Classify individual environmental tile IDs
// --------------------------------------------------

function classify(gid) {
    if (WALL_GIDS.has(gid)) {
        return "static-wall";
    }

    if (GATE_GIDS.has(gid)) {
        return "gate";
    }

    if (FENCE_GIDS.has(gid)) {
        return "fence";
    }

    if (Object.hasOwn(CRATE_SIZES, gid)) {
        return "static-crate";
    }

    for (const [category, gids] of
        Object.entries(GROUPS)
    ) {
        if (gids.includes(gid)) {
            return category;
        }
    }

    return "unclassified";
}


// --------------------------------------------------
// Inspect all environmental overlay tiles
// --------------------------------------------------

const records = [];

for (const name of [
    "walls",
    "floor2",
    "trees",
]) {
    layers[name].forEach((gid, index) => {
        if (gid === 0) {
            return;
        }

        records.push({
            layer: name,

            gid,

            tileX: index % W,

            tileY:
                Math.floor(index / W),

            category:
                classify(gid),
        });
    });
}


// --------------------------------------------------
// Preserve original collision geometry
// --------------------------------------------------

// IMPORTANT:
//
// Do not refine wall thickness.
//
// Do not reduce fence collision dimensions.
//
// Every selected static collision tile retains
// full 64 x 64 pixel collision coverage.
//
// Adjacent solid tiles remain merged.

const rectangles =
    base.rectangles.map(rectangle => ({
        ...rectangle,
    }));


assert.deepEqual(
    rectangles,

    base.rectangles,

    "Original collision geometry changed",
);


assert.equal(
    rectangles.length,

    base.collisionRectangles,
);


const mergedStaticRectangles =
    rectangles.length;


// --------------------------------------------------
// Reconstruct the original solid collision grid
// --------------------------------------------------

const originalSolid =
    Array(W * H).fill(false);


for (const rectangle of rectangles) {
    assert.ok(
        [
            rectangle.x,

            rectangle.y,

            rectangle.width,

            rectangle.height,
        ].every(
            value =>
                Number.isInteger(value) &&

                value % T === 0,
        ),

        "Collision rectangle is not tile-aligned",
    );

    assert.ok(
        rectangle.width > 0 &&

        rectangle.height > 0 &&

        rectangle.x >= 0 &&

        rectangle.y >= 0 &&

        rectangle.x + rectangle.width <= W * T &&

        rectangle.y + rectangle.height <= H * T,

        "Invalid static collision rectangle",
    );

    for (
        let y = rectangle.y / T;

        y < (rectangle.y + rectangle.height) / T;

        y++
    ) {
        for (
            let x = rectangle.x / T;

            x < (rectangle.x + rectangle.width) / T;

            x++
        ) {
            const index =
                y * W + x;

            assert.equal(
                originalSolid[index],

                false,

                "Overlapping static collision tiles",
            );

            originalSolid[index] =
                true;
        }
    }
}


// --------------------------------------------------
// Verify classification preserves the solid grid
// --------------------------------------------------

const classifiedSolid =
    layers.walls.map(
        (gid, index) =>
            WALL_GIDS.has(gid) ||

            FENCE_GIDS.has(gid) ||

            GATE_GIDS.has(gid) ||

            FENCE_GIDS.has(
                layers.trees[index],
            ),
    );


assert.deepEqual(
    classifiedSolid,

    originalSolid,

    "Static classification changed the original collision grid",
);


const solidTiles =
    originalSolid.filter(Boolean).length;


assert.equal(
    solidTiles,

    base.solidTiles,
);


// --------------------------------------------------
// Rectangle intersection helper
// --------------------------------------------------

function overlaps(a, b) {
    return (
        a.x < b.x + b.width &&

        a.x + a.width > b.x &&

        a.y < b.y + b.height &&

        a.y + a.height > b.y
    );
}


// --------------------------------------------------
// Generate movable crate candidates
// --------------------------------------------------

const crateRecords =
    records.filter(
        record =>
            record.category === "static-crate",
    );

const candidates =
    crateRecords.map(record => {
        const size =
            CRATE_SIZES[record.gid];

        const x =
            (record.tileX + 0.5) * T;

        const y =
            (record.tileY + 0.5) * T;

        const sourceIndex =
            record.gid - 1;

        const sameCell =
            crateRecords.filter(
                other =>
                    other.tileX === record.tileX &&

                    other.tileY === record.tileY,
            );

        const hitbox = {
            x: x - size / 2,

            y: y - size / 2,

            width: size,

            height: size,
        };

        const issues = [];

        if (sameCell.length > 1) {
            issues.push(
                "overlapping-crate-tiles",
            );
        }

        if (
            rectangles.some(
                rectangle =>
                    overlaps(
                        rectangle,
                        hitbox,
                    ),
            )
        ) {
            issues.push(
                "static-collision-overlap",
            );
        }

        if (
            [252, 253].includes(
                record.gid,
            )
        ) {
            issues.push(
                "baked-rotation-review",
            );
        }

        return {
            ...record,

            id:
                `fortress-v2:${record.layer}:` +
                `${record.tileX}:${record.tileY}`,

            mapId: "fortress-v2",

            x,

            y,

            sprite: {
                x:
                    sourceIndex % 40 * T,

                y:
                    Math.floor(
                        sourceIndex / 40,
                    ) * T,

                width: T,

                height: T,
            },

            collisionWidth: size,

            collisionHeight: size,

            angle: 0,

            issues,

            // Candidates are not yet connected
            // to the authoritative simulation.

            movable: false,

            hiddenLootEligible: false,

            renderMode: "tile-layer",

            runtimeEnabled: false,
        };
    });


assert.equal(
    new Set(
        candidates.map(
            candidate => candidate.id,
        ),
    ).size,

    candidates.length,

    "Duplicate crate candidate identifiers",
);


// --------------------------------------------------
// Validate spawn locations
// --------------------------------------------------

const radius =
    base.clearanceRadius;


assert.ok(
    Number.isFinite(radius) &&

    radius > 0 &&

    radius < 32,
);


assert.equal(
    base.spawns.length,
    32,
);


// Treat all occupied overlay cells conservatively
// during spawn clearance checks.
//
// This does not create additional static fixtures.

const occupied =
    records.map(record => ({
        x: record.tileX * T,

        y: record.tileY * T,

        width: T,

        height: T,
    }));


function circleClear(
    point,

    boxes,
) {
    if (
        point.x - radius < 0 ||

        point.y - radius < 0 ||

        point.x + radius > W * T ||

        point.y + radius > H * T
    ) {
        return false;
    }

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
        ) > radius;
    });
}


for (
    let index = 0;

    index < base.spawns.length;

    index++
) {
    const spawn =
        base.spawns[index];

    const tileX =
        Math.floor(spawn.x / T);

    const tileY =
        Math.floor(spawn.y / T);

    assert.ok(
        layers.floor[tileY * W + tileX] > 0,

        `Spawn ${index + 1} has no floor`,
    );

    assert.ok(
        circleClear(
            spawn,
            rectangles,
        ),

        `Spawn ${index + 1} intersects static geometry`,
    );

    assert.ok(
        circleClear(
            spawn,
            occupied,
        ),

        `Spawn ${index + 1} intersects an overlay`,
    );

    for (const previous of
        base.spawns.slice(0, index)
    ) {
        assert.ok(
            Math.hypot(
                previous.x - spawn.x,

                previous.y - spawn.y,
            ) > 2 * radius,

            "Player spawn positions overlap",
        );
    }
}


// --------------------------------------------------
// Validate truck approach location
// --------------------------------------------------

assert.ok(
    circleClear(
        base.truckApproach,

        rectangles,
    ),

    "Truck approach intersects static geometry",
);


assert.ok(
    circleClear(
        base.truckApproach,

        occupied,
    ),

    "Truck approach intersects environmental overlay",
);


// --------------------------------------------------
// Calculate environmental category counts
// --------------------------------------------------

const counts = {};

for (const record of records) {
    counts[record.category] =
        (counts[record.category] ?? 0) + 1;
}


// --------------------------------------------------
// Verify static collision area remains unchanged
// --------------------------------------------------

const originalArea =
    base.rectangles.reduce(
        (total, rectangle) =>
            total +
            rectangle.width *
            rectangle.height,

        0,
    );


const refinedArea =
    rectangles.reduce(
        (total, rectangle) =>
            total +
            rectangle.width *
            rectangle.height,

        0,
    );


assert.equal(
    originalArea,

    refinedArea,

    "Full-tile collision area changed",
);


assert.equal(
    refinedArea,

    solidTiles * T * T,

    "Unexpected static collision coverage",
);


// --------------------------------------------------
// Generate environmental audit report
// --------------------------------------------------

const report = {
    mapId: "fortress-v2",

    status: "provisional",

    collisionMode: "full-tile",

    tileCollisionSize: T,

    clearanceRadius: radius,

    world: {
        width: W * T,

        height: H * T,

        tileSize: T,
    },

    counts,

    solidTiles,

    mergedStaticRectangles,

    refinedRectangles:
        rectangles.length,

    originalArea,

    refinedArea,

    rectangles,

    spawns: base.spawns,

    truck: base.truck,

    truckApproach:
        base.truckApproach,

    crateCandidates:
        candidates,

    records,

    environmentPolicy: {
        allowDefaultMovableDebris: false,

        allowHiddenLoot: false,

        preserveStaticArtwork: true,

        allowDevelopmentFixtures: true,
    },

    dynamicObjectCount: 0,
};


// --------------------------------------------------
// Create output directories
// --------------------------------------------------

mkdirSync(
    "reports/fortress-v2",

    {
        recursive: true,
    },
);


mkdirSync(
    "src/world/generated",

    {
        recursive: true,
    },
);


// --------------------------------------------------
// Write environmental audit
// --------------------------------------------------

writeFileSync(
    "reports/fortress-v2/environment-audit.json",

    JSON.stringify(
        report,

        null,

        2,
    ) + "\n",

    "utf8",
);


// --------------------------------------------------
// Write preserved collision geometry
// --------------------------------------------------

writeFileSync(
    "src/world/generated/fortress-v2-refined-collisions.ts",

    "// Generated Fortress V2 collision geometry.\n" +

    "// Full 64 x 64 tile collision coverage preserved.\n" +

    "// Provisional: do not activate until reviewed.\n\n" +

    `export const FORTRESS_V2_REFINED_COLLISIONS = ${
        JSON.stringify(
            rectangles,

            null,

            4,
        )
    };\n`,

    "utf8",
);


// --------------------------------------------------
// Print classification diagnostics
// --------------------------------------------------

console.log(
    "\n========== FORTRESS V2 ENVIRONMENT AUDIT ==========\n",
);


console.table(counts);


console.log(
    "Collision mode: 64 x 64 full-tile",
);


console.log(
    "Solid collision tiles:",

    solidTiles,
);


console.log(
    "Merged static rectangles:",

    mergedStaticRectangles,
);


console.log(
    "Original collision area:",

    originalArea,
);


console.log(
    "Preserved collision area:",

    refinedArea,
);


console.log(
    "Environmental overlay placements:",

    records.length,
);


console.log(
    "Crate candidates:",

    candidates.length,
);


console.log(
    "\nCrate candidates requiring review:",
);


console.table(
    candidates
        .filter(
            candidate =>
                candidate.issues.length > 0,
        )
        .map(candidate => ({
            gid: candidate.gid,

            layer: candidate.layer,

            tileX: candidate.tileX,

            tileY: candidate.tileY,

            issues:
                candidate.issues.join(", "),
        })),
);


console.log(
    "[PASS] Original static collision geometry preserved",
);


console.log(
    "[PASS] All collision rectangles align with the tile grid",
);


console.log(
    "[PASS] 32 clear non-overlapping spawn slots",
);


console.log(
    "[PASS] Truck approach remains clear",
);


console.log(
    "\nGenerated:",
);


console.log(
    "reports/fortress-v2/environment-audit.json",
);


console.log(
    "src/world/generated/fortress-v2-refined-collisions.ts",
);


console.log(
    "\nPROVISIONAL: No dynamic bodies created or runtime activation performed.",
);