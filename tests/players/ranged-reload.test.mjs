import test from "node:test";

import assert from "node:assert/strict";

import {
    createPlayerRangedAmmunition,
    createRangedAmmunitionState,
    synchronizeRangedAmmunition
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    getRangedReloadTicks,
    isRangedReloading,
    tryStartRangedReload,
    completeRangedReload,
    processManualRangedReloadPress,
    tryStartAutomaticRangedReload,
} from "../../src/weapons/ranged-reload.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

function createReloadContext(
    weaponId = "ak47"
) {
    const player =
        createCharacterPlayerState(
            1,
            0,
            "human"
        );

    const state =
        createRangedAmmunitionState();

    synchronizeRangedAmmunition(
        state,
        player,
        true,
        weaponId
    );

    return {
        state,

        player,

        presses: {},

        ammunition: state[player.body]
    };
}

// 1
test("calculates magazine reload durations independently of firing rates", () => {
    const expected = {
        glock: 40,

        shotgun: 50,

        ak47: 56,

        uzi: 47,

        minigun: 90,

        sniper: 64,

        "potato-gun": 60
    };

    for (
        const [weaponId, ticks]
        of Object.entries(expected)
    ) {
        assert.equal(
            getRangedReloadTicks(weaponId, 20),
            ticks
        );
    }
});

// 2
test("starts a timed reload without immediately transferring ammunition", () => {
    const ammunition =
        createPlayerRangedAmmunition("ak47");

    ammunition.loadedAmmo = 17;

    assert.equal(
        tryStartRangedReload(
            ammunition,
            100,
            20
        ),
        true
    );

    assert.equal(
        ammunition.reloadStartedTick,
        100
    );

    assert.equal(
        ammunition.reloadUntilTick,
        156
    );

    assert.equal(ammunition.loadedAmmo, 17);
    assert.equal(ammunition.reserveAmmo, 90);

    assert.equal(
        isRangedReloading(ammunition),
        true
    );

    assert.equal(
        completeRangedReload(ammunition, 155),
        0
    );

    assert.equal(ammunition.loadedAmmo, 17);
    assert.equal(ammunition.reserveAmmo, 90);

    assert.equal(
        completeRangedReload(ammunition, 156),
        13
    );

    assert.equal(ammunition.loadedAmmo, 30);
    assert.equal(ammunition.reserveAmmo, 77);

    assert.equal(
        ammunition.reloadStartedTick,
        null
    );

    assert.equal(
        ammunition.reloadUntilTick,
        null
    );
});

// 3
test("supports partial reloads when reserve ammunition is insufficient", () => {
    const ammunition =
        createPlayerRangedAmmunition("ak47");

    ammunition.loadedAmmo = 10;
    ammunition.reserveAmmo = 3;

    assert.equal(
        tryStartRangedReload(ammunition, 0, 20),
        true
    );

    assert.equal(
        completeRangedReload(ammunition, 56),
        3
    );

    assert.equal(ammunition.loadedAmmo, 13);
    assert.equal(ammunition.reserveAmmo, 0);

    assert.equal(
        isRangedReloading(ammunition),
        false
    );
});

// 4
test("rejects reloading full magazines or weapons without reserves", () => {
    const ammunition =
        createPlayerRangedAmmunition("glock");

    assert.equal(
        tryStartRangedReload(ammunition, 0, 20),
        false
    );

    ammunition.loadedAmmo = 0;
    ammunition.reserveAmmo = 0;

    assert.equal(
        tryStartRangedReload(ammunition, 1, 20),
        false
    );

    assert.equal(
        ammunition.reloadUntilTick,
        null
    );
});

// 5
test("repeated reload requests cannot restart an active reload", () => {
    const ammunition =
        createPlayerRangedAmmunition(
            "potato-gun"
        );

    ammunition.loadedAmmo = 3;

    assert.equal(
        tryStartRangedReload(ammunition, 10, 20),
        true
    );

    assert.equal(
        ammunition.reloadUntilTick,
        70
    );

    assert.equal(
        tryStartRangedReload(ammunition, 20, 20),
        false
    );

    assert.equal(
        ammunition.reloadStartedTick,
        10
    );

    assert.equal(
        ammunition.reloadUntilTick,
        70
    );

    assert.equal(
        completeRangedReload(ammunition, 70),
        5
    );

    assert.equal(ammunition.loadedAmmo, 8);
    assert.equal(ammunition.reserveAmmo, 29);

    // A completed reload cannot transfer
    // ammunition a second time.
    assert.equal(
        completeRangedReload(ammunition, 71),
        0
    );

    assert.equal(ammunition.reserveAmmo, 29);
});

