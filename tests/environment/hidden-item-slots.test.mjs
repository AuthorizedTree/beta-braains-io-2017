
import test from "node:test";
import assert from "node:assert/strict";

import {
    HIDDEN_ITEM_RADIUS,
    createHiddenItemSlots,
    objectCoversItemSlot,
    isHiddenItemCovered,
    updateHiddenItemCoverage,
    getExposedHiddenItemSlots
} from "../../src/loot/hidden-item-slots.ts";

import {
    getObjectDefinition
} from "../../src/environment/object-registry.ts";

import {
    createEnvironmentRenderObjects
} from "../../src/environment/object-render-state.ts";

import {
    createSyncTestEnvironment,
    getSyncTestDefinition
} from "../../src/environment/environment-sync-fixture.ts";

import {
    createPushingLab
} from "../../scripts/lib/pushing-lab.mjs";

const SCALE = 30;

// Explicitly mark synthetic laboratory objects
// as eligible for controlled coverage tests.
function resolveEligibleDefinition(mapId, gid) {
    const definition =
        getObjectDefinition(mapId, gid);

    if (!definition) {
        return undefined;
    }

    return {
        ...definition,

        lootEligible: true
    };
}

function createContext() {
    const lab = createPushingLab();

    const slots = createHiddenItemSlots(
        lab.environment,
        resolveEligibleDefinition
    );

    const slot = Object.values(slots)[0];

    function readObjects() {
        return createEnvironmentRenderObjects(
            lab.environment,
            lab.world,
            SCALE
        );
    }

    return {
        lab,
        slots,
        slot,
        readObjects
    };
}

// 1
test("creates no hidden item slots for an empty environment", () => {
    assert.deepEqual(
        createHiddenItemSlots({}),
        {}
    );
});

// 2
test("creates fixed hidden item locations from eligible objects", () => {
    const { slot } = createContext();

    assert.equal(
        slot.id,
        "loot:two-houses:1"
    );

    assert.equal(
        slot.sourceObjectId,
        "two-houses:1"
    );

    assert.equal(slot.mapId, "two-houses");

    assert.equal(slot.x, 360);

    assert.equal(slot.y, 300);

    assert.equal(slot.radius, HIDDEN_ITEM_RADIUS);

    assert.equal(slot.covered, true);
});

// 3
test("does not create loot slots for the Fortress development fixture", () => {
    const environment =
        createSyncTestEnvironment(
            "fortress-v1",
            []
        );

    const slots = createHiddenItemSlots(
        environment,
        getSyncTestDefinition
    );

    assert.deepEqual(slots, {});
});

// 4
test("rejects missing definitions and uninitialized loot sources", () => {
    const { lab } = createContext();

    assert.throws(
        () => createHiddenItemSlots(
            lab.environment,
            () => undefined
        ),

        /Missing loot object definition/
    );

    const environment =
        structuredClone(lab.environment);

    Object.values(environment)[0].body = null;

    assert.throws(
        () => createHiddenItemSlots(
            environment,
            resolveEligibleDefinition
        ),

        /Loot source has no physics body/
    );
});

// 5
test("detects covered locations and exact clearance boundaries", () => {
    const {
        slot,
        readObjects
    } = createContext();

    const object = readObjects()[0];

    assert.equal(
        objectCoversItemSlot(slot, object),
        true
    );

    // A 64 px rectangle has a half-width of 32.
    // The additional 8 px accounts for clearance.
    const boundaryObject = {
        ...object,

        x: slot.x + 40
    };

    assert.equal(
        objectCoversItemSlot(
            slot,
            boundaryObject
        ),

        true
    );

    assert.equal(
        objectCoversItemSlot(
            slot,

            {
                ...boundaryObject,

                x: slot.x + 40.01
            }
        ),

        false
    );
});

// 6
test("accurately checks circular clearance near rectangle corners", () => {
    const {
        slot,
        readObjects
    } = createContext();

    const object = readObjects()[0];

    assert.equal(
        objectCoversItemSlot(
            slot,

            {
                ...object,

                x: slot.x + 37,
                y: slot.y + 37
            }
        ),

        true
    );

    assert.equal(
        objectCoversItemSlot(
            slot,

            {
                ...object,

                x: slot.x + 38,
                y: slot.y + 38
            }
        ),

        false
    );
});

