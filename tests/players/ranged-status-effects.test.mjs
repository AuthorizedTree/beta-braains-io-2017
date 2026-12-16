
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createMeleeStunState,
    getMeleeStunWindow,
    isPlayerStunned,
    isPlayerStunProtected,
} from "../../src/combat/melee-stun-state.ts";

import {
    getSlowMovementMultiplier,
} from "../../src/combat/melee-slow-state.ts";

import {
    calculateRangedStatusRoll,
    tryApplyRangedStatusEffect,
    processRangedStatusImpacts,
} from "../../src/combat/ranged-status-effects.ts";


const TICK_RATE = 20;


function createPlayers() {
    return {
        alice: {
            alive: true,
            faction: "human",
        },

        bob: {
            alive: true,
            faction: "human",
        },

        zombie: {
            alive: true,
            faction: "zombie",
        },
    };
}


function createImpact(
    projectileId = 1,

    ownerId = "alice",

    targetId = "zombie",

    overrides = {},
) {
    return {
        projectileId,

        ownerId,

        targetId,

        effects: {
            instanceId: 1,

            seed: 12345,

            stunChancePercent: 100,

            stunDurationSeconds: 1.5,

            slowChancePercent: 100,

            slowDurationSeconds: 3,

            ...overrides,
        },
    };
}


test("ranged status probability rolls remain deterministic", () => {
    const impact = createImpact();

    const first =
        calculateRangedStatusRoll(
            impact,
            100,
            "stun",
        );

    for (let index = 0; index < 100; index++) {
        assert.equal(
            calculateRangedStatusRoll(
                impact,
                100,
                "stun",
            ),

            first,
        );
    }

    assert.ok(first >= 0);
    assert.ok(first < 1);
});


test("different projectiles produce independent probability rolls", () => {
    const rolls = new Set();

    for (let id = 1; id <= 100; id++) {
        rolls.add(
            calculateRangedStatusRoll(
                createImpact(id),
                100,
                "stun",
            ),
        );
    }

    assert.ok(rolls.size > 90);
});


test("stun and slow use independent probability rolls", () => {
    const impact = createImpact();

    assert.notEqual(
        calculateRangedStatusRoll(
            impact,
            100,
            "stun",
        ),

        calculateRangedStatusRoll(
            impact,
            100,
            "slow",
        ),
    );
});


test("ranged stun begins on the next tick", () => {
    const state =
        createMeleeStunState();

    const window =
        tryApplyRangedStatusEffect(
            state,
            createImpact(),
            createPlayers(),
            100,
            TICK_RATE,
            "stun",
        );

    assert.ok(window);

    assert.equal(window.startTick, 101);
    assert.equal(window.untilTick, 131);
    assert.equal(window.immuneUntilTick, 171);

    assert.equal(
        isPlayerStunned(state, "zombie", 100),
        false,
    );

    assert.equal(
        isPlayerStunned(state, "zombie", 101),
        true,
    );
});


test("ranged slow applies the individual duration and recovery", () => {
    const state =
        createMeleeStunState();

    const window =
        tryApplyRangedStatusEffect(
            state,
            createImpact(),
            createPlayers(),
            100,
            TICK_RATE,
            "slow",
        );

    assert.ok(window);

    assert.equal(window.startTick, 101);
    assert.equal(window.untilTick, 161);
    assert.equal(window.immuneUntilTick, 181);

    assert.equal(
        getSlowMovementMultiplier(
            state,
            "zombie",
            101,
        ),
        0.5,
    );

    assert.equal(
        getSlowMovementMultiplier(
            state,
            "zombie",
            161,
        ),
        1,
    );
});


test("additional projectiles cannot refresh an active stun", () => {
    const state =
        createMeleeStunState();

    const players =
        createPlayers();

    const original =
        tryApplyRangedStatusEffect(
            state,
            createImpact(1),
            players,
            100,
            TICK_RATE,
            "stun",
        );

    const repeated =
        tryApplyRangedStatusEffect(
            state,
            createImpact(2),
            players,
            110,
            TICK_RATE,
            "stun",
        );

    assert.equal(repeated, undefined);

    assert.deepEqual(
        getMeleeStunWindow(
            state,
            "zombie",
        ),
        original,
    );
});


test("ranged stun recovery blocks other shooters", () => {
    const state =
        createMeleeStunState();

    const players =
        createPlayers();

    tryApplyRangedStatusEffect(
        state,
        createImpact(1, "alice"),
        players,
        100,
        TICK_RATE,
        "stun",
    );

    assert.equal(
        isPlayerStunProtected(
            state,
            "zombie",
            150,
        ),
        true,
    );

    const repeated =
        tryApplyRangedStatusEffect(
            state,
            createImpact(2, "bob"),
            players,
            150,
            TICK_RATE,
            "stun",
        );

    assert.equal(repeated, undefined);
});


test("ranged stun can reapply after recovery expires", () => {
    const state =
        createMeleeStunState();

    const players =
        createPlayers();

    tryApplyRangedStatusEffect(
        state,
        createImpact(1),
        players,
        100,
        TICK_RATE,
        "stun",
    );

    const repeated =
        tryApplyRangedStatusEffect(
            state,
            createImpact(2),
            players,
            170,
            TICK_RATE,
            "stun",
        );

    assert.ok(repeated);
    assert.equal(repeated.startTick, 171);
});


