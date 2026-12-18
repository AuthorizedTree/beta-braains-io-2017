import assert from "node:assert/strict";

import { existsSync } from "node:fs";

import { isDeepStrictEqual } from "node:util";

import { chromium } from "playwright-core";


const GAME_URL =
    "http://127.0.0.1:8787/" +
    "?inputDebug=1";

const TIMEOUT = 30000;

const DISCONNECT_TIMEOUT = 60000;

const POSITION_TOLERANCE = 0.5;

const TOTAL_CHECKS = 10;


// Require actual equipment before death so that
// equipment cleanup tests are not vacuous.
const EXPECTED_WEAPON =
    process.env.LIFECYCLE_EXPECT_WEAPON ?? "ranged";


const browserErrors = [];

const contexts = [];

const lastSnapshots = {};

let browser;

let passed = 0;


/**
 * Locate an installed Chromium-based browser.
 */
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


/**
 * Wait for a synchronized multiplayer condition.
 */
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


/**
 * Read lifecycle diagnostics from the browser canvas.
 */
async function readClient(client) {
    const snapshot = await client.page.evaluate(() => {
        const canvas =
            document.getElementById("c");

        if (!canvas) {
            return null;
        }

        const value =
            canvas.dataset.lifecycleDebug;

        if (!value) {
            return null;
        }

        return JSON.parse(value);
    });

    if (snapshot) {
        lastSnapshots[client.name] = snapshot;
    }

    return snapshot;
}


/**
 * Create an independent multiplayer browser session.
 */
async function createClient(name) {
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

    console.log(`Connecting ${name}...`);

    await page.goto(GAME_URL, {
        waitUntil: "load",

        timeout: TIMEOUT
    });

    const client = {
        name,
        context,
        page,
        id: null
    };

    const snapshot = await waitUntil(
        `${name} receives lifecycle diagnostics`,

        async () => {
            const state = await readClient(client);

            if (
                !state?.localId ||
                !state.players?.[state.localId] ||
                !Array.isArray(state.deathHistory) ||
                !Array.isArray(state.visiblePlayerBodyIds)
            ) {
                return false;
            }

            return state;
        }
    );

    assert.ok(
        Array.isArray(snapshot.deathBodyPresence),

        "Missing deathBodyPresence lifecycle diagnostics"
    );

    client.id = snapshot.localId;

    return client;
}


/**
 * Wait until all specified clients agree
 * on a synchronized condition.
 */
async function waitForClients(
    clients,

    description,

    predicate,

    timeout = TIMEOUT
) {
    return waitUntil(
        description,

        async () => {
            const snapshots = await Promise.all(
                clients.map(readClient)
            );

            if (snapshots.some(
                snapshot => !snapshot
            )) {
                return false;
            }

            return predicate(snapshots)
                ? snapshots
                : false;
        },

        timeout
    );
}


function getPlayer(snapshot, id) {
    return snapshot.players[id];
}


function getDeathEvents(snapshot, id) {
    return snapshot.deathHistory.filter(
        event => event.playerId === id
    );
}


function isVisible(snapshot, id) {
    const player = getPlayer(
        snapshot,
        id
    );

    return Boolean(
        player &&
        snapshot.visiblePlayerBodyIds.includes(
            player.bodyId
        )
    );
}


function isLivingAndActive(snapshot, id) {
    const player = getPlayer(
        snapshot,
        id
    );

    return Boolean(
        player &&
        player.alive === true &&
        player.bodyPresent === true &&
        player.bodyEnabled === true &&
        player.health > 0 &&
        isVisible(snapshot, id)
    );
}


function hasExpectedEquipment(player) {
    if (!player) {
        return false;
    }

    switch (EXPECTED_WEAPON) {
        case "ranged":
            return (
                player.faction === "human" &&
                player.rangedEquipped === true &&
                player.ammunitionPresent === true
            );

        case "melee":
            return (
                player.faction === "human" &&
                player.meleeEquipped === true
            );

        case "none":
            return (
                player.meleeEquipped === false &&
                player.rangedEquipped === false &&
                player.ammunitionPresent === false
            );

        default:
            throw new Error(
                `Unsupported expected weapon: ${EXPECTED_WEAPON}`
            );
    }
}


