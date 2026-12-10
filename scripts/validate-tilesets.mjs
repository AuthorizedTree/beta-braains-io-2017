import fs from "node:fs";
import path from "node:path";

const tilesets = [
    { file: "two-houses.png", width: 1728, height: 1280 },
    { file: "lab-escape.png", width: 1728, height: 1280 },
    { file: "halloween.png", width: 1728, height: 3328 },
    { file: "christmas-town.png", width: 1728, height: 3328 },
    { file: "fortress.png", width: 2560, height: 4928 }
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

    console.log(
        `[PASS] ${tileset.file}: ${width}x${height}`
    );
}

console.log(`\nTileset issues: ${failures}`);

process.exitCode = failures > 0 ? 1 : 0;
