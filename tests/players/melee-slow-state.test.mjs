
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    MELEE_SLOW_CONFIG,

    createMeleeStunState,

    processMeleeStunContacts,

    calculateDeterministicStunRoll,

    isPlayerStunned,
} from "../../src/combat/melee-stun-state.ts";

import {
    createMeleeSlowState,

    maintainMeleeSlowState,

    processMeleeSlowContacts,

    isPlayerSlowed,

    isPlayerSlowProtected,

    getRemainingSlowTicks,

    getMeleeSlowWindow,

    getSlowMovementMultiplier,

    clearMeleeSlowPlayer,

    createMeleeSlowSnapshot,
} from "../../src/combat/melee-slow-state.ts";


const TICK_RATE = 20;

const PLAYERS = {
    alice: {
        alive: true,
        faction: "human",
    },

    bob: {
        alive: true,
        faction: "zombie",
    },
};


function createContact(overrides = {}) {
    return {
        attackerId: "alice",

        targetId: "bob",

        instanceId: 1,

        seed: 12345,

        chancePercent: 100,

        durationSeconds: 1.25,

        slowChancePercent: 100,

        slowDurationSeconds: 2.5,

        ...overrides,
    };
}


function process(
    state,

    contacts,

    tick,

    enabled = true,
) {
    return processMeleeSlowContacts(
        state,

        contacts,

        PLAYERS,

        tick,

        TICK_RATE,

        enabled,
    );
}


test("slow state is independent from stun state", () => {
    const stun = createMeleeStunState();

    const slow = createMeleeSlowState();

    assert.notEqual(stun, slow);

    assert.notEqual(
        stun.windows,
        slow.windows,
    );

    assert.notEqual(
        stun.activeContacts,
        slow.activeContacts,
    );
});


test("zero slow chance cannot activate slow", () => {
    const state = createMeleeSlowState();

    const result = process(
        state,

        [
            createContact({
                slowChancePercent: 0,

                slowDurationSeconds: 0,
            }),
        ],

        100,
    );

    assert.equal(result.length, 0);

    assert.equal(
        isPlayerSlowed(state, "bob", 101),

        false,
    );
});


test("slow uses its individual weapon duration", () => {
    const state = createMeleeSlowState();

    process(
        state,

        [createContact()],

        100,
    );

    assert.deepEqual(
        getMeleeSlowWindow(state, "bob"),

        {
            targetId: "bob",

            startTick: 101,

            untilTick: 151,

            immuneUntilTick: 161,
        },
    );
});


test("slow uses its fallback when duration is omitted", () => {
    const state = createMeleeSlowState();

    process(
        state,

        [
            createContact({
                slowDurationSeconds: undefined,
            }),
        ],

        100,
    );

    assert.equal(
        getMeleeSlowWindow(
            state,
            "bob",
        ).untilTick,

        121,
    );
});


test("slow begins on the next simulation tick", () => {
    const state = createMeleeSlowState();

    process(state, [createContact()], 100);

    assert.equal(
        isPlayerSlowed(state, "bob", 100),
        false,
    );

    assert.equal(
        isPlayerSlowed(state, "bob", 101),
        true,
    );
});


test("active slow reduces voluntary movement by half", () => {
    const state = createMeleeSlowState();

    process(state, [createContact()], 100);

    assert.equal(
        getSlowMovementMultiplier(
            state,
            "bob",
            101,
        ),

        MELEE_SLOW_CONFIG.movementMultiplier,
    );

    assert.equal(
        MELEE_SLOW_CONFIG.movementMultiplier,

        0.5,
    );
});


test("expired slow restores normal voluntary movement", () => {
    const state = createMeleeSlowState();

    process(state, [createContact()], 100);

    assert.equal(
        getSlowMovementMultiplier(
            state,
            "bob",
            150,
        ),
        0.5,
    );

    assert.equal(
        getSlowMovementMultiplier(
            state,
            "bob",
            151,
        ),
        1,
    );
});


test("remaining slow ticks are calculated correctly", () => {
    const state = createMeleeSlowState();

    process(state, [createContact()], 100);

    assert.equal(
        getRemainingSlowTicks(state, "bob", 101),
        50,
    );

    assert.equal(
        getRemainingSlowTicks(state, "bob", 126),
        25,
    );

    assert.equal(
        getRemainingSlowTicks(state, "bob", 151),
        0,
    );
});


