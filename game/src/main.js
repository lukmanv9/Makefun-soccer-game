// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and full-time.
//
// ?seed=N fixes the match's layout. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_FULL_TIME, EVENT_GOAL_AWAY, EVENT_GOAL_HOME } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { sound, unlockSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best margin then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Sunset Strikers vs Harbor Gulls — first to the final whistle.');
    unlockSound();
    sound.whistle();
  }

  function endGame() {
    screen = SCREEN_OVER;
    const margin = world.state.scoreHome - world.state.scoreAway;
    if (world.state.won && margin > best) {
      best = margin;
      saveBest(best);
    }
    announce(
      `Full time. Sunset Strikers ${world.state.scoreHome}, Harbor Gulls ${world.state.scoreAway}.`,
    );
    sound.fullTime();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    const actions = input.takeActions();
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_CONFIRM) {
      unlockSound();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (screen === SCREEN_PLAY) {
      const move = input.move();
      const shot = input.takeShoot();
      const pass = input.takePass();
      const aim = input.aim();
      const stepInput = {
        mx: move.mx,
        my: move.my,
        sprint: input.sprint(),
        shoot: shot,
        pass,
        aimY: aim.y,
      };
      accumulator += elapsed;
      while (accumulator >= STEP) {
        const events = world.step(STEP, stepInput);
        stepInput.shoot = false;
        stepInput.pass = false;
        accumulator -= STEP;
        if (events & EVENT_GOAL_HOME) {
          sound.goal();
          announce(`Goal! Sunset Strikers — ${world.state.scoreHome} : ${world.state.scoreAway}.`);
        } else if (events & EVENT_GOAL_AWAY) {
          sound.goal();
          announce(`Goal for Harbor Gulls — ${world.state.scoreHome} : ${world.state.scoreAway}.`);
        }
        if (events & EVENT_FULL_TIME) {
          endGame();
          break;
        }
      }
      // Kicks stay quiet: the whistle and the crowd are the loudest things
      // in the stadium, so a kick sound would only muddy the goal cheer.
    }
    renderer.draw(world.state, screen, best, now / 1000);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
