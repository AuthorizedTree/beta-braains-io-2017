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
} from "../../src/weapons/melee-equipment-state.ts";

import {
    createRangedEquipmentState,
    synchronizeAllDevelopmentRangedEquipment,
    getEquippedRangedWeapon,
    getEquippedRangedStatistics,
} from "../../src/weapons/ranged-equipment-state.ts";

import {
    synchronizeIndividualRangedAmmunition,
    getPlayerRangedAmmunition,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    resolveEquippedWeaponResourceBonuses,
} from "../../src/weapons/equipped-weapon-resource-bonuses.ts";

import {
    createMeleeStunState,
    maintainMeleeStunState,
    processMeleeStunContacts,
    getMeleeStunWindow,
    isPlayerStunned,
    isPlayerStunProtected,
    clearMeleeStunPlayer,
} from "../../src/combat/melee-stun-state.ts";

import {
    processMeleeSlowContacts,
    getSlowMovementMultiplier,
} from "../../src/combat/melee-slow-state.ts";

import {
    processRangedStatusImpacts,
} from "../../src/combat/ranged-status-effects.ts";

import {
    createWeaponInspectionSnapshot,
} from "../../src/weapons/weapon-inspection.ts";

import {
    createIndividualRangedHudSnapshot,
} from "../../src/weapons/individual-ranged-hud.ts";

const TICK_RATE = 20;

const REGRESSION_TICKS = 1000;


function createPlayers() {
    return {
        alice:
            createCharacterPlayerState(
                1,

                0,

                "human",
            ),

        bob:
            createCharacterPlayerState(
                2,

                0,

                "human",
            ),

        zombie:
            createCharacterPlayerState(
                3,

                0,

                "green-zombie",
            ),
    };
}


function createFixture() {
    return {
        tick: 0,

        players:
            createPlayers(),

        meleeEquipment:
            createMeleeEquipmentState(),

        rangedEquipment:
            createRangedEquipmentState(),

        ammunition: {},

        stun:
            createMeleeStunState(),

        slow:
            createMeleeStunState(),
    };
}


function synchronizeEquipment(
    state,

    enabled = true,
) {
    const meleePlayers = {};

    const rangedPlayers = {};


    if (state.players.alice) {
        meleePlayers.alice =
            state.players.alice;
    }

    if (state.players.bob) {
        rangedPlayers.bob =
            state.players.bob;
    }


    // Allocate melee equipment first.
    synchronizeAllDevelopmentMeleeEquipment(
        state.meleeEquipment,

        meleePlayers,

        enabled,

        "katana",
    );


    // Ranged equipment uses the same
    // authoritative instance allocator.
    synchronizeAllDevelopmentRangedEquipment(
        state.rangedEquipment,

        state.meleeEquipment,

        rangedPlayers,

        enabled,

        "uzi",
    );


    if (state.players.bob) {
        synchronizeIndividualRangedAmmunition(
            state.ammunition,

            state.players.bob,

            enabled,

            getEquippedRangedWeapon(
                state.rangedEquipment,

                "bob",
            ),
        );
    }
}


test("melee and ranged weapons share a unique instance allocator", () => {
    const state =
        createFixture();

    synchronizeEquipment(state);


    const melee =
        getEquippedMeleeWeapon(
            state.meleeEquipment,

            "alice",
        );

    const ranged =
        getEquippedRangedWeapon(
            state.rangedEquipment,

            "bob",
        );


    assert.ok(melee);
    assert.ok(ranged);

    assert.equal(
        melee.weaponId,

        "katana",
    );

    assert.equal(
        ranged.weaponId,

        "uzi",
    );

    assert.notEqual(
        melee.instanceId,

        ranged.instanceId,
    );

    assert.ok(
        state.meleeEquipment.nextInstanceId >

        Math.max(
            melee.instanceId,

            ranged.instanceId,
        ),
    );
});


