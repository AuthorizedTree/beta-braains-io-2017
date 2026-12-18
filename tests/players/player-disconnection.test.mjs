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
    disconnectPlayer
} from "../../src/players/player-disconnection.ts";

import {
    synchronizeLivingDevelopmentMeleeEquipment
} from "../../src/weapons/melee-death-cleanup.ts";

import {
    getEquippedMeleeWeapon
} from "../../src/weapons/melee-equipment-state.ts";

import {
    synchronizeLivingDevelopmentRangedEquipment
} from "../../src/weapons/ranged-death-cleanup.ts";

import {
    getEquippedRangedWeapon
} from "../../src/weapons/ranged-equipment-state.ts";

import {
    synchronizeIndividualRangedAmmunition,

    getPlayerRangedAmmunition
} from "../../src/weapons/ranged-ammunition-state.ts";

import {
    KNOCKBACK_CONFIG,

    applyZombieKnockback,

    getKnockbackVelocity
} from "../../src/combat/player-knockback.ts";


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


test("living players can disconnect without recording a death", () => {
    const state = createState();

    addPlayer(state);

    const destroyedBodies = [];

    const result =
        disconnectPlayer(
            state,

            "player-a",

            bodyId => {
                destroyedBodies.push(bodyId);
            }
        );

    assert.equal(
        result,
        true
    );

    assert.deepEqual(
        destroyedBodies,
        [42]
    );

    assert.equal(
        state.players["player-a"],
        undefined
    );

    assert.deepEqual(
        state.deathHistory,
        []
    );
});


test("dead players can disconnect without recording another death", () => {
    const state = createState();

    addPlayer(state);

    state.tick = 100;

    recordPlayerDeath(
        state,
        "player-a"
    );

    const history =
        structuredClone(
            state.deathHistory
        );

    const destroyedBodies = [];

    disconnectPlayer(
        state,

        "player-a",

        bodyId => {
            destroyedBodies.push(bodyId);
        }
    );

    assert.deepEqual(
        destroyedBodies,
        [42]
    );

    assert.equal(
        state.players["player-a"],
        undefined
    );

    assert.deepEqual(
        state.deathHistory,
        history
    );
});


test("unknown player disconnections are ignored", () => {
    const state = createState();

    const original =
        structuredClone(state);

    const result =
        disconnectPlayer(
            state,

            "missing-player",

            () => {
                assert.fail(
                    "Unexpected body destruction"
                );
            }
        );

    assert.equal(
        result,
        false
    );

    assert.deepEqual(
        state,
        original
    );
});


test("repeated disconnections do not destroy the same body twice", () => {
    const state = createState();

    addPlayer(state);

    let destructionCount = 0;

    function destroyBody() {
        destructionCount++;
    }

    assert.equal(
        disconnectPlayer(
            state,
            "player-a",
            destroyBody
        ),
        true
    );

    assert.equal(
        disconnectPlayer(
            state,
            "player-a",
            destroyBody
        ),
        false
    );

    assert.equal(
        destructionCount,
        1
    );
});


test("disconnection preserves other players and removes the departing spawn slot record", () => {
    const state = createState();

    addPlayer(
        state,
        "player-a",
        42,
        "human",
        0
    );

    const second = addPlayer(
        state,
        "player-b",
        43,
        "green-zombie",
        1
    );

    const originalSecond =
        structuredClone(second);

    disconnectPlayer(
        state,
        "player-a",
        () => {}
    );

    assert.deepEqual(
        state.players["player-b"],
        originalSecond
    );

    assert.deepEqual(
        Object.values(state.players).map(
            player => player.spawnSlot
        ),

        [1]
    );
});


test("disconnection clears ranged equipment ammunition and firing state", () => {
    const state = createState();

    const player =
        addPlayer(state);

    synchronizeLivingDevelopmentRangedEquipment(
        state,

        true,

        "minigun"
    );

    const equippedWeapon =
        getEquippedRangedWeapon(
            state.rangedEquipment,
            "player-a"
        );

    assert.ok(equippedWeapon);

    synchronizeIndividualRangedAmmunition(
        state.rangedAmmunition,

        player,

        true,

        equippedWeapon
    );

    assert.ok(
        getPlayerRangedAmmunition(
            state.rangedAmmunition,
            player.body
        )
    );

    state.rangedFireCooldowns[42] = 100;

    state.rangedConsumedPresses[42] = 5;

    state.rangedReloadPresses[42] = 7;

    disconnectPlayer(
        state,
        "player-a",
        () => {}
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
            42
        )
    );

    assert.equal(
        state.rangedFireCooldowns[42],
        undefined
    );

    assert.equal(
        state.rangedConsumedPresses[42],
        undefined
    );

    assert.equal(
        state.rangedReloadPresses[42],
        undefined
    );
});


