import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createTestPhysicsWorld,
} from "../../scripts/lib/test-physics-world.mjs";

import {
    COLLISION_BITS,

    getPlayerCollisionFilter,

    synchronizePlayerCollisionFilter,
} from "../../src/physics/collision-filters.ts";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    getCharacterDefinition,
} from "../../src/players/character-registry.ts";

import {
    synchronizeMeleePhysics,

    removeMeleeFixture,
} from "../../src/weapons/held-melee-physics.ts";

import {
    collectPlayerContacts,

    collectInfectionContacts,
} from "../../src/players/player-contact.ts";

import {
    applyInfectionContacts,
} from "../../src/combat/player-infection.ts";


const SCALE = 30;

const TICK_RATE = 20;

const PUSH_SPEED = 2;

const MAX_TICKS = 180;

const WEAPON_IDS = [
    "stick",
    "drumstick",
    "crowbar",
    "bat",
    "katana",
    "swordfish",
];

const ZOMBIE_TYPES = [
    "red-zombie",
    "green-zombie",
    "purple-zombie",
];

const HEIGHT_BONUSES = [
    0,
    30,
];

const EXPECTED_MELEE_MASK =
    COLLISION_BITS.PLAYER |
    COLLISION_BITS.ZOMBIE |
    COLLISION_BITS.ENVIRONMENT_OBJECT |
    COLLISION_BITS.MELEE_WEAPON;

const INFECTION_TEST_MAX_TICKS = 180;

const INFECTION_TEST_MAP_ID = "two-houses";

const INFECTION_TEST_APPROACH_SPEED = 2;

const INFECTION_TEST_POST_TRANSITION_TICKS = 60;

function getCharacterBodyFixture(character) {
    for (
        let fixture =
            character.body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        const category =
            fixture.getFilterCategoryBits();

        if (
            (category & COLLISION_BITS.PLAYER) !== 0 &&

            (category & COLLISION_BITS.MELEE_WEAPON) === 0
        ) {
            return fixture;
        }
    }

    assert.fail(
        "Character body fixture not found",
    );
}


function assertCharacterCollisionFilter(character) {
    const fixture =
        getCharacterBodyFixture(character);

    const expected =
        getPlayerCollisionFilter(
            character.player.faction,

            true,
        );

    assert.equal(
        fixture.getFilterCategoryBits(),

        expected.filterCategoryBits,
    );

    assert.equal(
        fixture.getFilterMaskBits(),

        expected.filterMaskBits,
    );

    assert.equal(
        fixture.isSensor(),

        false,
    );
}


function hasInfectionBodyContact(
    first,

    second,
) {
    return getPhysicalContacts(
        first,

        second,
    ).some(contact =>
        (
            contact.firstCategory &
                COLLISION_BITS.PLAYER
        ) !== 0 &&

        (
            contact.secondCategory &
                COLLISION_BITS.PLAYER
        ) !== 0 &&

        (
            contact.firstCategory &
                COLLISION_BITS.MELEE_WEAPON
        ) === 0 &&

        (
            contact.secondCategory &
                COLLISION_BITS.MELEE_WEAPON
        ) === 0
    );
}

function createMultiplayerInfectionScenario({
    zombieType = "red-zombie",

    pairCount = 1,

    approachFromFront = false,
} = {}) {
    const scenario =
        createScenario();

    const pairs = [];

    for (
        let index = 0;

        index < pairCount;

        index++
    ) {
        const y =
            10 + index * 20;

        const human =
            createCharacter(
                scenario,

                {
                    x: 10,

                    y,

                    aim: 0,

                    weaponId: "katana",

                    heightBonus: 30,

                    equipped: true,
                },
            );

        const zombie =
            createCharacter(
                scenario,

                {
                    x:
                        approachFromFront
                            ? 22
                            : 4,

                    y,

                    aim:
                        approachFromFront
                            ? 32768
                            : 0,

                    characterType:
                        zombieType,

                    equipped: false,
                },
            );

        human.movement = [0, 0];

        zombie.movement = [
            approachFromFront
                ? -INFECTION_TEST_APPROACH_SPEED
                : INFECTION_TEST_APPROACH_SPEED,

            0,
        ];

        pairs.push({
            human,

            zombie,

            humanId: `human-${index}`,

            zombieId: `zombie-${index}`,
        });
    }

    // An uninvolved human verifies that infection
    // does not affect unrelated melee fixtures.
    const survivor =
        createCharacter(
            scenario,

            {
                x: 10,

                y: 10 + pairCount * 20,

                weaponId: "swordfish",

                heightBonus: 15,

                equipped: true,
            },
        );

    const players = {};

    const entries = {};

    for (const pair of pairs) {
        players[pair.humanId] =
            pair.human.player;

        players[pair.zombieId] =
            pair.zombie.player;

        entries[pair.humanId] =
            pair.human;

        entries[pair.zombieId] =
            pair.zombie;
    }

    players.survivor =
        survivor.player;

    entries.survivor =
        survivor;

    // Uninvolved environmental object.
    const debris =
        scenario.world.createBody({
            type: "dynamic",

            position:
                scenario.pl.Vec2(
                    30,

                    30 + pairCount * 20,
                ),
        });

    debris.createFixture(
        scenario.pl.Box(0.4, 0.4),

        {
            density: 1,

            filterCategoryBits:
                COLLISION_BITS.ENVIRONMENT_OBJECT,

            filterMaskBits:
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.ZOMBIE |
                COLLISION_BITS.MELEE_WEAPON,
        },
    );

    return {
        scenario,

        pairs,

        players,

        entries,

        survivor,

        debris,
    };
}

function readInfectionBodyPose(body) {
    const position =
        body.getPosition();

    const velocity =
        body.getLinearVelocity();

    return {
        x: position.x,

        y: position.y,

        angle: body.getAngle(),

        velocityX: velocity.x,

        velocityY: velocity.y,

        angularVelocity:
            body.getAngularVelocity(),
    };
}