// 7
test("accounts for rotated rectangular collision geometry", () => {
    const {
        slot,
        readObjects
    } = createContext();

    const object = {
        ...readObjects()[0],

        x: slot.x + 35,

        collisionWidth: 80,

        collisionHeight: 20
    };

    assert.equal(
        objectCoversItemSlot(slot, object),
        true
    );

    const rotated = {
        ...object,

        rotationCos: 0,

        rotationSin: 1
    };

    assert.equal(
        objectCoversItemSlot(slot, rotated),
        false
    );
});

// 8
test("allows other objects on the same map to cover a loot location", () => {
    const {
        slot,
        readObjects
    } = createContext();

    const original = readObjects()[0];

    const moved = {
        ...original,

        x: slot.x + 150
    };

    const otherObject = {
        ...original,

        id: "two-houses:2",

        bodyId: original.bodyId + 1
    };

    assert.equal(
        isHiddenItemCovered(slot, [moved]),
        false
    );

    assert.equal(
        isHiddenItemCovered(
            slot,
            [moved, otherObject]
        ),

        true
    );

    assert.equal(
        isHiddenItemCovered(
            slot,
            [
                moved,

                {
                    ...otherObject,

                    mapId: "fortress-v1"
                }
            ]
        ),

        false
    );
});

// 9
test("updates exposure and re-covering without duplicate transitions", () => {
    const {
        slots,
        slot,
        readObjects
    } = createContext();

    const original = readObjects()[0];

    const moved = {
        ...original,

        x: slot.x + 150
    };

    assert.equal(
        updateHiddenItemCoverage(
            slots,
            [original]
        ),

        0
    );

    assert.equal(
        updateHiddenItemCoverage(
            slots,
            [moved]
        ),

        1
    );

    assert.equal(slot.covered, false);

    assert.equal(
        updateHiddenItemCoverage(
            slots,
            [moved]
        ),

        0
    );

    assert.equal(
        updateHiddenItemCoverage(
            slots,
            [original]
        ),

        1
    );

    assert.equal(slot.covered, true);
});

// 10
test("exposes a fixed loot location through actual player pushing", () => {
    const {
        lab,
        slots,
        slot,
        readObjects
    } = createContext();

    for (let i = 0; i < 40; i++) {
        lab.step([[127, 0]]);

        updateHiddenItemCoverage(
            slots,
            readObjects()
        );
    }

    assert.equal(slot.covered, false);

    assert.equal(slot.x, 360);

    assert.equal(slot.y, 300);

    const object = readObjects()[0];

    assert.ok(
        object.x > slot.x + 40
    );
});

// 11
test("keeps hidden item states independent without mutating environmental state", () => {
    const {
        lab,
        slots,
        slot,
        readObjects
    } = createContext();

    const before =
        structuredClone(lab.environment);

    const second = createHiddenItemSlots(
        lab.environment,
        resolveEligibleDefinition
    );

    updateHiddenItemCoverage(
        slots,

        readObjects().map(object => ({
            ...object,

            x: object.x + 150
        }))
    );

    assert.equal(slot.covered, false);

    assert.equal(
        second[slot.id].covered,
        true
    );

    assert.deepEqual(
        lab.environment,
        before
    );
});

// 12
test("returns exposed locations and preserves serializable state", () => {
    const {
        slots,
        slot,
        readObjects
    } = createContext();

    assert.deepEqual(
        getExposedHiddenItemSlots(slots),
        []
    );

    updateHiddenItemCoverage(
        slots,

        readObjects().map(object => ({
            ...object,

            x: object.x + 150
        }))
    );

    const exposed =
        getExposedHiddenItemSlots(slots);

    assert.equal(exposed.length, 1);

    assert.equal(exposed[0].id, slot.id);

    assert.deepEqual(
        JSON.parse(JSON.stringify(slots)),
        slots
    );
});
