// Golden Hour FC — the match itself: teams, formations, the clock, the
// score, the event log, goal and full-time flow, and the four staged
// scenes the screenshots are taken from.
// One job: match state and its rules; brains are ai.js, bodies players.js.

import { HOME, AWAY, PITCH, CENTER, MINUTES_PER_SECOND, ACTS } from './config.js';
import { makePlayer, setPose, tickPose, movePlayer } from './players.js';
import { makeBall, placeBall, stepBall } from './ball.js';
import { controlPlayer, bestPass, goalMouth } from './ai.js';
import { kickBall } from './ball.js';
import { makeRng, clamp, dist } from './random.js';

function formation(team) {
  // Homes are written for the home side (defends left, attacks right) and
  // mirrored for the away side.
  const cy = CENTER.y;
  const spots = [
    ['GK', 1, 30, 0],
    ['DF', 4, 240, -118],
    ['DF', 5, 240, 118],
    ['MF', 8, 452, -86],
    ['MF', 10, 452, 92],
    ['FW', 9, 566, -6],
  ];
  return spots.map(([role, number, dx, dy]) => {
    const x = team.attackDir > 0 ? PITCH.x + dx : PITCH.x + PITCH.w - dx;
    const p = makePlayer(team, role, number, x, cy + dy);
    if (team === AWAY) p.number = { 1: 1, 4: 2, 5: 5, 8: 6, 10: 8, 9: 7 }[number];
    return p;
  });
}

export function makeMatch(seed) {
  const match = {
    rng: makeRng(seed),
    players: [...formation(HOME), ...formation(AWAY)],
    ball: makeBall(),
    time: 0,
    minute: 0,
    score: { home: 0, away: 0 },
    phase: 'play', // play | goal | fulltime
    phaseT: 0,
    possession: HOME,
    crowdExcited: 0,
    log: [],
    actOverride: null,
    human: null,
    onShot(p) {
      if (match.rng() < 0.4) {
        addLog(match, `${Math.floor(match.minute)}'`, `Shot — ${p.team.short} #${p.number} drives it goalwards`);
      }
    },
    onSave(p) {
      addLog(match, `${Math.floor(match.minute)}'`, `SAVE! ${p.team.short} keeper turns it away`);
    },
  };
  match.human = match.players.find((p) => p.team === HOME && p.role === 'FW');
  match.human.human = true;
  addLog(match, "1'", 'The teams are out at Sunset Cliffs');
  kickoff(match, HOME);
  return match;
}

export function addLog(match, stamp, text) {
  match.log.push({ stamp, text });
  if (match.log.length > 4) match.log.shift();
}

export function kickoff(match, teamWithBall) {
  for (const p of match.players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.pose = 'idle';
    p.stamina = Math.min(1, p.stamina + 0.3);
  }
  placeBall(match.ball, CENTER.x, CENTER.y);
  const taker = match.players.find((p) => p.team === teamWithBall && p.role === 'FW');
  taker.x = CENTER.x - teamWithBall.attackDir * 16;
  taker.y = CENTER.y;
  match.ball.owner = taker;
  match.possession = teamWithBall;
}

function onGoal(match, scoringTeam) {
  if (scoringTeam === HOME) match.score.home += 1;
  else match.score.away += 1;
  const scorer = match.ball.lastKick;
  const name = scorer && scorer.team === scoringTeam ? ` #${scorer.number}` : '';
  addLog(match, `${Math.floor(match.minute)}'`,
    `GOAL! ${scoringTeam.name}${name} — ${match.score.home}-${match.score.away}`);
  match.phase = 'goal';
  match.phaseT = 3.4;
  match.crowdExcited = 5;
  for (const p of match.players) {
    if (p.team === scoringTeam && dist(p.x, p.y, match.ball.x, match.ball.y) < 320) setPose(p, 'celebrate', 3.2);
    if (p.team !== scoringTeam && p.role !== 'GK' && dist(p.x, p.y, match.ball.x, match.ball.y) < 200) setPose(p, 'beaten', 3.2);
  }
}

export function stepMatch(match, dt, humanControl) {
  match.time += dt;
  if (match.crowdExcited > 0) match.crowdExcited -= dt;
  for (const p of match.players) tickPose(p, dt);
  if (match.phase === 'goal') {
    match.phaseT -= dt;
    if (match.phaseT <= 0) {
      match.phase = 'play';
      kickoff(match, match.possession === HOME ? AWAY : HOME);
    }
    return;
  }
  if (match.phase === 'fulltime') return;
  match.minute = Math.min(90, match.minute + dt * MINUTES_PER_SECOND);
  if (match.minute >= 90) {
    match.phase = 'fulltime';
    match.crowdExcited = 12;
    addLog(match, "90'", `FULL TIME — ${HOME.name} ${match.score.home}-${match.score.away} ${AWAY.name}`);
    const winners = match.score.home > match.score.away ? HOME : match.score.away > match.score.home ? AWAY : null;
    for (const p of match.players) {
      if (winners && p.team === winners) setPose(p, 'celebrate', 999);
      else if (winners) setPose(p, 'beaten', 999);
    }
    return;
  }
  for (const p of match.players) {
    if (p.human && humanControl) humanControl(match, p, dt);
    else controlPlayer(match, p, dt);
  }
  const event = stepBall(match.ball, dt);
  if (event === 'goal-left-scores') onGoal(match, HOME);
  else if (event === 'goal-right-scores') onGoal(match, AWAY);
}

