
import {
    COLLISION_BITS,
} from "../physics/collision-filters.ts";

import type {
    PlayerState,
} from "../players/player-state.ts";

import {
    getEquippedMeleeWeapon,

    getEquippedMeleeStatistics,

    type MeleeEquipmentState,
} from "../weapons/melee-equipment-state.ts";

import type {
    MeleeStunContact,
} from "./melee-stun-state.ts";

/**
 * Minimal structural Planck interfaces.
 *
 * These expose only the methods required
 * by melee contact collection.
 */
interface StunContactFixture {
    getBody(): unknown;

    getFilterCategoryBits(): number;

    isSensor(): boolean;
}

interface StunPhysicsContact {
    isTouching(): boolean;

    getFixtureA(): StunContactFixture;

    getFixtureB(): StunContactFixture;
}

interface StunContactEdge {
    contact: StunPhysicsContact;

    next:
        | StunContactEdge
        | null
        | undefined;
}

interface StunPhysicsBody {
    getContactList():
        | StunContactEdge
        | null
        | undefined;
}

export interface MeleeStunPhysicsWorld {
    bodyOf(
        bodyId: number,
    ):
        | StunPhysicsBody
        | null
        | undefined;
}

type StunContactPlayer = Pick<
    PlayerState,

    "body" |
    "alive" |
    "faction"
>;

/**
 * Identifies a held melee weapon fixture.
 */
function isMeleeWeaponFixture(
    fixture: StunContactFixture,
): boolean {
    return (
        fixture.getFilterCategoryBits() &
        COLLISION_BITS.MELEE_WEAPON
    ) !== 0;
}

/**
 * Identifies an actual zombie body fixture.
 *
 * Zombies retain the ordinary PLAYER bit.
 */
function isZombieBodyFixture(
    fixture: StunContactFixture,
): boolean {
    const category =
        fixture.getFilterCategoryBits();

    return (
        (category & COLLISION_BITS.PLAYER) !== 0 &&

        (category & COLLISION_BITS.ZOMBIE) !== 0 &&

        (category & COLLISION_BITS.MELEE_WEAPON) === 0
    );
}

/**
 * Collects touching weapon-to-zombie contacts
 * from the authoritative physical world.
 *
 * No proximity approximation, visual overlap,
 * or manually calculated weapon range is used.
 */
export function collectMeleeStunContacts(
    players: Readonly<
        Record<string, StunContactPlayer>
    >,

    world: MeleeStunPhysicsWorld,

    equipment: MeleeEquipmentState,

    enabled: boolean,
): MeleeStunContact[] {
    if (!enabled) {
        return [];
    }

    const playerIds =
        Object.keys(players).sort();

    const zombieBodies =
        new Map<unknown, string>();

    for (const id of playerIds) {
        const player =
            players[id];

        if (
            !player.alive ||

            player.faction !== "zombie"
        ) {
            continue;
        }

        const body =
            world.bodyOf(
                player.body,
            );

        if (body) {
            zombieBodies.set(
                body,

                id,
            );
        }
    }

    const contacts =
        new Map<string, MeleeStunContact>();

    for (const attackerId of playerIds) {
        const attacker =
            players[attackerId];

        if (
            !attacker.alive ||

            attacker.faction !== "human"
        ) {
            continue;
        }

        const weapon =
            getEquippedMeleeWeapon(
                equipment,

                attackerId,
            );

        const statistics =
            getEquippedMeleeStatistics(
                equipment,

                attackerId,
            );

        if (!weapon || !statistics) {
            continue;
        }

        const attackerBody =
            world.bodyOf(
                attacker.body,
            );

        if (!attackerBody) {
            continue;
        }

        let edge =
            attackerBody.getContactList();

        while (edge) {
            const contact =
                edge.contact;

            edge =
                edge.next;

            if (!contact.isTouching()) {
                continue;
            }

            const first =
                contact.getFixtureA();

            const second =
                contact.getFixtureB();

            if (
                first.isSensor() ||

                second.isSensor()
            ) {
                continue;
            }

            let weaponFixture:
                StunContactFixture | undefined;

            let targetFixture:
                StunContactFixture | undefined;

            if (
                first.getBody() === attackerBody &&

                isMeleeWeaponFixture(first)
            ) {
                weaponFixture = first;

                targetFixture = second;
            } else if (
                second.getBody() === attackerBody &&

                isMeleeWeaponFixture(second)
            ) {
                weaponFixture = second;

                targetFixture = first;
            }

            if (
                !weaponFixture ||

                !targetFixture ||

                !isZombieBodyFixture(
                    targetFixture,
                )
            ) {
                continue;
            }

            const targetId =
                zombieBodies.get(
                    targetFixture.getBody(),
                );

            if (
                targetId === undefined ||

                targetId === attackerId
            ) {
                continue;
            }

            const key =
                JSON.stringify([
                    attackerId,

                    targetId,
                ]);

            if (contacts.has(key)) {
                continue;
            }
            contacts.set(key, {
                attackerId,

                targetId,

                instanceId:
                    weapon.instanceId,

                seed:
                    weapon.seed,

                chancePercent:
                    statistics.stunChancePercent,

                durationSeconds:
                    statistics.stunDurationSeconds,

                slowChancePercent:
                    statistics.slowChancePercent,

                slowDurationSeconds:
                    statistics.slowDurationSeconds,
            });

        }
    }

    return [...contacts.values()].sort(
        (first, second) => {
            if (
                first.attackerId !==
                second.attackerId
            ) {
                return first.attackerId <
                    second.attackerId
                    ? -1
                    : 1;
            }

            return first.targetId <
                second.targetId
                ? -1
                : first.targetId >
                    second.targetId
                    ? 1
                    : 0;
        },
    );
}