function advanceInfectionScenario(
    context,

    tick,

    allowInfection = true,
) {
    const {
        scenario,

        players,

        entries,

        survivor,

        debris,
    } = context;

    // 1. Advance all characters together.
    advanceScenario(scenario);

    // 2. Record actual player-body contacts.
    const bodyContacts =
        context.pairs.map(pair =>
            hasInfectionBodyContact(
                pair.human,

                pair.zombie,
            ),
        );

    const weaponContacts =
        context.pairs.map(pair =>
            hasWeaponBodyContact(
                pair.human,

                pair.zombie,
            ),
        );

    // 3. Preserve physics state before infection.
    const previous = {};

    for (const [id, entry] of Object.entries(entries)) {
        previous[id] = {
            pose:
                readInfectionBodyPose(entry.body),

            bodyId:
                entry.player.body,

            aim:
                entry.player.aim,

            movement:
                structuredClone(entry.player.move),

            meleeFixtures:
                getMeleeFixtures(entry).length,
        };
    }

    const survivorBefore =
        readCharacterState(survivor);

    const debrisBefore =
        readInfectionBodyPose(debris);

    // 4. Use production infection detection.
    const playerContacts =
        collectPlayerContacts(
            players,

            scenario.world,
        );

    const infectionContacts =
        collectInfectionContacts(
            players,

            playerContacts,

            allowInfection,
        );

    const results =
        applyInfectionContacts(
            players,

            infectionContacts,

            INFECTION_TEST_MAP_ID,

            tick,

            allowInfection,
        );

    // 5. Apply the physical cleanup sequence
    // used by the authoritative simulation.
    for (const result of results) {
        const entry =
            entries[result.humanId];

        assert.ok(entry);

        entry.player =
            players[result.humanId];

        const before =
            previous[result.humanId];

        assert.equal(
            entry.player.faction,

            "zombie",
        );

        assert.equal(
            entry.player.body,

            before.bodyId,
        );

        assert.equal(
            entry.player.aim,

            before.aim,
        );

        assert.deepEqual(
            entry.player.move,

            before.movement,
        );

        // Confirm the original physical body remains.
        assert.equal(
            scenario.world.bodyOf(entry.player.body),

            entry.body,
        );

        removeMeleeFixture(entry.body);

        synchronizePlayerCollisionFilter(
            entry.body,

            entry.player.faction,

            true,
        );

        assertNoMeleeFixture(entry);

        assertCharacterCollisionFilter(entry);

        const after =
            readInfectionBodyPose(entry.body);

        // Infection must not teleport the character.
        assert.ok(
            Math.abs(after.x - before.pose.x) < 1e-8,
        );

        assert.ok(
            Math.abs(after.y - before.pose.y) < 1e-8,
        );

        assert.ok(
            Math.abs(
                after.angle - before.pose.angle
            ) < 1e-8,
        );
    }

    // 6. Ensure unrelated physics did not change
    // during the infection cleanup itself.
    assert.deepEqual(
        readCharacterState(survivor),

        survivorBefore,
    );

    assert.deepEqual(
        readInfectionBodyPose(debris),

        debrisBefore,
    );

    return {
        tick,

        bodyContacts,

        weaponContacts,

        results:
            structuredClone(results),

        characters:
            Object.entries(entries).map(
                ([id, entry]) => ({
                    id,

                    faction:
                        entry.player.faction,

                    characterType:
                        entry.player.characterType,

                    physics:
                        readCharacterState(entry),
                }),
            ),
    };
}

function runMultiplayerInfectionScenario(
    options = {},
) {
    const context =
        createMultiplayerInfectionScenario(
            options,
        );

    const trace = [];

    const infections = [];

    let firstInfectionTick = null;

    let maximumSimultaneousInfections = 0;

    for (const pair of context.pairs) {
        assertMeleeFixture(pair.human);

        assertNoMeleeFixture(pair.zombie);

        assertCharacterCollisionFilter(
            pair.human,
        );
    }

    for (
        let tick = 0;

        tick < INFECTION_TEST_MAX_TICKS;

        tick++
    ) {
        const frame =
            advanceInfectionScenario(
                context,

                tick,

                options.allowInfection ?? true,
            );

        trace.push(frame);

        if (frame.results.length > 0) {
            if (firstInfectionTick === null) {
                firstInfectionTick = tick;
            }

            infections.push(
                ...frame.results,
            );

            maximumSimultaneousInfections =
                Math.max(
                    maximumSimultaneousInfections,

                    frame.results.length,
                );
        }

        for (const pair of context.pairs) {
            if (
                pair.human.player.faction ===
                    "zombie"
            ) {
                assertNoMeleeFixture(
                    pair.human,
                );

                assertCharacterCollisionFilter(
                    pair.human,
                );
            }
        }

        assertMeleeFixture(
            context.survivor,
        );
    }

    return {
        context,

        trace,

        infections,

        firstInfectionTick,

        maximumSimultaneousInfections,
    };
}

function createCharacter(
    scenario,
    {
        characterType = "human",
        x = 10,
        y = 10,
        aim = 0,
        equipped = true,
        weaponId = "katana",
        heightBonus = 0,
    } = {},
) {
    const { world, pl } = scenario;

    const body = world.createBody({
        type: "dynamic",

        position: pl.Vec2(x, y),

        angle: aim * Math.PI * 2 / 65536,

        fixedRotation: true,

        linearDamping: 0,

        bullet: false,
    });

    const player =
        createCharacterPlayerState(
            world.idOf(body),
            scenario.characters.length,
            characterType,
        );

    player.aim = aim;

    const definition =
        getCharacterDefinition(
            player.faction,
        );

    body.createFixture(
        pl.Circle(
            definition.collisionRadius /
                SCALE,
        ),
        {
            density: definition.density,

            friction: 0.2,

            restitution: 0,

            ...getPlayerCollisionFilter(
                player.faction,
                true,
            ),
        },
    );

    const character = {
        body,
        player,
        equipped,
        weaponId,
        heightBonus,
        movement: [0, 0],
    };

    scenario.characters.push(character);

    synchronizeCharacter(
        scenario,
        character,
    );

    return character;
}


function synchronizeCharacter(
    scenario,
    character,
) {
    synchronizeMeleePhysics(
        character.body,
        scenario.pl,
        character.player,
        character.equipped,
        character.weaponId,
        character.heightBonus,
        SCALE,
        TICK_RATE,
    );
}


function createScenario() {
    const {
        world,
        geometry: pl,
    } = createTestPhysicsWorld();

    return {
        world,
        pl,
        characters: [],
    };
}

function getMeleeFixtures(character) {
    const fixtures = [];

    for (
        let fixture =
            character.body.getFixtureList();

        fixture;

        fixture = fixture.getNext()
    ) {
        if (
            fixture.getFilterCategoryBits() &
                COLLISION_BITS.MELEE_WEAPON
        ) {
            fixtures.push(fixture);
        }
    }

    return fixtures;
}


function assertMeleeFixture(character) {
    const fixtures =
        getMeleeFixtures(character);

    assert.equal(
        fixtures.length,
        1,
        "Expected exactly one melee fixture",
    );

    const fixture = fixtures[0];

    assert.equal(
        fixture.getFilterCategoryBits(),
        COLLISION_BITS.MELEE_WEAPON,
    );

    assert.equal(
        fixture.getFilterMaskBits(),
        EXPECTED_MELEE_MASK,
    );

    assert.equal(
        fixture.isSensor(),
        false,
    );

    assert.equal(
        fixture.getFilterMaskBits() &
            COLLISION_BITS.WALL,
        0,
        "Melee fixtures must not collide with walls",
    );
}


