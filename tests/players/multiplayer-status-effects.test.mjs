import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    createMeleeStunState,
    processMeleeStunContacts,
    maintainMeleeStunState,
    isPlayerStunned,
    isPlayerStunProtected,
    getMeleeStunWindow,
} from "../../src/combat/melee-stun-state.ts";

import {
    processMeleeSlowContacts,
    maintainMeleeSlowState,
    getSlowMovementMultiplier,
    isPlayerSlowed,
    isPlayerSlowProtected,
    getMeleeSlowWindow,
} from "../../src/combat/melee-slow-state.ts";

import {
    processRangedStatusImpacts,
} from "../../src/combat/ranged-status-effects.ts";

import {
    calculatePlayerVelocityWithKnockback,
    applyZombieKnockback,
    advanceKnockback,
} from "../../src/combat/player-knockback.ts";


const SCALE = 30;

const TICK_RATE = 20;

const INITIAL_TICK = 100;

const STUN_DURATION = 0.5;

const SLOW_DURATION = 1;

const RECOVERY_DURATION = 0.5;

const EPSILON = 1e-8;

function createFixture() {
    const players = {
        alice:
            createCharacterPlayerState(
                1,
                0,
                "human",
            ),

        bob:
            createCharacterPlayerState(
                2,
                1,
                "human",
            ),

        zombieA:
            createCharacterPlayerState(
                3,
                2,
                "green-zombie",
            ),

        zombieB:
            createCharacterPlayerState(
                4,
                3,
                "green-zombie",
            ),

        zombieC:
            createCharacterPlayerState(
                5,
                4,
                "purple-zombie",
            ),
    };

    for (const player of Object.values(players)) {
        player.move = [1, 0];
    }

    return {
        players,

        stun:
            createMeleeStunState(),

        // Slow uses an independent effect state
        // with the same window structure.
        slow: {
            activeContacts: [],
            windows: {},
        },

        knockback: {},
    };
}


function assertClose(
    actual,
    expected,
) {
    assert.ok(
        Math.abs(actual - expected) < EPSILON,

        `Expected ${expected}, received ${actual}`,
    );
}


function assertVelocityClose(
    actual,
    expected,
) {
    assertClose(actual.x, expected.x);

    assertClose(actual.y, expected.y);
}

function createMeleeContact(
    attackerId = "alice",

    targetId = "zombieA",

    overrides = {},
) {
    return {
        attackerId,

        targetId,

        instanceId: 100,

        seed: 42,

        chancePercent: 100,

        durationSeconds:
            STUN_DURATION,

        slowChancePercent: 100,

        slowDurationSeconds:
            SLOW_DURATION,

        ...overrides,
    };
}


function createRangedImpact(
    ownerId = "bob",

    targetId = "zombieA",

    projectileId = 1,

    overrides = {},
) {
    return {
        ownerId,

        targetId,

        projectileId,

        effects: {
            instanceId: 200,

            seed: 84,

            stunChancePercent: 100,

            stunDurationSeconds:
                STUN_DURATION,

            slowChancePercent: 100,

            slowDurationSeconds:
                SLOW_DURATION,

            ...overrides,
        },
    };
}

function processMelee(
    fixture,

    contacts,

    tick = INITIAL_TICK,

    enabled = true,
) {
    processMeleeStunContacts(
        fixture.stun,
        contacts,
        fixture.players,
        tick,
        TICK_RATE,
        enabled,
    );

    processMeleeSlowContacts(
        fixture.slow,
        contacts,
        fixture.players,
        tick,
        TICK_RATE,
        enabled,
    );
}


function processRanged(
    fixture,

    impacts,

    tick = INITIAL_TICK,

    enabled = true,
) {
    processRangedStatusImpacts(
        fixture.stun,
        fixture.slow,
        impacts,
        fixture.players,
        tick,
        TICK_RATE,
        enabled,
    );
}


function maintainEffects(
    fixture,

    tick,

    enabled = true,
) {
    maintainMeleeStunState(
        fixture.stun,
        fixture.players,
        tick,
        enabled,
    );

    maintainMeleeSlowState(
        fixture.slow,
        fixture.players,
        tick,
        enabled,
    );
}


