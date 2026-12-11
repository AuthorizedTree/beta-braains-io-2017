
import {
    mkdirSync,
    writeFileSync
} from "node:fs";

import {
    createPushingLab
} from "./lib/pushing-lab.mjs";

import {
    getTwoHousesPhysicsProfile
} from "../src/environment/object-physics-profiles.ts";

const representatives = [
    183,
    529,
    129,
    456,
    296,
    513
];

const PUSH_TICKS = 20;
const RELEASE_TICKS = 10;

const results = representatives.map(gid => {
    const lab = createPushingLab({
        cratePositions: [
            { x: 360, y: 300, gid }
        ],

        includeWall: false
    });

    const initial =
        lab.snapshot().objects[0];

    // Apply identical movement for one second.
    for (let i = 0; i < PUSH_TICKS; i++) {
        lab.step([[127, 0]]);
    }

    const pushed =
        lab.snapshot().objects[0];

    // Observe the object after input stops.
    for (let i = 0; i < RELEASE_TICKS; i++) {
        lab.step([[0, 0]]);
    }

    const released =
        lab.snapshot().objects[0];

    return {
        gid,

        profile:
            getTwoHousesPhysicsProfile(gid),

        mass: initial.mass,

        density: initial.density,

        friction: initial.friction,

        linearDamping:
            initial.linearDamping,

        angularDamping:
            initial.angularDamping,

        pushDisplacement:
            pushed.displacement,

        speedAfterPush:
            pushed.speed,

        finalDisplacement:
            released.displacement,

        remainingSpeed:
            released.speed
    };
});

console.log("");
console.log("Environmental Physics Comparison");
console.log("--------------------------------");

console.table(
    results.map(result => ({
        GID: result.gid,

        Profile: result.profile,

        Mass: result.mass.toFixed(3),

        Density: result.density,

        PushDistance:
            result.pushDisplacement.toFixed(2),

        PushSpeed:
            result.speedAfterPush.toFixed(2),

        FinalDistance:
            result.finalDisplacement.toFixed(2),

        RemainingSpeed:
            result.remainingSpeed.toFixed(2)
    }))
);

mkdirSync(".moddio", {
    recursive: true
});

const output =
    ".moddio/object-physics-comparison.json";

writeFileSync(
    output,
    JSON.stringify(
        {
            pushTicks: PUSH_TICKS,
            releaseTicks: RELEASE_TICKS,
            results
        },
        null,
        2
    ),
    "utf8"
);

console.log("");
console.log(`Report: ${output}`);
