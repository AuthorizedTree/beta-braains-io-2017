import {
    GAME_CONFIG,
} from "../../src/config/game-config.ts";

import {
    SYNC_TEST_CRATE,

    SYNC_TEST_CRATE_V2,
} from "../../src/environment/environment-sync-fixture.ts";

import assert from "node:assert/strict";

import { existsSync } from "node:fs";

import { chromium } from "playwright-core";

const GAME_URL =
    "http://127.0.0.1:8787/" +
    "?environmentDebug=1" +
    "&physicsDebug=1" +
    "&inputDebug=1";

const ACTIVE_MAP_ID =
    GAME_CONFIG.world.initialMapId;


const ACTIVE_SYNC_CRATE =
    ACTIVE_MAP_ID === "fortress-v2"
        ? SYNC_TEST_CRATE_V2
        : SYNC_TEST_CRATE;


const SYNC_CRATE_ID =
    `${ACTIVE_MAP_ID}:${ACTIVE_SYNC_CRATE.historicalId}`;

const OBJECT_ID = SYNC_CRATE_ID;

const DEFINITION_ID = "dev-fortress-crate-129";

const POSITION_TOLERANCE = 1;

const ROTATION_TOLERANCE = 1;

const MINIMUM_DISPLACEMENT = 25;

const MINIMUM_ROTATION = 3;

const TIMEOUT = 30000;

const browserErrors = [];

const contexts = [];

const lastSnapshots = {};

let passed = 0;

let browser;

function findBrowserExecutable() {
    const candidates = [
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,

        chromium.executablePath(),

        "C:/Program Files/Google/Chrome/Application/chrome.exe",

        "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",

        "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",

        "C:/Program Files/Microsoft/Edge/Application/msedge.exe",

        process.env.LOCALAPPDATA
            ? process.env.LOCALAPPDATA +
                "/Google/Chrome/Application/chrome.exe"
            : undefined
    ];

    const executable = candidates.find(
        path => path && existsSync(path)
    );

    if (!executable) {
        throw new Error(
            "Unable to locate Chrome, Edge, or Chromium. " +
            "Set PLAYWRIGHT_CHROMIUM_EXECUTABLE."
        );
    }

    return executable;
}

function delay(ms) {
    return new Promise(
        resolve => setTimeout(resolve, ms)
    );
}

function pass(description) {
    passed++;

    console.log(
        `PASS ${passed}: ${description}`
    );
}

async function waitUntil(
    description,

    predicate,

    timeout = TIMEOUT
) {
    const deadline = Date.now() + timeout;

    while (Date.now() < deadline) {
        const result = await predicate();

        if (result) {
            return result;
        }

        await delay(100);
    }

    throw new Error(
        `Timed out: ${description}`
    );
}

async function createClient(name) {
    // Each player receives an independent
    // browser context and storage session.
    const context = await browser.newContext({
        viewport: {
            width: 1280,
            height: 900
        }
    });

    contexts.push(context);

    const page = await context.newPage();

    page.on("pageerror", error => {
        browserErrors.push({
            client: name,

            message: error.message
        });
    });

    console.log(
        `Connecting ${name}...`
    );

    await page.goto(GAME_URL, {
        waitUntil: "load",

        timeout: TIMEOUT
    });

    const client = {
        name,
        context,
        page
    };

    await waitUntil(
        `${name} receives environmental diagnostics`,

        async () => {
            const snapshot = await readClient(client);

            return (
                snapshot?.object &&
                snapshot?.diagnostic &&
                snapshot?.position &&

                snapshot?.environment?.mapId ===
                    ACTIVE_MAP_ID &&

                snapshot?.physics?.mapId ===
                    ACTIVE_MAP_ID &&

                snapshot.object.id ===
                    OBJECT_ID &&

                snapshot.diagnostic.id ===
                    OBJECT_ID
            );
        }
    );

    return client;
}

