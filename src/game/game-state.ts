import {
    createDeathHistory,
    type DeathHistory
} from "../players/death-history.ts";

import {
    createShooterRecoilState,

    type ShooterRecoilState,
} from "../combat/shooter-recoil.ts";

import {
    createRangedEquipmentState,

    type RangedEquipmentState,
} from "../weapons/ranged-equipment-state.ts";

import {
    createMeleeSlowState,

    type MeleeSlowState,
} from "../combat/melee-slow-state.ts";

import {
    createMeleeStunState,

    type MeleeStunState,
} from "../combat/melee-stun-state.ts";

import {
    createMeleeEquipmentState,
    type MeleeEquipmentState,
} from "../weapons/melee-equipment-state.ts";

import type {
    RangedReloadPressState
} from "../weapons/ranged-reload.ts";

import {
    createRangedAmmunitionState,

    type RangedAmmunitionState

} from "../weapons/ranged-ammunition-state.ts";

import {
    createInfectionHistory,
    type InfectionHistory
} from "../combat/infection-history.ts";

import {
    createKnockbackState,
    type KnockbackState
} from "../combat/player-knockback.ts";

import {
    createRangedFireState,
    createRangedProjectileState,

    type RangedFireState,
    type RangedProjectileState
} from "../weapons/ranged-prototype.ts";

import type {
    HiddenItemSlots
} from "../loot/hidden-item-slots.ts";

import {
    createEnvironmentState
} from "../environment/object-state.ts";

import type {
    EnvironmentState
} from "../environment/object-state.ts";

import type {
    PlayerState
} from "../players/player-state";

export interface GameState {
    mapId: string;
    tick: number;
    players: Record<string, PlayerState>;
    deathHistory: DeathHistory;
    environment: EnvironmentState;
    hiddenItemSlots: HiddenItemSlots;
    infectionHistory: InfectionHistory;
    knockbackEffects: KnockbackState;
    shooterRecoil: ShooterRecoilState;
    rangedFireCooldowns: RangedFireState;
    // Last processed mouse-down sequence per player body.
    rangedConsumedPresses: Record<number, number>;
    rangedProjectiles: RangedProjectileState;
    rangedAmmunition: RangedAmmunitionState;
    rangedReloadPresses: RangedReloadPressState;
    meleeEquipment: MeleeEquipmentState;
    rangedEquipment: RangedEquipmentState;
    meleeStun: MeleeStunState;
    meleeSlow: MeleeSlowState;
}

export function createGameState(
    mapId: string
): GameState {
    return {
        mapId,
        tick: 0,
        players: {},
        deathHistory: createDeathHistory(),
        environment: createEnvironmentState(mapId),
        hiddenItemSlots: {},
        infectionHistory: createInfectionHistory(),
        knockbackEffects: createKnockbackState(),
        shooterRecoil: createShooterRecoilState(),
        rangedFireCooldowns: createRangedFireState(),
        rangedConsumedPresses: {},
        rangedProjectiles: createRangedProjectileState(),
        rangedAmmunition: createRangedAmmunitionState(),
        rangedReloadPresses: {},
        meleeEquipment: createMeleeEquipmentState(),
        rangedEquipment: createRangedEquipmentState(),
        meleeStun: createMeleeStunState(),
        meleeSlow: createMeleeSlowState(),
    };
}
