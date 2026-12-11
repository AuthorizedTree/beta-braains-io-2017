
import assert from "node:assert/strict";

import {
    readFileSync,
    writeFileSync
} from "node:fs";

import {
    createEnvironmentState
} from "../src/environment/object-state.ts";

import {
    createEnvironmentBodies
} from "../src/physics/object-physics.ts";

import {
    createEnvironmentRenderObjects
} from "../src/environment/object-render-state.ts";

import {
    getObjectDefinition
} from "../src/environment/object-registry.ts";

import {
    createHiddenItemSlots,
    updateHiddenItemCoverage,
    getExposedHiddenItemSlots
} from "../src/loot/hidden-item-slots.ts";

import {
    createTestPhysicsWorld
} from "./lib/test-physics-world.mjs";

const SCALE = 30;

const INPUT_FILE =
    ".moddio/two-houses-movable-objects.json";

const OUTPUT_FILE =
    ".moddio/two-houses-hidden-item-slots.json";

const report = JSON.parse(
    readFileSync(INPUT_FILE, "utf8")
);

const environment = createEnvironmentState(
    report.mapId,
    report.placements
);

const {
    world,
    geometry
} = createTestPhysicsWorld();

const bodyCount = createEnvironmentBodies(
    world,
    geometry,
    environment,
    SCALE
);

assert.equal(bodyCount, 44);

const slots = createHiddenItemSlots(
    environment
);

const objects = createEnvironmentRenderObjects(
    environment,
    world,
    SCALE
);

updateHiddenItemCoverage(
    slots,
    objects
);

const eligibleObjects =
    Object.values(environment).filter(
        object => {
            const definition =
                getObjectDefinition(
                    object.mapId,
                    object.gid
                );

            assert.ok(definition);

            return definition.lootEligible;
        }
    );

const slotList = Object.values(slots);

assert.equal(
    slotList.length,
    eligibleObjects.length
);

assert.ok(
    slotList.length > 0,

    "Expected at least one eligible historical object"
);

for (const slot of slotList) {
    const source =
        environment[slot.sourceObjectId];

    assert.ok(source);

    assert.equal(
        slot.x,
        source.initialX
    );

    assert.equal(
        slot.y,
        source.initialY
    );

    assert.equal(
        slot.covered,
        true,

        `Initially exposed slot: ${slot.id}`
    );
}

const exposed =
    getExposedHiddenItemSlots(slots);

assert.equal(exposed.length, 0);

assert.equal(
    new Set(
        slotList.map(slot => slot.id)
    ).size,

    slotList.length
);

const result = {
    mapId: report.mapId,

    historicalObjectCount: bodyCount,

    eligibleObjectCount:
        eligibleObjects.length,

    hiddenItemSlotCount:
        slotList.length,

    coveredCount: slotList.filter(
        slot => slot.covered
    ).length,

    exposedCount: exposed.length,

    slots: slotList
};

writeFileSync(
    OUTPUT_FILE,

    JSON.stringify(result, null, 2),

    "utf8"
);

console.log("");
console.log("Historical Hidden Item Locations");
console.log("--------------------------------");

console.table({
    Map: result.mapId,

    HistoricalObjects:
        result.historicalObjectCount,

    EligibleObjects:
        result.eligibleObjectCount,

    HiddenItemSlots:
        result.hiddenItemSlotCount,

    Covered: result.coveredCount,

    Exposed: result.exposedCount
});

console.table(
    slotList.map(slot => ({
        Slot: slot.id,

        X: slot.x.toFixed(2),

        Y: slot.y.toFixed(2),

        Radius: slot.radius,

        Covered: slot.covered
    }))
);

console.log("");
console.log(`Report: ${OUTPUT_FILE}`);
console.log("PASS");
