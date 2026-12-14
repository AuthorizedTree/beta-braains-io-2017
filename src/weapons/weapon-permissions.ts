/**
 * Gameplay permissions required by
 * the development weapon systems.
 */
export interface WeaponGameplayRules {
    readonly mode: string;

    readonly allowWeaponKnockback: boolean;
}

/**
 * Development weapon configuration.
 */
export interface DevelopmentWeaponSettings {
    readonly meleeEnabled: boolean;

    readonly rangedEnabled: boolean;
}

/**
 * Resolved weapon permissions shared
 * by simulation and rendering.
 */
export interface WeaponPermissions {
    readonly meleeEnabled: boolean;

    readonly rangedEnabled: boolean;
}

/**
 * Resolve which development weapon
 * systems are permitted to operate.
 *
 * Melee testing takes priority if both
 * development weapon flags are enabled.
 */
export function getDevelopmentWeaponPermissions(
    gameplayRules: WeaponGameplayRules,

    settings: DevelopmentWeaponSettings

): WeaponPermissions {
    const combatAllowed =
        gameplayRules.mode === "development-test" &&
        gameplayRules.allowWeaponKnockback === true;

    const meleeEnabled =
        combatAllowed &&
        settings.meleeEnabled;

    const rangedEnabled =
        combatAllowed &&
        settings.rangedEnabled &&
        !settings.meleeEnabled;

    return {
        meleeEnabled,

        rangedEnabled
    };
}