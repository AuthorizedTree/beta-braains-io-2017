
import {
    readdirSync,
    readFileSync,
    writeFileSync,
    mkdirSync,
    existsSync
} from "node:fs";

import path from "node:path";

/**
 * Beta Braains.io 2017
 *
 * Historical map object and debris inspection.
 *
 * This script does not modify source maps.
 */

const ROOT = process.cwd();

const SOURCE_DIRECTORIES = [
    "maps/original",
    "maps/processed"
];

const OUTPUT_DIRECTORY = path.join(
    ROOT,
    ".moddio"
);

const OUTPUT_FILE = path.join(
    OUTPUT_DIRECTORY,
    "map-object-inspection.json"
);

// -------------------------------------------------
// File discovery
// -------------------------------------------------

function findJsonFiles(directory) {
    if (!existsSync(directory)) {
        return [];
    }

    const files = [];

    const entries = readdirSync(directory, {
        withFileTypes: true
    });

    for (const entry of entries) {
        const fullPath = path.join(
            directory,
            entry.name
        );

        if (entry.isDirectory()) {
            files.push(
                ...findJsonFiles(fullPath)
            );
        } else if (
            entry.isFile() &&
            entry.name.toLowerCase().endsWith(".json")
        ) {
            files.push(fullPath);
        }
    }

    return files.sort();
}

function relativePath(file) {
    return path.relative(ROOT, file)
        .replaceAll("\\", "/");
}

// -------------------------------------------------
// Global tile ID inspection
// -------------------------------------------------

function decodeGid(rawGid) {
    if (
        !Number.isInteger(rawGid) ||
        rawGid < 0 ||
        rawGid > 0xFFFFFFFF
    ) {
        return null;
    }

    const value = rawGid >>> 0;

    return {
        rawGid: value,

        gid: value & 0x0FFFFFFF,

        flipHorizontal:
            Boolean(value & 0x80000000),

        flipVertical:
            Boolean(value & 0x40000000),

        flipDiagonal:
            Boolean(value & 0x20000000),

        hexRotation120:
            Boolean(value & 0x10000000)
    };
}

// -------------------------------------------------
// Tileset inspection
// -------------------------------------------------

function estimateTileCount(tileset) {
    if (
        Number.isInteger(tileset.tilecount) &&
        tileset.tilecount > 0
    ) {
        return tileset.tilecount;
    }

    const margin = tileset.margin ?? 0;
    const spacing = tileset.spacing ?? 0;

    if (
        tileset.imagewidth > 0 &&
        tileset.imageheight > 0 &&
        tileset.tilewidth > 0 &&
        tileset.tileheight > 0
    ) {
        const columns = Math.floor(
            (
                tileset.imagewidth -
                2 * margin +
                spacing
            ) /
            (tileset.tilewidth + spacing)
        );

        const rows = Math.floor(
            (
                tileset.imageheight -
                2 * margin +
                spacing
            ) /
            (tileset.tileheight + spacing)
        );

        return columns * rows;
    }

    return null;
}

function inspectImage(image, baseDirectory) {
    if (!image) {
        return {
            reference: null,
            status: "no-sheet-reference"
        };
    }

    if (/^https?:\/\//i.test(image)) {
        return {
            reference: image,
            status: "remote-unverified"
        };
    }

    const resolved = path.resolve(
        baseDirectory,
        image
    );

    return {
        reference: image,

        status: existsSync(resolved)
            ? "local-file-exists"
            : "local-file-missing",

        resolvedPath: relativePath(resolved)
    };
}

function inspectTilesets(map, mapFile) {
    return map.tilesets
        .map(tileset => {
            let definition = tileset;

            let baseDirectory =
                path.dirname(mapFile);

            let externalResolved = true;

            // Support external JSON tilesets.
            // External XML/TSX files are reported
            // but are not parsed by this script.
            if (tileset.source) {
                const externalFile = path.resolve(
                    baseDirectory,
                    tileset.source
                );

                externalResolved = false;

                if (
                    existsSync(externalFile) &&
                    /\.(json|tsj)$/i.test(externalFile)
                ) {
                    try {
                        definition = JSON.parse(
                            readFileSync(
                                externalFile,
                                "utf8"
                            )
                        );

                        baseDirectory =
                            path.dirname(externalFile);

                        externalResolved = true;
                    } catch {
                        externalResolved = false;
                    }
                }
            }

            const tileCount =
                estimateTileCount(definition);

            return {
                firstgid: tileset.firstgid,

                name:
                    definition.name ??
                    tileset.source ??
                    "Unnamed tileset",

                source: tileset.source ?? null,

                externalResolved,

                tileCount,

                columns:
                    definition.columns ?? null,

                tileWidth:
                    definition.tilewidth ?? null,

                tileHeight:
                    definition.tileheight ?? null,

                imageWidth:
                    definition.imagewidth ?? null,

                imageHeight:
                    definition.imageheight ?? null,

                alignment:
                    definition.objectalignment ??
                    "unspecified",

                tileOffset:
                    definition.tileoffset ??
                    { x: 0, y: 0 },

                image: inspectImage(
                    definition.image,
                    baseDirectory
                )
            };
        })
        .sort(
            (a, b) => a.firstgid - b.firstgid
        );
}

