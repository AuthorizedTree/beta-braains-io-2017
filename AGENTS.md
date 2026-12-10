# beta-braains-io-2017: a moddio game

This folder is a multiplayer game for modd.io, made from the `legacy` template
(A 2D physics game on Planck.js 0.3.22, moddio2's physics, stepped as moddio2 steps it.). Read `llms.txt` in this folder before changing anything:
it is the whole SDK in one file.

## The shape of a game

- `sim.ts` - the rules. Deterministic: it runs on every player's machine and in the room,
  and all of them must compute the same state from the same inputs. Plain data only.
- `server.ts` - optional server-only hooks: load saves, hidden random events, shop purchases.
  The only way they change the game is `room.event(...)`.
- `client/` - the renderer (any engine). It reads the state and sends inputs. Never changes state.
- `moddio.json` - name, title, players per room; "products" is the shop (llms.txt, "Shop").

## Commands

- `npm install` once.
- `npx moddio dev` - run the room locally and serve the page; open it in two windows
  (`?player=a`, `?player=b`) to play against yourself. Reloads on save.
- `npx moddio test` - bots play the game; every client must agree with the room on every frame,
  and the sim must hash identically in V8, JavaScriptCore and SpiderMonkey. Run it after every change
  to sim.ts. It also reports CPU per tick, rollback cost, state size and bandwidth.
- `npx moddio play` - the game in headless Chromium with scripted input (`--players`, `--seconds`,
  `--script`, `--shots`; llms.txt, Testing): screenshots and console logs in .moddio/play/<run>/.
- `npx moddio login` once, then `npx moddio publish` - build, test, and upload a new version.
- `npx moddio report` - the game's numbers on modd.io (players, return, performance, invites, clips,
  errors) as markdown; read them before changing the game to grow it (llms.txt, Report).

## Rules that matter (the errors will tell you too)

1. No `Math.random`, `Date`, timers, `fetch` or locale functions in sim.ts: use `ctx.rng()`,
   `ctx.frame`, and `ctx.out(effect)`. They do not exist in the sim's realm.
2. State is plain data: objects, arrays, numbers, strings, booleans, null. No classes, Maps, Sets,
   functions, or the same object in two places (store ids).
3. Inputs have a declared shape (`input` in defineSim) and hold until the next one: store the
   latest input in the state in `onInput`, act on it in `step`.
4. Physics bodies live in `ctx.physics`; keep their handles/ids in the state, never the objects.
5. If `moddio test` reports a mismatch, the sim is not deterministic: fix that before anything else.
