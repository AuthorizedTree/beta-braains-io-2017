import test from "node:test";

import assert from "node:assert/strict";

import {
    COLLISION_BITS,

    getPlayerCollisionFilter

} from "../../src/physics/collision-filters.ts";

import {
    getMeleeWeaponDefinition
} from "../../src/weapons/melee-definitions.ts";

const meleeFilter = {
    filterCategoryBits:
        COLLISION_BITS.MELEE_WEAPON,

    filterMaskBits:
        COLLISION_BITS.ENVIRONMENT_OBJECT |
        COLLISION_BITS.PLAYER |
        COLLISION_BITS.ZOMBIE
};


function canCollide(first, second) {
    return (
        (first.filterMaskBits &
            second.filterCategoryBits) !== 0 &&

        (second.filterMaskBits &
            first.filterCategoryBits) !== 0
    );
}

// 1
test("katana is shorter than swordfish", () => {
    const katana =
        getMeleeWeaponDefinition("katana");

    const swordfish =
        getMeleeWeaponDefinition("swordfish");

    assert.equal(katana.length, 72);

    assert.equal(swordfish.length, 90);

    assert.ok(
        katana.length < swordfish.length
    );
});

// 2
test("melee collision filters permit zombie contact", () => {
    const zombie =
        getPlayerCollisionFilter(
            "zombie",
            true
        );

    assert.equal(
        canCollide(meleeFilter, zombie),
        true
    );
});

// 3
test("melee collision filters permit friendly human contact", () => {
    const human =
        getPlayerCollisionFilter(
            "human",
            true
        );

    assert.equal(
        canCollide(meleeFilter, human),
        true
    );
});

// 4
test("disabled melee gameplay prohibits weapon contact with zombies", () => {
    const zombie =
        getPlayerCollisionFilter(
            "zombie",
            false
        );

    assert.equal(
        canCollide(meleeFilter, zombie),
        false
    );
});

// 5
test("zombies retain ordinary player and wall collisions", () => {
    const zombie =
        getPlayerCollisionFilter(
            "zombie",
            true
        );

    const human =
        getPlayerCollisionFilter(
            "human",
            true
        );

    const wall = {
        filterCategoryBits:
            COLLISION_BITS.WALL,

        filterMaskBits:
            COLLISION_BITS.PLAYER |
            COLLISION_BITS.ENVIRONMENT_OBJECT
    };

    assert.equal(
        canCollide(zombie, human),
        true
    );

    assert.equal(
        canCollide(zombie, wall),
        true
    );
});

// 6
test("melee weapons retain environmental object collisions", () => {
    const debris = {
        filterCategoryBits:
            COLLISION_BITS.ENVIRONMENT_OBJECT,

        filterMaskBits:
            COLLISION_BITS.WALL |
            COLLISION_BITS.PLAYER |
            COLLISION_BITS.ENVIRONMENT_OBJECT |
            COLLISION_BITS.MELEE_WEAPON
    };

    assert.equal(
        canCollide(meleeFilter, debris),
        true
    );
});