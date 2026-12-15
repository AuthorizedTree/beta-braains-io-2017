
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    createMeleeEquipmentState,

    synchronizeAllDevelopmentMeleeEquipment,

    getEquippedMeleeWeapon,

    getEquippedMeleeStatistics,

    clearEquippedMeleeWeapon,
} from "../../src/weapons/melee-equipment-state.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    createMeleeStunState,

    maintainMeleeStunState,

    processMeleeStunContacts,

    calculateDeterministicStunRoll,

    createMeleeStunSnapshot,

    isPlayerStunned,

    clearMeleeStunPlayer,
} from "../../src/combat/melee-stun-state.ts";

import {
    createMeleeSlowState,

    maintainMeleeSlowState,

    processMeleeSlowContacts,

    createMeleeSlowSnapshot,

    isPlayerSlowed,

    getSlowMovementMultiplier,

    clearMeleeSlowPlayer,
} from "../../src/combat/melee-slow-state.ts";

import {
    calculatePlayerVelocityWithKnockback,
} from "../../src/combat/player-knockback.ts";


const TICK_RATE = 20;

const SCALE = 30;

const WEAPON_IDS = [
    "stick",

    "drumstick",

    "crowbar",

    "bat",

    "katana",

    "swordfish",
];


function clone(value) {
    return JSON.parse(
        JSON.stringify(value),
    );
}


function createState() {
    return {
        tick: 0,

        players: {
            alice: createCharacterPlayerState(
                1,
                0,
                "human",
            ),

            bob: createCharacterPlayerState(
                2,
                1,
                "green-zombie",
            ),

            charlie: createCharacterPlayerState(
                3,
                2,
                "human",
            ),
        },

        meleeEquipment:
            createMeleeEquipmentState(),

        meleeStun:
            createMeleeStunState(),

        meleeSlow:
            createMeleeSlowState(),
    };
}


function synchronizeEquipment(
    state,

    enabled = true,

    weaponId = "katana",
) {
    synchronizeAllDevelopmentMeleeEquipment(
        state.meleeEquipment,

        state.players,

        enabled,

        weaponId,
    );
}


function createSnapshot(state) {
    return {
        tick: state.tick,

        players: clone(state.players),

        equipment:
            clone(state.meleeEquipment),

        stun:
            createMeleeStunSnapshot(
                state.meleeStun,
            ),

        slow:
            createMeleeSlowSnapshot(
                state.meleeSlow,
            ),
    };
}


function removePlayer(state, id) {
    clearEquippedMeleeWeapon(
        state.meleeEquipment,
        id,
    );

    clearMeleeStunPlayer(
        state.meleeStun,
        id,
    );

    clearMeleeSlowPlayer(
        state.meleeSlow,
        id,
    );

    delete state.players[id];
}

test("all melee weapon types synchronize independently of player insertion order", () => {
    for (const weaponId of WEAPON_IDS) {
        const first = createState();

        const second = createState();

        second.players =
            Object.fromEntries(
                Object.entries(second.players)
                    .reverse(),
            );

        synchronizeEquipment(
            first,
            true,
            weaponId,
        );

        synchronizeEquipment(
            second,
            true,
            weaponId,
        );

        assert.deepEqual(
            first.meleeEquipment,

            second.meleeEquipment,
        );

        for (const id of [
            "alice",
            "charlie",
        ]) {
            assert.deepEqual(
                getEquippedMeleeStatistics(
                    first.meleeEquipment,
                    id,
                ),

                getEquippedMeleeStatistics(
                    second.meleeEquipment,
                    id,
                ),
            );
        }

        assert.ok(
            getEquippedMeleeWeapon(
                first.meleeEquipment,
                "alice",
            ),
        );

        assert.equal(
            getEquippedMeleeWeapon(
                first.meleeEquipment,
                "bob",
            ),

            undefined,
        );
    }
});

test("repeated synchronization does not reroll individual weapons", () => {
    const state = createState();

    synchronizeEquipment(state);

    const original =
        clone(state.meleeEquipment);

    const originalStatistics =
        getEquippedMeleeStatistics(
            state.meleeEquipment,

            "alice",
        );

    assert.ok(originalStatistics);

    for (let tick = 0; tick < 1000; tick++) {
        state.tick = tick;

        state.players.alice.aim =
            tick * 97 % 65536;

        state.players.alice.move =
            tick % 2 === 0
                ? [1, 0]
                : [0, 1];

        synchronizeEquipment(state);

        assert.deepEqual(
            state.meleeEquipment,

            original,
        );

        assert.deepEqual(
            getEquippedMeleeStatistics(
                state.meleeEquipment,

                "alice",
            ),

            originalStatistics,
        );
    }
});