function resolveObjectGid(rawGid, tilesets) {
    const decoded = decodeGid(rawGid);

    if (!decoded || decoded.gid === 0) {
        return {
            status: "invalid-gid",
            rawGid
        };
    }

    const tileset = [...tilesets]
        .reverse()
        .find(
            entry =>
                entry.firstgid <= decoded.gid
        );

    if (!tileset) {
        return {
            ...decoded,
            status: "no-matching-tileset"
        };
    }

    const localId =
        decoded.gid - tileset.firstgid;

    let status = "resolved";

    if (!tileset.externalResolved) {
        status = "external-tileset-unresolved";
    } else if (tileset.tileCount === null) {
        status = "tile-range-unverified";
    } else if (localId >= tileset.tileCount) {
        status = "gid-out-of-range";
    }

    return {
        ...decoded,

        status,

        localId,

        tileset: tileset.name,

        tilesetFirstGid: tileset.firstgid,

        alignment: tileset.alignment,

        imageStatus: tileset.image.status,

        imageReference:
            tileset.image.reference
    };
}

// -------------------------------------------------
// Object inspection
// -------------------------------------------------

function getObjectKind(object) {
    if (object.gid !== undefined) {
        return "tile";
    }

    if (object.template) {
        return "template";
    }

    if (object.ellipse) {
        return "ellipse";
    }

    if (object.point) {
        return "point";
    }

    if (object.polygon) {
        return "polygon";
    }

    if (object.polyline) {
        return "polyline";
    }

    if (object.text) {
        return "text";
    }

    return "rectangle";
}

function inspectObject(
    object,
    layerPath,
    tilesets
) {
    return {
        id: object.id ?? null,

        name: object.name ?? "",

        class:
            object.class ??
            object.type ??
            "",

        kind: getObjectKind(object),

        layer: layerPath,

        // Preserve original Tiled coordinates.
        // Do not convert them to body centers yet.
        x: object.x ?? 0,
        y: object.y ?? 0,

        width: object.width ?? 0,
        height: object.height ?? 0,

        rotation: object.rotation ?? 0,

        visible: object.visible !== false,

        tile:
            object.gid !== undefined
                ? resolveObjectGid(
                    object.gid,
                    tilesets
                )
                : null,

        polygon: object.polygon ?? null,

        polyline: object.polyline ?? null,

        template: object.template ?? null,

        properties:
            object.properties ?? []
    };
}

// -------------------------------------------------
// Layer inspection
// -------------------------------------------------

function inspectLayers(
    layers,
    tilesets,
    parent = ""
) {
    const results = [];

    for (const layer of layers) {
        const name =
            layer.name ?? "Unnamed layer";

        const layerPath = parent
            ? `${parent}/${name}`
            : name;

        const entry = {
            id: layer.id ?? null,

            name,
            path: layerPath,

            type: layer.type,

            visible: layer.visible !== false,

            x: layer.x ?? 0,
            y: layer.y ?? 0,

            offsetX: layer.offsetx ?? 0,
            offsetY: layer.offsety ?? 0,

            width: layer.width ?? null,

            height: layer.height ?? null,

            properties: layer.properties ?? [],

            debrisCandidate:
                /debris|furniture|props/i.test(
                    layerPath
                ),

            objectCount: 0,

            objects: [],

            nonEmptyTiles: null,

            tileDataStatus: null,

            tileGidCounts: []
        };

        if (Array.isArray(layer.objects)) {
            entry.objects = layer.objects.map(
                object => inspectObject(
                    object,
                    layerPath,
                    tilesets
                )
            );

            entry.objectCount =
                entry.objects.length;
        }

        if (layer.type === "tilelayer") {
            let data = null;

            if (Array.isArray(layer.data)) {
                data = layer.data;

                entry.tileDataStatus = "array";
            } else if (
                Array.isArray(layer.chunks) &&
                layer.chunks.every(
                    chunk => Array.isArray(chunk.data)
                )
            ) {
                data = layer.chunks.flatMap(
                    chunk => chunk.data
                );

                entry.tileDataStatus = "chunks";
            } else {
                entry.tileDataStatus =
                    "encoded-or-unsupported";
            }

            if (data !== null) {
                const counts = new Map();

                let nonEmpty = 0;

                for (const rawGid of data) {
                    if (rawGid === 0) {
                        continue;
                    }

                    nonEmpty++;

                    const decoded =
                        decodeGid(rawGid);

                    if (!decoded) {
                        continue;
                    }

                    counts.set(
                        decoded.gid,

                        (counts.get(decoded.gid) ?? 0)
                            + 1
                    );
                }

                entry.nonEmptyTiles = nonEmpty;

                entry.tileGidCounts =
                    [...counts.entries()]
                        .sort((a, b) => a[0] - b[0])
                        .map(([gid, count]) => ({
                            gid,
                            count
                        }));
            }
        }

        results.push(entry);

        if (Array.isArray(layer.layers)) {
            results.push(
                ...inspectLayers(
                    layer.layers,
                    tilesets,
                    layerPath
                )
            );
        }
    }

    return results;
}

