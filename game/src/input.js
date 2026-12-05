// Keyboard and pointer input. Held keys give a thrust direction; one-shot presses (confirm,
// pause, scan toggle, mute) are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Clicking a planet selects it;
// clicking anywhere else clears the selection.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const SCAN = new Set(['Space', 'KeyE']);

export function createInput(canvas, onSelect) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let scanHeld = false;
  let actions = 0;

  function keyDown(event) {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (SCAN.has(event.code)) {
      scanHeld = true;
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyM') {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  }

  function keyUp(event) {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    else if (SCAN.has(event.code)) scanHeld = false;
  }

  function pointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    onSelect(x, y);
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false; down = false; left = false; right = false; scanHeld = false;
  });
  canvas.addEventListener('pointerdown', pointerDown);

  return {
    /** Thrust direction, each axis -1, 0 or 1; scan is true while Space/E is held. */
    thrustX() { return (right ? 1 : 0) - (left ? 1 : 0); },
    thrustY() { return (down ? 1 : 0) - (up ? 1 : 0); },
    scan() { return scanHeld; },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
