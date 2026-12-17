import { test } from "node:test";

import assert from "node:assert/strict";

import {
    createGameState,
} from "../../src/game/game-state.ts";

import {
    createHiddenItemSlots,
} from "../../src/loot/hidden-item-slots.ts";


const FORTRESS_MAP_IDS = [
    "fortress-v1",

    "fortress-v2",
];


test("both Fortress maps initialize without movable debris", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const state =
            createGameState(mapId);

        assert.equal(
            state.mapId,
            mapId,
        );

        assert.deepEqual(
            state.environment,

            {},

            `${mapId} must not contain default movable debris`,
        );
    }
});


test("both Fortress maps initialize without hidden item slots", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const state =
            createGameState(mapId);

        assert.deepEqual(
            state.hiddenItemSlots,

            {},

            `${mapId} must not contain default hidden loot`,
        );
    }
});


test("Fortress environments generate no hidden loot from default objects", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const state =
            createGameState(mapId);

        const slots =
            createHiddenItemSlots(
                state.environment,
            );

        assert.deepEqual(
            slots,

            {},
        );
    }
});


test("Fortress maps maintain independent environmental state", () => {
    const first =
        createGameState(
            "fortress-v1",
        );

    const second =
        createGameState(
            "fortress-v2",
        );

    assert.notEqual(
        first.environment,

        second.environment,
    );

    assert.notEqual(
        first.hiddenItemSlots,

        second.hiddenItemSlots,
    );

    assert.deepEqual(
        first.environment,

        {},
    );

    assert.deepEqual(
        second.environment,

        {},
    );
});


test("separate Fortress V2 rooms maintain independent state", () => {
    const first =
        createGameState(
            "fortress-v2",
        );

    const second =
        createGameState(
            "fortress-v2",
        );

    assert.notEqual(
        first.environment,

        second.environment,
    );

    assert.notEqual(
        first.hiddenItemSlots,

        second.hiddenItemSlots,
    );
});


test("Fortress environmental policy survives serialization", () => {
    for (const mapId of FORTRESS_MAP_IDS) {
        const state =
            createGameState(mapId);

        const restored =
            JSON.parse(
                JSON.stringify(state),
            );

        assert.equal(
            restored.mapId,

            mapId,
        );

        assert.deepEqual(
            restored.environment,

            {},
        );

        assert.deepEqual(
            restored.hiddenItemSlots,

            {},
        );
    }
});