
import test from "node:test";
import assert from "node:assert/strict";

import {
    PURPLE_ZOMBIE_INFECTION_CHANCE,
    getInfectionRoll,
    selectInfectedCharacterType,
    applyInfectionContacts
} from "../../src/combat/player-infection.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    getCharacterMovementSpeed
} from "../../src/players/player-movement.ts";

import {
    collectPlayerContacts,
    collectInfectionContacts
} from "../../src/players/player-contact.ts";

import {
    getGameplayRules
} from "../../src/game/gameplay-rules.ts";

import {
    createTestPhysicsWorld
} from "../../scripts/lib/test-physics-world.mjs";

const MAP_ID = "fortress-v1";

const TICK = 100;

const SCALE = 30;

function createPlayers(
    definitions = {
        human: "human",
        zombie: "red-zombie"
    }
) {
    return Object.fromEntries(
        Object.entries(definitions).map(
            ([id, type], index) => [
                id,

                createCharacterPlayerState(
                    index + 1,
                    index,
                    type
                )
            ]
        )
    );
}

function resolve(
    players,
    contacts = [
        {
            zombieId: "zombie",
            humanId: "human"
        }
    ],

    allowInfection = true,

    purpleChance =
        PURPLE_ZOMBIE_INFECTION_CHANCE,

    tick = TICK
) {
    return applyInfectionContacts(
        players,
        contacts,
        MAP_ID,
        tick,
        allowInfection,
        purpleChance
    );
}

/**
 * Create an actual physics environment
 * for infection integration tests.
 */
function createInfectionWorld(
    humanX = 160
) {
    const { world, geometry } =
        createTestPhysicsWorld();

    const players = {};

    function addPlayer(id, type, x) {
        const body = world.createBody({
            type: "dynamic",

            position: geometry.Vec2(
                x / SCALE,
                100 / SCALE
            ),

            fixedRotation: true,

            linearDamping: 0
        });

        body.createFixture(
            geometry.Circle(20 / SCALE),

            {
                density: 2,
                friction: 0.2,
                restitution: 0
            }
        );

        players[id] =
            createCharacterPlayerState(
                world.idOf(body),
                Object.keys(players).length,
                type
            );

        return body;
    }

    const zombieBody =
        addPlayer(
            "zombie",
            "red-zombie",
            100
        );

    const humanBody =
        addPlayer(
            "human",
            "human",
            humanX
        );

    return {
        world,
        geometry,
        players,
        zombieBody,
        humanBody
    };
}

// 1
test("uses a five percent purple zombie infection probability", () => {
    assert.equal(
        PURPLE_ZOMBIE_INFECTION_CHANCE,
        0.05
    );

    assert.equal(
        selectInfectedCharacterType(0),
        "purple-zombie"
    );

    assert.equal(
        selectInfectedCharacterType(0.049999),
        "purple-zombie"
    );

    assert.equal(
        selectInfectedCharacterType(0.05),
        "green-zombie"
    );

    assert.equal(
        selectInfectedCharacterType(0.999999),
        "green-zombie"
    );
});

// 2
test("rejects invalid infection rolls and probabilities", () => {
    for (const roll of [
        -1,
        1,
        NaN,
        Infinity
    ]) {
        assert.throws(
            () => selectInfectedCharacterType(roll),

            /Invalid infection roll/
        );
    }

    for (const chance of [
        -0.1,
        1.1,
        NaN,
        Infinity
    ]) {
        assert.throws(
            () => selectInfectedCharacterType(
                0.5,
                chance
            ),

            /Invalid purple zombie probability/
        );
    }
});

// 3
test("generates repeatable infection rolls during replay", () => {
    const first = getInfectionRoll(
        MAP_ID,
        TICK,
        "human"
    );

    for (let i = 0; i < 100; i++) {
        assert.equal(
            getInfectionRoll(
                MAP_ID,
                TICK,
                "human"
            ),
            first
        );
    }

    assert.ok(first >= 0);
    assert.ok(first < 1);

    assert.throws(
        () => getInfectionRoll(
            MAP_ID,
            -1,
            "human"
        ),

        /Invalid infection simulation tick/
    );
});

