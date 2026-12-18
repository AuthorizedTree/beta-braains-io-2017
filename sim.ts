/**
 * Beta Braains.io 2017
 *
 * Deterministic multiplayer simulation.
 * Players initially spawn in the Fortress lobby.
 *
 * Physics: Planck.js
 * Scale: 30 world pixels per physics metre.
 */
import {
    canPlayerRespawn
} from "./src/players/player-respawn.ts";

import {
    createPlayerLifecycleFingerprint
} from "./src/players/player-lifecycle-fingerprint.ts";

import {
    recordPlayerDeath
} from "./src/players/player-death.ts";

import {
    disconnectPlayer
} from "./src/players/player-disconnection.ts";

import {
    createVisiblePlayerBodyIds
} from "./src/players/player-render-lifecycle.ts";

import {
    getLivingInfectionPlayers
} from "./src/players/player-lifecycle.ts";

import {
    clearDeadPlayerCombatEffects
} from "./src/combat/combat-death-cleanup.ts";

import {
    synchronizePlayerCollisionBodies,

    getPlayerCollisionBodyEnabled
} from "./src/physics/player-collision-lifecycle.ts";

import {
    getShooterRecoilVelocity,

    advanceShooterRecoil,

    maintainShooterRecoil,

    clearShooterRecoil,
} from "./src/combat/shooter-recoil.ts";

import {
    createWeaponInspectionSnapshot,
} from "./src/weapons/weapon-inspection.ts";

import {
    createIndividualRangedHudSnapshot,
} from "./src/weapons/individual-ranged-hud.ts";

import {
    RANGED_STATUS_EFFECT_CONFIG,

    processRangedStatusImpacts,

    type RangedStatusImpact,
} from "./src/combat/ranged-status-effects.ts";

import {
    getEquippedRangedWeapon,

    getEquippedRangedStatistics,

    clearEquippedRangedWeapon,

    createRangedEquipmentSnapshot,
} from "./src/weapons/ranged-equipment-state.ts";

import {
    synchronizeLivingDevelopmentRangedEquipment
} from "./src/weapons/ranged-death-cleanup.ts";

import {
    resolveEquippedWeaponResourceBonuses,
} from "./src/weapons/equipped-weapon-resource-bonuses.ts";

import {
    maintainMeleeStunState,

    processMeleeStunContacts,

    isPlayerStunned,

    isPlayerStunProtected,

    getRemainingStunTicks,

    getMeleeStunWindow,

    clearMeleeStunPlayer,

    createMeleeStunSnapshot,
} from "./src/combat/melee-stun-state.ts";

import {
    maintainMeleeSlowState,

    processMeleeSlowContacts,

    getSlowMovementMultiplier,

    isPlayerSlowed,

    isPlayerSlowProtected,

    getRemainingSlowTicks,

    getMeleeSlowWindow,

    clearMeleeSlowPlayer,

    createMeleeSlowSnapshot,
} from "./src/combat/melee-slow-state.ts";

import {
    collectMeleeStunContacts,
} from "./src/combat/melee-stun-contacts.ts";

import {
    synchronizePlayerStamina,

    createPlayerStaminaSnapshot,
} from "./src/players/player-stamina.ts";

import {
    getEquippedMeleeWeapon,
    getEquippedMeleeStatistics,
    clearEquippedMeleeWeapon,
} from "./src/weapons/melee-equipment-state.ts";

import {
    getLivingMeleePlayers,

    synchronizeLivingDevelopmentMeleeEquipment,
} from "./src/weapons/melee-death-cleanup.ts";

import {
    getDevelopmentWeaponPermissions
} from "./src/weapons/weapon-permissions.ts";

import {
    processManualRangedReloadPress,

    completeRangedReload

} from "./src/weapons/ranged-reload.ts";

import {
    synchronizeRangedAmmunition,

    synchronizeIndividualRangedAmmunition,

    clearPlayerRangedAmmunition,

    getPlayerRangedAmmunition,

    createRangedAmmunitionSnapshot

} from "./src/weapons/ranged-ammunition-state.ts";

import {
    getRangedWeaponDefinition,

    type RangedWeaponId
} from "./src/weapons/ranged-definitions.ts";

import {
    applyDebrisKnockback
} from "./src/combat/debris-knockback.ts";


import {
    createRangedBlockers,

    processDevelopmentRangedFire,

    hasRecentRangedShot,

    getRangedCooldownTicks,

    POTATO_PROJECTILE_CONFIG,

    getRangedProjectileProfile,

} from "./src/weapons/ranged-prototype.ts";


import {
    COLLISION_BITS,

    getPlayerCollisionFilter,

    synchronizePlayerCollisionFilter

} from "./src/physics/collision-filters.ts";

import {
    createEquippedMeleePoses
} from "./src/weapons/melee-equipment-render-state.ts";

import {
    synchronizeMeleePhysics,
    removeMeleeFixture
} from "./src/weapons/held-melee-physics.ts";

import type {
    MeleeWeaponId
} from "./src/weapons/melee-definitions.ts";

import {
    KNOCKBACK_CONFIG,
    applyZombieKnockback,
    calculatePlayerVelocityWithKnockback,
    advanceKnockback,
    clearPlayerKnockback,
    getKnockbackVelocity,
    createKnockbackSnapshot
} from "./src/combat/player-knockback.ts";

import {
    recordInfectionResults,
    createInfectionHistorySnapshot
} from "./src/combat/infection-history.ts";

import {
    applyInfectionContacts
} from "./src/combat/player-infection.ts";

import {
    getGameplayRules
} from "./src/game/gameplay-rules.ts";

import {
    collectPlayerContacts,
    collectInfectionContacts
} from "./src/players/player-contact.ts";

import {
    calculatePlayerMovementVelocity
} from "./src/players/player-movement.ts";

import {
    selectInitialCharacterType
} from "./src/players/faction-test-fixture.ts";

import {
    createEnvironmentPhysicsDiagnostics
} from "./src/environment/object-physics-diagnostics.ts";

import {
    createEnvironmentInteractionDiagnostics,

    createHiddenLootCoverageDiagnostics,
} from "./src/environment/environment-interaction-diagnostics.ts";

import {
    createSyncTestEnvironment,
    getSyncTestDefinition
} from "./src/environment/environment-sync-fixture.ts";

import {
    createEnvironmentRenderObjects
} from "./src/environment/object-render-state.ts";

import {
    createEnvironmentBodies
} from "./src/physics/object-physics.ts";


import {
    createHiddenItemSlots,
    updateHiddenItemCoverage
} from "./src/loot/hidden-item-slots.ts";

import { defineSim } from "@moddio/sim";
import { planck, pl } from "@moddio/sim/planck";

import {
    GAME_CONFIG
} from "./src/config/game-config";

import {
    createGameState,
    type GameState
} from "./src/game/game-state";

import {
    getFortressSpatialLayout,
} from "./src/world/fortress-layout-selector.ts";

import {
    createCharacterPlayerState,
    applyPlayerInput
} from "./src/players/player-state.ts";

import {
    getCharacterDefinition
} from "./src/players/character-registry.ts";

import {
    getCharacterFaction
} from "./src/players/character-type.ts";

import {
    findFreeSpawnSlot,
} from "./src/players/spawn-slots";

// Development-only controlled player death.
//
// Keep disabled during ordinary gameplay
// and all publicly accessible sessions.
const ENABLE_LIFECYCLE_DEATH_TEST = false;

/**
 * Development-only read-only lifecycle diagnostics.
 *
 * Independent of the controlled death-testing fixture.
 */
const ENABLE_LIFECYCLE_DIAGNOSTICS = false;

// Development-only multiplayer physics fixture.
// Keep disabled during normal Fortress gameplay.
const ENABLE_ENVIRONMENT_SYNC_TEST = true;

// Development-only environmental interaction diagnostics.
const ENABLE_ENVIRONMENT_INTERACTION_DIAGNOSTICS = true;

// Development-only human and zombie testing.
// Keep disabled during ordinary Fortress gameplay.
const ENABLE_FACTION_TEST = true;

// Temporary development-only knockback control.
const ENABLE_KNOCKBACK_TEST = false;

// Development-only held melee fixture.
const ENABLE_MELEE_TEST = false;

const ENABLE_RANDOMIZED_MELEE_TEST = true;

