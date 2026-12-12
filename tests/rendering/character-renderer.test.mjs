
import test from "node:test";
import assert from "node:assert/strict";

import {
    PLAYER_CHARACTER_TYPES
} from "../../src/players/character-type.ts";

import {
    CHARACTER_SPRITE_PATHS,
    CHARACTER_FALLBACK_COLORS,
    getCharacterSpritePath,
    getCharacterSprite,
    preloadCharacterSprites
} from "../../client/assets/character-sprites.ts";

import {
    CHARACTER_SPRITE_ANGLE_OFFSET,
    calculateCharacterSpriteSize,
    drawPlayer
} from "../../client/rendering/character-renderer.ts";

function createImage(width = 54, height = 43) {
    return {
        naturalWidth: width,
        naturalHeight: height
    };
}

function createPlayer(overrides = {}) {
    return {
        x: 300,
        y: 400,

        radius: 20,

        angle: 0,

        name: "Test Player",

        isLocal: false,

        alive: true,

        characterType: "human",

        ...overrides
    };
}

/**
 * Mock Canvas rendering operations so
 * these tests do not require a browser.
 */
function createContext() {
    const calls = [];

    const ctx = {
        fillStyle: "",
        strokeStyle: "",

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

        beginPath() {
            calls.push(["beginPath"]);
        },

        arc(...args) {
            calls.push(["arc", ...args]);
        },

        moveTo(...args) {
            calls.push(["moveTo", ...args]);
        },

        lineTo(...args) {
            calls.push(["lineTo", ...args]);
        },

        fill() {
            calls.push(["fill", this.fillStyle]);
        },

        stroke() {
            calls.push(["stroke"]);
        },

        strokeText(...args) {
            calls.push(["strokeText", ...args]);
        },

        fillText(...args) {
            calls.push(["fillText", ...args]);
        }
    };

    return {
        ctx,
        calls
    };
}

// 1
test("registers a unique immutable sprite path for every character type", () => {
    assert.ok(
        Object.isFrozen(CHARACTER_SPRITE_PATHS)
    );

    assert.deepEqual(
        Object.keys(CHARACTER_SPRITE_PATHS),
        [...PLAYER_CHARACTER_TYPES]
    );

    const paths = PLAYER_CHARACTER_TYPES.map(
        getCharacterSpritePath
    );

    assert.equal(new Set(paths).size, 4);

    for (const type of PLAYER_CHARACTER_TYPES) {
        assert.equal(
            getCharacterSpritePath(type),
            `assets/sprites/characters/${type}.png`
        );
    }
});

// 2
test("rejects invalid character sprite identifiers", () => {
    for (const type of [
        "zombie",
        "unknown",
        "constructor",
        "__proto__",
        null,
        undefined
    ]) {
        assert.throws(
            () => getCharacterSpritePath(type),
            /Invalid player character type/
        );
    }
});

// 3
test("preloads every character sprite exactly once per preload call", async () => {
    const requested = [];

    const images =
        await preloadCharacterSprites(
            async path => {
                requested.push(path);
                return createImage();
            }
        );

    assert.equal(requested.length, 4);
    assert.equal(new Set(requested).size, 4);
    assert.equal(images.size, 4);

    for (const type of PLAYER_CHARACTER_TYPES) {
        assert.ok(
            getCharacterSprite(type, images)
        );
    }
});

// 4
test("preserves available sprites when other images fail to load", async () => {
    const images =
        await preloadCharacterSprites(
            async path => {
                if (path.endsWith("red-zombie.png")) {
                    throw new Error(
                        "Simulated missing image"
                    );
                }

                if (path.endsWith("purple-zombie.png")) {
                    return createImage(0, 0);
                }

                return createImage();
            }
        );

    assert.equal(images.size, 2);

    assert.ok(images.has("human"));
    assert.ok(images.has("green-zombie"));

    assert.equal(
        images.has("red-zombie"),
        false
    );

    assert.equal(
        images.has("purple-zombie"),
        false
    );
});

// 5
test("normalizes visual widths while preserving image aspect ratios", () => {
    const human =
        calculateCharacterSpriteSize(
            20,
            44,
            34
        );

    const zombie =
        calculateCharacterSpriteSize(
            20,
            54,
            43
        );

    assert.deepEqual(human, {
        width: 44,
        height: 34
    });

    assert.equal(zombie.width, 44);

    assert.ok(
        Math.abs(
            zombie.height - 44 * 43 / 54
        ) < 0.000001
    );
});

