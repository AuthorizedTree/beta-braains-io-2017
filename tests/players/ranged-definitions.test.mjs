import test from "node:test";

import assert from "node:assert/strict";

import {
    RANGED_WEAPON_IDS,

    RANGED_WEAPON_DEFINITIONS,

    RANGED_ASSET_PATHS,

    isRangedWeaponId,

    getRangedWeaponDefinition

} from "../../src/weapons/ranged-definitions.ts";

// 1
test("registers all seven immutable ranged weapon definitions", () => {
    assert.deepEqual(
        RANGED_WEAPON_IDS,
        [
            "glock",
            "shotgun",
            "ak47",
            "uzi",
            "minigun",
            "potato-gun",
            "sniper"
        ]
    );

    assert.ok(
        Object.isFrozen(
            RANGED_WEAPON_IDS
        )
    );

    assert.ok(
        Object.isFrozen(
            RANGED_WEAPON_DEFINITIONS
        )
    );

    for (const id of RANGED_WEAPON_IDS) {
        const definition =
            getRangedWeaponDefinition(id);

        assert.equal(
            definition.id,
            id
        );

        assert.equal(
            definition.category,
            "ranged"
        );

        assert.ok(
            Object.isFrozen(definition)
        );

        assert.equal(
            isRangedWeaponId(id),
            true
        );
    }
});

// 2
test("rejects unsupported ranged weapon IDs", () => {
    for (
        const id of [
            null,
            undefined,
            "",
            "stick",
            "unknown",
            "__proto__",
            "constructor"
        ]
    ) {
        assert.equal(
            isRangedWeaponId(id),
            false
        );

        assert.throws(
            () => getRangedWeaponDefinition(id)
        );
    }
});

// 3
test("assigns unique sprite paths to all seven ranged weapons", () => {
    const paths = RANGED_WEAPON_IDS.map(
        id => getRangedWeaponDefinition(id)
            .spritePath
    );

    assert.equal(
        new Set(paths).size,
        7
    );

    for (const id of RANGED_WEAPON_IDS) {
        const definition =
            getRangedWeaponDefinition(id);

        assert.equal(
            definition.spritePath,

            `assets/sprites/weapons/ranged/${id}.png`
        );
    }
});

// 4
test("defines valid ranged visual dimensions", () => {
    for (const id of RANGED_WEAPON_IDS) {
        const definition =
            getRangedWeaponDefinition(id);

        assert.ok(
            Number.isFinite(
                definition.visualLength
            )
        );

        assert.ok(
            definition.visualLength > 0
        );

        assert.ok(
            Number.isFinite(
                definition.fallbackThickness
            )
        );

        assert.ok(
            definition.fallbackThickness > 0
        );

        assert.ok(
            [0, 90, 180, 270].includes(
                definition.spriteRotationDegrees
            )
        );
    }
});

// 5
test("distinguishes automatic and semi-automatic weapons", () => {
    for (
        const id of [
            "ak47",
            "uzi",
            "minigun"
        ]
    ) {
        assert.equal(
            getRangedWeaponDefinition(id)
                .fireMode,

            "automatic"
        );
    }

    for (
        const id of [
            "glock",
            "shotgun",
            "potato-gun",
            "sniper"
        ]
    ) {
        assert.equal(
            getRangedWeaponDefinition(id)
                .fireMode,

            "semi-automatic"
        );
    }
});

// 6
test("distinguishes bullets pellets and potato projectiles", () => {
    for (
        const id of [
            "glock",
            "ak47",
            "uzi",
            "minigun",
            "sniper"
        ]
    ) {
        assert.equal(
            getRangedWeaponDefinition(id)
                .projectileType,

            "bullet"
        );
    }

    assert.equal(
        getRangedWeaponDefinition("shotgun")
            .projectileType,

        "pellet"
    );

    assert.equal(
        getRangedWeaponDefinition("potato-gun")
            .projectileType,

        "potato"
    );
});

// 7
test("registers the sniper with its independent weapon configuration", () => {
    const sniper =
        getRangedWeaponDefinition("sniper");

    assert.equal(
        sniper.id,
        "sniper"
    );

    assert.equal(
        sniper.name,
        "Sniper"
    );

    assert.equal(
        sniper.category,
        "ranged"
    );

    assert.equal(
        sniper.fireMode,
        "semi-automatic"
    );

    assert.equal(
        sniper.projectileType,
        "bullet"
    );

    assert.equal(
        sniper.visualLength,
        76
    );

    assert.equal(
        sniper.fallbackThickness,
        12
    );

    assert.equal(
        sniper.spriteRotationDegrees,
        90
    );

    assert.equal(
        sniper.spritePath,

        "assets/sprites/weapons/ranged/sniper.png"
    );

    assert.ok(
        Object.isFrozen(sniper)
    );
});

// 8
test("registers immutable gunfire and potato projectile asset paths", () => {
    assert.ok(
        Object.isFrozen(
            RANGED_ASSET_PATHS
        )
    );

    assert.equal(
        RANGED_ASSET_PATHS.gunfire,

        "assets/sprites/weapons/effects/gunfire.png"
    );

    assert.equal(
        RANGED_ASSET_PATHS.potato,

        "assets/sprites/weapons/projectiles/potato.png"
    );

    assert.notEqual(
        RANGED_ASSET_PATHS.gunfire,

        RANGED_ASSET_PATHS.potato
    );
});