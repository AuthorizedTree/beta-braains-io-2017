import {
    createPlayerLifecycleDiagnosticSection

} from "./debugging/player-lifecycle-diagnostics.ts";

import {
    createPlayerStateDiagnosticSection
} from "./debugging/player-state-diagnostics.ts";

import {
    createGameplayDebugSnapshot
} from "./debugging/gameplay-debug-snapshot.ts";

import {
    resolveGameplayDebugConfig
} from "./debugging/gameplay-debug-config.ts";

import type {
    EnvironmentInteractionDiagnostic,
    HiddenLootCoverageDiagnostic,
} from "../src/environment/environment-interaction-diagnostics.ts";

import type {
    WeaponInspectionSnapshot,
} from "../src/weapons/weapon-inspection.ts";

import {
    drawIndividualMeleeHud,

    getIndividualMeleeHudText,
} from "./rendering/individual-melee-hud.ts";

import {
    drawWeaponInspectionPanel,
} from "./rendering/weapon-inspection-renderer.ts";

import {
    createWeaponInspectionKeyTracker,
} from "./input/weapon-inspection-key.ts";

import {
    drawPlayerSlowIndicator,
} from "./rendering/player-slow-renderer.ts";

import {
    drawPlayerStunIndicator,
} from "./rendering/player-stun-renderer.ts";

import {
    getRangedAmmunitionHudText,

    drawRangedAmmunitionHud

} from "./rendering/ranged-ammunition-hud.ts";

import {
    drawIndividualRangedHud,

    getIndividualRangedHudTitle,

    getIndividualRangedHudAmmoText,
} from "./rendering/individual-ranged-hud.ts";

import {
    drawRangedReloadIndicator,

    calculateRangedReloadProgress

} from "./rendering/ranged-reload-renderer.ts";

import {
    createReloadKeyTracker
} from "./input/reload-key.ts";

import {
    drawRangedProjectile
} from "./rendering/ranged-projectile-renderer.ts";

import {
    preloadRangedSprites,

    drawHeldRanged,

    type HeldRangedPose
} from "./rendering/held-ranged-renderer.ts";

import {
    isRangedWeaponId,

    RANGED_ASSET_PATHS

} from "../src/weapons/ranged-definitions.ts";

import {
    preloadMeleeSprites,
    drawHeldMelee
} from "./rendering/held-melee-renderer.ts";

import type {
    HeldMeleePose
} from "../src/weapons/held-melee.ts";

import {
    getCharacterMovementSpeed,
    calculatePlayerMovementVelocity
} from "../src/players/player-movement.ts";

import {
    drawEnvironmentPhysicsOverlay
} from "./rendering/environment-physics-overlay.ts";

import type {
    EnvironmentPhysicsDiagnostic
} from "../src/environment/object-physics-diagnostics.ts";

import {
    drawDepthSorted,
    sortDepthEntries
} from "./rendering/depth-sorting.ts";

import type {
    DepthRenderEntry
} from "./rendering/depth-sorting.ts";

import {
    preloadEnvironmentSprites,
    drawEnvironmentObject
} from "./rendering/environment-renderer.ts";

import {
    loadImageAsset
} from "./assets/asset-loader.ts";

import {
    drawEnvironmentDebug
} from "./rendering/environment-debug-renderer.ts";

import {
    getEnvironmentRenderAngle
} from "../src/environment/object-render-state.ts";

import type {
    EnvironmentRenderObject
} from "../src/environment/object-render-state.ts";

import {
    drawPlayer
} from "./rendering/character-renderer.ts";

import {
    preloadCharacterSprites,
    getCharacterSpritePath
} from "./assets/character-sprites.ts";

import type {
    PlayerState
} from "../src/players/player-state";

import {
    preloadGameAssets
} from "./assets/game-assets";

import {
    drawCollisionOverlay
} from "./rendering/collision-overlay";

/**
 * Beta Braains.io 2017
 *
 * Fortress multiplayer gameplay renderer
 * with a player-following camera.
 */

import {
    canvas2d,
    mergeSelf,
    playInWorker
} from "@moddio/client/browser";

import {
    GAME_CONFIG
} from "../src/config/game-config";

import {
    getFortressSpatialLayout,
} from "../src/world/fortress-layout-selector.ts";

import {
    loadGameplayMap,
    drawGameplayMap
} from "./game/gameplay-map";

import {
    calculateCamera,
    screenToWorld
} from "./rendering/camera";

import {
    createMouseTracker
} from "./input/mouse-tracker";

import {
    createKeyboardTracker
} from "./input/keyboard";

import {
    createMouseButtonTracker
} from "./input/mouse-buttons";

import {
    buildPlayerInput
} from "./input/player-input";

import {
    calculateAimAngle,
    encodeAimAngle,
    decodeAimAngle
} from "../src/input/aim";

import {
    smoothAimAngle
} from "./rendering/angle-interpolation";

const canvas = document.getElementById(
    "c"
) as HTMLCanvasElement;

const hud = document.getElementById("hud")!;

const view = canvas2d(canvas);

// Independent keyboard movement tracker.
const keyboard = createKeyboardTracker();

// Independent reload key tracker.
const reloadKey = createReloadKeyTracker();

// Independent client-side weapon inspection.
const weaponInspectionKey =
    createWeaponInspectionKeyTracker();