async function readClient(client) {
    const data = await client.page.evaluate(() => {
        const canvas =
            document.getElementById("c");

        if (!canvas) {
            return null;
        }

        function readDataset(name) {
            const value = canvas.dataset[name];

            return value
                ? JSON.parse(value)
                : null;
        }

        return {
            environment:
                readDataset("environmentDebug"),

            input:
                readDataset("inputDebug"),

            physics:
                readDataset("physicsDebug")
        };
    });

    if (!data?.environment || !data?.input) {
        return null;
    }

    const localId = data.input.localId;

    const object =
        data.environment.objects.find(
            object => object.id === OBJECT_ID
        );

    const diagnostic =
        data.physics?.objects.find(
            object => object.id === OBJECT_ID
        ) ?? null;

    const position =
        data.input.players[localId]?.position ??
        null;

    const snapshot = {
        ...data,

        localId,

        object,

        diagnostic,

        position
    };

    lastSnapshots[client.name] = snapshot;

    return snapshot;
}

function positionDifference(a, b) {
    return Math.hypot(
        a.x - b.x,

        a.y - b.y
    );
}

function rotationDifference(a, b) {
    const difference =
        (a - b) * Math.PI / 180;

    return Math.abs(
        Math.atan2(
            Math.sin(difference),

            Math.cos(difference)
        ) * 180 / Math.PI
    );
}

function assertObjectIdentity(object, reference) {
    assert.ok(object);

    assert.equal(
        object.id,

        OBJECT_ID
    );

    assert.equal(
        object.definitionId,

        DEFINITION_ID
    );

    assert.equal(object.gid, 129);

    assert.ok(
        Number.isSafeInteger(object.bodyId)
    );

    assert.ok(object.bodyId >= 0);

    if (reference) {
        assert.equal(
            object.bodyId,

            reference.bodyId,

            "Environmental body ID changed"
        );
    }

    for (
        const property of [
            "x",
            "y",
            "rotationDegrees"
        ]
    ) {
        assert.ok(
            Number.isFinite(object[property]),

            `Invalid object ${property}`
        );
    }
}

function objectsAgree(a, b) {
    return (
        a.id === b.id &&

        a.bodyId === b.bodyId &&

        positionDifference(a, b) <=
            POSITION_TOLERANCE &&

        rotationDifference(
            a.rotationDegrees,

            b.rotationDegrees
        ) <= ROTATION_TOLERANCE
    );
}

async function waitForSettledAgreement(
    clients,

    reference
) {
    let previous = null;

    let consecutive = 0;

    return waitUntil(
        "All clients converge on a settled environmental transform",

        async () => {
            const snapshots =
                await Promise.all(
                    clients.map(readClient)
                );

            if (
                snapshots.some(
                    snapshot => !snapshot?.object
                )
            ) {
                previous = null;
                consecutive = 0;

                return false;
            }

            for (const snapshot of snapshots) {
                assertObjectIdentity(
                    snapshot.object,

                    reference
                );
            }

            const first = snapshots[0].object;

            const agreement = snapshots.every(
                snapshot =>
                    objectsAgree(
                        first,

                        snapshot.object
                    )
            );

            const slowEnough = snapshots.every(
                snapshot => {
                    const speed =
                        snapshot.diagnostic?.speed;

                    // SDK adapters may not expose
                    // live velocity diagnostics.
                    return speed == null || speed <= 1;
                }
            );

            const freshFrames =
                previous !== null &&
                snapshots.every(
                    (snapshot, index) =>
                        snapshot.environment.renderTick >
                        previous[index]
                            .environment.renderTick
                );

            const stableTransforms =
                previous !== null &&
                snapshots.every(
                    (snapshot, index) =>
                        positionDifference(
                            snapshot.object,

                            previous[index].object
                        ) <= 0.2 &&

                        rotationDifference(
                            snapshot.object.rotationDegrees,

                            previous[index]
                                .object.rotationDegrees
                        ) <= 0.2
                );

            if (
                agreement &&
                slowEnough &&
                freshFrames &&
                stableTransforms
            ) {
                consecutive++;
            } else {
                consecutive = 0;
            }

            previous = snapshots;

            return consecutive >= 5
                ? snapshots
                : false;
        }
    );
}

async function holdKey(
    client,

    key,

    duration
) {
    await client.page.keyboard.down(key);

    try {
        await delay(duration);
    } finally {
        await client.page.keyboard.up(key);
    }
}

