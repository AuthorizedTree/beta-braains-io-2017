
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createMeleeStunState,

    calculateStunDurationTicks,

    calculateDeterministicStunRoll,

    isSuccessfulStunRoll,

    getMeleeStunWindow,

    isPlayerStunned,

    isPlayerStunProtected,

    getRemainingStunTicks,

    maintainMeleeStunState,

    processMeleeStunContacts,

    clearMeleeStunPlayer,

    createMeleeStunSnapshot,
} from "../../src/combat/melee-stun-state.ts";

const TICK_RATE = 20;

const players = {
    alice: {
        alive: true,

        faction: "human",
    },

    bob: {
        alive: true,

        faction: "zombie",
    },

    charlie: {
        alive: true,

        faction: "human",
    },
};

function createContact(
    overrides = {},
) {
    return {
        attackerId: "alice",

        targetId: "bob",

        instanceId: 1,

        seed: 12345,

        // Guaranteed success for controlled tests.
        // Actual generated weapons remain capped
        // by their configured rarity ranges.
        chancePercent: 100,

        ...overrides,
    };
}

function process(
    state,

    contacts,

    tick,

    currentPlayers = players,

    enabled = true,
) {
    return processMeleeStunContacts(
        state,

        contacts,

        currentPlayers,

        tick,

        TICK_RATE,

        enabled,
    );
}

test("initializes independent stun states", () => {
    const first =
        createMeleeStunState();

    const second =
        createMeleeStunState();

    assert.deepEqual(first, {
        activeContacts: [],

        windows: {},
    });

    assert.notStrictEqual(
        first.windows,

        second.windows,
    );

    assert.notStrictEqual(
        first.activeContacts,

        second.activeContacts,
    );
});

test("half-second stun duration equals ten ticks", () => {
    assert.equal(
        calculateStunDurationTicks(
            0.5,

            20,
        ),

        10,
    );
});

test("identical contact events produce identical rolls", () => {
    const contact = createContact();

    const original =
        calculateDeterministicStunRoll(
            contact,

            100,
        );

    for (
        let index = 0;
        index < 100;
        index++
    ) {
        assert.equal(
            calculateDeterministicStunRoll(
                contact,

                100,
            ),

            original,
        );
    }
});

test("deterministic rolls remain within valid probability bounds", () => {
    for (
        let tick = 0;
        tick < 10000;
        tick++
    ) {
        const roll =
            calculateDeterministicStunRoll(
                createContact(),

                tick,
            );

        assert.ok(roll >= 0);

        assert.ok(roll < 1);
    }
});

test("different contact events produce varied rolls", () => {
    const rolls = new Set();

    for (
        let tick = 0;
        tick < 100;
        tick++
    ) {
        rolls.add(
            calculateDeterministicStunRoll(
                createContact(),

                tick,
            ),
        );
    }

    assert.ok(rolls.size > 90);
});

test("zero percent stun chance always fails", () => {
    assert.equal(
        isSuccessfulStunRoll(
            0,

            0,
        ),

        false,
    );
});

test("one hundred percent stun chance always succeeds", () => {
    assert.equal(
        isSuccessfulStunRoll(
            0.999999,

            100,
        ),

        true,
    );
});

test("stun probability uses an exclusive upper threshold", () => {
    assert.equal(
        isSuccessfulStunRoll(
            0.0999,

            10,
        ),

        true,
    );

    assert.equal(
        isSuccessfulStunRoll(
            0.1,

            10,
        ),

        false,
    );
});

test("invalid probability values are rejected", () => {
    assert.throws(
        () =>
            isSuccessfulStunRoll(
                -1,

                10,
            ),

        /Stun roll/,
    );

    assert.throws(
        () =>
            isSuccessfulStunRoll(
                0.5,

                101,
            ),

        /Stun chance/,
    );
});

test("successful contact starts stun on the following tick", () => {
    const state =
        createMeleeStunState();

    const results =
        process(
            state,

            [createContact()],

            100,
        );

    assert.equal(
        results.length,

        1,
    );

    assert.deepEqual(
        getMeleeStunWindow(
            state,

            "bob",
        ),

        {
            targetId: "bob",

            startTick: 101,

            untilTick: 111,

            immuneUntilTick: 121,
        },
    );

    assert.equal(
        isPlayerStunned(
            state,

            "bob",

            100,
        ),

        false,
    );

    assert.equal(
        isPlayerStunned(
            state,

            "bob",

            101,
        ),

        true,
    );
});

test("stun expires after exactly ten movement ticks", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [createContact()],

        100,
    );

    for (
        let tick = 101;
        tick < 111;
        tick++
    ) {
        assert.equal(
            isPlayerStunned(
                state,

                "bob",

                tick,
            ),

            true,
        );
    }

    assert.equal(
        isPlayerStunned(
            state,

            "bob",

            111,
        ),

        false,
    );
});

test("remaining stun ticks count down correctly", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [createContact()],

        100,
    );

    assert.equal(
        getRemainingStunTicks(
            state,

            "bob",

            101,
        ),

        10,
    );

    assert.equal(
        getRemainingStunTicks(
            state,

            "bob",

            106,
        ),

        5,
    );

    assert.equal(
        getRemainingStunTicks(
            state,

            "bob",

            111,
        ),

        0,
    );
});

test("recovery immunity lasts ten additional ticks", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [createContact()],

        100,
    );

    assert.equal(
        isPlayerStunned(
            state,

            "bob",

            111,
        ),

        false,
    );

    assert.equal(
        isPlayerStunProtected(
            state,

            "bob",

            120,
        ),

        true,
    );

    assert.equal(
        isPlayerStunProtected(
            state,

            "bob",

            121,
        ),

        false,
    );
});

