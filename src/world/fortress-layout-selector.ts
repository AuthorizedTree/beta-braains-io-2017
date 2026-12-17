import {
    FORTRESS_LAYOUT,
} from "./fortress-layout.ts";

import {
    FORTRESS_V2_LAYOUT,
} from "./fortress-v2-layout.ts";

import {
    FORTRESS_COLLISIONS,
} from "./generated/fortress-collisions.ts";

import {
    buildFortressSpawnSlots,
} from "../players/spawn-slots.ts";


export type FortressMapId =
    | "fortress-v1"
    | "fortress-v2";


export function isFortressMap(
    mapId: string,
): mapId is FortressMapId {
    return (
        mapId === "fortress-v1" ||

        mapId === "fortress-v2"
    );
}


export function getFortressSpatialLayout(
    mapId: string,
) {
    switch (mapId) {
        case "fortress-v1":
            return {
                mapId: "fortress-v1" as const,

                world:
                    FORTRESS_LAYOUT.world,

                collisions:
                    FORTRESS_COLLISIONS,

                spawnSlots:
                    buildFortressSpawnSlots(
                        FORTRESS_LAYOUT.playerSpawns,

                        FORTRESS_LAYOUT.world.tileSize,
                    ),
            };

        case "fortress-v2":
            return {
                mapId: "fortress-v2" as const,

                world:
                    FORTRESS_V2_LAYOUT.world,

                collisions:
                    FORTRESS_V2_LAYOUT.collisions,

                spawnSlots:
                    FORTRESS_V2_LAYOUT.spawnSlots,
            };

        default:
            throw new RangeError(
                `Unsupported Fortress map: ${mapId}`,
            );
    }
}