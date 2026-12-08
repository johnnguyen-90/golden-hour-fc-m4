// Golden Hour FC — the Sunset Cliffs ground: sky, sea, stands, crowd,
// banners, the striped pitch, its markings and both goals.
// One job: paint everything that does not move, in the light of the act.

import { PITCH, GOAL_W, GOAL_DEPTH, CENTER, VIEW_W, VIEW_H } from './config.js';
import { makeRng } from './random.js';

// The crowd is generated once from a fixed seed: the same faces every frame.
const crowd = [];
{
  const rng = makeRng(20261207);
  const skins = ['#f2c79b', '#c98d5f', '#8a5a33', '#6e4525', '#ffd9b0'];
  const tops = ['#e8e4da', '#d94f3d', '#3d6ad9', '#f6a821', '#12b5a5', '#eeeeee', '#7a4fd0'];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 118; i++) {
      crowd.push({
        x: 26 + i * 10.6 + rng() * 4,
        y: 128 + row * 13,
        skin: skins[Math.floor(rng() * skins.length)],
        top: tops[Math.floor(rng() * tops.length)],
        bob: rng() * Math.PI * 2,
        arm: rng(),
      });
    }
  }
}

// A few individual fans, painted larger than the crowd dots and drawn
// over the plate: scarves, raised arms and small flags, so the stand reads
// as people rather than a flat mosaic at thumbnail scale. Fixed seed: the
// same faces every frame.
const heroFans = [];
{
  const rng = makeRng(4242);
  const skins = ['#f2c79b', '#c98d5f', '#8a5a33', '#ffd9b0'];
  const scarves = ['#f6a821', '#12b5a5', '#d94f3d', '#f4f1e6'];
  for (let i = 0; i < 18; i++) {
    heroFans.push({
      x: 52 + i * 66 + rng() * 22,
      y: 118 + rng() * 30,
      skin: skins[Math.floor(rng() * skins.length)],
      scarf: scarves[Math.floor(rng() * scarves.length)],
      flag: rng() < 0.28,
      arms: rng(),
    });
  }
}