function isZeroVector(vector) {
    return Boolean(
        vector &&
        vector.x === 0 &&
        vector.y === 0
    );
}


function positionDifference(a, b) {
    if (!a || !b) {
        return Infinity;
    }

    return Math.hypot(
        a.x - b.x,

        a.y - b.y
    );
}


/**
 * Verify the complete observable dead-player state.
 */
function hasCleanDeadState(snapshot, id) {
    const player = getPlayer(
        snapshot,
        id
    );

    return Boolean(
        player &&

        player.alive === false &&

        player.health === 0 &&

        // Dead bodies remain allocated until
        // the player disconnects.
        player.bodyPresent === true &&

        player.bodyEnabled === false &&

        player.move?.[0] === 0 &&

        player.move?.[1] === 0 &&

        player.fireHeld === false &&

        player.secondaryHeld === false &&

        player.meleeEquipped === false &&

        player.rangedEquipped === false &&

        player.ammunitionPresent === false &&

        isZeroVector(player.knockback) &&

        isZeroVector(player.shooterRecoil) &&

        player.stunned === false &&

        player.slowed === false
    );
}


/**
 * Send the development-only death request.
 */
async function triggerDeath(client) {
    await client.page.bringToFront();

    await client.page.locator("#c").click({
        button: "right"
    });
}


/**
 * Attempt ordinary gameplay actions while dead.
 */
async function attemptDeadPlayerActions(client) {
    const page = client.page;

    await page.bringToFront();

    const bounds =
        await page.locator("#c").boundingBox();

    if (!bounds) {
        throw new Error(
            "Unable to locate gameplay canvas"
        );
    }

    await page.mouse.move(
        bounds.x + bounds.width / 2,

        bounds.y + bounds.height / 2
    );

    await page.keyboard.down("d");

    try {
        await page.mouse.down({
            button: "left"
        });

        try {
            await delay(1000);
        } finally {
            await page.mouse.up({
                button: "left"
            });
        }

        await page.keyboard.press("r");

        // Repeated development death request.
        await page.mouse.click(
            bounds.x + bounds.width / 2,

            bounds.y + bounds.height / 2,

            {
                button: "right"
            }
        );

        await delay(500);

    } finally {
        await page.keyboard.up("d");
    }
}