function assertNoMeleeFixture(character) {
    assert.equal(
        getMeleeFixtures(character).length,
        0,
        `${character.player.characterType} has an unauthorized melee fixture`,
    );
}

function readWeaponGeometry(character) {
    const fixtures =
        getMeleeFixtures(character);

    assert.equal(
        fixtures.length,
        1,
    );

    const shape =
        fixtures[0].getShape();

    assert.equal(
        shape.getType(),
        "polygon",
    );

    let vertices;

    if (Array.isArray(shape.m_vertices)) {
        vertices =
            shape.m_vertices.slice(
                0,
                shape.m_count ??
                    shape.m_vertices.length,
            );
    } else if (
        typeof shape.getVertexCount === "function" &&
        typeof shape.getVertex === "function"
    ) {
        vertices = Array.from(
            {
                length: shape.getVertexCount(),
            },
            (_, index) =>
                shape.getVertex(index),
        );
    } else {
        assert.fail(
            "Unable to inspect melee polygon vertices",
        );
    }

    assert.equal(
        vertices.length,
        4,
        "Expected rectangular melee geometry",
    );

    const minX =
        Math.min(...vertices.map(v => v.x));

    const maxX =
        Math.max(...vertices.map(v => v.x));

    const minY =
        Math.min(...vertices.map(v => v.y));

    const maxY =
        Math.max(...vertices.map(v => v.y));

    const geometry = {
        length:
            (maxX - minX) * SCALE,

        thickness:
            (maxY - minY) * SCALE,

        forwardReach:
            maxX * SCALE,

        minX,
        maxX,
        minY,
        maxY,
    };

    for (const value of Object.values(geometry)) {
        assert.ok(Number.isFinite(value));
    }

    assert.ok(geometry.length > 0);
    assert.ok(geometry.thickness > 0);

    return geometry;
}


function assertGeometryClose(
    actual,
    expected,
    tolerance = 1e-6,
) {
    for (const property of Object.keys(expected)) {
        assert.ok(
            Math.abs(
                actual[property] -
                expected[property]
            ) <= tolerance,

            `Geometry mismatch for ${property}: ` +
            `expected ${expected[property]}, ` +
            `received ${actual[property]}`,
        );
    }
}

test("multiplayer humans preserve all six melee collision permissions", () => {
    const scenario = createScenario();

    for (const weaponId of WEAPON_IDS) {
        for (const heightBonus of HEIGHT_BONUSES) {
            const character =
                createCharacter(
                    scenario,
                    {
                        x: 10,
                        y:
                            10 +
                            scenario.characters.length * 20,

                        weaponId,
                        heightBonus,
                        equipped: true,
                    },
                );

            assertMeleeFixture(character);
        }
    }

    assert.equal(
        scenario.characters.length,
        12,
    );
});

test("multiplayer zombies cannot acquire active melee fixtures", () => {
    const scenario = createScenario();

    for (const characterType of ZOMBIE_TYPES) {
        for (const weaponId of WEAPON_IDS) {
            const zombie =
                createCharacter(
                    scenario,
                    {
                        characterType,

                        x: 10,

                        y:
                            10 +
                            scenario.characters.length * 20,

                        weaponId,

                        heightBonus: 30,

                        equipped: true,
                    },
                );

            assertNoMeleeFixture(zombie);
        }
    }

    assert.equal(
        scenario.characters.length,
        18,
    );
});

test("multiplayer unequipped humans have no active melee fixture", () => {
    const scenario = createScenario();

    for (const weaponId of WEAPON_IDS) {
        const character =
            createCharacter(
                scenario,
                {
                    x: 10,

                    y:
                        10 +
                        scenario.characters.length * 20,

                    weaponId,

                    equipped: false,
                },
            );

        assertNoMeleeFixture(character);
    }
});

test("multiplayer dead humans cannot retain melee fixtures", () => {
    const scenario = createScenario();

    const character =
        createCharacter(scenario);

    assertMeleeFixture(character);

    character.player.alive = false;

    synchronizeCharacter(
        scenario,
        character,
    );

    assertNoMeleeFixture(character);
});

test("multiplayer melee height bonuses preserve collision permissions", () => {
    const scenario = createScenario();

    for (const weaponId of WEAPON_IDS) {
        const character =
            createCharacter(
                scenario,
                {
                    x: 10,

                    y:
                        10 +
                        scenario.characters.length * 20,

                    weaponId,

                    heightBonus: 0,
                },
            );

        for (let bonus = 0; bonus <= 30; bonus += 5) {
            character.heightBonus = bonus;

            synchronizeCharacter(
                scenario,
                character,
            );

            assertMeleeFixture(character);
        }
    }
});

function getPhysicalContacts(
    first,
    second,
) {
    const contacts = [];

    for (
        let edge =
            first.body.getContactList();

        edge;

        edge = edge.next
    ) {
        const contact = edge.contact;

        if (!contact.isTouching()) {
            continue;
        }

        const fixtureA =
            contact.getFixtureA();

        const fixtureB =
            contact.getFixtureB();

        if (
            fixtureA.isSensor() ||
            fixtureB.isSensor()
        ) {
            continue;
        }

        const forward =
            fixtureA.getBody() === first.body &&
            fixtureB.getBody() === second.body;

        const reverse =
            fixtureB.getBody() === first.body &&
            fixtureA.getBody() === second.body;

        if (!forward && !reverse) {
            continue;
        }

        contacts.push({
            firstCategory:
                forward
                    ? fixtureA.getFilterCategoryBits()
                    : fixtureB.getFilterCategoryBits(),

            secondCategory:
                forward
                    ? fixtureB.getFilterCategoryBits()
                    : fixtureA.getFilterCategoryBits(),
        });
    }

    return contacts;
}


function hasWeaponBodyContact(
    first,
    second,
) {
    return getPhysicalContacts(
        first,
        second,
    ).some(contact =>
        (
            contact.firstCategory &
                COLLISION_BITS.MELEE_WEAPON
        ) !== 0 &&

        (
            contact.secondCategory &
                COLLISION_BITS.MELEE_WEAPON
        ) === 0 &&

        (
            contact.secondCategory &
                (
                    COLLISION_BITS.PLAYER |
                    COLLISION_BITS.ZOMBIE
                )
        ) !== 0
    );
}


function hasWeaponWeaponContact(
    first,
    second,
) {
    return getPhysicalContacts(
        first,
        second,
    ).some(contact =>
        contact.firstCategory ===
            COLLISION_BITS.MELEE_WEAPON &&

        contact.secondCategory ===
            COLLISION_BITS.MELEE_WEAPON
    );
}
function advanceScenario(scenario) {
    for (const character of scenario.characters) {
        synchronizeCharacter(
            scenario,
            character,
        );

        character.body.setLinearVelocity(
            scenario.pl.Vec2(
                character.movement[0],
                character.movement[1],
            ),
        );
    }

    scenario.world.step(
        1 / TICK_RATE,
        8,
        3,
    );
}


