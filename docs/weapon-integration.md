# Weapon System Integration

## 1. Overview

This document describes the integrated weapon systems developed during Step 7.13 of the Beta Braains.io 2017 restoration project. The current implementation uses development fixtures to test melee and ranged combat before the permanent equipment, inventory and match systems are introduced.

The objective is to recreate historical gameplay while preserving deterministic multiplayer simulation, authoritative combat state and physical interactions with movable debris.

## 2. Simulation configuration

| Property | Configuration |
| --- | --- |
| Simulation version | 35 (target for Step 7.13F) |
| Simulation tick rate | 20 Hz |
| Input protocol | 8 bytes |
| Physics scale | 30 world pixels per physics metre |
| Physics engine | Planck.js |
| Melee weapon types | 6 |
| Ranged weapon types | 7 |
| Normal Fortress combat | Disabled |

Authoritative weapon processing uses synchronized inputs, stable player ordering, simulation ticks and synchronized projectile IDs. Client rendering does not determine combat outcomes.

## 3. Weapon permissions

The centralized development weapon permission resolver is located in `src/weapons/weapon-permissions.ts`.

| Gameplay configuration | Melee | Ranged |
| --- | --- | --- |
| Normal Fortress | Disabled | Disabled |
| Development mode, both weapon flags off | Disabled | Disabled |
| Development mode, melee only | Enabled | Disabled |
| Development mode, ranged only | Disabled | Enabled |
| Development mode, both weapon flags on | Enabled | Disabled |
| Weapon knockback prohibited | Disabled | Disabled |

Melee takes priority when both development weapon fixtures are enabled. The resolver is intended to keep player initialization, reloading, simulation processing and weapon rendering consistent. This is a development-fixture restriction, not the final inventory or weapon-switching policy.

## 4. Melee weapons

### 4.1. Development definitions

| Weapon | Configured base length (px) | Pushing speed setting (px/s) |
| --- | ---: | ---: |
| Stick | 28 | 80 |
| Drumstick | 36 | 75 |
| Crowbar | 64 | 150 |
| Bat | 60 | 130 |
| Katana | 72 | 110 |
| Swordfish | 90 | 140 |

These are provisional development values rather than confirmed historical statistics. The Crowbar has additional artwork-fitting logic, so its effective length may differ from its configured input length. Pushing speed settings do not by themselves define the resulting physical contact force.

### 4.2. Physical interactions

Held melee weapons use solid rectangular fixtures attached to their human owners. Weapon orientation follows the synchronized aiming direction. Physical contacts allow weapons to push movable debris forward and sideways, including through rotation and off-center contact.

The intended defensive behavior is that a held weapon can physically obstruct or push an approaching zombie. A zombie can still approach from outside the weapon's collision geometry. The human and zombie may exert pressure on one another through physical contacts.

Weapon contact alone must not cause infection. Infection is based on eligible player-body contact. Friendly humans are not blocked by held melee weapons, and the existing melee-versus-static-wall behavior is unchanged.

### 4.3. Collision filters

| Category | Bit value |
| --- | ---: |
| WALL | 1 |
| PLAYER | 2 |
| ENVIRONMENT_OBJECT | 4 |
| MELEE_WEAPON | 8 |
| ZOMBIE | 16 |

| Fixture | Category bits | Mask bits |
| --- | ---: | ---: |
| Human body | 2 | 7 |
| Zombie body, melee enabled | 18 | 15 |
| Zombie body, melee disabled | 18 | 7 |
| Held melee weapon | 8 | 20 |

Zombies retain the PLAYER bit so that normal player, wall and debris collisions remain compatible with the existing system. Both fixtures must permit a physical collision. Faction-based player filters are synchronized when players join, during simulation updates and following infection.

Newly infected humans lose their held melee fixtures. Contact detection must distinguish player-body contacts from attached weapon contacts and recognize PLAYER as a bit flag rather than requiring an exact category value.

### 4.4. Sprite geometry and height bonuses

Melee sprite layouts define source image dimensions, visible crop boundaries and orientation. The renderer validates the loaded image dimensions against its layout. An incorrect layout can cause the grey fallback rectangle to appear.

The replacement Katana PNG is 18 x 128 pixels, with the blade pointing upward. Its layout uses a 90-degree rotation to align the blade with the player's forward aiming direction. The crop should match the actual visible artwork.

The Katana base length was reduced from 82 to 72 world pixels, while the Swordfish remains 90 world pixels. The Katana is therefore 20% shorter than the Swordfish at zero height bonus. Its collision thickness is derived from its visible sprite proportions.