async function alignPlayerX(
    client,

    targetX
) {
    await client.page.bringToFront();

    await waitUntil(
        `${client.name} aligns with crate`,

        async () => {
            const snapshot =
                await readClient(client);

            if (!snapshot?.position) {
                return false;
            }

            const difference =
                targetX - snapshot.position.x;

            if (Math.abs(difference) <= 8) {
                return true;
            }

            const key =
                difference > 0
                    ? "d"
                    : "a";

            const duration = Math.min(
                200,

                Math.max(
                    60,

                    Math.abs(difference) /
                        180 * 1000
                )
            );

            await holdKey(
                client,

                key,

                duration
            );

            await delay(150);

            return false;
        },

        15000
    );
}

async function alignPlayerY(
    client,

    targetY
) {
    await client.page.bringToFront();

    await waitUntil(
        `${client.name} aligns vertically with crate`,

        async () => {
            const snapshot =
                await readClient(client);

            if (!snapshot?.position) {
                return false;
            }

            const difference =
                targetY - snapshot.position.y;

            if (Math.abs(difference) <= 8) {
                return true;
            }

            const key =
                difference > 0
                    ? "s"
                    : "w";

            const duration = Math.min(
                200,

                Math.max(
                    60,

                    Math.abs(difference) /
                        180 * 1000
                )
            );

            await holdKey(
                client,

                key,

                duration
            );

            await delay(150);

            return false;
        },

        15000
    );
}

async function pushCrate(
    client,

    reference
) {
    const isFortressV2 =
        ACTIVE_MAP_ID === "fortress-v2";

    // Approach slightly left of the crate
    // center to encourage physical rotation.

    const targetX =
        reference.x - 24;

    // Fortress V2 players spawn north of
    // the crate. Move away from the spawn
    // region before aligning horizontally.

    if (isFortressV2) {
        const targetY =
            reference.y - 128;

        await alignPlayerY(
            client,

            targetY
        );
    }

    await alignPlayerX(
        client,

        targetX
    );

    const aligned =
        await readClient(client);

    assert.ok(
        aligned?.position,

        "Missing aligned player position"
    );

    // Fortress V2 pushes south.
    // Fortress V1 pushes north.

    const pushKey =
        isFortressV2
            ? "s"
            : "w";

    if (isFortressV2) {
        assert.ok(
            aligned.position.y <
                reference.y - 60,

            "Fortress V2 player must begin north of the crate"
        );
    } else {
        assert.ok(
            aligned.position.y >
                reference.y + 60,

            "Fortress V1 player must begin south of the crate"
        );
    }

    console.log(
        "Player aligned for off-center pushing:",

        {
            mapId: ACTIVE_MAP_ID,

            position: aligned.position,

            targetX,

            pushKey,
        }
    );

    await client.page.keyboard.down(
        pushKey
    );

    try {
        await waitUntil(
            "Player physically displaces and rotates the crate",

            async () => {
                const snapshot =
                    await readClient(client);

                if (!snapshot?.object) {
                    return false;
                }

                const displacement =
                    positionDifference(
                        snapshot.object,

                        reference
                    );

                const rotation =
                    rotationDifference(
                        snapshot.object.rotationDegrees,

                        reference.rotationDegrees
                    );

                return (
                    displacement >=
                        MINIMUM_DISPLACEMENT &&

                    rotation >=
                        MINIMUM_ROTATION
                );
            },

            12000
        );
    } finally {
        await client.page.keyboard.up(
            pushKey
        );
    }
}

