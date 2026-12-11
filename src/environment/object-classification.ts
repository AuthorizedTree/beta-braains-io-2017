
/**
 * Beta Braains.io 2017
 *
 * Historical environmental object classification.
 */

export type EnvironmentCategory =
    | "static-structure"
    | "static-object"
    | "dynamic-object"
    | "decorative"
    | "sensor"
    | "unclassified";

export type ClassificationEvidence =
    | "explicit-dynamic-class"
    | "debris-layer-candidate"
    | "insufficient-metadata";

export type ObjectReadiness =
    | "ready-for-configuration"
    | "review-required"
    | "blocked";

export interface HistoricalObjectMetadata {
    id: number | null;

    name: string;

    class: string;

    kind: string;

    layer: string;

    width: number;

    height: number;

    visible: boolean;

    tile: {
        gid?: number;
        status: string;
        imageStatus?: string;
    } | null;
}

export interface ObjectClassification {
    category: EnvironmentCategory;

    evidence: ClassificationEvidence;

    readiness: ObjectReadiness;

    reason: string;
}

/**
 * Identify layers containing potential
 * environmental objects.
 */
export function isDebrisLayer(
    layer: string
): boolean {
    return /debris|furniture|props/i.test(layer);
}

/**
 * Classify historical object metadata without
 * modifying the original object.
 */
export function classifyEnvironmentObject(
    object: HistoricalObjectMetadata
): ObjectClassification {
    const historicalClass =
        object.class.trim().toLowerCase();

    let category: EnvironmentCategory =
        "unclassified";

    let evidence: ClassificationEvidence =
        "insufficient-metadata";

    // Explicit historical dynamic classification.
    if (historicalClass === "dynamic") {
        category = "dynamic-object";

        evidence = "explicit-dynamic-class";
    } else if (isDebrisLayer(object.layer)) {
        evidence = "debris-layer-candidate";
    }

    function result(
        readiness: ObjectReadiness,
        reason: string
    ): ObjectClassification {
        return {
            category,
            evidence,
            readiness,
            reason
        };
    }

    // Our initial environment pipeline supports
    // graphical tile objects.
    if (object.kind !== "tile") {
        return result(
            "review-required",
            "Unsupported object kind"
        );
    }

    // Missing or unresolved tile references.
    if (
        !object.tile ||
        object.tile.status !== "resolved" ||
        !Number.isInteger(object.tile.gid) ||
        (object.tile.gid ?? 0) <= 0
    ) {
        return result(
            "blocked",
            "Unresolved tile reference"
        );
    }

    // Reject invalid graphical dimensions.
    if (
        !Number.isFinite(object.width) ||
        !Number.isFinite(object.height) ||
        object.width <= 0 ||
        object.height <= 0
    ) {
        return result(
            "blocked",
            "Invalid object dimensions"
        );
    }

    // Missing local image.
    if (
        object.tile.imageStatus ===
        "local-file-missing"
    ) {
        return result(
            "blocked",
            "Missing tileset image"
        );
    }

    // Hidden objects require manual inspection.
    if (!object.visible) {
        return result(
            "review-required",
            "Historical object is hidden"
        );
    }

    // Do not assume all debris is dynamic.
    if (category === "unclassified") {
        return result(
            "review-required",
            "Physical behavior requires investigation"
        );
    }

    // Remote references have not been verified.
    if (
        object.tile.imageStatus !==
        "local-file-exists"
    ) {
        return result(
            "review-required",
            "Tileset image availability unverified"
        );
    }

    return result(
        "ready-for-configuration",
        "Explicit dynamic class and available tile reference"
    );
}
