
import type {
    PlayerState,
} from "../players/player-state.ts";


export interface WeaponResourceBonuses {
    readonly speedBonus: number;

    readonly staminaBonus: number;
}


const NO_WEAPON_BONUSES:
    WeaponResourceBonuses = Object.freeze({
        speedBonus: 0,

        staminaBonus: 0,
    });


/**
 * Resolve movement and stamina bonuses
 * from one eligible equipped weapon.
 *
 * Melee and ranged bonuses must not stack.
 */
export function resolveEquippedWeaponResourceBonuses(
    player: PlayerState,

    meleeStatistics:
        WeaponResourceBonuses | undefined,

    rangedStatistics:
        WeaponResourceBonuses | undefined,
): WeaponResourceBonuses {
    if (
        !player.alive ||

        player.faction !== "human"
    ) {
        return NO_WEAPON_BONUSES;
    }

    // Conflicting development equipment
    // must not produce stacked bonuses.
    if (
        meleeStatistics !== undefined &&

        rangedStatistics !== undefined
    ) {
        return NO_WEAPON_BONUSES;
    }

    const statistics =
        meleeStatistics ??
        rangedStatistics;

    if (!statistics) {
        return NO_WEAPON_BONUSES;
    }

    const speedBonus =
        statistics.speedBonus;

    const staminaBonus =
        statistics.staminaBonus;

    if (
        !Number.isFinite(speedBonus) ||

        speedBonus < 0 ||

        speedBonus > 30
    ) {
        throw new RangeError(
            "Invalid equipped weapon speed bonus",
        );
    }

    if (
        !Number.isSafeInteger(staminaBonus) ||

        staminaBonus < 0 ||

        staminaBonus > 30
    ) {
        throw new RangeError(
            "Invalid equipped weapon stamina bonus",
        );
    }

    return {
        speedBonus,

        staminaBonus,
    };
}
