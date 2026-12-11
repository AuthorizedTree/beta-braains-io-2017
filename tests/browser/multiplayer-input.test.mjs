
import assert from "node:assert/strict";

import {
    mkdir
} from "node:fs/promises";

import {
    setTimeout as delay
} from "node:timers/promises";

import {
    chromium
} from "playwright-core";

const GAME_URL =
    "http://127.0.0.1:8787/?inputDebug=1";

const OUTPUT_DIRECTORY =
    ".moddio/input-test";

const TIMEOUT = 10000;

const VIEWPORT = {
    width: 1280,
    height: 720
};

/**
 * Wait for an asynchronous condition.
 */
async function waitFor(
    condition,
    description,
    timeout = TIMEOUT
) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
        const result = await condition();

        if (result) {
            return result;
        }

        await delay(50);
    }

    throw new Error(
        `Timed out: ${description}`
    );
}

/**
 * Read the latest client inspection snapshot.
 */
async function readSnapshot(page) {
    return page.evaluate(() => {
        const canvas =
            document.getElementById("c");

        const value =
            canvas?.dataset.inputDebug;

        return value
            ? JSON.parse(value)
            : null;
    });
}

/**
 * Compare angles across the 360-degree boundary.
 */
function angleDistance(a, b) {
    return Math.abs(
        ((a - b + 540) % 360) - 180
    );
}

function nearAngle(
    actual,
    expected,
    tolerance = 2
) {
    return (
        Number.isFinite(actual) &&
        angleDistance(actual, expected) <= tolerance
    );
}

/**
 * Move the cursor relative to the local avatar.
 */
async function aimAt(page, degrees) {
    const snapshot = await waitFor(
        () => readSnapshot(page),
        "local input snapshot"
    );

    const radians =
        degrees * Math.PI / 180;

    const distance = 100;

    await page.mouse.move(
        snapshot.localScreen.x +
            Math.cos(radians) * distance,

        snapshot.localScreen.y +
            Math.sin(radians) * distance
    );
}

function pass(description) {
    console.log(`PASS: ${description}`);
}

await mkdir(
    OUTPUT_DIRECTORY,
    { recursive: true }
);

const browser = await chromium.launch({
    headless: true,

    args: [
        "--disable-background-timer-throttling",
        "--disable-renderer-backgrounding"
    ]
});

let pageA;
let pageB;

const pageErrors = [];

