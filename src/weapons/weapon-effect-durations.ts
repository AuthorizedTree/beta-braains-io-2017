
/**
 * Individual weapon effect duration configuration.
 *
 * Normal weapons have no effect duration bonuses.
 * Fallback durations apply when a weapon has a
 * positive activation chance but no duration modifier.
 */
export const WEAPON_EFFECT_DURATIONS = Object.freeze({
    stun: Object.freeze({
        defaultSeconds: 0,

        fallbackSeconds: 0.5,

        maximumSeconds: 1.5,
    }),

    slow: Object.freeze({
        defaultSeconds: 0,

        fallbackSeconds: 1,

        maximumSeconds: 3,
    }),
});
