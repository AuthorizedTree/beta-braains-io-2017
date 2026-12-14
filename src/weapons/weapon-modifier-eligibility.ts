
import type { WeaponId } from "./weapon-base-statistics.js";

/**
 * Every currently documented historical weapon modifier.
 *
 * Modifier eligibility does not define modifier values,
 * probabilities, formulas, or gameplay effects.
 */
export const WEAPON_MODIFIER_IDS = Object.freeze([
    "height",
    "bulletForce",
    "magazine",
    "ammoTotal",
    "reload",
    "fireRate",
    "range",
    "recoil",
    "stunChance",
    "slowChance",
    "speed",
    "stamina",
    
    // NEW: Individual effect durations.
    "stunDuration",
    "slowDuration",
] as const);

export type WeaponModifierId =
    (typeof WEAPON_MODIFIER_IDS)[number];

/**
 * Provisional default melee modifier eligibility.
 */
const DEFAULT_MELEE_MODIFIERS: readonly WeaponModifierId[] =
    Object.freeze([
        "height",
        "stunChance",
        "slowChance",
        "speed",
        "stamina",
        "stunDuration",
        "slowDuration",
    ]);

/**
 * Provisional default ranged modifier eligibility.
 */
const DEFAULT_RANGED_MODIFIERS: readonly WeaponModifierId[] =
    Object.freeze([
        "bulletForce",
        "magazine",
        "ammoTotal",
        "reload",
        "fireRate",
        "range",
        "recoil",
        "stunChance",
        "slowChance",
        "speed",
        "stamina",
        "stunDuration",
        "slowDuration",
    ]);

/**
 * Creates an independent immutable eligibility list
 * for an individual weapon.
 */
function createEligibility(
    modifiers: readonly WeaponModifierId[],
): readonly WeaponModifierId[] {
    return Object.freeze([...modifiers]);
}

/**
 * Weapon-specific modifier eligibility registry.
 *
 * Each weapon owns an independent eligibility list so that
 * historical restrictions can be introduced independently.
 *
 * These initial eligibility rules are provisional.
 */
export const WEAPON_MODIFIER_ELIGIBILITY: Readonly<
    Record<WeaponId, readonly WeaponModifierId[]>
> = Object.freeze({
    // Melee weapons
    stick: createEligibility(DEFAULT_MELEE_MODIFIERS),

    drumstick: createEligibility(DEFAULT_MELEE_MODIFIERS),

    crowbar: createEligibility(DEFAULT_MELEE_MODIFIERS),

    bat: createEligibility(DEFAULT_MELEE_MODIFIERS),

    katana: createEligibility(DEFAULT_MELEE_MODIFIERS),

    swordfish: createEligibility(DEFAULT_MELEE_MODIFIERS),

    // Ranged weapons
    glock: createEligibility(DEFAULT_RANGED_MODIFIERS),

    shotgun: createEligibility(DEFAULT_RANGED_MODIFIERS),

    ak47: createEligibility(DEFAULT_RANGED_MODIFIERS),

    uzi: createEligibility(DEFAULT_RANGED_MODIFIERS),

    minigun: createEligibility(DEFAULT_RANGED_MODIFIERS),

    sniper: createEligibility(DEFAULT_RANGED_MODIFIERS),

    "potato-gun": createEligibility(DEFAULT_RANGED_MODIFIERS),
});

/**
 * Returns every eligible modifier for a weapon.
 */
export function getEligibleWeaponModifiers(
    weaponId: WeaponId,
): readonly WeaponModifierId[] {
    return WEAPON_MODIFIER_ELIGIBILITY[weaponId];
}

/**
 * Determines whether an individual modifier is eligible
 * for a particular weapon.
 */
export function isWeaponModifierEligible(
    weaponId: WeaponId,
    modifierId: WeaponModifierId,
): boolean {
    return getEligibleWeaponModifiers(weaponId).includes(
        modifierId,
    );
}
