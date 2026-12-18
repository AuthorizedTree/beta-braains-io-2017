import {
    calculateIndividualRecoilSpeed,
} from "../../src/weapons/individual-recoil-statistics.ts";

import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState,
} from "../../src/players/player-state.ts";

import {
    RANGED_WEAPON_IDS,
} from "../../src/weapons/ranged-definitions.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    getNormalWeaponStatistics,
} from "../../src/weapons/weapon-base-statistics.ts";

import {
    synchronizeIndividualRangedAmmunition,
    getPlayerRangedAmmunition,
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    createIndividualRangedHudSnapshot,
} from "../../src/weapons/individual-ranged-hud.ts";

import {
    resolveEquippedWeaponResourceBonuses,
} from "../../src/weapons/equipped-weapon-resource-bonuses.ts";


const TICK_RATE = 20;

const RARITIES = [
    "normal",
    "special",
    "rare",
    "legendary",
];

function findWeapon(
    weaponId,

    rarity,

    predicate = () => true,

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

        if (weapon.rarity !== rarity) {
            continue;
        }

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        if (predicate(weapon, statistics)) {
            return weapon;
        }
    }

    throw new Error(
        `Matching weapon not found: ${rarity} ${weaponId}`,
    );
}
function createFixture(weapon) {
    const player =
        createCharacterPlayerState(
            1,

            0,

            "human",
        );

    const ammunition = {};

    synchronizeIndividualRangedAmmunition(
        ammunition,

        player,

        true,

        weapon,
    );

    return {
        player,

        weapon,

        ammunition,

        statistics:
            calculateEffectiveWeaponStatistics(
                weapon,
            ),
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


function getHud(
    fixture,

    tick = 100,
) {
    return createIndividualRangedHudSnapshot(
        fixture.player,

        fixture.weapon,

        getPlayerRangedAmmunition(
            fixture.ammunition,

            fixture.player.body,
        ),

        tick,

        TICK_RATE,

        true,
    );
}

test("all ranged weapon and rarity combinations initialize individual ammunition correctly", () => {
    let verified = 0;

    for (const weaponId of RANGED_WEAPON_IDS) {
        for (const rarity of RARITIES) {
            const weapon =
                findWeapon(
                    weaponId,

                    rarity,
                );

            const fixture =
                createFixture(weapon);

            const ammunition =
                getAmmo(fixture);

            const statistics =
                fixture.statistics;

            assert.equal(
                ammunition.weaponInstanceId,

                weapon.instanceId,
            );

            assert.equal(
                ammunition.magazineCapacity,

                statistics.magazineCapacity,
            );

            assert.equal(
                ammunition.loadedAmmo,

                statistics.magazineCapacity,
            );

            assert.equal(
                ammunition.reserveAmmo,

                statistics.startingReserveAmmo,
            );

            assert.equal(
                ammunition.instanceReloadSeconds,

                statistics.reloadSeconds,
            );

            assert.equal(
                ammunition.instanceFireIntervalMs,

                statistics.fireIntervalMs,
            );

            assert.equal(
                ammunition.instanceRange,

                statistics.range,
            );

            assert.equal(
                ammunition.instanceKnockbackSpeed,

                statistics.knockbackSpeed,
            );

            assert.equal(
                ammunition.instanceRecoilSpeed,

                statistics.recoilSpeed,
            );

            verified++;
        }
    }

    assert.equal(
        verified,

        28,
    );
});

test("all Normal ranged weapons preserve unmodified gameplay statistics", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        const weapon =
            findWeapon(
                weaponId,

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
            weapon.modifiers.length,

            0,
        );

        for (
            const property of [
                "magazineCapacity",
                "startingReserveAmmo",
                "reloadSeconds",
                "fireIntervalMs",
                "range",
                "knockbackSpeed",
                "recoilSpeed",
            ]
        ) {
            assert.equal(
                statistics[property],

                base[property],

                `${weaponId}: ${property} changed`,
            );
        }

        assert.equal(statistics.speedBonus, 0);
        assert.equal(statistics.staminaBonus, 0);

        assert.equal(statistics.stunChancePercent, 0);
        assert.equal(statistics.stunDurationSeconds, 0);

        assert.equal(statistics.slowChancePercent, 0);
        assert.equal(statistics.slowDurationSeconds, 0);
    }
});

test("all individual ranged HUDs preserve authoritative weapon identity and ammunition", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        for (const rarity of RARITIES) {
            const weapon =
                findWeapon(
                    weaponId,

                    rarity,
                );

            const fixture =
                createFixture(weapon);

            const ammunition =
                getAmmo(fixture);

            const hud =
                getHud(fixture);

            assert.ok(hud);

            assert.equal(
                hud.instanceId,

                weapon.instanceId,
            );

            assert.equal(
                hud.weaponId,

                weapon.weaponId,
            );

            assert.equal(
                hud.rarity,

                weapon.rarity,
            );

            assert.equal(
                hud.magazineCapacity,

                ammunition.magazineCapacity,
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
                hud.reloading,

                false,
            );
        }
    }
});

