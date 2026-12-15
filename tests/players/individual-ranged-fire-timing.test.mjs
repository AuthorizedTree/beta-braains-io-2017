import {
    getNormalWeaponStatistics,
} from "../../src/weapons/weapon-base-statistics.ts";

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
    getRangedWeaponDefinition,

    RANGED_WEAPON_IDS,
} from "../../src/weapons/ranged-definitions.ts";

import {
    synchronizeIndividualRangedAmmunition,

    getPlayerRangedAmmunition,

    createRangedAmmunitionSnapshot,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    calculateIndividualFireIntervalTicks,
} from "../../src/weapons/individual-fire-timing.ts";

import {
    createRangedFireState,

    createRangedProjectileState,

    getRangedCooldownTicks,

    processDevelopmentRangedFire,

    hasRecentRangedShot,
} from "../../src/weapons/ranged-prototype.ts";

import {
    createKnockbackState,
} from "../../src/combat/player-knockback.ts";


const TICK_RATE = 20;

const SCALE = 30;


function findFireRateWeapon(
    rarity,

    weaponId = "minigun",
) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                1,
                weaponId,
                seed,
            );

        if (
            weapon.rarity === rarity &&

            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    "fireRate",
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        `Fire rate weapon not found: ${rarity}`,
    );
}


function createFixture(weapon) {
    const player =
        createCharacterPlayerState(
            1,
            0,
            "human",
        );

    player.firePress = 1;

    player.fireHeld = false;

    player.aim = 0;

    const ammunition = {};

    synchronizeIndividualRangedAmmunition(
        ammunition,

        player,

        true,

        weapon,
    );

    const context = {
        players: {
            human: player,
        },

        world: {
            bodyOf(id) {
                if (id !== player.body) {
                    return undefined;
                }

                return {
                    getPosition() {
                        return {
                            x: 10,
                            y: 10,
                        };
                    },
                };
            },
        },

        cooldowns:
            createRangedFireState(),

        consumedPresses: {},

        projectiles:
            createRangedProjectileState(),

        ammunition,

        weaponId:
            weapon.weaponId,

        fireMode:
            getRangedWeaponDefinition(
                weapon.weaponId,
            ).fireMode,

        automaticReload: false,

        recoilEnabled: false,

        accuracySpreadEnabled: false,

        knockbackEffects:
            createKnockbackState(),

        blockers: [],

        tick: 100,

        tickRate: TICK_RATE,

        scale: SCALE,

        enabled: true,

        allowKnockback: true,

        applyDebrisKnockback() {
            throw new Error(
                "Unexpected debris impact",
            );
        },
    };

    return {
        weapon,
        player,
        ammunition,
        context,
    };
}


function getAmmo(fixture) {
    const ammunition =
        getPlayerRangedAmmunition(
            fixture.ammunition,
            fixture.player.body,
        );

    assert.ok(ammunition);

    return ammunition;
}


function fire(fixture, tick, newPress = true) {
    fixture.context.tick = tick;

    if (newPress) {
        fixture.player.firePress =
            (fixture.player.firePress + 1) % 256;
    }

    return processDevelopmentRangedFire(
        fixture.context,
    );
}


test("individual firing intervals convert into whole simulation ticks", () => {
    for (const [milliseconds, expected] of [
        [40, 1],
        [50, 1],
        [70, 2],
        [100, 2],
        [125, 3],
        [150, 3],
        [200, 4],
        [250, 5],
    ]) {
        assert.equal(
            calculateIndividualFireIntervalTicks(
                milliseconds,
                TICK_RATE,
            ),
            expected,
        );
    }
});


test("invalid firing intervals are rejected", () => {
    for (const interval of [
        0,
        -1,
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () =>
                calculateIndividualFireIntervalTicks(
                    interval,
                    TICK_RATE,
                ),
            RangeError,
        );
    }
});


test("invalid firing interval tick rates are rejected", () => {
    for (const tickRate of [
        0,
        -1,
        1.5,
        NaN,
        Infinity,
    ]) {
        assert.throws(
            () =>
                calculateIndividualFireIntervalTicks(
                    100,
                    tickRate,
                ),
            RangeError,
        );
    }
});


test("individual ammunition stores generated firing intervals", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findFireRateWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        assert.equal(
            getAmmo(fixture)
                .instanceFireIntervalMs,

            statistics.fireIntervalMs,
        );
    }
});


test("individual firing interval overrides base cooldown timing", () => {
    assert.equal(
        getRangedCooldownTicks(
            "minigun",
            20,
            125,
        ),
        3,
    );

    assert.equal(
        getRangedCooldownTicks(
            "minigun",
            20,
            50,
        ),
        1,
    );
});



