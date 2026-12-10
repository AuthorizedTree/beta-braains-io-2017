
import fs from "node:fs";
import path from "node:path";

import {
    decodeGid,
    resolveTileset
} from "./tile-utils.mjs";

const filename =
    process.argv[2] ?? "Halloween_map.json";

const mapPath = path.join(
    "maps/original",
    filename
);

const map = JSON.parse(
    fs.readFileSync(mapPath, "utf8")
        .replace(/^\uFEFF/, "")
);

const debrisLayers = map.layers.filter(layer =>
    layer.type === "objectgroup" &&
    layer.name === "debris"
);

const unresolved = [];
const gidCounts = new Map();

let total = 0;
let valid = 0;

for (const layer of debrisLayers) {
    for (const object of layer.objects ?? []) {
        total++;

        try {
            if (!resolveTileset(object.gid, map.tilesets)) {
                throw new Error("Empty tile reference");
            }

            valid++;
        } catch (error) {
            const { gid } = decodeGid(object.gid);

            unresolved.push({
                ObjectID: object.id,
                GID: gid,
                X: Math.round(object.x),
                Y: Math.round(object.y),
                Width: Math.round(object.width),
                Height: Math.round(object.height),
                Type: object.type
            });

            gidCounts.set(
                gid,
                (gidCounts.get(gid) ?? 0) + 1
            );
        }
    }
}

console.log(`\nInspecting ${filename}`);

console.log("\nUnresolved debris objects:");
console.table(unresolved);

console.log("\nUnresolved GID frequencies:");

console.table(
    [...gidCounts.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([gid, count]) => ({
            GID: gid,
            Objects: count
        }))
);

console.log("\n========== DEBRIS SUMMARY ==========");
console.log(`Total: ${total}`);
console.log(`Valid: ${valid}`);
console.log(`Unresolved: ${unresolved.length}`);
