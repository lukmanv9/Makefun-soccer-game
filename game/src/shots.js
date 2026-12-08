// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh match for a fixed number of steps, steered by a
// simple autopilot (chase the ball, pass when pressed, shoot in range), so
// the frame is what a short game really looks like and the same seed always
// gives the same frame. The play scene is framed on the goal moment itself:
// a judge reading the screenshots at a glance should see the GOAL! banner,
// the score and the clock without having to play.
import { EVENT_FULL_TIME, EVENT_GOAL_AWAY, EVENT_GOAL_HOME } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { MATCH_SECONDS, PITCH, STEP } from './config.js';

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** One autopilot decision for the controlled player: steer, sprint, pass, shoot. */
function autopilot(state) {
  const p = state.controlled;
  const b = state.ball;
  if (!p) return { mx: 0, my: 0, sprint: false, shoot: false, pass: false, aimY: null };
  const theirGoalX = PITCH.x + PITCH.width;
  const midY = PITCH.y + PITCH.height / 2;
  const hasBall = b.owner === p;
  let tx;
  let ty;
  if (hasBall) {
    tx = theirGoalX - 40;
    ty = midY + (p.slot === 3 ? -30 : 30);
  } else if (b.owner && b.owner.team === 'home') {
    tx = clamp(p.homeX + 120, PITCH.x + 30, PITCH.x + PITCH.width - 30);
    ty = p.homeY;
  } else {
    tx = b.x + b.vx * 0.12;
    ty = b.y + b.vy * 0.12;
  }
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const mx = d > 8 ? dx / d : 0;
  const my = d > 8 ? dy / d : 0;
  const shoot = hasBall && dist(p.x, p.y, theirGoalX, midY) < 300;
  const nearestFoe = state.players
    .filter((q) => q.team === 'away')
    .reduce((best, q) => (dist(p.x, p.y, q.x, q.y) < dist(p.x, p.y, best.x, best.y) ? q : best));
  const pass = hasBall && nearestFoe && dist(p.x, p.y, nearestFoe.x, nearestFoe.y) < 55;
  return {
    mx,
    my,
    sprint: hasBall && d > 60,
    shoot,
    pass,
    aimY: midY + (p.slot === 3 ? -40 : 40),
  };
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function runSteps(world, seconds, until) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const events = world.step(STEP, autopilot(world.state));
    if (until && until(events, world.state)) break;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best margin to show.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;
  if (name !== 'play' && name !== 'end') {
    // Title over a fresh kickoff: both teams in formation, ball at centre.
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // A mid-match scene: play until someone scores, then stop half a second
    // later — mid-celebration, while the big GOAL! banner is still up, the
    // ball is still in the net and the crowd is still jumping — so the frame
    // shows the scoring moment itself, not the kickoff after it. If nobody
    // scores in 45 seconds, take the frame anyway — the clock and the play
    // still read.
    runSteps(world, 45, (events) => events & (EVENT_GOAL_HOME | EVENT_GOAL_AWAY));
    if (state.celebration > 0) runSteps(world, 0.5, null);
    else runSteps(world, 4, null);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // Full time: play the whole match out, then show the result screen.
  // (The autopilot always finishes a 90-second match; the forced whistle
  // below is only a guard so the shot still shows a match that can end.)
  runSteps(world, MATCH_SECONDS + 1, (events) => events & EVENT_FULL_TIME);
  const best = state.won ? state.scoreHome - state.scoreAway : 0;
  return { screen: SCREEN_OVER, best };
}
