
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

    getRangedImpactProfile,

    RANGED_WEAPON_IDS,
} from "../../src/weapons/ranged-definitions.ts";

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

    resolveIndividualRangedImpact,
} from "../../src/weapons/ranged-prototype.ts";

import {
    createKnockbackState,

    getKnockbackVelocity,
} from "../../src/combat/player-knockback.ts";


const TICK_RATE = 20;

const SCALE = 30;

const START_TICK = 100;


function findForceWeapon(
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
                    "bulletForce",
            )
        ) {
            return weapon;
        }
    }

    throw new Error(
        `Bullet force weapon not found: ${rarity} ${weaponId}`,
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

    const positions = {
        1: {
            x: 300,
            y: 300,
        },
    };

    const debrisHits = [];

    const context = {
        players: {
            human: player,
        },

        world: {
            bodyOf(id) {
                const position =
                    positions[id];

                if (!position) {
                    return undefined;
                }

                return {
                    getPosition() {
                        return {
                            x: position.x / SCALE,

                            y: position.y / SCALE,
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

        applyDebrisKnockback(
            bodyId,
            directionX,
            directionY,
            strength,
            impactPoint,
        ) {
            debrisHits.push({
                bodyId,
                directionX,
                directionY,
                strength,
                impactPoint,
            });
        },
    };

    return {
        weapon,
        player,
        ammunition,
        positions,
        debrisHits,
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


function addZombieAt(
    fixture,
    x,
    y,
) {
    const zombie =
        createCharacterPlayerState(
            2,
            1,
            "green-zombie",
        );

    fixture.context.players.zombie =
        zombie;

    fixture.positions[2] = {
        x,
        y,
    };

    return zombie;
}
test("individual impact resolution preserves the shared base profile", () => {
    const base = Object.freeze({
        knockbackSpeed: 180,

        debrisImpulse: 12,
    });

    const modified =
        resolveIndividualRangedImpact(
            base,

            225,
        );

    assert.deepEqual(
        modified,

        {
            knockbackSpeed: 225,

            debrisImpulse: 12,
        },
    );

    assert.equal(
        base.knockbackSpeed,
        180,
    );

    assert.notEqual(
        modified,
        base,
    );
});
test("invalid individual knockback values are rejected", () => {
    const base = {
        knockbackSpeed: 180,

        debrisImpulse: 12,
    };

    for (const value of [
        -1,
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () =>
                resolveIndividualRangedImpact(
                    base,
                    value,
                ),

            RangeError,
        );
    }

    assert.equal(
        resolveIndividualRangedImpact(
            base,
            0,
        ).knockbackSpeed,

        0,
    );
});
test("individual ammunition stores generated bullet force statistics", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findForceWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        assert.equal(
            getAmmo(fixture)
                .instanceKnockbackSpeed,

            statistics.knockbackSpeed,
        );
    }
});
test("Normal weapons preserve base impact statistics", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const weapon =
            findNormalWeapon(weaponId);

        const fixture =
            createFixture(weapon);

        const base =
            getRangedImpactProfile(
                weaponId,
            );

        assert.equal(
            getAmmo(fixture)
                .instanceKnockbackSpeed,

            base.knockbackSpeed,

            `Base impact mismatch: ${weaponId}`,
        );
    }
});
test("projectiles capture individual effective bullet force", () => {
    for (const rarity of [
        "special",
        "rare",
        "legendary",
    ]) {
        const weapon =
            findForceWeapon(rarity);

        const fixture =
            createFixture(weapon);

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        const [projectile] =
            fire(fixture);

        assertClose(
            projectile.impact.knockbackSpeed,

            statistics.knockbackSpeed,
        );

        assert.equal(
            projectile.impact.debrisImpulse,

            getRangedImpactProfile(
                weapon.weaponId,
            ).debrisImpulse,
        );
    }
});
test("legacy projectiles preserve original impact profiles", () => {
    const fixture =
        createFixture(
            findNormalWeapon("uzi"),
        );

    delete fixture.context.ammunition;

    const [projectile] =
        fire(fixture);

    const base =
        getRangedImpactProfile("uzi");

    assertClose(
        projectile.impact.knockbackSpeed,

        base.knockbackSpeed,
    );

    assertClose(
        projectile.impact.debrisImpulse,

        base.debrisImpulse,
    );
});
test("shotgun pellets distribute individual bullet force", () => {
    const weapon =
        findForceWeapon(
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

    const pelletCount =
        getRangedProjectileProfile(
            "shotgun",
        ).spreadDegrees.length;

    assert.equal(
        projectiles.length,

        pelletCount,
    );

    for (const projectile of projectiles) {
        assertClose(
            projectile.impact.knockbackSpeed,

            statistics.knockbackSpeed /
                pelletCount,
        );
    }

    const totalKnockback =
        projectiles.reduce(
            (total, projectile) =>
                total +
                projectile.impact.knockbackSpeed,

            0,
        );

    assertClose(
        totalKnockback,

        statistics.knockbackSpeed,
    );

    const totalDebrisImpulse =
        projectiles.reduce(
            (total, projectile) =>
                total +
                projectile.impact.debrisImpulse,

            0,
        );

    assertClose(
        totalDebrisImpulse,

        getRangedImpactProfile(
            "shotgun",
        ).debrisImpulse,
    );
});

test("individual projectile impact applies generated player knockback", () => {
    const normal =
        createFixture(
            findNormalWeapon("uzi"),
        );

    const modified =
        createFixture(
            findForceWeapon(
                "legendary",

                "uzi",
            ),
        );

    const results = [];

    for (const fixture of [
        normal,
        modified,
    ]) {
        const [projectile] =
            fire(fixture);

        // Place the target after projectile creation
        // to isolate the traveling impact path.
        const zombie =
            addZombieAt(
                fixture,

                projectile.x + 50,

                projectile.y,
            );

        for (let tick = 0; tick < 10; tick++) {
            if (
                fixture.context.projectiles
                    .active.length === 0
            ) {
                break;
            }

            advance(fixture);
        }

        assert.equal(
            fixture.context.projectiles
                .active.length,

            0,
        );

        const velocity =
            getKnockbackVelocity(
                fixture.context.knockbackEffects,

                zombie.body,
            );

        assert.ok(
            velocity.x > 0,
        );

        results.push(
            velocity.x,
        );
    }

    assert.ok(
        results[1] > results[0],

        "Modified weapon should apply greater knockback",
    );
});
test("individual bullet force preserves existing debris impulse", () => {
    const fixture =
        createFixture(
            findForceWeapon("legendary"),
        );

    const [projectile] =
        fire(fixture);

    fixture.context.blockers.push({
        x: projectile.x + 10,

        y: projectile.y,

        width: 4,

        height: 80,

        angle: 0,

        bodyId: 99,
    });

    advance(fixture);

    assert.equal(
        fixture.debrisHits.length,

        1,
    );

    assert.equal(
        fixture.debrisHits[0].bodyId,

        99,
    );

    assertClose(
        fixture.debrisHits[0].strength,

        getRangedImpactProfile(
            fixture.weapon.weaponId,
        ).debrisImpulse,
    );

    assert.equal(
        fixture.context.projectiles
            .active.length,

        0,
    );
});
test("replacing equipment preserves existing projectile impact", () => {
    const fixture =
        createFixture(
            findForceWeapon(
                "legendary",

                "uzi",

                1,
            ),
        );

    const [projectile] =
        fire(fixture);

    const originalImpact =
        structuredClone(
            projectile.impact,
        );

    const replacement =
        findNormalWeapon(
            "uzi",

            2,
        );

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

    assert.notEqual(
        getAmmo(fixture)
            .instanceKnockbackSpeed,

        originalImpact.knockbackSpeed,
    );

    assert.deepEqual(
        projectile.impact,

        originalImpact,
    );

    advance(fixture);

    assert.deepEqual(
        fixture.context.projectiles
            .active[0].impact,

        originalImpact,
    );
});

test("individual projectile impact survives serialization and replay", () => {
    const weapon =
        findForceWeapon("legendary");

    const original =
        createFixture(weapon);

    const [projectile] =
        fire(original);

    addZombieAt(
        original,

        projectile.x + 100,

        projectile.y,
    );

    const restored =
        createFixture(weapon);

    Object.assign(
        restored.player,

        structuredClone(
            original.player,
        ),
    );

    addZombieAt(
        restored,

        original.positions[2].x,

        original.positions[2].y,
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

    const expected =
        getAmmo(restored)
            .instanceKnockbackSpeed;

    assert.ok(
        JSON.stringify(snapshot)
            .includes(
                `"instanceKnockbackSpeed":${expected}`,
            ),
    );

    for (let tick = 0; tick < 20; tick++) {
        advance(original);

        advance(restored);

        assert.deepEqual(
            original.context.projectiles,

            restored.context.projectiles,
        );

        assert.deepEqual(
            original.context.knockbackEffects,

            restored.context.knockbackEffects,
        );
    }

    assert.equal(
        original.context.projectiles
            .active.length,

        0,
    );

    const velocity =
        getKnockbackVelocity(
            original.context.knockbackEffects,

            2,
        );

    assert.ok(
        velocity.x > 0,
    );
});

test("traveling projectile impacts report individual status effects", () => {
    const fixture =
        createFixture(
            findNormalWeapon("uzi"),
        );

    const impacts = [];

    const profile = {
        instanceId: 1,

        seed: 12345,

        stunChancePercent: 5,

        stunDurationSeconds: 1,

        slowChancePercent: 8,

        slowDurationSeconds: 2,
    };

    fixture.context.getStatusEffects =
        () => profile;

    fixture.context.onStatusImpact =
        impact => {
            impacts.push(impact);
        };

    const [projectile] =
        fire(fixture);

    assert.deepEqual(
        projectile.statusEffects,

        profile,
    );

    assert.notEqual(
        projectile.statusEffects,

        profile,
    );

    // Equip another configuration after firing.
    fixture.context.getStatusEffects =
        () => undefined;

    addZombieAt(
        fixture,

        projectile.x + 50,

        projectile.y,
    );

    for (let tick = 0; tick < 20; tick++) {
        if (
            fixture.context.projectiles
                .active.length === 0
        ) {
            break;
        }

        advance(fixture);
    }

    assert.equal(
        impacts.length,

        1,
    );

    assert.equal(
        impacts[0].projectileId,

        projectile.id,
    );

    assert.equal(
        impacts[0].targetId,

        "zombie",
    );

    assert.deepEqual(
        impacts[0].effects,

        profile,
    );
});


test("wall impacts do not report ranged status effects", () => {
    const fixture =
        createFixture(
            findNormalWeapon("uzi"),
        );

    const impacts = [];

    fixture.context.getStatusEffects =
        () => ({
            instanceId: 1,

            seed: 12345,

            stunChancePercent: 10,

            stunDurationSeconds: 1,

            slowChancePercent: 10,

            slowDurationSeconds: 2,
        });

    fixture.context.onStatusImpact =
        impact => impacts.push(impact);

    const [projectile] =
        fire(fixture);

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

        0,
    );

    assert.equal(
        impacts.length,

        0,
    );
});
