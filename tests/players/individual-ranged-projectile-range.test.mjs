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
    getRangedWeaponRange,
} from "../../src/weapons/ranged-range-definitions.ts";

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

    POTATO_BOUNCE_CONFIG,
} from "../../src/weapons/ranged-prototype.ts";

import {
    createKnockbackState,
} from "../../src/combat/player-knockback.ts";


const TICK_RATE = 20;

const SCALE = 30;

const START_TICK = 100;


function findRangeWeapon(
    rarity,

    weaponId = "uzi",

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
                    "range",
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        `Range weapon not found: ${rarity} ${weaponId}`,
    );
}


function findNormalWeapon(
    weaponId,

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


function fire(fixture) {
    assert.equal(
        processDevelopmentRangedFire(
            fixture.context,
        ),

        1,
    );

    fixture.player.fireHeld = false;

    assert.ok(
        fixture.context.projectiles.active.length > 0,
    );

    return fixture.context.projectiles.active;
}


function advance(fixture) {
    fixture.context.tick++;

    assert.equal(
        processDevelopmentRangedFire(
            fixture.context,
        ),

        0,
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


function getMuzzleDistance(projectile) {
    return Math.hypot(
        projectile.x - 10 * SCALE,

        projectile.y - 10 * SCALE,
    );
}

test("individual ammunition stores the generated projectile range", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findRangeWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        assert.equal(
            getAmmo(fixture).instanceRange,

            statistics.range,
        );

        assert.ok(
            statistics.range > 0,
        );
    }
});

test("Normal individual weapons preserve base projectile range", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const weapon =
            findNormalWeapon(weaponId);

        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        assert.ok(base);

        assert.equal(
            base.category,
            "ranged",
        );

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        assert.equal(
            getAmmo(fixture).instanceRange,

            statistics.range,
        );

        assert.equal(
            statistics.range,

            base.range,

            `Base range mismatch: ${weaponId}`,
        );
    }
});

test("projectile creation uses individual effective range", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findRangeWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        const [projectile] =
            fire(fixture);

        const muzzleDistance =
            getMuzzleDistance(
                projectile,
            );

        assertClose(
            projectile.remainingRange,

            statistics.range -
                muzzleDistance,
        );

        assert.ok(
            projectile.remainingRange > 0,
        );
    }
});

test("legacy projectile creation falls back to the base weapon range", () => {
    const weapon =
        findNormalWeapon("uzi");

    const fixture =
        createFixture(weapon);

    // Exercise the original prototype path.
    delete fixture.context.ammunition;

    const [projectile] =
        fire(fixture);

    const expected =
        getRangedWeaponRange("uzi") -
        getMuzzleDistance(projectile);

    assertClose(
        projectile.remainingRange,

        expected,
    );
});

test("all shotgun pellets receive the individual weapon range", () => {
    const weapon =
        findRangeWeapon(
            "legendary",

            "shotgun",
        );

    const fixture =
        createFixture(weapon);

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    const projectiles =
        fire(fixture);

    assert.equal(
        projectiles.length,

        getRangedProjectileProfile(
            "shotgun",
        ).spreadDegrees.length,
    );

    for (const projectile of projectiles) {
        assertClose(
            projectile.remainingRange,

            statistics.range -
                getMuzzleDistance(
                    projectile,
                ),
        );
    }

    assert.equal(
        new Set(
            projectiles.map(
                projectile => projectile.id,
            ),
        ).size,

        projectiles.length,
    );
});

test("traveling projectiles consume their individual range budget", () => {
    const fixture =
        createFixture(
            findRangeWeapon("legendary"),
        );

    const [projectile] =
        fire(fixture);

    const initialRange =
        projectile.remainingRange;

    const expectedDistance =
        projectile.speed / TICK_RATE;

    assert.ok(
        initialRange > expectedDistance,
    );

    const initialX =
        projectile.x;

    advance(fixture);

    assert.equal(
        fixture.context.projectiles.active.length,

        1,
    );

    const updated =
        fixture.context.projectiles.active[0];

    assertClose(
        updated.remainingRange,

        initialRange - expectedDistance,
    );

    assertClose(
        updated.x,

        initialX + expectedDistance,
    );
});

