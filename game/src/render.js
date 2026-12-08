// Everything the eye sees: the striped pitch and its markings, the stands
// and the crowd, the two kits, a ball that reads at speed (shadow on the
// grass, body above it when a shot rises), the scoreboard and clock, the
// stamina bar, and the five screens — title, play, paused, goal and
// full-time. All drawing is plain canvas 2D, no images.
import { FONT, MATCH_SECONDS, PALETTE, PITCH, TEAMS, VIEW } from './config.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

const GOAL_TOP = PITCH.y + PITCH.height / 2 - PITCH.goalWidth / 2;
const GOAL_BOTTOM = PITCH.y + PITCH.height / 2 + PITCH.goalWidth / 2;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Stands.
  ctx.fillStyle = PALETTE.stand;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Grass stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    ctx.fillRect(
      PITCH.x + (i * PITCH.width) / stripes,
      PITCH.y,
      PITCH.width / stripes + 1,
      PITCH.height,
    );
  }
  // Boundary and markings.
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
  ctx.beginPath();
  ctx.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
  ctx.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height / 2, 5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.line;
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const bx = left ? PITCH.x : PITCH.x + PITCH.width - 170;
    ctx.strokeRect(bx, PITCH.y + PITCH.height / 2 - 130, 170, 260);
    const sx = left ? PITCH.x : PITCH.x + PITCH.width - 70;
    ctx.strokeRect(sx, PITCH.y + PITCH.height / 2 - 70, 70, 140);
    ctx.beginPath();
    ctx.arc(left ? PITCH.x + 118 : PITCH.x + PITCH.width - 118, PITCH.y + PITCH.height / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  ctx.lineWidth = 2;
  for (const [cx, cy, a0] of [
    [PITCH.x, PITCH.y, 0],
    [PITCH.x + PITCH.width, PITCH.y, Math.PI / 2],
    [PITCH.x + PITCH.width, PITCH.y + PITCH.height, Math.PI],
    [PITCH.x, PITCH.y + PITCH.height, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, a0, a0 + Math.PI / 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const left = side === 0;
    const gx = left ? PITCH.x - PITCH.goalDepth : PITCH.x + PITCH.width;
    // Net.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.fillRect(gx, GOAL_TOP, PITCH.goalDepth, PITCH.goalWidth);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1;
    for (let y = GOAL_TOP + 12; y < GOAL_BOTTOM; y += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + PITCH.goalDepth, y);
      ctx.stroke();
    }
    for (let x = gx + 8; x < gx + PITCH.goalDepth; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, GOAL_TOP);
      ctx.lineTo(x, GOAL_BOTTOM);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(left ? PITCH.x : PITCH.x + PITCH.width, GOAL_TOP);
    ctx.lineTo(left ? PITCH.x : PITCH.x + PITCH.width, GOAL_BOTTOM);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(left ? PITCH.x : PITCH.x + PITCH.width, GOAL_TOP, 4, 0, Math.PI * 2);
    ctx.arc(left ? PITCH.x : PITCH.x + PITCH.width, GOAL_BOTTOM, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCrowd(ctx, crowd, now) {
  for (const fan of crowd) {
    const jump = fan.jump > 0 ? Math.sin(fan.phase + now * 14) * 7 * fan.jump : 0;
    const bob = Math.sin(fan.phase + now * 1.5) * 1.2;
    ctx.fillStyle = fan.colour;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - Math.max(0, jump) + bob, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayer(ctx, p, controlled, now) {
  const team = TEAMS[p.team];
  const kit = p.role === 'GK' ? team.gkKit : team.kit;
  const dark = p.role === 'GK' ? '#6d28d9' : team.kitDark;
  // Shadow.
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 10, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Control ring under the player you steer.
  if (controlled) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 11, 17, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Bouncing arrow above the controlled player.
    const bob = Math.sin(now * 6) * 3;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30 + bob);
    ctx.lineTo(p.x - 7, p.y - 40 + bob);
    ctx.lineTo(p.x + 7, p.y - 40 + bob);
    ctx.closePath();
    ctx.fill();
  }
  // Body: a kit circle with a darker ring and a number.
  ctx.fillStyle = kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.slot + 1), p.x, p.y + 0.5);
  // Facing tick.
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + Math.cos(p.facing) * 18, p.y + Math.sin(p.facing) * 18);
  ctx.stroke();
  // Stamina arc under a tired player.
  if (p.stamina < 35) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.stamina) / 100);
    ctx.stroke();
  }
}

function drawBall(ctx, ball) {
  // Shadow stays on the grass; the ball lifts above it when a shot rises.
  const lift = ball.z;
  const shadowScale = Math.max(0.45, 1 - lift / 220);
  ctx.fillStyle = PALETTE.shadow;
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 6, 9 * shadowScale, 4 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = PALETTE.ball;
  ctx.beginPath();
  ctx.arc(ball.x, by, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.ballPatch;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ballPatch;
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 3.5, by + 2.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // Motion streak when the ball is flying.
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > 420) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ball.x - (ball.vx / speed) * 26, by - (ball.vy / speed) * 26);
    ctx.lineTo(ball.x - (ball.vx / speed) * 8, by - (ball.vy / speed) * 8);
    ctx.stroke();
  }
}

function clockText(time) {
  const minutes = Math.min(90, Math.floor(time) + 1);
  return `${String(minutes).padStart(2, '0')}'`;
}

function drawScoreboard(ctx, state) {
  const w = 340;
  const h = 52;
  const x = (VIEW.width - w) / 2;
  const y = 14;
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(TEAMS.home.short, x + 52, y + h / 2);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(`${state.scoreHome} : ${state.scoreAway}`, x + w / 2, y + h / 2 + 1);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillText(TEAMS.away.short, x + w - 52, y + h / 2);
  // Clock chip on the right of the board.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 18px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(clockText(state.time), x + w - 96, y + h / 2);
  ctx.textAlign = 'center';
  // Team names under the board, small.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`${TEAMS.home.name}  vs  ${TEAMS.away.name}`, x + w / 2, y + h + 14);
}

