/**
 * Crate Pusher's renderer: Canvas 2D at moddio2's 30 pixels per metre, drawn from the
 * sim's render() data (the Planck world stays in the sim's worker). WASD to move,
 * shift to boost.
 */
import { canvas2d, controls, mergeSelf, playInWorker } from '@moddio/client/browser';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const hud = document.getElementById('hud')!;
const view = canvas2d(canvas);
const input = controls(canvas);
const SCALE = 30;

const game = await playInWorker({
  input: () => { const [mx, my] = input.move(); return { move: [mx * 127, my * 127], buttons: { boost: input.keys.has('shift') } }; },
});
// (playInWorker also leaves the game on window.moddioGame, for the console and tests.)
const player = game.player;

// Only the local player is predicted (predict 'self', the default): everyone else comes from the
// confirmed world (`state`, interpolated), your own body from the prediction (`self`).
game.onFrame(({ state, self }) => {
  const ctx = view.begin('#263238');
  const mine = state?.players[player]?.body;
  const s = mergeSelf(state, self, 'bodies', mine);
  if (!s) return;
  const k = Math.min(view.width / 1260, view.height / 960);
  ctx.scale(k, k); ctx.translate(30, 30);
  for (const b of s.bodies) {
    ctx.save(); ctx.translate(b.x * SCALE, b.y * SCALE); ctx.rotate(b.a);
    for (const f of b.shapes) {
      ctx.fillStyle = f.sensor ? 'rgba(255,213,79,0.15)' : b.id === mine ? '#4fc3f7' : b.fixed ? '#455a64' : f.type === 'circle' ? '#81c784' : '#a1887f';
      ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 2;
      if (f.type === 'circle') { ctx.beginPath(); ctx.arc(f.x * SCALE, f.y * SCALE, f.r * SCALE, 0, Math.PI * 2); ctx.fill(); }
      else if (f.type === 'polygon') { ctx.beginPath(); f.v.forEach(([x, y]: number[], i: number) => (i ? ctx.lineTo(x * SCALE, y * SCALE) : ctx.moveTo(x * SCALE, y * SCALE))); ctx.closePath(); ctx.fill(); }
      else { ctx.beginPath(); ctx.moveTo(f.v[0][0] * SCALE, f.v[0][1] * SCALE); ctx.lineTo(f.v[1][0] * SCALE, f.v[1][1] * SCALE); ctx.stroke(); }
    }
    ctx.restore();
  }
  hud.textContent = `${player}  frame ${game.frame}  players ${Object.keys(s.players).length}  crates scored ${s.scored}  your score ${s.players[player]?.score ?? 0}`;
});
