// Pitch geometry and starting formations for NEON FUTSAL.
// The court is a walled rooftop pitch: the ball rebounds off the walls,
// so there are no throw-ins — play never stops except for goals.
import { PITCH, PLAYER_R } from './config.js';

export const GOAL_Y0 = PITCH.y + (PITCH.h - 190) / 2;
export const GOAL_Y1 = GOAL_Y0 + 190;

// Player numbers and roles, 3 per side: 1 keeper, 2 outfield.
export const HOME_ROSTER = [
  { num: 1, role: 'GK', name: 'VEX' },
  { num: 7, role: 'ST', name: 'NOVA' }, // the human-controlled striker
  { num: 9, role: 'MF', name: 'JINX' },
];
export const AWAY_ROSTER = [
  { num: 1, role: 'GK', name: 'ORBIT' },
  { num: 8, role: 'ST', name: 'COMET' },
  { num: 4, role: 'MF', name: 'PULSE' },
];

// Kickoff spots: home attacks right, away attacks left.
export function kickoffPositions() {
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  return {
    home: [
      { x: PITCH.x + 70, y: cy, role: 'GK' },
      { x: cx - 30, y: cy, role: 'ST' },
      { x: PITCH.x + 300, y: PITCH.y + PITCH.h * 0.72, role: 'MF' },
    ],
    away: [
      { x: PITCH.x + PITCH.w - 70, y: cy, role: 'GK' },
      { x: cx + 30, y: cy - 26, role: 'ST' },
      { x: PITCH.x + PITCH.w - 300, y: PITCH.y + PITCH.h * 0.28, role: 'MF' },
    ],
  };
}

// Where a player should stand when their team does not have the ball.
export function homeSpot(i, ball) {
  const cy = PITCH.y + PITCH.h / 2;
  if (i === 0) return { x: PITCH.x + 64, y: clampGoalY(ball.y) };
  if (i === 1) return { x: PITCH.x + PITCH.w * 0.42, y: cy - 90 };
  return { x: PITCH.x + PITCH.w * 0.55, y: PITCH.y + PITCH.h * 0.7 };
}

export function awaySpot(i, ball) {
  const cy = PITCH.y + PITCH.h / 2;
  if (i === 0) return { x: PITCH.x + PITCH.w - 64, y: clampGoalY(ball.y) };
  if (i === 1) return { x: PITCH.x + PITCH.w * 0.58, y: cy + 90 };
  return { x: PITCH.x + PITCH.w * 0.45, y: PITCH.y + PITCH.h * 0.3 };
}

function clampGoalY(y) {
  const lo = GOAL_Y0 + PLAYER_R;
  const hi = GOAL_Y1 - PLAYER_R;
  return Math.max(lo, Math.min(hi, y));
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