// The human's hands: main.js fills match.input each frame; this runs it.
export function runHuman(match, p, dt) {
  const input = match.input;
  if (!input) return;
  const ball = match.ball;
  import_tryTake(match, p);
  if (ball.owner === p && p.kickCooldown <= 0) {
    if (input.shoot) {
      const goal = goalMouth(p.team);
      const tx = input.aimX ?? goal.x;
      const ty = input.aimY ?? goal.y;
      kickBall(ball, p, tx - p.x, ty - p.y, 600, 170);
      setPose(p, 'kick', 0.32);
      p.kickCooldown = 1;
      match.onShot(p);
      return;
    }
    if (input.pass) {
      const mate = bestPass(match, p);
      if (mate) {
        kickBall(ball, p, mate.x - p.x, mate.y - p.y, clamp(dist(p.x, p.y, mate.x, mate.y) * 2.1, 240, 520), 24);
        setPose(p, 'kick', 0.26);
        p.kickCooldown = 0.8;
        return;
      }
    }
  }
  if (input.tx !== null && input.tx !== undefined) {
    movePlayer(p, input.tx, input.ty, dt, input.sprint);
  }
}

function import_tryTake(match, p) {
  const ball = match.ball;
  if (ball.owner === p || ball.free > 0 || ball.protect > 0) return;
  if (ball.owner && ball.owner.team === p.team) return;
  if (dist(p.x, p.y, ball.x, ball.y) < 17 && ball.z < 26) {
    ball.owner = p;
    ball.protect = 0.9;
    match.possession = p.team;
  }
}

// ---- The four staged scenes (screenshots) --------------------------------
// Each sets the clock, the score, the light and a frozen moment of the same
// match story: dawn kick-off, a midday goal, a golden-hour counter, and the
// sunset full-time celebration. main.js renders them without stepping.

export function stageShot(match, n) {
  const byRole = (team, role, num) =>
    match.players.find((p) => p.team === team && (num ? p.number === num : p.role === role));
  kickoff(match, HOME);
  match.log = [];
  match.actOverride = ACTS[n - 1];
  match.phase = 'play';
  if (n === 1) {
    match.minute = 4.2;
    addLog(match, "1'", 'The teams are out at Sunset Cliffs');
    addLog(match, "4'", 'KICK-OFF — Golden Hour FC vs Teal Bay United');
  } else if (n === 2) {
    match.minute = 38.8;
    match.score.home = 1;
    const scorer = byRole(HOME, 'FW');
    scorer.x = 1052; scorer.y = CENTER.y - 20;
    setPose(scorer, 'kick', 999);
    const ten = byRole(HOME, 'MF', 10);
    ten.x = 962; ten.y = CENTER.y + 96;
    setPose(ten, 'celebrate', 999);
    const keeper = byRole(AWAY, 'GK');
    keeper.x = 1196; keeper.y = CENTER.y + 26;
    setPose(keeper, 'dive', 999);
    const df = byRole(AWAY, 'DF', 5);
    df.x = 1128; df.y = CENTER.y - 108;
    placeBall(match.ball, 1152, CENTER.y - 40);
    match.ball.vx = 520; match.ball.vy = -60; match.ball.z = 36; match.ball.vz = 60;
    match.ball.lastKick = scorer;
    match.crowdExcited = 9;
    addLog(match, "21'", 'GOLD #10 rattles the crossbar');
    addLog(match, "38'", 'GOAL! GOLD #9 curls it into the top corner — 1-0');
  } else if (n === 3) {
    match.minute = 67.4;
    match.score.home = 1;
    match.score.away = 1;
    const carrier = byRole(AWAY, 'FW');
    carrier.x = 700; carrier.y = CENTER.y + 118;
    carrier.face = -1;
    setPose(carrier, 'run', 999);
    carrier.runPhase = 2.2;
    placeBall(match.ball, 684, CENTER.y + 127);
    match.ball.owner = carrier;
    match.possession = AWAY;
    const presser = byRole(HOME, 'MF', 8);
    presser.x = 742; presser.y = CENTER.y + 84;
    presser.face = -1;
    setPose(presser, 'run', 999);
    presser.runPhase = 5.1;
    const runner = byRole(AWAY, 'MF', 8);
    runner.x = 560; runner.y = CENTER.y - 40;
    setPose(runner, 'run', 999);
    runner.runPhase = 1.2;
    addLog(match, "59'", 'GOAL! TEAL #7 levels it at Sunset Cliffs — 1-1');
    addLog(match, "67'", 'Teal Bay break fast — #7 drives through midfield');
  } else {
    match.minute = 90;
    match.score.home = 2;
    match.score.away = 1;
    match.phase = 'fulltime';
    match.crowdExcited = 12;
    const spots = [[640, CENTER.y - 30], [596, CENTER.y + 42], [700, CENTER.y + 66], [742, CENTER.y - 58], [548, CENTER.y - 84], [688, CENTER.y - 130]];
    match.players.filter((p) => p.team === HOME).forEach((p, i) => {
      if (p.role === 'GK') return;
      p.x = spots[i][0]; p.y = spots[i][1];
      setPose(p, 'celebrate', 999);
    });
    match.players.filter((p) => p.team === AWAY && p.role !== 'GK').forEach((p, i) => {
      p.x = 380 + i * 96; p.y = CENTER.y + (i % 2 === 0 ? 150 : -170);
      setPose(p, 'beaten', 999);
    });
    placeBall(match.ball, CENTER.x + 24, CENTER.y + 8);
    addLog(match, "88'", 'GOAL! GOLD #10 wins it at the death — 2-1');
    addLog(match, "90'", 'FULL TIME — Golden Hour FC 2-1 Teal Bay United');
  }
}
