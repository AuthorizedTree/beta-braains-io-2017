
import test from "node:test";
import assert from "node:assert/strict";

import {
    createPlayerState,
    createFactionPlayerState,
    applyPlayerInput
} from "../../src/players/player-state.ts";

import {
    getCharacterDefinition
} from "../../src/players/character-registry.ts";

import {
    selectInitialPlayerFaction
} from "../../src/players/faction-test-fixture.ts";

// 1
test("initializes new players as humans by default", () => {
    const player = createFactionPlayerState(
        42,
        3
    );

    assert.equal(player.faction, "human");

    assert.equal(player.health, 100);

    assert.equal(player.stamina, 100);

    assert.equal(player.alive, true);
});

// 2
test("initializes an explicitly selected human configuration", () => {
    const player = createFactionPlayerState(
        42,
        3,
        "human"
    );

    const definition =
        getCharacterDefinition("human");

    assert.equal(
        player.health,
        definition.maxHealth
    );

    assert.equal(
        player.stamina,
        definition.maxStamina
    );

    assert.equal(player.faction, "human");

    assert.equal(player.body, 42);

    assert.equal(player.spawnSlot, 3);
});

// 3
test("initializes an active zombie using registered attributes", () => {
    const player = createFactionPlayerState(
        43,
        1,
        "zombie"
    );

    const definition =
        getCharacterDefinition("zombie");

    assert.equal(player.faction, "zombie");

    assert.equal(
        player.health,
        definition.maxHealth
    );

    assert.equal(
        player.stamina,
        definition.maxStamina
    );

    assert.equal(player.health, 150);

    assert.equal(player.stamina, 0);

    assert.equal(player.alive, true);

    assert.equal(player.body, 43);

    assert.equal(player.spawnSlot, 1);
});

// 4
test("preserves the existing serialized player state structure", () => {
    const legacy = createPlayerState(
        42,
        3,
        100,
        100
    );

    const current = createFactionPlayerState(
        42,
        3,
        "human"
    );

    assert.deepEqual(current, legacy);

    const zombie = createFactionPlayerState(
        43,
        1,
        "zombie"
    );

    assert.deepEqual(
        Object.keys(zombie).sort(),

        Object.keys(current).sort()
    );
});

// 5
test("rejects invalid factions during authoritative initialization", () => {
    for (
        const faction of [
            "unknown",
            "Human",
            "spectator",
            "zombie_king",
            null,
            123
        ]
    ) {
        assert.throws(
            () => createFactionPlayerState(
                42,
                0,
                faction
            ),

            /Invalid player faction/
        );
    }
});

// 6
test("keeps mutable human and zombie states independent", () => {
    const human =
        createFactionPlayerState(
            1,
            0,
            "human"
        );

    const zombie =
        createFactionPlayerState(
            2,
            1,
            "zombie"
        );

    human.health = 30;

    human.stamina = 20;

    human.move[0] = 1;

    zombie.health = 80;

    assert.equal(human.health, 30);

    assert.equal(human.stamina, 20);

    assert.equal(zombie.health, 80);

    assert.equal(zombie.stamina, 0);

    assert.deepEqual(zombie.move, [0, 0]);

    assert.equal(
        getCharacterDefinition("human")
            .maxHealth,
        100
    );

    assert.equal(
        getCharacterDefinition("zombie")
            .maxHealth,
        150
    );
});

// 7
test("preserves faction-specific states through serialization", () => {
    for (
        const faction of ["human", "zombie"]
    ) {
        const player =
            createFactionPlayerState(
                42,
                3,
                faction
            );

        const restored = JSON.parse(
            JSON.stringify(player)
        );

        assert.deepEqual(restored, player);

        assert.notStrictEqual(restored, player);

        assert.equal(restored.faction, faction);
    }
});

// 8
test("assigns every ordinary Fortress spawn to the human faction", () => {
    for (let slot = 0; slot < 32; slot++) {
        assert.equal(
            selectInitialPlayerFaction(
                slot,
                false
            ),
            "human"
        );

        assert.equal(
            selectInitialPlayerFaction(slot),
            "human"
        );
    }
});

// 9
test("alternates factions in the development fixture", () => {
    const factions = [];

    for (let slot = 0; slot < 32; slot++) {
        factions.push(
            selectInitialPlayerFaction(
                slot,
                true
            )
        );
    }

    assert.deepEqual(
        factions.slice(0, 4),

        [
            "human",
            "zombie",
            "human",
            "zombie"
        ]
    );

    assert.equal(
        factions.filter(
            faction => faction === "human"
        ).length,
        16
    );

    assert.equal(
        factions.filter(
            faction => faction === "zombie"
        ).length,
        16
    );
});

// 10
test("assigns development factions deterministically", () => {
    const slots = [7, 2, 0, 15, 1, 7];

    const first = slots.map(slot =>
        selectInitialPlayerFaction(
            slot,
            true
        )
    );

    const second = slots.map(slot =>
        selectInitialPlayerFaction(
            slot,
            true
        )
    );

    assert.deepEqual(first, second);

    assert.deepEqual(
        first,
        [
            "zombie",
            "human",
            "human",
            "zombie",
            "zombie",
            "zombie"
        ]
    );
});

// 11
test("rejects invalid spawn slots during faction assignment", () => {
    const invalidSlots = [
        -1,
        -100,
        0.5,
        NaN,
        Infinity,
        -Infinity,
        "1",
        null,
        undefined,
        Number.MAX_SAFE_INTEGER + 1
    ];

    for (const slot of invalidSlots) {
        assert.throws(
            () => selectInitialPlayerFaction(
                slot,
                true
            ),

            /Invalid player spawn slot/
        );
    }
});

// 12
test("accepts existing multiplayer inputs for both active factions", () => {
    for (
        const faction of ["human", "zombie"]
    ) {
        const player =
            createFactionPlayerState(
                42,
                0,
                faction
            );

        const definition =
            getCharacterDefinition(faction);

        applyPlayerInput(player, {
            move: [127, 0],

            aim: 16384,

            mousePress: [3, 2],

            buttons: {
                boost: false,
                fire: true,
                secondary: false
            }
        });

        assert.deepEqual(
            player.move,
            [1, 0]
        );

        assert.equal(player.aim, 16384);

        assert.equal(player.fireHeld, true);

        assert.equal(
            player.secondaryHeld,
            false
        );

        assert.equal(player.firePress, 3);

        assert.equal(player.secondaryPress, 2);

        assert.equal(player.faction, faction);

        assert.equal(
            player.health,
            definition.maxHealth
        );

        assert.equal(
            player.stamina,
            definition.maxStamina
        );

        assert.equal(player.alive, true);
    }
});
