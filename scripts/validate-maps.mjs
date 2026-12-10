import fs from "node:fs";
import path from "node:path";

const mapsDirectory = path.resolve("maps/original");

const expectedFiles = [
    "Two_Houses_Old_map.json",
    "Lab_Escape_map.json",
    "Halloween_map.json",
    "Fortress_mapver1.json",
    "Fortess_mapver2.json",
    "Christmas_Town_map.json"
];

let passed = 0;
let failed = 0;

function validateMap(map, filename) {
    const errors = [];

    if (map.orientation !== "orthogonal") {
        errors.push("Unsupported map orientation.");
    }

    if (
        !Number.isInteger(map.width) ||
        !Number.isInteger(map.height) ||
        map.width <= 0 ||
        map.height <= 0
    ) {
        errors.push("Invalid map dimensions.");
    }

    if (map.tilewidth !== 64 || map.tileheight !== 64) {
        errors.push("Expected 64x64 pixel tiles.");
    }

    if (!Array.isArray(map.layers)) {
        return [...errors, "Missing map layers."];
    }

    if (
        !Array.isArray(map.tilesets) ||
        map.tilesets.length === 0
    ) {
        return [...errors, "Missing tilesets."];
    }

    const requiredLayers = [
        "floor",
        "walls",
        "trees"
    ];

    // Fortress V1 does not contain a secondary floor layer.
    if (filename !== "Fortress_mapver1.json") {
        requiredLayers.push("floor2");
    }

    for (const name of requiredLayers) {
        if (!map.layers.some(layer => layer.name === name)) {
            errors.push(`Missing required layer: ${name}`);
        }
    }

    function isValidGid(value) {
        if (
            !Number.isInteger(value) ||
            value < 0 ||
            value > 0xFFFFFFFF
        ) {
            return false;
        }

        // Remove Tiled's transformation flags.
        const gid = value & 0x0FFFFFFF;

        if (gid === 0) {
            return value === 0;
        }

        return map.tilesets.some(tileset =>
            gid >= tileset.firstgid &&
            gid < tileset.firstgid + tileset.tilecount
        );
    }

    for (const layer of map.layers) {
        if (layer.type === "tilelayer") {
            if (!Array.isArray(layer.data)) {
                errors.push(
                    `${layer.name}: invalid tile data.`
                );
                continue;
            }

            if (
                layer.width !== map.width ||
                layer.height !== map.height
            ) {
                errors.push(
                    `${layer.name}: layer dimensions differ from map.`
                );
            }

            const expected = layer.width * layer.height;
            const actual = layer.data.length;

            if (actual !== expected) {
                errors.push(
                    `${layer.name}: expected ${expected} tiles, ` +
                    `found ${actual}.`
                );

                if (actual > expected) {
                    const extra = layer.data.slice(expected);
                    const allZero = extra.every(tile => tile === 0);

                    errors.push(
                        `${layer.name}: ${extra.length} excess tiles; ` +
                        `all zero: ${allZero}.`
                    );
                }
            }

            const invalidTiles = layer.data.filter(
                tile => !isValidGid(tile)
            );

            if (invalidTiles.length > 0) {
                errors.push(
                    `${layer.name}: ${invalidTiles.length} invalid GIDs.`
                );
            }
        }

        if (layer.type === "objectgroup") {
            const objects = layer.objects ?? [];

            const invalidObjects = objects.filter(object =>
                object.gid !== undefined &&
                !isValidGid(object.gid)
            );

            if (invalidObjects.length > 0) {
                errors.push(
                    `${layer.name}: ${invalidObjects.length} objects ` +
                    `reference invalid tile IDs.`
                );
            }
        }
    }

    return errors;
}

for (const filename of expectedFiles) {
    console.log(`\nValidating ${filename}`);

    try {
        const filePath = path.join(mapsDirectory, filename);

        const map = JSON.parse(
            fs.readFileSync(filePath, "utf8")
                .replace(/^\uFEFF/, "")
        );

        console.log(`  Dimensions: ${map.width}x${map.height}`);
        console.log(`  Layers: ${map.layers.length}`);
        console.log(`  Tilesets: ${map.tilesets.length}`);

        const errors = validateMap(map, filename);

        if (errors.length === 0) {
            console.log("  [PASS] Map structure is valid.");
            passed++;
        } else {
            for (const error of errors) {
                console.log(`  [FAIL] ${error}`);
            }

            failed++;
        }
    } catch (error) {
        console.log(`  [ERROR] ${error.message}`);
        failed++;
    }
}

console.log("\n========== MAP VALIDATION SUMMARY ==========");
console.log(`Passed: ${passed}`);
console.log(`Failed: ${failed}`);
console.log(`Total: ${expectedFiles.length}`);

process.exitCode = failed > 0 ? 1 : 0;