function readEffectWindows(
    fixture,

    playerId,
) {
    return structuredClone({
        stun:
            getMeleeStunWindow(
                fixture.stun,
                playerId,
            ) ?? null,

        slow:
            getMeleeSlowWindow(
                fixture.slow,
                playerId,
            ) ?? null,
    });
}

test("multiplayer melee attackers share target effect windows", () => {
    const fixture = createFixture();

    const contacts = [
        createMeleeContact(
            "alice",
            "zombieA",
        ),

        createMeleeContact(
            "bob",
            "zombieA",
            {
                instanceId: 101,
                seed: 43,
            },
        ),
    ];

    processMelee(
        fixture,
        contacts,
    );

    assert.equal(
        Object.keys(fixture.stun.windows).length,
        1,
    );

    assert.equal(
        Object.keys(fixture.slow.windows).length,
        1,
    );

    const windows =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    assert.equal(
        windows.stun.startTick,
        INITIAL_TICK + 1,
    );

    assert.equal(
        windows.stun.untilTick -
            windows.stun.startTick,
        10,
    );

    assert.equal(
        windows.slow.untilTick -
            windows.slow.startTick,
        20,
    );
});

test("multiplayer duplicate melee contacts do not stack effects", () => {
    const fixture = createFixture();

    const contact =
        createMeleeContact();

    processMelee(
        fixture,
        [
            contact,
            contact,
            { ...contact },
        ],
    );

    assert.equal(
        fixture.stun.activeContacts.length,
        1,
    );

    assert.equal(
        fixture.slow.activeContacts.length,
        1,
    );

    assert.equal(
        Object.keys(fixture.stun.windows).length,
        1,
    );

    assert.equal(
        Object.keys(fixture.slow.windows).length,
        1,
    );
});

test("multiplayer status effects remain independent across zombie targets", () => {
    const fixture = createFixture();

    processMelee(
        fixture,
        [
            createMeleeContact(
                "alice",
                "zombieA",
            ),

            createMeleeContact(
                "bob",
                "zombieB",
                {
                    instanceId: 101,

                    chancePercent: 0,

                    durationSeconds: 0,
                },
            ),
        ],
    );

    const tick =
        INITIAL_TICK + 1;

    assert.equal(
        isPlayerStunned(
            fixture.stun,
            "zombieA",
            tick,
        ),
        true,
    );

    assert.equal(
        isPlayerStunned(
            fixture.stun,
            "zombieB",
            tick,
        ),
        false,
    );

    for (const id of [
        "zombieA",
        "zombieB",
    ]) {
        assert.equal(
            isPlayerSlowed(
                fixture.slow,
                id,
                tick,
            ),
            true,
        );
    }

    assert.deepEqual(
        readEffectWindows(
            fixture,
            "zombieC",
        ),

        {
            stun: null,
            slow: null,
        },
    );
});

test("multiplayer continuous melee contact cannot refresh status effects", () => {
    const fixture = createFixture();

    const contacts = [
        createMeleeContact(
            "alice",
            "zombieA",
        ),

        createMeleeContact(
            "bob",
            "zombieA",
        ),
    ];

    processMelee(
        fixture,
        contacts,
    );

    for (
        let tick = INITIAL_TICK + 1;
        tick <= INITIAL_TICK + 100;
        tick++
    ) {
        processMelee(
            fixture,
            contacts,
            tick,
        );
    }

    assert.deepEqual(
        readEffectWindows(
            fixture,
            "zombieA",
        ),

        {
            stun: null,
            slow: null,
        },
    );

    assert.equal(
        fixture.stun.activeContacts.length,
        2,
    );

    assert.equal(
        fixture.slow.activeContacts.length,
        2,
    );
});

test("multiplayer ranged impacts cannot refresh active melee effects", () => {
    const fixture = createFixture();

    processMelee(
        fixture,
        [createMeleeContact()],
    );

    const original =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    processRanged(
        fixture,
        [createRangedImpact()],
        INITIAL_TICK + 2,
    );

    assert.deepEqual(
        readEffectWindows(
            fixture,
            "zombieA",
        ),

        original,
    );
});

