import assert from "node:assert/strict";

import {
    readFileSync,
    writeFileSync,
    mkdirSync,
    copyFileSync,
    existsSync,
    unlinkSync,
} from "node:fs";

import {
    spawnSync,
} from "node:child_process";

import {
    createHash,
} from "node:crypto";

import {
    resolve,
} from "node:path";


const SIM_PATH =
    resolve("sim.ts");

const REPORT_DIRECTORY =
    resolve("reports/rollback");

const BACKUP_PATH =
    resolve(
        REPORT_DIRECTORY,
        "sim.ts.rollback-backup",
    );

const REPETITIONS = 2;


const DEFAULT_FLAGS = {
    ENABLE_ENVIRONMENT_SYNC_TEST: false,

    ENABLE_FACTION_TEST: false,

    ENABLE_KNOCKBACK_TEST: false,

    ENABLE_MELEE_TEST: false,

    ENABLE_RANDOMIZED_MELEE_TEST: false,

    ENABLE_MELEE_STUN_TEST: false,

    ENABLE_MELEE_SLOW_TEST: false,

    ENABLE_RANGED_TEST: false,

    ENABLE_RANDOMIZED_RANGED_TEST: false,

    ENABLE_RANGED_STATUS_EFFECT_TEST: false,
};


const PROFILES = [
    {
        name: "normal-lobby",

        flags: {},
    },

    {
        name: "infection",

        flags: {
            ENABLE_FACTION_TEST: true,
        },
    },

    {
        name: "debris",

        flags: {
            ENABLE_ENVIRONMENT_SYNC_TEST: true,

            ENABLE_FACTION_TEST: true,

            ENABLE_KNOCKBACK_TEST: true,
        },
    },

    {
        name: "melee",

        flags: {
            ENABLE_ENVIRONMENT_SYNC_TEST: true,

            ENABLE_FACTION_TEST: true,

            ENABLE_MELEE_TEST: true,

            ENABLE_RANDOMIZED_MELEE_TEST: true,
        },
    },

    {
        name: "melee-effects",

        flags: {
            ENABLE_ENVIRONMENT_SYNC_TEST: true,

            ENABLE_FACTION_TEST: true,

            ENABLE_MELEE_TEST: true,

            ENABLE_RANDOMIZED_MELEE_TEST: true,

            ENABLE_MELEE_STUN_TEST: true,

            ENABLE_MELEE_SLOW_TEST: true,
        },
    },

    {
        name: "ranged-effects",

        flags: {
            ENABLE_ENVIRONMENT_SYNC_TEST: true,

            ENABLE_FACTION_TEST: true,

            ENABLE_RANGED_TEST: true,

            ENABLE_RANDOMIZED_RANGED_TEST: true,

            ENABLE_RANGED_STATUS_EFFECT_TEST: true,
        },
    },

    {
        name: "combined-combat",

        flags: {
            ENABLE_ENVIRONMENT_SYNC_TEST: true,

            ENABLE_FACTION_TEST: true,

            ENABLE_KNOCKBACK_TEST: true,

            ENABLE_MELEE_TEST: true,

            ENABLE_RANDOMIZED_MELEE_TEST: true,

            ENABLE_MELEE_STUN_TEST: true,

            ENABLE_MELEE_SLOW_TEST: true,

            ENABLE_RANGED_TEST: true,

            ENABLE_RANDOMIZED_RANGED_TEST: true,

            ENABLE_RANGED_STATUS_EFFECT_TEST: true,
        },
    },
];

function hashContent(content) {
    return createHash("sha256")
        .update(content)
        .digest("hex");
}


function configureSimulation(
    original,

    overrides,
) {
    const flags = {
        ...DEFAULT_FLAGS,

        ...overrides,
    };

    let source = original;

    for (const [name, enabled] of
        Object.entries(flags)
    ) {
        const pattern =
            new RegExp(
                `(\\bconst\\s+${name}\\s*=\\s*)` +
                `(true|false)(\\s*;)`,

                "g",
            );

        const matches =
            [...source.matchAll(pattern)];

        assert.equal(
            matches.length,

            1,

            `Expected exactly one declaration for ${name}`,
        );

        source =
            source.replace(
                pattern,

                (_, prefix, previous, suffix) =>
                    `${prefix}${enabled}${suffix}`,
            );
    }

    return source;
}

