import test from "node:test";
import assert from "node:assert/strict";

import {
    GAME_CONFIG
} from "../../src/config/game-config.ts";

import {
    createGameState
} from "../../src/game/game-state.ts";

import {
    createCharacterPlayerState
} from "../../src/players/player-state.ts";

import {
    recordPlayerDeath
} from "../../src/players/player-death.ts";

import {
    getEquippedRangedWeapon
} from "../../src/weapons/ranged-equipment-state.ts";

import {
    getPlayerRangedAmmunition,

    synchronizeIndividualRangedAmmunition
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    clearDeadPlayerRangedState,

    synchronizeLivingDevelopmentRangedEquipment
} from "../../src/weapons/ranged-death-cleanup.ts";


const WEAPON_ID = "minigun";


function createState() {
    return createGameState(
        GAME_CONFIG.world.initialMapId
    );
}


function addPlayer(
    state,
    playerId = "player-a",
    bodyId = 42,
    characterType = "human",
    spawnSlot = 0
) {
    const player =
        createCharacterPlayerState(
            bodyId,
            spawnSlot,
            characterType
        );

    state.players[playerId] =
        player;

    return player;
}


function synchronizeEquipment(state) {
    synchronizeLivingDevelopmentRangedEquipment(
        state,

        true,

        WEAPON_ID
    );
}


function initializeAmmunition(
    state,
    playerId
) {
    const player =
        state.players[playerId];

    const weapon =
        getEquippedRangedWeapon(
            state.rangedEquipment,
            playerId
        );

    assert.ok(weapon);

    synchronizeIndividualRangedAmmunition(
        state.rangedAmmunition,

        player,

        true,

        weapon
    );
}


test("living humans remain eligible for ranged equipment and ammunition", () => {
    const state = createState();

    const player = addPlayer(state);

    synchronizeEquipment(state);

    initializeAmmunition(
        state,
        "player-a"
    );

    assert.ok(
        getEquippedRangedWeapon(
            state.rangedEquipment,
            "player-a"
        )
    );

    assert.ok(
        getPlayerRangedAmmunition(
            state.rangedAmmunition,
            player.body
        )
    );
});


test("death cleanup removes ranged equipment and ammunition", () => {
    const state = createState();

    const player = addPlayer(state);

    synchronizeEquipment(state);

    initializeAmmunition(
        state,
        "player-a"
    );

    const ammunition =
        getPlayerRangedAmmunition(
            state.rangedAmmunition,
            player.body
        );

    assert.ok(ammunition);

    // Represent an existing pending reload.
    ammunition.reloadStartedTick = 100;

    ammunition.reloadUntilTick = 140;

    recordPlayerDeath(
        state,
        "player-a"
    );

    clearDeadPlayerRangedState(
        state
    );

    assert.ok(
        !getEquippedRangedWeapon(
            state.rangedEquipment,
            "player-a"
        )
    );

    assert.ok(
        !getPlayerRangedAmmunition(
            state.rangedAmmunition,
            player.body
        )
    );
});


test("death cleanup removes firing and reload sequence tracking", () => {
    const state = createState();

    const player = addPlayer(state);

    state.rangedFireCooldowns[
        player.body
    ] = 150;

    state.rangedConsumedPresses[
        player.body
    ] = 12;

    state.rangedReloadPresses[
        player.body
    ] = 7;

    recordPlayerDeath(
        state,
        "player-a"
    );

    clearDeadPlayerRangedState(
        state
    );

    assert.equal(
        state.rangedFireCooldowns[
            player.body
        ],
        undefined
    );

    assert.equal(
        state.rangedConsumedPresses[
            player.body
        ],
        undefined
    );

    assert.equal(
        state.rangedReloadPresses[
            player.body
        ],
        undefined
    );
});


