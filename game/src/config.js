// Every tuning number, colour and place in one place. The whole pitch fits
// one 1280 by 720 window, so no rule below depends on the screen size: the
// renderer draws the pitch, the crowd and the HUD in fixed places.
export const VIEW = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A match lasts 90 real seconds, shown as 90 match minutes (1 second = 1 minute). */
export const MATCH_SECONDS = 90;

export const PITCH = {
  x: 70,
  y: 88,
  width: 1140,
  height: 544,
  goalWidth: 150,
  goalDepth: 34,
};

export const BALL = {
  radius: 8,
  friction: 0.985,
  wallBounce: 0.55,
  maxSpeed: 980,
  trapRadius: 20,
};

export const PLAYER = {
  radius: 13,
  walkSpeed: 235,
  sprintSpeed: 330,
  accel: 2100,
  friction: 0.86,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 13,
  tackleCooldown: 0.9,
  kickCooldown: 0.45,
};

export const PASS = {
  speed: 620,
  lead: 0.35,
};

export const SHOOT = {
  speed: 860,
  rise: 130, // Peak lift stays under the goal-line height check, so a rising shot can still score.
};

export const AI = {
  thinkEvery: 0.12,
  shootRange: 320,
  shootChance: 0.35,
  passChance: 0.6,
  pressRadius: 420,
  supportDistance: 150,
};

/** The two teams. Original names, kits and colours, invented for this game. */
export const TEAMS = {
  home: {
    name: 'Sunset Strikers',
    short: 'SUN',
    kit: '#ff8c1a',
    kitDark: '#c25e00',
    trim: '#fff3e0',
    gkKit: '#ffd23f',
    attacksRight: true,
  },
  away: {
    name: 'Harbor Gulls',
    short: 'HAR',
    kit: '#14b8a6',
    kitDark: '#0b6e63',
    trim: '#e0fffa',
    gkKit: '#a78bfa',
    attacksRight: false,
  },
};

/** Kickoff spots, in pitch coordinates, for a 5-a-side side (GK, 2 DF, 2 FW). */
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.5 },
  { role: 'DF', x: 0.22, y: 0.26 },
  { role: 'DF', x: 0.22, y: 0.74 },
  { role: 'FW', x: 0.42, y: 0.34 },
  { role: 'FW', x: 0.42, y: 0.66 },
];

export const PALETTE = {
  grassA: '#3f9e4d',
  grassB: '#379144',
  line: 'rgba(255, 255, 255, 0.85)',
  lineSoft: 'rgba(255, 255, 255, 0.35)',
  stand: '#1d2b4a',
  crowdA: '#f2c94c',
  crowdB: '#e0655a',
  crowdC: '#6ab0f2',
  crowdD: '#f5f0e6',
  ball: '#f8f8f2',
  ballPatch: '#20242e',
  hudPanel: 'rgba(8, 16, 32, 0.78)',
  hudBorder: 'rgba(255, 255, 255, 0.28)',
  text: '#f4f7ff',
  muted: '#aeb9d4',
  gold: '#f2c94c',
  danger: '#f87171',
  good: '#4ade80',
  shadow: 'rgba(0, 0, 0, 0.30)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result (biggest winning margin) is kept between visits (this browser only). */
export const BEST_KEY = 'sunset-strikers.best';