try {
    // Separate contexts provide independent
    // browser sessions.
    const contextA = await browser.newContext({
        viewport: VIEWPORT
    });

    const contextB = await browser.newContext({
        viewport: VIEWPORT
    });

    pageA = await contextA.newPage();
    pageB = await contextB.newPage();

    pageA.on("pageerror", error => {
        pageErrors.push(
            `Player A: ${error.message}`
        );
    });

    pageB.on("pageerror", error => {
        pageErrors.push(
            `Player B: ${error.message}`
        );
    });

    console.log(
        "Connecting two multiplayer clients..."
    );

    await pageA.goto(GAME_URL);
    await pageB.goto(GAME_URL);

    const initialA = await waitFor(
        () => readSnapshot(pageA),
        "Player A to spawn"
    );

    const initialB = await waitFor(
        () => readSnapshot(pageB),
        "Player B to spawn"
    );

    const idA = initialA.localId;
    const idB = initialB.localId;

    // -------------------------------------------------
    // Test 1: Independent multiplayer connections.
    // -------------------------------------------------

    assert.notEqual(idA, idB);

    await waitFor(async () => {
        const a = await readSnapshot(pageA);
        const b = await readSnapshot(pageB);

        return (
            a?.players[idB] &&
            b?.players[idA]
        );
    }, "both players to observe each other");

    pass(
        "Two independent players joined the same room"
    );

    await pageA.bringToFront();

    /**
     * Observe Player A from Player B's client.
     */
    async function observeA(
        predicate,
        description
    ) {
        return waitFor(async () => {
            const snapshot =
                await readSnapshot(pageB);

            const remote =
                snapshot?.players[idA];

            return remote && predicate(remote)
                ? remote
                : null;
        }, description);
    }

    // -------------------------------------------------
    // Test 2: Stationary mouse aiming.
    // -------------------------------------------------

    await aimAt(pageA, 0);

    const stationaryStart = await observeA(
        player =>
            nearAngle(player.aimDegrees, 0) &&
            player.position !== null &&
            player.move[0] === 0 &&
            player.move[1] === 0,

        "initial stationary aiming"
    );

    await aimAt(pageA, 90);

    const stationaryEnd = await observeA(
        player =>
            nearAngle(player.aimDegrees, 90) &&
            player.position !== null &&
            player.move[0] === 0 &&
            player.move[1] === 0,

        "stationary downward aiming"
    );

    const stationaryDistance = Math.hypot(
        stationaryEnd.position.x -
            stationaryStart.position.x,

        stationaryEnd.position.y -
            stationaryStart.position.y
    );

    assert.ok(
        stationaryDistance < 2,
        "Stationary aiming changed player position"
    );

    pass(
        "Stationary aiming synchronizes without movement"
    );

    // -------------------------------------------------
    // Test 3: Independent keyboard movement.
    // -------------------------------------------------

    const beforeMove = stationaryEnd.position;

    await pageA.keyboard.down("KeyW");

    try {
        await observeA(
            player =>
                player.move[0] === 0 &&
                player.move[1] === -1 &&
                nearAngle(player.aimDegrees, 90, 5) &&
                player.position !== null &&
                player.position.y < beforeMove.y - 12,

            "upward movement while aiming downward"
        );
    } finally {
        await pageA.keyboard.up("KeyW");
    }

    await observeA(
        player =>
            player.move[0] === 0 &&
            player.move[1] === 0,

        "movement release"
    );

    pass(
        "Keyboard movement remains independent of aim"
    );

    // -------------------------------------------------
    // Test 4: Remote visual rotation convergence.
    // -------------------------------------------------

    await aimAt(pageA, 180);

    await observeA(
        player =>
            nearAngle(player.aimDegrees, 180) &&
            nearAngle(player.visualAimDegrees, 180),

        "remote visual rotation to converge"
    );

    pass(
        "Remote visual aim converges to synchronized aim"
    );

    // -------------------------------------------------
    // Test 5: Rotation boundary synchronization.
    // -------------------------------------------------

    for (const angle of [350, 10, 350]) {
        await aimAt(pageA, angle);

        await observeA(
            player =>
                nearAngle(player.aimDegrees, angle) &&
                nearAngle(
                    player.visualAimDegrees,
                    angle
                ),

            `remote rotation to ${angle} degrees`
        );
    }

    pass(
        "Rotation converges across the 360-degree boundary"
    );

    // -------------------------------------------------
    // Test 6: Primary button synchronization.
    // -------------------------------------------------

    const beforeFire = await observeA(
        player => !player.fireHeld,
        "initial primary button state"
    );

    const expectedFire =
        (beforeFire.firePress + 1) % 256;

    await pageA.mouse.down({
        button: "left"
    });

    await observeA(
        player =>
            player.fireHeld &&
            player.firePress === expectedFire,

        "primary button press"
    );

    await delay(300);

    await observeA(
        player =>
            player.fireHeld &&
            player.firePress === expectedFire,

        "primary button remains held"
    );

    await pageA.mouse.up({
        button: "left"
    });

    await observeA(
        player =>
            !player.fireHeld &&
            player.firePress === expectedFire,

        "primary button release"
    );

    pass(
        "Primary held state and press counter synchronize"
    );

    // -------------------------------------------------
    // Test 7: Independent secondary button.
    // -------------------------------------------------

    await pageA.mouse.down({
        button: "left"
    });

    await pageA.mouse.down({
        button: "right"
    });

    await observeA(
        player =>
            player.fireHeld &&
            player.secondaryHeld,

        "both mouse buttons held"
    );

    await pageA.mouse.up({
        button: "left"
    });

    await observeA(
        player =>
            !player.fireHeld &&
            player.secondaryHeld,

        "independent primary button release"
    );

    await pageA.mouse.up({
        button: "right"
    });

    await observeA(
        player =>
            !player.fireHeld &&
            !player.secondaryHeld,

        "both mouse buttons released"
    );

    pass(
        "Mouse buttons synchronize independently"
    );

    // -------------------------------------------------
    // Test 8: Quick click preservation.
    // -------------------------------------------------

    const beforeClick = await observeA(
        player => !player.fireHeld,
        "initial quick-click state"
    );

    const expectedClick =
        (beforeClick.firePress + 1) % 256;

    await pageA.mouse.down({
        button: "left"
    });

    await pageA.mouse.up({
        button: "left"
    });

    await observeA(
        player =>
            !player.fireHeld &&
            player.firePress === expectedClick,

        "quick click counter synchronization"
    );

    pass(
        "Completed mouse click remains observable"
    );

    // -------------------------------------------------
    // Test 9: Focus-loss reset.
    // -------------------------------------------------

    // Confirm the player starts with neutral input.
    const beforeFocusTest = await observeA(
        player =>
            player.move[0] === 0 &&
            player.move[1] === 0 &&
            !player.fireHeld &&
            !player.secondaryHeld,

        "neutral input before focus-loss test"
    );

    const expectedBlurPress =
        (beforeFocusTest.firePress + 1) % 256;

    await pageA.bringToFront();

    await pageA.keyboard.down("KeyD");

    await pageA.mouse.down({
        button: "left"
    });

    // Confirm that the observer has received
    // the latest movement and mouse press.
    const beforeBlur = await observeA(
        player =>
            player.move[0] === 1 &&
            player.move[1] === 0 &&
            player.fireHeld &&
            player.firePress === expectedBlurPress,

        "movement and primary button before blur"
    );

    console.log(
        "State before blur:",
        JSON.stringify(beforeBlur, null, 2)
    );

    // Exercise the actual browser blur handlers
    // without relying on OS-level window switching.
    await pageA.evaluate(() => {
        window.dispatchEvent(
            new Event("blur")
        );
    });

    await observeA(
        player =>
            player.move[0] === 0 &&
            player.move[1] === 0 &&
            !player.fireHeld &&
            !player.secondaryHeld &&
            player.firePress === beforeBlur.firePress,

        "input reset after blur"
    );

    await pageA.keyboard.up("KeyD");

    await pageA.mouse.up({
        button: "left"
    });

    pass(
        "Blur clears held inputs and preserves press counters"
    );

    // Capture the completed multiplayer session.
    await pageA.screenshot({
        path: `${OUTPUT_DIRECTORY}/player-a.png`
    });

    await pageB.screenshot({
        path: `${OUTPUT_DIRECTORY}/player-b.png`
    });

    // -------------------------------------------------
    // Test 10: Player disconnection.
    // -------------------------------------------------

    await contextA.close();

    await waitFor(async () => {
        const snapshot =
            await readSnapshot(pageB);

        return (
            snapshot?.players[idB] &&
            !snapshot.players[idA]
        );
    }, "Player A to disconnect", 45000);

    pass(
        "Disconnected player is removed from remote state"
    );

    // Ensure no uncaught page errors occurred.
    assert.deepEqual(pageErrors, []);

    console.log("");
    console.log("Multiplayer input tests: 10/10 passed");
    console.log("Uncaught browser errors: 0");
    console.log("PASS");

} catch (error) {
    console.error("");
    console.error("FAIL:", error.message);

    if (pageB && !pageB.isClosed()) {
        console.error(
            "Last observer snapshot:",
            await readSnapshot(pageB).catch(
                () => null
            )
        );

        await pageB.screenshot({
            path: `${OUTPUT_DIRECTORY}/failure.png`
        }).catch(() => {});
    }

    if (pageA && !pageA.isClosed()) {
        console.error(
            "Last Player A snapshot:",
            JSON.stringify(
                await readSnapshot(pageA).catch(
                    () => null
                ),
                null,
                2
            )
        );
    }

    console.error(
        "Browser errors:",
        pageErrors
    );

    process.exitCode = 1;

} finally {
    await browser.close();
}