test("disconnection clears temporary melee equipment", () => {
    const state = createState();

    addPlayer(state);

    synchronizeLivingDevelopmentMeleeEquipment(
        state.meleeEquipment,

        state.players,

        true,

        "katana"
    );

    assert.ok(
        getEquippedMeleeWeapon(
            state.meleeEquipment,
            "player-a"
        )
    );

    disconnectPlayer(
        state,
        "player-a",
        () => {}
    );

    assert.ok(
        !getEquippedMeleeWeapon(
            state.meleeEquipment,
            "player-a"
        )
    );
});


test("disconnection clears active player knockback", () => {
    const state = createState();

    const player = addPlayer(
        state,
        "player-a",
        42,
        "green-zombie"
    );

    applyZombieKnockback(
        state.knockbackEffects,

        player,

        1,

        0,

        KNOCKBACK_CONFIG.developmentSpeed,

        true
    );

    const before =
        getKnockbackVelocity(
            state.knockbackEffects,
            42
        );

    assert.ok(
        Math.hypot(
            before.x,
            before.y
        ) > 0
    );

    disconnectPlayer(
        state,
        "player-a",
        () => {}
    );

    const after =
        getKnockbackVelocity(
            state.knockbackEffects,
            42
        );

    assert.equal(after.x, 0);

    assert.equal(after.y, 0);
});


test("disconnection preserves historical records and existing projectile state", () => {
    const state = createState();

    addPlayer(state);

    recordPlayerDeath(
        state,
        "player-a"
    );

    const originalDeathHistory =
        structuredClone(
            state.deathHistory
        );

    const originalInfectionHistory =
        structuredClone(
            state.infectionHistory
        );

    const originalProjectiles =
        structuredClone(
            state.rangedProjectiles
        );

    disconnectPlayer(
        state,
        "player-a",
        () => {}
    );

    assert.deepEqual(
        state.deathHistory,

        originalDeathHistory
    );

    assert.deepEqual(
        state.infectionHistory,

        originalInfectionHistory
    );

    assert.deepEqual(
        state.rangedProjectiles,

        originalProjectiles
    );
});


test("disconnection succeeds when the physics body is already missing", () => {
    const state = createState();

    addPlayer(state);

    const existingBodies =
        new Set();

    const result =
        disconnectPlayer(
            state,

            "player-a",

            bodyId => {
                if (
                    existingBodies.has(bodyId)
                ) {
                    existingBodies.delete(bodyId);
                }
            }
        );

    assert.equal(
        result,
        true
    );

    assert.equal(
        state.players["player-a"],
        undefined
    );
});


test("failed physics cleanup does not prematurely delete the player record", () => {
    const state = createState();

    addPlayer(state);

    const original =
        structuredClone(state);

    assert.throws(() => {
        disconnectPlayer(
            state,

            "player-a",

            () => {
                throw new Error(
                    "Physics cleanup failed"
                );
            }
        );
    });

    assert.deepEqual(
        state,
        original
    );
});


test("rollback replay reproduces identical player disconnection cleanup", () => {
    const state = createState();

    addPlayer(state);

    recordPlayerDeath(
        state,
        "player-a"
    );

    const snapshot =
        structuredClone(state);

    const firstDestroyedBodies = [];

    disconnectPlayer(
        state,

        "player-a",

        bodyId => {
            firstDestroyedBodies.push(bodyId);
        }
    );

    const expected =
        structuredClone(state);

    const restored =
        structuredClone(snapshot);

    const replayDestroyedBodies = [];

    disconnectPlayer(
        restored,

        "player-a",

        bodyId => {
            replayDestroyedBodies.push(bodyId);
        }
    );

    assert.deepEqual(
        restored,
        expected
    );

    assert.deepEqual(
        replayDestroyedBodies,
        firstDestroyedBodies
    );
});