test("individual ranged resource bonuses disappear when the owner becomes ineligible", () => {
    const weapon =
        findWeapon(
            "minigun",

            "legendary",

            (weapon, statistics) =>
                statistics.speedBonus > 0 &&

                statistics.staminaBonus > 0,
        );

    const fixture =
        createFixture(weapon);

    const activeBonuses =
        resolveEquippedWeaponResourceBonuses(
            fixture.player,

            undefined,

            fixture.statistics,
        );

    assert.equal(
        activeBonuses.speedBonus,

        fixture.statistics.speedBonus,
    );

    assert.equal(
        activeBonuses.staminaBonus,

        fixture.statistics.staminaBonus,
    );

    assert.ok(
        activeBonuses.speedBonus <= 30,
    );

    assert.ok(
        activeBonuses.staminaBonus <= 30,
    );

    fixture.player.faction = "zombie";

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            fixture.player,

            undefined,

            fixture.statistics,
        ),

        {
            speedBonus: 0,

            staminaBonus: 0,
        },
    );

    fixture.player.faction = "human";

    fixture.player.alive = false;

    assert.deepEqual(
        resolveEquippedWeaponResourceBonuses(
            fixture.player,

            undefined,

            fixture.statistics,
        ),

        {
            speedBonus: 0,

            staminaBonus: 0,
        },
    );
});

test("replacing an individual weapon prevents stale ammunition from appearing in the HUD", () => {
    const original =
        createWeaponInstance(
            1,

            "minigun",

            12345,
        );

    const replacement =
        createWeaponInstance(
            2,

            "minigun",

            41,
        );

    const fixture =
        createFixture(original);

    const originalHud =
        getHud(fixture);

    assert.ok(originalHud);

    assert.equal(
        originalHud.instanceId,

        1,
    );

    // The equipped weapon changes before
    // ammunition has been synchronized.
    fixture.weapon = replacement;

    assert.equal(
        getHud(fixture),

        null,
    );

    // Synchronize the replacement instance.
    synchronizeIndividualRangedAmmunition(
        fixture.ammunition,

        fixture.player,

        true,

        replacement,
    );

    const replacementHud =
        getHud(fixture);

    assert.ok(replacementHud);

    assert.equal(
        replacementHud.instanceId,

        2,
    );

    assert.equal(
        replacementHud.rarity,

        replacement.rarity,
    );
});

test("final ranged weapons preserve stun and slow modifier dependencies", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        for (
            let seed = 0;
            seed < 1000;
            seed++
        ) {
            const weapon =
                createWeaponInstance(
                    seed + 1,

                    weaponId,

                    seed,
                );

            const statistics =
                calculateEffectiveWeaponStatistics(
                    weapon,
                );

            for (
                const effect of [
                    "stun",
                    "slow",
                ]
            ) {
                const chance =
                    statistics[
                        `${effect}ChancePercent`
                    ];

                const duration =
                    statistics[
                        `${effect}DurationSeconds`
                    ];

                const durationModifier =
                    weapon.modifiers.find(
                        modifier =>
                            modifier.modifierId ===
                            `${effect}Duration`,
                    );

                assert.ok(
                    chance >= 0 &&
                    chance <= 100,
                );

                if (chance === 0) {
                    assert.equal(duration, 0);

                    assert.equal(
                        durationModifier,

                        undefined,
                    );
                } else {
                    assert.ok(duration > 0);

                    const maximum =
                        effect === "stun"
                            ? 1.5
                            : 3;

                    assert.ok(
                        duration <= maximum,
                    );

                    if (!durationModifier) {
                        assert.equal(
                            duration,

                            effect === "stun"
                                ? 0.5
                                : 1,
                        );
                    }
                }
            }
        }
    }
});

test("positive ranged recoil modifiers preserve the expanded recoil range", () => {
    const ranges = {
        special: [100, 300],

        rare: [300, 600],

        legendary: [600, 1000],
    };

    for (const weaponId of RANGED_WEAPON_IDS) {
        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        for (
            const rarity of [
                "special",
                "rare",
                "legendary",
            ]
        ) {
            const weapon =
                findWeapon(
                    weaponId,

                    rarity,

                    weapon =>
                        weapon.modifiers.some(
                            modifier =>
                                modifier.modifierId ===
                                "recoil",
                        ),
                );

            const statistics =
                calculateEffectiveWeaponStatistics(
                    weapon,
                );

            const recoil =
                weapon.modifiers.find(
                    modifier =>
                        modifier.modifierId ===
                        "recoil",
                );

            assert.ok(recoil);

            const [minimum, maximum] =
                ranges[rarity];

            assert.ok(
                recoil.scaledValue >= minimum,
            );

            assert.ok(
                recoil.scaledValue <= maximum,
            );

            const expected =
                calculateIndividualRecoilSpeed(
                    base.recoilSpeed,

                    recoil.scaledValue,
                );

            assert.ok(
                Math.abs(
                    statistics.recoilSpeed -
                    expected
                ) < 1e-8,

                `${weaponId}: incorrect individual recoil`,
            );
        }
    }
});
