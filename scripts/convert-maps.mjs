import {
    repairChristmasTown
} from "./map-repairs.mjs";

import fs from "node:fs";
import path from "node:path";

import { MAP_REGISTRY } from "./map-registry.mjs";
import { resolveTileset } from "./tile-utils.mjs";

const originalDirectory = path.resolve("maps/original");
const processedDirectory = path.resolve("maps/processed");
const tilesetDirectory = path.resolve("assets/tilesets");

fs.mkdirSync(processedDirectory, {
    recursive: true
});

function validateTile(rawGid, tilesets) {
    if (rawGid === 0) {
        return;
    }

    const resolved = resolveTileset(rawGid, tilesets);

    if (!resolved) {
        throw new Error(`Invalid tile value: ${rawGid}`);
    }
}

function convertMap(definition) {
    const sourcePath = path.join(
        originalDirectory,
        definition.source
    );

    if (!fs.existsSync(sourcePath)) {
        throw new Error(
            `Missing source map: ${definition.source}`
        );
    }

    const rawMap = JSON.parse(
        fs.readFileSync(sourcePath, "utf8")
            .replace(/^\uFEFF/, "")
    );

    const convertedMap = structuredClone(rawMap);

    if (definition.repair === "trim-zero-tail") {
        const repairs = repairChristmasTown(convertedMap);

        for (const repair of repairs) {
            console.log(
                `  [REPAIR] ${repair.layer}: ` +
                `${repair.before} -> ${repair.after} tiles ` +
                `(${repair.removed} removed)`
            );
        }
    }

    if (convertedMap.orientation !== "orthogonal") {
        throw new Error("Unsupported map orientation");
    }

    if (
        convertedMap.tilesets.length !==
        definition.tilesets.length
    ) {
        throw new Error(
            "Tileset count does not match the registry"
        );
    }

    // Replace remote references with local image paths.
    convertedMap.tilesets.forEach((tileset, index) => {
        const imagePath = path.join(
            tilesetDirectory,
            definition.tilesets[index]
        );

        if (!fs.existsSync(imagePath)) {
            throw new Error(
                `Missing tileset: ${definition.tilesets[index]}`
            );
        }

        tileset.image = path.relative(
            processedDirectory,
            imagePath
        ).replace(/\\/g, "/");
    });

    for (const layer of convertedMap.layers) {
        if (layer.type === "tilelayer") {
            if (!Array.isArray(layer.data)) {
                throw new Error(
                    `${layer.name}: invalid tile data`
                );
            }

            const expectedLength =
                layer.width * layer.height;

            if (layer.data.length !== expectedLength) {
                throw new Error(
                    `${layer.name}: incorrect tile count`
                );
            }

            for (const gid of layer.data) {
                validateTile(gid, convertedMap.tilesets);
            }
        }

        if (layer.type === "objectgroup") {
            for (const object of layer.objects ?? []) {
                if (object.gid !== undefined) {
                    validateTile(
                        object.gid,
                        convertedMap.tilesets
                    );
                }
            }
        }
    }

    const outputPath = path.join(
        processedDirectory,
        definition.output
    );

    fs.writeFileSync(
        outputPath,
        JSON.stringify(convertedMap, null, 2),
        "utf8"
    );

    return outputPath;
}

let converted = 0;
let skipped = 0;
let failed = 0;

for (const definition of MAP_REGISTRY) {
    console.log(`\nProcessing ${definition.name}`);

    if (
        definition.status !== "ready" &&
        definition.status !== "provisional" &&
        !(
            definition.id === "christmas-town" &&
            definition.repair === "trim-zero-tail"
        )
    ) {
        console.log(
            `  [SKIP] Status: ${definition.status}`
        );

        skipped++;
        continue;
    }

    try {
        const output = convertMap(definition);

        const status =
            definition.status === "provisional"
                ? "PROVISIONAL"
                : "PASS";

        console.log(`  [${status}] ${output}`);

        converted++;
    } catch (error) {
        console.error(`  [FAIL] ${error.message}`);
        failed++;
    }
}

console.log("\n========== MAP CONVERSION SUMMARY ==========");
console.log(`Converted: ${converted}`);
console.log(`Skipped: ${skipped}`);
console.log(`Failed: ${failed}`);

process.exitCode = failed > 0 ? 1 : 0;
