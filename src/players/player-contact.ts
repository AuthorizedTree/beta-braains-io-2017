
import type {
    PlayerState
} from "./player-state.ts";

/**
 * A minimal contact interface used
 * by the player contact detector.
 */
interface PlayerPhysicsFixture {
    isSensor(): boolean;

    getShape(): {
        getType(): string;
    };
}

interface PlayerPhysicsContact {
    isTouching(): boolean;

    isEnabled?(): boolean;

    getFixtureA(): PlayerPhysicsFixture;

    getFixtureB(): PlayerPhysicsFixture;
}

/**
 * A linked physical contact associated
 * with a physics body.
 */
interface PlayerContactEdge {
    other: PlayerContactBody;

    contact: PlayerPhysicsContact;

    next: PlayerContactEdge | null;
}

/**
 * Required physical body capabilities.
 */
interface PlayerContactBody {
    getContactList():
        PlayerContactEdge | null;
}

/**
 * Minimal physics world interface.
 */
export interface PlayerContactWorld {
    bodyOf(
        bodyId: number
    ): PlayerContactBody | null | undefined;
}

/**
 * Stable pair of touching players.
 */
export interface PlayerContactPair {
    readonly firstId: string;

    readonly secondId: string;
}

/**
 * A valid zombie-to-human contact candidate.
 *
 * This represents a possible infection,
 * not a completed transformation.
 */
export interface InfectionContact {
    readonly zombieId: string;

    readonly humanId: string;
}

/**
 * Collect actual contacts between
 * active player physics bodies.
 *
 * Environmental and static body contacts
 * are excluded.
 */
export function collectPlayerContacts(
    players: Readonly<
        Record<string, PlayerState>
    >,

    world: PlayerContactWorld

): PlayerContactPair[] {
    const playerIds =
        Object.keys(players).sort();

    const activeBodies =
        new Map<string, PlayerContactBody>();

    const idsByBody =
        new Map<PlayerContactBody, string>();

    for (const id of playerIds) {
        const player = players[id];

        if (!player.alive) {
            continue;
        }

        const body =
            world.bodyOf(player.body);

        if (!body) {
            continue;
        }

        if (idsByBody.has(body)) {
            throw new Error(
                "Duplicate player physics body"
            );
        }

        activeBodies.set(id, body);

        idsByBody.set(body, id);
    }

    const contacts: PlayerContactPair[] = [];

    const seen = new Set<string>();

    for (const id of playerIds) {
        const body = activeBodies.get(id);

        if (!body) {
            continue;
        }

        let edge = body.getContactList();

        while (edge) {
            const otherId =
                idsByBody.get(edge.other);

            const contact = edge.contact;

            if (
                otherId !== undefined &&
                otherId !== id &&

                contact.isTouching() &&

                contact.isEnabled?.() !== false &&

                !contact.getFixtureA().isSensor() &&

                !contact.getFixtureB().isSensor() &&

                contact.getFixtureA()
                    .getShape()
                    .getType() === "circle" &&

                contact.getFixtureB()
                    .getShape()
                    .getType() === "circle"
            ) {
                const [firstId, secondId] =
                    id < otherId
                        ? [id, otherId]
                        : [otherId, id];

                const key = JSON.stringify([
                    firstId,
                    secondId
                ]);

                if (!seen.has(key)) {
                    seen.add(key);

                    contacts.push({
                        firstId,
                        secondId
                    });
                }
            }

            edge = edge.next;
        }
    }

    contacts.sort((a, b) => {
        if (a.firstId !== b.firstId) {
            return a.firstId < b.firstId
                ? -1
                : 1;
        }

        if (a.secondId === b.secondId) {
            return 0;
        }

        return a.secondId < b.secondId
            ? -1
            : 1;
    });

    return contacts;
}

/**
 * Identify contacts that could cause
 * human-to-zombie infection.
 *
 * No player state is modified here.
 */
export function collectInfectionContacts(
    players: Readonly<
        Record<string, PlayerState>
    >,

    contacts: readonly PlayerContactPair[],

    allowInfection: boolean

): InfectionContact[] {
    if (!allowInfection) {
        return [];
    }

    const infectionContacts:
        InfectionContact[] = [];

    for (const contact of contacts) {
        const first =
            players[contact.firstId];

        const second =
            players[contact.secondId];

        if (
            !first ||
            !second ||
            !first.alive ||
            !second.alive ||
            contact.firstId === contact.secondId
        ) {
            continue;
        }

        if (
            first.faction === "zombie" &&
            second.faction === "human"
        ) {
            infectionContacts.push({
                zombieId: contact.firstId,

                humanId: contact.secondId
            });

        } else if (
            first.faction === "human" &&
            second.faction === "zombie"
        ) {
            infectionContacts.push({
                zombieId: contact.secondId,

                humanId: contact.firstId
            });
        }
    }

    return infectionContacts;
}
