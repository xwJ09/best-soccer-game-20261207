// Canvas rendering for NEON FUTSAL. Everything is drawn flat with the
// canvas 2D API: neon rooftop court, players as numbered discs, the ball,
// a big scoreboard + clock, and the match log. Legible at thumbnail size:
// the score is the biggest thing on screen after the title.
import { W, H, PITCH, GOAL_W, GOAL_H, BALL_R, PLAYER_R, TEAMS, COURT_NAME, CITY_LINE } from './config.js';
import { GOAL_Y0, GOAL_Y1, HOME_ROSTER, AWAY_ROSTER } from './world.js';
import { clockText, scoreText } from './game.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCourt(ctx, state) {
  // Night sky + city glow behind the court.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(0.55, '#141b3d');
  sky.addColorStop(1, '#0a0e22');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // City windows (deterministic pseudo-random from the seed).
  let s = state.seed * 2654435761;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  for (let i = 0; i < 90; i++) {
    const x = rnd() * W;
    const y = rnd() * 96 + 8;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,211,25,0.5)' : 'rgba(34,211,238,0.4)';
    ctx.fillRect(x, y, 3, 4);
  }
  // Court surface.
  ctx.fillStyle = '#0f5132';
  roundRect(ctx, PITCH.x - 14, PITCH.y - 14, PITCH.w + 28, PITCH.h + 28, 18);
  ctx.fill();
  ctx.fillStyle = '#15803d';
  ctx.fillRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Mowing stripes.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 6; i += 2) {
    ctx.fillRect(PITCH.x + (i * PITCH.w) / 6, PITCH.y, PITCH.w / 6, PITCH.h);
  }
  // Lines.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.w / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h / 2, 70, 0, Math.PI * 2);
  ctx.stroke();
  // Boxes.
  ctx.strokeRect(PITCH.x, PITCH.y + PITCH.h / 2 - 130, 130, 260);
  ctx.strokeRect(PITCH.x + PITCH.w - 130, PITCH.y + PITCH.h / 2 - 130, 130, 260);
  // Goals (mouths on the two ends, drawn as neon frames).
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(PITCH.x - GOAL_W, GOAL_Y0, GOAL_W, GOAL_H);
  ctx.fillRect(PITCH.x + PITCH.w, GOAL_Y0, GOAL_W, GOAL_H);
  ctx.strokeStyle = '#ff2e88';
  ctx.lineWidth = 4;
  ctx.strokeRect(PITCH.x - GOAL_W, GOAL_Y0, GOAL_W, GOAL_H);
  ctx.strokeStyle = '#22d3ee';
  ctx.strokeRect(PITCH.x + PITCH.w, GOAL_Y0, GOAL_W, GOAL_H);
  // Net hint.
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  for (let y = GOAL_Y0 + 12; y < GOAL_Y1; y += 16) {
    ctx.beginPath(); ctx.moveTo(PITCH.x - GOAL_W, y); ctx.lineTo(PITCH.x, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(PITCH.x + PITCH.w, y); ctx.lineTo(PITCH.x + PITCH.w + GOAL_W, y); ctx.stroke();
  }
  // Court name painted on the turf.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROOFTOP 7', PITCH.x + PITCH.w / 2, PITCH.y + PITCH.h - 26);
}

function drawPlayer(ctx, p, team, isHuman, rosterEntry) {
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(p.x + 3, p.y + PLAYER_R - 2, PLAYER_R * 0.95, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Disc.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = isHuman ? '#ffd319' : team.dark;
  ctx.stroke();
  // Number.
  ctx.fillStyle = team.kit;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 1);
  // Name tag for the human.
  if (isHuman) {
    ctx.fillStyle = '#ffd319';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('YOU · NOVA', p.x, p.y - PLAYER_R - 12);
  }
  void rosterEntry;
}