test("multiplayer melee contacts cannot refresh active ranged effects", () => {
    const fixture = createFixture();

    processRanged(
        fixture,
        [createRangedImpact()],
    );

    const original =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    assert.ok(original.stun);

    assert.ok(original.slow);

    processMelee(
        fixture,
        [createMeleeContact()],
        INITIAL_TICK + 2,
    );

    assert.deepEqual(
        readEffectWindows(
            fixture,
            "zombieA",
        ),

        original,
    );
});

test("multiplayer different shooters respect shared recovery immunity", () => {
    const fixture = createFixture();

    processRanged(
        fixture,
        [
            createRangedImpact(
                "alice",
                "zombieA",
                1,
            ),
        ],
    );

    const original =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    assert.ok(original.stun);
    assert.ok(original.slow);

    // Process a new impact just as the
    // original stun enters recovery.
    processRanged(
        fixture,
        [
            createRangedImpact(
                "bob",
                "zombieA",
                2,
            ),
        ],
        original.stun.untilTick - 1,
    );

    assert.deepEqual(
        readEffectWindows(
            fixture,
            "zombieA",
        ),

        original,
    );

    assert.equal(
        isPlayerStunned(
            fixture.stun,
            "zombieA",
            original.stun.untilTick,
        ),
        false,
    );

    assert.equal(
        isPlayerStunProtected(
            fixture.stun,
            "zombieA",
            original.stun.untilTick,
        ),
        true,
    );
});

test("multiplayer stun can reapply while slow remains protected", () => {
    const fixture = createFixture();

    processMelee(
        fixture,
        [createMeleeContact()],
    );

    const original =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    const applicationTick =
        original.stun.immuneUntilTick;

    assert.ok(
        applicationTick <
            original.slow.immuneUntilTick,
    );

    processRanged(
        fixture,
        [
            createRangedImpact(
                "bob",
                "zombieA",
                2,
            ),
        ],
        applicationTick - 1,
    );

    const updated =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    assert.equal(
        updated.stun.startTick,
        applicationTick,
    );

    assert.deepEqual(
        updated.slow,
        original.slow,
    );

    assert.equal(
        isPlayerSlowProtected(
            fixture.slow,
            "zombieA",
            applicationTick,
        ),
        true,
    );
});

test("multiplayer status effects can reapply after both recovery windows expire", () => {
    const fixture = createFixture();

    processMelee(
        fixture,
        [createMeleeContact()],
    );

    const original =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    const nextTick =
        Math.max(
            original.stun.immuneUntilTick,
            original.slow.immuneUntilTick,
        );

    processRanged(
        fixture,
        [
            createRangedImpact(
                "bob",
                "zombieA",
                2,
            ),
        ],
        nextTick - 1,
    );

    const updated =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    assert.equal(
        updated.stun.startTick,
        nextTick,
    );

    assert.equal(
        updated.slow.startTick,
        nextTick,
    );

    assert.ok(
        updated.stun.untilTick >
            original.stun.untilTick,
    );

    assert.ok(
        updated.slow.untilTick >
            original.slow.untilTick,
    );
});

function readCombatVelocity(
    fixture,

    playerId,

    tick,

    allowKnockback = true,
) {
    const stunned =
        isPlayerStunned(
            fixture.stun,
            playerId,
            tick,
        );

    const slowMultiplier =
        getSlowMovementMultiplier(
            fixture.slow,
            playerId,
            tick,
        );

    const multiplier =
        stunned
            ? 0
            : slowMultiplier;

    return calculatePlayerVelocityWithKnockback(
        fixture.players[playerId],

        SCALE,

        fixture.knockback,

        allowKnockback,

        0,

        multiplier,
    );
}

