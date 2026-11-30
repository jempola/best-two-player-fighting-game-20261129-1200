// Ember Clash — fighter rendering. One clear job: draw one fighter as
// procedural canvas vector art, posed by its current state and move.
// No image files: silhouettes, palettes and animation are all code.
import { FLOOR_Y } from './config.js';

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function ball(ctx, x, y, r, color, outline) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
}

// Pose: where the joints are this frame, from state + attack progress.
function computePose(f) {
  const d = f.def;
  const dir = f.facing;
  const hipY = f.y - 78;
  const headY = f.y - d.height + 14;
  const pose = {
    hipX: f.x, hipY,
    headX: f.x + dir * 2, headY,
    lean: 0, crouch: 0, armFront: null, armBack: null,
    legFront: null, legBack: null, airborne: !f.onGround,
  };
  const walkSwing = Math.sin(f.walkPhase) * 14;

  if (f.state === 'down') {
    pose.lean = dir * 1.35;
    pose.headX = f.x + dir * 46;
    pose.headY = f.y - 26;
    pose.hipY = f.y - 22;
    pose.legFront = [f.x - dir * 10, f.y - 18, f.x + dir * 52, f.y - 6];
    pose.legBack = [f.x - dir * 10, f.y - 18, f.x + dir * 40, f.y - 12];
    pose.armFront = [f.x + dir * 20, f.y - 30, f.x + dir * 44, f.y - 44];
    pose.armBack = [f.x + dir * 8, f.y - 30, f.x + dir * 30, f.y - 16];
    return pose;
  }
  if (f.state === 'crouch') {
    pose.crouch = 1;
    pose.hipY = f.y - 52;
    pose.headY = f.y - d.crouchHeight + 16;
    pose.legFront = [f.x, pose.hipY, f.x + dir * 26, f.y - 6];
    pose.legBack = [f.x, pose.hipY, f.x - dir * 22, f.y - 6];
    pose.armFront = [f.x + dir * 6, pose.hipY - 26, f.x + dir * 30, pose.hipY - 6];
    pose.armBack = [f.x - dir * 4, pose.hipY - 26, f.x - dir * 24, pose.hipY - 10];
    return pose;
  }
  if (f.state === 'hit') {
    pose.lean = -dir * 0.28;
    pose.headX = f.x - dir * 12;
    pose.armFront = [f.x, pose.hipY - 30, f.x - dir * 26, pose.hipY - 46];
    pose.armBack = [f.x, pose.hipY - 30, f.x - dir * 18, pose.hipY - 12];
  } else if (f.state === 'block') {
    pose.armFront = [f.x, pose.hipY - 30, f.x + dir * 30, pose.hipY - 44];
    pose.armBack = [f.x, pose.hipY - 30, f.x + dir * 28, pose.hipY - 18];
  } else if (f.state === 'win') {
    pose.armFront = [f.x, pose.hipY - 30, f.x + dir * 10, pose.hipY - 78];
    pose.armBack = [f.x, pose.hipY - 30, f.x - dir * 26, pose.hipY - 40];
  } else if (f.state === 'attack' && f.attack) {
    const m = f.attack;
    if (m === 'punch') {
      const ext = Math.min(1, f.attackFrame / 4) * 44;
      pose.armFront = [f.x, pose.hipY - 30, f.x + dir * (22 + ext), pose.hipY - 34];
      pose.armBack = [f.x, pose.hipY - 30, f.x - dir * 20, pose.hipY - 14];
      pose.lean = dir * 0.12;
    } else if (m === 'kick') {
      const ext = Math.min(1, f.attackFrame / 8) * 52;
      pose.legFront = [f.x, pose.hipY, f.x + dir * (18 + ext), f.y - 78];
      pose.legBack = [f.x, pose.hipY, f.x - dir * 20, f.y - 4];
      pose.armFront = [f.x, pose.hipY - 30, f.x - dir * 18, pose.hipY - 44];
      pose.armBack = [f.x, pose.hipY - 30, f.x - dir * 24, pose.hipY - 10];
      pose.lean = -dir * 0.1;
    } else if (m === 'uppercut') {
      const ext = Math.min(1, f.attackFrame / 10) * 30;
      pose.armFront = [f.x, pose.hipY - 30, f.x + dir * 14, pose.hipY - 62 - ext];
      pose.armBack = [f.x, pose.hipY - 30, f.x - dir * 22, pose.hipY - 12];
      pose.lean = dir * 0.16;
    } else if (m === 'sweep') {
      pose.crouch = 1;
      pose.hipY = f.y - 52;
      pose.headY = f.y - f.def.crouchHeight + 16;
      pose.legFront = [f.x, pose.hipY, f.x + dir * 62, f.y - 10];
      pose.legBack = [f.x, pose.hipY, f.x - dir * 24, f.y - 6];
      pose.armFront = [f.x, pose.hipY - 26, f.x + dir * 26, pose.hipY - 44];
      pose.armBack = [f.x, pose.hipY - 26, f.x - dir * 20, pose.hipY - 8];
      return pose;
    } else if (m === 'fireball') {
      pose.armFront = [f.x, pose.hipY - 30, f.x + dir * 44, pose.hipY - 40];
      pose.armBack = [f.x, pose.hipY - 30, f.x - dir * 20, pose.hipY - 12];
      pose.lean = dir * 0.14;
    }
  }
  if (!pose.legFront) {
    if (f.state === 'walk') {
      pose.legFront = [f.x, pose.hipY, f.x + dir * 10 + walkSwing, f.y - 4];
      pose.legBack = [f.x, pose.hipY, f.x - dir * 8 - walkSwing, f.y - 4];
    } else if (!f.onGround) {
      pose.legFront = [f.x, pose.hipY, f.x + dir * 16, f.y - 34];
      pose.legBack = [f.x, pose.hipY, f.x - dir * 12, f.y - 22];
    } else {
      pose.legFront = [f.x, pose.hipY, f.x + dir * 12, f.y - 4];
      pose.legBack = [f.x, pose.hipY, f.x - dir * 12, f.y - 4];
    }
  }
  if (!pose.armFront) {
    pose.armFront = [f.x, pose.hipY - 30, f.x + dir * 22, pose.hipY - 8];
    pose.armBack = [f.x, pose.hipY - 30, f.x - dir * 18, pose.hipY - 12];
  }
  return pose;
}

