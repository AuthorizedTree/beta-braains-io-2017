
import {
    getObjectDefinition
} from "../environment/object-registry.ts";

import type {
    EnvironmentState
} from "../environment/object-state.ts";

import type {
    EnvironmentRenderObject
} from "../environment/object-render-state.ts";

/**
 * Provisional clearance radius in world pixels.
 */
export const HIDDEN_ITEM_RADIUS = 8;

/**
 * A potential hidden item location.
 *
 * The location remains fixed even when
 * the associated environmental object moves.
 */
export interface HiddenItemSlot {
    readonly id: string;

    readonly mapId: string;

    readonly sourceObjectId: string;

    readonly x: number;

    readonly y: number;

    readonly radius: number;

    covered: boolean;
}

export type HiddenItemSlots = Record<
    string,
    HiddenItemSlot
>;

/**
 * Initialize candidate hidden item locations
 * from eligible environmental objects.
 */
export function createHiddenItemSlots(
    environment: EnvironmentState,

    resolveDefinition: typeof getObjectDefinition =
        getObjectDefinition
): HiddenItemSlots {
    const slots: HiddenItemSlots = {};

    const objects = Object.values(environment)
        .sort(
            (a, b) =>
                a.historicalId -
                b.historicalId
        );

    for (const object of objects) {
        const definition = resolveDefinition(
            object.mapId,
            object.gid
        );

        if (
            !definition ||
            definition.id !== object.definitionId
        ) {
            throw new Error(
                `Missing loot object definition: ` +
                object.definitionId
            );
        }

        // Not every environmental object
        // is permitted to conceal loot.
        if (!definition.lootEligible) {
            continue;
        }

        if (object.body === null) {
            throw new Error(
                `Loot source has no physics body: ` +
                object.instanceId
            );
        }

        if (
            !Number.isFinite(object.initialX) ||
            !Number.isFinite(object.initialY)
        ) {
            throw new Error(
                `Invalid loot placement: ` +
                object.instanceId
            );
        }

        const id =
            `loot:${object.instanceId}`;

        if (Object.hasOwn(slots, id)) {
            throw new Error(
                `Duplicate hidden item slot: ${id}`
            );
        }

        slots[id] = {
            id,

            mapId: object.mapId,

            sourceObjectId:
                object.instanceId,

            x: object.initialX,

            y: object.initialY,

            radius: HIDDEN_ITEM_RADIUS,

            // Coverage is recalculated
            // from current body geometry.
            covered: true
        };
    }

    return slots;
}

/**
 * Determine whether a circular loot location
 * intersects a rotated rectangular object.
 *
 * All coordinates are world pixels.
 */
export function objectCoversItemSlot(
    slot: HiddenItemSlot,

    object: EnvironmentRenderObject
): boolean {
    if (slot.mapId !== object.mapId) {
        return false;
    }

    const dx = slot.x - object.x;
    const dy = slot.y - object.y;

    // Convert the loot position into the
    // object's rotated local coordinate system.
    const localX =
        dx * object.rotationCos +
        dy * object.rotationSin;

    const localY =
        -dx * object.rotationSin +
        dy * object.rotationCos;

    const halfWidth =
        object.collisionWidth / 2;

    const halfHeight =
        object.collisionHeight / 2;

    // Distance from the loot center
    // to the nearest point on the rectangle.
    const distanceX = Math.max(
        Math.abs(localX) - halfWidth,
        0
    );

    const distanceY = Math.max(
        Math.abs(localY) - halfHeight,
        0
    );

    const distanceSquared =
        distanceX * distanceX +
        distanceY * distanceY;

    return distanceSquared <=
        slot.radius * slot.radius;
}

/**
 * Determine whether any environmental
 * object currently covers a loot location.
 */
export function isHiddenItemCovered(
    slot: HiddenItemSlot,

    objects: readonly EnvironmentRenderObject[]
): boolean {
    return objects.some(
        object => objectCoversItemSlot(
            slot,
            object
        )
    );
}

/**
 * Recalculate coverage using the current
 * authoritative physics transforms.
 *
 * Returns the number of slots whose
 * coverage status changed.
 */
export function updateHiddenItemCoverage(
    slots: HiddenItemSlots,

    objects: readonly EnvironmentRenderObject[]
): number {
    let changed = 0;

    for (const slot of Object.values(slots)) {
        const covered = isHiddenItemCovered(
            slot,
            objects
        );

        if (slot.covered !== covered) {
            slot.covered = covered;

            changed++;
        }
    }

    return changed;
}

/**
 * Return currently exposed candidate locations.
 */
export function getExposedHiddenItemSlots(
    slots: HiddenItemSlots
): HiddenItemSlot[] {
    return Object.values(slots)
        .filter(slot => !slot.covered);
}
