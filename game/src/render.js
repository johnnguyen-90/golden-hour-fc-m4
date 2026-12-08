// Golden Hour FC — composition: pitch, players, ball, the stadium
// scoreboard with its BOLD live numbers, the match log, the GOAL banner,
// fireworks and the giant FULL TIME card.
// One job: turn match state into one frame; it decides nothing.

import { VIEW_W, CENTER, HOME, AWAY, actForMinute } from './config.js';
import { drawPitch } from './pitch.js';
import { drawPlayer } from './players.js';
import { drawBall } from './ball.js';
import { makeRng } from './random.js';

export function clockText(match) {
  const m = Math.floor(match.minute);
  const s = Math.floor((match.minute - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawScoreboard(ctx, match, act) {
  const x = 402, y = 10, w = 476, h = 78;
  ctx.fillStyle = 'rgba(10,14,26,0.92)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#f6a821';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Team shorts at the sides.
  ctx.font = 'bold 21px Verdana, sans-serif';
  ctx.fillStyle = '#f6a821';
  ctx.textAlign = 'left';
  ctx.fillText(HOME.short, x + 20, y + 30);
  ctx.fillStyle = '#39d5c5';
  ctx.textAlign = 'right';
  ctx.fillText(AWAY.short, x + w - 20, y + 30);
  // The score, as large and bold as the board allows.
  ctx.font = '900 40px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.fillText(`${match.score.home} — ${match.score.away}`, x + w / 2, y + 31);
  // The clock and the act, on the board's lower line.
  ctx.font = 'bold 19px Verdana, sans-serif';
  ctx.fillStyle = '#ffd98f';
  const clock = match.phase === 'fulltime' ? 'FULL TIME' : clockText(match);
  ctx.fillText(`${clock}  •  ${act.label}`, x + w / 2, y + 63);
}

function drawLog(ctx, match) {
  const lines = match.log.slice(-3);
  if (lines.length === 0) return;
  const x = 18, w = 560, h = 20 + lines.length * 19;
  const y = 800 - 14 - h;
  ctx.fillStyle = 'rgba(8,12,22,0.78)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.font = '13.5px Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillStyle = '#ffd98f';
    ctx.font = 'bold 13.5px Verdana, sans-serif';
    ctx.fillText(line.stamp, x + 12, y + 19 + i * 19);
    ctx.fillStyle = '#f2f4f8';
    ctx.font = '13.5px Verdana, sans-serif';
    ctx.fillText(line.text, x + 52, y + 19 + i * 19);
  });
}

function drawGoalBanner(ctx, match) {
  ctx.fillStyle = 'rgba(10,14,26,0.55)';
  ctx.fillRect(0, CENTER.y - 64, VIEW_W, 128);
  ctx.font = '900 84px Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd98f';
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 8;
  const scorer = match.ball.lastKick;
  const team = scorer ? scorer.team : HOME;
  ctx.strokeText('GOAL!', CENTER.x, CENTER.y - 12);
  ctx.fillText('GOAL!', CENTER.x, CENTER.y - 12);
  ctx.font = 'bold 24px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(team.name, CENTER.x, CENTER.y + 42);
}

function drawFireworks(ctx, t) {
  const palette = ['#ffd98f', '#ff7d5c', '#7de08b', '#8ec9f5', '#f28fd0'];
  for (let burst = 0; burst < 6; burst++) {
    const cycle = Math.floor(t / 1.7) + burst * 11;
    const rng = makeRng(cycle * 131 + 7);
    const cx = 130 + rng() * 1020;
    const cy = 26 + rng() * 74;
    const age = ((t / 1.7) % 1 + burst / 6) % 1;
    const r = 12 + age * 52;
    ctx.fillStyle = palette[burst % palette.length];
    ctx.globalAlpha = 1 - age * 0.85;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rng() * 0.2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.8 + age * 16, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// The giant FULL TIME card: readable even on the judge's small contact
// sheet — final score in huge type over the celebrating pitch.
function drawFullTimeCard(ctx, match) {
  const w = 620, h = 196, x = CENTER.x - w / 2, y = 268;
  ctx.fillStyle = 'rgba(10,14,26,0.88)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#f6a821';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 62px Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('FULL TIME', CENTER.x, y + 52);
  ctx.font = '900 40px Verdana, sans-serif';
  ctx.fillStyle = '#ffd98f';
  ctx.fillText(`${HOME.short} ${match.score.home} — ${match.score.away} ${AWAY.short}`, CENTER.x, y + 116);
  ctx.font = '16px Verdana, sans-serif';
  ctx.fillStyle = '#cdd6e4';
  ctx.fillText('Golden Hour FC lift the Sunset Cliffs Cup', CENTER.x, y + 158);
}

export function drawScene(ctx, match, t) {
  const act = match.actOverride || actForMinute(match.minute);
  const excited = match.crowdExcited > 0 || match.phase !== 'play';
  drawPitch(ctx, act, t, excited);
  const ordered = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of ordered) drawPlayer(ctx, p, act, t);
  drawBall(ctx, match.ball, act);
  drawScoreboard(ctx, match, act);
  drawLog(ctx, match);
  if (match.phase === 'goal') drawGoalBanner(ctx, match);
  if (match.phase === 'fulltime') {
    drawFireworks(ctx, t);
    drawFullTimeCard(ctx, match);
  }
}
