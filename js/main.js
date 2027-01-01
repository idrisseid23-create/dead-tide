'use strict';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Size of the visible area, in CSS pixels. Use these when drawing.
let width = 0;
let height = 0;

function resize() {
  const scale = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}

// Game logic goes here. dt is the time since the last frame, in seconds.
function update(dt) {
}

// Drawing goes here. The title is a placeholder.
function draw() {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#fff';
  ctx.font = '48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Dead Tide', width / 2, height / 2);
}

let lastTime = performance.now();

function frame(now) {
  // Cap dt so the game doesn't jump after the tab has been in the background.
  const dt = Math.min(Math.max(now - lastTime, 0) / 1000, 0.1);
  lastTime = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
resize();
requestAnimationFrame(frame);
