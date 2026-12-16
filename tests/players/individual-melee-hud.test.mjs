
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    createWeaponInspectionSnapshot,
} from "../../src/weapons/weapon-inspection.ts";

import {
    getIndividualMeleeHudText,
    drawIndividualMeleeHud,
} from "../../client/rendering/individual-melee-hud.ts";


const rarities = [
    "normal",

    "special",

    "rare",

    "legendary",
];


function findWeapon(
    weaponId,

    rarity,
) {
    for (let seed = 0; seed < 10000; seed++) {
        const weapon =
            createWeaponInstance(
                1,

                weaponId,

                seed,
            );

        if (weapon.rarity === rarity) {
            return weapon;
        }
    }

    throw new Error(
        `Weapon not found: ${rarity} ${weaponId}`,
    );
}


test("melee HUD displays all four weapon rarities", () => {
    for (const rarity of rarities) {
        const weapon =
            findWeapon(
                "katana",

                rarity,
            );

        const snapshot =
            createWeaponInspectionSnapshot(
                weapon,
            );

        const expected =
            rarity.charAt(0).toUpperCase() +
            rarity.slice(1) +
            " Katana";

        assert.equal(
            getIndividualMeleeHudText(
                snapshot,
            ),

            expected,
        );
    }
});


test("melee HUD supports all six melee weapons", () => {
    const weapons = {
        stick: "Stick",

        drumstick: "Drumstick",

        crowbar: "Crowbar",

        bat: "Bat",

        katana: "Katana",

        swordfish: "Swordfish",
    };

    for (
        const [weaponId, name] of
            Object.entries(weapons)
    ) {
        const weapon =
            findWeapon(
                weaponId,

                "normal",
            );

        const snapshot =
            createWeaponInspectionSnapshot(
                weapon,
            );

        assert.equal(
            getIndividualMeleeHudText(
                snapshot,
            ),

            `Normal ${name}`,
        );
    }
});


test("melee HUD rejects ranged weapon snapshots", () => {
    const weapon =
        createWeaponInstance(
            1,

            "uzi",

            12345,
        );

    const snapshot =
        createWeaponInspectionSnapshot(
            weapon,
        );

    assert.equal(
        getIndividualMeleeHudText(
            snapshot,
        ),

        null,
    );
});


test("melee HUD hides when no weapon is equipped", () => {
    assert.equal(
        getIndividualMeleeHudText(null),

        null,
    );
});


test("melee HUD draws the title and restores canvas state", () => {
    const snapshot =
        createWeaponInspectionSnapshot(
            findWeapon(
                "katana",

                "legendary",
            ),
        );

    const calls = [];

    const ctx = {
        save() {
            calls.push("save");
        },

        restore() {
            calls.push("restore");
        },

        fillRect() {},

        fillText(text) {
            calls.push(text);
        },
    };

    drawIndividualMeleeHud(
        ctx,

        snapshot,

        1280,

        720,
    );

    assert.deepEqual(
        calls,

        [
            "save",

            "Legendary Katana",

            "Melee weapon",

            "restore",
        ],
    );
});
