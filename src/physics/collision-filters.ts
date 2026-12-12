// src/physics/collision-filters.ts

export const COLLISION_BITS = {
    WALL: 0x0001,
    PLAYER: 0x0002,
    ENVIRONMENT_OBJECT: 0x0004,
    MELEE_WEAPON: 0x0008
} as const;