// 6
test("rejects invalid visual dimensions", () => {
    const inputs = [
        [0, 44, 34],
        [-1, 44, 34],
        [20, 0, 34],
        [20, 44, 0],
        [20, NaN, 34],
        [20, 44, Infinity]
    ];

    for (const input of inputs) {
        assert.throws(
            () => calculateCharacterSpriteSize(...input),
            /Invalid character sprite dimensions/
        );
    }
});

// 7
test("draws the correct recovered sprite for every character type", () => {
    const images = new Map(
        PLAYER_CHARACTER_TYPES.map(type => [
            type,
            createImage()
        ])
    );

    for (const type of PLAYER_CHARACTER_TYPES) {
        const { ctx, calls } = createContext();

        drawPlayer(
            ctx,
            createPlayer({
                characterType: type
            }),
            images
        );

        const drawing = calls.find(
            call => call[0] === "drawImage"
        );

        assert.ok(drawing);

        assert.strictEqual(
            drawing[1],
            images.get(type)
        );

        assert.equal(
            drawing[2],
            -22
        );

        assert.equal(
            drawing[4],
            44
        );

        assert.deepEqual(
            calls.find(
                call => call[0] === "translate"
            ),
            ["translate", 300, 400]
        );
    }
});

// 8
test("applies aiming and sprite orientation while keeping labels upright", () => {
    const { ctx, calls } = createContext();

    const images = new Map([
        ["human", createImage(44, 34)]
    ]);

    drawPlayer(
        ctx,
        createPlayer({
            angle: Math.PI
        }),
        images
    );

    const rotations = calls.filter(
        call => call[0] === "rotate"
    );

    assert.deepEqual(rotations, [
        ["rotate", Math.PI],
        ["rotate", CHARACTER_SPRITE_ANGLE_OFFSET]
    ]);

    const restoreIndex = calls.findIndex(
        call => call[0] === "restore"
    );

    const labelIndex = calls.findIndex(
        call => call[0] === "fillText"
    );

    assert.ok(restoreIndex < labelIndex);
});

// 9
test("draws faction-specific fallback colors when sprites are missing", () => {
    for (const type of PLAYER_CHARACTER_TYPES) {
        const { ctx, calls } = createContext();

        drawPlayer(
            ctx,
            createPlayer({
                characterType: type
            }),
            new Map()
        );

        assert.equal(
            calls.some(
                call => call[0] === "drawImage"
            ),
            false
        );

        assert.ok(
            calls.some(
                call =>
                    call[0] === "fill" &&
                    call[1] ===
                        CHARACTER_FALLBACK_COLORS[type]
            )
        );
    }
});

// 10
test("does not draw inactive players or invalid physical transforms", () => {
    const invalidPlayers = [
        { alive: false },
        { x: NaN },
        { y: Infinity },
        { angle: NaN },
        { radius: 0 }
    ];

    for (const overrides of invalidPlayers) {
        const { ctx, calls } = createContext();

        drawPlayer(
            ctx,
            createPlayer(overrides),
            new Map()
        );

        assert.equal(calls.length, 0);
    }
});

// 11
test("restores Canvas state when sprite drawing fails", () => {
    const { ctx, calls } = createContext();

    ctx.drawImage = () => {
        throw new Error(
            "Simulated drawing error"
        );
    };

    const images = new Map([
        ["human", createImage(44, 34)]
    ]);

    assert.throws(
        () => drawPlayer(
            ctx,
            createPlayer(),
            images
        ),
        /Simulated drawing error/
    );

    assert.deepEqual(
        calls.at(-1),
        ["restore"]
    );
});

// 12
test("selects a new sprite after a character type changes without modifying player data", () => {
    const { ctx, calls } = createContext();

    const humanImage =
        createImage(44, 34);

    const zombieImage =
        createImage(54, 43);

    const images = new Map([
        ["human", humanImage],
        ["green-zombie", zombieImage]
    ]);

    const human = Object.freeze(
        createPlayer()
    );

    const infected = Object.freeze({
        ...human,
        characterType: "green-zombie"
    });

    drawPlayer(ctx, human, images);

    drawPlayer(ctx, infected, images);

    const drawings = calls.filter(
        call => call[0] === "drawImage"
    );

    assert.equal(drawings.length, 2);

    assert.strictEqual(
        drawings[0][1],
        humanImage
    );

    assert.strictEqual(
        drawings[1][1],
        zombieImage
    );

    assert.equal(
        human.characterType,
        "human"
    );

    assert.equal(
        infected.characterType,
        "green-zombie"
    );
});
