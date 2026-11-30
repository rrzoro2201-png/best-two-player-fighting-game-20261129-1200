'use strict';
// Senja Clash — keyboard + mouse input with per-frame edge detection.
// keysDown: held keys. keysPressed: keys pressed since the last frame (edges).
// main.js clears the edges at the end of every frame.

const keysDown = new Set();
const keysPressed = new Set();
const mouse = { x: 0, y: 0, clicked: false };

window.addEventListener('keydown', function (e) {
  if (GAME_KEYS.has(e.code)) e.preventDefault();
  if (!e.repeat) keysPressed.add(e.code);
  keysDown.add(e.code);
  audioEnsure();
  audioResume();
});

window.addEventListener('keyup', function (e) {
  keysDown.delete(e.code);
});

window.addEventListener('mousedown', function (e) {
  const c = document.getElementById('game');
  if (!c) return;
  const r = c.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * (GAME_W / r.width);
  mouse.y = (e.clientY - r.top) * (GAME_H / r.height);
  mouse.clicked = true;
  audioEnsure();
  audioResume();
});

function keyDown(code) { return keysDown.has(code); }
function keyPressed(code) { return keysPressed.has(code); }
function endFrameInput() { keysPressed.clear(); mouse.clicked = false; }
