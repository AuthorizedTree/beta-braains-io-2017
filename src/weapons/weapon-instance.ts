
import type {
    WeaponId,
} from "./weapon-base-statistics.ts";

import {
    generateWeaponRoll,
    type GeneratedWeaponRoll,
    type GeneratedWeaponModifier,
} from "./weapon-modifier-generation.ts";

import type {
    WeaponModifierId,
} from "./weapon-modifier-eligibility.ts";

/**
 * Identifies an individual weapon instance.
 *
 * IDs are assigned by the caller rather than
 * generated through global mutable state.
 */
export type WeaponInstanceId = number;

/**
 * Valid weapon instance identifier boundaries.
 *
 * Zero is reserved as an invalid instance ID.
 */
export const MIN_WEAPON_INSTANCE_ID = 1;

export const MAX_WEAPON_INSTANCE_ID =
    0xffffffff;

/**
 * An individually identifiable weapon.
 *
 * The generated attributes remain immutable
 * throughout the lifetime of this instance.
 */
export interface WeaponInstance
    extends GeneratedWeaponRoll {
    readonly instanceId: WeaponInstanceId;
}

/**
 * Determines whether a value is a valid weapon
 * instance identifier.
 */
export function isWeaponInstanceId(
    value: unknown,
): value is WeaponInstanceId {
    return (
        typeof value === "number" &&
        Number.isSafeInteger(value) &&
        value >= MIN_WEAPON_INSTANCE_ID &&
        value <= MAX_WEAPON_INSTANCE_ID
    );
}

/**
 * Validates an individual weapon identifier.
 */
function validateWeaponInstanceId(
    instanceId: WeaponInstanceId,
): void {
    if (!isWeaponInstanceId(instanceId)) {
        throw new RangeError(
            "Weapon instance ID must be a positive unsigned 32-bit integer",
        );
    }
}

/**
 * Creates an individual deterministic weapon.
 *
 * Instance IDs do not influence generated
 * rarity or modifier values.
 *
 * The caller is responsible for allocating
 * unique instance IDs.
 */
export function createWeaponInstance(
    instanceId: WeaponInstanceId,
    weaponId: WeaponId,
    seed: number,
): WeaponInstance {
    validateWeaponInstanceId(instanceId);

    const roll = generateWeaponRoll(
        weaponId,
        seed,
    );

    return Object.freeze({
        instanceId,

        generationVersion:
            roll.generationVersion,

        weaponId: roll.weaponId,

        rarity: roll.rarity,

        seed: roll.seed,

        modifiers: roll.modifiers,
    });
}

/**
 * Returns whether two weapon instances share
 * the same individual identifier.
 *
 * This assumes IDs are allocated within the
 * same authoritative identity namespace.
 */
export function hasSameWeaponInstanceId(
    first: WeaponInstance,
    second: WeaponInstance,
): boolean {
    return (
        first.instanceId ===
        second.instanceId
    );
}

/**
 * Returns the generated modifier with the
 * requested identifier.
 *
 * Returns undefined when the weapon does not
 * possess the requested modifier.
 */
export function getWeaponInstanceModifier(
    instance: WeaponInstance,
    modifierId: WeaponModifierId,
): GeneratedWeaponModifier | undefined {
    return instance.modifiers.find(
        modifier =>
            modifier.modifierId === modifierId,
    );
}

/**
 * Determines whether an individual weapon
 * possesses a particular modifier.
 */
export function hasWeaponInstanceModifier(
    instance: WeaponInstance,
    modifierId: WeaponModifierId,
): boolean {
    return (
        getWeaponInstanceModifier(
            instance,
            modifierId,
        ) !== undefined
    );
}

/**
 * Returns the number of generated modifiers
 * attached to an individual weapon.
 */
export function getWeaponInstanceModifierCount(
    instance: WeaponInstance,
): number {
    return instance.modifiers.length;
}
