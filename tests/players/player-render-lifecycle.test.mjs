import test from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    transitionPlayerToDead
} from "../../src/players/player-death.ts";

import {
    createVisiblePlayerBodyIds
} from "../../src/players/player-render-lifecycle.ts";


const CHARACTER_TYPES = [
    "human",
    "red-zombie",
    "green-zombie",
    "purple-zombie"
];


function createPlayer(
    bodyId = 42,
    characterType = "human"
) {
    return createCharacterPlayerState(
        bodyId,
        0,
        characterType
    );
}


function createBody(
    id,
    x = 20,
    y = 30
) {
    return {
        id,
        x,
        y,
        a: 0
    };
}


test("living human and zombie characters remain visible", () => {
    for (const characterType of CHARACTER_TYPES) {
        const players = {
            "player-a": createPlayer(
                42,
                characterType
            )
        };

        const bodies = [
            createBody(42)
        ];

        const visible =
            createVisiblePlayerBodyIds(
                players,
                bodies
            );

        assert.deepEqual(
            visible,
            [42]
        );
    }
});


test("dead human and zombie characters are excluded from rendering", () => {
    for (const characterType of CHARACTER_TYPES) {
        const player =
            createPlayer(
                42,
                characterType
            );

        transitionPlayerToDead(player);

        const players = {
            "player-a": player
        };

        const bodies = [
            createBody(42)
        ];

        assert.deepEqual(
            createVisiblePlayerBodyIds(
                players,
                bodies
            ),

            []
        );
    }
});


test("living players remain visible alongside dead players", () => {
    const first =
        createPlayer(42);

    const second =
        createPlayer(
            43,
            "green-zombie"
        );

    transitionPlayerToDead(second);

    const players = {
        "player-a": first,
        "player-b": second
    };

    const bodies = [
        createBody(42),
        createBody(43)
    ];

    assert.deepEqual(
        createVisiblePlayerBodyIds(
            players,
            bodies
        ),

        [42]
    );
});


test("players without render transforms are excluded", () => {
    const players = {
        "player-a": createPlayer(42)
    };

    const bodies = [
        createBody(43)
    ];

    assert.deepEqual(
        createVisiblePlayerBodyIds(
            players,
            bodies
        ),

        []
    );
});


test("empty player collections produce no visible player bodies", () => {
    assert.deepEqual(
        createVisiblePlayerBodyIds(
            {},
            []
        ),

        []
    );
});


test("visible player body identifiers use deterministic player order", () => {
    const players = {
        "player-c": createPlayer(44),

        "player-a": createPlayer(42),

        "player-b": createPlayer(43)
    };

    const bodies = [
        createBody(43),

        createBody(44),

        createBody(42)
    ];

    assert.deepEqual(
        createVisiblePlayerBodyIds(
            players,
            bodies
        ),

        [42, 43, 44]
    );
});


test("render visibility does not modify player state or body transforms", () => {
    const player =
        createPlayer();

    const players = {
        "player-a": player
    };

    const bodies = [
        createBody(42, 100, 200)
    ];

    transitionPlayerToDead(player);

    const originalPlayers =
        structuredClone(players);

    const originalBodies =
        structuredClone(bodies);

    createVisiblePlayerBodyIds(
        players,
        bodies
    );

    assert.deepEqual(
        players,
        originalPlayers
    );

    assert.deepEqual(
        bodies,
        originalBodies
    );

    assert.equal(
        bodies[0].id,
        42
    );
});


test("restoring a living snapshot restores rendering visibility", () => {
    const player =
        createPlayer();

    const players = {
        "player-a": player
    };

    const bodies = [
        createBody(42)
    ];

    const original =
        structuredClone(players);

    transitionPlayerToDead(player);

    assert.deepEqual(
        createVisiblePlayerBodyIds(
            players,
            bodies
        ),

        []
    );

    assert.deepEqual(
        createVisiblePlayerBodyIds(
            original,
            bodies
        ),

        [42]
    );
});


test("a living character remains visible after changing faction and character type", () => {
    const player =
        createPlayer();

    const players = {
        "player-a": player
    };

    const bodies = [
        createBody(42)
    ];

    assert.deepEqual(
        createVisiblePlayerBodyIds(
            players,
            bodies
        ),

        [42]
    );

    // Represent the resulting state of a
    // successful living infection transition.
    player.faction = "zombie";

    player.characterType =
        "green-zombie";

    assert.equal(
        player.alive,
        true
    );

    assert.deepEqual(
        createVisiblePlayerBodyIds(
            players,
            bodies
        ),

        [42]
    );
});