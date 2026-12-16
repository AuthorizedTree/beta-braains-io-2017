
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    synchronizePlayerStamina,

    createPlayerStaminaSnapshot,
} from "../../src/players/player-stamina.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    resolveEquippedWeaponResourceBonuses,
} from "../../src/weapons/equipped-weapon-resource-bonuses.ts";

import {
    calculatePlayerVelocityWithKnockback,

    createKnockbackState,
} from "../../src/combat/player-knockback.ts";


const NO_BONUSES = {
    speedBonus: 0,

    staminaBonus: 0,
};


function createHuman() {
    return createCharacterPlayerState(
        1,

        0,

        "human",
    );
}


function findWeaponWithModifier(
    modifierId,

    weaponId = "uzi",
) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                1,

                weaponId,

                seed,
            );

        if (
            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    modifierId,
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        `Required modifier not found: ${modifierId}`,
    );
}


test("eligible ranged weapons provide individual speed and stamina bonuses", () => {
    const player = createHuman();

    const statistics = {
        speedBonus: 15,

        staminaBonus: 30,
    };

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            player,

            undefined,

            statistics,
        ),

        statistics,
    );
});


test("eligible melee weapons preserve existing resource bonuses", () => {
    const player = createHuman();

    const statistics = {
        speedBonus: 8,

        staminaBonus: 20,
    };

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            player,

            statistics,

            undefined,
        ),

        statistics,
    );
});


test("players without eligible weapons receive zero bonuses", () => {
    const player = createHuman();

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            player,

            undefined,

            undefined,
        ),

        NO_BONUSES,
    );
});


test("melee and ranged resource bonuses cannot stack", () => {
    const player = createHuman();

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            player,

            {
                speedBonus: 10,

                staminaBonus: 20,
            },

            {
                speedBonus: 15,

                staminaBonus: 30,
            },
        ),

        NO_BONUSES,
    );
});


test("zombies do not receive ranged weapon resource bonuses", () => {
    const player =
        createCharacterPlayerState(
            1,

            0,

            "green-zombie",
        );

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            player,

            undefined,

            {
                speedBonus: 15,

                staminaBonus: 30,
            },
        ),

        NO_BONUSES,
    );
});


test("dead players do not receive weapon resource bonuses", () => {
    const player = createHuman();

    player.alive = false;

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            player,

            undefined,

            {
                speedBonus: 15,

                staminaBonus: 30,
            },
        ),

        NO_BONUSES,
    );
});


test("invalid speed and stamina bonuses are rejected", () => {
    const player = createHuman();

    for (const speedBonus of [
        -1,
        15.1,
        NaN,
        Infinity,
    ]) {
        assert.throws(
            () =>
                resolveEquippedWeaponResourceBonuses(
                    player,

                    undefined,

                    {
                        speedBonus,

                        staminaBonus: 0,
                    },
                ),

            RangeError,
        );
    }

    for (const staminaBonus of [
        -1,
        31,
        1.5,
        NaN,
        Infinity,
    ]) {
        assert.throws(
            () =>
                resolveEquippedWeaponResourceBonuses(
                    player,

                    undefined,

                    {
                        speedBonus: 0,

                        staminaBonus,
                    },
                ),

            RangeError,
        );
    }
});


test("generated ranged speed modifiers produce effective movement bonuses", () => {
    const weapon =
        findWeaponWithModifier(
            "speed",
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    const bonuses =
        resolveEquippedWeaponResourceBonuses(
            createHuman(),

            undefined,

            statistics,
        );

    assert.equal(
        bonuses.speedBonus,

        statistics.speedBonus,
    );

    assert.ok(
        bonuses.speedBonus > 0,

        "Generated speed bonus should be positive",
    );

    assert.ok(
        bonuses.speedBonus <= 15,
    );
});


test("generated ranged stamina modifiers produce effective stamina bonuses", () => {
    const weapon =
        findWeaponWithModifier(
            "stamina",
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    const bonuses =
        resolveEquippedWeaponResourceBonuses(
            createHuman(),

            undefined,

            statistics,
        );

    assert.equal(
        bonuses.staminaBonus,

        statistics.staminaBonus,
    );

    assert.ok(
        bonuses.staminaBonus > 0,
    );

    assert.ok(
        bonuses.staminaBonus <= 30,
    );
});


test("equipping ranged stamina bonuses does not refill current stamina", () => {
    const player = createHuman();

    const initialStamina =
        player.stamina;

    const bonuses =
        resolveEquippedWeaponResourceBonuses(
            player,

            undefined,

            {
                speedBonus: 0,

                staminaBonus: 30,
            },
        );

    synchronizePlayerStamina(
        player,

        bonuses.staminaBonus,
    );

    assert.equal(
        player.stamina,

        initialStamina,
    );
});


test("repeated ranged stamina synchronization does not generate stamina", () => {
    const player = createHuman();

    player.stamina =
        Math.max(
            0,

            player.stamina - 10,
        );

    const expected =
        player.stamina;

    for (let tick = 0; tick < 1000; tick++) {
        synchronizePlayerStamina(
            player,

            30,
        );
    }

    assert.equal(
        player.stamina,

        expected,
    );
});


test("removing a ranged stamina bonus restores the original capacity", () => {
    const player = createHuman();

    const originalSnapshot =
        createPlayerStaminaSnapshot(
            player,

            0,
        );

    synchronizePlayerStamina(
        player,

        30,
    );

    synchronizePlayerStamina(
        player,

        0,
    );

    assert.deepEqual(
        createPlayerStaminaSnapshot(
            player,

            0,
        ),

        originalSnapshot,
    );
});


test("weapon resource bonuses remain deterministic after serialization", () => {
    const player = createHuman();

    const weapon =
        findWeaponWithModifier(
            "speed",
        );

    const original =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    const restoredWeapon =
        JSON.parse(
            JSON.stringify(
                weapon,
            ),
        );

    const restored =
        calculateEffectiveWeaponStatistics(
            restoredWeapon,
        );

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            player,

            undefined,

            original,
        ),

        resolveEquippedWeaponResourceBonuses(
            player,

            undefined,

            restored,
        ),
    );
});
