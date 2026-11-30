// Ember Clash — the stage. One clear job: draw the Ember Docks backdrop
// (dusk sky, sun, cranes, pier, water) so the fighters read against it.
import { FLOOR_Y, STAGE, VIEW_H, VIEW_W } from './config.js';

let lanternFlicker = 0;

export function drawStage(ctx, frame) {
  lanternFlicker = frame;
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, FLOOR_Y + 2);

  // Low sun with glow.
  const glow = ctx.createRadialGradient(640, 470, 10, 640, 470, 260);
  glow.addColorStop(0, STAGE.sunGlow);
  glow.addColorStop(1, 'rgba(255, 190, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(380, 210, 520, 520);
  ctx.fillStyle = STAGE.sun;
  ctx.beginPath();
  ctx.arc(640, 470, 62, 0, Math.PI * 2);
  ctx.fill();

  // Far skyline + cranes, silhouetted.
  ctx.fillStyle = STAGE.far;
  ctx.fillRect(0, 470, VIEW_W, 60);
  drawCrane(ctx, 150, 470, 1);
  drawCrane(ctx, 1080, 470, -1);
  ctx.fillRect(60, 420, 90, 110);
  ctx.fillRect(1010, 440, 120, 90);
  // Crane cables.
  ctx.strokeStyle = STAGE.far;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(150, 330); ctx.lineTo(240, 470);
  ctx.moveTo(1080, 330); ctx.lineTo(990, 470);
  ctx.stroke();

  // Mid rooftops.
  ctx.fillStyle = STAGE.mid;
  for (const [x, w, h] of [[0, 200, 70], [260, 150, 95], [480, 180, 60], [760, 160, 85], [980, 300, 70]]) {
    ctx.fillRect(x, 530 - h, w, h);
  }

  // Water strip with shimmer.
  ctx.fillStyle = STAGE.water;
  ctx.fillRect(0, 530, VIEW_W, 26);
  ctx.strokeStyle = STAGE.waterLight;
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    const x = ((frame * 0.6 + i * 190) % 1400) - 60;
    ctx.beginPath();
    ctx.moveTo(x, 540 + (i % 3) * 5);
    ctx.lineTo(x + 42, 540 + (i % 3) * 5);
    ctx.stroke();
  }

  // Wooden pier floor.
  ctx.fillStyle = STAGE.pier;
  ctx.fillRect(0, FLOOR_Y - 56, VIEW_W, 164);
  ctx.fillStyle = STAGE.pierDark;
  for (let x = 0; x < VIEW_W; x += 96) ctx.fillRect(x, FLOOR_Y - 56, 3, 164);
  ctx.fillRect(0, FLOOR_Y - 56, VIEW_W, 4);
  // Plank gaps.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = FLOOR_Y - 20; y < VIEW_H; y += 34) ctx.fillRect(0, y, VIEW_W, 2);

  // Lanterns on posts at both ends.
  drawLantern(ctx, 70, FLOOR_Y - 56, frame);
  drawLantern(ctx, VIEW_W - 70, FLOOR_Y - 56, frame);
}

function drawCrane(ctx, x, baseY, dir) {
  ctx.strokeStyle = '#4a2350';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, baseY - 140);
  ctx.lineTo(x + dir * 130, baseY - 120);
  ctx.moveTo(x, baseY - 140);
  ctx.lineTo(x - dir * 60, baseY - 128);
  ctx.stroke();
  ctx.fillStyle = '#4a2350';
  ctx.fillRect(x - 14, baseY - 150, 28, 14);
}

function drawLantern(ctx, x, baseY, frame) {
  ctx.fillStyle = '#2c1a12';
  ctx.fillRect(x - 3, baseY - 92, 6, 92);
  const flick = 0.75 + Math.sin(frame * 0.08 + x) * 0.25;
  const glow = ctx.createRadialGradient(x, baseY - 104, 2, x, baseY - 104, 34);
  glow.addColorStop(0, `rgba(255, 190, 90, ${0.5 * flick})`);
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 34, baseY - 138, 68, 68);
  ctx.fillStyle = '#ff9d2e';
  ctx.beginPath();
  ctx.ellipse(x, baseY - 104, 11, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a2d12';
  ctx.fillRect(x - 12, baseY - 120, 24, 5);
  ctx.fillRect(x - 12, baseY - 94, 24, 5);
}
