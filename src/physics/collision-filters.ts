import type {
    planck
} from "@moddio/sim/planck";

export const COLLISION_BITS = {
    WALL: 0x0001,

    PLAYER: 0x0002,

    ENVIRONMENT_OBJECT: 0x0004,

    MELEE_WEAPON: 0x0008,

    ZOMBIE: 0x0010,
} as const;

export function getPlayerCollisionFilter(
    faction: "human" | "zombie",

    meleeEnabled: boolean
) {
    const isZombie =
        faction === "zombie";

    return {
        filterCategoryBits:
            COLLISION_BITS.PLAYER |
            (isZombie
                ? COLLISION_BITS.ZOMBIE
                : 0),
                
        filterMaskBits:
            COLLISION_BITS.WALL |
            COLLISION_BITS.PLAYER |
            COLLISION_BITS.ENVIRONMENT_OBJECT |
            (meleeEnabled
                ? COLLISION_BITS.MELEE_WEAPON
                : 0)
    };
}

type PlayerPhysicsWorld =
    ReturnType<
        ReturnType<typeof planck>["create"]
    >;

type PlayerPhysicsBody =
    ReturnType<PlayerPhysicsWorld["createBody"]>;

/**
 * Keep the player's physical collision filter
 * synchronized with their current faction.
 */
export function synchronizePlayerCollisionFilter(
    body: PlayerPhysicsBody,

    faction: "human" | "zombie",

    meleeEnabled: boolean
): void {
    const filter =
        getPlayerCollisionFilter(
            faction,
            meleeEnabled
        );

    let fixture = body.getFixtureList();

    while (fixture) {
        // Update only the player's circular body,
        // not their attached melee weapon.
        if (
            fixture.getShape().getType() === "circle"
        ) {
            const categoryChanged =
                fixture.getFilterCategoryBits() !==
                filter.filterCategoryBits;

            const maskChanged =
                fixture.getFilterMaskBits() !==
                filter.filterMaskBits;

            if (categoryChanged || maskChanged) {
                fixture.setFilterData({
                    categoryBits:
                        filter.filterCategoryBits,

                    maskBits:
                        filter.filterMaskBits,

                    groupIndex:
                        fixture.getFilterGroupIndex()
                });
            }
        }

        fixture = fixture.getNext();
    }
}