test("multiplayer stun takes priority over slow movement", () => {
    const fixture = createFixture();

    const normal =
        readCombatVelocity(
            fixture,
            "zombieA",
            INITIAL_TICK,
        );

    assert.ok(normal.x > 0);

    processMelee(
        fixture,
        [createMeleeContact()],
    );

    const windows =
        readEffectWindows(
            fixture,
            "zombieA",
        );

    const stunned =
        readCombatVelocity(
            fixture,
            "zombieA",
            windows.stun.startTick,
        );

    assertVelocityClose(
        stunned,
        { x: 0, y: 0 },
    );

    const slowed =
        readCombatVelocity(
            fixture,
            "zombieA",
            windows.stun.untilTick,
        );

    assertClose(
        slowed.x,
        normal.x * 0.5,
    );

    const restored =
        readCombatVelocity(
            fixture,
            "zombieA",
            windows.slow.untilTick,
        );

    assertVelocityClose(
        restored,
        normal,
    );
});

test("multiplayer stunned zombies retain external knockback", () => {
    const fixture = createFixture();

    processMelee(
        fixture,
        [createMeleeContact()],
    );

    applyZombieKnockback(
        fixture.knockback,

        fixture.players.zombieA,

        0,
        1,

        100,

        true,
    );

    const velocity =
        readCombatVelocity(
            fixture,
            "zombieA",
            INITIAL_TICK + 1,
        );

    assertClose(
        velocity.x,
        0,
    );

    assert.ok(
        velocity.y > 0,

        "Stun incorrectly suppressed knockback",
    );
});

test("multiplayer slow restricts voluntary movement but not knockback", () => {
    const fixture = createFixture();

    const normal =
        readCombatVelocity(
            fixture,
            "zombieA",
            INITIAL_TICK,
        );

    applyZombieKnockback(
        fixture.knockback,

        fixture.players.zombieA,

        0,
        1,

        100,

        true,
    );

    const knockedBack =
        readCombatVelocity(
            fixture,
            "zombieA",
            INITIAL_TICK,
        );

    processMelee(
        fixture,
        [
            createMeleeContact(
                "alice",
                "zombieA",
                {
                    chancePercent: 0,
                    durationSeconds: 0,
                },
            ),
        ],
    );

    const slowed =
        readCombatVelocity(
            fixture,
            "zombieA",
            INITIAL_TICK + 1,
        );

    assertClose(
        slowed.x,
        normal.x * 0.5,
    );

    assertClose(
        slowed.y,
        knockedBack.y,
    );

    assert.ok(slowed.y > 0);
});

test("multiplayer knockback preserves independent player velocities", () => {
    const fixture = createFixture();

    applyZombieKnockback(
        fixture.knockback,
        fixture.players.zombieA,
        0,
        1,
        100,
        true,
    );

    applyZombieKnockback(
        fixture.knockback,
        fixture.players.zombieB,
        0,
        -1,
        100,
        true,
    );

    const first =
        readCombatVelocity(
            fixture,
            "zombieA",
            INITIAL_TICK,
        );

    const second =
        readCombatVelocity(
            fixture,
            "zombieB",
            INITIAL_TICK,
        );

    const unaffected =
        readCombatVelocity(
            fixture,
            "zombieC",
            INITIAL_TICK,
        );

    assert.ok(first.y > 0);

    assert.ok(second.y < 0);

    assertClose(unaffected.y, 0);

    advanceKnockback(
        fixture.knockback,
    );

    const firstAfter =
        readCombatVelocity(
            fixture,
            "zombieA",
            INITIAL_TICK + 1,
        );

    const secondAfter =
        readCombatVelocity(
            fixture,
            "zombieB",
            INITIAL_TICK + 1,
        );

    assert.ok(
        Math.abs(firstAfter.y) <
            Math.abs(first.y),
    );

    assert.ok(
        Math.abs(secondAfter.y) <
            Math.abs(second.y),
    );
});

test("multiplayer human targets cannot receive weapon status effects", () => {
    const fixture = createFixture();

    processMelee(
        fixture,
        [
            createMeleeContact(
                "alice",
                "bob",
            ),
        ],
    );

    processRanged(
        fixture,
        [
            createRangedImpact(
                "alice",
                "bob",
            ),
        ],
    );

    assert.deepEqual(
        readEffectWindows(
            fixture,
            "bob",
        ),

        {
            stun: null,
            slow: null,
        },
    );
});

