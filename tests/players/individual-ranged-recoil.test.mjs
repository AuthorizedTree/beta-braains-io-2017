import {
    createShooterRecoilState,

    applyShooterRecoil,

    getShooterRecoilVelocity,
} from "../../src/combat/shooter-recoil.ts";

import {
    decodeWeaponModifierValue,
} from "../../src/weapons/weapon-modifier-ranges.ts";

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
    getRangedRecoilSpeed,
} from "../../src/weapons/ranged-recoil-definitions.ts";

import {
    synchronizeIndividualRangedAmmunition,
    getPlayerRangedAmmunition,
    createRangedAmmunitionSnapshot,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    createRangedFireState,
    createRangedProjectileState,
    processDevelopmentRangedFire,
    getRangedProjectileProfile,
    resolveIndividualRangedRecoil,
} from "../../src/weapons/ranged-prototype.ts";

import {
    createKnockbackState,
    getKnockbackVelocity,
    applyZombieKnockback,
} from "../../src/combat/player-knockback.ts";

import {
    processManualRangedReloadPress,
} from "../../src/weapons/ranged-reload.ts";


const TICK_RATE = 20;
const SCALE = 30;
const START_TICK = 100;


// Select a weapon with positive base recoil.
const TEST_WEAPON_ID =
    RANGED_WEAPON_IDS.find(
        weaponId =>
            getRangedRecoilSpeed(weaponId) > 0,
    );

assert.ok(
    TEST_WEAPON_ID,
    "No ranged weapon with positive recoil found",
);


function findRecoilWeapon(
    rarity,

    weaponId = TEST_WEAPON_ID,

    instanceId = 1,
) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                instanceId,
                weaponId,
                seed,
            );

        if (
            weapon.rarity === rarity &&

            weapon.modifiers.some(
                modifier =>
                    modifier.modifierId ===
                    "recoil",
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        `Recoil weapon not found: ${rarity} ${weaponId}`,
    );
}


function findNormalWeapon(
    weaponId = TEST_WEAPON_ID,

    instanceId = 1,
) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                instanceId,
                weaponId,
                seed,
            );

        if (weapon.rarity === "normal") {
            return weapon;
        }
    }

    throw new Error(
        `Normal weapon not found: ${weaponId}`,
    );
}


function createFixture(weapon) {
    const player =
        createCharacterPlayerState(
            1,
            0,
            "human",
        );

    player.firePress = 0;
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

        recoilEnabled: true,

        accuracySpreadEnabled: false,

        knockbackEffects:
            createKnockbackState(),

        blockers: [],

        tick: START_TICK,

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


function getRecoilVelocity(fixture) {
    return getKnockbackVelocity(
        fixture.context.knockbackEffects,

        fixture.player.body,
    );
}


function fire(
    fixture,

    tick = START_TICK,
) {
    fixture.context.tick = tick;

    fixture.player.firePress =
        (fixture.player.firePress + 1) % 256;

    return processDevelopmentRangedFire(
        fixture.context,
    );
}


function assertClose(
    actual,
    expected,
    tolerance = 1e-7,
) {
    assert.ok(
        Math.abs(actual - expected) <= tolerance,

        `Expected ${expected}, received ${actual}`,
    );
}


/**
 * Calculate the expected result using
 * the existing knockback implementation.
 *
 * This preserves its established velocity
 * limits and accumulation rules.
 */
function expectedRecoilVelocity(
    player,

    recoilSpeed,
) {
    const effects =
        createKnockbackState();

    const angle =
        player.aim * Math.PI * 2 / 65536;

    if (recoilSpeed > 0) {
        applyZombieKnockback(
            effects,

            player,

            -Math.cos(angle),

            -Math.sin(angle),

            recoilSpeed,

            true,

            true,
        );
    }

    return getKnockbackVelocity(
        effects,

        player.body,
    );
}
test("individual recoil overrides the base recoil statistic", () => {
    assert.equal(
        resolveIndividualRangedRecoil(
            TEST_WEAPON_ID,
            75,
        ),
        75,
    );

    assert.equal(
        resolveIndividualRangedRecoil(
            TEST_WEAPON_ID,
        ),
        getRangedRecoilSpeed(
            TEST_WEAPON_ID,
        ),
    );

    assert.equal(
        resolveIndividualRangedRecoil(
            TEST_WEAPON_ID,
            0,
        ),
        0,
    );
});
test("invalid individual recoil values are rejected", () => {
    for (const value of [
        -1,
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () =>
                resolveIndividualRangedRecoil(
                    TEST_WEAPON_ID,
                    value,
                ),

            RangeError,
        );
    }
});
test("individual ammunition stores generated recoil statistics", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findRecoilWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        assert.equal(
            getAmmo(fixture)
                .instanceRecoilSpeed,

            statistics.recoilSpeed,
        );

        assert.ok(
            statistics.recoilSpeed >
                getRangedRecoilSpeed(
                    weapon.weaponId,
                ),
        );
    }
});
test("Normal weapons preserve base recoil statistics", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const fixture =
            createFixture(
                findNormalWeapon(
                    weaponId,
                ),
            );

        assert.equal(
            getAmmo(fixture)
                .instanceRecoilSpeed,

            getRangedRecoilSpeed(
                weaponId,
            ),

            `Base recoil mismatch: ${weaponId}`,
        );
    }
});

