/**
 * Centralized browser gameplay debugging configuration.
 *
 * Debugging configuration is independent of authoritative
 * simulation state and gameplay permissions.
 */

export interface GameplayDebugConfig {
    readonly localDevelopment: boolean;

    readonly showCollisions: boolean;

    readonly showInputDebug: boolean;

    readonly showLifecycleDebug: boolean;

    readonly showContactDebug: boolean;

    readonly showMeleeDebug: boolean;

    readonly showRangedDebug: boolean;

    readonly showEnvironmentDebug: boolean;

    readonly showPhysicsDebug: boolean;

    readonly showEnvironmentInteractionDebug: boolean;
}


/**
 * Determine whether debugging is requested from
 * a supported local development hostname.
 */
export function isLocalDebugHost(
    hostname: string
): boolean {
    const normalizedHostname =
        hostname.toLowerCase();

    return (
        normalizedHostname === "localhost" ||

        normalizedHostname === "127.0.0.1" ||

        normalizedHostname === "::1" ||

        normalizedHostname === "[::1]"
    );
}


/**
 * Resolve browser debugging configuration.
 *
 * This function is pure and does not access
 * browser globals or modify gameplay state.
 */
export function resolveGameplayDebugConfig(
    hostname: string,

    search: string
): GameplayDebugConfig {
    const localDevelopment =
        isLocalDebugHost(hostname);

    const parameters =
        new URLSearchParams(search);

    /**
     * Preserve the existing explicit
     * query parameter activation convention.
     */
    function isRequested(
        name: string
    ): boolean {
        return parameters.get(name) === "1";
    }

    // Independent debugging categories.
    const showCollisions =
        localDevelopment &&

        isRequested("collisions");

    const showInputDebug =
        localDevelopment &&

        isRequested("inputDebug");

    const showLifecycleDebug =
        showInputDebug &&

        isRequested("lifecycleDebug");

    const showEnvironmentDebug =
        localDevelopment &&

        isRequested("environmentDebug");

    // Player and combat debugging categories.
    const showContactDebug =
        showInputDebug &&

        isRequested("contactDebug");

    const showMeleeDebug =
        showInputDebug &&

        isRequested("meleeDebug");

    const showRangedDebug =
        showInputDebug &&

        isRequested("rangedDebug");

    // Environmental debugging categories.
    const showPhysicsDebug =
        showEnvironmentDebug &&

        isRequested("physicsDebug");

    const showEnvironmentInteractionDebug =
        showEnvironmentDebug &&

        isRequested("interactionDebug");

    return Object.freeze({
        localDevelopment,

        showCollisions,

        showInputDebug,

        showLifecycleDebug,

        showContactDebug,

        showMeleeDebug,

        showRangedDebug,

        showEnvironmentDebug,

        showPhysicsDebug,

        showEnvironmentInteractionDebug
    });
}