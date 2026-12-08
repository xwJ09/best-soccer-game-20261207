// Pure match logic for NEON FUTSAL — no DOM, no clock, no randomness
// outside the seeded PRNG, so a Node script can play a whole match and
// the browser loop just calls step() with the real input each frame.
//
// States: 'title' -> 'play' -> ('goal' banner) -> 'play' ... -> 'end'.
// The human is home[1] (NOVA #7). Teammates and opponents are simple AI:
// chase the ball when nearest, hold formation spots otherwise; keepers
// track the ball along their goal line and dive at shots.
import {
  PITCH, GOAL_H, BALL_R, PLAYER_R, MATCH_SECONDS, PLAYER_SPEED,
  BALL_FRICTION, BALL_MAX_SPEED, SHOOT_SPEED, PASS_SPEED, KICK_RANGE,
  TEAMS,
} from './config.js';
import { mulberry32, range } from './random.js';
import { GOAL_Y0, GOAL_Y1, kickoffPositions, homeSpot, awaySpot, dist } from './world.js';

export function createMatch(seed = 1) {
  const rng = mulberry32(seed);
  const spots = kickoffPositions();
  const state = {
    seed,
    rng,
    phase: 'title', // title | play | goal | end
    clock: MATCH_SECONDS,
    scoreHome: 0,
    scoreAway: 0,
    phaseT: 0, // time inside 'goal' banner
    banner: '',
    log: [`${TEAMS.home.name} vs ${TEAMS.away.name} — kickoff under the neon.`],
    charge: 0, // power-shot charge 0..1
    frame: 0,
    diveY: null, // keeper dive target for the current shot, if any
    diveUntil: 0,
    lastTouch: 'home',
    scorer: '',
    saveCooldown: 0,
    ball: { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0 },
    home: spots.home.map((s, i) => ({ ...s, vx: 0, vy: 0, num: [1, 7, 9][i], cool: 0 })),
    away: spots.away.map((s, i) => ({ ...s, vx: 0, vy: 0, num: [1, 8, 4][i], cool: 0 })),
    stats: { shotsHome: 0, shotsAway: 0, saves: 0 },
  };
  return state;
}

export function startMatch(state) {
  state.phase = 'play';
  state.clock = MATCH_SECONDS;
  state.scoreHome = 0;
  state.scoreAway = 0;
  state.log = [`Kickoff! ${TEAMS.home.name} vs ${TEAMS.away.name}.`];
}

function resetKickoff(state, conceding) {
  const spots = kickoffPositions();
  state.home = spots.home.map((s, i) => ({ ...s, vx: 0, vy: 0, num: [1, 7, 9][i], cool: 0 }));
  state.away = spots.away.map((s, i) => ({ ...s, vx: 0, vy: 0, num: [1, 8, 4][i], cool: 0 }));
  state.ball = { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2, vx: 0, vy: 0 };
  state.charge = 0;
  // The team that conceded kicks off.
  if (conceding === 'away') state.ball.vx = -40;
  else state.ball.vx = 40;
}

function pushLog(state, msg) {
  state.log.push(msg);
  if (state.log.length > 6) state.log.shift();
}

function nearestToBall(players, ball) {
  let best = 0;
  let bd = Infinity;
  players.forEach((p, i) => {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bd) { bd = d; best = i; }
  });
  return { idx: best, d: bd };
}

