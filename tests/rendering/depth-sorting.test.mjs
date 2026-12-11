
import test from "node:test";
import assert from "node:assert/strict";

import {
    compareRenderDepth,
    sortDepthEntries,
    drawDepthSorted
} from "../../client/rendering/depth-sorting.ts";

function createEntry(overrides = {}) {
    return {
        id: "entity-1",
        bodyId: 1,
        kind: "environment",
        y: 100,
        draw: () => {},

        ...overrides
    };
}

function getIds(entries) {
    return entries.map(entry => entry.id);
}

// 1
test("supports an empty rendering queue", () => {
    assert.deepEqual(
        sortDepthEntries([]),
        []
    );

    assert.doesNotThrow(
        () => drawDepthSorted([])
    );
});

// 2
test("sorts environmental objects by ascending world Y", () => {
    const entries = [
        createEntry({
            id: "crate-a",
            bodyId: 1,
            y: 300
        }),

        createEntry({
            id: "crate-b",
            bodyId: 2,
            y: 100
        }),

        createEntry({
            id: "chair",
            bodyId: 3,
            y: 200
        })
    ];

    assert.deepEqual(
        getIds(sortDepthEntries(entries)),

        [
            "crate-b",
            "chair",
            "crate-a"
        ]
    );
});

// 3
test("sorts players by ascending world Y", () => {
    const entries = [
        createEntry({
            id: "player-a",
            bodyId: 2,
            kind: "player",
            y: 200
        }),

        createEntry({
            id: "player-b",
            bodyId: 1,
            kind: "player",
            y: 100
        })
    ];

    assert.deepEqual(
        getIds(sortDepthEntries(entries)),

        ["player-b", "player-a"]
    );
});

// 4
test("draws players behind objects when positioned north", () => {
    const entries = [
        createEntry({
            id: "crate",
            bodyId: 1,
            y: 200
        }),

        createEntry({
            id: "player",
            bodyId: 2,
            kind: "player",
            y: 170
        })
    ];

    assert.deepEqual(
        getIds(sortDepthEntries(entries)),

        ["player", "crate"]
    );
});

// 5
test("draws players in front of objects when positioned south", () => {
    const entries = [
        createEntry({
            id: "player",
            bodyId: 2,
            kind: "player",
            y: 230
        }),

        createEntry({
            id: "crate",
            bodyId: 1,
            y: 200
        })
    ];

    assert.deepEqual(
        getIds(sortDepthEntries(entries)),

        ["crate", "player"]
    );
});

// 6
test("draws environmental objects first at identical depth", () => {
    const entries = [
        createEntry({
            id: "player",
            bodyId: 1,
            kind: "player",
            y: 200
        }),

        createEntry({
            id: "crate",
            bodyId: 2,
            y: 200
        })
    ];

    assert.deepEqual(
        getIds(sortDepthEntries(entries)),

        ["crate", "player"]
    );
});

// 7
test("uses numeric body IDs to resolve equal-depth ties", () => {
    const entries = [
        createEntry({
            id: "body-10",
            bodyId: 10
        }),

        createEntry({
            id: "body-2",
            bodyId: 2
        }),

        createEntry({
            id: "body-5",
            bodyId: 5
        })
    ];

    assert.deepEqual(
        getIds(sortDepthEntries(entries)),

        ["body-2", "body-5", "body-10"]
    );
});

// 8
test("uses stable identifiers as a final tie breaker", () => {
    const a = createEntry({
        id: "object-a"
    });

    const b = createEntry({
        id: "object-b"
    });

    assert.ok(compareRenderDepth(a, b) < 0);
    assert.ok(compareRenderDepth(b, a) > 0);
    assert.equal(compareRenderDepth(a, a), 0);
});

// 9
test("does not modify the original rendering collection", () => {
    const entries = [
        createEntry({
            id: "first",
            y: 300
        }),

        createEntry({
            id: "second",
            y: 100
        })
    ];

    const ordered =
        sortDepthEntries(entries);

    assert.notStrictEqual(
        ordered,
        entries
    );

    assert.deepEqual(
        getIds(entries),

        ["first", "second"]
    );

    assert.deepEqual(
        getIds(ordered),

        ["second", "first"]
    );
});

// 10
test("ignores invalid rendering positions and body identifiers", () => {
    const entries = [
        createEntry({
            id: "valid",
            y: 100
        }),

        createEntry({
            id: "invalid-position",
            y: NaN
        }),

        createEntry({
            id: "infinite-position",
            y: Infinity
        }),

        createEntry({
            id: "invalid-body",
            bodyId: -1
        }),

        createEntry({
            id: "fractional-body",
            bodyId: 1.5
        })
    ];

    assert.deepEqual(
        getIds(sortDepthEntries(entries)),

        ["valid"]
    );
});

// 11
test("executes every drawing operation once in depth order", () => {
    const calls = [];

    const entries = [
        createEntry({
            id: "player-south",
            kind: "player",
            bodyId: 3,
            y: 300,

            draw: () => {
                calls.push("player-south");
            }
        }),

        createEntry({
            id: "crate",
            bodyId: 2,
            y: 200,

            draw: () => {
                calls.push("crate");
            }
        }),

        createEntry({
            id: "player-north",
            kind: "player",
            bodyId: 1,
            y: 100,

            draw: () => {
                calls.push("player-north");
            }
        })
    ];

    drawDepthSorted(entries);

    assert.deepEqual(
        calls,

        [
            "player-north",
            "crate",
            "player-south"
        ]
    );
});

// 12
test("updates rendering order when an entity moves between frames", () => {
    const crate = createEntry({
        id: "crate",
        bodyId: 1,
        y: 200
    });

    const player = createEntry({
        id: "player",
        bodyId: 2,
        kind: "player",
        y: 150
    });

    assert.deepEqual(
        getIds(
            sortDepthEntries([
                crate,
                player
            ])
        ),

        ["player", "crate"]
    );

    const movedPlayer = {
        ...player,

        y: 250
    };

    assert.deepEqual(
        getIds(
            sortDepthEntries([
                crate,
                movedPlayer
            ])
        ),

        ["crate", "player"]
    );
});