test("equipment allocation and cleanup replay identically after restoration", () => {
    const original = createState();

    synchronizeEquipment(original);

    const previousWeapon =
        getEquippedMeleeWeapon(
            original.meleeEquipment,

            "charlie",
        );

    assert.ok(previousWeapon);

    const previousInstanceId =
        previousWeapon.instanceId;

    const restored = clone(original);

    function advance(state, tick) {
        state.tick = tick;

        if (tick === 2) {
            state.players.dana =
                createCharacterPlayerState(
                    4,
                    3,
                    "human",
                );
        }

        if (tick === 4) {
            // Simulate an authoritative faction change.
            state.players.alice =
                createCharacterPlayerState(
                    1,
                    0,
                    "green-zombie",
                );
        }

        if (tick === 6) {
            removePlayer(
                state,
                "charlie",
            );
        }

        if (tick === 8) {
            state.players.charlie =
                createCharacterPlayerState(
                    5,
                    2,
                    "human",
                );
        }

        synchronizeEquipment(state);
    }

    for (let tick = 1; tick <= 20; tick++) {
        advance(original, tick);

        advance(restored, tick);

        assert.deepEqual(
            createSnapshot(original),

            createSnapshot(restored),

            `State mismatch at tick ${tick}`,
        );
    }

    assert.equal(
        getEquippedMeleeWeapon(
            original.meleeEquipment,
            "alice",
        ),

        undefined,
    );

    const replacement =
        getEquippedMeleeWeapon(
            original.meleeEquipment,
            "charlie",
        );

    assert.ok(replacement);

    assert.ok(
        replacement.instanceId >
        previousInstanceId,
    );
});

function findDualEffectWeapon() {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                1,

                "katana",

                seed,
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        if (
            statistics.stunChancePercent > 0 &&

            statistics.slowChancePercent > 0 &&

            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    "stunDuration",
            ) &&

            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    "slowDuration",
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        "No dual-effect melee weapon found",
    );
}


function createEffectContact(state) {
    const weapon =
        getEquippedMeleeWeapon(
            state.meleeEquipment,

            "alice",
        );

    assert.ok(weapon);

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    return {
        attackerId: "alice",

        targetId: "bob",

        instanceId:
            weapon.instanceId,

        seed:
            weapon.seed,

        chancePercent:
            statistics.stunChancePercent,

        durationSeconds:
            statistics.stunDurationSeconds,

        slowChancePercent:
            statistics.slowChancePercent,

        slowDurationSeconds:
            statistics.slowDurationSeconds,
    };
}


function findSuccessfulDualEffectTick(contact) {
    for (let tick = 0; tick < 100000; tick++) {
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

        if (
            stunRoll <
                contact.chancePercent / 100 &&

            slowRoll <
                contact.slowChancePercent / 100
        ) {
            return tick;
        }
    }

    throw new Error(
        "No successful dual-effect tick found",
    );
}

function advanceEffects(
    state,

    touching,
) {
    const tick = state.tick;

    synchronizeEquipment(state);

    maintainMeleeStunState(
        state.meleeStun,

        state.players,

        tick,

        true,
    );

    maintainMeleeSlowState(
        state.meleeSlow,

        state.players,

        tick,

        true,
    );

    const zombie =
        state.players.bob;

    zombie.move = [1, 0];

    const stunned =
        isPlayerStunned(
            state.meleeStun,

            "bob",

            tick,
        );

    const multiplier =
        stunned
            ? 0
            : getSlowMovementMultiplier(
                state.meleeSlow,

                "bob",

                tick,
            );

    const velocity =
        calculatePlayerVelocityWithKnockback(
            zombie,

            SCALE,

            {},

            true,

            0,

            multiplier,
        );

    const contacts =
        touching
            ? [createEffectContact(state)]
            : [];

    const stuns =
        processMeleeStunContacts(
            state.meleeStun,

            contacts,

            state.players,

            tick,

            TICK_RATE,

            true,
        );

    const slows =
        processMeleeSlowContacts(
            state.meleeSlow,

            contacts,

            state.players,

            tick,

            TICK_RATE,

            true,
        );

    state.tick++;

    return {
        velocity,

        multiplier,

        stunActivations:
            stuns.length,

        slowActivations:
            slows.length,

        snapshot:
            createSnapshot(state),
    };
}

