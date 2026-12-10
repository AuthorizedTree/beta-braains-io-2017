
import fs from "node:fs";
import path from "node:path";

import { MAP_REGISTRY } from "./map-registry.mjs";

const processedDirectory = path.resolve("maps/processed");
const runtimeDirectory = path.resolve("assets/maps");
const tilesetDirectory = path.resolve("assets/tilesets");

fs.mkdirSync(runtimeDirectory, { recursive: true });

const manifest = [];

for (const definition of MAP_REGISTRY) {
    const eligible =
        definition.status === "ready" ||
        definition.status === "provisional" ||
        definition.repair === "trim-zero-tail";

    if (!eligible) {
        console.log(`[SKIP] ${definition.name}`);
        continue;
    }

    const sourcePath = path.join(
        processedDirectory,
        definition.output
    );

    if (!fs.existsSync(sourcePath)) {
        throw new Error(
            `Missing processed map: ${definition.output}`
        );
    }

    const map = JSON.parse(
        fs.readFileSync(sourcePath, "utf8")
    );

    if (
        map.tilesets.length !==
        definition.tilesets.length
    ) {
        throw new Error(
            `${definition.name}: tileset count mismatch`
        );
    }

    map.tilesets.forEach((tileset, index) => {
        const imagePath = path.join(
            tilesetDirectory,
            definition.tilesets[index]
        );

        if (!fs.existsSync(imagePath)) {
            throw new Error(
                `Missing image: ${imagePath}`
            );
        }

        tileset.image = path.relative(
            runtimeDirectory,
            imagePath
        ).replace(/\\/g, "/");
    });

    const destination = path.join(
        runtimeDirectory,
        definition.output
    );

    fs.writeFileSync(
        destination,
        JSON.stringify(map),
        "utf8"
    );

    manifest.push({
        id: definition.id,
        name: definition.name,
        role: definition.role,
        file: definition.output,
        provisional:
            definition.status === "provisional"
    });

    console.log(
        `[PASS] ${definition.name}: ${definition.output}`
    );
}

fs.writeFileSync(
    path.join(runtimeDirectory, "manifest.json"),
    JSON.stringify(manifest, null, 2),
    "utf8"
);

console.log(
    `\nRuntime maps prepared: ${manifest.length}`
);
