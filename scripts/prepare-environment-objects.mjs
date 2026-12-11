
import {
    readFileSync,
    writeFileSync,
    mkdirSync,
    existsSync
} from "node:fs";

import {
    resolve,
    dirname
} from "node:path";

import {
    TWO_HOUSES_TILESET,
    TWO_HOUSES_OBJECT_DEFINITIONS,
    getObjectDefinition
} from "../src/environment/object-registry.ts";

import {
    createObjectPlacement
} from "../src/environment/object-placement.ts";

/**
 * Prepare historical environmental objects
 * without modifying the source map.
 */

const MAP_ID = "two-houses";

const MAP_FILE =
    "maps/processed/two-houses.json";

const OUTPUT_DIRECTORY =
    ".moddio";

const OUTPUT_FILE =
    ".moddio/two-houses-movable-objects.json";

if (!existsSync(MAP_FILE)) {
    throw new Error(
        "Processed Two Houses map not found. " +
        "Run npm run prepare:game first."
    );
}

const map = JSON.parse(
    readFileSync(MAP_FILE, "utf8")
        .replace(/^\uFEFF/, "")
);

// The initial converter supports the verified
// orthogonal Two Houses map configuration.
if (
    map.orientation !== "orthogonal" ||
    map.tilewidth !== 64 ||
    map.tileheight !== 64 ||
    map.width !== 61 ||
    map.height !== 57
) {
    throw new Error(
        "Unexpected Two Houses map configuration"
    );
}

if (
    !Array.isArray(map.tilesets) ||
    map.tilesets.length !== 1
) {
    throw new Error(
        "Unexpected Two Houses tileset count"
    );
}

const tileset = map.tilesets[0];

// Validate atlas geometry against our registry.
if (
    tileset.firstgid !==
        TWO_HOUSES_TILESET.firstGid ||

    tileset.columns !==
        TWO_HOUSES_TILESET.columns ||

    tileset.tilecount !==
        TWO_HOUSES_TILESET.tileCount ||

    tileset.tilewidth !==
        TWO_HOUSES_TILESET.tileWidth ||

    tileset.tileheight !==
        TWO_HOUSES_TILESET.tileHeight ||

    tileset.imagewidth !== 1728 ||

    tileset.imageheight !== 1280 ||

    (tileset.margin ?? 0) !== 0 ||

    (tileset.spacing ?? 0) !== 0
) {
    throw new Error(
        "Two Houses tileset geometry has changed"
    );
}

// Only bottom-left-aligned tile objects
// are supported by this initial preparation script.
const alignment =
    tileset.objectalignment ?? "unspecified";

if (
    alignment !== "unspecified" &&
    alignment !== "bottomleft"
) {
    throw new Error(
        "Unsupported tileset object alignment"
    );
}

if (
    (tileset.tileoffset?.x ?? 0) !== 0 ||
    (tileset.tileoffset?.y ?? 0) !== 0
) {
    throw new Error(
        "Unsupported tileset drawing offset"
    );
}

const actualImagePath = resolve(
    dirname(MAP_FILE),
    tileset.image
);

const expectedImagePath = resolve(
    TWO_HOUSES_TILESET.imagePath
);

if (
    actualImagePath !== expectedImagePath ||
    !existsSync(expectedImagePath)
) {
    throw new Error(
        "Expected Two Houses tilesheet is unavailable"
    );
}

const debrisLayers = map.layers.filter(
    layer =>
        layer.name === "debris" &&
        layer.type === "objectgroup"
);

if (debrisLayers.length !== 1) {
    throw new Error(
        "Expected exactly one debris object layer"
    );
}

const debris = debrisLayers[0];

// The recovered debris layer has zero offsets.
// Reject unexpected offsets instead of silently
// producing incorrect world positions.
if (
    (debris.x ?? 0) !== 0 ||
    (debris.y ?? 0) !== 0 ||
    (debris.offsetx ?? 0) !== 0 ||
    (debris.offsety ?? 0) !== 0 ||
    debris.visible === false
) {
    throw new Error(
        "Unsupported debris layer configuration"
    );
}

if (!Array.isArray(debris.objects)) {
    throw new Error(
        "Debris object array not found"
    );
}

const placements = [];

const instanceIds = new Set();

for (const object of debris.objects) {
    const definition = getObjectDefinition(
        MAP_ID,
        object.gid
    );

    if (!definition) {
        throw new Error(
            `No definition for object ${object.id}, ` +
            `GID ${object.gid}`
        );
    }

    const placement = createObjectPlacement(
        object,
        definition
    );

    if (
        instanceIds.has(
            placement.instanceId
        )
    ) {
        throw new Error(
            `Duplicate instance: ${placement.instanceId}`
        );
    }

    instanceIds.add(
        placement.instanceId
    );

    placements.push(placement);
}

// Deterministic initialization order.
placements.sort(
    (a, b) =>
        a.historicalId - b.historicalId
);

const definitions =
    TWO_HOUSES_OBJECT_DEFINITIONS;

const counts = definitions.map(
    definition => {
        const instances = placements.filter(
            placement =>
                placement.definitionId ===
                definition.id
        );

        return {
            Definition: definition.id,

            GID: definition.gid,

            Instances: instances.length,

            SourceX:
                definition.sprite.sourceX,

            SourceY:
                definition.sprite.sourceY
        };
    }
);

const report = {
    mapId: MAP_ID,

    sourceFile: MAP_FILE,

    worldWidth:
        map.width * map.tilewidth,

    worldHeight:
        map.height * map.tileheight,

    definitionCount:
        definitions.length,

    placementCount:
        placements.length,

    definitions,

    placements
};

mkdirSync(OUTPUT_DIRECTORY, {
    recursive: true
});

writeFileSync(
    OUTPUT_FILE,

    JSON.stringify(
        report,
        null,
        2
    ),

    "utf8"
);

console.log("");
console.log("Two Houses Movable Objects");
console.log("--------------------------");

console.table(counts);

console.log("");
console.log(
    `Object definitions: ${definitions.length}`
);

console.log(
    `Historical placements: ${placements.length}`
);

console.log(
    `World dimensions: ` +
    `${report.worldWidth} x ${report.worldHeight}`
);

console.log("");
console.log(`Report: ${OUTPUT_FILE}`);

if (
    definitions.length !== 15 ||
    placements.length !== 44
) {
    throw new Error(
        "Historical object counts do not match baseline"
    );
}

console.log("PASS");
