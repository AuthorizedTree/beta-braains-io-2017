import {
    FORTRESS_V2_SPAWNS,

    FORTRESS_V2_TRUCK,

    FORTRESS_V2_TRUCK_APPROACH,
} from "./generated/fortress-v2-collisions.ts";

import {
    FORTRESS_V2_REFINED_COLLISIONS,
} from "./generated/fortress-v2-refined-collisions.ts";


export const FORTRESS_V2_LAYOUT = {
    mapId: "fortress-v2",

    name: "Fortress V2",

    world: {
        width: 3200,

        height: 3200,

        tileSize: 64,

        columns: 50,

        rows: 50,
    },

    maxPlayers: 32,

    spawnSlots:
        FORTRESS_V2_SPAWNS,

    collisions:
        FORTRESS_V2_REFINED_COLLISIONS,

    transportation: {
        truck: {
            x: FORTRESS_V2_TRUCK.x,

            y: FORTRESS_V2_TRUCK.y,
        },

        interactionPoint: {
            x: FORTRESS_V2_TRUCK_APPROACH.x,

            y: FORTRESS_V2_TRUCK_APPROACH.y,
        },

        interactionRadius: 96,
    },

    environment: {
        allowDefaultMovableDebris: false,

        allowHiddenLoot: false,

        preserveStaticArtwork: true,
    },
};