Height bonuses extend actual melee collision reach as well as visual weapon length. The existing formula is:

```text
effectiveLength = baseLength * (1 + heightBonus / 100)
```

The historical maximum height bonus and precise weapon-specific pushing strengths remain unconfirmed.

## 5. Ranged weapons

### 5.1. Current development statistics

| Weapon | Magazine | Starting reserve | Reload (s) | Fire interval (ms) | Range (px) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Glock | 20 | 60 | 2.00 | 104 | 700 |
| Shotgun | 8 | 28 | 2.50 | 910 | 300 |
| AK-47 | 30 | 90 | 2.80 | 70 | 1300 |
| Uzi | 35 | 96 | 2.35 | 45 | 995 |
| Minigun | 100 | 300 | 4.50 | 50 | 1300 |
| Sniper Rifle | 15 | 40 | 3.17 | 1900 | 1800 |
| Potato Gun | 8 | 34 | 3.00 | 1400 | 3000 |

These profiles combine recovered historical observations and provisional recreation settings. Some observations are from rarity-modified weapons, not confirmed Normal rarity items. The Potato Gun range is provisional. The interpretation of historical "Ammo total" as reserve ammunition remains unconfirmed.

### 5.2. Firing cadence

Glock, Shotgun, Sniper Rifle and Potato Gun use semi-automatic input. AK-47, Uzi and Minigun support continuous automatic firing.

Fractional firing deadlines preserve average firing cadence within the simulation's timing resolution. At 20 Hz, no more than one shot per shooter per tick is accepted. The Uzi's configured 45 ms interval corresponds to approximately 22.22 rounds per second, but its current effective maximum is 20 rounds per second.

Rejected inputs during cooldown, empty magazines or reloads are not queued as extra future shots. Accepted shots consume ammunition and cooldown even when immediately obstructed at the muzzle.

### 5.3. Projectile behavior

All seven registered ranged weapons use traveling projectiles. Each accepted Shotgun shell creates five pellets; other weapons create one projectile. Shotgun impact strength is divided among the pellets.

Projectile collision tracing selects the nearest eligible target or obstruction along the actual travel direction. Static walls and debris can intercept projectiles. The muzzle obstruction check prevents projectiles from spawning through nearby geometry and retains its existing aim-aligned behavior. Range is limited by the individual weapon profile, accounting for the distance from the shooter to the muzzle.

Ordinary bullets affect zombies and movable debris, while ignoring friendly human targets. Potato projectiles can also affect other humans but exclude their own shooter from direct target selection. Potatoes bounce after impact and expire according to their post-impact lifetime. Their initial trajectory is straight; bouncing can change their direction.

## 6. Ranged weapon accuracy

Deterministic accuracy spread is defined in `src/weapons/ranged-accuracy-definitions.ts` and integrated into `src/weapons/ranged-prototype.ts`.

| Weapon | Additional angular deviation |
| --- | --- |
| Glock | +/- 2 degrees |
| Shotgun | +/- 2 degrees per pellet |
| AK-47 | +/- 3 degrees |
| Uzi | +/- 5 degrees |
| Minigun | +/- 4 degrees |
| Sniper Rifle | 0 degrees |
| Potato Gun | 0 degrees |

The Shotgun retains its existing five-pellet pattern with base offsets of -12, -6, 0, +6 and +12 degrees. Each pellet receives a separate deterministic deviation, giving a maximum outer spread of 14 degrees on either side.

The offset is derived from the authoritative simulation tick and projectile ID. Identical seeds produce identical offsets without using Math.random() or introducing a separate random state. The game enables this behavior using `accuracySpreadEnabled: true`.

Accuracy does not alter synchronized player aim, held weapon orientation, muzzle position, ammunition consumption, projectile speed, range or configured impact strength. Actual impact direction follows the projectile's travel angle. The spread values are provisional, not confirmed historical measurements.

## 7. Knockback, recoil and debris physics

### 7.1. Development impact profiles

| Weapon | Target knockback speed (px/s) | Debris impulse setting | Shooter recoil speed (px/s) |
| --- | ---: | ---: | ---: |
| Glock | 240 | 12 | 0 |
| Shotgun | 600 | 12 | 30 |
| AK-47 | 180 | 12 | 0 |
| Uzi | 180 | 12 | 0 |
| Minigun | 180 | 12 | 8 |
| Sniper Rifle | 750 | 30 | 0 |
| Potato Gun | 900 | 120 | 0 |

These are recreation physics settings, not direct conversions of the original game's displayed force statistics. Shotgun traveling pellets share the total configured impact. Immediate muzzle obstructions use the existing close-range impact path.

