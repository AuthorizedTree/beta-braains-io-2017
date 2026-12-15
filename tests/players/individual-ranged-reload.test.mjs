
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    synchronizeRangedAmmunition,

    synchronizeIndividualRangedAmmunition,

    getPlayerRangedAmmunition,

    createRangedAmmunitionSnapshot,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    calculateIndividualReloadTicks,
} from "../../src/weapons/individual-reload-timing.ts";

import {
    processManualRangedReloadPress,

    completeRangedReload,
} from "../../src/weapons/ranged-reload.ts";


const TICK_RATE = 20;

const START_TICK = 100;


function findReloadWeapon(
    rarity,

    instanceId = 1,
) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                instanceId,

                "minigun",

                seed,
            );

        if (
            weapon.rarity === rarity &&

            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    "reload",
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        `Reload weapon not found: ${rarity}`,
    );
}


function createFixture(weapon) {
    const fixture = {
        state: {},

        reloadPresses: {},

        player:
            createCharacterPlayerState(
                42,

                0,

                "human",
            ),
    };

    synchronizeIndividualRangedAmmunition(
        fixture.state,

        fixture.player,

        true,

        weapon,
    );

    return fixture;
}


function getAmmo(fixture) {
    const ammunition =
        getPlayerRangedAmmunition(
            fixture.state,

            fixture.player.body,
        );

    assert.ok(ammunition);

    return ammunition;
}


function requestReload(
    fixture,

    tick = START_TICK,

    press = 1,
) {
    return processManualRangedReloadPress(
        fixture.state,

        fixture.reloadPresses,

        fixture.player,

        press,

        tick,

        TICK_RATE,

        true,
    );
}


function prepareReload(fixture) {
    const ammunition = getAmmo(fixture);

    ammunition.loadedAmmo = 0;

    ammunition.reserveAmmo =
        ammunition.magazineCapacity + 10;

    return ammunition;
}


test("individual reload duration converts into simulation ticks", () => {
    assert.equal(
        calculateIndividualReloadTicks(
            4.5,
            20,
        ),
        90,
    );

    assert.equal(
        calculateIndividualReloadTicks(
            3.6,
            20,
        ),
        72,
    );

    assert.equal(
        calculateIndividualReloadTicks(
            3.375,
            20,
        ),
        68,
    );

    assert.equal(
        calculateIndividualReloadTicks(
            0.01,
            20,
        ),
        1,
    );
});


test("invalid individual reload durations are rejected", () => {
    for (const duration of [
        0,
        -1,
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () =>
                calculateIndividualReloadTicks(
                    duration,
                    20,
                ),

            RangeError,
        );
    }
});


test("invalid individual reload tick rates are rejected", () => {
    for (const tickRate of [
        0,
        -1,
        1.5,
        NaN,
        Infinity,
    ]) {
        assert.throws(
            () =>
                calculateIndividualReloadTicks(
                    4.5,
                    tickRate,
                ),

            RangeError,
        );
    }
});


test("individual ammunition stores the generated reload duration", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findReloadWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        assert.equal(
            getAmmo(fixture)
                .instanceReloadSeconds,

            statistics.reloadSeconds,
        );
    }
});


test("manual reload uses individual duration for every modified rarity", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findReloadWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const ammunition =
            prepareReload(fixture);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        const expectedTicks =
            Math.max(
                1,

                Math.ceil(
                    statistics.reloadSeconds *
                    TICK_RATE,
                ),
            );

        requestReload(fixture);

        assert.equal(
            ammunition.reloadStartedTick,

            START_TICK,
        );

        assert.equal(
            ammunition.reloadUntilTick,

            START_TICK + expectedTicks,
        );
    }
});


test("Normal individual weapons preserve legacy reload timing", () => {
    const weapon =
        createWeaponInstance(
            1,

            "minigun",

            0,
        );

    assert.equal(
        weapon.rarity,
        "normal",
    );

    const individual =
        createFixture(weapon);

    const legacy = {
        state: {},

        reloadPresses: {},

        player:
            createCharacterPlayerState(
                42,
                0,
                "human",
            ),
    };

    synchronizeRangedAmmunition(
        legacy.state,

        legacy.player,

        true,

        "minigun",
    );

    const individualAmmo =
        prepareReload(individual);

    const legacyAmmo =
        prepareReload(legacy);

    requestReload(individual);

    requestReload(legacy);

    assert.equal(
        individualAmmo.reloadUntilTick,

        legacyAmmo.reloadUntilTick,
    );
});


