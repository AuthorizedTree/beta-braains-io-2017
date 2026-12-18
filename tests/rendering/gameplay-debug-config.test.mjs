import test from "node:test";

import assert from "node:assert/strict";

import {
    isLocalDebugHost,

    resolveGameplayDebugConfig
} from "../../client/debugging/gameplay-debug-config.ts";


const ALL_DEBUG_PARAMETERS =
    "?collisions=1" +
    "&inputDebug=1" +
    "&lifecycleDebug=1" +
    "&contactDebug=1" +
    "&meleeDebug=1" +
    "&rangedDebug=1" +
    "&environmentDebug=1" +
    "&physicsDebug=1" +
    "&interactionDebug=1";


const DISABLED_CONFIGURATION = {
    localDevelopment: false,

    showCollisions: false,

    showInputDebug: false,

    showContactDebug: false,

    showMeleeDebug: false,

    showRangedDebug: false,

    showEnvironmentDebug: false,

    showPhysicsDebug: false,

    showEnvironmentInteractionDebug: false,

    showLifecycleDebug: false,
};


test(
    "recognizes localhost and IPv4 loopback",
    () => {
        assert.equal(
            isLocalDebugHost("localhost"),
            true
        );

        assert.equal(
            isLocalDebugHost("127.0.0.1"),
            true
        );
    }
);


test(
    "recognizes IPv6 loopback",
    () => {
        assert.equal(
            isLocalDebugHost("::1"),
            true
        );

        assert.equal(
            isLocalDebugHost("[::1]"),
            true
        );
    }
);


test(
    "rejects non-local debugging hostnames",
    () => {
        for (const hostname of [
            "example.com",

            "192.168.1.100",

            "localhost.example.com",

            "127.0.0.1.example.com",

            "0.0.0.0",

            ""
        ]) {
            assert.equal(
                isLocalDebugHost(hostname),
                false
            );
        }
    }
);


test(
    "disables all debugging categories by default",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",
                ""
            );

        assert.deepEqual(
            configuration,

            {
                ...DISABLED_CONFIGURATION,

                localDevelopment: true
            }
        );
    }
);


test(
    "disables all debugging categories on remote hosts",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "example.com",

                ALL_DEBUG_PARAMETERS
            );

        assert.deepEqual(
            configuration,

            DISABLED_CONFIGURATION
        );
    }
);


test(
    "enables all requested debugging categories locally",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "127.0.0.1",

                ALL_DEBUG_PARAMETERS
            );

        assert.deepEqual(
            configuration,

            {
                localDevelopment: true,

                showCollisions: true,

                showInputDebug: true,

                showContactDebug: true,

                showMeleeDebug: true,

                showRangedDebug: true,

                showEnvironmentDebug: true,

                showPhysicsDebug: true,

                showEnvironmentInteractionDebug: true,

                showLifecycleDebug: true,
            }
        );
    }
);


test(
    "allows collision debugging independently",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?collisions=1"
            );

        assert.equal(
            configuration.showCollisions,
            true
        );

        assert.equal(
            configuration.showInputDebug,
            false
        );

        assert.equal(
            configuration.showEnvironmentDebug,
            false
        );
    }
);


test(
    "requires input debugging for its dependent categories",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?contactDebug=1" +
                "&meleeDebug=1" +
                "&rangedDebug=1"
            );

        assert.equal(
            configuration.showInputDebug,
            false
        );

        assert.equal(
            configuration.showContactDebug,
            false
        );

        assert.equal(
            configuration.showMeleeDebug,
            false
        );

        assert.equal(
            configuration.showRangedDebug,
            false
        );
    }
);


test(
    "does not automatically enable dependent input diagnostics",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?inputDebug=1"
            );

        assert.equal(
            configuration.showInputDebug,
            true
        );

        assert.equal(
            configuration.showContactDebug,
            false
        );

        assert.equal(
            configuration.showMeleeDebug,
            false
        );

        assert.equal(
            configuration.showRangedDebug,
            false
        );
    }
);


test(
    "requires environment debugging for physics and interaction diagnostics",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?physicsDebug=1" +
                "&interactionDebug=1"
            );

        assert.equal(
            configuration.showEnvironmentDebug,
            false
        );

        assert.equal(
            configuration.showPhysicsDebug,
            false
        );

        assert.equal(
            configuration
                .showEnvironmentInteractionDebug,

            false
        );
    }
);


test(
    "allows environmental debugging independently of input debugging",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?environmentDebug=1" +
                "&physicsDebug=1" +
                "&interactionDebug=1"
            );

        assert.equal(
            configuration.showEnvironmentDebug,
            true
        );

        assert.equal(
            configuration.showPhysicsDebug,
            true
        );

        assert.equal(
            configuration
                .showEnvironmentInteractionDebug,

            true
        );

        assert.equal(
            configuration.showInputDebug,
            false
        );
    }
);


test(
    "requires explicit query parameter value of one",
    () => {
        for (const value of [
            "0",

            "true",

            "yes",

            "2",

            ""
        ]) {
            const configuration =
                resolveGameplayDebugConfig(
                    "localhost",

                    `?inputDebug=${value}`
                );

            assert.equal(
                configuration.showInputDebug,
                false
            );
        }
    }
);


test(
    "preserves first-value behavior for repeated query parameters",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?inputDebug=0&inputDebug=1"
            );

        assert.equal(
            configuration.showInputDebug,
            false
        );
    }
);


test(
    "returns immutable debugging configuration",
    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?inputDebug=1"
            );

        assert.equal(
            Object.isFrozen(configuration),

            true
        );

        assert.throws(
            () => {
                configuration.showInputDebug = false;
            },

            TypeError
        );
    }
);


test(
    "resolves debugging configuration deterministically",
    () => {
        const first =
            resolveGameplayDebugConfig(
                "localhost",

                ALL_DEBUG_PARAMETERS
            );

        const second =
            resolveGameplayDebugConfig(
                "localhost",

                ALL_DEBUG_PARAMETERS
            );

        assert.deepEqual(first, second);

        assert.notStrictEqual(first, second);
    }
);

test(
    "requires input debugging for lifecycle diagnostics",

    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?lifecycleDebug=1"
            );

        assert.equal(
            configuration.showLifecycleDebug,

            false
        );
    }
);


test(
    "enables explicitly requested local lifecycle diagnostics",

    () => {
        const configuration =
            resolveGameplayDebugConfig(
                "localhost",

                "?inputDebug=1&lifecycleDebug=1"
            );

        assert.equal(
            configuration.showInputDebug,

            true
        );

        assert.equal(
            configuration.showLifecycleDebug,

            true
        );
    }
);