test("combined equipment synchronization preserves existing weapon instances", () => {
    const state =
        createFixture();

    synchronizeEquipment(state);


    const initialMelee =
        structuredClone(
            state.meleeEquipment,
        );

    const initialRanged =
        structuredClone(
            state.rangedEquipment,
        );

    const ammunition =
        getPlayerRangedAmmunition(
            state.ammunition,

            state.players.bob.body,
        );

    assert.ok(ammunition);

    // Simulate ammunition already consumed.
    ammunition.loadedAmmo =
        Math.max(
            0,

            ammunition.loadedAmmo - 3,
        );

    const initialAmmunition =
        structuredClone(
            state.ammunition,
        );


    for (
        let tick = 0;

        tick < REGRESSION_TICKS;

        tick++
    ) {
        synchronizeEquipment(state);
    }


    assert.deepEqual(
        state.meleeEquipment,

        initialMelee,
    );

    assert.deepEqual(
        state.rangedEquipment,

        initialRanged,
    );

    assert.deepEqual(
        state.ammunition,

        initialAmmunition,
    );
});


test("melee and ranged resource bonuses remain independent and cannot stack", () => {
    const state =
        createFixture();

    synchronizeEquipment(state);


    const melee =
        getEquippedMeleeStatistics(
            state.meleeEquipment,

            "alice",
        );

    const ranged =
        getEquippedRangedStatistics(
            state.rangedEquipment,

            "bob",
        );

    assert.ok(melee);
    assert.ok(ranged);


    const aliceBonuses =
        resolveEquippedWeaponResourceBonuses(
            state.players.alice,

            melee,

            undefined,
        );

    const bobBonuses =
        resolveEquippedWeaponResourceBonuses(
            state.players.bob,

            undefined,

            ranged,
        );


    assert.equal(
        aliceBonuses.speedBonus,

        melee.speedBonus,
    );

    assert.equal(
        aliceBonuses.staminaBonus,

        melee.staminaBonus,
    );

    assert.equal(
        bobBonuses.speedBonus,

        ranged.speedBonus,
    );

    assert.equal(
        bobBonuses.staminaBonus,

        ranged.staminaBonus,
    );


    // Ambiguous simultaneous equipment must
    // not provide stacked resource bonuses.
    const ambiguous =
        resolveEquippedWeaponResourceBonuses(
            state.players.alice,

            melee,

            ranged,
        );

    assert.equal(
        ambiguous.speedBonus,

        0,
    );

    assert.equal(
        ambiguous.staminaBonus,

        0,
    );


    // Zombies cannot retain human weapon bonuses.
    const zombieBonuses =
        resolveEquippedWeaponResourceBonuses(
            state.players.zombie,

            melee,

            undefined,
        );

    assert.equal(
        zombieBonuses.speedBonus,

        0,
    );

    assert.equal(
        zombieBonuses.staminaBonus,

        0,
    );
});

function createMeleeContact(
    overrides = {},
) {
    return {
        attackerId: "alice",

        targetId: "zombie",

        instanceId: 1,

        seed: 12345,

        chancePercent: 100,

        durationSeconds: 1.5,

        slowChancePercent: 100,

        slowDurationSeconds: 3,

        ...overrides,
    };
}
function createRangedImpact(
    projectileId = 1,

    overrides = {},
) {
    return {
        projectileId,

        ownerId: "bob",

        targetId: "zombie",

        effects: {
            instanceId: 2,

            seed: 54321,

            stunChancePercent: 100,

            stunDurationSeconds: 1.5,

            slowChancePercent: 100,

            slowDurationSeconds: 3,

            ...overrides,
        },
    };
}

function processMelee(
    state,

    completedTick,

    contacts,
) {
    processMeleeStunContacts(
        state.stun,

        contacts,

        state.players,

        completedTick,

        TICK_RATE,

        true,
    );

    processMeleeSlowContacts(
        state.slow,

        contacts,

        state.players,

        completedTick,

        TICK_RATE,

        true,
    );
}


function processRanged(
    state,

    completedTick,

    impacts,
) {
    processRangedStatusImpacts(
        state.stun,

        state.slow,

        impacts,

        state.players,

        completedTick,

        TICK_RATE,

        true,
    );
}


function getEffectWindows(state) {
    return {
        stun:
            getMeleeStunWindow(
                state.stun,

                "zombie",
            ),

        slow:
            getMeleeStunWindow(
                state.slow,

                "zombie",
            ),
    };
}