function readCharacterState(character) {
    const position =
        character.body.getPosition();

    const velocity =
        character.body.getLinearVelocity();

    const state = {
        x: position.x,
        y: position.y,

        angle:
            character.body.getAngle(),

        velocityX: velocity.x,
        velocityY: velocity.y,

        angularVelocity:
            character.body.getAngularVelocity(),

        meleeFixtures:
            getMeleeFixtures(character).length,
    };

    for (const value of Object.values(state)) {
        assert.ok(
            Number.isFinite(value),
            "Invalid character physics state",
        );
    }

    return state;
}

function runMultiplayerCollisionScenario() {
    const scenario = createScenario();

    const definitions = [
        {
            name: "human",
            characterType: "human",
            equipped: false,
        },
        ...ZOMBIE_TYPES.map(characterType => ({
            name: characterType,
            characterType,

            // Deliberately request unauthorized
            // equipment for zombie targets.
            equipped: true,
        })),
        {
            name: "weapon",
            characterType: "human",
            equipped: true,
        },
    ];

    const pairs = definitions.map(
        (definition, index) => {
            const y = 10 + index * 20;

            const attacker =
                createCharacter(
                    scenario,
                    {
                        x: 10,
                        y,
                        aim: 0,
                        equipped: true,
                    },
                );

            const target =
                createCharacter(
                    scenario,
                    {
                        x: 22,
                        y,
                        aim: 32768,

                        characterType:
                            definition.characterType,

                        equipped:
                            definition.equipped,
                    },
                );

            attacker.movement =
                [PUSH_SPEED, 0];

            return {
                name: definition.name,
                attacker,
                target,

                initialTargetX:
                    target.body.getPosition().x,

                contactTicks: 0,
                maximumDisplacement: 0,
            };
        },
    );

    let maximumConcurrentContacts = 0;

    const trace = [];

    for (let tick = 0; tick < MAX_TICKS; tick++) {
        advanceScenario(scenario);

        let concurrentContacts = 0;

        const frame = [];

        for (const pair of pairs) {
            const contacted =
                pair.name === "weapon"
                    ? hasWeaponWeaponContact(
                        pair.attacker,
                        pair.target,
                    )
                    : hasWeaponBodyContact(
                        pair.attacker,
                        pair.target,
                    );

            if (contacted) {
                pair.contactTicks++;
                concurrentContacts++;
            }

            const attackerState =
                readCharacterState(
                    pair.attacker,
                );

            const targetState =
                readCharacterState(
                    pair.target,
                );

            pair.maximumDisplacement =
                Math.max(
                    pair.maximumDisplacement,

                    targetState.x -
                        pair.initialTargetX,
                );

            if (
                pair.target.player.faction ===
                    "zombie"
            ) {
                assertNoMeleeFixture(
                    pair.target,
                );
            }

            frame.push({
                name: pair.name,
                contacted,

                attacker: attackerState,
                target: targetState,
            });
        }

        maximumConcurrentContacts =
            Math.max(
                maximumConcurrentContacts,
                concurrentContacts,
            );

        trace.push({
            tick,
            frame,
        });
    }

    return {
        maximumConcurrentContacts,

        pairs: pairs.map(pair => ({
            name: pair.name,

            contactTicks:
                pair.contactTicks,

            maximumDisplacement:
                pair.maximumDisplacement,
        })),

        trace,
    };
}

test("multiplayer melee contacts every permitted character category", () => {
    const result =
        runMultiplayerCollisionScenario();

    assert.equal(
        result.pairs.length,
        5,
    );

    for (const pair of result.pairs) {
        assert.ok(
            pair.contactTicks > 0,

            `Missing physical melee contact: ${pair.name}`,
        );
    }
});


test("multiplayer melee physically displaces permitted targets", () => {
    const result =
        runMultiplayerCollisionScenario();

    for (const pair of result.pairs) {
        assert.ok(
            pair.contactTicks > 0,
        );

        assert.ok(
            pair.maximumDisplacement > 0.01,

            `Target did not move: ${pair.name}`,
        );
    }
});


test("multiplayer collision permissions support concurrent melee interactions", () => {
    const result =
        runMultiplayerCollisionScenario();

    assert.ok(
        result.maximumConcurrentContacts >= 2,

        "Expected multiple simultaneous melee interactions",
    );
});


test("multiplayer zombie targets never acquire unauthorized melee fixtures", () => {
    const result =
        runMultiplayerCollisionScenario();

    for (const zombieType of ZOMBIE_TYPES) {
        const pair =
            result.pairs.find(
                entry =>
                    entry.name === zombieType,
            );

        assert.ok(pair);

        assert.ok(
            pair.contactTicks > 0,
        );
    }

    for (const entry of result.trace) {
        for (const pair of entry.frame) {
            if (ZOMBIE_TYPES.includes(pair.name)) {
                assert.equal(
                    pair.target.meleeFixtures,
                    0,
                );
            }
        }
    }
});


test("multiplayer unequipping one human preserves other melee fixtures", () => {
    const scenario = createScenario();

    const first =
        createCharacter(
            scenario,
            {
                x: 10,
                y: 10,
                weaponId: "katana",
            },
        );

    const second =
        createCharacter(
            scenario,
            {
                x: 22,
                y: 10,
                weaponId: "swordfish",
            },
        );

    const third =
        createCharacter(
            scenario,
            {
                x: 34,
                y: 10,
                weaponId: "bat",
            },
        );

    first.equipped = false;

    advanceScenario(scenario);

    assertNoMeleeFixture(first);

    assertMeleeFixture(second);

    assertMeleeFixture(third);
});

test("multiplayer re-equipping restores only the intended melee fixture", () => {
    const scenario = createScenario();

    const first =
        createCharacter(
            scenario,
            {
                x: 10,
                equipped: false,
            },
        );

    const second =
        createCharacter(
            scenario,
            {
                x: 22,
                equipped: false,
            },
        );

    assertNoMeleeFixture(first);
    assertNoMeleeFixture(second);

    first.equipped = true;

    advanceScenario(scenario);

    assertMeleeFixture(first);
    assertNoMeleeFixture(second);

    for (let tick = 0; tick < 60; tick++) {
        advanceScenario(scenario);

        assertMeleeFixture(first);
        assertNoMeleeFixture(second);
    }
});

test("multiplayer player death preserves other human melee permissions", () => {
    const scenario = createScenario();

    const first =
        createCharacter(
            scenario,
            { x: 10 },
        );

    const second =
        createCharacter(
            scenario,
            { x: 22 },
        );

    const third =
        createCharacter(
            scenario,
            { x: 34 },
        );

    first.player.alive = false;

    advanceScenario(scenario);

    assertNoMeleeFixture(first);

    assertMeleeFixture(second);

    assertMeleeFixture(third);
});

