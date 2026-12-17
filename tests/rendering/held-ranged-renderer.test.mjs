import test from "node:test";

import assert from "node:assert/strict";

import {
    RANGED_WEAPON_IDS,

    getRangedWeaponDefinition

} from "../../src/weapons/ranged-definitions.ts";

import {
    preloadRangedSprites,

    calculateRangedSpriteSize,

    drawHeldRanged

} from "../../client/rendering/held-ranged-renderer.ts";

// 1
test("preloads all seven ranged weapon sprites", async () => {
    const paths = [];

    const images = await preloadRangedSprites(
        async path => {
            paths.push(path);

            return {
                naturalWidth: 10,
                naturalHeight: 40
            };
        }
    );

    assert.equal(
        images.size,
        7
    );

    assert.equal(
        new Set(paths).size,
        7
    );

    for (const id of RANGED_WEAPON_IDS) {
        assert.equal(
            images.has(id),
            true
        );
    }

    assert.equal(
        images.has("sniper"),
        true
    );
});

// 2
test("preserves available ranged sprites when another image is missing", async () => {
    const images = await preloadRangedSprites(
        async path => {
            if (path.endsWith("/uzi.png")) {
                throw new Error(
                    "Simulated missing sprite"
                );
            }

            return {
                naturalWidth: 10,
                naturalHeight: 40
            };
        }
    );

    assert.equal(
        images.size,
        6
    );

    assert.equal(
        images.has("uzi"),
        false
    );

    assert.equal(
        images.has("glock"),
        true
    );

    assert.equal(
        images.has("sniper"),
        true
    );
});

// 3
test("applies the calibrated Glock sprite thickness", () => {
    const size =
        calculateRangedSpriteSize(
            "glock",
            9,
            38
        );

    assert.equal(
        size.length,
        24
    );

    assert.ok(
        Math.abs(
            size.thickness -
            24 * 9 / 38 * 1.3
        ) < 1e-8
    );
});

// 4
test("preserves the potato gun sprite aspect ratio", () => {
    const size =
        calculateRangedSpriteSize(
            "potato-gun",
            18,
            60
        );

    assert.equal(
        size.length,
        58
    );

    assert.ok(
        Math.abs(
            size.thickness -
            58 * 18 / 60
        ) < 1e-8
    );
});

// 5
test("rejects invalid ranged sprite dimensions", () => {
    for (
        const dimensions of [
            [0, 40],
            [10, 0],
            [-1, 40],
            [NaN, 40],
            [10, Infinity]
        ]
    ) {
        assert.throws(
            () => calculateRangedSpriteSize(
                "glock",

                dimensions[0],

                dimensions[1]
            )
        );
    }
});