test("ranged death cleanup preserves living player equipment and ammunition", () => {
    const state = createState();

    addPlayer(
        state,
        "player-a",
        42
    );

    const livingPlayer =
        addPlayer(
            state,
            "player-b",
            43,
            "human",
            1
        );

    synchronizeEquipment(state);

    initializeAmmunition(
        state,
        "player-a"
    );

    initializeAmmunition(
        state,
        "player-b"
    );

    state.rangedFireCooldowns[43] = 200;

    state.rangedConsumedPresses[43] = 8;

    state.rangedReloadPresses[43] = 4;

    const originalWeapon =
        structuredClone(
            getEquippedRangedWeapon(
                state.rangedEquipment,
                "player-b"
            )
        );

    const originalAmmunition =
        structuredClone(
            getPlayerRangedAmmunition(
                state.rangedAmmunition,
                livingPlayer.body
            )
        );

    recordPlayerDeath(
        state,
        "player-a"
    );

    synchronizeEquipment(state);

    assert.deepEqual(
        getEquippedRangedWeapon(
            state.rangedEquipment,
            "player-b"
        ),

        originalWeapon
    );

    assert.deepEqual(
        getPlayerRangedAmmunition(
            state.rangedAmmunition,
            livingPlayer.body
        ),

        originalAmmunition
    );

    assert.equal(
        state.rangedFireCooldowns[43],
        200
    );

    assert.equal(
        state.rangedConsumedPresses[43],
        8
    );

    assert.equal(
        state.rangedReloadPresses[43],
        4
    );
});


test("repeated synchronization does not reallocate ranged equipment to dead players", () => {
    const state = createState();

    addPlayer(state);

    synchronizeEquipment(state);

    initializeAmmunition(
        state,
        "player-a"
    );

    recordPlayerDeath(
        state,
        "player-a"
    );

    synchronizeEquipment(state);

    const snapshot =
        structuredClone(state);

    for (let i = 0; i < 20; i++) {
        synchronizeEquipment(state);
    }

    assert.deepEqual(
        state,
        snapshot
    );
});


test("dead players cannot receive initial ranged equipment", () => {
    const state = createState();

    addPlayer(state);

    recordPlayerDeath(
        state,
        "player-a"
    );

    synchronizeEquipment(state);

    assert.ok(
        !getEquippedRangedWeapon(
            state.rangedEquipment,
            "player-a"
        )
    );
});


test("preserves existing zombie ranged weapon restrictions", () => {
    const characterTypes = [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ];

    for (const characterType of characterTypes) {
        const state = createState();

        addPlayer(
            state,
            "player-a",
            42,
            characterType
        );

        synchronizeEquipment(state);

        assert.ok(
            !getEquippedRangedWeapon(
                state.rangedEquipment,
                "player-a"
            )
        );
    }
});


test("ranged death cleanup leaves projectile state untouched", () => {
    const state = createState();

    addPlayer(state);

    synchronizeEquipment(state);

    const projectileState =
        state.rangedProjectiles;

    const snapshot =
        structuredClone(
            projectileState
        );

    recordPlayerDeath(
        state,
        "player-a"
    );

    clearDeadPlayerRangedState(
        state
    );

    assert.strictEqual(
        state.rangedProjectiles,
        projectileState
    );

    assert.deepEqual(
        state.rangedProjectiles,
        snapshot
    );
});


test("ranged cleanup preserves player records and death history", () => {
    const state = createState();

    const player = addPlayer(state);

    player.firePress = 12;

    player.secondaryPress = 7;

    recordPlayerDeath(
        state,
        "player-a"
    );

    const playerSnapshot =
        structuredClone(player);

    const historySnapshot =
        structuredClone(
            state.deathHistory
        );

    clearDeadPlayerRangedState(
        state
    );

    assert.deepEqual(
        state.players["player-a"],
        playerSnapshot
    );

    assert.deepEqual(
        state.deathHistory,
        historySnapshot
    );
});


test("rollback replay reproduces identical ranged death cleanup", () => {
    const state = createState();

    addPlayer(state);

    synchronizeEquipment(state);

    initializeAmmunition(
        state,
        "player-a"
    );

    state.rangedFireCooldowns[42] = 100;

    state.rangedConsumedPresses[42] = 5;

    state.rangedReloadPresses[42] = 3;

    const snapshot =
        structuredClone(state);

    recordPlayerDeath(
        state,
        "player-a"
    );

    synchronizeEquipment(state);

    const expected =
        structuredClone(state);

    const restored =
        structuredClone(snapshot);

    recordPlayerDeath(
        restored,
        "player-a"
    );

    synchronizeEquipment(restored);

    assert.deepEqual(
        restored,
        expected
    );
});