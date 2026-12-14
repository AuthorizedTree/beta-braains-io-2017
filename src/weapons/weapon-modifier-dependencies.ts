
/**
 * Conditional weapon modifier dependencies.
 *
 * Effect durations require a corresponding
 * positive effect activation chance.
 */

interface WeaponModifierValue {
    readonly modifierId: string;

    readonly scaledValue: number;
}

export const WEAPON_MODIFIER_DEPENDENCIES =
    Object.freeze({
        stunDuration: "stunChance",

        slowDuration: "slowChance",
    } as const);

/**
 * Determine whether a positive modifier
 * already exists in a weapon's modifier list.
 */
export function hasPositiveWeaponModifier(
    modifiers: readonly WeaponModifierValue[],

    modifierId: string,
): boolean {
    return modifiers.some(
        modifier =>
            modifier.modifierId === modifierId &&

            modifier.scaledValue > 0,
    );
}

/**
 * Determine whether a candidate modifier
 * satisfies its generation dependencies.
 */
export function canSelectWeaponModifier(
    modifierId: string,

    modifiers: readonly WeaponModifierValue[],
): boolean {
    switch (modifierId) {
        case "stunDuration":
            return hasPositiveWeaponModifier(
                modifiers,

                "stunChance",
            );

        case "slowDuration":
            return hasPositiveWeaponModifier(
                modifiers,

                "slowChance",
            );

        default:
            return true;
    }
}

/**
 * Reject completed weapons containing
 * unsupported effect duration combinations.
 */
export function validateWeaponModifierDependencies(
    modifiers: readonly WeaponModifierValue[],
): void {
    for (const modifier of modifiers) {
        if (
            !canSelectWeaponModifier(
                modifier.modifierId,

                modifiers,
            )
        ) {
            throw new RangeError(
                `Unsatisfied weapon modifier dependency: ${modifier.modifierId}`,
            );
        }
    }
}
