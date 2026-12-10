/**
 * Crate Pusher: a top-down physics game on Planck.js - the exact build
 * moddio2 runs (v0.3.22 with its patches), stepped as moddio2 steps it:
 * world.step(dt, 8, 3), 30 pixels per metre.
 *
 * Players push crates (boxes, made with moddio2's patched _setAsBox) into
 * a scoring zone in the middle; a motorised spinner on a revolute joint
 * sweeps the arena. Scores come from Planck's contacts, which the driver
 * collects for the step that made them (world.contacts()).
 */

import { defineSim } from '@moddio/sim';
import { planck, pl } from '@moddio/sim/planck';

const SCALE = 30; // pixels per metre, as moddio2
const W = 1200 / SCALE, H = 900 / SCALE;
const PUSH = 1.5;

interface Player { body: number; move: [number, number]; boost: boolean; score: number }
export interface LegacyState {
  players: Record<string, Player>;
  crates: number[];
  zone: number;
  spinner: number;
  scored: number;
}

export default defineSim({
  name: 'beta-braains-io-2017',
  version: '1',
  tickRate: 20,
  maxPlayers: 32,
  input: { move: ['i8', 'i8'], buttons: { flags: ['boost'] } },
  physics: planck({ gravity: { x: 0, y: 0 }, canonicalEvery: 100 }),

  init(ctx): LegacyState {
    const world = ctx.physics;
    const walls = world.createBody({ type: 'static' });
    const corners = [pl.Vec2(0, 0), pl.Vec2(W, 0), pl.Vec2(W, H), pl.Vec2(0, H)];
    for (let i = 0; i < 4; i++) walls.createFixture(pl.Edge(corners[i], corners[(i + 1) % 4]), { friction: 0.2 });
    // The scoring zone: a sensor in the middle.
    const zone = world.createBody({ type: 'static', position: pl.Vec2(W / 2, H / 2) });
    zone.createFixture(pl.Circle(2.5), { isSensor: true });
    // A spinner: a long box on a motorised revolute joint.
    const hub = world.createBody({ type: 'static', position: pl.Vec2(W / 2, H / 4) });
    const arm = world.createBody({ type: 'dynamic', position: pl.Vec2(W / 2, H / 4) });
    const shape = pl.Box(1, 1);
    shape._setAsBox(4, 0.3); // moddio2's patched setter
    arm.createFixture(shape, { density: 1, friction: 0.3 });
    world.createJoint(pl.RevoluteJoint({ motorSpeed: 1.5, maxMotorTorque: 400, enableMotor: true }, hub, arm, pl.Vec2(W / 2, H / 4)));
    const n = typeof ctx.config.crates === 'number' ? ctx.config.crates : 40;
    const crates: number[] = [];
    for (let i = 0; i < n; i++) {
      const b = world.createBody({ type: 'dynamic', position: pl.Vec2(2 + ctx.rng() * (W - 4), 2 + ctx.rng() * (H - 4)), angle: ctx.rng() * Math.PI, linearDamping: 2, angularDamping: 2 });
      b.createFixture(pl.Box(0.5, 0.5), { density: 0.6, friction: 0.4, restitution: 0.1 });
      crates.push(world.idOf(b));
    }
    return { players: {}, crates, zone: world.idOf(zone), spinner: world.idOf(arm), scored: 0 };
  },

  join(state, id, ctx) {
    const world = ctx.physics;
    const b = world.createBody({ type: 'dynamic', position: pl.Vec2(2 + ctx.rng() * (W - 4), 2 + ctx.rng() * (H - 4)), fixedRotation: true, linearDamping: 4, bullet: false });
    b.createFixture(pl.Circle(0.6), { density: 2, friction: 0.2, restitution: 0.2 });
    state.players[id] = { body: world.idOf(b), move: [0, 0], boost: false, score: 0 };
  },

  leave(state, id, ctx) {
    const p = state.players[id];
    if (!p) return;
    const world = ctx.physics;
    const b = world.bodyOf(p.body);
    if (b) world.destroyBody(b);
    delete state.players[id];
  },

  onInput(state, id, input) {
    const p = state.players[id];
    if (!p) return;
    p.move = [input.move[0] / 128, input.move[1] / 128];
    p.boost = input.buttons.boost;
  },

  step(state, ctx) {
    const world = ctx.physics;
    for (const id of Object.keys(state.players).sort()) {
      const p = state.players[id];
      const b = world.bodyOf(p.body);
      if (!b) continue;
      const k = PUSH * (p.boost ? 2 : 1);
      if (p.move[0] || p.move[1]) b.applyLinearImpulse(pl.Vec2(p.move[0] * k, p.move[1] * k), b.getWorldCenter(), true);
    }
    world.step(1 / 20, 8, 3);
    // A crate entering the zone scores a point for every player and is
    // thrown back out to a random spot on the rim.
    for (const c of world.contacts()) {
      if (c.type !== 'begin' || !c.sensor) continue;
      const other = c.a === state.zone ? c.b : c.b === state.zone ? c.a : -1;
      if (other < 0 || !state.crates.includes(other)) continue;
      state.scored++;
      const crate = world.bodyOf(other);
      const a = ctx.rng() * Math.PI * 2;
      crate.setTransform(pl.Vec2(W / 2 + Math.cos(a) * 10, H / 2 + Math.sin(a) * 8), a);
      crate.setLinearVelocity(pl.Vec2(0, 0));
      for (const id of Object.keys(state.players).sort()) state.players[id].score++;
    }
  },

  // predict 'self' (the default): the client predicts its own body, so the
  // fingerprint is that body's pose, to the centimetre.
  fingerprint(state, id, { physics }) {
    const p = state.players[id];
    const b = p && physics.bodyOf(p.body);
    if (!b) return 'none';
    const t = b.getPosition(), v = b.getLinearVelocity();
    return `${Math.round(t.x * 100)},${Math.round(t.y * 100)},${Math.round(v.x * 100)},${Math.round(v.y * 100)}`;
  },

  render(state, { physics: world }) {
    // What the page draws, in metres (the world itself stays in the sim's worker).
    const bodies: unknown[] = [];
    for (let b = world.getBodyList(); b; b = b.getNext()) {
      const p = b.getPosition();
      const shapes: unknown[] = [];
      for (let f = b.getFixtureList(); f; f = f.getNext()) {
        const sh = f.getShape(), type = sh.getType();
        if (type === 'circle') shapes.push({ type, x: sh.getCenter().x, y: sh.getCenter().y, r: sh.getRadius(), sensor: f.isSensor() });
        // Planck 0.3.22 has no public getter for a polygon's or an edge's vertex list.
        else if (type === 'polygon') shapes.push({ type, v: sh.m_vertices.map((v: any) => [v.x, v.y]), sensor: f.isSensor() });
        else if (type === 'edge') shapes.push({ type, v: [[sh.m_vertex1.x, sh.m_vertex1.y], [sh.m_vertex2.x, sh.m_vertex2.y]], sensor: false });
      }
      bodies.push({ id: world.idOf(b), x: p.x, y: p.y, a: b.getAngle(), fixed: b.isStatic(), shapes });
    }
    return { players: state.players, scored: state.scored, bodies };
  },

});
