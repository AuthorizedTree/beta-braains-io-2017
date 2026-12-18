import test from "node:test";
import assert from "node:assert/strict";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    transitionPlayerToDead
} from "../../src/players/player-death.ts";

import {
    createMeleeEquipmentState,

    getEquippedMeleeWeapon
} from "../../src/weapons/melee-equipment-state.ts";

import {
    getLivingMeleePlayers,

    clearDeadPlayerMeleeEquipment,

    synchronizeLivingDevelopmentMeleeEquipment
} from "../../src/weapons/melee-death-cleanup.ts";


function createPlayer(
    bodyId = 42,
    characterType = "human"
) {
    return createCharacterPlayerState(
        bodyId,
        0,
        characterType
    );
}


function synchronize(
    equipment,
    players
) {
    synchronizeLivingDevelopmentMeleeEquipment(
        equipment,

        players,

        true,

        "katana"
    );
}


test("living humans remain eligible for development melee equipment", () => {
    const equipment =
        createMeleeEquipmentState();

    const players = {
        "player-a": createPlayer()
    };

    synchronize(
        equipment,
        players
    );

    assert.ok(
        getEquippedMeleeWeapon(
            equipment,
            "player-a"
        )
    );
});


test("clears equipped melee weapons when the owner dies", () => {
    const equipment =
        createMeleeEquipmentState();

    const player = createPlayer();

    const players = {
        "player-a": player
    };

    synchronize(
        equipment,
        players
    );

    assert.ok(
        getEquippedMeleeWeapon(
            equipment,
            "player-a"
        )
    );

    transitionPlayerToDead(player);

    const cleared =
        clearDeadPlayerMeleeEquipment(
            equipment,
            players
        );

    assert.equal(cleared, 1);

    assert.ok(
        !getEquippedMeleeWeapon(
            equipment,
            "player-a"
        )
    );
});


test("dead players do not receive replacement melee equipment", () => {
    const equipment =
        createMeleeEquipmentState();

    const player = createPlayer();

    const players = {
        "player-a": player
    };

    synchronize(
        equipment,
        players
    );

    transitionPlayerToDead(player);

    synchronize(
        equipment,
        players
    );

    const snapshot =
        structuredClone(equipment);

    for (let i = 0; i < 20; i++) {
        synchronize(
            equipment,
            players
        );
    }

    assert.ok(
        !getEquippedMeleeWeapon(
            equipment,
            "player-a"
        )
    );

    assert.deepEqual(
        equipment,
        snapshot
    );
});


test("melee death cleanup preserves other living player's equipment", () => {
    const equipment =
        createMeleeEquipmentState();

    const first = createPlayer(42);

    const second = createPlayer(43);

    second.spawnSlot = 1;

    const players = {
        "player-a": first,
        "player-b": second
    };

    synchronize(
        equipment,
        players
    );

    const livingWeapon =
        getEquippedMeleeWeapon(
            equipment,
            "player-b"
        );

    assert.ok(livingWeapon);

    const snapshot =
        structuredClone(livingWeapon);

    transitionPlayerToDead(first);

    synchronize(
        equipment,
        players
    );

    assert.ok(
        !getEquippedMeleeWeapon(
            equipment,
            "player-a"
        )
    );

    assert.deepEqual(
        getEquippedMeleeWeapon(
            equipment,
            "player-b"
        ),

        snapshot
    );
});


test("dead players cannot receive initial development melee equipment", () => {
    const equipment =
        createMeleeEquipmentState();

    const player = createPlayer();

    const players = {
        "player-a": player
    };

    transitionPlayerToDead(player);

    const snapshot =
        structuredClone(equipment);

    synchronize(
        equipment,
        players
    );

    assert.ok(
        !getEquippedMeleeWeapon(
            equipment,
            "player-a"
        )
    );

    assert.deepEqual(
        equipment,
        snapshot
    );
});


test("preserves existing zombie melee equipment restrictions", () => {
    const characterTypes = [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ];

    for (const characterType of characterTypes) {
        const equipment =
            createMeleeEquipmentState();

        const players = {
            "player-a": createPlayer(
                42,
                characterType
            )
        };

        synchronize(
            equipment,
            players
        );

        assert.ok(
            !getEquippedMeleeWeapon(
                equipment,
                "player-a"
            )
        );
    }
});


test("living melee player filtering excludes dead players without modifying player records", () => {
    const first = createPlayer(42);

    const second = createPlayer(43);

    transitionPlayerToDead(second);

    const players = {
        "player-a": first,
        "player-b": second
    };

    const snapshot =
        structuredClone(players);

    const livingPlayers =
        getLivingMeleePlayers(players);

    assert.deepEqual(
        Object.keys(livingPlayers),
        ["player-a"]
    );

    assert.strictEqual(
        livingPlayers["player-a"],
        first
    );

    assert.deepEqual(
        players,
        snapshot
    );
});


test("rollback replay reproduces identical melee death cleanup", () => {
    const equipment =
        createMeleeEquipmentState();

    const player = createPlayer();

    const players = {
        "player-a": player
    };

    synchronize(
        equipment,
        players
    );

    const snapshot =
        structuredClone({
            equipment,
            players
        });

    transitionPlayerToDead(player);

    synchronize(
        equipment,
        players
    );

    const expected =
        structuredClone(equipment);

    const restored =
        structuredClone(snapshot);

    transitionPlayerToDead(
        restored.players["player-a"]
    );

    synchronize(
        restored.equipment,
        restored.players
    );

    assert.deepEqual(
        restored.equipment,
        expected
    );
});