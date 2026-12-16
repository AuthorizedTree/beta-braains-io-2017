
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    getWeaponModifierRange,

    decodeWeaponModifierValue,
} from "../../src/weapons/weapon-modifier-ranges.ts";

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
    WEAPON_GENERATION_VERSION,
} from "../../src/weapons/weapon-modifier-generation.ts";

import {
    RANGED_WEAPON_IDS,
} from "../../src/weapons/ranged-definitions.ts";


const RECOIL_RANGES = {
    special: [100, 300],

    rare: [300, 600],

    legendary: [600, 1000],
};


test("recoil balance changes use generation version eight", () => {
    assert.equal(
        WEAPON_GENERATION_VERSION,
        8,
    );
});



test("recoil modifier ranges support the new percentage boundaries", () => {
    for (const [rarity, bounds] of
        Object.entries(RECOIL_RANGES)
    ) {
        const [minimum, maximum] = bounds;

        const range =
            getWeaponModifierRange(
                "recoil",

                rarity,
            );

        assert.ok(
            range,
            `Missing recoil range: ${rarity}`,
        );

        assert.equal(
            range.min,
            minimum,
            `Incorrect minimum: ${rarity}`,
        );

        assert.equal(
            range.max,
            maximum,
            `Incorrect maximum: ${rarity}`,
        );

        assert.equal(range.scale, 1);

        assert.equal(range.unit, "percent");

        assert.equal(
            decodeWeaponModifierValue(
                "recoil",
                minimum,
                rarity,
            ),
            minimum,
        );

        assert.equal(
            decodeWeaponModifierValue(
                "recoil",
                maximum,
                rarity,
            ),
            maximum,
        );
    }
});



test("generated recoil modifiers remain within the new rarity ranges", () => {
    const observedRarities = new Set();

    for (const weaponId of RANGED_WEAPON_IDS) {
        for (let seed = 0; seed < 1000; seed++) {
            const weapon =
                createWeaponInstance(
                    1,
                    weaponId,
                    seed,
                );

            const modifier =
                weapon.modifiers.find(
                    candidate =>
                        candidate.modifierId ===
                        "recoil",
                );

            if (!modifier) {
                continue;
            }

            const bounds =
                RECOIL_RANGES[weapon.rarity];

            assert.ok(bounds);

            const value =
                decodeWeaponModifierValue(
                    "recoil",

                    modifier.scaledValue,

                    weapon.rarity,
                );
            
            assert.ok(
                value >= bounds[0] &&
                value <= bounds[1],

                `${weaponId}, rarity=${weapon.rarity}, ` +
                `seed=${seed}, ` +
                `scaledValue=${modifier.scaledValue}, ` +
                `decodedValue=${value}, ` +
                `expected=${bounds[0]} to ${bounds[1]}`,
            );

            observedRarities.add(
                weapon.rarity,
            );
        }
    }

    assert.equal(
        observedRarities.size,
        3,
    );
});


test("positive recoil modifiers increase effective recoil", () => {
    let tested = 0;

    for (const weaponId of RANGED_WEAPON_IDS) {
        const base =
            getNormalWeaponStatistics(
                weaponId,
            );

        for (let seed = 0; seed < 1000; seed++) {
            const weapon =
                createWeaponInstance(
                    1,
                    weaponId,
                    seed,
                );

            const modifier =
                weapon.modifiers.find(
                    candidate =>
                        candidate.modifierId ===
                        "recoil",
                );

            if (!modifier) {
                continue;
            }

            const bonus =
                decodeWeaponModifierValue(
                    "recoil",

                    modifier.scaledValue,

                    weapon.rarity,
                );

            const statistics =
                calculateEffectiveWeaponStatistics(
                    weapon,
                );

            const expected =
                base.recoilSpeed *
                (1 + bonus / 100);

            assert.ok(
                Math.abs(
                    statistics.recoilSpeed -
                    expected
                ) <= 1e-7,
            );

            if (base.recoilSpeed > 0) {
                assert.ok(
                    statistics.recoilSpeed >
                    base.recoilSpeed,
                );

                tested++;
            }
        }
    }

    assert.ok(tested > 0);
});


test("Normal weapons preserve their base recoil", () => {
    for (const weaponId of RANGED_WEAPON_IDS) {
        let normalFound = false;

        for (let seed = 0; seed < 1000; seed++) {
            const weapon =
                createWeaponInstance(
                    1,
                    weaponId,
                    seed,
                );

            if (weapon.rarity !== "normal") {
                continue;
            }

            const base =
                getNormalWeaponStatistics(
                    weaponId,
                );

            const statistics =
                calculateEffectiveWeaponStatistics(
                    weapon,
                );

            assert.equal(
                statistics.recoilSpeed,
                base.recoilSpeed,
            );

            normalFound = true;

            break;
        }

        assert.ok(normalFound);
    }
});
