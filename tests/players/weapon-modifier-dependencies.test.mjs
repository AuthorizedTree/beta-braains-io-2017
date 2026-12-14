
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    hasPositiveWeaponModifier,

    canSelectWeaponModifier,

    validateWeaponModifierDependencies,
} from "../../src/weapons/weapon-modifier-dependencies.ts";


function modifier(
    modifierId,

    scaledValue,
) {
    return {
        modifierId,

        scaledValue,
    };
}

test("ordinary modifiers have no effect dependencies", () => {
    for (const id of [
        "height",

        "speed",

        "stamina",

        "stunChance",

        "slowChance",
    ]) {
        assert.equal(
            canSelectWeaponModifier(
                id,
                [],
            ),

            true,
        );
    }
});

test("stun duration requires an existing stun chance", () => {
    assert.equal(
        canSelectWeaponModifier(
            "stunDuration",

            [],
        ),

        false,
    );
});

test("slow duration requires an existing slow chance", () => {
    assert.equal(
        canSelectWeaponModifier(
            "slowDuration",

            [],
        ),

        false,
    );
});

test("positive stun chance unlocks stun duration", () => {
    assert.equal(
        canSelectWeaponModifier(
            "stunDuration",

            [
                modifier("stunChance", 5),
            ],
        ),

        true,
    );
});

test("positive slow chance unlocks slow duration", () => {
    assert.equal(
        canSelectWeaponModifier(
            "slowDuration",

            [
                modifier("slowChance", 5),
            ],
        ),

        true,
    );
});

test("zero stun chance cannot unlock stun duration", () => {
    assert.equal(
        canSelectWeaponModifier(
            "stunDuration",

            [
                modifier("stunChance", 0),
            ],
        ),

        false,
    );
});

test("zero slow chance cannot unlock slow duration", () => {
    assert.equal(
        canSelectWeaponModifier(
            "slowDuration",

            [
                modifier("slowChance", 0),
            ],
        ),

        false,
    );
});

test("stun chance does not unlock slow duration", () => {
    assert.equal(
        canSelectWeaponModifier(
            "slowDuration",

            [
                modifier("stunChance", 5),
            ],
        ),

        false,
    );
});

test("slow chance does not unlock stun duration", () => {
    assert.equal(
        canSelectWeaponModifier(
            "stunDuration",

            [
                modifier("slowChance", 5),
            ],
        ),

        false,
    );
});

test("positive modifier detection rejects missing and zero values", () => {
    assert.equal(
        hasPositiveWeaponModifier(
            [],
            "slowChance",
        ),

        false,
    );

    assert.equal(
        hasPositiveWeaponModifier(
            [
                modifier("slowChance", 0),
            ],

            "slowChance",
        ),

        false,
    );

    assert.equal(
        hasPositiveWeaponModifier(
            [
                modifier("slowChance", 3),
            ],

            "slowChance",
        ),

        true,
    );
});

test("invalid standalone duration modifiers are rejected", () => {
    assert.throws(
        () =>
            validateWeaponModifierDependencies([
                modifier(
                    "stunDuration",

                    1250,
                ),
            ]),

        /Unsatisfied weapon modifier dependency/,
    );

    assert.throws(
        () =>
            validateWeaponModifierDependencies([
                modifier(
                    "slowDuration",

                    2500,
                ),
            ]),

        /Unsatisfied weapon modifier dependency/,
    );
});

test("zero chance with duration is rejected", () => {
    assert.throws(
        () =>
            validateWeaponModifierDependencies([
                modifier(
                    "slowChance",

                    0,
                ),

                modifier(
                    "slowDuration",

                    1500,
                ),
            ]),

        /Unsatisfied weapon modifier dependency/,
    );
});

test("valid chance and duration pairs are accepted", () => {
    assert.doesNotThrow(
        () =>
            validateWeaponModifierDependencies([
                modifier(
                    "stunChance",

                    5,
                ),

                modifier(
                    "stunDuration",

                    1000,
                ),

                modifier(
                    "slowChance",

                    4,
                ),

                modifier(
                    "slowDuration",

                    2000,
                ),
            ]),
    );
});

test("dependency validation does not depend on modifier order", () => {
    assert.doesNotThrow(
        () =>
            validateWeaponModifierDependencies([
                modifier(
                    "stunDuration",

                    1000,
                ),

                modifier(
                    "stunChance",

                    5,
                ),
            ]),
    );
});