// Independent mouse aiming tracker.
const mouseTracker = createMouseTracker(canvas);

// Independent mouse button tracker.
const mouseButtons =
    createMouseButtonTracker(canvas);

// Latest encoded local aiming direction.
let localAim = 0;

const ACTIVE_FORTRESS_LAYOUT =
    getFortressSpatialLayout(
        GAME_CONFIG.world.initialMapId,
    );


const SCALE =
    GAME_CONFIG.world.physicsScale;


const WORLD_WIDTH =
    ACTIVE_FORTRESS_LAYOUT.world.width;


const WORLD_HEIGHT =
    ACTIVE_FORTRESS_LAYOUT.world.height;

const PLAYER_RADIUS = GAME_CONFIG.player.radius;

/**
 * Resolve centralized gameplay debugging
 * configuration once during browser initialization.
 */
const GAMEPLAY_DEBUG_CONFIG =
    resolveGameplayDebugConfig(
        window.location.hostname,

        window.location.search
    );


// Preserve existing renderer debug flag names.
const SHOW_COLLISIONS =
    GAMEPLAY_DEBUG_CONFIG.showCollisions;

const SHOW_INPUT_DEBUG =
    GAMEPLAY_DEBUG_CONFIG.showInputDebug;

const SHOW_LIFECYCLE_DEBUG =
    GAMEPLAY_DEBUG_CONFIG.showLifecycleDebug;

const SHOW_CONTACT_DEBUG =
    GAMEPLAY_DEBUG_CONFIG.showContactDebug;

const SHOW_MELEE_DEBUG =
    GAMEPLAY_DEBUG_CONFIG.showMeleeDebug;

const SHOW_RANGED_DEBUG =
    GAMEPLAY_DEBUG_CONFIG.showRangedDebug;

const SHOW_ENVIRONMENT_DEBUG =
    GAMEPLAY_DEBUG_CONFIG.showEnvironmentDebug;

const SHOW_PHYSICS_DEBUG =
    GAMEPLAY_DEBUG_CONFIG.showPhysicsDebug;

const SHOW_ENVIRONMENT_INTERACTION_DEBUG =
    GAMEPLAY_DEBUG_CONFIG
        .showEnvironmentInteractionDebug;

// Load Fortress before joining the room.
hud.textContent = "Loading Fortress...";

const gameplayMap = await loadGameplayMap(
    GAME_CONFIG.world.initialMapId
);

if (
    gameplayMap.map.pixelWidth !== WORLD_WIDTH ||
    gameplayMap.map.pixelHeight !== WORLD_HEIGHT
) {
    throw new Error(
        "Gameplay map dimensions do not match simulation",
    );
}

console.log(
    "[Fortress] Active lobby loaded",

    {
        mapId:
            gameplayMap.map.definition.id,

        worldWidth:
            gameplayMap.map.pixelWidth,

        worldHeight:
            gameplayMap.map.pixelHeight,

        collisionRectangles:
            ACTIVE_FORTRESS_LAYOUT.collisions.length,

        spawnSlots:
            ACTIVE_FORTRESS_LAYOUT.spawnSlots.length,
    },
);

hud.textContent = "Loading game sprites...";

await preloadGameAssets();

// Load every human and zombie character sprite.
hud.textContent = "Loading character sprites...";

const characterSpriteImages =
    await preloadCharacterSprites(
        loadImageAsset
    );

hud.textContent = "Loading melee weapon sprites...";

const meleeSpriteImages =
    await preloadMeleeSprites(
        loadImageAsset
    );

// Inspect successfully loaded melee sprites.
console.table(
    Array.from(
        meleeSpriteImages.entries(),
        ([key, image]) => ({
            key,
            src: image.src,
            loaded: image.complete,
            width: image.naturalWidth,
            height: image.naturalHeight
        })
    )
);

hud.textContent =
    "Loading ranged weapon sprites...";

const rangedSpriteImages =
    await preloadRangedSprites(
        loadImageAsset
    );

// Load the recovered gunfire effect.
let gunfireSprite: HTMLImageElement | null = null;

try {
    gunfireSprite = await loadImageAsset(
        RANGED_ASSET_PATHS.gunfire
    );

    console.log("Loaded gunfire sprite:", {
        width: gunfireSprite.naturalWidth,

        height: gunfireSprite.naturalHeight
    });

} catch (error) {
    console.warn(
        "Unable to load recovered gunfire sprite:",
        error
    );
}

// NEW: Load the recovered potato projectile.
let potatoSprite: HTMLImageElement | null = null;

try {
    potatoSprite = await loadImageAsset(
        RANGED_ASSET_PATHS.potato
    );

    console.log(
        "Loaded potato projectile sprite:",
        {
            width:
                potatoSprite.naturalWidth,

            height:
                potatoSprite.naturalHeight
        }
    );

} catch (error) {
    console.warn(
        "Unable to load potato projectile:",
        error
    );
}

console.log(
    "Loaded ranged weapon sprites:",

    [...rangedSpriteImages.keys()]
);

console.log(
    "Loaded melee weapon sprites:",
    [...meleeSpriteImages.keys()]
);

console.log(
    "Loaded character sprites:",
    [...characterSpriteImages.keys()]
);