function drawHeroFans(ctx, t, excited) {
  for (const f of heroFans) {
    const bob = Math.sin(t * 2.2 + f.x) * (excited ? 2 : 0.7);
    // Body: a painted top with a light stripe across it.
    ctx.fillStyle = f.scarf;
    ctx.fillRect(f.x - 5, f.y + 5 + bob, 10, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(f.x - 5, f.y + 5 + bob, 10, 2);
    // Head, with a dark painted outline.
    ctx.fillStyle = f.skin;
    ctx.beginPath();
    ctx.arc(f.x, f.y + bob, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,16,8,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // A small flag on a pole, or raised arms when the crowd is excited.
    if (f.flag) {
      ctx.strokeStyle = '#e8e4da';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(f.x + 5, f.y + 6 + bob);
      ctx.lineTo(f.x + 5, f.y - 12 + bob);
      ctx.stroke();
      ctx.fillStyle = f.scarf;
      ctx.beginPath();
      ctx.moveTo(f.x + 5, f.y - 12 + bob);
      ctx.lineTo(f.x + 15, f.y - 9 + bob);
      ctx.lineTo(f.x + 5, f.y - 6 + bob);
      ctx.closePath();
      ctx.fill();
    } else if (excited && f.arms > 0.6) {
      ctx.strokeStyle = f.skin;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(f.x - 4, f.y + 6 + bob);
      ctx.lineTo(f.x - 8, f.y - 4 + bob);
      ctx.moveTo(f.x + 4, f.y + 6 + bob);
      ctx.lineTo(f.x + 8, f.y - 4 + bob);
      ctx.stroke();
    }
  }
}

// The painted plates: one hand-painted backdrop per act, all four in the
// same impasto gouache material, band-mapped onto this ground's exact
// layout (sky, crowd, banners, grass) so the painted pitch and the played
// pitch are the same rectangle. They live in game/assets/ as plain image
// files. While a plate is still loading — or if it cannot load at all —
// the procedural painting below stands in for it, so the ground never
// renders blank.
const PLATE_SRC = {
  dawn: 'assets/bg-dawn.jpg',
  noon: 'assets/bg-noon.jpg',
  golden: 'assets/bg-golden.jpg',
  sunset: 'assets/bg-sunset.jpg',
};
const plates = {};
for (const [id, src] of Object.entries(PLATE_SRC)) {
  const img = new Image();
  img.onload = () => { plates[id] = img; };
  img.src = src;
}

function drawSky(ctx, act, t) {
  const g = ctx.createLinearGradient(0, 0, 0, PITCH.y);
  g.addColorStop(0, act.skyTop);
  g.addColorStop(0.62, act.skyMid);
  g.addColorStop(1, act.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, PITCH.y + 2);
  // The sun, low over the sea at dawn and sunset, high at noon.
  const glow = ctx.createRadialGradient(act.sunX, act.sunY, 4, act.sunX, act.sunY, act.sunR * 3.4);
  glow.addColorStop(0, act.sunGlow);
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(act.sunX - act.sunR * 3.4, 0, act.sunR * 6.8, PITCH.y + 2);
  ctx.fillStyle = act.sunCore;
  ctx.beginPath();
  ctx.arc(act.sunX, act.sunY, act.sunR, 0, Math.PI * 2);
  ctx.fill();
  // Two soft clouds, drifting very slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[330, 44, 1], [880, 30, 0.7], [1120, 58, 0.85]]) {
    const x = cx + Math.sin(t * 0.05 + cx) * 6;
    ctx.beginPath();
    ctx.ellipse(x, cy, 44 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * s, cy + 3 * s, 30 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 32 * s, cy + 4 * s, 26 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // The sea: a bright band under the sky on the left and right of the stand.
  ctx.fillStyle = 'rgba(70,140,190,0.85)';
  ctx.fillRect(0, 96, 30, 66);
  ctx.fillRect(VIEW_W - 30, 96, 30, 66);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fillRect(0, 108, 30, 3);
  ctx.fillRect(VIEW_W - 30, 118, 30, 3);
}

function drawStand(ctx, act, t, excited) {
  // Stand body behind the far touchline.
  ctx.fillStyle = act.stand;
  ctx.fillRect(30, 108, VIEW_W - 60, 62);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(30, 108, VIEW_W - 60, 8);
  // Crowd: heads and shoulders, bobbing; arms rise when the crowd is excited.
  for (const c of crowd) {
    const bob = Math.sin(t * 2.2 + c.bob) * (excited ? 2.4 : 0.8);
    ctx.fillStyle = c.top;
    ctx.globalAlpha = act.crowdDim;
    ctx.fillRect(c.x - 3.4, c.y + 4 + bob, 6.8, 6);
    ctx.fillStyle = c.skin;
    ctx.beginPath();
    ctx.arc(c.x, c.y + bob, 3.1, 0, Math.PI * 2);
    ctx.fill();
    if (excited && c.arm > 0.72) {
      ctx.strokeStyle = c.skin;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(c.x - 3, c.y + 5 + bob);
      ctx.lineTo(c.x - 5.5, c.y - 3 + bob);
      ctx.moveTo(c.x + 3, c.y + 5 + bob);
      ctx.lineTo(c.x + 5.5, c.y - 3 + bob);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  // Banners along the stand front: warm and lit at sunset.
  const banners = [
    ['GOLDEN HOUR FC', '#f6a821', '#1d2a4a'],
    ['SUNSET CLIFFS', '#f4f1e6', '#0a8a7e'],
    ['EST. 1962', '#ffd98f', '#7a2d12'],
    ['TEAL BAY AWAY END', '#12b5a5', '#083b36'],
  ];
  banners.forEach(([text, bg, fg], i) => {
    const x = 52 + i * 306;
    ctx.fillStyle = bg;
    ctx.fillRect(x, 158, 282, 15);
    if (act.bannerGlow > 0) {
      ctx.fillStyle = `rgba(255,190,90,${0.18 * act.bannerGlow})`;
      ctx.fillRect(x, 158, 282, 15);
    }
    ctx.fillStyle = fg;
    ctx.font = 'bold 10px Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 141, 166);
  });
}

function drawGoal(ctx, x, dir, act) {
  // dir -1: goal on the left edge (mouth opens right); +1 mirrored.
  const top = CENTER.y - GOAL_W / 2;
  const backX = x + dir * -GOAL_DEPTH;
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(backX, top + 10);
  ctx.lineTo(backX, top + GOAL_W - 10);
  ctx.lineTo(x, top + GOAL_W);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(x, top + (GOAL_W / 5) * i);
    ctx.lineTo(backX, top + 10 + ((GOAL_W - 20) / 5) * i);
    ctx.stroke();
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, top - 2);
  ctx.lineTo(x, top + GOAL_W + 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(backX, top + 10);
  ctx.moveTo(x, top + GOAL_W);
  ctx.lineTo(backX, top + GOAL_W - 10);
  ctx.stroke();
}

export function drawPitch(ctx, act, t, crowdExcited) {
  drawSky(ctx, act, t);
  drawStand(ctx, act, t, crowdExcited);
  // Apron around the grass.
  ctx.fillStyle = act.apron;
  ctx.fillRect(0, PITCH.y - 8, VIEW_W, 800 - PITCH.y + 8);
  // Mowing stripes, vertical bands.
  const bands = 14;
  const bw = PITCH.w / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? act.grassA : act.grassB;
    ctx.fillRect(PITCH.x + i * bw, PITCH.y, bw + 1, PITCH.h);
  }
  // A painterly speckle so the grass is not flat.
  const rng = makeRng(77);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 260; i++) {
    ctx.fillRect(PITCH.x + rng() * PITCH.w, PITCH.y + rng() * PITCH.h, 3, 1.6);
  }
  // The act's painted plate, laid over the procedural ground: the same
  // layout, but every surface — sky, crowd, banners, grass — carries the
  // painter's hand instead of a flat fill. The line markings and both
  // goals are still drawn fresh on top of it below, so the pitch the
  // match plays on stays exact to the pixel.
  const plate = plates[act.id];
  if (plate) ctx.drawImage(plate, 0, 0, VIEW_W, VIEW_H);
  // Individual fans over the painted crowd, so the stand reads as people.
  drawHeroFans(ctx, t, crowdExcited);
  // Line markings.
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(CENTER.x, PITCH.y);
  ctx.lineTo(CENTER.x, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(CENTER.x, CENTER.y, 4, 0, Math.PI * 2);
  ctx.fill();
  // Boxes at both ends.
  for (const dir of [-1, 1]) {
    const gx = dir < 0 ? PITCH.x : PITCH.x + PITCH.w;
    const inward = -dir;
    ctx.strokeRect(
      Math.min(gx, gx + inward * 150), CENTER.y - 150, 150, 300,
    );
    ctx.strokeRect(
      Math.min(gx, gx + inward * 58), CENTER.y - 84, 58, 168,
    );
    ctx.beginPath();
    ctx.arc(gx + inward * 104, CENTER.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
    // The D: an arc on the penalty spot, only its part outside the box.
    ctx.beginPath();
    if (dir < 0) ctx.arc(gx + inward * 104, CENTER.y, 66, -0.92, 0.92);
    else ctx.arc(gx + inward * 104, CENTER.y, 66, Math.PI - 0.92, Math.PI + 0.92);
    ctx.stroke();
  }
  drawGoal(ctx, PITCH.x, -1, act);
  drawGoal(ctx, PITCH.x + PITCH.w, 1, act);
}
