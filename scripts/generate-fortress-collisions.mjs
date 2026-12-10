
import fs from "node:fs";
import path from "node:path";

import {
    buildCollisionGrid,
    mergeCollisionGrid,
    circleIntersectsRectangle
} from "../src/physics/collision-grid.ts";

import {
    FORTRESS_LAYOUT
} from "../src/world/fortress-layout.ts";

import {
    GAME_CONFIG
} from "../src/config/game-config.ts";

import {
    buildFortressSpawnSlots
} from "../src/players/spawn-slots.ts";

const sourcePath =
    "maps/processed/fortress-v1.json";

const outputPath =
    "src/world/generated/fortress-collisions.ts";

const map = JSON.parse(
    fs.readFileSync(sourcePath, "utf8")
);

if (
    map.width !== 50 ||
    map.height !== 50 ||
    map.tilewidth !== 64 ||
    map.tileheight !== 64 ||
    map.orientation !== "orthogonal"
) {
    throw new Error(
        "Unexpected Fortress map dimensions"
    );
}

const grid = buildCollisionGrid(map);

const rectangles = mergeCollisionGrid(
    grid,
    map.width,
    map.height,
    map.tilewidth,
    map.tileheight
);

if (rectangles.length === 0) {
    throw new Error(
        "No Fortress collision geometry generated"
    );
}

const spawnSlots = buildFortressSpawnSlots(
    FORTRESS_LAYOUT.playerSpawns,
    FORTRESS_LAYOUT.world.tileSize
);

const playerRadius = GAME_CONFIG.player.radius;

// Ensure players do not spawn inside obstacles.
spawnSlots.forEach((point, index) => {
    const intersects = rectangles.some(rectangle =>
        circleIntersectsRectangle(
            point.x,
            point.y,
            playerRadius,
            rectangle
        )
    );

    if (intersects) {
        throw new Error(
            `Spawn slot ${index} overlaps a collision`
        );
    }
});

// Verify clearance at the truck reference point.
const truckStop =
    FORTRESS_LAYOUT.transportation.truckStop;

const truckBlocked = rectangles.some(rectangle =>
    circleIntersectsRectangle(
        truckStop.x,
        truckStop.y,
        playerRadius,
        rectangle
    )
);

if (truckBlocked) {
    throw new Error(
        "Truck stopping point overlaps a collision"
    );
}

// Generate deterministic TypeScript data.
const contents =
    "// Generated file. Do not edit manually.\n" +
    "// Run npm run generate:collisions.\n\n" +
    "export const FORTRESS_COLLISIONS = " +
    JSON.stringify(rectangles, null, 4) +
    ";\n";

fs.mkdirSync(
    path.dirname(outputPath),
    { recursive: true }
);

fs.writeFileSync(
    outputPath,
    contents,
    "utf8"
);

const solidTiles = grid.filter(Boolean).length;

console.log("\n=== FORTRESS COLLISION GENERATION ===");

console.log(`Solid tiles: ${solidTiles}`);

console.log(
    `Collision rectangles: ${rectangles.length}`
);

console.log(
    `Fixtures saved by merging: ` +
    `${solidTiles - rectangles.length}`
);

console.log(
    `[PASS] ${spawnSlots.length} spawn slots clear`
);

console.log(
    "[PASS] Truck stopping point clear"
);

console.log(`Generated: ${outputPath}`);