// 4
test("produces rare purple zombie outcomes over many simulated infections", () => {
    const samples = 10000;

    let purpleCount = 0;

    for (let i = 0; i < samples; i++) {
        const roll = getInfectionRoll(
            MAP_ID,
            i,
            `human-${i}`
        );

        const type =
            selectInfectedCharacterType(
                roll
            );

        if (type === "purple-zombie") {
            purpleCount++;
        }
    }

    const rate = purpleCount / samples;

    assert.ok(
        rate >= 0.04 &&
        rate <= 0.06,

        `Unexpected purple infection rate: ${rate}`
    );
});

// 5
test("allows every zombie variant to instantly infect humans regardless of health", () => {
    for (const type of [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ]) {
        const players = createPlayers({
            human: "human",

            zombie: type
        });

        for (const health of [
            0,
            100,
            1000
        ]) {
            const fresh =
                structuredClone(players);

            fresh.human.health = health;

            const results = resolve(
                fresh,
                undefined,
                true,
                0
            );

            assert.equal(results.length, 1);

            assert.equal(
                fresh.human.faction,
                "zombie"
            );

            assert.equal(
                fresh.human.characterType,
                "green-zombie"
            );

            assert.equal(
                fresh.human.alive,
                true
            );

            assert.equal(
                fresh.zombie.characterType,
                type
            );
        }
    }
});

// 6
test("supports purple zombie transformation and its increased movement speed", () => {
    const players = createPlayers();

    const results = resolve(
        players,
        undefined,
        true,
        1
    );

    assert.equal(results.length, 1);

    assert.equal(
        players.human.characterType,
        "purple-zombie"
    );

    assert.equal(
        players.human.faction,
        "zombie"
    );

    assert.equal(
        getCharacterMovementSpeed(
            players.human.characterType
        ),
        230
    );

    assert.equal(
        results[0].characterType,
        "purple-zombie"
    );
});

// 7
test("prevents infection when ordinary Fortress rules prohibit it", () => {
    const players = createPlayers();

    const before =
        structuredClone(players);

    const rules =
        getGameplayRules(
            MAP_ID,
            false
        );

    const results = resolve(
        players,
        undefined,
        rules.allowInfection
    );

    assert.deepEqual(results, []);

    assert.deepEqual(
        players,
        before
    );
});

// 8
test("rejects invalid missing inactive and same-faction infection participants", () => {
    const players = createPlayers({
        human: "human",
        zombie: "red-zombie",
        inactive: "green-zombie",
        otherHuman: "human",
        otherZombie: "purple-zombie"
    });

    players.inactive.alive = false;

    const before =
        structuredClone(players);

    const contacts = [
        {
            zombieId: "missing",
            humanId: "human"
        },
        {
            zombieId: "zombie",
            humanId: "missing"
        },
        {
            zombieId: "human",
            humanId: "otherHuman"
        },
        {
            zombieId: "zombie",
            humanId: "otherZombie"
        },
        {
            zombieId: "inactive",
            humanId: "human"
        },
        {
            zombieId: "zombie",
            humanId: "inactive"
        },
        {
            zombieId: "zombie",
            humanId: "zombie"
        }
    ];

    assert.deepEqual(
        resolve(players, contacts),
        []
    );

    assert.deepEqual(players, before);
});

// 9
test("infects each human only once when multiple zombies make contact", () => {
    const players = createPlayers({
        human: "human",
        zombieB: "red-zombie",
        zombieA: "green-zombie"
    });

    const contacts = [
        {
            zombieId: "zombieB",
            humanId: "human"
        },
        {
            zombieId: "zombieA",
            humanId: "human"
        },
        {
            zombieId: "zombieA",
            humanId: "human"
        }
    ];

    const results = resolve(
        players,
        contacts
    );

    assert.equal(results.length, 1);

    assert.equal(
        results[0].zombieId,
        "zombieA"
    );

    assert.equal(
        players.human.faction,
        "zombie"
    );

    const transformed =
        structuredClone(players);

    assert.deepEqual(
        resolve(players, contacts),
        []
    );

    assert.deepEqual(
        players,
        transformed
    );
});

