
import test from "node:test";
import assert from "node:assert/strict";

import {
    resolveEnvironmentDefinition,
    getEnvironmentImagePaths,
    preloadEnvironmentSprites,
    drawEnvironmentObject,
    drawEnvironmentObjects
} from "../../client/rendering/environment-renderer.ts";

import {
    shouldDrawCachedMapObject
} from "../../client/maps/cached-object-policy.ts";

const IMAGE_PATH =
    "assets/tilesets/two-houses.png";

function createObject(overrides = {}) {
    return {
        id: "two-houses:120",
        bodyId: 26,
        definitionId: "two-houses-129",
        mapId: "two-houses",
        gid: 129,

        x: 1457.523604,
        y: 1870.217548,

        rotationCos: 1,
        rotationSin: 0,

        width: 80,
        height: 40,

        collisionWidth: 80,
        collisionHeight: 40,

        ...overrides
    };
}

function createImage(overrides = {}) {
    return {
        naturalWidth: 1728,
        naturalHeight: 1280,

        ...overrides
    };
}

/**
 * Record Canvas drawing operations without
 * requiring a browser during Node unit tests.
 */
function createContext() {
    const calls = [];

    const context = {
        imageSmoothingEnabled: true,

        save() {
            calls.push(["save"]);
        },

        restore() {
            calls.push(["restore"]);
        },

        translate(...args) {
            calls.push(["translate", ...args]);
        },

        rotate(...args) {
            calls.push(["rotate", ...args]);
        },

        drawImage(...args) {
            calls.push(["drawImage", ...args]);
        },

        fillRect(...args) {
            calls.push(["fillRect", ...args]);
        },

        strokeRect(...args) {
            calls.push(["strokeRect", ...args]);
        }
    };

    return { context, calls };
}

// 1
test("resolves historical environmental sprite definitions", () => {
    const definition =
        resolveEnvironmentDefinition(
            createObject()
        );

    assert.equal(
        definition.id,
        "two-houses-129"
    );

    assert.equal(
        definition.sprite.imagePath,
        IMAGE_PATH
    );
});

// 2
test("resolves the temporary Fortress synchronization crate", () => {
    const definition =
        resolveEnvironmentDefinition(
            createObject({
                mapId: "fortress-v1",

                definitionId:
                    "dev-fortress-crate-129"
            })
        );

    assert.equal(
        definition.sprite.sourceX,
        1280
    );

    assert.equal(
        definition.sprite.sourceY,
        256
    );
});

// 3
test("rejects unknown or mismatched sprite definitions", () => {
    assert.equal(
        resolveEnvironmentDefinition(
            createObject({
                definitionId: "unknown"
            })
        ),

        undefined
    );

    assert.equal(
        resolveEnvironmentDefinition(
            createObject({
                gid: 999
            })
        ),

        undefined
    );
});

// 4
test("deduplicates shared environmental tilesheet paths", () => {
    assert.deepEqual(
        getEnvironmentImagePaths(),
        [IMAGE_PATH]
    );
});

// 5
test("preloads the shared tilesheet only once", async () => {
    let loads = 0;

    const image = createImage();

    const images =
        await preloadEnvironmentSprites(
            async path => {
                loads++;

                assert.equal(
                    path,
                    IMAGE_PATH
                );

                return image;
            }
        );

    assert.equal(loads, 1);

    assert.equal(images.size, 1);

    assert.equal(
        images.get(IMAGE_PATH),
        image
    );
});

// 6
test("draws the correct historical source rectangle", () => {
    const { context, calls } =
        createContext();

    const image = createImage();

    const images = new Map([
        [IMAGE_PATH, image]
    ]);

    const result = drawEnvironmentObject(
        context,
        createObject(),
        images
    );

    assert.equal(result, true);

    const draw = calls.find(
        call => call[0] === "drawImage"
    );

    assert.deepEqual(
        draw,
        [
            "drawImage",

            image,

            // Source.
            1280, 256, 64, 64,

            // Destination.
            -40, -20, 80, 40
        ]
    );
});

// 7
test("draws sprites at synchronized pixel-space positions", () => {
    const { context, calls } =
        createContext();

    drawEnvironmentObject(
        context,

        createObject({
            x: 500,
            y: 750
        }),

        new Map([
            [IMAGE_PATH, createImage()]
        ])
    );

    assert.deepEqual(
        calls.find(
            call => call[0] === "translate"
        ),

        ["translate", 500, 750]
    );
});

// 8
test("applies synchronized sprite rotation", () => {
    const { context, calls } =
        createContext();

    drawEnvironmentObject(
        context,

        createObject({
            rotationCos: 0,
            rotationSin: 1
        }),

        new Map([
            [IMAGE_PATH, createImage()]
        ])
    );

    const rotation = calls.find(
        call => call[0] === "rotate"
    );

    assert.equal(
        rotation[1],
        Math.PI / 2
    );
});

// 9
test("draws a visible fallback when the sprite is missing", () => {
    const { context, calls } =
        createContext();

    const result = drawEnvironmentObject(
        context,
        createObject(),
        new Map()
    );

    assert.equal(result, false);

    assert.ok(
        calls.some(
            call => call[0] === "fillRect"
        )
    );

    assert.ok(
        !calls.some(
            call => call[0] === "drawImage"
        )
    );

    assert.deepEqual(
        calls.at(-1),
        ["restore"]
    );
});

// 10
test("uses fallback for out-of-bounds source rectangles", () => {
    const { context, calls } =
        createContext();

    const result = drawEnvironmentObject(
        context,

        createObject(),

        new Map([
            [
                IMAGE_PATH,
                createImage({
                    naturalWidth: 64,
                    naturalHeight: 64
                })
            ]
        ])
    );

    assert.equal(result, false);

    assert.ok(
        !calls.some(
            call => call[0] === "drawImage"
        )
    );
});

// 11
test("draws multiple objects with independent Canvas transforms", () => {
    const { context, calls } =
        createContext();

    drawEnvironmentObjects(
        context,

        [
            createObject(),

            createObject({
                id: "two-houses:121",
                x: 600,
                y: 400
            })
        ],

        new Map([
            [IMAGE_PATH, createImage()]
        ])
    );

    for (
        const operation of [
            "save",
            "drawImage",
            "restore"
        ]
    ) {
        assert.equal(
            calls.filter(
                call =>
                    call[0] === operation
            ).length,

            2
        );
    }
});

// 12
test("excludes only explicitly identified cached map objects", () => {
    const excluded = new Set([
        120,
        121
    ]);

    assert.equal(
        shouldDrawCachedMapObject(
            { id: 120 },
            excluded
        ),

        false
    );

    assert.equal(
        shouldDrawCachedMapObject(
            { id: 122 },
            excluded
        ),

        true
    );

    assert.equal(
        shouldDrawCachedMapObject(
            {},
            excluded
        ),

        true
    );

    assert.equal(
        shouldDrawCachedMapObject(
            { id: 120 },
            new Set()
        ),

        true
    );
});