const ENABLE_MELEE_STUN_TEST = true;

const ENABLE_MELEE_SLOW_TEST = true;

const DEVELOPMENT_MELEE_HEIGHT_BONUS = 30;

const DEVELOPMENT_MELEE_WEAPON_ID:
    MeleeWeaponId = "katana";

// Development-only ranged weapon testing.
const ENABLE_RANGED_TEST = true;

const ENABLE_RANDOMIZED_RANGED_TEST = true;

const ENABLE_RANGED_STATUS_EFFECT_TEST = true;

const DEVELOPMENT_RANGED_WEAPON_ID:
    RangedWeaponId = "minigun";

/**
 * Resolve weapon permissions using
 * the current development settings.
 */
function resolveWeaponPermissions(
    gameplayRules:
        ReturnType<typeof getGameplayRules>
) {
    return getDevelopmentWeaponPermissions(
        gameplayRules,

        {
            meleeEnabled:
                ENABLE_MELEE_TEST,

            rangedEnabled:
                ENABLE_RANGED_TEST
        }
    );
}

const ACTIVE_FORTRESS_LAYOUT =
    getFortressSpatialLayout(
        GAME_CONFIG.world.initialMapId,
    );


const FORTRESS_COLLISIONS =
    ACTIVE_FORTRESS_LAYOUT.collisions;

const SCALE = GAME_CONFIG.world.physicsScale;

const MELEE_TEST_SETTINGS = {
    weaponId: DEVELOPMENT_MELEE_WEAPON_ID,

    heightBonus:
        DEVELOPMENT_MELEE_HEIGHT_BONUS,

    scale: SCALE,

    worldWidth:
        ACTIVE_FORTRESS_LAYOUT.world.width,

    worldHeight:
        ACTIVE_FORTRESS_LAYOUT.world.height,

    walls:
        FORTRESS_COLLISIONS,
    
    physicalFixture: true,
};

const TICK_RATE =
    GAME_CONFIG.simulation.tickRate;

const MAX_PLAYERS =
    GAME_CONFIG.simulation.maxPlayers;

const WORLD_WIDTH =
    ACTIVE_FORTRESS_LAYOUT.world.width / SCALE;


const WORLD_HEIGHT =
    ACTIVE_FORTRESS_LAYOUT.world.height / SCALE;

    /*
const PLAYER_SPEED =
    GAME_CONFIG.player.movementSpeed / SCALE;
*/

const SPAWN_SLOTS =
    ACTIVE_FORTRESS_LAYOUT.spawnSlots;

