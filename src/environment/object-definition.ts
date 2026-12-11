
/**
 * Beta Braains.io 2017
 *
 * Reusable environmental object definitions.
 */

export interface ObjectSpriteSource {
    readonly imagePath: string;

    readonly sourceX: number;
    readonly sourceY: number;

    readonly sourceWidth: number;
    readonly sourceHeight: number;
}

export interface ObjectCollisionDefinition {
    readonly shape: "rectangle";

    // Relative to the individual placement size.
    readonly widthScale: number;
    readonly heightScale: number;
}

export interface ObjectPhysicsDefinition {
    readonly density: number;

    readonly friction: number;

    readonly restitution: number;

    readonly linearDamping: number;

    readonly angularDamping: number;

    readonly fixedRotation: boolean;
}

export interface EnvironmentalObjectDefinition {
    readonly id: string;

    readonly mapId: string;

    readonly gid: number;

    readonly name: string;

    readonly category: "dynamic-object";

    readonly sprite: ObjectSpriteSource;

    readonly collision: ObjectCollisionDefinition;

    readonly physics: ObjectPhysicsDefinition;

    readonly lootEligible: boolean;

    readonly configurationStatus:
        | "provisional"
        | "reviewed";
}