Ranged combat applies physical knockback rather than reducing zombie health. Debris impulses can cause translation and rotation, especially at off-center impact points. Lighter debris generally moves more under the same impulse than heavier debris.

Shotgun and Minigun shooter recoil acts opposite the synchronized aiming direction. Recoil is applied once per accepted shot, including shots blocked at the muzzle. Rejected shots do not generate recoil. The current recoil speeds are provisional interpretations of historical values.

### 7.2. Synchronization crate

The temporary Fortress synchronization crate uses a 64 x 64 pixel visual sprite and a 54 x 54 pixel physical collision rectangle. The dimensions reflect the measured visible wooden edges. The fixture retains physical rotation and can be moved through suitable bedroom entrances, depending on its orientation and available clearance.

This correction is specific to the development crate. Precise collision boundaries for every historical debris asset remain a separate task.

## 8. Ammunition and reloading

Ammunition state is authoritative and independent for each eligible human ranged weapon owner.

- Accepted shots consume exactly one loaded round or shell.
- Manual reloading is triggered by the synchronized R-key press counter.
- Automatic reloading begins when the magazine is empty and reserve ammunition is available.
- Reload completion transfers available reserve ammunition into the magazine without exceeding its capacity.
- Weapons cannot fire when ammunition is exhausted or while reloading.
- Held automatic fire may resume after reload completion; rejected semi-automatic clicks are not replayed.
- Existing projectiles may continue traveling while their owner reloads or becomes infected.
- Infection and disconnection clear the appropriate equipped weapon state and ammunition.

The match replenishment helper restores starting loaded and reserve ammunition and clears reload timing. Its actual invocation at the start of each survival match is deferred to Phase 9. It must not refill ammunition repeatedly during normal simulation ticks.

## 9. Client interface

The ammunition HUD displays the local human's current ranged weapon name, loaded ammunition and reserve ammunition in the bottom-right corner. It remains visible during firing, empty magazines and reloading when the player is eligible.

Reload progress is rendered above the local human character and is visible only to that player. It displays remaining reload time and progress. Remote players do not receive a rendered reload indicator for another player's weapon. This is local display privacy, not a guarantee that synchronized ammunition data is secret from other clients.

The renderer supports fractional interpolated ammunition values and fractional render ticks without changing authoritative ammunition state. Weapon muzzle flashes and projectile visuals follow synchronized combat state.

## 10. Fortress lobby protection

Normal Fortress gameplay permits ordinary human movement, mouse aiming, wall collisions and player-body interactions, but prohibits development combat and infection.

The normal configuration is:

```typescript
const ENABLE_ENVIRONMENT_SYNC_TEST = false;
const ENABLE_FACTION_TEST = false;
const ENABLE_KNOCKBACK_TEST = false;
const ENABLE_MELEE_TEST = false;
const ENABLE_RANGED_TEST = false;
```

The default melee height bonus is zero. No development ammunition, melee fixtures, ranged projectiles, recoil, reload indicators, ammunition HUD or temporary synchronization crate should appear in a fresh protected lobby session.

The weapon permission resolver also rejects the development weapon fixtures when the gameplay mode is protected, even if the melee or ranged fixture flags are accidentally enabled. The explicit faction development mode is a testing exception.

The ability to equip and display weapons in a non-combat lobby is deferred to the permanent equipment system.

## 11. Relevant modules

| Module | Responsibility |
| --- | --- |
| `sim.ts` | Authoritative simulation, development settings and integration |
| `src/weapons/weapon-permissions.ts` | Shared development weapon permissions |
| `src/weapons/melee-definitions.ts` | Melee definitions and effective length |
| `src/weapons/melee-sprite-layout.ts` | Source sprite dimensions, cropping and rotation |
| `src/weapons/held-melee-physics.ts` | Attached physical melee fixtures |
| `src/physics/collision-filters.ts` | Faction-aware physical collision filtering |
| `src/players/player-contact.ts` | Player contact detection |
| `src/weapons/ranged-prototype.ts` | Firing, projectile movement and impact processing |
| `src/weapons/ranged-definitions.ts` | Ranged weapon identities and definitions |
| `src/weapons/ranged-fire-rates.ts` | Individual firing intervals |
| `src/weapons/ranged-range-definitions.ts` | Individual projectile ranges |
| `src/weapons/ranged-recoil-definitions.ts` | Shooter recoil definitions |
| `src/weapons/ranged-accuracy-definitions.ts` | Deterministic projectile accuracy |
| `src/weapons/ranged-ammunition-definitions.ts` | Magazine, reserve and reload profiles |
| `src/weapons/ranged-ammunition-state.ts` | Authoritative ammunition state |
| `src/weapons/ranged-reload.ts` | Manual and automatic reload lifecycle |
| `src/combat/player-knockback.ts` | Temporary player knockback effects |
| `src/combat/debris-knockback.ts` | Physical debris impulses |
| `client/rendering/held-melee-renderer.ts` | Held melee sprite rendering |
| `client/rendering/ranged-ammunition-hud.ts` | Local ammunition HUD |
| `client/rendering/ranged-reload-renderer.ts` | Local reload progress |

