
import { test } from "node:test";

import assert from "node:assert/strict";

import {
    WEAPON_ATTACHMENT_CONFIG,

    calculateWeaponAttachmentDistance,

    calculateWeaponCenterDistance,

    calculateWeaponTipDistance,
} from "../../src/weapons/weapon-attachment.ts";


test("shared attachment uses the configured rear inset", () => {
    assert.equal(
        WEAPON_ATTACHMENT_CONFIG.rearInset,

        6,
    );

    assert.equal(
        calculateWeaponAttachmentDistance(20),

        14,
    );
});


test("weapon center is positioned half a weapon length beyond its attachment", () => {
    assert.equal(
        calculateWeaponCenterDistance(
            20,

            72,
        ),

        50,
    );
});


test("weapon tip is positioned one weapon length beyond its attachment", () => {
    assert.equal(
        calculateWeaponTipDistance(
            20,

            72,
        ),

        86,
    );
});


test("increasing weapon length preserves its rear attachment position", () => {
    const normalLength = 72;

    const extendedLength =
        normalLength * 1.3;

    const normalCenter =
        calculateWeaponCenterDistance(
            20,

            normalLength,
        );

    const extendedCenter =
        calculateWeaponCenterDistance(
            20,

            extendedLength,
        );

    assert.equal(
        normalCenter -
            normalLength / 2,

        extendedCenter -
            extendedLength / 2,
    );

    assert.ok(
        extendedCenter >
            normalCenter,
    );
});


test("weapon tip remains aligned with the calculated weapon center", () => {
    for (const length of [
        28,
        36,
        60,
        64,
        72,
        90,
        120,
    ]) {
        const center =
            calculateWeaponCenterDistance(
                20,

                length,
            );

        const tip =
            calculateWeaponTipDistance(
                20,

                length,
            );

        assert.equal(
            center + length / 2,

            tip,
        );
    }
});


test("attachment distance cannot become negative", () => {
    assert.equal(
        calculateWeaponAttachmentDistance(3),

        0,
    );
});


test("invalid owner radii are rejected", () => {
    for (const radius of [
        0,
        -1,
        NaN,
        Infinity,
    ]) {
        assert.throws(
            () =>
                calculateWeaponAttachmentDistance(
                    radius,
                ),

            RangeError,
        );
    }
});


test("invalid weapon lengths are rejected", () => {
    for (const length of [
        0,
        -1,
        NaN,
        Infinity,
    ]) {
        assert.throws(
            () =>
                calculateWeaponCenterDistance(
                    20,

                    length,
                ),

            RangeError,
        );

        assert.throws(
            () =>
                calculateWeaponTipDistance(
                    20,

                    length,
                ),

            RangeError,
        );
    }
});
