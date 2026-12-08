// Golden Hour FC — the footballers: state, movement and the painted figure
// with its poses (idle, run cycle, kick, celebrate, keeper dive, beaten).
// One job: everything about a player that is not the team's brain (ai.js).

import { clamp, dist } from './random.js';
import { PITCH } from './config.js';

// The painted kits: one impasto gouache tile per team, generated to match
// the backdrop plates. A torso is filled with its team's tile (a canvas
// pattern, so every figure samples a different crop of the same paint),
// over the flat shirt colour — the kit reads as painted cloth, not a flat
// vector fill. While a tile is still loading the flat colour stands in.
const KIT_TEX_SRC = { home: 'assets/tex-home.jpg', away: 'assets/tex-away.jpg' };
const kitTex = {};
for (const [id, src] of Object.entries(KIT_TEX_SRC)) {
  const img = new Image();
  img.onload = () => { kitTex[id] = img; };
  img.src = src;
}

let nextId = 1;

export function makePlayer(team, role, number, homeX, homeY) {
  return {
    id: nextId++,
    team,
    role,               // 'GK' | 'DF' | 'MF' | 'FW'
    number,
    homeX, homeY,       // formation spot, in pitch pixels
    x: homeX, y: homeY,
    vx: 0, vy: 0,
    face: team.attackDir, // -1 left, +1 right
    speed: role === 'FW' ? 172 : role === 'MF' ? 160 : 148,
    stamina: 1,         // 0..1, sprinting drains it
    pose: 'idle',       // idle | run | kick | celebrate | dive | beaten
    poseT: 0,           // seconds left in a timed pose
    runPhase: 0,        // leg swing phase while running
    kickCooldown: 0,
    skin: team.skin[(number - 1) % team.skin.length],
  };
}

export function movePlayer(p, tx, ty, dt, sprint) {
  const d = dist(p.x, p.y, tx, ty);
  const tired = 0.72 + 0.28 * p.stamina;
  const top = p.speed * tired * (sprint ? 1.45 : 1);
  if (d > 3) {
    const step = Math.min(d, top * dt);
    p.vx = ((tx - p.x) / d) * (step / dt);
    p.vy = ((ty - p.y) / d) * (step / dt);
    p.x += (tx - p.x) * (step / d);
    p.y += (ty - p.y) * (step / d);
    if (Math.abs(p.vx) > 4) p.face = p.vx > 0 ? 1 : -1;
    if (p.pose === 'idle' || p.pose === 'run') p.pose = 'run';
    p.runPhase += dt * (sprint ? 13 : 10);
    if (sprint) p.stamina = clamp(p.stamina - dt * 0.16, 0.25, 1);
  } else {
    p.vx = 0; p.vy = 0;
    if (p.pose === 'run') p.pose = 'idle';
    p.stamina = clamp(p.stamina + dt * 0.05, 0, 1);
  }
  if (!sprint && p.pose !== 'run') p.stamina = clamp(p.stamina + dt * 0.04, 0, 1);
  // Nobody leaves the ground: players stay on the pitch and its apron,
  // however hard they chase a ball near the line.
  p.x = clamp(p.x, PITCH.x - 34, PITCH.x + PITCH.w + 34);
  p.y = clamp(p.y, PITCH.y - 26, PITCH.y + PITCH.h + 26);
}

export function setPose(p, pose, seconds) {
  p.pose = pose;
  p.poseT = seconds;
}

export function tickPose(p, dt) {
  if (p.poseT > 0) {
    p.poseT -= dt;
    if (p.poseT <= 0 && p.pose !== 'idle') p.pose = 'idle';
  }
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
}

