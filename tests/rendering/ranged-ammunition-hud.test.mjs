import test from "node:test";

import assert from "node:assert/strict";

import {
    getRangedAmmunitionHudText,

    drawRangedAmmunitionHud,

    RANGED_AMMUNITION_HUD_CONFIG

} from "../../client/rendering/ranged-ammunition-hud.ts";

import {
    createPlayerRangedAmmunition
} from "../../src/weapons/ranged-ammunition-state.ts";

const human = {
    body: 1,
    alive: true,
    faction: "human"
};

function createAmmunitionState(weaponId) {
    return {
        1: createPlayerRangedAmmunition(
            weaponId
        )
    };
}

function createMockCanvasContext() {
    const calls = [];

    const ctx = {
        save() {
            calls.push(["save"]);
        },

        restore() {
            calls.push(["restore"]);
        },

        measureText(text) {
            return {
                width: text.length * 10
            };
        },

        fillRect(x, y, width, height) {
            calls.push([
                "fillRect",
                x,
                y,
                width,
                height
            ]);
        },

        fillText(text, x, y, maxWidth) {
            calls.push([
                "fillText",
                text,
                x,
                y,
                maxWidth
            ]);
        }
    };

    return {
        ctx,
        calls
    };
}

// 1
test("displays historical ammunition text for all seven ranged weapons", () => {
    const expected = {
        glock: "Glock 20 / 60",

        shotgun: "Shotgun 8 / 28",

        ak47: "AK-47 30 / 90",

        uzi: "Uzi 35 / 96",

        minigun: "Minigun 100 / 300",

        sniper: "Sniper Rifle 15 / 40",

        "potato-gun": "Potato Gun 8 / 34"
    };

    for (
        const [weaponId, text]
        of Object.entries(expected)
    ) {
        assert.equal(
            getRangedAmmunitionHudText(
                human,

                weaponId,

                createAmmunitionState(
                    weaponId
                )
            ),

            text
        );
    }
});

// 2
test("updates ammunition text after firing and reloading", () => {
    const state =
        createAmmunitionState("ak47");

    assert.equal(
        getRangedAmmunitionHudText(
            human, "ak47", state
        ),
        "AK-47 30 / 90"
    );

    // Simulate synchronized firing state.
    state[1].loadedAmmo = 20;

    assert.equal(
        getRangedAmmunitionHudText(
            human, "ak47", state
        ),
        "AK-47 20 / 90"
    );

    // Simulate an active reload.
    state[1].reloadStartedTick = 100;
    state[1].reloadUntilTick = 156;

    assert.equal(
        getRangedAmmunitionHudText(
            human, "ak47", state
        ),
        "AK-47 20 / 90"
    );

    // Simulate authoritative completion.
    state[1].loadedAmmo = 30;
    state[1].reserveAmmo = 80;

    state[1].reloadStartedTick = null;
    state[1].reloadUntilTick = null;

    assert.equal(
        getRangedAmmunitionHudText(
            human, "ak47", state
        ),
        "AK-47 30 / 80"
    );
});

// 3
test("keeps the ammunition HUD visible when ammunition is exhausted", () => {
    const state =
        createAmmunitionState("shotgun");

    state[1].loadedAmmo = 0;

    assert.equal(
        getRangedAmmunitionHudText(
            human, "shotgun", state
        ),
        "Shotgun 0 / 28"
    );

    state[1].reserveAmmo = 0;

    assert.equal(
        getRangedAmmunitionHudText(
            human, "shotgun", state
        ),
        "Shotgun 0 / 0"
    );
});

// 4
test("hides ammunition for zombies inactive humans and unarmed players", () => {
    const state =
        createAmmunitionState("glock");

    assert.equal(
        getRangedAmmunitionHudText(
            undefined, "glock", state
        ),
        null
    );

    assert.equal(
        getRangedAmmunitionHudText(
            {
                ...human,

                faction: "zombie"
            },

            "glock",

            state
        ),
        null
    );

    assert.equal(
        getRangedAmmunitionHudText(
            {
                ...human,

                alive: false
            },

            "glock",

            state
        ),
        null
    );

    // Unarmed or protected lobby.
    assert.equal(
        getRangedAmmunitionHudText(
            human, null, state
        ),
        null
    );

    // Equipped melee weapon.
    assert.equal(
        getRangedAmmunitionHudText(
            human, "katana", state
        ),
        null
    );
});

// 5
test("rejects missing mismatched or malformed ammunition state", () => {
    const state =
        createAmmunitionState("glock");

    assert.equal(
        getRangedAmmunitionHudText(
            human, "glock", undefined
        ),
        null
    );

    assert.equal(
        getRangedAmmunitionHudText(
            human, "ak47", state
        ),
        null
    );

    for (const invalid of [-1, 21, 1.5, NaN]) {
        state[1].loadedAmmo = invalid;

        assert.equal(
            getRangedAmmunitionHudText(
                human, "glock", state
            ),
            null
        );
    }

    state[1].loadedAmmo = 20;

    state[1].reserveAmmo = -1;

    assert.equal(
        getRangedAmmunitionHudText(
            human, "glock", state
        ),
        null
    );
});

// 6
test("displays only the selected local player's ammunition without modifying state", () => {
    const state =
        createAmmunitionState("ak47");

    state[2] =
        createPlayerRangedAmmunition(
            "ak47"
        );

    state[1].loadedAmmo = 7;
    state[1].reserveAmmo = 23;

    state[2].loadedAmmo = 19;
    state[2].reserveAmmo = 60;

    const before =
        structuredClone(state);

    assert.equal(
        getRangedAmmunitionHudText(
            human, "ak47", state
        ),
        "AK-47 7 / 23"
    );

    assert.equal(
        getRangedAmmunitionHudText(
            {
                ...human,
                body: 2
            },

            "ak47",

            state
        ),
        "AK-47 19 / 60"
    );

    assert.deepEqual(
        state,
        before
    );
});

// 7
test("anchors the ammunition HUD to the bottom-right viewport corner", () => {
    const { ctx, calls } =
        createMockCanvasContext();

    const config =
        RANGED_AMMUNITION_HUD_CONFIG;

    drawRangedAmmunitionHud(
        ctx,

        "AK-47 30 / 90",

        1280,

        720
    );

    const rectangle =
        calls.find(
            call => call[0] === "fillRect"
        );

    const text =
        calls.find(
            call => call[0] === "fillText"
        );

    // Background's right edge.
    assert.equal(
        rectangle[1] + rectangle[3],

        1280 - config.marginRight
    );

    // Background's bottom edge.
    assert.equal(
        rectangle[2] + rectangle[4],

        720 - config.marginBottom
    );

    assert.equal(
        text[1],

        "AK-47 30 / 90"
    );

    assert.equal(
        text[2],

        1280 -
            config.marginRight -
            config.paddingX
    );

    assert.deepEqual(
        calls[0],
        ["save"]
    );

    assert.deepEqual(
        calls.at(-1),
        ["restore"]
    );
});

// 8
test("does not draw hidden ammunition HUDs or invalid viewports", () => {
    const { ctx, calls } =
        createMockCanvasContext();

    drawRangedAmmunitionHud(
        ctx, null, 1280, 720
    );

    drawRangedAmmunitionHud(
        ctx, "AK-47 30 / 90", 0, 720
    );

    drawRangedAmmunitionHud(
        ctx, "AK-47 30 / 90", 1280, 0
    );

    drawRangedAmmunitionHud(
        ctx, "AK-47 30 / 90", NaN, 720
    );

    assert.deepEqual(
        calls,
        []
    );
});