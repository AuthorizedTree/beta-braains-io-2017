import assert from "node:assert/strict";


export const POSITION_TOLERANCE = 1e-6;

export const ANGLE_TOLERANCE = 1e-6;


export function assertFiniteDebrisPose(pose) {
    assert.ok(
        pose,

        "Environmental object pose is missing",
    );

    for (const property of [
        "x",
        "y",
        "angle",
    ]) {
        assert.ok(
            Number.isFinite(pose[property]),

            `Invalid debris ${property}: ${pose[property]}`,
        );
    }
}


export function calculateDebrisDisplacement(
    before,

    after,
) {
    assertFiniteDebrisPose(before);

    assertFiniteDebrisPose(after);

    return Math.hypot(
        after.x - before.x,

        after.y - before.y,
    );
}


export function calculateDebrisRotation(
    before,

    after,
) {
    assertFiniteDebrisPose(before);

    assertFiniteDebrisPose(after);

    const difference =
        after.angle -
        before.angle;

    return Math.abs(
        Math.atan2(
            Math.sin(difference),

            Math.cos(difference),
        ),
    );
}


export function assertDebrisMoved(
    before,

    after,

    minimumDisplacement = POSITION_TOLERANCE,
) {
    const displacement =
        calculateDebrisDisplacement(
            before,

            after,
        );

    assert.ok(
        displacement > minimumDisplacement,

        `Expected debris movement, received ${displacement}`,
    );

    return displacement;
}


export function assertDebrisMovedOrRotated(
    before,

    after,
) {
    const displacement =
        calculateDebrisDisplacement(
            before,

            after,
        );

    const rotation =
        calculateDebrisRotation(
            before,

            after,
        );

    assert.ok(
        displacement > POSITION_TOLERANCE ||
        rotation > ANGLE_TOLERANCE,

        "Expected debris translation or rotation",
    );

    return {
        displacement,

        rotation,
    };
}


export function assertMatchingDebrisPoses(
    playerA,

    playerB,
) {
    assertFiniteDebrisPose(playerA);

    assertFiniteDebrisPose(playerB);

    const displacement =
        calculateDebrisDisplacement(
            playerA,

            playerB,
        );

    const rotation =
        calculateDebrisRotation(
            playerA,

            playerB,
        );

    assert.ok(
        displacement <= POSITION_TOLERANCE,

        `Client debris position mismatch: ${displacement}`,
    );

    assert.ok(
        rotation <= ANGLE_TOLERANCE,

        `Client debris rotation mismatch: ${rotation}`,
    );
}


export function assertMatchingDebrisSnapshots(
    playerA,

    playerB,
) {
    assert.ok(
        Number.isInteger(playerA.tick) &&
        Number.isInteger(playerB.tick),

        "Missing or invalid simulation tick",
    );

    assert.equal(
        playerA.tick,

        playerB.tick,

        "Cannot compare different simulation ticks",
    );

    assert.equal(
        playerA.mapId,

        playerB.mapId,

        "Clients are observing different maps",
    );

    assert.equal(
        playerA.objectId,

        playerB.objectId,

        "Clients are observing different objects",
    );

    assertMatchingDebrisPoses(
        playerA.pose,

        playerB.pose,
    );
}

/**
 * Verify that debris moves in the expected
 * direction during a multiplayer interaction.
 */
export function assertDebrisMovedInDirection(
    before,

    after,

    directionX,

    directionY,

    minimumDistance = POSITION_TOLERANCE,
) {
    assertFiniteDebrisPose(before);

    assertFiniteDebrisPose(after);

    assert.ok(
        Number.isFinite(directionX) &&
        Number.isFinite(directionY),

        "Invalid expected movement direction",
    );

    assert.ok(
        Number.isFinite(minimumDistance) &&
        minimumDistance >= 0,

        "Invalid minimum movement distance",
    );

    const directionLength =
        Math.hypot(
            directionX,

            directionY,
        );

    assert.ok(
        directionLength > 0,

        "Expected movement direction cannot be zero",
    );

    const normalizedX =
        directionX / directionLength;

    const normalizedY =
        directionY / directionLength;

    const deltaX =
        after.x - before.x;

    const deltaY =
        after.y - before.y;

    const projectedDistance =
        deltaX * normalizedX +
        deltaY * normalizedY;

    assert.ok(
        projectedDistance > minimumDistance,

        `Expected debris movement in direction ` +
        `(${directionX}, ${directionY}), ` +
        `received projected distance ` +
        `${projectedDistance}`,
    );

    return projectedDistance;
}