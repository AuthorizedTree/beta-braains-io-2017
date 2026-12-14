
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createMeleeStunState,

    processMeleeStunContacts,

    isPlayerStunned,

    calculateDeterministicStunRoll,
} from "../../src/combat/melee-stun-state.ts";

import {
    createMeleeSlowState,

    processMeleeSlowContacts,

    isPlayerSlowed,

    isPlayerSlowProtected,

    getRemainingSlowTicks,

    getSlowMovementMultiplier,

    maintainMeleeSlowState,

    clearMeleeSlowPlayer,

    createMeleeSlowSnapshot,
} from "../../src/combat/melee-slow-state.ts";

const players = {
    alice: {
        faction: "human",
        alive: true,
    },

    bob: {
        faction: "zombie",
        alive: true,
    },
};

function contact(overrides = {}) {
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

function process(state, contacts, tick) {
    return processMeleeSlowContacts(
        state,

        contacts,

        players,

        tick,

        20,

        true,
    );
}

test("slow state initializes independently", () => {
    const first =
        createMeleeSlowState();

    const second =
        createMeleeSlowState();

    assert.notStrictEqual(
        first.windows,

        second.windows,
    );
});

test("zero slow chance prevents slow activation", () => {
    const state =
        createMeleeSlowState();

    assert.deepEqual(
        process(
            state,

            [
                contact({
                    slowChancePercent: 0,
                }),
            ],

            100,
        ),

        [],
    );
});

test("individual stun duration controls the stun window", () => {
    const state =
        createMeleeStunState();

    const results =
        processMeleeStunContacts(
            state,

            [contact()],

            players,

            100,

            20,

            true,
        );

    assert.equal(
        results[0].startTick,
        101,
    );

    assert.equal(
        results[0].untilTick,
        126,
    );
});

test("individual slow duration controls the slow window", () => {
    const state =
        createMeleeSlowState();

    const results =
        process(
            state,

            [contact()],

            100,
        );

    assert.equal(
        results[0].startTick,
        101,
    );

    assert.equal(
        results[0].untilTick,
        151,
    );

    assert.equal(
        results[0].immuneUntilTick,
        161,
    );
});

test("missing slow duration uses the default duration", () => {
    const state =
        createMeleeSlowState();

    const results =
        process(
            state,

            [
                contact({
                    slowDurationSeconds: undefined,
                }),
            ],

            100,
        );

    assert.equal(
        results[0].untilTick,
        121,
    );
});

test("slow begins on the next simulation tick", () => {
    const state =
        createMeleeSlowState();

    process(
        state,

        [contact()],

        100,
    );

    assert.equal(
        isPlayerSlowed(state, "bob", 100),

        false,
    );

    assert.equal(
        isPlayerSlowed(state, "bob", 101),

        true,
    );
});

test("slow restricts voluntary movement by fifty percent", () => {
    const state =
        createMeleeSlowState();

    process(
        state,

        [contact()],

        100,
    );

    assert.equal(
        getSlowMovementMultiplier(
            state,
            "bob",
            101,
        ),

        0.5,
    );
});

test("movement returns to normal after slow expires", () => {
    const state =
        createMeleeSlowState();

    process(
        state,

        [contact()],

        100,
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

test("remaining slow duration counts down in ticks", () => {
    const state =
        createMeleeSlowState();

    process(
        state,

        [contact()],

        100,
    );

    assert.equal(
        getRemainingSlowTicks(
            state,
            "bob",
            101,
        ),

        50,
    );

    assert.equal(
        getRemainingSlowTicks(
            state,
            "bob",
            126,
        ),

        25,
    );
});

test("slow recovery immunity prevents immediate reapplication", () => {
    const state =
        createMeleeSlowState();

    process(
        state,

        [contact()],

        100,
    );

    assert.equal(
        isPlayerSlowProtected(
            state,
            "bob",
            160,
        ),

        true,
    );

    assert.equal(
        isPlayerSlowProtected(
            state,
            "bob",
            161,
        ),

        false,
    );
});

test("continuous contact cannot repeatedly apply slow", () => {
    const state =
        createMeleeSlowState();

    let successfulEffects = 0;

    for (let tick = 0; tick < 200; tick++) {
        successfulEffects += process(
            state,

            [contact()],

            tick,
        ).length;
    }

    assert.equal(
        successfulEffects,

        1,
    );
});

test("stun and slow use separate deterministic probability streams", () => {
    let differentRolls = 0;

    for (let tick = 0; tick < 100; tick++) {
        const stun =
            calculateDeterministicStunRoll(
                contact(),
                tick,
                "stun",
            );

        const slow =
            calculateDeterministicStunRoll(
                contact(),
                tick,
                "slow",
            );

        if (stun !== slow) {
            differentRolls++;
        }
    }

    assert.equal(
        differentRolls,

        100,
    );
});

test("slow can remain active after stun expires", () => {
    const stun =
        createMeleeStunState();

    const slow =
        createMeleeSlowState();

    processMeleeStunContacts(
        stun,

        [contact()],

        players,

        100,

        20,

        true,
    );

    process(
        slow,

        [contact()],

        100,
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

test("disabling slow clears its state", () => {
    const state =
        createMeleeSlowState();

    process(
        state,

        [contact()],

        100,
    );

    maintainMeleeSlowState(
        state,

        players,

        101,

        false,
    );

    assert.deepEqual(
        state,

        createMeleeSlowState(),
    );
});

test("disconnect cleanup removes slow windows and contacts", () => {
    const state =
        createMeleeSlowState();

    process(
        state,

        [contact()],

        100,
    );

    clearMeleeSlowPlayer(
        state,

        "bob",
    );

    assert.deepEqual(
        state,

        createMeleeSlowState(),
    );
});

test("slow state survives deterministic serialization and replay", () => {
    const original =
        createMeleeSlowState();

    process(
        original,

        [contact()],

        0,
    );

    const restored =
        JSON.parse(
            JSON.stringify(original),
        );

    for (let tick = 1; tick < 100; tick++) {
        const contacts =
            tick === 70
                ? []
                : [contact()];

        assert.deepEqual(
            process(original, contacts, tick),

            process(restored, contacts, tick),
        );

        assert.deepEqual(
            createMeleeSlowSnapshot(original),

            createMeleeSlowSnapshot(restored),
        );
    }
});

test("individual durations outside their supported limits are rejected", () => {
    assert.throws(
        () =>
            process(
                createMeleeSlowState(),

                [
                    contact({
                        slowDurationSeconds: 4,
                    }),
                ],

                100,
            ),

        /Invalid individual weapon effect duration/,
    );
});