// NEW: Preload environmental tilesheets.
hud.textContent = "Loading environmental sprites...";

const environmentSpriteImages =
    await preloadEnvironmentSprites(
        loadImageAsset
    );

hud.textContent = "Connecting to Fortress...";

const game = await playInWorker({
    input: () => {
        return {
            ...buildPlayerInput(
                keyboard.move(),

                localAim,

                mouseButtons.snapshot()
            ),

            reloadPress:
                reloadKey.snapshot()
        };
    }
});

const player = game.player;

// Visual orientation of remote players.
const remoteAimAngles = new Map<string, number>();

// Previous rendering timestamp.
let previousFrameTime = performance.now();

// Standardized gameplay diagnostics are sampled
// independently of the browser rendering rate.
const GAMEPLAY_DEBUG_CAPTURE_INTERVAL_MS = 200;

let lastGameplayDebugCaptureTime = -Infinity;

game.onFrame(({ state, self }) => {
    // Measure elapsed rendering time.
    const currentFrameTime = performance.now();

    const deltaSeconds = Math.min(
        Math.max(
            (currentFrameTime - previousFrameTime) / 1000,
            0
        ),
        0.1
    );

    previousFrameTime = currentFrameTime;

    const ctx = view.begin("#161b22");

    const mine = state?.players[player]?.body;


    const renderState = mergeSelf(
        state,
        self,
        "bodies",
        mine
    );

    if (!renderState) {
        return;
    }

    const environmentObjects = (
        renderState.environmentObjects ?? []
    ) as readonly EnvironmentRenderObject[];

    const environmentPhysicsDiagnostics = (
        renderState.environmentPhysicsDiagnostics ?? []
    ) as readonly EnvironmentPhysicsDiagnostic[];

    if (
        renderState.mapId !==
        gameplayMap.map.definition.id
    ) {
        hud.textContent = "Unexpected gameplay map";
        return;
    }

    // Retrieve the predicted local player.
    const localBody = renderState.bodies.find(
        (body: { id: number }) =>
            body.id === mine
    );

    if (!localBody) {
        hud.textContent = "Spawning...";
        return;
    }

    if (view.width <= 0 || view.height <= 0) {
        return;
    }

    const playerPosition = {
        x: localBody.x * SCALE,
        y: localBody.y * SCALE
    };

    // Follow the local player.
    const camera = calculateCamera(
        playerPosition,

        {
            width: view.width,
            height: view.height
        },

        {
            width: WORLD_WIDTH,
            height: WORLD_HEIGHT
        },

        GAME_CONFIG.camera.defaultZoom
    );

    // Retrieve the current cursor position
    // in canvas screen coordinates.
    const mousePosition = mouseTracker.getPosition(
        view.width,
        view.height
    );

    if (mousePosition) {
        // Convert the mouse position into
        // Fortress world coordinates.
        const mouseWorldPosition = screenToWorld(
            mousePosition,
            camera
        );

        // Calculate the direction from the
        // player toward the mouse cursor.
        const aimAngle = calculateAimAngle(
            playerPosition,
            mouseWorldPosition,
            decodeAimAngle(localAim)
        );

        // Store the latest encoded direction.
        localAim = encodeAimAngle(aimAngle);
    }

    ctx.save();

    // Apply the camera transformation.
    ctx.translate(
        camera.offsetX,
        camera.offsetY
    );

    ctx.scale(
        camera.zoom,
        camera.zoom
    );

    ctx.translate(
        -camera.x,
        -camera.y
    );

    ctx.imageSmoothingEnabled = false;

    // Draw the cached Fortress map.
    drawGameplayMap(ctx, gameplayMap);

    if (SHOW_COLLISIONS) {
        drawCollisionOverlay(ctx);
    }
    
    // Shared rendering queue for players
    // and movable environmental objects.
    const renderQueue: DepthRenderEntry[] = [];

    const rangedRenderPoses: HeldRangedPose[] = [];

    const visiblePlayerBodyIds =
        new Set<number>(
            renderState.visiblePlayerBodyIds ?? []
        );

    const rangedWeaponId =
        renderState.developmentRangedWeaponId;

    const rangedMuzzleFlashBodyIds =
    new Set<number>(
        renderState.rangedMuzzleFlashBodyIds ?? []
    );

    // Register synchronized environmental objects.
    for (const object of environmentObjects) {
        renderQueue.push({
            id: object.id,

            bodyId: object.bodyId,

            kind: "environment",

            // Environmental transforms are
            // already expressed in world pixels.
            y: object.y,

            draw: () => {
                drawEnvironmentObject(
                    ctx,
                    object,
                    environmentSpriteImages
                );
            }
        });
    }

    // Associate physics bodies with player states.
    const playerEntries = Object.entries(
        renderState.players
    ) as [string, PlayerState][];

    // Collect standardized gameplay diagnostics.
    if (SHOW_INPUT_DEBUG) {
        if (
            currentFrameTime -
                lastGameplayDebugCaptureTime >=

            GAMEPLAY_DEBUG_CAPTURE_INTERVAL_MS
        ) {
            const snapshot =
                createGameplayDebugSnapshot(
                    {
                        mapId:
                            renderState.mapId,

                        observedTick:
                            renderState.tick,

                        localFrame:
                            game.frame,

                        localPlayerId:
                            player
                    },

                    {
                        player:
                            createPlayerStateDiagnosticSection(
                                renderState.players,

                                player,

                                true
                            ),

                        lifecycle:
                            createPlayerLifecycleDiagnosticSection(
                                renderState.lifecycleDiagnostics,

                                player,

                                SHOW_LIFECYCLE_DEBUG
                            )
                    }
                );

            canvas.dataset.gameplayDebugSnapshot =
                JSON.stringify(snapshot);

            lastGameplayDebugCaptureTime =
                currentFrameTime;
        }
    } else {
        delete canvas.dataset.gameplayDebugSnapshot;
    }

    // Export development-only lifecycle diagnostics
    // for browser multiplayer regression testing.
    // Preserve legacy lifecycle diagnostic compatibility.
    if (
        GAMEPLAY_DEBUG_CONFIG.localDevelopment &&

        renderState.lifecycleDiagnostics
    ) {
        canvas.dataset.lifecycleDebug =
            JSON.stringify({
                localId: player,

                ...renderState.lifecycleDiagnostics
            });
    } else {
        delete canvas.dataset.lifecycleDebug;
    }

    const heldMeleePoses = (
        renderState.heldMeleePoses ?? []
    ) as readonly HeldMeleePose[];

    const heldMeleeByOwner =
        new Map<string, HeldMeleePose>(
            heldMeleePoses.map(
                pose => [
                    pose.ownerId,
                    pose
                ] as const
            )
        );

    // Identify currently connected remote players.
    const activeRemoteIds = new Set(
        playerEntries
            .filter(([id, state]) =>
                id !== player && state.alive
            )
            .map(([id]) => id)
    );

    // Remove disconnected or inactive players
    // from the visual orientation cache.
    for (const id of remoteAimAngles.keys()) {
        if (!activeRemoteIds.has(id)) {
            remoteAimAngles.delete(id);
        }
    }

    const playersByBody = new Map<
        number,
        {
            id: string;
            state: PlayerState;
        }
    >();

    for (const [id, state] of playerEntries) {
        playersByBody.set(state.body, {
            id,
            state
        });
    }

    // Draw characters in vertical world order.
    const orderedBodies = [
        ...renderState.bodies
    ] as {
        id: number;
        x: number;
        y: number;
        a: number;
    }[];

    // Render synchronized player characters.
    for (const body of orderedBodies) {
        const entry = playersByBody.get(body.id);

        if (!entry) {
            continue;
        }

        const {
            id,
            state: playerState
        } = entry;

        const isLocal = id === player;

        // Only register living players that are
        // eligible for synchronized rendering.
        if (
            !playerState.alive ||
            !visiblePlayerBodyIds.has(body.id)
        ) {
            continue;
        }

        let angle: number;

        if (isLocal) {
            // Local aiming must remain immediate.
            angle = decodeAimAngle(localAim);
        } else {
            // Retrieve the synchronized aiming direction.
            const targetAngle = decodeAimAngle(
                playerState.aim
            );

            // Newly joined players start at their
            // current synchronized orientation.
            const previousAngle =
                remoteAimAngles.get(id) ?? targetAngle;

            // Smooth remote avatar rotation.
            angle = smoothAimAngle(
                previousAngle,
                targetAngle,
                deltaSeconds
            );

            remoteAimAngles.set(id, angle);
        }

        // Register the held ranged weapon.
        if (
            isRangedWeaponId(rangedWeaponId) &&
            playerState.alive &&
            playerState.faction === "human" &&
            !heldMeleeByOwner.has(id)
        ) {
            rangedRenderPoses.push({
                weaponId: rangedWeaponId,

                ownerX: body.x * SCALE,

                ownerY: body.y * SCALE,

                ownerRadius: PLAYER_RADIUS,

                angle,

                muzzleFlash:
                    rangedMuzzleFlashBodyIds.has(
                        body.id
                    )
            });
        }

        renderQueue.push({
            id,

            bodyId: body.id,

            kind: "player",

            // Convert physics metres to world pixels
            // before comparing with environmental objects.
            y: body.y * SCALE,

            draw: () => {
                const heldMelee =
                    heldMeleeByOwner.get(id);

                // Armed humans use the same synchronized
                // physical transform as their held weapon.
                const visualX =
                    heldMelee?.ownerX ??
                    body.x * SCALE;

                const visualY =
                    heldMelee?.ownerY ??
                    body.y * SCALE;

                const visualAngle =
                    heldMelee?.angle ??
                    angle;

                drawPlayer(ctx, {
                    x: visualX,

                    y: visualY,

                    radius: PLAYER_RADIUS,

                    angle: visualAngle,

                    name: isLocal
                        ? "You"
                        : `Player ${id.slice(0, 8)}`,

                    isLocal,

                    alive: playerState.alive,

                    characterType:
                        playerState.characterType

                }, characterSpriteImages);

                // Draw the synchronized temporary stun indicator.
                if (
                    renderState.playerStun?.[id]?.stunned
                ) {
                    drawPlayerStunIndicator(
                        ctx,

                        visualX,

                        visualY,

                        PLAYER_RADIUS
                    );
                }

                // Draw the synchronized temporary slow indicator.
                if (
                    renderState.playerSlow?.[id]?.slowed
                ) {
                    drawPlayerSlowIndicator(
                        ctx,

                        visualX,

                        visualY,

                        PLAYER_RADIUS
                    );
                }

            }
        });
    }


    // Execute shared player/object rendering.
    drawDepthSorted(renderQueue);

    // Individual melee rendering diagnostics.
    if (SHOW_MELEE_DEBUG) {
        canvas.dataset.meleeEquipmentDebug =
            JSON.stringify({
                tick: renderState.tick,

                weaponCount:
                    heldMeleePoses.length,

                weapons:
                    heldMeleePoses.map(pose => ({
                        ownerId: pose.ownerId,

                        weaponId: pose.weaponId,

                        heightBonus:
                            pose.heightBonus,

                        width: pose.width,

                        height: pose.height,

                        x: pose.x,

                        y: pose.y,

                        angle: pose.angle,
                    })),
            });
    } else {
        delete canvas.dataset.meleeEquipmentDebug;
    }

    // Render equipped melee weapons above debris.
    for (const pose of heldMeleePoses) {
        const owner = renderState.players[pose.ownerId];

        if (
            !owner ||
            !owner.alive ||
            owner.faction !== "human" ||
            !visiblePlayerBodyIds.has(owner.body)
        ) {
            continue;
        }

        drawHeldMelee(
            ctx,
            pose,
            meleeSpriteImages,
            SHOW_MELEE_DEBUG
        );
    }

    // Render equipped ranged weapons above debris.
    for (const pose of rangedRenderPoses) {
        drawHeldRanged(
            ctx,

            pose,

            rangedSpriteImages,

            SHOW_RANGED_DEBUG,

            gunfireSprite
        );
    }

    // Render synchronized traveling projectiles.
    for (
        const projectile of
        renderState.rangedProjectiles ?? []
    ) {
        drawRangedProjectile(
            ctx,

            projectile,

            potatoSprite
        );
    }

    // Render the local player's synchronized
    // weapon reload indicator.
    {
        const reloadOwner =
            renderState.players[player];

        const ammunition =
            reloadOwner
                ? renderState.rangedAmmunition?.[
                    reloadOwner.body
                ]
                : undefined;

        const reloadProgress =
            calculateRangedReloadProgress(
                ammunition,

                renderState.tick,

                20
            );

        const canDrawReloadIndicator =
            isRangedWeaponId(rangedWeaponId) &&
            reloadOwner &&
            reloadOwner.alive &&
            reloadOwner.faction === "human" &&
            ammunition?.weaponId === rangedWeaponId &&
            reloadProgress !== null;

        if (canDrawReloadIndicator) {
            drawRangedReloadIndicator(
                ctx,

                playerPosition.x,

                playerPosition.y,

                ammunition,

                renderState.tick,

                20
            );
        }

        // Detailed reload rendering diagnostics.
        if (SHOW_INPUT_DEBUG) {
            canvas.dataset.reloadRenderDebug =
                JSON.stringify({
                    tick: renderState.tick,

                    tickIsInteger:
                        Number.isSafeInteger(
                            renderState.tick
                        ),

                    bodyId:
                        reloadOwner?.body ?? null,

                    alive:
                        reloadOwner?.alive ?? false,

                    faction:
                        reloadOwner?.faction ?? null,

                    weaponId:
                        rangedWeaponId ?? null,

                    canProcessRangedFire:
                        renderState.rangedDebug
                            ?.canProcessRangedFire ?? null,

                    ammunition:
                        ammunition ?? null,

                    reloadProgress,

                    rawTick:
                        state?.tick ?? null,

                    rawAmmunition:
                        reloadOwner
                            ? state?.rangedAmmunition?.[
                                reloadOwner.body
                            ] ?? null
                            : null,

                    indicatorDrawn:
                        Boolean(canDrawReloadIndicator)
                });
        }
    }
    
    // Export individual ranged weapon diagnostics.
    if (SHOW_RANGED_DEBUG) {
        canvas.dataset.rangedDebug =
            JSON.stringify(
                renderState.rangedDebug ?? {},
            );

        // NEW: Export independent shooter recoil diagnostics.
        canvas.dataset.shooterRecoilDebug =
            JSON.stringify(
                renderState.shooterRecoilDebug ?? {},
            );
    } else {
        delete canvas.dataset.rangedDebug;

        delete canvas.dataset.shooterRecoilDebug;
    }

    // NEW: Projectile diagnostics.
    if (SHOW_INPUT_DEBUG) {
        canvas.dataset.projectileDebug =
            JSON.stringify({
                tick: renderState.tick,

                potatoSpriteLoaded:
                    potatoSprite !== null,

                projectiles:
                    renderState.rangedProjectiles ?? []
            });
    }

    // Authoritative ammunition diagnostics.
    if (SHOW_INPUT_DEBUG) {
        canvas.dataset.ammunitionDebug =
            JSON.stringify(
                renderState.rangedAmmunition ?? {}
            );
    }

    // Local weapon reload progress diagnostics.
    if (SHOW_INPUT_DEBUG) {
        const reloadOwner =
            renderState.players[player];

        const ammunition =
            reloadOwner
                ? renderState.rangedAmmunition?.[
                    reloadOwner.body
                ]
                : undefined;

        const reloadProgress =
            calculateRangedReloadProgress(
                ammunition,

                renderState.tick,

                20
            );

        canvas.dataset.reloadDebug =
            JSON.stringify({
                tick: renderState.tick,

                reloading:
                    reloadProgress !== null,

                progress:
                    reloadProgress?.progress ?? null,

                remainingTicks:
                    reloadProgress?.remainingTicks ?? 0,

                remainingSeconds:
                    reloadProgress?.remainingSeconds ?? 0
            });
    }

    // NEW: Muzzle flash diagnostics.
    if (SHOW_INPUT_DEBUG) {
        canvas.dataset.muzzleFlashDebug =
            JSON.stringify({
                tick: renderState.tick,

                imageLoaded:
                    gunfireSprite !== null,

                imageWidth:
                    gunfireSprite?.naturalWidth ?? 0,

                imageHeight:
                    gunfireSprite?.naturalHeight ?? 0,

                firingBodyIds:
                    [...rangedMuzzleFlashBodyIds],

                weapons:
                    rangedRenderPoses.map(pose => ({
                        weaponId: pose.weaponId,

                        muzzleFlash:
                            pose.muzzleFlash ?? false
                    }))
            });
    }

    // Existing environmental collision diagnostics.
    if (SHOW_ENVIRONMENT_DEBUG) {
        drawEnvironmentDebug(
            ctx,
            environmentObjects
        );
    }

    // NEW: Detailed physics diagnostics.
    if (SHOW_PHYSICS_DEBUG) {
        drawEnvironmentPhysicsOverlay(
            ctx,
            environmentPhysicsDiagnostics
        );
    }

    ctx.restore();
    
    // Resolve the local player's authoritative
    // individual ranged weapon HUD.
    const individualHudMode =
        renderState.individualRangedHudEnabled ===
        true;

    const rawIndividualHud =
        renderState.individualRangedHud?.[
            player
        ] ?? null;

    // Display ammunition as whole numbers.
    // Do not modify authoritative simulation state.
    const individualHud =
        rawIndividualHud !== null
            ? {
                ...rawIndividualHud,

                loadedAmmo:
                    Math.round(
                        rawIndividualHud.loadedAmmo,
                    ),

                reserveAmmo:
                    Math.round(
                        rawIndividualHud.reserveAmmo,
                    ),

                magazineCapacity:
                    Math.round(
                        rawIndividualHud.magazineCapacity,
                    ),
            }
            : null;

    // Preserve the original ammunition HUD
    // for legacy ranged weapon development.
    const ammunitionHudText =
        individualHudMode
            ? null
            : getRangedAmmunitionHudText(
                renderState.players[player],

                rangedWeaponId,

                renderState.rangedAmmunition,
            );


    if (individualHudMode) {
        drawIndividualRangedHud(
            ctx,

            individualHud,

            view.width,

            view.height,
        );
    } else {
        drawRangedAmmunitionHud(
            ctx,

            ammunitionHudText,

            view.width,

            view.height,
        );
    }
    // Inspect only the local player's
    // currently equipped individual weapon.
    const localWeaponInspection =
        renderState.weaponInspection?.[
            player
        ] ?? null;

    // Display the equipped individual melee weapon
    // in the bottom-right HUD.
    const meleeHudSnapshot =
        localWeaponInspection?.category === "melee"
            ? localWeaponInspection
            : null;

    drawIndividualMeleeHud(
        ctx,

        meleeHudSnapshot,

        view.width,

        view.height,
    );

    if (SHOW_INPUT_DEBUG) {
        canvas.dataset.meleeHudDebug =
            JSON.stringify({
                tick:
                    renderState.tick,

                localId:
                    player,

                visible:
                    meleeHudSnapshot !== null,

                text:
                    getIndividualMeleeHudText(
                        meleeHudSnapshot,
                    ),

                weaponId:
                    meleeHudSnapshot?.weaponId ??
                    null,

                instanceId:
                    meleeHudSnapshot?.instanceId ??
                    null,

                rarity:
                    meleeHudSnapshot?.rarity ??
                    null,
            });
    }

    const weaponInspectionVisible =
        weaponInspectionKey.isHeld() &&

        localWeaponInspection !== null;


    if (weaponInspectionVisible) {
        drawWeaponInspectionPanel(
            ctx,

            localWeaponInspection,

            view.width,

            view.height,

            view.width - 358,

            18,
        );
    }

    if (
        localWeaponInspection !== null &&

        !weaponInspectionVisible
    ) {
        ctx.save();

        ctx.font =
            "12px Arial";

        ctx.textAlign =
            "right";

        ctx.textBaseline =
            "top";

        ctx.fillStyle =
            "#ffffff";

        ctx.fillText(
            "Hold I to inspect weapon",

            view.width - 18,

            18,
        );

        ctx.restore();
    }

    if (SHOW_INPUT_DEBUG) {
    canvas.dataset.weaponInspectionDebug =
        JSON.stringify({
            tick:
                renderState.tick,

            localId:
                player,

            held:
                weaponInspectionKey.isHeld(),

            visible:
                weaponInspectionVisible,

            snapshot:
                localWeaponInspection,
        });
    }

    // Local ammunition HUD diagnostics.
    if (SHOW_INPUT_DEBUG) {
        canvas.dataset.ammunitionHudDebug =
            JSON.stringify({
                tick:
                    renderState.tick,

                localId:
                    player,

                individualHudMode,

                weaponId:
                    individualHudMode
                        ? individualHud?.weaponId ?? null
                        : rangedWeaponId ?? null,

                visible:
                    individualHudMode
                        ? individualHud !== null
                        : ammunitionHudText !== null,

                text:
                    individualHudMode
                        ? (
                            individualHud
                                ? getIndividualRangedHudAmmoText(
                                    individualHud,
                                )
                                : null
                        )
                        : ammunitionHudText,

                title:
                    individualHud
                        ? getIndividualRangedHudTitle(
                            individualHud,
                        )
                        : null,

                individualHud,
            });
    }

    if (SHOW_PHYSICS_DEBUG) {
        canvas.dataset.physicsDebug = JSON.stringify({
            localId: player,

            renderTick: renderState.tick,

            mapId: renderState.mapId,

            objectCount:
                environmentPhysicsDiagnostics.length,

            objects:
                environmentPhysicsDiagnostics
        });
    }

    if (SHOW_ENVIRONMENT_INTERACTION_DEBUG) {
        const interactionObjects: EnvironmentInteractionDiagnostic[] =
            renderState.environmentInteractionDiagnostics ?? [];

        const lootSlots: HiddenLootCoverageDiagnostic[] =
            renderState.hiddenLootCoverageDiagnostics ?? [];

        canvas.dataset.environmentInteractionDebug =
            JSON.stringify({
                localId: player,

                renderTick: renderState.tick,

                mapId: renderState.mapId,

                objectCount:
                    interactionObjects.length,

                movingObjectCount:
                    interactionObjects.filter(
                        object =>
                            object.moving === true,
                    ).length,

                rotatingObjectCount:
                    interactionObjects.filter(
                        object =>
                            object.rotating === true,
                    ).length,

                missingBodyCount:
                    interactionObjects.filter(
                        object =>
                            object.missingBody,
                    ).length,

                objects:
                    interactionObjects,
            });

        canvas.dataset.hiddenLootDebug =
            JSON.stringify({
                renderTick: renderState.tick,

                mapId: renderState.mapId,

                totalSlots:
                    lootSlots.length,

                coveredSlots:
                    lootSlots.filter(
                        slot => slot.covered,
                    ).length,

                exposedSlots:
                    lootSlots.filter(
                        slot => !slot.covered,
                    ).length,

                inconsistentSlots:
                    lootSlots.filter(
                        slot =>
                            !slot.coverageConsistent,
                    ).length,

                slots: lootSlots,
            });
    } else {
        delete canvas.dataset
            .environmentInteractionDebug;

        delete canvas.dataset
            .hiddenLootDebug;
    }

    // Development-only depth sorting inspection.
    if (SHOW_ENVIRONMENT_DEBUG) {
        canvas.dataset.depthDebug = JSON.stringify(
            sortDepthEntries(renderQueue).map(
                (entry, index) => ({
                    order: index,

                    id: entry.id,

                    bodyId: entry.bodyId,

                    kind: entry.kind,

                    y: entry.y
                })
            )
        );
    }

    if (SHOW_ENVIRONMENT_DEBUG) {
        canvas.dataset.environmentDebug = JSON.stringify({
            localId: player,

            renderTick: renderState.tick,

            mapId: renderState.mapId,

            objectCount: environmentObjects.length,

            objects: environmentObjects.map(object => ({
                id: object.id,

                bodyId: object.bodyId,

                definitionId: object.definitionId,

                gid: object.gid,

                x: object.x,

                y: object.y,

                angle: getEnvironmentRenderAngle(
                    object
                ),

                rotationDegrees:
                    getEnvironmentRenderAngle(
                        object
                    ) * 180 / Math.PI
            }))
        });
    }

    // Local multiplayer input inspection.
    if (SHOW_INPUT_DEBUG) {
        const rect = canvas.getBoundingClientRect();

        // Convert the local player's position
        // into browser viewport coordinates.
        const screenX =
            (playerPosition.x - camera.x) *
            camera.zoom + camera.offsetX;

        const screenY =
            (playerPosition.y - camera.y) *
            camera.zoom + camera.offsetY;

        const debugPlayers = Object.fromEntries(
            playerEntries.map(([id, state]) => {
                const body = orderedBodies.find(
                    body => body.id === state.body
                );

                const visualAngle =
                    id === player
                        ? decodeAimAngle(localAim)
                        : remoteAimAngles.get(id) ??
                          decodeAimAngle(state.aim);

                return [
                    id,
                    {
                        position: body
                            ? {
                                x: body.x * SCALE,
                                y: body.y * SCALE
                            }
                            : null,

                        move: [...state.move],

                        aim: state.aim,

                        aimDegrees:
                            decodeAimAngle(state.aim) *
                            180 / Math.PI,

                        visualAimDegrees:
                            visualAngle * 180 / Math.PI,

                        fireHeld: state.fireHeld,

                        secondaryHeld:
                            state.secondaryHeld,

                        firePress: state.firePress,

                        secondaryPress:
                            state.secondaryPress,

                        bodyId: state.body,

                        spawnSlot: state.spawnSlot,

                        faction: state.faction,

                        characterType: state.characterType,

                        baseMovementSpeed:
                            getCharacterMovementSpeed(
                                state.characterType
                            ),

                        requestedVelocity:
                            calculatePlayerMovementVelocity(
                                state,
                                SCALE
                            ),

                        knockbackVelocity:
                            renderState.knockbackEffects?.[
                                state.body
                            ] ?? {
                                x: 0,
                                y: 0
                            },

                        spritePath: getCharacterSpritePath(
                            state.characterType
                        ),

                        spriteLoaded: characterSpriteImages.has(
                            state.characterType
                        ),

                        health: state.health,

                        stamina: state.stamina,

                        alive: state.alive
                    }
                ];
            })
        );

        canvas.dataset.inputDebug = JSON.stringify({
            localId: player,

            frame: game.frame,

            localScreen: {
                x: rect.left +
                    screenX * rect.width / view.width,

                y: rect.top +
                    screenY * rect.height / view.height
            },

            players: debugPlayers
        });
    }

    // NEW: Individual melee movement diagnostics.
    if (SHOW_MELEE_DEBUG) {
        canvas.dataset.meleeMovementDebug =
            JSON.stringify(
                renderState.meleeMovementDebug ?? {}
            );
    } else {
        delete canvas.dataset.meleeMovementDebug;
    }

    // Individual player stamina diagnostics.
    if (SHOW_MELEE_DEBUG) {
        canvas.dataset.staminaDebug =
            JSON.stringify(
                renderState.playerStamina ?? {}
            );
    } else {
        delete canvas.dataset.staminaDebug;
    }

    // Deterministic player stun diagnostics.
    if (SHOW_MELEE_DEBUG) {
        canvas.dataset.stunDebug =
            JSON.stringify(
                renderState.playerStun ?? {}
            );
    } else {
        delete canvas.dataset.stunDebug;
    }

    // Deterministic player slow diagnostics.
    if (SHOW_MELEE_DEBUG) {
        canvas.dataset.slowDebug =
            JSON.stringify(
                renderState.playerSlow ?? {}
            );
    } else {
        delete canvas.dataset.slowDebug;
    }

    // Deterministic player slow diagnostics.
    if (SHOW_MELEE_DEBUG) {
        canvas.dataset.slowDebug =
            JSON.stringify(
                renderState.playerSlow ?? {}
            );
    } else {
        delete canvas.dataset.slowDebug;
    }

    if (SHOW_CONTACT_DEBUG) {
        canvas.dataset.contactDebug =
            JSON.stringify({
                localId: player,

                renderTick: renderState.tick,

                gameplayMode:
                    renderState.gameplayMode,

                playerContacts:
                    renderState.playerContacts ?? [],

                infectionContacts:
                    renderState.infectionContacts ?? [],

                infectionHistory:
                    renderState.infectionHistory
            });
    }

    if (SHOW_MELEE_DEBUG) {
        canvas.dataset.meleeDebug =
            JSON.stringify({
                localId: player,

                renderTick: renderState.tick,

                collisionFilters:
                    renderState.collisionFilterDiagnostics ?? [],

                weapons:
                    heldMeleePoses.map(pose => ({
                        ...pose,

                        spriteLoaded:
                            meleeSpriteImages.has(
                                pose.weaponId
                            ),

                        spriteWidth:
                            meleeSpriteImages.get(
                                pose.weaponId
                            )?.naturalWidth ?? null,

                        spriteHeight:
                            meleeSpriteImages.get(
                                pose.weaponId
                            )?.naturalHeight ?? null
                    }))
            });
    }

    const localPlayer =
        renderState.players[player];

    const localStamina =
        renderState.playerStamina?.[player];

    const position =
        `(${Math.round(playerPosition.x)}, ` +
        `${Math.round(playerPosition.y)})`;

    const aimDegrees =
        decodeAimAngle(localAim) * 180 / Math.PI;

    const [moveX, moveY] = keyboard.move();

    // Current synchronized mouse button state.
    const fireStatus =
        localPlayer?.fireHeld ? "ON" : "OFF";

    const secondaryStatus =
        localPlayer?.secondaryHeld ? "ON" : "OFF";

    const firePress =
        localPlayer?.firePress ?? 0;

    const secondaryPress =
        localPlayer?.secondaryPress ?? 0;

    // Development HUD.
    hud.textContent =
        `Fortress | ` +
        `Players: ${Object.keys(renderState.players).length} | ` +
        `Frame: ${game.frame} | ` +
        `Position: ${position} | ` +
        `Zoom: ${camera.zoom.toFixed(1)}x | ` +
        `Move: [${moveX}, ${moveY}] | ` +
        `Aim: ${aimDegrees.toFixed(1)}° | ` +
        `LMB: ${fireStatus} (${firePress}) | ` +
        `RMB: ${secondaryStatus} (${secondaryPress}) | ` +
        `Faction: ${localPlayer?.faction ?? "unknown"} | ` +
        `Character: ${localPlayer?.characterType ?? "unknown"} | ` +
        `Health: ${localPlayer?.health ?? 0} | ` +
        `Stamina: ${
            localStamina?.currentStamina ??
            localPlayer?.stamina ??
            0
        }/${
            localStamina?.maximumStamina ?? 0
        } | ` +

        `Stamina Bonus: +${
            localStamina?.staminaBonus ?? 0
        }`;

});