test("accepted shots apply the generated individual recoil", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findRecoilWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        const expected =
            expectedRecoilVelocity(
                fixture.player,

                statistics.recoilSpeed,
            );

        assert.equal(
            fire(fixture),
            1,
        );

        const actual =
            getRecoilVelocity(fixture);

        assertClose(
            actual.x,
            expected.x,
        );

        assertClose(
            actual.y,
            expected.y,
        );

        assert.ok(actual.x < 0);
    }
});

test("individual recoil acts opposite to the synchronized aim", () => {
    for (const [aim, x, y] of [
        [0, -1, 0],
        [16384, 0, -1],
        [32768, 1, 0],
        [49152, 0, 1],
    ]) {
        const fixture =
            createFixture(
                findRecoilWeapon(
                    "legendary",
                ),
            );

        fixture.player.aim = aim;

        assert.equal(
            fire(fixture),
            1,
        );

        const velocity =
            getRecoilVelocity(fixture);

        const magnitude =
            Math.hypot(
                velocity.x,
                velocity.y,
            );

        assert.ok(magnitude > 0);

        assertClose(
            velocity.x / magnitude,
            x,
        );

        assertClose(
            velocity.y / magnitude,
            y,
        );
    }
});
test("cooldown-rejected shots do not apply additional recoil", () => {
    const fixture =
        createFixture(
            findRecoilWeapon(
                "legendary",
            ),
        );

    assert.equal(
        fire(fixture),
        1,
    );

    const before =
        structuredClone(
            fixture.context.knockbackEffects,
        );

    const loadedAmmo =
        getAmmo(fixture).loadedAmmo;

    // A second request during the same
    // simulation tick must be rejected.
    assert.equal(
        fire(
            fixture,
            START_TICK,
        ),
        0,
    );

    assert.deepEqual(
        fixture.context.knockbackEffects,

        before,
    );

    assert.equal(
        getAmmo(fixture).loadedAmmo,

        loadedAmmo,
    );
});
test("empty magazines do not apply shooter recoil", () => {
    const fixture =
        createFixture(
            findRecoilWeapon(
                "legendary",
            ),
        );

    getAmmo(fixture).loadedAmmo = 0;

    assert.equal(
        fire(fixture),
        0,
    );

    const velocity =
        getRecoilVelocity(fixture);

    assertClose(velocity.x, 0);
    assertClose(velocity.y, 0);
});
test("active magazine reloads prevent additional recoil", () => {
    const fixture =
        createFixture(
            findRecoilWeapon(
                "legendary",
            ),
        );

    const ammunition =
        getAmmo(fixture);

    ammunition.loadedAmmo = 1;

    // Ensure the magazine is not full.
    assert.ok(
        ammunition.magazineCapacity > 1,
    );

    ammunition.reserveAmmo = 10;

    processManualRangedReloadPress(
        fixture.ammunition,

        {},

        fixture.player,

        1,

        START_TICK,

        TICK_RATE,

        true,
    );

    assert.ok(
        ammunition.reloadUntilTick >
            START_TICK,
    );

    assert.equal(
        fire(
            fixture,
            START_TICK + 1,
        ),
        0,
    );

    assertClose(
        getRecoilVelocity(fixture).x,
        0,
    );

    assertClose(
        getRecoilVelocity(fixture).y,
        0,
    );
});
test("disabled recoil does not affect accepted projectile firing", () => {
    const fixture =
        createFixture(
            findRecoilWeapon(
                "legendary",
            ),
        );

    fixture.context.recoilEnabled =
        false;

    assert.equal(
        fire(fixture),
        1,
    );

    assert.ok(
        fixture.context.projectiles
            .active.length > 0,
    );

    assertClose(
        getRecoilVelocity(fixture).x,
        0,
    );

    assertClose(
        getRecoilVelocity(fixture).y,
        0,
    );
});