// -------------------------------------------------
// Individual map inspection
// -------------------------------------------------

function inspectMap(map, mapFile, source) {
    const tilesets = inspectTilesets(
        map,
        mapFile
    );

    const layers = inspectLayers(
        map.layers,
        tilesets
    );

    const objects = layers.flatMap(
        layer => layer.objects
    );

    const debrisObjects = layers
        .filter(layer => layer.debrisCandidate)
        .flatMap(layer => layer.objects);

    const tileObjects = objects.filter(
        object => object.kind === "tile"
    );

    const unresolvedObjects = tileObjects.filter(
        object => object.tile?.status !== "resolved"
    );

    return {
        source,

        file: relativePath(mapFile),

        orientation: map.orientation ?? null,

        width: map.width,

        height: map.height,

        tileWidth: map.tilewidth,

        tileHeight: map.tileheight,

        tilesetCount: tilesets.length,

        layerCount: layers.length,

        objectCount: objects.length,

        tileObjectCount: tileObjects.length,

        debrisObjectCount: debrisObjects.length,

        unresolvedObjectCount:
            unresolvedObjects.length,

        uniqueDebrisGids: [
            ...new Set(
                debrisObjects
                    .map(object => object.tile?.gid)
                    .filter(
                        gid => Number.isInteger(gid)
                    )
            )
        ].sort((a, b) => a - b),

        tilesets,

        layers,

        unresolvedObjects
    };
}

// -------------------------------------------------
// Execute inspection
// -------------------------------------------------

const maps = [];
const issues = [];

for (const source of SOURCE_DIRECTORIES) {
    const directory = path.join(ROOT, source);

    if (!existsSync(directory)) {
        issues.push({
            file: source,
            error: "Directory not found"
        });

        continue;
    }

    for (const file of findJsonFiles(directory)) {
        try {
            const data = JSON.parse(
                readFileSync(file, "utf8")
                    .replace(/^\uFEFF/, "")
            );

            // Ignore JSON files that are not
            // recognizable Tiled map documents.
            if (
                !Array.isArray(data.layers) ||
                !Array.isArray(data.tilesets)
            ) {
                continue;
            }

            maps.push(
                inspectMap(data, file, source)
            );
        } catch (error) {
            issues.push({
                file: relativePath(file),
                error: error.message
            });
        }
    }
}

mkdirSync(OUTPUT_DIRECTORY, {
    recursive: true
});

writeFileSync(
    OUTPUT_FILE,

    JSON.stringify(
        {
            mapCount: maps.length,
            maps,
            issues
        },
        null,
        2
    ),

    "utf8"
);

console.log("");
console.log("Historical Map Object Inspection");
console.log("--------------------------------");

console.table(
    maps.map(map => ({
        File: map.file,

        Dimensions:
            `${map.width}x${map.height}`,

        Layers: map.layerCount,

        Objects: map.objectCount,

        TileObjects: map.tileObjectCount,

        Debris: map.debrisObjectCount,

        UniqueDebrisGids:
            map.uniqueDebrisGids.length,

        Unresolved:
            map.unresolvedObjectCount
    }))
);

for (const map of maps) {
    console.log("");
    console.log(map.file);

    console.table(
        map.layers.map(layer => ({
            Layer: layer.path,

            Type: layer.type,

            Objects: layer.objectCount,

            Tiles:
                layer.nonEmptyTiles ?? "-",

            DebrisCandidate:
                layer.debrisCandidate
        }))
    );

    if (map.uniqueDebrisGids.length > 0) {
        console.log(
            "Unique debris GIDs:",
            map.uniqueDebrisGids.join(", ")
        );
    }

    if (map.unresolvedObjects.length > 0) {
        console.table(
            map.unresolvedObjects.map(object => ({
                ID: object.id,

                Layer: object.layer,

                GID:
                    object.tile?.gid ??
                    object.tile?.rawGid,

                Status: object.tile?.status
            }))
        );
    }
}

if (issues.length > 0) {
    console.log("");
    console.log("Inspection issues:");
    console.table(issues);
}

console.log("");
console.log(`Map documents inspected: ${maps.length}`);
console.log(`Inspection issues: ${issues.length}`);
console.log(`Report: ${relativePath(OUTPUT_FILE)}`);

if (maps.length === 0) {
    console.error("No Tiled maps were found.");

    process.exitCode = 1;
}
