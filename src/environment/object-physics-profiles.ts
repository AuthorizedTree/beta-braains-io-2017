
import type {
    ObjectPhysicsDefinition
} from "./object-definition.ts";

/**
 * Provisional environmental physics profiles.
 *
 * These are gameplay configurations rather
 * than verified historical physics values.
 */
export const OBJECT_PHYSICS_PROFILES = {
    vegetation: {
        density: 0.35,
        friction: 0.25,
        restitution: 0,
        linearDamping: 4,
        angularDamping: 6,
        fixedRotation: false
    },

    lightFurniture: {
        density: 0.65,
        friction: 0.3,
        restitution: 0,
        linearDamping: 5,
        angularDamping: 7,
        fixedRotation: false
    },

    crate: {
        density: 1,
        friction: 0.3,
        restitution: 0,
        linearDamping: 6,
        angularDamping: 8,
        fixedRotation: false
    },

    furniture: {
        density: 1.25,
        friction: 0.4,
        restitution: 0,
        linearDamping: 7,
        angularDamping: 9,
        fixedRotation: false
    },

    heavyFixture: {
        density: 2,
        friction: 0.45,
        restitution: 0,
        linearDamping: 8,
        angularDamping: 10,
        fixedRotation: false
    },

    stoneDebris: {
        density: 2.5,
        friction: 0.5,
        restitution: 0,
        linearDamping: 9,
        angularDamping: 12,
        fixedRotation: false
    }
} as const satisfies Record<
    string,
    ObjectPhysicsDefinition
>;

export type ObjectPhysicsProfileId =
    keyof typeof OBJECT_PHYSICS_PROFILES;

/**
 * Map-specific historical profile assignments.
 */
export const TWO_HOUSES_PHYSICS_ASSIGNMENTS:
    Readonly<
        Partial<Record<number, ObjectPhysicsProfileId>>
    > = {
        129: "crate",

        183: "vegetation",
        186: "vegetation",

        296: "heavyFixture",
        321: "heavyFixture",
        323: "heavyFixture",

        450: "lightFurniture",

        456: "furniture",

        513: "stoneDebris",

        529: "lightFurniture",
        530: "lightFurniture",
        531: "lightFurniture",

        534: "furniture",
        538: "furniture",

        539: "heavyFixture"
    };

/**
 * Resolve the physical profile associated
 * with a recovered Two Houses tile.
 */
export function getTwoHousesPhysicsProfile(
    gid: number
): ObjectPhysicsProfileId | undefined {
    return TWO_HOUSES_PHYSICS_ASSIGNMENTS[gid];
}
