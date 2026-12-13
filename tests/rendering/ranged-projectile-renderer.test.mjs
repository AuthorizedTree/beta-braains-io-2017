import test from "node:test";

import assert from "node:assert/strict";

import {
    drawRangedProjectile
} from "../../client/rendering/ranged-projectile-renderer.ts";

function createMockCanvas() {
    const operations = [];

    const ctx = {
        save() {
            operations.push(["save"]);
        },

        restore() {
            operations.push(["restore"]);
        },

        translate(...args) {
            operations.push([
                "translate",
                ...args
            ]);
        },

        rotate(...args) {
            operations.push([
                "rotate",
                ...args
            ]);
        },

        drawImage(...args) {
            operations.push([
                "drawImage",
                ...args
            ]);
        },

        fillRect(...args) {
            operations.push([
                "fillRect",
                ...args
            ]);
        },

        beginPath() {
            operations.push(["beginPath"]);
        },

        arc(...args) {
            operations.push([
                "arc",
                ...args
            ]);
        },

        fill() {
            operations.push(["fill"]);
        }
    };

    return {
        ctx,
        operations
    };
}

// 1
test("renders traveling bullets and pellets with their correct dimensions", () => {
    const weapons = [
        ["glock", 3, 9],
        ["ak47", 3, 9],
        ["uzi", 3, 9],
        ["minigun", 3, 9],
        ["sniper", 4, 12],
        ["shotgun", 2, 4]
    ];

    for (
        const [weaponId, diameter, length]
        of weapons
    ) {
        const {
            ctx,
            operations
        } = createMockCanvas();

        drawRangedProjectile(
            ctx,

            {
                id: 1,

                weaponId,

                x: 100,

                y: 200,

                angle: Math.PI / 2,

                diameter
            },

            null
        );

        assert.deepEqual(
            operations[1],

            ["translate", 100, 200]
        );

        assert.deepEqual(
            operations[2],

            ["rotate", Math.PI / 2]
        );

        assert.deepEqual(
            operations.find(
                op => op[0] === "fillRect"
            ),

            [
                "fillRect",

                -length / 2,

                -diameter / 2,

                length,

                diameter
            ]
        );

        assert.equal(
            operations.at(-1)[0],

            "restore"
        );
    }
});

// 2
test("renders the recovered potato sprite instead of its circular fallback", () => {
    const {
        ctx,
        operations
    } = createMockCanvas();

    const potatoImage = {
        naturalWidth: 24,

        naturalHeight: 24
    };

    drawRangedProjectile(
        ctx,

        {
            id: 1,

            weaponId: "potato-gun",

            x: 100,

            y: 200,

            angle: 0,

            diameter: 18
        },

        potatoImage
    );

    assert.deepEqual(
        operations.find(
            op => op[0] === "drawImage"
        ),

        [
            "drawImage",

            potatoImage,

            -9,

            -9,

            18,

            18
        ]
    );

    assert.equal(
        operations.some(
            op => op[0] === "arc"
        ),

        false
    );

    assert.equal(
        operations.at(-1)[0],

        "restore"
    );
});

// 3
test("uses the potato fallback when recovered artwork is unavailable", () => {
    const {
        ctx,
        operations
    } = createMockCanvas();

    drawRangedProjectile(
        ctx,

        {
            id: 1,

            weaponId: "potato-gun",

            x: 100,

            y: 200,

            angle: 0,

            diameter: 18
        },

        null
    );

    assert.ok(
        operations.some(
            op => op[0] === "arc"
        )
    );

    assert.equal(
        operations.some(
            op => op[0] === "drawImage"
        ),

        false
    );

    assert.equal(
        operations.at(-1)[0],

        "restore"
    );
});

// 4
test("ignores invalid projectile rendering data", () => {
    const invalidProjectiles = [
        { weaponId: "unknown" },

        { x: NaN },

        { y: Infinity },

        { angle: NaN },

        { diameter: 0 },

        { diameter: -1 }
    ];

    for (
        const invalid of
        invalidProjectiles
    ) {
        const {
            ctx,
            operations
        } = createMockCanvas();

        drawRangedProjectile(
            ctx,

            {
                id: 1,

                weaponId: "glock",

                x: 100,

                y: 200,

                angle: 0,

                diameter: 3,

                ...invalid
            },

            null
        );

        assert.deepEqual(
            operations,

            []
        );
    }
});