test("ranged impacts cannot bypass active melee effects or recovery", () => {
    const state =
        createFixture();


    processMelee(
        state,

        100,

        [createMeleeContact()],
    );


    const original =
        structuredClone(
            getEffectWindows(state),
        );

    assert.ok(original.stun);
    assert.ok(original.slow);

    assert.equal(
        original.stun.startTick,

        101,
    );

    assert.equal(
        original.stun.untilTick,

        131,
    );

    assert.equal(
        original.stun.immuneUntilTick,

        141,
    );

    assert.equal(
        original.slow.untilTick,

        161,
    );

    assert.equal(
        original.slow.immuneUntilTick,

        171,
    );


    // Both melee effects remain active.
    processRanged(
        state,

        110,

        [createRangedImpact(1)],
    );

    assert.deepEqual(
        getEffectWindows(state),

        original,
    );


    // Stun is now in recovery.
    // Slow remains active.
    processRanged(
        state,

        135,

        [createRangedImpact(2)],
    );

    assert.deepEqual(
        getEffectWindows(state),

        original,
    );


    // Verify slow recovery independently.
    processRanged(
        state,

        165,

        [
            createRangedImpact(
                3,

                {
                    stunChancePercent: 0,

                    stunDurationSeconds: 0,
                },
            ),
        ],
    );

    assert.deepEqual(
        getEffectWindows(state),

        original,
    );
});


test("melee contacts cannot bypass ranged status effect recovery", () => {
    const state =
        createFixture();


    processRanged(
        state,

        100,

        [createRangedImpact()],
    );


    const original =
        structuredClone(
            getEffectWindows(state),
        );

    assert.ok(original.stun);
    assert.ok(original.slow);

    assert.equal(
        original.stun.immuneUntilTick,

        171,
    );

    assert.equal(
        original.slow.immuneUntilTick,

        181,
    );


    // Melee contact during ranged stun recovery
    // and the active slow effect.
    processMelee(
        state,

        140,

        [createMeleeContact()],
    );

    assert.deepEqual(
        getEffectWindows(state),

        original,
    );


    // Separate the weapon from the target.
    processMelee(
        state,

        141,

        [],
    );


    // Establish a new contact before both
    // recovery periods have expired.
    processMelee(
        state,

        165,

        [createMeleeContact()],
    );

    assert.deepEqual(
        getEffectWindows(state),

        original,
    );


    // Release contact again.
    processMelee(
        state,

        166,

        [],
    );


    // Both recovery windows have expired.
    processMelee(
        state,

        180,

        [createMeleeContact()],
    );


    const updated =
        getEffectWindows(state);

    assert.ok(updated.stun);
    assert.ok(updated.slow);

    assert.equal(
        updated.stun.startTick,

        181,
    );

    assert.equal(
        updated.slow.startTick,

        181,
    );
});


test("stun recovery does not prevent an independent slow effect", () => {
    const state =
        createFixture();


    // Apply ranged stun without slow.
    processRanged(
        state,

        100,

        [
            createRangedImpact(
                1,

                {
                    slowChancePercent: 0,

                    slowDurationSeconds: 0,
                },
            ),
        ],
    );


    const originalStun =
        structuredClone(
            getMeleeStunWindow(
                state.stun,

                "zombie",
            ),
        );


    assert.ok(originalStun);

    assert.equal(
        getMeleeStunWindow(
            state.slow,

            "zombie",
        ),

        undefined,
    );


    // Apply melee slow while ranged stun
    // recovery is still active.
    processMelee(
        state,

        140,

        [
            createMeleeContact({
                chancePercent: 0,

                durationSeconds: 0,
            }),
        ],
    );


    assert.deepEqual(
        getMeleeStunWindow(
            state.stun,

            "zombie",
        ),

        originalStun,
    );


    assert.ok(
        getMeleeStunWindow(
            state.slow,

            "zombie",
        ),
    );
});