test("Normal individual weapons preserve base firing cooldowns", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const weapon =
            createWeaponInstance(
                1,

                weaponId,

                0,
            );

        assert.equal(
            weapon.rarity,
            "normal",
        );

        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        assert.equal(
            base.category,
            "ranged",
        );

        assert.equal(
            statistics.category,
            "ranged",
        );

        assert.equal(
            statistics.fireIntervalMs,

            base.fireIntervalMs,

            `Base firing interval mismatch: ${weaponId}`,
        );

        const expectedCooldown =
            Math.max(
                1,

                Math.ceil(
                    base.fireIntervalMs * 20 / 1000,
                ),
            );

        assert.equal(
            getRangedCooldownTicks(
                weaponId,

                20,

                statistics.fireIntervalMs,
            ),

            expectedCooldown,

            `Base cooldown mismatch: ${weaponId}`,
        );
    }
});




test("accepted shots use the generated individual cooldown", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findFireRateWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        const expectedTicks =
            calculateIndividualFireIntervalTicks(
                statistics.fireIntervalMs,

                TICK_RATE,
            );

        const firingTick = 100;

        // Preserve fractional firing intervals.
        const expectedFractionalTicks =
            Math.max(
                1000,

                Math.round(
                    statistics.fireIntervalMs *
                    TICK_RATE,
                ),
            ) / 1000;

        const expectedNextFireTick =
            firingTick + expectedFractionalTicks;

        // Verify that the shot is accepted.
        assert.equal(
            fire(fixture, firingTick),

            1,
        );

        const actualNextFireTick =
            fixture.context.cooldowns[
                fixture.player.body
            ];

        // Verify the authoritative fractional deadline.
        assert.equal(
            actualNextFireTick,

            expectedNextFireTick,

            `Fractional cooldown mismatch: ${rarity}`,
        );

        // Verify the earliest permitted integer tick.
        assert.equal(
            Math.ceil(actualNextFireTick),

            firingTick + expectedTicks,

            `Rounded cooldown mismatch: ${rarity}`,
        );
    }
});



test("individual cooldown rejects premature firing without consuming ammunition", () => {
    const fixture =
        createFixture(
            findFireRateWeapon(
                "legendary",
                "glock",
            ),
        );

    const initialAmmo =
        getAmmo(fixture).loadedAmmo;

    assert.equal(
        fire(fixture, 100),
        1,
    );

    const deadline =
        fixture.context.cooldowns[
            fixture.player.body
        ];

    assert.ok(deadline > 100);

    assert.equal(
        fire(fixture, deadline - 1),
        0,
    );

    assert.equal(
        getAmmo(fixture).loadedAmmo,
        initialAmmo - 1,
    );
});


test("individual cooldown permits firing at its deadline", () => {
    const fixture =
        createFixture(
            findFireRateWeapon("legendary"),
        );

    assert.equal(
        fire(fixture, 100),
        1,
    );

    const deadline =
        fixture.context.cooldowns[
            fixture.player.body
        ];

    assert.equal(
        fire(fixture, deadline),
        1,
    );
});


test("equipment synchronization preserves individual firing configuration", () => {
    const fixture =
        createFixture(
            findFireRateWeapon("rare"),
        );

    const expected =
        structuredClone(
            getAmmo(fixture),
        );

    for (let tick = 0; tick < 100; tick++) {
        synchronizeIndividualRangedAmmunition(
            fixture.ammunition,

            fixture.player,

            true,

            fixture.weapon,
        );

        assert.deepEqual(
            getAmmo(fixture),
            expected,
        );
    }
});


test("firing interval is preserved in authoritative ammunition snapshots", () => {
    const fixture =
        createFixture(
            findFireRateWeapon("legendary"),
        );

    const expected =
        getAmmo(fixture)
            .instanceFireIntervalMs;

    const snapshot =
        createRangedAmmunitionSnapshot(
            fixture.ammunition,
        );

    assert.ok(
        JSON.stringify(snapshot)
            .includes(
                `"instanceFireIntervalMs":${expected}`,
            ),
    );
});



test("muzzle flash timing uses the individual firing interval", () => {
    const bodyId = 42;

    const firingTick = 100;

    const tickRate = 20;

    const individualFireIntervalMs = 175;

    // 175 milliseconds at 20 Hz equals
    // exactly 3.5 simulation ticks.
    const cooldowns = {
        [bodyId]: 103.5,
    };

    // No flash during the original firing tick.
    assert.equal(
        hasRecentRangedShot(
            cooldowns,

            bodyId,

            firingTick,

            "minigun",

            tickRate,

            individualFireIntervalMs,
        ),

        false,
    );

    // The flash remains visible for three ticks.
    for (let age = 1; age <= 3; age++) {
        assert.equal(
            hasRecentRangedShot(
                cooldowns,

                bodyId,

                firingTick + age,

                "minigun",

                tickRate,

                individualFireIntervalMs,
            ),

            true,

            `Muzzle flash missing at age ${age}`,
        );
    }

    // The flash must disappear after three ticks.
    assert.equal(
        hasRecentRangedShot(
            cooldowns,

            bodyId,

            firingTick + 4,

            "minigun",

            tickRate,

            individualFireIntervalMs,
        ),

        false,
    );
});

