import test from "node:test";

import assert from "node:assert/strict";

import {
    SYNC_TEST_CRATE,

    createSyncTestEnvironment

} from "../../src/environment/environment-sync-fixture.ts";

test("synchronization crate preserves visual dimensions while using precise collision boundaries", () => {
    const environment =
        createSyncTestEnvironment(
            "fortress-v1",
            []
        );

    const crate =
        environment["fortress-v1:900001"];

    assert.ok(crate);

    // Preserve original visual dimensions.
    assert.equal(crate.width, 64);

    assert.equal(crate.height, 64);

    // Use measured solid sprite dimensions.
    assert.equal(crate.collisionWidth, 54);

    assert.equal(crate.collisionHeight, 54);

    assert.equal(
        crate.collisionWidth,
        SYNC_TEST_CRATE.collisionWidth
    );

    assert.equal(
        crate.collisionHeight,
        SYNC_TEST_CRATE.collisionHeight
    );
});