import test from "node:test";

import assert from "node:assert/strict";

import {
    RANGED_WEAPON_IDS
} from "../../src/weapons/ranged-definitions.ts";

import {
    RANGED_FIRE_INTERVAL_MS,
    getRangedFireIntervalMs,
    getRangedRoundsPerSecond
} from "../../src/weapons/ranged-fire-rates.ts";

import {
    getRangedCooldownTicks,
    getNextRangedFireTick
} from "../../src/weapons/ranged-prototype.ts";

// 1
test("registers immutable firing rates for all seven weapons", () => {
    assert.ok(
        Object.isFrozen(
            RANGED_FIRE_INTERVAL_MS
        )
    );

    assert.deepEqual(
        Object.keys(
            RANGED_FIRE_INTERVAL_MS
        ).sort(),

        [...RANGED_WEAPON_IDS].sort()
    );

    assert.throws(
        () => {
            RANGED_FIRE_INTERVAL_MS.ak47 = 1;
        },

        TypeError
    );
});

// 2
test("preserves configured weapon firing intervals", () => {
    const expected = {
        glock: 200,
        shotgun: 1000,
        ak47: 70,
        uzi: 70,
        minigun: 50,
        sniper: 1900,
        "potato-gun": 1400
    };

    for (const id of RANGED_WEAPON_IDS) {
        assert.equal(
            getRangedFireIntervalMs(id),
            expected[id]
        );
    }
});

// 3
test("calculates historical automatic weapon firing rates", () => {
    for (const weaponId of ["ak47", "uzi"]) {
        assert.ok(
            Math.abs(
                getRangedRoundsPerSecond(
                    weaponId
                ) - 14.285714285714286
            ) < 1e-9
        );
    }

    assert.equal(
        getRangedRoundsPerSecond("minigun"),
        20
    );

    assert.ok(
        Math.abs(
            getRangedRoundsPerSecond(
                "potato-gun"
            ) - 5 / 7
        ) < 1e-9
    );

    assert.ok(
        Math.abs(
            getRangedRoundsPerSecond(
                "sniper"
            ) - 1000 / 1900
        ) < 1e-9
    );
});

// 4
test("rejects unsupported firing rate identifiers", () => {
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
        assert.throws(
            () => getRangedFireIntervalMs(id)
        );
    }
});

// 5
test("preserves fractional automatic firing deadlines", () => {
    let deadline =
        getNextRangedFireTick(
            0,
            undefined,
            "ak47",
            20,
            true
        );

    assert.equal(deadline, 1.4);

    deadline =
        getNextRangedFireTick(
            2,
            deadline,
            "ak47",
            20,
            true
        );

    assert.equal(deadline, 2.8);

    deadline =
        getNextRangedFireTick(
            3,
            deadline,
            "ak47",
            20,
            true
        );

    assert.equal(deadline, 4.2);
});

// 6
test("does not accumulate missed firing opportunities after inactivity", () => {
    assert.equal(
        getNextRangedFireTick(
            100,
            1.4,
            "ak47",
            20,
            true
        ),

        101.4
    );
});

// 7
test("maintains full firing intervals for isolated shots", () => {
    assert.equal(
        getNextRangedFireTick(
            2,
            1.4,
            "ak47",
            20,
            false
        ),

        3.4
    );
});

// 8
test("limits firing to one accepted shot per simulation tick", () => {
    assert.equal(
        getRangedCooldownTicks(
            "minigun",
            10
        ),
        1
    );

    assert.equal(
        getNextRangedFireTick(
            0,
            undefined,
            "minigun",
            10,
            true
        ),
        1
    );
});