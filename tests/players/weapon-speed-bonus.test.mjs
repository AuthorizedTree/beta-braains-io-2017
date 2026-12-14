
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    MAX_WEAPON_SPEED_BONUS,
    clampWeaponSpeedBonus,
    calculateEffectiveMovementSpeed,
    calculatePlayerMovementVelocity,
} from "../../src/players/player-movement.ts";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    calculatePlayerVelocityWithKnockback,
    applyZombieKnockback,
} from "../../src/combat/player-knockback.ts";

import {
    createMeleeEquipmentState,
    getEquippedMeleeStatistics,
    clearEquippedMeleeWeapon,
} from "../../src/weapons/melee-equipment-state.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";


const SCALE = 30;

function createHuman() {
    const player =
        createCharacterPlayerState(
            42,
            0,
            "human",
        );

    player.move = [1, 0];

    return player;
}

function assertApproximatelyEqual(
    actual,
    expected,
    tolerance = 1e-9,
) {
    assert.ok(
        Number.isFinite(actual) &&
        Math.abs(actual - expected) <= tolerance,

        `Expected ${expected}, received ${actual}`,
    );
}

test("maximum weapon speed bonus is fifteen", () => {
    assert.equal(
        MAX_WEAPON_SPEED_BONUS,
        15,
    );
});

test("weapon speed bonuses preserve decimal precision", () => {
    for (const bonus of [
        0,
        5,
        6.6,
        10.5,
        15,
    ]) {
        assert.equal(
            clampWeaponSpeedBonus(bonus),
            bonus,
        );
    }
});

test("weapon speed bonuses remain within supported bounds", () => {
    assert.equal(
        clampWeaponSpeedBonus(-5),
        0,
    );

    assert.equal(
        clampWeaponSpeedBonus(20),
        15,
    );

    assert.equal(
        clampWeaponSpeedBonus(1000),
        15,
    );
});

test("nonfinite weapon speed bonuses are rejected", () => {
    for (const invalid of [
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () => clampWeaponSpeedBonus(
                invalid,
            ),

            /finite/,
        );
    }
});

test("effective movement speed uses flat additions", () => {
    assert.equal(
        calculateEffectiveMovementSpeed(
            180,
            0,
        ),
        180,
    );

    assert.equal(
        calculateEffectiveMovementSpeed(
            180,
            10.5,
        ),
        190.5,
    );

    assert.equal(
        calculateEffectiveMovementSpeed(
            180,
            15,
        ),
        195,
    );
});

test("effective movement speed respects the weapon bonus limit", () => {
    assert.equal(
        calculateEffectiveMovementSpeed(
            180,
            50,
        ),
        195,
    );
});

test("invalid base movement speeds are rejected", () => {
    for (const value of [
        -1,
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () =>
                calculateEffectiveMovementSpeed(
                    value,
                    10,
                ),

            /nonnegative and finite/,
        );
    }
});

test("omitting the weapon bonus preserves original movement", () => {
    const player = createHuman();

    const original =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
        );

    const explicitZero =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            0,
        );

    assert.deepEqual(
        original,
        explicitZero,
    );
});


test("weapon bonuses increase voluntary human movement", () => {
    const player = createHuman();

    const original =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
        );

    const modified =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            15,
        );

    assert.ok(original.x > 0);

    assertApproximatelyEqual(
        modified.x,
        original.x + 15 / SCALE,
    );

    assertApproximatelyEqual(
        modified.y,
        original.y,
    );
});



test("speed bonuses preserve diagonal movement direction", () => {
    const player = createHuman();

    player.move = [
        Math.SQRT1_2,
        Math.SQRT1_2,
    ];

    const original =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
        );

    const modified =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            15,
        );

    const originalSpeed = Math.hypot(
        original.x,
        original.y,
    );

    const modifiedSpeed = Math.hypot(
        modified.x,
        modified.y,
    );

    assert.ok(originalSpeed > 0);
    assert.ok(modifiedSpeed > originalSpeed);

    // Verify the correct total speed increase.
    assertApproximatelyEqual(
        modifiedSpeed,
        originalSpeed + 15 / SCALE,
    );

    // Verify that the movement direction is unchanged.
    assertApproximatelyEqual(
        modified.x / modifiedSpeed,
        original.x / originalSpeed,
    );

    assertApproximatelyEqual(
        modified.y / modifiedSpeed,
        original.y / originalSpeed,
    );

    // Verify that diagonal movement provides
    // no advantage over horizontal movement.
    player.move = [1, 0];

    const horizontal =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            15,
        );

    assertApproximatelyEqual(
        modifiedSpeed,
        Math.hypot(
            horizontal.x,
            horizontal.y,
        ),
    );
});


