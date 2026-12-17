import {
    calculateWeaponCenterDistance,
} from "./weapon-attachment.ts";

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
 * Find the attached melee weapon fixture
 * using its dedicated collision category.
 */
export function findMeleeFixture(
    body: PhysicsBody
) {
    let fixture = body.getFixtureList();

    while (fixture) {
        if (
            (
                fixture.getFilterCategoryBits() &
                COLLISION_BITS.MELEE_WEAPON
            ) !== 0
        ) {
            return fixture;
        }

        fixture = fixture.getNext();
    }

    return null;
}


type PhysicsFixture =
    NonNullable<
        ReturnType<PhysicsBody["getFixtureList"]>
    >;


type PolygonVertex = {
    x: number;

    y: number;
};


type ReadablePolygonShape = {
    m_vertices?: readonly PolygonVertex[];

    m_count?: number;

    getVertexCount?: () => number;

    getVertex?: (
        index: number,
    ) => PolygonVertex;
};


/**
 * Determine whether an existing weapon fixture
 * matches the currently required geometry.
 *
 * All dimensions are converted into physics
 * units before comparison.
 */
function meleeFixtureMatchesGeometry(
    fixture: PhysicsFixture,

    length: number,

    width: number,

    distance: number,

    scale: number,
): boolean {
    const shape =
        fixture.getShape();

    if (shape.getType() !== "polygon") {
        return false;
    }

    const polygon =
        shape as unknown as ReadablePolygonShape;

    let vertices: readonly PolygonVertex[];

    if (Array.isArray(polygon.m_vertices)) {
        vertices =
            polygon.m_vertices.slice(
                0,

                polygon.m_count ??
                    polygon.m_vertices.length,
            );
    } else if (
        typeof polygon.getVertexCount ===
            "function" &&

        typeof polygon.getVertex ===
            "function"
    ) {
        const count =
            polygon.getVertexCount();

        const collected: PolygonVertex[] = [];

        for (
            let index = 0;

            index < count;

            index++
        ) {
            collected.push(
                polygon.getVertex(index),
            );
        }

        vertices = collected;
    } else {
        throw new Error(
            "Unable to inspect melee fixture geometry",
        );
    }

    if (vertices.length !== 4) {
        return false;
    }

    const halfLength =
        length / 2 / scale;

    const halfWidth =
        width / 2 / scale;

    const centerX =
        distance / scale;

    const minimumX =
        centerX - halfLength;

    const maximumX =
        centerX + halfLength;

    const expectedVertices = [
        {
            x: minimumX,
            y: -halfWidth,
        },
        {
            x: maximumX,
            y: -halfWidth,
        },
        {
            x: maximumX,
            y: halfWidth,
        },
        {
            x: minimumX,
            y: halfWidth,
        },
    ];

    const epsilon = 1e-8;

    return expectedVertices.every(
        expected =>
            vertices.some(
                actual =>
                    Math.abs(
                        actual.x - expected.x,
                    ) <= epsilon &&

                    Math.abs(
                        actual.y - expected.y,
                    ) <= epsilon,
            ),
    );
}



/**
 * Attach or update a solid rectangular melee
 * weapon on the existing player physics body.
 */
export function attachMeleeFixture(
    body: PhysicsBody,

    geometry: PhysicsGeometry,

    weaponId: MeleeWeaponId,

    heightBonus: number,

    scale: number,

): void {
    if (
        !Number.isFinite(scale) ||
        scale <= 0
    ) {
        throw new Error(
            "Invalid melee physics scale"
        );
    }

    const definition =
        getMeleeWeaponDefinition(weaponId);

    const length =
        calculateMeleeLength(
            definition.length,

            heightBonus,
        );

    const radius =
        getCharacterDefinition("human")
            .collisionRadius;

    const distance =
        calculateWeaponCenterDistance(
            radius,

            length,
        );

    // Determine whether an existing weapon
    // fixture can be safely reused.
    const existingFixture =
        findMeleeFixture(body);

    if (
        existingFixture &&

        meleeFixtureMatchesGeometry(
            existingFixture,

            length,

            definition.width,

            distance,

            scale,
        )
    ) {
        // Existing geometry is still correct.
        // Do not recreate the fixture.
        return;
    }

    // Prepare the required weapon geometry.
    const shape = geometry.Box(
        length / 2 / scale,

        definition.width / 2 / scale,

        geometry.Vec2(
            distance / scale,

            0,
        ),

        0,
    );

    // Remove outdated weapon geometry without
    // removing or resetting the player body.
    if (existingFixture) {
        body.destroyFixture(
            existingFixture,
        );
    }

    // Attach the new or updated weapon fixture.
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
                COLLISION_BITS.ZOMBIE |
                COLLISION_BITS.PLAYER |
                COLLISION_BITS.MELEE_WEAPON,
        },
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
