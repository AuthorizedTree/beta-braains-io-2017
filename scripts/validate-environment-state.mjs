
import assert from "node:assert/strict";

import {
    readFileSync
} from "node:fs";

import {
    createEnvironmentState
} from "../src/environment/object-state.ts";

const REPORT_FILE =
    ".moddio/two-houses-movable-objects.json";

const report = JSON.parse(
    readFileSync(
        REPORT_FILE,
        "utf8"
    )
);

const environment = createEnvironmentState(
    report.mapId,
    report.placements
);

const objects = Object.values(
    environment
);

assert.equal(
    objects.length,
    44,
    "Expected 44 historical object states"
);

assert.equal(
    new Set(
        objects.map(
            object => object.instanceId
        )
    ).size,
    44,
    "Expected unique object identifiers"
);

assert.equal(
    new Set(
        objects.map(
            object => object.definitionId
        )
    ).size,
    15,
    "Expected 15 referenced definitions"
);

assert.ok(
    objects.every(
        object => object.body === null
    ),
    "Objects should not have physics bodies yet"
);

const historicalIds = objects.map(
    object => object.historicalId
);

assert.deepEqual(
    historicalIds,
    [...historicalIds].sort(
        (a, b) => a - b
    )
);

assert.deepEqual(
    JSON.parse(
        JSON.stringify(environment)
    ),
    environment
);

console.log("");
console.log("Historical Environment State");
console.log("----------------------------");

console.table({
    Map: report.mapId,

    Objects: objects.length,

    Definitions: new Set(
        objects.map(
            object => object.definitionId
        )
    ).size,

    PhysicsBodies: objects.filter(
        object => object.body !== null
    ).length,

    RotatedObjects: objects.filter(
        object => object.initialAngle !== 0
    ).length
});

console.log("");
console.log("Historical box state:");

console.log(
    environment["two-houses:120"]
);

console.log("");
console.log("PASS");
