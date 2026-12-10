import {
    buildFortressSpawnSlots
} from "../src/players/spawn-slots.ts";

import fs from "node:fs";

import {
    FORTRESS_LAYOUT,
    validateFortressLayout,
    worldToTile
} from "../src/world/fortress-layout.ts";

const filename = "maps/processed/fortress-v1.json";

try {
    const map = JSON.parse(
        fs.readFileSync(filename, "utf8")
    );

    validateFortressLayout(map);

    const expandedSlots = buildFortressSpawnSlots(
        FORTRESS_LAYOUT.playerSpawns,
        FORTRESS_LAYOUT.world.tileSize
    );

    validateFortressLayout(map, {
        ...FORTRESS_LAYOUT,
        playerSpawns: expandedSlots
    });

    console.log(
        `[PASS] ${expandedSlots.length} multiplayer spawn slots`
    );

    console.log("[PASS] Fortress world dimensions");
    console.log("[PASS] Player spawn positions");
    console.log("[PASS] Truck stopping position");
    console.log("[PASS] Truck interaction radius");

    console.log("\nPlayer spawn positions:");

    console.table(
        FORTRESS_LAYOUT.playerSpawns.map(
            (point, index) => ({
                Spawn: index + 1,
                WorldX: point.x,
                WorldY: point.y,
                TileX: worldToTile(point).x,
                TileY: worldToTile(point).y
            })
        )
    );

    const truck =
        FORTRESS_LAYOUT.transportation.truckStop;

    console.log("\nTruck stop:");

    console.table([{
        WorldX: truck.x,
        WorldY: truck.y,
        TileX: worldToTile(truck).x,
        TileY: worldToTile(truck).y
    }]);

    console.log("\nFortress layout validation: PASS");
} catch (error) {
    console.error(
        "[FAIL] Fortress layout:",
        error.message
    );

    process.exitCode = 1;
}