test("individual reload cannot complete before its deadline", () => {
    const weapon =
        findReloadWeapon("legendary");

    const fixture =
        createFixture(weapon);

    const ammunition =
        prepareReload(fixture);

    requestReload(fixture);

    const deadline =
        ammunition.reloadUntilTick;

    assert.ok(
        deadline > START_TICK,
    );

    const originalReserve =
        ammunition.reserveAmmo;

    completeRangedReload(
        ammunition,

        deadline - 1,
    );

    assert.equal(
        ammunition.loadedAmmo,
        0,
    );

    assert.equal(
        ammunition.reserveAmmo,

        originalReserve,
    );
});


test("individual reload completes at its deadline and conserves ammunition", () => {
    const weapon =
        findReloadWeapon("legendary");

    const fixture =
        createFixture(weapon);

    const ammunition =
        prepareReload(fixture);

    requestReload(fixture);

    const total =
        ammunition.loadedAmmo +
        ammunition.reserveAmmo;

    completeRangedReload(
        ammunition,

        ammunition.reloadUntilTick,
    );

    assert.equal(
        ammunition.loadedAmmo,

        ammunition.magazineCapacity,
    );

    assert.equal(
        ammunition.reserveAmmo,
        10,
    );

    assert.equal(
        ammunition.loadedAmmo +
        ammunition.reserveAmmo,

        total,
    );
});


test("equipment synchronization does not restart individual reloads", () => {
    const weapon =
        findReloadWeapon("rare");

    const fixture =
        createFixture(weapon);

    const ammunition =
        prepareReload(fixture);

    requestReload(fixture);

    const expected =
        structuredClone(ammunition);

    for (let tick = 0; tick < 100; tick++) {
        synchronizeIndividualRangedAmmunition(
            fixture.state,

            fixture.player,

            true,

            weapon,
        );

        assert.deepEqual(
            getAmmo(fixture),

            expected,
        );
    }
});


test("repeated manual reload requests preserve the active deadline", () => {
    const weapon =
        findReloadWeapon("special");

    const fixture =
        createFixture(weapon);

    const ammunition =
        prepareReload(fixture);

    requestReload(fixture);

    const deadline =
        ammunition.reloadUntilTick;

    requestReload(
        fixture,

        START_TICK + 1,

        2,
    );

    assert.equal(
        ammunition.reloadUntilTick,

        deadline,
    );
});


test("individual reload state survives serialization and replay", () => {
    const weapon =
        findReloadWeapon("legendary");

    const original =
        createFixture(weapon);

    prepareReload(original);

    requestReload(original);

    const restored =
        JSON.parse(
            JSON.stringify(original),
        );

    const deadline =
        getAmmo(original)
            .reloadUntilTick;

    for (
        let tick = START_TICK;
        tick <= deadline + 1;
        tick++
    ) {
        for (const fixture of [
            original,
            restored,
        ]) {
            synchronizeIndividualRangedAmmunition(
                fixture.state,

                fixture.player,

                true,

                weapon,
            );

            completeRangedReload(
                getAmmo(fixture),

                tick,
            );
        }

        assert.deepEqual(
            original.state,

            restored.state,
        );
    }

    assert.deepEqual(
        createRangedAmmunitionSnapshot(
            original.state,
        ),

        createRangedAmmunitionSnapshot(
            restored.state,
        ),
    );
});


test("individual reload duration appears in ammunition snapshots", () => {
    const weapon =
        findReloadWeapon("rare");

    const fixture =
        createFixture(weapon);

    const snapshot =
        createRangedAmmunitionSnapshot(
            fixture.state,
        );

    const expected =
        getAmmo(fixture)
            .instanceReloadSeconds;

    assert.ok(
        JSON.stringify(snapshot)
            .includes(
                `"instanceReloadSeconds":${expected}`,
            ),
    );
});
