import {
    COLLISION_BITS
} from "../physics/collision-filters.ts";

import type {
    planck,
    pl
} from "@moddio/sim/planck";

import {
    calculateMeleeLength,
    getMeleeWeaponDefinition,
    type MeleeWeaponId
} from "./melee-definitions.ts";

import {
    MELEE_PUSH_CONFIG
} from "./held-melee.ts";

import {
    getCharacterDefinition
} from "../players/character-registry.ts";

import type {
    PlayerState
} from "../players/player-state.ts";

type PhysicsWorld =
    ReturnType<ReturnType<typeof planck>["create"]>;

type PhysicsBody =
    NonNullable<ReturnType<PhysicsWorld["bodyOf"]>>;

type PhysicsGeometry =
    Pick<typeof pl, "Box" | "Vec2">;

export const MELEE_PHYSICS_CONFIG =
    Object.freeze({
        maximumAngularSpeed: 8,

        friction: 0.08,

        restitution: 0,

        density: 0
    });

/**
 * Find the rectangular weapon fixture.
 *
 * Currently, player bodies contain one circular
 * character fixture and at most one polygon
 * weapon fixture.
 */
export function findMeleeFixture(
    body: PhysicsBody
) {
    let fixture = body.getFixtureList();

    while (fixture) {
        if (
            fixture.getShape().getType() ===
            "polygon"
        ) {
            return fixture;
        }

        fixture = fixture.getNext();
    }

    return null;
}

/**
 * Attach a solid rectangular melee weapon
 * to the existing player physics body.
 */
export function attachMeleeFixture(
    body: PhysicsBody,

    geometry: PhysicsGeometry,

    weaponId: MeleeWeaponId,

    heightBonus: number,

    scale: number

): void {
    if (
        !Number.isFinite(scale) ||
        scale <= 0
    ) {
        throw new Error(
            "Invalid melee physics scale"
        );
    }

    // Prevent duplicate weapon fixtures.
    if (findMeleeFixture(body)) {
        return;
    }

    const definition =
        getMeleeWeaponDefinition(weaponId);

    const length =
        calculateMeleeLength(
            definition.length,
            heightBonus
        );

    const radius =
        getCharacterDefinition("human")
            .collisionRadius;

    const distance =
        radius +
        MELEE_PUSH_CONFIG.holdGap +
        length / 2;

    const shape = geometry.Box(
        length / 2 / scale,

        definition.width / 2 / scale,

        geometry.Vec2(
            distance / scale,
            0
        ),

        0
    );

    body.createFixture(
        shape,
        {
            density:
                MELEE_PHYSICS_CONFIG.density,

            friction:
                MELEE_PHYSICS_CONFIG.friction,

            restitution:
                MELEE_PHYSICS_CONFIG.restitution,

            isSensor: false,

            filterCategoryBits:
                COLLISION_BITS.MELEE_WEAPON,

            filterMaskBits:
                COLLISION_BITS.ENVIRONMENT_OBJECT |
                COLLISION_BITS.ZOMBIE
        }
    );

    // Allow physical rotation of the weapon.
    body.setFixedRotation(false);
}

/**
 * Remove the held weapon without removing
 * the player's circular physical body.
 */
export function removeMeleeFixture(
    body: PhysicsBody
): void {
    const fixture =
        findMeleeFixture(body);

    if (!fixture) {
        return;
    }

    body.destroyFixture(fixture);

    body.setAngularVelocity(0);

    body.setFixedRotation(true);
}

/**
 * Rotate toward the synchronized aiming
 * direction using physical angular velocity.
 */
export function updateMeleeRotation(
    body: PhysicsBody,

    encodedAim: number,

    tickRate: number

): void {
    const targetAngle =
        encodedAim * Math.PI * 2 / 65536;

    const currentAngle =
        body.getAngle();

    const difference =
        targetAngle - currentAngle;

    // Use the shortest rotational path.
    const angleDifference =
        Math.atan2(
            Math.sin(difference),
            Math.cos(difference)
        );

    const requestedAngularVelocity =
        angleDifference * tickRate;

    const maximum =
        MELEE_PHYSICS_CONFIG.maximumAngularSpeed;

    const angularVelocity =
        Math.max(
            -maximum,

            Math.min(
                maximum,
                requestedAngularVelocity
            )
        );

    body.setAngularVelocity(
        angularVelocity
    );
}

/**
 * Synchronize the player's physical weapon
 * with their current gameplay eligibility.
 */
export function synchronizeMeleePhysics(
    body: PhysicsBody,

    geometry: PhysicsGeometry,

    player: PlayerState,

    enabled: boolean,

    weaponId: MeleeWeaponId,

    heightBonus: number,

    scale: number,

    tickRate: number

): void {
    if (
        !enabled ||
        !player.alive ||
        player.faction !== "human"
    ) {
        removeMeleeFixture(body);

        return;
    }

    attachMeleeFixture(
        body,
        geometry,
        weaponId,
        heightBonus,
        scale
    );

    updateMeleeRotation(
        body,
        player.aim,
        tickRate
    );
}
