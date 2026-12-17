import assert from "node:assert/strict";

import {
    calculateDebrisDisplacement,

    calculateDebrisRotation,

    assertFiniteDebrisPose,
} from "./multiplayer-physics-assertions.mjs";


export const NETWORK_POSITION_TOLERANCE =
    1;

export const NETWORK_ANGLE_TOLERANCE =
    0.01;

export const NETWORK_MINIMUM_MOVEMENT =
    5;

export const NETWORK_MINIMUM_ROTATION =
    0.05;

export const NETWORK_MINIMUM_SAMPLES =
    10;

export const NETWORK_MINIMUM_TICK_ADVANCE =
    10;


export function assertStableDebrisSeries(
    samples,
) {
    assert.ok(
        Array.isArray(samples),

        "Invalid debris sample collection",
    );

    assert.ok(
        samples.length >=
            NETWORK_MINIMUM_SAMPLES,

        "Insufficient debris samples",
    );

    const first = samples[0];

    const last =
        samples[samples.length - 1];

    let previousTick =
        -Infinity;

    assert.ok(first.localId);
    assert.ok(first.mapId);
    assert.ok(first.objectId);

    for (const sample of samples) {
        assert.equal(
            sample.localId,

            first.localId,
        );

        assert.equal(
            sample.mapId,

            first.mapId,
        );

        assert.equal(
            sample.objectId,

            first.objectId,
        );

        assert.ok(
            Number.isFinite(
                sample.renderTick,
            ),
        );

        assert.ok(
            sample.renderTick >=
                previousTick,

            "Render tick moved backwards",
        );

        previousTick =
            sample.renderTick;

        assertFiniteDebrisPose(
            sample.pose,
        );

        const displacement =
            calculateDebrisDisplacement(
                first.pose,

                sample.pose,
            );

        const rotation =
            calculateDebrisRotation(
                first.pose,

                sample.pose,
            );

        assert.ok(
            displacement <=
                NETWORK_POSITION_TOLERANCE,

            `Debris has not settled: ` +
            `${displacement} pixels`,
        );

        assert.ok(
            rotation <=
                NETWORK_ANGLE_TOLERANCE,

            `Debris rotation has not settled: ` +
            `${rotation} radians`,
        );
    }

    assert.ok(
        last.renderTick -
            first.renderTick >=
                NETWORK_MINIMUM_TICK_ADVANCE,

        "The client did not advance enough ticks",
    );

    return last;
}


export function assertDebrisNetworkConvergence(
    firstSeries,

    secondSeries,
) {
    const first =
        assertStableDebrisSeries(
            firstSeries,
        );

    const second =
        assertStableDebrisSeries(
            secondSeries,
        );

    assert.notEqual(
        first.localId,

        second.localId,

        "Expected two independent clients",
    );

    assert.equal(
        first.mapId,

        second.mapId,

        "Clients observe different maps",
    );

    assert.equal(
        first.objectId,

        second.objectId,

        "Clients observe different debris objects",
    );

    for (const sample of [
        ...firstSeries,

        ...secondSeries,
    ]) {
        assert.ok(
            sample.playerIds.includes(
                first.localId,
            ) &&

            sample.playerIds.includes(
                second.localId,
            ),

            "Clients do not observe both players",
        );
    }

    const positionDifference =
        calculateDebrisDisplacement(
            first.pose,

            second.pose,
        );

    const angleDifference =
        calculateDebrisRotation(
            first.pose,

            second.pose,
        );

    assert.ok(
        positionDifference <=
            NETWORK_POSITION_TOLERANCE,

        `Multiplayer debris position mismatch: ` +
        `${positionDifference} pixels`,
    );

    assert.ok(
        angleDifference <=
            NETWORK_ANGLE_TOLERANCE,

        `Multiplayer debris angle mismatch: ` +
        `${angleDifference} radians`,
    );

    return {
        objectId:
            first.objectId,

        firstPose:
            first.pose,

        secondPose:
            second.pose,

        positionDifference,

        angleDifference,

        firstRenderTick:
            first.renderTick,

        secondRenderTick:
            second.renderTick,
    };
}


export function assertSynchronizedDebrisMovement(
    beforeFirst,

    beforeSecond,

    afterFirst,

    afterSecond,
) {
    const before =
        assertDebrisNetworkConvergence(
            beforeFirst,

            beforeSecond,
        );

    const after =
        assertDebrisNetworkConvergence(
            afterFirst,

            afterSecond,
        );

    assert.equal(
        before.objectId,

        after.objectId,
    );

    for (const [initial, final] of [
        [beforeFirst, afterFirst],

        [beforeSecond, afterSecond],
    ]) {
        assert.equal(
            initial[0].localId,

            final[0].localId,

            "Client identity changed during interaction",
        );

        assert.equal(
            initial[0].mapId,

            final[0].mapId,

            "Map changed during interaction",
        );

        assert.ok(
            final[0].renderTick >
                initial[initial.length - 1]
                    .renderTick,

            "Final observation must follow the baseline",
        );
    }

    const firstDisplacement =
        calculateDebrisDisplacement(
            before.firstPose,

            after.firstPose,
        );

    const secondDisplacement =
        calculateDebrisDisplacement(
            before.secondPose,

            after.secondPose,
        );

    const firstRotation =
        calculateDebrisRotation(
            before.firstPose.angle === undefined
                ? before.secondPose
                : before.firstPose,

            after.firstPose,
        );

    const secondRotation =
        calculateDebrisRotation(
            before.secondPose,

            after.secondPose,
        );

    assert.ok(
        firstDisplacement >=
            NETWORK_MINIMUM_MOVEMENT ||

        firstRotation >=
            NETWORK_MINIMUM_ROTATION,

        "Player A did not observe sufficient debris movement",
    );

    assert.ok(
        secondDisplacement >=
            NETWORK_MINIMUM_MOVEMENT ||

        secondRotation >=
            NETWORK_MINIMUM_ROTATION,

        "Player B did not observe sufficient debris movement",
    );

    return {
        before,

        after,

        firstDisplacement,

        secondDisplacement,

        firstRotation,

        secondRotation,
    };
}