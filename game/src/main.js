// Golden Hour FC — boot: the canvas, keyboard and mouse, the fixed-step
// match loop, control switching, and the staged screenshot scenes.
// One job: wire the page to the match; the game itself lives in match.js,
// ai.js, players.js, ball.js, pitch.js and render.js.

import { VIEW_W, VIEW_H, HOME } from './config.js';
import { makeMatch, stepMatch, runHuman, stageShot } from './match.js';
import { drawScene } from './render.js';
import { dist } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const match = makeMatch(Number(params.get('seed') || 1));
match.input = {
  tx: null, ty: null, sprint: false, pass: false, shoot: false,
  aimX: null, aimY: null,
};

const shotParam = params.get('shot');
const isShot = ['1', '2', '3', '4'].includes(shotParam);
if (isShot) stageShot(match, Number(shotParam));

// ---- input ---------------------------------------------------------------
const keys = new Set();
addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => keys.delete(e.code));

let mouseTarget = null;
let mouseAim = null;
canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouseAim = {
    x: (e.clientX - r.left) * (VIEW_W / r.width),
    y: (e.clientY - r.top) * (VIEW_H / r.height),
  };
});
canvas.addEventListener('mousedown', () => { mouseTarget = mouseAim; });
canvas.addEventListener('mouseup', () => { mouseTarget = null; });

// The human always drives the home player nearest the ball (never the
// keeper); control hops as the ball moves.
let switchT = 0;
function chooseHuman(dt) {
  switchT -= dt;
  if (switchT > 0) return;
  switchT = 0.3;
  let best = null;
  let bd = Infinity;
  for (const p of match.players) {
    if (p.team !== HOME || p.role === 'GK') continue;
    const d = dist(p.x, p.y, match.ball.x, match.ball.y);
    if (d < bd) { bd = d; best = p; }
  }
  if (best && best !== match.human) {
    if (match.human) match.human.human = false;
    best.human = true;
    match.human = best;
  }
}

function pollInput() {
  const p = match.human;
  const input = match.input;
  if (!p) return;
  let dx = 0;
  let dy = 0;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
  if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
  input.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
  input.pass = keys.has('Space');
  input.shoot = keys.has('KeyX') || keys.has('KeyK');
  input.aimX = mouseAim ? mouseAim.x : null;
  input.aimY = mouseAim ? mouseAim.y : null;
  if (dx !== 0 || dy !== 0) {
    input.tx = p.x + dx * 90;
    input.ty = p.y + dy * 90;
  } else if (mouseTarget) {
    input.tx = mouseTarget.x;
    input.ty = mouseTarget.y;
  } else {
    input.tx = p.x;
    input.ty = p.y;
  }
}

// ---- loop ------------------------------------------------------------------
const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  const t = now / 1000;
  if (!isShot) {
    acc += Math.min(0.1, (now - last) / 1000);
    while (acc >= STEP) {
      chooseHuman(STEP);
      pollInput();
      stepMatch(match, STEP, runHuman);
      acc -= STEP;
    }
  }
  drawScene(ctx, match, isShot ? 2.35 : t);
  last = now;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
