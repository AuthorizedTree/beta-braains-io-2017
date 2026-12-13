import type {
    planck,
    pl
} from "@moddio/sim/planck";

type PhysicsWorld =
    ReturnType<
        ReturnType<typeof planck>["create"]
    >;

type PhysicsBody =
    NonNullable<
        ReturnType<PhysicsWorld["bodyOf"]>
    >;

type PhysicsGeometry =
    Pick<typeof pl, "Vec2">;

/**
 * Apply a physical impulse to movable debris.
 *
 * Existing mass, damping and collision
 * properties remain unchanged.
 */
export function applyDebrisKnockback(
    body: PhysicsBody | null | undefined,

    geometry: PhysicsGeometry,

    directionX: number,

    directionY: number,

    impulseStrength: number,

    impactPoint?: {
        x: number;
        y: number;
    }

): boolean {
    // Reject missing and immovable bodies.
    if (
        !body ||
        body.getType() !== "dynamic"
    ) {
        return false;
    }

    if (
        !Number.isFinite(directionX) ||
        !Number.isFinite(directionY) ||
        !Number.isFinite(impulseStrength) ||
        impulseStrength <= 0
    ) {
        return false;
    }

    const magnitude = Math.hypot(
        directionX,
        directionY
    );

    if (
        !Number.isFinite(magnitude) ||
        magnitude <= 0
    ) {
        return false;
    }

    // Normalize the shooting direction.
    // Normalize the shooting direction.
    const normalizedX =
        directionX / magnitude;

    const normalizedY =
        directionY / magnitude;

    // NEW: Validate the optional impact point.
    if (
        impactPoint &&
        (
            !Number.isFinite(impactPoint.x) ||
            !Number.isFinite(impactPoint.y)
        )
    ) {
        return false;
    }

    // Construct a physical impulse.
    const impulse = geometry.Vec2(
        normalizedX * impulseStrength,

        normalizedY * impulseStrength
    );

    // Apply the impulse at the actual impact point.
    // Fall back to the center of mass if no point
    // was supplied.

    // Wake the object if it is sleeping.
    body.applyLinearImpulse(
        impulse,

        impactPoint
            ? geometry.Vec2(
                impactPoint.x,
                impactPoint.y
            )
            : body.getWorldCenter(),

        true
    );

    return true;
}