// NEON FUTSAL — rooftop 3v3. Shared constants: pitch, teams, rules.
export const W = 1280;
export const H = 800;

// Play area (the court) inside the canvas; HUD sits above it.
export const PITCH = { x: 40, y: 150, w: 1200, h: 560 };
export const GOAL_W = 26; // goal mouth depth drawn outside the court ends
export const GOAL_H = 190; // goal mouth height
export const BALL_R = 11;
export const PLAYER_R = 17;

// A 2:00 match, counted in real seconds while playing.
export const MATCH_SECONDS = 120;

// Player speed (px/s) and ball physics.
export const PLAYER_SPEED = 300;
export const BALL_FRICTION = 0.985; // per physics step at 60 Hz
export const BALL_MAX_SPEED = 900;
export const SHOOT_SPEED = 780;
export const PASS_SPEED = 520;
export const KICK_RANGE = 34;

export const TEAMS = {
  home: {
    name: 'NEON STRIKERS',
    short: 'NEO',
    color: '#ff2e88', // hot pink
    dark: '#a3124f',
    kit: '#ffd319', // yellow numbers
  },
  away: {
    name: 'ROOFTOP ROVERS',
    short: 'ROV',
    color: '#22d3ee', // cyan
    dark: '#0e7490',
    kit: '#0f172a',
  },
};

// Crowd / city flavour for the log and the title screen.
export const COURT_NAME = 'ROOFTOP 7 — NEON FUTSAL';
export const CITY_LINE = 'Night league · District 7 · 3v3 street futsal';