test("ranged slow recovery prevents reapplication", () => {
    const state =
        createMeleeStunState();

    const players =
        createPlayers();

    tryApplyRangedStatusEffect(
        state,
        createImpact(1),
        players,
        100,
        TICK_RATE,
        "slow",
    );

    assert.equal(
        tryApplyRangedStatusEffect(
            state,
            createImpact(2),
            players,
            170,
            TICK_RATE,
            "slow",
        ),
        undefined,
    );

    const repeated =
        tryApplyRangedStatusEffect(
            state,
            createImpact(3),
            players,
            180,
            TICK_RATE,
            "slow",
        );

    assert.ok(repeated);
    assert.equal(repeated.startTick, 181);
});


test("one projectile can independently apply stun and slow", () => {
    const stun =
        createMeleeStunState();

    const slow =
        createMeleeStunState();

    processRangedStatusImpacts(
        stun,
        slow,
        [createImpact()],
        createPlayers(),
        100,
        TICK_RATE,
        true,
    );

    assert.ok(
        getMeleeStunWindow(
            stun,
            "zombie",
        ),
    );

    assert.ok(
        getMeleeStunWindow(
            slow,
            "zombie",
        ),
    );
});


test("zero chance weapons do not generate status effects", () => {
    const stun =
        createMeleeStunState();

    const slow =
        createMeleeStunState();

    const impact =
        createImpact(
            1,
            "alice",
            "zombie",
            {
                stunChancePercent: 0,
                stunDurationSeconds: 0,

                slowChancePercent: 0,
                slowDurationSeconds: 0,
            },
        );

    processRangedStatusImpacts(
        stun,
        slow,
        [impact],
        createPlayers(),
        100,
        TICK_RATE,
        true,
    );

    assert.deepEqual(stun.windows, {});
    assert.deepEqual(slow.windows, {});
});


test("ranged status effects cannot affect human targets", () => {
    const state =
        createMeleeStunState();

    const result =
        tryApplyRangedStatusEffect(
            state,
            createImpact(
                1,
                "alice",
                "bob",
            ),
            createPlayers(),
            100,
            TICK_RATE,
            "stun",
        );

    assert.equal(result, undefined);
});


test("dead zombies cannot receive ranged status effects", () => {
    const state =
        createMeleeStunState();

    const players =
        createPlayers();

    players.zombie.alive = false;

    assert.equal(
        tryApplyRangedStatusEffect(
            state,
            createImpact(),
            players,
            100,
            TICK_RATE,
            "slow",
        ),
        undefined,
    );
});


test("disabled ranged effects preserve existing state", () => {
    const stun =
        createMeleeStunState();

    const slow =
        createMeleeStunState();

    processRangedStatusImpacts(
        stun,
        slow,
        [createImpact()],
        createPlayers(),
        100,
        TICK_RATE,
        false,
    );

    assert.deepEqual(stun.windows, {});
    assert.deepEqual(slow.windows, {});
});


test("ranged impact ordering remains deterministic", () => {
    const firstStun =
        createMeleeStunState();

    const firstSlow =
        createMeleeStunState();

    const secondStun =
        createMeleeStunState();

    const secondSlow =
        createMeleeStunState();

    const impacts = [
        createImpact(
            1,
            "alice",
            "zombie",
            {
                stunDurationSeconds: 0.5,
                slowDurationSeconds: 1,
            },
        ),

        createImpact(2, "bob"),

        createImpact(3, "alice"),
    ];

    processRangedStatusImpacts(
        firstStun,
        firstSlow,
        impacts,
        createPlayers(),
        100,
        TICK_RATE,
        true,
    );

    processRangedStatusImpacts(
        secondStun,
        secondSlow,
        [...impacts].reverse(),
        createPlayers(),
        100,
        TICK_RATE,
        true,
    );

    assert.deepEqual(
        firstStun,
        secondStun,
    );

    assert.deepEqual(
        firstSlow,
        secondSlow,
    );
});


test("existing projectiles retain effects after shooter disconnects", () => {
    const state =
        createMeleeStunState();

    const players =
        createPlayers();

    delete players.alice;

    const window =
        tryApplyRangedStatusEffect(
            state,
            createImpact(),
            players,
            100,
            TICK_RATE,
            "stun",
        );

    assert.ok(window);
});


test("ranged effect cooldowns survive serialization", () => {
    const state =
        createMeleeStunState();

    const players =
        createPlayers();

    tryApplyRangedStatusEffect(
        state,
        createImpact(1),
        players,
        100,
        TICK_RATE,
        "stun",
    );

    const restored =
        JSON.parse(
            JSON.stringify(state),
        );

    const originalResult =
        tryApplyRangedStatusEffect(
            state,
            createImpact(2),
            players,
            150,
            TICK_RATE,
            "stun",
        );

    const restoredResult =
        tryApplyRangedStatusEffect(
            restored,
            createImpact(2),
            players,
            150,
            TICK_RATE,
            "stun",
        );

    assert.equal(
        originalResult,
        undefined,
    );

    assert.equal(
        restoredResult,
        undefined,
    );

    assert.deepEqual(
        state,
        restored,
    );
});