test("slow recovery immunity expires correctly", () => {
    const state = createMeleeSlowState();

    process(state, [createContact()], 100);

    assert.equal(
        isPlayerSlowed(state, "bob", 160),
        false,
    );

    assert.equal(
        isPlayerSlowProtected(state, "bob", 160),
        true,
    );

    assert.equal(
        isPlayerSlowProtected(state, "bob", 161),
        false,
    );
});


test("continuous contact cannot repeatedly apply slow", () => {
    const state = createMeleeSlowState();

    let activations = 0;

    for (let tick = 0; tick < 200; tick++) {
        activations += process(
            state,

            [createContact()],

            tick,
        ).length;
    }

    assert.equal(activations, 1);
});


test("stun and slow use distinct deterministic roll streams", () => {
    const contact = createContact();

    let differentRolls = 0;

    for (let tick = 0; tick < 100; tick++) {
        const stunRoll =
            calculateDeterministicStunRoll(
                contact,
                tick,
                "stun",
            );

        const slowRoll =
            calculateDeterministicStunRoll(
                contact,
                tick,
                "slow",
            );

        if (stunRoll !== slowRoll) {
            differentRolls++;
        }

        assert.equal(
            slowRoll,

            calculateDeterministicStunRoll(
                contact,
                tick,
                "slow",
            ),
        );
    }

    assert.ok(differentRolls > 0);
});


test("individual stun duration is preserved", () => {
    const state = createMeleeStunState();

    const result = processMeleeStunContacts(
        state,

        [createContact()],

        PLAYERS,

        100,

        TICK_RATE,

        true,
    );

    assert.equal(result.length, 1);

    assert.equal(result[0].startTick, 101);

    assert.equal(result[0].untilTick, 126);

    assert.equal(result[0].immuneUntilTick, 136);
});


test("slow remains active after a shorter stun expires", () => {
    const stun = createMeleeStunState();

    const slow = createMeleeSlowState();

    const contact = createContact();

    processMeleeStunContacts(
        stun,
        [contact],
        PLAYERS,
        100,
        TICK_RATE,
        true,
    );

    process(slow, [contact], 100);

    assert.equal(
        isPlayerStunned(stun, "bob", 125),
        true,
    );

    assert.equal(
        isPlayerSlowed(slow, "bob", 125),
        true,
    );

    assert.equal(
        isPlayerStunned(stun, "bob", 126),
        false,
    );

    assert.equal(
        isPlayerSlowed(slow, "bob", 126),
        true,
    );
});


test("disabling slow clears active effects and contacts", () => {
    const state = createMeleeSlowState();

    process(state, [createContact()], 100);

    maintainMeleeSlowState(
        state,
        PLAYERS,
        101,
        false,
    );

    assert.deepEqual(
        createMeleeSlowSnapshot(state),

        {
            activeContacts: [],
            windows: [],
        },
    );
});


test("disconnecting a slowed target clears its state", () => {
    const state = createMeleeSlowState();

    process(state, [createContact()], 100);

    clearMeleeSlowPlayer(state, "bob");

    assert.deepEqual(
        createMeleeSlowSnapshot(state),

        {
            activeContacts: [],
            windows: [],
        },
    );
});


test("slow state remains deterministic after serialization and replay", () => {
    const original = createMeleeSlowState();

    process(original, [createContact()], 100);

    const restored =
        JSON.parse(JSON.stringify(original));

    for (let tick = 101; tick < 300; tick++) {
        const contacts =
            tick % 3 === 0
                ? [createContact()]
                : [];

        process(original, contacts, tick);

        process(restored, contacts, tick);

        assert.deepEqual(
            createMeleeSlowSnapshot(original),

            createMeleeSlowSnapshot(restored),
        );
    }
});


test("invalid individual slow durations are rejected", () => {
    const state = createMeleeSlowState();

    assert.throws(
        () =>
            process(
                state,

                [
                    createContact({
                        slowDurationSeconds: 4,
                    }),
                ],

                100,
            ),

        /Invalid individual weapon effect duration/,
    );
});
