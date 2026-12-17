
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    COLLISION_BITS,

    getPlayerCollisionFilter,
} from "../../src/physics/collision-filters.ts";


test("humans permit physical melee contact when enabled", () => {
    const filter =
        getPlayerCollisionFilter(
            "human",

            true,
        );

    assert.equal(
        filter.filterMaskBits &
            COLLISION_BITS.MELEE_WEAPON,

        COLLISION_BITS.MELEE_WEAPON,
    );
});


test("humans reject melee contact when melee gameplay is disabled", () => {
    const filter =
        getPlayerCollisionFilter(
            "human",

            false,
        );

    assert.equal(
        filter.filterMaskBits &
            COLLISION_BITS.MELEE_WEAPON,

        0,
    );
});


test("human collision category remains unchanged", () => {
    const filter =
        getPlayerCollisionFilter(
            "human",

            true,
        );

    assert.equal(
        filter.filterCategoryBits,

        COLLISION_BITS.PLAYER,
    );
});


test("enabled human collision mask is fifteen", () => {
    const filter =
        getPlayerCollisionFilter(
            "human",

            true,
        );

    assert.equal(
        filter.filterMaskBits,

        15,
    );
});


test("disabled human collision mask is seven", () => {
    const filter =
        getPlayerCollisionFilter(
            "human",

            false,
        );

    assert.equal(
        filter.filterMaskBits,

        7,
    );
});


test("zombies retain physical melee contact when enabled", () => {
    const filter =
        getPlayerCollisionFilter(
            "zombie",

            true,
        );

    assert.equal(
        filter.filterMaskBits &
            COLLISION_BITS.MELEE_WEAPON,

        COLLISION_BITS.MELEE_WEAPON,
    );
});


test("zombies reject melee contact when melee gameplay is disabled", () => {
    const filter =
        getPlayerCollisionFilter(
            "zombie",

            false,
        );

    assert.equal(
        filter.filterMaskBits &
            COLLISION_BITS.MELEE_WEAPON,

        0,
    );
});


test("humans retain ordinary player wall and debris collisions", () => {
    const filter =
        getPlayerCollisionFilter(
            "human",

            true,
        );

    const requiredBits =
        COLLISION_BITS.PLAYER |
        COLLISION_BITS.WALL |
        COLLISION_BITS.ENVIRONMENT_OBJECT;

    assert.equal(
        filter.filterMaskBits & requiredBits,

        requiredBits,
    );
});