test("multiplayer melee permissions produce deterministic collision traces", () => {
    const first =
        runMultiplayerCollisionScenario();

    const second =
        runMultiplayerCollisionScenario();

    for (const pair of first.pairs) {
        assert.ok(
            pair.contactTicks > 0,
        );
    }

    assert.ok(
        first.maximumConcurrentContacts >= 2,
    );

    assert.equal(
        first.trace.length,
        MAX_TICKS,
    );

    assert.deepEqual(
        first.trace,
        second.trace,
    );

    assert.deepEqual(
        first.pairs,
        second.pairs,
    );

    assert.equal(
        first.maximumConcurrentContacts,
        second.maximumConcurrentContacts,
    );
});

test("report multiplayer melee collision permission diagnostics", () => {
    const result =
        runMultiplayerCollisionScenario();

    console.table(
        result.pairs.map(pair => ({
            target: pair.name,

            contactTicks:
                pair.contactTicks,

            displacement:
                pair.maximumDisplacement
                    .toFixed(4),

            passed:
                pair.contactTicks > 0 &&
                pair.maximumDisplacement > 0.01,
        })),
    );

    console.log(
        "Maximum concurrent contacts:",
        result.maximumConcurrentContacts,
    );

    for (const pair of result.pairs) {
        assert.ok(pair.contactTicks > 0);

        assert.ok(
            pair.maximumDisplacement > 0.01,
        );
    }
});

test("multiplayer reach preserves individual melee weapon geometry", () => {
    const scenario = createScenario();

    const results = [];

    for (const weaponId of WEAPON_IDS) {
        const normal =
            createCharacter(
                scenario,
                {
                    x: 10,

                    y:
                        10 +
                        scenario.characters.length * 20,

                    weaponId,

                    heightBonus: 0,
                },
            );

        const modified =
            createCharacter(
                scenario,
                {
                    x: 10,

                    y:
                        10 +
                        scenario.characters.length * 20,

                    weaponId,

                    heightBonus: 30,
                },
            );

        const normalGeometry =
            readWeaponGeometry(normal);

        const modifiedGeometry =
            readWeaponGeometry(modified);

        assert.ok(
            modifiedGeometry.length >
                normalGeometry.length,

            `${weaponId}: height bonus did not extend length`,
        );

        assert.ok(
            modifiedGeometry.forwardReach >
                normalGeometry.forwardReach,

            `${weaponId}: height bonus did not extend reach`,
        );

        assertMeleeFixture(normal);
        assertMeleeFixture(modified);

        results.push({
            weapon: weaponId,

            baseLength:
                normalGeometry.length.toFixed(2),

            modifiedLength:
                modifiedGeometry.length.toFixed(2),

            baseReach:
                normalGeometry.forwardReach.toFixed(2),

            modifiedReach:
                modifiedGeometry.forwardReach.toFixed(2),

            extraReach:
                (
                    modifiedGeometry.forwardReach -
                    normalGeometry.forwardReach
                ).toFixed(2),
        });
    }

    assert.equal(
        scenario.characters.length,
        12,
    );

    console.table(results);
});

function measureMeleeContactDistance(
    weaponId,

    heightBonus = 0,

    targetType = "human",

    targetEquipped = false,

    targetHeightBonus = 0,
) {
    const scenario =
        createScenario();

    const attacker =
        createCharacter(
            scenario,
            {
                x: 10,
                y: 10,
                aim: 0,

                weaponId,
                heightBonus,
                equipped: true,
            },
        );

    const target =
        createCharacter(
            scenario,
            {
                x: 22,
                y: 10,
                aim: 32768,

                characterType:
                    targetType,

                equipped:
                    targetEquipped,

                heightBonus:
                    targetHeightBonus,
            },
        );

    attacker.movement =
        [1, 0];

    target.movement =
        [0, 0];

    for (let tick = 0; tick < 300; tick++) {
        advanceScenario(scenario);

        const contacted =
            targetEquipped &&
            targetType === "human"
                ? hasWeaponWeaponContact(
                    attacker,
                    target,
                )
                : hasWeaponBodyContact(
                    attacker,
                    target,
                );

        if (!contacted) {
            continue;
        }

        const attackerPosition =
            attacker.body.getPosition();

        const targetPosition =
            target.body.getPosition();

        const distance =
            Math.hypot(
                targetPosition.x -
                    attackerPosition.x,

                targetPosition.y -
                    attackerPosition.y,
            );

        const bodyContact =
            getPhysicalContacts(
                attacker,
                target,
            ).some(contact =>
                (
                    contact.firstCategory &
                    COLLISION_BITS.MELEE_WEAPON
                ) === 0 &&

                (
                    contact.secondCategory &
                    COLLISION_BITS.MELEE_WEAPON
                ) === 0
            );

        assert.ok(
            Number.isFinite(distance),
        );

        return {
            distance,

            distancePixels:
                distance * SCALE,

            contactTick: tick,

            bodyContact,

            geometry:
                readWeaponGeometry(attacker),
        };
    }

    assert.fail(
        `No melee contact: ${weaponId}, ` +
        `height=${heightBonus}, ` +
        `target=${targetType}`,
    );
}

test("multiplayer extended melee weapons contact humans from further away", () => {
    const results = [];

    for (const weaponId of WEAPON_IDS) {
        const normal =
            measureMeleeContactDistance(
                weaponId,
                0,
                "human",
            );

        const extended =
            measureMeleeContactDistance(
                weaponId,
                30,
                "human",
            );

        assert.ok(
            extended.distance >
                normal.distance,

            `${weaponId}: extended weapon ` +
            `did not increase contact distance`,
        );

        assert.equal(
            normal.bodyContact,
            false,
        );

        assert.equal(
            extended.bodyContact,
            false,
        );

        results.push({
            weapon: weaponId,

            normalDistance:
                normal.distancePixels.toFixed(2),

            extendedDistance:
                extended.distancePixels.toFixed(2),

            improvement:
                (
                    extended.distancePixels -
                    normal.distancePixels
                ).toFixed(2),

            normalContactTick:
                normal.contactTick,

            extendedContactTick:
                extended.contactTick,
        });
    }

    console.table(results);
});test("multiplayer extended melee weapons contact humans from further away", () => {
    const results = [];

    for (const weaponId of WEAPON_IDS) {
        const normal =
            measureMeleeContactDistance(
                weaponId,
                0,
                "human",
            );

        const extended =
            measureMeleeContactDistance(
                weaponId,
                30,
                "human",
            );

        assert.ok(
            extended.distance >
                normal.distance,

            `${weaponId}: extended weapon ` +
            `did not increase contact distance`,
        );

        assert.equal(
            normal.bodyContact,
            false,
        );

        assert.equal(
            extended.bodyContact,
            false,
        );

        results.push({
            weapon: weaponId,

            normalDistance:
                normal.distancePixels.toFixed(2),

            extendedDistance:
                extended.distancePixels.toFixed(2),

            improvement:
                (
                    extended.distancePixels -
                    normal.distancePixels
                ).toFixed(2),

            normalContactTick:
                normal.contactTick,

            extendedContactTick:
                extended.contactTick,
        });
    }

    console.table(results);
});

