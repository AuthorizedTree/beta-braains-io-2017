
import test from "node:test";
import assert from "node:assert/strict";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    collectPlayerContacts,
    collectInfectionContacts
} from "../../src/players/player-contact.ts";

const SCALE = 30;

const PLAYER_RADIUS = 20;

function createContactWorld() {
    const { world, geometry } =
        createTestPhysicsWorld();

    const players = {};

    function addPlayer(
        id,
        characterType,
        x,
        y
    ) {
        const body = world.createBody({
            type: "dynamic",

            position: geometry.Vec2(
                x / SCALE,
                y / SCALE
            ),

            fixedRotation: true,

            linearDamping: 0
        });

        body.createFixture(
            geometry.Circle(
                PLAYER_RADIUS / SCALE
            ),

            {
                density: 2,

                friction: 0.2,

                restitution: 0
            }
        );

        const bodyId =
            world.idOf(body);

        players[id] =
            createCharacterPlayerState(
                bodyId,
                Object.keys(players).length,
                characterType
            );

        return body;
    }

    function advance(ticks = 1) {
        for (
            let tick = 0;
            tick < ticks;
            tick++
        ) {
            world.step(
                1 / 20,
                8,
                3
            );
        }
    }

    function contacts() {
        return collectPlayerContacts(
            players,
            world
        );
    }

    function infectionContacts(
        allowInfection = true
    ) {
        return collectInfectionContacts(
            players,
            contacts(),
            allowInfection
        );
    }

    return {
        world,

        geometry,

        players,

        addPlayer,

        advance,

        contacts,

        infectionContacts
    };
}

// 1
test("returns no contacts for an empty player collection", () => {
    assert.deepEqual(
        collectPlayerContacts(
            {},
            {
                bodyOf() {
                    throw new Error(
                        "Unexpected body lookup"
                    );
                }
            }
        ),
        []
    );
});

// 2
test("does not detect contact between separated characters", () => {
    const context =
        createContactWorld();

    context.addPlayer(
        "human",
        "human",
        100,
        100
    );

    context.addPlayer(
        "zombie",
        "red-zombie",
        200,
        100
    );

    context.advance();

    assert.deepEqual(
        context.contacts(),
        []
    );

    assert.deepEqual(
        context.infectionContacts(),
        []
    );
});

// 3
test("detects actual human and zombie physics contact", () => {
    const context =
        createContactWorld();

    context.addPlayer(
        "human",
        "human",
        100,
        100
    );

    context.addPlayer(
        "zombie",
        "red-zombie",
        138,
        100
    );

    context.advance();

    assert.deepEqual(
        context.contacts(),
        [
            {
                firstId: "human",

                secondId: "zombie"
            }
        ]
    );

    assert.deepEqual(
        context.infectionContacts(),
        [
            {
                zombieId: "zombie",

                humanId: "human"
            }
        ]
    );
});

// 4
test("recognizes every zombie variant as an infection source", () => {
    for (const type of [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ]) {
        const context =
            createContactWorld();

        context.addPlayer(
            "z",
            type,
            100,
            100
        );

        context.addPlayer(
            "h",
            "human",
            138,
            100
        );

        context.advance();

        assert.deepEqual(
            context.infectionContacts(),
            [
                {
                    zombieId: "z",
                    humanId: "h"
                }
            ]
        );
    }
});

// 5
test("does not identify same-faction contacts as infections", () => {
    const combinations = [
        ["human", "human"],

        ["red-zombie", "green-zombie"],

        ["green-zombie", "purple-zombie"]
    ];

    for (
        const [first, second]
        of combinations
    ) {
        const context =
            createContactWorld();

        context.addPlayer(
            "a",
            first,
            100,
            100
        );

        context.addPlayer(
            "b",
            second,
            138,
            100
        );

        context.advance();

        assert.equal(
            context.contacts().length,
            1
        );

        assert.deepEqual(
            context.infectionContacts(),
            []
        );
    }
});

// 6
test("prevents infection candidates when gameplay rules prohibit infection", () => {
    const context =
        createContactWorld();

    context.addPlayer(
        "human",
        "human",
        100,
        100
    );

    context.addPlayer(
        "zombie",
        "purple-zombie",
        138,
        100
    );

    context.advance();

    assert.equal(
        context.contacts().length,
        1
    );

    assert.deepEqual(
        context.infectionContacts(false),
        []
    );
});