// 6
test("reload key sequences are consumed exactly once", () => {
    const context = createReloadContext();

    const {
        state,
        player,
        presses,
        ammunition
    } = context;

    ammunition.loadedAmmo = 20;

    function press(sequence, tick) {
        return processManualRangedReloadPress(
            state,
            presses,
            player,
            sequence,
            tick,
            20,
            true
        );
    }

    assert.equal(press(0, 0), false);
    assert.equal(press(1, 1), true);
    assert.equal(press(1, 2), false);

    // Reject another press during reload.
    assert.equal(press(2, 3), false);

    completeRangedReload(ammunition, 57);

    ammunition.loadedAmmo = 29;

    // The rejected request is not queued.
    assert.equal(press(2, 58), false);

    // A fresh request starts another reload.
    assert.equal(press(3, 59), true);

    assert.equal(
        ammunition.reloadStartedTick,
        59
    );
});

// 7
test("reload input supports unsigned press counter wrapping", () => {
    const context = createReloadContext();

    const {
        state,
        presses,
        player,
        ammunition
    } = context;

    ammunition.loadedAmmo = 10;

    presses[player.body] = 255;

    assert.equal(
        processManualRangedReloadPress(
            state,
            presses,
            player,
            0,
            100,
            20,
            true
        ),
        true
    );

    assert.equal(presses[player.body], 0);

    assert.equal(
        ammunition.reloadUntilTick,
        156
    );
});

// 8
test("protected gameplay and inactive players cannot start reloads", () => {
    const context = createReloadContext();

    const {
        state,
        presses,
        player,
        ammunition
    } = context;

    ammunition.loadedAmmo = 15;

    // Protected gameplay, such as Fortress.
    assert.equal(
        processManualRangedReloadPress(
            state,
            presses,
            player,
            1,
            0,
            20,
            false
        ),
        false
    );

    // Enabling gameplay must not replay
    // the previously rejected request.
    assert.equal(
        processManualRangedReloadPress(
            state,
            presses,
            player,
            1,
            1,
            20,
            true
        ),
        false
    );

    player.alive = false;

    assert.equal(
        processManualRangedReloadPress(
            state,
            presses,
            player,
            2,
            2,
            20,
            true
        ),
        false
    );

    assert.equal(
        ammunition.reloadUntilTick,
        null
    );

    assert.equal(ammunition.loadedAmmo, 15);
    assert.equal(ammunition.reserveAmmo, 90);
});
// 9
test("automatically reloads only empty magazines with available reserve ammunition", () => {
    const ammunition =
        createPlayerRangedAmmunition("ak47");

    // Full magazine.
    assert.equal(
        tryStartAutomaticRangedReload(
            ammunition, 0, 20
        ),
        false
    );

    // Partially empty magazine.
    ammunition.loadedAmmo = 10;

    assert.equal(
        tryStartAutomaticRangedReload(
            ammunition, 1, 20
        ),
        false
    );

    // Empty magazine.
    ammunition.loadedAmmo = 0;

    assert.equal(
        tryStartAutomaticRangedReload(
            ammunition, 2, 20
        ),
        true
    );

    assert.equal(ammunition.reloadStartedTick, 2);

    assert.equal(ammunition.reloadUntilTick, 58);

    assert.equal(ammunition.loadedAmmo, 0);

    assert.equal(ammunition.reserveAmmo, 90);

    // Empty weapon without reserve ammunition.
    const empty =
        createPlayerRangedAmmunition("ak47");

    empty.loadedAmmo = 0;
    empty.reserveAmmo = 0;

    assert.equal(
        tryStartAutomaticRangedReload(
            empty, 10, 20
        ),
        false
    );

    assert.equal(empty.reloadUntilTick, null);
});
// 10
test("repeated automatic reload checks do not restart an active reload", () => {
    const ammunition =
        createPlayerRangedAmmunition(
            "minigun"
        );

    ammunition.loadedAmmo = 0;

    assert.equal(
        tryStartAutomaticRangedReload(
            ammunition, 10, 20
        ),
        true
    );

    assert.equal(
        ammunition.reloadUntilTick,
        100
    );

    for (let tick = 11; tick < 100; tick++) {
        assert.equal(
            tryStartAutomaticRangedReload(
                ammunition, tick, 20
            ),
            false
        );

        assert.equal(
            ammunition.reloadStartedTick,
            10
        );

        assert.equal(
            ammunition.reloadUntilTick,
            100
        );

        assert.equal(ammunition.loadedAmmo, 0);
    }

    assert.equal(
        completeRangedReload(
            ammunition, 100
        ),
        100
    );

    assert.equal(ammunition.loadedAmmo, 100);

    assert.equal(ammunition.reserveAmmo, 200);

    assert.equal(ammunition.reloadUntilTick, null);
});