test("stationary players remain stationary with speed bonuses", () => {
    const player = createHuman();

    player.move = [0, 0];

    const velocity =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            15,
        );

    assertApproximatelyEqual(
        velocity.x,
        0,
    );

    assertApproximatelyEqual(
        velocity.y,
        0,
    );
});

test("inactive humans receive no weapon movement", () => {
    const player = createHuman();

    player.alive = false;

    const velocity =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            15,
        );

    assertApproximatelyEqual(
        velocity.x,
        0,
    );

    assertApproximatelyEqual(
        velocity.y,
        0,
    );
});

test("zombies cannot receive weapon speed bonuses", () => {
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

        player.move = [1, 0];

        const original =
            calculatePlayerMovementVelocity(
                player,
                SCALE,
            );

        const modified =
            calculatePlayerMovementVelocity(
                player,
                SCALE,
                15,
            );

        assert.deepEqual(
            original,
            modified,
        );
    }
});

test("knockback movement wrapper forwards weapon bonuses", () => {
    const player = createHuman();

    const expected =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            10.5,
        );

    const actual =
        calculatePlayerVelocityWithKnockback(
            player,

            SCALE,

            {},

            true,

            10.5,
        );

    assert.deepEqual(
        actual,
        expected,
    );
});

test("weapon bonuses do not amplify existing zombie knockback", () => {
    const player =
        createCharacterPlayerState(
            42,
            0,
            "green-zombie",
        );

    player.move = [0, 0];

    const effects = {};

    applyZombieKnockback(
        effects,

        player,

        1,

        0,

        10,

        true,
    );

    const original =
        calculatePlayerVelocityWithKnockback(
            player,
            SCALE,
            effects,
            true,
        );

    const modified =
        calculatePlayerVelocityWithKnockback(
            player,
            SCALE,
            effects,
            true,
            15,
        );

    assert.ok(original.x > 0);

    assert.deepEqual(
        original,
        modified,
    );
});


test("removing equipped melee weapons removes their movement bonus", () => {
    const player = createHuman();

    const equipment =
        createMeleeEquipmentState();

    // Find a deterministic weapon instance
    // containing an actual positive speed modifier.
    let weapon;

    for (let seed = 0; seed < 10000; seed++) {
        const candidate =
            createWeaponInstance(
                1,
                "katana",
                seed,
            );

        const hasSpeedBonus =
            candidate.modifiers.some(
                modifier =>
                    modifier.modifierId === "speed" &&
                    modifier.scaledValue > 0,
            );

        if (hasSpeedBonus) {
            weapon = candidate;

            break;
        }
    }

    assert.ok(
        weapon,
        "Expected to find a weapon with a speed bonus",
    );

    equipment.equipped["player:alice"] =
        weapon;

    equipment.nextInstanceId = 2;

    const statistics =
        getEquippedMeleeStatistics(
            equipment,
            "alice",
        );

    assert.ok(statistics);

    assert.ok(
        statistics.speedBonus > 0,
    );

    const original =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
        );

    const equipped =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            statistics.speedBonus,
        );

    assert.ok(
        equipped.x > original.x,
    );

    clearEquippedMeleeWeapon(
        equipment,
        "alice",
    );

    const remainingBonus =
        getEquippedMeleeStatistics(
            equipment,
            "alice",
        )?.speedBonus ?? 0;

    assert.equal(
        remainingBonus,
        0,
    );

    const unequipped =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            remainingBonus,
        );

    assert.deepEqual(
        unequipped,
        original,
    );
});


test("repeated movement calculations do not accumulate speed bonuses", () => {
    const player = createHuman();

    const snapshot =
        JSON.stringify(player);

    const first =
        calculatePlayerMovementVelocity(
            player,
            SCALE,
            10.5,
        );

    for (let tick = 0; tick < 1000; tick++) {
        const current =
            calculatePlayerMovementVelocity(
                player,
                SCALE,
                10.5,
            );

        assert.deepEqual(
            current,
            first,
        );
    }

    assert.equal(
        JSON.stringify(player),
        snapshot,
    );
});