test("generated stun and slow effects replay identically from multiple snapshots", () => {
    const original = createState();

    original.meleeEquipment.equipped[
        "player:alice"
    ] = findDualEffectWeapon();

    original.meleeEquipment.nextInstanceId = 2;

    synchronizeEquipment(original);

    const contact =
        createEffectContact(original);

    const successfulTick =
        findSuccessfulDualEffectTick(
            contact,
        );

    original.tick = successfulTick;

    // Save a checkpoint before activation.
    const beforeContact = clone(original);

    const expected = [];

    let duringEffect;

    for (let index = 0; index < 100; index++) {
        const result =
            advanceEffects(
                original,

                true,
            );

        expected.push(result);

        // Save another checkpoint while
        // the generated effects are active.
        if (index === 4) {
            duringEffect = clone(original);

            assert.equal(
                isPlayerStunned(
                    original.meleeStun,
                    "bob",
                    original.tick,
                ),

                true,
            );

            assert.equal(
                isPlayerSlowed(
                    original.meleeSlow,
                    "bob",
                    original.tick,
                ),

                true,
            );
        }
    }

    assert.equal(
        expected[0].stunActivations,
        1,
    );

    assert.equal(
        expected[0].slowActivations,
        1,
    );

    assert.equal(
        expected.reduce(
            (total, result) =>
                total + result.stunActivations,
            0,
        ),

        1,
    );

    assert.equal(
        expected.reduce(
            (total, result) =>
                total + result.slowActivations,
            0,
        ),

        1,
    );

    // Restore the state before contact.
    for (let index = 0; index < 100; index++) {
        assert.deepEqual(
            advanceEffects(
                beforeContact,
                true,
            ),

            expected[index],

            `Pre-contact replay mismatch at ${index}`,
        );
    }

    // Restore the state during active effects.
    for (let index = 5; index < 100; index++) {
        assert.deepEqual(
            advanceEffects(
                duringEffect,
                true,
            ),

            expected[index],

            `Active-effect replay mismatch at ${index}`,
        );
    }

    assert.equal(
        expected.at(-1).multiplier,
        1,
    );
});

test("simultaneous melee contacts produce deterministic effect ordering", () => {
    const first = createState();

    const second = createState();

    synchronizeEquipment(first);

    synchronizeEquipment(second);

    const aliceContact = {
        ...createEffectContact(first),

        chancePercent: 100,

        durationSeconds: 0.75,

        slowChancePercent: 100,

        slowDurationSeconds: 1.5,
    };

    const charlieWeapon =
        getEquippedMeleeWeapon(
            first.meleeEquipment,

            "charlie",
        );

    assert.ok(charlieWeapon);

    const charlieContact = {
        attackerId: "charlie",

        targetId: "bob",

        instanceId:
            charlieWeapon.instanceId,

        seed:
            charlieWeapon.seed,

        chancePercent: 100,

        durationSeconds: 1.25,

        slowChancePercent: 100,

        slowDurationSeconds: 2.5,
    };

    const contacts = [
        aliceContact,

        charlieContact,
    ];

    const reversed = [
        charlieContact,

        aliceContact,
    ];

    for (const [state, events] of [
        [first, contacts],

        [second, reversed],
    ]) {
        const stuns =
            processMeleeStunContacts(
                state.meleeStun,

                events,

                state.players,

                100,

                TICK_RATE,

                true,
            );

        const slows =
            processMeleeSlowContacts(
                state.meleeSlow,

                events,

                state.players,

                100,

                TICK_RATE,

                true,
            );

        assert.equal(stuns.length, 1);

        assert.equal(slows.length, 1);
    }

    assert.deepEqual(
        createSnapshot(first),

        createSnapshot(second),
    );
});

test("disabling melee gameplay clears synchronized weapon and effect state", () => {
    const original = createState();

    synchronizeEquipment(original);

    const contact = {
        ...createEffectContact(original),

        chancePercent: 100,

        durationSeconds: 1.25,

        slowChancePercent: 100,

        slowDurationSeconds: 2.5,
    };

    processMeleeStunContacts(
        original.meleeStun,

        [contact],

        original.players,

        100,

        TICK_RATE,

        true,
    );

    processMeleeSlowContacts(
        original.meleeSlow,

        [contact],

        original.players,

        100,

        TICK_RATE,

        true,
    );

    const restored = clone(original);

    for (const state of [
        original,
        restored,
    ]) {
        synchronizeEquipment(
            state,

            false,
        );

        maintainMeleeStunState(
            state.meleeStun,

            state.players,

            101,

            false,
        );

        maintainMeleeSlowState(
            state.meleeSlow,

            state.players,

            101,

            false,
        );

        assert.equal(
            Object.keys(
                state.meleeEquipment.equipped,
            ).length,

            0,
        );

        assert.deepEqual(
            createMeleeStunSnapshot(
                state.meleeStun,
            ),

            {
                activeContacts: [],
                windows: [],
            },
        );

        assert.deepEqual(
            createMeleeSlowSnapshot(
                state.meleeSlow,
            ),

            {
                activeContacts: [],
                windows: [],
            },
        );
    }

    assert.deepEqual(
        createSnapshot(original),

        createSnapshot(restored),
    );
});
