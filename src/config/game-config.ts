
export const GAME_CONFIG = {
    identity: {
        name: "beta-braains-io-2017",
        title: "Beta Braains.io"
    },

    simulation: {
        tickRate: 20,
        maxPlayers: 32
    },

    world: {
        initialMapId: "fortress-v2",
        physicsScale: 30
    },

    player: {
        // Provisional development values.
        radius: 20,
        movementSpeed: 180,

        startingHealth: 100,
        startingStamina: 100
    },

    camera: {
        defaultZoom: 1,
        minimumZoom: 0.5,
        maximumZoom: 2
    }
} as const;
