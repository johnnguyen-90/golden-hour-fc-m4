// Golden Hour FC — the football brain: who chases, who supports, when to
// pass, when to shoot, how the keeper guards his line. Used for every
// computer player on both teams; the human drives one home player instead.
// One job: decisions. Movement itself lives in players.js (movePlayer).

import { PITCH, CENTER, GOAL_W } from './config.js';
import { clamp, dist } from './random.js';
import { movePlayer, setPose } from './players.js';
import { kickBall } from './ball.js';

export function goalMouth(team) {
  // The goal this team attacks.
  return {
    x: team.attackDir > 0 ? PITCH.x + PITCH.w : PITCH.x,
    y: CENTER.y,
  };
}

export function ownGoal(team) {
  return {
    x: team.attackDir > 0 ? PITCH.x : PITCH.x + PITCH.w,
    y: CENTER.y,
  };
}

function teammatesOf(match, p) {
  return match.players.filter((q) => q.team === p.team && q !== p);
}

function opponentsOf(match, p) {
  return match.players.filter((q) => q.team !== p.team);
}

function nearest(list, x, y) {
  let best = null;
  let bd = Infinity;
  for (const q of list) {
    const d = dist(q.x, q.y, x, y);
    if (d < bd) { bd = d; best = q; }
  }
  return { player: best, d: bd };
}

