
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    WEAPON_GENERATION_VERSION,

    generateWeaponModifiers,

    generateWeaponRoll,

    isWeaponModifierCountValid,
} from "../../src/weapons/weapon-modifier-generation.ts";

import {
    WEAPON_MODIFIER_ELIGIBILITY,

    getEligibleWeaponModifiers,
} from "../../src/weapons/weapon-modifier-eligibility.ts";

import {
    canSelectWeaponModifier,

    validateWeaponModifierDependencies,
} from "../../src/weapons/weapon-modifier-dependencies.ts";

import {
    isWeaponModifierValueInRange,
} from "../../src/weapons/weapon-modifier-ranges.ts";

import {
    createWeaponInstance,
} from "../../src/weapons/weapon-instance.ts";

import {
    calculateEffectiveWeaponStatistics,
} from "../../src/weapons/weapon-effective-statistics.ts";

import {
    WEAPON_EFFECT_DURATIONS,
} from "../../src/weapons/weapon-effect-durations.ts";


const WEAPON_IDS =
    Object.keys(
        WEAPON_MODIFIER_ELIGIBILITY,
    );

const RARITIES = [
    "normal",

    "special",

    "rare",

    "legendary",
];

const EFFECT_PAIRS = [
    ["stunChance", "stunDuration"],

    ["slowChance", "slowDuration"],
];


function findModifier(
    modifiers,

    modifierId,
) {
    return modifiers.find(
        modifier =>
            modifier.modifierId === modifierId,
    );
}


test("dependent generation uses version nine", () => {
    assert.equal(
        WEAPON_GENERATION_VERSION,
        10,
    );
});


test("all weapons preserve their rarity modifier counts", () => {
    for (const weaponId of WEAPON_IDS) {
        for (const rarity of RARITIES) {
            for (
                let seed = 0;
                seed < 1000;
                seed++
            ) {
                const modifiers =
                    generateWeaponModifiers(
                        weaponId,

                        rarity,

                        seed,
                    );

                assert.equal(
                    isWeaponModifierCountValid(
                        rarity,

                        modifiers.length,

                        weaponId,
                    ),

                    true,

                    `${weaponId}, ${rarity}, seed ${seed}`,
                );
            }
        }
    }
});


test("all generated modifiers remain unique and eligible", () => {
    for (const weaponId of WEAPON_IDS) {
        const eligible =
            getEligibleWeaponModifiers(
                weaponId,
            );

        for (
            let seed = 0;
            seed < 1000;
            seed++
        ) {
            const roll =
                generateWeaponRoll(
                    weaponId,

                    seed,
                );

            const ids =
                roll.modifiers.map(
                    modifier =>
                        modifier.modifierId,
                );

            assert.equal(
                new Set(ids).size,

                ids.length,
            );

            for (const id of ids) {
                assert.ok(
                    eligible.includes(id),
                );
            }
        }
    }
});


test("all generated durations require matching positive chances", () => {
    for (const weaponId of WEAPON_IDS) {
        for (const rarity of RARITIES) {
            for (
                let seed = 0;
                seed < 1000;
                seed++
            ) {
                const modifiers =
                    generateWeaponModifiers(
                        weaponId,

                        rarity,

                        seed,
                    );

                validateWeaponModifierDependencies(
                    modifiers,
                );

                for (const [
                    chanceId,

                    durationId,
                ] of EFFECT_PAIRS) {
                    const chance =
                        findModifier(
                            modifiers,

                            chanceId,
                        );

                    const duration =
                        findModifier(
                            modifiers,

                            durationId,
                        );

                    if (duration) {
                        assert.ok(
                            chance !== undefined,

                            `${durationId} has no chance`,
                        );

                        assert.ok(
                            chance.scaledValue > 0,

                            `${durationId} has zero chance`,
                        );
                    }
                }
            }
        }
    }
});


test("zero slow chance never unlocks slow duration", () => {
    const modifiers = [
        {
            modifierId: "slowChance",

            scaledValue: 0,
        },
    ];

    assert.equal(
        canSelectWeaponModifier(
            "slowDuration",

            modifiers,
        ),

        false,
    );

    assert.equal(
        isWeaponModifierValueInRange(
            "slowChance",

            "rare",

            0,
        ),

        false,
    );

    assert.throws(
        () =>
            validateWeaponModifierDependencies([
                ...modifiers,

                {
                    modifierId:
                        "slowDuration",

                    scaledValue: 1500,
                },
            ]),

        /Unsatisfied weapon modifier dependency: slowDuration/,
    );
});


test("duration modifiers are selected after their chances", () => {
    let durationCount = 0;

    for (
        let seed = 0;
        seed < 1000;
        seed++
    ) {
        const modifiers =
            generateWeaponModifiers(
                "katana",

                "legendary",

                seed,
            );

        const ids =
            modifiers.map(
                modifier =>
                    modifier.modifierId,
            );

        for (const [
            chanceId,

            durationId,
        ] of EFFECT_PAIRS) {
            const durationIndex =
                ids.indexOf(
                    durationId,
                );

            if (durationIndex !== -1) {
                durationCount++;

                const chanceIndex =
                    ids.indexOf(
                        chanceId,
                    );

                assert.ok(
                    chanceIndex >= 0,
                );

                assert.ok(
                    chanceIndex <
                    durationIndex,
                );
            }
        }
    }

    assert.ok(
        durationCount > 0,
    );
});