test("shotgun applies individual recoil once per accepted shot", () => {
    const weapon =
        findRecoilWeapon(
            "legendary",
            "shotgun",
        );

    const fixture =
        createFixture(weapon);

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assert.ok(
        statistics.recoilSpeed > 0,
    );

    const expected =
        expectedRecoilVelocity(
            fixture.player,

            statistics.recoilSpeed,
        );

    assert.equal(
        fire(fixture),
        1,
    );

    assert.equal(
        fixture.context.projectiles
            .active.length,

        getRangedProjectileProfile(
            "shotgun",
        ).spreadDegrees.length,
    );

    const actual =
        getRecoilVelocity(fixture);

    assertClose(
        actual.x,
        expected.x,
    );

    assertClose(
        actual.y,
        expected.y,
    );
});


test("individual recoil survives serialization and deterministic replay", () => {
    const weapon =
        findRecoilWeapon(
            "legendary",
        );

    const original =
        createFixture(weapon);

    assert.equal(
        fire(original),
        1,
    );

    const restored =
        createFixture(weapon);

    Object.assign(
        restored.player,

        structuredClone(
            original.player,
        ),
    );

    for (const key of [
        "cooldowns",
        "consumedPresses",
        "projectiles",
        "ammunition",
        "knockbackEffects",
    ]) {
        restored.context[key] =
            JSON.parse(
                JSON.stringify(
                    original.context[key],
                ),
            );
    }

    restored.context.tick =
        original.context.tick;

    restored.ammunition =
        restored.context.ammunition;

    assert.deepEqual(
        getRecoilVelocity(original),

        getRecoilVelocity(restored),
    );

    const snapshot =
        createRangedAmmunitionSnapshot(
            restored.ammunition,
        );

    const recoilSpeed =
        getAmmo(restored)
            .instanceRecoilSpeed;

    assert.ok(
        JSON.stringify(snapshot).includes(
            `"instanceRecoilSpeed":${recoilSpeed}`,
        ),
    );

    for (let tick = 101; tick <= 120; tick++) {
        const originalShots =
            fire(
                original,
                tick,
            );

        const restoredShots =
            fire(
                restored,
                tick,
            );

        assert.equal(
            originalShots,
            restoredShots,
        );

        assert.deepEqual(
            original.context.knockbackEffects,

            restored.context.knockbackEffects,
        );

        assert.deepEqual(
            original.context.cooldowns,

            restored.context.cooldowns,
        );

        assert.deepEqual(
            original.context.ammunition,

            restored.context.ammunition,
        );

        assert.deepEqual(
            original.context.projectiles,

            restored.context.projectiles,
        );
    }
});

