import fs from "node:fs";
import path from "node:path";

const tilesets = [
    // Two Houses
    {
        file: "two-houses.png",
        width: 1728,
        height: 1280
    },

    // Lab Escape
    {
        file: "lab-escape.png",
        width: 1728,
        height: 1280
    },

    // Halloween
    {
        file: "halloween.png",
        width: 1728,
        height: 3328
    },

    // Christmas Town
    {
        file: "christmas-town.png",
        width: 1728,
        height: 3328
    },

    // Fortress V2
    {
        file: "fortress.png",
        width: 2560,
        height: 4928
    },

    // Fortress V1 primary tilesheet
    // Provisional replacement using the shared tilesheet
    {
        file: "fortress-v1/tilesheet.png",
        width: 1728,
        height: 3328,
        provisional: true
    },

    // Fortress V1 supplemental tilesets
    {
        file: "fortress-v1/1x8.png",
        width: 512,
        height: 64
    },
    {
        file: "fortress-v1/2x3.png",
        width: 512,
        height: 192
    },
    {
        file: "fortress-v1/3x4.png",
        width: 384,
        height: 256
    },
    {
        file: "fortress-v1/1x3.png",
        width: 192,
        height: 1024
    }
];

const directory = path.resolve("assets/tilesets");

const pngSignature = Buffer.from([
    137, 80, 78, 71, 13, 10, 26, 10
]);

let failures = 0;

for (const tileset of tilesets) {
    const filePath = path.join(directory, tileset.file);

    if (!fs.existsSync(filePath)) {
        console.log(`[MISSING] ${tileset.file}`);
        failures++;
        continue;
    }

    const buffer = fs.readFileSync(filePath);

    if (
        buffer.length < 24 ||
        !buffer.subarray(0, 8).equals(pngSignature) ||
        buffer.toString("ascii", 12, 16) !== "IHDR"
    ) {
        console.log(`[INVALID PNG HEADER] ${tileset.file}`);
        failures++;
        continue;
    }

    const width = buffer.readUInt32BE(16);
    const height = buffer.readUInt32BE(20);

    if (width !== tileset.width || height !== tileset.height) {
        console.log(
            `[MISMATCH] ${tileset.file}: ${width}x${height}`
        );

        console.log(
            `  Expected: ${tileset.width}x${tileset.height}`
        );

        failures++;
        continue;
    }

    const status = tileset.provisional
        ? "PROVISIONAL"
        : "PASS";

    console.log(
        `[${status}] ${tileset.file}: ${width}x${height}`
    );
}

console.log(`\nTileset issues: ${failures}`);

process.exitCode = failures > 0 ? 1 : 0;