export function drawFighter(ctx, f) {
  const d = f.def;
  const dir = f.facing;
  const pose = computePose(f);

  // Ground shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(f.x, FLOOR_Y + 8, 46, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  // Lean around the feet.
  ctx.translate(f.x, f.y);
  ctx.rotate(pose.lean);
  ctx.translate(-f.x, -f.y);

  // Back limbs first (darker).
  limb(ctx, pose.legBack[0], pose.legBack[1], pose.legBack[2], pose.legBack[3], 13, d.clothDark);
  limb(ctx, pose.armBack[0], pose.armBack[1], pose.armBack[2], pose.armBack[3], 11, d.skinShade);

  // Torso: tapered gi top with belt.
  const topY = pose.hipY - 52 + (pose.crouch ? 18 : 0);
  const botY = pose.hipY + 4;
  ctx.fillStyle = d.cloth;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pose.hipX - 26, botY);
  ctx.lineTo(pose.hipX - 20, topY);
  ctx.quadraticCurveTo(pose.hipX, topY - 10, pose.hipX + 20, topY);
  ctx.lineTo(pose.hipX + 26, botY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Belt.
  ctx.fillStyle = d.accent;
  ctx.fillRect(pose.hipX - 26, botY - 12, 52, 9);
  // Chest emblem.
  ctx.fillStyle = d.clothLight;
  ctx.beginPath();
  ctx.moveTo(pose.hipX + dir * 4, topY + 12);
  ctx.lineTo(pose.hipX + dir * 14, topY + 26);
  ctx.lineTo(pose.hipX + dir * 4, topY + 38);
  ctx.lineTo(pose.hipX - dir * 6, topY + 26);
  ctx.closePath();
  ctx.fill();

  // Front leg.
  limb(ctx, pose.legFront[0], pose.legFront[1], pose.legFront[2], pose.legFront[3], 13, d.cloth);
  ball(ctx, pose.legFront[2], pose.legFront[3], 9, d.clothDark, 'rgba(0,0,0,0.4)');

  // Head.
  ball(ctx, pose.headX, pose.headY, 21, d.skin, 'rgba(0,0,0,0.35)');
  // Eyes: determined, facing the foe.
  ctx.fillStyle = '#1c1c22';
  ctx.beginPath();
  ctx.arc(pose.headX + dir * 8, pose.headY - 2, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pose.headX + dir * 8, pose.headY - 2, 1.4, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  // Headband.
  ctx.strokeStyle = d.accent;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(pose.headX, pose.headY - 3, 20, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  // Crest: Cinder's flame, Gale's flowing scarf.
  if (d.crest === 'flame') {
    ctx.fillStyle = d.hair;
    ctx.beginPath();
    ctx.moveTo(pose.headX - 12, pose.headY - 16);
    ctx.quadraticCurveTo(pose.headX - 16, pose.headY - 38, pose.headX - 2, pose.headY - 30);
    ctx.quadraticCurveTo(pose.headX + 2, pose.headY - 48, pose.headX + 10, pose.headY - 30);
    ctx.quadraticCurveTo(pose.headX + 16, pose.headY - 36, pose.headX + 12, pose.headY - 16);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = d.hair;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pose.headX - dir * 14, pose.headY - 6);
    ctx.quadraticCurveTo(pose.headX - dir * 42, pose.headY - 2, pose.headX - dir * 58, pose.headY - 18 + Math.sin(f.walkPhase * 2) * 5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pose.headX - dir * 14, pose.headY + 2);
    ctx.quadraticCurveTo(pose.headX - dir * 36, pose.headY + 12, pose.headX - dir * 50, pose.headY + 2);
    ctx.stroke();
  }

  // Front arm + glove.
  limb(ctx, pose.armFront[0], pose.armFront[1], pose.armFront[2], pose.armFront[3], 12, d.skin);
  ball(ctx, pose.armFront[2], pose.armFront[3], 11, d.accent, 'rgba(0,0,0,0.4)');

  ctx.restore();

  // Block shimmer.
  if (f.isBlocking()) {
    ctx.strokeStyle = 'rgba(184, 241, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(f.x + dir * 34, f.y - f.height * 0.55, 34, -1.2, 1.2);
    ctx.stroke();
  }
}
