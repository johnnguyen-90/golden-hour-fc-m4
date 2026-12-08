// Golden Hour FC — the ball: position, velocity, height for rising shots,
// possession and its painted look (it must read at speed: white, bold
// shadow, a motion smear when it flies).
// One job: the ball's physics and drawing; who may kick it lives in ai.js.

import { PITCH, GOAL_W, CENTER } from './config.js';
import { clamp } from './random.js';

export function makeBall() {
  return {
    x: CENTER.x, y: CENTER.y,
    vx: 0, vy: 0,
    z: 0, vz: 0,          // height above the grass and its velocity
    owner: null,          // player currently dribbling, or null
    free: 0,              // seconds the ball cannot be re-taken after a kick
    protect: 0,           // seconds a fresh owner cannot be robbed (a tackle
                          // must not fire every frame, or nobody ever gets
                          // a turn deciding with the ball)
  };
}

export function placeBall(ball, x, y) {
  ball.x = x; ball.y = y;
  ball.vx = 0; ball.vy = 0;
  ball.z = 0; ball.vz = 0;
  ball.owner = null;
  ball.free = 0;
  ball.protect = 0;
}

export function kickBall(ball, from, dx, dy, power, lift) {
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  ball.vx = (dx / len) * power;
  ball.vy = (dy / len) * power;
  ball.vz = lift;
  ball.owner = null;
  ball.free = 0.35;
  ball.lastKick = from;
}

export function stepBall(ball, dt) {
  if (ball.free > 0) ball.free -= dt;
  if (ball.protect > 0) ball.protect -= dt;
  if (ball.owner) {
    // Dribbled: the ball stays at the owner's feet, a touch ahead. A
    // carrier who runs it over the goal line inside the posts has scored;
    // anywhere else the ball is kept on the pitch.
    const o = ball.owner;
    ball.x = o.x + o.face * 13;
    ball.y = o.y + 9;
    ball.vx = o.vx; ball.vy = o.vy;
    ball.z = 0; ball.vz = 0;
    const inMouthNow = Math.abs(ball.y - CENTER.y) < GOAL_W / 2;
    if (ball.x < PITCH.x - 6 && inMouthNow) return 'goal-right-scores';
    if (ball.x > PITCH.x + PITCH.w + 6 && inMouthNow) return 'goal-left-scores';
    ball.x = clamp(ball.x, PITCH.x - 6, PITCH.x + PITCH.w + 6);
    ball.y = clamp(ball.y, PITCH.y + 6, PITCH.y + PITCH.h - 6);
    return null;
  }
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  // Rolling friction, stronger on the ground than in the air.
  const fr = ball.z > 1 ? 0.35 : 1.6;
  ball.vx -= ball.vx * fr * dt;
  ball.vy -= ball.vy * fr * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.vz -= 620 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = Math.abs(ball.vz) > 90 ? -ball.vz * 0.35 : 0;
    }
  }
  // Goal lines: a goal when the ball crosses inside the posts.
  const inMouth = Math.abs(ball.y - CENTER.y) < GOAL_W / 2;
  if (ball.x < PITCH.x - 6) {
    if (inMouth) return 'goal-right-scores'; // crossed the left line: right-attacking side scored
    ball.x = PITCH.x - 6; ball.vx = Math.abs(ball.vx) * 0.4;
  }
  if (ball.x > PITCH.x + PITCH.w + 6) {
    if (inMouth) return 'goal-left-scores';
    ball.x = PITCH.x + PITCH.w + 6; ball.vx = -Math.abs(ball.vx) * 0.4;
  }
  // Touchlines: bounce back in (this game keeps the ball flowing).
  if (ball.y < PITCH.y + 6) { ball.y = PITCH.y + 6; ball.vy = Math.abs(ball.vy) * 0.5; }
  if (ball.y > PITCH.y + PITCH.h - 6) { ball.y = PITCH.y + PITCH.h - 6; ball.vy = -Math.abs(ball.vy) * 0.5; }
  return null;
}

export function drawBall(ctx, ball, act) {
  const r = 7 + ball.z * 0.03;
  // Ground shadow shrinks and fades as the ball rises.
  ctx.fillStyle = act.shadow;
  ctx.globalAlpha = clamp(1 - ball.z / 160, 0.25, 0.8);
  ctx.beginPath();
  ctx.ellipse(ball.x + act.shadowDx * 0.4, ball.y + 5, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // A short smear behind a fast ball so it reads at speed.
  const sp = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  if (sp > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = r * 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ball.x - ball.vx * 0.045, ball.y - ball.z - ball.vy * 0.045);
    ctx.lineTo(ball.x, ball.y - ball.z);
    ctx.stroke();
  }
  const y = ball.y - ball.z;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#20242e';
  for (const [px, py] of [[0, 0], [-4.4, -3.4], [4.4, -3.4], [-3.4, 4.2], [3.6, 4.0]]) {
    ctx.beginPath();
    ctx.arc(ball.x + px * (r / 7), y + py * (r / 7), r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20,24,32,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ball.x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}
