import {
    isRangedWeaponId,

    getRangedWeaponDefinition

} from "../../src/weapons/ranged-definitions.ts";

export interface RangedProjectileRenderState {
    readonly id: number;

    readonly weaponId: string;

    readonly x: number;

    readonly y: number;

    readonly angle: number;

    readonly diameter: number;

    readonly bouncing?: boolean;

    readonly bounceRemainingTicks?: number;
}

/**
 * Draw a synchronized ranged projectile
 * using its weapon-specific appearance.
 */
export function drawRangedProjectile(
    ctx: CanvasRenderingContext2D,

    projectile: RangedProjectileRenderState,

    potatoImage: HTMLImageElement | null

): void {
    if (
        !isRangedWeaponId(
            projectile.weaponId
        )
    ) {
        return;
    }

    const definition =
        getRangedWeaponDefinition(
            projectile.weaponId
        );

    const diameter =
        projectile.diameter;

    if (
        !Number.isFinite(projectile.x) ||
        !Number.isFinite(projectile.y) ||
        !Number.isFinite(projectile.angle) ||
        !Number.isFinite(diameter) ||
        diameter <= 0
    ) {
        return;
    }

    ctx.save();

    try {
        // Projectiles already use world pixels.
        ctx.translate(
            projectile.x,

            projectile.y
        );

        ctx.rotate(
            projectile.angle
        );

        ctx.imageSmoothingEnabled = false;

        // Render the recovered potato artwork.
        if (
            definition.projectileType === "potato"
        ) {

            // Fade during the final half-second.
            if (
                projectile.bouncing &&
                projectile.bounceRemainingTicks !== undefined
            ) {
                ctx.globalAlpha = Math.max(
                    0,

                    Math.min(
                        1,

                        projectile.bounceRemainingTicks / 10
                    )
                );
            }
            if (
                potatoImage &&
                potatoImage.naturalWidth > 0 &&
                potatoImage.naturalHeight > 0
            ) {
                ctx.drawImage(
                    potatoImage,

                    -diameter / 2,
                    -diameter / 2,

                    diameter,
                    diameter
                );

            } else {
                // Development fallback.
                ctx.fillStyle = "#b89255";

                ctx.beginPath();

                ctx.arc(
                    0,
                    0,

                    diameter / 2,

                    0,

                    Math.PI * 2
                );

                ctx.fill();
            }

            return;
        }

        // Shotgun pellets are shorter
        // than ordinary bullet visuals.
        const length =
            definition.projectileType === "pellet"
                ? diameter * 2
                : diameter * 3;

        ctx.fillStyle = "#fef3c7";

        ctx.fillRect(
            -length / 2,

            -diameter / 2,

            length,

            diameter
        );

    } finally {
        ctx.restore();
    }
}