test("individual projectiles expire when their range is exhausted", () => {
    const fixture =
        createFixture(
            findRangeWeapon("legendary"),
        );

    const [projectile] =
        fire(fixture);

    const expectedLifetimeTicks =
        Math.ceil(
            projectile.remainingRange /
                (
                    projectile.speed /
                    TICK_RATE
                ),
        );

    assert.ok(
        expectedLifetimeTicks > 0,
    );

    for (
        let index = 1;
        index < expectedLifetimeTicks;
        index++
    ) {
        advance(fixture);

        assert.equal(
            fixture.context.projectiles.active.length,

            1,
        );
    }

    advance(fixture);

    assert.equal(
        fixture.context.projectiles.active.length,

        0,
    );
});

test("replacing equipment does not change an existing projectile range", () => {
    const firstWeapon =
        findRangeWeapon(
            "legendary",

            "uzi",

            1,
        );

    const replacement =
        findNormalWeapon(
            "uzi",

            2,
        );

    const fixture =
        createFixture(firstWeapon);

    const [projectile] =
        fire(fixture);

    const projectileId =
        projectile.id;

    const originalRange =
        projectile.remainingRange;

    const distancePerTick =
        projectile.speed / TICK_RATE;

    synchronizeIndividualRangedAmmunition(
        fixture.ammunition,

        fixture.player,

        true,

        replacement,
    );

    assert.equal(
        getAmmo(fixture).weaponInstanceId,

        2,
    );

    assertClose(
        projectile.remainingRange,

        originalRange,
    );

    advance(fixture);

    const updated =
        fixture.context.projectiles.active.find(
            candidate =>
                candidate.id === projectileId,
        );

    assert.ok(updated);

    assertClose(
        updated.remainingRange,

        originalRange - distancePerTick,
    );
});

test("individual potato range does not change post-impact bounce lifetime", () => {
    const weapon =
        findRangeWeapon(
            "legendary",

            "potato-gun",
        );

    const fixture =
        createFixture(weapon);

    const [projectile] =
        fire(fixture);

    const statistics =
        calculateEffectiveWeaponStatistics(
            weapon,
        );

    assertClose(
        projectile.remainingRange,

        statistics.range -
            getMuzzleDistance(
                projectile,
            ),
    );

    // Place a static obstruction within
    // the next projectile movement step.
    fixture.context.blockers.push({
        x: projectile.x + 10,

        y: projectile.y,

        width: 4,

        height: 80,

        angle: 0,
    });

    advance(fixture);

    assert.equal(
        fixture.context.projectiles.active.length,

        1,
    );

    const bouncing =
        fixture.context.projectiles.active[0];

    assert.equal(
        bouncing.remainingRange,

        0,
    );

    assert.equal(
        bouncing.bounceUntilTick,

        fixture.context.tick +
            Math.ceil(
                POTATO_BOUNCE_CONFIG
                    .lifetimeSeconds *
                    TICK_RATE,
            ),
    );
});

test("individual projectile range survives serialization and deterministic replay", () => {
    const weapon =
        findRangeWeapon("legendary");

    const original =
        createFixture(weapon);

    fire(original);

    advance(original);

    const restored =
        createFixture(weapon);

    Object.assign(
        restored.player,

        structuredClone(
            original.player,
        ),
    );

    restored.context.tick =
        original.context.tick;

    restored.context.projectiles =
        structuredClone(
            original.context.projectiles,
        );

    restored.context.cooldowns =
        structuredClone(
            original.context.cooldowns,
        );

    restored.context.consumedPresses =
        structuredClone(
            original.context.consumedPresses,
        );

    restored.context.ammunition =
        structuredClone(
            original.context.ammunition,
        );

    restored.ammunition =
        restored.context.ammunition;

    const snapshot =
        createRangedAmmunitionSnapshot(
            restored.ammunition,
        );

    const range =
        getAmmo(restored).instanceRange;

    assert.ok(
        JSON.stringify(snapshot)
            .includes(
                `"instanceRange":${range}`,
            ),
    );

    for (let tick = 0; tick < 100; tick++) {
        advance(original);

        advance(restored);

        assert.deepEqual(
            original.context.projectiles,

            restored.context.projectiles,
        );
    }
});