test("independent shooter recoil does not modify ordinary knockback", () => {
    const weapon =
        findRecoilWeapon(
            "legendary",
        );

    const fixture =
        createFixture(weapon);

    // NEW: Initialize independent shooter recoil.
    const shooterRecoilEffects =
        createShooterRecoilState();

    // Supply the independent recoil state
    // to the ranged weapon processing context.
    fixture.context.shooterRecoilEffects =
        shooterRecoilEffects;

    // Capture ordinary knockback before firing.
    const knockbackBefore =
        structuredClone(
            fixture.context.knockbackEffects,
        );

    // Fire one accepted shot.
    assert.equal(
        fire(fixture),

        1,
    );

    // Retrieve independent shooter recoil.
    const recoil =
        getShooterRecoilVelocity(
            shooterRecoilEffects,

            fixture.player.body,
        );

    // Recoil must have a positive magnitude.
    assert.ok(
        Math.hypot(
            recoil.x,

            recoil.y,
        ) > 0,
    );

    // The player aims right, so recoil
    // must move the shooter left.
    assert.ok(
        recoil.x < 0,
    );

    assertClose(
        recoil.y,

        0,
    );

    // Ordinary external knockback must
    // remain completely unchanged.
    assert.deepEqual(
        fixture.context.knockbackEffects,

        knockbackBefore,
    );

    const knockback =
        getKnockbackVelocity(
            fixture.context.knockbackEffects,

            fixture.player.body,
        );

    assertClose(
        knockback.x,

        0,
    );

    assertClose(
        knockback.y,

        0,
    );
});
test("zero-base Normal ranged weapons do not produce shooter recoil", () => {
    let tested = 0;

    for (const weaponId of RANGED_WEAPON_IDS) {
        if (getRangedRecoilSpeed(weaponId) !== 0) {
            continue;
        }

        const weapon =
            findNormalWeapon(
                weaponId,
            );

        const fixture =
            createFixture(
                weapon,
            );

        const shooterRecoilEffects =
            createShooterRecoilState();

        fixture.context.shooterRecoilEffects =
            shooterRecoilEffects;

        assert.equal(
            getAmmo(fixture).instanceRecoilSpeed,

            0,
        );

        assert.equal(
            fire(fixture),

            1,

            `Expected accepted shot: ${weaponId}`,
        );

        const velocity =
            getShooterRecoilVelocity(
                shooterRecoilEffects,

                fixture.player.body,
            );

        assertClose(velocity.x, 0);
        assertClose(velocity.y, 0);

        tested++;
    }

    assert.ok(tested > 0);
});


test("zero-base modified ranged weapons apply their additive shooter recoil", () => {
    let tested = 0;

    for (const weaponId of RANGED_WEAPON_IDS) {
        if (getRangedRecoilSpeed(weaponId) !== 0) {
            continue;
        }

        for (const rarity of [
            "special",
            "rare",
            "legendary",
        ]) {
            const weapon =
                findRecoilWeapon(
                    rarity,

                    weaponId,
                );

            const modifier =
                weapon.modifiers.find(
                    candidate =>
                        candidate.modifierId ===
                        "recoil",
                );

            assert.ok(modifier);

            const bonus =
                decodeWeaponModifierValue(
                    "recoil",

                    modifier.scaledValue,

                    weapon.rarity,
                );

            const expectedRecoilSpeed =
                bonus / 10;

            const fixture =
                createFixture(
                    weapon,
                );

            const shooterRecoilEffects =
                createShooterRecoilState();

            fixture.context.shooterRecoilEffects =
                shooterRecoilEffects;

            assertClose(
                getAmmo(fixture).instanceRecoilSpeed,

                expectedRecoilSpeed,
            );

            assert.ok(
                expectedRecoilSpeed > 0 &&
                expectedRecoilSpeed <= 100,
            );

            // Calculate the expected movement using
            // the independent shooter recoil system.
            const expectedEffects =
                createShooterRecoilState();

            applyShooterRecoil(
                expectedEffects,

                fixture.player,

                0,

                expectedRecoilSpeed,

                true,
            );

            const expectedVelocity =
                getShooterRecoilVelocity(
                    expectedEffects,

                    fixture.player.body,
                );

            const knockbackBefore =
                structuredClone(
                    fixture.context.knockbackEffects,
                );

            assert.equal(
                fire(fixture),

                1,

                `Expected accepted shot: ${weaponId}`,
            );

            const actualVelocity =
                getShooterRecoilVelocity(
                    shooterRecoilEffects,

                    fixture.player.body,
                );

            assertClose(
                actualVelocity.x,

                expectedVelocity.x,
            );

            assertClose(
                actualVelocity.y,

                expectedVelocity.y,
            );

            assert.ok(
                actualVelocity.x < 0,

                `${weaponId}: recoil must oppose aim`,
            );

            assert.deepEqual(
                fixture.context.knockbackEffects,

                knockbackBefore,
            );

            tested++;
        }
    }

    assert.ok(tested > 0);
});


test("original shotgun and minigun recoil statistics remain unchanged", () => {
    assert.equal(
        getRangedRecoilSpeed("shotgun"),

        30,
    );

    assert.equal(
        getRangedRecoilSpeed("minigun"),

        8,
    );
});