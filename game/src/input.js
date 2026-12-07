// Keyboard and mouse, read as the game loop asks: held keys steer the
// controlled player, Space (or a click) shoots toward the goal or the
// pointer, X passes to a teammate, Shift sprints. Actions are consumed
// once, so a press is one action however long the frame is.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let shootPressed = false;
  let passPressed = false;
  let mouseX = 0;
  let mouseY = 0;
  let mouseDown = false;
  let aimX = null;
  let aimY = null;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  function onKeyDown(event) {
    const k = keyName(event);
    if (k === ' ' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') {
      event.preventDefault();
    }
    if (!event.repeat) {
      if (k === ' ' || k === 'Enter') {
        actions |= ACTION_CONFIRM;
        shootPressed = true;
      }
      if (k === 'x') passPressed = true; // keyName already lower-cases single keys.
      if (k === 'p' || k === 'P' || k === 'Escape') actions |= ACTION_PAUSE;
    }
    keys.add(k);
  }

  function onKeyUp(event) {
    keys.delete(keyName(event));
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = event.clientX - rect.left;
    mouseY = event.clientY - rect.top;
    aimX = mouseX;
    aimY = mouseY;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    mouseDown = true;
    shootPressed = true;
  }

  function onMouseUp() {
    mouseDown = false;
  }

  function onBlur() {
    keys.clear();
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  /** The steering vector this frame, -1..1 on each axis. */
  function move() {
    const left = keys.has('ArrowLeft') || keys.has('a');
    const right = keys.has('ArrowRight') || keys.has('d');
    const up = keys.has('ArrowUp') || keys.has('w');
    const down = keys.has('ArrowDown') || keys.has('s');
    let mx = (right ? 1 : 0) - (left ? 1 : 0);
    let my = (down ? 1 : 0) - (up ? 1 : 0);
    if (mx !== 0 && my !== 0) {
      mx *= Math.SQRT1_2;
      my *= Math.SQRT1_2;
    }
    return { mx, my };
  }

  function sprint() {
    return keys.has('Shift');
  }

  /** Actions since the last call, then cleared. */
  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  /** Whether a shot was pressed since the last call (Space or click). */
  function takeShoot() {
    const shot = shootPressed;
    shootPressed = false;
    return shot;
  }

  /** Whether a pass was pressed since the last call (X). */
  function takePass() {
    const passed = passPressed;
    passPressed = false;
    return passed;
  }

  /** The pointer's aim in canvas pixels (null until the mouse first moves). */
  function aim() {
    return { x: aimX, y: aimY, down: mouseDown };
  }

  return { move, sprint, takeActions, takeShoot, takePass, aim };
}