function moveToward(p, tx, ty, speed, dt) {
  const d = dist(p.x, p.y, tx, ty);
  if (d < 2) { p.vx = 0; p.vy = 0; return; }
  const s = Math.min(speed, (d / dt) * 0.9);
  p.vx = ((tx - p.x) / d) * s;
  p.vy = ((ty - p.y) / d) * s;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

function clampPitch(p) {
  p.x = Math.max(PITCH.x + PLAYER_R, Math.min(PITCH.x + PITCH.w - PLAYER_R, p.x));
  p.y = Math.max(PITCH.y + PLAYER_R, Math.min(PITCH.y + PITCH.h - PLAYER_R, p.y));
}

function kickBall(state, from, tx, ty, speed) {
  const dx = tx - from.x;
  const dy = ty - from.y;
  const d = Math.hypot(dx, dy) || 1;
  state.ball.vx = (dx / d) * speed;
  state.ball.vy = (dy / d) * speed;
  state.ball.x = from.x + (dx / d) * (PLAYER_R + BALL_R + 2);
  state.ball.y = from.y + (dy / d) * (PLAYER_R + BALL_R + 2);
}

function shootAtGoal(state, shooter, isHome) {
  // Aim at the corner further from the opposing keeper — a shot straight
  // at the keeper is a save, a corner is a goal.
  const keeperY = isHome ? state.away[0].y : state.home[0].y;
  const cy = PITCH.y + PITCH.h / 2;
  const gy = keeperY > cy ? GOAL_Y0 + GOAL_H * 0.15 : GOAL_Y0 + GOAL_H * 0.85;
  // The opposing keeper dives once per shot: ~30% of the time they guess
  // the wrong corner and the shot is in no matter how fast they are.
  const wrong = gy > cy ? GOAL_Y0 + GOAL_H * 0.15 : GOAL_Y0 + GOAL_H * 0.85;
  state.diveY = state.rng() < 0.2 ? wrong : gy;
  state.diveUntil = state.frame + 45; // 0.75 s of committed dive
  const gx = isHome ? PITCH.x + PITCH.w + 30 : PITCH.x - 30;
  const power = SHOOT_SPEED * (0.75 + state.charge * 0.45);
  kickBall(state, shooter, gx, gy, power);
  if (isHome) state.stats.shotsHome++;
  else state.stats.shotsAway++;
  state.charge = 0;
  shooter.cool = 1.4; // one shot, then the shooter must recover
}

function passToMate(state, passer, mates) {
  let best = null;
  let bd = Infinity;
  mates.forEach((m) => {
    if (m === passer) return;
    const d = dist(passer.x, passer.y, m.x, m.y);
    if (d < bd) { bd = d; best = m; }
  });
  if (best) {
    kickBall(state, passer, best.x, best.y, PASS_SPEED);
    passer.cool = 0.5;
  }
}

function goalScored(state, isHome) {
  if (isHome) {
    state.scoreHome++;
    state.scorer = 'NOVA #7';
    state.banner = `GOAL! ${TEAMS.home.name} ${state.scoreHome}–${state.scoreAway}`;
    pushLog(state, `GOAL — NOVA #7 scores! ${state.scoreHome}–${state.scoreAway}`);
  } else {
    state.scoreAway++;
    state.scorer = 'COMET #8';
    state.banner = `GOAL! ${TEAMS.away.name} ${state.scoreHome}–${state.scoreAway}`;
    pushLog(state, `GOAL — COMET #8 scores for the Rovers. ${state.scoreHome}–${state.scoreAway}`);
  }
  state.phase = 'goal';
  state.phaseT = 0;
  resetKickoff(state, isHome ? 'away' : 'home');
}

function stepAI(state, dt) {
  const { ball, home, away, rng } = state;
  const hNear = nearestToBall(home, ball);
  const aNear = nearestToBall(away, ball);
  // --- Home AI (teammates of the human; home[1] is human-controlled) ---
  home.forEach((p, i) => {
    if (i === 1) return; // human
    if (i === 0) {
      // Keeper: track the ball along the line — but once a shot is struck
      // they commit to one dive and cannot change their mind mid-flight.
      const diving = state.diveUntil > state.frame;
      const ty = diving
        ? state.diveY
        : Math.max(GOAL_Y0 + 20, Math.min(GOAL_Y1 - 20, ball.y));
      moveToward(p, PITCH.x + 56, ty, PLAYER_SPEED * (diving ? 1.35 : 0.8), dt);
    } else if (hNear.idx === i && hNear.d < KICK_RANGE) {
      // Ball carrier: drive at the Rovers' goal; shooting is decided below.
      const dGoal = dist(p.x, p.y, PITCH.x + PITCH.w, PITCH.y + PITCH.h / 2);
      if (dGoal >= 380) moveToward(p, PITCH.x + PITCH.w - 60, PITCH.y + PITCH.h / 2, PLAYER_SPEED, dt);
    } else if (hNear.idx === i && hNear.d < 260) {
      moveToward(p, ball.x, ball.y, PLAYER_SPEED * 0.92, dt);
    } else {
      const s = homeSpot(i, ball);
      moveToward(p, s.x, s.y, PLAYER_SPEED * 0.8, dt);
    }
    clampPitch(p);
  });
  // --- Away AI ---
  away.forEach((p, i) => {
    if (i === 0) {
      const diving = state.diveUntil > state.frame;
      const ty = diving
        ? state.diveY
        : Math.max(GOAL_Y0 + 20, Math.min(GOAL_Y1 - 20, ball.y));
      moveToward(p, PITCH.x + PITCH.w - 56, ty, PLAYER_SPEED * (diving ? 1.35 : 0.8), dt);
    } else if (aNear.idx === i && aNear.d < KICK_RANGE) {
      // Ball carrier: drive at the Strikers' goal; shooting is decided below.
      const dGoal = dist(p.x, p.y, PITCH.x, PITCH.y + PITCH.h / 2);
      if (dGoal >= 420) moveToward(p, PITCH.x + 60, PITCH.y + PITCH.h / 2, PLAYER_SPEED, dt);
    } else if (aNear.idx === i && aNear.d < 320) {
      moveToward(p, ball.x, ball.y, PLAYER_SPEED * 0.95, dt);
    } else {
      const s = awaySpot(i, ball);
      moveToward(p, s.x, s.y, PLAYER_SPEED * 0.8, dt);
    }
    clampPitch(p);
  });
  // --- Away shooting / passing when they have the ball ---
  if (aNear.d < KICK_RANGE && aNear.idx !== 0) {
    const shooter = away[aNear.idx];
    const dGoal = dist(shooter.x, shooter.y, PITCH.x, PITCH.y + PITCH.h / 2);
    if (dGoal < 420 && shooter.cool <= 0 && rng() < 0.5) shootAtGoal(state, shooter, false);
    else if (dGoal < 420 && shooter.cool <= 0 && rng() < 0.25) passToMate(state, shooter, away);
  }
  // --- Home teammate shooting / passing when they have the ball ---
  if (hNear.d < KICK_RANGE && hNear.idx !== 1) {
    const kicker = home[hNear.idx];
    const dGoal = dist(kicker.x, kicker.y, PITCH.x + PITCH.w, PITCH.y + PITCH.h / 2);
    if (dGoal < 380 && kicker.cool <= 0 && rng() < 0.4) shootAtGoal(state, kicker, true);
    else if (dGoal < 380 && kicker.cool <= 0 && rng() < 0.3) passToMate(state, kicker, home);
  }
}

function stepBall(state, dt) {
  const b = state.ball;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.vx *= Math.pow(BALL_FRICTION, dt * 60);
  b.vy *= Math.pow(BALL_FRICTION, dt * 60);
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > BALL_MAX_SPEED) {
    b.vx = (b.vx / sp) * BALL_MAX_SPEED;
    b.vy = (b.vy / sp) * BALL_MAX_SPEED;
  }
  // Goals: ball crosses an end line inside the mouth.
  if (b.x - BALL_R <= PITCH.x && b.y > GOAL_Y0 && b.y < GOAL_Y1 && b.vx < 0) {
    goalScored(state, false);
    return;
  }
  if (b.x + BALL_R >= PITCH.x + PITCH.w && b.y > GOAL_Y0 && b.y < GOAL_Y1 && b.vx > 0) {
    goalScored(state, true);
    return;
  }
  // Walls rebound (rooftop court — no throw-ins).
  if (b.x - BALL_R < PITCH.x) { b.x = PITCH.x + BALL_R; b.vx = Math.abs(b.vx) * 0.72; }
  if (b.x + BALL_R > PITCH.x + PITCH.w) { b.x = PITCH.x + PITCH.w - BALL_R; b.vx = -Math.abs(b.vx) * 0.72; }
  if (b.y - BALL_R < PITCH.y) { b.y = PITCH.y + BALL_R; b.vy = Math.abs(b.vy) * 0.72; }
  if (b.y + BALL_R > PITCH.y + PITCH.h) { b.y = PITCH.y + PITCH.h - BALL_R; b.vy = -Math.abs(b.vy) * 0.72; }
  if (Math.hypot(b.vx, b.vy) < 4) { b.vx = 0; b.vy = 0; }
}