// 10
test("prevents same-tick chain infection but allows infection on the next tick", () => {
    const players = createPlayers({
        zombie: "red-zombie",
        humanA: "human",
        humanB: "human"
    });

    const contacts = [
        {
            zombieId: "zombie",
            humanId: "humanA"
        },
        {
            zombieId: "humanA",
            humanId: "humanB"
        }
    ];

    const first = resolve(
        players,
        contacts,
        true,
        0
    );

    assert.equal(first.length, 1);

    assert.equal(
        players.humanA.faction,
        "zombie"
    );

    assert.equal(
        players.humanB.faction,
        "human"
    );

    const second = resolve(
        players,
        [
            {
                zombieId: "humanA",
                humanId: "humanB"
            }
        ],
        true,
        0,
        TICK + 1
    );

    assert.equal(second.length, 1);

    assert.equal(
        players.humanB.faction,
        "zombie"
    );
});

// 11
test("preserves player body identity movement aiming and input state during infection", () => {
    const players = createPlayers();

    const human = players.human;

    human.move = [1, 0];

    human.aim = 16384;

    human.fireHeld = true;

    human.firePress = 7;

    human.secondaryPress = 3;

    const before =
        structuredClone(human);

    resolve(
        players,
        undefined,
        true,
        0
    );

    assert.strictEqual(
        players.human,
        human
    );

    assert.deepEqual(
        human,

        {
            ...before,

            faction: "zombie",

            characterType:
                "green-zombie",

            health: 150,

            stamina: 0
        }
    );
});

// 12
test("produces identical infection results regardless of contact and player ordering", () => {
    const first = createPlayers({
        z: "red-zombie",
        a: "human",
        b: "human"
    });

    const second =
        Object.fromEntries(
            Object.entries(
                structuredClone(first)
            ).reverse()
        );

    const contacts = [
        {
            zombieId: "z",
            humanId: "b"
        },
        {
            zombieId: "z",
            humanId: "a"
        }
    ];

    const firstResults =
        resolve(
            first,
            contacts
        );

    const secondResults =
        resolve(
            second,
            [...contacts].reverse()
        );

    assert.deepEqual(
        firstResults,
        secondResults
    );

    assert.deepEqual(
        first,
        second
    );

    assert.deepEqual(
        firstResults.map(
            result => result.humanId
        ),

        ["a", "b"]
    );
});

// 13
test("transforms a human after actual physical zombie contact", () => {
    const context =
        createInfectionWorld();

    const originalHumanBody =
        context.humanBody;

    const originalBodyId =
        context.players.human.body;

    let results = [];

    for (let tick = 0; tick < 20; tick++) {
        context.zombieBody.setLinearVelocity(
            context.geometry.Vec2(
                190 / SCALE,
                0
            )
        );

        context.world.step(
            1 / 20,
            8,
            3
        );

        const contacts =
            collectPlayerContacts(
                context.players,
                context.world
            );

        const infectionContacts =
            collectInfectionContacts(
                context.players,
                contacts,
                true
            );

        results = resolve(
            context.players,
            infectionContacts,
            true,
            0,
            tick
        );

        if (results.length > 0) {
            break;
        }
    }

    assert.equal(results.length, 1);

    assert.equal(
        context.players.human.characterType,
        "green-zombie"
    );

    assert.equal(
        context.players.human.body,
        originalBodyId
    );

    assert.strictEqual(
        context.world.bodyOf(originalBodyId),

        originalHumanBody
    );
});

// 14
test("does not infect humans that remain physically separated from zombies", () => {
    const context =
        createInfectionWorld(300);

    for (let tick = 0; tick < 20; tick++) {
        context.world.step(
            1 / 20,
            8,
            3
        );

        const contacts =
            collectPlayerContacts(
                context.players,
                context.world
            );

        const infectionContacts =
            collectInfectionContacts(
                context.players,
                contacts,
                true
            );

        assert.deepEqual(
            resolve(
                context.players,
                infectionContacts,
                true,
                0.05,
                tick
            ),
            []
        );
    }

    assert.equal(
        context.players.human.faction,
        "human"
    );
});