test("Legendary melee weapons can generate three through seven modifiers", () => {
    const weaponIds = [
        "stick",
        "drumstick",
        "crowbar",
        "bat",
        "katana",
        "swordfish",
    ];

    for (const weaponId of weaponIds) {
        const observedCounts =
            new Set();

        for (
            let seed = 0;

            seed < 1000;

            seed++
        ) {
            const modifiers =
                generateWeaponModifiers(
                    weaponId,

                    "legendary",

                    seed,
                );

            assert.ok(
                isWeaponModifierCountValid(
                    "legendary",

                    modifiers.length,

                    weaponId,
                ),
            );

            observedCounts.add(
                modifiers.length,
            );
        }

        assert.deepEqual(
            [...observedCounts].sort(
                (a, b) => a - b,
            ),

            [3, 4, 5, 6, 7],

            `${weaponId} did not generate every supported Legendary modifier count`,
        );
    }
});

test("conditional weapon generation is deterministic", () => {
    for (const weaponId of WEAPON_IDS) {
        for (
            let seed = 0;
            seed < 100;
            seed++
        ) {
            assert.deepEqual(
                generateWeaponRoll(
                    weaponId,

                    seed,
                ),

                generateWeaponRoll(
                    weaponId,

                    seed,
                ),
            );
        }
    }
});


test("explicit rarity generation matches complete weapon generation", () => {
    for (const weaponId of WEAPON_IDS) {
        for (
            let seed = 0;
            seed < 100;
            seed++
        ) {
            const roll =
                generateWeaponRoll(
                    weaponId,

                    seed,
                );

            assert.deepEqual(
                generateWeaponModifiers(
                    weaponId,

                    roll.rarity,

                    seed,
                ),

                roll.modifiers,
            );
        }
    }
});


test("zero effective chance always produces zero duration", () => {
    for (const weaponId of WEAPON_IDS) {
        for (
            let seed = 0;
            seed < 1000;
            seed++
        ) {
            const weapon =
                createWeaponInstance(
                    1,

                    weaponId,

                    seed,
                );

            const statistics =
                calculateEffectiveWeaponStatistics(
                    weapon,
                );

            if (
                statistics.stunChancePercent === 0
            ) {
                assert.equal(
                    statistics.stunDurationSeconds,

                    0,
                );
            } else {
                assert.ok(
                    statistics.stunDurationSeconds > 0,
                );
            }

            if (
                statistics.slowChancePercent === 0
            ) {
                assert.equal(
                    statistics.slowDurationSeconds,

                    0,
                );
            } else {
                assert.ok(
                    statistics.slowDurationSeconds > 0,
                );
            }
        }
    }
});


test("positive chances without duration modifiers use fallbacks", () => {
    let stunFallbackCount = 0;

    let slowFallbackCount = 0;

    for (
        let seed = 0;
        seed < 5000;
        seed++
    ) {
        const weapon =
            createWeaponInstance(
                1,

                "katana",

                seed,
            );

        const statistics =
            calculateEffectiveWeaponStatistics(
                weapon,
            );

        if (
            statistics.stunChancePercent > 0 &&

            !findModifier(
                weapon.modifiers,

                "stunDuration",
            )
        ) {
            stunFallbackCount++;

            assert.equal(
                statistics.stunDurationSeconds,

                WEAPON_EFFECT_DURATIONS.stun.fallbackSeconds,
            );
        }

        if (
            statistics.slowChancePercent > 0 &&

            !findModifier(
                weapon.modifiers,

                "slowDuration",
            )
        ) {
            slowFallbackCount++;

            assert.equal(
                statistics.slowDurationSeconds,

                WEAPON_EFFECT_DURATIONS.slow.fallbackSeconds,
            );
        }
    }

    assert.ok(
        stunFallbackCount > 0,
    );

    assert.ok(
        slowFallbackCount > 0,
    );
});


test("effective statistics reject an orphan duration modifier", () => {
    const invalidWeapon = {
        ...createWeaponInstance(
            1,

            "katana",

            0,
        ),

        rarity: "rare",

        modifiers: [
            {
                modifierId: "height",

                scaledValue: 10,
            },

            {
                modifierId: "speed",

                scaledValue: 120,
            },

            {
                modifierId: "stunDuration",

                scaledValue: 850,
            },
        ],
    };

    assert.throws(
        () =>
            calculateEffectiveWeaponStatistics(
                invalidWeapon,
            ),

        /Unsatisfied weapon modifier dependency: stunDuration/,
    );
});


test("effective statistics reject slow duration with zero slow chance", () => {
    const invalidWeapon = {
        ...createWeaponInstance(
            1,

            "katana",

            0,
        ),

        rarity: "rare",

        modifiers: [
            {
                modifierId: "slowChance",

                scaledValue: 0,
            },

            {
                modifierId: "slowDuration",

                scaledValue: 1750,
            },

            {
                modifierId: "height",

                scaledValue: 10,
            },
        ],
    };

    assert.throws(
        () =>
            calculateEffectiveWeaponStatistics(
                invalidWeapon,
            ),

        /Weapon modifier value out of range: slowChance/,
    );
});