test("automatic reload uses the individual weapon reload duration", () => {
    const ammunition = {
        weaponId: "minigun",

        weaponInstanceId: 1,

        magazineCapacity: 100,

        loadedAmmo: 0,

        reserveAmmo: 300,

        instanceStartingReserveAmmo: 300,

        instanceReloadSeconds: 3.25,

        reloadStartedTick: null,

        reloadUntilTick: null,
    };

    const started =
        tryStartAutomaticRangedReload(
            ammunition,

            100,

            20,
        );

    assert.equal(
        started,
        true,
    );

    assert.equal(
        ammunition.reloadStartedTick,
        100,
    );

    assert.equal(
        ammunition.reloadUntilTick,
        165,
    );

    // Ammunition must not be transferred
    // before the reload finishes.
    assert.equal(
        completeRangedReload(
            ammunition,
            164,
        ),
        0,
    );

    assert.equal(
        ammunition.loadedAmmo,
        0,
    );

    assert.equal(
        ammunition.reserveAmmo,
        300,
    );

    // Complete the reload at its exact deadline.
    assert.equal(
        completeRangedReload(
            ammunition,
            165,
        ),
        100,
    );

    assert.equal(
        ammunition.loadedAmmo,
        100,
    );

    assert.equal(
        ammunition.reserveAmmo,
        200,
    );

    assert.equal(
        ammunition.reloadStartedTick,
        null,
    );

    assert.equal(
        ammunition.reloadUntilTick,
        null,
    );
});

test("repeated automatic reload checks preserve the individual reload deadline", () => {
    const ammunition = {
        weaponId: "minigun",

        weaponInstanceId: 1,

        magazineCapacity: 100,

        loadedAmmo: 0,

        reserveAmmo: 300,

        instanceStartingReserveAmmo: 300,

        instanceReloadSeconds: 3.25,

        reloadStartedTick: null,

        reloadUntilTick: null,
    };

    assert.equal(
        tryStartAutomaticRangedReload(
            ammunition,
            100,
            20,
        ),
        true,
    );

    const original =
        structuredClone(ammunition);

    // Repeated simulation checks must not
    // restart or extend an active reload.
    for (let tick = 101; tick < 165; tick++) {
        assert.equal(
            tryStartAutomaticRangedReload(
                ammunition,
                tick,
                20,
            ),
            false,
        );

        assert.deepEqual(
            ammunition,

            original,
        );
    }

    assert.equal(
        ammunition.reloadStartedTick,
        100,
    );

    assert.equal(
        ammunition.reloadUntilTick,
        165,
    );
});

test("individual automatic reload respects ammunition eligibility restrictions", () => {
    const ammunition = {
        weaponId: "minigun",

        weaponInstanceId: 1,

        magazineCapacity: 100,

        loadedAmmo: 1,

        reserveAmmo: 300,

        instanceStartingReserveAmmo: 300,

        instanceReloadSeconds: 3.25,

        reloadStartedTick: null,

        reloadUntilTick: null,
    };

    // Automatic reload cannot begin while
    // the magazine still contains ammunition.
    assert.equal(
        tryStartAutomaticRangedReload(
            ammunition,
            100,
            20,
        ),
        false,
    );

    assert.equal(
        ammunition.reloadUntilTick,
        null,
    );

    // Automatic reload cannot begin
    // without reserve ammunition.
    ammunition.loadedAmmo = 0;

    ammunition.reserveAmmo = 0;

    assert.equal(
        tryStartAutomaticRangedReload(
            ammunition,
            101,
            20,
        ),
        false,
    );

    assert.equal(
        ammunition.reloadUntilTick,
        null,
    );

    // Automatic reload becomes eligible
    // once reserve ammunition is available.
    ammunition.reserveAmmo = 10;

    assert.equal(
        tryStartAutomaticRangedReload(
            ammunition,
            102,
            20,
        ),
        true,
    );

    assert.equal(
        ammunition.reloadUntilTick,
        167,
    );

    // The individual duration must also
    // apply when only a partial reload is possible.
    assert.equal(
        completeRangedReload(
            ammunition,
            167,
        ),
        10,
    );

    assert.equal(
        ammunition.loadedAmmo,
        10,
    );

    assert.equal(
        ammunition.reserveAmmo,
        0,
    );
});
