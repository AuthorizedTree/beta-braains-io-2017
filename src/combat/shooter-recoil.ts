
import type {
    PlayerState,
} from "../players/player-state.ts";


export const SHOOTER_RECOIL_CONFIG =
    Object.freeze({
        strengthMultiplier: 4,

        dampingPerTick: 0.85,

        maximumSpeed: 450,

        minimumSpeed: 1,
    });


export interface ShooterRecoilVelocity {
    readonly x: number;

    readonly y: number;
}


export type ShooterRecoilState =
    Record<number, ShooterRecoilVelocity>;


/**
 * Initialize independent shooter recoil state.
 */
export function createShooterRecoilState():
    ShooterRecoilState {
    return {};
}


/**
 * Retrieve accumulated recoil velocity
 * in world units per second.
 */
export function getShooterRecoilVelocity(
    state: Readonly<ShooterRecoilState>,

    bodyId: number,
): ShooterRecoilVelocity {
    return state[bodyId] ?? {
        x: 0,

        y: 0,
    };
}


/**
 * Remove recoil belonging to one player.
 */
export function clearShooterRecoil(
    state: ShooterRecoilState,

    bodyId: number,
): void {
    delete state[bodyId];
}


/**
 * Apply individual weapon recoil after
 * an accepted ranged shot.
 */
export function applyShooterRecoil(
    state: ShooterRecoilState,

    player: PlayerState,

    aimAngle: number,

    recoilSpeed: number,

    enabled: boolean,
): void {
    if (
        !enabled ||

        !player.alive ||

        player.faction !== "human"
    ) {
        return;
    }

    if (
        !Number.isFinite(aimAngle) ||

        !Number.isFinite(recoilSpeed) ||

        recoilSpeed < 0
    ) {
        throw new RangeError(
            "Invalid shooter recoil configuration",
        );
    }

    if (recoilSpeed === 0) {
        return;
    }

    const previous =
        getShooterRecoilVelocity(
            state,

            player.body,
        );


    const strength =
        recoilSpeed *
        SHOOTER_RECOIL_CONFIG
            .strengthMultiplier;


    let x =
        previous.x -
        Math.cos(aimAngle) * strength;

    let y =
        previous.y -
        Math.sin(aimAngle) * strength;


    const magnitude =
        Math.hypot(x, y);

    const maximumSpeed =
        SHOOTER_RECOIL_CONFIG
            .maximumSpeed;


    // Limit the accumulated velocity,
    // rather than each directional component.
    if (magnitude > maximumSpeed) {
        const multiplier =
            maximumSpeed / magnitude;

        x *= multiplier;

        y *= multiplier;
    }


    state[player.body] = {
        x,

        y,
    };
}


/**
 * Gradually reduce recoil after physics.
 */
export function advanceShooterRecoil(
    state: ShooterRecoilState,
): void {
    for (
        const key of Object.keys(state)
    ) {
        const bodyId =
            Number(key);

        const previous =
            state[bodyId];


        const x =
            previous.x *
            SHOOTER_RECOIL_CONFIG
                .dampingPerTick;

        const y =
            previous.y *
            SHOOTER_RECOIL_CONFIG
                .dampingPerTick;


        if (
            Math.hypot(x, y) <
            SHOOTER_RECOIL_CONFIG
                .minimumSpeed
        ) {
            delete state[bodyId];

            continue;
        }


        state[bodyId] = {
            x,

            y,
        };
    }
}


/**
 * Remove invalid or disabled recoil state.
 */
export function maintainShooterRecoil(
    state: ShooterRecoilState,

    players: Readonly<
        Record<string, PlayerState>
    >,

    enabled: boolean,
): void {
    const eligibleBodyIds =
        new Set<number>();

    if (enabled) {
        for (
            const player of
                Object.values(players)
        ) {
            if (
                player.alive &&

                player.faction === "human"
            ) {
                eligibleBodyIds.add(
                    player.body,
                );
            }
        }
    }

    for (
        const key of Object.keys(state)
    ) {
        const bodyId =
            Number(key);

        if (!eligibleBodyIds.has(bodyId)) {
            delete state[bodyId];
        }
    }
}