async function run() {
    const executablePath =
        findBrowserExecutable();

    console.log(
        `Using browser: ${executablePath}`
    );

    browser = await chromium.launch({
        executablePath,

        headless: true,

        args: [
            "--disable-background-timer-throttling",

            "--disable-renderer-backgrounding",

            "--disable-backgrounding-occluded-windows"
        ]
    });

    // -------------------------------------------------
    // TEST 1: Two independent multiplayer clients
    // -------------------------------------------------

    const clientA =
        await createClient("Player A");

    const clientB =
        await createClient("Player B");

    const firstA =
        await readClient(clientA);

    const firstB =
        await readClient(clientB);

    assert.notEqual(
        firstA.localId,

        firstB.localId,

        "Players must have independent identities"
    );

    const playerAId = firstA.localId;

    const playerBId = firstB.localId;

    await waitUntil(
        "Both players join the same multiplayer room",

        async () => {
            const a = await readClient(clientA);

            const b = await readClient(clientB);

            return (
                a?.input.players[playerBId]?.position &&

                b?.input.players[playerAId]?.position
            );
        }
    );

    pass(
        "Two independent players joined the same room"
    );

    // -------------------------------------------------
    // TEST 2: Initial object synchronization
    // -------------------------------------------------

    const initialA =
        await readClient(clientA);

    const initialB =
        await readClient(clientB);

    const reference = {
        ...initialA.object
    };

    assertObjectIdentity(reference);

    assert.equal(
        initialA.environment.objectCount,

        1
    );

    assert.equal(
        initialB.environment.objectCount,

        1
    );

    assert.ok(
        positionDifference(
            reference,

            {
                x: ACTIVE_SYNC_CRATE.x,

                y: ACTIVE_SYNC_CRATE.y,
            }
        ) <= POSITION_TOLERANCE,

        "Crate is not at its initial position. " +
        "Restart the development server."
    );

    assert.ok(
        rotationDifference(
            reference.rotationDegrees,

            0
        ) <= ROTATION_TOLERANCE
    );

    await waitForSettledAgreement(
        [clientA, clientB],

        reference
    );

    pass(
        "Initial environmental transforms agree"
    );

    // -------------------------------------------------
    // TEST 3: Stable environmental identity
    // -------------------------------------------------

    const identityA =
        await readClient(clientA);

    const identityB =
        await readClient(clientB);

    assertObjectIdentity(
        identityA.object,

        reference
    );

    assertObjectIdentity(
        identityB.object,

        reference
    );

    pass(
        "Object definition and physics body ID agree"
    );

    // -------------------------------------------------
    // TEST 4: Actual player pushing
    // -------------------------------------------------

    await pushCrate(
        clientA,

        reference
    );

    const pushedA =
        await readClient(clientA);

    assertObjectIdentity(
        pushedA.object,

        reference
    );

    assert.ok(
        positionDifference(
            pushedA.object,

            reference
        ) >= MINIMUM_DISPLACEMENT
    );

    pass(
        "Player A physically moved the crate"
    );

    // -------------------------------------------------
    // TEST 5: Remote movement observation
    // -------------------------------------------------

    await waitUntil(
        "Player B observes the displaced crate",

        async () => {
            const b =
                await readClient(clientB);

            return (
                b?.object &&

                positionDifference(
                    b.object,

                    reference
                ) >= MINIMUM_DISPLACEMENT
            );
        }
    );

    pass(
        "Player B observed synchronized object movement"
    );

    // -------------------------------------------------
    // TEST 6: Remote rotation observation
    // -------------------------------------------------

    await waitUntil(
        "Both players observe object rotation",

        async () => {
            const a =
                await readClient(clientA);

            const b =
                await readClient(clientB);

            return (
                a?.object &&

                b?.object &&

                rotationDifference(
                    a.object.rotationDegrees,

                    reference.rotationDegrees
                ) >= MINIMUM_ROTATION &&

                rotationDifference(
                    b.object.rotationDegrees,

                    reference.rotationDegrees
                ) >= MINIMUM_ROTATION
            );
        }
    );

    pass(
        "Object rotation synchronized across clients"
    );

    // -------------------------------------------------
    // TEST 7: Settled transform convergence
    // -------------------------------------------------

    const settled =
        await waitForSettledAgreement(
            [clientA, clientB],

            reference
        );

    const settledReference = {
        ...settled[0].object
    };

    const positionError =
        positionDifference(
            settled[0].object,

            settled[1].object
        );

    const angleError =
        rotationDifference(
            settled[0].object.rotationDegrees,

            settled[1].object.rotationDegrees
        );

    console.table({
        PositionErrorPx:
            positionError.toFixed(4),

        RotationErrorDegrees:
            angleError.toFixed(4),

        DisplacementPx:
            positionDifference(
                settledReference,

                reference
            ).toFixed(4)
    });

    assert.ok(
        positionDifference(
            settledReference,

            reference
        ) >= MINIMUM_DISPLACEMENT
    );

    pass(
        "Clients converge after physical movement stops"
    );

    // -------------------------------------------------
    // TEST 8: Late-joining client
    // -------------------------------------------------

    const clientC =
        await createClient("Player C");

    const joinedC =
        await readClient(clientC);

    const playerCId =
        joinedC.localId;

    assert.notEqual(
        playerCId,

        playerAId
    );

    assert.notEqual(
        playerCId,

        playerBId
    );

    await waitUntil(
        "Late joiner enters the existing room",

        async () => {
            const a = await readClient(clientA);

            const c = await readClient(clientC);

            return (
                a?.input.players[playerCId]?.position &&

                c?.input.players[playerAId]?.position
            );
        }
    );

    const lateJoin =
        await waitForSettledAgreement(
            [clientA, clientB, clientC],

            reference
        );

    assert.ok(
        objectsAgree(
            lateJoin[2].object,

            settledReference
        ),

        "Late joiner received an incorrect crate transform"
    );

    pass(
        "Late-joining player received the moved crate"
    );

    // -------------------------------------------------
    // TEST 9: Pushing player disconnection
    // -------------------------------------------------

    await clientA.context.close();

    await waitUntil(
        "Disconnected player is removed from the room",

        async () => {
            const b = await readClient(clientB);

            const c = await readClient(clientC);

            return (
                b && c &&

                !Object.hasOwn(
                    b.input.players,

                    playerAId
                ) &&

                !Object.hasOwn(
                    c.input.players,

                    playerAId
                )
            );
        },

        60000
    );

    const afterDisconnect =
        await waitForSettledAgreement(
            [clientB, clientC],

            reference
        );

    assert.ok(
        objectsAgree(
            afterDisconnect[0].object,

            settledReference
        ),

        "Crate changed after pushing player disconnected"
    );

    pass(
        "Environmental object persists after disconnection"
    );

    // -------------------------------------------------
    // TEST 10: New connection after disconnection
    // -------------------------------------------------

    const clientD =
        await createClient("Player D");

    const joinedD =
        await readClient(clientD);

    assert.notEqual(
        joinedD.localId,

        playerBId
    );

    assert.notEqual(
        joinedD.localId,

        playerCId
    );

    await waitUntil(
        "Replacement client joins the existing room",

        async () => {
            const b = await readClient(clientB);

            const d = await readClient(clientD);

            return (
                b?.input.players[joinedD.localId]?.position &&

                d?.input.players[playerBId]?.position
            );
        }
    );

    const rejoined =
        await waitForSettledAgreement(
            [clientB, clientC, clientD],

            reference
        );

    assert.ok(
        objectsAgree(
            rejoined[2].object,

            settledReference
        ),

        "Replacement client received incorrect object state"
    );

    assert.equal(
        browserErrors.length,

        0,

        "Uncaught browser errors were detected"
    );

    pass(
        "New connection receives persisted environment without browser errors"
    );

    console.log("");

    console.log(
        `Multiplayer environmental tests: ${passed}/10 passed`
    );

    console.log(
        `Uncaught browser errors: ${browserErrors.length}`
    );

    console.log("PASS");
}

try {
    await run();
} catch (error) {
    console.error("");

    console.error(
        `FAIL: ${error.message}`
    );

    console.error(
        `Completed checks: ${passed}/10`
    );

    console.error(
        "Last client snapshots:"
    );

    console.error(
        JSON.stringify(
            lastSnapshots,

            null,

            2
        )
    );

    console.error(
        "Browser errors:",

        browserErrors
    );

    process.exitCode = 1;
} finally {
    // Close all browser contexts, including
    // those created before a test failure.
    for (const context of contexts) {
        await context.close().catch(() => {});
    }

    if (browser) {
        await browser.close();
    }
}

