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