test("same-tick melee and ranged impacts preserve deterministic processing priority", () => {
    const state =
        createFixture();


    processMelee(
        state,

        100,

        [
            createMeleeContact({
                durationSeconds: 0.5,

                slowDurationSeconds: 1,
            }),
        ],
    );


    const original =
        structuredClone(
            getEffectWindows(state),
        );


    processRanged(
        state,

        100,

        [createRangedImpact()],
    );


    assert.deepEqual(
        getEffectWindows(state),

        original,
    );


    assert.equal(
        original.stun.untilTick,

        111,
    );

    assert.equal(
        original.slow.untilTick,

        121,
    );
});


test("stun takes priority over slow without multiplying movement restrictions", () => {
    const state =
        createFixture();


    processRanged(
        state,

        100,

        [createRangedImpact()],
    );


    function movementMultiplier(tick) {
        const stunned =
            isPlayerStunned(
                state.stun,

                "zombie",

                tick,
            );

        const slowed =
            getSlowMovementMultiplier(
                state.slow,

                "zombie",

                tick,
            );

        return stunned
            ? 0
            : slowed;
    }


    // Effects begin on the next tick.
    assert.equal(
        movementMultiplier(100),

        1,
    );

    // Stun and slow are simultaneously active.
    assert.equal(
        movementMultiplier(101),

        0,
    );

    // Stun expires, but slow remains active.
    assert.equal(
        movementMultiplier(131),

        0.5,
    );

    // Both movement restrictions have expired.
    assert.equal(
        movementMultiplier(161),

        1,
    );


    // Recovery still exists even though
    // voluntary movement has returned.
    assert.equal(
        isPlayerStunProtected(
            state.stun,

            "zombie",

            165,
        ),

        true,
    );
});


test("shared maintenance preserves ranged effects without active melee contacts", () => {
    const state =
        createFixture();


    processRanged(
        state,

        100,

        [createRangedImpact()],
    );


    const original =
        structuredClone(
            getEffectWindows(state),
        );


    for (
        let tick = 101;

        tick < 131;

        tick++
    ) {
        // Ranged effects remain enabled,
        // even though melee is disabled.
        maintainMeleeStunState(
            state.stun,

            state.players,

            tick,

            true,
        );

        maintainMeleeStunState(
            state.slow,

            state.players,

            tick,

            true,
        );

        // No melee contact processing.
        state.stun.activeContacts = [];
        state.slow.activeContacts = [];

        assert.deepEqual(
            getEffectWindows(state),

            original,
        );
    }
});


test("infection removes ranged equipment without modifying another player's melee weapon", () => {
    const state =
        createFixture();

    synchronizeEquipment(state);


    const originalMelee =
        structuredClone(
            getEquippedMeleeWeapon(
                state.meleeEquipment,

                "alice",
            ),
        );


    assert.ok(
        getEquippedRangedWeapon(
            state.rangedEquipment,

            "bob",
        ),
    );


    state.players.bob.faction =
        "zombie";


    synchronizeEquipment(state);


    assert.equal(
        getEquippedRangedWeapon(
            state.rangedEquipment,

            "bob",
        ),

        undefined,
    );


    assert.equal(
        getPlayerRangedAmmunition(
            state.ammunition,

            state.players.bob.body,
        ),

        undefined,
    );


    assert.deepEqual(
        getEquippedMeleeWeapon(
            state.meleeEquipment,

            "alice",
        ),

        originalMelee,
    );
});


test("disconnecting an attacker preserves existing effects on other players", () => {
    const state =
        createFixture();


    processMelee(
        state,

        100,

        [createMeleeContact()],
    );


    const original =
        structuredClone(
            getEffectWindows(state),
        );


    delete state.players.alice;


    clearMeleeStunPlayer(
        state.stun,

        "alice",
    );

    clearMeleeStunPlayer(
        state.slow,

        "alice",
    );


    assert.deepEqual(
        getEffectWindows(state),

        original,
    );


    // Disconnect the affected zombie.
    delete state.players.zombie;


    clearMeleeStunPlayer(
        state.stun,

        "zombie",
    );

    clearMeleeStunPlayer(
        state.slow,

        "zombie",
    );


    assert.deepEqual(
        state.stun.windows,

        {},
    );

    assert.deepEqual(
        state.slow.windows,

        {},
    );
});