// The figure: painted in flat shapes with a darker shade side, a soft shadow
// stretched by the act's light, a kit number on the back, and limbs posed by
// p.pose. About 36 px tall on the pitch.
export function drawPlayer(ctx, p, act, t) {
  const { x, y } = p;
  // Shadow first, offset by the act's sun.
  ctx.fillStyle = act.shadow;
  ctx.beginPath();
  ctx.ellipse(x + act.shadowDx, y + 15 + act.shadowDy, 13, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();

  const team = p.team;
  const run = p.pose === 'run';
  const swing = run ? Math.sin(p.runPhase) * 6 : 0;
  const bob = run ? Math.abs(Math.sin(p.runPhase)) * 1.6 : Math.sin(t * 2 + p.id) * 0.5;
  const celebrate = p.pose === 'celebrate';
  const beaten = p.pose === 'beaten';
  const dive = p.pose === 'dive';

  ctx.save();
  ctx.translate(x, y - bob);
  if (dive) {
    ctx.rotate(p.face * 1.25);
    ctx.translate(0, -6);
  }
  if (beaten) ctx.translate(0, 5);

  const legY = 6;
  ctx.strokeStyle = team.shorts;
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  // Legs: run cycle swings them, a kick pose throws the right leg forward,
  // a beaten player drops to his knees (short, bent legs).
  let lLeg = swing, rLeg = -swing;
  if (p.pose === 'kick') { rLeg = 11; lLeg = -2; }
  if (beaten) { lLeg = 3; rLeg = 3; }
  ctx.beginPath();
  ctx.moveTo(-3, legY);
  ctx.lineTo(-3 + lLeg * 0.55, legY + (beaten ? 5 : 10));
  ctx.moveTo(3, legY);
  ctx.lineTo(3 + rLeg * 0.55, legY + (beaten ? 5 : 10));
  ctx.stroke();
  // Boots.
  ctx.fillStyle = '#20242e';
  ctx.fillRect(-5 + lLeg * 0.55, legY + (beaten ? 4 : 9), 5, 3);
  ctx.fillRect(1 + rLeg * 0.55, legY + (beaten ? 4 : 9), 5, 3);

  // Torso in the kit shirt, painted: the flat shirt colour first, then
  // the team's impasto tile as a pattern over the same shape (a different
  // crop of the paint on every figure), a darker shade side, and — for the
  // home side — two painted stripes down the shirt, a white chest band on
  // the away shirt. A dark painted outline and a sun-side rim light keep
  // the figure readable against the grass.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.roundRect(-8, -8, 16, 15, 5);
  ctx.fill();
  const tex = kitTex[team.id];
  if (tex) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = ctx.createPattern(tex, 'repeat');
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = team.shirtShade;
  ctx.fillRect(p.face > 0 ? 2 : -8, -8, 6, 15);
  if (team.id === 'home') {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-4.5, -8, 2.6, 15);
    ctx.fillRect(1.8, -8, 2.6, 15);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(-8, -5, 16, 2.4);
  }
  // Painted outline + sun-side rim light.
  ctx.strokeStyle = 'rgba(20,16,8,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(-8, -8, 16, 15, 5);
  ctx.stroke();
  ctx.strokeStyle = act.sunCore;
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const rimX = act.sunX < 640 ? -8 : 8;
  ctx.moveTo(rimX, -7);
  ctx.lineTo(rimX, 6);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Shorts band, with a painted light stroke across it.
  ctx.fillStyle = team.shorts;
  ctx.fillRect(-8, 4, 16, 4.6);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(-8, 4, 16, 1.2);

  // Arms: down while running (pumping), up when celebrating, wide when diving.
  ctx.strokeStyle = team.shirt;
  ctx.lineWidth = 3.8;
  ctx.beginPath();
  if (celebrate) {
    ctx.moveTo(-6, -5);
    ctx.lineTo(-11, -16);
    ctx.moveTo(6, -5);
    ctx.lineTo(11, -16);
  } else if (dive) {
    ctx.moveTo(-6, -5);
    ctx.lineTo(-15, -9);
    ctx.moveTo(6, -5);
    ctx.lineTo(15, -9);
  } else {
    const pump = run ? Math.sin(p.runPhase) * 4 : 0;
    ctx.moveTo(-7, -4);
    ctx.lineTo(-9, 4 - pump * 0.4);
    ctx.moveTo(7, -4);
    ctx.lineTo(9, 4 + pump * 0.4);
  }
  ctx.stroke();

  // Head, painted: skin, hair cap, a dark painted outline and a small
  // sun-side highlight so the face is not a flat disc.
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(0, -13.5, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(30,20,10,0.85)';
  ctx.beginPath();
  ctx.arc(0, -16.4, 5.2, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,16,8,0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, -13.5, 5.6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,200,0.7)';
  ctx.beginPath();
  ctx.arc(act.sunX < 640 ? -2.6 : 2.6, -15.6, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Kit number on the back.
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = 'bold 8.5px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), 0, -1);
  ctx.restore();

  // On-pitch stamina arc under every player (green drains to red), and a
  // bright marker ring under the one the human drives.
  ctx.strokeStyle = 'rgba(10,20,10,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 12.5, 4.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = p.stamina > 0.4 ? '#8be06e' : '#e06e6e';
  ctx.beginPath();
  ctx.ellipse(x, y + 16, 12.5, 4.6, 0, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p.stamina);
  ctx.stroke();
  if (p.human) {
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 16, 16.5, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}