test("multiplayer extended melee weapons increase reach against every zombie variant", () => {
    for (const weaponId of WEAPON_IDS) {
        for (const zombieType of ZOMBIE_TYPES) {
            const normal =
                measureMeleeContactDistance(
                    weaponId,
                    0,
                    zombieType,
                );

            const extended =
                measureMeleeContactDistance(
                    weaponId,
                    30,
                    zombieType,
                );

            assert.ok(
                extended.distance >
                    normal.distance,

                `${weaponId} against ${zombieType}: ` +
                `extended reach was not observed`,
            );

            assert.equal(
                normal.bodyContact,
                false,
            );

            assert.equal(
                extended.bodyContact,
                false,
            );
        }
    }
});

test("multiplayer individual height bonuses increase weapon-to-weapon contact reach", () => {
    for (const weaponId of WEAPON_IDS) {
        const normal =
            measureMeleeContactDistance(
                weaponId,
                0,
                "human",
                true,
                0,
            );

        const extended =
            measureMeleeContactDistance(
                weaponId,
                30,
                "human",
                true,
                0,
            );

        const bothExtended =
            measureMeleeContactDistance(
                weaponId,
                30,
                "human",
                true,
                30,
            );

        assert.ok(
            extended.distance >
                normal.distance,

            `${weaponId}: individual bonus ` +
            `did not increase weapon contact reach`,
        );

        assert.ok(
            bothExtended.distance >
                extended.distance,

            `${weaponId}: second weapon bonus ` +
            `did not increase combined contact reach`,
        );

        assert.equal(
            normal.bodyContact,
            false,
        );

        assert.equal(
            extended.bodyContact,
            false,
        );

        assert.equal(
            bothExtended.bodyContact,
            false,
        );
    }
});

test("multiplayer changing one weapon height does not modify other weapons", () => {
    const scenario =
        createScenario();

    const first =
        createCharacter(
            scenario,
            {
                x: 10,
                y: 10,
                weaponId: "katana",
                heightBonus: 0,
            },
        );

    const second =
        createCharacter(
            scenario,
            {
                x: 10,
                y: 30,
                weaponId: "swordfish",
                heightBonus: 15,
            },
        );

    const third =
        createCharacter(
            scenario,
            {
                x: 10,
                y: 50,
                weaponId: "bat",
                heightBonus: 30,
            },
        );

    const firstOriginal =
        readWeaponGeometry(first);

    const secondOriginal =
        readWeaponGeometry(second);

    const thirdOriginal =
        readWeaponGeometry(third);

    for (let bonus = 0; bonus <= 30; bonus += 5) {
        first.heightBonus = bonus;

        advanceScenario(scenario);

        assertGeometryClose(
            readWeaponGeometry(second),
            secondOriginal,
        );

        assertGeometryClose(
            readWeaponGeometry(third),
            thirdOriginal,
        );

        assertMeleeFixture(first);
        assertMeleeFixture(second);
        assertMeleeFixture(third);
    }

    assert.ok(
        readWeaponGeometry(first).forwardReach >
            firstOriginal.forwardReach,
    );

    first.heightBonus = 0;

    advanceScenario(scenario);

    assertGeometryClose(
        readWeaponGeometry(first),
        firstOriginal,
    );

    assertGeometryClose(
        readWeaponGeometry(second),
        secondOriginal,
    );

    assertGeometryClose(
        readWeaponGeometry(third),
        thirdOriginal,
    );
});

test("multiplayer weapon rotation preserves individual collision geometry", () => {
    const scenario =
        createScenario();

    const characters =
        WEAPON_IDS.map(
            (weaponId, index) =>
                createCharacter(
                    scenario,
                    {
                        x: 10,

                        y: 10 + index * 20,

                        weaponId,

                        heightBonus:
                            index * 5,
                    },
                ),
        );

    const initialGeometry =
        characters.map(
            readWeaponGeometry,
        );

    for (let tick = 0; tick < 128; tick++) {
        for (
            let index = 0;
            index < characters.length;
            index++
        ) {
            characters[index].player.aim =
                (
                    tick * 512 +
                    index * 8192
                ) % 65536;
        }

        advanceScenario(scenario);

        for (
            let index = 0;
            index < characters.length;
            index++
        ) {
            assertGeometryClose(
                readWeaponGeometry(
                    characters[index],
                ),

                initialGeometry[index],
            );

            assertMeleeFixture(
                characters[index],
            );

            readCharacterState(
                characters[index],
            );
        }
    }
});

function normalizeMultiplayerAim(aim) {
    return (
        (aim % 65536) + 65536
    ) % 65536;
}


