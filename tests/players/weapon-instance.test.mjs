
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    MIN_WEAPON_INSTANCE_ID,
    MAX_WEAPON_INSTANCE_ID,
    isWeaponInstanceId,
    createWeaponInstance,
    hasSameWeaponInstanceId,
    getWeaponInstanceModifier,
    hasWeaponInstanceModifier,
    getWeaponInstanceModifierCount,
} from "../../src/weapons/weapon-instance.ts";

import {
    WEAPON_GENERATION_VERSION,
    generateWeaponRoll,
    isWeaponModifierCountValid,
} from "../../src/weapons/weapon-modifier-generation.ts";

import {
    WEAPON_MODIFIER_ELIGIBILITY,
    isWeaponModifierEligible,
} from "../../src/weapons/weapon-modifier-eligibility.ts";

import {
    isWeaponModifierValueInRange,
} from "../../src/weapons/weapon-modifier-ranges.ts";

const weaponIds = Object.keys(
    WEAPON_MODIFIER_ELIGIBILITY,
);

test("weapon instances contain all required properties", () => {
    const instance = createWeaponInstance(
        101,
        "uzi",
        41,
    );

    assert.equal(instance.instanceId, 101);
    assert.equal(instance.weaponId, "uzi");
    assert.equal(instance.seed, 41);

    assert.equal(
        instance.generationVersion,
        WEAPON_GENERATION_VERSION,
    );

    assert.ok(
        Array.isArray(instance.modifiers),
    );
});

test("weapon instance attributes match the generated roll", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 64; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            const roll = generateWeaponRoll(
                weaponId,
                seed,
            );

            const {
                instanceId,
                ...generatedAttributes
            } = instance;

            assert.equal(
                instanceId,
                seed + 1,
            );

            assert.deepEqual(
                generatedAttributes,
                roll,
            );
        }
    }
});

test("identical instance inputs produce identical results", () => {
    const first = createWeaponInstance(
        101,
        "uzi",
        41,
    );

    createWeaponInstance(
        500,
        "katana",
        12345,
    );

    const second = createWeaponInstance(
        101,
        "uzi",
        41,
    );

    assert.deepEqual(first, second);

    assert.notStrictEqual(
        first,
        second,
    );
});

test("different instance IDs represent different weapons", () => {
    const first = createWeaponInstance(
        101,
        "uzi",
        41,
    );

    const second = createWeaponInstance(
        102,
        "uzi",
        41,
    );

    assert.equal(
        hasSameWeaponInstanceId(
            first,
            second,
        ),
        false,
    );

    assert.deepEqual(
        first.modifiers,
        second.modifiers,
    );

    assert.equal(
        first.rarity,
        second.rarity,
    );
});

test("instance IDs do not influence randomized attributes", () => {
    const first = createWeaponInstance(
        1,
        "uzi",
        41,
    );

    const last = createWeaponInstance(
        MAX_WEAPON_INSTANCE_ID,
        "uzi",
        41,
    );

    assert.deepEqual(
        first.modifiers,
        last.modifiers,
    );

    assert.equal(
        first.rarity,
        last.rarity,
    );

    assert.equal(
        first.seed,
        last.seed,
    );
});

test("identical instance IDs compare as equal", () => {
    const first = createWeaponInstance(
        101,
        "katana",
        12345,
    );

    const second = createWeaponInstance(
        101,
        "katana",
        12345,
    );

    assert.equal(
        hasSameWeaponInstanceId(
            first,
            second,
        ),
        true,
    );
});

test("minimum and maximum instance IDs are valid", () => {
    for (const instanceId of [
        MIN_WEAPON_INSTANCE_ID,
        MAX_WEAPON_INSTANCE_ID,
    ]) {
        assert.equal(
            isWeaponInstanceId(instanceId),
            true,
        );

        const instance =
            createWeaponInstance(
                instanceId,
                "uzi",
                41,
            );

        assert.equal(
            instance.instanceId,
            instanceId,
        );
    }
});

test("invalid instance IDs are rejected", () => {
    const invalidIds = [
        0,
        -1,
        1.5,
        NaN,
        Infinity,
        -Infinity,
        MAX_WEAPON_INSTANCE_ID + 1,
        Number.MAX_SAFE_INTEGER,
        "101",
        null,
        undefined,
        {},
    ];

    for (const instanceId of invalidIds) {
        assert.equal(
            isWeaponInstanceId(instanceId),
            false,
        );

        assert.throws(
            () => createWeaponInstance(
                instanceId,
                "uzi",
                41,
            ),
            /positive unsigned 32-bit integer/,
        );
    }
});

test("weapon instances reject invalid weapon identifiers", () => {
    assert.throws(
        () => createWeaponInstance(
            101,
            "unknown-weapon",
            41,
        ),
        /Unknown weapon identifier/,
    );
});

