
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createIndividualRangedHudSnapshot,
} from "../../src/weapons/individual-ranged-hud.ts";

import {
    getIndividualRangedHudTitle,
    getIndividualRangedHudAmmoText,
} from "../../client/rendering/individual-ranged-hud.ts";


const TICK_RATE = 20;


function createFixture() {
    return {
        player: {
            alive: true,

            faction: "human",
        },

        weapon: {
            instanceId: 42,

            weaponId: "minigun",

            rarity: "legendary",
        },

        ammunition: {
            weaponId: "minigun",

            weaponInstanceId: 42,

            magazineCapacity: 100,

            loadedAmmo: 76,

            reserveAmmo: 291,

            reloadStartedTick: null,

            reloadUntilTick: null,
        },
    };
}


function snapshot(
    fixture,

    tick = 100,

    enabled = true,
) {
    return createIndividualRangedHudSnapshot(
        fixture.player,

        fixture.weapon,

        fixture.ammunition,

        tick,

        TICK_RATE,

        enabled,
    );
}


test("individual HUD preserves weapon identity and rarity", () => {
    const result =
        snapshot(createFixture());

    assert.ok(result);

    assert.equal(
        result.instanceId,
        42,
    );

    assert.equal(
        result.weaponId,
        "minigun",
    );

    assert.equal(
        result.rarity,
        "legendary",
    );
});


test("HUD uses individual ammunition instead of Normal defaults", () => {
    const result =
        snapshot(createFixture());

    assert.equal(
        result.magazineCapacity,
        100,
    );

    assert.equal(
        result.loadedAmmo,
        76,
    );

    assert.equal(
        result.reserveAmmo,
        291,
    );
});


test("HUD formats weapon name and ammunition correctly", () => {
    const result =
        snapshot(createFixture());

    assert.equal(
        getIndividualRangedHudTitle(result),

        "Legendary Minigun",
    );

    assert.equal(
        getIndividualRangedHudAmmoText(result),

        "76 / 291",
    );
});


test("HUD preserves empty ammunition values", () => {
    const fixture =
        createFixture();

    fixture.ammunition.loadedAmmo = 0;

    fixture.ammunition.reserveAmmo = 0;

    const result =
        snapshot(fixture);

    assert.ok(result);

    assert.equal(
        getIndividualRangedHudAmmoText(result),

        "0 / 0",
    );
});


test("HUD hides stale ammunition from another instance", () => {
    const fixture =
        createFixture();

    fixture.ammunition.weaponInstanceId = 43;

    assert.equal(
        snapshot(fixture),

        null,
    );
});


test("HUD hides mismatched weapon types", () => {
    const fixture =
        createFixture();

    fixture.ammunition.weaponId = "uzi";

    assert.equal(
        snapshot(fixture),

        null,
    );
});


test("HUD hides zombie and dead player weapons", () => {
    const fixture =
        createFixture();

    fixture.player.faction = "zombie";

    assert.equal(
        snapshot(fixture),

        null,
    );

    fixture.player.faction = "human";

    fixture.player.alive = false;

    assert.equal(
        snapshot(fixture),

        null,
    );
});


test("HUD hides when individual ranged equipment is disabled", () => {
    assert.equal(
        snapshot(
            createFixture(),

            100,

            false,
        ),

        null,
    );
});


test("HUD hides when equipment or ammunition is missing", () => {
    const first =
        createFixture();

    first.weapon = undefined;

    assert.equal(
        snapshot(first),

        null,
    );

    const second =
        createFixture();

    second.ammunition = undefined;

    assert.equal(
        snapshot(second),

        null,
    );
});


test("HUD calculates progress using individual reload ticks", () => {
    const fixture =
        createFixture();

    fixture.ammunition.reloadStartedTick = 100;

    fixture.ammunition.reloadUntilTick = 190;

    const result =
        snapshot(
            fixture,

            145,
        );

    assert.equal(
        result.reloading,

        true,
    );

    assert.equal(
        result.reloadProgress,

        0.5,
    );

    assert.equal(
        result.reloadRemainingTicks,

        45,
    );

    assert.equal(
        result.reloadRemainingSeconds,

        2.25,
    );
});


test("HUD stops displaying reload progress at its deadline", () => {
    const fixture =
        createFixture();

    fixture.ammunition.reloadStartedTick = 100;

    fixture.ammunition.reloadUntilTick = 190;

    const result =
        snapshot(
            fixture,

            190,
        );

    assert.equal(
        result.reloading,

        false,
    );

    assert.equal(
        result.reloadProgress,

        null,
    );

    assert.equal(
        result.reloadRemainingTicks,

        0,
    );
});


test("HUD does not mutate authoritative ammunition", () => {
    const fixture =
        createFixture();

    const original =
        JSON.stringify(fixture);

    for (
        let tick = 100;
        tick < 1000;
        tick++
    ) {
        snapshot(
            fixture,

            tick,
        );
    }

    assert.equal(
        JSON.stringify(fixture),

        original,
    );
});


test("HUD rejects invalid magazine values", () => {
    const fixture =
        createFixture();

    fixture.ammunition.loadedAmmo = 101;

    assert.equal(
        snapshot(fixture),

        null,
    );

    fixture.ammunition.loadedAmmo = -1;

    assert.equal(
        snapshot(fixture),

        null,
    );
});
