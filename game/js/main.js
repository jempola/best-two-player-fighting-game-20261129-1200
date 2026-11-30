// Ember Clash — bootstrap and game loop. One clear job: own the canvas,
// run the 60fps loop, wire input to the match, and stage the deterministic
// scenes (?shot=menu|fight|special|ko) the entry's screenshots are taken from.
import { VIEW_H, VIEW_W } from './config.js';
import { Match } from './game.js';
import { endFrame, installInput, isHeld, readPlayer, wasPressed } from './input.js';
import { ensureAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const match = new Match();
let frame = 0;
let last = performance.now();
let accumulator = 0;
const STEP = 1000 / 60;

function stepOnce() {
  if (match.state === 'menu' && wasPressed('Enter')) {
    ensureAudio();
    match.startMatch();
  } else if (match.state === 'matchEnd' && wasPressed('Enter')) {
    match.startMatch();
  }
  if (wasPressed('KeyM')) toggleMute();
  if (wasPressed('KeyR') && match.state === 'fight') match.startMatch();
  const in1 = readPlayer('p1');
  const in2 = readPlayer('p2');
  match.step(in1, in2);
  endFrame();
}

function loop(now) {
  requestAnimationFrame(loop);
  accumulator += now - last;
  last = now;
  let guard = 0;
  while (accumulator >= STEP && guard < 4) {
    stepOnce();
    accumulator -= STEP;
    guard++;
  }
  if (guard === 4) accumulator = 0;
  frame++;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  match.draw(ctx, frame);
}

// Screenshot staging: ?shot=menu|fight|special|ko freezes one composed
// frame of the real game for the entry's screenshots.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const demo = params.get('demo') === '1';

installInput((code) => {
  if (code === 'Enter' || code.startsWith('Key') || code.startsWith('Arrow') || code === 'Comma' || code === 'Period' || code === 'Slash') {
    ensureAudio();
  }
});

if (shot) {
  document.body.classList.add('shot-mode');
  match.stageShot(shot);
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  match.draw(ctx, 30);
} else {
  if (demo) {
    match.ai.p1 = true;
    match.ai.p2 = true;
    match.state = 'fight';
    match.p1.reset(420);
    match.p2.reset(860);
  }
  requestAnimationFrame(loop);
}

// Expose the match for debugging and for automated playtests.
window.__match = match;
window.__isHeld = isHeld;
