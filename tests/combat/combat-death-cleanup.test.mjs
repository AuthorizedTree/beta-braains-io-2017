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
    KNOCKBACK_CONFIG,

    applyZombieKnockback,

    getKnockbackVelocity
} from "../../src/combat/player-knockback.ts";

import {
    getShooterRecoilVelocity
} from "../../src/combat/shooter-recoil.ts";

import {
    getMeleeStunWindow,

    isPlayerStunned,

    isPlayerStunProtected
} from "../../src/combat/melee-stun-state.ts";

import {
    getMeleeSlowWindow,

    isPlayerSlowed,

    isPlayerSlowProtected
} from "../../src/combat/melee-slow-state.ts";

import {
    clearDeadPlayerCombatEffects
} from "../../src/combat/combat-death-cleanup.ts";


function createState() {
    return createGameState(
        GAME_CONFIG.world.initialMapId
    );
}


function addPlayer(
    state,
    playerId = "player-a",
    bodyId = 42,
    characterType = "green-zombie",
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


function applyKnockback(
    state,
    player
) {
    applyZombieKnockback(
        state.knockbackEffects,

        player,

        1,

        0,

        KNOCKBACK_CONFIG.developmentSpeed,

        true
    );

    const velocity =
        getKnockbackVelocity(
            state.knockbackEffects,

            player.body
        );

    assert.ok(
        Math.hypot(
            velocity.x,
            velocity.y
        ) > 0
    );
}


test("combat death cleanup preserves living player knockback", () => {
    const state = createState();

    const player =
        addPlayer(state);

    applyKnockback(
        state,
        player
    );

    const original =
        structuredClone(
            state.knockbackEffects
        );

    clearDeadPlayerCombatEffects(
        state
    );

    assert.deepEqual(
        state.knockbackEffects,
        original
    );
});


test("combat death cleanup removes dead zombie knockback", () => {
    const characterTypes = [
        "red-zombie",
        "green-zombie",
        "purple-zombie"
    ];

    for (const characterType of characterTypes) {
        const state = createState();

        const player = addPlayer(
            state,
            "player-a",
            42,
            characterType
        );

        applyKnockback(
            state,
            player
        );

        recordPlayerDeath(
            state,
            "player-a"
        );

        clearDeadPlayerCombatEffects(
            state
        );

        const velocity =
            getKnockbackVelocity(
                state.knockbackEffects,

                player.body
            );

        assert.equal(velocity.x, 0);

        assert.equal(velocity.y, 0);
    }
});


test("combat cleanup does not remove unrelated living player effects", () => {
    const state = createState();

    const first = addPlayer(
        state,
        "player-a",
        42
    );

    const second = addPlayer(
        state,
        "player-b",
        43,
        "purple-zombie",
        1
    );

    applyKnockback(
        state,
        first
    );

    applyKnockback(
        state,
        second
    );

    const originalVelocity =
        structuredClone(
            getKnockbackVelocity(
                state.knockbackEffects,

                second.body
            )
        );

    recordPlayerDeath(
        state,
        "player-a"
    );

    clearDeadPlayerCombatEffects(
        state
    );

    const deadVelocity =
        getKnockbackVelocity(
            state.knockbackEffects,

            first.body
        );

    assert.equal(
        deadVelocity.x,
        0
    );

    assert.equal(
        deadVelocity.y,
        0
    );

    assert.deepEqual(
        getKnockbackVelocity(
            state.knockbackEffects,

            second.body
        ),

        originalVelocity
    );
});


test("repeated combat death cleanup is deterministic and idempotent", () => {
    const state = createState();

    const player =
        addPlayer(state);

    applyKnockback(
        state,
        player
    );

    recordPlayerDeath(
        state,
        "player-a"
    );

    clearDeadPlayerCombatEffects(
        state
    );

    const snapshot =
        structuredClone(state);

    for (let i = 0; i < 20; i++) {
        clearDeadPlayerCombatEffects(
            state
        );
    }

    assert.deepEqual(
        state,
        snapshot
    );
});


test("empty game states require no combat death cleanup", () => {
    const state = createState();

    const snapshot =
        structuredClone(state);

    clearDeadPlayerCombatEffects(
        state
    );

    assert.deepEqual(
        state,
        snapshot
    );
});


test("dead players with empty status state report no active combat effects", () => {
    const state = createState();

    const player = addPlayer(
        state,
        "player-a",
        42,
        "human"
    );

    recordPlayerDeath(
        state,
        "player-a"
    );

    clearDeadPlayerCombatEffects(
        state
    );

    const recoil =
        getShooterRecoilVelocity(
            state.shooterRecoil,

            player.body
        );

    assert.equal(recoil.x, 0);

    assert.equal(recoil.y, 0);

    assert.ok(
        !getMeleeStunWindow(
            state.meleeStun,
            "player-a"
        )
    );

    assert.ok(
        !getMeleeSlowWindow(
            state.meleeSlow,
            "player-a"
        )
    );

    assert.equal(
        isPlayerStunned(
            state.meleeStun,
            "player-a",
            state.tick
        ),
        false
    );

    assert.equal(
        isPlayerStunProtected(
            state.meleeStun,
            "player-a",
            state.tick
        ),
        false
    );

    assert.equal(
        isPlayerSlowed(
            state.meleeSlow,
            "player-a",
            state.tick
        ),
        false
    );

    assert.equal(
        isPlayerSlowProtected(
            state.meleeSlow,
            "player-a",
            state.tick
        ),
        false
    );
});


test("combat cleanup preserves player state and historical records", () => {
    const state = createState();

    const player =
        addPlayer(state);

    state.tick = 250;

    applyKnockback(
        state,
        player
    );

    recordPlayerDeath(
        state,
        "player-a"
    );

    const playerSnapshot =
        structuredClone(player);

    const deathSnapshot =
        structuredClone(
            state.deathHistory
        );

    const infectionSnapshot =
        structuredClone(
            state.infectionHistory
        );

    clearDeadPlayerCombatEffects(
        state
    );

    assert.deepEqual(
        state.players["player-a"],
        playerSnapshot
    );

    assert.deepEqual(
        state.deathHistory,
        deathSnapshot
    );

    assert.deepEqual(
        state.infectionHistory,
        infectionSnapshot
    );

    assert.equal(state.tick, 250);
});


test("rollback replay reproduces identical combat death cleanup", () => {
    const state = createState();

    const player =
        addPlayer(state);

    applyKnockback(
        state,
        player
    );

    const snapshot =
        structuredClone(state);

    recordPlayerDeath(
        state,
        "player-a"
    );

    clearDeadPlayerCombatEffects(
        state
    );

    const expected =
        structuredClone(state);

    const restored =
        structuredClone(snapshot);

    recordPlayerDeath(
        restored,
        "player-a"
    );

    clearDeadPlayerCombatEffects(
        restored
    );

    assert.deepEqual(
        restored,
        expected
    );
});