async function run() {
    const executablePath =
        findBrowserExecutable();

    console.log(
        `Using browser: ${executablePath}`
    );

    console.log(
        `Expected development equipment: ${EXPECTED_WEAPON}`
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


    // =========================================
    // TEST 1
    // Independent multiplayer connections.
    // =========================================

    const clientA =
        await createClient("Player A");

    const clientB =
        await createClient("Player B");

    assert.notEqual(
        clientA.id,
        clientB.id
    );

    await waitForClients(
        [clientA, clientB],

        "Both players join the same room",

        snapshots => snapshots.every(
            snapshot =>
                getPlayer(snapshot, clientA.id) &&
                getPlayer(snapshot, clientB.id)
        )
    );

    const initial = await readClient(clientA);

    const initialPlayerIds =
        Object.keys(initial.players);

    const backgroundPlayerIds =
        initialPlayerIds.filter(
            id =>
                id !== clientA.id &&
                id !== clientB.id
        );

    assert.ok(
        initialPlayerIds.includes(clientA.id),

        "Player A must exist in the multiplayer room"
    );

    assert.ok(
        initialPlayerIds.includes(clientB.id),

        "Player B must exist in the multiplayer room"
    );

    assert.equal(
        initial.deathHistory.length,

        0,

        "The lifecycle test requires a fresh game state"
    );

    console.log(
        `Total connected players: ${initialPlayerIds.length}`
    );

    console.log(
        `Existing background players: ${backgroundPlayerIds.length}`
    );

    console.log(
        `Automated test players: 2`
    );

    pass(
        "Two independent multiplayer clients connected"
    );


    // =========================================
    // TEST 2
    // Living player state and equipment.
    // =========================================

    const readySnapshots = await waitForClients(
        [clientA, clientB],

        "Living players receive active bodies and equipment",

        snapshots => {
            const living = snapshots.every(
                snapshot =>
                    isLivingAndActive(
                        snapshot,
                        clientA.id
                    ) &&

                    isLivingAndActive(
                        snapshot,
                        clientB.id
                    )
            );

            const armedPlayer =
                [clientA, clientB].some(
                    client => snapshots.every(
                        snapshot => hasExpectedEquipment(
                            getPlayer(
                                snapshot,
                                client.id
                            )
                        )
                    )
                );

            return living && armedPlayer;
        }
    );

    // Select a player who actually has the required
    // development equipment.
    const victim = [clientA, clientB].find(
        client => readySnapshots.every(
            snapshot => hasExpectedEquipment(
                getPlayer(
                    snapshot,
                    client.id
                )
            )
        )
    );

    const survivor =
        victim === clientA
            ? clientB
            : clientA;

    const victimId = victim.id;

    const survivorId = survivor.id;

    const originalPlayer = getPlayer(
        readySnapshots[0],
        victimId
    );

    const originalBodyId =
        originalPlayer.bodyId;

    const originalSpawnSlot =
        originalPlayer.spawnSlot;

    console.log(
        `Selected death-test player: ${victim.name}`
    );

    pass(
        "Living players have active bodies and expected equipment"
    );


    // =========================================
    // TEST 3
    // Synchronized death transition.
    // =========================================

    await triggerDeath(victim);

    const deathSnapshots = await waitForClients(
        [clientA, clientB],

        "Both clients observe the same death transition",

        snapshots => snapshots.every(
            snapshot =>
                getPlayer(
                    snapshot,
                    victimId
                )?.alive === false &&

                getDeathEvents(
                    snapshot,
                    victimId
                ).length === 1
        )
    );

    const deathEvent =
        getDeathEvents(
            deathSnapshots[0],
            victimId
        )[0];

    assert.deepEqual(
        deathEvent,

        getDeathEvents(
            deathSnapshots[1],
            victimId
        )[0]
    );

    assert.equal(
        deathEvent.bodyId,
        originalBodyId
    );

    assert.equal(
        deathEvent.faction,
        originalPlayer.faction
    );

    assert.equal(
        deathEvent.characterType,
        originalPlayer.characterType
    );

    assert.ok(
        Number.isSafeInteger(deathEvent.tick)
    );

    pass(
        "Death transition and death history synchronized"
    );


    // =========================================
    // TEST 4
    // Physics and combat cleanup.
    // =========================================

    await waitForClients(
        [clientA, clientB],

        "Dead player receives complete lifecycle cleanup",

        snapshots => snapshots.every(
            snapshot =>
                hasCleanDeadState(
                    snapshot,
                    victimId
                ) &&

                isLivingAndActive(
                    snapshot,
                    survivorId
                ) &&

                getPlayer(
                    snapshot,
                    victimId
                ).bodyId === originalBodyId &&

                getPlayer(
                    snapshot,
                    victimId
                ).spawnSlot === originalSpawnSlot
        )
    );

    pass(
        "Dead body disabled and combat state cleared"
    );


    // =========================================
    // TEST 5
    // Rendering visibility.
    // =========================================

    await waitForClients(
        [clientA, clientB],

        "Dead player excluded from visibility list",

        snapshots => snapshots.every(
            snapshot =>
                !isVisible(
                    snapshot,
                    victimId
                ) &&

                isVisible(
                    snapshot,
                    survivorId
                )
        )
    );

    pass(
        "Dead player hidden while living player remains visible"
    );


    // =========================================
    // TEST 6
    // Dead-player input rejection.
    // =========================================

    const beforeActions = await Promise.all(
        [clientA, clientB].map(readClient)
    );

    const deadPosition = getPlayer(
        beforeActions[0],
        victimId
    ).position;

    assert.ok(
        deadPosition,

        "Dead player body position must remain available"
    );

    await attemptDeadPlayerActions(victim);

    await waitForClients(
        [clientA, clientB],

        "Dead player remains inactive after input attempts",

        snapshots => snapshots.every(
            (snapshot, index) => {
                const player = getPlayer(
                    snapshot,
                    victimId
                );

                return (
                    snapshot.tick >
                        beforeActions[index].tick + 5 &&

                    hasCleanDeadState(
                        snapshot,
                        victimId
                    ) &&

                    positionDifference(
                        player.position,
                        deadPosition
                    ) <= POSITION_TOLERANCE &&

                    getDeathEvents(
                        snapshot,
                        victimId
                    ).length === 1 &&

                    isDeepStrictEqual(
                        getDeathEvents(
                            snapshot,
                            victimId
                        )[0],

                        deathEvent
                    )
                );
            }
        )
    );

    pass(
        "Dead-player input attempts do not move, rearm or duplicate death"
    );


    // =========================================
    // TEST 7
    // Late-joining client.
    // =========================================

    const clientC =
        await createClient("Player C");

    assert.notEqual(
        clientC.id,
        victimId
    );

    assert.notEqual(
        clientC.id,
        survivorId
    );

    const lateJoinSnapshots = await waitForClients(
        [victim, survivor, clientC],

        "Late-joining player receives persistent death state",

        snapshots => snapshots.every(
            snapshot =>
                hasCleanDeadState(
                    snapshot,
                    victimId
                ) &&

                isLivingAndActive(
                    snapshot,
                    clientC.id
                ) &&

                !isVisible(
                    snapshot,
                    victimId
                ) &&

                getDeathEvents(
                    snapshot,
                    victimId
                ).length === 1 &&

                isDeepStrictEqual(
                    getDeathEvents(
                        snapshot,
                        victimId
                    )[0],

                    deathEvent
                )
        )
    );

    assert.notEqual(
        getPlayer(
            lateJoinSnapshots[2],
            clientC.id
        ).spawnSlot,

        originalSpawnSlot,

        "Dead connected players must retain their spawn slots"
    );

    pass(
        "Late joiner receives synchronized dead-player state and history"
    );


    // =========================================
    // TEST 8
    // Disconnection and body destruction.
    // =========================================

    console.log(
        `Disconnecting ${victim.name}...`
    );

    await victim.context.close();

    await waitForClients(
        [survivor, clientC],

        "Disconnected player and physics body removed",

        snapshots => snapshots.every(
            snapshot => {
                const formerBody =
                    snapshot.deathBodyPresence.find(
                        entry =>
                            entry.playerId === victimId &&

                            entry.bodyId === originalBodyId
                    );

                return (
                    !Object.hasOwn(
                        snapshot.players,
                        victimId
                    ) &&

                    formerBody?.bodyPresent === false &&

                    !snapshot.visiblePlayerBodyIds.includes(
                        originalBodyId
                    ) &&

                    getDeathEvents(
                        snapshot,
                        victimId
                    ).length === 1 &&

                    isDeepStrictEqual(
                        getDeathEvents(
                            snapshot,
                            victimId
                        )[0],

                        deathEvent
                    )
                );
            }
        ),

        DISCONNECT_TIMEOUT
    );

    pass(
        "Disconnection removes player and body while preserving death history"
    );


    // =========================================
    // TEST 9
    // Replacement player and spawn slot reuse.
    // =========================================

    const replacementClients = [];

    let replacementWithReleasedSlot = null;

    // Other background players may disconnect,
    // releasing lower-numbered spawn slots.
    //
    // Connect replacement players until the
    // original victim's slot is reused.
    const maximumReplacementAttempts =
        originalSpawnSlot + 1;

    for (
        let attempt = 0;

        attempt < maximumReplacementAttempts;

        attempt++
    ) {
        const beforeReplacement =
            await readClient(survivor);

        const occupiedSpawnSlots = new Set(
            Object.values(
                beforeReplacement.players
            ).map(player => player.spawnSlot)
        );

        assert.equal(
            occupiedSpawnSlots.has(originalSpawnSlot),

            false,

            "Released spawn slot was unexpectedly occupied"
        );

        let nextFreeSpawnSlot = 0;

        while (
            occupiedSpawnSlots.has(nextFreeSpawnSlot)
        ) {
            nextFreeSpawnSlot++;
        }

        console.log(
            `Released victim spawn slot: ${originalSpawnSlot}`
        );

        console.log(
            `Next available spawn slot: ${nextFreeSpawnSlot}`
        );

        const replacementClient =
            await createClient(
                `Replacement Player ${attempt + 1}`
            );

        assert.notEqual(
            replacementClient.id,
            victimId
        );

        assert.notEqual(
            replacementClient.id,
            survivorId
        );

        assert.notEqual(
            replacementClient.id,
            clientC.id
        );

        for (const previous of replacementClients) {
            assert.notEqual(
                replacementClient.id,
                previous.id
            );
        }

        replacementClients.push(
            replacementClient
        );

        const observers = [
            survivor,

            clientC,

            ...replacementClients
        ];

        const snapshots = await waitForClients(
            observers,

            "Replacement player joins with synchronized lifecycle state",

            snapshots => {
                const referencePlayer = getPlayer(
                    snapshots[0],
                    replacementClient.id
                );

                if (!referencePlayer) {
                    return false;
                }

                return snapshots.every(
                    snapshot => {
                        const replacement = getPlayer(
                            snapshot,
                            replacementClient.id
                        );

                        return (
                            replacement &&

                            isLivingAndActive(
                                snapshot,
                                replacementClient.id
                            ) &&

                            replacement.spawnSlot ===
                                referencePlayer.spawnSlot &&

                            !Object.hasOwn(
                                snapshot.players,
                                victimId
                            ) &&

                            getDeathEvents(
                                snapshot,
                                victimId
                            ).length === 1 &&

                            isDeepStrictEqual(
                                getDeathEvents(
                                    snapshot,
                                    victimId
                                )[0],

                                deathEvent
                            )
                        );
                    }
                );
            }
        );

        const assignedSpawnSlot = getPlayer(
            snapshots[0],

            replacementClient.id
        ).spawnSlot;

        console.log(
            `${replacementClient.name} received spawn slot ${assignedSpawnSlot}`
        );

        assert.ok(
            assignedSpawnSlot <= originalSpawnSlot,

            "Spawn allocator skipped the released victim slot"
        );

        // Stop once the original victim's
        // spawn slot has actually been reused.
        if (
            assignedSpawnSlot === originalSpawnSlot
        ) {
            replacementWithReleasedSlot =
                replacementClient;

            break;
        }

        // Keep this client connected so that its
        // lower-numbered slot remains occupied.
        console.log(
            "Lower-numbered free slot filled. " +
            "Connecting another replacement player."
        );
    }

    assert.ok(
        replacementWithReleasedSlot,

        "The deceased player's spawn slot was never reused"
    );

    pass(
        "Replacement player reuses the released spawn slot"
    );

    // =========================================
    // TEST 10
    // Browser error verification.
    // =========================================

    assert.equal(
        browserErrors.length,

        0,

        "Uncaught browser errors detected"
    );

    pass(
        "No uncaught browser errors"
    );


    console.log("");

    console.log(
        `Multiplayer lifecycle tests: ${passed}/${TOTAL_CHECKS} passed`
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
        `Completed checks: ${passed}/${TOTAL_CHECKS}`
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
    for (const context of contexts) {
        await context.close().catch(() => {});
    }

    if (browser) {
        await browser.close();
    }
}