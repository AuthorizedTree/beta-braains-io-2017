
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    MAX_WEAPON_STAMINA_BONUS,

    clampWeaponStaminaBonus,

    calculateMaximumStamina,

    getBaseStaminaCapacity,

    getPlayerStaminaCapacity,

    clampCurrentStamina,

    synchronizePlayerStamina,

    createPlayerStaminaSnapshot,
} from "../../src/players/player-stamina.ts";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    createMeleeEquipmentState,

    getEquippedMeleeStatistics,

    clearEquippedMeleeWeapon,
} from "../../src/weapons/melee-equipment-state.ts";

function createHuman() {
    return createCharacterPlayerState(
        42,

        0,

        "human",
    );
}

test("current weapon stamina bonus limit is thirty", () => {
    assert.equal(
        MAX_WEAPON_STAMINA_BONUS,

        30,
    );
});

test("weapon stamina bonuses are bounded correctly", () => {
    assert.equal(
        clampWeaponStaminaBonus(-10),

        0,
    );

    assert.equal(
        clampWeaponStaminaBonus(23),

        23,
    );

    assert.equal(
        clampWeaponStaminaBonus(30),

        30,
    );

    assert.equal(
        clampWeaponStaminaBonus(100),

        30,
    );
});

test("invalid weapon stamina bonuses are rejected", () => {
    for (const value of [
        NaN,
        Infinity,
        -Infinity,
        5.5,
    ]) {
        assert.throws(
            () =>
                clampWeaponStaminaBonus(
                    value,
                ),

            /safe integer/,
        );
    }
});

test("maximum stamina uses flat weapon bonuses", () => {
    assert.equal(
        calculateMaximumStamina(
            100,
            0,
        ),

        100,
    );

    assert.equal(
        calculateMaximumStamina(
            100,
            23,
        ),

        123,
    );

    assert.equal(
        calculateMaximumStamina(
            100,
            50,
        ),

        130,
    );
});

test("base stamina does not depend on current stamina", () => {
    const player = createHuman();

    const originalCapacity =
        player.stamina;

    player.stamina = 20;

    assert.equal(
        getBaseStaminaCapacity(
            player,
        ),

        originalCapacity,
    );
});

test("living humans receive additional weapon stamina capacity", () => {
    const player = createHuman();

    const baseCapacity =
        getBaseStaminaCapacity(
            player,
        );

    const capacity =
        getPlayerStaminaCapacity(
            player,

            23,
        );

    assert.deepEqual(
        capacity,

        {
            baseCapacity,

            staminaBonus: 23,

            maximumStamina:
                baseCapacity + 23,
        },
    );
});

test("zombies do not receive weapon stamina bonuses", () => {
    for (const characterType of [
        "red-zombie",

        "green-zombie",

        "purple-zombie",
    ]) {
        const player =
            createCharacterPlayerState(
                42,

                0,

                characterType,
            );

        const original =
            getPlayerStaminaCapacity(
                player,

                0,
            );

        const modified =
            getPlayerStaminaCapacity(
                player,

                30,
            );

        assert.deepEqual(
            original,

            modified,
        );

        assert.equal(
            modified.staminaBonus,

            0,
        );
    }
});

test("inactive humans do not receive weapon stamina bonuses", () => {
    const player = createHuman();

    player.alive = false;

    const capacity =
        getPlayerStaminaCapacity(
            player,

            30,
        );

    assert.equal(
        capacity.staminaBonus,

        0,
    );

    assert.equal(
        capacity.maximumStamina,

        capacity.baseCapacity,
    );
});

test("current stamina remains within valid capacity bounds", () => {
    assert.equal(
        clampCurrentStamina(
            -5,
            100,
        ),

        0,
    );

    assert.equal(
        clampCurrentStamina(
            60,
            100,
        ),

        60,
    );

    assert.equal(
        clampCurrentStamina(
            123,
            100,
        ),

        100,
    );

    assert.equal(
        clampCurrentStamina(
            123,
            130,
        ),

        123,
    );
});

test("equipping a stamina-modified weapon does not refill stamina", () => {
    const player = createHuman();

    const baseCapacity =
        getBaseStaminaCapacity(
            player,
        );

    player.stamina =
        baseCapacity / 2;

    const originalStamina =
        player.stamina;

    const result =
        synchronizePlayerStamina(
            player,

            23,
        );

    assert.equal(
        result.maximumStamina,

        baseCapacity + 23,
    );

    assert.equal(
        player.stamina,

        originalStamina,
    );

    assert.equal(
        result.currentStamina,

        originalStamina,
    );
});

