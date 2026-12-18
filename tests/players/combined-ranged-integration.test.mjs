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
    RANGED_WEAPON_IDS,
    getRangedWeaponDefinition,
} from "../../src/weapons/ranged-definitions.ts";

import {
    synchronizeIndividualRangedAmmunition,
    getPlayerRangedAmmunition,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    completeRangedReload,
} from "../../src/weapons/ranged-reload.ts";

import {
    createRangedFireState,
    createRangedProjectileState,
    processDevelopmentRangedFire,
} from "../../src/weapons/ranged-prototype.ts";

import {
    createKnockbackState,
} from "../../src/combat/player-knockback.ts";

import {
    createMeleeStunState,
    maintainMeleeStunState,
} from "../../src/combat/melee-stun-state.ts";

import {
    processRangedStatusImpacts,
} from "../../src/combat/ranged-status-effects.ts";

import {
    createIndividualRangedHudSnapshot,
} from "../../src/weapons/individual-ranged-hud.ts";

import {
    resolveEquippedWeaponResourceBonuses,
} from "../../src/weapons/equipped-weapon-resource-bonuses.ts";

const TICK_RATE = 20;

const SCALE = 30;

const REGRESSION_TICKS = 1000;

function findWeapon(
    weaponId,

    predicate,

    instanceId = 1,
) {
    for (
        let seed = 0;
        seed < 10000;
        seed++
    ) {
        const weapon =
            createWeaponInstance(
                instanceId,

                weaponId,

                seed,
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        if (
            predicate(
                weapon,

                statistics,
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        `No matching weapon found: ${weaponId}`,
    );
}


function createScenario(
    weaponId = "minigun",

    seed = 12345,

    multiplayer = false,
) {
    const alice =
        createCharacterPlayerState(
            1,

            0,

            "human",
        );

    alice.firePress = 0;
    alice.fireHeld = false;
    alice.aim = 0;


    const zombie =
        createCharacterPlayerState(
            3,

            0,

            "green-zombie",
        );

    const players = {
        alice,

        zombie,
    };

    const weapons = {
        alice:
            createWeaponInstance(
                1,

                weaponId,

                seed,
            ),
    };

    const positions = {
        1: {
            x: 10,

            y: 10,
        },

        3: {
            x: 14,

            y: 10,
        },
    };


    if (multiplayer) {
        const bob =
            createCharacterPlayerState(
                2,

                0,

                "human",
            );

        bob.firePress = 0;
        bob.fireHeld = false;
        bob.aim = 0;

        players.bob = bob;

        weapons.bob =
            createWeaponInstance(
                2,

                weaponId,

                seed + 1,
            );

        positions[2] = {
            x: 10,

            y: 10,
        };
    }


    const state = {
        tick: 0,

        weaponId,

        players,

        weapons,

        positions,

        ammunition: {},

        cooldowns:
            createRangedFireState(),

        consumedPresses: {},

        projectiles:
            createRangedProjectileState(),

        knockbackEffects:
            createKnockbackState(),

        stun:
            createMeleeStunState(),

        slow:
            createMeleeStunState(),
    };


    for (
        const id of Object.keys(weapons).sort()
    ) {
        synchronizeIndividualRangedAmmunition(
            state.ammunition,

            state.players[id],

            true,

            state.weapons[id],
        );
    }

    return state;
}


function getAmmo(
    state,

    id = "alice",
) {
    const player =
        state.players[id];

    const ammunition =
        getPlayerRangedAmmunition(
            state.ammunition,

            player.body,
        );

    assert.ok(ammunition);

    return ammunition;
}


function getTotalAmmo(state) {
    return Object.values(
        state.ammunition,
    ).reduce(
        (total, ammunition) =>
            total +
            ammunition.loadedAmmo +
            ammunition.reserveAmmo,

        0,
    );
}


function getHud(
    state,

    id = "alice",
) {
    const player =
        state.players[id];

    return createIndividualRangedHudSnapshot(
        player,

        state.weapons[id],

        getPlayerRangedAmmunition(
            state.ammunition,

            player.body,
        ),

        state.tick,

        TICK_RATE,

        true,
    );
}


function runTick(
    state,

    firing = true,
) {
    const impacts = [];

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


    for (
        const id of Object.keys(
            state.players,
        ).sort()
    ) {
        const player =
            state.players[id];

        const weapon =
            state.weapons[id];

        synchronizeIndividualRangedAmmunition(
            state.ammunition,

            player,

            true,

            weapon,
        );

        const ammunition =
            getPlayerRangedAmmunition(
                state.ammunition,

                player.body,
            );

        if (ammunition) {
            completeRangedReload(
                ammunition,

                state.tick,
            );
        }

        if (
            player.alive &&

            player.faction === "human" &&

            weapon
        ) {
            player.fireHeld = firing;

            if (firing) {
                player.firePress =
                    (
                        player.firePress + 1
                    ) & 255;
            }
        }
    }


    const totalBefore =
        getTotalAmmo(state);


    const context = {
        players:
            state.players,

        world: {
            bodyOf(bodyId) {
                const position =
                    state.positions[bodyId];

                if (!position) {
                    return undefined;
                }

                return {
                    getPosition() {
                        return position;
                    },
                };
            },
        },

        cooldowns:
            state.cooldowns,

        consumedPresses:
            state.consumedPresses,

        projectiles:
            state.projectiles,

        ammunition:
            state.ammunition,

        weaponId:
            state.weaponId,

        fireMode:
            getRangedWeaponDefinition(
                state.weaponId,
            ).fireMode,

        automaticReload: true,

        recoilEnabled: true,

        accuracySpreadEnabled: false,

        knockbackEffects:
            state.knockbackEffects,

        blockers: [],

        tick:
            state.tick,

        tickRate:
            TICK_RATE,

        scale:
            SCALE,

        enabled: true,

        allowKnockback: true,

        applyDebrisKnockback() {
            throw new Error(
                "Unexpected debris collision",
            );
        },

        getStatusEffects(ownerId) {
            const weapon =
                state.weapons[ownerId];

            if (!weapon) {
                return undefined;
            }

            const statistics =
                calculateEffectiveWeaponStatistics(
                    weapon,
                );

            if (
                statistics.stunChancePercent === 0 &&

                statistics.slowChancePercent === 0
            ) {
                return undefined;
            }

            return {
                instanceId:
                    weapon.instanceId,

                seed:
                    weapon.seed,

                stunChancePercent:
                    statistics.stunChancePercent,

                stunDurationSeconds:
                    statistics.stunDurationSeconds,

                slowChancePercent:
                    statistics.slowChancePercent,

                slowDurationSeconds:
                    statistics.slowDurationSeconds,
            };
        },

        onStatusImpact(impact) {
            impacts.push(impact);
        },
    };


    const shots =
        processDevelopmentRangedFire(
            context,
        );


    // Each accepted shot consumes exactly
    // one round or one Shotgun shell.
    assert.equal(
        getTotalAmmo(state),

        totalBefore - shots,

        `Ammunition conservation failed at tick ${state.tick}`,
    );


    processRangedStatusImpacts(
        state.stun,

        state.slow,

        impacts,

        state.players,

        state.tick,

        TICK_RATE,

        true,
    );


    state.tick++;


    return {
        shots,

        impacts,
    };
}


test("all individual ranged weapons preserve ammunition and HUD consistency", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const state =
            createScenario(
                weaponId,

                12345,
            );

        const initialAmmo =
            getTotalAmmo(state);

        let totalShots = 0;

        for (
            let index = 0;
            index < 300;
            index++
        ) {
            const result =
                runTick(state);

            totalShots += result.shots;

            const ammunition =
                getAmmo(state);

            const hud =
                getHud(state);

            assert.ok(
                hud,

                `${weaponId}: HUD missing`,
            );

            assert.equal(
                hud.loadedAmmo,

                ammunition.loadedAmmo,
            );

            assert.equal(
                hud.reserveAmmo,

                ammunition.reserveAmmo,
            );

            assert.equal(
                hud.magazineCapacity,

                ammunition.magazineCapacity,
            );

            assert.equal(
                hud.instanceId,

                state.weapons.alice.instanceId,
            );

            assert.ok(
                ammunition.loadedAmmo >= 0,
            );

            assert.ok(
                ammunition.loadedAmmo <=
                    ammunition.magazineCapacity,
            );

            assert.ok(
                ammunition.reserveAmmo >= 0,
            );
        }

        assert.ok(
            totalShots > 0,

            `${weaponId} did not fire`,
        );

        assert.equal(
            getTotalAmmo(state),

            initialAmmo - totalShots,
        );
    }
});


test("prolonged automatic firing preserves individual ammunition through reload cycles", () => {
    const state =
        createScenario(
            "minigun",

            12345,
        );

    const initialAmmo =
        getTotalAmmo(state);

    let totalShots = 0;

    let observedReload = false;

    let observedReloadCompletion = false;


    for (
        let index = 0;
        index < REGRESSION_TICKS;
        index++
    ) {
        const previousAmmo =
            getAmmo(state);

        const wasReloading =
            typeof previousAmmo.reloadUntilTick ===
                "number" &&

            state.tick <
                previousAmmo.reloadUntilTick;

        const result =
            runTick(state);

        totalShots += result.shots;

        const ammunition =
            getAmmo(state);

        const hud =
            getHud(state);

        assert.ok(hud);

        if (wasReloading) {
            assert.equal(
                result.shots,

                0,

                "Weapon fired during an active reload",
            );
        }

        if (hud.reloading) {
            observedReload = true;

            assert.ok(
                hud.reloadProgress >= 0,
            );

            assert.ok(
                hud.reloadProgress < 1,
            );

            assert.ok(
                hud.reloadRemainingTicks > 0,
            );
        }

        if (
            observedReload &&

            !hud.reloading &&

            ammunition.loadedAmmo > 0
        ) {
            observedReloadCompletion = true;
        }
    }


    assert.ok(totalShots > 0);

    assert.ok(
        observedReload,

        "Expected an automatic reload",
    );

    assert.ok(
        observedReloadCompletion,

        "Expected an automatic reload to complete",
    );

    assert.equal(
        getTotalAmmo(state),

        initialAmmo - totalShots,
    );
});


test("multiple shooters maintain independent individual ammunition and HUDs", () => {
    const state =
        createScenario(
            "minigun",

            12345,

            true,
        );

    const aliceInitial =
        structuredClone(
            getAmmo(state, "alice"),
        );

    const bobInitial =
        structuredClone(
            getAmmo(state, "bob"),
        );

    assert.notEqual(
        aliceInitial.weaponInstanceId,

        bobInitial.weaponInstanceId,
    );

    assert.notEqual(
        getAmmo(state, "alice"),

        getAmmo(state, "bob"),
    );


    let totalShots = 0;

    const initialAmmo =
        getTotalAmmo(state);


    for (
        let index = 0;
        index < 500;
        index++
    ) {
        const result =
            runTick(state);

        totalShots += result.shots;

        const aliceHud =
            getHud(state, "alice");

        const bobHud =
            getHud(state, "bob");

        assert.ok(aliceHud);
        assert.ok(bobHud);

        assert.equal(
            aliceHud.instanceId,

            state.weapons.alice.instanceId,
        );

        assert.equal(
            bobHud.instanceId,

            state.weapons.bob.instanceId,
        );

        assert.equal(
            aliceHud.loadedAmmo,

            getAmmo(state, "alice").loadedAmmo,
        );

        assert.equal(
            bobHud.loadedAmmo,

            getAmmo(state, "bob").loadedAmmo,
        );
    }


    assert.ok(totalShots > 0);

    assert.equal(
        getTotalAmmo(state),

        initialAmmo - totalShots,
    );
});


test("generated ranged status statistics survive projectile creation and impact", () => {
    const weapon =
        findWeapon(
            "minigun",

            (weapon, statistics) =>
                statistics.stunChancePercent > 0 &&

                statistics.slowChancePercent > 0,
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    const state =
        createScenario(
            "minigun",

            weapon.seed,
        );

    const expectedProfile = {
        instanceId:
            weapon.instanceId,

        seed:
            weapon.seed,

        stunChancePercent:
            statistics.stunChancePercent,

        stunDurationSeconds:
            statistics.stunDurationSeconds,

        slowChancePercent:
            statistics.slowChancePercent,

        slowDurationSeconds:
            statistics.slowDurationSeconds,
    };

    let observedProjectile = false;

    let observedImpact = false;


    for (
        let index = 0;
        index < 500;
        index++
    ) {
        const result =
            runTick(state);

        for (
            const projectile of
                state.projectiles.active
        ) {
            observedProjectile = true;

            assert.deepEqual(
                projectile.statusEffects,

                expectedProfile,
            );
        }

        for (
            const impact of result.impacts
        ) {
            observedImpact = true;

            assert.equal(
                impact.targetId,

                "zombie",
            );

            assert.deepEqual(
                impact.effects,

                expectedProfile,
            );
        }
    }


    assert.ok(
        observedProjectile,

        "Expected an individual ranged projectile",
    );

    assert.ok(
        observedImpact,

        "Expected a ranged status impact",
    );
});


test("combined multiplayer ranged simulation is independent of player insertion order", () => {
    const first =
        createScenario(
            "minigun",

            12345,

            true,
        );

    const second =
        structuredClone(first);

    second.players =
        Object.fromEntries(
            Object.entries(
                second.players,
            ).reverse(),
        );

    second.weapons =
        Object.fromEntries(
            Object.entries(
                second.weapons,
            ).reverse(),
        );


    for (
        let index = 0;
        index < REGRESSION_TICKS;
        index++
    ) {
        const firstResult =
            runTick(first);

        const secondResult =
            runTick(second);

        assert.deepEqual(
            firstResult,

            secondResult,

            `Impact or firing mismatch at tick ${index}`,
        );

        assert.deepEqual(
            first,

            second,

            `State mismatch at tick ${index}`,
        );
    }
});


test("combined ranged state survives serialization and deterministic replay", () => {
    const original =
        createScenario(
            "minigun",

            12345,

            true,
        );


    for (
        let index = 0;
        index < 200;
        index++
    ) {
        runTick(original);
    }


    const restored =
        JSON.parse(
            JSON.stringify(original),
        );

    assert.deepEqual(
        restored,

        original,
    );


    for (
        let index = 0;
        index < 800;
        index++
    ) {
        const firing =
            index % 100 < 75;

        const originalResult =
            runTick(
                original,

                firing,
            );

        const restoredResult =
            runTick(
                restored,

                firing,
            );

        assert.deepEqual(
            originalResult,

            restoredResult,

            `Replay result mismatch at tick ${original.tick}`,
        );

        assert.deepEqual(
            original,

            restored,

            `Replay state mismatch at tick ${original.tick}`,
        );
    }
});


test("individual ranged resource bonuses remain consistent during prolonged combat", () => {
    const weapon =
        findWeapon(
            "minigun",

            (weapon, statistics) =>
                statistics.speedBonus > 0 &&

                statistics.staminaBonus > 0,
        );

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    const state =
        createScenario(
            "minigun",

            weapon.seed,
        );


    for (
        let index = 0;
        index < 300;
        index++
    ) {
        runTick(state);

        const bonuses =
            resolveEquippedWeaponResourceBonuses(
                state.players.alice,

                undefined,

                statistics,
            );

        assert.equal(
            bonuses.speedBonus,

            statistics.speedBonus,
        );

        assert.equal(
            bonuses.staminaBonus,

            statistics.staminaBonus,
        );

        assert.ok(
            bonuses.speedBonus <= 30,
        );

        assert.ok(
            bonuses.staminaBonus <= 30,
        );
    }
});


test("infection removes ammunition and HUD without mutating existing projectiles", () => {
    const state =
        createScenario(
            "minigun",

            12345,
        );

    const result =
        runTick(state);

    assert.equal(
        result.shots,

        1,
    );

    assert.ok(
        state.projectiles.active.length > 0,
    );

    const originalProjectiles =
        structuredClone(
            state.projectiles.active,
        );


    const player =
        state.players.alice;

    player.faction = "zombie";


    synchronizeIndividualRangedAmmunition(
        state.ammunition,

        player,

        true,

        state.weapons.alice,
    );


    assert.equal(
        getPlayerRangedAmmunition(
            state.ammunition,

            player.body,
        ),

        undefined,
    );


    assert.equal(
        getHud(state),

        null,
    );


    assert.deepEqual(
        state.projectiles.active,

        originalProjectiles,
    );


    const nextResult =
        runTick(state);

    assert.equal(
        nextResult.shots,

        0,
    );
});
