# Development Commands

## Map Processing

Validate original map files:

`npm run validate:maps`

Validate recovered tilesheet images:

`npm run validate:tilesets`

Convert supported map files:

`npm run convert:maps`

Generate browser-accessible map assets:

`npm run prepare:maps`

Inspect unresolved Halloween debris:

`npm run inspect:debris`

Validate Fortress world metadata:

`npm run validate:fortress`

## Automated Testing

Run map tests:

`npm run test:maps`

Run world metadata tests:

`npm run test:world`

Run all unit tests:

`npm run test:unit`

Check TypeScript compilation:

`npx tsc --noEmit`

Run Modd.io simulation tests:

`npx moddio test`

## Local Development

Start the development server:

`npx moddio dev`

Open the map preview by appending `?mapPreview=1` to the local development server URL.

## Known Validation Exceptions

Original Halloween and Christmas Town JSON files retain their historical structural inconsistencies.

The Christmas Town repair is applied during conversion.

The Fortress V2 tilesheet remains missing.

Original map validation and tileset validation may therefore report known failures.

## Version Control

Recovered third-party assets and generated runtime files remain excluded from Git until redistribution permissions are established.

## Combined Development Commands

### Prepare the game

`npm run prepare:game`

Converts recovered maps, prepares runtime map assets, generates Fortress collision geometry and validates player spawn locations.

### Start local development

`npm run dev`

Prepares the game and starts the Modd.io development server.

### TypeScript verification

`npm run typecheck`

Checks TypeScript compilation without generating output files.

### Multiplayer simulation testing

`npm run test:simulation`

Executes the Modd.io deterministic multiplayer simulation tests.

### Browser testing

`npm run test:browser`

Launches automated multiplayer browser clients through Playwright and executes the Fortress movement scenario.

Install the required browser testing dependencies using:

`npm install`

`npx playwright-core install chromium-headless-shell`

### Complete verification

`npm run verify`

Executes map preparation, collision generation, Fortress validation, unit tests, TypeScript compilation and multiplayer simulation tests.

## Local Asset Requirements

Recovered historical maps, tilesheets, sprites and generated collision data may be excluded from Git.

A fresh repository checkout requires the appropriate local historical assets before the game preparation and development commands can succeed.
## Phase 5 — Player Control Testing

### Input tests

`npm run test:input`

Tests mouse aiming, keyboard movement, mouse buttons and combined player input processing.

### Rendering tests

`npm run test:rendering`

Tests camera calculations, legacy character orientation utilities and remote aiming interpolation.

### Combined control tests

`npm run test:controls`

Executes both the input and rendering test suites.

### Extended verification

`npm run verify:extended`

Executes the standard project verification pipeline followed by the automated Modd.io browser movement scenario.

Stop any existing development server before running extended verification.

### Multiplayer input verification

Start the development server in the first terminal:

`npm run dev`

Run the multiplayer input test in a second terminal:

`npm run test:multiplayer-input`

The test launches two independent Chromium browser clients and verifies synchronized movement, aiming, mouse buttons, focus-loss protection and player disconnection.

### Browser Test Requirements

Install project dependencies:

`npm install`

Install the required Chromium headless browser if necessary:

`npx playwright-core install chromium-headless-shell`

### Developer Inspection Modes

- Normal gameplay: `http://127.0.0.1:8787/`
- Map preview: `http://127.0.0.1:8787/?mapPreview=1`
- Collision overlay: `http://127.0.0.1:8787/?collisions=1`
- Input inspection: `http://127.0.0.1:8787/?inputDebug=1`
- Combined inspection: `http://127.0.0.1:8787/?collisions=1&inputDebug=1`

### Browser Test Artifacts

The Modd.io browser scenario generates artifacts under `.moddio/play/`.

The multiplayer input test generates artifacts under `.moddio/input-test/`.

Generated test artifacts must remain excluded from version control.