function drawStamina(ctx, state) {
  const p = state.controlled;
  if (!p) return;
  const w = 220;
  const h = 12;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 34;
  ctx.fillStyle = 'rgba(8, 16, 32, 0.7)';
  roundRect(ctx, x - 8, y - 18, w + 16, h + 26, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA — ${p.role === 'GK' ? 'GOALKEEPER' : `PLAYER ${p.slot + 1}`} (Shift to sprint)`, x + w / 2, y - 8);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  roundRect(ctx, x, y, w, h, 6);
  ctx.fill();
  ctx.fillStyle = p.stamina > 35 ? PALETTE.good : PALETTE.danger;
  if (p.stamina > 0) {
    roundRect(ctx, x, y, (w * p.stamina) / 100, h, 6);
    ctx.fill();
  }
}

function drawLog(ctx, state) {
  const line = state.log[state.log.length - 1];
  if (!line) return;
  ctx.fillStyle = 'rgba(8, 16, 32, 0.7)';
  ctx.font = `13px ${FONT}`;
  const w = ctx.measureText(line).width + 24;
  roundRect(ctx, 16, VIEW.height - 44, w, 28, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(line, 28, VIEW.height - 30);
}

function drawGoalBanner(ctx, state) {
  if (state.goalFlash <= 0) return;
  const alpha = Math.min(1, state.goalFlash * 1.5);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(8, 16, 32, 0.55)';
  ctx.fillRect(0, 250, VIEW.width, 120);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('GOAL!', VIEW.width / 2, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(
    `${state.goalScorer} — ${state.scoreHome} : ${state.scoreAway}`,
    VIEW.width / 2,
    344,
  );
  ctx.restore();
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(6, 10, 24, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 76px ${FONT}`;
  ctx.fillText('SUNSET STRIKERS', VIEW.width / 2, 200);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `26px ${FONT}`;
  ctx.fillText('Five-a-side soccer under the lights', VIEW.width / 2, 262);
  ctx.fillStyle = TEAMS.home.kit;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('SUNSET STRIKERS', VIEW.width / 2 - 150, 330);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('vs', VIEW.width / 2, 330);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText('HARBOR GULLS', VIEW.width / 2 + 150, 330);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Move: WASD or arrows  •  Shoot: Space or click (aim with the mouse)', VIEW.width / 2, 400);
  ctx.fillText('Pass: X  •  Sprint: Shift (watch stamina)  •  Pause: P', VIEW.width / 2, 432);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `18px ${FONT}`;
  ctx.fillText('A full 90-minute derby in 90 seconds — one second is one match minute.', VIEW.width / 2, 470);
  if (best > 0) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`Best winning margin: ${best} goal${best === 1 ? '' : 's'}`, VIEW.width / 2, 506);
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('Press Space or click to kick off', VIEW.width / 2, 566);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6, 10, 24, 0.66)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 54px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PAUSED', VIEW.width / 2, 330);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Press P to carry on — Space restarts the match', VIEW.width / 2, 386);
}

function drawFullTime(ctx, state, best) {
  ctx.fillStyle = 'rgba(6, 10, 24, 0.68)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const title = state.won ? 'FULL TIME — YOU WIN!' : state.drawn ? 'FULL TIME — A DRAW' : 'FULL TIME — YOU LOSE';
  ctx.fillStyle = state.won ? PALETTE.good : state.drawn ? PALETTE.gold : PALETTE.danger;
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText(title, VIEW.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 44px ${FONT}`;
  ctx.fillText(
    `${TEAMS.home.short} ${state.scoreHome} : ${state.scoreAway} ${TEAMS.away.short}`,
    VIEW.width / 2,
    330,
  );
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText(
    state.won
      ? 'The Strikers take the derby. The crowd is still on its feet.'
      : state.drawn
        ? 'Honours even under the lights. One more match to settle it.'
        : 'The Gulls take this one. Win it back — press Space.',
    VIEW.width / 2,
    392,
  );
  if (best > 0) {
    ctx.fillStyle = PALETTE.good;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`Best winning margin: ${best} goal${best === 1 ? '' : 's'}`, VIEW.width / 2, 440);
  }
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillText('Press Space or click to play again', VIEW.width / 2, 500);
  // The last three log lines, so the match tells its own story.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `15px ${FONT}`;
  state.log.slice(-3).forEach((line, i) => {
    ctx.fillText(line, VIEW.width / 2, 552 + i * 24);
  });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const scale = window.devicePixelRatio || 1;
  canvas.width = VIEW.width * scale;
  canvas.height = VIEW.height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  /** Paint one frame. `screen` is one of the SCREEN_* constants. */
  function draw(state, screen, best, now) {
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    drawPitch(ctx);
    drawGoals(ctx);
    drawCrowd(ctx, state.crowd, now);
    // The title screen is a clean broadcast card: no players or ball behind
    // the text, so no shirt number ever shows through a headline.
    const players = [...state.players].sort((a, b) => a.y - b.y);
    if (screen !== SCREEN_TITLE) {
      for (const p of players) drawPlayer(ctx, p, p === state.controlled && screen === SCREEN_PLAY, now);
      drawBall(ctx, state.ball);
    }
    drawScoreboard(ctx, state);
    if (screen === SCREEN_PLAY) {
      drawStamina(ctx, state);
      drawLog(ctx, state);
    }
    drawGoalBanner(ctx, state);
    if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_OVER) drawFullTime(ctx, state, best);
  }

  return { draw };
}