// 7
test("excludes contacts involving inactive players", () => {
    const context =
        createContactWorld();

    context.addPlayer(
        "human",
        "human",
        100,
        100
    );

    context.addPlayer(
        "zombie",
        "red-zombie",
        138,
        100
    );

    context.players.zombie.alive = false;

    context.advance();

    assert.deepEqual(
        context.contacts(),
        []
    );

    assert.deepEqual(
        context.infectionContacts(),
        []
    );
});

// 8
test("excludes environmental and static physical bodies", () => {
    const context =
        createContactWorld();

    context.addPlayer(
        "zombie",
        "red-zombie",
        100,
        100
    );

    const debris =
        context.world.createBody({
            type: "dynamic",

            position:
                context.geometry.Vec2(
                    135 / SCALE,
                    100 / SCALE
                )
        });

    debris.createFixture(
        context.geometry.Box(
            20 / SCALE,
            20 / SCALE
        ),
        {
            density: 1
        }
    );

    const wall =
        context.world.createBody({
            type: "static",

            position:
                context.geometry.Vec2(
                    100 / SCALE,
                    65 / SCALE
                )
        });

    wall.createFixture(
        context.geometry.Box(
            40 / SCALE,
            20 / SCALE
        )
    );

    context.advance();

    assert.deepEqual(
        context.contacts(),
        []
    );

    assert.deepEqual(
        context.infectionContacts(),
        []
    );
});

// 9
test("deduplicates and consistently sorts multiple player contacts", () => {
    const context =
        createContactWorld();

    context.addPlayer(
        "z",
        "red-zombie",
        100,
        100
    );

    context.addPlayer(
        "b",
        "human",
        138,
        100
    );

    context.addPlayer(
        "a",
        "human",
        62,
        100
    );

    context.advance();

    const contacts =
        context.contacts();

    assert.deepEqual(
        contacts,
        [
            {
                firstId: "a",
                secondId: "z"
            },
            {
                firstId: "b",
                secondId: "z"
            }
        ]
    );

    assert.deepEqual(
        context.contacts(),
        contacts
    );
});

// 10
test("detects new contact through actual player movement", () => {
    const context =
        createContactWorld();

    const zombie =
        context.addPlayer(
            "z",
            "purple-zombie",
            100,
            100
        );

    context.addPlayer(
        "h",
        "human",
        160,
        100
    );

    context.advance();

    assert.equal(
        context.contacts().length,
        0
    );

    let detected = false;

    for (let tick = 0; tick < 10; tick++) {
        zombie.setLinearVelocity(
            context.geometry.Vec2(
                230 / SCALE,
                0
            )
        );

        context.advance();

        if (
            context.infectionContacts()
                .length > 0
        ) {
            detected = true;

            break;
        }
    }

    assert.equal(detected, true);
});

// 11
test("does not modify faction or character state while detecting infection candidates", () => {
    const context =
        createContactWorld();

    context.addPlayer(
        "human",
        "human",
        100,
        100
    );

    context.addPlayer(
        "zombie",
        "red-zombie",
        138,
        100
    );

    context.advance();

    const before =
        structuredClone(
            context.players
        );

    assert.equal(
        context.infectionContacts().length,
        1
    );

    assert.deepEqual(
        context.players,
        before
    );

    assert.equal(
        context.players.human.characterType,
        "human"
    );

    assert.equal(
        context.players.human.faction,
        "human"
    );
});

// 12
test("ignores sensor-only contacts between player bodies", () => {
    const context =
        createContactWorld();

    const human =
        context.addPlayer(
            "h",
            "human",
            100,
            100
        );

    const zombie =
        context.addPlayer(
            "z",
            "red-zombie",
            160,
            100
        );

    human.getFixtureList()
        .setSensor(true);

    zombie.getFixtureList()
        .setSensor(true);

    zombie.setPosition(
        context.geometry.Vec2(
            138 / SCALE,
            100 / SCALE
        )
    );

    context.advance();

    assert.deepEqual(
        context.contacts(),
        []
    );

    assert.deepEqual(
        context.infectionContacts(),
        []
    );
});