function runMultiplayerRotationScenario({
    rotate = true,

    targetTypes = [
        "human",
        "human",
        "red-zombie",
        "green-zombie",
        "purple-zombie",
    ],
} = {}) {
    const scenario =
        createScenario();

    const pairs =
        targetTypes.map(
            (characterType, index) => {
                const y =
                    10 + index * 20;

                const attacker =
                    createCharacter(
                        scenario,
                        {
                            x: 10,
                            y,

                            aim: 49152,

                            weaponId: "katana",

                            heightBonus: 30,
                        },
                    );

                const geometry =
                    readWeaponGeometry(
                        attacker,
                    );

                // Place the target along the
                // weapon's physical sweep path.
                const targetX =
                    10 +
                    (
                        geometry.minX +
                        geometry.maxX
                    ) / 2;

                const target =
                    createCharacter(
                        scenario,
                        {
                            x: targetX,

                            y: y + 0.65,

                            characterType,

                            equipped: false,
                        },
                    );

                const initialPosition =
                    target.body.getPosition();

                return {
                    attacker,
                    target,

                    characterType,

                    initialX:
                        initialPosition.x,

                    initialY:
                        initialPosition.y,

                    contactTicks: 0,

                    bodyContactTicks: 0,

                    maximumDisplacement: 0,

                    maximumWeaponOnlyDisplacement: 0,
                };
            },
        );

    let maximumConcurrentContacts = 0;

    const trace = [];

    for (let tick = 0; tick <= 84; tick++) {
        const sweepTick =
            Math.min(tick, 64);

        for (const pair of pairs) {
            pair.attacker.player.aim =
                normalizeMultiplayerAim(
                    49152 +
                    (
                        rotate
                            ? sweepTick * 512
                            : 0
                    ),
                );

            pair.attacker.movement =
                [0, 0];

            pair.target.movement =
                [0, 0];
        }

        advanceScenario(scenario);

        let concurrentContacts = 0;

        const frame = [];

        for (const pair of pairs) {
            const weaponContact =
                hasWeaponBodyContact(
                    pair.attacker,
                    pair.target,
                );

            const bodyContact =
                getPhysicalContacts(
                    pair.attacker,
                    pair.target,
                ).some(contact =>
                    (
                        contact.firstCategory &
                        COLLISION_BITS.MELEE_WEAPON
                    ) === 0 &&

                    (
                        contact.secondCategory &
                        COLLISION_BITS.MELEE_WEAPON
                    ) === 0
                );

            if (weaponContact) {
                pair.contactTicks++;
                concurrentContacts++;
            }

            if (bodyContact) {
                pair.bodyContactTicks++;
            }

            const attackerState =
                readCharacterState(
                    pair.attacker,
                );

            const targetState =
                readCharacterState(
                    pair.target,
                );

            const displacement =
                Math.hypot(
                    targetState.x -
                        pair.initialX,

                    targetState.y -
                        pair.initialY,
                );

            pair.maximumDisplacement =
                Math.max(
                    pair.maximumDisplacement,
                    displacement,
                );

            if (
                weaponContact &&
                pair.bodyContactTicks === 0
            ) {
                pair.maximumWeaponOnlyDisplacement =
                    Math.max(
                        pair.maximumWeaponOnlyDisplacement,
                        displacement,
                    );
            }

            frame.push({
                characterType:
                    pair.characterType,

                aim:
                    pair.attacker.player.aim,

                weaponContact,

                bodyContact,

                attackerState,

                targetState,
            });
        }

        maximumConcurrentContacts =
            Math.max(
                maximumConcurrentContacts,

                concurrentContacts,
            );

        trace.push({
            tick,
            frame,
        });
    }

    return {
        maximumConcurrentContacts,

        pairs: pairs.map(pair => ({
            characterType:
                pair.characterType,

            contactTicks:
                pair.contactTicks,

            bodyContactTicks:
                pair.bodyContactTicks,

            maximumDisplacement:
                pair.maximumDisplacement,

            maximumWeaponOnlyDisplacement:
                pair.maximumWeaponOnlyDisplacement,
        })),

        trace,
    };
}

test("multiplayer rotating weapons physically displace humans and zombies", () => {
    const result =
        runMultiplayerRotationScenario();

    for (const pair of result.pairs) {
        assert.ok(
            pair.contactTicks > 0,

            `No rotational contact: ` +
            `${pair.characterType}`,
        );

        assert.ok(
            pair.maximumWeaponOnlyDisplacement > 0.01,

            `No weapon-only rotational displacement: ` +
            `${pair.characterType}`,
        );
    }
});

test("multiplayer rotating weapons support simultaneous physical contacts", () => {
    const result =
        runMultiplayerRotationScenario();

    assert.ok(
        result.maximumConcurrentContacts >= 2,

        "Multiple rotational contacts were never observed simultaneously",
    );

    for (const pair of result.pairs) {
        assert.ok(
            pair.contactTicks > 0,
        );
    }
});

test("multiplayer stationary weapons do not spontaneously displace targets", () => {
    const result =
        runMultiplayerRotationScenario({
            rotate: false,
        });

    assert.equal(
        result.maximumConcurrentContacts,
        0,
    );

    for (const pair of result.pairs) {
        assert.equal(
            pair.contactTicks,
            0,
        );

        assert.equal(
            pair.bodyContactTicks,
            0,
        );

        assert.ok(
            pair.maximumDisplacement <= 1e-6,

            `Unexpected stationary displacement: ` +
            `${pair.characterType}`,
        );
    }
});

test("multiplayer rotational pushing produces deterministic physics traces", () => {
    const first =
        runMultiplayerRotationScenario();

    const second =
        runMultiplayerRotationScenario();

    assert.ok(
        first.maximumConcurrentContacts >= 2,
    );

    for (const pair of first.pairs) {
        assert.ok(
            pair.contactTicks > 0,
        );

        assert.ok(
            pair.maximumWeaponOnlyDisplacement > 0.01,
        );
    }

    assert.equal(
        first.trace.length,
        85,
    );

    assert.deepEqual(
        first.trace,
        second.trace,
    );

    assert.deepEqual(
        first.pairs,
        second.pairs,
    );

    assert.equal(
        first.maximumConcurrentContacts,
        second.maximumConcurrentContacts,
    );
});

test("report multiplayer rotational pushing and reach diagnostics", () => {
    const result =
        runMultiplayerRotationScenario();

    console.table(
        result.pairs.map(pair => ({
            target:
                pair.characterType,

            weaponContactTicks:
                pair.contactTicks,

            bodyContactTicks:
                pair.bodyContactTicks,

            displacementPixels:
                (
                    pair.maximumDisplacement *
                    SCALE
                ).toFixed(4),

            weaponOnlyDisplacementPixels:
                (
                    pair.maximumWeaponOnlyDisplacement *
                    SCALE
                ).toFixed(4),
        })),
    );

    console.log(
        "Maximum concurrent rotational contacts:",

        result.maximumConcurrentContacts,
    );

    for (const pair of result.pairs) {
        assert.ok(
            pair.contactTicks > 0,
        );

        assert.ok(
            pair.maximumWeaponOnlyDisplacement > 0.01,
        );
    }
});

test("infection physics allows every zombie variant to infect armed humans", () => {
    for (const zombieType of ZOMBIE_TYPES) {
        const result =
            runMultiplayerInfectionScenario({
                zombieType,
            });

        const { human } =
            result.context.pairs[0];

        assert.equal(
            result.infections.length,

            1,

            `${zombieType} failed to infect human`,
        );

        assert.equal(
            human.player.faction,

            "zombie",
        );

        assert.ok(
            ["green-zombie", "purple-zombie"]
                .includes(
                    human.player.characterType,
                ),
        );

        assertNoMeleeFixture(human);
    }
});

test("infection physics requires actual player-body contact", () => {
    const result =
        runMultiplayerInfectionScenario();

    const frame =
        result.trace.find(
            frame => frame.results.length > 0,
        );

    assert.ok(
        frame,

        "No infection was observed",
    );

    assert.equal(
        frame.bodyContacts[0],

        true,

        "Infection occurred without body contact",
    );
});