test("continuous contact cannot repeatedly stun the target", () => {
    const state =
        createMeleeStunState();

    const contact =
        createContact();

    let successfulStuns = 0;

    for (
        let tick = 0;
        tick < 100;
        tick++
    ) {
        successfulStuns += process(
            state,

            [contact],

            tick,
        ).length;
    }

    assert.equal(
        successfulStuns,

        1,
    );

    assert.equal(
        state.activeContacts.length,

        1,
    );
});

test("failed contact rolls are not repeated during continuous contact", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [
            createContact({
                chancePercent: 0,
            }),
        ],

        0,
    );

    // Even changing weapon chance during contact
    // must not create a new contact-entry roll.
    for (
        let tick = 1;
        tick < 100;
        tick++
    ) {
        assert.deepEqual(
            process(
                state,

                [createContact()],

                tick,
            ),

            [],
        );
    }
});

test("separation allows another eligible contact roll", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [createContact()],

        0,
    );

    process(
        state,

        [],

        1,
    );

    const results =
        process(
            state,

            [createContact()],

            30,
        );

    assert.equal(
        results.length,

        1,
    );

    assert.equal(
        results[0].startTick,

        31,
    );
});

test("new contacts during recovery immunity cannot stun", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [createContact()],

        0,
    );

    process(
        state,

        [],

        1,
    );

    const results =
        process(
            state,

            [createContact()],

            15,
        );

    assert.deepEqual(
        results,

        [],
    );
});

test("duplicate contact entries produce only one stun", () => {
    const state =
        createMeleeStunState();

    const contact =
        createContact();

    const results =
        process(
            state,

            [
                contact,

                contact,

                contact,
            ],

            0,
        );

    assert.equal(
        results.length,

        1,
    );

    assert.equal(
        state.activeContacts.length,

        1,
    );
});

test("human targets cannot receive melee stun effects", () => {
    const state =
        createMeleeStunState();

    assert.deepEqual(
        process(
            state,

            [
                createContact({
                    targetId: "charlie",
                }),
            ],

            0,
        ),

        [],
    );
});

test("zombie attackers and self contacts are rejected", () => {
    const state =
        createMeleeStunState();

    assert.deepEqual(
        process(
            state,

            [
                createContact({
                    attackerId: "bob",
                }),

                createContact({
                    targetId: "alice",
                }),
            ],

            0,
        ),

        [],
    );
});

test("inactive targets cannot receive stun effects", () => {
    const state =
        createMeleeStunState();

    const inactivePlayers = {
        ...players,

        bob: {
            ...players.bob,

            alive: false,
        },
    };

    assert.deepEqual(
        process(
            state,

            [createContact()],

            0,

            inactivePlayers,
        ),

        [],
    );
});

test("disabling stun removes all existing stun state", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [createContact()],

        0,
    );

    maintainMeleeStunState(
        state,

        players,

        1,

        false,
    );

    assert.deepEqual(
        state,

        createMeleeStunState(),
    );
});

test("disconnect cleanup removes target effects and contacts", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [createContact()],

        0,
    );

    clearMeleeStunPlayer(
        state,

        "bob",
    );

    assert.equal(
        getMeleeStunWindow(
            state,

            "bob",
        ),

        undefined,
    );

    assert.deepEqual(
        state.activeContacts,

        [],
    );
});

test("expired stun windows are removed", () => {
    const state =
        createMeleeStunState();

    process(
        state,

        [createContact()],

        0,
    );

    maintainMeleeStunState(
        state,

        players,

        21,

        true,
    );

    assert.equal(
        getMeleeStunWindow(
            state,

            "bob",
        ),

        undefined,
    );
});

test("simultaneous contacts use deterministic processing order", () => {
    const first =
        createMeleeStunState();

    const second =
        createMeleeStunState();

    const contacts = [
        createContact({
            attackerId: "charlie",

            instanceId: 2,
        }),

        createContact(),
    ];

    process(
        first,

        contacts,

        100,
    );

    process(
        second,

        [...contacts].reverse(),

        100,
    );

    assert.deepEqual(
        createMeleeStunSnapshot(first),

        createMeleeStunSnapshot(second),
    );
});

test("serialized stun state preserves contact history during replay", () => {
    const original =
        createMeleeStunState();

    process(
        original,

        [createContact()],

        0,
    );

    const restored =
        JSON.parse(
            JSON.stringify(original),
        );

    for (
        let tick = 1;
        tick < 60;
        tick++
    ) {
        const contacts =
            tick === 25
                ? []
                : [createContact()];

        const firstResults =
            process(
                original,

                contacts,

                tick,
            );

        const secondResults =
            process(
                restored,

                contacts,

                tick,
            );

        assert.deepEqual(
            firstResults,

            secondResults,
        );

        assert.deepEqual(
            createMeleeStunSnapshot(original),

            createMeleeStunSnapshot(restored),
        );
    }
});

test("deterministic stun rolls approximately match configured probability", () => {
    let successes = 0;

    const sampleCount = 20000;

    const contact =
        createContact({
            chancePercent: 10,
        });

    for (
        let tick = 0;
        tick < sampleCount;
        tick++
    ) {
        const roll =
            calculateDeterministicStunRoll(
                contact,

                tick,
            );

        if (
            isSuccessfulStunRoll(
                roll,

                contact.chancePercent,
            )
        ) {
            successes++;
        }
    }

    const observed =
        successes / sampleCount;

    assert.ok(
        Math.abs(observed - 0.1) < 0.02,

        `Expected approximately 10%, received ${
            observed * 100
        }%`,
    );
});
