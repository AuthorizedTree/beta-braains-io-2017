import {
    COLLISION_BITS,
} from "../physics/collision-filters.ts";

import {
    objectCoversItemSlot,
    updateHiddenItemCoverage,
} from "../loot/hidden-item-slots.ts";

type HiddenItemSlots =
    Parameters<typeof updateHiddenItemCoverage>[0];

type EnvironmentObject =
    Parameters<typeof objectCoversItemSlot>[1];

interface DiagnosticFixture {
    getBody(): unknown;

    getFilterCategoryBits(): number;

    isSensor(): boolean;
}

interface DiagnosticContact {
    isTouching(): boolean;

    getFixtureA(): DiagnosticFixture;

    getFixtureB(): DiagnosticFixture;
}

interface DiagnosticContactEdge {
    contact: DiagnosticContact;

    next?: DiagnosticContactEdge | null;
}

interface DiagnosticBody {
    getMass(): number;

    getPosition(): {
        x: number;
        y: number;
    };

    getLinearVelocity(): {
        x: number;
        y: number;
    };

    getAngle(): number;

    getAngularVelocity(): number;

    getContactList():
        DiagnosticContactEdge |
        null |
        undefined;
}

interface DiagnosticWorld {
    bodyOf(
        bodyId: number,
    ): DiagnosticBody | null | undefined;
}

export interface EnvironmentContactCounts {
    human: number;

    zombie: number;

    melee: number;

    wall: number;

    debris: number;

    other: number;

    total: number;
}

function createEmptyContactCounts():
    EnvironmentContactCounts {

    return {
        human: 0,

        zombie: 0,

        melee: 0,

        wall: 0,

        debris: 0,

        other: 0,

        total: 0,
    };
}

function classifyEnvironmentContact(
    category: number,
): Exclude<keyof EnvironmentContactCounts, "total"> {

    if (
        category &
        COLLISION_BITS.MELEE_WEAPON
    ) {
        return "melee";
    }

    if (
        category &
        COLLISION_BITS.ZOMBIE
    ) {
        return "zombie";
    }

    if (
        category &
        COLLISION_BITS.PLAYER
    ) {
        return "human";
    }

    if (
        category &
        COLLISION_BITS.WALL
    ) {
        return "wall";
    }

    if (
        category &
        COLLISION_BITS.ENVIRONMENT_OBJECT
    ) {
        return "debris";
    }

    return "other";
}

function collectEnvironmentContacts(
    body: DiagnosticBody,
): EnvironmentContactCounts {

    const counts =
        createEmptyContactCounts();

    for (
        let edge = body.getContactList();

        edge;

        edge = edge.next
    ) {
        const contact =
            edge.contact;

        if (!contact.isTouching()) {
            continue;
        }

        const fixtureA =
            contact.getFixtureA();

        const fixtureB =
            contact.getFixtureB();

        if (
            fixtureA.isSensor() ||
            fixtureB.isSensor()
        ) {
            continue;
        }

        let otherFixture:
            DiagnosticFixture;

        if (
            fixtureA.getBody() === body
        ) {
            otherFixture =
                fixtureB;
        } else if (
            fixtureB.getBody() === body
        ) {
            otherFixture =
                fixtureA;
        } else {
            continue;
        }

        const category =
            otherFixture
                .getFilterCategoryBits();

        const contactType =
            classifyEnvironmentContact(
                category,
            );

        counts[contactType]++;

        counts.total++;
    }

    return counts;
}

export interface EnvironmentInteractionDiagnostic {
    id: string;

    bodyId: number;

    missingBody: boolean;

    x: number;

    y: number;

    mass: number | null;

    velocityX: number | null;

    velocityY: number | null;

    linearSpeed: number | null;

    angleDegrees: number | null;

    angularSpeedDegrees: number | null;

    moving: boolean | null;

    rotating: boolean | null;

    contacts: EnvironmentContactCounts;
}

export function createEnvironmentInteractionDiagnostics(
    objects: readonly EnvironmentObject[],

    world: DiagnosticWorld,

    scale: number,
): EnvironmentInteractionDiagnostic[] {

    if (
        !Number.isFinite(scale) ||
        scale <= 0
    ) {
        throw new RangeError(
            "Invalid environmental diagnostic scale",
        );
    }

    return [...objects]
        .sort(
            (first, second) =>
                first.id < second.id
                    ? -1
                    : first.id > second.id
                        ? 1
                        : 0,
        )
        .map(object => {
            const body =
                world.bodyOf(
                    object.bodyId,
                );

            if (!body) {
                return {
                    id: object.id,

                    bodyId: object.bodyId,

                    missingBody: true,

                    x: object.x,

                    y: object.y,

                    mass: null,

                    velocityX: null,

                    velocityY: null,

                    linearSpeed: null,

                    angleDegrees: null,

                    angularSpeedDegrees: null,

                    moving: null,

                    rotating: null,

                    contacts:
                        createEmptyContactCounts(),
                };
            }

            const position =
                body.getPosition();

            const velocity =
                body.getLinearVelocity();

            const velocityX =
                velocity.x * scale;

            const velocityY =
                velocity.y * scale;

            const linearSpeed =
                Math.hypot(
                    velocityX,
                    velocityY,
                );

            const angleDegrees =
                body.getAngle() *
                180 / Math.PI;

            const angularSpeedDegrees =
                body.getAngularVelocity() *
                180 / Math.PI;

            return {
                id: object.id,

                bodyId: object.bodyId,

                missingBody: false,

                x: position.x * scale,

                y: position.y * scale,

                mass: body.getMass(),

                velocityX,

                velocityY,

                linearSpeed,

                angleDegrees,

                angularSpeedDegrees,

                moving:
                    linearSpeed > 0.1,

                rotating:
                    Math.abs(
                        angularSpeedDegrees,
                    ) > 0.1,

                contacts:
                    collectEnvironmentContacts(
                        body,
                    ),
            };
        });
}

export interface HiddenLootCoverageDiagnostic {
    id: string;

    mapId: string;

    sourceObjectId: string;

    x: number;

    y: number;

    radius: number;

    covered: boolean;

    geometryCovered: boolean;

    coverageConsistent: boolean;

    coveringObjectCount: number;

    coveringObjectIds: string[];

    coveredBySourceObject: boolean;
}

export function createHiddenLootCoverageDiagnostics(
    slots: Readonly<HiddenItemSlots>,

    objects: readonly EnvironmentObject[],
): HiddenLootCoverageDiagnostic[] {

    return Object.values(slots)
        .sort(
            (first, second) =>
                first.id < second.id
                    ? -1
                    : first.id > second.id
                        ? 1
                        : 0,
        )
        .map(slot => {
            const coveringObjectIds =
                objects
                    .filter(
                        object =>
                            object.mapId ===
                                slot.mapId &&

                            objectCoversItemSlot(
                                slot,

                                object,
                            ),
                    )
                    .map(
                        object => object.id,
                    )
                    .sort();

            const geometryCovered =
                coveringObjectIds.length > 0;

            return {
                id: slot.id,

                mapId: slot.mapId,

                sourceObjectId:
                    slot.sourceObjectId,

                x: slot.x,

                y: slot.y,

                radius: slot.radius,

                covered: slot.covered,

                geometryCovered,

                coverageConsistent:
                    slot.covered ===
                    geometryCovered,

                coveringObjectCount:
                    coveringObjectIds.length,

                coveringObjectIds,

                coveredBySourceObject:
                    coveringObjectIds.includes(
                        slot.sourceObjectId,
                    ),
            };
        });
}