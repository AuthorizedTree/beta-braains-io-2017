/**
 * Standardized browser gameplay diagnostic snapshots.
 *
 * Diagnostic snapshots are observational and must never
 * modify authoritative multiplayer simulation state.
 */


/**
 * Version of the diagnostic snapshot format.
 *
 * Independent of the multiplayer simulation version.
 */
export const GAMEPLAY_DEBUG_SNAPSHOT_VERSION = 1;


/**
 * Supported standardized diagnostic categories.
 */
export const GAMEPLAY_DEBUG_CATEGORIES =
    Object.freeze([
        "player",

        "lifecycle",

        "movement",

        "infection",

        "melee",

        "ranged",

        "equipment",

        "environment",

        "network"
    ] as const);


export type GameplayDebugCategory =
    typeof GAMEPLAY_DEBUG_CATEGORIES[number];


/**
 * JSON-compatible diagnostic values.
 *
 * Diagnostic producers must provide finite numbers
 * and acyclic, plain data structures.
 */
export type DiagnosticJsonValue =
    | null
    | boolean
    | number
    | string
    | readonly DiagnosticJsonValue[]
    | DiagnosticJsonObject;


export type DiagnosticJsonObject = {
    readonly [key: string]: DiagnosticJsonValue;
};


/**
 * Shared two-dimensional diagnostic vector.
 */
export type DiagnosticVector2 = {
    readonly x: number;

    readonly y: number;
};


/**
 * Shared diagnostic player identity.
 */
export type DiagnosticPlayerIdentity = {
    readonly playerId: string;

    readonly bodyId: number;

    readonly spawnSlot: number;
};


/**
 * Availability states shared by all
 * diagnostic categories.
 */
export type DiagnosticSectionStatus =
    | "available"
    | "disabled"
    | "unavailable"
    | "not-collected";


/**
 * A section containing diagnostic data.
 */
export interface AvailableDiagnosticSection {
    readonly status: "available";

    readonly data: DiagnosticJsonObject;

    readonly reason: null;
}


/**
 * A section that does not currently
 * contain diagnostic data.
 */
export interface MissingDiagnosticSection {
    readonly status:
        | "disabled"
        | "unavailable"
        | "not-collected";

    readonly data: null;

    readonly reason: string;
}


export type GameplayDiagnosticSection =
    | AvailableDiagnosticSection
    | MissingDiagnosticSection;


/**
 * Metadata supplied by the browser renderer.
 *
 * Render ticks may contain fractional values
 * because of interpolation.
 */
export interface GameplayDebugMetadataInput {
    readonly mapId?: string | null;

    readonly observedTick?: number | null;

    readonly localFrame?: number | null;

    readonly localPlayerId?: string | null;
}


/**
 * Standardized metadata for a browser snapshot.
 */
export interface GameplayDebugMetadata {
    readonly source: "client-render";

    readonly mapId: string | null;

    readonly observedTick: number | null;

    readonly localFrame: number | null;

    readonly localPlayerId: string | null;
}


/**
 * Standardized diagnostic section collection.
 */
export type GameplayDebugSections =
    Readonly<
        Record<
            GameplayDebugCategory,

            GameplayDiagnosticSection
        >
    >;


/**
 * Complete standardized gameplay diagnostic snapshot.
 */
export interface GameplayDebugSnapshot {
    readonly schemaVersion:
        typeof GAMEPLAY_DEBUG_SNAPSHOT_VERSION;

    readonly metadata: GameplayDebugMetadata;

    readonly sections: GameplayDebugSections;
}


/**
 * Create an available diagnostic section.
 */
export function createAvailableDiagnosticSection(
    data: DiagnosticJsonObject
): AvailableDiagnosticSection {
    return {
        status: "available",

        data,

        reason: null
    };
}


/**
 * Create a disabled diagnostic section.
 */
export function createDisabledDiagnosticSection(
    reason = "Diagnostic category disabled"
): MissingDiagnosticSection {
    return {
        status: "disabled",

        data: null,

        reason
    };
}


/**
 * Create an unavailable diagnostic section.
 */
export function createUnavailableDiagnosticSection(
    reason: string
): MissingDiagnosticSection {
    return {
        status: "unavailable",

        data: null,

        reason
    };
}


/**
 * Create a diagnostic section that has not
 * yet been populated.
 */
export function createNotCollectedDiagnosticSection():
    MissingDiagnosticSection {
    return {
        status: "not-collected",

        data: null,

        reason: "Diagnostic data not collected"
    };
}


/**
 * Normalize an observed simulation tick.
 *
 * Preserve fractional render ticks.
 */
function normalizeObservedTick(
    tick: number | null | undefined
): number | null {
    if (
        typeof tick !== "number" ||

        !Number.isFinite(tick) ||

        tick < 0
    ) {
        return null;
    }

    return tick;
}


/**
 * Normalize a local client frame.
 */
function normalizeLocalFrame(
    frame: number | null | undefined
): number | null {
    if (
        typeof frame !== "number" ||

        !Number.isSafeInteger(frame) ||

        frame < 0
    ) {
        return null;
    }

    return frame;
}


/**
 * Create standardized snapshot metadata.
 */
export function createGameplayDebugMetadata(
    input: GameplayDebugMetadataInput = {}
): GameplayDebugMetadata {
    return Object.freeze({
        source: "client-render",

        mapId:
            input.mapId ?? null,

        observedTick:
            normalizeObservedTick(
                input.observedTick
            ),

        localFrame:
            normalizeLocalFrame(
                input.localFrame
            ),

        localPlayerId:
            input.localPlayerId ?? null
    });
}


/**
 * Create a complete gameplay diagnostic snapshot.
 *
 * Missing categories receive an explicit
 * not-collected status.
 *
 * Selected diagnostic data is cloned to prevent
 * subsequent source changes from modifying an
 * already captured snapshot.
 */
export function createGameplayDebugSnapshot(
    metadata: GameplayDebugMetadataInput = {},

    providedSections:
        Partial<GameplayDebugSections> = {}
): GameplayDebugSnapshot {
    const sections = Object.fromEntries(
        GAMEPLAY_DEBUG_CATEGORIES.map(
            category => {
                const section =
                    providedSections[category] ??

                    createNotCollectedDiagnosticSection();

                return [
                    category,

                    Object.freeze(
                        structuredClone(section)
                    )
                ];
            }
        )
    ) as Record<
        GameplayDebugCategory,

        GameplayDiagnosticSection
    >;

    return Object.freeze({
        schemaVersion:
            GAMEPLAY_DEBUG_SNAPSHOT_VERSION,

        metadata:
            createGameplayDebugMetadata(
                metadata
            ),

        sections:
            Object.freeze(sections)
    });
}