export default defineSim({
    name: GAME_CONFIG.identity.name,

    version: "64",

    tickRate: TICK_RATE,

    maxPlayers: MAX_PLAYERS,

    // Preserve the template's existing input format.
    input: {
        move: ["i8", "i8"],

        aim: "u16",

        mousePress: ["u8", "u8"],

        reloadPress: "u8",

        buttons: {
            flags: [
                "boost",
                "fire",
                "secondary"
            ]
        }
    },


    physics: planck({
        gravity: {
            x: 0,
            y: 0
        },

        canonicalEvery: 100
    }),

    /**
     * Initialize the Fortress world.
     */
    init(ctx): GameState {
        const world = ctx.physics;

        // Static outer world boundaries.
        const boundaries = world.createBody({
            type: "static"
        });

        const corners = [
            pl.Vec2(0, 0),

            pl.Vec2(
                WORLD_WIDTH,
                0
            ),

            pl.Vec2(
                WORLD_WIDTH,
                WORLD_HEIGHT
            ),

            pl.Vec2(
                0,
                WORLD_HEIGHT
            )
        ];

        for (let index = 0; index < 4; index++) {
            boundaries.createFixture(
                pl.Edge(
                    corners[index],
                    corners[(index + 1) % 4]
                ),
                {
                    friction: 0.2,
                    restitution: 0,

                    filterCategoryBits:
                        COLLISION_BITS.WALL,

                    filterMaskBits:
                        COLLISION_BITS.PLAYER |
                        COLLISION_BITS.ENVIRONMENT_OBJECT
                }
            );
        }

        // Static Fortress environmental collision body.
        // Static Fortress environmental collision body.
        const environment = world.createBody({
            type: "static"
        });

        for (const rectangle of FORTRESS_COLLISIONS) {
            // Convert world pixels into physics metres.
            const halfWidth =
                rectangle.width / (2 * SCALE);

            const halfHeight =
                rectangle.height / (2 * SCALE);

            const centerX =
                (rectangle.x + rectangle.width / 2) /
                SCALE;

            const centerY =
                (rectangle.y + rectangle.height / 2) /
                SCALE;

            environment.createFixture(
                pl.Box(
                    halfWidth,
                    halfHeight,
                    pl.Vec2(centerX, centerY),
                    0
                ),
                {
                    friction: 0,
                    restitution: 0,

                    filterCategoryBits:
                        COLLISION_BITS.WALL,

                    filterMaskBits:
                        COLLISION_BITS.PLAYER |
                        COLLISION_BITS.ENVIRONMENT_OBJECT
                }
            );
        }


        // NEW: Initialize authoritative game state.
        const state = createGameState(
            GAME_CONFIG.world.initialMapId
        );

        // Initialize optional synchronization fixture.
        if (ENABLE_ENVIRONMENT_SYNC_TEST) {
            state.environment = createSyncTestEnvironment(
                state.mapId,
                FORTRESS_COLLISIONS
            );

            createEnvironmentBodies(
                world,
                pl,
                state.environment,
                SCALE,
                getSyncTestDefinition
            );
        } else {
            createEnvironmentBodies(
                world,
                pl,
                state.environment,
                SCALE
            );
        }

        // Initialize potential hidden item locations.
        state.hiddenItemSlots = ENABLE_ENVIRONMENT_SYNC_TEST
            ? createHiddenItemSlots(
                state.environment,
                getSyncTestDefinition
            )
            : createHiddenItemSlots(
                state.environment
            );

        // Calculate initial physical coverage.
        if (Object.keys(state.hiddenItemSlots).length > 0) {
            updateHiddenItemCoverage(
                state.hiddenItemSlots,

                createEnvironmentRenderObjects(
                    state.environment,
                    world,
                    SCALE
                )
            );
        }
        return state;
    },

    /**
     * Create an authoritative player when
     * they join the multiplayer room.
     */
    join(state, id, ctx) {
        if (state.players[id]) {
            return;
        }

        const world = ctx.physics;

        const spawnSlot = findFreeSpawnSlot(
            Object.values(state.players),
            Math.min(
                MAX_PLAYERS,
                SPAWN_SLOTS.length
            )
        );

        if (spawnSlot === -1) {
            throw new Error(
                "No available Fortress spawn slots"
            );
        }

        const spawn = SPAWN_SLOTS[spawnSlot];

        // Resolve gameplay permissions for the current map.
        const gameplayRules = getGameplayRules(
            state.mapId,
            ENABLE_FACTION_TEST
        );


        // Determine the initial character type.
        const characterType = selectInitialCharacterType(
            spawnSlot,
            gameplayRules.allowZombieCharacters
        );

        const faction =
            getCharacterFaction(characterType);

        // Retrieve the shared character configuration.
        const definition =
            getCharacterDefinition(faction);

        // Convert the character's collision radius
        // from world pixels into physics metres.
        const radius =
            definition.collisionRadius / SCALE;

        const body = world.createBody({
            type: "dynamic",

            position: pl.Vec2(
                spawn.x / SCALE,
                spawn.y / SCALE
            ),

            fixedRotation: true,

            linearDamping: 0,

            bullet: false
        });

        body.createFixture(
            pl.Circle(radius),
            {
                density: definition.density,

                friction: 0.2,

                restitution: 0,

                ...getPlayerCollisionFilter(
                    faction,

                    resolveWeaponPermissions(
                        gameplayRules
                    ).meleeEnabled
                )
            }
        );

        // Initialize resources and faction using
        // the registered character definition.
        state.players[id] = createCharacterPlayerState(
            world.idOf(body),
            spawnSlot,
            characterType
        );

        // Resolve weapon permissions for
        // the newly joined player.
        const weaponPermissions =
            resolveWeaponPermissions(
                gameplayRules
            );

        // Legacy ranged ammunition initialization.
        //
        // Randomized ammunition is initialized during
        // the simulation step after equipment allocation.
        if (!ENABLE_RANDOMIZED_RANGED_TEST) {
            synchronizeRangedAmmunition(
                state.rangedAmmunition,

                state.players[id],

                weaponPermissions.rangedEnabled,

                DEVELOPMENT_RANGED_WEAPON_ID
            );
        }
    },

    /**
     * Clean up disconnected players.
     */
    leave(state, id, ctx) {
        const world =
            ctx.physics;

        disconnectPlayer(
            state,

            id,

            bodyId => {
                const body =
                    world.bodyOf(bodyId);

                // Tolerate a body that has
                // already been removed.
                if (!body) {
                    return;
                }

                // Remove any remaining held
                // melee weapon fixture.
                removeMeleeFixture(
                    body
                );

                // Destroy the player's physical
                // body, whether enabled or disabled.
                world.destroyBody(
                    body
                );
            }
        );
    },

    /**
     * Process synchronized player input.
     */
    onInput(state, id, input) {
        const player = state.players[id];

        if (!player || !player.alive) {
            return;
        }

        // Preserve the previous press sequence.
        const previousSecondaryPress =
            player.secondaryPress;

        // Apply ordinary synchronized input.
        applyPlayerInput(
            player,
            input
        );

        // Development-only controlled self-death.
        //
        // Reuses the synchronized secondary mouse
        // press sequence without introducing new
        // multiplayer input fields.
        if (
            ENABLE_LIFECYCLE_DEATH_TEST &&

            getGameplayRules(
                state.mapId,
                ENABLE_FACTION_TEST
            ).mode === "development-test" &&

            player.secondaryPress !==
                previousSecondaryPress
        ) {
            recordPlayerDeath(
                state,

                id
            );

            return;
        }

        // Resolve permissions for manual reloading.
        const reloadGameplayRules =
            getGameplayRules(
                state.mapId,

                ENABLE_FACTION_TEST
            );

        const weaponPermissions =
            resolveWeaponPermissions(
                reloadGameplayRules
            );

        // Process synchronized R-key requests.
        if (input.reloadPress !== undefined) {
            processManualRangedReloadPress(
                state.rangedAmmunition,

                state.rangedReloadPresses,

                player,

                input.reloadPress,

                state.tick,

                TICK_RATE,

                weaponPermissions.rangedEnabled
            );
        }

        if (
            !ENABLE_KNOCKBACK_TEST ||
            !player.alive ||
            player.faction !== "zombie"
        ) {
            return;
        }

        // Only trigger when a new right-click
        // sequence has been received.
        if (
            player.secondaryPress ===
            previousSecondaryPress
        ) {
            return;
        }

        const gameplayRules = getGameplayRules(
            state.mapId,
            ENABLE_FACTION_TEST
        );

        if (!gameplayRules.allowWeaponKnockback) {
            return;
        }

        // Convert the synchronized unsigned
        // 16-bit aiming direction to radians.
        const angle =
            player.aim *
            Math.PI * 2 /
            65536;

        applyZombieKnockback(
            state.knockbackEffects,

            player,

            Math.cos(angle),

            Math.sin(angle),

            KNOCKBACK_CONFIG.developmentSpeed,

            gameplayRules.allowWeaponKnockback
        );
    },


    /**
     * Advance the deterministic simulation.
     */
    step(state, ctx) {
        const world = ctx.physics;

        // Synchronize physical collision participation
        // before processing gameplay or physics.
        synchronizePlayerCollisionBodies(
            state.players,

            bodyId => world.bodyOf(bodyId)
        );

        // Remove temporary combat effects from
        // players who are no longer alive.
        clearDeadPlayerCombatEffects(
            state
        );

        const gameplayRules = getGameplayRules(
            state.mapId,
            ENABLE_FACTION_TEST
        );

        const meleeEquipmentEnabled =
            ENABLE_MELEE_TEST &&
            gameplayRules.mode === "development-test" &&
            gameplayRules.allowWeaponKnockback;

        synchronizeLivingDevelopmentMeleeEquipment(
            state.meleeEquipment,

            state.players,

            meleeEquipmentEnabled &&
                ENABLE_RANDOMIZED_MELEE_TEST,

            DEVELOPMENT_MELEE_WEAPON_ID
        );

        // Resolve deterministic melee stun permissions.
        const meleeStunEnabled =
            ENABLE_MELEE_STUN_TEST &&

            ENABLE_RANDOMIZED_MELEE_TEST &&

            meleeEquipmentEnabled;


        const meleeSlowEnabled =
            ENABLE_MELEE_SLOW_TEST &&

            ENABLE_RANDOMIZED_MELEE_TEST &&

            meleeEquipmentEnabled;

        const weaponPermissions =
            resolveWeaponPermissions(
                gameplayRules
            );

        // Maintain independent shooter recoil each tick.
        maintainShooterRecoil(
            state.shooterRecoil,

            state.players,

            weaponPermissions.rangedEnabled &&
                gameplayRules.allowWeaponKnockback,
        );

        // Resolve individual ranged equipment permissions.
        const rangedEquipmentEnabled =
            weaponPermissions.rangedEnabled &&

            ENABLE_RANDOMIZED_RANGED_TEST;

        // NEW: Resolve ranged status effect permissions.
        const rangedStatusEffectsEnabled =
            ENABLE_RANGED_STATUS_EFFECT_TEST &&

            rangedEquipmentEnabled;

        const weaponStunEnabled =
            meleeStunEnabled ||

            rangedStatusEffectsEnabled;

        // NEW: Slow effects can originate from
        // either melee or ranged weapons.
        const weaponSlowEnabled =
            meleeSlowEnabled ||

            rangedStatusEffectsEnabled;

        // Maintain stun windows originating from
        // either melee or ranged weapons.
        maintainMeleeStunState(
            state.meleeStun,

            state.players,

            state.tick,

            weaponStunEnabled,
        );

        // Maintain shared slow effect windows.
        maintainMeleeSlowState(
            state.meleeSlow,

            state.players,

            state.tick,

            weaponSlowEnabled
        );

        // NEW: Synchronize individual ranged equipment before
        // initializing or updating weapon ammunition.
        synchronizeLivingDevelopmentRangedEquipment(
            state,

            rangedEquipmentEnabled,

            DEVELOPMENT_RANGED_WEAPON_ID
        );

        // Maintain authoritative ammunition
        // for eligible ranged weapon owners.
        const rangedAmmunitionEnabled =
            weaponPermissions.rangedEnabled;

        for (
            const id of Object.keys(
                state.players,
            ).sort()
        ) {
            const player =
                state.players[id];

            // Dead players must not receive new
            // ammunition or complete pending reloads.
            if (!player.alive) {
                continue;
            }

            // Capture the previous ammunition configuration
            // before synchronizing the equipped weapon.
            const previousAmmunition =
                getPlayerRangedAmmunition(
                    state.rangedAmmunition,

                    player.body,
                );

            const previousWeaponId =
                previousAmmunition?.weaponId;

            const previousWeaponInstanceId =
                previousAmmunition?.weaponInstanceId;

            if (ENABLE_RANDOMIZED_RANGED_TEST) {
                // Retrieve the individual weapon.
                const equippedWeapon =
                    getEquippedRangedWeapon(
                        state.rangedEquipment,

                        id,
                    );

                // Initialize only when the individual
                // equipped weapon changes.
                synchronizeIndividualRangedAmmunition(
                    state.rangedAmmunition,

                    player,

                    rangedAmmunitionEnabled,

                    equippedWeapon,
                );
            } else {
                // Preserve compatibility with the
                // original base weapon fixture.
                const previousAmmunition =
                    getPlayerRangedAmmunition(
                        state.rangedAmmunition,

                        player.body,
                    );

                // Do not retain randomized ammunition
                // when returning to legacy testing.
                if (
                    previousAmmunition?.weaponInstanceId
                        !== undefined
                ) {
                    clearPlayerRangedAmmunition(
                        state.rangedAmmunition,

                        player.body,
                    );
                }

                synchronizeRangedAmmunition(
                    state.rangedAmmunition,

                    player,

                    rangedAmmunitionEnabled,

                    DEVELOPMENT_RANGED_WEAPON_ID,
                );
            }

            // Retrieve ammunition after synchronization.
            const ammunition =
                getPlayerRangedAmmunition(
                    state.rangedAmmunition,

                    player.body,
                );

            const currentWeaponId =
                ammunition?.weaponId;

            const currentWeaponInstanceId =
                ammunition?.weaponInstanceId;

            const weaponChanged =
                previousWeaponId !== currentWeaponId ||

                previousWeaponInstanceId !==
                    currentWeaponInstanceId;

            // A newly equipped weapon must not inherit
            // the previous weapon's firing deadline.
            if (weaponChanged) {
                delete state.rangedFireCooldowns[
                    player.body
                ];
            }

            // Preserve the existing reload lifecycle.
            if (ammunition) {
                completeRangedReload(
                    ammunition,

                    state.tick,
                );
            }
        }


        // Collect ranged status impacts for this tick.
        const rangedStatusImpacts: RangedStatusImpact[] = [];

        // Development ranged weapon processing.
        if (weaponPermissions.rangedEnabled) {
            const rangedEnvironmentObjects =
                createEnvironmentRenderObjects(
                    state.environment,
                    world,
                    SCALE
                );

            const rangedBlockers =
                createRangedBlockers(
                    FORTRESS_COLLISIONS,
                    rangedEnvironmentObjects
                );

            processDevelopmentRangedFire({
                players: state.players,

                world,

                cooldowns:
                    state.rangedFireCooldowns,

                consumedPresses:
                    state.rangedConsumedPresses,

                fireMode:
                    getRangedWeaponDefinition(
                        DEVELOPMENT_RANGED_WEAPON_ID
                    ).fireMode,

                weaponId:
                    DEVELOPMENT_RANGED_WEAPON_ID,

                projectiles:
                    state.rangedProjectiles,

                ammunition:
                    state.rangedAmmunition,

                getStatusEffects: ownerId => {
                    if (!rangedStatusEffectsEnabled) {
                        return undefined;
                    }

                    const weapon =
                        getEquippedRangedWeapon(
                            state.rangedEquipment,

                            ownerId,
                        );

                    const statistics =
                        getEquippedRangedStatistics(
                            state.rangedEquipment,

                            ownerId,
                        );

                    if (!weapon || !statistics) {
                        return undefined;
                    }

                    if (
                        statistics.stunChancePercent === 0 &&

                        statistics.slowChancePercent === 0
                    ) {
                        return undefined;
                    }

                    return {
                        instanceId:
                            weapon.instanceId,

                        seed:
                            weapon.seed,

                        stunChancePercent:
                            statistics.stunChancePercent,

                        stunDurationSeconds:
                            statistics.stunDurationSeconds,

                        slowChancePercent:
                            statistics.slowChancePercent,

                        slowDurationSeconds:
                            statistics.slowDurationSeconds,
                    };
                },

                onStatusImpact: impact => {
                    if (rangedStatusEffectsEnabled) {
                        rangedStatusImpacts.push(
                            impact,
                        );
                    }
                },

                automaticReload: true,

                recoilEnabled: true,

                accuracySpreadEnabled: true,

                tickRate:
                    TICK_RATE,

                knockbackEffects:
                    state.knockbackEffects,

                shooterRecoilEffects:
                    state.shooterRecoil,

                blockers:
                    rangedBlockers,

                applyDebrisKnockback: (
                    bodyId,
                    directionX,
                    directionY,
                    impulseStrength,
                    impactPoint
                ) => {
                    applyDebrisKnockback(
                        world.bodyOf(bodyId),

                        pl,

                        directionX,

                        directionY,

                        impulseStrength,

                        impactPoint
                            ? {
                                x: impactPoint.x / SCALE,

                                y: impactPoint.y / SCALE
                            }
                            : undefined
                    );
                },

                tick: state.tick,

                scale: SCALE,

                enabled: true,

                allowKnockback:
                    gameplayRules.allowWeaponKnockback
            });
        }

        const playerIds = Object.keys(
            state.players
        ).sort();

        for (const id of playerIds) {
            const player = state.players[id];

            const body = world.bodyOf(
                player.body
            );

            if (!body) {
                continue;
            }

            // Dead players cannot retain active
            // melee fixtures or perform movement.
            if (!player.alive) {
                removeMeleeFixture(
                    body
                );

                body.setLinearVelocity(
                    pl.Vec2(0, 0)
                );

                body.setAngularVelocity(0);

                continue;
            }

            // Synchronize the player's faction-based
            // collision permissions.
            synchronizePlayerCollisionFilter(
                body,

                player.faction,

                weaponPermissions.meleeEnabled &&
                    player.alive
            );

            const meleeStatistics =
                ENABLE_RANDOMIZED_MELEE_TEST
                    ? getEquippedMeleeStatistics(
                        state.meleeEquipment,
                        id
                    )
                    : undefined;

            const meleePhysicsEnabled =
                meleeEquipmentEnabled &&
                (
                    !ENABLE_RANDOMIZED_MELEE_TEST ||
                    meleeStatistics !== undefined
                );

            const meleeHeightBonus =
                ENABLE_RANDOMIZED_MELEE_TEST
                    ? meleeStatistics?.heightBonus ?? 0
                    : DEVELOPMENT_MELEE_HEIGHT_BONUS;

            // Resolve eligible randomized melee bonuses.
            const eligibleMeleeStatistics =
                weaponPermissions.meleeEnabled &&

                meleePhysicsEnabled &&

                ENABLE_RANDOMIZED_MELEE_TEST
                    ? meleeStatistics
                    : undefined;

            // Resolve eligible randomized ranged bonuses.
            const eligibleRangedStatistics =
                weaponPermissions.rangedEnabled &&

                ENABLE_RANDOMIZED_RANGED_TEST
                    ? getEquippedRangedStatistics(
                        state.rangedEquipment,

                        id,
                    )
                    : undefined;

            // Select exactly one equipped weapon's
            // movement and stamina bonuses.
            const weaponResourceBonuses =
                resolveEquippedWeaponResourceBonuses(
                    player,

                    eligibleMeleeStatistics,

                    eligibleRangedStatistics,
                );

            // Synchronize current stamina with the
            // player's effective stamina capacity.
            synchronizePlayerStamina(
                player,

                weaponResourceBonuses.staminaBonus
            );

            synchronizeMeleePhysics(
                body,

                pl,

                player,

                meleePhysicsEnabled,

                DEVELOPMENT_MELEE_WEAPON_ID,

                meleeHeightBonus,

                SCALE,

                TICK_RATE
            );


            // Resolve active deterministic stun effects.
            const stunned =
                weaponStunEnabled &&

                isPlayerStunned(
                    state.meleeStun,

                    id,

                    state.tick,
                );

            // Slow restricts voluntary movement only.
            const slowMultiplier =
                (
                    meleeSlowEnabled ||

                    rangedStatusEffectsEnabled
                )
                    ? getSlowMovementMultiplier(
                        state.meleeSlow,

                        id,

                        state.tick
                    )
                    : 1;

            // Stun takes priority over slow.
            const voluntaryMovementMultiplier =
                stunned
                    ? 0
                    : slowMultiplier;

            // Calculate ordinary movement, weapon speed
            // bonuses and external player knockback.
            const velocity =
                calculatePlayerVelocityWithKnockback(
                    player,

                    SCALE,

                    state.knockbackEffects,

                    gameplayRules.allowWeaponKnockback,

                    weaponResourceBonuses.speedBonus,

                    voluntaryMovementMultiplier,
                );


            // Retrieve independent shooter recoil.
            const recoil =
                weaponPermissions.rangedEnabled &&

                gameplayRules.allowWeaponKnockback &&

                player.faction === "human"

                    ? getShooterRecoilVelocity(
                        state.shooterRecoil,

                        player.body,
                    )

                    : {
                        x: 0,

                        y: 0,
                    };


            // Ordinary velocity is already expressed
            // in physics units per second.
            //
            // Recoil is stored in world units per second,
            // so convert it using the existing scale.
            body.setLinearVelocity(
                pl.Vec2(
                    velocity.x +
                        recoil.x / SCALE,

                    velocity.y +
                        recoil.y / SCALE,
                ),
            );

            }

            world.step(
                1 / TICK_RATE,
                8,
                3
            );


            // Decay temporary knockback after applying
            // the current tick's physical movement.
            advanceKnockback(
                state.knockbackEffects
            );

            // Decay shooter recoil only after this tick's
            // physical movement has been applied.
            advanceShooterRecoil(
                state.shooterRecoil,
            );

            // Resolve contact-based infection after physics.
            if (
                gameplayRules.allowInfectionContactDetection &&
                gameplayRules.allowInfection
            ) {
                // Dead players cannot participate
                // in infection contact processing.
                const livingInfectionPlayers =
                    getLivingInfectionPlayers(
                        state.players
                    );

                const playerContacts =
                    collectPlayerContacts(
                        livingInfectionPlayers,

                        world
                    );

                const infectionContacts =
                    collectInfectionContacts(
                        livingInfectionPlayers,

                        playerContacts,

                        gameplayRules.allowInfection
                    );

                const infectionResults =
                    applyInfectionContacts(
                        state.players,
                        infectionContacts,
                        state.mapId,
                        state.tick,
                        gameplayRules.allowInfection
                    );

                recordInfectionResults(
                    state.infectionHistory,
                    infectionResults
                );

                // Remove physical weapons from newly
                // infected humans.
                for (const result of infectionResults) {
                    const infectedPlayer =
                        state.players[result.humanId];

                    if (
                        !infectedPlayer ||
                        !infectedPlayer.alive
                    ) {
                        continue;
                    }

                    clearShooterRecoil(
                        state.shooterRecoil,

                        infectedPlayer.body,
                    );

                    clearEquippedMeleeWeapon(
                        state.meleeEquipment,
                        result.humanId
                    );

                    clearEquippedRangedWeapon(
                        state.rangedEquipment,

                        result.humanId
                    );

                    // Remove the previous human weapon stamina bonus
                    // and apply the newly infected character's capacity.
                    synchronizePlayerStamina(
                        infectedPlayer,

                        0
                    );

                    // Remove ranged weapon firing cooldown.
                    delete state.rangedFireCooldowns[
                        infectedPlayer.body
                    ];

                    delete state.rangedConsumedPresses[
                        infectedPlayer.body
                    ];

                    // Remove the newly infected player's ammunition.
                    clearPlayerRangedAmmunition(
                        state.rangedAmmunition,

                        infectedPlayer.body
                    );

                    const infectedBody =
                        world.bodyOf(
                            infectedPlayer.body
                        );

                    if (infectedBody) {
                        removeMeleeFixture(
                            infectedBody
                        );

                        synchronizePlayerCollisionFilter(
                            infectedBody,

                            infectedPlayer.faction,

                            weaponPermissions.meleeEnabled &&
                                infectedPlayer.alive
                        );
                    }
                }
            }
            
            // Collect actual physical weapon contacts
            // once for both temporary combat effects.
            const meleeEffectContacts =
                collectMeleeStunContacts(
                    state.players,

                    world,

                    state.meleeEquipment,

                    meleeStunEnabled ||
                    meleeSlowEnabled
                );

                // Process melee stun contacts only when
                // the melee stun fixture is enabled.
                if (meleeStunEnabled) {
                    processMeleeStunContacts(
                        state.meleeStun,

                        meleeEffectContacts,

                        state.players,

                        state.tick,

                        TICK_RATE,

                        true,
                    );
                } else {
                    // Clear melee contact tracking without
                    // deleting shared ranged effect windows.
                    state.meleeStun.activeContacts = [];
                }


                // Process melee slow contacts only when
                // the melee slow fixture is enabled.
                if (meleeSlowEnabled) {
                    processMeleeSlowContacts(
                        state.meleeSlow,

                        meleeEffectContacts,

                        state.players,

                        state.tick,

                        TICK_RATE,

                        true,
                    );
                } else {
                    state.meleeSlow.activeContacts = [];
                }


                // Process ranged projectile status effects
                // after physics and infection processing.
                processRangedStatusImpacts(
                    state.meleeStun,

                    state.meleeSlow,

                    rangedStatusImpacts,

                    state.players,

                    state.tick,

                    TICK_RATE,

                    rangedStatusEffectsEnabled,
                );

                // Ensure dead players cannot retain
                // effects generated during this tick.
                clearDeadPlayerCombatEffects(
                    state
                );

            
            // NEW: Recalculate hidden item coverage
            // using the latest authoritative transforms.
            if (Object.keys(state.hiddenItemSlots).length > 0) {
                const environmentObjects =
                    createEnvironmentRenderObjects(
                        state.environment,
                        world,
                        SCALE
                    );

                updateHiddenItemCoverage(
                    state.hiddenItemSlots,
                    environmentObjects
                );
            }
            state.tick++;
    },

    /**
     * Local player prediction fingerprint.
     */
    fingerprint(state, id, { physics }) {
        const player = state.players[id];

        const body =
            player &&
            physics.bodyOf(player.body);

        if (!body) {
            return "none";
        }

        const lifecycleFingerprint =
            createPlayerLifecycleFingerprint(
                state,

                id,

                getPlayerCollisionBodyEnabled(body)
            );

        const equippedMelee =
            getEquippedMeleeWeapon(
                state.meleeEquipment,
                id
            );

        const equippedRanged =
            getEquippedRangedWeapon(
                state.rangedEquipment,

                id
            );

        const position = body.getPosition();
        const velocity = body.getLinearVelocity();

        const knockback =
            getKnockbackVelocity(
                state.knockbackEffects,
                player.body
            );

        // NEW: Retrieve independent shooter recoil.
        const shooterRecoil =
            getShooterRecoilVelocity(
                state.shooterRecoil,

                player.body,
            );

        const ammunition =
            getPlayerRangedAmmunition(
                state.rangedAmmunition,

                player.body,
            );

        // NEW: Retrieve individual ranged statistics.
        const statistics =
            getEquippedRangedStatistics(
                state.rangedEquipment,

                id,
            );

        return [
            Math.round(position.x * 100),
            Math.round(position.y * 100),
            Math.round(velocity.x * 100),
            Math.round(velocity.y * 100),

            Math.round(
                body.getAngle() * 1000
            ),

            Math.round(
                body.getAngularVelocity() * 1000
            ),

            player.aim,

            Number(player.fireHeld),
            Number(player.secondaryHeld),

            player.firePress,
            player.secondaryPress,

            // Faction and gameplay resource state.
            player.faction,
            player.characterType,
            player.health,
            player.stamina,
            Number(player.alive),

            // Deterministic player lifecycle state.
            lifecycleFingerprint,

            knockback.x,
            knockback.y,

            // NEW: Independent shooter recoil fingerprint.
            shooterRecoil.x,
            shooterRecoil.y,

            state.rangedFireCooldowns[player.body] ?? 0,


            state.rangedConsumedPresses[player.body] ?? 0,

            state.rangedReloadPresses[player.body] ?? 0,

            // Authoritative ammunition fingerprint.
            ammunition?.weaponId ?? "none",

            ammunition?.weaponInstanceId ?? 0,

            ammunition?.instanceStartingReserveAmmo ?? 0,

            ammunition?.instanceReloadSeconds ?? 0,

            ammunition?.instanceFireIntervalMs ?? 0,

            ammunition?.instanceRange ?? 0,

            ammunition?.instanceKnockbackSpeed ?? 0,

            ammunition?.instanceRecoilSpeed ?? 0,

            ammunition?.magazineCapacity ?? 0,

            ammunition?.loadedAmmo ?? 0,

            ammunition?.reserveAmmo ?? 0,

            ammunition?.reloadStartedTick ?? -1,

            ammunition?.reloadUntilTick ?? -1,

            JSON.stringify(
                state.rangedProjectiles.active
                    .filter(
                        projectile =>
                            projectile.ownerId === id
                    )
                    .map(projectile => [
                        projectile.id,

                        projectile.x,

                        projectile.y,

                        projectile.remainingRange,

                        projectile.angle,

                        projectile.speed,

                        projectile.bounceUntilTick ?? null,

                        projectile.impact.knockbackSpeed,

                        projectile.impact.debrisImpulse,

                        projectile.statusEffects?.instanceId ?? 0,

                        projectile.statusEffects?.seed ?? 0,

                        projectile.statusEffects?.stunChancePercent ?? 0,

                        projectile.statusEffects?.stunDurationSeconds ?? 0,

                        projectile.statusEffects?.slowChancePercent ?? 0,

                        projectile.statusEffects?.slowDurationSeconds ?? 0,
                    ])
            ),

            // Individual melee equipment fingerprint.
            JSON.stringify([
                state.meleeEquipment.nextInstanceId,

                equippedMelee?.instanceId ?? null,

                equippedMelee?.generationVersion ?? null,

                equippedMelee?.weaponId ?? null,

                equippedMelee?.rarity ?? null,

                equippedMelee?.seed ?? null,

                equippedMelee?.modifiers.map(
                    modifier => [
                        modifier.modifierId,
                        modifier.scaledValue
                    ]
                ) ?? []
            ]),

            // Individual ranged equipment fingerprint.
            JSON.stringify([
                equippedRanged?.instanceId ?? null,

                equippedRanged?.generationVersion ?? null,

                equippedRanged?.weaponId ?? null,

                equippedRanged?.rarity ?? null,

                equippedRanged?.seed ?? null,

                equippedRanged?.modifiers.map(
                    modifier => [
                        modifier.modifierId,

                        modifier.scaledValue
                    ]
                ) ?? []
            ]),

            JSON.stringify(
                createMeleeStunSnapshot(
                    state.meleeStun
                )
            ),

            JSON.stringify(
                createMeleeSlowSnapshot(
                    state.meleeSlow
                )
            ),

            ].join(",");

    },

    /**
     * Serializable data for the browser renderer.
     *
     * Physics positions remain in metres.
     */
    render(state, { physics: world }) {
        const bodies: {
            id: number;
            x: number;
            y: number;
            a: number;
        }[] = [];

        const playerIds = Object.keys(
            state.players
        ).sort();

        for (const id of playerIds) {
            const player = state.players[id];

            const body = world.bodyOf(
                player.body
            );

            if (!body) {
                continue;
            }

            const position = body.getPosition();

            bodies.push({
                id: player.body,

                x: position.x,
                y: position.y,

                a: body.getAngle()
            });
        }

        // Resolve which player bodies should display
        // ordinary character visuals.
        const visiblePlayerBodyIds =
            createVisiblePlayerBodyIds(
                state.players,

                bodies
            );

        // Automatic respawning has not yet been integrated.
        const respawnAllowed = false;

        // Development-only synchronized lifecycle
        // diagnostics for multiplayer verification.
        const lifecycleDiagnostics =
            (
                ENABLE_LIFECYCLE_DIAGNOSTICS ||

                ENABLE_LIFECYCLE_DEATH_TEST
            )

                ? {
                    tick: state.tick,

                    respawnAllowed,

                    deathHistory:
                        state.deathHistory.map(
                            event => ({ ...event })
                        ),

                    deathBodyPresence: state.deathHistory.map(
                        event => ({
                            playerId: event.playerId,

                            bodyId: event.bodyId,

                            bodyPresent:
                                world.bodyOf(event.bodyId) != null
                        })
                    ),

                    visiblePlayerBodyIds:
                        [...visiblePlayerBodyIds],

                    players: Object.fromEntries(
                        playerIds.map(id => {
                            const player =
                                state.players[id];

                            const body =
                                world.bodyOf(
                                    player.body
                                );

                            const position =
                                body?.getPosition();

                            return [
                                id,

                                {
                                    bodyId:
                                        player.body,

                                    spawnSlot:
                                        player.spawnSlot,

                                    faction:
                                        player.faction,

                                    characterType:
                                        player.characterType,

                                    alive:
                                        player.alive,

                                    respawnEligible:
                                        canPlayerRespawn(
                                            player,

                                            respawnAllowed
                                        ),

                                    health:
                                        player.health,

                                    stamina:
                                        player.stamina,

                                    bodyPresent:
                                        body !== undefined &&
                                        body !== null,

                                    bodyEnabled:
                                        getPlayerCollisionBodyEnabled(
                                            body
                                        ),

                                    position:
                                        position
                                            ? {
                                                x:
                                                    position.x * SCALE,

                                                y:
                                                    position.y * SCALE
                                            }
                                            : null,

                                    move:
                                        [...player.move],

                                    fireHeld:
                                        player.fireHeld,

                                    secondaryHeld:
                                        player.secondaryHeld,

                                    meleeEquipped:
                                        Boolean(
                                            getEquippedMeleeWeapon(
                                                state.meleeEquipment,
                                                id
                                            )
                                        ),

                                    rangedEquipped:
                                        Boolean(
                                            getEquippedRangedWeapon(
                                                state.rangedEquipment,
                                                id
                                            )
                                        ),

                                    ammunitionPresent:
                                        Boolean(
                                            getPlayerRangedAmmunition(
                                                state.rangedAmmunition,
                                                player.body
                                            )
                                        ),

                                    knockback:
                                        getKnockbackVelocity(
                                            state.knockbackEffects,
                                            player.body
                                        ),

                                    shooterRecoil:
                                        getShooterRecoilVelocity(
                                            state.shooterRecoil,
                                            player.body
                                        ),

                                    stunned:
                                        isPlayerStunned(
                                            state.meleeStun,
                                            id,
                                            state.tick
                                        ),

                                    slowed:
                                        isPlayerSlowed(
                                            state.meleeSlow,
                                            id,
                                            state.tick
                                        )
                                }
                            ] as const;
                        })
                    )
                }

                : null;

        const environmentObjects =
            createEnvironmentRenderObjects(
                state.environment,
                world,
                SCALE
            );

        // Only export detailed physics measurements
        // when the development fixture is enabled.
        const environmentPhysicsDiagnostics =
            ENABLE_ENVIRONMENT_SYNC_TEST
                ? createEnvironmentPhysicsDiagnostics(
                    state.environment,

                    environmentObjects,

                    world,

                    SCALE,

                    getSyncTestDefinition
                )
                : [];

        const gameplayRules = getGameplayRules(
            state.mapId,
            ENABLE_FACTION_TEST
        );

        const environmentInteractionDiagnosticsEnabled =
            ENABLE_ENVIRONMENT_INTERACTION_DIAGNOSTICS &&

            ENABLE_ENVIRONMENT_SYNC_TEST &&

            gameplayRules.mode ===
                "development-test";

        const environmentInteractionDiagnostics =
            environmentInteractionDiagnosticsEnabled
                ? createEnvironmentInteractionDiagnostics(
                    environmentObjects,

                    world,

                    SCALE,
                )
                : [];

        const hiddenLootCoverageDiagnostics =
            environmentInteractionDiagnosticsEnabled
                ? createHiddenLootCoverageDiagnostics(
                    state.hiddenItemSlots,

                    environmentObjects,
                )
                : [];

        const weaponPermissions =
            resolveWeaponPermissions(
                gameplayRules
            );

        const livingInfectionPlayers =
            getLivingInfectionPlayers(
                state.players
            );

        const playerContacts =
            gameplayRules.allowInfectionContactDetection
                ? collectPlayerContacts(
                    livingInfectionPlayers,
                    world
                )
                : [];

        const infectionContacts =
            collectInfectionContacts(
                livingInfectionPlayers,
                playerContacts,
                gameplayRules.allowInfectionContactDetection
            );

            const meleeRenderEnabled =
                ENABLE_MELEE_TEST &&
                gameplayRules.mode === "development-test" &&
                gameplayRules.allowWeaponKnockback;

            const heldMeleePoses =
                createEquippedMeleePoses(
                    getLivingMeleePlayers(
                        state.players
                    ),

                    world,

                    state.meleeEquipment,

                    {
                        ...MELEE_TEST_SETTINGS,

                        enabled: meleeRenderEnabled,
                    },

                    ENABLE_RANDOMIZED_MELEE_TEST
                );
            
            // Derive synchronized stamina statistics
            // without modifying authoritative state.
            const playerStamina =
                Object.fromEntries(
                    playerIds.map(id => {
                        const player =
                            state.players[id];

                        const meleeStatistics =
                            weaponPermissions.meleeEnabled &&

                            meleeRenderEnabled &&

                            ENABLE_RANDOMIZED_MELEE_TEST
                                ? getEquippedMeleeStatistics(
                                    state.meleeEquipment,

                                    id,
                                )
                                : undefined;

                        const rangedStatistics =
                            weaponPermissions.rangedEnabled &&

                            ENABLE_RANDOMIZED_RANGED_TEST
                                ? getEquippedRangedStatistics(
                                    state.rangedEquipment,

                                    id,
                                )
                                : undefined;

                        const bonuses =
                            resolveEquippedWeaponResourceBonuses(
                                player,

                                meleeStatistics,

                                rangedStatistics,
                            );

                        return [
                            id,

                            createPlayerStaminaSnapshot(
                                player,

                                bonuses.staminaBonus,
                            ),
                        ];
                    }),
                );

            
            // Serializable stun information for rendering.
            const playerStun =
                Object.fromEntries(
                    playerIds.map(id => {
                        const window =
                            getMeleeStunWindow(
                                state.meleeStun,

                                id
                            );

                        const remainingTicks =
                            getRemainingStunTicks(
                                state.meleeStun,

                                id,

                                state.tick
                            );

                        const stunned =
                            isPlayerStunned(
                                state.meleeStun,

                                id,

                                state.tick
                            );

                        const protectedFromStun =
                            isPlayerStunProtected(
                                state.meleeStun,

                                id,

                                state.tick
                            );

                        return [
                            id,

                            {
                                stunned,

                                remainingTicks,

                                remainingSeconds:
                                    remainingTicks /
                                    TICK_RATE,

                                immune:
                                    protectedFromStun &&
                                    !stunned,

                                untilTick:
                                    window?.untilTick ?? null,

                                immuneUntilTick:
                                    window?.immuneUntilTick ?? null,
                            }
                        ];
                    })
                );

            const playerSlow =
                Object.fromEntries(
                    playerIds.map(id => {
                        const window =
                            getMeleeSlowWindow(
                                state.meleeSlow,

                                id
                            );

                        const slowed =
                            isPlayerSlowed(
                                state.meleeSlow,

                                id,

                                state.tick
                            );

                        const remainingTicks =
                            getRemainingSlowTicks(
                                state.meleeSlow,

                                id,

                                state.tick
                            );

                        const protectedFromSlow =
                            isPlayerSlowProtected(
                                state.meleeSlow,

                                id,

                                state.tick
                            );

                        return [
                            id,

                            {
                                slowed,

                                movementMultiplier:
                                    getSlowMovementMultiplier(
                                        state.meleeSlow,

                                        id,

                                        state.tick
                                    ),

                                remainingTicks,

                                remainingSeconds:
                                    remainingTicks /
                                    TICK_RATE,

                                immune:
                                    protectedFromSlow &&
                                    !slowed,

                                untilTick:
                                    window?.untilTick ?? null,

                                immuneUntilTick:
                                    window?.immuneUntilTick ?? null,
                            }
                        ];
                    })
                );

            const collisionFilterDiagnostics = ENABLE_MELEE_TEST
                ? [
                    ...Object.entries(state.players).map(
                        ([id, player]) => ({
                            id,
                            bodyId: player.body
                        })
                    ),

                    ...environmentObjects.map(object => ({
                        id: object.id,
                        bodyId: object.bodyId
                    }))
                ].map(entry => {
                    const body = world.bodyOf(entry.bodyId);

                    const fixtures = [];

                    if (body) {
                        let fixture = body.getFixtureList();

                        while (fixture) {
                            fixtures.push({
                                shape:
                                    fixture.getShape().getType(),

                                category:
                                    fixture.getFilterCategoryBits(),

                                mask:
                                    fixture.getFilterMaskBits(),

                                sensor:
                                    fixture.isSensor(),

                                density:
                                    fixture.getDensity()
                            });

                            fixture = fixture.getNext();
                        }
                    }

                    return {
                        ...entry,
                        fixtures
                    };
                })
            : [];

            const individualRangedHudEnabled =
                ENABLE_RANDOMIZED_RANGED_TEST &&
                weaponPermissions.rangedEnabled;


            const individualRangedHud =
                Object.fromEntries(
                    playerIds.map(id => {
                        const player =
                            state.players[id];

                        const weapon =
                            getEquippedRangedWeapon(
                                state.rangedEquipment,

                                id,
                            );

                        const ammunition =
                            getPlayerRangedAmmunition(
                                state.rangedAmmunition,

                                player.body,
                            );

                        const snapshot =
                            createIndividualRangedHudSnapshot(
                                player,

                                weapon,

                                ammunition,

                                state.tick,

                                TICK_RATE,

                                individualRangedHudEnabled,
                            );

                        return [
                            id,

                            snapshot,
                        ] as const;
                    }),
                );
            
            const weaponInspection =
                Object.fromEntries(
                    playerIds.map(id => {
                        const player =
                            state.players[id];

                        if (
                            !player.alive ||

                            player.faction !== "human"
                        ) {
                            return [
                                id,

                                null,
                            ] as const;
                        }

                        const meleeWeapon =
                            weaponPermissions.meleeEnabled &&

                            meleeRenderEnabled &&

                            ENABLE_RANDOMIZED_MELEE_TEST

                                ? getEquippedMeleeWeapon(
                                    state.meleeEquipment,

                                    id,
                                )

                                : undefined;

                        const rangedWeapon =
                            weaponPermissions.rangedEnabled &&

                            ENABLE_RANDOMIZED_RANGED_TEST

                                ? getEquippedRangedWeapon(
                                    state.rangedEquipment,

                                    id,
                                )

                                : undefined;

                        // Do not display ambiguous equipment
                        // if both fixtures are somehow active.
                        if (meleeWeapon && rangedWeapon) {
                            return [
                                id,

                                null,
                            ] as const;
                        }

                        const weapon =
                            meleeWeapon ?? rangedWeapon;

                        return [
                            id,

                            weapon
                                ? createWeaponInspectionSnapshot(
                                    weapon,
                                )

                                : null,
                        ] as const;
                    }),
                );


        return {
            rangedAmmunition:
                createRangedAmmunitionSnapshot(
                    state.rangedAmmunition
                ),

            rangedEquipment:
                createRangedEquipmentSnapshot(
                    state.rangedEquipment
                ),
            
            individualRangedHud,

            weaponInspection,

            individualRangedHudEnabled:
                ENABLE_RANDOMIZED_RANGED_TEST,

            rangedDebug: {
                enabled: ENABLE_RANGED_TEST,

                meleeEnabled: ENABLE_MELEE_TEST,

                gameplayMode: gameplayRules.mode,

                allowKnockback:
                    gameplayRules.allowWeaponKnockback,

                canProcessRangedFire:
                    weaponPermissions.rangedEnabled,

                cooldowns: {
                    ...state.rangedFireCooldowns
                },

                magazineReloadRemainingTicks:
                    Object.fromEntries(
                        Object.entries(state.players).map(
                            ([id, player]) => [
                                id,

                                Math.max(
                                    0,

                                    (
                                        state.rangedAmmunition[
                                            player.body
                                        ]?.reloadUntilTick ??
                                        state.tick
                                    ) - state.tick
                                )
                            ]
                        )
                    ),

                reloadRemainingTicks: Object.fromEntries(
                    Object.entries(state.players).map(
                        ([id, player]) => [
                            id,

                            Math.max(
                                0,

                                Math.ceil(
                                    (
                                        state.rangedFireCooldowns[
                                            player.body
                                        ] ?? 0
                                    ) - state.tick
                                )
                            )
                        ]
                    )
                ),

                individualAmmunition:
                    Object.fromEntries(
                        playerIds.map(id => {
                            const player =
                                state.players[id];

                            const weapon =
                                getEquippedRangedWeapon(
                                    state.rangedEquipment,

                                    id,
                                );

                            const ammunition =
                                getPlayerRangedAmmunition(
                                    state.rangedAmmunition,

                                    player.body,
                                );

                            // NEW: Retrieve individual ranged statistics.
                            const statistics =
                                getEquippedRangedStatistics(
                                    state.rangedEquipment,

                                    id,
                                );

                            return [
                                id,

                                {
                                    weaponInstanceId:
                                        weapon?.instanceId ?? null,

                                    ammunitionInstanceId:
                                        ammunition?.weaponInstanceId ?? null,

                                    rarity:
                                        weapon?.rarity ?? null,

                                    seed:
                                        weapon?.seed ?? null,

                                    magazineCapacity:
                                        ammunition?.magazineCapacity ?? 0,

                                    loadedAmmo:
                                        ammunition?.loadedAmmo ?? 0,

                                    reserveAmmo:
                                        ammunition?.reserveAmmo ?? 0,

                                    startingReserveAmmo:
                                        ammunition?.instanceStartingReserveAmmo ?? 0,

                                    reloadSeconds:
                                        ammunition?.instanceReloadSeconds ?? null,

                                    // NEW: Individual firing interval.
                                    fireIntervalMs:
                                        ammunition?.instanceFireIntervalMs ?? null,

                                    // NEW: Individual theoretical firing rate.
                                    fireRateRoundsPerSecond:
                                        ammunition?.instanceFireIntervalMs
                                            ? 1000 /
                                                ammunition.instanceFireIntervalMs
                                            : null,

                                    // NEW: Rounded individual firing cooldown.
                                    fireCooldownTicks:
                                        ammunition
                                            ? getRangedCooldownTicks(
                                                ammunition.weaponId,

                                                TICK_RATE,

                                                ammunition.instanceFireIntervalMs,
                                            )
                                            : null,

                                    // NEW: Authoritative next firing deadline.
                                    nextFireTick:
                                        state.rangedFireCooldowns[player.body] ??
                                            null,

                                    // NEW: Remaining firing cooldown.
                                    fireCooldownRemainingTicks:
                                        Math.max(
                                            0,

                                            (
                                                state.rangedFireCooldowns[player.body] ??
                                                state.tick
                                            ) - state.tick,
                                        ),

                                    reloadStartedTick:
                                        ammunition?.reloadStartedTick ?? null,

                                    reloadUntilTick:
                                        ammunition?.reloadUntilTick ?? null,

                                    reloadRemainingTicks:
                                        Math.max(
                                            0,

                                            (
                                                ammunition?.reloadUntilTick ??
                                                state.tick
                                            ) - state.tick,
                                        ),

                                    projectileRange:
                                        ammunition?.instanceRange ?? null,

                                    knockbackSpeed:
                                        ammunition?.instanceKnockbackSpeed ?? null,

                                    recoilSpeed:
                                        ammunition?.instanceRecoilSpeed ?? null,

                                    stunChancePercent:
                                        statistics?.stunChancePercent ?? 0,

                                    stunDurationSeconds:
                                        statistics?.stunDurationSeconds ?? 0,

                                    slowChancePercent:
                                        statistics?.slowChancePercent ?? 0,

                                    slowDurationSeconds:
                                        statistics?.slowDurationSeconds ?? 0,

                                    stunRecoverySeconds:
                                        RANGED_STATUS_EFFECT_CONFIG
                                            .stun.recoverySeconds,

                                    slowRecoverySeconds:
                                        RANGED_STATUS_EFFECT_CONFIG
                                            .slow.recoverySeconds,
                                }
                            ];
                        })
                    ),
            },

            mapId: state.mapId,

            tick: state.tick,

            players: state.players,

            bodies,

            visiblePlayerBodyIds,

            lifecycleDiagnostics,

            environmentObjects,

            environmentPhysicsDiagnostics,

            environmentInteractionDiagnostics,

            hiddenLootCoverageDiagnostics,

            gameplayMode: gameplayRules.mode,

            playerContacts,

            infectionContacts,

            infectionHistory:
                createInfectionHistorySnapshot(
                    state.infectionHistory
                ),

            knockbackEffects:
                createKnockbackSnapshot(
                    state.knockbackEffects
                ),

            // NEW: Independent shooter recoil diagnostics.
            shooterRecoilDebug:
                Object.fromEntries(
                    playerIds.map(id => [
                        id,

                        getShooterRecoilVelocity(
                            state.shooterRecoil,

                            state.players[id].body,
                        ),
                    ]),
                ),

            heldMeleePoses,

            playerStamina,

            playerStun,

            playerSlow,

            meleeMovementDebug:
                Object.fromEntries(
                    playerIds.map(id => {
                        const player =
                            state.players[id];

                        const equippedWeapon =
                            getEquippedMeleeWeapon(
                                state.meleeEquipment,

                                id
                            );

                        const statistics =
                            getEquippedMeleeStatistics(
                                state.meleeEquipment,
                                id
                            );

                        const speedBonus =
                            ENABLE_RANDOMIZED_MELEE_TEST &&
                            ENABLE_MELEE_TEST &&
                            gameplayRules.mode ===
                                "development-test" &&
                            gameplayRules.allowWeaponKnockback &&
                            player.alive &&
                            player.faction === "human"
                                ? statistics?.speedBonus ?? 0
                                : 0;

                        const requestedVelocity =
                            calculatePlayerMovementVelocity(
                                player,

                                SCALE,

                                speedBonus
                            );

                        return [
                            id,

                            {
                                instanceId:
                                    statistics?.instanceId ?? null,

                                generationVersion:
                                    equippedWeapon?.generationVersion ?? null,

                                weaponId:
                                    equippedWeapon?.weaponId ?? null,

                                seed:
                                    equippedWeapon?.seed ?? null,

                                modifiers:
                                    equippedWeapon?.modifiers.map(
                                        modifier => ({
                                            modifierId:
                                                modifier.modifierId,

                                            scaledValue:
                                                modifier.scaledValue,
                                        })
                                    ) ?? [],

                                rarity:
                                    statistics?.rarity ?? null,

                                requestedVelocity,

                                requestedSpeed:
                                    Math.hypot(
                                        requestedVelocity.x,

                                        requestedVelocity.y
                                    ) * SCALE,

                                heightBonus:
                                    statistics?.heightBonus ?? 0,

                                stunChancePercent:
                                    statistics?.stunChancePercent ?? 0,

                                stunDurationSeconds:
                                    statistics?.stunDurationSeconds ?? 0,

                                slowChancePercent:
                                    statistics?.slowChancePercent ?? 0,

                                slowDurationSeconds:
                                    statistics?.slowDurationSeconds ?? 0,

                                speedBonus:
                                    statistics?.speedBonus ?? 0,

                                staminaBonus:
                                    statistics?.staminaBonus ?? 0,

                                stamina:
                                    createPlayerStaminaSnapshot(
                                        player,

                                        weaponPermissions.rangedEnabled &&
                                        ENABLE_RANDOMIZED_RANGED_TEST &&
                                        player.alive &&
                                        player.faction === "human"
                                            ? statistics?.staminaBonus ?? 0
                                            : 0,
                                    ),
                            }
                        ];
                    })
                ),

            collisionFilterDiagnostics,

            developmentRangedWeaponId:
                weaponPermissions.rangedEnabled
                    ? DEVELOPMENT_RANGED_WEAPON_ID
                    : null,

            rangedProjectiles:
                state.rangedProjectiles.active.map(
                    projectile => ({
                        id: projectile.id,

                        weaponId: projectile.weaponId,

                        x: projectile.x,

                        y: projectile.y,

                        angle: projectile.angle,

                        diameter:
                            getRangedProjectileProfile(
                                projectile.weaponId
                            ).visualDiameter,

                        bouncing:
                            projectile.bounceUntilTick !==
                            undefined,

                        bounceRemainingTicks:
                            projectile.bounceUntilTick === undefined
                                ? 0
                                : Math.max(
                                    0,

                                    projectile.bounceUntilTick -
                                    state.tick
                                ),
                        
                        remainingRange:
                            projectile.remainingRange,

                        knockbackSpeed:
                            projectile.impact.knockbackSpeed,

                        debrisImpulse:
                            projectile.impact.debrisImpulse,
                    })
                ),

            // Identify players displaying a muzzle flash.
            rangedMuzzleFlashBodyIds:
                weaponPermissions.rangedEnabled

                    ? playerIds
                        .filter(id => {
                            const player =
                                state.players[id];

                            return (
                                player.alive &&
                                player.faction === "human" &&
                                hasRecentRangedShot(
                                    state.rangedFireCooldowns,

                                    player.body,

                                    state.tick,

                                    DEVELOPMENT_RANGED_WEAPON_ID,

                                    TICK_RATE,

                                    state.rangedAmmunition[player.body]
                                        ?.instanceFireIntervalMs
                                )
                            );
                        })
                        .map(id => state.players[id].body)

                    : [],
            
        };

    }
});
