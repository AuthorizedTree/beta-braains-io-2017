
import test from "node:test";

import assert from "node:assert/strict";

import {
    WEAPON_RARITY_IDS,

    WEAPON_RARITY_DEFINITIONS,

    isWeaponRarityId,

    getWeaponRarityDefinition,

    compareWeaponRarities,

    selectWeaponRarity

} from "../../src/weapons/weapon-rarity.ts";


/**
 * Test 1
 */
test("registers exactly four weapon rarities", () => {

    assert.deepEqual(
        WEAPON_RARITY_IDS,

        [
            "normal",
            "special",
            "rare",
            "legendary"
        ]
    );
});


/**
 * Test 2
 */
test("preserves immutable weapon rarity definitions", () => {

    assert.ok(
        Object.isFrozen(
            WEAPON_RARITY_IDS
        )
    );

    assert.ok(
        Object.isFrozen(
            WEAPON_RARITY_DEFINITIONS
        )
    );

    for (
        const id of WEAPON_RARITY_IDS
    ) {
        assert.ok(
            Object.isFrozen(
                getWeaponRarityDefinition(id)
            )
        );
    }
});


/**
 * Test 3
 */
test("preserves the configured rarity probabilities", () => {

    const expected = {
        normal: 0.50,
        special: 0.25,
        rare: 0.15,
        legendary: 0.10
    };

    for (
        const id of WEAPON_RARITY_IDS
    ) {

        assert.equal(
            getWeaponRarityDefinition(id)
                .probability,

            expected[id]
        );
    }
});


/**
 * Test 4
 */
test("weapon rarity probabilities sum to one", () => {

    const total =
        WEAPON_RARITY_IDS.reduce(
            (sum, id) =>

                sum +
                getWeaponRarityDefinition(id)
                    .probability,

            0
        );

    assert.ok(
        Math.abs(total - 1) < 1e-12
    );
});


/**
 * Test 5
 */
test("validates supported weapon rarity identifiers", () => {

    for (
        const id of WEAPON_RARITY_IDS
    ) {
        assert.equal(
            isWeaponRarityId(id),
            true
        );
    }

    for (
        const invalid of [
            "epic",
            "mythical",
            "uncommon",
            "Normal",
            "constructor",
            "__proto__",
            "",
            null,
            undefined,
            123
        ]
    ) {
        assert.equal(
            isWeaponRarityId(invalid),
            false
        );
    }
});


/**
 * Test 6
 */
test("rejects unsupported rarity definition lookups", () => {

    assert.throws(
        () => getWeaponRarityDefinition("epic"),

        /Unsupported weapon rarity/
    );

    assert.throws(
        () => getWeaponRarityDefinition(null),

        /Unsupported weapon rarity/
    );
});


/**
 * Test 7
 */
test("assigns consistent rarity ranks and display colors", () => {

    for (
        let index = 0;

        index < WEAPON_RARITY_IDS.length;

        index++
    ) {

        const id =
            WEAPON_RARITY_IDS[index];

        const definition =
            getWeaponRarityDefinition(id);

        assert.equal(
            definition.id,
            id
        );

        assert.equal(
            definition.rank,
            index + 1
        );

        assert.match(
            definition.color,

            /^#[0-9A-Fa-f]{6}$/
        );

        assert.ok(
            definition.name.length > 0
        );
    }
});


/**
 * Test 8
 */
test("compares rarity ranks consistently", () => {

    assert.ok(
        compareWeaponRarities(
            "legendary",
            "normal"
        ) > 0
    );

    assert.ok(
        compareWeaponRarities(
            "special",
            "rare"
        ) < 0
    );

    assert.equal(
        compareWeaponRarities(
            "rare",
            "rare"
        ),

        0
    );
});


/**
 * Test 9
 */
test("selects weapon rarities at exact probability boundaries", () => {

    const cases = [
        [0, "normal"],

        [0.499999, "normal"],

        [0.50, "special"],

        [0.749999, "special"],

        [0.75, "rare"],

        [0.899999, "rare"],

        [0.90, "legendary"],

        [0.999999, "legendary"]
    ];

    for (
        const [roll, expected] of cases
    ) {

        assert.equal(
            selectWeaponRarity(roll),

            expected,

            `Incorrect rarity for roll ${roll}`
        );
    }
});


/**
 * Test 10
 */
test("rejects invalid normalized rarity rolls", () => {

    for (
        const invalid of [
            -1,
            -0.001,
            1,
            2,
            NaN,
            Infinity,
            -Infinity,
            undefined,
            null,
            "0.5"
        ]
    ) {

        assert.throws(
            () => selectWeaponRarity(invalid),

            /Invalid weapon rarity roll/
        );
    }
});


/**
 * Test 11
 */
test("produces the configured distribution across 10000 evenly spaced rolls", () => {

    const counts = {
        normal: 0,
        special: 0,
        rare: 0,
        legendary: 0
    };

    for (
        let index = 0;

        index < 10000;

        index++
    ) {

        const roll =
            (index + 0.5) / 10000;

        const rarity =
            selectWeaponRarity(roll);

        counts[rarity]++;
    }

    assert.deepEqual(
        counts,

        {
            normal: 5000,
            special: 2500,
            rare: 1500,
            legendary: 1000
        }
    );
});


/**
 * Test 12
 */
test("identical rarity rolls always produce identical results", () => {

    const rolls = [
        0.01,
        0.49,
        0.62,
        0.81,
        0.95
    ];

    const first =
        rolls.map(selectWeaponRarity);

    const second =
        rolls.map(selectWeaponRarity);

    assert.deepEqual(
        first,
        second
    );
});