function createMockCanvas() {
    const operations = [];

    const ctx = {
        save() {
            operations.push(["save"]);
        },

        restore() {
            operations.push(["restore"]);
        },

        translate(x, y) {
            operations.push([
                "translate",
                x,
                y
            ]);
        },

        rotate(angle) {
            operations.push([
                "rotate",
                angle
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

        strokeRect(...args) {
            operations.push([
                "strokeRect",
                ...args
            ]);
        },

        setLineDash(...args) {
            operations.push([
                "setLineDash",
                ...args
            ]);
        },

        beginPath() {
            operations.push([
                "beginPath"
            ]);
        },

        arc(...args) {
            operations.push([
                "arc",
                ...args
            ]);
        },

        fill() {
            operations.push([
                "fill"
            ]);
        }
    };

    return {
        ctx,
        operations
    };
}

// 6
test("positions ranged sprites in front of the player", () => {
    const {
        ctx,
        operations
    } = createMockCanvas();

    const image = {
        naturalWidth: 9,
        naturalHeight: 38
    };

    const images = new Map([
        ["glock", image]
    ]);

    drawHeldRanged(
        ctx,
        {
            weaponId: "glock",

            ownerX: 100,

            ownerY: 200,

            ownerRadius: 20,

            angle: Math.PI / 2
        },
        images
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
        operations[3],
        ["translate", 26, 0]
    );

    const drawOperation =
        operations.find(
            op => op[0] === "drawImage"
        );

    assert.ok(drawOperation);

    assert.equal(
        drawOperation[1],
        image
    );

    assert.equal(
        operations.filter(
            op => op[0] === "save"
        ).length,

        operations.filter(
            op => op[0] === "restore"
        ).length
    );
});

// 7
test("draws a visible fallback for missing ranged artwork", () => {
    const {
        ctx,
        operations
    } = createMockCanvas();

    drawHeldRanged(
        ctx,
        {
            weaponId: "ak47",

            ownerX: 100,

            ownerY: 100,

            ownerRadius: 20,

            angle: 0
        },
        new Map()
    );

    assert.ok(
        operations.some(
            op => op[0] === "fillRect"
        )
    );

    assert.equal(
        operations.some(
            op => op[0] === "drawImage"
        ),
        false
    );
});

// 8
test("preserves the sniper sprite aspect ratio", () => {
    const definition =
        getRangedWeaponDefinition(
            "sniper"
        );

    const imageWidth = 10;
    const imageHeight = 67;

    const size =
        calculateRangedSpriteSize(
            "sniper",

            imageWidth,

            imageHeight
        );

    assert.equal(
        size.length,

        definition.visualLength
    );

    const expectedThickness =
        definition.visualLength *
        imageWidth /
        imageHeight;

    assert.ok(
        Math.abs(
            size.thickness -
            expectedThickness
        ) < 1e-8
    );
});

// 9
test("renders all seven ranged weapons with consistent aiming transforms and muzzle positions", () => {
    const directions = [
        0,
        Math.PI / 2,
        Math.PI,
        Math.PI * 1.5
    ];

    for (const id of RANGED_WEAPON_IDS) {
        const definition =
            getRangedWeaponDefinition(id);

        const image = {
            naturalWidth: 10,

            naturalHeight: 40
        };

        const images = new Map([
            [id, image]
        ]);

        for (const angle of directions) {
            const {
                ctx,
                operations
            } = createMockCanvas();

            drawHeldRanged(
                ctx,

                {
                    weaponId: id,

                    ownerX: 100,

                    ownerY: 200,

                    ownerRadius: 20,

                    angle
                },

                images,

                true
            );

            const expectedDistance =
                Math.max(
                    0,
                    20 - 6
                ) +
                definition.visualLength / 2;

            assert.deepEqual(
                operations[1],

                ["translate", 100, 200]
            );

            assert.deepEqual(
                operations[2],

                ["rotate", angle]
            );

            assert.deepEqual(
                operations[3],

                [
                    "translate",

                    expectedDistance,

                    0
                ]
            );

            const drawOperation =
                operations.find(
                    op =>
                        op[0] === "drawImage"
                );

            assert.ok(
                drawOperation,

                `Expected sprite rendering for ${id}`
            );

            assert.equal(
                drawOperation[1],

                image
            );

            const muzzleOperation =
                operations.find(
                    op => op[0] === "arc"
                );

            assert.ok(
                muzzleOperation,

                `Expected muzzle position for ${id}`
            );

            assert.equal(
                muzzleOperation[1],

                definition.visualLength / 2
            );

            assert.equal(
                muzzleOperation[2],

                0
            );

            assert.equal(
                operations.filter(
                    op => op[0] === "save"
                ).length,

                operations.filter(
                    op => op[0] === "restore"
                ).length
            );
        }
    }
});
// 10
test("renders the recovered muzzle flash with its calibrated crop and size", () => {
    const {
        ctx,
        operations
    } = createMockCanvas();

    const weaponImage = {
        naturalWidth: 9,
        naturalHeight: 38
    };

    const gunfireImage = {
        naturalWidth: 20,
        naturalHeight: 16
    };

    drawHeldRanged(
        ctx,

        {
            weaponId: "glock",

            ownerX: 100,

            ownerY: 200,

            ownerRadius: 20,

            angle: 0,

            muzzleFlash: true
        },

        new Map([
            ["glock", weaponImage]
        ]),

        false,

        gunfireImage
    );

    const flashOperation =
        operations.find(
            op =>
                op[0] === "drawImage" &&
                op[1] === gunfireImage
        );

    assert.ok(
        flashOperation,

        "Expected recovered gunfire rendering"
    );

    assert.deepEqual(
        flashOperation,

        [
            "drawImage",
            gunfireImage,

            // Source crop.
            6,
            0,
            8,
            16,

            // Destination geometry.
            -8,
            -32,
            16,
            32
        ]
    );

    // The flash must be anchored
    // at the Glock's muzzle.
    assert.ok(
        operations.some(
            op =>
                op[0] === "translate" &&
                op[1] === 12 &&
                op[2] === 0
        )
    );

    assert.equal(
        operations.filter(
            op => op[0] === "save"
        ).length,

        operations.filter(
            op => op[0] === "restore"
        ).length
    );
});

// 11
test("does not render gunfire when the weapon has not fired", () => {
    const {
        ctx,
        operations
    } = createMockCanvas();

    const weaponImage = {
        naturalWidth: 9,
        naturalHeight: 38
    };

    const gunfireImage = {
        naturalWidth: 20,
        naturalHeight: 16
    };

    drawHeldRanged(
        ctx,

        {
            weaponId: "glock",

            ownerX: 100,

            ownerY: 200,

            ownerRadius: 20,

            angle: 0,

            muzzleFlash: false
        },

        new Map([
            ["glock", weaponImage]
        ]),

        false,

        gunfireImage
    );

    assert.equal(
        operations.some(
            op =>
                op[0] === "drawImage" &&
                op[1] === gunfireImage
        ),

        false
    );
});

// 12
test("does not render ordinary gunfire for the potato gun", () => {
    const {
        ctx,
        operations
    } = createMockCanvas();

    const potatoGunImage = {
        naturalWidth: 18,
        naturalHeight: 60
    };

    const gunfireImage = {
        naturalWidth: 20,
        naturalHeight: 16
    };

    drawHeldRanged(
        ctx,
        {
            weaponId: "potato-gun",

            ownerX: 100,
            ownerY: 200,

            ownerRadius: 20,

            angle: 0,

            muzzleFlash: true
        },

        new Map([
            ["potato-gun", potatoGunImage]
        ]),

        false,

        gunfireImage
    );

    assert.equal(
        operations.some(
            op =>
                op[0] === "drawImage" &&
                op[1] === gunfireImage
        ),

        false
    );
});

// 13
test("uses the shorter and wider calibrated AK-47 dimensions", () => {
    const size =
        calculateRangedSpriteSize(
            "ak47",
            4,
            50
        );

    assert.equal(
        size.length,
        46
    );

    assert.ok(
        Math.abs(
            size.thickness -
            46 * 4 / 50 * 2
        ) < 1e-8
    );
});
// 14
test("uses the shorter and wider calibrated shotgun dimensions", () => {
    const size =
        calculateRangedSpriteSize(
            "shotgun",

            9,

            55
        );

    assert.equal(
        size.length,
        44
    );

    const expectedThickness =
        44 * 9 / 55 * 1.75;

    assert.ok(
        Math.abs(
            size.thickness -
            expectedThickness
        ) < 1e-8
    );

    // Verify that the calibrated shotgun
    // is wider than its previous rendering.
    const previousThickness =
        56 * 9 / 55;

    assert.ok(
        size.thickness >
        previousThickness
    );
});