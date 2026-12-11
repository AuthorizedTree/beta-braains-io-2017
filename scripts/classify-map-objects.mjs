
import {
    readFileSync,
    writeFileSync,
    existsSync
} from "node:fs";

import {
    classifyEnvironmentObject
} from "../src/environment/object-classification.ts";

/**
 * Historical environmental object classification.
 */

const INPUT_FILE =
    ".moddio/map-object-inspection.json";

const OUTPUT_FILE =
    ".moddio/environment-classification.json";

const MAP_SOURCES = [
    {
        id: "fortress-v1",

        processed:
            "maps/processed/fortress-v1.json",

        original:
            "maps/original/Fortress_mapver1.json"
    },
    {
        id: "fortress-v2",

        processed: null,

        original:
            "maps/original/Fortess_mapver2.json"
    },
    {
        id: "two-houses",

        processed:
            "maps/processed/two-houses.json",

        original:
            "maps/original/Two_Houses_Old_map.json"
    },
    {
        id: "lab-escape",

        processed:
            "maps/processed/lab-escape.json",

        original:
            "maps/original/Lab_Escape_map.json"
    },
    {
        id: "halloween",

        processed:
            "maps/processed/halloween.json",

        original:
            "maps/original/Halloween_map.json"
    },
    {
        id: "christmas-town",

        processed:
            "maps/processed/christmas-town.json",

        original:
            "maps/original/Christmas_Town_map.json"
    }
];

if (!existsSync(INPUT_FILE)) {
    throw new Error(
        "Inspection report not found. " +
        "Run npm run inspect:objects first."
    );
}

const inspection = JSON.parse(
    readFileSync(INPUT_FILE, "utf8")
);

function selectMap(source) {
    const processed = source.processed
        ? inspection.maps.find(
            map => map.file === source.processed
        )
        : undefined;

    if (processed) {
        return processed;
    }

    return inspection.maps.find(
        map => map.file === source.original
    );
}

const classifiedMaps = [];

for (const source of MAP_SOURCES) {
    const map = selectMap(source);

    if (!map) {
        throw new Error(
            `Map inspection data missing: ${source.id}`
        );
    }

    const objects = map.layers.flatMap(
        layer => layer.objects
    );

    const ids = new Set();

    const classifiedObjects = objects.map(
        object => {
            if (
                !Number.isInteger(object.id) ||
                object.id <= 0
            ) {
                throw new Error(
                    `Invalid object ID in ${source.id}`
                );
            }

            if (ids.has(object.id)) {
                throw new Error(
                    `Duplicate object ID in ${source.id}: ` +
                    object.id
                );
            }

            ids.add(object.id);

            return {
                // Stable map-specific object identifier.
                instanceId:
                    `${source.id}:${object.id}`,

                mapId: source.id,

                // Preserve all original inspection data.
                historical: object,

                classification:
                    classifyEnvironmentObject(object)
            };
        }
    );

    classifiedObjects.sort(
        (a, b) =>
            a.historical.id -
            b.historical.id
    );

    const summary = {
        total: classifiedObjects.length,

        dynamic: classifiedObjects.filter(
            object =>
                object.classification.category ===
                "dynamic-object"
        ).length,

        unclassified: classifiedObjects.filter(
            object =>
                object.classification.category ===
                "unclassified"
        ).length,

        ready: classifiedObjects.filter(
            object =>
                object.classification.readiness ===
                "ready-for-configuration"
        ).length,

        reviewRequired: classifiedObjects.filter(
            object =>
                object.classification.readiness ===
                "review-required"
        ).length,

        blocked: classifiedObjects.filter(
            object =>
                object.classification.readiness ===
                "blocked"
        ).length
    };

    classifiedMaps.push({
        mapId: source.id,

        sourceFile: map.file,

        summary,

        objects: classifiedObjects
    });
}

const totals = {
    total: 0,
    dynamic: 0,
    unclassified: 0,
    ready: 0,
    reviewRequired: 0,
    blocked: 0
};

for (const map of classifiedMaps) {
    for (const key of Object.keys(totals)) {
        totals[key] += map.summary[key];
    }
}

const report = {
    mapCount: classifiedMaps.length,

    totals,

    maps: classifiedMaps
};

writeFileSync(
    OUTPUT_FILE,

    JSON.stringify(report, null, 2),

    "utf8"
);

console.log("");
console.log("Environmental Object Classification");
console.log("-----------------------------------");

console.table(
    classifiedMaps.map(map => ({
        Map: map.mapId,

        Objects: map.summary.total,

        Dynamic: map.summary.dynamic,

        Unclassified: map.summary.unclassified,

        Ready: map.summary.ready,

        Review: map.summary.reviewRequired,

        Blocked: map.summary.blocked
    }))
);

console.log("");
console.log("Classification totals:");
console.table(totals);

console.log("");
console.log(`Report: ${OUTPUT_FILE}`);