test("multiplayer inactive zombie targets lose their status effects", () => {
    const fixture = createFixture();

    processMelee(
        fixture,
        [
            createMeleeContact(
                "alice",
                "zombieA",
            ),

            createMeleeContact(
                "bob",
                "zombieB",
            ),
        ],
    );

    const secondBefore =
        readEffectWindows(
            fixture,
            "zombieB",
        );

    fixture.players.zombieA.alive =
        false;

    maintainEffects(
        fixture,
        INITIAL_TICK + 1,
    );

    assert.deepEqual(
        readEffectWindows(
            fixture,
            "zombieA",
        ),

        {
            stun: null,
            slow: null,
        },
    );

    assert.deepEqual(
        readEffectWindows(
            fixture,
            "zombieB",
        ),

        secondBefore,
    );
});

test("multiplayer disabling weapon status effects clears existing windows", () => {
    const fixture = createFixture();

    processMelee(
        fixture,
        [createMeleeContact()],
    );

    assert.ok(
        Object.keys(
            fixture.stun.windows,
        ).length > 0,
    );

    assert.ok(
        Object.keys(
            fixture.slow.windows,
        ).length > 0,
    );

    maintainEffects(
        fixture,
        INITIAL_TICK + 1,
        false,
    );

    assert.deepEqual(
        fixture.stun.windows,
        {},
    );

    assert.deepEqual(
        fixture.slow.windows,
        {},
    );

    assert.deepEqual(
        fixture.stun.activeContacts,
        [],
    );

    assert.deepEqual(
        fixture.slow.activeContacts,
        [],
    );
});

test("multiplayer status processing remains deterministic when event order changes", () => {
    const first = createFixture();

    const second = createFixture();

    const contacts = [
        createMeleeContact(
            "alice",
            "zombieA",
        ),

        createMeleeContact(
            "bob",
            "zombieA",
            {
                instanceId: 101,
                seed: 43,
            },
        ),

        createMeleeContact(
            "alice",
            "zombieB",
        ),
    ];

    const impacts = [
        createRangedImpact(
            "alice",
            "zombieC",
            1,
        ),

        createRangedImpact(
            "bob",
            "zombieC",
            2,
        ),
    ];

    processMelee(
        first,
        contacts,
    );

    processMelee(
        second,
        [...contacts].reverse(),
    );

    processRanged(
        first,
        impacts,
    );

    processRanged(
        second,
        [...impacts].reverse(),
    );

    assert.equal(
        Object.keys(first.stun.windows).length,
        3,
    );

    assert.deepEqual(
        first.stun,
        second.stun,
    );

    assert.deepEqual(
        first.slow,
        second.slow,
    );
});

test("multiplayer combined combat effects survive deterministic replay", () => {
    const original =
        createFixture();

    processMelee(
        original,
        [createMeleeContact()],
    );

    processRanged(
        original,
        [
            createRangedImpact(
                "bob",
                "zombieB",
                1,
            ),
        ],
    );

    applyZombieKnockback(
        original.knockback,
        original.players.zombieA,
        0,
        1,
        100,
        true,
    );

    const restored =
        JSON.parse(
            JSON.stringify(original),
        );

    assert.deepEqual(
        original,
        restored,
    );

    for (
        let tick = INITIAL_TICK + 1;

        tick <= INITIAL_TICK + 100;

        tick++
    ) {
        for (const fixture of [
            original,
            restored,
        ]) {
            maintainEffects(
                fixture,
                tick,
            );

            if (tick % 7 === 0) {
                processRanged(
                    fixture,
                    [
                        createRangedImpact(
                            "alice",
                            "zombieA",
                            tick,
                        ),
                    ],
                    tick,
                );
            }

            if (tick % 5 === 0) {
                applyZombieKnockback(
                    fixture.knockback,
                    fixture.players.zombieB,
                    0,
                    -1,
                    100,
                    true,
                );
            }
        }

        for (const id of [
            "zombieA",
            "zombieB",
            "zombieC",
        ]) {
            assertVelocityClose(
                readCombatVelocity(
                    original,
                    id,
                    tick,
                ),

                readCombatVelocity(
                    restored,
                    id,
                    tick,
                ),
            );
        }

        advanceKnockback(
            original.knockback,
        );

        advanceKnockback(
            restored.knockback,
        );

        assert.deepEqual(
            original,
            restored,
        );
    }
});