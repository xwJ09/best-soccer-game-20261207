// Keyboard + mouse input. The human controls the home striker (NOVA #7).
// WASD / arrows: move. Space: shoot toward the goal (hold to charge a
// power shot). X or click: pass to the nearest teammate. P: pause. R: restart.
export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    shoot: false, shootPressed: false, shootReleased: false, passPressed: false,
    pausePressed: false, restartPressed: false, anyPressed: false,
    mouseX: 0, mouseY: 0, mousePressed: false,
  };
}

export function attachInput(input, canvas) {
  const keys = {};
  const down = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    input.anyPressed = true;
    if (k === ' ') { input.shoot = true; input.shootPressed = true; e.preventDefault(); }
    if (k === 'x') input.passPressed = true;
    if (k === 'p') input.pausePressed = true;
    if (k === 'r') input.restartPressed = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  };
  const up = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = false;
    if (k === ' ') { input.shoot = false; input.shootReleased = true; }
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
    input.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', () => {
    input.mousePressed = true;
    input.passPressed = true;
    input.anyPressed = true;
  });
  input._poll = () => {
    input.up = keys['w'] || keys['arrowup'] || false;
    input.down = keys['s'] || keys['arrowdown'] || false;
    input.left = keys['a'] || keys['arrowleft'] || false;
    input.right = keys['d'] || keys['arrowright'] || false;
  };
  return input;
}

// For scripted tests: feed a synthetic input object straight in.
export function blankInput() {
  return {
    up: false, down: false, left: false, right: false,
    shoot: false, shootPressed: false, shootReleased: false, passPressed: false,
    pausePressed: false, restartPressed: false, anyPressed: false,
    mouseX: 0, mouseY: 0, mousePressed: false,
    _poll: () => {},
  };
}

// Edges the loop clears after every fixed step.
export function clearEdges(input) {
  input.shootPressed = false;
  input.shootReleased = false;
  input.passPressed = false;
  input.pausePressed = false;
  input.restartPressed = false;
  input.anyPressed = false;
  input.mousePressed = false;
}
