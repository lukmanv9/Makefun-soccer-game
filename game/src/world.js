// The rules: five-a-side soccer on one fixed pitch. The home team (Sunset
// Strikers) attacks right, the away team (Harbor Gulls) attacks left. One
// player on each side is the goalkeeper. The ball can be carried, passed,
// shot (it rises), tackled away, or left loose; goals, kickoffs and the
// full-time whistle are all events the loop turns into screens and sounds.
//
// The player controls the home outfield player nearest the ball; control
// switches automatically when the ball changes hands. Teammates hold a
// formation and support the carrier, opponents press, pass and shoot, and
// goalkeepers dive across their mouth when a shot comes in.
import {
  AI,
  BALL,
  FORMATION,
  MATCH_SECONDS,
  PASS,
  PITCH,
  PLAYER,
  SHOOT,
  STEP,
  TEAMS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_GOAL_HOME = 1;
export const EVENT_GOAL_AWAY = 2;
export const EVENT_FULL_TIME = 4;

const GOAL_TOP = PITCH.y + PITCH.height / 2 - PITCH.goalWidth / 2;
const GOAL_BOTTOM = PITCH.y + PITCH.height / 2 + PITCH.goalWidth / 2;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makePlayer(team, slot, home) {
  const f = FORMATION[slot];
  const px = home
    ? PITCH.x + f.x * PITCH.width
    : PITCH.x + (1 - f.x) * PITCH.width;
  return {
    team,
    slot,
    role: f.role,
    homeX: px,
    homeY: PITCH.y + f.y * PITCH.height,
    x: px,
    y: PITCH.y + f.y * PITCH.height,
    vx: 0,
    vy: 0,
    stamina: PLAYER.staminaMax,
    tackleTimer: 0,
    kickTimer: 0,
    // Brief shield after winning the ball: the new carrier cannot be
    // tackled for a moment, so a tackle cannot instantly undo a tackle
    // and the carrier gets a chance to shoot or pass.
    shieldTimer: 0,
    thinkTimer: Math.random() * AI.thinkEvery,
    targetX: px,
    targetY: PITCH.y + f.y * PITCH.height,
    facing: team === 'home' ? 0 : Math.PI,
  };
}

/** A fresh match state. `random` only jitters kickoff spots and the crowd. */
export function createWorld(random) {
  const state = {
    time: 0,
    scoreHome: 0,
    scoreAway: 0,
    over: false,
    won: false,
    drawn: false,
    goalFlash: 0,
    goalScorer: null,
    celebration: 0,
    kickoffTeam: 'home',
    controlled: null,
    ball: {
      x: PITCH.x + PITCH.width / 2,
      y: PITCH.y + PITCH.height / 2,
      vx: 0,
      vy: 0,
      z: 0,
      vz: 0,
      owner: null,
    },
    players: [],
    crowd: [],
    log: ['Kick off! Sunset Strikers vs Harbor Gulls.'],
    hint: 'Move with WASD or arrows. Space shoots, X passes, Shift sprints.',
  };

  for (let i = 0; i < 5; i += 1) state.players.push(makePlayer('home', i, true));
  for (let i = 0; i < 5; i += 1) state.players.push(makePlayer('away', i, false));

  // The crowd: dots in the stands around the pitch, each with its own colour
  // and a phase, so a goal makes the whole stand jump together.
  const crowdSpots = [];
  for (let x = PITCH.x - 46; x <= PITCH.x + PITCH.width + 46; x += 18) {
    crowdSpots.push({ x, y: PITCH.y - 34 });
    crowdSpots.push({ x, y: PITCH.y + PITCH.height + 30 });
  }
  for (let y = PITCH.y - 10; y <= PITCH.y + PITCH.height + 10; y += 18) {
    crowdSpots.push({ x: PITCH.x - 46, y });
    crowdSpots.push({ x: PITCH.x + PITCH.width + 46, y });
  }
  const colours = ['#f2c94c', '#e0655a', '#6ab0f2', '#f5f0e6', '#7ee081'];
  for (const spot of crowdSpots) {
    state.crowd.push({
      x: spot.x + (random() - 0.5) * 8,
      y: spot.y + (random() - 0.5) * 8,
      colour: colours[Math.floor(random() * colours.length)],
      phase: random() * Math.PI * 2,
      jump: 0,
    });
  }

  function resetPositions(kickoffTeam) {
    for (const p of state.players) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.stamina = PLAYER.staminaMax;
      p.tackleTimer = 0;
      p.kickTimer = 0;
    }
    const ball = state.ball;
    ball.x = PITCH.x + PITCH.width / 2;
    ball.y = PITCH.y + PITCH.height / 2;
    ball.vx = 0;
    ball.vy = 0;
    ball.z = 0;
    ball.vz = 0;
    ball.owner = null;
    state.kickoffTeam = kickoffTeam;
    // The kicking-off side starts with the ball at its centre forward's feet.
    const kicker = state.players.find(
      (p) => p.team === kickoffTeam && p.role === 'FW' && p.slot === 3,
    );
    if (kicker) {
      ball.owner = kicker;
      ball.x = kicker.x + (kickoffTeam === 'home' ? 16 : -16);
      ball.y = kicker.y;
    }
    state.controlled = state.players.find(
      (p) => p.team === 'home' && p.role === 'FW' && p.slot === 3,
    );
  }

  function goalLineX(team) {
    return team === 'home' ? PITCH.x + PITCH.width : PITCH.x;
  }

  function shootAt(player, tx, ty, power) {
    const dx = tx - player.x;
    const dy = ty - player.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = SHOOT.speed * power;
    state.ball.owner = null;
    state.ball.vx = (dx / d) * speed;
    state.ball.vy = (dy / d) * speed;
    state.ball.vz = SHOOT.rise * power;
    state.ball.z = 0.1;
    player.kickTimer = PLAYER.kickCooldown;
  }

  function passBall(player) {
    let best = null;
    let bestScore = -Infinity;
    const forward = player.team === 'home' ? 1 : -1;
    for (const mate of state.players) {
      if (mate.team !== player.team || mate === player) continue;
      const dx = mate.x - player.x;
      const dy = mate.y - player.y;
      const d = Math.hypot(dx, dy);
      if (d < 30) continue;
      // Prefer a teammate ahead of the carrier, near the ball's line.
      const score = (dx * forward) / (d + 1) * 2 - d / 500;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    if (!best) return;
    const leadX = best.x + best.vx * PASS.lead;
    const leadY = best.y + best.vy * PASS.lead;
    const dx = leadX - player.x;
    const dy = leadY - player.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.owner = null;
    state.ball.vx = (dx / d) * PASS.speed;
    state.ball.vy = (dy / d) * PASS.speed;
    state.ball.vz = 0;
    player.kickTimer = PLAYER.kickCooldown;
  }

  function celebrate(team, scorer) {
    state.goalFlash = 1;
    state.goalScorer = scorer;
    state.celebration = 2.2;
    for (const fan of state.crowd) fan.jump = 1;
    state.log.push(
      `GOAL! ${TEAMS[team].name} score — ${state.scoreHome} : ${state.scoreAway}`,
    );
  }

  function checkGoal() {
    const b = state.ball;
    if (b.z > 26) return EVENT_NONE;
    if (b.x < PITCH.x - 4 && b.y > GOAL_TOP && b.y < GOAL_BOTTOM) {
      state.scoreAway += 1;
      celebrate('away', 'Harbor Gulls');
      resetPositions('home');
      return EVENT_GOAL_AWAY;
    }
    if (b.x > PITCH.x + PITCH.width + 4 && b.y > GOAL_TOP && b.y < GOAL_BOTTOM) {
      state.scoreHome += 1;
      celebrate('home', 'Sunset Strikers');
      resetPositions('away');
      return EVENT_GOAL_HOME;
    }
    return EVENT_NONE;
  }

  function movePlayer(p, tx, ty, sprint, dt) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    const wantSprint = sprint && p.stamina > 8 && d > 6;
    const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
    if (wantSprint) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
    else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
    if (d > 6) {
      p.vx += (dx / d) * PLAYER.accel * dt;
      p.vy += (dy / d) * PLAYER.accel * dt;
      p.facing = Math.atan2(dy, dx);
    }
    p.vx *= Math.pow(PLAYER.friction, dt * 60);
    p.vy *= Math.pow(PLAYER.friction, dt * 60);
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > speed) {
      p.vx = (p.vx / sp) * speed;
      p.vy = (p.vy / sp) * speed;
    }
    p.x = clamp(p.x, PITCH.x + 8, PITCH.x + PITCH.width - 8);
    p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.height - 8);
  }

  function goalkeeperThink(gk) {
    const b = state.ball;
    const lineX = gk.team === 'home' ? PITCH.x + 26 : PITCH.x + PITCH.width - 26;
    const midY = PITCH.y + PITCH.height / 2;
    const ballComing = gk.team === 'home' ? b.vx < -120 : b.vx > 120;
    const nearGoal = gk.team === 'home'
      ? b.x < PITCH.x + PITCH.width * 0.35
      : b.x > PITCH.x + PITCH.width * 0.65;
    if (b.owner === gk) {
      gk.diving = false;
      passBall(gk);
      return;
    }
    // A shot is coming in: dive across the mouth to cut it off, at sprint pace.
    gk.diving = ballComing && nearGoal && b.z < 30 && !b.owner;
    if (gk.diving) {
      gk.targetX = lineX;
      gk.targetY = clamp(b.y + b.vy * 0.18, GOAL_TOP - 20, GOAL_BOTTOM + 20);
      return;
    }
    gk.targetX = lineX;
    gk.targetY = midY + (b.y - midY) * 0.32;
  }

  function outfieldThink(p) {
    const b = state.ball;
    // goalLineX(team) is the goal that team attacks: the one its carrier
    // must run at, and the one its goalkeeper defends is the other end.
    const theirGoalX = goalLineX(p.team);
    const midY = PITCH.y + PITCH.height / 2;
    if (b.owner === p) {
      // With the ball: drive at goal, shoot in range, pass when pressed.
      const dGoal = dist(p.x, p.y, theirGoalX, midY);
      const nearestFoe = nearestOpponent(p);
      const pressed = nearestFoe && dist(p.x, p.y, nearestFoe.x, nearestFoe.y) < 55;
      if (dGoal < AI.shootRange && Math.random() < AI.shootChance) {
        const aimY = midY + (Math.random() - 0.5) * (PITCH.goalWidth - 30);
        shootAt(p, theirGoalX, aimY, 0.85 + Math.random() * 0.15);
        return;
      }
      if (pressed && Math.random() < AI.passChance) {
        passBall(p);
        return;
      }
      p.targetX = theirGoalX + (p.team === 'home' ? -60 : 60);
      p.targetY = midY + (p.slot === 3 ? -40 : 40);
      return;
    }
    if (b.owner && b.owner.team === p.team) {
      // A teammate has it: spread out ahead of the carrier for the pass.
      const carrier = b.owner;
      const forward = p.team === 'home' ? 1 : -1;
      p.targetX = clamp(carrier.x + forward * (90 + p.slot * 40), PITCH.x + 30, PITCH.x + PITCH.width - 30);
      p.targetY = clamp(carrier.y + (p.slot % 2 === 0 ? -110 : 110), PITCH.y + 30, PITCH.y + PITCH.height - 30);
      return;
    }
    // Nobody has it, or a foe has it: the nearest one presses, the rest hold shape.
    const dBall = dist(p.x, p.y, b.x, b.y);
    const mates = state.players.filter((q) => q.team === p.team && q.role !== 'GK');
    const sorted = [...mates].sort((a, c) => dist(a.x, a.y, b.x, b.y) - dist(c.x, c.y, b.x, b.y));
    const pressing = sorted.indexOf(p) < 1;
    if (pressing && dBall < AI.pressRadius) {
      p.targetX = b.x + b.vx * 0.12;
      p.targetY = b.y + b.vy * 0.12;
    } else {
      const forward = p.team === 'home' ? 1 : -1;
      p.targetX = clamp(p.homeX + forward * (b.x - (PITCH.x + PITCH.width / 2)) * 0.18, PITCH.x + 30, PITCH.x + PITCH.width - 30);
      p.targetY = clamp(p.homeY + (b.y - (PITCH.y + PITCH.height / 2)) * 0.25, PITCH.y + 30, PITCH.y + PITCH.height - 30);
    }
    // A loose ball close by is there to be won: step onto it.
    if (!b.owner && dBall < 60) {
      p.targetX = b.x;
      p.targetY = b.y;
    }
    // Keep some shape: never drift past the halfway line when defending deep.
    if (b.owner && b.owner.team !== p.team && p.role === 'DF') {
      p.targetX = clamp(p.targetX, PITCH.x + 30, PITCH.x + PITCH.width - 30);
    }
  }

  function nearestOpponent(p) {
    let best = null;
    let bestD = Infinity;
    for (const q of state.players) {
      if (q.team === p.team) continue;
      const d = dist(p.x, p.y, q.x, q.y);
      if (d < bestD) {
        bestD = d;
        best = q;
      }
    }
    return best;
  }

  function aiStep(p, dt) {
    p.thinkTimer -= dt;
    if (p.thinkTimer > 0) return;
    p.thinkTimer = AI.thinkEvery;
    if (p.role === 'GK') goalkeeperThink(p);
    else outfieldThink(p);
  }

  function stepPlayer(p, dt, isControlled, input) {
    p.tackleTimer = Math.max(0, p.tackleTimer - dt);
    p.kickTimer = Math.max(0, p.kickTimer - dt);
    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    if (isControlled && input) {
      const tx = p.x + input.mx * 100;
      const ty = p.y + input.my * 100;
      movePlayer(p, tx, ty, input.sprint, dt);
      if (state.ball.owner === p) {
        if (input.shoot && p.kickTimer <= 0) {
          // Shoot at the goal this team attacks (goalLineX of its own side).
          const theirGoalX = goalLineX(p.team);
          const midY = PITCH.y + PITCH.height / 2;
          const aimY = input.aimY !== null && input.aimY !== undefined
            ? input.aimY
            : midY + (Math.random() - 0.5) * (PITCH.goalWidth - 40);
          shootAt(p, theirGoalX, aimY, 1);
        } else if (input.pass && p.kickTimer <= 0) {
          passBall(p);
        }
      }
    } else {
      aiStep(p, dt);
      // A diving goalkeeper sprints across the mouth; everyone else walks.
      movePlayer(p, p.targetX, p.targetY, p.role === 'GK' && p.diving, dt);
      if (state.ball.owner === p && p.role === 'GK' && p.kickTimer <= 0) {
        passBall(p);
      }
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = clamp(p.x, PITCH.x + 8, PITCH.x + PITCH.width - 8);
    p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.height - 8);
  }

  function stepBall(dt) {
    const b = state.ball;
    if (b.owner) {
      const o = b.owner;
      const ahead = 16;
      b.x = o.x + Math.cos(o.facing) * ahead;
      b.y = o.y + Math.sin(o.facing) * ahead;
      b.z = 0;
      b.vx = o.vx;
      b.vy = o.vy;
      return;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.vz -= 420 * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = 0;
    }
    const drag = Math.pow(BALL.friction, dt * 60);
    b.vx *= drag;
    b.vy *= drag;
    if (Math.hypot(b.vx, b.vy) > BALL.maxSpeed) {
      const s = BALL.maxSpeed / Math.hypot(b.vx, b.vy);
      b.vx *= s;
      b.vy *= s;
    }
    // Walls bounce, except inside the goal mouths where the ball may cross
    // the line and score: a bounce there would stop every goal.
    const inMouth = b.y > GOAL_TOP && b.y < GOAL_BOTTOM;
    if (b.x < PITCH.x + BALL.radius && !inMouth) {
      b.x = PITCH.x + BALL.radius;
      b.vx = Math.abs(b.vx) * BALL.wallBounce;
    }
    if (b.x > PITCH.x + PITCH.width - BALL.radius && !inMouth) {
      b.x = PITCH.x + PITCH.width - BALL.radius;
      b.vx = -Math.abs(b.vx) * BALL.wallBounce;
    }
    if (b.y < PITCH.y + BALL.radius) {
      b.y = PITCH.y + BALL.radius;
      b.vy = Math.abs(b.vy) * BALL.wallBounce;
    }
    if (b.y > PITCH.y + PITCH.height - BALL.radius) {
      b.y = PITCH.y + PITCH.height - BALL.radius;
      b.vy = -Math.abs(b.vy) * BALL.wallBounce;
    }
    // Inside the net the ball dies against the back of the goal.
    if (b.x < PITCH.x - PITCH.goalDepth) {
      b.x = PITCH.x - PITCH.goalDepth;
      b.vx = 0;
    }
    if (b.x > PITCH.x + PITCH.width + PITCH.goalDepth) {
      b.x = PITCH.x + PITCH.width + PITCH.goalDepth;
      b.vx = 0;
    }
  }

  function stepPossession() {
    const b = state.ball;
    if (b.owner) {
      // A tackle: a nearby opponent with a fresh tackle timer wins the ball —
      // unless the carrier is still shielded from winning it a moment ago.
      for (const q of state.players) {
        if (q.team === b.owner.team || q.tackleTimer > 0) continue;
        if (b.owner.shieldTimer > 0) continue;
        if (dist(q.x, q.y, b.x, b.y) < PLAYER.radius + BALL.radius + 4) {
          b.owner = q;
          q.tackleTimer = PLAYER.tackleCooldown;
          q.shieldTimer = 0.45;
          return;
        }
      }
      return;
    }
    // A loose ball is trapped by the first player close enough to reach it.
    // A goalkeeper catches even a fast shot that comes within reach: that is
    // the save, and it is why shots have to beat the dive, not just the run.
    if (b.z > 26) return;
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      const d = dist(p.x, p.y, b.x, b.y);
      if (p.role === 'GK' && b.z < 45 && d < 34) {
        const towardGoal = p.team === 'home' ? b.vx < 0 : b.vx > 0;
        if (towardGoal || Math.hypot(b.vx, b.vy) < 200) {
          b.owner = p;
          b.vx = 0;
          b.vy = 0;
          b.z = 0;
          p.shieldTimer = 0.45;
          return;
        }
      }
      if (d < BALL.trapRadius + 12 && d < bestD) {
        bestD = d;
        best = p;
      }
    }
    if (best) {
      b.owner = best;
      b.vx = 0;
      b.vy = 0;
      best.shieldTimer = 0.45;
    }
  }

  function switchControl() {
    const b = state.ball;
    if (b.owner && b.owner.team === 'home' && b.owner.role !== 'GK') {
      state.controlled = b.owner;
      return;
    }
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== 'home' || p.role === 'GK') continue;
      const d = dist(p.x, p.y, b.x, b.y);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    state.controlled = best;
  }

  function step(dt, input) {
    if (state.over) return EVENT_NONE;
    state.time += dt;
    state.goalFlash = Math.max(0, state.goalFlash - dt * 0.6);
    state.celebration = Math.max(0, state.celebration - dt);
    for (const fan of state.crowd) fan.jump = Math.max(0, fan.jump - dt * 0.5);

    if (state.celebration > 0) {
      // The goal celebration freezes play: players jog back, the crowd jumps.
      stepBall(dt);
      return EVENT_NONE;
    }

    for (const p of state.players) {
      stepPlayer(p, dt, p === state.controlled, input);
    }
    stepBall(dt);
    stepPossession();
    switchControl();

    const goal = checkGoal();
    if (goal !== EVENT_NONE) return goal;
    if (state.time >= MATCH_SECONDS) {
      state.over = true;
      state.won = state.scoreHome > state.scoreAway;
      state.drawn = state.scoreHome === state.scoreAway;
      state.log.push(
        `Full time! Sunset Strikers ${state.scoreHome} — ${state.scoreAway} Harbor Gulls.`,
      );
      return EVENT_FULL_TIME;
    }
    return EVENT_NONE;
  }

  function reset() {
    state.time = 0;
    state.scoreHome = 0;
    state.scoreAway = 0;
    state.over = false;
    state.won = false;
    state.drawn = false;
    state.goalFlash = 0;
    state.goalScorer = null;
    state.celebration = 0;
    state.log = ['Kick off! Sunset Strikers vs Harbor Gulls.'];
    resetPositions('home');
  }

  resetPositions('home');

  return { state, step, reset, STEP };
}

export { STEP };