function stepHuman(state, input, dt) {
  const p = state.home[1];
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  mx /= len;
  my /= len;
  const moving = mx !== 0 || my !== 0;
  p.x += mx * PLAYER_SPEED * dt * (moving ? 1 : 0);
  p.y += my * PLAYER_SPEED * dt * (moving ? 1 : 0);
  clampPitch(p);
  const dBall = dist(p.x, p.y, state.ball.x, state.ball.y);
  if (dBall < KICK_RANGE) {
    state.lastTouch = 'home';
    if (input.shoot) {
      // Hold Space to charge the power shot (0..1 over ~0.9 s).
      state.charge = Math.min(1, state.charge + dt / 0.9);
    }
    if (input.passPressed) passToMate(state, p, state.home);
    // Releasing Space fires the charged shot.
    if (input.shootReleased && state.charge > 0.05) {
      shootAtGoal(state, p, true);
    }
  } else {
    state.charge = 0;
  }
}

// One fixed step. dt in seconds. Input edges (shootPressed etc.) are
// consumed here; the caller clears them after each step.
export function step(state, input, dt) {
  if (state.phase === 'title') {
    if (input.anyPressed) startMatch(state);
    return;
  }
  if (state.phase === 'end') {
    if (input.restartPressed) {
      const fresh = createMatch(state.seed);
      Object.assign(state, fresh);
      startMatch(state);
    }
    return;
  }
  if (state.phase === 'goal') {
    state.phaseT += dt;
    if (state.phaseT > 1.6) state.phase = 'play';
    return;
  }
  // phase === 'play'
  state.frame++;
  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = 'end';
    const h = state.scoreHome;
    const a = state.scoreAway;
    const winner = h > a ? TEAMS.home.name : a > h ? TEAMS.away.name : 'Nobody — a draw under the neon';
    state.banner = h === a ? 'FULL TIME — DRAW' : `FULL TIME — ${winner} WIN`;
    pushLog(state, `Full time: ${TEAMS.home.name} ${h}–${a} ${TEAMS.away.name}.`);
    return;
  }
  stepHuman(state, input, dt);
  stepAI(state, dt);
  [...state.home, ...state.away].forEach((p) => { if (p.cool > 0) p.cool -= dt; });
  dribble(state);
  stepBall(state, dt);
  // Keeper smother: a keeper standing in the ball's path stops it and
  // clears it upfield. A slow ball at the keeper's feet is caught at once
  // (no cooldown — after the clear the ball is gone); a fast shot is
  // smothered with a short cooldown so one save cannot log twice.
  if (state.saveCooldown > 0) state.saveCooldown -= dt;
  [state.home[0], state.away[0]].forEach((k, ki) => {
    const d = dist(k.x, k.y, state.ball.x, state.ball.y);
    const towardGoal = ki === 0 ? state.ball.vx < -100 : state.ball.vx > 100;
    if (d >= PLAYER_R + BALL_R + 8 || !towardGoal) return;
    const speed = Math.hypot(state.ball.vx, state.ball.vy);
    if (speed > 420 && state.saveCooldown > 0) return; // fast ball, still cooling down
    if (speed > 250) {
      state.stats.saves++;
      if (speed > 420) state.saveCooldown = 0.8;
      pushLog(state, `SAVE! ${ki === 0 ? 'VEX' : 'ORBIT'} smothers the shot.`);
    }
    const dir = ki === 0 ? 1 : -1; // clear upfield, away from own goal
    state.ball.vx = dir * (300 + state.rng() * 120);
    state.ball.vy = (state.rng() - 0.5) * 360;
    state.ball.x = k.x + dir * (PLAYER_R + BALL_R + 4);
  });
}

// Dribbling: an outfield player running into the ball carries it along at
// most of their own speed, so attacks build instead of the ball sitting
// still until someone shoots.
function dribble(state) {
  const all = [...state.home, ...state.away];
  all.forEach((p, idx) => {
    const isKeeper = idx === 0 || idx === 3;
    if (isKeeper) return;
    if (dist(p.x, p.y, state.ball.x, state.ball.y) < KICK_RANGE) {
      const sp = Math.hypot(p.vx, p.vy);
      if (sp > 60) {
        state.ball.vx = p.vx * 0.85;
        state.ball.vy = p.vy * 0.85;
      }
    }
  });
}

export function clockText(clock) {
  const m = Math.floor(clock / 60);
  const s = Math.floor(clock % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function scoreText(state) {
  return `${state.scoreHome} – ${state.scoreAway}`;
}