test("weapon instances reject invalid generation seeds", () => {
    for (const seed of [
        -1,
        NaN,
        Infinity,
        1.5,
        0x100000000,
    ]) {
        assert.throws(
            () => createWeaponInstance(
                101,
                "uzi",
                seed,
            ),
            /unsigned 32-bit integer/,
        );
    }
});

test("weapon instances support all registered weapons", () => {
    for (const weaponId of weaponIds) {
        const instance =
            createWeaponInstance(
                101,
                weaponId,
                41,
            );

        assert.equal(
            instance.weaponId,
            weaponId,
        );
    }
});

test("generated modifiers follow the updated count policy", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 128; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            assert.equal(
                isWeaponModifierCountValid(
                    instance.rarity,
                    instance.modifiers.length,
                    instance.weaponId,
                ),
                true,
            );
        }
    }
});

test("weapon instance modifiers remain eligible and in range", () => {
    for (const weaponId of weaponIds) {
        for (let seed = 0; seed < 64; seed++) {
            const instance =
                createWeaponInstance(
                    seed + 1,
                    weaponId,
                    seed,
                );

            for (const modifier of instance.modifiers) {
                assert.equal(
                    isWeaponModifierEligible(
                        weaponId,
                        modifier.modifierId,
                    ),
                    true,
                );

                assert.equal(
                    isWeaponModifierValueInRange(
                        modifier.modifierId,
                        instance.rarity,
                        modifier.scaledValue,
                    ),
                    true,
                );
            }
        }
    }
});

test("a Rare Uzi instance can possess four modifiers", () => {
    const instance = createWeaponInstance(
        101,
        "uzi",
        41,
    );

    assert.equal(
        instance.rarity,
        "rare",
    );

    assert.equal(
        getWeaponInstanceModifierCount(instance),
        4,
    );
});

test("weapon instance modifier lookup returns stored modifiers", () => {
    const instance = createWeaponInstance(
        101,
        "katana",
        12345,
    );

    for (const modifier of instance.modifiers) {
        assert.strictEqual(
            getWeaponInstanceModifier(
                instance,
                modifier.modifierId,
            ),
            modifier,
        );

        assert.equal(
            hasWeaponInstanceModifier(
                instance,
                modifier.modifierId,
            ),
            true,
        );
    }
});

test("missing modifiers return undefined", () => {
    const instance = createWeaponInstance(
        101,
        "katana",
        12345,
    );

    assert.equal(
        getWeaponInstanceModifier(
            instance,
            "magazine",
        ),
        undefined,
    );

    assert.equal(
        hasWeaponInstanceModifier(
            instance,
            "magazine",
        ),
        false,
    );
});

test("weapon instances are deeply immutable", () => {
    const instance = createWeaponInstance(
        101,
        "katana",
        12345,
    );

    assert.ok(Object.isFrozen(instance));

    assert.ok(
        Object.isFrozen(instance.modifiers),
    );

    assert.throws(() => {
        instance.instanceId = 999;
    }, TypeError);

    assert.throws(() => {
        instance.rarity = "normal";
    }, TypeError);

    assert.throws(() => {
        instance.modifiers.push({
            modifierId: "speed",
            scaledValue: 150,
        });
    }, TypeError);

    for (const modifier of instance.modifiers) {
        assert.ok(
            Object.isFrozen(modifier),
        );

        assert.throws(() => {
            modifier.scaledValue = 9999;
        }, TypeError);
    }
});

test("weapon instances survive a JSON round trip", () => {
    const instance = createWeaponInstance(
        101,
        "uzi",
        41,
    );

    const serialized =
        JSON.stringify(instance);

    const restored =
        JSON.parse(serialized);

    assert.deepEqual(
        restored,
        instance,
    );
});

test("simulated ownership transfers preserve weapon attributes", () => {
    const originalWeapon =
        createWeaponInstance(
            101,
            "uzi",
            41,
        );

    const originalSnapshot =
        JSON.stringify(originalWeapon);

    const playerA = {
        inventory: [originalWeapon],
    };

    const groundWeapons = [];

    const playerB = {
        inventory: [],
    };

    // Simulate dropping the existing weapon.
    groundWeapons.push(
        playerA.inventory.pop(),
    );

    // Simulate another player picking it up.
    playerB.inventory.push(
        groundWeapons.pop(),
    );

    const transferredWeapon =
        playerB.inventory[0];

    assert.strictEqual(
        transferredWeapon,
        originalWeapon,
    );

    assert.equal(
        transferredWeapon.instanceId,
        101,
    );

    assert.equal(
        JSON.stringify(transferredWeapon),
        originalSnapshot,
    );
});
