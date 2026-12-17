import { test } from "node:test";

import assert from "node:assert/strict";

import {
    readFileSync,
} from "node:fs";

import {
    assertStableDebrisSeries,

    assertDebrisNetworkConvergence,

    assertSynchronizedDebrisMovement,
} from "./helpers/debris-network-verification.mjs";


function readSnapshot(
    filename,
) {
    return JSON.parse(
        readFileSync(
            new URL(
                `./snapshots/${filename}`,

                import.meta.url,
            ),

            "utf8",
        ),
    );
}


const beforeA =
    readSnapshot(
        "debris-before-a.json",
    );

const beforeB =
    readSnapshot(
        "debris-before-b.json",
    );

const afterA =
    readSnapshot(
        "debris-after-a.json",
    );

const afterB =
    readSnapshot(
        "debris-after-b.json",
    );


test("network clients observe stable initial debris", () => {
    assertStableDebrisSeries(
        beforeA,
    );

    assertStableDebrisSeries(
        beforeB,
    );
});


test("network clients agree on the initial debris pose", () => {
    assertDebrisNetworkConvergence(
        beforeA,

        beforeB,
    );
});


test("network clients observe stable debris after release", () => {
    assertStableDebrisSeries(
        afterA,
    );

    assertStableDebrisSeries(
        afterB,
    );
});


test("network clients converge to the same final debris pose", () => {
    assertDebrisNetworkConvergence(
        afterA,

        afterB,
    );
});


test("network clients observe synchronized debris movement", () => {
    const result =
        assertSynchronizedDebrisMovement(
            beforeA,

            beforeB,

            afterA,

            afterB,
        );

    assert.ok(result);
});


test("report multiplayer debris network diagnostics", () => {
    const result =
        assertSynchronizedDebrisMovement(
            beforeA,

            beforeB,

            afterA,

            afterB,
        );

    console.table([
        {
            client: "Player A",

            initialX:
                result.before.firstPose.x,

            initialY:
                result.before.firstPose.y,

            finalX:
                result.after.firstPose.x,

            finalY:
                result.after.firstPose.y,

            displacement:
                result.firstDisplacement,

            rotation:
                result.firstRotation,
        },

        {
            client: "Player B",

            initialX:
                result.before.secondPose.x,

            initialY:
                result.before.secondPose.y,

            finalX:
                result.after.secondPose.x,

            finalY:
                result.after.secondPose.y,

            displacement:
                result.secondDisplacement,

            rotation:
                result.secondRotation,
        },
    ]);

    console.log(
        "Final position difference:",

        result.after.positionDifference,
    );

    console.log(
        "Final angle difference:",

        result.after.angleDifference,
    );
});