function drawBall(ctx, ball) {
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 4, ball.y + BALL_R - 1, BALL_R, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(ball.x - 3, ball.y - 3, 3, 0, Math.PI * 2);
  ctx.arc(ball.x + 4, ball.y + 3, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, state) {
  const bx = 240;
  const bw = W - 480;
  const by = 18;
  const bh = 108;
  ctx.fillStyle = 'rgba(2,6,23,0.88)';
  roundRect(ctx, bx, by, bw, bh, 14);
  ctx.fill();
  ctx.strokeStyle = '#ffd319';
  ctx.lineWidth = 2;
  roundRect(ctx, bx, by, bw, bh, 14);
  ctx.stroke();
  // Team names.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = TEAMS.home.color;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(TEAMS.home.name, bx + 170, by + 28);
  ctx.fillStyle = TEAMS.away.color;
  ctx.fillText(TEAMS.away.name, bx + bw - 170, by + 28);
  // Big score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(scoreText(state), bx + bw / 2, by + 52);
  // Clock + phase.
  ctx.fillStyle = '#ffd319';
  ctx.font = 'bold 24px system-ui, sans-serif';
  const phaseLabel = state.phase === 'play' ? 'LIVE' : state.phase === 'goal' ? 'GOAL!' : state.phase === 'end' ? 'FULL TIME' : 'KICKOFF';
  ctx.fillText(`${clockText(state.clock)}  ·  ${phaseLabel}`, bx + bw / 2, by + 92);
  // Shots stat line, in the gap between the board and the pitch.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText(`Shots ${state.stats.shotsHome}–${state.stats.shotsAway}   ·   Saves ${state.stats.saves}   ·   ${COURT_NAME}`, bx + bw / 2, by + bh + 16);
}

function drawLog(ctx, state) {
  const x = 48;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const lines = state.log.slice(-4);
  lines.forEach((line, i) => {
    const ly = H - 18 - (lines.length - 1 - i) * 20;
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(2,6,23,0.72)';
    const w = ctx.measureText(line).width + 16;
    roundRect(ctx, x - 8, ly - 15, Math.max(w, 60), 19, 6);
    ctx.fill();
    ctx.fillStyle = i === lines.length - 1 ? '#ffffff' : 'rgba(255,255,255,0.75)';
    ctx.fillText(line, x, ly);
  });
}

function drawCharge(ctx, state) {
  if (state.charge <= 0 || state.phase !== 'play') return;
  const p = state.home[1];
  const w = 90;
  const h = 10;
  const x = p.x - w / 2;
  const y = p.y - PLAYER_R - 30;
  ctx.fillStyle = 'rgba(2,6,23,0.8)';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = state.charge > 0.66 ? '#ff2e88' : '#ffd319';
  ctx.fillRect(x, y, w * state.charge, h);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('POWER SHOT', p.x, y - 8);
}

function drawBanner(ctx, state) {
  if (state.phase !== 'goal' && state.phase !== 'end') return;
  const text = state.banner;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 58px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 80;
  ctx.fillStyle = 'rgba(2,6,23,0.9)';
  roundRect(ctx, W / 2 - w / 2, H / 2 - 130, w, 96, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd319';
  ctx.lineWidth = 3;
  roundRect(ctx, W / 2 - w / 2, H / 2 - 130, w, 96, 16);
  ctx.stroke();
  ctx.fillStyle = state.phase === 'goal' ? '#ffd319' : '#ffffff';
  ctx.fillText(text, W / 2, H / 2 - 80);
  if (state.phase === 'end') {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`Final score  ${TEAMS.home.name} ${state.scoreHome} – ${state.scoreAway} ${TEAMS.away.name}   ·   Press R to play again`, W / 2, H / 2 + 96);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(2,6,23,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd319';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(CITY_LINE, W / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('NEON FUTSAL', W / 2, 300);
  ctx.fillStyle = TEAMS.home.color;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText('ROOFTOP 3v3', W / 2, 366);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`${TEAMS.home.name}  vs  ${TEAMS.away.name}   ·   2:00 match   ·   Walls keep the ball in play`, W / 2, 424);
  ctx.fillStyle = '#ffd319';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to move  ·  SPACE hold = power shot  ·  X / click = pass', W / 2, 480);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.fillText('Press any key to kick off', W / 2, 548);
}

export function render(ctx, state) {
  drawCourt(ctx, state);
  // Players: away first so the human draws on top.
  state.away.forEach((p, i) => drawPlayer(ctx, p, TEAMS.away, false, AWAY_ROSTER[i]));
  state.home.forEach((p, i) => drawPlayer(ctx, p, TEAMS.home, i === 1, HOME_ROSTER[i]));
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
  drawCharge(ctx, state);
  drawLog(ctx, state);
  drawBanner(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
}
