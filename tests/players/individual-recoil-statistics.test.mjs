import { test } from "node:test";
import assert from "node:assert/strict";

import {
    MAX_RECOIL_BONUS_PERCENT,

    MAX_ADDITIONAL_RECOIL_SPEED,

    calculateIndividualRecoilSpeed,
} from "../../src/weapons/individual-recoil-statistics.ts";


function assertClose(
    actual,

    expected,
) {
    assert.ok(
        Math.abs(actual - expected) < 1e-8,

        `Expected ${expected}, received ${actual}`,
    );
}


test("maximum recoil balance constants remain correct", () => {
    assert.equal(
        MAX_RECOIL_BONUS_PERCENT,
        1000,
    );

    assert.equal(
        MAX_ADDITIONAL_RECOIL_SPEED,
        100,
    );
});


test("zero-base Normal weapons preserve zero recoil", () => {
    assert.equal(
        calculateIndividualRecoilSpeed(0, 0),

        0,
    );
});


test("positive-base Normal weapons preserve base recoil", () => {
    for (const base of [8, 30, 50]) {
        assert.equal(
            calculateIndividualRecoilSpeed(base, 0),

            base,
        );
    }
});


test("positive-base weapons receive additive recoil bonuses", () => {
    assertClose(
        calculateIndividualRecoilSpeed(50, 400),

        90,
    );

    assertClose(
        calculateIndividualRecoilSpeed(30, 400),

        70,
    );

    assertClose(
        calculateIndividualRecoilSpeed(8, 400),

        48,
    );
});


test("zero-base weapons gain recoil from positive modifiers", () => {
    assertClose(
        calculateIndividualRecoilSpeed(0, 100),

        10,
    );
});


test("Rare zero-base weapons receive correct recoil at 428 percent", () => {
    assertClose(
        calculateIndividualRecoilSpeed(0, 428),

        42.8,
    );
});


test("zero-base weapons support maximum Legendary recoil", () => {
    assertClose(
        calculateIndividualRecoilSpeed(0, 1000),

        100,
    );
});


test("maximum Legendary shotgun recoil is 130", () => {
    assertClose(
        calculateIndividualRecoilSpeed(30, 1000),

        130,
    );
});


test("maximum Legendary minigun recoil is 108", () => {
    assertClose(
        calculateIndividualRecoilSpeed(8, 1000),

        108,
    );
});


test("identical recoil modifiers grant identical additive bonuses", () => {
    for (const bonus of [
        100,
        300,
        428,
        600,
        800,
        1000,
    ]) {
        const expected =
            bonus / 10;

        for (const base of [0, 8, 30, 50]) {
            const effective =
                calculateIndividualRecoilSpeed(
                    base,

                    bonus,
                );

            assertClose(
                effective - base,

                expected,
            );
        }
    }
});


test("recoil modifiers respect rarity balance boundaries", () => {
    for (const [base, bonus, expected] of [
        [0, 100, 10],
        [0, 300, 30],
        [0, 600, 60],
        [0, 1000, 100],

        [8, 100, 18],
        [8, 300, 38],
        [8, 600, 68],
        [8, 1000, 108],

        [30, 100, 40],
        [30, 300, 60],
        [30, 600, 90],
        [30, 1000, 130],
    ]) {
        assertClose(
            calculateIndividualRecoilSpeed(
                base,

                bonus,
            ),

            expected,
        );
    }
});


test("recoil modifiers cannot exceed the maximum additive bonus", () => {
    for (const base of [0, 8, 30, 50]) {
        for (const bonus of [
            1001,
            1500,
            10000,
        ]) {
            assertClose(
                calculateIndividualRecoilSpeed(
                    base,

                    bonus,
                ),

                base + 100,
            );
        }
    }
});


test("increasing recoil modifiers increase effective recoil", () => {
    for (const base of [0, 8, 30, 100]) {
        let previous =
            calculateIndividualRecoilSpeed(
                base,

                0,
            );

        for (
            let bonus = 100;

            bonus <= 1000;

            bonus += 100
        ) {
            const current =
                calculateIndividualRecoilSpeed(
                    base,

                    bonus,
                );

            assert.ok(
                current > previous,
            );

            previous = current;
        }
    }
});


test("invalid base recoil values are rejected", () => {
    for (const value of [
        -1,
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () =>
                calculateIndividualRecoilSpeed(
                    value,

                    100,
                ),

            RangeError,
        );
    }
});


test("invalid recoil modifiers are rejected", () => {
    for (const value of [
        -1,
        NaN,
        Infinity,
        -Infinity,
    ]) {
        assert.throws(
            () =>
                calculateIndividualRecoilSpeed(
                    30,

                    value,
                ),

            RangeError,
        );
    }
});


test("effective recoil calculations remain deterministic", () => {
    for (const base of [0, 8, 30]) {
        for (
            let bonus = 0;

            bonus <= 1000;

            bonus++
        ) {
            const first =
                calculateIndividualRecoilSpeed(
                    base,

                    bonus,
                );

            const second =
                calculateIndividualRecoilSpeed(
                    base,

                    bonus,
                );

            assert.equal(
                first,

                second,
            );
        }
    }
});