test("infection physics ignores melee-only zombie contact", () => {
    const context =
        createMultiplayerInfectionScenario({
            approachFromFront: true,
        });

    let meleeOnlyContactObserved =
        false;

    for (
        let tick = 0;

        tick < INFECTION_TEST_MAX_TICKS;

        tick++
    ) {
        const frame =
            advanceInfectionScenario(
                context,

                tick,
            );

        if (
            frame.weaponContacts[0] &&

            !frame.bodyContacts[0]
        ) {
            meleeOnlyContactObserved =
                true;

            assert.equal(
                frame.results.length,

                0,
            );

            assert.equal(
                context.pairs[0].human
                    .player.faction,

                "human",
            );

            assertMeleeFixture(
                context.pairs[0].human,
            );

            break;
        }

        assert.equal(
            frame.results.length,

            0,

            "Human infected before isolated melee contact",
        );
    }

    assert.ok(
        meleeOnlyContactObserved,

        "No isolated weapon-only contact was observed",
    );
});

test("infection physics removes melee fixtures during the transformation tick", () => {
    const result =
        runMultiplayerInfectionScenario();

    const frame =
        result.trace.find(
            entry => entry.results.length > 0,
        );

    assert.ok(frame);

    const infected =
        frame.characters.find(
            character =>
                character.id === "human-0",
        );

    assert.ok(infected);

    assert.equal(
        infected.faction,

        "zombie",
    );

    assert.equal(
        infected.physics.meleeFixtures,

        0,
    );

    assertCharacterCollisionFilter(
        result.context.pairs[0].human,
    );
});

test("infection physics prevents melee fixture recreation after transformation", () => {
    const result =
        runMultiplayerInfectionScenario();

    const { scenario, pairs } =
        result.context;

    const infected =
        pairs[0].human;

    assert.equal(
        infected.player.faction,

        "zombie",
    );

    // Deliberately request equipment again.
    infected.equipped = true;

    infected.heightBonus = 30;

    for (const weaponId of WEAPON_IDS) {
        infected.weaponId = weaponId;

        for (
            let tick = 0;

            tick < INFECTION_TEST_POST_TRANSITION_TICKS;

            tick++
        ) {
            advanceScenario(scenario);

            assertNoMeleeFixture(infected);

            assertCharacterCollisionFilter(infected);
        }
    }
});

test("infection physics preserves ordinary zombie body collision permissions", () => {
    const result =
        runMultiplayerInfectionScenario();

    const infected =
        result.context.pairs[0].human;

    const fixture =
        getCharacterBodyFixture(infected);

    const category =
        fixture.getFilterCategoryBits();

    const mask =
        fixture.getFilterMaskBits();

    assert.ok(
        category & COLLISION_BITS.PLAYER,
    );

    assert.ok(
        category & COLLISION_BITS.ZOMBIE,
    );

    assert.ok(
        mask & COLLISION_BITS.WALL,
    );

    assert.ok(
        mask & COLLISION_BITS.PLAYER,
    );

    assert.ok(
        mask & COLLISION_BITS.ENVIRONMENT_OBJECT,
    );

    assert.ok(
        mask & COLLISION_BITS.MELEE_WEAPON,
    );

    assertNoMeleeFixture(infected);
});

test("infection physics supports simultaneous multiplayer transformations", () => {
    const result =
        runMultiplayerInfectionScenario({
            zombieType: "red-zombie",

            pairCount: 3,
        });

    assert.equal(
        result.infections.length,

        3,
    );

    assert.ok(
        result.maximumSimultaneousInfections >= 2,

        "No simultaneous infections occurred",
    );

    const infectedIds =
        result.infections.map(
            infection => infection.humanId,
        );

    assert.equal(
        new Set(infectedIds).size,

        3,

        "A human was infected more than once",
    );

    for (const pair of result.context.pairs) {
        assert.equal(
            pair.human.player.faction,

            "zombie",
        );

        assertNoMeleeFixture(
            pair.human,
        );

        assertCharacterCollisionFilter(
            pair.human,
        );
    }
});

test("infection physics preserves unrelated human equipment", () => {
    const result =
        runMultiplayerInfectionScenario({
            pairCount: 3,
        });

    const survivor =
        result.context.survivor;

    assert.equal(
        result.infections.length,

        3,
    );

    assert.equal(
        survivor.player.faction,

        "human",
    );

    assert.equal(
        survivor.weaponId,

        "swordfish",
    );

    assert.equal(
        survivor.heightBonus,

        15,
    );

    assertMeleeFixture(survivor);

    assertCharacterCollisionFilter(survivor);
});

test("infection physics respects protected gameplay permissions", () => {
    const result =
        runMultiplayerInfectionScenario({
            allowInfection: false,

            pairCount: 2,
        });

    assert.equal(
        result.infections.length,

        0,
    );

    assert.ok(
        result.trace.some(
            frame =>
                frame.bodyContacts.some(Boolean),
        ),

        "No physical contact occurred in protected test",
    );

    for (const pair of result.context.pairs) {
        assert.equal(
            pair.human.player.faction,

            "human",
        );

        assertMeleeFixture(
            pair.human,
        );
    }
});

test("infection physics produces deterministic multiplayer traces", () => {
    const first =
        runMultiplayerInfectionScenario({
            pairCount: 3,
        });

    const second =
        runMultiplayerInfectionScenario({
            pairCount: 3,
        });

    assert.equal(
        first.infections.length,

        3,
    );

    assert.equal(
        second.infections.length,

        3,
    );

    assert.deepEqual(
        first.infections,

        second.infections,
    );

    assert.deepEqual(
        first.trace,

        second.trace,
    );

    assert.equal(
        first.firstInfectionTick,

        second.firstInfectionTick,
    );

    assert.equal(
        first.maximumSimultaneousInfections,

        second.maximumSimultaneousInfections,
    );
});

test("report infection physics multiplayer diagnostics", () => {
    const result =
        runMultiplayerInfectionScenario({
            pairCount: 3,
        });

    console.table(
        result.context.pairs.map(pair => ({
            player:
                pair.humanId,

            source:
                pair.zombie.player.characterType,

            finalFaction:
                pair.human.player.faction,

            finalCharacter:
                pair.human.player.characterType,

            meleeFixtures:
                getMeleeFixtures(pair.human).length,

            collisionCategory:
                getCharacterBodyFixture(pair.human)
                    .getFilterCategoryBits(),

            collisionMask:
                getCharacterBodyFixture(pair.human)
                    .getFilterMaskBits(),
        })),
    );

    console.log(
        "First infection tick:",

        result.firstInfectionTick,
    );

    console.log(
        "Total infections:",

        result.infections.length,
    );

    console.log(
        "Maximum simultaneous infections:",

        result.maximumSimultaneousInfections,
    );

    console.log(
        "Unaffected survivor melee fixtures:",

        getMeleeFixtures(
            result.context.survivor,
        ).length,
    );

    assert.equal(
        result.infections.length,

        3,
    );
});