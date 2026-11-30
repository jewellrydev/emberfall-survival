// Emberfall Vale — keyboard and mouse.
// One object holds everything the game needs to know about the player's
// hands: which keys are held, which were just pressed this frame, and
// where the mouse is and whether it just clicked. The game loop drains
// the edge-triggered state at the end of every frame.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, down: false, clicked: false, cx: 0, cy: 0 },
  };

  // Keys the game uses and must not scroll the page.
  const SWALLOW = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '];

  const norm = (key) => (key.length === 1 ? key.toLowerCase() : key);

  window.addEventListener('keydown', (e) => {
    if (SWALLOW.includes(e.key)) e.preventDefault();
    if (!e.repeat) input.pressed.add(norm(e.key));
    input.keys.add(norm(e.key));
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(norm(e.key));
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
  });

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - rect.left;
    input.mouse.y = e.clientY - rect.top;
    input.mouse.cx = input.mouse.x;
    input.mouse.cy = input.mouse.y;
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });

  return input;
}

// The movement axes from held keys, each component -1, 0 or 1.
export function inputAxes(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('ArrowLeft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('ArrowRight')) x += 1;
  if (input.keys.has('w') || input.keys.has('ArrowUp')) y -= 1;
  if (input.keys.has('s') || input.keys.has('ArrowDown')) y += 1;
  return { x, y };
}

// True when a key was pressed down since the last frame ended.
export function wasPressed(input, key) {
  return input.pressed.has(key);
}

// Drain the edge-triggered state; call once per frame, after rendering.
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
