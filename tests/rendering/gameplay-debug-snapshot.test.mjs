import test from "node:test";

import assert from "node:assert/strict";

import {
    GAMEPLAY_DEBUG_SNAPSHOT_VERSION,

    GAMEPLAY_DEBUG_CATEGORIES,

    createGameplayDebugMetadata,

    createGameplayDebugSnapshot,

    createAvailableDiagnosticSection,

    createDisabledDiagnosticSection,

    createUnavailableDiagnosticSection,

    createNotCollectedDiagnosticSection

} from "../../client/debugging/gameplay-debug-snapshot.ts";


test(
    "creates a versioned diagnostic snapshot",
    () => {
        const snapshot =
            createGameplayDebugSnapshot();

        assert.equal(
            snapshot.schemaVersion,

            GAMEPLAY_DEBUG_SNAPSHOT_VERSION
        );

        assert.equal(
            snapshot.schemaVersion,
            1
        );
    }
);


test(
    "creates default diagnostic metadata",
    () => {
        const metadata =
            createGameplayDebugMetadata();

        assert.deepEqual(
            metadata,

            {
                source: "client-render",

                mapId: null,

                observedTick: null,

                localFrame: null,

                localPlayerId: null
            }
        );
    }
);


test(
    "includes every standardized diagnostic category",
    () => {
        const snapshot =
            createGameplayDebugSnapshot();

        assert.deepEqual(
            Object.keys(snapshot.sections),

            [...GAMEPLAY_DEBUG_CATEGORIES]
        );

        assert.equal(
            Object.keys(snapshot.sections).length,

            9
        );
    }
);


test(
    "marks missing categories as not collected",
    () => {
        const snapshot =
            createGameplayDebugSnapshot();

        for (
            const category of
            GAMEPLAY_DEBUG_CATEGORIES
        ) {
            assert.deepEqual(
                snapshot.sections[category],

                createNotCollectedDiagnosticSection()
            );
        }
    }
);


test(
    "preserves an available empty diagnostic payload",
    () => {
        const section =
            createAvailableDiagnosticSection({});

        assert.deepEqual(
            section,

            {
                status: "available",

                data: {},

                reason: null
            }
        );
    }
);


test(
    "creates disabled diagnostic sections",
    () => {
        const section =
            createDisabledDiagnosticSection();

        assert.equal(
            section.status,
            "disabled"
        );

        assert.equal(
            section.data,
            null
        );

        assert.equal(
            section.reason,

            "Diagnostic category disabled"
        );
    }
);


test(
    "preserves reasons for unavailable diagnostics",
    () => {
        const section =
            createUnavailableDiagnosticSection(
                "Physics body not available"
            );

        assert.deepEqual(
            section,

            {
                status: "unavailable",

                data: null,

                reason: "Physics body not available"
            }
        );
    }
);


test(
    "supports multiple diagnostic availability states",
    () => {
        const snapshot =
            createGameplayDebugSnapshot(
                {},

                {
                    player:
                        createAvailableDiagnosticSection({
                            alive: true
                        }),

                    melee:
                        createDisabledDiagnosticSection(),

                    movement:
                        createUnavailableDiagnosticSection(
                            "Physics transform unavailable"
                        )
                }
            );

        assert.equal(
            snapshot.sections.player.status,
            "available"
        );

        assert.equal(
            snapshot.sections.melee.status,
            "disabled"
        );

        assert.equal(
            snapshot.sections.movement.status,
            "unavailable"
        );

        assert.equal(
            snapshot.sections.network.status,
            "not-collected"
        );
    }
);


test(
    "preserves fractional observed simulation ticks",
    () => {
        const metadata =
            createGameplayDebugMetadata({
                mapId: "fortress-v2",

                observedTick: 240.75,

                localFrame: 241,

                localPlayerId: "player-a"
            });

        assert.equal(
            metadata.observedTick,
            240.75
        );

        assert.equal(
            metadata.localFrame,
            241
        );

        assert.equal(
            metadata.localPlayerId,
            "player-a"
        );

        assert.equal(
            metadata.mapId,
            "fortress-v2"
        );
    }
);


test(
    "normalizes invalid observed ticks",
    () => {
        for (const tick of [
            -1,

            NaN,

            Infinity,

            -Infinity
        ]) {
            const metadata =
                createGameplayDebugMetadata({
                    observedTick: tick
                });

            assert.equal(
                metadata.observedTick,
                null
            );
        }
    }
);


test(
    "normalizes invalid client frames",
    () => {
        for (const frame of [
            -1,

            1.5,

            NaN,

            Infinity,

            Number.MAX_SAFE_INTEGER + 1
        ]) {
            const metadata =
                createGameplayDebugMetadata({
                    localFrame: frame
                });

            assert.equal(
                metadata.localFrame,
                null
            );
        }
    }
);


test(
    "preserves a captured snapshot after source data changes",
    () => {
        const source = {
            health: 100,

            position: {
                x: 100,

                y: 200
            },

            move: [1, 0]
        };

        const snapshot =
            createGameplayDebugSnapshot(
                {},

                {
                    player:
                        createAvailableDiagnosticSection(
                            source
                        )
                }
            );

        // Modify the original source after capture.
        source.health = 0;

        source.position.x = 500;

        source.move[0] = 0;

        assert.deepEqual(
            snapshot.sections.player.data,

            {
                health: 100,

                position: {
                    x: 100,

                    y: 200
                },

                move: [1, 0]
            }
        );
    }
);


test(
    "creates independent diagnostic snapshots",
    () => {
        const first =
            createGameplayDebugSnapshot();

        const second =
            createGameplayDebugSnapshot();

        assert.notStrictEqual(
            first,
            second
        );

        assert.notStrictEqual(
            first.metadata,
            second.metadata
        );

        assert.notStrictEqual(
            first.sections,
            second.sections
        );

        assert.notStrictEqual(
            first.sections.player,

            second.sections.player
        );
    }
);


test(
    "produces deterministic diagnostic snapshots",
    () => {
        const metadata = {
            mapId: "fortress-v2",

            observedTick: 100,

            localFrame: 101,

            localPlayerId: "player-a"
        };

        const sections = {
            player:
                createAvailableDiagnosticSection({
                    alive: true,

                    health: 100
                })
        };

        const first =
            createGameplayDebugSnapshot(
                metadata,

                sections
            );

        const second =
            createGameplayDebugSnapshot(
                metadata,

                sections
            );

        assert.deepEqual(
            first,
            second
        );

        assert.equal(
            JSON.stringify(first),

            JSON.stringify(second)
        );
    }
);


test(
    "creates JSON-serializable diagnostic snapshots",
    () => {
        const snapshot =
            createGameplayDebugSnapshot(
                {
                    mapId: "fortress-v2",

                    observedTick: 100
                },

                {
                    environment:
                        createAvailableDiagnosticSection({
                            objectCount: 0,

                            objects: []
                        })
                }
            );

        const serialized =
            JSON.stringify(snapshot);

        const restored =
            JSON.parse(serialized);

        assert.deepEqual(
            restored,

            snapshot
        );
    }
);


test(
    "freezes snapshot containers and section envelopes",
    () => {
        const snapshot =
            createGameplayDebugSnapshot();

        assert.equal(
            Object.isFrozen(snapshot),
            true
        );

        assert.equal(
            Object.isFrozen(snapshot.metadata),
            true
        );

        assert.equal(
            Object.isFrozen(snapshot.sections),
            true
        );

        assert.equal(
            Object.isFrozen(
                snapshot.sections.player
            ),

            true
        );
    }
);