function parseSimulationOutput(output) {
    const cleaned =
        output.replace(
            /\x1b\[[0-9;]*m/g,
            "",
        );

    const comparisons =
        cleaned.match(
            /([\d,]+)\s+frame hashes compared[^\r\n]*?([\d,]+)\s+mismatches/i,
        );

    assert.ok(
        comparisons,

        "Simulation hash comparison summary not found",
    );

    const hashesCompared =
        Number(
            comparisons[1].replaceAll(",", ""),
        );

    const mismatches =
        Number(
            comparisons[2].replaceAll(",", ""),
        );

    const timing =
        cleaned.match(
            /([\d.]+)\s*ms per tick,\s*([\d.]+)\s*ms per rollback/i,
        );

    const stateSize =
        cleaned.match(
            /state\s+([\d,]+)\s+bytes/i,
        );

    const sessions =
        cleaned.match(
            /(\d+)\s+client sessions over\s+(\d+)\s+frames/i,
        );

    const nodeDeterministic =
        /ok\s+node\s+\(V8\):[^\r\n]*every hash identical/i
            .test(cleaned);

    const passed =
        /^\s*PASS\s*$/m.test(cleaned);

    return {
        passed,

        hashesCompared,

        mismatches,

        nodeDeterministic,

        clientSessions:
            sessions
                ? Number(sessions[1])
                : null,

        frames:
            sessions
                ? Number(sessions[2])
                : null,

        tickCostMs:
            timing
                ? Number(timing[1])
                : null,

        rollbackCostMs:
            timing
                ? Number(timing[2])
                : null,

        stateBytes:
            stateSize
                ? Number(
                    stateSize[1]
                        .replaceAll(",", ""),
                )
                : null,
    };
}


function assertSimulationResult(result) {
    assert.equal(
        result.passed,

        true,

        "Simulation test did not report PASS",
    );

    assert.ok(
        result.hashesCompared > 0,

        "No multiplayer hashes were compared",
    );

    assert.equal(
        result.mismatches,

        0,

        "Multiplayer simulation hash mismatch",
    );

    assert.equal(
        result.nodeDeterministic,

        true,

        "Node simulation was not deterministic",
    );
}

function runSimulationProfile(
    profile,

    repetition,
) {
    console.log(
        `\n=== ${profile.name} ` +
        `(${repetition}/${REPETITIONS}) ===`,
    );

    const result =
        spawnSync(
            "npm run test:simulation",

            {
                shell: true,

                encoding: "utf8",

                maxBuffer:
                    32 * 1024 * 1024,
            },
        );

    const output = [
        result.stdout ?? "",

        result.stderr ?? "",
    ].join("\n");

    const logPath =
        resolve(
            REPORT_DIRECTORY,

            `${profile.name}-${repetition}.log`,
        );

    writeFileSync(
        logPath,

        output,

        "utf8",
    );

    console.log(output);

    if (result.error) {
        throw result.error;
    }

    assert.equal(
        result.status,

        0,

        `Simulation failed: ${profile.name}`,
    );

    const metrics =
        parseSimulationOutput(output);

    assertSimulationResult(metrics);

    return {
        profile: profile.name,

        repetition,

        flags: {
            ...DEFAULT_FLAGS,

            ...profile.flags,
        },

        ...metrics,
    };
}

function main() {
    mkdirSync(
        REPORT_DIRECTORY,

        {
            recursive: true,
        },
    );

    assert.ok(
        !existsSync(BACKUP_PATH),

        "Existing rollback backup found. " +
        "Recover the original sim.ts before continuing.",
    );

    const originalBytes =
        readFileSync(SIM_PATH);

    const original =
        originalBytes.toString("utf8");

    const originalHash =
        hashContent(originalBytes);

    copyFileSync(
        SIM_PATH,

        BACKUP_PATH,
    );

    const results = [];

    try {
        for (const profile of PROFILES) {
            const configured =
                configureSimulation(
                    original,

                    profile.flags,
                );

            writeFileSync(
                SIM_PATH,

                configured,

                "utf8",
            );

            for (
                let repetition = 1;

                repetition <= REPETITIONS;

                repetition++
            ) {
                results.push(
                    runSimulationProfile(
                        profile,

                        repetition,
                    ),
                );
            }
        }
    } finally {
        // Restore the exact original file bytes.
        writeFileSync(
            SIM_PATH,

            originalBytes,
        );

        assert.equal(
            hashContent(
                readFileSync(SIM_PATH),
            ),

            originalHash,

            "Original sim.ts was not restored correctly",
        );

        unlinkSync(BACKUP_PATH);

        writeFileSync(
            resolve(
                REPORT_DIRECTORY,

                "summary.json",
            ),

            JSON.stringify(
                results,

                null,

                2,
            ),

            "utf8",
        );

        console.log(
            "\nOriginal sim.ts restored successfully.",
        );
    }

    console.table(
        results.map(result => ({
            profile: result.profile,

            run: result.repetition,

            hashes: result.hashesCompared,

            mismatches: result.mismatches,

            tickMs: result.tickCostMs,

            rollbackMs: result.rollbackCostMs,

            stateBytes: result.stateBytes,
        })),
    );

    const totalHashes =
        results.reduce(
            (total, result) =>
                total + result.hashesCompared,

            0,
        );

    const totalMismatches =
        results.reduce(
            (total, result) =>
                total + result.mismatches,

            0,
        );

    assert.equal(
        results.length,

        PROFILES.length * REPETITIONS,
    );

    assert.equal(
        totalMismatches,

        0,
    );

    console.log(
        "\nSimulation runs:",

        results.length,
    );

    console.log(
        "Total frame hashes compared:",

        totalHashes,
    );

    console.log(
        "Total mismatches:",

        totalMismatches,
    );

    console.log(
        "MULTIPLAYER ROLLBACK REGRESSION: PASS",
    );
}


main();