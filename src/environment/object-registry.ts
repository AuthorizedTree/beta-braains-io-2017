import {
    OBJECT_PHYSICS_PROFILES,
    getTwoHousesPhysicsProfile
} from "./object-physics-profiles.ts";

import type {
    EnvironmentalObjectDefinition,
    ObjectPhysicsDefinition
} from "./object-definition";

/**
 * Recovered Two Houses tileset configuration.
 */

export const TWO_HOUSES_TILESET = {
    imagePath: "assets/tilesets/two-houses.png",

    firstGid: 1,

    columns: 27,

    rows: 20,

    tileWidth: 64,

    tileHeight: 64,

    tileCount: 540
} as const;

/**
 * Historical dynamic object GIDs.
 */
export const TWO_HOUSES_DYNAMIC_GIDS = [
    129,
    183,
    186,
    296,
    321,
    323,
    450,
    456,
    513,
    529,
    530,
    531,
    534,
    538,
    539
] as const;

/**
 * Provisional physical properties.
 *
 * These are not verified historical values.
 */
export const DEFAULT_OBJECT_PHYSICS:
    ObjectPhysicsDefinition = {
        ...OBJECT_PHYSICS_PROFILES.crate
    };

/**
 * Construct a Two Houses dynamic object
 * definition using its historical GID.
 */
function createDefinition(
    gid: number
): EnvironmentalObjectDefinition {

    const profileId =
        getTwoHousesPhysicsProfile(gid);

    if (!profileId) {
        throw new Error(
            `Missing physics profile for Two Houses GID ${gid}`
        );
    }

    const physics =
        OBJECT_PHYSICS_PROFILES[profileId];

    const tileset = TWO_HOUSES_TILESET;

    const localId =
        gid - tileset.firstGid;

    const column =
        localId % tileset.columns;

    const row =
        Math.floor(
            localId / tileset.columns
        );

    return {
        id: `two-houses-${gid}`,

        mapId: "two-houses",

        gid,

        // GID 129 has historical box metadata.
        // Other names remain neutral.
        name:
            gid === 129
                ? "Box"
                : `Historical object ${gid}`,

        category: "dynamic-object",

        sprite: {
            imagePath: tileset.imagePath,

            sourceX:
                column * tileset.tileWidth,

            sourceY:
                row * tileset.tileHeight,

            sourceWidth:
                tileset.tileWidth,

            sourceHeight:
                tileset.tileHeight
        },

        collision: {
            shape: "rectangle",

            widthScale: 1,

            heightScale: 1
        },

        physics: {
            ...physics
        },

        // Reserved for the future loot system.
        lootEligible: false,

        configurationStatus: "provisional"
    };
}

export const TWO_HOUSES_OBJECT_DEFINITIONS:
    readonly EnvironmentalObjectDefinition[] =
        TWO_HOUSES_DYNAMIC_GIDS.map(
            createDefinition
        );

/**
 * Resolve a definition using both map ID
 * and global tile ID.
 */
export function getObjectDefinition(
    mapId: string,
    gid: number
): EnvironmentalObjectDefinition | undefined {
    return TWO_HOUSES_OBJECT_DEFINITIONS.find(
        definition =>
            definition.mapId === mapId &&
            definition.gid === gid
    );
}

/**
 * Return all known dynamic definitions
 * belonging to a particular map.
 */
export function getMapObjectDefinitions(
    mapId: string
): EnvironmentalObjectDefinition[] {
    return TWO_HOUSES_OBJECT_DEFINITIONS.filter(
        definition =>
            definition.mapId === mapId
    );
}