// A pass target: the teammate with the clearest lane and the most ground
// gained toward the attacked goal. Returns null when nobody is on.
export function bestPass(match, p) {
  const goal = goalMouth(p.team);
  let best = null;
  let bestScore = -Infinity;
  for (const mate of teammatesOf(match, p)) {
    if (mate.role === 'GK') continue;
    const gain = (goal.x - p.x) * p.team.attackDir - (goal.x - mate.x) * p.team.attackDir;
    let lane = 1;
    for (const foe of opponentsOf(match, p)) {
      const dLine = distToSegment(foe.x, foe.y, p.x, p.y, mate.x, mate.y);
      if (dLine < 26) lane -= 0.55;
    }
    const score = gain * 0.6 + lane * 160 - dist(p.x, p.y, mate.x, mate.y) * 0.25;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return bestScore > -40 ? best : null;
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return dist(px, py, ax + dx * t, ay + dy * t);
}

export function tryTakeBall(match, p, dt) {
  const ball = match.ball;
  if (ball.owner === p || ball.free > 0 || ball.protect > 0) return;
  if (ball.owner && ball.owner.team === p.team) return;
  if (dist(p.x, p.y, ball.x, ball.y) < 17 && ball.z < 26) {
    ball.owner = p;
    ball.protect = 0.9;
    match.possession = p.team;
  }
}

function dribble(match, p, dt) {
  const goal = goalMouth(p.team);
  // Run at the goal but bend away from the nearest marker.
  const foe = nearest(opponentsOf(match, p), p.x, p.y);
  let tx = goal.x;
  let ty = goal.y + Math.sin(match.time * 0.7 + p.id) * 60;
  if (foe.player && foe.d < 90) {
    ty += (p.y < foe.player.y ? -70 : 70);
  }
  const sprint = foe.d > 55 && p.stamina > 0.45;
  movePlayer(p, tx, ty, dt, sprint);
}

function decideWithBall(match, p, dt) {
  const ball = match.ball;
  const goal = goalMouth(p.team);
  const dGoal = dist(p.x, p.y, goal.x, goal.y);
  const foe = nearest(opponentsOf(match, p), p.x, p.y);
  if (p.kickCooldown <= 0) {
    // Shoot when close and the angle is real: the shot rises (lift).
    if (dGoal < 340 && Math.abs(p.y - goal.y) < 175) {
      const aimY = goal.y + (match.rng() - 0.5) * (GOAL_W - 14);
      kickBall(ball, p, goal.x - p.x, aimY - p.y, 560 + match.rng() * 160, 150 + match.rng() * 130);
      setPose(p, 'kick', 0.32);
      p.kickCooldown = 1.2;
      match.onShot(p);
      return;
    }
    // Pass when pressed; otherwise carry it forward — a carrier who
    // passes whenever he is far from goal never gets anywhere.
    const mate = bestPass(match, p);
    if (mate && (foe.d < 64 || match.rng() < 0.01)) {
      kickBall(ball, p, mate.x - p.x, mate.y - p.y, clamp(dist(p.x, p.y, mate.x, mate.y) * 2.1, 240, 520), 24);
      setPose(p, 'kick', 0.26);
      p.kickCooldown = 0.9;
      return;
    }
  }
  dribble(match, p, dt);
}

// Where a player without the ball should be: his formation spot shifted
// toward the ball and toward the attack when his team has it.
export function supportSpot(match, p) {
  const ball = match.ball;
  const shift = p.team === match.possession ? 0.34 : 0.16;
  let x = p.homeX + (ball.x - p.homeX) * shift;
  let y = p.homeY + (ball.y - p.homeY) * (shift + 0.08);
  if (p.role === 'GK') {
    const own = ownGoal(p.team);
    x = own.x + (own.x < CENTER.x ? 26 : -26);
    y = CENTER.y + clamp((ball.y - CENTER.y) * 0.3, -GOAL_W / 2 + 8, GOAL_W / 2 - 8);
  }
  return { x, y };
}

export function controlPlayer(match, p, dt) {
  const ball = match.ball;
  if (p.role === 'GK') {
    const spot = supportSpot(match, p);
    movePlayer(p, spot.x, spot.y, dt, false);
    // Keeper dives at a close, fast ball heading for his mouth.
    const own = ownGoal(p.team);
    const incoming = Math.abs(ball.vx) > 300 && Math.sign(ball.vx) === (own.x < CENTER.x ? -1 : 1);
    if (incoming && Math.abs(ball.x - own.x) < 95 && Math.abs(ball.y - own.y) < GOAL_W) {
      setPose(p, 'dive', 0.5);
      if (dist(p.x, p.y, ball.x, ball.y) < 28 && ball.z < 90) {
        kickBall(ball, p, p.team.attackDir * 300, (match.rng() - 0.5) * 260, 430, 190);
        match.onSave(p);
      }
    }
    tryTakeBall(match, p, dt);
    if (ball.owner === p) {
      const mate = bestPass(match, p) || teammatesOf(match, p)[2];
      if (mate) {
        kickBall(ball, p, mate.x - p.x, mate.y - p.y, 480, 120);
        p.kickCooldown = 1;
      }
    }
    return;
  }
  if (ball.owner === p) {
    decideWithBall(match, p, dt);
    return;
  }
  // The two nearest players of the ball-less team press; the rest hold shape.
  const mates = match.players
    .filter((q) => q.team === p.team && q.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const pressRank = mates.indexOf(p);
  if (!ball.owner || ball.owner.team !== p.team) {
    if (pressRank === 0) {
      movePlayer(p, ball.x, ball.y, dt, dist(p.x, p.y, ball.x, ball.y) > 120);
      tryTakeBall(match, p, dt);
      return;
    }
    if (pressRank === 1 && ball.owner) {
      // Second man cuts the pass lane to the owner's best option.
      const target = bestPass(match, ball.owner);
      if (target) {
        movePlayer(p, (ball.x + target.x) / 2, (ball.y + target.y) / 2, dt, false);
        tryTakeBall(match, p, dt);
        return;
      }
    }
  } else if (pressRank <= 1) {
    // With the ball ours, the nearest men run beyond it for a through pass.
    const goal = goalMouth(p.team);
    movePlayer(p, p.homeX + (goal.x - p.homeX) * 0.3, p.homeY, dt, p.stamina > 0.5);
    return;
  }
  const spot = supportSpot(match, p);
  movePlayer(p, spot.x, spot.y, dt, false);
}