test("removing a weapon clamps excess stamina without refilling it", () => {
    const player = createHuman();

    const baseCapacity =
        getBaseStaminaCapacity(
            player,
        );

    player.stamina =
        baseCapacity + 23;

    synchronizePlayerStamina(
        player,

        23,
    );

    assert.equal(
        player.stamina,

        baseCapacity + 23,
    );

    synchronizePlayerStamina(
        player,

        0,
    );

    assert.equal(
        player.stamina,

        baseCapacity,
    );

    player.stamina =
        baseCapacity / 2;

    synchronizePlayerStamina(
        player,

        0,
    );

    assert.equal(
        player.stamina,

        baseCapacity / 2,
    );
});

test("repeated equipment changes do not generate free stamina", () => {
    const player = createHuman();

    const baseCapacity =
        getBaseStaminaCapacity(
            player,
        );

    player.stamina =
        baseCapacity / 2;

    const originalStamina =
        player.stamina;

    for (let index = 0; index < 1000; index++) {
        synchronizePlayerStamina(
            player,

            23,
        );

        synchronizePlayerStamina(
            player,

            0,
        );
    }

    assert.equal(
        player.stamina,

        originalStamina,
    );
});

test("stamina snapshots do not modify authoritative player state", () => {
    const player = createHuman();

    const original =
        JSON.stringify(player);

    const first =
        createPlayerStaminaSnapshot(
            player,

            15,
        );

    const second =
        createPlayerStaminaSnapshot(
            player,

            15,
        );

    assert.deepEqual(
        first,

        second,
    );

    assert.equal(
        JSON.stringify(player),

        original,
    );
});

test("individual equipped weapon modifiers determine stamina capacity", () => {
    const player = createHuman();

    const equipment =
        createMeleeEquipmentState();

    let instance;

    for (let seed = 0; seed < 10000; seed++) {
        const candidate =
            createWeaponInstance(
                1,
                "katana",
                seed,
            );

        const hasStaminaBonus =
            candidate.modifiers.some(
                modifier =>
                    modifier.modifierId === "stamina" &&
                    modifier.scaledValue > 0,
            );

        if (hasStaminaBonus) {
            instance = candidate;

            break;
        }
    }

    assert.ok(
        instance,
        "Expected to generate a weapon with a positive stamina bonus",
    );

    equipment.equipped["player:alice"] =
        instance;

    equipment.nextInstanceId = 2;

    const statistics =
        getEquippedMeleeStatistics(
            equipment,

            "alice",
        );

    assert.ok(statistics);

    assert.ok(
        statistics.staminaBonus > 0,
    );

    const baseCapacity =
        getBaseStaminaCapacity(
            player,
        );

    const equipped =
        synchronizePlayerStamina(
            player,

            statistics.staminaBonus,
        );

    assert.equal(
        equipped.maximumStamina,

        baseCapacity +
        statistics.staminaBonus,
    );

    // Simulate stamina that has been restored
    // through a future recovery mechanism.
    player.stamina =
        equipped.maximumStamina;

    clearEquippedMeleeWeapon(
        equipment,

        "alice",
    );

    const remainingBonus =
        getEquippedMeleeStatistics(
            equipment,

            "alice",
        )?.staminaBonus ?? 0;

    const unequipped =
        synchronizePlayerStamina(
            player,

            remainingBonus,
        );

    assert.equal(
        unequipped.staminaBonus,

        0,
    );

    assert.equal(
        unequipped.maximumStamina,

        baseCapacity,
    );

    assert.equal(
        unequipped.currentStamina,

        baseCapacity,
    );
});

test("invalid stamina capacities and current values are rejected", () => {
    assert.throws(
        () =>
            calculateMaximumStamina(
                -1,
                10,
            ),

        /nonnegative and finite/,
    );

    assert.throws(
        () =>
            clampCurrentStamina(
                NaN,
                100,
            ),

        /finite/,
    );

    assert.throws(
        () =>
            clampCurrentStamina(
                100,
                -1,
            ),

        /nonnegative and finite/,
    );
});