## 12. Verification

Run the following from the repository root:

```powershell
npm run typecheck
node --test tests/players/weapon-permissions.test.mjs
node --test tests/players/melee-zombie-collision.test.mjs
node --test tests/players/ranged-weapon-integration.test.mjs
node --test tests/players/ranged-prototype.test.mjs
npm run test:environment
npm run test:unit
npm run test:simulation
```

| Verification | Expected result |
| --- | --- |
| Weapon permission tests | 5 passing |
| Melee zombie collision filter tests | 6 passing |
| Ranged profile integration test | 1 passing |
| Ranged prototype tests | 76 passing |
| Environmental tests | 117 passing |
| Total unit tests | 616 passing (estimated) |
| TypeScript errors | 0 |
| Simulation synchronization mismatches | 0 |

Test counts are targets based on the planned additions, not a recorded final test run. The latest reported isolated accuracy integration test passed; the complete final verification results should be recorded during Step 7.13F.19. Manual multiplayer checks are also required for actual physics contact behavior and client display.

## 13. Remaining work

- Step 7.14: randomized weapon rarity and individual modifiers, distinguishing Normal base values from observed modified item statistics.
- Step 7.15: barricades and loot exposure.
- Phase 8: transportation between Fortress and survival maps.
- Phase 9: match lifecycle and once-per-match ammunition replenishment.
- Phase 10: persistent inventory.
- Phase 11: permanent weapon equipment and switching.
- Phase 12: loot generation and collection.

Other open historical questions include exact accuracy and recoil values, the historical relationship between displayed force and recreation physics units, exact melee pushing strengths, and the possible ranged classification of the Crowbar. The Crowbar currently remains one of the six melee weapons; no ranged Crowbar behavior is assumed.

## 14. Historical references

See `docs/historical-weapon-statistics.md` for the recovered item-statistic observations and provisional interpretations. The current development profiles should be treated as a regression baseline, not as a claim of exact historical Normal rarity balance.
## Final Weapon Integration Verification

### Automated testing

- Unit tests: 616/616 passed
- Failed tests: 0
- Skipped tests: 0
- Cancelled tests: 0

### Multiplayer simulation

- Simulation version: 35
- Tick rate: 20 Hz
- Input packet size: 8 bytes
- Physics engine: Planck.js
- Client sessions: 11
- Simulation frames: 2010
- Compared frame hashes: 18180
- Synchronization mismatches: 0

### Performance benchmark

- Average simulation tick: 0.044 ms
- Average rollback: 0.501 ms
- State cloning: 0.381 ms
- Simulation state: 73447 bytes
- Client upload bandwidth: 43 B/s
- Client download bandwidth: 344 B/s

### Verification scope

All unit tests and the Node/V8 multiplayer
simulation passed successfully.

Additional JavaScript engine verification
remains optional.

Weapon integration establishes the foundation
for randomized weapon rarity, persistent
inventory, equipment modifiers and match
gameplay.
## Final physical melee interaction verification

Physical melee weapons use attached solid collision
fixtures rather than visual-only overlap detection.

All six melee weapon types share the same underlying
physical interaction system.

### Supported interactions

- Forward debris pushing.
- Sideways debris pushing.
- Rotational debris pushing.
- Physical barricade positioning.
- Individual weapon length modifiers.
- Weapon-to-zombie collision.
- Individual stun and slow effects.
- Physical interactions with Normal weapons.

### Infection restrictions

Weapon-only zombie contact does not cause human
infection.

Direct eligible human-to-zombie body contact continues
to cause infection, independently of temporary zombie
status effects.

### Environmental restrictions

Players and movable debris remain restricted by
applicable structural wall collisions.

Current melee fixture wall permissions remain
provisional pending historical physics refinement.

### Future work

- Refine debris mass, friction, damping and leverage.
- Verify physical interactions across destination maps.
- Integrate permanent inventory-based weapon equipment.
- Verify historically accurate barricade behavior.
- Refine temporary status effect visuals and balancing.