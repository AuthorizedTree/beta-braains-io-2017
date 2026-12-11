
import test from "node:test";
import assert from "node:assert/strict";

import {
    isDebrisLayer,
    classifyEnvironmentObject
} from "../../src/environment/object-classification.ts";

function createObject(overrides = {}) {
    return {
        id: 120,

        name: "box",

        class: "dynamic",

        kind: "tile",

        layer: "debris",

        width: 91.704,

        height: 91.704,

        visible: true,

        tile: {
            gid: 129,

            status: "resolved",

            imageStatus: "local-file-exists"
        },

        ...overrides
    };
}

// 1
test("recognizes candidate debris layers", () => {
    assert.equal(isDebrisLayer("debris"), true);

    assert.equal(
        isDebrisLayer("Furniture"),
        true
    );

    assert.equal(
        isDebrisLayer("Environment/Props"),
        true
    );

    assert.equal(isDebrisLayer("floor"), false);

    assert.equal(isDebrisLayer("walls"), false);
});

// 2
test("classifies explicit dynamic objects", () => {
    const result = classifyEnvironmentObject(
        createObject()
    );

    assert.equal(
        result.category,
        "dynamic-object"
    );

    assert.equal(
        result.evidence,
        "explicit-dynamic-class"
    );

    assert.equal(
        result.readiness,
        "ready-for-configuration"
    );
});

// 3
test("normalizes historical class capitalization", () => {
    const result = classifyEnvironmentObject(
        createObject({
            class: " Dynamic "
        })
    );

    assert.equal(
        result.category,
        "dynamic-object"
    );
});

// 4
test("preserves explicit dynamic classification outside debris layers", () => {
    const result = classifyEnvironmentObject(
        createObject({
            layer: "environment"
        })
    );

    assert.equal(
        result.category,
        "dynamic-object"
    );

    assert.equal(
        result.readiness,
        "ready-for-configuration"
    );
});

// 5
test("does not assume unlabeled debris is dynamic", () => {
    const result = classifyEnvironmentObject(
        createObject({
            class: ""
        })
    );

    assert.equal(
        result.category,
        "unclassified"
    );

    assert.equal(
        result.evidence,
        "debris-layer-candidate"
    );

    assert.equal(
        result.readiness,
        "review-required"
    );
});

// 6
test("does not infer collision behavior from wall layer names", () => {
    const result = classifyEnvironmentObject(
        createObject({
            class: "",

            layer: "walls"
        })
    );

    assert.equal(
        result.category,
        "unclassified"
    );

    assert.equal(
        result.evidence,
        "insufficient-metadata"
    );
});

// 7
test("blocks unresolved tile references", () => {
    const result = classifyEnvironmentObject(
        createObject({
            class: "",

            tile: {
                gid: 1426,

                status: "gid-out-of-range",

                imageStatus: "remote-unverified"
            }
        })
    );

    assert.equal(
        result.category,
        "unclassified"
    );

    assert.equal(
        result.readiness,
        "blocked"
    );
});

// 8
test("preserves dynamic classification when an image is missing", () => {
    const result = classifyEnvironmentObject(
        createObject({
            tile: {
                gid: 129,

                status: "resolved",

                imageStatus: "local-file-missing"
            }
        })
    );

    assert.equal(
        result.category,
        "dynamic-object"
    );

    assert.equal(
        result.readiness,
        "blocked"
    );
});

// 9
test("requires review for unverified remote images", () => {
    const result = classifyEnvironmentObject(
        createObject({
            tile: {
                gid: 129,

                status: "resolved",

                imageStatus: "remote-unverified"
            }
        })
    );

    assert.equal(
        result.readiness,
        "review-required"
    );
});

// 10
test("blocks invalid environmental object dimensions", () => {
    const cases = [
        { width: 0 },
        { width: -20 },
        { height: 0 },
        { height: NaN },
        { width: Infinity }
    ];

    for (const overrides of cases) {
        const result = classifyEnvironmentObject(
            createObject(overrides)
        );

        assert.equal(
            result.readiness,
            "blocked"
        );
    }
});

// 11
test("requires review for hidden or unsupported objects", () => {
    const cases = [
        { visible: false },

        {
            kind: "polygon",
            tile: null
        }
    ];

    for (const overrides of cases) {
        const result = classifyEnvironmentObject(
            createObject(overrides)
        );

        assert.equal(
            result.readiness,
            "review-required"
        );
    }
});

// 12
test("does not modify historical object metadata", () => {
    const object = createObject();

    const before = structuredClone(object);

    classifyEnvironmentObject(object);

    assert.deepEqual(object, before);
});