test("melee inspection and ranged inspection preserve independent weapon identities", () => {
    const state =
        createFixture();

    synchronizeEquipment(state);


    const melee =
        getEquippedMeleeWeapon(
            state.meleeEquipment,

            "alice",
        );

    const ranged =
        getEquippedRangedWeapon(
            state.rangedEquipment,

            "bob",
        );


    const meleeInspection =
        createWeaponInspectionSnapshot(
            melee,
        );

    const rangedInspection =
        createWeaponInspectionSnapshot(
            ranged,
        );


    const rangedHud =
        createIndividualRangedHudSnapshot(
            state.players.bob,

            ranged,

            getPlayerRangedAmmunition(
                state.ammunition,

                state.players.bob.body,
            ),

            state.tick,

            TICK_RATE,

            true,
        );


    assert.equal(
        meleeInspection.category,

        "melee",
    );

    assert.equal(
        rangedInspection.category,

        "ranged",
    );

    assert.notEqual(
        meleeInspection.instanceId,

        rangedInspection.instanceId,
    );

    assert.ok(rangedHud);

    assert.equal(
        rangedHud.instanceId,

        rangedInspection.instanceId,
    );

    assert.equal(
        rangedHud.rarity,

        rangedInspection.rarity,
    );


    const magazine =
        rangedInspection.rows.find(
            row => row.id === "magazine",
        );

    assert.ok(magazine);

    assert.equal(
        rangedHud.magazineCapacity,

        magazine.value,
    );
});

function runCombinedTick(state) {
    synchronizeEquipment(state);


    maintainMeleeStunState(
        state.stun,

        state.players,

        state.tick,

        true,
    );

    maintainMeleeStunState(
        state.slow,

        state.players,

        state.tick,

        true,
    );


    const meleeContacts =
        state.tick % 30 < 5

            ? [
                createMeleeContact({
                    chancePercent: 10,

                    slowChancePercent: 10,
                }),
            ]

            : [];


    const rangedImpacts =
        state.tick % 3 === 0

            ? [
                createRangedImpact(
                    state.tick + 1,

                    {
                        stunChancePercent: 10,

                        slowChancePercent: 10,
                    },
                ),
            ]

            : [];


    processMelee(
        state,

        state.tick,

        meleeContacts,
    );


    processRanged(
        state,

        state.tick,

        rangedImpacts,
    );


    state.tick++;
}

test("combined melee and ranged state survives deterministic serialization and replay", () => {
    const original =
        createFixture();


    for (
        let tick = 0;

        tick < 200;

        tick++
    ) {
        runCombinedTick(original);
    }


    const restored =
        JSON.parse(
            JSON.stringify(original),
        );


    assert.deepEqual(
        restored,

        original,
    );


    let observedStun = false;

    let observedSlow = false;


    for (
        let tick = 200;

        tick < REGRESSION_TICKS;

        tick++
    ) {
        runCombinedTick(original);

        runCombinedTick(restored);


        assert.deepEqual(
            restored,

            original,

            `Combined state mismatch at tick ${original.tick}`,
        );


        if (
            isPlayerStunned(
                original.stun,

                "zombie",

                original.tick,
            )
        ) {
            observedStun = true;
        }


        if (
            getSlowMovementMultiplier(
                original.slow,

                "zombie",

                original.tick,
            ) < 1
        ) {
            observedSlow = true;
        }
    }


    assert.ok(
        observedStun,

        "Replay did not exercise any active stun",
    );

    assert.ok(
        observedSlow,

        "Replay did not exercise any active slow",
    );
});

test("combined weapon processing remains independent of player insertion order", () => {
    const first =
        createFixture();

    const second =
        structuredClone(first);


    second.players =
        Object.fromEntries(
            Object.entries(
                second.players,
            ).reverse(),
        );


    for (
        let tick = 0;

        tick < REGRESSION_TICKS;

        tick++
    ) {
        runCombinedTick(first);

        runCombinedTick(second);


        assert.deepEqual(
            first,

            second,

            `Insertion-order mismatch at tick ${tick}`,
        );
    }
});
